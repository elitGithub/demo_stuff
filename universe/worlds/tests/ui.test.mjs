import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsApp } from '../public/app.mjs';
import { BeatTextFormatter } from '../public/components/BeatTextFormatter.mjs';
import { CampaignModal } from '../public/components/CampaignModal.mjs';
import { CharacterModal } from '../public/components/CharacterModal.mjs';
import { ChatView } from '../public/components/ChatView.mjs';
import { ComposerBar } from '../public/components/ComposerBar.mjs';
import { ConfirmModal } from '../public/components/ConfirmModal.mjs';
import { InspectorDrawer } from '../public/components/InspectorDrawer.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { Security } from '../src/http/Security.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { WorldsServer } from '../src/server.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { FindingKind } from '../src/store/enums/FindingKind.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const PublicDirPath = path.resolve(import.meta.dirname, '..', 'public');

const UiConstants = Object.freeze({
  PhaseLabel: Object.freeze({
    Directing: 'Directing...',
    DirectorDone: 'Scene planned...',
    Narrating: 'Narrating...',
    Replying: 'Replying...',
    StreamingHeader: 'Replying...',
    RegeneratingHeader: 'Regenerating reply...',
  }),
  SceneStyleLabel: Object.freeze({
    Automatic: 'Automatic',
    ActiveNone: 'Active style: None',
    ActiveCombat: 'Active style: Combat',
    ActiveCombatPinned: 'Active style: Combat (pinned)',
    ActiveBanterPinned: 'Active style: Banter (pinned)',
  }),
  SettingsText: Object.freeze({
    NarratorModelLabel: 'Narrator model',
    OldComposerModelLabel: 'Composer model',
    MaxRepliesLabel: 'Replies per character per turn',
    ReplyReserveLabel: 'Reply length cap (tokens)',
    SceneStylesHeading: 'Scene styles',
    SavingStatus: 'Saving...',
    SavedSuccess: 'Settings saved.',
  }),
  ThoughtsText: Object.freeze({
    ButtonLabel: 'Thoughts',
    TogglePrefix: 'beat-thoughts-toggle-',
    PanelPrefix: 'beat-thoughts-panel-',
  }),
  HttpMethod: Object.freeze({
    Put: 'PUT',
  }),
  HttpHeader: Object.freeze({
    ContentType: 'content-type',
  }),
  ContentType: Object.freeze({
    Sse: 'text/event-stream',
  }),
  ModelFinishReason: Object.freeze({
    Stop: 'stop',
  }),
  HealthStatus: Object.freeze({
    Ok: 'ok',
  }),
  SyncStatus: Object.freeze({
    LocalOnly: 'local_only',
  }),
  MemorySection: Object.freeze({
    Subjects: 'subjects',
  }),
  SseEvent: Object.freeze({
    Phase: 'phase',
    Done: 'done',
  }),
  DrawerTab: Object.freeze({
    Scene: 'Scene',
    Settings: 'Settings',
  }),
  CampaignId: Object.freeze({
    First: 'camp-1',
    Second: 'camp-2',
  }),
  CampaignTitle: Object.freeze({
    Second: 'Second',
  }),
  AriaAttribute: Object.freeze({
    Expanded: 'aria-expanded',
    True: 'true',
    False: 'false',
  }),
  PinTestText: Object.freeze({
    CampaignAError: 'Campaign A pin update failed.',
    TurnId: 'turn-camp-1',
    BeatId: 'beat-camp-1',
    SpeakerName: 'Lize',
    BeatText: 'Watch the pier.',
    BeatThoughts: 'Keep watch quietly.',
    TurnRawText: 'Watch the pier.',
  }),
  DefaultLocalDirName: 'local',
  DefaultDbName: 'worlds.sqlite',
  DefaultSecretsName: 'secrets.json',
  DefaultSyncStateName: 'sync-state.json',
  DefaultConflictsName: 'conflicts',
  TempPrefix: 'worlds-ui-task8-',
});

/**
 * @param {string} directoryPath
 * @returns {Array<string>}
 */
function listFilesRecursively(directoryPath) {
  const results = [];
  const entries = fs.readdirSync(directoryPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(directoryPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursively(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

/**
 * @returns {{documentRef: object, createRootShell: () => object}}
 */
function createFakeDomEnvironment() {
  let focusedElement = null;
  const scrollLog = [];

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
      return new Set(raw.length > 0 ? raw.split(/\s+/) : []);
    }

    /**
     * @param {Set<string>} tokens
     * @returns {void}
     */
    #writeTokens(tokens) {
      this.#element.className = [...tokens].join(' ');
    }

    /**
     * @param {...string} names
     * @returns {void}
     */
    add(...names) {
      const tokens = this.#readTokens();
      for (const name of names) {
        if (typeof name === 'string' && name.length > 0) {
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
    #textContent = '';
    #className = '';
    #classList;

    /**
     * @param {string} tagName
     */
    constructor(tagName) {
      this.#tagName = String(tagName).toUpperCase();
      this.#classList = new FakeClassList(this);
      this.id = '';
      this.parentNode = null;
      this.type = FakeElement.defaultTypeFor(this.#tagName);
      this.value = '';
      this.checked = false;
      this.disabled = false;
      this.required = false;
      this.noValidate = false;
      this.placeholder = '';
      this.autocomplete = '';
      this.rows = 0;
      this.min = '';
      this.step = '';
      this.maxLength = 0;
      this.pattern = '';
      this.scrollTop = 0;
      this.scrollHeight = 100;
      this.selectionStart = 0;
      this.selectionEnd = 0;
    }

    /**
     * @param {string} upperTagName
     * @returns {string}
     */
    static defaultTypeFor(upperTagName) {
      const defaultTypes = { INPUT: 'text', BUTTON: 'submit', SELECT: 'select-one', TEXTAREA: 'textarea' };
      return defaultTypes[upperTagName] ?? '';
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
      this.#attributes.set('class', this.#className);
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
      if (this.#children.length === 0) {
        return this.#textContent;
      }
      return this.#children.map((child) => child.textContent).join('');
    }

    /**
     * @param {string} nextText
     */
    set textContent(nextText) {
      for (const child of this.#children) {
        child.parentNode = null;
      }
      this.#children = [];
      this.#textContent = nextText === null || nextText === undefined ? '' : String(nextText);
    }

    /**
     * @returns {never}
     */
    get innerHTML() {
      throw new Error('innerHTML access is forbidden.');
    }

    /**
     * @param {string} value
     */
    set innerHTML(value) {
      throw new Error(`innerHTML assignment is forbidden: ${String(value)}`);
    }

    /**
     * @returns {never}
     */
    get outerHTML() {
      throw new Error('outerHTML access is forbidden.');
    }

    /**
     * @param {string} value
     */
    set outerHTML(value) {
      throw new Error(`outerHTML assignment is forbidden: ${String(value)}`);
    }

    /**
     * @returns {never}
     */
    insertAdjacentHTML() {
      throw new Error('insertAdjacentHTML is forbidden.');
    }

    /**
     * @param {string} attrName
     * @param {string} attrValue
     * @returns {void}
     */
    setAttribute(attrName, attrValue) {
      if (String(attrName).toLowerCase() === 'style') {
        throw new Error('Setting inline style attribute is forbidden.');
      }
      const strValue = String(attrValue);
      this.#attributes.set(attrName, strValue);
      if (attrName === 'id') {
        this.id = strValue;
      } else if (attrName === 'class') {
        this.#className = strValue;
      }
    }

    /**
     * @param {string} attrName
     * @returns {string | null}
     */
    getAttribute(attrName) {
      if (attrName === 'id' && this.id.length > 0) {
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
        if (this.#tagName === 'SELECT' && this.#children.length === 1 && !this.value) {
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
      this.#textContent = '';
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
     * @param {object} scrollOptions
     * @returns {void}
     */
    scrollIntoView(scrollOptions) {
      scrollLog.push({ element: this, options: scrollOptions });
    }

    /**
     * @param {number} rangeStart
     * @param {number} rangeEnd
     * @returns {void}
     * @throws {Error}
     */
    setSelectionRange(rangeStart, rangeEnd) {
      if (this.#tagName !== 'TEXTAREA' && !['text', 'search', 'password', 'url', 'tel'].includes(this.type)) {
        throw new Error(`InvalidStateError: setSelectionRange is not supported on ${this.#tagName} ${this.type}.`);
      }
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
     */
    querySelector(selector) {
      const matches = this.querySelectorAll(selector);
      return matches[0] ?? null;
    }

    /**
     * @param {string} selector
     * @returns {Array<FakeElement>}
     */
    querySelectorAll(selector) {
      const found = [];
      /**
       * @param {FakeElement} node
       * @returns {void}
       * @throws {Error}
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
    if (selector.startsWith('#')) {
      if (!/^#[A-Za-z_-][A-Za-z0-9_-]*$/.test(selector)) {
        throw new SyntaxError(`'${selector}' is not a valid selector.`);
      }
      return element.id === selector.slice(1);
    }
    if (selector.startsWith('.')) {
      return element.classList.contains(selector.slice(1));
    }
    const metaMatch = /^meta\[name="([^"]+)"\]$/.exec(selector);
    if (metaMatch !== null) {
      return element.tagName === 'META' && element.getAttribute('name') === metaMatch[1];
    }
    return element.tagName === selector.toUpperCase();
  }

  const docListeners = new Map();
  const metaTag = new FakeElement('meta');
  metaTag.setAttribute('name', 'worlds-csrf');
  metaTag.setAttribute('content', 'test-csrf-token-hex');

  const bodyElement = new FakeElement('body');

  const documentRef = {
    body: bodyElement,
    scrollLog,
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
     * @param {string} keyName
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async dispatchKeydown(keyName) {
      const handlers = [...(docListeners.get('keydown') ?? [])];
      for (const handler of handlers) {
        await handler({
          key: keyName,
          /**
           * @returns {void}
           */
          preventDefault() {},
        });
      }
    },
    /**
     * @param {string} eventType
     * @returns {number}
     */
    getDocumentListenerCount(eventType) {
      return (docListeners.get(eventType) ?? []).length;
    },
    /**
     * @param {string} selector
     * @returns {FakeElement | null}
     * @throws {SyntaxError}
     */
    querySelector(selector) {
      if (matchesSelector(metaTag, selector)) {
        return metaTag;
      }
      return null;
    },
  };

  /**
   * @returns {FakeElement}
   */
  function createRootShell() {
    const root = new FakeElement('div');
    root.id = 'app';
    const ids = [
      ['select', 'campaign-select'],
      ['button', 'load-more-campaigns-btn'],
      ['button', 'new-campaign-btn'],
      ['button', 'edit-campaign-btn'],
      ['button', 'scene-pill'],
      ['span', 'spend-badge'],
      ['span', 'sync-badge'],
      ['button', 'sync-save-btn'],
      ['button', 'inspector-toggle-btn'],
      ['span', 'findings-badge'],
      ['div', 'spend-warning-banner'],
      ['div', 'global-status-banner'],
      ['section', 'chat-view'],
      ['section', 'composer-bar'],
      ['div', 'drawer-backdrop'],
      ['aside', 'inspector-drawer'],
      ['div', 'modal-root'],
    ];
    for (const [tag, elementId] of ids) {
      const node = new FakeElement(tag);
      node.id = elementId;
      root.append(node);
    }
    bodyElement.append(root);
    return root;
  }

  return { documentRef, createRootShell };
}

/**
 * @param {object} rootElement
 * @returns {Array<string>}
 */
function findAllButtonLabels(rootElement) {
  return rootElement.querySelectorAll('button').map((btn) => btn.textContent);
}

/**
 * @param {object} root
 * @param {string} label
 * @returns {object}
 * @throws {Error}
 */
function findButton(root, label) {
  const button = root.querySelectorAll('button').find((candidate) => candidate.textContent === label);
  if (button === undefined) {
    throw new Error(`Button "${label}" not found.`);
  }
  return button;
}

/**
 * @param {() => boolean} predicate
 * @param {number} [timeoutMs]
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function waitUntil(predicate, timeoutMs = 2000) {
  const deadlineMs = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() >= deadlineMs) {
      throw new Error('Timed out waiting for the condition.');
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

/**
 * @returns {{promise: Promise<any>, resolve: (value: any) => void}}
 */
function createDeferred() {
  const deferred = {};
  deferred.promise = new Promise((resolve) => {
    deferred.resolve = resolve;
  });
  return deferred;
}

/**
 * @param {number} status
 * @param {unknown} body
 * @returns {Response}
 */
function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

/**
 * @param {Promise<any>} pending
 * @param {AbortSignal | undefined} signal
 * @returns {Promise<any>}
 * @throws {Error}
 */
function awaitUnlessAborted(pending, signal) {
  if (signal === undefined) {
    return pending;
  }
  return new Promise((resolve, reject) => {
    const abortError = new Error('The operation was aborted.');
    abortError.name = 'AbortError';
    if (signal.aborted) {
      reject(abortError);
      return;
    }
    signal.addEventListener('abort', () => reject(abortError), { once: true });
    pending.then(resolve, reject);
  });
}

/**
 * @param {number} count
 * @param {{fetchedAt?: string | null, stale?: boolean, warning?: string | null}} [options]
 * @returns {{defaults: Record<string, string>, openrouter: Array<object>, fetchedAt: string | null, stale: boolean, warning: string | null}}
 */
function buildCatalog(count, { fetchedAt = '2026-11-25T12:00:00.000Z', stale = false, warning = null } = {}) {
  const openrouter = [];
  for (let index = 0; index < count; index += 1) {
    openrouter.push({
      id: `vendor/model-${String(index).padStart(3, '0')}`,
      name: `Model ${index}`,
      contextLength: 32768,
      promptCostPerMillion: 0.3,
      completionCostPerMillion: 0.5,
      isModerated: false,
      supportsStructuredOutput: true,
      providerCount: 1,
    });
  }
  return {
    defaults: {
      director: 'vendor/model-000',
      composer: 'vendor/model-000',
      main: 'vendor/model-000',
      recurring: 'vendor/model-000',
      scribe: 'vendor/model-000',
    },
    openrouter,
    fetchedAt,
    stale,
    warning,
  };
}

/**
 * @returns {object}
 */
function buildBrowserSettings() {
  return {
    models: {
      director: 'vendor/model-001',
      composer: 'vendor/model-002',
      main: 'vendor/model-003',
      recurring: 'vendor/model-004',
      scribe: 'vendor/model-005',
    },
    sceneStyles: { ...SceneStyle.Defaults },
    publicOdds: 8,
    privateOdds: 30,
    scribeInterval: 1,
    pedantEnabled: true,
    dailyWarnUsd: null,
    maxRepliesPerCharacter: 1,
    replyReserve: 3000,
    apiKey: { configured: true, source: 'env' },
  };
}

/**
 * @param {Record<string, string | Array<string>>} [overrides]
 * @returns {Record<string, string | Array<string> | Record<string, string>>}
 */
function buildCard(overrides = {}) {
  return {
    age: '',
    hair: '',
    eyes: '',
    height: '',
    body: '',
    face: '',
    features: '',
    traits: '',
    habits: '',
    behavior: '',
    likes: '',
    dislikes: '',
    sexualityOrientation: '',
    sexualityKinks: '',
    sexualityLikes: '',
    sexualityDislikes: '',
    speakingStyle: '',
    speakingQuirks: '',
    personalitySummary: '',
    scenario: '',
    characterNote: '',
    speechExamples: [],
    filedFactIds: {},
    ...overrides,
  };
}

/**
 * @param {{card?: Record<string, string | Array<string>>, bookHints?: Record<string, string>, id?: string, name?: string, slug?: string}} [options]
 * @returns {object}
 */
function buildCharacter({ card = {}, bookHints = {}, id = 'char-1', name = 'Maya', slug = 'maya' } = {}) {
  return {
    id,
    slug,
    name,
    aliases: [],
    tier: 'main',
    isPlayer: false,
    archived: false,
    modelOverride: null,
    avatarToken: 'slate',
    avatarInitials: 'MA',
    card: buildCard(card),
    bookHints,
  };
}

/**
 * @param {Array<object>} items
 * @returns {{items: Array<object>, total: number, nextCursor: null}}
 */
function buildPage(items) {
  return { items, total: items.length, nextCursor: null };
}

const BrowserCampaign = Object.freeze({
  id: 'camp-1',
  title: 'Harbor Nights',
  premise: '',
  playerCharacterId: null,
  sceneState: Object.freeze({
    sceneNumber: 1,
    day: 1,
    timeLabel: 'Morning',
    location: 'Harbor Pier',
    sceneType: 'public',
    presentIds: [],
    remoteIds: [],
    offscreenNotes: {},
    activeWalkOns: [],
  }),
});

const StatusCases = Object.freeze([
  {
    catalog: buildCatalog(2),
    expectedText: 'OpenRouter models: 2 · Cached 2026-11-25T12:00:00.000Z',
  },
  {
    catalog: buildCatalog(2, { stale: true, warning: 'OpenRouter models catalog returned HTTP 503. Showing cached OpenRouter catalog.' }),
    expectedText: 'OpenRouter models: 2 (stale cache · 2026-11-25T12:00:00.000Z)',
  },
  {
    catalog: buildCatalog(0, { fetchedAt: null, stale: true, warning: 'OpenRouter models catalog returned HTTP 503.' }),
    expectedText: 'OpenRouter models: 0 (unavailable)',
  },
]);

/**
 * @param {object} root
 * @returns {Array<string>}
 */
function listMetaTexts(root) {
  return root.querySelectorAll('.item-meta').map((element) => element.textContent);
}

/**
 * @param {object} root
 * @param {string} levelClass
 * @returns {Array<string>}
 */
function listAlertTexts(root, levelClass) {
  return root
    .querySelectorAll('.inline-alert')
    .filter((element) => element.classList.contains(levelClass))
    .map((element) => element.textContent);
}

/**
 * @param {{catalogHandler?: (request: object) => Promise<{status: number, body: object}> | {status: number, body: object}, refreshHandler?: (request: object) => Promise<{status: number, body: object}> | {status: number, body: object}, settingsPutHandler?: (request: object) => {status: number, body: object}, campaignPatchHandler?: (request: object) => Promise<{status: number, body: object}> | {status: number, body: object}, characterHandler?: (request: object) => {status: number, body: object}, characterGetHandler?: (request: object) => Promise<{status: number, body: object}> | {status: number, body: object}, castItems?: Array<object>, secondCampaign?: boolean, secondCastItems?: Array<object>, turnsByCampaign?: Record<string, Array<object>> | null, ignoreAbortForModels?: boolean, routeOverride?: ((request: object) => Promise<{status: number, body: object} | null> | {status: number, body: object} | null) | null, ignoreAbortForOverride?: boolean}} [options]
 * @returns {{app: WorldsApp, shell: object, documentRef: object, requests: Array<object>, unexpected: Array<string>}}
 * @throws {TypeError}
 */
function createBrowserHarness({
  catalogHandler = () => ({ status: 200, body: buildCatalog(2) }),
  refreshHandler = () => ({ status: 200, body: buildCatalog(2) }),
  settingsPutHandler = (request) => ({ status: 200, body: { ...request.body, warnings: [] } }),
  campaignPatchHandler = null,
  characterHandler = (request) => ({ status: 200, body: { id: 'char-1', slug: 'maya', name: 'Maya', isPlayer: false, warnings: [], ...request.body } }),
  characterGetHandler = () => ({ status: 200, body: buildCharacter() }),
  castItems = [],
  secondCampaign = false,
  secondCastItems = [],
  turnsByCampaign = null,
  ignoreAbortForModels = false,
  routeOverride = null,
  ignoreAbortForOverride = false,
} = {}) {
  const { documentRef, createRootShell } = createFakeDomEnvironment();
  const shell = createRootShell();
  const requests = [];
  const unexpected = [];

  const api = new WorldsApi({
    csrfToken: 'ui-test-csrf',
    /**
     * @param {string} url
     * @param {{method: string, headers: Record<string, string>, body?: string, signal?: AbortSignal}} init
     * @returns {Promise<Response>}
     * @throws {Error}
     */
    fetchImpl: async (url, init) => {
      const parsed = new URL(url, 'http://worlds.example');
      const record = {
        method: init.method,
        url,
        path: parsed.pathname,
        headers: init.headers,
        body: init.body === undefined ? null : JSON.parse(init.body),
        search: parsed.searchParams,
        signal: init.signal ?? null,
      };
      requests.push(record);
      const routeKey = `${record.method} ${record.path}`;
      if (routeOverride !== null) {
        const overrideSignal = ignoreAbortForOverride ? undefined : init.signal;
        const overridden = await awaitUnlessAborted(Promise.resolve(routeOverride(record)), overrideSignal);
        if (overridden !== null) {
          return jsonResponse(overridden.status, overridden.body);
        }
      }
      const modelsSignal = ignoreAbortForModels ? undefined : init.signal;
      if (routeKey === 'GET /api/models') {
        const answer = await awaitUnlessAborted(Promise.resolve(catalogHandler(record)), modelsSignal);
        return jsonResponse(answer.status, answer.body);
      }
      if (routeKey === 'POST /api/models/refresh') {
        const answer = await awaitUnlessAborted(Promise.resolve(refreshHandler(record)), modelsSignal);
        return jsonResponse(answer.status, answer.body);
      }
      if (routeKey === 'GET /api/health') {
        return jsonResponse(200, { status: 'ok', sync: { status: 'local_only', mode: 'local_only' }, dailySpend: { totalUsd: 0, unpricedCount: 0 } });
      }
      if (routeKey === 'GET /api/settings') {
        return jsonResponse(200, buildBrowserSettings());
      }
      if (routeKey === 'PUT /api/settings') {
        const answer = settingsPutHandler(record);
        return jsonResponse(answer.status, answer.body);
      }
      if (routeKey === 'GET /api/campaigns') {
        return jsonResponse(200, buildPage(secondCampaign ? [BrowserCampaign, { ...BrowserCampaign, id: 'camp-2', title: 'Second' }] : [BrowserCampaign]));
      }
      if (campaignPatchHandler !== null && /^PATCH \/api\/campaigns\/camp-[12]$/.test(routeKey)) {
        const answer = await campaignPatchHandler(record);
        return jsonResponse(answer.status, answer.body);
      }
      if (routeKey === 'GET /api/campaigns/camp-1/characters') {
        return jsonResponse(200, buildPage(castItems));
      }
      if (secondCampaign && routeKey === 'GET /api/campaigns/camp-2/characters') {
        return jsonResponse(200, buildPage(secondCastItems));
      }
      if (/^GET \/api\/campaigns\/camp-1\/characters\/char-\d+$/.test(routeKey)) {
        const answer = await characterGetHandler(record);
        return jsonResponse(answer.status, answer.body);
      }
      const turnsMatch = /^GET \/api\/campaigns\/(camp-[12])\/turns$/.exec(routeKey);
      if (turnsMatch !== null) {
        const turnItems = turnsByCampaign !== null ? (turnsByCampaign[turnsMatch[1]] ?? []) : [];
        return jsonResponse(200, buildPage(turnItems));
      }
      if (/^GET \/api\/campaigns\/camp-[12]\/findings$/.test(routeKey)) {
        return jsonResponse(200, buildPage([]));
      }
      if (/^GET \/api\/campaigns\/camp-[12]\/memory$/.test(routeKey)) {
        return jsonResponse(200, {
          ...buildPage([]),
          section: 'subjects',
          dirty: false,
          lastTurnSeq: 0,
          turnsSinceScribe: 0,
          counts: { subjects: 0, facts: 0, relations: 0, threads: 0, rulings: 0 },
        });
      }
      if (routeKey === 'POST /api/campaigns/camp-1/characters' || routeKey === 'PATCH /api/campaigns/camp-1/characters/char-1') {
        const answer = characterHandler(record);
        return jsonResponse(answer.status, answer.body);
      }
      unexpected.push(routeKey);
      return jsonResponse(404, { error: `Unexpected request ${routeKey}` });
    },
  });

  const app = new WorldsApp({ api, rootElement: shell, documentRef });
  return { app, shell, documentRef, requests, unexpected };
}

/**
 * @param {{character?: object | null, catalog?: object}} [options]
 * @returns {{modal: CharacterModal, modalRoot: object, documentRef: object, shell: object, savedPayloads: Array<object>}}
 * @throws {TypeError}
 */
function createModalHarness({ character = null, catalog = buildCatalog(2) } = {}) {
  const { documentRef, createRootShell } = createFakeDomEnvironment();
  const shell = createRootShell();
  const modalRoot = shell.querySelector('#modal-root');
  const savedPayloads = [];
  const modal = new CharacterModal({
    modalRoot,
    documentRef,
    onSave: async (payload) => {
      savedPayloads.push(payload);
    },
  });
  modal.open({ character, modelCatalog: catalog, onRefreshModels: async () => {} });
  return { modal, modalRoot, documentRef, shell, savedPayloads };
}

/**
 * @param {object} root
 * @param {string} selector
 * @returns {Array<string>}
 * @throws {TypeError}
 */
function listOptionValues(root, selector) {
  return root
    .querySelector(selector)
    .querySelectorAll('option')
    .map((option) => option.value)
    .filter((value) => value.length > 0);
}

/**
 * @returns {{drawer: InspectorDrawer, drawerEl: object, documentRef: object, shell: object}}
 * @throws {TypeError}
 */
function createDrawerHarness() {
  const { documentRef, createRootShell } = createFakeDomEnvironment();
  const shell = createRootShell();
  const drawerEl = shell.querySelector('#inspector-drawer');
  const drawer = new InspectorDrawer({
    drawerElement: drawerEl,
    backdropElement: shell.querySelector('#drawer-backdrop'),
    documentRef,
    callbacks: {
      onOpenChange: () => {},
      onTabChange: async () => {},
      onSaveSettings: async () => {},
      onRefreshModels: async () => {},
    },
  });
  drawer.setSettings(buildBrowserSettings());
  drawer.setModelCatalog(buildCatalog(2));
  drawer.setTab('settings');
  return { drawer, drawerEl, documentRef, shell };
}

/**
 * @param {string} styleSource
 * @returns {Array<{selector: string, atRules: Array<string>, body: string}>}
 * @throws {Error}
 */
function parseCssRules(styleSource) {
  const cssText = styleSource.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  const frames = [];
  let preludeStart = 0;
  for (let index = 0; index < cssText.length; index += 1) {
    const character = cssText[index];
    if (character === '{') {
      const prelude = cssText.slice(preludeStart, index).trim().replace(/\s+/g, ' ');
      const atRules = frames.filter((frame) => frame.isAtRule).map((frame) => frame.prelude);
      frames.push({ prelude, isAtRule: prelude.startsWith('@'), atRules, bodyStart: index + 1 });
      preludeStart = index + 1;
    } else if (character === '}') {
      if (frames.length === 0) {
        throw new Error(`Unbalanced closing brace at offset ${index}.`);
      }
      const frame = frames.pop();
      if (!frame.isAtRule) {
        rules.push({ selector: frame.prelude, atRules: frame.atRules, body: cssText.slice(frame.bodyStart, index) });
      }
      preludeStart = index + 1;
    } else if (character === ';') {
      preludeStart = index + 1;
    }
  }
  if (frames.length > 0) {
    throw new Error('Unbalanced opening brace at the end of the stylesheet.');
  }
  return rules;
}

describe('Static Screen-Law, Security, and Code-Law Audit across public/**', () => {
  it('verifies zero inline styles, zero raw colors in html/mjs, zero innerHTML, zero emojis, and complete CSS tokens', () => {
    const publicFiles = listFilesRecursively(PublicDirPath);
    const relativePaths = publicFiles.map((filePath) => path.relative(PublicDirPath, filePath));

    assert.deepEqual(relativePaths, [
      'api.mjs',
      'app.mjs',
      'components/BeatTextFormatter.mjs',
      'components/CampaignModal.mjs',
      'components/CharacterModal.mjs',
      'components/ChatView.mjs',
      'components/ComposerBar.mjs',
      'components/ConfirmModal.mjs',
      'components/FocusKeeper.mjs',
      'components/InspectorDrawer.mjs',
      'components/ModelCatalogView.mjs',
      'index.html',
      'styles.css',
    ]);

    const emojiPattern = /\p{Extended_Pictographic}/u;
    const rawHexColorPattern = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/;
    const rawFuncColorPattern = /\b(?:rgba?|hsla?)\s*\(/i;
    const inlineStyleAttrPattern = /\bstyle\s*=/i;
    const domStylePropPattern = /\.style\b/;
    const unsafeDomHtmlPattern = /\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\s*\(|new\s+Function)\b/;

    for (const filePath of publicFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      const relative = path.relative(PublicDirPath, filePath);

      assert.equal(emojiPattern.test(content), false, `Emoji found in ${relative}`);

      if (filePath.endsWith('.html') || filePath.endsWith('.mjs')) {
        assert.equal(inlineStyleAttrPattern.test(content), false, `Inline style= attribute found in ${relative}`);
        assert.equal(domStylePropPattern.test(content), false, `DOM .style property usage found in ${relative}`);
        assert.equal(rawHexColorPattern.test(content), false, `Raw hex color found in ${relative}`);
        assert.equal(rawFuncColorPattern.test(content), false, `Raw rgb/hsl color found in ${relative}`);
      }

      if (filePath.endsWith('.mjs')) {
        assert.equal(unsafeDomHtmlPattern.test(content), false, `Unsafe HTML/eval sink found in ${relative}`);
        assert.equal(/(^|\s)\/\//.test(content), false, `Prose // comment found in ${relative}`);
        const topExports = content.match(/^export\s+/gm) ?? [];
        assert.equal(topExports.length, 1, `Expected exactly 1 top-level export in ${relative}`);
      }
    }

    const indexHtml = fs.readFileSync(path.join(PublicDirPath, 'index.html'), 'utf8');
    assert.ok(indexHtml.includes('<meta name="worlds-csrf" content="__CSRF_TOKEN__">'));
    assert.ok(indexHtml.includes('<link rel="stylesheet" href="/styles.css">'));
    assert.ok(indexHtml.includes('<script type="module" src="/app.mjs"></script>'));

    const stylesCss = fs.readFileSync(path.join(PublicDirPath, 'styles.css'), 'utf8');
    for (const cssRule of parseCssRules(stylesCss)) {
      if (cssRule.selector !== ':root') {
        assert.equal(rawHexColorPattern.test(cssRule.body), false, `Raw hex color outside :root in ${cssRule.selector}`);
        assert.equal(rawFuncColorPattern.test(cssRule.body), false, `Raw rgb/hsl color outside :root in ${cssRule.selector}`);
      }
    }
    for (const requiredClass of [
      '.avatar-sage',
      '.avatar-rose',
      '.avatar-amber',
      '.avatar-slate',
      '.avatar-plum',
      '.avatar-teal',
      '.avatar-indigo',
      '.avatar-coral',
      '.avatar-narrator',
      '.avatar-player',
      '.beat-action',
      '.beat-thoughts-toggle',
      '.beat-thoughts',
      '.scene-style-meta',
      '.scene-style-status',
      '.settings-styles-section',
      '.settings-style-textarea',
      ':focus-visible',
      '@media (prefers-reduced-motion: reduce)',
      '@media (min-width: 960px)',
      '.is-hidden',
      '.is-open',
      '.is-loading',
      '.is-active',
      '.is-warning',
      '.is-danger',
      '.is-dirty',
    ]) {
      assert.ok(stylesCss.includes(requiredClass), `Missing CSS rule ${requiredClass}`);
    }
  });
});

describe('WorldsApi SSE stream parser and CSRF enforcement', () => {
  it('decodes 1-byte split UTF-8, split CRLF, pure CR, multi-line data, and ignores keepalive comments', async () => {
    const rawSsePayload = [
      ': keepalive comment',
      'event: phase',
      'data: {"phase":"narrating"}',
      '',
      'event: beat_delta',
      'data: {"beatIndex":0,',
      'data: "speakerType":"character",',
      'data: "slug":"lize",',
      'data: "speakerName":"Lize",',
      'data: "delta":"Caf\u00e9 \u2014 \u4e16\u754c"}',
      '',
      'event: done',
      'data: {"ok":true}',
      '',
    ].join('\r\n');

    const encodedBytes = new TextEncoder().encode(rawSsePayload);
    const stream = new ReadableStream({
      start(controller) {
        for (let byteIndex = 0; byteIndex < encodedBytes.length; byteIndex += 1) {
          controller.enqueue(encodedBytes.slice(byteIndex, byteIndex + 1));
        }
        controller.close();
      },
    });

    const receivedEvents = [];
    await WorldsApi.consumeSseStream(
      { body: stream },
      {
        onEvent(eventPayload) {
          receivedEvents.push(eventPayload);
        },
      },
    );

    assert.equal(receivedEvents.length, 3);
    assert.deepEqual(receivedEvents[0], { event: 'phase', data: { phase: 'narrating' } });
    assert.deepEqual(receivedEvents[1], {
      event: 'beat_delta',
      data: {
        beatIndex: 0,
        speakerType: 'character',
        slug: 'lize',
        speakerName: 'Lize',
        delta: 'Caf\u00e9 \u2014 \u4e16\u754c',
      },
    });
    assert.deepEqual(receivedEvents[2], { event: 'done', data: { ok: true } });

    const pureCrPayload = 'event: phase\rdata: {"phase":"directing"}\r\revent: done\rdata: {"ok":true}\r\r';
    const crBytes = new TextEncoder().encode(pureCrPayload);
    const crStream = new ReadableStream({
      start(controller) {
        controller.enqueue(crBytes);
        controller.close();
      },
    });
    const crEvents = [];
    await WorldsApi.consumeSseStream({ body: crStream }, { onEvent: (ev) => crEvents.push(ev) });
    assert.equal(crEvents.length, 2);
    assert.equal(crEvents[0].data.phase, 'directing');
  });

  it('throws loudly on SSE error events and cancels reader immediately on AbortSignal', async () => {
    const errorSse = 'event: error\ndata: {"statusCode":502,"message":"Upstream model failure"}\n\n';
    const errorStream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(errorSse));
        controller.close();
      },
    });

    await assert.rejects(
      () => WorldsApi.consumeSseStream({ body: errorStream }, { onEvent: () => {} }),
      (err) => err.message === 'Upstream model failure' && err.statusCode === 502,
    );

    let cancelCalled = false;
    let releaseCalled = false;
    let resolvePendingRead = null;
    const fakeReader = {
      /**
       * @returns {Promise<{done: boolean, value: undefined}>}
       */
      read() {
        return new Promise((resolve) => {
          resolvePendingRead = resolve;
        });
      },
      /**
       * @returns {Promise<void>}
       */
      async cancel() {
        cancelCalled = true;
        if (resolvePendingRead !== null) {
          resolvePendingRead({ done: true, value: undefined });
        }
      },
      /**
       * @returns {void}
       */
      releaseLock() {
        releaseCalled = true;
      },
    };
    const fakeResponse = {
      body: {
        /**
         * @returns {object}
         */
        getReader() {
          return fakeReader;
        },
      },
    };

    const abortController = new AbortController();
    const consumePromise = WorldsApi.consumeSseStream(fakeResponse, {
      onEvent: () => {},
      signal: abortController.signal,
    });
    abortController.abort();

    await assert.rejects(consumePromise, (err) => err.name === 'AbortError');
    assert.equal(cancelCalled, true);
    assert.equal(releaseCalled, true);
  });

  it('enforces X-Worlds-CSRF on mutating requests and rejects missing/placeholder tokens', async () => {
    const uninitApi = new WorldsApi({
      csrfToken: '__CSRF_TOKEN__',
      fetchImpl: async () => new Response('{}', { status: 200 }),
    });
    await assert.rejects(() => uninitApi.createCampaign({ title: 'Test' }), /Missing CSRF token/);

    const observedCalls = [];
    const api = new WorldsApi({
      csrfToken: 'valid-csrf-hex-123',
      fetchImpl: async (url, init) => {
        observedCalls.push({ url, init });
        if (String(url).includes('/turns')) {
          return new Response(JSON.stringify({ error: 'Campaign busy' }), { status: 409 });
        }
        return new Response(JSON.stringify({ id: 'camp-1', title: 'Chronicle' }), { status: 201 });
      },
    });

    const created = await api.createCampaign({ title: 'Chronicle' });
    assert.equal(created.id, 'camp-1');
    assert.equal(observedCalls[0].init.headers['X-Worlds-CSRF'], 'valid-csrf-hex-123');
    assert.equal(observedCalls[0].init.headers['Content-Type'], 'application/json');

    await assert.rejects(
      () => api.runTurn('camp-1', { text: 'Hi', mode: 'normal' }, { onEvent: () => {} }),
      (err) => err.statusCode === 409 && err.message === 'Campaign busy',
    );
  });
});

describe('DOM XSS escaping, Screen-Law button order, and interactive workflows', () => {
  it('renders narration in the pending card as narration-styled text without tags and without HTML injection', () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const chatContainer = shell.querySelector('#chat-view');
    const chatView = new ChatView({
      container: chatContainer,
      documentRef: /** @type {Document} */ (documentRef),
      onLoadEarlier: async () => {},
      onRegenerate: async () => {},
      onSaveEdit: async () => {},
      onRequestDelete: () => {},
    });
    chatView.setCampaignActive(true);

    /**
     * @param {Record<string, unknown>} options
     * @returns {{lines: string[], narration: string[], whole: string, speaker: string}}
     * @throws {Error}
     */
    const preview = (options) => {
      chatView.startStreaming({ userSpeakerType: 'player', userSpeakerName: 'Frost', ...options });
      const card = chatContainer.querySelector('.turn-streaming');
      const textElement = card.querySelector('.beat-text');
      const result = {
        speaker: card.querySelector('.beat-speaker').textContent,
        lines: textElement.querySelectorAll('span').map((span) => span.textContent),
        narration: textElement.querySelectorAll('.beat-narration').map((span) => span.textContent),
        whole: card.textContent,
      };
      chatView.clearStreaming();
      return result;
    };

    const boxed = preview({ userText: 'I look at her.', narrationText: 'Her hair is dyed black.' });
    assert.deepEqual(boxed.lines, ['I look at her.', 'Her hair is dyed black.']);
    assert.deepEqual(boxed.narration, ['Her hair is dyed black.']);

    const typed = preview({ userText: 'I look at her. <narration>Her hair is dyed black.</narration> Then she waits.' });
    assert.deepEqual(typed.lines, ['I look at her.', 'Her hair is dyed black.', 'Then she waits.']);
    assert.deepEqual(typed.narration, ['Her hair is dyed black.']);
    assert.equal(typed.whole.includes('<narration>'), false);
    assert.equal(typed.whole.includes('</narration>'), false);

    const both = preview({ userText: 'Hi <narration>One.</narration>', narrationText: 'Two.' });
    assert.deepEqual(both.narration, ['One.', 'Two.']);
    assert.equal(both.speaker, 'Frost');

    const encounterBox = preview({ mode: 'encounter', userText: '', narrationText: 'Her hair is dyed black.' });
    assert.equal(encounterBox.speaker, 'Frost');
    assert.deepEqual(encounterBox.lines, ['*(Encounter)*', 'Her hair is dyed black.']);
    assert.deepEqual(encounterBox.narration, ['Her hair is dyed black.']);

    const encounterTag = preview({ mode: 'encounter', userText: '<narration>Her hair is dyed black.</narration>' });
    assert.equal(encounterTag.speaker, 'Frost');
    assert.deepEqual(encounterTag.lines, ['*(Encounter)*', 'Her hair is dyed black.']);
    assert.equal(encounterTag.whole.includes('<narration>'), false);

    const encounterPlain = preview({ mode: 'encounter', userText: 'Someone knocks.', narrationText: 'Rain.' });
    assert.deepEqual(encounterPlain.lines, ['Someone knocks.', 'Rain.']);
    assert.deepEqual(preview({ mode: 'encounter', userText: '' }).lines, ['*(Encounter)*']);

    const tagOnly = preview({ userText: '<narration>Her hair is dyed black.</narration>' });
    assert.equal(tagOnly.speaker, 'Narrator');
    assert.deepEqual(tagOnly.narration, ['Her hair is dyed black.']);
    assert.equal(tagOnly.whole.includes('<narration>'), false);
    assert.equal(preview({ userText: '<narration>One.</narration>', narrationText: 'Two.' }).speaker, 'Narrator');

    const plain = preview({ userText: 'Just talking.' });
    assert.deepEqual(plain.narration, []);
    assert.deepEqual(plain.lines, ['Just talking.']);

    chatView.startStreaming({
      userText: '<u data-probe="1">underlined</u> <narration><script>alert(1)</script></narration>',
      narrationText: '<b>bold</b>',
    });
    assert.equal(chatContainer.querySelectorAll('u').length, 0);
    assert.equal(chatContainer.querySelectorAll('script').length, 0);
    assert.equal(chatContainer.querySelectorAll('b').length, 0);
    assert.ok(chatContainer.textContent.includes('<u data-probe="1">underlined</u>'));
    assert.ok(chatContainer.textContent.includes('<script>alert(1)</script>'));
    assert.ok(chatContainer.textContent.includes('<b>bold</b>'));
    chatView.clearStreaming();
  });

  it('renders malicious HTML/script payloads strictly via textContent in ChatView and InspectorDrawer', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const xssImg = '<img src=x onerror=alert(1)>';
    const xssScript = '<script>alert(1)</script>';

    const savedEdits = [];
    const chatContainer = shell.querySelector('#chat-view');
    const chatView = new ChatView({
      container: chatContainer,
      documentRef,
      onLoadEarlier: async () => {},
      onRegenerate: async () => {},
      onSaveEdit: async (turnId, payload) => {
        savedEdits.push({ turnId, payload });
      },
      onRequestDelete: () => {},
    });

    chatView.setCampaignActive(true);
    chatView.setCharacters([
      {
        id: 'char-1',
        slug: 'lize',
        name: xssImg,
        avatarToken: 'rose',
        avatarInitials: 'LZ',
        isPlayer: false,
        archived: false,
      },
    ]);
    chatView.setTurnsPage({
      total: 2,
      nextCursor: 1,
      items: [
        {
          id: 'turn-2',
          seq: 2,
          role: 'assistant',
          mode: 'normal',
          sceneNumber: 1,
          truncated: true,
          rawText: xssScript,
          beats: [
            { id: 'beat-1', speakerType: 'narrator', characterId: null, speakerName: 'Narrator', text: xssImg },
            { id: 'beat-2', speakerType: 'character', characterId: 'char-1', speakerName: xssImg, text: xssScript },
          ],
        },
        {
          id: 'turn-1',
          seq: 1,
          role: 'user',
          mode: 'normal',
          sceneNumber: 1,
          oocNudge: xssImg,
          rawText: xssScript,
          beats: [
            { id: 'beat-0', speakerType: 'player', characterId: null, speakerName: xssScript, text: xssImg },
          ],
        },
      ],
    });

    const renderedTurns = chatContainer.querySelectorAll('.turn-card');
    assert.equal(renderedTurns.length, 2);
    assert.equal(renderedTurns[0].getAttribute('data-turn-id'), 'turn-1');
    assert.equal(renderedTurns[1].getAttribute('data-turn-id'), 'turn-2');
    assert.equal(chatContainer.querySelectorAll('img').length, 0);
    assert.equal(chatContainer.querySelectorAll('script').length, 0);
    assert.ok(chatContainer.textContent.includes(xssImg));
    assert.ok(chatContainer.textContent.includes(xssScript));
    assert.ok(chatContainer.textContent.includes('Load earlier'));
    assert.ok(chatContainer.textContent.includes('Truncated at model length limit'));

    chatView.startStreaming({ userText: xssImg, userSpeakerName: xssScript, oocNudge: xssImg });
    chatView.appendStreamDelta({
      beatIndex: 0,
      speakerType: 'character',
      slug: 'lize',
      speakerName: xssImg,
      delta: xssScript,
    });
    assert.equal(chatContainer.querySelectorAll('img').length, 0);
    assert.equal(chatContainer.querySelectorAll('script').length, 0);
    assert.ok(chatContainer.textContent.includes(xssScript));
    chatView.clearStreaming();

    const editButtons = chatContainer.querySelectorAll('button').filter((btn) => btn.textContent === 'Edit');
    await editButtons[1].dispatchEvent('click');
    const beatSelect = chatContainer.querySelector('#edit-beat-select-turn-2');
    assert.notEqual(beatSelect, null);
    beatSelect.value = 'beat-2';
    await beatSelect.dispatchEvent('change');
    const editorForm = chatContainer.querySelector('.inline-editor');
    const editorButtons = findAllButtonLabels(editorForm);
    assert.deepEqual(editorButtons, ['Cancel', 'Save']);
    const editArea = editorForm.querySelector('textarea');
    editArea.value = 'Updated prose line.';
    await editArea.dispatchEvent('input');
    await editorForm.dispatchEvent('submit');
    assert.deepEqual(savedEdits, [
      { turnId: 'turn-2', payload: { text: 'Updated prose line.', beatId: 'beat-2' } },
    ]);

    const drawerElement = shell.querySelector('#inspector-drawer');
    const backdropElement = shell.querySelector('#drawer-backdrop');
    const drawer = new InspectorDrawer({
      drawerElement,
      backdropElement,
      documentRef,
      callbacks: {
        onOpenChange: () => {},
        onTabChange: async () => {},
        onSaveScene: async () => {},
        onSetPresence: async () => {},
        onAddWalkOn: async () => {},
        onRemoveWalkOn: async () => {},
        onAddCharacter: () => {},
        onEditCharacter: () => {},
        onToggleArchiveCharacter: async () => {},
        onDeleteCharacter: () => {},
        onReloadCast: async () => {},
        onLoadMoreCast: async () => {},
        onLoadMemory: async () => {},
        onUpdateMemory: async () => {},
        onTellPreview: async () => ({ operations: [], refused: [], changes: [] }),
        onTellCommit: async () => {},
        onMuseSuggest: async () => null,
        onUseMuse: () => {},
        onLoadMoreFindings: async () => {},
        onLoadMoreRulings: async () => {},
        onResolveFinding: async () => {},
        onSaveSettings: async () => {},
      },
    });

    drawer.setCampaign({
      id: 'camp-1',
      title: 'Chronicle',
      sceneState: {
        sceneNumber: 2,
        day: 3,
        timeLabel: 'Night',
        location: xssImg,
        sceneType: 'private',
        presentIds: ['char-1'],
        remoteIds: [],
        offscreenNotes: { [xssScript]: xssImg },
        activeWalkOns: [xssScript],
      },
    });
    drawer.setCastPage({
      total: 1,
      nextCursor: null,
      items: [
        {
          id: 'char-1',
          slug: 'lize',
          name: xssImg,
          tier: 'main',
          card: { personalitySummary: xssScript },
          avatarToken: 'rose',
          avatarInitials: 'LZ',
          isPlayer: false,
          archived: false,
        },
      ],
    });
    drawer.setSceneCast([
      {
        id: 'char-1',
        slug: 'lize',
        name: xssImg,
        aliases: [xssScript],
        tier: 'main',
        card: { personalitySummary: xssScript },
        avatarToken: 'rose',
        avatarInitials: 'LZ',
        isPlayer: false,
        archived: false,
      },
    ]);
    drawer.setMemoryPage({
      section: 'facts',
      total: 1,
      nextCursor: null,
      dirty: true,
      lastTurnSeq: 2,
      turnsSinceScribe: 1,
      counts: { subjects: 1, facts: 1, relations: 0, threads: 0, rulings: 0 },
      items: [
        {
          id: 'F1',
          subjectLabel: xssImg,
          category: 'secret',
          text: xssScript,
          hidden: true,
          pinned: false,
          knownByLabels: [xssImg],
        },
      ],
    });
    drawer.setFindingsPage({
      total: 1,
      nextCursor: null,
      items: [
        {
          id: 'find-1',
          kind: 'secret_leak',
          subjectName: xssImg,
          speakerCharacterId: 'char-1',
          factId: 'F1',
          bookText: xssScript,
          summary: xssImg,
          quote: xssScript,
        },
      ],
    });

    for (const tabId of ['scene', 'cast', 'memory', 'findings']) {
      drawer.setTab(tabId);
      assert.equal(drawerElement.querySelectorAll('img').length, 0);
      assert.equal(drawerElement.querySelectorAll('script').length, 0);
      assert.ok(drawerElement.textContent.includes(xssImg) || drawerElement.textContent.includes(xssScript));
    }
    drawer.setTab('scene');
    assert.ok(drawerElement.textContent.includes(`Other off-screen notes: ${xssScript}: ${xssImg}`));
    const sceneFilterInput = drawerElement.querySelector('#scene-cast-search');
    sceneFilterInput.value = xssScript;
    await sceneFilterInput.dispatchEvent('input');
    assert.equal(drawerElement.querySelectorAll('script').length, 0);
    assert.ok(drawerElement.textContent.includes(xssImg));

    drawer.setOpen(true);
    assert.equal(drawer.isOpen(), true);
    assert.equal(documentRef.getDocumentListenerCount('keydown'), 1);
    await documentRef.dispatchKeydown('Escape');
    assert.equal(drawer.isOpen(), false);
    assert.equal(documentRef.getDocumentListenerCount('keydown'), 0);
  });

  it('sends the typed narration facts with the message and sends nothing the player did not type', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const container = shell.querySelector('#composer-bar');
    const calls = [];
    const composer = new ComposerBar({
      container,
      documentRef: /** @type {Document} */ (documentRef),
      onSend: (payload) => {
        calls.push(payload);
      },
      onStop: () => {},
    });
    composer.setCampaignActive(true);
    const toggle = container.querySelector('#composer-narration-toggle');
    const narrationInput = container.querySelector('#composer-narration-input');
    const textInput = container.querySelector('#composer-text-input');
    const sendBtn = container.querySelectorAll('button').find((button) => button.textContent === 'Send');

    assert.equal(toggle.textContent, 'Add narration facts');
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(narrationInput.parentNode.classList.contains('is-hidden'), true);
    await toggle.dispatchEvent('click');
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(narrationInput.parentNode.classList.contains('is-hidden'), false);

    composer.setDraftText('I look at her.');
    await sendBtn.dispatchEvent('click');
    assert.equal(calls[0].narration, null);

    narrationInput.value = '  Her hair is dyed black.  ';
    await sendBtn.dispatchEvent('click');
    assert.equal(calls[1].text, 'I look at her.');
    assert.equal(calls[1].narration, 'Her hair is dyed black.');

    textInput.value = '';
    await sendBtn.dispatchEvent('click');
    assert.equal(calls.length, 3);
    assert.equal(calls[2].text, '');
    assert.equal(calls[2].narration, 'Her hair is dyed black.');

    composer.clearDraft();
    assert.equal(narrationInput.value, '');
    await sendBtn.dispatchEvent('click');
    assert.equal(calls.length, 3);

    textInput.value = 'Hi <narration>Rain.</narration>';
    await sendBtn.dispatchEvent('click');
    assert.equal(calls[3].text, 'Hi <narration>Rain.</narration>');
    assert.equal(calls[3].narration, null);

    composer.setStreaming(true);
    assert.equal(narrationInput.disabled, true);
    composer.setStreaming(false);
    assert.equal(narrationInput.disabled, false);
  });

  it('enforces ComposerBar modes, CharacterModal slug rules without scribeSubjectId, and ConfirmModal error recovery', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const composerCalls = [];
    let stopCount = 0;

    const composer = new ComposerBar({
      container: shell.querySelector('#composer-bar'),
      documentRef,
      onSend: (payload) => composerCalls.push(payload),
      onStop: () => {
        stopCount += 1;
      },
    });
    composer.setCampaignActive(true);
    composer.setDraftText('  *Narrator: Rain begins.*');
    const narratorBadge = shell.querySelector('#composer-bar').querySelector('.tag-pill');
    assert.equal(narratorBadge.classList.contains('is-hidden'), false);
    assert.equal(composerCalls.length, 0);

    const buttons = shell.querySelector('#composer-bar').querySelectorAll('button');
    const encounterBtn = buttons.find((btn) => btn.textContent === 'Encounter');
    const sendBtn = buttons.find((btn) => btn.textContent === 'Send');

    await sendBtn.dispatchEvent('click');
    assert.equal(composerCalls[0].mode, 'narrator');

    composer.clearDraft();
    await encounterBtn.dispatchEvent('click');
    assert.equal(composerCalls[1].mode, 'encounter');

    composer.setStreaming(true);
    assert.equal(sendBtn.textContent, 'Stop');
    await sendBtn.dispatchEvent('click');
    assert.equal(stopCount, 1);

    const modalRoot = shell.querySelector('#modal-root');
    const savedChars = [];
    const charModal = new CharacterModal({
      modalRoot,
      documentRef,
      onSave: async (payload) => {
        savedChars.push(payload);
      },
    });
    charModal.open();
    const nameInput = modalRoot.querySelector('#char-name-input');
    const slugInput = modalRoot.querySelector('#char-slug-input');
    nameInput.value = 'Lady Mirra';
    await nameInput.dispatchEvent('input');
    assert.equal(slugInput.value, 'lady_mirra');

    const charButtons = findAllButtonLabels(modalRoot.querySelector('.modal-footer'));
    assert.deepEqual(charButtons, ['Cancel', 'Save']);

    await modalRoot.querySelector('form').dispatchEvent('submit');
    assert.equal(savedChars.length, 1);
    assert.equal(Object.hasOwn(savedChars[0], 'scribeSubjectId'), false);
    assert.equal(savedChars[0].slug, 'lady_mirra');

    const confirmModal = new ConfirmModal({ modalRoot, documentRef });
    confirmModal.open({
      title: 'Delete character?',
      message: 'Confirm permanent deletion.',
      confirmLabel: 'Delete Character',
      onConfirm: async () => {
        throw new Error('Cannot delete referenced character.');
      },
    });
    const confirmFooterBtns = findAllButtonLabels(modalRoot.querySelector('.modal-footer'));
    assert.deepEqual(confirmFooterBtns, ['Cancel', 'Delete Character']);
    const destructiveBtn = modalRoot.querySelectorAll('button').find((btn) => btn.textContent === 'Delete Character');
    await destructiveBtn.dispatchEvent('click');
    assert.ok(modalRoot.textContent.includes('Cannot delete referenced character.'));
    assert.equal(documentRef.getDocumentListenerCount('keydown'), 1);
    await documentRef.dispatchKeydown('Escape');
    assert.equal(documentRef.getDocumentListenerCount('keydown'), 0);
  });
});

describe('Live WorldsServer static serving and WorldsApp boot integration', () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  it('serves index.html with injected CSRF token, all public ESM assets, and boots WorldsApp', async () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-ui-server-'));
    const localDir = path.join(tempRoot, 'local');
    fs.mkdirSync(localDir, { recursive: true, mode: 0o700 });
    const config = Object.freeze({
      port: 0,
      rootDir: tempRoot,
      localDir,
      dbPath: path.join(localDir, 'worlds.sqlite'),
      secretsPath: path.join(localDir, 'secrets.json'),
      syncStatePath: path.join(localDir, 'sync-state.json'),
      conflictsDir: path.join(localDir, 'conflicts'),
      envApiKey: null,
      r2: null,
    });

    const store = new SqliteStore(config.dbPath);
    let signalAbortDirectorStarted = null;
    const abortDirectorStartedPromise = new Promise((resolve) => {
      signalAbortDirectorStarted = resolve;
    });
    const scriptedResponses = [
      () => new Response(
        JSON.stringify({
          choices: [{
            message: {
              content: [
                '<scene changed="no">Harbor Pier | day 1 | Dusk | public</scene>',
                '<situation>Frost meets Lize at Harbor Pier.</situation>',
                '<input>player</input>',
                '<present>frost, lize</present>',
                '<remote></remote>',
                '<walkons enter="" leave=""/>',
                '<encounter accepted="no"></encounter>',
                '<pacing>focused_one</pacing>',
                '<narrator>Brief reply.</narrator>',
                '<direction to="lize" reacting="player" length="short">Greet Frost.</direction>',
                '<style>none</style>',
              ].join('\n'),
            },
            finish_reason: 'stop',
          }],
          usage: { prompt_tokens: 40, completion_tokens: 20, cost: 0.002 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
      () => {
        const encoder = new TextEncoder();
        const streamText = '<narration>Gull cries echoed.</narration>';
        const bodyStream = new ReadableStream({
          start(controller) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: streamText } }] })}\n\n`));
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }], usage: { prompt_tokens: 30, completion_tokens: 15, cost: 0.001 } })}\n\n`));
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          },
        });
        return new Response(bodyStream, { status: 200, headers: { 'content-type': 'text/event-stream' } });
      },
      () => {
        const encoder = new TextEncoder();
        const streamText = '<thoughts>Stay alert.</thoughts>\n<reply>*Lize waved.*\nOver here, Frost.</reply>\n<next>none</next>';
        const bodyStream = new ReadableStream({
          start(controller) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: streamText } }] })}\n\n`));
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }], usage: { prompt_tokens: 50, completion_tokens: 25, cost: 0.003 } })}\n\n`));
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          },
        });
        return new Response(bodyStream, { status: 200, headers: { 'content-type': 'text/event-stream' } });
      },
      (init) => {
        signalAbortDirectorStarted();
        return new Promise((resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            const abortError = new Error('Aborted');
            abortError.name = 'AbortError';
            reject(abortError);
          }, { once: true });
        });
      },
      ...[0, 1, 2, 3].map(() => (init) => {
        return new Promise((resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            const abortError = new Error('Aborted');
            abortError.name = 'AbortError';
            reject(abortError);
          }, { once: true });
        });
      }),
    ];
    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-ui-smoke-key',
      retryOptions: { delaysMs: [0], wait: async () => {} },
      fetchImpl: async (url, init) => {
        const nextHandler = scriptedResponses.shift();
        if (nextHandler === undefined) {
          throw new Error(`Unexpected OpenRouter call to ${String(url)}`);
        }
        return await nextHandler(init);
      },
      onSpend: (dto) => store.recordSpend(dto),
    });

    const server = await WorldsServer.create({
      config,
      store,
      client,
      publicDir: PublicDirPath,
      modelCatalog: createFakeModelCatalog({
        modelIds: ['openrouter/dir', 'openrouter/comp', 'openrouter/main', 'openrouter/rec', 'openrouter/scribe'],
      }).catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(tempRoot, { recursive: true, force: true });
    });

    const rootResponse = await fetch(`${started.url}/`);
    assert.equal(rootResponse.status, 200);
    assert.equal(rootResponse.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.equal(rootResponse.headers.get('content-security-policy'), Security.SecurityHeaders['Content-Security-Policy']);
    const rootHtml = await rootResponse.text();
    assert.equal(rootHtml.includes('__CSRF_TOKEN__'), false);
    assert.equal(rootHtml.includes(`<meta name="worlds-csrf" content="${started.csrfToken}">`), true);

    const staticAssets = [
      ['/styles.css', 'text/css; charset=utf-8'],
      ['/app.mjs', 'application/javascript; charset=utf-8'],
      ['/api.mjs', 'application/javascript; charset=utf-8'],
      ['/components/ChatView.mjs', 'application/javascript; charset=utf-8'],
      ['/components/BeatTextFormatter.mjs', 'application/javascript; charset=utf-8'],
      ['/components/ComposerBar.mjs', 'application/javascript; charset=utf-8'],
      ['/components/InspectorDrawer.mjs', 'application/javascript; charset=utf-8'],
      ['/components/CampaignModal.mjs', 'application/javascript; charset=utf-8'],
      ['/components/CharacterModal.mjs', 'application/javascript; charset=utf-8'],
      ['/components/ConfirmModal.mjs', 'application/javascript; charset=utf-8'],
      ['/components/FocusKeeper.mjs', 'application/javascript; charset=utf-8'],
      ['/components/ModelCatalogView.mjs', 'application/javascript; charset=utf-8'],
    ];
    for (const [assetPath, expectedContentType] of staticAssets) {
      const assetRes = await fetch(`${started.url}${assetPath}`);
      assert.equal(assetRes.status, 200, `Expected 200 for ${assetPath}`);
      assert.equal(assetRes.headers.get('content-type'), expectedContentType);
      assert.equal(assetRes.headers.get('x-content-type-options'), 'nosniff');
    }

    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const liveApi = new WorldsApi({
      baseUrl: started.url,
      csrfToken: started.csrfToken,
      fetchImpl: (url, init) => {
        const mergedInit = {
          ...init,
          headers: {
            ...(init?.headers ?? {}),
            Origin: started.url,
          },
        };
        return fetch(url, mergedInit);
      },
    });

    await liveApi.updateSettings({
      models: {
        director: 'openrouter/dir',
        composer: 'openrouter/comp',
        main: 'openrouter/main',
        recurring: 'openrouter/rec',
        scribe: 'openrouter/scribe',
      },
      publicOdds: 0,
      privateOdds: 0,
      scribeInterval: 0,
      pedantEnabled: false,
      dailyWarnUsd: 0.001,
    });

    const createdCampaign = await liveApi.createCampaign({
      title: 'Harbor Nights',
      premise: 'Testing live UI integration.',
    });
    const frost = await liveApi.createCharacter(createdCampaign.id, {
      slug: 'frost',
      name: 'Frost',
      isPlayer: true,
      tier: 'main',
      avatarToken: 'slate',
    });
    const lize = await liveApi.createCharacter(createdCampaign.id, {
      slug: 'lize',
      name: 'Lize',
      tier: 'main',
      avatarToken: 'rose',
    });
    await liveApi.updateCampaign(createdCampaign.id, {
      sceneState: {
        ...createdCampaign.sceneState,
        location: 'Harbor Pier',
        presentIds: [frost.id, lize.id],
      },
    });

    const app = new WorldsApp({
      api: liveApi,
      rootElement: shell,
      documentRef,
    });
    await app.init();

    const selectEl = shell.querySelector('#campaign-select');
    assert.equal(selectEl.value, createdCampaign.id);
    assert.ok(shell.querySelector('#scene-pill').textContent.includes('Harbor Pier'));
    assert.equal(shell.querySelector('#spend-badge').textContent, '$0.00');
    assert.equal(shell.querySelector('#sync-badge').textContent, 'Local only');
    assert.ok(shell.querySelector('#inspector-drawer').textContent.includes('Frost'));

    const composerInput = shell.querySelector('#composer-text-input');
    const composerBar = shell.querySelector('#composer-bar');
    const sendButton = composerBar.querySelectorAll('button').find((btn) => btn.textContent === 'Send');
    composerInput.value = 'Hello Lize.';
    await composerInput.dispatchEvent('input');
    await sendButton.dispatchEvent('click');

    const deadlineMs = Date.now() + 3000;
    while (
      Date.now() < deadlineMs &&
      (sendButton.textContent !== 'Send' || shell.querySelector('#chat-view').querySelectorAll('.turn-card').length < 2)
    ) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    assert.equal(sendButton.textContent, 'Send');
    assert.equal(shell.querySelector('#chat-view').querySelectorAll('.turn-card').length, 2);
    assert.ok(shell.querySelector('#chat-view').textContent.includes('Gull cries echoed.'));
    assert.ok(shell.querySelector('#chat-view').textContent.includes('Over here, Frost.'));
    assert.equal(shell.querySelector('#chat-view').textContent.includes('Stay alert.'), false);
    assert.notEqual(shell.querySelector('#spend-badge').textContent, '$0.00');
    assert.equal(shell.querySelector('#spend-warning-banner').classList.contains('is-hidden'), false);

    composerInput.value = '';
    await composerInput.dispatchEvent('input');
    composerBar.querySelector('#composer-narration-input').value = 'Abort this narration please.';
    await sendButton.dispatchEvent('click');
    await abortDirectorStartedPromise;
    assert.equal(sendButton.textContent, 'Stop');
    const pendingCard = shell.querySelector('#chat-view').querySelector('.turn-streaming');
    assert.equal(pendingCard.querySelector('.beat-speaker').textContent, 'Narrator');
    assert.equal(pendingCard.querySelector('.beat-text').textContent, 'Abort this narration please.');
    await sendButton.dispatchEvent('click');

    const abortDeadlineMs = Date.now() + 3000;
    while (Date.now() < abortDeadlineMs && sendButton.textContent !== 'Send') {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.equal(sendButton.textContent, 'Send');
    assert.equal(shell.querySelector('#chat-view').querySelectorAll('.turn-card').length, 2);
    assert.ok(composerBar.textContent.includes('Turn stopped. No changes were committed.'));

    composerInput.value = 'I look at her. <narration>Her eyes are green.</narration>';
    await composerInput.dispatchEvent('input');
    composerBar.querySelector('#composer-narration-input').value = 'Her hair is dyed black.';
    await sendButton.dispatchEvent('click');
    assert.equal(sendButton.textContent, 'Stop');
    const pendingText = shell.querySelector('#chat-view').querySelector('.turn-streaming').querySelector('.beat-text');
    assert.deepEqual(
      pendingText.querySelectorAll('.beat-narration').map((span) => span.textContent),
      ['Her eyes are green.', 'Her hair is dyed black.'],
    );
    assert.equal(pendingText.textContent.includes('<narration>'), false);
    await sendButton.dispatchEvent('click');
    const secondDeadlineMs = Date.now() + 3000;
    while (Date.now() < secondDeadlineMs && sendButton.textContent !== 'Send') {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.equal(sendButton.textContent, 'Send');

    const encounterButton = composerBar.querySelectorAll('button').find((button) => button.textContent === 'Encounter');
    for (const typed of ['', '<narration>Her hair is dyed black.</narration>']) {
      composerInput.value = typed;
      await composerInput.dispatchEvent('input');
      composerBar.querySelector('#composer-narration-input').value = typed === '' ? 'Her hair is dyed black.' : '';
      await encounterButton.dispatchEvent('click');
      assert.equal(sendButton.textContent, 'Stop');
      const pendingCard = shell.querySelector('#chat-view').querySelector('.turn-streaming');
      assert.equal(pendingCard.querySelector('.beat-speaker').textContent, 'Frost');
      assert.deepEqual(
        pendingCard.querySelector('.beat-text').querySelectorAll('span').map((span) => span.textContent),
        ['*(Encounter)*', 'Her hair is dyed black.'],
      );
      assert.equal(pendingCard.textContent.includes('<narration>'), false);
      await sendButton.dispatchEvent('click');
      const encounterDeadlineMs = Date.now() + 3000;
      while (Date.now() < encounterDeadlineMs && sendButton.textContent !== 'Send') {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      assert.equal(sendButton.textContent, 'Send');
    }

    composerInput.value = 'Narrator:';
    await composerInput.dispatchEvent('input');
    composerBar.querySelector('#composer-narration-input').value = 'It is raining.';
    await encounterButton.dispatchEvent('click');
    assert.equal(sendButton.textContent, 'Stop');
    const prefixedCard = shell.querySelector('#chat-view').querySelector('.turn-streaming');
    assert.equal(prefixedCard.querySelector('.beat-speaker').textContent, 'Narrator');
    assert.deepEqual(
      prefixedCard.querySelector('.beat-text').querySelectorAll('span').map((span) => span.textContent),
      ['It is raining.'],
    );
    assert.equal(prefixedCard.textContent.includes('Encounter'), false);
    await sendButton.dispatchEvent('click');
    const prefixedDeadlineMs = Date.now() + 3000;
    while (Date.now() < prefixedDeadlineMs && sendButton.textContent !== 'Send') {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.equal(sendButton.textContent, 'Send');
  });
});

describe('ModelCatalog, /api/models endpoint, default prefill, and OpenRouter catalog picker', () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  it('serves the verified default slots, loads the live catalog once per lifetime, and falls back to the cache on upstream failure', async (testContext) => {
    testContext.mock.method(console, 'error', () => {});
    let fakeNow = 100_000;
    let mode = 'ok';
    const fake = createFakeModelCatalog({
      nowProvider: () => fakeNow,
      cacheTtlMs: 60_000,
      answerList: () => {
        if (mode === 'http_error') {
          return new Response('Upstream down', { status: 503 });
        }
        if (mode === 'bad_json') {
          return new Response('not-json', { status: 200 });
        }
        if (mode === 'bad_shape') {
          return new Response(JSON.stringify({ items: [] }), { status: 200 });
        }
        return new Response(
          JSON.stringify({
            data: [
              { id: '', name: 'Broken' },
              {
                id: 'sao10k/l3.1-euryale-70b',
                name: 'Euryale 70B',
                context_length: 131072,
                pricing: { prompt: '0.0000007', completion: '0.0000008' },
                top_provider: { is_moderated: false },
                supported_parameters: ['temperature', 'response_format'],
              },
              {
                id: 'custom/alpha-model',
                name: 'Alpha Model',
                context_length: 32768,
                pricing: { prompt: '0', completion: '0' },
                top_provider: { is_moderated: true },
                supported_parameters: ['temperature'],
              },
            ],
          }),
          { status: 200 },
        );
      },
    });
    const catalog = fake.catalog;

    assert.equal(fake.listRequests, 0);
    assert.equal(catalog.getDefaults().director, 'nousresearch/hermes-4-405b');
    assert.equal(catalog.getDefaults().composer, 'sao10k/l3.1-euryale-70b');
    assert.equal(catalog.getRecommended, undefined);

    const loadedFirst = await catalog.listModels();
    assert.equal(fake.listRequests, 1);
    assert.equal(loadedFirst.stale, false);
    assert.equal(loadedFirst.openrouter.length, 2);
    assert.equal('recommended' in loadedFirst, false);
    assert.equal(loadedFirst.openrouter[0].id, 'custom/alpha-model');
    assert.equal(loadedFirst.openrouter[0].isModerated, true);
    assert.equal(loadedFirst.openrouter[1].id, 'sao10k/l3.1-euryale-70b');
    assert.equal(loadedFirst.openrouter[1].promptCostPerMillion, 0.7);
    assert.equal(loadedFirst.openrouter[1].supportsStructuredOutput, true);

    fakeNow += 10_000;
    await catalog.listModels();
    assert.equal(fake.listRequests, 1);

    await catalog.listModels({ refresh: true });
    assert.equal(fake.listRequests, 2);

    for (const [failureMode, expectedWarning] of [
      ['http_error', 'OpenRouter models catalog returned HTTP 503. Showing cached OpenRouter catalog.'],
      ['bad_json', 'OpenRouter models catalog returned malformed JSON. Showing cached OpenRouter catalog.'],
      ['bad_shape', 'OpenRouter models catalog response is missing data array. Showing cached OpenRouter catalog.'],
    ]) {
      mode = failureMode;
      const fallback = await catalog.listModels({ refresh: true });
      assert.equal(fallback.stale, true);
      assert.equal(fallback.warning, expectedWarning);
      assert.equal(fallback.openrouter.length, 2);
    }

    const abortController = new AbortController();
    abortController.abort();
    await assert.rejects(
      () => catalog.listModels({ signal: abortController.signal }),
      (err) => err.name === 'AbortError',
    );
  });

  it('seeds defaults only when all model slots are empty, serves GET /api/models, and wires prefill & full picker in UI', async () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-models-ui-'));
    const localDir = path.join(tempRoot, 'local');
    fs.mkdirSync(localDir, { recursive: true, mode: 0o700 });
    const config = Object.freeze({
      port: 0,
      rootDir: tempRoot,
      localDir,
      dbPath: path.join(localDir, 'worlds.sqlite'),
      secretsPath: path.join(localDir, 'secrets.json'),
      syncStatePath: path.join(localDir, 'sync-state.json'),
      conflictsDir: path.join(localDir, 'conflicts'),
      envApiKey: null,
      r2: null,
    });

    const store = new SqliteStore(config.dbPath);
    const catalog = createFakeModelCatalog({
      modelIds: ['thedrummer/cydonia-24b-v4.1', 'vendor/custom-story-model'],
    }).catalog;

    const seededFirst = WorldsServer.seedDefaultModelsIfEmpty(store, catalog);
    assert.equal(seededFirst, true);
    const seededSecond = WorldsServer.seedDefaultModelsIfEmpty(store, catalog);
    assert.equal(seededSecond, false);
    assert.deepEqual(store.getSettings().models, { ...catalog.getDefaults() });
    assert.equal(store.getSettings().models.composer, 'sao10k/l3.1-euryale-70b');

    store.updateSettings({
      models: { director: '', composer: '', main: '', recurring: '', scribe: '' },
    });

    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-models-test-key',
      fetchImpl: async () => new Response('{}', { status: 200 }),
      onSpend: (dto) => store.recordSpend(dto),
    });

    const server = await WorldsServer.create({
      config,
      store,
      client,
      modelCatalog: catalog,
      publicDir: PublicDirPath,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(tempRoot, { recursive: true, force: true });
    });

    const ignoredParamRes = await fetch(`${started.url}/api/models?includeAll=maybe`);
    assert.equal(ignoredParamRes.status, 200);
    const ignoredParamBody = await ignoredParamRes.json();
    assert.equal('recommended' in ignoredParamBody, false);
    assert.ok(ignoredParamBody.openrouter.some((model) => model.id === 'vendor/custom-story-model'));

    const postModelsRes = await fetch(`${started.url}/api/models`, {
      method: 'POST',
      headers: {
        Origin: started.url,
        'X-Worlds-CSRF': started.csrfToken,
      },
    });
    assert.equal(postModelsRes.status, 405);

    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const liveApi = new WorldsApi({
      baseUrl: started.url,
      csrfToken: started.csrfToken,
      fetchImpl: (url, init) => {
        return fetch(url, {
          ...init,
          headers: {
            ...(init?.headers ?? {}),
            Origin: started.url,
          },
        });
      },
    });

    const app = new WorldsApp({
      api: liveApi,
      rootElement: shell,
      documentRef,
    });
    await app.init();

    const drawerEl = shell.querySelector('#inspector-drawer');
    const settingsTabBtn = drawerEl.querySelectorAll('button').find((btn) => btn.textContent === 'Settings');
    await settingsTabBtn.dispatchEvent('click');
    await waitUntil(() => drawerEl.textContent.includes('OpenRouter models: 2 · Cached '));

    assert.equal(drawerEl.querySelector('#settings-model-director').value, 'nousresearch/hermes-4-405b');
    assert.equal(drawerEl.querySelector('#settings-model-composer').value, 'sao10k/l3.1-euryale-70b');
    assert.ok(drawerEl.textContent.includes('Suggested unrestricted defaults are prefilled below'));

    assert.equal(
      drawerEl.querySelectorAll('button').find((btn) => btn.textContent === 'Load all OpenRouter models'),
      undefined,
    );
    const refreshModelsBtn = drawerEl.querySelectorAll('button').find((btn) => btn.textContent === 'Refresh OpenRouter models');
    assert.notEqual(refreshModelsBtn, undefined);
    await refreshModelsBtn.dispatchEvent('click');
    assert.notEqual(
      drawerEl.querySelectorAll('button').find((btn) => btn.textContent === 'Refresh OpenRouter models'),
      undefined,
    );

    const filterInput = drawerEl.querySelector('#settings-model-filter');
    filterInput.value = 'vendor/custom';
    await filterInput.dispatchEvent('input');
    assert.equal(drawerEl.querySelector('#settings-model-filter'), filterInput);

    const mainPicker = drawerEl.querySelector('#settings-model-picker-main');
    const mainOptions = mainPicker.querySelectorAll('option').map((opt) => opt.value);
    assert.ok(mainOptions.includes('vendor/custom-story-model'));

    mainPicker.value = 'vendor/custom-story-model';
    await mainPicker.dispatchEvent('change');
    assert.equal(drawerEl.querySelector('#settings-model-main').value, 'vendor/custom-story-model');

    await drawerEl.querySelector('form').dispatchEvent('submit');
    const savedSettings = await liveApi.getSettings();
    assert.equal(savedSettings.models.main, 'vendor/custom-story-model');
    assert.equal(savedSettings.models.composer, 'sao10k/l3.1-euryale-70b');

    const modalRoot = shell.querySelector('#modal-root');
    const overrideSaves = [];
    const charModal = new CharacterModal({
      modalRoot,
      documentRef,
      onSave: async (payload) => {
        overrideSaves.push(payload);
      },
    });
    const catalogData = await liveApi.getModels();
    charModal.open({
      modelCatalog: catalogData,
      onRefreshModels: async () => {},
    });
    const charNameInput = modalRoot.querySelector('#char-name-input');
    charNameInput.value = 'Maya';
    await charNameInput.dispatchEvent('input');
    const charPicker = modalRoot.querySelector('#char-model-picker');
    charPicker.value = 'vendor/custom-story-model';
    await charPicker.dispatchEvent('change');
    await modalRoot.querySelector('form').dispatchEvent('submit');
    assert.equal(overrideSaves[0].modelOverride, 'vendor/custom-story-model');
  });
});

describe('Browser model catalog: boot, races, dropdowns, status lines, alerts and requests (fake network)', () => {
  it('getModels sends GET /api/models with no query parameters and refreshModels sends POST /api/models/refresh with the CSRF header', async () => {
    const observed = [];
    const api = new WorldsApi({
      csrfToken: 'csrf-token-for-models',
      fetchImpl: async (url, init) => {
        observed.push({ url, init });
        return jsonResponse(200, buildCatalog(1));
      },
    });

    await api.getModels();
    await api.getModels({ includeAll: true, refresh: true });
    await api.refreshModels();

    assert.equal(observed[0].url, '/api/models');
    assert.equal(observed[0].init.method, 'GET');
    assert.equal(observed[1].url, '/api/models');
    assert.equal(observed[1].init.headers['X-Worlds-CSRF'], undefined);
    assert.equal(observed[2].url, '/api/models/refresh');
    assert.equal(observed[2].init.method, 'POST');
    assert.equal(observed[2].init.headers['X-Worlds-CSRF'], 'csrf-token-for-models');
  });

  it('boot does not wait for the model load, and a failing load leaves campaigns working and shows the error as a danger alert in Settings and the Character modal', async () => {
    const modelLoad = createDeferred();
    const harness = createBrowserHarness({ catalogHandler: () => modelLoad.promise });
    const { shell } = harness;

    await harness.app.init();

    assert.equal(shell.querySelector('#campaign-select').value, 'camp-1');
    assert.ok(shell.querySelector('#scene-pill').textContent.includes('Harbor Pier'));
    assert.equal(harness.requests.filter((request) => request.url === '/api/models').length, 1);

    const drawerEl = shell.querySelector('#inspector-drawer');
    await findButton(drawerEl, 'Settings').dispatchEvent('click');
    assert.ok(listMetaTexts(drawerEl).includes('Loading OpenRouter catalog...'));
    assert.equal(findButton(drawerEl, 'Loading catalog...').disabled, true);

    modelLoad.resolve({ status: 502, body: { error: 'OpenRouter is unreachable.' } });
    await waitUntil(() => listAlertTexts(drawerEl, 'is-danger').includes('OpenRouter is unreachable.'));
    assert.equal(findButton(drawerEl, 'Refresh OpenRouter models').disabled, false);
    assert.equal(shell.querySelector('#campaign-select').value, 'camp-1');

    await findButton(drawerEl, 'Cast').dispatchEvent('click');
    await findButton(drawerEl, 'Add Character').dispatchEvent('click');
    const modalRoot = shell.querySelector('#modal-root');
    assert.deepEqual(listAlertTexts(modalRoot, 'is-danger'), ['OpenRouter is unreachable.']);
    assert.deepEqual(harness.unexpected, []);
  });

  it('ignores an older load that succeeds after a newer one, even when a click gets through while loading', async () => {
    const firstLoad = createDeferred();
    const secondLoad = createDeferred();
    const harness = createBrowserHarness({
      ignoreAbortForModels: true,
      catalogHandler: () => firstLoad.promise,
      refreshHandler: () => secondLoad.promise,
    });
    const { shell } = harness;
    await harness.app.init();
    const drawerEl = shell.querySelector('#inspector-drawer');
    await findButton(drawerEl, 'Settings').dispatchEvent('click');

    const pendingRefresh = findButton(drawerEl, 'Loading catalog...').dispatchEvent('click');
    secondLoad.resolve({ status: 200, body: buildCatalog(3) });
    await pendingRefresh;
    await waitUntil(() => listMetaTexts(drawerEl).includes('OpenRouter models: 3 · Cached 2026-11-25T12:00:00.000Z'));

    firstLoad.resolve({ status: 200, body: buildCatalog(1, { fetchedAt: '2026-11-25T08:00:00.000Z' }) });
    await new Promise((resolve) => setTimeout(resolve, 30));

    assert.ok(listMetaTexts(drawerEl).includes('OpenRouter models: 3 · Cached 2026-11-25T12:00:00.000Z'));
    const optionValues = drawerEl
      .querySelector('#settings-model-picker-main')
      .querySelectorAll('option')
      .map((option) => option.value)
      .filter((value) => value.length > 0);
    assert.equal(optionValues.length, 3);
    assert.deepEqual(harness.unexpected, []);
  });

  it('ignores an older load that fails after a newer one succeeded', async () => {
    const firstLoad = createDeferred();
    const harness = createBrowserHarness({
      ignoreAbortForModels: true,
      catalogHandler: () => firstLoad.promise,
      refreshHandler: () => ({ status: 200, body: buildCatalog(3) }),
    });
    const { shell } = harness;
    await harness.app.init();
    const drawerEl = shell.querySelector('#inspector-drawer');
    await findButton(drawerEl, 'Settings').dispatchEvent('click');

    await findButton(drawerEl, 'Loading catalog...').dispatchEvent('click');
    await waitUntil(() => listMetaTexts(drawerEl).includes('OpenRouter models: 3 · Cached 2026-11-25T12:00:00.000Z'));
    firstLoad.resolve({ status: 502, body: { error: 'Older load failed late.' } });
    await new Promise((resolve) => setTimeout(resolve, 30));

    assert.deepEqual(listAlertTexts(drawerEl, 'is-danger'), []);
    assert.ok(listMetaTexts(drawerEl).includes('OpenRouter models: 3 · Cached 2026-11-25T12:00:00.000Z'));
  });

  it('renders more than 60 models in one group with no Suggested group, a count label equal to the option count, and no undefined prices', () => {
    const { drawer, drawerEl } = createDrawerHarness();
    const catalog = buildCatalog(75);
    delete catalog.openrouter[3].promptCostPerMillion;
    delete catalog.openrouter[3].completionCostPerMillion;
    catalog.openrouter[4].promptCostPerMillion = null;
    catalog.openrouter[5].isModerated = true;
    catalog.recommended = [{ id: 'legacy/recommended-model', name: 'Legacy', recommendedFor: 'old' }];
    drawer.setModelCatalog(catalog);

    for (const slotKey of ['director', 'composer', 'main', 'recurring', 'scribe']) {
      const picker = drawerEl.querySelector(`#settings-model-picker-${slotKey}`);
      const optionValues = picker
        .querySelectorAll('option')
        .map((option) => option.value)
        .filter((value) => value.length > 0);
      assert.equal(optionValues.length, 75);
      assert.equal(new Set(optionValues).size, 75);
      assert.equal(optionValues.includes('legacy/recommended-model'), false);
      const groups = picker.querySelectorAll('optgroup');
      assert.equal(groups.length, 1);
      assert.equal(groups[0].label, 'OpenRouter Catalog (75)');
      assert.equal(picker.querySelectorAll('option')[0].textContent, 'Select an OpenRouter model...');
    }

    const optionTexts = drawerEl
      .querySelector('#settings-model-picker-main')
      .querySelectorAll('option')
      .map((option) => option.textContent);
    assert.equal(optionTexts.some((text) => text.includes('undefined') || text.includes('null')), false);
    assert.ok(optionTexts.includes('vendor/model-000 (33k, $0.3/$0.5)'));
    assert.ok(optionTexts.includes('vendor/model-003 (33k)'));
    assert.ok(optionTexts.includes('vendor/model-004 (33k)'));
    assert.ok(optionTexts.includes('vendor/model-005 (33k, $0.3/$0.5, moderated)'));
    assert.equal(drawerEl.querySelector('#settings-model-filter').placeholder, 'Filter OpenRouter models...');
  });

  it('shows only the filtered matches, a matching count label, an empty select when the filter hides the saved model, and keeps the saved ID in the text field', async () => {
    const { drawer, drawerEl } = createDrawerHarness();
    drawer.setSettings({
      ...buildBrowserSettings(),
      models: {
        director: 'vendor/model-001',
        composer: 'vendor/model-070',
        main: 'vendor/model-003',
        recurring: 'vendor/model-004',
        scribe: 'vendor/model-005',
      },
    });
    drawer.setModelCatalog(buildCatalog(75));

    const directorPicker = drawerEl.querySelector('#settings-model-picker-director');
    assert.equal(directorPicker.value, 'vendor/model-001');

    const filterInput = drawerEl.querySelector('#settings-model-filter');
    filterInput.value = 'model-07';
    await filterInput.dispatchEvent('input');

    const filteredValues = directorPicker
      .querySelectorAll('option')
      .map((option) => option.value)
      .filter((value) => value.length > 0);
    assert.deepEqual(filteredValues, [
      'vendor/model-070',
      'vendor/model-071',
      'vendor/model-072',
      'vendor/model-073',
      'vendor/model-074',
    ]);
    assert.equal(directorPicker.querySelector('optgroup').label, 'OpenRouter Catalog (5 of 75)');
    assert.equal(directorPicker.value, '');
    assert.equal(drawerEl.querySelector('#settings-model-director').value, 'vendor/model-001');
    assert.equal(drawerEl.querySelector('#settings-model-picker-composer').value, 'vendor/model-070');

    filterInput.value = 'no-such-model';
    await filterInput.dispatchEvent('input');
    const emptyGroups = directorPicker.querySelectorAll('optgroup');
    assert.equal(emptyGroups.length, 1);
    assert.equal(emptyGroups[0].label, 'OpenRouter Catalog (0 of 75)');
    assert.equal(emptyGroups[0].querySelectorAll('option').length, 0);
    assert.equal(directorPicker.querySelectorAll('option').length, 1);
    assert.equal(directorPicker.value, '');
  });

  it('renders the six groups in order with Basics open and every card field as the right control with its label', () => {
    const { modalRoot } = createModalHarness();

    const groups = modalRoot.querySelectorAll('details');
    assert.deepEqual(
      groups.map((group) => group.id),
      ['char-section-basics', 'char-section-appearance', 'char-section-personality', 'char-section-intimacy', 'char-section-voice', 'char-section-role'],
    );
    assert.deepEqual(
      groups.map((group) => group.querySelector('summary').textContent),
      ['Basics', 'Appearance', 'Personality', 'Intimacy', 'Voice', 'Role and portrayal'],
    );
    assert.deepEqual(groups.map((group) => group.open), [true, false, false, false, false, false]);

    const expectedFields = [
      ['age', 'Age', 'INPUT'],
      ['hair', 'Hair', 'INPUT'],
      ['eyes', 'Eyes', 'INPUT'],
      ['height', 'Height', 'INPUT'],
      ['body', 'Body', 'TEXTAREA'],
      ['face', 'Face', 'TEXTAREA'],
      ['features', 'Distinguishing features', 'TEXTAREA'],
      ['personalitySummary', 'Personality summary', 'TEXTAREA'],
      ['traits', 'Traits', 'TEXTAREA'],
      ['habits', 'Habits', 'TEXTAREA'],
      ['behavior', 'Behavior', 'TEXTAREA'],
      ['likes', 'Likes', 'TEXTAREA'],
      ['dislikes', 'Dislikes', 'TEXTAREA'],
      ['sexualityOrientation', 'Orientation', 'TEXTAREA'],
      ['sexualityKinks', 'Kinks', 'TEXTAREA'],
      ['sexualityLikes', 'Sexual likes', 'TEXTAREA'],
      ['sexualityDislikes', 'Sexual dislikes', 'TEXTAREA'],
      ['speakingStyle', 'Speaking style', 'TEXTAREA'],
      ['speakingQuirks', 'Speech quirks', 'TEXTAREA'],
      ['scenario', 'Scenario', 'TEXTAREA'],
      ['characterNote', 'Character note', 'TEXTAREA'],
    ];
    const labelsByTarget = new Map(
      modalRoot.querySelectorAll('label').map((label) => [label.getAttribute('for'), label.textContent]),
    );
    for (const [fieldName, labelText, tagName] of expectedFields) {
      const control = modalRoot.querySelector(`#char-card-${fieldName}`);
      assert.notEqual(control, null, fieldName);
      assert.equal(control.tagName, tagName, fieldName);
      assert.equal(labelsByTarget.get(`char-card-${fieldName}`), labelText, fieldName);
    }
    assert.equal(modalRoot.querySelector('#char-section-appearance').querySelector('#char-card-hair') !== null, true);
    assert.equal(modalRoot.querySelector('#char-section-voice').querySelector('#char-card-speakingQuirks') !== null, true);
    assert.equal(modalRoot.querySelector('#char-section-role').querySelector('#char-card-scenario') !== null, true);
    assert.equal(modalRoot.querySelector('#char-section-basics').querySelector('#char-name-input') !== null, true);
    assert.equal(modalRoot.querySelectorAll('.required-marker').length, 2);
    assert.equal(modalRoot.querySelectorAll('.field-hint').filter((hint) => hint.textContent.length > 0).length, 0);
  });

  it('keeps an opened group open across a catalog update and a speech example change', async () => {
    const { modal, modalRoot } = createModalHarness();
    const voiceGroup = modalRoot.querySelector('#char-section-voice');
    voiceGroup.open = true;
    await voiceGroup.dispatchEvent('toggle');

    modal.setModelCatalog(buildCatalog(3));
    assert.equal(modalRoot.querySelector('#char-section-voice').open, true);
    assert.equal(modalRoot.querySelector('#char-section-appearance').open, false);

    await modalRoot.querySelector('#char-example-add').dispatchEvent('click');
    assert.equal(modalRoot.querySelector('#char-section-voice').open, true);

    modalRoot.querySelector('#char-section-voice').open = false;
    await modalRoot.querySelector('#char-section-voice').dispatchEvent('toggle');
    modal.setModelCatalog(buildCatalog(3));
    assert.equal(modalRoot.querySelector('#char-section-voice').open, false);
  });

  it('keeps focus and caret on a speech example and on the add button across a catalog update', async () => {
    const { modal, modalRoot, documentRef } = createModalHarness({
      character: buildCharacter({ card: { speechExamples: ['Well, then.'] } }),
    });
    const exampleInput = modalRoot.querySelector('#char-example-0');
    exampleInput.value = 'Half-typed';
    await exampleInput.dispatchEvent('input');
    exampleInput.focus();
    exampleInput.selectionStart = 2;
    exampleInput.selectionEnd = 5;

    modal.setModelCatalog(buildCatalog(3));
    const restored = modalRoot.querySelector('#char-example-0');
    assert.notEqual(restored, exampleInput);
    assert.equal(documentRef.activeElement, restored);
    assert.equal(restored.value, 'Half-typed');
    assert.equal(restored.selectionStart, 2);
    assert.equal(restored.selectionEnd, 5);

    const addButton = modalRoot.querySelector('#char-example-add');
    addButton.focus();
    modal.setModelCatalogLoading(true);
    assert.equal(documentRef.activeElement, modalRoot.querySelector('#char-example-add'));
  });

  it('shows In the book now from the payload only, with the build line once under Body, and never compares while typing', async () => {
    const { modalRoot } = createModalHarness({
      character: buildCharacter({
        card: { hair: 'red', eyes: 'green', height: "5'6", body: 'slim', age: '30' },
        bookHints: { hair: 'black', build: 'stocky', features: 'a scar' },
      }),
    });
    /**
     * @param {string} bookKey
     * @returns {{text: string, hidden: boolean}}
     */
    const hintOf = (bookKey) => {
      const hint = modalRoot.querySelector(`#char-card-hint-${bookKey}`);
      return { text: hint.textContent, hidden: hint.classList.contains('is-hidden') };
    };

    assert.equal(modalRoot.querySelectorAll('.field-hint').length, 6);
    assert.equal(modalRoot.querySelector('#char-card-hint-height'), null);
    assert.deepEqual(hintOf('hair'), { text: 'In the book now: black', hidden: false });
    assert.deepEqual(hintOf('features'), { text: 'In the book now: a scar', hidden: false });
    assert.deepEqual(hintOf('build'), { text: 'In the book now: stocky', hidden: false });
    assert.deepEqual(hintOf('eyes'), { text: '', hidden: true });
    assert.deepEqual(hintOf('age'), { text: '', hidden: true });
    assert.deepEqual(hintOf('face'), { text: '', hidden: true });
    assert.equal(
      modalRoot.querySelector('#char-card-body').parentNode.querySelector('#char-card-hint-build') !== null,
      true,
    );

    for (const [fieldName, typed] of [['hair', 'black'], ['body', 'stocky'], ['features', 'a scar'], ['eyes', 'blue']]) {
      const input = modalRoot.querySelector(`#char-card-${fieldName}`);
      input.value = typed;
      await input.dispatchEvent('input');
    }
    const heightInput = modalRoot.querySelector('#char-card-height');
    heightInput.value = '';
    await heightInput.dispatchEvent('input');
    assert.deepEqual(hintOf('hair'), { text: 'In the book now: black', hidden: false });
    assert.deepEqual(hintOf('build'), { text: 'In the book now: stocky', hidden: false });
    assert.deepEqual(hintOf('features'), { text: 'In the book now: a scar', hidden: false });
    assert.deepEqual(hintOf('eyes'), { text: '', hidden: true });
  });

  it('shows no hints for a new character', () => {
    const { modalRoot } = createModalHarness();
    assert.equal(modalRoot.querySelectorAll('.field-hint').filter((hint) => hint.textContent.length > 0).length, 0);
  });

  it('adds and removes speech examples, keeps focus on the new row, and drops blank examples on save', async () => {
    const { modalRoot, documentRef, savedPayloads } = createModalHarness({
      character: buildCharacter({ card: { speechExamples: ['Well, then.', 'Hm.'] } }),
    });
    assert.equal(modalRoot.querySelector('#char-example-0').value, 'Well, then.');
    assert.equal(modalRoot.querySelector('#char-example-1').value, 'Hm.');
    assert.equal(modalRoot.querySelector('#char-example-2'), null);

    await modalRoot.querySelector('#char-example-add').dispatchEvent('click');
    const added = modalRoot.querySelector('#char-example-2');
    assert.notEqual(added, null);
    assert.equal(added.value, '');
    assert.equal(documentRef.activeElement, added);
    added.value = '  Fine.  ';
    await added.dispatchEvent('input');

    await modalRoot.querySelector('#char-example-remove-0').dispatchEvent('click');
    assert.equal(modalRoot.querySelector('#char-example-0').value, 'Hm.');
    assert.equal(modalRoot.querySelector('#char-example-1').value, '  Fine.  ');
    assert.equal(modalRoot.querySelector('#char-example-2'), null);

    await modalRoot.querySelector('#char-example-add').dispatchEvent('click');
    await modalRoot.querySelector('form').dispatchEvent('submit');
    assert.deepEqual(savedPayloads[0].card.speechExamples, ['Hm.', 'Fine.']);
  });

  it('submits every card field, trimmed, and never filedFactIds, persona or voiceNotes, on edit', async () => {
    const storedCard = buildCard({
      hair: 'red',
      speechExamples: ['Well, then.'],
      filedFactIds: { hair: 'F1' },
      personalitySummary: 'Old summary.',
      speakingStyle: 'Old style.',
      scenario: 'Harbor pilot.',
    });
    const { modalRoot, savedPayloads } = createModalHarness({
      character: { ...buildCharacter(), card: storedCard },
    });
    assert.equal(modalRoot.querySelector('#char-card-personalitySummary').value, 'Old summary.');
    assert.equal(modalRoot.querySelector('#char-card-speakingStyle').value, 'Old style.');
    assert.equal(modalRoot.querySelector('#char-card-hair').value, 'red');

    const summaryInput = modalRoot.querySelector('#char-card-personalitySummary');
    summaryInput.value = '  New summary.  ';
    await summaryInput.dispatchEvent('input');
    await modalRoot.querySelector('form').dispatchEvent('submit');

    assert.equal(savedPayloads.length, 1);
    const { filedFactIds, ...sentCardFields } = buildCard({
      hair: 'red',
      speechExamples: ['Well, then.'],
      personalitySummary: 'New summary.',
      speakingStyle: 'Old style.',
      scenario: 'Harbor pilot.',
    });
    assert.deepEqual(filedFactIds, {});
    assert.deepEqual(savedPayloads[0].card, sentCardFields);
    assert.equal(Object.hasOwn(savedPayloads[0].card, 'filedFactIds'), false);
    assert.equal(Object.hasOwn(savedPayloads[0], 'persona'), false);
    assert.equal(Object.hasOwn(savedPayloads[0], 'voiceNotes'), false);
    assert.equal(storedCard.personalitySummary, 'Old summary.');
  });

  it('submits an empty card with every field when a new character is created', async () => {
    const { modalRoot, savedPayloads } = createModalHarness();
    const nameInput = modalRoot.querySelector('#char-name-input');
    nameInput.value = 'Newcomer';
    await nameInput.dispatchEvent('input');
    const voiceInput = modalRoot.querySelector('#char-card-speakingStyle');
    voiceInput.value = 'Slow and low.';
    await voiceInput.dispatchEvent('input');
    await modalRoot.querySelector('form').dispatchEvent('submit');

    const { filedFactIds, ...expectedCard } = buildCard({ speakingStyle: 'Slow and low.' });
    assert.deepEqual(filedFactIds, {});
    assert.equal(savedPayloads.length, 1);
    assert.deepEqual(savedPayloads[0].card, expectedCard);
  });

  it('shows the Opening state on Edit, then opens the window with the fetched character and its book hints', async () => {
    const answer = createDeferred();
    const harness = createBrowserHarness({
      castItems: [buildCharacter({ card: { hair: 'stale list value' } })],
      characterGetHandler: () => answer.promise,
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector('#inspector-drawer');
    const modalRoot = harness.shell.querySelector('#modal-root');
    await harness.shell.querySelector('#inspector-toggle-btn').dispatchEvent('click');
    await findButton(drawerEl, 'Cast').dispatchEvent('click');

    const pendingClick = findButton(drawerEl, 'Edit').dispatchEvent('click');
    await waitUntil(() => findAllButtonLabels(drawerEl).includes('Opening...'));
    assert.equal(findButton(drawerEl, 'Opening...').disabled, true);
    assert.equal(findButton(drawerEl, 'Opening...').classList.contains('is-loading'), true);
    assert.equal(modalRoot.querySelector('#character-modal-title'), null);

    answer.resolve({
      status: 200,
      body: buildCharacter({ card: { hair: 'red' }, bookHints: { hair: 'black' } }),
    });
    await pendingClick;
    assert.equal(modalRoot.querySelector('#character-modal-title').textContent, 'Edit Character');
    assert.equal(modalRoot.querySelector('#char-card-hair').value, 'red');
    assert.equal(modalRoot.querySelector('#char-card-hint-hair').textContent, 'In the book now: black');
    assert.equal(findAllButtonLabels(drawerEl).includes('Opening...'), false);
    assert.equal(findButton(drawerEl, 'Edit').disabled, false);
    assert.deepEqual(
      harness.requests.filter((request) => request.path === '/api/campaigns/camp-1/characters/char-1').map((request) => request.method),
      ['GET'],
    );
    assert.deepEqual(harness.unexpected, []);
  });

  it('shows an Edit failure next to its own row, returns focus to that Edit button, and gives each Edit button its own ID', async () => {
    const harness = createBrowserHarness({
      castItems: [
        buildCharacter({ id: 'char-1', name: 'Maya', slug: 'maya' }),
        buildCharacter({ id: 'char-2', name: 'Nia', slug: 'nia' }),
      ],
      characterGetHandler: (request) => (
        request.path.endsWith('/char-2')
          ? { status: 404, body: { error: 'Character not found: char-2' } }
          : { status: 200, body: buildCharacter() }
      ),
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector('#inspector-drawer');
    const modalRoot = harness.shell.querySelector('#modal-root');
    await harness.shell.querySelector('#inspector-toggle-btn').dispatchEvent('click');
    await findButton(drawerEl, 'Cast').dispatchEvent('click');

    const firstEdit = drawerEl.querySelector('#cast-edit-char-1');
    const secondEdit = drawerEl.querySelector('#cast-edit-char-2');
    assert.notEqual(firstEdit, null);
    assert.notEqual(secondEdit, null);
    assert.equal(drawerEl.querySelectorAll('.item-card').length, 2);

    await secondEdit.dispatchEvent('click');
    const rows = drawerEl.querySelectorAll('.item-card');
    assert.deepEqual(rows[0].querySelectorAll('.inline-alert').map((alert) => alert.textContent), []);
    assert.deepEqual(
      rows[1].querySelectorAll('.inline-alert').map((alert) => alert.textContent),
      ['Character not found: char-2'],
    );
    assert.equal(rows[1].contains(drawerEl.querySelector('#cast-edit-char-2')), true);
    assert.equal(harness.documentRef.activeElement, drawerEl.querySelector('#cast-edit-char-2'));
    assert.equal(modalRoot.querySelector('#character-modal-title'), null);

    await drawerEl.querySelector('#cast-edit-char-1').dispatchEvent('click');
    assert.equal(modalRoot.querySelector('#character-modal-title').textContent, 'Edit Character');
    assert.deepEqual(drawerEl.querySelectorAll('.inline-alert'), []);
  });

  it('drops a character fetch that lands after the active campaign changed', async () => {
    const answer = createDeferred();
    const harness = createBrowserHarness({
      castItems: [buildCharacter()],
      characterGetHandler: () => answer.promise,
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector('#inspector-drawer');
    const modalRoot = harness.shell.querySelector('#modal-root');
    await harness.shell.querySelector('#inspector-toggle-btn').dispatchEvent('click');
    await findButton(drawerEl, 'Cast').dispatchEvent('click');

    const pendingClick = drawerEl.querySelector('#cast-edit-char-1').dispatchEvent('click');
    await waitUntil(() => harness.requests.some((request) => request.path.endsWith('/characters/char-1')));
    await harness.app.selectCampaign('camp-gone');
    answer.resolve({ status: 200, body: buildCharacter() });
    await pendingClick;

    assert.equal(modalRoot.querySelector('#character-modal-title'), null);
  });

  it('drops a failed character fetch that lands after the active campaign changed', async () => {
    const answer = createDeferred();
    const harness = createBrowserHarness({
      castItems: [buildCharacter()],
      secondCampaign: true,
      secondCastItems: [buildCharacter()],
      characterGetHandler: () => answer.promise,
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector('#inspector-drawer');
    const modalRoot = harness.shell.querySelector('#modal-root');
    await harness.shell.querySelector('#inspector-toggle-btn').dispatchEvent('click');
    await findButton(drawerEl, 'Cast').dispatchEvent('click');

    const pendingClick = drawerEl.querySelector('#cast-edit-char-1').dispatchEvent('click');
    await waitUntil(() => harness.requests.some((request) => request.path.endsWith('/characters/char-1')));
    await harness.app.selectCampaign('camp-2');
    assert.notEqual(drawerEl.querySelector('#cast-edit-char-1'), null);
    answer.resolve({ status: 404, body: { error: 'Character not found: char-1' } });
    await pendingClick;

    assert.equal(modalRoot.querySelector('#character-modal-title'), null);
    assert.deepEqual(listAlertTexts(drawerEl, 'is-danger'), []);
    assert.deepEqual(harness.unexpected, []);
  });

  it('survives a failed character fetch that lands after the drawer tab changed, without moving focus', async () => {
    const answer = createDeferred();
    const harness = createBrowserHarness({
      castItems: [buildCharacter()],
      characterGetHandler: () => answer.promise,
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector('#inspector-drawer');
    const modalRoot = harness.shell.querySelector('#modal-root');
    await harness.shell.querySelector('#inspector-toggle-btn').dispatchEvent('click');
    await findButton(drawerEl, 'Cast').dispatchEvent('click');

    const pendingClick = drawerEl.querySelector('#cast-edit-char-1').dispatchEvent('click');
    await waitUntil(() => harness.requests.some((request) => request.path.endsWith('/characters/char-1')));
    await findButton(drawerEl, 'Settings').dispatchEvent('click');
    assert.equal(drawerEl.querySelector('#cast-edit-char-1'), null);
    const focusedBefore = harness.documentRef.activeElement;
    answer.resolve({ status: 404, body: { error: 'Character not found: char-1' } });
    await pendingClick;

    assert.equal(modalRoot.querySelector('#character-modal-title'), null);
    assert.equal(drawerEl.querySelector('#cast-edit-char-1'), null);
    assert.equal(harness.documentRef.activeElement, focusedBefore);
    assert.deepEqual(harness.unexpected, []);
  });

  it('moves focus to the previous example Remove button, or to Add when the first example goes', async () => {
    const { modalRoot, documentRef } = createModalHarness({
      character: buildCharacter({ card: { speechExamples: ['one', 'two', 'three'] } }),
    });
    modalRoot.querySelector('#char-example-remove-1').focus();
    await modalRoot.querySelector('#char-example-remove-1').dispatchEvent('click');
    assert.equal(documentRef.activeElement, modalRoot.querySelector('#char-example-remove-0'));
    assert.equal(modalRoot.querySelector('#char-example-1').value, 'three');

    await modalRoot.querySelector('#char-example-remove-0').dispatchEvent('click');
    assert.equal(documentRef.activeElement, modalRoot.querySelector('#char-example-add'));
    assert.equal(modalRoot.querySelector('#char-example-0').value, 'three');
    assert.equal(modalRoot.querySelector('#char-example-1'), null);
  });

  it('keeps a visible disclosure marker on the group titles and a focus ring on them', () => {
    const rules = parseCssRules(fs.readFileSync(path.join(PublicDirPath, 'styles.css'), 'utf8'));
    const title = rules.find((rule) => rule.selector === '.card-section-title');
    assert.notEqual(title, undefined);
    assert.match(title.body, /display:\s*list-item;/);
    assert.doesNotMatch(title.body, /display:\s*(flex|grid|block|inline-flex);/);
    assert.doesNotMatch(title.body, /list-style(-type)?:\s*none/);
    assert.doesNotMatch(title.body, /(?:#[0-9a-fA-F]{3,8}\b|rgba?\()/);
    assert.equal(rules.some((rule) => rule.selector.split(',').map((part) => part.trim()).includes('summary:focus-visible')), true);
  });

  it('shows no hint for a field the payload leaves out, whatever is typed into it', async () => {
    const { modalRoot } = createModalHarness({
      character: buildCharacter({
        card: { age: '?', hair: 'red', height: '?', body: '?' },
      }),
    });
    /**
     * @param {string} bookKey
     * @returns {object}
     */
    const hint = (bookKey) => modalRoot.querySelector(`#char-card-hint-${bookKey}`);
    for (const bookKey of ['age', 'hair', 'build']) {
      assert.equal(hint(bookKey).textContent, '');
      assert.equal(hint(bookKey).classList.contains('is-hidden'), true);
    }

    const hairInput = modalRoot.querySelector('#char-card-hair');
    hairInput.value = 'reddish';
    await hairInput.dispatchEvent('input');
    assert.equal(hint('hair').textContent, '');
    assert.equal(hint('hair').classList.contains('is-hidden'), true);
  });

  it('shows the error where the Edit click was and does not open the window when the fetch fails', async () => {
    const harness = createBrowserHarness({
      castItems: [buildCharacter()],
      characterGetHandler: () => ({ status: 404, body: { error: 'Character not found: char-1' } }),
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector('#inspector-drawer');
    const modalRoot = harness.shell.querySelector('#modal-root');
    await harness.shell.querySelector('#inspector-toggle-btn').dispatchEvent('click');
    await findButton(drawerEl, 'Cast').dispatchEvent('click');

    await findButton(drawerEl, 'Edit').dispatchEvent('click');
    assert.equal(modalRoot.querySelector('#character-modal-title'), null);
    assert.deepEqual(listAlertTexts(drawerEl, 'is-danger'), ['Character not found: char-1']);
    assert.equal(findButton(drawerEl, 'Edit').disabled, false);
    assert.equal(findAllButtonLabels(drawerEl).includes('Opening...'), false);
  });

  it('shows the four status line texts, the loading state, and the warning and danger alerts in Settings and in the Character modal', async () => {
    const { drawer, drawerEl, documentRef, shell } = createDrawerHarness();
    const modalRoot = shell.querySelector('#modal-root');
    const characterModal = new CharacterModal({ modalRoot, documentRef, onSave: async () => {} });
    characterModal.open({ modelCatalog: buildCatalog(2), onRefreshModels: async () => {} });

    drawer.setModelCatalogLoading(true);
    characterModal.setModelCatalogLoading(true);
    for (const surface of [drawerEl, modalRoot]) {
      assert.ok(listMetaTexts(surface).includes('Loading OpenRouter catalog...'));
      const busyButton = findButton(surface, 'Loading catalog...');
      assert.equal(busyButton.disabled, true);
      assert.ok(busyButton.classList.contains('is-loading'));
    }

    for (const statusCase of StatusCases) {
      drawer.setModelCatalog(statusCase.catalog);
      characterModal.setModelCatalog(statusCase.catalog);
      for (const surface of [drawerEl, modalRoot]) {
        assert.ok(listMetaTexts(surface).includes(statusCase.expectedText), statusCase.expectedText);
        assert.equal(listMetaTexts(surface).includes('Loading OpenRouter catalog...'), false);
        assert.equal(findButton(surface, 'Refresh OpenRouter models').disabled, false);
        const expectedWarnings = statusCase.catalog.warning === null ? [] : [statusCase.catalog.warning];
        assert.deepEqual(listAlertTexts(surface, 'is-warning'), expectedWarnings);
        assert.deepEqual(listAlertTexts(surface, 'is-danger'), []);
      }
    }

    const freshWithWarning = buildCatalog(2, { warning: 'Loaded live OpenRouter models, but failed to update local cache: disk full' });
    drawer.setModelCatalog(freshWithWarning);
    characterModal.setModelCatalog(freshWithWarning);
    for (const surface of [drawerEl, modalRoot]) {
      assert.deepEqual(listAlertTexts(surface, 'is-warning'), [freshWithWarning.warning]);
    }

    drawer.setModelCatalogError('OpenRouter is unreachable.');
    characterModal.setModelCatalogError('OpenRouter is unreachable.');
    for (const surface of [drawerEl, modalRoot]) {
      assert.deepEqual(listAlertTexts(surface, 'is-danger'), ['OpenRouter is unreachable.']);
      assert.equal(findButton(surface, 'Refresh OpenRouter models').disabled, false);
    }

    drawer.setModelCatalogLoading(true);
    characterModal.setModelCatalogLoading(true);
    for (const surface of [drawerEl, modalRoot]) {
      assert.deepEqual(listAlertTexts(surface, 'is-danger'), []);
    }
  });

  it('shows a settings save warning in the Settings tab and keeps it when the drawer closes, until the next save', async () => {
    const warningText = 'The director slot model vendor/model-001 could not be checked: timed out after 10 seconds.';
    let putCount = 0;
    const harness = createBrowserHarness({
      settingsPutHandler: (request) => {
        putCount += 1;
        return { status: 200, body: { ...request.body, warnings: putCount === 1 ? [warningText] : [] } };
      },
    });
    const { shell } = harness;
    await harness.app.init();
    const drawerEl = shell.querySelector('#inspector-drawer');
    await findButton(drawerEl, 'Settings').dispatchEvent('click');
    await waitUntil(() => listMetaTexts(drawerEl).includes('OpenRouter models: 2 · Cached 2026-11-25T12:00:00.000Z'));

    await drawerEl.querySelector('form').dispatchEvent('submit');
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), [warningText]);
    assert.ok(drawerEl.textContent.includes('Settings saved.'));
    const firstPut = harness.requests.find((request) => request.method === 'PUT');
    assert.equal(firstPut.headers['X-Worlds-CSRF'], 'ui-test-csrf');

    await drawerEl.querySelector('form').dispatchEvent('submit');
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), []);

    putCount = 0;
    await drawerEl.querySelector('form').dispatchEvent('submit');
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), [warningText]);
    const toggleButton = shell.querySelector('#inspector-toggle-btn');
    await toggleButton.dispatchEvent('click');
    await toggleButton.dispatchEvent('click');
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), [warningText]);

    putCount = 1;
    await drawerEl.querySelector('form').dispatchEvent('submit');
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), []);
    assert.deepEqual(harness.unexpected, []);
  });

  it('keeps settings save warnings when the drawer closes and when Clear saved key runs, and clears them only on the next save', async () => {
    const warningText = 'The director slot model vendor/model-001 could not be checked: HTTP 500.';
    const { drawer, drawerEl } = createDrawerHarness();
    drawer.setSettings({ ...buildBrowserSettings(), apiKey: { configured: true, source: 'secrets' } });
    drawer.setSettingsWarnings([warningText]);
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), [warningText]);

    drawer.setOpen(true);
    drawer.setOpen(false);
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), [warningText]);

    await findButton(drawerEl, 'Clear saved key').dispatchEvent('click');
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), [warningText]);
    assert.ok(drawerEl.textContent.includes('Saved key override cleared.'));

    await drawerEl.querySelector('form').dispatchEvent('submit');
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), []);
  });

  it('keeps the shown Settings warnings through Clear saved key in the real app while the clear still saves and updates the top bar, and clears them only on a Settings Save that returns none', async () => {
    const warningText = 'The director slot model vendor/model-001 could not be checked: HTTP 500.';
    let nextWarnings = [warningText];
    const harness = createBrowserHarness({
      settingsPutHandler: (request) => {
        const isClear = request.body.openRouterApiKey === null;
        return {
          status: 200,
          body: {
            ...buildBrowserSettings(),
            ...request.body,
            apiKey: isClear ? { configured: false, source: 'none' } : { configured: true, source: 'secrets' },
            dailyWarnUsd: isClear ? 0 : null,
            warnings: nextWarnings,
          },
        };
      },
    });
    const { shell } = harness;
    await harness.app.init();
    const drawerEl = shell.querySelector('#inspector-drawer');
    const spendBanner = shell.querySelector('#spend-warning-banner');
    await findButton(drawerEl, 'Settings').dispatchEvent('click');
    await waitUntil(() => listMetaTexts(drawerEl).includes('OpenRouter models: 2 · Cached 2026-11-25T12:00:00.000Z'));

    await drawerEl.querySelector('form').dispatchEvent('submit');
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), [warningText]);
    assert.equal(spendBanner.classList.contains('is-hidden'), true);

    nextWarnings = [];
    await findButton(drawerEl, 'Clear saved key').dispatchEvent('click');
    const putRequests = harness.requests.filter((request) => request.method === 'PUT');
    assert.equal(putRequests.length, 2);
    assert.equal(putRequests[1].body.openRouterApiKey, null);
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), [warningText]);
    assert.ok(drawerEl.textContent.includes('Saved key override cleared.'));
    assert.ok(drawerEl.textContent.includes('Not configured'));
    assert.equal(spendBanner.classList.contains('is-hidden'), false);

    await drawerEl.querySelector('form').dispatchEvent('submit');
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), []);
    assert.deepEqual(harness.unexpected, []);
  });

  it('scrolls the first save warning into view after a warned save in Settings and in the Character modal, and does not scroll after a save without warnings', async () => {
    const settingsWarnings = ['First settings warning.', 'Second settings warning.'];
    const characterWarnings = ['First character warning.', 'Second character warning.'];
    let settingsWarned = true;
    const harness = createBrowserHarness({
      settingsPutHandler: (request) => ({
        status: 200,
        body: { ...request.body, warnings: settingsWarned ? settingsWarnings : [] },
      }),
      characterHandler: (request) => ({
        status: 200,
        body: {
          id: 'char-1',
          slug: 'maya',
          name: 'Maya',
          isPlayer: false,
          bookHints: {},
          ...request.body,
          warnings: request.method === 'POST' ? characterWarnings : [],
        },
      }),
    });
    const { shell, documentRef } = harness;
    await harness.app.init();
    const drawerEl = shell.querySelector('#inspector-drawer');
    const modalRoot = shell.querySelector('#modal-root');
    await findButton(drawerEl, 'Settings').dispatchEvent('click');
    await waitUntil(() => listMetaTexts(drawerEl).includes('OpenRouter models: 2 · Cached 2026-11-25T12:00:00.000Z'));
    assert.deepEqual(documentRef.scrollLog, []);

    await drawerEl.querySelector('form').dispatchEvent('submit');
    assert.equal(documentRef.scrollLog.length, 1);
    assert.equal(documentRef.scrollLog[0].element.textContent, settingsWarnings[0]);
    assert.ok(drawerEl.contains(documentRef.scrollLog[0].element));
    assert.deepEqual(documentRef.scrollLog[0].options, { block: 'nearest' });

    settingsWarned = false;
    await drawerEl.querySelector('form').dispatchEvent('submit');
    assert.deepEqual(listAlertTexts(drawerEl, 'is-warning'), []);
    assert.equal(documentRef.scrollLog.length, 1);

    await findButton(drawerEl, 'Cast').dispatchEvent('click');
    await findButton(drawerEl, 'Add Character').dispatchEvent('click');
    const nameInput = modalRoot.querySelector('#char-name-input');
    nameInput.value = 'Maya';
    await nameInput.dispatchEvent('input');
    await modalRoot.querySelector('form').dispatchEvent('submit');
    assert.equal(documentRef.scrollLog.length, 2);
    assert.equal(documentRef.scrollLog[1].element.textContent, characterWarnings[0]);
    assert.ok(modalRoot.contains(documentRef.scrollLog[1].element));
    assert.deepEqual(documentRef.scrollLog[1].options, { block: 'nearest' });

    await modalRoot.querySelector('form').dispatchEvent('submit');
    assert.equal(modalRoot.querySelector('form'), null);
    assert.equal(documentRef.scrollLog.length, 2);
    assert.deepEqual(harness.unexpected, []);
  });

  it('keeps the Character modal open on the saved character when a save returns warnings, and closes it when there are none', async () => {
    const warningText = "Maya's model override vendor/model-009 could not be checked: HTTP 500.";
    const harness = createBrowserHarness({
      characterHandler: (request) => ({
        status: 200,
        body: {
          id: 'char-1',
          slug: 'maya',
          name: 'Maya',
          isPlayer: false,
          bookHints: { hair: 'black' },
          ...request.body,
          warnings: request.method === 'POST' ? [warningText] : [],
        },
      }),
    });
    const { shell } = harness;
    await harness.app.init();
    const drawerEl = shell.querySelector('#inspector-drawer');
    const modalRoot = shell.querySelector('#modal-root');
    await findButton(drawerEl, 'Cast').dispatchEvent('click');
    await findButton(drawerEl, 'Add Character').dispatchEvent('click');

    const nameInput = modalRoot.querySelector('#char-name-input');
    nameInput.value = 'Maya';
    await nameInput.dispatchEvent('input');
    const modelInput = modalRoot.querySelector('#char-model-input');
    modelInput.value = 'vendor/model-009';
    await modelInput.dispatchEvent('input');
    await modalRoot.querySelector('form').dispatchEvent('submit');

    assert.notEqual(modalRoot.querySelector('form'), null);
    assert.equal(modalRoot.querySelector('#character-modal-title').textContent, 'Edit Character');
    assert.deepEqual(listAlertTexts(modalRoot, 'is-warning'), [warningText]);
    assert.equal(modalRoot.querySelector('#char-name-input').value, 'Maya');
    assert.equal(modalRoot.querySelector('#char-model-input').value, 'vendor/model-009');
    assert.equal(modalRoot.querySelector('#char-card-hint-hair').textContent, 'In the book now: black');
    assert.equal(harness.requests.filter((request) => request.method === 'POST' && request.path.endsWith('/characters')).length, 1);

    await modalRoot.querySelector('form').dispatchEvent('submit');
    assert.equal(modalRoot.querySelector('form'), null);
    const patchRequest = harness.requests.find((request) => request.method === 'PATCH');
    assert.equal(patchRequest.path, '/api/campaigns/camp-1/characters/char-1');
    assert.deepEqual(harness.unexpected, []);
  });

  it('keeps focus and caret in a Settings text field, and only focus on a number field and the Pedant checkbox, across async catalog updates', () => {
    const { drawer, drawerEl, documentRef, shell } = createDrawerHarness();
    const updates = [
      /**
       * @returns {void}
       */
      () => drawer.setModelCatalogLoading(true),
      /**
       * @returns {void}
       */
      () => drawer.setModelCatalog(buildCatalog(2)),
      /**
       * @returns {void}
       */
      () => drawer.setModelCatalogError('OpenRouter is unreachable.'),
    ];

    for (const applyUpdate of updates) {
      const textField = drawerEl.querySelector('#settings-model-director');
      textField.focus();
      textField.selectionStart = 3;
      textField.selectionEnd = 6;
      applyUpdate();
      const restoredText = drawerEl.querySelector('#settings-model-director');
      assert.notEqual(restoredText, textField);
      assert.equal(documentRef.activeElement, restoredText);
      assert.equal(restoredText.selectionStart, 3);
      assert.equal(restoredText.selectionEnd, 6);

      for (const fieldId of ['settings-public-odds', 'settings-pedant-enabled']) {
        const plainField = drawerEl.querySelector(`#${fieldId}`);
        plainField.focus();
        applyUpdate();
        const restoredField = drawerEl.querySelector(`#${fieldId}`);
        assert.notEqual(restoredField, plainField);
        assert.equal(documentRef.activeElement, restoredField);
      }

      const filterField = drawerEl.querySelector('#settings-model-filter');
      filterField.focus();
      filterField.selectionStart = 1;
      filterField.selectionEnd = 1;
      applyUpdate();
      assert.equal(documentRef.activeElement, drawerEl.querySelector('#settings-model-filter'));
      assert.equal(drawerEl.querySelector('#settings-model-filter').selectionStart, 1);
    }

    const outsideField = documentRef.createElement('input');
    outsideField.id = 'outside-field';
    shell.append(outsideField);
    outsideField.focus();
    drawer.setModelCatalog(buildCatalog(2));
    assert.equal(documentRef.activeElement, outsideField);
  });

  it('keeps focus, caret, selection and card scroll on the same field ID across each async catalog update in the Character modal, and focuses the name field only on open', async () => {
    const textFieldIds = [
      'char-name-input',
      'char-aliases-input',
      'char-card-hair',
      'char-card-personalitySummary',
      'char-card-speakingStyle',
      'char-card-scenario',
      'char-model-input',
      'char-model-filter',
    ];
    const focusOnlyFieldIds = ['char-tier-select', 'char-player-checkbox', 'char-model-picker'];
    const catalogUpdates = [
      [
        'setModelCatalogLoading',
        /**
         * @param {CharacterModal} modal
         * @returns {void}
         */
        (modal) => modal.setModelCatalogLoading(true),
      ],
      [
        'setModelCatalog',
        /**
         * @param {CharacterModal} modal
         * @returns {void}
         */
        (modal) => modal.setModelCatalog(buildCatalog(3)),
      ],
      [
        'setModelCatalogError',
        /**
         * @param {CharacterModal} modal
         * @returns {void}
         */
        (modal) => modal.setModelCatalogError('OpenRouter is unreachable.'),
      ],
    ];

    const opened = createModalHarness();
    assert.equal(opened.documentRef.activeElement, opened.modalRoot.querySelector('#char-name-input'));

    for (const [updateName, applyUpdate] of catalogUpdates) {
      for (const fieldId of [...textFieldIds, ...focusOnlyFieldIds]) {
        const { modal, modalRoot, documentRef } = createModalHarness();
        const isTextField = textFieldIds.includes(fieldId);
        const field = modalRoot.querySelector(`#${fieldId}`);
        const label = `${updateName} on ${fieldId}`;
        if (isTextField) {
          field.value = 'Half-typed text';
          await field.dispatchEvent('input');
        }
        field.focus();
        field.selectionStart = 2;
        field.selectionEnd = 6;
        modalRoot.querySelector('.modal-card').scrollTop = 321;

        applyUpdate(modal);

        const restored = modalRoot.querySelector(`#${fieldId}`);
        assert.notEqual(restored, field, label);
        assert.equal(documentRef.activeElement, restored, label);
        assert.equal(modalRoot.querySelector('.modal-card').scrollTop, 321, label);
        if (isTextField) {
          assert.equal(restored.selectionStart, 2, label);
          assert.equal(restored.selectionEnd, 6, label);
          assert.equal(restored.value, 'Half-typed text', label);
        }
      }
    }
  });

  it('leaves focus outside the Character modal untouched on async catalog updates and still keeps the card scroll', () => {
    const { modal, modalRoot, documentRef, shell } = createModalHarness();
    const outsideField = documentRef.createElement('input');
    outsideField.id = 'outside-field';
    shell.append(outsideField);
    outsideField.focus();
    modalRoot.querySelector('.modal-card').scrollTop = 150;

    modal.setModelCatalogLoading(true);
    modal.setModelCatalog(buildCatalog(3));
    modal.setModelCatalogError('OpenRouter is unreachable.');

    assert.equal(documentRef.activeElement, outsideField);
    assert.equal(modalRoot.querySelector('.modal-card').scrollTop, 150);
  });

  it('renders every model in the Character modal dropdown in one group with a count label equal to the option count and no undefined prices', () => {
    const catalog = buildCatalog(75);
    delete catalog.openrouter[3].promptCostPerMillion;
    delete catalog.openrouter[3].completionCostPerMillion;
    catalog.openrouter[5].isModerated = true;
    catalog.recommended = [{ id: 'legacy/recommended-model', name: 'Legacy', recommendedFor: 'old' }];
    const { modalRoot } = createModalHarness({ catalog });

    const picker = modalRoot.querySelector('#char-model-picker');
    const optionValues = listOptionValues(modalRoot, '#char-model-picker');
    assert.equal(optionValues.length, 75);
    assert.equal(new Set(optionValues).size, 75);
    assert.equal(optionValues.includes('legacy/recommended-model'), false);
    const groups = picker.querySelectorAll('optgroup');
    assert.equal(groups.length, 1);
    assert.equal(groups[0].label, 'OpenRouter Catalog (75)');
    assert.equal(groups[0].querySelectorAll('option').length, 75);
    const optionTexts = picker.querySelectorAll('option').map((option) => option.textContent);
    assert.equal(optionTexts.some((text) => text.includes('undefined') || text.includes('null') || text.includes('$undefined')), false);
    assert.ok(optionTexts.includes('vendor/model-000 (33k, $0.3/$0.5)'));
    assert.ok(optionTexts.includes('vendor/model-003 (33k)'));
    assert.ok(optionTexts.includes('vendor/model-005 (33k, $0.3/$0.5, moderated)'));
  });

  it('shows only the filtered matches in the Character modal, selects the empty option and keeps the saved ID when the filter hides it, with the option text of ruling 21', async () => {
    const { modalRoot, savedPayloads } = createModalHarness({
      character: { ...buildCharacter(), modelOverride: 'vendor/model-001' },
      catalog: buildCatalog(75),
    });
    const picker = modalRoot.querySelector('#char-model-picker');
    const filterInput = modalRoot.querySelector('#char-model-filter');
    assert.equal(picker.value, 'vendor/model-001');
    assert.equal(picker.querySelectorAll('option')[0].textContent, 'Use tier default (no override)');

    filterInput.value = 'model-07';
    await filterInput.dispatchEvent('input');
    assert.deepEqual(listOptionValues(modalRoot, '#char-model-picker'), [
      'vendor/model-070',
      'vendor/model-071',
      'vendor/model-072',
      'vendor/model-073',
      'vendor/model-074',
    ]);
    assert.equal(picker.querySelector('optgroup').label, 'OpenRouter Catalog (5 of 75)');
    assert.equal(picker.value, '');
    assert.equal(modalRoot.querySelector('#char-model-input').value, 'vendor/model-001');
    assert.equal(picker.querySelectorAll('option')[0].textContent, 'Select an OpenRouter model...');

    filterInput.value = '';
    await filterInput.dispatchEvent('input');
    assert.equal(picker.value, 'vendor/model-001');
    assert.equal(picker.querySelectorAll('option')[0].textContent, 'Use tier default (no override)');

    filterInput.value = 'model-07';
    await filterInput.dispatchEvent('input');
    picker.value = 'vendor/model-070';
    await picker.dispatchEvent('change');
    assert.equal(modalRoot.querySelector('#char-model-input').value, 'vendor/model-070');
    picker.value = '';
    await picker.dispatchEvent('change');
    assert.equal(modalRoot.querySelector('#char-model-input').value, '');
    await modalRoot.querySelector('form').dispatchEvent('submit');
    assert.equal(savedPayloads[0].modelOverride, null);
  });

  it('keeps the catalog group with zero options and an N of M label when the filter matches nothing, in the Character modal and in Settings', async () => {
    const { modalRoot } = createModalHarness({ catalog: buildCatalog(75) });
    const filterInput = modalRoot.querySelector('#char-model-filter');
    filterInput.value = 'no-such-model';
    await filterInput.dispatchEvent('input');
    const modalPicker = modalRoot.querySelector('#char-model-picker');
    const modalGroups = modalPicker.querySelectorAll('optgroup');
    assert.equal(modalGroups.length, 1);
    assert.equal(modalGroups[0].label, 'OpenRouter Catalog (0 of 75)');
    assert.equal(modalGroups[0].querySelectorAll('option').length, 0);
    assert.equal(modalPicker.querySelectorAll('option').length, 1);

    const { drawer, drawerEl } = createDrawerHarness();
    drawer.setModelCatalog(buildCatalog(75));
    const settingsFilter = drawerEl.querySelector('#settings-model-filter');
    settingsFilter.value = 'no-such-model';
    await settingsFilter.dispatchEvent('input');
    for (const slotKey of ['director', 'composer', 'main', 'recurring', 'scribe']) {
      const settingsPicker = drawerEl.querySelector(`#settings-model-picker-${slotKey}`);
      const settingsGroups = settingsPicker.querySelectorAll('optgroup');
      assert.equal(settingsGroups.length, 1);
      assert.equal(settingsGroups[0].label, 'OpenRouter Catalog (0 of 75)');
      assert.equal(settingsGroups[0].querySelectorAll('option').length, 0);
    }

    const nullCatalog = createModalHarness({ catalog: null });
    const nullFilter = nullCatalog.modalRoot.querySelector('#char-model-filter');
    nullFilter.value = 'no-such-model';
    await nullFilter.dispatchEvent('input');
    const nullPicker = nullCatalog.modalRoot.querySelector('#char-model-picker');
    assert.equal(nullPicker.querySelectorAll('optgroup').length, 0);
    assert.equal(nullPicker.querySelectorAll('option').length, 1);

    const emptyCatalog = createModalHarness({ catalog: buildCatalog(0) });
    const emptyPicker = emptyCatalog.modalRoot.querySelector('#char-model-picker');
    const emptyGroups = emptyPicker.querySelectorAll('optgroup');
    assert.equal(emptyGroups.length, 1);
    assert.equal(emptyGroups[0].label, 'OpenRouter Catalog (0)');
    assert.equal(emptyGroups[0].querySelectorAll('option').length, 0);
  });

  it('does not re-render the Scene and Memory tabs on a catalog update, and shows the new catalog when the Settings tab opens', () => {
    const { drawer, drawerEl, documentRef } = createDrawerHarness();
    drawer.setCampaign(BrowserCampaign);
    drawer.setTab('scene');
    const sceneBody = drawerEl.querySelector('.drawer-body');
    const locationInput = drawerEl.querySelector('#scene-location-input');
    locationInput.focus();
    locationInput.selectionStart = 1;
    locationInput.selectionEnd = 3;
    sceneBody.scrollTop = 500;

    drawer.setModelCatalogLoading(true);
    drawer.setModelCatalog(buildCatalog(7));
    drawer.setModelCatalogError('later error');

    assert.equal(drawerEl.querySelector('.drawer-body'), sceneBody);
    assert.equal(drawerEl.querySelector('#scene-location-input'), locationInput);
    assert.equal(documentRef.activeElement, locationInput);
    assert.equal(locationInput.selectionStart, 1);
    assert.equal(locationInput.selectionEnd, 3);
    assert.equal(sceneBody.scrollTop, 500);

    drawer.setTab('memory');
    const memoryBody = drawerEl.querySelector('.drawer-body');
    memoryBody.scrollTop = 700;
    drawer.setModelCatalogLoading(true);
    drawer.setModelCatalog(buildCatalog(7));
    drawer.setModelCatalogError('later error');
    assert.equal(drawerEl.querySelector('.drawer-body'), memoryBody);
    assert.equal(memoryBody.scrollTop, 700);

    drawer.setTab('settings');
    assert.ok(listMetaTexts(drawerEl).includes('OpenRouter models: 7 · Cached 2026-11-25T12:00:00.000Z'));
    assert.deepEqual(listAlertTexts(drawerEl, 'is-danger'), ['later error']);
    assert.equal(listOptionValues(drawerEl, '#settings-model-picker-main').length, 7);
  });

  it('keeps the drawer body scroll position across a catalog update on the Settings tab', () => {
    const { drawer, drawerEl } = createDrawerHarness();
    const settingsBody = drawerEl.querySelector('.drawer-body');
    settingsBody.scrollTop = 640;

    for (const applyUpdate of [
      /**
       * @returns {void}
       */
      () => drawer.setModelCatalogLoading(true),
      /**
       * @returns {void}
       */
      () => drawer.setModelCatalog(buildCatalog(3)),
      /**
       * @returns {void}
       */
      () => drawer.setModelCatalogError('OpenRouter is unreachable.'),
    ]) {
      applyUpdate();
      const refreshedBody = drawerEl.querySelector('.drawer-body');
      assert.notEqual(refreshedBody, settingsBody);
      assert.equal(refreshedBody.scrollTop, 640);
    }
  });

  /**
   * @returns {Promise<{harness: object, drawerEl: object, toggleButton: object, refreshAnswers: Array<{resolve: (value: any) => void}>}>}
   * @throws {Error}
   */
  async function openSettingsApp() {
    const refreshAnswers = [];
    const harness = createBrowserHarness({
      refreshHandler: () => {
        const answer = createDeferred();
        refreshAnswers.push(answer);
        return answer.promise;
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector('#inspector-drawer');
    const toggleButton = harness.shell.querySelector('#inspector-toggle-btn');
    await toggleButton.dispatchEvent('click');
    await findButton(drawerEl, 'Settings').dispatchEvent('click');
    const firstRender = drawerEl.querySelector('#settings-model-filter');
    await waitUntil(() => drawerEl.querySelector('#settings-model-filter') !== firstRender);
    await waitUntil(() => listMetaTexts(drawerEl).includes('OpenRouter models: 2 · Cached 2026-11-25T12:00:00.000Z'));
    return { harness, drawerEl, toggleButton, refreshAnswers };
  }

  it('hides the closed drawer in the stylesheet below 960 px after its slide-out and keeps the docked drawer visible from 960 px', () => {
    const stylesCss = fs.readFileSync(path.join(PublicDirPath, 'styles.css'), 'utf8');
    const wideBlock = '@media (min-width: 960px)';
    const rules = parseCssRules(stylesCss);

    const rootRules = rules.filter((rule) => rule.selector === ':root' && rule.atRules.length === 0);
    assert.equal(rootRules.length, 1);
    const durationDeclaration = /--transition-fast-duration\s*:/;
    const durationRules = rules.filter((rule) => durationDeclaration.test(rule.body));
    assert.deepEqual(durationRules, [rootRules[0]]);
    assert.equal(rootRules[0].body.match(/--transition-fast-duration\s*:/g).length, 1);
    const durationMatch = /--transition-fast-duration:\s*(\d+)ms;/.exec(rootRules[0].body);
    assert.notEqual(durationMatch, null);
    assert.ok(Number(durationMatch[1]) > 0);
    assert.match(rootRules[0].body, /--transition-fast:\s*var\(--transition-fast-duration\) ease;/);

    const hiddenRules = rules.filter((rule) => rule.selector === '.inspector-drawer' && rule.atRules.length === 0);
    assert.equal(hiddenRules.length, 1);
    assert.match(hiddenRules[0].body, /visibility:\s*hidden;/);
    const hiddenTransition = /transition:\s*([^;]+);/.exec(hiddenRules[0].body);
    assert.notEqual(hiddenTransition, null);
    assert.ok(hiddenTransition[1].includes('transform var(--transition-fast)'));
    assert.ok(hiddenTransition[1].includes('visibility 0s linear var(--transition-fast-duration)'));

    const openRules = rules.filter((rule) => rule.selector === '.inspector-drawer.is-open' && rule.atRules.length === 0);
    assert.equal(openRules.length, 1);
    assert.match(openRules[0].body, /visibility:\s*visible;/);
    assert.match(openRules[0].body, /transition:[^;]*visibility 0s linear 0s/);

    const wideRules = rules.filter((rule) => {
      return rule.selector === '.inspector-drawer' && rule.atRules.length === 1 && rule.atRules[0] === wideBlock;
    });
    assert.equal(wideRules.length, 1);
    assert.match(wideRules[0].body, /visibility:\s*visible;/);

    const transitionShorthand = /(^|[\s;])transition\s*:/g;
    const transitionLonghand = /(^|[\s;])transition-[a-z-]+\s*:/;
    for (const topRule of [hiddenRules[0], openRules[0]]) {
      assert.equal(topRule.body.match(transitionShorthand).length, 1, topRule.selector);
      assert.doesNotMatch(topRule.body, transitionLonghand, topRule.selector);
    }

    const allowedDrawerRules = [hiddenRules[0], openRules[0], wideRules[0]];
    const drawerRules = rules.filter((rule) => {
      return rule.selector.includes('.inspector-drawer') || rule.selector.includes('#inspector-drawer');
    });
    const otherDrawerRules = drawerRules.filter((rule) => !allowedDrawerRules.includes(rule));
    assert.ok(otherDrawerRules.length > 0);
    for (const otherRule of otherDrawerRules) {
      assert.doesNotMatch(otherRule.body, /(^|[\s;])(visibility|transition(-[a-z-]+)?)\s*:/, otherRule.selector);
    }

    const reducedRules = rules.filter((rule) => {
      return rule.selector === '*, *::before, *::after'
        && rule.atRules.length === 1
        && rule.atRules[0] === '@media (prefers-reduced-motion: reduce)';
    });
    assert.equal(reducedRules.length, 1);
    assert.match(reducedRules[0].body, /transition-delay:\s*0s !important;/);
  });

  it('keeps focus and caret in the Settings filter when Escape closes the drawer on a wide screen', async () => {
    const { harness, drawerEl, toggleButton } = await openSettingsApp();
    const { documentRef } = harness;
    const filterField = drawerEl.querySelector('#settings-model-filter');
    filterField.focus();
    filterField.selectionStart = 2;
    filterField.selectionEnd = 2;
    assert.equal(toggleButton.getAttribute('aria-expanded'), 'true');
    assert.equal(drawerEl.classList.contains('is-open'), true);

    await documentRef.dispatchKeydown('Escape');

    assert.equal(toggleButton.getAttribute('aria-expanded'), 'false');
    assert.equal(drawerEl.classList.contains('is-open'), false);
    assert.equal(documentRef.activeElement, filterField);
    assert.equal(filterField.selectionStart, 2);
  });

  it('returns focus to Refresh when the load ends after Escape closed the drawer on a wide screen', async () => {
    const { harness, drawerEl, toggleButton, refreshAnswers } = await openSettingsApp();
    const { documentRef } = harness;
    const refreshButton = drawerEl.querySelector('#settings-refresh-models');
    refreshButton.focus();
    const pendingClick = refreshButton.dispatchEvent('click');
    await waitUntil(() => refreshAnswers.length === 1);
    assert.equal(documentRef.activeElement, documentRef.body);

    await documentRef.dispatchKeydown('Escape');
    assert.equal(toggleButton.getAttribute('aria-expanded'), 'false');
    assert.equal(drawerEl.classList.contains('is-open'), false);
    refreshAnswers[0].resolve({ status: 200, body: buildCatalog(3) });
    await pendingClick;

    assert.equal(documentRef.activeElement, drawerEl.querySelector('#settings-refresh-models'));
  });

  it('keeps focus and caret on a catalog update and returns focus to Refresh for a drawer that was never opened, as on a wide screen', async () => {
    const { drawer, drawerEl, documentRef } = createDrawerHarness();
    assert.equal(drawer.isOpen(), false);

    const filterField = drawerEl.querySelector('#settings-model-filter');
    filterField.focus();
    filterField.selectionStart = 2;
    filterField.selectionEnd = 2;
    drawer.setModelCatalog(buildCatalog(3));
    const restoredFilter = drawerEl.querySelector('#settings-model-filter');
    assert.notEqual(restoredFilter, filterField);
    assert.equal(documentRef.activeElement, restoredFilter);
    assert.equal(restoredFilter.selectionStart, 2);

    const refreshButton = drawerEl.querySelector('#settings-refresh-models');
    refreshButton.focus();
    await refreshButton.dispatchEvent('click');
    drawer.setModelCatalogLoading(true);
    drawer.setModelCatalog(buildCatalog(3));
    assert.equal(documentRef.activeElement, drawerEl.querySelector('#settings-refresh-models'));
  });

  it('keeps focus on every Settings drawer button, the header Close, the five tabs, Apply suggested defaults, Clear saved key, Cancel and Save, across each catalog update', () => {
    const tabIds = ['scene', 'cast', 'memory', 'findings', 'settings'];
    const buttonIds = [
      'drawer-close',
      ...tabIds.map((tabId) => `drawer-tab-${tabId}`),
      'settings-apply-defaults',
      'settings-clear-key',
      'settings-cancel',
      'settings-save',
    ];
    const catalogUpdates = [
      [
        'setModelCatalogLoading',
        /**
         * @param {InspectorDrawer} drawer
         * @returns {void}
         */
        (drawer) => drawer.setModelCatalogLoading(true),
      ],
      [
        'setModelCatalog',
        /**
         * @param {InspectorDrawer} drawer
         * @returns {void}
         */
        (drawer) => drawer.setModelCatalog(buildCatalog(3)),
      ],
      [
        'setModelCatalogError',
        /**
         * @param {InspectorDrawer} drawer
         * @returns {void}
         */
        (drawer) => drawer.setModelCatalogError('OpenRouter is unreachable.'),
      ],
    ];
    const { drawer, drawerEl, documentRef } = createDrawerHarness();
    drawer.setSettings({ ...buildBrowserSettings(), apiKey: { configured: true, source: 'secrets' } });

    for (const [updateName, applyUpdate] of catalogUpdates) {
      for (const buttonId of buttonIds) {
        const label = `${updateName} on ${buttonId}`;
        const button = drawerEl.querySelector(`#${buttonId}`);
        assert.notEqual(button, null, label);
        button.focus();
        assert.equal(documentRef.activeElement, button, label);
        applyUpdate(drawer);
        const restored = drawerEl.querySelector(`#${buttonId}`);
        assert.notEqual(restored, button, label);
        assert.equal(documentRef.activeElement, restored, label);
      }
    }
  });

  it('keeps focus on the Character modal Close, Cancel, Save and avatar buttons across each catalog update', () => {
    const avatarTokens = ['sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral'];
    const buttonIds = [
      'char-modal-close',
      'char-modal-cancel',
      'char-modal-save',
      ...avatarTokens.map((token) => `char-avatar-${token}`),
    ];
    const catalogUpdates = [
      [
        'setModelCatalogLoading',
        /**
         * @param {CharacterModal} modal
         * @returns {void}
         */
        (modal) => modal.setModelCatalogLoading(true),
      ],
      [
        'setModelCatalog',
        /**
         * @param {CharacterModal} modal
         * @returns {void}
         */
        (modal) => modal.setModelCatalog(buildCatalog(3)),
      ],
      [
        'setModelCatalogError',
        /**
         * @param {CharacterModal} modal
         * @returns {void}
         */
        (modal) => modal.setModelCatalogError('OpenRouter is unreachable.'),
      ],
    ];
    const { modal, modalRoot, documentRef } = createModalHarness();

    for (const [updateName, applyUpdate] of catalogUpdates) {
      for (const buttonId of buttonIds) {
        const label = `${updateName} on ${buttonId}`;
        const button = modalRoot.querySelector(`#${buttonId}`);
        assert.notEqual(button, null, label);
        button.focus();
        assert.equal(documentRef.activeElement, button, label);
        applyUpdate(modal);
        const restored = modalRoot.querySelector(`#${buttonId}`);
        assert.notEqual(restored, button, label);
        assert.equal(documentRef.activeElement, restored, label);
      }
    }
  });

  /**
   * @param {{documentRef: object, shell: object, containerElement: object, refreshSelector: string, setLoading: () => void, setCatalog: () => void, setError: () => void}} options
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async function verifyRefreshReturnFlag({ documentRef, shell, containerElement, refreshSelector, setLoading, setCatalog, setError }) {
    const refreshButton = containerElement.querySelector(refreshSelector);
    refreshButton.focus();
    await refreshButton.dispatchEvent('click');
    setLoading();
    setCatalog();
    assert.equal(documentRef.activeElement, containerElement.querySelector(refreshSelector));
    for (const [endName, endLoad] of [['catalog', setCatalog], ['error', setError]]) {
      setLoading();
      assert.equal(documentRef.activeElement, documentRef.body, endName);
      endLoad();
      assert.equal(documentRef.activeElement, documentRef.body, endName);
    }

    const outsideField = documentRef.createElement('input');
    outsideField.id = 'outside-field';
    shell.append(outsideField);
    for (const [endName, endLoad] of [['catalog', setCatalog], ['error', setError]]) {
      await containerElement.querySelector(refreshSelector).dispatchEvent('click');
      setLoading();
      outsideField.focus();
      endLoad();
      assert.equal(documentRef.activeElement, outsideField, endName);
      assert.equal(containerElement.contains(documentRef.activeElement), false, endName);
    }
  }

  it('never pulls in focus that sits outside the container on a Refresh return, and returns focus once per click, in Settings and in the Character modal', async () => {
    const drawerHarness = createDrawerHarness();
    await verifyRefreshReturnFlag({
      documentRef: drawerHarness.documentRef,
      shell: drawerHarness.shell,
      containerElement: drawerHarness.drawerEl,
      refreshSelector: '#settings-refresh-models',
      setLoading: () => drawerHarness.drawer.setModelCatalogLoading(true),
      setCatalog: () => drawerHarness.drawer.setModelCatalog(buildCatalog(3)),
      setError: () => drawerHarness.drawer.setModelCatalogError('OpenRouter is unreachable.'),
    });

    const modalHarness = createModalHarness();
    await verifyRefreshReturnFlag({
      documentRef: modalHarness.documentRef,
      shell: modalHarness.shell,
      containerElement: modalHarness.modalRoot,
      refreshSelector: '#char-refresh-models',
      setLoading: () => modalHarness.modal.setModelCatalogLoading(true),
      setCatalog: () => modalHarness.modal.setModelCatalog(buildCatalog(3)),
      setError: () => modalHarness.modal.setModelCatalogError('OpenRouter is unreachable.'),
    });
  });

  it('clears the pending Settings Refresh flag when the load ends while another tab is active', async () => {
    const { drawer, drawerEl, documentRef } = createDrawerHarness();
    await drawerEl.querySelector('#settings-refresh-models').dispatchEvent('click');
    drawer.setModelCatalogLoading(true);
    drawer.setTab('scene');
    drawer.setModelCatalog(buildCatalog(3));
    drawer.setTab('settings');
    drawer.setModelCatalogLoading(true);
    drawer.setModelCatalogError('later error');
    assert.equal(documentRef.activeElement, documentRef.body);
    assert.equal(drawerEl.contains(documentRef.activeElement), false);
  });

  /**
   * @param {{harness: {shell: object, documentRef: object}, refreshAnswers: Array<{resolve: (value: any) => void}>, containerElement: object, refreshSelector: string, otherFieldSelector: string}} options
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async function verifyRefreshFocusReturn({ harness, refreshAnswers, containerElement, refreshSelector, otherFieldSelector }) {
    const { documentRef } = harness;
    const outcomes = [
      { status: 200, body: buildCatalog(3) },
      { status: 502, body: { error: 'OpenRouter is unreachable.' } },
    ];
    for (const outcome of outcomes) {
      const answerIndex = refreshAnswers.length;
      const refreshButton = containerElement.querySelector(refreshSelector);
      refreshButton.focus();
      assert.equal(documentRef.activeElement, refreshButton);
      const pendingClick = refreshButton.dispatchEvent('click');
      await waitUntil(() => refreshAnswers.length === answerIndex + 1);
      assert.equal(documentRef.activeElement, documentRef.body);
      refreshAnswers[answerIndex].resolve(outcome);
      await pendingClick;
      assert.equal(documentRef.activeElement, containerElement.querySelector(refreshSelector), `outcome ${outcome.status}`);
      assert.equal(containerElement.querySelector(refreshSelector).disabled, false);
    }

    const otherAnswerIndex = refreshAnswers.length;
    const lastRefreshButton = containerElement.querySelector(refreshSelector);
    lastRefreshButton.focus();
    const lastClick = lastRefreshButton.dispatchEvent('click');
    await waitUntil(() => refreshAnswers.length === otherAnswerIndex + 1);
    const otherField = containerElement.querySelector(otherFieldSelector);
    otherField.focus();
    refreshAnswers[otherAnswerIndex].resolve(outcomes[0]);
    await lastClick;
    assert.equal(documentRef.activeElement, containerElement.querySelector(otherFieldSelector));
    assert.notEqual(documentRef.activeElement, containerElement.querySelector(refreshSelector));
  }

  it('returns focus to the Settings Refresh button when a refresh ends with success or an error, but not when another field was focused meanwhile', async () => {
    const refreshAnswers = [];
    const harness = createBrowserHarness({
      refreshHandler: () => {
        const answer = createDeferred();
        refreshAnswers.push(answer);
        return answer.promise;
      },
    });
    const { shell } = harness;
    await harness.app.init();
    const drawerEl = shell.querySelector('#inspector-drawer');
    await findButton(drawerEl, 'Settings').dispatchEvent('click');
    await waitUntil(() => listMetaTexts(drawerEl).includes('OpenRouter models: 2 · Cached 2026-11-25T12:00:00.000Z'));

    await verifyRefreshFocusReturn({
      harness,
      refreshAnswers,
      containerElement: drawerEl,
      refreshSelector: '#settings-refresh-models',
      otherFieldSelector: '#settings-model-director',
    });
    assert.deepEqual(harness.unexpected, []);
  });

  it('returns focus to the Character modal Refresh button when a refresh ends with success or an error, but not when another field was focused meanwhile', async () => {
    const refreshAnswers = [];
    const harness = createBrowserHarness({
      refreshHandler: () => {
        const answer = createDeferred();
        refreshAnswers.push(answer);
        return answer.promise;
      },
    });
    const { shell } = harness;
    await harness.app.init();
    const drawerEl = shell.querySelector('#inspector-drawer');
    const modalRoot = shell.querySelector('#modal-root');
    await findButton(drawerEl, 'Cast').dispatchEvent('click');
    await findButton(drawerEl, 'Add Character').dispatchEvent('click');
    await waitUntil(() => listMetaTexts(modalRoot).includes('OpenRouter models: 2 · Cached 2026-11-25T12:00:00.000Z'));

    await verifyRefreshFocusReturn({
      harness,
      refreshAnswers,
      containerElement: modalRoot,
      refreshSelector: '#char-refresh-models',
      otherFieldSelector: '#char-card-personalitySummary',
    });
    assert.deepEqual(harness.unexpected, []);
  });

  it('shows the loading state when the Character modal opens during a running load, and updates it when the load lands', async () => {
    const modelLoad = createDeferred();
    const harness = createBrowserHarness({ catalogHandler: () => modelLoad.promise });
    const { shell } = harness;
    await harness.app.init();
    const drawerEl = shell.querySelector('#inspector-drawer');
    const modalRoot = shell.querySelector('#modal-root');
    await findButton(drawerEl, 'Cast').dispatchEvent('click');
    await findButton(drawerEl, 'Add Character').dispatchEvent('click');

    assert.ok(listMetaTexts(modalRoot).includes('Loading OpenRouter catalog...'));
    const busyButton = findButton(modalRoot, 'Loading catalog...');
    assert.equal(busyButton.disabled, true);
    assert.equal(listOptionValues(modalRoot, '#char-model-picker').length, 0);

    modelLoad.resolve({ status: 200, body: buildCatalog(4) });
    await waitUntil(() => listMetaTexts(modalRoot).includes('OpenRouter models: 4 · Cached 2026-11-25T12:00:00.000Z'));
    assert.equal(listMetaTexts(modalRoot).includes('Loading OpenRouter catalog...'), false);
    assert.equal(findButton(modalRoot, 'Refresh OpenRouter models').disabled, false);
    assert.equal(listOptionValues(modalRoot, '#char-model-picker').length, 4);
    assert.deepEqual(harness.unexpected, []);
  });

  it('sends POST /api/models/refresh with the CSRF header from the Settings button and from the Character modal button', async () => {
    const harness = createBrowserHarness();
    const { shell } = harness;
    await harness.app.init();
    const drawerEl = shell.querySelector('#inspector-drawer');
    const modalRoot = shell.querySelector('#modal-root');
    await findButton(drawerEl, 'Settings').dispatchEvent('click');
    await waitUntil(() => listMetaTexts(drawerEl).includes('OpenRouter models: 2 · Cached 2026-11-25T12:00:00.000Z'));
    /**
     * @param {{method: string, path: string}} request
     * @returns {boolean}
     */
    const isRefresh = (request) => request.method === 'POST' && request.path === '/api/models/refresh';
    assert.equal(harness.requests.filter(isRefresh).length, 0);

    await findButton(drawerEl, 'Refresh OpenRouter models').dispatchEvent('click');
    assert.equal(harness.requests.filter(isRefresh).length, 1);

    await findButton(drawerEl, 'Cast').dispatchEvent('click');
    await findButton(drawerEl, 'Add Character').dispatchEvent('click');
    await findButton(modalRoot, 'Refresh OpenRouter models').dispatchEvent('click');

    const refreshRequests = harness.requests.filter(isRefresh);
    assert.equal(refreshRequests.length, 2);
    for (const refreshRequest of refreshRequests) {
      assert.equal(refreshRequest.url, '/api/models/refresh');
      assert.equal(refreshRequest.headers['X-Worlds-CSRF'], 'ui-test-csrf');
    }
    assert.equal(harness.requests.filter((request) => request.method === 'GET' && request.url === '/api/models').length, 1);
    assert.deepEqual(harness.unexpected, []);
  });
});

describe('Reply tuning UI: sequential boxes, Thoughts toggle, phase labels, Settings fields, and Scene style pin', () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {string} rawText
   * @param {number} promptTokens
   * @param {number} completionTokens
   * @returns {Response}
   */
  function createSseModelResponse(rawText, promptTokens, completionTokens) {
    const encoder = new TextEncoder();
    const bodyStream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: rawText } }] })}\n\n`),
        );
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: UiConstants.ModelFinishReason.Stop }], usage: { prompt_tokens: promptTokens, completion_tokens: completionTokens, cost: 0.001 } })}\n\n`,
          ),
        );
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });
    return new Response(bodyStream, {
      status: 200,
      headers: { [UiConstants.HttpHeader.ContentType]: UiConstants.ContentType.Sse },
    });
  }

  it('streams sequential boxes in order with live phase labels, and toggles private Thoughts without leaking into .beat-text', async () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), UiConstants.TempPrefix));
    const localDir = path.join(tempRoot, UiConstants.DefaultLocalDirName);
    fs.mkdirSync(localDir, { recursive: true, mode: 0o700 });
    const config = Object.freeze({
      port: 0,
      rootDir: tempRoot,
      localDir,
      dbPath: path.join(localDir, UiConstants.DefaultDbName),
      secretsPath: path.join(localDir, UiConstants.DefaultSecretsName),
      syncStatePath: path.join(localDir, UiConstants.DefaultSyncStateName),
      conflictsDir: path.join(localDir, UiConstants.DefaultConflictsName),
      envApiKey: null,
      r2: null,
    });

    const store = new SqliteStore(config.dbPath);
    const stepGates = [createDeferred(), createDeferred(), createDeferred(), createDeferred()];
    const stepEntered = [createDeferred(), createDeferred(), createDeferred(), createDeferred()];
    let callCounter = 0;

    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-task8-e2e-key',
      retryOptions: { delaysMs: [0], wait: async () => {} },
      fetchImpl: async () => {
        const currentIndex = callCounter;
        callCounter += 1;
        stepEntered[currentIndex].resolve(true);
        return await stepGates[currentIndex].promise;
      },
      onSpend: (dto) => store.recordSpend(dto),
    });

    const modelIds = ['openrouter/dir', 'openrouter/comp', 'openrouter/main', 'openrouter/rec', 'openrouter/scribe'];
    const server = await WorldsServer.create({
      config,
      store,
      client,
      publicDir: PublicDirPath,
      modelCatalog: createFakeModelCatalog({ modelIds }).catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(tempRoot, { recursive: true, force: true });
    });

    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const liveApi = new WorldsApi({
      baseUrl: started.url,
      csrfToken: started.csrfToken,
      fetchImpl: (url, init) => {
        return fetch(url, {
          ...init,
          headers: {
            ...(init?.headers ?? {}),
            Origin: started.url,
          },
        });
      },
    });

    await liveApi.updateSettings({
      models: {
        director: modelIds[0],
        composer: modelIds[1],
        main: modelIds[2],
        recurring: modelIds[3],
        scribe: modelIds[4],
      },
      publicOdds: 0,
      privateOdds: 0,
      scribeInterval: 0,
      pedantEnabled: false,
      dailyWarnUsd: null,
    });

    const campaign = await liveApi.createCampaign({
      title: 'Harbor Crossing',
      premise: 'Dockside standoff.',
    });
    const frost = await liveApi.createCharacter(campaign.id, {
      slug: 'frost',
      name: 'Frost',
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Slate,
    });
    const lize = await liveApi.createCharacter(campaign.id, {
      slug: 'lize',
      name: 'Lize',
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Rose,
    });
    const yumi = await liveApi.createCharacter(campaign.id, {
      slug: 'yumi',
      name: 'Yumi',
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Teal,
    });
    await liveApi.updateCampaign(campaign.id, {
      sceneState: {
        ...campaign.sceneState,
        location: 'West Jetty',
        presentIds: [frost.id, lize.id, yumi.id],
      },
    });

    const app = new WorldsApp({ api: liveApi, rootElement: shell, documentRef });
    await app.init();

    const composerBar = shell.querySelector('#composer-bar');
    const composerInput = shell.querySelector('#composer-text-input');
    const chatContainer = shell.querySelector('#chat-view');
    const phaseBanner = composerBar.querySelector('.phase-banner');
    const sendButton = findButton(composerBar, 'Send');

    composerInput.value = 'Did anyone bring a lantern?';
    await composerInput.dispatchEvent('input');
    const turnPromise = sendButton.dispatchEvent('click');

    try {
      await stepEntered[0].promise;
      await waitUntil(() => phaseBanner.textContent === UiConstants.PhaseLabel.Directing);
      const streamingAssistantCard = chatContainer
        .querySelectorAll('.turn-streaming')
        .find((card) => card.classList.contains('turn-role-assistant'));
      assert.notEqual(streamingAssistantCard, undefined);
      assert.equal(
        streamingAssistantCard.querySelector('.turn-header').textContent,
        UiConstants.PhaseLabel.StreamingHeader,
      );
      assert.equal(chatContainer.querySelectorAll('.beat-thoughts-toggle').length, 0);

      const directorXml = [
        '<scene changed="no">West Jetty | day 1 | Dusk | public</scene>',
        '<situation>Lize and Yumi check the crates near Frost.</situation>',
        '<input>player</input>',
        '<present>frost, lize, yumi</present>',
        '<remote></remote>',
        '<walkons enter="" leave=""/>',
        '<encounter accepted="no"></encounter>',
        '<pacing>group_banter</pacing>',
        '<narrator>Describe the lantern light on the pier.</narrator>',
        '<direction to="lize" reacting="player" length="short">Answer Frost first.</direction>',
        '<direction to="yumi" reacting="lize" length="short">Follow Lize.</direction>',
        '<style>combat</style>',
      ].join('\n');
      stepGates[0].resolve(
        jsonResponse(200, {
          choices: [{ message: { content: directorXml }, finish_reason: UiConstants.ModelFinishReason.Stop }],
          usage: { prompt_tokens: 45, completion_tokens: 30, cost: 0.002 },
        }),
      );

      await stepEntered[1].promise;
      await waitUntil(() => phaseBanner.textContent === UiConstants.PhaseLabel.Narrating);
      assert.equal(chatContainer.querySelectorAll('.beat-thoughts-toggle').length, 0);
      stepGates[1].resolve(createSseModelResponse('<narration>Salt spray drifted across the pier.</narration>', 30, 15));

      await stepEntered[2].promise;
      await waitUntil(() => phaseBanner.textContent === 'Lize is replying...');
      assert.equal(chatContainer.querySelectorAll('.beat-thoughts-toggle').length, 0);
      stepGates[2].resolve(
        createSseModelResponse(
          '<thoughts>Keep my dagger hidden.</thoughts>\n<reply>"Watch the dock," *Lize murmured.*</reply>\n<next>none</next>',
          40,
          20,
        ),
      );

      await stepEntered[3].promise;
      await waitUntil(() => phaseBanner.textContent === 'Yumi is replying...');
      const streamingText = chatContainer
        .querySelectorAll('.turn-streaming')
        .find((card) => card.classList.contains('turn-role-assistant')).textContent;
      assert.ok(streamingText.includes('Salt spray drifted across the pier.'));
      assert.ok(streamingText.includes('Watch the dock,'));
      assert.equal(streamingText.includes('Keep my dagger hidden.'), false);
      assert.equal(chatContainer.querySelectorAll('.beat-thoughts-toggle').length, 0);
      stepGates[3].resolve(
        createSseModelResponse(
          '<thoughts>Lize looks tense.</thoughts>\n<reply>*Yumi nodded slowly.* "I see them."</reply>\n<next>none</next>',
          42,
          22,
        ),
      );

      await turnPromise;
    } finally {
      for (const gate of stepGates) {
        gate.resolve(createSseModelResponse('', 1, 1));
      }
      await turnPromise;
    }
    await waitUntil(() => sendButton.textContent === 'Send');

    const turnCards = chatContainer.querySelectorAll('.turn-card');
    assert.equal(turnCards.length, 2);
    const assistantCard = turnCards[1];
    const beatRows = assistantCard.querySelectorAll('.beat-row');
    assert.equal(beatRows.length, 3);
    assert.deepEqual(
      beatRows.map((row) => row.querySelector('.beat-speaker').textContent),
      ['Narrator', 'Lize', 'Yumi'],
    );
    assert.deepEqual(
      beatRows.map((row) => row.querySelector('.beat-text').textContent),
      [
        'Salt spray drifted across the pier.',
        '"Watch the dock," Lize murmured.',
        'Yumi nodded slowly. "I see them."',
      ],
    );
    assert.deepEqual(
      beatRows.map((row) => row.querySelectorAll('.beat-action').map((span) => span.textContent)),
      [[], ['Lize murmured.'], ['Yumi nodded slowly.']],
    );

    assert.equal(beatRows[0].querySelector('.beat-thoughts-toggle'), null);
    const lizeToggle = beatRows[1].querySelector('.beat-thoughts-toggle');
    const yumiToggle = beatRows[2].querySelector('.beat-thoughts-toggle');
    assert.notEqual(lizeToggle, null);
    assert.notEqual(yumiToggle, null);
    assert.equal(lizeToggle.textContent, UiConstants.ThoughtsText.ButtonLabel);
    assert.equal(lizeToggle.getAttribute('aria-expanded'), 'false');
    assert.equal(yumiToggle.getAttribute('aria-expanded'), 'false');
    assert.ok(lizeToggle.id.startsWith(UiConstants.ThoughtsText.TogglePrefix));
    const lizeBeatId = lizeToggle.id.slice(UiConstants.ThoughtsText.TogglePrefix.length);
    assert.equal(lizeToggle.getAttribute('aria-controls'), `${UiConstants.ThoughtsText.PanelPrefix}${lizeBeatId}`);
    assert.equal(chatContainer.textContent.includes('Keep my dagger hidden.'), false);
    assert.equal(chatContainer.textContent.includes('Lize looks tense.'), false);
    assert.equal(chatContainer.querySelectorAll('.beat-thoughts').length, 0);

    await lizeToggle.dispatchEvent('click');
    const reopenedToggle = chatContainer.querySelector(`#${UiConstants.ThoughtsText.TogglePrefix}${lizeBeatId}`);
    assert.equal(reopenedToggle.getAttribute('aria-expanded'), 'true');
    assert.equal(documentRef.activeElement, reopenedToggle);
    const thoughtsPanel = chatContainer.querySelector(`#${UiConstants.ThoughtsText.PanelPrefix}${lizeBeatId}`);
    assert.notEqual(thoughtsPanel, null);
    assert.equal(thoughtsPanel.className, 'beat-thoughts');
    assert.equal(thoughtsPanel.textContent, 'Keep my dagger hidden.');
    const refreshedRows = chatContainer.querySelectorAll('.turn-card')[1].querySelectorAll('.beat-row');
    assert.equal(refreshedRows[1].querySelector('.beat-text').textContent, '"Watch the dock," Lize murmured.');
    assert.equal(refreshedRows[1].querySelector('.beat-text').textContent.includes('Keep my dagger hidden.'), false);
    assert.equal(refreshedRows[2].querySelector('.beat-thoughts-toggle').getAttribute('aria-expanded'), 'false');
    assert.equal(chatContainer.textContent.includes('Lize looks tense.'), false);

    await reopenedToggle.dispatchEvent('click');
    const collapsedToggle = chatContainer.querySelector(`#${UiConstants.ThoughtsText.TogglePrefix}${lizeBeatId}`);
    assert.equal(collapsedToggle.getAttribute('aria-expanded'), 'false');
    assert.equal(documentRef.activeElement, collapsedToggle);
    assert.equal(chatContainer.querySelector(`#${UiConstants.ThoughtsText.PanelPrefix}${lizeBeatId}`), null);
    assert.equal(chatContainer.textContent.includes('Keep my dagger hidden.'), false);

    const drawerEl = shell.querySelector('#inspector-drawer');
    assert.ok(drawerEl.textContent.includes(UiConstants.SceneStyleLabel.ActiveCombat));
  });

  it('handles Thoughts edge cases, clears expanded thoughts on campaign deactivation, and shows Replying fallback or Regenerating header', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const chatContainer = shell.querySelector('#chat-view');
    const chatView = new ChatView({
      container: chatContainer,
      documentRef,
      onLoadEarlier: async () => {},
      onRegenerate: async () => {},
      onSaveEdit: async () => {},
      onRequestDelete: () => {},
    });
    chatView.setCampaignActive(true);
    chatView.setTurnsPage({
      total: 1,
      nextCursor: null,
      items: [
        {
          id: 'turn-1',
          seq: 1,
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          sceneNumber: 1,
          rawText: 'Line one',
          beats: [
            {
              id: 'beat-narrator',
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: SpeakerType.label(SpeakerType.Narrator),
              text: 'Rain falls.',
              mindPacket: { thoughts: 'Should never render.' },
            },
            {
              id: 'beat-blank',
              speakerType: SpeakerType.Character,
              characterId: 'char-1',
              speakerName: 'Lize',
              text: 'Hello.',
              mindPacket: { thoughts: '   ' },
            },
            {
              id: 'beat-xss',
              speakerType: SpeakerType.Character,
              characterId: 'char-2',
              speakerName: 'Yumi',
              text: 'Look closely.',
              mindPacket: { thoughts: '  <script>alert(1)</script> Secret motive.  ' },
            },
          ],
        },
      ],
    });

    assert.equal(chatContainer.querySelector(`#${UiConstants.ThoughtsText.TogglePrefix}beat-narrator`), null);
    assert.equal(chatContainer.querySelector(`#${UiConstants.ThoughtsText.TogglePrefix}beat-blank`), null);
    const xssToggle = chatContainer.querySelector(`#${UiConstants.ThoughtsText.TogglePrefix}beat-xss`);
    assert.notEqual(xssToggle, null);
    await xssToggle.dispatchEvent('click');

    const xssPanel = chatContainer.querySelector(`#${UiConstants.ThoughtsText.PanelPrefix}beat-xss`);
    assert.equal(xssPanel.textContent, '<script>alert(1)</script> Secret motive.');
    assert.equal(chatContainer.querySelectorAll('script').length, 0);

    chatView.setCampaignActive(false);
    chatView.setCampaignActive(true);
    chatView.setTurnsPage({
      total: 1,
      nextCursor: null,
      items: [
        {
          id: 'turn-1',
          seq: 1,
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          sceneNumber: 1,
          rawText: 'Look closely.',
          beats: [
            {
              id: 'beat-xss',
              speakerType: SpeakerType.Character,
              characterId: 'char-2',
              speakerName: 'Yumi',
              text: 'Look closely.',
              mindPacket: { thoughts: 'Secret motive.' },
            },
          ],
        },
      ],
    });
    assert.equal(
      chatContainer.querySelector(`#${UiConstants.ThoughtsText.TogglePrefix}beat-xss`).getAttribute('aria-expanded'),
      'false',
    );
    assert.equal(chatContainer.querySelector(`#${UiConstants.ThoughtsText.PanelPrefix}beat-xss`), null);

    chatView.startStreaming({ regenerating: true });
    const regenCard = chatContainer
      .querySelectorAll('.turn-streaming')
      .find((card) => card.classList.contains('turn-role-assistant'));
    assert.notEqual(regenCard, undefined);
    assert.equal(
      regenCard.querySelector('.turn-header').textContent,
      UiConstants.PhaseLabel.RegeneratingHeader,
    );
    chatView.clearStreaming();

    const harnessShell = createRootShell();
    const gate = createDeferred();
    const phaseLog = [];
    const api = new WorldsApi({
      csrfToken: 'ui-phase-csrf',
      /**
       * @param {string} url
       * @returns {Promise<Response>}
       * @throws {TypeError}
       */
      fetchImpl: async (url) => {
        const parsed = new URL(url, 'http://worlds.example');
        if (parsed.pathname === '/api/models') {
          return jsonResponse(200, buildCatalog(1));
        }
        if (parsed.pathname === '/api/health') {
          return jsonResponse(200, {
            status: UiConstants.HealthStatus.Ok,
            sync: { status: UiConstants.SyncStatus.LocalOnly, mode: UiConstants.SyncStatus.LocalOnly },
            dailySpend: { totalUsd: 0, unpricedCount: 0 },
          });
        }
        if (parsed.pathname === '/api/settings') {
          return jsonResponse(200, buildBrowserSettings());
        }
        if (parsed.pathname === '/api/campaigns') {
          return jsonResponse(200, buildPage([BrowserCampaign]));
        }
        if (parsed.pathname === '/api/campaigns/camp-1/characters') {
          return jsonResponse(200, buildPage([]));
        }
        if (parsed.pathname === '/api/campaigns/camp-1/turns' && url.includes('limit=')) {
          return jsonResponse(200, buildPage([]));
        }
        if (parsed.pathname === '/api/campaigns/camp-1/findings') {
          return jsonResponse(200, buildPage([]));
        }
        if (parsed.pathname === '/api/campaigns/camp-1/memory') {
          return jsonResponse(200, {
            ...buildPage([]),
            section: UiConstants.MemorySection.Subjects,
            dirty: false,
            lastTurnSeq: 0,
            turnsSinceScribe: 0,
            counts: { subjects: 0, facts: 0, relations: 0, threads: 0, rulings: 0 },
          });
        }
        if (parsed.pathname === '/api/campaigns/camp-1/turns') {
          const encoder = new TextEncoder();
          const stream = new ReadableStream({
            async start(controller) {
              for (const payload of [
                { phase: TurnEngine.Settings.Phase.DirectorDone },
                { phase: TurnEngine.Settings.Phase.Replying, name: '   ' },
              ]) {
                controller.enqueue(encoder.encode(`event: ${UiConstants.SseEvent.Phase}\ndata: ${JSON.stringify(payload)}\n\n`));
                await new Promise((resolve) => setTimeout(resolve, 10));
              }
              await gate.promise;
              controller.enqueue(
                encoder.encode(
                  `event: ${UiConstants.SseEvent.Done}\ndata: ${JSON.stringify({ sceneState: BrowserCampaign.sceneState })}\n\n`,
                ),
              );
              controller.close();
            },
          });
          return new Response(stream, {
            status: 200,
            headers: { [UiConstants.HttpHeader.ContentType]: UiConstants.ContentType.Sse },
          });
        }
        return jsonResponse(404, { error: 'Not found' });
      },
    });
    const app = new WorldsApp({ api, rootElement: harnessShell, documentRef });
    await app.init();

    const banner = harnessShell.querySelector('#composer-bar').querySelector('.phase-banner');
    const textInput = harnessShell.querySelector('#composer-text-input');
    textInput.value = 'Hello.';
    await textInput.dispatchEvent('input');
    const runPromise = findButton(harnessShell.querySelector('#composer-bar'), 'Send').dispatchEvent('click');
    await waitUntil(() => {
      if (banner.textContent.length > 0 && !phaseLog.includes(banner.textContent)) {
        phaseLog.push(banner.textContent);
      }
      return banner.textContent === UiConstants.PhaseLabel.Replying;
    });
    assert.ok(phaseLog.includes(UiConstants.PhaseLabel.DirectorDone));
    assert.equal(banner.textContent, UiConstants.PhaseLabel.Replying);
    gate.resolve(true);
    await runPromise;
  });

  it('shows Narrator model, validates and persists maxRepliesPerCharacter, replyReserve, and sceneStyles, and resets on Cancel', async () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), UiConstants.TempPrefix));
    const localDir = path.join(tempRoot, UiConstants.DefaultLocalDirName);
    fs.mkdirSync(localDir, { recursive: true, mode: 0o700 });
    const config = Object.freeze({
      port: 0,
      rootDir: tempRoot,
      localDir,
      dbPath: path.join(localDir, UiConstants.DefaultDbName),
      secretsPath: path.join(localDir, UiConstants.DefaultSecretsName),
      syncStatePath: path.join(localDir, UiConstants.DefaultSyncStateName),
      conflictsDir: path.join(localDir, UiConstants.DefaultConflictsName),
      envApiKey: null,
      r2: null,
    });

    const store = new SqliteStore(config.dbPath);
    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-task8-settings-key',
      fetchImpl: async () => new Response('{}', { status: 200 }),
      onSpend: (dto) => store.recordSpend(dto),
    });
    const modelIds = ['openrouter/dir', 'openrouter/comp', 'openrouter/main', 'openrouter/rec', 'openrouter/scribe'];
    const server = await WorldsServer.create({
      config,
      store,
      client,
      publicDir: PublicDirPath,
      modelCatalog: createFakeModelCatalog({ modelIds }).catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(tempRoot, { recursive: true, force: true });
    });

    const putRequests = [];
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const liveApi = new WorldsApi({
      baseUrl: started.url,
      csrfToken: started.csrfToken,
      fetchImpl: (url, init) => {
        if (init?.method === UiConstants.HttpMethod.Put && String(url).endsWith('/api/settings')) {
          putRequests.push(JSON.parse(init.body));
        }
        return fetch(url, {
          ...init,
          headers: {
            ...(init?.headers ?? {}),
            Origin: started.url,
          },
        });
      },
    });
    await liveApi.updateSettings({
      models: {
        director: modelIds[0],
        composer: modelIds[1],
        main: modelIds[2],
        recurring: modelIds[3],
        scribe: modelIds[4],
      },
    });
    putRequests.length = 0;

    const app = new WorldsApp({ api: liveApi, rootElement: shell, documentRef });
    await app.init();

    const drawerEl = shell.querySelector('#inspector-drawer');
    await findButton(drawerEl, 'Settings').dispatchEvent('click');
    await waitUntil(() => listMetaTexts(drawerEl).some((text) => text.startsWith('OpenRouter models: 5 · Cached ')));

    const labels = drawerEl.querySelectorAll('label').map((label) => label.textContent);
    assert.ok(labels.includes(UiConstants.SettingsText.NarratorModelLabel));
    assert.equal(labels.includes(UiConstants.SettingsText.OldComposerModelLabel), false);
    assert.ok(labels.includes(UiConstants.SettingsText.MaxRepliesLabel));
    assert.ok(labels.includes(UiConstants.SettingsText.ReplyReserveLabel));
    assert.ok(drawerEl.textContent.includes(UiConstants.SettingsText.SceneStylesHeading));
    for (const styleValue of SceneStyle.EditableValues) {
      assert.ok(labels.includes(SceneStyle.label(styleValue)));
      assert.notEqual(drawerEl.querySelector(`#settings-scene-style-${styleValue}`), null);
    }

    const maxRepliesInput = drawerEl.querySelector('#settings-max-replies');
    assert.equal(maxRepliesInput.value, '1');
    assert.equal(maxRepliesInput.min, '1');
    assert.equal(maxRepliesInput.max, '5');

    for (const badMaxReplies of ['0', '6', '1.5', '-1']) {
      const currentInput = drawerEl.querySelector('#settings-max-replies');
      currentInput.value = badMaxReplies;
      await currentInput.dispatchEvent('input');
      await drawerEl.querySelector('form').dispatchEvent('submit');
      assert.equal(putRequests.length, 0);
      assert.equal(listAlertTexts(drawerEl, 'is-danger').length, 1);
    }

    const resetMaxReplies = drawerEl.querySelector('#settings-max-replies');
    resetMaxReplies.value = '2';
    await resetMaxReplies.dispatchEvent('input');

    for (const badReserve of ['0', '-5', '2.5', '']) {
      const reserveInput = drawerEl.querySelector('#settings-reply-reserve');
      reserveInput.value = badReserve;
      await reserveInput.dispatchEvent('input');
      await drawerEl.querySelector('form').dispatchEvent('submit');
      assert.equal(putRequests.length, 0);
      assert.equal(listAlertTexts(drawerEl, 'is-danger').length, 1);
    }

    const validReserve = drawerEl.querySelector('#settings-reply-reserve');
    validReserve.value = '2500';
    await validReserve.dispatchEvent('input');

    const combatStyleArea = drawerEl.querySelector(`#settings-scene-style-${SceneStyle.Combat}`);
    combatStyleArea.value = 'Custom intense combat pacing.';
    await combatStyleArea.dispatchEvent('input');

    await drawerEl.querySelector('form').dispatchEvent('submit');
    assert.equal(putRequests.length, 1);
    assert.equal(putRequests[0].maxRepliesPerCharacter, 2);
    assert.equal(putRequests[0].replyReserve, 2500);
    assert.equal(putRequests[0].sceneStyles[SceneStyle.Combat], 'Custom intense combat pacing.');
    assert.ok(drawerEl.textContent.includes(UiConstants.SettingsText.SavedSuccess));

    const persisted = await liveApi.getSettings();
    assert.equal(persisted.maxRepliesPerCharacter, 2);
    assert.equal(persisted.replyReserve, 2500);
    assert.equal(persisted.sceneStyles[SceneStyle.Combat], 'Custom intense combat pacing.');

    const dirtyMaxReplies = drawerEl.querySelector('#settings-max-replies');
    dirtyMaxReplies.value = '4';
    await dirtyMaxReplies.dispatchEvent('input');
    const dirtyReserve = drawerEl.querySelector('#settings-reply-reserve');
    dirtyReserve.value = '4096';
    await dirtyReserve.dispatchEvent('input');
    const dirtyCombat = drawerEl.querySelector(`#settings-scene-style-${SceneStyle.Combat}`);
    dirtyCombat.value = 'Unsaved style edit.';
    await dirtyCombat.dispatchEvent('input');

    await drawerEl.querySelector('#settings-cancel').dispatchEvent('click');
    assert.equal(putRequests.length, 1);
    assert.equal(drawerEl.querySelector('#settings-max-replies').value, '2');
    assert.equal(drawerEl.querySelector('#settings-reply-reserve').value, '2500');
    assert.equal(
      drawerEl.querySelector(`#settings-scene-style-${SceneStyle.Combat}`).value,
      'Custom intense combat pacing.',
    );

    const { drawer, drawerEl: isolatedDrawerEl, documentRef: isolatedDoc } = createDrawerHarness();
    const combatField = isolatedDrawerEl.querySelector(`#settings-scene-style-${SceneStyle.Combat}`);
    combatField.focus();
    combatField.selectionStart = 4;
    combatField.selectionEnd = 10;
    drawer.setModelCatalog(buildCatalog(3));
    const restoredCombatField = isolatedDrawerEl.querySelector(`#settings-scene-style-${SceneStyle.Combat}`);
    assert.equal(isolatedDoc.activeElement, restoredCombatField);
    assert.equal(restoredCombatField.selectionStart, 4);
    assert.equal(restoredCombatField.selectionEnd, 10);

    for (const numberFieldId of ['settings-max-replies', 'settings-reply-reserve']) {
      const numberField = isolatedDrawerEl.querySelector(`#${numberFieldId}`);
      numberField.focus();
      drawer.setModelCatalogLoading(true);
      assert.equal(isolatedDoc.activeElement, isolatedDrawerEl.querySelector(`#${numberFieldId}`));
      drawer.setModelCatalog(buildCatalog(3));
      assert.equal(isolatedDoc.activeElement, isolatedDrawerEl.querySelector(`#${numberFieldId}`));
    }
  });

  it('pins and clears Scene style via PATCH with immediate loading state, draft preservation, FocusKeeper, and error recovery', async () => {
    const patchGates = [];
    let currentSceneState = {
      ...BrowserCampaign.sceneState,
      style: SceneStyle.None,
      pinnedStyle: null,
    };
    const harness = createBrowserHarness({
      campaignPatchHandler: async (request) => {
        const entry = { request, deferred: createDeferred() };
        patchGates.push(entry);
        return await entry.deferred.promise;
      },
    });
    const { shell, documentRef } = harness;
    await harness.app.init();

    const drawerEl = shell.querySelector('#inspector-drawer');
    await shell.querySelector('#inspector-toggle-btn').dispatchEvent('click');
    await findButton(drawerEl, 'Scene').dispatchEvent('click');

    assert.equal(drawerEl.querySelector('.scene-style-meta').textContent, UiConstants.SceneStyleLabel.ActiveNone);
    const initialSelect = drawerEl.querySelector('#scene-style-pin');
    assert.equal(initialSelect.value, '');
    assert.deepEqual(
      initialSelect.querySelectorAll('option').map((option) => [option.value, option.textContent]),
      [
        ['', UiConstants.SceneStyleLabel.Automatic],
        ...SceneStyle.EditableValues.map((value) => [value, SceneStyle.label(value)]),
      ],
    );

    const locationInput = drawerEl.querySelector('#scene-location-input');
    locationInput.value = 'Unsaved Harbor Edit';
    await locationInput.dispatchEvent('input');

    const pinSelect = drawerEl.querySelector('#scene-style-pin');
    pinSelect.focus();
    pinSelect.value = SceneStyle.Combat;
    const combatPromise = pinSelect.dispatchEvent('change');

    await waitUntil(() => patchGates.length === 1);
    const busySelect = drawerEl.querySelector('#scene-style-pin');
    assert.equal(busySelect.disabled, true);
    assert.equal(busySelect.classList.contains('is-loading'), true);
    assert.equal(drawerEl.querySelector('.scene-style-status').textContent, UiConstants.SettingsText.SavingStatus);
    assert.deepEqual(patchGates[0].request.body, { sceneState: { pinnedStyle: SceneStyle.Combat } });

    currentSceneState = {
      ...currentSceneState,
      pinnedStyle: SceneStyle.Combat,
    };
    patchGates[0].deferred.resolve({
      status: 200,
      body: { ...BrowserCampaign, sceneState: currentSceneState },
    });
    await combatPromise;

    const restoredSelect = drawerEl.querySelector('#scene-style-pin');
    assert.equal(restoredSelect.disabled, false);
    assert.equal(restoredSelect.value, SceneStyle.Combat);
    assert.equal(drawerEl.querySelector('.scene-style-status'), null);
    assert.equal(drawerEl.querySelector('.scene-style-meta').textContent, UiConstants.SceneStyleLabel.ActiveCombatPinned);
    assert.equal(drawerEl.querySelector('#scene-location-input').value, 'Unsaved Harbor Edit');
    assert.equal(documentRef.activeElement, restoredSelect);

    restoredSelect.value = '';
    const clearPromise = restoredSelect.dispatchEvent('change');
    await waitUntil(() => patchGates.length === 2);
    assert.deepEqual(patchGates[1].request.body, { sceneState: { pinnedStyle: null } });

    currentSceneState = {
      ...currentSceneState,
      pinnedStyle: null,
    };
    patchGates[1].deferred.resolve({
      status: 200,
      body: { ...BrowserCampaign, sceneState: currentSceneState },
    });
    await clearPromise;

    const clearedSelect = drawerEl.querySelector('#scene-style-pin');
    assert.equal(clearedSelect.value, '');
    assert.equal(drawerEl.querySelector('.scene-style-meta').textContent, UiConstants.SceneStyleLabel.ActiveNone);
    assert.equal(documentRef.activeElement, clearedSelect);

    clearedSelect.value = SceneStyle.Travel;
    const failedPromise = clearedSelect.dispatchEvent('change');
    await waitUntil(() => patchGates.length === 3);
    patchGates[2].deferred.resolve({
      status: 500,
      body: { error: 'Failed to update scene style.' },
    });
    await failedPromise;

    const afterErrorSelect = drawerEl.querySelector('#scene-style-pin');
    assert.equal(afterErrorSelect.disabled, false);
    assert.equal(afterErrorSelect.value, '');
    assert.equal(documentRef.activeElement, afterErrorSelect);
    assert.deepEqual(listAlertTexts(drawerEl, 'is-danger'), ['Failed to update scene style.']);

    const outsideField = documentRef.createElement('input');
    outsideField.id = 'outside-scene-pin-field';
    shell.append(outsideField);
    afterErrorSelect.value = SceneStyle.Banter;
    const outsideFocusPromise = afterErrorSelect.dispatchEvent('change');
    await waitUntil(() => patchGates.length === 4);
    outsideField.focus();
    currentSceneState = {
      ...currentSceneState,
      pinnedStyle: SceneStyle.Banter,
    };
    patchGates[3].deferred.resolve({
      status: 200,
      body: { ...BrowserCampaign, sceneState: currentSceneState },
    });
    await outsideFocusPromise;
    assert.equal(documentRef.activeElement, outsideField);
    assert.deepEqual(harness.unexpected, []);
  });

  it('isolates an in-flight pinnedStyle PATCH rejection across campaign switches without clearing busy state or stealing focus', async () => {
    const patchGates = [];
    const harness = createBrowserHarness({
      secondCampaign: true,
      campaignPatchHandler: async (request) => {
        const entry = { request, deferred: createDeferred() };
        patchGates.push(entry);
        return await entry.deferred.promise;
      },
    });
    const { shell, documentRef } = harness;
    await harness.app.init();

    const drawerEl = shell.querySelector('#inspector-drawer');
    await shell.querySelector('#inspector-toggle-btn').dispatchEvent('click');
    await findButton(drawerEl, UiConstants.DrawerTab.Scene).dispatchEvent('click');

    const selectA = drawerEl.querySelector('#scene-style-pin');
    selectA.value = SceneStyle.Combat;
    const patchAPromise = selectA.dispatchEvent('change');
    await waitUntil(() => patchGates.length === 1);
    assert.equal(patchGates[0].request.path, `/api/campaigns/${UiConstants.CampaignId.First}`);

    await harness.app.selectCampaign(UiConstants.CampaignId.Second);
    const selectB = drawerEl.querySelector('#scene-style-pin');
    assert.equal(selectB.disabled, false);
    selectB.value = SceneStyle.Banter;
    const patchBPromise = selectB.dispatchEvent('change');
    await waitUntil(() => patchGates.length === 2);
    assert.equal(patchGates[1].request.path, `/api/campaigns/${UiConstants.CampaignId.Second}`);

    const locationB = drawerEl.querySelector('#scene-location-input');
    locationB.focus();
    assert.equal(documentRef.activeElement, locationB);

    patchGates[0].deferred.resolve({
      status: 500,
      body: { error: UiConstants.PinTestText.CampaignAError },
    });
    await patchAPromise;

    const busySelectB = drawerEl.querySelector('#scene-style-pin');
    assert.equal(busySelectB.disabled, true);
    assert.equal(drawerEl.querySelector('.scene-style-status').textContent, UiConstants.SettingsText.SavingStatus);
    assert.deepEqual(listAlertTexts(drawerEl, 'is-danger'), []);
    assert.equal(documentRef.activeElement, locationB);

    patchGates[1].deferred.resolve({
      status: 200,
      body: {
        ...BrowserCampaign,
        id: UiConstants.CampaignId.Second,
        title: UiConstants.CampaignTitle.Second,
        sceneState: {
          ...BrowserCampaign.sceneState,
          style: SceneStyle.None,
          pinnedStyle: SceneStyle.Banter,
        },
      },
    });
    await patchBPromise;

    const finishedSelectB = drawerEl.querySelector('#scene-style-pin');
    assert.equal(finishedSelectB.disabled, false);
    assert.equal(finishedSelectB.value, SceneStyle.Banter);
    assert.equal(drawerEl.querySelector('.scene-style-status'), null);
    assert.deepEqual(listAlertTexts(drawerEl, 'is-danger'), []);
    assert.equal(drawerEl.querySelector('.scene-style-meta').textContent, UiConstants.SceneStyleLabel.ActiveBanterPinned);
    assert.deepEqual(harness.unexpected, []);
  });

  it('keeps focus on the active tab control when a pinnedStyle PATCH resolves after switching tabs', async () => {
    const patchGates = [];
    const harness = createBrowserHarness({
      campaignPatchHandler: async (request) => {
        const entry = { request, deferred: createDeferred() };
        patchGates.push(entry);
        return await entry.deferred.promise;
      },
    });
    const { shell, documentRef } = harness;
    await harness.app.init();

    const drawerEl = shell.querySelector('#inspector-drawer');
    await shell.querySelector('#inspector-toggle-btn').dispatchEvent('click');
    await findButton(drawerEl, UiConstants.DrawerTab.Scene).dispatchEvent('click');

    const pinSelect = drawerEl.querySelector('#scene-style-pin');
    pinSelect.value = SceneStyle.Combat;
    const pinPromise = pinSelect.dispatchEvent('change');
    await waitUntil(() => patchGates.length === 1);

    const settingsCallsBefore = harness.requests.filter((request) => request.path === '/api/settings').length;
    await findButton(drawerEl, UiConstants.DrawerTab.Settings).dispatchEvent('click');
    await waitUntil(
      () => harness.requests.filter((request) => request.path === '/api/settings').length > settingsCallsBefore,
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    const maxRepliesInput = drawerEl.querySelector('#settings-max-replies');
    maxRepliesInput.focus();
    assert.equal(documentRef.activeElement, maxRepliesInput);

    patchGates[0].deferred.resolve({
      status: 200,
      body: {
        ...BrowserCampaign,
        sceneState: {
          ...BrowserCampaign.sceneState,
          style: SceneStyle.None,
          pinnedStyle: SceneStyle.Combat,
        },
      },
    });
    await pinPromise;

    assert.equal(documentRef.activeElement, drawerEl.querySelector('#settings-max-replies'));

    await findButton(drawerEl, UiConstants.DrawerTab.Scene).dispatchEvent('click');
    const returnedSelect = drawerEl.querySelector('#scene-style-pin');
    assert.equal(returnedSelect.disabled, false);
    assert.equal(returnedSelect.value, SceneStyle.Combat);
    assert.equal(drawerEl.querySelector('.scene-style-status'), null);
    assert.equal(drawerEl.querySelector('.scene-style-meta').textContent, UiConstants.SceneStyleLabel.ActiveCombatPinned);
    assert.deepEqual(harness.unexpected, []);
  });

  it('collapses expanded Thoughts when switching campaigns via WorldsApp and returning', async () => {
    const turnWithThoughts = {
      id: UiConstants.PinTestText.TurnId,
      seq: 1,
      role: TurnRole.Assistant,
      mode: TurnMode.Normal,
      sceneNumber: 1,
      rawText: UiConstants.PinTestText.TurnRawText,
      beats: [
        {
          id: UiConstants.PinTestText.BeatId,
          speakerType: SpeakerType.Character,
          characterId: null,
          speakerName: UiConstants.PinTestText.SpeakerName,
          text: UiConstants.PinTestText.BeatText,
          mindPacket: { thoughts: UiConstants.PinTestText.BeatThoughts },
        },
      ],
    };
    const harness = createBrowserHarness({
      secondCampaign: true,
      turnsByCampaign: {
        [UiConstants.CampaignId.First]: [turnWithThoughts],
      },
    });
    await harness.app.init();

    const chatContainer = harness.shell.querySelector('#chat-view');
    const toggleSelector = `#${UiConstants.ThoughtsText.TogglePrefix}${UiConstants.PinTestText.BeatId}`;
    const panelSelector = `#${UiConstants.ThoughtsText.PanelPrefix}${UiConstants.PinTestText.BeatId}`;

    const initialToggle = chatContainer.querySelector(toggleSelector);
    assert.notEqual(initialToggle, null);
    assert.equal(initialToggle.getAttribute(UiConstants.AriaAttribute.Expanded), UiConstants.AriaAttribute.False);

    await initialToggle.dispatchEvent('click');
    assert.equal(
      chatContainer.querySelector(toggleSelector).getAttribute(UiConstants.AriaAttribute.Expanded),
      UiConstants.AriaAttribute.True,
    );
    assert.equal(chatContainer.querySelector(panelSelector).textContent, UiConstants.PinTestText.BeatThoughts);

    await harness.app.selectCampaign(UiConstants.CampaignId.Second);
    assert.equal(chatContainer.querySelectorAll('.beat-thoughts').length, 0);

    await harness.app.selectCampaign(UiConstants.CampaignId.First);
    const returnedToggle = chatContainer.querySelector(toggleSelector);
    assert.notEqual(returnedToggle, null);
    assert.equal(returnedToggle.getAttribute(UiConstants.AriaAttribute.Expanded), UiConstants.AriaAttribute.False);
    assert.equal(chatContainer.querySelectorAll('.beat-thoughts').length, 0);
    assert.deepEqual(harness.unexpected, []);
  });
});

const PolishConstants = Object.freeze({
  Id: Object.freeze({
    CastSearch: 'cast-search-input',
    SceneSearch: 'scene-cast-search',
    WalkOn: 'scene-walkon-input',
    PresencePrefix: 'scene-presence-',
    Location: 'scene-location-input',
    IncludeArchived: 'cast-include-archived',
    ThoughtsTogglePrefix: 'beat-thoughts-toggle-',
    TabPrefix: 'drawer-tab-',
    InspectorToggle: '#inspector-toggle-btn',
    EditCampaign: '#edit-campaign-btn',
    FindingsBadge: '#findings-badge',
    GlobalBanner: '#global-status-banner',
    Drawer: '#inspector-drawer',
    ScenePill: '#scene-pill',
    CharacterName: 'char-name-input',
    ModalRoot: '#modal-root',
    ChatView: '#chat-view',
  }),
  Selector: Object.freeze({
    DrawerBody: '.drawer-body',
    ItemTitle: '.item-title',
    ItemCard: '.item-card',
    SectionTitle: '.section-title',
    PillButton: '.pill-btn',
    PagerFooter: '.pager-footer',
    BeatText: '.beat-text',
    BeatAction: '.beat-action',
    Alert: '.inline-alert',
    Thoughts: '.beat-thoughts',
    Editor: '.inline-editor',
    TextArea: 'textarea',
    Form: 'form',
    Input: 'input',
    Script: 'script',
  }),
  Tab: Object.freeze({ Scene: 'scene', Cast: 'cast', Memory: 'memory', Findings: 'findings' }),
  TabLabel: Object.freeze({ Scene: 'Scene', Cast: 'Cast', Memory: 'Memory', Findings: 'Findings' }),
  Mode: Object.freeze({ Present: 'present', Remote: 'remote', Absent: 'absent' }),
  Label: Object.freeze({
    Search: 'Search',
    Clear: 'Clear',
    Loading: 'Loading...',
    LoadMore: 'Load more',
    Remove: 'Remove',
    Adding: 'Adding...',
    Archive: 'Archive',
    Edit: 'Edit',
    Delete: 'Delete',
    DeleteCampaign: 'Delete Campaign',
    AddCharacter: 'Add Character',
  }),
  Message: Object.freeze({
    TooLong: 'Search text must be 100 characters or fewer.',
    ControlChar: 'Search text must not contain control characters.',
    NoMatch: 'No active characters match your filter.',
    SearchFailed: 'Cast search failed.',
    ReloadFailed: 'Cast reload failed.',
    LoadMoreFailed: 'Cast page failed.',
    PresenceFailed: 'Presence save failed.',
    WalkOnFailed: 'Walk-on save failed.',
    OldCampaignFailed: 'Old campaign failed.',
    SearchExploded: 'Search exploded.',
    TurnsExploded: 'Turns exploded.',
    NoCampaign: 'Select or create a campaign to manage Scene and Presence.',
    CastLoading: 'Loading cast...',
    CastFailed: 'Cast could not be loaded.',
    NoCharacters: 'No active characters yet',
    CastDown: 'Cast list down.',
    CastExploded: 'Cast exploded.',
    FindingsDown: 'Findings down.',
    MemoryDown: 'Memory down.',
    SearchXFailed: 'Search x failed.',
    OldFindingsFailed: 'Old findings page failed.',
    OldRulingsFailed: 'Old rulings page failed.',
  }),
  Event: Object.freeze({ Input: 'input', Submit: 'submit', Click: 'click', Change: 'change' }),
  Path: Object.freeze({
    FirstCharacters: '/api/campaigns/camp-1/characters',
    FirstCampaignPrefix: '/api/campaigns/camp-1/',
    FirstCampaign: '/api/campaigns/camp-1',
    SecondCampaignPrefix: '/api/campaigns/camp-2/',
    SecondCharacters: '/api/campaigns/camp-2/characters',
    SecondCampaign: '/api/campaigns/camp-2',
    TurnsSuffix: '/turns',
    FindingsSuffix: '/findings',
    MemorySuffix: '/memory',
  }),
  Query: Object.freeze({ Memory: 'query', Limit: 'limit', After: 'after', Text: 'q', Section: 'section', IncludeArchived: 'includeArchived' }),
  Limit: Object.freeze({ Page: '25', Scene: '50' }),
  Cursor: Object.freeze({ First: 'cursor-1', Search: 'cursor-search', Plain: 'cursor-plain', SceneSecond: 'cursor-scene-2' }),
  Text: Object.freeze({
    Ann: 'Ann',
    Draft: 'Unsaved Harbor Edit',
    Innkeeper: 'Innkeeper',
    NewDraft: 'New draft',
    ScriptMarkup: '<script>alert(1)</script>',
    AlphaName: 'Alpha',
    BetaName: 'Beta',
    AlphaLine: 'Alpha line',
    GoneName: 'Gone One',
    NewFinding: 'Brand new finding',
    NameFilter: 'name',
    ZeroBadge: '0',
    Betty: 'Betty',
    BetaLine: 'Beta line',
    TailName: 'Name 25',
    LeadName: 'Name 00',
    LastName: 'Name 29',
    UnsavedLocation: 'Unsaved Harbor Edit',
  }),
  CampaignId: Object.freeze({ First: 'camp-1', Second: 'camp-2' }),
  Heading: Object.freeze({
    CastPresence: 'Cast Presence',
    WalkOns: 'Active Walk-ons',
    Rulings: 'Active Rulings',
    RulingsEmpty: 'Active Rulings (0)',
    SubjectsEmpty: 'Subjects (0)',
    CastOne: 'Cast (1)',
    Cast: 'Cast',
    CastTwo: 'Cast (2)',
    CastEmpty: 'Cast (0)',
  }),
  Flag: Object.freeze({ True: 'true', False: 'false' }),
  Http: Object.freeze({ Get: 'GET', Patch: 'PATCH', Delete: 'DELETE', Post: 'POST' }),
  Section: Object.freeze({ Rulings: 'rulings', Subjects: 'subjects', Facts: 'facts' }),
  CharactersSuffix: '/characters',
  ActiveClass: 'is-active',
  BackdropSelector: '#drawer-backdrop',
  Names: Object.freeze({
    Bob: 'Bob',
    Bea: 'Bea',
    Lize: 'Lize',
    LizeSlug: 'lize',
    Rose: 'rose',
    BoomQuery: 'boom',
    ShortQuery: 'x',
    GoText: 'go',
    CharOne: 'char-1',
    TurnOne: 'turn-1',
    BeatOne: 'beat-1',
    TurnBeta: 'turn-b',
    BeatBeta: 'beat-b',
    CharAlpha: 'char-a',
    CharBeta: 'char-b',
    CharBetty: 'char-t',
    CharAnn: 'char-ann',
    CharBob: 'char-bob',
    FindingNew: 'finding-new',
    CharNew: 'char-n',
    NewbieName: 'Newbie',
    FactSubject: 'Maya',
    FactCategory: 'secret',
    FactTitle: 'Maya · secret',
    FactsPill: 'Facts (1)',
    FactsPillEmpty: 'Facts (0)',
    FactsPillFull: 'Facts (30)',
    YQuery: 'y',
    YaraName: 'Yara',
    YaraTitle: 'Yara (person)',
    FactText: 'Maya hides a key.',
    FactId: 'F1',
    SubjectKind: 'person',
    XavierTitle: 'Xavier (person)',
    XavierName: 'Xavier',
    SubjectOne: 'Subject A',
    SubjectTwo: 'Subject B',
    NarratorName: 'Narrator',
    CharLast: 'char-29',
    CharLead: 'char-00',
  }),
  StaleTotal: 7,
  FreshTotal: 3,
  ScrollTop: 240,
  OverLimitLength: 101,
  LimitLength: 100,
  SceneCastSize: 30,
  FullCastSize: 70,
  PerformanceBudgetMs: 5000,
  MillionAsterisks: 1000000,
  TenThousandAsterisks: 10000,
  FindingsLate: 7,
  MemoryLate: 41,
  RulingsLate: 9,
  Banner: Object.freeze({ Hidden: 'is-hidden', Danger: 'is-danger' }),
  Class: Object.freeze({ Loading: 'is-loading', Danger: 'is-danger' }),
});

/**
 * @param {string} text
 * @returns {{kind: string, text: string}}
 */
function plainSegment(text) {
  return { kind: BeatTextFormatter.Kind.Plain, text };
}

/**
 * @param {string} text
 * @returns {{kind: string, text: string}}
 */
function actionSegment(text) {
  return { kind: BeatTextFormatter.Kind.Action, text };
}

const FormatterCases = Object.freeze([
  { name: 'plain text', input: 'plain text', expected: [plainSegment('plain text')] },
  { name: 'one asterisk', input: '*', expected: [plainSegment('*')] },
  { name: 'two asterisks', input: '**', expected: [plainSegment('**')] },
  { name: 'three asterisks', input: '***', expected: [plainSegment('***')] },
  { name: 'four asterisks', input: '****', expected: [plainSegment('****')] },
  { name: 'a line of five asterisks', input: '*****', expected: [plainSegment('*****')] },
  { name: 'an adjacent pair inside a word', input: 'a**b', expected: [plainSegment('a**b')] },
  { name: 'a paired action', input: 'She *waves* hello', expected: [plainSegment('She '), actionSegment('waves'), plainSegment(' hello')] },
  { name: 'a whitespace-only action', input: '* *', expected: [actionSegment(' ')] },
  { name: 'an odd line that starts and ends with an asterisk', input: '*a*b*', expected: [actionSegment('ab')] },
  { name: 'two pairs with a double asterisk between', input: '*a**b*', expected: [actionSegment('a'), actionSegment('b')] },
  {
    name: 'the Collette nested asterisk line',
    input: '*Yelps loudly. *Cracks a smile.*',
    expected: [actionSegment('Yelps loudly. Cracks a smile.')],
  },
  {
    name: 'an odd line with dialogue quotes kept as general pairs',
    input: '*She waves.* "Wait — 2 * 3?" *smiles.*',
    expected: [actionSegment('She waves.'), plainSegment(' "Wait — 2 '), actionSegment(' 3?" '), plainSegment('smiles.*')],
  },
  { name: 'an odd line with a quote that starts and ends with an asterisk', input: '*a "q" *b*', expected: [actionSegment('a "q" '), plainSegment('b*')] },
  { name: 'an odd line that starts but does not end with an asterisk', input: '*a*b*c', expected: [actionSegment('a'), plainSegment('b*c')] },
  { name: 'an odd line that ends but does not start with an asterisk', input: 'x*a*b*', expected: [plainSegment('x'), actionSegment('a'), plainSegment('b*')] },
  { name: 'a streaming unclosed asterisk', input: '*walking', expected: [plainSegment('*walking')] },
  { name: 'a closed streaming asterisk', input: '*walking*', expected: [actionSegment('walking')] },
  {
    name: 'an unclosed asterisk followed by more lines',
    input: '*walking\nthen *ran*',
    expected: [plainSegment('*walking\nthen '), actionSegment('ran')],
  },
  { name: 'the odd rule applied per line', input: '*a*b*\nx', expected: [actionSegment('ab'), plainSegment('\nx')] },
  { name: 'CRLF line breaks', input: 'a\r\n*b*\r\nc', expected: [plainSegment('a\n'), actionSegment('b'), plainSegment('\nc')] },
  { name: 'a lone carriage return', input: 'a\rb*c*', expected: [plainSegment('a\rb'), actionSegment('c')] },
  { name: 'empty lines around an action', input: '\n*a*\n\n', expected: [plainSegment('\n'), actionSegment('a'), plainSegment('\n\n')] },
  { name: 'a lone line break', input: '\n', expected: [plainSegment('\n')] },
  { name: 'markup inside an action', input: '*<b>x</b>*', expected: [actionSegment('<b>x</b>')] },
]);

describe('BeatTextFormatter tokenize and renderInto', () => {
  for (const formatterCase of FormatterCases) {
    it(`tokenizes ${formatterCase.name}`, () => {
      const segments = BeatTextFormatter.tokenize(formatterCase.input);
      assert.deepEqual(segments, formatterCase.expected);
      assert.equal(Object.isFrozen(segments), true);
      assert.equal(segments.every((segment) => Object.isFrozen(segment)), true);
    });
  }

  it('returns a frozen empty list for the empty string and throws TypeError for every non-string', () => {
    const emptyResult = BeatTextFormatter.tokenize('');
    assert.deepEqual(emptyResult, []);
    assert.equal(Object.isFrozen(emptyResult), true);
    for (const nonString of [null, undefined, 5, true, {}, ['*a*']]) {
      assert.throws(() => BeatTextFormatter.tokenize(nonString), TypeError);
    }
  });

  it('keeps the joined text of plain input unchanged and exposes the action class and kinds', () => {
    const sampleText = 'No marks here, only words.\nSecond line.';
    const segments = BeatTextFormatter.tokenize(sampleText);
    assert.equal(segments.map((segment) => segment.text).join(''), sampleText);
    assert.equal(BeatTextFormatter.ActionClass, 'beat-action');
    assert.deepEqual({ ...BeatTextFormatter.Kind }, { Plain: 'plain', Action: 'action' });
    assert.equal(Object.isFrozen(BeatTextFormatter), true);
  });

  it('scans ten thousand and one million asterisks in linear time and keeps every character', () => {
    for (const count of [PolishConstants.TenThousandAsterisks, PolishConstants.MillionAsterisks, PolishConstants.MillionAsterisks - 1]) {
      const input = '*'.repeat(count);
      const startedAt = performance.now();
      const segments = BeatTextFormatter.tokenize(input);
      assert.ok(performance.now() - startedAt < PolishConstants.PerformanceBudgetMs);
      assert.deepEqual(segments, [plainSegment(input)]);
    }
    const pairedInput = '*a'.repeat(PolishConstants.MillionAsterisks / 2);
    const startedAt = performance.now();
    const pairedSegments = BeatTextFormatter.tokenize(pairedInput);
    assert.ok(performance.now() - startedAt < PolishConstants.PerformanceBudgetMs);
    assert.equal(pairedSegments.filter((segment) => segment.kind === BeatTextFormatter.Kind.Action).length, PolishConstants.MillionAsterisks / 4);
  });

  it('renders plain nodes and action spans, keeps markup as inert text, and leaves no stale nodes on repeated calls', () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement('div');

    BeatTextFormatter.renderInto(container, 'a *b* c', documentRef);
    assert.equal(container.childNodes.length, 3);
    assert.equal(container.children.length, 1);
    assert.equal(container.children[0].className, BeatTextFormatter.ActionClass);
    assert.equal(container.children[0].textContent, 'b');
    assert.equal(container.textContent, 'a b c');

    BeatTextFormatter.renderInto(container, `*${PolishConstants.Text.ScriptMarkup}*`, documentRef);
    assert.equal(container.childNodes.length, 1);
    assert.equal(container.children[0].textContent, PolishConstants.Text.ScriptMarkup);
    assert.equal(container.querySelectorAll('script').length, 0);

    BeatTextFormatter.renderInto(container, 'only plain', documentRef);
    assert.equal(container.childNodes.length, 1);
    assert.equal(container.children.length, 0);
    assert.equal(container.textContent, 'only plain');

    BeatTextFormatter.renderInto(container, '', documentRef);
    assert.equal(container.childNodes.length, 0);
    assert.equal(container.textContent, '');
  });

  it('throws TypeError for a non-string and leaves the container as it was', () => {
    const { documentRef } = createFakeDomEnvironment();
    const container = documentRef.createElement('div');
    BeatTextFormatter.renderInto(container, 'kept *text*', documentRef);
    assert.throws(() => BeatTextFormatter.renderInto(container, null, documentRef), TypeError);
    assert.equal(container.textContent, 'kept text');
  });
});

/**
 * @returns {{chatView: ChatView, container: object, documentRef: object, savedEdits: Array<object>}}
 * @throws {TypeError}
 */
function createPolishChatHarness() {
  const { documentRef, createRootShell } = createFakeDomEnvironment();
  const shell = createRootShell();
  const container = shell.querySelector(PolishConstants.Id.ChatView);
  const savedEdits = [];
  const chatView = new ChatView({
    container,
    documentRef,
    onLoadEarlier: async () => {},
    onRegenerate: async () => {},
    onSaveEdit: async (turnId, payload) => {
      savedEdits.push({ turnId, payload });
    },
    onRequestDelete: () => {},
  });
  chatView.setCampaignActive(true);
  chatView.setCharacters([
    {
      id: PolishConstants.Names.CharOne,
      slug: PolishConstants.Names.LizeSlug,
      name: PolishConstants.Names.Lize,
      avatarToken: PolishConstants.Names.Rose,
      avatarInitials: 'LZ',
      isPlayer: false,
      archived: false,
    },
  ]);
  return { chatView, container, documentRef, savedEdits };
}

describe('ChatView renders *action* text', () => {
  it('styles actions in committed beats, keeps the Thoughts panel raw, and shows the raw text with asterisks in the editor', async () => {
    const { chatView, container, savedEdits } = createPolishChatHarness();
    chatView.setTurnsPage({
      total: 1,
      nextCursor: null,
      items: [
        {
          id: PolishConstants.Names.TurnOne,
          seq: 1,
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          sceneNumber: 1,
          rawText: 'Hi *there* friend.',
          beats: [
            {
              id: PolishConstants.Names.BeatOne,
              speakerType: SpeakerType.Character,
              characterId: PolishConstants.Names.CharOne,
              speakerName: PolishConstants.Names.Lize,
              text: 'Hi *there* friend.',
              mindPacket: { thoughts: 'She *really* wants out.' },
            },
          ],
        },
      ],
    });

    const beatText = container.querySelector(PolishConstants.Selector.BeatText);
    assert.equal(beatText.textContent, 'Hi there friend.');
    assert.deepEqual(beatText.querySelectorAll(PolishConstants.Selector.BeatAction).map((span) => span.textContent), ['there']);

    await container.querySelector(`#${PolishConstants.Id.ThoughtsTogglePrefix}${PolishConstants.Names.BeatOne}`).dispatchEvent(PolishConstants.Event.Click);
    const thoughtsPanel = container.querySelector(PolishConstants.Selector.Thoughts);
    assert.equal(thoughtsPanel.textContent, 'She *really* wants out.');
    assert.equal(thoughtsPanel.querySelectorAll(PolishConstants.Selector.BeatAction).length, 0);

    await findButton(container, PolishConstants.Label.Edit).dispatchEvent(PolishConstants.Event.Click);
    const editorForm = container.querySelector(PolishConstants.Selector.Editor);
    assert.equal(editorForm.querySelector(PolishConstants.Selector.TextArea).value, 'Hi *there* friend.');
    await editorForm.dispatchEvent(PolishConstants.Event.Submit);
    assert.deepEqual(savedEdits, [{ turnId: PolishConstants.Names.TurnOne, payload: { text: 'Hi *there* friend.', beatId: PolishConstants.Names.BeatOne } }]);
  });

  it('keeps an unclosed streaming asterisk plain until it closes, then styles it', () => {
    const { chatView, container } = createPolishChatHarness();
    chatView.startStreaming({ userText: PolishConstants.Names.GoText });

    /**
     * @param {string} text
     * @returns {{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}}
     */
    const delta = (text) => ({
      beatIndex: 0,
      speakerType: SpeakerType.Character,
      slug: PolishConstants.Names.LizeSlug,
      speakerName: PolishConstants.Names.Lize,
      delta: text,
    });

    /**
     * @returns {object}
     */
    const lastBeatText = () => container.querySelectorAll(PolishConstants.Selector.BeatText).at(-1);

    chatView.appendStreamDelta(delta('*walk'));
    chatView.appendStreamDelta(delta('ing'));
    assert.equal(lastBeatText().textContent, '*walking');
    assert.equal(lastBeatText().querySelectorAll(PolishConstants.Selector.BeatAction).length, 0);

    chatView.appendStreamDelta(delta('*'));
    assert.equal(lastBeatText().textContent, 'walking');
    assert.deepEqual(lastBeatText().querySelectorAll(PolishConstants.Selector.BeatAction).map((span) => span.textContent), ['walking']);

    chatView.appendStreamDelta(delta(' on'));
    assert.equal(lastBeatText().textContent, 'walking on');
    assert.equal(lastBeatText().querySelectorAll(PolishConstants.Selector.BeatAction).length, 1);
  });

  it('leaves the pending user preview as plain spans with the asterisks it was typed with', () => {
    const { chatView, container } = createPolishChatHarness();
    chatView.startStreaming({ userText: 'I *wave* hello' });
    assert.equal(container.querySelectorAll(PolishConstants.Selector.BeatAction).length, 0);
    assert.equal(container.querySelector(PolishConstants.Selector.BeatText).textContent, 'I *wave* hello');
  });
});

/**
 * @param {{id?: string, presentIds?: Array<string>, remoteIds?: Array<string>, offscreenNotes?: Record<string, string>, activeWalkOns?: Array<string>}} [options]
 * @returns {object}
 */
function buildPolishCampaign({
  id = PolishConstants.CampaignId.First,
  presentIds = [],
  remoteIds = [],
  offscreenNotes = {},
  activeWalkOns = [],
} = {}) {
  return {
    ...BrowserCampaign,
    id,
    sceneState: { ...BrowserCampaign.sceneState, presentIds, remoteIds, offscreenNotes, activeWalkOns },
  };
}

/**
 * @param {string} id
 * @param {string} name
 * @param {{slug?: string, aliases?: unknown, archived?: boolean}} [options]
 * @returns {object}
 */
function buildPolishCharacter(id, name, { slug = id, aliases = [], archived = false } = {}) {
  return { ...buildCharacter({ id, name, slug }), aliases, archived };
}

/**
 * @param {Array<object>} items
 * @param {{total?: number, nextCursor?: string | null}} [options]
 * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
 */
function buildCastPage(items, { total = items.length, nextCursor = null } = {}) {
  return { items, total, nextCursor };
}

/**
 * @param {number} count
 * @returns {Array<object>}
 */
function buildNumberedCast(count) {
  return [...Array(count).keys()].map((index) => {
    const serial = String(index).padStart(2, '0');
    return buildPolishCharacter(`char-${serial}`, `Name ${serial}`);
  });
}

/**
 * @param {{handlers?: Record<string, Function>, campaign?: object}} [options]
 * @returns {{drawer: InspectorDrawer, drawerEl: object, documentRef: object, shell: object, calls: Record<string, Array<Array<unknown>>>}}
 * @throws {TypeError}
 */
function createPolishDrawerHarness({ handlers = {}, campaign = buildPolishCampaign() } = {}) {
  const { documentRef, createRootShell } = createFakeDomEnvironment();
  const shell = createRootShell();
  const drawerEl = shell.querySelector(PolishConstants.Id.Drawer);
  const calls = { search: [], reload: [], loadMore: [], presence: [], addWalkOn: [], removeWalkOn: [] };

  /**
   * @param {string} name
   * @param {Function | undefined} handler
   * @returns {Function}
   */
  const track = (name, handler) => async (...args) => {
    calls[name].push(args);
    if (handler !== undefined) {
      return await handler(...args);
    }
    return undefined;
  };

  const drawer = new InspectorDrawer({
    drawerElement: drawerEl,
    backdropElement: shell.querySelector(PolishConstants.BackdropSelector),
    documentRef,
    callbacks: {
      onOpenChange: () => {},
      onTabChange: async () => {},
      onSaveSettings: async () => {},
      onSearchCast: track('search', handlers.search),
      onReloadCast: track('reload', handlers.reload),
      onLoadMoreCast: track('loadMore', handlers.loadMore),
      onSetPresence: track('presence', handlers.presence),
      onAddWalkOn: track('addWalkOn', handlers.addWalkOn),
      onRemoveWalkOn: track('removeWalkOn', handlers.removeWalkOn),
      onToggleArchiveCharacter: async () => {},
    },
  });
  drawer.setCampaign(campaign);
  return { drawer, drawerEl, documentRef, shell, calls };
}

/**
 * @param {object} drawerEl
 * @param {string} inputId
 * @param {string} text
 * @returns {Promise<void>}
 * @throws {TypeError}
 */
async function typeInto(drawerEl, inputId, text) {
  const input = drawerEl.querySelector(`#${inputId}`);
  input.value = text;
  await input.dispatchEvent(PolishConstants.Event.Input);
}

/**
 * @param {object} drawerEl
 * @param {string} inputId
 * @returns {object}
 * @throws {TypeError}
 */
function formOf(drawerEl, inputId) {
  return drawerEl.querySelector(`#${inputId}`).parentNode;
}

/**
 * @param {object} drawerEl
 * @param {string} label
 * @returns {Array<object>}
 */
function buttonsLabelled(drawerEl, label) {
  return drawerEl.querySelectorAll('button').filter((button) => button.textContent === label);
}

/**
 * @param {object} drawerEl
 * @returns {Array<string>}
 * @throws {TypeError}
 */
function listCardNames(drawerEl) {
  return drawerEl
    .querySelectorAll(PolishConstants.Selector.ItemCard)
    .map((card) => card.querySelector(PolishConstants.Selector.ItemTitle).textContent);
}

/**
 * @param {object} drawerEl
 * @returns {string}
 * @throws {TypeError}
 */
function readSectionTitle(drawerEl) {
  return drawerEl.querySelector(PolishConstants.Selector.SectionTitle).textContent;
}

/**
 * @param {object} drawerEl
 * @param {string} title
 * @returns {string}
 */
function findSectionTitle(drawerEl, title) {
  return drawerEl
    .querySelectorAll(PolishConstants.Selector.SectionTitle)
    .map((element) => element.textContent)
    .find((text) => text.startsWith(title));
}

describe('Cast tab search', () => {
  it('sends the trimmed query, shows the loading state and keeps focus at once, and commits the query only when the page lands', async () => {
    const gate = createDeferred();
    const { drawer, drawerEl, documentRef, calls } = createPolishDrawerHarness({ handlers: { search: () => gate.promise } });
    drawer.setTab(PolishConstants.Tab.Cast);
    drawer.setCastPage(buildCastPage([buildPolishCharacter(PolishConstants.Names.CharOne, PolishConstants.Text.Ann)], { total: 40, nextCursor: PolishConstants.Cursor.First }));
    drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`).focus();
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, `  ${PolishConstants.Text.Ann}  `);

    const pending = formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
    assert.deepEqual(calls.search, [[PolishConstants.Text.Ann]]);
    const busyButton = buttonsLabelled(drawerEl, PolishConstants.Label.Loading)[0];
    assert.equal(busyButton.disabled, true);
    assert.equal(busyButton.classList.contains(PolishConstants.Class.Loading), true);
    assert.equal(documentRef.activeElement.id, PolishConstants.Id.CastSearch);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Clear).length, 0);

    gate.resolve();
    drawer.setCastPage(buildCastPage([buildPolishCharacter(PolishConstants.Names.CharOne, PolishConstants.Text.Ann)]), { query: PolishConstants.Text.Ann });
    await pending;
    assert.equal(readSectionTitle(drawerEl), PolishConstants.Heading.CastOne);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Clear).length, 1);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Search).length, 1);
    assert.equal(documentRef.activeElement.id, PolishConstants.Id.CastSearch);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`).value, `  ${PolishConstants.Text.Ann}  `);
  });

  it('rejects 101 characters of whitespace and control characters inline without a request, and accepts exactly 100 and whitespace only', async () => {
    const { drawer, drawerEl, calls } = createPolishDrawerHarness();
    drawer.setTab(PolishConstants.Tab.Cast);
    drawer.setCastPage(buildCastPage([]));

    await typeInto(drawerEl, PolishConstants.Id.CastSearch, ' '.repeat(PolishConstants.OverLimitLength));
    await formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.TooLong]);

    for (const controlText of ['\u0007', 'a\tb', 'a\u0000b']) {
      await typeInto(drawerEl, PolishConstants.Id.CastSearch, controlText);
      await formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
      assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.ControlChar]);
    }
    assert.deepEqual(calls.search, []);

    const limitText = PolishConstants.Names.ShortQuery.repeat(PolishConstants.LimitLength);
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, limitText);
    await formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
    drawer.setCastPage(buildCastPage([]), { query: limitText });
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, '   ');
    await formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
    assert.deepEqual(calls.search, [[limitText], ['']]);
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), []);
  });

  it('ignores Enter, Clear and the archived checkbox while a search is loading', async () => {
    const gate = createDeferred();
    const { drawer, drawerEl, calls } = createPolishDrawerHarness({ handlers: { search: () => gate.promise } });
    drawer.setTab(PolishConstants.Tab.Cast);
    drawer.setCastPage(buildCastPage([buildPolishCharacter(PolishConstants.Names.CharOne, PolishConstants.Text.Ann)]), { query: PolishConstants.Text.Ann });
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Names.Bob);
    const pending = formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);

    await formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
    const clearButton = buttonsLabelled(drawerEl, PolishConstants.Label.Clear)[0];
    assert.equal(clearButton.disabled, true);
    await clearButton.dispatchEvent(PolishConstants.Event.Click);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`).disabled, true);
    await drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`).dispatchEvent(PolishConstants.Event.Change);
    assert.deepEqual(calls.search, [[PolishConstants.Names.Bob]]);
    assert.deepEqual(calls.reload, []);

    gate.resolve();
    drawer.setCastPage(buildCastPage([]), { query: PolishConstants.Names.Bob });
    await pending;
  });

  it('keeps the committed query and cursor when a search fails, then Load more uses them', async () => {
    const { drawer, drawerEl, calls } = createPolishDrawerHarness({
      handlers: {
        search: async () => {
          throw new Error(PolishConstants.Message.SearchFailed);
        },
      },
    });
    drawer.setTab(PolishConstants.Tab.Cast);
    drawer.setCastPage(
      buildCastPage([buildPolishCharacter(PolishConstants.Names.CharOne, PolishConstants.Text.Ann)], { total: 3, nextCursor: PolishConstants.Cursor.First }),
      { query: PolishConstants.Text.Ann },
    );
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Names.Bob);
    await formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);

    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.SearchFailed]);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Search)[0].disabled, false);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Clear).length, 1);
    assert.equal(drawerEl.querySelector(PolishConstants.Selector.PagerFooter).textContent.startsWith('Showing 1 of 3'), true);

    await buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    assert.deepEqual(calls.loadMore, [[PolishConstants.Cursor.First, false, PolishConstants.Text.Ann]]);
  });

  it('appends the next page with the committed query, and shows a failed Load more as an error with the button enabled again', async () => {
    let failNext = false;
    const { drawer, drawerEl, calls } = createPolishDrawerHarness({
      handlers: {
        loadMore: async (cursor, includeArchived, query) => {
          if (failNext) {
            throw new Error(PolishConstants.Message.LoadMoreFailed);
          }
          drawer.setCastPage(buildCastPage([buildPolishCharacter('char-2', PolishConstants.Names.Bea)], { total: 2 }), { append: true, includeArchived, query });
        },
      },
    });
    drawer.setTab(PolishConstants.Tab.Cast);
    drawer.setCastPage(
      buildCastPage([buildPolishCharacter(PolishConstants.Names.CharOne, PolishConstants.Text.Ann)], { total: 2, nextCursor: PolishConstants.Cursor.First }),
      { query: PolishConstants.Text.Ann },
    );
    failNext = true;
    await buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.LoadMoreFailed]);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].disabled, false);

    failNext = false;
    await buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    assert.deepEqual(calls.loadMore, [
      [PolishConstants.Cursor.First, false, PolishConstants.Text.Ann],
      [PolishConstants.Cursor.First, false, PolishConstants.Text.Ann],
    ]);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.Ann, PolishConstants.Names.Bea]);
    assert.equal(drawerEl.querySelector(PolishConstants.Selector.PagerFooter).textContent, 'Showing 2 of 2');
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), []);
  });

  it('clears the committed query with an empty search and empties the draft', async () => {
    const { drawer, drawerEl, calls } = createPolishDrawerHarness({
      handlers: {
        search: async () => {
          drawer.setCastPage(buildCastPage([]), { query: '' });
        },
      },
    });
    drawer.setTab(PolishConstants.Tab.Cast);
    drawer.setCastPage(buildCastPage([]), { query: PolishConstants.Text.Ann });
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Text.Ann);
    await buttonsLabelled(drawerEl, PolishConstants.Label.Clear)[0].dispatchEvent(PolishConstants.Event.Click);

    assert.deepEqual(calls.search, [['']]);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`).value, '');
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Clear).length, 0);
  });

  it('reloads with the committed query for the archived checkbox, shows it checked while loading, and restores it when the reload fails', async () => {
    const gate = createDeferred();
    let failReload = false;
    const { drawer, drawerEl, calls } = createPolishDrawerHarness({
      handlers: {
        reload: async () => {
          await gate.promise;
          if (failReload) {
            throw new Error(PolishConstants.Message.ReloadFailed);
          }
        },
      },
    });
    drawer.setTab(PolishConstants.Tab.Cast);
    drawer.setCastPage(
      buildCastPage([buildPolishCharacter(PolishConstants.Names.CharOne, PolishConstants.Text.Ann)], { total: 5, nextCursor: PolishConstants.Cursor.First }),
      { query: PolishConstants.Text.Ann },
    );
    failReload = true;
    const checkbox = drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`);
    checkbox.checked = true;
    const pending = checkbox.dispatchEvent(PolishConstants.Event.Change);
    assert.deepEqual(calls.reload, [[true, PolishConstants.Text.Ann]]);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`).checked, true);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`).disabled, true);

    gate.resolve();
    await pending;
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`).checked, false);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`).disabled, false);
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.ReloadFailed]);
    await buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    assert.deepEqual(calls.loadMore, [[PolishConstants.Cursor.First, false, PolishConstants.Text.Ann]]);
  });

  it('drops a search that fails after the campaign changed, without an error, a stuck loading state or a stale query', async () => {
    let rejectSearch = () => {};
    const { drawer, drawerEl } = createPolishDrawerHarness({
      handlers: {
        search: () => new Promise((resolve, reject) => {
          rejectSearch = reject;
        }),
      },
    });
    drawer.setTab(PolishConstants.Tab.Cast);
    drawer.setCastPage(buildCastPage([]), { query: PolishConstants.Text.Ann });
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Names.Bob);
    const pending = formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);

    drawer.setCampaign(buildPolishCampaign({ id: PolishConstants.CampaignId.Second }));
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`), null);
    drawer.setCastPage(buildCastPage([]));
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Search)[0].disabled, false);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`).value, '');
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Clear).length, 0);

    rejectSearch(new Error(PolishConstants.Message.OldCampaignFailed));
    await pending;
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), []);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Search)[0].disabled, false);
  });
});

describe('Scene tab cast presence', () => {
  it('shows every active character beyond one page, never an archived one, and no pager', () => {
    const { drawer, drawerEl } = createPolishDrawerHarness();
    drawer.setSceneCast([...buildNumberedCast(PolishConstants.SceneCastSize), buildPolishCharacter('char-gone', 'Archived One', { archived: true })]);

    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.ItemCard).length, PolishConstants.SceneCastSize);
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), `Cast Presence (${PolishConstants.SceneCastSize})`);
    assert.equal(drawerEl.textContent.includes('Archived One'), false);
    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.PagerFooter).length, 0);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore).length, 0);
  });

  it('filters by name, slug and alias without case, treats regex characters as plain text, and survives a missing or non-list alias field', async () => {
    const { drawer, drawerEl, documentRef } = createPolishDrawerHarness();
    const ann = buildPolishCharacter(PolishConstants.Names.CharAnn, 'Ann Lee', { slug: 'ann', aliases: ['Annie'] });
    const bob = { ...buildPolishCharacter(PolishConstants.Names.CharBob, PolishConstants.Names.Bob, { slug: 'bobby' }) };
    delete bob.aliases;
    const cy = buildPolishCharacter('char-cy', 'Cy', { slug: 'cy-x', aliases: 'not a list' });
    const dot = buildPolishCharacter('char-dot', 'Dot.Star', { slug: 'dot' });
    drawer.setSceneCast([ann, bob, cy, dot]);

    /**
     * @param {string} text
     * @returns {Promise<void>}
     */
    const filterTo = async (text) => {
      await typeInto(drawerEl, PolishConstants.Id.SceneSearch, text);
    };

    await filterTo('ANNIE');
    assert.deepEqual(listCardNames(drawerEl), ['Ann Lee']);
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), 'Cast Presence (1/4)');
    await filterTo('BoBBy');
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Names.Bob]);
    await filterTo('CY-X');
    assert.deepEqual(listCardNames(drawerEl), ['Cy']);
    await filterTo('not a list');
    assert.deepEqual(listCardNames(drawerEl), []);
    await filterTo('dot.');
    assert.deepEqual(listCardNames(drawerEl), ['Dot.Star']);
    for (const regexText of ['.*', '[', '(', 'a|b', '\\']) {
      await filterTo(regexText);
      assert.deepEqual(listCardNames(drawerEl), [], `filter ${regexText}`);
    }
    assert.deepEqual(
      drawerEl.querySelectorAll(PolishConstants.Selector.Alert).map((alertBox) => alertBox.textContent),
      [PolishConstants.Message.NoMatch],
    );
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), 'Cast Presence (0/4)');

    await filterTo('   ');
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), 'Cast Presence (4)');
    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.ItemCard).length, 4);

    const filterInput = drawerEl.querySelector(`#${PolishConstants.Id.SceneSearch}`);
    filterInput.focus();
    filterInput.value = 'anni';
    filterInput.setSelectionRange(1, 3);
    await filterInput.dispatchEvent(PolishConstants.Event.Input);
    assert.equal(documentRef.activeElement.id, PolishConstants.Id.SceneSearch);
    assert.equal(documentRef.activeElement.selectionStart, 1);
    assert.equal(documentRef.activeElement.selectionEnd, 3);
    await buttonsLabelled(drawerEl, PolishConstants.Label.Clear)[0].dispatchEvent(PolishConstants.Event.Click);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.SceneSearch}`).value, '');
    assert.equal(documentRef.activeElement.id, PolishConstants.Id.SceneSearch);
    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.ItemCard).length, 4);
  });

  it('sorts Present, then Remote, then Absent, by name without case, then by id', () => {
    const { drawer, drawerEl } = createPolishDrawerHarness({
      campaign: buildPolishCampaign({ presentIds: ['char-zed'], remoteIds: ['char-yan'] }),
    });
    drawer.setSceneCast([
      buildPolishCharacter(PolishConstants.Names.CharBob, 'bob'),
      buildPolishCharacter('same-b', 'Same'),
      buildPolishCharacter('char-yan', 'Yan'),
      buildPolishCharacter('same-a', 'Same'),
      buildPolishCharacter('char-alice', 'Alice'),
      buildPolishCharacter('char-zed', 'Zed'),
    ]);

    assert.deepEqual(listCardNames(drawerEl), ['Zed', 'Yan', 'Alice', 'bob', 'Same', 'Same']);
    const lastTwoPillIds = drawerEl
      .querySelectorAll(PolishConstants.Selector.ItemCard)
      .slice(4)
      .map((card) => card.querySelector(PolishConstants.Selector.PillButton).id);
    assert.deepEqual(lastTwoPillIds, [
      `${PolishConstants.Id.PresencePrefix}same-a-${PolishConstants.Mode.Present}`,
      `${PolishConstants.Id.PresencePrefix}same-b-${PolishConstants.Mode.Present}`,
    ]);
  });

  it('keeps the off-screen notes of filtered-out characters out of Other off-screen notes', async () => {
    const { drawer, drawerEl } = createPolishDrawerHarness({
      campaign: buildPolishCampaign({ offscreenNotes: { [PolishConstants.Names.CharAnn]: 'by the door', bobby: 'in the cellar', ghost: 'unknown' } }),
    });
    drawer.setSceneCast([
      buildPolishCharacter(PolishConstants.Names.CharAnn, 'Ann'),
      buildPolishCharacter(PolishConstants.Names.CharBob, PolishConstants.Names.Bob, { slug: 'bobby' }),
      buildPolishCharacter('char-cy', 'Cy'),
    ]);
    assert.ok(drawerEl.textContent.includes('Off-screen: by the door'));
    assert.ok(drawerEl.textContent.includes('Off-screen: in the cellar'));
    assert.ok(drawerEl.textContent.includes('Other off-screen notes: ghost: unknown'));

    await typeInto(drawerEl, PolishConstants.Id.SceneSearch, 'cy');
    assert.equal(drawerEl.textContent.includes('by the door'), false);
    assert.equal(drawerEl.textContent.includes('in the cellar'), false);
    assert.ok(drawerEl.textContent.includes('Other off-screen notes: ghost: unknown'));
  });
});

/**
 * @param {object} drawerEl
 * @returns {object}
 */
function readDrawerBody(drawerEl) {
  return drawerEl.querySelector(PolishConstants.Selector.DrawerBody);
}

describe('Scene tab presence and walk-on saves', () => {
  const pillId = `${PolishConstants.Id.PresencePrefix}${PolishConstants.Names.CharAnn}-${PolishConstants.Mode.Present}`;
  const otherPillId = `${PolishConstants.Id.PresencePrefix}${PolishConstants.Names.CharAnn}-${PolishConstants.Mode.Remote}`;

  /**
   * @param {Record<string, Function>} handlers
   * @returns {{drawer: InspectorDrawer, drawerEl: object, documentRef: object, calls: Record<string, Array<Array<unknown>>>}}
   * @throws {TypeError}
   */
  function createSceneHarness(handlers) {
    const harness = createPolishDrawerHarness({ handlers });
    harness.drawer.setSceneCast([buildPolishCharacter(PolishConstants.Names.CharAnn, 'Ann'), buildPolishCharacter(PolishConstants.Names.CharBob, PolishConstants.Names.Bob)]);
    return harness;
  }

  it('keeps scroll, focus on the pill and the unsaved Location draft across a presence save, and shows the loading state at once', async () => {
    const gate = createDeferred();
    const holder = {};
    const { drawer, drawerEl, documentRef, calls } = createSceneHarness({
      presence: async () => {
        await gate.promise;
        holder.drawer.setCampaign(buildPolishCampaign({ presentIds: [PolishConstants.Names.CharAnn] }), { resetDraft: false });
      },
    });
    holder.drawer = drawer;
    await typeInto(drawerEl, PolishConstants.Id.Location, PolishConstants.Text.Draft);
    readDrawerBody(drawerEl).scrollTop = PolishConstants.ScrollTop;
    const pill = drawerEl.querySelector(`#${pillId}`);
    pill.focus();

    const pending = pill.dispatchEvent(PolishConstants.Event.Click);
    assert.deepEqual(calls.presence, [[PolishConstants.Names.CharAnn, PolishConstants.Mode.Present]]);
    assert.equal(drawerEl.querySelector(`#${pillId}`).disabled, true);
    assert.equal(drawerEl.querySelector(`#${pillId}`).classList.contains(PolishConstants.Class.Loading), true);
    assert.equal(readDrawerBody(drawerEl).scrollTop, PolishConstants.ScrollTop);
    await drawerEl.querySelector(`#${otherPillId}`).dispatchEvent(PolishConstants.Event.Click);
    assert.equal(calls.presence.length, 1);

    gate.resolve();
    await pending;
    assert.equal(drawerEl.querySelector(`#${pillId}`).disabled, false);
    assert.equal(drawerEl.querySelector(`#${pillId}`).classList.contains(PolishConstants.ActiveClass), true);
    assert.equal(documentRef.activeElement.id, pillId);
    assert.equal(readDrawerBody(drawerEl).scrollTop, PolishConstants.ScrollTop);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.Location}`).value, PolishConstants.Text.Draft);
  });

  it('shows a failed presence save where the click was, with scroll and focus kept and the busy state cleared', async () => {
    const { drawerEl, documentRef } = createSceneHarness({
      presence: async () => {
        throw new Error(PolishConstants.Message.PresenceFailed);
      },
    });
    readDrawerBody(drawerEl).scrollTop = PolishConstants.ScrollTop;
    const pill = drawerEl.querySelector(`#${pillId}`);
    pill.focus();
    await pill.dispatchEvent(PolishConstants.Event.Click);

    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.PresenceFailed]);
    assert.equal(drawerEl.querySelector(`#${pillId}`).disabled, false);
    assert.equal(documentRef.activeElement.id, pillId);
    assert.equal(readDrawerBody(drawerEl).scrollTop, PolishConstants.ScrollTop);
  });

  it('drops a presence failure that lands after a campaign switch, without an error, a re-render or a stolen focus, and frees the new campaign', async () => {
    let rejectPresence = () => {};
    const { drawer, drawerEl, documentRef, calls } = createSceneHarness({
      presence: () => new Promise((resolve, reject) => {
        rejectPresence = reject;
      }),
    });
    const pending = drawerEl.querySelector(`#${pillId}`).dispatchEvent(PolishConstants.Event.Click);

    drawer.setCampaign(buildPolishCampaign({ id: PolishConstants.CampaignId.Second }));
    drawer.setSceneCast([buildPolishCharacter('char-new', 'Newcomer')]);
    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.PillButton).every((button) => !button.disabled), true);
    const locationInput = drawerEl.querySelector(`#${PolishConstants.Id.Location}`);
    locationInput.focus();

    rejectPresence(new Error(PolishConstants.Message.OldCampaignFailed));
    await pending;
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), []);
    assert.equal(documentRef.activeElement, locationInput);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.Location}`), locationInput);

    const newPill = drawerEl.querySelector(`#${PolishConstants.Id.PresencePrefix}char-new-${PolishConstants.Mode.Present}`);
    void newPill.dispatchEvent(PolishConstants.Event.Click);
    assert.equal(calls.presence.length, 2);
  });

  it('does not re-render or move focus when a presence save lands after a tab switch', async () => {
    const gate = createDeferred();
    const { drawer, drawerEl, documentRef } = createSceneHarness({ presence: () => gate.promise });
    const pending = drawerEl.querySelector(`#${pillId}`).dispatchEvent(PolishConstants.Event.Click);

    drawer.setTab(PolishConstants.Tab.Cast);
    const castInput = drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`);
    castInput.focus();
    gate.resolve();
    await pending;
    assert.equal(documentRef.activeElement, castInput);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`), castInput);
    assert.equal(drawerEl.textContent.includes(PolishConstants.Heading.CastPresence), false);

    drawer.setTab(PolishConstants.Tab.Scene);
    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.PillButton).every((button) => !button.disabled), true);
  });

  it('keeps scroll, focus on the walk-on input and the Location draft across an add, clears the draft on success and keeps it on failure', async () => {
    const gate = createDeferred();
    let failAdd = false;
    const holder = {};
    const { drawer, drawerEl, documentRef } = createSceneHarness({
      addWalkOn: async (name) => {
        await gate.promise;
        if (failAdd) {
          throw new Error(PolishConstants.Message.WalkOnFailed);
        }
        holder.drawer.setCampaign(buildPolishCampaign({ activeWalkOns: [name] }), { resetDraft: false });
      },
    });
    holder.drawer = drawer;
    await typeInto(drawerEl, PolishConstants.Id.Location, PolishConstants.Text.Draft);
    readDrawerBody(drawerEl).scrollTop = PolishConstants.ScrollTop;
    drawerEl.querySelector(`#${PolishConstants.Id.WalkOn}`).focus();
    await typeInto(drawerEl, PolishConstants.Id.WalkOn, PolishConstants.Text.Innkeeper);

    failAdd = true;
    const failing = formOf(drawerEl, PolishConstants.Id.WalkOn).dispatchEvent(PolishConstants.Event.Submit);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.WalkOn}`).disabled, true);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Adding).length, 1);
    gate.resolve();
    await failing;
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.WalkOnFailed]);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.WalkOn}`).value, PolishConstants.Text.Innkeeper);
    assert.equal(documentRef.activeElement.id, PolishConstants.Id.WalkOn);
    assert.equal(readDrawerBody(drawerEl).scrollTop, PolishConstants.ScrollTop);

    failAdd = false;
    await formOf(drawerEl, PolishConstants.Id.WalkOn).dispatchEvent(PolishConstants.Event.Submit);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.WalkOn}`).value, '');
    assert.equal(documentRef.activeElement.id, PolishConstants.Id.WalkOn);
    assert.equal(readDrawerBody(drawerEl).scrollTop, PolishConstants.ScrollTop);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.Location}`).value, PolishConstants.Text.Draft);
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.WalkOns), 'Active Walk-ons (1)');
  });

  it('returns focus to the walk-on input after Remove and keeps the scroll position', async () => {
    const holder = {};
    const { drawer, drawerEl, documentRef, calls } = createPolishDrawerHarness({
      campaign: buildPolishCampaign({ activeWalkOns: [PolishConstants.Text.Innkeeper] }),
      handlers: {
        removeWalkOn: async () => {
          holder.drawer.setCampaign(buildPolishCampaign({ activeWalkOns: [] }), { resetDraft: false });
        },
      },
    });
    holder.drawer = drawer;
    drawer.setSceneCast([buildPolishCharacter(PolishConstants.Names.CharAnn, 'Ann')]);
    readDrawerBody(drawerEl).scrollTop = PolishConstants.ScrollTop;
    const removeButton = buttonsLabelled(drawerEl, PolishConstants.Label.Remove)[0];
    removeButton.focus();
    await removeButton.dispatchEvent(PolishConstants.Event.Click);

    assert.deepEqual(calls.removeWalkOn, [[PolishConstants.Text.Innkeeper]]);
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.WalkOns), 'Active Walk-ons (0)');
    assert.equal(documentRef.activeElement.id, PolishConstants.Id.WalkOn);
    assert.equal(readDrawerBody(drawerEl).scrollTop, PolishConstants.ScrollTop);
  });

  it('keeps a draft typed in the new campaign and frees the walk-on input when an add from the old campaign lands late', async () => {
    const gate = createDeferred();
    const { drawer, drawerEl } = createSceneHarness({ addWalkOn: () => gate.promise });
    await typeInto(drawerEl, PolishConstants.Id.WalkOn, PolishConstants.Text.Innkeeper);
    const pending = formOf(drawerEl, PolishConstants.Id.WalkOn).dispatchEvent(PolishConstants.Event.Submit);

    drawer.setCampaign(buildPolishCampaign({ id: PolishConstants.CampaignId.Second }));
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.WalkOn}`).disabled, false);
    await typeInto(drawerEl, PolishConstants.Id.WalkOn, PolishConstants.Text.NewDraft);

    gate.resolve();
    await pending;
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.WalkOn}`).value, PolishConstants.Text.NewDraft);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.WalkOn}`).disabled, false);
  });
});

/**
 * @param {object} body
 * @returns {{status: number, body: object}}
 */
function jsonAnswer(body) {
  return { status: 200, body };
}

/**
 * @param {{shell: object}} harness
 * @param {string} tabId
 * @returns {Promise<void>}
 * @throws {TypeError}
 */
async function openDrawerTab(harness, tabId) {
  const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
  await drawerEl.querySelector(`#${PolishConstants.Id.TabPrefix}${tabId}`).dispatchEvent(PolishConstants.Event.Click);
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * @param {{shell: object}} harness
 * @returns {string}
 * @throws {TypeError}
 */
function readBannerText(harness) {
  return harness.shell.querySelector(PolishConstants.Id.GlobalBanner).textContent;
}

const LateTurn = Object.freeze({
  id: 'turn-a',
  seq: 1,
  role: TurnRole.Assistant,
  mode: TurnMode.Normal,
  sceneNumber: 1,
  rawText: PolishConstants.Text.AlphaLine,
  beats: Object.freeze([
    Object.freeze({ id: 'beat-a', speakerType: SpeakerType.Narrator, characterId: null, speakerName: PolishConstants.Names.NarratorName, text: PolishConstants.Text.AlphaLine }),
  ]),
});

/**
 * @param {{path: string, search: URLSearchParams}} record
 * @returns {{status: number, body: object} | null}
 */
function buildLateCampaignAnswer(record) {
  if (record.path.endsWith(PolishConstants.Path.FindingsSuffix)) {
    return jsonAnswer({ items: [], total: PolishConstants.FindingsLate, nextCursor: null });
  }
  if (record.path.endsWith(PolishConstants.Path.MemorySuffix)) {
    const isRulings = record.search.get(PolishConstants.Query.Section) === PolishConstants.Section.Rulings;
    return jsonAnswer({
      items: [],
      total: isRulings ? PolishConstants.RulingsLate : 0,
      nextCursor: null,
      section: record.search.get(PolishConstants.Query.Section),
      dirty: false,
      lastTurnSeq: 0,
      turnsSinceScribe: 0,
      counts: { subjects: PolishConstants.MemoryLate, facts: 0, relations: 0, threads: 0, rulings: 0 },
    });
  }
  return null;
}

const SlowLoadCases = Object.freeze([
  {
    name: 'turns',
    tab: PolishConstants.Tab.Scene,
    matches: (record) => record.path.endsWith(PolishConstants.Path.TurnsSuffix),
    assertClean: (harness) => {
      assert.equal(harness.shell.querySelector(PolishConstants.Id.ChatView).textContent.includes(PolishConstants.Text.AlphaLine), false);
    },
  },
  {
    name: 'cast page',
    tab: PolishConstants.Tab.Cast,
    matches: (record) => record.path.endsWith(PolishConstants.CharactersSuffix) && record.search.get(PolishConstants.Query.Limit) === PolishConstants.Limit.Page,
    assertClean: (harness) => {
      assert.deepEqual(listCardNames(harness.shell.querySelector(PolishConstants.Id.Drawer)), [PolishConstants.Text.BetaName]);
    },
  },
  {
    name: 'scene cast',
    tab: PolishConstants.Tab.Scene,
    matches: (record) => record.path.endsWith(PolishConstants.CharactersSuffix) && record.search.get(PolishConstants.Query.Limit) === PolishConstants.Limit.Scene,
    assertClean: (harness) => {
      assert.deepEqual(listCardNames(harness.shell.querySelector(PolishConstants.Id.Drawer)), [PolishConstants.Text.BetaName]);
    },
  },
  {
    name: 'findings',
    tab: PolishConstants.Tab.Scene,
    matches: (record) => record.path.endsWith(PolishConstants.Path.FindingsSuffix),
    assertClean: (harness) => {
      const badge = harness.shell.querySelector(PolishConstants.Id.FindingsBadge);
      assert.equal(badge.classList.contains(PolishConstants.Banner.Hidden), true);
      assert.equal(badge.textContent, PolishConstants.Text.ZeroBadge);
    },
  },
  {
    name: 'memory',
    tab: PolishConstants.Tab.Memory,
    matches: (record) => record.path.endsWith(PolishConstants.Path.MemorySuffix) && record.search.get(PolishConstants.Query.Section) !== PolishConstants.Section.Rulings,
    assertClean: (harness) => {
      assert.equal(buttonsLabelled(harness.shell.querySelector(PolishConstants.Id.Drawer), PolishConstants.Heading.SubjectsEmpty).length, 1);
    },
  },
  {
    name: 'rulings',
    tab: PolishConstants.Tab.Findings,
    matches: (record) => record.path.endsWith(PolishConstants.Path.MemorySuffix) && record.search.get(PolishConstants.Query.Section) === PolishConstants.Section.Rulings,
    assertClean: (harness) => {
      assert.equal(findSectionTitle(harness.shell.querySelector(PolishConstants.Id.Drawer), PolishConstants.Heading.Rulings), PolishConstants.Heading.RulingsEmpty);
    },
  },
]);

describe('WorldsApp cast search, scene cast and campaign isolation (fake network)', () => {
  it('searches the cast with q, loads more with the same q, and keeps the Scene tab on the full active cast', async () => {
    const fullCast = buildNumberedCast(PolishConstants.FullCastSize);
    const matches = fullCast.slice(0, PolishConstants.SceneCastSize);
    const harness = createBrowserHarness({
      routeOverride: (record) => {
        if (record.method !== PolishConstants.Http.Get || record.path !== PolishConstants.Path.FirstCharacters) {
          return null;
        }
        const after = record.search.get(PolishConstants.Query.After);
        if (record.search.get(PolishConstants.Query.Limit) === PolishConstants.Limit.Scene) {
          return after === null
            ? jsonAnswer(buildCastPage(fullCast.slice(0, 50), { total: PolishConstants.FullCastSize, nextCursor: PolishConstants.Cursor.SceneSecond }))
            : jsonAnswer(buildCastPage(fullCast.slice(50), { total: PolishConstants.FullCastSize }));
        }
        if (record.search.get(PolishConstants.Query.Text) === PolishConstants.Text.Ann) {
          return after === null
            ? jsonAnswer(buildCastPage(matches.slice(0, 25), { total: PolishConstants.SceneCastSize, nextCursor: PolishConstants.Cursor.Search }))
            : jsonAnswer(buildCastPage(matches.slice(25), { total: PolishConstants.SceneCastSize }));
        }
        return jsonAnswer(buildCastPage(fullCast.slice(0, 25), { total: PolishConstants.FullCastSize, nextCursor: PolishConstants.Cursor.Plain }));
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await harness.shell.querySelector(PolishConstants.Id.InspectorToggle).dispatchEvent(PolishConstants.Event.Click);
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), `Cast Presence (${PolishConstants.FullCastSize})`);
    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.ItemCard).length, PolishConstants.FullCastSize);

    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    assert.equal(readSectionTitle(drawerEl), `Cast (${PolishConstants.FullCastSize})`);
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, `  ${PolishConstants.Text.Ann} `);
    await formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);

    const searchRequest = harness.requests.find((request) => {
      return request.search.get(PolishConstants.Query.Text) === PolishConstants.Text.Ann
        && request.search.get(PolishConstants.Query.Limit) === PolishConstants.Limit.Page
        && request.search.get(PolishConstants.Query.After) === null;
    });
    assert.notEqual(searchRequest, undefined);
    assert.equal(searchRequest.search.get(PolishConstants.Query.IncludeArchived), PolishConstants.Flag.False);
    assert.equal(readSectionTitle(drawerEl), `Cast (${PolishConstants.SceneCastSize})`);
    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.ItemCard).length, 25);

    await buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    const moreRequest = harness.requests.find((request) => request.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.Search);
    assert.equal(moreRequest.search.get(PolishConstants.Query.Text), PolishConstants.Text.Ann);
    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.ItemCard).length, PolishConstants.SceneCastSize);
    assert.equal(drawerEl.querySelector(PolishConstants.Selector.PagerFooter).textContent, `Showing ${PolishConstants.SceneCastSize} of ${PolishConstants.SceneCastSize}`);

    await openDrawerTab(harness, PolishConstants.Tab.Scene);
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), `Cast Presence (${PolishConstants.FullCastSize})`);
    assert.equal(readBannerText(harness), '');
    assert.deepEqual(harness.unexpected, []);
  });

  it('drops a cast search that a newer cast refresh superseded, without a banner or an alert, and keeps the refresh result', async () => {
    const gate = createDeferred();
    const ann = buildPolishCharacter(PolishConstants.Names.CharAnn, PolishConstants.Text.Ann);
    const bob = buildPolishCharacter(PolishConstants.Names.CharBob, PolishConstants.Names.Bob);
    const searchRecords = [];
    let archived = false;
    const harness = createBrowserHarness({
      routeOverride: async (record) => {
        if (record.method === PolishConstants.Http.Get && record.path === PolishConstants.Path.FirstCharacters) {
          if (record.search.get(PolishConstants.Query.Text) === PolishConstants.Text.Ann) {
            searchRecords.push(record);
            await gate.promise;
            return jsonAnswer(buildCastPage([ann]));
          }
          return jsonAnswer(buildCastPage(archived ? [bob] : [ann, bob]));
        }
        if (record.method === PolishConstants.Http.Patch && record.path === `${PolishConstants.Path.FirstCharacters}/${PolishConstants.Names.CharAnn}`) {
          archived = true;
          return jsonAnswer({ ...ann, archived: true });
        }
        return null;
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.Ann, PolishConstants.Names.Bob]);

    await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Text.Ann);
    const pendingSearch = formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
    await waitUntil(() => searchRecords.length === 1);
    await buttonsLabelled(drawerEl, PolishConstants.Label.Archive)[0].dispatchEvent(PolishConstants.Event.Click);
    await pendingSearch;
    gate.resolve();

    assert.equal(searchRecords[0].signal.aborted, true);
    assert.equal(readBannerText(harness), '');
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), []);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Names.Bob]);
    assert.equal(readSectionTitle(drawerEl), PolishConstants.Heading.CastOne);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Search).length, 1);
    assert.deepEqual(harness.unexpected, []);
  });

  for (const slowCase of SlowLoadCases) {
    it(`drops what campaign A returns late at its ${slowCase.name} request after campaign B was selected`, async () => {
      const gate = createDeferred();
      let armed = false;
      let reached = false;
      const harness = createBrowserHarness({
        secondCampaign: true,
        castItems: [buildPolishCharacter(PolishConstants.Names.CharAlpha, PolishConstants.Text.AlphaName)],
        secondCastItems: [buildPolishCharacter(PolishConstants.Names.CharBeta, PolishConstants.Text.BetaName)],
        turnsByCampaign: { [PolishConstants.CampaignId.First]: [LateTurn], [PolishConstants.CampaignId.Second]: [] },
        routeOverride: async (record) => {
          if (!armed || !record.path.startsWith(PolishConstants.Path.FirstCampaignPrefix)) {
            return null;
          }
          if (slowCase.matches(record)) {
            reached = true;
            await gate.promise;
          }
          return buildLateCampaignAnswer(record);
        },
      });
      await harness.app.init();
      await openDrawerTab(harness, slowCase.tab);

      armed = true;
      const slowSelect = harness.app.selectCampaign(PolishConstants.CampaignId.First);
      await waitUntil(() => reached);
      await harness.app.selectCampaign(PolishConstants.CampaignId.Second);
      gate.resolve();
      await slowSelect;
      await new Promise((resolve) => setTimeout(resolve, 0));

      assert.equal(readBannerText(harness), '');
      slowCase.assertClean(harness);
      assert.equal(harness.shell.querySelector(PolishConstants.Id.FindingsBadge).classList.contains(PolishConstants.Banner.Hidden), true);
      assert.deepEqual(harness.unexpected, []);
    });
  }

  it('aborts the running cast request and empties the drawer when the last campaign is deleted', async () => {
    const gate = createDeferred();
    const searchRecords = [];
    const harness = createBrowserHarness({
      routeOverride: (record) => {
        if (record.method === PolishConstants.Http.Get && record.path === PolishConstants.Path.FirstCharacters && record.search.get(PolishConstants.Query.Text) === PolishConstants.Names.ShortQuery) {
          searchRecords.push(record);
          return gate.promise.then(() => jsonAnswer(buildCastPage([])));
        }
        if (record.method === PolishConstants.Http.Delete && record.path === PolishConstants.Path.FirstCampaign) {
          return jsonAnswer({});
        }
        return null;
      },
      castItems: [buildPolishCharacter(PolishConstants.Names.CharAlpha, PolishConstants.Text.AlphaName)],
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Names.ShortQuery);
    const pendingSearch = formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
    await waitUntil(() => searchRecords.length === 1);

    const modalRoot = harness.shell.querySelector(PolishConstants.Id.ModalRoot);
    await harness.shell.querySelector(PolishConstants.Id.EditCampaign).dispatchEvent(PolishConstants.Event.Click);
    await findButton(modalRoot, PolishConstants.Label.Delete).dispatchEvent(PolishConstants.Event.Click);
    await findButton(modalRoot, PolishConstants.Label.DeleteCampaign).dispatchEvent(PolishConstants.Event.Click);
    await pendingSearch;
    gate.resolve();

    assert.equal(searchRecords[0].signal.aborted, true);
    assert.equal(readBannerText(harness), '');
    await openDrawerTab(harness, PolishConstants.Tab.Scene);
    assert.ok(drawerEl.textContent.includes(PolishConstants.Message.NoCampaign));
    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.ItemCard).length, 0);
    assert.deepEqual(harness.unexpected, []);
  });

  it('aborts a running search when the campaign changes, and shows the new campaign without an error or a stuck loading state', async () => {
    const gate = createDeferred();
    const searchRecords = [];
    const harness = createBrowserHarness({
      secondCampaign: true,
      castItems: [buildPolishCharacter(PolishConstants.Names.CharAlpha, PolishConstants.Text.AlphaName)],
      secondCastItems: [buildPolishCharacter(PolishConstants.Names.CharBeta, PolishConstants.Text.BetaName)],
      routeOverride: (record) => {
        if (record.method === PolishConstants.Http.Get && record.path === PolishConstants.Path.FirstCharacters && record.search.get(PolishConstants.Query.Text) === PolishConstants.Text.Ann) {
          searchRecords.push(record);
          return gate.promise.then(() => jsonAnswer(buildCastPage([])));
        }
        return null;
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Text.Ann);
    const pendingSearch = formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
    await waitUntil(() => searchRecords.length === 1);

    await harness.app.selectCampaign(PolishConstants.CampaignId.Second);
    await pendingSearch;
    gate.resolve();

    assert.equal(searchRecords[0].signal.aborted, true);
    assert.equal(readBannerText(harness), '');
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), []);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.BetaName]);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`).value, '');
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Search).length, 1);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Clear).length, 0);
    assert.deepEqual(harness.unexpected, []);
  });

  it('shows a real load error in the banner and a real search error in the Cast tab, with the committed query kept', async () => {
    let armed = false;
    const harness = createBrowserHarness({
      routeOverride: (record) => {
        if (armed && record.path === `${PolishConstants.Path.FirstCampaign}${PolishConstants.Path.TurnsSuffix}`) {
          return { status: 500, body: { error: PolishConstants.Message.TurnsExploded } };
        }
        if (record.method === PolishConstants.Http.Get && record.path === PolishConstants.Path.FirstCharacters && record.search.get(PolishConstants.Query.Text) === PolishConstants.Names.BoomQuery) {
          return { status: 500, body: { error: PolishConstants.Message.SearchExploded } };
        }
        return null;
      },
    });
    await harness.app.init();
    assert.equal(readBannerText(harness), '');

    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Text.Ann);
    await formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Clear).length, 1);

    await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Names.BoomQuery);
    await formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.SearchExploded]);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Clear).length, 1);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Search)[0].disabled, false);
    assert.equal(readBannerText(harness), '');

    armed = true;
    await harness.app.selectCampaign(PolishConstants.CampaignId.First);
    assert.equal(readBannerText(harness), PolishConstants.Message.TurnsExploded);
    assert.equal(harness.shell.querySelector(PolishConstants.Id.GlobalBanner).classList.contains(PolishConstants.Banner.Danger), true);
  });
});

const BetaTurn = Object.freeze({
  ...LateTurn,
  id: PolishConstants.Names.TurnBeta,
  rawText: PolishConstants.Text.BetaLine,
  beats: Object.freeze([
    Object.freeze({
      id: PolishConstants.Names.BeatBeta,
      speakerType: SpeakerType.Narrator,
      characterId: null,
      speakerName: PolishConstants.Names.NarratorName,
      text: PolishConstants.Text.BetaLine,
    }),
  ]),
});

/**
 * @param {{requests: Array<{path: string, search: URLSearchParams}>}} harness
 * @param {string} suffix
 * @param {string | null} section
 * @returns {boolean}
 */
function hasSecondCampaignRequest(harness, suffix, section) {
  return harness.requests.some((request) => {
    return request.path.startsWith(PolishConstants.Path.SecondCampaignPrefix)
      && request.path.endsWith(suffix)
      && (section === null || request.search.get(PolishConstants.Query.Section) === section);
  });
}

/**
 * @returns {Promise<void>}
 */
async function settleApp() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * @returns {{created: boolean, malformedTurns: boolean, armed: boolean, reached: boolean, down: boolean, findingsDown: boolean, holdCast: boolean, castHeld: boolean, castGate: {promise: Promise<unknown>, resolve: Function}}}
 */
function createLoadRaceState() {
  return {
    created: false,
    malformedTurns: false,
    armed: false,
    reached: false,
    down: false,
    findingsDown: false,
    holdCast: false,
    castHeld: false,
    castGate: createDeferred(),
  };
}

/**
 * @param {{gate: {promise: Promise<unknown>}, state: {created: boolean, malformedTurns: boolean, armed: boolean, reached: boolean, down: boolean, findingsDown: boolean, holdCast: boolean, castHeld: boolean, castGate: {promise: Promise<unknown>}}}} options
 * @returns {object}
 * @throws {TypeError}
 */
function createLoadRaceHarness({ gate, state }) {
  const beta = buildPolishCharacter(PolishConstants.Names.CharBeta, PolishConstants.Text.BetaName);
  const betty = buildPolishCharacter(PolishConstants.Names.CharBetty, PolishConstants.Text.Betty);
  const newbie = buildPolishCharacter(PolishConstants.Names.CharNew, PolishConstants.Names.NewbieName);
  return createBrowserHarness({
    secondCampaign: true,
    castItems: [buildPolishCharacter(PolishConstants.Names.CharAlpha, PolishConstants.Text.AlphaName)],
    turnsByCampaign: {
      [PolishConstants.CampaignId.First]: [],
      [PolishConstants.CampaignId.Second]: [BetaTurn],
    },
    routeOverride: async (record) => {
      if (record.method === PolishConstants.Http.Get && record.path === PolishConstants.Path.SecondCharacters) {
        if (state.holdCast) {
          state.castHeld = true;
          await state.castGate.promise;
        }
        if (state.down) {
          return { status: 500, body: { error: PolishConstants.Message.CastDown } };
        }
        return jsonAnswer(buildCastPage(state.created ? [beta, betty, newbie] : [beta, betty]));
      }
      if (record.method === PolishConstants.Http.Post && record.path === PolishConstants.Path.SecondCharacters) {
        state.created = true;
        return jsonAnswer({ ...newbie, warnings: [] });
      }
      if (state.malformedTurns && record.path === `${PolishConstants.Path.SecondCampaign}${PolishConstants.Path.TurnsSuffix}`) {
        return jsonAnswer({ items: null, total: 0, nextCursor: null });
      }
      if (state.findingsDown && record.path.startsWith(PolishConstants.Path.SecondCampaignPrefix) && record.path.endsWith(PolishConstants.Path.FindingsSuffix)) {
        return { status: 500, body: { error: PolishConstants.Message.FindingsDown } };
      }
      if (state.armed && record.path.startsWith(PolishConstants.Path.SecondCampaignPrefix) && record.path.endsWith(PolishConstants.Path.TurnsSuffix)) {
        state.reached = true;
        await gate.promise;
      }
      return null;
    },
  });
}

const LoadRefreshCases = Object.freeze([
  {
    name: 'a Scene tab click',
    prepTab: PolishConstants.Tab.Cast,
    expectedNames: [PolishConstants.Text.BetaName, PolishConstants.Text.Betty],
    trigger: async (harness) => {
      await openDrawerTab(harness, PolishConstants.Tab.Scene);
    },
  },
  {
    name: 'a Cast tab click',
    prepTab: PolishConstants.Tab.Scene,
    expectedNames: [PolishConstants.Text.BetaName, PolishConstants.Text.Betty],
    trigger: async (harness) => {
      await openDrawerTab(harness, PolishConstants.Tab.Cast);
    },
  },
  {
    name: 'the top-bar Scene pill',
    prepTab: PolishConstants.Tab.Cast,
    expectedNames: [PolishConstants.Text.BetaName, PolishConstants.Text.Betty],
    trigger: async (harness) => {
      await harness.shell.querySelector(PolishConstants.Id.ScenePill).dispatchEvent(PolishConstants.Event.Click);
      await settleApp();
    },
  },
]);

describe('WorldsApp campaign load next to cast refreshes (fake network)', () => {
  for (const refreshCase of LoadRefreshCases) {
    it(`still delivers the new campaign's turns, findings, memory and rulings when ${refreshCase.name} starts a cast refresh during the load`, async () => {
      const gate = createDeferred();
      const state = createLoadRaceState();
      const harness = createLoadRaceHarness({ gate, state });
      await harness.app.init();
      await openDrawerTab(harness, refreshCase.prepTab);

      state.armed = true;
      const slowSelect = harness.app.selectCampaign(PolishConstants.CampaignId.Second);
      await waitUntil(() => state.reached);
      await refreshCase.trigger(harness);
      gate.resolve();
      await slowSelect;
      await settleApp();

      assert.equal(harness.shell.querySelector(PolishConstants.Id.ChatView).textContent.includes(PolishConstants.Text.BetaLine), true);
      assert.equal(hasSecondCampaignRequest(harness, PolishConstants.Path.FindingsSuffix, null), true);
      assert.equal(hasSecondCampaignRequest(harness, PolishConstants.Path.MemorySuffix, PolishConstants.Section.Subjects), true);
      assert.equal(hasSecondCampaignRequest(harness, PolishConstants.Path.MemorySuffix, PolishConstants.Section.Rulings), true);
      assert.deepEqual(listCardNames(harness.shell.querySelector(PolishConstants.Id.Drawer)), refreshCase.expectedNames);
      assert.equal(readBannerText(harness), '');
      assert.deepEqual(harness.unexpected, []);
    });
  }
});

/**
 * @param {{ignoreAbortForOverride?: boolean, downAfterArchive?: boolean}} [options]
 * @returns {{harness: object, state: {gate: {promise: Promise<unknown>, resolve: Function}, searchRecords: Array<object>, archived: boolean, down: boolean}}}
 * @throws {TypeError}
 */
function createSupersedeHarness({ ignoreAbortForOverride = false, downAfterArchive = false } = {}) {
  const ann = buildPolishCharacter(PolishConstants.Names.CharAnn, PolishConstants.Text.Ann);
  const bob = buildPolishCharacter(PolishConstants.Names.CharBob, PolishConstants.Names.Bob);
  const state = { gate: createDeferred(), searchRecords: [], archived: false, down: false };
  const harness = createBrowserHarness({
    ignoreAbortForOverride,
    routeOverride: async (record) => {
      if (record.method === PolishConstants.Http.Get && record.path === PolishConstants.Path.FirstCharacters) {
        if (record.search.get(PolishConstants.Query.Text) === PolishConstants.Text.Ann) {
          state.searchRecords.push(record);
          await state.gate.promise;
          return jsonAnswer(buildCastPage([ann]));
        }
        if (state.down) {
          return { status: 500, body: { error: PolishConstants.Message.CastDown } };
        }
        return jsonAnswer(buildCastPage(state.archived ? [bob] : [ann, bob]));
      }
      if (record.method === PolishConstants.Http.Patch && record.path === `${PolishConstants.Path.FirstCharacters}/${PolishConstants.Names.CharAnn}`) {
        state.archived = true;
        state.down = downAfterArchive;
        return jsonAnswer({ ...ann, archived: true });
      }
      return null;
    },
  });
  return { harness, state };
}

/**
 * @param {{harness: object, state: {searchRecords: Array<object>}}} setup
 * @returns {Promise<{drawerEl: object, pendingSearch: Promise<void>}>}
 * @throws {TypeError}
 */
async function startSupersededSearch({ harness, state }) {
  await harness.app.init();
  const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
  await openDrawerTab(harness, PolishConstants.Tab.Cast);
  await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Text.Ann);
  const pendingSearch = formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
  await waitUntil(() => state.searchRecords.length === 1);
  return { drawerEl, pendingSearch };
}

describe('Superseded cast requests (fake network)', () => {
  it('drops the late answer of a superseded refresh that the network did not abort', async () => {
    const setup = createSupersedeHarness({ ignoreAbortForOverride: true });
    const { drawerEl, pendingSearch } = await startSupersededSearch(setup);
    await buttonsLabelled(drawerEl, PolishConstants.Label.Archive)[0].dispatchEvent(PolishConstants.Event.Click);
    setup.state.gate.resolve();
    await pendingSearch;

    assert.equal(setup.state.searchRecords[0].signal.aborted, true);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Names.Bob]);
    assert.equal(readSectionTitle(drawerEl), PolishConstants.Heading.CastOne);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Search).length, 1);
  });

  it('shows the committed query again when a newer refresh dropped the search', async () => {
    const setup = createSupersedeHarness();
    const { drawerEl, pendingSearch } = await startSupersededSearch(setup);
    await buttonsLabelled(drawerEl, PolishConstants.Label.Archive)[0].dispatchEvent(PolishConstants.Event.Click);
    await pendingSearch;
    setup.state.gate.resolve();

    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`).value, '');
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Clear).length, 0);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Names.Bob]);
  });

  const FailedSupersedeCases = Object.freeze([
    {
      name: 'an archive click whose refresh answers 500',
      downAfterArchive: true,
      trigger: async (harness, drawerEl) => {
        await buttonsLabelled(drawerEl, PolishConstants.Label.Archive)[0].dispatchEvent(PolishConstants.Event.Click);
      },
    },
    {
      name: 'a tab switch whose refresh answers 500',
      downAfterArchive: false,
      trigger: async (harness) => {
        await openDrawerTab(harness, PolishConstants.Tab.Scene);
      },
    },
  ]);

  for (const failedCase of FailedSupersedeCases) {
    it(`leaves the Cast tab usable after a search was superseded by ${failedCase.name}`, async () => {
      const setup = createSupersedeHarness({ downAfterArchive: failedCase.downAfterArchive });
      const { drawerEl, pendingSearch } = await startSupersededSearch(setup);
      setup.state.down = !failedCase.downAfterArchive;
      await failedCase.trigger(setup.harness, drawerEl);
      await pendingSearch;
      setup.state.gate.resolve();
      await openDrawerTab(setup.harness, PolishConstants.Tab.Cast);

      assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Loading).length, 0);
      assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Search).length, 1);
      assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`).disabled, false);
      await typeInto(drawerEl, PolishConstants.Id.CastSearch, PolishConstants.Names.Bob);
      await formOf(drawerEl, PolishConstants.Id.CastSearch).dispatchEvent(PolishConstants.Event.Submit);
      assert.equal(
        setup.harness.requests.filter((request) => request.search.get(PolishConstants.Query.Text) === PolishConstants.Names.Bob).length,
        1,
      );
    });
  }
});

const NewestAnswerCases = Object.freeze([
  {
    name: 'findings',
    tab: PolishConstants.Tab.Scene,
    matches: (record) => record.path.endsWith(PolishConstants.Path.FindingsSuffix),
    answer: (total) => ({ items: [], total, nextCursor: null }),
    assertFresh: (harness) => {
      assert.equal(harness.shell.querySelector(PolishConstants.Id.FindingsBadge).textContent, String(PolishConstants.FreshTotal));
      assert.equal(
        harness.shell.querySelector(PolishConstants.Id.Drawer).querySelector(`#${PolishConstants.Id.TabPrefix}${PolishConstants.Tab.Findings}`).textContent,
        `${PolishConstants.TabLabel.Findings}${PolishConstants.FreshTotal}`,
      );
    },
  },
  {
    name: 'memory',
    tab: PolishConstants.Tab.Memory,
    matches: (record) => record.path.endsWith(PolishConstants.Path.MemorySuffix) && record.search.get(PolishConstants.Query.Section) !== PolishConstants.Section.Rulings,
    answer: (total) => ({
      items: [],
      total: 0,
      nextCursor: null,
      section: PolishConstants.Section.Subjects,
      dirty: false,
      lastTurnSeq: 0,
      turnsSinceScribe: 0,
      counts: { subjects: total, facts: 0, relations: 0, threads: 0, rulings: 0 },
    }),
    assertFresh: (harness) => {
      const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
      assert.equal(buttonsLabelled(drawerEl, `Subjects (${PolishConstants.FreshTotal})`).length, 1);
    },
  },
  {
    name: 'rulings',
    tab: PolishConstants.Tab.Findings,
    matches: (record) => record.path.endsWith(PolishConstants.Path.MemorySuffix) && record.search.get(PolishConstants.Query.Section) === PolishConstants.Section.Rulings,
    answer: (total) => ({ items: [], total, nextCursor: null, section: PolishConstants.Section.Rulings }),
    assertFresh: (harness) => {
      const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
      assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.Rulings), `${PolishConstants.Heading.Rulings} (${PolishConstants.FreshTotal})`);
    },
  },
]);

describe('WorldsApp keeps the newest answer (fake network)', () => {
  for (const answerCase of NewestAnswerCases) {
    it(`keeps the second load's ${answerCase.name} when the first load of the same campaign answers last (A, B, A)`, async () => {
      const gate = createDeferred();
      let armed = false;
      let calls = 0;
      let reached = false;
      const harness = createBrowserHarness({
        secondCampaign: true,
        routeOverride: async (record) => {
          if (!armed || !record.path.startsWith(PolishConstants.Path.FirstCampaignPrefix) || !answerCase.matches(record)) {
            return null;
          }
          calls += 1;
          if (calls === 1) {
            reached = true;
            await gate.promise;
            return jsonAnswer(answerCase.answer(PolishConstants.StaleTotal));
          }
          return jsonAnswer(answerCase.answer(PolishConstants.FreshTotal));
        },
      });
      await harness.app.init();
      await openDrawerTab(harness, answerCase.tab);

      armed = true;
      const firstLoad = harness.app.selectCampaign(PolishConstants.CampaignId.First);
      await waitUntil(() => reached);
      await harness.app.selectCampaign(PolishConstants.CampaignId.Second);
      await harness.app.selectCampaign(PolishConstants.CampaignId.First);
      gate.resolve();
      await firstLoad;
      await settleApp();

      answerCase.assertFresh(harness);
      assert.equal(readBannerText(harness), '');
    });
  }
});

describe('WorldsApp Load more and the Location draft (fake network)', () => {
  const alphas = buildNumberedCast(PolishConstants.SceneCastSize);

  /**
   * @param {{gate: {promise: Promise<unknown>}}} options
   * @returns {object}
   * @throws {TypeError}
   */
  function createLoadMoreHarness({ gate }) {
    return createBrowserHarness({
      secondCampaign: true,
      secondCastItems: [buildPolishCharacter(PolishConstants.Names.CharBeta, PolishConstants.Text.BetaName)],
      routeOverride: async (record) => {
        if (record.method === PolishConstants.Http.Patch && record.path.startsWith(`${PolishConstants.Path.FirstCharacters}/`)) {
          return jsonAnswer({ id: PolishConstants.Names.CharLead, isPlayer: false });
        }
        if (record.method !== PolishConstants.Http.Get || record.path !== PolishConstants.Path.FirstCharacters) {
          return null;
        }
        if (record.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First) {
          await gate.promise;
          return jsonAnswer(buildCastPage(alphas.slice(25), { total: PolishConstants.SceneCastSize }));
        }
        if (record.search.get(PolishConstants.Query.Limit) === PolishConstants.Limit.Scene) {
          return jsonAnswer(buildCastPage(alphas));
        }
        return jsonAnswer(buildCastPage(alphas.slice(0, 25), { total: PolishConstants.SceneCastSize, nextCursor: PolishConstants.Cursor.First }));
      },
    });
  }

  it('drops a Load more page that lands after another campaign was selected', async () => {
    const gate = createDeferred();
    const harness = createLoadMoreHarness({ gate });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    const pendingMore = buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => harness.requests.some((request) => request.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First));

    await harness.app.selectCampaign(PolishConstants.CampaignId.Second);
    gate.resolve();
    await pendingMore;
    await settleApp();

    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.BetaName]);
    assert.equal(readSectionTitle(drawerEl), PolishConstants.Heading.CastOne);
  });

  it('drops a Load more page that lands after a newer cast refresh in the same campaign', async () => {
    const gate = createDeferred();
    const harness = createLoadMoreHarness({ gate });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    const pendingMore = buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => harness.requests.some((request) => request.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First));

    await buttonsLabelled(drawerEl, PolishConstants.Label.Archive)[0].dispatchEvent(PolishConstants.Event.Click);
    gate.resolve();
    await pendingMore;
    await settleApp();

    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.ItemCard).length, 25);
    assert.equal(listCardNames(drawerEl).includes(PolishConstants.Text.TailName), false);
  });

  it('keeps an unsaved Location draft across a presence change, a walk-on add and a walk-on remove sent to the server', async () => {
    const harness = createBrowserHarness({
      castItems: [buildPolishCharacter(PolishConstants.Names.CharAlpha, PolishConstants.Text.AlphaName)],
      campaignPatchHandler: (request) => ({
        status: 200,
        body: { ...BrowserCampaign, sceneState: request.body.sceneState },
      }),
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await typeInto(drawerEl, PolishConstants.Id.Location, PolishConstants.Text.UnsavedLocation);

    /**
     * @returns {Array<object>}
     */
    const patches = () => harness.requests.filter((request) => request.method === PolishConstants.Http.Patch);
    await drawerEl.querySelector(`#${PolishConstants.Id.PresencePrefix}${PolishConstants.Names.CharAlpha}-${PolishConstants.Mode.Present}`).dispatchEvent(PolishConstants.Event.Click);
    assert.equal(patches().length, 1);
    assert.deepEqual(patches()[0].body.sceneState.presentIds, [PolishConstants.Names.CharAlpha]);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.Location}`).value, PolishConstants.Text.UnsavedLocation);

    await typeInto(drawerEl, PolishConstants.Id.WalkOn, PolishConstants.Text.Innkeeper);
    await formOf(drawerEl, PolishConstants.Id.WalkOn).dispatchEvent(PolishConstants.Event.Submit);
    assert.equal(patches().length, 2);
    assert.deepEqual(patches()[1].body.sceneState.activeWalkOns, [PolishConstants.Text.Innkeeper]);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.Location}`).value, PolishConstants.Text.UnsavedLocation);

    await buttonsLabelled(drawerEl, PolishConstants.Label.Remove)[0].dispatchEvent(PolishConstants.Event.Click);
    assert.equal(patches().length, 3);
    assert.deepEqual(patches()[2].body.sceneState.activeWalkOns, []);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.Location}`).value, PolishConstants.Text.UnsavedLocation);
    assert.deepEqual(harness.unexpected, []);
  });
});

describe('Scene cast order across presence changes', () => {
  /**
   * @returns {Promise<{drawer: InspectorDrawer, drawerEl: object, documentRef: object, namesBefore: Array<string>, pillId: string}>}
   * @throws {TypeError}
   */
  async function clickPresentOnLastCard() {
    const holder = {};
    const harness = createPolishDrawerHarness({
      handlers: {
        presence: async (characterId) => {
          holder.drawer.setCampaign(buildPolishCampaign({ presentIds: [characterId] }), { resetDraft: false });
        },
        addWalkOn: async (name) => {
          holder.drawer.setCampaign(
            buildPolishCampaign({ presentIds: [PolishConstants.Names.CharLast], activeWalkOns: [name] }),
            { resetDraft: false },
          );
        },
        removeWalkOn: async () => {
          holder.drawer.setCampaign(buildPolishCampaign({ presentIds: [PolishConstants.Names.CharLast] }), { resetDraft: false });
        },
      },
    });
    holder.drawer = harness.drawer;
    harness.drawer.setSceneCast(buildNumberedCast(PolishConstants.SceneCastSize));
    const namesBefore = listCardNames(harness.drawerEl);
    readDrawerBody(harness.drawerEl).scrollTop = PolishConstants.ScrollTop;
    const pillId = `${PolishConstants.Id.PresencePrefix}${PolishConstants.Names.CharLast}-${PolishConstants.Mode.Present}`;
    const pill = harness.drawerEl.querySelector(`#${pillId}`);
    pill.focus();
    await pill.dispatchEvent(PolishConstants.Event.Click);
    return { ...harness, namesBefore, pillId };
  }

  it('keeps the clicked card in place, shows its new state there, and keeps scroll and focus', async () => {
    const { drawerEl, documentRef, namesBefore, pillId } = await clickPresentOnLastCard();

    assert.deepEqual(listCardNames(drawerEl), namesBefore);
    assert.equal(listCardNames(drawerEl).at(-1), PolishConstants.Text.LastName);
    assert.equal(drawerEl.querySelector(`#${pillId}`).classList.contains(PolishConstants.ActiveClass), true);
    assert.equal(readDrawerBody(drawerEl).scrollTop, PolishConstants.ScrollTop);
    assert.equal(documentRef.activeElement.id, pillId);
  });

  it('puts the card first when the Scene tab is entered again or the drawer is reopened on it', async () => {
    const { drawer, drawerEl } = await clickPresentOnLastCard();
    drawer.setTab(PolishConstants.Tab.Cast);
    drawer.setTab(PolishConstants.Tab.Scene);
    assert.equal(listCardNames(drawerEl)[0], PolishConstants.Text.LastName);

    const reopened = await clickPresentOnLastCard();
    reopened.drawer.setOpen(false);
    reopened.drawer.setOpen(true);
    assert.equal(listCardNames(reopened.drawerEl)[0], PolishConstants.Text.LastName);
  });

  it('keeps the order when a delivery brings the same characters', async () => {
    const { drawer, drawerEl, namesBefore } = await clickPresentOnLastCard();
    drawer.setSceneCast(buildNumberedCast(PolishConstants.SceneCastSize));
    assert.deepEqual(listCardNames(drawerEl), namesBefore);
  });

  it('puts the card first when a delivery adds a character or swaps one for another', async () => {
    const added = await clickPresentOnLastCard();
    added.drawer.setSceneCast([...buildNumberedCast(PolishConstants.SceneCastSize), buildPolishCharacter(PolishConstants.Names.CharAnn, PolishConstants.Text.Ann)]);
    assert.equal(listCardNames(added.drawerEl)[0], PolishConstants.Text.LastName);

    const swapped = await clickPresentOnLastCard();
    swapped.drawer.setSceneCast([...buildNumberedCast(PolishConstants.SceneCastSize - 1), buildPolishCharacter(PolishConstants.Names.CharAnn, PolishConstants.Text.Ann)]);
    assert.equal(listCardNames(swapped.drawerEl)[0], PolishConstants.Text.Ann);
  });

  it('puts the card first when the filter text changes or is cleared', async () => {
    const { drawerEl } = await clickPresentOnLastCard();
    await typeInto(drawerEl, PolishConstants.Id.SceneSearch, PolishConstants.Text.NameFilter);
    assert.equal(listCardNames(drawerEl)[0], PolishConstants.Text.LastName);

    const cleared = await clickPresentOnLastCard();
    await typeInto(cleared.drawerEl, PolishConstants.Id.SceneSearch, PolishConstants.Text.NameFilter);
    await typeInto(cleared.drawerEl, PolishConstants.Id.SceneSearch, '');
    assert.equal(listCardNames(cleared.drawerEl)[0], PolishConstants.Text.LastName);
  });

  it('puts the card first after a switch to another campaign and back with the cast delivered again', async () => {
    const { drawer, drawerEl } = await clickPresentOnLastCard();
    drawer.setCampaign(buildPolishCampaign({ id: PolishConstants.CampaignId.Second }));
    drawer.setCampaign(buildPolishCampaign({ presentIds: [PolishConstants.Names.CharLast] }));
    drawer.setSceneCast(buildNumberedCast(PolishConstants.SceneCastSize));
    assert.equal(listCardNames(drawerEl)[0], PolishConstants.Text.LastName);
  });

  it('moves no card for a walk-on add or remove', async () => {
    const { drawerEl, namesBefore } = await clickPresentOnLastCard();
    await typeInto(drawerEl, PolishConstants.Id.WalkOn, PolishConstants.Text.Innkeeper);
    await formOf(drawerEl, PolishConstants.Id.WalkOn).dispatchEvent(PolishConstants.Event.Submit);
    assert.deepEqual(listCardNames(drawerEl), namesBefore);

    await buttonsLabelled(drawerEl, PolishConstants.Label.Remove)[0].dispatchEvent(PolishConstants.Event.Click);
    assert.deepEqual(listCardNames(drawerEl), namesBefore);
  });
});

describe('Scene cast loading and failure lines (fake network)', () => {
  /**
   * @param {object} drawerEl
   * @returns {Array<string>}
   */
  function readAlertTexts(drawerEl) {
    return drawerEl.querySelectorAll(PolishConstants.Selector.Alert).map((alertBox) => alertBox.textContent);
  }

  it('shows Loading cast... without a count while a campaign loads, and No active characters only once it is ready', async () => {
    const gate = createDeferred();
    let armed = false;
    const harness = createBrowserHarness({
      secondCampaign: true,
      castItems: [buildPolishCharacter(PolishConstants.Names.CharAlpha, PolishConstants.Text.AlphaName)],
      secondCastItems: [],
      routeOverride: async (record) => {
        if (armed && record.path.startsWith(PolishConstants.Path.SecondCampaignPrefix)) {
          await gate.promise;
        }
        return null;
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), `${PolishConstants.Heading.CastPresence} (1)`);

    armed = true;
    const slowSelect = harness.app.selectCampaign(PolishConstants.CampaignId.Second);
    await waitUntil(() => harness.requests.some((request) => request.path.startsWith(PolishConstants.Path.SecondCampaignPrefix)));
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), PolishConstants.Heading.CastPresence);
    assert.deepEqual(readAlertTexts(drawerEl), [PolishConstants.Message.CastLoading]);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.SceneSearch}`), null);
    assert.equal(drawerEl.textContent.includes(PolishConstants.Message.NoCharacters), false);

    gate.resolve();
    await slowSelect;
    await settleApp();
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), `${PolishConstants.Heading.CastPresence} (0)`);
    assert.equal(drawerEl.textContent.includes(PolishConstants.Message.NoCharacters), true);
    assert.equal(drawerEl.textContent.includes(PolishConstants.Message.CastLoading), false);
  });

  it('shows Cast could not be loaded. and the banner after a failed load, and the cast after a later successful refresh', async () => {
    let failing = false;
    const harness = createBrowserHarness({
      secondCampaign: true,
      secondCastItems: [buildPolishCharacter(PolishConstants.Names.CharBeta, PolishConstants.Text.BetaName)],
      routeOverride: (record) => {
        if (failing && record.path === PolishConstants.Path.SecondCharacters) {
          return { status: 500, body: { error: PolishConstants.Message.CastExploded } };
        }
        return null;
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);

    failing = true;
    await harness.app.selectCampaign(PolishConstants.CampaignId.Second);
    assert.equal(readBannerText(harness), PolishConstants.Message.CastExploded);
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), PolishConstants.Heading.CastPresence);
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.CastFailed]);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.SceneSearch}`), null);

    failing = false;
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    await openDrawerTab(harness, PolishConstants.Tab.Scene);
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), `${PolishConstants.Heading.CastPresence} (1)`);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.BetaName]);
    assert.equal(drawerEl.textContent.includes(PolishConstants.Message.CastFailed), false);
  });

  it('leaves a delivered cast on screen when a later refresh fails', async () => {
    let failing = false;
    const harness = createBrowserHarness({
      castItems: [buildPolishCharacter(PolishConstants.Names.CharAlpha, PolishConstants.Text.AlphaName)],
      routeOverride: (record) => {
        if (failing && record.path === PolishConstants.Path.FirstCharacters) {
          return { status: 500, body: { error: PolishConstants.Message.CastExploded } };
        }
        return null;
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);

    failing = true;
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    await openDrawerTab(harness, PolishConstants.Tab.Scene);
    assert.equal(readBannerText(harness), PolishConstants.Message.CastExploded);
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), `${PolishConstants.Heading.CastPresence} (1)`);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.AlphaName]);
    assert.equal(drawerEl.textContent.includes(PolishConstants.Message.CastFailed), false);
  });
});

describe('Cast tab during a campaign load (fake network)', () => {
  /**
   * @param {{failCast: boolean}} options
   * @returns {Promise<{harness: object, drawerEl: object, gate: {resolve: Function}, slowSelect: Promise<void>}>}
   * @throws {TypeError}
   */
  async function startSlowSwitch({ failCast }) {
    const gate = createDeferred();
    let armed = false;
    const harness = createBrowserHarness({
      secondCampaign: true,
      castItems: [buildPolishCharacter(PolishConstants.Names.CharAlpha, PolishConstants.Text.AlphaName)],
      secondCastItems: [buildPolishCharacter(PolishConstants.Names.CharBeta, PolishConstants.Text.BetaName)],
      routeOverride: async (record) => {
        if (!armed || !record.path.startsWith(PolishConstants.Path.SecondCampaignPrefix)) {
          return null;
        }
        await gate.promise;
        if (failCast && record.path === PolishConstants.Path.SecondCharacters) {
          return { status: 500, body: { error: PolishConstants.Message.CastDown } };
        }
        return null;
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.AlphaName]);
    assert.equal(readSectionTitle(drawerEl), PolishConstants.Heading.CastOne);

    armed = true;
    const slowSelect = harness.app.selectCampaign(PolishConstants.CampaignId.Second);
    await waitUntil(() => harness.requests.some((request) => request.path.startsWith(PolishConstants.Path.SecondCampaignPrefix)));
    return { harness, drawerEl, gate, slowSelect };
  }

  it('empties the Cast tab and shows Loading cast... until the new campaign delivers its cast', async () => {
    const { harness, drawerEl, gate, slowSelect } = await startSlowSwitch({ failCast: false });
    assert.equal(readSectionTitle(drawerEl), PolishConstants.Heading.Cast);
    assert.deepEqual(drawerEl.querySelectorAll(PolishConstants.Selector.Alert).map((alertBox) => alertBox.textContent), [PolishConstants.Message.CastLoading]);
    assert.deepEqual(listCardNames(drawerEl), []);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`), null);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`), null);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.AddCharacter).length, 1);

    gate.resolve();
    await slowSelect;
    await settleApp();
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.BetaName]);
    assert.equal(readSectionTitle(drawerEl), PolishConstants.Heading.CastOne);
    assert.notEqual(drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`), null);
    assert.notEqual(drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`), null);
    assert.equal(readBannerText(harness), '');
  });

  it('shows Cast could not be loaded. and none of the old cards when the new campaign fails to load', async () => {
    const { drawerEl, gate, slowSelect } = await startSlowSwitch({ failCast: true });
    gate.resolve();
    await slowSelect;
    await settleApp();

    assert.equal(readSectionTitle(drawerEl), PolishConstants.Heading.Cast);
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.CastFailed]);
    assert.deepEqual(listCardNames(drawerEl), []);
    assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.CastSearch}`), null);
  });

  it('shows Cast could not be loaded. when the refresh a load made way for fails, and the cast after a later successful refresh', async () => {
    const gate = createDeferred();
    const state = createLoadRaceState();
    const harness = createLoadRaceHarness({ gate, state });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Scene);

    state.armed = true;
    const slowSelect = harness.app.selectCampaign(PolishConstants.CampaignId.Second);
    await waitUntil(() => state.reached);
    state.down = true;
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    gate.resolve();
    await slowSelect;
    await settleApp();
    assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.CastFailed]);
    assert.deepEqual(listCardNames(drawerEl), []);

    state.down = false;
    await openDrawerTab(harness, PolishConstants.Tab.Scene);
    await openDrawerTab(harness, PolishConstants.Tab.Cast);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.BetaName, PolishConstants.Text.Betty]);
    assert.equal(readSectionTitle(drawerEl), PolishConstants.Heading.CastTwo);
  });

  it('does not call the cast failed when the load fails at findings while its cast refresh is still open', async () => {
    const gate = createDeferred();
    const state = createLoadRaceState();
    const harness = createLoadRaceHarness({ gate, state });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);

    state.armed = true;
    const slowSelect = harness.app.selectCampaign(PolishConstants.CampaignId.Second);
    await waitUntil(() => state.reached);
    state.holdCast = true;
    void harness.shell.querySelector(PolishConstants.Id.ScenePill).dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.castHeld);
    state.findingsDown = true;
    gate.resolve();
    await slowSelect;
    await settleApp();

    assert.equal(readBannerText(harness), PolishConstants.Message.FindingsDown);
    assert.equal(drawerEl.textContent.includes(PolishConstants.Message.CastFailed), false);
    assert.equal(drawerEl.textContent.includes(PolishConstants.Message.CastLoading), true);

    state.castGate.resolve();
    await settleApp();
    assert.equal(findSectionTitle(drawerEl, PolishConstants.Heading.CastPresence), `${PolishConstants.Heading.CastPresence} (2)`);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.BetaName, PolishConstants.Text.Betty]);
  });
});

describe('Include archived after a dropped reload and the lists after a superseded Load more (fake network)', () => {
  const liveCast = buildNumberedCast(PolishConstants.SceneCastSize);
  const goneCharacter = buildPolishCharacter(PolishConstants.Names.CharAnn, PolishConstants.Text.GoneName, { archived: true });

  for (const refreshDown of [true, false]) {
    it(`puts the checkbox and the list back when the reload is dropped behind a superseding refresh that ${refreshDown ? 'fails' : 'succeeds'}`, async () => {
      const state = { down: false, reloadGate: createDeferred(), reloadHeld: false };
      const harness = createBrowserHarness({
        castItems: liveCast,
        routeOverride: async (record) => {
          if (record.method !== PolishConstants.Http.Get || record.path !== PolishConstants.Path.FirstCharacters) {
            return null;
          }
          const includesArchived = record.search.get(PolishConstants.Query.IncludeArchived) === PolishConstants.Flag.True;
          if (includesArchived && record.search.get(PolishConstants.Query.Limit) === PolishConstants.Limit.Page) {
            state.reloadHeld = true;
            await state.reloadGate.promise;
            return jsonAnswer(buildCastPage([...liveCast.slice(0, 25), goneCharacter], { total: PolishConstants.SceneCastSize + 1 }));
          }
          if (state.down) {
            return { status: 500, body: { error: PolishConstants.Message.CastDown } };
          }
          if (record.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First) {
            return jsonAnswer(buildCastPage(liveCast.slice(25), { total: PolishConstants.SceneCastSize }));
          }
          if (record.search.get(PolishConstants.Query.Limit) === PolishConstants.Limit.Scene) {
            return jsonAnswer(buildCastPage(liveCast));
          }
          return jsonAnswer(buildCastPage(liveCast.slice(0, 25), { total: PolishConstants.SceneCastSize, nextCursor: PolishConstants.Cursor.First }));
        },
      });
      await harness.app.init();
      const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
      await openDrawerTab(harness, PolishConstants.Tab.Cast);
      const namesBefore = listCardNames(drawerEl);

      const checkbox = drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`);
      checkbox.checked = true;
      const pendingReload = checkbox.dispatchEvent(PolishConstants.Event.Change);
      await waitUntil(() => state.reloadHeld);
      state.down = refreshDown;
      await openDrawerTab(harness, PolishConstants.Tab.Scene);
      await openDrawerTab(harness, PolishConstants.Tab.Cast);
      state.reloadGate.resolve();
      await pendingReload;
      state.down = false;

      assert.equal(drawerEl.querySelector(`#${PolishConstants.Id.IncludeArchived}`).checked, false);
      assert.deepEqual(listCardNames(drawerEl), namesBefore);
      await buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
      const moreRequest = harness.requests.find((request) => request.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First);
      assert.equal(moreRequest.search.get(PolishConstants.Query.IncludeArchived), PolishConstants.Flag.False);
      assert.equal(listCardNames(drawerEl).length, PolishConstants.SceneCastSize);
    });
  }

  /**
   * @param {number} count
   * @returns {Array<object>}
   */
  function buildFindings(count) {
    return [...Array(count).keys()].map((index) => ({
      id: `finding-${index}`,
      kind: FindingKind.SecretLeak,
      subjectName: null,
      speakerCharacterId: null,
      factId: null,
      summary: `Finding ${String(index).padStart(2, '0')}`,
    }));
  }

  /**
   * @param {{state: {moreGate: {promise: Promise<unknown>}, moreHeld: boolean, down: boolean, refreshHold: boolean, refreshHeld: boolean, refreshGate: {promise: Promise<unknown>}}, findings: Array<object>}} options
   * @returns {object}
   * @throws {TypeError}
   */
  function createFindingsHarness({ state, findings }) {
    return createBrowserHarness({
      routeOverride: async (record) => {
        if (record.method !== PolishConstants.Http.Get || !record.path.endsWith(PolishConstants.Path.FindingsSuffix)) {
          return null;
        }
        if (record.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First) {
          state.moreHeld = true;
          await state.moreGate.promise;
          return jsonAnswer(buildCastPage(findings.slice(25), { total: findings.length }));
        }
        if (state.down) {
          return { status: 500, body: { error: PolishConstants.Message.FindingsDown } };
        }
        if (state.refreshHold) {
          state.refreshHeld = true;
          await state.refreshGate.promise;
          return jsonAnswer(buildCastPage([...buildFindings(1).map((item) => ({ ...item, id: PolishConstants.Names.FindingNew, summary: PolishConstants.Text.NewFinding })), ...findings.slice(0, 25)], { total: findings.length + 1, nextCursor: PolishConstants.Cursor.First }));
        }
        return jsonAnswer(buildCastPage(findings.slice(0, 25), { total: findings.length, nextCursor: PolishConstants.Cursor.First }));
      },
    });
  }

  /**
   * @returns {{moreGate: {promise: Promise<unknown>, resolve: Function}, moreHeld: boolean, down: boolean, refreshHold: boolean, refreshHeld: boolean, refreshGate: {promise: Promise<unknown>, resolve: Function}}}
   */
  function createFindingsState() {
    return { moreGate: createDeferred(), moreHeld: false, down: false, refreshHold: false, refreshHeld: false, refreshGate: createDeferred() };
  }

  it('appends a Load more page of findings that was open while a newer refresh failed, and keeps the pager usable', async () => {
    const state = createFindingsState();
    const harness = createFindingsHarness({ state, findings: buildFindings(PolishConstants.SceneCastSize) });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Findings);
    const pendingMore = buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.moreHeld);

    state.down = true;
    await openDrawerTab(harness, PolishConstants.Tab.Findings);
    state.moreGate.resolve();
    await pendingMore;
    await settleApp();

    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.ItemCard).length, PolishConstants.SceneCastSize);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Loading).length, 0);
  });

  it('lets a findings refresh that was open when Load more was clicked land, with the badge in agreement', async () => {
    const state = createFindingsState();
    state.moreGate.resolve();
    const harness = createFindingsHarness({ state, findings: buildFindings(PolishConstants.SceneCastSize) });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Findings);

    state.refreshHold = true;
    void drawerEl.querySelector(`#${PolishConstants.Id.TabPrefix}${PolishConstants.Tab.Findings}`).dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.refreshHeld);
    await buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    state.refreshGate.resolve();
    await settleApp();

    assert.equal(listCardNames(drawerEl).includes(PolishConstants.Text.NewFinding), true);
    assert.equal(harness.shell.querySelector(PolishConstants.Id.FindingsBadge).textContent, String(PolishConstants.SceneCastSize + 1));
  });

  it('appends a Load more page of memory that was open while a newer refresh failed', async () => {
    const subjects = buildNumberedCast(PolishConstants.SceneCastSize).map((character) => ({ label: character.name, kind: PolishConstants.Names.SubjectKind }));
    const state = { moreGate: createDeferred(), moreHeld: false, down: false };
    const harness = createBrowserHarness({
      routeOverride: async (record) => {
        if (record.method !== PolishConstants.Http.Get || !record.path.endsWith(PolishConstants.Path.MemorySuffix) || record.search.get(PolishConstants.Query.Section) === PolishConstants.Section.Rulings) {
          return null;
        }
        const base = { section: PolishConstants.Section.Subjects, dirty: false, lastTurnSeq: 0, turnsSinceScribe: 0, counts: { subjects: PolishConstants.SceneCastSize, facts: 0, relations: 0, threads: 0, rulings: 0 } };
        if (record.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First) {
          state.moreHeld = true;
          await state.moreGate.promise;
          return jsonAnswer({ ...base, ...buildCastPage(subjects.slice(25), { total: PolishConstants.SceneCastSize }) });
        }
        if (state.down) {
          return { status: 500, body: { error: PolishConstants.Message.MemoryDown } };
        }
        return jsonAnswer({ ...base, ...buildCastPage(subjects.slice(0, 25), { total: PolishConstants.SceneCastSize, nextCursor: PolishConstants.Cursor.First }) });
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Memory);
    const pendingMore = buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.moreHeld);

    state.down = true;
    await openDrawerTab(harness, PolishConstants.Tab.Memory);
    state.moreGate.resolve();
    await pendingMore;
    await settleApp();

    assert.equal(drawerEl.querySelector(PolishConstants.Selector.PagerFooter).textContent, `Showing ${PolishConstants.SceneCastSize} of ${PolishConstants.SceneCastSize}`);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Loading).length, 0);
  });
});

describe('Scene cast order while the Scene tab refresh is open (fake network)', () => {
  it('keeps the clicked card last when the Scene tab cast refresh lands after the click', async () => {
    const state = { hold: false, held: false, gate: createDeferred() };
    const cast = buildNumberedCast(PolishConstants.SceneCastSize);
    const harness = createBrowserHarness({
      castItems: cast,
      campaignPatchHandler: (request) => ({ status: 200, body: { ...BrowserCampaign, sceneState: request.body.sceneState } }),
      routeOverride: async (record) => {
        if (state.hold && record.method === PolishConstants.Http.Get && record.path === PolishConstants.Path.FirstCharacters) {
          state.held = true;
          await state.gate.promise;
        }
        return null;
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Cast);

    state.hold = true;
    void drawerEl.querySelector(`#${PolishConstants.Id.TabPrefix}${PolishConstants.Tab.Scene}`).dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.held);
    state.hold = false;
    const pill = drawerEl.querySelector(`#${PolishConstants.Id.PresencePrefix}${PolishConstants.Names.CharLast}-${PolishConstants.Mode.Present}`);
    await pill.dispatchEvent(PolishConstants.Event.Click);
    assert.equal(listCardNames(drawerEl).at(-1), PolishConstants.Text.LastName);

    state.gate.resolve();
    await settleApp();
    assert.equal(listCardNames(drawerEl).at(-1), PolishConstants.Text.LastName);
    assert.equal(drawerEl.querySelectorAll(PolishConstants.Selector.ItemCard).length, PolishConstants.SceneCastSize);
  });
});

describe('Malformed load, memory sections, Add Character during a load and the emptied cast page', () => {
  for (const prepTab of [PolishConstants.Tab.Scene, PolishConstants.Tab.Cast]) {
    it(`says Cast could not be loaded. on the ${prepTab} tab when the new campaign's turns answer is malformed`, async () => {
      const gate = createDeferred();
      const state = createLoadRaceState();
      const harness = createLoadRaceHarness({ gate, state });
      await harness.app.init();
      const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
      await openDrawerTab(harness, prepTab);

      state.malformedTurns = true;
      await harness.app.selectCampaign(PolishConstants.CampaignId.Second);
      await settleApp();

      assert.notEqual(readBannerText(harness), '');
      assert.equal(harness.shell.querySelector(PolishConstants.Id.GlobalBanner).classList.contains(PolishConstants.Banner.Danger), true);
      assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), [PolishConstants.Message.CastFailed]);
      assert.equal(drawerEl.textContent.includes(PolishConstants.Message.CastLoading), false);
    });
  }

  it('drops a Subjects memory answer that lands after the player moved to Facts', async () => {
    const state = { hold: false, held: false, gate: createDeferred() };
    const harness = createBrowserHarness({
      routeOverride: async (record) => {
        if (record.method !== PolishConstants.Http.Get || !record.path.endsWith(PolishConstants.Path.MemorySuffix) || record.search.get(PolishConstants.Query.Section) === PolishConstants.Section.Rulings) {
          return null;
        }
        const section = record.search.get(PolishConstants.Query.Section);
        const base = { dirty: false, lastTurnSeq: 0, turnsSinceScribe: 0, counts: { subjects: 0, facts: 1, relations: 0, threads: 0, rulings: 0 }, nextCursor: null };
        if (section === PolishConstants.Section.Facts) {
          const fact = {
            id: PolishConstants.Names.FactId,
            subjectLabel: PolishConstants.Names.FactSubject,
            category: PolishConstants.Names.FactCategory,
            text: PolishConstants.Names.FactText,
            hidden: false,
            pinned: false,
            knownByLabels: [],
          };
          return jsonAnswer({ ...base, section, items: [fact], total: 1 });
        }
        if (state.hold) {
          state.held = true;
          await state.gate.promise;
        }
        return jsonAnswer({ ...base, section, items: [], total: 0 });
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Memory);

    state.hold = true;
    void drawerEl.querySelector(`#${PolishConstants.Id.TabPrefix}${PolishConstants.Tab.Memory}`).dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.held);
    await buttonsLabelled(drawerEl, PolishConstants.Names.FactsPill)[0].dispatchEvent(PolishConstants.Event.Click);
    state.gate.resolve();
    await settleApp();

    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Names.FactsPill)[0].classList.contains(PolishConstants.ActiveClass), true);
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Names.FactTitle]);
    assert.deepEqual(harness.unexpected, []);
  });

  it('delivers the new campaign while an Add Character save starts the cast refresh during its load', async () => {
    const gate = createDeferred();
    const state = createLoadRaceState();
    const harness = createLoadRaceHarness({ gate, state });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Cast);

    state.armed = true;
    const slowSelect = harness.app.selectCampaign(PolishConstants.CampaignId.Second);
    await waitUntil(() => state.reached);
    const modalRoot = harness.shell.querySelector(PolishConstants.Id.ModalRoot);
    await buttonsLabelled(drawerEl, PolishConstants.Label.AddCharacter)[0].dispatchEvent(PolishConstants.Event.Click);
    await typeInto(modalRoot, PolishConstants.Id.CharacterName, PolishConstants.Names.NewbieName);
    await modalRoot.querySelector(PolishConstants.Selector.Form).dispatchEvent(PolishConstants.Event.Submit);
    gate.resolve();
    await slowSelect;
    await settleApp();

    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.BetaName, PolishConstants.Text.Betty, PolishConstants.Names.NewbieName]);
    assert.equal(harness.shell.querySelector(PolishConstants.Id.ChatView).textContent.includes(PolishConstants.Text.BetaLine), true);
    assert.equal(hasSecondCampaignRequest(harness, PolishConstants.Path.FindingsSuffix, null), true);
    assert.equal(hasSecondCampaignRequest(harness, PolishConstants.Path.MemorySuffix, PolishConstants.Section.Subjects), true);
    assert.equal(hasSecondCampaignRequest(harness, PolishConstants.Path.MemorySuffix, PolishConstants.Section.Rulings), true);
    assert.equal(readBannerText(harness), '');
  });

  it('shows no card of the old campaign and the count of an empty page when only the scene cast is delivered after a switch', () => {
    const { drawer, drawerEl } = createPolishDrawerHarness();
    drawer.setTab(PolishConstants.Tab.Cast);
    drawer.setCastPage(buildCastPage([buildPolishCharacter(PolishConstants.Names.CharAlpha, PolishConstants.Text.AlphaName)], { total: 1 }));
    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Text.AlphaName]);

    drawer.setCampaign(buildPolishCampaign({ id: PolishConstants.CampaignId.Second }));
    drawer.setSceneCast([]);
    assert.deepEqual(listCardNames(drawerEl), []);
    assert.equal(readSectionTitle(drawerEl), PolishConstants.Heading.CastEmpty);
  });
});

/**
 * @param {{path: string, method: string, search: URLSearchParams}} record
 * @returns {boolean}
 */
function isSubjectsMemoryRequest(record) {
  return record.method === PolishConstants.Http.Get
    && record.path.endsWith(PolishConstants.Path.MemorySuffix)
    && record.search.get(PolishConstants.Query.Section) !== PolishConstants.Section.Rulings;
}

describe('Memory and findings controls after a dropped answer (fake network)', () => {
  /**
   * @param {number} count
   * @returns {Array<{label: string, kind: string}>}
   */
  function buildSubjects(count) {
    return buildNumberedCast(count).map((character) => ({ label: character.name, kind: PolishConstants.Names.SubjectKind }));
  }

  /**
   * @param {Array<object>} items
   * @param {{total?: number, nextCursor?: string | null}} [options]
   * @returns {object}
   */
  function buildMemoryAnswer(items, { total = items.length, nextCursor = null } = {}) {
    return {
      section: PolishConstants.Section.Subjects,
      dirty: false,
      lastTurnSeq: 0,
      turnsSinceScribe: 0,
      counts: { subjects: total, facts: 0, relations: 0, threads: 0, rulings: 0 },
      ...buildCastPage(items, { total, nextCursor }),
    };
  }

  it('releases Load more when its page is dropped behind a section change that failed', async () => {
    const subjects = buildSubjects(PolishConstants.SceneCastSize);
    const state = { gate: createDeferred(), held: false, moreCalls: 0 };
    const harness = createBrowserHarness({
      routeOverride: async (record) => {
        if (!isSubjectsMemoryRequest(record)) {
          return null;
        }
        if (record.search.get(PolishConstants.Query.Section) === PolishConstants.Section.Facts) {
          return { status: 500, body: { error: PolishConstants.Message.MemoryDown } };
        }
        if (record.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First) {
          state.moreCalls += 1;
          if (state.moreCalls === 1) {
            state.held = true;
            await state.gate.promise;
          }
          return jsonAnswer(buildMemoryAnswer(subjects.slice(25), { total: PolishConstants.SceneCastSize }));
        }
        return jsonAnswer(buildMemoryAnswer(subjects.slice(0, 25), { total: PolishConstants.SceneCastSize, nextCursor: PolishConstants.Cursor.First }));
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Memory);
    const pendingMore = buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.held);

    await buttonsLabelled(drawerEl, PolishConstants.Names.FactsPillEmpty)[0].dispatchEvent(PolishConstants.Event.Click);
    state.gate.resolve();
    await pendingMore;
    await settleApp();

    const loadMoreButton = buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0];
    assert.equal(loadMoreButton.disabled, false);
    await loadMoreButton.dispatchEvent(PolishConstants.Event.Click);
    assert.equal(
      harness.requests.filter((request) => request.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First).length,
      2,
    );
  });

  it('releases the Memory search of the new campaign when a held search of the old campaign is dropped', async () => {
    const state = { gate: createDeferred(), held: false };
    const harness = createBrowserHarness({
      secondCampaign: true,
      routeOverride: async (record) => {
        if (record.method === PolishConstants.Http.Get && record.path === `${PolishConstants.Path.SecondCampaign}${PolishConstants.Path.TurnsSuffix}`) {
          return { status: 500, body: { error: PolishConstants.Message.TurnsExploded } };
        }
        if (isSubjectsMemoryRequest(record) && record.search.get(PolishConstants.Query.Memory) === PolishConstants.Names.ShortQuery) {
          state.held = true;
          await state.gate.promise;
          return jsonAnswer(buildMemoryAnswer([]));
        }
        return null;
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Memory);
    const searchInput = drawerEl.querySelector(PolishConstants.Selector.Input);
    searchInput.value = PolishConstants.Names.ShortQuery;
    await searchInput.dispatchEvent(PolishConstants.Event.Input);
    const pendingSearch = searchInput.parentNode.dispatchEvent(PolishConstants.Event.Submit);
    await waitUntil(() => state.held);

    await harness.app.selectCampaign(PolishConstants.CampaignId.Second);
    state.gate.resolve();
    await pendingSearch;
    await settleApp();

    assert.equal(readBannerText(harness), PolishConstants.Message.TurnsExploded);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Loading).length, 0);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Search)[0].disabled, false);
  });

  it('releases the findings Load more of the new campaign when a held page of the old campaign is dropped', async () => {
    const state = { gate: createDeferred(), held: false };
    const findings = [...Array(PolishConstants.SceneCastSize).keys()].map((index) => ({
      id: `finding-${index}`,
      kind: FindingKind.SecretLeak,
      subjectName: null,
      speakerCharacterId: null,
      factId: null,
      summary: `Finding ${String(index).padStart(2, '0')}`,
    }));
    const harness = createBrowserHarness({
      secondCampaign: true,
      routeOverride: async (record) => {
        if (record.method !== PolishConstants.Http.Get || !record.path.endsWith(PolishConstants.Path.FindingsSuffix)) {
          return null;
        }
        if (record.path.startsWith(PolishConstants.Path.SecondCampaignPrefix)) {
          return { status: 500, body: { error: PolishConstants.Message.FindingsDown } };
        }
        if (record.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First) {
          state.held = true;
          await state.gate.promise;
          return jsonAnswer(buildCastPage(findings.slice(25), { total: PolishConstants.SceneCastSize }));
        }
        return jsonAnswer(buildCastPage(findings.slice(0, 25), { total: PolishConstants.SceneCastSize, nextCursor: PolishConstants.Cursor.First }));
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Findings);
    const pendingMore = buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.held);

    await harness.app.selectCampaign(PolishConstants.CampaignId.Second);
    state.gate.resolve();
    await pendingMore;
    await settleApp();

    assert.equal(readBannerText(harness), PolishConstants.Message.FindingsDown);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Loading).length, 0);
  });

  it('keeps the filtered Memory list when the unfiltered refresh a tab change started lands after the search', async () => {
    const state = { hold: false, held: false, gate: createDeferred() };
    const unfiltered = [PolishConstants.Names.SubjectOne, PolishConstants.Names.SubjectTwo].map((label) => ({ label, kind: PolishConstants.Names.SubjectKind }));
    const harness = createBrowserHarness({
      routeOverride: async (record) => {
        if (!isSubjectsMemoryRequest(record)) {
          return null;
        }
        if (record.search.get(PolishConstants.Query.Memory) === PolishConstants.Names.ShortQuery) {
          return jsonAnswer(buildMemoryAnswer([{ label: PolishConstants.Names.XavierName, kind: PolishConstants.Names.SubjectKind }]));
        }
        if (state.hold) {
          state.held = true;
          await state.gate.promise;
        }
        return jsonAnswer(buildMemoryAnswer(unfiltered));
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Memory);

    state.hold = true;
    void drawerEl.querySelector(`#${PolishConstants.Id.TabPrefix}${PolishConstants.Tab.Memory}`).dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.held);
    const searchInput = drawerEl.querySelector(PolishConstants.Selector.Input);
    searchInput.value = PolishConstants.Names.ShortQuery;
    await searchInput.dispatchEvent(PolishConstants.Event.Input);
    await searchInput.parentNode.dispatchEvent(PolishConstants.Event.Submit);
    state.gate.resolve();
    await settleApp();

    assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Names.XavierTitle]);
    assert.equal(drawerEl.querySelector(PolishConstants.Selector.Input).value, PolishConstants.Names.ShortQuery);
  });
});

describe('Memory releases only its own request, and old Load more failures stay out of the new campaign (fake network)', () => {
  /**
   * @param {string} section
   * @param {Array<object>} items
   * @param {{total?: number, nextCursor?: string | null}} [options]
   * @returns {object}
   */
  function buildSectionAnswer(section, items, { total = items.length, nextCursor = null } = {}) {
    return {
      section,
      dirty: false,
      lastTurnSeq: 0,
      turnsSinceScribe: 0,
      counts: { subjects: PolishConstants.SceneCastSize, facts: PolishConstants.SceneCastSize, relations: 0, threads: 0, rulings: 0 },
      ...buildCastPage(items, { total, nextCursor }),
    };
  }

  /**
   * @param {number} count
   * @returns {Array<object>}
   */
  function buildFacts(count) {
    return [...Array(count).keys()].map((index) => ({
      id: `fact-${index}`,
      subjectLabel: `Fact ${String(index).padStart(2, '0')}`,
      category: PolishConstants.Names.FactCategory,
      text: PolishConstants.Names.FactText,
      hidden: false,
      pinned: false,
      knownByLabels: [],
    }));
  }

  /**
   * @param {object} drawerEl
   * @returns {Array<object>}
   */
  function listPills(drawerEl) {
    return drawerEl.querySelectorAll(PolishConstants.Selector.PillButton);
  }

  for (const isOlderAnswerFailing of [false, true]) {
    it(`keeps Search and the section pills busy and shows no error while a newer search is open when an older answer is dropped (older answer failing: ${isOlderAnswerFailing})`, async () => {
      const gateX = createDeferred();
      const gateY = createDeferred();
      const state = { xCalls: 0, heldX: false, heldY: false };
      const harness = createBrowserHarness({
        routeOverride: async (record) => {
          if (!isSubjectsMemoryRequest(record)) {
            return null;
          }
          const query = record.search.get(PolishConstants.Query.Memory);
          if (query === PolishConstants.Names.ShortQuery) {
            state.xCalls += 1;
            if (state.xCalls === 1) {
              state.heldX = true;
              await gateX.promise;
              if (isOlderAnswerFailing) {
                return { status: 500, body: { error: PolishConstants.Message.SearchXFailed } };
              }
            }
            return jsonAnswer(buildSectionAnswer(PolishConstants.Section.Subjects, [{ label: PolishConstants.Names.XavierName, kind: PolishConstants.Names.SubjectKind }]));
          }
          if (query === PolishConstants.Names.YQuery) {
            state.heldY = true;
            await gateY.promise;
            return jsonAnswer(buildSectionAnswer(PolishConstants.Section.Subjects, [{ label: PolishConstants.Names.YaraName, kind: PolishConstants.Names.SubjectKind }]));
          }
          return jsonAnswer(buildSectionAnswer(PolishConstants.Section.Subjects, []));
        },
      });
      await harness.app.init();
      const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
      await openDrawerTab(harness, PolishConstants.Tab.Memory);

      const firstInput = drawerEl.querySelector(PolishConstants.Selector.Input);
      firstInput.value = PolishConstants.Names.ShortQuery;
      await firstInput.dispatchEvent(PolishConstants.Event.Input);
      const pendingX = firstInput.parentNode.dispatchEvent(PolishConstants.Event.Submit);
      await waitUntil(() => state.heldX);
      await openDrawerTab(harness, PolishConstants.Tab.Memory);

      const secondInput = drawerEl.querySelector(PolishConstants.Selector.Input);
      secondInput.value = PolishConstants.Names.YQuery;
      await secondInput.dispatchEvent(PolishConstants.Event.Input);
      const pendingY = secondInput.parentNode.dispatchEvent(PolishConstants.Event.Submit);
      await waitUntil(() => state.heldY);

      gateX.resolve();
      await pendingX;
      await settleApp();
      assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Loading).length, 1);
      assert.equal(listPills(drawerEl).every((pill) => pill.disabled), true);
      assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), []);

      gateY.resolve();
      await pendingY;
      await settleApp();
      assert.deepEqual(listCardNames(drawerEl), [PolishConstants.Names.YaraTitle]);
      assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Loading).length, 0);
      assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), []);
    });
  }

  it('keeps Load more busy while a newer Load more is open when an older page is dropped, and lists each card once', async () => {
    const gateSubjects = createDeferred();
    const gateFacts = createDeferred();
    const facts = buildFacts(PolishConstants.SceneCastSize);
    const subjects = buildNumberedCast(PolishConstants.SceneCastSize).map((character) => ({ label: character.name, kind: PolishConstants.Names.SubjectKind }));
    const state = { heldSubjects: false, heldFacts: false };
    const harness = createBrowserHarness({
      routeOverride: async (record) => {
        if (!isSubjectsMemoryRequest(record)) {
          return null;
        }
        const isFacts = record.search.get(PolishConstants.Query.Section) === PolishConstants.Section.Facts;
        const isMore = record.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First;
        const items = isFacts ? facts : subjects;
        const section = isFacts ? PolishConstants.Section.Facts : PolishConstants.Section.Subjects;
        if (isMore) {
          if (isFacts) {
            state.heldFacts = true;
            await gateFacts.promise;
          } else {
            state.heldSubjects = true;
            await gateSubjects.promise;
          }
          return jsonAnswer(buildSectionAnswer(section, items.slice(25), { total: PolishConstants.SceneCastSize }));
        }
        return jsonAnswer(buildSectionAnswer(section, items.slice(0, 25), { total: PolishConstants.SceneCastSize, nextCursor: PolishConstants.Cursor.First }));
      },
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
    await openDrawerTab(harness, PolishConstants.Tab.Memory);
    const pendingSubjects = buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.heldSubjects);

    await buttonsLabelled(drawerEl, PolishConstants.Names.FactsPillFull)[0].dispatchEvent(PolishConstants.Event.Click);
    const pendingFacts = buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
    await waitUntil(() => state.heldFacts);

    gateSubjects.resolve();
    await pendingSubjects;
    await settleApp();
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.Loading).length, 1);
    assert.equal(buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore).length, 0);

    gateFacts.resolve();
    await pendingFacts;
    await settleApp();
    const names = listCardNames(drawerEl);
    assert.equal(names.length, PolishConstants.SceneCastSize);
    assert.equal(new Set(names).size, PolishConstants.SceneCastSize);
    assert.equal(drawerEl.querySelector(PolishConstants.Selector.PagerFooter).textContent, `Showing ${PolishConstants.SceneCastSize} of ${PolishConstants.SceneCastSize}`);
  });

  const OldLoadMoreCases = Object.freeze([
    {
      name: PolishConstants.Tab.Findings,
      message: PolishConstants.Message.OldFindingsFailed,
      matches: (record) => record.path.endsWith(PolishConstants.Path.FindingsSuffix),
      buildItems: () => buildFindingsFixture(PolishConstants.SceneCastSize).slice(0, 25),
      buildAnswer: (items) => buildCastPage(items, { total: PolishConstants.SceneCastSize, nextCursor: PolishConstants.Cursor.First }),
    },
    {
      name: PolishConstants.Section.Rulings,
      message: PolishConstants.Message.OldRulingsFailed,
      matches: (record) => record.path.endsWith(PolishConstants.Path.MemorySuffix) && record.search.get(PolishConstants.Query.Section) === PolishConstants.Section.Rulings,
      buildItems: () => buildFacts(PolishConstants.SceneCastSize).slice(0, 25),
      buildAnswer: (items) => buildSectionAnswer(PolishConstants.Section.Rulings, items, { total: PolishConstants.SceneCastSize, nextCursor: PolishConstants.Cursor.First }),
    },
  ]);

  for (const oldCase of OldLoadMoreCases) {
    it(`does not show a late ${oldCase.name} Load more failure of the old campaign in the new campaign`, async () => {
      const gate = createDeferred();
      const state = { held: false };
      const harness = createBrowserHarness({
        secondCampaign: true,
        routeOverride: async (record) => {
          if (record.method !== PolishConstants.Http.Get || !record.path.startsWith(PolishConstants.Path.FirstCampaignPrefix) || !oldCase.matches(record)) {
            return null;
          }
          if (record.search.get(PolishConstants.Query.After) === PolishConstants.Cursor.First) {
            state.held = true;
            await gate.promise;
            return { status: 500, body: { error: oldCase.message } };
          }
          return jsonAnswer(oldCase.buildAnswer(oldCase.buildItems()));
        },
      });
      await harness.app.init();
      const drawerEl = harness.shell.querySelector(PolishConstants.Id.Drawer);
      await openDrawerTab(harness, PolishConstants.Tab.Findings);
      const pendingMore = buttonsLabelled(drawerEl, PolishConstants.Label.LoadMore)[0].dispatchEvent(PolishConstants.Event.Click);
      await waitUntil(() => state.held);

      await harness.app.selectCampaign(PolishConstants.CampaignId.Second);
      gate.resolve();
      await pendingMore;
      await settleApp();

      assert.deepEqual(listAlertTexts(drawerEl, PolishConstants.Class.Danger), []);
      assert.equal(drawerEl.textContent.includes(oldCase.message), false);
    });
  }
});

/**
 * @param {number} count
 * @returns {Array<object>}
 */
function buildFindingsFixture(count) {
  return [...Array(count).keys()].map((index) => ({
    id: `finding-${index}`,
    kind: FindingKind.SecretLeak,
    subjectName: null,
    speakerCharacterId: null,
    factId: null,
    summary: `Finding ${String(index).padStart(2, '0')}`,
  }));
}
