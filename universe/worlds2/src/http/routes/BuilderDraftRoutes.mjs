import { BuilderDraft } from '../../store/BuilderDraft.mjs';
import { StorePagination } from '../../store/StorePagination.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { Security } from '../Security.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class BuilderDraftRoutes {
  static MaxBodyBytes = 1024 * 1024;

  static #Settings = Object.freeze({
    CollectionPath: '/api/builder/drafts',
    ItemPath: '/api/builder/drafts/:draftId',
    DuplicatePath: '/api/builder/drafts/:draftId/duplicate',
    NotServicesMessage: 'BuilderDraftRoutes services must be an HttpServices.',
    CreatePatchKeys: BuilderDraft.Settings.AllowedCreatePatchKeys,
    DuplicateKeys: BuilderDraft.Settings.AllowedDuplicateKeys,
    QueryParam: 'q',
    LimitRule: Object.freeze({
      name: 'limit',
      min: StorePagination.Settings.MinLimit,
      max: StorePagination.Settings.MaxLimit,
      defaultValue: StorePagination.Settings.DefaultLimit,
    }),
    Label: Object.freeze({
      Draft: 'builderDraft',
      DraftDuplicate: 'builderDraftDuplicate',
    }),
    DraftNotFoundPrefix: 'Builder draft not found: ',
  });

  #store;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    if (!(services instanceof HttpServices)) {
      throw new TypeError(BuilderDraftRoutes.#Settings.NotServicesMessage);
    }
    this.#store = services.store;
  }

  /**
   * @param {string} draftId
   * @returns {Error}
   */
  static #draftNotFound(draftId) {
    return HttpError.create(HttpStatus.NotFound, `${BuilderDraftRoutes.#Settings.DraftNotFoundPrefix}${draftId}`);
  }

  /**
   * @param {object | null} draft
   * @param {string} draftId
   * @returns {object}
   * @throws {Error}
   */
  static #requireDraft(draft, draftId) {
    if (draft === null) {
      throw BuilderDraftRoutes.#draftNotFound(draftId);
    }
    return draft;
  }

  /**
   * @param {unknown} body
   * @returns {void}
   * @throws {Error}
   */
  static #assertDraftKeys(body) {
    const settings = BuilderDraftRoutes.#Settings;
    RequestChecks.assertAllowedKeys(body, settings.CreatePatchKeys, settings.Label.Draft);
  }

  /**
   * @param {import('fastify').FastifyReply} reply
   * @param {number} statusCode
   * @param {object} draft
   * @returns {void}
   */
  static #sendDraft(reply, statusCode, draft) {
    reply.code(statusCode).send({ draft });
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = BuilderDraftRoutes.#Settings;
    table.add(settings.CollectionPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listDrafts.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createDraft.bind(this) },
    });
    table.add(settings.ItemPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getDraft.bind(this) },
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.updateDraft.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteDraft.bind(this) },
    });
    table.add(settings.DuplicatePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.duplicateDraft.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listDrafts(request, reply) {
    const settings = BuilderDraftRoutes.#Settings;
    const { searchParams } = request.worldsContext;
    const limit = RequestChecks.parseIntParam(searchParams.get(settings.LimitRule.name), settings.LimitRule);
    const after = RequestChecks.parseCursorParam(searchParams);
    const query = searchParams.get(settings.QueryParam);
    reply.code(HttpStatus.Ok).send(this.#store.listBuilderDrafts({ limit, after, q: query }));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createDraft(request, reply) {
    const body = await Security.readJsonBody(request.raw, {
      maxBytes: BuilderDraftRoutes.MaxBodyBytes,
      allowEmpty: true,
    });
    BuilderDraftRoutes.#assertDraftKeys(body);
    const draft = this.#store.createBuilderDraft(body);
    BuilderDraftRoutes.#sendDraft(reply, HttpStatus.Created, draft);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getDraft(request, reply) {
    const { draftId } = request.params;
    const draft = BuilderDraftRoutes.#requireDraft(this.#store.getBuilderDraft(draftId), draftId);
    BuilderDraftRoutes.#sendDraft(reply, HttpStatus.Ok, draft);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateDraft(request, reply) {
    const { draftId } = request.params;
    const body = await Security.readJsonBody(request.raw, { maxBytes: BuilderDraftRoutes.MaxBodyBytes });
    BuilderDraftRoutes.#assertDraftKeys(body);
    const draft = BuilderDraftRoutes.#requireDraft(this.#store.updateBuilderDraft(draftId, body), draftId);
    BuilderDraftRoutes.#sendDraft(reply, HttpStatus.Ok, draft);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteDraft(request, reply) {
    const { draftId } = request.params;
    const deleted = this.#store.deleteBuilderDraft(draftId);
    if (!deleted) {
      throw BuilderDraftRoutes.#draftNotFound(draftId);
    }
    reply.code(HttpStatus.Ok).send({ deleted: true, id: draftId.trim() });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async duplicateDraft(request, reply) {
    const settings = BuilderDraftRoutes.#Settings;
    const { draftId } = request.params;
    const body = await Security.readJsonBody(request.raw, { allowEmpty: true });
    RequestChecks.assertAllowedKeys(body, settings.DuplicateKeys, settings.Label.DraftDuplicate);
    const draft = BuilderDraftRoutes.#requireDraft(this.#store.duplicateBuilderDraft(draftId, body), draftId);
    BuilderDraftRoutes.#sendDraft(reply, HttpStatus.Created, draft);
    return reply;
  }
}
