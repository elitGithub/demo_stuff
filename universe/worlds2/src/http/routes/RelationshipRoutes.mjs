import { WorldStateMigrationService } from '../../scribe/WorldStateMigrationService.mjs';
import { WorldStateStore } from '../../store/WorldStateStore.mjs';
import { EntityRefKind } from '../../store/enums/EntityRefKind.mjs';
import { PactStatus } from '../../store/enums/PactStatus.mjs';
import { RelationshipFacetKind } from '../../store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from '../../store/enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from '../../store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../../store/enums/RelationshipMilestoneWeight.mjs';
import { WorldStateVisibility } from '../../store/enums/WorldStateVisibility.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { WorldStateRequest } from '../WorldStateRequest.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class RelationshipRoutes {
  static #Field = Object.freeze({
    ...WorldStateRequest.Field,
    Bond: RequestChecks.Field.Bond,
    Temperature: RequestChecks.Field.Temperature,
    NeedsReview: 'needsReview',
    Kind: RequestChecks.Field.Kind,
    Strength: 'strength',
    Text: RequestChecks.Field.Text,
    Weight: 'weight',
    FacetId: 'facetId',
    Day: RequestChecks.Field.Day,
    SceneNumber: RequestChecks.Field.SceneNumber,
    TurnSeq: 'turnSeq',
  });

  static #Param = Object.freeze({
    PactStatus: 'pactStatus',
    FromKind: WorldStateMigrationService.Settings.EndpointKeys.FromKind,
    FromRef: WorldStateMigrationService.Settings.EndpointKeys.FromRef,
    IncludeFaded: 'includeFaded',
    PactPage: 'pactPage',
  });

  static #RelationshipKeys = Object.freeze([
    RelationshipRoutes.#Field.Bond,
    RelationshipRoutes.#Field.Temperature,
    ...WorldStateRequest.SharingKeys,
  ]);

  static #FacetBaseKeys = Object.freeze([
    RelationshipRoutes.#Field.Kind,
    RelationshipRoutes.#Field.Text,
  ]);

  static #FacetCreateFields = Object.freeze([
    RelationshipRoutes.#Field.Strength,
    RelationshipRoutes.#Field.Visibility,
    RelationshipRoutes.#Field.Pinned,
  ]);

  static #FacetPatchFields = Object.freeze([
    ...RelationshipRoutes.#FacetBaseKeys,
    ...RelationshipRoutes.#FacetCreateFields,
    RelationshipRoutes.#Field.Status,
    RelationshipRoutes.#Field.NeedsReview,
  ]);

  static #MilestoneCreateFields = Object.freeze([
    RelationshipRoutes.#Field.Weight,
    RelationshipRoutes.#Field.Day,
    RelationshipRoutes.#Field.SceneNumber,
    RelationshipRoutes.#Field.TurnSeq,
    RelationshipRoutes.#Field.Visibility,
    RelationshipRoutes.#Field.Pinned,
  ]);

  static #MilestonePatchFields = Object.freeze([
    RelationshipRoutes.#Field.Summary,
    ...RelationshipRoutes.#MilestoneCreateFields,
    RelationshipRoutes.#Field.NeedsReview,
  ]);

  static #MilestoneCreateKeys = Object.freeze([
    RelationshipRoutes.#Field.Summary,
    RelationshipRoutes.#Field.FacetId,
    RelationshipRoutes.#Field.Knowers,
    ...RelationshipRoutes.#MilestoneCreateFields,
  ]);

  static #Settings = Object.freeze({
    CollectionPath: '/api/campaigns/:campaignId/relationships',
    ItemPath: '/api/campaigns/:campaignId/relationships/:relationshipId',
    FacetsPath: '/api/campaigns/:campaignId/relationships/:relationshipId/facets',
    FacetPath: '/api/campaigns/:campaignId/relationships/:relationshipId/facets/:facetId',
    MilestonesPath: '/api/campaigns/:campaignId/relationships/:relationshipId/milestones',
    MilestonePath: '/api/campaigns/:campaignId/relationships/:relationshipId/milestones/:milestoneId',
    ListParams: Object.freeze([
      RequestChecks.QueryParam,
      RelationshipRoutes.#Param.PactStatus,
      RelationshipRoutes.#Param.FromKind,
      RelationshipRoutes.#Param.FromRef,
      RelationshipRoutes.#Param.IncludeFaded,
      WorldStateRequest.PageRule.name,
      RelationshipRoutes.#Param.PactPage,
      WorldStateRequest.PageSizeRule.name,
    ]),
    PutKeys: Object.freeze([
      ...Object.values(WorldStateMigrationService.Settings.EndpointKeys),
      ...RelationshipRoutes.#RelationshipKeys,
    ]),
    PatchKeys: Object.freeze([...RelationshipRoutes.#RelationshipKeys, RelationshipRoutes.#Field.NeedsReview]),
    PutCopyFields: Object.freeze([RelationshipRoutes.#Field.Temperature]),
    FacetCreateKeys: Object.freeze([
      ...RelationshipRoutes.#FacetBaseKeys,
      ...RelationshipRoutes.#FacetCreateFields,
      RelationshipRoutes.#Field.Knowers,
    ]),
    FacetPatchKeys: Object.freeze([...RelationshipRoutes.#FacetPatchFields, RelationshipRoutes.#Field.Knowers]),
    MilestoneCreateKeys: RelationshipRoutes.#MilestoneCreateKeys,
    MilestonePatchKeys: Object.freeze([
      ...RelationshipRoutes.#MilestoneCreateKeys,
      RelationshipRoutes.#Field.NeedsReview,
    ]),
    Label: Object.freeze({
      Query: 'relationships query',
      Relationship: 'relationship',
      RelationshipPatch: 'relationshipPatch',
      FacetCreate: 'relationshipFacet',
      FacetPatch: 'relationshipFacetPatch',
      MilestoneCreate: 'relationshipMilestone',
      MilestonePatch: 'relationshipMilestonePatch',
    }),
    Messages: Object.freeze({
      PinnedBoolean: 'pinned must be a boolean.',
      NeedsReviewBoolean: 'needsReview must be a boolean.',
      InvalidFromKindParam: 'fromKind must be a valid EntityRefKind.',
      InvalidFromRefParam: 'fromRef must be a non-empty string.',
      InvalidIncludeFadedParam: 'includeFaded must be true or false.',
      InvalidFacetId: 'facetId must be null or a non-empty string.',
      InvalidPactStatusFilter: 'pactStatus must be active, history, all, fulfilled, broken, or ended.',
      /**
       * @param {string} relationshipId
       * @returns {string}
       */
      relationshipNotFound(relationshipId) {
        return `Relationship not found: ${relationshipId}`;
      },
      /**
       * @param {string} facetId
       * @returns {string}
       */
      facetNotFound(facetId) {
        return `Relationship facet not found: ${facetId}`;
      },
      /**
       * @param {string} milestoneId
       * @returns {string}
       */
      milestoneNotFound(milestoneId) {
        return `Relationship milestone not found: ${milestoneId}`;
      },
    }),
  });

  #store;
  #campaignGate;
  #worldStateRequest;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, RelationshipRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
    this.#worldStateRequest = services.worldStateRequest;
  }

  /**
   * @param {Record<string, unknown>} body
   * @returns {void}
   * @throws {Error}
   */
  static #assertSharingShape(body) {
    WorldStateRequest.assertOptionalLabel(WorldStateVisibility, body.visibility);
    RequestChecks.assertOptionalBoolean(body.pinned, RelationshipRoutes.#Settings.Messages.PinnedBoolean);
  }

  /**
   * @param {Record<string, unknown>} body
   * @returns {void}
   * @throws {Error}
   */
  static #assertPatchSharingShape(body) {
    RelationshipRoutes.#assertSharingShape(body);
    RequestChecks.assertOptionalBoolean(body.needsReview, RelationshipRoutes.#Settings.Messages.NeedsReviewBoolean);
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @returns {object}
   * @throws {Error}
   */
  #requireRelationship(campaignId, relationshipId) {
    return RequestChecks.requireFound(
      this.#store.worldState.getRelationship(campaignId, relationshipId),
      RelationshipRoutes.#Settings.Messages.relationshipNotFound(relationshipId),
    );
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {string} facetId
   * @returns {object}
   * @throws {Error}
   */
  #requireFacet(campaignId, relationshipId, facetId) {
    const existingRel = this.#requireRelationship(campaignId, relationshipId);
    const existingFacet = this.#store.worldState.getFacet(campaignId, facetId);
    if (existingFacet === null || existingFacet.relationshipId !== existingRel.id) {
      throw HttpError.create(HttpStatus.NotFound, RelationshipRoutes.#Settings.Messages.facetNotFound(facetId));
    }
    return existingFacet;
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {string} milestoneId
   * @returns {object}
   * @throws {Error}
   */
  #requireMilestone(campaignId, relationshipId, milestoneId) {
    const existingRel = this.#requireRelationship(campaignId, relationshipId);
    const existingMilestone = this.#store.worldState.getMilestone(campaignId, milestoneId);
    if (existingMilestone === null || existingMilestone.relationshipId !== existingRel.id) {
      throw HttpError.create(HttpStatus.NotFound, RelationshipRoutes.#Settings.Messages.milestoneNotFound(milestoneId));
    }
    return existingMilestone;
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {unknown} rawFacetId
   * @returns {string | null}
   * @throws {Error}
   */
  #resolveMilestoneFacetId(campaignId, relationshipId, rawFacetId) {
    if (rawFacetId === null) {
      return null;
    }
    if (!RequestChecks.isNonBlankString(rawFacetId)) {
      throw HttpError.create(HttpStatus.BadRequest, RelationshipRoutes.#Settings.Messages.InvalidFacetId);
    }
    const linkedFacet = this.#store.worldState.getFacet(campaignId, rawFacetId.trim());
    if (linkedFacet === null || linkedFacet.relationshipId !== relationshipId) {
      throw HttpError.create(HttpStatus.BadRequest, WorldStateStore.Settings.Messages.FacetNotOnRelationship);
    }
    return linkedFacet.id;
  }

  /**
   * @template ResultType
   * @param {string} campaignId
   * @param {ResultType} saved
   * @returns {ResultType}
   * @throws {Error}
   */
  #clearSnapshotsAfter(campaignId, saved) {
    this.#store.worldState.clearTurnSnapshots(campaignId);
    return saved;
  }

  /**
   * @param {import('fastify').FastifyReply} reply
   * @param {string} campaignId
   * @param {() => boolean} remove
   * @param {string} notFoundMessage
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async #answerDelete(reply, campaignId, remove, notFoundMessage) {
    return await WorldStateRequest.answerDelete(
      this.#campaignGate,
      reply,
      campaignId,
      () => {
        const didDelete = remove();
        if (didDelete) {
          this.#store.worldState.clearTurnSnapshots(campaignId);
        }
        return didDelete;
      },
      notFoundMessage,
    );
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = RelationshipRoutes.#Settings;
    table.add(settings.CollectionPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listRelationships.bind(this) },
      [HttpMethod.Put]: { bucket: RouteBucket.Api, handler: this.upsertRelationship.bind(this) },
    });
    table.add(settings.ItemPath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.patchRelationship.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteRelationship.bind(this) },
    });
    table.add(settings.FacetsPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createFacet.bind(this) },
    });
    table.add(settings.FacetPath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.patchFacet.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteFacet.bind(this) },
    });
    table.add(settings.MilestonesPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createMilestone.bind(this) },
    });
    table.add(settings.MilestonePath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.patchMilestone.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteMilestone.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listRelationships(request, reply) {
    const settings = RelationshipRoutes.#Settings;
    const params = RelationshipRoutes.#Param;
    const { campaignId } = request.params;
    const { searchParams } = request.worldsContext;
    const campaign = this.#campaignGate.requireEnsembleCampaign(campaignId);
    WorldStateRequest.assertAllowedQueryParams(searchParams, settings.ListParams, settings.Label.Query);
    const pactStatus = WorldStateRequest.parseStatusFilter(
      searchParams,
      params.PactStatus,
      PactStatus,
      settings.Messages.InvalidPactStatusFilter,
    );
    const fromKind = WorldStateRequest.parseEnumParam(
      searchParams,
      params.FromKind,
      EntityRefKind,
      settings.Messages.InvalidFromKindParam,
    );
    const fromRef = WorldStateRequest.parsePresentTextParam(
      searchParams,
      params.FromRef,
      settings.Messages.InvalidFromRefParam,
    );
    const includeFaded = RequestChecks.parseBooleanParam(
      searchParams,
      params.IncludeFaded,
      true,
      settings.Messages.InvalidIncludeFadedParam,
    );
    const query = WorldStateRequest.validateWorldStateSearchQuery(searchParams.get(RequestChecks.QueryParam));
    const page = WorldStateRequest.parseRuleParam(searchParams, WorldStateRequest.PageRule);
    const pactPage = searchParams.has(params.PactPage)
      ? RequestChecks.parseIntParam(searchParams.get(params.PactPage), WorldStateRequest.PageRule)
      : WorldStateRequest.PageRule.defaultValue;
    const pageSize = WorldStateRequest.parseRuleParam(searchParams, WorldStateRequest.PageSizeRule);
    const relResult = this.#store.worldState.listRelationships(campaignId, {
      q: query,
      page,
      pageSize,
      ...(fromKind !== null ? { fromKind } : {}),
      ...(fromRef !== null ? { fromRef } : {}),
      includeFaded,
    });
    const pactResult = this.#store.worldState.listPacts(campaignId, {
      status: pactStatus,
      q: query,
      page: pactPage,
      pageSize,
    });
    reply.code(HttpStatus.Ok).send({
      relationships: relResult.relationships,
      relationshipsTotal: relResult.total,
      relationshipsRestructuredAt: campaign.relationshipsRestructuredAt ?? null,
      pacts: pactResult.pacts,
      pactsTotal: pactResult.total,
      page: relResult.page,
      pactPage: pactResult.page,
      pageSize: relResult.pageSize,
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async upsertRelationship(request, reply) {
    const settings = RelationshipRoutes.#Settings;
    const { campaignId } = request.params;
    const body = await this.#campaignGate.readEnsembleCampaignBody(
      campaignId,
      request.raw,
      settings.PutKeys,
      settings.Label.Relationship,
    );
    WorldStateRequest.assertOptionalLabel(WorldStateVisibility, body.visibility);
    const upsertedRelationship = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const entityContext = this.#worldStateRequest.loadWorldStateEntityContext(campaignId);
      const upsertInput = {
        ...WorldStateRequest.resolveEndpointPair(body, entityContext),
        bond: body.bond,
        needsReview: false,
      };
      WorldStateRequest.copyDefinedFields(upsertInput, body, settings.PutCopyFields);
      WorldStateRequest.copySharing(upsertInput, body, entityContext);
      return this.#clearSnapshotsAfter(
        campaignId,
        this.#store.worldState.upsertRelationship(campaignId, upsertInput),
      );
    });
    reply.code(HttpStatus.Ok).send({ relationship: upsertedRelationship });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async patchRelationship(request, reply) {
    const settings = RelationshipRoutes.#Settings;
    const { campaignId, relationshipId } = request.params;
    const body = await this.#worldStateRequest.readPatchBody(
      campaignId,
      request.raw,
      settings.PatchKeys,
      settings.Label.RelationshipPatch,
    );
    RelationshipRoutes.#assertPatchSharingShape(body);
    const updatedRelationship = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const existing = this.#requireRelationship(campaignId, relationshipId);
      const upsertInput = {
        fromKind: existing.fromKind,
        fromRef: existing.fromRef,
        fromLabel: existing.fromLabel,
        toKind: existing.toKind,
        toRef: existing.toRef,
        toLabel: existing.toLabel,
        bond: body.bond === undefined ? existing.bond : body.bond,
        temperature: body.temperature === undefined ? existing.temperature : body.temperature,
        visibility: body.visibility === undefined ? existing.visibility : body.visibility,
        pinned: body.pinned === undefined ? existing.pinned : body.pinned,
        needsReview: body.needsReview === undefined ? existing.needsReview : body.needsReview,
        respectPinned: false,
      };
      this.#worldStateRequest.copyKnowersFromCampaign(upsertInput, body, campaignId);
      return this.#clearSnapshotsAfter(
        campaignId,
        this.#store.worldState.upsertRelationship(campaignId, upsertInput),
      );
    });
    reply.code(HttpStatus.Ok).send({ relationship: updatedRelationship });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteRelationship(request, reply) {
    const { campaignId, relationshipId } = request.params;
    return await this.#answerDelete(
      reply,
      campaignId,
      () => this.#store.worldState.deleteRelationship(campaignId, relationshipId),
      RelationshipRoutes.#Settings.Messages.relationshipNotFound(relationshipId),
    );
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createFacet(request, reply) {
    const settings = RelationshipRoutes.#Settings;
    const { campaignId, relationshipId } = request.params;
    const body = await this.#campaignGate.readEnsembleCampaignBody(
      campaignId,
      request.raw,
      settings.FacetCreateKeys,
      settings.Label.FacetCreate,
    );
    RelationshipFacetKind.label(body.kind);
    WorldStateRequest.assertOptionalLabel(RelationshipFacetStrength, body.strength);
    RelationshipRoutes.#assertSharingShape(body);
    const createdFacet = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const existingRel = this.#requireRelationship(campaignId, relationshipId);
      const createInput = {
        kind: body.kind,
        text: body.text,
        needsReview: false,
      };
      WorldStateRequest.copyDefinedFields(createInput, body, RelationshipRoutes.#FacetCreateFields);
      this.#worldStateRequest.copyKnowersFromCampaign(createInput, body, campaignId);
      return this.#clearSnapshotsAfter(
        campaignId,
        this.#store.worldState.createFacet(campaignId, existingRel.id, createInput),
      );
    });
    reply.code(HttpStatus.Created).send({ facet: createdFacet });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async patchFacet(request, reply) {
    const settings = RelationshipRoutes.#Settings;
    const { campaignId, relationshipId, facetId } = request.params;
    const body = await this.#worldStateRequest.readPatchBody(
      campaignId,
      request.raw,
      settings.FacetPatchKeys,
      settings.Label.FacetPatch,
    );
    WorldStateRequest.assertOptionalLabel(RelationshipFacetKind, body.kind);
    WorldStateRequest.assertOptionalLabel(RelationshipFacetStrength, body.strength);
    WorldStateRequest.assertOptionalLabel(RelationshipFacetStatus, body.status);
    RelationshipRoutes.#assertPatchSharingShape(body);
    const updatedFacet = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const existingFacet = this.#requireFacet(campaignId, relationshipId, facetId);
      const updatePatch = { respectPinned: false };
      WorldStateRequest.copyDefinedFields(updatePatch, body, RelationshipRoutes.#FacetPatchFields);
      this.#worldStateRequest.copyKnowersFromCampaign(updatePatch, body, campaignId);
      return this.#clearSnapshotsAfter(
        campaignId,
        this.#store.worldState.updateFacet(campaignId, existingFacet.id, updatePatch),
      );
    });
    reply.code(HttpStatus.Ok).send({ facet: updatedFacet });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteFacet(request, reply) {
    const { campaignId, relationshipId, facetId } = request.params;
    return await this.#answerDelete(
      reply,
      campaignId,
      () => this.#store.worldState.deleteFacet(
        campaignId,
        this.#requireFacet(campaignId, relationshipId, facetId).id,
      ),
      RelationshipRoutes.#Settings.Messages.facetNotFound(facetId),
    );
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createMilestone(request, reply) {
    const settings = RelationshipRoutes.#Settings;
    const { campaignId, relationshipId } = request.params;
    const body = await this.#campaignGate.readEnsembleCampaignBody(
      campaignId,
      request.raw,
      settings.MilestoneCreateKeys,
      settings.Label.MilestoneCreate,
    );
    WorldStateRequest.assertOptionalLabel(RelationshipMilestoneWeight, body.weight);
    RelationshipRoutes.#assertSharingShape(body);
    const createdMilestone = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const existingRel = this.#requireRelationship(campaignId, relationshipId);
      const createInput = {
        summary: body.summary,
        needsReview: false,
      };
      WorldStateRequest.copyDefinedFields(createInput, body, RelationshipRoutes.#MilestoneCreateFields);
      if (body.facetId !== undefined) {
        createInput.facetId = this.#resolveMilestoneFacetId(campaignId, existingRel.id, body.facetId);
      }
      this.#worldStateRequest.copyKnowersFromCampaign(createInput, body, campaignId);
      return this.#clearSnapshotsAfter(
        campaignId,
        this.#store.worldState.createMilestone(campaignId, existingRel.id, createInput),
      );
    });
    reply.code(HttpStatus.Created).send({ milestone: createdMilestone });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async patchMilestone(request, reply) {
    const settings = RelationshipRoutes.#Settings;
    const { campaignId, relationshipId, milestoneId } = request.params;
    const body = await this.#worldStateRequest.readPatchBody(
      campaignId,
      request.raw,
      settings.MilestonePatchKeys,
      settings.Label.MilestonePatch,
    );
    WorldStateRequest.assertOptionalLabel(RelationshipMilestoneWeight, body.weight);
    RelationshipRoutes.#assertPatchSharingShape(body);
    const updatedMilestone = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const existingMilestone = this.#requireMilestone(campaignId, relationshipId, milestoneId);
      const updatePatch = { respectPinned: false };
      WorldStateRequest.copyDefinedFields(updatePatch, body, RelationshipRoutes.#MilestonePatchFields);
      if (body.facetId !== undefined) {
        updatePatch.facetId = this.#resolveMilestoneFacetId(
          campaignId,
          existingMilestone.relationshipId,
          body.facetId,
        );
      }
      this.#worldStateRequest.copyKnowersFromCampaign(updatePatch, body, campaignId);
      return this.#clearSnapshotsAfter(
        campaignId,
        this.#store.worldState.updateMilestone(campaignId, existingMilestone.id, updatePatch),
      );
    });
    reply.code(HttpStatus.Ok).send({ milestone: updatedMilestone });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteMilestone(request, reply) {
    const { campaignId, relationshipId, milestoneId } = request.params;
    return await this.#answerDelete(
      reply,
      campaignId,
      () => this.#store.worldState.deleteMilestone(
        campaignId,
        this.#requireMilestone(campaignId, relationshipId, milestoneId).id,
      ),
      RelationshipRoutes.#Settings.Messages.milestoneNotFound(milestoneId),
    );
  }
}
