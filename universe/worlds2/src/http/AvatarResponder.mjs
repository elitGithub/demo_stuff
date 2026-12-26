import { WorldsConfig } from '../config.mjs';
import { ImageProviderOptions } from '../openrouter/ImageProviderOptions.mjs';
import { ModelCatalog } from '../openrouter/ModelCatalog.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AvatarImage } from '../store/AvatarImage.mjs';
import { ImageAspectRatio } from '../store/enums/ImageAspectRatio.mjs';
import { HttpError } from './HttpError.mjs';
import { OptionsCheck } from './OptionsCheck.mjs';
import { RequestChecks } from './RequestChecks.mjs';
import { Security } from './Security.mjs';
import { HttpStatus } from './enums/HttpStatus.mjs';

export class AvatarResponder {
  static MissingApiKeyMessage = 'OpenRouter API key is not configured.';

  static #Settings = Object.freeze({
    OptionKeys: Object.freeze(['client', 'config', 'modelCatalog', 'store', 'streams']),
    OptionsLabel: 'AvatarResponder',
    StringType: 'string',
    FunctionType: 'function',
    Zero: 0,
    EmptyText: '',
    Label: 'avatar',
    PutMaxBodyBytes: 384 * 1024,
    PutKeys: Object.freeze(['mimeType', 'dataBase64', 'prompt']),
    GenerateKeys: Object.freeze(['model', 'prompt']),
    VersionParam: 'v',
    ImmutableCacheControl: 'private, max-age=31536000, immutable',
    NoStoreCacheControl: 'no-store',
    HeaderCacheControl: 'Cache-Control',
    HeaderContentType: 'Content-Type',
    HeaderContentLength: 'Content-Length',
    HeaderETag: 'ETag',
    HeaderIfNoneMatch: 'if-none-match',
    ETagPrefix: '"avatar-',
    ETagDash: '-',
    ETagSuffix: '"',
    WeakETagPrefix: 'W/',
    WildcardETag: '*',
    CommaSeparator: ',',
    Messages: Object.freeze({
      UnavailableClient: 'Image generation client is not available.',
      UnsupportedImageModel: 'Selected model does not support image generation.',
      InvalidPrompt: 'prompt must be a non-empty string.',
      InvalidModelType: 'model must be a non-empty OpenRouter model ID.',
      /**
       * @param {string} modelId
       * @returns {string}
       */
      invalidModelId(modelId) {
        return `model is not a valid OpenRouter model ID: ${modelId}`;
      },
    }),
  });

  #client;
  #config;
  #modelCatalog;
  #store;
  #streams;

  /**
   * @param {{client: object | null, config: object, modelCatalog: object, store: object, streams: import('./StreamRunner.mjs').StreamRunner}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = AvatarResponder.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.#client = options.client;
    this.#config = options.config;
    this.#modelCatalog = options.modelCatalog;
    this.#store = options.store;
    this.#streams = options.streams;
  }

  /**
   * @returns {Error}
   */
  static #invalidPromptError() {
    return HttpError.create(HttpStatus.BadRequest, AvatarResponder.#Settings.Messages.InvalidPrompt);
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {{entityId: string, avatar: {mimeType: string, imageBlob: Buffer, updatedAt: string}, searchParams: URLSearchParams, etagPrefix?: string}} options
   * @returns {void}
   */
  sendAvatarBlob(request, response, { entityId, avatar, searchParams, etagPrefix = AvatarResponder.#Settings.ETagPrefix }) {
    const settings = AvatarResponder.#Settings;
    const etag = `${etagPrefix}${entityId}${settings.ETagDash}${avatar.updatedAt}${settings.ETagSuffix}`;
    const versionParam = searchParams.get(settings.VersionParam);
    const cacheControl = versionParam !== null && versionParam === avatar.updatedAt
      ? settings.ImmutableCacheControl
      : settings.NoStoreCacheControl;
    const sharedHeaders = {
      ...Security.SecurityHeaders,
      [settings.HeaderCacheControl]: cacheControl,
    };
    const etagHeader = { [settings.HeaderETag]: etag };
    const ifNoneMatch = request.headers?.[settings.HeaderIfNoneMatch];
    if (typeof ifNoneMatch === settings.StringType) {
      const etagTokens = ifNoneMatch.split(settings.CommaSeparator).map((token) => {
        const trimmedToken = token.trim();
        return trimmedToken.startsWith(settings.WeakETagPrefix)
          ? trimmedToken.slice(settings.WeakETagPrefix.length).trim()
          : trimmedToken;
      });
      if (etagTokens.includes(etag) || etagTokens.includes(settings.WildcardETag)) {
        response.writeHead(HttpStatus.NotModified, {
          ...sharedHeaders,
          ...etagHeader,
        });
        response.end();
        return;
      }
    }
    response.writeHead(HttpStatus.Ok, {
      ...sharedHeaders,
      [settings.HeaderContentType]: avatar.mimeType,
      [settings.HeaderContentLength]: String(avatar.imageBlob.length),
      ...etagHeader,
    });
    response.end(avatar.imageBlob);
  }

  /**
   * @returns {void}
   * @throws {Error}
   */
  requireApiKey() {
    const resolvedKey = WorldsConfig.resolveApiKey(this.#config);
    if (resolvedKey.key === null || resolvedKey.key.trim().length === AvatarResponder.#Settings.Zero) {
      throw HttpError.create(HttpStatus.ServiceUnavailable, AvatarResponder.MissingApiKeyMessage);
    }
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @returns {Promise<{mimeType: string, imageBlob: Buffer, prompt: string}>}
   * @throws {Error}
   */
  async readValidatedAvatarUpload(request) {
    const settings = AvatarResponder.#Settings;
    const body = await RequestChecks.readCheckedBody(request, settings.PutKeys, settings.Label, {
      maxBytes: settings.PutMaxBodyBytes,
    });
    const normalizedPrompt = body.prompt === undefined
      ? settings.EmptyText
      : AvatarImage.normalizePrompt(body.prompt);
    const decoded = AvatarImage.decodeAndValidate(body.mimeType, body.dataBase64, {
      maxBytes: AvatarImage.Settings.MaxBytes,
    });
    return {
      mimeType: decoded.mimeType,
      imageBlob: decoded.imageBlob,
      prompt: normalizedPrompt,
    };
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {{campaignId: string | null, campaignTitle: string | null, characterName: string}} options
   * @returns {Promise<{mimeType: string, dataBase64: string, model: string, prompt: string, usage: object}>}
   * @throws {Error}
   */
  async generateAvatarImage(request, response, { campaignId, campaignTitle, characterName }) {
    const settings = AvatarResponder.#Settings;
    return await this.#streams.runWithAbortController(request, response, async (signal) => {
      const body = await RequestChecks.readCheckedBody(request, settings.GenerateKeys, settings.Label);
      if (!RequestChecks.isNonBlankString(body.model)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidModelType);
      }
      const model = body.model.trim();
      if (!ModelCatalog.isValidModelId(model)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.invalidModelId(model));
      }
      if (typeof body.prompt !== settings.StringType) {
        throw AvatarResponder.#invalidPromptError();
      }
      const prompt = AvatarImage.normalizePrompt(body.prompt);
      if (prompt.length === settings.Zero) {
        throw AvatarResponder.#invalidPromptError();
      }
      const catalogEntry = typeof this.#modelCatalog.getModel === settings.FunctionType
        ? this.#modelCatalog.getModel(model)
        : null;
      if (catalogEntry !== null && !catalogEntry.supportsImageOutput) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.UnsupportedImageModel);
      }
      this.requireApiKey();
      if (this.#client === null || typeof this.#client.generateImage !== settings.FunctionType) {
        throw HttpError.create(HttpStatus.ServiceUnavailable, settings.Messages.UnavailableClient);
      }
      const providerOptions = ImageProviderOptions.resolve({
        settings: this.#store.getSettings(),
        catalogEntry,
      });
      const generated = await this.#client.generateImage({
        model,
        prompt,
        aspectRatio: ImageAspectRatio.Square1x1,
        providerOptions,
        campaignId,
        signal,
        logContext: {
          action: ReplyLogAction.GenerateAvatar,
          characterName,
          campaignTitle,
        },
      });
      return {
        mimeType: generated.mimeType,
        dataBase64: generated.dataBase64,
        model: generated.model,
        prompt,
        usage: generated.usage,
      };
    });
  }
}
