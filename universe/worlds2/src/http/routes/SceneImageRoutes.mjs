import { SqliteStore } from '../../store/SqliteStore.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class SceneImageRoutes {
  static #StyleKeys = Object.freeze(['stylePreset', 'customStyle', 'aspectRatio']);

  static #Settings = Object.freeze({
    CollectionPath: '/api/campaigns/:campaignId/scene-images',
    DraftPath: '/api/campaigns/:campaignId/scene-images/draft',
    RenderPath: '/api/campaigns/:campaignId/scene-images/render',
    ItemPath: '/api/campaigns/:campaignId/scene-images/:imageId',
    FilePath: '/api/campaigns/:campaignId/scene-images/:imageId/file',
    PutMaxBodyBytes: 800 * 1024,
    ETagPrefix: '"scene-image-',
    DraftKeys: Object.freeze([
      'userFocus',
      'safeFraming',
      ...SceneImageRoutes.#StyleKeys,
      'promptModelOverride',
    ]),
    RenderKeys: Object.freeze([
      'prompt',
      ...SceneImageRoutes.#StyleKeys,
      'imageModel',
      'referenceCharacterIds',
      'previousSceneImageId',
    ]),
    ListQueryParamSet: new Set(SqliteStore.Settings.SceneImageListOptionKeys),
    BeforeIdParam: 'beforeId',
    LimitRule: Object.freeze({
      name: RequestChecks.LimitParam,
      min: 1,
      max: SqliteStore.Settings.DefaultSceneImageListLimit,
      defaultValue: SqliteStore.Settings.DefaultSceneImageListLimit,
    }),
    SceneNumberRule: Object.freeze({
      name: RequestChecks.Field.SceneNumber,
      min: 1,
      max: Number.MAX_SAFE_INTEGER,
      defaultValue: null,
    }),
    Label: Object.freeze({
      Draft: 'sceneImageDraft',
      Render: 'sceneImageRender',
      Create: 'sceneImage',
      Update: 'sceneImageUpdate',
    }),
    Messages: Object.freeze({
      Unavailable: 'Scene image service is not available.',
      InvalidBeforeId: 'beforeId must be a non-empty string.',
      /**
       * @param {string} paramName
       * @returns {string}
       */
      unknownQueryParam(paramName) {
        return `Unsupported scene images query parameter: ${paramName}`;
      },
      /**
       * @param {string} imageId
       * @returns {string}
       */
      notFound(imageId) {
        return `Scene image not found: ${imageId}`;
      },
    }),
  });

  #store;
  #campaignGate;
  #streamRunner;
  #avatarResponder;
  #secretRedactor;
  #sceneImageService;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, SceneImageRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
    this.#streamRunner = services.streamRunner;
    this.#avatarResponder = services.avatarResponder;
    this.#secretRedactor = services.secretRedactor;
    this.#sceneImageService = services.sceneImageService;
  }

  /**
   * @template ResultType
   * @param {ResultType | null} sceneImage
   * @param {string} imageId
   * @returns {ResultType}
   * @throws {Error}
   */
  static #requireSceneImage(sceneImage, imageId) {
    return RequestChecks.requireFound(sceneImage, SceneImageRoutes.#Settings.Messages.notFound(imageId));
  }

  /**
   * @template ResultType
   * @param {string} campaignId
   * @param {{exclusive: boolean}} lockOptions
   * @param {() => ResultType} action
   * @returns {Promise<ResultType>}
   * @throws {Error}
   */
  async #withRequiredCampaignLock(campaignId, lockOptions, action) {
    return await this.#campaignGate.withCampaignLock(campaignId, lockOptions, async () => {
      this.#campaignGate.requireCampaign(campaignId);
      return action();
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {readonly string[]} allowedKeys
   * @param {string} label
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  async #readSceneImageBody(request, allowedKeys, label) {
    return await RequestChecks.readCheckedBody(request.raw, allowedKeys, label, {
      maxBytes: SceneImageRoutes.#Settings.PutMaxBodyBytes,
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @param {{allowedKeys: readonly string[], label: string, readOptions: {allowEmpty?: boolean}, generate: (campaignId: string, body: Record<string, unknown>, signal: AbortSignal) => Promise<object>}} options
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async #answerGeneration(request, reply, { allowedKeys, label, readOptions, generate }) {
    const { campaignId } = request.params;
    this.#campaignGate.requireCampaign(campaignId);
    RequestChecks.requireService(this.#sceneImageService, SceneImageRoutes.#Settings.Messages.Unavailable);
    this.#avatarResponder.requireApiKey();
    const body = await RequestChecks.readCheckedBody(request.raw, allowedKeys, label, readOptions);
    try {
      const generated = await this.#campaignGate.withCampaignLock(campaignId, { exclusive: false }, async () => {
        return await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
          return await generate(campaignId, body, signal);
        });
      });
      reply.code(HttpStatus.Ok).send(generated);
    } catch (generationError) {
      if (
        generationError !== null &&
        typeof generationError === SqliteStore.Settings.ObjectType &&
        generationError.isContentRefusal === true
      ) {
        const safeMessage = this.#secretRedactor.redactError(generationError, request.worldsContext.extraSecrets);
        reply.code(HttpStatus.UnprocessableEntity).send({
          error: safeMessage,
          refused: true,
        });
        return reply;
      }
      throw generationError;
    }
    return reply;
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = SceneImageRoutes.#Settings;
    table.add(settings.CollectionPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listSceneImages.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createSceneImage.bind(this) },
    });
    table.add(settings.DraftPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.draftPrompt.bind(this) },
    });
    table.add(settings.RenderPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.renderImage.bind(this) },
    });
    table.add(settings.ItemPath, {
      [HttpMethod.Put]: { bucket: RouteBucket.Api, handler: this.updateSceneImage.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteSceneImage.bind(this) },
    });
    table.add(settings.FilePath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getSceneImageFile.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listSceneImages(request, reply) {
    const settings = SceneImageRoutes.#Settings;
    const { campaignId } = request.params;
    const { searchParams } = request.worldsContext;
    for (const paramName of searchParams.keys()) {
      if (!settings.ListQueryParamSet.has(paramName)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.unknownQueryParam(paramName));
      }
    }
    const limit = RequestChecks.parseIntParam(searchParams.get(settings.LimitRule.name), settings.LimitRule);
    const rawBeforeId = searchParams.get(settings.BeforeIdParam);
    let beforeId = null;
    if (rawBeforeId !== null) {
      const trimmedBeforeId = rawBeforeId.trim();
      if (trimmedBeforeId.length === SqliteStore.Settings.Zero) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidBeforeId);
      }
      beforeId = trimmedBeforeId;
    }
    const sceneNumber = RequestChecks.parseIntParam(
      searchParams.get(settings.SceneNumberRule.name),
      settings.SceneNumberRule,
    );
    const page = await this.#withRequiredCampaignLock(campaignId, { exclusive: false }, () => {
      return this.#store.listSceneImages(campaignId, { limit, beforeId, sceneNumber });
    });
    reply.code(HttpStatus.Ok).send(page);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createSceneImage(request, reply) {
    const { campaignId } = request.params;
    const body = await this.#readSceneImageBody(
      request,
      SqliteStore.Settings.SceneImageCreateKeys,
      SceneImageRoutes.#Settings.Label.Create,
    );
    const sceneImage = await this.#withRequiredCampaignLock(campaignId, { exclusive: true }, () => {
      return this.#store.createSceneImage(campaignId, body);
    });
    reply.code(HttpStatus.Created).send({ sceneImage });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async draftPrompt(request, reply) {
    const settings = SceneImageRoutes.#Settings;
    return await this.#answerGeneration(request, reply, {
      allowedKeys: settings.DraftKeys,
      label: settings.Label.Draft,
      readOptions: { allowEmpty: true },
      generate: async (campaignId, body, signal) => {
        return await this.#sceneImageService.draftPrompt({
          campaignId,
          userFocus: body.userFocus,
          safeFraming: body.safeFraming,
          stylePreset: body.stylePreset,
          customStyle: body.customStyle,
          aspectRatio: body.aspectRatio,
          promptModelOverride: body.promptModelOverride,
          signal,
        });
      },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async renderImage(request, reply) {
    const settings = SceneImageRoutes.#Settings;
    return await this.#answerGeneration(request, reply, {
      allowedKeys: settings.RenderKeys,
      label: settings.Label.Render,
      readOptions: {},
      generate: async (campaignId, body, signal) => {
        return await this.#sceneImageService.renderImage({
          campaignId,
          prompt: body.prompt,
          stylePreset: body.stylePreset,
          customStyle: body.customStyle,
          aspectRatio: body.aspectRatio,
          imageModel: body.imageModel,
          referenceCharacterIds: body.referenceCharacterIds,
          previousSceneImageId: body.previousSceneImageId,
          signal,
        });
      },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateSceneImage(request, reply) {
    const { campaignId, imageId } = request.params;
    const body = await this.#readSceneImageBody(
      request,
      SqliteStore.Settings.SceneImageUpdateKeys,
      SceneImageRoutes.#Settings.Label.Update,
    );
    const updatedSceneImage = await this.#withRequiredCampaignLock(campaignId, { exclusive: true }, () => {
      return this.#store.updateSceneImage(campaignId, imageId, body);
    });
    const sceneImage = SceneImageRoutes.#requireSceneImage(updatedSceneImage, imageId);
    reply.code(HttpStatus.Ok).send({ sceneImage });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteSceneImage(request, reply) {
    const { campaignId, imageId } = request.params;
    const deleted = await this.#withRequiredCampaignLock(campaignId, { exclusive: true }, () => {
      return this.#store.deleteSceneImage(campaignId, imageId);
    });
    RequestChecks.requireDeleted(deleted, SceneImageRoutes.#Settings.Messages.notFound(imageId));
    reply.code(HttpStatus.Ok).send({ deleted: true, id: imageId });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getSceneImageFile(request, reply) {
    const { campaignId, imageId } = request.params;
    const imageFile = await this.#withRequiredCampaignLock(campaignId, { exclusive: false }, () => {
      return this.#store.getSceneImageFile(campaignId, imageId);
    });
    SceneImageRoutes.#requireSceneImage(imageFile, imageId);
    this.#avatarResponder.sendAvatarBlob(request.raw, reply.raw, {
      entityId: imageFile.id,
      avatar: imageFile,
      searchParams: request.worldsContext.searchParams,
      etagPrefix: SceneImageRoutes.#Settings.ETagPrefix,
    });
    return reply;
  }
}
