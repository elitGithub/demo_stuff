export class WorldsApi {
  static Entries = Object.freeze({
    Segment: 'entries',
    DefaultState: 'current',
    DefaultLimit: 25,
    StateParam: 'state',
    LimitParam: 'limit',
    AfterParam: 'after',
    Retire: 'retire',
    Restore: 'restore',
    Keep: 'keep',
    History: 'history',
  });

  static Brain = Object.freeze({
    Segment: 'brain',
    Characters: 'characters',
    Summaries: 'summaries',
    Proposals: 'proposals',
    Accept: 'accept',
    Drop: 'drop',
    AcceptAll: 'accept-all',
    Review: 'review',
    Rounds: 'rounds',
    DefaultLimit: 25,
    LimitParam: 'limit',
    AfterParam: 'after',
  });

  static Wizard = Object.freeze({
    Segment: 'from-wizard',
  });

  static Glossary = Object.freeze({
    Segment: 'glossary',
    DefaultLimit: 25,
    QueryParam: 'q',
    CategoryParam: 'category',
    LimitParam: 'limit',
    AfterParam: 'after',
    MethodPost: 'POST',
    ResetDefaultSegment: 'reset-default',
  });

  static Hooks = Object.freeze({
    Segment: 'hooks',
  });

  static BeatRegenerate = Object.freeze({
    MethodPost: 'POST',
    CampaignsPrefix: '/api/campaigns/',
    TurnsLatestBeatsInfix: '/turns/latest/beats/',
    RegenerateSuffix: '/regenerate',
  });

  static Protocol = Object.freeze({
    Method: 'GET',
    Root: '/api',
    Segment: 'protocol',
    Defaults: 'defaults',
    WorldDefaults: 'world-defaults',
    Reset: 'reset',
    CampaignsSegment: 'campaigns',
  });

  static EncounterNpcs = Object.freeze({
    Segment: 'encounter-npcs',
    DefaultLimit: 25,
    ActiveParam: 'active',
    PresenceParam: 'presence',
    ActiveTrueValue: '1',
    ActiveFalseValue: '0',
    LimitParam: 'limit',
    AfterParam: 'after',
  });

  static Generator = Object.freeze({
    Segment: 'generator',
    Scenario: 'scenario',
    Player: 'player',
    Character: 'character',
    CharacterField: 'character-field',
    EncounterConfig: 'encounter-config',
    Glossary: 'glossary',
    Opening: 'opening',
    EncounterNpcs: 'encounter-npcs',
  });

  static Library = Object.freeze({
    Root: '/api',
    Segment: 'library',
    WorldTemplatesSegment: 'world-templates',
    CharactersSegment: 'characters',
    RestoreStartersSegment: 'restore-starters',
    DuplicateSegment: 'duplicate',
    PreviewSegment: 'preview',
    CampaignsSegment: 'campaigns',
    SaveAsWorldTemplateSegment: 'save-as-world-template',
    SaveToLibrarySegment: 'save-to-library',
    DefaultLimit: 25,
    LimitParam: 'limit',
    AfterParam: 'after',
    QueryParam: 'q',
    RoleParam: 'role',
    MethodGet: 'GET',
    MethodPost: 'POST',
    MethodPatch: 'PATCH',
    MethodDelete: 'DELETE',
  });

  static Builder = Object.freeze({
    Root: '/api',
    Segment: 'builder',
    DraftsSegment: 'drafts',
    DuplicateSegment: 'duplicate',
    DefaultLimit: 25,
    MethodGet: 'GET',
    MethodPost: 'POST',
    MethodPatch: 'PATCH',
    MethodDelete: 'DELETE',
  });

  static #Findings = Object.freeze({
    MethodPost: 'POST',
    PathPrefix: '/api/campaigns/',
    PathSuffix: '/findings/dismiss-all',
  });

  static #Bookkeeping = Object.freeze({
    MethodGet: 'GET',
    PathPrefix: '/api/campaigns/',
    PathSuffix: '/bookkeeping',
  });

  static #Turn = Object.freeze({
    MethodPost: 'POST',
    DefaultMode: 'normal',
    PathPrefix: '/api/campaigns/',
    PathSuffix: '/turns',
    PreviewPathSuffix: '/turns/preview',
  });

  static #OptionValidation = Object.freeze({
    ObjectType: 'object',
    StringType: 'string',
    BooleanType: 'boolean',
    SymbolType: 'symbol',
    Zero: 0,
    FlashbackDraftKeys: Object.freeze(['flashbackDraft', 'signal']),
    MuseDiscussKeys: Object.freeze(['question', 'exchanges', 'currentDraft', 'flashbackDraft', 'signal']),
    MuseRemindKeys: Object.freeze(['question', 'quote', 'includeSecrets', 'exchanges', 'signal']),
    CopyWorldDefaultsKeys: Object.freeze(['worldDefault', 'worldDefaultExplicit', 'signal']),
    PreviewTurnContext: 'previewTurn',
    MuseSuggestRepliesContext: 'museSuggestReplies',
    MuseDiscussContext: 'museDiscuss',
    MuseRemindContext: 'museRemind',
    CopyWorldDefaultsContext: 'copyWorldDefaults',
    OptionsObjectPrefix: 'Options must be a plain object for ',
    UnknownOptionKeyPrefix: 'Unexpected option key for ',
    SymbolOptionKeyPrefix: 'Unexpected symbol option key for ',
    WorldDefaultTypeError: 'worldDefault must be a string.',
    WorldDefaultEmptyError: 'worldDefault must be a non-empty string.',
    WorldDefaultExplicitTypeError: 'worldDefaultExplicit must be a boolean.',
    ColonSpace: ': ',
  });

  static #Flashback = Object.freeze({
    MethodPost: 'POST',
    PathPrefix: '/api/campaigns/',
    StartSuffix: '/flashback/start',
    EndSuffix: '/flashback/end',
  });

  static #Muse = Object.freeze({
    MethodPost: 'POST',
    PathPrefix: '/api/campaigns/',
    RepliesPathSuffix: '/muse/replies',
    DiscussPathSuffix: '/muse/discuss',
    RemindPathSuffix: '/muse/remind',
    EmptyQuestion: '',
  });

  static #BookPass = Object.freeze({
    MethodPost: 'POST',
    PathPrefix: '/api/campaigns/',
    PathSuffix: '/memory/book-pass',
  });

  static #BookConceal = Object.freeze({
    MethodPost: 'POST',
    PathPrefix: '/api/campaigns/',
    PathSuffix: '/book/conceal',
  });

  static #Avatar = Object.freeze({
    Segment: 'avatar',
    GenerateSegment: 'generate',
    MethodPut: 'PUT',
    MethodDelete: 'DELETE',
    MethodPost: 'POST',
    VersionParam: 'v',
    StringType: 'string',
    Zero: 0,
  });

  static #SceneImages = Object.freeze({
    Segment: 'scene-images',
    DraftSegment: 'draft',
    RenderSegment: 'render',
    FileSegment: 'file',
    MethodGet: 'GET',
    MethodPost: 'POST',
    MethodPut: 'PUT',
    MethodDelete: 'DELETE',
    DefaultLimit: 50,
    LimitParam: 'limit',
    BeforeIdParam: 'beforeId',
    SceneNumberParam: 'sceneNumber',
    StringType: 'string',
    Zero: 0,
  });

  static #WorldState = Object.freeze({
    PathPrefix: '/api/campaigns/',
    ItemsSuffix: '/items',
    RelationshipsSuffix: '/relationships',
    FacetsSuffix: '/facets',
    MilestonesSuffix: '/milestones',
    PactsSuffix: '/pacts',
    MigratePreviewSuffix: '/world-state/migrate/preview',
    MigrateApplySuffix: '/world-state/migrate/apply',
    MigrateDismissSuffix: '/world-state/migrate/dismiss',
    RestructurePreviewSuffix: '/world-state/restructure-relationships/preview',
    RestructureApplySuffix: '/world-state/restructure-relationships/apply',
    RestructureDismissSuffix: '/world-state/restructure-relationships/dismiss',
    Slash: '/',
    QueryMark: '?',
    MethodGet: 'GET',
    MethodPost: 'POST',
    MethodPut: 'PUT',
    MethodPatch: 'PATCH',
    MethodDelete: 'DELETE',
    ParamStatus: 'status',
    ParamPactStatus: 'pactStatus',
    ParamHolder: 'holder',
    ParamHolderKind: 'holderKind',
    ParamHolderRef: 'holderRef',
    ParamFromKind: 'fromKind',
    ParamFromRef: 'fromRef',
    ParamIncludeFaded: 'includeFaded',
    ParamQuery: 'q',
    ParamPage: 'page',
    ParamPactPage: 'pactPage',
    ParamPageSize: 'pageSize',
    BooleanTrue: 'true',
    BooleanFalse: 'false',
    DefaultPage: 1,
    DefaultPageSize: 25,
    StringType: 'string',
    ObjectType: 'object',
    FunctionType: 'function',
    BooleanType: 'boolean',
    Zero: 0,
    AcceptHeader: 'Accept',
    EventStreamMime: 'text/event-stream',
    SseEventProgress: 'progress',
    SseEventDone: 'done',
    AllowedPreviewStreamKeys: Object.freeze(['onProgress', 'signal']),
    PreviewMigrationStreamContext: 'previewWorldStateMigrationStream',
    PreviewRestructureStreamContext: 'previewRelationshipRestructureStream',
    InvalidOnProgress: 'onProgress must be null or a function.',
    InvalidSignal: 'signal must be null or an AbortSignal.',
    UnexpectedStreamEnd: 'Migration preview stream ended unexpectedly.',
    UnexpectedRestructureStreamEnd: 'Relationship restructure preview stream ended unexpectedly.',
  });

  #baseUrl;
  #csrfToken;
  #fetchImpl;
  #documentRef;

  /**
   * @param {{baseUrl?: string, csrfToken?: string | null, fetchImpl?: typeof fetch | null, documentRef?: Document | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('WorldsApi options must be a plain object.');
    }

    const {
      baseUrl = '',
      csrfToken = null,
      fetchImpl = null,
      documentRef = null,
    } = options;

    if (typeof baseUrl !== 'string') {
      throw new TypeError('baseUrl must be a string.');
    }
    if (csrfToken !== null && typeof csrfToken !== 'string') {
      throw new TypeError('csrfToken must be null or a string.');
    }
    if (fetchImpl !== null && typeof fetchImpl !== 'function') {
      throw new TypeError('fetchImpl must be null or a function.');
    }

    this.#baseUrl = baseUrl.replace(/\/+$/, '');
    this.#csrfToken = csrfToken;
    this.#documentRef = documentRef ?? (typeof document !== 'undefined' ? document : null);
    this.#fetchImpl = fetchImpl ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
    if (this.#fetchImpl === null) {
      throw new TypeError('fetch implementation is required.');
    }
  }

  /**
   * @param {Response} response
   * @param {{onEvent: (payload: {event: string, data: unknown}) => void | Promise<void>, signal?: AbortSignal | null}} options
   * @returns {Promise<void>}
   * @throws {Error}
   */
  static async consumeSseStream(response, options = {}) {
    if (response === null || typeof response !== 'object') {
      throw new TypeError('SSE response object is required.');
    }
    if (response.body === null || response.body === undefined || typeof response.body.getReader !== 'function') {
      throw new TypeError('SSE response must expose a ReadableStream body.');
    }
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('consumeSseStream options must be a plain object.');
    }

    const { onEvent, signal = null } = options;
    if (typeof onEvent !== 'function') {
      throw new TypeError('onEvent callback function is required.');
    }
    if (signal !== null && signal !== undefined) {
      if (typeof signal !== 'object' || typeof signal.aborted !== 'boolean') {
        throw new TypeError('signal must be null or an AbortSignal.');
      }
    }

    if (signal?.aborted) {
      const abortError = new Error('Stream aborted.');
      abortError.name = 'AbortError';
      throw abortError;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8', { fatal: false });
    let readerClosed = false;
    let readerCancelled = false;
    let lineBuffer = '';
    let pendingCr = false;
    let currentEvent = 'message';
    let hasExplicitEvent = false;
    let dataLines = [];

    /**
     * @param {string} lineText
     * @returns {Promise<void>}
     */
    const handleLine = async (lineText) => {
      if (lineText === '') {
        if (dataLines.length === 0 && !hasExplicitEvent) {
          return;
        }
        const eventName = currentEvent || 'message';
        const rawPayload = dataLines.join('\n');
        currentEvent = 'message';
        hasExplicitEvent = false;
        dataLines = [];

        let parsedData = null;
        if (rawPayload.length > 0) {
          try {
            parsedData = JSON.parse(rawPayload);
          } catch (parseError) {
            throw new Error(`Malformed SSE JSON payload for event "${eventName}": ${parseError.message}`);
          }
        }

        if (eventName === 'error') {
          const errorMessage =
            parsedData !== null &&
            typeof parsedData === 'object' &&
            typeof parsedData.message === 'string' &&
            parsedData.message.trim().length > 0
              ? parsedData.message
              : 'Turn pipeline failed.';
          const streamError = new Error(errorMessage);
          if (
            parsedData !== null &&
            typeof parsedData === 'object' &&
            Number.isInteger(parsedData.statusCode)
          ) {
            streamError.statusCode = parsedData.statusCode;
          }
          streamError.payload = parsedData;
          throw streamError;
        }

        await onEvent({ event: eventName, data: parsedData });
        return;
      }

      if (lineText.startsWith(':')) {
        return;
      }

      const colonIndex = lineText.indexOf(':');
      const fieldName = colonIndex === -1 ? lineText : lineText.slice(0, colonIndex);
      let fieldValue = colonIndex === -1 ? '' : lineText.slice(colonIndex + 1);
      if (fieldValue.startsWith(' ')) {
        fieldValue = fieldValue.slice(1);
      }

      if (fieldName === 'event') {
        currentEvent = fieldValue;
        hasExplicitEvent = true;
      } else if (fieldName === 'data') {
        dataLines.push(fieldValue);
      }
    };

    /**
     * @param {string} decodedChunk
     * @returns {Promise<void>}
     */
    const feedDecodedText = async (decodedChunk) => {
      if (decodedChunk.length === 0) {
        return;
      }
      let cursor = 0;
      if (pendingCr) {
        pendingCr = false;
        if (decodedChunk[0] === '\n') {
          cursor = 1;
        }
      }
      let lineStart = cursor;
      while (cursor < decodedChunk.length) {
        const currentChar = decodedChunk[cursor];
        if (currentChar === '\r' || currentChar === '\n') {
          const completedLine = lineBuffer + decodedChunk.slice(lineStart, cursor);
          lineBuffer = '';
          if (currentChar === '\r') {
            if (cursor + 1 < decodedChunk.length) {
              if (decodedChunk[cursor + 1] === '\n') {
                cursor += 1;
              }
            } else {
              pendingCr = true;
            }
          }
          cursor += 1;
          lineStart = cursor;
          await handleLine(completedLine);
        } else {
          cursor += 1;
        }
      }
      if (lineStart < decodedChunk.length) {
        lineBuffer += decodedChunk.slice(lineStart);
      }
    };

    /**
     * @returns {void}
     */
    const onAbort = () => {
      if (!readerClosed && !readerCancelled) {
        readerCancelled = true;
        void reader.cancel(signal.reason).catch(() => {});
      }
    };

    if (signal !== null && signal !== undefined) {
      signal.addEventListener('abort', onAbort, { once: true });
    }

    try {
      while (true) {
        if (signal?.aborted) {
          const abortError = new Error('Stream aborted.');
          abortError.name = 'AbortError';
          throw abortError;
        }

        const readResult = await reader.read();
        if (signal?.aborted) {
          const abortError = new Error('Stream aborted.');
          abortError.name = 'AbortError';
          throw abortError;
        }

        if (readResult.done) {
          readerClosed = true;
          const tailText = decoder.decode();
          if (tailText.length > 0) {
            await feedDecodedText(tailText);
          }
          if (lineBuffer.length > 0) {
            const finalLine = lineBuffer;
            lineBuffer = '';
            await handleLine(finalLine);
          }
          if (dataLines.length > 0 || hasExplicitEvent) {
            await handleLine('');
          }
          break;
        }

        if (readResult.value !== undefined) {
          const decodedChunk = decoder.decode(readResult.value, { stream: true });
          await feedDecodedText(decodedChunk);
        }
      }
    } catch (streamError) {
      if (!readerClosed && !readerCancelled) {
        readerCancelled = true;
        try {
          await reader.cancel(streamError);
        } catch {
        }
      }
      throw streamError;
    } finally {
      if (signal !== null && signal !== undefined) {
        signal.removeEventListener('abort', onAbort);
      }
      reader.releaseLock();
    }
  }

  /**
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{status: string, sync: object, dailySpend: {totalUsd: number, unpricedCount: number, callCount: number}}>}
   * @throws {Error}
   */
  async getHealth({ signal = null } = {}) {
    return await this.#requestJson('GET', '/api/health', { signal });
  }

  /**
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{defaults: Record<string, string>, openrouter: Array<object>, fetchedAt: string | null, stale: boolean, warning: string | null}>}
   * @throws {Error}
   */
  async getModels({ signal = null } = {}) {
    return await this.#requestJson('GET', '/api/models', { signal });
  }

  /**
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{defaults: Record<string, string>, openrouter: Array<object>, fetchedAt: string | null, stale: boolean, warning: string | null}>}
   * @throws {Error}
   */
  async refreshModels({ signal = null } = {}) {
    return await this.#requestJson('POST', '/api/models/refresh', { signal });
  }

  /**
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{models: Record<string, string>, publicOdds: number, privateOdds: number, scribeInterval: number, pedantEnabled: boolean, dailyWarnUsd: number | null, apiKey: {configured: boolean, source: string}}>}
   * @throws {Error}
   */
  async getSettings({ signal = null } = {}) {
    return await this.#requestJson('GET', '/api/settings', { signal });
  }

  /**
   * @param {Record<string, unknown>} patch
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async updateSettings(patch, { signal = null } = {}) {
    return await this.#requestJson('PUT', '/api/settings', { body: patch, signal });
  }

  /**
   * @param {{limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listCampaigns({ limit = 25, after = null, signal = null } = {}) {
    const params = new URLSearchParams({ limit: String(limit) });
    if (typeof after === 'string' && after.length > 0) {
      params.set('after', after);
    }
    return await this.#requestJson('GET', `/api/campaigns?${params.toString()}`, { signal });
  }

  /**
   * @param {Record<string, unknown> & {contentCeiling?: string, worldDefault?: string | null, worldDefaultExplicit?: boolean, worldDefaultVariants?: Record<string, string>, ambienceCadence?: string, streetLifePools?: Array<{label: string, setting: string, lines: string[]}>}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async createCampaign(payload, { signal = null } = {}) {
    return await this.#requestJson('POST', '/api/campaigns', { body: payload, signal });
  }

  /**
   * @param {Record<string, unknown> & {contentCeiling?: string, worldDefault?: string | null, worldDefaultExplicit?: boolean, ambienceCadence?: string, streetLifePools?: Array<{label: string, setting: string, lines: string[]}>}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{campaign: object, characters: Array<object>, glossaryCount: number, hookCount?: number, encounterNpcCount: number, openingTurnCount: number, hasOpeningTurn: boolean, skippedWorldDefaultHeadings: string[]}>}
   * @throws {Error}
   */
  async createCampaignFromWizard(payload, { signal = null } = {}) {
    return await this.#requestJson('POST', `/api/campaigns/${WorldsApi.Wizard.Segment}`, {
      body: payload,
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown> & {contentCeiling?: string, worldDefault?: string | null, worldDefaultExplicit?: boolean, ambienceCadence?: string, streetLifePools?: Array<{label: string, setting: string, lines: string[]}>}} patch
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async updateCampaign(campaignId, patch, { signal = null } = {}) {
    return await this.#requestJson('PATCH', `/api/campaigns/${encodeURIComponent(campaignId)}`, {
      body: patch,
      signal,
    });
  }

  /**
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{groups: Array<object>, sceneStyles: Record<string, string>, timeRollOdds: number}>}
   * @throws {Error}
   */
  async getProtocolDefaults({ signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Protocol.Method,
      `${WorldsApi.Protocol.Root}/${WorldsApi.Protocol.Segment}/${WorldsApi.Protocol.Defaults}`,
      { signal },
    );
  }

  /**
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{sets: Array<object>, openingDealCount: number, turnDealCount: number}>}
   * @throws {Error}
   */
  async getWorldDefaultSets({ signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Protocol.Method,
      `${WorldsApi.Protocol.Root}/${WorldsApi.Protocol.Segment}/${WorldsApi.Protocol.WorldDefaults}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{groups: Array<object>, sceneStyles: Record<string, string>}>}
   * @throws {Error}
   */
  async getCampaignProtocol(campaignId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Protocol.Method,
      `${WorldsApi.Protocol.Root}/${WorldsApi.Protocol.CampaignsSegment}/${encodeURIComponent(campaignId)}/${WorldsApi.Protocol.Segment}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean}>}
   * @throws {Error}
   */
  async deleteCampaign(campaignId, { signal = null } = {}) {
    return await this.#requestJson('DELETE', `/api/campaigns/${encodeURIComponent(campaignId)}`, { signal });
  }

  /**
   * @param {string} campaignId
   * @param {{includeArchived?: boolean, limit?: number, after?: string | null, query?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listCharacters(campaignId, { includeArchived = false, limit = 25, after = null, query = null, signal = null } = {}) {
    const params = new URLSearchParams({
      includeArchived: includeArchived ? 'true' : 'false',
      limit: String(limit),
    });
    if (typeof after === 'string' && after.length > 0) {
      params.set('after', after);
    }
    if (typeof query === 'string' && query.trim().length > 0) {
      params.set('q', query.trim());
    }
    return await this.#requestJson(
      'GET',
      `/api/campaigns/${encodeURIComponent(campaignId)}/characters?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async getCharacter(campaignId, characterId, { signal = null } = {}) {
    return await this.#requestJson(
      'GET',
      `/api/campaigns/${encodeURIComponent(campaignId)}/characters/${encodeURIComponent(characterId)}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async createCharacter(campaignId, payload, { signal = null } = {}) {
    return await this.#requestJson('POST', `/api/campaigns/${encodeURIComponent(campaignId)}/characters`, {
      body: payload,
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {Record<string, unknown>} patch
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async updateCharacter(campaignId, characterId, patch, { signal = null } = {}) {
    return await this.#requestJson(
      'PATCH',
      `/api/campaigns/${encodeURIComponent(campaignId)}/characters/${encodeURIComponent(characterId)}`,
      { body: patch, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean}>}
   * @throws {Error}
   */
  async deleteCharacter(campaignId, characterId, { signal = null } = {}) {
    return await this.#requestJson(
      'DELETE',
      `/api/campaigns/${encodeURIComponent(campaignId)}/characters/${encodeURIComponent(characterId)}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{state?: string, limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listCardEntries(
    campaignId,
    characterId,
    { state = WorldsApi.Entries.DefaultState, limit = WorldsApi.Entries.DefaultLimit, after = null, signal = null } = {},
  ) {
    const params = new URLSearchParams({
      [WorldsApi.Entries.StateParam]: state,
      [WorldsApi.Entries.LimitParam]: String(limit),
    });
    if (typeof after === 'string' && after.length > 0) {
      params.set(WorldsApi.Entries.AfterParam, after);
    }
    return await this.#requestJson(
      'GET',
      `${this.#entriesPath(campaignId, characterId)}?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{kind: string, about?: string, text: string}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async createCardEntry(campaignId, characterId, payload, { signal = null } = {}) {
    return await this.#requestJson('POST', this.#entriesPath(campaignId, characterId), {
      body: payload,
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @param {{text: string}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async editCardEntry(campaignId, characterId, entryId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      'PATCH',
      `${this.#entriesPath(campaignId, characterId)}/${encodeURIComponent(entryId)}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async retireCardEntry(campaignId, characterId, entryId, { signal = null } = {}) {
    return await this.#requestJson(
      'POST',
      `${this.#entriesPath(campaignId, characterId)}/${encodeURIComponent(entryId)}/${WorldsApi.Entries.Retire}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async restoreCardEntry(campaignId, characterId, entryId, { signal = null } = {}) {
    return await this.#requestJson(
      'POST',
      `${this.#entriesPath(campaignId, characterId)}/${encodeURIComponent(entryId)}/${WorldsApi.Entries.Restore}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async keepCardEntry(campaignId, characterId, entryId, { signal = null } = {}) {
    return await this.#requestJson(
      'POST',
      `${this.#entriesPath(campaignId, characterId)}/${encodeURIComponent(entryId)}/${WorldsApi.Entries.Keep}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @param {{limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listCardEntryHistory(
    campaignId,
    characterId,
    entryId,
    { limit = WorldsApi.Entries.DefaultLimit, after = null, signal = null } = {},
  ) {
    const params = new URLSearchParams({ [WorldsApi.Entries.LimitParam]: String(limit) });
    if (typeof after === 'string' && after.length > 0) {
      params.set(WorldsApi.Entries.AfterParam, after);
    }
    return await this.#requestJson(
      'GET',
      `${this.#entriesPath(campaignId, characterId)}/${encodeURIComponent(entryId)}/${WorldsApi.Entries.History}?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string | null} [updatedAt]
   * @returns {string}
   */
  characterAvatarUrl(campaignId, characterId, updatedAt = null) {
    return this.#versionedUrl(this.#avatarPath(campaignId, characterId), updatedAt);
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{mimeType: string, dataBase64: string, prompt?: string}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{character: object}>}
   * @throws {Error}
   */
  async saveCharacterAvatar(campaignId, characterId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#Avatar.MethodPut,
      this.#avatarPath(campaignId, characterId),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{character: object}>}
   * @throws {Error}
   */
  async deleteCharacterAvatar(campaignId, characterId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#Avatar.MethodDelete,
      this.#avatarPath(campaignId, characterId),
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{model: string, prompt: string}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{mimeType: string, dataBase64: string, model: string, prompt: string, usage: object}>}
   * @throws {Error}
   */
  async generateCharacterAvatar(campaignId, characterId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#Avatar.MethodPost,
      `${this.#avatarPath(campaignId, characterId)}/${WorldsApi.#Avatar.GenerateSegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{scenePrompt: string, styleSuffix: string, suggestedReferenceCharacterIds: Array<string>, availableReferences: Array<{id: string, name: string, avatarUpdatedAt: string | null}>, previousSceneImage: object | null, promptModel: string, usage: object}>}
   * @throws {Error}
   */
  async draftSceneImagePrompt(campaignId, payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#SceneImages.MethodPost,
      `${this.#sceneImagesPath(campaignId)}/${WorldsApi.#SceneImages.DraftSegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{mimeType: string, dataBase64: string, byteLength: number, model: string, finalPrompt: string, appliedReferenceCharacterIds: Array<string>, usedPreviousSceneImageId: string | null, referencesSkippedReason: string | null, modelCapabilityUnknown: boolean, usage: object}>}
   * @throws {Error}
   */
  async renderSceneImage(campaignId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#SceneImages.MethodPost,
      `${this.#sceneImagesPath(campaignId)}/${WorldsApi.#SceneImages.RenderSegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{sceneImage: object}>}
   * @throws {Error}
   */
  async createSceneImage(campaignId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#SceneImages.MethodPost,
      this.#sceneImagesPath(campaignId),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} imageId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{sceneImage: object}>}
   * @throws {Error}
   */
  async updateSceneImage(campaignId, imageId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#SceneImages.MethodPut,
      this.#sceneImagesPath(campaignId, imageId),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} imageId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean, id: string}>}
   * @throws {Error}
   */
  async deleteSceneImage(campaignId, imageId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#SceneImages.MethodDelete,
      this.#sceneImagesPath(campaignId, imageId),
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{limit?: number, beforeId?: string | null, sceneNumber?: number | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listSceneImages(
    campaignId,
    {
      limit = WorldsApi.#SceneImages.DefaultLimit,
      beforeId = null,
      sceneNumber = null,
      signal = null,
    } = {},
  ) {
    const params = new URLSearchParams({
      [WorldsApi.#SceneImages.LimitParam]: String(limit),
    });
    if (typeof beforeId === WorldsApi.#SceneImages.StringType && beforeId.trim().length > WorldsApi.#SceneImages.Zero) {
      params.set(WorldsApi.#SceneImages.BeforeIdParam, beforeId.trim());
    }
    if (sceneNumber !== null && sceneNumber !== undefined) {
      params.set(WorldsApi.#SceneImages.SceneNumberParam, String(sceneNumber));
    }
    return await this.#requestJson(
      WorldsApi.#SceneImages.MethodGet,
      `${this.#sceneImagesPath(campaignId)}?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} imageId
   * @param {string | null} [updatedAt]
   * @returns {string}
   */
  sceneImageFileUrl(campaignId, imageId, updatedAt = null) {
    return this.#versionedUrl(
      `${this.#sceneImagesPath(campaignId, imageId)}/${WorldsApi.#SceneImages.FileSegment}`,
      updatedAt,
    );
  }

  /**
   * @param {string} campaignId
   * @param {string | null} [imageId]
   * @returns {string}
   */
  #sceneImagesPath(campaignId, imageId = null) {
    const basePath = `/api/campaigns/${encodeURIComponent(campaignId)}/${WorldsApi.#SceneImages.Segment}`;
    return imageId === null ? basePath : `${basePath}/${encodeURIComponent(imageId)}`;
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {string}
   */
  #avatarPath(campaignId, characterId) {
    return `/api/campaigns/${encodeURIComponent(campaignId)}/characters/${encodeURIComponent(characterId)}/${WorldsApi.#Avatar.Segment}`;
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {string}
   */
  #entriesPath(campaignId, characterId) {
    return `/api/campaigns/${encodeURIComponent(campaignId)}/characters/${encodeURIComponent(characterId)}/${WorldsApi.Entries.Segment}`;
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{covered: number, pending: number, needsReview: number, running: boolean, modelConfigured: boolean, lastRound: object | null}>}
   * @throws {Error}
   */
  async getBrainStatus(campaignId, { signal = null } = {}) {
    return await this.#requestJson('GET', this.#brainPath(campaignId), { signal });
  }

  /**
   * @param {string} campaignId
   * @param {{limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listBrainCharacters(
    campaignId,
    { limit = WorldsApi.Brain.DefaultLimit, after = null, signal = null } = {},
  ) {
    const params = new URLSearchParams({ [WorldsApi.Brain.LimitParam]: String(limit) });
    if (typeof after === 'string' && after.length > 0) {
      params.set(WorldsApi.Brain.AfterParam, after);
    }
    return await this.#requestJson(
      'GET',
      `${this.#brainPath(campaignId)}/${WorldsApi.Brain.Characters}?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listBrainSummaries(
    campaignId,
    characterId,
    { limit = WorldsApi.Brain.DefaultLimit, after = null, signal = null } = {},
  ) {
    const params = new URLSearchParams({ [WorldsApi.Brain.LimitParam]: String(limit) });
    if (typeof after === 'string' && after.length > 0) {
      params.set(WorldsApi.Brain.AfterParam, after);
    }
    return await this.#requestJson(
      'GET',
      `${this.#brainPath(campaignId)}/${WorldsApi.Brain.Characters}/${encodeURIComponent(characterId)}/${WorldsApi.Brain.Summaries}?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listBrainProposals(
    campaignId,
    { limit = WorldsApi.Brain.DefaultLimit, after = null, signal = null } = {},
  ) {
    const params = new URLSearchParams({ [WorldsApi.Brain.LimitParam]: String(limit) });
    if (typeof after === 'string' && after.length > 0) {
      params.set(WorldsApi.Brain.AfterParam, after);
    }
    return await this.#requestJson(
      'GET',
      `${this.#brainPath(campaignId)}/${WorldsApi.Brain.Proposals}?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} proposalId
   * @param {{text?: string, bond?: string, temperature?: string}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{proposal: object, entry: object | null, relationship?: object | null}>}
   * @throws {Error}
   */
  async acceptBrainProposal(campaignId, proposalId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      'POST',
      `${this.#brainPath(campaignId)}/${WorldsApi.Brain.Proposals}/${encodeURIComponent(proposalId)}/${WorldsApi.Brain.Accept}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} proposalId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async dropBrainProposal(campaignId, proposalId, { signal = null } = {}) {
    return await this.#requestJson(
      'POST',
      `${this.#brainPath(campaignId)}/${WorldsApi.Brain.Proposals}/${encodeURIComponent(proposalId)}/${WorldsApi.Brain.Drop}`,
      { body: {}, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{proposalIds: Array<string>}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{accepted: number, skipped: number}>}
   * @throws {Error}
   */
  async acceptAllBrainProposals(campaignId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      'POST',
      `${this.#brainPath(campaignId)}/${WorldsApi.Brain.Proposals}/${WorldsApi.Brain.AcceptAll}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listBrainReview(
    campaignId,
    { limit = WorldsApi.Brain.DefaultLimit, after = null, signal = null } = {},
  ) {
    const params = new URLSearchParams({ [WorldsApi.Brain.LimitParam]: String(limit) });
    if (typeof after === 'string' && after.length > 0) {
      params.set(WorldsApi.Brain.AfterParam, after);
    }
    return await this.#requestJson(
      'GET',
      `${this.#brainPath(campaignId)}/${WorldsApi.Brain.Review}?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{characterIds?: Array<string>}} payload
   * @param {{onEvent: (payload: {event: string, data: unknown}) => void | Promise<void>, signal?: AbortSignal | null}} options
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async runBrainRound(campaignId, payload, { onEvent, signal = null } = {}) {
    await this.#openSse('POST', `${this.#brainPath(campaignId)}/${WorldsApi.Brain.Rounds}`, {
      body: payload,
      onEvent,
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @returns {string}
   */
  #brainPath(campaignId) {
    return `/api/campaigns/${encodeURIComponent(campaignId)}/${WorldsApi.Brain.Segment}`;
  }

  /**
   * @param {string} campaignId
   * @param {{limit?: number, beforeSeq?: number | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: number | null}>}
   * @throws {Error}
   */
  async listTurns(campaignId, { limit = 50, beforeSeq = null, signal = null } = {}) {
    const params = new URLSearchParams({ limit: String(limit) });
    if (Number.isInteger(beforeSeq) && beforeSeq > 0) {
      params.set('beforeSeq', String(beforeSeq));
    }
    return await this.#requestJson(
      'GET',
      `/api/campaigns/${encodeURIComponent(campaignId)}/turns?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} text
   * @param {{flashbackDraft?: object | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{mode: 'normal' | 'narrator' | 'encounter', beats: Array<{kind: string, speakerName: string, characterId: string | null, text: string}>}>}
   * @throws {TypeError | Error}
   */
  async previewTurn(campaignId, text, options = {}) {
    const cfg = WorldsApi.#OptionValidation;
    this.#assertPlainOptions(options, cfg.FlashbackDraftKeys, cfg.PreviewTurnContext);
    const { flashbackDraft = null, signal = null } = options;
    const body = flashbackDraft === null ? { text } : { text, flashbackDraft };
    return await this.#requestJson(
      WorldsApi.#Turn.MethodPost,
      `${WorldsApi.#Turn.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#Turn.PreviewPathSuffix}`,
      {
        body,
        signal,
      },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{text: string, mode?: 'normal' | 'narrator' | 'encounter', oocNudge?: string | null, continueScene?: boolean, includePlayer?: boolean}} payload
   * @param {{onEvent: (payload: {event: string, data: unknown}) => void | Promise<void>, signal?: AbortSignal | null}} [options]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async runTurn(
    campaignId,
    { text, mode = WorldsApi.#Turn.DefaultMode, oocNudge = null, continueScene = false, includePlayer = false },
    { onEvent, signal = null } = {},
  ) {
    const body = continueScene === true
      ? { text, mode, oocNudge, continueScene: true, includePlayer: Boolean(includePlayer) }
      : { text, mode, oocNudge };
    await this.#openSse(
      WorldsApi.#Turn.MethodPost,
      `${WorldsApi.#Turn.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#Turn.PathSuffix}`,
      {
        body,
        onEvent,
        signal,
      },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{onEvent: (payload: {event: string, data: unknown}) => void | Promise<void>, signal?: AbortSignal | null}} options
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async regenerateLastTurn(campaignId, { onEvent, signal = null } = {}) {
    await this.#openSse('POST', `/api/campaigns/${encodeURIComponent(campaignId)}/turns/regenerate`, {
      onEvent,
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} beatId
   * @param {{onEvent: (payload: {event: string, data: unknown}) => void | Promise<void>, signal?: AbortSignal | null}} [options]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async regenerateBeat(campaignId, beatId, { onEvent, signal = null } = {}) {
    const config = WorldsApi.BeatRegenerate;
    const path = `${config.CampaignsPrefix}${encodeURIComponent(campaignId)}${config.TurnsLatestBeatsInfix}${encodeURIComponent(beatId)}${config.RegenerateSuffix}`;
    await this.#openSse(config.MethodPost, path, {
      onEvent,
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} turnId
   * @param {{text: string, beatId?: string | null}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{turn: object, fixedFindings: Array<object>}>}
   * @throws {Error}
   */
  async editTurn(campaignId, turnId, { text, beatId = null }, { signal = null } = {}) {
    const body = beatId !== null ? { text, beatId } : { text };
    return await this.#requestJson(
      'PATCH',
      `/api/campaigns/${encodeURIComponent(campaignId)}/turns/${encodeURIComponent(turnId)}`,
      { body, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{pending: boolean, lastCompletedSeq: number, lastError: string | null}>}
   * @throws {Error}
   */
  async getBookkeepingStatus(campaignId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#Bookkeeping.MethodGet,
      `${WorldsApi.#Bookkeeping.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#Bookkeeping.PathSuffix}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deletedUserTurnId: string, deletedAssistantTurnId: string, deletedSeqs: [number, number], restoredSceneState: object, restoredEncounterNpcs?: Array<object> | null, restoredHooks?: Array<object> | null}>}
   * @throws {Error}
   */
  async deleteLastTurnPair(campaignId, { signal = null } = {}) {
    return await this.#requestJson(
      'DELETE',
      `/api/campaigns/${encodeURIComponent(campaignId)}/turns/last`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{section?: string, query?: string, limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{section: string, items: Array<object>, total: number, nextCursor: string | null, dirty: boolean, lastTurnSeq: number, turnsSinceScribe: number, counts: Record<string, number>}>}
   * @throws {Error}
   */
  async getMemory(campaignId, { section = 'subjects', query = '', limit = 25, after = null, signal = null } = {}) {
    const params = new URLSearchParams({
      section,
      query,
      limit: String(limit),
    });
    if (typeof after === 'string' && after.length > 0) {
      params.set('after', after);
    }
    return await this.#requestJson(
      'GET',
      `/api/campaigns/${encodeURIComponent(campaignId)}/memory?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{updated: boolean, lastTurnSeq: number, scenesAdded: number, operationsAdded: number, dirty: boolean}>}
   * @throws {Error}
   */
  async updateMemory(campaignId, { signal = null } = {}) {
    return await this.#requestJson('POST', `/api/campaigns/${encodeURIComponent(campaignId)}/memory/update`, {
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {{sceneNumber?: number | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{ran: boolean, sceneNumber: number | null, operationsAdded: number, threadsClosed: number, threadsOpened: number, factsEnded: number, skippedReason: string | null}>}
   * @throws {Error}
   */
  async runBookPass(campaignId, { sceneNumber = null, signal = null } = {}) {
    const body = sceneNumber !== null ? { sceneNumber } : {};
    return await this.#requestJson(
      WorldsApi.#BookPass.MethodPost,
      `${WorldsApi.#BookPass.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#BookPass.PathSuffix}`,
      {
        body,
        signal,
      },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} instruction
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{operations: Array<object>, refused: Array<unknown>, changes: Array<string>}>}
   * @throws {Error}
   */
  async tellPreview(campaignId, instruction, { signal = null } = {}) {
    return await this.#requestJson('POST', `/api/campaigns/${encodeURIComponent(campaignId)}/memory/tell`, {
      body: { action: 'preview', instruction },
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {Array<object>} operations
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{state: object, changes: Array<string>}>}
   * @throws {Error}
   */
  async tellCommit(campaignId, operations, { signal = null } = {}) {
    return await this.#requestJson('POST', `/api/campaigns/${encodeURIComponent(campaignId)}/memory/tell`, {
      body: { action: 'commit', operations },
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {{factId: string, knowerSubjectIds: ReadonlyArray<string>}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{ok: boolean, factId: string, knowers: Array<string>, book: {revision: number, factId: string, knowers: Array<string>, knownByLabels: Array<string>}}>}
   * @throws {Error}
   */
  async concealBookFact(campaignId, { factId, knowerSubjectIds }, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#BookConceal.MethodPost,
      `${WorldsApi.#BookConceal.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#BookConceal.PathSuffix}`,
      {
        body: { factId, knowerSubjectIds },
        signal,
      },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{excludeThreadIds?: Array<string>, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{suggestion: {threadId: string, threadTitle: string, text: string, sourceKind?: string} | null}>}
   * @throws {Error}
   */
  async museSuggest(campaignId, { excludeThreadIds = [], signal = null } = {}) {
    return await this.#requestJson('POST', `/api/campaigns/${encodeURIComponent(campaignId)}/memory/muse`, {
      body: { excludeThreadIds },
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {{flashbackDraft?: object | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{options: Array<{label: string, text: string}>}>}
   * @throws {TypeError | Error}
   */
  async museSuggestReplies(campaignId, options = {}) {
    const cfg = WorldsApi.#OptionValidation;
    this.#assertPlainOptions(options, cfg.FlashbackDraftKeys, cfg.MuseSuggestRepliesContext);
    const { flashbackDraft = null, signal = null } = options;
    const body = flashbackDraft === null ? {} : { flashbackDraft };
    return await this.#requestJson(
      WorldsApi.#Muse.MethodPost,
      `${WorldsApi.#Muse.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#Muse.RepliesPathSuffix}`,
      {
        body,
        signal,
      },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{question?: string, exchanges?: ReadonlyArray<{question: string, say: string, draft: string | null}>, currentDraft?: string | null, flashbackDraft?: object | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{say: string, draft: string | null}>}
   * @throws {TypeError | Error}
   */
  async museDiscuss(campaignId, options = {}) {
    const cfg = WorldsApi.#OptionValidation;
    this.#assertPlainOptions(options, cfg.MuseDiscussKeys, cfg.MuseDiscussContext);
    const {
      question = WorldsApi.#Muse.EmptyQuestion,
      exchanges = [],
      currentDraft = null,
      flashbackDraft = null,
      signal = null,
    } = options;
    const body = { question, exchanges };
    if (currentDraft !== null) {
      body.currentDraft = currentDraft;
    }
    if (flashbackDraft !== null) {
      body.flashbackDraft = flashbackDraft;
    }
    return await this.#requestJson(
      WorldsApi.#Muse.MethodPost,
      `${WorldsApi.#Muse.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#Muse.DiscussPathSuffix}`,
      {
        body,
        signal,
      },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{question?: string | null, quote?: {text: string, turnId?: string | null, beatId?: string | null, speakerName?: string | null} | null, includeSecrets?: boolean, exchanges?: ReadonlyArray<{question: string, quoteText: string | null, answer: string, includedSecrets: boolean}>, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{answer: string, includedSecrets: boolean, citations: Array<{seq: number, turnId: string}>}>}
   * @throws {TypeError | Error}
   */
  async museRemind(campaignId, options = {}) {
    const cfg = WorldsApi.#OptionValidation;
    this.#assertPlainOptions(options, cfg.MuseRemindKeys, cfg.MuseRemindContext);
    const {
      question = null,
      quote = null,
      includeSecrets = false,
      exchanges = [],
      signal = null,
    } = options;
    return await this.#requestJson(
      WorldsApi.#Muse.MethodPost,
      `${WorldsApi.#Muse.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#Muse.RemindPathSuffix}`,
      {
        body: {
          question,
          quote,
          includeSecrets,
          exchanges,
        },
        signal,
      },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{status?: string, limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listFindings(campaignId, { status = 'open', limit = 25, after = null, signal = null } = {}) {
    const params = new URLSearchParams({
      status,
      limit: String(limit),
    });
    if (typeof after === 'string' && after.length > 0) {
      params.set('after', after);
    }
    return await this.#requestJson(
      'GET',
      `/api/campaigns/${encodeURIComponent(campaignId)}/findings?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} findingId
   * @param {{action: 'ruled' | 'told' | 'dismissed', replacementText?: string | null}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async resolveFinding(campaignId, findingId, { action, replacementText = null }, { signal = null } = {}) {
    const body = replacementText !== null && replacementText !== undefined
      ? { action, replacementText }
      : { action };
    return await this.#requestJson(
      'POST',
      `/api/campaigns/${encodeURIComponent(campaignId)}/findings/${encodeURIComponent(findingId)}/resolve`,
      { body, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{dismissed: number}>}
   * @throws {Error}
   */
  async dismissAllFindings(campaignId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#Findings.MethodPost,
      `${WorldsApi.#Findings.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#Findings.PathSuffix}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{query?: string, category?: string | null, limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listGlossary(
    campaignId,
    { query = '', category = null, limit = WorldsApi.Glossary.DefaultLimit, after = null, signal = null } = {},
  ) {
    const params = new URLSearchParams({
      [WorldsApi.Glossary.LimitParam]: String(limit),
    });
    if (typeof query === 'string' && query.trim().length > 0) {
      params.set(WorldsApi.Glossary.QueryParam, query.trim());
    }
    if (typeof category === 'string' && category.trim().length > 0) {
      params.set(WorldsApi.Glossary.CategoryParam, category.trim());
    }
    if (typeof after === 'string' && after.length > 0) {
      params.set(WorldsApi.Glossary.AfterParam, after);
    }
    return await this.#requestJson(
      'GET',
      `${this.#glossaryPath(campaignId)}?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{term: string, category?: string, aliases?: Array<string>, definition: string, secretNotes?: string, alwaysActive?: boolean, worldDefaultHeading?: string | null}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async createGlossaryEntry(campaignId, payload, { signal = null } = {}) {
    return await this.#requestJson('POST', this.#glossaryPath(campaignId), {
      body: payload,
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} entryId
   * @param {Record<string, unknown> & {worldDefaultHeading?: string | null}} patch
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async updateGlossaryEntry(campaignId, entryId, patch, { signal = null } = {}) {
    return await this.#requestJson(
      'PATCH',
      `${this.#glossaryPath(campaignId)}/${encodeURIComponent(entryId)}`,
      { body: patch, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} entryId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean, id: string}>}
   * @throws {Error}
   */
  async deleteGlossaryEntry(campaignId, entryId, { signal = null } = {}) {
    return await this.#requestJson(
      'DELETE',
      `${this.#glossaryPath(campaignId)}/${encodeURIComponent(entryId)}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{worldDefault?: string, worldDefaultExplicit?: boolean, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{copied: number, updated: number, skippedWorldDefaultHeadings: string[], poolsCopied: number, campaign: object}>}
   * @throws {TypeError | RangeError | Error}
   */
  async copyWorldDefaults(campaignId, options = {}) {
    const cfg = WorldsApi.#OptionValidation;
    this.#assertPlainOptions(options, cfg.CopyWorldDefaultsKeys, cfg.CopyWorldDefaultsContext);
    const { worldDefault, worldDefaultExplicit, signal = null } = options;
    if (worldDefault !== undefined) {
      if (typeof worldDefault !== cfg.StringType) {
        throw new TypeError(cfg.WorldDefaultTypeError);
      }
      if (worldDefault.length === cfg.Zero) {
        throw new RangeError(cfg.WorldDefaultEmptyError);
      }
    }
    if (worldDefaultExplicit !== undefined && typeof worldDefaultExplicit !== cfg.BooleanType) {
      throw new TypeError(cfg.WorldDefaultExplicitTypeError);
    }
    const body = {};
    if (worldDefault !== undefined) {
      body.worldDefault = worldDefault;
    }
    if (worldDefaultExplicit !== undefined) {
      body.worldDefaultExplicit = worldDefaultExplicit;
    }
    return await this.#postCampaignAction(campaignId, WorldsApi.Protocol.WorldDefaults, signal, body);
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{removedTurnCount: number, keptOpening: boolean, rewrittenRelationshipCharacters: string[]}>}
   * @throws {Error}
   */
  async resetCampaign(campaignId, { signal = null } = {}) {
    return await this.#postCampaignAction(campaignId, WorldsApi.Protocol.Reset, signal);
  }

  /**
   * @param {string} campaignId
   * @param {string} segment
   * @param {AbortSignal | null} signal
   * @param {object} [body]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async #postCampaignAction(campaignId, segment, signal, body = {}) {
    const protocol = WorldsApi.Protocol;
    return await this.#requestJson(
      WorldsApi.Glossary.MethodPost,
      `${protocol.Root}/${protocol.CampaignsSegment}/${encodeURIComponent(campaignId)}/${segment}`,
      { body, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} entryId
   * @param {{variantKey?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async resetWorldDefaultEntry(campaignId, entryId, { variantKey = null, signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Glossary.MethodPost,
      `${this.#glossaryPath(campaignId)}/${encodeURIComponent(entryId)}/${WorldsApi.Glossary.ResetDefaultSegment}`,
      { body: variantKey === null ? {} : { variantKey }, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @returns {string}
   */
  #glossaryPath(campaignId) {
    return `/api/campaigns/${encodeURIComponent(campaignId)}/${WorldsApi.Glossary.Segment}`;
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>}>}
   * @throws {Error}
   */
  async listHooks(campaignId, { signal = null } = {}) {
    return await this.#requestJson(
      'GET',
      this.#hooksPath(campaignId),
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{text: string, status?: string, consequence?: string}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async createHook(campaignId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      'POST',
      this.#hooksPath(campaignId),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} hookId
   * @param {{text?: string, status?: string, consequence?: string}} patch
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async updateHook(campaignId, hookId, patch, { signal = null } = {}) {
    return await this.#requestJson(
      'PATCH',
      `${this.#hooksPath(campaignId)}/${encodeURIComponent(hookId)}`,
      { body: patch, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} hookId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean, id: string}>}
   * @throws {Error}
   */
  async deleteHook(campaignId, hookId, { signal = null } = {}) {
    return await this.#requestJson(
      'DELETE',
      `${this.#hooksPath(campaignId)}/${encodeURIComponent(hookId)}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @returns {string}
   */
  #hooksPath(campaignId) {
    return `/api/campaigns/${encodeURIComponent(campaignId)}/${WorldsApi.Hooks.Segment}`;
  }

  /**
   * @param {string} campaignId
   * @param {{active?: boolean | null, presence?: string | null, limit?: number, after?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listEncounterNpcs(
    campaignId,
    { active = null, presence = null, limit = WorldsApi.EncounterNpcs.DefaultLimit, after = null, signal = null } = {},
  ) {
    const params = new URLSearchParams({
      [WorldsApi.EncounterNpcs.LimitParam]: String(limit),
    });
    if (typeof presence === 'string' && presence.length > 0) {
      params.set(WorldsApi.EncounterNpcs.PresenceParam, presence);
    } else if (typeof active === 'boolean') {
      params.set(
        WorldsApi.EncounterNpcs.ActiveParam,
        active ? WorldsApi.EncounterNpcs.ActiveTrueValue : WorldsApi.EncounterNpcs.ActiveFalseValue,
      );
    }
    if (typeof after === 'string' && after.length > 0) {
      params.set(WorldsApi.EncounterNpcs.AfterParam, after);
    }
    return await this.#requestJson(
      'GET',
      `${this.#encounterNpcsPath(campaignId)}?${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async createEncounterNpc(campaignId, payload, { signal = null } = {}) {
    return await this.#requestJson('POST', this.#encounterNpcsPath(campaignId), {
      body: payload,
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} npcId
   * @param {Record<string, unknown>} patch
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async updateEncounterNpc(campaignId, npcId, patch, { signal = null } = {}) {
    return await this.#requestJson(
      'PATCH',
      `${this.#encounterNpcsPath(campaignId)}/${encodeURIComponent(npcId)}`,
      { body: patch, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} npcId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean, id: string}>}
   * @throws {Error}
   */
  async deleteEncounterNpc(campaignId, npcId, { signal = null } = {}) {
    return await this.#requestJson(
      'DELETE',
      `${this.#encounterNpcsPath(campaignId)}/${encodeURIComponent(npcId)}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @returns {string}
   */
  #encounterNpcsPath(campaignId) {
    return `/api/campaigns/${encodeURIComponent(campaignId)}/${WorldsApi.EncounterNpcs.Segment}`;
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async generateScenario(payload, { signal = null } = {}) {
    return await this.#requestJson('POST', this.#generatorPath(WorldsApi.Generator.Scenario), {
      body: payload,
      signal,
    });
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async generatePlayer(payload, { signal = null } = {}) {
    return await this.#requestJson('POST', this.#generatorPath(WorldsApi.Generator.Player), {
      body: payload,
      signal,
    });
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async generateCharacter(payload, { signal = null } = {}) {
    return await this.#requestJson('POST', this.#generatorPath(WorldsApi.Generator.Character), {
      body: payload,
      signal,
    });
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{fieldName: string, value: string}>}
   * @throws {Error}
   */
  async regenerateCharacterField(payload, { signal = null } = {}) {
    return await this.#requestJson('POST', this.#generatorPath(WorldsApi.Generator.CharacterField), {
      body: payload,
      signal,
    });
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async generateEncounterConfig(payload, { signal = null } = {}) {
    return await this.#requestJson('POST', this.#generatorPath(WorldsApi.Generator.EncounterConfig), {
      body: payload,
      signal,
    });
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<Array<object>>}
   * @throws {Error}
   */
  async generateGlossary(payload, { signal = null } = {}) {
    return await this.#requestJson('POST', this.#generatorPath(WorldsApi.Generator.Glossary), {
      body: payload,
      signal,
    });
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async generateOpening(payload, { signal = null } = {}) {
    return await this.#requestJson('POST', this.#generatorPath(WorldsApi.Generator.Opening), {
      body: payload,
      signal,
    });
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async generateCampaignEncounterConfig(campaignId, payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      'POST',
      this.#campaignGeneratorPath(campaignId, WorldsApi.Generator.EncounterConfig),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<Array<object>>}
   * @throws {Error}
   */
  async generateCampaignEncounterNpcs(campaignId, payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      'POST',
      this.#campaignGeneratorPath(campaignId, WorldsApi.Generator.EncounterNpcs),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<Array<object>>}
   * @throws {Error}
   */
  async generateCampaignGlossary(campaignId, payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      'POST',
      this.#campaignGeneratorPath(campaignId, WorldsApi.Generator.Glossary),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} action
   * @returns {string}
   */
  #generatorPath(action) {
    return `/api/${WorldsApi.Generator.Segment}/${action}`;
  }

  /**
   * @param {string} campaignId
   * @param {string} action
   * @returns {string}
   */
  #campaignGeneratorPath(campaignId, action) {
    return `/api/campaigns/${encodeURIComponent(campaignId)}/${WorldsApi.Generator.Segment}/${action}`;
  }

  /**
   * @param {{limit?: number, after?: string | null, q?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listWorldTemplates({
    limit = WorldsApi.Library.DefaultLimit,
    after = null,
    q: query = null,
    signal = null,
  } = {}) {
    const queryString = this.#buildLibraryQuery({ limit, after, query });
    return await this.#requestJson(
      WorldsApi.Library.MethodGet,
      `${this.#worldTemplatesPath()}?${queryString}`,
      { signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{template: object}>}
   * @throws {Error}
   */
  async getWorldTemplate(templateId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodGet,
      this.#worldTemplatesPath(templateId),
      { signal },
    );
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{template: object}>}
   * @throws {Error}
   */
  async createWorldTemplate(payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodPost,
      this.#worldTemplatesPath(),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{template: object}>}
   * @throws {Error}
   */
  async updateWorldTemplate(templateId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodPatch,
      this.#worldTemplatesPath(templateId),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean, id: string}>}
   * @throws {Error}
   */
  async deleteWorldTemplate(templateId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodDelete,
      this.#worldTemplatesPath(templateId),
      { signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {{name?: string}} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{template: object}>}
   * @throws {Error}
   */
  async duplicateWorldTemplate(templateId, payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodPost,
      `${this.#worldTemplatesPath(templateId)}/${WorldsApi.Library.DuplicateSegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {{variableValues?: Record<string, unknown>, selectedEntryIds?: ReadonlyArray<string> | null}} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{resolved: object}>}
   * @throws {Error}
   */
  async previewWorldTemplate(templateId, payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodPost,
      `${this.#worldTemplatesPath(templateId)}/${WorldsApi.Library.PreviewSegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {{builtinKey?: string | null, overwriteExisting?: boolean}} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{restoredIds: Array<string>, skippedKeys: Array<string>}>}
   * @throws {Error}
   */
  async restoreStarterWorldTemplates(payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodPost,
      `${this.#worldTemplatesPath()}/${WorldsApi.Library.RestoreStartersSegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{name: string, description?: string, tags?: ReadonlyArray<string>, includeEncounters?: boolean, includeRules?: boolean}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{template: object}>}
   * @throws {Error}
   */
  async saveCampaignAsWorldTemplate(campaignId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodPost,
      `${WorldsApi.Library.Root}/${WorldsApi.Library.CampaignsSegment}/${encodeURIComponent(campaignId)}/${WorldsApi.Library.SaveAsWorldTemplateSegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {{role?: string | null, limit?: number, after?: string | null, q?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listCharacterTemplates({
    role = null,
    limit = WorldsApi.Library.DefaultLimit,
    after = null,
    q: query = null,
    signal = null,
  } = {}) {
    const queryString = this.#buildLibraryQuery({ role, limit, after, query });
    return await this.#requestJson(
      WorldsApi.Library.MethodGet,
      `${this.#characterTemplatesPath()}?${queryString}`,
      { signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{characterTemplate: object}>}
   * @throws {Error}
   */
  async getCharacterTemplate(templateId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodGet,
      this.#characterTemplatesPath(templateId),
      { signal },
    );
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{characterTemplate: object}>}
   * @throws {Error}
   */
  async createCharacterTemplate(payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodPost,
      this.#characterTemplatesPath(),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{characterTemplate: object}>}
   * @throws {Error}
   */
  async updateCharacterTemplate(templateId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodPatch,
      this.#characterTemplatesPath(templateId),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean, id: string}>}
   * @throws {Error}
   */
  async deleteCharacterTemplate(templateId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodDelete,
      this.#characterTemplatesPath(templateId),
      { signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {{label?: string, role?: string}} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{characterTemplate: object}>}
   * @throws {Error}
   */
  async duplicateCharacterTemplate(templateId, payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodPost,
      `${this.#characterTemplatesPath(templateId)}/${WorldsApi.Library.DuplicateSegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {string | null} [updatedAt]
   * @returns {string}
   */
  characterTemplateAvatarUrl(templateId, updatedAt = null) {
    return this.#versionedUrl(this.#characterTemplateAvatarPath(templateId), updatedAt);
  }

  /**
   * @param {string} templateId
   * @param {{mimeType: string, dataBase64: string, prompt?: string}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{characterTemplate: object}>}
   * @throws {Error}
   */
  async putCharacterTemplateAvatar(templateId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#Avatar.MethodPut,
      this.#characterTemplateAvatarPath(templateId),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{characterTemplate: object}>}
   * @throws {Error}
   */
  async deleteCharacterTemplateAvatar(templateId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#Avatar.MethodDelete,
      this.#characterTemplateAvatarPath(templateId),
      { signal },
    );
  }

  /**
   * @param {string} templateId
   * @param {{model: string, prompt: string}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{mimeType: string, dataBase64: string, model: string, prompt: string, usage: object}>}
   * @throws {Error}
   */
  async generateCharacterTemplateAvatar(templateId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#Avatar.MethodPost,
      `${this.#characterTemplateAvatarPath(templateId)}/${WorldsApi.#Avatar.GenerateSegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{label?: string, role?: string | null}} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{characterTemplate: object}>}
   * @throws {Error}
   */
  async saveCharacterToLibrary(campaignId, characterId, payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Library.MethodPost,
      `${WorldsApi.Library.Root}/${WorldsApi.Library.CampaignsSegment}/${encodeURIComponent(campaignId)}/${WorldsApi.Library.CharactersSegment}/${encodeURIComponent(characterId)}/${WorldsApi.Library.SaveToLibrarySegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {{limit?: number, after?: string | null, q?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, nextCursor: string | null}>}
   * @throws {Error}
   */
  async listBuilderDrafts({
    limit = WorldsApi.Builder.DefaultLimit,
    after = null,
    q: query = null,
    signal = null,
  } = {}) {
    const queryString = this.#buildLibraryQuery({ limit, after, query });
    return await this.#requestJson(
      WorldsApi.Builder.MethodGet,
      `${this.#builderDraftsPath()}?${queryString}`,
      { signal },
    );
  }

  /**
   * @param {string} draftId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{draft: object}>}
   * @throws {Error}
   */
  async getBuilderDraft(draftId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Builder.MethodGet,
      this.#builderDraftsPath(draftId),
      { signal },
    );
  }

  /**
   * @param {Record<string, unknown>} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{draft: object}>}
   * @throws {Error}
   */
  async createBuilderDraft(payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Builder.MethodPost,
      this.#builderDraftsPath(),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} draftId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{draft: object}>}
   * @throws {Error}
   */
  async updateBuilderDraft(draftId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Builder.MethodPatch,
      this.#builderDraftsPath(draftId),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} draftId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean, id: string}>}
   * @throws {Error}
   */
  async deleteBuilderDraft(draftId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Builder.MethodDelete,
      this.#builderDraftsPath(draftId),
      { signal },
    );
  }

  /**
   * @param {string} draftId
   * @param {{title?: string}} [payload]
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{draft: object}>}
   * @throws {Error}
   */
  async duplicateBuilderDraft(draftId, payload = {}, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.Builder.MethodPost,
      `${this.#builderDraftsPath(draftId)}/${WorldsApi.Builder.DuplicateSegment}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} basePath
   * @param {string | null} [updatedAt]
   * @returns {string}
   */
  #versionedUrl(basePath, updatedAt = null) {
    if (typeof updatedAt === WorldsApi.#Avatar.StringType && updatedAt.trim().length > WorldsApi.#Avatar.Zero) {
      const params = new URLSearchParams({
        [WorldsApi.#Avatar.VersionParam]: updatedAt.trim(),
      });
      return `${basePath}?${params.toString()}`;
    }
    return basePath;
  }

  /**
   * @param {{role?: string | null, limit?: number, after?: string | null, query?: string | null}} [options]
   * @returns {string}
   */
  #buildLibraryQuery({
    role = null,
    limit = WorldsApi.Library.DefaultLimit,
    after = null,
    query = null,
  } = {}) {
    const params = new URLSearchParams({
      [WorldsApi.Library.LimitParam]: String(limit),
    });
    if (typeof role === WorldsApi.#Avatar.StringType && role.trim().length > WorldsApi.#Avatar.Zero) {
      params.set(WorldsApi.Library.RoleParam, role.trim());
    }
    if (typeof after === WorldsApi.#Avatar.StringType && after.length > WorldsApi.#Avatar.Zero) {
      params.set(WorldsApi.Library.AfterParam, after);
    }
    if (typeof query === WorldsApi.#Avatar.StringType && query.trim().length > WorldsApi.#Avatar.Zero) {
      params.set(WorldsApi.Library.QueryParam, query.trim());
    }
    return params.toString();
  }

  /**
   * @param {string | null} [templateId]
   * @returns {string}
   */
  #worldTemplatesPath(templateId = null) {
    const basePath = `${WorldsApi.Library.Root}/${WorldsApi.Library.Segment}/${WorldsApi.Library.WorldTemplatesSegment}`;
    return templateId === null ? basePath : `${basePath}/${encodeURIComponent(templateId)}`;
  }

  /**
   * @param {string | null} [templateId]
   * @returns {string}
   */
  #characterTemplatesPath(templateId = null) {
    const basePath = `${WorldsApi.Library.Root}/${WorldsApi.Library.Segment}/${WorldsApi.Library.CharactersSegment}`;
    return templateId === null ? basePath : `${basePath}/${encodeURIComponent(templateId)}`;
  }

  /**
   * @param {string} templateId
   * @returns {string}
   */
  #characterTemplateAvatarPath(templateId) {
    return `${this.#characterTemplatesPath(templateId)}/${WorldsApi.#Avatar.Segment}`;
  }

  /**
   * @param {string | null} [draftId]
   * @returns {string}
   */
  #builderDraftsPath(draftId = null) {
    const basePath = `${WorldsApi.Builder.Root}/${WorldsApi.Builder.Segment}/${WorldsApi.Builder.DraftsSegment}`;
    return draftId === null ? basePath : `${basePath}/${encodeURIComponent(draftId)}`;
  }

  /**
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{status: string, saved: boolean, message?: string}>}
   * @throws {Error}
   */
  async saveSync({ signal = null } = {}) {
    return await this.#requestJson('POST', '/api/sync/save', { signal });
  }

  /**
   * @param {string} campaignId
   * @param {{mode: string, povCharacterId?: string | null, eraLabel?: string, location: string, castIds?: Array<string>, initialNpcs?: Array<object>}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{campaign: object, encounterNpcs: Array<object>}>}
   * @throws {Error}
   */
  async startFlashback(campaignId, payload, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#Flashback.MethodPost,
      `${WorldsApi.#Flashback.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#Flashback.StartSuffix}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{campaign: object, encounterNpcs: Array<object>, exitTurn: object | null, knowledgeEntryIds: Array<string>, widenedFactCount: number}>}
   * @throws {Error}
   */
  async endFlashback(campaignId, { signal = null } = {}) {
    return await this.#requestJson(
      WorldsApi.#Flashback.MethodPost,
      `${WorldsApi.#Flashback.PathPrefix}${encodeURIComponent(campaignId)}${WorldsApi.#Flashback.EndSuffix}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{status?: string | null, holder?: string | null, holderKind?: string | null, holderRef?: string | null, query?: string | null, page?: number, pageSize?: number, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{items: Array<object>, total: number, page: number, pageSize: number}>}
   * @throws {Error}
   */
  async listItems(
    campaignId,
    {
      status = null,
      holder = null,
      holderKind = null,
      holderRef = null,
      query = null,
      page = WorldsApi.#WorldState.DefaultPage,
      pageSize = WorldsApi.#WorldState.DefaultPageSize,
      signal = null,
    } = {},
  ) {
    const cfg = WorldsApi.#WorldState;
    const params = new URLSearchParams({
      [cfg.ParamPage]: String(page),
      [cfg.ParamPageSize]: String(pageSize),
    });
    if (typeof status === cfg.StringType && status.trim().length > cfg.Zero) {
      params.set(cfg.ParamStatus, status.trim());
    }
    if (typeof holder === cfg.StringType && holder.trim().length > cfg.Zero) {
      params.set(cfg.ParamHolder, holder.trim());
    } else {
      if (typeof holderKind === cfg.StringType && holderKind.trim().length > cfg.Zero) {
        params.set(cfg.ParamHolderKind, holderKind.trim());
      }
      if (typeof holderRef === cfg.StringType && holderRef.trim().length > cfg.Zero) {
        params.set(cfg.ParamHolderRef, holderRef.trim());
      }
    }
    if (typeof query === cfg.StringType && query.trim().length > cfg.Zero) {
      params.set(cfg.ParamQuery, query.trim());
    }
    return await this.#requestJson(
      cfg.MethodGet,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.ItemsSuffix}${cfg.QueryMark}${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{item: object}>}
   * @throws {Error}
   */
  async createItem(campaignId, payload, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPost,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.ItemsSuffix}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} itemId
   * @param {Record<string, unknown>} patch
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{item: object, createdItems?: Array<object>}>}
   * @throws {Error}
   */
  async updateItem(campaignId, itemId, patch, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPatch,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.ItemsSuffix}${cfg.Slash}${encodeURIComponent(itemId)}`,
      { body: patch, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} itemId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean}>}
   * @throws {Error}
   */
  async deleteItem(campaignId, itemId, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodDelete,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.ItemsSuffix}${cfg.Slash}${encodeURIComponent(itemId)}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{query?: string | null, pactStatus?: string | null, fromKind?: string | null, fromRef?: string | null, includeFaded?: boolean | null, page?: number, pactPage?: number | null, pageSize?: number, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{relationships: Array<object>, relationshipsTotal: number, relationshipsRestructuredAt: string | null, pacts: Array<object>, pactsTotal: number, page: number, pactPage: number, pageSize: number}>}
   * @throws {Error}
   */
  async listRelationships(
    campaignId,
    {
      query = null,
      pactStatus = null,
      fromKind = null,
      fromRef = null,
      includeFaded = null,
      page = WorldsApi.#WorldState.DefaultPage,
      pactPage = null,
      pageSize = WorldsApi.#WorldState.DefaultPageSize,
      signal = null,
    } = {},
  ) {
    const cfg = WorldsApi.#WorldState;
    const params = new URLSearchParams({
      [cfg.ParamPage]: String(page),
      [cfg.ParamPageSize]: String(pageSize),
    });
    if (Number.isInteger(pactPage) && pactPage > cfg.Zero) {
      params.set(cfg.ParamPactPage, String(pactPage));
    }
    if (typeof pactStatus === cfg.StringType && pactStatus.trim().length > cfg.Zero) {
      params.set(cfg.ParamPactStatus, pactStatus.trim());
    }
    if (typeof fromKind === cfg.StringType && fromKind.trim().length > cfg.Zero) {
      params.set(cfg.ParamFromKind, fromKind.trim());
    }
    if (typeof fromRef === cfg.StringType && fromRef.trim().length > cfg.Zero) {
      params.set(cfg.ParamFromRef, fromRef.trim());
    }
    if (typeof includeFaded === cfg.BooleanType) {
      params.set(cfg.ParamIncludeFaded, includeFaded ? cfg.BooleanTrue : cfg.BooleanFalse);
    }
    if (typeof query === cfg.StringType && query.trim().length > cfg.Zero) {
      params.set(cfg.ParamQuery, query.trim());
    }
    return await this.#requestJson(
      cfg.MethodGet,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.RelationshipsSuffix}${cfg.QueryMark}${params.toString()}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{relationship: object}>}
   * @throws {Error}
   */
  async upsertRelationship(campaignId, payload, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPut,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.RelationshipsSuffix}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{relationship: object}>}
   * @throws {Error}
   */
  async updateRelationship(campaignId, relationshipId, payload, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPatch,
      this.#relationshipPath(campaignId, relationshipId),
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean}>}
   * @throws {Error}
   */
  async deleteRelationship(campaignId, relationshipId, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodDelete,
      this.#relationshipPath(campaignId, relationshipId),
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{facet: object}>}
   * @throws {Error}
   */
  async createRelationshipFacet(campaignId, relationshipId, payload, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPost,
      `${this.#relationshipPath(campaignId, relationshipId)}${cfg.FacetsSuffix}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {string} facetId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{facet: object}>}
   * @throws {Error}
   */
  async updateRelationshipFacet(campaignId, relationshipId, facetId, payload, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPatch,
      `${this.#relationshipPath(campaignId, relationshipId)}${cfg.FacetsSuffix}${cfg.Slash}${encodeURIComponent(facetId)}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {string} facetId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean}>}
   * @throws {Error}
   */
  async deleteRelationshipFacet(campaignId, relationshipId, facetId, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodDelete,
      `${this.#relationshipPath(campaignId, relationshipId)}${cfg.FacetsSuffix}${cfg.Slash}${encodeURIComponent(facetId)}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{milestone: object}>}
   * @throws {Error}
   */
  async createRelationshipMilestone(campaignId, relationshipId, payload, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPost,
      `${this.#relationshipPath(campaignId, relationshipId)}${cfg.MilestonesSuffix}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {string} milestoneId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{milestone: object}>}
   * @throws {Error}
   */
  async updateRelationshipMilestone(campaignId, relationshipId, milestoneId, payload, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPatch,
      `${this.#relationshipPath(campaignId, relationshipId)}${cfg.MilestonesSuffix}${cfg.Slash}${encodeURIComponent(milestoneId)}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {string} milestoneId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean}>}
   * @throws {Error}
   */
  async deleteRelationshipMilestone(campaignId, relationshipId, milestoneId, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodDelete,
      `${this.#relationshipPath(campaignId, relationshipId)}${cfg.MilestonesSuffix}${cfg.Slash}${encodeURIComponent(milestoneId)}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{pact: object}>}
   * @throws {Error}
   */
  async createPact(campaignId, payload, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPost,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.PactsSuffix}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} pactId
   * @param {Record<string, unknown>} patch
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{pact: object}>}
   * @throws {Error}
   */
  async updatePact(campaignId, pactId, patch, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPatch,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.PactsSuffix}${cfg.Slash}${encodeURIComponent(pactId)}`,
      { body: patch, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} pactId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{deleted: boolean}>}
   * @throws {Error}
   */
  async deletePact(campaignId, pactId, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodDelete,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.PactsSuffix}${cfg.Slash}${encodeURIComponent(pactId)}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{preview: object}>}
   * @throws {Error}
   */
  async previewWorldStateMigration(campaignId, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPost,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.MigratePreviewSuffix}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{onProgress?: ((progress: object) => void | Promise<void>) | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{preview: object}>}
   * @throws {TypeError | Error}
   */
  async previewWorldStateMigrationStream(campaignId, options = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#previewWorldStateStream(
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.MigratePreviewSuffix}`,
      options,
      cfg.PreviewMigrationStreamContext,
      cfg.UnexpectedStreamEnd,
    );
  }

  /**
   * @param {string} campaignId
   * @param {{items: Array<object>, relationships: Array<object>, pacts: Array<object>, retiredFactIds: Array<string>}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{result: object, campaign: object}>}
   * @throws {Error}
   */
  async applyWorldStateMigration(campaignId, payload, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPost,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.MigrateApplySuffix}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{dismissed: boolean, campaign: object}>}
   * @throws {Error}
   */
  async dismissWorldStateMigration(campaignId, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPost,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.MigrateDismissSuffix}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{onProgress?: ((progress: object) => void | Promise<void>) | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<{preview: object}>}
   * @throws {TypeError | Error}
   */
  async previewRelationshipRestructureStream(campaignId, options = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#previewWorldStateStream(
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.RestructurePreviewSuffix}`,
      options,
      cfg.PreviewRestructureStreamContext,
      cfg.UnexpectedRestructureStreamEnd,
    );
  }

  /**
   * @param {string} campaignId
   * @param {{pairs: Array<object>}} payload
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{result: object, campaign: object}>}
   * @throws {Error}
   */
  async applyRelationshipRestructure(campaignId, payload, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPost,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.RestructureApplySuffix}`,
      { body: payload, signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{dismissed: boolean, campaign: object}>}
   * @throws {Error}
   */
  async dismissRelationshipRestructure(campaignId, { signal = null } = {}) {
    const cfg = WorldsApi.#WorldState;
    return await this.#requestJson(
      cfg.MethodPost,
      `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.RestructureDismissSuffix}`,
      { signal },
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @returns {string}
   */
  #relationshipPath(campaignId, relationshipId) {
    const cfg = WorldsApi.#WorldState;
    return `${cfg.PathPrefix}${encodeURIComponent(campaignId)}${cfg.RelationshipsSuffix}${cfg.Slash}${encodeURIComponent(relationshipId)}`;
  }

  /**
   * @param {string} routePath
   * @param {{onProgress?: ((progress: object) => void | Promise<void>) | null, signal?: AbortSignal | null}} options
   * @param {string} contextLabel
   * @param {string} unexpectedEndMessage
   * @returns {Promise<{preview: object}>}
   * @throws {TypeError | Error}
   */
  async #previewWorldStateStream(routePath, options, contextLabel, unexpectedEndMessage) {
    const cfg = WorldsApi.#WorldState;
    this.#assertPlainOptions(options, cfg.AllowedPreviewStreamKeys, contextLabel);
    const { onProgress = null, signal = null } = options;
    if (onProgress !== null && typeof onProgress !== cfg.FunctionType) {
      throw new TypeError(cfg.InvalidOnProgress);
    }
    if (
      signal !== null &&
      (typeof signal !== cfg.ObjectType || typeof signal.aborted !== cfg.BooleanType)
    ) {
      throw new TypeError(cfg.InvalidSignal);
    }

    let donePayload = null;
    await this.#openSse(
      cfg.MethodPost,
      routePath,
      {
        body: {},
        extraHeaders: {
          [cfg.AcceptHeader]: cfg.EventStreamMime,
        },
        signal,
        /**
         * @param {{event: string, data: unknown}} sseMessage
         * @returns {Promise<void>}
         */
        onEvent: async ({ event, data }) => {
          if (event === cfg.SseEventProgress) {
            if (onProgress !== null) {
              await onProgress(data);
            }
          } else if (event === cfg.SseEventDone) {
            donePayload = data;
          }
        },
      },
    );
    if (
      donePayload === null ||
      typeof donePayload !== cfg.ObjectType ||
      donePayload.preview === null ||
      typeof donePayload.preview !== cfg.ObjectType
    ) {
      throw new Error(unexpectedEndMessage);
    }
    return { preview: donePayload.preview };
  }

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} contextLabel
   * @returns {void}
   * @throws {TypeError}
   */
  #assertPlainOptions(options, allowedKeys, contextLabel) {
    const cfg = WorldsApi.#OptionValidation;
    if (
      options === null ||
      typeof options !== cfg.ObjectType ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError(`${cfg.OptionsObjectPrefix}${contextLabel}.`);
    }
    const allowedSet = new Set(allowedKeys);
    for (const optionKey of Reflect.ownKeys(options)) {
      if (typeof optionKey === cfg.SymbolType) {
        throw new TypeError(`${cfg.SymbolOptionKeyPrefix}${contextLabel}.`);
      }
      if (!allowedSet.has(optionKey)) {
        throw new TypeError(`${cfg.UnknownOptionKeyPrefix}${contextLabel}${cfg.ColonSpace}${optionKey}`);
      }
    }
  }

  /**
   * @param {string} method
   * @param {string} routePath
   * @param {{body?: unknown, signal?: AbortSignal | null}} [options]
   * @returns {Promise<unknown>}
   * @throws {Error}
   */
  async #requestJson(method, routePath, { body, signal = null } = {}) {
    const hasBody = body !== undefined;
    const init = {
      method,
      headers: this.#buildHeaders(method, hasBody),
    };
    if (hasBody) {
      init.body = JSON.stringify(body);
    }
    if (signal !== null && signal !== undefined) {
      init.signal = signal;
    }

    const response = await this.#fetchImpl(this.#buildUrl(routePath), init);
    if (!response.ok) {
      await this.#throwResponseError(response);
    }
    return await response.json();
  }

  /**
   * @param {string} method
   * @param {string} routePath
   * @param {{body?: unknown, extraHeaders?: Record<string, string>, onEvent: (payload: {event: string, data: unknown}) => void | Promise<void>, signal?: AbortSignal | null}} options
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #openSse(method, routePath, { body, extraHeaders = {}, onEvent, signal = null }) {
    const hasBody = body !== undefined;
    const init = {
      method,
      headers: {
        ...this.#buildHeaders(method, hasBody),
        ...extraHeaders,
      },
    };
    if (hasBody) {
      init.body = JSON.stringify(body);
    }
    if (signal !== null && signal !== undefined) {
      init.signal = signal;
    }

    const response = await this.#fetchImpl(this.#buildUrl(routePath), init);
    if (!response.ok) {
      await this.#throwResponseError(response);
    }
    await WorldsApi.consumeSseStream(response, { onEvent, signal });
  }

  /**
   * @param {string} routePath
   * @returns {string}
   */
  #buildUrl(routePath) {
    return `${this.#baseUrl}${routePath}`;
  }

  /**
   * @param {string} method
   * @param {boolean} hasBody
   * @returns {Record<string, string>}
   * @throws {Error}
   */
  #buildHeaders(method, hasBody) {
    const headers = {};
    if (hasBody) {
      headers['Content-Type'] = 'application/json';
    }
    if (method !== 'GET' && method !== 'HEAD') {
      let token = this.#csrfToken;
      if ((typeof token !== 'string' || token.length === 0) && this.#documentRef !== null) {
        const metaElement = this.#documentRef.querySelector('meta[name="worlds-csrf"]');
        token = metaElement?.getAttribute('content') ?? null;
        if (typeof token === 'string' && token.length > 0 && token !== '__CSRF_TOKEN__') {
          this.#csrfToken = token;
        }
      }
      if (typeof token !== 'string' || token.trim().length === 0 || token === '__CSRF_TOKEN__') {
        throw new Error('Missing CSRF token. Reload the page to continue.');
      }
      headers['X-Worlds-CSRF'] = token;
    }
    return headers;
  }

  /**
   * @param {Response} response
   * @returns {Promise<never>}
   * @throws {Error}
   */
  async #throwResponseError(response) {
    let payload = null;
    let message = `Request failed with status ${response.status}.`;
    try {
      const rawText = await response.text();
      if (rawText.trim().length > 0) {
        try {
          payload = JSON.parse(rawText);
          if (payload !== null && typeof payload === 'object') {
            if (typeof payload.error === 'string' && payload.error.trim().length > 0) {
              message = payload.error;
            } else if (typeof payload.message === 'string' && payload.message.trim().length > 0) {
              message = payload.message;
            }
          }
        } catch {
          message = rawText.trim();
        }
      }
    } catch (readError) {
      if (readError instanceof Error && readError.name === 'AbortError') {
        throw readError;
      }
    }
    const requestError = new Error(message);
    requestError.statusCode = response.status;
    requestError.payload = payload;
    throw requestError;
  }
}
