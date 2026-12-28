import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsApp } from '../public/app.mjs';
import { AvatarEditorModal } from '../public/components/AvatarEditorModal.mjs';
import { CharacterEditorView } from '../public/components/CharacterEditorView.mjs';
import { ConfirmModal } from '../public/components/ConfirmModal.mjs';
import { GlossaryTab } from '../public/components/GlossaryTab.mjs';
import { LibraryView } from '../public/components/LibraryView.mjs';
import { WorldTemplateEditor } from '../public/components/WorldTemplateEditor.mjs';
import { CharacterCard } from '../src/store/CharacterCard.mjs';
import { CharacterTemplate } from '../src/store/CharacterTemplate.mjs';
import { RuleDefaults } from '../src/store/RuleDefaults.mjs';
import { RuleGroups } from '../src/store/RuleGroups.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';

const Fixtures = Object.freeze({
  IndexHtmlPath: path.resolve(import.meta.dirname, '..', 'public', 'index.html'),
  Utf8: 'utf8',
  Empty: '',
  Space: ' ',
  Newline: '\n',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Five: 5,
  Ten: 10,
  Twenty: 20,
  ScrollHeightDefault: 100,
  MobileInnerWidth: 600,
  TimeoutMs: 2000,
  PollWaitMs: 5,
  FastPollIntervalMs: 20,
  FastDebounceMs: 15,
  ShortAutoDismissMs: 5000,
  TinyAutoDismissMs: 25,
  TinySettleWaitMs: 50,
  OkStatus: 200,
  CreatedStatus: 201,
  CsrfToken: 'csrf-library-ui-test-token',
  BaseOrigin: 'http://localhost',
  BaseHref: 'http://localhost/',
  RootPath: '/',
  DefaultTitle: 'Worlds',
  LibraryTitle: 'Library — Worlds',
  CampaignTitle: 'Iron Crown',
  CampaignDocumentTitle: 'Iron Crown',
  CampaignId: 'camp-lib-1',
  SecondCampaignId: 'camp-lib-2',
  SecondCampaignTitle: 'Second Realm',
  CampaignTypeEnsemble: 'ensemble',
  CampaignPremise: 'Northern border intrigue.',
  CampaignLocation: 'Harbor',
  CampaignTimeEvening: 'evening',
  CampaignTimeMorning: 'morning',
  CampaignScenePublic: 'public',
  ModelDirector: 'test/dir',
  ModelComposer: 'test/comp',
  ApiKeySourceEnv: 'env',
  DraftMessage: 'Unsent player turn draft about the northern bridge',
  TurnText: 'Rain hammered against the harbor lantern.',
  TurnId: 'turn-1',
  TurnRoleAssistant: 'assistant',
  BeatId: 'beat-1',
  SpeakerTypeNarrator: 'narrator',
  SpeakerNameNarrator: 'Narrator',
  WorldTemplateId: 'wt-1',
  WorldTemplateSecondId: 'wt-2',
  WorldTemplateSavedId: 'wt-saved-1',
  WorldTemplateDupId: 'wt-dup-1',
  WorldTemplateStaleId: 'wt-stale',
  WorldTemplateRestoredOne: 'wt-restored-1',
  WorldTemplateRestoredTwo: 'wt-restored-2',
  StarterBuiltinKey: 'grounded-medieval-fantasy',
  StarterKeyOne: 'starter-one',
  StarterKeyTwo: 'starter-two',
  StarterNameOne: 'Starter World One',
  StarterDescOne: 'Initial page item.',
  StaleName: 'Stale Result',
  GuildWorldName: 'Guild Citadel',
  GuildWorldDesc: 'Merchant guild pact.',
  PageTwoWorldName: 'Page Two World',
  PageTwoWorldDesc: 'Loaded via cursor.',
  PlayerTemplateId: 'ct-player-1',
  PlayerRole: 'player',
  PlayerLabel: 'Wandering Knight',
  PlayerName: 'Rowan',
  PlayerSlug: 'rowan',
  PlayerToken: 'player',
  PlayerInitials: 'RW',
  CastTemplateId: 'ct-cast-1',
  CastTemplateSecondId: 'ct-cast-2',
  CastRole: 'cast',
  CastLabel: 'Harbor Spymaster',
  CastName: 'Seraphina',
  CastSlug: 'seraphina',
  CastTierMain: 'main',
  CastTierRecurring: 'recurring',
  CastTierRecurringLabel: 'Recurring',
  CastAvatarToken: 'rose',
  CastInitials: 'SE',
  CastAvatarUpdatedAt: '2026-12-15T00:00:00Z',
  CastLoreKind: 'fact',
  CastLoreText: 'Knows every dockmaster.',
  CopyLabel: 'Copy',
  CopyPrefix: 'Copy of ',
  CursorNext: 'cursor-page-2',
  AbortErrorName: 'AbortError',
  AbortMessage: 'Aborted',
  AbortEvent: 'abort',
  HiddenClass: 'is-hidden',
  LibraryBtnSelector: '#library-view-btn',
  LibraryViewSelector: '#library-view',
  WorkspaceGridSelector: '.workspace-grid',
  CampaignSelectSelector: '#campaign-select',
  EditCampaignBtnSelector: '#edit-campaign-btn',
  BuilderBtnSelector: '#campaign-builder-btn',
  InspectorToggleBtnSelector: '#inspector-toggle-btn',
  DrawerBackdropSelector: '#drawer-backdrop',
  ApprovalReviewBtnSelector: '#approval-banner-review',
  ComposerInputSelector: '.composer-textarea',
  ChatViewSelector: '#chat-view',
  ModalRootSelector: '#modal-root',
  BackToPlayLabel: 'Back to Play',
  LibraryLabel: 'Library',
  AriaPressed: 'aria-pressed',
  AriaInvalid: 'aria-invalid',
  AriaSelected: 'aria-selected',
  TrueStr: 'true',
  FalseStr: 'false',
  ClickEvent: 'click',
  InputEvent: 'input',
  ChangeEvent: 'change',
  SubmitEvent: 'submit',
  HealthStatusOk: 'ok',
  SyncModeR2: 'r2',
  SyncModeLocalOnly: 'local_only',
  SyncStatusSynced: 'synced',
  SearchQueryFirst: 'first',
  SearchQuerySecond: 'guild',
  NewTemplateName: 'Sunken Citadel',
  NewTemplateDesc: 'Tidal fortress of [[faction_name]].',
  NewTemplateTags: 'coastal, factions',
  TagCoastal: 'coastal',
  TagFactions: 'factions',
  TagMedieval: 'medieval',
  TagFantasy: 'fantasy',
  TagGuild: 'guild',
  UnsavedEditTitle: 'Unsaved Edit Title',
  VarKeyFaction: 'faction_name',
  VarLabelFaction: 'Faction Name',
  VarDefaultFaction: 'Tidewatch',
  VarTokenFaction: '[[faction_name]]',
  VarKeyTone: 'magic_tier',
  VarLabelTone: 'Magic Tier',
  VarTypeSelect: 'select',
  VarTypeMultiline: 'multiline',
  VarOptionsTone: 'Low\nHigh',
  VarDefaultTone: 'Low',
  VarBadKey: 'Bad-Key!',
  SlaveryVarKey: 'slavery_law',
  SlaveryVarLabel: 'Slavery Law',
  SlaveryOptionOne: 'Outlawed across the realm',
  SlaveryOptionTwo: 'Regulated debt bondage',
  SlaveryOptionComma: 'Illegal in free cities, legal in frontier realms',
  SlaveryTemplateName: 'Grounded Medieval Fantasy',
  SlaveryEntryId: 'slavery-entry-1',
  SlaveryEntryTerm: 'Legal Status of Bondage',
  SlaveryEntryDef: 'Law of the realm: [[slavery_law]].',
  EntryTermOne: '[[faction_name]] Charter',
  EntryDefOne: 'Founded by [[faction_name]] with [[unknown_key]].',
  EntrySecretOne: 'Hidden vault under the docks.',
  EntryCategoryFaction: 'faction',
  EntryIdPrefix: 'entry-',
  EntryIdZero: 'entry-0',
  SavedEntryId: 'saved-entry-1',
  GlossaryIdOne: 'g-1',
  IronPactTerm: 'Iron Pact',
  IronPactDef: 'Ancient northern treaty.',
  AiGuidance: 'Add harbour guilds',
  AiCount: '2',
  AiGeneratedTerm: 'Salt Guild',
  AiGeneratedAlias: 'Brine Guild',
  AiGeneratedDef: 'Controls salt trade across the coast.',
  AiRegionPrompt: 'Flooded coastal ruins',
  AiSpeciesLabel: 'Merfolk',
  AiSpeciesWeight: 40,
  AiGenderLabel: 'Any',
  AiAgeLabel: 'Adult',
  AiStanceLabel: 'Cautious',
  AiRegionNotes: 'Damp salt air and fog.',
  MultilineRegionNotes: 'Line one\nLine two',
  RuleForceOn: 'on',
  RuleForceOff: 'off',
  RuleIdPrefix: '#wt-rule-',
  PreviewOverrideValue: 'Iron Fleet',
  PreviewUnknownKey: 'unknown_key',
  PreviewWarningField: 'definition',
  PreviewWarningMsg: 'Unknown template variable placeholder: [[unknown_key]]',
  PreviewErrorField: 'definition',
  PreviewErrorMsg: 'Resolved entry definition must be 1 to 4000 characters.',
  PreviewCharterSuffix: ' Charter',
  PreviewFoundedPrefix: 'Founded by ',
  XssPayload: '<img src=x onerror=alert(1)>',
  ForbiddenDescPayload: 'Bad <script> description',
  SaveTemplateFormName: 'Iron Crown Lore Pack',
  SaveTemplateFormDesc: 'Extracted campaign world lore.',
  RequiredMarkerSelector: '.required-marker',
  Http: Object.freeze({
    Get: 'GET',
    Post: 'POST',
    ContentTypeHeader: 'content-type',
    JsonContentType: 'application/json; charset=utf-8',
    HealthRoute: 'GET /api/health',
    SettingsRoute: 'GET /api/settings',
    ModelsRoute: 'GET /api/models',
    CampaignsRoute: 'GET /api/campaigns',
    ProtocolDefaultsRoute: 'GET /api/protocol/defaults',
    WorldTemplatesRoute: 'GET /api/library/world-templates',
    CharacterTemplatesRoute: 'GET /api/library/characters',
    GeneratorGlossaryRoute: 'POST /api/generator/glossary',
    TurnsSuffix: '/turns',
    CharactersSuffix: '/characters',
    EncounterNpcsSuffix: '/encounter-npcs',
    HooksSuffix: '/hooks',
    MemorySuffix: '/memory',
    FindingsSuffix: '/findings',
    RulingsSuffix: '/rulings',
    BrainSuffix: '/brain',
    BrainProposalsSuffix: '/brain/proposals',
    BrainReviewSuffix: '/brain/review',
    BrainCharactersSuffix: '/brain/characters',
    BookkeepingSuffix: '/bookkeeping',
    GlossarySuffix: '/glossary',
    SaveAsTemplateSuffix: '/save-as-world-template',
    CampaignsPrefix: 'GET /api/campaigns/',
    PostCampaignsPrefix: 'POST /api/campaigns/',
    GetWorldTemplatePrefix: 'GET /api/library/world-templates/',
    AvatarUrlPrefix: '/api/library/characters/',
    AvatarUrlSuffix: '/avatar?v=',
  }),
  HtmlSnippets: Object.freeze({
    BuilderBtnId: 'id="campaign-builder-btn"',
    LibraryBtnId: 'id="library-view-btn"',
    WorkspaceGridClass: 'class="workspace-grid"',
    LibraryViewId: 'id="library-view"',
    LibraryBtnMarkup: 'aria-pressed="false">Library</button>',
    LibraryViewClass: 'class="library-view is-hidden"',
  }),
  Messages: Object.freeze({
    WaitTimeout: 'Timed out waiting for condition.',
    ButtonNotFoundPrefix: 'Button "',
    ButtonNotFoundSuffix: '" not found.',
    DiscardPrompt: 'Discard unsaved changes?',
    DiscardDuplicatePrompt: 'Discard unsaved changes and duplicate?',
    DeleteWorldPrompt: 'Delete world template?',
    ResetStartersPrompt: 'Reset starter templates?',
    NameRequiredError: 'Template name is required.',
    SaveFirstNotice: 'Save your changes first',
    RestoredOneNotice: 'Restored 1 starter template',
    ResetTwoNotice: 'Reset 2 starter templates to defaults.',
    TabWorldTwo: 'World Templates (2)',
    TabPlayerOne: 'Player Personas (1)',
    TabCastThree: 'Cast Cards (3)',
    CounterDefSuffix: ' / 4000',
    CounterSecretSuffix: ' / 2000',
    RegionSingleLineError: 'single line',
  }),
  Selector: Object.freeze({
    Shell: '#library-shell',
    EditorRoot: '#world-template-editor',
    TabWorld: '#library-tab-world_templates',
    TabPlayer: '#library-tab-player_personas',
    TabCast: '#library-tab-cast_cards',
    SearchInput: '#library-search-input',
    SearchClearBtn: '#library-search-clear-btn',
    LoadMoreBtn: '#library-load-more-btn',
    RestoreBtn: '#library-restore-starters-btn',
    NewBtn: '#library-new-btn',
    EditWorldOne: '#library-edit-wt-1',
    DelWorldOne: '#library-del-wt-1',
    DupCastOne: '#library-dup-ct-cast-1',
    DelCastOne: '#library-del-ct-cast-1',
    EditorBackBtn: '#wt-editor-back-btn',
    EditorSaveBtn: '#wt-editor-save-btn',
    EditorDuplicateBtn: '#wt-editor-duplicate-btn',
    EditorPreviewToggle: '#wt-editor-preview-toggle',
    EditorNameInput: '#wt-name-input',
    EditorDescInput: '#wt-description-input',
    EditorTagsInput: '#wt-tags-input',
    AddVarBtn: '#wt-add-var-btn',
    VarKeyZero: '#wt-var-key-0',
    VarLabelZero: '#wt-var-label-0',
    VarTypeZero: '#wt-var-type-0',
    VarOptionsZero: '#wt-var-options-0',
    VarDefaultZero: '#wt-var-default-0',
    VarKeyOne: '#wt-var-key-1',
    VarLabelOne: '#wt-var-label-1',
    VarTypeOne: '#wt-var-type-1',
    VarOptionsOne: '#wt-var-options-1',
    VarDefaultOne: '#wt-var-default-1',
    AddEntryBtn: '#wt-add-entry-btn',
    EntryTermZero: '#wt-entry-term-0',
    EntryTermOne: '#wt-entry-term-1',
    EntryCatZero: '#wt-entry-category-0',
    EntryDefZero: '#wt-entry-def-0',
    EntrySecretZero: '#wt-entry-secret-0',
    AiEntriesToggle: '#wt-ai-entries-toggle',
    AiEntriesGuidance: '#wt-ai-entries-guidance',
    AiEntriesCount: '#wt-ai-entries-count',
    AiEntriesSubmit: '#wt-ai-entries-submit',
    AiEntriesCancel: '#wt-ai-entries-cancel',
    AiEncounterToggle: '#wt-ai-encounter-toggle',
    AiEncounterPrompt: '#wt-ai-encounter-prompt',
    AiEncounterSubmit: '#wt-ai-encounter-submit',
    AiEncounterCancel: '#wt-ai-encounter-cancel',
    PoolLabelSpeciesZero: '#wt-pool-label-species-0',
    RegionNotesInput: '#wt-encounter-region-notes',
    PreviewPanel: '#wt-preview-panel',
    PreviewRunBtn: '#wt-preview-run-btn',
    PreviewVarFaction: '#wt-preview-var-faction_name',
    PreviewVarSlavery: '#wt-preview-var-slavery_law',
    SaveTemplateToggle: '#glossary-save-template-toggle',
    SaveTemplateForm: '#glossary-save-template-form',
    SaveTemplateName: '#glossary-save-template-name',
    SaveTemplateDesc: '#glossary-save-template-description',
    SaveTemplateEncounters: '#glossary-save-template-encounters',
    SaveTemplateRules: '#glossary-save-template-rules',
    SaveTemplateSubmit: '#glossary-save-template-submit',
    OpenLibraryBtn: '#glossary-open-library-btn',
    DrawerTabWorld: '#drawer-tab-world',
    DrawerSubtabBrain: '#drawer-subtab-brain',
    HeaderActionsButtons: '.template-editor-header-actions button',
    TokenPill: '.template-token-pill',
    CharCounter: '.template-char-counter',
    AlertDanger: '.inline-alert.is-danger',
    GlobalStatusBanner: '#global-status-banner',
    AvatarImg: '.cast-avatar-img',
    ActionRowButtons: '.action-row-end button',
    OptionTag: 'option',
    ImgTag: 'img',
    ButtonTag: 'button',
  }),
  Dom: Object.freeze({
    HtmlHead: 'head',
    HtmlBody: 'body',
    HtmlHtml: 'html',
    HtmlDiv: 'div',
    HtmlSection: 'section',
    HtmlAside: 'aside',
    HtmlSelect: 'select',
    HtmlButton: 'button',
    HtmlSpan: 'span',
    HtmlImg: 'img',
    HtmlMeta: 'meta',
    HtmlLink: 'link',
    TagTextarea: 'TEXTAREA',
    TagInput: 'INPUT',
    TagButton: 'BUTTON',
    TagForm: 'FORM',
    AttrId: 'id',
    AttrClass: 'class',
    AttrSrc: 'src',
    AttrRel: 'rel',
    AttrHref: 'href',
    AttrName: 'name',
    AttrContent: 'content',
    IdPrefix: '#',
    Wildcard: '*',
    StringType: 'string',
    AppId: 'app',
    FaviconId: 'app-favicon',
    FaviconHref: '/favicon.svg',
    CsrfMetaName: 'worlds-csrf',
    IconRel: 'icon',
    WorkspaceGridClass: 'workspace-grid',
    ChatViewId: 'chat-view',
    SceneRibbonId: 'scene-ribbon',
    ComposerBarId: 'composer-bar',
    DrawerBackdropId: 'drawer-backdrop',
    DrawerBackdropClass: 'drawer-backdrop is-hidden',
    InspectorDrawerId: 'inspector-drawer',
    LibraryViewId: 'library-view',
    LibraryViewClass: 'library-view is-hidden',
    CharacterEditorViewId: 'character-editor-view',
    CharacterEditorViewClass: 'character-editor-view is-hidden',
    ModalRootId: 'modal-root',
    CampaignIconBadgeId: 'campaign-icon-badge',
    LibraryViewBtnId: 'library-view-btn',
    TopBarNodes: Object.freeze([
      Object.freeze(['img', 'campaign-icon-badge']),
      Object.freeze(['select', 'campaign-select']),
      Object.freeze(['button', 'load-more-campaigns-btn']),
      Object.freeze(['button', 'campaign-builder-btn']),
      Object.freeze(['button', 'library-view-btn']),
      Object.freeze(['button', 'edit-campaign-btn']),
      Object.freeze(['button', 'theme-toggle-btn']),
      Object.freeze(['span', 'spend-badge']),
      Object.freeze(['span', 'sync-badge']),
      Object.freeze(['button', 'sync-save-btn']),
      Object.freeze(['button', 'inspector-toggle-btn']),
      Object.freeze(['span', 'findings-badge']),
      Object.freeze(['div', 'spend-warning-banner']),
      Object.freeze(['div', 'global-status-banner']),
      Object.freeze(['div', 'approval-banner']),
      Object.freeze(['span', 'approval-banner-text']),
      Object.freeze(['button', 'approval-banner-review']),
    ]),
    ConfirmDiscardLabel: 'Discard Changes',
    ConfirmDiscardDuplicateLabel: 'Discard & Duplicate',
    ConfirmDeleteLabel: 'Delete Template',
    ConfirmResetLabel: 'Reset Starters',
    CancelLabel: 'Cancel',
    SaveLabel: 'Save',
    SaveTemplateLabel: 'Save template',
    SavingLabel: 'Saving...',
    GeneratingLabel: 'Generating...',
  }),
  ProtocolGroups: RuleGroups.group(new RuleDefaults().list()),
});

/**
 * @returns {{promise: Promise<unknown>, resolve: (value?: unknown) => void, reject: (reason?: unknown) => void}}
 */
function createDeferred() {
  let resolveFn;
  let rejectFn;
  const promise = new Promise((resolve, reject) => {
    resolveFn = resolve;
    rejectFn = reject;
  });
  return { promise, resolve: resolveFn, reject: rejectFn };
}

/**
 * @param {() => boolean} predicate
 * @param {number} [timeoutMs]
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function waitUntil(predicate, timeoutMs = Fixtures.TimeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() >= deadline) {
      throw new Error(Fixtures.Messages.WaitTimeout);
    }
    await new Promise((resolve) => setTimeout(resolve, Fixtures.PollWaitMs));
  }
}

/**
 * @param {number} status
 * @param {unknown} body
 * @returns {Response}
 */
function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { [Fixtures.Http.ContentTypeHeader]: Fixtures.Http.JsonContentType },
  });
}

/**
 * @returns {{documentRef: object, windowRef: object, createShellRoot: () => object}}
 */
function createFakeDom() {
  class FakeClassList {
    #element;

    /**
     * @param {FakeElement} element
     */
    constructor(element) {
      this.#element = element;
    }

    /**
     * @returns {Array<string>}
     */
    #tokens() {
      const raw = this.#element.className.trim();
      return raw.length === Fixtures.Zero ? [] : raw.split(/\s+/);
    }

    /**
     * @param {Array<string>} list
     * @returns {void}
     */
    #write(list) {
      this.#element.className = list.join(Fixtures.Space);
    }

    /**
     * @param {string} token
     * @returns {boolean}
     */
    contains(token) {
      return this.#tokens().includes(token);
    }

    /**
     * @param {...string} tokens
     * @returns {void}
     */
    add(...tokens) {
      const next = this.#tokens();
      for (const token of tokens) {
        if (!next.includes(token)) {
          next.push(token);
        }
      }
      this.#write(next);
    }

    /**
     * @param {...string} tokens
     * @returns {void}
     */
    remove(...tokens) {
      this.#write(this.#tokens().filter((existing) => !tokens.includes(existing)));
    }

    /**
     * @param {string} token
     * @param {boolean} [force]
     * @returns {boolean}
     */
    toggle(token, force = undefined) {
      const hasToken = this.contains(token);
      const shouldAdd = force === undefined ? !hasToken : Boolean(force);
      if (shouldAdd) {
        this.add(token);
      } else {
        this.remove(token);
      }
      return shouldAdd;
    }
  }

  class FakeElement {
    tagName;
    id = Fixtures.Empty;
    className = Fixtures.Empty;
    type = Fixtures.Empty;
    value = Fixtures.Empty;
    checked = false;
    disabled = false;
    required = false;
    open = false;
    noValidate = false;
    placeholder = Fixtures.Empty;
    title = Fixtures.Empty;
    src = Fixtures.Empty;
    href = Fixtures.Empty;
    rows = Fixtures.Zero;
    maxLength = Fixtures.Zero;
    min = Fixtures.Empty;
    max = Fixtures.Empty;
    step = Fixtures.Empty;
    scrollTop = Fixtures.Zero;
    scrollHeight = Fixtures.ScrollHeightDefault;
    selectionStart = Fixtures.Zero;
    selectionEnd = Fixtures.Zero;
    parentNode = null;
    #textContent = Fixtures.Empty;
    #children = [];
    #attributes = new Map();
    #listeners = new Map();
    #classList;

    /**
     * @param {string} tagName
     */
    constructor(tagName) {
      this.tagName = tagName.toUpperCase();
      this.#classList = new FakeClassList(this);
    }

    /**
     * @returns {FakeClassList}
     */
    get classList() {
      return this.#classList;
    }

    /**
     * @returns {Array<FakeElement>}
     */
    get children() {
      return [...this.#children];
    }

    /**
     * @returns {boolean}
     */
    get isConnected() {
      let current = this;
      while (current !== null) {
        if (current === bodyElement || current === headElement) {
          return true;
        }
        current = current.parentNode;
      }
      return false;
    }

    /**
     * @returns {string}
     */
    get textContent() {
      if (this.#children.length === Fixtures.Zero) {
        return this.#textContent;
      }
      let combined = this.#textContent;
      for (const child of this.#children) {
        combined += child.textContent;
      }
      return combined;
    }

    /**
     * @param {string} nextText
     */
    set textContent(nextText) {
      this.#children = [];
      this.#textContent = String(nextText ?? Fixtures.Empty);
    }

    /**
     * @param {...(FakeElement | string)} nodes
     * @returns {void}
     */
    append(...nodes) {
      for (const node of nodes) {
        if (typeof node === Fixtures.Dom.StringType) {
          this.#textContent += node;
        } else if (node !== null && node !== undefined) {
          node.parentNode = this;
          this.#children.push(node);
        }
      }
    }

    /**
     * @param {...(FakeElement | string)} nodes
     * @returns {void}
     */
    replaceChildren(...nodes) {
      for (const child of this.#children) {
        child.parentNode = null;
      }
      this.#children = [];
      this.#textContent = Fixtures.Empty;
      this.append(...nodes);
    }

    /**
     * @param {string} name
     * @param {string} value
     * @returns {void}
     */
    setAttribute(name, value) {
      const strValue = String(value);
      this.#attributes.set(name, strValue);
      if (name === Fixtures.Dom.AttrId) {
        this.id = strValue;
      } else if (name === Fixtures.Dom.AttrClass) {
        this.className = strValue;
      } else if (name === Fixtures.Dom.AttrSrc) {
        this.src = strValue;
      } else if (name === Fixtures.Dom.AttrHref) {
        this.href = strValue;
      }
    }

    /**
     * @param {string} name
     * @returns {string | null}
     */
    getAttribute(name) {
      if (name === Fixtures.Dom.AttrId) {
        return this.id || null;
      }
      if (name === Fixtures.Dom.AttrClass) {
        return this.className || null;
      }
      return this.#attributes.has(name) ? this.#attributes.get(name) : null;
    }

    /**
     * @param {string} name
     * @returns {void}
     */
    removeAttribute(name) {
      this.#attributes.delete(name);
    }

    /**
     * @param {string} eventName
     * @param {Function} handler
     * @returns {void}
     */
    addEventListener(eventName, handler) {
      if (!this.#listeners.has(eventName)) {
        this.#listeners.set(eventName, []);
      }
      this.#listeners.get(eventName).push(handler);
    }

    /**
     * @param {string} eventName
     * @param {Function} handler
     * @returns {void}
     */
    removeEventListener(eventName, handler) {
      const list = this.#listeners.get(eventName);
      if (list === undefined) {
        return;
      }
      this.#listeners.set(eventName, list.filter((fn) => fn !== handler));
    }

    /**
     * @param {{type: string, target?: object, key?: string, preventDefault?: () => void}} event
     * @returns {boolean}
     */
    dispatchEvent(event) {
      const list = this.#listeners.get(event.type) ?? [];
      const eventObj = {
        preventDefault: () => {},
        stopPropagation: () => {},
        target: this,
        currentTarget: this,
        ...event,
      };
      for (const handler of [...list]) {
        handler(eventObj);
      }
      return true;
    }

    /**
     * @returns {void}
     */
    click() {
      if (this.disabled) {
        return;
      }
      this.dispatchEvent({ type: Fixtures.ClickEvent, target: this });
      if (this.tagName === Fixtures.Dom.TagButton && this.type === Fixtures.SubmitEvent) {
        let ancestor = this.parentNode;
        while (ancestor !== null) {
          if (ancestor.tagName === Fixtures.Dom.TagForm) {
            ancestor.dispatchEvent({ type: Fixtures.SubmitEvent, target: ancestor });
            break;
          }
          ancestor = ancestor.parentNode;
        }
      }
    }

    /**
     * @returns {void}
     */
    focus() {
      documentRef.activeElement = this;
    }

    /**
     * @param {number} start
     * @param {number} end
     * @returns {void}
     */
    setSelectionRange(start, end) {
      this.selectionStart = start;
      this.selectionEnd = end;
    }

    /**
     * @returns {void}
     */
    scrollIntoView() {}

    /**
     * @returns {{clearRect: () => void, drawImage: () => void}}
     */
    getContext() {
      return {
        clearRect: () => {},
        drawImage: () => {},
      };
    }

    /**
     * @param {string} [mimeType]
     * @returns {string}
     */
    toDataURL(mimeType = Task4Fixtures.Avatar.WebpMime) {
      return `${Task4Fixtures.Avatar.DataUriPrefix}${mimeType}${Task4Fixtures.Avatar.Base64Marker}${Task4Fixtures.Avatar.SampleBase64}`;
    }

    /**
     * @param {FakeElement | null} other
     * @returns {boolean}
     */
    contains(other) {
      let current = other;
      while (current !== null && current !== undefined) {
        if (current === this) {
          return true;
        }
        current = current.parentNode;
      }
      return false;
    }

    /**
     * @param {string} simpleSelector
     * @returns {boolean}
     */
    matchesSimple(simpleSelector) {
      let remaining = simpleSelector.trim();
      const attrMatches = [...remaining.matchAll(/\[([^=\]]+)(?:="([^"]*)")?\]/g)];
      remaining = remaining.replace(/\[[^\]]+\]/g, Fixtures.Empty);
      const idMatch = remaining.match(/#([A-Za-z0-9_-]+)/);
      if (idMatch !== null) {
        if (this.id !== idMatch[Fixtures.One]) {
          return false;
        }
        remaining = remaining.replace(idMatch[Fixtures.Zero], Fixtures.Empty);
      }
      const classMatches = [...remaining.matchAll(/\.([A-Za-z0-9_-]+)/g)];
      for (const classMatch of classMatches) {
        if (!this.classList.contains(classMatch[Fixtures.One])) {
          return false;
        }
      }
      remaining = remaining.replace(/\.[A-Za-z0-9_-]+/g, Fixtures.Empty).trim();
      if (remaining.length > Fixtures.Zero && remaining !== Fixtures.Dom.Wildcard) {
        if (this.tagName !== remaining.toUpperCase()) {
          return false;
        }
      }
      for (const attrMatch of attrMatches) {
        const attrName = attrMatch[Fixtures.One];
        const expectedValue = attrMatch[Fixtures.Two];
        const actualValue = this.getAttribute(attrName);
        if (expectedValue === undefined) {
          if (actualValue === null) {
            return false;
          }
        } else if (actualValue !== expectedValue) {
          return false;
        }
      }
      return true;
    }

    /**
     * @param {string} selector
     * @returns {Array<FakeElement>}
     */
    querySelectorAll(selector) {
      const results = [];
      const parts = selector.trim().split(/\s+/);
      const lastPart = parts[parts.length - Fixtures.One];
      const ancestorParts = parts.slice(Fixtures.Zero, parts.length - Fixtures.One);

      /**
       * @param {FakeElement} node
       * @returns {boolean}
       */
      const matchesAncestors = (node) => {
        let partIndex = ancestorParts.length - Fixtures.One;
        let current = node.parentNode;
        while (partIndex >= Fixtures.Zero && current !== null) {
          if (current.matchesSimple(ancestorParts[partIndex])) {
            partIndex -= Fixtures.One;
          }
          current = current.parentNode;
        }
        return partIndex < Fixtures.Zero;
      };

      /**
       * @param {FakeElement} parent
       * @returns {void}
       */
      const walk = (parent) => {
        for (const child of parent.children) {
          if (child.matchesSimple(lastPart) && matchesAncestors(child)) {
            results.push(child);
          }
          walk(child);
        }
      };

      walk(this);
      return results;
    }

    /**
     * @param {string} selector
     * @returns {FakeElement | null}
     */
    querySelector(selector) {
      return this.querySelectorAll(selector)[Fixtures.Zero] ?? null;
    }
  }

  const headElement = new FakeElement(Fixtures.Dom.HtmlHead);
  const bodyElement = new FakeElement(Fixtures.Dom.HtmlBody);
  const documentElement = new FakeElement(Fixtures.Dom.HtmlHtml);
  const docListeners = new Map();

  const csrfMeta = new FakeElement(Fixtures.Dom.HtmlMeta);
  csrfMeta.setAttribute(Fixtures.Dom.AttrName, Fixtures.Dom.CsrfMetaName);
  csrfMeta.setAttribute(Fixtures.Dom.AttrContent, Fixtures.CsrfToken);
  const faviconLink = new FakeElement(Fixtures.Dom.HtmlLink);
  faviconLink.id = Fixtures.Dom.FaviconId;
  faviconLink.setAttribute(Fixtures.Dom.AttrRel, Fixtures.Dom.IconRel);
  faviconLink.setAttribute(Fixtures.Dom.AttrHref, Fixtures.Dom.FaviconHref);
  headElement.append(csrfMeta, faviconLink);

  const documentRef = {
    title: Fixtures.DefaultTitle,
    hidden: false,
    head: headElement,
    body: bodyElement,
    documentElement,
    activeElement: null,
    /**
     * @param {string} tagName
     * @returns {FakeElement}
     */
    createElement(tagName) {
      return new FakeElement(tagName);
    },
    /**
     * @param {string} text
     * @returns {{textContent: string, parentNode: FakeElement | null, matchesSimple: () => boolean, children: Array<FakeElement>}}
     */
    createTextNode(text) {
      return {
        textContent: String(text ?? Fixtures.Empty),
        parentNode: null,
        children: [],
        matchesSimple: () => false,
      };
    },
    /**
     * @param {string} elementId
     * @returns {FakeElement | null}
     */
    getElementById(elementId) {
      const idSelector = `${Fixtures.Dom.IdPrefix}${elementId}`;
      return headElement.querySelector(idSelector) ?? bodyElement.querySelector(idSelector);
    },
    /**
     * @param {string} selector
     * @returns {FakeElement | null}
     */
    querySelector(selector) {
      return headElement.querySelector(selector) ?? bodyElement.querySelector(selector);
    },
    /**
     * @param {string} selector
     * @returns {Array<FakeElement>}
     */
    querySelectorAll(selector) {
      return [...headElement.querySelectorAll(selector), ...bodyElement.querySelectorAll(selector)];
    },
    /**
     * @param {string} eventName
     * @param {Function} handler
     * @returns {void}
     */
    addEventListener(eventName, handler) {
      if (!docListeners.has(eventName)) {
        docListeners.set(eventName, []);
      }
      docListeners.get(eventName).push(handler);
    },
    /**
     * @param {string} eventName
     * @param {Function} handler
     * @returns {void}
     */
    removeEventListener(eventName, handler) {
      const list = docListeners.get(eventName);
      if (list === undefined) {
        return;
      }
      docListeners.set(eventName, list.filter((fn) => fn !== handler));
    },
  };

  const storageMap = new Map();
  let blobCounter = Fixtures.Zero;
  class FakeImage {
    naturalWidth = Task4Fixtures.Avatar.ImageSize;
    naturalHeight = Task4Fixtures.Avatar.ImageSize;
    width = Task4Fixtures.Avatar.ImageSize;
    height = Task4Fixtures.Avatar.ImageSize;
    onload = null;
    onerror = null;
    #src = Fixtures.Empty;

    /**
     * @returns {string}
     */
    get src() {
      return this.#src;
    }

    /**
     * @param {string} nextSrc
     */
    set src(nextSrc) {
      this.#src = nextSrc;
      queueMicrotask(() => {
        if (typeof this.onload === Task4Fixtures.FunctionType) {
          this.onload();
        }
      });
    }
  }

  const windowRef = {
    innerWidth: Fixtures.MobileInnerWidth,
    location: { search: Fixtures.Empty, pathname: Fixtures.RootPath, href: Fixtures.BaseHref },
    history: { replaceState: () => {} },
    Image: FakeImage,
    URL: {
      /**
       * @returns {string}
       */
      createObjectURL: () => {
        blobCounter += Fixtures.One;
        return `${Task4Fixtures.Avatar.BlobUrlPrefix}${blobCounter}`;
      },
      revokeObjectURL: () => {},
    },
    localStorage: {
      /**
       * @param {string} key
       * @returns {string | null}
       */
      getItem: (key) => storageMap.get(key) ?? null,
      /**
       * @param {string} key
       * @param {string} value
       * @returns {void}
       */
      setItem: (key, value) => {
        storageMap.set(key, String(value));
      },
      /**
       * @param {string} key
       * @returns {void}
       */
      removeItem: (key) => {
        storageMap.delete(key);
      },
    },
    sessionStorage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  /**
   * @returns {FakeElement}
   */
  function createShellRoot() {
    const root = new FakeElement(Fixtures.Dom.HtmlDiv);
    root.id = Fixtures.Dom.AppId;
    const workspaceGrid = new FakeElement(Fixtures.Dom.HtmlDiv);
    workspaceGrid.className = Fixtures.Dom.WorkspaceGridClass;

    const chatView = new FakeElement(Fixtures.Dom.HtmlSection);
    chatView.id = Fixtures.Dom.ChatViewId;
    const sceneRibbon = new FakeElement(Fixtures.Dom.HtmlSection);
    sceneRibbon.id = Fixtures.Dom.SceneRibbonId;
    const composerBar = new FakeElement(Fixtures.Dom.HtmlSection);
    composerBar.id = Fixtures.Dom.ComposerBarId;
    const drawerBackdrop = new FakeElement(Fixtures.Dom.HtmlDiv);
    drawerBackdrop.id = Fixtures.Dom.DrawerBackdropId;
    drawerBackdrop.className = Fixtures.Dom.DrawerBackdropClass;
    const inspectorDrawer = new FakeElement(Fixtures.Dom.HtmlAside);
    inspectorDrawer.id = Fixtures.Dom.InspectorDrawerId;
    workspaceGrid.append(sceneRibbon, chatView, composerBar, drawerBackdrop, inspectorDrawer);

    const libraryView = new FakeElement(Fixtures.Dom.HtmlSection);
    libraryView.id = Fixtures.Dom.LibraryViewId;
    libraryView.className = Fixtures.Dom.LibraryViewClass;

    const characterEditorView = new FakeElement(Fixtures.Dom.HtmlSection);
    characterEditorView.id = Fixtures.Dom.CharacterEditorViewId;
    characterEditorView.className = Fixtures.Dom.CharacterEditorViewClass;

    for (const [tag, nodeId] of Fixtures.Dom.TopBarNodes) {
      const node = new FakeElement(tag);
      node.id = nodeId;
      if (nodeId === Fixtures.Dom.CampaignIconBadgeId) {
        node.setAttribute(Fixtures.Dom.AttrSrc, Fixtures.Dom.FaviconHref);
      }
      if (nodeId === Fixtures.Dom.LibraryViewBtnId) {
        node.setAttribute(Fixtures.AriaPressed, Fixtures.FalseStr);
        node.textContent = Fixtures.LibraryLabel;
      }
      root.append(node);
    }

    const modalRoot = new FakeElement(Fixtures.Dom.HtmlDiv);
    modalRoot.id = Fixtures.Dom.ModalRootId;
    root.append(workspaceGrid, libraryView, characterEditorView, modalRoot);
    bodyElement.append(root);
    return root;
  }

  return { documentRef, windowRef, createShellRoot };
}

/**
 * @param {object} root
 * @param {string} label
 * @returns {object}
 * @throws {Error}
 */
function findButtonByText(root, label) {
  const match = root.querySelectorAll(Fixtures.Selector.ButtonTag).find((btn) => btn.textContent === label);
  if (match === undefined) {
    throw new Error(`${Fixtures.Messages.ButtonNotFoundPrefix}${label}${Fixtures.Messages.ButtonNotFoundSuffix}`);
  }
  return match;
}

describe('Task 3 — Library Workspace Shell, LibraryView, WorldTemplateEditor & GlossaryTab Save-as-Template', () => {
  it('index.html includes #library-view-btn beside #campaign-builder-btn and hidden #library-view beside .workspace-grid', () => {
    const html = fs.readFileSync(Fixtures.IndexHtmlPath, Fixtures.Utf8);
    const builderIdx = html.indexOf(Fixtures.HtmlSnippets.BuilderBtnId);
    const libraryBtnIdx = html.indexOf(Fixtures.HtmlSnippets.LibraryBtnId);
    const workspaceGridIdx = html.indexOf(Fixtures.HtmlSnippets.WorkspaceGridClass);
    const libraryViewIdx = html.indexOf(Fixtures.HtmlSnippets.LibraryViewId);

    assert.ok(builderIdx > Fixtures.Zero);
    assert.ok(libraryBtnIdx > builderIdx);
    assert.ok(html.includes(Fixtures.HtmlSnippets.LibraryBtnMarkup));
    assert.ok(workspaceGridIdx > Fixtures.Zero);
    assert.ok(libraryViewIdx > workspaceGridIdx);
    assert.ok(html.includes(Fixtures.HtmlSnippets.LibraryViewClass));
  });

  it('Play <-> Library toggle closes mobile Inspector drawer, disables Play-only controls, preserves ChatView DOM & ComposerBar draft, guards document.title across health polls, aborts clean exit AI, and routes #approval-banner-review back to Play', async () => {
    const { documentRef, windowRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    let healthCalls = Fixtures.Zero;
    let aiAbortedOnCleanLeave = false;
    const aiCleanLeaveGate = createDeferred();

    const fakeFetch = async (url, init = {}) => {
      const method = (init.method ?? Fixtures.Http.Get).toUpperCase();
      const parsed = new URL(url, Fixtures.BaseOrigin);
      const route = `${method} ${parsed.pathname}`;

      if (route === Fixtures.Http.HealthRoute) {
        healthCalls += Fixtures.One;
        return jsonResponse(Fixtures.OkStatus, {
          status: Fixtures.HealthStatusOk,
          sync: { mode: Fixtures.SyncModeR2, status: Fixtures.SyncStatusSynced },
          dailySpend: { totalUsd: Fixtures.Zero, unpricedCount: Fixtures.Zero, callCount: Fixtures.Zero },
        });
      }
      if (route === Fixtures.Http.SettingsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          models: { director: Fixtures.ModelDirector, composer: Fixtures.ModelComposer },
          sceneStyles: SceneStyle.Defaults,
          publicOdds: Fixtures.Ten,
          privateOdds: Fixtures.Five,
          scribeInterval: Fixtures.Five,
          pedantEnabled: false,
          dailyWarnUsd: null,
          apiKey: { configured: true, source: Fixtures.ApiKeySourceEnv },
        });
      }
      if (route === Fixtures.Http.ModelsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          defaults: {},
          openrouter: [],
          fetchedAt: null,
          stale: false,
          warning: null,
        });
      }
      if (route === Fixtures.Http.CampaignsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [
            {
              id: Fixtures.CampaignId,
              title: Fixtures.CampaignTitle,
              campaignType: Fixtures.CampaignTypeEnsemble,
              premise: Fixtures.CampaignPremise,
              styleNotes: Fixtures.Empty,
              sceneState: {
                location: Fixtures.CampaignLocation,
                day: Fixtures.One,
                timeLabel: Fixtures.CampaignTimeEvening,
                type: Fixtures.CampaignScenePublic,
                present: [],
                remote: [],
              },
              encounterConfig: { species: [], genders: [], ageBrackets: [], stances: [], regionNotes: Fixtures.Empty },
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        });
      }
      if (route === `${Fixtures.Http.CampaignsPrefix}${Fixtures.CampaignId}${Fixtures.Http.TurnsSuffix}`) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [
            {
              id: Fixtures.TurnId,
              seq: Fixtures.One,
              role: Fixtures.TurnRoleAssistant,
              text: Fixtures.TurnText,
              beats: [
                {
                  id: Fixtures.BeatId,
                  speakerType: Fixtures.SpeakerTypeNarrator,
                  speakerName: Fixtures.SpeakerNameNarrator,
                  text: Fixtures.TurnText,
                },
              ],
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        });
      }
      if (
        route.endsWith(Fixtures.Http.CharactersSuffix) ||
        route.endsWith(Fixtures.Http.EncounterNpcsSuffix) ||
        route.endsWith(Fixtures.Http.HooksSuffix) ||
        route.endsWith(Fixtures.Http.MemorySuffix) ||
        route.endsWith(Fixtures.Http.FindingsSuffix) ||
        route.endsWith(Fixtures.Http.RulingsSuffix) ||
        route.endsWith(Fixtures.Http.BrainProposalsSuffix) ||
        route.endsWith(Fixtures.Http.BrainReviewSuffix) ||
        route.endsWith(Fixtures.Http.BrainCharactersSuffix)
      ) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route.endsWith(Fixtures.Http.BrainSuffix)) {
        return jsonResponse(Fixtures.OkStatus, {
          covered: Fixtures.Zero,
          pending: Fixtures.One,
          needsReview: Fixtures.Zero,
          running: false,
          modelConfigured: true,
          lastRound: null,
        });
      }
      if (route.endsWith(Fixtures.Http.BookkeepingSuffix)) {
        return jsonResponse(Fixtures.OkStatus, { pending: false, lastCompletedSeq: Fixtures.One, lastError: null });
      }
      if (route === Fixtures.Http.ProtocolDefaultsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          groups: Fixtures.ProtocolGroups,
          sceneStyles: SceneStyle.Defaults,
          timeRollOdds: Fixtures.Ten,
        });
      }
      if (route === Fixtures.Http.WorldTemplatesRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [
            {
              id: Fixtures.WorldTemplateId,
              builtinKey: Fixtures.StarterBuiltinKey,
              name: Fixtures.SlaveryTemplateName,
              description: Fixtures.StarterDescOne,
              tags: [Fixtures.TagMedieval],
              variableCount: Fixtures.One,
              entryCount: Fixtures.Two,
              hasEncounterDefaults: true,
              hasRuleDefaults: false,
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        });
      }
      if (route === Fixtures.Http.CharacterTemplatesRoute) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route === Fixtures.Http.GeneratorGlossaryRoute) {
        init.signal?.addEventListener(Fixtures.AbortEvent, () => {
          aiAbortedOnCleanLeave = true;
          const abortErr = new Error(Fixtures.AbortMessage);
          abortErr.name = Fixtures.AbortErrorName;
          aiCleanLeaveGate.reject(abortErr);
        });
        await aiCleanLeaveGate.promise;
        return jsonResponse(Fixtures.OkStatus, []);
      }
      return jsonResponse(Fixtures.OkStatus, {});
    };

    const api = new WorldsApi({ csrfToken: Fixtures.CsrfToken, fetchImpl: fakeFetch, documentRef });
    const app = new WorldsApp({
      api,
      rootElement: root,
      documentRef,
      windowRef,
      brainRefreshDebounceMs: Fixtures.Zero,
      healthPollIntervalMs: Fixtures.FastPollIntervalMs,
      successAutoDismissMs: Fixtures.ShortAutoDismissMs,
    });

    try {
      await app.init();
      assert.equal(root.querySelector(Fixtures.Selector.GlobalStatusBanner).textContent, Fixtures.Empty);
      await waitUntil(() => documentRef.title === Fixtures.CampaignDocumentTitle);

      const chatView = root.querySelector(Fixtures.ChatViewSelector);
      assert.ok(chatView.textContent.includes(Fixtures.TurnText));

      const composerInput = root.querySelector(Fixtures.ComposerInputSelector);
      assert.ok(composerInput !== null);
      composerInput.value = Fixtures.DraftMessage;
      composerInput.dispatchEvent({ type: Fixtures.InputEvent, target: composerInput });

      const inspectorToggleBtn = root.querySelector(Fixtures.InspectorToggleBtnSelector);
      inspectorToggleBtn.click();
      const drawerBackdrop = root.querySelector(Fixtures.DrawerBackdropSelector);
      assert.equal(drawerBackdrop.classList.contains(Fixtures.HiddenClass), false);

      const libraryBtn = root.querySelector(Fixtures.LibraryBtnSelector);
      libraryBtn.click();

      const workspaceGrid = root.querySelector(Fixtures.WorkspaceGridSelector);
      const libraryView = root.querySelector(Fixtures.LibraryViewSelector);
      assert.equal(workspaceGrid.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(libraryView.classList.contains(Fixtures.HiddenClass), false);
      assert.equal(drawerBackdrop.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(libraryBtn.getAttribute(Fixtures.AriaPressed), Fixtures.TrueStr);
      assert.equal(libraryBtn.textContent, Fixtures.BackToPlayLabel);
      assert.equal(root.querySelector(Fixtures.InspectorToggleBtnSelector).disabled, true);
      assert.equal(root.querySelector(Fixtures.CampaignSelectSelector).disabled, true);
      assert.equal(root.querySelector(Fixtures.EditCampaignBtnSelector).disabled, true);
      assert.equal(root.querySelector(Fixtures.BuilderBtnSelector).disabled, true);
      assert.equal(documentRef.title, Fixtures.LibraryTitle);

      const healthCallsBeforePoll = healthCalls;
      await waitUntil(() => healthCalls >= healthCallsBeforePoll + Fixtures.Two);
      assert.equal(documentRef.title, Fixtures.LibraryTitle);

      await waitUntil(() => libraryView.querySelector(Fixtures.Selector.NewBtn) !== null);
      libraryView.querySelector(Fixtures.Selector.NewBtn).click();
      libraryView.querySelector(Fixtures.Selector.AiEntriesToggle).click();
      libraryView.querySelector(Fixtures.Selector.AiEntriesSubmit).click();

      libraryBtn.click();
      assert.equal(aiAbortedOnCleanLeave, true);
      assert.equal(workspaceGrid.classList.contains(Fixtures.HiddenClass), false);
      assert.equal(libraryView.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(libraryBtn.getAttribute(Fixtures.AriaPressed), Fixtures.FalseStr);
      assert.equal(libraryBtn.textContent, Fixtures.LibraryLabel);
      assert.equal(root.querySelector(Fixtures.InspectorToggleBtnSelector).disabled, false);
      assert.equal(root.querySelector(Fixtures.CampaignSelectSelector).disabled, false);
      assert.equal(root.querySelector(Fixtures.EditCampaignBtnSelector).disabled, false);
      assert.equal(root.querySelector(Fixtures.BuilderBtnSelector).disabled, false);
      assert.equal(documentRef.title, Fixtures.CampaignDocumentTitle);
      assert.ok(chatView.textContent.includes(Fixtures.TurnText));
      assert.equal(root.querySelector(Fixtures.ComposerInputSelector).value, Fixtures.DraftMessage);

      libraryBtn.click();
      await waitUntil(() => libraryView.querySelector(Fixtures.Selector.NewBtn) !== null);
      libraryView.querySelector(Fixtures.Selector.NewBtn).click();
      const nameInput = libraryView.querySelector(Fixtures.Selector.EditorNameInput);
      nameInput.value = Fixtures.NewTemplateName;
      nameInput.dispatchEvent({ type: Fixtures.InputEvent, target: nameInput });

      root.querySelector(Fixtures.ApprovalReviewBtnSelector).click();
      const modalRoot = root.querySelector(Fixtures.ModalRootSelector);
      assert.ok(modalRoot.textContent.includes(Fixtures.Messages.DiscardPrompt));
      assert.equal(workspaceGrid.classList.contains(Fixtures.HiddenClass), true);

      findButtonByText(modalRoot, Fixtures.Dom.CancelLabel).click();
      assert.equal(libraryView.classList.contains(Fixtures.HiddenClass), false);

      root.querySelector(Fixtures.ApprovalReviewBtnSelector).click();
      findButtonByText(modalRoot, Fixtures.Dom.ConfirmDiscardLabel).click();
      assert.equal(workspaceGrid.classList.contains(Fixtures.HiddenClass), false);
      assert.equal(libraryView.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(drawerBackdrop.classList.contains(Fixtures.HiddenClass), false);
      assert.ok(root.querySelector(Fixtures.Selector.DrawerSubtabBrain) !== null);
    } finally {
      app.destroy();
    }
  });

  it('LibraryView shows server tab counts, cancels stale debounced searches, loads more via after, restores starters, gates Delete via ConfirmModal, and ignores tab-switch races', async () => {
    const { documentRef } = createFakeDom();
    const container = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    const modalRoot = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    documentRef.body.append(container, modalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const firstSearchGate = createDeferred();
    const editRaceGate = createDeferred();
    const restoreRaceGate = createDeferred();
    let abortedFirstSearch = false;
    let editRaceAborted = false;
    let restoreRaceAborted = false;
    const listWorldCalls = [];
    const restoreCalls = [];
    const deletedWorldIds = [];
    const deletedCharIds = [];
    const duplicatedCharIds = [];

    const mockApi = {
      /**
       * @param {{limit?: number, after?: string | null, q?: string | null, signal?: AbortSignal | null}} [options]
       * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
       */
      listWorldTemplates: async ({ limit = Fixtures.Twenty, after = null, q: query = null, signal = null } = {}) => {
        listWorldCalls.push({ limit, after, query });
        if (query === Fixtures.SearchQueryFirst) {
          signal?.addEventListener(Fixtures.AbortEvent, () => {
            abortedFirstSearch = true;
          });
          await firstSearchGate.promise;
          return {
            items: [
              {
                id: Fixtures.WorldTemplateStaleId,
                builtinKey: null,
                name: Fixtures.StaleName,
                description: Fixtures.Empty,
                tags: [],
                variableCount: Fixtures.Zero,
                entryCount: Fixtures.Zero,
              },
            ],
            total: Fixtures.One,
            nextCursor: null,
          };
        }
        if (query === Fixtures.SearchQuerySecond) {
          return {
            items: [
              {
                id: Fixtures.WorldTemplateSecondId,
                builtinKey: null,
                name: Fixtures.GuildWorldName,
                description: Fixtures.GuildWorldDesc,
                tags: [Fixtures.TagGuild],
                variableCount: Fixtures.One,
                entryCount: Fixtures.Three,
              },
            ],
            total: Fixtures.One,
            nextCursor: null,
          };
        }
        if (after === Fixtures.CursorNext) {
          return {
            items: [
              {
                id: Fixtures.WorldTemplateSecondId,
                builtinKey: null,
                name: Fixtures.PageTwoWorldName,
                description: Fixtures.PageTwoWorldDesc,
                tags: [],
                variableCount: Fixtures.Zero,
                entryCount: Fixtures.One,
              },
            ],
            total: Fixtures.Two,
            nextCursor: null,
          };
        }
        return {
          items: [
            {
              id: Fixtures.WorldTemplateId,
              builtinKey: Fixtures.StarterKeyOne,
              name: Fixtures.StarterNameOne,
              description: Fixtures.StarterDescOne,
              tags: [Fixtures.TagFantasy],
              variableCount: Fixtures.Two,
              entryCount: Fixtures.Five,
              hasEncounterDefaults: true,
              hasRuleDefaults: true,
            },
          ],
          total: Fixtures.Two,
          nextCursor: Fixtures.CursorNext,
        };
      },
      /**
       * @param {string} templateId
       * @param {{signal?: AbortSignal | null}} [options]
       * @returns {Promise<{template: object}>}
       */
      getWorldTemplate: async (templateId, { signal = null } = {}) => {
        signal?.addEventListener(Fixtures.AbortEvent, () => {
          editRaceAborted = true;
        });
        await editRaceGate.promise;
        return {
          template: {
            id: templateId,
            builtinKey: null,
            name: Fixtures.StarterNameOne,
            description: Fixtures.StarterDescOne,
            tags: [],
            variables: [],
            entries: [],
            defaults: {},
          },
        };
      },
      /**
       * @param {{role?: string | null}} [options]
       * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
       */
      listCharacterTemplates: async ({ role = null } = {}) => {
        if (role === Fixtures.PlayerRole) {
          return {
            items: [
              {
                id: Fixtures.PlayerTemplateId,
                role: Fixtures.PlayerRole,
                label: Fixtures.PlayerLabel,
                name: Fixtures.PlayerName,
                slug: Fixtures.PlayerSlug,
                tier: Fixtures.CastTierMain,
                avatarToken: Fixtures.PlayerToken,
                avatarInitials: Fixtures.PlayerInitials,
                hasAvatar: false,
                avatarUpdatedAt: null,
                lorebookEntries: [],
              },
            ],
            total: Fixtures.One,
            nextCursor: null,
          };
        }
        return {
          items: [
            {
              id: Fixtures.CastTemplateId,
              role: Fixtures.CastRole,
              label: Fixtures.CastLabel,
              name: Fixtures.CastName,
              slug: Fixtures.CastSlug,
              tier: Fixtures.CastTierRecurring,
              avatarToken: Fixtures.CastAvatarToken,
              avatarInitials: Fixtures.CastInitials,
              hasAvatar: true,
              avatarUpdatedAt: Fixtures.CastAvatarUpdatedAt,
              lorebookEntries: [{ kind: Fixtures.CastLoreKind, text: Fixtures.CastLoreText }],
            },
          ],
          total: Fixtures.Three,
          nextCursor: null,
        };
      },
      /**
       * @param {string} templateId
       * @param {string | null} updatedAt
       * @returns {string}
       */
      characterTemplateAvatarUrl: (templateId, updatedAt) =>
        `${Fixtures.Http.AvatarUrlPrefix}${templateId}${Fixtures.Http.AvatarUrlSuffix}${updatedAt}`,
      /**
       * @param {{overwriteExisting?: boolean}} payload
       * @param {{signal?: AbortSignal | null}} [options]
       * @returns {Promise<{restoredIds: Array<string>, skippedKeys: Array<string>}>}
       */
      restoreStarterWorldTemplates: async (payload, { signal = null } = {}) => {
        restoreCalls.push(payload);
        if (restoreCalls.length === Fixtures.One) {
          return { restoredIds: [Fixtures.WorldTemplateRestoredOne], skippedKeys: [Fixtures.StarterKeyOne] };
        }
        if (restoreCalls.length === Fixtures.Two) {
          return { restoredIds: [], skippedKeys: [Fixtures.StarterKeyOne, Fixtures.StarterKeyTwo] };
        }
        if (restoreCalls.length === Fixtures.Three) {
          return {
            restoredIds: [Fixtures.WorldTemplateRestoredOne, Fixtures.WorldTemplateRestoredTwo],
            skippedKeys: [],
          };
        }
        signal?.addEventListener(Fixtures.AbortEvent, () => {
          restoreRaceAborted = true;
        });
        await restoreRaceGate.promise;
        return { restoredIds: [], skippedKeys: [Fixtures.StarterKeyOne] };
      },
      /**
       * @param {string} templateId
       * @returns {Promise<{deleted: boolean, id: string}>}
       */
      deleteWorldTemplate: async (templateId) => {
        deletedWorldIds.push(templateId);
        return { deleted: true, id: templateId };
      },
      /**
       * @param {string} templateId
       * @returns {Promise<{template: object}>}
       */
      duplicateWorldTemplate: async (templateId) => ({
        template: { id: Fixtures.WorldTemplateDupId, name: `${Fixtures.CopyPrefix}${templateId}` },
      }),
      /**
       * @param {string} templateId
       * @returns {Promise<{characterTemplate: object}>}
       */
      duplicateCharacterTemplate: async (templateId) => {
        duplicatedCharIds.push(templateId);
        return { characterTemplate: { id: Fixtures.CastTemplateSecondId, label: Fixtures.CopyLabel } };
      },
      /**
       * @param {string} templateId
       * @returns {Promise<{deleted: boolean, id: string}>}
       */
      deleteCharacterTemplate: async (templateId) => {
        deletedCharIds.push(templateId);
        return { deleted: true, id: templateId };
      },
    };

    const view = new LibraryView({
      container,
      documentRef,
      api: mockApi,
      confirmModal,
      searchDebounceMs: Fixtures.FastDebounceMs,
      successAutoDismissMs: Fixtures.ShortAutoDismissMs,
    });

    try {
      await view.open();
      assert.equal(container.querySelector(Fixtures.Selector.TabWorld).textContent, Fixtures.Messages.TabWorldTwo);
      assert.equal(container.querySelector(Fixtures.Selector.TabPlayer).textContent, Fixtures.Messages.TabPlayerOne);
      assert.equal(container.querySelector(Fixtures.Selector.TabCast).textContent, Fixtures.Messages.TabCastThree);

      const loadMoreBtn = container.querySelector(Fixtures.Selector.LoadMoreBtn);
      assert.ok(loadMoreBtn !== null);
      loadMoreBtn.click();
      await waitUntil(() => container.textContent.includes(Fixtures.PageTwoWorldName));
      assert.equal(container.querySelector(Fixtures.Selector.LoadMoreBtn), null);

      const searchInput = container.querySelector(Fixtures.Selector.SearchInput);
      searchInput.value = Fixtures.SearchQueryFirst;
      searchInput.dispatchEvent({ type: Fixtures.InputEvent, target: searchInput });
      await waitUntil(() => listWorldCalls.some((call) => call.query === Fixtures.SearchQueryFirst));

      searchInput.value = Fixtures.SearchQuerySecond;
      searchInput.dispatchEvent({ type: Fixtures.InputEvent, target: searchInput });
      await waitUntil(() => container.textContent.includes(Fixtures.GuildWorldName));
      assert.equal(abortedFirstSearch, true);

      firstSearchGate.resolve();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs));
      assert.equal(container.textContent.includes(Fixtures.StaleName), false);
      assert.equal(container.textContent.includes(Fixtures.GuildWorldName), true);

      container.querySelector(Fixtures.Selector.SearchClearBtn).click();
      await waitUntil(() => container.textContent.includes(Fixtures.StarterNameOne));

      container.querySelector(Fixtures.Selector.RestoreBtn).click();
      await waitUntil(() => container.textContent.includes(Fixtures.Messages.RestoredOneNotice));

      container.querySelector(Fixtures.Selector.RestoreBtn).click();
      await waitUntil(() => modalRoot.textContent.includes(Fixtures.Messages.ResetStartersPrompt));
      findButtonByText(modalRoot, Fixtures.Dom.ConfirmResetLabel).click();
      await waitUntil(() => container.textContent.includes(Fixtures.Messages.ResetTwoNotice));
      assert.equal(restoreCalls[Fixtures.Two].overwriteExisting, true);

      container.querySelector(Fixtures.Selector.RestoreBtn).click();
      container.querySelector(Fixtures.Selector.TabPlayer).click();
      await waitUntil(() => container.textContent.includes(Fixtures.PlayerLabel));
      assert.equal(restoreRaceAborted, true);
      restoreRaceGate.resolve();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs));
      assert.equal(modalRoot.textContent, Fixtures.Empty);
      assert.equal(container.querySelector(Fixtures.Selector.TabPlayer).getAttribute(Fixtures.AriaSelected), Fixtures.TrueStr);

      container.querySelector(Fixtures.Selector.TabWorld).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.EditWorldOne) !== null);
      container.querySelector(Fixtures.Selector.EditWorldOne).click();
      container.querySelector(Fixtures.Selector.TabCast).click();
      await waitUntil(() => container.textContent.includes(Fixtures.CastLabel));
      assert.equal(editRaceAborted, true);
      editRaceGate.resolve();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs));
      assert.equal(container.querySelector(Fixtures.Selector.EditorRoot), null);
      assert.equal(container.querySelector(Fixtures.Selector.TabCast).getAttribute(Fixtures.AriaSelected), Fixtures.TrueStr);

      container.querySelector(Fixtures.Selector.TabWorld).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.DelWorldOne) !== null);
      container.querySelector(Fixtures.Selector.DelWorldOne).click();
      assert.equal(deletedWorldIds.length, Fixtures.Zero);
      assert.ok(modalRoot.textContent.includes(Fixtures.Messages.DeleteWorldPrompt));
      findButtonByText(modalRoot, Fixtures.Dom.ConfirmDeleteLabel).click();
      await waitUntil(() => deletedWorldIds.length === Fixtures.One);
      assert.equal(deletedWorldIds[Fixtures.Zero], Fixtures.WorldTemplateId);

      container.querySelector(Fixtures.Selector.TabCast).click();
      await waitUntil(() => container.textContent.includes(Fixtures.CastLabel));
      assert.equal(container.querySelector(Fixtures.Selector.TabCast).getAttribute(Fixtures.AriaSelected), Fixtures.TrueStr);
      assert.ok(container.textContent.includes(Fixtures.CastTierRecurringLabel));
      const avatarImg = container.querySelector(Fixtures.Selector.AvatarImg);
      assert.ok(avatarImg !== null);
      assert.ok(avatarImg.src.includes(Fixtures.CastTemplateId));

      container.querySelector(Fixtures.Selector.DupCastOne).click();
      await waitUntil(
        () => duplicatedCharIds.length === Fixtures.One && !container.querySelector(Fixtures.Selector.DelCastOne).disabled,
      );
      assert.equal(duplicatedCharIds[Fixtures.Zero], Fixtures.CastTemplateId);

      container.querySelector(Fixtures.Selector.DelCastOne).click();
      assert.equal(deletedCharIds.length, Fixtures.Zero);
      findButtonByText(modalRoot, Fixtures.Dom.ConfirmDeleteLabel).click();
      await waitUntil(() => deletedCharIds.length === Fixtures.One);
      assert.equal(deletedCharIds[Fixtures.Zero], Fixtures.CastTemplateId);
    } finally {
      view.destroy();
    }
  });

  it('WorldTemplateEditor validates required fields with aria-invalid, keeps Cancel left of rightmost Save, handles variables/entries/AI/defaults/Preview, guards dirty Duplicate & Back, and enforces single-line regionNotes', async () => {
    const { documentRef } = createFakeDom();
    const container = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    const modalRoot = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    documentRef.body.append(container, modalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const glossaryGate = createDeferred();
    const encounterGate = createDeferred();
    let glossaryAborted = false;
    let encounterAborted = false;
    let glossaryCallCount = Fixtures.Zero;
    let encounterCallCount = Fixtures.Zero;
    let createdPayload = null;
    let previewPayload = null;
    let duplicateCalls = Fixtures.Zero;
    let backCalled = Fixtures.Zero;
    const firstRuleId = Fixtures.ProtocolGroups[Fixtures.Zero].rules[Fixtures.Zero].ruleId;
    const secondRuleId = Fixtures.ProtocolGroups[Fixtures.Zero].rules[Fixtures.One].ruleId;

    const mockApi = {
      getProtocolDefaults: async () => ({
        groups: Fixtures.ProtocolGroups,
        sceneStyles: SceneStyle.Defaults,
        timeRollOdds: Fixtures.Ten,
      }),
      /**
       * @param {Record<string, unknown>} payload
       * @param {{signal?: AbortSignal | null}} [options]
       * @returns {Promise<Array<object>>}
       */
      generateGlossary: async (payload, { signal = null } = {}) => {
        glossaryCallCount += Fixtures.One;
        if (glossaryCallCount === Fixtures.One) {
          signal?.addEventListener(Fixtures.AbortEvent, () => {
            glossaryAborted = true;
            const abortErr = new Error(Fixtures.AbortMessage);
            abortErr.name = Fixtures.AbortErrorName;
            glossaryGate.reject(abortErr);
          });
          await glossaryGate.promise;
          return [];
        }
        return [
          {
            term: Fixtures.AiGeneratedTerm,
            category: Fixtures.EntryCategoryFaction,
            aliases: [Fixtures.AiGeneratedAlias],
            definition: Fixtures.AiGeneratedDef,
            secretNotes: Fixtures.Empty,
            alwaysActive: false,
          },
        ];
      },
      /**
       * @param {Record<string, unknown>} payload
       * @param {{signal?: AbortSignal | null}} [options]
       * @returns {Promise<object>}
       */
      generateEncounterConfig: async (payload, { signal = null } = {}) => {
        encounterCallCount += Fixtures.One;
        if (encounterCallCount === Fixtures.One) {
          signal?.addEventListener(Fixtures.AbortEvent, () => {
            encounterAborted = true;
          });
          await encounterGate.promise;
          return {};
        }
        return {
          species: [{ label: Fixtures.AiSpeciesLabel, weight: Fixtures.AiSpeciesWeight }],
          genders: [{ label: Fixtures.AiGenderLabel, weight: Fixtures.Ten }],
          ageBrackets: [{ label: Fixtures.AiAgeLabel, weight: Fixtures.Ten }],
          stances: [{ label: Fixtures.AiStanceLabel, weight: Fixtures.Ten }],
          regionNotes: Fixtures.AiRegionNotes,
        };
      },
      /**
       * @param {Record<string, unknown>} payload
       * @returns {Promise<{template: object}>}
       */
      createWorldTemplate: async (payload) => {
        createdPayload = payload;
        return {
          template: {
            id: Fixtures.WorldTemplateSavedId,
            builtinKey: null,
            ...payload,
            entries: payload.entries.map((entry, idx) => ({
              ...entry,
              id: `${Fixtures.EntryIdPrefix}${idx}`,
            })),
          },
        };
      },
      /**
       * @param {string} templateId
       * @returns {Promise<{template: object}>}
       */
      duplicateWorldTemplate: async (templateId) => {
        duplicateCalls += Fixtures.One;
        return {
          template: {
            id: Fixtures.WorldTemplateDupId,
            builtinKey: null,
            name: `${Fixtures.CopyPrefix}${templateId}`,
            description: Fixtures.NewTemplateDesc,
            tags: [Fixtures.TagCoastal],
            variables: [],
            entries: [],
            defaults: {},
          },
        };
      },
      /**
       * @param {string} templateId
       * @param {Record<string, unknown>} payload
       * @returns {Promise<{resolved: object}>}
       */
      previewWorldTemplate: async (templateId, payload) => {
        previewPayload = { templateId, payload };
        return {
          resolved: {
            entries: [
              {
                id: Fixtures.EntryIdZero,
                term: `${Fixtures.PreviewOverrideValue}${Fixtures.PreviewCharterSuffix}`,
                category: Fixtures.EntryCategoryFaction,
                aliases: [],
                definition: `${Fixtures.PreviewFoundedPrefix}${Fixtures.PreviewOverrideValue}${Fixtures.Space}${Fixtures.XssPayload}`,
                secretNotes: Fixtures.EntrySecretOne,
                alwaysActive: false,
              },
            ],
            warnings: [
              {
                entryId: Fixtures.EntryIdZero,
                field: Fixtures.PreviewWarningField,
                variableKey: Fixtures.PreviewUnknownKey,
                message: Fixtures.PreviewWarningMsg,
              },
            ],
            errors: [
              {
                entryId: Fixtures.EntryIdZero,
                field: Fixtures.PreviewErrorField,
                message: Fixtures.PreviewErrorMsg,
              },
            ],
          },
        };
      },
      deleteWorldTemplate: async () => ({ deleted: true, id: Fixtures.WorldTemplateSavedId }),
    };

    const editor = new WorldTemplateEditor({
      container,
      documentRef,
      api: mockApi,
      confirmModal,
      successAutoDismissMs: Fixtures.ShortAutoDismissMs,
      onBack: () => {
        backCalled += Fixtures.One;
      },
    });

    try {
      editor.open(null);
      await waitUntil(() => container.querySelector(`${Fixtures.RuleIdPrefix}${firstRuleId}`) !== null);

      const headerButtons = container.querySelectorAll(Fixtures.Selector.HeaderActionsButtons);
      const cancelIndex = headerButtons.findIndex((btn) => btn.textContent === Fixtures.Dom.CancelLabel);
      const saveIndex = headerButtons.findIndex((btn) => btn.textContent === Fixtures.Dom.SaveLabel);
      assert.ok(cancelIndex >= Fixtures.Zero);
      assert.equal(saveIndex, headerButtons.length - Fixtures.One);
      assert.ok(cancelIndex < saveIndex);
      assert.ok(container.querySelectorAll(Fixtures.RequiredMarkerSelector).length >= Fixtures.One);

      container.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      assert.equal(
        container.querySelector(Fixtures.Selector.EditorNameInput).getAttribute(Fixtures.AriaInvalid),
        Fixtures.TrueStr,
      );
      assert.ok(
        container.querySelector(Fixtures.Selector.AlertDanger).textContent.includes(Fixtures.Messages.NameRequiredError),
      );

      const nameInput = container.querySelector(Fixtures.Selector.EditorNameInput);
      nameInput.value = Fixtures.NewTemplateName;
      nameInput.dispatchEvent({ type: Fixtures.InputEvent, target: nameInput });
      const descInput = container.querySelector(Fixtures.Selector.EditorDescInput);
      descInput.value = Fixtures.NewTemplateDesc;
      descInput.dispatchEvent({ type: Fixtures.InputEvent, target: descInput });
      const tagsInput = container.querySelector(Fixtures.Selector.EditorTagsInput);
      tagsInput.value = Fixtures.NewTemplateTags;
      tagsInput.dispatchEvent({ type: Fixtures.InputEvent, target: tagsInput });

      container.querySelector(Fixtures.Selector.AddVarBtn).click();
      const varKeyZero = container.querySelector(Fixtures.Selector.VarKeyZero);
      varKeyZero.value = Fixtures.VarBadKey;
      varKeyZero.dispatchEvent({ type: Fixtures.InputEvent, target: varKeyZero });
      container.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      assert.equal(
        container.querySelector(Fixtures.Selector.VarKeyZero).getAttribute(Fixtures.AriaInvalid),
        Fixtures.TrueStr,
      );

      const fixedVarKeyZero = container.querySelector(Fixtures.Selector.VarKeyZero);
      fixedVarKeyZero.value = Fixtures.VarKeyFaction;
      fixedVarKeyZero.dispatchEvent({ type: Fixtures.InputEvent, target: fixedVarKeyZero });
      assert.equal(container.querySelector(Fixtures.Selector.TokenPill).textContent, Fixtures.VarTokenFaction);
      const varLabelZero = container.querySelector(Fixtures.Selector.VarLabelZero);
      varLabelZero.value = Fixtures.VarLabelFaction;
      varLabelZero.dispatchEvent({ type: Fixtures.InputEvent, target: varLabelZero });
      const varTypeZero = container.querySelector(Fixtures.Selector.VarTypeZero);
      varTypeZero.value = Fixtures.VarTypeMultiline;
      varTypeZero.dispatchEvent({ type: Fixtures.ChangeEvent, target: varTypeZero });
      assert.equal(container.querySelector(Fixtures.Selector.VarDefaultZero).tagName, Fixtures.Dom.TagTextarea);
      const varDefaultZero = container.querySelector(Fixtures.Selector.VarDefaultZero);
      varDefaultZero.value = Fixtures.VarDefaultFaction;
      varDefaultZero.dispatchEvent({ type: Fixtures.InputEvent, target: varDefaultZero });

      container.querySelector(Fixtures.Selector.AddVarBtn).click();
      const varKeyOne = container.querySelector(Fixtures.Selector.VarKeyOne);
      varKeyOne.value = Fixtures.VarKeyTone;
      varKeyOne.dispatchEvent({ type: Fixtures.InputEvent, target: varKeyOne });
      const varLabelOne = container.querySelector(Fixtures.Selector.VarLabelOne);
      varLabelOne.value = Fixtures.VarLabelTone;
      varLabelOne.dispatchEvent({ type: Fixtures.InputEvent, target: varLabelOne });
      const varTypeOne = container.querySelector(Fixtures.Selector.VarTypeOne);
      varTypeOne.value = Fixtures.VarTypeSelect;
      varTypeOne.dispatchEvent({ type: Fixtures.ChangeEvent, target: varTypeOne });
      assert.equal(container.querySelector(Fixtures.Selector.VarOptionsOne).tagName, Fixtures.Dom.TagTextarea);
      const varOptionsOne = container.querySelector(Fixtures.Selector.VarOptionsOne);
      varOptionsOne.value = Fixtures.VarOptionsTone;
      varOptionsOne.dispatchEvent({ type: Fixtures.InputEvent, target: varOptionsOne });
      const varDefaultOne = container.querySelector(Fixtures.Selector.VarDefaultOne);
      varDefaultOne.value = Fixtures.VarDefaultTone;
      varDefaultOne.dispatchEvent({ type: Fixtures.InputEvent, target: varDefaultOne });

      container.querySelector(Fixtures.Selector.AddEntryBtn).click();
      const entryTermZero = container.querySelector(Fixtures.Selector.EntryTermZero);
      entryTermZero.value = Fixtures.EntryTermOne;
      entryTermZero.dispatchEvent({ type: Fixtures.InputEvent, target: entryTermZero });
      const entryCatZero = container.querySelector(Fixtures.Selector.EntryCatZero);
      entryCatZero.value = Fixtures.EntryCategoryFaction;
      entryCatZero.dispatchEvent({ type: Fixtures.ChangeEvent, target: entryCatZero });
      const entryDefZero = container.querySelector(Fixtures.Selector.EntryDefZero);
      entryDefZero.value = Fixtures.EntryDefOne;
      entryDefZero.dispatchEvent({ type: Fixtures.InputEvent, target: entryDefZero });
      const entrySecretZero = container.querySelector(Fixtures.Selector.EntrySecretZero);
      entrySecretZero.value = Fixtures.EntrySecretOne;
      entrySecretZero.dispatchEvent({ type: Fixtures.InputEvent, target: entrySecretZero });
      const counters = container.querySelectorAll(Fixtures.Selector.CharCounter);
      assert.equal(
        counters[Fixtures.Zero].textContent,
        `${Array.from(Fixtures.EntryDefOne).length}${Fixtures.Messages.CounterDefSuffix}`,
      );
      assert.equal(
        counters[Fixtures.One].textContent,
        `${Array.from(Fixtures.EntrySecretOne).length}${Fixtures.Messages.CounterSecretSuffix}`,
      );

      container.querySelector(Fixtures.Selector.AiEntriesToggle).click();
      const aiGuidance = container.querySelector(Fixtures.Selector.AiEntriesGuidance);
      aiGuidance.value = Fixtures.AiGuidance;
      aiGuidance.dispatchEvent({ type: Fixtures.InputEvent, target: aiGuidance });
      const aiCount = container.querySelector(Fixtures.Selector.AiEntriesCount);
      aiCount.value = Fixtures.AiCount;
      aiCount.dispatchEvent({ type: Fixtures.InputEvent, target: aiCount });

      container.querySelector(Fixtures.Selector.AiEntriesSubmit).click();
      assert.equal(container.querySelector(Fixtures.Selector.AiEntriesSubmit).textContent, Fixtures.Dom.GeneratingLabel);
      container.querySelector(Fixtures.Selector.AiEntriesCancel).click();
      assert.equal(glossaryAborted, true);

      container.querySelector(Fixtures.Selector.AiEntriesToggle).click();
      container.querySelector(Fixtures.Selector.AiEntriesSubmit).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.EntryTermOne) !== null);
      assert.equal(container.querySelector(Fixtures.Selector.EntryTermOne).value, Fixtures.AiGeneratedTerm);

      const regionField = container.querySelector(Fixtures.Selector.RegionNotesInput);
      assert.equal(regionField.tagName, Fixtures.Dom.TagInput);
      regionField.value = Fixtures.MultilineRegionNotes;
      regionField.dispatchEvent({ type: Fixtures.InputEvent, target: regionField });
      container.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      assert.equal(createdPayload, null);
      assert.equal(
        container.querySelector(Fixtures.Selector.RegionNotesInput).getAttribute(Fixtures.AriaInvalid),
        Fixtures.TrueStr,
      );
      assert.ok(
        container.querySelector(Fixtures.Selector.AlertDanger).textContent.includes(Fixtures.Messages.RegionSingleLineError),
      );

      container.querySelector(Fixtures.Selector.AiEncounterToggle).click();
      const encPrompt = container.querySelector(Fixtures.Selector.AiEncounterPrompt);
      encPrompt.value = Fixtures.AiRegionPrompt;
      encPrompt.dispatchEvent({ type: Fixtures.InputEvent, target: encPrompt });
      container.querySelector(Fixtures.Selector.AiEncounterSubmit).click();
      assert.equal(container.querySelector(Fixtures.Selector.AiEncounterSubmit).textContent, Fixtures.Dom.GeneratingLabel);
      container.querySelector(Fixtures.Selector.AiEncounterCancel).click();
      assert.equal(encounterAborted, true);
      encounterGate.resolve();

      container.querySelector(Fixtures.Selector.AiEncounterToggle).click();
      container.querySelector(Fixtures.Selector.AiEncounterSubmit).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.PoolLabelSpeciesZero) !== null);
      assert.equal(container.querySelector(Fixtures.Selector.PoolLabelSpeciesZero).value, Fixtures.AiSpeciesLabel);
      assert.equal(container.querySelector(Fixtures.Selector.RegionNotesInput).value, Fixtures.AiRegionNotes);

      const ruleSelect = container.querySelector(`${Fixtures.RuleIdPrefix}${firstRuleId}`);
      ruleSelect.value = Fixtures.RuleForceOff;
      ruleSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: ruleSelect });
      const secondRuleSelect = container.querySelector(`${Fixtures.RuleIdPrefix}${secondRuleId}`);
      secondRuleSelect.value = Fixtures.RuleForceOn;
      secondRuleSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: secondRuleSelect });

      container.querySelector(Fixtures.Selector.EditorPreviewToggle).click();
      assert.ok(
        container.querySelector(Fixtures.Selector.PreviewPanel).textContent.includes(Fixtures.Messages.SaveFirstNotice),
      );

      container.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      await waitUntil(() => createdPayload !== null && previewPayload !== null);
      assert.equal(createdPayload.name, Fixtures.NewTemplateName);
      assert.deepEqual(createdPayload.tags, [Fixtures.TagCoastal, Fixtures.TagFactions]);
      assert.equal(createdPayload.variables.length, Fixtures.Two);
      assert.equal(createdPayload.entries.length, Fixtures.Two);
      assert.deepEqual(createdPayload.defaults.ruleToggles, [
        { ruleId: firstRuleId, enabled: false },
        { ruleId: secondRuleId, enabled: true },
      ]);
      assert.equal(createdPayload.defaults.encounterDefaults.species[Fixtures.Zero].label, Fixtures.AiSpeciesLabel);

      const previewVarInput = container.querySelector(Fixtures.Selector.PreviewVarFaction);
      assert.ok(previewVarInput !== null);
      previewVarInput.value = Fixtures.PreviewOverrideValue;
      previewVarInput.dispatchEvent({ type: Fixtures.InputEvent, target: previewVarInput });
      container.querySelector(Fixtures.Selector.PreviewRunBtn).click();
      await waitUntil(() => previewPayload.payload.variableValues.faction_name === Fixtures.PreviewOverrideValue);

      const previewPanel = container.querySelector(Fixtures.Selector.PreviewPanel);
      assert.ok(previewPanel.textContent.includes(Fixtures.PreviewWarningMsg));
      assert.ok(previewPanel.textContent.includes(Fixtures.PreviewErrorMsg));
      assert.ok(previewPanel.textContent.includes(Fixtures.XssPayload));
      assert.equal(previewPanel.querySelectorAll(Fixtures.Selector.ImgTag).length, Fixtures.Zero);

      const dirtyNameForDup = container.querySelector(Fixtures.Selector.EditorNameInput);
      dirtyNameForDup.value = Fixtures.UnsavedEditTitle;
      dirtyNameForDup.dispatchEvent({ type: Fixtures.InputEvent, target: dirtyNameForDup });
      container.querySelector(Fixtures.Selector.EditorDuplicateBtn).click();
      assert.equal(duplicateCalls, Fixtures.Zero);
      assert.ok(modalRoot.textContent.includes(Fixtures.Messages.DiscardDuplicatePrompt));
      findButtonByText(modalRoot, Fixtures.Dom.ConfirmDiscardDuplicateLabel).click();
      await waitUntil(() => duplicateCalls === Fixtures.One && !container.querySelector(Fixtures.Selector.EditorDuplicateBtn).disabled);
      assert.equal(container.querySelector(Fixtures.Selector.PreviewPanel).textContent.includes(Fixtures.PreviewWarningMsg), false);

      const dirtyNameForBack = container.querySelector(Fixtures.Selector.EditorNameInput);
      dirtyNameForBack.value = Fixtures.UnsavedEditTitle;
      dirtyNameForBack.dispatchEvent({ type: Fixtures.InputEvent, target: dirtyNameForBack });
      container.querySelector(Fixtures.Selector.EditorBackBtn).click();
      assert.equal(backCalled, Fixtures.Zero);
      assert.ok(modalRoot.textContent.includes(Fixtures.Messages.DiscardPrompt));
      findButtonByText(modalRoot, Fixtures.Dom.ConfirmDiscardLabel).click();
      assert.equal(backCalled, Fixtures.One);
    } finally {
      editor.destroy();
    }
  });

  it('WorldTemplateEditor preserves select options containing commas across hydrate, Save, and Preview', async () => {
    const { documentRef } = createFakeDom();
    const container = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    const modalRoot = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    documentRef.body.append(container, modalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    let updatedPayload = null;
    let previewRequest = null;

    const starterTemplate = {
      id: Fixtures.WorldTemplateId,
      builtinKey: Fixtures.StarterBuiltinKey,
      name: Fixtures.SlaveryTemplateName,
      description: Fixtures.StarterDescOne,
      tags: [Fixtures.TagMedieval],
      variables: [
        {
          key: Fixtures.SlaveryVarKey,
          label: Fixtures.SlaveryVarLabel,
          type: Fixtures.VarTypeSelect,
          defaultValue: Fixtures.SlaveryOptionComma,
          options: [Fixtures.SlaveryOptionOne, Fixtures.SlaveryOptionTwo, Fixtures.SlaveryOptionComma],
          helpText: Fixtures.Empty,
        },
      ],
      entries: [
        {
          id: Fixtures.SlaveryEntryId,
          term: Fixtures.SlaveryEntryTerm,
          category: Fixtures.EntryCategoryFaction,
          aliases: [],
          definition: Fixtures.SlaveryEntryDef,
          secretNotes: Fixtures.Empty,
          alwaysActive: false,
          defaultIncluded: true,
        },
      ],
      defaults: {},
    };

    const mockApi = {
      getProtocolDefaults: async () => ({
        groups: Fixtures.ProtocolGroups,
        sceneStyles: SceneStyle.Defaults,
        timeRollOdds: Fixtures.Ten,
      }),
      /**
       * @param {string} templateId
       * @param {Record<string, unknown>} payload
       * @returns {Promise<{template: object}>}
       */
      updateWorldTemplate: async (templateId, payload) => {
        updatedPayload = payload;
        return {
          template: {
            id: templateId,
            builtinKey: Fixtures.StarterBuiltinKey,
            ...payload,
          },
        };
      },
      /**
       * @param {string} templateId
       * @param {Record<string, unknown>} payload
       * @returns {Promise<{resolved: object}>}
       */
      previewWorldTemplate: async (templateId, payload) => {
        previewRequest = payload;
        return {
          resolved: {
            entries: [
              {
                id: Fixtures.SlaveryEntryId,
                term: Fixtures.SlaveryEntryTerm,
                category: Fixtures.EntryCategoryFaction,
                aliases: [],
                definition: payload.variableValues[Fixtures.SlaveryVarKey],
                secretNotes: Fixtures.Empty,
                alwaysActive: false,
              },
            ],
            warnings: [],
            errors: [],
          },
        };
      },
    };

    const editor = new WorldTemplateEditor({
      container,
      documentRef,
      api: mockApi,
      confirmModal,
      successAutoDismissMs: Fixtures.ShortAutoDismissMs,
    });

    try {
      editor.open(starterTemplate);
      const optionsArea = container.querySelector(Fixtures.Selector.VarOptionsZero);
      assert.equal(optionsArea.tagName, Fixtures.Dom.TagTextarea);
      assert.equal(
        optionsArea.value,
        [Fixtures.SlaveryOptionOne, Fixtures.SlaveryOptionTwo, Fixtures.SlaveryOptionComma].join(Fixtures.Newline),
      );

      container.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      await waitUntil(() => updatedPayload !== null);
      assert.deepEqual(updatedPayload.variables[Fixtures.Zero].options, [
        Fixtures.SlaveryOptionOne,
        Fixtures.SlaveryOptionTwo,
        Fixtures.SlaveryOptionComma,
      ]);
      assert.equal(updatedPayload.variables[Fixtures.Zero].defaultValue, Fixtures.SlaveryOptionComma);

      container.querySelector(Fixtures.Selector.EditorPreviewToggle).click();
      await waitUntil(() => previewRequest !== null);
      const selectEl = container.querySelector(Fixtures.Selector.PreviewVarSlavery);
      const optionValues = selectEl.querySelectorAll(Fixtures.Selector.OptionTag).map((opt) => opt.value);
      assert.ok(optionValues.includes(Fixtures.SlaveryOptionComma));
      assert.equal(previewRequest.variableValues[Fixtures.SlaveryVarKey], Fixtures.SlaveryOptionComma);
    } finally {
      editor.destroy();
    }
  });

  it('Closed WorldTemplateEditor never hijacks #library-shell when protocol defaults or auto-dismiss banner settle after clicking Back', async () => {
    const { documentRef } = createFakeDom();
    const container = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    const modalRoot = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    documentRef.body.append(container, modalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const protocolGate = createDeferred();
    let protocolCalls = Fixtures.Zero;

    const mockApi = {
      listWorldTemplates: async () => ({
        items: [
          {
            id: Fixtures.WorldTemplateId,
            builtinKey: null,
            name: Fixtures.StarterNameOne,
            description: Fixtures.StarterDescOne,
            tags: [],
            variableCount: Fixtures.Zero,
            entryCount: Fixtures.Zero,
          },
        ],
        total: Fixtures.One,
        nextCursor: null,
      }),
      listCharacterTemplates: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
      getProtocolDefaults: async () => {
        protocolCalls += Fixtures.One;
        if (protocolCalls === Fixtures.One) {
          await protocolGate.promise;
        }
        return {
          groups: Fixtures.ProtocolGroups,
          sceneStyles: SceneStyle.Defaults,
          timeRollOdds: Fixtures.Ten,
        };
      },
      /**
       * @param {Record<string, unknown>} payload
       * @returns {Promise<{template: object}>}
       */
      createWorldTemplate: async (payload) => ({
        template: {
          id: Fixtures.WorldTemplateSavedId,
          builtinKey: null,
          ...payload,
        },
      }),
    };

    const view = new LibraryView({
      container,
      documentRef,
      api: mockApi,
      confirmModal,
      searchDebounceMs: Fixtures.FastDebounceMs,
      successAutoDismissMs: Fixtures.TinyAutoDismissMs,
    });

    try {
      await view.open();
      container.querySelector(Fixtures.Selector.NewBtn).click();
      assert.ok(container.querySelector(Fixtures.Selector.EditorRoot) !== null);
      container.querySelector(Fixtures.Selector.EditorBackBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.Shell) !== null);

      protocolGate.resolve();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.TinySettleWaitMs));
      assert.ok(container.querySelector(Fixtures.Selector.Shell) !== null);
      assert.equal(container.querySelector(Fixtures.Selector.EditorRoot), null);

      container.querySelector(Fixtures.Selector.NewBtn).click();
      const nameInput = container.querySelector(Fixtures.Selector.EditorNameInput);
      nameInput.value = Fixtures.NewTemplateName;
      nameInput.dispatchEvent({ type: Fixtures.InputEvent, target: nameInput });
      container.querySelector(Fixtures.Selector.EditorSaveBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.EditorDuplicateBtn) !== null);
      container.querySelector(Fixtures.Selector.EditorBackBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.Shell) !== null);

      await new Promise((resolve) => setTimeout(resolve, Fixtures.TinySettleWaitMs));
      assert.ok(container.querySelector(Fixtures.Selector.Shell) !== null);
      assert.equal(container.querySelector(Fixtures.Selector.EditorRoot), null);
    } finally {
      view.destroy();
    }
  });

  it('GlossaryTab Save as template validates name & description with aria-invalid, submits with loading state, resets on campaign switch, and Open Library opens saved template in LibraryView', async () => {
    const { documentRef, windowRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const saveGate = createDeferred();
    let savedRequestPayload = null;

    const savedTemplateRecord = {
      id: Fixtures.WorldTemplateSavedId,
      builtinKey: null,
      name: Fixtures.SaveTemplateFormName,
      description: Fixtures.SaveTemplateFormDesc,
      tags: [],
      variables: [],
      entries: [
        {
          id: Fixtures.SavedEntryId,
          term: Fixtures.IronPactTerm,
          category: Fixtures.EntryCategoryFaction,
          aliases: [],
          definition: Fixtures.IronPactDef,
          secretNotes: Fixtures.Empty,
          alwaysActive: true,
          defaultIncluded: true,
        },
      ],
      defaults: {},
    };

    const fakeFetch = async (url, init = {}) => {
      const method = (init.method ?? Fixtures.Http.Get).toUpperCase();
      const parsed = new URL(url, Fixtures.BaseOrigin);
      const route = `${method} ${parsed.pathname}`;

      if (route === Fixtures.Http.HealthRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          status: Fixtures.HealthStatusOk,
          sync: { mode: Fixtures.SyncModeLocalOnly, status: Fixtures.SyncModeLocalOnly },
          dailySpend: { totalUsd: Fixtures.Zero, unpricedCount: Fixtures.Zero, callCount: Fixtures.Zero },
        });
      }
      if (route === Fixtures.Http.SettingsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          models: { director: Fixtures.ModelDirector, composer: Fixtures.ModelComposer },
          sceneStyles: SceneStyle.Defaults,
          publicOdds: Fixtures.Ten,
          privateOdds: Fixtures.Five,
          scribeInterval: Fixtures.Five,
          pedantEnabled: false,
          dailyWarnUsd: null,
          apiKey: { configured: true, source: Fixtures.ApiKeySourceEnv },
        });
      }
      if (route === Fixtures.Http.ModelsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          defaults: {},
          openrouter: [],
          fetchedAt: null,
          stale: false,
          warning: null,
        });
      }
      if (route === Fixtures.Http.CampaignsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [
            {
              id: Fixtures.CampaignId,
              title: Fixtures.CampaignTitle,
              campaignType: Fixtures.CampaignTypeEnsemble,
              premise: Fixtures.CampaignPremise,
              styleNotes: Fixtures.Empty,
              sceneState: {
                location: Fixtures.CampaignLocation,
                day: Fixtures.One,
                timeLabel: Fixtures.CampaignTimeMorning,
                type: Fixtures.CampaignScenePublic,
                present: [],
                remote: [],
              },
              encounterConfig: { species: [], genders: [], ageBrackets: [], stances: [], regionNotes: Fixtures.Empty },
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        });
      }
      if (route === `${Fixtures.Http.CampaignsPrefix}${Fixtures.CampaignId}${Fixtures.Http.GlossarySuffix}`) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [
            {
              id: Fixtures.GlossaryIdOne,
              term: Fixtures.IronPactTerm,
              category: Fixtures.EntryCategoryFaction,
              aliases: [],
              definition: Fixtures.IronPactDef,
              secretNotes: Fixtures.Empty,
              alwaysActive: true,
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        });
      }
      if (route === `${Fixtures.Http.PostCampaignsPrefix}${Fixtures.CampaignId}${Fixtures.Http.SaveAsTemplateSuffix}`) {
        savedRequestPayload = JSON.parse(init.body);
        await saveGate.promise;
        return jsonResponse(Fixtures.CreatedStatus, { template: savedTemplateRecord });
      }
      if (route === `${Fixtures.Http.GetWorldTemplatePrefix}${Fixtures.WorldTemplateSavedId}`) {
        return jsonResponse(Fixtures.OkStatus, { template: savedTemplateRecord });
      }
      if (route === Fixtures.Http.WorldTemplatesRoute) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.One, nextCursor: null });
      }
      if (route === Fixtures.Http.CharacterTemplatesRoute) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route === Fixtures.Http.ProtocolDefaultsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          groups: Fixtures.ProtocolGroups,
          sceneStyles: SceneStyle.Defaults,
          timeRollOdds: Fixtures.Ten,
        });
      }
      if (
        route.endsWith(Fixtures.Http.TurnsSuffix) ||
        route.endsWith(Fixtures.Http.CharactersSuffix) ||
        route.endsWith(Fixtures.Http.EncounterNpcsSuffix) ||
        route.endsWith(Fixtures.Http.HooksSuffix) ||
        route.endsWith(Fixtures.Http.MemorySuffix) ||
        route.endsWith(Fixtures.Http.FindingsSuffix) ||
        route.endsWith(Fixtures.Http.RulingsSuffix)
      ) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route.endsWith(Fixtures.Http.BrainSuffix)) {
        return jsonResponse(Fixtures.OkStatus, {
          covered: Fixtures.Zero,
          pending: Fixtures.Zero,
          needsReview: Fixtures.Zero,
          running: false,
          modelConfigured: true,
          lastRound: null,
        });
      }
      if (route.endsWith(Fixtures.Http.BookkeepingSuffix)) {
        return jsonResponse(Fixtures.OkStatus, { pending: false, lastCompletedSeq: Fixtures.Zero, lastError: null });
      }
      return jsonResponse(Fixtures.OkStatus, {});
    };

    const api = new WorldsApi({ csrfToken: Fixtures.CsrfToken, fetchImpl: fakeFetch, documentRef });
    const app = new WorldsApp({
      api,
      rootElement: root,
      documentRef,
      windowRef,
      brainRefreshDebounceMs: Fixtures.Zero,
      successAutoDismissMs: Fixtures.ShortAutoDismissMs,
    });

    try {
      await app.init();
      assert.equal(root.querySelector(Fixtures.Selector.GlobalStatusBanner).textContent, Fixtures.Empty);
      await waitUntil(() => documentRef.title === Fixtures.CampaignDocumentTitle);

      root.querySelector(Fixtures.InspectorToggleBtnSelector).click();
      root.querySelector(Fixtures.Selector.DrawerTabWorld).click();
      await waitUntil(() => root.querySelector(Fixtures.Selector.SaveTemplateToggle) !== null);

      root.querySelector(Fixtures.Selector.SaveTemplateToggle).click();
      const form = root.querySelector(Fixtures.Selector.SaveTemplateForm);
      assert.ok(form !== null);

      const formButtons = form.querySelectorAll(Fixtures.Selector.ActionRowButtons);
      assert.equal(formButtons[Fixtures.Zero].textContent, Fixtures.Dom.CancelLabel);
      assert.equal(formButtons[Fixtures.One].textContent, Fixtures.Dom.SaveTemplateLabel);

      const nameInput = root.querySelector(Fixtures.Selector.SaveTemplateName);
      assert.equal(nameInput.value, Fixtures.CampaignTitle);
      nameInput.value = Fixtures.Empty;
      nameInput.dispatchEvent({ type: Fixtures.InputEvent, target: nameInput });
      form.dispatchEvent({ type: Fixtures.SubmitEvent, target: form });
      assert.equal(
        root.querySelector(Fixtures.Selector.SaveTemplateName).getAttribute(Fixtures.AriaInvalid),
        Fixtures.TrueStr,
      );

      const validNameInput = root.querySelector(Fixtures.Selector.SaveTemplateName);
      validNameInput.value = Fixtures.SaveTemplateFormName;
      validNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: validNameInput });
      const badDescInput = root.querySelector(Fixtures.Selector.SaveTemplateDesc);
      badDescInput.value = Fixtures.ForbiddenDescPayload;
      badDescInput.dispatchEvent({ type: Fixtures.InputEvent, target: badDescInput });
      root.querySelector(Fixtures.Selector.SaveTemplateForm).dispatchEvent({
        type: Fixtures.SubmitEvent,
        target: root.querySelector(Fixtures.Selector.SaveTemplateForm),
      });
      assert.equal(
        root.querySelector(Fixtures.Selector.SaveTemplateDesc).getAttribute(Fixtures.AriaInvalid),
        Fixtures.TrueStr,
      );

      const descInput = root.querySelector(Fixtures.Selector.SaveTemplateDesc);
      descInput.value = Fixtures.SaveTemplateFormDesc;
      descInput.dispatchEvent({ type: Fixtures.InputEvent, target: descInput });
      const encCheck = root.querySelector(Fixtures.Selector.SaveTemplateEncounters);
      encCheck.checked = true;
      encCheck.dispatchEvent({ type: Fixtures.ChangeEvent, target: encCheck });
      const rulesCheck = root.querySelector(Fixtures.Selector.SaveTemplateRules);
      rulesCheck.checked = true;
      rulesCheck.dispatchEvent({ type: Fixtures.ChangeEvent, target: rulesCheck });

      root.querySelector(Fixtures.Selector.SaveTemplateForm).dispatchEvent({
        type: Fixtures.SubmitEvent,
        target: root.querySelector(Fixtures.Selector.SaveTemplateForm),
      });
      assert.equal(root.querySelector(Fixtures.Selector.SaveTemplateSubmit).textContent, Fixtures.Dom.SavingLabel);

      saveGate.resolve();
      await waitUntil(() => root.querySelector(Fixtures.Selector.OpenLibraryBtn) !== null);
      assert.deepEqual(savedRequestPayload, {
        name: Fixtures.SaveTemplateFormName,
        description: Fixtures.SaveTemplateFormDesc,
        includeEncounters: true,
        includeRules: true,
      });

      root.querySelector(Fixtures.Selector.OpenLibraryBtn).click();
      await waitUntil(() => {
        const editorName = root.querySelector(Fixtures.Selector.EditorNameInput);
        return editorName !== null && editorName.value === Fixtures.SaveTemplateFormName;
      });
      assert.equal(root.querySelector(Fixtures.WorkspaceGridSelector).classList.contains(Fixtures.HiddenClass), true);
      assert.equal(root.querySelector(Fixtures.LibraryViewSelector).classList.contains(Fixtures.HiddenClass), false);
      assert.equal(root.querySelector(Fixtures.DrawerBackdropSelector).classList.contains(Fixtures.HiddenClass), true);
      assert.equal(documentRef.title, Fixtures.LibraryTitle);
    } finally {
      app.destroy();
    }

    const standaloneDoc = createFakeDom().documentRef;
    const tab = new GlossaryTab({
      documentRef: standaloneDoc,
      callbacks: {
        onLoadGlossary: async () => {},
        onCreateGlossaryEntry: async () => {},
        onUpdateGlossaryEntry: async () => {},
        onRequestDeleteGlossaryEntry: () => {},
        onSaveAsWorldTemplate: async () => savedTemplateRecord,
        onOpenLibrary: () => {},
      },
      requestRender: () => {},
    });
    tab.setCampaign(Fixtures.CampaignId, { campaignTitle: Fixtures.CampaignTitle });
    const builtBefore = tab.build();
    builtBefore.querySelector(Fixtures.Selector.SaveTemplateToggle).click();
    const builtOpen = tab.build();
    assert.ok(builtOpen.querySelector(Fixtures.Selector.SaveTemplateForm) !== null);
    tab.setCampaign(Fixtures.SecondCampaignId, { campaignTitle: Fixtures.SecondCampaignTitle });
    const builtAfterSwitch = tab.build();
    assert.equal(builtAfterSwitch.querySelector(Fixtures.Selector.SaveTemplateForm), null);
  });
});

const Task4Fixtures = Object.freeze({
  FunctionType: 'function',
  RoleParam: 'role',
  Slash: '/',
  EntriesPathSegment: '/entries',
  MaxLabelLength: 120,
  OverMaxNameLen: 61,
  OverMaxCampaignLen: 115,
  CharRepeatA: 'A',
  CharRepeatB: 'B',
  RolePlayer: 'player',
  RoleCast: 'cast',
  TierMain: 'main',
  TierRecurring: 'recurring',
  TokenRose: 'rose',
  TokenTeal: 'teal',
  InitialsRw: 'RW',
  InitialsBad: 'ABCDE',
  NarratorName: '  Narrator  ',
  NarratorDot: 'Narrator.',
  NarratorQuoted: "'Narrator'",
  NarratorHonorific: 'Narrator-san',
  PunctuationAbout: '...',
  DirtyCampaignTitle: 'Act 1 -> Harbor <Draft>',
  SanitizedDefaultLabel: 'Lyra (Act 1 - Harbor Draft)',
  UpdatedTwoWordName: 'Maren Sol',
  DerivedAutoInitials: 'MS',
  MissingTemplateId: 'missing-404',
  NotFoundErrorText: 'Character template not found.',
  TabCastCards: 'cast_cards',
  TabCastCountOne: 'Cast Cards (1)',
  ValidPlayerLabel: 'Stormwatch Explorer',
  ValidPlayerName: 'Kaelen',
  ValidAliases: 'Kael, Stormblade',
  AliasKael: 'Kael',
  AliasStormblade: 'Stormblade',
  CardAge: '28',
  CardHair: 'Dark windswept hair',
  CardEyes: 'Amber',
  CardHeight: '5ft 11in',
  CardBody: 'Lean climber build',
  CardFace: 'Weathered features',
  CardFeatures: 'Silver compass pendant',
  CardPersonality: 'Curious, calm under pressure.',
  CardTraits: 'Observant, stubborn',
  CardHabits: 'Sketches maps in margins',
  CardBehavior: 'Measures exits first',
  CardLikes: 'Warm tea, old charts',
  CardDislikes: 'Broken oaths',
  CardOrientation: 'Bisexual',
  CardKinks: 'Slow-burn trust',
  CardSexLikes: 'Quiet closeness',
  CardSexDislikes: 'Coercion',
  CardSpeakingStyle: 'Dry and measured',
  CardSpeakingQuirks: 'Uses nautical metaphors',
  CardScenario: 'Charting the sunken straits.',
  CardNote: 'Keeps a hidden ledger.',
  SpeechLineOne: 'Check the tide before you cast off.',
  SpeechLineTwo: 'Every harbor has two ledgers.',
  LoreKindStatus: 'status',
  LoreKindKnowledge: 'knowledge',
  LoreAboutMira: 'Mira',
  LoreTextStatus: 'Carries an expired guild charter.',
  LoreTextRel: 'Owes Mira a safe passage south.',
  LoreTextBad: 'Bad <tag> lore entry',
  AiWorldName: 'Sunken Straits',
  AiWorldDesc: 'Flooded archipelagos and lantern-lit trade guilds.',
  AiConcept: 'Disgraced cartographer turned harbor courier',
  AiGenPlayerName: 'Orin',
  AiGenCastName: 'Vespera',
  AiGenPersonality: 'Sharp-tongued tactician who never forgets a debt.',
  AiRegenPersonality: 'Quietly calculating, masking warmth behind crisp formality.',
  AiRegenSpeech: 'If the lanterns go dark, follow the bell.',
  PlayerTemplateId: 'ct-player-new-1',
  CastTemplateId: 'ct-cast-new-1',
  CastTemplateDupId: 'ct-cast-dup-1',
  CampaignPlayerId: 'char-player-1',
  CampaignCastId: 'char-cast-1',
  CampaignPlayerName: 'Lyra',
  CampaignPlayerSlug: 'lyra',
  CampaignCastName: 'Dorian',
  CampaignCastSlug: 'dorian',
  SavedPlayerTemplateId: 'ct-saved-player-1',
  SavedCastTemplateId: 'ct-saved-cast-1',
  ForbiddenLabel: 'Bad <script> Label',
  AllowedPlayerGenKeys: Object.freeze(['scenario', 'nameHint', 'concept', 'modelOverride']),
  AllowedCharacterGenKeys: Object.freeze(['scenario', 'player', 'existingCast', 'concept', 'tier', 'modelOverride']),
  AllowedFieldGenKeys: Object.freeze(['scenario', 'player', 'characterDraft', 'fieldName', 'guidance', 'modelOverride']),
  ForbiddenCardKeys: Object.freeze(['filedFactIds', 'persona', 'voiceNotes']),
  FieldPersonality: 'personalitySummary',
  FieldSpeechExample: 'speechExample',
  Avatar: Object.freeze({
    ImageSize: 256,
    WebpMime: 'image/webp',
    PngMime: 'image/png',
    DataUriPrefix: 'data:',
    Base64Marker: ';base64,',
    SampleBase64: 'UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=',
    BlobUrlPrefix: 'blob:test-avatar-',
    ModelId: 'openai/gpt-image-1',
    PromptText: 'Detailed lantern-lit fantasy portrait',
    UpdatedAtOne: '2026-12-15T10:00:00Z',
    UpdatedAtTwo: '2026-12-15T11:00:00Z',
    UrlPrefix: '/api/library/characters/',
    UrlSuffix: '/avatar?v=',
  }),
  Http: Object.freeze({
    GetCharacterPrefix: 'GET /api/campaigns/',
    CharactersSegment: '/characters/',
    SaveToLibrarySuffix: '/save-to-library',
    LibraryCharactersPrefix: 'GET /api/library/characters/',
    DeleteLibraryCharactersPrefix: 'DELETE /api/library/characters/',
    LibraryAvatarSuffix: '/avatar',
    LibraryAvatarGenSuffix: '/avatar/generate',
    PutPrefix: 'PUT ',
    PostPrefix: 'POST ',
  }),
  Selector: Object.freeze({
    EditorRoot: '.character-editor-shell',
    BackBtn: '#character-editor-back-btn',
    DuplicateBtn: '#char-editor-duplicate-btn',
    DeleteBtn: '#char-editor-delete-btn',
    SaveBtn: '#char-editor-save-btn',
    EditPortraitBtn: '#char-editor-change-avatar-btn',
    LabelInput: '#char-editor-label-input',
    NameInput: '#char-editor-name-input',
    AliasesInput: '#char-editor-aliases-input',
    TierSelect: '#char-editor-tier-select',
    InitialsInput: '#char-editor-initials-input',
    AiToggleBtn: '#char-editor-ai-toggle-btn',
    AiWorldSelect: '#char-editor-ai-world-select',
    AiContextInput: '#char-editor-ai-context-input',
    AiConceptInput: '#char-editor-ai-concept-input',
    AiCancelBtn: '#char-editor-ai-cancel-btn',
    AiGenerateBtn: '#char-editor-ai-generate-btn',
    CardFieldPrefix: '#char-card-',
    ExampleAddBtn: '#char-example-add',
    ExampleInputZero: '#char-example-0',
    ExampleInputOne: '#char-example-1',
    RegenPersonalityBtn: '#char-regen-personalitySummary',
    RegenSpeechBtn: '#char-regen-speechExample',
    AddLorebookBtn: '#char-editor-add-lorebook-btn',
    LoreAboutZero: '#char-editor-lore-about-0',
    LoreTextZero: '#char-editor-lore-text-0',
    LoreKindOne: '#char-editor-lore-kind-1',
    LoreAboutOne: '#char-editor-lore-about-1',
    LoreTextOne: '#char-editor-lore-text-1',
    SectionBtnBasics: '#char-editor-section-btn-basics',
    SectionBtnLorebook: '#char-editor-section-btn-lorebook',
    SectionBtnRelationships: '#char-editor-section-btn-relationships',
    SectionBtnAppearance: '#char-editor-section-btn-appearance',
    SectionBtnPersonality: '#char-editor-section-btn-personality',
    SectionBtnRole: '#char-editor-section-btn-role',
    SectionBtnIntimacy: '#char-editor-section-btn-intimacy',
    FooterPrimaryButtons: '.character-editor-footer-primary button',
    PortraitImg: '.char-avatar-preview-img',
    AvatarTabGenerate: '#avatar-tab-generate',
    AvatarPromptInput: '#avatar-prompt-input',
    AvatarResetPromptBtn: '#avatar-reset-prompt-btn',
    AvatarGenerateBtn: '#avatar-generate-btn',
    AvatarSaveBtn: '#avatar-save-btn',
    AvatarRemoveBtn: '#avatar-remove-btn',
    CharSaveLibToggle: '#char-save-library-toggle',
    CharSaveLibForm: '#char-save-library-form',
    CharSaveLibLabel: '#char-save-library-label',
    CharSaveLibCancel: '#char-save-library-cancel',
    CharSaveLibSubmit: '#char-save-library-submit',
    CharOpenLibBtn: '#char-open-library-btn',
    AlertSuccess: '.inline-alert.is-success',
    DrawerTabCast: '#drawer-tab-cast',
    CastOpenBtnPrefix: '#cast-open-',
  }),
  Copy: Object.freeze({
    CreateLabel: 'Create',
    ConfirmRemoveAvatar: 'Remove Avatar',
    ExpectedPlayerDefaultLabel: 'Lyra (Iron Crown)',
    ExpectedCastDefaultLabel: 'Dorian (Iron Crown)',
    SavedNoticeText: 'Saved "Lyra (Iron Crown)" to Library.',
    DeletedCharacterBanner: 'Character template deleted.',
    ExpectedContextJoin: 'Sunken Straits: Flooded archipelagos and lantern-lit trade guilds.',
    CampaignCallbackError: 'Campaign avatar callback must not be called when avatarAdapter is supplied.',
    RepeatPromptText: 'Lantern-lit velvet cloak portrait',
  }),
});

describe('Task 4 — CharacterEditorView Library Mode, AvatarEditorModal Library Adapter & Save-to-Library', () => {
  it('validates CharacterEditorView Library fields with aria-invalid, enforces Player vs Cast rules, round-trips through real CharacterTemplate.validateInput, and guards dirty Back/Duplicate/Delete', async () => {
    const { documentRef } = createFakeDom();
    const container = documentRef.createElement(Fixtures.Dom.HtmlSection);
    const modalRoot = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    documentRef.body.append(container, modalRoot);

    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    const createdPayloads = [];
    const updatedPayloads = [];
    let duplicatedCount = Fixtures.Zero;
    let deletedId = null;
    let backCount = Fixtures.Zero;

    const fakeApi = {
      listWorldTemplates: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
      createCharacterTemplate: async (payload) => {
        createdPayloads.push(payload);
        return {
          characterTemplate: {
            id: Task4Fixtures.PlayerTemplateId,
            slug: Fixtures.PlayerSlug,
            hasAvatar: false,
            avatarUpdatedAt: null,
            avatarPrompt: Fixtures.Empty,
            ...payload,
          },
        };
      },
      updateCharacterTemplate: async (templateId, payload) => {
        updatedPayloads.push({ templateId, payload });
        return {
          characterTemplate: {
            id: templateId,
            slug: Fixtures.CastSlug,
            hasAvatar: false,
            avatarUpdatedAt: null,
            avatarPrompt: Fixtures.Empty,
            ...payload,
          },
        };
      },
      duplicateCharacterTemplate: async () => {
        duplicatedCount += Fixtures.One;
        return {
          characterTemplate: {
            id: Task4Fixtures.CastTemplateDupId,
            role: Task4Fixtures.RoleCast,
            label: `${Fixtures.CopyPrefix}${Task4Fixtures.ValidPlayerLabel}`,
            name: Task4Fixtures.ValidPlayerName,
            slug: Fixtures.CastSlug,
            aliases: [],
            tier: Task4Fixtures.TierRecurring,
            card: CharacterCard.empty().toObject(),
            lorebookEntries: [],
            presetRelationships: [],
            avatarToken: Task4Fixtures.TokenTeal,
            avatarInitials: Task4Fixtures.InitialsRw,
            hasAvatar: false,
            avatarUpdatedAt: null,
            avatarPrompt: Fixtures.Empty,
          },
        };
      },
      deleteCharacterTemplate: async (templateId) => {
        deletedId = templateId;
        return { deleted: true, id: templateId };
      },
      characterTemplateAvatarUrl: (templateId, updatedAt) => `${Task4Fixtures.Avatar.UrlPrefix}${templateId}${Task4Fixtures.Avatar.UrlSuffix}${updatedAt ?? Fixtures.Empty}`,
    };

    const editor = new CharacterEditorView({
      container,
      documentRef,
      api: fakeApi,
      confirmModal,
      onCancel: () => {
        backCount += Fixtures.One;
      },
    });

    editor.open({ sourceMode: CharacterEditorView.Mode.Library, template: null, defaultRole: Task4Fixtures.RolePlayer });

    assert.equal(container.querySelector(Task4Fixtures.Selector.TierSelect), null);
    assert.equal(container.querySelector(Task4Fixtures.Selector.SectionBtnLorebook), null);
    assert.equal(container.querySelector(Task4Fixtures.Selector.SectionBtnRelationships), null);
    assert.equal(container.querySelector(Task4Fixtures.Selector.EditPortraitBtn).disabled, true);
    assert.ok(container.querySelectorAll(Fixtures.RequiredMarkerSelector).length >= Fixtures.Two);

    const footerBtns = container.querySelectorAll(Task4Fixtures.Selector.FooterPrimaryButtons);
    assert.equal(footerBtns[footerBtns.length - Fixtures.Two].textContent, Fixtures.Dom.CancelLabel);
    assert.equal(footerBtns[footerBtns.length - Fixtures.One].textContent, Task4Fixtures.Copy.CreateLabel);

    container.querySelector(Task4Fixtures.Selector.SaveBtn).click();
    assert.equal(
      container.querySelector(Task4Fixtures.Selector.LabelInput).getAttribute(Fixtures.AriaInvalid),
      Fixtures.TrueStr,
    );
    assert.equal(
      container.querySelector(Task4Fixtures.Selector.NameInput).getAttribute(Fixtures.AriaInvalid),
      Fixtures.TrueStr,
    );
    assert.equal(documentRef.activeElement.id, container.querySelector(Task4Fixtures.Selector.LabelInput).id);
    assert.equal(createdPayloads.length, Fixtures.Zero);

    const labelInput = container.querySelector(Task4Fixtures.Selector.LabelInput);
    labelInput.value = Task4Fixtures.ValidPlayerLabel;
    labelInput.dispatchEvent({ type: Fixtures.InputEvent, target: labelInput });

    const nameInput = container.querySelector(Task4Fixtures.Selector.NameInput);
    nameInput.value = Task4Fixtures.NarratorName;
    nameInput.dispatchEvent({ type: Fixtures.InputEvent, target: nameInput });
    container.querySelector(Task4Fixtures.Selector.SaveBtn).click();
    assert.equal(
      container.querySelector(Task4Fixtures.Selector.NameInput).getAttribute(Fixtures.AriaInvalid),
      Fixtures.TrueStr,
    );
    assert.equal(createdPayloads.length, Fixtures.Zero);

    const overlongName = Task4Fixtures.CharRepeatA.repeat(Task4Fixtures.OverMaxNameLen);
    const nameInputTwo = container.querySelector(Task4Fixtures.Selector.NameInput);
    nameInputTwo.value = overlongName;
    nameInputTwo.dispatchEvent({ type: Fixtures.InputEvent, target: nameInputTwo });
    container.querySelector(Task4Fixtures.Selector.SaveBtn).click();
    assert.equal(
      container.querySelector(Task4Fixtures.Selector.NameInput).getAttribute(Fixtures.AriaInvalid),
      Fixtures.TrueStr,
    );
    assert.equal(createdPayloads.length, Fixtures.Zero);

    const validNameInput = container.querySelector(Task4Fixtures.Selector.NameInput);
    validNameInput.value = Task4Fixtures.ValidPlayerName;
    validNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: validNameInput });

    const aliasesInput = container.querySelector(Task4Fixtures.Selector.AliasesInput);
    aliasesInput.value = Task4Fixtures.ValidAliases;
    aliasesInput.dispatchEvent({ type: Fixtures.InputEvent, target: aliasesInput });

    const initialsInput = container.querySelector(Task4Fixtures.Selector.InitialsInput);
    initialsInput.value = Task4Fixtures.InitialsBad;
    initialsInput.dispatchEvent({ type: Fixtures.InputEvent, target: initialsInput });
    container.querySelector(Task4Fixtures.Selector.SaveBtn).click();
    assert.equal(
      container.querySelector(Task4Fixtures.Selector.InitialsInput).getAttribute(Fixtures.AriaInvalid),
      Fixtures.TrueStr,
    );
    assert.equal(createdPayloads.length, Fixtures.Zero);

    const validInitials = container.querySelector(Task4Fixtures.Selector.InitialsInput);
    validInitials.value = Task4Fixtures.InitialsRw;
    validInitials.dispatchEvent({ type: Fixtures.InputEvent, target: validInitials });

    const sectionCardFields = [
      [
        Task4Fixtures.Selector.SectionBtnAppearance,
        {
          age: Task4Fixtures.CardAge,
          hair: Task4Fixtures.CardHair,
          eyes: Task4Fixtures.CardEyes,
          height: Task4Fixtures.CardHeight,
          body: Task4Fixtures.CardBody,
          face: Task4Fixtures.CardFace,
          features: Task4Fixtures.CardFeatures,
        },
      ],
      [
        Task4Fixtures.Selector.SectionBtnPersonality,
        {
          personalitySummary: Task4Fixtures.CardPersonality,
          traits: Task4Fixtures.CardTraits,
          habits: Task4Fixtures.CardHabits,
          behavior: Task4Fixtures.CardBehavior,
          likes: Task4Fixtures.CardLikes,
          dislikes: Task4Fixtures.CardDislikes,
          speakingStyle: Task4Fixtures.CardSpeakingStyle,
          speakingQuirks: Task4Fixtures.CardSpeakingQuirks,
        },
      ],
      [
        Task4Fixtures.Selector.SectionBtnRole,
        {
          scenario: Task4Fixtures.CardScenario,
          characterNote: Task4Fixtures.CardNote,
        },
      ],
      [
        Task4Fixtures.Selector.SectionBtnIntimacy,
        {
          sexualityOrientation: Task4Fixtures.CardOrientation,
          sexualityKinks: Task4Fixtures.CardKinks,
          sexualityLikes: Task4Fixtures.CardSexLikes,
          sexualityDislikes: Task4Fixtures.CardSexDislikes,
        },
      ],
    ];
    for (const [sectionSelector, fieldEntries] of sectionCardFields) {
      container.querySelector(sectionSelector).click();
      for (const [fieldName, fieldVal] of Object.entries(fieldEntries)) {
        const control = container.querySelector(`${Task4Fixtures.Selector.CardFieldPrefix}${fieldName}`);
        assert.ok(control !== null);
        control.value = fieldVal;
        control.dispatchEvent({ type: Fixtures.InputEvent, target: control });
      }
    }

    container.querySelector(Task4Fixtures.Selector.SectionBtnPersonality).click();
    container.querySelector(Task4Fixtures.Selector.ExampleAddBtn).click();
    const exampleZero = container.querySelector(Task4Fixtures.Selector.ExampleInputZero);
    exampleZero.value = Task4Fixtures.SpeechLineOne;
    exampleZero.dispatchEvent({ type: Fixtures.InputEvent, target: exampleZero });
    container.querySelector(Task4Fixtures.Selector.ExampleAddBtn).click();
    const exampleOne = container.querySelector(Task4Fixtures.Selector.ExampleInputOne);
    exampleOne.value = Task4Fixtures.SpeechLineTwo;
    exampleOne.dispatchEvent({ type: Fixtures.InputEvent, target: exampleOne });

    container.querySelector(Task4Fixtures.Selector.SaveBtn).click();
    await waitUntil(() => createdPayloads.length === Fixtures.One);

    const playerPayload = createdPayloads[Fixtures.Zero];
    assert.equal(playerPayload.role, Task4Fixtures.RolePlayer);
    assert.equal(playerPayload.tier, Task4Fixtures.TierMain);
    assert.deepEqual(playerPayload.aliases, [Task4Fixtures.AliasKael, Task4Fixtures.AliasStormblade]);
    assert.deepEqual(playerPayload.card.speechExamples, [Task4Fixtures.SpeechLineOne, Task4Fixtures.SpeechLineTwo]);
    for (const forbiddenKey of Task4Fixtures.ForbiddenCardKeys) {
      assert.equal(Object.hasOwn(playerPayload, forbiddenKey), false);
      assert.equal(Object.hasOwn(playerPayload.card, forbiddenKey), false);
    }
    const validatedPlayer = CharacterTemplate.validateInput(playerPayload);
    assert.equal(validatedPlayer.role, Task4Fixtures.RolePlayer);
    assert.equal(validatedPlayer.tier, Task4Fixtures.TierMain);

    editor.open({
      sourceMode: CharacterEditorView.Mode.Library,
      template: {
        id: Task4Fixtures.CastTemplateId,
        role: Task4Fixtures.RoleCast,
        label: Task4Fixtures.ValidPlayerLabel,
        name: Task4Fixtures.ValidPlayerName,
        slug: Fixtures.CastSlug,
        aliases: [Task4Fixtures.AliasKael],
        tier: Task4Fixtures.TierMain,
        card: CharacterCard.empty().toObject(),
        lorebookEntries: [],
        presetRelationships: [],
        avatarToken: Task4Fixtures.TokenTeal,
        avatarInitials: Task4Fixtures.InitialsRw,
        hasAvatar: false,
        avatarUpdatedAt: null,
        avatarPrompt: Fixtures.Empty,
      },
      defaultRole: Task4Fixtures.RoleCast,
    });
    assert.ok(container.querySelector(Task4Fixtures.Selector.TierSelect) !== null);
    assert.ok(container.querySelector(Task4Fixtures.Selector.SectionBtnLorebook) !== null);
    assert.ok(container.querySelector(Task4Fixtures.Selector.SectionBtnRelationships) !== null);

    const tierSelect = container.querySelector(Task4Fixtures.Selector.TierSelect);
    tierSelect.value = Task4Fixtures.TierRecurring;
    tierSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: tierSelect });

    container.querySelector(Task4Fixtures.Selector.SectionBtnLorebook).click();
    container.querySelector(Task4Fixtures.Selector.AddLorebookBtn).click();
    const loreTextZero = container.querySelector(Task4Fixtures.Selector.LoreTextZero);
    loreTextZero.value = Task4Fixtures.LoreTextStatus;
    loreTextZero.dispatchEvent({ type: Fixtures.InputEvent, target: loreTextZero });

    container.querySelector(Task4Fixtures.Selector.AddLorebookBtn).click();
    const loreKindOne = container.querySelector(Task4Fixtures.Selector.LoreKindOne);
    loreKindOne.value = Task4Fixtures.LoreKindKnowledge;
    loreKindOne.dispatchEvent({ type: Fixtures.ChangeEvent, target: loreKindOne });
    assert.ok(container.querySelector(Task4Fixtures.Selector.LoreAboutOne) !== null);

    const loreAboutOneBad = container.querySelector(Task4Fixtures.Selector.LoreAboutOne);
    loreAboutOneBad.value = Task4Fixtures.PunctuationAbout;
    loreAboutOneBad.dispatchEvent({ type: Fixtures.InputEvent, target: loreAboutOneBad });
    const loreTextOneBad = container.querySelector(Task4Fixtures.Selector.LoreTextOne);
    loreTextOneBad.value = Task4Fixtures.LoreTextBad;
    loreTextOneBad.dispatchEvent({ type: Fixtures.InputEvent, target: loreTextOneBad });
    container.querySelector(Task4Fixtures.Selector.SaveBtn).click();
    assert.equal(
      container.querySelector(Task4Fixtures.Selector.LoreAboutOne).getAttribute(Fixtures.AriaInvalid),
      Fixtures.TrueStr,
    );
    assert.equal(
      container.querySelector(Task4Fixtures.Selector.LoreTextOne).getAttribute(Fixtures.AriaInvalid),
      Fixtures.TrueStr,
    );
    assert.equal(updatedPayloads.length, Fixtures.Zero);

    const loreAboutOne = container.querySelector(Task4Fixtures.Selector.LoreAboutOne);
    loreAboutOne.value = Task4Fixtures.LoreAboutMira;
    loreAboutOne.dispatchEvent({ type: Fixtures.InputEvent, target: loreAboutOne });
    const loreTextOneGood = container.querySelector(Task4Fixtures.Selector.LoreTextOne);
    loreTextOneGood.value = Task4Fixtures.LoreTextRel;
    loreTextOneGood.dispatchEvent({ type: Fixtures.InputEvent, target: loreTextOneGood });

    container.querySelector(Task4Fixtures.Selector.SaveBtn).click();
    await waitUntil(() => updatedPayloads.length === Fixtures.One);

    const castPayload = updatedPayloads[Fixtures.Zero].payload;
    assert.equal(castPayload.role, Task4Fixtures.RoleCast);
    assert.equal(castPayload.tier, Task4Fixtures.TierRecurring);
    assert.deepEqual(castPayload.lorebookEntries, [
      { kind: Task4Fixtures.LoreKindStatus, about: null, text: Task4Fixtures.LoreTextStatus },
      { kind: Task4Fixtures.LoreKindKnowledge, about: Task4Fixtures.LoreAboutMira, text: Task4Fixtures.LoreTextRel },
    ]);
    const validatedCast = CharacterTemplate.validateInput(castPayload, {
      partial: true,
      existingRole: Task4Fixtures.RoleCast,
    });
    assert.equal(validatedCast.tier, Task4Fixtures.TierRecurring);
    assert.equal(validatedCast.lorebookEntries.length, Fixtures.Two);
    assert.equal(validatedCast.presetRelationships.length, Fixtures.Zero);

    container.querySelector(Task4Fixtures.Selector.SectionBtnBasics).click();
    const dirtyLabel = container.querySelector(Task4Fixtures.Selector.LabelInput);
    dirtyLabel.value = Fixtures.UnsavedEditTitle;
    dirtyLabel.dispatchEvent({ type: Fixtures.InputEvent, target: dirtyLabel });
    assert.equal(editor.hasUnsavedChanges(), true);

    container.querySelector(Task4Fixtures.Selector.DuplicateBtn).click();
    assert.ok(modalRoot.textContent.includes(Fixtures.Messages.DiscardDuplicatePrompt));
    findButtonByText(modalRoot, Fixtures.Dom.ConfirmDiscardDuplicateLabel).click();
    await waitUntil(() => duplicatedCount === Fixtures.One && !confirmModal.isOpen());
    assert.equal(editor.hasUnsavedChanges(), false);

    const dirtyAgain = container.querySelector(Task4Fixtures.Selector.LabelInput);
    dirtyAgain.value = Fixtures.UnsavedEditTitle;
    dirtyAgain.dispatchEvent({ type: Fixtures.InputEvent, target: dirtyAgain });
    container.querySelector(Task4Fixtures.Selector.BackBtn).click();
    assert.ok(modalRoot.textContent.includes(Fixtures.Messages.DiscardPrompt));
    findButtonByText(modalRoot, Fixtures.Dom.CancelLabel).click();
    assert.equal(backCount, Fixtures.Zero);

    container.querySelector(Task4Fixtures.Selector.DeleteBtn).click();
    findButtonByText(modalRoot, Fixtures.Dom.ConfirmDeleteLabel).click();
    await waitUntil(() => deletedId === Task4Fixtures.CastTemplateDupId);
    editor.destroy();
  });

  it('routes CharacterEditorView Library AI generation (generatePlayer, generateCharacter, regenerateCharacterField) with exact Router keys, loading/abort, quick-fill world templates, and closed-editor stale guards', async () => {
    const { documentRef } = createFakeDom();
    const container = documentRef.createElement(Fixtures.Dom.HtmlSection);
    const modalRoot = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    documentRef.body.append(container, modalRoot);

    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    const worldListGate = createDeferred();
    const playerGenGate = createDeferred();
    const castGenGate = createDeferred();
    const fieldRegenGate = createDeferred();
    const speechRegenGate = createDeferred();

    let playerAborted = false;
    const recordedPlayerPayloads = [];
    const recordedCastPayloads = [];
    const recordedFieldPayloads = [];
    let worldListCallCount = Fixtures.Zero;

    const fakeApi = {
      listWorldTemplates: async ({ signal }) => {
        worldListCallCount += Fixtures.One;
        if (worldListCallCount === Fixtures.One) {
          return {
            items: [{ id: Fixtures.WorldTemplateId, name: Task4Fixtures.AiWorldName, description: Task4Fixtures.AiWorldDesc }],
            total: Fixtures.One,
            nextCursor: null,
          };
        }
        if (signal !== null && signal !== undefined) {
          signal.addEventListener(Fixtures.AbortEvent, () => {
            worldListGate.resolve({ items: [], total: Fixtures.Zero, nextCursor: null });
          });
        }
        return await worldListGate.promise;
      },
      generatePlayer: async (payload, { signal }) => {
        recordedPlayerPayloads.push(payload);
        if (recordedPlayerPayloads.length === Fixtures.One) {
          return await new Promise((resolve, reject) => {
            signal.addEventListener(Fixtures.AbortEvent, () => {
              playerAborted = true;
              const abortErr = new Error(Fixtures.AbortMessage);
              abortErr.name = Fixtures.AbortErrorName;
              reject(abortErr);
            });
          });
        }
        return await playerGenGate.promise;
      },
      generateCharacter: async (payload) => {
        recordedCastPayloads.push(payload);
        return await castGenGate.promise;
      },
      regenerateCharacterField: async (payload) => {
        recordedFieldPayloads.push(payload);
        if (payload.fieldName === Task4Fixtures.FieldSpeechExample) {
          return await speechRegenGate.promise;
        }
        return await fieldRegenGate.promise;
      },
    };

    const editor = new CharacterEditorView({
      container,
      documentRef,
      api: fakeApi,
      confirmModal,
      successAutoDismissMs: Fixtures.TinyAutoDismissMs,
    });

    editor.open({ sourceMode: CharacterEditorView.Mode.Library, template: null, defaultRole: Task4Fixtures.RolePlayer });
    await waitUntil(() => worldListCallCount === Fixtures.One);

    const typedLabel = container.querySelector(Task4Fixtures.Selector.LabelInput);
    typedLabel.value = Task4Fixtures.ValidPlayerLabel;
    typedLabel.dispatchEvent({ type: Fixtures.InputEvent, target: typedLabel });

    container.querySelector(Task4Fixtures.Selector.AiToggleBtn).click();
    const worldSelect = container.querySelector(Task4Fixtures.Selector.AiWorldSelect);
    worldSelect.value = Fixtures.WorldTemplateId;
    worldSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: worldSelect });
    assert.equal(
      container.querySelector(Task4Fixtures.Selector.AiContextInput).value,
      Task4Fixtures.Copy.ExpectedContextJoin,
    );

    const conceptInput = container.querySelector(Task4Fixtures.Selector.AiConceptInput);
    conceptInput.value = Task4Fixtures.AiConcept;
    conceptInput.dispatchEvent({ type: Fixtures.InputEvent, target: conceptInput });

    container.querySelector(Task4Fixtures.Selector.AiGenerateBtn).click();
    assert.equal(container.querySelector(Task4Fixtures.Selector.AiGenerateBtn).textContent, Fixtures.Dom.GeneratingLabel);
    container.querySelector(Task4Fixtures.Selector.AiCancelBtn).click();
    await waitUntil(() => playerAborted === true);

    container.querySelector(Task4Fixtures.Selector.AiToggleBtn).click();
    container.querySelector(Task4Fixtures.Selector.AiGenerateBtn).click();
    playerGenGate.resolve({
      name: Task4Fixtures.AiGenPlayerName,
      slug: Fixtures.PlayerSlug,
      aliases: [Task4Fixtures.AliasKael],
      card: {
        ...CharacterCard.empty().toObject(),
        personalitySummary: Task4Fixtures.AiGenPersonality,
        speechExamples: [Task4Fixtures.SpeechLineOne],
      },
    });
    await waitUntil(() => container.querySelector(Task4Fixtures.Selector.NameInput).value === Task4Fixtures.AiGenPlayerName);
    assert.equal(container.querySelector(Task4Fixtures.Selector.LabelInput).value, Task4Fixtures.ValidPlayerLabel);
    for (const key of Object.keys(recordedPlayerPayloads[Fixtures.One])) {
      assert.ok(Task4Fixtures.AllowedPlayerGenKeys.includes(key));
    }

    editor.open({ sourceMode: CharacterEditorView.Mode.Library, template: null, defaultRole: Task4Fixtures.RoleCast });
    container.querySelector(Task4Fixtures.Selector.AiToggleBtn).click();
    container.querySelector(Task4Fixtures.Selector.AiGenerateBtn).click();
    castGenGate.resolve({
      name: Task4Fixtures.AiGenCastName,
      slug: Fixtures.CastSlug,
      aliases: [],
      tier: Task4Fixtures.TierMain,
      card: {
        ...CharacterCard.empty().toObject(),
        personalitySummary: Task4Fixtures.AiGenPersonality,
      },
      lorebookEntries: [
        { kind: Task4Fixtures.LoreKindStatus, about: null, text: Task4Fixtures.LoreTextStatus },
      ],
    });
    await waitUntil(() => container.querySelector(Task4Fixtures.Selector.NameInput).value === Task4Fixtures.AiGenCastName);
    container.querySelector(Task4Fixtures.Selector.SectionBtnLorebook).click();
    assert.equal(container.querySelector(Task4Fixtures.Selector.LoreTextZero).value, Task4Fixtures.LoreTextStatus);
    for (const key of Object.keys(recordedCastPayloads[Fixtures.Zero])) {
      assert.ok(Task4Fixtures.AllowedCharacterGenKeys.includes(key));
    }

    container.querySelector(Task4Fixtures.Selector.SectionBtnPersonality).click();
    container.querySelector(Task4Fixtures.Selector.RegenPersonalityBtn).click();
    fieldRegenGate.resolve({
      fieldName: Task4Fixtures.FieldPersonality,
      value: Task4Fixtures.AiRegenPersonality,
    });
    await waitUntil(
      () => container.querySelector(`${Task4Fixtures.Selector.CardFieldPrefix}${Task4Fixtures.FieldPersonality}`).value === Task4Fixtures.AiRegenPersonality,
    );
    for (const key of Object.keys(recordedFieldPayloads[Fixtures.Zero])) {
      assert.ok(Task4Fixtures.AllowedFieldGenKeys.includes(key));
    }
    for (const forbiddenKey of Task4Fixtures.ForbiddenCardKeys) {
      assert.equal(Object.hasOwn(recordedFieldPayloads[Fixtures.Zero].characterDraft.card, forbiddenKey), false);
    }

    container.querySelector(Task4Fixtures.Selector.RegenSpeechBtn).click();
    speechRegenGate.resolve({
      fieldName: Task4Fixtures.FieldSpeechExample,
      value: Task4Fixtures.AiRegenSpeech,
    });
    await waitUntil(() => container.querySelector(Task4Fixtures.Selector.ExampleInputZero)?.value === Task4Fixtures.AiRegenSpeech);

    editor.open({ sourceMode: CharacterEditorView.Mode.Library, template: null, defaultRole: Task4Fixtures.RoleCast });
    editor.close();
    const sentinel = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    sentinel.id = Fixtures.Selector.Shell.slice(Fixtures.One);
    container.replaceChildren(sentinel);

    worldListGate.resolve({
      items: [{ id: Fixtures.WorldTemplateId, name: Task4Fixtures.AiWorldName, description: Task4Fixtures.AiWorldDesc }],
      total: Fixtures.One,
      nextCursor: null,
    });
    await new Promise((resolve) => setTimeout(resolve, Fixtures.TinySettleWaitMs));
    assert.ok(container.querySelector(Fixtures.Selector.Shell) !== null);
    assert.equal(container.querySelector(Task4Fixtures.Selector.EditorRoot), null);
    editor.destroy();
  });

  it('supports AvatarEditorModal library avatarAdapter with campaign: null for load, generate, save, and delete without breaking campaign mode', async () => {
    const { documentRef, windowRef } = createFakeDom();
    const modalRoot = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    documentRef.body.append(modalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const avatarModal = new AvatarEditorModal({
      modalRoot,
      documentRef,
      windowRef,
      onSaveAvatar: async () => {
        throw new Error(Task4Fixtures.Copy.CampaignCallbackError);
      },
      onDeleteAvatar: async () => {
        throw new Error(Task4Fixtures.Copy.CampaignCallbackError);
      },
      onGenerateAvatar: async () => {
        throw new Error(Task4Fixtures.Copy.CampaignCallbackError);
      },
      onRequestConfirm: (confirmOptions) => {
        confirmModal.open(confirmOptions);
      },
    });

    assert.throws(() => {
      avatarModal.open({ campaign: null, character: { id: Task4Fixtures.CastTemplateId, name: Fixtures.CastName } });
    }, TypeError);

    assert.throws(() => {
      avatarModal.open({
        campaign: null,
        character: { id: Task4Fixtures.CastTemplateId, name: Fixtures.CastName },
        avatarAdapter: { putAvatar: async () => ({}) },
      });
    }, TypeError);

    const adapterCalls = { url: [], generate: [], put: [], remove: [] };
    const closedEntities = [];
    const libraryTemplate = {
      id: Task4Fixtures.CastTemplateId,
      name: Fixtures.CastName,
      hasAvatar: true,
      avatarUpdatedAt: Task4Fixtures.Avatar.UpdatedAtOne,
      avatarPrompt: Fixtures.Empty,
      card: {
        ...CharacterCard.empty().toObject(),
        scenario: Task4Fixtures.CardScenario,
      },
    };
    const avatarAdapter = {
      avatarUrl: (entity) => {
        adapterCalls.url.push(entity.id);
        return `${Task4Fixtures.Avatar.UrlPrefix}${entity.id}${Task4Fixtures.Avatar.UrlSuffix}${entity.avatarUpdatedAt}`;
      },
      generateAvatar: async (payload) => {
        adapterCalls.generate.push(payload);
        return {
          mimeType: Task4Fixtures.Avatar.PngMime,
          dataBase64: Task4Fixtures.Avatar.SampleBase64,
        };
      },
      putAvatar: async (payload) => {
        adapterCalls.put.push(payload);
        return {
          characterTemplate: {
            ...libraryTemplate,
            hasAvatar: true,
            avatarUpdatedAt: Task4Fixtures.Avatar.UpdatedAtTwo,
            avatarPrompt: payload.prompt,
          },
        };
      },
      deleteAvatar: async () => {
        adapterCalls.remove.push(Task4Fixtures.CastTemplateId);
        return {
          characterTemplate: {
            ...libraryTemplate,
            hasAvatar: false,
            avatarUpdatedAt: null,
          },
        };
      },
    };

    avatarModal.open({
      campaign: null,
      character: libraryTemplate,
      avatarAdapter,
      settings: { avatarImageModel: Task4Fixtures.Avatar.ModelId },
      onAfterClose: (latestEntity) => {
        closedEntities.push(latestEntity);
      },
    });

    await waitUntil(() => adapterCalls.url.length === Fixtures.One);
    modalRoot.querySelector(Task4Fixtures.Selector.AvatarTabGenerate).click();
    assert.ok(modalRoot.querySelector(Task4Fixtures.Selector.AvatarPromptInput).value.includes(Task4Fixtures.CardScenario));

    const promptInput = modalRoot.querySelector(Task4Fixtures.Selector.AvatarPromptInput);
    promptInput.value = Task4Fixtures.Avatar.PromptText;
    promptInput.dispatchEvent({ type: Fixtures.InputEvent, target: promptInput });
    modalRoot.querySelector(Task4Fixtures.Selector.AvatarResetPromptBtn).click();
    assert.ok(modalRoot.querySelector(Task4Fixtures.Selector.AvatarPromptInput).value.includes(Task4Fixtures.CardScenario));

    modalRoot.querySelector(Task4Fixtures.Selector.AvatarGenerateBtn).click();
    await waitUntil(() => adapterCalls.generate.length === Fixtures.One);
    assert.equal(adapterCalls.generate[Fixtures.Zero].model, Task4Fixtures.Avatar.ModelId);

    await waitUntil(() => modalRoot.querySelector(Task4Fixtures.Selector.AvatarSaveBtn).disabled === false);
    modalRoot.querySelector(Task4Fixtures.Selector.AvatarSaveBtn).click();
    await waitUntil(() => adapterCalls.put.length === Fixtures.One);
    assert.equal(closedEntities.length, Fixtures.One);
    assert.equal(closedEntities[Fixtures.Zero].avatarUpdatedAt, Task4Fixtures.Avatar.UpdatedAtTwo);

    avatarModal.open({
      campaign: null,
      character: closedEntities[Fixtures.Zero],
      avatarAdapter,
      onAfterClose: (latestEntity) => {
        closedEntities.push(latestEntity);
      },
    });
    modalRoot.querySelector(Task4Fixtures.Selector.AvatarRemoveBtn).click();
    findButtonByText(modalRoot, Task4Fixtures.Copy.ConfirmRemoveAvatar).click();
    await waitUntil(() => adapterCalls.remove.length === Fixtures.One);
    assert.equal(closedEntities.length, Fixtures.Two);
    assert.equal(closedEntities[Fixtures.One].hasAvatar, false);
  });

  it('wires LibraryView CharacterEditorView + AvatarEditorModal end-to-end (including avatarPrompt sync & Delete banner survival) and Save-to-Library with Open Library jump & stale guards', async () => {
    const { documentRef, windowRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    documentRef.body.append(root);

    const playerCharacter = {
      id: Task4Fixtures.CampaignPlayerId,
      campaignId: Fixtures.CampaignId,
      name: Task4Fixtures.CampaignPlayerName,
      slug: Task4Fixtures.CampaignPlayerSlug,
      aliases: [],
      tier: Task4Fixtures.TierMain,
      isPlayer: true,
      archived: false,
      avatarToken: Task4Fixtures.TokenRose,
      avatarInitials: Task4Fixtures.InitialsRw,
      hasAvatar: false,
      avatarUpdatedAt: null,
      card: CharacterCard.empty().toObject(),
    };
    const castCharacter = {
      id: Task4Fixtures.CampaignCastId,
      campaignId: Fixtures.CampaignId,
      name: Task4Fixtures.CampaignCastName,
      slug: Task4Fixtures.CampaignCastSlug,
      aliases: [],
      tier: Task4Fixtures.TierMain,
      isPlayer: false,
      archived: false,
      avatarToken: Task4Fixtures.TokenTeal,
      avatarInitials: Fixtures.CastInitials,
      hasAvatar: false,
      avatarUpdatedAt: null,
      card: CharacterCard.empty().toObject(),
    };

    const savedTemplatesById = new Map();
    const saveToLibraryRequests = [];
    const putAvatarPayloads = [];

    /**
     * @param {string} url
     * @param {RequestInit} [init]
     * @returns {Promise<Response>}
     */
    const fakeFetch = async (url, init = {}) => {
      const parsed = new URL(url, Fixtures.BaseOrigin);
      const method = init.method ?? Fixtures.Http.Get;
      const route = `${method} ${parsed.pathname}`;

      if (route === Fixtures.Http.HealthRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          status: Fixtures.HealthStatusOk,
          apiKeyConfigured: true,
          sync: { mode: Fixtures.SyncModeLocalOnly, status: Fixtures.SyncModeLocalOnly },
          dailySpend: { totalUsd: Fixtures.Zero, unpricedCount: Fixtures.Zero, callCount: Fixtures.Zero },
        });
      }
      if (route === Fixtures.Http.SettingsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          models: { director: Fixtures.ModelDirector, composer: Fixtures.ModelComposer },
          sceneStyles: SceneStyle.Defaults,
          publicOdds: Fixtures.Ten,
          privateOdds: Fixtures.Five,
          scribeInterval: Fixtures.Five,
          pedantEnabled: false,
          dailyWarnUsd: null,
          avatarImageModel: Task4Fixtures.Avatar.ModelId,
          apiKey: { configured: true, source: Fixtures.ApiKeySourceEnv },
        });
      }
      if (route === Fixtures.Http.ModelsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          defaults: {},
          openrouter: [],
          fetchedAt: null,
          stale: false,
          warning: null,
        });
      }
      if (route === Fixtures.Http.CampaignsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [
            {
              id: Fixtures.CampaignId,
              title: Fixtures.CampaignTitle,
              campaignType: Fixtures.CampaignTypeEnsemble,
              premise: Fixtures.CampaignPremise,
              styleNotes: Fixtures.Empty,
              playerCharacterId: Task4Fixtures.CampaignPlayerId,
              sceneState: {
                location: Fixtures.CampaignLocation,
                day: Fixtures.One,
                timeLabel: Fixtures.CampaignTimeMorning,
                type: Fixtures.CampaignScenePublic,
                present: [Task4Fixtures.CampaignCastId],
                remote: [],
              },
              encounterConfig: { species: [], genders: [], ageBrackets: [], stances: [], regionNotes: Fixtures.Empty },
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        });
      }
      if (route === `${Fixtures.Http.CampaignsPrefix}${Fixtures.CampaignId}${Fixtures.Http.CharactersSuffix}`) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [playerCharacter, castCharacter],
          total: Fixtures.Two,
          nextCursor: null,
        });
      }
      if (route === `${Task4Fixtures.Http.GetCharacterPrefix}${Fixtures.CampaignId}${Task4Fixtures.Http.CharactersSegment}${Task4Fixtures.CampaignPlayerId}`) {
        return jsonResponse(Fixtures.OkStatus, playerCharacter);
      }
      if (route === `${Task4Fixtures.Http.GetCharacterPrefix}${Fixtures.CampaignId}${Task4Fixtures.Http.CharactersSegment}${Task4Fixtures.CampaignCastId}`) {
        return jsonResponse(Fixtures.OkStatus, castCharacter);
      }
      if (route.endsWith(Task4Fixtures.Http.SaveToLibrarySuffix) && method === Fixtures.Http.Post) {
        const body = JSON.parse(init.body);
        saveToLibraryRequests.push({ path: parsed.pathname, body });
        const isPlayerSave = parsed.pathname.includes(Task4Fixtures.CampaignPlayerId);
        const created = {
          id: isPlayerSave ? Task4Fixtures.SavedPlayerTemplateId : Task4Fixtures.SavedCastTemplateId,
          role: isPlayerSave ? Task4Fixtures.RolePlayer : Task4Fixtures.RoleCast,
          label: body.label,
          name: isPlayerSave ? Task4Fixtures.CampaignPlayerName : Task4Fixtures.CampaignCastName,
          slug: isPlayerSave ? Task4Fixtures.CampaignPlayerSlug : Task4Fixtures.CampaignCastSlug,
          aliases: [],
          tier: Task4Fixtures.TierMain,
          card: CharacterCard.empty().toObject(),
          lorebookEntries: [],
          avatarToken: isPlayerSave ? Task4Fixtures.TokenRose : Task4Fixtures.TokenTeal,
          avatarInitials: isPlayerSave ? Task4Fixtures.InitialsRw : Fixtures.CastInitials,
          hasAvatar: false,
          avatarUpdatedAt: null,
          avatarPrompt: Fixtures.Empty,
        };
        savedTemplatesById.set(created.id, created);
        return jsonResponse(Fixtures.CreatedStatus, { characterTemplate: created });
      }
      if (route.startsWith(Task4Fixtures.Http.DeleteLibraryCharactersPrefix)) {
        const targetId = parsed.pathname.split(Task4Fixtures.Slash).pop();
        savedTemplatesById.delete(targetId);
        return jsonResponse(Fixtures.OkStatus, { deleted: true, id: targetId });
      }
      if (route.startsWith(Task4Fixtures.Http.LibraryCharactersPrefix)) {
        const targetId = parsed.pathname.split(Task4Fixtures.Slash).pop();
        return jsonResponse(Fixtures.OkStatus, { characterTemplate: savedTemplatesById.get(targetId) ?? null });
      }
      if (route === `${Task4Fixtures.Http.PutPrefix}${Task4Fixtures.Avatar.UrlPrefix}${Task4Fixtures.SavedPlayerTemplateId}${Task4Fixtures.Http.LibraryAvatarSuffix}`) {
        const body = JSON.parse(init.body);
        putAvatarPayloads.push(body);
        const updated = {
          ...savedTemplatesById.get(Task4Fixtures.SavedPlayerTemplateId),
          hasAvatar: true,
          avatarUpdatedAt: Task4Fixtures.Avatar.UpdatedAtOne,
          avatarPrompt: body.prompt ?? Fixtures.Empty,
        };
        savedTemplatesById.set(updated.id, updated);
        return jsonResponse(Fixtures.OkStatus, { characterTemplate: updated });
      }
      if (route === `${Task4Fixtures.Http.PostPrefix}${Task4Fixtures.Avatar.UrlPrefix}${Task4Fixtures.SavedPlayerTemplateId}${Task4Fixtures.Http.LibraryAvatarGenSuffix}`) {
        return jsonResponse(Fixtures.OkStatus, {
          mimeType: Task4Fixtures.Avatar.PngMime,
          dataBase64: Task4Fixtures.Avatar.SampleBase64,
          model: Task4Fixtures.Avatar.ModelId,
          prompt: Task4Fixtures.Avatar.PromptText,
          usage: {},
        });
      }
      if (route === Fixtures.Http.WorldTemplatesRoute) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route === Fixtures.Http.CharacterTemplatesRoute) {
        const roleFilter = parsed.searchParams.get(Task4Fixtures.RoleParam);
        const allItems = [...savedTemplatesById.values()].filter((item) => roleFilter === null || item.role === roleFilter);
        return jsonResponse(Fixtures.OkStatus, { items: allItems, total: allItems.length, nextCursor: null });
      }
      if (
        route.endsWith(Fixtures.Http.TurnsSuffix) ||
        route.endsWith(Fixtures.Http.EncounterNpcsSuffix) ||
        route.endsWith(Fixtures.Http.HooksSuffix) ||
        route.endsWith(Fixtures.Http.MemorySuffix) ||
        route.endsWith(Fixtures.Http.FindingsSuffix) ||
        route.endsWith(Fixtures.Http.RulingsSuffix) ||
        route.includes(Task4Fixtures.EntriesPathSegment)
      ) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route.endsWith(Fixtures.Http.BrainSuffix)) {
        return jsonResponse(Fixtures.OkStatus, {
          covered: Fixtures.Zero,
          pending: Fixtures.Zero,
          needsReview: Fixtures.Zero,
          running: false,
          modelConfigured: true,
          lastRound: null,
        });
      }
      if (route.endsWith(Fixtures.Http.BookkeepingSuffix)) {
        return jsonResponse(Fixtures.OkStatus, { pending: false, lastCompletedSeq: Fixtures.Zero, lastError: null });
      }
      return jsonResponse(Fixtures.OkStatus, {});
    };

    const api = new WorldsApi({ csrfToken: Fixtures.CsrfToken, fetchImpl: fakeFetch, documentRef });
    const app = new WorldsApp({
      api,
      rootElement: root,
      documentRef,
      windowRef,
      brainRefreshDebounceMs: Fixtures.Zero,
      successAutoDismissMs: Fixtures.ShortAutoDismissMs,
    });

    try {
      await app.init();
      await waitUntil(() => documentRef.title === Fixtures.CampaignDocumentTitle);

      root.querySelector(Fixtures.InspectorToggleBtnSelector).click();
      root.querySelector(Task4Fixtures.Selector.DrawerTabCast).click();
      await waitUntil(() => root.querySelector(`${Task4Fixtures.Selector.CastOpenBtnPrefix}${Task4Fixtures.CampaignPlayerId}`) !== null);
      root.querySelector(`${Task4Fixtures.Selector.CastOpenBtnPrefix}${Task4Fixtures.CampaignPlayerId}`).click();
      await waitUntil(() => root.querySelector(Task4Fixtures.Selector.CharSaveLibToggle) !== null);

      root.querySelector(Task4Fixtures.Selector.CharSaveLibToggle).click();
      const labelInput = root.querySelector(Task4Fixtures.Selector.CharSaveLibLabel);
      assert.equal(labelInput.value, Task4Fixtures.Copy.ExpectedPlayerDefaultLabel);

      const stripButtons = root.querySelector(Task4Fixtures.Selector.CharSaveLibForm).querySelectorAll(Fixtures.Selector.ActionRowButtons);
      assert.equal(stripButtons[Fixtures.Zero].textContent, Fixtures.Dom.CancelLabel);
      assert.equal(stripButtons[Fixtures.One].textContent, Fixtures.Dom.SaveLabel);

      labelInput.value = Fixtures.Empty;
      labelInput.dispatchEvent({ type: Fixtures.InputEvent, target: labelInput });
      root.querySelector(Task4Fixtures.Selector.CharSaveLibForm).dispatchEvent({
        type: Fixtures.SubmitEvent,
        target: root.querySelector(Task4Fixtures.Selector.CharSaveLibForm),
      });
      assert.equal(
        root.querySelector(Task4Fixtures.Selector.CharSaveLibLabel).getAttribute(Fixtures.AriaInvalid),
        Fixtures.TrueStr,
      );

      const badLabelInput = root.querySelector(Task4Fixtures.Selector.CharSaveLibLabel);
      badLabelInput.value = Task4Fixtures.ForbiddenLabel;
      badLabelInput.dispatchEvent({ type: Fixtures.InputEvent, target: badLabelInput });
      root.querySelector(Task4Fixtures.Selector.CharSaveLibForm).dispatchEvent({
        type: Fixtures.SubmitEvent,
        target: root.querySelector(Task4Fixtures.Selector.CharSaveLibForm),
      });
      assert.equal(
        root.querySelector(Task4Fixtures.Selector.CharSaveLibLabel).getAttribute(Fixtures.AriaInvalid),
        Fixtures.TrueStr,
      );
      assert.equal(saveToLibraryRequests.length, Fixtures.Zero);

      const goodLabelInput = root.querySelector(Task4Fixtures.Selector.CharSaveLibLabel);
      goodLabelInput.value = Task4Fixtures.Copy.ExpectedPlayerDefaultLabel;
      goodLabelInput.dispatchEvent({ type: Fixtures.InputEvent, target: goodLabelInput });
      root.querySelector(Task4Fixtures.Selector.CharSaveLibForm).dispatchEvent({
        type: Fixtures.SubmitEvent,
        target: root.querySelector(Task4Fixtures.Selector.CharSaveLibForm),
      });
      await waitUntil(() => root.querySelector(Task4Fixtures.Selector.CharOpenLibBtn) !== null);
      assert.equal(saveToLibraryRequests.length, Fixtures.One);
      assert.ok(root.querySelector(Task4Fixtures.Selector.AlertSuccess).textContent.includes(Task4Fixtures.Copy.SavedNoticeText));

      root.querySelector(Task4Fixtures.Selector.CharOpenLibBtn).click();
      await waitUntil(() => root.querySelector(Task4Fixtures.Selector.EditorRoot) !== null);
      assert.equal(root.querySelector(Fixtures.ModalRootSelector).children.length, Fixtures.Zero);
      assert.equal(root.querySelector(Task4Fixtures.Selector.LabelInput).value, Task4Fixtures.Copy.ExpectedPlayerDefaultLabel);
      assert.equal(root.querySelector(Task4Fixtures.Selector.EditPortraitBtn).disabled, false);

      root.querySelector(Task4Fixtures.Selector.EditPortraitBtn).click();
      const modalRoot = root.querySelector(Fixtures.ModalRootSelector);
      modalRoot.querySelector(Task4Fixtures.Selector.AvatarTabGenerate).click();
      const firstPromptInput = modalRoot.querySelector(Task4Fixtures.Selector.AvatarPromptInput);
      firstPromptInput.value = Task4Fixtures.Copy.RepeatPromptText;
      firstPromptInput.dispatchEvent({ type: Fixtures.InputEvent, target: firstPromptInput });
      modalRoot.querySelector(Task4Fixtures.Selector.AvatarGenerateBtn).click();
      await waitUntil(() => modalRoot.querySelector(Task4Fixtures.Selector.AvatarSaveBtn).disabled === false);
      modalRoot.querySelector(Task4Fixtures.Selector.AvatarSaveBtn).click();
      await waitUntil(() => putAvatarPayloads.length === Fixtures.One);
      await waitUntil(() => root.querySelector(Task4Fixtures.Selector.PortraitImg) !== null);
      assert.ok(
        root.querySelector(Task4Fixtures.Selector.PortraitImg).src.includes(Task4Fixtures.SavedPlayerTemplateId),
      );

      root.querySelector(Task4Fixtures.Selector.EditPortraitBtn).click();
      modalRoot.querySelector(Task4Fixtures.Selector.AvatarTabGenerate).click();
      assert.equal(
        modalRoot.querySelector(Task4Fixtures.Selector.AvatarPromptInput).value,
        Task4Fixtures.Copy.RepeatPromptText,
      );
      findButtonByText(modalRoot, Fixtures.Dom.CancelLabel).click();

      root.querySelector(Task4Fixtures.Selector.BackBtn).click();
      await waitUntil(() => root.querySelector(Fixtures.Selector.AvatarImg) !== null);
      assert.ok(
        root.querySelector(Fixtures.Selector.AvatarImg).src.includes(Task4Fixtures.SavedPlayerTemplateId),
      );
      assert.ok(
        root.querySelector(Fixtures.Selector.AvatarImg).src.includes(
          encodeURIComponent(Task4Fixtures.Avatar.UpdatedAtOne),
        ),
      );

      root.querySelector(`${Fixtures.Selector.EditWorldOne.slice(Fixtures.Zero, -Fixtures.WorldTemplateId.length)}${Task4Fixtures.SavedPlayerTemplateId}`).click();
      await waitUntil(() => root.querySelector(Task4Fixtures.Selector.DeleteBtn) !== null);
      root.querySelector(Task4Fixtures.Selector.DeleteBtn).click();
      findButtonByText(modalRoot, Fixtures.Dom.ConfirmDeleteLabel).click();
      await waitUntil(
        () => !root.querySelector(Fixtures.LibraryViewSelector).classList.contains(Fixtures.HiddenClass) &&
          root.querySelector(Fixtures.LibraryViewSelector).textContent.includes(Task4Fixtures.Copy.DeletedCharacterBanner),
      );
      assert.equal(savedTemplatesById.size, Fixtures.Zero);
    } finally {
      app.destroy();
    }

    const standaloneDom = createFakeDom();
    const standaloneEditorRoot = standaloneDom.documentRef.createElement(Fixtures.Dom.HtmlSection);
    const standaloneModalRoot = standaloneDom.documentRef.createElement(Fixtures.Dom.HtmlDiv);
    standaloneDom.documentRef.body.append(standaloneEditorRoot, standaloneModalRoot);
    const standaloneConfirmModal = new ConfirmModal({
      modalRoot: standaloneModalRoot,
      documentRef: standaloneDom.documentRef,
    });
    const slowSaveGate = createDeferred();
    const charEditor = new CharacterEditorView({
      container: standaloneEditorRoot,
      documentRef: standaloneDom.documentRef,
      api: {
        listCardEntries: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
        saveCharacterToLibrary: async () => await slowSaveGate.promise,
      },
      confirmModal: standaloneConfirmModal,
      onOpenLibrary: () => {},
    });

    const longCampaignTitle = Task4Fixtures.CharRepeatB.repeat(Task4Fixtures.OverMaxCampaignLen);
    charEditor.open({
      sourceMode: CharacterEditorView.Mode.Play,
      campaign: { id: Fixtures.CampaignId, title: longCampaignTitle },
      character: castCharacter,
    });
    standaloneEditorRoot.querySelector(Task4Fixtures.Selector.CharSaveLibToggle).click();
    assert.equal(
      standaloneEditorRoot.querySelector(Task4Fixtures.Selector.CharSaveLibLabel).value.length,
      Task4Fixtures.MaxLabelLength,
    );

    standaloneEditorRoot.querySelector(Task4Fixtures.Selector.CharSaveLibCancel).click();
    assert.equal(standaloneEditorRoot.querySelector(Task4Fixtures.Selector.CharSaveLibForm), null);

    charEditor.open({
      sourceMode: CharacterEditorView.Mode.Play,
      campaign: { id: Fixtures.CampaignId, title: Fixtures.CampaignTitle },
      character: castCharacter,
    });
    standaloneEditorRoot.querySelector(Task4Fixtures.Selector.CharSaveLibToggle).click();
    assert.equal(
      standaloneEditorRoot.querySelector(Task4Fixtures.Selector.CharSaveLibLabel).value,
      Task4Fixtures.Copy.ExpectedCastDefaultLabel,
    );
    standaloneEditorRoot.querySelector(Task4Fixtures.Selector.CharSaveLibForm).dispatchEvent({
      type: Fixtures.SubmitEvent,
      target: standaloneEditorRoot.querySelector(Task4Fixtures.Selector.CharSaveLibForm),
    });
    assert.equal(
      standaloneEditorRoot.querySelector(Task4Fixtures.Selector.CharSaveLibSubmit).textContent,
      Fixtures.Dom.SavingLabel,
    );
    charEditor.close();
    slowSaveGate.resolve({
      characterTemplate: {
        id: Task4Fixtures.SavedCastTemplateId,
        role: Task4Fixtures.RoleCast,
        label: Task4Fixtures.Copy.ExpectedCastDefaultLabel,
      },
    });
    await new Promise((resolve) => setTimeout(resolve, Fixtures.TinySettleWaitMs));
    assert.equal(standaloneEditorRoot.children.length, Fixtures.Zero);
  });

  it('sanitizes CharacterEditorView Save-to-Library default label, resets cleared avatarInitials to derived Auto on PATCH, falls back to list on 404 deep-link, and blocks Narrator/punctuation-only about client-side', async () => {
    const { documentRef } = createFakeDom();
    const modalRoot = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    const editorContainer = documentRef.createElement(Fixtures.Dom.HtmlSection);
    const libraryContainer = documentRef.createElement(Fixtures.Dom.HtmlSection);
    documentRef.body.append(modalRoot, editorContainer, libraryContainer);

    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    const savedLibraryCalls = [];
    const charEditor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      api: {
        listCardEntries: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
        saveCharacterToLibrary: async (campaignId, characterId, payload) => {
          savedLibraryCalls.push({ campaignId, characterId, payload });
          return {
            characterTemplate: {
              id: Task4Fixtures.SavedPlayerTemplateId,
              role: Task4Fixtures.RolePlayer,
              label: payload.label,
            },
          };
        },
      },
      confirmModal,
      onOpenLibrary: () => {},
    });

    charEditor.open({
      sourceMode: CharacterEditorView.Mode.Play,
      campaign: { id: Fixtures.CampaignId, title: Task4Fixtures.DirtyCampaignTitle },
      character: {
        id: Task4Fixtures.CampaignPlayerId,
        name: Task4Fixtures.CampaignPlayerName,
        slug: Task4Fixtures.CampaignPlayerSlug,
        isPlayer: true,
        tier: Task4Fixtures.TierMain,
        card: CharacterCard.empty().toObject(),
      },
    });
    editorContainer.querySelector(Task4Fixtures.Selector.CharSaveLibToggle).click();
    const sanitizedInput = editorContainer.querySelector(Task4Fixtures.Selector.CharSaveLibLabel);
    assert.equal(sanitizedInput.value, Task4Fixtures.SanitizedDefaultLabel);

    editorContainer.querySelector(Task4Fixtures.Selector.CharSaveLibForm).dispatchEvent({
      type: Fixtures.SubmitEvent,
      target: editorContainer.querySelector(Task4Fixtures.Selector.CharSaveLibForm),
    });
    await waitUntil(() => savedLibraryCalls.length === Fixtures.One);
    assert.equal(savedLibraryCalls[Fixtures.Zero].payload.label, Task4Fixtures.SanitizedDefaultLabel);
    assert.equal(editorContainer.querySelector(Fixtures.Selector.AlertDanger), null);
    charEditor.close();

    const patchCalls = [];
    const editorApi = {
      listWorldTemplates: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
      updateCharacterTemplate: async (templateId, payload) => {
        patchCalls.push({ templateId, payload });
        return {
          characterTemplate: {
            id: templateId,
            slug: Fixtures.CastSlug,
            hasAvatar: false,
            avatarUpdatedAt: null,
            avatarPrompt: Fixtures.Empty,
            ...payload,
          },
        };
      },
    };

    const editor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      api: editorApi,
      confirmModal,
    });
    editor.open({
      sourceMode: CharacterEditorView.Mode.Library,
      template: {
        id: Task4Fixtures.CastTemplateId,
        role: Task4Fixtures.RoleCast,
        label: Fixtures.CastLabel,
        name: Fixtures.CastName,
        slug: Fixtures.CastSlug,
        aliases: [],
        tier: Task4Fixtures.TierMain,
        card: CharacterCard.empty().toObject(),
        lorebookEntries: [
          { kind: Task4Fixtures.LoreKindKnowledge, about: Task4Fixtures.LoreAboutMira, text: Task4Fixtures.LoreTextRel },
        ],
        avatarToken: Task4Fixtures.TokenTeal,
        avatarInitials: Task4Fixtures.InitialsRw,
        hasAvatar: false,
        avatarUpdatedAt: null,
        avatarPrompt: Fixtures.Empty,
      },
      defaultRole: Task4Fixtures.RoleCast,
    });

    for (const badNarratorName of [
      Task4Fixtures.NarratorDot,
      Task4Fixtures.NarratorQuoted,
      Task4Fixtures.NarratorHonorific,
    ]) {
      const nameInput = editorContainer.querySelector(Task4Fixtures.Selector.NameInput);
      nameInput.value = badNarratorName;
      nameInput.dispatchEvent({ type: Fixtures.InputEvent, target: nameInput });
      editorContainer.querySelector(Task4Fixtures.Selector.SaveBtn).click();
      assert.equal(
        editorContainer.querySelector(Task4Fixtures.Selector.NameInput).getAttribute(Fixtures.AriaInvalid),
        Fixtures.TrueStr,
      );
      assert.equal(patchCalls.length, Fixtures.Zero);
    }

    const updatedNameInput = editorContainer.querySelector(Task4Fixtures.Selector.NameInput);
    updatedNameInput.value = Task4Fixtures.UpdatedTwoWordName;
    updatedNameInput.dispatchEvent({ type: Fixtures.InputEvent, target: updatedNameInput });

    editorContainer.querySelector(Task4Fixtures.Selector.SectionBtnLorebook).click();
    const loreAboutZero = editorContainer.querySelector(Task4Fixtures.Selector.LoreAboutZero);
    loreAboutZero.value = Task4Fixtures.PunctuationAbout;
    loreAboutZero.dispatchEvent({ type: Fixtures.InputEvent, target: loreAboutZero });
    editorContainer.querySelector(Task4Fixtures.Selector.SaveBtn).click();
    assert.equal(
      editorContainer.querySelector(Task4Fixtures.Selector.LoreAboutZero).getAttribute(Fixtures.AriaInvalid),
      Fixtures.TrueStr,
    );
    assert.equal(patchCalls.length, Fixtures.Zero);

    const fixedAboutZero = editorContainer.querySelector(Task4Fixtures.Selector.LoreAboutZero);
    fixedAboutZero.value = Task4Fixtures.LoreAboutMira;
    fixedAboutZero.dispatchEvent({ type: Fixtures.InputEvent, target: fixedAboutZero });

    editorContainer.querySelector(Task4Fixtures.Selector.SectionBtnBasics).click();
    const clearedInitials = editorContainer.querySelector(Task4Fixtures.Selector.InitialsInput);
    clearedInitials.value = Fixtures.Empty;
    clearedInitials.dispatchEvent({ type: Fixtures.InputEvent, target: clearedInitials });

    editorContainer.querySelector(Task4Fixtures.Selector.SaveBtn).click();
    await waitUntil(() => patchCalls.length === Fixtures.One);
    assert.equal(patchCalls[Fixtures.Zero].payload.avatarInitials, Task4Fixtures.DerivedAutoInitials);
    const validatedPatch = CharacterTemplate.validateInput(patchCalls[Fixtures.Zero].payload, {
      partial: true,
      existingRole: Task4Fixtures.RoleCast,
    });
    assert.equal(validatedPatch.avatarInitials, Task4Fixtures.DerivedAutoInitials);
    editor.destroy();

    const castCardRecord = {
      id: Task4Fixtures.CastTemplateId,
      role: Task4Fixtures.RoleCast,
      label: Fixtures.CastLabel,
      name: Fixtures.CastName,
      slug: Fixtures.CastSlug,
      aliases: [],
      tier: Task4Fixtures.TierMain,
      card: CharacterCard.empty().toObject(),
      lorebookEntries: [],
      avatarToken: Task4Fixtures.TokenTeal,
      avatarInitials: Fixtures.CastInitials,
      hasAvatar: false,
      avatarUpdatedAt: null,
      avatarPrompt: Fixtures.Empty,
    };
    const libraryApi = {
      listWorldTemplates: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
      listCharacterTemplates: async ({ role }) => (
        role === Task4Fixtures.RoleCast
          ? { items: [castCardRecord], total: Fixtures.One, nextCursor: null }
          : { items: [], total: Fixtures.Zero, nextCursor: null }
      ),
      getCharacterTemplate: async (templateId) => {
        if (templateId === Task4Fixtures.MissingTemplateId) {
          throw new Error(Task4Fixtures.NotFoundErrorText);
        }
        return { characterTemplate: castCardRecord };
      },
      updateCharacterTemplate: async (templateId, payload) => ({
        characterTemplate: { ...castCardRecord, id: templateId, ...payload },
      }),
      characterTemplateAvatarUrl: (templateId, updatedAt) => `${Task4Fixtures.Avatar.UrlPrefix}${templateId}${Task4Fixtures.Avatar.UrlSuffix}${updatedAt ?? Fixtures.Empty}`,
    };

    const deepLinkEditor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      api: libraryApi,
      confirmModal,
      successAutoDismissMs: Fixtures.TinyAutoDismissMs,
    });
    const openedEditorPayloads = [];
    const libraryView = new LibraryView({
      container: libraryContainer,
      documentRef,
      api: libraryApi,
      confirmModal,
      onOpenCharacterEditor: ({ template, defaultRole }) => {
        openedEditorPayloads.push({ template, defaultRole });
        deepLinkEditor.open({ sourceMode: CharacterEditorView.Mode.Library, template, defaultRole });
      },
      successAutoDismissMs: Fixtures.TinyAutoDismissMs,
    });
    await libraryView.open({ tab: Task4Fixtures.TabCastCards, characterTemplateId: Task4Fixtures.CastTemplateId });
    assert.equal(openedEditorPayloads.length, Fixtures.One);
    assert.ok(editorContainer.querySelector(Task4Fixtures.Selector.EditorRoot) !== null);
    editorContainer.querySelector(Task4Fixtures.Selector.SaveBtn).click();
    await waitUntil(() => editorContainer.querySelector(Task4Fixtures.Selector.AlertSuccess) !== null);
    deepLinkEditor.close();

    await libraryView.open({ tab: Task4Fixtures.TabCastCards, characterTemplateId: Task4Fixtures.MissingTemplateId });
    assert.equal(openedEditorPayloads.length, Fixtures.One);
    assert.equal(editorContainer.querySelector(Task4Fixtures.Selector.EditorRoot), null);
    assert.ok(libraryContainer.querySelector(Fixtures.Selector.Shell) !== null);
    assert.ok(libraryContainer.querySelector(Fixtures.Selector.AlertDanger).textContent.includes(Task4Fixtures.NotFoundErrorText));
    assert.ok(libraryContainer.querySelector(Fixtures.Selector.TabCast).textContent.includes(Task4Fixtures.TabCastCountOne));
    assert.ok(libraryContainer.textContent.includes(Fixtures.CastLabel));

    await new Promise((resolve) => setTimeout(resolve, Fixtures.TinySettleWaitMs));
    assert.equal(editorContainer.querySelector(Task4Fixtures.Selector.EditorRoot), null);
    assert.ok(libraryContainer.querySelector(Fixtures.Selector.Shell) !== null);
    deepLinkEditor.destroy();
    libraryView.destroy();
  });

  it('Task 2 relational knowledge: CharacterEditorView Library mode supports knowledge lorebook kind with optional about, omits required marker, validates invalid about, and round-trips through CharacterTemplate.validateInput', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      MaxAboutLength: 60,
      EmptyText: '',
      KindKnowledge: 'knowledge',
      KindRelationship: 'relationship',
      KindWant: 'want',
      TopicSilverSkin: 'Silver-Skin',
      TopicPadded: '  Silver-Skin  ',
      TopicInvalid: 'bad<tag>',
      TextTopic: 'Suspects the silver brooch hides a storm ward.',
      TextNoTopic: 'Knows the harbor gates lock after dusk.',
      ExpectedTopicLabel: 'Topic or person (optional)',
      AttrAriaRequired: 'aria-required',
      Selector: Object.freeze({
        LoreKindZero: '#char-editor-lore-kind-0',
        LoreAboutZero: '#char-editor-lore-about-0',
        LoreKindOne: '#char-editor-lore-kind-1',
        LoreAboutOne: '#char-editor-lore-about-1',
        FieldLabel: '.field-label',
        RequiredMarker: '.required-marker',
        OptionTag: 'option',
      }),
    });

    const { documentRef } = createFakeDom();
    const modalRoot = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    const editorContainer = documentRef.createElement(Fixtures.Dom.HtmlSection);
    documentRef.body.append(modalRoot, editorContainer);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    const savedPayloads = [];

    const editor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      confirmModal,
      api: {
        listWorldTemplates: async () => ({ items: [], total: suite.Zero, nextCursor: null }),
        updateCharacterTemplate: async (templateId, payload) => {
          savedPayloads.push(payload);
          return {
            characterTemplate: {
              id: templateId,
              slug: Fixtures.CastSlug,
              hasAvatar: false,
              avatarUpdatedAt: null,
              avatarPrompt: suite.EmptyText,
              ...payload,
            },
          };
        },
      },
    });

    try {
      editor.open({
        sourceMode: CharacterEditorView.Mode.Library,
        initialSection: CharacterEditorView.Section.Lorebook,
        template: {
          id: Task4Fixtures.CastTemplateId,
          role: Task4Fixtures.RoleCast,
          label: Fixtures.CastLabel,
          name: Fixtures.CastName,
          slug: Fixtures.CastSlug,
          aliases: [],
          tier: Task4Fixtures.TierMain,
          card: CharacterCard.empty().toObject(),
          lorebookEntries: [
            { kind: suite.KindKnowledge, about: suite.TopicSilverSkin, text: suite.TextTopic },
            { kind: suite.KindKnowledge, about: null, text: suite.TextNoTopic },
          ],
          avatarToken: Task4Fixtures.TokenTeal,
          avatarInitials: Fixtures.CastInitials,
          hasAvatar: false,
          avatarUpdatedAt: null,
          avatarPrompt: suite.EmptyText,
        },
        defaultRole: Task4Fixtures.RoleCast,
      });

      const kindZero = editorContainer.querySelector(suite.Selector.LoreKindZero);
      assert.equal(kindZero.value, suite.KindKnowledge);
      const aboutZero = editorContainer.querySelector(suite.Selector.LoreAboutZero);
      assert.notEqual(aboutZero, null);
      assert.equal(aboutZero.value, suite.TopicSilverSkin);
      assert.equal(aboutZero.maxLength, suite.MaxAboutLength);
      assert.equal(aboutZero.required, false);
      assert.equal(aboutZero.getAttribute(suite.AttrAriaRequired), null);
      const topicFieldLabels = editorContainer
        .querySelectorAll(suite.Selector.FieldLabel)
        .filter((label) => label.textContent.includes(suite.ExpectedTopicLabel));
      assert.equal(topicFieldLabels.length, suite.Two);
      for (const topicLabel of topicFieldLabels) {
        assert.equal(topicLabel.querySelector(suite.Selector.RequiredMarker), null);
      }

      aboutZero.value = suite.TopicInvalid;
      aboutZero.dispatchEvent({ type: Fixtures.InputEvent, target: aboutZero });
      editorContainer.querySelector(Task4Fixtures.Selector.SaveBtn).click();
      assert.equal(savedPayloads.length, suite.Zero);
      assert.equal(
        editorContainer.querySelector(suite.Selector.LoreAboutZero).getAttribute(Fixtures.AriaInvalid),
        Fixtures.TrueStr,
      );

      const aboutZeroFixed = editorContainer.querySelector(suite.Selector.LoreAboutZero);
      aboutZeroFixed.value = suite.TopicPadded;
      aboutZeroFixed.dispatchEvent({ type: Fixtures.InputEvent, target: aboutZeroFixed });
      const aboutOne = editorContainer.querySelector(suite.Selector.LoreAboutOne);
      assert.equal(aboutOne.value, suite.EmptyText);

      editorContainer.querySelector(Task4Fixtures.Selector.SaveBtn).click();
      await waitUntil(() => savedPayloads.length === suite.One);
      assert.deepEqual(savedPayloads[suite.Zero].lorebookEntries, [
        { kind: suite.KindKnowledge, about: suite.TopicSilverSkin, text: suite.TextTopic },
        { kind: suite.KindKnowledge, about: null, text: suite.TextNoTopic },
      ]);
      const validated = CharacterTemplate.validateInput(savedPayloads[suite.Zero], {
        partial: true,
        existingRole: Task4Fixtures.RoleCast,
      });
      assert.deepEqual(validated.lorebookEntries, [
        { kind: suite.KindKnowledge, about: suite.TopicSilverSkin, text: suite.TextTopic },
        { kind: suite.KindKnowledge, about: null, text: suite.TextNoTopic },
      ]);

      const kindSelectOne = editorContainer.querySelector(suite.Selector.LoreKindOne);
      const kindOptions = kindSelectOne.querySelectorAll(suite.Selector.OptionTag).map((opt) => opt.value);
      assert.equal(kindOptions.includes(suite.KindRelationship), false);

      const switchToWant = editorContainer.querySelector(suite.Selector.LoreKindOne);
      switchToWant.value = suite.KindWant;
      switchToWant.dispatchEvent({ type: Fixtures.ChangeEvent, target: switchToWant });
      assert.equal(editorContainer.querySelector(suite.Selector.LoreAboutOne), null);
    } finally {
      editor.destroy();
    }
  });

  it('Task 6 Step 2B: CharacterEditorView Library mode mounts RelationshipsSection for Cast templates, omits it for Player, confirms delete, and round-trips presetRelationships through CharacterTemplate.validateInput', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      TargetName: 'Harbor Master Vane',
      BondText: 'Respects Vane while keeping her smuggling manifests hidden.',
      TempText: 'On edge after the dock inspection.',
      FacetKind: 'distrusts',
      FacetStrength: 'steady',
      FacetText: 'Suspects Vane reports to the Admiralty.',
      MilestoneSummary: 'Bribed Vane at midnight to clear the cutter.',
      MilestoneWeight: 'core',
      SubmitEvent: 'submit',
      ConfirmDeleteLabel: 'Delete',
      Selector: Object.freeze({
        RelSection: '#char-section-relationships',
        RelAddBtn: '#char-rel-add-btn',
        RelForm: '#char-rel-form',
        RelTo: '#char-rel-to',
        RelBond: '#char-rel-bond',
        RelTemp: '#char-rel-temperature',
        RelToggleZero: '#char-rel-toggle-0',
        RelDeleteZero: '#char-rel-delete-0',
        FacetAddZero: '#char-rel-facet-add-0',
        FacetKind: '#char-rel-kind',
        FacetStrength: '#char-rel-strength',
        FacetText: '#char-rel-text',
        MilestoneAddZero: '#char-rel-milestone-add-0',
        MilestoneSummary: '#char-rel-summary-input',
        MilestoneWeight: '#char-rel-weight',
      }),
    });

    const { documentRef } = createFakeDom();
    const modalRoot = documentRef.createElement(Fixtures.Dom.HtmlDiv);
    const editorContainer = documentRef.createElement(Fixtures.Dom.HtmlSection);
    documentRef.body.append(modalRoot, editorContainer);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    const savedPayloads = [];

    const editor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      confirmModal,
      api: {
        listWorldTemplates: async () => ({ items: [], total: suite.Zero, nextCursor: null }),
        updateCharacterTemplate: async (templateId, payload) => {
          savedPayloads.push(payload);
          return {
            characterTemplate: {
              id: templateId,
              ...payload,
              slug: Fixtures.CastSlug,
              hasAvatar: false,
              avatarUpdatedAt: null,
              avatarPrompt: Fixtures.Empty,
            },
          };
        },
      },
    });

    try {
      editor.open({ sourceMode: CharacterEditorView.Mode.Library, template: null, defaultRole: Task4Fixtures.RolePlayer });
      assert.equal(editorContainer.querySelector(Task4Fixtures.Selector.SectionBtnRelationships), null);

      editor.open({
        sourceMode: CharacterEditorView.Mode.Library,
        initialSection: CharacterEditorView.Section.Relationships,
        template: {
          id: Task4Fixtures.CastTemplateId,
          role: Task4Fixtures.RoleCast,
          label: Fixtures.CastLabel,
          name: Fixtures.CastName,
          slug: Fixtures.CastSlug,
          aliases: [],
          tier: Task4Fixtures.TierMain,
          card: CharacterCard.empty().toObject(),
          lorebookEntries: [],
          presetRelationships: [],
          avatarToken: Task4Fixtures.TokenTeal,
          avatarInitials: Task4Fixtures.InitialsRw,
          hasAvatar: false,
          avatarUpdatedAt: null,
          avatarPrompt: Fixtures.Empty,
        },
        defaultRole: Task4Fixtures.RoleCast,
      });

      assert.notEqual(editorContainer.querySelector(suite.Selector.RelSection), null);
      editorContainer.querySelector(suite.Selector.RelAddBtn).click();
      const toInput = editorContainer.querySelector(suite.Selector.RelTo);
      toInput.value = suite.TargetName;
      toInput.dispatchEvent({ type: Fixtures.InputEvent, target: toInput });
      const bondInput = editorContainer.querySelector(suite.Selector.RelBond);
      bondInput.value = suite.BondText;
      bondInput.dispatchEvent({ type: Fixtures.InputEvent, target: bondInput });
      const tempInput = editorContainer.querySelector(suite.Selector.RelTemp);
      tempInput.value = suite.TempText;
      tempInput.dispatchEvent({ type: Fixtures.InputEvent, target: tempInput });
      const rootForm = editorContainer.querySelector(suite.Selector.RelForm);
      rootForm.dispatchEvent({ type: suite.SubmitEvent, target: rootForm, preventDefault: () => {} });

      editorContainer.querySelector(suite.Selector.RelToggleZero).click();
      editorContainer.querySelector(suite.Selector.FacetAddZero).click();
      const facetKind = editorContainer.querySelector(suite.Selector.FacetKind);
      facetKind.value = suite.FacetKind;
      facetKind.dispatchEvent({ type: Fixtures.ChangeEvent, target: facetKind });
      const facetStrength = editorContainer.querySelector(suite.Selector.FacetStrength);
      facetStrength.value = suite.FacetStrength;
      facetStrength.dispatchEvent({ type: Fixtures.ChangeEvent, target: facetStrength });
      const facetText = editorContainer.querySelector(suite.Selector.FacetText);
      facetText.value = suite.FacetText;
      facetText.dispatchEvent({ type: Fixtures.InputEvent, target: facetText });
      const facetForm = editorContainer.querySelector(suite.Selector.RelForm);
      facetForm.dispatchEvent({ type: suite.SubmitEvent, target: facetForm, preventDefault: () => {} });

      editorContainer.querySelector(suite.Selector.MilestoneAddZero).click();
      const milestoneSummary = editorContainer.querySelector(suite.Selector.MilestoneSummary);
      milestoneSummary.value = suite.MilestoneSummary;
      milestoneSummary.dispatchEvent({ type: Fixtures.InputEvent, target: milestoneSummary });
      const milestoneWeight = editorContainer.querySelector(suite.Selector.MilestoneWeight);
      milestoneWeight.value = suite.MilestoneWeight;
      milestoneWeight.dispatchEvent({ type: Fixtures.ChangeEvent, target: milestoneWeight });
      const milestoneForm = editorContainer.querySelector(suite.Selector.RelForm);
      milestoneForm.dispatchEvent({ type: suite.SubmitEvent, target: milestoneForm, preventDefault: () => {} });

      assert.equal(editor.hasUnsavedChanges(), true);
      editorContainer.querySelector(Task4Fixtures.Selector.SaveBtn).click();
      await waitUntil(() => savedPayloads.length === suite.One);

      const savedPayload = savedPayloads[suite.Zero];
      assert.equal(savedPayload.presetRelationships.length, suite.One);
      assert.equal(savedPayload.presetRelationships[suite.Zero].toLabel, suite.TargetName);
      assert.equal(savedPayload.presetRelationships[suite.Zero].facets.length, suite.One);
      assert.equal(savedPayload.presetRelationships[suite.Zero].milestones.length, suite.One);

      const validated = CharacterTemplate.validateInput(savedPayload, {
        partial: true,
        existingRole: Task4Fixtures.RoleCast,
      });
      assert.equal(validated.presetRelationships.length, suite.One);
      assert.equal(validated.presetRelationships[suite.Zero].facets[suite.Zero].kind, suite.FacetKind);
      assert.equal(validated.presetRelationships[suite.Zero].milestones[suite.Zero].summary, suite.MilestoneSummary);

      editorContainer.querySelector(suite.Selector.RelDeleteZero).click();
      assert.ok(modalRoot.textContent.includes(suite.TargetName));
      findButtonByText(modalRoot, suite.ConfirmDeleteLabel).click();
      assert.equal(editorContainer.querySelector(suite.Selector.RelDeleteZero), null);
    } finally {
      editor.destroy();
    }
  });

  it('Task 6 Fix Round 1 M1: CharacterEditorView Library mode deduplicates converted legacy relationship entries against base presets and within converted entries by normalized target', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      DivTag: 'div',
      LegacyRelationshipKind: 'relationship',
      VisibilityHidden: 'hidden',
      BaseFrostTarget: '"Frost"',
      BaseFrostBond: 'Sworn shieldmates in winter.',
      DuplicateFrostSan: 'Frost-san',
      DuplicateFrostBond: 'Older duplicate bond that should be dropped.',
      ConvertedWardenTarget: 'The Gray Warden',
      ConvertedWardenBond: 'Quiet respect across the border.',
      DuplicateWardenTarget: 'Gray Warden',
      DuplicateWardenBond: 'Second legacy duplicate that should be dropped.',
      UpdatedLabel: 'Updated Cast Label',
    });

    const { documentRef } = createFakeDom();
    const editorContainer = documentRef.createElement(suite.DivTag);
    const savedPayloads = [];

    const editor = new CharacterEditorView({
      documentRef,
      container: editorContainer,
      api: {
        updateCharacterTemplate: async (templateId, payload) => {
          savedPayloads.push({ templateId, payload });
          return { id: templateId, ...payload };
        },
        listWorldTemplates: async () => ({ items: [], total: suite.Zero, nextCursor: null }),
      },
      confirmModal: { open: () => {}, isOpen: () => false },
      onSaved: () => {},
      onCancel: () => {},
      onDeleted: () => {},
    });

    try {
      editor.open({
        sourceMode: CharacterEditorView.Mode.Library,
        template: {
          id: Task4Fixtures.CastTemplateId,
          role: Task4Fixtures.RoleCast,
          label: Fixtures.CastLabel,
          name: Fixtures.CastName,
          slug: Fixtures.CastSlug,
          aliases: [],
          tier: Task4Fixtures.TierMain,
          card: CharacterCard.empty().toObject(),
          lorebookEntries: [
            {
              kind: suite.LegacyRelationshipKind,
              about: suite.DuplicateFrostSan,
              text: suite.DuplicateFrostBond,
            },
            {
              kind: suite.LegacyRelationshipKind,
              about: suite.ConvertedWardenTarget,
              text: suite.ConvertedWardenBond,
            },
            {
              kind: suite.LegacyRelationshipKind,
              about: suite.DuplicateWardenTarget,
              text: suite.DuplicateWardenBond,
            },
          ],
          presetRelationships: [
            {
              toLabel: suite.BaseFrostTarget,
              bond: suite.BaseFrostBond,
              temperature: Fixtures.Empty,
              visibility: suite.VisibilityHidden,
              pinned: true,
              facets: [],
              milestones: [],
            },
          ],
          avatarToken: Task4Fixtures.TokenTeal,
          avatarInitials: Task4Fixtures.InitialsRw,
          hasAvatar: false,
          avatarUpdatedAt: null,
          avatarPrompt: Fixtures.Empty,
        },
        defaultRole: Task4Fixtures.RoleCast,
      });

      const labelInput = editorContainer.querySelector(Task4Fixtures.Selector.LabelInput);
      labelInput.value = suite.UpdatedLabel;
      labelInput.dispatchEvent({ type: Fixtures.InputEvent, target: labelInput });
      editorContainer.querySelector(Task4Fixtures.Selector.SaveBtn).click();
      await waitUntil(() => savedPayloads.length === suite.One);

      const savedPayload = savedPayloads[suite.Zero].payload;
      assert.equal(savedPayload.presetRelationships.length, suite.Two);
      assert.equal(savedPayload.presetRelationships[suite.Zero].toLabel, suite.BaseFrostTarget);
      assert.equal(savedPayload.presetRelationships[suite.Zero].bond, suite.BaseFrostBond);
      assert.equal(savedPayload.presetRelationships[suite.One].toLabel, suite.ConvertedWardenTarget);
      assert.equal(savedPayload.presetRelationships[suite.One].bond, suite.ConvertedWardenBond);
      const validated = CharacterTemplate.validateInput(savedPayload, {
        partial: true,
        existingRole: Task4Fixtures.RoleCast,
      });
      assert.equal(validated.presetRelationships.length, suite.Two);
    } finally {
      editor.destroy();
    }
  });

  it('populates and persists generated knowledgeDomains in CharacterEditorView Library AI generate (M1)', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      DivTag: 'div',
      GeneratedId: 'char-tpl-ai-domains',
      GeneratedName: 'Selene Ward',
      GeneratedSlug: 'selene_ward',
      RawDomains: Object.freeze(['  astronomy ', '', 'heraldry']),
      ExpectedDomainsText: 'astronomy, heraldry',
      ExpectedDomains: Object.freeze(['astronomy', 'heraldry']),
      Selector: Object.freeze({
        AiToggleBtn: '#char-editor-ai-toggle-btn',
        AiGenerateBtn: '#char-editor-ai-generate-btn',
        NameInput: '#char-editor-name-input',
        SectionRoleBtn: '#char-editor-section-btn-role',
        DomainsInput: '#char-knowledge-domains-input',
      }),
    });

    const { documentRef } = createFakeDom();
    const editorContainer = documentRef.createElement(suite.DivTag);
    const createdPayloads = [];
    const editor = new CharacterEditorView({
      container: editorContainer,
      documentRef,
      api: {
        listWorldTemplates: async () => ({ items: [], total: suite.Zero, nextCursor: null }),
        generateCharacter: async () => ({
          name: suite.GeneratedName,
          slug: suite.GeneratedSlug,
          aliases: [],
          knowledgeDomains: [...suite.RawDomains],
          tier: Task4Fixtures.TierMain,
          card: CharacterCard.empty().toObject(),
        }),
        createCharacterTemplate: async (payload) => {
          createdPayloads.push(payload);
          return {
            characterTemplate: {
              id: suite.GeneratedId,
              ...payload,
              hasAvatar: false,
              avatarUpdatedAt: null,
              avatarPrompt: Fixtures.Empty,
            },
          };
        },
      },
      confirmModal: { open: () => {}, isOpen: () => false },
      onSaved: () => {},
      onCancel: () => {},
      onDeleted: () => {},
    });

    try {
      editor.open({
        sourceMode: CharacterEditorView.Mode.Library,
        template: null,
        defaultRole: Task4Fixtures.RoleCast,
      });
      editorContainer.querySelector(suite.Selector.AiToggleBtn).click();
      editorContainer.querySelector(suite.Selector.AiGenerateBtn).click();
      await waitUntil(() => editorContainer.querySelector(suite.Selector.NameInput)?.value === suite.GeneratedName);

      editorContainer.querySelector(suite.Selector.SectionRoleBtn).click();
      assert.equal(
        editorContainer.querySelector(suite.Selector.DomainsInput).value,
        suite.ExpectedDomainsText,
      );
      editorContainer.querySelector(Task4Fixtures.Selector.SaveBtn).click();
      await waitUntil(() => createdPayloads.length === suite.One);
      assert.deepEqual(createdPayloads[suite.Zero].knowledgeDomains, [...suite.ExpectedDomains]);
    } finally {
      editor.destroy();
    }
  });

  it('rejects unknown string keys, symbol keys, non-plain options, and non-function callbacks in LibraryView constructor (M3)', () => {
    const suite = Object.freeze({
      DivTag: 'div',
      BadCallback: 'not-a-function',
      UnknownValue: true,
      SymbolDescription: 'unexpected-library-option',
    });

    const { documentRef } = createFakeDom();
    const libraryContainer = documentRef.createElement(suite.DivTag);
    const modalRoot = documentRef.createElement(suite.DivTag);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    const mockApi = {};
    const extraSymbol = Symbol(suite.SymbolDescription);

    assert.throws(
      () => new LibraryView({
        container: libraryContainer,
        documentRef,
        api: mockApi,
        confirmModal,
        avatarEditorModal: {},
      }),
      TypeError,
    );
    assert.throws(
      () => new LibraryView({
        container: libraryContainer,
        documentRef,
        api: mockApi,
        confirmModal,
        [extraSymbol]: suite.UnknownValue,
      }),
      TypeError,
    );
    assert.throws(() => new LibraryView(new Date()), TypeError);
    assert.throws(
      () => new LibraryView({
        container: libraryContainer,
        documentRef,
        api: mockApi,
        confirmModal,
        onOpenCharacterEditor: suite.BadCallback,
      }),
      TypeError,
    );
  });
});
