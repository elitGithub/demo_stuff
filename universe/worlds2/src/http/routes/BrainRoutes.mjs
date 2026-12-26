import { SqliteStore } from '../../store/SqliteStore.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class BrainRoutes {
  static #Settings = Object.freeze({
    StatusPath: '/api/campaigns/:campaignId/brain',
    CharactersPath: '/api/campaigns/:campaignId/brain/characters',
    SummariesPath: '/api/campaigns/:campaignId/brain/characters/:characterId/summaries',
    ProposalsPath: '/api/campaigns/:campaignId/brain/proposals',
    AcceptAllPath: '/api/campaigns/:campaignId/brain/proposals/accept-all',
    AcceptPath: '/api/campaigns/:campaignId/brain/proposals/:proposalId/accept',
    DropPath: '/api/campaigns/:campaignId/brain/proposals/:proposalId/drop',
    ReviewPath: '/api/campaigns/:campaignId/brain/review',
    RoundsPath: '/api/campaigns/:campaignId/brain/rounds',
    AcceptKeys: Object.freeze([RequestChecks.Field.Text, RequestChecks.Field.Bond, RequestChecks.Field.Temperature]),
    AcceptAllKeys: Object.freeze(['proposalIds']),
    RoundKeys: Object.freeze(['characterIds']),
    Label: Object.freeze({
      Accept: 'acceptProposal',
      AcceptAll: 'acceptAllProposals',
      Drop: 'dropProposal',
      Round: 'brainRound',
    }),
    Messages: Object.freeze({
      BondType: 'bond must be a string.',
      TemperatureType: 'temperature must be a string.',
      CharacterIdsShape: 'characterIds must be a non-empty array of distinct character ids.',
      ProposalIdsShape: 'proposalIds must be a non-empty array of distinct proposal ids.',
    }),
  });

  #store;
  #campaignGate;
  #streamRunner;
  #brainRoundService;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, BrainRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
    this.#streamRunner = services.streamRunner;
    this.#brainRoundService = services.brainRoundService;
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isDistinctIdList(value) {
    return Array.isArray(value)
      && value.length > SqliteStore.Settings.Zero
      && value.every(
        (listedId) => typeof listedId === SqliteStore.Settings.StringType
          && listedId.length > SqliteStore.Settings.Zero,
      )
      && new Set(value).size === value.length;
  }

  /**
   * @param {unknown} value
   * @param {string} message
   * @returns {void}
   * @throws {Error}
   */
  static #assertOptionalString(value, message) {
    if (value !== undefined && typeof value !== SqliteStore.Settings.StringType) {
      throw HttpError.create(HttpStatus.BadRequest, message);
    }
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @returns {{limit: number, after: string | null}}
   * @throws {Error}
   */
  #readEnsembleListPage(request) {
    this.#campaignGate.requireEnsembleCampaign(request.params.campaignId);
    const { limit, after } = RequestChecks.parseListQuery(request.worldsContext.searchParams);
    return { limit, after };
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {readonly string[]} allowedKeys
   * @param {string} label
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  async #readOptionalEnsembleBody(request, allowedKeys, label) {
    return await this.#campaignGate.readEnsembleCampaignBody(
      request.params.campaignId,
      request.raw,
      allowedKeys,
      label,
      { allowEmpty: true },
    );
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = BrainRoutes.#Settings;
    table.add(settings.StatusPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getStatus.bind(this) },
    });
    table.add(settings.CharactersPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listCharacters.bind(this) },
    });
    table.add(settings.SummariesPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listSummaries.bind(this) },
    });
    table.add(settings.ProposalsPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listProposals.bind(this) },
    });
    table.add(settings.AcceptAllPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.acceptAllProposals.bind(this) },
    });
    table.add(settings.AcceptPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.acceptProposal.bind(this) },
    });
    table.add(settings.DropPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.dropProposal.bind(this) },
    });
    table.add(settings.ReviewPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listReview.bind(this) },
    });
    table.add(settings.RoundsPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.runRound.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getStatus(request, reply) {
    const { campaignId } = request.params;
    this.#campaignGate.requireEnsembleCampaign(campaignId);
    reply.code(HttpStatus.Ok).send(this.#brainRoundService.status(campaignId));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listCharacters(request, reply) {
    const { campaignId } = request.params;
    const page = this.#readEnsembleListPage(request);
    reply.code(HttpStatus.Ok).send(this.#store.listBrainCharacters(campaignId, page));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listSummaries(request, reply) {
    const { campaignId, characterId } = request.params;
    const page = this.#readEnsembleListPage(request);
    reply.code(HttpStatus.Ok).send(
      RequestChecks.requireFound(this.#store.listBrainSummaries(campaignId, characterId, page)),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listProposals(request, reply) {
    const { campaignId } = request.params;
    const page = this.#readEnsembleListPage(request);
    reply.code(HttpStatus.Ok).send(this.#store.listPendingBrainProposals(campaignId, page));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async acceptAllProposals(request, reply) {
    const settings = BrainRoutes.#Settings;
    const { campaignId } = request.params;
    const body = await this.#readOptionalEnsembleBody(request, settings.AcceptAllKeys, settings.Label.AcceptAll);
    if (!BrainRoutes.#isDistinctIdList(body.proposalIds)) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ProposalIdsShape);
    }
    const acceptedAll = await this.#campaignGate.withExclusiveLockAfterBookkeeping(
      campaignId,
      () => this.#store.acceptAllBrainProposals(campaignId, { proposalIds: body.proposalIds }),
    );
    reply.code(HttpStatus.Ok).send(acceptedAll);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async acceptProposal(request, reply) {
    const settings = BrainRoutes.#Settings;
    const { campaignId, proposalId } = request.params;
    const body = await this.#readOptionalEnsembleBody(request, settings.AcceptKeys, settings.Label.Accept);
    BrainRoutes.#assertOptionalString(body.text, RequestChecks.TextTypeMessage);
    BrainRoutes.#assertOptionalString(body.bond, settings.Messages.BondType);
    BrainRoutes.#assertOptionalString(body.temperature, settings.Messages.TemperatureType);
    const accepted = await this.#campaignGate.withExclusiveLockAfterBookkeeping(
      campaignId,
      () => RequestChecks.requireFound(this.#store.acceptBrainProposal(
        campaignId,
        proposalId,
        {
          text: body.text === undefined ? null : body.text,
          bond: body.bond === undefined ? null : body.bond,
          temperature: body.temperature === undefined ? null : body.temperature,
        },
      )),
    );
    reply.code(HttpStatus.Ok).send(accepted);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async dropProposal(request, reply) {
    const settings = BrainRoutes.#Settings;
    const { campaignId, proposalId } = request.params;
    await this.#readOptionalEnsembleBody(request, RequestChecks.NoKeys, settings.Label.Drop);
    const dropped = await this.#campaignGate.withExclusiveLockAfterBookkeeping(
      campaignId,
      () => RequestChecks.requireFound(this.#store.dropBrainProposal(campaignId, proposalId)),
    );
    reply.code(HttpStatus.Ok).send(dropped);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listReview(request, reply) {
    const { campaignId } = request.params;
    const page = this.#readEnsembleListPage(request);
    reply.code(HttpStatus.Ok).send(this.#store.listEntriesNeedingReview(campaignId, page));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async runRound(request, reply) {
    const settings = BrainRoutes.#Settings;
    const { campaignId } = request.params;
    const body = await this.#readOptionalEnsembleBody(request, settings.RoundKeys, settings.Label.Round);
    const hasCharacterIds = body.characterIds !== undefined;
    if (hasCharacterIds && !BrainRoutes.#isDistinctIdList(body.characterIds)) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.CharacterIdsShape);
    }
    const characterIds = hasCharacterIds ? body.characterIds : null;
    this.#brainRoundService.plan({ campaignId, characterIds });

    await this.#campaignGate.withCampaignLock(campaignId, { exclusive: false }, async () => {
      reply.hijack();
      await this.#streamRunner.runSseStream(request.raw, reply.raw, async (signal, emit) => {
        await this.#campaignGate.awaitCampaignBookkeeping(campaignId, { signal });
        return await this.#brainRoundService.run({
          campaignId,
          characterIds,
          signal,
          emit: async (eventName, payload) => {
            await emit({ event: eventName, data: payload });
          },
        });
      }, { sendTurnDone: false, campaignId });
    });
    return reply;
  }
}
