import { FindingStatus } from '../../store/enums/FindingStatus.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class FindingRoutes {
  static #Settings = Object.freeze({
    FindingsPath: '/api/campaigns/:campaignId/findings',
    DismissAllPath: '/api/campaigns/:campaignId/findings/dismiss-all',
    ResolvePath: '/api/campaigns/:campaignId/findings/:findingId/resolve',
    StatusParam: 'status',
    StringType: 'string',
    DismissAllOperation: 'dismissAllFindings',
    ResolveOperation: 'resolveFinding',
    NoAllowedKeys: Object.freeze([]),
    ResolveAllowedKeys: Object.freeze(['action', 'replacementText']),
    NotFoundPattern: /^Finding not found:/i,
    AlreadyResolvedPattern: /^Finding is already resolved/i,
    Messages: Object.freeze({
      InvalidActionPrefix: 'Invalid finding resolution action: ',
      ReplacementTextType: 'replacementText must be null or a string.',
    }),
  });

  #store;
  #campaignGate;
  #pedantService;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, FindingRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
    this.#pedantService = services.pedantService;
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = FindingRoutes.#Settings;
    table.add(settings.FindingsPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listFindings.bind(this) },
    });
    table.add(settings.DismissAllPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.dismissAllFindings.bind(this) },
    });
    table.add(settings.ResolvePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.resolveFinding.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listFindings(request, reply) {
    const settings = FindingRoutes.#Settings;
    const { campaignId } = request.params;
    const { searchParams } = request.worldsContext;
    this.#campaignGate.requireEnsembleCampaign(campaignId);
    let status = null;
    if (searchParams.has(settings.StatusParam)) {
      const requestedStatus = searchParams.get(settings.StatusParam);
      FindingStatus.label(requestedStatus);
      status = requestedStatus;
    }
    const { limit, after } = RequestChecks.parseListQuery(searchParams);
    reply.code(HttpStatus.Ok).send(this.#store.listFindings(campaignId, { status, limit, after }));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async dismissAllFindings(request, reply) {
    const settings = FindingRoutes.#Settings;
    const { campaignId } = request.params;
    this.#campaignGate.requireEnsembleCampaign(campaignId);
    await RequestChecks.readCheckedBody(request.raw, settings.NoAllowedKeys, settings.DismissAllOperation, {
      allowEmpty: true,
    });
    this.#campaignGate.requireIdleCampaign(campaignId);
    const result = await this.#campaignGate.withExclusiveLockAfterBookkeeping(
      campaignId,
      () => this.#pedantService.dismissAllOpenFindings(campaignId),
    );
    reply.code(HttpStatus.Ok).send(result);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async resolveFinding(request, reply) {
    const settings = FindingRoutes.#Settings;
    const { campaignId, findingId } = request.params;
    this.#campaignGate.requireEnsembleCampaign(campaignId);
    const body = await RequestChecks.readCheckedBody(
      request.raw,
      settings.ResolveAllowedKeys,
      settings.ResolveOperation,
    );
    if (
      body.action !== FindingStatus.Ruled &&
      body.action !== FindingStatus.Told &&
      body.action !== FindingStatus.Dismissed
    ) {
      throw HttpError.create(
        HttpStatus.BadRequest,
        `${settings.Messages.InvalidActionPrefix}${String(body.action)}`,
      );
    }
    if (
      body.replacementText !== undefined &&
      body.replacementText !== null &&
      typeof body.replacementText !== settings.StringType
    ) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ReplacementTextType);
    }
    this.#campaignGate.requireIdleCampaign(campaignId);

    try {
      const resolvedFinding = await this.#campaignGate.withExclusiveLockAfterBookkeeping(
        campaignId,
        () => this.#pedantService.resolveFinding({
          campaignId,
          findingId,
          action: body.action,
          replacementText: body.replacementText ?? null,
        }),
      );
      reply.code(HttpStatus.Ok).send(resolvedFinding);
    } catch (resolveError) {
      if (resolveError instanceof Error && settings.NotFoundPattern.test(resolveError.message)) {
        throw HttpError.create(HttpStatus.NotFound, resolveError.message);
      }
      if (resolveError instanceof Error && settings.AlreadyResolvedPattern.test(resolveError.message)) {
        throw HttpError.create(HttpStatus.Conflict, resolveError.message);
      }
      if (resolveError instanceof Error && !Number.isInteger(resolveError.statusCode)) {
        resolveError.statusCode = HttpStatus.BadRequest;
      }
      throw resolveError;
    }
    return reply;
  }
}
