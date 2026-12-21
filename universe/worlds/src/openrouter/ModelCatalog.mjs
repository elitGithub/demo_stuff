import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { ImageProviderOptionKey } from '../store/enums/ImageProviderOptionKey.mjs';
import { ModelAvailability } from './ModelAvailability.mjs';

export class ModelCatalog {
  static Settings = Object.freeze({
    AbortMessage: 'Model catalog request aborted.',
    NonChatVariantTags: Object.freeze(['batch']),
    NonChatCheckedAtFallback: 'not a chat model',
    Slash: '/',
    Colon: ':',
    DoubleDot: '..',
    NotFoundIndex: -1,
    FirstVariantIndex: 1,
    NextCharOffset: 1,
    Zero: 0,
    One: 1,
    Thousand: 1000,
    DefaultCacheTtlMs: 14_400_000,
    DefaultTimeoutMs: 10_000,
    StringType: 'string',
    BooleanType: 'boolean',
    FunctionType: 'function',
    ObjectType: 'object',
    NumberType: 'number',
    ModalityText: 'text',
    ModalityImage: 'image',
    DefaultOutputModalities: Object.freeze(['text']),
    DefaultImageOutputModalities: Object.freeze(['image']),
    DefaultInputModalities: Object.freeze(['text']),
    RasterOutputFormats: Object.freeze(['png', 'jpeg', 'webp']),
    AllowedProtocols: Object.freeze(['http:', 'https:']),
    DefaultCatalogFileName: 'recommended-models.json',
    DefaultApiUrl: 'https://openrouter.ai/api/v1/models',
    DefaultImagesApiUrl: 'https://openrouter.ai/api/v1/images/models',
    DefaultEndpointsPrefix: 'https://openrouter.ai/api/v1/models/',
    DefaultImageEndpointsPrefix: 'https://openrouter.ai/api/v1/images/models/',
    DefaultEndpointsSuffix: '/endpoints',
    AllowedConstructorKeys: Object.freeze([
      'catalogPath',
      'cachePath',
      'fetchImpl',
      'apiUrl',
      'imagesApiUrl',
      'endpointsUrlFor',
      'imageEndpointsUrlFor',
      'configuredIdsProvider',
      'cacheTtlMs',
      'timeoutMs',
      'nowProvider',
    ]),
    OptionApiUrl: 'apiUrl',
    OptionImagesApiUrl: 'imagesApiUrl',
    CatalogLabelGeneral: 'OpenRouter models catalog',
    CatalogLabelImages: 'OpenRouter image models catalog',
    ResponseFormatParam: 'response_format',
    StructuredOutputsParam: 'structured_outputs',
    Space: ' ',
    NullChar: '\0',
    ControlCharPattern: /[\r\n\0]/,
    Utf8: 'utf8',
    EnoentCode: 'ENOENT',
    OptionsPlainObjectMessage: 'ModelCatalog options must be a plain object.',
    InvalidCatalogPathMessage: 'catalogPath must be a non-empty string.',
    InvalidCachePathTypeMessage: 'cachePath must be null or a string.',
    InvalidCachePathRangeMessage: 'cachePath must be a non-empty string without NUL characters.',
    InvalidFetchImplMessage: 'fetchImpl must be a function.',
    InvalidEndpointsUrlForMessage: 'endpointsUrlFor must be a function.',
    InvalidImageEndpointsUrlForMessage: 'imageEndpointsUrlFor must be a function.',
    InvalidConfiguredIdsProviderMessage: 'configuredIdsProvider must be a function.',
    InvalidCacheTtlMsMessage: 'cacheTtlMs must be a non-negative integer.',
    InvalidTimeoutMsMessage: 'timeoutMs must be a positive integer.',
    InvalidNowProviderMessage: 'nowProvider must be a function.',
    InvalidCatalogJsonObjectMessage: 'Recommended models catalog must be a JSON object.',
    InvalidCatalogDefaultSlotsMessage: 'Recommended models catalog must define defaultSlots object.',
    InvalidConfiguredIdsReturnMessage: 'configuredIdsProvider must return an array.',
    CachedCatalogSuffix: ' Showing cached OpenRouter catalog.',
    /**
     * @param {string} keyName
     * @returns {string}
     */
    unknownOptionKeyMessage(keyName) {
      return `Unsupported ModelCatalog option: ${keyName}`;
    },
    /**
     * @param {string} optionName
     * @returns {string}
     */
    invalidUrlMessage(optionName) {
      return `${optionName} must be a non-empty string.`;
    },
    /**
     * @param {string} optionName
     * @param {string} urlValue
     * @returns {string}
     */
    invalidUrlProtocolMessage(optionName, urlValue) {
      return `${optionName} must use http or https protocol: ${urlValue}`;
    },
    /**
     * @param {string} catalogLabel
     * @returns {string}
     */
    listTimeoutMessage(catalogLabel) {
      return `Timed out fetching ${catalogLabel}.`;
    },
    /**
     * @param {string} catalogLabel
     * @param {string} detail
     * @returns {string}
     */
    listNetworkMessage(catalogLabel, detail) {
      return `Failed to fetch ${catalogLabel}: ${detail}`;
    },
    /**
     * @param {string} catalogLabel
     * @returns {string}
     */
    listMalformedMessage(catalogLabel) {
      return `${catalogLabel} returned malformed JSON.`;
    },
    /**
     * @param {string} catalogLabel
     * @param {number | null} status
     * @returns {string}
     */
    listHttpStatusMessage(catalogLabel, status) {
      return `${catalogLabel} returned HTTP ${status}.`;
    },
    /**
     * @param {string} catalogLabel
     * @returns {string}
     */
    listMissingDataMessage(catalogLabel) {
      return `${catalogLabel} response is missing data array.`;
    },
    /**
     * @param {number} uncheckedCount
     * @param {number} totalChecked
     * @param {string | null} firstReason
     * @returns {string}
     */
    uncheckedModelsWarning(uncheckedCount, totalChecked, firstReason) {
      return `${uncheckedCount} of ${totalChecked} models could not be checked (first reason: ${firstReason}); they are left out until the next refresh.`;
    },
    /**
     * @param {string} writeMessage
     * @returns {string}
     */
    cacheWriteWarning(writeMessage) {
      return `Loaded live OpenRouter models, but failed to update local cache: ${writeMessage}`;
    },
    /**
     * @param {number} timeoutSeconds
     * @returns {string}
     */
    providerTimeoutReason(timeoutSeconds) {
      return `timed out after ${timeoutSeconds} seconds`;
    },
    /**
     * @param {string} detail
     * @returns {string}
     */
    providerNetworkReason(detail) {
      return `network error: ${detail}`;
    },
    /**
     * @param {number | null} status
     * @returns {string}
     */
    providerHttpReason(status) {
      return `HTTP ${status}`;
    },
    /**
     * @param {string} slotKey
     * @returns {string}
     */
    requiredSlotMessage(slotKey) {
      return `defaultSlots.${slotKey} must be a non-empty string.`;
    },
    /**
     * @param {string} slotKey
     * @returns {string}
     */
    optionalSlotTypeMessage(slotKey) {
      return `defaultSlots.${slotKey} must be a string.`;
    },
    /**
     * @param {string} slotKey
     * @param {string} modelId
     * @returns {string}
     */
    invalidSlotModelMessage(slotKey, modelId) {
      return `defaultSlots.${slotKey} is not a valid OpenRouter model ID: ${modelId}`;
    },
  });

  static #DefaultSlots = CampaignModelSettings.Settings.Slots;
  static #ModelIdPattern = /^~?[A-Za-z0-9][A-Za-z0-9._-]*\/[A-Za-z0-9][A-Za-z0-9._:-]*$/;
  static #CacheVersion = 6;
  static #ProviderConcurrency = 10;
  static #HttpNotFound = 404;
  static #MalformedReason = 'malformed response';
  static #NoModels = Object.freeze([]);
  static #NoProviderOptions = Object.freeze([]);
  static #ValidProviderOptionKeys = new Set(ImageProviderOptionKey.AllValues);
  static #RasterOutputFormats = new Set(ModelCatalog.Settings.RasterOutputFormats);
  static #Outcomes = new Set([
    ModelAvailability.Served,
    ModelAvailability.Unserved,
    ModelAvailability.Unchecked,
  ]);
  static #Failure = Object.freeze({
    Timeout: 'timeout',
    Network: 'network',
    Malformed: 'malformed',
  });

  #defaultSlots;
  #fetchImpl;
  #apiUrl;
  #imagesApiUrl;
  #endpointsUrlFor;
  #imageEndpointsUrlFor;
  #configuredIdsProvider;
  #cachePath;
  #cacheTtlMs;
  #timeoutMs;
  #nowProvider;
  #controller = new AbortController();
  #closed = false;
  #refreshPromise = null;
  #cachedModels = null;
  #cachedAtMs = null;
  #cachedAtIso = null;
  #servedIds = new Set();
  #unservedIds = new Set();
  #uncheckedIds = new Set();
  #verdicts = new Map();
  #contextLengths = new Map();
  #modelsById = new Map();
  #refreshVerdicts = null;

  /**
   * @param {{catalogPath?: string, cachePath?: string | null, fetchImpl?: typeof fetch, apiUrl?: string, imagesApiUrl?: string, endpointsUrlFor?: (modelId: string) => string, imageEndpointsUrlFor?: (modelId: string) => string, configuredIdsProvider?: () => string[], cacheTtlMs?: number, timeoutMs?: number, nowProvider?: () => number}} [options]
   * @throws {TypeError | RangeError | Error}
   */
  constructor(options = {}) {
    const settings = ModelCatalog.Settings;
    if (!ModelCatalog.#isPlainObject(options)) {
      throw new TypeError(settings.OptionsPlainObjectMessage);
    }
    const allowedOptionKeys = new Set(settings.AllowedConstructorKeys);
    for (const optionKey of Reflect.ownKeys(options)) {
      if (typeof optionKey !== settings.StringType || !allowedOptionKeys.has(optionKey)) {
        throw new TypeError(settings.unknownOptionKeyMessage(String(optionKey)));
      }
    }

    const {
      catalogPath = path.resolve(import.meta.dirname, settings.DefaultCatalogFileName),
      cachePath = null,
      fetchImpl = fetch,
      apiUrl = settings.DefaultApiUrl,
      imagesApiUrl = settings.DefaultImagesApiUrl,
      /**
       * @param {string} modelId
       * @returns {string}
       */
      endpointsUrlFor = (modelId) => `${settings.DefaultEndpointsPrefix}${modelId}${settings.DefaultEndpointsSuffix}`,
      /**
       * @param {string} modelId
       * @returns {string}
       */
      imageEndpointsUrlFor = (modelId) => `${settings.DefaultImageEndpointsPrefix}${modelId}${settings.DefaultEndpointsSuffix}`,
      /**
       * @returns {string[]}
       */
      configuredIdsProvider = () => [],
      cacheTtlMs = settings.DefaultCacheTtlMs,
      timeoutMs = settings.DefaultTimeoutMs,
      nowProvider = Date.now,
    } = options;

    if (typeof catalogPath !== settings.StringType || catalogPath.trim().length === settings.Zero) {
      throw new RangeError(settings.InvalidCatalogPathMessage);
    }
    if (cachePath !== null) {
      if (typeof cachePath !== settings.StringType) {
        throw new TypeError(settings.InvalidCachePathTypeMessage);
      }
      if (cachePath.trim().length === settings.Zero || cachePath.includes(settings.NullChar)) {
        throw new RangeError(settings.InvalidCachePathRangeMessage);
      }
    }
    if (typeof fetchImpl !== settings.FunctionType) {
      throw new TypeError(settings.InvalidFetchImplMessage);
    }
    const validatedApiUrl = ModelCatalog.#validateHttpUrl(apiUrl, settings.OptionApiUrl);
    const validatedImagesApiUrl = ModelCatalog.#validateHttpUrl(imagesApiUrl, settings.OptionImagesApiUrl);
    if (typeof endpointsUrlFor !== settings.FunctionType) {
      throw new TypeError(settings.InvalidEndpointsUrlForMessage);
    }
    if (typeof imageEndpointsUrlFor !== settings.FunctionType) {
      throw new TypeError(settings.InvalidImageEndpointsUrlForMessage);
    }
    if (typeof configuredIdsProvider !== settings.FunctionType) {
      throw new TypeError(settings.InvalidConfiguredIdsProviderMessage);
    }
    if (!Number.isInteger(cacheTtlMs) || cacheTtlMs < settings.Zero) {
      throw new RangeError(settings.InvalidCacheTtlMsMessage);
    }
    if (!Number.isInteger(timeoutMs) || timeoutMs <= settings.Zero) {
      throw new RangeError(settings.InvalidTimeoutMsMessage);
    }
    if (typeof nowProvider !== settings.FunctionType) {
      throw new TypeError(settings.InvalidNowProviderMessage);
    }

    const rawCatalog = fs.readFileSync(catalogPath, settings.Utf8);
    const parsedCatalog = JSON.parse(rawCatalog);
    if (!ModelCatalog.#isPlainObject(parsedCatalog)) {
      throw new TypeError(settings.InvalidCatalogJsonObjectMessage);
    }
    if (!ModelCatalog.#isPlainObject(parsedCatalog.defaultSlots)) {
      throw new TypeError(settings.InvalidCatalogDefaultSlotsMessage);
    }

    const defaultSlots = {};
    const optionalSlots = CampaignModelSettings.Settings.OptionalSlotSet;
    for (const slotKey of ModelCatalog.#DefaultSlots) {
      const slotValue = parsedCatalog.defaultSlots[slotKey];
      const isOptional = optionalSlots.has(slotKey);
      if (typeof slotValue !== settings.StringType) {
        throw new RangeError(
          isOptional
            ? settings.optionalSlotTypeMessage(slotKey)
            : settings.requiredSlotMessage(slotKey),
        );
      }
      const trimmedValue = slotValue.trim();
      if (!isOptional && trimmedValue.length === settings.Zero) {
        throw new RangeError(settings.requiredSlotMessage(slotKey));
      }
      if (isOptional && trimmedValue.length > settings.Zero && !ModelCatalog.isValidModelId(trimmedValue)) {
        throw new RangeError(settings.invalidSlotModelMessage(slotKey, trimmedValue));
      }
      defaultSlots[slotKey] = trimmedValue;
    }

    this.#defaultSlots = Object.freeze(defaultSlots);
    this.#fetchImpl = fetchImpl;
    this.#apiUrl = validatedApiUrl;
    this.#imagesApiUrl = validatedImagesApiUrl;
    this.#endpointsUrlFor = endpointsUrlFor;
    this.#imageEndpointsUrlFor = imageEndpointsUrlFor;
    this.#configuredIdsProvider = configuredIdsProvider;
    this.#cachePath = cachePath;
    this.#cacheTtlMs = cacheTtlMs;
    this.#timeoutMs = timeoutMs;
    this.#nowProvider = nowProvider;

    if (cachePath !== null) {
      let fileDescriptor = null;
      try {
        fileDescriptor = fs.openSync(cachePath, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
      } catch (openError) {
        if (openError.code !== settings.EnoentCode) {
          throw openError;
        }
      }
      if (fileDescriptor !== null) {
        let rawCache;
        try {
          rawCache = fs.readFileSync(fileDescriptor, settings.Utf8);
        } finally {
          fs.closeSync(fileDescriptor);
        }

        let parsedCache = null;
        try {
          parsedCache = JSON.parse(rawCache);
        } catch {
          parsedCache = null;
        }

        /**
         * @param {unknown} value
         * @returns {boolean}
         */
        const isStringArray = (value) => Array.isArray(value) && value.every((item) => typeof item === settings.StringType);

        /**
         * @param {unknown} entry
         * @returns {boolean}
         */
        const isValidVerdict = (entry) => {
          return ModelCatalog.#isPlainObject(entry) &&
            ModelCatalog.#Outcomes.has(entry.outcome) &&
            (entry.providerCount === null || (Number.isInteger(entry.providerCount) && entry.providerCount > settings.Zero)) &&
            typeof entry.checkedAt === settings.StringType &&
            !Number.isNaN(Date.parse(entry.checkedAt));
        };
        const isValidFile = ModelCatalog.#isPlainObject(parsedCache) &&
          parsedCache.version === ModelCatalog.#CacheVersion &&
          Number.isInteger(parsedCache.fetchedAtMs) &&
          parsedCache.fetchedAtMs >= settings.Zero &&
          typeof parsedCache.fetchedAt === settings.StringType &&
          Date.parse(parsedCache.fetchedAt) === parsedCache.fetchedAtMs &&
          Array.isArray(parsedCache.models) &&
          isStringArray(parsedCache.unservedIds) &&
          isStringArray(parsedCache.uncheckedIds) &&
          (parsedCache.fetchedAtMs > settings.Zero ||
            (parsedCache.models.length === settings.Zero &&
              parsedCache.unservedIds.length === settings.Zero &&
              parsedCache.uncheckedIds.length === settings.Zero)) &&
          ModelCatalog.#isPlainObject(parsedCache.verdicts) &&
          Object.values(parsedCache.verdicts).every(isValidVerdict);

        if (isValidFile) {
          /**
           * @param {unknown} cost
           * @returns {boolean}
           */
          const isValidCost = (cost) => typeof cost === settings.NumberType && Number.isFinite(cost) && cost >= settings.Zero;

          const cachedById = new Map();
          for (const entry of parsedCache.models) {
            if (!ModelCatalog.#isPlainObject(entry)) {
              continue;
            }
            if (
              typeof entry.id !== settings.StringType ||
              entry.id.length === settings.Zero ||
              !ModelCatalog.isValidModelId(entry.id) ||
              cachedById.has(entry.id)
            ) {
              continue;
            }
            if (!Number.isInteger(entry.providerCount) || entry.providerCount <= settings.Zero) {
              continue;
            }
            if (
              typeof entry.supportsImageOutput !== settings.BooleanType ||
              typeof entry.supportsImageInput !== settings.BooleanType ||
              typeof entry.isImageOnly !== settings.BooleanType
            ) {
              continue;
            }
            if (!entry.supportsImageOutput && entry.isImageOnly) {
              continue;
            }
            const hasValidMaxReferences = entry.supportsImageOutput
              ? (Number.isInteger(entry.maxReferenceImages) && entry.maxReferenceImages >= settings.Zero)
              : entry.maxReferenceImages === null;
            if (!hasValidMaxReferences) {
              continue;
            }
            if (entry.supportsImageOutput && entry.supportsImageInput !== (entry.maxReferenceImages > settings.Zero)) {
              continue;
            }
            if (!Array.isArray(entry.imageProviderOptions)) {
              continue;
            }
            if (!entry.supportsImageOutput && entry.imageProviderOptions.length > settings.Zero) {
              continue;
            }
            const hydratedProviderOptionsList = [];
            const seenCachedSlugs = new Set();
            let hasInvalidProviderOptions = false;
            for (const rawOptionEntry of entry.imageProviderOptions) {
              if (!ModelCatalog.#isPlainObject(rawOptionEntry)) {
                hasInvalidProviderOptions = true;
                break;
              }
              if (
                typeof rawOptionEntry.providerSlug !== settings.StringType ||
                rawOptionEntry.providerSlug.trim() !== rawOptionEntry.providerSlug ||
                rawOptionEntry.providerSlug.length === settings.Zero ||
                settings.ControlCharPattern.test(rawOptionEntry.providerSlug) ||
                seenCachedSlugs.has(rawOptionEntry.providerSlug)
              ) {
                hasInvalidProviderOptions = true;
                break;
              }
              if (
                !Array.isArray(rawOptionEntry.optionKeys) ||
                rawOptionEntry.optionKeys.length === settings.Zero
              ) {
                hasInvalidProviderOptions = true;
                break;
              }
              const seenCachedKeys = new Set();
              const validatedKeys = [];
              for (const rawKey of rawOptionEntry.optionKeys) {
                if (
                  typeof rawKey !== settings.StringType ||
                  !ModelCatalog.#ValidProviderOptionKeys.has(rawKey) ||
                  seenCachedKeys.has(rawKey)
                ) {
                  hasInvalidProviderOptions = true;
                  break;
                }
                seenCachedKeys.add(rawKey);
                validatedKeys.push(rawKey);
              }
              if (hasInvalidProviderOptions) {
                break;
              }
              seenCachedSlugs.add(rawOptionEntry.providerSlug);
              hydratedProviderOptionsList.push(Object.freeze({
                providerSlug: rawOptionEntry.providerSlug,
                optionKeys: Object.freeze(validatedKeys),
              }));
            }
            if (hasInvalidProviderOptions) {
              continue;
            }
            const hydratedProviderOptions = hydratedProviderOptionsList.length > settings.Zero
              ? Object.freeze(hydratedProviderOptionsList)
              : ModelCatalog.#NoProviderOptions;
            const displayName = typeof entry.name === settings.StringType && entry.name.trim().length > settings.Zero
              ? entry.name.trim()
              : entry.id;
            const outputModalities = ModelCatalog.#normalizeModalities(
              entry.outputModalities,
              entry.supportsImageOutput ? settings.DefaultImageOutputModalities : settings.DefaultOutputModalities,
            );
            const inputModalities = ModelCatalog.#normalizeModalities(
              entry.inputModalities,
              settings.DefaultInputModalities,
            );
            cachedById.set(entry.id, Object.freeze({
              id: entry.id,
              name: displayName,
              contextLength: Number.isInteger(entry.contextLength) && entry.contextLength > settings.Zero
                ? entry.contextLength
                : null,
              promptCostPerMillion: isValidCost(entry.promptCostPerMillion) ? entry.promptCostPerMillion : null,
              completionCostPerMillion: isValidCost(entry.completionCostPerMillion)
                ? entry.completionCostPerMillion
                : null,
              isModerated: typeof entry.isModerated === settings.BooleanType ? entry.isModerated : null,
              supportsStructuredOutput: entry.supportsStructuredOutput === true,
              outputModalities,
              inputModalities,
              supportsImageOutput: entry.supportsImageOutput,
              supportsImageInput: entry.supportsImageInput,
              isImageOnly: entry.isImageOnly,
              maxReferenceImages: entry.maxReferenceImages,
              imageProviderOptions: hydratedProviderOptions,
              providerCount: entry.providerCount,
            }));
          }

          if (parsedCache.models.length === settings.Zero || cachedById.size > settings.Zero) {
            const hasCatalog = parsedCache.fetchedAtMs > settings.Zero;
            this.#setCache({
              models: hasCatalog
                ? Object.freeze([...cachedById.values()].sort((left, right) => left.id.localeCompare(right.id)))
                : null,
              atMs: hasCatalog ? parsedCache.fetchedAtMs : null,
              atIso: hasCatalog ? parsedCache.fetchedAt : null,
              unservedIds: parsedCache.unservedIds,
              uncheckedIds: parsedCache.uncheckedIds,
              verdicts: new Map(Object.entries(parsedCache.verdicts).map(([verdictId, verdict]) => {
                return [verdictId, Object.freeze({
                  outcome: verdict.outcome,
                  providerCount: verdict.providerCount,
                  checkedAt: verdict.checkedAt,
                })];
              })),
            });
          }
        }
      }
    }
  }

  /**
   * @param {unknown} modelId
   * @returns {boolean}
   */
  static isNonChatVariant(modelId) {
    const settings = ModelCatalog.Settings;
    if (typeof modelId !== settings.StringType) {
      return false;
    }
    const slashIndex = modelId.indexOf(settings.Slash);
    if (slashIndex === settings.NotFoundIndex) {
      return false;
    }
    const slugParts = modelId
      .slice(slashIndex + settings.NextCharOffset)
      .toLowerCase()
      .split(settings.Colon);
    const variantTags = slugParts.slice(settings.FirstVariantIndex);
    return variantTags.some((tag) => settings.NonChatVariantTags.includes(tag));
  }

  /**
   * @param {unknown} modelId
   * @returns {boolean}
   */
  static isValidModelId(modelId) {
    return (
      typeof modelId === ModelCatalog.Settings.StringType &&
      ModelCatalog.#ModelIdPattern.test(modelId) &&
      !modelId.includes(ModelCatalog.Settings.DoubleDot) &&
      !ModelCatalog.isNonChatVariant(modelId)
    );
  }

  /**
   * @returns {Readonly<{director: string, composer: string, main: string, recurring: string, scribe: string, pedant: string, muse: string, bookPass: string, brainRound: string, proseFallback: string, logicFallback: string}>}
   */
  getDefaults() {
    return this.#defaultSlots;
  }

  /**
   * @param {{refresh?: boolean, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{defaults: Readonly<{director: string, composer: string, main: string, recurring: string, scribe: string, pedant: string, muse: string, bookPass: string, brainRound: string, proseFallback: string, logicFallback: string}>, openrouter: ReadonlyArray<object>, fetchedAt: string | null, stale: boolean, warning: string | null}>>}
   * @throws {TypeError | Error}
   */
  async listModels({ refresh = false, signal = null } = {}) {
    if (typeof refresh !== 'boolean') {
      throw new TypeError('refresh must be a boolean.');
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, ModelCatalog.Settings.AbortMessage);

    const nowMs = this.#nowProvider();
    const hasFreshCache = this.#cachedModels !== null &&
      this.#cachedAtMs !== null &&
      nowMs >= this.#cachedAtMs &&
      nowMs - this.#cachedAtMs < this.#cacheTtlMs;
    if (this.#closed || (!refresh && hasFreshCache)) {
      return this.#buildResult({ stale: this.#cachedModels === null, warning: null });
    }

    if (this.#refreshPromise === null) {
      this.#refreshVerdicts = new Map();
      /**
       * @returns {Promise<Readonly<{defaults: object, openrouter: ReadonlyArray<object>, fetchedAt: string | null, stale: boolean, warning: string | null}>>}
       * @throws {TypeError | Error}
       */
      this.#refreshPromise = (async () => {
        const settings = ModelCatalog.Settings;
        const refreshSignal = this.#controller.signal;
        const listResult = await this.#fetchJson(this.#apiUrl, refreshSignal);
        const listFailure = ModelCatalog.#classifyListFailure(listResult, settings.CatalogLabelGeneral);
        if (listFailure !== null) {
          return this.#failRefresh(listFailure);
        }

        const imageListResult = await this.#fetchJson(this.#imagesApiUrl, refreshSignal);
        const imageListFailure = ModelCatalog.#classifyListFailure(imageListResult, settings.CatalogLabelImages);
        if (imageListFailure !== null) {
          return this.#failRefresh(imageListFailure);
        }

        const listedModels = [];
        const seenPlainIds = new Set();
        for (const rawEntry of listResult.body.data) {
          if (!ModelCatalog.#isPlainObject(rawEntry) || typeof rawEntry.id !== settings.StringType) {
            continue;
          }
          const modelId = rawEntry.id.trim();
          if (!ModelCatalog.isValidModelId(modelId) || seenPlainIds.has(modelId)) {
            continue;
          }
          seenPlainIds.add(modelId);

          const supportedParams = Array.isArray(rawEntry.supported_parameters) ? rawEntry.supported_parameters : [];
          const outputModalities = ModelCatalog.#normalizeModalities(
            rawEntry.architecture?.output_modalities,
            settings.DefaultOutputModalities,
          );
          const inputModalities = ModelCatalog.#normalizeModalities(
            rawEntry.architecture?.input_modalities,
            settings.DefaultInputModalities,
          );
          listedModels.push({
            id: modelId,
            name: typeof rawEntry.name === settings.StringType && rawEntry.name.trim().length > settings.Zero
              ? rawEntry.name.trim()
              : modelId,
            contextLength: Number.isInteger(rawEntry.context_length) && rawEntry.context_length > settings.Zero
              ? rawEntry.context_length
              : null,
            promptCostPerMillion: ModelCatalog.#parseCostPerMillion(rawEntry.pricing?.prompt),
            completionCostPerMillion: ModelCatalog.#parseCostPerMillion(rawEntry.pricing?.completion),
            isModerated: typeof rawEntry.top_provider?.is_moderated === settings.BooleanType
              ? rawEntry.top_provider.is_moderated
              : null,
            supportsStructuredOutput:
              supportedParams.includes(settings.ResponseFormatParam) ||
              supportedParams.includes(settings.StructuredOutputsParam),
            outputModalities,
            inputModalities,
          });
        }
        listedModels.sort((leftModel, rightModel) => leftModel.id.localeCompare(rightModel.id));

        const imageEntriesById = new Map();
        const allImageListIds = new Set();
        for (const rawImageEntry of imageListResult.body.data) {
          if (!ModelCatalog.#isPlainObject(rawImageEntry) || typeof rawImageEntry.id !== settings.StringType) {
            continue;
          }
          const imageModelId = rawImageEntry.id.trim();
          if (!ModelCatalog.isValidModelId(imageModelId) || allImageListIds.has(imageModelId)) {
            continue;
          }
          allImageListIds.add(imageModelId);

          const outputModalities = ModelCatalog.#normalizeModalities(
            rawImageEntry.architecture?.output_modalities,
            settings.DefaultImageOutputModalities,
          );
          const inputModalities = ModelCatalog.#normalizeModalities(
            rawImageEntry.architecture?.input_modalities,
            settings.DefaultInputModalities,
          );
          const supportedParams = ModelCatalog.#isPlainObject(rawImageEntry.supported_parameters)
            ? rawImageEntry.supported_parameters
            : null;
          const inputReferences = supportedParams !== null && ModelCatalog.#isPlainObject(supportedParams.input_references)
            ? supportedParams.input_references
            : null;
          const minReferences = inputReferences !== null &&
            Number.isInteger(inputReferences.min) &&
            inputReferences.min >= settings.Zero
            ? inputReferences.min
            : settings.Zero;
          const maxReferenceImages = inputReferences !== null &&
            Number.isInteger(inputReferences.max) &&
            inputReferences.max >= settings.Zero
            ? inputReferences.max
            : settings.Zero;
          const outputFormatParam = supportedParams !== null && ModelCatalog.#isPlainObject(supportedParams.output_format)
            ? supportedParams.output_format
            : null;
          const outputFormats = outputFormatParam !== null ? outputFormatParam.values : null;
          const supportsRasterOutput = !Array.isArray(outputFormats) ||
            outputFormats.some((formatValue) => {
              return typeof formatValue === settings.StringType &&
                ModelCatalog.#RasterOutputFormats.has(formatValue.trim().toLowerCase());
            });
          const isImageCompatible = inputModalities.includes(settings.ModalityText) &&
            minReferences === settings.Zero &&
            supportsRasterOutput;

          imageEntriesById.set(imageModelId, {
            id: imageModelId,
            name: typeof rawImageEntry.name === settings.StringType && rawImageEntry.name.trim().length > settings.Zero
              ? rawImageEntry.name.trim()
              : imageModelId,
            outputModalities,
            inputModalities,
            maxReferenceImages,
            isImageCompatible,
          });
        }

        const compatibleImageModels = [...imageEntriesById.values()]
          .filter((imageEntry) => imageEntry.isImageCompatible)
          .sort((leftEntry, rightEntry) => leftEntry.id.localeCompare(rightEntry.id));
        const compatibleImageOnlyModels = compatibleImageModels.filter(
          (imageEntry) => !seenPlainIds.has(imageEntry.id),
        );

        const configuredIds = this.#configuredIdsProvider();
        if (!Array.isArray(configuredIds)) {
          throw new TypeError(settings.InvalidConfiguredIdsReturnMessage);
        }
        const unlistedConfiguredIds = [...new Set(configuredIds)].filter((configuredId) => {
          return ModelCatalog.isValidModelId(configuredId) &&
            !seenPlainIds.has(configuredId) &&
            !allImageListIds.has(configuredId);
        });

        const checkTasks = [
          ...listedModels.map((model) => ({ modelId: model.id, isImageRecord: false })),
          ...unlistedConfiguredIds.map((modelId) => ({ modelId, isImageRecord: false })),
          ...compatibleImageModels.map((model) => ({ modelId: model.id, isImageRecord: true })),
        ];

        const taskResults = new Array(checkTasks.length);
        let nextIndex = settings.Zero;
        const workerCount = Math.min(ModelCatalog.#ProviderConcurrency, checkTasks.length);
        await Promise.all(Array.from({ length: workerCount }, async () => {
          while (nextIndex < checkTasks.length) {
            const currentIndex = nextIndex;
            nextIndex += settings.One;
            const currentTask = checkTasks[currentIndex];
            taskResults[currentIndex] = await this.#requestProvider(
              currentTask.modelId,
              refreshSignal,
              { isImageRecord: currentTask.isImageRecord },
            );
          }
        }));

        AbortError.throwIfAborted(refreshSignal, settings.AbortMessage);

        const generalResultsById = new Map();
        const imageResultsById = new Map();
        checkTasks.forEach((task, taskIndex) => {
          const result = taskResults[taskIndex];
          if (task.isImageRecord) {
            imageResultsById.set(task.modelId, result);
          } else {
            generalResultsById.set(task.modelId, result);
          }
        });

        const completedAtMs = this.#nowProvider();
        const fetchedAtIso = new Date(completedAtMs).toISOString();
        const servedModels = [];
        const unservedIds = [];
        const uncheckedIds = [];
        const verdicts = new Map();
        const uncheckedModelIds = new Set();
        let firstUncheckedReason = null;

        for (const plainModel of listedModels) {
          const generalResult = generalResultsById.get(plainModel.id);
          const imageEntry = imageEntriesById.get(plainModel.id) ?? null;
          const imageResult = imageEntry !== null && imageEntry.isImageCompatible
            ? imageResultsById.get(plainModel.id)
            : null;
          if (generalResult.outcome === ModelAvailability.Unchecked) {
            uncheckedModelIds.add(plainModel.id);
            firstUncheckedReason ??= generalResult.reason;
          }
          if (imageResult !== null && imageResult.outcome === ModelAvailability.Unchecked) {
            uncheckedModelIds.add(plainModel.id);
            firstUncheckedReason ??= imageResult.reason;
          }
          if (generalResult.outcome === ModelAvailability.Served) {
            const hasServedImage = imageResult !== null && imageResult.outcome === ModelAvailability.Served;
            if (hasServedImage) {
              const maxReferenceImages = imageEntry.maxReferenceImages;
              servedModels.push(Object.freeze({
                ...plainModel,
                supportsImageOutput: true,
                maxReferenceImages,
                supportsImageInput: maxReferenceImages > settings.Zero,
                isImageOnly: !plainModel.outputModalities.includes(settings.ModalityText),
                imageProviderOptions: imageResult.imageProviderOptions,
                providerCount: generalResult.providerCount,
              }));
            } else {
              servedModels.push(Object.freeze({
                ...plainModel,
                supportsImageOutput: false,
                maxReferenceImages: null,
                supportsImageInput: plainModel.inputModalities.includes(settings.ModalityImage),
                isImageOnly: false,
                imageProviderOptions: ModelCatalog.#NoProviderOptions,
                providerCount: generalResult.providerCount,
              }));
            }
          } else if (generalResult.outcome === ModelAvailability.Unserved) {
            unservedIds.push(plainModel.id);
          } else {
            uncheckedIds.push(plainModel.id);
          }
        }

        for (const imageModel of compatibleImageOnlyModels) {
          const imageResult = imageResultsById.get(imageModel.id);
          if (imageResult.outcome === ModelAvailability.Unchecked) {
            uncheckedModelIds.add(imageModel.id);
            firstUncheckedReason ??= imageResult.reason;
            uncheckedIds.push(imageModel.id);
          } else if (imageResult.outcome === ModelAvailability.Unserved) {
            unservedIds.push(imageModel.id);
          } else {
            const maxReferenceImages = imageModel.maxReferenceImages;
            servedModels.push(Object.freeze({
              id: imageModel.id,
              name: imageModel.name,
              contextLength: null,
              promptCostPerMillion: null,
              completionCostPerMillion: null,
              isModerated: null,
              supportsStructuredOutput: false,
              outputModalities: imageModel.outputModalities,
              inputModalities: imageModel.inputModalities,
              supportsImageOutput: true,
              maxReferenceImages,
              supportsImageInput: maxReferenceImages > settings.Zero,
              isImageOnly: !imageModel.outputModalities.includes(settings.ModalityText),
              imageProviderOptions: imageResult.imageProviderOptions,
              providerCount: imageResult.providerCount,
            }));
          }
        }

        for (const configuredId of unlistedConfiguredIds) {
          const configuredResult = generalResultsById.get(configuredId);
          if (configuredResult.outcome === ModelAvailability.Unchecked) {
            uncheckedModelIds.add(configuredId);
            firstUncheckedReason ??= configuredResult.reason;
          }
          verdicts.set(configuredId, Object.freeze({
            outcome: configuredResult.outcome,
            providerCount: configuredResult.providerCount,
            checkedAt: fetchedAtIso,
          }));
        }

        servedModels.sort((leftModel, rightModel) => leftModel.id.localeCompare(rightModel.id));
        unservedIds.sort((leftId, rightId) => leftId.localeCompare(rightId));
        uncheckedIds.sort((leftId, rightId) => leftId.localeCompare(rightId));

        for (const [checkedId, checkedVerdict] of this.#refreshVerdicts) {
          verdicts.set(checkedId, checkedVerdict);
        }

        this.#setCache({
          models: Object.freeze(servedModels),
          atMs: completedAtMs,
          atIso: fetchedAtIso,
          unservedIds,
          uncheckedIds,
          verdicts,
        });

        const totalCheckedModels = listedModels.length + compatibleImageOnlyModels.length + unlistedConfiguredIds.length;
        const warnings = [];
        if (uncheckedModelIds.size > settings.Zero) {
          warnings.push(
            settings.uncheckedModelsWarning(uncheckedModelIds.size, totalCheckedModels, firstUncheckedReason),
          );
        }
        const writeMessage = this.#writeCache();
        if (writeMessage !== null) {
          warnings.push(settings.cacheWriteWarning(writeMessage));
        }
        const warning = warnings.length > settings.Zero ? warnings.join(settings.Space) : null;
        if (warning !== null) {
          console.error(warning);
        }
        return this.#buildResult({ stale: false, warning });
      })().finally(() => {
        this.#refreshPromise = null;
        this.#refreshVerdicts = null;
      });
    }
    if (signal === null) {
      return this.#refreshPromise;
    }

    let onAbort;
    const aborted = new Promise((resolve, reject) => {
      /**
       * @returns {void}
       */
      onAbort = () => {
        reject(new AbortError(ModelCatalog.Settings.AbortMessage));
      };
      signal.addEventListener('abort', onAbort, { once: true });
    });
    try {
      return await Promise.race([this.#refreshPromise, aborted]);
    } finally {
      signal.removeEventListener('abort', onAbort);
    }
  }

  /**
   * @param {string} modelId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{outcome: string, providerCount: number | null, reason: string | null, cacheWarning: string | null}>>}
   * @throws {TypeError | Error}
   */
  async checkModel(modelId, { signal = null } = {}) {
    if (!ModelCatalog.isValidModelId(modelId)) {
      throw new TypeError(`modelId is not a valid OpenRouter model ID: ${String(modelId)}`);
    }
    AbortError.requireSignal(signal);
    if (this.#closed) {
      throw new AbortError(ModelCatalog.Settings.AbortMessage);
    }
    AbortError.throwIfAborted(signal, ModelCatalog.Settings.AbortMessage);

    const requestSignal = signal === null ? this.#controller.signal : AbortSignal.any([this.#controller.signal, signal]);
    const result = await this.#requestProvider(modelId, requestSignal);
    AbortError.throwIfAborted(requestSignal, ModelCatalog.Settings.AbortMessage);
    const verdict = Object.freeze({
      outcome: result.outcome,
      providerCount: result.providerCount,
      checkedAt: new Date(this.#nowProvider()).toISOString(),
    });
    this.#verdicts.set(modelId, verdict);
    this.#refreshVerdicts?.set(modelId, verdict);
    const writeMessage = this.#writeCache();
    return Object.freeze({
      outcome: result.outcome,
      providerCount: result.providerCount,
      reason: result.reason,
      cacheWarning: writeMessage === null
        ? null
        : `The model check result could not be written to the local cache: ${writeMessage}.`,
    });
  }

  /**
   * @param {string} modelId
   * @returns {string | null}
   */
  modelStatus(modelId) {
    if (ModelCatalog.isNonChatVariant(modelId)) {
      return ModelAvailability.Unserved;
    }
    const verdict = this.#verdicts.get(modelId);
    if (verdict !== undefined) {
      return verdict.outcome;
    }
    if (this.#servedIds.has(modelId)) {
      return ModelAvailability.Served;
    }
    if (this.#unservedIds.has(modelId)) {
      return ModelAvailability.Unserved;
    }
    if (this.#uncheckedIds.has(modelId)) {
      return ModelAvailability.Unchecked;
    }
    return null;
  }

  /**
   * @param {string} modelId
   * @returns {string | null}
   */
  modelCheckedAt(modelId) {
    if (ModelCatalog.isNonChatVariant(modelId)) {
      return this.#cachedAtIso ?? ModelCatalog.Settings.NonChatCheckedAtFallback;
    }
    const verdict = this.#verdicts.get(modelId);
    if (verdict !== undefined) {
      return verdict.checkedAt;
    }
    return this.modelStatus(modelId) === null ? null : this.#cachedAtIso;
  }

  /**
   * @param {string} modelId
   * @returns {number | null}
   */
  contextLength(modelId) {
    return this.#contextLengths.get(modelId) ?? null;
  }

  /**
   * @param {string} modelId
   * @returns {object | null}
   */
  getModel(modelId) {
    if (typeof modelId !== ModelCatalog.Settings.StringType) {
      return null;
    }
    return this.#modelsById.get(modelId) ?? null;
  }

  /**
   * @returns {void}
   */
  close() {
    this.#closed = true;
    this.#controller.abort();
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== ModelCatalog.Settings.ObjectType || Array.isArray(value)) {
      return false;
    }
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
  }

  /**
   * @param {unknown} rawUrl
   * @param {string} optionName
   * @returns {string}
   * @throws {RangeError}
   */
  static #validateHttpUrl(rawUrl, optionName) {
    const settings = ModelCatalog.Settings;
    if (typeof rawUrl !== settings.StringType || rawUrl.trim().length === settings.Zero) {
      throw new RangeError(settings.invalidUrlMessage(optionName));
    }
    const trimmedUrl = rawUrl.trim();
    let parsedUrl;
    try {
      parsedUrl = new URL(trimmedUrl);
    } catch {
      throw new RangeError(settings.invalidUrlProtocolMessage(optionName, trimmedUrl));
    }
    if (!settings.AllowedProtocols.includes(parsedUrl.protocol)) {
      throw new RangeError(settings.invalidUrlProtocolMessage(optionName, trimmedUrl));
    }
    return trimmedUrl;
  }

  /**
   * @param {{ok: boolean, status: number | null, body: unknown, failure: string | null, detail: string}} fetchResult
   * @param {string} catalogLabel
   * @returns {string | null}
   */
  static #classifyListFailure(fetchResult, catalogLabel) {
    const settings = ModelCatalog.Settings;
    if (fetchResult.failure === ModelCatalog.#Failure.Timeout) {
      return settings.listTimeoutMessage(catalogLabel);
    }
    if (fetchResult.failure === ModelCatalog.#Failure.Network) {
      return settings.listNetworkMessage(catalogLabel, fetchResult.detail);
    }
    if (fetchResult.failure === ModelCatalog.#Failure.Malformed) {
      return settings.listMalformedMessage(catalogLabel);
    }
    if (!fetchResult.ok) {
      return settings.listHttpStatusMessage(catalogLabel, fetchResult.status);
    }
    if (!ModelCatalog.#isPlainObject(fetchResult.body) || !Array.isArray(fetchResult.body.data)) {
      return settings.listMissingDataMessage(catalogLabel);
    }
    return null;
  }

  /**
   * @param {unknown} rawModalities
   * @param {ReadonlyArray<string>} fallbackModalities
   * @returns {ReadonlyArray<string>}
   */
  static #normalizeModalities(rawModalities, fallbackModalities) {
    const settings = ModelCatalog.Settings;
    const normalized = [];
    const seen = new Set();
    if (Array.isArray(rawModalities)) {
      for (const rawEntry of rawModalities) {
        if (typeof rawEntry !== settings.StringType) {
          continue;
        }
        const trimmed = rawEntry.trim().toLowerCase();
        if (trimmed.length === settings.Zero || seen.has(trimmed)) {
          continue;
        }
        seen.add(trimmed);
        normalized.push(trimmed);
      }
    }
    return normalized.length > settings.Zero ? Object.freeze(normalized) : fallbackModalities;
  }

  /**
   * @param {string} failureReason
   * @returns {Readonly<{defaults: object, openrouter: ReadonlyArray<object>, fetchedAt: string | null, stale: boolean, warning: string | null}>}
   */
  #failRefresh(failureReason) {
    const failureWarning = this.#cachedModels !== null
      ? `${failureReason}${ModelCatalog.Settings.CachedCatalogSuffix}`
      : failureReason;
    console.error(failureWarning);
    return this.#buildResult({ stale: true, warning: failureWarning });
  }

  /**
   * @param {unknown} rawCostPerToken
   * @returns {number | null}
   */
  static #parseCostPerMillion(rawCostPerToken) {
    if (rawCostPerToken === undefined || rawCostPerToken === null || rawCostPerToken === '') {
      return null;
    }
    const numeric = typeof rawCostPerToken === 'number'
      ? rawCostPerToken
      : typeof rawCostPerToken === 'string'
        ? Number(rawCostPerToken.trim())
        : Number.NaN;
    if (!Number.isFinite(numeric) || numeric < 0) {
      return null;
    }
    return Math.round(numeric * 1_000_000 * 10_000) / 10_000;
  }

  /**
   * @param {{stale: boolean, warning: string | null}} options
   * @returns {Readonly<{defaults: object, openrouter: ReadonlyArray<object>, fetchedAt: string | null, stale: boolean, warning: string | null}>}
   */
  #buildResult({ stale, warning }) {
    return Object.freeze({
      defaults: this.#defaultSlots,
      openrouter: this.#cachedModels ?? ModelCatalog.#NoModels,
      fetchedAt: this.#cachedAtIso,
      stale,
      warning,
    });
  }

  /**
   * @param {{models: ReadonlyArray<object> | null, atMs: number | null, atIso: string | null, unservedIds: ReadonlyArray<string>, uncheckedIds: ReadonlyArray<string>, verdicts: Map<string, object>}} cacheState
   * @returns {void}
   */
  #setCache({ models, atMs, atIso, unservedIds, uncheckedIds, verdicts }) {
    const modelList = models ?? [];
    this.#cachedModels = models;
    this.#cachedAtMs = atMs;
    this.#cachedAtIso = atIso;
    this.#servedIds = new Set(modelList.map((model) => model.id));
    this.#unservedIds = new Set(unservedIds);
    this.#uncheckedIds = new Set(uncheckedIds);
    this.#verdicts = verdicts;
    this.#contextLengths = new Map();
    this.#modelsById = new Map();
    for (const model of modelList) {
      this.#modelsById.set(model.id, model);
      if (Number.isInteger(model.contextLength) && model.contextLength > 0) {
        this.#contextLengths.set(model.id, model.contextLength);
      }
    }
  }

  /**
   * @returns {string | null}
   * @throws {Error}
   */
  #writeCache() {
    if (this.#cachePath === null) {
      return null;
    }
    const hasCatalog = this.#cachedAtMs !== null;
    const fetchedAtMs = hasCatalog ? this.#cachedAtMs : 0;
    const serialized = `${JSON.stringify({
      version: ModelCatalog.#CacheVersion,
      fetchedAtMs,
      fetchedAt: hasCatalog ? this.#cachedAtIso : new Date(fetchedAtMs).toISOString(),
      models: hasCatalog ? this.#cachedModels : [],
      unservedIds: [...this.#unservedIds],
      uncheckedIds: [...this.#uncheckedIds],
      verdicts: Object.fromEntries(this.#verdicts),
    }, null, 2)}\n`;

    const parentDir = path.dirname(this.#cachePath);
    const tempPath = path.join(parentDir, `.openrouter-models-cache-${process.pid}-${randomUUID()}.tmp`);
    let fileDescriptor = null;
    try {
      const existingStats = fs.lstatSync(this.#cachePath, { throwIfNoEntry: false });
      if (existingStats !== undefined && existingStats.isSymbolicLink()) {
        const symlinkError = new Error(`Refusing to write the model cache through a symlink: ${this.#cachePath}`);
        symlinkError.code = 'ELOOP';
        throw symlinkError;
      }
      fs.mkdirSync(parentDir, { recursive: true, mode: 0o700 });
      fileDescriptor = fs.openSync(tempPath, 'wx', 0o600);
      fs.writeFileSync(fileDescriptor, serialized, 'utf8');
      fs.fsyncSync(fileDescriptor);
      fs.closeSync(fileDescriptor);
      fileDescriptor = null;
      fs.renameSync(tempPath, this.#cachePath);
      return null;
    } catch (writeError) {
      if (fileDescriptor !== null) {
        fs.closeSync(fileDescriptor);
      }
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
      if (writeError.code === 'ELOOP') {
        throw writeError;
      }
      return writeError instanceof Error ? writeError.message : String(writeError);
    }
  }

  /**
   * @param {string} url
   * @param {AbortSignal} parentSignal
   * @returns {Promise<{ok: boolean, status: number | null, body: unknown, failure: string | null, detail: string}>}
   * @throws {Error}
   */
  async #fetchJson(url, parentSignal) {
    AbortError.throwIfAborted(parentSignal, ModelCatalog.Settings.AbortMessage);
    const timeoutSignal = AbortSignal.timeout(this.#timeoutMs);
    const requestSignal = AbortSignal.any([parentSignal, timeoutSignal]);
    let isParsingBody = false;
    try {
      const response = await this.#fetchImpl(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: requestSignal,
      });
      AbortError.throwIfAborted(parentSignal, ModelCatalog.Settings.AbortMessage);
      if (!response.ok) {
        return { ok: false, status: response.status, body: null, failure: null, detail: '' };
      }
      isParsingBody = true;
      const body = await response.json();
      AbortError.throwIfAborted(parentSignal, ModelCatalog.Settings.AbortMessage);
      return { ok: true, status: response.status, body, failure: null, detail: '' };
    } catch (requestError) {
      AbortError.throwIfAborted(parentSignal, ModelCatalog.Settings.AbortMessage);
      const detail = requestError instanceof Error ? requestError.message : String(requestError);
      if (timeoutSignal.aborted || (requestError instanceof Error && requestError.name === 'TimeoutError')) {
        return { ok: false, status: null, body: null, failure: ModelCatalog.#Failure.Timeout, detail };
      }
      const failure = isParsingBody ? ModelCatalog.#Failure.Malformed : ModelCatalog.#Failure.Network;
      return { ok: false, status: null, body: null, failure, detail };
    }
  }

  /**
   * @param {string} modelId
   * @param {AbortSignal} parentSignal
   * @param {{isImageRecord?: boolean}} [options]
   * @returns {Promise<{outcome: string, providerCount: number | null, reason: string | null, imageProviderOptions: ReadonlyArray<Readonly<{providerSlug: string, optionKeys: ReadonlyArray<string>}>>}>}
   * @throws {Error}
   */
  async #requestProvider(modelId, parentSignal, { isImageRecord = false } = {}) {
    const settings = ModelCatalog.Settings;
    const endpointUrl = isImageRecord ? this.#imageEndpointsUrlFor(modelId) : this.#endpointsUrlFor(modelId);
    const result = await this.#fetchJson(endpointUrl, parentSignal);
    if (result.failure === ModelCatalog.#Failure.Timeout) {
      return {
        outcome: ModelAvailability.Unchecked,
        providerCount: null,
        reason: settings.providerTimeoutReason(this.#timeoutMs / settings.Thousand),
        imageProviderOptions: ModelCatalog.#NoProviderOptions,
      };
    }
    if (result.failure === ModelCatalog.#Failure.Network) {
      return {
        outcome: ModelAvailability.Unchecked,
        providerCount: null,
        reason: settings.providerNetworkReason(result.detail),
        imageProviderOptions: ModelCatalog.#NoProviderOptions,
      };
    }
    if (result.failure === ModelCatalog.#Failure.Malformed) {
      return {
        outcome: ModelAvailability.Unchecked,
        providerCount: null,
        reason: ModelCatalog.#MalformedReason,
        imageProviderOptions: ModelCatalog.#NoProviderOptions,
      };
    }
    if (result.status === ModelCatalog.#HttpNotFound) {
      return {
        outcome: ModelAvailability.Unserved,
        providerCount: null,
        reason: null,
        imageProviderOptions: ModelCatalog.#NoProviderOptions,
      };
    }
    if (!result.ok) {
      return {
        outcome: ModelAvailability.Unchecked,
        providerCount: null,
        reason: settings.providerHttpReason(result.status),
        imageProviderOptions: ModelCatalog.#NoProviderOptions,
      };
    }
    const endpoints = isImageRecord
      ? (ModelCatalog.#isPlainObject(result.body) ? result.body.endpoints : undefined)
      : (ModelCatalog.#isPlainObject(result.body) && ModelCatalog.#isPlainObject(result.body.data)
          ? result.body.data.endpoints
          : undefined);
    if (!Array.isArray(endpoints)) {
      return {
        outcome: ModelAvailability.Unchecked,
        providerCount: null,
        reason: ModelCatalog.#MalformedReason,
        imageProviderOptions: ModelCatalog.#NoProviderOptions,
      };
    }
    if (endpoints.length === settings.Zero) {
      return {
        outcome: ModelAvailability.Unserved,
        providerCount: null,
        reason: null,
        imageProviderOptions: ModelCatalog.#NoProviderOptions,
      };
    }

    let imageProviderOptions = ModelCatalog.#NoProviderOptions;
    if (isImageRecord) {
      const optionsBySlug = new Map();
      for (const endpointEntry of endpoints) {
        if (!ModelCatalog.#isPlainObject(endpointEntry)) {
          continue;
        }
        if (typeof endpointEntry.provider_slug !== settings.StringType) {
          continue;
        }
        const trimmedSlug = endpointEntry.provider_slug.trim();
        if (trimmedSlug.length === settings.Zero || settings.ControlCharPattern.test(trimmedSlug)) {
          continue;
        }
        if (!Array.isArray(endpointEntry.allowed_passthrough_parameters)) {
          continue;
        }
        for (const rawParamKey of endpointEntry.allowed_passthrough_parameters) {
          if (typeof rawParamKey !== settings.StringType) {
            continue;
          }
          const trimmedKey = rawParamKey.trim();
          if (!ModelCatalog.#ValidProviderOptionKeys.has(trimmedKey)) {
            continue;
          }
          const slugKeys = optionsBySlug.get(trimmedSlug) ?? [];
          if (!slugKeys.includes(trimmedKey)) {
            slugKeys.push(trimmedKey);
            optionsBySlug.set(trimmedSlug, slugKeys);
          }
        }
      }
      if (optionsBySlug.size > settings.Zero) {
        const frozenOptions = [];
        for (const [providerSlug, optionKeys] of optionsBySlug) {
          frozenOptions.push(Object.freeze({
            providerSlug,
            optionKeys: Object.freeze(optionKeys),
          }));
        }
        imageProviderOptions = Object.freeze(frozenOptions);
      }
    }

    return {
      outcome: ModelAvailability.Served,
      providerCount: endpoints.length,
      reason: null,
      imageProviderOptions,
    };
  }
}
