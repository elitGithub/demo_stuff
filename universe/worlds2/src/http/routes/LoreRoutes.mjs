import { SqliteStore } from '../../store/SqliteStore.mjs';
import { EncounterNpcPresence } from '../../store/enums/EncounterNpcPresence.mjs';
import { LoreCategory } from '../../store/enums/LoreCategory.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class LoreRoutes {
  static #Settings = Object.freeze({
    GlossaryPath: '/api/campaigns/:campaignId/glossary',
    GlossaryEntryPath: '/api/campaigns/:campaignId/glossary/:entryId',
    HooksPath: '/api/campaigns/:campaignId/hooks',
    HookPath: '/api/campaigns/:campaignId/hooks/:hookId',
    EncounterNpcsPath: '/api/campaigns/:campaignId/encounter-npcs',
    EncounterNpcPath: '/api/campaigns/:campaignId/encounter-npcs/:npcId',
    CategoryParam: 'category',
    ActiveParam: 'active',
    PresenceParam: 'presence',
    ActiveTrueDigit: '1',
    ActiveTrueWord: 'true',
    ActiveFalseDigit: '0',
    ActiveFalseWord: 'false',
    Label: Object.freeze({
      GlossaryEntry: 'glossaryEntry',
      Hook: 'hook',
      EncounterNpc: 'encounterNpc',
    }),
    Messages: Object.freeze({
      InvalidActiveParam: 'active must be 1, 0, true, or false.',
      InvalidPresenceParam: 'presence must be active, remote, or departed.',
    }),
  });

  #store;
  #campaignGate;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, LoreRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
  }

  /**
   * @param {import('fastify').FastifyReply} reply
   * @param {boolean} deleted
   * @param {string} id
   * @returns {void}
   * @throws {Error}
   */
  static #sendDeleted(reply, deleted, id) {
    RequestChecks.requireDeleted(deleted);
    reply.code(HttpStatus.Ok).send({ deleted: true, id });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {readonly string[]} allowedKeys
   * @param {string} label
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  async #readCampaignBody(request, allowedKeys, label) {
    this.#campaignGate.requireCampaign(request.params.campaignId);
    return await RequestChecks.readCheckedBody(request.raw, allowedKeys, label);
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {readonly string[]} allowedKeys
   * @param {string} label
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  async #readIdleCampaignBody(request, allowedKeys, label) {
    const body = await this.#readCampaignBody(request, allowedKeys, label);
    this.#campaignGate.requireIdleCampaign(request.params.campaignId);
    return body;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  async #readGlossaryBody(request) {
    return await this.#readCampaignBody(
      request,
      SqliteStore.Settings.GlossaryAllowedKeys,
      LoreRoutes.#Settings.Label.GlossaryEntry,
    );
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   * @throws {Error}
   */
  #requireIdle(campaignId) {
    this.#campaignGate.requireCampaign(campaignId);
    this.#campaignGate.requireIdleCampaign(campaignId);
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = LoreRoutes.#Settings;
    table.add(settings.GlossaryPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listGlossaryEntries.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createGlossaryEntry.bind(this) },
    });
    table.add(settings.GlossaryEntryPath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.updateGlossaryEntry.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteGlossaryEntry.bind(this) },
    });
    table.add(settings.HooksPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listHooks.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createHook.bind(this) },
    });
    table.add(settings.HookPath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.updateHook.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteHook.bind(this) },
    });
    table.add(settings.EncounterNpcsPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listEncounterNpcs.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createEncounterNpc.bind(this) },
    });
    table.add(settings.EncounterNpcPath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.updateEncounterNpc.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteEncounterNpc.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listGlossaryEntries(request, reply) {
    const settings = LoreRoutes.#Settings;
    const { campaignId } = request.params;
    const { searchParams } = request.worldsContext;
    this.#campaignGate.requireCampaign(campaignId);
    const { limit, after, q: rawQuery } = RequestChecks.parseListQuery(searchParams);
    if (
      rawQuery !== null &&
      (
        rawQuery.length > SqliteStore.Settings.MaxGlossaryQueryLength ||
        SqliteStore.Settings.ControlCharPattern.test(rawQuery)
      )
    ) {
      throw HttpError.create(
        HttpStatus.BadRequest,
        RequestChecks.queryTooLongMessage(SqliteStore.Settings.MaxGlossaryQueryLength),
      );
    }
    const category = RequestChecks.parseOptionalTextParam(searchParams, settings.CategoryParam);
    if (category !== null) {
      LoreCategory.label(category);
    }
    reply.code(HttpStatus.Ok).send(
      this.#store.listGlossaryEntries(campaignId, { query: rawQuery, category, limit, after }),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createGlossaryEntry(request, reply) {
    const { campaignId } = request.params;
    const body = await this.#readGlossaryBody(request);
    reply.code(HttpStatus.Created).send(this.#store.createGlossaryEntry(campaignId, body));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateGlossaryEntry(request, reply) {
    const { campaignId, entryId } = request.params;
    const body = await this.#readGlossaryBody(request);
    reply.code(HttpStatus.Ok).send(
      RequestChecks.requireFound(this.#store.updateGlossaryEntry(campaignId, entryId, body)),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteGlossaryEntry(request, reply) {
    const { campaignId, entryId } = request.params;
    this.#campaignGate.requireCampaign(campaignId);
    const deleted = this.#store.deleteGlossaryEntry(campaignId, entryId);
    LoreRoutes.#sendDeleted(reply, deleted, entryId);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listHooks(request, reply) {
    const { campaignId } = request.params;
    this.#campaignGate.requireCampaign(campaignId);
    reply.code(HttpStatus.Ok).send({ items: this.#store.listCampaignHooks(campaignId) });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createHook(request, reply) {
    const { campaignId } = request.params;
    const body = await this.#readIdleCampaignBody(
      request,
      SqliteStore.Settings.HookCreateKeys,
      LoreRoutes.#Settings.Label.Hook,
    );
    reply.code(HttpStatus.Created).send(this.#store.createCampaignHook(campaignId, body));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateHook(request, reply) {
    const { campaignId, hookId } = request.params;
    const body = await this.#readIdleCampaignBody(
      request,
      SqliteStore.Settings.HookUpdateKeys,
      LoreRoutes.#Settings.Label.Hook,
    );
    reply.code(HttpStatus.Ok).send(
      RequestChecks.requireFound(this.#store.updateCampaignHook(campaignId, hookId, body)),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteHook(request, reply) {
    const { campaignId, hookId } = request.params;
    this.#requireIdle(campaignId);
    const deleted = this.#store.deleteCampaignHook(campaignId, hookId);
    LoreRoutes.#sendDeleted(reply, deleted, hookId);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listEncounterNpcs(request, reply) {
    const settings = LoreRoutes.#Settings;
    const { campaignId } = request.params;
    const { searchParams } = request.worldsContext;
    this.#campaignGate.requireCampaign(campaignId);
    let active = null;
    if (searchParams.has(settings.ActiveParam)) {
      const rawActive = searchParams.get(settings.ActiveParam);
      if (rawActive === settings.ActiveTrueDigit || rawActive === settings.ActiveTrueWord) {
        active = true;
      } else if (rawActive === settings.ActiveFalseDigit || rawActive === settings.ActiveFalseWord) {
        active = false;
      } else {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidActiveParam);
      }
    }
    let presence = null;
    if (searchParams.has(settings.PresenceParam)) {
      const rawPresence = searchParams.get(settings.PresenceParam);
      if (!EncounterNpcPresence.isValid(rawPresence)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidPresenceParam);
      }
      presence = rawPresence;
    }
    if (active !== null && presence !== null) {
      throw HttpError.create(HttpStatus.BadRequest, SqliteStore.Settings.SoloMessages.NpcFilterMutualExclusion);
    }
    const { limit, after } = RequestChecks.parseListQuery(searchParams);
    reply.code(HttpStatus.Ok).send(
      this.#store.listEncounterNpcs(campaignId, { active, presence, limit, after }),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createEncounterNpc(request, reply) {
    const { campaignId } = request.params;
    const body = await this.#readIdleCampaignBody(
      request,
      SqliteStore.Settings.NpcCreateKeys,
      LoreRoutes.#Settings.Label.EncounterNpc,
    );
    reply.code(HttpStatus.Created).send(this.#store.createEncounterNpc(campaignId, body));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateEncounterNpc(request, reply) {
    const { campaignId, npcId } = request.params;
    const body = await this.#readIdleCampaignBody(
      request,
      SqliteStore.Settings.NpcUpdateKeys,
      LoreRoutes.#Settings.Label.EncounterNpc,
    );
    reply.code(HttpStatus.Ok).send(
      RequestChecks.requireFound(this.#store.updateEncounterNpc(campaignId, npcId, body)),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteEncounterNpc(request, reply) {
    const { campaignId, npcId } = request.params;
    this.#requireIdle(campaignId);
    const deleted = this.#store.deleteEncounterNpc(campaignId, npcId);
    LoreRoutes.#sendDeleted(reply, deleted, npcId);
    return reply;
  }
}
