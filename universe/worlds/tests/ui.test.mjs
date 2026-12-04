import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsApp } from '../public/app.mjs';
import { BeatTextFormatter } from '../public/components/BeatTextFormatter.mjs';
import { CampaignBuilderModal } from '../public/components/CampaignBuilderModal.mjs';
import { CampaignModal } from '../public/components/CampaignModal.mjs';
import { CharacterModal } from '../public/components/CharacterModal.mjs';
import { ChatView } from '../public/components/ChatView.mjs';
import { ComposerBar } from '../public/components/ComposerBar.mjs';
import { ConfirmModal } from '../public/components/ConfirmModal.mjs';
import { EncountersTab } from '../public/components/EncountersTab.mjs';
import { GlossaryTab } from '../public/components/GlossaryTab.mjs';
import { InspectorDrawer } from '../public/components/InspectorDrawer.mjs';
import { LorebookSection } from '../public/components/LorebookSection.mjs';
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

const BundledFontFiles = Object.freeze([
  'fonts/OFL.txt',
  'fonts/literata-latin-ext-wght-italic.woff2',
  'fonts/literata-latin-ext-wght-normal.woff2',
  'fonts/literata-latin-wght-italic.woff2',
  'fonts/literata-latin-wght-normal.woff2',
]);

const BinaryFontExtension = '.woff2';

const UnusedApi = Object.freeze({});

const HarnessDefaults = Object.freeze({
  BrainRefreshDebounceMs: 0,
  OkStatus: 200,
  BrainStatusRoute: /^GET \/api\/campaigns\/camp-[12]\/brain$/,
  ZeroBrainStatus: Object.freeze({
    covered: 0,
    pending: 0,
    needsReview: 0,
    running: false,
    modelConfigured: true,
    lastRound: null,
  }),
});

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
  BrainUi: Object.freeze({
    SlotLabels: Object.freeze([
      'Director model',
      'Narrator model',
      'Main character model',
      'Recurring character model',
      'Scribe / Pedant / Muse model',
      'Brain round model',
    ]),
    TurnsLabel: 'Turns a brain round reads in full',
    TurnsError: 'Turns a brain round reads in full must be an integer of at least 10.',
    Blank: '',
    MemoryDb: ':memory:',
    SettingsTab: 'settings',
    DrawerSelector: '#inspector-drawer',
    BackdropSelector: '#drawer-backdrop',
    FormSelector: 'form',
    LabelSelector: 'label',
    Event: Object.freeze({ Input: 'input', Submit: 'submit' }),
    SlotInput: '#settings-model-brainRound',
    TurnsInput: '#settings-brain-round-turns',
    BadTurns: Object.freeze(['', '9', '10.5', '1e2', '-5', '10.0']),
    PaddedTurns: '  10  ',
    TypedModel: 'vendor/model-001',
    StoredModel: 'vendor/model-777',
    StoredTurns: 75,
    MinTurns: 10,
    InputType: 'number',
    Step: '1',
    BrainSlot: 'brainRound',
    OldSlots: Object.freeze(['director', 'composer', 'main', 'recurring', 'scribe']),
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
    #open = false;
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
     * @returns {boolean}
     */
    get open() {
      return this.#open;
    }

    /**
     * @param {boolean} nextOpen
     */
    set open(nextOpen) {
      const isOpen = Boolean(nextOpen);
      if (isOpen === this.#open) {
        return;
      }
      this.#open = isOpen;
      if (this.#tagName === 'DETAILS') {
        queueMicrotask(() => this.dispatchEvent('toggle'));
      }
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
      ['button', 'campaign-builder-btn'],
      ['button', 'edit-campaign-btn'],
      ['button', 'scene-pill'],
      ['span', 'spend-badge'],
      ['span', 'sync-badge'],
      ['button', 'sync-save-btn'],
      ['button', 'inspector-toggle-btn'],
      ['span', 'findings-badge'],
      ['div', 'spend-warning-banner'],
      ['div', 'global-status-banner'],
      ['div', 'approval-banner'],
      ['span', 'approval-banner-text'],
      ['button', 'approval-banner-review'],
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
      brainRound: 'vendor/model-000',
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
      brainRound: 'vendor/model-006',
    },
    sceneStyles: { ...SceneStyle.Defaults },
    publicOdds: 8,
    privateOdds: 30,
    scribeInterval: 1,
    pedantEnabled: true,
    dailyWarnUsd: null,
    maxRepliesPerCharacter: 1,
    replyReserve: 3000,
    brainRoundTurns: 50,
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
 * @param {{brainRefreshDebounceMs?: number, catalogHandler?: (request: object) => Promise<{status: number, body: object}> | {status: number, body: object}, refreshHandler?: (request: object) => Promise<{status: number, body: object}> | {status: number, body: object}, settingsPutHandler?: (request: object) => {status: number, body: object}, campaignPatchHandler?: (request: object) => Promise<{status: number, body: object}> | {status: number, body: object}, characterHandler?: (request: object) => {status: number, body: object}, characterGetHandler?: (request: object) => Promise<{status: number, body: object}> | {status: number, body: object}, castItems?: Array<object>, secondCampaign?: boolean, secondCastItems?: Array<object>, turnsByCampaign?: Record<string, Array<object>> | null, ignoreAbortForModels?: boolean, routeOverride?: ((request: object) => Promise<{status: number, body: object} | null> | {status: number, body: object} | null) | null, ignoreAbortForOverride?: boolean}} [options]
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
  brainRefreshDebounceMs = HarnessDefaults.BrainRefreshDebounceMs,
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
          return typeof overridden.ok === 'boolean' ? overridden : jsonResponse(overridden.status, overridden.body);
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
      if (HarnessDefaults.BrainStatusRoute.test(routeKey)) {
        return jsonResponse(HarnessDefaults.OkStatus, HarnessDefaults.ZeroBrainStatus);
      }
      if (routeKey === 'POST /api/campaigns/camp-1/characters' || routeKey === 'PATCH /api/campaigns/camp-1/characters/char-1') {
        const answer = characterHandler(record);
        return jsonResponse(answer.status, answer.body);
      }
      unexpected.push(routeKey);
      return jsonResponse(404, { error: `Unexpected request ${routeKey}` });
    },
  });

  const app = new WorldsApp({ api, rootElement: shell, documentRef, brainRefreshDebounceMs });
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
    api: UnusedApi,
    onSave: async (payload) => {
      savedPayloads.push(payload);
    },
  });
  modal.open({
    character,
    campaignId: UiConstants.CampaignId.First,
    modelCatalog: catalog,
    onRefreshModels: async () => {},
  });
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
      'components/BrainTab.mjs',
      'components/CampaignBuilderModal.mjs',
      'components/CampaignModal.mjs',
      'components/CharacterModal.mjs',
      'components/ChatView.mjs',
      'components/ComposerBar.mjs',
      'components/ConfirmModal.mjs',
      'components/EncountersTab.mjs',
      'components/ErrorText.mjs',
      'components/FocusKeeper.mjs',
      'components/GlossaryTab.mjs',
      'components/InspectorDrawer.mjs',
      'components/LorebookSection.mjs',
      'components/ModelCatalogView.mjs',
      ...BundledFontFiles,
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
      if (filePath.endsWith(BinaryFontExtension)) {
        continue;
      }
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
      '.composer-bar',
      '.composer-suggestions',
      '.composer-suggestion-chip',
      '.composer-preview',
      '.composer-preview.is-loading',
      '.composer-preview.is-danger',
      '.composer-preview-status',
      '.composer-preview-list',
      '.composer-preview-item',
      '.composer-preview-speaker',
      '.composer-preview-text',
      '.scene-style-meta',
      '.scene-style-status',
      '.settings-styles-section',
      '.settings-style-textarea',
      '.preset-chip-row',
      '.preset-chip',
      '.weighted-group',
      '.weighted-row',
      '.npc-locked-bar',
      '.npc-locked-appearance',
      '.npc-mutable-grid',
      '.builder-card',
      '.builder-layout',
      '.builder-steps',
      '.builder-step-pill',
      '.builder-mode-bar',
      '.builder-summary-desktop',
      '.builder-summary-mobile',
      '.builder-turn-card',
      '.builder-cast-card',
      '.builder-field-row',
      '.builder-confirm-host',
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
    const parsedCssRules = parseCssRules(stylesCss);
    const composerBarCss = parsedCssRules.find((rule) => rule.selector === '.composer-bar');
    const composerSuggestionsCss = parsedCssRules.find((rule) => rule.selector === '.composer-suggestions');
    assert.notEqual(composerBarCss, undefined);
    assert.notEqual(composerSuggestionsCss, undefined);
    assert.ok(composerBarCss.body.includes('position: relative'));
    assert.ok(composerSuggestionsCss.body.includes('position: absolute'));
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

const ComposerUiSuite = Object.freeze({
  Selector: Object.freeze({
    ChatView: '#chat-view',
    ComposerBar: '#composer-bar',
    NarrationToggle: '#composer-narration-toggle',
    NarrationInput: '#composer-narration-input',
    TextInput: '#composer-text-input',
    PreviewToggle: '#composer-preview-toggle',
    Preview: '#composer-preview',
    InlineAlert: '.inline-alert',
    PreviewItem: '.composer-preview-item',
    PreviewSpeaker: '.composer-preview-speaker',
    TurnStreaming: '.turn-streaming',
    TurnCard: '.turn-card',
    BeatSpeaker: '.beat-speaker',
    BeatText: '.beat-text',
    BeatAction: '.beat-action',
    BeatNarration: '.beat-narration',
    TagPill: '.tag-pill',
    Script: 'script',
    Underline: 'u',
    Bold: 'b',
    Button: 'button',
  }),
  Class: Object.freeze({
    IsHidden: 'is-hidden',
    IsLoading: 'is-loading',
    IsWarning: 'is-warning',
    IsDanger: 'is-danger',
  }),
  Attr: Object.freeze({
    AriaExpanded: 'aria-expanded',
    AriaControls: 'aria-controls',
    True: 'true',
    False: 'false',
    PreviewId: 'composer-preview',
  }),
  Event: Object.freeze({
    Click: 'click',
    Input: 'input',
  }),
  Mode: Object.freeze({
    Normal: 'normal',
    Encounter: 'encounter',
  }),
  SpeakerType: Object.freeze({
    Player: 'player',
  }),
  Label: Object.freeze({
    Send: 'Send',
    Stop: 'Stop',
    Encounter: 'Encounter',
    PreviewToggle: 'Preview',
    EmptyPreviewAlert: 'Write a message before previewing.',
    Narrator: 'Narrator',
    NarrationPreview: 'Narration',
    Frost: 'Frost',
    Lize: 'Lize',
    Viola: 'Viola',
    Bartender: 'Bartender',
    WalkOnBartender: 'Walk-on: Bartender',
    AwayViola: 'Viola (away)',
    NarratorModeBadge: 'Narrator mode',
    PreviewLoading: 'Previewing beats...',
    TurnStoppedNotice: 'Turn stopped. No changes were committed.',
    PlaceholderAtColon: '@:',
    PlaceholderAtName: '@Name:',
  }),
  Fixture: Object.freeze({
    FrostId: 'char-frost',
    LizeId: 'char-lize',
    ViolaId: 'char-viola',
    MultiBeatInput: '@: Rain falls.\nHello.\n@Lize: Careful.\n@Viola: Far away.\n@Bartender: Pouring.',
    BeatNarrationText: 'Rain falls.',
    BeatPlayerAsterisks: 'I *wave* hello.',
    BeatLizeText: 'Careful.',
    BeatViolaText: 'Far away.',
    BeatBartenderText: 'Pouring.',
    LiteralTagText: 'I look at her. <narration>Her hair is dyed black.</narration>',
    EncounterLiteralText: '*(Encounter)*',
    XssBoldName: '<b>Bartender</b>',
    XssUnderlineScript: '<u data-probe="1">underlined</u> <script>alert(1)</script>',
    XssBoldText: '<b>bold</b>',
    XssScript: '<script>alert(1)</script>',
    PreviewInputFive: '@: Rain.\nHi.\n@Lize: Hey.\n@Bartender: <script>alert(1)</script>\n@Viola: Away.',
    PreviewShortRain: 'Rain.',
    PreviewShortHi: 'Hi.',
    PreviewShortHey: 'Hey.',
    PreviewShortAway: 'Away.',
    DifferentText: 'Different text',
    FirstDraft: 'First draft',
    SecondDraft: 'Second draft',
    SecondBeatText: 'Second beat',
    StaleFirstBeatText: 'Stale first beat',
    SendImmediateText: 'Send immediately before preview',
    AmbiguousInput: '@Vi: Hello',
    AmbiguousPrefix: 'Ambiguous speaker "Vi"',
    AmbiguousError: 'Ambiguous speaker "Vi" matches multiple entities: Viola, Vivian.',
    PendingCancelText: 'Pending cancel',
    RegenGuardText: 'Regenerate guard',
    LegacyPrefixDraft: '  *Narrator: Rain begins.*',
    AbortPrompt: '@: Abort this narration please.',
    LiteralEyesPrompt: 'I look at her. <narration>Her eyes are green.</narration>',
    AtHerHairPrompt: '@: Her hair is dyed black.',
    PlainNarratorColonPrompt: 'Narrator: It is raining.',
    DraftOne: 'H',
    DraftTwo: 'He',
    EmptyText: '',
    NarrationKey: 'narration',
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    Five: 5,
    Six: 6,
    SettleWaitMs: 40,
    ShortWaitMs: 20,
    AbortPollMs: 10,
    AbortTimeoutMs: 3000,
    PreviewBehaviorNormal: 'normal',
    PreviewBehaviorDeferred: 'deferred',
    PreviewBehaviorError: 'error',
  }),
});

describe('DOM XSS escaping, Screen-Law button order, and interactive workflows', () => {
  it('renders previewBeats and literal text in the pending card without narration tags and without HTML injection', () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const chatContainer = shell.querySelector(ComposerUiSuite.Selector.ChatView);
    const chatView = new ChatView({
      container: chatContainer,
      documentRef: /** @type {Document} */ (documentRef),
      onLoadEarlier: async () => {},
      onRegenerate: async () => {},
      onSaveEdit: async () => {},
      onRequestDelete: () => {},
    });
    chatView.setCampaignActive(true);

    chatView.startStreaming({
      userSpeakerType: ComposerUiSuite.SpeakerType.Player,
      userCharacterId: ComposerUiSuite.Fixture.FrostId,
      userSpeakerName: ComposerUiSuite.Label.Frost,
      userText: ComposerUiSuite.Fixture.MultiBeatInput,
      previewBeats: [
        {
          kind: ComposerBar.BeatKind.Narration,
          speakerName: ComposerUiSuite.Label.Narrator,
          characterId: null,
          text: ComposerUiSuite.Fixture.BeatNarrationText,
        },
        {
          kind: ComposerBar.BeatKind.Player,
          speakerName: ComposerUiSuite.Label.Frost,
          characterId: ComposerUiSuite.Fixture.FrostId,
          text: ComposerUiSuite.Fixture.BeatPlayerAsterisks,
        },
        {
          kind: ComposerBar.BeatKind.Character,
          speakerName: ComposerUiSuite.Label.Lize,
          characterId: ComposerUiSuite.Fixture.LizeId,
          text: ComposerUiSuite.Fixture.BeatLizeText,
        },
        {
          kind: ComposerBar.BeatKind.Absent,
          speakerName: ComposerUiSuite.Label.Viola,
          characterId: ComposerUiSuite.Fixture.ViolaId,
          text: ComposerUiSuite.Fixture.BeatViolaText,
        },
        {
          kind: ComposerBar.BeatKind.WalkOn,
          speakerName: ComposerUiSuite.Label.Bartender,
          characterId: null,
          text: ComposerUiSuite.Fixture.BeatBartenderText,
        },
      ],
    });
    const multiCard = chatContainer.querySelector(ComposerUiSuite.Selector.TurnStreaming);
    assert.deepEqual(
      multiCard.querySelectorAll(ComposerUiSuite.Selector.BeatSpeaker).map((node) => node.textContent),
      [
        ComposerUiSuite.Label.Narrator,
        ComposerUiSuite.Label.Frost,
        ComposerUiSuite.Label.Lize,
        ComposerUiSuite.Label.Viola,
        ComposerUiSuite.Label.Bartender,
      ],
    );
    assert.deepEqual(
      multiCard.querySelectorAll(ComposerUiSuite.Selector.BeatText).map((node) => node.textContent),
      [
        ComposerUiSuite.Fixture.BeatNarrationText,
        ComposerUiSuite.Fixture.BeatPlayerAsterisks,
        ComposerUiSuite.Fixture.BeatLizeText,
        ComposerUiSuite.Fixture.BeatViolaText,
        ComposerUiSuite.Fixture.BeatBartenderText,
      ],
    );
    assert.equal(multiCard.querySelectorAll(ComposerUiSuite.Selector.BeatAction).length, ComposerUiSuite.Fixture.Zero);
    assert.equal(multiCard.querySelectorAll(ComposerUiSuite.Selector.BeatNarration).length, ComposerUiSuite.Fixture.Zero);
    chatView.clearStreaming();

    chatView.startStreaming({
      userSpeakerType: ComposerUiSuite.SpeakerType.Player,
      userSpeakerName: ComposerUiSuite.Label.Frost,
      userText: ComposerUiSuite.Fixture.LiteralTagText,
    });
    const fallbackCard = chatContainer.querySelector(ComposerUiSuite.Selector.TurnStreaming);
    assert.equal(fallbackCard.querySelector(ComposerUiSuite.Selector.BeatSpeaker).textContent, ComposerUiSuite.Label.Frost);
    assert.equal(
      fallbackCard.querySelector(ComposerUiSuite.Selector.BeatText).textContent,
      ComposerUiSuite.Fixture.LiteralTagText,
    );
    assert.equal(fallbackCard.querySelectorAll(ComposerUiSuite.Selector.BeatNarration).length, ComposerUiSuite.Fixture.Zero);
    chatView.clearStreaming();

    chatView.startStreaming({
      mode: ComposerUiSuite.Mode.Encounter,
      userSpeakerType: ComposerUiSuite.SpeakerType.Player,
      userSpeakerName: ComposerUiSuite.Label.Frost,
      userText: ComposerUiSuite.Fixture.EmptyText,
    });
    const encounterCard = chatContainer.querySelector(ComposerUiSuite.Selector.TurnStreaming);
    assert.equal(encounterCard.querySelector(ComposerUiSuite.Selector.BeatSpeaker).textContent, ComposerUiSuite.Label.Frost);
    assert.equal(encounterCard.querySelector(ComposerUiSuite.Selector.BeatText).textContent, ComposerUiSuite.Fixture.EncounterLiteralText);
    chatView.clearStreaming();

    chatView.startStreaming({
      userSpeakerType: ComposerUiSuite.SpeakerType.Player,
      userSpeakerName: ComposerUiSuite.Label.Frost,
      userText: `${ComposerUiSuite.Fixture.XssUnderlineScript} ${ComposerUiSuite.Fixture.XssBoldText}`,
      previewBeats: [
        {
          kind: ComposerBar.BeatKind.WalkOn,
          speakerName: ComposerUiSuite.Fixture.XssBoldName,
          characterId: null,
          text: ComposerUiSuite.Fixture.XssUnderlineScript,
        },
      ],
    });
    assert.equal(chatContainer.querySelectorAll(ComposerUiSuite.Selector.Underline).length, ComposerUiSuite.Fixture.Zero);
    assert.equal(chatContainer.querySelectorAll(ComposerUiSuite.Selector.Script).length, ComposerUiSuite.Fixture.Zero);
    assert.equal(chatContainer.querySelectorAll(ComposerUiSuite.Selector.Bold).length, ComposerUiSuite.Fixture.Zero);
    assert.ok(chatContainer.textContent.includes(ComposerUiSuite.Fixture.XssUnderlineScript));
    assert.ok(chatContainer.textContent.includes(ComposerUiSuite.Fixture.XssScript));
    assert.ok(chatContainer.textContent.includes(ComposerUiSuite.Fixture.XssBoldName));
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

  it('omits legacy narration UI, runs manual Preview toggle without typing requests, drops stale responses, renders beat labels safely, and sends immediately', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const container = shell.querySelector(ComposerUiSuite.Selector.ComposerBar);
    const calls = [];
    const previewRequests = [];
    let previewBehavior = ComposerUiSuite.Fixture.PreviewBehaviorNormal;

    const composer = new ComposerBar({
      container,
      documentRef: /** @type {Document} */ (documentRef),
      onSend: (payload) => {
        calls.push(payload);
      },
      onStop: () => {},
      onPreview: async (text, { signal }) => {
        const entry = { text, signal, deferred: createDeferred() };
        previewRequests.push(entry);
        if (previewBehavior === ComposerUiSuite.Fixture.PreviewBehaviorDeferred) {
          return await awaitUnlessAborted(entry.deferred.promise, signal);
        }
        if (previewBehavior === ComposerUiSuite.Fixture.PreviewBehaviorError) {
          throw new Error(ComposerUiSuite.Fixture.AmbiguousError);
        }
        return {
          mode: ComposerUiSuite.Mode.Normal,
          beats: [
            {
              kind: ComposerBar.BeatKind.Narration,
              speakerName: ComposerUiSuite.Label.Narrator,
              characterId: null,
              text: ComposerUiSuite.Fixture.PreviewShortRain,
            },
            {
              kind: ComposerBar.BeatKind.Player,
              speakerName: ComposerUiSuite.Label.Frost,
              characterId: ComposerUiSuite.Fixture.FrostId,
              text: ComposerUiSuite.Fixture.PreviewShortHi,
            },
            {
              kind: ComposerBar.BeatKind.Character,
              speakerName: ComposerUiSuite.Label.Lize,
              characterId: ComposerUiSuite.Fixture.LizeId,
              text: ComposerUiSuite.Fixture.PreviewShortHey,
            },
            {
              kind: ComposerBar.BeatKind.WalkOn,
              speakerName: ComposerUiSuite.Label.Bartender,
              characterId: null,
              text: ComposerUiSuite.Fixture.XssScript,
            },
            {
              kind: ComposerBar.BeatKind.Absent,
              speakerName: ComposerUiSuite.Label.Viola,
              characterId: ComposerUiSuite.Fixture.ViolaId,
              text: ComposerUiSuite.Fixture.PreviewShortAway,
            },
          ],
        };
      },
    });
    composer.setCampaignActive(true);

    assert.equal(container.querySelector(ComposerUiSuite.Selector.NarrationToggle), null);
    assert.equal(container.querySelector(ComposerUiSuite.Selector.NarrationInput), null);
    assert.equal(container.textContent.includes(ComposerUiSuite.Label.NarratorModeBadge), false);

    const textInput = container.querySelector(ComposerUiSuite.Selector.TextInput);
    const previewToggleBtn = container.querySelector(ComposerUiSuite.Selector.PreviewToggle);
    const previewEl = container.querySelector(ComposerUiSuite.Selector.Preview);
    const alertBox = container.querySelector(ComposerUiSuite.Selector.InlineAlert);
    const sendBtn = container
      .querySelectorAll(ComposerUiSuite.Selector.Button)
      .find((button) => button.textContent === ComposerUiSuite.Label.Send);
    assert.notEqual(previewToggleBtn, null);
    assert.equal(previewToggleBtn.textContent, ComposerUiSuite.Label.PreviewToggle);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.False);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaControls), ComposerUiSuite.Attr.PreviewId);
    assert.equal(previewToggleBtn.disabled, false);
    assert.ok(textInput.placeholder.includes(ComposerUiSuite.Label.PlaceholderAtColon));
    assert.ok(textInput.placeholder.includes(ComposerUiSuite.Label.PlaceholderAtName));
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsHidden), true);

    await previewToggleBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Zero);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsHidden), true);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.False);
    assert.equal(alertBox.classList.contains(ComposerUiSuite.Class.IsWarning), true);
    assert.equal(alertBox.textContent, ComposerUiSuite.Label.EmptyPreviewAlert);

    textInput.value = ComposerUiSuite.Fixture.DraftOne;
    await textInput.dispatchEvent(ComposerUiSuite.Event.Input);
    textInput.value = ComposerUiSuite.Fixture.DraftTwo;
    await textInput.dispatchEvent(ComposerUiSuite.Event.Input);
    textInput.value = ComposerUiSuite.Fixture.PreviewInputFive;
    await textInput.dispatchEvent(ComposerUiSuite.Event.Input);
    await new Promise((resolve) => setTimeout(resolve, ComposerUiSuite.Fixture.SettleWaitMs));
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Zero);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsHidden), true);

    await previewToggleBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.One);
    assert.equal(previewRequests[ComposerUiSuite.Fixture.Zero].text, textInput.value);
    assert.equal(alertBox.classList.contains(ComposerUiSuite.Class.IsHidden), true);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsLoading), false);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.True);
    assert.equal(previewEl.querySelectorAll(ComposerUiSuite.Selector.PreviewItem).length, ComposerUiSuite.Fixture.Five);

    assert.deepEqual(
      previewEl.querySelectorAll(ComposerUiSuite.Selector.PreviewSpeaker).map((node) => node.textContent),
      [
        ComposerUiSuite.Label.NarrationPreview,
        ComposerUiSuite.Label.Frost,
        ComposerUiSuite.Label.Lize,
        ComposerUiSuite.Label.WalkOnBartender,
        ComposerUiSuite.Label.AwayViola,
      ],
    );
    assert.equal(previewEl.querySelectorAll(ComposerUiSuite.Selector.Script).length, ComposerUiSuite.Fixture.Zero);
    assert.ok(previewEl.textContent.includes(ComposerUiSuite.Fixture.XssScript));
    assert.equal(composer.getPreviewForText(textInput.value).length, ComposerUiSuite.Fixture.Five);
    assert.equal(composer.getPreviewForText(ComposerUiSuite.Fixture.DifferentText), null);

    await previewToggleBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.One);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsHidden), true);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.False);
    assert.equal(composer.getPreviewForText(textInput.value), null);

    previewBehavior = ComposerUiSuite.Fixture.PreviewBehaviorDeferred;
    textInput.value = ComposerUiSuite.Fixture.FirstDraft;
    await textInput.dispatchEvent(ComposerUiSuite.Event.Input);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.One);
    const firstPreviewPromise = previewToggleBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Two);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsLoading), true);
    assert.equal(previewEl.textContent, ComposerUiSuite.Label.PreviewLoading);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.True);

    textInput.value = ComposerUiSuite.Fixture.SecondDraft;
    await textInput.dispatchEvent(ComposerUiSuite.Event.Input);
    assert.equal(previewRequests[ComposerUiSuite.Fixture.One].signal.aborted, true);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsHidden), true);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.False);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Two);

    const secondPreviewPromise = previewToggleBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Three);

    previewRequests[ComposerUiSuite.Fixture.Two].deferred.resolve({
      mode: ComposerUiSuite.Mode.Normal,
      beats: [{
        kind: ComposerBar.BeatKind.Player,
        speakerName: ComposerUiSuite.Label.Frost,
        characterId: ComposerUiSuite.Fixture.FrostId,
        text: ComposerUiSuite.Fixture.SecondBeatText,
      }],
    });
    await secondPreviewPromise;
    assert.equal(previewEl.textContent.includes(ComposerUiSuite.Fixture.SecondBeatText), true);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.True);

    previewRequests[ComposerUiSuite.Fixture.One].deferred.resolve({
      mode: ComposerUiSuite.Mode.Normal,
      beats: [{
        kind: ComposerBar.BeatKind.Player,
        speakerName: ComposerUiSuite.Label.Frost,
        characterId: ComposerUiSuite.Fixture.FrostId,
        text: ComposerUiSuite.Fixture.StaleFirstBeatText,
      }],
    });
    await firstPreviewPromise;
    assert.equal(previewEl.textContent.includes(ComposerUiSuite.Fixture.StaleFirstBeatText), false);
    assert.equal(previewEl.textContent.includes(ComposerUiSuite.Fixture.SecondBeatText), true);

    textInput.value = ComposerUiSuite.Fixture.SendImmediateText;
    await textInput.dispatchEvent(ComposerUiSuite.Event.Input);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsHidden), true);
    assert.equal(previewEl.textContent, ComposerUiSuite.Fixture.EmptyText);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.False);
    assert.equal(composer.getPreviewForText(ComposerUiSuite.Fixture.SecondDraft), null);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Three);
    await sendBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(calls.length, ComposerUiSuite.Fixture.One);
    assert.equal(calls[ComposerUiSuite.Fixture.Zero].text, ComposerUiSuite.Fixture.SendImmediateText);
    assert.equal(calls[ComposerUiSuite.Fixture.Zero].mode, ComposerUiSuite.Mode.Normal);
    assert.equal(calls[ComposerUiSuite.Fixture.Zero].oocNudge, null);
    assert.equal(Object.hasOwn(calls[ComposerUiSuite.Fixture.Zero], ComposerUiSuite.Fixture.NarrationKey), false);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsHidden), true);
    await new Promise((resolve) => setTimeout(resolve, ComposerUiSuite.Fixture.SettleWaitMs));
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Three);

    previewBehavior = ComposerUiSuite.Fixture.PreviewBehaviorError;
    textInput.value = ComposerUiSuite.Fixture.AmbiguousInput;
    await textInput.dispatchEvent(ComposerUiSuite.Event.Input);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Three);
    await previewToggleBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Four);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsDanger), true);
    assert.ok(previewEl.textContent.includes(ComposerUiSuite.Fixture.AmbiguousPrefix));
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.True);
    assert.equal(composer.getPreviewForText(ComposerUiSuite.Fixture.AmbiguousInput), null);

    composer.clearDraft();
    assert.equal(textInput.value, ComposerUiSuite.Fixture.EmptyText);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsHidden), true);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.False);

    previewBehavior = ComposerUiSuite.Fixture.PreviewBehaviorDeferred;
    textInput.value = ComposerUiSuite.Fixture.RegenGuardText;
    await textInput.dispatchEvent(ComposerUiSuite.Event.Input);
    const streamingPreviewPromise = previewToggleBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Five);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsLoading), true);
    composer.setStreaming(true);
    assert.equal(previewRequests[ComposerUiSuite.Fixture.Four].signal.aborted, true);
    assert.equal(previewToggleBtn.disabled, true);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsHidden), true);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.False);
    await streamingPreviewPromise;
    composer.setStreaming(false);
    assert.equal(previewToggleBtn.disabled, false);

    textInput.value = ComposerUiSuite.Fixture.PendingCancelText;
    await textInput.dispatchEvent(ComposerUiSuite.Event.Input);
    const inactivePreviewPromise = previewToggleBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(previewRequests.length, ComposerUiSuite.Fixture.Six);
    composer.setCampaignActive(false);
    assert.equal(previewRequests[ComposerUiSuite.Fixture.Five].signal.aborted, true);
    assert.equal(previewToggleBtn.disabled, true);
    assert.equal(previewEl.classList.contains(ComposerUiSuite.Class.IsHidden), true);
    assert.equal(previewToggleBtn.getAttribute(ComposerUiSuite.Attr.AriaExpanded), ComposerUiSuite.Attr.False);
    await inactivePreviewPromise;
  });

  it('enforces ComposerBar modes without Narrator prefix regex, CharacterModal slug rules without scribeSubjectId, and ConfirmModal error recovery', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const composerCalls = [];
    let stopCount = ComposerUiSuite.Fixture.Zero;

    const composer = new ComposerBar({
      container: shell.querySelector(ComposerUiSuite.Selector.ComposerBar),
      documentRef,
      onSend: (payload) => composerCalls.push(payload),
      onStop: () => {
        stopCount += ComposerUiSuite.Fixture.One;
      },
    });
    composer.setCampaignActive(true);
    assert.equal(
      shell.querySelector(ComposerUiSuite.Selector.ComposerBar).querySelector(ComposerUiSuite.Selector.PreviewToggle).disabled,
      true,
    );
    composer.setDraftText(ComposerUiSuite.Fixture.LegacyPrefixDraft);
    assert.equal(shell.querySelector(ComposerUiSuite.Selector.ComposerBar).querySelector(ComposerUiSuite.Selector.TagPill), null);
    assert.equal(composerCalls.length, ComposerUiSuite.Fixture.Zero);

    const buttons = shell.querySelector(ComposerUiSuite.Selector.ComposerBar).querySelectorAll(ComposerUiSuite.Selector.Button);
    const encounterBtn = buttons.find((btn) => btn.textContent === ComposerUiSuite.Label.Encounter);
    const sendBtn = buttons.find((btn) => btn.textContent === ComposerUiSuite.Label.Send);

    await sendBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(composerCalls[ComposerUiSuite.Fixture.Zero].mode, ComposerUiSuite.Mode.Normal);
    assert.equal(composerCalls[ComposerUiSuite.Fixture.Zero].text, ComposerUiSuite.Fixture.LegacyPrefixDraft);
    assert.equal(Object.hasOwn(composerCalls[ComposerUiSuite.Fixture.Zero], ComposerUiSuite.Fixture.NarrationKey), false);

    composer.clearDraft();
    await encounterBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(composerCalls[ComposerUiSuite.Fixture.One].mode, ComposerUiSuite.Mode.Encounter);
    assert.equal(Object.hasOwn(composerCalls[ComposerUiSuite.Fixture.One], ComposerUiSuite.Fixture.NarrationKey), false);

    composer.setStreaming(true);
    assert.equal(sendBtn.textContent, ComposerUiSuite.Label.Stop);
    await sendBtn.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(stopCount, ComposerUiSuite.Fixture.One);

    const modalRoot = shell.querySelector('#modal-root');
    const savedChars = [];
    const charModal = new CharacterModal({
      modalRoot,
      documentRef,
      api: UnusedApi,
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
      ['/components/EncountersTab.mjs', 'application/javascript; charset=utf-8'],
      ['/components/FocusKeeper.mjs', 'application/javascript; charset=utf-8'],
      ['/components/GlossaryTab.mjs', 'application/javascript; charset=utf-8'],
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

    composerInput.value = ComposerUiSuite.Fixture.AbortPrompt;
    await composerInput.dispatchEvent(ComposerUiSuite.Event.Input);
    await sendButton.dispatchEvent(ComposerUiSuite.Event.Click);
    await abortDirectorStartedPromise;
    assert.equal(sendButton.textContent, ComposerUiSuite.Label.Stop);
    const pendingCard = shell.querySelector(ComposerUiSuite.Selector.ChatView).querySelector(ComposerUiSuite.Selector.TurnStreaming);
    assert.equal(pendingCard.querySelector(ComposerUiSuite.Selector.BeatSpeaker).textContent, ComposerUiSuite.Label.Frost);
    assert.equal(pendingCard.querySelector(ComposerUiSuite.Selector.BeatText).textContent, ComposerUiSuite.Fixture.AbortPrompt);
    await sendButton.dispatchEvent(ComposerUiSuite.Event.Click);

    const abortDeadlineMs = Date.now() + ComposerUiSuite.Fixture.AbortTimeoutMs;
    while (Date.now() < abortDeadlineMs && sendButton.textContent !== ComposerUiSuite.Label.Send) {
      await new Promise((resolve) => setTimeout(resolve, ComposerUiSuite.Fixture.AbortPollMs));
    }
    assert.equal(sendButton.textContent, ComposerUiSuite.Label.Send);
    assert.equal(
      shell.querySelector(ComposerUiSuite.Selector.ChatView).querySelectorAll(ComposerUiSuite.Selector.TurnCard).length,
      ComposerUiSuite.Fixture.Two,
    );
    assert.ok(composerBar.textContent.includes(ComposerUiSuite.Label.TurnStoppedNotice));

    composerInput.value = ComposerUiSuite.Fixture.LiteralEyesPrompt;
    await composerInput.dispatchEvent(ComposerUiSuite.Event.Input);
    await sendButton.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(sendButton.textContent, ComposerUiSuite.Label.Stop);
    const pendingText = shell
      .querySelector(ComposerUiSuite.Selector.ChatView)
      .querySelector(ComposerUiSuite.Selector.TurnStreaming)
      .querySelector(ComposerUiSuite.Selector.BeatText);
    assert.equal(pendingText.querySelectorAll(ComposerUiSuite.Selector.BeatNarration).length, ComposerUiSuite.Fixture.Zero);
    assert.equal(pendingText.textContent, ComposerUiSuite.Fixture.LiteralEyesPrompt);
    await sendButton.dispatchEvent(ComposerUiSuite.Event.Click);
    const secondDeadlineMs = Date.now() + ComposerUiSuite.Fixture.AbortTimeoutMs;
    while (Date.now() < secondDeadlineMs && sendButton.textContent !== ComposerUiSuite.Label.Send) {
      await new Promise((resolve) => setTimeout(resolve, ComposerUiSuite.Fixture.AbortPollMs));
    }
    assert.equal(sendButton.textContent, ComposerUiSuite.Label.Send);

    const encounterButton = composerBar
      .querySelectorAll(ComposerUiSuite.Selector.Button)
      .find((button) => button.textContent === ComposerUiSuite.Label.Encounter);
    for (const typed of [ComposerUiSuite.Fixture.EmptyText, ComposerUiSuite.Fixture.AtHerHairPrompt]) {
      composerInput.value = typed;
      await composerInput.dispatchEvent(ComposerUiSuite.Event.Input);
      await encounterButton.dispatchEvent(ComposerUiSuite.Event.Click);
      assert.equal(sendButton.textContent, ComposerUiSuite.Label.Stop);
      const encounterPendingCard = shell
        .querySelector(ComposerUiSuite.Selector.ChatView)
        .querySelector(ComposerUiSuite.Selector.TurnStreaming);
      assert.equal(encounterPendingCard.querySelector(ComposerUiSuite.Selector.BeatSpeaker).textContent, ComposerUiSuite.Label.Frost);
      assert.equal(
        encounterPendingCard.querySelector(ComposerUiSuite.Selector.BeatText).textContent,
        typed === ComposerUiSuite.Fixture.EmptyText
          ? ComposerUiSuite.Fixture.EncounterLiteralText
          : ComposerUiSuite.Fixture.AtHerHairPrompt,
      );
      await sendButton.dispatchEvent(ComposerUiSuite.Event.Click);
      const encounterDeadlineMs = Date.now() + ComposerUiSuite.Fixture.AbortTimeoutMs;
      while (Date.now() < encounterDeadlineMs && sendButton.textContent !== ComposerUiSuite.Label.Send) {
        await new Promise((resolve) => setTimeout(resolve, ComposerUiSuite.Fixture.AbortPollMs));
      }
      assert.equal(sendButton.textContent, ComposerUiSuite.Label.Send);
    }

    composerInput.value = ComposerUiSuite.Fixture.PlainNarratorColonPrompt;
    await composerInput.dispatchEvent(ComposerUiSuite.Event.Input);
    await sendButton.dispatchEvent(ComposerUiSuite.Event.Click);
    assert.equal(sendButton.textContent, ComposerUiSuite.Label.Stop);
    const prefixedCard = shell.querySelector(ComposerUiSuite.Selector.ChatView).querySelector(ComposerUiSuite.Selector.TurnStreaming);
    assert.equal(prefixedCard.querySelector(ComposerUiSuite.Selector.BeatSpeaker).textContent, ComposerUiSuite.Label.Frost);
    assert.equal(prefixedCard.querySelector(ComposerUiSuite.Selector.BeatText).textContent, ComposerUiSuite.Fixture.PlainNarratorColonPrompt);
    await sendButton.dispatchEvent(ComposerUiSuite.Event.Click);
    const prefixedDeadlineMs = Date.now() + ComposerUiSuite.Fixture.AbortTimeoutMs;
    while (Date.now() < prefixedDeadlineMs && sendButton.textContent !== ComposerUiSuite.Label.Send) {
      await new Promise((resolve) => setTimeout(resolve, ComposerUiSuite.Fixture.AbortPollMs));
    }
    assert.equal(sendButton.textContent, ComposerUiSuite.Label.Send);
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
    assert.equal(catalog.getDefaults().composer, 'thedrummer/cydonia-24b-v4.1');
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
    assert.equal(store.getSettings().models.composer, 'thedrummer/cydonia-24b-v4.1');

    const brainUi = UiConstants.BrainUi;
    const fiveFilledStore = new SqliteStore(brainUi.MemoryDb);
    const oldSlotsFilled = Object.fromEntries(brainUi.OldSlots.map((slotKey) => [slotKey, catalog.getDefaults()[slotKey]]));
    fiveFilledStore.updateSettings({ models: oldSlotsFilled });
    assert.equal(WorldsServer.seedDefaultModelsIfEmpty(fiveFilledStore, catalog), false);
    assert.equal(fiveFilledStore.getSettings().models[brainUi.BrainSlot], brainUi.Blank);
    assert.deepEqual(fiveFilledStore.getSettings().models, { ...oldSlotsFilled, [brainUi.BrainSlot]: brainUi.Blank });
    fiveFilledStore.close();

    const onlyBrainStore = new SqliteStore(brainUi.MemoryDb);
    onlyBrainStore.updateSettings({ models: { [brainUi.BrainSlot]: brainUi.TypedModel } });
    assert.equal(WorldsServer.seedDefaultModelsIfEmpty(onlyBrainStore, catalog), false);
    const onlyBrainModels = onlyBrainStore.getSettings().models;
    assert.equal(onlyBrainModels[brainUi.BrainSlot], brainUi.TypedModel);
    for (const slotKey of brainUi.OldSlots) {
      assert.equal(onlyBrainModels[slotKey], brainUi.Blank);
    }
    onlyBrainStore.close();

    store.updateSettings({
      models: Object.fromEntries([...brainUi.OldSlots, brainUi.BrainSlot].map((slotKey) => [slotKey, brainUi.Blank])),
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
    assert.equal(drawerEl.querySelector('#settings-model-composer').value, 'thedrummer/cydonia-24b-v4.1');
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
    assert.equal(savedSettings.models.composer, 'thedrummer/cydonia-24b-v4.1');

    const modalRoot = shell.querySelector('#modal-root');
    const overrideSaves = [];
    const charModal = new CharacterModal({
      modalRoot,
      documentRef,
      api: UnusedApi,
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

  it('renders the seven groups in order with Basics open and every card field as the right control with its label', () => {
    const { modalRoot } = createModalHarness();

    const groups = modalRoot.querySelectorAll('details');
    assert.deepEqual(
      groups.map((group) => group.id),
      ['char-section-basics', 'char-section-appearance', 'char-section-personality', 'char-section-intimacy', 'char-section-voice', 'char-section-role', 'char-section-lorebook'],
    );
    assert.deepEqual(
      groups.map((group) => group.querySelector('summary').textContent),
      ['Basics', 'Appearance', 'Personality', 'Intimacy', 'Voice', 'Role and portrayal', LorebookSuite.Label.SectionTitle],
    );
    assert.deepEqual(groups.map((group) => group.open), [true, false, false, false, false, false, false]);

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
    const characterModal = new CharacterModal({ modalRoot, documentRef, api: UnusedApi, onSave: async () => {} });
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

  it('keeps focus on every Settings drawer button, the header Close, the six tabs, Apply suggested defaults, Clear saved key, Cancel and Save, across each catalog update', () => {
    const tabIds = ['scene', 'cast', 'memory', 'findings', 'brain', 'settings'];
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

  it('shows the Brain round slot last, prefills it when blank, and saves it with the turn number in one patch', async () => {
    const BrainUi = UiConstants.BrainUi;
    const savedPatches = [];
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const drawerEl = shell.querySelector(BrainUi.DrawerSelector);
    const drawer = new InspectorDrawer({
      drawerElement: drawerEl,
      backdropElement: shell.querySelector(BrainUi.BackdropSelector),
      documentRef,
      callbacks: {
        onOpenChange: () => {},
        onTabChange: async () => {},
        onSaveSettings: async (patch) => {
          savedPatches.push(patch);
        },
        onRefreshModels: async () => {},
      },
    });
    const blankBrain = buildBrowserSettings();
    blankBrain.models[BrainUi.BrainSlot] = BrainUi.Blank;
    drawer.setSettings(blankBrain);
    const catalogForBrain = buildCatalog(2);
    drawer.setModelCatalog(catalogForBrain);
    drawer.setTab(BrainUi.SettingsTab);

    const labels = drawerEl.querySelectorAll(BrainUi.LabelSelector).map((label) => label.textContent);
    const slotLabels = BrainUi.SlotLabels.map((slotLabel) => labels.indexOf(slotLabel));
    assert.equal(slotLabels.includes(-1), false);
    assert.deepEqual(slotLabels, slotLabels.toSorted((left, right) => left - right));
    assert.ok(labels.indexOf(BrainUi.TurnsLabel) > labels.indexOf(UiConstants.SettingsText.ReplyReserveLabel));

    assert.equal(drawerEl.querySelector(BrainUi.SlotInput).value, catalogForBrain.defaults[BrainUi.BrainSlot]);
    const turnsInput = drawerEl.querySelector(BrainUi.TurnsInput);
    assert.equal(turnsInput.type, BrainUi.InputType);
    assert.equal(turnsInput.min, String(BrainUi.MinTurns));
    assert.equal(turnsInput.step, BrainUi.Step);
    assert.equal(turnsInput.value, String(blankBrain.brainRoundTurns));

    for (const badTurns of BrainUi.BadTurns) {
      const currentInput = drawerEl.querySelector(BrainUi.TurnsInput);
      currentInput.value = badTurns;
      await currentInput.dispatchEvent(BrainUi.Event.Input);
      await drawerEl.querySelector(BrainUi.FormSelector).dispatchEvent(BrainUi.Event.Submit);
      assert.equal(savedPatches.length, 0, badTurns);
      assert.ok(drawerEl.textContent.includes(BrainUi.TurnsError), badTurns);
      assert.equal(drawerEl.querySelector(BrainUi.TurnsInput).value, badTurns);
    }

    const typedSlot = drawerEl.querySelector(BrainUi.SlotInput);
    typedSlot.value = BrainUi.TypedModel;
    await typedSlot.dispatchEvent(BrainUi.Event.Input);
    const goodInput = drawerEl.querySelector(BrainUi.TurnsInput);
    goodInput.value = BrainUi.PaddedTurns;
    await goodInput.dispatchEvent(BrainUi.Event.Input);
    await drawerEl.querySelector(BrainUi.FormSelector).dispatchEvent(BrainUi.Event.Submit);
    assert.equal(savedPatches.length, 1);
    assert.equal(savedPatches[0].brainRoundTurns, BrainUi.MinTurns);
    assert.equal(savedPatches[0].models[BrainUi.BrainSlot], BrainUi.TypedModel);
    assert.equal(savedPatches[0].models.director, blankBrain.models.director);
  });

  it('shows a stored Brain round model and turn number, and a Save that touches neither sends both unchanged', async () => {
    const BrainUi = UiConstants.BrainUi;
    const savedPatches = [];
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const drawerEl = shell.querySelector(BrainUi.DrawerSelector);
    const drawer = new InspectorDrawer({
      drawerElement: drawerEl,
      backdropElement: shell.querySelector(BrainUi.BackdropSelector),
      documentRef,
      callbacks: {
        onOpenChange: () => {},
        onTabChange: async () => {},
        onSaveSettings: async (patch) => {
          savedPatches.push(patch);
        },
        onRefreshModels: async () => {},
      },
    });
    const storedSettings = buildBrowserSettings();
    storedSettings.models[BrainUi.BrainSlot] = BrainUi.StoredModel;
    storedSettings.brainRoundTurns = BrainUi.StoredTurns;
    const storedCatalog = buildCatalog(2);
    drawer.setSettings(storedSettings);
    drawer.setModelCatalog(storedCatalog);
    drawer.setTab(BrainUi.SettingsTab);

    assert.notEqual(BrainUi.StoredModel, storedCatalog.defaults[BrainUi.BrainSlot]);
    assert.equal(drawerEl.querySelector(BrainUi.SlotInput).value, BrainUi.StoredModel);
    assert.equal(drawerEl.querySelector(BrainUi.TurnsInput).value, String(BrainUi.StoredTurns));

    await drawerEl.querySelector(BrainUi.FormSelector).dispatchEvent(BrainUi.Event.Submit);
    assert.equal(savedPatches.length, 1);
    assert.equal(savedPatches[0].models[BrainUi.BrainSlot], BrainUi.StoredModel);
    assert.equal(savedPatches[0].brainRoundTurns, BrainUi.StoredTurns);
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

const LorebookSuite = Object.freeze({
  PageSize: 25,
  CampaignId: UiConstants.CampaignId.First,
  CharacterId: 'char-1',
  OtherCharacterId: 'char-2',
  SavedCharacterId: 'char-9',
  SectionId: 'char-section-lorebook',
  ApiRoot: '/api/campaigns/camp-1/characters/',
  EntriesSegment: '/entries',
  RoutePattern: /^\/api\/campaigns\/camp-1\/characters\/([^/]+)\/entries(?:\/([^/]+)(?:\/(retire|restore|keep|history))?)?$/,
  Method: Object.freeze({ Get: 'GET', Post: 'POST', Patch: 'PATCH' }),
  Event: Object.freeze({
    Click: 'click',
    Input: 'input',
    Change: 'change',
    Toggle: 'toggle',
    Keydown: 'keydown',
    Submit: 'submit',
  }),
  Key: Object.freeze({ Enter: 'Enter', Escape: 'Escape' }),
  State: Object.freeze({ Current: 'current', Retired: 'retired', Replaced: 'replaced' }),
  Author: Object.freeze({ Operator: 'operator', Round: 'round' }),
  Param: Object.freeze({ State: 'state', Limit: 'limit', After: 'after' }),
  Action: Object.freeze({ Retire: '/retire', Restore: '/restore', History: '/history' }),
  Kind: Object.freeze({
    Direction: 'direction',
    Status: 'status',
    Relationship: 'relationship',
    Want: 'want',
    Belief: 'belief',
    Like: 'like',
    Dislike: 'dislike',
    SexualPreference: 'sexual_preference',
    Trait: 'trait',
    Habit: 'habit',
    Ability: 'ability',
    Other: 'other',
  }),
  KindOrder: Object.freeze([
    'direction',
    'status',
    'relationship',
    'want',
    'belief',
    'like',
    'dislike',
    'sexual_preference',
    'trait',
    'habit',
    'ability',
    'other',
  ]),
  KindLabels: Object.freeze([
    'Direction',
    'Status',
    'Relationship',
    'Want',
    'Belief',
    'Like',
    'Dislike',
    'Sexual preference',
    'Trait',
    'Habit',
    'Ability',
    'Other',
  ]),
  Id: Object.freeze({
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
    WindowSave: 'char-modal-save',
    WindowCancel: 'char-modal-cancel',
    PlayerCheckbox: 'char-player-checkbox',
    NameInput: 'char-name-input',
    ExampleAdd: 'char-example-add',
    VoiceSection: 'char-section-voice',
    VoiceSummary: 'char-section-voice-summary',
    Summary: 'lorebook-summary',
  }),
  Selector: Object.freeze({
    Form: 'form',
    Footer: '.modal-footer',
    ModalRoot: '#modal-root',
    Drawer: '#inspector-drawer',
    DrawerToggle: '#inspector-toggle-btn',
  }),
  CastTab: 'Cast',
  AboutField: 'about',
  Route: Object.freeze({ Retire: 'retire', Restore: 'restore', History: 'history' }),
  Label: Object.freeze({
    Unsaved: 'Save the character first, then add entries.',
    Loading: 'Loading entries...',
    Retry: 'Retry',
    AddEntry: 'Add entry',
    KindField: 'Kind',
    PersonField: 'Person',
    TextField: 'Text',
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
    RelationshipPrefix: 'Relationship with ',
    EmptyCurrent: 'No entries yet.',
    EmptyRetired: 'No retired entries.',
    TextRequired: 'Text is required.',
    PersonRequired: 'Person is required for a relationship.',
    You: 'You',
    Brain: 'Brain',
    RequiredMarker: '*',
    ShowingTemplate: 'Showing {shown} of {total}',
    RetiredTemplate: 'Retired ({total})',
    ShowingExample: 'Showing 25 of 61',
    RetiredExample: 'Retired (2)',
    SectionTitle: 'Lorebook',
    EmptyHistory: 'No earlier versions.',
    RefreshFailed: 'The list could not be refreshed.',
  }),
  Message: Object.freeze({
    ListFailed: 'The entry list is unavailable.',
    BadText: 'text must be 1 to 500 characters.',
    StatusTaken: 'Maya already has a status entry. Edit that one.',
    NotCurrent: 'This entry is not current.',
    NotFound: 'Not found.',
    TurnRunning: 'A turn is running.',
    Offline: 'Network is down.',
    Warning: 'The save finished with a warning.',
    CallbackFailed: 'The change callback failed.',
  }),
  Css: Object.freeze({
    Card: '.item-card',
    Title: '.item-title',
    Copy: '.item-copy',
    Pill: '.tag-pill',
    Meta: '.item-meta',
    Pager: '.pager-footer',
    List: '.lorebook-list',
    Form: '.lorebook-form',
    Alert: '.inline-alert',
    Danger: 'is-danger',
    Loading: 'is-loading',
    RequiredMarker: '.required-marker',
    History: '.lorebook-history',
    HistoryItem: '.lorebook-history-item',
    Details: 'details',
    Summary: 'summary',
    Option: 'option',
    Label: 'label',
    Button: 'button',
    Input: 'input',
    ModalBackdrop: '.modal-backdrop',
  }),
  Attribute: Object.freeze({
    Expanded: 'aria-expanded',
    AriaRequired: 'aria-required',
    For: 'for',
    True: 'true',
    False: 'false',
  }),
  Text: Object.freeze({
    Typed: 'Half-typed words',
    TypedPerson: 'Frost',
    Added: 'Wants the harbour lights back.',
    Edited: 'Green pepper, mostly.',
    DirectionText: 'Never turns on Frost.',
    RelationshipText: 'In love.',
    LikeText: 'Green pepper.',
    WantText: 'Old want.',
    TraitText: 'Old trait.',
    PartnerName: 'Frost',
    SavedName: 'Zed',
    SavedSlug: 'zed',
    OtherName: 'Nia',
    OtherSlug: 'nia',
    OtherEntry: 'Nia keeps a ledger.',
    NumberedPrefix: 'Numbered ',
    VersionPrefix: 'Version ',
    CsrfToken: 'lorebook-test-csrf',
    NewestVersionDay: '2026-11-30',
  }),
  PagerPattern: /^Showing (\d+) of (\d+)$/,
  RetiredPattern: /^Retired \((\d+)\)$/,
  Token: Object.freeze({ Shown: '{shown}', Total: '{total}' }),
  EntryId: Object.freeze({
    Direction: 'e-dir',
    Relationship: 'e-rel',
    Like: 'e-like',
    Status: 'e-status',
    RetiredWant: 'r-want',
    RetiredTrait: 'r-trait',
    VersionHead: 'v-head',
    Other: 'o-1',
    Saved: 's-1',
    NumberedPrefix: 'n',
    RetiredNumberedPrefix: 'r',
    VersionPrefix: 'v',
    CreatedPrefix: 'created',
    EditedPrefix: 'edited',
  }),
  LateRow: 28,
  LastRow: 29,
  RetiredRow: 27,
  BeyondTotal: 61,
  SixtyRows: 60,
  Year: 2026,
  MonthIndex: 10,
  Noon: 12,
  Host: 'http://worlds.example',
  NoSuffix: '',
  CursorSeparator: ':',
  Tz: Object.freeze({ Name: 'America/New_York', Stamp: '2026-11-21T02:00:00.000Z', Day: '2026-11-20' }),
  EntryDefaults: Object.freeze({
    characterId: 'char-1',
    aboutName: null,
    author: 'operator',
    state: 'current',
    needsReview: false,
    hasHistory: false,
    replacesEntryId: null,
    createdAt: '2026-11-20T10:00:00.000Z',
  }),
  PlayerOverrides: Object.freeze({ isPlayer: true }),
  PagedCount: 30,
  CreatedStatus: 201,
  Status: Object.freeze({ Ok: 200, BadRequest: 400, NotFound: 404, Conflict: 409, ServerError: 500 }),
});

const LorebookFailures = Object.freeze([
  Object.freeze({ name: 'a bad input answer', status: LorebookSuite.Status.BadRequest, message: LorebookSuite.Message.BadText }),
  Object.freeze({ name: 'a conflict answer', status: LorebookSuite.Status.Conflict, message: LorebookSuite.Message.TurnRunning }),
  Object.freeze({ name: 'a not found answer', status: LorebookSuite.Status.NotFound, message: LorebookSuite.Message.NotFound }),
  Object.freeze({ name: 'a network failure', status: null, message: LorebookSuite.Message.Offline }),
]);

/**
 * @param {Partial<object>} fields
 * @returns {object}
 */
function buildLorebookEntry(fields) {
  return { ...LorebookSuite.EntryDefaults, ...fields };
}

/**
 * @returns {Array<object>}
 */
function buildStandardEntries() {
  return [
    buildLorebookEntry({ id: LorebookSuite.EntryId.Direction, kind: LorebookSuite.Kind.Direction, text: LorebookSuite.Text.DirectionText, position: 1 }),
    buildLorebookEntry({
      id: LorebookSuite.EntryId.Relationship,
      kind: LorebookSuite.Kind.Relationship,
      aboutName: LorebookSuite.Text.PartnerName,
      text: LorebookSuite.Text.RelationshipText,
      author: LorebookSuite.Author.Round,
      needsReview: true,
      hasHistory: true,
      position: 2,
    }),
    buildLorebookEntry({
      id: LorebookSuite.EntryId.Like,
      kind: LorebookSuite.Kind.Like,
      text: LorebookSuite.Text.LikeText,
      author: LorebookSuite.Author.Round,
      position: 3,
    }),
    buildLorebookEntry({
      id: LorebookSuite.EntryId.RetiredWant,
      kind: LorebookSuite.Kind.Want,
      text: LorebookSuite.Text.WantText,
      state: LorebookSuite.State.Retired,
      position: 4,
    }),
    buildLorebookEntry({
      id: LorebookSuite.EntryId.RetiredTrait,
      kind: LorebookSuite.Kind.Trait,
      text: LorebookSuite.Text.TraitText,
      state: LorebookSuite.State.Retired,
      position: 5,
    }),
  ];
}

/**
 * @param {string} idPrefix
 * @param {number} index
 * @returns {string}
 */
function buildNumberedId(idPrefix, index) {
  return `${idPrefix}-${index}`;
}

/**
 * @param {number} shown
 * @param {number} total
 * @returns {string}
 */
function formatShowing(shown, total) {
  return LorebookSuite.Label.ShowingTemplate
    .replace(LorebookSuite.Token.Shown, String(shown))
    .replace(LorebookSuite.Token.Total, String(total));
}

/**
 * @param {number} total
 * @returns {string}
 */
function formatRetired(total) {
  return LorebookSuite.Label.RetiredTemplate.replace(LorebookSuite.Token.Total, String(total));
}

/**
 * @param {number} count
 * @param {{state?: string, idPrefix?: string, kind?: string}} [options]
 * @returns {Array<object>}
 */
function buildNumberedEntries(
  count,
  { state = LorebookSuite.State.Current, idPrefix = LorebookSuite.EntryId.NumberedPrefix, kind = LorebookSuite.Kind.Want } = {},
) {
  return [...Array(count).keys()].map((index) => buildLorebookEntry({
    id: buildNumberedId(idPrefix, index),
    kind,
    text: `${LorebookSuite.Text.NumberedPrefix}${idPrefix} ${index}`,
    state,
    position: index + 1,
  }));
}

/**
 * @param {number} count
 * @returns {Array<object>}
 */
function buildVersionChain(count) {
  const chain = [...Array(count).keys()].map((index) => buildLorebookEntry({
    id: buildNumberedId(LorebookSuite.EntryId.VersionPrefix, index),
    kind: LorebookSuite.Kind.Want,
    text: `${LorebookSuite.Text.VersionPrefix}${index}`,
    state: LorebookSuite.State.Replaced,
    replacesEntryId: index === 0 ? null : buildNumberedId(LorebookSuite.EntryId.VersionPrefix, index - 1),
    hasHistory: index > 0,
    position: 1,
    createdAt: new Date(LorebookSuite.Year, LorebookSuite.MonthIndex, index + 1, LorebookSuite.Noon).toISOString(),
  }));
  chain.push(buildLorebookEntry({
    id: LorebookSuite.EntryId.VersionHead,
    kind: LorebookSuite.Kind.Want,
    text: `${LorebookSuite.Text.VersionPrefix}${count}`,
    replacesEntryId: buildNumberedId(LorebookSuite.EntryId.VersionPrefix, count - 1),
    hasHistory: true,
    position: 1,
  }));
  return chain;
}

/**
 * @param {{entries?: Array<object>}} [options]
 * @returns {{rows: Array<object>, requests: Array<object>, handle: (record: object) => Promise<{status: number, body: object}>, hold: (matches: (record: object) => boolean) => {reached: object, release: () => void}, failNext: (matches: (record: object) => boolean, failure: {status: number, message: string}) => void, failNetworkNext: (matches: (record: object) => boolean, message: string) => void, failAlways: (matches: (record: object) => boolean, failure: {status: number, message: string}) => void, answerNext: (matches: (record: object) => boolean, answer: {status: number, body: unknown}, isHeld: boolean) => {reached: object, release: () => void}}}
 */
function createEntryServer({ entries = [] } = {}) {
  const rows = entries.map((entry) => ({ ...entry }));
  const requests = [];
  const interceptors = [];
  let counter = 0;

  /**
   * @param {object} first
   * @param {object} second
   * @returns {number}
   */
  const compareRows = (first, second) => (
    LorebookSuite.KindOrder.indexOf(first.kind) - LorebookSuite.KindOrder.indexOf(second.kind)
    || first.position - second.position
  );

  /**
   * @param {Array<object>} items
   * @param {URLSearchParams} search
   * @returns {{status: number, body: object}}
   */
  const pageOf = (items, search) => {
    const limit = Number(search.get(LorebookSuite.Param.Limit));
    const after = search.get(LorebookSuite.Param.After);
    const offset = after === null ? 0 : Number(after);
    const nextOffset = offset + limit;
    return {
      status: LorebookSuite.Status.Ok,
      body: {
        items: items.slice(offset, nextOffset),
        total: items.length,
        nextCursor: nextOffset < items.length ? String(nextOffset) : null,
      },
    };
  };

  /**
   * @param {object} row
   * @returns {string}
   */
  const placeOf = (row) => [LorebookSuite.KindOrder.indexOf(row.kind), row.position].join(LorebookSuite.CursorSeparator);

  /**
   * @param {Array<object>} sortedRows
   * @param {URLSearchParams} search
   * @returns {{status: number, body: object}}
   */
  const pageByPlace = (sortedRows, search) => {
    const limit = Number(search.get(LorebookSuite.Param.Limit));
    const after = search.get(LorebookSuite.Param.After);
    const remaining = after === null
      ? sortedRows
      : sortedRows.filter((row) => {
        const [rank, position] = after.split(LorebookSuite.CursorSeparator).map(Number);
        const rowRank = LorebookSuite.KindOrder.indexOf(row.kind);
        return rowRank > rank || (rowRank === rank && row.position > position);
      });
    const items = remaining.slice(0, limit);
    return {
      status: LorebookSuite.Status.Ok,
      body: {
        items,
        total: sortedRows.length,
        nextCursor: remaining.length > limit ? placeOf(items.at(-1)) : null,
      },
    };
  };

  /**
   * @param {object} record
   * @returns {{status: number, body: object}}
   */
  const apply = (record) => {
    const match = LorebookSuite.RoutePattern.exec(record.path);
    const characterId = match[1];
    const entryId = match[2] ?? null;
    const action = match[3] ?? null;
    const own = rows.filter((row) => row.characterId === characterId);
    if (entryId === null && record.method === LorebookSuite.Method.Get) {
      const wanted = record.search.get(LorebookSuite.Param.State);
      return pageByPlace(own.filter((row) => row.state === wanted).sort(compareRows), record.search);
    }
    if (entryId === null) {
      const slotTaken = record.body.kind === LorebookSuite.Kind.Status
        && own.some((row) => row.kind === LorebookSuite.Kind.Status && row.state === LorebookSuite.State.Current);
      if (slotTaken) {
        return { status: LorebookSuite.Status.Conflict, body: { error: LorebookSuite.Message.StatusTaken } };
      }
      if (record.body.text.trim().length === 0) {
        return { status: LorebookSuite.Status.BadRequest, body: { error: LorebookSuite.Message.BadText } };
      }
      counter += 1;
      const created = buildLorebookEntry({
        id: buildNumberedId(LorebookSuite.EntryId.CreatedPrefix, counter),
        characterId,
        kind: record.body.kind,
        aboutName: record.body.about ?? null,
        text: record.body.text,
        position: Math.max(0, ...own.map((row) => row.position)) + 1,
      });
      rows.push(created);
      return { status: LorebookSuite.CreatedStatus, body: created };
    }
    const target = own.find((row) => row.id === entryId);
    if (target === undefined) {
      return { status: LorebookSuite.Status.NotFound, body: { error: LorebookSuite.Message.NotFound } };
    }
    if (action === LorebookSuite.Route.History) {
      const versions = [];
      let cursor = rows.find((row) => row.id === target.replacesEntryId);
      while (cursor !== undefined) {
        versions.push(cursor);
        cursor = rows.find((row) => row.id === cursor.replacesEntryId);
      }
      return pageOf(versions, record.search);
    }
    if (action === LorebookSuite.Route.Retire) {
      target.state = LorebookSuite.State.Retired;
      return { status: LorebookSuite.Status.Ok, body: target };
    }
    if (action === LorebookSuite.Route.Restore) {
      target.state = LorebookSuite.State.Current;
      return { status: LorebookSuite.Status.Ok, body: target };
    }
    if (target.state !== LorebookSuite.State.Current) {
      return { status: LorebookSuite.Status.Conflict, body: { error: LorebookSuite.Message.NotCurrent } };
    }
    counter += 1;
    target.state = LorebookSuite.State.Replaced;
    const edited = {
      ...target,
      id: buildNumberedId(LorebookSuite.EntryId.EditedPrefix, counter),
      text: record.body.text,
      state: LorebookSuite.State.Current,
      hasHistory: true,
      replacesEntryId: target.id,
      author: LorebookSuite.Author.Operator,
      needsReview: false,
    };
    rows.push(edited);
    return { status: LorebookSuite.Status.Ok, body: edited };
  };

  return {
    rows,
    requests,
    /**
     * @param {object} record
     * @returns {Promise<{status: number, body: object}>}
     * @throws {Error}
     */
    async handle(record) {
      requests.push(record);
      const index = interceptors.findIndex((interceptor) => interceptor.matches(record));
      if (index < 0) {
        return apply(record);
      }
      const interceptor = interceptors[index];
      if (!interceptor.persistent) {
        interceptors.splice(index, 1);
      }
      if (interceptor.answer !== undefined) {
        if (interceptor.gate !== null) {
          interceptor.reached.resolve();
          await interceptor.gate.promise;
        }
        return interceptor.answer;
      }
      if (interceptor.failure !== null) {
        return { status: interceptor.failure.status, body: { error: interceptor.failure.message } };
      }
      if (interceptor.offlineMessage !== null) {
        throw new Error(interceptor.offlineMessage);
      }
      const answer = apply(record);
      interceptor.reached.resolve();
      await interceptor.gate.promise;
      return answer;
    },
    /**
     * @param {(record: object) => boolean} matches
     * @returns {{reached: object, release: () => void}}
     */
    hold(matches) {
      const gate = createDeferred();
      const reached = createDeferred();
      interceptors.push({ matches, failure: null, offlineMessage: null, gate, reached, persistent: false });
      return { reached, release: () => gate.resolve() };
    },
    /**
     * @param {(record: object) => boolean} matches
     * @param {{status: number, body: unknown}} answer
     * @param {boolean} isHeld
     * @returns {{reached: object, release: () => void}}
     */
    answerNext(matches, answer, isHeld) {
      const gate = isHeld ? createDeferred() : null;
      const reached = createDeferred();
      interceptors.push({ matches, answer, failure: null, offlineMessage: null, gate, reached, persistent: false });
      return { reached, release: () => gate.resolve() };
    },
    /**
     * @param {(record: object) => boolean} matches
     * @param {{status: number, message: string}} failure
     * @returns {void}
     */
    failAlways(matches, failure) {
      interceptors.push({ matches, failure, offlineMessage: null, gate: null, reached: null, persistent: true });
    },
    /**
     * @param {(record: object) => boolean} matches
     * @param {{status: number, message: string}} failure
     * @returns {void}
     */
    failNext(matches, failure) {
      interceptors.push({ matches, failure, offlineMessage: null, gate: null, reached: null, persistent: false });
    },
    /**
     * @param {(record: object) => boolean} matches
     * @param {string} message
     * @returns {void}
     */
    failNetworkNext(matches, message) {
      interceptors.push({ matches, failure: null, offlineMessage: message, gate: null, reached: null, persistent: false });
    },
  };
}

/**
 * @param {{server: object}} harness
 * @param {{method: string, suffix: string}} route
 * @returns {void}
 */
function refuseNext(harness, { method, suffix }) {
  harness.server.failNext(
    matchEntryRoute({ method, suffix }),
    { status: LorebookSuite.Status.Conflict, message: LorebookSuite.Message.TurnRunning },
  );
}

/**
 * @param {{method: string, suffix?: string, state?: string | null, characterId?: string}} options
 * @returns {(record: object) => boolean}
 */
function matchEntryRoute({ method, suffix = LorebookSuite.NoSuffix, state = null, characterId = LorebookSuite.CharacterId }) {
  const path = `${LorebookSuite.ApiRoot}${characterId}${LorebookSuite.EntriesSegment}${suffix}`;
  return (record) => (
    record.method === method
    && record.path === path
    && (state === null || record.search.get(LorebookSuite.Param.State) === state)
  );
}

/**
 * @param {{character?: object | null, entries?: Array<object>, saveAnswer?: object | null, throwOnFirstChange?: boolean}} [options]
 * @returns {{modal: CharacterModal, modalRoot: object, documentRef: object, shell: object, server: object, savedPayloads: Array<object>, changes: {count: number}}}
 * @throws {TypeError}
 */
function createLorebookHarness({
  character = buildCharacter(),
  entries = buildStandardEntries(),
  saveAnswer = null,
  throwOnFirstChange = false,
} = {}) {
  const { documentRef, createRootShell } = createFakeDomEnvironment();
  const shell = createRootShell();
  const modalRoot = shell.querySelector(LorebookSuite.Selector.ModalRoot);
  const server = createEntryServer({ entries });
  const api = new WorldsApi({
    csrfToken: LorebookSuite.Text.CsrfToken,
    /**
     * @param {string} url
     * @param {{method: string, body?: string}} init
     * @returns {Promise<Response>}
     * @throws {Error}
     */
    fetchImpl: async (url, init) => {
      const parsed = new URL(url, LorebookSuite.Host);
      const answer = await server.handle({
        method: init.method,
        path: parsed.pathname,
        search: parsed.searchParams,
        body: init.body === undefined ? null : JSON.parse(init.body),
      });
      return jsonResponse(answer.status, answer.body);
    },
  });
  const savedPayloads = [];
  const changes = { count: 0 };
  const modal = new CharacterModal({
    modalRoot,
    documentRef,
    api,
    onSave: async (payload) => {
      savedPayloads.push(payload);
      return saveAnswer;
    },
    onEntriesChanged: () => {
      changes.count += 1;
      if (throwOnFirstChange && changes.count === 1) {
        throw new Error(LorebookSuite.Message.CallbackFailed);
      }
    },
  });
  modal.open({
    character,
    campaignId: LorebookSuite.CampaignId,
    modelCatalog: buildCatalog(2),
    onRefreshModels: async () => {},
  });
  return { modal, modalRoot, documentRef, shell, server, savedPayloads, changes };
}

/**
 * @param {{modalRoot: object}} harness
 * @returns {object}
 */
function lorebookSection(harness) {
  return harness.modalRoot.querySelector(`#${LorebookSuite.SectionId}`);
}

/**
 * @param {{modalRoot: object}} harness
 * @param {string} elementId
 * @returns {object | null}
 */
function lorebookById(harness, elementId) {
  return harness.modalRoot.querySelector(`#${elementId}`);
}

/**
 * @param {{modalRoot: object}} harness
 * @param {string} elementId
 * @returns {Promise<void>}
 * @throws {TypeError}
 */
async function clickLorebook(harness, elementId) {
  const element = lorebookById(harness, elementId);
  element.focus();
  await element.dispatchEvent(LorebookSuite.Event.Click);
}

/**
 * @param {{modalRoot: object}} harness
 * @param {string} elementId
 * @param {string} value
 * @returns {Promise<void>}
 * @throws {TypeError}
 */
async function typeIntoLorebook(harness, elementId, value) {
  const input = lorebookById(harness, elementId);
  input.value = value;
  await input.dispatchEvent(LorebookSuite.Event.Input);
}

/**
 * @param {{modalRoot: object}} harness
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function openLorebook(harness) {
  const details = lorebookSection(harness);
  details.open = true;
  await details.dispatchEvent(LorebookSuite.Event.Toggle);
  await waitUntil(() => !lorebookSection(harness).textContent.includes(LorebookSuite.Label.Loading));
}

/**
 * @param {object} listElement
 * @returns {Array<string>}
 */
function readRowTexts(listElement) {
  return listElement
    .querySelectorAll(LorebookSuite.Css.Card)
    .map((card) => card.querySelector(LorebookSuite.Css.Copy).textContent);
}

/**
 * @param {{modalRoot: object}} harness
 * @returns {Array<string>}
 */
function readCurrentTexts(harness) {
  return readRowTexts(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.List)[0]);
}

/**
 * @param {{modalRoot: object}} harness
 * @returns {Array<string>}
 */
function readRetiredTexts(harness) {
  return readRowTexts(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.List)[1]);
}

/**
 * @param {{modalRoot: object}} harness
 * @returns {Array<string>}
 */
function readPagerTexts(harness) {
  return lorebookSection(harness)
    .querySelectorAll(LorebookSuite.Css.Pager)
    .map((footer) => footer.querySelector(LorebookSuite.Css.Meta).textContent);
}

/**
 * @param {{modalRoot: object}} harness
 * @returns {Array<string>}
 */
function readAlertTexts(harness) {
  return lorebookSection(harness)
    .querySelectorAll(LorebookSuite.Css.Alert)
    .filter((element) => element.classList.contains(LorebookSuite.Css.Danger))
    .map((element) => element.textContent);
}

/**
 * @param {{modalRoot: object}} harness
 * @returns {number}
 */
function readRetiredCount(harness) {
  return Number(LorebookSuite.RetiredPattern.exec(lorebookById(harness, LorebookSuite.Id.RetiredToggle).textContent)[1]);
}

/**
 * @param {string} text
 * @returns {{shown: number, total: number}}
 */
function parsePager(text) {
  const match = LorebookSuite.PagerPattern.exec(text);
  return { shown: Number(match[1]), total: Number(match[2]) };
}

/**
 * @param {{modalRoot: object, server: object}} harness
 * @param {string} state
 * @returns {number}
 */
function countServerRows(harness, state) {
  return harness.server.rows.filter((row) => row.state === state).length;
}

/**
 * @param {{server: object}} harness
 * @param {string} method
 * @returns {Array<object>}
 */
function listServerRequests(harness, method) {
  return harness.server.requests.filter((record) => record.method === method);
}

describe('Card window Lorebook section (fake network)', () => {
  it('is the seventh group, closed at first, and absent for the saved player but not for a ticked checkbox', async () => {
    const harness = createLorebookHarness();
    const groups = harness.modalRoot.querySelectorAll(LorebookSuite.Css.Details);
    assert.equal(groups.length, 7);
    assert.equal(groups[6].id, LorebookSuite.SectionId);
    assert.equal(groups[6].open, false);
    assert.equal(harness.server.requests.length, 0);

    const checkbox = lorebookById(harness, LorebookSuite.Id.PlayerCheckbox);
    checkbox.checked = true;
    await checkbox.dispatchEvent(LorebookSuite.Event.Change);
    harness.modal.setModelCatalog(buildCatalog(3));
    assert.notEqual(lorebookSection(harness), null);

    const player = createLorebookHarness({ character: { ...buildCharacter(), ...LorebookSuite.PlayerOverrides } });
    assert.equal(player.modalRoot.querySelectorAll(LorebookSuite.Css.Details).length, 6);
    assert.equal(lorebookSection(player), null);
    assert.equal(player.server.requests.length, 0);
  });

  it('shows only the save-first line for an unsaved character and sends no request when opened', async () => {
    const harness = createLorebookHarness({ character: null });
    const details = lorebookSection(harness);
    details.open = true;
    await details.dispatchEvent(LorebookSuite.Event.Toggle);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.Button).length, 0);
    assert.ok(lorebookSection(harness).textContent.includes(LorebookSuite.Label.Unsaved));
    assert.equal(harness.server.requests.length, 0);
  });

  it('loads both first pages on the first open only, showing the loading line until both are in', async () => {
    const harness = createLorebookHarness();
    const heldRetired = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Retired }));
    const details = lorebookSection(harness);
    details.open = true;
    const pendingToggle = details.dispatchEvent(LorebookSuite.Event.Toggle);
    await heldRetired.reached.promise;
    assert.ok(lorebookSection(harness).textContent.includes(LorebookSuite.Label.Loading));
    assert.equal(lorebookById(harness, LorebookSuite.Id.Add), null);

    heldRetired.release();
    await pendingToggle;
    await waitUntil(() => lorebookById(harness, LorebookSuite.Id.Add) !== null);
    const gets = listServerRequests(harness, LorebookSuite.Method.Get);
    assert.deepEqual(
      gets.map((record) => [record.search.get(LorebookSuite.Param.State), record.search.get(LorebookSuite.Param.Limit)]),
      [
        [LorebookSuite.State.Current, String(LorebookSuite.PageSize)],
        [LorebookSuite.State.Retired, String(LorebookSuite.PageSize)],
      ],
    );

    lorebookSection(harness).open = false;
    await lorebookSection(harness).dispatchEvent(LorebookSuite.Event.Toggle);
    lorebookSection(harness).open = true;
    await lorebookSection(harness).dispatchEvent(LorebookSuite.Event.Toggle);
    assert.equal(listServerRequests(harness, LorebookSuite.Method.Get).length, 2);
  });

  it('shows the rows in the server order with kind, author, review pill, direction note and history only where earlier versions exist', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    const cards = readCurrentTexts(harness);
    assert.deepEqual(cards, [LorebookSuite.Text.DirectionText, LorebookSuite.Text.RelationshipText, LorebookSuite.Text.LikeText]);
    const titles = lorebookSection(harness).querySelectorAll(LorebookSuite.Css.Title).map((title) => title.textContent);
    assert.deepEqual(titles, [
      LorebookSuite.KindLabels[0],
      `${LorebookSuite.Label.RelationshipPrefix}${LorebookSuite.Text.PartnerName}`,
      LorebookSuite.KindLabels[5],
    ]);
    const pillsByRow = lorebookSection(harness)
      .querySelectorAll(LorebookSuite.Css.Card)
      .map((card) => card.querySelectorAll(LorebookSuite.Css.Pill).map((pill) => pill.textContent));
    assert.deepEqual(pillsByRow, [
      [LorebookSuite.Label.You],
      [LorebookSuite.Label.Brain, LorebookSuite.Label.NeedsReview],
      [LorebookSuite.Label.Brain],
    ]);
    const notes = lorebookSection(harness).querySelectorAll(LorebookSuite.Css.Meta).map((meta) => meta.textContent);
    assert.equal(notes.filter((note) => note === LorebookSuite.Label.DirectionNote).length, 1);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.Relationship}`).textContent, LorebookSuite.Label.History);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Relationship}`).textContent, LorebookSuite.Label.Edit);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`).textContent, LorebookSuite.Label.Remove);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.Like}`), null);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.Direction}`), null);
    assert.deepEqual(readPagerTexts(harness), [formatShowing(3, 3)]);
    assert.equal(lorebookById(harness, LorebookSuite.Id.RetiredToggle).textContent, formatRetired(2));
    assert.equal(lorebookById(harness, LorebookSuite.Id.RetiredToggle).getAttribute(LorebookSuite.Attribute.Expanded), LorebookSuite.Attribute.False);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.List).length, 1);
  });

  it('shows the fixed texts: empty lists, the add form labels with required markers and its option list', async () => {
    const harness = createLorebookHarness({ entries: [] });
    await openLorebook(harness);
    assert.ok(lorebookSection(harness).textContent.includes(LorebookSuite.Label.EmptyCurrent));
    assert.deepEqual(readPagerTexts(harness), []);
    assert.equal(lorebookById(harness, LorebookSuite.Id.RetiredToggle).textContent, formatRetired(0));
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    assert.ok(lorebookSection(harness).textContent.includes(LorebookSuite.Label.EmptyRetired));
    assert.equal(lorebookById(harness, LorebookSuite.Id.RetiredToggle).getAttribute(LorebookSuite.Attribute.Expanded), LorebookSuite.Attribute.True);

    assert.equal(findButton(lorebookSection(harness), LorebookSuite.Label.AddEntry).id, LorebookSuite.Id.Add);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    const labels = lorebookSection(harness).querySelectorAll(LorebookSuite.Css.Label).map((label) => label.textContent);
    assert.deepEqual(labels, [
      `${LorebookSuite.Label.KindField}${LorebookSuite.Label.RequiredMarker}`,
      `${LorebookSuite.Label.TextField}${LorebookSuite.Label.RequiredMarker}`,
    ]);
    const optionLabels = lorebookById(harness, LorebookSuite.Id.Kind)
      .querySelectorAll(LorebookSuite.Css.Option)
      .map((option) => option.textContent);
    assert.deepEqual(optionLabels, [...LorebookSuite.KindLabels]);
    const optionValues = lorebookById(harness, LorebookSuite.Id.Kind)
      .querySelectorAll(LorebookSuite.Css.Option)
      .map((option) => option.value);
    assert.deepEqual(optionValues, [...LorebookSuite.KindOrder]);
    assert.equal(lorebookById(harness, LorebookSuite.Id.About), null);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Kind));
    assert.deepEqual(
      findAllButtonLabels(lorebookSection(harness).querySelector(LorebookSuite.Css.Form)),
      [LorebookSuite.Label.Cancel, LorebookSuite.Label.Save],
    );
  });

  it('shows the load failure with Retry, and a second press of Retry sends one more pair of requests', async () => {
    const harness = createLorebookHarness();
    harness.server.failNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      { status: LorebookSuite.Status.ServerError, message: LorebookSuite.Message.ListFailed },
    );
    await openLorebook(harness);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.ListFailed]);
    assert.equal(findButton(lorebookSection(harness), LorebookSuite.Label.Retry).id, LorebookSuite.Id.Retry);
    const requestsBefore = harness.server.requests.length;

    const retry = lorebookById(harness, LorebookSuite.Id.Retry);
    const first = retry.dispatchEvent(LorebookSuite.Event.Click);
    const second = retry.dispatchEvent(LorebookSuite.Event.Click);
    await Promise.all([first, second]);
    await waitUntil(() => lorebookById(harness, LorebookSuite.Id.Add) !== null);
    assert.equal(harness.server.requests.length - requestsBefore, 2);
    assert.deepEqual(readAlertTexts(harness), []);
    assert.equal(readCurrentTexts(harness).length, 3);
  });

  it('adds an entry of a plain kind: busy form, refusal of empty text before any request, then the entry at its place and focus on Add entry', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Label.TextRequired]);
    assert.equal(listServerRequests(harness, LorebookSuite.Method.Post).length, 0);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Text));

    const kindSelect = lorebookById(harness, LorebookSuite.Id.Kind);
    kindSelect.value = LorebookSuite.Kind.Want;
    await kindSelect.dispatchEvent(LorebookSuite.Event.Change);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    const held = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Post }));
    const pendingSave = lorebookById(harness, LorebookSuite.Id.Save).dispatchEvent(LorebookSuite.Event.Click);
    await held.reached.promise;
    const busySave = lorebookById(harness, LorebookSuite.Id.Save);
    assert.equal(busySave.textContent, LorebookSuite.Label.Saving);
    assert.equal(busySave.disabled, true);
    assert.ok(busySave.classList.contains(LorebookSuite.Css.Loading));
    assert.equal(lorebookById(harness, LorebookSuite.Id.Cancel).disabled, true);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text).disabled, true);
    assert.equal(lorebookById(harness, LorebookSuite.Id.WindowSave).disabled, false);
    assert.equal(lorebookById(harness, LorebookSuite.Id.WindowCancel).disabled, false);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Direction}`).disabled, false);

    held.release();
    await pendingSave;
    const post = listServerRequests(harness, LorebookSuite.Method.Post)[0];
    assert.deepEqual(post.body, { kind: LorebookSuite.Kind.Want, text: LorebookSuite.Text.Added });
    assert.deepEqual(readCurrentTexts(harness), [
      LorebookSuite.Text.DirectionText,
      LorebookSuite.Text.RelationshipText,
      LorebookSuite.Text.Added,
      LorebookSuite.Text.LikeText,
    ]);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text), null);
    assert.deepEqual(readAlertTexts(harness), []);
    assert.deepEqual(readPagerTexts(harness), [formatShowing(4, 4)]);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Add));
    assert.equal(harness.changes.count, 1);

    await clickLorebook(harness, LorebookSuite.Id.Add);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text).value, '');
  });

  it('adds a relationship: the person field appears with its marker, is required, and is sent with the entry', async () => {
    const harness = createLorebookHarness({ entries: [] });
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    const kindSelect = lorebookById(harness, LorebookSuite.Id.Kind);
    kindSelect.value = LorebookSuite.Kind.Relationship;
    await kindSelect.dispatchEvent(LorebookSuite.Event.Change);
    assert.ok(lorebookById(harness, LorebookSuite.Id.About) !== null);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.RequiredMarker).length, 3);
    assert.deepEqual(
      lorebookSection(harness).querySelectorAll(LorebookSuite.Css.Label).map((label) => label.textContent),
      [
        `${LorebookSuite.Label.KindField}${LorebookSuite.Label.RequiredMarker}`,
        `${LorebookSuite.Label.PersonField}${LorebookSuite.Label.RequiredMarker}`,
        `${LorebookSuite.Label.TextField}${LorebookSuite.Label.RequiredMarker}`,
      ],
    );
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Kind));

    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.RelationshipText);
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Label.PersonRequired]);
    assert.equal(listServerRequests(harness, LorebookSuite.Method.Post).length, 0);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text).value, LorebookSuite.Text.RelationshipText);

    await typeIntoLorebook(harness, LorebookSuite.Id.About, LorebookSuite.Text.TypedPerson);
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.deepEqual(listServerRequests(harness, LorebookSuite.Method.Post)[0].body, {
      kind: LorebookSuite.Kind.Relationship,
      about: LorebookSuite.Text.TypedPerson,
      text: LorebookSuite.Text.RelationshipText,
    });
    assert.deepEqual(
      lorebookSection(harness).querySelectorAll(LorebookSuite.Css.Title).map((title) => title.textContent),
      [`${LorebookSuite.Label.RelationshipPrefix}${LorebookSuite.Text.TypedPerson}`],
    );

    await clickLorebook(harness, LorebookSuite.Id.Add);
    const secondKind = lorebookById(harness, LorebookSuite.Id.Kind);
    secondKind.value = LorebookSuite.Kind.Want;
    await secondKind.dispatchEvent(LorebookSuite.Event.Change);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.equal(Object.hasOwn(listServerRequests(harness, LorebookSuite.Method.Post)[1].body, LorebookSuite.AboutField), false);
  });

  for (const failure of LorebookFailures) {
    it(`keeps the add form and what was typed after ${failure.name}, ends the busy state, and clears the message on the next success`, async () => {
      const harness = createLorebookHarness();
      await openLorebook(harness);
      await clickLorebook(harness, LorebookSuite.Id.Add);
      await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
      const matches = matchEntryRoute({ method: LorebookSuite.Method.Post });
      if (failure.status === null) {
        harness.server.failNetworkNext(matches, failure.message);
      } else {
        harness.server.failNext(matches, failure);
      }
      await clickLorebook(harness, LorebookSuite.Id.Save);
      assert.deepEqual(readAlertTexts(harness), [failure.message]);
      assert.equal(lorebookById(harness, LorebookSuite.Id.Text).value, LorebookSuite.Text.Added);
      assert.equal(lorebookById(harness, LorebookSuite.Id.Save).disabled, false);
      assert.equal(lorebookById(harness, LorebookSuite.Id.Save).textContent, LorebookSuite.Label.Save);
      assert.equal(lorebookById(harness, LorebookSuite.Id.Cancel).disabled, false);
      assert.equal(harness.changes.count, 0);
      assert.equal(readCurrentTexts(harness).length, 3);

      await clickLorebook(harness, LorebookSuite.Id.Save);
      assert.deepEqual(readAlertTexts(harness), []);
      assert.equal(readCurrentTexts(harness).length, 4);
      assert.equal(harness.changes.count, 1);
    });
  }

  it('shows the server refusal of a taken slot as it is and leaves the entry list alone', async () => {
    const harness = createLorebookHarness({
      entries: [buildLorebookEntry({ id: LorebookSuite.EntryId.Status, kind: LorebookSuite.Kind.Status, text: LorebookSuite.Text.LikeText, position: 1 })],
    });
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    const kindSelect = lorebookById(harness, LorebookSuite.Id.Kind);
    kindSelect.value = LorebookSuite.Kind.Status;
    await kindSelect.dispatchEvent(LorebookSuite.Event.Change);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.StatusTaken]);
    assert.deepEqual(readCurrentTexts(harness), [LorebookSuite.Text.LikeText]);
    await clickLorebook(harness, LorebookSuite.Id.Cancel);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text), null);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Add));
  });

  it('keeps the form text, and sends no card request, when Enter is pressed in the entry fields', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    let prevented = 0;
    await lorebookById(harness, LorebookSuite.Id.Text).dispatchEvent(LorebookSuite.Event.Keydown, {
      key: LorebookSuite.Key.Enter,
      preventDefault: () => {
        prevented += 1;
      },
    });
    await waitUntil(() => readCurrentTexts(harness).includes(LorebookSuite.Text.Added));
    assert.equal(prevented, 1);
    assert.equal(harness.savedPayloads.length, 0);
    assert.equal(listServerRequests(harness, LorebookSuite.Method.Post).length, 1);
  });

  it('edits a row in place: cancel and unchanged text send nothing, a change replaces the row, adds History and moves focus to its Edit button', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    const likeEdit = `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`;
    await clickLorebook(harness, likeEdit);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`).value, LorebookSuite.Text.LikeText);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`));
    assert.deepEqual(
      findAllButtonLabels(lorebookById(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`).parentNode),
      [LorebookSuite.Label.Cancel, LorebookSuite.Label.Save],
    );

    await clickLorebook(harness, `${LorebookSuite.Id.CancelPrefix}${LorebookSuite.EntryId.Like}`);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`), null);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, likeEdit));

    await clickLorebook(harness, likeEdit);
    await clickLorebook(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`), null);
    assert.equal(listServerRequests(harness, LorebookSuite.Method.Patch).length, 0);
    assert.equal(harness.changes.count, 0);

    await clickLorebook(harness, likeEdit);
    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Direction}`);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.Input).length, 1);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`), null);

    await clickLorebook(harness, `${LorebookSuite.Id.CancelPrefix}${LorebookSuite.EntryId.Direction}`);
    await clickLorebook(harness, likeEdit);
    await typeIntoLorebook(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`, LorebookSuite.Text.Edited);
    const held = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Patch, suffix: `/${LorebookSuite.EntryId.Like}` }));
    const pendingSave = lorebookById(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`).dispatchEvent(LorebookSuite.Event.Click);
    await held.reached.promise;
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`).textContent, LorebookSuite.Label.Saving);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Direction}`).disabled, true);
    held.release();
    await pendingSave;

    const editedId = harness.server.rows.find((row) => row.replacesEntryId === LorebookSuite.EntryId.Like).id;
    assert.deepEqual(listServerRequests(harness, LorebookSuite.Method.Patch)[0].body, { text: LorebookSuite.Text.Edited });
    assert.deepEqual(readCurrentTexts(harness), [
      LorebookSuite.Text.DirectionText,
      LorebookSuite.Text.RelationshipText,
      LorebookSuite.Text.Edited,
    ]);
    assert.ok(lorebookById(harness, `${LorebookSuite.Id.HistoryPrefix}${editedId}`) !== null);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, `${LorebookSuite.Id.EditPrefix}${editedId}`));
    assert.equal(harness.changes.count, 1);
    assert.deepEqual(readPagerTexts(harness), [formatShowing(3, 3)]);
  });

  for (const failure of LorebookFailures) {
    it(`keeps the edit text and ends the busy state after ${failure.name} on a save, and a retry succeeds`, async () => {
      const harness = createLorebookHarness();
      await openLorebook(harness);
      await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
      await typeIntoLorebook(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`, LorebookSuite.Text.Edited);
      const matches = matchEntryRoute({ method: LorebookSuite.Method.Patch, suffix: `/${LorebookSuite.EntryId.Like}` });
      if (failure.status === null) {
        harness.server.failNetworkNext(matches, failure.message);
      } else {
        harness.server.failNext(matches, failure);
      }
      await clickLorebook(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
      assert.deepEqual(readAlertTexts(harness), [failure.message]);
      assert.equal(lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`).value, LorebookSuite.Text.Edited);
      assert.equal(lorebookById(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`).disabled, false);
      assert.equal(harness.changes.count, 0);

      await clickLorebook(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
      assert.deepEqual(readAlertTexts(harness), []);
      assert.ok(readCurrentTexts(harness).includes(LorebookSuite.Text.Edited));
      assert.equal(harness.changes.count, 1);
    });
  }

  it('removes at once without a prompt: the row goes, Retired grows, the retired list holds it, and focus moves on in order', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    assert.deepEqual(readRetiredTexts(harness), [LorebookSuite.Text.WantText, LorebookSuite.Text.TraitText]);

    const held = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Post, suffix: `/${LorebookSuite.EntryId.Relationship}${LorebookSuite.Action.Retire}` }));
    lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`).focus();
    const first = lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`).dispatchEvent(LorebookSuite.Event.Click);
    const second = lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`).dispatchEvent(LorebookSuite.Event.Click);
    await held.reached.promise;
    const busyRemove = lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`);
    assert.equal(busyRemove.textContent, LorebookSuite.Label.Removing);
    assert.equal(busyRemove.disabled, true);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Relationship}`).disabled, true);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`).disabled, false);
    held.release();
    await Promise.all([first, second]);

    assert.equal(listServerRequests(harness, LorebookSuite.Method.Post).length, 1);
    assert.deepEqual(readCurrentTexts(harness), [LorebookSuite.Text.DirectionText, LorebookSuite.Text.LikeText]);
    assert.equal(readRetiredCount(harness), 3);
    assert.ok(readRetiredTexts(harness).includes(LorebookSuite.Text.RelationshipText));
    assert.deepEqual(readPagerTexts(harness), [formatShowing(2, 2), formatShowing(3, 3)]);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`));
    assert.equal(harness.changes.count, 1);

    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Direction}`));
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Direction}`);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Add));
    assert.ok(lorebookSection(harness).textContent.includes(LorebookSuite.Label.EmptyCurrent));
    assert.equal(readRetiredCount(harness), 5);
  });

  for (const failure of LorebookFailures) {
    it(`leaves the row and its buttons usable after ${failure.name} on Remove, shows the message, and clears it on the next success`, async () => {
      const harness = createLorebookHarness();
      await openLorebook(harness);
      const matches = matchEntryRoute({ method: LorebookSuite.Method.Post, suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}` });
      if (failure.status === null) {
        harness.server.failNetworkNext(matches, failure.message);
      } else {
        harness.server.failNext(matches, failure);
      }
      await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
      assert.deepEqual(readAlertTexts(harness), [failure.message]);
      assert.equal(readCurrentTexts(harness).length, 3);
      assert.equal(lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`).disabled, false);
      assert.equal(lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`).textContent, LorebookSuite.Label.Remove);
      assert.equal(readRetiredCount(harness), 2);
      assert.equal(harness.changes.count, 0);

      await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
      assert.deepEqual(readAlertTexts(harness), []);
      assert.equal(readCurrentTexts(harness).length, 2);
      assert.equal(readRetiredCount(harness), 3);
      assert.equal(harness.changes.count, 1);
    });
  }

  it('restores a retired row to its place with a busy label, focus on the Retired toggle, and a refusal when the slot is taken', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    harness.server.failNext(
      matchEntryRoute({ method: LorebookSuite.Method.Post, suffix: `/${LorebookSuite.EntryId.RetiredWant}${LorebookSuite.Action.Restore}` }),
      { status: LorebookSuite.Status.Conflict, message: LorebookSuite.Message.StatusTaken },
    );
    await clickLorebook(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.StatusTaken]);
    assert.deepEqual(readRetiredTexts(harness), [LorebookSuite.Text.WantText, LorebookSuite.Text.TraitText]);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`).disabled, false);

    assert.equal(lorebookById(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`).textContent, LorebookSuite.Label.Restore);
    const held = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Post, suffix: `/${LorebookSuite.EntryId.RetiredWant}${LorebookSuite.Action.Restore}` }));
    const pending = lorebookById(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`).dispatchEvent(LorebookSuite.Event.Click);
    await held.reached.promise;
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`).textContent, LorebookSuite.Label.Restoring);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredTrait}`).disabled, false);
    held.release();
    await pending;

    assert.deepEqual(readRetiredTexts(harness), [LorebookSuite.Text.TraitText]);
    assert.equal(readRetiredCount(harness), 1);
    assert.deepEqual(readCurrentTexts(harness), [
      LorebookSuite.Text.DirectionText,
      LorebookSuite.Text.RelationshipText,
      LorebookSuite.Text.WantText,
      LorebookSuite.Text.LikeText,
    ]);
    assert.deepEqual(readAlertTexts(harness), []);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.RetiredToggle));
    assert.equal(harness.changes.count, 1);
  });

  it('pages the current list 25 at a time, ignores a second Load more press, and keeps counts true after acting on a row loaded by Load more', async () => {
    const harness = createLorebookHarness({
      entries: [
        ...buildNumberedEntries(LorebookSuite.PagedCount),
        ...buildNumberedEntries(LorebookSuite.PagedCount, { idPrefix: LorebookSuite.EntryId.RetiredNumberedPrefix, state: LorebookSuite.State.Retired }),
      ],
    });
    await openLorebook(harness);
    assert.equal(readCurrentTexts(harness).length, LorebookSuite.PageSize);
    assert.deepEqual(readPagerTexts(harness), [formatShowing(LorebookSuite.PageSize, LorebookSuite.PagedCount)]);
    assert.equal(readRetiredCount(harness), LorebookSuite.PagedCount);

    const requestsBefore = harness.server.requests.length;
    const loadMore = lorebookById(harness, LorebookSuite.Id.LoadMore);
    assert.equal(loadMore.textContent, LorebookSuite.Label.LoadMore);
    const first = loadMore.dispatchEvent(LorebookSuite.Event.Click);
    const second = loadMore.dispatchEvent(LorebookSuite.Event.Click);
    assert.equal(lorebookById(harness, LorebookSuite.Id.LoadMore).textContent, LorebookSuite.Label.Working);
    assert.equal(lorebookById(harness, LorebookSuite.Id.LoadMore).disabled, true);
    await Promise.all([first, second]);
    assert.equal(harness.server.requests.length - requestsBefore, 1);
    assert.equal(readCurrentTexts(harness).length, LorebookSuite.PagedCount);
    assert.equal(lorebookById(harness, LorebookSuite.Id.LoadMore), null);
    assert.deepEqual(readPagerTexts(harness), [formatShowing(LorebookSuite.PagedCount, LorebookSuite.PagedCount)]);

    const lateId = buildNumberedId(LorebookSuite.EntryId.NumberedPrefix, LorebookSuite.LateRow);
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${lateId}`);
    assert.equal(readCurrentTexts(harness).length, LorebookSuite.PagedCount - 1);
    assert.deepEqual(readPagerTexts(harness), [
      formatShowing(LorebookSuite.PagedCount - 1, LorebookSuite.PagedCount - 1),
    ]);
    assert.equal(readRetiredCount(harness), LorebookSuite.PagedCount + 1);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, `${LorebookSuite.Id.EditPrefix}${buildNumberedId(LorebookSuite.EntryId.NumberedPrefix, LorebookSuite.LastRow)}`));

    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    const retiredCounts = parsePager(readPagerTexts(harness)[1]);
    assert.equal(retiredCounts.shown, readRetiredTexts(harness).length);
    assert.equal(retiredCounts.total, countServerRows(harness, LorebookSuite.State.Retired));
    assert.ok(readRetiredTexts(harness).includes(`${LorebookSuite.Text.NumberedPrefix}${LorebookSuite.EntryId.NumberedPrefix} ${LorebookSuite.LateRow}`));
  });

  it('pages the retired list and restores a row loaded by its Load more with counts that agree with the server', async () => {
    const harness = createLorebookHarness({
      entries: buildNumberedEntries(LorebookSuite.PagedCount, { idPrefix: LorebookSuite.EntryId.RetiredNumberedPrefix, state: LorebookSuite.State.Retired }),
    });
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    assert.equal(readRetiredTexts(harness).length, LorebookSuite.PageSize);
    assert.deepEqual(readPagerTexts(harness), [
      formatShowing(LorebookSuite.PageSize, LorebookSuite.PagedCount),
    ]);
    await clickLorebook(harness, LorebookSuite.Id.RetiredLoadMore);
    assert.equal(readRetiredTexts(harness).length, LorebookSuite.PagedCount);
    assert.equal(lorebookById(harness, LorebookSuite.Id.RetiredLoadMore), null);

    await clickLorebook(
      harness,
      `${LorebookSuite.Id.RestorePrefix}${buildNumberedId(LorebookSuite.EntryId.RetiredNumberedPrefix, LorebookSuite.RetiredRow)}`,
    );
    const retiredPager = parsePager(readPagerTexts(harness).at(-1));
    assert.equal(retiredPager.total, LorebookSuite.PagedCount - 1);
    assert.equal(retiredPager.shown, readRetiredTexts(harness).length);
    assert.equal(readRetiredCount(harness), LorebookSuite.PagedCount - 1);
    assert.deepEqual(readCurrentTexts(harness), [`${LorebookSuite.Text.NumberedPrefix}${LorebookSuite.EntryId.RetiredNumberedPrefix} ${LorebookSuite.RetiredRow}`]);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.RetiredToggle));
  });

  it('shows earlier versions newest first with author and date, pages them, hides them on a second press', async () => {
    const harness = createLorebookHarness({ entries: buildVersionChain(LorebookSuite.PagedCount) });
    await openLorebook(harness);
    const historyId = `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.VersionHead}`;
    const held = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Get, suffix: `/${LorebookSuite.EntryId.VersionHead}${LorebookSuite.Action.History}` }));
    const pending = lorebookById(harness, historyId).dispatchEvent(LorebookSuite.Event.Click);
    await held.reached.promise;
    assert.equal(lorebookById(harness, historyId).textContent, LorebookSuite.Label.Working);
    assert.equal(lorebookById(harness, historyId).disabled, true);
    held.release();
    await pending;

    const versions = lorebookSection(harness).querySelectorAll(LorebookSuite.Css.HistoryItem);
    assert.equal(versions.length, LorebookSuite.PageSize);
    assert.equal(
      versions[0].querySelector(LorebookSuite.Css.Copy).textContent,
      `${LorebookSuite.Text.VersionPrefix}${LorebookSuite.PagedCount - 1}`,
    );
    assert.deepEqual(
      versions[0].querySelectorAll(LorebookSuite.Css.Pill).map((pill) => pill.textContent),
      [LorebookSuite.Label.You],
    );
    assert.equal(versions[0].querySelector(LorebookSuite.Css.Meta).textContent, LorebookSuite.Text.NewestVersionDay);
    assert.ok(readPagerTexts(harness).includes(formatShowing(LorebookSuite.PageSize, LorebookSuite.PagedCount)));

    const moreId = `${LorebookSuite.Id.HistoryMorePrefix}${LorebookSuite.EntryId.VersionHead}`;
    const loadFirst = lorebookById(harness, moreId).dispatchEvent(LorebookSuite.Event.Click);
    const loadSecond = lorebookById(harness, moreId).dispatchEvent(LorebookSuite.Event.Click);
    await Promise.all([loadFirst, loadSecond]);
    const historyRequests = harness.server.requests.filter((record) => record.path.endsWith(LorebookSuite.Action.History));
    assert.equal(historyRequests.length, 2);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.HistoryItem).length, LorebookSuite.PagedCount);
    assert.equal(lorebookById(harness, moreId), null);

    await clickLorebook(harness, historyId);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.History).length, 0);
  });

  it('drops a history answer that lands after its row was edited, and after its row was removed', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    const heldEdit = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Get, suffix: `/${LorebookSuite.EntryId.Relationship}${LorebookSuite.Action.History}` }));
    const pendingHistory = lorebookById(harness, `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.Relationship}`).dispatchEvent(LorebookSuite.Event.Click);
    await heldEdit.reached.promise;
    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Relationship}`);
    await typeIntoLorebook(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Relationship}`, LorebookSuite.Text.Edited);
    await clickLorebook(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Relationship}`);
    heldEdit.release();
    await pendingHistory;
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.History).length, 0);
    assert.deepEqual(readAlertTexts(harness), []);
    assert.ok(readCurrentTexts(harness).includes(LorebookSuite.Text.Edited));

    const editedId = harness.server.rows.find((row) => row.replacesEntryId === LorebookSuite.EntryId.Relationship).id;
    const heldRemove = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Get, suffix: `/${editedId}${LorebookSuite.Action.History}` }));
    const pendingSecond = lorebookById(harness, `${LorebookSuite.Id.HistoryPrefix}${editedId}`).dispatchEvent(LorebookSuite.Event.Click);
    await heldRemove.reached.promise;
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${editedId}`);
    heldRemove.release();
    await pendingSecond;
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.History).length, 0);
    assert.equal(readCurrentTexts(harness).includes(LorebookSuite.Text.Edited), false);
  });

  it('settles two removals answered in the opposite order with counts that agree with the server', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    const heldRel = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Post, suffix: `/${LorebookSuite.EntryId.Relationship}${LorebookSuite.Action.Retire}` }));
    const heldLike = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Post, suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}` }));
    const pendingRel = lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`).dispatchEvent(LorebookSuite.Event.Click);
    const pendingLike = lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`).dispatchEvent(LorebookSuite.Event.Click);
    await Promise.all([heldRel.reached.promise, heldLike.reached.promise]);

    heldLike.release();
    await waitUntil(() => harness.changes.count === 1);
    heldRel.release();
    await Promise.all([pendingRel, pendingLike]);

    assert.deepEqual(readCurrentTexts(harness), [LorebookSuite.Text.DirectionText]);
    assert.equal(readRetiredCount(harness), 4);
    assert.equal(readRetiredTexts(harness).length, 4);
    assert.deepEqual(readPagerTexts(harness), [formatShowing(1, 1), formatShowing(4, 4)]);
    assert.equal(harness.changes.count, 2);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Direction}`).disabled, false);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.Button).filter((button) => button.disabled).length, 0);
  });

  it('keeps the counts true and reports the message when the list reload after a successful change fails', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    harness.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.Offline, LorebookSuite.Label.RefreshFailed]);
    assert.deepEqual(readCurrentTexts(harness), [LorebookSuite.Text.DirectionText, LorebookSuite.Text.RelationshipText]);
    assert.deepEqual(readPagerTexts(harness), [formatShowing(2, 2)]);
    assert.equal(readRetiredCount(harness), 3);
    assert.equal(harness.changes.count, 1);
    assert.equal(findButton(lorebookSection(harness), LorebookSuite.Label.Retry).id, LorebookSuite.Id.Retry);

    await clickLorebook(harness, LorebookSuite.Id.Retry);
    assert.deepEqual(readAlertTexts(harness), []);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Retry), null);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Add));
    assert.deepEqual(readPagerTexts(harness), [formatShowing(2, 2)]);
  });

  it('shows the missing row after a reload failure that left the counts ahead of the rows, once Retry reloads the lists', async () => {
    const harness = createLorebookHarness({ entries: buildNumberedEntries(LorebookSuite.PagedCount) });
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.LoadMore);
    harness.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.Offline, LorebookSuite.Label.RefreshFailed]);
    assert.deepEqual(readPagerTexts(harness), [formatShowing(LorebookSuite.PagedCount, LorebookSuite.PagedCount + 1)]);

    await clickLorebook(harness, LorebookSuite.Id.Retry);
    assert.ok(readCurrentTexts(harness).includes(LorebookSuite.Text.Added));
    assert.deepEqual(readPagerTexts(harness), [formatShowing(LorebookSuite.PagedCount + 1, LorebookSuite.PagedCount + 1)]);
  });

  for (const failure of LorebookFailures) {
    it(`keeps the list and releases Load more after ${failure.name}, and a second press loads the page`, async () => {
      const harness = createLorebookHarness({ entries: buildNumberedEntries(LorebookSuite.PagedCount) });
      await openLorebook(harness);
      const matches = matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current });
      if (failure.status === null) {
        harness.server.failNetworkNext(matches, failure.message);
      } else {
        harness.server.failNext(matches, failure);
      }
      await clickLorebook(harness, LorebookSuite.Id.LoadMore);
      assert.deepEqual(readAlertTexts(harness), [failure.message]);
      assert.equal(readCurrentTexts(harness).length, LorebookSuite.PageSize);
      assert.equal(lorebookById(harness, LorebookSuite.Id.LoadMore).disabled, false);
      assert.equal(lorebookById(harness, LorebookSuite.Id.LoadMore).textContent, LorebookSuite.Label.LoadMore);

      await clickLorebook(harness, LorebookSuite.Id.LoadMore);
      assert.deepEqual(readAlertTexts(harness), []);
      assert.equal(readCurrentTexts(harness).length, LorebookSuite.PagedCount);
    });

    it(`leaves the retired row and its Restore button usable after ${failure.name} on Restore`, async () => {
      const harness = createLorebookHarness();
      await openLorebook(harness);
      await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
      const matches = matchEntryRoute({ method: LorebookSuite.Method.Post, suffix: `/${LorebookSuite.EntryId.RetiredTrait}${LorebookSuite.Action.Restore}` });
      if (failure.status === null) {
        harness.server.failNetworkNext(matches, failure.message);
      } else {
        harness.server.failNext(matches, failure);
      }
      await clickLorebook(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredTrait}`);
      assert.deepEqual(readAlertTexts(harness), [failure.message]);
      assert.equal(readRetiredTexts(harness).length, 2);
      assert.equal(lorebookById(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredTrait}`).disabled, false);
      assert.equal(readRetiredCount(harness), 2);
      assert.equal(harness.changes.count, 0);

      await clickLorebook(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredTrait}`);
      assert.deepEqual(readAlertTexts(harness), []);
      assert.equal(readRetiredTexts(harness).length, 1);
      assert.equal(readCurrentTexts(harness).length, 4);
      assert.equal(harness.changes.count, 1);
    });
  }

  it('drops answers that land after the window closed or after it opened for another character', async () => {
    const harness = createLorebookHarness({
      entries: [
        ...buildStandardEntries(),
        buildLorebookEntry({
          id: LorebookSuite.EntryId.Other,
          characterId: LorebookSuite.OtherCharacterId,
          kind: LorebookSuite.Kind.Want,
          text: LorebookSuite.Text.OtherEntry,
          position: 1,
        }),
      ],
    });
    const heldLoad = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }));
    const details = lorebookSection(harness);
    details.open = true;
    const pendingLoad = details.dispatchEvent(LorebookSuite.Event.Toggle);
    await heldLoad.reached.promise;

    harness.modal.open({
      character: buildCharacter({ id: LorebookSuite.OtherCharacterId, name: LorebookSuite.Text.OtherName, slug: LorebookSuite.Text.OtherSlug }),
      campaignId: LorebookSuite.CampaignId,
      modelCatalog: buildCatalog(2),
      onRefreshModels: async () => {},
    });
    heldLoad.release();
    await pendingLoad;
    await settleApp();
    assert.equal(lorebookSection(harness).textContent.includes(LorebookSuite.Text.LikeText), false);
    assert.equal(lorebookSection(harness).open, false);

    await openLorebook(harness);
    assert.deepEqual(readCurrentTexts(harness), [LorebookSuite.Text.OtherEntry]);

    const heldRemove = harness.server.hold(matchEntryRoute({
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.Other}${LorebookSuite.Action.Retire}`,
      characterId: LorebookSuite.OtherCharacterId,
    }));
    const pendingRemove = lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Other}`).dispatchEvent(LorebookSuite.Event.Click);
    await heldRemove.reached.promise;
    harness.modal.close();
    heldRemove.release();
    await pendingRemove;
    await settleApp();
    assert.equal(harness.modalRoot.querySelector(LorebookSuite.Css.ModalBackdrop), null);
    assert.equal(harness.changes.count, 1);
  });

  it('closes on Escape while an entry request is in flight, and the late answer changes nothing', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    const held = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Post }));
    const pendingSave = lorebookById(harness, LorebookSuite.Id.Save).dispatchEvent(LorebookSuite.Event.Click);
    await held.reached.promise;

    await harness.documentRef.dispatchKeydown(LorebookSuite.Key.Escape);
    assert.equal(harness.modalRoot.querySelector(LorebookSuite.Css.ModalBackdrop), null);
    held.release();
    await pendingSave;
    await settleApp();
    assert.equal(harness.modalRoot.querySelector(LorebookSuite.Css.ModalBackdrop), null);
    assert.equal(harness.changes.count, 1);
    assert.equal(harness.savedPayloads.length, 0);
  });

  it('calls the change notification once for an add answered after the window closed, and never for a refused one', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    const held = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Post }));
    const pendingSave = lorebookById(harness, LorebookSuite.Id.Save).dispatchEvent(LorebookSuite.Event.Click);
    await held.reached.promise;
    harness.modal.close();
    held.release();
    await pendingSave;
    await settleApp();
    assert.equal(harness.changes.count, 1);
    assert.equal(harness.modalRoot.querySelector(LorebookSuite.Css.ModalBackdrop), null);

    const refused = createLorebookHarness();
    await openLorebook(refused);
    await clickLorebook(refused, LorebookSuite.Id.Add);
    await typeIntoLorebook(refused, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    const heldRefusal = refused.server.answerNext(
      matchEntryRoute({ method: LorebookSuite.Method.Post }),
      { status: LorebookSuite.Status.Conflict, body: { error: LorebookSuite.Message.TurnRunning } },
      true,
    );
    const pendingRefused = lorebookById(refused, LorebookSuite.Id.Save).dispatchEvent(LorebookSuite.Event.Click);
    await heldRefusal.reached.promise;
    refused.modal.close();
    heldRefusal.release();
    await pendingRefused;
    await settleApp();
    assert.equal(refused.changes.count, 0);
    assert.equal(refused.modalRoot.querySelector(LorebookSuite.Css.ModalBackdrop), null);
  });

  it('calls the change notification once for an add answered during a card save that turns the character into the player', async () => {
    const savedCharacter = { ...buildCharacter(), ...LorebookSuite.PlayerOverrides, warnings: [LorebookSuite.Message.Warning] };
    const harness = createLorebookHarness({ saveAnswer: savedCharacter });
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    const held = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Post }));
    const pendingSave = lorebookById(harness, LorebookSuite.Id.Save).dispatchEvent(LorebookSuite.Event.Click);
    await held.reached.promise;

    await harness.modalRoot.querySelector(LorebookSuite.Selector.Form).dispatchEvent(LorebookSuite.Event.Submit);
    assert.equal(lorebookSection(harness), null);
    held.release();
    await pendingSave;
    await settleApp();
    assert.equal(harness.changes.count, 1);
    assert.equal(lorebookSection(harness), null);
  });

  it('opens one pair of requests and no more when the list keeps failing, however many redraws follow, and loads again only on Retry', async () => {
    const harness = createLorebookHarness();
    harness.server.failAlways(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      { status: LorebookSuite.Status.ServerError, message: LorebookSuite.Message.ListFailed },
    );
    await openLorebook(harness);
    await settleApp();
    assert.equal(harness.server.requests.length, 2);
    for (const catalogSize of [3, 4, 5]) {
      harness.modal.setModelCatalog(buildCatalog(catalogSize));
      await settleApp();
    }
    await settleApp();
    assert.equal(harness.server.requests.length, 2);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.ListFailed]);

    await clickLorebook(harness, LorebookSuite.Id.Retry);
    await settleApp();
    harness.modal.setModelCatalog(buildCatalog(3));
    await settleApp();
    assert.equal(harness.server.requests.length, 4);
    await clickLorebook(harness, LorebookSuite.Id.Retry);
    await settleApp();
    assert.equal(harness.server.requests.length, 6);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Retry));
  });

  it('queues a toggle event in the fake DOM only when a details element changes its open state', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const details = documentRef.createElement(LorebookSuite.Css.Details);
    let toggles = 0;
    details.addEventListener(LorebookSuite.Event.Toggle, () => {
      toggles += 1;
    });
    details.open = false;
    await settleApp();
    assert.equal(toggles, 0);
    details.open = true;
    details.open = true;
    await settleApp();
    assert.equal(toggles, 1);
    details.open = false;
    await settleApp();
    assert.equal(toggles, 2);
  });

  it('puts focus back on the control that was pressed after a refused add, edit, remove, restore and Load more', async () => {
    const harness = createLorebookHarness({
      entries: [...buildStandardEntries(), ...buildNumberedEntries(LorebookSuite.PagedCount, { kind: LorebookSuite.Kind.Other })],
    });
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);

    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    refuseNext(harness, { method: LorebookSuite.Method.Post, suffix: LorebookSuite.NoSuffix });
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Save));
    refuseNext(harness, { method: LorebookSuite.Method.Post, suffix: LorebookSuite.NoSuffix });
    lorebookById(harness, LorebookSuite.Id.Text).focus();
    await lorebookById(harness, LorebookSuite.Id.Text).dispatchEvent(LorebookSuite.Event.Keydown, { key: LorebookSuite.Key.Enter });
    await waitUntil(() => harness.documentRef.activeElement === lorebookById(harness, LorebookSuite.Id.Text));
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning]);
    await clickLorebook(harness, LorebookSuite.Id.Cancel);

    const likeEdit = `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`;
    await clickLorebook(harness, likeEdit);
    await typeIntoLorebook(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`, LorebookSuite.Text.Edited);
    refuseNext(harness, { method: LorebookSuite.Method.Patch, suffix: `/${LorebookSuite.EntryId.Like}` });
    await clickLorebook(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
    assert.equal(
      harness.documentRef.activeElement,
      lorebookById(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`),
    );
    refuseNext(harness, { method: LorebookSuite.Method.Patch, suffix: `/${LorebookSuite.EntryId.Like}` });
    const editInput = lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`);
    editInput.focus();
    await editInput.dispatchEvent(LorebookSuite.Event.Keydown, { key: LorebookSuite.Key.Enter });
    await waitUntil(() => harness.documentRef.activeElement === lorebookById(harness, editInput.id));
    await clickLorebook(harness, `${LorebookSuite.Id.CancelPrefix}${LorebookSuite.EntryId.Like}`);

    refuseNext(harness, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}`,
    });
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    assert.equal(
      harness.documentRef.activeElement,
      lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`),
    );

    refuseNext(harness, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.RetiredWant}${LorebookSuite.Action.Restore}`,
    });
    await clickLorebook(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`);
    assert.equal(
      harness.documentRef.activeElement,
      lorebookById(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`),
    );

    harness.server.failNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      { status: LorebookSuite.Status.ServerError, message: LorebookSuite.Message.ListFailed },
    );
    await clickLorebook(harness, LorebookSuite.Id.LoadMore);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.LoadMore));
  });

  it('keeps focus on the History button when history opens and closes, and moves it to Add entry after a Retry that succeeds', async () => {
    const harness = createLorebookHarness();
    harness.server.failNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      { status: LorebookSuite.Status.ServerError, message: LorebookSuite.Message.ListFailed },
    );
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Retry);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Add));

    const historyId = `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.Relationship}`;
    await clickLorebook(harness, historyId);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.History).length, 1);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, historyId));
    await clickLorebook(harness, historyId);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.History).length, 0);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, historyId));
  });

  it('shows the no-earlier-versions line for an entry whose history comes back empty', async () => {
    const harness = createLorebookHarness({
      entries: [buildLorebookEntry({ id: LorebookSuite.EntryId.Like, kind: LorebookSuite.Kind.Like, text: LorebookSuite.Text.LikeText, hasHistory: true, position: 1 })],
    });
    await openLorebook(harness);
    await clickLorebook(harness, `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.Like}`);
    assert.ok(lorebookSection(harness).textContent.includes(LorebookSuite.Label.EmptyHistory));
  });

  it('pins the section title and the counted texts, and shows an added entry that lands beyond the loaded rows', async () => {
    const harness = createLorebookHarness({
      entries: [
        ...buildNumberedEntries(LorebookSuite.BeyondTotal),
        ...buildNumberedEntries(2, { idPrefix: LorebookSuite.EntryId.RetiredNumberedPrefix, state: LorebookSuite.State.Retired }),
      ],
    });
    assert.equal(lorebookSection(harness).querySelector(LorebookSuite.Css.Summary).textContent, LorebookSuite.Label.SectionTitle);
    await openLorebook(harness);
    assert.deepEqual(readPagerTexts(harness), [LorebookSuite.Label.ShowingExample]);
    assert.equal(lorebookById(harness, LorebookSuite.Id.RetiredToggle).textContent, LorebookSuite.Label.RetiredExample);

    await clickLorebook(harness, LorebookSuite.Id.Add);
    const kindSelect = lorebookById(harness, LorebookSuite.Id.Kind);
    kindSelect.value = LorebookSuite.Kind.Other;
    await kindSelect.dispatchEvent(LorebookSuite.Event.Change);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.ok(readCurrentTexts(harness).includes(LorebookSuite.Text.Added));
    const counts = parsePager(readPagerTexts(harness)[0]);
    assert.equal(counts.total, LorebookSuite.BeyondTotal + 1);
    assert.equal(counts.shown, readCurrentTexts(harness).length);
  });

  it('marks every required entry input and gives the row editor a visible Text label with the marker', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    const kindSelect = lorebookById(harness, LorebookSuite.Id.Kind);
    kindSelect.value = LorebookSuite.Kind.Relationship;
    await kindSelect.dispatchEvent(LorebookSuite.Event.Change);
    for (const inputId of [LorebookSuite.Id.Kind, LorebookSuite.Id.About, LorebookSuite.Id.Text]) {
      assert.equal(lorebookById(harness, inputId).required, true, inputId);
      assert.equal(lorebookById(harness, inputId).getAttribute(LorebookSuite.Attribute.AriaRequired), LorebookSuite.Attribute.True, inputId);
    }
    await clickLorebook(harness, LorebookSuite.Id.Cancel);

    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    const editInput = lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`);
    assert.equal(editInput.required, true);
    assert.equal(editInput.getAttribute(LorebookSuite.Attribute.AriaRequired), LorebookSuite.Attribute.True);
    const labels = lorebookSection(harness).querySelectorAll(LorebookSuite.Css.Label);
    assert.deepEqual(labels.map((label) => label.textContent), [`${LorebookSuite.Label.TextField}${LorebookSuite.Label.RequiredMarker}`]);
    assert.equal(labels[0].getAttribute(LorebookSuite.Attribute.For), editInput.id);
  });

  it('keeps going after an error inside an entry task, shows it, and leaves no control stuck busy', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    harness.server.answerNext(
      matchEntryRoute({ method: LorebookSuite.Method.Post }),
      { status: LorebookSuite.CreatedStatus, body: null },
      false,
    );
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.equal(readAlertTexts(harness).length, 1);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Save).disabled, false);
    assert.equal(harness.changes.count, 1);

    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    assert.equal(readCurrentTexts(harness).includes(LorebookSuite.Text.LikeText), false);
    assert.equal(harness.changes.count, 2);
  });

  it('does not let a history answer clear a refusal that is on screen', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    const heldHistory = harness.server.hold(matchEntryRoute({
      method: LorebookSuite.Method.Get,
      suffix: `/${LorebookSuite.EntryId.Relationship}${LorebookSuite.Action.History}`,
    }));
    const pendingHistory = lorebookById(harness, `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.Relationship}`)
      .dispatchEvent(LorebookSuite.Event.Click);
    await heldHistory.reached.promise;
    harness.server.failNext(
      matchEntryRoute({ method: LorebookSuite.Method.Post, suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}` }),
      { status: LorebookSuite.Status.Conflict, message: LorebookSuite.Message.TurnRunning },
    );
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    heldHistory.release();
    await pendingHistory;
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning]);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.History).length, 1);
  });

  it('keeps the same section, with its typed text, editor, retired list and pages, when a card save of a saved character returns warnings', async () => {
    const savedCharacter = { ...buildCharacter(), warnings: [LorebookSuite.Message.Warning] };
    const harness = createLorebookHarness({
      saveAnswer: savedCharacter,
      entries: [
        ...buildNumberedEntries(LorebookSuite.PagedCount),
        ...buildNumberedEntries(2, { idPrefix: LorebookSuite.EntryId.RetiredNumberedPrefix, state: LorebookSuite.State.Retired }),
      ],
    });
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.LoadMore);
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Typed);
    const firstId = buildNumberedId(LorebookSuite.EntryId.NumberedPrefix, 0);
    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${firstId}`);
    await typeIntoLorebook(harness, `${LorebookSuite.Id.TextPrefix}${firstId}`, LorebookSuite.Text.Edited);
    const requestsBefore = harness.server.requests.length;

    await harness.modalRoot.querySelector(LorebookSuite.Selector.Form).dispatchEvent(LorebookSuite.Event.Submit);
    assert.equal(harness.savedPayloads.length, 1);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text).value, LorebookSuite.Text.Typed);
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${firstId}`).value, LorebookSuite.Text.Edited);
    assert.equal(lorebookById(harness, LorebookSuite.Id.RetiredToggle).getAttribute(LorebookSuite.Attribute.Expanded), LorebookSuite.Attribute.True);
    assert.equal(
      lorebookSection(harness).querySelectorAll(LorebookSuite.Css.List)[0].querySelectorAll(LorebookSuite.Css.Card).length,
      LorebookSuite.PagedCount,
    );
    assert.equal(lorebookSection(harness).open, true);
    await settleApp();
    assert.equal(harness.server.requests.length, requestsBefore);
  });

  it('shows a busy Retry while a refresh reload runs, ignores a second press, and ends the busy state on success and on failure', async () => {
    for (const isFailing of [false, true]) {
      const harness = createLorebookHarness();
      await openLorebook(harness);
      harness.server.failNetworkNext(
        matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
        LorebookSuite.Message.Offline,
      );
      await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
      const matchesCurrent = matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current });
      const held = isFailing
        ? harness.server.answerNext(
          matchesCurrent,
          { status: LorebookSuite.Status.ServerError, body: { error: LorebookSuite.Message.ListFailed } },
          true,
        )
        : harness.server.hold(matchesCurrent);
      const requestsBefore = harness.server.requests.length;
      const first = lorebookById(harness, LorebookSuite.Id.Retry).dispatchEvent(LorebookSuite.Event.Click);
      await held.reached.promise;
      const busyRetry = lorebookById(harness, LorebookSuite.Id.Retry);
      assert.equal(busyRetry.disabled, true);
      assert.equal(busyRetry.textContent, LorebookSuite.Label.Working);
      assert.ok(busyRetry.classList.contains(LorebookSuite.Css.Loading));
      const second = busyRetry.dispatchEvent(LorebookSuite.Event.Click);
      assert.equal(harness.server.requests.length - requestsBefore, 1);
      held.release();
      await Promise.all([first, second]);
      if (isFailing) {
        assert.equal(lorebookById(harness, LorebookSuite.Id.Retry).disabled, false);
        assert.equal(lorebookById(harness, LorebookSuite.Id.Retry).textContent, LorebookSuite.Label.Retry);
      } else {
        assert.equal(lorebookById(harness, LorebookSuite.Id.Retry), null);
      }
      assert.equal(harness.server.requests.length - requestsBefore, 2);
    }
  });

  it('keeps focus on a section title across redraws: the Lorebook title while it loads, and another title after a Lorebook redraw', async () => {
    const harness = createLorebookHarness();
    const heldRetired = harness.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Retired }));
    lorebookById(harness, LorebookSuite.Id.Summary).focus();
    lorebookSection(harness).open = true;
    await heldRetired.reached.promise;
    assert.ok(lorebookSection(harness).textContent.includes(LorebookSuite.Label.Loading));
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Summary));
    heldRetired.release();
    await waitUntil(() => lorebookById(harness, LorebookSuite.Id.Add) !== null);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Summary));

    lorebookById(harness, LorebookSuite.Id.VoiceSummary).focus();
    await lorebookById(harness, LorebookSuite.Id.RetiredToggle).dispatchEvent(LorebookSuite.Event.Click);
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.VoiceSummary));
  });

  it('puts focus on an enabled control while an edit is being saved: the neighbour Remove after a remove, the first new row Remove after Load more', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Direction}`);
    await typeIntoLorebook(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Direction}`, LorebookSuite.Text.Edited);
    const held = harness.server.hold(matchEntryRoute({
      method: LorebookSuite.Method.Patch,
      suffix: `/${LorebookSuite.EntryId.Direction}`,
    }));
    const pendingSave = lorebookById(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Direction}`)
      .dispatchEvent(LorebookSuite.Event.Click);
    await held.reached.promise;
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`);
    const likeRemove = lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    assert.equal(likeRemove.disabled, false);
    assert.equal(harness.documentRef.activeElement, likeRemove);
    held.release();
    await pendingSave;
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`));

    const paged = createLorebookHarness({ entries: buildNumberedEntries(LorebookSuite.PagedCount) });
    await openLorebook(paged);
    const firstId = buildNumberedId(LorebookSuite.EntryId.NumberedPrefix, 0);
    await clickLorebook(paged, `${LorebookSuite.Id.EditPrefix}${firstId}`);
    await typeIntoLorebook(paged, `${LorebookSuite.Id.TextPrefix}${firstId}`, LorebookSuite.Text.Edited);
    const heldPaged = paged.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Patch, suffix: `/${firstId}` }));
    const pendingPaged = lorebookById(paged, `${LorebookSuite.Id.SavePrefix}${firstId}`).dispatchEvent(LorebookSuite.Event.Click);
    await heldPaged.reached.promise;
    await clickLorebook(paged, LorebookSuite.Id.LoadMore);
    const newRowId = buildNumberedId(LorebookSuite.EntryId.NumberedPrefix, LorebookSuite.PageSize);
    assert.equal(paged.documentRef.activeElement, lorebookById(paged, `${LorebookSuite.Id.RemovePrefix}${newRowId}`));
    heldPaged.release();
    await pendingPaged;
    assert.equal(paged.documentRef.activeElement, lorebookById(paged, `${LorebookSuite.Id.RemovePrefix}${newRowId}`));
  });

  it('ends every busy state, refreshes the lists, shows the message and keeps working when the change callback throws on an add, an edit and a remove', async () => {
    const added = createLorebookHarness({ throwOnFirstChange: true });
    await openLorebook(added);
    await clickLorebook(added, LorebookSuite.Id.Add);
    await typeIntoLorebook(added, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    await clickLorebook(added, LorebookSuite.Id.Save);
    assert.deepEqual(readAlertTexts(added), [LorebookSuite.Message.CallbackFailed]);
    assert.ok(readCurrentTexts(added).includes(LorebookSuite.Text.Added));
    assert.equal(lorebookById(added, LorebookSuite.Id.Text), null);
    assert.equal(added.changes.count, 1);
    await clickLorebook(added, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    assert.equal(added.changes.count, 2);
    assert.deepEqual(readAlertTexts(added), []);

    const edited = createLorebookHarness({ throwOnFirstChange: true });
    await openLorebook(edited);
    await clickLorebook(edited, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await typeIntoLorebook(edited, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`, LorebookSuite.Text.Edited);
    await clickLorebook(edited, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(edited), [LorebookSuite.Message.CallbackFailed]);
    assert.ok(readCurrentTexts(edited).includes(LorebookSuite.Text.Edited));
    const editButtons = lorebookSection(edited).querySelectorAll(LorebookSuite.Css.Button).filter((button) => button.disabled);
    assert.equal(editButtons.length, 0);
    assert.equal(edited.changes.count, 1);

    const removed = createLorebookHarness({ throwOnFirstChange: true });
    await openLorebook(removed);
    await clickLorebook(removed, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(removed), [LorebookSuite.Message.CallbackFailed]);
    assert.equal(readCurrentTexts(removed).includes(LorebookSuite.Text.LikeText), false);
    assert.equal(readRetiredCount(removed), 3);
    assert.equal(lorebookById(removed, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Direction}`).disabled, false);
    assert.equal(removed.changes.count, 1);
  });

  it('clears a message only by the control that produced it: a read leaves another action refusal alone', async () => {
    const harness = createLorebookHarness({ entries: buildNumberedEntries(LorebookSuite.PagedCount) });
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    refuseNext(harness, { method: LorebookSuite.Method.Post, suffix: LorebookSuite.NoSuffix });
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning]);
    await clickLorebook(harness, LorebookSuite.Id.LoadMore);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning]);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text).value, LorebookSuite.Text.Added);
  });

  it('clears a Load more message with the next successful Load more, and a History message with the next successful History of the same row', async () => {
    const paged = createLorebookHarness({ entries: buildNumberedEntries(LorebookSuite.PagedCount) });
    await openLorebook(paged);
    paged.server.failNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      { status: LorebookSuite.Status.ServerError, message: LorebookSuite.Message.ListFailed },
    );
    await clickLorebook(paged, LorebookSuite.Id.LoadMore);
    assert.deepEqual(readAlertTexts(paged), [LorebookSuite.Message.ListFailed]);
    await clickLorebook(paged, LorebookSuite.Id.LoadMore);
    assert.deepEqual(readAlertTexts(paged), []);

    const harness = createLorebookHarness();
    await openLorebook(harness);
    const historyId = `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.Relationship}`;
    harness.server.failNext(
      matchEntryRoute({
        method: LorebookSuite.Method.Get,
        suffix: `/${LorebookSuite.EntryId.Relationship}${LorebookSuite.Action.History}`,
      }),
      { status: LorebookSuite.Status.ServerError, message: LorebookSuite.Message.ListFailed },
    );
    await clickLorebook(harness, historyId);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.ListFailed]);
    await clickLorebook(harness, historyId);
    assert.deepEqual(readAlertTexts(harness), []);
    assert.equal(lorebookSection(harness).querySelectorAll(LorebookSuite.Css.History).length, 1);
  });

  it('keeps a refused add on screen when a Retry succeeds after a failed refresh, and drops only the refresh message', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    harness.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.Offline, LorebookSuite.Label.RefreshFailed]);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    refuseNext(harness, { method: LorebookSuite.Method.Post, suffix: LorebookSuite.NoSuffix });
    await clickLorebook(harness, LorebookSuite.Id.Save);
    await clickLorebook(harness, LorebookSuite.Id.Retry);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning]);
  });

  it('lets a close the operator just made stand when a redraw lands before the toggle event, for the Lorebook and for another group', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    lorebookSection(harness).open = false;
    harness.modal.setModelCatalog(buildCatalog(3));
    await settleApp();
    assert.equal(lorebookSection(harness).open, false);
    harness.modal.setModelCatalog(buildCatalog(2));
    await settleApp();
    assert.equal(lorebookSection(harness).open, false);

    const voice = lorebookById(harness, LorebookSuite.Id.VoiceSection);
    voice.open = true;
    await settleApp();
    lorebookById(harness, LorebookSuite.Id.VoiceSection).open = false;
    harness.modal.setModelCatalog(buildCatalog(3));
    await settleApp();
    assert.equal(lorebookById(harness, LorebookSuite.Id.VoiceSection).open, false);
    harness.modal.setModelCatalog(buildCatalog(2));
    await settleApp();
    assert.equal(lorebookById(harness, LorebookSuite.Id.VoiceSection).open, false);
  });

  it('keeps a section open that the operator opened when a redraw lands before the toggle event, with one pair of list requests', async () => {
    const harness = createLorebookHarness();
    lorebookSection(harness).open = true;
    harness.modal.setModelCatalog(buildCatalog(3));
    await waitUntil(() => lorebookById(harness, LorebookSuite.Id.Add) !== null);
    await settleApp();
    assert.equal(lorebookSection(harness).open, true);
    assert.equal(harness.server.requests.length, 2);
  });

  it('sends no further request for an add and a remove answered after the window closed, and reports each change once', async () => {
    const added = createLorebookHarness();
    await openLorebook(added);
    await clickLorebook(added, LorebookSuite.Id.Add);
    await typeIntoLorebook(added, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    const heldAdd = added.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Post }));
    const pendingAdd = lorebookById(added, LorebookSuite.Id.Save).dispatchEvent(LorebookSuite.Event.Click);
    await heldAdd.reached.promise;
    added.modal.close();
    const addRequests = added.server.requests.length;
    heldAdd.release();
    await pendingAdd;
    await settleApp();
    assert.equal(added.server.requests.length, addRequests);
    assert.equal(added.changes.count, 1);

    const removed = createLorebookHarness();
    await openLorebook(removed);
    const heldRemove = removed.server.hold(matchEntryRoute({
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}`,
    }));
    const pendingRemove = lorebookById(removed, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`)
      .dispatchEvent(LorebookSuite.Event.Click);
    await heldRemove.reached.promise;
    removed.modal.close();
    const removeRequests = removed.server.requests.length;
    heldRemove.release();
    await pendingRemove;
    await settleApp();
    assert.equal(removed.server.requests.length, removeRequests);
    assert.equal(removed.changes.count, 1);
  });

  it('pages by place: a row removed before the cursor does not shift the next page, even when the reload after the remove failed', async () => {
    const harness = createLorebookHarness({ entries: buildNumberedEntries(LorebookSuite.PagedCount) });
    await openLorebook(harness);
    harness.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${buildNumberedId(LorebookSuite.EntryId.NumberedPrefix, 0)}`);
    await clickLorebook(harness, LorebookSuite.Id.LoadMore);
    assert.deepEqual(readPagerTexts(harness), [formatShowing(LorebookSuite.PagedCount - 1, LorebookSuite.PagedCount - 1)]);
    assert.equal(lorebookById(harness, LorebookSuite.Id.LoadMore), null);
  });

  it('shows a history date in the local zone of the operator, not the UTC day', async () => {
    const previousZone = process.env.TZ;
    try {
      process.env.TZ = LorebookSuite.Tz.Name;
      const olderId = buildNumberedId(LorebookSuite.EntryId.VersionPrefix, 0);
      const harness = createLorebookHarness({
        entries: [
          buildLorebookEntry({
            id: olderId,
            kind: LorebookSuite.Kind.Want,
            text: LorebookSuite.Text.VersionPrefix,
            state: LorebookSuite.State.Replaced,
            position: 1,
            createdAt: LorebookSuite.Tz.Stamp,
          }),
          buildLorebookEntry({
            id: LorebookSuite.EntryId.VersionHead,
            kind: LorebookSuite.Kind.Want,
            text: LorebookSuite.Text.Added,
            replacesEntryId: olderId,
            hasHistory: true,
            position: 1,
          }),
        ],
      });
      await openLorebook(harness);
      await clickLorebook(harness, `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.VersionHead}`);
      const dateText = lorebookSection(harness)
        .querySelector(LorebookSuite.Css.HistoryItem)
        .querySelector(LorebookSuite.Css.Meta).textContent;
      assert.equal(dateText, LorebookSuite.Tz.Day);
    } finally {
      if (previousZone === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = previousZone;
      }
    }
  });

  it('puts focus on the text box of a neighbour row open in the editor, and skips a neighbour that is busy', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`);
    assert.equal(
      harness.documentRef.activeElement,
      lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`),
    );

    const busy = createLorebookHarness();
    await openLorebook(busy);
    const likeRow = busy.server.rows.find((row) => row.id === LorebookSuite.EntryId.Like);
    const heldRemove = busy.server.answerNext(
      matchEntryRoute({
        method: LorebookSuite.Method.Post,
        suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}`,
      }),
      { status: LorebookSuite.Status.Ok, body: likeRow },
      true,
    );
    const pendingRemove = lorebookById(busy, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`)
      .dispatchEvent(LorebookSuite.Event.Click);
    await heldRemove.reached.promise;
    await clickLorebook(busy, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`);
    assert.equal(
      busy.documentRef.activeElement,
      lorebookById(busy, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Direction}`),
    );
    heldRemove.release();
    await pendingRemove;
  });

  it('sends no request once the section is discarded: a late toggle, a second reload, further pages and a second refresh reload', async () => {
    const toggled = createLorebookHarness();
    lorebookSection(toggled).open = true;
    toggled.modal.close();
    await settleApp();
    assert.equal(toggled.server.requests.length, 0);

    const removed = createLorebookHarness();
    await openLorebook(removed);
    const heldCurrent = removed.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }));
    const pendingRemove = lorebookById(removed, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`)
      .dispatchEvent(LorebookSuite.Event.Click);
    await heldCurrent.reached.promise;
    removed.modal.close();
    const removeRequests = removed.server.requests.length;
    heldCurrent.release();
    await pendingRemove;
    await settleApp();
    assert.equal(removed.server.requests.length, removeRequests);
    assert.equal(removed.changes.count, 1);

    const added = createLorebookHarness({ entries: buildNumberedEntries(LorebookSuite.SixtyRows) });
    await openLorebook(added);
    await clickLorebook(added, LorebookSuite.Id.Add);
    const kindSelect = lorebookById(added, LorebookSuite.Id.Kind);
    kindSelect.value = LorebookSuite.Kind.Other;
    await kindSelect.dispatchEvent(LorebookSuite.Event.Change);
    await typeIntoLorebook(added, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    const heldPage = added.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }));
    const pendingAdd = lorebookById(added, LorebookSuite.Id.Save).dispatchEvent(LorebookSuite.Event.Click);
    await heldPage.reached.promise;
    added.modal.close();
    const addRequests = added.server.requests.length;
    heldPage.release();
    await pendingAdd;
    await settleApp();
    assert.equal(added.server.requests.length, addRequests);
    assert.equal(added.changes.count, 1);

    const refreshed = createLorebookHarness();
    await openLorebook(refreshed);
    refreshed.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(refreshed, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    const heldRefresh = refreshed.server.hold(matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }));
    const pendingRetry = lorebookById(refreshed, LorebookSuite.Id.Retry).dispatchEvent(LorebookSuite.Event.Click);
    await heldRefresh.reached.promise;
    refreshed.modal.close();
    const refreshRequests = refreshed.server.requests.length;
    heldRefresh.release();
    await pendingRetry;
    await settleApp();
    assert.equal(refreshed.server.requests.length, refreshRequests);
  });

  it('drops a message together with the add form, the row editor or the kind that produced it, and leaves other messages alone', async () => {
    const form = createLorebookHarness();
    await openLorebook(form);
    await clickLorebook(form, LorebookSuite.Id.Add);
    await clickLorebook(form, LorebookSuite.Id.Save);
    assert.deepEqual(readAlertTexts(form), [LorebookSuite.Label.TextRequired]);
    await clickLorebook(form, LorebookSuite.Id.Cancel);
    assert.deepEqual(readAlertTexts(form), []);

    const otherForm = createLorebookHarness();
    await openLorebook(otherForm);
    refuseNext(otherForm, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}`,
    });
    await clickLorebook(otherForm, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(otherForm, LorebookSuite.Id.Add);
    await clickLorebook(otherForm, LorebookSuite.Id.Cancel);
    assert.deepEqual(readAlertTexts(otherForm), [LorebookSuite.Message.TurnRunning]);

    const editor = createLorebookHarness();
    await openLorebook(editor);
    await clickLorebook(editor, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await typeIntoLorebook(editor, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`, LorebookSuite.Text.Edited);
    refuseNext(editor, { method: LorebookSuite.Method.Patch, suffix: `/${LorebookSuite.EntryId.Like}` });
    await clickLorebook(editor, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(editor), [LorebookSuite.Message.TurnRunning]);
    await clickLorebook(editor, `${LorebookSuite.Id.CancelPrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(editor), []);

    const otherEditor = createLorebookHarness();
    await openLorebook(otherEditor);
    await clickLorebook(otherEditor, LorebookSuite.Id.Add);
    await clickLorebook(otherEditor, LorebookSuite.Id.Save);
    await clickLorebook(otherEditor, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(otherEditor, `${LorebookSuite.Id.CancelPrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(otherEditor), [LorebookSuite.Label.TextRequired]);

    const kind = createLorebookHarness();
    await openLorebook(kind);
    await clickLorebook(kind, LorebookSuite.Id.Add);
    const kindSelect = lorebookById(kind, LorebookSuite.Id.Kind);
    kindSelect.value = LorebookSuite.Kind.Relationship;
    await kindSelect.dispatchEvent(LorebookSuite.Event.Change);
    await typeIntoLorebook(kind, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    await clickLorebook(kind, LorebookSuite.Id.Save);
    assert.deepEqual(readAlertTexts(kind), [LorebookSuite.Label.PersonRequired]);
    const changedKind = lorebookById(kind, LorebookSuite.Id.Kind);
    changedKind.value = LorebookSuite.Kind.Want;
    await changedKind.dispatchEvent(LorebookSuite.Event.Change);
    assert.deepEqual(readAlertTexts(kind), []);

    const otherKind = createLorebookHarness();
    await openLorebook(otherKind);
    refuseNext(otherKind, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}`,
    });
    await clickLorebook(otherKind, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(otherKind, LorebookSuite.Id.Add);
    const otherSelect = lorebookById(otherKind, LorebookSuite.Id.Kind);
    otherSelect.value = LorebookSuite.Kind.Want;
    await otherSelect.dispatchEvent(LorebookSuite.Event.Change);
    assert.deepEqual(readAlertTexts(otherKind), [LorebookSuite.Message.TurnRunning]);
  });

  it('drops a row message when a reload shows the row is gone, and keeps a message of another source', async () => {
    for (const hasRowMessage of [true, false]) {
      const harness = createLorebookHarness();
      await openLorebook(harness);
      harness.server.failNetworkNext(
        matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
        LorebookSuite.Message.Offline,
      );
      await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`);
      if (hasRowMessage) {
        refuseNext(harness, {
          method: LorebookSuite.Method.Post,
          suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}`,
        });
        await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
      } else {
        await clickLorebook(harness, LorebookSuite.Id.Add);
        await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
        refuseNext(harness, { method: LorebookSuite.Method.Post, suffix: LorebookSuite.NoSuffix });
        await clickLorebook(harness, LorebookSuite.Id.Save);
      }
      assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning, LorebookSuite.Label.RefreshFailed]);
      harness.server.rows.find((row) => row.id === LorebookSuite.EntryId.Like).state = LorebookSuite.State.Replaced;
      await clickLorebook(harness, LorebookSuite.Id.Retry);
      assert.deepEqual(readAlertTexts(harness), hasRowMessage ? [] : [LorebookSuite.Message.TurnRunning]);
    }
  });

  it('keeps a Remove refusal when the same row editor is cancelled, and judges a missing row once after all reloads of a Retry', async () => {
    const cancelled = createLorebookHarness();
    await openLorebook(cancelled);
    refuseNext(cancelled, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}`,
    });
    await clickLorebook(cancelled, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(cancelled, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(cancelled, `${LorebookSuite.Id.CancelPrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(cancelled), [LorebookSuite.Message.TurnRunning]);

    const moved = createLorebookHarness();
    await openLorebook(moved);
    moved.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(moved, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`);
    refuseNext(moved, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}`,
    });
    await clickLorebook(moved, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    moved.server.rows.find((row) => row.id === LorebookSuite.EntryId.Like).state = LorebookSuite.State.Retired;
    await clickLorebook(moved, LorebookSuite.Id.Retry);
    assert.deepEqual(readAlertTexts(moved), [LorebookSuite.Message.TurnRunning]);

    const history = createLorebookHarness();
    await openLorebook(history);
    history.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(history, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    history.server.failNext(
      matchEntryRoute({
        method: LorebookSuite.Method.Get,
        suffix: `/${LorebookSuite.EntryId.Relationship}${LorebookSuite.Action.History}`,
      }),
      { status: LorebookSuite.Status.Conflict, message: LorebookSuite.Message.TurnRunning },
    );
    await clickLorebook(history, `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.Relationship}`);
    assert.deepEqual(readAlertTexts(history), [LorebookSuite.Message.TurnRunning, LorebookSuite.Label.RefreshFailed]);
    history.server.rows.find((row) => row.id === LorebookSuite.EntryId.Relationship).state = LorebookSuite.State.Replaced;
    await clickLorebook(history, LorebookSuite.Id.Retry);
    assert.deepEqual(readAlertTexts(history), []);
  });

  it('drops an editor message when a Retry shows its row gone', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    harness.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`);
    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await typeIntoLorebook(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`, LorebookSuite.Text.Edited);
    refuseNext(harness, { method: LorebookSuite.Method.Patch, suffix: `/${LorebookSuite.EntryId.Like}` });
    await clickLorebook(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning, LorebookSuite.Label.RefreshFailed]);
    harness.server.rows.find((row) => row.id === LorebookSuite.EntryId.Like).state = LorebookSuite.State.Replaced;
    await clickLorebook(harness, LorebookSuite.Id.Retry);
    assert.deepEqual(readAlertTexts(harness), []);
  });

  it('clears the message of an editor that another row editor replaces, and keeps a message of another source', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await typeIntoLorebook(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`, LorebookSuite.Text.Edited);
    refuseNext(harness, { method: LorebookSuite.Method.Patch, suffix: `/${LorebookSuite.EntryId.Like}` });
    await clickLorebook(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning]);
    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Direction}`);
    assert.deepEqual(readAlertTexts(harness), []);

    const other = createLorebookHarness();
    await openLorebook(other);
    await clickLorebook(other, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(other, LorebookSuite.Id.Add);
    await clickLorebook(other, LorebookSuite.Id.Save);
    assert.deepEqual(readAlertTexts(other), [LorebookSuite.Label.TextRequired]);
    await clickLorebook(other, `${LorebookSuite.Id.CancelPrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(other, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(other, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Direction}`);
    assert.deepEqual(readAlertTexts(other), [LorebookSuite.Label.TextRequired]);
  });

  it('clears an editor message when Save with unchanged text closes the editor, and keeps a message of another source', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    const likeText = `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`;
    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await typeIntoLorebook(harness, likeText, LorebookSuite.Text.Edited);
    refuseNext(harness, { method: LorebookSuite.Method.Patch, suffix: `/${LorebookSuite.EntryId.Like}` });
    await clickLorebook(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning]);
    await typeIntoLorebook(harness, likeText, LorebookSuite.Text.LikeText);
    await clickLorebook(harness, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
    assert.equal(lorebookById(harness, likeText), null);
    assert.deepEqual(readAlertTexts(harness), []);

    const other = createLorebookHarness();
    await openLorebook(other);
    await clickLorebook(other, LorebookSuite.Id.Add);
    await clickLorebook(other, LorebookSuite.Id.Save);
    await clickLorebook(other, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(other, `${LorebookSuite.Id.SavePrefix}${LorebookSuite.EntryId.Like}`);
    assert.deepEqual(readAlertTexts(other), [LorebookSuite.Label.TextRequired]);
  });

  it('clears a failed History page message when the History panel closes, and keeps a message of another source', async () => {
    const historyId = `${LorebookSuite.Id.HistoryPrefix}${LorebookSuite.EntryId.VersionHead}`;
    const historyRoute = matchEntryRoute({
      method: LorebookSuite.Method.Get,
      suffix: `/${LorebookSuite.EntryId.VersionHead}${LorebookSuite.Action.History}`,
    });
    const harness = createLorebookHarness({ entries: buildVersionChain(LorebookSuite.PagedCount) });
    await openLorebook(harness);
    await clickLorebook(harness, historyId);
    harness.server.failNext(historyRoute, { status: LorebookSuite.Status.Conflict, message: LorebookSuite.Message.TurnRunning });
    await clickLorebook(harness, `${LorebookSuite.Id.HistoryMorePrefix}${LorebookSuite.EntryId.VersionHead}`);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning]);
    await clickLorebook(harness, historyId);
    assert.deepEqual(readAlertTexts(harness), []);

    const other = createLorebookHarness({ entries: buildVersionChain(LorebookSuite.PagedCount) });
    await openLorebook(other);
    await clickLorebook(other, historyId);
    await clickLorebook(other, LorebookSuite.Id.Add);
    await clickLorebook(other, LorebookSuite.Id.Save);
    await clickLorebook(other, historyId);
    assert.deepEqual(readAlertTexts(other), [LorebookSuite.Label.TextRequired]);
  });

  it('clears a retired list Load more or Restore message when the retired list collapses, and keeps a Remove refusal of a current row', async () => {
    const paged = createLorebookHarness({
      entries: buildNumberedEntries(LorebookSuite.PagedCount, {
        idPrefix: LorebookSuite.EntryId.RetiredNumberedPrefix,
        state: LorebookSuite.State.Retired,
      }),
    });
    await openLorebook(paged);
    await clickLorebook(paged, LorebookSuite.Id.RetiredToggle);
    paged.server.failNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Retired }),
      { status: LorebookSuite.Status.ServerError, message: LorebookSuite.Message.ListFailed },
    );
    await clickLorebook(paged, LorebookSuite.Id.RetiredLoadMore);
    assert.deepEqual(readAlertTexts(paged), [LorebookSuite.Message.ListFailed]);
    await clickLorebook(paged, LorebookSuite.Id.RetiredToggle);
    assert.deepEqual(readAlertTexts(paged), []);

    const restored = createLorebookHarness();
    await openLorebook(restored);
    await clickLorebook(restored, LorebookSuite.Id.RetiredToggle);
    refuseNext(restored, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.RetiredWant}${LorebookSuite.Action.Restore}`,
    });
    await clickLorebook(restored, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`);
    assert.deepEqual(readAlertTexts(restored), [LorebookSuite.Message.TurnRunning]);
    await clickLorebook(restored, LorebookSuite.Id.RetiredToggle);
    assert.deepEqual(readAlertTexts(restored), []);

    const removed = createLorebookHarness();
    await openLorebook(removed);
    refuseNext(removed, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}`,
    });
    await clickLorebook(removed, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    await clickLorebook(removed, LorebookSuite.Id.RetiredToggle);
    await clickLorebook(removed, LorebookSuite.Id.RetiredToggle);
    assert.deepEqual(readAlertTexts(removed), [LorebookSuite.Message.TurnRunning]);
  });

  it('tells a Remove refusal from a Restore refusal by its control, not by where the row is now', async () => {
    const removed = createLorebookHarness();
    await openLorebook(removed);
    removed.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(removed, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`);
    refuseNext(removed, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.Like}${LorebookSuite.Action.Retire}`,
    });
    await clickLorebook(removed, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Like}`);
    removed.server.rows.find((row) => row.id === LorebookSuite.EntryId.Like).state = LorebookSuite.State.Retired;
    await clickLorebook(removed, LorebookSuite.Id.Retry);
    await clickLorebook(removed, LorebookSuite.Id.RetiredToggle);
    await clickLorebook(removed, LorebookSuite.Id.RetiredToggle);
    assert.deepEqual(readAlertTexts(removed), [LorebookSuite.Message.TurnRunning]);

    const restored = createLorebookHarness();
    await openLorebook(restored);
    restored.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(restored, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`);
    await clickLorebook(restored, LorebookSuite.Id.RetiredToggle);
    refuseNext(restored, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.RetiredWant}${LorebookSuite.Action.Restore}`,
    });
    await clickLorebook(restored, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`);
    restored.server.rows.find((row) => row.id === LorebookSuite.EntryId.RetiredWant).state = LorebookSuite.State.Current;
    await clickLorebook(restored, LorebookSuite.Id.Retry);
    assert.deepEqual(readAlertTexts(restored), [LorebookSuite.Message.TurnRunning]);
    await clickLorebook(restored, LorebookSuite.Id.RetiredToggle);
    assert.deepEqual(readAlertTexts(restored), []);
  });

  it('drops a Restore refusal when a Retry shows its row gone from both lists', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    harness.server.failNetworkNext(
      matchEntryRoute({ method: LorebookSuite.Method.Get, state: LorebookSuite.State.Current }),
      LorebookSuite.Message.Offline,
    );
    await clickLorebook(harness, `${LorebookSuite.Id.RemovePrefix}${LorebookSuite.EntryId.Relationship}`);
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    refuseNext(harness, {
      method: LorebookSuite.Method.Post,
      suffix: `/${LorebookSuite.EntryId.RetiredWant}${LorebookSuite.Action.Restore}`,
    });
    await clickLorebook(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning, LorebookSuite.Label.RefreshFailed]);
    harness.server.rows.find((row) => row.id === LorebookSuite.EntryId.RetiredWant).state = LorebookSuite.State.Replaced;
    await clickLorebook(harness, LorebookSuite.Id.Retry);
    assert.deepEqual(readAlertTexts(harness), []);
  });

  it('clears a Restore refusal only when the retired list collapses, not when it opens', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    const held = harness.server.answerNext(
      matchEntryRoute({
        method: LorebookSuite.Method.Post,
        suffix: `/${LorebookSuite.EntryId.RetiredWant}${LorebookSuite.Action.Restore}`,
      }),
      { status: LorebookSuite.Status.Conflict, body: { error: LorebookSuite.Message.TurnRunning } },
      true,
    );
    const pending = lorebookById(harness, `${LorebookSuite.Id.RestorePrefix}${LorebookSuite.EntryId.RetiredWant}`)
      .dispatchEvent(LorebookSuite.Event.Click);
    await held.reached.promise;
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    held.release();
    await pending;
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning]);
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    assert.deepEqual(readAlertTexts(harness), [LorebookSuite.Message.TurnRunning]);
    await clickLorebook(harness, LorebookSuite.Id.RetiredToggle);
    assert.deepEqual(readAlertTexts(harness), []);
  });

  it('ignores the toggle event of an element that was replaced, so a close made on the new element stands without a request', async () => {
    const harness = createLorebookHarness();
    lorebookSection(harness).open = true;
    harness.modal.setModelCatalog(buildCatalog(3));
    lorebookSection(harness).open = false;
    await settleApp();
    assert.equal(harness.server.requests.length, 0);
    assert.equal(lorebookSection(harness).open, false);
  });

  it('removes the section when a card save turns a saved character into the player', async () => {
    const harness = createLorebookHarness({
      saveAnswer: { ...buildCharacter(), ...LorebookSuite.PlayerOverrides, warnings: [LorebookSuite.Message.Warning] },
    });
    await openLorebook(harness);
    await harness.modalRoot.querySelector(LorebookSuite.Selector.Form).dispatchEvent(LorebookSuite.Event.Submit);
    assert.equal(lorebookSection(harness), null);
  });

  it('keeps typed entry text and focus across a catalog refresh, a toggled group and a speech example', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Typed);
    const textInput = lorebookById(harness, LorebookSuite.Id.Text);
    textInput.focus();
    textInput.selectionStart = 2;
    textInput.selectionEnd = 4;

    harness.modal.setModelCatalog(buildCatalog(3));
    assert.equal(harness.documentRef.activeElement, lorebookById(harness, LorebookSuite.Id.Text));
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text).selectionStart, 2);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text).selectionEnd, 4);

    const voice = lorebookById(harness, LorebookSuite.Id.VoiceSection);
    voice.open = true;
    await voice.dispatchEvent(LorebookSuite.Event.Toggle);
    await clickLorebook(harness, LorebookSuite.Id.ExampleAdd);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text).value, LorebookSuite.Text.Typed);
    assert.equal(lorebookSection(harness).open, true);

    harness.modal.setModelCatalog(buildCatalog(2));
    await clickLorebook(harness, `${LorebookSuite.Id.EditPrefix}${LorebookSuite.EntryId.Like}`);
    await typeIntoLorebook(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`, LorebookSuite.Text.Edited);
    harness.modal.setModelCatalog(buildCatalog(3));
    assert.equal(lorebookById(harness, `${LorebookSuite.Id.TextPrefix}${LorebookSuite.EntryId.Like}`).value, LorebookSuite.Text.Edited);
    assert.equal(lorebookById(harness, LorebookSuite.Id.Text).value, LorebookSuite.Text.Typed);
  });

  it('leaves the card alone: no entry data in the card payload, window Cancel after an add sends no card request and keeps the entry', async () => {
    const harness = createLorebookHarness();
    await openLorebook(harness);
    await clickLorebook(harness, LorebookSuite.Id.Add);
    await typeIntoLorebook(harness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    await clickLorebook(harness, LorebookSuite.Id.Save);
    assert.deepEqual(
      findAllButtonLabels(harness.modalRoot.querySelector(LorebookSuite.Selector.Footer)),
      [LorebookSuite.Label.Cancel, LorebookSuite.Label.Save],
    );

    await harness.modalRoot.querySelector(LorebookSuite.Selector.Form).dispatchEvent(LorebookSuite.Event.Submit);
    assert.equal(harness.savedPayloads.length, 1);
    assert.deepEqual(
      Object.keys(harness.savedPayloads[0]).sort(),
      ['aliases', 'avatarInitials', 'avatarToken', 'card', 'isPlayer', 'modelOverride', 'name', 'slug', 'tier'],
    );
    assert.equal(JSON.stringify(harness.savedPayloads[0]).includes(LorebookSuite.Text.Added), false);

    const second = createLorebookHarness();
    await openLorebook(second);
    await clickLorebook(second, LorebookSuite.Id.Add);
    await typeIntoLorebook(second, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
    await clickLorebook(second, LorebookSuite.Id.Save);
    await clickLorebook(second, LorebookSuite.Id.WindowCancel);
    assert.equal(second.savedPayloads.length, 0);
    assert.equal(second.modalRoot.querySelector(LorebookSuite.Css.ModalBackdrop), null);
    assert.ok(second.server.rows.some((row) => row.text === LorebookSuite.Text.Added));
    assert.equal(listServerRequests(second, LorebookSuite.Method.Patch).length, 0);
  });

  it('rebuilds the section for a character that becomes saved in the same window, and drops it when she became the player', async () => {
    const savedCharacter = {
      ...buildCharacter({ id: LorebookSuite.SavedCharacterId, name: LorebookSuite.Text.SavedName, slug: LorebookSuite.Text.SavedSlug }),
      warnings: [LorebookSuite.Message.Warning],
    };
    const harness = createLorebookHarness({
      character: null,
      saveAnswer: savedCharacter,
      entries: [
        buildLorebookEntry({
          id: LorebookSuite.EntryId.Saved,
          characterId: LorebookSuite.SavedCharacterId,
          kind: LorebookSuite.Kind.Want,
          text: LorebookSuite.Text.Added,
          position: 1,
        }),
      ],
    });
    const details = lorebookSection(harness);
    details.open = true;
    await details.dispatchEvent(LorebookSuite.Event.Toggle);
    assert.ok(lorebookSection(harness).textContent.includes(LorebookSuite.Label.Unsaved));

    await typeIntoLorebook(harness, LorebookSuite.Id.NameInput, LorebookSuite.Text.SavedName);
    await harness.modalRoot.querySelector(LorebookSuite.Selector.Form).dispatchEvent(LorebookSuite.Event.Submit);
    await waitUntil(() => lorebookById(harness, LorebookSuite.Id.Add) !== null);
    assert.equal(lorebookSection(harness).open, true);
    assert.deepEqual(readCurrentTexts(harness), [LorebookSuite.Text.Added]);
    assert.ok(harness.server.requests.every((record) => record.path.includes(LorebookSuite.SavedCharacterId)));

    const playerAnswer = { ...savedCharacter, ...LorebookSuite.PlayerOverrides };
    const asPlayer = createLorebookHarness({ character: null, saveAnswer: playerAnswer });
    await typeIntoLorebook(asPlayer, LorebookSuite.Id.NameInput, LorebookSuite.Text.SavedName);
    await asPlayer.modalRoot.querySelector(LorebookSuite.Selector.Form).dispatchEvent(LorebookSuite.Event.Submit);
    assert.equal(lorebookSection(asPlayer), null);
  });

  it('reaches the entry routes of the open character through the app, with the active campaign', async () => {
    const entries = createEntryServer({ entries: buildStandardEntries() });
    const harness = createBrowserHarness({
      castItems: [buildCharacter()],
      routeOverride: async (request) => (
        LorebookSuite.RoutePattern.test(request.path) ? entries.handle(request) : null
      ),
    });
    await harness.app.init();
    const drawerEl = harness.shell.querySelector(LorebookSuite.Selector.Drawer);
    const modalRoot = harness.shell.querySelector(LorebookSuite.Selector.ModalRoot);
    await harness.shell.querySelector(LorebookSuite.Selector.DrawerToggle).dispatchEvent(LorebookSuite.Event.Click);
    await findButton(drawerEl, LorebookSuite.CastTab).dispatchEvent(LorebookSuite.Event.Click);
    await findButton(drawerEl, LorebookSuite.Label.Edit).dispatchEvent(LorebookSuite.Event.Click);

    const details = modalRoot.querySelector(`#${LorebookSuite.SectionId}`);
    details.open = true;
    await details.dispatchEvent(LorebookSuite.Event.Toggle);
    await waitUntil(() => modalRoot.querySelector(`#${LorebookSuite.Id.Add}`) !== null);
    assert.deepEqual(
      entries.requests.map((record) => record.path),
      [
        `${LorebookSuite.ApiRoot}${LorebookSuite.CharacterId}${LorebookSuite.EntriesSegment}`,
        `${LorebookSuite.ApiRoot}${LorebookSuite.CharacterId}${LorebookSuite.EntriesSegment}`,
      ],
    );
    assert.deepEqual(harness.unexpected, []);
  });
});

describe('Brain tab Round block', () => {
  const BRAIN_SUITE = Object.freeze({
    Count: Object.freeze({
      None: 0,
      One: 1,
      Two: 2,
      Three: 3,
      Eight: 8,
      PageSize: 25,
      Total: 30,
      Thousand: 1000,
      Four: 4,
      Five: 5,
    }),
    Caret: 2,
    TurnsInFull: 50,
    Fixture: Object.freeze({
      RoundId: 'round-1',
      RowId: 'row-1',
      CostUsd: 0.014,
      CharacterIdPrefix: 'char-',
      SlugPrefix: 'slug-',
      StaleSummaryId: 'summary-9',
      Summary: Object.freeze({
        First: Object.freeze({ id: 'summary-1', fromSeq: 1, toSeq: 40, turnCount: 40 }),
        Second: Object.freeze({ id: 'summary-2', fromSeq: 41, toSeq: 80 }),
        Third: Object.freeze({ id: 'summary-3', fromSeq: 81, toSeq: 120 }),
      }),
    }),
    Index: Object.freeze({ First: 0, Second: 1, Detail: 0, LastRow: 1 }),
    Tab: Object.freeze({
      Id: 'brain',
      Other: 'scene',
      Cast: 'cast',
      Memory: 'memory',
      Settings: 'settings',
      Labels: Object.freeze(['Scene', 'Cast', 'Glossary', 'Memory', 'Findings', 'Brain', 'Settings']),
    }),
    Selector: Object.freeze({
      Drawer: '#inspector-drawer',
      Backdrop: '#drawer-backdrop',
      DrawerToggle: '#inspector-toggle-btn',
      TabButton: '.tab-btn',
      Pill: '.tag-pill',
      Alert: '.inline-alert',
      Meta: '.item-meta',
      Card: '.item-card',
      Title: '.item-title',
      SectionTitle: '.section-title',
      Pager: '.pager-footer',
      Summary: '.brain-summary',
      SummaryText: '.brain-summary-text',
      Button: 'button',
      Input: 'input',
    }),
    InputType: Object.freeze({ Search: 'search' }),
    Id: Object.freeze({
      BrainTab: 'drawer-tab-brain',
      Retry: 'brain-retry',
      RunAll: 'brain-run-all',
      Stop: 'brain-stop',
      CharactersMore: 'brain-characters-more',
      CardPrefix: 'brain-character-',
      RunPrefix: 'brain-run-',
      SummariesPrefix: 'brain-summaries-',
      SummariesMorePrefix: 'brain-summaries-more-',
      SceneLocation: 'scene-location-input',
      SettingsTurns: 'settings-brain-round-turns',
    }),
    Class: Object.freeze({
      Warning: 'is-warning',
      Danger: 'is-danger',
      Primary: 'btn-primary',
      Loading: 'is-loading',
      Actions: 'action-row-end',
      Open: 'is-open',
    }),
    Attribute: Object.freeze({
      Role: 'role',
      Alert: 'alert',
      Expanded: 'aria-expanded',
      Selected: 'aria-selected',
      True: 'true',
      False: 'false',
    }),
    Event: Object.freeze({ Click: 'click', Input: 'input', Submit: 'submit', Change: 'change' }),
    Http: Object.freeze({ Get: 'GET', Post: 'POST', Patch: 'PATCH', Delete: 'DELETE' }),
    Query: Object.freeze({ Limit: 'limit', After: 'after' }),
    CampaignId: Object.freeze({ First: 'camp-1', Second: 'camp-2' }),
    Person: Object.freeze({
      Lize: Object.freeze({ characterId: 'char-lize', name: 'Lize', slug: 'lize' }),
      Frost: Object.freeze({ characterId: 'char-frost', name: 'Frost', slug: 'frost' }),
      Gamel: Object.freeze({ characterId: 'char-gamel', name: 'Gamel', slug: 'gamel' }),
      Vera: Object.freeze({ characterId: 'char-vera', name: 'Vera', slug: 'vera' }),
      Ghost: Object.freeze({ characterId: 'char-ghost', name: 'Ghost', slug: 'ghost' }),
    }),
    Reason: Object.freeze({ ProposalsWaiting: 'proposals_waiting', NothingNew: 'nothing_new' }),
    RowState: Object.freeze({
      Queued: 'queued',
      Running: 'running',
      Done: 'done',
      Failed: 'failed',
      Interrupted: 'interrupted',
    }),
    Cursor: Object.freeze({ Characters: 'cursor-characters', Summaries: 'cursor-summaries', FirstKey: 'first' }),
    Moment: Object.freeze({
      Evening: Object.freeze({ year: 2026, monthIndex: 10, day: 28, hours: 21, minutes: 14 }),
      Morning: Object.freeze({ year: 2026, monthIndex: 0, day: 5, hours: 3, minutes: 7 }),
      Midnight: Object.freeze({ year: 2026, monthIndex: 11, day: 31, hours: 23, minutes: 59 }),
    }),
    Notice: Object.freeze({
      Banner: '#approval-banner',
      BannerText: '#approval-banner-text',
      Review: '#approval-banner-review',
      HiddenClass: 'is-hidden',
      Empty: '',
      TextByCount: Object.freeze([
        '',
        'Brain: 1 entry waits for your approval',
        'Brain: 2 entries wait for your approval',
        'Brain: 3 entries wait for your approval',
        'Brain: 4 entries wait for your approval',
      ]),
      Cases: Object.freeze([
        Object.freeze({ name: 'zero', pending: 0, needsReview: 0 }),
        Object.freeze({ name: 'one proposal', pending: 1, needsReview: 0 }),
        Object.freeze({ name: 'one entry to review', pending: 0, needsReview: 1 }),
        Object.freeze({ name: 'proposals and entries together', pending: 2, needsReview: 1 }),
      ]),
    }),
    Text: Object.freeze({
      Title: 'Round',
      Loading: 'Loading brain...',
      Down: 'Brain is down.',
      NoCampaign: 'Select or create a campaign to see its brain.',
      NotConfigured: 'Brain round model is not configured. Set it in Settings.',
      NothingForAny: 'Nothing new for any main character since the last round.',
      RunAllOne: 'Run all (1)',
      RunAllTwo: 'Run all (2)',
      LoadMore: 'Load more',
      Working: 'Loading...',
      Starting: 'Starting...',
      Stopping: 'Stopping...',
      LoadingSummaries: 'Loading summaries...',
      SummariesToggle: 'Summaries (3)',
      SummariesThousand: 'Summaries (1,000)',
      OutOfDate: 'Out of date',
      ShowingPrefix: 'Showing ',
      ShowingFirstPage: 'Showing 25 of 30',
      ShowingAll: 'Showing 30 of 30',
      ShowingTwoOfTwo: 'Showing 2 of 2',
      ShowingTwoOfThree: 'Showing 2 of 3',
      ShowingThreeOfThree: 'Showing 3 of 3',
      LastRoundPrefix: 'Last round: ',
      LineJoin: ': ',
      PillThree: '3',
      PillTwo: '2',
      NamePrefix: 'Name ',
      Waiting: 'waiting',
      Thinking: 'thinking...',
      Summarising: 'summarising, 2 written',
      Failed: 'failed: Boom',
      Boom: 'Boom',
      FirstTitle: 'Turns 1 to 40',
      SecondTitle: 'Turns 41 to 80',
      ThirdTitle: 'Turns 81 to 120',
      FirstText: 'First line.\nSecond line.',
      SecondText: 'Another stretch.',
      ThirdText: 'The last stretch.',
      StaleText: 'An older answer.',
      FreshText: 'A newer answer.',
      NoRoundLine: 'Last round: 28 Nov 21:14, 1 character, 3 proposals, $0.01',
    }),
    DoneBase: Object.freeze({
      proposals: 0,
      readTurns: 0,
      summarisedTurns: 0,
      skippedTurns: 0,
      droppedTags: 0,
      truncated: false,
    }),
    DoneCases: Object.freeze([
      Object.freeze({ name: 'bare', fields: Object.freeze({}), text: 'done, 0 proposals, 0 turns in full' }),
      Object.freeze({
        name: 'singular',
        fields: Object.freeze({ proposals: 1, readTurns: 1 }),
        text: 'done, 1 proposal, 1 turn in full',
      }),
      Object.freeze({
        name: 'summarised',
        fields: Object.freeze({ proposals: 4, readTurns: 50, summarisedTurns: 20 }),
        text: 'done, 4 proposals, 50 turns in full, 20 summarised',
      }),
      Object.freeze({
        name: 'left out',
        fields: Object.freeze({ skippedTurns: 3 }),
        text: 'done, 0 proposals, 0 turns in full, 3 left out',
      }),
      Object.freeze({
        name: 'one tag dropped',
        fields: Object.freeze({ droppedTags: 1 }),
        text: 'done, 0 proposals, 0 turns in full, 1 tag dropped',
      }),
      Object.freeze({
        name: 'two tags dropped',
        fields: Object.freeze({ droppedTags: 2 }),
        text: 'done, 0 proposals, 0 turns in full, 2 tags dropped',
      }),
      Object.freeze({
        name: 'answer cut off',
        fields: Object.freeze({ truncated: true }),
        text: 'done, 0 proposals, 0 turns in full, answer cut off',
      }),
      Object.freeze({
        name: 'thousands',
        fields: Object.freeze({ readTurns: 1384 }),
        text: 'done, 0 proposals, 1,384 turns in full',
      }),
      Object.freeze({
        name: 'everything',
        fields: Object.freeze({
          proposals: 4,
          readTurns: 50,
          summarisedTurns: 20,
          skippedTurns: 3,
          droppedTags: 2,
          truncated: true,
        }),
        text: 'done, 4 proposals, 50 turns in full, 20 summarised, 3 left out, 2 tags dropped, answer cut off',
      }),
    ]),
    StateCases: Object.freeze([
      Object.freeze({ name: 'queued', row: Object.freeze({ state: 'queued' }), text: 'waiting' }),
      Object.freeze({ name: 'running', row: Object.freeze({ state: 'running' }), text: 'thinking...' }),
      Object.freeze({
        name: 'failed',
        row: Object.freeze({ state: 'failed', message: 'Model refused.' }),
        text: 'failed: Model refused.',
      }),
      Object.freeze({ name: 'interrupted bare', row: Object.freeze({ state: 'interrupted' }), text: 'interrupted' }),
      Object.freeze({
        name: 'interrupted with message',
        row: Object.freeze({ state: 'interrupted', message: 'Stopped by the operator.' }),
        text: 'interrupted: Stopped by the operator.',
      }),
    ]),
    LastRoundCases: Object.freeze([
      Object.freeze({
        name: 'with cost',
        moment: 'Evening',
        characters: 1,
        proposals: 3,
        costUsd: 0.014,
        text: 'Last round: 28 Nov 21:14, 1 character, 3 proposals, $0.01',
      }),
      Object.freeze({
        name: 'without cost, padded time',
        moment: 'Morning',
        characters: 2,
        proposals: 1,
        costUsd: null,
        text: 'Last round: 5 Jan 03:07, 2 characters, 1 proposal',
      }),
      Object.freeze({
        name: 'zero cost',
        moment: 'Evening',
        characters: 1,
        proposals: 3,
        costUsd: 0,
        text: 'Last round: 28 Nov 21:14, 1 character, 3 proposals, $0.00',
      }),
      Object.freeze({
        name: 'two decimals',
        moment: 'Midnight',
        characters: 1,
        proposals: 0,
        costUsd: 0.5,
        text: 'Last round: 31 Dec 23:59, 1 character, 0 proposals, $0.50',
      }),
    ]),
    LineCases: Object.freeze([
      Object.freeze({
        name: 'proposals waiting',
        row: Object.freeze({ covered: false, reason: 'proposals_waiting', pendingProposals: 3 }),
        expected: '3 proposals waiting',
      }),
      Object.freeze({
        name: 'one proposal waiting',
        row: Object.freeze({ covered: false, reason: 'proposals_waiting', pendingProposals: 1 }),
        expected: '1 proposal waiting',
      }),
      Object.freeze({
        name: 'nothing new',
        row: Object.freeze({ covered: false, reason: 'nothing_new', newTurns: 0 }),
        expected: 'nothing new',
      }),
      Object.freeze({
        name: 'small count with a draft',
        row: Object.freeze({ newTurns: 8, draft: true }),
        expected: '8 new turns, card will be drafted',
      }),
      Object.freeze({ name: 'one new turn', row: Object.freeze({ newTurns: 1 }), expected: '1 new turn' }),
      Object.freeze({ name: 'exactly N', row: Object.freeze({ newTurns: 50 }), expected: '50 new turns' }),
      Object.freeze({
        name: 'N plus one',
        row: Object.freeze({ newTurns: 51 }),
        expected: '51 new turns: about 50 in full, about 1 older in 1 summary',
      }),
      Object.freeze({
        name: 'estimate',
        row: Object.freeze({ newTurns: 164 }),
        expected: '164 new turns: about 50 in full, about 114 older in 3 summaries',
      }),
      Object.freeze({
        name: 'one stored summary',
        row: Object.freeze({ newTurns: 164, storedSummaries: 1 }),
        expected: '164 new turns: about 50 in full, about 114 older in 3 summaries, 1 already written',
      }),
      Object.freeze({
        name: 'stored summaries below the estimate',
        row: Object.freeze({ newTurns: 164, storedSummaries: 2 }),
        expected: '164 new turns: about 50 in full, about 114 older in 3 summaries, 2 already written',
      }),
      Object.freeze({
        name: 'stored summaries equal to the estimate',
        row: Object.freeze({ newTurns: 164, storedSummaries: 3 }),
        expected: '164 new turns: about 50 in full, about 114 older in 3 summaries, 3 already written',
      }),
      Object.freeze({
        name: 'stored summaries above the estimate',
        row: Object.freeze({ newTurns: 164, storedSummaries: 5 }),
        expected: '164 new turns: about 50 in full, about 114 older in 5 summaries, 5 already written',
      }),
      Object.freeze({
        name: 'thousands in the estimate',
        row: Object.freeze({ newTurns: 5000 }),
        expected: '5,000 new turns: about 50 in full, about 4,950 older in 99 summaries',
      }),
      Object.freeze({
        name: 'first round',
        row: Object.freeze({ newTurns: 1384, firstRound: true }),
        expected: '1,384 new turns: about 50 in full, older ones left to the book',
      }),
      Object.freeze({
        name: 'first round just over N',
        row: Object.freeze({ newTurns: 51, firstRound: true }),
        expected: '51 new turns: about 50 in full, older ones left to the book',
      }),
      Object.freeze({
        name: 'first round at N',
        row: Object.freeze({ newTurns: 50, firstRound: true }),
        expected: '50 new turns',
      }),
      Object.freeze({
        name: 'one stale summary only',
        row: Object.freeze({ newTurns: 0, staleSummaries: 1 }),
        expected: '1 summary to rewrite',
      }),
      Object.freeze({
        name: 'several stale summaries only',
        row: Object.freeze({ newTurns: 0, staleSummaries: 3 }),
        expected: '3 summaries to rewrite',
      }),
      Object.freeze({
        name: 'every part',
        row: Object.freeze({ newTurns: 164, draft: true, staleSummaries: 2 }),
        expected: '164 new turns: about 50 in full, about 114 older in 3 summaries, card will be drafted, '
          + '2 summaries to rewrite',
      }),
      Object.freeze({
        name: 'N not set',
        turns: null,
        row: Object.freeze({ newTurns: 164 }),
        expected: '164 new turns',
      }),
      Object.freeze({
        name: 'N not set, first round',
        turns: null,
        row: Object.freeze({ newTurns: 1384, firstRound: true }),
        expected: '1,384 new turns',
      }),
    ]),
    RunFocusIds: Object.freeze(['brain-run-char-lize', 'brain-run-all']),
    SseEvent: Object.freeze({
      Started: 'round_started',
      CharacterStarted: 'character_started',
      SummaryDone: 'summary_done',
      CharacterDone: 'character_done',
      CharacterFailed: 'character_failed',
      Done: 'done',
      Error: 'error',
    }),
    Lists: Object.freeze({
      Id: Object.freeze({
        ProposalsHeading: 'brain-proposals-heading',
        ReviewHeading: 'brain-review-heading',
        ProposalsMore: 'brain-proposals-more',
        ReviewMore: 'brain-review-more',
        ProposalsShow: 'brain-proposals-show',
        ReviewShow: 'brain-review-show',
        ProposalPrefix: 'brain-proposal-',
        ReviewPrefix: 'brain-review-',
        AcceptAllPrefix: 'brain-accept-all-',
        EditPrefix: 'brain-edit-',
        EditTextPrefix: 'brain-edit-text-',
        DropPrefix: 'brain-drop-',
        AcceptPrefix: 'brain-accept-',
        RemovePrefix: 'brain-remove-',
        RestorePrefix: 'brain-restore-',
        KeepPrefix: 'brain-keep-',
      }),
      Selector: Object.freeze({
        ListLine: '.brain-list-line',
        Refreshing: '.brain-list-refreshing',
        RowText: '.brain-proposal-text',
        Marker: '.required-marker',
        GroupHead: '.item-card-row',
        Label: 'label',
        Textarea: 'textarea',
      }),
      Tag: Object.freeze({ Input: 'INPUT', Textarea: 'TEXTAREA' }),
      Attribute: Object.freeze({ Required: 'aria-required', For: 'for', TabIndex: 'tabindex', Minus: '-1' }),
      Action: Object.freeze({ Add: 'add', Replace: 'replace', Retire: 'retire', Field: 'field' }),
      Kind: Object.freeze({
        Like: 'like',
        Relationship: 'relationship',
        Habit: 'habit',
        Belief: 'belief',
        Want: 'want',
      }),
      FieldName: Object.freeze({ Hair: 'hair' }),
      State: Object.freeze({ Current: 'current', Retired: 'retired' }),
      ProposalId: Object.freeze({
        Add: 'prop-add',
        Replace: 'prop-replace',
        Retire: 'prop-retire',
        Field: 'prop-field',
        Refused: 'prop-refused',
        First: 'prop-1',
        Second: 'prop-2',
        Third: 'prop-3',
        Fourth: 'prop-4',
      }),
      EntryId: Object.freeze({ Current: 'entry-1', Retired: 'entry-2', Third: 'entry-3' }),
      Cursor: Object.freeze({ Proposals: 'cursor-proposals', Review: 'cursor-review' }),
      Label: Object.freeze({
        Edit: 'Edit',
        Cancel: 'Cancel',
        Drop: 'Drop',
        Accept: 'Accept',
        AcceptAll: 'Accept all',
        Remove: 'Remove',
        Restore: 'Restore',
        Keep: 'Keep',
        Show: 'Show',
      }),
      Count: Object.freeze({ Pending: 'pending', NeedsReview: 'needsReview' }),
      Refresh: Object.freeze({
        DebounceMs: 500,
        RequestLimit: '50',
        RestLimit: '1',
        FirstPageLimit: '25',
        BigCount: 51,
        MoreCursor: '25',
        SecondCursor: '50',
        ProposalIdPrefix: 'prop-n-',
      }),
      Text: Object.freeze({
        ListChanged: 'List changed',
        Refreshing: 'Refreshing...',
        ChangedProposalText: 'Likes strong coffee.',
        HeldOneMore: 'one more row',
        HeldOneFewer: 'one row fewer',
        HeldReordered: 'the same rows in another order',
        WaitingTitle: 'Waiting for your approval',
        ReviewTitle: 'Needs review',
        Loading: 'Loading...',
        ProposalsEmpty: 'Nothing waits for your approval.',
        ReviewEmpty: 'Nothing needs review.',
        ChangedTurn: 'Based on a turn that has since changed.',
        FinishEdit: 'Finish or cancel the open edit first.',
        RequiredMarker: '*',
        HeadNew: 'New: Like',
        HeadChange: 'Change: Relationship with Frost',
        HeadRetire: 'Retire: Habit',
        HeadCard: 'Card: Hair',
        AddText: 'Likes strong tea.',
        CurrentText: 'Trusts Frost.',
        ReplaceText: 'Trusts Frost with her life.',
        Was: 'was: Trusts Frost.',
        Now: 'now: Trusts Frost with her life.',
        RetireText: 'Bites her nails.',
        FieldText: 'Silver, cropped short.',
        Refusal: 'The entry changed since this proposal was made.',
        Typed: 'Likes weak tea.',
        TypedField: 'Silver and long.',
        TypedOther: 'Likes no tea.',
        ReviewCurrentText: 'Fears deep water.',
        ReviewRetiredText: 'Used to fear fire.',
        ReviewCurrentLine: 'Lize, Belief: Fears deep water.',
        ReviewRetiredLine: 'Lize, Want: Used to fear fire.',
        ReviewRelationshipLine: 'Frost, Relationship with Lize: Owes her a debt.',
        ReviewRelationshipText: 'Owes her a debt.',
        Message: 'That proposal was already settled.',
        AcceptAllError: 'The proposals changed. Reload and try again.',
        Report: '2 accepted, 1 could not be applied.',
        ReportAnswer: Object.freeze({ accepted: 2, skipped: 1 }),
        ShowingOneOfOne: 'Showing 1 of 1',
        ShowingTwoOfTwo: 'Showing 2 of 2',
        ShowingOneOfTwo: 'Showing 1 of 2',
        ShowingTwoOfThree: 'Showing 2 of 3',
        ShowingThreeOfThree: 'Showing 3 of 3',
        ShowingZeroOfOne: 'Showing 0 of 1',
        PillTwo: '2',
        PillOne: '1',
        Plain: 'Plain proposal text.',
      }),
      PagerCases: Object.freeze([
        Object.freeze({
          isProposals: true,
          heading: 'brain-proposals-heading',
          more: 'brain-proposals-more',
          cursor: 'cursor-proposals',
          called: 'moreProposals',
          set: 'setBrainProposalsPage',
        }),
        Object.freeze({
          isProposals: false,
          heading: 'brain-review-heading',
          more: 'brain-review-more',
          cursor: 'cursor-review',
          called: 'moreReview',
          set: 'setBrainReviewPage',
        }),
      ]),
      KindCases: Object.freeze([
        Object.freeze({ kind: 'direction', aboutName: null, expected: 'Direction' }),
        Object.freeze({ kind: 'status', aboutName: null, expected: 'Status' }),
        Object.freeze({ kind: 'relationship', aboutName: 'Frost', expected: 'Relationship with Frost' }),
        Object.freeze({ kind: 'want', aboutName: null, expected: 'Want' }),
        Object.freeze({ kind: 'belief', aboutName: null, expected: 'Belief' }),
        Object.freeze({ kind: 'like', aboutName: null, expected: 'Like' }),
        Object.freeze({ kind: 'dislike', aboutName: null, expected: 'Dislike' }),
        Object.freeze({ kind: 'sexual_preference', aboutName: null, expected: 'Sexual preference' }),
        Object.freeze({ kind: 'trait', aboutName: null, expected: 'Trait' }),
        Object.freeze({ kind: 'habit', aboutName: null, expected: 'Habit' }),
        Object.freeze({ kind: 'ability', aboutName: null, expected: 'Ability' }),
        Object.freeze({ kind: 'other', aboutName: null, expected: 'Other' }),
      ]),
      FieldCases: Object.freeze([
        Object.freeze({ name: 'age', expected: 'Age' }),
        Object.freeze({ name: 'features', expected: 'Distinguishing features' }),
        Object.freeze({ name: 'personalitySummary', expected: 'Personality summary' }),
        Object.freeze({ name: 'sexualityOrientation', expected: 'Orientation' }),
        Object.freeze({ name: 'speakingQuirks', expected: 'Speech quirks' }),
        Object.freeze({ name: 'characterNote', expected: 'Character note' }),
      ]),
    }),
  });

  /**
   * @param {object} overrides
   * @returns {object}
   */
  function buildRow(overrides = {}) {
    return {
      ...BRAIN_SUITE.Person.Lize,
      readSeq: BRAIN_SUITE.Count.None,
      firstRound: false,
      newTurns: BRAIN_SUITE.Count.Eight,
      storedSummaries: BRAIN_SUITE.Count.None,
      staleSummaries: BRAIN_SUITE.Count.None,
      summaryCount: BRAIN_SUITE.Count.None,
      pendingProposals: BRAIN_SUITE.Count.None,
      draft: false,
      covered: true,
      reason: null,
      lastRow: null,
      ...overrides,
    };
  }

  /**
   * @param {object} overrides
   * @returns {object}
   */
  function buildStatus(overrides = {}) {
    return {
      covered: BRAIN_SUITE.Count.One,
      pending: BRAIN_SUITE.Count.None,
      needsReview: BRAIN_SUITE.Count.None,
      running: false,
      modelConfigured: true,
      lastRound: null,
      ...overrides,
    };
  }

  /**
   * @param {{year: number, monthIndex: number, day: number, hours: number, minutes: number}} moment
   * @returns {string}
   */
  function buildStartedAt(moment) {
    return new Date(moment.year, moment.monthIndex, moment.day, moment.hours, moment.minutes).toISOString();
  }

  /**
   * @param {object} overrides
   * @returns {object}
   */
  function buildLastRound(overrides = {}) {
    const startedAt = buildStartedAt(BRAIN_SUITE.Moment.Evening);
    return {
      id: BRAIN_SUITE.Fixture.RoundId,
      state: BRAIN_SUITE.RowState.Done,
      startedAt,
      finishedAt: startedAt,
      characters: BRAIN_SUITE.Count.One,
      proposals: BRAIN_SUITE.Count.Three,
      costUsd: BRAIN_SUITE.Fixture.CostUsd,
      ...overrides,
    };
  }

  /**
   * @param {object} overrides
   * @returns {object}
   */
  function buildLastRow(overrides = {}) {
    return {
      id: BRAIN_SUITE.Fixture.RowId,
      roundId: BRAIN_SUITE.Fixture.RoundId,
      state: BRAIN_SUITE.RowState.Done,
      message: null,
      ...BRAIN_SUITE.DoneBase,
      ...overrides,
    };
  }

  /**
   * @param {object} overrides
   * @returns {object}
   */
  function buildSummary(overrides = {}) {
    return {
      ...BRAIN_SUITE.Fixture.Summary.First,
      characterId: BRAIN_SUITE.Person.Lize.characterId,
      text: BRAIN_SUITE.Text.FirstText,
      stale: false,
      createdAt: buildStartedAt(BRAIN_SUITE.Moment.Evening),
      updatedAt: buildStartedAt(BRAIN_SUITE.Moment.Evening),
      ...overrides,
    };
  }

  /**
   * @param {number} count
   * @param {number} firstIndex
   * @returns {Array<object>}
   */
  function buildNumberedRows(count, firstIndex) {
    return [...Array(count).keys()].map((offset) => {
      const index = firstIndex + offset;
      return buildRow({
        characterId: `${BRAIN_SUITE.Fixture.CharacterIdPrefix}${index}`,
        name: `${BRAIN_SUITE.Text.NamePrefix}${index}`,
        slug: `${BRAIN_SUITE.Fixture.SlugPrefix}${index}`,
      });
    });
  }

  /**
   * @param {object} drawerEl
   * @param {string} elementId
   * @returns {object | null}
   */
  function readById(drawerEl, elementId) {
    return drawerEl.querySelector(`#${elementId}`);
  }

  /**
   * @param {object} drawerEl
   * @param {string} idPrefix
   * @returns {Array<object>}
   */
  function listButtons(drawerEl, idPrefix) {
    return drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Button).filter((button) => button.id.startsWith(idPrefix));
  }

  /**
   * @param {object} drawerEl
   * @param {string} characterId
   * @returns {Array<string>}
   * @throws {TypeError}
   */
  function readCardMetas(drawerEl, characterId) {
    return listMetaTexts(readById(drawerEl, `${BRAIN_SUITE.Id.CardPrefix}${characterId}`));
  }

  /**
   * @param {object} drawerEl
   * @returns {Array<string>}
   * @throws {TypeError}
   */
  function readLines(drawerEl) {
    return drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Card).map((card) => {
      const nameText = card.querySelector(BRAIN_SUITE.Selector.Title).textContent;
      const stepText = card.querySelector(BRAIN_SUITE.Selector.Meta).textContent;
      return `${nameText}${BRAIN_SUITE.Text.LineJoin}${stepText}`;
    });
  }

  /**
   * @param {object} drawerEl
   * @returns {Array<string>}
   * @throws {TypeError}
   */
  function readCardNames(drawerEl) {
    return drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Card).map((card) => {
      return card.querySelector(BRAIN_SUITE.Selector.Title).textContent;
    });
  }

  /**
   * @param {object} drawerEl
   * @returns {Array<string>}
   */
  function readShowing(drawerEl) {
    return listMetaTexts(drawerEl).filter((text) => text.startsWith(BRAIN_SUITE.Text.ShowingPrefix));
  }

  /**
   * @param {object} drawerEl
   * @returns {Array<string>}
   */
  function readLastRoundTexts(drawerEl) {
    return listMetaTexts(drawerEl).filter((text) => text.startsWith(BRAIN_SUITE.Text.LastRoundPrefix));
  }

  /**
   * @param {object} drawerEl
   * @returns {object}
   * @throws {TypeError}
   */
  function findMemorySearch(drawerEl) {
    return drawerEl
      .querySelectorAll(BRAIN_SUITE.Selector.Input)
      .find((input) => input.type === BRAIN_SUITE.InputType.Search);
  }

  /**
   * @param {object} drawerEl
   * @returns {void}
   * @throws {TypeError}
   * @throws {assert.AssertionError}
   */
  function expectLoadingBlock(drawerEl) {
    assert.deepEqual(listMetaTexts(drawerEl), [BRAIN_SUITE.Text.Loading]);
    assert.equal(listButtons(drawerEl, BRAIN_SUITE.Id.RunPrefix).length, BRAIN_SUITE.Count.None);
    assert.equal(drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Card).length, BRAIN_SUITE.Count.None);
    assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Pager), null);
    assert.equal(readById(drawerEl, BRAIN_SUITE.Id.Stop), null);
    assert.equal(readById(drawerEl, BRAIN_SUITE.Id.Retry), null);
  }

  /**
   * @param {{turnsInFull?: number | null}} [options]
   * @returns {{drawer: InspectorDrawer, drawerEl: object, documentRef: object, shell: object, calls: Record<string, Array<Array<unknown>>>}}
   * @throws {TypeError}
   */
  function createBrainHarness({ turnsInFull = BRAIN_SUITE.TurnsInFull } = {}) {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const drawerEl = shell.querySelector(BRAIN_SUITE.Selector.Drawer);
    const calls = {
      load: [],
      moreCharacters: [],
      run: [],
      stop: [],
      summaries: [],
      moreProposals: [],
      moreReview: [],
      accept: [],
      drop: [],
      acceptAll: [],
      keep: [],
      remove: [],
      restore: [],
      gates: [],
    };

    /**
     * @param {Array<Array<unknown>>} record
     * @returns {(...args: Array<unknown>) => Promise<unknown>}
     */
    const holdCallback = (record) => {
      /**
       * @param {...unknown} args
       * @returns {Promise<unknown>}
       * @throws {Error}
       */
      return async (...args) => {
        record.push(args);
        const gate = createDeferred();
        calls.gates.push(gate);
        const answer = await gate.promise;
        if (answer instanceof Error) {
          throw answer;
        }
        return answer;
      };
    };
    const drawer = new InspectorDrawer({
      drawerElement: drawerEl,
      backdropElement: shell.querySelector(BRAIN_SUITE.Selector.Backdrop),
      documentRef,
      callbacks: {
        onOpenChange: () => {},
        onTabChange: async () => {},
        /**
         * @param {...unknown} args
         * @returns {Promise<void>}
         */
        onLoadBrain: async (...args) => {
          calls.load.push(args);
        },
        /**
         * @param {...unknown} args
         * @returns {Promise<void>}
         */
        onLoadMoreBrainCharacters: async (...args) => {
          calls.moreCharacters.push(args);
        },
        /**
         * @param {...unknown} args
         * @returns {Promise<void>}
         */
        onRunBrainRound: async (...args) => {
          calls.run.push(args);
        },
        /**
         * @param {...unknown} args
         * @returns {Promise<void>}
         */
        onStopBrainRound: async (...args) => {
          calls.stop.push(args);
        },
        /**
         * @param {...unknown} args
         * @returns {Promise<void>}
         */
        onLoadBrainSummaries: async (...args) => {
          calls.summaries.push(args);
        },
        /**
         * @param {...unknown} args
         * @returns {Promise<void>}
         */
        onLoadMoreBrainProposals: async (...args) => {
          calls.moreProposals.push(args);
        },
        /**
         * @param {...unknown} args
         * @returns {Promise<void>}
         */
        onLoadMoreBrainReview: async (...args) => {
          calls.moreReview.push(args);
        },
        onAcceptBrainProposal: holdCallback(calls.accept),
        onDropBrainProposal: holdCallback(calls.drop),
        onAcceptAllBrainProposals: holdCallback(calls.acceptAll),
        onKeepEntry: holdCallback(calls.keep),
        onRemoveEntry: holdCallback(calls.remove),
        onRestoreEntry: holdCallback(calls.restore),
      },
    });
    if (turnsInFull !== null) {
      drawer.setSettings({ ...buildBrowserSettings(), brainRoundTurns: turnsInFull });
    }
    drawer.setCampaign(buildPolishCampaign());
    drawer.setTab(BRAIN_SUITE.Tab.Id);
    return { drawer, drawerEl, documentRef, shell, calls };
  }

  /**
   * @param {{rows?: Array<object>, status?: object, turnsInFull?: number | null, total?: number, nextCursor?: string | null}} [options]
   * @returns {ReturnType<typeof createBrainHarness>}
   * @throws {TypeError}
   */
  function createLoadedBrain({
    rows = [buildRow()],
    status = buildStatus(),
    turnsInFull = BRAIN_SUITE.TurnsInFull,
    total = rows.length,
    nextCursor = null,
  } = {}) {
    const harness = createBrainHarness({ turnsInFull });
    harness.drawer.setBrainStatus(status);
    harness.drawer.setBrainCharactersPage(buildCastPage(rows, { total, nextCursor }));
    return harness;
  }

  /**
   * @param {string} title
   * @param {number} count
   * @returns {string}
   */
  function formatHeading(title, count) {
    return `${title} (${count})`;
  }

  /**
   * @param {object} overrides
   * @returns {object}
   */
  function buildProposal(overrides = {}) {
    const { Lize } = BRAIN_SUITE.Person;
    const { ProposalId, Action, Kind, Text } = BRAIN_SUITE.Lists;
    return {
      id: ProposalId.First,
      characterId: Lize.characterId,
      characterName: Lize.name,
      action: Action.Add,
      kind: Kind.Like,
      aboutName: null,
      field: null,
      text: Text.AddText,
      entryId: null,
      currentText: null,
      basedOnChangedTurn: false,
      refusal: null,
      ...overrides,
    };
  }

  /**
   * @param {object} overrides
   * @returns {object}
   */
  function buildEntry(overrides = {}) {
    const { Lize } = BRAIN_SUITE.Person;
    const { EntryId, Kind, Text, State } = BRAIN_SUITE.Lists;
    return {
      id: EntryId.Current,
      characterId: Lize.characterId,
      characterName: Lize.name,
      kind: Kind.Belief,
      aboutName: null,
      text: Text.ReviewCurrentText,
      state: State.Current,
      ...overrides,
    };
  }

  /**
   * @param {{proposals?: Array<object>, review?: Array<object>, pending?: number, needsReview?: number, proposalsCursor?: string | null, reviewCursor?: string | null}} [options]
   * @returns {ReturnType<typeof createBrainHarness>}
   * @throws {TypeError}
   */
  function createListsBrain({
    proposals = [],
    review = [],
    pending = proposals.length,
    needsReview = review.length,
    proposalsCursor = null,
    reviewCursor = null,
  } = {}) {
    const harness = createBrainHarness();
    harness.drawer.setBrainStatus(buildStatus({ pending, needsReview }));
    harness.drawer.setBrainCharactersPage(buildCastPage([buildRow()]));
    harness.drawer.setBrainProposalsPage(
      buildCastPage(proposals, { total: pending, nextCursor: proposalsCursor }),
      { append: false },
    );
    harness.drawer.setBrainReviewPage(
      buildCastPage(review, { total: needsReview, nextCursor: reviewCursor }),
      { append: false },
    );
    return harness;
  }

  /**
   * @param {object} root
   * @returns {Array<string>}
   */
  function readLabels(root) {
    return root.querySelectorAll(BRAIN_SUITE.Selector.Button).map((button) => button.textContent);
  }

  /**
   * @param {object} root
   * @param {string} selector
   * @returns {Array<string>}
   */
  function readTexts(root, selector) {
    return root.querySelectorAll(selector).map((node) => node.textContent);
  }

  /**
   * @param {object} drawerEl
   * @param {string} headingId
   * @returns {Array<string>}
   */
  function readBlockLines(drawerEl, headingId) {
    return readTexts(readById(drawerEl, headingId).parentNode, BRAIN_SUITE.Lists.Selector.ListLine);
  }

  /**
   * @param {object} drawerEl
   * @param {string} headingId
   * @returns {Array<string>}
   */
  function readBlockShowing(drawerEl, headingId) {
    return readShowing(readById(drawerEl, headingId).parentNode);
  }

  /**
   * @param {object} drawerEl
   * @param {string} elementId
   * @returns {Promise<void>}
   * @throws {TypeError}
   */
  async function press(drawerEl, elementId) {
    await readById(drawerEl, elementId).dispatchEvent(BRAIN_SUITE.Event.Click);
  }

  /**
   * @param {{gates: Array<{resolve: (value: unknown) => void}>}} calls
   * @param {number} gateIndex
   * @param {unknown} answer
   * @returns {Promise<void>}
   */
  async function answerHeld(calls, gateIndex, answer) {
    calls.gates[gateIndex].resolve(answer);
    await settleApp();
  }

  /**
   * @param {object} drawerEl
   * @param {string} proposalId
   * @returns {object | null}
   */
  function proposalCard(drawerEl, proposalId) {
    return readById(drawerEl, `${BRAIN_SUITE.Lists.Id.ProposalPrefix}${proposalId}`);
  }

  /**
   * @param {object} drawerEl
   * @param {string} entryId
   * @returns {object | null}
   */
  function reviewCard(drawerEl, entryId) {
    return readById(drawerEl, `${BRAIN_SUITE.Lists.Id.ReviewPrefix}${entryId}`);
  }

  /**
   * @param {object} drawerEl
   * @param {string} headingId
   * @returns {Array<string>}
   */
  function readBlockCardIds(drawerEl, headingId) {
    return readById(drawerEl, headingId).parentNode.querySelectorAll(BRAIN_SUITE.Selector.Card).map((card) => card.id);
  }

  /**
   * @param {object} drawerEl
   * @param {string} headingId
   * @returns {Array<string>}
   */
  function readBlockMetas(drawerEl, headingId) {
    return listMetaTexts(readById(drawerEl, headingId).parentNode);
  }

  /**
   * @param {object} drawerEl
   * @returns {Array<string>}
   */
  function readRefreshingTexts(drawerEl) {
    return readTexts(drawerEl, BRAIN_SUITE.Lists.Selector.Refreshing);
  }

  /**
   * @param {Array<string>} proposalIds
   * @returns {Array<object>}
   */
  function buildProposalsOf(proposalIds) {
    return proposalIds.map((proposalId) => buildProposal({ id: proposalId }));
  }

  /**
   * @param {Array<string>} proposalIds
   * @returns {Array<string>}
   */
  function toProposalCardIds(proposalIds) {
    return proposalIds.map((proposalId) => `${BRAIN_SUITE.Lists.Id.ProposalPrefix}${proposalId}`);
  }

  /**
   * @param {object} drawerEl
   * @param {string} elementId
   * @param {string} typedText
   * @returns {Promise<void>}
   * @throws {TypeError}
   */
  async function typeInto(drawerEl, elementId, typedText) {
    const box = readById(drawerEl, elementId);
    box.value = typedText;
    await box.dispatchEvent(BRAIN_SUITE.Event.Input);
  }

  describe('in the drawer, with recorded callbacks', () => {
    it('lists the six tabs in order, shows the pill from pending plus needs review, and resets it with the campaign', () => {
      const { drawer, drawerEl } = createBrainHarness();
      const labels = drawerEl
        .querySelectorAll(BRAIN_SUITE.Selector.TabButton)
        .map((tab) => tab.children[BRAIN_SUITE.Index.First].textContent);
      assert.deepEqual(labels, BRAIN_SUITE.Tab.Labels);

      /**
       * @returns {object | null}
       * @throws {TypeError}
       */
      const readPill = () => readById(drawerEl, BRAIN_SUITE.Id.BrainTab).querySelector(BRAIN_SUITE.Selector.Pill);
      assert.equal(readPill(), null);
      drawer.setBrainStatus(buildStatus({
        pending: BRAIN_SUITE.Count.Two,
        needsReview: BRAIN_SUITE.Count.One,
      }));
      assert.equal(readPill().textContent, BRAIN_SUITE.Text.PillThree);
      assert.equal(readPill().classList.contains(BRAIN_SUITE.Class.Warning), true);
      drawer.setBrainStatus(buildStatus());
      assert.equal(readPill(), null);
      drawer.setBrainStatus(buildStatus({ pending: BRAIN_SUITE.Count.One }));
      assert.notEqual(readPill(), null);
      drawer.setCampaign(buildPolishCampaign({ id: BRAIN_SUITE.CampaignId.Second }));
      assert.equal(readPill(), null);
    });

    it('sets the waiting counts, the headings and the pill without touching the Round block, also while another tab is selected', () => {
      const { drawer, drawerEl } = createBrainHarness();
      const { Id: ListId, Text: ListText } = BRAIN_SUITE.Lists;
      /**
       * @returns {object | null}
       * @throws {TypeError}
       */
      const readPill = () => readById(drawerEl, BRAIN_SUITE.Id.BrainTab).querySelector(BRAIN_SUITE.Selector.Pill);
      drawer.setBrainWaitingCounts({ pending: BRAIN_SUITE.Count.Two, needsReview: BRAIN_SUITE.Count.One });
      assert.equal(readPill().textContent, BRAIN_SUITE.Text.PillThree);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, BRAIN_SUITE.Count.Two));
      assert.equal(readById(drawerEl, ListId.ReviewHeading).textContent, formatHeading(ListText.ReviewTitle, BRAIN_SUITE.Count.One));
      assert.deepEqual(listMetaTexts(drawerEl), [BRAIN_SUITE.Text.Loading]);

      drawer.setTab(BRAIN_SUITE.Tab.Other);
      drawer.setBrainWaitingCounts({ pending: BRAIN_SUITE.Count.One, needsReview: BRAIN_SUITE.Count.None });
      assert.equal(readPill().textContent, ListText.PillOne);
      drawer.setBrainWaitingCounts({ pending: BRAIN_SUITE.Count.None, needsReview: BRAIN_SUITE.Count.None });
      assert.equal(readPill(), null);
    });

    it('shows the loading line at once, then the error with Retry, and a Retry press shows the loading line and loads once', async () => {
      const { drawer, drawerEl, calls } = createBrainHarness();
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.SectionTitle).textContent, BRAIN_SUITE.Text.Title);
      assert.deepEqual(listMetaTexts(drawerEl), [BRAIN_SUITE.Text.Loading]);
      assert.equal(readById(drawerEl, BRAIN_SUITE.Id.Retry), null);

      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      const alertBox = drawerEl.querySelector(BRAIN_SUITE.Selector.Alert);
      assert.equal(alertBox.textContent, BRAIN_SUITE.Text.Down);
      assert.equal(alertBox.getAttribute(BRAIN_SUITE.Attribute.Role), BRAIN_SUITE.Attribute.Alert);
      assert.equal(alertBox.classList.contains(BRAIN_SUITE.Class.Danger), true);
      assert.deepEqual(listMetaTexts(drawerEl), []);

      await readById(drawerEl, BRAIN_SUITE.Id.Retry).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.deepEqual(listMetaTexts(drawerEl), [BRAIN_SUITE.Text.Loading]);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert), null);
      assert.equal(calls.load.length, BRAIN_SUITE.Count.One);
    });

    it('asks for a load when the campaign changes on the Brain tab, and shows the select-a-campaign alert with none', () => {
      const { drawer, drawerEl, calls } = createBrainHarness();
      drawer.setCampaign(buildPolishCampaign({ id: BRAIN_SUITE.CampaignId.Second }));
      assert.equal(calls.load.length, BRAIN_SUITE.Count.One);
      drawer.setCampaign(buildPolishCampaign({ id: BRAIN_SUITE.CampaignId.Second }));
      assert.equal(calls.load.length, BRAIN_SUITE.Count.One);
      drawer.setCampaign(null);
      assert.equal(calls.load.length, BRAIN_SUITE.Count.One);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert).textContent, BRAIN_SUITE.Text.NoCampaign);
    });

    it('writes each character line as the design says, for every count, singular and plural, and for N not set', () => {
      for (const lineCase of BRAIN_SUITE.LineCases) {
        const turnsInFull = lineCase.turns === undefined ? BRAIN_SUITE.TurnsInFull : lineCase.turns;
        const { drawerEl } = createLoadedBrain({ rows: [buildRow(lineCase.row)], turnsInFull });
        const metas = readCardMetas(drawerEl, BRAIN_SUITE.Person.Lize.characterId);
        assert.equal(metas[BRAIN_SUITE.Index.Detail], lineCase.expected, lineCase.name);
      }
    });

    it('gives a character who is not covered no Run, counts only covered ones in Run all, and drops Run all at zero', () => {
      const { Lize, Frost, Gamel } = BRAIN_SUITE.Person;
      const { drawer, drawerEl } = createLoadedBrain({
        rows: [
          buildRow(),
          buildRow({ ...Frost, covered: false, reason: BRAIN_SUITE.Reason.ProposalsWaiting, pendingProposals: BRAIN_SUITE.Count.Two }),
          buildRow({ ...Gamel, covered: false, reason: BRAIN_SUITE.Reason.NothingNew, newTurns: BRAIN_SUITE.Count.None }),
        ],
      });
      assert.notEqual(readById(drawerEl, `${BRAIN_SUITE.Id.RunPrefix}${Lize.characterId}`), null);
      assert.equal(readById(drawerEl, `${BRAIN_SUITE.Id.RunPrefix}${Frost.characterId}`), null);
      assert.equal(readById(drawerEl, `${BRAIN_SUITE.Id.RunPrefix}${Gamel.characterId}`), null);
      const runAll = readById(drawerEl, BRAIN_SUITE.Id.RunAll);
      assert.equal(runAll.textContent, BRAIN_SUITE.Text.RunAllOne);
      assert.equal(runAll.classList.contains(BRAIN_SUITE.Class.Primary), true);
      assert.equal(runAll.parentNode.classList.contains(BRAIN_SUITE.Class.Actions), true);
      assert.equal(listMetaTexts(drawerEl).includes(BRAIN_SUITE.Text.NothingForAny), false);

      drawer.setBrainStatus(buildStatus({ covered: BRAIN_SUITE.Count.Two }));
      assert.equal(readById(drawerEl, BRAIN_SUITE.Id.RunAll).textContent, BRAIN_SUITE.Text.RunAllTwo);
      drawer.setBrainStatus(buildStatus({ covered: BRAIN_SUITE.Count.None }));
      assert.equal(readById(drawerEl, BRAIN_SUITE.Id.RunAll), null);
      assert.equal(listMetaTexts(drawerEl).includes(BRAIN_SUITE.Text.NothingForAny), true);
    });

    it('shows the unconfigured line and disables every Run and Run all, and enables them once configured', () => {
      const rows = [buildRow(), buildRow({ ...BRAIN_SUITE.Person.Frost })];
      const { drawer, drawerEl } = createLoadedBrain({
        rows,
        status: buildStatus({ covered: BRAIN_SUITE.Count.Two, modelConfigured: false }),
      });
      const alertBox = drawerEl.querySelector(BRAIN_SUITE.Selector.Alert);
      assert.equal(alertBox.textContent, BRAIN_SUITE.Text.NotConfigured);
      assert.equal(alertBox.classList.contains(BRAIN_SUITE.Class.Warning), true);
      const runButtons = listButtons(drawerEl, BRAIN_SUITE.Id.RunPrefix);
      assert.equal(runButtons.length, rows.length + BRAIN_SUITE.Count.One);
      assert.deepEqual(runButtons.map((button) => button.disabled), runButtons.map(() => true));

      drawer.setBrainStatus(buildStatus({ covered: BRAIN_SUITE.Count.Two }));
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert), null);
      assert.deepEqual(
        listButtons(drawerEl, BRAIN_SUITE.Id.RunPrefix).map((button) => button.disabled),
        runButtons.map(() => false),
      );
    });

    it('writes the last-round line with and without cost, in local time, singular and plural', () => {
      const { drawer, drawerEl } = createLoadedBrain();
      assert.deepEqual(readLastRoundTexts(drawerEl), []);
      for (const roundCase of BRAIN_SUITE.LastRoundCases) {
        drawer.setBrainStatus(buildStatus({
          lastRound: buildLastRound({
            startedAt: buildStartedAt(BRAIN_SUITE.Moment[roundCase.moment]),
            characters: roundCase.characters,
            proposals: roundCase.proposals,
            costUsd: roundCase.costUsd,
          }),
        }));
        assert.deepEqual(readLastRoundTexts(drawerEl), [roundCase.text], roundCase.name);
      }
    });

    it('writes the last-row line of a character for each state and each optional part', () => {
      const { drawerEl } = createLoadedBrain({ rows: [buildRow()] });
      assert.equal(readCardMetas(drawerEl, BRAIN_SUITE.Person.Lize.characterId).length, BRAIN_SUITE.Count.One);
      for (const doneCase of BRAIN_SUITE.DoneCases) {
        const lastRow = buildLastRow({ ...doneCase.fields });
        const { drawerEl: caseEl } = createLoadedBrain({ rows: [buildRow({ lastRow })] });
        const metas = readCardMetas(caseEl, BRAIN_SUITE.Person.Lize.characterId);
        assert.equal(metas[BRAIN_SUITE.Index.LastRow], `${BRAIN_SUITE.Text.LastRoundPrefix}${doneCase.text}`, doneCase.name);
      }
      for (const stateCase of BRAIN_SUITE.StateCases) {
        const lastRow = buildLastRow({ message: null, ...stateCase.row });
        const { drawerEl: caseEl } = createLoadedBrain({ rows: [buildRow({ lastRow })] });
        const metas = readCardMetas(caseEl, BRAIN_SUITE.Person.Lize.characterId);
        assert.equal(metas[BRAIN_SUITE.Index.LastRow], `${BRAIN_SUITE.Text.LastRoundPrefix}${stateCase.text}`, stateCase.name);
      }
    });

    it('pages the characters: Load more is busy at once, one call per press, the page appends, and Load more goes at the end', async () => {
      const { drawer, drawerEl, calls } = createLoadedBrain({
        rows: buildNumberedRows(BRAIN_SUITE.Count.PageSize, BRAIN_SUITE.Count.None),
        total: BRAIN_SUITE.Count.Total,
        nextCursor: BRAIN_SUITE.Cursor.Characters,
      });
      assert.deepEqual(readShowing(drawerEl), [BRAIN_SUITE.Text.ShowingFirstPage]);
      const pressed = readById(drawerEl, BRAIN_SUITE.Id.CharactersMore);
      assert.equal(pressed.textContent, BRAIN_SUITE.Text.LoadMore);
      await pressed.dispatchEvent(BRAIN_SUITE.Event.Click);

      const busy = readById(drawerEl, BRAIN_SUITE.Id.CharactersMore);
      assert.equal(busy.textContent, BRAIN_SUITE.Text.Working);
      assert.equal(busy.disabled, true);
      assert.equal(busy.classList.contains(BRAIN_SUITE.Class.Loading), true);
      await busy.dispatchEvent(BRAIN_SUITE.Event.Click);
      await pressed.dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.deepEqual(calls.moreCharacters, [[BRAIN_SUITE.Cursor.Characters]]);

      drawer.setBrainCharactersPage(
        buildCastPage(buildNumberedRows(BRAIN_SUITE.Count.Total - BRAIN_SUITE.Count.PageSize, BRAIN_SUITE.Count.PageSize), {
          total: BRAIN_SUITE.Count.Total,
        }),
        { append: true },
      );
      assert.equal(drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Card).length, BRAIN_SUITE.Count.Total);
      assert.deepEqual(readShowing(drawerEl), [BRAIN_SUITE.Text.ShowingAll]);
      assert.equal(readById(drawerEl, BRAIN_SUITE.Id.CharactersMore), null);
    });

    it('keeps an error until a Load more press, and an error releases the busy Load more', async () => {
      const { drawer, drawerEl, calls } = createLoadedBrain({
        rows: buildNumberedRows(BRAIN_SUITE.Count.PageSize, BRAIN_SUITE.Count.None),
        total: BRAIN_SUITE.Count.Total,
        nextCursor: BRAIN_SUITE.Cursor.Characters,
      });
      await readById(drawerEl, BRAIN_SUITE.Id.CharactersMore).dispatchEvent(BRAIN_SUITE.Event.Click);
      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      const released = readById(drawerEl, BRAIN_SUITE.Id.CharactersMore);
      assert.equal(released.textContent, BRAIN_SUITE.Text.LoadMore);
      assert.equal(released.disabled, false);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert).textContent, BRAIN_SUITE.Text.Down);

      drawer.setBrainStatus(buildStatus());
      assert.notEqual(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert), null);
      await released.dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert), null);
      assert.equal(calls.moreCharacters.length, BRAIN_SUITE.Count.Two);
    });

    it('lists a character summaries on a toggle: loading at once, one call, pill only when out of date, paging, close and reopen without a call', async () => {
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const lizeId = Lize.characterId;
      const { drawer, drawerEl, calls } = createLoadedBrain({
        rows: [buildRow({ summaryCount: BRAIN_SUITE.Count.Three }), buildRow({ ...Frost })],
        status: buildStatus({ covered: BRAIN_SUITE.Count.Two }),
      });
      assert.equal(readById(drawerEl, `${BRAIN_SUITE.Id.SummariesPrefix}${Frost.characterId}`), null);
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${lizeId}`;
      assert.equal(readById(drawerEl, toggleId).textContent, BRAIN_SUITE.Text.SummariesToggle);
      assert.equal(readById(drawerEl, toggleId).getAttribute(BRAIN_SUITE.Attribute.Expanded), BRAIN_SUITE.Attribute.False);

      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(readById(drawerEl, toggleId).getAttribute(BRAIN_SUITE.Attribute.Expanded), BRAIN_SUITE.Attribute.True);
      assert.equal(readCardMetas(drawerEl, lizeId).includes(BRAIN_SUITE.Text.LoadingSummaries), true);
      assert.deepEqual(calls.summaries, [[lizeId, null]]);

      drawer.setBrainSummariesPage(lizeId, buildCastPage(
        [
          buildSummary(),
          buildSummary({ ...BRAIN_SUITE.Fixture.Summary.Second, text: BRAIN_SUITE.Text.SecondText, stale: true }),
        ],
        { total: BRAIN_SUITE.Count.Three, nextCursor: BRAIN_SUITE.Cursor.Summaries },
      ));
      const card = readById(drawerEl, `${BRAIN_SUITE.Id.CardPrefix}${lizeId}`);
      assert.equal(readCardMetas(drawerEl, lizeId).includes(BRAIN_SUITE.Text.LoadingSummaries), false);
      const items = card.querySelectorAll(BRAIN_SUITE.Selector.Summary);
      assert.deepEqual(
        items.map((item) => item.querySelector(BRAIN_SUITE.Selector.Title).textContent),
        [BRAIN_SUITE.Text.FirstTitle, BRAIN_SUITE.Text.SecondTitle],
      );
      assert.deepEqual(
        items.map((item) => item.querySelectorAll(BRAIN_SUITE.Selector.Pill).map((pill) => pill.textContent)),
        [[], [BRAIN_SUITE.Text.OutOfDate]],
      );
      assert.deepEqual(
        items.map((item) => item.querySelector(BRAIN_SUITE.Selector.SummaryText).textContent),
        [BRAIN_SUITE.Text.FirstText, BRAIN_SUITE.Text.SecondText],
      );
      assert.deepEqual(readShowing(card), [BRAIN_SUITE.Text.ShowingTwoOfThree]);

      const moreId = `${BRAIN_SUITE.Id.SummariesMorePrefix}${lizeId}`;
      const pressed = readById(drawerEl, moreId);
      await pressed.dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(readById(drawerEl, moreId).textContent, BRAIN_SUITE.Text.Working);
      assert.equal(readById(drawerEl, moreId).disabled, true);
      await readById(drawerEl, moreId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await pressed.dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.deepEqual(calls.summaries, [[lizeId, null], [lizeId, BRAIN_SUITE.Cursor.Summaries]]);

      drawer.setBrainSummariesPage(
        lizeId,
        buildCastPage(
          [buildSummary({ ...BRAIN_SUITE.Fixture.Summary.Third, text: BRAIN_SUITE.Text.ThirdText })],
          { total: BRAIN_SUITE.Count.Three },
        ),
        { append: true },
      );
      assert.equal(readById(drawerEl, `${BRAIN_SUITE.Id.CardPrefix}${lizeId}`).querySelectorAll(BRAIN_SUITE.Selector.Summary).length, BRAIN_SUITE.Count.Three);
      assert.deepEqual(readShowing(readById(drawerEl, `${BRAIN_SUITE.Id.CardPrefix}${lizeId}`)), [BRAIN_SUITE.Text.ShowingThreeOfThree]);
      assert.equal(readById(drawerEl, moreId), null);

      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(readById(drawerEl, toggleId).getAttribute(BRAIN_SUITE.Attribute.Expanded), BRAIN_SUITE.Attribute.False);
      assert.equal(drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Summary).length, BRAIN_SUITE.Count.None);
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Summary).length, BRAIN_SUITE.Count.Three);
      assert.equal(calls.summaries.length, BRAIN_SUITE.Count.Two);
    });

    it('ignores a summaries page for a closed or unknown toggle, and keeps an open one loading', async () => {
      const lizeId = BRAIN_SUITE.Person.Lize.characterId;
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${lizeId}`;
      const lizeRow = buildRow({ summaryCount: BRAIN_SUITE.Count.Three });
      const { drawer, drawerEl, calls } = createLoadedBrain({ rows: [lizeRow] });
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      drawer.setBrainSummariesPage(lizeId, buildCastPage([buildSummary()], { total: BRAIN_SUITE.Count.Three }));
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);

      drawer.setBrainSummariesPage(
        lizeId,
        buildCastPage(
          [buildSummary({ id: BRAIN_SUITE.Fixture.StaleSummaryId, text: BRAIN_SUITE.Text.StaleText })],
          { total: BRAIN_SUITE.Count.Three },
        ),
      );
      drawer.setBrainSummariesPage(
        BRAIN_SUITE.Person.Ghost.characterId,
        buildCastPage([buildSummary({ text: BRAIN_SUITE.Text.StaleText })], { total: BRAIN_SUITE.Count.One }),
      );
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.deepEqual(
        drawerEl.querySelectorAll(BRAIN_SUITE.Selector.SummaryText).map((node) => node.textContent),
        [BRAIN_SUITE.Text.FirstText],
      );
      assert.equal(calls.summaries.length, BRAIN_SUITE.Count.One);

      drawer.setBrainCharactersPage(buildCastPage([lizeRow]));
      const { Expanded, True } = BRAIN_SUITE.Attribute;
      assert.equal(readById(drawerEl, toggleId).getAttribute(Expanded), True);
      assert.equal(drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Summary).length, BRAIN_SUITE.Count.One);
      assert.equal(readCardMetas(drawerEl, lizeId).includes(BRAIN_SUITE.Text.LoadingSummaries), false);
      assert.equal(readById(drawerEl, toggleId).classList.contains(BRAIN_SUITE.Class.Loading), true);
      assert.equal(readById(drawerEl, toggleId).disabled, true);
      assert.deepEqual(calls.summaries, [[lizeId, null], [lizeId, null]]);
    });

    it('keeps the rows of an open summaries list on a fresh characters page, with its toggle busy until the page arrives, and drops every other toggle', async () => {
      const { Lize, Frost, Gamel, Vera } = BRAIN_SUITE.Person;
      const { Expanded, True, False } = BRAIN_SUITE.Attribute;
      const { SummariesPrefix, CardPrefix } = BRAIN_SUITE.Id;
      const { Summary } = BRAIN_SUITE.Selector;
      const summaryPage = buildCastPage([buildSummary()], { total: BRAIN_SUITE.Count.Three });
      const lizeRow = buildRow({ summaryCount: BRAIN_SUITE.Count.Three });
      const frostRow = buildRow({ ...Frost, summaryCount: BRAIN_SUITE.Count.Three });
      const gamelRow = buildRow({ ...Gamel, summaryCount: BRAIN_SUITE.Count.Three });
      const { drawer, drawerEl, calls } = createLoadedBrain({
        rows: [lizeRow, frostRow, gamelRow, buildRow({ ...Vera, summaryCount: BRAIN_SUITE.Count.Three })],
      });
      for (const person of [Lize, Frost, Gamel, Vera]) {
        await readById(drawerEl, `${SummariesPrefix}${person.characterId}`).dispatchEvent(BRAIN_SUITE.Event.Click);
        drawer.setBrainSummariesPage(person.characterId, summaryPage);
      }
      const frostToggleId = `${SummariesPrefix}${Frost.characterId}`;
      await readById(drawerEl, frostToggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(readById(drawerEl, frostToggleId).getAttribute(Expanded), False);
      const callsBefore = calls.summaries.length;
      assert.equal(callsBefore, BRAIN_SUITE.Count.Four);

      drawer.setBrainCharactersPage(buildCastPage([lizeRow, frostRow, buildRow({ ...Vera })]));
      assert.deepEqual(calls.summaries.slice(callsBefore), [[Lize.characterId, null]]);
      /**
       * @returns {object}
       * @throws {TypeError}
       */
      const lizeCard = () => readById(drawerEl, `${CardPrefix}${Lize.characterId}`);
      assert.equal(readById(drawerEl, `${SummariesPrefix}${Lize.characterId}`).getAttribute(Expanded), True);
      assert.equal(readCardMetas(drawerEl, Lize.characterId).includes(BRAIN_SUITE.Text.LoadingSummaries), false);
      assert.equal(lizeCard().querySelectorAll(Summary).length, BRAIN_SUITE.Count.One);
      const busyToggle = readById(drawerEl, `${SummariesPrefix}${Lize.characterId}`);
      assert.equal(busyToggle.classList.contains(BRAIN_SUITE.Class.Loading), true);
      assert.equal(busyToggle.disabled, true);
      assert.equal(readById(drawerEl, frostToggleId).getAttribute(Expanded), False);
      assert.equal(drawerEl.querySelectorAll(Summary).length, BRAIN_SUITE.Count.One);
      assert.equal(readById(drawerEl, `${SummariesPrefix}${Vera.characterId}`), null);
      assert.equal(readById(drawerEl, `${CardPrefix}${Gamel.characterId}`), null);

      drawer.setBrainSummariesPage(Lize.characterId, summaryPage);
      assert.equal(readCardMetas(drawerEl, Lize.characterId).includes(BRAIN_SUITE.Text.LoadingSummaries), false);
      assert.equal(lizeCard().querySelectorAll(Summary).length, BRAIN_SUITE.Count.One);
      assert.equal(readById(drawerEl, `${SummariesPrefix}${Lize.characterId}`).classList.contains(BRAIN_SUITE.Class.Loading), false);
      assert.equal(calls.summaries.length, callsBefore + BRAIN_SUITE.Count.One);

      await readById(drawerEl, frostToggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.deepEqual(calls.summaries.slice(callsBefore), [[Lize.characterId, null], [Frost.characterId, null]]);

      drawer.setBrainCharactersPage(buildCastPage([lizeRow, frostRow, gamelRow]));
      assert.equal(readById(drawerEl, `${SummariesPrefix}${Gamel.characterId}`).getAttribute(Expanded), False);
      assert.deepEqual(
        calls.summaries.slice(callsBefore + BRAIN_SUITE.Count.Two),
        [[Lize.characterId, null], [Frost.characterId, null]],
      );
    });

    it('shows Stop in place of every Run and Starting before the first event, and ignores events while not running', async () => {
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const { drawer, drawerEl, calls } = createLoadedBrain({
        rows: [buildRow(), buildRow({ ...Frost })],
        status: buildStatus({ covered: BRAIN_SUITE.Count.Two, lastRound: buildLastRound() }),
      });
      drawer.applyBrainRoundEvent({
        event: BRAIN_SUITE.SseEvent.Started,
        data: { roundId: BRAIN_SUITE.Fixture.RoundId, characters: [{ ...Lize, newTurns: BRAIN_SUITE.Count.Eight }] },
      });
      drawer.setBrainRunning({ stopping: false });
      assert.deepEqual(listMetaTexts(drawerEl), [BRAIN_SUITE.Text.Starting]);
      assert.equal(listButtons(drawerEl, BRAIN_SUITE.Id.RunPrefix).length, BRAIN_SUITE.Count.None);
      assert.equal(readById(drawerEl, BRAIN_SUITE.Id.CharactersMore), null);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Pager), null);
      assert.deepEqual(readLines(drawerEl), []);
      const stop = readById(drawerEl, BRAIN_SUITE.Id.Stop);
      assert.equal(stop.disabled, false);
      await stop.dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(calls.stop.length, BRAIN_SUITE.Count.One);
    });

    it('moves each line with its events, ignores an unknown character and the done event, and writes the finished line like the last row', () => {
      const { Lize, Frost, Ghost } = BRAIN_SUITE.Person;
      for (const doneCase of BRAIN_SUITE.DoneCases) {
        const fields = { ...BRAIN_SUITE.DoneBase, ...doneCase.fields };
        const { drawer, drawerEl } = createLoadedBrain({
          rows: [buildRow(), buildRow({ ...Frost })],
          status: buildStatus({ covered: BRAIN_SUITE.Count.Two }),
        });
        drawer.setBrainRunning({ stopping: false });
        drawer.applyBrainRoundEvent({
          event: BRAIN_SUITE.SseEvent.Started,
          data: {
            roundId: BRAIN_SUITE.Fixture.RoundId,
            characters: [
              { ...Lize, newTurns: BRAIN_SUITE.Count.Eight },
              { ...Frost, newTurns: BRAIN_SUITE.Count.Three },
            ],
          },
        });
        assert.deepEqual(readLines(drawerEl), [
          `${Lize.name}${BRAIN_SUITE.Text.LineJoin}${BRAIN_SUITE.Text.Waiting}`,
          `${Frost.name}${BRAIN_SUITE.Text.LineJoin}${BRAIN_SUITE.Text.Waiting}`,
        ]);
        drawer.applyBrainRoundEvent({ event: BRAIN_SUITE.SseEvent.CharacterStarted, data: { characterId: Lize.characterId } });
        assert.equal(readLines(drawerEl)[BRAIN_SUITE.Index.First], `${Lize.name}${BRAIN_SUITE.Text.LineJoin}${BRAIN_SUITE.Text.Thinking}`);
        drawer.applyBrainRoundEvent({
          event: BRAIN_SUITE.SseEvent.SummaryDone,
          data: { characterId: Lize.characterId, written: BRAIN_SUITE.Count.Two },
        });
        assert.equal(readLines(drawerEl)[BRAIN_SUITE.Index.First], `${Lize.name}${BRAIN_SUITE.Text.LineJoin}${BRAIN_SUITE.Text.Summarising}`);
        drawer.applyBrainRoundEvent({ event: BRAIN_SUITE.SseEvent.CharacterDone, data: { characterId: Lize.characterId, ...fields } });
        const doneLine = `${Lize.name}${BRAIN_SUITE.Text.LineJoin}${doneCase.text}`;
        assert.equal(readLines(drawerEl)[BRAIN_SUITE.Index.First], doneLine, doneCase.name);
        drawer.applyBrainRoundEvent({
          event: BRAIN_SUITE.SseEvent.CharacterFailed,
          data: { characterId: Frost.characterId, message: BRAIN_SUITE.Text.Boom },
        });
        const failedLine = `${Frost.name}${BRAIN_SUITE.Text.LineJoin}${BRAIN_SUITE.Text.Failed}`;
        assert.equal(readLines(drawerEl)[BRAIN_SUITE.Index.Second], failedLine);

        const before = readLines(drawerEl);
        drawer.applyBrainRoundEvent({ event: BRAIN_SUITE.SseEvent.CharacterStarted, data: { characterId: Ghost.characterId } });
        drawer.applyBrainRoundEvent({ event: BRAIN_SUITE.SseEvent.CharacterDone, data: { characterId: Ghost.characterId, ...fields } });
        drawer.applyBrainRoundEvent({
          event: BRAIN_SUITE.SseEvent.Done,
          data: {
            roundId: BRAIN_SUITE.Fixture.RoundId,
            state: BRAIN_SUITE.RowState.Done,
            pending: BRAIN_SUITE.Count.None,
            needsReview: BRAIN_SUITE.Count.None,
          },
        });
        assert.deepEqual(readLines(drawerEl), before);

        drawer.setBrainRunning(null);
        drawer.setBrainStatus(buildStatus({ covered: BRAIN_SUITE.Count.Two }));
        drawer.setBrainCharactersPage(buildCastPage([buildRow({ lastRow: buildLastRow({ ...doneCase.fields }) })]));
        const metas = readCardMetas(drawerEl, Lize.characterId);
        assert.equal(metas[BRAIN_SUITE.Index.LastRow], `${BRAIN_SUITE.Text.LastRoundPrefix}${doneCase.text}`);
      }
    });

    it('shows Stopping as a disabled button while the lines stay, and brings the Runs back when running ends', () => {
      const { Lize } = BRAIN_SUITE.Person;
      const { drawer, drawerEl } = createLoadedBrain({ status: buildStatus({ lastRound: buildLastRound() }) });
      drawer.setBrainRunning({ stopping: false });
      drawer.applyBrainRoundEvent({
        event: BRAIN_SUITE.SseEvent.Started,
        data: { roundId: BRAIN_SUITE.Fixture.RoundId, characters: [{ ...Lize, newTurns: BRAIN_SUITE.Count.Eight }] },
      });
      drawer.setBrainRunning({ stopping: true });
      const stop = readById(drawerEl, BRAIN_SUITE.Id.Stop);
      assert.equal(stop.textContent, BRAIN_SUITE.Text.Stopping);
      assert.equal(stop.disabled, true);
      assert.deepEqual(readLines(drawerEl), [`${Lize.name}${BRAIN_SUITE.Text.LineJoin}${BRAIN_SUITE.Text.Waiting}`]);

      drawer.setBrainRunning(null);
      assert.equal(readById(drawerEl, BRAIN_SUITE.Id.Stop), null);
      drawer.setBrainStatus(buildStatus({ lastRound: buildLastRound() }));
      drawer.setBrainCharactersPage(buildCastPage([buildRow()]));
      assert.notEqual(readById(drawerEl, `${BRAIN_SUITE.Id.RunPrefix}${Lize.characterId}`), null);
      assert.notEqual(readById(drawerEl, BRAIN_SUITE.Id.RunAll), null);
      assert.equal(readLastRoundTexts(drawerEl).length, BRAIN_SUITE.Count.One);
      drawer.setBrainRunning({ stopping: false });
      assert.deepEqual(readLines(drawerEl), []);
    });

    it('keeps an open toggle, its page and the error across a status redraw and a switch to another tab and back', async () => {
      const lizeId = BRAIN_SUITE.Person.Lize.characterId;
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${lizeId}`;
      const { drawer, drawerEl } = createLoadedBrain({ rows: [buildRow({ summaryCount: BRAIN_SUITE.Count.Three })] });
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      drawer.setBrainSummariesPage(lizeId, buildCastPage([buildSummary()], { total: BRAIN_SUITE.Count.Three }));
      drawer.setBrainError(BRAIN_SUITE.Text.Down);

      /**
       * @returns {Array<string>}
       * @throws {TypeError}
       */
      const readState = () => [
        readById(drawerEl, toggleId).getAttribute(BRAIN_SUITE.Attribute.Expanded),
        ...drawerEl.querySelectorAll(BRAIN_SUITE.Selector.SummaryText).map((node) => node.textContent),
        ...drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Alert).map((node) => node.textContent),
      ];
      const expected = [BRAIN_SUITE.Attribute.True, BRAIN_SUITE.Text.FirstText, BRAIN_SUITE.Text.Down];
      assert.deepEqual(readState(), expected);
      drawer.setBrainStatus(buildStatus());
      assert.deepEqual(readState(), expected);
      drawer.setTab(BRAIN_SUITE.Tab.Other);
      drawer.setTab(BRAIN_SUITE.Tab.Id);
      assert.deepEqual(readState(), expected);
    });

    it('keeps focus on a toggle across a redraw, and moves it to Stop when a Run or Run all press starts the round', async () => {
      const lizeId = BRAIN_SUITE.Person.Lize.characterId;
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${lizeId}`;
      const { drawer, drawerEl, documentRef } = createLoadedBrain({ rows: [buildRow({ summaryCount: BRAIN_SUITE.Count.Three })] });
      const toggle = readById(drawerEl, toggleId);
      toggle.focus();
      drawer.setBrainStatus(buildStatus());
      assert.notEqual(readById(drawerEl, toggleId), toggle);
      assert.equal(documentRef.activeElement, readById(drawerEl, toggleId));
      drawer.setBrainRunning({ stopping: false });
      assert.notEqual(documentRef.activeElement.id, BRAIN_SUITE.Id.Stop);

      for (const runId of BRAIN_SUITE.RunFocusIds) {
        const harness = createLoadedBrain({ rows: [buildRow()] });
        const runButton = readById(harness.drawerEl, runId);
        runButton.focus();
        await runButton.dispatchEvent(BRAIN_SUITE.Event.Click);
        assert.equal(harness.documentRef.activeElement.id, runId);
        assert.equal(harness.calls.run.length, BRAIN_SUITE.Count.One);
        harness.drawer.setBrainRunning({ stopping: false });
        assert.equal(harness.documentRef.activeElement.id, BRAIN_SUITE.Id.Stop);
      }
    });

    it('sends the character ids for Run and null for Run all, and clears the error on each press', async () => {
      const lizeId = BRAIN_SUITE.Person.Lize.characterId;
      const { drawer, drawerEl, calls } = createLoadedBrain();
      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      await readById(drawerEl, `${BRAIN_SUITE.Id.RunPrefix}${lizeId}`).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert), null);
      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      await readById(drawerEl, BRAIN_SUITE.Id.RunAll).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert), null);
      assert.deepEqual(calls.run, [[[lizeId]], [null]]);
    });

    it('leaves the drawer untouched by every Brain setter on another tab, and only the pill follows', () => {
      const lizeId = BRAIN_SUITE.Person.Lize.characterId;
      const { drawer, drawerEl, documentRef } = createLoadedBrain({
        rows: [buildRow({ summaryCount: BRAIN_SUITE.Count.Three })],
      });
      drawer.setTab(BRAIN_SUITE.Tab.Memory);
      const search = findMemorySearch(drawerEl);
      search.focus();
      search.selectionStart = BRAIN_SUITE.Caret;

      /**
       * @returns {void}
       * @throws {assert.AssertionError}
       * @throws {TypeError}
       */
      const expectUntouched = () => {
        assert.equal(findMemorySearch(drawerEl), search);
        assert.equal(documentRef.activeElement, search);
        assert.equal(search.selectionStart, BRAIN_SUITE.Caret);
      };

      drawer.setBrainRunning({ stopping: false });
      expectUntouched();
      drawer.applyBrainRoundEvent({
        event: BRAIN_SUITE.SseEvent.Started,
        data: {
          roundId: BRAIN_SUITE.Fixture.RoundId,
          characters: [{ ...BRAIN_SUITE.Person.Lize, newTurns: BRAIN_SUITE.Count.Eight }],
        },
      });
      expectUntouched();
      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      expectUntouched();
      drawer.setBrainCharactersPage(buildCastPage([buildRow()]));
      expectUntouched();
      drawer.setBrainSummariesPage(lizeId, buildCastPage([buildSummary()]));
      expectUntouched();
      drawer.setBrainRunning(null);
      expectUntouched();
      drawer.setBrainStatus(buildStatus());
      expectUntouched();

      drawer.setBrainStatus(buildStatus({ pending: BRAIN_SUITE.Count.Two }));
      assert.equal(
        readById(drawerEl, BRAIN_SUITE.Id.BrainTab).querySelector(BRAIN_SUITE.Selector.Pill).textContent,
        BRAIN_SUITE.Text.PillTwo,
      );
      drawer.setTab(BRAIN_SUITE.Tab.Id);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert).textContent, BRAIN_SUITE.Text.Down);
    });

    it('shows the loading line and no Run, list or pager after a round ends, and no Retry while pending', () => {
      const lizeId = BRAIN_SUITE.Person.Lize.characterId;
      const { drawer, drawerEl } = createLoadedBrain({
        rows: [buildRow({ summaryCount: BRAIN_SUITE.Count.Three })],
        status: buildStatus({ lastRound: buildLastRound() }),
      });
      drawer.setBrainRunning({ stopping: false });
      drawer.setBrainRunning(null);
      expectLoadingBlock(drawerEl);
      assert.equal(readById(drawerEl, BRAIN_SUITE.Id.RunAll), null);
      assert.deepEqual(readLastRoundTexts(drawerEl), []);

      drawer.setBrainStatus(buildStatus({ lastRound: buildLastRound() }));
      drawer.setBrainCharactersPage(buildCastPage([buildRow({ summaryCount: BRAIN_SUITE.Count.Three })]));
      assert.notEqual(readById(drawerEl, `${BRAIN_SUITE.Id.RunPrefix}${lizeId}`), null);
      assert.notEqual(readById(drawerEl, BRAIN_SUITE.Id.RunAll), null);
      assert.equal(readLastRoundTexts(drawerEl).length, BRAIN_SUITE.Count.One);

      drawer.setBrainRunning({ stopping: false });
      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      drawer.setBrainRunning(null);
      expectLoadingBlock(drawerEl);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert).textContent, BRAIN_SUITE.Text.Down);

      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      assert.notEqual(readById(drawerEl, BRAIN_SUITE.Id.Retry), null);
      assert.deepEqual(listMetaTexts(drawerEl), []);
    });

    it('moves focus from Stop to the Brain tab button when Stop changes or goes, and nowhere without it', () => {
      for (const nextState of [{ stopping: true }, null]) {
        const { drawer, drawerEl, documentRef } = createLoadedBrain();
        drawer.setBrainRunning({ stopping: false });
        readById(drawerEl, BRAIN_SUITE.Id.Stop).focus();
        drawer.setBrainRunning(nextState);
        assert.equal(documentRef.activeElement, readById(drawerEl, BRAIN_SUITE.Id.BrainTab));
      }

      for (const nextState of [{ stopping: true }, null]) {
        const { drawer, drawerEl, documentRef } = createLoadedBrain();
        drawer.setBrainRunning({ stopping: false });
        assert.equal(documentRef.activeElement, documentRef.body);
        drawer.setBrainRunning(nextState);
        assert.notEqual(documentRef.activeElement, readById(drawerEl, BRAIN_SUITE.Id.BrainTab));
      }
    });

    it('writes a thousand summaries with the thousands separator in the toggle', () => {
      const { drawerEl } = createLoadedBrain({ rows: [buildRow({ summaryCount: BRAIN_SUITE.Count.Thousand })] });
      const toggle = readById(drawerEl, `${BRAIN_SUITE.Id.SummariesPrefix}${BRAIN_SUITE.Person.Lize.characterId}`);
      assert.equal(toggle.textContent, BRAIN_SUITE.Text.SummariesThousand);
    });

    it('releases a busy summaries toggle on an error, so that reopening it loads again', async () => {
      const lizeId = BRAIN_SUITE.Person.Lize.characterId;
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${lizeId}`;
      const { drawer, drawerEl, calls } = createLoadedBrain({
        rows: [buildRow({ summaryCount: BRAIN_SUITE.Count.Three })],
      });
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(readCardMetas(drawerEl, lizeId).includes(BRAIN_SUITE.Text.LoadingSummaries), true);

      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      assert.equal(readCardMetas(drawerEl, lizeId).includes(BRAIN_SUITE.Text.LoadingSummaries), false);
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.deepEqual(calls.summaries, [[lizeId, null], [lizeId, null]]);
      assert.equal(readCardMetas(drawerEl, lizeId).includes(BRAIN_SUITE.Text.LoadingSummaries), true);
    });

    it('loads again when a toggle is reopened after its page landed while it was closed', async () => {
      const lizeId = BRAIN_SUITE.Person.Lize.characterId;
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${lizeId}`;
      const { drawer, drawerEl, calls } = createLoadedBrain({
        rows: [buildRow({ summaryCount: BRAIN_SUITE.Count.Three })],
      });
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      drawer.setBrainSummariesPage(lizeId, buildCastPage([buildSummary({ text: BRAIN_SUITE.Text.StaleText })]));
      assert.equal(drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Summary).length, BRAIN_SUITE.Count.None);

      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.deepEqual(calls.summaries, [[lizeId, null], [lizeId, null]]);
      assert.equal(readCardMetas(drawerEl, lizeId).includes(BRAIN_SUITE.Text.LoadingSummaries), true);
      drawer.setBrainSummariesPage(lizeId, buildCastPage([buildSummary({ text: BRAIN_SUITE.Text.FreshText })]));
      assert.deepEqual(
        drawerEl.querySelectorAll(BRAIN_SUITE.Selector.SummaryText).map((node) => node.textContent),
        [BRAIN_SUITE.Text.FreshText],
      );
    });

    it('sends no second summaries request for a toggle opened again while its first load is busy', async () => {
      const lizeId = BRAIN_SUITE.Person.Lize.characterId;
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${lizeId}`;
      const { drawer, drawerEl, calls } = createLoadedBrain({
        rows: [buildRow({ summaryCount: BRAIN_SUITE.Count.Three })],
      });
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.deepEqual(calls.summaries, [[lizeId, null]]);
      assert.equal(readCardMetas(drawerEl, lizeId).includes(BRAIN_SUITE.Text.LoadingSummaries), true);

      drawer.setBrainSummariesPage(lizeId, buildCastPage([buildSummary()]));
      assert.equal(drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Summary).length, BRAIN_SUITE.Count.One);
      assert.equal(calls.summaries.length, BRAIN_SUITE.Count.One);
    });

    it('clears the error on a summaries toggle press and on a summaries Load more press', async () => {
      const lizeId = BRAIN_SUITE.Person.Lize.characterId;
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${lizeId}`;
      const { drawer, drawerEl } = createLoadedBrain({ rows: [buildRow({ summaryCount: BRAIN_SUITE.Count.Three })] });
      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      await readById(drawerEl, toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert), null);

      drawer.setBrainSummariesPage(
        lizeId,
        buildCastPage([buildSummary()], { total: BRAIN_SUITE.Count.Three, nextCursor: BRAIN_SUITE.Cursor.Summaries }),
      );
      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      assert.notEqual(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert), null);
      await readById(drawerEl, `${BRAIN_SUITE.Id.SummariesMorePrefix}${lizeId}`).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert), null);
    });
  });

  describe('in the drawer, with the two review lists', () => {
    const { Id, Text, Label, Action, Kind, ProposalId, EntryId, State, Selector, Cursor, Tag, Attribute, FieldName } =
      BRAIN_SUITE.Lists;
    const { Lize, Frost, Gamel } = BRAIN_SUITE.Person;
    const { Count } = BRAIN_SUITE;

    /**
     * @param {number} count
     * @returns {Array<object>}
     */
    function buildAddRows(count) {
      const ids = [ProposalId.First, ProposalId.Second, ProposalId.Third, ProposalId.Fourth];
      return ids.slice(Count.None, count).map((proposalId) => buildProposal({ id: proposalId }));
    }

    it('draws each kind of proposal with its head, body lines, changed-turn line and buttons in order', () => {
      const proposals = [
        buildProposal({ id: ProposalId.Add }),
        buildProposal({
          id: ProposalId.Replace,
          action: Action.Replace,
          kind: Kind.Relationship,
          aboutName: Frost.name,
          entryId: EntryId.Current,
          currentText: Text.CurrentText,
          text: Text.ReplaceText,
          basedOnChangedTurn: true,
        }),
        buildProposal({
          id: ProposalId.Retire,
          action: Action.Retire,
          kind: Kind.Habit,
          entryId: EntryId.Retired,
          currentText: Text.RetireText,
          text: null,
        }),
        buildProposal({
          id: ProposalId.Field,
          action: Action.Field,
          kind: null,
          field: FieldName.Hair,
          text: Text.FieldText,
        }),
      ];
      const { drawerEl } = createListsBrain({ proposals });
      const heading = readById(drawerEl, Id.ProposalsHeading);
      assert.equal(heading.textContent, formatHeading(Text.WaitingTitle, proposals.length));
      assert.equal(heading.getAttribute(Attribute.TabIndex), Attribute.Minus);
      const expectations = [
        { id: ProposalId.Add, head: Text.HeadNew, body: [Text.AddText], lines: [], labels: [Label.Edit, Label.Drop, Label.Accept] },
        {
          id: ProposalId.Replace,
          head: Text.HeadChange,
          body: [Text.Was, Text.Now],
          lines: [Text.ChangedTurn],
          labels: [Label.Edit, Label.Drop, Label.Accept],
        },
        { id: ProposalId.Retire, head: Text.HeadRetire, body: [Text.RetireText], lines: [], labels: [Label.Drop, Label.Accept] },
        { id: ProposalId.Field, head: Text.HeadCard, body: [Text.FieldText], lines: [], labels: [Label.Edit, Label.Drop, Label.Accept] },
      ];
      for (const expected of expectations) {
        const card = proposalCard(drawerEl, expected.id);
        assert.equal(card.querySelector(BRAIN_SUITE.Selector.Title).textContent, expected.head, expected.id);
        assert.deepEqual(readTexts(card, Selector.RowText), expected.body, expected.id);
        assert.deepEqual(readTexts(card, Selector.ListLine), expected.lines, expected.id);
        assert.deepEqual(readLabels(card), expected.labels, expected.id);
      }
      const accept = readById(drawerEl, `${Id.AcceptPrefix}${ProposalId.Add}`);
      assert.equal(accept.classList.contains(BRAIN_SUITE.Class.Primary), true);
      assert.equal(accept.parentNode.classList.contains(BRAIN_SUITE.Class.Actions), true);
      assert.equal(accept.parentNode.children.at(-Count.One), accept);
      assert.equal(readById(drawerEl, `${Id.EditPrefix}${ProposalId.Retire}`), null);
    });

    it('shows the refusal text of a proposal that no longer fits and leaves it Drop alone', () => {
      const { drawerEl } = createListsBrain({
        proposals: [buildProposal({ id: ProposalId.Refused, refusal: Text.Refusal })],
      });
      const card = proposalCard(drawerEl, ProposalId.Refused);
      assert.deepEqual(readTexts(card, Selector.ListLine), [Text.Refusal]);
      assert.deepEqual(readLabels(card), [Label.Drop]);
      assert.equal(readById(drawerEl, `${Id.AcceptPrefix}${ProposalId.Refused}`), null);
      assert.equal(readById(drawerEl, `${Id.EditPrefix}${ProposalId.Refused}`), null);
      assert.equal(readById(drawerEl, `${Id.AcceptAllPrefix}${Lize.characterId}`), null);
    });

    it('draws a current and a retired needs-review row with their buttons in order, and a relationship with its person', () => {
      const review = [
        buildEntry(),
        buildEntry({ id: EntryId.Retired, kind: Kind.Want, text: Text.ReviewRetiredText, state: State.Retired }),
        buildEntry({
          id: EntryId.Third,
          characterId: Frost.characterId,
          characterName: Frost.name,
          kind: Kind.Relationship,
          aboutName: Lize.name,
          text: Text.ReviewRelationshipText,
        }),
      ];
      const { drawerEl } = createListsBrain({ review });
      assert.equal(readById(drawerEl, Id.ReviewHeading).textContent, formatHeading(Text.ReviewTitle, review.length));
      const expectations = [
        { id: EntryId.Current, line: Text.ReviewCurrentLine, labels: [Label.Remove, Label.Keep] },
        { id: EntryId.Retired, line: Text.ReviewRetiredLine, labels: [Label.Restore, Label.Keep] },
        { id: EntryId.Third, line: Text.ReviewRelationshipLine, labels: [Label.Remove, Label.Keep] },
      ];
      for (const expected of expectations) {
        const card = reviewCard(drawerEl, expected.id);
        assert.deepEqual(readTexts(card, Selector.RowText), [expected.line], expected.id);
        assert.deepEqual(readTexts(card, Selector.ListLine), [Text.ChangedTurn], expected.id);
        assert.deepEqual(readLabels(card), expected.labels, expected.id);
      }
      const keep = readById(drawerEl, `${Id.KeepPrefix}${EntryId.Current}`);
      assert.equal(keep.classList.contains(BRAIN_SUITE.Class.Primary), true);
      assert.equal(keep.parentNode.children.at(-Count.One), keep);
    });

    it('groups consecutive rows of one character with one Accept all each, none above the groups, none for refused rows only', () => {
      const proposals = [
        buildProposal({ id: ProposalId.First }),
        buildProposal({ id: ProposalId.Second, refusal: Text.Refusal }),
        buildProposal({
          id: ProposalId.Third,
          characterId: Frost.characterId,
          characterName: Frost.name,
          refusal: Text.Refusal,
        }),
        buildProposal({ id: ProposalId.Fourth, characterId: Gamel.characterId, characterName: Gamel.name }),
      ];
      const { drawerEl } = createListsBrain({ proposals });
      const heading = readById(drawerEl, Id.ProposalsHeading);
      const heads = heading.parentNode.querySelectorAll(Selector.GroupHead);
      assert.deepEqual(
        heads.map((head) => head.querySelector(BRAIN_SUITE.Selector.Title).textContent),
        [Lize.name, Frost.name, Gamel.name],
      );
      assert.deepEqual(heads.map((head) => readLabels(head)), [[Label.AcceptAll], [], [Label.AcceptAll]]);
      assert.deepEqual(
        listButtons(drawerEl, Id.AcceptAllPrefix).map((button) => button.id),
        [`${Id.AcceptAllPrefix}${Lize.characterId}`, `${Id.AcceptAllPrefix}${Gamel.characterId}`],
      );
      assert.equal(heading.parentNode.children[Count.None], heading);
      assert.equal(heading.parentNode.children[Count.One].children[Count.None], heads[Count.None]);
    });

    it('shows Loading... in both lists until the first page has arrived, and the empty lines after an empty first page', () => {
      const { drawer, drawerEl } = createBrainHarness();
      assert.deepEqual(readBlockLines(drawerEl, Id.ProposalsHeading), [Text.Loading]);
      assert.deepEqual(readBlockLines(drawerEl, Id.ReviewHeading), [Text.Loading]);
      assert.equal(readById(drawerEl, Id.ProposalsHeading).textContent, formatHeading(Text.WaitingTitle, Count.None));
      assert.equal(readById(drawerEl, Id.ReviewHeading).textContent, formatHeading(Text.ReviewTitle, Count.None));

      drawer.setBrainStatus(buildStatus());
      drawer.setBrainProposalsPage(buildCastPage([]), { append: false });
      assert.deepEqual(readBlockLines(drawerEl, Id.ProposalsHeading), [Text.ProposalsEmpty]);
      assert.deepEqual(readBlockLines(drawerEl, Id.ReviewHeading), [Text.Loading]);
      drawer.setBrainReviewPage(buildCastPage([]), { append: false });
      assert.deepEqual(readBlockLines(drawerEl, Id.ReviewHeading), [Text.ReviewEmpty]);
      assert.deepEqual(readBlockShowing(drawerEl, Id.ProposalsHeading), []);
      assert.deepEqual(readBlockShowing(drawerEl, Id.ReviewHeading), []);
    });

    it('opens an edit box with the round text, required, focused, and Cancel throws the typed text away', async () => {
      const proposals = [
        buildProposal({ id: ProposalId.Add }),
        buildProposal({ id: ProposalId.Field, action: Action.Field, kind: null, field: FieldName.Hair, text: Text.FieldText }),
      ];
      const { drawerEl, documentRef } = createListsBrain({ proposals });
      const cases = [
        { id: ProposalId.Add, tag: Tag.Input, text: Text.AddText, typed: Text.Typed },
        { id: ProposalId.Field, tag: Tag.Textarea, text: Text.FieldText, typed: Text.TypedField },
      ];
      for (const expected of cases) {
        const boxId = `${Id.EditTextPrefix}${expected.id}`;
        const editId = `${Id.EditPrefix}${expected.id}`;
        assert.equal(readById(drawerEl, boxId), null, expected.id);
        await press(drawerEl, editId);
        const box = readById(drawerEl, boxId);
        assert.equal(box.tagName, expected.tag, expected.id);
        assert.equal(box.value, expected.text, expected.id);
        assert.equal(box.getAttribute(Attribute.Required), BRAIN_SUITE.Attribute.True, expected.id);
        assert.equal(documentRef.activeElement, box, expected.id);
        assert.equal(readById(drawerEl, editId).textContent, Label.Cancel, expected.id);
        const label = box.parentNode.querySelector(Selector.Label);
        assert.equal(label.getAttribute(Attribute.For), boxId, expected.id);
        assert.equal(label.querySelector(Selector.Marker).textContent, Text.RequiredMarker, expected.id);
        assert.equal(readTexts(proposalCard(drawerEl, expected.id), Selector.RowText).length, Count.None, expected.id);

        await typeInto(drawerEl, boxId, expected.typed);
        await press(drawerEl, editId);
        assert.equal(readById(drawerEl, boxId), null, expected.id);
        assert.equal(readById(drawerEl, editId).textContent, Label.Edit, expected.id);
        await press(drawerEl, editId);
        assert.equal(readById(drawerEl, boxId).value, expected.text, expected.id);
        await press(drawerEl, editId);
      }
    });

    it('keeps two edit boxes open at once, and their typed text across a redraw and a change of drawer tab', async () => {
      const { drawer, drawerEl } = createListsBrain({ proposals: buildAddRows(Count.Two) });
      const firstBox = `${Id.EditTextPrefix}${ProposalId.First}`;
      const secondBox = `${Id.EditTextPrefix}${ProposalId.Second}`;
      await press(drawerEl, `${Id.EditPrefix}${ProposalId.First}`);
      await press(drawerEl, `${Id.EditPrefix}${ProposalId.Second}`);
      assert.notEqual(readById(drawerEl, firstBox), null);
      assert.notEqual(readById(drawerEl, secondBox), null);
      await typeInto(drawerEl, firstBox, Text.Typed);
      await typeInto(drawerEl, secondBox, Text.TypedOther);

      drawer.setBrainStatus(buildStatus({ pending: Count.Two }));
      assert.equal(readById(drawerEl, firstBox).value, Text.Typed);
      assert.equal(readById(drawerEl, secondBox).value, Text.TypedOther);
      drawer.setTab(BRAIN_SUITE.Tab.Other);
      assert.equal(readById(drawerEl, firstBox), null);
      drawer.setTab(BRAIN_SUITE.Tab.Id);
      assert.equal(readById(drawerEl, firstBox).value, Text.Typed);
      assert.equal(readById(drawerEl, secondBox).value, Text.TypedOther);
    });

    it('sends the typed text with Accept when the box is open, else null, and shows the busy state at once', async () => {
      const { drawerEl, calls } = createListsBrain({ proposals: buildAddRows(Count.Two) });
      await press(drawerEl, `${Id.EditPrefix}${ProposalId.First}`);
      await typeInto(drawerEl, `${Id.EditTextPrefix}${ProposalId.First}`, Text.Typed);
      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`);
      assert.deepEqual(calls.accept, [[ProposalId.First, Text.Typed, false]]);
      const card = proposalCard(drawerEl, ProposalId.First);
      const accept = readById(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`);
      assert.equal(accept.textContent, BRAIN_SUITE.Text.Working);
      assert.equal(accept.classList.contains(BRAIN_SUITE.Class.Loading), true);
      assert.deepEqual(card.querySelectorAll(BRAIN_SUITE.Selector.Button).map((button) => button.disabled), [true, true, true]);
      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`);
      await press(drawerEl, `${Id.DropPrefix}${ProposalId.First}`);
      assert.equal(calls.accept.length, Count.One);
      assert.equal(calls.drop.length, Count.None);

      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.Second}`);
      assert.deepEqual(calls.accept[Count.One], [ProposalId.Second, null, false]);
    });

    it('removes a row whose action succeeded, and keeps its box, typed text and a message when it is refused', async () => {
      const { drawerEl, calls } = createListsBrain({ proposals: buildAddRows(Count.Two) });
      await press(drawerEl, `${Id.EditPrefix}${ProposalId.First}`);
      await typeInto(drawerEl, `${Id.EditTextPrefix}${ProposalId.First}`, Text.Typed);
      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`);
      await answerHeld(calls, Count.None, new Error(Text.Message));
      const card = proposalCard(drawerEl, ProposalId.First);
      const alertBox = card.querySelector(BRAIN_SUITE.Selector.Alert);
      assert.equal(alertBox.textContent, Text.Message);
      assert.equal(alertBox.classList.contains(BRAIN_SUITE.Class.Danger), true);
      assert.equal(readById(drawerEl, `${Id.EditTextPrefix}${ProposalId.First}`).value, Text.Typed);
      assert.deepEqual(card.querySelectorAll(BRAIN_SUITE.Selector.Button).map((button) => button.disabled), [false, false, false]);
      assert.equal(readById(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`).textContent, Label.Accept);

      await press(drawerEl, `${Id.DropPrefix}${ProposalId.First}`);
      assert.deepEqual(calls.drop, [[ProposalId.First]]);
      assert.equal(proposalCard(drawerEl, ProposalId.First).querySelector(BRAIN_SUITE.Selector.Alert), null);
      await answerHeld(calls, Count.One, {});
      assert.equal(proposalCard(drawerEl, ProposalId.First), null);
      assert.equal(readById(drawerEl, `${Id.EditTextPrefix}${ProposalId.First}`), null);
      assert.notEqual(proposalCard(drawerEl, ProposalId.Second), null);
      assert.equal(calls.moreProposals.length, Count.None);
      assert.equal(calls.moreReview.length, Count.None);
    });

    it('sends the right arguments for Keep, Remove and Restore, and removes the review row on success', async () => {
      const review = [
        buildEntry(),
        buildEntry({ id: EntryId.Retired, state: State.Retired }),
        buildEntry({ id: EntryId.Third }),
      ];
      const { drawerEl, calls } = createListsBrain({ review });
      await press(drawerEl, `${Id.KeepPrefix}${EntryId.Current}`);
      await press(drawerEl, `${Id.RestorePrefix}${EntryId.Retired}`);
      await press(drawerEl, `${Id.RemovePrefix}${EntryId.Third}`);
      assert.deepEqual(calls.keep, [[Lize.characterId, EntryId.Current]]);
      assert.deepEqual(calls.restore, [[Lize.characterId, EntryId.Retired]]);
      assert.deepEqual(calls.remove, [[Lize.characterId, EntryId.Third]]);
      for (const gateIndex of [Count.None, Count.One, Count.Two]) {
        await answerHeld(calls, gateIndex, {});
      }
      assert.equal(reviewCard(drawerEl, EntryId.Current), null);
      assert.equal(reviewCard(drawerEl, EntryId.Retired), null);
      assert.equal(reviewCard(drawerEl, EntryId.Third), null);
      assert.deepEqual(readBlockLines(drawerEl, Id.ReviewHeading), [Text.ReviewEmpty]);
    });

    it('accepts all of one character: her on-screen ids without refused rows, in order, with the report line until the next click', async () => {
      const proposals = [
        buildProposal({ id: ProposalId.First }),
        buildProposal({ id: ProposalId.Second, refusal: Text.Refusal }),
        buildProposal({ id: ProposalId.Third }),
        buildProposal({ id: ProposalId.Fourth, characterId: Frost.characterId, characterName: Frost.name }),
      ];
      const { drawerEl, calls } = createListsBrain({ proposals });
      const lizeAll = `${Id.AcceptAllPrefix}${Lize.characterId}`;
      await press(drawerEl, lizeAll);
      assert.deepEqual(calls.acceptAll, [[[ProposalId.First, ProposalId.Third]]]);
      assert.equal(readById(drawerEl, lizeAll).textContent, BRAIN_SUITE.Text.Working);
      assert.equal(readById(drawerEl, lizeAll).disabled, true);
      assert.equal(readById(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`).disabled, true);
      assert.equal(readById(drawerEl, `${Id.DropPrefix}${ProposalId.Second}`).disabled, false);
      assert.equal(readById(drawerEl, `${Id.AcceptAllPrefix}${Frost.characterId}`).disabled, false);
      await press(drawerEl, lizeAll);
      assert.equal(calls.acceptAll.length, Count.One);

      await answerHeld(calls, Count.None, Text.ReportAnswer);
      assert.deepEqual(readBlockLines(drawerEl, Id.ProposalsHeading).slice(Count.None, Count.One), [Text.Report]);
      assert.equal(readById(drawerEl, lizeAll).disabled, false);
      assert.notEqual(proposalCard(drawerEl, ProposalId.First), null);

      await press(drawerEl, `${Id.DropPrefix}${ProposalId.Fourth}`);
      assert.equal(readBlockLines(drawerEl, Id.ProposalsHeading).includes(Text.Report), false);
    });

    it('shows an accept all refusal as a danger alert under the proposals heading, not at the top of the tab, and releases the rows', async () => {
      const { drawerEl, calls } = createListsBrain({ proposals: buildAddRows(Count.Two) });
      const lizeAll = `${Id.AcceptAllPrefix}${Lize.characterId}`;
      await press(drawerEl, lizeAll);
      await answerHeld(calls, Count.None, new Error(Text.AcceptAllError));
      const alertBoxes = drawerEl.querySelectorAll(BRAIN_SUITE.Selector.Alert);
      assert.equal(alertBoxes.length, Count.One);
      const listAlert = readById(drawerEl, Id.ProposalsHeading).parentNode.querySelector(BRAIN_SUITE.Selector.Alert);
      assert.equal(listAlert, alertBoxes[Count.None]);
      assert.equal(listAlert.textContent, Text.AcceptAllError);
      assert.equal(listAlert.getAttribute(BRAIN_SUITE.Attribute.Role), BRAIN_SUITE.Attribute.Alert);
      assert.equal(listAlert.classList.contains(BRAIN_SUITE.Class.Danger), true);
      assert.equal(readById(drawerEl, lizeAll).disabled, false);
      assert.equal(readById(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`).disabled, false);
      assert.equal(readBlockLines(drawerEl, Id.ProposalsHeading).includes(Text.Report), false);

      await press(drawerEl, `${Id.DropPrefix}${ProposalId.First}`);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert), null);
    });

    it('drops the open edit of a row whose new page carries a refusal, shows its message and Drop alone, and keeps Accept all enabled', async () => {
      const { drawer, drawerEl } = createListsBrain({ proposals: buildAddRows(Count.Two) });
      const lizeAll = `${Id.AcceptAllPrefix}${Lize.characterId}`;
      await press(drawerEl, `${Id.EditPrefix}${ProposalId.First}`);
      await typeInto(drawerEl, `${Id.EditTextPrefix}${ProposalId.First}`, Text.Typed);
      assert.equal(readById(drawerEl, lizeAll).disabled, true);

      const refusedPage = [
        buildProposal({ id: ProposalId.First, refusal: Text.Refusal }),
        buildProposal({ id: ProposalId.Second }),
      ];
      drawer.setBrainProposalsPage(buildCastPage(refusedPage, { total: Count.Two }), { append: false });
      const card = proposalCard(drawerEl, ProposalId.First);
      assert.equal(readById(drawerEl, `${Id.EditTextPrefix}${ProposalId.First}`), null);
      assert.deepEqual(readTexts(card, Selector.ListLine), [Text.Refusal]);
      assert.deepEqual(readLabels(card), [Label.Drop]);
      assert.equal(readById(drawerEl, lizeAll).disabled, false);
      assert.equal(readBlockLines(drawerEl, Id.ProposalsHeading).includes(Text.FinishEdit), false);
    });

    it('removes the needs-review row of an accepted change or retire, and keeps it after a Drop', async () => {
      const proposals = [
        buildProposal({
          id: ProposalId.First,
          action: Action.Replace,
          entryId: EntryId.Current,
          currentText: Text.CurrentText,
          text: Text.ReplaceText,
        }),
        buildProposal({
          id: ProposalId.Second,
          action: Action.Retire,
          entryId: EntryId.Retired,
          currentText: Text.RetireText,
          text: null,
        }),
        buildProposal({
          id: ProposalId.Third,
          action: Action.Replace,
          entryId: EntryId.Third,
          currentText: Text.CurrentText,
          text: Text.ReplaceText,
        }),
      ];
      const review = [
        buildEntry(),
        buildEntry({ id: EntryId.Retired, state: State.Retired }),
        buildEntry({ id: EntryId.Third }),
      ];
      const { drawerEl, calls } = createListsBrain({ proposals, review });
      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`);
      await answerHeld(calls, Count.None, {});
      assert.equal(proposalCard(drawerEl, ProposalId.First), null);
      assert.equal(reviewCard(drawerEl, EntryId.Current), null);
      assert.notEqual(reviewCard(drawerEl, EntryId.Retired), null);

      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.Second}`);
      await answerHeld(calls, Count.One, {});
      assert.equal(proposalCard(drawerEl, ProposalId.Second), null);
      assert.equal(reviewCard(drawerEl, EntryId.Retired), null);
      assert.notEqual(reviewCard(drawerEl, EntryId.Third), null);

      await press(drawerEl, `${Id.DropPrefix}${ProposalId.Third}`);
      await answerHeld(calls, Count.Two, {});
      assert.equal(proposalCard(drawerEl, ProposalId.Third), null);
      assert.notEqual(reviewCard(drawerEl, EntryId.Third), null);
    });

    it('disables Accept all with its line while an edit is open in her group only, and enables it again on Cancel', async () => {
      const proposals = [
        buildProposal({ id: ProposalId.First }),
        buildProposal({ id: ProposalId.Second, characterId: Frost.characterId, characterName: Frost.name }),
      ];
      const { drawerEl } = createListsBrain({ proposals });
      const lizeAll = `${Id.AcceptAllPrefix}${Lize.characterId}`;
      const frostAll = `${Id.AcceptAllPrefix}${Frost.characterId}`;
      assert.equal(readById(drawerEl, lizeAll).disabled, false);
      await press(drawerEl, `${Id.EditPrefix}${ProposalId.First}`);
      assert.equal(readById(drawerEl, lizeAll).disabled, true);
      assert.equal(readById(drawerEl, frostAll).disabled, false);
      const heads = readById(drawerEl, Id.ProposalsHeading).parentNode.querySelectorAll(Selector.GroupHead);
      assert.deepEqual(readTexts(heads[Count.None], Selector.ListLine), [Text.FinishEdit]);
      assert.deepEqual(readTexts(heads[Count.One], Selector.ListLine), []);

      await press(drawerEl, `${Id.EditPrefix}${ProposalId.First}`);
      assert.equal(readById(drawerEl, lizeAll).disabled, false);
      assert.deepEqual(readTexts(readById(drawerEl, Id.ProposalsHeading).parentNode, Selector.ListLine), []);
    });

    it('moves focus to the next row Accept, else the previous row, else the heading, after a row leaves', async () => {
      const cases = [
        { leaving: ProposalId.Second, focused: `${Id.AcceptPrefix}${ProposalId.Third}` },
        { leaving: ProposalId.Third, focused: `${Id.AcceptPrefix}${ProposalId.Second}` },
        { leaving: ProposalId.First, focused: `${Id.AcceptPrefix}${ProposalId.Second}` },
      ];
      for (const expected of cases) {
        const { drawerEl, documentRef, calls } = createListsBrain({ proposals: buildAddRows(Count.Three) });
        await press(drawerEl, `${Id.AcceptPrefix}${expected.leaving}`);
        await answerHeld(calls, Count.None, {});
        assert.equal(documentRef.activeElement.id, expected.focused, expected.leaving);
      }

      const only = createListsBrain({ proposals: buildAddRows(Count.One) });
      await press(only.drawerEl, `${Id.DropPrefix}${ProposalId.First}`);
      await answerHeld(only.calls, Count.None, {});
      assert.equal(only.documentRef.activeElement.id, Id.ProposalsHeading);
    });

    it('moves focus to Drop of a next row that has a refusal, and to Keep in the review list', async () => {
      const refused = createListsBrain({
        proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second, refusal: Text.Refusal })],
      });
      await press(refused.drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`);
      await answerHeld(refused.calls, Count.None, {});
      assert.equal(refused.documentRef.activeElement.id, `${Id.DropPrefix}${ProposalId.Second}`);

      const review = createListsBrain({ review: [buildEntry(), buildEntry({ id: EntryId.Retired, state: State.Retired })] });
      await press(review.drawerEl, `${Id.RemovePrefix}${EntryId.Current}`);
      await answerHeld(review.calls, Count.None, {});
      assert.equal(review.documentRef.activeElement.id, `${Id.KeepPrefix}${EntryId.Retired}`);
      await press(review.drawerEl, `${Id.KeepPrefix}${EntryId.Retired}`);
      await answerHeld(review.calls, Count.One, {});
      assert.equal(review.documentRef.activeElement.id, Id.ReviewHeading);
    });

    it('leaves focus where the operator put it in another row edit box while a row leaves', async () => {
      const { drawerEl, documentRef, calls } = createListsBrain({ proposals: buildAddRows(Count.Three) });
      await press(drawerEl, `${Id.EditPrefix}${ProposalId.Third}`);
      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`);
      readById(drawerEl, `${Id.EditTextPrefix}${ProposalId.Third}`).focus();
      await answerHeld(calls, Count.None, {});
      assert.equal(proposalCard(drawerEl, ProposalId.First), null);
      assert.equal(documentRef.activeElement.id, `${Id.EditTextPrefix}${ProposalId.Third}`);
    });

    it('asks for the next page by itself when the last row on screen leaves and a cursor remains, else shows the empty line', async () => {
      const paged = createListsBrain({
        proposals: buildAddRows(Count.One),
        pending: Count.Three,
        proposalsCursor: Cursor.Proposals,
      });
      await press(paged.drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`);
      await answerHeld(paged.calls, Count.None, {});
      assert.deepEqual(paged.calls.moreProposals, [[Cursor.Proposals]]);
      const busy = readById(paged.drawerEl, Id.ProposalsMore);
      assert.equal(busy.textContent, BRAIN_SUITE.Text.Working);
      assert.equal(busy.disabled, true);
      assert.equal(readBlockLines(paged.drawerEl, Id.ProposalsHeading).includes(Text.ProposalsEmpty), false);
      assert.equal(paged.documentRef.activeElement.id, Id.ProposalsHeading);

      paged.drawer.setBrainProposalsPage(buildCastPage(buildAddRows(Count.Three).slice(Count.One), { total: Count.Three }), {
        append: true,
      });
      assert.notEqual(proposalCard(paged.drawerEl, ProposalId.Second), null);
      assert.equal(readById(paged.drawerEl, Id.ProposalsMore), null);

      const finished = createListsBrain({ review: [buildEntry()] });
      await press(finished.drawerEl, `${Id.KeepPrefix}${EntryId.Current}`);
      await answerHeld(finished.calls, Count.None, {});
      assert.deepEqual(finished.calls.moreReview, []);
      assert.deepEqual(readBlockLines(finished.drawerEl, Id.ReviewHeading), [Text.ReviewEmpty]);
      assert.equal(readById(finished.drawerEl, Id.ReviewMore), null);
    });

    it('pages both lists: Load more is busy at once, one call per press, the page is added, and Showing follows', async () => {
      for (const expected of BRAIN_SUITE.Lists.PagerCases) {
        const { isProposals } = expected;
        const { drawer, drawerEl, calls } = createListsBrain({
          proposals: isProposals ? buildAddRows(Count.Two) : [],
          review: isProposals ? [] : [buildEntry(), buildEntry({ id: EntryId.Retired })],
          pending: isProposals ? Count.Three : Count.None,
          needsReview: isProposals ? Count.None : Count.Three,
          proposalsCursor: isProposals ? expected.cursor : null,
          reviewCursor: isProposals ? null : expected.cursor,
        });
        assert.deepEqual(readBlockShowing(drawerEl, expected.heading), [BRAIN_SUITE.Text.ShowingTwoOfThree], expected.heading);
        await press(drawerEl, expected.more);
        const busy = readById(drawerEl, expected.more);
        assert.equal(busy.textContent, BRAIN_SUITE.Text.Working, expected.heading);
        assert.equal(busy.disabled, true, expected.heading);
        assert.equal(busy.classList.contains(BRAIN_SUITE.Class.Loading), true, expected.heading);
        await press(drawerEl, expected.more);
        assert.deepEqual(calls[expected.called], [[expected.cursor]], expected.heading);

        const nextItems = isProposals ? [buildProposal({ id: ProposalId.Third })] : [buildEntry({ id: EntryId.Third })];
        drawer[expected.set](buildCastPage(nextItems, { total: Count.Three }), { append: true });
        assert.deepEqual(readBlockShowing(drawerEl, expected.heading), [BRAIN_SUITE.Text.ShowingThreeOfThree], expected.heading);
        assert.equal(readById(drawerEl, expected.more), null, expected.heading);
      }
    });

    it('releases a busy Load more of both lists when the tab shows an error', async () => {
      const { drawer, drawerEl } = createListsBrain({
        proposals: buildAddRows(Count.One),
        review: [buildEntry()],
        pending: Count.Two,
        needsReview: Count.Two,
        proposalsCursor: Cursor.Proposals,
        reviewCursor: Cursor.Review,
      });
      await press(drawerEl, Id.ProposalsMore);
      await press(drawerEl, Id.ReviewMore);
      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      assert.equal(readById(drawerEl, Id.ProposalsMore).disabled, false);
      assert.equal(readById(drawerEl, Id.ReviewMore).disabled, false);
    });

    it('keeps both lists and their counts on screen while a round runs, while the Round block loads, and when it shows its error', () => {
      const { drawer, drawerEl } = createListsBrain({
        proposals: buildAddRows(Count.Two),
        review: [buildEntry()],
      });
      /**
       * @returns {void}
       * @throws {assert.AssertionError}
       */
      const expectLists = () => {
        assert.equal(readById(drawerEl, Id.ProposalsHeading).textContent, formatHeading(Text.WaitingTitle, Count.Two));
        assert.equal(readById(drawerEl, Id.ReviewHeading).textContent, formatHeading(Text.ReviewTitle, Count.One));
        assert.notEqual(proposalCard(drawerEl, ProposalId.First), null);
        assert.notEqual(reviewCard(drawerEl, EntryId.Current), null);
        assert.deepEqual(readBlockShowing(drawerEl, Id.ProposalsHeading), [Text.ShowingTwoOfTwo]);
        assert.deepEqual(readBlockShowing(drawerEl, Id.ReviewHeading), [Text.ShowingOneOfOne]);
      };
      expectLists();
      drawer.setBrainRunning({ stopping: false });
      assert.notEqual(readById(drawerEl, BRAIN_SUITE.Id.Stop), null);
      expectLists();
      drawer.setBrainRunning(null);
      assert.equal(listMetaTexts(drawerEl).includes(BRAIN_SUITE.Text.Loading), true);
      expectLists();
      drawer.setBrainError(BRAIN_SUITE.Text.Down);
      assert.notEqual(readById(drawerEl, BRAIN_SUITE.Id.Retry), null);
      expectLists();
    });

    it('clears both lists, their counts and the typed text with a campaign switch', async () => {
      const { drawer, drawerEl } = createListsBrain({ proposals: buildAddRows(Count.Two), review: [buildEntry()] });
      await press(drawerEl, `${Id.EditPrefix}${ProposalId.First}`);
      await typeInto(drawerEl, `${Id.EditTextPrefix}${ProposalId.First}`, Text.Typed);
      drawer.setCampaign(buildPolishCampaign({ id: BRAIN_SUITE.CampaignId.Second }));
      assert.equal(readById(drawerEl, Id.ProposalsHeading).textContent, formatHeading(Text.WaitingTitle, Count.None));
      assert.equal(readById(drawerEl, Id.ReviewHeading).textContent, formatHeading(Text.ReviewTitle, Count.None));
      assert.equal(proposalCard(drawerEl, ProposalId.First), null);
      assert.equal(reviewCard(drawerEl, EntryId.Current), null);
      assert.deepEqual(readBlockLines(drawerEl, Id.ProposalsHeading), [Text.Loading]);
      assert.deepEqual(readBlockLines(drawerEl, Id.ReviewHeading), [Text.Loading]);

      drawer.setCampaign(buildPolishCampaign({ id: BRAIN_SUITE.CampaignId.First }));
      drawer.setBrainProposalsPage(buildCastPage(buildAddRows(Count.Two)), { append: false });
      assert.equal(readById(drawerEl, `${Id.EditTextPrefix}${ProposalId.First}`), null);
      assert.equal(readById(drawerEl, `${Id.EditPrefix}${ProposalId.First}`).textContent, Label.Edit);
    });

    it('merges a refresh in place: a refusal shows its message and Drop alone, no change is held, and another open edit box keeps its text and focus', async () => {
      const { drawer, drawerEl, documentRef } = createListsBrain({ proposals: buildAddRows(Count.Two) });
      const secondBoxId = `${Id.EditTextPrefix}${ProposalId.Second}`;
      await press(drawerEl, `${Id.EditPrefix}${ProposalId.First}`);
      await press(drawerEl, `${Id.EditPrefix}${ProposalId.Second}`);
      await typeInto(drawerEl, `${Id.EditTextPrefix}${ProposalId.First}`, Text.Typed);
      await typeInto(drawerEl, secondBoxId, Text.TypedOther);
      readById(drawerEl, secondBoxId).focus();

      drawer.mergeBrainProposalsRefresh(buildCastPage(
        [buildProposal({ id: ProposalId.First, refusal: Text.Refusal }), buildProposal({ id: ProposalId.Second })],
        { total: Count.Two },
      ));
      const card = proposalCard(drawerEl, ProposalId.First);
      assert.equal(readById(drawerEl, `${Id.EditTextPrefix}${ProposalId.First}`), null);
      assert.deepEqual(readTexts(card, Selector.ListLine), [Text.Refusal]);
      assert.deepEqual(readLabels(card), [Label.Drop]);
      assert.equal(readById(drawerEl, Id.ProposalsShow), null);
      assert.deepEqual(readBlockShowing(drawerEl, Id.ProposalsHeading), [Text.ShowingTwoOfTwo]);
      assert.equal(readById(drawerEl, secondBoxId).value, Text.TypedOther);
      assert.equal(documentRef.activeElement.id, secondBoxId);
    });

    it('holds a refresh that adds, removes or reorders a row until Show, which brings the new rows and focuses the heading', async () => {
      const { First: first, Second: second, Third: third } = ProposalId;
      const cases = [
        {
          name: Text.HeldOneMore,
          screen: [first, second],
          refreshed: [first, second, third],
          pending: Count.Three,
          showing: Text.ShowingThreeOfThree,
        },
        {
          name: Text.HeldOneFewer,
          screen: [first, second, third],
          refreshed: [first, second],
          pending: Count.Two,
          showing: Text.ShowingTwoOfTwo,
        },
        {
          name: Text.HeldReordered,
          screen: [first, second, third],
          refreshed: [second, first, third],
          pending: Count.Three,
          showing: Text.ShowingThreeOfThree,
        },
      ];
      for (const heldCase of cases) {
        const { drawer, drawerEl, documentRef } = createListsBrain({ proposals: buildProposalsOf(heldCase.screen) });
        drawer.setBrainStatus(buildStatus({ pending: heldCase.pending }));
        drawer.mergeBrainProposalsRefresh(
          buildCastPage(buildProposalsOf(heldCase.refreshed), { total: heldCase.pending }),
        );
        assert.deepEqual(readBlockCardIds(drawerEl, Id.ProposalsHeading), toProposalCardIds(heldCase.screen), heldCase.name);
        assert.equal(
          readById(drawerEl, Id.ProposalsHeading).textContent,
          formatHeading(Text.WaitingTitle, heldCase.pending),
          heldCase.name,
        );
        assert.deepEqual(readBlockShowing(drawerEl, Id.ProposalsHeading), [], heldCase.name);
        assert.deepEqual(readBlockMetas(drawerEl, Id.ProposalsHeading), [Text.ListChanged], heldCase.name);
        assert.equal(readById(drawerEl, Id.ProposalsShow).textContent, Label.Show, heldCase.name);

        await press(drawerEl, Id.ProposalsShow);
        assert.deepEqual(readBlockCardIds(drawerEl, Id.ProposalsHeading), toProposalCardIds(heldCase.refreshed), heldCase.name);
        assert.equal(documentRef.activeElement.id, Id.ProposalsHeading, heldCase.name);
        assert.equal(readById(drawerEl, Id.ProposalsShow), null, heldCase.name);
        assert.deepEqual(readBlockShowing(drawerEl, Id.ProposalsHeading), [heldCase.showing], heldCase.name);
        assert.deepEqual(readBlockMetas(drawerEl, Id.ProposalsHeading), [heldCase.showing], heldCase.name);
      }

      const reviewBrain = createListsBrain({ review: [buildEntry()] });
      reviewBrain.drawer.setBrainStatus(buildStatus({ needsReview: Count.Two }));
      reviewBrain.drawer.mergeBrainReviewRefresh(buildCastPage(
        [buildEntry(), buildEntry({ id: EntryId.Retired, state: State.Retired })],
        { total: Count.Two },
      ));
      assert.deepEqual(readBlockCardIds(reviewBrain.drawerEl, Id.ReviewHeading), [`${Id.ReviewPrefix}${EntryId.Current}`]);
      assert.deepEqual(readBlockMetas(reviewBrain.drawerEl, Id.ReviewHeading), [Text.ListChanged]);
      assert.equal(readById(reviewBrain.drawerEl, Id.ReviewShow).textContent, Label.Show);
      assert.equal(readById(reviewBrain.drawerEl, Id.ProposalsShow), null);
      await press(reviewBrain.drawerEl, Id.ReviewShow);
      assert.deepEqual(
        readBlockCardIds(reviewBrain.drawerEl, Id.ReviewHeading),
        [`${Id.ReviewPrefix}${EntryId.Current}`, `${Id.ReviewPrefix}${EntryId.Retired}`],
      );
      assert.equal(reviewBrain.documentRef.activeElement.id, Id.ReviewHeading);
      assert.equal(readById(reviewBrain.drawerEl, Id.ReviewShow), null);
    });

    it('shows List changed and Show, not the empty line, for a list with no row on screen that gets a row', async () => {
      const { drawer, drawerEl } = createListsBrain({ proposals: [] });
      assert.deepEqual(readBlockLines(drawerEl, Id.ProposalsHeading), [Text.ProposalsEmpty]);
      drawer.setBrainStatus(buildStatus({ pending: Count.One }));
      drawer.mergeBrainProposalsRefresh(buildCastPage(buildAddRows(Count.One), { total: Count.One }));
      assert.deepEqual(readBlockLines(drawerEl, Id.ProposalsHeading), []);
      assert.deepEqual(readBlockCardIds(drawerEl, Id.ProposalsHeading), []);
      assert.deepEqual(readBlockMetas(drawerEl, Id.ProposalsHeading), [Text.ListChanged]);
      assert.equal(readById(drawerEl, Id.ProposalsHeading).textContent, formatHeading(Text.WaitingTitle, Count.One));

      await press(drawerEl, Id.ProposalsShow);
      assert.deepEqual(readBlockCardIds(drawerEl, Id.ProposalsHeading), [`${Id.ProposalPrefix}${ProposalId.First}`]);
      assert.deepEqual(readBlockLines(drawerEl, Id.ProposalsHeading), []);
    });

    it('drops a held change when a later refresh equals the screen, and puts the new text of a row in place', () => {
      const { drawer, drawerEl } = createListsBrain({ proposals: buildAddRows(Count.Two) });
      drawer.setBrainStatus(buildStatus({ pending: Count.Three }));
      drawer.mergeBrainProposalsRefresh(buildCastPage(buildAddRows(Count.Three), { total: Count.Three }));
      assert.notEqual(readById(drawerEl, Id.ProposalsShow), null);

      drawer.setBrainStatus(buildStatus({ pending: Count.Two }));
      drawer.mergeBrainProposalsRefresh(buildCastPage(
        [
          buildProposal({ id: ProposalId.First, text: Text.ChangedProposalText }),
          buildProposal({ id: ProposalId.Second }),
        ],
        { total: Count.Two },
      ));
      assert.equal(readById(drawerEl, Id.ProposalsShow), null);
      assert.deepEqual(readBlockShowing(drawerEl, Id.ProposalsHeading), [Text.ShowingTwoOfTwo]);
      assert.deepEqual(readTexts(proposalCard(drawerEl, ProposalId.First), Selector.RowText), [Text.ChangedProposalText]);
    });

    it('takes a decided row out of the held rows too, and the needs-review row that an accepted change takes with it', async () => {
      const proposals = [
        buildProposal({
          id: ProposalId.First,
          action: Action.Replace,
          entryId: EntryId.Current,
          currentText: Text.CurrentText,
          text: Text.ReplaceText,
        }),
        buildProposal({ id: ProposalId.Second }),
      ];
      const { drawer, drawerEl, calls } = createListsBrain({ proposals, review: [buildEntry()] });
      drawer.setBrainStatus(buildStatus({ pending: Count.Three, needsReview: Count.Two }));
      drawer.mergeBrainProposalsRefresh(
        buildCastPage([...proposals, buildProposal({ id: ProposalId.Third })], { total: Count.Three }),
      );
      drawer.mergeBrainReviewRefresh(
        buildCastPage([buildEntry(), buildEntry({ id: EntryId.Third })], { total: Count.Two }),
      );
      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`);
      assert.deepEqual(calls.accept, [[ProposalId.First, null, true]]);
      await answerHeld(calls, Count.None, {});
      assert.equal(proposalCard(drawerEl, ProposalId.First), null);
      assert.equal(reviewCard(drawerEl, EntryId.Current), null);
      assert.deepEqual(readBlockMetas(drawerEl, Id.ReviewHeading), [Text.ListChanged]);
      assert.deepEqual(readBlockLines(drawerEl, Id.ReviewHeading), []);

      await press(drawerEl, Id.ProposalsShow);
      assert.deepEqual(
        readBlockCardIds(drawerEl, Id.ProposalsHeading),
        toProposalCardIds([ProposalId.Second, ProposalId.Third]),
      );
      await press(drawerEl, Id.ReviewShow);
      assert.deepEqual(readBlockCardIds(drawerEl, Id.ReviewHeading), [`${Id.ReviewPrefix}${EntryId.Third}`]);
    });

    it('tells the app with Accept whether the change takes a row of the needs-review list off the screen', async () => {
      const proposals = [
        buildProposal({
          id: ProposalId.First,
          action: Action.Replace,
          entryId: EntryId.Current,
          currentText: Text.CurrentText,
          text: Text.ReplaceText,
        }),
        buildProposal({
          id: ProposalId.Second,
          action: Action.Retire,
          entryId: EntryId.Retired,
          currentText: Text.RetireText,
          text: null,
        }),
        buildProposal({ id: ProposalId.Third }),
      ];
      const { drawerEl, calls } = createListsBrain({ proposals, review: [buildEntry()] });
      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.First}`);
      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.Second}`);
      await press(drawerEl, `${Id.AcceptPrefix}${ProposalId.Third}`);
      assert.deepEqual(calls.accept, [
        [ProposalId.First, null, true],
        [ProposalId.Second, null, false],
        [ProposalId.Third, null, false],
      ]);
    });

    it('shows Refreshing... inside both list headings after their text while a refresh is read, moves no row, and clears it with the campaign', () => {
      const { drawer, drawerEl } = createListsBrain({ proposals: buildAddRows(Count.Two), review: [buildEntry()] });
      const proposalIdsBefore = readBlockCardIds(drawerEl, Id.ProposalsHeading);
      const reviewIdsBefore = readBlockCardIds(drawerEl, Id.ReviewHeading);
      assert.deepEqual(readRefreshingTexts(drawerEl), []);

      drawer.setBrainListsRefreshing(true);
      assert.deepEqual(readRefreshingTexts(drawerEl), [Text.Refreshing, Text.Refreshing]);
      const proposalsHeading = readById(drawerEl, Id.ProposalsHeading);
      assert.equal(proposalsHeading.textContent, `${formatHeading(Text.WaitingTitle, Count.Two)}${Text.Refreshing}`);
      assert.equal(proposalsHeading.querySelectorAll(Selector.Refreshing).length, Count.One);
      assert.equal(
        readById(drawerEl, Id.ReviewHeading).textContent,
        `${formatHeading(Text.ReviewTitle, Count.One)}${Text.Refreshing}`,
      );
      assert.deepEqual(readBlockCardIds(drawerEl, Id.ProposalsHeading), proposalIdsBefore);
      assert.deepEqual(readBlockCardIds(drawerEl, Id.ReviewHeading), reviewIdsBefore);

      drawer.setBrainListsRefreshing(false);
      assert.deepEqual(readRefreshingTexts(drawerEl), []);
      assert.equal(readById(drawerEl, Id.ProposalsHeading).textContent, formatHeading(Text.WaitingTitle, Count.Two));

      drawer.setBrainListsRefreshing(true);
      drawer.setCampaign(buildPolishCampaign({ id: BRAIN_SUITE.CampaignId.Second }));
      assert.deepEqual(readRefreshingTexts(drawerEl), []);
    });

    it('counts the rows on screen for the app: characters, and per list its rows and whether it has no next cursor', () => {
      const unloaded = createBrainHarness();
      assert.deepEqual(unloaded.drawer.getBrainShownRows(), {
        characters: Count.None,
        proposals: { rows: Count.None, complete: true },
        review: { rows: Count.None, complete: true },
      });

      const { drawer } = createListsBrain({
        proposals: buildAddRows(Count.Two),
        review: [buildEntry()],
        pending: Count.Three,
        proposalsCursor: Cursor.Proposals,
      });
      assert.deepEqual(drawer.getBrainShownRows(), {
        characters: Count.One,
        proposals: { rows: Count.Two, complete: false },
        review: { rows: Count.One, complete: true },
      });
    });

    it('adds a Load more page and drops the held change with it, and a merged refresh releases a busy Load more', async () => {
      const { drawer, drawerEl, calls } = createListsBrain({
        proposals: buildAddRows(Count.Two),
        pending: Count.Three,
        proposalsCursor: Cursor.Proposals,
      });
      drawer.mergeBrainProposalsRefresh(buildCastPage(
        buildProposalsOf([ProposalId.Second, ProposalId.First]),
        { total: Count.Three, nextCursor: Cursor.Proposals },
      ));
      assert.notEqual(readById(drawerEl, Id.ProposalsShow), null);
      assert.notEqual(readById(drawerEl, Id.ProposalsMore), null);
      await press(drawerEl, Id.ProposalsMore);
      assert.deepEqual(calls.moreProposals, [[Cursor.Proposals]]);
      assert.equal(readById(drawerEl, Id.ProposalsMore).disabled, true);

      drawer.setBrainProposalsPage(
        buildCastPage(buildProposalsOf([ProposalId.Third]), { total: Count.Three }),
        { append: true },
      );
      assert.equal(readById(drawerEl, Id.ProposalsShow), null);
      assert.deepEqual(
        readBlockCardIds(drawerEl, Id.ProposalsHeading),
        toProposalCardIds([ProposalId.First, ProposalId.Second, ProposalId.Third]),
      );
      assert.deepEqual(readBlockShowing(drawerEl, Id.ProposalsHeading), [Text.ShowingThreeOfThree]);

      const busy = createListsBrain({
        proposals: buildAddRows(Count.One),
        pending: Count.Two,
        proposalsCursor: Cursor.Proposals,
      });
      await press(busy.drawerEl, Id.ProposalsMore);
      assert.equal(readById(busy.drawerEl, Id.ProposalsMore).disabled, true);
      busy.drawer.mergeBrainProposalsRefresh(buildCastPage(
        buildAddRows(Count.One),
        { total: Count.Two, nextCursor: Cursor.Proposals },
      ));
      assert.equal(readById(busy.drawerEl, Id.ProposalsMore).disabled, false);
      assert.equal(readById(busy.drawerEl, Id.ProposalsMore).textContent, BRAIN_SUITE.Text.LoadMore);
    });

    it('shows the first page of a load and no held change after a change was held, and takes a refresh page as the first page of a list not loaded yet', () => {
      const { drawer, drawerEl } = createListsBrain({ proposals: buildAddRows(Count.Two) });
      drawer.setBrainStatus(buildStatus({ pending: Count.Three }));
      drawer.mergeBrainProposalsRefresh(buildCastPage(buildAddRows(Count.Three), { total: Count.Three }));
      assert.notEqual(readById(drawerEl, Id.ProposalsShow), null);
      drawer.setBrainProposalsPage(buildCastPage(buildAddRows(Count.Three), { total: Count.Three }), { append: false });
      assert.equal(readById(drawerEl, Id.ProposalsShow), null);
      assert.deepEqual(
        readBlockCardIds(drawerEl, Id.ProposalsHeading),
        toProposalCardIds([ProposalId.First, ProposalId.Second, ProposalId.Third]),
      );
      assert.deepEqual(readBlockShowing(drawerEl, Id.ProposalsHeading), [Text.ShowingThreeOfThree]);

      const unloaded = createBrainHarness();
      unloaded.drawer.setBrainStatus(buildStatus({ pending: Count.Two }));
      unloaded.drawer.mergeBrainProposalsRefresh(buildCastPage(buildAddRows(Count.Two), { total: Count.Two }));
      assert.deepEqual(
        readBlockCardIds(unloaded.drawerEl, Id.ProposalsHeading),
        toProposalCardIds([ProposalId.First, ProposalId.Second]),
      );
      assert.equal(readById(unloaded.drawerEl, Id.ProposalsShow), null);
      assert.deepEqual(readBlockLines(unloaded.drawerEl, Id.ReviewHeading), [Text.Loading]);
    });

    it('gives the kind label a lorebook row shows, and the field label a card shows', () => {
      for (const kindCase of BRAIN_SUITE.Lists.KindCases) {
        assert.equal(LorebookSection.kindLabel(kindCase.kind, kindCase.aboutName), kindCase.expected, kindCase.kind);
      }
      for (const fieldCase of BRAIN_SUITE.Lists.FieldCases) {
        assert.equal(CharacterModal.fieldLabel(fieldCase.name), fieldCase.expected, fieldCase.name);
      }
    });
  });

  describe('in the app, with a fake network', () => {
    const ListRoute = Object.freeze({
      Proposals: /^\/api\/campaigns\/(camp-[12])\/brain\/proposals$/,
      Review: /^\/api\/campaigns\/(camp-[12])\/brain\/review$/,
      Accept: /^\/api\/campaigns\/(camp-[12])\/brain\/proposals\/([^/]+)\/accept$/,
      Drop: /^\/api\/campaigns\/(camp-[12])\/brain\/proposals\/([^/]+)\/drop$/,
      AcceptAll: /^\/api\/campaigns\/(camp-[12])\/brain\/proposals\/accept-all$/,
      Entry: /^\/api\/campaigns\/(camp-[12])\/characters\/([^/]+)\/entries\/([^/]+)\/(retire|restore|keep)$/,
    });
    const ActionCases = Object.freeze([
      Object.freeze({
        name: 'accept',
        pathEnd: '/prop-1/accept',
        buttonPrefix: BRAIN_SUITE.Lists.Id.AcceptPrefix,
        rowId: BRAIN_SUITE.Lists.ProposalId.First,
        route: ListRoute.Accept,
        body: Object.freeze({}),
        pending: 1,
        needsReview: 2,
      }),
      Object.freeze({
        name: 'drop',
        pathEnd: '/prop-1/drop',
        buttonPrefix: BRAIN_SUITE.Lists.Id.DropPrefix,
        rowId: BRAIN_SUITE.Lists.ProposalId.First,
        route: ListRoute.Drop,
        body: Object.freeze({}),
        pending: 1,
        needsReview: 2,
      }),
      Object.freeze({
        name: 'keep',
        pathEnd: '/entry-1/keep',
        buttonPrefix: BRAIN_SUITE.Lists.Id.KeepPrefix,
        rowId: BRAIN_SUITE.Lists.EntryId.Current,
        route: ListRoute.Entry,
        body: null,
        pending: 2,
        needsReview: 1,
      }),
      Object.freeze({
        name: 'remove',
        pathEnd: '/entry-1/retire',
        buttonPrefix: BRAIN_SUITE.Lists.Id.RemovePrefix,
        rowId: BRAIN_SUITE.Lists.EntryId.Current,
        route: ListRoute.Entry,
        body: null,
        pending: 2,
        needsReview: 1,
      }),
      Object.freeze({
        name: 'restore',
        pathEnd: '/entry-2/restore',
        buttonPrefix: BRAIN_SUITE.Lists.Id.RestorePrefix,
        rowId: BRAIN_SUITE.Lists.EntryId.Retired,
        route: ListRoute.Entry,
        body: null,
        pending: 2,
        needsReview: 1,
      }),
    ]);
    const APP_SUITE = Object.freeze({
      Route: Object.freeze({
        ...ListRoute,
        Any: /\/brain(\/|$)/,
        Status: /^\/api\/campaigns\/(camp-[12])\/brain$/,
        Characters: /^\/api\/campaigns\/(camp-[12])\/brain\/characters$/,
        Summaries: /^\/api\/campaigns\/(camp-[12])\/brain\/characters\/([^/]+)\/summaries$/,
        Rounds: /^\/api\/campaigns\/(camp-[12])\/brain\/rounds$/,
        Turns: /^\/api\/campaigns\/camp-[12]\/turns$/,
        Regenerate: /^\/api\/campaigns\/camp-[12]\/turns\/regenerate$/,
        TurnEdit: /^\/api\/campaigns\/camp-1\/turns\/turn-[ua]$/,
        TurnLast: /^\/api\/campaigns\/camp-1\/turns\/last$/,
      }),
      Selector: Object.freeze({
        Chat: '#chat-view',
        ComposerText: '#composer-text-input',
        ComposerBar: '#composer-bar',
        ModalRoot: '#modal-root',
        CampaignSelect: '#campaign-select',
        EditorForm: '.inline-editor',
        Textarea: 'textarea',
      }),
      Label: Object.freeze({
        Send: 'Send',
        Edit: 'Edit',
        Regenerate: 'Regenerate',
        Delete: 'Delete',
        ConfirmDelete: 'Delete Turn',
      }),
      Change: Object.freeze({ Play: 'play', Edit: 'edit', Delete: 'delete', Regenerate: 'regenerate' }),
      Typed: Object.freeze({ Message: 'Hello Lize.', Edited: 'An edited line.' }),
      UserTurn: Object.freeze({
        id: 'turn-u',
        seq: 1,
        role: 'user',
        mode: 'normal',
        sceneNumber: 1,
        rawText: 'Step onto the pier.',
        beats: Object.freeze([
          Object.freeze({
            id: 'beat-u',
            speakerType: 'player',
            characterId: null,
            speakerName: 'Frost',
            text: 'Step onto the pier.',
          }),
        ]),
      }),
      Turn: Object.freeze({
        id: 'turn-a',
        seq: 2,
        role: 'assistant',
        mode: 'normal',
        sceneNumber: 1,
        rawText: 'Rain on the pier.',
        beats: Object.freeze([
          Object.freeze({
            id: 'beat-a',
            speakerType: 'narrator',
            characterId: null,
            speakerName: 'Narrator',
            text: 'Rain on the pier.',
          }),
        ]),
      }),
      DeletedPair: Object.freeze({
        deletedUserTurnId: 'turn-u',
        deletedAssistantTurnId: 'turn-a',
        deletedSeqs: Object.freeze([0, 1]),
        restoredSceneState: null,
      }),
      FocusCases: Object.freeze([
        Object.freeze({ tab: BRAIN_SUITE.Tab.Other, inputId: BRAIN_SUITE.Id.SceneLocation, value: 'Harbor Pier' }),
        Object.freeze({ tab: BRAIN_SUITE.Tab.Settings, inputId: BRAIN_SUITE.Id.SettingsTurns, value: '75' }),
        Object.freeze({ tab: BRAIN_SUITE.Tab.Memory, inputId: null, value: 'tide' }),
      ]),
      Group: Object.freeze({ Campaign: 1, Character: 2, Row: 2, Entry: 3 }),
      Notice: Object.freeze({
        ReviewCases: Object.freeze([
          Object.freeze({ name: 'a closed drawer', isOpen: false, tab: BRAIN_SUITE.Tab.Other }),
          Object.freeze({ name: 'the drawer open on another tab', isOpen: true, tab: BRAIN_SUITE.Tab.Memory }),
        ]),
        Path: Object.freeze({
          Campaigns: '/api/campaigns',
          FirstCharacter: '/api/campaigns/camp-1/characters/char-1',
          Settings: '/api/settings',
        }),
        SoloEncounters: /^\/api\/campaigns\/camp-2\/encounter-npcs$/,
        SoloType: 'solo',
        SoloTitle: 'Second',
        Selector: Object.freeze({
          Form: 'form',
          EditCampaign: '#edit-campaign-btn',
          CharacterName: '#char-name-input',
          CharacterModel: '#char-model-input',
        }),
        Label: Object.freeze({ AddCharacter: 'Add Character', DeleteCharacter: 'Delete Character' }),
        Typed: Object.freeze({ CharacterName: 'Maya', CharacterModel: 'vendor/model-009' }),
        SettingsFailure: Object.freeze({
          status: 500,
          body: Object.freeze({ error: 'Settings are down.' }),
        }),
      }),
      Limit: '25',
      Lists: Object.freeze({
        ActionAnswer: Object.freeze({ id: 'answer-1' }),
        AcceptAllAnswer: Object.freeze({ accepted: 2, skipped: 0 }),
        EmptyAcceptAllAnswer: Object.freeze({ accepted: 0, skipped: 0 }),
        Refusal: Object.freeze({
          status: 409,
          body: Object.freeze({ error: BRAIN_SUITE.Lists.Text.Message }),
        }),
        AcceptAllRefusal: Object.freeze({
          status: 409,
          body: Object.freeze({ error: BRAIN_SUITE.Lists.Text.AcceptAllError }),
        }),
        ReportText: '2 accepted, 0 could not be applied.',
        StatusFailure: Object.freeze({
          status: 500,
          body: Object.freeze({ error: BRAIN_SUITE.Text.Down }),
        }),
      }),
      StreamHead: Object.freeze({ ok: true, status: 200 }),
      CharacterIdsKey: 'characterIds',
      CampaignPathPrefix: '/api/campaigns/',
      /**
       * @param {string} event
       * @param {object} data
       * @returns {string}
       */
      frame: (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
      Data: Object.freeze({
        Started: Object.freeze({
          roundId: 'round-1',
          characters: Object.freeze([
            Object.freeze({ characterId: 'char-lize', name: 'Lize', newTurns: 8 }),
            Object.freeze({ characterId: 'char-frost', name: 'Frost', newTurns: 3 }),
          ]),
        }),
        StartedLize: Object.freeze({
          roundId: 'round-1',
          characters: Object.freeze([Object.freeze({ characterId: 'char-lize', name: 'Lize', newTurns: 8 })]),
        }),
        LizeStarted: Object.freeze({ characterId: 'char-lize' }),
        LizeSummary: Object.freeze({ characterId: 'char-lize', written: 2 }),
        LizeDone: Object.freeze({
          characterId: 'char-lize',
          proposals: 4,
          readTurns: 50,
          summarisedTurns: 0,
          skippedTurns: 0,
          droppedTags: 0,
          truncated: false,
        }),
        FrostFailed: Object.freeze({ characterId: 'char-frost', message: 'Boom' }),
        LizeFailed: Object.freeze({ characterId: 'char-lize', message: 'Boom' }),
        Done: Object.freeze({ roundId: 'round-1', state: 'done', pending: 0, needsReview: 0 }),
        StartedVera: Object.freeze({
          roundId: 'round-2',
          characters: Object.freeze([Object.freeze({ characterId: 'char-vera', name: 'Vera', newTurns: 2 })]),
        }),
        VeraStarted: Object.freeze({ characterId: 'char-vera' }),
        TurnDone: Object.freeze({}),
        UpstreamError: Object.freeze({ statusCode: 502, message: 'Upstream model failure' }),
      }),
      Step: Object.freeze({
        Waiting: 'waiting',
        Thinking: 'thinking...',
        Summarising: 'summarising, 2 written',
        LizeDone: 'done, 4 proposals, 50 turns in full',
        FrostFailed: 'failed: Boom',
      }),
      FailureCases: Object.freeze([
        Object.freeze({
          name: 'a 409 refusal before the stream',
          refusal: Object.freeze({ status: 409, body: Object.freeze({ error: 'Nothing new for Lize since her last round.' }) }),
          failure: null,
          errorEvent: null,
          message: 'Nothing new for Lize since her last round.',
        }),
        Object.freeze({
          name: 'a network failure',
          refusal: null,
          failure: Object.freeze(new Error('Network down.')),
          errorEvent: null,
          message: 'Network down.',
        }),
        Object.freeze({
          name: 'an error event in the stream',
          refusal: null,
          failure: null,
          errorEvent: Object.freeze({ statusCode: 502, message: 'Upstream model failure' }),
          message: 'Upstream model failure',
        }),
      ]),
    });

    /**
     * @returns {{status: Record<string, object>, pages: Record<string, Record<string, object>>, summaries: Record<string, Record<string, Record<string, object>>>, proposals: Record<string, Record<string, object>>, review: Record<string, Record<string, object>>, acceptAllAnswer: object, actionRefusal: object | null, refusal: object | null, failure: Error | null, streams: Array<object>, hold: (matches: (record: object) => boolean) => {promise: Promise<any>, resolve: Function}, route: (record: object) => Promise<object | null>}}
     * @throws {Error}
     */
    function createBrainServer() {
      const holds = [];
      const { First, Second } = BRAIN_SUITE.CampaignId;
      const { Lize, Frost, Vera } = BRAIN_SUITE.Person;
      const firstKey = BRAIN_SUITE.Cursor.FirstKey;
      const server = {
        status: {
          [First]: buildStatus({ covered: BRAIN_SUITE.Count.Two }),
          [Second]: buildStatus({ covered: BRAIN_SUITE.Count.One }),
        },
        pages: {
          [First]: { [firstKey]: buildCastPage([buildRow({ summaryCount: BRAIN_SUITE.Count.Three }), buildRow({ ...Frost })]) },
          [Second]: { [firstKey]: buildCastPage([buildRow({ ...Vera })]) },
        },
        summaries: {
          [First]: {
            [Lize.characterId]: {
              [firstKey]: buildCastPage([buildSummary()], { total: BRAIN_SUITE.Count.Three }),
            },
          },
        },
        proposals: {
          [First]: { [firstKey]: buildCastPage([]) },
          [Second]: { [firstKey]: buildCastPage([]) },
        },
        review: {
          [First]: { [firstKey]: buildCastPage([]) },
          [Second]: { [firstKey]: buildCastPage([]) },
        },
        acceptAllAnswer: APP_SUITE.Lists.EmptyAcceptAllAnswer,
        actionRefusal: null,
        statusFailure: null,
        refusal: null,
        failure: null,
        streams: [],
        /**
         * @param {(record: object) => boolean} matches
         * @returns {{promise: Promise<any>, resolve: Function}}
         */
        hold: (matches) => {
          const gate = createDeferred();
          holds.push({ matches, gate, used: false });
          return gate;
        },
        /**
         * @param {object} record
         * @returns {Promise<object | null>}
         * @throws {Error}
         */
        route: async (record) => {
          const isRound = APP_SUITE.Route.Rounds.test(record.path);
          const isTurnStream = record.method === BRAIN_SUITE.Http.Post
            && (APP_SUITE.Route.Turns.test(record.path) || APP_SUITE.Route.Regenerate.test(record.path));
          if (isRound || isTurnStream) {
            if (isRound && server.failure !== null) {
              throw server.failure;
            }
            if (isRound && server.refusal !== null) {
              return server.refusal;
            }
            const encoder = new TextEncoder();
            const queued = [];
            const waiting = [];
            /**
             * @param {{done: boolean, value: Uint8Array | undefined}} result
             * @returns {void}
             */
            const deliver = (result) => {
              const waiter = waiting.shift();
              if (waiter === undefined) {
                queued.push(result);
              } else {
                waiter(result);
              }
            };
            const stream = {
              cancelled: false,
              released: false,
              /**
               * @param {string} event
               * @param {object} data
               * @returns {void}
               */
              emit: (event, data) => {
                deliver({ done: false, value: encoder.encode(APP_SUITE.frame(event, data)) });
              },
              /**
               * @returns {void}
               */
              end: () => {
                deliver({ done: true, value: undefined });
              },
              response: null,
            };
            const reader = {
              /**
               * @returns {Promise<{done: boolean, value: Uint8Array | undefined}>}
               */
              read: () => new Promise((resolve) => {
                const next = queued.shift();
                if (next === undefined) {
                  waiting.push(resolve);
                } else {
                  resolve(next);
                }
              }),
              /**
               * @returns {Promise<void>}
               */
              cancel: async () => {
                stream.cancelled = true;
              },
              /**
               * @returns {void}
               */
              releaseLock: () => {
                stream.released = true;
              },
            };
            stream.response = { ...APP_SUITE.StreamHead, body: { getReader: () => reader } };
            server.streams.push(stream);
            return stream.response;
          }
          const statusMatch = APP_SUITE.Route.Status.exec(record.path);
          const charactersMatch = APP_SUITE.Route.Characters.exec(record.path);
          const summariesMatch = APP_SUITE.Route.Summaries.exec(record.path);
          const proposalsMatch = APP_SUITE.Route.Proposals.exec(record.path);
          const reviewMatch = APP_SUITE.Route.Review.exec(record.path);
          const isAcceptAll = APP_SUITE.Route.AcceptAll.test(record.path);
          const isRowAction = APP_SUITE.Route.Accept.test(record.path)
            || APP_SUITE.Route.Drop.test(record.path)
            || APP_SUITE.Route.Entry.test(record.path);
          const pageKey = record.search.get(BRAIN_SUITE.Query.After) ?? firstKey;
          let answer = null;
          let settleRowAction = null;
          if (record.method === BRAIN_SUITE.Http.Patch && APP_SUITE.Route.TurnEdit.test(record.path)) {
            answer = jsonAnswer(APP_SUITE.Turn);
          } else if (record.method === BRAIN_SUITE.Http.Delete && APP_SUITE.Route.TurnLast.test(record.path)) {
            answer = jsonAnswer(APP_SUITE.DeletedPair);
          } else if (statusMatch !== null) {
            answer = server.statusFailure === null
              ? jsonAnswer(server.status[statusMatch[APP_SUITE.Group.Campaign]])
              : server.statusFailure;
          } else if (charactersMatch !== null) {
            answer = jsonAnswer(server.pages[charactersMatch[APP_SUITE.Group.Campaign]][pageKey]);
          } else if (summariesMatch !== null) {
            const byCharacter = server.summaries[summariesMatch[APP_SUITE.Group.Campaign]];
            answer = jsonAnswer(byCharacter[summariesMatch[APP_SUITE.Group.Character]][pageKey]);
          } else if (proposalsMatch !== null) {
            answer = jsonAnswer(server.proposals[proposalsMatch[APP_SUITE.Group.Campaign]][pageKey]);
          } else if (reviewMatch !== null) {
            answer = jsonAnswer(server.review[reviewMatch[APP_SUITE.Group.Campaign]][pageKey]);
          } else if (record.method === BRAIN_SUITE.Http.Post && (isAcceptAll || isRowAction)) {
            if (server.actionRefusal !== null) {
              answer = server.actionRefusal;
            } else {
              answer = jsonAnswer(isAcceptAll ? server.acceptAllAnswer : APP_SUITE.Lists.ActionAnswer);
              if (isRowAction) {
                settleRowAction = () => server.settleRowAction(record.path);
              }
            }
          } else {
            return null;
          }
          for (const hold of holds) {
            if (!hold.used && hold.matches(record)) {
              hold.used = true;
              await hold.gate.promise;
            }
          }
          if (settleRowAction !== null) {
            settleRowAction();
          }
          return answer;
        },
        /**
         * @param {string} path
         * @returns {void}
         */
        settleRowAction: (path) => {
          const acceptMatch = APP_SUITE.Route.Accept.exec(path);
          const dropMatch = APP_SUITE.Route.Drop.exec(path);
          const entryMatch = APP_SUITE.Route.Entry.exec(path);
          if (entryMatch !== null) {
            const entryCampaignId = entryMatch[APP_SUITE.Group.Campaign];
            server.removeServerRow(server.review, entryCampaignId, entryMatch[APP_SUITE.Group.Entry]);
            server.lowerServerCount(entryCampaignId, BRAIN_SUITE.Lists.Count.NeedsReview);
            return;
          }
          const proposalMatch = acceptMatch ?? dropMatch;
          const campaignId = proposalMatch[APP_SUITE.Group.Campaign];
          const proposalId = proposalMatch[APP_SUITE.Group.Row];
          const proposal = Object.values(server.proposals[campaignId])
            .flatMap((page) => page.items)
            .find((item) => item.id === proposalId);
          server.removeServerRow(server.proposals, campaignId, proposalId);
          server.lowerServerCount(campaignId, BRAIN_SUITE.Lists.Count.Pending);
          const takesEntry = acceptMatch !== null
            && (proposal.action === BRAIN_SUITE.Lists.Action.Replace || proposal.action === BRAIN_SUITE.Lists.Action.Retire);
          if (takesEntry) {
            server.removeServerRow(server.review, campaignId, proposal.entryId);
            server.lowerServerCount(campaignId, BRAIN_SUITE.Lists.Count.NeedsReview);
          }
        },
        /**
         * @param {Record<string, Record<string, {items: Array<object>, total: number}>>} lists
         * @param {string} campaignId
         * @param {string} rowId
         * @returns {void}
         */
        removeServerRow: (lists, campaignId, rowId) => {
          for (const [pageKey, page] of Object.entries(lists[campaignId])) {
            const kept = page.items.filter((item) => item.id !== rowId);
            if (kept.length !== page.items.length) {
              lists[campaignId][pageKey] = { ...page, items: kept, total: page.total - BRAIN_SUITE.Count.One };
            }
          }
        },
        /**
         * @param {string} campaignId
         * @param {string} countField
         * @returns {void}
         */
        lowerServerCount: (campaignId, countField) => {
          const status = server.status[campaignId];
          server.status[campaignId] = { ...status, [countField]: status[countField] - BRAIN_SUITE.Count.One };
        },
      };
      return server;
    }

    /**
     * @param {{server: object, secondCampaign?: boolean, withTurn?: boolean}} options
     * @returns {Promise<ReturnType<typeof createBrowserHarness>>}
     * @throws {Error}
     */
    async function openBrainApp({ server, secondCampaign = false, withTurn = false }) {
      const harness = createBrowserHarness({
        secondCampaign,
        routeOverride: server.route,
        turnsByCampaign: withTurn
          ? { [BRAIN_SUITE.CampaignId.First]: [APP_SUITE.UserTurn, APP_SUITE.Turn], [BRAIN_SUITE.CampaignId.Second]: [] }
          : null,
      });
      await harness.app.init();
      return harness;
    }

    /**
     * @param {{shell: object}} harness
     * @returns {object}
     */
    function drawerOf(harness) {
      return harness.shell.querySelector(BRAIN_SUITE.Selector.Drawer);
    }

    /**
     * @param {{requests: Array<object>}} harness
     * @param {RegExp} route
     * @param {string} method
     * @returns {Array<object>}
     */
    function listRequests(harness, route, method = BRAIN_SUITE.Http.Get) {
      return harness.requests.filter((record) => record.method === method && route.test(record.path));
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {Array<string>} expectedNames
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function showBrainTab(harness, expectedNames) {
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Id);
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === expectedNames.join());
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {Array<[string, string]>} expectedPairs
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function expectLines(harness, expectedPairs) {
      const expectedLines = expectedPairs.map((pair) => pair.join(BRAIN_SUITE.Text.LineJoin));
      await waitUntil(() => readLines(drawerOf(harness)).join() === expectedLines.join());
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {{streams: Array<object>}} server
     * @param {string} buttonId
     * @returns {Promise<object>}
     * @throws {Error}
     */
    async function startRound(harness, server, buttonId) {
      const before = server.streams.length;
      await readById(drawerOf(harness), buttonId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => server.streams.length === before + BRAIN_SUITE.Count.One);
      return server.streams[before];
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {object} stream
     * @param {string} reloadedText
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function finishRound(harness, stream, reloadedText) {
      stream.emit(BRAIN_SUITE.SseEvent.Done, APP_SUITE.Data.Done);
      stream.end();
      await waitUntil(() => readLastRoundTexts(drawerOf(harness)).includes(reloadedText));
    }

    /**
     * @returns {{status: object, text: string}}
     */
    function buildReloaded() {
      return {
        status: buildStatus({ covered: BRAIN_SUITE.Count.Two, lastRound: buildLastRound() }),
        text: BRAIN_SUITE.Text.NoRoundLine,
      };
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {{streams: Array<object>}} server
     * @param {string} change
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function changeTurn(harness, server, change) {
      const chat = harness.shell.querySelector(APP_SUITE.Selector.Chat);
      const streamsBefore = server.streams.length;
      const isStreamed = change === APP_SUITE.Change.Play || change === APP_SUITE.Change.Regenerate;
      if (change === APP_SUITE.Change.Play) {
        const composerText = harness.shell.querySelector(APP_SUITE.Selector.ComposerText);
        composerText.value = APP_SUITE.Typed.Message;
        await composerText.dispatchEvent(BRAIN_SUITE.Event.Input);
        const composerBar = harness.shell.querySelector(APP_SUITE.Selector.ComposerBar);
        await findButton(composerBar, APP_SUITE.Label.Send).dispatchEvent(BRAIN_SUITE.Event.Click);
      } else if (change === APP_SUITE.Change.Regenerate) {
        await findButton(chat, APP_SUITE.Label.Regenerate).dispatchEvent(BRAIN_SUITE.Event.Click);
      } else if (change === APP_SUITE.Change.Edit) {
        await findButton(chat, APP_SUITE.Label.Edit).dispatchEvent(BRAIN_SUITE.Event.Click);
        const editorForm = chat.querySelector(APP_SUITE.Selector.EditorForm);
        const editArea = editorForm.querySelector(APP_SUITE.Selector.Textarea);
        editArea.value = APP_SUITE.Typed.Edited;
        await editArea.dispatchEvent(BRAIN_SUITE.Event.Input);
        await editorForm.dispatchEvent(BRAIN_SUITE.Event.Submit);
      } else {
        await findButton(chat, APP_SUITE.Label.Delete).dispatchEvent(BRAIN_SUITE.Event.Click);
        const modalRoot = harness.shell.querySelector(APP_SUITE.Selector.ModalRoot);
        await findButton(modalRoot, APP_SUITE.Label.ConfirmDelete).dispatchEvent(BRAIN_SUITE.Event.Click);
      }
      if (isStreamed) {
        await waitUntil(() => server.streams.length === streamsBefore + BRAIN_SUITE.Count.One);
        const stream = server.streams[streamsBefore];
        stream.emit(BRAIN_SUITE.SseEvent.Done, APP_SUITE.Data.TurnDone);
        stream.end();
        await waitUntil(() => stream.released);
      } else {
        const method = change === APP_SUITE.Change.Edit ? BRAIN_SUITE.Http.Patch : BRAIN_SUITE.Http.Delete;
        await waitUntil(() => harness.requests.some((record) => record.method === method));
      }
    }

    /**
     * @param {{drawerOpen: boolean, otherTab: boolean}} options
     * @returns {Promise<{server: object, harness: object}>}
     * @throws {Error}
     */
    async function openForTurnChange({ drawerOpen, otherTab }) {
      const server = createBrainServer();
      const harness = await openBrainApp({ server, withTurn: true });
      await showBrainTab(harness, [BRAIN_SUITE.Person.Lize.name, BRAIN_SUITE.Person.Frost.name]);
      if (drawerOpen) {
        await harness.shell.querySelector(BRAIN_SUITE.Selector.DrawerToggle).dispatchEvent(BRAIN_SUITE.Event.Click);
      }
      if (otherTab) {
        await openDrawerTab(harness, BRAIN_SUITE.Tab.Other);
      }
      server.status[BRAIN_SUITE.CampaignId.First] = buildStatus({ covered: BRAIN_SUITE.Count.One });
      return { server, harness };
    }

    it('sends one status request and nothing else at the load, until the Brain tab opens, then one more status and one characters request with limit 25', async () => {
      const server = createBrainServer();
      const harness = await openBrainApp({ server });
      assert.equal(harness.requests.filter((record) => APP_SUITE.Route.Any.test(record.path)).length, BRAIN_SUITE.Count.One);
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, BRAIN_SUITE.Count.One);
      assert.equal(listRequests(harness, APP_SUITE.Route.Characters).length, BRAIN_SUITE.Count.None);
      assert.equal(listRequests(harness, APP_SUITE.Route.Proposals).length, BRAIN_SUITE.Count.None);
      assert.equal(listRequests(harness, APP_SUITE.Route.Review).length, BRAIN_SUITE.Count.None);

      await showBrainTab(harness, [BRAIN_SUITE.Person.Lize.name, BRAIN_SUITE.Person.Frost.name]);
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, BRAIN_SUITE.Count.Two);
      assert.equal(listRequests(harness, APP_SUITE.Route.Proposals).length, BRAIN_SUITE.Count.One);
      assert.equal(listRequests(harness, APP_SUITE.Route.Review).length, BRAIN_SUITE.Count.One);
      const charactersRequests = listRequests(harness, APP_SUITE.Route.Characters);
      assert.equal(charactersRequests.length, BRAIN_SUITE.Count.One);
      assert.equal(charactersRequests[BRAIN_SUITE.Index.First].search.get(BRAIN_SUITE.Query.Limit), APP_SUITE.Limit);
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll).textContent, BRAIN_SUITE.Text.RunAllTwo);
      assert.deepEqual(harness.unexpected, []);
    });

    it('sends the character id for Run and an empty body for Run all, and one request for a double press', async () => {
      const server = createBrainServer();
      const harness = await openBrainApp({ server });
      await showBrainTab(harness, [BRAIN_SUITE.Person.Lize.name, BRAIN_SUITE.Person.Frost.name]);
      const reloaded = buildReloaded();

      const runLize = readById(drawerOf(harness), `${BRAIN_SUITE.Id.RunPrefix}${BRAIN_SUITE.Person.Lize.characterId}`);
      await runLize.dispatchEvent(BRAIN_SUITE.Event.Click);
      await runLize.dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => server.streams.length === BRAIN_SUITE.Count.One);
      assert.equal(listRequests(harness, APP_SUITE.Route.Rounds, BRAIN_SUITE.Http.Post).length, BRAIN_SUITE.Count.One);
      assert.deepEqual(
        listRequests(harness, APP_SUITE.Route.Rounds, BRAIN_SUITE.Http.Post)[BRAIN_SUITE.Index.First].body,
        { characterIds: [BRAIN_SUITE.Person.Lize.characterId] },
      );
      server.status[BRAIN_SUITE.CampaignId.First] = reloaded.status;
      await finishRound(harness, server.streams[BRAIN_SUITE.Index.First], reloaded.text);

      const runAll = readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll);
      await runAll.dispatchEvent(BRAIN_SUITE.Event.Click);
      await runAll.dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => server.streams.length === BRAIN_SUITE.Count.Two);
      const posts = listRequests(harness, APP_SUITE.Route.Rounds, BRAIN_SUITE.Http.Post);
      assert.equal(posts.length, BRAIN_SUITE.Count.Two);
      assert.deepEqual(posts[BRAIN_SUITE.Index.Second].body, {});
      assert.equal(Object.hasOwn(posts[BRAIN_SUITE.Index.Second].body, APP_SUITE.CharacterIdsKey), false);
      assert.deepEqual(harness.unexpected, []);
    });

    it('moves each line with the stream events, reads the brain again after a finished character and when the round ends, with the Runs back', async () => {
      const server = createBrainServer();
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop).disabled, false);
      assert.deepEqual(readLines(drawerOf(harness)), []);

      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Waiting], [Frost.name, APP_SUITE.Step.Waiting]]);
      stream.emit(BRAIN_SUITE.SseEvent.CharacterStarted, APP_SUITE.Data.LizeStarted);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Thinking], [Frost.name, APP_SUITE.Step.Waiting]]);
      stream.emit(BRAIN_SUITE.SseEvent.SummaryDone, APP_SUITE.Data.LizeSummary);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Summarising], [Frost.name, APP_SUITE.Step.Waiting]]);
      stream.emit(BRAIN_SUITE.SseEvent.CharacterDone, APP_SUITE.Data.LizeDone);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.LizeDone], [Frost.name, APP_SUITE.Step.Waiting]]);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Status).length === BRAIN_SUITE.Count.Three);
      stream.emit(BRAIN_SUITE.SseEvent.CharacterFailed, APP_SUITE.Data.FrostFailed);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.LizeDone], [Frost.name, APP_SUITE.Step.FrostFailed]]);

      const reloaded = buildReloaded();
      server.status[BRAIN_SUITE.CampaignId.First] = reloaded.status;
      await finishRound(harness, stream, reloaded.text);
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop), null);
      assert.notEqual(readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll), null);
      assert.notEqual(readById(drawerOf(harness), `${BRAIN_SUITE.Id.RunPrefix}${Lize.characterId}`), null);
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, BRAIN_SUITE.Count.Four);
      assert.equal(listRequests(harness, APP_SUITE.Route.Characters).length, BRAIN_SUITE.Count.Three);
      assert.deepEqual(harness.unexpected, []);
    });

    it('aborts the request on Stop, shows Stopping until the stream has ended, then brings the Runs back, reloads, and shows no error', async () => {
      const server = createBrainServer();
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Waiting], [Frost.name, APP_SUITE.Step.Waiting]]);
      const post = listRequests(harness, APP_SUITE.Route.Rounds, BRAIN_SUITE.Http.Post)[BRAIN_SUITE.Index.First];
      assert.equal(post.signal.aborted, false);

      const stop = readById(drawerOf(harness), BRAIN_SUITE.Id.Stop);
      await stop.dispatchEvent(BRAIN_SUITE.Event.Click);
      await stop.dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(post.signal.aborted, true);
      assert.equal(stream.cancelled, true);
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop).textContent, BRAIN_SUITE.Text.Stopping);
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop).disabled, true);
      assert.equal(readLines(drawerOf(harness)).length, BRAIN_SUITE.Count.Two);
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll), null);

      const reloaded = buildReloaded();
      server.status[BRAIN_SUITE.CampaignId.First] = reloaded.status;
      stream.end();
      await waitUntil(() => readLastRoundTexts(drawerOf(harness)).includes(reloaded.text));
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop), null);
      assert.notEqual(readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll), null);
      assert.equal(drawerOf(harness).querySelector(BRAIN_SUITE.Selector.Alert), null);
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, BRAIN_SUITE.Count.Three);
      assert.deepEqual(harness.unexpected, []);
    });

    it('shows the message and reloads, with no Stop left, after a refusal at the start, a network failure and an error event', async () => {
      for (const failureCase of APP_SUITE.FailureCases) {
        const server = createBrainServer();
        server.refusal = failureCase.refusal;
        server.failure = failureCase.failure;
        const { Lize, Frost } = BRAIN_SUITE.Person;
        const harness = await openBrainApp({ server });
        await showBrainTab(harness, [Lize.name, Frost.name]);
        const reloaded = buildReloaded();
        server.status[BRAIN_SUITE.CampaignId.First] = reloaded.status;

        await readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll).dispatchEvent(BRAIN_SUITE.Event.Click);
        if (failureCase.errorEvent !== null) {
          await waitUntil(() => server.streams.length === BRAIN_SUITE.Count.One);
          server.streams[BRAIN_SUITE.Index.First].emit(BRAIN_SUITE.SseEvent.Error, failureCase.errorEvent);
        }
        await waitUntil(() => readLastRoundTexts(drawerOf(harness)).includes(reloaded.text));
        const alerts = drawerOf(harness).querySelectorAll(BRAIN_SUITE.Selector.Alert).map((node) => node.textContent);
        assert.deepEqual(alerts, [failureCase.message], failureCase.name);
        assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop), null, failureCase.name);
        assert.notEqual(readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll), null, failureCase.name);
        assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, BRAIN_SUITE.Count.Three, failureCase.name);
        assert.deepEqual(harness.unexpected, [], failureCase.name);
      }
    });

    it('lets a character that failed in a round be run again once the round has ended', async () => {
      const server = createBrainServer();
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.StartedLize);
      stream.emit(BRAIN_SUITE.SseEvent.CharacterFailed, APP_SUITE.Data.LizeFailed);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.FrostFailed]]);

      const failedRow = buildRow({
        lastRow: buildLastRow({ state: BRAIN_SUITE.RowState.Failed, message: BRAIN_SUITE.Text.Boom }),
      });
      server.pages[BRAIN_SUITE.CampaignId.First][BRAIN_SUITE.Cursor.FirstKey] = buildCastPage([failedRow, buildRow({ ...Frost })]);
      const reloaded = buildReloaded();
      server.status[BRAIN_SUITE.CampaignId.First] = reloaded.status;
      await finishRound(harness, stream, reloaded.text);
      assert.equal(
        readCardMetas(drawerOf(harness), Lize.characterId).includes(`${BRAIN_SUITE.Text.LastRoundPrefix}${APP_SUITE.Step.FrostFailed}`),
        true,
      );

      await startRound(harness, server, `${BRAIN_SUITE.Id.RunPrefix}${Lize.characterId}`);
      const posts = listRequests(harness, APP_SUITE.Route.Rounds, BRAIN_SUITE.Http.Post);
      assert.deepEqual(posts[BRAIN_SUITE.Index.Second].body, { characterIds: [Lize.characterId] });
    });

    it('keeps a round running across tab, drawer and campaign changes, shows its lines only for its campaign, and shows them again on return', async () => {
      const server = createBrainServer();
      const { Lize, Frost, Vera } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server, secondCampaign: true });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      const post = listRequests(harness, APP_SUITE.Route.Rounds, BRAIN_SUITE.Http.Post)[BRAIN_SUITE.Index.First];
      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      stream.emit(BRAIN_SUITE.SseEvent.CharacterStarted, APP_SUITE.Data.LizeStarted);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Thinking], [Frost.name, APP_SUITE.Step.Waiting]]);

      await openDrawerTab(harness, BRAIN_SUITE.Tab.Other);
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Id);
      await harness.shell.querySelector(BRAIN_SUITE.Selector.DrawerToggle).dispatchEvent(BRAIN_SUITE.Event.Click);
      await harness.shell.querySelector(BRAIN_SUITE.Selector.Backdrop).dispatchEvent(BRAIN_SUITE.Event.Click);
      assert.equal(post.signal.aborted, false);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Thinking], [Frost.name, APP_SUITE.Step.Waiting]]);

      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.Second);
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === Vera.name);
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop), null);
      assert.equal(post.signal.aborted, false);
      stream.emit(BRAIN_SUITE.SseEvent.CharacterDone, APP_SUITE.Data.LizeDone);
      await settleApp();
      assert.deepEqual(readCardNames(drawerOf(harness)), [Vera.name]);
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop), null);
      assert.equal(readCardMetas(drawerOf(harness), Vera.characterId).some((text) => text.includes(APP_SUITE.Step.LizeDone)), false);

      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.First);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.LizeDone], [Frost.name, APP_SUITE.Step.Waiting]]);
      assert.notEqual(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop), null);
      assert.equal(post.signal.aborted, false);
      stream.emit(BRAIN_SUITE.SseEvent.CharacterFailed, APP_SUITE.Data.FrostFailed);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.LizeDone], [Frost.name, APP_SUITE.Step.FrostFailed]]);
      assert.deepEqual(harness.unexpected, []);
    });

    it('reads the server rows and shows no Stop when the round ended while the operator was in another campaign', async () => {
      const server = createBrainServer();
      const { Lize, Frost, Vera } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server, secondCampaign: true });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Waiting], [Frost.name, APP_SUITE.Step.Waiting]]);

      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.Second);
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === Vera.name);
      const reloaded = buildReloaded();
      server.status[BRAIN_SUITE.CampaignId.First] = reloaded.status;
      const statusRequestsBefore = listRequests(harness, APP_SUITE.Route.Status).length;
      stream.emit(BRAIN_SUITE.SseEvent.Done, APP_SUITE.Data.Done);
      stream.end();
      await waitUntil(() => stream.released);
      await settleApp();
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, statusRequestsBefore);
      assert.deepEqual(readCardNames(drawerOf(harness)), [Vera.name]);

      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.First);
      await waitUntil(() => readLastRoundTexts(drawerOf(harness)).includes(reloaded.text));
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop), null);
      assert.deepEqual(readCardNames(drawerOf(harness)), [Lize.name, Frost.name]);
      assert.notEqual(readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll), null);
      assert.deepEqual(harness.unexpected, []);
    });

    it('drops a status and characters answer that lands after the operator left the campaign, and one a reload has replaced', async () => {
      const server = createBrainServer();
      const { Lize, Frost, Vera } = BRAIN_SUITE.Person;
      /**
       * @param {{path: string}} record
       * @returns {boolean}
       */
      const isFirstBrainLoad = (record) => {
        return record.path.startsWith(`${APP_SUITE.CampaignPathPrefix}${BRAIN_SUITE.CampaignId.First}`);
      };
      const harness = await openBrainApp({ server, secondCampaign: true });
      const gate = server.hold(isFirstBrainLoad);
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Id);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Status).length === BRAIN_SUITE.Count.Two);
      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.Second);
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === Vera.name);
      gate.resolve();
      await settleApp();
      await settleApp();
      assert.deepEqual(readCardNames(drawerOf(harness)), [Vera.name]);
      assert.equal(drawerOf(harness).querySelector(BRAIN_SUITE.Selector.Alert), null);

      const staleGate = server.hold((record) => APP_SUITE.Route.Characters.test(record.path) && isFirstBrainLoad(record));
      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.First);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Characters).length === BRAIN_SUITE.Count.Three);
      server.pages[BRAIN_SUITE.CampaignId.First][BRAIN_SUITE.Cursor.FirstKey] = buildCastPage([buildRow({ ...Frost })]);
      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.Second);
      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.First);
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === Frost.name);
      staleGate.resolve();
      await settleApp();
      await settleApp();
      assert.deepEqual(readCardNames(drawerOf(harness)), [Frost.name]);
      assert.equal(readCardNames(drawerOf(harness)).includes(Lize.name), false);
      assert.deepEqual(harness.unexpected, []);
    });

    it('drops a summaries answer that a reload or a campaign switch has replaced, and shows the newer answer', async () => {
      const server = createBrainServer();
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server, secondCampaign: true });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const gate = server.hold((record) => APP_SUITE.Route.Summaries.test(record.path));
      const byCharacter = server.summaries[BRAIN_SUITE.CampaignId.First][Lize.characterId];
      byCharacter[BRAIN_SUITE.Cursor.FirstKey] = buildCastPage(
        [buildSummary({ text: BRAIN_SUITE.Text.StaleText })],
        { total: BRAIN_SUITE.Count.Three },
      );
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${Lize.characterId}`;
      await readById(drawerOf(harness), toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Summaries).length === BRAIN_SUITE.Count.One);
      assert.equal(readCardMetas(drawerOf(harness), Lize.characterId).includes(BRAIN_SUITE.Text.LoadingSummaries), true);

      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.Second);
      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.First);
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === [Lize.name, Frost.name].join());
      byCharacter[BRAIN_SUITE.Cursor.FirstKey] = buildCastPage(
        [buildSummary({ text: BRAIN_SUITE.Text.FreshText })],
        { total: BRAIN_SUITE.Count.Three },
      );
      await readById(drawerOf(harness), toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => drawerOf(harness).querySelectorAll(BRAIN_SUITE.Selector.SummaryText).length === BRAIN_SUITE.Count.One);
      gate.resolve();
      await settleApp();
      await settleApp();
      assert.deepEqual(
        drawerOf(harness).querySelectorAll(BRAIN_SUITE.Selector.SummaryText).map((node) => node.textContent),
        [BRAIN_SUITE.Text.FreshText],
      );
      assert.equal(drawerOf(harness).querySelector(BRAIN_SUITE.Selector.Alert), null);
      assert.deepEqual(harness.unexpected, []);
    });

    it('keeps focus, caret and drafts on the Scene, Settings and Memory tabs while round events arrive', async () => {
      const server = createBrainServer();
      const harness = await openBrainApp({ server });
      const { Lize, Frost } = BRAIN_SUITE.Person;
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Waiting], [Frost.name, APP_SUITE.Step.Waiting]]);

      for (const focusCase of APP_SUITE.FocusCases) {
        await openDrawerTab(harness, focusCase.tab);
        await settleApp();

        /**
         * @returns {object}
         * @throws {TypeError}
         */
        const locate = () => (
          focusCase.inputId === null
            ? findMemorySearch(drawerOf(harness))
            : readById(drawerOf(harness), focusCase.inputId)
        );
        const input = locate();
        input.focus();
        input.value = focusCase.value;
        await input.dispatchEvent(BRAIN_SUITE.Event.Input);
        input.selectionStart = BRAIN_SUITE.Caret;
        input.selectionEnd = BRAIN_SUITE.Caret;

        stream.emit(BRAIN_SUITE.SseEvent.CharacterStarted, APP_SUITE.Data.LizeStarted);
        stream.emit(BRAIN_SUITE.SseEvent.SummaryDone, APP_SUITE.Data.LizeSummary);
        await settleApp();
        assert.equal(locate(), input, focusCase.tab);
        assert.equal(harness.documentRef.activeElement, input, focusCase.tab);
        assert.equal(input.value, focusCase.value, focusCase.tab);
        assert.equal(input.selectionStart, BRAIN_SUITE.Caret, focusCase.tab);
      }

      stream.end();
      await waitUntil(() => stream.released);
      assert.deepEqual(harness.unexpected, []);
    });

    it('refreshes the brain once after each turn change with Brain selected and the drawer open: status, characters and both lists', async () => {
      for (const change of Object.values(APP_SUITE.Change)) {
        const { server, harness } = await openForTurnChange({ drawerOpen: true, otherTab: false });
        assert.equal(drawerOf(harness).classList.contains(BRAIN_SUITE.Class.Open), true, change);
        await changeTurn(harness, server, change);
        await waitUntil(() => {
          return readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll).textContent === BRAIN_SUITE.Text.RunAllOne;
        });
        await settleApp();
        assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, BRAIN_SUITE.Count.Three, change);
        assert.equal(listRequests(harness, APP_SUITE.Route.Characters).length, BRAIN_SUITE.Count.Two, change);
        assert.equal(listRequests(harness, APP_SUITE.Route.Proposals).length, BRAIN_SUITE.Count.Two, change);
        assert.equal(listRequests(harness, APP_SUITE.Route.Review).length, BRAIN_SUITE.Count.Two, change);
        assert.deepEqual(harness.unexpected, [], change);
      }
    });

    it('refreshes the brain once after each turn change with Brain selected and the drawer closed: status, characters and both lists', async () => {
      for (const change of Object.values(APP_SUITE.Change)) {
        const { server, harness } = await openForTurnChange({ drawerOpen: false, otherTab: false });
        assert.equal(drawerOf(harness).classList.contains(BRAIN_SUITE.Class.Open), false, change);
        await changeTurn(harness, server, change);
        await waitUntil(() => {
          return readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll).textContent === BRAIN_SUITE.Text.RunAllOne;
        });
        await settleApp();
        assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, BRAIN_SUITE.Count.Three, change);
        assert.equal(listRequests(harness, APP_SUITE.Route.Characters).length, BRAIN_SUITE.Count.Two, change);
        assert.equal(listRequests(harness, APP_SUITE.Route.Proposals).length, BRAIN_SUITE.Count.Two, change);
        assert.equal(listRequests(harness, APP_SUITE.Route.Review).length, BRAIN_SUITE.Count.Two, change);
        assert.deepEqual(harness.unexpected, [], change);
      }
    });

    it('sends one status request and no characters or list request after a turn change while another tab is selected', async () => {
      for (const change of Object.values(APP_SUITE.Change)) {
        const { server, harness } = await openForTurnChange({ drawerOpen: true, otherTab: true });
        await changeTurn(harness, server, change);
        await settleApp();
        await settleApp();
        assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, BRAIN_SUITE.Count.Three, change);
        assert.equal(listRequests(harness, APP_SUITE.Route.Characters).length, BRAIN_SUITE.Count.One, change);
        assert.equal(listRequests(harness, APP_SUITE.Route.Proposals).length, BRAIN_SUITE.Count.One, change);
        assert.equal(listRequests(harness, APP_SUITE.Route.Review).length, BRAIN_SUITE.Count.One, change);
        assert.deepEqual(harness.unexpected, [], change);
      }
    });

    it('appends the next characters page, and drops a Load more answer that lands after a reload', async () => {
      const { Lize, Frost, Gamel } = BRAIN_SUITE.Person;
      const server = createBrainServer();
      server.pages[BRAIN_SUITE.CampaignId.First] = {
        [BRAIN_SUITE.Cursor.FirstKey]: buildCastPage(
          [buildRow(), buildRow({ ...Frost })],
          { total: BRAIN_SUITE.Count.Three, nextCursor: BRAIN_SUITE.Cursor.Characters },
        ),
        [BRAIN_SUITE.Cursor.Characters]: buildCastPage([buildRow({ ...Gamel })], { total: BRAIN_SUITE.Count.Three }),
      };
      const harness = await openBrainApp({ server });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      assert.deepEqual(readShowing(drawerOf(harness)), [BRAIN_SUITE.Text.ShowingTwoOfThree]);

      await readById(drawerOf(harness), BRAIN_SUITE.Id.CharactersMore).dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === [Lize.name, Frost.name, Gamel.name].join());
      assert.deepEqual(readShowing(drawerOf(harness)), [BRAIN_SUITE.Text.ShowingThreeOfThree]);
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.CharactersMore), null);
      const moreRequest = listRequests(harness, APP_SUITE.Route.Characters)[BRAIN_SUITE.Index.Second];
      assert.equal(moreRequest.search.get(BRAIN_SUITE.Query.After), BRAIN_SUITE.Cursor.Characters);

      await openDrawerTab(harness, BRAIN_SUITE.Tab.Other);
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Id);
      await waitUntil(() => readById(drawerOf(harness), BRAIN_SUITE.Id.CharactersMore) !== null);
      const gate = server.hold((record) => {
        return APP_SUITE.Route.Characters.test(record.path)
          && record.search.get(BRAIN_SUITE.Query.After) === BRAIN_SUITE.Cursor.Characters;
      });
      await readById(drawerOf(harness), BRAIN_SUITE.Id.CharactersMore).dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Characters).length === BRAIN_SUITE.Count.Four);
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Other);
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Id);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Characters).length === BRAIN_SUITE.Count.Five);
      await waitUntil(() => {
        const more = readById(drawerOf(harness), BRAIN_SUITE.Id.CharactersMore);
        return more !== null && more.textContent === BRAIN_SUITE.Text.LoadMore;
      });
      gate.resolve();
      await settleApp();
      await settleApp();
      assert.deepEqual(readCardNames(drawerOf(harness)), [Lize.name, Frost.name]);
      assert.deepEqual(readShowing(drawerOf(harness)), [BRAIN_SUITE.Text.ShowingTwoOfThree]);
      assert.deepEqual(harness.unexpected, []);
    });

    it('appends the next summaries page on Load more', async () => {
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const server = createBrainServer();
      server.summaries[BRAIN_SUITE.CampaignId.First][Lize.characterId] = {
        [BRAIN_SUITE.Cursor.FirstKey]: buildCastPage(
          [buildSummary()],
          { total: BRAIN_SUITE.Count.Two, nextCursor: BRAIN_SUITE.Cursor.Summaries },
        ),
        [BRAIN_SUITE.Cursor.Summaries]: buildCastPage(
          [buildSummary({ ...BRAIN_SUITE.Fixture.Summary.Second, text: BRAIN_SUITE.Text.SecondText })],
          { total: BRAIN_SUITE.Count.Two },
        ),
      };
      const harness = await openBrainApp({ server });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      await readById(drawerOf(harness), `${BRAIN_SUITE.Id.SummariesPrefix}${Lize.characterId}`)
        .dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => {
        return drawerOf(harness).querySelectorAll(BRAIN_SUITE.Selector.Summary).length === BRAIN_SUITE.Count.One;
      });

      const moreId = `${BRAIN_SUITE.Id.SummariesMorePrefix}${Lize.characterId}`;
      await readById(drawerOf(harness), moreId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => {
        return drawerOf(harness).querySelectorAll(BRAIN_SUITE.Selector.Summary).length === BRAIN_SUITE.Count.Two;
      });
      assert.deepEqual(
        drawerOf(harness).querySelectorAll(BRAIN_SUITE.Selector.SummaryText).map((node) => node.textContent),
        [BRAIN_SUITE.Text.FirstText, BRAIN_SUITE.Text.SecondText],
      );
      assert.deepEqual(
        readShowing(readById(drawerOf(harness), `${BRAIN_SUITE.Id.CardPrefix}${Lize.characterId}`)),
        [BRAIN_SUITE.Text.ShowingTwoOfTwo],
      );
      assert.equal(readById(drawerOf(harness), moreId), null);
      const moreRequest = listRequests(harness, APP_SUITE.Route.Summaries)[BRAIN_SUITE.Index.Second];
      assert.equal(moreRequest.search.get(BRAIN_SUITE.Query.After), BRAIN_SUITE.Cursor.Summaries);
      assert.deepEqual(harness.unexpected, []);
    });

    it('keeps two rounds in two campaigns apart: events, error and end of one never reach the other', async () => {
      const server = createBrainServer();
      const { Lize, Frost, Vera } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server, secondCampaign: true });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const firstStream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);

      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.Second);
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === Vera.name);
      const secondStream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      secondStream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.StartedVera);
      await expectLines(harness, [[Vera.name, APP_SUITE.Step.Waiting]]);

      firstStream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      firstStream.emit(BRAIN_SUITE.SseEvent.CharacterStarted, APP_SUITE.Data.LizeStarted);
      firstStream.emit(BRAIN_SUITE.SseEvent.CharacterFailed, APP_SUITE.Data.FrostFailed);
      firstStream.emit(BRAIN_SUITE.SseEvent.Error, APP_SUITE.Data.UpstreamError);
      await waitUntil(() => firstStream.released);
      await settleApp();
      assert.deepEqual(
        readLines(drawerOf(harness)),
        [`${Vera.name}${BRAIN_SUITE.Text.LineJoin}${APP_SUITE.Step.Waiting}`],
      );
      assert.equal(drawerOf(harness).querySelector(BRAIN_SUITE.Selector.Alert), null);
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop).disabled, false);

      secondStream.emit(BRAIN_SUITE.SseEvent.CharacterStarted, APP_SUITE.Data.VeraStarted);
      await expectLines(harness, [[Vera.name, APP_SUITE.Step.Thinking]]);
      secondStream.emit(BRAIN_SUITE.SseEvent.Done, APP_SUITE.Data.Done);
      secondStream.end();
      await waitUntil(() => secondStream.released);
      await waitUntil(() => readById(drawerOf(harness), BRAIN_SUITE.Id.Stop) === null);

      await harness.app.selectCampaign(BRAIN_SUITE.CampaignId.First);
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === [Lize.name, Frost.name].join());
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.Stop), null);
      assert.equal(drawerOf(harness).querySelector(BRAIN_SUITE.Selector.Alert), null);
      assert.deepEqual(harness.unexpected, []);
    });

    it('shows the loading line after a round ends until the reload answers, then the list', async () => {
      const server = createBrainServer();
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Waiting], [Frost.name, APP_SUITE.Step.Waiting]]);

      const gate = server.hold((record) => APP_SUITE.Route.Status.test(record.path));
      stream.emit(BRAIN_SUITE.SseEvent.Done, APP_SUITE.Data.Done);
      stream.end();
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Status).length === BRAIN_SUITE.Count.Three);
      expectLoadingBlock(drawerOf(harness));
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll), null);

      gate.resolve();
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === [Lize.name, Frost.name].join());
      assert.notEqual(readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll), null);
      assert.equal(listMetaTexts(drawerOf(harness)).includes(BRAIN_SUITE.Text.Loading), false);
      assert.deepEqual(harness.unexpected, []);
    });

    it('leaves the other campaign brain alone when an earlier edit answers after a campaign switch', async () => {
      const { Lize, Frost, Gamel, Vera } = BRAIN_SUITE.Person;
      const { First, Second } = BRAIN_SUITE.CampaignId;
      const server = createBrainServer();
      server.pages[Second] = {
        [BRAIN_SUITE.Cursor.FirstKey]: buildCastPage(
          [buildRow({ ...Vera, summaryCount: BRAIN_SUITE.Count.Three }), buildRow({ ...Gamel })],
          { total: BRAIN_SUITE.Count.Three, nextCursor: BRAIN_SUITE.Cursor.Characters },
        ),
        [BRAIN_SUITE.Cursor.Characters]: buildCastPage([buildRow({ ...Frost })], { total: BRAIN_SUITE.Count.Three }),
      };
      server.summaries[Second] = {
        [Vera.characterId]: {
          [BRAIN_SUITE.Cursor.FirstKey]: buildCastPage(
            [buildSummary({ characterId: Vera.characterId })],
            { total: BRAIN_SUITE.Count.Three },
          ),
        },
      };
      const editGate = server.hold((record) => record.method === BRAIN_SUITE.Http.Patch);
      const harness = await openBrainApp({ server, secondCampaign: true, withTurn: true });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const chat = harness.shell.querySelector(APP_SUITE.Selector.Chat);
      await findButton(chat, APP_SUITE.Label.Edit).dispatchEvent(BRAIN_SUITE.Event.Click);
      const editorForm = chat.querySelector(APP_SUITE.Selector.EditorForm);
      const editArea = editorForm.querySelector(APP_SUITE.Selector.Textarea);
      editArea.value = APP_SUITE.Typed.Edited;
      await editArea.dispatchEvent(BRAIN_SUITE.Event.Input);
      const saving = editorForm.dispatchEvent(BRAIN_SUITE.Event.Submit);
      await waitUntil(() => harness.requests.some((record) => record.method === BRAIN_SUITE.Http.Patch));

      const campaignSelect = harness.shell.querySelector(APP_SUITE.Selector.CampaignSelect);
      campaignSelect.value = Second;
      await campaignSelect.dispatchEvent(BRAIN_SUITE.Event.Change);
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === [Vera.name, Gamel.name].join());
      const moreGate = server.hold((record) => {
        return APP_SUITE.Route.Characters.test(record.path)
          && record.search.get(BRAIN_SUITE.Query.After) === BRAIN_SUITE.Cursor.Characters;
      });
      const summariesGate = server.hold((record) => APP_SUITE.Route.Summaries.test(record.path));
      await readById(drawerOf(harness), BRAIN_SUITE.Id.CharactersMore).dispatchEvent(BRAIN_SUITE.Event.Click);
      await readById(drawerOf(harness), `${BRAIN_SUITE.Id.SummariesPrefix}${Vera.characterId}`)
        .dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => {
        return listRequests(harness, APP_SUITE.Route.Characters).length === BRAIN_SUITE.Count.Three
          && listRequests(harness, APP_SUITE.Route.Summaries).length === BRAIN_SUITE.Count.One;
      });

      /**
       * @returns {number}
       */
      const countFirstBrainRequests = () => {
        const firstPrefix = `${APP_SUITE.CampaignPathPrefix}${First}`;
        return harness.requests.filter((record) => {
          return record.path.startsWith(firstPrefix) && APP_SUITE.Route.Any.test(record.path);
        }).length;
      };
      const firstBrainRequests = countFirstBrainRequests();
      editGate.resolve();
      await saving;
      await settleApp();
      assert.equal(countFirstBrainRequests(), firstBrainRequests);
      assert.equal(listMetaTexts(drawerOf(harness)).includes(BRAIN_SUITE.Text.Loading), false);

      moreGate.resolve();
      summariesGate.resolve();
      await waitUntil(() => readCardNames(drawerOf(harness)).join() === [Vera.name, Gamel.name, Frost.name].join());
      await waitUntil(() => {
        return drawerOf(harness).querySelectorAll(BRAIN_SUITE.Selector.Summary).length === BRAIN_SUITE.Count.One;
      });
      assert.equal(readById(drawerOf(harness), BRAIN_SUITE.Id.CharactersMore), null);
      assert.deepEqual(harness.unexpected, []);
    });

    it('reloads an open summaries list after a turn is played, and has it closed after a round ends', async () => {
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const server = createBrainServer();
      const harness = await openBrainApp({ server, withTurn: true });
      await showBrainTab(harness, [Lize.name, Frost.name]);

      /**
       * @returns {Array<string>}
       * @throws {TypeError}
       */
      const readSummaryTexts = () => {
        return drawerOf(harness).querySelectorAll(BRAIN_SUITE.Selector.SummaryText).map((node) => node.textContent);
      };
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${Lize.characterId}`;
      await readById(drawerOf(harness), toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => readSummaryTexts().length === BRAIN_SUITE.Count.One);
      const byCharacter = server.summaries[BRAIN_SUITE.CampaignId.First][Lize.characterId];
      byCharacter[BRAIN_SUITE.Cursor.FirstKey] = buildCastPage(
        [buildSummary({ text: BRAIN_SUITE.Text.FreshText })],
        { total: BRAIN_SUITE.Count.Three },
      );

      await changeTurn(harness, server, APP_SUITE.Change.Play);
      await waitUntil(() => readSummaryTexts().join() === BRAIN_SUITE.Text.FreshText);
      await settleApp();
      const charactersRequests = listRequests(harness, APP_SUITE.Route.Characters);
      const summariesRequests = listRequests(harness, APP_SUITE.Route.Summaries);
      assert.equal(charactersRequests.length, BRAIN_SUITE.Count.Two);
      assert.equal(summariesRequests.length, BRAIN_SUITE.Count.Two);
      assert.equal(
        harness.requests.indexOf(charactersRequests[BRAIN_SUITE.Index.Second])
          < harness.requests.indexOf(summariesRequests[BRAIN_SUITE.Index.Second]),
        true,
      );
      const { Expanded, True, False } = BRAIN_SUITE.Attribute;
      assert.equal(readById(drawerOf(harness), toggleId).getAttribute(Expanded), True);

      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      const reloaded = buildReloaded();
      server.status[BRAIN_SUITE.CampaignId.First] = reloaded.status;
      await finishRound(harness, stream, reloaded.text);
      await settleApp();
      assert.equal(listRequests(harness, APP_SUITE.Route.Summaries).length, BRAIN_SUITE.Count.Two);
      assert.equal(readById(drawerOf(harness), toggleId).getAttribute(Expanded), False);
      assert.deepEqual(readSummaryTexts(), []);
      assert.deepEqual(harness.unexpected, []);
    });

    const { Id: ListId, Text: ListText, ProposalId, EntryId, State, Cursor, Label: ListLabel } = BRAIN_SUITE.Lists;
    const { First, Second } = BRAIN_SUITE.CampaignId;
    const firstKey = BRAIN_SUITE.Cursor.FirstKey;
    const { Count } = BRAIN_SUITE;

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @returns {boolean}
     */
    function listsAreLoaded(harness) {
      const drawerEl = drawerOf(harness);
      return [ListId.ProposalsHeading, ListId.ReviewHeading].every((headingId) => {
        return readById(drawerEl, headingId) !== null && !readBlockLines(drawerEl, headingId).includes(ListText.Loading);
      });
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function showBrainLists(harness) {
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Id);
      await waitUntil(() => listsAreLoaded(harness));
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {string} headingId
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function waitForHeading(harness, headingId) {
      await waitUntil(() => readById(drawerOf(harness), headingId) !== null);
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @returns {string | null}
     * @throws {TypeError}
     */
    function readPillText(harness) {
      const pill = readById(drawerOf(harness), BRAIN_SUITE.Id.BrainTab).querySelector(BRAIN_SUITE.Selector.Pill);
      return pill === null ? null : pill.textContent;
    }

    /**
     * @param {ReturnType<typeof createBrainServer>} server
     * @param {{proposals: Array<object>, review: Array<object>, pending: number, needsReview: number, campaignId?: string}} options
     * @returns {void}
     */
    function serveLists(server, { proposals, review, pending, needsReview, campaignId = First }) {
      server.proposals[campaignId] = { [firstKey]: buildCastPage(proposals, { total: pending }) };
      server.review[campaignId] = { [firstKey]: buildCastPage(review, { total: needsReview }) };
      server.status[campaignId] = buildStatus({ covered: Count.Two, pending, needsReview });
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {RegExp} route
     * @returns {Array<object>}
     */
    function listPosts(harness, route) {
      return listRequests(harness, route, BRAIN_SUITE.Http.Post);
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {number} statusRequestCount
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function waitForRefresh(harness, statusRequestCount) {
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Status).length === statusRequestCount);
      await waitUntil(() => readRefreshingTexts(drawerOf(harness)).length === Count.None);
    }

    it('reads the first page of both lists with the tab, 25 a page, and draws them with their counts and the tab pill', async () => {
      const server = createBrainServer();
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
        review: [buildEntry()],
        pending: Count.Two,
        needsReview: Count.One,
      });
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      for (const route of [APP_SUITE.Route.Proposals, APP_SUITE.Route.Review]) {
        const requests = listRequests(harness, route);
        assert.equal(requests.length, Count.One);
        assert.equal(requests[Count.None].search.get(BRAIN_SUITE.Query.Limit), APP_SUITE.Limit);
        assert.equal(requests[Count.None].search.has(BRAIN_SUITE.Query.After), false);
      }
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, Count.Two);
      assert.equal(listRequests(harness, APP_SUITE.Route.Characters).length, Count.One);
      const drawerEl = drawerOf(harness);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.Two));
      assert.equal(readById(drawerEl, ListId.ReviewHeading).textContent, formatHeading(ListText.ReviewTitle, Count.One));
      assert.notEqual(proposalCard(drawerEl, ProposalId.First), null);
      assert.notEqual(proposalCard(drawerEl, ProposalId.Second), null);
      assert.notEqual(reviewCard(drawerEl, EntryId.Current), null);
      assert.equal(readPillText(harness), BRAIN_SUITE.Text.PillThree);
      assert.deepEqual(harness.unexpected, []);
    });

    it('sends each row action once, lowers the matching count and the tab pill at once, then refreshes status, characters and both lists once', async () => {
      for (const actionCase of ActionCases) {
        const server = createBrainServer();
        serveLists(server, {
          proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
          review: [buildEntry(), buildEntry({ id: EntryId.Retired, state: State.Retired })],
          pending: Count.Two,
          needsReview: Count.Two,
        });
        const harness = await openBrainApp({ server });
        await showBrainLists(harness);
        const drawerEl = drawerOf(harness);
        const buttonId = `${actionCase.buttonPrefix}${actionCase.rowId}`;
        await press(drawerEl, buttonId);
        await waitUntil(() => readById(drawerEl, buttonId) === null);
        assert.equal(
          readById(drawerEl, ListId.ProposalsHeading).textContent.startsWith(formatHeading(ListText.WaitingTitle, actionCase.pending)),
          true,
          actionCase.name,
        );
        assert.equal(
          readById(drawerEl, ListId.ReviewHeading).textContent.startsWith(formatHeading(ListText.ReviewTitle, actionCase.needsReview)),
          true,
          actionCase.name,
        );
        assert.equal(readPillText(harness), BRAIN_SUITE.Text.PillThree, actionCase.name);
        await waitForRefresh(harness, Count.Three);
        await settleApp();
        assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, Count.Three, actionCase.name);
        assert.equal(listRequests(harness, APP_SUITE.Route.Characters).length, Count.Two, actionCase.name);
        assert.equal(listRequests(harness, APP_SUITE.Route.Proposals).length, Count.Two, actionCase.name);
        assert.equal(listRequests(harness, APP_SUITE.Route.Review).length, Count.Two, actionCase.name);
        assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, actionCase.pending), actionCase.name);
        assert.equal(readById(drawerEl, ListId.ReviewHeading).textContent, formatHeading(ListText.ReviewTitle, actionCase.needsReview), actionCase.name);
        assert.equal(readById(drawerEl, ListId.ProposalsShow), null, actionCase.name);
        assert.equal(readById(drawerEl, ListId.ReviewShow), null, actionCase.name);
        assert.equal(readPillText(harness), BRAIN_SUITE.Text.PillThree, actionCase.name);
        const posts = listPosts(harness, actionCase.route);
        assert.equal(posts.length, Count.One, actionCase.name);
        assert.equal(posts[Count.None].path.endsWith(actionCase.pathEnd), true, actionCase.name);
        assert.deepEqual(posts[Count.None].body, actionCase.body, actionCase.name);
        assert.deepEqual(harness.unexpected, [], actionCase.name);
      }
    });

    it('sends the typed text with Accept, and on a refusal keeps the row, its box and typed text with the server message, with one request for a double click', async () => {
      const server = createBrainServer();
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
        review: [],
        pending: Count.Two,
        needsReview: Count.None,
      });
      server.actionRefusal = APP_SUITE.Lists.Refusal;
      const gate = server.hold((record) => {
        return record.method === BRAIN_SUITE.Http.Post && APP_SUITE.Route.Accept.test(record.path);
      });
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      await press(drawerEl, `${ListId.EditPrefix}${ProposalId.First}`);
      await typeInto(drawerEl, `${ListId.EditTextPrefix}${ProposalId.First}`, ListText.Typed);
      await press(drawerEl, `${ListId.AcceptPrefix}${ProposalId.First}`);
      await press(drawerEl, `${ListId.AcceptPrefix}${ProposalId.First}`);
      await waitUntil(() => listPosts(harness, APP_SUITE.Route.Accept).length === Count.One);
      assert.equal(readById(drawerEl, `${ListId.AcceptPrefix}${ProposalId.First}`).textContent, BRAIN_SUITE.Text.Working);

      gate.resolve();
      await waitUntil(() => proposalCard(drawerEl, ProposalId.First).querySelector(BRAIN_SUITE.Selector.Alert) !== null);
      const card = proposalCard(drawerEl, ProposalId.First);
      assert.equal(card.querySelector(BRAIN_SUITE.Selector.Alert).textContent, ListText.Message);
      assert.equal(readById(drawerEl, `${ListId.EditTextPrefix}${ProposalId.First}`).value, ListText.Typed);
      assert.equal(readById(drawerEl, `${ListId.AcceptPrefix}${ProposalId.First}`).textContent, ListLabel.Accept);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.Two));
      assert.notEqual(proposalCard(drawerEl, ProposalId.Second), null);
      await settleApp();
      const posts = listPosts(harness, APP_SUITE.Route.Accept);
      assert.equal(posts.length, Count.One);
      assert.deepEqual(posts[Count.None].body, { text: ListText.Typed });
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, Count.Two);
      assert.equal(listRequests(harness, APP_SUITE.Route.Characters).length, Count.One);
      assert.deepEqual(harness.unexpected, []);
    });

    it('accepts all of one character with her on-screen ids, shows the report, reads all four things again, and clears the report on the next click', async () => {
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const server = createBrainServer();
      const frostRow = buildProposal({
        id: ProposalId.Fourth,
        characterId: Frost.characterId,
        characterName: Frost.name,
      });
      const refusedRow = buildProposal({ id: ProposalId.Second, refusal: ListText.Refusal });
      serveLists(server, {
        proposals: [
          buildProposal({ id: ProposalId.First }),
          refusedRow,
          buildProposal({ id: ProposalId.Third }),
          frostRow,
        ],
        review: [buildEntry()],
        pending: Count.Four,
        needsReview: Count.One,
      });
      server.acceptAllAnswer = APP_SUITE.Lists.AcceptAllAnswer;
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      server.proposals[First] = { [firstKey]: buildCastPage([refusedRow, frostRow], { total: Count.Two }) };
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Two, needsReview: Count.One });
      const drawerEl = drawerOf(harness);

      await press(drawerEl, `${ListId.AcceptAllPrefix}${Lize.characterId}`);
      await waitUntil(() => readBlockLines(drawerEl, ListId.ProposalsHeading).includes(APP_SUITE.Lists.ReportText));
      const posts = listPosts(harness, APP_SUITE.Route.AcceptAll);
      assert.equal(posts.length, Count.One);
      assert.deepEqual(posts[Count.None].body, { proposalIds: [ProposalId.First, ProposalId.Third] });
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Proposals).length === Count.Two);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.First) === null);
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, Count.Three);
      assert.equal(listRequests(harness, APP_SUITE.Route.Characters).length, Count.Two);
      assert.equal(listRequests(harness, APP_SUITE.Route.Review).length, Count.Two);
      assert.equal(proposalCard(drawerEl, ProposalId.Third), null);
      assert.notEqual(proposalCard(drawerEl, ProposalId.Second), null);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.Two));
      assert.equal(readBlockLines(drawerEl, ListId.ProposalsHeading).includes(APP_SUITE.Lists.ReportText), true);

      await press(drawerEl, `${ListId.DropPrefix}${ProposalId.Fourth}`);
      assert.equal(readBlockLines(drawerEl, ListId.ProposalsHeading).includes(APP_SUITE.Lists.ReportText), false);
      assert.deepEqual(harness.unexpected, []);
    });

    it('shows an accept all refusal as the tab error and leaves her rows on screen', async () => {
      const { Lize } = BRAIN_SUITE.Person;
      const server = createBrainServer();
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
        review: [],
        pending: Count.Two,
        needsReview: Count.None,
      });
      server.actionRefusal = APP_SUITE.Lists.AcceptAllRefusal;
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      await press(drawerEl, `${ListId.AcceptAllPrefix}${Lize.characterId}`);
      await waitUntil(() => drawerEl.querySelector(BRAIN_SUITE.Selector.Alert) !== null);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert).textContent, ListText.AcceptAllError);
      assert.notEqual(proposalCard(drawerEl, ProposalId.First), null);
      assert.equal(readById(drawerEl, `${ListId.AcceptAllPrefix}${Lize.characterId}`).disabled, false);
      await settleApp();
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, Count.Two);
      assert.deepEqual(harness.unexpected, []);
    });

    it('adds the next page of each list on Load more, with the cursor, and Showing follows', async () => {
      const server = createBrainServer();
      server.proposals[First] = {
        [firstKey]: buildCastPage(
          [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
          { total: Count.Three, nextCursor: Cursor.Proposals },
        ),
        [Cursor.Proposals]: buildCastPage([buildProposal({ id: ProposalId.Third })], { total: Count.Three }),
      };
      server.review[First] = {
        [firstKey]: buildCastPage(
          [buildEntry(), buildEntry({ id: EntryId.Retired })],
          { total: Count.Three, nextCursor: Cursor.Review },
        ),
        [Cursor.Review]: buildCastPage([buildEntry({ id: EntryId.Third })], { total: Count.Three }),
      };
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Three, needsReview: Count.Three });
      const gate = server.hold((record) => {
        return APP_SUITE.Route.Proposals.test(record.path)
          && record.search.get(BRAIN_SUITE.Query.After) === Cursor.Proposals;
      });
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      assert.deepEqual(readBlockShowing(drawerEl, ListId.ProposalsHeading), [BRAIN_SUITE.Text.ShowingTwoOfThree]);

      await press(drawerEl, ListId.ProposalsMore);
      assert.equal(readById(drawerEl, ListId.ProposalsMore).textContent, BRAIN_SUITE.Text.Working);
      gate.resolve();
      await waitUntil(() => proposalCard(drawerEl, ProposalId.Third) !== null);
      await waitForRefresh(harness, Count.Three);
      await press(drawerEl, ListId.ReviewMore);
      await waitUntil(() => reviewCard(drawerEl, EntryId.Third) !== null);
      await waitForRefresh(harness, Count.Four);
      assert.deepEqual(readBlockShowing(drawerEl, ListId.ProposalsHeading), [BRAIN_SUITE.Text.ShowingThreeOfThree]);
      assert.deepEqual(readBlockShowing(drawerEl, ListId.ReviewHeading), [BRAIN_SUITE.Text.ShowingThreeOfThree]);
      assert.equal(readById(drawerEl, ListId.ProposalsMore), null);
      assert.equal(readById(drawerEl, ListId.ReviewMore), null);
      assert.equal(readById(drawerEl, ListId.ProposalsShow), null);
      assert.equal(readById(drawerEl, ListId.ReviewShow), null);
      /**
       * @param {RegExp} route
       * @returns {Array<string | null>}
       */
      const readAfters = (route) => {
        return listRequests(harness, route).map((record) => record.search.get(BRAIN_SUITE.Query.After));
      };
      assert.deepEqual(readAfters(APP_SUITE.Route.Proposals), [
        null,
        Cursor.Proposals,
        null,
        Cursor.Proposals,
        null,
        Cursor.Proposals,
      ]);
      assert.deepEqual(readAfters(APP_SUITE.Route.Review), [null, null, Cursor.Review, null, Cursor.Review]);
      assert.deepEqual(harness.unexpected, []);
    });

    it('asks for the next page by itself when the last row on screen leaves, then shows the next row and the refresh finds the screen as it is', async () => {
      const server = createBrainServer();
      server.proposals[First] = {
        [firstKey]: buildCastPage(
          [buildProposal({ id: ProposalId.First })],
          { total: Count.Two, nextCursor: Cursor.Proposals },
        ),
        [Cursor.Proposals]: buildCastPage([buildProposal({ id: ProposalId.Second })], { total: Count.One }),
      };
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Two });
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      await press(drawerEl, `${ListId.AcceptPrefix}${ProposalId.First}`);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.Second) !== null);
      await waitForRefresh(harness, Count.Three);
      assert.equal(proposalCard(drawerEl, ProposalId.First), null);
      assert.equal(readBlockLines(drawerEl, ListId.ProposalsHeading).includes(ListText.ProposalsEmpty), false);
      assert.equal(readById(drawerEl, ListId.ProposalsMore), null);
      assert.equal(readById(drawerEl, ListId.ProposalsShow), null);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.One));
      const proposalRequests = listRequests(harness, APP_SUITE.Route.Proposals);
      assert.equal(proposalRequests[Count.One].search.get(BRAIN_SUITE.Query.After), Cursor.Proposals);
      assert.deepEqual(harness.unexpected, []);
    });

    it('shows Loading... in both lists with the counts of the load until the first answer lands', async () => {
      const server = createBrainServer();
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First })],
        review: [buildEntry()],
        pending: Count.One,
        needsReview: Count.One,
      });
      const gate = server.hold((record) => APP_SUITE.Route.Proposals.test(record.path));
      const harness = await openBrainApp({ server });
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Id);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Proposals).length === Count.One);
      const drawerEl = drawerOf(harness);
      assert.deepEqual(readBlockLines(drawerEl, ListId.ProposalsHeading), [ListText.Loading]);
      assert.deepEqual(readBlockLines(drawerEl, ListId.ReviewHeading), [ListText.Loading]);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.One));
      assert.equal(listMetaTexts(drawerEl).includes(BRAIN_SUITE.Text.Loading), true);

      gate.resolve();
      await waitUntil(() => listsAreLoaded(harness));
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.One));
      assert.notEqual(proposalCard(drawerEl, ProposalId.First), null);
    });

    it('keeps both lists on screen while a round runs and while the Round block loads after it, and refreshes them once at its end', async () => {
      const server = createBrainServer();
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First })],
        review: [buildEntry()],
        pending: Count.One,
        needsReview: Count.One,
      });
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      await waitUntil(() => listMetaTexts(drawerEl).includes(APP_SUITE.Step.Waiting));
      assert.notEqual(readById(drawerEl, BRAIN_SUITE.Id.Stop), null);
      assert.notEqual(proposalCard(drawerEl, ProposalId.First), null);
      assert.notEqual(reviewCard(drawerEl, EntryId.Current), null);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.One));

      const gate = server.hold((record) => APP_SUITE.Route.Status.test(record.path));
      stream.emit(BRAIN_SUITE.SseEvent.Done, APP_SUITE.Data.Done);
      stream.end();
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Status).length === Count.Three);
      assert.equal(listMetaTexts(drawerEl).includes(BRAIN_SUITE.Text.Loading), true);
      assert.notEqual(proposalCard(drawerEl, ProposalId.First), null);
      assert.notEqual(reviewCard(drawerEl, EntryId.Current), null);
      assert.equal(
        readById(drawerEl, ListId.ReviewHeading).textContent,
        `${formatHeading(ListText.ReviewTitle, Count.One)}${ListText.Refreshing}`,
      );

      gate.resolve();
      await waitUntil(() => readById(drawerEl, BRAIN_SUITE.Id.RunAll) !== null);
      await settleApp();
      assert.deepEqual(readRefreshingTexts(drawerEl), []);
      assert.equal(listRequests(harness, APP_SUITE.Route.Proposals).length, Count.Two);
      assert.equal(listRequests(harness, APP_SUITE.Route.Review).length, Count.Two);
      assert.deepEqual(harness.unexpected, []);
    });

    it('clears both lists and the typed text with a campaign switch, and drops a list answer that lands after it', async () => {
      const { Vera } = BRAIN_SUITE.Person;
      const server = createBrainServer();
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First })],
        review: [],
        pending: Count.One,
        needsReview: Count.None,
      });
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.Second, characterId: Vera.characterId, characterName: Vera.name })],
        review: [buildEntry({ id: EntryId.Third })],
        pending: Count.One,
        needsReview: Count.One,
        campaignId: Second,
      });
      const gate = server.hold((record) => {
        return APP_SUITE.Route.Proposals.test(record.path) && record.path.includes(First);
      });
      const harness = await openBrainApp({ server, secondCampaign: true });
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Id);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Proposals).length === Count.One);
      await harness.app.selectCampaign(Second);
      await waitUntil(() => listsAreLoaded(harness));
      const drawerEl = drawerOf(harness);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.Second) !== null);

      gate.resolve();
      await settleApp();
      await settleApp();
      assert.equal(proposalCard(drawerEl, ProposalId.First), null);
      assert.notEqual(proposalCard(drawerEl, ProposalId.Second), null);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.One));
      assert.equal(readById(drawerEl, ListId.ReviewHeading).textContent, formatHeading(ListText.ReviewTitle, Count.One));

      await press(drawerEl, `${ListId.EditPrefix}${ProposalId.Second}`);
      await typeInto(drawerEl, `${ListId.EditTextPrefix}${ProposalId.Second}`, ListText.Typed);
      await harness.app.selectCampaign(First);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.First) !== null);
      assert.equal(proposalCard(drawerEl, ProposalId.Second), null);
      await harness.app.selectCampaign(Second);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.Second) !== null);
      assert.equal(readById(drawerEl, `${ListId.EditTextPrefix}${ProposalId.Second}`), null);
      assert.equal(readById(drawerEl, `${ListId.EditPrefix}${ProposalId.Second}`).textContent, ListLabel.Edit);
      assert.deepEqual(harness.unexpected, []);
    });

    it('changes nothing on screen when a row action is answered after a campaign switch', async () => {
      const { Vera } = BRAIN_SUITE.Person;
      const server = createBrainServer();
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First })],
        review: [],
        pending: Count.One,
        needsReview: Count.None,
      });
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.Second, characterId: Vera.characterId, characterName: Vera.name })],
        review: [],
        pending: Count.One,
        needsReview: Count.None,
        campaignId: Second,
      });
      const gate = server.hold((record) => {
        return record.method === BRAIN_SUITE.Http.Post && APP_SUITE.Route.Accept.test(record.path);
      });
      const harness = await openBrainApp({ server, secondCampaign: true });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      await press(drawerEl, `${ListId.AcceptPrefix}${ProposalId.First}`);
      await waitUntil(() => listPosts(harness, APP_SUITE.Route.Accept).length === Count.One);
      await harness.app.selectCampaign(Second);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.Second) !== null);
      await waitUntil(() => listsAreLoaded(harness));
      await settleApp();
      const requestsBefore = harness.requests.length;
      const pillBefore = readPillText(harness);

      gate.resolve();
      await settleApp();
      await settleApp();
      assert.equal(harness.requests.length, requestsBefore);
      assert.equal(readPillText(harness), pillBefore);
      assert.equal(readPillText(harness), BRAIN_SUITE.Lists.Text.PillOne);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.One));
      assert.notEqual(proposalCard(drawerEl, ProposalId.Second), null);
      assert.equal(proposalCard(drawerEl, ProposalId.First), null);
      assert.deepEqual(harness.unexpected, []);
    });

    const { Refresh } = BRAIN_SUITE.Lists;

    /**
     * @param {ReturnType<typeof createBrainServer>} server
     * @param {Array<object>} rows
     * @returns {void}
     */
    function serveSlicedProposals(server, rows) {
      const baseRoute = server.route;
      server.route = async (record) => {
        if (!APP_SUITE.Route.Proposals.test(record.path)) {
          return await baseRoute(record);
        }
        const offset = Number(record.search.get(BRAIN_SUITE.Query.After) ?? Count.None);
        const end = offset + Number(record.search.get(BRAIN_SUITE.Query.Limit));
        return jsonAnswer(buildCastPage(rows.slice(offset, end), {
          total: rows.length,
          nextCursor: end < rows.length ? String(end) : null,
        }));
      };
    }

    it('waits the frozen pause before it reads the brain again', () => {
      assert.equal(WorldsApp.BrainRefreshDebounceMs, Refresh.DebounceMs);
    });

    it('sends one refresh for a finished character, a done event and the end of the stream in one step: one request for status, characters and each list', async () => {
      const server = createBrainServer();
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Waiting], [Frost.name, APP_SUITE.Step.Waiting]]);

      stream.emit(BRAIN_SUITE.SseEvent.CharacterDone, APP_SUITE.Data.LizeDone);
      stream.emit(BRAIN_SUITE.SseEvent.Done, APP_SUITE.Data.Done);
      stream.end();
      await waitForRefresh(harness, Count.Three);
      await waitUntil(() => readById(drawerOf(harness), BRAIN_SUITE.Id.RunAll) !== null);
      await settleApp();
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, Count.Three);
      for (const route of [APP_SUITE.Route.Characters, APP_SUITE.Route.Proposals, APP_SUITE.Route.Review]) {
        assert.equal(listRequests(harness, route).length, Count.Two);
      }
      assert.deepEqual(harness.unexpected, []);
    });

    it('asks the refresh for as many rows as are on screen, keeps every row and shows Refreshing... in both headings until the answer lands', async () => {
      const server = createBrainServer();
      server.proposals[First] = {
        [firstKey]: buildCastPage(
          [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
          { total: Count.Three, nextCursor: Cursor.Proposals },
        ),
      };
      server.review[First] = { [firstKey]: buildCastPage([buildEntry()], { total: Count.One }) };
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Three, needsReview: Count.One });
      const harness = await openBrainApp({ server, withTurn: true });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      const gate = server.hold((record) => APP_SUITE.Route.Status.test(record.path));
      await changeTurn(harness, server, APP_SUITE.Change.Edit);
      await waitUntil(() => {
        return listRequests(harness, APP_SUITE.Route.Status).length === Count.Three
          && [APP_SUITE.Route.Characters, APP_SUITE.Route.Proposals, APP_SUITE.Route.Review]
            .every((route) => listRequests(harness, route).length === Count.Two);
      });
      /**
       * @param {RegExp} route
       * @returns {string | null}
       */
      const lastLimit = (route) => listRequests(harness, route).at(-Count.One).search.get(BRAIN_SUITE.Query.Limit);
      assert.equal(lastLimit(APP_SUITE.Route.Proposals), String(Count.Two));
      assert.equal(lastLimit(APP_SUITE.Route.Review), APP_SUITE.Limit);
      assert.equal(lastLimit(APP_SUITE.Route.Characters), APP_SUITE.Limit);
      assert.deepEqual(readRefreshingTexts(drawerEl), [ListText.Refreshing, ListText.Refreshing]);
      assert.notEqual(proposalCard(drawerEl, ProposalId.First), null);
      assert.notEqual(proposalCard(drawerEl, ProposalId.Second), null);
      assert.notEqual(reviewCard(drawerEl, EntryId.Current), null);
      assert.equal(
        readById(drawerEl, ListId.ProposalsHeading).textContent,
        `${formatHeading(ListText.WaitingTitle, Count.Three)}${ListText.Refreshing}`,
      );

      gate.resolve();
      await waitUntil(() => readRefreshingTexts(drawerEl).length === Count.None);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.Three));
      assert.equal(readById(drawerEl, ListId.ReviewHeading).textContent, formatHeading(ListText.ReviewTitle, Count.One));
      assert.notEqual(proposalCard(drawerEl, ProposalId.Second), null);
      assert.notEqual(reviewCard(drawerEl, EntryId.Current), null);
      assert.equal(readById(drawerEl, ListId.ProposalsShow), null);
      assert.equal(readById(drawerEl, ListId.ReviewShow), null);
      assert.deepEqual(harness.unexpected, []);
    });

    it('reads rows on screen beyond what one request allows with requests of 50 and then the rest, following the cursor', async () => {
      const rows = buildProposalsOf(
        [...Array(Refresh.BigCount).keys()].map((index) => `${Refresh.ProposalIdPrefix}${index}`),
      );
      const server = createBrainServer();
      server.status[First] = buildStatus({ covered: Count.Two, pending: Refresh.BigCount });
      serveSlicedProposals(server, rows);
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      await press(drawerEl, ListId.ProposalsMore);
      await waitUntil(() => readBlockCardIds(drawerEl, ListId.ProposalsHeading).length === Refresh.BigCount - Count.One);
      await waitForRefresh(harness, Count.Three);
      await press(drawerEl, ListId.ProposalsMore);
      await waitUntil(() => readBlockCardIds(drawerEl, ListId.ProposalsHeading).length === Refresh.BigCount);
      await waitForRefresh(harness, Count.Four);

      const lastRequests = listRequests(harness, APP_SUITE.Route.Proposals).slice(-Count.Two);
      assert.deepEqual(
        lastRequests.map((record) => record.search.get(BRAIN_SUITE.Query.Limit)),
        [Refresh.RequestLimit, Refresh.RestLimit],
      );
      assert.deepEqual(
        lastRequests.map((record) => record.search.get(BRAIN_SUITE.Query.After)),
        [null, Refresh.SecondCursor],
      );
      assert.equal(readBlockCardIds(drawerEl, ListId.ProposalsHeading).length, Refresh.BigCount);
      assert.equal(readById(drawerEl, ListId.ProposalsShow), null);
      assert.deepEqual(harness.unexpected, []);
    });

    it('lowers the heading, Showing X of Y and the tab pill at once after a row action, before the refresh answers', async () => {
      const server = createBrainServer();
      server.proposals[First] = {
        [firstKey]: buildCastPage(
          [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
          { total: Count.Three, nextCursor: Cursor.Proposals },
        ),
      };
      server.review[First] = { [firstKey]: buildCastPage([buildEntry()], { total: Count.One }) };
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Three, needsReview: Count.One });
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      const gate = server.hold((record) => APP_SUITE.Route.Status.test(record.path));
      await press(drawerEl, `${ListId.AcceptPrefix}${ProposalId.First}`);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.First) === null);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Status).length === Count.Three);
      assert.equal(
        readById(drawerEl, ListId.ProposalsHeading).textContent.startsWith(formatHeading(ListText.WaitingTitle, Count.Two)),
        true,
      );
      assert.deepEqual(readBlockShowing(drawerEl, ListId.ProposalsHeading), [ListText.ShowingOneOfTwo]);
      assert.equal(readPillText(harness), BRAIN_SUITE.Text.PillThree);

      gate.resolve();
      await waitUntil(() => readRefreshingTexts(drawerEl).length === Count.None);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.Two));
      assert.deepEqual(readBlockShowing(drawerEl, ListId.ProposalsHeading), [ListText.ShowingOneOfTwo]);
      assert.equal(readPillText(harness), BRAIN_SUITE.Text.PillThree);
      assert.equal(readById(drawerEl, ListId.ProposalsShow), null);
      assert.deepEqual(harness.unexpected, []);
    });

    it('drops a refresh answer that is held back when an Accept succeeds: the accepted row does not come back and no change is held', async () => {
      const server = createBrainServer();
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
        review: [],
        pending: Count.Two,
        needsReview: Count.None,
      });
      const harness = await openBrainApp({ server, withTurn: true });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      const gate = server.hold((record) => APP_SUITE.Route.Proposals.test(record.path));
      await changeTurn(harness, server, APP_SUITE.Change.Edit);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Proposals).length === Count.Two);

      await press(drawerEl, `${ListId.AcceptPrefix}${ProposalId.First}`);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.First) === null);
      await waitForRefresh(harness, Count.Four);
      gate.resolve();
      await settleApp();
      await settleApp();
      assert.equal(proposalCard(drawerEl, ProposalId.First), null);
      assert.notEqual(proposalCard(drawerEl, ProposalId.Second), null);
      assert.equal(readById(drawerEl, ListId.ProposalsShow), null);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.One));
      assert.deepEqual(readRefreshingTexts(drawerEl), []);
      assert.deepEqual(harness.unexpected, []);
    });

    it('lowers both headings and the tab pill by two at once when an accepted change takes a needs-review row with it', async () => {
      const server = createBrainServer();
      serveLists(server, {
        proposals: [
          buildProposal({
            id: ProposalId.First,
            action: BRAIN_SUITE.Lists.Action.Replace,
            entryId: EntryId.Current,
            currentText: ListText.CurrentText,
            text: ListText.ReplaceText,
          }),
        ],
        review: [buildEntry(), buildEntry({ id: EntryId.Retired, state: State.Retired })],
        pending: Count.One,
        needsReview: Count.Two,
      });
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      assert.equal(readPillText(harness), BRAIN_SUITE.Text.PillThree);
      const gate = server.hold((record) => APP_SUITE.Route.Status.test(record.path));
      await press(drawerEl, `${ListId.AcceptPrefix}${ProposalId.First}`);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.First) === null && reviewCard(drawerEl, EntryId.Current) === null);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Status).length === Count.Three);
      assert.equal(
        readById(drawerEl, ListId.ProposalsHeading).textContent.startsWith(formatHeading(ListText.WaitingTitle, Count.None)),
        true,
      );
      assert.equal(
        readById(drawerEl, ListId.ReviewHeading).textContent.startsWith(formatHeading(ListText.ReviewTitle, Count.One)),
        true,
      );
      assert.equal(readPillText(harness), ListText.PillOne);
      assert.deepEqual(readBlockShowing(drawerEl, ListId.ReviewHeading), [ListText.ShowingOneOfOne]);

      gate.resolve();
      await waitUntil(() => readRefreshingTexts(drawerEl).length === Count.None);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.None));
      assert.equal(readById(drawerEl, ListId.ReviewHeading).textContent, formatHeading(ListText.ReviewTitle, Count.One));
      assert.equal(readPillText(harness), ListText.PillOne);
      assert.notEqual(reviewCard(drawerEl, EntryId.Retired), null);
      assert.equal(readById(drawerEl, ListId.ReviewShow), null);
      assert.deepEqual(harness.unexpected, []);
    });

    it('brings the proposals of a finished character as a held change during a round, and the Round block shows its loading line at the round end until the refresh lands', async () => {
      const server = createBrainServer();
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Waiting], [Frost.name, APP_SUITE.Step.Waiting]]);

      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
        review: [],
        pending: Count.Two,
        needsReview: Count.None,
      });
      stream.emit(BRAIN_SUITE.SseEvent.CharacterDone, APP_SUITE.Data.LizeDone);
      await waitUntil(() => readById(drawerEl, ListId.ProposalsShow) !== null);
      await waitForRefresh(harness, Count.Three);
      assert.deepEqual(readBlockCardIds(drawerEl, ListId.ProposalsHeading), []);
      assert.deepEqual(readBlockLines(drawerEl, ListId.ProposalsHeading), []);
      assert.deepEqual(readBlockMetas(drawerEl, ListId.ProposalsHeading), [ListText.ListChanged]);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.Two));

      const gate = server.hold((record) => APP_SUITE.Route.Status.test(record.path));
      stream.emit(BRAIN_SUITE.SseEvent.Done, APP_SUITE.Data.Done);
      stream.end();
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Status).length === Count.Four);
      assert.equal(listMetaTexts(drawerEl).includes(BRAIN_SUITE.Text.Loading), true);
      assert.equal(readById(drawerEl, BRAIN_SUITE.Id.RunAll), null);
      assert.notEqual(readById(drawerEl, ListId.ProposalsShow), null);

      gate.resolve();
      await waitUntil(() => readById(drawerEl, BRAIN_SUITE.Id.RunAll) !== null);
      assert.equal(listMetaTexts(drawerEl).includes(BRAIN_SUITE.Text.Loading), false);
      await press(drawerEl, ListId.ProposalsShow);
      assert.deepEqual(
        readBlockCardIds(drawerEl, ListId.ProposalsHeading),
        toProposalCardIds([ProposalId.First, ProposalId.Second]),
      );
      assert.deepEqual(harness.unexpected, []);
    });

    it('reads only the status at the round end while another tab is selected: one status request, no characters or list request, and the pill follows', async () => {
      const server = createBrainServer();
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const harness = await openBrainApp({ server });
      await showBrainLists(harness);
      const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
      stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
      await expectLines(harness, [[Lize.name, APP_SUITE.Step.Waiting], [Frost.name, APP_SUITE.Step.Waiting]]);
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Other);
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
        review: [buildEntry()],
        pending: Count.Two,
        needsReview: Count.One,
      });

      stream.emit(BRAIN_SUITE.SseEvent.CharacterDone, APP_SUITE.Data.LizeDone);
      stream.emit(BRAIN_SUITE.SseEvent.Done, APP_SUITE.Data.Done);
      stream.end();
      await waitUntil(() => readPillText(harness) === BRAIN_SUITE.Text.PillThree);
      await waitUntil(() => stream.released);
      await settleApp();
      await settleApp();
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, Count.Three);
      for (const route of [APP_SUITE.Route.Characters, APP_SUITE.Route.Proposals, APP_SUITE.Route.Review]) {
        assert.equal(listRequests(harness, route).length, Count.One);
      }
      assert.deepEqual(harness.unexpected, []);
    });

    it('keeps the rows of an open summaries list through a refresh with its toggle busy, and shows the new rows when they arrive', async () => {
      const { Lize, Frost } = BRAIN_SUITE.Person;
      const server = createBrainServer();
      const harness = await openBrainApp({ server, withTurn: true });
      await showBrainTab(harness, [Lize.name, Frost.name]);
      const toggleId = `${BRAIN_SUITE.Id.SummariesPrefix}${Lize.characterId}`;
      /**
       * @returns {Array<string>}
       * @throws {TypeError}
       */
      const readSummaryTexts = () => {
        return drawerOf(harness).querySelectorAll(BRAIN_SUITE.Selector.SummaryText).map((node) => node.textContent);
      };
      await readById(drawerOf(harness), toggleId).dispatchEvent(BRAIN_SUITE.Event.Click);
      await waitUntil(() => readSummaryTexts().length === Count.One);
      server.summaries[First][Lize.characterId][firstKey] = buildCastPage(
        [buildSummary({ text: BRAIN_SUITE.Text.FreshText })],
        { total: Count.Three },
      );
      const gate = server.hold((record) => APP_SUITE.Route.Summaries.test(record.path));

      await changeTurn(harness, server, APP_SUITE.Change.Edit);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Summaries).length === Count.Two);
      assert.deepEqual(readSummaryTexts(), [BRAIN_SUITE.Text.FirstText]);
      assert.equal(readCardMetas(drawerOf(harness), Lize.characterId).includes(BRAIN_SUITE.Text.LoadingSummaries), false);
      const busyToggle = readById(drawerOf(harness), toggleId);
      assert.equal(busyToggle.classList.contains(BRAIN_SUITE.Class.Loading), true);
      assert.equal(busyToggle.disabled, true);
      assert.equal(busyToggle.getAttribute(BRAIN_SUITE.Attribute.Expanded), BRAIN_SUITE.Attribute.True);

      gate.resolve();
      await waitUntil(() => readSummaryTexts().join() === BRAIN_SUITE.Text.FreshText);
      assert.equal(readById(drawerOf(harness), toggleId).classList.contains(BRAIN_SUITE.Class.Loading), false);
      assert.equal(readById(drawerOf(harness), toggleId).disabled, false);
      assert.deepEqual(harness.unexpected, []);
    });

    it('shows the first page of both lists and no held change when the Brain tab is opened again while a change is held', async () => {
      const server = createBrainServer();
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First })],
        review: [],
        pending: Count.One,
        needsReview: Count.None,
      });
      const harness = await openBrainApp({ server, withTurn: true });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
        review: [],
        pending: Count.Two,
        needsReview: Count.None,
      });
      await changeTurn(harness, server, APP_SUITE.Change.Edit);
      await waitUntil(() => readById(drawerEl, ListId.ProposalsShow) !== null);
      assert.equal(proposalCard(drawerEl, ProposalId.Second), null);

      await openDrawerTab(harness, BRAIN_SUITE.Tab.Other);
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Id);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.Second) !== null);
      assert.equal(readById(drawerEl, ListId.ProposalsShow), null);
      assert.equal(readById(drawerEl, ListId.ReviewShow), null);
      assert.deepEqual(
        readBlockCardIds(drawerEl, ListId.ProposalsHeading),
        toProposalCardIds([ProposalId.First, ProposalId.Second]),
      );
      assert.deepEqual(harness.unexpected, []);
    });

    it('adds the page of a Load more while a change is held, drops the held change with it, and follows it with one refresh', async () => {
      const server = createBrainServer();
      const original = buildCastPage(
        [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
        { total: Count.Three, nextCursor: Cursor.Proposals },
      );
      const reordered = buildCastPage(
        [buildProposal({ id: ProposalId.Second }), buildProposal({ id: ProposalId.First })],
        { total: Count.Three, nextCursor: Cursor.Proposals },
      );
      server.proposals[First] = {
        [firstKey]: original,
        [Cursor.Proposals]: buildCastPage([buildProposal({ id: ProposalId.Third })], { total: Count.Three }),
      };
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Three });
      const harness = await openBrainApp({ server, withTurn: true });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      server.proposals[First][firstKey] = reordered;
      await changeTurn(harness, server, APP_SUITE.Change.Edit);
      await waitUntil(() => readById(drawerEl, ListId.ProposalsShow) !== null);
      await waitForRefresh(harness, Count.Three);
      assert.deepEqual(
        readBlockCardIds(drawerEl, ListId.ProposalsHeading),
        toProposalCardIds([ProposalId.First, ProposalId.Second]),
      );

      server.proposals[First][firstKey] = original;
      const gate = server.hold((record) => APP_SUITE.Route.Status.test(record.path));
      await press(drawerEl, ListId.ProposalsMore);
      await waitUntil(() => proposalCard(drawerEl, ProposalId.Third) !== null);
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Status).length === Count.Four);
      assert.equal(readById(drawerEl, ListId.ProposalsShow), null);
      assert.deepEqual(
        readBlockCardIds(drawerEl, ListId.ProposalsHeading),
        toProposalCardIds([ProposalId.First, ProposalId.Second, ProposalId.Third]),
      );
      assert.deepEqual(readBlockShowing(drawerEl, ListId.ProposalsHeading), [ListText.ShowingThreeOfThree]);

      gate.resolve();
      await waitForRefresh(harness, Count.Four);
      await settleApp();
      assert.equal(listRequests(harness, APP_SUITE.Route.Status).length, Count.Four);
      assert.equal(readById(drawerEl, ListId.ProposalsShow), null);
      assert.deepEqual(
        listRequests(harness, APP_SUITE.Route.Proposals).map((record) => record.search.get(BRAIN_SUITE.Query.After)),
        [null, null, Cursor.Proposals, null, Cursor.Proposals],
      );
      assert.deepEqual(harness.unexpected, []);
    });

    it('shows the error line of a failed refresh and leaves both lists as they were', async () => {
      const server = createBrainServer();
      serveLists(server, {
        proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
        review: [buildEntry()],
        pending: Count.Two,
        needsReview: Count.One,
      });
      const harness = await openBrainApp({ server, withTurn: true });
      await showBrainLists(harness);
      const drawerEl = drawerOf(harness);
      server.statusFailure = APP_SUITE.Lists.StatusFailure;
      await changeTurn(harness, server, APP_SUITE.Change.Edit);
      await waitUntil(() => drawerEl.querySelector(BRAIN_SUITE.Selector.Alert) !== null);
      await waitUntil(() => readRefreshingTexts(drawerEl).length === Count.None);
      assert.equal(drawerEl.querySelector(BRAIN_SUITE.Selector.Alert).textContent, BRAIN_SUITE.Text.Down);
      assert.deepEqual(
        readBlockCardIds(drawerEl, ListId.ProposalsHeading),
        toProposalCardIds([ProposalId.First, ProposalId.Second]),
      );
      assert.deepEqual(readBlockCardIds(drawerEl, ListId.ReviewHeading), [`${ListId.ReviewPrefix}${EntryId.Current}`]);
      assert.equal(readById(drawerEl, ListId.ProposalsHeading).textContent, formatHeading(ListText.WaitingTitle, Count.Two));
      assert.equal(readById(drawerEl, ListId.ReviewHeading).textContent, formatHeading(ListText.ReviewTitle, Count.One));
      assert.equal(readById(drawerEl, ListId.ProposalsShow), null);
      assert.equal(readById(drawerEl, ListId.ReviewShow), null);
    });

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {number} waiting
     * @param {string} [label]
     * @returns {void}
     * @throws {TypeError}
     */
    function expectNotice(harness, waiting, label) {
      const banner = harness.shell.querySelector(BRAIN_SUITE.Notice.Banner);
      const text = harness.shell.querySelector(BRAIN_SUITE.Notice.BannerText);
      assert.equal(banner.classList.contains(BRAIN_SUITE.Notice.HiddenClass), waiting === Count.None, label);
      assert.equal(text.textContent, BRAIN_SUITE.Notice.TextByCount[waiting], label);
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {{pending: number, needsReview: number}} counts
     * @param {string} label
     * @returns {void}
     * @throws {TypeError}
     */
    function expectNoticeAgrees(harness, { pending, needsReview }, label) {
      const drawerEl = drawerOf(harness);
      expectNotice(harness, pending + needsReview, label);
      assert.equal(readPillText(harness), String(pending + needsReview), label);
      assert.equal(
        readById(drawerEl, ListId.ProposalsHeading).textContent.startsWith(formatHeading(ListText.WaitingTitle, pending)),
        true,
        label,
      );
      assert.equal(
        readById(drawerEl, ListId.ReviewHeading).textContent.startsWith(formatHeading(ListText.ReviewTitle, needsReview)),
        true,
        label,
      );
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @returns {object}
     * @throws {TypeError}
     */
    function readGlobalBanner(harness) {
      return harness.shell.querySelector(PolishConstants.Id.GlobalBanner);
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {RegExp} route
     * @param {string} campaignId
     * @returns {Array<object>}
     */
    function listCampaignRequests(harness, route, campaignId) {
      const prefix = `${APP_SUITE.CampaignPathPrefix}${campaignId}`;
      return listRequests(harness, route).filter((record) => record.path.startsWith(prefix));
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @returns {{status: number, characters: number, proposals: number, review: number}}
     */
    function countBrainRequests(harness) {
      return {
        status: listRequests(harness, APP_SUITE.Route.Status).length,
        characters: listRequests(harness, APP_SUITE.Route.Characters).length,
        proposals: listRequests(harness, APP_SUITE.Route.Proposals).length,
        review: listRequests(harness, APP_SUITE.Route.Review).length,
      };
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @param {{status: number, characters: number, proposals: number, review: number}} before
     * @param {string} label
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function expectOneStatusRead(harness, before, label) {
      await waitUntil(() => listRequests(harness, APP_SUITE.Route.Status).length === before.status + Count.One);
      await settleApp();
      await settleApp();
      assert.deepEqual(countBrainRequests(harness), { ...before, status: before.status + Count.One }, label);
      expectNotice(harness, Count.Three, label);
      assert.deepEqual(harness.unexpected, [], label);
    }

    /**
     * @returns {Promise<{server: ReturnType<typeof createBrainServer>, harness: ReturnType<typeof createBrowserHarness>}>}
     * @throws {Error}
     */
    async function openTriggerApp() {
      const server = createBrainServer();
      const entries = createEntryServer({ entries: buildStandardEntries() });
      const harness = createBrowserHarness({
        castItems: [buildCharacter()],
        campaignPatchHandler: (request) => jsonAnswer({ ...BrowserCampaign, ...request.body }),
        turnsByCampaign: { [First]: [APP_SUITE.UserTurn, APP_SUITE.Turn], [Second]: [] },
        routeOverride: async (record) => {
          if (LorebookSuite.RoutePattern.test(record.path)) {
            return await entries.handle(record);
          }
          if (record.method === BRAIN_SUITE.Http.Delete && record.path === APP_SUITE.Notice.Path.FirstCharacter) {
            return jsonAnswer(APP_SUITE.Lists.ActionAnswer);
          }
          return await server.route(record);
        },
      });
      await harness.app.init();
      return { server, harness };
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function fireEntryAction(harness) {
      await findButton(drawerOf(harness), APP_SUITE.Label.Edit).dispatchEvent(BRAIN_SUITE.Event.Click);
      const modalHarness = { modalRoot: harness.shell.querySelector(APP_SUITE.Selector.ModalRoot) };
      await openLorebook(modalHarness);
      await clickLorebook(modalHarness, LorebookSuite.Id.Add);
      const kindSelect = lorebookById(modalHarness, LorebookSuite.Id.Kind);
      kindSelect.value = LorebookSuite.Kind.Want;
      await kindSelect.dispatchEvent(LorebookSuite.Event.Change);
      await typeIntoLorebook(modalHarness, LorebookSuite.Id.Text, LorebookSuite.Text.Added);
      await clickLorebook(modalHarness, LorebookSuite.Id.Save);
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function fireCharacterSave(harness) {
      const modalRoot = harness.shell.querySelector(APP_SUITE.Selector.ModalRoot);
      await findButton(drawerOf(harness), APP_SUITE.Notice.Label.AddCharacter).dispatchEvent(BRAIN_SUITE.Event.Click);
      const nameInput = modalRoot.querySelector(APP_SUITE.Notice.Selector.CharacterName);
      nameInput.value = APP_SUITE.Notice.Typed.CharacterName;
      await nameInput.dispatchEvent(BRAIN_SUITE.Event.Input);
      const modelInput = modalRoot.querySelector(APP_SUITE.Notice.Selector.CharacterModel);
      modelInput.value = APP_SUITE.Notice.Typed.CharacterModel;
      await modelInput.dispatchEvent(BRAIN_SUITE.Event.Input);
      await modalRoot.querySelector(APP_SUITE.Notice.Selector.Form).dispatchEvent(BRAIN_SUITE.Event.Submit);
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function fireCharacterDelete(harness) {
      const modalRoot = harness.shell.querySelector(APP_SUITE.Selector.ModalRoot);
      await findButton(drawerOf(harness), APP_SUITE.Label.Delete).dispatchEvent(BRAIN_SUITE.Event.Click);
      await findButton(modalRoot, APP_SUITE.Notice.Label.DeleteCharacter).dispatchEvent(BRAIN_SUITE.Event.Click);
    }

    /**
     * @param {ReturnType<typeof createBrowserHarness>} harness
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function fireCampaignSave(harness) {
      const modalRoot = harness.shell.querySelector(APP_SUITE.Selector.ModalRoot);
      await harness.shell.querySelector(APP_SUITE.Notice.Selector.EditCampaign).dispatchEvent(BRAIN_SUITE.Event.Click);
      await modalRoot.querySelector(APP_SUITE.Notice.Selector.Form).dispatchEvent(BRAIN_SUITE.Event.Submit);
    }

    const TriggerCases = Object.freeze([
      Object.freeze({ name: 'a card window entry action', tab: BRAIN_SUITE.Tab.Cast, fire: fireEntryAction, change: null }),
      Object.freeze({ name: 'a character save', tab: BRAIN_SUITE.Tab.Cast, fire: fireCharacterSave, change: null }),
      Object.freeze({ name: 'a character delete', tab: BRAIN_SUITE.Tab.Cast, fire: fireCharacterDelete, change: null }),
      Object.freeze({ name: 'a Campaign window save', tab: BRAIN_SUITE.Tab.Other, fire: fireCampaignSave, change: null }),
      Object.freeze({ name: 'a turn edit', tab: BRAIN_SUITE.Tab.Other, fire: changeTurn, change: APP_SUITE.Change.Edit }),
      Object.freeze({ name: 'a turn delete', tab: BRAIN_SUITE.Tab.Other, fire: changeTurn, change: APP_SUITE.Change.Delete }),
      Object.freeze({ name: 'a regenerate', tab: BRAIN_SUITE.Tab.Other, fire: changeTurn, change: APP_SUITE.Change.Regenerate }),
    ]);

    const RoundCases = Object.freeze([
      Object.freeze({
        name: 'a finished character',
        emits: Object.freeze([
          Object.freeze({ event: BRAIN_SUITE.SseEvent.CharacterDone, data: APP_SUITE.Data.LizeDone }),
        ]),
        ends: false,
      }),
      Object.freeze({
        name: 'the done event',
        emits: Object.freeze([Object.freeze({ event: BRAIN_SUITE.SseEvent.Done, data: APP_SUITE.Data.Done })]),
        ends: false,
      }),
      Object.freeze({
        name: 'a finished character, the done event and the end of the stream in one step',
        emits: Object.freeze([
          Object.freeze({ event: BRAIN_SUITE.SseEvent.CharacterDone, data: APP_SUITE.Data.LizeDone }),
          Object.freeze({ event: BRAIN_SUITE.SseEvent.Done, data: APP_SUITE.Data.Done }),
        ]),
        ends: true,
      }),
    ]);

    const LoadCases = Object.freeze([
      Object.freeze({ name: 'Brain selected', isBrainSelected: true }),
      Object.freeze({ name: 'another tab selected', isBrainSelected: false }),
    ]);

    it('hides the notice at zero, says one entry at one, and adds proposals and entries to review together', async () => {
      for (const noticeCase of BRAIN_SUITE.Notice.Cases) {
        const server = createBrainServer();
        server.status[First] = buildStatus({
          covered: Count.Two,
          pending: noticeCase.pending,
          needsReview: noticeCase.needsReview,
        });
        const harness = await openBrainApp({ server });
        expectNotice(harness, noticeCase.pending + noticeCase.needsReview, noticeCase.name);
        assert.deepEqual(harness.unexpected, [], noticeCase.name);
      }
    });

    it('keeps the notice, the tab pill and both headings on one number after each row action, at once and after the refresh', async () => {
      for (const actionCase of ActionCases) {
        const server = createBrainServer();
        serveLists(server, {
          proposals: [buildProposal({ id: ProposalId.First }), buildProposal({ id: ProposalId.Second })],
          review: [buildEntry(), buildEntry({ id: EntryId.Retired, state: State.Retired })],
          pending: Count.Two,
          needsReview: Count.Two,
        });
        const harness = await openBrainApp({ server });
        await showBrainLists(harness);
        expectNoticeAgrees(harness, { pending: Count.Two, needsReview: Count.Two }, actionCase.name);
        const drawerEl = drawerOf(harness);
        const buttonId = `${actionCase.buttonPrefix}${actionCase.rowId}`;
        await press(drawerEl, buttonId);
        await waitUntil(() => readById(drawerEl, buttonId) === null);
        expectNoticeAgrees(harness, actionCase, actionCase.name);
        await waitForRefresh(harness, Count.Three);
        await settleApp();
        expectNoticeAgrees(harness, actionCase, actionCase.name);
        assert.deepEqual(harness.unexpected, [], actionCase.name);
      }
    });

    it('takes the operator to the Brain tab with Review, from a closed drawer and from the drawer open on another tab, with focus on the tab', async () => {
      for (const reviewCase of APP_SUITE.Notice.ReviewCases) {
        const server = createBrainServer();
        serveLists(server, {
          proposals: [buildProposal({ id: ProposalId.First })],
          review: [buildEntry()],
          pending: Count.One,
          needsReview: Count.One,
        });
        const harness = await openBrainApp({ server });
        if (reviewCase.isOpen) {
          await harness.shell.querySelector(BRAIN_SUITE.Selector.DrawerToggle).dispatchEvent(BRAIN_SUITE.Event.Click);
        }
        await openDrawerTab(harness, reviewCase.tab);
        assert.equal(drawerOf(harness).classList.contains(BRAIN_SUITE.Class.Open), reviewCase.isOpen, reviewCase.name);
        const before = countBrainRequests(harness);

        await harness.shell.querySelector(BRAIN_SUITE.Notice.Review).dispatchEvent(BRAIN_SUITE.Event.Click);
        await waitUntil(() => listsAreLoaded(harness));
        await settleApp();
        const brainTab = readById(drawerOf(harness), BRAIN_SUITE.Id.BrainTab);
        assert.equal(drawerOf(harness).classList.contains(BRAIN_SUITE.Class.Open), true, reviewCase.name);
        assert.equal(brainTab.getAttribute(BRAIN_SUITE.Attribute.Selected), BRAIN_SUITE.Attribute.True, reviewCase.name);
        assert.deepEqual(
          countBrainRequests(harness),
          {
            status: before.status + Count.One,
            characters: before.characters + Count.One,
            proposals: before.proposals + Count.One,
            review: before.review + Count.One,
          },
          reviewCase.name,
        );
        assert.equal(harness.documentRef.activeElement, brainTab, reviewCase.name);
        assert.deepEqual(harness.unexpected, [], reviewCase.name);
      }
    });

    it('reads the status once at a campaign load with Brain selected and once with another tab selected, with no characters or list request on another tab', async () => {
      const { Lize, Frost, Vera } = BRAIN_SUITE.Person;
      for (const loadCase of LoadCases) {
        const server = createBrainServer();
        const harness = await openBrainApp({ server, secondCampaign: true });
        if (loadCase.isBrainSelected) {
          await showBrainTab(harness, [Lize.name, Frost.name]);
        }
        await harness.app.selectCampaign(Second);
        if (loadCase.isBrainSelected) {
          await waitUntil(() => readCardNames(drawerOf(harness)).join() === Vera.name);
        }
        await settleApp();
        await settleApp();
        const listReads = loadCase.isBrainSelected ? Count.One : Count.None;
        assert.equal(listCampaignRequests(harness, APP_SUITE.Route.Status, Second).length, Count.One, loadCase.name);
        assert.equal(listCampaignRequests(harness, APP_SUITE.Route.Characters, Second).length, listReads, loadCase.name);
        assert.equal(listCampaignRequests(harness, APP_SUITE.Route.Proposals, Second).length, listReads, loadCase.name);
        assert.equal(listCampaignRequests(harness, APP_SUITE.Route.Review, Second).length, listReads, loadCase.name);
        assert.deepEqual(harness.unexpected, [], loadCase.name);
      }
    });

    it('hides the notice at once on a campaign switch, keeps it hidden while the new status is held, and shows the new count when it lands', async () => {
      const server = createBrainServer();
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Two, needsReview: Count.One });
      server.status[Second] = buildStatus({ covered: Count.One, pending: Count.One });
      const harness = await openBrainApp({ server, secondCampaign: true });
      expectNotice(harness, Count.Three);
      const gate = server.hold((record) => APP_SUITE.Route.Status.test(record.path) && record.path.includes(Second));

      const switching = harness.app.selectCampaign(Second);
      expectNotice(harness, Count.None);
      await waitUntil(() => listCampaignRequests(harness, APP_SUITE.Route.Status, Second).length === Count.One);
      expectNotice(harness, Count.None);

      gate.resolve();
      await switching;
      expectNotice(harness, Count.One);
      assert.deepEqual(harness.unexpected, []);
    });

    it('leaves the notice hidden and shows the message in the global banner when the status read at the load fails, without marking the scene cast failed', async () => {
      const server = createBrainServer();
      server.statusFailure = APP_SUITE.Lists.StatusFailure;
      const harness = await openBrainApp({ server });
      expectNotice(harness, Count.None);
      assert.equal(readBannerText(harness), BRAIN_SUITE.Text.Down);
      assert.equal(readGlobalBanner(harness).classList.contains(BRAIN_SUITE.Class.Danger), true);
      assert.equal(drawerOf(harness).textContent.includes(PolishConstants.Message.CastFailed), false);
      assert.deepEqual(harness.unexpected, []);
    });

    it('drops a status answer of the first campaign that lands after a switch, and keeps the count of the second', async () => {
      const server = createBrainServer();
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Three });
      server.status[Second] = buildStatus({ covered: Count.One, pending: Count.One });
      const harness = await openBrainApp({ server, secondCampaign: true });
      expectNotice(harness, Count.Three);
      const gate = server.hold((record) => APP_SUITE.Route.Status.test(record.path) && record.path.includes(First));

      const reloading = harness.app.selectCampaign(First);
      await waitUntil(() => listCampaignRequests(harness, APP_SUITE.Route.Status, First).length === Count.Two);
      await harness.app.selectCampaign(Second);
      expectNotice(harness, Count.One);

      gate.resolve();
      await reloading;
      await settleApp();
      expectNotice(harness, Count.One);
      assert.deepEqual(harness.unexpected, []);
    });

    it('hides the notice for a solo campaign with no brain request, and shows the count of the ensemble again on the way back', async () => {
      const server = createBrainServer();
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Two, needsReview: Count.One });
      const baseRoute = server.route;
      const campaigns = [
        BrowserCampaign,
        { ...BrowserCampaign, id: Second, title: APP_SUITE.Notice.SoloTitle, campaignType: APP_SUITE.Notice.SoloType },
      ];
      server.route = async (record) => {
        if (record.method === BRAIN_SUITE.Http.Get && record.path === APP_SUITE.Notice.Path.Campaigns) {
          return jsonAnswer(buildPage(campaigns));
        }
        if (APP_SUITE.Notice.SoloEncounters.test(record.path)) {
          return jsonAnswer(buildPage([]));
        }
        return await baseRoute(record);
      };
      const harness = await openBrainApp({ server, secondCampaign: true });
      expectNotice(harness, Count.Three);
      const requestsBefore = harness.requests.length;

      await harness.app.selectCampaign(Second);
      await settleApp();
      expectNotice(harness, Count.None);
      assert.equal(
        harness.requests.slice(requestsBefore).some((record) => APP_SUITE.Route.Any.test(record.path)),
        false,
      );

      await harness.app.selectCampaign(First);
      await settleApp();
      expectNotice(harness, Count.Three);
      assert.deepEqual(harness.unexpected, []);
    });

    it('sends one status request and no list request after a card window entry action, a character save or delete, a Campaign window save, a turn edit or delete and a regenerate, while another tab is selected', async () => {
      for (const triggerCase of TriggerCases) {
        const { server, harness } = await openTriggerApp();
        await openDrawerTab(harness, triggerCase.tab);
        server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Two, needsReview: Count.One });
        const before = countBrainRequests(harness);

        await triggerCase.fire(harness, server, triggerCase.change);
        await expectOneStatusRead(harness, before, triggerCase.name);
      }
    });

    it('sends one status request and no list request for a finished character, the done event, and all of them in one step, while another tab is selected', async () => {
      const { Lize, Frost } = BRAIN_SUITE.Person;
      for (const roundCase of RoundCases) {
        const server = createBrainServer();
        const harness = await openBrainApp({ server });
        await showBrainLists(harness);
        const stream = await startRound(harness, server, BRAIN_SUITE.Id.RunAll);
        stream.emit(BRAIN_SUITE.SseEvent.Started, APP_SUITE.Data.Started);
        await expectLines(harness, [[Lize.name, APP_SUITE.Step.Waiting], [Frost.name, APP_SUITE.Step.Waiting]]);
        await openDrawerTab(harness, BRAIN_SUITE.Tab.Other);
        server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Two, needsReview: Count.One });
        const before = countBrainRequests(harness);

        for (const emitted of roundCase.emits) {
          stream.emit(emitted.event, emitted.data);
        }
        if (roundCase.ends) {
          stream.end();
        }
        await expectOneStatusRead(harness, before, roundCase.name);
      }
    });

    it('shows a failed status read on another tab in the global banner as a warning, and keeps the count in the notice', async () => {
      const server = createBrainServer();
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Two, needsReview: Count.One });
      const harness = await openBrainApp({ server, withTurn: true });
      expectNotice(harness, Count.Three);
      server.statusFailure = APP_SUITE.Lists.StatusFailure;

      await changeTurn(harness, server, APP_SUITE.Change.Edit);
      await waitUntil(() => readBannerText(harness) === BRAIN_SUITE.Text.Down);
      assert.equal(readGlobalBanner(harness).classList.contains(BRAIN_SUITE.Class.Warning), true);
      assert.equal(readGlobalBanner(harness).classList.contains(BRAIN_SUITE.Class.Danger), false);
      expectNotice(harness, Count.Three);
      assert.deepEqual(harness.unexpected, []);
    });

    it('keeps the notice through a global banner message and through a chat redraw after a turn is played', async () => {
      const server = createBrainServer();
      server.status[First] = buildStatus({ covered: Count.Two, pending: Count.Two, needsReview: Count.One });
      const baseRoute = server.route;
      let isSettingsDown = false;
      server.route = async (record) => {
        if (isSettingsDown && record.method === BRAIN_SUITE.Http.Get && record.path === APP_SUITE.Notice.Path.Settings) {
          return APP_SUITE.Notice.SettingsFailure;
        }
        return await baseRoute(record);
      };
      const harness = await openBrainApp({ server, withTurn: true });
      expectNotice(harness, Count.Three);

      isSettingsDown = true;
      await openDrawerTab(harness, BRAIN_SUITE.Tab.Settings);
      await waitUntil(() => readBannerText(harness) === APP_SUITE.Notice.SettingsFailure.body.error);
      expectNotice(harness, Count.Three);

      isSettingsDown = false;
      await changeTurn(harness, server, APP_SUITE.Change.Play);
      await settleApp();
      expectNotice(harness, Count.Three);
      assert.deepEqual(harness.unexpected, []);
    });
  });
});

const SoloUiSuite = Object.freeze({
  Empty: '',
  NewlinePair: '\n\n',
  CampaignType: Object.freeze({
    Ensemble: 'ensemble',
    Solo: 'solo',
    EnsembleLabel: 'Ensemble',
    SoloLabel: 'Solo',
  }),
  FieldKey: Object.freeze({
    CampaignType: 'campaignType',
    EncounterConfig: 'encounterConfig',
    RoleSuffix: '-role',
  }),
  Tab: Object.freeze({
    Scene: 'scene',
    Encounters: 'encounters',
    Glossary: 'glossary',
    Cast: 'cast',
    Memory: 'memory',
    Findings: 'findings',
    Brain: 'brain',
    Settings: 'settings',
  }),
  ExpectedTabs: Object.freeze({
    Solo: Object.freeze(['Scene', 'Encounters', 'Glossary', 'Cast', 'Settings']),
    Ensemble: Object.freeze(['Scene', 'Cast', 'Glossary', 'Memory', 'Findings', 'Brain', 'Settings']),
  }),
  Preset: Object.freeze({
    Hostile: 'Hostile',
    Friendly: 'Friendly',
    Attracted: 'Friendly + attracted to the player',
    Wary: 'Wary / guarded',
    Clear: 'Clear',
  }),
  Id: Object.freeze({
    ModalRoot: '#modal-root',
    ChatView: '#chat-view',
    ComposerBar: '#composer-bar',
    Drawer: '#inspector-drawer',
    Backdrop: '#drawer-backdrop',
    ComposerText: '#composer-text-input',
    FindingsBadge: '#findings-badge',
    SceneLocationInput: '#scene-location-input',
    CampaignTitleInput: '#campaign-title-input',
    CampaignTypeSelect: '#campaign-type-select',
    CampaignTypeBadge: '#campaign-type-badge',
    CampaignScribeInput: '#campaign-scribe-interval-input',
    CampaignForcedInput: '#campaign-forced-relation-input',
    CampaignForcedClear: '#campaign-forced-clear',
    CampaignForcedPresetZero: '#campaign-forced-preset-0',
    CampaignForcedPresetTwo: '#campaign-forced-preset-2',
    DrawerTabPrefix: '#drawer-tab-',
    GlossarySearchInput: '#glossary-search-input',
    GlossaryAddToggle: '#glossary-add-toggle',
    GlossaryAddForm: '#glossary-add-form',
    GlossaryAddTerm: '#glossary-add-term',
    GlossaryAddAliases: '#glossary-add-aliases',
    GlossaryAddDefinition: '#glossary-add-definition',
    GlossaryAddAlways: '#glossary-add-always',
    GlossaryLoadMore: '#glossary-load-more',
    GlossaryEditPrefix: '#glossary-edit-',
    GlossaryEditFormPrefix: '#glossary-edit-form-',
    GlossaryEditTermPrefix: '#glossary-edit-term-',
    GlossaryDeletePrefix: '#glossary-delete-',
    EncountersConfigForm: '#encounters-config-form',
    EncountersConfigSave: '#encounters-config-save',
    EncountersForcedInput: '#encounters-forced-relation',
    EncountersForcedPresetOne: '#encounters-forced-preset-1',
    EncountersPublicOdds: '#encounters-public-odds',
    EncountersPrivateOdds: '#encounters-private-odds',
    EncountersGroupMin: '#encounters-group-min',
    EncountersGroupMax: '#encounters-group-max',
    EncountersRegionNotes: '#encounters-region-notes',
    EncountersConfigCancel: '#encounters-config-cancel',
    EncountersAddRowSpecies: '#encounters-add-row-species',
    EncountersRowLabelSpeciesZero: '#encounters-row-label-species-0',
    EncountersRowLabelSpeciesOne: '#encounters-row-label-species-1',
    EncountersRowWeightSpeciesZero: '#encounters-row-weight-species-0',
    EncountersRowRemoveSpeciesZero: '#encounters-row-remove-species-0',
    EncountersAddNpcToggle: '#encounters-add-npc-toggle',
    EncountersAddNpcForm: '#encounters-add-npc-form',
    EncountersAddNpcName: '#encounters-add-npc-name',
    EncountersAddNpcSpecies: '#encounters-add-npc-species',
    EncountersAddNpcGender: '#encounters-add-npc-gender',
    EncountersAddNpcAge: '#encounters-add-npc-age',
    EncountersAddNpcAppearance: '#encounters-add-npc-appearance',
    EncountersAddNpcRole: '#encounters-add-npc-role',
    EncountersAddNpcDemeanor: '#encounters-add-npc-demeanor',
    EncountersAddNpcStatus: '#encounters-add-npc-status',
    EncountersActiveMore: '#encounters-active-more',
    EncountersPastDetails: '#encounters-past-details',
    EncountersPastMore: '#encounters-past-more',
    EncounterNpcCardPrefix: '#encounter-npc-card-',
    EncounterNpcPastCardPrefix: '#encounter-npc-past-card-',
    EncounterNpcEditBtnPrefix: '#encounter-npc-edit-',
    EncounterNpcEditFormPrefix: '#encounter-npc-edit-form-',
    EncounterNpcEditRolePrefix: '#encounter-npc-edit-field-',
    EncounterNpcLeavePrefix: '#encounter-npc-leave-',
    EncounterNpcReenterPrefix: '#encounter-npc-reenter-',
    EncounterNpcDeletePrefix: '#encounter-npc-delete-',
  }),
  Selector: Object.freeze({
    Button: 'button',
    Span: 'span',
    Textarea: 'textarea',
    ActiveClass: 'is-active',
    HiddenClass: 'is-hidden',
    ModalCard: '.modal-card',
    InlineEditor: '.inline-editor',
    TabButton: '.tab-btn',
    TurnCard: '.turn-card',
    InlineAlertDanger: '.inline-alert.is-danger',
    NpcLockedBar: '.npc-locked-bar',
    NpcLockedAppearance: '.npc-locked-appearance',
    NpcMutableGrid: '.npc-mutable-grid',
    Form: 'form',
    SubmitButton: 'button[type="submit"]',
  }),
  Event: Object.freeze({
    Click: 'click',
    Input: 'input',
    Change: 'change',
    Submit: 'submit',
  }),
  ButtonLabel: Object.freeze({
    Edit: 'Edit',
    Regenerate: 'Regenerate',
    Delete: 'Delete',
    DeleteEntry: 'Delete Entry',
    DeleteNpc: 'Delete NPC',
    DeleteTurn: 'Delete Turn',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    Search: 'Search',
    Loading: 'Loading...',
    Clear: 'Clear',
    Send: 'Send',
    MarkLeft: 'Mark Left',
    ReenterScene: 'Re-enter Scene',
    LoadMore: 'Load more',
  }),
  UiText: Object.freeze({
    OneBadge: '1',
    ShowingOneOfTwo: 'Showing 1 of 2',
    ShowingTwoOfTwo: 'Showing 2 of 2',
    ShowingOneOfOne: 'Showing 1 of 1',
    LockedBadge: 'LOCKED',
    ConfigSaved: 'Encounter config saved.',
    PastTwo: 'Past / Left NPCs (2)',
    PastOne: 'Past / Left NPCs (1)',
    ActiveOne: 'Active Encounter NPCs (1)',
    StaleFailure: 'Stale failure',
  }),
  CampaignId: Object.freeze({
    Ensemble: 'camp-ensemble',
    Solo: 'camp-solo',
    SoloTwo: 'camp-solo-2',
    SoloThree: 'camp-solo-3',
  }),
  Route: Object.freeze({
    CampaignsBase: '/api/campaigns',
    CharactersSuffix: '/characters',
    TurnsSuffix: '/turns',
    FindingsSuffix: '/findings',
    MemorySuffix: '/memory',
    BrainSuffix: '/brain',
    BrainCharactersSuffix: '/brain/characters',
    BrainProposalsSuffix: '/brain/proposals',
    BrainReviewSuffix: '/brain/review',
  }),
  RoutePattern: Object.freeze({
    EnsembleOnly: /\/api\/campaigns\/[^/]+\/(?:memory|findings|brain)/,
    Glossary: /^\/api\/campaigns\/([^/]+)\/glossary$/,
    GlossaryEntry: /^\/api\/campaigns\/([^/]+)\/glossary\/([^/]+)$/,
    EncounterNpcs: /^\/api\/campaigns\/([^/]+)\/encounter-npcs$/,
    EncounterNpcItem: /^\/api\/campaigns\/([^/]+)\/encounter-npcs\/([^/]+)$/,
    CampaignPatch: /^\/api\/campaigns\/([^/]+)$/,
    Turns: /^\/api\/campaigns\/([^/]+)\/turns$/,
    TurnEdit: /^\/api\/campaigns\/([^/]+)\/turns\/([^/]+)$/,
    TurnDeleteLast: /^\/api\/campaigns\/([^/]+)\/turns\/last$/,
  }),
  Header: Object.freeze({
    ContentType: 'content-type',
    EventStream: 'text/event-stream',
    SseCommittedPrefix: 'event: committed\ndata: ',
    SseDonePrefix: 'event: done\ndata: ',
  }),
  Status: Object.freeze({
    Ok: 200,
    Created: 201,
    BadRequest: 400,
  }),
  Method: Object.freeze({
    Get: 'GET',
    Post: 'POST',
    Patch: 'PATCH',
    Delete: 'DELETE',
  }),
  QueryParam: Object.freeze({
    Active: 'active',
    Query: 'q',
    After: 'after',
    ActiveTrue: '1',
    ActiveFalse: '0',
  }),
  Sample: Object.freeze({
    TitleSolo: 'Ashfen Solo',
    TitleSoloTwo: 'Ridge Solo',
    TitleSoloThree: 'Vale Solo',
    TitleEnsemble: 'Harbor Ensemble',
    TitleEdited: 'Ashfen Solo Revised',
    Premise: 'Outskirts of Ashfen.',
    Location: 'Ashfen Gate',
    TimeLabel: 'Dusk',
    SceneTypePublic: 'public',
    SpeakerNarrator: 'Narrator',
    SpeakerPlayer: 'Player',
    OpeningTurnId: 'turn-open-1',
    OpeningBeatId: 'beat-open-1',
    OpeningLine: 'Rain sweeps across Ashfen Gate.',
    UserTurnOneId: 'turn-u-1',
    UserBeatOneId: 'beat-u-1',
    UserLineOne: 'Step inside.',
    AssistantTurnTwoId: 'turn-a-2',
    AssistantBeatTwoId: 'beat-a-2',
    AssistantLineTwo: 'Lanterns flicker.',
    UserTurnThreeId: 'turn-u-3',
    UserBeatThreeId: 'beat-u-3',
    UserLineThree: 'Call out.',
    UserTurnTwoId: 'turn-u-2',
    AssistantTurnThreeId: 'turn-a-3',
    SoloTurnOneId: 'solo-turn-1',
    SoloBeatOneId: 'solo-beat-1',
    SoloUserLineOne: 'Approach the gate.',
    SoloTurnTwoId: 'solo-turn-2',
    SoloBeatTwoId: 'solo-beat-2',
    SoloAssistantLineTwo: 'Grok raises a hand.',
    SoloTurnThreeId: 'solo-turn-3',
    SoloBeatThreeId: 'solo-beat-3',
    SoloTurnFourId: 'solo-turn-4',
    SoloBeatFourId: 'solo-beat-4',
    SoloAssistantLineFour: 'A new scout arrives.',
    SoloComposerLine: 'Look toward the wall.',
    SoloEditedLine: 'Approach carefully.',
    FindingId: 'f-1',
    FindingKind: 'contradiction',
    FindingSummary: 'Check date',
    MemorySectionSubjects: 'subjects',
    ScribeDefault: 10,
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    Five: 5,
    FiveText: '5',
    WeightElf: 70,
    WeightFemale: 90,
    WeightAdult: 100,
    WeightFriendly: 60,
    LabelElf: 'Elf',
    LabelDwarf: 'Dwarf',
    LabelFemale: 'Female',
    LabelAdult: 'Adult',
    LabelStanceFriendly: 'friendly',
    Seven: 7,
    Twenty: 20,
    ExistingConfig: Object.freeze({
      species: Object.freeze([Object.freeze({ label: 'Elf', weight: 70 })]),
      genders: Object.freeze([Object.freeze({ label: 'Female', weight: 90 })]),
      ageBrackets: Object.freeze([Object.freeze({ label: 'Adult', weight: 100 })]),
      stances: Object.freeze([Object.freeze({ label: 'friendly', weight: 60 })]),
      groupSizeMin: 1,
      groupSizeMax: 3,
      regionNotes: 'Border keep.',
      forcedRelation: 'Wary / guarded',
    }),
    GlossaryIdPrefix: 'gloss-',
    GlossaryIdOne: 'gloss-1',
    GlossaryIdTwo: 'gloss-2',
    TermOne: 'Second Age',
    TermOneRevised: 'Second Age Revised',
    AliasesOne: Object.freeze(['Age of Ash', 'Silver Era']),
    DefOne: 'Era following the shatter.',
    TermTwo: 'Ashfen Ward',
    TermTwoSearch: 'Ward',
    DefTwo: 'Protective border seal.',
    DefDuplicate: 'Duplicate test',
    TermThree: 'Third Age',
    AliasThree: 'Era of Cinders',
    DuplicateError: 'Glossary term already exists in this campaign.',
    NpcIdPrefix: 'npc-',
    NpcDefaultHandle: 'sentry-1',
    NpcOne: Object.freeze({
      id: 'npc-1',
      handle: 'orc-1',
      name: 'Grok',
      species: 'Orc',
      gender: 'Male',
      age: 'Mid-30s',
      appearance: 'Scarred jaw and iron shoulder plate',
      role: 'Mercenary',
      demeanor: 'Guarded',
      status: 'Watching the gate',
      active: true,
    }),
    NpcTwo: Object.freeze({
      id: 'npc-2',
      handle: 'elf-1',
      name: 'Sylra',
      species: 'Elf',
      gender: 'Female',
      age: 'Early 20s',
      appearance: 'Silver braid and green cloak',
      role: 'Scout',
      demeanor: 'Curious',
      status: 'On the stone wall',
      active: true,
    }),
    NpcPast: Object.freeze({
      id: 'npc-3',
      handle: 'merchant-1',
      name: 'Bram',
      species: 'Human',
      gender: 'Male',
      age: '50s',
      appearance: 'Wool cloak and brass spectacles',
      role: 'Trader',
      demeanor: 'Eager',
      status: 'Packed his cart',
      active: false,
    }),
    NpcAddedName: 'Kael',
    NpcAddedSpecies: 'Human',
    NpcAddedAppearance: 'Tall ranger',
    NpcEditedRole: 'Gate Captain',
    NpcLive: Object.freeze({
      id: 'npc-live-99',
      handle: 'scout-99',
      name: 'Vesper',
      species: 'Elf',
      gender: 'Female',
      age: '20s',
      appearance: 'Hooded ranger cloak',
      role: 'Scout',
      demeanor: 'Alert',
      status: 'Arrived at the gate',
      active: true,
    }),
    CursorGlossaryPageTwo: 'glossary-cursor-2',
    CursorNpcActiveTwo: 'npc-active-cursor-2',
    ScenePresenceHeading: 'Cast Presence',
    WalkOnsHeading: 'Active Walk-ons',
  }),
});

/**
 * @param {object} container
 * @param {string} text
 * @returns {boolean}
 */
function hasButtonWithText(container, text) {
  return container.querySelectorAll(SoloUiSuite.Selector.Button).some((button) => button.textContent === text);
}

/**
 * @param {string} campaignId
 * @param {string} campaignType
 * @param {object} [overrides]
 * @returns {object}
 */
function buildSoloTestCampaign(campaignId, campaignType, overrides = {}) {
  return {
    id: campaignId,
    title: campaignType === SoloUiSuite.CampaignType.Solo
      ? SoloUiSuite.Sample.TitleSolo
      : SoloUiSuite.Sample.TitleEnsemble,
    premise: SoloUiSuite.Sample.Premise,
    styleNotes: SoloUiSuite.Empty,
    campaignType,
    encounterPublicOdds: SoloUiSuite.Sample.Seven,
    encounterPrivateOdds: SoloUiSuite.Sample.Twenty,
    scribeInterval: campaignType === SoloUiSuite.CampaignType.Solo
      ? SoloUiSuite.Sample.Zero
      : SoloUiSuite.Sample.ScribeDefault,
    playerCharacterId: null,
    encounterConfig: {
      species: [{ label: SoloUiSuite.Sample.LabelElf, weight: SoloUiSuite.Sample.WeightElf }],
      genders: [{ label: SoloUiSuite.Sample.LabelFemale, weight: SoloUiSuite.Sample.WeightFemale }],
      ageBrackets: [{ label: SoloUiSuite.Sample.LabelAdult, weight: SoloUiSuite.Sample.WeightAdult }],
      stances: [{ label: SoloUiSuite.Sample.LabelStanceFriendly, weight: SoloUiSuite.Sample.WeightFriendly }],
      groupSizeMin: SoloUiSuite.Sample.One,
      groupSizeMax: SoloUiSuite.Sample.Three,
      regionNotes: SoloUiSuite.Sample.ExistingConfig.regionNotes,
      forcedRelation: SoloUiSuite.Empty,
    },
    sceneState: {
      sceneNumber: SoloUiSuite.Sample.One,
      day: SoloUiSuite.Sample.One,
      timeLabel: SoloUiSuite.Sample.TimeLabel,
      location: SoloUiSuite.Sample.Location,
      sceneType: SoloUiSuite.Sample.SceneTypePublic,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
    ...overrides,
  };
}

describe('Playable Solo UI (ChatView, CampaignModal, GlossaryTab, EncountersTab, InspectorDrawer, WorldsApp)', () => {
  it('shows Edit only on standalone opening assistant Turn #1 and trailing user turns in ChatView', () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const chatContainer = shell.querySelector(SoloUiSuite.Id.ChatView);
    const chatView = new ChatView({
      container: chatContainer,
      documentRef,
      onLoadEarlier: async () => {},
      onRegenerate: async () => {},
      onSaveEdit: async () => {},
      onRequestDelete: () => {},
    });
    chatView.setCampaignActive(true);

    const openingAssistant = {
      id: SoloUiSuite.Sample.OpeningTurnId,
      seq: SoloUiSuite.Sample.One,
      role: TurnRole.Assistant,
      mode: TurnMode.Narrator,
      sceneNumber: SoloUiSuite.Sample.One,
      rawText: SoloUiSuite.Sample.OpeningLine,
      beats: [
        {
          id: SoloUiSuite.Sample.OpeningBeatId,
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SoloUiSuite.Sample.SpeakerNarrator,
          text: SoloUiSuite.Sample.OpeningLine,
        },
      ],
    };
    chatView.setTurnsPage({ items: [openingAssistant], total: SoloUiSuite.Sample.One, nextCursor: null });
    assert.equal(hasButtonWithText(chatContainer, SoloUiSuite.ButtonLabel.Edit), true);
    assert.equal(hasButtonWithText(chatContainer, SoloUiSuite.ButtonLabel.Regenerate), false);
    assert.equal(hasButtonWithText(chatContainer, SoloUiSuite.ButtonLabel.Delete), false);

    const trailingUserTurns = [
      {
        id: SoloUiSuite.Sample.UserTurnOneId,
        seq: SoloUiSuite.Sample.One,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        sceneNumber: SoloUiSuite.Sample.One,
        rawText: SoloUiSuite.Sample.UserLineOne,
        beats: [
          {
            id: SoloUiSuite.Sample.UserBeatOneId,
            speakerType: SpeakerType.Player,
            characterId: null,
            speakerName: SoloUiSuite.Sample.SpeakerPlayer,
            text: SoloUiSuite.Sample.UserLineOne,
          },
        ],
      },
      {
        id: SoloUiSuite.Sample.AssistantTurnTwoId,
        seq: SoloUiSuite.Sample.Two,
        role: TurnRole.Assistant,
        mode: TurnMode.Narrator,
        sceneNumber: SoloUiSuite.Sample.One,
        rawText: SoloUiSuite.Sample.AssistantLineTwo,
        beats: [
          {
            id: SoloUiSuite.Sample.AssistantBeatTwoId,
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SoloUiSuite.Sample.SpeakerNarrator,
            text: SoloUiSuite.Sample.AssistantLineTwo,
          },
        ],
      },
      {
        id: SoloUiSuite.Sample.UserTurnThreeId,
        seq: SoloUiSuite.Sample.Three,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        sceneNumber: SoloUiSuite.Sample.One,
        rawText: SoloUiSuite.Sample.UserLineThree,
        beats: [
          {
            id: SoloUiSuite.Sample.UserBeatThreeId,
            speakerType: SpeakerType.Player,
            characterId: null,
            speakerName: SoloUiSuite.Sample.SpeakerPlayer,
            text: SoloUiSuite.Sample.UserLineThree,
          },
        ],
      },
    ];
    chatView.setTurnsPage({ items: trailingUserTurns, total: SoloUiSuite.Sample.Three, nextCursor: null });
    assert.equal(
      chatContainer.querySelectorAll(SoloUiSuite.Selector.Button).filter(
        (button) => button.textContent === SoloUiSuite.ButtonLabel.Edit,
      ).length,
      SoloUiSuite.Sample.Three,
    );
    assert.equal(hasButtonWithText(chatContainer, SoloUiSuite.ButtonLabel.Regenerate), false);
    assert.equal(hasButtonWithText(chatContainer, SoloUiSuite.ButtonLabel.Delete), false);

    const pairedEndingTurns = [
      openingAssistant,
      { ...trailingUserTurns[SoloUiSuite.Sample.Zero], seq: SoloUiSuite.Sample.Two, id: SoloUiSuite.Sample.UserTurnTwoId },
      { ...trailingUserTurns[SoloUiSuite.Sample.One], seq: SoloUiSuite.Sample.Three, id: SoloUiSuite.Sample.AssistantTurnThreeId },
    ];
    chatView.setTurnsPage({ items: pairedEndingTurns, total: SoloUiSuite.Sample.Three, nextCursor: null });
    assert.equal(
      chatContainer.querySelectorAll(SoloUiSuite.Selector.Button).filter(
        (button) => button.textContent === SoloUiSuite.ButtonLabel.Regenerate,
      ).length,
      SoloUiSuite.Sample.One,
    );
    assert.equal(
      chatContainer.querySelectorAll(SoloUiSuite.Selector.Button).filter(
        (button) => button.textContent === SoloUiSuite.ButtonLabel.Delete,
      ).length,
      SoloUiSuite.Sample.One,
    );
    const cards = chatContainer.querySelectorAll(SoloUiSuite.Selector.TurnCard);
    assert.equal(hasButtonWithText(cards[SoloUiSuite.Sample.Zero], SoloUiSuite.ButtonLabel.Regenerate), false);
    assert.equal(hasButtonWithText(cards[SoloUiSuite.Sample.Two], SoloUiSuite.ButtonLabel.Regenerate), true);
    assert.equal(hasButtonWithText(cards[SoloUiSuite.Sample.Two], SoloUiSuite.ButtonLabel.Delete), true);
  });

  it('handles CampaignModal type toggle, scribeInterval visibility/restore, forcedRelation presets, and edit payload preservation', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const modalRoot = shell.querySelector(SoloUiSuite.Id.ModalRoot);
    const savedPayloads = [];

    const modal = new CampaignModal({
      modalRoot,
      documentRef,
      onSave: async (payload, existing) => {
        savedPayloads.push({ payload, existing });
      },
      onRequestDelete: () => {},
    });

    const settings = {
      ...buildBrowserSettings(),
      scribeInterval: SoloUiSuite.Sample.ScribeDefault,
    };
    modal.open({ campaign: null, settings });

    assert.equal(modalRoot.querySelector(SoloUiSuite.Id.CampaignTypeSelect).value, SoloUiSuite.CampaignType.Ensemble);
    assert.notEqual(modalRoot.querySelector(SoloUiSuite.Id.CampaignScribeInput), null);

    const typeSelect = modalRoot.querySelector(SoloUiSuite.Id.CampaignTypeSelect);
    typeSelect.value = SoloUiSuite.CampaignType.Solo;
    await typeSelect.dispatchEvent(SoloUiSuite.Event.Change);
    assert.equal(modalRoot.querySelector(SoloUiSuite.Id.CampaignScribeInput), null);

    modalRoot.querySelector(SoloUiSuite.Id.CampaignTypeSelect).value = SoloUiSuite.CampaignType.Ensemble;
    await modalRoot.querySelector(SoloUiSuite.Id.CampaignTypeSelect).dispatchEvent(SoloUiSuite.Event.Change);
    assert.equal(
      modalRoot.querySelector(SoloUiSuite.Id.CampaignScribeInput).value,
      String(SoloUiSuite.Sample.ScribeDefault),
    );

    await modalRoot.querySelector(SoloUiSuite.Id.CampaignForcedPresetTwo).dispatchEvent(SoloUiSuite.Event.Click);
    assert.equal(modalRoot.querySelector(SoloUiSuite.Id.CampaignForcedInput).value, SoloUiSuite.Preset.Attracted);
    await modalRoot.querySelector(SoloUiSuite.Id.CampaignForcedClear).dispatchEvent(SoloUiSuite.Event.Click);
    assert.equal(modalRoot.querySelector(SoloUiSuite.Id.CampaignForcedInput).value, SoloUiSuite.Empty);

    modalRoot.querySelector(SoloUiSuite.Id.CampaignTypeSelect).value = SoloUiSuite.CampaignType.Solo;
    await modalRoot.querySelector(SoloUiSuite.Id.CampaignTypeSelect).dispatchEvent(SoloUiSuite.Event.Change);
    await modalRoot.querySelector(SoloUiSuite.Id.CampaignForcedPresetZero).dispatchEvent(SoloUiSuite.Event.Click);

    const titleInput = modalRoot.querySelector(SoloUiSuite.Id.CampaignTitleInput);
    titleInput.value = SoloUiSuite.Sample.TitleSolo;
    await titleInput.dispatchEvent(SoloUiSuite.Event.Input);
    await modalRoot.querySelector(SoloUiSuite.Selector.Form).dispatchEvent(SoloUiSuite.Event.Submit);

    assert.equal(savedPayloads.length, SoloUiSuite.Sample.One);
    assert.equal(savedPayloads[SoloUiSuite.Sample.Zero].payload.campaignType, SoloUiSuite.CampaignType.Solo);
    assert.equal(savedPayloads[SoloUiSuite.Sample.Zero].payload.scribeInterval, SoloUiSuite.Sample.Zero);
    assert.deepEqual(savedPayloads[SoloUiSuite.Sample.Zero].payload.encounterConfig, {
      forcedRelation: SoloUiSuite.Preset.Hostile,
    });

    const existingEnsemble = buildSoloTestCampaign(SoloUiSuite.CampaignId.Ensemble, SoloUiSuite.CampaignType.Ensemble, {
      encounterConfig: {
        ...SoloUiSuite.Sample.ExistingConfig,
        species: [...SoloUiSuite.Sample.ExistingConfig.species],
        genders: [...SoloUiSuite.Sample.ExistingConfig.genders],
        ageBrackets: [...SoloUiSuite.Sample.ExistingConfig.ageBrackets],
        stances: [...SoloUiSuite.Sample.ExistingConfig.stances],
      },
    });
    modal.open({ campaign: existingEnsemble, settings, characters: [] });
    assert.equal(modalRoot.querySelector(SoloUiSuite.Id.CampaignTypeSelect), null);
    assert.equal(modalRoot.querySelector(SoloUiSuite.Id.CampaignTypeBadge).textContent, SoloUiSuite.CampaignType.EnsembleLabel);
    assert.equal(modalRoot.querySelector(SoloUiSuite.Id.CampaignForcedInput).value, SoloUiSuite.Preset.Wary);

    modalRoot.querySelector(SoloUiSuite.Id.CampaignTitleInput).value = SoloUiSuite.Sample.TitleEdited;
    await modalRoot.querySelector(SoloUiSuite.Id.CampaignTitleInput).dispatchEvent(SoloUiSuite.Event.Input);
    await modalRoot.querySelector(SoloUiSuite.Selector.Form).dispatchEvent(SoloUiSuite.Event.Submit);
    assert.equal(Object.hasOwn(savedPayloads[SoloUiSuite.Sample.One].payload, SoloUiSuite.FieldKey.CampaignType), false);
    assert.equal(Object.hasOwn(savedPayloads[SoloUiSuite.Sample.One].payload, SoloUiSuite.FieldKey.EncounterConfig), false);

    modal.open({ campaign: existingEnsemble, settings, characters: [] });
    await modalRoot.querySelector(SoloUiSuite.Id.CampaignForcedPresetZero).dispatchEvent(SoloUiSuite.Event.Click);
    await modalRoot.querySelector(SoloUiSuite.Selector.Form).dispatchEvent(SoloUiSuite.Event.Submit);
    assert.equal(Object.hasOwn(savedPayloads[SoloUiSuite.Sample.Two].payload, SoloUiSuite.FieldKey.CampaignType), false);
    assert.deepEqual(savedPayloads[SoloUiSuite.Sample.Two].payload.encounterConfig, {
      ...existingEnsemble.encounterConfig,
      forcedRelation: SoloUiSuite.Preset.Hostile,
    });

    const existingSolo = buildSoloTestCampaign(SoloUiSuite.CampaignId.Solo, SoloUiSuite.CampaignType.Solo);
    modal.open({ campaign: existingSolo, settings, characters: [] });
    assert.equal(modalRoot.querySelector(SoloUiSuite.Id.CampaignTypeBadge).textContent, SoloUiSuite.CampaignType.SoloLabel);
    assert.equal(modalRoot.querySelector(SoloUiSuite.Id.CampaignScribeInput), null);
  });

  it('ignores stale async Glossary search and Encounters config save settlements after campaign switches', async () => {
    const { documentRef } = createFakeDomEnvironment();

    const glossaryHost = documentRef.createElement(SoloUiSuite.Selector.Form);
    let activeSearchGate = null;
    const renderGlossary = () => {
      glossaryHost.replaceChildren(glossaryTab.build());
    };
    const glossaryTab = new GlossaryTab({
      documentRef,
      callbacks: {
        onLoadGlossary: async () => {
          return activeSearchGate.promise;
        },
        onCreateGlossaryEntry: async () => {},
        onUpdateGlossaryEntry: async () => {},
        onRequestDeleteGlossaryEntry: () => {},
      },
      requestRender: () => {
        renderGlossary();
      },
    });

    glossaryTab.setCampaign(SoloUiSuite.CampaignId.Solo);
    let resolveSearchOne = null;
    activeSearchGate = {
      promise: new Promise((resolve) => {
        resolveSearchOne = resolve;
      }),
    };
    const searchInputOne = glossaryHost.querySelector(SoloUiSuite.Id.GlossarySearchInput);
    searchInputOne.value = SoloUiSuite.Sample.TermTwoSearch;
    await searchInputOne.dispatchEvent(SoloUiSuite.Event.Input);
    const pendingSearchResolve = searchInputOne.parentNode.dispatchEvent(SoloUiSuite.Event.Submit);
    assert.equal(glossaryHost.querySelector(SoloUiSuite.Id.GlossarySearchInput).disabled, true);
    assert.equal(hasButtonWithText(glossaryHost, SoloUiSuite.ButtonLabel.Loading), true);

    glossaryTab.setCampaign(SoloUiSuite.CampaignId.SoloTwo);
    assert.equal(glossaryHost.querySelector(SoloUiSuite.Id.GlossarySearchInput).disabled, false);
    assert.equal(hasButtonWithText(glossaryHost, SoloUiSuite.ButtonLabel.Search), true);

    resolveSearchOne();
    await pendingSearchResolve;
    assert.equal(glossaryHost.querySelector(SoloUiSuite.Id.GlossarySearchInput).disabled, false);
    assert.equal(hasButtonWithText(glossaryHost, SoloUiSuite.ButtonLabel.Search), true);
    assert.equal(glossaryHost.querySelector(SoloUiSuite.Selector.InlineAlertDanger), null);

    let rejectSearchTwo = null;
    activeSearchGate = {
      promise: new Promise((resolve, reject) => {
        if (resolve === null) {
          reject(new Error(SoloUiSuite.UiText.StaleFailure));
        }
        rejectSearchTwo = reject;
      }),
    };
    const searchInputTwo = glossaryHost.querySelector(SoloUiSuite.Id.GlossarySearchInput);
    searchInputTwo.value = SoloUiSuite.Sample.TermTwoSearch;
    await searchInputTwo.dispatchEvent(SoloUiSuite.Event.Input);
    const pendingSearchReject = searchInputTwo.parentNode.dispatchEvent(SoloUiSuite.Event.Submit);
    glossaryTab.setCampaign(SoloUiSuite.CampaignId.SoloThree);
    rejectSearchTwo(new Error(SoloUiSuite.UiText.StaleFailure));
    await pendingSearchReject;
    assert.equal(glossaryHost.querySelector(SoloUiSuite.Id.GlossarySearchInput).disabled, false);
    assert.equal(glossaryHost.querySelector(SoloUiSuite.Selector.InlineAlertDanger), null);
    assert.equal(glossaryHost.textContent.includes(SoloUiSuite.UiText.StaleFailure), false);

    const encountersHost = documentRef.createElement(SoloUiSuite.Selector.Form);
    let activeConfigGate = null;
    const renderEncounters = () => {
      encountersHost.replaceChildren(encountersTab.build());
    };
    const encountersTab = new EncountersTab({
      documentRef,
      callbacks: {
        onSaveEncounterConfig: async () => {
          return activeConfigGate.promise;
        },
        onLoadMoreEncounterNpcs: async () => {},
        onCreateEncounterNpc: async () => {},
        onUpdateEncounterNpc: async () => {},
        onRequestDeleteEncounterNpc: () => {},
      },
      requestRender: () => {
        renderEncounters();
      },
    });

    const soloOne = buildSoloTestCampaign(SoloUiSuite.CampaignId.Solo, SoloUiSuite.CampaignType.Solo, {
      title: SoloUiSuite.Sample.TitleSolo,
    });
    const soloTwo = buildSoloTestCampaign(SoloUiSuite.CampaignId.SoloTwo, SoloUiSuite.CampaignType.Solo, {
      title: SoloUiSuite.Sample.TitleSoloTwo,
      encounterConfig: {
        ...SoloUiSuite.Sample.ExistingConfig,
        species: [...SoloUiSuite.Sample.ExistingConfig.species],
        genders: [...SoloUiSuite.Sample.ExistingConfig.genders],
        ageBrackets: [...SoloUiSuite.Sample.ExistingConfig.ageBrackets],
        stances: [...SoloUiSuite.Sample.ExistingConfig.stances],
        forcedRelation: SoloUiSuite.Preset.Hostile,
      },
    });
    const soloThree = buildSoloTestCampaign(SoloUiSuite.CampaignId.SoloThree, SoloUiSuite.CampaignType.Solo, {
      title: SoloUiSuite.Sample.TitleSoloThree,
      encounterConfig: {
        ...SoloUiSuite.Sample.ExistingConfig,
        species: [...SoloUiSuite.Sample.ExistingConfig.species],
        genders: [...SoloUiSuite.Sample.ExistingConfig.genders],
        ageBrackets: [...SoloUiSuite.Sample.ExistingConfig.ageBrackets],
        stances: [...SoloUiSuite.Sample.ExistingConfig.stances],
        forcedRelation: SoloUiSuite.Preset.Friendly,
      },
    });

    encountersTab.setCampaign(soloOne);
    let resolveConfigOne = null;
    activeConfigGate = {
      promise: new Promise((resolve) => {
        resolveConfigOne = resolve;
      }),
    };
    const pendingConfigResolve = encountersHost
      .querySelector(SoloUiSuite.Id.EncountersConfigForm)
      .dispatchEvent(SoloUiSuite.Event.Submit);
    assert.equal(encountersHost.querySelector(SoloUiSuite.Id.EncountersConfigSave).textContent, SoloUiSuite.ButtonLabel.Saving);
    assert.equal(encountersHost.querySelector(SoloUiSuite.Id.EncountersConfigSave).disabled, true);

    encountersTab.setCampaign(soloTwo);
    assert.equal(encountersHost.querySelector(SoloUiSuite.Id.EncountersConfigSave).textContent, SoloUiSuite.ButtonLabel.Save);
    assert.equal(encountersHost.querySelector(SoloUiSuite.Id.EncountersConfigSave).disabled, false);

    resolveConfigOne();
    await pendingConfigResolve;
    assert.equal(encountersHost.querySelector(SoloUiSuite.Id.EncountersConfigSave).textContent, SoloUiSuite.ButtonLabel.Save);
    assert.equal(encountersHost.querySelector(SoloUiSuite.Id.EncountersConfigSave).disabled, false);
    assert.equal(encountersHost.textContent.includes(SoloUiSuite.UiText.ConfigSaved), false);
    assert.equal(encountersHost.querySelector(SoloUiSuite.Id.EncountersForcedInput).value, SoloUiSuite.Preset.Hostile);

    let rejectConfigTwo = null;
    activeConfigGate = {
      promise: new Promise((resolve, reject) => {
        if (resolve === null) {
          reject(new Error(SoloUiSuite.UiText.StaleFailure));
        }
        rejectConfigTwo = reject;
      }),
    };
    const pendingConfigReject = encountersHost
      .querySelector(SoloUiSuite.Id.EncountersConfigForm)
      .dispatchEvent(SoloUiSuite.Event.Submit);
    encountersTab.setCampaign(soloThree);
    rejectConfigTwo(new Error(SoloUiSuite.UiText.StaleFailure));
    await pendingConfigReject;
    assert.equal(encountersHost.querySelector(SoloUiSuite.Id.EncountersConfigSave).textContent, SoloUiSuite.ButtonLabel.Save);
    assert.equal(encountersHost.querySelector(SoloUiSuite.Id.EncountersConfigSave).disabled, false);
    assert.equal(encountersHost.querySelector(SoloUiSuite.Selector.InlineAlertDanger), null);
    assert.equal(encountersHost.textContent.includes(SoloUiSuite.UiText.StaleFailure), false);
    assert.equal(encountersHost.querySelector(SoloUiSuite.Id.EncountersForcedInput).value, SoloUiSuite.Preset.Friendly);
  });

  it('enforces strict solo vs ensemble tab/API boundaries, Glossary CRUD & pagination, and Encounters CRUD & live updates', async () => {
    const ensembleCampaign = buildSoloTestCampaign(SoloUiSuite.CampaignId.Ensemble, SoloUiSuite.CampaignType.Ensemble);
    const soloCampaign = buildSoloTestCampaign(SoloUiSuite.CampaignId.Solo, SoloUiSuite.CampaignType.Solo);
    let currentSoloCampaign = soloCampaign;

    let glossaryEntries = [
      {
        id: SoloUiSuite.Sample.GlossaryIdOne,
        campaignId: SoloUiSuite.CampaignId.Solo,
        term: SoloUiSuite.Sample.TermOne,
        aliases: [...SoloUiSuite.Sample.AliasesOne],
        definition: SoloUiSuite.Sample.DefOne,
        alwaysActive: true,
        position: SoloUiSuite.Sample.One,
      },
      {
        id: SoloUiSuite.Sample.GlossaryIdTwo,
        campaignId: SoloUiSuite.CampaignId.Solo,
        term: SoloUiSuite.Sample.TermTwo,
        aliases: [],
        definition: SoloUiSuite.Sample.DefTwo,
        alwaysActive: false,
        position: SoloUiSuite.Sample.Two,
      },
    ];

    let npcRecords = [
      { ...SoloUiSuite.Sample.NpcOne },
      { ...SoloUiSuite.Sample.NpcTwo },
      { ...SoloUiSuite.Sample.NpcPast },
    ];
    let turnItems = [
      {
        id: SoloUiSuite.Sample.SoloTurnOneId,
        seq: SoloUiSuite.Sample.One,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        sceneNumber: SoloUiSuite.Sample.One,
        rawText: SoloUiSuite.Sample.SoloUserLineOne,
        beats: [
          {
            id: SoloUiSuite.Sample.SoloBeatOneId,
            speakerType: SpeakerType.Player,
            characterId: null,
            speakerName: SoloUiSuite.Sample.SpeakerPlayer,
            text: SoloUiSuite.Sample.SoloUserLineOne,
          },
        ],
      },
      {
        id: SoloUiSuite.Sample.SoloTurnTwoId,
        seq: SoloUiSuite.Sample.Two,
        role: TurnRole.Assistant,
        mode: TurnMode.Narrator,
        sceneNumber: SoloUiSuite.Sample.One,
        rawText: SoloUiSuite.Sample.SoloAssistantLineTwo,
        beats: [
          {
            id: SoloUiSuite.Sample.SoloBeatTwoId,
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SoloUiSuite.Sample.SpeakerNarrator,
            text: SoloUiSuite.Sample.SoloAssistantLineTwo,
          },
        ],
      },
    ];

    const harness = createBrowserHarness({
      /**
       * @param {object} record
       * @returns {Promise<{status: number, body: object} | Response | null>}
       */
      routeOverride: async (record) => {
        if (record.method === SoloUiSuite.Method.Get && record.path === SoloUiSuite.Route.CampaignsBase) {
          return { status: SoloUiSuite.Status.Ok, body: buildPage([ensembleCampaign, currentSoloCampaign]) };
        }
        if (
          record.method === SoloUiSuite.Method.Get &&
          record.path === `${SoloUiSuite.Route.CampaignsBase}/${SoloUiSuite.CampaignId.Ensemble}${SoloUiSuite.Route.CharactersSuffix}`
        ) {
          return { status: SoloUiSuite.Status.Ok, body: buildPage([]) };
        }
        if (
          record.method === SoloUiSuite.Method.Get &&
          record.path === `${SoloUiSuite.Route.CampaignsBase}/${SoloUiSuite.CampaignId.Solo}${SoloUiSuite.Route.CharactersSuffix}`
        ) {
          return { status: SoloUiSuite.Status.Ok, body: buildPage([]) };
        }
        if (
          record.method === SoloUiSuite.Method.Get &&
          record.path === `${SoloUiSuite.Route.CampaignsBase}/${SoloUiSuite.CampaignId.Ensemble}${SoloUiSuite.Route.TurnsSuffix}`
        ) {
          return { status: SoloUiSuite.Status.Ok, body: buildPage([]) };
        }
        if (
          record.method === SoloUiSuite.Method.Get &&
          record.path === `${SoloUiSuite.Route.CampaignsBase}/${SoloUiSuite.CampaignId.Solo}${SoloUiSuite.Route.TurnsSuffix}`
        ) {
          return { status: SoloUiSuite.Status.Ok, body: buildPage(turnItems) };
        }
        if (
          record.method === SoloUiSuite.Method.Get &&
          record.path === `${SoloUiSuite.Route.CampaignsBase}/${SoloUiSuite.CampaignId.Ensemble}${SoloUiSuite.Route.FindingsSuffix}`
        ) {
          return {
            status: SoloUiSuite.Status.Ok,
            body: {
              items: [
                {
                  id: SoloUiSuite.Sample.FindingId,
                  kind: SoloUiSuite.Sample.FindingKind,
                  summary: SoloUiSuite.Sample.FindingSummary,
                },
              ],
              total: SoloUiSuite.Sample.One,
              nextCursor: null,
            },
          };
        }
        if (
          record.method === SoloUiSuite.Method.Get &&
          record.path === `${SoloUiSuite.Route.CampaignsBase}/${SoloUiSuite.CampaignId.Ensemble}${SoloUiSuite.Route.MemorySuffix}`
        ) {
          return {
            status: SoloUiSuite.Status.Ok,
            body: {
              ...buildPage([]),
              section: SoloUiSuite.Sample.MemorySectionSubjects,
              dirty: false,
              lastTurnSeq: SoloUiSuite.Sample.Zero,
              turnsSinceScribe: SoloUiSuite.Sample.Zero,
              counts: {
                subjects: SoloUiSuite.Sample.Zero,
                facts: SoloUiSuite.Sample.Zero,
                relations: SoloUiSuite.Sample.Zero,
                threads: SoloUiSuite.Sample.Zero,
                rulings: SoloUiSuite.Sample.Zero,
              },
            },
          };
        }
        if (
          record.method === SoloUiSuite.Method.Get &&
          record.path === `${SoloUiSuite.Route.CampaignsBase}/${SoloUiSuite.CampaignId.Ensemble}${SoloUiSuite.Route.BrainSuffix}`
        ) {
          return {
            status: SoloUiSuite.Status.Ok,
            body: {
              covered: SoloUiSuite.Sample.Zero,
              pending: SoloUiSuite.Sample.Zero,
              needsReview: SoloUiSuite.Sample.Zero,
              running: false,
              modelConfigured: true,
              lastRound: null,
            },
          };
        }
        if (
          record.method === SoloUiSuite.Method.Get &&
          record.path === `${SoloUiSuite.Route.CampaignsBase}/${SoloUiSuite.CampaignId.Ensemble}${SoloUiSuite.Route.BrainCharactersSuffix}`
        ) {
          return { status: SoloUiSuite.Status.Ok, body: buildPage([]) };
        }
        if (
          record.method === SoloUiSuite.Method.Get &&
          record.path === `${SoloUiSuite.Route.CampaignsBase}/${SoloUiSuite.CampaignId.Ensemble}${SoloUiSuite.Route.BrainProposalsSuffix}`
        ) {
          return { status: SoloUiSuite.Status.Ok, body: buildPage([]) };
        }
        if (
          record.method === SoloUiSuite.Method.Get &&
          record.path === `${SoloUiSuite.Route.CampaignsBase}/${SoloUiSuite.CampaignId.Ensemble}${SoloUiSuite.Route.BrainReviewSuffix}`
        ) {
          return { status: SoloUiSuite.Status.Ok, body: buildPage([]) };
        }

        const glossListMatch = SoloUiSuite.RoutePattern.Glossary.exec(record.path);
        if (glossListMatch !== null) {
          const targetId = glossListMatch[SoloUiSuite.Sample.One];
          if (record.method === SoloUiSuite.Method.Get) {
            const rawQuery = record.search.get(SoloUiSuite.QueryParam.Query);
            const query = typeof rawQuery === 'string' ? rawQuery.trim().toLowerCase() : SoloUiSuite.Empty;
            const after = record.search.get(SoloUiSuite.QueryParam.After);
            const filtered = query.length === SoloUiSuite.Sample.Zero
              ? glossaryEntries
              : glossaryEntries.filter((entry) => {
                  return [entry.term, entry.definition, ...entry.aliases].some((field) => field.toLowerCase().includes(query));
                });
            if (query.length === SoloUiSuite.Sample.Zero && filtered.length === SoloUiSuite.Sample.Two && after === null) {
              return {
                status: SoloUiSuite.Status.Ok,
                body: {
                  items: [filtered[SoloUiSuite.Sample.Zero]],
                  total: SoloUiSuite.Sample.Two,
                  nextCursor: SoloUiSuite.Sample.CursorGlossaryPageTwo,
                },
              };
            }
            if (after === SoloUiSuite.Sample.CursorGlossaryPageTwo) {
              return {
                status: SoloUiSuite.Status.Ok,
                body: { items: filtered.slice(SoloUiSuite.Sample.One), total: filtered.length, nextCursor: null },
              };
            }
            return { status: SoloUiSuite.Status.Ok, body: buildPage(filtered) };
          }
          if (record.method === SoloUiSuite.Method.Post) {
            const duplicate = glossaryEntries.some(
              (entry) => entry.term.toLowerCase() === record.body.term.trim().toLowerCase(),
            );
            if (duplicate) {
              return { status: SoloUiSuite.Status.BadRequest, body: { error: SoloUiSuite.Sample.DuplicateError } };
            }
            const created = {
              id: `${SoloUiSuite.Sample.GlossaryIdPrefix}${glossaryEntries.length + SoloUiSuite.Sample.One}`,
              campaignId: targetId,
              term: record.body.term,
              aliases: record.body.aliases,
              definition: record.body.definition,
              alwaysActive: record.body.alwaysActive,
              position: glossaryEntries.length + SoloUiSuite.Sample.One,
            };
            glossaryEntries = [...glossaryEntries, created];
            return { status: SoloUiSuite.Status.Created, body: created };
          }
        }

        const glossEntryMatch = SoloUiSuite.RoutePattern.GlossaryEntry.exec(record.path);
        if (glossEntryMatch !== null) {
          const entryId = glossEntryMatch[SoloUiSuite.Sample.Two];
          if (record.method === SoloUiSuite.Method.Patch) {
            let updatedEntry = null;
            glossaryEntries = glossaryEntries.map((entry) => {
              if (entry.id !== entryId) {
                return entry;
              }
              updatedEntry = { ...entry, ...record.body };
              return updatedEntry;
            });
            return { status: SoloUiSuite.Status.Ok, body: updatedEntry };
          }
          if (record.method === SoloUiSuite.Method.Delete) {
            glossaryEntries = glossaryEntries.filter((entry) => entry.id !== entryId);
            return { status: SoloUiSuite.Status.Ok, body: { deleted: true, id: entryId } };
          }
        }

        const npcsMatch = SoloUiSuite.RoutePattern.EncounterNpcs.exec(record.path);
        if (npcsMatch !== null) {
          if (record.method === SoloUiSuite.Method.Get) {
            const activeParam = record.search.get(SoloUiSuite.QueryParam.Active);
            const afterParam = record.search.get(SoloUiSuite.QueryParam.After);
            const wantActive = activeParam === SoloUiSuite.QueryParam.ActiveTrue;
            const filtered = npcRecords.filter((npc) => npc.active === wantActive);
            if (
              wantActive &&
              filtered.length === SoloUiSuite.Sample.Two &&
              !filtered.some((npc) => npc.name === SoloUiSuite.Sample.NpcAddedName) &&
              afterParam === null
            ) {
              return {
                status: SoloUiSuite.Status.Ok,
                body: {
                  items: [filtered[SoloUiSuite.Sample.Zero]],
                  total: filtered.length,
                  nextCursor: SoloUiSuite.Sample.CursorNpcActiveTwo,
                },
              };
            }
            if (wantActive && afterParam === SoloUiSuite.Sample.CursorNpcActiveTwo) {
              return {
                status: SoloUiSuite.Status.Ok,
                body: { items: filtered.slice(SoloUiSuite.Sample.One), total: filtered.length, nextCursor: null },
              };
            }
            return { status: SoloUiSuite.Status.Ok, body: buildPage(filtered) };
          }
          if (record.method === SoloUiSuite.Method.Post) {
            const createdNpc = {
              id: `${SoloUiSuite.Sample.NpcIdPrefix}${npcRecords.length + SoloUiSuite.Sample.One}`,
              handle: typeof record.body.handle === 'string' ? record.body.handle : SoloUiSuite.Sample.NpcDefaultHandle,
              name: typeof record.body.name === 'string' ? record.body.name : SoloUiSuite.Empty,
              species: typeof record.body.species === 'string' ? record.body.species : SoloUiSuite.Empty,
              gender: typeof record.body.gender === 'string' ? record.body.gender : SoloUiSuite.Empty,
              age: typeof record.body.age === 'string' ? record.body.age : SoloUiSuite.Empty,
              appearance: typeof record.body.appearance === 'string' ? record.body.appearance : SoloUiSuite.Empty,
              role: typeof record.body.role === 'string' ? record.body.role : SoloUiSuite.Empty,
              demeanor: typeof record.body.demeanor === 'string' ? record.body.demeanor : SoloUiSuite.Empty,
              status: typeof record.body.status === 'string' ? record.body.status : SoloUiSuite.Empty,
              active: true,
            };
            npcRecords = [...npcRecords, createdNpc];
            return { status: SoloUiSuite.Status.Created, body: createdNpc };
          }
        }

        const npcItemMatch = SoloUiSuite.RoutePattern.EncounterNpcItem.exec(record.path);
        if (npcItemMatch !== null) {
          const npcId = npcItemMatch[SoloUiSuite.Sample.Two];
          if (record.method === SoloUiSuite.Method.Patch) {
            let updatedNpc = null;
            npcRecords = npcRecords.map((npc) => {
              if (npc.id !== npcId) {
                return npc;
              }
              updatedNpc = { ...npc, ...record.body };
              return updatedNpc;
            });
            return { status: SoloUiSuite.Status.Ok, body: updatedNpc };
          }
          if (record.method === SoloUiSuite.Method.Delete) {
            npcRecords = npcRecords.filter((npc) => npc.id !== npcId);
            return { status: SoloUiSuite.Status.Ok, body: { deleted: true, id: npcId } };
          }
        }

        const campaignPatchMatch = SoloUiSuite.RoutePattern.CampaignPatch.exec(record.path);
        if (campaignPatchMatch !== null && record.method === SoloUiSuite.Method.Patch) {
          currentSoloCampaign = {
            ...currentSoloCampaign,
            ...record.body,
          };
          return { status: SoloUiSuite.Status.Ok, body: currentSoloCampaign };
        }

        const turnEditMatch = SoloUiSuite.RoutePattern.TurnEdit.exec(record.path);
        if (turnEditMatch !== null && record.method === SoloUiSuite.Method.Patch) {
          const targetTurn = turnItems.find((item) => item.id === turnEditMatch[SoloUiSuite.Sample.Two]);
          const editedTurn = { ...targetTurn, rawText: record.body.text };
          turnItems = turnItems.map((item) => (item.id === editedTurn.id ? editedTurn : item));
          return { status: SoloUiSuite.Status.Ok, body: editedTurn };
        }

        const turnDeleteMatch = SoloUiSuite.RoutePattern.TurnDeleteLast.exec(record.path);
        if (turnDeleteMatch !== null && record.method === SoloUiSuite.Method.Delete) {
          const restoredNpcs = [{ ...SoloUiSuite.Sample.NpcOne, active: true }];
          npcRecords = restoredNpcs;
          turnItems = [];
          return {
            status: SoloUiSuite.Status.Ok,
            body: {
              deletedUserTurnId: SoloUiSuite.Sample.SoloTurnThreeId,
              deletedAssistantTurnId: SoloUiSuite.Sample.SoloTurnFourId,
              deletedSeqs: [SoloUiSuite.Sample.Three, SoloUiSuite.Sample.Four],
              restoredSceneState: currentSoloCampaign.sceneState,
              restoredEncounterNpcs: restoredNpcs,
            },
          };
        }

        const turnPostMatch = SoloUiSuite.RoutePattern.Turns.exec(record.path);
        if (turnPostMatch !== null && record.method === SoloUiSuite.Method.Post) {
          const newUserTurn = {
            id: SoloUiSuite.Sample.SoloTurnThreeId,
            seq: SoloUiSuite.Sample.Three,
            role: TurnRole.User,
            mode: TurnMode.Normal,
            sceneNumber: SoloUiSuite.Sample.One,
            rawText: record.body.text,
            beats: [
              {
                id: SoloUiSuite.Sample.SoloBeatThreeId,
                speakerType: SpeakerType.Player,
                characterId: null,
                speakerName: SoloUiSuite.Sample.SpeakerPlayer,
                text: record.body.text,
              },
            ],
          };
          const newAssistantTurn = {
            id: SoloUiSuite.Sample.SoloTurnFourId,
            seq: SoloUiSuite.Sample.Four,
            role: TurnRole.Assistant,
            mode: TurnMode.Narrator,
            sceneNumber: SoloUiSuite.Sample.One,
            rawText: SoloUiSuite.Sample.SoloAssistantLineFour,
            beats: [
              {
                id: SoloUiSuite.Sample.SoloBeatFourId,
                speakerType: SpeakerType.Narrator,
                characterId: null,
                speakerName: SoloUiSuite.Sample.SpeakerNarrator,
                text: SoloUiSuite.Sample.SoloAssistantLineFour,
              },
            ],
          };
          const liveNpc = { ...SoloUiSuite.Sample.NpcLive };
          npcRecords = [liveNpc];
          turnItems = [...turnItems, newUserTurn, newAssistantTurn];
          const committedPayload = JSON.stringify({
            userTurn: newUserTurn,
            assistantTurn: newAssistantTurn,
            sceneState: currentSoloCampaign.sceneState,
            encounterNpcs: [liveNpc],
          });
          const sseText = [
            `${SoloUiSuite.Header.SseCommittedPrefix}${committedPayload}${SoloUiSuite.NewlinePair}`,
            `${SoloUiSuite.Header.SseDonePrefix}${committedPayload}${SoloUiSuite.NewlinePair}`,
          ].join(SoloUiSuite.Empty);
          const encoder = new TextEncoder();
          const stream = new ReadableStream({
            start(controller) {
              controller.enqueue(encoder.encode(sseText));
              controller.close();
            },
          });
          return new Response(stream, {
            status: SoloUiSuite.Status.Ok,
            headers: { [SoloUiSuite.Header.ContentType]: SoloUiSuite.Header.EventStream },
          });
        }

        return null;
      },
    });

    await harness.app.init();

    const drawerEl = harness.shell.querySelector(SoloUiSuite.Id.Drawer);
    const ensembleTabLabels = drawerEl
      .querySelectorAll(SoloUiSuite.Selector.TabButton)
      .map((btn) => btn.querySelector(SoloUiSuite.Selector.Span).textContent);
    assert.deepEqual(ensembleTabLabels, SoloUiSuite.ExpectedTabs.Ensemble);
    assert.equal(harness.shell.querySelector(SoloUiSuite.Id.FindingsBadge).textContent, SoloUiSuite.UiText.OneBadge);

    await drawerEl.querySelector(`${SoloUiSuite.Id.DrawerTabPrefix}${SoloUiSuite.Tab.Brain}`).dispatchEvent(SoloUiSuite.Event.Click);
    await settleApp();

    const requestCountBeforeSolo = harness.requests.length;
    await harness.app.selectCampaign(SoloUiSuite.CampaignId.Solo);
    await settleApp();

    const soloTabLabels = drawerEl
      .querySelectorAll(SoloUiSuite.Selector.TabButton)
      .map((btn) => btn.querySelector(SoloUiSuite.Selector.Span).textContent);
    assert.deepEqual(soloTabLabels, SoloUiSuite.ExpectedTabs.Solo);
    assert.equal(
      drawerEl
        .querySelector(`${SoloUiSuite.Id.DrawerTabPrefix}${SoloUiSuite.Tab.Scene}`)
        .classList.contains(SoloUiSuite.Selector.ActiveClass),
      true,
    );
    assert.equal(
      harness.shell.querySelector(SoloUiSuite.Id.FindingsBadge).classList.contains(SoloUiSuite.Selector.HiddenClass),
      true,
    );
    assert.equal(drawerEl.textContent.includes(SoloUiSuite.Sample.ScenePresenceHeading), false);
    assert.equal(drawerEl.textContent.includes(SoloUiSuite.Sample.WalkOnsHeading), false);
    assert.equal(drawerEl.querySelector(SoloUiSuite.Id.SceneLocationInput).value, SoloUiSuite.Sample.Location);

    const soloRequests = harness.requests.slice(requestCountBeforeSolo);
    assert.equal(
      soloRequests.some((record) => SoloUiSuite.RoutePattern.EnsembleOnly.test(record.path)),
      false,
    );

    await drawerEl.querySelector(`${SoloUiSuite.Id.DrawerTabPrefix}${SoloUiSuite.Tab.Glossary}`).dispatchEvent(SoloUiSuite.Event.Click);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.Sample.TermOne));
    assert.equal(drawerEl.textContent.includes(SoloUiSuite.UiText.ShowingOneOfTwo), true);

    await drawerEl.querySelector(SoloUiSuite.Id.GlossaryLoadMore).dispatchEvent(SoloUiSuite.Event.Click);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.Sample.TermTwo));
    assert.equal(drawerEl.textContent.includes(SoloUiSuite.UiText.ShowingTwoOfTwo), true);
    assert.equal(drawerEl.querySelector(SoloUiSuite.Id.GlossaryLoadMore), null);

    const searchInput = drawerEl.querySelector(SoloUiSuite.Id.GlossarySearchInput);
    searchInput.value = SoloUiSuite.Sample.TermTwoSearch;
    await searchInput.dispatchEvent(SoloUiSuite.Event.Input);
    await searchInput.parentNode.dispatchEvent(SoloUiSuite.Event.Submit);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.UiText.ShowingOneOfOne));
    await findButton(drawerEl, SoloUiSuite.ButtonLabel.Clear).dispatchEvent(SoloUiSuite.Event.Click);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.UiText.ShowingOneOfTwo));

    await drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddToggle).dispatchEvent(SoloUiSuite.Event.Click);
    drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddTerm).value = SoloUiSuite.Sample.TermOne;
    await drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddTerm).dispatchEvent(SoloUiSuite.Event.Input);
    drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddDefinition).value = SoloUiSuite.Sample.DefDuplicate;
    await drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddDefinition).dispatchEvent(SoloUiSuite.Event.Input);
    await drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddForm).dispatchEvent(SoloUiSuite.Event.Submit);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.Sample.DuplicateError));

    drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddTerm).value = SoloUiSuite.Sample.TermThree;
    await drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddTerm).dispatchEvent(SoloUiSuite.Event.Input);
    drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddAliases).value = SoloUiSuite.Sample.AliasThree;
    await drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddAliases).dispatchEvent(SoloUiSuite.Event.Input);
    drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddAlways).checked = true;
    await drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddAlways).dispatchEvent(SoloUiSuite.Event.Change);
    await drawerEl.querySelector(SoloUiSuite.Id.GlossaryAddForm).dispatchEvent(SoloUiSuite.Event.Submit);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.Sample.TermThree));

    await drawerEl.querySelector(`${SoloUiSuite.Id.GlossaryEditPrefix}${SoloUiSuite.Sample.GlossaryIdOne}`).dispatchEvent(SoloUiSuite.Event.Click);
    drawerEl.querySelector(`${SoloUiSuite.Id.GlossaryEditTermPrefix}${SoloUiSuite.Sample.GlossaryIdOne}`).value = SoloUiSuite.Sample.TermOneRevised;
    await drawerEl.querySelector(`${SoloUiSuite.Id.GlossaryEditTermPrefix}${SoloUiSuite.Sample.GlossaryIdOne}`).dispatchEvent(SoloUiSuite.Event.Input);
    await drawerEl.querySelector(`${SoloUiSuite.Id.GlossaryEditFormPrefix}${SoloUiSuite.Sample.GlossaryIdOne}`).dispatchEvent(SoloUiSuite.Event.Submit);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.Sample.TermOneRevised));

    const modalRoot = harness.shell.querySelector(SoloUiSuite.Id.ModalRoot);
    await drawerEl.querySelector(`${SoloUiSuite.Id.GlossaryDeletePrefix}${SoloUiSuite.Sample.GlossaryIdTwo}`).dispatchEvent(SoloUiSuite.Event.Click);
    assert.notEqual(modalRoot.querySelector(SoloUiSuite.Selector.ModalCard), null);
    await findButton(modalRoot, SoloUiSuite.ButtonLabel.Cancel).dispatchEvent(SoloUiSuite.Event.Click);
    assert.equal(drawerEl.textContent.includes(SoloUiSuite.Sample.TermTwo), true);

    await drawerEl.querySelector(`${SoloUiSuite.Id.GlossaryDeletePrefix}${SoloUiSuite.Sample.GlossaryIdTwo}`).dispatchEvent(SoloUiSuite.Event.Click);
    await findButton(modalRoot, SoloUiSuite.ButtonLabel.DeleteEntry).dispatchEvent(SoloUiSuite.Event.Click);
    await waitUntil(() => !drawerEl.textContent.includes(SoloUiSuite.Sample.TermTwo));

    await drawerEl.querySelector(`${SoloUiSuite.Id.DrawerTabPrefix}${SoloUiSuite.Tab.Encounters}`).dispatchEvent(SoloUiSuite.Event.Click);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.Sample.NpcOne.name));
    assert.equal(drawerEl.textContent.includes(SoloUiSuite.UiText.ShowingOneOfTwo), true);

    const npcCard = drawerEl.querySelector(`${SoloUiSuite.Id.EncounterNpcCardPrefix}${SoloUiSuite.Sample.NpcOne.id}`);
    assert.ok(npcCard.querySelector(SoloUiSuite.Selector.NpcLockedBar).textContent.includes(SoloUiSuite.UiText.LockedBadge));
    assert.ok(npcCard.querySelector(SoloUiSuite.Selector.NpcLockedAppearance).textContent.includes(SoloUiSuite.Sample.NpcOne.appearance));
    assert.ok(npcCard.querySelector(SoloUiSuite.Selector.NpcMutableGrid).textContent.includes(SoloUiSuite.Sample.NpcOne.role));

    await drawerEl.querySelector(SoloUiSuite.Id.EncountersActiveMore).dispatchEvent(SoloUiSuite.Event.Click);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.Sample.NpcTwo.name));
    assert.equal(drawerEl.textContent.includes(SoloUiSuite.UiText.ShowingTwoOfTwo), true);

    await drawerEl.querySelector(SoloUiSuite.Id.EncountersForcedPresetOne).dispatchEvent(SoloUiSuite.Event.Click);
    drawerEl.querySelector(SoloUiSuite.Id.EncountersRowLabelSpeciesZero).value = SoloUiSuite.Sample.LabelDwarf;
    await drawerEl.querySelector(SoloUiSuite.Id.EncountersRowLabelSpeciesZero).dispatchEvent(SoloUiSuite.Event.Input);
    await drawerEl.querySelector(SoloUiSuite.Id.EncountersConfigCancel).dispatchEvent(SoloUiSuite.Event.Click);
    assert.equal(drawerEl.querySelector(SoloUiSuite.Id.EncountersRowLabelSpeciesZero).value, SoloUiSuite.Sample.LabelElf);

    await drawerEl.querySelector(SoloUiSuite.Id.EncountersForcedPresetOne).dispatchEvent(SoloUiSuite.Event.Click);
    await drawerEl.querySelector(SoloUiSuite.Id.EncountersAddRowSpecies).dispatchEvent(SoloUiSuite.Event.Click);
    drawerEl.querySelector(SoloUiSuite.Id.EncountersRowLabelSpeciesOne).value = SoloUiSuite.Sample.LabelDwarf;
    await drawerEl.querySelector(SoloUiSuite.Id.EncountersRowLabelSpeciesOne).dispatchEvent(SoloUiSuite.Event.Input);
    drawerEl.querySelector(SoloUiSuite.Id.EncountersPublicOdds).value = SoloUiSuite.Sample.FiveText;
    await drawerEl.querySelector(SoloUiSuite.Id.EncountersPublicOdds).dispatchEvent(SoloUiSuite.Event.Input);
    await drawerEl.querySelector(SoloUiSuite.Id.EncountersConfigForm).dispatchEvent(SoloUiSuite.Event.Submit);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.UiText.ConfigSaved));
    assert.equal(currentSoloCampaign.encounterPublicOdds, SoloUiSuite.Sample.Five);
    assert.equal(currentSoloCampaign.encounterConfig.forcedRelation, SoloUiSuite.Preset.Friendly);
    assert.equal(currentSoloCampaign.encounterConfig.species.length, SoloUiSuite.Sample.Two);

    await drawerEl.querySelector(SoloUiSuite.Id.EncountersAddNpcToggle).dispatchEvent(SoloUiSuite.Event.Click);
    drawerEl.querySelector(SoloUiSuite.Id.EncountersAddNpcName).value = SoloUiSuite.Sample.NpcAddedName;
    await drawerEl.querySelector(SoloUiSuite.Id.EncountersAddNpcName).dispatchEvent(SoloUiSuite.Event.Input);
    drawerEl.querySelector(SoloUiSuite.Id.EncountersAddNpcSpecies).value = SoloUiSuite.Sample.NpcAddedSpecies;
    await drawerEl.querySelector(SoloUiSuite.Id.EncountersAddNpcSpecies).dispatchEvent(SoloUiSuite.Event.Input);
    drawerEl.querySelector(SoloUiSuite.Id.EncountersAddNpcAppearance).value = SoloUiSuite.Sample.NpcAddedAppearance;
    await drawerEl.querySelector(SoloUiSuite.Id.EncountersAddNpcAppearance).dispatchEvent(SoloUiSuite.Event.Input);
    await drawerEl.querySelector(SoloUiSuite.Id.EncountersAddNpcForm).dispatchEvent(SoloUiSuite.Event.Submit);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.Sample.NpcAddedName));

    await drawerEl.querySelector(`${SoloUiSuite.Id.EncounterNpcEditBtnPrefix}${SoloUiSuite.Sample.NpcOne.id}`).dispatchEvent(SoloUiSuite.Event.Click);
    const editRoleInput = drawerEl.querySelector(
      `${SoloUiSuite.Id.EncounterNpcEditRolePrefix}${SoloUiSuite.Sample.NpcOne.id}${SoloUiSuite.FieldKey.RoleSuffix}`,
    );
    editRoleInput.value = SoloUiSuite.Sample.NpcEditedRole;
    await editRoleInput.dispatchEvent(SoloUiSuite.Event.Input);
    await drawerEl.querySelector(`${SoloUiSuite.Id.EncounterNpcEditFormPrefix}${SoloUiSuite.Sample.NpcOne.id}`).dispatchEvent(SoloUiSuite.Event.Submit);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.Sample.NpcEditedRole));

    await drawerEl.querySelector(`${SoloUiSuite.Id.EncounterNpcLeavePrefix}${SoloUiSuite.Sample.NpcOne.id}`).dispatchEvent(SoloUiSuite.Event.Click);
    assert.equal(modalRoot.querySelector(SoloUiSuite.Selector.ModalCard), null);
    await waitUntil(() => drawerEl.querySelector(`${SoloUiSuite.Id.EncounterNpcPastCardPrefix}${SoloUiSuite.Sample.NpcOne.id}`) !== null);
    assert.equal(drawerEl.textContent.includes(SoloUiSuite.UiText.PastTwo), true);

    await drawerEl.querySelector(`${SoloUiSuite.Id.EncounterNpcReenterPrefix}${SoloUiSuite.Sample.NpcOne.id}`).dispatchEvent(SoloUiSuite.Event.Click);
    assert.equal(modalRoot.querySelector(SoloUiSuite.Selector.ModalCard), null);
    await waitUntil(() => drawerEl.querySelector(`${SoloUiSuite.Id.EncounterNpcCardPrefix}${SoloUiSuite.Sample.NpcOne.id}`) !== null);
    assert.equal(drawerEl.textContent.includes(SoloUiSuite.UiText.PastOne), true);

    await drawerEl.querySelector(`${SoloUiSuite.Id.EncounterNpcDeletePrefix}${SoloUiSuite.Sample.NpcTwo.id}`).dispatchEvent(SoloUiSuite.Event.Click);
    assert.notEqual(modalRoot.querySelector(SoloUiSuite.Selector.ModalCard), null);
    await findButton(modalRoot, SoloUiSuite.ButtonLabel.DeleteNpc).dispatchEvent(SoloUiSuite.Event.Click);
    await waitUntil(() => !drawerEl.textContent.includes(SoloUiSuite.Sample.NpcTwo.name));

    const composerInput = harness.shell.querySelector(SoloUiSuite.Id.ComposerText);
    composerInput.value = SoloUiSuite.Sample.SoloComposerLine;
    await composerInput.dispatchEvent(SoloUiSuite.Event.Input);
    await findButton(harness.shell.querySelector(SoloUiSuite.Id.ComposerBar), SoloUiSuite.ButtonLabel.Send).dispatchEvent(SoloUiSuite.Event.Click);
    await waitUntil(() => drawerEl.textContent.includes(SoloUiSuite.Sample.NpcLive.name));
    assert.equal(drawerEl.textContent.includes(SoloUiSuite.UiText.ActiveOne), true);

    const chatEl = harness.shell.querySelector(SoloUiSuite.Id.ChatView);
    const editButtons = chatEl
      .querySelectorAll(SoloUiSuite.Selector.Button)
      .filter((button) => button.textContent === SoloUiSuite.ButtonLabel.Edit);
    await editButtons[SoloUiSuite.Sample.Zero].dispatchEvent(SoloUiSuite.Event.Click);
    const editForm = chatEl.querySelector(SoloUiSuite.Selector.InlineEditor);
    editForm.querySelector(SoloUiSuite.Selector.Textarea).value = SoloUiSuite.Sample.SoloEditedLine;
    await editForm.querySelector(SoloUiSuite.Selector.Textarea).dispatchEvent(SoloUiSuite.Event.Input);
    await editForm.dispatchEvent(SoloUiSuite.Event.Submit);
    await settleApp();

    const deleteTurnButtons = chatEl
      .querySelectorAll(SoloUiSuite.Selector.Button)
      .filter((button) => button.textContent === SoloUiSuite.ButtonLabel.Delete);
    await deleteTurnButtons[SoloUiSuite.Sample.Zero].dispatchEvent(SoloUiSuite.Event.Click);
    await findButton(modalRoot, SoloUiSuite.ButtonLabel.DeleteTurn).dispatchEvent(SoloUiSuite.Event.Click);
    await waitUntil(
      () => drawerEl.textContent.includes(SoloUiSuite.Sample.NpcOne.name) && !drawerEl.textContent.includes(SoloUiSuite.Sample.NpcLive.name),
    );

    const allSoloPhaseRequests = harness.requests.slice(requestCountBeforeSolo);
    assert.equal(
      allSoloPhaseRequests.some((record) => SoloUiSuite.RoutePattern.EnsembleOnly.test(record.path)),
      false,
    );

    await harness.app.selectCampaign(SoloUiSuite.CampaignId.Ensemble);
    await settleApp();
    const restoredTabLabels = drawerEl
      .querySelectorAll(SoloUiSuite.Selector.TabButton)
      .map((btn) => btn.querySelector(SoloUiSuite.Selector.Span).textContent);
    assert.deepEqual(restoredTabLabels, SoloUiSuite.ExpectedTabs.Ensemble);
    assert.equal(
      drawerEl
        .querySelector(`${SoloUiSuite.Id.DrawerTabPrefix}${SoloUiSuite.Tab.Scene}`)
        .classList.contains(SoloUiSuite.Selector.ActiveClass),
      true,
    );
    assert.deepEqual(harness.unexpected, []);
  });
});

const InspectorGeneratorUiSuite = Object.freeze({
  Empty: '',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Five: 5,
  CampaignId: Object.freeze({
    SoloOne: 'camp-solo-gen-1',
    SoloTwo: 'camp-solo-gen-2',
  }),
  CampaignType: Object.freeze({
    Solo: 'solo',
  }),
  Status: Object.freeze({
    Ok: 200,
    Created: 201,
  }),
  Method: Object.freeze({
    Get: 'GET',
    Post: 'POST',
    Patch: 'PATCH',
  }),
  Event: Object.freeze({
    Click: 'click',
    Input: 'input',
    Submit: 'submit',
  }),
  Selector: Object.freeze({
    Div: 'div',
    Button: 'button',
    Drawer: '#inspector-drawer',
    DrawerTabGlossary: '#drawer-tab-glossary',
    DrawerTabEncounters: '#drawer-tab-encounters',
    GlossaryGenerateToggle: '#glossary-generate-toggle',
    GlossaryGenerateForm: '#glossary-generate-form',
    GlossaryGenerateGuidance: '#glossary-generate-guidance',
    GlossaryGenerateCount: '#glossary-generate-count',
    GlossaryGenerateModel: '#glossary-generate-model',
    GlossaryGenerateSubmit: '#glossary-generate-submit',
    GlossaryPreviewList: '#glossary-preview-list',
    GlossaryPreviewCardZero: '#glossary-preview-card-0',
    GlossaryPreviewAddZero: '#glossary-preview-add-0',
    GlossaryPreviewDiscardZero: '#glossary-preview-discard-0',
    EncountersDeriveToggle: '#encounters-derive-toggle',
    EncountersDeriveForm: '#encounters-derive-form',
    EncountersDerivePrompt: '#encounters-derive-prompt',
    EncountersDeriveModel: '#encounters-derive-model',
    EncountersDerivePreview: '#encounters-derive-preview',
    EncountersDeriveCancel: '#encounters-derive-preview-cancel',
    EncountersDeriveApply: '#encounters-derive-preview-apply',
    EncountersForcedInput: '#encounters-forced-relation',
    EncountersGenNpcsToggle: '#encounters-generate-npcs-toggle',
    EncountersGenNpcsForm: '#encounters-generate-npcs-form',
    EncountersGenNpcsPrompt: '#encounters-generate-npcs-prompt',
    EncountersGenNpcsModel: '#encounters-generate-npcs-model',
    EncountersPreviewCardZero: '#encounters-preview-npc-0',
    EncountersPreviewCardOne: '#encounters-preview-npc-1',
    EncountersPreviewNameZero: '#encounters-preview-npc-field-0-name',
    EncountersPreviewRoleZero: '#encounters-preview-npc-field-0-role',
    EncountersPreviewDiscardOne: '#encounters-preview-npc-discard-1',
    EncountersPreviewAdd: '#encounters-preview-npcs-add',
  }),
  Route: Object.freeze({
    Campaigns: '/api/campaigns',
    Characters: '/api/campaigns/camp-solo-gen-1/characters',
    Turns: '/api/campaigns/camp-solo-gen-1/turns',
    Glossary: '/api/campaigns/camp-solo-gen-1/glossary',
    EncounterNpcs: '/api/campaigns/camp-solo-gen-1/encounter-npcs',
    GeneratorGlossary: '/api/campaigns/camp-solo-gen-1/generator/glossary',
    GeneratorEncounterConfig: '/api/campaigns/camp-solo-gen-1/generator/encounter-config',
    GeneratorEncounterNpcs: '/api/campaigns/camp-solo-gen-1/generator/encounter-npcs',
  }),
  Sample: Object.freeze({
    Guidance: 'Harbor factions and tide signals',
    CountThreeText: '3',
    ModelOverride: 'vendor/custom-director',
    RegionPrompt: 'Flooded lower wards where elves guard the locks.',
    CustomNpcPrompt: 'Dockside toll collectors.',
    EditedName: 'Captain Lyra',
    EditedRole: 'Lock Master',
    EntryOne: Object.freeze({
      id: 'gen-gloss-1',
      term: 'Tide Bell',
      aliases: Object.freeze(['Brass Bell']),
      definition: 'Warning bell rung before surges.',
      alwaysActive: false,
    }),
    EntryTwo: Object.freeze({
      id: 'gen-gloss-2',
      term: 'Lock Guild',
      aliases: Object.freeze([]),
      definition: 'Keepers of the sea gates.',
      alwaysActive: true,
    }),
    DerivedConfig: Object.freeze({
      species: Object.freeze([{ label: 'Elf', weight: 85 }, { label: 'Human', weight: 15 }]),
      genders: Object.freeze([{ label: 'Female', weight: 70 }, { label: 'Male', weight: 30 }]),
      ageBrackets: Object.freeze([{ label: 'Adult', weight: 100 }]),
      stances: Object.freeze([{ label: 'wary', weight: 100 }]),
      groupSizeMin: 2,
      groupSizeMax: 4,
      regionNotes: 'Elves guard every sea lock.',
      forcedRelation: 'Wary / guarded',
    }),
    NpcOne: Object.freeze({
      handle: 'lock-elf',
      name: 'Lyra',
      species: 'Elf',
      gender: 'Female',
      age: 'Adult',
      appearance: 'Silver cloak and brass key.',
      role: 'Gatekeeper',
      demeanor: 'Guarded',
      status: 'Inspecting passes.',
    }),
    NpcTwo: Object.freeze({
      handle: 'lock-guard',
      name: 'Dorian',
      species: 'Human',
      gender: 'Male',
      age: '30s',
      appearance: 'Oilskin coat.',
      role: 'Guard',
      demeanor: 'Stoic',
      status: 'Holding a lantern.',
    }),
  }),
});

describe('In-Play Inspector Generators (GlossaryTab, EncountersTab, InspectorDrawer, WorldsApp)', () => {
  it('previews generated Glossary entries without saving until Add, discards cleanly, and clears on campaign switch', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const host = documentRef.createElement(InspectorGeneratorUiSuite.Selector.Div);
    const createdPayloads = [];
    const generateCalls = [];
    let resolveDeferredGenerate = null;
    let useDeferred = false;

    const tab = new GlossaryTab({
      documentRef,
      callbacks: {
        onLoadGlossary: async () => {},
        onCreateGlossaryEntry: async (payload) => {
          createdPayloads.push(payload);
        },
        onUpdateGlossaryEntry: async () => {},
        onRequestDeleteGlossaryEntry: () => {},
        onGenerateEntries: async (requestPayload) => {
          generateCalls.push(requestPayload);
          if (useDeferred) {
            return await new Promise((resolve) => {
              resolveDeferredGenerate = resolve;
            });
          }
          return [
            { ...InspectorGeneratorUiSuite.Sample.EntryOne },
            { ...InspectorGeneratorUiSuite.Sample.EntryTwo },
          ];
        },
      },
      requestRender: () => {
        host.replaceChildren(tab.build());
      },
    });

    tab.setCampaign(InspectorGeneratorUiSuite.CampaignId.SoloOne);
    tab.setPage({ items: [], total: InspectorGeneratorUiSuite.Zero, nextCursor: null });

    await host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateToggle).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateGuidance).value = InspectorGeneratorUiSuite.Sample.Guidance;
    await host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateGuidance).dispatchEvent(InspectorGeneratorUiSuite.Event.Input);
    host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateCount).value = InspectorGeneratorUiSuite.Sample.CountThreeText;
    await host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateCount).dispatchEvent(InspectorGeneratorUiSuite.Event.Input);
    host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateModel).value = InspectorGeneratorUiSuite.Sample.ModelOverride;
    await host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateModel).dispatchEvent(InspectorGeneratorUiSuite.Event.Input);
    await host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateForm).dispatchEvent(InspectorGeneratorUiSuite.Event.Submit);

    assert.equal(generateCalls.length, InspectorGeneratorUiSuite.One);
    assert.deepEqual(generateCalls[InspectorGeneratorUiSuite.Zero], {
      guidance: InspectorGeneratorUiSuite.Sample.Guidance,
      count: InspectorGeneratorUiSuite.Three,
      modelOverride: InspectorGeneratorUiSuite.Sample.ModelOverride,
    });
    assert.equal(createdPayloads.length, InspectorGeneratorUiSuite.Zero);
    assert.notEqual(host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryPreviewList), null);
    assert.equal(host.textContent.includes(InspectorGeneratorUiSuite.Sample.EntryOne.term), true);
    assert.equal(host.textContent.includes(InspectorGeneratorUiSuite.Sample.EntryTwo.term), true);

    await host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryPreviewAddZero).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    assert.equal(createdPayloads.length, InspectorGeneratorUiSuite.One);
    assert.equal(createdPayloads[InspectorGeneratorUiSuite.Zero].term, InspectorGeneratorUiSuite.Sample.EntryOne.term);
    assert.equal(host.textContent.includes(InspectorGeneratorUiSuite.Sample.EntryOne.term), false);
    assert.equal(host.textContent.includes(InspectorGeneratorUiSuite.Sample.EntryTwo.term), true);

    await host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryPreviewDiscardZero).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    assert.equal(createdPayloads.length, InspectorGeneratorUiSuite.One);
    assert.equal(host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryPreviewList), null);

    useDeferred = true;
    const pendingGen = host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateForm).dispatchEvent(InspectorGeneratorUiSuite.Event.Submit);
    tab.setCampaign(InspectorGeneratorUiSuite.CampaignId.SoloTwo);
    assert.equal(host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateForm), null);
    resolveDeferredGenerate([{ ...InspectorGeneratorUiSuite.Sample.EntryOne }]);
    await pendingGen;
    assert.equal(host.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryPreviewList), null);
  });

  it('previews derived EncounterConfig without saving until Apply and previews editable NPCs until Add to Scene', async () => {
    const { documentRef } = createFakeDomEnvironment();
    const host = documentRef.createElement(InspectorGeneratorUiSuite.Selector.Div);
    const savedConfigs = [];
    const createdNpcs = [];
    const deriveCalls = [];
    const npcGenCalls = [];

    const tab = new EncountersTab({
      documentRef,
      callbacks: {
        onSaveEncounterConfig: async (payload) => {
          savedConfigs.push(payload);
        },
        onLoadMoreEncounterNpcs: async () => {},
        onCreateEncounterNpc: async (payload) => {
          createdNpcs.push(payload);
        },
        onUpdateEncounterNpc: async () => {},
        onRequestDeleteEncounterNpc: () => {},
        onDeriveConfig: async (payload) => {
          deriveCalls.push(payload);
          return InspectorGeneratorUiSuite.Sample.DerivedConfig;
        },
        onGenerateNpcs: async (payload) => {
          npcGenCalls.push(payload);
          return [
            { ...InspectorGeneratorUiSuite.Sample.NpcOne },
            { ...InspectorGeneratorUiSuite.Sample.NpcTwo },
          ];
        },
      },
      requestRender: () => {
        host.replaceChildren(tab.build());
      },
    });

    const soloCampaign = buildSoloTestCampaign(
      InspectorGeneratorUiSuite.CampaignId.SoloOne,
      InspectorGeneratorUiSuite.CampaignType.Solo,
    );
    tab.setCampaign(soloCampaign);
    tab.setNpcsPages({
      activePage: { items: [], total: InspectorGeneratorUiSuite.Zero, nextCursor: null },
      pastPage: { items: [], total: InspectorGeneratorUiSuite.Zero, nextCursor: null },
    });

    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveToggle).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDerivePrompt).value = InspectorGeneratorUiSuite.Sample.RegionPrompt;
    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDerivePrompt).dispatchEvent(InspectorGeneratorUiSuite.Event.Input);
    host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveModel).value = InspectorGeneratorUiSuite.Sample.ModelOverride;
    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveModel).dispatchEvent(InspectorGeneratorUiSuite.Event.Input);
    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveForm).dispatchEvent(InspectorGeneratorUiSuite.Event.Submit);

    assert.equal(deriveCalls.length, InspectorGeneratorUiSuite.One);
    assert.deepEqual(deriveCalls[InspectorGeneratorUiSuite.Zero], {
      regionPrompt: InspectorGeneratorUiSuite.Sample.RegionPrompt,
      modelOverride: InspectorGeneratorUiSuite.Sample.ModelOverride,
    });
    assert.equal(savedConfigs.length, InspectorGeneratorUiSuite.Zero);
    assert.notEqual(host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDerivePreview), null);
    assert.equal(
      host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDerivePreview).textContent.includes(
        InspectorGeneratorUiSuite.Sample.DerivedConfig.regionNotes,
      ),
      true,
    );

    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveCancel).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    assert.equal(savedConfigs.length, InspectorGeneratorUiSuite.Zero);
    assert.equal(host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDerivePreview), null);

    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveForm).dispatchEvent(InspectorGeneratorUiSuite.Event.Submit);
    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveApply).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    assert.equal(savedConfigs.length, InspectorGeneratorUiSuite.One);
    assert.deepEqual(savedConfigs[InspectorGeneratorUiSuite.Zero].encounterConfig, InspectorGeneratorUiSuite.Sample.DerivedConfig);
    assert.equal(host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDerivePreview), null);
    assert.equal(
      host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersForcedInput).value,
      InspectorGeneratorUiSuite.Sample.DerivedConfig.forcedRelation,
    );

    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersGenNpcsToggle).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersGenNpcsPrompt).value = InspectorGeneratorUiSuite.Sample.CustomNpcPrompt;
    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersGenNpcsPrompt).dispatchEvent(InspectorGeneratorUiSuite.Event.Input);
    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersGenNpcsForm).dispatchEvent(InspectorGeneratorUiSuite.Event.Submit);

    assert.equal(npcGenCalls.length, InspectorGeneratorUiSuite.One);
    assert.equal(createdNpcs.length, InspectorGeneratorUiSuite.Zero);
    assert.notEqual(host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewCardZero), null);
    assert.notEqual(host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewCardOne), null);

    host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewNameZero).value = InspectorGeneratorUiSuite.Sample.EditedName;
    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewNameZero).dispatchEvent(InspectorGeneratorUiSuite.Event.Input);
    host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewRoleZero).value = InspectorGeneratorUiSuite.Sample.EditedRole;
    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewRoleZero).dispatchEvent(InspectorGeneratorUiSuite.Event.Input);
    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewDiscardOne).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    assert.equal(host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewCardOne), null);

    await host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewAdd).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    assert.equal(createdNpcs.length, InspectorGeneratorUiSuite.One);
    assert.equal(createdNpcs[InspectorGeneratorUiSuite.Zero].name, InspectorGeneratorUiSuite.Sample.EditedName);
    assert.equal(createdNpcs[InspectorGeneratorUiSuite.Zero].role, InspectorGeneratorUiSuite.Sample.EditedRole);
    assert.equal(createdNpcs[InspectorGeneratorUiSuite.Zero].handle, InspectorGeneratorUiSuite.Sample.NpcOne.handle);
    assert.equal(host.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewCardZero), null);
  });

  it('wires WorldsApp -> InspectorDrawer -> GlossaryTab & EncountersTab to campaign generator API endpoints', async () => {
    let campaignRecord = buildSoloTestCampaign(
      InspectorGeneratorUiSuite.CampaignId.SoloOne,
      InspectorGeneratorUiSuite.CampaignType.Solo,
    );
    let glossaryItems = [];
    let npcItems = [];

    const harness = createBrowserHarness({
      /**
       * @param {object} record
       * @returns {Promise<{status: number, body: object} | null>}
       */
      routeOverride: async (record) => {
        if (record.method === InspectorGeneratorUiSuite.Method.Get && record.path === InspectorGeneratorUiSuite.Route.Campaigns) {
          return { status: InspectorGeneratorUiSuite.Status.Ok, body: buildPage([campaignRecord]) };
        }
        if (record.method === InspectorGeneratorUiSuite.Method.Get && record.path === InspectorGeneratorUiSuite.Route.Characters) {
          return { status: InspectorGeneratorUiSuite.Status.Ok, body: buildPage([]) };
        }
        if (record.method === InspectorGeneratorUiSuite.Method.Get && record.path === InspectorGeneratorUiSuite.Route.Turns) {
          return { status: InspectorGeneratorUiSuite.Status.Ok, body: buildPage([]) };
        }
        if (record.path === InspectorGeneratorUiSuite.Route.Glossary) {
          if (record.method === InspectorGeneratorUiSuite.Method.Get) {
            return { status: InspectorGeneratorUiSuite.Status.Ok, body: buildPage(glossaryItems) };
          }
          if (record.method === InspectorGeneratorUiSuite.Method.Post) {
            const created = { ...record.body, id: InspectorGeneratorUiSuite.Sample.EntryOne.id };
            glossaryItems = [...glossaryItems, created];
            return { status: InspectorGeneratorUiSuite.Status.Created, body: created };
          }
        }
        if (record.path === InspectorGeneratorUiSuite.Route.EncounterNpcs) {
          if (record.method === InspectorGeneratorUiSuite.Method.Get) {
            return { status: InspectorGeneratorUiSuite.Status.Ok, body: buildPage(npcItems) };
          }
          if (record.method === InspectorGeneratorUiSuite.Method.Post) {
            const created = { ...record.body, id: InspectorGeneratorUiSuite.Sample.NpcOne.handle, active: true };
            npcItems = [...npcItems, created];
            return { status: InspectorGeneratorUiSuite.Status.Created, body: created };
          }
        }
        if (record.method === InspectorGeneratorUiSuite.Method.Patch && record.path === `${InspectorGeneratorUiSuite.Route.Campaigns}/${InspectorGeneratorUiSuite.CampaignId.SoloOne}`) {
          campaignRecord = { ...campaignRecord, ...record.body };
          return { status: InspectorGeneratorUiSuite.Status.Ok, body: campaignRecord };
        }
        if (record.method === InspectorGeneratorUiSuite.Method.Post && record.path === InspectorGeneratorUiSuite.Route.GeneratorGlossary) {
          return { status: InspectorGeneratorUiSuite.Status.Ok, body: [{ ...InspectorGeneratorUiSuite.Sample.EntryOne }] };
        }
        if (record.method === InspectorGeneratorUiSuite.Method.Post && record.path === InspectorGeneratorUiSuite.Route.GeneratorEncounterConfig) {
          return { status: InspectorGeneratorUiSuite.Status.Ok, body: InspectorGeneratorUiSuite.Sample.DerivedConfig };
        }
        if (record.method === InspectorGeneratorUiSuite.Method.Post && record.path === InspectorGeneratorUiSuite.Route.GeneratorEncounterNpcs) {
          return { status: InspectorGeneratorUiSuite.Status.Ok, body: [{ ...InspectorGeneratorUiSuite.Sample.NpcOne }] };
        }
        return null;
      },
    });

    await harness.app.init();
    const drawerEl = harness.shell.querySelector(InspectorGeneratorUiSuite.Selector.Drawer);

    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.DrawerTabGlossary).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    await waitUntil(() => drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateToggle) !== null);
    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateToggle).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryGenerateForm).dispatchEvent(InspectorGeneratorUiSuite.Event.Submit);
    await waitUntil(() => drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryPreviewAddZero) !== null);
    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.GlossaryPreviewAddZero).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    await waitUntil(() => drawerEl.textContent.includes(InspectorGeneratorUiSuite.Sample.EntryOne.term));

    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.DrawerTabEncounters).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    await waitUntil(() => drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveToggle) !== null);
    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveToggle).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveForm).dispatchEvent(InspectorGeneratorUiSuite.Event.Submit);
    await waitUntil(() => drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveApply) !== null);
    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.EncountersDeriveApply).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    await waitUntil(() => campaignRecord.encounterConfig.forcedRelation === InspectorGeneratorUiSuite.Sample.DerivedConfig.forcedRelation);

    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.EncountersGenNpcsToggle).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.EncountersGenNpcsForm).dispatchEvent(InspectorGeneratorUiSuite.Event.Submit);
    await waitUntil(() => drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewAdd) !== null);
    await drawerEl.querySelector(InspectorGeneratorUiSuite.Selector.EncountersPreviewAdd).dispatchEvent(InspectorGeneratorUiSuite.Event.Click);
    await waitUntil(() => drawerEl.textContent.includes(InspectorGeneratorUiSuite.Sample.NpcOne.name));

    assert.equal(
      harness.requests.some((req) => req.path === InspectorGeneratorUiSuite.Route.GeneratorGlossary && req.method === InspectorGeneratorUiSuite.Method.Post),
      true,
    );
    assert.equal(
      harness.requests.some((req) => req.path === InspectorGeneratorUiSuite.Route.GeneratorEncounterConfig && req.method === InspectorGeneratorUiSuite.Method.Post),
      true,
    );
    assert.equal(
      harness.requests.some((req) => req.path === InspectorGeneratorUiSuite.Route.GeneratorEncounterNpcs && req.method === InspectorGeneratorUiSuite.Method.Post),
      true,
    );
    assert.deepEqual(harness.unexpected, []);
  });
});

const BuilderUiSuite = Object.freeze({
  DraftStorageKey: 'worlds_campaign_builder_draft_v1',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  CampaignType: Object.freeze({
    Solo: 'solo',
    Ensemble: 'ensemble',
  }),
  OpeningMode: Object.freeze({
    Automatic: 'automatic',
    Player: 'player',
    Assisted: 'assisted',
  }),
  TurnRole: Object.freeze({
    Assistant: 'assistant',
    User: 'user',
  }),
  Method: Object.freeze({
    Get: 'GET',
    Post: 'POST',
  }),
  Status: Object.freeze({
    Ok: 200,
    Created: 201,
  }),
  Key: Object.freeze({
    Escape: 'Escape',
  }),
  Event: Object.freeze({
    Click: 'click',
    Input: 'input',
    Change: 'change',
  }),
  Route: Object.freeze({
    Campaigns: '/api/campaigns',
    FromWizard: '/api/campaigns/from-wizard',
    GeneratorScenario: '/api/generator/scenario',
    GeneratorPlayer: '/api/generator/player',
    GeneratorCharacter: '/api/generator/character',
    GeneratorCharacterField: '/api/generator/character-field',
    GeneratorEncounterConfig: '/api/generator/encounter-config',
    GeneratorGlossary: '/api/generator/glossary',
    GeneratorOpening: '/api/generator/opening',
  }),
  Selector: Object.freeze({
    ModalRoot: '#modal-root',
    BuilderBtn: '#campaign-builder-btn',
    NewCampaignBtn: '#new-campaign-btn',
    OpenBuilderFromCampaignModal: '#campaign-open-builder-btn',
    CampaignTypeSelect: '#builder-campaign-type',
    ModelOverrideInput: '#builder-model-override',
    ResetDraftBtn: '#builder-reset-btn',
    CloseBtn: '#builder-close-btn',
    ConfirmHost: '#builder-confirm-host',
    ResumeBanner: '#builder-resume-banner',
    ResumeDraftBtn: '#builder-resume-draft-btn',
    StartNewBtn: '#builder-start-new-btn',
    SummaryDetails: '#builder-summary-details',
    StepIndicator: '#builder-step-indicator',
    ErrorAlert: '#builder-error-alert',
    StepPillOne: '#builder-step-pill-1',
    StepPillTwo: '#builder-step-pill-2',
    StepPillThree: '#builder-step-pill-3',
    StepPillFour: '#builder-step-pill-4',
    StepPillFive: '#builder-step-pill-5',
    PlotIdeaInput: '#builder-plot-idea',
    HooksCountInput: '#builder-hooks-count',
    GenerateScenarioBtn: '#builder-generate-scenario-btn',
    ScenarioTitleInput: '#builder-scenario-title',
    ScenarioPremiseInput: '#builder-scenario-premise',
    ScenarioStyleInput: '#builder-scenario-style',
    Step1NextBtn: '#builder-step1-next-btn',
    PlayerNameHintInput: '#builder-player-name-hint',
    PlayerConceptInput: '#builder-player-concept',
    GeneratePlayerBtn: '#builder-generate-player-btn',
    PlayerNameInput: '#builder-player-name',
    PlayerSlugInput: '#builder-player-slug',
    Step2NextBtn: '#builder-step2-next-btn',
    Step2SkipBtn: '#builder-step2-skip-btn',
    CastSkipBtn: '#builder-cast-skip-btn',
    CastConceptInput: '#builder-cast-concept',
    GenerateCastBtn: '#builder-generate-cast-btn',
    CastNameInput: '#builder-cast-name',
    CastSlugInput: '#builder-cast-slug',
    CastCardAgeInput: '#builder-cast-card-field-age',
    CastCardHairInput: '#builder-cast-card-field-hair',
    CastRegenHairBtn: '#builder-cast-regen-hair',
    CastRegenExampleBtn: '#builder-cast-regen-speechExample',
    CastExampleZeroInput: '#builder-cast-example-0',
    CastLoreKindSelect: '#builder-cast-lore-kind',
    CastLoreAboutInput: '#builder-cast-lore-about',
    CastLoreTextInput: '#builder-cast-lore-text',
    CastLoreAddBtn: '#builder-cast-lore-add',
    CastLoreList: '#builder-cast-lore-list',
    CastAcceptBtn: '#builder-cast-accept-btn',
    Step3NextBtn: '#builder-step3-next-btn',
    EncounterRegionPromptInput: '#builder-encounter-region-prompt',
    WeightedAddSpeciesBtn: '#builder-weighted-add-species',
    GenerateEncounterBtn: '#builder-generate-encounter-btn',
    ForcedRelationInput: '#builder-forced-relation',
    GlossaryGuidanceInput: '#builder-glossary-guidance',
    GlossaryCountInput: '#builder-glossary-count',
    GenerateGlossaryBtn: '#builder-generate-glossary-btn',
    GlossaryTermZeroInput: '#builder-glossary-term-0',
    GlossaryTermOneInput: '#builder-glossary-term-1',
    GlossaryDefOneInput: '#builder-glossary-definition-1',
    GlossaryItemGuidanceZero: '#builder-glossary-item-guidance-0',
    GlossaryRegenZeroBtn: '#builder-glossary-regen-0',
    Step4NextBtn: '#builder-step4-next-btn',
    OpeningLocationInput: '#builder-opening-location',
    OpeningDayInput: '#builder-opening-day',
    OpeningTimeLabelInput: '#builder-opening-time-label',
    OpeningSceneTypeSelect: '#builder-opening-scene-type',
    OpeningModeAutomaticBtn: '#builder-opening-mode-automatic',
    OpeningModePlayerBtn: '#builder-opening-mode-player',
    OpeningModeAssistedBtn: '#builder-opening-mode-assisted',
    GenerateOpeningBtn: '#builder-generate-opening-btn',
    OpeningMessageTextarea: '#builder-opening-message',
    AssistedPromptInput: '#builder-assisted-prompt',
    AssistedDraftInput: '#builder-assisted-draft',
    AssistedGenerateBtn: '#builder-assisted-generate-btn',
    AddNarratorTurnBtn: '#builder-add-narrator-turn-btn',
    AddPlayerTurnBtn: '#builder-add-player-turn-btn',
    TurnZeroUpBtn: '#builder-turn-up-0',
    TurnOneUpBtn: '#builder-turn-up-1',
    TurnZeroTextInput: '#builder-turn-text-0',
    TurnOneTextInput: '#builder-turn-text-1',
    AddOpeningNpcBtn: '#builder-add-opening-npc-btn',
    OpeningNpcZeroNameInput: '#builder-opening-npc-field-0-name',
    OpeningNpcZeroSpeciesInput: '#builder-opening-npc-field-0-species',
    OpeningNpcZeroAppearanceInput: '#builder-opening-npc-field-0-appearance',
    OpeningNpcZeroHandleInput: '#builder-opening-npc-field-0-handle',
    RequiredMarkerClass: '.required-marker',
    CancelBtn: '#builder-cancel-btn',
    CreateCampaignBtn: '#builder-create-btn',
    ChatView: '#chat-view',
    Drawer: '#inspector-drawer',
    DrawerTabEncounters: '#drawer-tab-encounters',
  }),
  Label: Object.freeze({
    Cancel: 'Cancel',
    ResetDraftConfirm: 'Reset Draft',
    LoadingClass: 'is-loading',
    Generating: 'Generating...',
  }),
  Fixture: Object.freeze({
    PlotIdea: 'Clockwork border post guarding a misty pass.',
    HooksCount: '3',
    ModelOverride: 'anthropic/claude-test-model',
    ScenarioTitle: 'Mistgate Watch',
    ScenarioPremise: 'A lone courier arrives at the clockwork border.',
    ScenarioStyle: 'Crisp tactile fantasy.',
    Hooks: Object.freeze(['Missing courier seal', 'Cracked brass pendulum', 'Snowed-in bridge']),
    PlayerNameHint: 'Rowan',
    PlayerConcept: 'Veteran dispatch rider',
    PlayerName: 'Rowan Vale',
    PlayerSlug: 'rowan-vale',
    PlayerAliases: Object.freeze(['Row']),
    CastOneConcept: 'Suspicious toll captain',
    CastOneName: 'Captain Maren',
    CastOneSlug: 'captain-maren',
    CastOneAge: '38',
    CastOneHair: 'Steel gray braid',
    CastOneHairRegen: 'Short-cropped silver hair',
    CastOneExampleOriginal: 'Show your brass pass or step back.',
    CastOneExampleRegen: 'Papers first, traveler, excuses never.',
    CastOneLoreKind: 'trait',
    CastOneLoreText: 'Never accepts bribes while on watch.',
    CastTwoName: 'Soren',
    CastTwoSlug: 'soren',
    CastTwoHair: 'Copper curls',
    RegionPrompt: 'Elven frontier guards',
    EncounterConfig: Object.freeze({
      species: Object.freeze([{ label: 'Elf', weight: 80 }, { label: 'Human', weight: 20 }]),
      genders: Object.freeze([{ label: 'Female', weight: 60 }, { label: 'Male', weight: 40 }]),
      ageBrackets: Object.freeze([{ label: 'Adult', weight: 100 }]),
      stances: Object.freeze([{ label: 'wary', weight: 100 }]),
      forcedRelation: 'Wary / guarded',
      groupSizeMin: 1,
      groupSizeMax: 3,
      regionNotes: 'Border patrols check every seal.',
    }),
    GlossaryEntryOne: Object.freeze({
      term: 'Mistgate',
      aliases: Object.freeze(['The Gate']),
      definition: 'Ancient brass lock between valleys.',
      alwaysActive: true,
    }),
    GlossaryEntryTwo: Object.freeze({
      term: 'Brass Seal',
      aliases: Object.freeze(['Courier Seal']),
      definition: 'Stamped copper-brass travel token.',
      alwaysActive: false,
    }),
    GlossaryEntryOneReplaced: Object.freeze({
      term: 'High Mistgate',
      aliases: Object.freeze(['Upper Lock']),
      definition: 'Fortified brass tollhouse above the gorge.',
      alwaysActive: true,
    }),
    GlossaryEntryOneGuidance: 'Make Mistgate more specific to the gorge.',
    OpeningLocation: 'Mistgate Courtyard',
    OpeningDay: 2,
    OpeningTimeLabel: 'Dusk',
    OpeningSceneType: 'public',
    OpeningMessage: 'Lanterns sway above the slick flagstones as the iron portcullis groans.',
    AssistedPrompt: 'Arrival during sleet storm',
    AssistedDraft: 'The gate stood half open in the sleet.',
    AssistedReply: 'Sleet hammers the brass arch while a sentry raises her lantern.',
    PlayerTurnOne: '@: Rain drums across the cobbles.\n@Sentry: Halt and state your business.',
    PlayerTurnTwo: '@Rowan Vale: I carry urgent sealed dispatches from the capital.',
    OpeningNpcGenerated: Object.freeze({
      handle: 'gate-sentry',
      name: 'Lyra',
      species: 'Elf',
      gender: 'Female',
      age: 'Late 20s',
      appearance: 'Oilskin cloak over brass-buckled leathers.',
      role: 'Gate sentry',
      demeanor: 'Guarded',
      status: 'Holding a storm lantern.',
    }),
    OpeningNpcManual: Object.freeze({
      handle: 'bridge-smith',
      name: 'Bram',
      species: 'Human',
      gender: 'Male',
      age: '50s',
      appearance: 'Broad shoulders and soot-stained apron.',
      role: 'Locksmith',
      demeanor: 'Gruff',
      status: 'Checking the winch chain.',
    }),
    SoloCampaignId: 'camp-wizard-solo',
    EnsembleCampaignId: 'camp-wizard-ensemble',
    FiledFactIdKey: 'filedFactIds',
    FiledFactIdSample: Object.freeze({ hair: 'fact-hair-1' }),
    ThrowingStorageError: 'Storage unavailable',
    DraftTitle: 'Saved Draft Title',
    DraftPremise: 'Saved Draft Premise',
    DraftPlotIdea: 'Saved Draft Idea',
    EditedTurnSuffix: ' Turn edited by player.',
    BlankText: '   ',
    PlayerAge: '29',
    PlayerPersonality: 'Quietly observant.',
    SpeechExampleField: 'speechExample',
    OpeningMessageKey: 'openingMessage',
    OpeningTurnsKey: 'openingTurns',
    OpeningEncounterNpcsKey: 'openingEncounterNpcs',
    OpenTurnId: 'turn-open-1',
    OpenBeatId: 'beat-open-1',
    NarratorMode: 'narrator',
    NarratorSpeaker: 'Narrator',
    OpenNpcId: 'npc-open-1',
    ActiveParam: 'active',
    InactiveQueryValue: '0',
    RequiredStar: '*',
    AriaRequiredAttr: 'aria-required',
    AriaTrue: 'true',
    RelationshipKind: 'relationship',
    PunctuationAbout: '...',
    RelationshipAboutPrimary: 'Rowan Vale',
    RelationshipAboutDuplicate: ' rowan vale ',
    RelationshipTextPrimary: 'Owes her a favor from the pass.',
    RelationshipTextDuplicate: 'Second entry that must be blocked.',
    MarkerOnlyTurn: '@:   ',
    NonAsciiPlayerName: 'あきら',
    FallbackPlayerSlug: 'player-character',
    EmptyText: '',
  }),
});

/**
 * @param {Record<string, string>} [cardOverrides]
 * @param {Array<string>} [speechExamples]
 * @param {boolean} [includeFiledFactIds]
 * @returns {Record<string, unknown>}
 */
function buildBuilderTestCard(cardOverrides = {}, speechExamples = [], includeFiledFactIds = false) {
  const card = {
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
    speechExamples: [...speechExamples],
    ...cardOverrides,
  };
  if (includeFiledFactIds) {
    card[BuilderUiSuite.Fixture.FiledFactIdKey] = { ...BuilderUiSuite.Fixture.FiledFactIdSample };
  }
  return card;
}

/**
 * @param {{initialDraft?: object | null, throwing?: boolean}} [options]
 * @returns {{storage: object, store: Map<string, string>, removedKeys: Array<string>}}
 */
function createMemoryStorage({ initialDraft = null, throwing = false } = {}) {
  const store = new Map();
  const removedKeys = [];
  if (initialDraft !== null) {
    store.set(BuilderUiSuite.DraftStorageKey, JSON.stringify(initialDraft));
  }
  const storage = {
    /**
     * @param {string} key
     * @returns {string | null}
     * @throws {Error}
     */
    getItem(key) {
      if (throwing) {
        throw new Error(BuilderUiSuite.Fixture.ThrowingStorageError);
      }
      return store.get(key) ?? null;
    },
    /**
     * @param {string} key
     * @param {string} value
     * @returns {void}
     * @throws {Error}
     */
    setItem(key, value) {
      if (throwing) {
        throw new Error(BuilderUiSuite.Fixture.ThrowingStorageError);
      }
      store.set(key, String(value));
    },
    /**
     * @param {string} key
     * @returns {void}
     * @throws {Error}
     */
    removeItem(key) {
      if (throwing) {
        throw new Error(BuilderUiSuite.Fixture.ThrowingStorageError);
      }
      removedKeys.push(key);
      store.delete(key);
    },
  };
  return { storage, store, removedKeys };
}

/**
 * @param {object} [overrides]
 * @returns {{callbacks: Record<string, Function>, calls: Record<string, Array<object>>}}
 */
function createBuilderCallbacks(overrides = {}) {
  const calls = {
    generateScenario: [],
    generatePlayer: [],
    generateCharacter: [],
    regenerateCharacterField: [],
    generateEncounterConfig: [],
    generateGlossary: [],
    generateOpening: [],
    createCampaignFromWizard: [],
  };

  const defaults = {
    generateScenario: async (payload) => {
      calls.generateScenario.push(payload);
      return {
        title: BuilderUiSuite.Fixture.ScenarioTitle,
        premise: BuilderUiSuite.Fixture.ScenarioPremise,
        styleNotes: BuilderUiSuite.Fixture.ScenarioStyle,
        hooks: [...BuilderUiSuite.Fixture.Hooks],
      };
    },
    generatePlayer: async (payload) => {
      calls.generatePlayer.push(payload);
      return {
        name: BuilderUiSuite.Fixture.PlayerName,
        slug: BuilderUiSuite.Fixture.PlayerSlug,
        aliases: [...BuilderUiSuite.Fixture.PlayerAliases],
        card: buildBuilderTestCard(
          { age: BuilderUiSuite.Fixture.PlayerAge, personalitySummary: BuilderUiSuite.Fixture.PlayerPersonality },
          [],
          true,
        ),
      };
    },
    generateCharacter: async (payload) => {
      calls.generateCharacter.push(payload);
      const isSecond = calls.generateCharacter.length >= BuilderUiSuite.Two;
      return {
        name: isSecond ? BuilderUiSuite.Fixture.CastTwoName : BuilderUiSuite.Fixture.CastOneName,
        slug: isSecond ? BuilderUiSuite.Fixture.CastTwoSlug : BuilderUiSuite.Fixture.CastOneSlug,
        aliases: [],
        tier: payload.tier,
        card: buildBuilderTestCard(
          isSecond
            ? { hair: BuilderUiSuite.Fixture.CastTwoHair }
            : {
                age: BuilderUiSuite.Fixture.CastOneAge,
                hair: BuilderUiSuite.Fixture.CastOneHair,
              },
          isSecond ? [] : [BuilderUiSuite.Fixture.CastOneExampleOriginal],
          true,
        ),
        lorebookEntries: [],
      };
    },
    regenerateCharacterField: async (payload) => {
      calls.regenerateCharacterField.push(payload);
      return {
        fieldName: payload.fieldName,
        value: payload.fieldName === BuilderUiSuite.Fixture.SpeechExampleField
          ? BuilderUiSuite.Fixture.CastOneExampleRegen
          : BuilderUiSuite.Fixture.CastOneHairRegen,
      };
    },
    generateEncounterConfig: async (payload) => {
      calls.generateEncounterConfig.push(payload);
      return {
        ...BuilderUiSuite.Fixture.EncounterConfig,
        species: BuilderUiSuite.Fixture.EncounterConfig.species.map((row) => ({ ...row })),
        genders: BuilderUiSuite.Fixture.EncounterConfig.genders.map((row) => ({ ...row })),
        ageBrackets: BuilderUiSuite.Fixture.EncounterConfig.ageBrackets.map((row) => ({ ...row })),
        stances: BuilderUiSuite.Fixture.EncounterConfig.stances.map((row) => ({ ...row })),
      };
    },
    generateGlossary: async (payload) => {
      calls.generateGlossary.push(payload);
      if (payload.count === BuilderUiSuite.One) {
        return [{ ...BuilderUiSuite.Fixture.GlossaryEntryOneReplaced, aliases: [...BuilderUiSuite.Fixture.GlossaryEntryOneReplaced.aliases] }];
      }
      return [
        { ...BuilderUiSuite.Fixture.GlossaryEntryOne, aliases: [...BuilderUiSuite.Fixture.GlossaryEntryOne.aliases] },
        { ...BuilderUiSuite.Fixture.GlossaryEntryTwo, aliases: [...BuilderUiSuite.Fixture.GlossaryEntryTwo.aliases] },
      ];
    },
    generateOpening: async (payload) => {
      calls.generateOpening.push(payload);
      const isAssisted = typeof payload.scenePrompt === 'string' && payload.scenePrompt.length > BuilderUiSuite.Zero;
      return {
        location: BuilderUiSuite.Fixture.OpeningLocation,
        day: BuilderUiSuite.Fixture.OpeningDay,
        timeLabel: BuilderUiSuite.Fixture.OpeningTimeLabel,
        sceneType: BuilderUiSuite.Fixture.OpeningSceneType,
        openingMessage: isAssisted ? BuilderUiSuite.Fixture.AssistedReply : BuilderUiSuite.Fixture.OpeningMessage,
        openingEncounterNpcs: payload.campaignType === BuilderUiSuite.CampaignType.Solo
          ? [{ ...BuilderUiSuite.Fixture.OpeningNpcGenerated }]
          : [],
      };
    },
    createCampaignFromWizard: async (payload) => {
      calls.createCampaignFromWizard.push(payload);
      return {
        campaign: {
          id: payload.campaignType === BuilderUiSuite.CampaignType.Solo
            ? BuilderUiSuite.Fixture.SoloCampaignId
            : BuilderUiSuite.Fixture.EnsembleCampaignId,
          title: payload.title,
          campaignType: payload.campaignType,
          sceneState: { ...payload.sceneState, sceneNumber: BuilderUiSuite.One, presentIds: [], remoteIds: [], activeWalkOns: [] },
        },
        characters: [],
        glossaryCount: payload.glossary.length,
        encounterNpcCount: Array.isArray(payload.openingEncounterNpcs) ? payload.openingEncounterNpcs.length : BuilderUiSuite.Zero,
        openingTurnCount: BuilderUiSuite.One,
        hasOpeningTurn: true,
      };
    },
  };

  return {
    callbacks: { ...defaults, ...overrides },
    calls,
  };
}

/**
 * @param {object} modal
 * @param {HTMLElement} modalRoot
 * @returns {Promise<void>}
 */
async function navigateBuilderToStepFive(modal, modalRoot) {
  modal.open({ defaultCampaignType: BuilderUiSuite.CampaignType.Solo });
  modalRoot.querySelector(BuilderUiSuite.Selector.ScenarioTitleInput).value = BuilderUiSuite.Fixture.ScenarioTitle;
  await modalRoot.querySelector(BuilderUiSuite.Selector.ScenarioTitleInput).dispatchEvent(BuilderUiSuite.Event.Input);
  await modalRoot.querySelector(BuilderUiSuite.Selector.Step1NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);
  await modalRoot.querySelector(BuilderUiSuite.Selector.Step2SkipBtn).dispatchEvent(BuilderUiSuite.Event.Click);
  await modalRoot.querySelector(BuilderUiSuite.Selector.CastSkipBtn).dispatchEvent(BuilderUiSuite.Event.Click);
  await modalRoot.querySelector(BuilderUiSuite.Selector.Step4NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);
}

describe('CampaignBuilderModal 5-Step Wizard & WorldsApp Wiring', () => {
  it('handles localStorage Resume / Start New, Reset Draft ConfirmModal, and missing/throwing localStorage safely', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const modalRoot = shell.querySelector(BuilderUiSuite.Selector.ModalRoot);
    const savedDraft = {
      step: BuilderUiSuite.Two,
      highestStep: BuilderUiSuite.Three,
      campaignType: BuilderUiSuite.CampaignType.Solo,
      scenario: {
        plotIdea: BuilderUiSuite.Fixture.DraftPlotIdea,
        hooksCount: BuilderUiSuite.Fixture.HooksCount,
        title: BuilderUiSuite.Fixture.DraftTitle,
        premise: BuilderUiSuite.Fixture.DraftPremise,
        styleNotes: '',
        hooks: [],
        generated: true,
      },
      playerIncluded: true,
      player: {
        name: BuilderUiSuite.Fixture.PlayerName,
        slug: BuilderUiSuite.Fixture.PlayerSlug,
        aliasesText: '',
        card: buildBuilderTestCard(),
      },
    };

    const memOne = createMemoryStorage({ initialDraft: savedDraft });
    const { callbacks } = createBuilderCallbacks();
    const modal = new CampaignBuilderModal({
      modalRoot,
      documentRef,
      storage: memOne.storage,
      callbacks,
    });

    modal.open({ defaultCampaignType: BuilderUiSuite.CampaignType.Solo });
    assert.notEqual(modalRoot.querySelector(BuilderUiSuite.Selector.ResumeBanner), null);
    assert.equal(memOne.store.has(BuilderUiSuite.DraftStorageKey), true);

    await modalRoot.querySelector(BuilderUiSuite.Selector.ResumeDraftBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.ResumeBanner), null);
    assert.equal(
      modalRoot.querySelector(BuilderUiSuite.Selector.StepIndicator).textContent,
      `Step ${BuilderUiSuite.Two} of ${BuilderUiSuite.Five}`,
    );
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.PlayerNameInput).value, BuilderUiSuite.Fixture.PlayerName);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.SummaryDetails).textContent.includes(BuilderUiSuite.Fixture.DraftTitle), true);

    await modalRoot.querySelector(BuilderUiSuite.Selector.ResetDraftBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    const confirmHost = modalRoot.querySelector(BuilderUiSuite.Selector.ConfirmHost);
    assert.equal(confirmHost.children.length, BuilderUiSuite.One);
    await findButton(confirmHost, BuilderUiSuite.Label.Cancel).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(confirmHost.children.length, BuilderUiSuite.Zero);
    assert.equal(
      modalRoot.querySelector(BuilderUiSuite.Selector.StepIndicator).textContent,
      `Step ${BuilderUiSuite.Two} of ${BuilderUiSuite.Five}`,
    );

    await modalRoot.querySelector(BuilderUiSuite.Selector.ResetDraftBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await findButton(confirmHost, BuilderUiSuite.Label.ResetDraftConfirm).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(
      modalRoot.querySelector(BuilderUiSuite.Selector.StepIndicator).textContent,
      `Step ${BuilderUiSuite.One} of ${BuilderUiSuite.Five}`,
    );
    assert.equal(memOne.removedKeys.includes(BuilderUiSuite.DraftStorageKey), true);
    assert.equal(memOne.store.has(BuilderUiSuite.DraftStorageKey), false);
    modal.close();

    const memTwo = createMemoryStorage({ initialDraft: savedDraft });
    const modalStartNew = new CampaignBuilderModal({
      modalRoot,
      documentRef,
      storage: memTwo.storage,
      callbacks,
    });
    modalStartNew.open();
    await modalRoot.querySelector(BuilderUiSuite.Selector.StartNewBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.ResumeBanner), null);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.ScenarioTitleInput).value, '');
    assert.equal(memTwo.store.has(BuilderUiSuite.DraftStorageKey), false);
    modalStartNew.close();

    const memThrow = createMemoryStorage({ throwing: true });
    const modalThrowing = new CampaignBuilderModal({
      modalRoot,
      documentRef,
      storage: memThrow.storage,
      callbacks,
    });
    modalThrowing.open();
    modalThrowing.close();

    const modalNullStorage = new CampaignBuilderModal({
      modalRoot,
      documentRef,
      storage: null,
      callbacks,
    });
    modalNullStorage.open();
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.ResumeBanner), null);
    modalNullStorage.close();
  });

  it('walks Solo flow (Scenario -> Player -> Cast skip -> World -> Automatic Opening -> Create) with context accumulation and zero filedFactIds', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const modalRoot = shell.querySelector(BuilderUiSuite.Selector.ModalRoot);
    const mem = createMemoryStorage();
    const { callbacks, calls } = createBuilderCallbacks();

    const modal = new CampaignBuilderModal({
      modalRoot,
      documentRef,
      storage: mem.storage,
      callbacks,
    });

    modal.open({ defaultCampaignType: BuilderUiSuite.CampaignType.Solo });

    modalRoot.querySelector(BuilderUiSuite.Selector.ModelOverrideInput).value = BuilderUiSuite.Fixture.ModelOverride;
    await modalRoot.querySelector(BuilderUiSuite.Selector.ModelOverrideInput).dispatchEvent(BuilderUiSuite.Event.Input);
    modalRoot.querySelector(BuilderUiSuite.Selector.PlotIdeaInput).value = BuilderUiSuite.Fixture.PlotIdea;
    await modalRoot.querySelector(BuilderUiSuite.Selector.PlotIdeaInput).dispatchEvent(BuilderUiSuite.Event.Input);
    modalRoot.querySelector(BuilderUiSuite.Selector.HooksCountInput).value = BuilderUiSuite.Fixture.HooksCount;
    await modalRoot.querySelector(BuilderUiSuite.Selector.HooksCountInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.GenerateScenarioBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    assert.equal(calls.generateScenario.length, BuilderUiSuite.One);
    assert.equal(calls.generateScenario[BuilderUiSuite.Zero].hooksCount, BuilderUiSuite.Three);
    assert.equal(calls.generateScenario[BuilderUiSuite.Zero].modelOverride, BuilderUiSuite.Fixture.ModelOverride);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.ScenarioTitleInput).value, BuilderUiSuite.Fixture.ScenarioTitle);
    await modalRoot.querySelector(BuilderUiSuite.Selector.Step1NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    modalRoot.querySelector(BuilderUiSuite.Selector.PlayerNameHintInput).value = BuilderUiSuite.Fixture.PlayerNameHint;
    await modalRoot.querySelector(BuilderUiSuite.Selector.PlayerNameHintInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.GeneratePlayerBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.generatePlayer.length, BuilderUiSuite.One);
    assert.equal(calls.generatePlayer[BuilderUiSuite.Zero].scenario.title, BuilderUiSuite.Fixture.ScenarioTitle);
    assert.equal(calls.generatePlayer[BuilderUiSuite.Zero].scenario.hooks.length, BuilderUiSuite.Three);
    await modalRoot.querySelector(BuilderUiSuite.Selector.Step2NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    await modalRoot.querySelector(BuilderUiSuite.Selector.CastSkipBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    modalRoot.querySelector(BuilderUiSuite.Selector.EncounterRegionPromptInput).value = BuilderUiSuite.Fixture.RegionPrompt;
    await modalRoot.querySelector(BuilderUiSuite.Selector.EncounterRegionPromptInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.GenerateEncounterBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.generateEncounterConfig.length, BuilderUiSuite.One);
    assert.equal(calls.generateEncounterConfig[BuilderUiSuite.Zero].player.name, BuilderUiSuite.Fixture.PlayerName);

    await modalRoot.querySelector(BuilderUiSuite.Selector.GenerateGlossaryBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.generateGlossary.length, BuilderUiSuite.One);
    assert.equal(calls.generateGlossary[BuilderUiSuite.Zero].player.slug, BuilderUiSuite.Fixture.PlayerSlug);
    await modalRoot.querySelector(BuilderUiSuite.Selector.Step4NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    await modalRoot.querySelector(BuilderUiSuite.Selector.GenerateOpeningBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.generateOpening.length, BuilderUiSuite.One);
    assert.equal(calls.generateOpening[BuilderUiSuite.Zero].glossary.length, BuilderUiSuite.Two);
    assert.equal(
      modalRoot.querySelector(BuilderUiSuite.Selector.OpeningNpcZeroNameInput).value,
      BuilderUiSuite.Fixture.OpeningNpcGenerated.name,
    );

    await modalRoot.querySelector(BuilderUiSuite.Selector.CreateCampaignBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.createCampaignFromWizard.length, BuilderUiSuite.One);
    const submitted = calls.createCampaignFromWizard[BuilderUiSuite.Zero];
    assert.equal(submitted.campaignType, BuilderUiSuite.CampaignType.Solo);
    assert.equal(submitted.scribeInterval, BuilderUiSuite.Zero);
    assert.equal(submitted.openingMessage, BuilderUiSuite.Fixture.OpeningMessage);
    assert.equal(Object.hasOwn(submitted, BuilderUiSuite.Fixture.OpeningTurnsKey), false);
    assert.equal(Object.hasOwn(submitted.player.card, BuilderUiSuite.Fixture.FiledFactIdKey), false);
    assert.equal(submitted.openingEncounterNpcs.length, BuilderUiSuite.One);
    assert.equal(submitted.openingEncounterNpcs[BuilderUiSuite.Zero].handle, BuilderUiSuite.Fixture.OpeningNpcGenerated.handle);
    assert.equal(mem.store.has(BuilderUiSuite.DraftStorageKey), false);
    assert.equal(modalRoot.children.length, BuilderUiSuite.Zero);
  });

  it('supports Step 5 Player-written (1-turn & multi-turn with reorder) and AI-assisted modes preserving openingTurns', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const modalRoot = shell.querySelector(BuilderUiSuite.Selector.ModalRoot);
    const { callbacks, calls } = createBuilderCallbacks();

    const modal = new CampaignBuilderModal({
      modalRoot,
      documentRef,
      storage: null,
      callbacks,
    });
    await navigateBuilderToStepFive(modal, modalRoot);

    await modalRoot.querySelector(BuilderUiSuite.Selector.OpeningModePlayerBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.AddPlayerTurnBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    modalRoot.querySelector(BuilderUiSuite.Selector.TurnZeroTextInput).value = BuilderUiSuite.Fixture.PlayerTurnTwo;
    await modalRoot.querySelector(BuilderUiSuite.Selector.TurnZeroTextInput).dispatchEvent(BuilderUiSuite.Event.Input);

    await modalRoot.querySelector(BuilderUiSuite.Selector.AddOpeningNpcBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    modalRoot.querySelector(BuilderUiSuite.Selector.OpeningNpcZeroHandleInput).value = BuilderUiSuite.Fixture.OpeningNpcManual.handle;
    await modalRoot.querySelector(BuilderUiSuite.Selector.OpeningNpcZeroHandleInput).dispatchEvent(BuilderUiSuite.Event.Input);
    modalRoot.querySelector(BuilderUiSuite.Selector.OpeningNpcZeroNameInput).value = BuilderUiSuite.Fixture.OpeningNpcManual.name;
    await modalRoot.querySelector(BuilderUiSuite.Selector.OpeningNpcZeroNameInput).dispatchEvent(BuilderUiSuite.Event.Input);
    modalRoot.querySelector(BuilderUiSuite.Selector.OpeningNpcZeroSpeciesInput).value = BuilderUiSuite.Fixture.OpeningNpcManual.species;
    await modalRoot.querySelector(BuilderUiSuite.Selector.OpeningNpcZeroSpeciesInput).dispatchEvent(BuilderUiSuite.Event.Input);
    modalRoot.querySelector(BuilderUiSuite.Selector.OpeningNpcZeroAppearanceInput).value = BuilderUiSuite.Fixture.OpeningNpcManual.appearance;
    await modalRoot.querySelector(BuilderUiSuite.Selector.OpeningNpcZeroAppearanceInput).dispatchEvent(BuilderUiSuite.Event.Input);

    await modalRoot.querySelector(BuilderUiSuite.Selector.CreateCampaignBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.generateOpening.length, BuilderUiSuite.Zero);
    assert.equal(calls.createCampaignFromWizard.length, BuilderUiSuite.One);
    const singlePlayerTurnPayload = calls.createCampaignFromWizard[BuilderUiSuite.Zero];
    assert.equal(Object.hasOwn(singlePlayerTurnPayload, BuilderUiSuite.Fixture.OpeningMessageKey), false);
    assert.deepEqual(singlePlayerTurnPayload.openingTurns, [
      { role: BuilderUiSuite.TurnRole.User, text: BuilderUiSuite.Fixture.PlayerTurnTwo },
    ]);
    assert.equal(singlePlayerTurnPayload.openingEncounterNpcs.length, BuilderUiSuite.One);

    await navigateBuilderToStepFive(modal, modalRoot);

    await modalRoot.querySelector(BuilderUiSuite.Selector.OpeningModePlayerBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.AddPlayerTurnBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    modalRoot.querySelector(BuilderUiSuite.Selector.TurnZeroTextInput).value = BuilderUiSuite.Fixture.PlayerTurnTwo;
    await modalRoot.querySelector(BuilderUiSuite.Selector.TurnZeroTextInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.AddNarratorTurnBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    modalRoot.querySelector(BuilderUiSuite.Selector.TurnOneTextInput).value = BuilderUiSuite.Fixture.PlayerTurnOne;
    await modalRoot.querySelector(BuilderUiSuite.Selector.TurnOneTextInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.TurnOneUpBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.CreateCampaignBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    assert.equal(calls.generateOpening.length, BuilderUiSuite.Zero);
    assert.deepEqual(calls.createCampaignFromWizard[BuilderUiSuite.One].openingTurns, [
      { role: BuilderUiSuite.TurnRole.Assistant, text: BuilderUiSuite.Fixture.PlayerTurnOne },
      { role: BuilderUiSuite.TurnRole.User, text: BuilderUiSuite.Fixture.PlayerTurnTwo },
    ]);

    await navigateBuilderToStepFive(modal, modalRoot);

    await modalRoot.querySelector(BuilderUiSuite.Selector.OpeningModeAssistedBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    modalRoot.querySelector(BuilderUiSuite.Selector.AssistedPromptInput).value = BuilderUiSuite.Fixture.AssistedPrompt;
    await modalRoot.querySelector(BuilderUiSuite.Selector.AssistedPromptInput).dispatchEvent(BuilderUiSuite.Event.Input);
    modalRoot.querySelector(BuilderUiSuite.Selector.AssistedDraftInput).value = BuilderUiSuite.Fixture.AssistedDraft;
    await modalRoot.querySelector(BuilderUiSuite.Selector.AssistedDraftInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.AssistedGenerateBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    assert.equal(calls.generateOpening.length, BuilderUiSuite.One);
    assert.equal(calls.generateOpening[BuilderUiSuite.Zero].scenePrompt, BuilderUiSuite.Fixture.AssistedPrompt);
    assert.equal(calls.generateOpening[BuilderUiSuite.Zero].draftText, BuilderUiSuite.Fixture.AssistedDraft);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.TurnZeroTextInput).value, BuilderUiSuite.Fixture.AssistedReply);

    modalRoot.querySelector(BuilderUiSuite.Selector.TurnZeroTextInput).value = `${BuilderUiSuite.Fixture.AssistedReply}${BuilderUiSuite.Fixture.EditedTurnSuffix}`;
    await modalRoot.querySelector(BuilderUiSuite.Selector.TurnZeroTextInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.CreateCampaignBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    const assistedSubmit = calls.createCampaignFromWizard[BuilderUiSuite.Two];
    assert.equal(Object.hasOwn(assistedSubmit, BuilderUiSuite.Fixture.OpeningMessageKey), false);
    assert.deepEqual(assistedSubmit.openingTurns, [
      {
        role: BuilderUiSuite.TurnRole.Assistant,
        text: `${BuilderUiSuite.Fixture.AssistedReply}${BuilderUiSuite.Fixture.EditedTurnSuffix}`,
      },
    ]);
    assert.equal(assistedSubmit.openingEncounterNpcs.length, BuilderUiSuite.One);
  });

  it('handles Ensemble cast (2 members, per-field & speech-example regen without clobbering) and per-entry Glossary regen', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const modalRoot = shell.querySelector(BuilderUiSuite.Selector.ModalRoot);
    const { callbacks, calls } = createBuilderCallbacks();

    const modal = new CampaignBuilderModal({
      modalRoot,
      documentRef,
      storage: null,
      callbacks,
    });
    modal.open({ defaultCampaignType: BuilderUiSuite.CampaignType.Ensemble });

    modalRoot.querySelector(BuilderUiSuite.Selector.ScenarioTitleInput).value = BuilderUiSuite.Fixture.ScenarioTitle;
    await modalRoot.querySelector(BuilderUiSuite.Selector.ScenarioTitleInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.Step1NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.Step2SkipBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    await modalRoot.querySelector(BuilderUiSuite.Selector.GenerateCastBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.CastCardAgeInput).value, BuilderUiSuite.Fixture.CastOneAge);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.CastCardHairInput).value, BuilderUiSuite.Fixture.CastOneHair);

    await modalRoot.querySelector(BuilderUiSuite.Selector.CastRegenHairBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.regenerateCharacterField.length, BuilderUiSuite.One);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.CastCardHairInput).value, BuilderUiSuite.Fixture.CastOneHairRegen);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.CastCardAgeInput).value, BuilderUiSuite.Fixture.CastOneAge);

    await modalRoot.querySelector(BuilderUiSuite.Selector.CastRegenExampleBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.regenerateCharacterField.length, BuilderUiSuite.Two);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.CastExampleZeroInput).value, BuilderUiSuite.Fixture.CastOneExampleRegen);

    modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreKindSelect).value = BuilderUiSuite.Fixture.CastOneLoreKind;
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreKindSelect).dispatchEvent(BuilderUiSuite.Event.Change);
    modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreTextInput).value = BuilderUiSuite.Fixture.CastOneLoreText;
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreTextInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreAddBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    await modalRoot.querySelector(BuilderUiSuite.Selector.CastAcceptBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    await modalRoot.querySelector(BuilderUiSuite.Selector.GenerateCastBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.generateCharacter[BuilderUiSuite.One].existingCast.length, BuilderUiSuite.One);
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastAcceptBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.Step3NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    await modalRoot.querySelector(BuilderUiSuite.Selector.GenerateGlossaryBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    modalRoot.querySelector(BuilderUiSuite.Selector.GlossaryItemGuidanceZero).value = BuilderUiSuite.Fixture.GlossaryEntryOneGuidance;
    await modalRoot.querySelector(BuilderUiSuite.Selector.GlossaryItemGuidanceZero).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.GlossaryRegenZeroBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.GlossaryTermZeroInput).value, BuilderUiSuite.Fixture.GlossaryEntryOneReplaced.term);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.GlossaryTermOneInput).value, BuilderUiSuite.Fixture.GlossaryEntryTwo.term);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.GlossaryDefOneInput).value, BuilderUiSuite.Fixture.GlossaryEntryTwo.definition);

    await modalRoot.querySelector(BuilderUiSuite.Selector.Step4NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.CreateCampaignBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    const ensemblePayload = calls.createCampaignFromWizard[BuilderUiSuite.Zero];
    assert.equal(ensemblePayload.campaignType, BuilderUiSuite.CampaignType.Ensemble);
    assert.equal(ensemblePayload.cast.length, BuilderUiSuite.Two);
    assert.equal(ensemblePayload.cast[BuilderUiSuite.Zero].card.hair, BuilderUiSuite.Fixture.CastOneHairRegen);
    assert.equal(ensemblePayload.cast[BuilderUiSuite.Zero].lorebookEntries.length, BuilderUiSuite.One);
    assert.equal(Object.hasOwn(ensemblePayload.cast[BuilderUiSuite.Zero].card, BuilderUiSuite.Fixture.FiledFactIdKey), false);
    assert.equal(Object.hasOwn(ensemblePayload.cast[BuilderUiSuite.One].card, BuilderUiSuite.Fixture.FiledFactIdKey), false);
    assert.equal(Object.hasOwn(ensemblePayload, BuilderUiSuite.Fixture.OpeningEncounterNpcsKey), false);
  });

  it('enforces required fields, loading states blocking double-submit, Escape guard while busy, and WorldsApp wiring', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const modalRoot = shell.querySelector(BuilderUiSuite.Selector.ModalRoot);
    const deferredScenario = createDeferred();
    const { callbacks, calls } = createBuilderCallbacks({
      generateScenario: async (payload) => {
        calls.generateScenario.push(payload);
        return await deferredScenario.promise;
      },
    });

    const modal = new CampaignBuilderModal({
      modalRoot,
      documentRef,
      storage: null,
      callbacks,
    });
    modal.open();

    modalRoot.querySelector(BuilderUiSuite.Selector.PlotIdeaInput).value = BuilderUiSuite.Fixture.BlankText;
    await modalRoot.querySelector(BuilderUiSuite.Selector.PlotIdeaInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.GenerateScenarioBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.generateScenario.length, BuilderUiSuite.Zero);
    assert.notEqual(modalRoot.querySelector(BuilderUiSuite.Selector.ErrorAlert), null);

    await modalRoot.querySelector(BuilderUiSuite.Selector.Step1NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(
      modalRoot.querySelector(BuilderUiSuite.Selector.StepIndicator).textContent,
      `Step ${BuilderUiSuite.One} of ${BuilderUiSuite.Five}`,
    );

    modalRoot.querySelector(BuilderUiSuite.Selector.PlotIdeaInput).value = BuilderUiSuite.Fixture.PlotIdea;
    await modalRoot.querySelector(BuilderUiSuite.Selector.PlotIdeaInput).dispatchEvent(BuilderUiSuite.Event.Input);
    const pendingGen = modalRoot.querySelector(BuilderUiSuite.Selector.GenerateScenarioBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    const genBtnWhileBusy = modalRoot.querySelector(BuilderUiSuite.Selector.GenerateScenarioBtn);
    assert.equal(genBtnWhileBusy.disabled, true);
    assert.equal(genBtnWhileBusy.classList.contains(BuilderUiSuite.Label.LoadingClass), true);
    assert.equal(genBtnWhileBusy.textContent, BuilderUiSuite.Label.Generating);
    await genBtnWhileBusy.dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.generateScenario.length, BuilderUiSuite.One);

    await documentRef.dispatchKeydown(BuilderUiSuite.Key.Escape);
    assert.equal(modalRoot.children.length, BuilderUiSuite.One);

    deferredScenario.resolve({
      title: BuilderUiSuite.Fixture.ScenarioTitle,
      premise: BuilderUiSuite.Fixture.ScenarioPremise,
      styleNotes: BuilderUiSuite.Fixture.ScenarioStyle,
      hooks: [],
    });
    await pendingGen;

    await documentRef.dispatchKeydown(BuilderUiSuite.Key.Escape);
    assert.equal(modalRoot.children.length, BuilderUiSuite.Zero);

    let wizardCampaign = null;
    const harness = createBrowserHarness({
      /**
       * @param {object} record
       * @returns {Promise<{status: number, body: object} | null>}
       */
      routeOverride: async (record) => {
        if (record.method === BuilderUiSuite.Method.Get && record.path === BuilderUiSuite.Route.Campaigns) {
          return {
            status: BuilderUiSuite.Status.Ok,
            body: buildPage(wizardCampaign === null ? [] : [wizardCampaign]),
          };
        }
        if (record.method === BuilderUiSuite.Method.Post && record.path === BuilderUiSuite.Route.GeneratorScenario) {
          return {
            status: BuilderUiSuite.Status.Ok,
            body: {
              title: BuilderUiSuite.Fixture.ScenarioTitle,
              premise: BuilderUiSuite.Fixture.ScenarioPremise,
              styleNotes: BuilderUiSuite.Fixture.ScenarioStyle,
              hooks: [...BuilderUiSuite.Fixture.Hooks],
            },
          };
        }
        if (record.method === BuilderUiSuite.Method.Post && record.path === BuilderUiSuite.Route.GeneratorOpening) {
          return {
            status: BuilderUiSuite.Status.Ok,
            body: {
              location: BuilderUiSuite.Fixture.OpeningLocation,
              day: BuilderUiSuite.Fixture.OpeningDay,
              timeLabel: BuilderUiSuite.Fixture.OpeningTimeLabel,
              sceneType: BuilderUiSuite.Fixture.OpeningSceneType,
              openingMessage: BuilderUiSuite.Fixture.OpeningMessage,
              openingEncounterNpcs: [{ ...BuilderUiSuite.Fixture.OpeningNpcGenerated }],
            },
          };
        }
        if (record.method === BuilderUiSuite.Method.Post && record.path === BuilderUiSuite.Route.FromWizard) {
          wizardCampaign = {
            id: BuilderUiSuite.Fixture.SoloCampaignId,
            title: record.body.title,
            premise: record.body.premise,
            styleNotes: record.body.styleNotes,
            campaignType: record.body.campaignType,
            encounterConfig: record.body.encounterConfig,
            encounterPublicOdds: record.body.encounterPublicOdds,
            encounterPrivateOdds: record.body.encounterPrivateOdds,
            scribeInterval: record.body.scribeInterval,
            playerCharacterId: null,
            sceneState: {
              ...record.body.sceneState,
              sceneNumber: BuilderUiSuite.One,
              presentIds: [],
              remoteIds: [],
              offscreenNotes: {},
              activeWalkOns: [],
            },
          };
          return {
            status: BuilderUiSuite.Status.Created,
            body: {
              campaign: wizardCampaign,
              characters: [],
              glossaryCount: BuilderUiSuite.Zero,
              encounterNpcCount: BuilderUiSuite.One,
              openingTurnCount: BuilderUiSuite.One,
              hasOpeningTurn: true,
            },
          };
        }
        if (wizardCampaign !== null && record.method === BuilderUiSuite.Method.Get) {
          if (record.path === `${BuilderUiSuite.Route.Campaigns}/${BuilderUiSuite.Fixture.SoloCampaignId}/characters`) {
            return { status: BuilderUiSuite.Status.Ok, body: buildPage([]) };
          }
          if (record.path === `${BuilderUiSuite.Route.Campaigns}/${BuilderUiSuite.Fixture.SoloCampaignId}/turns`) {
            return {
              status: BuilderUiSuite.Status.Ok,
              body: buildPage([
                {
                  id: BuilderUiSuite.Fixture.OpenTurnId,
                  seq: BuilderUiSuite.One,
                  role: BuilderUiSuite.TurnRole.Assistant,
                  mode: BuilderUiSuite.Fixture.NarratorMode,
                  rawText: BuilderUiSuite.Fixture.OpeningMessage,
                  beats: [
                    {
                      id: BuilderUiSuite.Fixture.OpenBeatId,
                      speakerType: BuilderUiSuite.Fixture.NarratorMode,
                      characterId: null,
                      speakerName: BuilderUiSuite.Fixture.NarratorSpeaker,
                      text: BuilderUiSuite.Fixture.OpeningMessage,
                      thoughts: null,
                      witnessIds: [],
                    },
                  ],
                },
              ]),
            };
          }
          if (record.path === `${BuilderUiSuite.Route.Campaigns}/${BuilderUiSuite.Fixture.SoloCampaignId}/encounter-npcs`) {
            const wantActive = record.search.get(BuilderUiSuite.Fixture.ActiveParam) !== BuilderUiSuite.Fixture.InactiveQueryValue;
            return {
              status: BuilderUiSuite.Status.Ok,
              body: buildPage(wantActive ? [{ id: BuilderUiSuite.Fixture.OpenNpcId, active: true, ...BuilderUiSuite.Fixture.OpeningNpcGenerated }] : []),
            };
          }
        }
        return null;
      },
    });

    await harness.app.init();

    await harness.shell.querySelector(BuilderUiSuite.Selector.NewCampaignBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    const appModalRoot = harness.shell.querySelector(BuilderUiSuite.Selector.ModalRoot);
    assert.notEqual(appModalRoot.querySelector(BuilderUiSuite.Selector.OpenBuilderFromCampaignModal), null);
    await appModalRoot.querySelector(BuilderUiSuite.Selector.OpenBuilderFromCampaignModal).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.notEqual(appModalRoot.querySelector(BuilderUiSuite.Selector.PlotIdeaInput), null);
    await appModalRoot.querySelector(BuilderUiSuite.Selector.CloseBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(appModalRoot.children.length, BuilderUiSuite.Zero);

    await harness.shell.querySelector(BuilderUiSuite.Selector.BuilderBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    appModalRoot.querySelector(BuilderUiSuite.Selector.PlotIdeaInput).value = BuilderUiSuite.Fixture.PlotIdea;
    await appModalRoot.querySelector(BuilderUiSuite.Selector.PlotIdeaInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await appModalRoot.querySelector(BuilderUiSuite.Selector.GenerateScenarioBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await waitUntil(() => appModalRoot.querySelector(BuilderUiSuite.Selector.ScenarioTitleInput).value === BuilderUiSuite.Fixture.ScenarioTitle);
    await appModalRoot.querySelector(BuilderUiSuite.Selector.Step1NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await appModalRoot.querySelector(BuilderUiSuite.Selector.Step2SkipBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await appModalRoot.querySelector(BuilderUiSuite.Selector.CastSkipBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await appModalRoot.querySelector(BuilderUiSuite.Selector.Step4NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await appModalRoot.querySelector(BuilderUiSuite.Selector.GenerateOpeningBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await waitUntil(() => appModalRoot.querySelector(BuilderUiSuite.Selector.OpeningMessageTextarea).value === BuilderUiSuite.Fixture.OpeningMessage);
    await appModalRoot.querySelector(BuilderUiSuite.Selector.CreateCampaignBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    await waitUntil(() => harness.shell.querySelector(BuilderUiSuite.Selector.ChatView).textContent.includes(BuilderUiSuite.Fixture.OpeningMessage));
    await harness.shell.querySelector(BuilderUiSuite.Selector.DrawerTabEncounters).dispatchEvent(BuilderUiSuite.Event.Click);
    await waitUntil(() => harness.shell.querySelector(BuilderUiSuite.Selector.Drawer).textContent.includes(BuilderUiSuite.Fixture.OpeningNpcGenerated.name));

    assert.equal(
      harness.requests.some((req) => req.path === BuilderUiSuite.Route.FromWizard && req.method === BuilderUiSuite.Method.Post),
      true,
    );
    assert.deepEqual(harness.unexpected, []);
  });

  it('passes currentConfig null when Step 4 draft has incomplete weighted rows and validates relationships, marker-only beats, required Day, and non-ASCII fallback slugs', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const modalRoot = shell.querySelector(BuilderUiSuite.Selector.ModalRoot);
    const { callbacks, calls } = createBuilderCallbacks();

    const modal = new CampaignBuilderModal({
      modalRoot,
      documentRef,
      storage: null,
      callbacks,
    });
    modal.open({ defaultCampaignType: BuilderUiSuite.CampaignType.Ensemble });

    modalRoot.querySelector(BuilderUiSuite.Selector.ScenarioTitleInput).value = BuilderUiSuite.Fixture.ScenarioTitle;
    await modalRoot.querySelector(BuilderUiSuite.Selector.ScenarioTitleInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.Step1NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.Step2SkipBtn).dispatchEvent(BuilderUiSuite.Event.Click);

    modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreKindSelect).value = BuilderUiSuite.Fixture.RelationshipKind;
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreKindSelect).dispatchEvent(BuilderUiSuite.Event.Change);

    modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreAboutInput).value = BuilderUiSuite.Fixture.PunctuationAbout;
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreAboutInput).dispatchEvent(BuilderUiSuite.Event.Input);
    modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreTextInput).value = BuilderUiSuite.Fixture.RelationshipTextPrimary;
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreTextInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreAddBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.notEqual(modalRoot.querySelector(BuilderUiSuite.Selector.ErrorAlert), null);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreList), null);

    modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreAboutInput).value = BuilderUiSuite.Fixture.RelationshipAboutPrimary;
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreAboutInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreAddBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.ErrorAlert), null);
    assert.notEqual(modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreList), null);

    modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreAboutInput).value = BuilderUiSuite.Fixture.RelationshipAboutDuplicate;
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreAboutInput).dispatchEvent(BuilderUiSuite.Event.Input);
    modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreTextInput).value = BuilderUiSuite.Fixture.RelationshipTextDuplicate;
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreTextInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreAddBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.notEqual(modalRoot.querySelector(BuilderUiSuite.Selector.ErrorAlert), null);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.CastLoreList).children.length, BuilderUiSuite.One);

    await modalRoot.querySelector(BuilderUiSuite.Selector.Step3NextBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.WeightedAddSpeciesBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.GenerateEncounterBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.generateEncounterConfig.length, BuilderUiSuite.One);
    assert.equal(calls.generateEncounterConfig[BuilderUiSuite.Zero].currentConfig, null);
    assert.equal(modalRoot.querySelector(BuilderUiSuite.Selector.ErrorAlert), null);

    modal.close();

    await navigateBuilderToStepFive(modal, modalRoot);
    const dayInput = modalRoot.querySelector(BuilderUiSuite.Selector.OpeningDayInput);
    assert.equal(dayInput.required, true);
    assert.equal(dayInput.getAttribute(BuilderUiSuite.Fixture.AriaRequiredAttr), BuilderUiSuite.Fixture.AriaTrue);
    const dayFieldGroup = dayInput.parentNode;
    const dayMarker = dayFieldGroup.querySelector(BuilderUiSuite.Selector.RequiredMarkerClass);
    assert.notEqual(dayMarker, null);
    assert.equal(dayMarker.textContent, BuilderUiSuite.Fixture.RequiredStar);

    await modalRoot.querySelector(BuilderUiSuite.Selector.OpeningModePlayerBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.AddPlayerTurnBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    modalRoot.querySelector(BuilderUiSuite.Selector.TurnZeroTextInput).value = BuilderUiSuite.Fixture.MarkerOnlyTurn;
    await modalRoot.querySelector(BuilderUiSuite.Selector.TurnZeroTextInput).dispatchEvent(BuilderUiSuite.Event.Input);
    await modalRoot.querySelector(BuilderUiSuite.Selector.CreateCampaignBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.notEqual(modalRoot.querySelector(BuilderUiSuite.Selector.ErrorAlert), null);
    assert.equal(calls.createCampaignFromWizard.length, BuilderUiSuite.Zero);

    modal.close();

    const nonAsciiStorage = createMemoryStorage({
      initialDraft: {
        step: BuilderUiSuite.Four,
        highestStep: BuilderUiSuite.Four,
        campaignType: BuilderUiSuite.CampaignType.Solo,
        scenario: {
          plotIdea: BuilderUiSuite.Fixture.PlotIdea,
          hooksCount: BuilderUiSuite.Fixture.HooksCount,
          title: BuilderUiSuite.Fixture.ScenarioTitle,
          premise: BuilderUiSuite.Fixture.ScenarioPremise,
          styleNotes: BuilderUiSuite.Fixture.ScenarioStyle,
          hooks: [],
          generated: true,
        },
        playerIncluded: true,
        player: {
          name: BuilderUiSuite.Fixture.NonAsciiPlayerName,
          slug: BuilderUiSuite.Fixture.EmptyText,
          aliasesText: BuilderUiSuite.Fixture.EmptyText,
          card: buildBuilderTestCard(),
        },
      },
    });
    const fallbackModal = new CampaignBuilderModal({
      modalRoot,
      documentRef,
      storage: nonAsciiStorage.storage,
      callbacks,
    });
    fallbackModal.open({ defaultCampaignType: BuilderUiSuite.CampaignType.Solo });
    await modalRoot.querySelector(BuilderUiSuite.Selector.ResumeDraftBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    await modalRoot.querySelector(BuilderUiSuite.Selector.GenerateGlossaryBtn).dispatchEvent(BuilderUiSuite.Event.Click);
    assert.equal(calls.generateGlossary.length, BuilderUiSuite.One);
    assert.equal(calls.generateGlossary[BuilderUiSuite.Zero].player.slug, BuilderUiSuite.Fixture.FallbackPlayerSlug);
    fallbackModal.close();
  });
});

const AtLinesNewline = '\n';

const AtLinesUiSuite = Object.freeze({
  TempPrefix: 'worlds-ui-at-lines-',
  LocalDirName: 'local',
  DbName: 'worlds.sqlite',
  SecretsName: 'secrets.json',
  SyncStateName: 'sync-state.json',
  ConflictsDirName: 'conflicts',
  CampaignType: Object.freeze({
    Ensemble: 'ensemble',
    Solo: 'solo',
  }),
  Selector: Object.freeze({
    AppChatView: '#chat-view',
    AppComposerBar: '#composer-bar',
    CampaignSelect: '#campaign-select',
    InspectorToggle: '#inspector-toggle-btn',
    InspectorDrawer: '#inspector-drawer',
    ModalRoot: '#modal-root',
    Suggestions: '#composer-suggestions',
    SuggestionChip: '.composer-suggestion-chip',
    ComposerInput: '#composer-text-input',
    PreviewToggle: '#composer-preview-toggle',
    ComposerPreview: '#composer-preview',
    InlineAlert: '.inline-alert',
    PreviewItem: '.composer-preview-item',
    PreviewSpeaker: '.composer-preview-speaker',
    TurnCard: '.turn-card',
    TurnUser: '.turn-role-user',
    TurnStreaming: '.turn-streaming',
    BeatSpeaker: '.beat-speaker',
    BeatText: '.beat-text',
    ButtonTag: 'button',
  }),
  Class: Object.freeze({
    IsHidden: 'is-hidden',
    IsDanger: 'is-danger',
  }),
  Attr: Object.freeze({
    DataPrefix: 'data-prefix',
  }),
  Event: Object.freeze({
    Click: 'click',
    Input: 'input',
    Keyup: 'keyup',
    Change: 'change',
  }),
  Method: Object.freeze({
    Get: 'GET',
    Post: 'POST',
    Delete: 'DELETE',
  }),
  Route: Object.freeze({
    Slash: '/',
    Campaigns: '/api/campaigns',
    TurnsSuffix: '/turns',
    TurnsLastSuffix: '/turns/last',
    PreviewSuffix: '/turns/preview',
    CharactersSuffix: '/characters',
    EncounterNpcsSuffix: '/encounter-npcs',
  }),
  Status: Object.freeze({
    Ok: 200,
  }),
  Header: Object.freeze({
    Origin: 'Origin',
    ContentType: 'content-type',
    Json: 'application/json',
    Sse: 'text/event-stream',
  }),
  Sse: Object.freeze({
    DataPrefix: 'data: ',
    EventPrefix: 'event: ',
    FrameEnd: '\n\n',
    LineEnd: '\n',
    DoneFrame: 'data: [DONE]\n\n',
    CommittedEvent: 'committed',
    DoneEvent: 'done',
  }),
  Label: Object.freeze({
    Send: 'Send',
    CastTab: 'Cast',
    Delete: 'Delete',
    DeleteTurn: 'Delete Turn',
    NarratorChip: '@: Narrator',
    NarratorPrefix: '@: ',
    FrostChip: '@Frost',
    FrostPrefix: '@Frost: ',
    LizeChip: '@Lize',
    LizePrefix: '@Lize: ',
    StaffChip: '@Staff',
    StaffPrefix: '@Staff: ',
    ViolaChip: '@Viola',
    MarenChip: '@Maren',
    AriaChip: '@Aria',
    MsWilliamsChip: '@Ms Williams',
    HarborPilotChip: '@Harbor Pilot',
    NpcOneChip: '@Npc 01',
    NarratorSpeaker: 'Narrator',
    NarrationPreviewLabel: 'Narration',
    WalkOnBartender: 'Walk-on: Bartender',
    AwayViola: 'Viola (away)',
  }),
  Fixture: Object.freeze({
    ApiKey: 'sk-ui-at-lines-key',
    EnsembleId: 'camp-ensemble',
    EnsembleTitle: 'Harbor Nights',
    EnsemblePremise: 'Testing live @ lines UI integration.',
    SoloId: 'camp-solo',
    SoloTitle: 'Solo Harbor',
    SoloPremise: 'Solo campaign for NPC suggestions.',
    SoloLocation: 'Dockside',
    HarborLocation: 'Harbor Pier',
    FrostId: 'char-frost',
    FrostSlug: 'frost',
    FrostName: 'Frost',
    LizeId: 'char-lize',
    LizeSlug: 'lize',
    LizeName: 'Lize',
    ViolaId: 'char-viola',
    ViolaSlug: 'viola',
    ViolaName: 'Viola',
    MarenId: 'char-maren',
    MarenSlug: 'maren',
    MarenName: 'Maren',
    ArchivedName: 'Ghost',
    ArchivedSlug: 'ghost',
    ArchivedId: 'char-ghost',
    AriaId: 'char-aria',
    AriaSlug: 'aria',
    AriaName: 'Aria',
    NpcActiveId: 'npc-active',
    NpcActiveHandle: 'ms-williams',
    NpcActiveName: 'Ms Williams',
    NpcActiveSpecies: 'Human',
    NpcActiveAppearance: 'Tall dockmaster in a wool coat.',
    NpcInactiveId: 'npc-inactive',
    NpcInactiveHandle: 'old-watchman',
    NpcInactiveName: 'Old Watchman',
    NpcInactiveSpecies: 'Human',
    NpcInactiveAppearance: 'Retired watchman.',
    NpcNarratorId: 'npc-narrator',
    NpcNarratorHandle: 'narrator',
    NpcPilotId: 'npc-pilot',
    NpcPilotHandle: 'harbor-pilot',
    NpcPilotName: 'Harbor Pilot',
    NpcPagePrefix: 'Npc ',
    NpcIdPrefix: 'npc-page-',
    NpcHandlePrefix: 'npc-',
    PadWidth: 2,
    PadChar: '0',
    NpcPageCount: 24,
    SecondNpcCursor: 'cursor-page-2',
    AfterQueryParam: 'after',
    SoloTurnText: 'Hello harbor',
    SoloReplyText: 'Harbor Pilot waves from the dock.',
    SoloUserTurnId: 'turn-solo-1',
    SoloAssistantTurnId: 'turn-solo-2',
    SoloUserBeatId: 'beat-solo-1',
    SoloAssistantBeatId: 'beat-solo-2',
    PlayerSpeakerType: 'player',
    AssistantRole: 'assistant',
    UserRole: 'user',
    BartenderSpeaker: 'Bartender',
    FiveLineMessage: [
      'I adjust my coat.',
      '@: Rain falls on the pier.',
      '@Lize: Careful on the planks.',
      '@Viola: Checking the warehouse.',
      '@Bartender: Last call.',
    ].join(AtLinesNewline),
    FiveLineSegments: Object.freeze([
      'I adjust my coat.',
      'Rain falls on the pier.',
      'Careful on the planks.',
      'Checking the warehouse.',
      'Last call.',
    ]),
    EmptyBeatInput: '@:',
    EmptyBeatError: 'Turn text must not be empty.',
    EmptyText: '',
    AtTrigger: '@',
    AtFrQuery: '@fr',
    AtFrUpperQuery: '@FR',
    AtStaffQuery: '@staff',
    AtNarQuery: '@nar',
    AtNoMatchQuery: '@zzz',
    AtColonText: '@:',
    AtFrostColonText: '@Frost:',
    AtFrostMessageText: '@Frost: hi',
    ProseHello: 'Hello',
    MidLineEmail: 'user@example.com',
    FirstLineAt: 'First line\n@',
    FirstLineAtFr: 'First line\n@fr',
    FirstLineFrostPrefix: 'First line\n@Frost: ',
    FirstLineAtFrost: 'First line\n@Frost',
    PlainDraft: 'Plain draft',
    CaretBeforeColon: 3,
    CaretOnFirstLine: 5,
    AtFrostWord: '@frost',
    MidFrostCaret: 3,
    SelectionOne: 1,
    SelectionTwo: 2,
    SelectionThree: 3,
    SelectionSix: 6,
    LeadingSpacesAtFr: '  @fr',
    LeadingSpacesFrostPrefix: '  @Frost: ',
    LeadingTabAtFr: '\t@fr',
    LeadingTabFrostPrefix: '\t@Frost: ',
    MultiLineTrailingInput: 'Line 1\n@fr\nLine 3',
    MultiLineTrailingOutput: 'Line 1\n@Frost: \nLine 3',
    MultiLineTrailingCaretBefore: 10,
    MultiLineTrailingCaretAfter: 15,
    CrlfTrailingInput: 'Line 1\r\n@fr\r\nLine 3',
    CrlfTrailingOutput: 'Line 1\r\n@Frost: \r\nLine 3',
    CrlfTrailingCaretBefore: 11,
    CrlfTrailingCaretAfter: 16,
    DoubleAt: '@@',
    DoubleAtFr: '@@fr',
    AtColonSpaceText: '@: text',
    DirMode: 0o700,
    UnexpectedOpenRouterPrefix: 'Unexpected OpenRouter call to ',
    NarrationReply: '<narration>Lanterns swayed in the wind.</narration>',
    NarrationReplyText: 'Lanterns swayed in the wind.',
    LizeReply: [
      '<thoughts>Keep quiet.</thoughts>',
      '<reply>Careful near the edge.</reply>',
      '<next>none</next>',
    ].join(AtLinesNewline),
    LizeReplyText: 'Careful near the edge.',
    DirectorResponse: [
      '<scene changed="no">Harbor Pier | day 1 | Dusk | public</scene>',
      '<situation>Frost meets Lize at Harbor Pier.</situation>',
      '<input>player</input>',
      '<present>frost, lize</present>',
      '<remote></remote>',
      '<walkons enter="" leave=""/>',
      '<encounter accepted="no"></encounter>',
      '<pacing>focused_one</pacing>',
      '<narrator>Brief reply.</narrator>',
      '<direction to="lize" reacting="player" length="short">Respond to Frost.</direction>',
      '<style>none</style>',
    ].join(AtLinesNewline),
    ModelIds: Object.freeze([
      'openrouter/dir',
      'openrouter/comp',
      'openrouter/main',
      'openrouter/rec',
      'openrouter/scribe',
    ]),
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Five: 5,
    ExpectedSoloChipCount: 27,
    ShortWaitMs: 25,
    WaitTimeoutMs: 4000,
    NarrationKey: 'narration',
    NormalMode: 'normal',
    FinishReasonStop: 'stop',
    PromptTokens: 40,
    CompletionTokens: 20,
    CostUsd: 0.002,
    ActiveQueryParam: 'active',
    InactiveQueryValue: '0',
    BaseSceneState: Object.freeze({
      sceneNumber: 1,
      day: 1,
      timeLabel: 'Dusk',
      location: 'Harbor Pier',
      sceneType: 'public',
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    }),
  }),
});

/**
 * @param {string} deltaContent
 * @returns {Response}
 */
function buildOpenRouterSseResponse(deltaContent) {
  const encoder = new TextEncoder();
  const bodyStream = new ReadableStream({
    start(controller) {
      const contentFrame = JSON.stringify({ choices: [{ delta: { content: deltaContent } }] });
      const usageFrame = JSON.stringify({
        choices: [{ delta: {}, finish_reason: AtLinesUiSuite.Fixture.FinishReasonStop }],
        usage: {
          prompt_tokens: AtLinesUiSuite.Fixture.PromptTokens,
          completion_tokens: AtLinesUiSuite.Fixture.CompletionTokens,
          cost: AtLinesUiSuite.Fixture.CostUsd,
        },
      });
      controller.enqueue(encoder.encode(`${AtLinesUiSuite.Sse.DataPrefix}${contentFrame}${AtLinesUiSuite.Sse.FrameEnd}`));
      controller.enqueue(encoder.encode(`${AtLinesUiSuite.Sse.DataPrefix}${usageFrame}${AtLinesUiSuite.Sse.FrameEnd}`));
      controller.enqueue(encoder.encode(AtLinesUiSuite.Sse.DoneFrame));
      controller.close();
    },
  });
  return new Response(bodyStream, {
    status: AtLinesUiSuite.Status.Ok,
    headers: { [AtLinesUiSuite.Header.ContentType]: AtLinesUiSuite.Header.Sse },
  });
}

/**
 * @param {Array<{event: string, data: object}>} events
 * @returns {Response}
 */
function buildAppTurnSseResponse(events) {
  const encoder = new TextEncoder();
  const bodyStream = new ReadableStream({
    start(controller) {
      for (const item of events) {
        const frame = [
          `${AtLinesUiSuite.Sse.EventPrefix}${item.event}`,
          `${AtLinesUiSuite.Sse.DataPrefix}${JSON.stringify(item.data)}`,
        ].join(AtLinesUiSuite.Sse.LineEnd);
        controller.enqueue(encoder.encode(`${frame}${AtLinesUiSuite.Sse.FrameEnd}`));
      }
      controller.close();
    },
  });
  return new Response(bodyStream, {
    status: AtLinesUiSuite.Status.Ok,
    headers: { [AtLinesUiSuite.Header.ContentType]: AtLinesUiSuite.Header.Sse },
  });
}

/**
 * @param {object} inputElement
 * @param {string} nextValue
 * @param {{caretOffset?: number, selectionEnd?: number, eventName?: string}} [options]
 * @returns {Promise<void>}
 */
async function setComposerInputValue(
  inputElement,
  nextValue,
  { caretOffset = nextValue.length, selectionEnd = caretOffset, eventName = AtLinesUiSuite.Event.Input } = {},
) {
  inputElement.value = nextValue;
  inputElement.selectionStart = caretOffset;
  inputElement.selectionEnd = selectionEnd;
  await inputElement.dispatchEvent(eventName);
}

/**
 * @param {object} rootElement
 * @returns {Array<string>}
 */
function readVisibleSuggestionLabels(rootElement) {
  return rootElement
    .querySelector(AtLinesUiSuite.Selector.Suggestions)
    .querySelectorAll(AtLinesUiSuite.Selector.SuggestionChip)
    .map((chip) => chip.textContent);
}

describe('@ lines suggestion strip, debounced preview, and live WorldsServer integration', () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  it('reveals and filters @ suggestion strip by line context, updates on refresh/pagination/SSE/delete, inserts lines cleanly, and hides on streaming/inactive/clear', async () => {
    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const container = shell.querySelector(AtLinesUiSuite.Selector.AppComposerBar);
    const previewCalls = [];

    const composer = new ComposerBar({
      container,
      documentRef: /** @type {Document} */ (documentRef),
      onSend: () => {},
      onStop: () => {},
      onPreview: async (text) => {
        previewCalls.push(text);
        return {
          mode: AtLinesUiSuite.Fixture.NormalMode,
          beats: [{
            kind: ComposerBar.BeatKind.Narration,
            speakerName: AtLinesUiSuite.Label.NarratorSpeaker,
            characterId: null,
            text,
          }],
        };
      },
    });

    const suggestionsEl = container.querySelector(AtLinesUiSuite.Selector.Suggestions);
    const previewToggleBtn = container.querySelector(AtLinesUiSuite.Selector.PreviewToggle);
    const previewEl = container.querySelector(AtLinesUiSuite.Selector.ComposerPreview);
    const textInput = container.querySelector(AtLinesUiSuite.Selector.ComposerInput);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    composer.setCampaignActive(true);
    composer.setCastSuggestions([
      { label: AtLinesUiSuite.Label.NarratorChip, prefix: AtLinesUiSuite.Label.NarratorPrefix },
      { label: AtLinesUiSuite.Label.FrostChip, prefix: AtLinesUiSuite.Label.FrostPrefix },
      { label: AtLinesUiSuite.Label.LizeChip, prefix: AtLinesUiSuite.Label.LizePrefix },
      { label: AtLinesUiSuite.Label.StaffChip, prefix: AtLinesUiSuite.Label.StaffPrefix },
    ]);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    assert.equal(readVisibleSuggestionLabels(container).length, AtLinesUiSuite.Fixture.Zero);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.ProseHello);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.MidLineEmail);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtTrigger);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), false);
    const fullChips = suggestionsEl.querySelectorAll(AtLinesUiSuite.Selector.SuggestionChip);
    assert.deepEqual(
      fullChips.map((chip) => chip.textContent),
      [
        AtLinesUiSuite.Label.NarratorChip,
        AtLinesUiSuite.Label.FrostChip,
        AtLinesUiSuite.Label.LizeChip,
        AtLinesUiSuite.Label.StaffChip,
      ],
    );
    assert.deepEqual(
      fullChips.map((chip) => chip.getAttribute(AtLinesUiSuite.Attr.DataPrefix)),
      [
        AtLinesUiSuite.Label.NarratorPrefix,
        AtLinesUiSuite.Label.FrostPrefix,
        AtLinesUiSuite.Label.LizePrefix,
        AtLinesUiSuite.Label.StaffPrefix,
      ],
    );

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.FirstLineAt);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), false);
    assert.deepEqual(readVisibleSuggestionLabels(container), [
      AtLinesUiSuite.Label.NarratorChip,
      AtLinesUiSuite.Label.FrostChip,
      AtLinesUiSuite.Label.LizeChip,
      AtLinesUiSuite.Label.StaffChip,
    ]);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.FirstLineAtFrost, {
      caretOffset: AtLinesUiSuite.Fixture.CaretOnFirstLine,
      eventName: AtLinesUiSuite.Event.Keyup,
    });
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.FirstLineAtFrost, {
      caretOffset: AtLinesUiSuite.Fixture.FirstLineAtFrost.length,
      eventName: AtLinesUiSuite.Event.Click,
    });
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), false);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtFrQuery);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtFrUpperQuery);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtStaffQuery);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.StaffChip]);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtNarQuery);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.NarratorChip]);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtNoMatchQuery);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    assert.equal(readVisibleSuggestionLabels(container).length, AtLinesUiSuite.Fixture.Zero);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtColonText);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtFrostColonText);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtFrostMessageText);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtFrostMessageText, {
      caretOffset: AtLinesUiSuite.Fixture.CaretBeforeColon,
      eventName: AtLinesUiSuite.Event.Click,
    });
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtFrostMessageText, {
      caretOffset: AtLinesUiSuite.Fixture.CaretBeforeColon,
      eventName: AtLinesUiSuite.Event.Keyup,
    });
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtFrQuery);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);
    await suggestionsEl
      .querySelectorAll(AtLinesUiSuite.Selector.SuggestionChip)[AtLinesUiSuite.Fixture.Zero]
      .dispatchEvent(AtLinesUiSuite.Event.Click);
    assert.equal(textInput.value, AtLinesUiSuite.Label.FrostPrefix);
    assert.equal(textInput.selectionStart, AtLinesUiSuite.Label.FrostPrefix.length);
    assert.equal(textInput.selectionEnd, AtLinesUiSuite.Label.FrostPrefix.length);
    assert.equal(documentRef.activeElement, textInput);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    await new Promise((resolve) => setTimeout(resolve, AtLinesUiSuite.Fixture.ShortWaitMs));
    assert.equal(previewCalls.length, AtLinesUiSuite.Fixture.Zero);
    assert.equal(previewEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.FirstLineAtFr);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);
    await suggestionsEl
      .querySelectorAll(AtLinesUiSuite.Selector.SuggestionChip)[AtLinesUiSuite.Fixture.Zero]
      .dispatchEvent(AtLinesUiSuite.Event.Click);
    assert.equal(textInput.value, AtLinesUiSuite.Fixture.FirstLineFrostPrefix);
    assert.equal(textInput.selectionStart, AtLinesUiSuite.Fixture.FirstLineFrostPrefix.length);
    assert.equal(textInput.selectionEnd, AtLinesUiSuite.Fixture.FirstLineFrostPrefix.length);
    assert.equal(documentRef.activeElement, textInput);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    assert.equal(previewCalls.length, AtLinesUiSuite.Fixture.Zero);
    await previewToggleBtn.dispatchEvent(AtLinesUiSuite.Event.Click);
    assert.equal(previewCalls.length, AtLinesUiSuite.Fixture.One);
    assert.equal(previewCalls[AtLinesUiSuite.Fixture.Zero], AtLinesUiSuite.Fixture.FirstLineFrostPrefix);
    assert.equal(previewEl.classList.contains(AtLinesUiSuite.Class.IsHidden), false);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtFrostWord, {
      caretOffset: AtLinesUiSuite.Fixture.MidFrostCaret,
    });
    assert.equal(previewEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);
    await suggestionsEl
      .querySelectorAll(AtLinesUiSuite.Selector.SuggestionChip)[AtLinesUiSuite.Fixture.Zero]
      .dispatchEvent(AtLinesUiSuite.Event.Click);
    assert.equal(textInput.value, AtLinesUiSuite.Label.FrostPrefix);
    assert.equal(textInput.selectionStart, AtLinesUiSuite.Label.FrostPrefix.length);
    assert.equal(textInput.selectionEnd, AtLinesUiSuite.Label.FrostPrefix.length);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtFrostWord, {
      caretOffset: AtLinesUiSuite.Fixture.SelectionOne,
      selectionEnd: AtLinesUiSuite.Fixture.SelectionSix,
    });
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtFrQuery, {
      caretOffset: AtLinesUiSuite.Fixture.SelectionOne,
      selectionEnd: AtLinesUiSuite.Fixture.SelectionThree,
    });
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.FirstLineAtFr, {
      caretOffset: AtLinesUiSuite.Fixture.SelectionTwo,
      selectionEnd: AtLinesUiSuite.Fixture.FirstLineAtFr.length,
    });
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.LeadingSpacesAtFr);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);
    await suggestionsEl
      .querySelectorAll(AtLinesUiSuite.Selector.SuggestionChip)[AtLinesUiSuite.Fixture.Zero]
      .dispatchEvent(AtLinesUiSuite.Event.Click);
    assert.equal(textInput.value, AtLinesUiSuite.Fixture.LeadingSpacesFrostPrefix);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.LeadingTabAtFr);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);
    await suggestionsEl
      .querySelectorAll(AtLinesUiSuite.Selector.SuggestionChip)[AtLinesUiSuite.Fixture.Zero]
      .dispatchEvent(AtLinesUiSuite.Event.Click);
    assert.equal(textInput.value, AtLinesUiSuite.Fixture.LeadingTabFrostPrefix);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.MultiLineTrailingInput, {
      caretOffset: AtLinesUiSuite.Fixture.MultiLineTrailingCaretBefore,
    });
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);
    await suggestionsEl
      .querySelectorAll(AtLinesUiSuite.Selector.SuggestionChip)[AtLinesUiSuite.Fixture.Zero]
      .dispatchEvent(AtLinesUiSuite.Event.Click);
    assert.equal(textInput.value, AtLinesUiSuite.Fixture.MultiLineTrailingOutput);
    assert.equal(textInput.selectionStart, AtLinesUiSuite.Fixture.MultiLineTrailingCaretAfter);
    assert.equal(textInput.selectionEnd, AtLinesUiSuite.Fixture.MultiLineTrailingCaretAfter);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.CrlfTrailingInput, {
      caretOffset: AtLinesUiSuite.Fixture.CrlfTrailingCaretBefore,
    });
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);
    await suggestionsEl
      .querySelectorAll(AtLinesUiSuite.Selector.SuggestionChip)[AtLinesUiSuite.Fixture.Zero]
      .dispatchEvent(AtLinesUiSuite.Event.Click);
    assert.equal(textInput.value, AtLinesUiSuite.Fixture.CrlfTrailingOutput);
    assert.equal(textInput.selectionStart, AtLinesUiSuite.Fixture.CrlfTrailingCaretAfter);
    assert.equal(textInput.selectionEnd, AtLinesUiSuite.Fixture.CrlfTrailingCaretAfter);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.DoubleAt);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.DoubleAtFr);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtColonSpaceText, {
      caretOffset: AtLinesUiSuite.Fixture.One,
    });
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtColonSpaceText, {
      caretOffset: AtLinesUiSuite.Fixture.One,
      eventName: AtLinesUiSuite.Event.Click,
    });
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtColonSpaceText, {
      caretOffset: AtLinesUiSuite.Fixture.One,
      eventName: AtLinesUiSuite.Event.Keyup,
    });
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    assert.equal(previewCalls.length, AtLinesUiSuite.Fixture.One);

    composer.setDraftText(AtLinesUiSuite.Fixture.FirstLineAtFr);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), false);
    assert.deepEqual(readVisibleSuggestionLabels(container), [AtLinesUiSuite.Label.FrostChip]);

    composer.setDraftText(AtLinesUiSuite.Fixture.PlainDraft);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(textInput, AtLinesUiSuite.Fixture.AtTrigger);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), false);

    composer.setStreaming(true);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    assert.equal(readVisibleSuggestionLabels(container).length, AtLinesUiSuite.Fixture.Zero);

    composer.setStreaming(false);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), false);
    assert.equal(
      suggestionsEl.querySelectorAll(AtLinesUiSuite.Selector.SuggestionChip).length,
      AtLinesUiSuite.Fixture.Three + AtLinesUiSuite.Fixture.One,
    );

    composer.setCampaignActive(false);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    composer.setCampaignActive(true);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), false);

    composer.clearDraft();
    assert.equal(textInput.value, AtLinesUiSuite.Fixture.EmptyText);
    assert.equal(textInput.selectionStart, AtLinesUiSuite.Fixture.Zero);
    assert.equal(textInput.selectionEnd, AtLinesUiSuite.Fixture.Zero);
    assert.equal(suggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    const pagedActiveNpcs = [];
    for (let npcIndex = AtLinesUiSuite.Fixture.One; npcIndex <= AtLinesUiSuite.Fixture.NpcPageCount; npcIndex += AtLinesUiSuite.Fixture.One) {
      const padded = String(npcIndex).padStart(AtLinesUiSuite.Fixture.PadWidth, AtLinesUiSuite.Fixture.PadChar);
      pagedActiveNpcs.push({
        id: `${AtLinesUiSuite.Fixture.NpcIdPrefix}${padded}`,
        handle: `${AtLinesUiSuite.Fixture.NpcHandlePrefix}${padded}`,
        name: `${AtLinesUiSuite.Fixture.NpcPagePrefix}${padded}`,
        active: true,
      });
    }
    const narratorNpc = {
      id: AtLinesUiSuite.Fixture.NpcNarratorId,
      handle: AtLinesUiSuite.Fixture.NpcNarratorHandle,
      name: AtLinesUiSuite.Label.NarratorSpeaker,
      active: true,
    };
    const msWilliamsNpc = {
      id: AtLinesUiSuite.Fixture.NpcActiveId,
      handle: AtLinesUiSuite.Fixture.NpcActiveHandle,
      name: AtLinesUiSuite.Fixture.NpcActiveName,
      active: true,
    };
    const pilotNpc = {
      id: AtLinesUiSuite.Fixture.NpcPilotId,
      handle: AtLinesUiSuite.Fixture.NpcPilotHandle,
      name: AtLinesUiSuite.Fixture.NpcPilotName,
      active: true,
    };
    const deactivatedFirstNpc = {
      ...pagedActiveNpcs[AtLinesUiSuite.Fixture.Zero],
      active: false,
    };

    let includeMarenInEnsemble = false;
    const harness = createBrowserHarness({
      /**
       * @param {object} record
       * @returns {{status: number, body: object} | Response | null}
       */
      routeOverride: (record) => {
        if (record.method === AtLinesUiSuite.Method.Get && record.path === AtLinesUiSuite.Route.Campaigns) {
          return {
            status: AtLinesUiSuite.Status.Ok,
            body: buildPage([
              {
                id: AtLinesUiSuite.Fixture.EnsembleId,
                title: AtLinesUiSuite.Fixture.EnsembleTitle,
                campaignType: AtLinesUiSuite.CampaignType.Ensemble,
                playerCharacterId: AtLinesUiSuite.Fixture.FrostId,
                sceneState: { ...AtLinesUiSuite.Fixture.BaseSceneState },
              },
              {
                id: AtLinesUiSuite.Fixture.SoloId,
                title: AtLinesUiSuite.Fixture.SoloTitle,
                campaignType: AtLinesUiSuite.CampaignType.Solo,
                playerCharacterId: AtLinesUiSuite.Fixture.AriaId,
                sceneState: { ...AtLinesUiSuite.Fixture.BaseSceneState, location: AtLinesUiSuite.Fixture.SoloLocation },
              },
            ]),
          };
        }
        if (record.method === AtLinesUiSuite.Method.Get && record.path === `${AtLinesUiSuite.Route.Campaigns}/${AtLinesUiSuite.Fixture.EnsembleId}${AtLinesUiSuite.Route.CharactersSuffix}`) {
          const baseCast = [
            buildCharacter({ id: AtLinesUiSuite.Fixture.FrostId, name: AtLinesUiSuite.Fixture.FrostName, slug: AtLinesUiSuite.Fixture.FrostSlug }),
            buildCharacter({ id: AtLinesUiSuite.Fixture.LizeId, name: AtLinesUiSuite.Fixture.LizeName, slug: AtLinesUiSuite.Fixture.LizeSlug }),
            {
              ...buildCharacter({ id: AtLinesUiSuite.Fixture.ArchivedId, name: AtLinesUiSuite.Fixture.ArchivedName, slug: AtLinesUiSuite.Fixture.ArchivedSlug }),
              archived: true,
            },
          ];
          if (includeMarenInEnsemble) {
            baseCast.push(
              buildCharacter({ id: AtLinesUiSuite.Fixture.MarenId, name: AtLinesUiSuite.Fixture.MarenName, slug: AtLinesUiSuite.Fixture.MarenSlug }),
            );
          }
          return {
            status: AtLinesUiSuite.Status.Ok,
            body: buildPage(baseCast),
          };
        }
        if (record.method === AtLinesUiSuite.Method.Get && record.path === `${AtLinesUiSuite.Route.Campaigns}/${AtLinesUiSuite.Fixture.SoloId}${AtLinesUiSuite.Route.CharactersSuffix}`) {
          return {
            status: AtLinesUiSuite.Status.Ok,
            body: buildPage([
              buildCharacter({ id: AtLinesUiSuite.Fixture.AriaId, name: AtLinesUiSuite.Fixture.AriaName, slug: AtLinesUiSuite.Fixture.AriaSlug }),
            ]),
          };
        }
        if (record.method === AtLinesUiSuite.Method.Get && record.path === `${AtLinesUiSuite.Route.Campaigns}/${AtLinesUiSuite.Fixture.SoloId}${AtLinesUiSuite.Route.EncounterNpcsSuffix}`) {
          const wantActive = record.search.get(AtLinesUiSuite.Fixture.ActiveQueryParam) !== AtLinesUiSuite.Fixture.InactiveQueryValue;
          if (!wantActive) {
            return {
              status: AtLinesUiSuite.Status.Ok,
              body: buildPage([{
                id: AtLinesUiSuite.Fixture.NpcInactiveId,
                handle: AtLinesUiSuite.Fixture.NpcInactiveHandle,
                name: AtLinesUiSuite.Fixture.NpcInactiveName,
                active: false,
              }]),
            };
          }
          const afterCursor = record.search.get(AtLinesUiSuite.Fixture.AfterQueryParam);
          if (afterCursor === AtLinesUiSuite.Fixture.SecondNpcCursor) {
            return {
              status: AtLinesUiSuite.Status.Ok,
              body: {
                items: [msWilliamsNpc],
                total: AtLinesUiSuite.Fixture.NpcPageCount + AtLinesUiSuite.Fixture.Two,
                nextCursor: null,
              },
            };
          }
          return {
            status: AtLinesUiSuite.Status.Ok,
            body: {
              items: [...pagedActiveNpcs, narratorNpc],
              total: AtLinesUiSuite.Fixture.NpcPageCount + AtLinesUiSuite.Fixture.Two,
              nextCursor: AtLinesUiSuite.Fixture.SecondNpcCursor,
            },
          };
        }
        if (record.method === AtLinesUiSuite.Method.Post && record.path === `${AtLinesUiSuite.Route.Campaigns}/${AtLinesUiSuite.Fixture.SoloId}${AtLinesUiSuite.Route.TurnsSuffix}`) {
          const liveNpcs = [deactivatedFirstNpc, ...pagedActiveNpcs.slice(AtLinesUiSuite.Fixture.One), msWilliamsNpc, pilotNpc];
          const committedData = {
            sceneState: { ...AtLinesUiSuite.Fixture.BaseSceneState, location: AtLinesUiSuite.Fixture.SoloLocation },
            encounterNpcs: liveNpcs,
            userTurn: {
              id: AtLinesUiSuite.Fixture.SoloUserTurnId,
              seq: AtLinesUiSuite.Fixture.One,
              role: AtLinesUiSuite.Fixture.UserRole,
              mode: AtLinesUiSuite.Fixture.NormalMode,
              sceneNumber: AtLinesUiSuite.Fixture.One,
              rawText: AtLinesUiSuite.Fixture.SoloTurnText,
              beats: [{
                id: AtLinesUiSuite.Fixture.SoloUserBeatId,
                speakerType: AtLinesUiSuite.Fixture.PlayerSpeakerType,
                characterId: AtLinesUiSuite.Fixture.AriaId,
                speakerName: AtLinesUiSuite.Fixture.AriaName,
                text: AtLinesUiSuite.Fixture.SoloTurnText,
              }],
            },
            assistantTurn: {
              id: AtLinesUiSuite.Fixture.SoloAssistantTurnId,
              seq: AtLinesUiSuite.Fixture.Two,
              role: AtLinesUiSuite.Fixture.AssistantRole,
              mode: AtLinesUiSuite.Fixture.NormalMode,
              sceneNumber: AtLinesUiSuite.Fixture.One,
              rawText: AtLinesUiSuite.Fixture.SoloReplyText,
              beats: [{
                id: AtLinesUiSuite.Fixture.SoloAssistantBeatId,
                speakerType: AtLinesUiSuite.Fixture.PlayerSpeakerType,
                characterId: null,
                speakerName: AtLinesUiSuite.Fixture.NpcPilotName,
                text: AtLinesUiSuite.Fixture.SoloReplyText,
              }],
            },
          };
          return buildAppTurnSseResponse([
            { event: AtLinesUiSuite.Sse.CommittedEvent, data: committedData },
            {
              event: AtLinesUiSuite.Sse.DoneEvent,
              data: {
                sceneState: committedData.sceneState,
                encounterNpcs: liveNpcs,
              },
            },
          ]);
        }
        if (record.method === AtLinesUiSuite.Method.Delete && record.path === `${AtLinesUiSuite.Route.Campaigns}/${AtLinesUiSuite.Fixture.SoloId}${AtLinesUiSuite.Route.TurnsLastSuffix}`) {
          return {
            status: AtLinesUiSuite.Status.Ok,
            body: {
              deletedUserTurnId: AtLinesUiSuite.Fixture.SoloUserTurnId,
              deletedAssistantTurnId: AtLinesUiSuite.Fixture.SoloAssistantTurnId,
              deletedSeqs: [AtLinesUiSuite.Fixture.One, AtLinesUiSuite.Fixture.Two],
              restoredSceneState: { ...AtLinesUiSuite.Fixture.BaseSceneState, location: AtLinesUiSuite.Fixture.SoloLocation },
              restoredEncounterNpcs: [...pagedActiveNpcs, msWilliamsNpc],
            },
          };
        }
        if (record.method === AtLinesUiSuite.Method.Post && record.path.endsWith(AtLinesUiSuite.Route.PreviewSuffix)) {
          return {
            status: AtLinesUiSuite.Status.Ok,
            body: { mode: AtLinesUiSuite.Fixture.NormalMode, beats: [] },
          };
        }
        if (
          record.method === AtLinesUiSuite.Method.Get &&
          (
            record.path.startsWith(`${AtLinesUiSuite.Route.Campaigns}${AtLinesUiSuite.Route.Slash}${AtLinesUiSuite.Fixture.EnsembleId}${AtLinesUiSuite.Route.Slash}`) ||
            record.path.startsWith(`${AtLinesUiSuite.Route.Campaigns}${AtLinesUiSuite.Route.Slash}${AtLinesUiSuite.Fixture.SoloId}${AtLinesUiSuite.Route.Slash}`)
          )
        ) {
          return { status: AtLinesUiSuite.Status.Ok, body: buildPage([]) };
        }
        return null;
      },
    });

    await harness.app.init();
    const appSuggestionsEl = harness.shell.querySelector(AtLinesUiSuite.Selector.Suggestions);
    const appComposerInput = harness.shell.querySelector(AtLinesUiSuite.Selector.ComposerInput);
    assert.equal(appSuggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    assert.equal(readVisibleSuggestionLabels(harness.shell).length, AtLinesUiSuite.Fixture.Zero);

    await setComposerInputValue(appComposerInput, AtLinesUiSuite.Fixture.AtTrigger, {
      caretOffset: AtLinesUiSuite.Fixture.One,
    });
    assert.deepEqual(readVisibleSuggestionLabels(harness.shell), [
      AtLinesUiSuite.Label.NarratorChip,
      AtLinesUiSuite.Label.FrostChip,
      AtLinesUiSuite.Label.LizeChip,
    ]);

    includeMarenInEnsemble = true;
    await harness.shell.querySelector(AtLinesUiSuite.Selector.InspectorToggle).dispatchEvent(AtLinesUiSuite.Event.Click);
    const castTabButton = harness.shell
      .querySelector(AtLinesUiSuite.Selector.InspectorDrawer)
      .querySelectorAll(AtLinesUiSuite.Selector.ButtonTag)
      .find((button) => button.textContent === AtLinesUiSuite.Label.CastTab);
    await castTabButton.dispatchEvent(AtLinesUiSuite.Event.Click);
    await waitUntil(() => readVisibleSuggestionLabels(harness.shell).includes(AtLinesUiSuite.Label.MarenChip));
    assert.deepEqual(readVisibleSuggestionLabels(harness.shell), [
      AtLinesUiSuite.Label.NarratorChip,
      AtLinesUiSuite.Label.FrostChip,
      AtLinesUiSuite.Label.LizeChip,
      AtLinesUiSuite.Label.MarenChip,
    ]);

    const campaignSelect = harness.shell.querySelector(AtLinesUiSuite.Selector.CampaignSelect);
    campaignSelect.value = AtLinesUiSuite.Fixture.SoloId;
    await campaignSelect.dispatchEvent(AtLinesUiSuite.Event.Change);
    await waitUntil(() => readVisibleSuggestionLabels(harness.shell).includes(AtLinesUiSuite.Label.MsWilliamsChip));
    const soloChips = readVisibleSuggestionLabels(harness.shell);
    assert.equal(soloChips.length, AtLinesUiSuite.Fixture.ExpectedSoloChipCount);
    assert.equal(
      soloChips.filter((label) => label === AtLinesUiSuite.Label.NarratorChip).length,
      AtLinesUiSuite.Fixture.One,
    );
    assert.equal(soloChips.includes(AtLinesUiSuite.Label.AriaChip), true);
    assert.equal(soloChips.includes(AtLinesUiSuite.Label.NpcOneChip), true);
    assert.equal(soloChips.includes(AtLinesUiSuite.Label.MsWilliamsChip), true);

    const soloSendBtn = harness.shell
      .querySelector(AtLinesUiSuite.Selector.AppComposerBar)
      .querySelectorAll(AtLinesUiSuite.Selector.ButtonTag)
      .find((button) => button.textContent === AtLinesUiSuite.Label.Send);
    await setComposerInputValue(appComposerInput, AtLinesUiSuite.Fixture.SoloTurnText);
    assert.equal(appSuggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    await soloSendBtn.dispatchEvent(AtLinesUiSuite.Event.Click);
    await waitUntil(() => (
      soloSendBtn.textContent === AtLinesUiSuite.Label.Send &&
      harness.shell.querySelector(AtLinesUiSuite.Selector.AppChatView).querySelectorAll(AtLinesUiSuite.Selector.TurnCard).length === AtLinesUiSuite.Fixture.Two
    ));
    assert.equal(appSuggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(appComposerInput, AtLinesUiSuite.Fixture.AtTrigger, {
      caretOffset: AtLinesUiSuite.Fixture.One,
    });
    assert.equal(readVisibleSuggestionLabels(harness.shell).includes(AtLinesUiSuite.Label.HarborPilotChip), true);
    assert.equal(readVisibleSuggestionLabels(harness.shell).includes(AtLinesUiSuite.Label.NpcOneChip), false);

    const deleteTurnBtn = harness.shell
      .querySelector(AtLinesUiSuite.Selector.AppChatView)
      .querySelectorAll(AtLinesUiSuite.Selector.ButtonTag)
      .find((button) => button.textContent === AtLinesUiSuite.Label.Delete);
    await deleteTurnBtn.dispatchEvent(AtLinesUiSuite.Event.Click);
    const confirmDeleteBtn = harness.shell
      .querySelector(AtLinesUiSuite.Selector.ModalRoot)
      .querySelectorAll(AtLinesUiSuite.Selector.ButtonTag)
      .find((button) => button.textContent === AtLinesUiSuite.Label.DeleteTurn);
    await confirmDeleteBtn.dispatchEvent(AtLinesUiSuite.Event.Click);
    await waitUntil(() => readVisibleSuggestionLabels(harness.shell).includes(AtLinesUiSuite.Label.NpcOneChip));
    assert.equal(readVisibleSuggestionLabels(harness.shell).includes(AtLinesUiSuite.Label.HarborPilotChip), false);

    await setComposerInputValue(appComposerInput, AtLinesUiSuite.Fixture.EmptyText, {
      caretOffset: AtLinesUiSuite.Fixture.Zero,
    });
    assert.equal(appSuggestionsEl.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
  });

  it('previews multi-beat @ lines, renders pending preview beats while streaming, commits multi-beat turn, refuses invalid @ syntax with 400, and clears preview on campaign switch', async () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), AtLinesUiSuite.TempPrefix));
    const localDir = path.join(tempRoot, AtLinesUiSuite.LocalDirName);
    fs.mkdirSync(localDir, { recursive: true, mode: AtLinesUiSuite.Fixture.DirMode });
    const config = Object.freeze({
      port: AtLinesUiSuite.Fixture.Zero,
      rootDir: tempRoot,
      localDir,
      dbPath: path.join(localDir, AtLinesUiSuite.DbName),
      secretsPath: path.join(localDir, AtLinesUiSuite.SecretsName),
      syncStatePath: path.join(localDir, AtLinesUiSuite.SyncStateName),
      conflictsDir: path.join(localDir, AtLinesUiSuite.ConflictsDirName),
      envApiKey: AtLinesUiSuite.Fixture.ApiKey,
      r2: null,
    });

    const store = new SqliteStore(config.dbPath);
    const directorGate = createDeferred();
    let directorStarted = false;

    const scriptedResponses = [
      async () => {
        directorStarted = true;
        await directorGate.promise;
        return new Response(
          JSON.stringify({
            choices: [{
              message: { content: AtLinesUiSuite.Fixture.DirectorResponse },
              finish_reason: AtLinesUiSuite.Fixture.FinishReasonStop,
            }],
            usage: {
              prompt_tokens: AtLinesUiSuite.Fixture.PromptTokens,
              completion_tokens: AtLinesUiSuite.Fixture.CompletionTokens,
              cost: AtLinesUiSuite.Fixture.CostUsd,
            },
          }),
          { status: AtLinesUiSuite.Status.Ok, headers: { [AtLinesUiSuite.Header.ContentType]: AtLinesUiSuite.Header.Json } },
        );
      },
      () => buildOpenRouterSseResponse(AtLinesUiSuite.Fixture.NarrationReply),
      () => buildOpenRouterSseResponse(AtLinesUiSuite.Fixture.LizeReply),
    ];

    const client = new OpenRouterClient({
      apiKeyProvider: () => AtLinesUiSuite.Fixture.ApiKey,
      retryOptions: { delaysMs: [AtLinesUiSuite.Fixture.Zero], wait: async () => {} },
      fetchImpl: async (url, init) => {
        const nextHandler = scriptedResponses.shift();
        if (nextHandler === undefined) {
          throw new Error(`${AtLinesUiSuite.Fixture.UnexpectedOpenRouterPrefix}${String(url)}`);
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
      modelCatalog: createFakeModelCatalog({ modelIds: [...AtLinesUiSuite.Fixture.ModelIds] }).catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(tempRoot, { recursive: true, force: true });
    });

    const recordedRequests = [];
    const liveApi = new WorldsApi({
      baseUrl: started.url,
      csrfToken: started.csrfToken,
      fetchImpl: async (url, init) => {
        const parsed = new URL(String(url), started.url);
        recordedRequests.push({
          method: init?.method ?? AtLinesUiSuite.Method.Get,
          path: parsed.pathname,
          body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
        });
        return await fetch(url, {
          ...init,
          headers: {
            ...(init?.headers ?? {}),
            [AtLinesUiSuite.Header.Origin]: started.url,
          },
        });
      },
    });

    await liveApi.updateSettings({
      models: {
        director: AtLinesUiSuite.Fixture.ModelIds[AtLinesUiSuite.Fixture.Zero],
        composer: AtLinesUiSuite.Fixture.ModelIds[AtLinesUiSuite.Fixture.One],
        main: AtLinesUiSuite.Fixture.ModelIds[AtLinesUiSuite.Fixture.Two],
        recurring: AtLinesUiSuite.Fixture.ModelIds[AtLinesUiSuite.Fixture.Three],
        scribe: AtLinesUiSuite.Fixture.ModelIds[AtLinesUiSuite.Fixture.Five - AtLinesUiSuite.Fixture.One],
      },
      publicOdds: AtLinesUiSuite.Fixture.Zero,
      privateOdds: AtLinesUiSuite.Fixture.Zero,
      scribeInterval: AtLinesUiSuite.Fixture.Zero,
      pedantEnabled: false,
    });

    const ensembleCampaign = await liveApi.createCampaign({
      title: AtLinesUiSuite.Fixture.EnsembleTitle,
      premise: AtLinesUiSuite.Fixture.EnsemblePremise,
      campaignType: AtLinesUiSuite.CampaignType.Ensemble,
    });
    const frost = await liveApi.createCharacter(ensembleCampaign.id, {
      slug: AtLinesUiSuite.Fixture.FrostSlug,
      name: AtLinesUiSuite.Fixture.FrostName,
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Slate,
    });
    const lize = await liveApi.createCharacter(ensembleCampaign.id, {
      slug: AtLinesUiSuite.Fixture.LizeSlug,
      name: AtLinesUiSuite.Fixture.LizeName,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Rose,
    });
    await liveApi.createCharacter(ensembleCampaign.id, {
      slug: AtLinesUiSuite.Fixture.ViolaSlug,
      name: AtLinesUiSuite.Fixture.ViolaName,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Amber,
    });
    await liveApi.createCharacter(ensembleCampaign.id, {
      slug: AtLinesUiSuite.Fixture.ArchivedSlug,
      name: AtLinesUiSuite.Fixture.ArchivedName,
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Plum,
      archived: true,
    });
    await liveApi.updateCampaign(ensembleCampaign.id, {
      sceneState: {
        ...ensembleCampaign.sceneState,
        location: AtLinesUiSuite.Fixture.HarborLocation,
        presentIds: [frost.id, lize.id],
      },
    });

    const soloCampaign = await liveApi.createCampaign({
      title: AtLinesUiSuite.Fixture.SoloTitle,
      premise: AtLinesUiSuite.Fixture.SoloPremise,
      campaignType: AtLinesUiSuite.CampaignType.Solo,
    });
    await liveApi.createCharacter(soloCampaign.id, {
      slug: AtLinesUiSuite.Fixture.AriaSlug,
      name: AtLinesUiSuite.Fixture.AriaName,
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Teal,
    });
    await liveApi.createEncounterNpc(soloCampaign.id, {
      handle: AtLinesUiSuite.Fixture.NpcActiveHandle,
      name: AtLinesUiSuite.Fixture.NpcActiveName,
      species: AtLinesUiSuite.Fixture.NpcActiveSpecies,
      appearance: AtLinesUiSuite.Fixture.NpcActiveAppearance,
    });
    const inactiveNpc = await liveApi.createEncounterNpc(soloCampaign.id, {
      handle: AtLinesUiSuite.Fixture.NpcInactiveHandle,
      name: AtLinesUiSuite.Fixture.NpcInactiveName,
      species: AtLinesUiSuite.Fixture.NpcInactiveSpecies,
      appearance: AtLinesUiSuite.Fixture.NpcInactiveAppearance,
    });
    await liveApi.updateEncounterNpc(soloCampaign.id, inactiveNpc.id, { active: false });

    const { documentRef, createRootShell } = createFakeDomEnvironment();
    const shell = createRootShell();
    const app = new WorldsApp({
      api: liveApi,
      rootElement: shell,
      documentRef,
    });
    await app.init();

    const campaignSelect = shell.querySelector(AtLinesUiSuite.Selector.CampaignSelect);
    const suggestionsBox = shell.querySelector(AtLinesUiSuite.Selector.Suggestions);
    const composerBar = shell.querySelector(AtLinesUiSuite.Selector.AppComposerBar);
    const composerInput = shell.querySelector(AtLinesUiSuite.Selector.ComposerInput);
    assert.equal(suggestionsBox.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(composerInput, AtLinesUiSuite.Fixture.AtTrigger, {
      caretOffset: AtLinesUiSuite.Fixture.One,
    });
    if (campaignSelect.value !== ensembleCampaign.id) {
      campaignSelect.value = ensembleCampaign.id;
      await campaignSelect.dispatchEvent(AtLinesUiSuite.Event.Change);
      await waitUntil(
        () => readVisibleSuggestionLabels(shell).includes(AtLinesUiSuite.Label.ViolaChip),
        AtLinesUiSuite.Fixture.WaitTimeoutMs,
      );
    }

    const initialChips = readVisibleSuggestionLabels(shell);
    assert.deepEqual(initialChips, [
      AtLinesUiSuite.Label.NarratorChip,
      AtLinesUiSuite.Label.FrostChip,
      AtLinesUiSuite.Label.LizeChip,
      AtLinesUiSuite.Label.ViolaChip,
    ]);

    const previewBox = shell.querySelector(AtLinesUiSuite.Selector.ComposerPreview);
    const previewToggleBtn = composerBar.querySelector(AtLinesUiSuite.Selector.PreviewToggle);
    const alertBox = composerBar.querySelector(AtLinesUiSuite.Selector.InlineAlert);
    const chatContainer = shell.querySelector(AtLinesUiSuite.Selector.AppChatView);
    const sendButton = composerBar
      .querySelectorAll(AtLinesUiSuite.Selector.ButtonTag)
      .find((button) => button.textContent === AtLinesUiSuite.Label.Send);

    composerInput.value = AtLinesUiSuite.Fixture.FiveLineMessage;
    await composerInput.dispatchEvent(AtLinesUiSuite.Event.Input);
    assert.equal(previewBox.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    assert.equal(
      recordedRequests.filter(
        (request) => request.method === AtLinesUiSuite.Method.Post && request.path.endsWith(AtLinesUiSuite.Route.PreviewSuffix),
      ).length,
      AtLinesUiSuite.Fixture.Zero,
    );

    await previewToggleBtn.dispatchEvent(AtLinesUiSuite.Event.Click);
    await waitUntil(
      () => previewBox.querySelectorAll(AtLinesUiSuite.Selector.PreviewItem).length === AtLinesUiSuite.Fixture.Five,
      AtLinesUiSuite.Fixture.WaitTimeoutMs,
    );
    const previewRequests = recordedRequests.filter(
      (request) => request.method === AtLinesUiSuite.Method.Post && request.path.endsWith(AtLinesUiSuite.Route.PreviewSuffix),
    );
    assert.equal(previewRequests.length, AtLinesUiSuite.Fixture.One);
    assert.deepEqual(
      previewBox.querySelectorAll(AtLinesUiSuite.Selector.PreviewSpeaker).map((node) => node.textContent),
      [
        AtLinesUiSuite.Fixture.FrostName,
        AtLinesUiSuite.Label.NarrationPreviewLabel,
        AtLinesUiSuite.Fixture.LizeName,
        AtLinesUiSuite.Label.AwayViola,
        AtLinesUiSuite.Label.WalkOnBartender,
      ],
    );

    await sendButton.dispatchEvent(AtLinesUiSuite.Event.Click);
    await waitUntil(
      () => directorStarted || alertBox.textContent.length > AtLinesUiSuite.Fixture.Zero,
      AtLinesUiSuite.Fixture.WaitTimeoutMs,
    );
    assert.equal(alertBox.textContent, AtLinesUiSuite.Fixture.EmptyText);
    assert.equal(directorStarted, true);

    const turnPosts = recordedRequests.filter(
      (request) => request.method === AtLinesUiSuite.Method.Post && request.path.endsWith(AtLinesUiSuite.Route.TurnsSuffix),
    );
    assert.equal(turnPosts.length, AtLinesUiSuite.Fixture.One);
    assert.equal(turnPosts[AtLinesUiSuite.Fixture.Zero].body.text, AtLinesUiSuite.Fixture.FiveLineMessage);
    assert.equal(turnPosts[AtLinesUiSuite.Fixture.Zero].body.mode, AtLinesUiSuite.Fixture.NormalMode);
    assert.equal(turnPosts[AtLinesUiSuite.Fixture.Zero].body.oocNudge, null);
    assert.equal(Object.hasOwn(turnPosts[AtLinesUiSuite.Fixture.Zero].body, AtLinesUiSuite.Fixture.NarrationKey), false);

    const streamingUserCard = chatContainer.querySelector(AtLinesUiSuite.Selector.TurnStreaming);
    assert.notEqual(streamingUserCard, null);
    assert.deepEqual(
      streamingUserCard.querySelectorAll(AtLinesUiSuite.Selector.BeatSpeaker).map((node) => node.textContent),
      [
        AtLinesUiSuite.Fixture.FrostName,
        AtLinesUiSuite.Label.NarratorSpeaker,
        AtLinesUiSuite.Fixture.LizeName,
        AtLinesUiSuite.Fixture.ViolaName,
        AtLinesUiSuite.Fixture.BartenderSpeaker,
      ],
    );
    assert.deepEqual(
      streamingUserCard.querySelectorAll(AtLinesUiSuite.Selector.BeatText).map((node) => node.textContent),
      [...AtLinesUiSuite.Fixture.FiveLineSegments],
    );

    directorGate.resolve();
    await waitUntil(
      () => (
        sendButton.textContent === AtLinesUiSuite.Label.Send &&
        chatContainer.querySelectorAll(AtLinesUiSuite.Selector.TurnCard).length === AtLinesUiSuite.Fixture.Two
      ),
      AtLinesUiSuite.Fixture.WaitTimeoutMs,
    );

    const committedUserCard = chatContainer.querySelectorAll(AtLinesUiSuite.Selector.TurnUser)[AtLinesUiSuite.Fixture.Zero];
    assert.deepEqual(
      committedUserCard.querySelectorAll(AtLinesUiSuite.Selector.BeatSpeaker).map((node) => node.textContent),
      [
        AtLinesUiSuite.Fixture.FrostName,
        AtLinesUiSuite.Label.NarratorSpeaker,
        AtLinesUiSuite.Fixture.LizeName,
        AtLinesUiSuite.Fixture.ViolaName,
        AtLinesUiSuite.Fixture.BartenderSpeaker,
      ],
    );
    assert.deepEqual(
      committedUserCard.querySelectorAll(AtLinesUiSuite.Selector.BeatText).map((node) => node.textContent),
      [...AtLinesUiSuite.Fixture.FiveLineSegments],
    );
    assert.ok(chatContainer.textContent.includes(AtLinesUiSuite.Fixture.NarrationReplyText));
    assert.ok(chatContainer.textContent.includes(AtLinesUiSuite.Fixture.LizeReplyText));

    composerInput.value = AtLinesUiSuite.Fixture.EmptyBeatInput;
    await composerInput.dispatchEvent(AtLinesUiSuite.Event.Input);
    assert.equal(previewBox.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    await previewToggleBtn.dispatchEvent(AtLinesUiSuite.Event.Click);
    await waitUntil(
      () => previewBox.classList.contains(AtLinesUiSuite.Class.IsDanger),
      AtLinesUiSuite.Fixture.WaitTimeoutMs,
    );
    assert.equal(previewBox.textContent, AtLinesUiSuite.Fixture.EmptyBeatError);

    campaignSelect.value = soloCampaign.id;
    await campaignSelect.dispatchEvent(AtLinesUiSuite.Event.Change);
    assert.equal(previewBox.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
    assert.equal(suggestionsBox.classList.contains(AtLinesUiSuite.Class.IsHidden), true);

    await setComposerInputValue(composerInput, AtLinesUiSuite.Fixture.AtTrigger, {
      caretOffset: AtLinesUiSuite.Fixture.One,
    });
    await waitUntil(
      () => readVisibleSuggestionLabels(shell).includes(AtLinesUiSuite.Label.MsWilliamsChip),
      AtLinesUiSuite.Fixture.WaitTimeoutMs,
    );
    const soloChipLabels = readVisibleSuggestionLabels(shell);
    assert.deepEqual(soloChipLabels, [
      AtLinesUiSuite.Label.NarratorChip,
      AtLinesUiSuite.Label.AriaChip,
      AtLinesUiSuite.Label.MsWilliamsChip,
    ]);

    await setComposerInputValue(composerInput, AtLinesUiSuite.Fixture.EmptyText, {
      caretOffset: AtLinesUiSuite.Fixture.Zero,
    });
    assert.equal(suggestionsBox.classList.contains(AtLinesUiSuite.Class.IsHidden), true);
  });
});
