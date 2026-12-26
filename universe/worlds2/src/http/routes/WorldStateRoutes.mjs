import { RelationshipRestructureService } from '../../scribe/RelationshipRestructureService.mjs';
import { WorldStateMigrationService } from '../../scribe/WorldStateMigrationService.mjs';
import { SqliteStore } from '../../store/SqliteStore.mjs';
import { WorldStateEntityResolver } from '../../store/WorldStateEntityResolver.mjs';
import { WorldStateStore } from '../../store/WorldStateStore.mjs';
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
    Name: 'name',
    Description: 'description',
    QuantityText: 'quantityText',
    Holder: 'holder',
    HolderKind: 'holderKind',
    HolderRef: 'holderRef',
    HolderLabel: 'holderLabel',
    Status: 'status',
    EndReason: 'endReason',
    Summary: 'summary',
    Visibility: 'visibility',
    Knowers: 'knowers',
    Pinned: 'pinned',
    Split: 'split',
  });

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
      WorldStateRoutes.#Field.Visibility,
      WorldStateRoutes.#Field.Knowers,
      WorldStateRoutes.#Field.Pinned,
    ]),
    ItemPatchKeys: Object.freeze([
      WorldStateRoutes.#Field.Name,
      WorldStateRoutes.#Field.Description,
      WorldStateRoutes.#Field.QuantityText,
      ...WorldStateRoutes.#HolderKeys,
      WorldStateRoutes.#Field.Status,
      WorldStateRoutes.#Field.EndReason,
      WorldStateRoutes.#Field.Visibility,
      WorldStateRoutes.#Field.Knowers,
      WorldStateRoutes.#Field.Pinned,
      WorldStateRoutes.#Field.Split,
    ]),
    SplitKeys: Object.freeze(['remainingQuantityText', 'branches']),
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
      ...Object.values(WorldStateRequest.EndpointKeys),
      WorldStateRoutes.#Field.Summary,
      WorldStateRoutes.#Field.Visibility,
      WorldStateRoutes.#Field.Knowers,
      WorldStateRoutes.#Field.Pinned,
    ]),
    PactPatchKeys: Object.freeze([
      WorldStateRoutes.#Field.Summary,
      WorldStateRoutes.#Field.Status,
      WorldStateRoutes.#Field.EndReason,
      WorldStateRoutes.#Field.Visibility,
      WorldStateRoutes.#Field.Knowers,
      WorldStateRoutes.#Field.Pinned,
    ]),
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
        /**
         * @param {string} campaignId
         * @param {Record<string, unknown>} body
         * @returns {object}
         * @throws {Error}
         */
        runApply: (campaignId, body) => migration.apply(campaignId, body),
        /**
         * @param {string} campaignId
         * @returns {object}
         * @throws {Error}
         */
        runDismiss: (campaignId) => migration.dismiss(campaignId),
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
        /**
         * @param {string} campaignId
         * @param {Record<string, unknown>} body
         * @returns {object}
         * @throws {Error}
         */
        runApply: (campaignId, body) => restructure.apply(campaignId, body),
        /**
         * @param {string} campaignId
         * @returns {object}
         * @throws {Error}
         */
        runDismiss: (campaignId) => restructure.dismiss(campaignId),
      }),
    });
  }

  /**
   * @param {unknown} visibility
   * @returns {void}
   * @throws {RangeError}
   */
  static #assertOptionalVisibility(visibility) {
    if (visibility !== undefined) {
      WorldStateVisibility.label(visibility);
    }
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
   * @returns {{service: object | null, unavailableMessage: string, previewLabel: string, applyLabel: string, dismissLabel: string, allowedApplyKeys: readonly string[], runPreview: Function, runApply: Function, runDismiss: Function}}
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
    let status = null;
    if (searchParams.has(fields.Status)) {
      const rawStatus = searchParams.get(fields.Status);
      if (
        rawStatus !== WorldStateStore.Settings.AllStatusFilter &&
        rawStatus !== WorldStateStore.Settings.HistoryStatusFilter &&
        !ItemStatus.isValid(rawStatus)
      ) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidStatusFilter);
      }
      status = rawStatus;
    }
    let holderKind = null;
    let holderRef = null;
    if (searchParams.has(fields.Holder)) {
      if (searchParams.has(fields.HolderKind) || searchParams.has(fields.HolderRef)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ConflictingHolderParams);
      }
      const rawHolder = (searchParams.get(fields.Holder) ?? SqliteStore.Settings.EmptyText).trim();
      if (rawHolder.length === SqliteStore.Settings.Zero) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidHolderParam);
      }
      const entityContext = this.#worldStateRequest.loadWorldStateEntityContext(campaignId);
      const resolvedHolder = WorldStateEntityResolver.resolveHolder(rawHolder, entityContext);
      holderKind = resolvedHolder.holderKind;
      holderRef = resolvedHolder.holderRef;
    } else {
      if (searchParams.has(fields.HolderKind)) {
        const rawHolderKind = searchParams.get(fields.HolderKind);
        if (!ItemHolderKind.isValid(rawHolderKind)) {
          throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidHolderKindParam);
        }
        holderKind = rawHolderKind;
      }
      if (searchParams.has(fields.HolderRef)) {
        const rawHolderRef = (searchParams.get(fields.HolderRef) ?? SqliteStore.Settings.EmptyText).trim();
        if (rawHolderRef.length === SqliteStore.Settings.Zero) {
          throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidHolderRefParam);
        }
        holderRef = rawHolderRef;
      }
    }
    const query = WorldStateRequest.validateWorldStateSearchQuery(searchParams.get(RequestChecks.QueryParam));
    const page = RequestChecks.parseIntParam(
      searchParams.get(WorldStateRequest.PageRule.name),
      WorldStateRequest.PageRule,
    );
    const pageSize = RequestChecks.parseIntParam(
      searchParams.get(WorldStateRequest.PageSizeRule.name),
      WorldStateRequest.PageSizeRule,
    );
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
    WorldStateRoutes.#assertOptionalVisibility(body.visibility);
    const createdItem = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const entityContext = this.#worldStateRequest.loadWorldStateEntityContext(campaignId);
      const resolvedHolder = WorldStateRoutes.#resolveWorldStateHolder(body, entityContext, true);
      const createInput = {
        name: body.name,
        holderKind: resolvedHolder.holderKind,
        holderRef: resolvedHolder.holderRef,
        holderLabel: resolvedHolder.holderLabel,
      };
      if (body.description !== undefined) {
        createInput.description = body.description;
      }
      if (body.quantityText !== undefined) {
        createInput.quantityText = body.quantityText;
      }
      if (body.visibility !== undefined) {
        createInput.visibility = body.visibility;
      }
      if (body.knowers !== undefined) {
        createInput.knowers = WorldStateRequest.resolveWorldStateKnowers(body.knowers, entityContext);
      }
      if (body.pinned !== undefined) {
        createInput.pinned = body.pinned;
      }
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
    const bodyKeys = Object.keys(body);
    if (bodyKeys.length === SqliteStore.Settings.Zero) {
      throw HttpError.create(HttpStatus.BadRequest, WorldStateRequest.EmptyPatchMessage);
    }
    const hasSplit = Object.hasOwn(body, WorldStateRoutes.#Field.Split);
    if (hasSplit) {
      if (bodyKeys.length > SqliteStore.Settings.One) {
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
        WorldStateRoutes.#assertOptionalVisibility(rawBranch.visibility);
      }
    } else {
      WorldStateRoutes.#assertOptionalVisibility(body.visibility);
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
          if (rawBranch.quantityText !== undefined) {
            branchEntry.quantityText = rawBranch.quantityText;
          }
          if (rawBranch.name !== undefined) {
            branchEntry.name = rawBranch.name;
          }
          if (rawBranch.description !== undefined) {
            branchEntry.description = rawBranch.description;
          } else if (rawBranch.notes !== undefined) {
            branchEntry.description = rawBranch.notes;
          }
          if (rawBranch.visibility !== undefined) {
            branchEntry.visibility = rawBranch.visibility;
          }
          if (rawBranch.knowers !== undefined) {
            branchEntry.knowers = WorldStateRequest.resolveWorldStateKnowers(rawBranch.knowers, entityContext);
          }
          return branchEntry;
        });
        const splitOptions = { branches: resolvedBranches };
        if (body.split.remainingQuantityText !== undefined) {
          splitOptions.remainingQuantityText = body.split.remainingQuantityText;
        }
        const splitOutcome = RequestChecks.requireFound(
          this.#store.worldState.splitItem(campaignId, itemId, splitOptions),
          settings.Messages.itemNotFound(itemId),
        );
        return { item: splitOutcome.parent, createdItems: splitOutcome.createdItems };
      }
      const updatePatch = {};
      if (body.name !== undefined) {
        updatePatch.name = body.name;
      }
      if (body.description !== undefined) {
        updatePatch.description = body.description;
      }
      if (body.quantityText !== undefined) {
        updatePatch.quantityText = body.quantityText;
      }
      const resolvedHolder = WorldStateRoutes.#resolveWorldStateHolder(body, entityContext, false);
      if (resolvedHolder !== null) {
        updatePatch.holderKind = resolvedHolder.holderKind;
        updatePatch.holderRef = resolvedHolder.holderRef;
        updatePatch.holderLabel = resolvedHolder.holderLabel;
      }
      if (body.status !== undefined) {
        updatePatch.status = body.status;
      }
      if (body.endReason !== undefined) {
        updatePatch.endReason = body.endReason;
      }
      if (body.visibility !== undefined) {
        updatePatch.visibility = body.visibility;
      }
      if (body.knowers !== undefined) {
        updatePatch.knowers = WorldStateRequest.resolveWorldStateKnowers(body.knowers, entityContext);
      }
      if (body.pinned !== undefined) {
        updatePatch.pinned = body.pinned;
      }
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
    this.#campaignGate.requireEnsembleCampaign(campaignId);
    const deleted = await this.#campaignGate.withExclusiveLockAfterBookkeeping(
      campaignId,
      () => this.#store.worldState.deleteItem(campaignId, itemId),
    );
    RequestChecks.requireDeleted(deleted, WorldStateRoutes.#Settings.Messages.itemNotFound(itemId));
    reply.code(HttpStatus.Ok).send({ deleted: true });
    return reply;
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
    WorldStateRoutes.#assertOptionalVisibility(body.visibility);
    const createdPact = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const entityContext = this.#worldStateRequest.loadWorldStateEntityContext(campaignId);
      const fromEntity = WorldStateRequest.resolveWorldStateEndpoint(body, true, entityContext);
      const toEntity = WorldStateRequest.resolveWorldStateEndpoint(body, false, entityContext);
      const createInput = {
        fromKind: fromEntity.kind,
        fromRef: fromEntity.ref,
        fromLabel: fromEntity.label,
        toKind: toEntity.kind,
        toRef: toEntity.ref,
        toLabel: toEntity.label,
        summary: body.summary,
      };
      if (body.visibility !== undefined) {
        createInput.visibility = body.visibility;
      }
      if (body.knowers !== undefined) {
        createInput.knowers = WorldStateRequest.resolveWorldStateKnowers(body.knowers, entityContext);
      }
      if (body.pinned !== undefined) {
        createInput.pinned = body.pinned;
      }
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
    if (Object.keys(body).length === SqliteStore.Settings.Zero) {
      throw HttpError.create(HttpStatus.BadRequest, WorldStateRequest.EmptyPatchMessage);
    }
    WorldStateRoutes.#assertOptionalVisibility(body.visibility);
    const updatedPact = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      const updatePatch = {};
      if (body.summary !== undefined) {
        updatePatch.summary = body.summary;
      }
      if (body.status !== undefined) {
        updatePatch.status = body.status;
      }
      if (body.endReason !== undefined) {
        updatePatch.endReason = body.endReason;
      }
      if (body.visibility !== undefined) {
        updatePatch.visibility = body.visibility;
      }
      if (body.knowers !== undefined) {
        const entityContext = this.#worldStateRequest.loadWorldStateEntityContext(campaignId);
        updatePatch.knowers = WorldStateRequest.resolveWorldStateKnowers(body.knowers, entityContext);
      }
      if (body.pinned !== undefined) {
        updatePatch.pinned = body.pinned;
      }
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
    this.#campaignGate.requireEnsembleCampaign(campaignId);
    const deleted = await this.#campaignGate.withExclusiveLockAfterBookkeeping(
      campaignId,
      () => this.#store.worldState.deletePact(campaignId, pactId),
    );
    RequestChecks.requireDeleted(deleted, WorldStateRoutes.#Settings.Messages.pactNotFound(pactId));
    reply.code(HttpStatus.Ok).send({ deleted: true });
    return reply;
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
    const rawAccept = request.headers?.[settings.AcceptHeader];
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
      () => batch.runApply(campaignId, body),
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
    await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => batch.runDismiss(campaignId));
    const updatedCampaign = this.#store.getCampaign(campaignId);
    reply.code(HttpStatus.Ok).send({ dismissed: true, campaign: updatedCampaign });
    return reply;
  }
}
