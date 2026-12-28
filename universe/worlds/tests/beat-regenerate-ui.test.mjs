import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsApp } from '../public/app.mjs';
import { CampaignIcon } from '../public/components/CampaignIcon.mjs';
import { ChatView } from '../public/components/ChatView.mjs';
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
  ScrollHeight: 200,
  PreservedScrollTop: 180,
  DefaultSlice: 1,
  CaptureTag: 1,
  CaptureAttr: 2,
  CaptureValue: 3,
  OkStatus: 200,
  ZeroDebounceMs: 0,
  FastPollMs: 10_000,
  WaitStepMs: 5,
  MaxWaitMs: 2000,
  CsrfToken: 'beat-regen-ui-csrf',
  Empty: '',
  Space: ' ',
  WhitespacePattern: /\s+/,
  IdPrefix: '#',
  ClassPrefix: '.',
  IdSelectorPattern: /^#[A-Za-z0-9_-]+$/,
  AttrSelectorPattern: /^([a-zA-Z0-9_-]+)\[([a-zA-Z0-9_-]+)="([^"]*)"\]$/,
  Event: Object.freeze({
    Click: 'click',
    Abort: 'abort',
  }),
  Tag: Object.freeze({
    Div: 'div',
    Main: 'main',
    Span: 'span',
    Button: 'button',
    Article: 'article',
    Select: 'select',
    Section: 'section',
    Aside: 'aside',
    Meta: 'meta',
    Link: 'link',
    Head: 'head',
    Body: 'body',
    Html: 'html',
  }),
  UpperTag: Object.freeze({
    Input: 'INPUT',
    Button: 'BUTTON',
    Select: 'SELECT',
    Textarea: 'TEXTAREA',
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
    AriaLabel: 'aria-label',
    DataBeatId: 'data-beat-id',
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
    TurnCard: '.turn-card',
    TurnHeaderActions: '.turn-header-actions',
    TurnActions: '.turn-actions',
    TurnCardRegenerating: '.turn-card-regenerating',
    TurnCardReplacing: '.turn-card-replacing',
    BeatRegeneratingStatus: '.beat-regenerating-status',
    BeatSpeaker: '.beat-speaker',
    InlineEditor: '.inline-editor',
    InlineAlert: '.inline-alert',
    SceneImageCard: '.scene-image-card',
    ThoughtsToggle: '.beat-thoughts-toggle',
  }),
  Class: Object.freeze({
    Hidden: 'is-hidden',
    IsWarning: 'is-warning',
    IsDanger: 'is-danger',
  }),
  CampaignId: 'camp-regen-1',
  CampaignTitle: 'Glass Vault',
  CampaignTypeEnsemble: 'ensemble',
  CampaignTypeSolo: 'solo',
  TierMain: 'main',
  AvatarPlayer: 'player',
  AvatarSage: 'sage',
  AvatarAmber: 'amber',
  SlotMinutes: 30,
  DefaultPublicOdds: 8,
  DefaultPrivateOdds: 30,
  LocationVault: 'Glass Vault',
  TimeAfternoon: 'Afternoon',
  DayMonday: 'Monday',
  SceneTypePrivate: 'private',
  SettingsKeySourceFile: 'file',
  FrostId: 'char-frost',
  FrostName: 'Frost',
  FrostSlug: 'frost',
  TarynId: 'char-taryn',
  TarynName: 'Taryn',
  TarynSlug: 'taryn',
  LysandraId: 'char-lysandra',
  LysandraName: 'Lysandra',
  LysandraSlug: 'lysandra',
  WalkOnBeforeName: 'Watchman',
  WalkOnAfterName: 'Lantern Guard',
  NarratorName: 'Narrator',
  TurnIds: Object.freeze({
    UserOne: 'turn-u1',
    AssistantOne: 'turn-a1',
    UserTwo: 'turn-u2',
    AssistantTwo: 'turn-a2',
    Standalone: 'turn-s1',
    Exit: 'turn-exit',
  }),
  BeatIds: Object.freeze({
    UserOne: 'beat-u1',
    OldNarrator: 'beat-old-narr',
    OldTaryn: 'beat-old-taryn',
    UserTwo: 'beat-u2',
    WalkOnBefore: 'beat-w1',
    Narrator: 'beat-narrator',
    WalkOnAfter: 'beat-w2',
    Taryn: 'beat-taryn',
    Lysandra: 'beat-lysandra',
    Single: 'beat-single',
    ExitOne: 'beat-exit-1',
    ExitTwo: 'beat-exit-2',
    NewWalkOn: 'beat-w-new',
  }),
  SceneImageId: 'img-scene-1',
  SceneImagePrompt: 'Lantern glow across shattered glass.',
  SceneImageMime: 'image/png',
  TurnRoleUser: 'user',
  TurnRoleAssistant: 'assistant',
  TurnModeNormal: 'normal',
  TurnModeEncounter: 'encounter',
  TurnModeNarrator: 'narrator',
  SpeakerPlayer: 'player',
  SpeakerNarrator: 'narrator',
  SpeakerCharacter: 'character',
  RootSelector: Object.freeze({
    ComposerBar: '#composer-bar',
    ChatView: '#chat-view',
  }),
  Label: Object.freeze({
    RegenerateReply: 'Regenerate reply',
    Edit: 'Edit',
    Regenerate: 'Regenerate',
    Delete: 'Delete',
    TweakImage: 'Tweak & regenerate',
    Stop: 'Stop',
    RegeneratingStatus: 'Regenerating...',
    RetryingStatus: 'Retrying...',
    TarynReplyingStatus: 'Taryn is replying...',
    NarratorReplyingStatus: 'Narrating...',
    RegenNarratorAria: 'Regenerate Narrator reply',
    RegenTarynAria: 'Regenerate Taryn reply',
    RegenLysandraAria: 'Regenerate Lysandra reply',
    BeatStoppedAlert: 'Reply regeneration stopped. No changes were committed.',
  }),
  Prose: Object.freeze({
    PlayerAsk: 'Frost checks the seal.',
    OldNarration: 'Dust settles along the arch.',
    OldTaryn: 'We are late.',
    OldTarynThoughts: 'Earlier suspicion.',
    WalkOnBeforeText: 'Halt right there!',
    NarratorText: 'Lantern light sweeps the corridor.',
    WalkOnAfterText: 'Show your pass.',
    TarynText: 'Watch the threshold.',
    TarynThoughts: 'Something behind the glass moved.',
    LysandraText: 'Stay behind me.',
    GlitchChunk: '[multimodal]',
    RecoveredChunkOne: 'Hold steady, ',
    RecoveredChunkTwo: 'the ward still holds.',
    RecoveredFull: 'Hold steady, the ward still holds.',
    NewNarratorChunk: 'Rain lashes the glass.',
    NewWalkOnChunk: 'Keep back!',
    PartialAbortChunk: 'Wait a moment—',
    WarningStage: 'character',
    WarningMessage: 'Taryn returned malformed output; recovered on retry.',
    SseErrorMessage: 'Model returned malformed output.',
    FlashbackEra: 'Year 3465',
    FlashbackId: 'fb-1',
    BridgeText: 'Frost steps back into the present.',
  }),
  Api: Object.freeze({
    GetHealth: 'GET /api/health',
    GetSettings: 'GET /api/settings',
    GetModels: 'GET /api/models',
    GetProtocolDefaults: 'GET /api/protocol/defaults',
    ListCampaignsPrefix: 'GET /api/campaigns?',
    MethodGet: 'GET',
    MethodPost: 'POST',
    ContentTypeHeader: 'Content-Type',
    JsonMime: 'application/json',
    SseMime: 'text/event-stream',
    CampaignPrefix: '/api/campaigns/',
    QuerySeparator: '?',
    TurnsSuffix: '/turns',
    CharactersSuffix: '/characters',
    EncounterNpcsSuffix: '/encounter-npcs',
    HooksSuffix: '/hooks',
    GlossarySuffix: '/glossary',
    FindingsSuffix: '/findings',
    MemorySuffix: '/memory',
    BrainSuffix: '/brain',
    BookkeepingSuffix: '/bookkeeping',
    ProtocolSuffix: '/protocol',
    TurnsLatestBeatsSegment: '/turns/latest/beats/',
    RegenTarynPath: '/api/campaigns/camp-regen-1/turns/latest/beats/beat-taryn/regenerate',
    RegenNarratorPath: '/api/campaigns/camp-regen-1/turns/latest/beats/beat-narrator/regenerate',
    StatusOkText: 'ok',
    SyncLocalOnly: 'local_only',
  }),
  SseEvent: Object.freeze({
    Phase: 'phase',
    BeatDelta: 'beat_delta',
    BeatReset: 'beat_reset',
    Warning: 'warning',
    Committed: 'committed',
    Done: 'done',
    Error: 'error',
  }),
  PhaseType: Object.freeze({
    Replying: 'replying',
    Narrating: 'narrating',
  }),
  InvalidCallbackValue: 'not-a-function',
  AbortErrorName: 'AbortError',
  AbortErrorMessage: 'Aborted',
});

/**
 * @returns {{documentRef: object, createRootShell: () => object}}
 * @throws {SyntaxError}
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
      this.href = Suite.Empty;
      this.src = Suite.Empty;
      this.alt = Suite.Empty;
      this.checked = false;
      this.disabled = false;
      this.required = false;
      this.noValidate = false;
      this.placeholder = Suite.Empty;
      this.title = Suite.Empty;
      this.rows = Suite.Zero;
      this.scrollTop = Suite.Zero;
      this.scrollHeight = Suite.ScrollHeight;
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
     * @param {...(FakeElement | FakeTextNode)} nodes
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
     * @param {FakeElement | FakeTextNode} node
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
function buildCharacters() {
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
      id: Suite.TarynId,
      name: Suite.TarynName,
      slug: Suite.TarynSlug,
      isPlayer: false,
      archived: false,
      tier: Suite.TierMain,
      avatarToken: Suite.AvatarAmber,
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
  ];
}

/**
 * @param {string} [campaignType]
 * @returns {object}
 */
function buildCampaign(campaignType = Suite.CampaignTypeEnsemble) {
  return {
    id: Suite.CampaignId,
    title: Suite.CampaignTitle,
    campaignType,
    playerCharacterId: Suite.FrostId,
    encounterPublicOdds: Suite.DefaultPublicOdds,
    encounterPrivateOdds: Suite.DefaultPrivateOdds,
    autoAdvanceClock: true,
    sceneState: {
      sceneNumber: Suite.One,
      day: Suite.One,
      timeLabel: Suite.TimeAfternoon,
      slotMinutes: Suite.SlotMinutes,
      dayOfWeek: Suite.DayMonday,
      location: Suite.LocationVault,
      sceneType: Suite.SceneTypePrivate,
      presentIds: [Suite.FrostId, Suite.TarynId, Suite.LysandraId],
      remoteIds: [],
      offscreenNotes: {},
      busyLevel: null,
      setting: null,
      facts: [],
      style: SceneStyle.None,
      pinnedStyle: null,
      flashback: null,
    },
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

/**
 * @returns {Promise<void>}
 */
function flushMicrotasks() {
  return new Promise((resolve) => setTimeout(resolve, Suite.Zero));
}

/**
 * @param {() => boolean} predicate
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function waitUntil(predicate) {
  const deadline = Date.now() + Suite.MaxWaitMs;
  while (Date.now() < deadline) {
    if (predicate()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, Suite.WaitStepMs));
  }
  throw new Error('Timed out waiting for condition.');
}

/**
 * @param {AbortSignal | null | undefined} [signal]
 * @returns {{response: Response, push: (eventName: string, data: unknown) => void, close: () => void}}
 */
function createControlledSseResponse(signal = null) {
  const encoder = new TextEncoder();
  let streamController = null;
  let closed = false;
  const stream = new ReadableStream({
    /**
     * @param {ReadableStreamDefaultController<Uint8Array>} controller
     * @returns {void}
     */
    start(controller) {
      streamController = controller;
      if (signal !== null && signal !== undefined) {
        if (signal.aborted) {
          closed = true;
          const abortErr = new Error(Suite.AbortErrorMessage);
          abortErr.name = Suite.AbortErrorName;
          controller.error(abortErr);
          return;
        }
        signal.addEventListener(Suite.Event.Abort, () => {
          if (!closed) {
            closed = true;
            const abortErr = new Error(Suite.AbortErrorMessage);
            abortErr.name = Suite.AbortErrorName;
            controller.error(abortErr);
          }
        });
      }
    },
  });

  return {
    response: new Response(stream, {
      status: Suite.OkStatus,
      headers: { [Suite.Api.ContentTypeHeader]: Suite.Api.SseMime },
    }),
    /**
     * @param {string} eventName
     * @param {unknown} data
     * @returns {void}
     */
    push(eventName, data) {
      if (!closed && streamController !== null) {
        streamController.enqueue(encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`));
      }
    },
    /**
     * @returns {void}
     */
    close() {
      if (!closed && streamController !== null) {
        closed = true;
        streamController.close();
      }
    },
  };
}

/**
 * @param {{turns: Array<object>, onBeatRegenerate: (options: {url: string, signal: AbortSignal | null}) => Promise<Response> | Response}} config
 * @returns {Promise<{documentRef: object, rootElement: object, app: WorldsApp, requests: Array<{method: string, url: string}>}>}
 * @throws {Error}
 */
async function mountWorldsAppWithTurns({ turns, onBeatRegenerate }) {
  const { documentRef, createRootShell } = createFakeDomEnvironment();
  const rootElement = createRootShell();
  const campaign = buildCampaign();
  const characters = buildCharacters();
  const requests = [];

  const api = new WorldsApi({
    documentRef,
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
        return jsonResponse({ items: [campaign], total: Suite.One, nextCursor: null });
      }
      if (method === Suite.Api.MethodPost && url.includes(Suite.Api.TurnsLatestBeatsSegment)) {
        return await onBeatRegenerate({ url, signal: init.signal ?? null });
      }
      if (method === Suite.Api.MethodGet && url.startsWith(Suite.Api.CampaignPrefix)) {
        const pathOnly = url.split(Suite.Api.QuerySeparator)[Suite.Zero];
        if (pathOnly.endsWith(Suite.Api.TurnsSuffix)) {
          return jsonResponse({ items: turns, total: turns.length, nextCursor: null, openingSceneImages: [] });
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
  return { documentRef, rootElement, app, requests };
}

/**
 * @param {object} root
 * @param {string} beatId
 * @returns {object | null}
 */
function findBeatCard(root, beatId) {
  return (
    root
      .querySelectorAll(Suite.Tag.Article)
      .find((candidate) => candidate.getAttribute(Suite.Attr.DataBeatId) === beatId) ?? null
  );
}

/**
 * @param {object} card
 * @returns {object | null}
 */
function findRegenerateReplyButton(card) {
  return (
    card
      .querySelectorAll(Suite.Tag.Button)
      .find((candidate) => candidate.textContent === Suite.Label.RegenerateReply) ?? null
  );
}

describe('Single-Beat Regeneration Frontend UI & WorldsApp', () => {
  it('renders Regenerate reply next to Edit only on eligible Cast/Narrator beats of latest multi-beat Ensemble turns', () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement(Suite.Tag.Div);
    documentRef.body.append(container);

    assert.throws(
      () => new ChatView({
        container,
        documentRef,
        onLoadEarlier: () => {},
        onRegenerate: async () => {},
        onRegenerateBeat: Suite.InvalidCallbackValue,
        onSaveEdit: async () => {},
        onRequestDelete: () => {},
      }),
      TypeError,
    );

    const characters = buildCharacters();
    const chatView = new ChatView({
      container,
      documentRef,
      onLoadEarlier: () => {},
      onRegenerate: async () => {},
      onSaveEdit: async () => {},
      onRequestDelete: () => {},
    });
    chatView.setCampaignActive(true);
    chatView.setCharacters(characters);

    const multiBeatTurns = [
      {
        id: Suite.TurnIds.UserOne,
        seq: Suite.One,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleUser,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.UserOne,
            speakerType: Suite.SpeakerPlayer,
            characterId: Suite.FrostId,
            speakerName: Suite.FrostName,
            text: Suite.Prose.PlayerAsk,
          },
        ],
      },
      {
        id: Suite.TurnIds.AssistantOne,
        seq: Suite.Two,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleAssistant,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.OldNarrator,
            speakerType: Suite.SpeakerNarrator,
            characterId: null,
            speakerName: Suite.NarratorName,
            text: Suite.Prose.OldNarration,
          },
          {
            id: Suite.BeatIds.OldTaryn,
            speakerType: Suite.SpeakerCharacter,
            characterId: Suite.TarynId,
            speakerName: Suite.TarynName,
            text: Suite.Prose.OldTaryn,
          },
        ],
      },
      {
        id: Suite.TurnIds.UserTwo,
        seq: Suite.Three,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleUser,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.UserTwo,
            speakerType: Suite.SpeakerPlayer,
            characterId: Suite.FrostId,
            speakerName: Suite.FrostName,
            text: Suite.Prose.PlayerAsk,
          },
        ],
      },
      {
        id: Suite.TurnIds.AssistantTwo,
        seq: Suite.Four,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleAssistant,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.WalkOnBefore,
            speakerType: Suite.SpeakerCharacter,
            characterId: null,
            speakerName: Suite.WalkOnBeforeName,
            text: Suite.Prose.WalkOnBeforeText,
          },
          {
            id: Suite.BeatIds.Narrator,
            speakerType: Suite.SpeakerNarrator,
            characterId: null,
            speakerName: Suite.NarratorName,
            text: Suite.Prose.NarratorText,
          },
          {
            id: Suite.BeatIds.Taryn,
            speakerType: Suite.SpeakerCharacter,
            characterId: Suite.TarynId,
            speakerName: Suite.TarynName,
            text: Suite.Prose.TarynText,
          },
          {
            id: Suite.BeatIds.Lysandra,
            speakerType: Suite.SpeakerCharacter,
            characterId: Suite.LysandraId,
            speakerName: Suite.LysandraName,
            text: Suite.Prose.LysandraText,
          },
        ],
      },
    ];

    chatView.setTurnsPage({ items: multiBeatTurns, total: Suite.Four, nextCursor: null });
    const cards = container.querySelectorAll(Suite.Selector.TurnCard);

    const earlierAssistantZero = cards[Suite.One];
    const earlierAssistantOne = cards[Suite.Two];
    const latestUserCard = cards[Suite.Three];
    const walkOnCard = cards[Suite.Four];
    const narratorCard = cards[Suite.Four + Suite.One];
    const tarynCard = cards[Suite.Four + Suite.Two];
    const lysandraCard = cards[Suite.Four + Suite.Three];

    assert.equal(findRegenerateReplyButton(earlierAssistantZero), null);
    assert.equal(findRegenerateReplyButton(earlierAssistantOne), null);
    assert.equal(findRegenerateReplyButton(latestUserCard), null);
    assert.equal(findRegenerateReplyButton(walkOnCard), null);
    assert.notEqual(findButton(walkOnCard, Suite.Label.Edit), null);

    const narratorRegenBtn = findRegenerateReplyButton(narratorCard);
    const tarynRegenBtn = findRegenerateReplyButton(tarynCard);
    const lysandraRegenBtn = findRegenerateReplyButton(lysandraCard);
    assert.notEqual(narratorRegenBtn, null);
    assert.notEqual(tarynRegenBtn, null);
    assert.notEqual(lysandraRegenBtn, null);
    assert.equal(narratorRegenBtn.getAttribute(Suite.Attr.AriaLabel), Suite.Label.RegenNarratorAria);
    assert.equal(tarynRegenBtn.getAttribute(Suite.Attr.AriaLabel), Suite.Label.RegenTarynAria);
    assert.equal(lysandraRegenBtn.getAttribute(Suite.Attr.AriaLabel), Suite.Label.RegenLysandraAria);
    assert.deepEqual(
      tarynCard.querySelector(Suite.Selector.TurnHeaderActions).children.map((btn) => btn.textContent),
      [Suite.Label.RegenerateReply, Suite.Label.Edit],
    );
    assert.deepEqual(
      lysandraCard.querySelector(Suite.Selector.TurnActions).querySelectorAll(Suite.Tag.Button).map((btn) => btn.textContent),
      [Suite.Label.Regenerate, Suite.Label.Delete],
    );

    const standaloneEncounterTurn = {
      id: Suite.TurnIds.Standalone,
      seq: Suite.One,
      sceneNumber: Suite.One,
      role: Suite.TurnRoleAssistant,
      mode: Suite.TurnModeEncounter,
      beats: [
        {
          id: Suite.BeatIds.Narrator,
          speakerType: Suite.SpeakerNarrator,
          characterId: null,
          speakerName: Suite.NarratorName,
          text: Suite.Prose.NarratorText,
        },
        {
          id: Suite.BeatIds.Taryn,
          speakerType: Suite.SpeakerCharacter,
          characterId: Suite.TarynId,
          speakerName: Suite.TarynName,
          text: Suite.Prose.TarynText,
        },
      ],
    };
    chatView.setTurnsPage({ items: [standaloneEncounterTurn], total: Suite.One, nextCursor: null });
    assert.equal(
      container.querySelectorAll(Suite.Selector.TurnCard)
        .filter((card) => findRegenerateReplyButton(card) !== null).length,
      Suite.Two,
    );

    const singleBeatTurn = {
      id: Suite.TurnIds.AssistantOne,
      seq: Suite.Two,
      sceneNumber: Suite.One,
      role: Suite.TurnRoleAssistant,
      mode: Suite.TurnModeNormal,
      beats: [
        {
          id: Suite.BeatIds.Single,
          speakerType: Suite.SpeakerCharacter,
          characterId: Suite.TarynId,
          speakerName: Suite.TarynName,
          text: Suite.Prose.TarynText,
        },
      ],
    };
    chatView.setTurnsPage({
      items: [multiBeatTurns[Suite.Zero], singleBeatTurn],
      total: Suite.Two,
      nextCursor: null,
    });
    assert.equal(findRegenerateReplyButton(container), null);
    assert.notEqual(findButton(container, Suite.Label.Regenerate), null);

    const flashbackExitTurn = {
      id: Suite.TurnIds.Exit,
      seq: Suite.One,
      sceneNumber: Suite.Two,
      role: Suite.TurnRoleAssistant,
      mode: Suite.TurnModeNarrator,
      directorPlan: {
        flashbackExit: {
          flashbackId: Suite.Prose.FlashbackId,
          mode: FlashbackMode.Told,
          povCharacterId: Suite.FrostId,
          povName: Suite.FrostName,
          eraLabel: Suite.Prose.FlashbackEra,
          listenerIds: [Suite.TarynId],
        },
      },
      beats: [
        {
          id: Suite.BeatIds.ExitOne,
          speakerType: Suite.SpeakerNarrator,
          characterId: null,
          speakerName: Suite.NarratorName,
          text: Suite.Prose.BridgeText,
        },
        {
          id: Suite.BeatIds.ExitTwo,
          speakerType: Suite.SpeakerCharacter,
          characterId: Suite.TarynId,
          speakerName: Suite.TarynName,
          text: Suite.Prose.TarynText,
        },
      ],
    };
    chatView.setTurnsPage({ items: [flashbackExitTurn], total: Suite.One, nextCursor: null });
    assert.equal(findRegenerateReplyButton(container), null);
    assert.equal(
      container.querySelectorAll(Suite.Tag.Button).some((btn) => btn.textContent === Suite.Label.Regenerate),
      false,
    );

    chatView.setCampaignType(Suite.CampaignTypeSolo);
    chatView.setTurnsPage({ items: [multiBeatTurns[Suite.Zero], multiBeatTurns[Suite.Three]], total: Suite.Two, nextCursor: null });
    assert.equal(findRegenerateReplyButton(container), null);
  });

  it('streams Cast beat regeneration in place, handles beat_reset, survives mid-stream re-render, and preserves sibling beats & sceneImages', async () => {
    let activeStream = null;
    const initialTurns = [
      {
        id: Suite.TurnIds.UserOne,
        seq: Suite.One,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleUser,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.UserOne,
            speakerType: Suite.SpeakerPlayer,
            characterId: Suite.FrostId,
            speakerName: Suite.FrostName,
            text: Suite.Prose.PlayerAsk,
          },
        ],
      },
      {
        id: Suite.TurnIds.AssistantOne,
        seq: Suite.Two,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleAssistant,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.OldTaryn,
            speakerType: Suite.SpeakerCharacter,
            characterId: Suite.TarynId,
            speakerName: Suite.TarynName,
            text: Suite.Prose.OldTaryn,
            mindPacket: { thoughts: Suite.Prose.OldTarynThoughts },
          },
        ],
      },
      {
        id: Suite.TurnIds.UserTwo,
        seq: Suite.Three,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleUser,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.UserTwo,
            speakerType: Suite.SpeakerPlayer,
            characterId: Suite.FrostId,
            speakerName: Suite.FrostName,
            text: Suite.Prose.PlayerAsk,
          },
        ],
      },
      {
        id: Suite.TurnIds.AssistantTwo,
        seq: Suite.Four,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleAssistant,
        mode: Suite.TurnModeNormal,
        sceneImages: [
          {
            id: Suite.SceneImageId,
            turnId: Suite.TurnIds.AssistantTwo,
            sceneNumber: Suite.One,
            prompt: Suite.SceneImagePrompt,
            mimeType: Suite.SceneImageMime,
            updatedAt: null,
          },
        ],
        beats: [
          {
            id: Suite.BeatIds.Narrator,
            speakerType: Suite.SpeakerNarrator,
            characterId: null,
            speakerName: Suite.NarratorName,
            text: Suite.Prose.NarratorText,
          },
          {
            id: Suite.BeatIds.Taryn,
            speakerType: Suite.SpeakerCharacter,
            characterId: Suite.TarynId,
            speakerName: Suite.TarynName,
            text: Suite.Prose.TarynText,
            mindPacket: { thoughts: Suite.Prose.TarynThoughts },
          },
          {
            id: Suite.BeatIds.Lysandra,
            speakerType: Suite.SpeakerCharacter,
            characterId: Suite.LysandraId,
            speakerName: Suite.LysandraName,
            text: Suite.Prose.LysandraText,
          },
        ],
      },
    ];

    const { rootElement, app, requests } = await mountWorldsAppWithTurns({
      turns: initialTurns,
      onBeatRegenerate: ({ signal }) => {
        activeStream = createControlledSseResponse(signal);
        return activeStream.response;
      },
    });

    const chatEl = rootElement.querySelector(Suite.RootSelector.ChatView);
    const composerEl = rootElement.querySelector(Suite.RootSelector.ComposerBar);
    chatEl.scrollTop = Suite.PreservedScrollTop;

    const lysandraCardBefore = findBeatCard(chatEl, Suite.BeatIds.Lysandra);
    await findButton(lysandraCardBefore, Suite.Label.Edit).dispatchEvent(Suite.Event.Click);
    assert.notEqual(chatEl.querySelector(Suite.Selector.InlineEditor), null);

    const tarynCardBefore = findBeatCard(chatEl, Suite.BeatIds.Taryn);
    const regenPromise = findRegenerateReplyButton(tarynCardBefore).dispatchEvent(Suite.Event.Click);
    await flushMicrotasks();

    assert.ok(requests.some((entry) => entry.method === Suite.Api.MethodPost && entry.url === Suite.Api.RegenTarynPath));
    assert.equal(chatEl.querySelector(Suite.Selector.InlineEditor), null);
    assert.equal(chatEl.scrollTop, Suite.PreservedScrollTop);

    const tarynStreamingCard = findBeatCard(chatEl, Suite.BeatIds.Taryn);
    assert.equal(tarynStreamingCard.classList.contains(Suite.Selector.TurnCardRegenerating.slice(Suite.DefaultSlice)), true);
    assert.equal(tarynStreamingCard.querySelector(Suite.Selector.BeatRegeneratingStatus).textContent, Suite.Label.RegeneratingStatus);
    assert.equal(findRegenerateReplyButton(tarynStreamingCard).disabled, true);
    assert.equal(findButton(tarynStreamingCard, Suite.Label.Edit).disabled, true);
    assert.equal(findButton(chatEl, Suite.Label.TweakImage).disabled, true);
    assert.equal(chatEl.querySelector(Suite.Selector.TurnActions), null);

    activeStream.push(Suite.SseEvent.Phase, {
      phase: Suite.PhaseType.Replying,
      name: Suite.TarynName,
      slug: Suite.TarynSlug,
      targetBeatId: Suite.BeatIds.Taryn,
    });
    await flushMicrotasks();
    assert.equal(
      findBeatCard(chatEl, Suite.BeatIds.Taryn).querySelector(Suite.Selector.BeatRegeneratingStatus).textContent,
      Suite.Label.TarynReplyingStatus,
    );

    activeStream.push(Suite.SseEvent.BeatDelta, {
      beatIndex: Suite.One,
      speakerType: Suite.SpeakerCharacter,
      slug: Suite.TarynSlug,
      speakerName: Suite.TarynName,
      delta: Suite.Prose.GlitchChunk,
      targetBeatId: Suite.BeatIds.Taryn,
    });
    await flushMicrotasks();
    assert.ok(
      findBeatCard(chatEl, Suite.BeatIds.Taryn).textContent.includes(Suite.Prose.GlitchChunk),
    );

    activeStream.push(Suite.SseEvent.BeatReset, {
      beatIndex: Suite.One,
      targetBeatId: Suite.BeatIds.Taryn,
    });
    await flushMicrotasks();
    const afterResetCard = findBeatCard(chatEl, Suite.BeatIds.Taryn);
    assert.equal(afterResetCard.textContent.includes(Suite.Prose.GlitchChunk), false);
    assert.equal(afterResetCard.querySelector(Suite.Selector.BeatRegeneratingStatus).textContent, Suite.Label.RetryingStatus);

    activeStream.push(Suite.SseEvent.BeatDelta, {
      beatIndex: Suite.One,
      speakerType: Suite.SpeakerCharacter,
      slug: Suite.TarynSlug,
      speakerName: Suite.TarynName,
      delta: Suite.Prose.RecoveredChunkOne,
      targetBeatId: Suite.BeatIds.Taryn,
    });
    activeStream.push(Suite.SseEvent.BeatDelta, {
      beatIndex: Suite.One,
      speakerType: Suite.SpeakerCharacter,
      slug: Suite.TarynSlug,
      speakerName: Suite.TarynName,
      delta: Suite.Prose.RecoveredChunkTwo,
      targetBeatId: Suite.BeatIds.Taryn,
    });
    await flushMicrotasks();

    const earlierCard = findBeatCard(chatEl, Suite.BeatIds.OldTaryn);
    await earlierCard.querySelector(Suite.Selector.ThoughtsToggle).dispatchEvent(Suite.Event.Click);
    const tarynAfterRerender = findBeatCard(chatEl, Suite.BeatIds.Taryn);
    assert.equal(tarynAfterRerender.classList.contains(Suite.Selector.TurnCardRegenerating.slice(Suite.DefaultSlice)), true);
    assert.ok(tarynAfterRerender.textContent.includes(Suite.Prose.RecoveredFull));

    activeStream.push(Suite.SseEvent.Warning, {
      stage: Suite.Prose.WarningStage,
      message: Suite.Prose.WarningMessage,
    });
    await flushMicrotasks();
    const warningAlert = composerEl.querySelector(Suite.Selector.InlineAlert);
    assert.equal(warningAlert.classList.contains(Suite.Class.IsWarning), true);
    assert.ok(warningAlert.textContent.includes(Suite.Prose.WarningMessage));

    const updatedAssistantTurn = {
      ...initialTurns[Suite.Three],
      beats: [
        initialTurns[Suite.Three].beats[Suite.Zero],
        {
          ...initialTurns[Suite.Three].beats[Suite.One],
          text: Suite.Prose.RecoveredFull,
        },
        initialTurns[Suite.Three].beats[Suite.Two],
      ],
    };
    activeStream.push(Suite.SseEvent.Committed, {
      userTurn: initialTurns[Suite.Two],
      assistantTurn: updatedAssistantTurn,
      sceneState: buildCampaign().sceneState,
      hooks: [],
    });
    activeStream.push(Suite.SseEvent.Done, {
      sceneState: buildCampaign().sceneState,
      bookkeepingPending: false,
    });
    activeStream.close();
    await regenPromise;
    await waitUntil(() => {
      const card = findBeatCard(chatEl, Suite.BeatIds.Taryn);
      return card !== null && !card.classList.contains(Suite.Selector.TurnCardRegenerating.slice(Suite.DefaultSlice)) && !findRegenerateReplyButton(card).disabled;
    });

    const committedTarynCard = findBeatCard(chatEl, Suite.BeatIds.Taryn);
    const committedLysandraCard = findBeatCard(chatEl, Suite.BeatIds.Lysandra);
    assert.equal(committedTarynCard.classList.contains(Suite.Selector.TurnCardRegenerating.slice(Suite.DefaultSlice)), false);
    assert.ok(committedTarynCard.textContent.includes(Suite.Prose.RecoveredFull));
    assert.ok(committedLysandraCard.textContent.includes(Suite.Prose.LysandraText));
    assert.notEqual(chatEl.querySelector(Suite.Selector.SceneImageCard), null);
    assert.equal(findRegenerateReplyButton(committedTarynCard).disabled, false);
    assert.equal(findButton(committedTarynCard, Suite.Label.Edit).disabled, false);
    assert.equal(findButton(chatEl, Suite.Label.TweakImage).disabled, false);
    assert.notEqual(chatEl.querySelector(Suite.Selector.TurnActions), null);

    app.destroy();
  });

  it('marks walk-ons before and after Narrator with turn-card-replacing and renders multi-segment Narrator streaming', async () => {
    let activeStream = null;
    const initialTurns = [
      {
        id: Suite.TurnIds.UserOne,
        seq: Suite.One,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleUser,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.UserOne,
            speakerType: Suite.SpeakerPlayer,
            characterId: Suite.FrostId,
            speakerName: Suite.FrostName,
            text: Suite.Prose.PlayerAsk,
          },
        ],
      },
      {
        id: Suite.TurnIds.AssistantOne,
        seq: Suite.Two,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleAssistant,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.WalkOnBefore,
            speakerType: Suite.SpeakerCharacter,
            characterId: null,
            speakerName: Suite.WalkOnBeforeName,
            text: Suite.Prose.WalkOnBeforeText,
          },
          {
            id: Suite.BeatIds.Narrator,
            speakerType: Suite.SpeakerNarrator,
            characterId: null,
            speakerName: Suite.NarratorName,
            text: Suite.Prose.NarratorText,
          },
          {
            id: Suite.BeatIds.WalkOnAfter,
            speakerType: Suite.SpeakerCharacter,
            characterId: null,
            speakerName: Suite.WalkOnAfterName,
            text: Suite.Prose.WalkOnAfterText,
          },
          {
            id: Suite.BeatIds.Taryn,
            speakerType: Suite.SpeakerCharacter,
            characterId: Suite.TarynId,
            speakerName: Suite.TarynName,
            text: Suite.Prose.TarynText,
          },
        ],
      },
    ];

    const { rootElement, app, requests } = await mountWorldsAppWithTurns({
      turns: initialTurns,
      onBeatRegenerate: ({ signal }) => {
        activeStream = createControlledSseResponse(signal);
        return activeStream.response;
      },
    });

    const chatEl = rootElement.querySelector(Suite.RootSelector.ChatView);
    const narratorCard = findBeatCard(chatEl, Suite.BeatIds.Narrator);
    const regenPromise = findRegenerateReplyButton(narratorCard).dispatchEvent(Suite.Event.Click);
    await flushMicrotasks();

    assert.ok(requests.some((entry) => entry.method === Suite.Api.MethodPost && entry.url === Suite.Api.RegenNarratorPath));

    const walkOnBeforeCard = findBeatCard(chatEl, Suite.BeatIds.WalkOnBefore);
    const walkOnAfterCard = findBeatCard(chatEl, Suite.BeatIds.WalkOnAfter);
    const tarynCard = findBeatCard(chatEl, Suite.BeatIds.Taryn);
    const streamingNarratorCard = findBeatCard(chatEl, Suite.BeatIds.Narrator);

    assert.equal(streamingNarratorCard.classList.contains(Suite.Selector.TurnCardRegenerating.slice(Suite.DefaultSlice)), true);
    assert.equal(walkOnBeforeCard.classList.contains(Suite.Selector.TurnCardReplacing.slice(Suite.DefaultSlice)), true);
    assert.equal(walkOnAfterCard.classList.contains(Suite.Selector.TurnCardReplacing.slice(Suite.DefaultSlice)), true);
    assert.equal(tarynCard.classList.contains(Suite.Selector.TurnCardReplacing.slice(Suite.DefaultSlice)), false);

    activeStream.push(Suite.SseEvent.Phase, {
      phase: Suite.PhaseType.Narrating,
      targetBeatId: Suite.BeatIds.Narrator,
    });
    await flushMicrotasks();
    assert.equal(
      findBeatCard(chatEl, Suite.BeatIds.Narrator).querySelector(Suite.Selector.BeatRegeneratingStatus).textContent,
      Suite.Label.NarratorReplyingStatus,
    );

    activeStream.push(Suite.SseEvent.BeatDelta, {
      beatIndex: Suite.Zero,
      speakerType: Suite.SpeakerNarrator,
      slug: Suite.SpeakerNarrator,
      speakerName: Suite.NarratorName,
      delta: Suite.Prose.NewNarratorChunk,
      targetBeatId: Suite.BeatIds.Narrator,
    });
    activeStream.push(Suite.SseEvent.BeatDelta, {
      beatIndex: Suite.One,
      speakerType: Suite.SpeakerCharacter,
      slug: Suite.SpeakerCharacter,
      speakerName: Suite.WalkOnAfterName,
      delta: Suite.Prose.NewWalkOnChunk,
      targetBeatId: Suite.BeatIds.Narrator,
    });
    await flushMicrotasks();

    const multiSegmentCard = findBeatCard(chatEl, Suite.BeatIds.Narrator);
    const segmentSpeakers = multiSegmentCard.querySelectorAll(Suite.Selector.BeatSpeaker).map((node) => node.textContent);
    assert.deepEqual(segmentSpeakers, [Suite.NarratorName, Suite.WalkOnAfterName]);
    assert.ok(multiSegmentCard.textContent.includes(Suite.Prose.NewNarratorChunk));
    assert.ok(multiSegmentCard.textContent.includes(Suite.Prose.NewWalkOnChunk));

    const updatedAssistantTurn = {
      ...initialTurns[Suite.One],
      beats: [
        {
          id: Suite.BeatIds.Narrator,
          speakerType: Suite.SpeakerNarrator,
          characterId: null,
          speakerName: Suite.NarratorName,
          text: Suite.Prose.NewNarratorChunk,
        },
        {
          id: Suite.BeatIds.NewWalkOn,
          speakerType: Suite.SpeakerCharacter,
          characterId: null,
          speakerName: Suite.WalkOnAfterName,
          text: Suite.Prose.NewWalkOnChunk,
        },
        initialTurns[Suite.One].beats[Suite.Three],
      ],
    };
    activeStream.push(Suite.SseEvent.Committed, {
      userTurn: initialTurns[Suite.Zero],
      assistantTurn: updatedAssistantTurn,
      sceneState: buildCampaign().sceneState,
      hooks: [],
    });
    activeStream.push(Suite.SseEvent.Done, {
      sceneState: buildCampaign().sceneState,
      bookkeepingPending: false,
    });
    activeStream.close();
    await regenPromise;
    await waitUntil(() => chatEl.querySelector(Suite.Selector.TurnCardRegenerating) === null);

    assert.equal(chatEl.querySelector(Suite.Selector.TurnCardReplacing), null);
    assert.equal(chatEl.querySelector(Suite.Selector.TurnCardRegenerating), null);
    assert.equal(findBeatCard(chatEl, Suite.BeatIds.WalkOnBefore), null);
    assert.ok(findBeatCard(chatEl, Suite.BeatIds.Narrator).textContent.includes(Suite.Prose.NewNarratorChunk));
    assert.ok(findBeatCard(chatEl, Suite.BeatIds.NewWalkOn).textContent.includes(Suite.Prose.NewWalkOnChunk));
    assert.ok(findBeatCard(chatEl, Suite.BeatIds.Taryn).textContent.includes(Suite.Prose.TarynText));

    app.destroy();
  });

  it('restores original beat intact and surfaces info or error alert on Stop abort and SSE error', async () => {
    let activeStream = null;
    const initialTurns = [
      {
        id: Suite.TurnIds.UserOne,
        seq: Suite.One,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleUser,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.UserOne,
            speakerType: Suite.SpeakerPlayer,
            characterId: Suite.FrostId,
            speakerName: Suite.FrostName,
            text: Suite.Prose.PlayerAsk,
          },
        ],
      },
      {
        id: Suite.TurnIds.AssistantOne,
        seq: Suite.Two,
        sceneNumber: Suite.One,
        role: Suite.TurnRoleAssistant,
        mode: Suite.TurnModeNormal,
        beats: [
          {
            id: Suite.BeatIds.Narrator,
            speakerType: Suite.SpeakerNarrator,
            characterId: null,
            speakerName: Suite.NarratorName,
            text: Suite.Prose.NarratorText,
          },
          {
            id: Suite.BeatIds.Taryn,
            speakerType: Suite.SpeakerCharacter,
            characterId: Suite.TarynId,
            speakerName: Suite.TarynName,
            text: Suite.Prose.TarynText,
          },
        ],
      },
    ];

    const { rootElement, app } = await mountWorldsAppWithTurns({
      turns: initialTurns,
      onBeatRegenerate: ({ signal }) => {
        activeStream = createControlledSseResponse(signal);
        return activeStream.response;
      },
    });

    const chatEl = rootElement.querySelector(Suite.RootSelector.ChatView);
    const composerEl = rootElement.querySelector(Suite.RootSelector.ComposerBar);

    const tarynCardFirst = findBeatCard(chatEl, Suite.BeatIds.Taryn);
    const abortPromise = findRegenerateReplyButton(tarynCardFirst).dispatchEvent(Suite.Event.Click);
    await flushMicrotasks();

    activeStream.push(Suite.SseEvent.BeatDelta, {
      beatIndex: Suite.One,
      speakerType: Suite.SpeakerCharacter,
      slug: Suite.TarynSlug,
      speakerName: Suite.TarynName,
      delta: Suite.Prose.PartialAbortChunk,
      targetBeatId: Suite.BeatIds.Taryn,
    });
    await flushMicrotasks();

    await findButton(composerEl, Suite.Label.Stop).dispatchEvent(Suite.Event.Click);
    await abortPromise;
    await waitUntil(() => {
      const card = findBeatCard(chatEl, Suite.BeatIds.Taryn);
      return card !== null && !card.classList.contains(Suite.Selector.TurnCardRegenerating.slice(Suite.DefaultSlice)) && !findRegenerateReplyButton(card).disabled;
    });

    const restoredAfterAbort = findBeatCard(chatEl, Suite.BeatIds.Taryn);
    assert.equal(restoredAfterAbort.classList.contains(Suite.Selector.TurnCardRegenerating.slice(Suite.DefaultSlice)), false);
    assert.ok(restoredAfterAbort.textContent.includes(Suite.Prose.TarynText));
    assert.equal(restoredAfterAbort.textContent.includes(Suite.Prose.PartialAbortChunk), false);
    assert.equal(findRegenerateReplyButton(restoredAfterAbort).disabled, false);
    const abortAlert = composerEl.querySelector(Suite.Selector.InlineAlert);
    assert.equal(abortAlert.classList.contains(Suite.Class.Hidden), false);
    assert.equal(abortAlert.textContent, Suite.Label.BeatStoppedAlert);

    const errorPromise = findRegenerateReplyButton(restoredAfterAbort).dispatchEvent(Suite.Event.Click);
    await flushMicrotasks();

    activeStream.push(Suite.SseEvent.BeatDelta, {
      beatIndex: Suite.One,
      speakerType: Suite.SpeakerCharacter,
      slug: Suite.TarynSlug,
      speakerName: Suite.TarynName,
      delta: Suite.Prose.PartialAbortChunk,
      targetBeatId: Suite.BeatIds.Taryn,
    });
    activeStream.push(Suite.SseEvent.Error, {
      message: Suite.Prose.SseErrorMessage,
    });
    activeStream.close();
    await errorPromise;
    await waitUntil(() => {
      const card = findBeatCard(chatEl, Suite.BeatIds.Taryn);
      return card !== null && !card.classList.contains(Suite.Selector.TurnCardRegenerating.slice(Suite.DefaultSlice)) && !findRegenerateReplyButton(card).disabled;
    });

    const restoredAfterError = findBeatCard(chatEl, Suite.BeatIds.Taryn);
    assert.equal(restoredAfterError.classList.contains(Suite.Selector.TurnCardRegenerating.slice(Suite.DefaultSlice)), false);
    assert.ok(restoredAfterError.textContent.includes(Suite.Prose.TarynText));
    assert.equal(restoredAfterError.textContent.includes(Suite.Prose.PartialAbortChunk), false);
    assert.equal(findRegenerateReplyButton(restoredAfterError).disabled, false);
    const errorAlert = composerEl.querySelector(Suite.Selector.InlineAlert);
    assert.equal(errorAlert.classList.contains(Suite.Class.IsDanger), true);
    assert.ok(errorAlert.textContent.includes(Suite.Prose.SseErrorMessage));

    app.destroy();
  });
});
