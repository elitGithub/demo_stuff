import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { RequestBudget } from '../engine/RequestBudget.mjs';
import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLog } from '../openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { ItemHolderKind } from '../store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../store/enums/ItemStatus.mjs';
import { PactStatus } from '../store/enums/PactStatus.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';
import { ScribeAnalyzer } from './ScribeAnalyzer.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeLogCore } from './ScribeLogCore.mjs';
import { ScribeReplay } from './ScribeReplay.mjs';

export class WorldStateMigrationService {
  static Prompt = Object.freeze([
    'You are a world-state migration clerk for an ongoing adult fiction roleplay between consenting adult characters.',
    'Convert the provided legacy Scribe belonging and relation facts into structured JSON for SQLite world-state tables.',
    'Return ONLY a single JSON object with these exact top-level keys:',
    '{',
    '  "items": [{ "name": "string", "description": "string", "quantityText": "string", "holder": "Name | place:Place Name | storage:Owner:Container", "visibility": "public | hidden", "knowers": ["Name"], "pinned": false, "sourceFactIds": ["F1"] }],',
    '  "relationships": [{ "from": "Name", "to": "Name", "stance": "one concise sentence", "visibility": "public | hidden", "knowers": ["Name"], "pinned": false, "sourceFactIds": ["F2"] }],',
    '  "pacts": [{ "from": "Name", "to": "Name", "summary": "oath, bargain, debt, or sworn duty", "visibility": "public | hidden", "knowers": ["Name"], "pinned": false, "sourceFactIds": ["F3"] }],',
    '  "retiredFactIds": ["F1", "F2", "F3"],',
    '  "flaggedDuplicates": [{ "factId": "F575", "supersededBy": ["F618", "F626"], "reason": "brief reason" }],',
    '  "warnings": ["optional note"]',
    '}',
    '',
    'Rules:',
    '1. Convert active belonging facts into items. Use exact entity names from ENTITY ROSTER, or place:<Name> for locations and storage:<Owner>:<Container> for containers/pocket-spaces.',
    '2. Detect superseded, split, or duplicate belonging facts (for example an earlier pile split into later holdings). Do NOT emit the superseded pile as an active item; list its fact ID in flaggedDuplicates AND in retiredFactIds.',
    '3. Convert relation facts into at most ONE standing relationship per directed (from -> to) pair summarizing the standing attitude in one concise sentence. Separate durable oaths, bargains, vows, debts, or sworn duties into pacts.',
    '4. Preserve visibility "hidden" and knowers when a legacy fact is marked (hidden) or restricted. Preserve pinned: true when a legacy fact is marked (pinned).',
    '5. Every fact ID in retiredFactIds, sourceFactIds, flaggedDuplicates[].factId, and flaggedDuplicates[].supersededBy MUST be one of the provided legacy fact IDs.',
    '6. Output valid JSON only. Do not include prose outside the JSON object.',
    ...ContentGuidance.logicLines(),
  ]).join('\n');

  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    MaxOutputTokens: 6500,
    MaxReasoningHeadroom: 8000,
    DefaultReplyReserve: 4000,
    BelongingCategory: 'belonging',
    RelationCategory: ScribeCategory.Settings.RelationCategory,
    EmptyText: '',
    BlankLine: '\n\n',
    CommaSpace: ', ',
    Colon: ':',
    PipeJoin: ' | ',
    RelationArrow: ' -> ',
    RoleSystem: 'system',
    RoleUser: 'user',
    EndpointKeys: Object.freeze({
      FromKind: 'fromKind',
      ToKind: 'toKind',
      FromRef: 'fromRef',
      ToRef: 'toRef',
      FromLabel: 'fromLabel',
      ToLabel: 'toLabel',
      FromText: 'from',
      ToText: 'to',
    }),
    FieldNames: Object.freeze({
      ItemName: 'item.name',
      ItemDescription: 'item.description',
      ItemQuantityText: 'item.quantityText',
      ItemHolderRef: 'item.holderRef',
      ItemHolderLabel: 'item.holderLabel',
      ItemHolder: 'item.holder',
      ItemEndReason: 'item.endReason',
      ItemPinned: 'item.pinned',
      RelationshipStance: 'relationship.stance',
      RelationshipPinned: 'relationship.pinned',
      PactSummary: 'pact.summary',
      PactEndReason: 'pact.endReason',
      PactPinned: 'pact.pinned',
    }),
    FencePattern: /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/iu,
    JsonObjectSliceStart: '{',
    JsonObjectSliceEnd: '}',
    Types: Object.freeze({
      String: 'string',
      Boolean: 'boolean',
      Object: 'object',
      Function: 'function',
    }),
    Markers: Object.freeze({
      Hidden: '(hidden)',
      HiddenKnownPrefix: '(hidden; known by: ',
      HiddenKnownSuffix: ')',
      Pinned: '(pinned)',
      Disputed: '(disputed)',
      Space: ' ',
      AliasOpen: ' (aliases: ',
      AliasClose: ')',
      HandleOpen: ' (@',
      HandleClose: ')',
    }),
    Headings: Object.freeze({
      Roster: 'ENTITY ROSTER:',
      Belongings: 'LEGACY BELONGING FACTS:',
      Relations: 'LEGACY RELATION FACTS:',
      CastPrefix: 'Cast: ',
      NpcPrefix: 'Encounter NPC: ',
      SubjectPrefix: 'Subject: ',
    }),
    RepairLines: Object.freeze([
      'Your previous response was not valid JSON matching the required migration schema.',
      'Re-output ONLY a single JSON object with keys: items, relationships, pacts, retiredFactIds, flaggedDuplicates, warnings.',
      'Do not include prose or explanations outside the JSON object.',
    ]),
    AllowedConstructorKeys: Object.freeze(['store', 'client', 'scribeService', 'modelProvider', 'modelCatalog']),
    AllowedPreviewOptionKeys: Object.freeze(['signal']),
    AllowedApplyPayloadKeys: Object.freeze(['items', 'relationships', 'pacts', 'retiredFactIds']),
    AllowedPreviewResponseKeys: Object.freeze([
      'items',
      'relationships',
      'pacts',
      'retiredFactIds',
      'flaggedDuplicates',
      'warnings',
    ]),
    AllowedItemKeys: Object.freeze([
      'name',
      'description',
      'quantityText',
      'holder',
      'holderKind',
      'holderRef',
      'holderLabel',
      'status',
      'endReason',
      'visibility',
      'knowers',
      'pinned',
      'sourceFactIds',
    ]),
    AllowedRelationshipKeys: Object.freeze([
      'from',
      'fromKind',
      'fromRef',
      'fromLabel',
      'to',
      'toKind',
      'toRef',
      'toLabel',
      'stance',
      'visibility',
      'knowers',
      'pinned',
      'sourceFactIds',
    ]),
    AllowedPactKeys: Object.freeze([
      'from',
      'fromKind',
      'fromRef',
      'fromLabel',
      'to',
      'toKind',
      'toRef',
      'toLabel',
      'summary',
      'status',
      'endReason',
      'visibility',
      'knowers',
      'pinned',
      'sourceFactIds',
    ]),
    AllowedKnowerKeys: Object.freeze(['knowerKind', 'knowerRef', 'knowerLabel']),
    AllowedDuplicateKeys: Object.freeze(['factId', 'supersededBy', 'reason']),
    Labels: Object.freeze({
      Constructor: 'WorldStateMigrationService options',
      PreviewOptions: 'WorldStateMigrationService.preview options',
      ApplyPayload: 'WorldStateMigrationService.apply payload',
      ItemEntry: 'migration item',
      RelationshipEntry: 'migration relationship',
      PactEntry: 'migration pact',
      KnowerEntry: 'migration knower',
      DuplicateEntry: 'migration flaggedDuplicate',
    }),
    Messages: Object.freeze({
      MustBePlainObjectSuffix: ' must be a plain object.',
      MustNotHaveSymbolsSuffix: ' must not have symbol keys.',
      UnknownKeyPrefix: 'Unsupported ',
      UnknownKeyJoin: ' key: ',
      StoreInvalid: 'store must be a valid StoryStore instance with worldState.',
      ClientInvalid: 'client must be null or an OpenRouterClient with complete().',
      ScribeServiceInvalid: 'scribeService must be a valid ScribeService instance with loadState().',
      ModelProviderInvalid: 'modelProvider must be null or a function.',
      ModelCatalogInvalid: 'modelCatalog must be null or an object with contextLength().',
      CampaignIdType: 'campaignId must be a string.',
      CampaignIdEmpty: 'campaignId must be a non-empty string.',
      CampaignNotFoundPrefix: 'Campaign not found: ',
      ClientRequired: 'OpenRouterClient is required for WorldStateMigrationService.preview().',
      ModelNotConfigured: 'Neither BookPass nor Scribe model is configured for world-state migration.',
      InvalidJsonOutput: 'World-state migration preview returned invalid JSON.',
      BudgetExceededPrefix: 'World-state migration prompt exceeds ',
      BudgetExceededSuffix: ' context limit.',
      PayloadArrayPrefix: 'approvedPayload.',
      PayloadArraySuffix: ' must be an array.',
      NonEmptyStringPrefix: 'Missing or invalid ',
      NonEmptyStringSuffix: '.',
      BooleanFieldPrefix: 'Boolean expected for ',
      InvalidKnowerType: 'Each knower must be a non-empty string or a plain knower object.',
      InvalidKnowersArray: 'knowers must be an array.',
      InvalidSourceFactIdsArray: 'sourceFactIds must be an array of strings.',
      InvalidRetiredFactIdPrefix: 'Invalid retiredFactId (not an active/disputed legacy belonging or relation fact): ',
      DroppedRetiredFactWarningPrefix: 'Dropped unrecognized retiredFactId from migration preview: ',
      DuplicateRelationWarningPrefix: 'Merged duplicate standing relationship in preview for ',
    }),
  });

  #store;
  #client;
  #scribeService;
  #modelProvider;
  #modelCatalog;

  /**
   * @param {{store: object, client?: object | null, scribeService: object, modelProvider?: ((context: {stage: string, campaignId: string}) => string | Promise<string>) | null, modelCatalog?: {contextLength: (modelId: string) => number | null} | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const settings = WorldStateMigrationService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    WorldStateMigrationService.#assertPlainOptions(
      options,
      settings.AllowedConstructorKeys,
      settings.Labels.Constructor,
    );
    const {
      store,
      client = null,
      scribeService,
      modelProvider = null,
      modelCatalog = null,
    } = options;

    if (
      store === null ||
      store === undefined ||
      typeof store !== types.Object ||
      typeof store.getCampaign !== types.Function ||
      typeof store.saveScribeBook !== types.Function ||
      typeof store.setCampaignWorldStateMigratedAt !== types.Function ||
      store.worldState === null ||
      store.worldState === undefined ||
      typeof store.worldState !== types.Object
    ) {
      throw new TypeError(messages.StoreInvalid);
    }
    if (client !== null && (typeof client !== types.Object || typeof client.complete !== types.Function)) {
      throw new TypeError(messages.ClientInvalid);
    }
    if (
      scribeService === null ||
      scribeService === undefined ||
      typeof scribeService !== types.Object ||
      typeof scribeService.loadState !== types.Function
    ) {
      throw new TypeError(messages.ScribeServiceInvalid);
    }
    if (modelProvider !== null && typeof modelProvider !== types.Function) {
      throw new TypeError(messages.ModelProviderInvalid);
    }
    if (
      modelCatalog !== null &&
      (typeof modelCatalog !== types.Object || typeof modelCatalog.contextLength !== types.Function)
    ) {
      throw new TypeError(messages.ModelCatalogInvalid);
    }

    this.#store = store;
    this.#client = client;
    this.#scribeService = scribeService;
    this.#modelProvider = modelProvider;
    this.#modelCatalog = modelCatalog;
  }

  /**
   * @param {unknown} value
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} label
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(value, allowedKeys, label) {
    const settings = WorldStateMigrationService.Settings;
    const messages = settings.Messages;
    if (!EncounterConfig.isPlainObject(value)) {
      throw new TypeError(`${label}${messages.MustBePlainObjectSuffix}`);
    }
    if (Object.getOwnPropertySymbols(value).length > settings.Zero) {
      throw new TypeError(`${label}${messages.MustNotHaveSymbolsSuffix}`);
    }
    for (const optionKey of Object.keys(value)) {
      if (!allowedKeys.includes(optionKey)) {
        throw new TypeError(`${messages.UnknownKeyPrefix}${label}${messages.UnknownKeyJoin}${optionKey}`);
      }
    }
  }

  /**
   * @param {unknown} campaignId
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #validateCampaignId(campaignId) {
    const settings = WorldStateMigrationService.Settings;
    if (typeof campaignId !== settings.Types.String) {
      throw new TypeError(settings.Messages.CampaignIdType);
    }
    const cleanId = campaignId.trim();
    if (cleanId.length === settings.Zero) {
      throw new RangeError(settings.Messages.CampaignIdEmpty);
    }
    return cleanId;
  }

  /**
   * @param {object} state
   * @returns {Readonly<{belongings: ReadonlyArray<object>, relations: ReadonlyArray<object>, legacyFacts: ReadonlyArray<object>, legacyFactIdSet: ReadonlySet<string>}>}
   */
  static #collectLegacyFacts(state) {
    const settings = WorldStateMigrationService.Settings;
    const belongings = [];
    const relations = [];
    const legacyFactIdSet = new Set();
    for (const fact of state.facts) {
      if (fact.status !== ScribeReplay.Status.InForce && fact.status !== ScribeReplay.Status.Disputed) {
        continue;
      }
      if (fact.category === settings.BelongingCategory) {
        belongings.push(fact);
        legacyFactIdSet.add(fact.id);
      } else if (fact.category === settings.RelationCategory) {
        relations.push(fact);
        legacyFactIdSet.add(fact.id);
      }
    }
    return Object.freeze({
      belongings: Object.freeze(belongings),
      relations: Object.freeze(relations),
      legacyFacts: Object.freeze([...belongings, ...relations]),
      legacyFactIdSet,
    });
  }

  /**
   * @param {unknown} rawKnowers
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} resolverContext
   * @returns {ReadonlyArray<Readonly<{knowerKind: string, knowerRef: string, knowerLabel: string}>>}
   * @throws {TypeError | RangeError}
   */
  static #normalizeKnowers(rawKnowers, resolverContext) {
    const settings = WorldStateMigrationService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    if (rawKnowers === undefined || rawKnowers === null) {
      return Object.freeze([]);
    }
    if (!Array.isArray(rawKnowers)) {
      throw new TypeError(messages.InvalidKnowersArray);
    }
    const normalized = [];
    const seenKeys = new Set();
    for (const entry of rawKnowers) {
      let resolved;
      if (typeof entry === types.String) {
        const trimmedName = entry.trim();
        if (trimmedName.length === settings.Zero) {
          throw new RangeError(messages.InvalidKnowerType);
        }
        const resolvedEntity = WorldStateEntityResolver.resolveEntity(trimmedName, resolverContext);
        resolved = {
          knowerKind: resolvedEntity.kind,
          knowerRef: resolvedEntity.ref,
          knowerLabel: resolvedEntity.label,
        };
      } else if (EncounterConfig.isPlainObject(entry)) {
        WorldStateMigrationService.#assertPlainOptions(
          entry,
          settings.AllowedKnowerKeys,
          settings.Labels.KnowerEntry,
        );
        EntityRefKind.label(entry.knowerKind);
        if (typeof entry.knowerRef !== types.String || entry.knowerRef.trim().length === settings.Zero) {
          throw new RangeError(messages.InvalidKnowerType);
        }
        if (typeof entry.knowerLabel !== types.String || entry.knowerLabel.trim().length === settings.Zero) {
          throw new RangeError(messages.InvalidKnowerType);
        }
        resolved = {
          knowerKind: entry.knowerKind,
          knowerRef: entry.knowerRef.trim(),
          knowerLabel: entry.knowerLabel.trim(),
        };
      } else {
        throw new TypeError(messages.InvalidKnowerType);
      }
      const dedupeKey = `${resolved.knowerKind}${settings.Colon}${resolved.knowerRef}`;
      if (!seenKeys.has(dedupeKey)) {
        seenKeys.add(dedupeKey);
        normalized.push(Object.freeze(resolved));
      }
    }
    return Object.freeze(normalized);
  }

  /**
   * @param {unknown} rawEntry
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} resolverContext
   * @param {ReadonlySet<string>} legacyFactIdSet
   * @param {boolean} strictSourceIds
   * @returns {Readonly<object>}
   * @throws {TypeError | RangeError}
   */
  static #normalizeItemEntry(rawEntry, resolverContext, legacyFactIdSet, strictSourceIds) {
    const settings = WorldStateMigrationService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    WorldStateMigrationService.#assertPlainOptions(
      rawEntry,
      settings.AllowedItemKeys,
      settings.Labels.ItemEntry,
    );
    if (typeof rawEntry.name !== types.String || rawEntry.name.trim().length === settings.Zero) {
      throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.ItemName}${messages.NonEmptyStringSuffix}`);
    }
    const description = rawEntry.description === undefined ? settings.EmptyText : rawEntry.description;
    if (typeof description !== types.String) {
      throw new TypeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.ItemDescription}${messages.NonEmptyStringSuffix}`);
    }
    const quantityText = rawEntry.quantityText === undefined ? settings.EmptyText : rawEntry.quantityText;
    if (typeof quantityText !== types.String) {
      throw new TypeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.ItemQuantityText}${messages.NonEmptyStringSuffix}`);
    }

    let resolvedHolder;
    if (rawEntry.holderKind !== undefined || rawEntry.holderRef !== undefined || rawEntry.holderLabel !== undefined) {
      ItemHolderKind.label(rawEntry.holderKind);
      if (typeof rawEntry.holderRef !== types.String || rawEntry.holderRef.trim().length === settings.Zero) {
        throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.ItemHolderRef}${messages.NonEmptyStringSuffix}`);
      }
      if (typeof rawEntry.holderLabel !== types.String || rawEntry.holderLabel.trim().length === settings.Zero) {
        throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.ItemHolderLabel}${messages.NonEmptyStringSuffix}`);
      }
      resolvedHolder = {
        holderKind: rawEntry.holderKind,
        holderRef: rawEntry.holderRef.trim(),
        holderLabel: rawEntry.holderLabel.trim(),
      };
    } else if (typeof rawEntry.holder === types.String && rawEntry.holder.trim().length > settings.Zero) {
      resolvedHolder = WorldStateEntityResolver.resolveHolder(rawEntry.holder, resolverContext);
    } else {
      throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.ItemHolder}${messages.NonEmptyStringSuffix}`);
    }

    const status = rawEntry.status === undefined ? ItemStatus.Active : rawEntry.status;
    ItemStatus.label(status);
    const endReason = rawEntry.endReason === undefined ? settings.EmptyText : rawEntry.endReason;
    if (typeof endReason !== types.String) {
      throw new TypeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.ItemEndReason}${messages.NonEmptyStringSuffix}`);
    }
    const visibility = rawEntry.visibility === undefined ? WorldStateVisibility.Public : rawEntry.visibility;
    WorldStateVisibility.label(visibility);
    const pinned = rawEntry.pinned === undefined ? false : rawEntry.pinned;
    if (typeof pinned !== types.Boolean) {
      throw new TypeError(`${messages.BooleanFieldPrefix}${settings.FieldNames.ItemPinned}${messages.NonEmptyStringSuffix}`);
    }
    const knowers = WorldStateMigrationService.#normalizeKnowers(rawEntry.knowers, resolverContext);

    const sourceFactIds = [];
    if (rawEntry.sourceFactIds !== undefined) {
      if (!Array.isArray(rawEntry.sourceFactIds) || rawEntry.sourceFactIds.some((factId) => typeof factId !== types.String)) {
        throw new TypeError(messages.InvalidSourceFactIdsArray);
      }
      for (const rawFactId of rawEntry.sourceFactIds) {
        const cleanFactId = rawFactId.trim();
        if (legacyFactIdSet.has(cleanFactId)) {
          if (!sourceFactIds.includes(cleanFactId)) {
            sourceFactIds.push(cleanFactId);
          }
        } else if (strictSourceIds) {
          throw new RangeError(`${messages.InvalidRetiredFactIdPrefix}${cleanFactId}`);
        }
      }
    }

    return Object.freeze({
      name: rawEntry.name.trim(),
      description: description.trim(),
      quantityText: quantityText.trim(),
      holderKind: resolvedHolder.holderKind,
      holderRef: resolvedHolder.holderRef,
      holderLabel: resolvedHolder.holderLabel,
      status,
      endReason: endReason.trim(),
      visibility,
      knowers,
      pinned,
      sourceFactIds: Object.freeze(sourceFactIds),
    });
  }

  /**
   * @param {unknown} rawEntry
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} resolverContext
   * @param {ReadonlySet<string>} legacyFactIdSet
   * @param {boolean} strictSourceIds
   * @returns {Readonly<object>}
   * @throws {TypeError | RangeError}
   */
  static #normalizeRelationshipEntry(rawEntry, resolverContext, legacyFactIdSet, strictSourceIds) {
    const settings = WorldStateMigrationService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    WorldStateMigrationService.#assertPlainOptions(
      rawEntry,
      settings.AllowedRelationshipKeys,
      settings.Labels.RelationshipEntry,
    );
    const fromEntity = WorldStateMigrationService.#resolveEndpoint(rawEntry, true, resolverContext);
    const toEntity = WorldStateMigrationService.#resolveEndpoint(rawEntry, false, resolverContext);
    if (typeof rawEntry.stance !== types.String || rawEntry.stance.trim().length === settings.Zero) {
      throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.RelationshipStance}${messages.NonEmptyStringSuffix}`);
    }
    const visibility = rawEntry.visibility === undefined ? WorldStateVisibility.Public : rawEntry.visibility;
    WorldStateVisibility.label(visibility);
    const pinned = rawEntry.pinned === undefined ? false : rawEntry.pinned;
    if (typeof pinned !== types.Boolean) {
      throw new TypeError(`${messages.BooleanFieldPrefix}${settings.FieldNames.RelationshipPinned}${messages.NonEmptyStringSuffix}`);
    }
    const knowers = WorldStateMigrationService.#normalizeKnowers(rawEntry.knowers, resolverContext);

    const sourceFactIds = [];
    if (rawEntry.sourceFactIds !== undefined) {
      if (!Array.isArray(rawEntry.sourceFactIds) || rawEntry.sourceFactIds.some((factId) => typeof factId !== types.String)) {
        throw new TypeError(messages.InvalidSourceFactIdsArray);
      }
      for (const rawFactId of rawEntry.sourceFactIds) {
        const cleanFactId = rawFactId.trim();
        if (legacyFactIdSet.has(cleanFactId)) {
          if (!sourceFactIds.includes(cleanFactId)) {
            sourceFactIds.push(cleanFactId);
          }
        } else if (strictSourceIds) {
          throw new RangeError(`${messages.InvalidRetiredFactIdPrefix}${cleanFactId}`);
        }
      }
    }

    return Object.freeze({
      fromKind: fromEntity.kind,
      fromRef: fromEntity.ref,
      fromLabel: fromEntity.label,
      toKind: toEntity.kind,
      toRef: toEntity.ref,
      toLabel: toEntity.label,
      stance: rawEntry.stance.trim(),
      visibility,
      knowers,
      pinned,
      sourceFactIds: Object.freeze(sourceFactIds),
    });
  }

  /**
   * @param {unknown} rawEntry
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} resolverContext
   * @param {ReadonlySet<string>} legacyFactIdSet
   * @param {boolean} strictSourceIds
   * @returns {Readonly<object>}
   * @throws {TypeError | RangeError}
   */
  static #normalizePactEntry(rawEntry, resolverContext, legacyFactIdSet, strictSourceIds) {
    const settings = WorldStateMigrationService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    WorldStateMigrationService.#assertPlainOptions(
      rawEntry,
      settings.AllowedPactKeys,
      settings.Labels.PactEntry,
    );
    const fromEntity = WorldStateMigrationService.#resolveEndpoint(rawEntry, true, resolverContext);
    const toEntity = WorldStateMigrationService.#resolveEndpoint(rawEntry, false, resolverContext);
    if (typeof rawEntry.summary !== types.String || rawEntry.summary.trim().length === settings.Zero) {
      throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.PactSummary}${messages.NonEmptyStringSuffix}`);
    }
    const status = rawEntry.status === undefined ? PactStatus.Active : rawEntry.status;
    PactStatus.label(status);
    const endReason = rawEntry.endReason === undefined ? settings.EmptyText : rawEntry.endReason;
    if (typeof endReason !== types.String) {
      throw new TypeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.PactEndReason}${messages.NonEmptyStringSuffix}`);
    }
    const visibility = rawEntry.visibility === undefined ? WorldStateVisibility.Public : rawEntry.visibility;
    WorldStateVisibility.label(visibility);
    const pinned = rawEntry.pinned === undefined ? false : rawEntry.pinned;
    if (typeof pinned !== types.Boolean) {
      throw new TypeError(`${messages.BooleanFieldPrefix}${settings.FieldNames.PactPinned}${messages.NonEmptyStringSuffix}`);
    }
    const knowers = WorldStateMigrationService.#normalizeKnowers(rawEntry.knowers, resolverContext);

    const sourceFactIds = [];
    if (rawEntry.sourceFactIds !== undefined) {
      if (!Array.isArray(rawEntry.sourceFactIds) || rawEntry.sourceFactIds.some((factId) => typeof factId !== types.String)) {
        throw new TypeError(messages.InvalidSourceFactIdsArray);
      }
      for (const rawFactId of rawEntry.sourceFactIds) {
        const cleanFactId = rawFactId.trim();
        if (legacyFactIdSet.has(cleanFactId)) {
          if (!sourceFactIds.includes(cleanFactId)) {
            sourceFactIds.push(cleanFactId);
          }
        } else if (strictSourceIds) {
          throw new RangeError(`${messages.InvalidRetiredFactIdPrefix}${cleanFactId}`);
        }
      }
    }

    return Object.freeze({
      fromKind: fromEntity.kind,
      fromRef: fromEntity.ref,
      fromLabel: fromEntity.label,
      toKind: toEntity.kind,
      toRef: toEntity.ref,
      toLabel: toEntity.label,
      summary: rawEntry.summary.trim(),
      status,
      endReason: endReason.trim(),
      visibility,
      knowers,
      pinned,
      sourceFactIds: Object.freeze(sourceFactIds),
    });
  }

  /**
   * @param {Record<string, unknown>} rawEntry
   * @param {boolean} isFrom
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} resolverContext
   * @returns {Readonly<{kind: string, ref: string, label: string}>}
   * @throws {TypeError | RangeError}
   */
  static #resolveEndpoint(rawEntry, isFrom, resolverContext) {
    const settings = WorldStateMigrationService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    const endpoints = settings.EndpointKeys;
    const kindKey = isFrom ? endpoints.FromKind : endpoints.ToKind;
    const refKey = isFrom ? endpoints.FromRef : endpoints.ToRef;
    const labelKey = isFrom ? endpoints.FromLabel : endpoints.ToLabel;
    const textKey = isFrom ? endpoints.FromText : endpoints.ToText;

    if (rawEntry[kindKey] !== undefined || rawEntry[refKey] !== undefined || rawEntry[labelKey] !== undefined) {
      EntityRefKind.label(rawEntry[kindKey]);
      if (typeof rawEntry[refKey] !== types.String || rawEntry[refKey].trim().length === settings.Zero) {
        throw new RangeError(`${messages.NonEmptyStringPrefix}${refKey}${messages.NonEmptyStringSuffix}`);
      }
      if (typeof rawEntry[labelKey] !== types.String || rawEntry[labelKey].trim().length === settings.Zero) {
        throw new RangeError(`${messages.NonEmptyStringPrefix}${labelKey}${messages.NonEmptyStringSuffix}`);
      }
      return Object.freeze({
        kind: rawEntry[kindKey],
        ref: rawEntry[refKey].trim(),
        label: rawEntry[labelKey].trim(),
      });
    }
    if (typeof rawEntry[textKey] === types.String && rawEntry[textKey].trim().length > settings.Zero) {
      return WorldStateEntityResolver.resolveEntity(rawEntry[textKey], resolverContext);
    }
    throw new RangeError(`${messages.NonEmptyStringPrefix}${textKey}${messages.NonEmptyStringSuffix}`);
  }

  /**
   * @param {string} rawText
   * @returns {object | null}
   * @throws {SyntaxError}
   */
  static #parseMigrationJson(rawText) {
    const settings = WorldStateMigrationService.Settings;
    if (typeof rawText !== settings.Types.String) {
      return null;
    }
    let candidate = rawText.trim();
    if (candidate.length === settings.Zero) {
      return null;
    }
    const fenceMatch = candidate.match(settings.FencePattern);
    if (fenceMatch !== null) {
      candidate = fenceMatch[settings.One].trim();
    } else {
      const startIndex = candidate.indexOf(settings.JsonObjectSliceStart);
      const endIndex = candidate.lastIndexOf(settings.JsonObjectSliceEnd);
      if (startIndex >= settings.Zero && endIndex > startIndex) {
        candidate = candidate.slice(startIndex, endIndex + settings.One);
      }
    }
    let parsed;
    try {
      parsed = JSON.parse(candidate);
    } catch {
      return null;
    }
    if (!EncounterConfig.isPlainObject(parsed)) {
      return null;
    }
    for (const key of Object.keys(parsed)) {
      if (!settings.AllowedPreviewResponseKeys.includes(key)) {
        return null;
      }
    }
    if (
      !Array.isArray(parsed.items) ||
      !Array.isArray(parsed.relationships) ||
      !Array.isArray(parsed.pacts) ||
      !Array.isArray(parsed.retiredFactIds)
    ) {
      return null;
    }
    if (parsed.flaggedDuplicates !== undefined && !Array.isArray(parsed.flaggedDuplicates)) {
      return null;
    }
    if (parsed.warnings !== undefined && !Array.isArray(parsed.warnings)) {
      return null;
    }
    return parsed;
  }

  /**
   * @param {string} campaignId
   * @param {object} state
   * @returns {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>}
   */
  #loadResolverContext(campaignId, state) {
    const types = WorldStateMigrationService.Settings.Types;
    const characters = typeof this.#scribeService.listAllCharacters === types.Function
      ? this.#scribeService.listAllCharacters(campaignId)
      : [];
    const encounterNpcs = typeof this.#store.listAllEncounterNpcs === types.Function
      ? this.#store.listAllEncounterNpcs(campaignId)
      : [];
    const subjects = Array.isArray(state.subjects)
      ? state.subjects.filter((subject) => subject.mergedInto === null)
      : [];
    return Object.freeze({ characters, encounterNpcs, subjects });
  }

  /**
   * @param {string} campaignId
   * @returns {Readonly<{belongingCount: number, relationCount: number, total: number}>}
   * @throws {TypeError | RangeError | Error}
   */
  countLegacyFacts(campaignId) {
    const cleanCampaignId = WorldStateMigrationService.#validateCampaignId(campaignId);
    const loaded = this.#scribeService.loadState(cleanCampaignId);
    const collected = WorldStateMigrationService.#collectLegacyFacts(loaded.state);
    return Object.freeze({
      belongingCount: collected.belongings.length,
      relationCount: collected.relations.length,
      total: collected.legacyFacts.length,
    });
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{items: ReadonlyArray<object>, relationships: ReadonlyArray<object>, pacts: ReadonlyArray<object>, retiredFactIds: readonly string[], flaggedDuplicates: ReadonlyArray<object>, warnings: readonly string[]}>>}
   * @throws {TypeError | RangeError | AbortError | Error}
   */
  async preview(campaignId, options = {}) {
    const settings = WorldStateMigrationService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    const cleanCampaignId = WorldStateMigrationService.#validateCampaignId(campaignId);
    WorldStateMigrationService.#assertPlainOptions(
      options,
      settings.AllowedPreviewOptionKeys,
      settings.Labels.PreviewOptions,
    );
    const { signal = null } = options;
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const loaded = this.#scribeService.loadState(cleanCampaignId);
    const collected = WorldStateMigrationService.#collectLegacyFacts(loaded.state);
    if (collected.legacyFacts.length === settings.Zero) {
      return Object.freeze({
        items: Object.freeze([]),
        relationships: Object.freeze([]),
        pacts: Object.freeze([]),
        retiredFactIds: Object.freeze([]),
        flaggedDuplicates: Object.freeze([]),
        warnings: Object.freeze([]),
      });
    }

    if (this.#client === null) {
      throw new Error(messages.ClientRequired);
    }

    const storeSettings = this.#store.getSettings();
    const resolvedSettings = CampaignModelSettings.resolveForCampaign(this.#store, cleanCampaignId, storeSettings);
    const bookPassSlot = CampaignModelSettings.Settings.SlotNames.BookPass;
    const scribeSlot = CampaignModelSettings.Settings.SlotNames.Scribe;
    let primaryModel = settings.EmptyText;
    let primarySampling = resolvedSettings.sampling[bookPassSlot];

    if (this.#modelProvider !== null) {
      const providedModel = await this.#modelProvider({ stage: SpendStage.Scribe, campaignId: cleanCampaignId });
      primaryModel = typeof providedModel === types.String ? providedModel.trim() : settings.EmptyText;
      if (primarySampling === undefined || primarySampling === null) {
        primarySampling = resolvedSettings.sampling[scribeSlot];
      }
    } else {
      const bookPassModel = typeof resolvedSettings.models[bookPassSlot] === types.String
        ? resolvedSettings.models[bookPassSlot].trim()
        : settings.EmptyText;
      if (bookPassModel.length > settings.Zero) {
        primaryModel = bookPassModel;
        primarySampling = resolvedSettings.sampling[bookPassSlot];
      } else {
        const scribeModel = typeof resolvedSettings.models[scribeSlot] === types.String
          ? resolvedSettings.models[scribeSlot].trim()
          : settings.EmptyText;
        primaryModel = scribeModel;
        primarySampling = resolvedSettings.sampling[scribeSlot];
      }
    }
    if (primaryModel.length === settings.Zero) {
      throw new Error(messages.ModelNotConfigured);
    }

    const logicFallbackSlot = CampaignModelSettings.Settings.SlotNames.LogicFallback;
    const rawLogicFallback = resolvedSettings.models[logicFallbackSlot];
    const logicFallbackModel =
      typeof rawLogicFallback === types.String && rawLogicFallback.trim().length > settings.Zero
        ? rawLogicFallback.trim()
        : null;
    const logicFallbackSampling = resolvedSettings.sampling[logicFallbackSlot]
      ?? CampaignModelSettings.Settings.DefaultSampling[logicFallbackSlot];
    const campaign = this.#store.getCampaign(cleanCampaignId);
    const refusalPolicy = RefusalPolicy.isValid(campaign?.refusalPolicy)
      ? campaign.refusalPolicy
      : RefusalPolicy.Default;

    const resolverContext = this.#loadResolverContext(cleanCampaignId, loaded.state);
    const labels = ScribeAnalyzer.labels(loaded.state);
    const rosterLines = [];
    for (const character of resolverContext.characters) {
      const aliases = Array.isArray(character.aliases)
        ? character.aliases.filter((alias) => typeof alias === types.String && alias.trim().length > settings.Zero)
        : [];
      const aliasSuffix = aliases.length > settings.Zero
        ? `${settings.Markers.AliasOpen}${aliases.join(settings.CommaSpace)}${settings.Markers.AliasClose}`
        : settings.EmptyText;
      rosterLines.push(`${settings.Headings.CastPrefix}${character.name}${aliasSuffix}`);
    }
    for (const npc of resolverContext.encounterNpcs) {
      const npcLabel = typeof npc.name === types.String && npc.name.trim().length > settings.Zero
        ? npc.name.trim()
        : npc.handle;
      rosterLines.push(
        `${settings.Headings.NpcPrefix}${npcLabel}${settings.Markers.HandleOpen}${npc.handle}${settings.Markers.HandleClose}`,
      );
    }
    for (const subject of resolverContext.subjects) {
      const aka = Array.isArray(subject.aka)
        ? subject.aka.filter((entry) => typeof entry === types.String && entry.trim().length > settings.Zero)
        : [];
      const akaSuffix = aka.length > settings.Zero
        ? `${settings.Markers.AliasOpen}${aka.join(settings.CommaSpace)}${settings.Markers.AliasClose}`
        : settings.EmptyText;
      rosterLines.push(`${settings.Headings.SubjectPrefix}${subject.label}${settings.PipeJoin}${subject.kind}${akaSuffix}`);
    }

    /**
     * @param {object} fact
     * @returns {string}
     */
    const formatFactMarkers = (fact) => {
      const markers = [];
      const audience = ScribeKnowledge.audience(loaded.state, fact);
      if (audience !== ScribeKnowledge.Everyone) {
        const knowerNames = [];
        for (const knowerId of audience) {
          const knowerLabel = labels.get(knowerId);
          if (typeof knowerLabel === types.String && knowerLabel.length > settings.Zero) {
            knowerNames.push(knowerLabel);
          }
        }
        if (knowerNames.length > settings.Zero) {
          markers.push(
            `${settings.Markers.HiddenKnownPrefix}${knowerNames.join(settings.CommaSpace)}${settings.Markers.HiddenKnownSuffix}`,
          );
        } else {
          markers.push(settings.Markers.Hidden);
        }
      }
      if (fact.pinned === true) {
        markers.push(settings.Markers.Pinned);
      }
      if (fact.status === ScribeReplay.Status.Disputed) {
        markers.push(settings.Markers.Disputed);
      }
      return markers.length > settings.Zero
        ? `${settings.Markers.Space}${markers.join(settings.Markers.Space)}`
        : settings.EmptyText;
    };

    const belongingLines = collected.belongings.map((fact) => {
      const ownerLabel = labels.get(fact.subject) ?? fact.subject;
      return `${[fact.id, ownerLabel, fact.category, fact.text].join(settings.PipeJoin)}${formatFactMarkers(fact)}`;
    });
    const relationLines = collected.relations.map((fact) => {
      const fromLabel = labels.get(fact.subject) ?? fact.subject;
      const toLabel = fact.target !== null ? (labels.get(fact.target) ?? fact.target) : (fact.targetText ?? settings.EmptyText);
      const pairLabel = `${fromLabel}${settings.RelationArrow}${toLabel}`;
      return `${[fact.id, pairLabel, fact.category, fact.text].join(settings.PipeJoin)}${formatFactMarkers(fact)}`;
    });

    const userPrompt = [
      ScribeAnalyzer.section(settings.Headings.Roster, rosterLines),
      ScribeAnalyzer.section(settings.Headings.Belongings, belongingLines),
      ScribeAnalyzer.section(settings.Headings.Relations, relationLines),
    ].join(settings.BlankLine);

    const replyReserve = Number.isInteger(storeSettings.replyReserve) && storeSettings.replyReserve > settings.Zero
      ? storeSettings.replyReserve
      : settings.DefaultReplyReserve;
    const maxTokens = Math.min(replyReserve, settings.MaxOutputTokens);
    const primaryLogContext = ReplyLog.mergeContext(null, ReplyLogAction.BookPass, { overrideAction: true });
    const repairLogContext = ReplyLog.mergeContext(null, ReplyLogAction.BookPassRepair, { overrideAction: true });

    const routed = await RefusalRouter.run({
      policy: refusalPolicy,
      primaryModel,
      primarySampling,
      fallbackModel: logicFallbackModel,
      fallbackSampling: logicFallbackSampling,
      expectXmlTags: false,
      stage: SpendStage.Scribe,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const attemptSystemPrompt = ContentGuidance.withLogicRetry(WorldStateMigrationService.Prompt, nonExplicit);
        const contextLength = this.#modelCatalog === null ? null : this.#modelCatalog.contextLength(attemptModel);
        const charsPerToken = RequestBudget.charsPerToken({ store: this.#store, model: attemptModel });
        const attemptBudget = RequestBudget.create({ contextLength, replyReserve: maxTokens, charsPerToken });
        const systemTokens = attemptBudget.estimate(attemptSystemPrompt);
        if (!attemptBudget.fits(systemTokens, userPrompt)) {
          throw new RangeError(`${messages.BudgetExceededPrefix}${attemptModel}${messages.BudgetExceededSuffix}`);
        }
        const attemptLogContext = action !== null
          ? ReplyLog.mergeContext(primaryLogContext, action, { overrideAction: true })
          : primaryLogContext;
        const attemptCompletion = await this.#client.complete({
          model: attemptModel,
          messages: [
            { role: settings.RoleSystem, content: attemptSystemPrompt },
            { role: settings.RoleUser, content: userPrompt },
          ],
          temperature: attemptSampling.temperature,
          minP: attemptSampling.minP,
          frequencyPenalty: attemptSampling.frequencyPenalty,
          presencePenalty: attemptSampling.presencePenalty,
          reasoning: attemptSampling.reasoning,
          maxTokens,
          maxReasoningHeadroom: settings.MaxReasoningHeadroom,
          stage: SpendStage.Scribe,
          campaignId: cleanCampaignId,
          logContext: attemptLogContext,
          signal,
        });
        return {
          ...attemptCompletion,
          systemPrompt: attemptSystemPrompt,
          userPrompt,
          budget: attemptBudget,
        };
      },
    });

    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
    const completion = routed.result;
    let parsedJson = completion.truncated === true
      ? null
      : WorldStateMigrationService.#parseMigrationJson(completion.text);

    if (parsedJson === null && completion.truncated !== true) {
      const repairResult = await FormatRepair.run({
        client: this.#client,
        model: routed.finalModel,
        systemPrompt: completion.systemPrompt,
        originalUserPrompt: completion.userPrompt,
        invalidOutput: completion.text,
        repairInstructions: settings.RepairLines,
        budget: completion.budget,
        sampling: routed.finalSampling,
        maxTokens,
        maxReasoningHeadroom: settings.MaxReasoningHeadroom,
        stage: SpendStage.Scribe,
        campaignId: cleanCampaignId,
        logContext: repairLogContext,
        signal,
      });
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
      if (!repairResult.skippedBudget && repairResult.completion !== null && repairResult.completion.truncated !== true) {
        parsedJson = WorldStateMigrationService.#parseMigrationJson(repairResult.completion.text);
      }
    }

    if (parsedJson === null) {
      throw new Error(messages.InvalidJsonOutput);
    }

    const warnings = [];
    if (Array.isArray(parsedJson.warnings)) {
      for (const rawWarning of parsedJson.warnings) {
        if (typeof rawWarning === types.String && rawWarning.trim().length > settings.Zero) {
          warnings.push(rawWarning.trim());
        }
      }
    }

    const normalizedItems = parsedJson.items.map((rawItem) =>
      WorldStateMigrationService.#normalizeItemEntry(rawItem, resolverContext, collected.legacyFactIdSet, false),
    );

    const relationshipsByPair = new Map();
    for (const rawRelationship of parsedJson.relationships) {
      const normalizedRel = WorldStateMigrationService.#normalizeRelationshipEntry(
        rawRelationship,
        resolverContext,
        collected.legacyFactIdSet,
        false,
      );
      const pairKey = `${normalizedRel.fromKind}${settings.Colon}${normalizedRel.fromRef}${settings.RelationArrow}${normalizedRel.toKind}${settings.Colon}${normalizedRel.toRef}`;
      if (relationshipsByPair.has(pairKey)) {
        warnings.push(
          `${messages.DuplicateRelationWarningPrefix}${normalizedRel.fromLabel}${settings.RelationArrow}${normalizedRel.toLabel}`,
        );
      }
      relationshipsByPair.set(pairKey, normalizedRel);
    }
    const normalizedRelationships = [...relationshipsByPair.values()];

    const normalizedPacts = parsedJson.pacts.map((rawPact) =>
      WorldStateMigrationService.#normalizePactEntry(rawPact, resolverContext, collected.legacyFactIdSet, false),
    );

    const normalizedRetiredFactIds = [];
    const seenRetiredIds = new Set();
    for (const rawFactId of parsedJson.retiredFactIds) {
      if (typeof rawFactId !== types.String) {
        continue;
      }
      const cleanFactId = rawFactId.trim();
      if (!collected.legacyFactIdSet.has(cleanFactId)) {
        warnings.push(`${messages.DroppedRetiredFactWarningPrefix}${cleanFactId}`);
        continue;
      }
      if (!seenRetiredIds.has(cleanFactId)) {
        seenRetiredIds.add(cleanFactId);
        normalizedRetiredFactIds.push(cleanFactId);
      }
    }

    const normalizedDuplicates = [];
    if (Array.isArray(parsedJson.flaggedDuplicates)) {
      for (const rawDuplicate of parsedJson.flaggedDuplicates) {
        if (!EncounterConfig.isPlainObject(rawDuplicate)) {
          continue;
        }
        WorldStateMigrationService.#assertPlainOptions(
          rawDuplicate,
          settings.AllowedDuplicateKeys,
          settings.Labels.DuplicateEntry,
        );
        const cleanFactId = typeof rawDuplicate.factId === types.String ? rawDuplicate.factId.trim() : settings.EmptyText;
        if (!collected.legacyFactIdSet.has(cleanFactId)) {
          continue;
        }
        const supersededBy = Array.isArray(rawDuplicate.supersededBy)
          ? rawDuplicate.supersededBy
              .filter((entry) => typeof entry === types.String && collected.legacyFactIdSet.has(entry.trim()))
              .map((entry) => entry.trim())
          : [];
        const reason = typeof rawDuplicate.reason === types.String ? rawDuplicate.reason.trim() : settings.EmptyText;
        normalizedDuplicates.push(
          Object.freeze({
            factId: cleanFactId,
            supersededBy: Object.freeze(supersededBy),
            reason,
          }),
        );
      }
    }

    return Object.freeze({
      items: Object.freeze(normalizedItems),
      relationships: Object.freeze(normalizedRelationships),
      pacts: Object.freeze(normalizedPacts),
      retiredFactIds: Object.freeze(normalizedRetiredFactIds),
      flaggedDuplicates: Object.freeze(normalizedDuplicates),
      warnings: Object.freeze(warnings),
    });
  }

  /**
   * @param {string} campaignId
   * @param {{items: ReadonlyArray<object>, relationships: ReadonlyArray<object>, pacts: ReadonlyArray<object>, retiredFactIds: ReadonlyArray<string>}} approvedPayload
   * @returns {Readonly<{itemsCreated: number, relationshipsUpserted: number, pactsCreated: number, retiredFactCount: number, worldStateMigratedAt: string}>}
   * @throws {TypeError | RangeError | Error}
   */
  apply(campaignId, approvedPayload) {
    const settings = WorldStateMigrationService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    const cleanCampaignId = WorldStateMigrationService.#validateCampaignId(campaignId);
    WorldStateMigrationService.#assertPlainOptions(
      approvedPayload,
      settings.AllowedApplyPayloadKeys,
      settings.Labels.ApplyPayload,
    );
    for (const arrayKey of settings.AllowedApplyPayloadKeys) {
      if (!Array.isArray(approvedPayload[arrayKey])) {
        throw new TypeError(`${messages.PayloadArrayPrefix}${arrayKey}${messages.PayloadArraySuffix}`);
      }
    }

    const loaded = this.#scribeService.loadState(cleanCampaignId);
    const collected = WorldStateMigrationService.#collectLegacyFacts(loaded.state);
    const resolverContext = this.#loadResolverContext(cleanCampaignId, loaded.state);

    const validatedItems = approvedPayload.items.map((rawItem) =>
      WorldStateMigrationService.#normalizeItemEntry(rawItem, resolverContext, collected.legacyFactIdSet, true),
    );
    const validatedRelationships = approvedPayload.relationships.map((rawRel) =>
      WorldStateMigrationService.#normalizeRelationshipEntry(rawRel, resolverContext, collected.legacyFactIdSet, true),
    );
    const validatedPacts = approvedPayload.pacts.map((rawPact) =>
      WorldStateMigrationService.#normalizePactEntry(rawPact, resolverContext, collected.legacyFactIdSet, true),
    );

    const uniqueRetiredFactIds = [];
    const seenRetiredIds = new Set();
    for (const rawFactId of approvedPayload.retiredFactIds) {
      if (typeof rawFactId !== types.String) {
        throw new TypeError(`${messages.InvalidRetiredFactIdPrefix}${String(rawFactId)}`);
      }
      const cleanFactId = rawFactId.trim();
      if (!collected.legacyFactIdSet.has(cleanFactId)) {
        throw new RangeError(`${messages.InvalidRetiredFactIdPrefix}${cleanFactId}`);
      }
      if (!seenRetiredIds.has(cleanFactId)) {
        seenRetiredIds.add(cleanFactId);
        uniqueRetiredFactIds.push(cleanFactId);
      }
    }

    const nowIso = new Date().toISOString();
    const executeAtomic = (operation) => {
      if (typeof this.#store.runTransaction === types.Function) {
        return this.#store.runTransaction(operation);
      }
      return operation();
    };

    return executeAtomic(() => {
      for (const item of validatedItems) {
        this.#store.worldState.createItem(cleanCampaignId, {
          name: item.name,
          description: item.description,
          quantityText: item.quantityText,
          holderKind: item.holderKind,
          holderRef: item.holderRef,
          holderLabel: item.holderLabel,
          status: item.status,
          endReason: item.endReason,
          visibility: item.visibility,
          knowers: item.knowers,
          pinned: item.pinned,
        });
      }

      for (const relationship of validatedRelationships) {
        this.#store.worldState.upsertRelationship(cleanCampaignId, {
          fromKind: relationship.fromKind,
          fromRef: relationship.fromRef,
          fromLabel: relationship.fromLabel,
          toKind: relationship.toKind,
          toRef: relationship.toRef,
          toLabel: relationship.toLabel,
          stance: relationship.stance,
          visibility: relationship.visibility,
          knowers: relationship.knowers,
          pinned: relationship.pinned,
        });
      }

      for (const pact of validatedPacts) {
        this.#store.worldState.createPact(cleanCampaignId, {
          fromKind: pact.fromKind,
          fromRef: pact.fromRef,
          fromLabel: pact.fromLabel,
          toKind: pact.toKind,
          toRef: pact.toRef,
          toLabel: pact.toLabel,
          summary: pact.summary,
          status: pact.status,
          endReason: pact.endReason,
          visibility: pact.visibility,
          knowers: pact.knowers,
          pinned: pact.pinned,
        });
      }

      if (uniqueRetiredFactIds.length > settings.Zero) {
        const workingLog = structuredClone(loaded.log);
        const order = loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq }));
        const fingerprints = new Map(loaded.messages.map((message) => [message.id, message.fingerprint]));
        const domainSources = {
          characters: resolverContext.characters,
          encounterNpcs: resolverContext.encounterNpcs,
        };
        let currentState = ScribeReplay.run(
          workingLog,
          order,
          null,
          fingerprints,
          null,
          null,
          loaded.messages,
          domainSources,
        );
        for (const factId of uniqueRetiredFactIds) {
          ScribeLogCore.rule(workingLog, currentState, {
            type: ScribeLogCore.Ruling.RetireMigratedFact,
            fact: factId,
          });
          currentState = ScribeReplay.run(
            workingLog,
            order,
            null,
            fingerprints,
            null,
            null,
            loaded.messages,
            domainSources,
          );
        }
        this.#store.saveScribeBook(cleanCampaignId, {
          bookJson: JSON.stringify(workingLog),
          lastTurnSeq: loaded.lastTurnSeq,
          dirty: loaded.dirty,
        });
      }

      this.#store.worldState.clearTurnSnapshots(cleanCampaignId);
      this.#store.setCampaignWorldStateMigratedAt(cleanCampaignId, nowIso);

      return Object.freeze({
        itemsCreated: validatedItems.length,
        relationshipsUpserted: validatedRelationships.length,
        pactsCreated: validatedPacts.length,
        retiredFactCount: uniqueRetiredFactIds.length,
        worldStateMigratedAt: nowIso,
      });
    });
  }

  /**
   * @param {string} campaignId
   * @returns {Readonly<{dismissed: boolean, worldStateMigratedAt: string}>}
   * @throws {TypeError | RangeError}
   */
  dismiss(campaignId) {
    const settings = WorldStateMigrationService.Settings;
    const cleanCampaignId = WorldStateMigrationService.#validateCampaignId(campaignId);
    const campaign = this.#store.getCampaign(cleanCampaignId);
    if (campaign === null) {
      throw new RangeError(`${settings.Messages.CampaignNotFoundPrefix}${cleanCampaignId}`);
    }
    const nowIso = new Date().toISOString();
    const executeAtomic = (operation) => {
      if (typeof this.#store.runTransaction === settings.Types.Function) {
        return this.#store.runTransaction(operation);
      }
      return operation();
    };
    return executeAtomic(() => {
      this.#store.worldState.clearTurnSnapshots(cleanCampaignId);
      this.#store.setCampaignWorldStateMigratedAt(cleanCampaignId, nowIso);
      return Object.freeze({
        dismissed: true,
        worldStateMigratedAt: nowIso,
      });
    });
  }
}
