import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsApp } from '../public/app.mjs';
import { BuilderDraftState } from '../public/components/BuilderDraftState.mjs';
import { BuilderView } from '../public/components/BuilderView.mjs';
import { ConfirmModal } from '../public/components/ConfirmModal.mjs';
import { RuleDefaults } from '../src/store/RuleDefaults.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';

const Fixtures = Object.freeze({
  IndexHtmlPath: path.resolve(import.meta.dirname, '..', 'public', 'index.html'),
  MemoryDbPath: ':memory:',
  Utf8: 'utf8',
  Empty: '',
  Space: ' ',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Six: 6,
  Eight: 8,
  Ten: 10,
  Twelve: 12,
  Thirty: 30,
  TwoThousandOne: 2001,
  ScrollHeightDefault: 100,
  MobileInnerWidth: 600,
  TimeoutMs: 2000,
  PollWaitMs: 5,
  FastPollIntervalMs: 20,
  FastDebounceMs: 15,
  ShortAutoDismissMs: 5000,
  OkStatus: 200,
  CsrfToken: 'csrf-builder-ui-test-token',
  BaseOrigin: 'http://localhost',
  BaseHref: 'http://localhost/',
  RootPath: '/',
  DefaultTitle: 'Worlds',
  BuilderTitle: 'Campaign Builder — Worlds',
  LibraryTitle: 'Library — Worlds',
  CampaignId: 'camp-bui-1',
  CampaignTitle: 'Iron Crown',
  CampaignTypeEnsemble: 'ensemble',
  CampaignTypeSolo: 'solo',
  CampaignPremise: 'Northern border intrigue.',
  SecretPremise: 'The Regent is a changeling spy.',
  ProseSampleText: 'Rain slicked the cobblestones as lanterns flickered.',
  ProseSampleHtml: 'Bad <script>alert(1)</script> sample',
  ProseSampleChar: 'a',
  StyleNotes: 'Taut noir atmosphere.',
  CampaignLocation: 'Harbor',
  CampaignTimeEvening: 'Evening',
  CampaignScenePublic: 'public',
  DraftMessage: 'Unsent Play draft for the northern bridge',
  TurnText: 'Lantern light shimmered over the docks.',
  TurnId: 'turn-bui-1',
  TurnRoleAssistant: 'assistant',
  BeatId: 'beat-bui-1',
  SpeakerTypeNarrator: 'narrator',
  SpeakerNameNarrator: 'Narrator',
  ModelDirector: 'test/dir-text',
  ModelComposer: 'test/comp-text',
  ModelImageOnly: 'test/flux-image-only',
  ModelOverride: 'test/gen-override',
  ApiKeySourceEnv: 'env',
  DraftIdOne: 'draft-1',
  DraftIdTwo: 'draft-2',
  DraftIdDup: 'draft-dup-1',
  DraftIdLegacy: 'draft-legacy-1',
  DraftTitleOne: 'Cinder Wastes',
  DraftTitleTwo: 'Glass Spire',
  DraftTitleLegacy: 'Legacy Harbor Plot',
  DraftTitleEdited: 'Cinder Wastes Revised',
  PlotIdea: 'Smugglers uncover a sunken vault beneath the harbor.',
  HooksCountText: '3',
  HookOne: 'The lighthouse bell tolls at midnight.',
  HookTwo: 'A sealed crate bears the ducal crest.',
  LegacyRegionPrompt: 'Salt marshes and smugglers',
  LegacyGlossaryTerm: 'Tidewatch',
  LegacyGlossaryDef: 'Harbor watch patrols the docks at dusk.',
  InvalidCellValue: 'abc',
  InvalidDayValue: '0',
  PlayerTemplateId: 'tpl-player-1',
  PlayerTemplateLabel: 'Harbor Courier',
  PlayerTemplateName: 'Rowan',
  PlayerTemplateSlug: 'rowan',
  PlayerTemplateToken: 'teal',
  PlayerTemplateInitials: 'RW',
  PlayerTemplateUpdatedAt: '2026-12-15T10:00:00Z',
  PlayerTemplateAge: '26',
  PlayerTemplateHair: 'dark brown',
  CastTemplateIdWithAvatar: 'tpl-cast-avatar',
  CastTemplateLabelWithAvatar: 'Dockmaster Mara',
  CastTemplateNameWithAvatar: 'Mara',
  CastTemplateSlugWithAvatar: 'mara',
  CastTemplateToken: 'rose',
  CastTemplateInitials: 'MA',
  CastTemplateUpdatedAt: '2026-12-15T11:00:00Z',
  CastTemplateIdNoAvatar: 'tpl-cast-no-avatar',
  CastTemplateLabelNoAvatar: 'Quiet Fen',
  CastTemplateNameNoAvatar: 'Fen',
  CastTemplateSlugNoAvatar: 'fen',
  CastTemplateDedupeSlug: 'mara-2',
  LoreStatusKind: 'status',
  LoreStatusText: 'Guards the drydock ledger.',
  LoreRelKind: 'relationship',
  LoreRelAbout: 'Rowan',
  LoreRelText: 'Owes Rowan a quiet favor.',
  AiPlayerName: 'Kaelen',
  AiPlayerSlug: 'kaelen',
  AiCastName: 'Vesper',
  AiCastSlug: 'vesper',
  AiRegenHair: 'silver-streaked auburn',
  AiRegenFace: 'sharp cheekbones and watchful eyes',
  PlayerLibrarySaveLabel: 'Saved Hero Persona',
  CastLibrarySaveLabel: 'Saved Mara Card',
  CursorNext: 'cursor-page-2',
  RolePlayer: 'player',
  RoleCast: 'cast',
  AbortErrorName: 'AbortError',
  AbortMessage: 'Aborted',
  AbortEvent: 'abort',
  HiddenClass: 'is-hidden',
  ClickEvent: 'click',
  InputEvent: 'input',
  ChangeEvent: 'change',
  ToggleEvent: 'toggle',
  SubmitEvent: 'submit',
  AriaPressed: 'aria-pressed',
  AriaInvalid: 'aria-invalid',
  TrueStr: 'true',
  FalseStr: 'false',
  HealthStatusOk: 'ok',
  SyncModeR2: 'r2',
  SyncStatusSynced: 'synced',
  StorageFailureMessage: 'Storage denied',
  FieldHair: 'hair',
  FieldLorebookEntries: 'lorebookEntries',
  FieldAutoAdvanceClock: 'autoAdvanceClock',
  FieldHasAvatar: 'hasAvatar',
  FieldAvatarUpdatedAt: 'avatarUpdatedAt',
  FieldSecretPremise: 'secretPremise',
  FieldProseSample: 'proseSample',
  BogusReplyLength: 'bogus_length',
  BogusContentCeiling: 'bogus_ceiling',
  AvatarUrlPrefix: '/api/library/characters/',
  AvatarUrlSuffix: '/avatar?v=',
  DotClassPrefix: '.',
  CommaSep: ',',
  FactKeyWeather: 'weather',
  InvalidCadenceText: 'bad-cadence',
  FreshUserTitle: 'Typed Before Draft List Landed',
  CastCustomName: 'Elena Vance',
  CastCustomSlug: 'elena-vance',
  CastManualSlug: 'captain-elena',
  CastLoreDraftText: 'Pending lore draft for second member',
  SaveErrorMessage: 'Temporary save failure',
  HtmlSnippets: Object.freeze({
    BuilderBtnMarkup: 'id="campaign-builder-btn" type="button" class="btn btn-secondary btn-compact" aria-pressed="false"',
    BuilderViewId: 'id="builder-view"',
    BuilderViewClass: 'class="builder-view is-hidden"',
    WorkspaceGridClass: 'class="workspace-grid"',
    LibraryViewId: 'id="library-view"',
  }),
  Dom: Object.freeze({
    HtmlHead: 'head',
    HtmlBody: 'body',
    HtmlHtml: 'html',
    HtmlDiv: 'div',
    HtmlSection: 'section',
    HtmlAside: 'aside',
    HtmlMeta: 'meta',
    HtmlLink: 'link',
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
    BuilderViewId: 'builder-view',
    BuilderViewClass: 'builder-view is-hidden',
    LibraryViewId: 'library-view',
    LibraryViewClass: 'library-view is-hidden',
    ModalRootId: 'modal-root',
    TopBarNodes: Object.freeze([
      Object.freeze(['img', 'campaign-icon-badge']),
      Object.freeze(['select', 'campaign-select']),
      Object.freeze(['button', 'load-more-campaigns-btn']),
      Object.freeze(['button', 'new-campaign-btn']),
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
    DeleteDraftConfirmLabel: 'Delete Draft',
  }),
  Selector: Object.freeze({
    BuilderBtn: '#campaign-builder-btn',
    LibraryBtn: '#library-view-btn',
    BuilderView: '#builder-view',
    LibraryView: '#library-view',
    WorkspaceGrid: '.workspace-grid',
    CampaignSelect: '#campaign-select',
    LoadMoreCampaignsBtn: '#load-more-campaigns-btn',
    NewCampaignBtn: '#new-campaign-btn',
    EditCampaignBtn: '#edit-campaign-btn',
    InspectorToggleBtn: '#inspector-toggle-btn',
    DrawerBackdrop: '#drawer-backdrop',
    ApprovalReviewBtn: '#approval-banner-review',
    DrawerSubtabBrain: '#drawer-subtab-brain',
    ComposerInput: '.composer-textarea',
    ChatView: '#chat-view',
    ModalRoot: '#modal-root',
    CampaignModalOpenBuilderBtn: '#campaign-open-builder-btn',
    DraftTitle: '#builder-draft-title',
    AutoSaveStatus: '#builder-autosave-status',
    AutoSaveRetryBtn: '#builder-autosave-retry-btn',
    DraftsToggleBtn: '#builder-drafts-toggle-btn',
    DraftsPanel: '#builder-drafts-panel',
    DraftsSearch: '#builder-drafts-search',
    NewDraftBtn: '#builder-new-draft-btn',
    AlertHost: '#builder-alert-host',
    SectionPlayerBtn: '#builder-section-btn-player',
    SectionCastBtn: '#builder-section-btn-cast',
    SectionOpeningBtn: '#builder-section-btn-opening',
    CreateCampaignBtn: '#builder-create-campaign-btn',
    CampaignTypeSelect: '#builder-campaign-type',
    ScenarioTitle: '#builder-scenario-title',
    ScenarioSecretPremise: '#builder-scenario-secret-premise',
    ScenarioProseSample: '#builder-scenario-prose-sample',
    ProseCounter: '#builder-prose-sample-counter',
    ContentCeiling: '#builder-scenario-content-ceiling',
    RefusalPolicy: '#builder-scenario-refusal-policy',
    PlotIdea: '#builder-plot-idea',
    HooksCount: '#builder-hooks-count',
    ModelOverride: '#builder-model-override',
    ModelOptions: '#builder-model-options',
    GenerateScenarioBtn: '#builder-generate-scenario-btn',
    HookInputZero: '#builder-hook-input-0',
    ModelsCadenceSection: '#builder-models-cadence-section',
    CadenceScribeInterval: '#builder-cadence-scribeInterval',
    CadenceTimeRollOdds: '#builder-cadence-timeRollOdds',
    ModelSlotDirector: '#builder-model-slot-director',
    PlayerLibraryToggle: '#builder-player-library-toggle',
    PlayerLibraryCrossRole: '#builder-library-cross-role-player',
    PlayerLibraryLoadMore: '#builder-library-load-more-player',
    PlayerAiToggle: '#builder-player-ai-toggle',
    GeneratePlayerBtn: '#builder-generate-player-btn',
    PlayerName: '#builder-player-name',
    PlayerRegenHair: '#builder-player-regen-hair',
    PlayerSaveLibToggle: '#builder-player-save-library-toggle',
    PlayerSaveLibLabel: '#builder-save-lib-label-player',
    PlayerSaveLibSubmit: '#builder-save-lib-submit-player',
    CastLibraryToggle: '#builder-cast-library-toggle',
    CastLibraryCrossRole: '#builder-library-cross-role-cast',
    CastAiToggle: '#builder-cast-ai-toggle',
    GenerateCastBtn: '#builder-generate-cast-btn',
    CastAddBlankBtn: '#builder-cast-add-blank-btn',
    CastCardZero: '#builder-cast-card-0',
    CastCardOne: '#builder-cast-card-1',
    CastNameZero: '#builder-cast-name-0',
    CastSlugZero: '#builder-cast-slug-0',
    CastSlugOne: '#builder-cast-slug-1',
    CastRemoveZero: '#builder-cast-remove-0',
    CastRegenFaceZero: '#builder-cast-regen-0-face',
    CastSaveLibToggleZero: '#builder-cast-save-library-toggle-0',
    CastSaveLibToggleOne: '#builder-cast-save-library-toggle-1',
    CastSaveLibLabelZero: '#builder-save-lib-label-cast-0',
    CastSaveLibSubmitZero: '#builder-save-lib-submit-cast-0',
    CastLoreKindZero: '#builder-cast-lore-kind-0',
    CastLoreAboutZero: '#builder-cast-lore-about-0',
    CastLoreTextZero: '#builder-cast-lore-text-0',
    CastLoreTextOne: '#builder-cast-lore-text-1',
    CastLoreAddZero: '#builder-cast-lore-add-0',
    CastLoreListZero: '#builder-cast-lore-list-0',
    CastPresentZero: '#builder-cast-present-0',
    CastGroupZeroAppearance: '#builder-cast-group-0-appearance',
    CastGroupOnePersonality: '#builder-cast-group-1-personality',
    CastGroupZeroPersonality: '#builder-cast-group-0-personality',
    DraftResumePrefix: '#builder-draft-resume-',
    ItemTitleClass: '.item-title',
    ImgTag: 'img',
    OptionTag: 'option',
    ButtonTag: 'button',
    DraftDuplicatePrefix: '#builder-draft-duplicate-',
    DraftDeletePrefix: '#builder-draft-delete-',
    PickPlayerPrefix: '#builder-library-pick-player-',
    PickCastPrefix: '#builder-library-pick-cast-',
    CastCardTwo: '#builder-cast-card-2',
    ItemCopyClass: '.item-copy',
  }),
  Http: Object.freeze({
    Get: 'GET',
    Patch: 'PATCH',
    ContentTypeHeader: 'Content-Type',
    JsonContentType: 'application/json',
    HealthRoute: 'GET /api/health',
    SettingsRoute: 'GET /api/settings',
    ModelsRoute: 'GET /api/models',
    CampaignsRoute: 'GET /api/campaigns',
    ProtocolDefaultsRoute: 'GET /api/protocol/defaults',
    WorldTemplatesRoute: 'GET /api/library/world-templates',
    CharacterTemplatesRoute: 'GET /api/library/characters',
    DraftsRoute: 'GET /api/builder/drafts',
    DraftsPathPrefix: '/api/builder/drafts/',
    CampaignsPrefix: '/api/campaigns/',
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
  }),
  Messages: Object.freeze({
    WaitTimeout: 'Timed out waiting for condition.',
    ButtonNotFoundPrefix: 'Button not found: ',
    ImportedNotice: 'Imported your previous browser draft',
    SavingStatus: 'Saving...',
    SavedStatus: 'Saved',
    SaveFailedStatus: 'Save failed',
  }),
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
 * @param {object} root
 * @param {string} label
 * @returns {object}
 * @throws {Error}
 */
function findButtonByText(root, label) {
  const match = root.querySelectorAll(Fixtures.Selector.ButtonTag).find((btn) => btn.textContent === label);
  if (match === undefined) {
    throw new Error(`${Fixtures.Messages.ButtonNotFoundPrefix}${label}`);
  }
  return match;
}

/**
 * @returns {{documentRef: object, windowRef: object, createShellRoot: () => object, storageMap: Map<string, string>}}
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
     * @param {{type: string, target?: object, key?: string}} event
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
     * @param {FakeElement | null} targetNode
     * @returns {boolean}
     */
    contains(targetNode) {
      let current = targetNode;
      while (current !== null && current !== undefined) {
        if (current === this) {
          return true;
        }
        current = current.parentNode;
      }
      return false;
    }

    /**
     * @param {string} selector
     * @returns {boolean}
     */
    matches(selector) {
      const trimmed = selector.trim();
      if (trimmed === Fixtures.Dom.Wildcard) {
        return true;
      }
      if (trimmed.startsWith(Fixtures.Dom.IdPrefix)) {
        return this.id === trimmed.slice(Fixtures.One);
      }
      const attrMatch = /^([a-zA-Z0-9_-]*)\[([a-zA-Z0-9_-]+)="([^"]*)"\]$/.exec(trimmed);
      if (attrMatch !== null) {
        const tagPart = attrMatch[Fixtures.One];
        const attrName = attrMatch[Fixtures.Two];
        const attrVal = attrMatch[Fixtures.Three];
        if (tagPart.length > Fixtures.Zero && this.tagName !== tagPart.toUpperCase()) {
          return false;
        }
        return this.getAttribute(attrName) === attrVal;
      }
      if (trimmed.startsWith(Fixtures.DotClassPrefix)) {
        const classes = trimmed.slice(Fixtures.One).split(Fixtures.DotClassPrefix);
        return classes.every((cls) => this.classList.contains(cls));
      }
      return this.tagName === trimmed.toUpperCase();
    }

    /**
     * @param {string} selector
     * @returns {Array<FakeElement>}
     */
    querySelectorAll(selector) {
      const parts = selector.split(Fixtures.CommaSep).map((part) => part.trim()).filter((part) => part.length > Fixtures.Zero);
      const found = [];
      /**
       * @param {FakeElement} node
       * @returns {void}
       */
      const walk = (node) => {
        for (const child of node.children) {
          if (parts.some((part) => child.matches(part))) {
            found.push(child);
          }
          walk(child);
        }
      };
      walk(this);
      return found;
    }

    /**
     * @param {string} selector
     * @returns {FakeElement | null}
     */
    querySelector(selector) {
      const all = this.querySelectorAll(selector);
      return all.length > Fixtures.Zero ? all[Fixtures.Zero] : null;
    }
  }

  const htmlElement = new FakeElement(Fixtures.Dom.HtmlHtml);
  const headElement = new FakeElement(Fixtures.Dom.HtmlHead);
  const bodyElement = new FakeElement(Fixtures.Dom.HtmlBody);
  htmlElement.append(headElement, bodyElement);

  const csrfMeta = new FakeElement(Fixtures.Dom.HtmlMeta);
  csrfMeta.setAttribute(Fixtures.Dom.AttrName, Fixtures.Dom.CsrfMetaName);
  csrfMeta.setAttribute(Fixtures.Dom.AttrContent, Fixtures.CsrfToken);
  const faviconLink = new FakeElement(Fixtures.Dom.HtmlLink);
  faviconLink.id = Fixtures.Dom.FaviconId;
  faviconLink.setAttribute(Fixtures.Dom.AttrRel, Fixtures.Dom.IconRel);
  faviconLink.setAttribute(Fixtures.Dom.AttrHref, Fixtures.Dom.FaviconHref);
  headElement.append(csrfMeta, faviconLink);

  const docListeners = new Map();
  const documentRef = {
    documentElement: htmlElement,
    head: headElement,
    body: bodyElement,
    title: Fixtures.DefaultTitle,
    hidden: false,
    activeElement: null,
    createElement: (tag) => new FakeElement(tag),
    createTextNode: (text) => String(text ?? Fixtures.Empty),
    querySelector: (selector) => htmlElement.querySelector(selector),
    querySelectorAll: (selector) => htmlElement.querySelectorAll(selector),
    getElementById: (id) => htmlElement.querySelector(`${Fixtures.Dom.IdPrefix}${id}`),
    addEventListener: (name, fn) => {
      if (!docListeners.has(name)) {
        docListeners.set(name, []);
      }
      docListeners.get(name).push(fn);
    },
    removeEventListener: (name, fn) => {
      const list = docListeners.get(name);
      if (list !== undefined) {
        docListeners.set(name, list.filter((item) => item !== fn));
      }
    },
  };

  const storageMap = new Map();
  const sessionMap = new Map();
  const winListeners = new Map();
  const windowRef = {
    innerWidth: Fixtures.MobileInnerWidth,
    location: { href: Fixtures.BaseHref, pathname: Fixtures.RootPath, search: Fixtures.Empty, hash: Fixtures.Empty },
    history: { state: null, replaceState: () => {} },
    localStorage: {
      getItem: (key) => (storageMap.has(key) ? storageMap.get(key) : null),
      setItem: (key, val) => {
        storageMap.set(key, String(val));
      },
      removeItem: (key) => {
        storageMap.delete(key);
      },
    },
    sessionStorage: {
      getItem: (key) => (sessionMap.has(key) ? sessionMap.get(key) : null),
      setItem: (key, val) => {
        sessionMap.set(key, String(val));
      },
      removeItem: (key) => {
        sessionMap.delete(key);
      },
    },
    addEventListener: (name, fn) => {
      if (!winListeners.has(name)) {
        winListeners.set(name, []);
      }
      winListeners.get(name).push(fn);
    },
    removeEventListener: (name, fn) => {
      const list = winListeners.get(name);
      if (list !== undefined) {
        winListeners.set(name, list.filter((item) => item !== fn));
      }
    },
  };

  /**
   * @returns {FakeElement}
   */
  const createShellRoot = () => {
    const appRoot = new FakeElement(Fixtures.Dom.HtmlDiv);
    appRoot.id = Fixtures.Dom.AppId;
    for (const [tagName, nodeId] of Fixtures.Dom.TopBarNodes) {
      const el = new FakeElement(tagName);
      el.id = nodeId;
      appRoot.append(el);
    }
    const workspaceGrid = new FakeElement(Fixtures.Dom.HtmlDiv);
    workspaceGrid.className = Fixtures.Dom.WorkspaceGridClass;
    const sceneRibbon = new FakeElement(Fixtures.Dom.HtmlSection);
    sceneRibbon.id = Fixtures.Dom.SceneRibbonId;
    const chatView = new FakeElement(Fixtures.Dom.HtmlSection);
    chatView.id = Fixtures.Dom.ChatViewId;
    const composerBar = new FakeElement(Fixtures.Dom.HtmlSection);
    composerBar.id = Fixtures.Dom.ComposerBarId;
    const drawerBackdrop = new FakeElement(Fixtures.Dom.HtmlDiv);
    drawerBackdrop.id = Fixtures.Dom.DrawerBackdropId;
    drawerBackdrop.className = Fixtures.Dom.DrawerBackdropClass;
    const inspectorDrawer = new FakeElement(Fixtures.Dom.HtmlAside);
    inspectorDrawer.id = Fixtures.Dom.InspectorDrawerId;
    workspaceGrid.append(sceneRibbon, chatView, composerBar, drawerBackdrop, inspectorDrawer);

    const builderView = new FakeElement(Fixtures.Dom.HtmlSection);
    builderView.id = Fixtures.Dom.BuilderViewId;
    builderView.className = Fixtures.Dom.BuilderViewClass;

    const libraryView = new FakeElement(Fixtures.Dom.HtmlSection);
    libraryView.id = Fixtures.Dom.LibraryViewId;
    libraryView.className = Fixtures.Dom.LibraryViewClass;

    const modalRoot = new FakeElement(Fixtures.Dom.HtmlDiv);
    modalRoot.id = Fixtures.Dom.ModalRootId;

    appRoot.append(workspaceGrid, builderView, libraryView, modalRoot);
    bodyElement.replaceChildren(appRoot);
    return appRoot;
  };

  return { documentRef, windowRef, createShellRoot, storageMap };
}

describe('Task 3 — Modular Builder State, Full-Page BuilderView, Sections 1-3 & 3-Way Workspace Shell', () => {
  it('index.html sets aria-pressed="false" on #campaign-builder-btn and places hidden #builder-view beside .workspace-grid and #library-view', () => {
    const html = fs.readFileSync(Fixtures.IndexHtmlPath, Fixtures.Utf8);
    const workspaceGridIdx = html.indexOf(Fixtures.HtmlSnippets.WorkspaceGridClass);
    const builderViewIdx = html.indexOf(Fixtures.HtmlSnippets.BuilderViewId);
    const libraryViewIdx = html.indexOf(Fixtures.HtmlSnippets.LibraryViewId);

    assert.ok(html.includes(Fixtures.HtmlSnippets.BuilderBtnMarkup));
    assert.ok(workspaceGridIdx > Fixtures.Zero);
    assert.ok(builderViewIdx > workspaceGridIdx);
    assert.ok(libraryViewIdx > builderViewIdx);
    assert.ok(html.includes(Fixtures.HtmlSnippets.BuilderViewClass));
  });

  it('BuilderDraftState maps legacy drafts, validates all 5 sections including table auto-expand, and produces real SqliteStore-valid wizard payloads', () => {
    const legacyMapped = BuilderDraftState.fromLegacyDraft({
      step: Fixtures.Four,
      campaignType: Fixtures.CampaignTypeEnsemble,
      modelOverride: Fixtures.ModelOverride,
      scenario: {
        title: Fixtures.DraftTitleLegacy,
        premise: Fixtures.CampaignPremise,
        replyLength: Fixtures.BogusReplyLength,
        contentCeiling: Fixtures.BogusContentCeiling,
        hooks: [Fixtures.HookOne],
      },
      playerIncluded: true,
      player: {
        name: Fixtures.PlayerTemplateName,
        slug: Fixtures.PlayerTemplateSlug,
        aliases: [Fixtures.PlayerTemplateInitials],
        lorebookEntries: [{ kind: Fixtures.LoreStatusKind, about: null, text: Fixtures.LoreStatusText }],
      },
      encounterRegionPrompt: Fixtures.LegacyRegionPrompt,
      encounterConfig: {
        groupSizeMin: Fixtures.One,
        groupSizeMax: Fixtures.Three,
        encounterTable: {
          empty: { indoors: { day: Fixtures.Twelve } },
        },
      },
      glossary: [
        {
          term: Fixtures.LegacyGlossaryTerm,
          definition: Fixtures.LegacyGlossaryDef,
          alwaysActive: true,
        },
      ],
    });

    assert.equal(legacyMapped.activeSection, BuilderDraftState.Section.World);
    assert.equal(legacyMapped.draft.generatorModelOverride, Fixtures.ModelOverride);
    assert.equal(legacyMapped.draft.scenario.replyLength, BuilderDraftState.ReplyLength.Detailed);
    assert.equal(legacyMapped.draft.scenario.contentCeiling, BuilderDraftState.ContentCeiling.Sensual);
    assert.equal(legacyMapped.draft.scenario.secretPremise, Fixtures.Empty);
    assert.equal(legacyMapped.draft.scenario.proseSample, Fixtures.Empty);
    assert.equal(legacyMapped.draft.world.encounterRegionPrompt, Fixtures.LegacyRegionPrompt);
    assert.equal(legacyMapped.draft.world.glossary.length, Fixtures.One);
    assert.equal(legacyMapped.draft.world.encounterConfig.encounterTable.empty.indoors.day, String(Fixtures.Twelve));
    assert.equal(
      legacyMapped.draft.world.encounterConfig.encounterTable.packed.outdoors.night,
      String(BuilderDraftState.DefaultEncounterTable.packed.outdoors.night),
    );
    assert.equal(Object.hasOwn(legacyMapped.draft.player, Fixtures.FieldLorebookEntries), false);

    const badDraft = BuilderDraftState.createEmptyDraft();
    badDraft.scenario.proseSample = Fixtures.ProseSampleHtml;
    badDraft.playerIncluded = true;
    badDraft.player.name = Fixtures.PlayerTemplateName;
    badDraft.player.slug = Fixtures.PlayerTemplateSlug;
    badDraft.cast.push({
      ...BuilderDraftState.createEmptyCharacter({ isPlayer: false }),
      name: Fixtures.PlayerTemplateName,
      slug: Fixtures.PlayerTemplateSlug,
    });
    badDraft.world.encounterConfig.encounterTable.busy.outdoors.night = Fixtures.InvalidCellValue;
    badDraft.opening.day = Fixtures.InvalidDayValue;

    const validation = BuilderDraftState.validateFullDraft(badDraft);
    assert.equal(validation.valid, false);
    assert.ok(validation.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.ScenarioTitle));
    assert.ok(validation.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.ScenarioProseSample));
    assert.ok(validation.errors.some((err) => err.section === BuilderDraftState.Section.Cast));
    assert.ok(validation.errors.some((err) => err.expandTableSection === true));
    assert.ok(validation.errors.some((err) => err.fieldId === BuilderDraftState.FieldIds.OpeningDay));

    const overLenDraft = BuilderDraftState.createEmptyDraft();
    overLenDraft.scenario.title = Fixtures.DraftTitleOne;
    overLenDraft.scenario.proseSample = Fixtures.ProseSampleChar.repeat(Fixtures.TwoThousandOne);
    assert.equal(BuilderDraftState.validateFullDraft(overLenDraft).valid, false);

    const statuses = BuilderDraftState.computeSectionStatuses(badDraft);
    assert.equal(statuses.scenario, BuilderDraftState.Status.Attention);
    assert.equal(statuses.cast, BuilderDraftState.Status.Attention);
    assert.equal(statuses.world, BuilderDraftState.Status.Attention);
    assert.equal(statuses.opening, BuilderDraftState.Status.Attention);

    const store = new SqliteStore(Fixtures.MemoryDbPath);
    try {
      const firstRuleId = new RuleDefaults().list()[Fixtures.Zero].ruleId;
      const savedDraft = store.createBuilderDraft({ title: Fixtures.DraftTitleOne });
      const readyDraft = BuilderDraftState.createEmptyDraft();
      readyDraft.scenario.title = Fixtures.DraftTitleOne;
      readyDraft.scenario.premise = Fixtures.CampaignPremise;
      readyDraft.scenario.secretPremise = Fixtures.SecretPremise;
      readyDraft.scenario.proseSample = Fixtures.ProseSampleText;
      readyDraft.scenario.hooks = [Fixtures.HookOne];
      readyDraft.cadence.timeRollOdds = String(Fixtures.Six);
      readyDraft.cadence.scribeInterval = String(Fixtures.Five);
      readyDraft.cadence.encounterPublicOdds = String(Fixtures.Eight);
      readyDraft.cadence.encounterPrivateOdds = String(Fixtures.Thirty);
      readyDraft.playerIncluded = true;
      readyDraft.player.name = Fixtures.PlayerTemplateName;
      readyDraft.player.slug = Fixtures.PlayerTemplateSlug;
      readyDraft.player.hasAvatar = true;
      readyDraft.player.avatarUpdatedAt = Fixtures.PlayerTemplateUpdatedAt;
      readyDraft.player.avatarToken = Fixtures.PlayerTemplateToken;
      readyDraft.cast.push({
        ...BuilderDraftState.createEmptyCharacter({ isPlayer: false }),
        name: Fixtures.CastTemplateNameWithAvatar,
        slug: Fixtures.CastTemplateSlugWithAvatar,
        hasAvatar: true,
        avatarUpdatedAt: Fixtures.CastTemplateUpdatedAt,
        avatarToken: Fixtures.CastTemplateToken,
        lorebookEntries: [{ kind: Fixtures.LoreStatusKind, about: null, text: Fixtures.LoreStatusText }],
      });
      readyDraft.ruleToggles = [{ ruleId: firstRuleId, enabled: false }];

      assert.equal(BuilderDraftState.validateFullDraft(readyDraft).valid, true);
      const wizardPayload = BuilderDraftState.toWizardPayload(readyDraft, { draftId: savedDraft.id });
      assert.equal(Object.hasOwn(wizardPayload, Fixtures.FieldAutoAdvanceClock), false);
      assert.equal(wizardPayload.timeRollOdds, Fixtures.Six);
      assert.equal(Object.hasOwn(wizardPayload.player, Fixtures.FieldHasAvatar), false);
      assert.equal(Object.hasOwn(wizardPayload.player, Fixtures.FieldAvatarUpdatedAt), false);
      assert.equal(Object.hasOwn(wizardPayload.player, Fixtures.FieldLorebookEntries), false);
      assert.equal(Object.hasOwn(wizardPayload.cast[Fixtures.Zero], Fixtures.FieldHasAvatar), false);
      assert.equal(Object.hasOwn(wizardPayload.cast[Fixtures.Zero], Fixtures.FieldAvatarUpdatedAt), false);

      const created = store.createCampaignFromWizard(wizardPayload);
      assert.equal(created.campaign.title, Fixtures.DraftTitleOne);
      assert.equal(created.campaign.timeRollOdds, Fixtures.Six);
      assert.equal(created.characters.length, Fixtures.Two);
      assert.equal(store.getBuilderDraft(savedDraft.id), null);
    } finally {
      store.close();
    }
  });

  it('WorldsApp switches 3 ways (Play <-> Builder <-> Library), guards document.title across health polls, disables Play controls including #load-more-campaigns-btn, preserves Play draft, and flushes Builder on #approval-banner-review', async () => {
    const { documentRef, windowRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    let healthCalls = Fixtures.Zero;
    const patchDraftCalls = [];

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
          publicOdds: Fixtures.Eight,
          privateOdds: Fixtures.Thirty,
          scribeInterval: Fixtures.Ten,
          pedantEnabled: false,
          dailyWarnUsd: null,
          apiKey: { configured: true, source: Fixtures.ApiKeySourceEnv },
        });
      }
      if (route === Fixtures.Http.ModelsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          defaults: {},
          openrouter: [
            { id: Fixtures.ModelDirector, isImageOnly: false },
            { id: Fixtures.ModelImageOnly, isImageOnly: true },
          ],
          fetchedAt: Fixtures.PlayerTemplateUpdatedAt,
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
                sceneType: Fixtures.CampaignScenePublic,
                presentIds: [],
                remoteIds: [],
              },
              encounterConfig: { species: [], genders: [], ageBrackets: [], stances: [], regionNotes: Fixtures.Empty },
            },
          ],
          total: Fixtures.Two,
          nextCursor: Fixtures.CursorNext,
        });
      }
      if (route === `${Fixtures.Http.Get} ${Fixtures.Http.CampaignsPrefix}${Fixtures.CampaignId}${Fixtures.Http.TurnsSuffix}`) {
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
      if (route === Fixtures.Http.DraftsRoute) {
        return jsonResponse(Fixtures.OkStatus, {
          items: [
            {
              id: Fixtures.DraftIdOne,
              title: Fixtures.DraftTitleOne,
              campaignType: Fixtures.CampaignTypeEnsemble,
              activeSection: BuilderDraftState.Section.Scenario,
              castCount: Fixtures.Zero,
              glossaryCount: Fixtures.Zero,
              hookCount: Fixtures.Zero,
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        });
      }
      if (route === `${Fixtures.Http.Get} ${Fixtures.Http.DraftsPathPrefix}${Fixtures.DraftIdOne}`) {
        const draftObj = BuilderDraftState.createEmptyDraft();
        draftObj.scenario.title = Fixtures.DraftTitleOne;
        return jsonResponse(Fixtures.OkStatus, {
          draft: {
            id: Fixtures.DraftIdOne,
            title: Fixtures.DraftTitleOne,
            campaignType: Fixtures.CampaignTypeEnsemble,
            activeSection: BuilderDraftState.Section.Scenario,
            draft: draftObj,
          },
        });
      }
      if (route === `${Fixtures.Http.Patch} ${Fixtures.Http.DraftsPathPrefix}${Fixtures.DraftIdOne}`) {
        const parsedBody = JSON.parse(init.body);
        patchDraftCalls.push(parsedBody);
        return jsonResponse(Fixtures.OkStatus, {
          draft: {
            id: Fixtures.DraftIdOne,
            ...parsedBody,
          },
        });
      }
      if (route === Fixtures.Http.WorldTemplatesRoute || route === Fixtures.Http.CharacterTemplatesRoute) {
        return jsonResponse(Fixtures.OkStatus, { items: [], total: Fixtures.Zero, nextCursor: null });
      }
      if (route === Fixtures.Http.ProtocolDefaultsRoute) {
        return jsonResponse(Fixtures.OkStatus, { groups: [], sceneStyles: SceneStyle.Defaults, timeRollOdds: Fixtures.Six });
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
      await waitUntil(() => documentRef.title === Fixtures.CampaignTitle);

      const composerInput = root.querySelector(Fixtures.Selector.ComposerInput);
      composerInput.value = Fixtures.DraftMessage;
      composerInput.dispatchEvent({ type: Fixtures.InputEvent, target: composerInput });

      const inspectorBtn = root.querySelector(Fixtures.Selector.InspectorToggleBtn);
      inspectorBtn.click();
      const backdrop = root.querySelector(Fixtures.Selector.DrawerBackdrop);
      assert.equal(backdrop.classList.contains(Fixtures.HiddenClass), false);

      const builderBtn = root.querySelector(Fixtures.Selector.BuilderBtn);
      const libraryBtn = root.querySelector(Fixtures.Selector.LibraryBtn);
      builderBtn.click();

      const workspaceGrid = root.querySelector(Fixtures.Selector.WorkspaceGrid);
      const builderViewEl = root.querySelector(Fixtures.Selector.BuilderView);
      const libraryViewEl = root.querySelector(Fixtures.Selector.LibraryView);
      assert.equal(workspaceGrid.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(builderViewEl.classList.contains(Fixtures.HiddenClass), false);
      assert.equal(libraryViewEl.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(backdrop.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(builderBtn.getAttribute(Fixtures.AriaPressed), Fixtures.TrueStr);
      assert.equal(libraryBtn.getAttribute(Fixtures.AriaPressed), Fixtures.FalseStr);
      assert.equal(builderBtn.disabled, false);
      assert.equal(libraryBtn.disabled, false);
      assert.equal(root.querySelector(Fixtures.Selector.LoadMoreCampaignsBtn).disabled, true);
      assert.equal(root.querySelector(Fixtures.Selector.CampaignSelect).disabled, true);
      assert.equal(root.querySelector(Fixtures.Selector.NewCampaignBtn).disabled, true);
      assert.equal(root.querySelector(Fixtures.Selector.EditCampaignBtn).disabled, true);
      assert.equal(inspectorBtn.disabled, true);
      assert.equal(documentRef.title, Fixtures.BuilderTitle);

      const callsBeforePoll = healthCalls;
      await waitUntil(() => healthCalls >= callsBeforePoll + Fixtures.Two);
      assert.equal(documentRef.title, Fixtures.BuilderTitle);

      libraryBtn.click();
      await waitUntil(() => !libraryViewEl.classList.contains(Fixtures.HiddenClass));
      assert.equal(builderViewEl.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(builderBtn.disabled, false);
      assert.equal(documentRef.title, Fixtures.LibraryTitle);

      builderBtn.click();
      await waitUntil(() => !builderViewEl.classList.contains(Fixtures.HiddenClass));
      await waitUntil(() => builderViewEl.querySelector(Fixtures.Selector.ScenarioTitle)?.value === Fixtures.DraftTitleOne);

      const titleInput = builderViewEl.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = Fixtures.DraftTitleEdited;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });

      root.querySelector(Fixtures.Selector.ApprovalReviewBtn).click();
      await waitUntil(() => !workspaceGrid.classList.contains(Fixtures.HiddenClass));
      assert.equal(patchDraftCalls.length, Fixtures.One);
      assert.equal(patchDraftCalls[Fixtures.Zero].title, Fixtures.DraftTitleEdited);
      assert.equal(builderViewEl.classList.contains(Fixtures.HiddenClass), true);
      assert.equal(backdrop.classList.contains(Fixtures.HiddenClass), false);
      assert.ok(root.querySelector(Fixtures.Selector.DrawerSubtabBrain) !== null);
      assert.equal(root.querySelector(Fixtures.Selector.LoadMoreCampaignsBtn).disabled, false);
      assert.equal(root.querySelector(Fixtures.Selector.ComposerInput).value, Fixtures.DraftMessage);
      assert.ok(root.querySelector(Fixtures.Selector.ChatView).textContent.includes(Fixtures.TurnText));

      root.querySelector(Fixtures.Selector.NewCampaignBtn).click();
      const openBuilderFromModal = root.querySelector(Fixtures.Selector.CampaignModalOpenBuilderBtn);
      assert.ok(openBuilderFromModal !== null);
      openBuilderFromModal.click();
      await waitUntil(() => !builderViewEl.classList.contains(Fixtures.HiddenClass));
      assert.equal(root.querySelector(Fixtures.Selector.ModalRoot).children.length, Fixtures.Zero);
    } finally {
      app.destroy();
    }
  });

  it('imports legacy localStorage draft once, clears key ONLY after server create succeeds, and tolerates null or throwing localStorage', async () => {
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const legacyJson = JSON.stringify({
      step: Fixtures.Three,
      campaignType: Fixtures.CampaignTypeSolo,
      modelOverride: Fixtures.ModelOverride,
      scenario: { title: Fixtures.DraftTitleLegacy, premise: Fixtures.CampaignPremise },
      encounterRegionPrompt: Fixtures.LegacyRegionPrompt,
      glossary: [{ term: Fixtures.LegacyGlossaryTerm, definition: Fixtures.LegacyGlossaryDef }],
    });

    const backing = new Map([[BuilderDraftState.LegacyStorageKey, legacyJson]]);
    const removeCalls = [];
    const mockStorage = {
      getItem: (key) => (backing.has(key) ? backing.get(key) : null),
      removeItem: (key) => {
        removeCalls.push(key);
        backing.delete(key);
      },
    };

    const failApi = {
      createBuilderDraft: async () => {
        throw new Error(Fixtures.SaveErrorMessage);
      },
      listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
    };

    const failView = new BuilderView({
      container,
      documentRef,
      storage: mockStorage,
      api: failApi,
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
    });
    await failView.open();
    assert.equal(removeCalls.length, Fixtures.Zero);
    assert.equal(backing.has(BuilderDraftState.LegacyStorageKey), true);
    await failView.flushAndClose();
    failView.destroy();

    const createdPayloads = [];
    const createGate = createDeferred();
    const okApi = {
      createBuilderDraft: async (payload) => {
        createdPayloads.push(payload);
        assert.equal(removeCalls.length, Fixtures.Zero);
        await createGate.promise;
        return {
          draft: {
            id: Fixtures.DraftIdLegacy,
            ...payload,
          },
        };
      },
      listBuilderDrafts: async () => ({
        items: [
          {
            id: Fixtures.DraftIdLegacy,
            title: Fixtures.DraftTitleLegacy,
            campaignType: Fixtures.CampaignTypeSolo,
            activeSection: BuilderDraftState.Section.Cast,
            castCount: Fixtures.Zero,
            glossaryCount: Fixtures.One,
            hookCount: Fixtures.Zero,
          },
        ],
        total: Fixtures.One,
        nextCursor: null,
      }),
    };

    const okView = new BuilderView({
      container,
      documentRef,
      storage: mockStorage,
      api: okApi,
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
    });
    const openPromise = okView.open();
    await waitUntil(() => createdPayloads.length === Fixtures.One);
    assert.equal(removeCalls.length, Fixtures.Zero);
    createGate.resolve();
    await openPromise;

    assert.equal(removeCalls.length, Fixtures.One);
    assert.equal(backing.has(BuilderDraftState.LegacyStorageKey), false);
    assert.equal(createdPayloads[Fixtures.Zero].activeSection, BuilderDraftState.Section.Cast);
    assert.equal(createdPayloads[Fixtures.Zero].draft.generatorModelOverride, Fixtures.ModelOverride);
    assert.equal(createdPayloads[Fixtures.Zero].draft.world.encounterRegionPrompt, Fixtures.LegacyRegionPrompt);
    assert.ok(container.querySelector(Fixtures.Selector.AlertHost).textContent.includes(Fixtures.Messages.ImportedNotice));
    await okView.flushAndClose();
    okView.destroy();

    const throwingStorage = {
      getItem: () => {
        throw new Error(Fixtures.StorageFailureMessage);
      },
      removeItem: () => {
        throw new Error(Fixtures.StorageFailureMessage);
      },
    };
    const throwingView = new BuilderView({
      container,
      documentRef,
      storage: throwingStorage,
      api: { listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }) },
      confirmModal,
    });
    await throwingView.open();
    await throwingView.flushAndClose();
    throwingView.destroy();

    const nullStorageView = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: { listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }) },
      confirmModal,
    });
    await nullStorageView.open();
    await nullStorageView.flushAndClose();
    nullStorageView.destroy();
  });

  it('supports multi-draft switcher (create, auto-save with focus stability, retry, duplicate, ConfirmModal delete) and prevents late settlements from overwriting closed BuilderView', async () => {
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    let failNextUpdate = true;
    const savedDrafts = new Map();
    const lateListGate = createDeferred();
    let listCallCount = Fixtures.Zero;

    const mockApi = {
      listBuilderDrafts: async ({ after = null } = {}) => {
        listCallCount += Fixtures.One;
        if (listCallCount === Fixtures.Two) {
          await lateListGate.promise;
        }
        if (after === Fixtures.CursorNext) {
          return {
            items: [
              {
                id: Fixtures.DraftIdTwo,
                title: Fixtures.DraftTitleTwo,
                campaignType: Fixtures.CampaignTypeSolo,
                activeSection: BuilderDraftState.Section.Scenario,
                castCount: Fixtures.Zero,
                glossaryCount: Fixtures.Zero,
                hookCount: Fixtures.Zero,
              },
            ],
            total: Fixtures.Two,
            nextCursor: null,
          };
        }
        return {
          items: [...savedDrafts.values()],
          total: savedDrafts.size,
          nextCursor: savedDrafts.size > Fixtures.Zero ? Fixtures.CursorNext : null,
        };
      },
      createBuilderDraft: async (payload) => {
        const record = { id: Fixtures.DraftIdOne, ...payload };
        savedDrafts.set(record.id, {
          id: record.id,
          title: record.title,
          campaignType: record.campaignType,
          activeSection: record.activeSection,
          castCount: Fixtures.Zero,
          glossaryCount: Fixtures.Zero,
          hookCount: Fixtures.Zero,
          draft: record.draft,
        });
        return { draft: record };
      },
      updateBuilderDraft: async (draftId, payload) => {
        if (failNextUpdate) {
          failNextUpdate = false;
          throw new Error(Fixtures.SaveErrorMessage);
        }
        const record = { id: draftId, ...payload };
        savedDrafts.set(draftId, {
          id: draftId,
          title: record.title,
          campaignType: record.campaignType,
          activeSection: record.activeSection,
          castCount: Fixtures.Zero,
          glossaryCount: Fixtures.Zero,
          hookCount: Fixtures.Zero,
          draft: record.draft,
        });
        return { draft: record };
      },
      getBuilderDraft: async (draftId) => {
        const stored = savedDrafts.get(draftId);
        if (stored !== undefined) {
          return { draft: stored };
        }
        const blank = BuilderDraftState.createEmptyDraft({ campaignType: Fixtures.CampaignTypeSolo });
        blank.scenario.title = Fixtures.DraftTitleTwo;
        return {
          draft: {
            id: draftId,
            title: Fixtures.DraftTitleTwo,
            campaignType: Fixtures.CampaignTypeSolo,
            activeSection: BuilderDraftState.Section.Scenario,
            draft: blank,
          },
        };
      },
      duplicateBuilderDraft: async () => {
        const dup = {
          id: Fixtures.DraftIdDup,
          title: Fixtures.DraftTitleEdited,
          campaignType: Fixtures.CampaignTypeEnsemble,
          activeSection: BuilderDraftState.Section.Scenario,
          castCount: Fixtures.Zero,
          glossaryCount: Fixtures.Zero,
          hookCount: Fixtures.Zero,
          draft: BuilderDraftState.createEmptyDraft(),
        };
        savedDrafts.set(dup.id, dup);
        return { draft: dup };
      },
      deleteBuilderDraft: async (draftId) => {
        savedDrafts.delete(draftId);
        return { deleted: true, id: draftId };
      },
    };

    const view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: mockApi,
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
      searchDebounceMs: Fixtures.FastDebounceMs,
    });

    try {
      await view.open();
      const titleInputBefore = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInputBefore.focus();
      titleInputBefore.value = Fixtures.DraftTitleOne;
      titleInputBefore.dispatchEvent({ type: Fixtures.InputEvent, target: titleInputBefore });

      assert.equal(container.querySelector(Fixtures.Selector.ScenarioTitle), titleInputBefore);
      assert.equal(documentRef.activeElement, titleInputBefore);
      assert.equal(container.querySelector(Fixtures.Selector.DraftTitle).textContent, Fixtures.DraftTitleOne);

      await waitUntil(() => container.querySelector(Fixtures.Selector.AutoSaveStatus)?.textContent === Fixtures.Messages.SavedStatus);
      assert.equal(savedDrafts.has(Fixtures.DraftIdOne), true);

      titleInputBefore.value = Fixtures.DraftTitleEdited;
      titleInputBefore.dispatchEvent({ type: Fixtures.InputEvent, target: titleInputBefore });
      await waitUntil(() => container.querySelector(Fixtures.Selector.AutoSaveStatus)?.textContent === Fixtures.Messages.SaveFailedStatus);
      const retryBtn = container.querySelector(Fixtures.Selector.AutoSaveRetryBtn);
      assert.ok(retryBtn !== null);
      retryBtn.click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.AutoSaveStatus)?.textContent === Fixtures.Messages.SavedStatus);

      container.querySelector(Fixtures.Selector.DraftsToggleBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.DraftsPanel) !== null);

      const dupBtn = container.querySelector(`${Fixtures.Selector.DraftDuplicatePrefix}${Fixtures.DraftIdOne}`);
      assert.ok(dupBtn !== null);
      dupBtn.click();
      await waitUntil(() => savedDrafts.has(Fixtures.DraftIdDup));

      const delBtn = container.querySelector(`${Fixtures.Selector.DraftDeletePrefix}${Fixtures.DraftIdDup}`);
      assert.ok(delBtn !== null);
      delBtn.click();
      findButtonByText(modalRoot, Fixtures.Dom.DeleteDraftConfirmLabel).click();
      await waitUntil(() => !savedDrafts.has(Fixtures.DraftIdDup));

      const searchInput = container.querySelector(Fixtures.Selector.DraftsSearch);
      searchInput.value = Fixtures.DraftTitleTwo;
      searchInput.dispatchEvent({ type: Fixtures.InputEvent, target: searchInput });
      await waitUntil(() => listCallCount === Fixtures.Two);

      container.querySelector(Fixtures.Selector.NewDraftBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.ScenarioTitle)?.value === Fixtures.Empty);
      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();
      assert.equal(container.querySelector(Fixtures.Selector.ScenarioTitle).getAttribute(Fixtures.AriaInvalid), Fixtures.TrueStr);

      await view.flushAndClose();
      container.replaceChildren();
      lateListGate.resolve();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs));
      assert.equal(container.children.length, Fixtures.Zero);
    } finally {
      view.destroy();
    }
  });

  it('Sections 1-3 enforce secretPremise/proseSample isolation, filter image-only models, load/add cross-role Library cards with conditional <img> & slug dedupe, save to Library, and abort AI on close', async () => {
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const listCharCalls = [];
    const createdTemplates = [];
    const genScenarioCalls = [];
    const genPlayerCalls = [];
    const genCharCalls = [];
    const regenFieldCalls = [];
    const abortGate = createDeferred();
    let castGenAborted = false;

    const fullTemplates = new Map([
      [
        Fixtures.PlayerTemplateId,
        {
          id: Fixtures.PlayerTemplateId,
          role: Fixtures.RolePlayer,
          label: Fixtures.PlayerTemplateLabel,
          name: Fixtures.PlayerTemplateName,
          slug: Fixtures.PlayerTemplateSlug,
          aliases: [Fixtures.PlayerTemplateInitials],
          tier: BuilderDraftState.Tier.Main,
          avatarToken: Fixtures.PlayerTemplateToken,
          avatarInitials: Fixtures.PlayerTemplateInitials,
          hasAvatar: true,
          avatarUpdatedAt: Fixtures.PlayerTemplateUpdatedAt,
          card: { age: Fixtures.PlayerTemplateAge, hair: Fixtures.PlayerTemplateHair },
          lorebookEntries: [{ kind: Fixtures.LoreStatusKind, about: null, text: Fixtures.LoreStatusText }],
        },
      ],
      [
        Fixtures.CastTemplateIdWithAvatar,
        {
          id: Fixtures.CastTemplateIdWithAvatar,
          role: Fixtures.RoleCast,
          label: Fixtures.CastTemplateLabelWithAvatar,
          name: Fixtures.CastTemplateNameWithAvatar,
          slug: Fixtures.CastTemplateSlugWithAvatar,
          aliases: [],
          tier: BuilderDraftState.Tier.Main,
          avatarToken: Fixtures.CastTemplateToken,
          avatarInitials: Fixtures.CastTemplateInitials,
          hasAvatar: true,
          avatarUpdatedAt: Fixtures.CastTemplateUpdatedAt,
          card: { face: Fixtures.AiRegenFace },
          lorebookEntries: [{ kind: Fixtures.LoreStatusKind, about: null, text: Fixtures.LoreStatusText }],
        },
      ],
      [
        Fixtures.CastTemplateIdNoAvatar,
        {
          id: Fixtures.CastTemplateIdNoAvatar,
          role: Fixtures.RoleCast,
          label: Fixtures.CastTemplateLabelNoAvatar,
          name: Fixtures.CastTemplateNameNoAvatar,
          slug: Fixtures.CastTemplateSlugNoAvatar,
          aliases: [],
          tier: BuilderDraftState.Tier.Recurring,
          avatarToken: Fixtures.PlayerTemplateToken,
          avatarInitials: Fixtures.Empty,
          hasAvatar: false,
          avatarUpdatedAt: null,
          card: {},
          lorebookEntries: [],
        },
      ],
    ]);

    const mockCatalog = {
      openrouter: [
        { id: Fixtures.ModelDirector, name: Fixtures.ModelDirector, isImageOnly: false },
        { id: Fixtures.ModelComposer, name: Fixtures.ModelComposer, isImageOnly: false },
        { id: Fixtures.ModelImageOnly, name: Fixtures.ModelImageOnly, isImageOnly: true },
      ],
    };

    const mockApi = {
      listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
      createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdOne, ...payload } }),
      updateBuilderDraft: async (id, payload) => ({ draft: { id, ...payload } }),
      characterTemplateAvatarUrl: (templateId, updatedAt) => `${Fixtures.AvatarUrlPrefix}${templateId}${Fixtures.AvatarUrlSuffix}${updatedAt}`,
      listCharacterTemplates: async ({ role = null, after = null } = {}) => {
        listCharCalls.push({ role, after });
        if (after === Fixtures.CursorNext) {
          return { items: [fullTemplates.get(Fixtures.CastTemplateIdNoAvatar)], total: Fixtures.Two, nextCursor: null };
        }
        if (role === Fixtures.RolePlayer) {
          return { items: [fullTemplates.get(Fixtures.PlayerTemplateId)], total: Fixtures.Two, nextCursor: Fixtures.CursorNext };
        }
        if (role === Fixtures.RoleCast) {
          return {
            items: [
              fullTemplates.get(Fixtures.CastTemplateIdWithAvatar),
              fullTemplates.get(Fixtures.CastTemplateIdNoAvatar),
            ],
            total: Fixtures.Two,
            nextCursor: null,
          };
        }
        return { items: [...fullTemplates.values()], total: fullTemplates.size, nextCursor: null };
      },
      getCharacterTemplate: async (id) => ({ characterTemplate: fullTemplates.get(id) }),
      createCharacterTemplate: async (payload) => {
        createdTemplates.push(payload);
        return { characterTemplate: { id: Fixtures.DraftIdDup, ...payload } };
      },
      generateScenario: async (payload) => {
        genScenarioCalls.push(payload);
        return {
          title: Fixtures.DraftTitleOne,
          premise: Fixtures.CampaignPremise,
          secretPremise: Fixtures.SecretPremise,
          styleNotes: Fixtures.StyleNotes,
          hooks: [Fixtures.HookOne, Fixtures.HookTwo],
        };
      },
      generatePlayer: async (payload) => {
        genPlayerCalls.push(payload);
        return {
          name: Fixtures.AiPlayerName,
          slug: Fixtures.AiPlayerSlug,
          aliases: [],
          card: { hair: Fixtures.PlayerTemplateHair },
        };
      },
      generateCharacter: async (payload, { signal } = {}) => {
        genCharCalls.push(payload);
        if (genCharCalls.length === Fixtures.Two) {
          signal?.addEventListener(Fixtures.AbortEvent, () => {
            castGenAborted = true;
            const abortErr = new Error(Fixtures.AbortMessage);
            abortErr.name = Fixtures.AbortErrorName;
            abortGate.reject(abortErr);
          });
          await abortGate.promise;
        }
        return {
          name: Fixtures.AiCastName,
          slug: Fixtures.AiCastSlug,
          aliases: [],
          tier: BuilderDraftState.Tier.Main,
          card: { face: Fixtures.AiRegenFace },
          lorebookEntries: [],
        };
      },
      regenerateCharacterField: async (payload) => {
        regenFieldCalls.push(payload);
        return {
          value: payload.fieldName === Fixtures.FieldHair ? Fixtures.AiRegenHair : Fixtures.AiRegenFace,
        };
      },
    };

    const view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: mockApi,
      confirmModal,
      getCatalog: () => mockCatalog,
      autoSaveDebounceMs: Fixtures.TimeoutMs,
      searchDebounceMs: Fixtures.FastDebounceMs,
    });

    try {
      await view.open();

      const datalistValues = container
        .querySelector(Fixtures.Selector.ModelOptions)
        .querySelectorAll(Fixtures.Selector.OptionTag)
        .map((opt) => opt.value);
      assert.equal(datalistValues.includes(Fixtures.ModelDirector), true);
      assert.equal(datalistValues.includes(Fixtures.ModelImageOnly), false);

      const directorSlotValues = container
        .querySelector(Fixtures.Selector.ModelSlotDirector)
        .querySelectorAll(Fixtures.Selector.OptionTag)
        .map((opt) => opt.value);
      assert.equal(directorSlotValues.includes(Fixtures.ModelDirector), true);
      assert.equal(directorSlotValues.includes(Fixtures.ModelImageOnly), false);

      const ceilingSelect = container.querySelector(Fixtures.Selector.ContentCeiling);
      const refusalSelect = container.querySelector(Fixtures.Selector.RefusalPolicy);
      assert.equal(ceilingSelect.value, BuilderDraftState.ContentCeiling.Sensual);
      assert.equal(refusalSelect.value, BuilderDraftState.RefusalPolicy.NonExplicitThenFallback);
      ceilingSelect.value = BuilderDraftState.ContentCeiling.Explicit;
      ceilingSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: ceilingSelect });
      refusalSelect.value = BuilderDraftState.RefusalPolicy.FallbackOnly;
      refusalSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: refusalSelect });

      const proseInput = container.querySelector(Fixtures.Selector.ScenarioProseSample);
      proseInput.value = Fixtures.ProseSampleText;
      proseInput.dispatchEvent({ type: Fixtures.InputEvent, target: proseInput });
      assert.ok(container.querySelector(Fixtures.Selector.ProseCounter).textContent.startsWith(String(Fixtures.ProseSampleText.length)));

      const plotIdea = container.querySelector(Fixtures.Selector.PlotIdea);
      plotIdea.value = Fixtures.PlotIdea;
      plotIdea.dispatchEvent({ type: Fixtures.InputEvent, target: plotIdea });
      const hooksCount = container.querySelector(Fixtures.Selector.HooksCount);
      hooksCount.value = Fixtures.HooksCountText;
      hooksCount.dispatchEvent({ type: Fixtures.InputEvent, target: hooksCount });
      const overrideInput = container.querySelector(Fixtures.Selector.ModelOverride);
      overrideInput.value = Fixtures.ModelOverride;
      overrideInput.dispatchEvent({ type: Fixtures.InputEvent, target: overrideInput });

      container.querySelector(Fixtures.Selector.GenerateScenarioBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.ScenarioTitle).value === Fixtures.DraftTitleOne);
      assert.equal(genScenarioCalls[Fixtures.Zero].modelOverride, Fixtures.ModelOverride);
      assert.equal(container.querySelector(Fixtures.Selector.ScenarioSecretPremise).value, Fixtures.SecretPremise);
      assert.equal(container.querySelector(Fixtures.Selector.HookInputZero).value, Fixtures.HookOne);

      container.querySelector(Fixtures.Selector.SectionPlayerBtn).click();
      container.querySelector(Fixtures.Selector.PlayerLibraryToggle).click();
      await waitUntil(() => listCharCalls.length === Fixtures.One);
      assert.equal(listCharCalls[Fixtures.Zero].role, Fixtures.RolePlayer);

      const loadMorePlayerBtn = container.querySelector(Fixtures.Selector.PlayerLibraryLoadMore);
      assert.ok(loadMorePlayerBtn !== null);
      loadMorePlayerBtn.click();
      await waitUntil(() => listCharCalls.length === Fixtures.Two);
      assert.equal(listCharCalls[Fixtures.One].after, Fixtures.CursorNext);

      const crossRolePlayer = container.querySelector(Fixtures.Selector.PlayerLibraryCrossRole);
      crossRolePlayer.checked = true;
      crossRolePlayer.dispatchEvent({ type: Fixtures.ChangeEvent, target: crossRolePlayer });
      await waitUntil(() => listCharCalls.length === Fixtures.Three);
      assert.equal(listCharCalls[Fixtures.Two].role, null);

      container.querySelector(`${Fixtures.Selector.PickPlayerPrefix}${Fixtures.PlayerTemplateId}`).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.PlayerName)?.value === Fixtures.PlayerTemplateName);
      assert.equal(container.querySelectorAll(Fixtures.Selector.ImgTag).length, Fixtures.One);

      container.querySelector(Fixtures.Selector.PlayerRegenHair).click();
      await waitUntil(() => regenFieldCalls.length === Fixtures.One);
      assert.equal(regenFieldCalls[Fixtures.Zero].scenario.secretPremise, Fixtures.SecretPremise);
      assert.equal(Object.hasOwn(regenFieldCalls[Fixtures.Zero].scenario, Fixtures.FieldProseSample), false);
      assert.equal(regenFieldCalls[Fixtures.Zero].modelOverride, Fixtures.ModelOverride);

      container.querySelector(Fixtures.Selector.PlayerSaveLibToggle).click();
      const savePlayerLabel = container.querySelector(Fixtures.Selector.PlayerSaveLibLabel);
      savePlayerLabel.value = Fixtures.PlayerLibrarySaveLabel;
      savePlayerLabel.dispatchEvent({ type: Fixtures.InputEvent, target: savePlayerLabel });
      container.querySelector(Fixtures.Selector.PlayerSaveLibSubmit).click();
      await waitUntil(() => createdTemplates.length === Fixtures.One);
      assert.equal(createdTemplates[Fixtures.Zero].role, Fixtures.RolePlayer);
      assert.equal(Object.hasOwn(createdTemplates[Fixtures.Zero], Fixtures.FieldLorebookEntries), false);

      container.querySelector(Fixtures.Selector.PlayerAiToggle).click();
      container.querySelector(Fixtures.Selector.GeneratePlayerBtn).click();
      await waitUntil(() => genPlayerCalls.length === Fixtures.One);
      assert.equal(genPlayerCalls[Fixtures.Zero].scenario.secretPremise, Fixtures.SecretPremise);
      assert.equal(Object.hasOwn(genPlayerCalls[Fixtures.Zero].scenario, Fixtures.FieldProseSample), false);
      assert.equal(container.querySelectorAll(Fixtures.Selector.ImgTag).length, Fixtures.Zero);

      container.querySelector(Fixtures.Selector.SectionCastBtn).click();
      container.querySelector(Fixtures.Selector.CastLibraryToggle).click();
      await waitUntil(() => listCharCalls.length === Fixtures.Four);
      assert.equal(listCharCalls[Fixtures.Three].role, Fixtures.RoleCast);

      container.querySelector(`${Fixtures.Selector.PickCastPrefix}${Fixtures.CastTemplateIdWithAvatar}`).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.CastCardZero) !== null);
      assert.equal(container.querySelector(Fixtures.Selector.CastCardZero).querySelectorAll(Fixtures.Selector.ImgTag).length, Fixtures.One);

      container.querySelector(`${Fixtures.Selector.PickCastPrefix}${Fixtures.CastTemplateIdWithAvatar}`).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.CastCardOne) !== null);
      assert.equal(container.querySelector(Fixtures.Selector.CastSlugOne).value, Fixtures.CastTemplateDedupeSlug);

      container.querySelector(`${Fixtures.Selector.PickCastPrefix}${Fixtures.CastTemplateIdNoAvatar}`).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.CastCardTwo) !== null);
      assert.equal(container.querySelector(Fixtures.Selector.CastCardTwo).querySelectorAll(Fixtures.Selector.ImgTag).length, Fixtures.Zero);

      const crossRoleCast = container.querySelector(Fixtures.Selector.CastLibraryCrossRole);
      crossRoleCast.checked = true;
      crossRoleCast.dispatchEvent({ type: Fixtures.ChangeEvent, target: crossRoleCast });
      await waitUntil(() => listCharCalls.length === Fixtures.Five);
      assert.equal(listCharCalls[Fixtures.Four].role, null);

      container.querySelector(Fixtures.Selector.CastLibraryToggle).click();

      const loreKind = container.querySelector(Fixtures.Selector.CastLoreKindZero);
      loreKind.value = Fixtures.LoreRelKind;
      loreKind.dispatchEvent({ type: Fixtures.ChangeEvent, target: loreKind });
      const loreAbout = container.querySelector(Fixtures.Selector.CastLoreAboutZero);
      loreAbout.value = Fixtures.LoreRelAbout;
      loreAbout.dispatchEvent({ type: Fixtures.InputEvent, target: loreAbout });
      const loreText = container.querySelector(Fixtures.Selector.CastLoreTextZero);
      loreText.value = Fixtures.LoreRelText;
      loreText.dispatchEvent({ type: Fixtures.InputEvent, target: loreText });
      container.querySelector(Fixtures.Selector.CastLoreAddZero).click();
      assert.ok(container.querySelector(Fixtures.Selector.CastLoreListZero).querySelector(Fixtures.Selector.ItemCopyClass) !== null);
      assert.ok(container.querySelector(Fixtures.Selector.CastLoreListZero).textContent.includes(Fixtures.LoreRelText));

      const presentCheck = container.querySelector(Fixtures.Selector.CastPresentZero);
      presentCheck.checked = false;
      presentCheck.dispatchEvent({ type: Fixtures.ChangeEvent, target: presentCheck });

      container.querySelector(Fixtures.Selector.CastRegenFaceZero).click();
      await waitUntil(() => regenFieldCalls.length === Fixtures.Two);
      assert.equal(Object.hasOwn(regenFieldCalls[Fixtures.One].scenario, Fixtures.FieldSecretPremise), false);
      assert.equal(Object.hasOwn(regenFieldCalls[Fixtures.One].scenario, Fixtures.FieldProseSample), false);

      container.querySelector(Fixtures.Selector.CastSaveLibToggleZero).click();
      const saveCastLabel = container.querySelector(Fixtures.Selector.CastSaveLibLabelZero);
      saveCastLabel.value = Fixtures.CastLibrarySaveLabel;
      saveCastLabel.dispatchEvent({ type: Fixtures.InputEvent, target: saveCastLabel });
      container.querySelector(Fixtures.Selector.CastSaveLibSubmitZero).click();
      await waitUntil(() => createdTemplates.length === Fixtures.Two);
      assert.equal(createdTemplates[Fixtures.One].role, Fixtures.RoleCast);
      assert.equal(createdTemplates[Fixtures.One].lorebookEntries.length, Fixtures.Two);

      container.querySelector(Fixtures.Selector.CastAiToggle).click();
      container.querySelector(Fixtures.Selector.GenerateCastBtn).click();
      await waitUntil(() => genCharCalls.length === Fixtures.One);
      assert.equal(Object.hasOwn(genCharCalls[Fixtures.Zero].scenario, Fixtures.FieldSecretPremise), false);
      assert.equal(Object.hasOwn(genCharCalls[Fixtures.Zero].scenario, Fixtures.FieldProseSample), false);

      container.querySelector(Fixtures.Selector.GenerateCastBtn).click();
      await waitUntil(() => genCharCalls.length === Fixtures.Two);
      await view.flushAndClose();
      assert.equal(castGenAborted, true);
    } finally {
      view.destroy();
    }
  });

  it('aborts auto-save on launch, guards open() against wiping typed edits, preserves edits on failed flush before New/Resume, and drops late saves on active draft delete', async () => {
    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const listGate = createDeferred();
    let getDraftCalledDuringOpen = false;
    const raceOpenView = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => {
          await listGate.promise;
          return {
            items: [
              {
                id: Fixtures.DraftIdOne,
                title: Fixtures.DraftTitleOne,
                campaignType: Fixtures.CampaignTypeEnsemble,
                activeSection: BuilderDraftState.Section.Scenario,
              },
            ],
            total: Fixtures.One,
            nextCursor: null,
          };
        },
        getBuilderDraft: async () => {
          getDraftCalledDuringOpen = true;
          return { draft: { id: Fixtures.DraftIdOne, title: Fixtures.DraftTitleOne, draft: BuilderDraftState.createEmptyDraft() } };
        },
        createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdTwo, ...payload } }),
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.TimeoutMs,
    });

    try {
      const openPromise = raceOpenView.open();
      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = Fixtures.FreshUserTitle;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      listGate.resolve();
      await openPromise;
      assert.equal(getDraftCalledDuringOpen, false);
      assert.equal(container.querySelector(Fixtures.Selector.ScenarioTitle).value, Fixtures.FreshUserTitle);
    } finally {
      raceOpenView.destroy();
    }

    let saveAbortedOnLaunch = false;
    const launchSaveGate = createDeferred();
    let launchCalls = Fixtures.Zero;
    let savedAfterLaunch = false;
    const launchView = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({
          items: [
            {
              id: Fixtures.DraftIdOne,
              title: Fixtures.DraftTitleOne,
              campaignType: Fixtures.CampaignTypeEnsemble,
              activeSection: BuilderDraftState.Section.Scenario,
            },
          ],
          total: Fixtures.One,
          nextCursor: null,
        }),
        getBuilderDraft: async () => {
          const loaded = BuilderDraftState.createEmptyDraft();
          loaded.scenario.title = Fixtures.DraftTitleOne;
          return {
            draft: {
              id: Fixtures.DraftIdOne,
              title: Fixtures.DraftTitleOne,
              campaignType: Fixtures.CampaignTypeEnsemble,
              activeSection: BuilderDraftState.Section.Scenario,
              draft: loaded,
            },
          };
        },
        updateBuilderDraft: async (id, payload, { signal } = {}) => {
          if (launchCalls > Fixtures.Zero) {
            savedAfterLaunch = true;
          }
          signal?.addEventListener(Fixtures.AbortEvent, () => {
            saveAbortedOnLaunch = true;
            const abortErr = new Error(Fixtures.AbortMessage);
            abortErr.name = Fixtures.AbortErrorName;
            launchSaveGate.reject(abortErr);
          });
          await launchSaveGate.promise;
          return { draft: { id, ...payload } };
        },
        createCampaignFromWizard: async () => {
          launchCalls += Fixtures.One;
          return { campaign: { id: Fixtures.CampaignId, title: Fixtures.DraftTitleEdited } };
        },
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
    });

    try {
      await launchView.open();
      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = Fixtures.DraftTitleEdited;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      await waitUntil(() => container.querySelector(Fixtures.Selector.AutoSaveStatus)?.textContent === Fixtures.Messages.SavingStatus);

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();
      await waitUntil(() => launchCalls === Fixtures.One);
      assert.equal(saveAbortedOnLaunch, true);
      assert.equal(savedAfterLaunch, false);
    } finally {
      launchView.destroy();
    }

    let failFlush = true;
    let resumeFetched = false;
    const lateDeleteSaveGate = createDeferred();
    let deleteSaveAborted = false;
    let updateCount = Fixtures.Zero;
    const guardView = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({
          items: [
            {
              id: Fixtures.DraftIdOne,
              title: Fixtures.DraftTitleOne,
              campaignType: Fixtures.CampaignTypeEnsemble,
              activeSection: BuilderDraftState.Section.Scenario,
            },
            {
              id: Fixtures.DraftIdTwo,
              title: Fixtures.DraftTitleTwo,
              campaignType: Fixtures.CampaignTypeSolo,
              activeSection: BuilderDraftState.Section.Scenario,
            },
          ],
          total: Fixtures.Two,
          nextCursor: null,
        }),
        getBuilderDraft: async (id) => {
          if (id === Fixtures.DraftIdTwo) {
            resumeFetched = true;
          }
          const loaded = BuilderDraftState.createEmptyDraft();
          loaded.scenario.title = id === Fixtures.DraftIdOne ? Fixtures.DraftTitleOne : Fixtures.DraftTitleTwo;
          return {
            draft: {
              id,
              title: loaded.scenario.title,
              campaignType: Fixtures.CampaignTypeEnsemble,
              activeSection: BuilderDraftState.Section.Scenario,
              draft: loaded,
            },
          };
        },
        updateBuilderDraft: async (id, payload, { signal } = {}) => {
          updateCount += Fixtures.One;
          if (failFlush) {
            throw new Error(Fixtures.SaveErrorMessage);
          }
          signal?.addEventListener(Fixtures.AbortEvent, () => {
            deleteSaveAborted = true;
          });
          await lateDeleteSaveGate.promise;
          return { draft: { id, ...payload } };
        },
        deleteBuilderDraft: async (id) => ({ deleted: true, id }),
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.FastDebounceMs,
      searchDebounceMs: Fixtures.FastDebounceMs,
    });

    try {
      await guardView.open();
      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = Fixtures.DraftTitleEdited;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });

      container.querySelector(Fixtures.Selector.NewDraftBtn).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.AutoSaveStatus)?.textContent === Fixtures.Messages.SaveFailedStatus);
      assert.equal(container.querySelector(Fixtures.Selector.ScenarioTitle).value, Fixtures.DraftTitleEdited);
      assert.ok(container.querySelector(Fixtures.Selector.AlertHost).textContent.includes(Fixtures.SaveErrorMessage));

      container.querySelector(Fixtures.Selector.DraftsToggleBtn).click();
      const searchInput = container.querySelector(Fixtures.Selector.DraftsSearch);
      searchInput.focus();
      searchInput.value = Fixtures.DraftTitleTwo;
      searchInput.dispatchEvent({ type: Fixtures.InputEvent, target: searchInput });
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs * Fixtures.Three));
      assert.equal(documentRef.activeElement?.id, container.querySelector(Fixtures.Selector.DraftsSearch)?.id);

      container.querySelector(`${Fixtures.Selector.DraftResumePrefix}${Fixtures.DraftIdTwo}`).click();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs * Fixtures.Two));
      assert.equal(resumeFetched, false);
      assert.equal(container.querySelector(Fixtures.Selector.ScenarioTitle).value, Fixtures.DraftTitleEdited);

      failFlush = false;
      const callsBeforeDeleteRace = updateCount;
      titleInput.value = Fixtures.FreshUserTitle;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });
      await waitUntil(() => updateCount > callsBeforeDeleteRace);

      container.querySelector(`${Fixtures.Selector.DraftDeletePrefix}${Fixtures.DraftIdOne}`).click();
      findButtonByText(modalRoot, Fixtures.Dom.DeleteDraftConfirmLabel).click();
      await waitUntil(() => container.querySelector(Fixtures.Selector.ScenarioTitle)?.value === Fixtures.Empty);
      assert.equal(deleteSaveAborted, true);

      lateDeleteSaveGate.resolve();
      await new Promise((resolve) => setTimeout(resolve, Fixtures.FastDebounceMs * Fixtures.Two));
      assert.equal(container.querySelector(`${Fixtures.Selector.DraftDeletePrefix}${Fixtures.DraftIdOne}`), null);
    } finally {
      guardView.destroy();
    }
  });

  it('validates empty fact text, skips stale scribeInterval for Solo, auto-expands cadence on error, clears aria-invalid on edit, and fixes Cast re-indexing, live slug title, and Appearance collapse', async () => {
    const factDraft = BuilderDraftState.createEmptyDraft();
    factDraft.scenario.title = Fixtures.DraftTitleOne;
    factDraft.opening.facts.push({ key: Fixtures.FactKeyWeather, text: Fixtures.Empty });
    const factValidation = BuilderDraftState.validateFullDraft(factDraft);
    assert.equal(factValidation.valid, false);
    assert.ok(
      factValidation.errors.some(
        (err) => err.fieldId === `${BuilderDraftState.FieldIds.OpeningFactTextPrefix}${Fixtures.Zero}`,
      ),
    );

    const soloDraft = BuilderDraftState.createEmptyDraft({ campaignType: Fixtures.CampaignTypeSolo });
    soloDraft.scenario.title = Fixtures.DraftTitleOne;
    soloDraft.cadence.scribeInterval = Fixtures.InvalidCadenceText;
    assert.equal(BuilderDraftState.validateFullDraft(soloDraft).valid, true);

    const { documentRef, createShellRoot } = createFakeDom();
    const root = createShellRoot();
    const container = root.querySelector(Fixtures.Selector.BuilderView);
    const modalRoot = root.querySelector(Fixtures.Selector.ModalRoot);
    const confirmModal = new ConfirmModal({ modalRoot, documentRef });

    const view = new BuilderView({
      container,
      documentRef,
      storage: null,
      api: {
        listBuilderDrafts: async () => ({ items: [], total: Fixtures.Zero, nextCursor: null }),
        createBuilderDraft: async (payload) => ({ draft: { id: Fixtures.DraftIdOne, ...payload } }),
        updateBuilderDraft: async (id, payload) => ({ draft: { id, ...payload } }),
      },
      confirmModal,
      autoSaveDebounceMs: Fixtures.TimeoutMs,
    });

    try {
      await view.open();
      const titleInput = container.querySelector(Fixtures.Selector.ScenarioTitle);
      titleInput.value = Fixtures.DraftTitleOne;
      titleInput.dispatchEvent({ type: Fixtures.InputEvent, target: titleInput });

      const timeRollInput = container.querySelector(Fixtures.Selector.CadenceTimeRollOdds);
      timeRollInput.value = Fixtures.InvalidCadenceText;
      timeRollInput.dispatchEvent({ type: Fixtures.InputEvent, target: timeRollInput });

      const cadenceSectionBefore = container.querySelector(Fixtures.Selector.ModelsCadenceSection);
      assert.equal(cadenceSectionBefore.open, false);

      container.querySelector(Fixtures.Selector.SectionOpeningBtn).click();
      container.querySelector(Fixtures.Selector.CreateCampaignBtn).click();

      const cadenceSectionAfter = container.querySelector(Fixtures.Selector.ModelsCadenceSection);
      assert.equal(cadenceSectionAfter.open, true);
      const focusedTimeRoll = container.querySelector(Fixtures.Selector.CadenceTimeRollOdds);
      assert.equal(focusedTimeRoll.getAttribute(Fixtures.AriaInvalid), Fixtures.TrueStr);
      assert.equal(documentRef.activeElement, focusedTimeRoll);

      focusedTimeRoll.value = String(Fixtures.Six);
      focusedTimeRoll.dispatchEvent({ type: Fixtures.InputEvent, target: focusedTimeRoll });
      assert.equal(focusedTimeRoll.getAttribute(Fixtures.AriaInvalid), null);

      const typeSelect = container.querySelector(Fixtures.Selector.CampaignTypeSelect);
      const scribeInput = container.querySelector(Fixtures.Selector.CadenceScribeInterval);
      scribeInput.value = Fixtures.InvalidCadenceText;
      scribeInput.dispatchEvent({ type: Fixtures.InputEvent, target: scribeInput });
      typeSelect.value = Fixtures.CampaignTypeSolo;
      typeSelect.dispatchEvent({ type: Fixtures.ChangeEvent, target: typeSelect });
      assert.equal(container.querySelector(Fixtures.Selector.CadenceTimeRollOdds).getAttribute(Fixtures.AriaInvalid), null);

      container.querySelector(Fixtures.Selector.SectionCastBtn).click();
      container.querySelector(Fixtures.Selector.CastAddBlankBtn).click();
      container.querySelector(Fixtures.Selector.CastAddBlankBtn).click();

      const castNameZero = container.querySelector(Fixtures.Selector.CastNameZero);
      castNameZero.value = Fixtures.CastCustomName;
      castNameZero.dispatchEvent({ type: Fixtures.InputEvent, target: castNameZero });
      const cardZeroTitle = container.querySelector(Fixtures.Selector.CastCardZero).querySelector(Fixtures.Selector.ItemTitleClass);
      assert.ok(cardZeroTitle.textContent.includes(Fixtures.CastCustomSlug));

      const castSlugZero = container.querySelector(Fixtures.Selector.CastSlugZero);
      castSlugZero.value = Fixtures.CastManualSlug;
      castSlugZero.dispatchEvent({ type: Fixtures.InputEvent, target: castSlugZero });
      assert.ok(cardZeroTitle.textContent.includes(Fixtures.CastManualSlug));

      const appearanceDetails = container.querySelector(Fixtures.Selector.CastGroupZeroAppearance);
      assert.equal(appearanceDetails.open, true);
      appearanceDetails.open = false;
      appearanceDetails.dispatchEvent({ type: Fixtures.ToggleEvent, target: appearanceDetails });

      const personalityOne = container.querySelector(Fixtures.Selector.CastGroupOnePersonality);
      personalityOne.open = true;
      personalityOne.dispatchEvent({ type: Fixtures.ToggleEvent, target: personalityOne });

      const loreTextOne = container.querySelector(Fixtures.Selector.CastLoreTextOne);
      loreTextOne.value = Fixtures.CastLoreDraftText;
      loreTextOne.dispatchEvent({ type: Fixtures.InputEvent, target: loreTextOne });

      container.querySelector(Fixtures.Selector.CastSaveLibToggleOne).click();
      assert.equal(container.querySelector(Fixtures.Selector.CastGroupZeroAppearance).open, false);

      container.querySelector(Fixtures.Selector.CastRemoveZero).click();
      assert.equal(container.querySelector(Fixtures.Selector.CastLoreTextZero).value, Fixtures.CastLoreDraftText);
      assert.ok(container.querySelector(Fixtures.Selector.CastSaveLibLabelZero) !== null);
      assert.equal(container.querySelector(Fixtures.Selector.CastGroupZeroPersonality).open, true);
    } finally {
      view.destroy();
    }
  });
});
