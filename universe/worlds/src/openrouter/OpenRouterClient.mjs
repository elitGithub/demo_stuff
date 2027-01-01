import { AbortError } from '../store/AbortError.mjs';
import { AvatarImage } from '../store/AvatarImage.mjs';
import { PlainObjectCheck } from '../store/PlainObjectCheck.mjs';
import { ImageProviderOptionKey } from '../store/enums/ImageProviderOptionKey.mjs';
import { ReasoningEffort } from '../store/enums/ReasoningEffort.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { RefusalDetector } from './RefusalDetector.mjs';
import { ReplyLog } from './ReplyLog.mjs';
import { ReplyLogAction } from './ReplyLogAction.mjs';
import { ReplyStatus } from './ReplyStatus.mjs';
import { RetryPolicy } from './RetryPolicy.mjs';

export class OpenRouterClient {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    DecimalRadix: 10,
    EmptyText: '',
    MinPMin: 0,
    MinPMax: 1,
    PenaltyMin: -2,
    PenaltyMax: 2,
    HttpBadRequest: 400,
    HttpUnprocessableEntity: 422,
    HttpBadGateway: 502,
    HttpOk: 200,
    MaxReferenceImages: 9,
    DataUriPrefix: 'data:',
    DataUriBase64Separator: ';base64,',
    RefCountSummaryPrefix: ', refCount=',
    ReferenceImageEntryLabel: 'referenceImages entry',
    ReferenceImageAllowedKeys: Object.freeze(['mimeType', 'dataBase64']),
    ReferenceImageUnknownKeyPrefix: 'Unsupported referenceImages entry key: ',
    ReferenceImagesTypeError: 'referenceImages must be an array.',
    ReferenceImagesLimitError: 'referenceImages must contain at most 9 entries.',
    MandatoryReasoningPattern: /reasoning\s+is\s+mandatory/i,
    HttpBadRequestReasonPattern: /^HTTP 400(?::|$)/i,
    EmbeddedHttpStatusPattern: /^HTTP (\d{3})(?::|$)/i,
    EmbeddedJsonStatusCodePattern: /"code"\s*:\s*"?(\d{3})"?(?=[,\s}])/,
    NonModerationEmbeddedStatuses: Object.freeze([401, 402, 404, 429]),
    PartTypeRefusal: 'refusal',
    PartTypeText: 'text',
    PartTypeOutputText: 'output_text',
    PartTypeImageUrl: 'image_url',
    RoleUser: 'user',
    DefaultAspectRatio: '1:1',
    HttpMethodPost: 'POST',
    ChatCompletionsSuffix: '/chat/completions',
    ImagesSuffix: '/images',
    BearerPrefix: 'Bearer ',
    HeaderContentType: 'Content-Type',
    ContentTypeJson: 'application/json',
    HeaderHttpReferer: 'HTTP-Referer',
    HeaderXTitle: 'X-Title',
    HeaderXProviderName: 'x-provider-name',
    ControlCharPattern: /[\r\n\0]/,
    ApiKeyInvalidCharPattern: /[\s\u0000-\u001f\u007f]|[^\u0000-\u00ff]/,
    ImageDataUriHeaderPattern: /data:image(?:\\+\/|\/)[a-z0-9.+-]+(?:;[^,"']*)?;base64,/gi,
    ImageDataUriRedacted: '[IMAGE_DATA_URI_REDACTED]',
    B64JsonHeaderPattern: /\\*"b64_json\\*"\s*:\s*\\*"/gi,
    BackslashCharCode: 92,
    SlashCharCode: 47,
    QuoteCharCode: 34,
    PlusCharCode: 43,
    EqualsCharCode: 61,
    DigitZeroCharCode: 48,
    DigitNineCharCode: 57,
    UpperACharCode: 65,
    UpperZCharCode: 90,
    LowerACharCode: 97,
    LowerZCharCode: 122,
    MagicProbeBase64Chars: 16,
    GenerateImageAllowedKeys: Object.freeze([
      'model',
      'prompt',
      'aspectRatio',
      'referenceImages',
      'providerOptions',
      'maxPromptChars',
      'campaignId',
      'signal',
      'logContext',
    ]),
    GenerateImageUnknownKeyPrefix: 'Unsupported generateImage option: ',
    ProviderOptionsTypeError: 'providerOptions must be a plain object.',
    ProviderOptionSlugError: 'providerOptions keys must be non-empty single-line strings.',
    ProviderOptionBucketTypeError: 'Each providerOptions entry must be a plain object.',
    ProviderOptionUnknownKeyPrefix: 'Unsupported providerOptions key: ',
    ProviderOptionValueTypeError: 'providerOptions values must be non-empty single-line strings or finite numbers.',
    AllowedMessageKeys: Object.freeze(['role', 'content', 'cacheable', 'cacheBreakpoint']),
    CacheControlEphemeral: Object.freeze({ type: 'ephemeral' }),
    HighSurrogateMin: 0xd800,
    HighSurrogateMax: 0xdbff,
    LowSurrogateMin: 0xdc00,
    LowSurrogateMax: 0xdfff,
    MessageUnknownKeyPrefix: 'Unsupported message key: ',
    MessageCacheableTypeError: 'message.cacheable must be a boolean.',
    MessageCacheBreakpointTypeError: 'message.cacheBreakpoint must be null or a safe integer.',
    MessageCacheBreakpointRangeError: 'message.cacheBreakpoint must be greater than 0 and at most content.length.',
    MessageCacheBreakpointSurrogateError: 'message.cacheBreakpoint must not split a UTF-16 surrogate pair.',
    MessageCacheExclusiveError: 'message.cacheable and message.cacheBreakpoint cannot both be active.',
    FlattenContentTypeError: 'content must be a string or an array of content parts.',
    FlattenPartTypeError: 'Each content part must be a plain object.',
    FlattenTextPartTypeError: 'Each text content part must have a string text.',
    RequestOptionsTypeError: 'Request options must be a plain object.',
    InvalidCampaignIdMessage: 'campaignId must be null or a non-empty string.',
    MaxSessionIdLength: 256,
    SessionIdSeparator: ':',
    SessionIdTypeError: 'sessionId must be null or a string.',
    SessionIdRangeError: 'sessionId must be a non-empty single-line string of at most 256 characters.',
    InvalidResponseShapeMessage: 'OpenRouter response JSON must be an object.',
    MalformedJsonPrefix: 'Malformed JSON response from OpenRouter: ',
    MissingApiKeyMessage: 'OpenRouter API key is missing.',
    InvalidApiKeyCharsMessage: 'OpenRouter API key contains invalid characters.',
    InvalidModelMessage: 'model must be a non-empty single-line string.',
    EmptyPromptMessage: 'prompt must be a non-empty string.',
    InvalidAspectRatioMessage: 'aspectRatio must be a non-empty single-line string.',
    MissingImageMessage: 'OpenRouter response did not include a generated image.',
    EmptySampling: Object.freeze({
      temperature: null,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: null,
      maxTokens: null,
    }),
    MissingContentMessage: 'OpenRouter response is missing choices[0].message.content string.',
    ReasoningMaxTokensHeadroom: Object.freeze({
      [ReasoningEffort.Minimal]: 2500,
      [ReasoningEffort.Low]: 4000,
      [ReasoningEffort.Medium]: 8000,
      [ReasoningEffort.High]: 12000,
    }),
    FinishReasonLength: 'length',
    ReasoningExhaustedPrefix: 'OpenRouter reasoning exhausted max_tokens (',
    ReasoningExhaustedSuffix: ') before emitting visible text.',
    UnknownMaxTokensLabel: 'unknown',
    StringType: 'string',
    BooleanType: 'boolean',
    NumberType: 'number',
    ObjectType: 'object',
    FunctionType: 'function',
    PayloadFrequencyPenaltyKey: 'frequency_penalty',
    PayloadPresencePenaltyKey: 'presence_penalty',
    MinPError: 'minP must be a finite number between 0 and 1.',
    FrequencyPenaltyError: 'frequencyPenalty must be a finite number between -2 and 2.',
    PresencePenaltyError: 'presencePenalty must be a finite number between -2 and 2.',
    ReasoningTypeError: 'reasoning must be null or a ReasoningEffort string.',
    MaxReasoningHeadroomError: 'maxReasoningHeadroom must be null or a non-negative safe integer.',
    CaptureReasoningTypeError: 'captureReasoning must be a boolean.',
    CaptureReasoningStreamError: 'captureReasoning is not supported by stream().',
    ReasoningDetailTextType: 'reasoning.text',
    BlankLine: '\n\n',
    LogContextTypeError: 'logContext must be null or a plain object.',
    LogContextTurnSeqError: 'logContext.turnSeq must be null or a positive safe integer.',
    LogContextActionError: 'logContext.action must be null or a string.',
    InvalidServerLogMessage: 'serverLog must be null or provide warn().',
    LogScopeReasoningFallback: 'openrouter.reasoning_fallback',
    LogScopeReasoningMandatoryRetry: 'openrouter.reasoning_mandatory_retry',
    LogScopeImageRequest: 'openrouter.image_request',
    LogScopeImageRetry: 'openrouter.image_retry',
    LogScopeImageResponse: 'openrouter.image_response',
    EncodingUtf8: 'utf8',
    LogContextFieldDescriptors: Object.freeze([
      Object.freeze({ key: 'runId', errorMessage: 'logContext.runId must be null or a string.' }),
      Object.freeze({ key: 'characterName', errorMessage: 'logContext.characterName must be null or a string.' }),
      Object.freeze({ key: 'campaignTitle', errorMessage: 'logContext.campaignTitle must be null or a string.' }),
    ]),
  });

  #replyLog;
  #logRequests;
  #serverLog;
  #apiKeyProvider;
  #fetchImpl;
  #baseUrl;
  #retryWait;
  #retryNotify;
  #retryDelaysMs;
  #onSpend;
  #appTitle;
  #appReferer;

  /**
   * @param {{apiKeyProvider: () => string | null | undefined | Promise<string | null | undefined>, fetchImpl?: typeof fetch, baseUrl?: string, retryOptions?: {wait?: (delayMs: number, signal?: AbortSignal | null) => Promise<void>, notify?: (info: {attempt: number, maxRetries: number, delayMs: number, reason: string}) => void | Promise<void>, delaysMs?: ReadonlyArray<number>}, onSpend?: ((dto: {campaignId: string | null, turnId: null, stage: string, model: string, promptChars: number, promptTokens: number, completionTokens: number, costUsd: number | null}) => {id?: string} | null | undefined | Promise<{id?: string} | null | undefined>) | null, appTitle?: string, appReferer?: string, replyLog?: import('./ReplyLog.mjs').ReplyLog | null, logRequests?: boolean, serverLog?: {info?: (scope: string, fields?: Record<string, unknown>) => void, warn: (scope: string, fields?: Record<string, unknown>, error?: unknown) => void} | null}} [options]
   * @throws {TypeError | RangeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('OpenRouterClient options must be a plain object.');
    }

    const {
      apiKeyProvider,
      fetchImpl = fetch,
      baseUrl = 'https://openrouter.ai/api/v1',
      retryOptions = {},
      onSpend = null,
      appTitle = 'Worlds',
      appReferer = 'http://127.0.0.1',
      replyLog = null,
      logRequests = false,
      serverLog = null,
    } = options;

    if (replyLog !== null && (typeof replyLog !== 'object' || typeof replyLog.append !== 'function')) {
      throw new TypeError('replyLog must be null or provide append().');
    }
    if (typeof logRequests !== 'boolean') {
      throw new TypeError('logRequests must be a boolean.');
    }
    if (
      serverLog !== null &&
      (
        typeof serverLog !== OpenRouterClient.Settings.ObjectType ||
        Array.isArray(serverLog) ||
        typeof serverLog.warn !== OpenRouterClient.Settings.FunctionType
      )
    ) {
      throw new TypeError(OpenRouterClient.Settings.InvalidServerLogMessage);
    }

    if (typeof apiKeyProvider !== 'function') {
      throw new TypeError('apiKeyProvider must be a function.');
    }
    if (typeof fetchImpl !== 'function') {
      throw new TypeError('fetchImpl must be a function.');
    }
    if (typeof baseUrl !== 'string' || baseUrl.trim().length === 0) {
      throw new TypeError('baseUrl must be a non-empty string.');
    }
    if (/[\r\n\0]/.test(baseUrl)) {
      throw new RangeError('baseUrl must not contain CR, LF, or NUL characters.');
    }

    const trimmedBaseUrl = baseUrl.trim();
    let parsedBaseUrl;
    try {
      parsedBaseUrl = new URL(trimmedBaseUrl);
    } catch {
      throw new RangeError(`Invalid baseUrl: ${trimmedBaseUrl}`);
    }
    if (parsedBaseUrl.protocol !== 'http:' && parsedBaseUrl.protocol !== 'https:') {
      throw new RangeError(`baseUrl must use http or https protocol: ${trimmedBaseUrl}`);
    }
    if (parsedBaseUrl.search.length > 0 || parsedBaseUrl.hash.length > 0) {
      throw new RangeError('baseUrl must not contain query parameters or hash fragments.');
    }

    if (retryOptions === null || typeof retryOptions !== 'object' || Array.isArray(retryOptions)) {
      throw new TypeError('retryOptions must be a plain object.');
    }
    if (retryOptions.wait !== undefined && typeof retryOptions.wait !== 'function') {
      throw new TypeError('retryOptions.wait must be a function.');
    }
    if (retryOptions.notify !== undefined && retryOptions.notify !== null && typeof retryOptions.notify !== 'function') {
      throw new TypeError('retryOptions.notify must be a function.');
    }
    if (retryOptions.delaysMs !== undefined) {
      if (!Array.isArray(retryOptions.delaysMs)) {
        throw new TypeError('retryOptions.delaysMs must be an array.');
      }
      for (const delayEntry of retryOptions.delaysMs) {
        if (typeof delayEntry !== 'number' || !Number.isFinite(delayEntry) || delayEntry < 0) {
          throw new RangeError('retryOptions.delaysMs entries must be non-negative finite numbers.');
        }
      }
    }

    if (onSpend !== null && onSpend !== undefined && typeof onSpend !== 'function') {
      throw new TypeError('onSpend must be null or a function.');
    }
    const forbiddenHeaderChars = /[\u0000-\u001f\u007f]|[^\u0000-\u00ff]/;
    if (typeof appTitle !== 'string' || appTitle.trim().length === 0 || forbiddenHeaderChars.test(appTitle)) {
      throw new RangeError('appTitle must be a non-empty valid ByteString header value.');
    }
    if (typeof appReferer !== 'string' || appReferer.trim().length === 0 || forbiddenHeaderChars.test(appReferer)) {
      throw new RangeError('appReferer must be a non-empty valid ByteString header value.');
    }

    this.#replyLog = replyLog;
    this.#logRequests = logRequests;
    this.#serverLog = serverLog;
    this.#apiKeyProvider = apiKeyProvider;
    this.#fetchImpl = fetchImpl;
    this.#baseUrl = trimmedBaseUrl.replace(/\/+$/, '');
    this.#retryWait = retryOptions.wait;
    this.#retryNotify = retryOptions.notify ?? null;
    this.#retryDelaysMs = retryOptions.delaysMs;
    this.#onSpend = onSpend ?? null;
    this.#appTitle = appTitle.trim();
    this.#appReferer = appReferer.trim();
  }

  /**
   * @param {string} text
   * @param {number} offset
   * @returns {boolean}
   */
  static isMidSurrogatePair(text, offset) {
    const clientSettings = OpenRouterClient.Settings;
    if (offset <= clientSettings.Zero || offset >= text.length) {
      return false;
    }
    const prevCode = text.charCodeAt(offset - clientSettings.One);
    const nextCode = text.charCodeAt(offset);
    return (
      prevCode >= clientSettings.HighSurrogateMin &&
      prevCode <= clientSettings.HighSurrogateMax &&
      nextCode >= clientSettings.LowSurrogateMin &&
      nextCode <= clientSettings.LowSurrogateMax
    );
  }

  /**
   * @param {string | ReadonlyArray<Record<string, unknown>>} content
   * @returns {string}
   * @throws {TypeError}
   */
  static flattenMessageContent(content) {
    const clientSettings = OpenRouterClient.Settings;
    if (typeof content === clientSettings.StringType) {
      return content;
    }
    if (!Array.isArray(content)) {
      throw new TypeError(clientSettings.FlattenContentTypeError);
    }
    const textParts = [];
    for (const part of content) {
      if (!OpenRouterClient.#isPlainObject(part)) {
        throw new TypeError(clientSettings.FlattenPartTypeError);
      }
      if (part.type === clientSettings.PartTypeText) {
        if (typeof part.text !== clientSettings.StringType) {
          throw new TypeError(clientSettings.FlattenTextPartTypeError);
        }
        textParts.push(part.text);
      }
    }
    return textParts.join(clientSettings.EmptyText);
  }

  /**
   * @param {{model: string, messages: readonly {role: string, content: string, cacheable?: boolean, cacheBreakpoint?: number | null}[], temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string | null, maxTokens?: number | null, maxReasoningHeadroom?: number | null, captureReasoning?: boolean, responseFormat?: Record<string, unknown> | null, signal?: AbortSignal | null, stage: string, campaignId?: string | null, sessionId?: string | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null, onRetry?: ((info: {attempt: number, maxRetries: number, delayMs: number, reason: string}) => void | Promise<void>) | null}} [requestOptions]
   * @returns {Promise<Readonly<{text: string, refusal: string | null, refused: boolean, finishReason: string | null, usage: Readonly<{promptTokens: number, completionTokens: number, cachedTokens: number | null, cacheWriteTokens: number | null, costUsd: number | null}>, truncated: boolean, spendId: string | null, reasoningFallback: boolean, fallbackFromReasoning: string | null}>>}
   * @throws {Error}
   */
  async complete(requestOptions = {}) {
    return await this.#completeInternal(requestOptions);
  }

  /**
   * @param {{model: string, prompt: string, aspectRatio?: string, referenceImages?: ReadonlyArray<{mimeType: string, dataBase64: string}>, providerOptions?: Record<string, Record<string, string | number>>, maxPromptChars?: number, campaignId?: string | null, signal?: AbortSignal | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null}} [requestOptions]
   * @returns {Promise<Readonly<{mimeType: string, dataBase64: string, byteLength: number, model: string, usage: Readonly<{promptTokens: number, completionTokens: number, cachedTokens: number | null, cacheWriteTokens: number | null, costUsd: number | null}>, spendId: string | null}>>}
   * @throws {Error}
   */
  async generateImage(requestOptions = {}) {
    const clientSettings = OpenRouterClient.Settings;
    if (!OpenRouterClient.#isPlainObject(requestOptions)) {
      throw new TypeError(clientSettings.RequestOptionsTypeError);
    }
    this.#assertAllowedObjectKeys(
      requestOptions,
      clientSettings.GenerateImageAllowedKeys,
      clientSettings.GenerateImageUnknownKeyPrefix,
    );
    const {
      model,
      prompt,
      aspectRatio = clientSettings.DefaultAspectRatio,
      referenceImages = [],
      providerOptions = {},
      maxPromptChars = AvatarImage.Settings.MaxPromptChars,
      campaignId = null,
      signal = null,
      logContext = null,
    } = requestOptions;

    if (
      typeof model !== clientSettings.StringType ||
      model.trim().length === clientSettings.Zero ||
      clientSettings.ControlCharPattern.test(model)
    ) {
      throw new RangeError(clientSettings.InvalidModelMessage);
    }
    const normalizedModel = model.trim();
    const normalizedPrompt = AvatarImage.normalizePrompt(prompt, { maxChars: maxPromptChars });
    if (normalizedPrompt.length === clientSettings.Zero) {
      throw new RangeError(clientSettings.EmptyPromptMessage);
    }
    if (
      typeof aspectRatio !== clientSettings.StringType ||
      aspectRatio.trim().length === clientSettings.Zero ||
      clientSettings.ControlCharPattern.test(aspectRatio)
    ) {
      throw new RangeError(clientSettings.InvalidAspectRatioMessage);
    }
    const normalizedAspectRatio = aspectRatio.trim();

    if (!Array.isArray(referenceImages)) {
      throw new TypeError(clientSettings.ReferenceImagesTypeError);
    }
    if (referenceImages.length > clientSettings.MaxReferenceImages) {
      const refLimitError = new RangeError(clientSettings.ReferenceImagesLimitError);
      refLimitError.statusCode = clientSettings.HttpBadRequest;
      throw refLimitError;
    }
    const validatedReferences = [];
    for (const rawRef of referenceImages) {
      PlainObjectCheck.assert(rawRef, clientSettings.ReferenceImageEntryLabel);
      this.#assertAllowedObjectKeys(
        rawRef,
        clientSettings.ReferenceImageAllowedKeys,
        clientSettings.ReferenceImageUnknownKeyPrefix,
      );
      const decodedRef = AvatarImage.decodeAndValidate(rawRef.mimeType, rawRef.dataBase64, {
        maxBytes: AvatarImage.Settings.SceneImageMaxBytes,
      });
      validatedReferences.push({
        mimeType: decodedRef.mimeType,
        dataBase64: rawRef.dataBase64,
      });
    }

    if (!OpenRouterClient.#isPlainObject(providerOptions)) {
      throw new TypeError(clientSettings.ProviderOptionsTypeError);
    }
    const normalizedProviderMap = new Map();
    for (const rawSlug of Reflect.ownKeys(providerOptions)) {
      if (
        typeof rawSlug !== clientSettings.StringType ||
        rawSlug.trim().length === clientSettings.Zero ||
        clientSettings.ControlCharPattern.test(rawSlug)
      ) {
        throw new TypeError(clientSettings.ProviderOptionSlugError);
      }
      const trimmedSlug = rawSlug.trim();
      const rawBucket = providerOptions[rawSlug];
      if (!OpenRouterClient.#isPlainObject(rawBucket)) {
        throw new TypeError(clientSettings.ProviderOptionBucketTypeError);
      }
      this.#assertAllowedObjectKeys(
        rawBucket,
        ImageProviderOptionKey.AllValues,
        clientSettings.ProviderOptionUnknownKeyPrefix,
      );
      const bucketMap = normalizedProviderMap.get(trimmedSlug) ?? new Map();
      for (const optionKey of Object.keys(rawBucket)) {
        const optionValue = rawBucket[optionKey];
        if (typeof optionValue === clientSettings.StringType) {
          const trimmedValue = optionValue.trim();
          if (trimmedValue.length === clientSettings.Zero || clientSettings.ControlCharPattern.test(optionValue)) {
            throw new TypeError(clientSettings.ProviderOptionValueTypeError);
          }
          bucketMap.set(optionKey, trimmedValue);
        } else if (typeof optionValue === clientSettings.NumberType && Number.isFinite(optionValue)) {
          bucketMap.set(optionKey, optionValue);
        } else {
          throw new TypeError(clientSettings.ProviderOptionValueTypeError);
        }
      }
      if (bucketMap.size > clientSettings.Zero) {
        normalizedProviderMap.set(trimmedSlug, bucketMap);
      }
    }
    const normalizedProviderOptions = normalizedProviderMap.size > clientSettings.Zero
      ? Object.freeze(
        Object.fromEntries(
          [...normalizedProviderMap.entries()].map(([slug, bucketMap]) => [
            slug,
            Object.freeze(Object.fromEntries(bucketMap)),
          ]),
        ),
      )
      : null;

    let normalizedCampaignId = null;
    if (campaignId !== null && campaignId !== undefined) {
      if (typeof campaignId !== clientSettings.StringType || campaignId.trim().length === clientSettings.Zero) {
        throw new RangeError(clientSettings.InvalidCampaignIdMessage);
      }
      normalizedCampaignId = campaignId.trim();
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const normalizedLogContext = this.#normalizeLogContext(logContext);
    const effectiveLogContext = Object.freeze({
      ...normalizedLogContext,
      action: normalizedLogContext.action ?? ReplyLogAction.GenerateAvatar,
    });

    const apiKey = await this.#resolveValidatedApiKey();
    const headers = this.#buildRequestHeaders(apiKey);
    const imageOnRetry = this.#serverLog !== null
      ? (retryInfo) => {
        this.#serverLog.warn(clientSettings.LogScopeImageRetry, {
          action: effectiveLogContext.action,
          model: normalizedModel,
          attempt: retryInfo.attempt,
          maxRetries: retryInfo.maxRetries,
          delayMs: retryInfo.delayMs,
          reason: this.#scrubImagePayloads(retryInfo.reason),
        });
      }
      : null;
    const notify = this.#buildRetryNotifier(imageOnRetry, apiKey);
    const url = `${this.#baseUrl}${clientSettings.ImagesSuffix}`;

    const payload = {
      model: normalizedModel,
      prompt: normalizedPrompt,
      aspect_ratio: normalizedAspectRatio,
    };
    let logMessages;
    if (validatedReferences.length === clientSettings.Zero) {
      logMessages = [{ role: clientSettings.RoleUser, content: normalizedPrompt }];
    } else {
      payload.input_references = validatedReferences.map((referenceEntry) => ({
        type: clientSettings.PartTypeImageUrl,
        image_url: {
          url: `${clientSettings.DataUriPrefix}${referenceEntry.mimeType}${clientSettings.DataUriBase64Separator}${referenceEntry.dataBase64}`,
        },
      }));
      const logParts = [
        { type: clientSettings.PartTypeText, text: normalizedPrompt },
        ...validatedReferences.map(() => ({
          type: clientSettings.PartTypeImageUrl,
          image_url: { url: clientSettings.ImageDataUriRedacted },
        })),
      ];
      logMessages = [{ role: clientSettings.RoleUser, content: logParts }];
    }

    const logPayload = {
      model: normalizedModel,
      prompt: normalizedPrompt,
      aspect_ratio: normalizedAspectRatio,
      messages: logMessages,
    };
    if (normalizedProviderOptions !== null) {
      payload.provider = { options: normalizedProviderOptions };
      logPayload.provider = { options: normalizedProviderOptions };
    }
    const serializedBody = JSON.stringify(payload);
    const payloadBytes = Buffer.byteLength(serializedBody, clientSettings.EncodingUtf8);
    const preparedLog = {
      stage: SpendStage.Muse,
      campaignId: normalizedCampaignId,
      logContext: effectiveLogContext,
      sampling: clientSettings.EmptySampling,
      model: normalizedModel,
      apiKey,
      payload: logPayload,
    };

    const imageResult = await RetryPolicy.runWithRetry(
      async (attempt) => {
        const attemptStartedAt = Date.now();
        const fetchInit = {
          method: clientSettings.HttpMethodPost,
          headers,
          body: serializedBody,
        };
        if (signal !== null) {
          fetchInit.signal = signal;
        }

        if (typeof this.#serverLog?.info === clientSettings.FunctionType) {
          this.#serverLog.info(clientSettings.LogScopeImageRequest, {
            action: effectiveLogContext.action,
            model: normalizedModel,
            url,
            attempt,
            aspectRatio: normalizedAspectRatio,
            promptChars: normalizedPrompt.length,
            refCount: validatedReferences.length,
            payloadBytes,
            providerOptions: normalizedProviderOptions,
          });
        }

        let response;
        try {
          response = await this.#fetchImpl(url, fetchInit);
        } catch (fetchError) {
          const sanitizedFetchError = this.#sanitizeError(fetchError, apiKey);
          this.#logImageResponse(preparedLog, {
            attempt,
            durationMs: Math.max(clientSettings.Zero, Date.now() - attemptStartedAt),
            status: null,
            errorMessage: sanitizedFetchError instanceof Error
              ? sanitizedFetchError.message
              : String(sanitizedFetchError),
          });
          throw sanitizedFetchError;
        }

        const rawProviderHeader = typeof response.headers?.get === clientSettings.FunctionType
          ? response.headers.get(clientSettings.HeaderXProviderName)
          : null;
        const responseProvider = typeof rawProviderHeader === clientSettings.StringType &&
          rawProviderHeader.trim().length > clientSettings.Zero
          ? rawProviderHeader.trim()
          : null;
        this.#throwIfImageAborted(
          signal,
          preparedLog,
          attempt,
          attemptStartedAt,
          response.status,
          responseProvider,
        );

        let bodyText;
        try {
          bodyText = await response.text();
        } catch (readError) {
          const sanitizedReadError = this.#sanitizeError(readError, apiKey);
          this.#logImageResponse(preparedLog, {
            attempt,
            durationMs: Math.max(clientSettings.Zero, Date.now() - attemptStartedAt),
            status: response.status,
            provider: responseProvider,
            errorMessage: sanitizedReadError instanceof Error
              ? sanitizedReadError.message
              : String(sanitizedReadError),
          });
          throw sanitizedReadError;
        }
        this.#throwIfImageAborted(
          signal,
          preparedLog,
          attempt,
          attemptStartedAt,
          response.status,
          responseProvider,
        );

        let cachedScrubbedBodyText = null;
        const getScrubbedBodyText = () => {
          if (cachedScrubbedBodyText === null) {
            cachedScrubbedBodyText = this.#scrubImagePayloads(bodyText);
          }
          return cachedScrubbedBodyText;
        };

        if (!response.ok) {
          this.#throwLoggedImageHttpError(
            preparedLog,
            response.status,
            getScrubbedBodyText(),
            attempt,
            attemptStartedAt,
            responseProvider,
            signal,
            apiKey,
          );
        }

        let parsedBody;
        try {
          parsedBody = JSON.parse(bodyText);
        } catch (parseError) {
          const durationMs = Math.max(clientSettings.Zero, Date.now() - attemptStartedAt);
          this.#logBody(
            preparedLog,
            response.status,
            getScrubbedBodyText(),
            attempt,
            attemptStartedAt,
            responseProvider,
          );
          const safeParseMessage = this.#redactSecret(
            this.#scrubImagePayloads(parseError.message),
            apiKey,
          );
          const malformedError = new Error(`${clientSettings.MalformedJsonPrefix}${safeParseMessage}`);
          malformedError.retryable = false;
          this.#logImageResponse(preparedLog, {
            attempt,
            durationMs,
            status: response.status,
            provider: responseProvider,
            errorMessage: malformedError.message,
          });
          throw malformedError;
        }

        if (parsedBody === null || typeof parsedBody !== clientSettings.ObjectType || Array.isArray(parsedBody)) {
          const durationMs = Math.max(clientSettings.Zero, Date.now() - attemptStartedAt);
          this.#logBody(
            preparedLog,
            response.status,
            getScrubbedBodyText(),
            attempt,
            attemptStartedAt,
            responseProvider,
          );
          const invalidShapeError = new Error(clientSettings.InvalidResponseShapeMessage);
          invalidShapeError.retryable = false;
          this.#logImageResponse(preparedLog, {
            attempt,
            durationMs,
            status: response.status,
            provider: responseProvider,
            errorMessage: invalidShapeError.message,
          });
          throw invalidShapeError;
        }

        if (parsedBody.error !== undefined && parsedBody.error !== null) {
          this.#throwLoggedImageHttpError(
            preparedLog,
            response.status,
            getScrubbedBodyText(),
            attempt,
            attemptStartedAt,
            responseProvider,
            signal,
            apiKey,
          );
        }

        const firstImage = Array.isArray(parsedBody.data) &&
          parsedBody.data[clientSettings.Zero] !== null &&
          typeof parsedBody.data[clientSettings.Zero] === clientSettings.ObjectType &&
          !Array.isArray(parsedBody.data[clientSettings.Zero])
          ? parsedBody.data[clientSettings.Zero]
          : null;
        const rawBase64 = typeof firstImage?.b64_json === clientSettings.StringType &&
          firstImage.b64_json.trim().length > clientSettings.Zero
          ? firstImage.b64_json.trim()
          : null;
        const usage = this.#extractUsage(parsedBody.usage);
        const hasUsage = parsedBody.usage !== undefined && parsedBody.usage !== null;

        if (rawBase64 === null) {
          const durationMs = Math.max(clientSettings.Zero, Date.now() - attemptStartedAt);
          const missingError = new Error(clientSettings.MissingImageMessage);
          missingError.retryable = false;
          missingError.statusCode = clientSettings.HttpBadGateway;
          this.#logReply(preparedLog, {
            status: ReplyStatus.http(response.status),
            finishReason: null,
            attempt,
            durationMs,
            usage: hasUsage ? usage : null,
            text: getScrubbedBodyText(),
            provider: responseProvider,
            errorMessage: clientSettings.MissingImageMessage,
          });
          this.#logImageResponse(preparedLog, {
            attempt,
            durationMs,
            status: response.status,
            provider: responseProvider,
            errorMessage: clientSettings.MissingImageMessage,
          });
          throw missingError;
        }

        let resolvedMime = clientSettings.EmptyText;
        if (
          typeof firstImage.media_type === clientSettings.StringType &&
          firstImage.media_type.trim().length > clientSettings.Zero
        ) {
          resolvedMime = firstImage.media_type.trim().toLowerCase();
        } else {
          const probeBytes = Buffer.from(
            rawBase64.slice(clientSettings.Zero, clientSettings.MagicProbeBase64Chars),
            AvatarImage.Settings.EncodingBase64,
          );
          for (const candidateMime of AvatarImage.Settings.AllowedMimeTypes) {
            if (AvatarImage.matchesMagicBytes(candidateMime, probeBytes)) {
              resolvedMime = candidateMime;
              break;
            }
          }
        }

        let parsedImage;
        try {
          const decodedImage = AvatarImage.decodeAndValidate(resolvedMime, rawBase64, {
            maxBytes: AvatarImage.Settings.MaxGeneratedBytes,
          });
          parsedImage = Object.freeze({
            mimeType: decodedImage.mimeType,
            dataBase64: rawBase64,
            byteLength: decodedImage.byteLength,
          });
        } catch (imageError) {
          const durationMs = Math.max(clientSettings.Zero, Date.now() - attemptStartedAt);
          const rawImageMessage = imageError instanceof Error ? imageError.message : String(imageError);
          const scrubbedImageMessage = this.#redactSecret(
            this.#scrubImagePayloads(rawImageMessage),
            apiKey,
          );
          const invalidImageError = new Error(scrubbedImageMessage);
          invalidImageError.retryable = false;
          invalidImageError.statusCode = clientSettings.HttpBadGateway;
          this.#logReply(preparedLog, {
            status: ReplyStatus.http(response.status),
            finishReason: null,
            attempt,
            durationMs,
            usage: hasUsage ? usage : null,
            text: scrubbedImageMessage,
            provider: responseProvider,
            errorMessage: scrubbedImageMessage,
          });
          this.#logImageResponse(preparedLog, {
            attempt,
            durationMs,
            status: response.status,
            provider: responseProvider,
            errorMessage: scrubbedImageMessage,
          });
          throw invalidImageError;
        }

        const durationMs = Math.max(clientSettings.Zero, Date.now() - attemptStartedAt);
        const refCountSuffix = validatedReferences.length > clientSettings.Zero
          ? `${clientSettings.RefCountSummaryPrefix}${validatedReferences.length}`
          : clientSettings.EmptyText;
        const summaryReply = `Generated ${parsedImage.mimeType} (${parsedImage.byteLength} bytes), promptChars=${normalizedPrompt.length}${refCountSuffix}`;
        this.#logReply(preparedLog, {
          status: ReplyStatus.Ok,
          finishReason: null,
          attempt,
          durationMs,
          usage: hasUsage ? usage : null,
          text: summaryReply,
          provider: responseProvider,
        });
        this.#logImageResponse(preparedLog, {
          attempt,
          durationMs,
          status: response.status,
          provider: responseProvider,
          mimeType: parsedImage.mimeType,
          bytes: parsedImage.byteLength,
        });

        return {
          parsedImage,
          usage,
        };
      },
      {
        wait: this.#retryWait,
        notify,
        signal,
        delaysMs: this.#retryDelaysMs,
      },
    );

    const spendId = await this.#recordSpend({
      campaignId: normalizedCampaignId,
      stage: SpendStage.Muse,
      model: normalizedModel,
      promptChars: normalizedPrompt.length,
      usage: imageResult.usage,
    });

    return Object.freeze({
      mimeType: imageResult.parsedImage.mimeType,
      dataBase64: imageResult.parsedImage.dataBase64,
      byteLength: imageResult.parsedImage.byteLength,
      model: normalizedModel,
      usage: Object.freeze(imageResult.usage),
      spendId,
    });
  }

  /**
   * @param {{model: string, messages: readonly {role: string, content: string, cacheable?: boolean, cacheBreakpoint?: number | null}[], temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string | null, maxTokens?: number | null, maxReasoningHeadroom?: number | null, captureReasoning?: boolean, responseFormat?: Record<string, unknown> | null, signal?: AbortSignal | null, stage: string, campaignId?: string | null, sessionId?: string | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null, onRetry?: ((info: {attempt: number, maxRetries: number, delayMs: number, reason: string}) => void | Promise<void>) | null}} requestOptions
   * @param {{allowMandatoryFallback?: boolean, allowReasoningExhaustedRetry?: boolean}} [retryControl]
   * @returns {Promise<Readonly<{text: string, refusal: string | null, refused: boolean, finishReason: string | null, usage: Readonly<{promptTokens: number, completionTokens: number, cachedTokens: number | null, cacheWriteTokens: number | null, costUsd: number | null}>, truncated: boolean, spendId: string | null, reasoningFallback: boolean, fallbackFromReasoning: string | null}>>}
   * @throws {Error}
   */
  async #completeInternal(requestOptions, retryControl = {}) {
    const {
      allowMandatoryFallback = true,
      allowReasoningExhaustedRetry = true,
    } = retryControl;
    const clientSettings = OpenRouterClient.Settings;
    const prepared = await this.#prepareRequest(requestOptions, false);
    const serializedBody = JSON.stringify(prepared.payload);

    let completionResult;
    try {
      completionResult = await RetryPolicy.runWithRetry(
        async (attempt) => {
        const attemptStartedAt = Date.now();
        const fetchInit = {
          method: 'POST',
          headers: prepared.headers,
          body: serializedBody,
        };
        if (prepared.signal !== null) {
          fetchInit.signal = prepared.signal;
        }

        let response;
        try {
          response = await this.#fetchImpl(prepared.url, fetchInit);
        } catch (fetchError) {
          throw this.#sanitizeError(fetchError, prepared.apiKey);
        }
        AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);

        let bodyText;
        try {
          bodyText = await response.text();
        } catch (readError) {
          throw this.#sanitizeError(readError, prepared.apiKey);
        }
        AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);

        if (!response.ok) {
          this.#logBody(prepared, response.status, bodyText, attempt, attemptStartedAt);
          throw this.#createHttpError(response.status, bodyText, prepared.signal, prepared.apiKey);
        }

        let parsedBody;
        try {
          parsedBody = JSON.parse(bodyText);
        } catch (parseError) {
          this.#logBody(prepared, response.status, bodyText, attempt, attemptStartedAt);
          const safeParseMessage = this.#redactSecret(parseError.message, prepared.apiKey);
          const malformedError = new Error(`Malformed JSON response from OpenRouter: ${safeParseMessage}`);
          malformedError.retryable = false;
          throw malformedError;
        }

        if (parsedBody === null || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
          this.#logBody(prepared, response.status, bodyText, attempt, attemptStartedAt);
          const invalidShapeError = new Error('OpenRouter response JSON must be an object.');
          invalidShapeError.retryable = false;
          throw invalidShapeError;
        }

        const firstChoice = Array.isArray(parsedBody.choices) &&
          parsedBody.choices[0] !== null &&
          typeof parsedBody.choices[0] === 'object' &&
          !Array.isArray(parsedBody.choices[0])
          ? parsedBody.choices[0]
          : null;

        if (
          (parsedBody.error !== undefined && parsedBody.error !== null) ||
          (firstChoice !== null && firstChoice.error !== undefined && firstChoice.error !== null)
        ) {
          this.#logBody(prepared, response.status, bodyText, attempt, attemptStartedAt);
          throw this.#createHttpError(response.status, bodyText, prepared.signal, prepared.apiKey);
        }

        const rawContent = firstChoice?.message?.content;
        let refusalText =
          typeof firstChoice?.message?.refusal === clientSettings.StringType &&
          firstChoice.message.refusal.trim().length > clientSettings.Zero
            ? firstChoice.message.refusal
            : null;
        let messageContent = null;
        if (typeof rawContent === clientSettings.StringType) {
          messageContent = rawContent;
        } else if (Array.isArray(rawContent)) {
          const textParts = [];
          const refusalParts = [];
          for (const part of rawContent) {
            if (typeof part === clientSettings.StringType) {
              textParts.push(part);
            } else if (
              part !== null &&
              typeof part === clientSettings.ObjectType &&
              part.type === clientSettings.PartTypeRefusal &&
              typeof part.refusal === clientSettings.StringType
            ) {
              refusalParts.push(part.refusal);
            } else if (
              part !== null &&
              typeof part === clientSettings.ObjectType &&
              typeof part.text === clientSettings.StringType &&
              (
                !part.type ||
                part.type === clientSettings.PartTypeText ||
                part.type === clientSettings.PartTypeOutputText
              )
            ) {
              textParts.push(part.text);
            }
          }
          messageContent = textParts.join(clientSettings.EmptyText);
          const joinedRefusalParts = refusalParts.join(clientSettings.EmptyText);
          if (refusalText === null && joinedRefusalParts.trim().length > clientSettings.Zero) {
            refusalText = joinedRefusalParts;
          }
        }

        const finishReason =
          typeof firstChoice?.finish_reason === clientSettings.StringType &&
          firstChoice.finish_reason.length > clientSettings.Zero
            ? firstChoice.finish_reason
            : null;
        const refused = RefusalDetector.isApiRefusal({ finishReason, refusalText });

        if (
          !refused &&
          finishReason === clientSettings.FinishReasonLength &&
          prepared.payload.reasoning !== undefined &&
          prepared.payload.reasoning.effort !== ReasoningEffort.None &&
          (
            typeof messageContent !== clientSettings.StringType ||
            messageContent.trim().length === clientSettings.Zero
          )
        ) {
          const hasUsage = parsedBody.usage !== undefined && parsedBody.usage !== null;
          const exhaustedUsage = hasUsage ? this.#extractUsage(parsedBody.usage) : null;
          const maxTokensLabel = prepared.payload.max_tokens ?? clientSettings.UnknownMaxTokensLabel;
          const reasoningExhaustedError = new Error(
            `${clientSettings.ReasoningExhaustedPrefix}${maxTokensLabel}${clientSettings.ReasoningExhaustedSuffix}`,
          );
          reasoningExhaustedError.retryable = false;
          reasoningExhaustedError.reasoningExhausted = true;
          reasoningExhaustedError.exhaustedUsage = exhaustedUsage;
          const exhaustedReasoningCapture = this.#extractReasoningCapture(prepared, parsedBody, firstChoice);
          this.#logReply(prepared, {
            status: ReplyStatus.http(response.status),
            finishReason,
            attempt,
            durationMs: Math.max(clientSettings.Zero, Date.now() - attemptStartedAt),
            usage: exhaustedUsage,
            text: bodyText,
            errorMessage: reasoningExhaustedError.message,
            ...exhaustedReasoningCapture,
          });
          throw reasoningExhaustedError;
        }

        if (typeof messageContent !== clientSettings.StringType) {
          if (refused) {
            messageContent = clientSettings.EmptyText;
          } else {
            this.#logBody(prepared, response.status, bodyText, attempt, attemptStartedAt);
            const missingContentError = new Error(clientSettings.MissingContentMessage);
            missingContentError.retryable = false;
            throw missingContentError;
          }
        }

        const usage = this.#extractUsage(parsedBody.usage);
        const reasoningCapture = this.#extractReasoningCapture(prepared, parsedBody, firstChoice);
        this.#logReply(prepared, {
          status: ReplyStatus.Ok,
          finishReason,
          attempt,
          durationMs: Math.max(clientSettings.Zero, Date.now() - attemptStartedAt),
          usage: parsedBody.usage !== undefined && parsedBody.usage !== null ? usage : null,
          text: messageContent,
          ...reasoningCapture,
        });

        return {
          text: messageContent,
          refusal: refusalText,
          refused,
          finishReason,
          usage,
        };
      },
        {
          wait: this.#retryWait,
          notify: prepared.notify,
          signal: prepared.signal,
          delaysMs: this.#retryDelaysMs,
        },
      );
    } catch (error) {
      if (
        error !== null &&
        typeof error === clientSettings.ObjectType &&
        error.reasoningExhausted === true &&
        error.exhaustedUsage !== null &&
        error.exhaustedUsage !== undefined
      ) {
        const exhaustedSpendId = await this.#recordSpend({
          campaignId: prepared.campaignId,
          stage: prepared.stage,
          model: prepared.model,
          promptChars: prepared.promptChars,
          usage: error.exhaustedUsage,
        });
        error.spendId = exhaustedSpendId;
      }
      if (allowMandatoryFallback && this.#shouldFallbackMandatoryReasoning(prepared, error)) {
        AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);
        return await this.#completeInternal(
          { ...requestOptions, reasoning: ReasoningEffort.Minimal },
          { allowMandatoryFallback: false, allowReasoningExhaustedRetry: false },
        );
      }
      if (
        allowReasoningExhaustedRetry &&
        error !== null &&
        typeof error === clientSettings.ObjectType &&
        error.reasoningExhausted === true
      ) {
        AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);
        this.#serverLog?.warn(clientSettings.LogScopeReasoningFallback, {
          model: prepared.model,
          stage: prepared.stage,
          fromReasoning: prepared.sampling.reasoning,
          maxTokens: prepared.sampling.maxTokens,
        });
        const fallbackLogContext = ReplyLog.mergeContext(
          prepared.logContext,
          ReplyLogAction.ReasoningFallback,
          { overrideAction: true },
        );
        let retryResult;
        try {
          retryResult = await this.#completeInternal(
            { ...requestOptions, reasoning: ReasoningEffort.None, logContext: fallbackLogContext },
            { allowMandatoryFallback: false, allowReasoningExhaustedRetry: false },
          );
        } catch (retryError) {
          if (AbortError.is(retryError) || prepared.signal?.aborted === true) {
            throw retryError;
          }
          if (
            this.#isMandatoryReasoningError(retryError) ||
            (
              retryError !== null &&
              typeof retryError === clientSettings.ObjectType &&
              retryError.message === clientSettings.MissingContentMessage
            )
          ) {
            throw error;
          }
          throw retryError;
        }
        if (
          !retryResult.refused &&
          retryResult.truncated &&
          retryResult.text.trim().length === clientSettings.Zero
        ) {
          throw error;
        }
        return Object.freeze({
          ...retryResult,
          reasoningFallback: true,
          fallbackFromReasoning: prepared.sampling.reasoning,
        });
      }
      throw error;
    }

    const spendId = await this.#recordSpend({
      campaignId: prepared.campaignId,
      stage: prepared.stage,
      model: prepared.model,
      promptChars: prepared.promptChars,
      usage: completionResult.usage,
    });

    return Object.freeze({
      text: completionResult.text,
      refusal: completionResult.refusal,
      refused: completionResult.refused,
      finishReason: completionResult.finishReason,
      usage: Object.freeze(completionResult.usage),
      truncated: completionResult.finishReason === OpenRouterClient.Settings.FinishReasonLength,
      spendId,
      reasoningFallback: false,
      fallbackFromReasoning: null,
    });
  }

  /**
   * @param {{model: string, messages: readonly {role: string, content: string, cacheable?: boolean, cacheBreakpoint?: number | null}[], temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string | null, maxTokens?: number | null, maxReasoningHeadroom?: number | null, signal?: AbortSignal | null, stage: string, campaignId?: string | null, sessionId?: string | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null, onDelta?: ((delta: string) => void | Promise<void>) | null, onRetry?: ((info: {attempt: number, maxRetries: number, delayMs: number, reason: string}) => void | Promise<void>) | null}} [requestOptions]
   * @returns {Promise<Readonly<{text: string, refusal: string | null, refused: boolean, finishReason: string | null, usage: Readonly<{promptTokens: number, completionTokens: number, cachedTokens: number | null, cacheWriteTokens: number | null, costUsd: number | null}>, truncated: boolean, spendId: string | null}>>}
   * @throws {Error}
   */
  async stream(requestOptions = {}) {
    const prepared = await this.#prepareRequest(requestOptions, true);
    const onDelta = prepared.onDelta;
    const serializedBody = JSON.stringify(prepared.payload);

    let streamResult;
    try {
      streamResult = await RetryPolicy.runWithRetry(
        async (attempt) => {
        const attemptStartedAt = Date.now();
        const fetchInit = {
          method: 'POST',
          headers: prepared.headers,
          body: serializedBody,
        };
        if (prepared.signal !== null) {
          fetchInit.signal = prepared.signal;
        }

        let response;
        try {
          response = await this.#fetchImpl(prepared.url, fetchInit);
        } catch (fetchError) {
          throw this.#sanitizeError(fetchError, prepared.apiKey);
        }
        AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);

        if (!response.ok) {
          let bodyText;
          try {
            bodyText = await response.text();
          } catch (readBodyError) {
            throw this.#sanitizeError(readBodyError, prepared.apiKey);
          }
          AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);
          this.#logBody(prepared, response.status, bodyText, attempt, attemptStartedAt);
          throw this.#createHttpError(response.status, bodyText, prepared.signal, prepared.apiKey);
        }

        const rawContentType = response.headers?.get?.('content-type') ?? '';
        const mimeType = rawContentType.split(';', 1)[0].trim().toLowerCase();
        if (mimeType === 'application/json' || mimeType === 'text/json') {
          let bodyText;
          try {
            bodyText = await response.text();
          } catch (readBodyError) {
            throw this.#sanitizeError(readBodyError, prepared.apiKey);
          }
          AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);
          this.#logBody(prepared, response.status, bodyText, attempt, attemptStartedAt);
          throw this.#createHttpError(response.status, bodyText, prepared.signal, prepared.apiKey);
        }

        if (response.body === null || response.body === undefined || typeof response.body.getReader !== 'function') {
          const missingBodyError = new Error('OpenRouter streaming response has no readable body.');
          missingBodyError.retryable = false;
          throw missingBodyError;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8', { fatal: false });
        const maxNonSseBufferChars = 65536;
        const clientSettings = OpenRouterClient.Settings;
        let lineBuffer = clientSettings.EmptyText;
        let skipNextNewline = false;
        let eventDataLines = [];
        let sawSseFrame = false;
        let bufferedNonSseText = clientSettings.EmptyText;
        let accumulatedText = clientSettings.EmptyText;
        let accumulatedRefusal = clientSettings.EmptyText;
        let finishReason = null;
        let usage = this.#extractUsage(null);
        let receivedUsage = false;
        let bytesEmitted = 0;
        let readerClosed = false;
        let readerCancelled = false;
        let streamDone = false;
        let readFailed = false;

        try {
          while (!streamDone) {
            AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);

            let readResult;
            try {
              readResult = await reader.read();
            } catch (readError) {
              readFailed = true;
              throw this.#sanitizeError(readError, prepared.apiKey);
            }

            const { value, done } = readResult;
            if (done) {
              readerClosed = true;
            }

            let decodedText = '';
            if (value !== undefined) {
              decodedText = typeof value === 'string'
                ? value
                : decoder.decode(value, { stream: !done });
            }
            if (done) {
              decodedText += decoder.decode();
            }

            const completedLines = [];
            for (let charIndex = 0; charIndex < decodedText.length; charIndex += 1) {
              const currentChar = decodedText[charIndex];
              if (skipNextNewline) {
                skipNextNewline = false;
                if (currentChar === '\n') {
                  continue;
                }
              }
              if (currentChar === '\r') {
                completedLines.push(lineBuffer);
                lineBuffer = '';
                skipNextNewline = true;
              } else if (currentChar === '\n') {
                completedLines.push(lineBuffer);
                lineBuffer = '';
              } else {
                lineBuffer += currentChar;
              }
            }
            if (done && lineBuffer.length > 0) {
              completedLines.push(lineBuffer);
              lineBuffer = '';
            }
            if (done) {
              completedLines.push('');
            }

            for (const line of completedLines) {
              if (line.length === 0) {
                if (eventDataLines.length === 0) {
                  continue;
                }
                AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);

                const payloadText = eventDataLines.join('\n');
                eventDataLines = [];
                if (payloadText.trim().length === 0) {
                  continue;
                }
                if (payloadText.trim() === '[DONE]') {
                  sawSseFrame = true;
                  streamDone = true;
                  if (!readerClosed && !readerCancelled) {
                    readerCancelled = true;
                    await this.#cancelReaderSafely(reader);
                  }
                  break;
                }

                let frame;
                try {
                  frame = JSON.parse(payloadText);
                } catch (parseError) {
                  const safeParseMessage = this.#redactSecret(parseError.message, prepared.apiKey);
                  const malformedFrameError = new Error(`Malformed SSE JSON frame from OpenRouter: ${safeParseMessage}`);
                  malformedFrameError.retryable = false;
                  malformedFrameError.bytesEmitted = bytesEmitted;
                  throw malformedFrameError;
                }

                if (frame === null || typeof frame !== 'object' || Array.isArray(frame)) {
                  const invalidFrameError = new Error('OpenRouter SSE frame must be a JSON object.');
                  invalidFrameError.retryable = false;
                  invalidFrameError.bytesEmitted = bytesEmitted;
                  throw invalidFrameError;
                }

                sawSseFrame = true;

                const choice = Array.isArray(frame.choices) &&
                  frame.choices[0] !== null &&
                  typeof frame.choices[0] === 'object' &&
                  !Array.isArray(frame.choices[0])
                  ? frame.choices[0]
                  : null;
                const streamErrorPayload = frame.error !== undefined && frame.error !== null
                  ? frame.error
                  : (choice !== null && choice.error !== undefined && choice.error !== null ? choice.error : null);

                if (streamErrorPayload !== null) {
                  let rawMessage = 'OpenRouter mid-stream error';
                  if (typeof streamErrorPayload === 'string' && streamErrorPayload.trim().length > 0) {
                    rawMessage = streamErrorPayload.trim();
                  } else if (typeof streamErrorPayload?.message === 'string' && streamErrorPayload.message.trim().length > 0) {
                    rawMessage = streamErrorPayload.message.trim();
                  } else if (streamErrorPayload?.code !== undefined) {
                    rawMessage = `OpenRouter mid-stream error (${String(streamErrorPayload.code)})`;
                  }
                  const midStreamError = new Error(this.#redactSecret(rawMessage, prepared.apiKey));
                  midStreamError.retryable = false;
                  midStreamError.midStreamError = true;
                  midStreamError.bytesEmitted = bytesEmitted;
                  if (
                    RefusalDetector.isHttpModerationError(null, rawMessage) ||
                    RefusalDetector.isHttpModerationError(null, payloadText)
                  ) {
                    midStreamError.isContentRefusal = true;
                  }
                  throw midStreamError;
                }

                if (frame.usage !== undefined && frame.usage !== null) {
                  usage = this.#extractUsage(frame.usage);
                  receivedUsage = true;
                }

                if (choice !== null) {
                  if (typeof choice.finish_reason === clientSettings.StringType && choice.finish_reason.length > clientSettings.Zero) {
                    finishReason = choice.finish_reason;
                  }
                  const deltaRefusal = choice.delta?.refusal;
                  if (typeof deltaRefusal === clientSettings.StringType && deltaRefusal.length > clientSettings.Zero) {
                    accumulatedRefusal += deltaRefusal;
                  }
                  const delta = choice.delta?.content;
                  if (typeof delta === 'string' && delta.length > 0) {
                    accumulatedText += delta;
                    bytesEmitted += Buffer.byteLength(delta, 'utf8');
                    if (onDelta !== null) {
                      try {
                        await onDelta(delta);
                      } catch (callbackError) {
                        const sanitizedCallbackError = this.#sanitizeError(callbackError, prepared.apiKey);
                        if (
                          sanitizedCallbackError !== null &&
                          typeof sanitizedCallbackError === 'object' &&
                          Object.isExtensible(sanitizedCallbackError)
                        ) {
                          sanitizedCallbackError.retryable = false;
                          sanitizedCallbackError.bytesEmitted = bytesEmitted;
                        }
                        throw sanitizedCallbackError;
                      }
                      AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);
                    }
                  }
                }
                continue;
              }

              if (line.startsWith(':')) {
                continue;
              }
              if (line.startsWith('data:')) {
                const afterColon = line.slice(5);
                const fieldValue = afterColon.startsWith(' ') ? afterColon.slice(1) : afterColon;
                if (eventDataLines.length === 0 && fieldValue.trim() === '[DONE]') {
                  sawSseFrame = true;
                  streamDone = true;
                  if (!readerClosed && !readerCancelled) {
                    readerCancelled = true;
                    await this.#cancelReaderSafely(reader);
                  }
                  break;
                }
                eventDataLines.push(fieldValue);
                continue;
              }
              if (line.startsWith('event:') || line.startsWith('id:') || line.startsWith('retry:')) {
                continue;
              }

              if (!sawSseFrame && bufferedNonSseText.length < maxNonSseBufferChars) {
                const separator = bufferedNonSseText.length > 0 ? '\n' : '';
                const remainingCapacity = maxNonSseBufferChars - bufferedNonSseText.length;
                bufferedNonSseText += `${separator}${line}`.slice(0, remainingCapacity);
              }
            }

            if (done) {
              streamDone = true;
            }
          }

          AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);

          if (!sawSseFrame) {
            const trimmedNonSse = bufferedNonSseText.trim();
            if (trimmedNonSse.length > 0) {
              let parsedNonSse = null;
              try {
                parsedNonSse = JSON.parse(trimmedNonSse);
              } catch (parseError) {
                if (!(parseError instanceof SyntaxError)) {
                  throw parseError;
                }
              }
              const hasTopLevelError =
                parsedNonSse !== null &&
                typeof parsedNonSse === 'object' &&
                !Array.isArray(parsedNonSse) &&
                parsedNonSse.error !== undefined &&
                parsedNonSse.error !== null;
              const hasChoiceError =
                parsedNonSse !== null &&
                typeof parsedNonSse === 'object' &&
                !Array.isArray(parsedNonSse) &&
                Array.isArray(parsedNonSse.choices) &&
                parsedNonSse.choices[0] !== null &&
                typeof parsedNonSse.choices[0] === 'object' &&
                parsedNonSse.choices[0].error !== undefined &&
                parsedNonSse.choices[0].error !== null;

              this.#logBody(prepared, response.status, trimmedNonSse, attempt, attemptStartedAt);
              if (hasTopLevelError || hasChoiceError) {
                throw this.#createHttpError(response.status, trimmedNonSse, prepared.signal, prepared.apiKey);
              }

              const nonSseError = new Error(
                `OpenRouter returned non-SSE response: ${this.#redactSecret(trimmedNonSse.slice(0, 300), prepared.apiKey)}`,
              );
              nonSseError.retryable = false;
              throw nonSseError;
            }

            const emptyStreamError = new Error('OpenRouter SSE stream ended before any data frame.');
            emptyStreamError.retryable = bytesEmitted === 0;
            throw emptyStreamError;
          }

          this.#logReply(prepared, {
            status: ReplyStatus.Ok,
            finishReason,
            attempt,
            durationMs: Math.max(OpenRouterClient.Settings.Zero, Date.now() - attemptStartedAt),
            usage: receivedUsage ? usage : null,
            text: accumulatedText,
          });

          const refusal = accumulatedRefusal.length > clientSettings.Zero ? accumulatedRefusal : null;
          const refused = RefusalDetector.isApiRefusal({ finishReason, refusalText: refusal });

          return {
            text: accumulatedText,
            refusal,
            refused,
            finishReason,
            usage,
          };
        } catch (streamError) {
          if (!readerClosed && !readerCancelled) {
            readerCancelled = true;
            await this.#cancelReaderSafely(reader);
          }
          const sanitizedError = this.#sanitizeError(streamError, prepared.apiKey);
          const isAborted = streamError?.name === AbortError.Settings.Name || prepared.signal?.aborted === true;
          if (accumulatedText.length > 0 || streamError?.midStreamError === true) {
            let failureStatus = ReplyStatus.StreamError;
            if (isAborted) {
              failureStatus = ReplyStatus.Aborted;
            } else if (readFailed) {
              failureStatus = ReplyStatus.NetworkError;
            }
            this.#logReply(prepared, {
              status: failureStatus,
              finishReason,
              attempt,
              durationMs: Math.max(OpenRouterClient.Settings.Zero, Date.now() - attemptStartedAt),
              usage: receivedUsage ? usage : null,
              text: accumulatedText,
              errorMessage: this.#redactSecret(String(sanitizedError?.message ?? sanitizedError), prepared.apiKey),
            });
          }
          if (receivedUsage) {
            await this.#recordSpend({
              campaignId: prepared.campaignId,
              stage: prepared.stage,
              model: prepared.model,
              promptChars: prepared.promptChars,
              usage,
            });
          }
          if (bytesEmitted > 0) {
            if (
              sanitizedError !== null &&
              typeof sanitizedError === 'object' &&
              Object.isExtensible(sanitizedError)
            ) {
              sanitizedError.retryable = false;
              sanitizedError.bytesEmitted = bytesEmitted;
              throw sanitizedError;
            }
            const wrappedError = new Error(this.#redactSecret(String(sanitizedError), prepared.apiKey));
            wrappedError.retryable = false;
            wrappedError.bytesEmitted = bytesEmitted;
            if (sanitizedError?.isContentRefusal === true) {
              wrappedError.isContentRefusal = true;
            }
            throw wrappedError;
          }
          throw sanitizedError;
        } finally {
          reader.releaseLock();
        }
      },
        {
          wait: this.#retryWait,
          notify: prepared.notify,
          signal: prepared.signal,
          delaysMs: this.#retryDelaysMs,
        },
      );
    } catch (error) {
      if (this.#shouldFallbackMandatoryReasoning(prepared, error)) {
        AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage);
        this.#serverLog?.warn(OpenRouterClient.Settings.LogScopeReasoningMandatoryRetry, {
          model: prepared.model,
          stage: prepared.stage,
        });
        return await this.stream({ ...requestOptions, reasoning: ReasoningEffort.Minimal });
      }
      throw error;
    }

    const spendId = await this.#recordSpend({
      campaignId: prepared.campaignId,
      stage: prepared.stage,
      model: prepared.model,
      promptChars: prepared.promptChars,
      usage: streamResult.usage,
    });

    return Object.freeze({
      text: streamResult.text,
      refusal: streamResult.refusal,
      refused: streamResult.refused,
      finishReason: streamResult.finishReason,
      usage: Object.freeze(streamResult.usage),
      truncated: streamResult.finishReason === OpenRouterClient.Settings.FinishReasonLength,
      spendId,
    });
  }

  /**
   * @param {unknown} error
   * @returns {boolean}
   */
  #isMandatoryReasoningError(error) {
    const clientSettings = OpenRouterClient.Settings;
    if (error === null || typeof error !== clientSettings.ObjectType) {
      return false;
    }
    if (
      error.status === clientSettings.HttpBadRequest &&
      typeof error.bodyText === clientSettings.StringType &&
      clientSettings.MandatoryReasoningPattern.test(error.bodyText)
    ) {
      return true;
    }
    if (
      error.status === clientSettings.HttpOk &&
      typeof error.reason === clientSettings.StringType &&
      clientSettings.HttpBadRequestReasonPattern.test(error.reason) &&
      typeof error.bodyText === clientSettings.StringType &&
      clientSettings.MandatoryReasoningPattern.test(error.bodyText)
    ) {
      return true;
    }
    if (
      error.midStreamError === true &&
      error.bytesEmitted === clientSettings.Zero &&
      typeof error.message === clientSettings.StringType &&
      clientSettings.MandatoryReasoningPattern.test(error.message)
    ) {
      return true;
    }
    return false;
  }

  /**
   * @param {{payload: {reasoning?: {effort: string, exclude: boolean}}}} prepared
   * @param {unknown} error
   * @returns {boolean}
   */
  #shouldFallbackMandatoryReasoning(prepared, error) {
    return (
      prepared.payload.reasoning?.effort === ReasoningEffort.None &&
      this.#isMandatoryReasoningError(error)
    );
  }

  /**
   * @param {{model?: string, messages?: readonly {role: string, content: string, cacheable?: boolean, cacheBreakpoint?: number | null}[], temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string | null, maxTokens?: number | null, maxReasoningHeadroom?: number | null, captureReasoning?: boolean, responseFormat?: Record<string, unknown> | null, onDelta?: ((delta: string) => void | Promise<void>) | null, signal?: AbortSignal | null, stage?: string, campaignId?: string | null, sessionId?: string | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null, onRetry?: ((info: {attempt: number, maxRetries: number, delayMs: number, reason: string}) => void | Promise<void>) | null}} requestOptions
   * @param {boolean} isStream
   * @returns {Promise<{url: string, apiKey: string, model: string, stage: string, campaignId: string | null, logContext: Readonly<{runId: string | null, turnSeq: number | null, action: string | null, characterName: string | null, campaignTitle: string | null}>, sampling: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string | null, maxTokens: number | null}>, promptChars: number, captureReasoning: boolean, signal: AbortSignal | null, onDelta: ((delta: string) => void | Promise<void>) | null, notify: ((info: {attempt: number, maxRetries: number, delayMs: number, reason: string}) => Promise<void>) | undefined, headers: Record<string, string>, payload: {model: string, messages: readonly {role: string, content: string | readonly object[]}[], stream: boolean, usage: {include: boolean}, session_id?: string, temperature?: number, min_p?: number, frequency_penalty?: number, presence_penalty?: number, reasoning?: {effort: string, exclude: boolean}, max_tokens?: number, response_format?: Record<string, unknown>}}>}
   * @throws {Error}
   */
  async #prepareRequest(requestOptions, isStream) {
    const clientSettings = OpenRouterClient.Settings;
    if (requestOptions === null || typeof requestOptions !== 'object' || Array.isArray(requestOptions)) {
      throw new TypeError('Request options must be a plain object.');
    }

    const {
      model,
      messages,
      temperature,
      minP,
      frequencyPenalty,
      presencePenalty,
      reasoning,
      maxTokens,
      maxReasoningHeadroom = null,
      captureReasoning = false,
      responseFormat,
      onDelta = null,
      signal = null,
      stage,
      campaignId = null,
      sessionId,
      logContext = null,
      onRetry = null,
    } = requestOptions;

    if (typeof model !== 'string' || model.trim().length === 0 || /[\r\n\0]/.test(model)) {
      throw new RangeError('model must be a non-empty single-line string.');
    }
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new RangeError('messages must be a non-empty array.');
    }

    const normalizedMessages = [];
    let promptChars = clientSettings.Zero;
    for (const messageEntry of messages) {
      if (!OpenRouterClient.#isPlainObject(messageEntry)) {
        throw new TypeError('Each message must be a plain object.');
      }
      this.#assertAllowedObjectKeys(
        messageEntry,
        clientSettings.AllowedMessageKeys,
        clientSettings.MessageUnknownKeyPrefix,
      );
      if (typeof messageEntry.role !== clientSettings.StringType || messageEntry.role.trim().length === clientSettings.Zero) {
        throw new RangeError('Each message must have a non-empty role string.');
      }
      if (typeof messageEntry.content !== clientSettings.StringType) {
        throw new TypeError('Each message must have a string content.');
      }
      if (messageEntry.cacheable !== undefined && typeof messageEntry.cacheable !== clientSettings.BooleanType) {
        throw new TypeError(clientSettings.MessageCacheableTypeError);
      }
      const isCacheable = messageEntry.cacheable === true;
      const hasBreakpoint = messageEntry.cacheBreakpoint !== undefined && messageEntry.cacheBreakpoint !== null;
      if (hasBreakpoint) {
        if (
          typeof messageEntry.cacheBreakpoint !== clientSettings.NumberType ||
          !Number.isSafeInteger(messageEntry.cacheBreakpoint)
        ) {
          throw new TypeError(clientSettings.MessageCacheBreakpointTypeError);
        }
        if (
          messageEntry.cacheBreakpoint <= clientSettings.Zero ||
          messageEntry.cacheBreakpoint > messageEntry.content.length
        ) {
          throw new RangeError(clientSettings.MessageCacheBreakpointRangeError);
        }
        if (OpenRouterClient.isMidSurrogatePair(messageEntry.content, messageEntry.cacheBreakpoint)) {
          throw new RangeError(clientSettings.MessageCacheBreakpointSurrogateError);
        }
      }
      if (isCacheable && hasBreakpoint) {
        throw new RangeError(clientSettings.MessageCacheExclusiveError);
      }
      const rawContent = messageEntry.content;
      promptChars += rawContent.length;
      let serializedContent = rawContent;
      if (isCacheable && rawContent.length > clientSettings.Zero) {
        serializedContent = [
          {
            type: clientSettings.PartTypeText,
            text: rawContent,
            cache_control: clientSettings.CacheControlEphemeral,
          },
        ];
      } else if (hasBreakpoint) {
        const prefixText = rawContent.slice(clientSettings.Zero, messageEntry.cacheBreakpoint);
        const suffixText = rawContent.slice(messageEntry.cacheBreakpoint);
        serializedContent = suffixText.length > clientSettings.Zero
          ? [
              {
                type: clientSettings.PartTypeText,
                text: prefixText,
                cache_control: clientSettings.CacheControlEphemeral,
              },
              {
                type: clientSettings.PartTypeText,
                text: suffixText,
              },
            ]
          : [
              {
                type: clientSettings.PartTypeText,
                text: prefixText,
                cache_control: clientSettings.CacheControlEphemeral,
              },
            ];
      }
      normalizedMessages.push({
        role: messageEntry.role.trim(),
        content: serializedContent,
      });
    }

    SpendStage.label(stage);

    let normalizedCampaignId = null;
    if (campaignId !== null && campaignId !== undefined) {
      if (typeof campaignId !== clientSettings.StringType || campaignId.trim().length === clientSettings.Zero) {
        throw new RangeError(clientSettings.InvalidCampaignIdMessage);
      }
      normalizedCampaignId = campaignId.trim();
    }

    let candidateSessionId = null;
    if (sessionId !== undefined) {
      if (sessionId === null) {
        candidateSessionId = null;
      } else if (typeof sessionId !== clientSettings.StringType) {
        throw new TypeError(clientSettings.SessionIdTypeError);
      } else if (clientSettings.ControlCharPattern.test(sessionId)) {
        throw new RangeError(clientSettings.SessionIdRangeError);
      } else {
        candidateSessionId = sessionId.trim();
      }
    } else if (normalizedCampaignId !== null) {
      if (clientSettings.ControlCharPattern.test(campaignId)) {
        throw new RangeError(clientSettings.SessionIdRangeError);
      }
      candidateSessionId = `${normalizedCampaignId}${clientSettings.SessionIdSeparator}${stage}`;
    }
    if (candidateSessionId !== null) {
      if (
        candidateSessionId.length === clientSettings.Zero ||
        candidateSessionId.length > clientSettings.MaxSessionIdLength
      ) {
        throw new RangeError(clientSettings.SessionIdRangeError);
      }
    }

    if (temperature !== undefined && temperature !== null) {
      if (typeof temperature !== 'number' || !Number.isFinite(temperature) || temperature < 0) {
        throw new RangeError('temperature must be a non-negative finite number.');
      }
    }
    if (minP !== undefined && minP !== null) {
      if (
        typeof minP !== clientSettings.NumberType ||
        !Number.isFinite(minP) ||
        minP < clientSettings.MinPMin ||
        minP > clientSettings.MinPMax
      ) {
        throw new RangeError(clientSettings.MinPError);
      }
    }
    const penaltyEntries = [
      {
        value: frequencyPenalty,
        payloadKey: clientSettings.PayloadFrequencyPenaltyKey,
        errorMessage: clientSettings.FrequencyPenaltyError,
      },
      {
        value: presencePenalty,
        payloadKey: clientSettings.PayloadPresencePenaltyKey,
        errorMessage: clientSettings.PresencePenaltyError,
      },
    ];
    for (const penaltyEntry of penaltyEntries) {
      if (penaltyEntry.value !== undefined && penaltyEntry.value !== null) {
        if (
          typeof penaltyEntry.value !== clientSettings.NumberType ||
          !Number.isFinite(penaltyEntry.value) ||
          penaltyEntry.value < clientSettings.PenaltyMin ||
          penaltyEntry.value > clientSettings.PenaltyMax
        ) {
          throw new RangeError(penaltyEntry.errorMessage);
        }
      }
    }
    if (reasoning !== undefined && reasoning !== null) {
      if (typeof reasoning !== clientSettings.StringType) {
        throw new TypeError(clientSettings.ReasoningTypeError);
      }
      ReasoningEffort.label(reasoning);
    }
    if (maxTokens !== undefined && maxTokens !== null) {
      if (!Number.isInteger(maxTokens) || maxTokens <= 0) {
        throw new RangeError('maxTokens must be a positive integer.');
      }
    }
    if (maxReasoningHeadroom !== null && maxReasoningHeadroom !== undefined) {
      if (
        typeof maxReasoningHeadroom !== clientSettings.NumberType ||
        !Number.isSafeInteger(maxReasoningHeadroom) ||
        maxReasoningHeadroom < clientSettings.Zero
      ) {
        throw new RangeError(clientSettings.MaxReasoningHeadroomError);
      }
    }
    if (!isStream && responseFormat !== undefined && responseFormat !== null) {
      if (typeof responseFormat !== 'object' || Array.isArray(responseFormat)) {
        throw new TypeError('responseFormat must be a plain object.');
      }
    }
    if (isStream && onDelta !== null && typeof onDelta !== 'function') {
      throw new TypeError('onDelta must be null or a function.');
    }
    if (signal !== null && signal !== undefined) {
      if (typeof signal !== 'object' || typeof signal.aborted !== 'boolean') {
        throw new TypeError('signal must be an AbortSignal.');
      }
    }
    if (onRetry !== null && onRetry !== undefined && typeof onRetry !== 'function') {
      throw new TypeError('onRetry must be null or a function.');
    }
    if (typeof captureReasoning !== clientSettings.BooleanType) {
      throw new TypeError(clientSettings.CaptureReasoningTypeError);
    }
    if (isStream && captureReasoning) {
      throw new TypeError(clientSettings.CaptureReasoningStreamError);
    }

    const normalizedLogContext = this.#normalizeLogContext(logContext);

    const normalizedReasoning = reasoning === undefined || reasoning === null || reasoning === ReasoningEffort.Default
      ? null
      : reasoning;
    let effectiveMaxTokens = maxTokens ?? null;
    if (
      effectiveMaxTokens !== null &&
      normalizedReasoning !== null &&
      normalizedReasoning !== ReasoningEffort.None &&
      Object.hasOwn(clientSettings.ReasoningMaxTokensHeadroom, normalizedReasoning)
    ) {
      const rawHeadroom = clientSettings.ReasoningMaxTokensHeadroom[normalizedReasoning];
      const appliedHeadroom = maxReasoningHeadroom === null || maxReasoningHeadroom === undefined
        ? rawHeadroom
        : Math.min(rawHeadroom, maxReasoningHeadroom);
      effectiveMaxTokens += appliedHeadroom;
    }

    const sampling = Object.freeze({
      temperature: temperature ?? null,
      minP: minP ?? null,
      frequencyPenalty: frequencyPenalty ?? null,
      presencePenalty: presencePenalty ?? null,
      reasoning: normalizedReasoning,
      maxTokens: effectiveMaxTokens,
    });

    const apiKey = await this.#resolveValidatedApiKey();

    const normalizedModel = model.trim();
    const payload = {
      model: normalizedModel,
      messages: normalizedMessages,
      stream: isStream,
      usage: { include: true },
    };
    if (candidateSessionId !== null) {
      payload.session_id = candidateSessionId;
    }
    if (temperature !== undefined && temperature !== null) {
      payload.temperature = temperature;
    }
    if (minP !== undefined && minP !== null) {
      payload.min_p = minP;
    }
    for (const penaltyEntry of penaltyEntries) {
      if (penaltyEntry.value !== undefined && penaltyEntry.value !== null) {
        payload[penaltyEntry.payloadKey] = penaltyEntry.value === clientSettings.Zero
          ? clientSettings.Zero
          : penaltyEntry.value;
      }
    }
    if (normalizedReasoning !== null) {
      payload.reasoning = {
        effort: normalizedReasoning,
        exclude: !(
          captureReasoning &&
          this.#replyLog !== null &&
          normalizedReasoning !== ReasoningEffort.None
        ),
      };
    }
    if (effectiveMaxTokens !== null) {
      payload.max_tokens = effectiveMaxTokens;
    }
    if (!isStream && responseFormat !== undefined && responseFormat !== null) {
      payload.response_format = responseFormat;
    }

    const notify = this.#buildRetryNotifier(onRetry, apiKey);

    return {
      url: `${this.#baseUrl}${clientSettings.ChatCompletionsSuffix}`,
      apiKey,
      model: normalizedModel,
      stage,
      campaignId: normalizedCampaignId,
      logContext: normalizedLogContext,
      sampling,
      promptChars,
      captureReasoning,
      signal: signal ?? null,
      onDelta: isStream ? onDelta : null,
      notify,
      headers: this.#buildRequestHeaders(apiKey),
      payload,
    };
  }

  /**
   * @param {unknown} logContext
   * @returns {Readonly<{runId: string | null, turnSeq: number | null, action: string | null, characterName: string | null, campaignTitle: string | null}>}
   * @throws {TypeError | RangeError}
   */
  #normalizeLogContext(logContext) {
    const clientSettings = OpenRouterClient.Settings;
    const normalizedLogContext = {
      runId: null,
      turnSeq: null,
      action: null,
      characterName: null,
      campaignTitle: null,
    };
    if (logContext !== null && logContext !== undefined) {
      if (typeof logContext !== clientSettings.ObjectType || Array.isArray(logContext)) {
        throw new TypeError(clientSettings.LogContextTypeError);
      }
      for (const fieldDescriptor of clientSettings.LogContextFieldDescriptors) {
        const rawFieldValue = logContext[fieldDescriptor.key];
        if (rawFieldValue !== null && rawFieldValue !== undefined) {
          if (typeof rawFieldValue !== clientSettings.StringType) {
            throw new TypeError(fieldDescriptor.errorMessage);
          }
          const trimmedFieldValue = rawFieldValue.trim();
          normalizedLogContext[fieldDescriptor.key] = trimmedFieldValue.length > clientSettings.Zero
            ? trimmedFieldValue
            : null;
        }
      }
      if (logContext.turnSeq !== null && logContext.turnSeq !== undefined) {
        if (!Number.isSafeInteger(logContext.turnSeq) || logContext.turnSeq <= clientSettings.Zero) {
          throw new RangeError(clientSettings.LogContextTurnSeqError);
        }
        normalizedLogContext.turnSeq = logContext.turnSeq;
      }
      if (logContext.action !== null && logContext.action !== undefined) {
        if (typeof logContext.action !== clientSettings.StringType) {
          throw new TypeError(clientSettings.LogContextActionError);
        }
        ReplyLogAction.label(logContext.action);
        normalizedLogContext.action = logContext.action;
      }
    }
    return Object.freeze(normalizedLogContext);
  }

  /**
   * @returns {Promise<string>}
   * @throws {Error | RangeError}
   */
  async #resolveValidatedApiKey() {
    const clientSettings = OpenRouterClient.Settings;
    const rawApiKey = await this.#apiKeyProvider();
    if (
      typeof rawApiKey !== clientSettings.StringType ||
      rawApiKey.trim().length === clientSettings.Zero
    ) {
      throw new Error(clientSettings.MissingApiKeyMessage);
    }
    if (clientSettings.ApiKeyInvalidCharPattern.test(rawApiKey)) {
      throw new RangeError(clientSettings.InvalidApiKeyCharsMessage);
    }
    return rawApiKey;
  }

  /**
   * @param {string} apiKey
   * @returns {Record<string, string>}
   */
  #buildRequestHeaders(apiKey) {
    const clientSettings = OpenRouterClient.Settings;
    return {
      Authorization: `${clientSettings.BearerPrefix}${apiKey}`,
      [clientSettings.HeaderContentType]: clientSettings.ContentTypeJson,
      [clientSettings.HeaderHttpReferer]: this.#appReferer,
      [clientSettings.HeaderXTitle]: this.#appTitle,
    };
  }

  /**
   * @param {((info: {attempt: number, maxRetries: number, delayMs: number, reason: string}) => void | Promise<void>) | null} onRetry
   * @param {string} apiKey
   * @returns {((info: {attempt: number, maxRetries: number, delayMs: number, reason: string}) => Promise<void>) | undefined}
   */
  #buildRetryNotifier(onRetry, apiKey) {
    const clientSettings = OpenRouterClient.Settings;
    const hasRetryNotify = typeof this.#retryNotify === clientSettings.FunctionType;
    const hasCallOnRetry = typeof onRetry === clientSettings.FunctionType;
    if (!hasRetryNotify && !hasCallOnRetry) {
      return undefined;
    }
    return async (retryInfo) => {
      const safeRetryInfo = {
        ...retryInfo,
        reason: this.#redactSecret(retryInfo.reason, apiKey),
      };
      if (hasRetryNotify) {
        await this.#retryNotify(safeRetryInfo);
      }
      if (hasCallOnRetry) {
        await onRetry(safeRetryInfo);
      }
    };
  }

  /**
   * @param {{stage: string, campaignId: string | null, logContext: Readonly<{runId: string | null, turnSeq: number | null, action: string | null, characterName: string | null, campaignTitle: string | null}>, sampling: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string | null, maxTokens: number | null}>, model: string, apiKey: string, payload: {messages: readonly {role: string, content: string | readonly object[]}[]}}} prepared
   * @param {{status: string, finishReason?: string | null, attempt?: number | null, durationMs?: number | null, usage?: {promptTokens: number, completionTokens: number, cachedTokens: number | null, cacheWriteTokens: number | null, costUsd: number | null} | null, text: string, errorMessage?: string | null, reasoning?: string | null, reasoningTokens?: number | null, provider?: string | null}} record
   * @returns {void}
   */
  #logReply(
    prepared,
    {
      status,
      finishReason = null,
      attempt = null,
      durationMs = null,
      usage = null,
      text,
      errorMessage = null,
      reasoning = null,
      reasoningTokens = null,
      provider = null,
    },
  ) {
    if (this.#replyLog === null) {
      return;
    }
    const clientSettings = OpenRouterClient.Settings;
    const requestMessages = this.#logRequests
      ? prepared.payload.messages.map((message) => {
        if (Array.isArray(message.content)) {
          const redactedParts = message.content.map((part) => {
            if (part === null || typeof part !== clientSettings.ObjectType || Array.isArray(part)) {
              return this.#redactSecret(part, prepared.apiKey);
            }
            if (part.type === clientSettings.PartTypeText && typeof part.text === clientSettings.StringType) {
              return { ...part, text: this.#redactSecret(part.text, prepared.apiKey) };
            }
            if (
              part.type === clientSettings.PartTypeImageUrl &&
              part.image_url !== null &&
              typeof part.image_url === clientSettings.ObjectType &&
              typeof part.image_url.url === clientSettings.StringType
            ) {
              return {
                ...part,
                image_url: {
                  ...part.image_url,
                  url: this.#redactSecret(part.image_url.url, prepared.apiKey),
                },
              };
            }
            return part;
          });
          return { role: message.role, content: redactedParts };
        }
        return { role: message.role, content: this.#redactSecret(message.content, prepared.apiKey) };
      })
      : null;
    this.#replyLog.append({
      stage: prepared.stage,
      campaignId: prepared.campaignId,
      campaignTitle: prepared.logContext.campaignTitle,
      runId: prepared.logContext.runId,
      turnSeq: prepared.logContext.turnSeq,
      action: prepared.logContext.action,
      characterName: prepared.logContext.characterName,
      model: prepared.model,
      sampling: prepared.sampling,
      status,
      finishReason,
      attempt,
      durationMs,
      usage,
      reply: this.#redactSecret(text, prepared.apiKey),
      reasoning: reasoning === null ? null : this.#redactSecret(reasoning, prepared.apiKey),
      reasoningTokens,
      provider: provider === null ? null : this.#redactSecret(provider, prepared.apiKey),
      providerOptions: prepared.payload.provider?.options ?? null,
      errorMessage: errorMessage === null ? null : this.#redactSecret(errorMessage, prepared.apiKey),
      requestMessages,
    });
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== OpenRouterClient.Settings.ObjectType || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {Record<PropertyKey, unknown>} target
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} unknownKeyPrefix
   * @returns {void}
   * @throws {TypeError}
   */
  #assertAllowedObjectKeys(target, allowedKeys, unknownKeyPrefix) {
    const allowedKeySet = new Set(allowedKeys);
    for (const key of Reflect.ownKeys(target)) {
      if (typeof key !== OpenRouterClient.Settings.StringType || !allowedKeySet.has(key)) {
        throw new TypeError(`${unknownKeyPrefix}${String(key)}`);
      }
    }
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  #scrubImagePayloads(text) {
    const clientSettings = OpenRouterClient.Settings;
    if (text.length === clientSettings.Zero) {
      return text;
    }

    const dataUriHeaderRegex = new RegExp(
      clientSettings.ImageDataUriHeaderPattern.source,
      clientSettings.ImageDataUriHeaderPattern.flags,
    );
    const dataUriChunks = [];
    let dataUriCopiedUpTo = clientSettings.Zero;
    let dataUriMatch = dataUriHeaderRegex.exec(text);
    while (dataUriMatch !== null) {
      const headerEnd = dataUriMatch.index + dataUriMatch[clientSettings.Zero].length;
      let cursor = headerEnd;
      while (cursor < text.length) {
        const charCode = text.charCodeAt(cursor);
        const isBase64Char =
          (charCode >= clientSettings.UpperACharCode && charCode <= clientSettings.UpperZCharCode) ||
          (charCode >= clientSettings.LowerACharCode && charCode <= clientSettings.LowerZCharCode) ||
          (charCode >= clientSettings.DigitZeroCharCode && charCode <= clientSettings.DigitNineCharCode) ||
          charCode === clientSettings.PlusCharCode ||
          charCode === clientSettings.SlashCharCode ||
          charCode === clientSettings.EqualsCharCode;
        if (isBase64Char) {
          cursor += clientSettings.One;
        } else if (charCode === clientSettings.BackslashCharCode) {
          let slashEnd = cursor + clientSettings.One;
          while (
            slashEnd < text.length &&
            text.charCodeAt(slashEnd) === clientSettings.BackslashCharCode
          ) {
            slashEnd += clientSettings.One;
          }
          if (slashEnd < text.length && text.charCodeAt(slashEnd) === clientSettings.SlashCharCode) {
            cursor = slashEnd + clientSettings.One;
          } else {
            break;
          }
        } else {
          break;
        }
      }
      if (cursor > headerEnd) {
        dataUriChunks.push(
          text.slice(dataUriCopiedUpTo, dataUriMatch.index),
          clientSettings.ImageDataUriRedacted,
        );
        dataUriCopiedUpTo = cursor;
        dataUriHeaderRegex.lastIndex = cursor;
      }
      dataUriMatch = dataUriHeaderRegex.exec(text);
    }
    const afterDataUriScrub = dataUriChunks.length === clientSettings.Zero
      ? text
      : `${dataUriChunks.join(clientSettings.EmptyText)}${text.slice(dataUriCopiedUpTo)}`;

    const b64HeaderRegex = new RegExp(
      clientSettings.B64JsonHeaderPattern.source,
      clientSettings.B64JsonHeaderPattern.flags,
    );
    const b64Chunks = [];
    let b64CopiedUpTo = clientSettings.Zero;
    let b64Match = b64HeaderRegex.exec(afterDataUriScrub);
    while (b64Match !== null) {
      const valueStart = b64Match.index + b64Match[clientSettings.Zero].length;
      let cursor = valueStart;
      let resumeIndex = valueStart;
      while (cursor < afterDataUriScrub.length) {
        const charCode = afterDataUriScrub.charCodeAt(cursor);
        if (charCode === clientSettings.QuoteCharCode) {
          resumeIndex = cursor + clientSettings.One;
          break;
        }
        if (charCode === clientSettings.BackslashCharCode) {
          let slashEnd = cursor + clientSettings.One;
          while (
            slashEnd < afterDataUriScrub.length &&
            afterDataUriScrub.charCodeAt(slashEnd) === clientSettings.BackslashCharCode
          ) {
            slashEnd += clientSettings.One;
          }
          if (
            slashEnd === afterDataUriScrub.length ||
            afterDataUriScrub.charCodeAt(slashEnd) === clientSettings.QuoteCharCode
          ) {
            resumeIndex = slashEnd < afterDataUriScrub.length
              ? slashEnd + clientSettings.One
              : afterDataUriScrub.length;
            break;
          }
          cursor = slashEnd + clientSettings.One;
        } else {
          cursor += clientSettings.One;
        }
      }
      if (cursor === afterDataUriScrub.length) {
        resumeIndex = afterDataUriScrub.length;
      }
      if (cursor > valueStart) {
        b64Chunks.push(
          afterDataUriScrub.slice(b64CopiedUpTo, valueStart),
          clientSettings.ImageDataUriRedacted,
        );
        b64CopiedUpTo = cursor;
        b64HeaderRegex.lastIndex = resumeIndex;
      }
      b64Match = b64HeaderRegex.exec(afterDataUriScrub);
    }
    if (b64Chunks.length === clientSettings.Zero) {
      return afterDataUriScrub;
    }
    return `${b64Chunks.join(clientSettings.EmptyText)}${afterDataUriScrub.slice(b64CopiedUpTo)}`;
  }

  /**
   * @param {{stage: string, campaignId: string | null, logContext: Readonly<{runId: string | null, turnSeq: number | null, action: string | null, characterName: string | null, campaignTitle: string | null}>, sampling: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string | null, maxTokens: number | null}>, model: string, apiKey: string, payload: {messages: readonly {role: string, content: string | readonly object[]}[]}}} preparedLog
   * @param {number} httpStatus
   * @param {string} scrubbedBodyText
   * @param {number} attempt
   * @param {number} attemptStartedAt
   * @param {string | null} responseProvider
   * @param {AbortSignal | null} signal
   * @param {string} apiKey
   * @returns {never}
   * @throws {Error}
   */
  #throwLoggedImageHttpError(
    preparedLog,
    httpStatus,
    scrubbedBodyText,
    attempt,
    attemptStartedAt,
    responseProvider,
    signal,
    apiKey,
  ) {
    const durationMs = Math.max(OpenRouterClient.Settings.Zero, Date.now() - attemptStartedAt);
    this.#logBody(
      preparedLog,
      httpStatus,
      scrubbedBodyText,
      attempt,
      attemptStartedAt,
      responseProvider,
    );
    const httpError = this.#createHttpError(httpStatus, scrubbedBodyText, signal, apiKey);
    if (httpError.isContentRefusal === true) {
      httpError.statusCode = OpenRouterClient.Settings.HttpUnprocessableEntity;
    }
    this.#logImageResponse(preparedLog, {
      attempt,
      durationMs,
      status: httpStatus,
      provider: responseProvider,
      errorMessage: httpError.message,
    });
    throw httpError;
  }

  /**
   * @param {AbortSignal | null} signal
   * @param {{logContext: Readonly<{action: string | null}>, model: string, apiKey: string}} preparedLog
   * @param {number} attempt
   * @param {number} attemptStartedAt
   * @param {number} status
   * @param {string | null} provider
   * @returns {void}
   * @throws {AbortError}
   */
  #throwIfImageAborted(signal, preparedLog, attempt, attemptStartedAt, status, provider) {
    if (signal?.aborted) {
      this.#logImageResponse(preparedLog, {
        attempt,
        durationMs: Math.max(OpenRouterClient.Settings.Zero, Date.now() - attemptStartedAt),
        status,
        provider,
        errorMessage: AbortError.Settings.RequestMessage,
      });
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
    }
  }

  /**
   * @param {{logContext: Readonly<{action: string | null}>, model: string, apiKey: string}} preparedLog
   * @param {{attempt: number, durationMs: number, status?: number | null, provider?: string | null, mimeType?: string | null, bytes?: number | null, errorMessage?: string | null}} details
   * @returns {void}
   */
  #logImageResponse(
    preparedLog,
    {
      attempt,
      durationMs,
      status = null,
      provider = null,
      mimeType = null,
      bytes = null,
      errorMessage = null,
    },
  ) {
    if (this.#serverLog === null) {
      return;
    }
    const clientSettings = OpenRouterClient.Settings;
    const redactedProvider = provider === null ? null : this.#redactSecret(provider, preparedLog.apiKey);
    if (errorMessage !== null) {
      this.#serverLog.warn(clientSettings.LogScopeImageResponse, {
        action: preparedLog.logContext.action,
        model: preparedLog.model,
        attempt,
        status,
        provider: redactedProvider,
        durationMs,
        error: this.#redactSecret(this.#scrubImagePayloads(errorMessage), preparedLog.apiKey),
      });
      return;
    }
    if (typeof this.#serverLog.info === clientSettings.FunctionType) {
      this.#serverLog.info(clientSettings.LogScopeImageResponse, {
        action: preparedLog.logContext.action,
        model: preparedLog.model,
        attempt,
        status,
        provider: redactedProvider,
        durationMs,
        mimeType,
        bytes,
      });
    }
  }

  /**
   * @param {{stage: string, campaignId: string | null, logContext: Readonly<{runId: string | null, turnSeq: number | null, action: string | null, characterName: string | null, campaignTitle: string | null}>, sampling: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string | null, maxTokens: number | null}>, model: string, apiKey: string, payload: {messages: readonly {role: string, content: string | readonly object[]}[]}}} prepared
   * @param {number} httpStatus
   * @param {string} bodyText
   * @param {number} attempt
   * @param {number} attemptStartedAt
   * @param {string | null} [provider]
   * @returns {void}
   */
  #logBody(prepared, httpStatus, bodyText, attempt, attemptStartedAt, provider = null) {
    this.#logReply(prepared, {
      status: ReplyStatus.http(httpStatus),
      attempt,
      durationMs: Math.max(OpenRouterClient.Settings.Zero, Date.now() - attemptStartedAt),
      text: bodyText,
      provider,
    });
  }

  /**
   * @param {ReadableStreamDefaultReader<Uint8Array>} reader
   * @returns {Promise<void>}
   */
  async #cancelReaderSafely(reader) {
    try {
      await reader.cancel();
    } catch {
    }
  }

  /**
   * @param {number} status
   * @param {string} bodyText
   * @param {AbortSignal | null} signal
   * @param {string} apiKey
   * @returns {Error}
   */
  #createHttpError(status, bodyText, signal, apiKey) {
    const clientSettings = OpenRouterClient.Settings;
    const classification = RetryPolicy.classifyFailure({
      status,
      bodyText,
      aborted: Boolean(signal?.aborted),
      bytesEmitted: clientSettings.Zero,
    });
    let moderationStatus = status;
    if (status === clientSettings.HttpOk) {
      let embeddedStatusMatch = clientSettings.EmbeddedHttpStatusPattern.exec(classification.reason);
      if (embeddedStatusMatch === null) {
        embeddedStatusMatch = clientSettings.EmbeddedJsonStatusCodePattern.exec(bodyText);
      }
      const embeddedCode = embeddedStatusMatch !== null
        ? Number.parseInt(embeddedStatusMatch[clientSettings.One], clientSettings.DecimalRadix)
        : null;
      moderationStatus =
        embeddedCode !== null && clientSettings.NonModerationEmbeddedStatuses.includes(embeddedCode)
          ? embeddedCode
          : null;
    }
    const isModerationRefusal = RefusalDetector.isHttpModerationError(moderationStatus, bodyText);
    const safeReason = this.#redactSecret(classification.reason, apiKey);
    const failure = new Error(safeReason);
    failure.retryable = isModerationRefusal ? false : classification.retryable;
    if (isModerationRefusal) {
      failure.isContentRefusal = true;
    }
    failure.reason = safeReason;
    failure.status = status;
    failure.bodyText = this.#redactSecret(bodyText, apiKey);
    return failure;
  }

  /**
   * @param {{captureReasoning: boolean, payload: {reasoning?: {effort: string, exclude: boolean}}}} prepared
   * @param {Record<string, unknown>} parsedBody
   * @param {Record<string, unknown> | null} firstChoice
   * @returns {Readonly<{reasoning: string | null, reasoningTokens: number | null, provider: string | null}>}
   */
  #extractReasoningCapture(prepared, parsedBody, firstChoice) {
    const clientSettings = OpenRouterClient.Settings;
    if (prepared.captureReasoning !== true) {
      return Object.freeze({ reasoning: null, reasoningTokens: null, provider: null });
    }
    const provider = typeof parsedBody.provider === clientSettings.StringType &&
      parsedBody.provider.trim().length > clientSettings.Zero
      ? parsedBody.provider
      : null;
    const completionDetails = parsedBody.usage?.completion_tokens_details;
    const reasoningTokens = completionDetails !== null &&
      typeof completionDetails === clientSettings.ObjectType &&
      Number.isFinite(completionDetails.reasoning_tokens)
      ? completionDetails.reasoning_tokens
      : null;
    const textWasRequested = prepared.payload.reasoning === undefined ||
      prepared.payload.reasoning.exclude === false;
    const message = firstChoice?.message;
    let reasoning = null;
    if (textWasRequested && message !== null && typeof message === clientSettings.ObjectType) {
      if (typeof message.reasoning === clientSettings.StringType && message.reasoning.trim().length > clientSettings.Zero) {
        reasoning = message.reasoning;
      } else if (Array.isArray(message.reasoning_details)) {
        const detailTexts = message.reasoning_details
          .filter((detail) => detail !== null &&
            typeof detail === clientSettings.ObjectType &&
            detail.type === clientSettings.ReasoningDetailTextType &&
            typeof detail.text === clientSettings.StringType)
          .map((detail) => detail.text);
        const joinedDetails = detailTexts.join(clientSettings.BlankLine);
        reasoning = joinedDetails.trim().length > clientSettings.Zero ? joinedDetails : null;
      }
    }
    return Object.freeze({ reasoning, reasoningTokens, provider });
  }

  /**
   * @param {unknown} rawUsage
   * @returns {{promptTokens: number, completionTokens: number, cachedTokens: number | null, cacheWriteTokens: number | null, costUsd: number | null}}
   */
  #extractUsage(rawUsage) {
    const clientSettings = OpenRouterClient.Settings;
    if (rawUsage === undefined || rawUsage === null || typeof rawUsage !== clientSettings.ObjectType || Array.isArray(rawUsage)) {
      return {
        promptTokens: clientSettings.Zero,
        completionTokens: clientSettings.Zero,
        cachedTokens: null,
        cacheWriteTokens: null,
        costUsd: null,
      };
    }
    const rawPrompt = rawUsage.prompt_tokens;
    const truncatedPrompt = typeof rawPrompt === clientSettings.NumberType &&
      Number.isFinite(rawPrompt) &&
      rawPrompt >= clientSettings.Zero
      ? Math.trunc(rawPrompt)
      : clientSettings.Zero;
    const promptTokens = truncatedPrompt === clientSettings.Zero ? clientSettings.Zero : truncatedPrompt;

    const rawCompletion = rawUsage.completion_tokens;
    const truncatedCompletion = typeof rawCompletion === clientSettings.NumberType &&
      Number.isFinite(rawCompletion) &&
      rawCompletion >= clientSettings.Zero
      ? Math.trunc(rawCompletion)
      : clientSettings.Zero;
    const completionTokens = truncatedCompletion === clientSettings.Zero ? clientSettings.Zero : truncatedCompletion;

    const promptDetails = rawUsage.prompt_tokens_details;
    let cachedTokens = null;
    let cacheWriteTokens = null;
    if (
      promptDetails !== undefined &&
      promptDetails !== null &&
      typeof promptDetails === clientSettings.ObjectType &&
      !Array.isArray(promptDetails)
    ) {
      const rawCached = promptDetails.cached_tokens;
      if (typeof rawCached === clientSettings.NumberType && Number.isFinite(rawCached) && rawCached >= clientSettings.Zero) {
        const truncatedCached = Math.trunc(rawCached);
        cachedTokens = truncatedCached === clientSettings.Zero ? clientSettings.Zero : truncatedCached;
      }
      const rawCacheWrite = promptDetails.cache_write_tokens;
      if (typeof rawCacheWrite === clientSettings.NumberType && Number.isFinite(rawCacheWrite) && rawCacheWrite >= clientSettings.Zero) {
        const truncatedCacheWrite = Math.trunc(rawCacheWrite);
        cacheWriteTokens = truncatedCacheWrite === clientSettings.Zero ? clientSettings.Zero : truncatedCacheWrite;
      }
    }

    const rawCost = rawUsage.cost;
    let costUsd = null;
    if (typeof rawCost === clientSettings.NumberType && Number.isFinite(rawCost) && rawCost >= clientSettings.Zero) {
      costUsd = rawCost === clientSettings.Zero ? clientSettings.Zero : rawCost;
    }
    return {
      promptTokens,
      completionTokens,
      cachedTokens,
      cacheWriteTokens,
      costUsd,
    };
  }

  /**
   * @param {{campaignId: string | null, stage: string, model: string, promptChars: number, usage: {promptTokens: number, completionTokens: number, cachedTokens: number | null, cacheWriteTokens: number | null, costUsd: number | null}}} spendInput
   * @returns {Promise<string | null>}
   * @throws {Error}
   */
  async #recordSpend({ campaignId, stage, model, promptChars, usage }) {
    if (this.#onSpend === null) {
      return null;
    }
    const spendResult = await this.#onSpend({
      campaignId,
      turnId: null,
      stage,
      model,
      promptChars,
      promptTokens: usage.promptTokens,
      completionTokens: usage.completionTokens,
      costUsd: usage.costUsd,
    });
    return spendResult?.id ?? null;
  }

  /**
   * @param {string} text
   * @param {string} apiKey
   * @returns {string}
   */
  #redactSecret(text, apiKey) {
    if (typeof text !== 'string' || text.length === 0 || typeof apiKey !== 'string' || apiKey.length === 0) {
      return text;
    }
    return text.replaceAll(apiKey, '[REDACTED]');
  }

  /**
   * @param {unknown} error
   * @param {string} apiKey
   * @param {Map<object, unknown> | null} [visited]
   * @returns {unknown}
   */
  #sanitizeError(error, apiKey, visited = null) {
    if (error === null || error === undefined || typeof apiKey !== 'string' || apiKey.length === 0) {
      return error;
    }
    if (typeof error === 'string') {
      if (visited === null) {
        return error.includes(apiKey) ? new Error(this.#redactSecret(error, apiKey)) : error;
      }
      return this.#redactSecret(error, apiKey);
    }
    if (typeof error !== 'object') {
      return error;
    }
    const isErrorLike =
      error instanceof Error ||
      typeof error.message === 'string' ||
      typeof error.reason === 'string' ||
      typeof error.bodyText === 'string' ||
      typeof error.stack === 'string' ||
      error.cause !== undefined ||
      Array.isArray(error.errors);
    if (!isErrorLike) {
      return error;
    }

    if (visited === null) {
      let containsSecret = false;
      const scanVisited = new Set();
      const scanStack = [error];
      while (scanStack.length > 0) {
        const current = scanStack.pop();
        if (current === null || current === undefined) {
          continue;
        }
        if (typeof current === 'string') {
          if (current.includes(apiKey)) {
            containsSecret = true;
            break;
          }
          continue;
        }
        if (typeof current !== 'object' || scanVisited.has(current)) {
          continue;
        }
        scanVisited.add(current);
        if (
          (typeof current.message === 'string' && current.message.includes(apiKey)) ||
          (typeof current.reason === 'string' && current.reason.includes(apiKey)) ||
          (typeof current.bodyText === 'string' && current.bodyText.includes(apiKey)) ||
          (typeof current.stack === 'string' && current.stack.includes(apiKey))
        ) {
          containsSecret = true;
          break;
        }
        if (current.cause !== undefined) {
          scanStack.push(current.cause);
        }
        if (Array.isArray(current.errors)) {
          for (const nestedError of current.errors) {
            scanStack.push(nestedError);
          }
        }
      }
      if (!containsSecret) {
        return error;
      }
      visited = new Map();
    }

    if (visited.has(error)) {
      return visited.get(error);
    }

    const rawMessage = typeof error.message === 'string' ? error.message : '';
    const redactedMessage = this.#redactSecret(rawMessage, apiKey);
    const replacement = error instanceof AggregateError
      ? new AggregateError([], redactedMessage)
      : new Error(redactedMessage);

    visited.set(error, replacement);

    if (typeof error.name === 'string' && error.name.length > 0) {
      replacement.name = error.name;
    }
    if (typeof error.retryable === 'boolean') {
      replacement.retryable = error.retryable;
    }
    if (typeof error.bytesEmitted === 'number') {
      replacement.bytesEmitted = error.bytesEmitted;
    }
    if (error.midStreamError === true) {
      replacement.midStreamError = true;
    }
    if (error.isContentRefusal === true) {
      replacement.isContentRefusal = true;
    }
    if (error.reasoningExhausted === true) {
      replacement.reasoningExhausted = true;
    }
    if (error.spendId !== undefined) {
      replacement.spendId = error.spendId;
    }
    if (error.status !== undefined) {
      replacement.status = error.status;
    }
    if (typeof error.reason === 'string') {
      replacement.reason = this.#redactSecret(error.reason, apiKey);
    }
    if (typeof error.bodyText === 'string') {
      replacement.bodyText = this.#redactSecret(error.bodyText, apiKey);
    }
    if (typeof error.stack === 'string') {
      replacement.stack = this.#redactSecret(error.stack, apiKey);
    }
    if (error.cause !== undefined) {
      replacement.cause = this.#sanitizeError(error.cause, apiKey, visited);
    }
    if (Array.isArray(error.errors)) {
      replacement.errors = error.errors.map((nestedError) => this.#sanitizeError(nestedError, apiKey, visited));
    }

    return replacement;
  }

  static {
    Object.freeze(this);
  }
}
