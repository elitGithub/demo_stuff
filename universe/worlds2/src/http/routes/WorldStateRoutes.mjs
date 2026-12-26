import { RelationshipRestructureService } from '../../scribe/RelationshipRestructureService.mjs';
import { WorldStateMigrationService } from '../../scribe/WorldStateMigrationService.mjs';
import { SqliteStore } from '../../store/SqliteStore.mjs';
import { WorldStateEntityResolver } from '../../store/WorldStateEntityResolver.mjs';
import { ItemHolderKind } from '../../store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../../store/enums/ItemStatus.mjs';
import { WorldStateVisibility } from '../../store/enums/WorldStateVisibility.mjs';
import { CampaignGate } from '../CampaignGate.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { StreamRunner } from '../StreamRunner.mjs';
import { WorldStateRequest } from '../WorldStateRequest.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class WorldStateRoutes {
  static #Kind = Object.freeze({
    Migrate: 'migrate',
    Restructure: 'restructure-relationships',
  });

  static #Field = Object.freeze({
    ...WorldStateRequest.Field,
    Name: 'name',
    Description: 'description',
    QuantityText: 'quantityText',
    Holder: 'holder',
    HolderKind: 'holderKind',
    HolderRef: 'holderRef',
    HolderLabel: 'holderLabel',
    EndReason: 'endReason',
    Split: 'split',
    RemainingQuantityText: 'remainingQuantityText',
  });

  static #PatchStateFields = Object.freeze([
    WorldStateRoutes.#Field.Status,
    WorldStateRoutes.#Field.EndReason,
    WorldStateRoutes.#Field.Visibility,
    WorldStateRoutes.#Field.Pinned,
  ]);

  static #HolderKeys = Object.freeze([
    WorldStateRoutes.#Field.Holder,
    WorldStateRoutes.#Field.HolderKind,
    WorldStateRoutes.#Field.HolderRef,
    WorldStateRoutes.#Field.HolderLabel,
  ]);

  static #Settings = Object.freeze({
    ItemsPath: '/api/campaigns/:campaignId/items',
    ItemPath: '/api/campaigns/:campaignId/items/:itemId',
    PactsPath: '/api/campaigns/:campaignId/pacts',
    PactPath: '/api/campaigns/:campaignId/pacts/:pactId',
    BatchPrefix: '/api/campaigns/:campaignId/world-state/',
    PreviewSuffix: '/preview',
    ApplySuffix: '/apply',
    DismissSuffix: '/dismiss',
    ItemListParams: Object.freeze([
      WorldStateRoutes.#Field.Status,
      WorldStateRoutes.#Field.Holder,
      WorldStateRoutes.#Field.HolderKind,
      WorldStateRoutes.#Field.HolderRef,
      RequestChecks.QueryParam,
      WorldStateRequest.PageRule.name,
      WorldStateRequest.PageSizeRule.name,
    ]),
    ItemCreateKeys: Object.freeze([
      WorldStateRoutes.#Field.Name,
      WorldStateRoutes.#Field.Description,
      WorldStateRoutes.#Field.QuantityText,
      ...WorldStateRoutes.#HolderKeys,
      ...WorldStateRequest.SharingKeys,
    ]),
    ItemPatchKeys: Object.freeze([
      WorldStateRoutes.#Field.Name,
      WorldStateRoutes.#Field.Description,
      WorldStateRoutes.#Field.QuantityText,
      ...WorldStateRoutes.#HolderKeys,
      WorldStateRoutes.#Field.Status,
      WorldStateRoutes.#Field.EndReason,
      ...WorldStateRequest.SharingKeys,
      WorldStateRoutes.#Field.Split,
    ]),
    SplitKeys: Object.freeze([WorldStateRoutes.#Field.RemainingQuantityText, 'branches']),
    SplitBranchKeys: Object.freeze([
      ...WorldStateRoutes.#HolderKeys,
      WorldStateRoutes.#Field.QuantityText,
      'notes',
      WorldStateRoutes.#Field.Name,
      WorldStateRoutes.#Field.Description,
      WorldStateRoutes.#Field.Visibility,
      WorldStateRoutes.#Field.Knowers,
    ]),
    PactCreateKeys: Object.freeze([
      ...Object.values(WorldStateMigrationService.Settings.EndpointKeys),
      WorldStateRoutes.#Field.Summary,
      ...WorldStateRequest.SharingKeys,
    ]),
    PactPatchKeys: Object.freeze([
      WorldStateRoutes.#Field.Summary,
      WorldStateRoutes.#Field.Status,
      WorldStateRoutes.#Field.EndReason,
      ...WorldStateRequest.SharingKeys,
    ]),
    ItemCreateDetailFields: Object.freeze([
      WorldStateRoutes.#Field.Description,
      WorldStateRoutes.#Field.QuantityText,
    ]),
    ItemPatchDetailFields: Object.freeze([
      WorldStateRoutes.#Field.Name,
      WorldStateRoutes.#Field.Description,
      WorldStateRoutes.#Field.QuantityText,
    ]),
    SplitBranchDetailFields: Object.freeze([
      WorldStateRoutes.#Field.QuantityText,
      WorldStateRoutes.#Field.Name,
      WorldStateRoutes.#Field.Visibility,
    ]),
    SplitOptionFields: Object.freeze([WorldStateRoutes.#Field.RemainingQuantityText]),
    PactPatchFields: Object.freeze([WorldStateRoutes.#Field.Summary, ...WorldStateRoutes.#PatchStateFields]),
    Label: Object.freeze({
      ItemsQuery: 'items query',
      ItemCreate: 'item',
      ItemPatch: 'itemPatch',
      ItemSplit: 'itemSplit',
      ItemSplitBranch: 'itemSplitBranch',
      PactCreate: 'pact',
      PactPatch: 'pactPatch',
      MigrationPreview: 'worldStateMigrationPreview',
      MigrationApply: 'worldStateMigrationApply',
      MigrationDismiss: 'worldStateMigrationDismiss',
      RestructurePreview: 'relationshipRestructurePreview',
      RestructureApply: 'relationshipRestructureApply',
      RestructureDismiss: 'relationshipRestructureDismiss',
    }),
    AcceptHeader: 'accept',
    EventStreamMime: 'text/event-stream',
    ProgressEvent: 'progress',
    Messages: Object.freeze({
      MigrationUnavailable: 'World-state migration service is not available.',
      RelationshipRestructureUnavailable: 'Relationship restructure service is not available.',
      SplitConflict: 'split cannot be combined with other item update fields.',
      SplitBranchesRequired: 'split.branches must be a non-empty array.',
      SplitNotesConflict: 'split branch cannot specify both notes and description.',
      InvalidHolderConflict: 'Specify either holder or holderKind/holderRef/holderLabel, not both.',
      HolderRequired: 'holder or holderKind, holderRef, and holderLabel are required.',
      HolderTupleIncomplete: 'holderKind, holderRef, and holderLabel must all be non-empty strings.',
      InvalidHolderParam: 'holder query parameter must be a non-empty string.',
      ConflictingHolderParams: 'Cannot filter items by both holder and holderKind/holderRef.',
      InvalidHolderKindParam: 'holderKind must be a valid ItemHolderKind.',
      InvalidHolderRefParam: 'holderRef must be a non-empty string.',
      InvalidStatusFilter: 'status must be active, history, all, consumed, destroyed, or lost.',
      /**
       * @param {string} itemId
       * @returns {string}
       */
      itemNotFound(itemId) {
        return `Item not found: ${itemId}`;
      },
      /**
       * @param {string} pactId
       * @returns {string}
       */
      pactNotFound(pactId) {
        return `Pact not found: ${pactId}`;
      },
    }),
  });

  #store;
  #campaignGate;
  #streamRunner;
  #turnEngine;
  #worldStateRequest;
  #batches;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, WorldStateRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
    this.#streamRunner = services.streamRunner;
    this.#turnEngine = services.turnEngine;
    this.#worldStateRequest = services.worldStateRequest;
    const settings = WorldStateRoutes.#Settings;
    const migration = services.worldStateMigrationService;
    const restructure = services.relationshipRestructureService;
    this.#batches = Object.freeze({
      [WorldStateRoutes.#Kind.Migrate]: Object.freeze({
        service: migration,
        unavailableMessage: settings.Messages.MigrationUnavailable,
        previewLabel: settings.Label.MigrationPreview,
        applyLabel: settings.Label.MigrationApply,
        dismissLabel: settings.Label.MigrationDismiss,
        allowedApplyKeys: WorldStateMigrationService.Settings.AllowedApplyPayloadKeys,
        /**
         * @param {string} campaignId
         * @param {{signal: AbortSignal, onProgress?: (progress: object) => Promise<void>}} options
         * @returns {Promise<object>}
         * @throws {Error}
         */
        runPreview: (campaignId, options) => migration.preview(campaignId, options),
      }),
      [WorldStateRoutes.#Kind.Restructure]: Object.freeze({
        service: restructure,
        unavailableMessage: settings.Messages.RelationshipRestructureUnavailable,
        previewLabel: settings.Label.RestructurePreview,
        applyLabel: settings.Label.RestructureApply,
        dismissLabel: settings.Label.RestructureDismiss,
        allowedApplyKeys: RelationshipRestructureService.Settings.AllowedApplyPayloadKeys,
        /**
         * @param {string} campaignId
         * @param {{signal: AbortSignal, onProgress?: (progress: object) => Promise<void>}} options
         * @returns {Promise<object>}
         * @throws {Error}
         */
        runPreview: (campaignId, options) => restructure.previewStream({ campaignId, ...options }),
      }),
    });
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} entityContext
   * @param {boolean} required
   * @returns {Readonly<{holderKind: string, holderRef: string, holderLabel: string}> | null}
   * @throws {Error}
   */
  static #resolveWorldStateHolder(payload, entityContext, required) {
    const messages = WorldStateRoutes.#Settings.Messages;
    const hasShorthand = payload.holder !== undefined;
    const hasExplicit =
      payload.holderKind !== undefined ||
      payload.holderRef !== undefined ||
      payload.holderLabel !== undefined;
    if (hasShorthand && hasExplicit) {
      throw HttpError.create(HttpStatus.BadRequest, messages.InvalidHolderConflict);
    }
    if (hasExplicit) {
      if (
        typeof payload.holderKind !== SqliteStore.Settings.StringType ||
        !ItemHolderKind.isValid(payload.holderKind) ||
        typeof payload.holderRef !== SqliteStore.Settings.StringType ||
        payload.holderRef.trim().length === SqliteStore.Settings.Zero ||
        typeof payload.holderLabel !== SqliteStore.Settings.StringType ||
        payload.holderLabel.trim().length === SqliteStore.Settings.Zero
      ) {
        throw HttpError.create(HttpStatus.BadRequest, messages.HolderTupleIncomplete);
      }
      return Object.freeze({
        holderKind: payload.holderKind,
        holderRef: payload.holderRef.trim(),
        holderLabel: payload.holderLabel.trim(),
      });
    }
    if (hasShorthand) {
      return WorldStateEntityResolver.resolveHolder(payload.holder, entityContext);
    }
    if (required) {
      throw HttpError.create(HttpStatus.BadRequest, messages.HolderRequired);
    }
    return null;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @returns {{service: object | null, unavailableMessage: string, previewLabel: string, applyLabel: string, dismissLabel: string, allowedApplyKeys: readonly string[], runPreview: Function}}
   * @throws {Error}
   */
  #requireBatch(request) {
    this.#campaignGate.requireEnsembleCampaign(request.params.campaignId);
    const batch = this.#batches[request.routeOptions.config.value];
    RequestChecks.requireService(batch.service, batch.unavailableMessage);
    return batch;
  }

  /**
   * @param {string} campaignId
   * @param {AbortSignal} signal
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #awaitBookkeepingUnlessInFlight(campaignId, signal) {
    if (this.#turnEngine.isInFlight(campaignId)) {
      throw HttpError.create(HttpStatus.Conflict, CampaignGate.BusyMessage);
    }
    await this.#campaignGate.awaitCampaignBookkeeping(campaignId, { signal });
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = WorldStateRoutes.#Settings;
    table.add(settings.ItemsPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listItems.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createItem.bind(this) },
    });
    table.add(settings.ItemPath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.patchItem.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteItem.bind(this) },
    });
    table.add(settings.PactsPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createPact.bind(this) },
    });
    table.add(settings.PactPath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.patchPact.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deletePact.bind(this) },
    });
    const actions = [
      [settings.PreviewSuffix, RouteBucket.Llm, this.previewBatch.bind(this)],
      [settings.ApplySuffix, RouteBucket.Api, this.applyBatch.bind(this)],
      [settings.DismissSuffix, RouteBucket.Api, this.dismissBatch.bind(this)],
    ];
    for (const kind of Object.keys(this.#batches)) {
      for (const [suffix, bucket, handler] of actions) {
        table.add(`${settings.BatchPrefix}${kind}${suffix}`, {
          [HttpMethod.Post]: { bucket, handler, value: kind },
        });
      }
    }
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listItems(request, reply) {
    const settings = WorldStateRoutes.#Settings;
    const fields = WorldStateRoutes.#Field;
    const { campaignId } = request.params;
    const { searchParams } = request.worldsContext;
    this.#campaignGate.requireEnsembleCampaign(campaignId);
    WorldStateRequest.assertAllowedQueryParams(searchParams, settings.ItemListParams, settings.Label.ItemsQuery);
    const status = WorldStateRequest.parseStatusFilter(
      searchParams,
      fields.Status,
      ItemStatus,
      settings.Messages.InvalidStatusFilter,
    );
    let holderKind = null;
    let holderRef = null;
    if (searchParams.has(fields.Holder)) {
      if (searchParams.has(fields.HolderKind) || searchParams.has(fields.HolderRef)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ConflictingHolderParams);
      }
      const rawHolder = WorldStateRequest.readRequiredTextParam(
        searchParams,
        fields.Holder,
        settings.Messages.InvalidHolderParam,
      );
      const entityContext = this.#worldStateRequest.loadWorldStateEntityContext(campaignId);
      const resolvedHolder = WorldStateEntityResolver.resolveHolder(rawHolder, entityContext);
      holderKind = resolvedHolder.holderKind;
      holderRef = resolvedHolder.holderRef;
    } else {
      holderKind = WorldStateRequest.parseEnumParam(
        searchParams,
        fields.HolderKind,
        ItemHolderKind,
        settings.Messages.InvalidHolderKindParam,
      );
      if (searchParams.has(fields.HolderRef)) {
        holderRef = WorldStateRequest.readRequiredTextParam(
          searchParams,
          fields.HolderRef,
          settings.Messages.InvalidHolderRefParam,
        );
      }
    }
    const query = WorldStateRequest.validateWorldStateSearchQuery(searchParams.get(RequestChecks.QueryParam));
    const page = WorldStateRequest.parseRuleParam(searchParams, WorldStateRequest.PageRule);
    const pageSize = WorldStateRequest.parseRuleParam(searchParams, WorldStateRequest.PageSizeRule);
    reply.code(HttpStatus.Ok).send(
      this.#store.worldState.listItems(campaignId, {
        status,
        holderKind,
        holderRef,
        q: query,
        page,
        pageSize,
      }),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createItem(request, reply) {
    const settings = WorldStateRoutes.#Settings;
    const { campaignId } = request.params;
    const body = await this.#campaignGate.readEnsembleCampaignBody(
      campaignId,
      request.raw,
      settings.ItemCreateKeys,
      settings.Label.ItemCreate,
    );
    WorldStateRequest.assertOptionalLabel(WorldStateVisibility, body.visibility);
    const createdItem = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const entityContext = this.#worldStateRequest.loadWorldStateEntityContext(campaignId);
      const resolvedHolder = WorldStateRoutes.#resolveWorldStateHolder(body, entityContext, true);
      const createInput = {
        name: body.name,
        holderKind: resolvedHolder.holderKind,
        holderRef: resolvedHolder.holderRef,
        holderLabel: resolvedHolder.holderLabel,
      };
      WorldStateRequest.copyDefinedFields(createInput, body, settings.ItemCreateDetailFields);
      WorldStateRequest.copySharing(createInput, body, entityContext);
      return this.#store.worldState.createItem(campaignId, createInput);
    });
    reply.code(HttpStatus.Created).send({ item: createdItem });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async patchItem(request, reply) {
    const settings = WorldStateRoutes.#Settings;
    const { campaignId, itemId } = request.params;
    const body = await this.#campaignGate.readEnsembleCampaignBody(
      campaignId,
      request.raw,
      settings.ItemPatchKeys,
      settings.Label.ItemPatch,
    );
    WorldStateRequest.assertPatchNotEmpty(body);
    const hasSplit = Object.hasOwn(body, WorldStateRoutes.#Field.Split);
    if (hasSplit) {
      if (Object.keys(body).length > SqliteStore.Settings.One) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.SplitConflict);
      }
      RequestChecks.assertAllowedKeys(body.split, settings.SplitKeys, settings.Label.ItemSplit);
      if (!Array.isArray(body.split.branches) || body.split.branches.length === SqliteStore.Settings.Zero) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.SplitBranchesRequired);
      }
      for (const rawBranch of body.split.branches) {
        RequestChecks.assertAllowedKeys(rawBranch, settings.SplitBranchKeys, settings.Label.ItemSplitBranch);
        if (rawBranch.notes !== undefined && rawBranch.description !== undefined) {
          throw HttpError.create(HttpStatus.BadRequest, settings.Messages.SplitNotesConflict);
        }
        WorldStateRequest.assertOptionalLabel(WorldStateVisibility, rawBranch.visibility);
      }
    } else {
      WorldStateRequest.assertOptionalLabel(WorldStateVisibility, body.visibility);
    }
    const patchResult = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const entityContext = this.#worldStateRequest.loadWorldStateEntityContext(campaignId);
      if (hasSplit) {
        const resolvedBranches = body.split.branches.map((rawBranch) => {
          const branchHolder = WorldStateRoutes.#resolveWorldStateHolder(rawBranch, entityContext, true);
          const branchEntry = {
            holderKind: branchHolder.holderKind,
            holderRef: branchHolder.holderRef,
            holderLabel: branchHolder.holderLabel,
          };
          WorldStateRequest.copyDefinedFields(branchEntry, rawBranch, settings.SplitBranchDetailFields);
          if (rawBranch.description !== undefined) {
            branchEntry.description = rawBranch.description;
          } else if (rawBranch.notes !== undefined) {
            branchEntry.description = rawBranch.notes;
          }
          WorldStateRequest.copyKnowers(branchEntry, rawBranch, entityContext);
          return branchEntry;
        });
        const splitOptions = { branches: resolvedBranches };
        WorldStateRequest.copyDefinedFields(splitOptions, body.split, settings.SplitOptionFields);
        const splitOutcome = RequestChecks.requireFound(
          this.#store.worldState.splitItem(campaignId, itemId, splitOptions),
          settings.Messages.itemNotFound(itemId),
        );
        return { item: splitOutcome.parent, createdItems: splitOutcome.createdItems };
      }
      const updatePatch = {};
      WorldStateRequest.copyDefinedFields(updatePatch, body, settings.ItemPatchDetailFields);
      const resolvedHolder = WorldStateRoutes.#resolveWorldStateHolder(body, entityContext, false);
      if (resolvedHolder !== null) {
        updatePatch.holderKind = resolvedHolder.holderKind;
        updatePatch.holderRef = resolvedHolder.holderRef;
        updatePatch.holderLabel = resolvedHolder.holderLabel;
      }
      WorldStateRequest.copyDefinedFields(updatePatch, body, WorldStateRoutes.#PatchStateFields);
      WorldStateRequest.copyKnowers(updatePatch, body, entityContext);
      const updatedItem = RequestChecks.requireFound(
        this.#store.worldState.updateItem(campaignId, itemId, updatePatch),
        settings.Messages.itemNotFound(itemId),
      );
      return { item: updatedItem };
    });
    reply.code(HttpStatus.Ok).send(patchResult);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteItem(request, reply) {
    const { campaignId, itemId } = request.params;
    return await WorldStateRequest.answerDelete(
      this.#campaignGate,
      reply,
      campaignId,
      () => this.#store.worldState.deleteItem(campaignId, itemId),
      WorldStateRoutes.#Settings.Messages.itemNotFound(itemId),
    );
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createPact(request, reply) {
    const settings = WorldStateRoutes.#Settings;
    const { campaignId } = request.params;
    const body = await this.#campaignGate.readEnsembleCampaignBody(
      campaignId,
      request.raw,
      settings.PactCreateKeys,
      settings.Label.PactCreate,
    );
    WorldStateRequest.assertOptionalLabel(WorldStateVisibility, body.visibility);
    const createdPact = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const entityContext = this.#worldStateRequest.loadWorldStateEntityContext(campaignId);
      const createInput = {
        ...WorldStateRequest.resolveEndpointPair(body, entityContext),
        summary: body.summary,
      };
      WorldStateRequest.copySharing(createInput, body, entityContext);
      return this.#store.worldState.createPact(campaignId, createInput);
    });
    reply.code(HttpStatus.Created).send({ pact: createdPact });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async patchPact(request, reply) {
    const settings = WorldStateRoutes.#Settings;
    const { campaignId, pactId } = request.params;
    const body = await this.#campaignGate.readEnsembleCampaignBody(
      campaignId,
      request.raw,
      settings.PactPatchKeys,
      settings.Label.PactPatch,
    );
    WorldStateRequest.assertPatchNotEmpty(body);
    WorldStateRequest.assertOptionalLabel(WorldStateVisibility, body.visibility);
    const updatedPact = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const updatePatch = {};
      WorldStateRequest.copyDefinedFields(updatePatch, body, settings.PactPatchFields);
      this.#worldStateRequest.copyKnowersFromCampaign(updatePatch, body, campaignId);
      return RequestChecks.requireFound(
        this.#store.worldState.updatePact(campaignId, pactId, updatePatch),
        settings.Messages.pactNotFound(pactId),
      );
    });
    reply.code(HttpStatus.Ok).send({ pact: updatedPact });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deletePact(request, reply) {
    const { campaignId, pactId } = request.params;
    return await WorldStateRequest.answerDelete(
      this.#campaignGate,
      reply,
      campaignId,
      () => this.#store.worldState.deletePact(campaignId, pactId),
      WorldStateRoutes.#Settings.Messages.pactNotFound(pactId),
    );
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async previewBatch(request, reply) {
    const settings = WorldStateRoutes.#Settings;
    const { campaignId } = request.params;
    const batch = this.#requireBatch(request);
    await RequestChecks.readCheckedBody(request.raw, RequestChecks.NoKeys, batch.previewLabel, { allowEmpty: true });
    this.#campaignGate.requireIdleCampaign(campaignId);
    const rawAccept = request.headers[settings.AcceptHeader];
    const wantsSse =
      typeof rawAccept === SqliteStore.Settings.StringType &&
      rawAccept.toLowerCase().includes(settings.EventStreamMime);
    if (wantsSse) {
      await this.#campaignGate.withCampaignLock(campaignId, { exclusive: true }, async () => {
        reply.hijack();
        await this.#streamRunner.runSseStream(
          request.raw,
          reply.raw,
          async (signal, emit) => {
            await this.#awaitBookkeepingUnlessInFlight(campaignId, signal);
            const preview = await batch.runPreview(campaignId, {
              signal,
              onProgress: async (progress) => {
                await emit({ event: settings.ProgressEvent, data: progress });
              },
            });
            await emit({ event: StreamRunner.DoneEvent, data: { preview } });
            return { preview };
          },
          { sendTurnDone: false, campaignId },
        );
      });
      return reply;
    }
    const preview = await this.#campaignGate.withCampaignLock(campaignId, { exclusive: true }, async () => {
      return await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
        await this.#awaitBookkeepingUnlessInFlight(campaignId, signal);
        return await batch.runPreview(campaignId, { signal });
      });
    });
    reply.code(HttpStatus.Ok).send({ preview });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async applyBatch(request, reply) {
    const { campaignId } = request.params;
    const batch = this.#requireBatch(request);
    const body = await RequestChecks.readCheckedBody(request.raw, batch.allowedApplyKeys, batch.applyLabel);
    const applyResult = await this.#campaignGate.withExclusiveLockAfterBookkeeping(
      campaignId,
      () => batch.service.apply(campaignId, body),
    );
    const updatedCampaign = this.#store.getCampaign(campaignId);
    reply.code(HttpStatus.Ok).send({ result: applyResult, campaign: updatedCampaign });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async dismissBatch(request, reply) {
    const { campaignId } = request.params;
    const batch = this.#requireBatch(request);
    await RequestChecks.readCheckedBody(request.raw, RequestChecks.NoKeys, batch.dismissLabel, { allowEmpty: true });
    await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => batch.service.dismiss(campaignId));
    const updatedCampaign = this.#store.getCampaign(campaignId);
    reply.code(HttpStatus.Ok).send({ dismissed: true, campaign: updatedCampaign });
    return reply;
  }
}
