import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsApp } from '../public/app.mjs';
import { CampaignIcon } from '../public/components/CampaignIcon.mjs';
import { ChatView } from '../public/components/ChatView.mjs';
import { ComposerBar } from '../public/components/ComposerBar.mjs';
import { InspectorDrawer } from '../public/components/InspectorDrawer.mjs';
import { SceneChangeSummary } from '../public/components/SceneChangeSummary.mjs';
import { SceneRibbon } from '../public/components/SceneRibbon.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { RuleDefaults } from '../src/store/RuleDefaults.mjs';
import { RuleGroups } from '../src/store/RuleGroups.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';

const Suite = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  ScrollHeight: 100,
  DefaultSlice: 1,
  CaptureTag: 1,
  CaptureAttr: 2,
  CaptureValue: 3,
  OkStatus: 200,
  ZeroDebounceMs: 0,
  FastPollMs: 10_000,
  CsrfToken: 'flashback-ui-csrf',
  Empty: '',
  Space: ' ',
  WhitespacePattern: /\s+/,
  IdPrefix: '#',
  ClassPrefix: '.',
  IdSelectorPattern: /^#[A-Za-z0-9_-]+$/,
  AttrSelectorPattern: /^([a-zA-Z0-9_-]+)\[([a-zA-Z0-9_-]+)="([^"]*)"\]$/,
  Event: Object.freeze({
    Click: 'click',
    Input: 'input',
    Change: 'change',
    Submit: 'submit',
    Keydown: 'keydown',
  }),
  Key: Object.freeze({
    Enter: 'Enter',
  }),
  Tag: Object.freeze({
    Div: 'div',
    Main: 'main',
    Span: 'span',
    Button: 'button',
    Select: 'select',
    Section: 'section',
    Aside: 'aside',
    Meta: 'meta',
    Link: 'link',
    Head: 'head',
    Body: 'body',
    Html: 'html',
    Form: 'form',
    Input: 'input',
    Textarea: 'textarea',
    Fieldset: 'fieldset',
  }),
  UpperTag: Object.freeze({
    Input: 'INPUT',
    Button: 'BUTTON',
    Select: 'SELECT',
    Textarea: 'TEXTAREA',
    Details: 'DETAILS',
    Fieldset: 'FIELDSET',
  }),
  ControlType: Object.freeze({
    Text: 'text',
    Submit: 'submit',
    SelectOne: 'select-one',
    Textarea: 'textarea',
  }),
  Attr: Object.freeze({
    Id: 'id',
    Class: 'class',
    Style: 'style',
    Name: 'name',
    Content: 'content',
    Rel: 'rel',
    Type: 'type',
    Href: 'href',
    Src: 'src',
    AriaRequired: 'aria-required',
    AriaInvalid: 'aria-invalid',
    True: 'true',
  }),
  MetaName: 'worlds-csrf',
  RelIcon: 'icon',
  SvgMime: 'image/svg+xml',
  BadgeId: 'campaign-icon-badge',
  WorkspaceGridClass: 'workspace-grid',
  AppId: 'app',
  ShellSpecs: Object.freeze([
    Object.freeze(['img', 'campaign-icon-badge']),
    Object.freeze(['select', 'campaign-select']),
    Object.freeze(['button', 'load-more-campaigns-btn']),
    Object.freeze(['button', 'campaign-builder-btn']),
    Object.freeze(['button', 'edit-campaign-btn']),
    Object.freeze(['button', 'theme-toggle-btn']),
    Object.freeze(['section', 'scene-ribbon']),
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
    Object.freeze(['section', 'chat-view']),
    Object.freeze(['section', 'composer-bar']),
    Object.freeze(['div', 'drawer-backdrop']),
    Object.freeze(['aside', 'inspector-drawer']),
    Object.freeze(['section', 'character-editor-view']),
    Object.freeze(['div', 'modal-root']),
  ]),
  Selector: Object.freeze({
    FlashbackToggle: '#composer-flashback-toggle',
    FlashbackPanel: '#composer-flashback-panel',
    FlashbackModeTold: '#composer-flashback-mode-told',
    FlashbackModePrivate: '#composer-flashback-mode-private',
    FlashbackPov: '#composer-flashback-pov',
    FlashbackEra: '#composer-flashback-era',
    FlashbackLocation: '#composer-flashback-location',
    FlashbackCancel: '#composer-flashback-cancel',
    FlashbackSubmit: '#composer-flashback-submit',
    FlashbackCue: '#composer-flashback-cue',
    FlashbackCastPrefix: '#composer-flashback-cast-',
    ContinueButton: '#composer-continue-btn',
    IncludeMe: '#composer-include-me',
    SuggestReplies: '#composer-suggest-replies-btn',
    SuggestEvent: '#composer-suggest-event-btn',
    PreviewToggle: '#composer-preview-toggle',
    PreviewBox: '#composer-preview',
    OocInput: '#composer-ooc-input',
    ReplyOptions: '#composer-reply-options',
    ReplyOptionsDismiss: '#composer-reply-options-dismiss',
    EventSuggestion: '#composer-event-suggestion',
    ComposerText: '#composer-text-input',
    RibbonEndBtn: '#scene-ribbon-end-flashback-btn',
    RibbonShowBtn: '#scene-ribbon-show-scene-btn',
    RibbonEditBtn: '#scene-ribbon-edit-btn',
    RibbonFlashbackBadge: '.scene-ribbon-flashback-badge',
    SceneDivider: '.scene-divider',
    SceneChangePill: '.scene-change-pill',
    TurnCard: '.turn-card',
    BeatRow: '.beat-row',
    BeatText: '.beat-text',
    SuspendedSummary: '.inspector-suspended-summary',
    NowEditSceneBtn: '#now-edit-scene-btn',
    NowShowSceneBtn: '#now-show-scene-btn',
    NowManageHooksBtn: '#now-manage-hooks-btn',
    SceneLocationInput: '#scene-location-input',
    SceneDayInput: '#scene-day-input',
    SceneTimeInput: '#scene-time-input',
    SceneDayOfWeekInput: '#scene-day-of-week-input',
    EncountersPublicOdds: '#encounters-public-odds',
    EncountersConfigSave: '#encounters-config-save',
    EncountersDeriveToggle: '#encounters-derive-toggle',
    EncountersDeriveForm: '#encounters-derive-form',
    HookAddToggle: '#glossary-hook-add-toggle',
    HookEditPrefix: '#glossary-hook-edit-',
    HookDeletePrefix: '#glossary-hook-delete-',
    ConfirmModalCard: '.modal-card',
    RequiredMarker: '.required-marker',
    InlineAlert: '.inline-alert',
  }),
  Class: Object.freeze({
    Hidden: 'is-hidden',
    Loading: 'is-loading',
    RibbonFlashback: 'scene-ribbon-flashback',
    TurnCardFlashback: 'turn-card-flashback',
  }),
  CampaignId: 'camp-fb-1',
  CampaignTitle: 'Glass Vault Chronicles',
  CampaignTwoId: 'camp-fb-2',
  CampaignTwoTitle: 'Sunken Archive',
  CampaignTypeEnsemble: 'ensemble',
  CampaignTypeSolo: 'solo',
  TierMain: 'main',
  TierRecurring: 'recurring',
  AvatarPlayer: 'player',
  AvatarSage: 'sage',
  AvatarAmber: 'amber',
  AvatarPlum: 'plum',
  SlotMinutes: 30,
  DefaultPublicOdds: 8,
  DefaultPrivateOdds: 30,
  NarratorSpeakerName: 'Narrator',
  KeyDay: 'day',
  KeyTimeLabel: 'timeLabel',
  KeyDayOfWeek: 'dayOfWeek',
  SettingsKeySourceFile: 'file',
  TurnIds: Object.freeze({
    One: 'turn-1',
    Two: 'turn-2',
    Three: 'turn-3',
    Four: 'turn-4',
    Exit: 'turn-exit-1',
  }),
  BeatIds: Object.freeze({
    One: 'beat-1',
    Two: 'beat-2',
    Three: 'beat-3',
    Four: 'beat-4',
    Exit: 'beat-exit-1',
  }),
  EntryIds: Object.freeze({
    One: 'entry-1',
    Two: 'entry-2',
    Knowledge: 'entry-k-1',
  }),
  RootSelector: Object.freeze({
    ComposerBar: '#composer-bar',
    SceneRibbon: '#scene-ribbon',
    ChatView: '#chat-view',
    ModalRoot: '#modal-root',
    GlobalStatusBanner: '#global-status-banner',
  }),
  FrostId: 'char-frost',
  FrostName: 'Frost Stormcrown',
  FrostSlug: 'frost',
  LysandraId: 'char-lysandra',
  LysandraName: 'Lysandra',
  LysandraSlug: 'lysandra',
  TarynId: 'char-taryn',
  TarynName: 'Taryn',
  TarynSlug: 'taryn',
  TralliskaId: 'char-tralliska',
  TralliskaName: 'Tralliska',
  TralliskaSlug: 'tralliska',
  NpcId: 'npc-gorr',
  NpcName: 'Gorr the Red',
  NpcHandle: 'gorr-the-red',
  NpcPresenceActive: 'active',
  PresentLocation: 'The Glass-Fissure Vault',
  FlashbackLocation: 'Citadel Courtyard',
  TypedLocationFaAnoum: 'Fa-Anoum',
  EditedFlashbackLocation: 'Sunken Cloister',
  EraLabel: 'Year 3465 — Before the Schism',
  EraFallback: 'Past',
  TimeAfternoon: 'Afternoon',
  DayMonday: 'Monday',
  SceneTypePrivate: 'private',
  FlashbackId: 'fb-uuid-1',
  HookId: 'hook-1',
  HookCode: 'H1',
  HookText: 'The outer ward flickers.',
  HookStatusActive: 'active',
  BarePlayerInput: 'Frost checks his sword.',
  MultilineBarePlayerInput: 'Frost glances back.\n@Lysandra: Hold your ground.',
  LeadingBlankAtLineInput: '\n@Lysandra: Hold your ground.',
  NarrationInput: '@: Snow swirls across the stones.',
  CharacterInput: '@Lysandra: Hold your ground.',
  FlashbackStartFailed: 'Cannot start flashback while busy.',
  FlashbackEndFailed: 'Flashback exit failed on campaign A.',
  StatusServerError: 500,
  TurnRoleUser: 'user',
  TurnRoleAssistant: 'assistant',
  TurnModeNormal: 'normal',
  TurnModeNarrator: 'narrator',
  SpeakerPlayer: 'player',
  SpeakerNarrator: 'narrator',
  Copy: Object.freeze({
    Encounter: 'Encounter',
    Send: 'Send',
    StartAndSend: 'Start & Send',
    StartFlashback: 'Start flashback',
    StartingFlashback: 'Starting flashback...',
    Cancel: 'Cancel',
    EndFlashback: 'End flashback',
    EndingFlashback: 'Ending flashback...',
    Regenerate: 'Regenerate',
    Delete: 'Delete',
    DeleteSummary: 'Delete Summary',
    DeleteExitMessage: 'Delete this flashback summary and return to the active flashback?',
    FlashbackBadge: 'Flashback',
    ToldByFrost: 'Told by Frost Stormcrown',
    PrivateMemoryFrost: 'Private memory · Frost Stormcrown',
    FlashbackDivider: 'Flashback — Year 3465 — Before the Schism · Citadel Courtyard',
    BackToPresentDivider: 'Back to present — The Glass-Fissure Vault',
    ListeningLysandraTaryn: 'Listening: Lysandra, Taryn',
    ListeningFrostTaryn: 'Listening: Frost Stormcrown, Taryn',
    SoloListeningGorr: 'Active NPCs: Gorr the Red',
    NpcOnlyCue: 'Frost Stormcrown is not in this flashback — use @: narration, @Name: lines, or Go on..., or click End flashback to comment in the present.',
    DraftNpcOnlyCue: 'Frost Stormcrown is not selected in Cast in flashback — use @: narration, @Name: lines, or Go on..., or check them above / click Cancel.',
    EmptyFlashbackWarning: 'Write a message before sending, or click Go on....',
    DayOneAfternoon: 'Day 1 · Afternoon',
    PausedHooksPhrase: 'paused during a flashback',
    BridgeText: 'Frost finishes his story in the vault.',
    FlashbackUserText: '@Yeralina: The seal will not hold.',
    FlashbackAssistantText: 'The courtyard stones tremble beneath the seal.',
    PresentAssistantText: 'Cold light filters through the vault glass.',
    GalleryLocation: 'The Summer Home Gallery',
    GalleryEra: 'Year 3452 — Winter Solstice',
    GalleryMultiBeatText: '@: Snow gathers on the gallery sill.\n@Yeralina Stillspire: You came back for the ledger.',
    GalleryNarrationBeatText: 'Snow gathers on the gallery sill.',
    GalleryOocNudge: 'Have Yeralina react directly instead of holding silent.',
    OocToggleLabel: 'OOC Nudge',
    StaleAlertMessage: 'Stale top-level warning',
    PreviewSpeakerYeralina: 'Yeralina Stillspire',
    PreviewBeatText: 'You came back for the ledger.',
    PreviewErrorMessage: 'Preview failed on stale draft',
    ReplyLabelOne: 'Direct',
    ReplyTextOne: 'I kept my word.',
    StaleReplyLabel: 'Stale',
    StaleReplyText: 'Stale reply option.',
    EventThreadId: 'thread-1',
    EventThreadTitle: 'The Broken Seal',
    EventSuggestionText: 'A courier arrives with a cracked wax seal.',
    UnknownOptionKey: 'bogusOption',
    SymbolKeyName: 'extraKey',
    PreviewEndpointPath: '/api/campaigns/camp-fb-1/turns/preview',
    RepliesEndpointPath: '/api/campaigns/camp-fb-1/muse/replies',
  }),
  Api: Object.freeze({
    GetHealth: 'GET /api/health',
    GetSettings: 'GET /api/settings',
    GetModels: 'GET /api/models',
    GetProtocolDefaults: 'GET /api/protocol/defaults',
    ListCampaignsPrefix: 'GET /api/campaigns?',
    MethodGet: 'GET',
    MethodPost: 'POST',
    MethodDelete: 'DELETE',
    ContentTypeHeader: 'Content-Type',
    JsonMime: 'application/json',
    FlashbackStartPath: '/api/campaigns/camp-fb-1/flashback/start',
    FlashbackEndPath: '/api/campaigns/camp-fb-1/flashback/end',
    DeleteLastTurnPath: '/api/campaigns/camp-fb-1/turns/last',
    TurnsListPath: '/api/campaigns/camp-fb-1/turns',
    QuerySeparator: '?',
    CampaignPrefix: '/api/campaigns/',
    TurnsSuffix: '/turns',
    CharactersSuffix: '/characters',
    EncounterNpcsSuffix: '/encounter-npcs',
    HooksSuffix: '/hooks',
    GlossarySuffix: '/glossary',
    FindingsSuffix: '/findings',
    MemorySuffix: '/memory',
    ItemsSuffix: '/items',
    RelationshipsSuffix: '/relationships',
    BrainSuffix: '/brain',
    BookkeepingSuffix: '/bookkeeping',
    ProtocolSuffix: '/protocol',
    CharactersListPath: '/api/campaigns/camp-fb-1/characters',
    EncounterNpcsPath: '/api/campaigns/camp-fb-1/encounter-npcs',
    HooksPath: '/api/campaigns/camp-fb-1/hooks',
    GlossaryPath: '/api/campaigns/camp-fb-1/glossary',
    FindingsPath: '/api/campaigns/camp-fb-1/findings',
    MemoryPath: '/api/campaigns/camp-fb-1/memory',
    ItemsPath: '/api/campaigns/camp-fb-1/items',
    RelationshipsPath: '/api/campaigns/camp-fb-1/relationships',
    BrainPath: '/api/campaigns/camp-fb-1/brain',
    BookkeepingPath: '/api/campaigns/camp-fb-1/bookkeeping',
    ProtocolPath: '/api/campaigns/camp-fb-1/protocol',
    StatusOkText: 'ok',
    SyncLocalOnly: 'local_only',
    UnexpectedRequestPrefix: 'Unexpected request: ',
    SseMime: 'text/event-stream',
    SseDoneEvent: 'event: done\ndata: {}\n\n',
  }),
  Tab: Object.freeze({
    Scene: 'scene',
    Encounters: 'encounters',
    Glossary: 'glossary',
    Hooks: 'hooks',
  }),
});

/**
 * @returns {{documentRef: object, createRootShell: () => object}}
 * @throws {Error | SyntaxError}
 */
function createFakeDomEnvironment() {
  let focusedElement = null;

  class FakeClassList {
    #element;

    /**
     * @param {FakeElement} element
     */
    constructor(element) {
      this.#element = element;
    }

    /**
     * @returns {Set<string>}
     */
    #readTokens() {
      const raw = this.#element.className.trim();
      return new Set(raw.length > Suite.Zero ? raw.split(Suite.WhitespacePattern) : []);
    }

    /**
     * @param {Set<string>} tokens
     * @returns {void}
     */
    #writeTokens(tokens) {
      this.#element.className = [...tokens].join(Suite.Space);
    }

    /**
     * @param {...string} names
     * @returns {void}
     */
    add(...names) {
      const tokens = this.#readTokens();
      for (const name of names) {
        if (typeof name === 'string' && name.length > Suite.Zero) {
          tokens.add(name);
        }
      }
      this.#writeTokens(tokens);
    }

    /**
     * @param {...string} names
     * @returns {void}
     */
    remove(...names) {
      const tokens = this.#readTokens();
      for (const name of names) {
        tokens.delete(name);
      }
      this.#writeTokens(tokens);
    }

    /**
     * @param {string} name
     * @returns {boolean}
     */
    contains(name) {
      return this.#readTokens().has(name);
    }

    /**
     * @param {string} name
     * @param {boolean} [force]
     * @returns {boolean}
     */
    toggle(name, force = undefined) {
      const tokens = this.#readTokens();
      const shouldHave = force === undefined ? !tokens.has(name) : Boolean(force);
      if (shouldHave) {
        tokens.add(name);
      } else {
        tokens.delete(name);
      }
      this.#writeTokens(tokens);
      return shouldHave;
    }
  }

  class FakeTextNode {
    /**
     * @param {string} text
     */
    constructor(text) {
      this.textContent = String(text);
      this.parentNode = null;
    }

    /**
     * @param {object} node
     * @returns {boolean}
     */
    contains(node) {
      return node === this;
    }
  }

  class FakeElement {
    #tagName;
    #attributes = new Map();
    #listeners = new Map();
    #children = [];
    #textContent = Suite.Empty;
    #className = Suite.Empty;
    #open = false;
    #classList;

    /**
     * @param {string} tagName
     */
    constructor(tagName) {
      this.#tagName = String(tagName).toUpperCase();
      this.#classList = new FakeClassList(this);
      this.id = Suite.Empty;
      this.parentNode = null;
      this.type = FakeElement.defaultTypeFor(this.#tagName);
      this.value = Suite.Empty;
      this.checked = false;
      this.disabled = false;
      this.required = false;
      this.noValidate = false;
      this.placeholder = Suite.Empty;
      this.title = Suite.Empty;
      this.rows = Suite.Zero;
      this.min = Suite.Empty;
      this.step = Suite.Empty;
      this.maxLength = Suite.Zero;
      this.scrollTop = Suite.Zero;
      this.scrollHeight = Suite.ScrollHeight;
      this.selectionStart = Suite.Zero;
      this.selectionEnd = Suite.Zero;
    }

    /**
     * @param {string} upperTagName
     * @returns {string}
     */
    static defaultTypeFor(upperTagName) {
      const defaultTypes = {
        [Suite.UpperTag.Input]: Suite.ControlType.Text,
        [Suite.UpperTag.Button]: Suite.ControlType.Submit,
        [Suite.UpperTag.Select]: Suite.ControlType.SelectOne,
        [Suite.UpperTag.Textarea]: Suite.ControlType.Textarea,
      };
      return defaultTypes[upperTagName] ?? Suite.Empty;
    }

    /**
     * @returns {boolean}
     */
    get isConnected() {
      let node = this;
      while (node !== null) {
        if (node === documentRef.body) {
          return true;
        }
        node = node.parentNode;
      }
      return false;
    }

    /**
     * @returns {boolean}
     */
    get open() {
      return this.#open;
    }

    /**
     * @param {boolean} nextOpen
     */
    set open(nextOpen) {
      this.#open = Boolean(nextOpen);
    }

    /**
     * @returns {string}
     */
    get tagName() {
      return this.#tagName;
    }

    /**
     * @returns {string}
     */
    get className() {
      return this.#className;
    }

    /**
     * @param {string} nextClass
     */
    set className(nextClass) {
      this.#className = String(nextClass);
      this.#attributes.set(Suite.Attr.Class, this.#className);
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
      return this.#children.filter((child) => child instanceof FakeElement);
    }

    /**
     * @returns {Array<FakeElement | FakeTextNode>}
     */
    get childNodes() {
      return this.#children;
    }

    /**
     * @returns {string}
     */
    get textContent() {
      if (this.#children.length === Suite.Zero) {
        return this.#textContent;
      }
      return this.#children.map((child) => child.textContent).join(Suite.Empty);
    }

    /**
     * @param {string} nextText
     */
    set textContent(nextText) {
      for (const child of this.#children) {
        child.parentNode = null;
      }
      this.#children = [];
      this.#textContent = nextText === null || nextText === undefined ? Suite.Empty : String(nextText);
    }

    /**
     * @returns {never}
     * @throws {Error}
     */
    get innerHTML() {
      throw new Error('innerHTML access is forbidden.');
    }

    /**
     * @param {string} value
     * @throws {Error}
     */
    set innerHTML(value) {
      throw new Error(`innerHTML assignment is forbidden: ${String(value)}`);
    }

    /**
     * @param {string} attrName
     * @param {string} attrValue
     * @returns {void}
     * @throws {Error}
     */
    setAttribute(attrName, attrValue) {
      if (String(attrName).toLowerCase() === Suite.Attr.Style) {
        throw new Error('Setting inline style attribute is forbidden.');
      }
      const strValue = String(attrValue);
      this.#attributes.set(attrName, strValue);
      if (attrName === Suite.Attr.Id) {
        this.id = strValue;
      } else if (attrName === Suite.Attr.Class) {
        this.#className = strValue;
      }
    }

    /**
     * @param {string} attrName
     * @returns {void}
     */
    removeAttribute(attrName) {
      this.#attributes.delete(attrName);
      if (attrName === Suite.Attr.Id) {
        this.id = Suite.Empty;
      } else if (attrName === Suite.Attr.Class) {
        this.#className = Suite.Empty;
      }
    }

    /**
     * @param {string} attrName
     * @returns {string | null}
     */
    getAttribute(attrName) {
      if (attrName === Suite.Attr.Id && this.id.length > Suite.Zero) {
        return this.id;
      }
      return this.#attributes.get(attrName) ?? null;
    }

    /**
     * @param {...(FakeElement | FakeTextNode)} nodes
     * @returns {void}
     */
    append(...nodes) {
      for (const node of nodes) {
        if (node.parentNode !== null) {
          node.parentNode.#children = node.parentNode.#children.filter((sibling) => sibling !== node);
        }
        node.parentNode = this;
        this.#children.push(node);
        if (this.#tagName === Suite.UpperTag.Select && this.#children.length === Suite.One && !this.value) {
          this.value = node.value;
        }
      }
    }

    /**
     * @param {...FakeElement} nodes
     * @returns {void}
     */
    replaceChildren(...nodes) {
      for (const child of this.#children) {
        child.parentNode = null;
      }
      this.#textContent = Suite.Empty;
      this.#children = [];
      this.append(...nodes);
    }

    /**
     * @param {string} eventType
     * @param {Function} handler
     * @returns {void}
     */
    addEventListener(eventType, handler) {
      const list = this.#listeners.get(eventType) ?? [];
      list.push(handler);
      this.#listeners.set(eventType, list);
    }

    /**
     * @param {string} eventType
     * @param {Function} handler
     * @returns {void}
     */
    removeEventListener(eventType, handler) {
      const list = this.#listeners.get(eventType) ?? [];
      this.#listeners.set(
        eventType,
        list.filter((entry) => entry !== handler),
      );
    }

    /**
     * @param {string} eventType
     * @param {object} [eventPayload]
     * @returns {Promise<void>}
     */
    async dispatchEvent(eventType, eventPayload = {}) {
      const event = {
        type: eventType,
        target: this,
        defaultPrevented: false,
        /**
         * @returns {void}
         */
        preventDefault() {
          this.defaultPrevented = true;
        },
        ...eventPayload,
      };
      const handlers = [...(this.#listeners.get(eventType) ?? [])];
      for (const handler of handlers) {
        await handler(event);
      }
    }

    /**
     * @returns {void}
     */
    focus() {
      if (this.disabled || !this.isConnected) {
        return;
      }
      focusedElement = this;
    }

    /**
     * @param {number} rangeStart
     * @param {number} rangeEnd
     * @returns {void}
     */
    setSelectionRange(rangeStart, rangeEnd) {
      this.selectionStart = rangeStart;
      this.selectionEnd = rangeEnd;
    }

    /**
     * @param {FakeElement} node
     * @returns {boolean}
     */
    contains(node) {
      return node === this || this.#children.some((child) => child.contains(node));
    }

    /**
     * @param {string} selector
     * @returns {FakeElement | null}
     * @throws {SyntaxError}
     */
    querySelector(selector) {
      const matches = this.querySelectorAll(selector);
      return matches[Suite.Zero] ?? null;
    }

    /**
     * @param {string} selector
     * @returns {Array<FakeElement>}
     * @throws {SyntaxError}
     */
    querySelectorAll(selector) {
      const found = [];
      /**
       * @param {FakeElement} node
       * @returns {void}
       * @throws {SyntaxError}
       */
      const visit = (node) => {
        for (const child of node.children) {
          if (matchesSelector(child, selector)) {
            found.push(child);
          }
          visit(child);
        }
      };
      visit(this);
      return found;
    }
  }

  /**
   * @param {FakeElement} element
   * @param {string} selector
   * @returns {boolean}
   * @throws {SyntaxError}
   */
  function matchesSelector(element, selector) {
    if (selector.startsWith(Suite.IdPrefix)) {
      if (!Suite.IdSelectorPattern.test(selector)) {
        throw new SyntaxError(`'${selector}' is not a valid selector.`);
      }
      return element.id === selector.slice(Suite.DefaultSlice);
    }
    if (selector.startsWith(Suite.ClassPrefix)) {
      return element.classList.contains(selector.slice(Suite.DefaultSlice));
    }
    const attrMatch = Suite.AttrSelectorPattern.exec(selector);
    if (attrMatch !== null) {
      return (
        element.tagName === attrMatch[Suite.CaptureTag].toUpperCase() &&
        element.getAttribute(attrMatch[Suite.CaptureAttr]) === attrMatch[Suite.CaptureValue]
      );
    }
    return element.tagName === selector.toUpperCase();
  }

  const docListeners = new Map();
  const metaTag = new FakeElement(Suite.Tag.Meta);
  metaTag.setAttribute(Suite.Attr.Name, Suite.MetaName);
  metaTag.setAttribute(Suite.Attr.Content, Suite.CsrfToken);

  const faviconLink = new FakeElement(Suite.Tag.Link);
  faviconLink.setAttribute(Suite.Attr.Id, CampaignIcon.Dom.FaviconId);
  faviconLink.setAttribute(Suite.Attr.Rel, Suite.RelIcon);
  faviconLink.setAttribute(Suite.Attr.Type, Suite.SvgMime);
  faviconLink.setAttribute(Suite.Attr.Href, CampaignIcon.DefaultFaviconHref);

  const headElement = new FakeElement(Suite.Tag.Head);
  headElement.append(metaTag, faviconLink);

  const bodyElement = new FakeElement(Suite.Tag.Body);
  const documentElement = new FakeElement(Suite.Tag.Html);

  const documentRef = {
    head: headElement,
    body: bodyElement,
    documentElement,
    title: CampaignIcon.DefaultTitle,
    hidden: false,
    /**
     * @returns {FakeElement}
     */
    get activeElement() {
      return focusedElement !== null && focusedElement.isConnected ? focusedElement : bodyElement;
    },
    /**
     * @param {string} tagName
     * @returns {FakeElement}
     */
    createElement(tagName) {
      return new FakeElement(tagName);
    },
    /**
     * @param {string} text
     * @returns {FakeTextNode}
     */
    createTextNode(text) {
      return new FakeTextNode(text);
    },
    /**
     * @param {string} eventType
     * @param {Function} handler
     * @returns {void}
     */
    addEventListener(eventType, handler) {
      const list = docListeners.get(eventType) ?? [];
      list.push(handler);
      docListeners.set(eventType, list);
    },
    /**
     * @param {string} eventType
     * @param {Function} handler
     * @returns {void}
     */
    removeEventListener(eventType, handler) {
      const list = docListeners.get(eventType) ?? [];
      docListeners.set(
        eventType,
        list.filter((entry) => entry !== handler),
      );
    },
    /**
     * @param {string} elementId
     * @returns {FakeElement | null}
     * @throws {SyntaxError}
     */
    getElementById(elementId) {
      const idSelector = `${Suite.IdPrefix}${elementId}`;
      return headElement.querySelector(idSelector) ?? bodyElement.querySelector(idSelector);
    },
    /**
     * @param {string} selector
     * @returns {FakeElement | null}
     * @throws {SyntaxError}
     */
    querySelector(selector) {
      return headElement.querySelector(selector) ?? bodyElement.querySelector(selector);
    },
  };

  /**
   * @returns {FakeElement}
   */
  function createRootShell() {
    const root = new FakeElement(Suite.Tag.Div);
    root.id = Suite.AppId;
    const workspaceGrid = new FakeElement(Suite.Tag.Main);
    workspaceGrid.className = Suite.WorkspaceGridClass;
    root.append(workspaceGrid);
    for (const [tag, elementId] of Suite.ShellSpecs) {
      const node = new FakeElement(tag);
      node.id = elementId;
      if (elementId === Suite.BadgeId) {
        node.setAttribute(Suite.Attr.Src, CampaignIcon.DefaultFaviconHref);
      }
      root.append(node);
    }
    bodyElement.append(root);
    return root;
  }

  return { documentRef, createRootShell };
}

/**
 * @param {object} root
 * @param {string} label
 * @returns {object}
 * @throws {Error}
 */
function findButton(root, label) {
  const matched = root.querySelectorAll(Suite.Tag.Button).find((candidate) => candidate.textContent === label);
  if (matched === undefined) {
    throw new Error(`Button "${label}" not found.`);
  }
  return matched;
}

/**
 * @returns {Array<object>}
 */
function buildSampleCharacters() {
  return [
    {
      id: Suite.FrostId,
      name: Suite.FrostName,
      slug: Suite.FrostSlug,
      isPlayer: true,
      archived: false,
      tier: Suite.TierMain,
      avatarToken: Suite.AvatarPlayer,
    },
    {
      id: Suite.LysandraId,
      name: Suite.LysandraName,
      slug: Suite.LysandraSlug,
      isPlayer: false,
      archived: false,
      tier: Suite.TierMain,
      avatarToken: Suite.AvatarSage,
    },
    {
      id: Suite.TarynId,
      name: Suite.TarynName,
      slug: Suite.TarynSlug,
      isPlayer: false,
      archived: false,
      tier: Suite.TierMain,
      avatarToken: Suite.AvatarAmber,
    },
    {
      id: Suite.TralliskaId,
      name: Suite.TralliskaName,
      slug: Suite.TralliskaSlug,
      isPlayer: false,
      archived: false,
      tier: Suite.TierRecurring,
      avatarToken: Suite.AvatarPlum,
    },
  ];
}

/**
 * @param {{id?: string, title?: string, inFlashback?: boolean, flashbackMode?: string, presentIds?: Array<string>, eraLabel?: string, campaignType?: string}} [options]
 * @returns {object}
 */
function buildSampleCampaign({
  id = Suite.CampaignId,
  title = Suite.CampaignTitle,
  inFlashback = false,
  flashbackMode = FlashbackMode.Told,
  presentIds = null,
  eraLabel = Suite.EraLabel,
  campaignType = Suite.CampaignTypeEnsemble,
} = {}) {
  const suspendedScene = {
    sceneNumber: Suite.Three,
    day: Suite.One,
    timeLabel: Suite.TimeAfternoon,
    slotMinutes: Suite.SlotMinutes,
    dayOfWeek: Suite.DayMonday,
    location: Suite.PresentLocation,
    sceneType: Suite.SceneTypePrivate,
    presentIds: [Suite.FrostId, Suite.LysandraId, Suite.TarynId],
    remoteIds: [],
    offscreenNotes: {},
    busyLevel: null,
    setting: null,
    facts: [],
    style: SceneStyle.None,
    pinnedStyle: null,
  };
  const flashbackFrame = inFlashback
    ? {
        id: Suite.FlashbackId,
        mode: flashbackMode,
        povCharacterId: Suite.FrostId,
        povName: Suite.FrostName,
        eraLabel,
        startedAfterSeq: Suite.Two,
        listenerIds: flashbackMode === FlashbackMode.Told ? [Suite.LysandraId, Suite.TarynId] : [],
        suspendedScene,
        suspendedEncounterNpcs: [
          { id: Suite.NpcId, handle: Suite.NpcHandle, name: Suite.NpcName, presence: Suite.NpcPresenceActive },
        ],
      }
    : null;
  const activeSceneState = inFlashback
    ? {
        ...suspendedScene,
        sceneNumber: Suite.Four,
        location: Suite.FlashbackLocation,
        presentIds: presentIds ?? [Suite.FrostId],
        flashback: flashbackFrame,
      }
    : {
        ...suspendedScene,
        presentIds: presentIds ?? suspendedScene.presentIds,
        flashback: null,
      };
  return {
    id,
    title,
    campaignType,
    playerCharacterId: Suite.FrostId,
    encounterPublicOdds: Suite.DefaultPublicOdds,
    encounterPrivateOdds: Suite.DefaultPrivateOdds,
    autoAdvanceClock: true,
    sceneState: activeSceneState,
  };
}

/**
 * @param {object} payload
 * @returns {Response}
 */
function jsonResponse(payload) {
  return new Response(JSON.stringify(payload), {
    status: Suite.OkStatus,
    headers: { [Suite.Api.ContentTypeHeader]: Suite.Api.JsonMime },
  });
}

describe('Flashback Mode Frontend UI', () => {
  it('ComposerBar renders mode toggle at top, validates Location *, handles loading/error, and enforces NPC-only flashback guards', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement(Suite.Tag.Div);
    documentRef.body.append(container);

    const sentPayloads = [];
    let resolveStart = null;
    let rejectNextStart = false;
    const startPayloads = [];

    const composer = new ComposerBar({
      container,
      documentRef,
      onSend: (payload) => {
        sentPayloads.push(payload);
      },
      onStop: () => {},
      onSuggestReplies: async () => ({ options: [] }),
      onStartFlashback: async (payload) => {
        startPayloads.push(payload);
        if (rejectNextStart) {
          rejectNextStart = false;
          throw new Error(Suite.FlashbackStartFailed);
        }
        await new Promise((resolve) => {
          resolveStart = resolve;
        });
      },
    });

    const characters = buildSampleCharacters();
    const presentCampaign = buildSampleCampaign({ inFlashback: false });
    composer.setCampaignActive(true);
    composer.setFlashbackContext({
      campaign: presentCampaign,
      characters,
      activeEncounterNpcs: [],
    });

    const toggleBtn = container.querySelector(Suite.Selector.FlashbackToggle);
    assert.equal(toggleBtn.disabled, false);
    await toggleBtn.dispatchEvent(Suite.Event.Click);

    const panel = container.querySelector(Suite.Selector.FlashbackPanel);
    assert.equal(panel.classList.contains(Suite.Class.Hidden), false);
    const form = panel.querySelector(Suite.Tag.Form);
    assert.equal(form.children[Suite.Zero].tagName, Suite.UpperTag.Fieldset);
    assert.ok(panel.textContent.includes(Suite.Copy.ListeningLysandraTaryn));

    const locationInput = panel.querySelector(Suite.Selector.FlashbackLocation);
    assert.equal(locationInput.getAttribute(Suite.Attr.AriaRequired), Suite.Attr.True);
    assert.ok(panel.querySelector(Suite.Selector.RequiredMarker) !== null);

    const cancelBtn = panel.querySelector(Suite.Selector.FlashbackCancel);
    const submitBtn = panel.querySelector(Suite.Selector.FlashbackSubmit);
    const actionsRow = submitBtn.parentNode;
    assert.equal(actionsRow.children[Suite.Zero], cancelBtn);
    assert.equal(actionsRow.children[Suite.One], submitBtn);
    assert.equal(cancelBtn.textContent, Suite.Copy.Cancel);
    assert.equal(submitBtn.textContent, Suite.Copy.StartFlashback);

    await form.dispatchEvent(Suite.Event.Submit);
    assert.equal(startPayloads.length, Suite.Zero);
    const invalidLocationInput = panel.querySelector(Suite.Selector.FlashbackLocation);
    assert.equal(invalidLocationInput.getAttribute(Suite.Attr.AriaInvalid), Suite.Attr.True);
    assert.equal(documentRef.activeElement, invalidLocationInput);
    assert.ok(panel.querySelector(Suite.Selector.InlineAlert) !== null);

    invalidLocationInput.focus();
    invalidLocationInput.value = Suite.TypedLocationFaAnoum;
    await invalidLocationInput.dispatchEvent(Suite.Event.Input);
    composer.setFlashbackContext({
      campaign: presentCampaign,
      characters,
      activeEncounterNpcs: [],
    });
    const locationInputAfterPoll = panel.querySelector(Suite.Selector.FlashbackLocation);
    assert.equal(locationInputAfterPoll, invalidLocationInput);
    assert.equal(locationInputAfterPoll.value, Suite.TypedLocationFaAnoum);
    assert.equal(documentRef.activeElement, invalidLocationInput);

    const povSelect = panel.querySelector(Suite.Selector.FlashbackPov);
    povSelect.value = Suite.LysandraId;
    await povSelect.dispatchEvent(Suite.Event.Change);
    assert.equal(panel.querySelector(`${Suite.Selector.FlashbackCastPrefix}${Suite.LysandraId}`).checked, true);
    assert.ok(panel.textContent.includes(Suite.Copy.ListeningFrostTaryn));

    const eraInput = panel.querySelector(Suite.Selector.FlashbackEra);
    eraInput.value = Suite.EraLabel;
    await eraInput.dispatchEvent(Suite.Event.Input);
    const updatedLocationInput = panel.querySelector(Suite.Selector.FlashbackLocation);
    updatedLocationInput.value = Suite.FlashbackLocation;
    await updatedLocationInput.dispatchEvent(Suite.Event.Input);

    rejectNextStart = true;
    await panel.querySelector(Suite.Tag.Form).dispatchEvent(Suite.Event.Submit);
    assert.ok(panel.querySelector(Suite.Selector.InlineAlert).textContent.includes(Suite.FlashbackStartFailed));
    assert.equal(panel.classList.contains(Suite.Class.Hidden), false);

    const pendingSubmit = panel.querySelector(Suite.Tag.Form).dispatchEvent(Suite.Event.Submit);
    const loadingSubmitBtn = panel.querySelector(Suite.Selector.FlashbackSubmit);
    assert.equal(loadingSubmitBtn.textContent, Suite.Copy.StartingFlashback);
    assert.equal(loadingSubmitBtn.disabled, true);
    assert.equal(loadingSubmitBtn.classList.contains(Suite.Class.Loading), true);
    resolveStart();
    await pendingSubmit;
    assert.equal(panel.classList.contains(Suite.Class.Hidden), true);
    assert.equal(startPayloads[Suite.One].location, Suite.FlashbackLocation);
    assert.equal(startPayloads[Suite.One].eraLabel, Suite.EraLabel);
    assert.equal(startPayloads[Suite.One].povCharacterId, Suite.LysandraId);
    assert.equal(startPayloads[Suite.One].mode, FlashbackMode.Told);

    const npcOnlyCampaign = buildSampleCampaign({
      inFlashback: true,
      presentIds: [Suite.LysandraId],
    });
    const includeMe = container.querySelector(Suite.Selector.IncludeMe);
    includeMe.checked = true;
    composer.setFlashbackContext({
      campaign: npcOnlyCampaign,
      characters,
      activeEncounterNpcs: [],
    });

    assert.equal(container.querySelector(Suite.Selector.FlashbackToggle).disabled, true);
    assert.equal(findButton(container, Suite.Copy.Encounter).disabled, true);
    assert.equal(includeMe.disabled, true);
    assert.equal(includeMe.checked, false);
    assert.equal(container.querySelector(Suite.Selector.SuggestReplies).disabled, true);

    const cue = container.querySelector(Suite.Selector.FlashbackCue);
    assert.equal(cue.classList.contains(Suite.Class.Hidden), false);
    assert.equal(cue.textContent, Suite.Copy.NpcOnlyCue);

    const textarea = container.querySelector(Suite.Selector.ComposerText);
    const sendBtn = findButton(container, Suite.Copy.Send);
    textarea.value = Suite.BarePlayerInput;
    await textarea.dispatchEvent(Suite.Event.Input);
    assert.equal(sendBtn.disabled, true);
    await textarea.dispatchEvent(Suite.Event.Keydown, { key: Suite.Key.Enter, shiftKey: false });
    assert.equal(sentPayloads.length, Suite.Zero);

    textarea.value = Suite.MultilineBarePlayerInput;
    await textarea.dispatchEvent(Suite.Event.Input);
    assert.equal(sendBtn.disabled, true);
    await textarea.dispatchEvent(Suite.Event.Keydown, { key: Suite.Key.Enter, shiftKey: false });
    assert.equal(sentPayloads.length, Suite.Zero);

    textarea.value = Suite.LeadingBlankAtLineInput;
    await textarea.dispatchEvent(Suite.Event.Input);
    assert.equal(sendBtn.disabled, false);

    textarea.value = Suite.NarrationInput;
    await textarea.dispatchEvent(Suite.Event.Input);
    assert.equal(sendBtn.disabled, false);

    textarea.value = Suite.CharacterInput;
    await textarea.dispatchEvent(Suite.Event.Input);
    assert.equal(sendBtn.disabled, false);

    await container.querySelector(Suite.Selector.ContinueButton).dispatchEvent(Suite.Event.Click);
    assert.equal(sentPayloads.length, Suite.One);
    assert.equal(sentPayloads[Suite.Zero].continueScene, true);
    assert.equal(sentPayloads[Suite.Zero].includePlayer, false);

    const soloCampaign = buildSampleCampaign({ inFlashback: false, campaignType: Suite.CampaignTypeSolo });
    composer.setFlashbackContext({
      campaign: soloCampaign,
      characters: [characters[Suite.Zero]],
      activeEncounterNpcs: [
        { id: Suite.NpcId, handle: Suite.NpcHandle, name: Suite.NpcName, presence: Suite.NpcPresenceActive },
      ],
    });
    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    assert.equal(panel.querySelector(Suite.Selector.FlashbackPov), null);
    assert.ok(panel.textContent.includes(Suite.Copy.SoloListeningGorr));
  });

  it('SceneRibbon renders Flashback Ribbon with eraLabel, Show/Edit scene, and direct End flashback loading state', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement(Suite.Tag.Div);
    documentRef.body.append(container);

    let endCalls = Suite.Zero;
    const ribbon = new SceneRibbon({
      container,
      documentRef,
      onShowScene: () => {},
      onEditScene: () => {},
      onEndFlashback: () => {
        endCalls += Suite.One;
      },
    });

    const characters = buildSampleCharacters();
    const toldCampaign = buildSampleCampaign({ inFlashback: true, flashbackMode: FlashbackMode.Told });
    ribbon.setState({ campaign: toldCampaign, characters, encounterNpcs: [] });

    assert.equal(container.classList.contains(Suite.Class.RibbonFlashback), true);
    assert.equal(container.querySelector(Suite.Selector.RibbonFlashbackBadge).textContent, Suite.Copy.FlashbackBadge);
    assert.ok(container.textContent.includes(Suite.Copy.ToldByFrost));
    assert.ok(container.textContent.includes(Suite.EraLabel));
    assert.ok(container.textContent.includes(Suite.FlashbackLocation));
    assert.equal(container.textContent.includes(Suite.Copy.DayOneAfternoon), false);
    assert.ok(container.querySelector(Suite.Selector.RibbonShowBtn) !== null);
    assert.ok(container.querySelector(Suite.Selector.RibbonEditBtn) !== null);

    const endBtn = container.querySelector(Suite.Selector.RibbonEndBtn);
    assert.equal(endBtn.textContent, Suite.Copy.EndFlashback);
    assert.equal(endBtn.disabled, false);
    await endBtn.dispatchEvent(Suite.Event.Click);
    assert.equal(endCalls, Suite.One);

    ribbon.setState({ campaign: toldCampaign, characters, encounterNpcs: [], endingFlashback: true });
    const loadingEndBtn = container.querySelector(Suite.Selector.RibbonEndBtn);
    assert.equal(loadingEndBtn.textContent, Suite.Copy.EndingFlashback);
    assert.equal(loadingEndBtn.disabled, true);
    assert.equal(loadingEndBtn.classList.contains(Suite.Class.Loading), true);

    const privateBlankEraCampaign = buildSampleCampaign({
      inFlashback: true,
      flashbackMode: FlashbackMode.Private,
      eraLabel: Suite.Empty,
    });
    ribbon.setState({ campaign: privateBlankEraCampaign, characters, encounterNpcs: [] });
    assert.ok(container.textContent.includes(Suite.Copy.PrivateMemoryFrost));
    assert.ok(container.textContent.includes(Suite.EraFallback));
  });

  it('ChatView and SceneChangeSummary render flashback dividers, suppress cross-boundary diff pills, mark flashback cards, and hide Regenerate on exit tail', () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement(Suite.Tag.Div);
    documentRef.body.append(container);

    const characters = buildSampleCharacters();
    const presentCampaign = buildSampleCampaign({ inFlashback: false });
    const flashbackCampaign = buildSampleCampaign({ inFlashback: true });
    const presentNpcList = [
      { id: Suite.NpcId, handle: Suite.NpcHandle, name: Suite.NpcName, presence: Suite.NpcPresenceActive },
    ];

    const turns = [
      {
        id: Suite.TurnIds.One,
        seq: Suite.One,
        sceneNumber: Suite.Three,
        role: Suite.TurnRoleAssistant,
        mode: Suite.TurnModeNarrator,
        flashbackId: null,
        flashbackMode: null,
        sceneStateBefore: presentCampaign.sceneState,
        sceneStateAfter: presentCampaign.sceneState,
        encounterNpcsBefore: presentNpcList,
        beats: [
          {
            id: Suite.BeatIds.One,
            speakerType: Suite.SpeakerNarrator,
            characterId: null,
            speakerName: Suite.NarratorSpeakerName,
            text: Suite.Copy.PresentAssistantText,
          },
        ],
      },
      {
        id: Suite.TurnIds.Two,
        seq: Suite.Two,
        sceneNumber: Suite.Four,
        role: Suite.TurnRoleUser,
        mode: Suite.TurnModeNormal,
        flashbackId: Suite.FlashbackId,
        flashbackMode: FlashbackMode.Told,
        sceneStateBefore: flashbackCampaign.sceneState,
        sceneStateAfter: flashbackCampaign.sceneState,
        encounterNpcsBefore: [],
        beats: [
          {
            id: Suite.BeatIds.Two,
            speakerType: Suite.SpeakerPlayer,
            characterId: Suite.FrostId,
            speakerName: Suite.FrostName,
            text: Suite.Copy.FlashbackUserText,
          },
        ],
      },
      {
        id: Suite.TurnIds.Three,
        seq: Suite.Three,
        sceneNumber: Suite.Four,
        role: Suite.TurnRoleAssistant,
        mode: Suite.TurnModeNormal,
        flashbackId: Suite.FlashbackId,
        flashbackMode: FlashbackMode.Told,
        sceneStateBefore: flashbackCampaign.sceneState,
        sceneStateAfter: flashbackCampaign.sceneState,
        encounterNpcsBefore: [],
        beats: [
          {
            id: Suite.BeatIds.Three,
            speakerType: Suite.SpeakerNarrator,
            characterId: null,
            speakerName: Suite.NarratorSpeakerName,
            text: Suite.Copy.FlashbackAssistantText,
          },
        ],
      },
      {
        id: Suite.TurnIds.Four,
        seq: Suite.Four,
        sceneNumber: Suite.Three,
        role: Suite.TurnRoleAssistant,
        mode: Suite.TurnModeNarrator,
        flashbackId: null,
        flashbackMode: null,
        directorPlan: {
          flashbackExit: {
            flashbackId: Suite.FlashbackId,
            mode: FlashbackMode.Told,
            povCharacterId: Suite.FrostId,
            povName: Suite.FrostName,
            eraLabel: Suite.EraLabel,
            listenerIds: [Suite.LysandraId, Suite.TarynId],
            knowledgeEntryIds: [Suite.EntryIds.One, Suite.EntryIds.Two],
          },
        },
        sceneStateBefore: flashbackCampaign.sceneState,
        sceneStateAfter: presentCampaign.sceneState,
        encounterNpcsBefore: [],
        beats: [
          {
            id: Suite.BeatIds.Four,
            speakerType: Suite.SpeakerNarrator,
            characterId: null,
            speakerName: Suite.NarratorSpeakerName,
            text: Suite.Copy.BridgeText,
          },
        ],
      },
    ];

    const annotations = SceneChangeSummary.buildTimelineAnnotations(turns, {
      currentSceneState: presentCampaign.sceneState,
      liveEncounterNpcs: presentNpcList,
      charactersById: new Map(characters.map((entry) => [entry.id, entry])),
    });
    assert.equal(annotations.get(Suite.TurnIds.Two).sceneDivider, Suite.Copy.FlashbackDivider);
    assert.equal(annotations.get(Suite.TurnIds.Four).sceneDivider, Suite.Copy.BackToPresentDivider);
    assert.equal(annotations.get(Suite.TurnIds.One).changeItems.length, Suite.Zero);
    assert.equal(annotations.get(Suite.TurnIds.Three).changeItems.length, Suite.Zero);
    assert.equal(annotations.get(Suite.TurnIds.Four).changeItems.length, Suite.Zero);

    const chatView = new ChatView({
      container,
      documentRef,
      onLoadEarlier: () => {},
      onRegenerate: () => {},
      onSaveEdit: async () => {},
      onRequestDelete: () => {},
    });
    chatView.setCampaignActive(true);
    chatView.setCharacters(characters);
    chatView.setSceneContext({ sceneState: presentCampaign.sceneState, encounterNpcs: presentNpcList });
    chatView.setTurnsPage({ items: turns, total: turns.length, nextCursor: null });

    const dividers = container.querySelectorAll(Suite.Selector.SceneDivider).map((el) => el.textContent);
    assert.ok(dividers.includes(Suite.Copy.FlashbackDivider));
    assert.ok(dividers.includes(Suite.Copy.BackToPresentDivider));
    assert.equal(container.querySelectorAll(Suite.Selector.SceneChangePill).length, Suite.Zero);

    const cards = container.querySelectorAll(Suite.Selector.TurnCard);
    assert.equal(cards[Suite.Zero].classList.contains(Suite.Class.TurnCardFlashback), false);
    assert.equal(cards[Suite.One].classList.contains(Suite.Class.TurnCardFlashback), true);
    assert.equal(cards[Suite.Two].classList.contains(Suite.Class.TurnCardFlashback), true);
    assert.equal(cards[Suite.Three].classList.contains(Suite.Class.TurnCardFlashback), false);

    assert.equal(chatView.isLastTurnStandalone(), true);
    assert.equal(chatView.isLastTurnFlashbackExit(), true);

    const tailButtons = cards[Suite.Three].querySelectorAll(Suite.Tag.Button).map((btn) => btn.textContent);
    assert.equal(tailButtons.includes(Suite.Copy.Regenerate), false);
    assert.equal(tailButtons.includes(Suite.Copy.Delete), true);
  });

  it('InspectorDrawer renders Flashback Now HUD, suspended summary, disables/omits clock on Edit scene, and pauses encounter-odds and hooks', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const drawerEl = documentRef.createElement(Suite.Tag.Aside);
    const backdropEl = documentRef.createElement(Suite.Tag.Div);
    documentRef.body.append(backdropEl, drawerEl);

    const savedPatches = [];
    const drawer = new InspectorDrawer({
      drawerElement: drawerEl,
      backdropElement: backdropEl,
      documentRef,
      callbacks: {
        onShowScene: () => {},
        onSaveScene: async (scenePatch) => {
          savedPatches.push(scenePatch);
        },
        onSetPinnedStyle: async () => {},
        onSetPresence: async () => {},
        onAddCharacter: () => {},
        onOpenCharacter: async () => {},
        onToggleArchiveCharacter: async () => {},
        onDeleteCharacter: () => {},
        onReloadCast: async () => {},
        onLoadMoreCast: async () => {},
        onSelectMemorySection: async () => {},
        onLoadMoreMemory: async () => {},
        onUpdateMemory: async () => {},
        onResolveFinding: async () => {},
        onLoadMoreFindings: async () => {},
        onLoadMoreRulings: async () => {},
        onSaveSettings: async () => {},
        onClearApiKey: async () => {},
        onRefreshModels: async () => {},
        onSaveEncounterConfig: async () => {},
        onDeriveEncounterConfig: async () => ({}),
        onCreateHook: async () => null,
        onUpdateHook: async () => null,
        onRequestDeleteHook: () => {},
      },
    });

    const characters = buildSampleCharacters();
    const flashbackCampaign = buildSampleCampaign({ inFlashback: true });
    drawer.setCampaign(flashbackCampaign, { resetDraft: true, skipEncounterLoad: true });
    drawer.setSceneCast(characters);
    drawer.setHooks([{ id: Suite.HookId, code: Suite.HookCode, text: Suite.HookText, status: Suite.HookStatusActive }]);
    drawer.setTab(Suite.Tab.Scene);

    assert.equal(drawerEl.querySelector(Suite.Selector.RibbonFlashbackBadge).textContent, Suite.Copy.FlashbackBadge);
    assert.ok(drawerEl.textContent.includes(Suite.EraLabel));
    assert.ok(drawerEl.querySelector(Suite.Selector.NowShowSceneBtn) !== null);

    const suspendedSummary = drawerEl.querySelector(Suite.Selector.SuspendedSummary);
    assert.ok(suspendedSummary !== null);
    assert.ok(suspendedSummary.textContent.includes(Suite.PresentLocation));
    assert.ok(suspendedSummary.textContent.includes(Suite.Copy.DayOneAfternoon));
    assert.ok(suspendedSummary.textContent.includes(Suite.LysandraName));
    assert.ok(suspendedSummary.textContent.includes(Suite.NpcName));
    assert.equal(drawerEl.querySelector(Suite.Selector.NowManageHooksBtn).disabled, true);
    assert.ok(drawerEl.textContent.includes(Suite.Copy.PausedHooksPhrase));

    await drawerEl.querySelector(Suite.Selector.NowEditSceneBtn).dispatchEvent(Suite.Event.Click);
    assert.equal(drawerEl.querySelector(Suite.Selector.SceneDayInput).disabled, true);
    assert.equal(drawerEl.querySelector(Suite.Selector.SceneTimeInput).disabled, true);
    assert.equal(drawerEl.querySelector(Suite.Selector.SceneDayOfWeekInput).disabled, true);

    const locationInput = drawerEl.querySelector(Suite.Selector.SceneLocationInput);
    locationInput.value = Suite.EditedFlashbackLocation;
    await locationInput.dispatchEvent(Suite.Event.Input);
    await drawerEl.querySelector(Suite.Tag.Form).dispatchEvent(Suite.Event.Submit);

    assert.equal(savedPatches.length, Suite.One);
    assert.equal(savedPatches[Suite.Zero].location, Suite.EditedFlashbackLocation);
    assert.equal(Object.hasOwn(savedPatches[Suite.Zero], Suite.KeyDay), false);
    assert.equal(Object.hasOwn(savedPatches[Suite.Zero], Suite.KeyTimeLabel), false);
    assert.equal(Object.hasOwn(savedPatches[Suite.Zero], Suite.KeyDayOfWeek), false);

    drawer.setTab(Suite.Tab.Encounters);
    assert.equal(drawerEl.querySelector(Suite.Selector.EncountersPublicOdds).disabled, true);
    assert.equal(drawerEl.querySelector(Suite.Selector.EncountersConfigSave).disabled, true);

    drawer.setTab(Suite.Tab.Hooks);
    assert.equal(drawerEl.querySelector(Suite.Selector.HookAddToggle).disabled, true);
    assert.equal(drawerEl.querySelector(`${Suite.Selector.HookEditPrefix}${Suite.HookId}`).disabled, true);
    assert.equal(drawerEl.querySelector(`${Suite.Selector.HookDeletePrefix}${Suite.HookId}`).disabled, true);

    const soloPresentCampaign = buildSampleCampaign({ inFlashback: false, campaignType: Suite.CampaignTypeSolo });
    drawer.setCampaign(soloPresentCampaign, { resetDraft: true, skipEncounterLoad: true });
    drawer.setTab(Suite.Tab.Encounters);
    await drawerEl.querySelector(Suite.Selector.EncountersDeriveToggle).dispatchEvent(Suite.Event.Click);
    assert.ok(drawerEl.querySelector(Suite.Selector.EncountersDeriveForm) !== null);
    const soloFlashbackCampaign = buildSampleCampaign({ inFlashback: true, campaignType: Suite.CampaignTypeSolo });
    drawer.setCampaign(soloFlashbackCampaign, { resetDraft: true, skipEncounterLoad: true });
    assert.equal(drawerEl.querySelector(Suite.Selector.EncountersDeriveForm), null);
    assert.equal(drawerEl.querySelector(Suite.Selector.EncountersDeriveToggle).disabled, true);
  });

  it('WorldsApp wires startFlashback -> endFlashback refreshes and dedicated flashbackExit delete rewind modal', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const rootElement = createRootShell();

    const characters = buildSampleCharacters();
    let currentCampaign = buildSampleCampaign({ inFlashback: false });
    const flashbackCampaign = buildSampleCampaign({ inFlashback: true });
    const presentNpcList = [
      { id: Suite.NpcId, handle: Suite.NpcHandle, name: Suite.NpcName, presence: Suite.NpcPresenceActive },
    ];
    const exitTurn = {
      id: Suite.TurnIds.Exit,
      seq: Suite.Three,
      sceneNumber: Suite.Three,
      role: Suite.TurnRoleAssistant,
      mode: Suite.TurnModeNarrator,
      flashbackId: null,
      flashbackMode: null,
      directorPlan: {
        flashbackExit: {
          flashbackId: Suite.FlashbackId,
          mode: FlashbackMode.Told,
          povCharacterId: Suite.FrostId,
          povName: Suite.FrostName,
          eraLabel: Suite.EraLabel,
          listenerIds: [Suite.LysandraId, Suite.TarynId],
          knowledgeEntryIds: [Suite.EntryIds.Knowledge],
        },
      },
      sceneStateBefore: flashbackCampaign.sceneState,
      sceneStateAfter: currentCampaign.sceneState,
      encounterNpcsBefore: [],
      beats: [
        {
          id: Suite.BeatIds.Exit,
          speakerType: Suite.SpeakerNarrator,
          characterId: null,
          speakerName: Suite.NarratorSpeakerName,
          text: Suite.Copy.BridgeText,
        },
      ],
    };

    const requests = [];
    let releaseEndFlashback = null;

    const api = new WorldsApi({
      documentRef,
      csrfToken: Suite.CsrfToken,
      fetchImpl: async (url, init = {}) => {
        const method = init.method ?? Suite.Api.MethodGet;
        const parsedBody = typeof init.body === 'string' ? JSON.parse(init.body) : null;
        requests.push({ method, url, body: parsedBody });
        const key = `${method} ${url}`;

        if (key === Suite.Api.GetHealth) {
          return jsonResponse({
            status: Suite.Api.StatusOkText,
            sync: { mode: Suite.Api.SyncLocalOnly, status: Suite.Api.SyncLocalOnly },
            dailySpend: { totalUsd: Suite.Zero, unpricedCount: Suite.Zero, callCount: Suite.Zero },
          });
        }
        if (key === Suite.Api.GetSettings) {
          return jsonResponse({
            models: {},
            sceneStyles: SceneStyle.Defaults,
            publicOdds: Suite.DefaultPublicOdds,
            privateOdds: Suite.DefaultPrivateOdds,
            scribeInterval: Suite.One,
            pedantEnabled: true,
            dailyWarnUsd: null,
            apiKey: { configured: true, source: Suite.SettingsKeySourceFile },
          });
        }
        if (key === Suite.Api.GetModels) {
          return jsonResponse({ defaults: {}, openrouter: [], fetchedAt: null, stale: false, warning: null });
        }
        if (key === Suite.Api.GetProtocolDefaults || url.endsWith(Suite.Api.ProtocolPath)) {
          return jsonResponse({
            groups: RuleGroups.group(new RuleDefaults().list()),
            sceneStyles: SceneStyle.Defaults,
            timeRollOdds: new RuleDefaults().timeRollOdds(),
          });
        }
        if (key.startsWith(Suite.Api.ListCampaignsPrefix)) {
          return jsonResponse({ items: [currentCampaign], total: Suite.One, nextCursor: null });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.TurnsListPath)) {
          return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null, openingSceneImages: [] });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.CharactersListPath)) {
          return jsonResponse({ items: characters, total: characters.length, nextCursor: null });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.EncounterNpcsPath)) {
          const items = currentCampaign.sceneState.flashback === null ? presentNpcList : [];
          return jsonResponse({ items, total: items.length, nextCursor: null });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.HooksPath)) {
          return jsonResponse({ items: [] });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.GlossaryPath)) {
          return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.FindingsPath)) {
          return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.MemoryPath)) {
          return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null, dirty: false });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.ItemsPath)) {
          return jsonResponse({ items: [], total: Suite.Zero, page: Suite.One, pageSize: Suite.One });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.RelationshipsPath)) {
          return jsonResponse({
            relationships: [],
            relationshipsTotal: Suite.Zero,
            pacts: [],
            pactsTotal: Suite.Zero,
            page: Suite.One,
            pactPage: Suite.One,
            pageSize: Suite.One,
          });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.BrainPath)) {
          return jsonResponse({
            covered: Suite.Zero,
            pending: Suite.Zero,
            needsReview: Suite.Zero,
            running: false,
            modelConfigured: true,
            lastRound: null,
          });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.BookkeepingPath)) {
          return jsonResponse({ pending: false, lastCompletedSeq: Suite.Zero, lastError: null });
        }
        if (method === Suite.Api.MethodPost && url === Suite.Api.FlashbackStartPath) {
          currentCampaign = flashbackCampaign;
          return jsonResponse({ campaign: currentCampaign, encounterNpcs: [] });
        }
        if (method === Suite.Api.MethodPost && url === Suite.Api.FlashbackEndPath) {
          await new Promise((resolve) => {
            releaseEndFlashback = resolve;
          });
          currentCampaign = buildSampleCampaign({ inFlashback: false });
          return jsonResponse({
            campaign: currentCampaign,
            encounterNpcs: presentNpcList,
            exitTurn,
            knowledgeEntryIds: [Suite.EntryIds.Knowledge],
            widenedFactCount: Suite.One,
          });
        }
        if (method === Suite.Api.MethodDelete && url === Suite.Api.DeleteLastTurnPath) {
          currentCampaign = flashbackCampaign;
          return jsonResponse({
            deletedUserTurnId: null,
            deletedAssistantTurnId: exitTurn.id,
            restoredSceneState: flashbackCampaign.sceneState,
            restoredEncounterNpcs: [],
            restoredHooks: [],
          });
        }
        throw new Error(`Unexpected request: ${key}`);
      },
    });

    const app = new WorldsApp({
      api,
      rootElement,
      documentRef,
      brainRefreshDebounceMs: Suite.ZeroDebounceMs,
      healthPollIntervalMs: Suite.FastPollMs,
    });
    await app.init();
    assert.equal(rootElement.querySelector(Suite.RootSelector.GlobalStatusBanner).textContent, Suite.Empty);

    const composerEl = rootElement.querySelector(Suite.RootSelector.ComposerBar);
    const ribbonEl = rootElement.querySelector(Suite.RootSelector.SceneRibbon);
    const chatEl = rootElement.querySelector(Suite.RootSelector.ChatView);
    const modalRoot = rootElement.querySelector(Suite.RootSelector.ModalRoot);

    await composerEl.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    const locationInput = composerEl.querySelector(Suite.Selector.FlashbackLocation);
    locationInput.value = Suite.FlashbackLocation;
    await locationInput.dispatchEvent(Suite.Event.Input);
    await composerEl.querySelector(Suite.Selector.FlashbackPanel).querySelector(Suite.Tag.Form).dispatchEvent(Suite.Event.Submit);

    assert.equal(ribbonEl.classList.contains(Suite.Class.RibbonFlashback), true);
    assert.equal(findButton(composerEl, Suite.Copy.Encounter).disabled, true);

    const requestCountBeforeEnd = requests.length;
    const endPromise = ribbonEl.querySelector(Suite.Selector.RibbonEndBtn).dispatchEvent(Suite.Event.Click);
    assert.equal(modalRoot.querySelector(Suite.Selector.ConfirmModalCard), null);
    assert.equal(ribbonEl.querySelector(Suite.Selector.RibbonEndBtn).textContent, Suite.Copy.EndingFlashback);
    assert.equal(findButton(composerEl, Suite.Copy.Send).disabled, true);
    assert.equal(composerEl.querySelector(Suite.Selector.ContinueButton).disabled, true);
    await composerEl.querySelector(Suite.Selector.ContinueButton).dispatchEvent(Suite.Event.Click);
    assert.equal(
      requests.slice(requestCountBeforeEnd).some(
        (entry) => entry.method === Suite.Api.MethodPost && entry.url === Suite.Api.TurnsListPath,
      ),
      false,
    );

    releaseEndFlashback();
    await endPromise;
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));

    assert.equal(ribbonEl.classList.contains(Suite.Class.RibbonFlashback), false);
    assert.ok(chatEl.textContent.includes(Suite.Copy.BridgeText));

    const postEndUrls = requests.slice(requestCountBeforeEnd).map((entry) => entry.url);
    assert.ok(postEndUrls.some((url) => url.startsWith(Suite.Api.CharactersListPath)));
    assert.ok(postEndUrls.some((url) => url.startsWith(Suite.Api.MemoryPath)));
    assert.ok(postEndUrls.some((url) => url.startsWith(Suite.Api.EncounterNpcsPath)));

    const requestCountBeforeDelete = requests.length;
    await findButton(chatEl, Suite.Copy.Delete).dispatchEvent(Suite.Event.Click);
    const modalCard = modalRoot.querySelector(Suite.Selector.ConfirmModalCard);
    assert.ok(modalCard !== null);
    assert.ok(modalCard.textContent.includes(Suite.Copy.DeleteExitMessage));

    await findButton(modalCard, Suite.Copy.DeleteSummary).dispatchEvent(Suite.Event.Click);
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));

    assert.equal(ribbonEl.classList.contains(Suite.Class.RibbonFlashback), true);
    const postDeleteUrls = requests.slice(requestCountBeforeDelete).map((entry) => entry.url);
    assert.ok(postDeleteUrls.some((url) => url === Suite.Api.DeleteLastTurnPath));
    assert.ok(postDeleteUrls.some((url) => url.startsWith(Suite.Api.CharactersListPath)));
    assert.ok(postDeleteUrls.some((url) => url.startsWith(Suite.Api.MemoryPath)));
    assert.ok(postDeleteUrls.some((url) => url.startsWith(Suite.Api.EncounterNpcsPath)));

    app.destroy();
  });

  it('WorldsApp scopes endFlashback busy state and rejection alerts to the originating campaign across campaign switches', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const rootElement = createRootShell();

    const characters = buildSampleCharacters();
    const campaignA = buildSampleCampaign({
      id: Suite.CampaignId,
      title: Suite.CampaignTitle,
      inFlashback: true,
    });
    const campaignB = buildSampleCampaign({
      id: Suite.CampaignTwoId,
      title: Suite.CampaignTwoTitle,
      inFlashback: true,
    });

    let rejectEndCampaignA = null;
    const api = new WorldsApi({
      documentRef,
      csrfToken: Suite.CsrfToken,
      fetchImpl: async (url, init = {}) => {
        const method = init.method ?? Suite.Api.MethodGet;
        const key = `${method} ${url}`;
        if (key === Suite.Api.GetHealth) {
          return jsonResponse({
            status: Suite.Api.StatusOkText,
            sync: { mode: Suite.Api.SyncLocalOnly, status: Suite.Api.SyncLocalOnly },
            dailySpend: { totalUsd: Suite.Zero, unpricedCount: Suite.Zero, callCount: Suite.Zero },
          });
        }
        if (key === Suite.Api.GetSettings) {
          return jsonResponse({
            models: {},
            sceneStyles: SceneStyle.Defaults,
            publicOdds: Suite.DefaultPublicOdds,
            privateOdds: Suite.DefaultPrivateOdds,
            scribeInterval: Suite.One,
            pedantEnabled: true,
            dailyWarnUsd: null,
            apiKey: { configured: true, source: Suite.SettingsKeySourceFile },
          });
        }
        if (key === Suite.Api.GetModels) {
          return jsonResponse({ defaults: {}, openrouter: [], fetchedAt: null, stale: false, warning: null });
        }
        if (key === Suite.Api.GetProtocolDefaults || url.endsWith(Suite.Api.ProtocolSuffix)) {
          return jsonResponse({
            groups: RuleGroups.group(new RuleDefaults().list()),
            sceneStyles: SceneStyle.Defaults,
            timeRollOdds: new RuleDefaults().timeRollOdds(),
          });
        }
        if (key.startsWith(Suite.Api.ListCampaignsPrefix)) {
          return jsonResponse({ items: [campaignA, campaignB], total: Suite.Two, nextCursor: null });
        }
        if (method === Suite.Api.MethodPost && url === Suite.Api.FlashbackEndPath) {
          return await new Promise((resolvePending, reject) => {
            void resolvePending;
            rejectEndCampaignA = reject;
          });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.CampaignPrefix)) {
          const pathOnly = url.split(Suite.Api.QuerySeparator)[Suite.Zero];
          if (pathOnly.endsWith(Suite.Api.TurnsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null, openingSceneImages: [] });
          }
          if (pathOnly.endsWith(Suite.Api.CharactersSuffix)) {
            return jsonResponse({ items: characters, total: characters.length, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.EncounterNpcsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.HooksSuffix)) {
            return jsonResponse({ items: [] });
          }
          if (pathOnly.endsWith(Suite.Api.GlossarySuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.FindingsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.MemorySuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null, dirty: false });
          }
          if (pathOnly.endsWith(Suite.Api.ItemsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, page: Suite.One, pageSize: Suite.One });
          }
          if (pathOnly.endsWith(Suite.Api.RelationshipsSuffix)) {
            return jsonResponse({
              relationships: [],
              relationshipsTotal: Suite.Zero,
              pacts: [],
              pactsTotal: Suite.Zero,
              page: Suite.One,
              pactPage: Suite.One,
              pageSize: Suite.One,
            });
          }
          if (pathOnly.endsWith(Suite.Api.BrainSuffix)) {
            return jsonResponse({
              covered: Suite.Zero,
              pending: Suite.Zero,
              needsReview: Suite.Zero,
              running: false,
              modelConfigured: true,
              lastRound: null,
            });
          }
          if (pathOnly.endsWith(Suite.Api.BookkeepingSuffix)) {
            return jsonResponse({ pending: false, lastCompletedSeq: Suite.Zero, lastError: null });
          }
        }
        return new Response(JSON.stringify({ error: Suite.FlashbackEndFailed }), {
          status: Suite.StatusServerError,
          headers: { [Suite.Api.ContentTypeHeader]: Suite.Api.JsonMime },
        });
      },
    });

    const app = new WorldsApp({
      api,
      rootElement,
      documentRef,
      brainRefreshDebounceMs: Suite.ZeroDebounceMs,
      healthPollIntervalMs: Suite.FastPollMs,
    });
    await app.init();

    const composerEl = rootElement.querySelector(Suite.RootSelector.ComposerBar);
    const ribbonEl = rootElement.querySelector(Suite.RootSelector.SceneRibbon);

    const endCampaignAPromise = ribbonEl.querySelector(Suite.Selector.RibbonEndBtn).dispatchEvent(Suite.Event.Click);
    assert.equal(ribbonEl.querySelector(Suite.Selector.RibbonEndBtn).textContent, Suite.Copy.EndingFlashback);
    assert.equal(findButton(composerEl, Suite.Copy.Send).disabled, true);

    await app.selectCampaign(Suite.CampaignTwoId);
    const campaignBEndBtn = ribbonEl.querySelector(Suite.Selector.RibbonEndBtn);
    assert.equal(campaignBEndBtn.textContent, Suite.Copy.EndFlashback);
    assert.equal(campaignBEndBtn.disabled, false);
    assert.equal(findButton(composerEl, Suite.Copy.Send).disabled, false);

    rejectEndCampaignA(new Error(Suite.FlashbackEndFailed));
    await endCampaignAPromise;
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));

    const composerAlert = composerEl.querySelector(Suite.Selector.InlineAlert);
    assert.equal(composerAlert.classList.contains(Suite.Class.Hidden), true);
    assert.equal(composerAlert.textContent, Suite.Empty);
    assert.equal(ribbonEl.querySelector(Suite.Selector.RibbonEndBtn).disabled, false);
    assert.equal(findButton(composerEl, Suite.Copy.Send).disabled, false);

    app.destroy();
  });

  it('ComposerBar auto-starts open flashback on Start & Send and Enter, validates Location *, preserves draft on error, and blocks dispatchEvent bypasses while submitting', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement(Suite.Tag.Div);
    documentRef.body.append(container);

    const sentPayloads = [];
    const startPayloads = [];
    const previewCalls = [];
    const replyCalls = [];
    const eventCalls = [];
    let startBehavior = null;

    const composer = new ComposerBar({
      container,
      documentRef,
      onSend: (payload) => {
        sentPayloads.push(payload);
      },
      onStop: () => {},
      onPreview: async (text, opts) => {
        previewCalls.push({ text, opts });
        return {
          mode: Suite.TurnModeNormal,
          beats: [{ kind: ComposerBar.BeatKind.WalkOn, speakerName: Suite.Copy.PreviewSpeakerYeralina, text: Suite.Copy.PreviewBeatText }],
        };
      },
      onSuggestReplies: async (opts) => {
        replyCalls.push(opts);
        return { options: [{ label: Suite.Copy.ReplyLabelOne, text: Suite.Copy.ReplyTextOne }] };
      },
      onSuggestEvent: async (excludeIds) => {
        eventCalls.push(excludeIds);
        return {
          threadId: Suite.Copy.EventThreadId,
          threadTitle: Suite.Copy.EventThreadTitle,
          text: Suite.Copy.EventSuggestionText,
        };
      },
      onStartFlashback: async (payload) => {
        startPayloads.push(payload);
        if (startBehavior !== null) {
          return await startBehavior(payload);
        }
        return true;
      },
    });

    const characters = buildSampleCharacters();
    const presentCampaign = buildSampleCampaign({ inFlashback: false });
    composer.setCampaignActive(true);
    composer.setFlashbackContext({ campaign: presentCampaign, characters, activeEncounterNpcs: [] });

    await container.querySelector(Suite.Selector.SuggestEvent).dispatchEvent(Suite.Event.Click);
    assert.equal(eventCalls.length, Suite.One);
    assert.equal(container.querySelector(Suite.Selector.EventSuggestion).classList.contains(Suite.Class.Hidden), false);

    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    assert.equal(container.querySelector(Suite.Selector.EventSuggestion).classList.contains(Suite.Class.Hidden), true);
    assert.equal(container.querySelector(Suite.Selector.SuggestEvent).disabled, true);
    assert.equal(findButton(container, Suite.Copy.Encounter).disabled, true);
    const startAndSendBtn = findButton(container, Suite.Copy.StartAndSend);
    assert.equal(startAndSendBtn.disabled, false);

    await container.querySelector(Suite.Selector.SuggestEvent).dispatchEvent(Suite.Event.Click);
    assert.equal(eventCalls.length, Suite.One);

    await startAndSendBtn.dispatchEvent(Suite.Event.Click);
    const topAlert = container.querySelector(Suite.Selector.InlineAlert);
    assert.ok(topAlert.textContent.includes(Suite.Copy.EmptyFlashbackWarning));
    assert.equal(startPayloads.length, Suite.Zero);
    assert.equal(sentPayloads.length, Suite.Zero);

    const textarea = container.querySelector(Suite.Selector.ComposerText);
    const oocInput = container.querySelector(Suite.Selector.OocInput);
    textarea.value = Suite.Copy.GalleryMultiBeatText;
    await textarea.dispatchEvent(Suite.Event.Input);
    oocInput.value = Suite.Copy.GalleryOocNudge;
    composer.setAlert(Suite.Copy.StaleAlertMessage);

    await startAndSendBtn.dispatchEvent(Suite.Event.Click);
    assert.equal(startPayloads.length, Suite.Zero);
    assert.equal(sentPayloads.length, Suite.Zero);
    assert.equal(topAlert.classList.contains(Suite.Class.Hidden), true);
    const panel = container.querySelector(Suite.Selector.FlashbackPanel);
    const invalidLoc = panel.querySelector(Suite.Selector.FlashbackLocation);
    assert.equal(invalidLoc.getAttribute(Suite.Attr.AriaInvalid), Suite.Attr.True);
    assert.equal(documentRef.activeElement, invalidLoc);
    assert.equal(textarea.value, Suite.Copy.GalleryMultiBeatText);
    assert.equal(oocInput.value, Suite.Copy.GalleryOocNudge);

    const eraInput = panel.querySelector(Suite.Selector.FlashbackEra);
    eraInput.value = Suite.Copy.GalleryEra;
    await eraInput.dispatchEvent(Suite.Event.Input);
    invalidLoc.value = Suite.Copy.GalleryLocation;
    await invalidLoc.dispatchEvent(Suite.Event.Input);

    startBehavior = async () => {
      throw new Error(Suite.FlashbackStartFailed);
    };
    await startAndSendBtn.dispatchEvent(Suite.Event.Click);
    assert.equal(startPayloads.length, Suite.One);
    assert.equal(sentPayloads.length, Suite.Zero);
    assert.equal(panel.classList.contains(Suite.Class.Hidden), false);
    assert.ok(panel.textContent.includes(Suite.FlashbackStartFailed));
    assert.equal(textarea.value, Suite.Copy.GalleryMultiBeatText);
    assert.equal(oocInput.value, Suite.Copy.GalleryOocNudge);

    await container.querySelector(Suite.Selector.SuggestReplies).dispatchEvent(Suite.Event.Click);
    assert.equal(replyCalls.length, Suite.One);
    assert.equal(container.querySelector(Suite.Selector.ReplyOptions).classList.contains(Suite.Class.Hidden), false);

    let releaseStart = null;
    startBehavior = async () => {
      await new Promise((resolve) => {
        releaseStart = resolve;
      });
      return true;
    };
    const sendPromise = startAndSendBtn.dispatchEvent(Suite.Event.Click);
    assert.equal(startAndSendBtn.disabled, true);
    assert.equal(startAndSendBtn.textContent, Suite.Copy.StartingFlashback);
    assert.equal(startAndSendBtn.classList.contains(Suite.Class.Loading), true);

    await container.querySelector(Suite.Selector.PreviewToggle).dispatchEvent(Suite.Event.Click);
    await container.querySelector(Suite.Selector.ContinueButton).dispatchEvent(Suite.Event.Click);
    await container.querySelector(Suite.Selector.SuggestReplies).dispatchEvent(Suite.Event.Click);
    await container.querySelector(Suite.Selector.SuggestEvent).dispatchEvent(Suite.Event.Click);
    await findButton(container, Suite.Copy.Encounter).dispatchEvent(Suite.Event.Click);
    await textarea.dispatchEvent(Suite.Event.Keydown, { key: Suite.Key.Enter, shiftKey: false });
    assert.equal(previewCalls.length, Suite.Zero);
    assert.equal(replyCalls.length, Suite.One);
    assert.equal(eventCalls.length, Suite.One);
    assert.equal(sentPayloads.length, Suite.Zero);

    releaseStart();
    await sendPromise;
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));
    assert.equal(panel.classList.contains(Suite.Class.Hidden), true);
    assert.equal(sentPayloads.length, Suite.One);
    assert.equal(sentPayloads[Suite.Zero].text, Suite.Copy.GalleryMultiBeatText);
    assert.equal(sentPayloads[Suite.Zero].mode, Suite.TurnModeNormal);
    assert.equal(sentPayloads[Suite.Zero].oocNudge, Suite.Copy.GalleryOocNudge);

    startBehavior = async () => true;
    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    const locForEnter = panel.querySelector(Suite.Selector.FlashbackLocation);
    locForEnter.value = Suite.Copy.GalleryLocation;
    await locForEnter.dispatchEvent(Suite.Event.Input);
    textarea.value = Suite.Copy.GalleryMultiBeatText;
    await textarea.dispatchEvent(Suite.Event.Input);
    await textarea.dispatchEvent(Suite.Event.Keydown, { key: Suite.Key.Enter, shiftKey: false });
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));
    assert.equal(startPayloads.length, Suite.Three);
    assert.equal(sentPayloads.length, Suite.Two);
    assert.equal(sentPayloads[Suite.One].oocNudge, Suite.Copy.GalleryOocNudge);
  });

  it('ComposerBar syncs draft NPC-only cue, Go on... auto-start, Solo parity, and setStreaming(true) cleanup', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement(Suite.Tag.Div);
    documentRef.body.append(container);

    const sentPayloads = [];
    const startPayloads = [];

    const composer = new ComposerBar({
      container,
      documentRef,
      onSend: (payload) => {
        sentPayloads.push(payload);
      },
      onStop: () => {},
      onPreview: async () => ({
        mode: Suite.TurnModeNormal,
        beats: [{ kind: ComposerBar.BeatKind.Narration, speakerName: Suite.NarratorSpeakerName, text: Suite.NarrationInput }],
      }),
      onSuggestReplies: async () => ({ options: [{ label: Suite.Copy.ReplyLabelOne, text: Suite.Copy.ReplyTextOne }] }),
      onStartFlashback: async (payload) => {
        startPayloads.push(payload);
        return true;
      },
    });

    const characters = buildSampleCharacters();
    const ensembleCampaign = buildSampleCampaign({ inFlashback: false });
    composer.setCampaignActive(true);
    composer.setFlashbackContext({ campaign: ensembleCampaign, characters, activeEncounterNpcs: [] });

    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    const panel = container.querySelector(Suite.Selector.FlashbackPanel);
    const cueEl = container.querySelector(Suite.Selector.FlashbackCue);
    const includeMe = container.querySelector(Suite.Selector.IncludeMe);
    const suggestRepliesBtn = container.querySelector(Suite.Selector.SuggestReplies);
    const textarea = container.querySelector(Suite.Selector.ComposerText);

    includeMe.checked = true;
    const lysandraCheck = panel.querySelector(`${Suite.Selector.FlashbackCastPrefix}${Suite.LysandraId}`);
    lysandraCheck.checked = true;
    await lysandraCheck.dispatchEvent(Suite.Event.Change);
    const frostCheck = panel.querySelector(`${Suite.Selector.FlashbackCastPrefix}${Suite.FrostId}`);
    frostCheck.checked = false;
    await frostCheck.dispatchEvent(Suite.Event.Change);

    assert.equal(cueEl.classList.contains(Suite.Class.Hidden), false);
    assert.equal(cueEl.textContent, Suite.Copy.DraftNpcOnlyCue);
    assert.equal(includeMe.checked, false);
    assert.equal(includeMe.disabled, true);
    assert.equal(suggestRepliesBtn.disabled, true);

    textarea.value = Suite.BarePlayerInput;
    await textarea.dispatchEvent(Suite.Event.Input);
    assert.equal(findButton(container, Suite.Copy.StartAndSend).disabled, true);

    frostCheck.checked = true;
    await frostCheck.dispatchEvent(Suite.Event.Change);
    assert.equal(cueEl.classList.contains(Suite.Class.Hidden), true);
    assert.equal(includeMe.disabled, false);
    assert.equal(suggestRepliesBtn.disabled, false);
    assert.equal(findButton(container, Suite.Copy.StartAndSend).disabled, false);

    frostCheck.checked = false;
    await frostCheck.dispatchEvent(Suite.Event.Change);
    assert.equal(cueEl.classList.contains(Suite.Class.Hidden), false);

    await panel.querySelector(Suite.Selector.FlashbackCancel).dispatchEvent(Suite.Event.Click);
    assert.equal(cueEl.classList.contains(Suite.Class.Hidden), true);

    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    const oocInput = container.querySelector(Suite.Selector.OocInput);
    oocInput.value = Suite.Copy.GalleryOocNudge;
    composer.setAlert(Suite.Copy.StaleAlertMessage);

    await container.querySelector(Suite.Selector.ContinueButton).dispatchEvent(Suite.Event.Click);
    assert.equal(startPayloads.length, Suite.Zero);
    assert.equal(sentPayloads.length, Suite.Zero);
    assert.equal(container.querySelector(Suite.Selector.InlineAlert).classList.contains(Suite.Class.Hidden), true);
    assert.equal(documentRef.activeElement, panel.querySelector(Suite.Selector.FlashbackLocation));

    const lysandraCheck2 = panel.querySelector(`${Suite.Selector.FlashbackCastPrefix}${Suite.LysandraId}`);
    lysandraCheck2.checked = true;
    await lysandraCheck2.dispatchEvent(Suite.Event.Change);
    const frostCheck2 = panel.querySelector(`${Suite.Selector.FlashbackCastPrefix}${Suite.FrostId}`);
    frostCheck2.checked = false;
    await frostCheck2.dispatchEvent(Suite.Event.Change);

    const locInput2 = panel.querySelector(Suite.Selector.FlashbackLocation);
    locInput2.value = Suite.FlashbackLocation;
    await locInput2.dispatchEvent(Suite.Event.Input);
    await container.querySelector(Suite.Selector.ContinueButton).dispatchEvent(Suite.Event.Click);
    assert.equal(startPayloads.length, Suite.One);
    assert.equal(sentPayloads.length, Suite.One);
    assert.equal(sentPayloads[Suite.Zero].continueScene, true);
    assert.equal(sentPayloads[Suite.Zero].includePlayer, false);
    assert.equal(sentPayloads[Suite.Zero].oocNudge, Suite.Copy.GalleryOocNudge);

    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    textarea.value = Suite.NarrationInput;
    await textarea.dispatchEvent(Suite.Event.Input);
    await container.querySelector(Suite.Selector.PreviewToggle).dispatchEvent(Suite.Event.Click);
    assert.ok(composer.getPreviewForText(Suite.NarrationInput) !== null);
    const lysandraCheck3 = panel.querySelector(`${Suite.Selector.FlashbackCastPrefix}${Suite.LysandraId}`);
    lysandraCheck3.checked = true;
    await lysandraCheck3.dispatchEvent(Suite.Event.Change);
    const frostCheck3 = panel.querySelector(`${Suite.Selector.FlashbackCastPrefix}${Suite.FrostId}`);
    frostCheck3.checked = false;
    await frostCheck3.dispatchEvent(Suite.Event.Change);
    assert.equal(cueEl.classList.contains(Suite.Class.Hidden), false);
    composer.setStreaming(true);
    assert.equal(cueEl.classList.contains(Suite.Class.Hidden), true);
    assert.equal(composer.getPreviewForText(Suite.NarrationInput), null);
    composer.setStreaming(false);

    const activeNpcOnlyCampaign = buildSampleCampaign({ inFlashback: true, presentIds: [Suite.LysandraId] });
    composer.setFlashbackContext({ campaign: activeNpcOnlyCampaign, characters, activeEncounterNpcs: [] });
    assert.equal(cueEl.classList.contains(Suite.Class.Hidden), false);
    assert.equal(cueEl.textContent, Suite.Copy.NpcOnlyCue);

    const soloCampaign = buildSampleCampaign({ inFlashback: false, campaignType: Suite.CampaignTypeSolo });
    composer.setFlashbackContext({ campaign: soloCampaign, characters, activeEncounterNpcs: [] });
    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    assert.equal(includeMe.disabled, false);
    assert.equal(suggestRepliesBtn.disabled, false);
    includeMe.checked = true;
    const soloLoc = panel.querySelector(Suite.Selector.FlashbackLocation);
    soloLoc.value = Suite.FlashbackLocation;
    await soloLoc.dispatchEvent(Suite.Event.Input);
    await container.querySelector(Suite.Selector.ContinueButton).dispatchEvent(Suite.Event.Click);
    assert.equal(sentPayloads.length, Suite.Two);
    assert.equal(sentPayloads[Suite.One].continueScene, true);
    assert.equal(sentPayloads[Suite.One].includePlayer, true);
  });

  it('ComposerBar forwards flashbackDraft on Preview and Suggest my reply, clears on transitions, discards mid-flight stale responses, and prunes archived cast', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement(Suite.Tag.Div);
    documentRef.body.append(container);

    const previewRequests = [];
    const replyRequests = [];
    const startPayloads = [];
    let previewHandler = null;
    let replyHandler = null;

    const composer = new ComposerBar({
      container,
      documentRef,
      onSend: () => {},
      onStop: () => {},
      onPreview: async (text, opts) => {
        previewRequests.push({ text, flashbackDraft: opts.flashbackDraft });
        if (previewHandler !== null) {
          return await previewHandler(text, opts);
        }
        return {
          mode: Suite.TurnModeNormal,
          beats: [{ kind: ComposerBar.BeatKind.WalkOn, speakerName: Suite.Copy.PreviewSpeakerYeralina, text: Suite.Copy.PreviewBeatText }],
        };
      },
      onSuggestReplies: async (opts) => {
        replyRequests.push({ flashbackDraft: opts.flashbackDraft });
        if (replyHandler !== null) {
          return await replyHandler(opts);
        }
        return { options: [{ label: Suite.Copy.ReplyLabelOne, text: Suite.Copy.ReplyTextOne }] };
      },
      onStartFlashback: async (payload) => {
        startPayloads.push(payload);
        return true;
      },
    });

    const characters = buildSampleCharacters();
    const presentCampaign = buildSampleCampaign({ inFlashback: false });
    composer.setCampaignActive(true);
    composer.setFlashbackContext({ campaign: presentCampaign, characters, activeEncounterNpcs: [] });

    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    const panel = container.querySelector(Suite.Selector.FlashbackPanel);
    const eraInput = panel.querySelector(Suite.Selector.FlashbackEra);
    eraInput.value = Suite.Copy.GalleryEra;
    await eraInput.dispatchEvent(Suite.Event.Input);
    const locInput = panel.querySelector(Suite.Selector.FlashbackLocation);
    locInput.value = Suite.Copy.GalleryLocation;
    await locInput.dispatchEvent(Suite.Event.Input);

    const textarea = container.querySelector(Suite.Selector.ComposerText);
    textarea.value = Suite.Copy.GalleryMultiBeatText;
    await textarea.dispatchEvent(Suite.Event.Input);

    await container.querySelector(Suite.Selector.PreviewToggle).dispatchEvent(Suite.Event.Click);
    assert.equal(previewRequests.length, Suite.One);
    assert.deepEqual(previewRequests[Suite.Zero].flashbackDraft, {
      mode: FlashbackMode.Told,
      povCharacterId: Suite.FrostId,
      eraLabel: Suite.Copy.GalleryEra,
      location: Suite.Copy.GalleryLocation,
      castIds: [Suite.FrostId],
    });
    assert.ok(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText) !== null);

    await container.querySelector(Suite.Selector.SuggestReplies).dispatchEvent(Suite.Event.Click);
    assert.equal(replyRequests.length, Suite.One);
    assert.deepEqual(replyRequests[Suite.Zero].flashbackDraft, previewRequests[Suite.Zero].flashbackDraft);
    assert.equal(container.querySelector(Suite.Selector.ReplyOptions).classList.contains(Suite.Class.Hidden), false);

    const lysandraCheck = panel.querySelector(`${Suite.Selector.FlashbackCastPrefix}${Suite.LysandraId}`);
    lysandraCheck.checked = true;
    await lysandraCheck.dispatchEvent(Suite.Event.Change);
    assert.equal(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText), null);

    let resolvePreview = null;
    previewHandler = async () => await new Promise((resolve) => {
      resolvePreview = resolve;
    });
    const previewBox = container.querySelector(Suite.Selector.PreviewBox);
    const stalePreviewPromise = container.querySelector(Suite.Selector.PreviewToggle).dispatchEvent(Suite.Event.Click);
    assert.equal(previewBox.classList.contains(Suite.Class.Loading), true);
    eraInput.value = Suite.EraLabel;
    await eraInput.dispatchEvent(Suite.Event.Input);
    resolvePreview({
      mode: Suite.TurnModeNormal,
      beats: [{ kind: ComposerBar.BeatKind.WalkOn, speakerName: Suite.Copy.PreviewSpeakerYeralina, text: Suite.Copy.PreviewBeatText }],
    });
    await stalePreviewPromise;
    assert.equal(previewBox.classList.contains(Suite.Class.Hidden), true);
    assert.equal(previewBox.classList.contains(Suite.Class.Loading), false);
    assert.equal(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText), null);

    let rejectPreview = null;
    previewHandler = async () => await new Promise((resolvePending, reject) => {
      void resolvePending;
      rejectPreview = reject;
    });
    const stalePreviewErrPromise = container.querySelector(Suite.Selector.PreviewToggle).dispatchEvent(Suite.Event.Click);
    assert.equal(previewBox.classList.contains(Suite.Class.Loading), true);
    eraInput.value = Suite.Copy.GalleryEra;
    await eraInput.dispatchEvent(Suite.Event.Input);
    rejectPreview(new Error(Suite.Copy.PreviewErrorMessage));
    await stalePreviewErrPromise;
    assert.equal(previewBox.classList.contains(Suite.Class.Hidden), true);
    assert.equal(previewBox.classList.contains(Suite.Class.Loading), false);
    previewHandler = null;

    let resolveReplies = null;
    replyHandler = async () => await new Promise((resolve) => {
      resolveReplies = resolve;
    });
    await container.querySelector(Suite.Selector.ReplyOptionsDismiss).dispatchEvent(Suite.Event.Click);
    const staleReplyPromise = container.querySelector(Suite.Selector.SuggestReplies).dispatchEvent(Suite.Event.Click);
    locInput.value = Suite.EditedFlashbackLocation;
    await locInput.dispatchEvent(Suite.Event.Input);
    resolveReplies({ options: [{ label: Suite.Copy.StaleReplyLabel, text: Suite.Copy.StaleReplyText }] });
    await staleReplyPromise;
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));
    assert.equal(container.querySelector(Suite.Selector.ReplyOptions).classList.contains(Suite.Class.Hidden), true);
    assert.equal(container.querySelector(Suite.Selector.SuggestReplies).disabled, false);
    replyHandler = null;

    const povSelect = panel.querySelector(Suite.Selector.FlashbackPov);
    povSelect.value = Suite.LysandraId;
    await povSelect.dispatchEvent(Suite.Event.Change);
    const tralliskaCheck = panel.querySelector(`${Suite.Selector.FlashbackCastPrefix}${Suite.TralliskaId}`);
    tralliskaCheck.checked = true;
    await tralliskaCheck.dispatchEvent(Suite.Event.Change);
    await container.querySelector(Suite.Selector.PreviewToggle).dispatchEvent(Suite.Event.Click);
    assert.ok(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText) !== null);

    const archivedCharacters = characters.map((character) => (
      character.id === Suite.LysandraId || character.id === Suite.TralliskaId
        ? { ...character, archived: true }
        : character
    ));
    composer.setFlashbackContext({
      campaign: buildSampleCampaign({ inFlashback: false, presentIds: [Suite.FrostId, Suite.TarynId] }),
      characters: archivedCharacters,
      activeEncounterNpcs: [],
    });
    assert.equal(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText), null);
    await panel.querySelector(Suite.Tag.Form).dispatchEvent(Suite.Event.Submit);
    assert.equal(startPayloads.length, Suite.One);
    assert.equal(startPayloads[Suite.Zero].povCharacterId, Suite.FrostId);
    assert.deepEqual(startPayloads[Suite.Zero].castIds, [Suite.FrostId]);

    const activeFlashbackCampaign = buildSampleCampaign({ inFlashback: true });
    composer.setFlashbackContext({ campaign: activeFlashbackCampaign, characters, activeEncounterNpcs: [] });
    await container.querySelector(Suite.Selector.PreviewToggle).dispatchEvent(Suite.Event.Click);
    await container.querySelector(Suite.Selector.SuggestReplies).dispatchEvent(Suite.Event.Click);
    assert.ok(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText) !== null);
    assert.equal(container.querySelector(Suite.Selector.ReplyOptions).classList.contains(Suite.Class.Hidden), false);

    composer.setFlashbackContext({ campaign: presentCampaign, characters, activeEncounterNpcs: [] });
    assert.equal(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText), null);
    assert.equal(container.querySelector(Suite.Selector.ReplyOptions).classList.contains(Suite.Class.Hidden), true);
  });

  it('ComposerBar and WorldsApp abort chained onSend on A -> B -> A campaign switch mid-startFlashback', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement(Suite.Tag.Div);
    documentRef.body.append(container);

    const characters = buildSampleCharacters();
    const campaignA = buildSampleCampaign({ id: Suite.CampaignId, title: Suite.CampaignTitle, inFlashback: false });
    const campaignB = buildSampleCampaign({ id: Suite.CampaignTwoId, title: Suite.CampaignTwoTitle, inFlashback: false });

    const sentPayloads = [];
    let releaseStart = null;
    const composer = new ComposerBar({
      container,
      documentRef,
      onSend: (payload) => {
        sentPayloads.push(payload);
      },
      onStop: () => {},
      onStartFlashback: async () => {
        await new Promise((resolve) => {
          releaseStart = resolve;
        });
        return true;
      },
    });
    composer.setCampaignActive(true);
    composer.setFlashbackContext({ campaign: campaignA, characters, activeEncounterNpcs: [] });
    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    const panel = container.querySelector(Suite.Selector.FlashbackPanel);
    const locInput = panel.querySelector(Suite.Selector.FlashbackLocation);
    locInput.value = Suite.FlashbackLocation;
    await locInput.dispatchEvent(Suite.Event.Input);
    const textarea = container.querySelector(Suite.Selector.ComposerText);
    textarea.value = Suite.NarrationInput;
    await textarea.dispatchEvent(Suite.Event.Input);

    const startAndSendPromise = findButton(container, Suite.Copy.StartAndSend).dispatchEvent(Suite.Event.Click);
    composer.setFlashbackContext({ campaign: campaignB, characters, activeEncounterNpcs: [] });
    composer.setFlashbackContext({ campaign: campaignA, characters, activeEncounterNpcs: [] });
    releaseStart();
    await startAndSendPromise;
    assert.equal(sentPayloads.length, Suite.Zero);

    const appEnv = createFakeDomEnvironment();
    const rootElement = appEnv.createRootShell();
    const requests = [];
    let releaseAppStart = null;
    const api = new WorldsApi({
      documentRef: appEnv.documentRef,
      csrfToken: Suite.CsrfToken,
      fetchImpl: async (url, init = {}) => {
        const method = init.method ?? Suite.Api.MethodGet;
        requests.push({ method, url });
        const key = `${method} ${url}`;
        if (key === Suite.Api.GetHealth) {
          return jsonResponse({
            status: Suite.Api.StatusOkText,
            sync: { mode: Suite.Api.SyncLocalOnly, status: Suite.Api.SyncLocalOnly },
            dailySpend: { totalUsd: Suite.Zero, unpricedCount: Suite.Zero, callCount: Suite.Zero },
          });
        }
        if (key === Suite.Api.GetSettings) {
          return jsonResponse({
            models: {},
            sceneStyles: SceneStyle.Defaults,
            publicOdds: Suite.DefaultPublicOdds,
            privateOdds: Suite.DefaultPrivateOdds,
            scribeInterval: Suite.One,
            pedantEnabled: true,
            dailyWarnUsd: null,
            apiKey: { configured: true, source: Suite.SettingsKeySourceFile },
          });
        }
        if (key === Suite.Api.GetModels) {
          return jsonResponse({ defaults: {}, openrouter: [], fetchedAt: null, stale: false, warning: null });
        }
        if (key === Suite.Api.GetProtocolDefaults || url.endsWith(Suite.Api.ProtocolSuffix)) {
          return jsonResponse({
            groups: RuleGroups.group(new RuleDefaults().list()),
            sceneStyles: SceneStyle.Defaults,
            timeRollOdds: new RuleDefaults().timeRollOdds(),
          });
        }
        if (key.startsWith(Suite.Api.ListCampaignsPrefix)) {
          return jsonResponse({ items: [campaignA, campaignB], total: Suite.Two, nextCursor: null });
        }
        if (method === Suite.Api.MethodPost && url === Suite.Api.FlashbackStartPath) {
          await new Promise((resolve) => {
            releaseAppStart = resolve;
          });
          return jsonResponse({
            campaign: buildSampleCampaign({ id: Suite.CampaignId, title: Suite.CampaignTitle, inFlashback: true }),
            encounterNpcs: [],
          });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.CampaignPrefix)) {
          const pathOnly = url.split(Suite.Api.QuerySeparator)[Suite.Zero];
          if (pathOnly.endsWith(Suite.Api.TurnsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null, openingSceneImages: [] });
          }
          if (pathOnly.endsWith(Suite.Api.CharactersSuffix)) {
            return jsonResponse({ items: characters, total: characters.length, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.EncounterNpcsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.HooksSuffix)) {
            return jsonResponse({ items: [] });
          }
          if (pathOnly.endsWith(Suite.Api.GlossarySuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.FindingsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.MemorySuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null, dirty: false });
          }
          if (pathOnly.endsWith(Suite.Api.ItemsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, page: Suite.One, pageSize: Suite.One });
          }
          if (pathOnly.endsWith(Suite.Api.RelationshipsSuffix)) {
            return jsonResponse({
              relationships: [],
              relationshipsTotal: Suite.Zero,
              pacts: [],
              pactsTotal: Suite.Zero,
              page: Suite.One,
              pactPage: Suite.One,
              pageSize: Suite.One,
            });
          }
          if (pathOnly.endsWith(Suite.Api.BrainSuffix)) {
            return jsonResponse({
              covered: Suite.Zero,
              pending: Suite.Zero,
              needsReview: Suite.Zero,
              running: false,
              modelConfigured: true,
              lastRound: null,
            });
          }
          if (pathOnly.endsWith(Suite.Api.BookkeepingSuffix)) {
            return jsonResponse({ pending: false, lastCompletedSeq: Suite.Zero, lastError: null });
          }
        }
        throw new Error(`${Suite.Api.UnexpectedRequestPrefix}${key}`);
      },
    });
    const app = new WorldsApp({
      api,
      rootElement,
      documentRef: appEnv.documentRef,
      brainRefreshDebounceMs: Suite.ZeroDebounceMs,
      healthPollIntervalMs: Suite.FastPollMs,
    });
    await app.init();

    const composerEl = rootElement.querySelector(Suite.RootSelector.ComposerBar);
    await composerEl.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    const appLoc = composerEl.querySelector(Suite.Selector.FlashbackLocation);
    appLoc.value = Suite.FlashbackLocation;
    await appLoc.dispatchEvent(Suite.Event.Input);
    const appText = composerEl.querySelector(Suite.Selector.ComposerText);
    appText.value = Suite.NarrationInput;
    await appText.dispatchEvent(Suite.Event.Input);

    const appSendPromise = findButton(composerEl, Suite.Copy.StartAndSend).dispatchEvent(Suite.Event.Click);
    await app.selectCampaign(Suite.CampaignTwoId);
    await app.selectCampaign(Suite.CampaignId);
    releaseAppStart();
    await appSendPromise;
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));

    assert.equal(
      requests.some((entry) => entry.method === Suite.Api.MethodPost && entry.url.endsWith(Suite.Api.TurnsSuffix)),
      false,
    );
    assert.equal(rootElement.querySelector(Suite.RootSelector.SceneRibbon).classList.contains(Suite.Class.RibbonFlashback), false);
    app.destroy();
  });

  it('WorldsApi.previewTurn and museSuggestReplies validate plain options strictly and omit null flashbackDraft', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const recorded = [];
    const api = new WorldsApi({
      documentRef,
      csrfToken: Suite.CsrfToken,
      fetchImpl: async (url, init = {}) => {
        recorded.push({
          method: init.method,
          url,
          body: typeof init.body === 'string' ? JSON.parse(init.body) : null,
        });
        return jsonResponse({ mode: Suite.TurnModeNormal, beats: [], options: [] });
      },
    });

    const draftPayload = {
      mode: FlashbackMode.Told,
      povCharacterId: Suite.FrostId,
      eraLabel: Suite.Copy.GalleryEra,
      location: Suite.Copy.GalleryLocation,
      castIds: [Suite.FrostId],
    };

    await api.previewTurn(Suite.CampaignId, Suite.NarrationInput);
    await api.previewTurn(Suite.CampaignId, Suite.NarrationInput, { flashbackDraft: null });
    await api.previewTurn(Suite.CampaignId, Suite.NarrationInput, { flashbackDraft: draftPayload });
    await api.museSuggestReplies(Suite.CampaignId);
    await api.museSuggestReplies(Suite.CampaignId, { flashbackDraft: null });
    await api.museSuggestReplies(Suite.CampaignId, { flashbackDraft: draftPayload });

    assert.equal(recorded[Suite.Zero].url, Suite.Copy.PreviewEndpointPath);
    assert.deepEqual(recorded[Suite.Zero].body, { text: Suite.NarrationInput });
    assert.deepEqual(recorded[Suite.One].body, { text: Suite.NarrationInput });
    assert.deepEqual(recorded[Suite.Two].body, { text: Suite.NarrationInput, flashbackDraft: draftPayload });
    assert.equal(recorded[Suite.Three].url, Suite.Copy.RepliesEndpointPath);
    assert.deepEqual(recorded[Suite.Three].body, {});
    assert.deepEqual(recorded[Suite.Four].body, {});
    assert.deepEqual(recorded[Suite.Four + Suite.One].body, { flashbackDraft: draftPayload });

    const symbolKey = Symbol(Suite.Copy.SymbolKeyName);
    await assert.rejects(() => api.previewTurn(Suite.CampaignId, Suite.NarrationInput, null), TypeError);
    await assert.rejects(() => api.previewTurn(Suite.CampaignId, Suite.NarrationInput, []), TypeError);
    await assert.rejects(() => api.previewTurn(Suite.CampaignId, Suite.NarrationInput, new Date()), TypeError);
    await assert.rejects(() => api.previewTurn(Suite.CampaignId, Suite.NarrationInput, { [Suite.Copy.UnknownOptionKey]: true }), TypeError);
    await assert.rejects(() => api.previewTurn(Suite.CampaignId, Suite.NarrationInput, { [symbolKey]: true }), TypeError);

    await assert.rejects(() => api.museSuggestReplies(Suite.CampaignId, null), TypeError);
    await assert.rejects(() => api.museSuggestReplies(Suite.CampaignId, []), TypeError);
    await assert.rejects(() => api.museSuggestReplies(Suite.CampaignId, new Date()), TypeError);
    await assert.rejects(() => api.museSuggestReplies(Suite.CampaignId, { [Suite.Copy.UnknownOptionKey]: true }), TypeError);
    await assert.rejects(() => api.museSuggestReplies(Suite.CampaignId, { [symbolKey]: true }), TypeError);
  });

  it('WorldsApp preserves previewed multi-beat pending card across Preview -> Start & Send while standalone Start and End flashback clear preview', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const rootElement = createRootShell();
    const characters = buildSampleCharacters();
    let currentCampaign = buildSampleCampaign({ inFlashback: false });
    const flashbackCampaign = buildSampleCampaign({ inFlashback: true });
    let releaseTurnStream = null;
    let pendingBeatsAtStreamOpen = [];

    const api = new WorldsApi({
      documentRef,
      csrfToken: Suite.CsrfToken,
      fetchImpl: async (url, init = {}) => {
        const method = init.method ?? Suite.Api.MethodGet;
        const key = `${method} ${url}`;
        if (key === Suite.Api.GetHealth) {
          return jsonResponse({
            status: Suite.Api.StatusOkText,
            sync: { mode: Suite.Api.SyncLocalOnly, status: Suite.Api.SyncLocalOnly },
            dailySpend: { totalUsd: Suite.Zero, unpricedCount: Suite.Zero, callCount: Suite.Zero },
          });
        }
        if (key === Suite.Api.GetSettings) {
          return jsonResponse({
            models: {},
            sceneStyles: SceneStyle.Defaults,
            publicOdds: Suite.DefaultPublicOdds,
            privateOdds: Suite.DefaultPrivateOdds,
            scribeInterval: Suite.One,
            pedantEnabled: true,
            dailyWarnUsd: null,
            apiKey: { configured: true, source: Suite.SettingsKeySourceFile },
          });
        }
        if (key === Suite.Api.GetModels) {
          return jsonResponse({ defaults: {}, openrouter: [], fetchedAt: null, stale: false, warning: null });
        }
        if (key === Suite.Api.GetProtocolDefaults || url.endsWith(Suite.Api.ProtocolSuffix)) {
          return jsonResponse({
            groups: RuleGroups.group(new RuleDefaults().list()),
            sceneStyles: SceneStyle.Defaults,
            timeRollOdds: new RuleDefaults().timeRollOdds(),
          });
        }
        if (key.startsWith(Suite.Api.ListCampaignsPrefix)) {
          return jsonResponse({ items: [currentCampaign], total: Suite.One, nextCursor: null });
        }
        if (method === Suite.Api.MethodPost && url === Suite.Copy.PreviewEndpointPath) {
          return jsonResponse({
            mode: Suite.TurnModeNormal,
            beats: [
              {
                kind: ComposerBar.BeatKind.Narration,
                speakerName: Suite.NarratorSpeakerName,
                characterId: null,
                text: Suite.Copy.GalleryNarrationBeatText,
              },
              {
                kind: ComposerBar.BeatKind.WalkOn,
                speakerName: Suite.Copy.PreviewSpeakerYeralina,
                characterId: null,
                text: Suite.Copy.PreviewBeatText,
              },
            ],
          });
        }
        if (method === Suite.Api.MethodPost && url === Suite.Api.FlashbackStartPath) {
          currentCampaign = flashbackCampaign;
          return jsonResponse({ campaign: currentCampaign, encounterNpcs: [] });
        }
        if (method === Suite.Api.MethodPost && url === Suite.Api.TurnsListPath) {
          const chatEl = rootElement.querySelector(Suite.RootSelector.ChatView);
          pendingBeatsAtStreamOpen = chatEl.querySelectorAll(Suite.Selector.BeatText).map((node) => node.textContent);
          const stream = new ReadableStream({
            start(controller) {
              releaseTurnStream = () => {
                controller.enqueue(new TextEncoder().encode(Suite.Api.SseDoneEvent));
                controller.close();
              };
            },
          });
          return new Response(stream, {
            status: Suite.OkStatus,
            headers: { [Suite.Api.ContentTypeHeader]: Suite.Api.SseMime },
          });
        }
        if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.CampaignPrefix)) {
          const pathOnly = url.split(Suite.Api.QuerySeparator)[Suite.Zero];
          if (pathOnly.endsWith(Suite.Api.TurnsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null, openingSceneImages: [] });
          }
          if (pathOnly.endsWith(Suite.Api.CharactersSuffix)) {
            return jsonResponse({ items: characters, total: characters.length, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.EncounterNpcsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.HooksSuffix)) {
            return jsonResponse({ items: [] });
          }
          if (pathOnly.endsWith(Suite.Api.GlossarySuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.FindingsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null });
          }
          if (pathOnly.endsWith(Suite.Api.MemorySuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, nextCursor: null, dirty: false });
          }
          if (pathOnly.endsWith(Suite.Api.ItemsSuffix)) {
            return jsonResponse({ items: [], total: Suite.Zero, page: Suite.One, pageSize: Suite.One });
          }
          if (pathOnly.endsWith(Suite.Api.RelationshipsSuffix)) {
            return jsonResponse({
              relationships: [],
              relationshipsTotal: Suite.Zero,
              pacts: [],
              pactsTotal: Suite.Zero,
              page: Suite.One,
              pactPage: Suite.One,
              pageSize: Suite.One,
            });
          }
          if (pathOnly.endsWith(Suite.Api.BrainSuffix)) {
            return jsonResponse({
              covered: Suite.Zero,
              pending: Suite.Zero,
              needsReview: Suite.Zero,
              running: false,
              modelConfigured: true,
              lastRound: null,
            });
          }
          if (pathOnly.endsWith(Suite.Api.BookkeepingSuffix)) {
            return jsonResponse({ pending: false, lastCompletedSeq: Suite.Zero, lastError: null });
          }
        }
        throw new Error(`${Suite.Api.UnexpectedRequestPrefix}${key}`);
      },
    });

    const app = new WorldsApp({
      api,
      rootElement,
      documentRef,
      brainRefreshDebounceMs: Suite.ZeroDebounceMs,
      healthPollIntervalMs: Suite.FastPollMs,
    });
    await app.init();

    const composerEl = rootElement.querySelector(Suite.RootSelector.ComposerBar);
    await composerEl.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    const locInput = composerEl.querySelector(Suite.Selector.FlashbackLocation);
    locInput.value = Suite.Copy.GalleryLocation;
    await locInput.dispatchEvent(Suite.Event.Input);
    const textInput = composerEl.querySelector(Suite.Selector.ComposerText);
    textInput.value = Suite.Copy.GalleryMultiBeatText;
    await textInput.dispatchEvent(Suite.Event.Input);

    await composerEl.querySelector(Suite.Selector.PreviewToggle).dispatchEvent(Suite.Event.Click);
    assert.equal(composerEl.querySelector(Suite.Selector.PreviewBox).classList.contains(Suite.Class.Hidden), false);

    await findButton(composerEl, Suite.Copy.StartAndSend).dispatchEvent(Suite.Event.Click);
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));

    assert.equal(pendingBeatsAtStreamOpen.length, Suite.Two);
    assert.equal(pendingBeatsAtStreamOpen[Suite.Zero], Suite.Copy.GalleryNarrationBeatText);
    assert.equal(pendingBeatsAtStreamOpen[Suite.One], Suite.Copy.PreviewBeatText);
    const chatEl = rootElement.querySelector(Suite.RootSelector.ChatView);
    assert.equal(chatEl.querySelectorAll(Suite.Selector.BeatRow).length, Suite.Two);

    releaseTurnStream();
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));
    app.destroy();

    const unitEnv = createFakeDomEnvironment();
    const unitContainer = unitEnv.documentRef.createElement(Suite.Tag.Div);
    unitEnv.documentRef.body.append(unitContainer);
    const composer = new ComposerBar({
      container: unitContainer,
      documentRef: unitEnv.documentRef,
      onSend: () => {},
      onStop: () => {},
      onPreview: async () => ({
        mode: Suite.TurnModeNormal,
        beats: [{ kind: ComposerBar.BeatKind.Narration, speakerName: Suite.NarratorSpeakerName, text: Suite.Copy.GalleryNarrationBeatText }],
      }),
      onStartFlashback: async () => {
        composer.setFlashbackContext({ campaign: flashbackCampaign, characters, activeEncounterNpcs: [] });
        return true;
      },
    });
    const presentCampaign = buildSampleCampaign({ inFlashback: false });
    composer.setCampaignActive(true);
    composer.setFlashbackContext({ campaign: presentCampaign, characters, activeEncounterNpcs: [] });
    await unitContainer.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    const unitLoc = unitContainer.querySelector(Suite.Selector.FlashbackLocation);
    unitLoc.value = Suite.Copy.GalleryLocation;
    await unitLoc.dispatchEvent(Suite.Event.Input);
    const unitText = unitContainer.querySelector(Suite.Selector.ComposerText);
    unitText.value = Suite.Copy.GalleryMultiBeatText;
    await unitText.dispatchEvent(Suite.Event.Input);

    await unitContainer.querySelector(Suite.Selector.PreviewToggle).dispatchEvent(Suite.Event.Click);
    assert.ok(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText) !== null);
    await unitContainer.querySelector(Suite.Selector.FlashbackPanel).querySelector(Suite.Tag.Form).dispatchEvent(Suite.Event.Submit);
    assert.equal(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText), null);

    await unitContainer.querySelector(Suite.Selector.PreviewToggle).dispatchEvent(Suite.Event.Click);
    assert.ok(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText) !== null);
    composer.setFlashbackContext({ campaign: presentCampaign, characters, activeEncounterNpcs: [] });
    assert.equal(composer.getPreviewForText(Suite.Copy.GalleryMultiBeatText), null);
  });

  it('ComposerBar guards concurrent A -> B startFlashback finally, blocks OOC toggle while submitting, and aborts in-flight Suggest my reply on draft edit', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement(Suite.Tag.Div);
    documentRef.body.append(container);

    const characters = buildSampleCharacters();
    const campaignA = buildSampleCampaign({ id: Suite.CampaignId, title: Suite.CampaignTitle, inFlashback: false });
    const campaignB = buildSampleCampaign({ id: Suite.CampaignTwoId, title: Suite.CampaignTwoTitle, inFlashback: false });

    const startResolvers = [];
    let capturedReplySignal = null;
    const composer = new ComposerBar({
      container,
      documentRef,
      onSend: () => {},
      onStop: () => {},
      onSuggestReplies: async ({ signal }) => {
        capturedReplySignal = signal;
        return await new Promise((resolvePending) => {
          void resolvePending;
        });
      },
      onStartFlashback: async () => {
        await new Promise((resolve) => {
          startResolvers.push(resolve);
        });
        return true;
      },
    });

    composer.setCampaignActive(true);
    composer.setFlashbackContext({ campaign: campaignA, characters, activeEncounterNpcs: [] });
    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);

    const suggestRepliesBtn = container.querySelector(Suite.Selector.SuggestReplies);
    await suggestRepliesBtn.dispatchEvent(Suite.Event.Click);
    assert.equal(suggestRepliesBtn.disabled, true);
    assert.ok(capturedReplySignal !== null);
    assert.equal(capturedReplySignal.aborted, false);

    const locA = container.querySelector(Suite.Selector.FlashbackLocation);
    locA.value = Suite.FlashbackLocation;
    await locA.dispatchEvent(Suite.Event.Input);
    assert.equal(capturedReplySignal.aborted, true);
    assert.equal(suggestRepliesBtn.disabled, false);

    await suggestRepliesBtn.dispatchEvent(Suite.Event.Click);
    assert.equal(suggestRepliesBtn.disabled, true);
    assert.equal(capturedReplySignal.aborted, false);
    const eraA = container.querySelector(Suite.Selector.FlashbackEra);
    eraA.value = Suite.Copy.GalleryEra;
    await eraA.dispatchEvent(Suite.Event.Input);
    assert.equal(capturedReplySignal.aborted, true);
    assert.equal(suggestRepliesBtn.disabled, false);

    const textarea = container.querySelector(Suite.Selector.ComposerText);
    textarea.value = Suite.NarrationInput;
    await textarea.dispatchEvent(Suite.Event.Input);
    const startSendA = findButton(container, Suite.Copy.StartAndSend);
    await startSendA.dispatchEvent(Suite.Event.Click);
    assert.equal(startResolvers.length, Suite.One);
    assert.equal(startSendA.disabled, true);
    assert.equal(startSendA.textContent, Suite.Copy.StartingFlashback);

    const oocToggleBtn = findButton(container, Suite.Copy.OocToggleLabel);
    const oocInput = container.querySelector(Suite.Selector.OocInput);
    await oocToggleBtn.dispatchEvent(Suite.Event.Click);
    assert.equal(oocInput.parentNode.classList.contains(Suite.Class.Hidden), true);
    assert.notEqual(documentRef.activeElement, oocInput);

    composer.setFlashbackContext({ campaign: campaignB, characters, activeEncounterNpcs: [] });
    await container.querySelector(Suite.Selector.FlashbackToggle).dispatchEvent(Suite.Event.Click);
    const locB = container.querySelector(Suite.Selector.FlashbackLocation);
    locB.value = Suite.EditedFlashbackLocation;
    await locB.dispatchEvent(Suite.Event.Input);
    const startSendB = findButton(container, Suite.Copy.StartAndSend);
    await startSendB.dispatchEvent(Suite.Event.Click);
    assert.equal(startResolvers.length, Suite.Two);
    assert.equal(startSendB.disabled, true);
    assert.equal(startSendB.textContent, Suite.Copy.StartingFlashback);

    startResolvers[Suite.Zero]();
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));
    assert.equal(startSendB.disabled, true);
    assert.equal(startSendB.textContent, Suite.Copy.StartingFlashback);

    startResolvers[Suite.One]();
    await new Promise((resolve) => setTimeout(resolve, Suite.Zero));
    assert.equal(startSendB.disabled, false);
    assert.equal(startSendB.textContent, Suite.Copy.Send);
  });
});
