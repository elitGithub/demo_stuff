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
import { WorldStateStore } from '../store/WorldStateStore.mjs';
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
import { WorldStateRoster } from './WorldStateRoster.mjs';

export class WorldStateMigrationService {
  static BelongingsPrompt = Object.freeze([
    'You are a world-state migration clerk for an ongoing adult fiction roleplay between consenting adult characters.',
    'Classify ONLY the legacy belonging facts listed in TARGET BATCH into compact JSON.',
    'Return ONLY a single JSON object with these exact top-level keys:',
    '{',
    '  "decisions": [',
    '    { "factId": "F618", "action": "migrate", "name": "replicated silver", "quantityText": "150 silver", "holderKind": "storage", "holder": "Frost Stormcrown", "container": "void", "description": "Held in Frost\'s void to salt salvage chests." },',
    '    { "factId": "F575", "action": "superseded", "supersededBy": ["F618", "F621", "F626"], "reason": "Split into three holdings in F618, F621, F626." },',
    '    { "factId": "F143", "action": "keep_in_scribe", "reason": "Armor nickname/quirk, not an inventory row." }',
    '  ],',
    '  "warnings": []',
    '}',
    '',
    'Rules:',
    '1. Do NOT emit visibility, knowers, or pinned. Code preserves Scribe visibility, knowers, and pinned flags automatically.',
    '2. Emit exactly ONE decision for EVERY factId listed in TARGET BATCH. Never classify fact IDs outside TARGET BATCH.',
    '3. Action "migrate": required name, holderKind ("character" | "npc" | "place" | "storage"), holder; required container ONLY when holderKind is "storage" (omit container for character, npc, and place); optional quantityText and description.',
    '   - holderKind "character" or "npc": entity directly carrying/owning the item. Use exact canonical name from ENTITY ROSTER without place: or storage: prefixes.',
    '   - holderKind "storage": personal container, void, or spatial inventory owned by a character/NPC (example: holderKind "storage", holder "Frost Stormcrown", container "void" or container "spatial inventory").',
    '   - holderKind "place": room, vault, furniture, or location (example: holderKind "place", holder "vault in summer home" or holder "attic wash-stand").',
    '4. Action "superseded": required supersededBy (array of later legacy belonging fact IDs from ALL LEGACY BELONGINGS that replaced or split this holding) and reason.',
    '5. Action "keep_in_scribe": required reason. Use for nicknames/quirks (such as calling armor Bob), clues/notes about an item (such as ledger entries), or non-items misfiled under belonging.',
    '6. Output valid JSON only. Do not include prose outside the JSON object.',
    ...ContentGuidance.logicLines(),
  ]).join('\n');

  static RelationsPrompt = Object.freeze([
    'You are a world-state migration clerk for an ongoing adult fiction roleplay between consenting adult characters.',
    'Convert each directed (from -> to) pair in TARGET RELATION PAIRS into compact JSON.',
    'Return ONLY a single JSON object with these exact top-level keys:',
    '{',
    '  "pairs": [',
    '    {',
    '      "pairKey": "PAIR1",',
    '      "stance": "One concise sentence summarizing current standing attitude (or null if no standing relation).",',
    '      "stanceSourceFactIds": ["F306", "F333"],',
    '      "pacts": [',
    '        { "summary": "Sworn mutual oath or debt", "sourceFactIds": ["F420", "F421"] }',
    '      ],',
    '      "keepInScribe": [',
    '        { "factId": "F479", "reason": "Private hidden inner feeling kept secret in Scribe so it does not leak into the public stance." }',
    '      ]',
    '    }',
    '  ],',
    '  "warnings": []',
    '}',
    '',
    'Rules:',
    '1. Do NOT emit from, to, visibility, knowers, or pinned. Code preserves endpoints and Scribe metadata automatically.',
    '2. Emit exactly ONE entry for EVERY pairKey in TARGET RELATION PAIRS. Never emit pairKeys outside TARGET RELATION PAIRS.',
    '3. Account for EVERY factId under a pair in stanceSourceFactIds, a pact sourceFactIds array, or keepInScribe. Never invent fact IDs or move a fact across pairs.',
    '4. Separate durable oaths, bargains, vows, debts, or sworn duties into pacts[]. Summarize standing attitude in at most ONE concise stance sentence (or null if all facts in the pair are pacts or kept in Scribe).',
    '5. Mixed public/hidden pairs: if a pair has both public relation facts and a private (hidden) inner feeling or secret, place that hidden fact in keepInScribe so the secret stays private in Scribe instead of leaking into the public standing stance.',
    '6. Output valid JSON only. Do not include prose outside the JSON object.',
    ...ContentGuidance.logicLines(),
  ]).join('\n');

  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    HalfDivisor: 2,
    BelongingBatchSize: 15,
    RelationPairBatchSize: 8,
    MaxOutputTokens: 4000,
    MaxReasoningHeadroom: 6000,
    MaxRepairDiagnostics: 8,
    SpendStage: SpendStage.Scribe,
    BelongingCategory: 'belonging',
    RelationCategory: ScribeCategory.Settings.RelationCategory,
    EmptyText: '',
    BlankLine: '\n\n',
    Colon: ':',
    Slash: '/',
    Period: '.',
    PipeJoin: ' | ',
    RelationArrow: ' -> ',
    Indent: '  ',
    BulletPrefix: '- ',
    PairKeyPrefix: 'PAIR',
    PlacePrefix: 'place:',
    StoragePrefix: 'storage:',
    PlaceSubjectKind: 'place',
    RoleSystem: 'system',
    RoleUser: 'user',
    Phases: Object.freeze({
      Belongings: 'belongings',
      Relations: 'relations',
    }),
    BelongingActions: Object.freeze({
      Migrate: 'migrate',
      Superseded: 'superseded',
      KeepInScribe: 'keep_in_scribe',
    }),
    HolderKinds: Object.freeze([
      ItemHolderKind.Character,
      ItemHolderKind.Npc,
      ItemHolderKind.Place,
      ItemHolderKind.Storage,
    ]),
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
      FactId: 'factId',
      ItemName: 'name',
      ItemDescription: 'description',
      ItemQuantityText: 'quantityText',
      ItemHolderRef: 'holderRef',
      ItemHolderLabel: 'holderLabel',
      ItemHolder: 'holder',
      ItemContainer: 'container',
      EndReason: 'endReason',
      Pinned: 'pinned',
      Reason: 'reason',
      PairKey: 'pairKey',
      Stance: 'stance',
      StanceSourceFactIds: 'stanceSourceFactIds',
      PactSummary: 'summary',
      PactSourceFactIds: 'sourceFactIds',
      KeepInScribe: 'keepInScribe',
    }),
    FencePattern: /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/iu,
    LeadingPlacePrefixPattern: /^place:/iu,
    KeywordPattern: /[a-z0-9]{4,}/gu,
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
      Pinned: '(pinned)',
      Disputed: '(disputed)',
      Space: ' ',
    }),
    Headings: Object.freeze({
      Roster: 'ENTITY ROSTER:',
      AllBelongingsIndex: 'ALL LEGACY BELONGINGS (read-only cross-reference index for duplicate/split detection):',
      TargetBatchPrefix: 'TARGET BATCH (classify ONLY these ',
      TargetBatchSuffix: ' fact IDs):',
      TargetPairsPrefix: 'TARGET RELATION PAIRS (classify ONLY these ',
      TargetPairsSuffix: ' pairs):',
    }),
    BelongingRepairLines: Object.freeze([
      'Your previous belongings batch response had schema or classification errors.',
      'Re-output ONLY a single JSON object with keys: decisions, warnings.',
      'Fix every diagnostic below without classifying out-of-batch fact IDs:',
    ]),
    RelationRepairLines: Object.freeze([
      'Your previous relation pairs batch response had schema or classification errors.',
      'Re-output ONLY a single JSON object with keys: pairs, warnings.',
      'Fix every diagnostic below without emitting out-of-batch pairKeys:',
    ]),
    ResponseKeys: Object.freeze({
      Decisions: 'decisions',
      Pairs: 'pairs',
    }),
    AllowedConstructorKeys: Object.freeze(['store', 'client', 'scribeService', 'modelProvider', 'modelCatalog']),
    AllowedPreviewOptionKeys: Object.freeze(['signal', 'onProgress']),
    AllowedApplyPayloadKeys: Object.freeze(['items', 'relationships', 'pacts', 'retiredFactIds']),
    AllowedBelongingResponseKeys: Object.freeze(['decisions', 'warnings']),
    AllowedRelationResponseKeys: Object.freeze(['pairs', 'warnings']),
    AllowedMigrateDecisionKeys: Object.freeze([
      'factId',
      'action',
      'name',
      'holderKind',
      'holder',
      'container',
      'quantityText',
      'description',
    ]),
    AllowedSupersededDecisionKeys: Object.freeze(['factId', 'action', 'supersededBy', 'reason']),
    AllowedKeepDecisionKeys: Object.freeze(['factId', 'action', 'reason']),
    AllowedRelationPairKeys: Object.freeze(['pairKey', 'stance', 'stanceSourceFactIds', 'pacts', 'keepInScribe']),
    AllowedRelationPactKeys: Object.freeze(['summary', 'sourceFactIds']),
    AllowedRelationKeepKeys: Object.freeze(['factId', 'reason']),
    AllowedItemKeys: Object.freeze([
      'name',
      'description',
      'quantityText',
      'holder',
      'holderKind',
      'holderRef',
      'holderLabel',
      'container',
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
    Labels: Object.freeze({
      Constructor: 'WorldStateMigrationService options',
      PreviewOptions: 'WorldStateMigrationService.preview options',
      ApplyPayload: 'WorldStateMigrationService.apply payload',
      ItemEntry: 'migration item',
      RelationshipEntry: 'migration relationship',
      PactEntry: 'migration pact',
      KnowerEntry: 'migration knower',
    }),
    ProgressLabels: Object.freeze({
      AnalyzingPrefix: 'Analyzing ',
      CompletedPrefix: 'Completed ',
      BatchOpen: ' (batch ',
      BatchOf: ' of ',
      AnalyzingClose: ')...',
      CompletedClose: ').',
    }),
    Messages: Object.freeze({
      MustBePlainObjectSuffix: ' must be a plain object.',
      MustNotHaveSymbolsSuffix: ' must not have symbol keys.',
      UnknownKeyPrefix: 'Unsupported ',
      UnknownKeyJoin: ' key: ',
      StoreInvalid: 'store must be a valid StoryStore instance with worldState, getMaxTurnSeq(), and setCampaignWorldStateLastTurnSeq().',
      ClientInvalid: 'client must be null or an OpenRouterClient with complete().',
      ScribeServiceInvalid: 'scribeService must be a valid ScribeService instance with loadState().',
      ModelProviderInvalid: 'modelProvider must be null or a function.',
      ModelCatalogInvalid: 'modelCatalog must be null or an object with contextLength().',
      OnProgressInvalid: 'onProgress must be null, undefined, or a function.',
      CampaignIdType: 'campaignId must be a string.',
      CampaignIdEmpty: 'campaignId must be a non-empty string.',
      CampaignNotFoundPrefix: 'Campaign not found: ',
      ClientRequired: 'OpenRouterClient is required for WorldStateMigrationService.preview().',
      ModelNotConfigured: 'Neither BookPass nor Scribe model is configured for world-state migration.',
      BudgetExceededPrefix: 'World-state migration prompt exceeds ',
      BudgetExceededSuffix: ' context limit.',
      TruncatedPrefix: 'Migration preview truncated on ',
      RepairTruncatedPrefix: 'Migration preview repair truncated on ',
      RepairBudgetPrefix: 'Migration preview repair exceeded context budget on ',
      InvalidJsonAfterRepairPrefix: 'Migration preview returned invalid JSON on ',
      InvalidJsonAfterRepairSuffix: ' after repair retry.',
      BatchInfix: ' batch ',
      LimitInfix: ' (limit ',
      TokensOnInfix: ' tokens on ',
      CloseParenPeriod: ').',
      InvalidJsonDiagnostic: 'Response was not a valid JSON object.',
      UnknownTopLevelKeyPrefix: 'Unsupported top-level key: ',
      MissingDecisionsArray: 'Top-level "decisions" must be an array.',
      MissingPairsArray: 'Top-level "pairs" must be an array.',
      WarningsArrayInvalid: 'Top-level "warnings" must be an array of strings.',
      EntryNotObjectPrefix: 'Entry at index ',
      EntryNotObjectSuffix: ' must be a plain object.',
      UnknownEntryKeyPrefix: 'Unsupported key "',
      UnknownEntryKeySuffix: '".',
      RequiredStringPrefix: 'Field "',
      RequiredStringSuffix: '" must be a non-empty string.',
      OptionalStringSuffix: '" must be a string when provided.',
      MaxLengthInfix: '" exceeds maximum length of ',
      MaxLengthSuffix: ' characters.',
      InvalidActionPrefix: 'Unsupported action "',
      InvalidActionSuffix: '"; expected "migrate", "superseded", or "keep_in_scribe".',
      OutOfBatchFactPrefix: 'Out-of-batch factId "',
      OutOfBatchFactSuffix: '"; classify only facts in TARGET BATCH.',
      DuplicateFactPrefix: 'Duplicate decision for factId "',
      DuplicateFactSuffix: '".',
      MissingFactPrefix: 'Missing decision for target factId "',
      MissingFactSuffix: '".',
      InvalidSupersededBy: 'supersededBy must be a non-empty array of other legacy belonging fact IDs.',
      InvalidHolderKindPrefix: 'Unsupported holderKind "',
      InvalidHolderKindSuffix: '"; expected "character", "npc", "place", or "storage".',
      ContainerForbiddenForNonStorage: 'Field "container" is only allowed when holderKind is "storage".',
      HolderPrefixForbiddenPrefix: 'Field "holder" must not start with place: or storage: when holderKind is character/npc ("',
      HolderPrefixForbiddenSuffix: '").',
      PlaceNameEmpty: 'Place holder must include a non-empty place name.',
      StorageOwnerInvalid: 'Storage holder must be a plain owner name without place:, storage:, or ":" separators.',
      StorageFormatInvalid: 'Storage holder must follow storage:<Owner>:<Container> format.',
      HolderRefTooLongPrefix: 'Resolved holderRef exceeds maximum length of ',
      HolderLabelTooLongPrefix: 'Resolved holderLabel exceeds maximum length of ',
      OutOfBatchPairPrefix: 'Out-of-batch pairKey "',
      OutOfBatchPairSuffix: '"; classify only pairs in TARGET RELATION PAIRS.',
      DuplicatePairPrefix: 'Duplicate entry for pairKey "',
      DuplicatePairSuffix: '".',
      MissingPairPrefix: 'Missing entry for target pairKey "',
      MissingPairSuffix: '".',
      InvalidStanceType: 'Field "stance" must be a string or null.',
      InvalidFactIdListPrefix: 'Field "',
      InvalidFactIdListSuffix: '" must be an array of fact IDs belonging to this pair.',
      InvalidPactsArray: 'Field "pacts" must be an array of plain objects.',
      InvalidKeepInScribeArray: 'Field "keepInScribe" must be an array of plain objects.',
      FactOverlapPrefix: 'Fact "',
      FactOverlapSuffix: '" cannot appear in both keepInScribe and stance/pacts.',
      UncoveredPairFactPrefix: 'Pair ',
      UncoveredPairFactInfix: ' omitted factId "',
      UncoveredPairFactSuffix: '"; every pair fact must be in stanceSourceFactIds, pacts[].sourceFactIds, or keepInScribe.',
      UnbackedStanceDiagnostic: 'stance must cite at least one non-kept fact ID in stanceSourceFactIds (or set stance to null).',
      UnbackedPactPrefix: 'pacts[',
      UnbackedPactSuffix: '] must cite at least one non-kept fact ID in sourceFactIds (or omit the unbacked pact).',
      DroppedUnbackedStancePrefix: 'Dropped unbacked stance for ',
      DroppedUnbackedPactPrefix: 'Dropped unbacked pact for ',
      DroppedUnbackedSuffix: ' (all facts in pair kept in Scribe).',
      NotClassifiedReason: 'Not classified by model; kept in Scribe for review.',
      UnresolvableRelationTargetReason: 'Legacy relation fact has no resolvable target; kept in Scribe for review.',
      UnresolvableRelationTargetWarningPrefix: 'Kept legacy relation fact ',
      UnresolvableRelationTargetWarningSuffix: ' in Scribe: missing or unresolvable target.',
      IgnoredOutOfBatchFactPrefix: 'Ignored out-of-batch factId ',
      IgnoredDuplicateFactPrefix: 'Ignored duplicate decision for factId ',
      MalformedDecisionKeptPrefix: 'Malformed decision for factId ',
      OmittedFactKeptPrefix: 'Omitted factId ',
      KeptInScribeInfix: ' on ',
      KeptInScribeSuffix: '; kept in Scribe for review.',
      IgnoredOutOfBatchPairPrefix: 'Ignored out-of-batch pairKey ',
      IgnoredDuplicatePairPrefix: 'Ignored duplicate entry for pairKey ',
      MalformedPairKeptPrefix: 'Malformed or omitted pair ',
      OmittedPairFactPrefix: 'Omitted relation fact ',
      IgnoredUnknownTopLevelKeyPrefix: 'Ignored unsupported top-level key "',
      IgnoredUnknownTopLevelKeySuffix: '" on ',
      PayloadArrayPrefix: 'approvedPayload.',
      PayloadArraySuffix: ' must be an array.',
      NonEmptyStringPrefix: 'Missing or invalid ',
      NonEmptyStringSuffix: '.',
      BooleanFieldPrefix: 'Boolean expected for ',
      InvalidKnowerType: 'Each knower must be a non-empty string or a plain knower object.',
      InvalidKnowersArray: 'knowers must be an array.',
      InvalidSourceFactIdsArray: 'sourceFactIds must be an array of strings.',
      InvalidRetiredFactIdPrefix: 'Invalid retiredFactId (not an active/disputed legacy belonging or relation fact): ',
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
      typeof store.getMaxTurnSeq !== types.Function ||
      typeof store.setCampaignWorldStateLastTurnSeq !== types.Function ||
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
   * @param {string} rawName
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} resolverContext
   * @param {object | null} scribeState
   * @returns {Readonly<{kind: string, ref: string, label: string}>}
   * @throws {TypeError | RangeError}
   */
  static #resolveEntityCanonical(rawName, resolverContext, scribeState) {
    let resolved = WorldStateEntityResolver.resolveEntity(rawName, resolverContext);
    if (resolved.kind === EntityRefKind.Subject) {
      const promoted = WorldStateRoster.resolveSubjectIdToEntityRef(resolved.ref, {
        state: scribeState,
        characters: resolverContext.characters,
        encounterNpcs: resolverContext.encounterNpcs,
        subjects: resolverContext.subjects,
      });
      if (promoted.kind !== EntityRefKind.Subject) {
        resolved = promoted;
      }
    }
    return resolved;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {Readonly<{value: string | null, error: string | null}>}
   */
  static #validateRequiredString(value, fieldName, maxLength) {
    const settings = WorldStateMigrationService.Settings;
    const messages = settings.Messages;
    if (typeof value !== settings.Types.String) {
      return Object.freeze({
        value: null,
        error: `${messages.RequiredStringPrefix}${fieldName}${messages.RequiredStringSuffix}`,
      });
    }
    const trimmed = value.trim();
    if (trimmed.length === settings.Zero) {
      return Object.freeze({
        value: null,
        error: `${messages.RequiredStringPrefix}${fieldName}${messages.RequiredStringSuffix}`,
      });
    }
    if (Array.from(trimmed).length > maxLength) {
      return Object.freeze({
        value: null,
        error: `${messages.RequiredStringPrefix}${fieldName}${messages.MaxLengthInfix}${maxLength}${messages.MaxLengthSuffix}`,
      });
    }
    return Object.freeze({ value: trimmed, error: null });
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {Readonly<{value: string | null, error: string | null}>}
   */
  static #validateOptionalString(value, fieldName, maxLength) {
    const settings = WorldStateMigrationService.Settings;
    const messages = settings.Messages;
    if (value === undefined || value === null) {
      return Object.freeze({ value: null, error: null });
    }
    if (typeof value !== settings.Types.String) {
      return Object.freeze({
        value: null,
        error: `${messages.RequiredStringPrefix}${fieldName}${messages.OptionalStringSuffix}`,
      });
    }
    const trimmed = value.trim();
    if (Array.from(trimmed).length > maxLength) {
      return Object.freeze({
        value: null,
        error: `${messages.RequiredStringPrefix}${fieldName}${messages.MaxLengthInfix}${maxLength}${messages.MaxLengthSuffix}`,
      });
    }
    return Object.freeze({ value: trimmed, error: null });
  }

  /**
   * @param {Record<string, unknown>} objectValue
   * @param {ReadonlyArray<string>} allowedKeys
   * @returns {string | null}
   */
  static #findUnknownKeyError(objectValue, allowedKeys) {
    const messages = WorldStateMigrationService.Settings.Messages;
    for (const key of Object.keys(objectValue)) {
      if (!allowedKeys.includes(key)) {
        return `${messages.UnknownEntryKeyPrefix}${key}${messages.UnknownEntryKeySuffix}`;
      }
    }
    return null;
  }

  /**
   * @param {Record<string, unknown>} entry
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} resolverContext
   * @param {object | null} scribeState
   * @returns {Readonly<{holder: Readonly<{holderKind: string, holderRef: string, holderLabel: string}> | null, error: string | null}>}
   * @throws {TypeError | RangeError}
   */
  static #resolveStructuredHolder(entry, resolverContext, scribeState) {
    const settings = WorldStateMigrationService.Settings;
    const storeSettings = WorldStateStore.Settings;
    const resolverSettings = WorldStateEntityResolver.Settings;
    const types = settings.Types;
    const messages = settings.Messages;

    const rawKind = typeof entry.holderKind === types.String
      ? entry.holderKind.trim().toLowerCase()
      : settings.EmptyText;
    if (!settings.HolderKinds.includes(rawKind)) {
      return Object.freeze({
        holder: null,
        error: `${messages.InvalidHolderKindPrefix}${String(entry.holderKind)}${messages.InvalidHolderKindSuffix}`,
      });
    }

    const holderCheck = WorldStateMigrationService.#validateRequiredString(
      entry.holder,
      settings.FieldNames.ItemHolder,
      storeSettings.MaxLabelLength,
    );
    if (holderCheck.error !== null) {
      return Object.freeze({ holder: null, error: holderCheck.error });
    }
    const cleanHolder = holderCheck.value;
    const lowerHolder = cleanHolder.toLowerCase();

    if (rawKind === ItemHolderKind.Character || rawKind === ItemHolderKind.Npc) {
      if (entry.container !== undefined && entry.container !== null) {
        if (typeof entry.container !== types.String || entry.container.trim().length > settings.Zero) {
          return Object.freeze({ holder: null, error: messages.ContainerForbiddenForNonStorage });
        }
      }
      if (lowerHolder.startsWith(settings.PlacePrefix) || lowerHolder.startsWith(settings.StoragePrefix)) {
        return Object.freeze({
          holder: null,
          error: `${messages.HolderPrefixForbiddenPrefix}${cleanHolder}${messages.HolderPrefixForbiddenSuffix}`,
        });
      }
      const resolvedEntity = WorldStateMigrationService.#resolveEntityCanonical(cleanHolder, resolverContext, scribeState);
      const mappedKind = resolvedEntity.kind === EntityRefKind.Character
        ? ItemHolderKind.Character
        : ItemHolderKind.Npc;
      if (Array.from(resolvedEntity.ref).length > storeSettings.MaxRefLength) {
        return Object.freeze({
          holder: null,
          error: `${messages.HolderRefTooLongPrefix}${storeSettings.MaxRefLength}${messages.MaxLengthSuffix}`,
        });
      }
      if (Array.from(resolvedEntity.label).length > storeSettings.MaxLabelLength) {
        return Object.freeze({
          holder: null,
          error: `${messages.HolderLabelTooLongPrefix}${storeSettings.MaxLabelLength}${messages.MaxLengthSuffix}`,
        });
      }
      return Object.freeze({
        holder: Object.freeze({
          holderKind: mappedKind,
          holderRef: resolvedEntity.ref,
          holderLabel: resolvedEntity.label,
        }),
        error: null,
      });
    }

    if (rawKind === ItemHolderKind.Place) {
      if (entry.container !== undefined && entry.container !== null) {
        if (typeof entry.container !== types.String || entry.container.trim().length > settings.Zero) {
          return Object.freeze({ holder: null, error: messages.ContainerForbiddenForNonStorage });
        }
      }
      const strippedPlace = cleanHolder.replace(settings.LeadingPlacePrefixPattern, settings.EmptyText).trim();
      if (strippedPlace.length === settings.Zero) {
        return Object.freeze({ holder: null, error: messages.PlaceNameEmpty });
      }
      const resolvedPlace = WorldStateEntityResolver.resolveHolder(
        `${settings.PlacePrefix}${strippedPlace}`,
        resolverContext,
      );
      if (Array.from(resolvedPlace.holderRef).length > storeSettings.MaxRefLength) {
        return Object.freeze({
          holder: null,
          error: `${messages.HolderRefTooLongPrefix}${storeSettings.MaxRefLength}${messages.MaxLengthSuffix}`,
        });
      }
      if (Array.from(resolvedPlace.holderLabel).length > storeSettings.MaxLabelLength) {
        return Object.freeze({
          holder: null,
          error: `${messages.HolderLabelTooLongPrefix}${storeSettings.MaxLabelLength}${messages.MaxLengthSuffix}`,
        });
      }
      return Object.freeze({ holder: resolvedPlace, error: null });
    }

    if (
      lowerHolder.startsWith(settings.PlacePrefix) ||
      lowerHolder.startsWith(settings.StoragePrefix) ||
      cleanHolder.includes(settings.Colon)
    ) {
      return Object.freeze({ holder: null, error: messages.StorageOwnerInvalid });
    }
    const containerCheck = WorldStateMigrationService.#validateRequiredString(
      entry.container,
      settings.FieldNames.ItemContainer,
      storeSettings.MaxLabelLength,
    );
    if (containerCheck.error !== null) {
      return Object.freeze({ holder: null, error: containerCheck.error });
    }
    const resolvedOwner = WorldStateMigrationService.#resolveEntityCanonical(cleanHolder, resolverContext, scribeState);
    const containerSlug = WorldStateEntityResolver.normalizeSlug(containerCheck.value);
    const safeContainerSlug = containerSlug.length > settings.Zero
      ? containerSlug
      : resolverSettings.FallbackSlug;
    const holderRef = `${WorldStateEntityResolver.ownerPrefixForEntity(resolvedOwner.kind, resolvedOwner.ref)}${safeContainerSlug}`;
    const holderLabel = `${resolvedOwner.label}${resolverSettings.OpenContainer}${containerCheck.value}${resolverSettings.CloseContainer}`;
    if (Array.from(holderRef).length > storeSettings.MaxRefLength) {
      return Object.freeze({
        holder: null,
        error: `${messages.HolderRefTooLongPrefix}${storeSettings.MaxRefLength}${messages.MaxLengthSuffix}`,
      });
    }
    if (Array.from(holderLabel).length > storeSettings.MaxLabelLength) {
      return Object.freeze({
        holder: null,
        error: `${messages.HolderLabelTooLongPrefix}${storeSettings.MaxLabelLength}${messages.MaxLengthSuffix}`,
      });
    }
    return Object.freeze({
      holder: Object.freeze({
        holderKind: ItemHolderKind.Storage,
        holderRef,
        holderLabel,
      }),
      error: null,
    });
  }

  /**
   * @param {string} rawText
   * @returns {Record<string, unknown> | null}
   * @throws {SyntaxError}
   */
  static #parseJsonObject(rawText) {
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
    return parsed;
  }

  /**
   * @param {{visibility: string, pinned: boolean, disputed: boolean}} meta
   * @returns {string}
   */
  static #formatFactMarkers(meta) {
    const settings = WorldStateMigrationService.Settings;
    const markers = [];
    if (meta.visibility === WorldStateVisibility.Hidden) {
      markers.push(settings.Markers.Hidden);
    }
    if (meta.pinned === true) {
      markers.push(settings.Markers.Pinned);
    }
    if (meta.disputed === true) {
      markers.push(settings.Markers.Disputed);
    }
    return markers.length > settings.Zero
      ? `${settings.Markers.Space}${markers.join(settings.Markers.Space)}`
      : settings.EmptyText;
  }

  /**
   * @param {ReadonlyArray<string>} rawSourceFactIds
   * @param {{facts: ReadonlyArray<object>, factIdSet: ReadonlySet<string>}} pair
   * @param {ReadonlyMap<string, string>} keptMap
   * @param {ReadonlyArray<object>} nonKeptPairFacts
   * @param {ReadonlyMap<string, object>} factMetaById
   * @returns {Readonly<{sourceFactIds: readonly string[], visibility: string, knowers: ReadonlyArray<object>, pinned: boolean}>}
   */
  static #deriveRelationMetadata(rawSourceFactIds, pair, keptMap, nonKeptPairFacts, factMetaById) {
    const settings = WorldStateMigrationService.Settings;
    const sourceFacts = [];
    const seenFactIds = new Set();
    for (const rawId of rawSourceFactIds) {
      if (pair.factIdSet.has(rawId) && !keptMap.has(rawId) && !seenFactIds.has(rawId)) {
        seenFactIds.add(rawId);
        const meta = factMetaById.get(rawId);
        if (meta !== undefined) {
          sourceFacts.push(meta);
        }
      }
    }
    const metadataFacts = sourceFacts.length > settings.Zero ? sourceFacts : nonKeptPairFacts;
    const allHidden =
      metadataFacts.length > settings.Zero &&
      metadataFacts.every((meta) => meta.visibility === WorldStateVisibility.Hidden);
    const visibility = allHidden ? WorldStateVisibility.Hidden : WorldStateVisibility.Public;
    const knowers = [];
    if (allHidden) {
      const seenKnowerKeys = new Set();
      for (const meta of metadataFacts) {
        for (const knower of meta.knowers) {
          const dedupeKey = `${knower.knowerKind}${settings.Colon}${knower.knowerRef}`;
          if (!seenKnowerKeys.has(dedupeKey)) {
            seenKnowerKeys.add(dedupeKey);
            knowers.push(knower);
          }
        }
      }
    }
    const pinned = metadataFacts.some((meta) => meta.pinned === true);
    return Object.freeze({
      sourceFactIds: Object.freeze(sourceFacts.map((meta) => meta.factId)),
      visibility,
      knowers: Object.freeze(knowers),
      pinned,
    });
  }

  /**
   * @param {unknown} rawKnowers
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} resolverContext
   * @param {object | null} scribeState
   * @returns {ReadonlyArray<Readonly<{knowerKind: string, knowerRef: string, knowerLabel: string}>>}
   * @throws {TypeError | RangeError}
   */
  static #normalizeKnowers(rawKnowers, resolverContext, scribeState) {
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
        const resolvedEntity = WorldStateMigrationService.#resolveEntityCanonical(
          trimmedName,
          resolverContext,
          scribeState,
        );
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
   * @param {unknown} rawSourceFactIds
   * @param {ReadonlySet<string>} legacyFactIdSet
   * @returns {readonly string[]}
   * @throws {TypeError | RangeError}
   */
  static #normalizeStrictSourceFactIds(rawSourceFactIds, legacyFactIdSet) {
    const settings = WorldStateMigrationService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    const sourceFactIds = [];
    if (rawSourceFactIds === undefined) {
      return Object.freeze(sourceFactIds);
    }
    if (!Array.isArray(rawSourceFactIds) || rawSourceFactIds.some((factId) => typeof factId !== types.String)) {
      throw new TypeError(messages.InvalidSourceFactIdsArray);
    }
    for (const rawFactId of rawSourceFactIds) {
      const cleanFactId = rawFactId.trim();
      if (!legacyFactIdSet.has(cleanFactId)) {
        throw new RangeError(`${messages.InvalidRetiredFactIdPrefix}${cleanFactId}`);
      }
      if (!sourceFactIds.includes(cleanFactId)) {
        sourceFactIds.push(cleanFactId);
      }
    }
    return Object.freeze(sourceFactIds);
  }

  /**
   * @param {Record<string, unknown>} rawEntry
   * @param {boolean} isFrom
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} resolverContext
   * @param {object | null} scribeState
   * @returns {Readonly<{kind: string, ref: string, label: string}>}
   * @throws {TypeError | RangeError}
   */
  static #resolveEndpoint(rawEntry, isFrom, resolverContext, scribeState) {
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
      return WorldStateMigrationService.#resolveEntityCanonical(rawEntry[textKey], resolverContext, scribeState);
    }
    throw new RangeError(`${messages.NonEmptyStringPrefix}${textKey}${messages.NonEmptyStringSuffix}`);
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
    const subjects = Array.isArray(state.subjects) ? state.subjects : [];
    return Object.freeze({ characters, encounterNpcs, subjects });
  }

  /**
   * @param {((progress: Readonly<{phase: string, batchIndex: number, totalBatches: number, processedFacts: number, totalFacts: number, label: string}>) => void | Promise<void>) | null} onProgress
   * @param {Readonly<{phase: string, batchIndex: number, totalBatches: number, processedFacts: number, totalFacts: number, label: string}>} payload
   * @returns {Promise<void>}
   */
  async #emitProgress(onProgress, payload) {
    if (onProgress !== null) {
      await onProgress(Object.freeze(payload));
    }
  }

  /**
   * @param {() => unknown} operation
   * @returns {unknown}
   * @throws {Error}
   */
  #executeAtomic(operation) {
    if (typeof this.#store.runTransaction === WorldStateMigrationService.Settings.Types.Function) {
      return this.#store.runTransaction(operation);
    }
    return operation();
  }

  /**
   * @param {{campaignId: string, phase: string, batchIndex: number, totalBatches: number, systemPrompt: string, buildUserPrompt: (budget: object, systemTokens: number, modelId: string) => string, requiredArrayKey: string, validateResponse: (parsedJson: Record<string, unknown>) => Readonly<{diagnostics: readonly string[], [key: string]: unknown}>, repairBaseLines: ReadonlyArray<string>, refusalPolicy: string, primaryModel: string, primarySampling: object, logicFallbackModel: string | null, logicFallbackSampling: object, primaryLogContext: object, repairLogContext: object, signal: AbortSignal | null}} batchParams
   * @returns {Promise<Readonly<{diagnostics: readonly string[], [key: string]: unknown}>>}
   * @throws {RangeError | AbortError | Error}
   */
  async #runBatchWithRepair(batchParams) {
    const settings = WorldStateMigrationService.Settings;
    const messages = settings.Messages;
    const {
      campaignId,
      phase,
      batchIndex,
      totalBatches,
      systemPrompt,
      buildUserPrompt,
      requiredArrayKey,
      validateResponse,
      repairBaseLines,
      refusalPolicy,
      primaryModel,
      primarySampling,
      logicFallbackModel,
      logicFallbackSampling,
      primaryLogContext,
      repairLogContext,
      signal,
    } = batchParams;

    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
    const maxTokens = settings.MaxOutputTokens;
    const maxReasoningHeadroom = settings.MaxReasoningHeadroom;
    const batchTag = `${phase}${messages.BatchInfix}${batchIndex}${settings.Slash}${totalBatches}`;

    const routed = await RefusalRouter.run({
      policy: refusalPolicy,
      primaryModel,
      primarySampling,
      fallbackModel: logicFallbackModel,
      fallbackSampling: logicFallbackSampling,
      expectXmlTags: false,
      stage: settings.SpendStage,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const attemptSystemPrompt = ContentGuidance.withLogicRetry(systemPrompt, nonExplicit);
        const contextLength = this.#modelCatalog === null ? null : this.#modelCatalog.contextLength(attemptModel);
        const charsPerToken = RequestBudget.charsPerToken({ store: this.#store, model: attemptModel });
        const attemptBudget = RequestBudget.create({ contextLength, replyReserve: maxTokens, charsPerToken });
        const systemTokens = attemptBudget.estimate(attemptSystemPrompt);
        const userPrompt = buildUserPrompt(attemptBudget, systemTokens, attemptModel);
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
          maxReasoningHeadroom,
          stage: settings.SpendStage,
          campaignId,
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
    if (completion.truncated === true) {
      throw new RangeError(
        `${messages.TruncatedPrefix}${batchTag}${messages.LimitInfix}${maxTokens}${messages.TokensOnInfix}${routed.finalModel}${messages.CloseParenPeriod}`,
      );
    }

    const parsedJson = WorldStateMigrationService.#parseJsonObject(completion.text);
    const initialValidation = parsedJson === null
      ? null
      : validateResponse(parsedJson);
    const needsRepair =
      parsedJson === null ||
      !Array.isArray(parsedJson[requiredArrayKey]) ||
      initialValidation.diagnostics.length > settings.Zero;

    if (!needsRepair) {
      return initialValidation;
    }

    const diagnostics = parsedJson === null
      ? [messages.InvalidJsonDiagnostic]
      : initialValidation.diagnostics;
    const repairInstructions = [
      ...repairBaseLines,
      ...diagnostics
        .slice(settings.Zero, settings.MaxRepairDiagnostics)
        .map((diagnostic) => `${settings.BulletPrefix}${diagnostic}`),
    ];

    const repairResult = await FormatRepair.run({
      client: this.#client,
      model: routed.finalModel,
      systemPrompt: completion.systemPrompt,
      originalUserPrompt: completion.userPrompt,
      invalidOutput: completion.text,
      repairInstructions,
      budget: completion.budget,
      sampling: routed.finalSampling,
      maxTokens,
      maxReasoningHeadroom,
      stage: settings.SpendStage,
      campaignId,
      logContext: repairLogContext,
      signal,
    });
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    if (repairResult.skippedBudget === true) {
      throw new Error(`${messages.RepairBudgetPrefix}${batchTag}${settings.Period}`);
    }
    if (repairResult.completion === null || repairResult.completion.truncated === true) {
      throw new RangeError(
        `${messages.RepairTruncatedPrefix}${batchTag}${messages.LimitInfix}${maxTokens}${messages.TokensOnInfix}${routed.finalModel}${messages.CloseParenPeriod}`,
      );
    }

    const repairedJson = WorldStateMigrationService.#parseJsonObject(repairResult.completion.text);
    if (repairedJson === null || !Array.isArray(repairedJson[requiredArrayKey])) {
      throw new Error(`${messages.InvalidJsonAfterRepairPrefix}${batchTag}${messages.InvalidJsonAfterRepairSuffix}`);
    }
    return validateResponse(repairedJson);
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
   * @param {{signal?: AbortSignal | null, onProgress?: ((progress: Readonly<{phase: string, batchIndex: number, totalBatches: number, processedFacts: number, totalFacts: number, label: string}>) => void | Promise<void>) | null}} [options]
   * @returns {Promise<Readonly<{items: ReadonlyArray<object>, relationships: ReadonlyArray<object>, pacts: ReadonlyArray<object>, retiredFactIds: readonly string[], retiredFactDetails: ReadonlyArray<object>, flaggedDuplicates: ReadonlyArray<object>, keptInScribe: ReadonlyArray<object>, warnings: readonly string[]}>>}
   * @throws {TypeError | RangeError | AbortError | Error}
   */
  async preview(campaignId, options = {}) {
    const settings = WorldStateMigrationService.Settings;
    const storeSettings = WorldStateStore.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    const progressLabels = settings.ProgressLabels;
    const cleanCampaignId = WorldStateMigrationService.#validateCampaignId(campaignId);
    WorldStateMigrationService.#assertPlainOptions(
      options,
      settings.AllowedPreviewOptionKeys,
      settings.Labels.PreviewOptions,
    );
    const { signal = null, onProgress = null } = options;
    AbortError.requireSignal(signal);
    if (onProgress !== null && typeof onProgress !== types.Function) {
      throw new TypeError(messages.OnProgressInvalid);
    }
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const loaded = this.#scribeService.loadState(cleanCampaignId);
    const collected = WorldStateMigrationService.#collectLegacyFacts(loaded.state);
    if (collected.legacyFacts.length === settings.Zero) {
      return Object.freeze({
        items: Object.freeze([]),
        relationships: Object.freeze([]),
        pacts: Object.freeze([]),
        retiredFactIds: Object.freeze([]),
        retiredFactDetails: Object.freeze([]),
        flaggedDuplicates: Object.freeze([]),
        keptInScribe: Object.freeze([]),
        warnings: Object.freeze([]),
      });
    }

    const resolverContext = this.#loadResolverContext(cleanCampaignId, loaded.state);
    const rosterContext = Object.freeze({
      state: loaded.state,
      characters: resolverContext.characters,
      encounterNpcs: resolverContext.encounterNpcs,
      subjects: resolverContext.subjects,
    });

    const factMetaById = new Map();
    for (const fact of collected.legacyFacts) {
      const subjectEntity = WorldStateRoster.resolveSubjectIdToEntityRef(fact.subject, rosterContext);
      let targetEntity = null;
      if (fact.category === settings.RelationCategory) {
        if (typeof fact.target === types.String && fact.target.trim().length > settings.Zero) {
          targetEntity = WorldStateRoster.resolveSubjectIdToEntityRef(fact.target.trim(), rosterContext);
        } else if (typeof fact.targetText === types.String && fact.targetText.trim().length > settings.Zero) {
          targetEntity = WorldStateMigrationService.#resolveEntityCanonical(
            fact.targetText.trim(),
            resolverContext,
            loaded.state,
          );
        }
        if (
          targetEntity !== null &&
          (
            Array.from(targetEntity.ref).length > storeSettings.MaxRefLength ||
            Array.from(targetEntity.label).length > storeSettings.MaxLabelLength ||
            Array.from(subjectEntity.ref).length > storeSettings.MaxRefLength ||
            Array.from(subjectEntity.label).length > storeSettings.MaxLabelLength
          )
        ) {
          targetEntity = null;
        }
      }
      const audience = ScribeKnowledge.audience(loaded.state, fact);
      const isHidden = audience !== ScribeKnowledge.Everyone;
      const visibility = isHidden ? WorldStateVisibility.Hidden : WorldStateVisibility.Public;
      const knowers = [];
      if (isHidden) {
        const seenKnowerKeys = new Set();
        for (const knowerSubjectId of audience) {
          if (typeof knowerSubjectId !== types.String || knowerSubjectId.trim().length === settings.Zero) {
            continue;
          }
          const resolvedKnower = WorldStateRoster.resolveSubjectIdToEntityRef(knowerSubjectId, rosterContext);
          const dedupeKey = `${resolvedKnower.kind}${settings.Colon}${resolvedKnower.ref}`;
          if (!seenKnowerKeys.has(dedupeKey)) {
            seenKnowerKeys.add(dedupeKey);
            knowers.push(Object.freeze({
              knowerKind: resolvedKnower.kind,
              knowerRef: resolvedKnower.ref,
              knowerLabel: resolvedKnower.label,
            }));
          }
        }
      }
      factMetaById.set(
        fact.id,
        Object.freeze({
          factId: fact.id,
          category: fact.category,
          text: fact.text,
          subjectEntity,
          targetEntity,
          visibility,
          knowers: Object.freeze(knowers),
          pinned: fact.pinned === true,
          disputed: fact.status === ScribeReplay.Status.Disputed,
        }),
      );
    }

    const warnings = [];
    const keptInScribe = [];
    const keptFactIds = new Set();
    const normalizedItems = [];
    const normalizedRelationships = [];
    const normalizedPacts = [];
    const normalizedDuplicates = [];
    const normalizedRetiredFactIds = [];
    const retiredFactIdSet = new Set();

    /**
     * @param {string} factId
     * @param {string} reason
     * @returns {void}
     */
    const recordKeptInScribe = (factId, reason) => {
      if (keptFactIds.has(factId) || retiredFactIdSet.has(factId)) {
        return;
      }
      const meta = factMetaById.get(factId);
      if (meta === undefined) {
        return;
      }
      keptFactIds.add(factId);
      keptInScribe.push(Object.freeze({
        factId: meta.factId,
        category: meta.category,
        subjectLabel: meta.subjectEntity.label,
        text: meta.text,
        reason,
      }));
    };

    /**
     * @param {string} factId
     * @returns {void}
     */
    const recordRetiredFact = (factId) => {
      if (retiredFactIdSet.has(factId) || keptFactIds.has(factId)) {
        return;
      }
      if (factMetaById.has(factId)) {
        retiredFactIdSet.add(factId);
        normalizedRetiredFactIds.push(factId);
      }
    };

    const pairGroupsByCanonical = new Map();
    let resolvableRelationCount = settings.Zero;
    for (const relationFact of collected.relations) {
      const meta = factMetaById.get(relationFact.id);
      if (meta.targetEntity === null) {
        recordKeptInScribe(meta.factId, messages.UnresolvableRelationTargetReason);
        warnings.push(
          `${messages.UnresolvableRelationTargetWarningPrefix}${meta.factId}${messages.UnresolvableRelationTargetWarningSuffix}`,
        );
        continue;
      }
      resolvableRelationCount += settings.One;
      const canonicalKey = `${meta.subjectEntity.kind}${settings.Colon}${meta.subjectEntity.ref}${settings.RelationArrow}${meta.targetEntity.kind}${settings.Colon}${meta.targetEntity.ref}`;
      let group = pairGroupsByCanonical.get(canonicalKey);
      if (group === undefined) {
        group = {
          fromEntity: meta.subjectEntity,
          toEntity: meta.targetEntity,
          facts: [],
        };
        pairGroupsByCanonical.set(canonicalKey, group);
      }
      group.facts.push(meta);
    }

    const relationPairs = [];
    let pairNumber = settings.One;
    for (const group of pairGroupsByCanonical.values()) {
      relationPairs.push(Object.freeze({
        pairKey: `${settings.PairKeyPrefix}${pairNumber}`,
        fromEntity: group.fromEntity,
        toEntity: group.toEntity,
        facts: Object.freeze(group.facts),
        factIdSet: new Set(group.facts.map((factMeta) => factMeta.factId)),
      }));
      pairNumber += settings.One;
    }

    const belongingBatches = [];
    for (
      let startIndex = settings.Zero;
      startIndex < collected.belongings.length;
      startIndex += settings.BelongingBatchSize
    ) {
      belongingBatches.push(
        collected.belongings
          .slice(startIndex, startIndex + settings.BelongingBatchSize)
          .map((fact) => factMetaById.get(fact.id)),
      );
    }

    const relationPairBatches = [];
    for (
      let startIndex = settings.Zero;
      startIndex < relationPairs.length;
      startIndex += settings.RelationPairBatchSize
    ) {
      relationPairBatches.push(relationPairs.slice(startIndex, startIndex + settings.RelationPairBatchSize));
    }

    if (belongingBatches.length === settings.Zero && relationPairBatches.length === settings.Zero) {
      return Object.freeze({
        items: Object.freeze([]),
        relationships: Object.freeze([]),
        pacts: Object.freeze([]),
        retiredFactIds: Object.freeze([]),
        retiredFactDetails: Object.freeze([]),
        flaggedDuplicates: Object.freeze([]),
        keptInScribe: Object.freeze(keptInScribe),
        warnings: Object.freeze(warnings),
      });
    }

    if (this.#client === null) {
      throw new Error(messages.ClientRequired);
    }

    const storeSettingsRow = this.#store.getSettings();
    const resolvedSettings = CampaignModelSettings.resolveForCampaign(this.#store, cleanCampaignId, storeSettingsRow);
    const bookPassSlot = CampaignModelSettings.Settings.SlotNames.BookPass;
    const scribeSlot = CampaignModelSettings.Settings.SlotNames.Scribe;
    let primaryModel = settings.EmptyText;
    let primarySampling = resolvedSettings.sampling[bookPassSlot];

    if (this.#modelProvider !== null) {
      const providedModel = await this.#modelProvider({ stage: settings.SpendStage, campaignId: cleanCampaignId });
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

    const rosterLines = WorldStateRoster.buildLines(rosterContext);
    const primaryLogContext = ReplyLog.mergeContext(null, ReplyLogAction.WorldStateMigration, { overrideAction: true });
    const repairLogContext = ReplyLog.mergeContext(null, ReplyLogAction.WorldStateMigrationRepair, { overrideAction: true });

    const totalFacts = collected.belongings.length + resolvableRelationCount;
    let processedFacts = settings.Zero;

    const belongingFactIdSet = new Set(collected.belongings.map((fact) => fact.id));
    const allBelongingIndexEntries = collected.belongings.map((fact) => {
      const meta = factMetaById.get(fact.id);
      const rawMatches = meta.text.toLowerCase().match(settings.KeywordPattern) ?? [];
      return Object.freeze({
        factId: meta.factId,
        subjectKey: `${meta.subjectEntity.kind}${settings.Colon}${meta.subjectEntity.ref}`,
        keywords: new Set(rawMatches),
        line: `${meta.factId}${settings.PipeJoin}${meta.subjectEntity.label}${settings.PipeJoin}${meta.text}`,
      });
    });

    for (
      let batchZeroIndex = settings.Zero;
      batchZeroIndex < belongingBatches.length;
      batchZeroIndex += settings.One
    ) {
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
      const batchFacts = belongingBatches[batchZeroIndex];
      const batchIndex = batchZeroIndex + settings.One;
      const totalBatches = belongingBatches.length;
      const batchTag = `${settings.Phases.Belongings}${messages.BatchInfix}${batchIndex}${settings.Slash}${totalBatches}`;

      await this.#emitProgress(onProgress, {
        phase: settings.Phases.Belongings,
        batchIndex,
        totalBatches,
        processedFacts,
        totalFacts,
        label: `${progressLabels.AnalyzingPrefix}${settings.Phases.Belongings}${progressLabels.BatchOpen}${batchIndex}${progressLabels.BatchOf}${totalBatches}${progressLabels.AnalyzingClose}`,
      });
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

      const batchFactIdSet = new Set(batchFacts.map((meta) => meta.factId));
      const batchSubjectKeys = new Set(
        batchFacts.map((meta) => `${meta.subjectEntity.kind}${settings.Colon}${meta.subjectEntity.ref}`),
      );
      const batchKeywords = new Set();
      for (const meta of batchFacts) {
        const keywordMatches = meta.text.toLowerCase().match(settings.KeywordPattern) ?? [];
        for (const keyword of keywordMatches) {
          batchKeywords.add(keyword);
        }
      }

      const targetBatchHeading = `${settings.Headings.TargetBatchPrefix}${batchFacts.length}${settings.Headings.TargetBatchSuffix}`;
      const targetBatchLines = batchFacts.map((meta) => {
        return `${meta.factId}${settings.PipeJoin}${meta.subjectEntity.label}${settings.PipeJoin}${meta.text}${WorldStateMigrationService.#formatFactMarkers(meta)}`;
      });

      /**
       * @param {ReadonlyArray<string>} indexLines
       * @returns {string}
       */
      const assembleBelongingPrompt = (indexLines) => {
        const sections = [ScribeAnalyzer.section(settings.Headings.Roster, rosterLines)];
        if (indexLines.length > settings.Zero) {
          sections.push(ScribeAnalyzer.section(settings.Headings.AllBelongingsIndex, indexLines));
        }
        sections.push(ScribeAnalyzer.section(targetBatchHeading, targetBatchLines));
        return sections.join(settings.BlankLine);
      };

      /**
       * @param {object} attemptBudget
       * @param {number} systemTokens
       * @param {string} attemptModel
       * @returns {string}
       * @throws {RangeError}
       */
      const buildBelongingUserPrompt = (attemptBudget, systemTokens, attemptModel) => {
        const fullIndexLines = allBelongingIndexEntries.map((entry) => entry.line);
        const fullPrompt = assembleBelongingPrompt(fullIndexLines);
        if (attemptBudget.fits(systemTokens, fullPrompt)) {
          return fullPrompt;
        }
        const emptyIndexPrompt = assembleBelongingPrompt([]);
        if (!attemptBudget.fits(systemTokens, emptyIndexPrompt)) {
          throw new RangeError(`${messages.BudgetExceededPrefix}${attemptModel}${messages.BudgetExceededSuffix}`);
        }
        const sameSubjectLines = [];
        const keywordOverlapLines = [];
        const remainingLines = [];
        for (const entry of allBelongingIndexEntries) {
          if (batchFactIdSet.has(entry.factId) || batchSubjectKeys.has(entry.subjectKey)) {
            sameSubjectLines.push(entry.line);
          } else if ([...entry.keywords].some((keyword) => batchKeywords.has(keyword))) {
            keywordOverlapLines.push(entry.line);
          } else {
            remainingLines.push(entry.line);
          }
        }
        const prioritizedLines = [...sameSubjectLines, ...keywordOverlapLines, ...remainingLines];
        let lowCount = settings.Zero;
        let highCount = prioritizedLines.length;
        while (lowCount < highCount) {
          const midCount = Math.ceil((lowCount + highCount) / settings.HalfDivisor);
          const candidatePrompt = assembleBelongingPrompt(prioritizedLines.slice(settings.Zero, midCount));
          if (attemptBudget.fits(systemTokens, candidatePrompt)) {
            lowCount = midCount;
          } else {
            highCount = midCount - settings.One;
          }
        }
        return assembleBelongingPrompt(prioritizedLines.slice(settings.Zero, lowCount));
      };

      /**
       * @param {Record<string, unknown>} parsedJson
       * @returns {Readonly<{diagnostics: readonly string[], validByFactId: Map<string, object>, outOfBatchIds: readonly string[], duplicateIds: readonly string[], malformedFactIds: ReadonlyMap<string, string>, unknownTopKeys: readonly string[], responseWarnings: readonly string[]}>}
       */
      const validateBelongingBatch = (parsedJson) => {
        const diagnostics = [];
        const unknownTopKeys = [];
        for (const topKey of Object.keys(parsedJson)) {
          if (!settings.AllowedBelongingResponseKeys.includes(topKey)) {
            unknownTopKeys.push(topKey);
            diagnostics.push(`${messages.UnknownTopLevelKeyPrefix}${topKey}`);
          }
        }
        const responseWarnings = [];
        if (parsedJson.warnings !== undefined) {
          if (!Array.isArray(parsedJson.warnings)) {
            diagnostics.push(messages.WarningsArrayInvalid);
          } else {
            for (const rawWarning of parsedJson.warnings) {
              if (typeof rawWarning === types.String && rawWarning.trim().length > settings.Zero) {
                responseWarnings.push(rawWarning.trim());
              } else if (typeof rawWarning !== types.String) {
                diagnostics.push(messages.WarningsArrayInvalid);
              }
            }
          }
        }
        if (!Array.isArray(parsedJson.decisions)) {
          diagnostics.push(messages.MissingDecisionsArray);
          return Object.freeze({
            diagnostics: Object.freeze(diagnostics),
            validByFactId: new Map(),
            outOfBatchIds: Object.freeze([]),
            duplicateIds: Object.freeze([]),
            malformedFactIds: new Map(),
            unknownTopKeys: Object.freeze(unknownTopKeys),
            responseWarnings: Object.freeze(responseWarnings),
          });
        }

        const validByFactId = new Map();
        const seenFactIds = new Set();
        const outOfBatchIds = [];
        const duplicateIds = [];
        const malformedFactIds = new Map();

        for (
          let decisionIndex = settings.Zero;
          decisionIndex < parsedJson.decisions.length;
          decisionIndex += settings.One
        ) {
          const entry = parsedJson.decisions[decisionIndex];
          if (!EncounterConfig.isPlainObject(entry)) {
            diagnostics.push(`${messages.EntryNotObjectPrefix}${decisionIndex}${messages.EntryNotObjectSuffix}`);
            continue;
          }
          const factIdCheck = WorldStateMigrationService.#validateRequiredString(
            entry.factId,
            settings.FieldNames.FactId,
            storeSettings.MaxLabelLength,
          );
          if (factIdCheck.error !== null) {
            diagnostics.push(`${settings.ResponseKeys.Decisions}[${decisionIndex}]: ${factIdCheck.error}`);
            continue;
          }
          const factId = factIdCheck.value;
          if (!batchFactIdSet.has(factId)) {
            outOfBatchIds.push(factId);
            diagnostics.push(`${messages.OutOfBatchFactPrefix}${factId}${messages.OutOfBatchFactSuffix}`);
            continue;
          }
          if (seenFactIds.has(factId)) {
            duplicateIds.push(factId);
            diagnostics.push(`${messages.DuplicateFactPrefix}${factId}${messages.DuplicateFactSuffix}`);
            if (validByFactId.has(factId)) {
              continue;
            }
          } else {
            seenFactIds.add(factId);
          }

          const rawAction = typeof entry.action === types.String
            ? entry.action.trim().toLowerCase()
            : settings.EmptyText;

          if (rawAction === settings.BelongingActions.Migrate) {
            const unknownKeyError = WorldStateMigrationService.#findUnknownKeyError(
              entry,
              settings.AllowedMigrateDecisionKeys,
            );
            if (unknownKeyError !== null) {
              diagnostics.push(`${factId}: ${unknownKeyError}`);
              malformedFactIds.set(factId, unknownKeyError);
              continue;
            }
            const nameCheck = WorldStateMigrationService.#validateRequiredString(
              entry.name,
              settings.FieldNames.ItemName,
              storeSettings.MaxNameLength,
            );
            if (nameCheck.error !== null) {
              diagnostics.push(`${factId}: ${nameCheck.error}`);
              malformedFactIds.set(factId, nameCheck.error);
              continue;
            }
            const quantityCheck = WorldStateMigrationService.#validateOptionalString(
              entry.quantityText,
              settings.FieldNames.ItemQuantityText,
              storeSettings.MaxQuantityLength,
            );
            if (quantityCheck.error !== null) {
              diagnostics.push(`${factId}: ${quantityCheck.error}`);
              malformedFactIds.set(factId, quantityCheck.error);
              continue;
            }
            const descCheck = WorldStateMigrationService.#validateOptionalString(
              entry.description,
              settings.FieldNames.ItemDescription,
              storeSettings.MaxDescriptionLength,
            );
            if (descCheck.error !== null) {
              diagnostics.push(`${factId}: ${descCheck.error}`);
              malformedFactIds.set(factId, descCheck.error);
              continue;
            }
            const holderCheck = WorldStateMigrationService.#resolveStructuredHolder(
              entry,
              resolverContext,
              loaded.state,
            );
            if (holderCheck.error !== null) {
              diagnostics.push(`${factId}: ${holderCheck.error}`);
              malformedFactIds.set(factId, holderCheck.error);
              continue;
            }
            malformedFactIds.delete(factId);
            validByFactId.set(
              factId,
              Object.freeze({
                factId,
                action: settings.BelongingActions.Migrate,
                name: nameCheck.value,
                quantityText: quantityCheck.value ?? settings.EmptyText,
                description: descCheck.value ?? settings.EmptyText,
                holder: holderCheck.holder,
              }),
            );
            continue;
          }

          if (rawAction === settings.BelongingActions.Superseded) {
            const unknownKeyError = WorldStateMigrationService.#findUnknownKeyError(
              entry,
              settings.AllowedSupersededDecisionKeys,
            );
            if (unknownKeyError !== null) {
              diagnostics.push(`${factId}: ${unknownKeyError}`);
              malformedFactIds.set(factId, unknownKeyError);
              continue;
            }
            const reasonCheck = WorldStateMigrationService.#validateRequiredString(
              entry.reason,
              settings.FieldNames.Reason,
              storeSettings.MaxDescriptionLength,
            );
            if (reasonCheck.error !== null) {
              diagnostics.push(`${factId}: ${reasonCheck.error}`);
              malformedFactIds.set(factId, reasonCheck.error);
              continue;
            }
            if (!Array.isArray(entry.supersededBy) || entry.supersededBy.length === settings.Zero) {
              diagnostics.push(`${factId}: ${messages.InvalidSupersededBy}`);
              malformedFactIds.set(factId, messages.InvalidSupersededBy);
              continue;
            }
            const cleanSupersededBy = [];
            let hasInvalidSuperseded = false;
            for (const rawTargetId of entry.supersededBy) {
              if (typeof rawTargetId !== types.String) {
                hasInvalidSuperseded = true;
                break;
              }
              const cleanTargetId = rawTargetId.trim();
              if (!belongingFactIdSet.has(cleanTargetId) || cleanTargetId === factId) {
                hasInvalidSuperseded = true;
                break;
              }
              if (!cleanSupersededBy.includes(cleanTargetId)) {
                cleanSupersededBy.push(cleanTargetId);
              }
            }
            if (hasInvalidSuperseded || cleanSupersededBy.length === settings.Zero) {
              diagnostics.push(`${factId}: ${messages.InvalidSupersededBy}`);
              malformedFactIds.set(factId, messages.InvalidSupersededBy);
              continue;
            }
            malformedFactIds.delete(factId);
            validByFactId.set(
              factId,
              Object.freeze({
                factId,
                action: settings.BelongingActions.Superseded,
                supersededBy: Object.freeze(cleanSupersededBy),
                reason: reasonCheck.value,
              }),
            );
            continue;
          }

          if (rawAction === settings.BelongingActions.KeepInScribe) {
            const unknownKeyError = WorldStateMigrationService.#findUnknownKeyError(
              entry,
              settings.AllowedKeepDecisionKeys,
            );
            if (unknownKeyError !== null) {
              diagnostics.push(`${factId}: ${unknownKeyError}`);
              malformedFactIds.set(factId, unknownKeyError);
              continue;
            }
            const reasonCheck = WorldStateMigrationService.#validateRequiredString(
              entry.reason,
              settings.FieldNames.Reason,
              storeSettings.MaxDescriptionLength,
            );
            if (reasonCheck.error !== null) {
              diagnostics.push(`${factId}: ${reasonCheck.error}`);
              malformedFactIds.set(factId, reasonCheck.error);
              continue;
            }
            malformedFactIds.delete(factId);
            validByFactId.set(
              factId,
              Object.freeze({
                factId,
                action: settings.BelongingActions.KeepInScribe,
                reason: reasonCheck.value,
              }),
            );
            continue;
          }

          const badActionReason = `${messages.InvalidActionPrefix}${String(entry.action)}${messages.InvalidActionSuffix}`;
          diagnostics.push(`${factId}: ${badActionReason}`);
          malformedFactIds.set(factId, badActionReason);
        }

        for (const targetMeta of batchFacts) {
          if (!seenFactIds.has(targetMeta.factId)) {
            diagnostics.push(`${messages.MissingFactPrefix}${targetMeta.factId}${messages.MissingFactSuffix}`);
          }
        }

        return Object.freeze({
          diagnostics: Object.freeze(diagnostics),
          validByFactId,
          outOfBatchIds: Object.freeze(outOfBatchIds),
          duplicateIds: Object.freeze(duplicateIds),
          malformedFactIds,
          unknownTopKeys: Object.freeze(unknownTopKeys),
          responseWarnings: Object.freeze(responseWarnings),
        });
      };

      const batchOutcome = await this.#runBatchWithRepair({
        campaignId: cleanCampaignId,
        phase: settings.Phases.Belongings,
        batchIndex,
        totalBatches,
        systemPrompt: WorldStateMigrationService.BelongingsPrompt,
        buildUserPrompt: buildBelongingUserPrompt,
        requiredArrayKey: settings.ResponseKeys.Decisions,
        validateResponse: validateBelongingBatch,
        repairBaseLines: settings.BelongingRepairLines,
        refusalPolicy,
        primaryModel,
        primarySampling,
        logicFallbackModel,
        logicFallbackSampling,
        primaryLogContext,
        repairLogContext,
        signal,
      });

      for (const responseWarning of batchOutcome.responseWarnings) {
        warnings.push(responseWarning);
      }
      for (const unknownKey of batchOutcome.unknownTopKeys) {
        warnings.push(
          `${messages.IgnoredUnknownTopLevelKeyPrefix}${unknownKey}${messages.IgnoredUnknownTopLevelKeySuffix}${batchTag}${settings.Period}`,
        );
      }
      for (const outId of batchOutcome.outOfBatchIds) {
        warnings.push(`${messages.IgnoredOutOfBatchFactPrefix}${outId}${messages.KeptInScribeInfix}${batchTag}${settings.Period}`);
      }
      for (const dupId of batchOutcome.duplicateIds) {
        warnings.push(`${messages.IgnoredDuplicateFactPrefix}${dupId}${messages.KeptInScribeInfix}${batchTag}${settings.Period}`);
      }

      for (const targetMeta of batchFacts) {
        const decision = batchOutcome.validByFactId.get(targetMeta.factId);
        if (decision === undefined) {
          recordKeptInScribe(targetMeta.factId, messages.NotClassifiedReason);
          if (batchOutcome.malformedFactIds.has(targetMeta.factId)) {
            warnings.push(
              `${messages.MalformedDecisionKeptPrefix}${targetMeta.factId}${messages.KeptInScribeInfix}${batchTag}${messages.KeptInScribeSuffix}`,
            );
          } else {
            warnings.push(
              `${messages.OmittedFactKeptPrefix}${targetMeta.factId}${messages.KeptInScribeInfix}${batchTag}${messages.KeptInScribeSuffix}`,
            );
          }
          continue;
        }
        if (decision.action === settings.BelongingActions.Migrate) {
          normalizedItems.push(Object.freeze({
            name: decision.name,
            description: decision.description,
            quantityText: decision.quantityText,
            holderKind: decision.holder.holderKind,
            holderRef: decision.holder.holderRef,
            holderLabel: decision.holder.holderLabel,
            status: ItemStatus.Active,
            endReason: settings.EmptyText,
            visibility: targetMeta.visibility,
            knowers: targetMeta.knowers,
            pinned: targetMeta.pinned,
            sourceFactIds: Object.freeze([targetMeta.factId]),
          }));
          recordRetiredFact(targetMeta.factId);
        } else if (decision.action === settings.BelongingActions.Superseded) {
          normalizedDuplicates.push(Object.freeze({
            factId: targetMeta.factId,
            supersededBy: decision.supersededBy,
            reason: decision.reason,
          }));
          recordRetiredFact(targetMeta.factId);
        } else {
          recordKeptInScribe(targetMeta.factId, decision.reason);
        }
      }

      processedFacts += batchFacts.length;
      await this.#emitProgress(onProgress, {
        phase: settings.Phases.Belongings,
        batchIndex,
        totalBatches,
        processedFacts,
        totalFacts,
        label: `${progressLabels.CompletedPrefix}${settings.Phases.Belongings}${progressLabels.BatchOpen}${batchIndex}${progressLabels.BatchOf}${totalBatches}${progressLabels.CompletedClose}`,
      });
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
    }

    for (
      let batchZeroIndex = settings.Zero;
      batchZeroIndex < relationPairBatches.length;
      batchZeroIndex += settings.One
    ) {
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
      const batchPairs = relationPairBatches[batchZeroIndex];
      const batchIndex = batchZeroIndex + settings.One;
      const totalBatches = relationPairBatches.length;
      const batchTag = `${settings.Phases.Relations}${messages.BatchInfix}${batchIndex}${settings.Slash}${totalBatches}`;
      const batchFactCount = batchPairs.reduce((sum, pair) => sum + pair.facts.length, settings.Zero);

      await this.#emitProgress(onProgress, {
        phase: settings.Phases.Relations,
        batchIndex,
        totalBatches,
        processedFacts,
        totalFacts,
        label: `${progressLabels.AnalyzingPrefix}${settings.Phases.Relations}${progressLabels.BatchOpen}${batchIndex}${progressLabels.BatchOf}${totalBatches}${progressLabels.AnalyzingClose}`,
      });
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

      const batchPairByKey = new Map();
      const pairBlockLines = [];
      for (const pair of batchPairs) {
        batchPairByKey.set(pair.pairKey, pair);
        pairBlockLines.push(
          `${pair.pairKey}${settings.PipeJoin}${pair.fromEntity.label}${settings.RelationArrow}${pair.toEntity.label}`,
        );
        for (const factMeta of pair.facts) {
          pairBlockLines.push(
            `${settings.Indent}${factMeta.factId}${settings.PipeJoin}${factMeta.text}${WorldStateMigrationService.#formatFactMarkers(factMeta)}`,
          );
        }
      }

      const targetPairsHeading = `${settings.Headings.TargetPairsPrefix}${batchPairs.length}${settings.Headings.TargetPairsSuffix}`;
      const relationUserPrompt = [
        ScribeAnalyzer.section(settings.Headings.Roster, rosterLines),
        ScribeAnalyzer.section(targetPairsHeading, pairBlockLines),
      ].join(settings.BlankLine);

      /**
       * @param {object} attemptBudget
       * @param {number} systemTokens
       * @param {string} attemptModel
       * @returns {string}
       * @throws {RangeError}
       */
      const buildRelationUserPrompt = (attemptBudget, systemTokens, attemptModel) => {
        if (!attemptBudget.fits(systemTokens, relationUserPrompt)) {
          throw new RangeError(`${messages.BudgetExceededPrefix}${attemptModel}${messages.BudgetExceededSuffix}`);
        }
        return relationUserPrompt;
      };

      /**
       * @param {Record<string, unknown>} parsedJson
       * @returns {Readonly<{diagnostics: readonly string[], validByPairKey: Map<string, object>, outOfBatchPairKeys: readonly string[], duplicatePairKeys: readonly string[], unknownTopKeys: readonly string[], responseWarnings: readonly string[]}>}
       */
      const validateRelationBatch = (parsedJson) => {
        const diagnostics = [];
        const unknownTopKeys = [];
        for (const topKey of Object.keys(parsedJson)) {
          if (!settings.AllowedRelationResponseKeys.includes(topKey)) {
            unknownTopKeys.push(topKey);
            diagnostics.push(`${messages.UnknownTopLevelKeyPrefix}${topKey}`);
          }
        }
        const responseWarnings = [];
        if (parsedJson.warnings !== undefined) {
          if (!Array.isArray(parsedJson.warnings)) {
            diagnostics.push(messages.WarningsArrayInvalid);
          } else {
            for (const rawWarning of parsedJson.warnings) {
              if (typeof rawWarning === types.String && rawWarning.trim().length > settings.Zero) {
                responseWarnings.push(rawWarning.trim());
              } else if (typeof rawWarning !== types.String) {
                diagnostics.push(messages.WarningsArrayInvalid);
              }
            }
          }
        }
        if (!Array.isArray(parsedJson.pairs)) {
          diagnostics.push(messages.MissingPairsArray);
          return Object.freeze({
            diagnostics: Object.freeze(diagnostics),
            validByPairKey: new Map(),
            outOfBatchPairKeys: Object.freeze([]),
            duplicatePairKeys: Object.freeze([]),
            unknownTopKeys: Object.freeze(unknownTopKeys),
            responseWarnings: Object.freeze(responseWarnings),
          });
        }

        const validByPairKey = new Map();
        const seenPairKeys = new Set();
        const outOfBatchPairKeys = [];
        const duplicatePairKeys = [];

        for (
          let pairEntryIndex = settings.Zero;
          pairEntryIndex < parsedJson.pairs.length;
          pairEntryIndex += settings.One
        ) {
          const entry = parsedJson.pairs[pairEntryIndex];
          if (!EncounterConfig.isPlainObject(entry)) {
            diagnostics.push(`${messages.EntryNotObjectPrefix}${pairEntryIndex}${messages.EntryNotObjectSuffix}`);
            continue;
          }
          const pairKeyCheck = WorldStateMigrationService.#validateRequiredString(
            entry.pairKey,
            settings.FieldNames.PairKey,
            storeSettings.MaxLabelLength,
          );
          if (pairKeyCheck.error !== null) {
            diagnostics.push(`${settings.ResponseKeys.Pairs}[${pairEntryIndex}]: ${pairKeyCheck.error}`);
            continue;
          }
          const pairKey = pairKeyCheck.value.toUpperCase();
          const targetPair = batchPairByKey.get(pairKey);
          if (targetPair === undefined) {
            outOfBatchPairKeys.push(pairKey);
            diagnostics.push(`${messages.OutOfBatchPairPrefix}${pairKey}${messages.OutOfBatchPairSuffix}`);
            continue;
          }
          if (seenPairKeys.has(pairKey)) {
            duplicatePairKeys.push(pairKey);
            diagnostics.push(`${messages.DuplicatePairPrefix}${pairKey}${messages.DuplicatePairSuffix}`);
            if (validByPairKey.has(pairKey)) {
              continue;
            }
          } else {
            seenPairKeys.add(pairKey);
          }

          const unknownPairKeyError = WorldStateMigrationService.#findUnknownKeyError(
            entry,
            settings.AllowedRelationPairKeys,
          );
          if (unknownPairKeyError !== null) {
            diagnostics.push(`${pairKey}: ${unknownPairKeyError}`);
            continue;
          }

          let cleanStance = null;
          if (entry.stance !== undefined && entry.stance !== null) {
            if (typeof entry.stance !== types.String) {
              diagnostics.push(`${pairKey}: ${messages.InvalidStanceType}`);
              continue;
            }
            const trimmedStance = entry.stance.trim();
            if (Array.from(trimmedStance).length > storeSettings.MaxStanceLength) {
              diagnostics.push(
                `${pairKey}: ${messages.RequiredStringPrefix}${settings.FieldNames.Stance}${messages.MaxLengthInfix}${storeSettings.MaxStanceLength}${messages.MaxLengthSuffix}`,
              );
              continue;
            }
            cleanStance = trimmedStance.length > settings.Zero ? trimmedStance : null;
          }

          const stanceSourceFactIds = [];
          let hasPairError = false;
          if (entry.stanceSourceFactIds !== undefined && entry.stanceSourceFactIds !== null) {
            if (!Array.isArray(entry.stanceSourceFactIds)) {
              diagnostics.push(
                `${pairKey}: ${messages.InvalidFactIdListPrefix}${settings.FieldNames.StanceSourceFactIds}${messages.InvalidFactIdListSuffix}`,
              );
              hasPairError = true;
            } else {
              for (const rawId of entry.stanceSourceFactIds) {
                if (typeof rawId !== types.String || !targetPair.factIdSet.has(rawId.trim())) {
                  diagnostics.push(
                    `${pairKey}: ${messages.InvalidFactIdListPrefix}${settings.FieldNames.StanceSourceFactIds}${messages.InvalidFactIdListSuffix}`,
                  );
                  hasPairError = true;
                  break;
                }
                const cleanId = rawId.trim();
                if (!stanceSourceFactIds.includes(cleanId)) {
                  stanceSourceFactIds.push(cleanId);
                }
              }
            }
          }
          if (hasPairError) {
            continue;
          }

          const parsedPacts = [];
          if (entry.pacts !== undefined && entry.pacts !== null) {
            if (!Array.isArray(entry.pacts)) {
              diagnostics.push(`${pairKey}: ${messages.InvalidPactsArray}`);
              continue;
            }
            for (const rawPact of entry.pacts) {
              if (!EncounterConfig.isPlainObject(rawPact)) {
                diagnostics.push(`${pairKey}: ${messages.InvalidPactsArray}`);
                hasPairError = true;
                break;
              }
              const unknownPactKey = WorldStateMigrationService.#findUnknownKeyError(
                rawPact,
                settings.AllowedRelationPactKeys,
              );
              if (unknownPactKey !== null) {
                diagnostics.push(`${pairKey}: ${unknownPactKey}`);
                hasPairError = true;
                break;
              }
              const summaryCheck = WorldStateMigrationService.#validateRequiredString(
                rawPact.summary,
                settings.FieldNames.PactSummary,
                storeSettings.MaxSummaryLength,
              );
              if (summaryCheck.error !== null) {
                diagnostics.push(`${pairKey}: ${summaryCheck.error}`);
                hasPairError = true;
                break;
              }
              const pactSourceFactIds = [];
              if (rawPact.sourceFactIds !== undefined && rawPact.sourceFactIds !== null) {
                if (!Array.isArray(rawPact.sourceFactIds)) {
                  diagnostics.push(
                    `${pairKey}: ${messages.InvalidFactIdListPrefix}${settings.FieldNames.PactSourceFactIds}${messages.InvalidFactIdListSuffix}`,
                  );
                  hasPairError = true;
                  break;
                }
                for (const rawId of rawPact.sourceFactIds) {
                  if (typeof rawId !== types.String || !targetPair.factIdSet.has(rawId.trim())) {
                    diagnostics.push(
                      `${pairKey}: ${messages.InvalidFactIdListPrefix}${settings.FieldNames.PactSourceFactIds}${messages.InvalidFactIdListSuffix}`,
                    );
                    hasPairError = true;
                    break;
                  }
                  const cleanId = rawId.trim();
                  if (!pactSourceFactIds.includes(cleanId)) {
                    pactSourceFactIds.push(cleanId);
                  }
                }
                if (hasPairError) {
                  break;
                }
              }
              parsedPacts.push(Object.freeze({
                summary: summaryCheck.value,
                sourceFactIds: Object.freeze(pactSourceFactIds),
              }));
            }
          }
          if (hasPairError) {
            continue;
          }

          const parsedKeepList = [];
          const keepIdSet = new Set();
          if (entry.keepInScribe !== undefined && entry.keepInScribe !== null) {
            if (!Array.isArray(entry.keepInScribe)) {
              diagnostics.push(`${pairKey}: ${messages.InvalidKeepInScribeArray}`);
              continue;
            }
            for (const rawKeep of entry.keepInScribe) {
              if (!EncounterConfig.isPlainObject(rawKeep)) {
                diagnostics.push(`${pairKey}: ${messages.InvalidKeepInScribeArray}`);
                hasPairError = true;
                break;
              }
              const unknownKeepKey = WorldStateMigrationService.#findUnknownKeyError(
                rawKeep,
                settings.AllowedRelationKeepKeys,
              );
              if (unknownKeepKey !== null) {
                diagnostics.push(`${pairKey}: ${unknownKeepKey}`);
                hasPairError = true;
                break;
              }
              const keepFactCheck = WorldStateMigrationService.#validateRequiredString(
                rawKeep.factId,
                settings.FieldNames.FactId,
                storeSettings.MaxLabelLength,
              );
              if (keepFactCheck.error !== null || !targetPair.factIdSet.has(keepFactCheck.value)) {
                diagnostics.push(
                  `${pairKey}: ${messages.InvalidFactIdListPrefix}${settings.FieldNames.KeepInScribe}${messages.InvalidFactIdListSuffix}`,
                );
                hasPairError = true;
                break;
              }
              const keepReasonCheck = WorldStateMigrationService.#validateRequiredString(
                rawKeep.reason,
                settings.FieldNames.Reason,
                storeSettings.MaxDescriptionLength,
              );
              if (keepReasonCheck.error !== null) {
                diagnostics.push(`${pairKey}: ${keepReasonCheck.error}`);
                hasPairError = true;
                break;
              }
              if (!keepIdSet.has(keepFactCheck.value)) {
                keepIdSet.add(keepFactCheck.value);
                parsedKeepList.push(Object.freeze({
                  factId: keepFactCheck.value,
                  reason: keepReasonCheck.value,
                }));
              }
            }
          }
          if (hasPairError) {
            continue;
          }

          const coveredIds = new Set();
          if (cleanStance !== null) {
            let stanceBackingCount = settings.Zero;
            for (const id of stanceSourceFactIds) {
              if (keepIdSet.has(id)) {
                diagnostics.push(`${pairKey}: ${messages.FactOverlapPrefix}${id}${messages.FactOverlapSuffix}`);
              } else {
                coveredIds.add(id);
                stanceBackingCount += settings.One;
              }
            }
            if (stanceBackingCount === settings.Zero) {
              diagnostics.push(`${pairKey}: ${messages.UnbackedStanceDiagnostic}`);
            }
          }
          for (let pactIndex = settings.Zero; pactIndex < parsedPacts.length; pactIndex += settings.One) {
            const pact = parsedPacts[pactIndex];
            let pactBackingCount = settings.Zero;
            for (const id of pact.sourceFactIds) {
              if (keepIdSet.has(id)) {
                diagnostics.push(`${pairKey}: ${messages.FactOverlapPrefix}${id}${messages.FactOverlapSuffix}`);
              } else {
                coveredIds.add(id);
                pactBackingCount += settings.One;
              }
            }
            if (pactBackingCount === settings.Zero) {
              diagnostics.push(
                `${pairKey}: ${messages.UnbackedPactPrefix}${pactIndex}${messages.UnbackedPactSuffix}`,
              );
            }
          }
          for (const pairFactMeta of targetPair.facts) {
            if (!keepIdSet.has(pairFactMeta.factId) && !coveredIds.has(pairFactMeta.factId)) {
              diagnostics.push(
                `${messages.UncoveredPairFactPrefix}${pairKey}${messages.UncoveredPairFactInfix}${pairFactMeta.factId}${messages.UncoveredPairFactSuffix}`,
              );
            }
          }

          validByPairKey.set(
            pairKey,
            Object.freeze({
              pairKey,
              stance: cleanStance,
              stanceSourceFactIds: Object.freeze(stanceSourceFactIds),
              pacts: Object.freeze(parsedPacts),
              keepInScribe: Object.freeze(parsedKeepList),
            }),
          );
        }

        for (const targetPair of batchPairs) {
          if (!seenPairKeys.has(targetPair.pairKey)) {
            diagnostics.push(`${messages.MissingPairPrefix}${targetPair.pairKey}${messages.MissingPairSuffix}`);
          }
        }

        return Object.freeze({
          diagnostics: Object.freeze(diagnostics),
          validByPairKey,
          outOfBatchPairKeys: Object.freeze(outOfBatchPairKeys),
          duplicatePairKeys: Object.freeze(duplicatePairKeys),
          unknownTopKeys: Object.freeze(unknownTopKeys),
          responseWarnings: Object.freeze(responseWarnings),
        });
      };

      const pairBatchOutcome = await this.#runBatchWithRepair({
        campaignId: cleanCampaignId,
        phase: settings.Phases.Relations,
        batchIndex,
        totalBatches,
        systemPrompt: WorldStateMigrationService.RelationsPrompt,
        buildUserPrompt: buildRelationUserPrompt,
        requiredArrayKey: settings.ResponseKeys.Pairs,
        validateResponse: validateRelationBatch,
        repairBaseLines: settings.RelationRepairLines,
        refusalPolicy,
        primaryModel,
        primarySampling,
        logicFallbackModel,
        logicFallbackSampling,
        primaryLogContext,
        repairLogContext,
        signal,
      });

      for (const responseWarning of pairBatchOutcome.responseWarnings) {
        warnings.push(responseWarning);
      }
      for (const unknownKey of pairBatchOutcome.unknownTopKeys) {
        warnings.push(
          `${messages.IgnoredUnknownTopLevelKeyPrefix}${unknownKey}${messages.IgnoredUnknownTopLevelKeySuffix}${batchTag}${settings.Period}`,
        );
      }
      for (const outPairKey of pairBatchOutcome.outOfBatchPairKeys) {
        warnings.push(`${messages.IgnoredOutOfBatchPairPrefix}${outPairKey}${messages.KeptInScribeInfix}${batchTag}${settings.Period}`);
      }
      for (const dupPairKey of pairBatchOutcome.duplicatePairKeys) {
        warnings.push(`${messages.IgnoredDuplicatePairPrefix}${dupPairKey}${messages.KeptInScribeInfix}${batchTag}${settings.Period}`);
      }

      for (const targetPair of batchPairs) {
        const pairDecision = pairBatchOutcome.validByPairKey.get(targetPair.pairKey);
        if (pairDecision === undefined) {
          warnings.push(
            `${messages.MalformedPairKeptPrefix}${targetPair.pairKey}${messages.KeptInScribeInfix}${batchTag}${messages.KeptInScribeSuffix}`,
          );
          for (const pairFactMeta of targetPair.facts) {
            recordKeptInScribe(pairFactMeta.factId, messages.NotClassifiedReason);
          }
          continue;
        }

        const keptMap = new Map();
        for (const keepItem of pairDecision.keepInScribe) {
          if (targetPair.factIdSet.has(keepItem.factId) && !keptMap.has(keepItem.factId)) {
            keptMap.set(keepItem.factId, keepItem.reason);
          }
        }
        const nonKeptPairFacts = targetPair.facts.filter((factMeta) => !keptMap.has(factMeta.factId));
        const coveredPairFactIds = new Set();

        if (pairDecision.stance !== null) {
          if (nonKeptPairFacts.length === settings.Zero) {
            warnings.push(
              `${messages.DroppedUnbackedStancePrefix}${targetPair.pairKey}${messages.DroppedUnbackedSuffix}`,
            );
          } else {
            const stanceMeta = WorldStateMigrationService.#deriveRelationMetadata(
              pairDecision.stanceSourceFactIds,
              targetPair,
              keptMap,
              nonKeptPairFacts,
              factMetaById,
            );
            for (const coveredId of stanceMeta.sourceFactIds) {
              coveredPairFactIds.add(coveredId);
            }
            normalizedRelationships.push(Object.freeze({
              fromKind: targetPair.fromEntity.kind,
              fromRef: targetPair.fromEntity.ref,
              fromLabel: targetPair.fromEntity.label,
              toKind: targetPair.toEntity.kind,
              toRef: targetPair.toEntity.ref,
              toLabel: targetPair.toEntity.label,
              stance: pairDecision.stance,
              visibility: stanceMeta.visibility,
              knowers: stanceMeta.knowers,
              pinned: stanceMeta.pinned,
              sourceFactIds: stanceMeta.sourceFactIds,
            }));
          }
        }

        for (const pactDecision of pairDecision.pacts) {
          if (nonKeptPairFacts.length === settings.Zero) {
            warnings.push(
              `${messages.DroppedUnbackedPactPrefix}${targetPair.pairKey}${messages.DroppedUnbackedSuffix}`,
            );
            continue;
          }
          const pactMeta = WorldStateMigrationService.#deriveRelationMetadata(
            pactDecision.sourceFactIds,
            targetPair,
            keptMap,
            nonKeptPairFacts,
            factMetaById,
          );
          for (const coveredId of pactMeta.sourceFactIds) {
            coveredPairFactIds.add(coveredId);
          }
          normalizedPacts.push(Object.freeze({
            fromKind: targetPair.fromEntity.kind,
            fromRef: targetPair.fromEntity.ref,
            fromLabel: targetPair.fromEntity.label,
            toKind: targetPair.toEntity.kind,
            toRef: targetPair.toEntity.ref,
            toLabel: targetPair.toEntity.label,
            summary: pactDecision.summary,
            status: PactStatus.Active,
            endReason: settings.EmptyText,
            visibility: pactMeta.visibility,
            knowers: pactMeta.knowers,
            pinned: pactMeta.pinned,
            sourceFactIds: pactMeta.sourceFactIds,
          }));
        }

        for (const pairFactMeta of targetPair.facts) {
          if (keptMap.has(pairFactMeta.factId)) {
            recordKeptInScribe(pairFactMeta.factId, keptMap.get(pairFactMeta.factId));
          } else if (coveredPairFactIds.has(pairFactMeta.factId)) {
            recordRetiredFact(pairFactMeta.factId);
          } else {
            recordKeptInScribe(pairFactMeta.factId, messages.NotClassifiedReason);
            warnings.push(
              `${messages.OmittedPairFactPrefix}${pairFactMeta.factId}${messages.KeptInScribeInfix}${batchTag}${messages.KeptInScribeSuffix}`,
            );
          }
        }
      }

      processedFacts += batchFactCount;
      await this.#emitProgress(onProgress, {
        phase: settings.Phases.Relations,
        batchIndex,
        totalBatches,
        processedFacts,
        totalFacts,
        label: `${progressLabels.CompletedPrefix}${settings.Phases.Relations}${progressLabels.BatchOpen}${batchIndex}${progressLabels.BatchOf}${totalBatches}${progressLabels.CompletedClose}`,
      });
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
    }

    const retiredFactDetails = normalizedRetiredFactIds.map((factId) => {
      const meta = factMetaById.get(factId);
      return Object.freeze({
        factId: meta.factId,
        category: meta.category,
        subjectLabel: meta.subjectEntity.label,
        text: meta.text,
      });
    });

    return Object.freeze({
      items: Object.freeze(normalizedItems),
      relationships: Object.freeze(normalizedRelationships),
      pacts: Object.freeze(normalizedPacts),
      retiredFactIds: Object.freeze(normalizedRetiredFactIds),
      retiredFactDetails: Object.freeze(retiredFactDetails),
      flaggedDuplicates: Object.freeze(normalizedDuplicates),
      keptInScribe: Object.freeze(keptInScribe),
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
    const storeSettings = WorldStateStore.Settings;
    const resolverSettings = WorldStateEntityResolver.Settings;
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

    const validatedItems = approvedPayload.items.map((rawEntry) => {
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
      if (rawEntry.holderRef !== undefined || rawEntry.holderLabel !== undefined) {
        ItemHolderKind.label(rawEntry.holderKind);
        if (typeof rawEntry.holderRef !== types.String || rawEntry.holderRef.trim().length === settings.Zero) {
          throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.ItemHolderRef}${messages.NonEmptyStringSuffix}`);
        }
        if (typeof rawEntry.holderLabel !== types.String || rawEntry.holderLabel.trim().length === settings.Zero) {
          throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.ItemHolderLabel}${messages.NonEmptyStringSuffix}`);
        }
        resolvedHolder = Object.freeze({
          holderKind: rawEntry.holderKind,
          holderRef: rawEntry.holderRef.trim(),
          holderLabel: rawEntry.holderLabel.trim(),
        });
      } else if (rawEntry.holderKind !== undefined) {
        const structuredCheck = WorldStateMigrationService.#resolveStructuredHolder(
          rawEntry,
          resolverContext,
          loaded.state,
        );
        if (structuredCheck.error !== null) {
          throw new RangeError(structuredCheck.error);
        }
        resolvedHolder = structuredCheck.holder;
      } else if (typeof rawEntry.holder === types.String && rawEntry.holder.trim().length > settings.Zero) {
        const trimmedHolder = rawEntry.holder.trim();
        const lowerHolder = trimmedHolder.toLowerCase();
        if (lowerHolder.startsWith(settings.PlacePrefix)) {
          resolvedHolder = WorldStateEntityResolver.resolveHolder(trimmedHolder, resolverContext);
        } else if (lowerHolder.startsWith(settings.StoragePrefix)) {
          const remainder = trimmedHolder.slice(settings.StoragePrefix.length).trim();
          const separatorIndex = remainder.indexOf(settings.Colon);
          if (separatorIndex <= settings.Zero) {
            throw new RangeError(messages.StorageFormatInvalid);
          }
          const rawOwner = remainder.slice(settings.Zero, separatorIndex).trim();
          const containerName = remainder.slice(separatorIndex + settings.One).trim();
          if (rawOwner.length === settings.Zero || containerName.length === settings.Zero) {
            throw new RangeError(messages.StorageFormatInvalid);
          }
          const resolvedOwner = WorldStateMigrationService.#resolveEntityCanonical(
            rawOwner,
            resolverContext,
            loaded.state,
          );
          const containerSlug = WorldStateEntityResolver.normalizeSlug(containerName);
          const safeContainerSlug = containerSlug.length > settings.Zero
            ? containerSlug
            : resolverSettings.FallbackSlug;
          const holderRef = `${WorldStateEntityResolver.ownerPrefixForEntity(resolvedOwner.kind, resolvedOwner.ref)}${safeContainerSlug}`;
          const holderLabel = `${resolvedOwner.label}${resolverSettings.OpenContainer}${containerName}${resolverSettings.CloseContainer}`;
          if (Array.from(holderRef).length > storeSettings.MaxRefLength) {
            throw new RangeError(`${messages.HolderRefTooLongPrefix}${storeSettings.MaxRefLength}${messages.MaxLengthSuffix}`);
          }
          if (Array.from(holderLabel).length > storeSettings.MaxLabelLength) {
            throw new RangeError(`${messages.HolderLabelTooLongPrefix}${storeSettings.MaxLabelLength}${messages.MaxLengthSuffix}`);
          }
          resolvedHolder = Object.freeze({
            holderKind: ItemHolderKind.Storage,
            holderRef,
            holderLabel,
          });
        } else {
          const resolvedEntity = WorldStateMigrationService.#resolveEntityCanonical(
            trimmedHolder,
            resolverContext,
            loaded.state,
          );
          let holderKind = ItemHolderKind.Npc;
          if (resolvedEntity.kind === EntityRefKind.Character) {
            holderKind = ItemHolderKind.Character;
          } else if (resolvedEntity.kind === EntityRefKind.Subject) {
            const matchedSubject = resolverContext.subjects.find(
              (subject) =>
                subject !== null &&
                typeof subject === types.Object &&
                typeof subject.id === types.String &&
                subject.id.trim() === resolvedEntity.ref,
            );
            if (
              matchedSubject !== undefined &&
              typeof matchedSubject.kind === types.String &&
              matchedSubject.kind.trim().toLowerCase() === settings.PlaceSubjectKind
            ) {
              holderKind = ItemHolderKind.Place;
            }
          }
          resolvedHolder = Object.freeze({
            holderKind,
            holderRef: resolvedEntity.ref,
            holderLabel: resolvedEntity.label,
          });
        }
      } else {
        throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.ItemHolder}${messages.NonEmptyStringSuffix}`);
      }

      const status = rawEntry.status === undefined ? ItemStatus.Active : rawEntry.status;
      ItemStatus.label(status);
      const endReason = rawEntry.endReason === undefined ? settings.EmptyText : rawEntry.endReason;
      if (typeof endReason !== types.String) {
        throw new TypeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.EndReason}${messages.NonEmptyStringSuffix}`);
      }
      const visibility = rawEntry.visibility === undefined ? WorldStateVisibility.Public : rawEntry.visibility;
      WorldStateVisibility.label(visibility);
      const pinned = rawEntry.pinned === undefined ? false : rawEntry.pinned;
      if (typeof pinned !== types.Boolean) {
        throw new TypeError(`${messages.BooleanFieldPrefix}${settings.FieldNames.Pinned}${messages.NonEmptyStringSuffix}`);
      }
      const knowers = WorldStateMigrationService.#normalizeKnowers(rawEntry.knowers, resolverContext, loaded.state);
      const sourceFactIds = WorldStateMigrationService.#normalizeStrictSourceFactIds(
        rawEntry.sourceFactIds,
        collected.legacyFactIdSet,
      );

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
        sourceFactIds,
      });
    });

    const validatedRelationships = approvedPayload.relationships.map((rawEntry) => {
      WorldStateMigrationService.#assertPlainOptions(
        rawEntry,
        settings.AllowedRelationshipKeys,
        settings.Labels.RelationshipEntry,
      );
      const fromEntity = WorldStateMigrationService.#resolveEndpoint(rawEntry, true, resolverContext, loaded.state);
      const toEntity = WorldStateMigrationService.#resolveEndpoint(rawEntry, false, resolverContext, loaded.state);
      if (typeof rawEntry.stance !== types.String || rawEntry.stance.trim().length === settings.Zero) {
        throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.Stance}${messages.NonEmptyStringSuffix}`);
      }
      const visibility = rawEntry.visibility === undefined ? WorldStateVisibility.Public : rawEntry.visibility;
      WorldStateVisibility.label(visibility);
      const pinned = rawEntry.pinned === undefined ? false : rawEntry.pinned;
      if (typeof pinned !== types.Boolean) {
        throw new TypeError(`${messages.BooleanFieldPrefix}${settings.FieldNames.Pinned}${messages.NonEmptyStringSuffix}`);
      }
      const knowers = WorldStateMigrationService.#normalizeKnowers(rawEntry.knowers, resolverContext, loaded.state);
      const sourceFactIds = WorldStateMigrationService.#normalizeStrictSourceFactIds(
        rawEntry.sourceFactIds,
        collected.legacyFactIdSet,
      );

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
        sourceFactIds,
      });
    });

    const validatedPacts = approvedPayload.pacts.map((rawEntry) => {
      WorldStateMigrationService.#assertPlainOptions(
        rawEntry,
        settings.AllowedPactKeys,
        settings.Labels.PactEntry,
      );
      const fromEntity = WorldStateMigrationService.#resolveEndpoint(rawEntry, true, resolverContext, loaded.state);
      const toEntity = WorldStateMigrationService.#resolveEndpoint(rawEntry, false, resolverContext, loaded.state);
      if (typeof rawEntry.summary !== types.String || rawEntry.summary.trim().length === settings.Zero) {
        throw new RangeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.PactSummary}${messages.NonEmptyStringSuffix}`);
      }
      const status = rawEntry.status === undefined ? PactStatus.Active : rawEntry.status;
      PactStatus.label(status);
      const endReason = rawEntry.endReason === undefined ? settings.EmptyText : rawEntry.endReason;
      if (typeof endReason !== types.String) {
        throw new TypeError(`${messages.NonEmptyStringPrefix}${settings.FieldNames.EndReason}${messages.NonEmptyStringSuffix}`);
      }
      const visibility = rawEntry.visibility === undefined ? WorldStateVisibility.Public : rawEntry.visibility;
      WorldStateVisibility.label(visibility);
      const pinned = rawEntry.pinned === undefined ? false : rawEntry.pinned;
      if (typeof pinned !== types.Boolean) {
        throw new TypeError(`${messages.BooleanFieldPrefix}${settings.FieldNames.Pinned}${messages.NonEmptyStringSuffix}`);
      }
      const knowers = WorldStateMigrationService.#normalizeKnowers(rawEntry.knowers, resolverContext, loaded.state);
      const sourceFactIds = WorldStateMigrationService.#normalizeStrictSourceFactIds(
        rawEntry.sourceFactIds,
        collected.legacyFactIdSet,
      );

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
        sourceFactIds,
      });
    });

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
    return this.#executeAtomic(() => {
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
        const stateView = ScribeLogCore.view(loaded.state);
        const counters = { nextFact: workingLog.nextFact, nextSubject: workingLog.nextSubject };
        const retireOps = [];
        for (const factId of uniqueRetiredFactIds) {
          const outcome = { counters, stored: null };
          const rulingError = ScribeLogCore.Rulers.RetireMigratedFact(
            { type: ScribeLogCore.Ruling.RetireMigratedFact, fact: factId },
            stateView,
            outcome,
          );
          if (rulingError !== null || outcome.stored === null) {
            throw new RangeError(`${messages.InvalidRetiredFactIdPrefix}${factId}`);
          }
          retireOps.push(outcome.stored);
        }
        ScribeLogCore.fileBatch(workingLog, retireOps);
        const order = loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq }));
        const fingerprints = new Map(loaded.messages.map((message) => [message.id, message.fingerprint]));
        const domainSources = {
          characters: resolverContext.characters,
          encounterNpcs: resolverContext.encounterNpcs,
        };
        ScribeReplay.run(
          workingLog,
          order,
          null,
          fingerprints,
          null,
          null,
          loaded.messages,
          domainSources,
        );
        this.#store.saveScribeBook(cleanCampaignId, {
          bookJson: JSON.stringify(workingLog),
          lastTurnSeq: loaded.lastTurnSeq,
          dirty: loaded.dirty,
        });
      }

      this.#store.worldState.clearTurnSnapshots(cleanCampaignId);
      this.#store.setCampaignWorldStateMigratedAt(cleanCampaignId, nowIso);
      this.#store.setCampaignWorldStateLastTurnSeq(cleanCampaignId, this.#store.getMaxTurnSeq(cleanCampaignId));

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
    return this.#executeAtomic(() => {
      this.#store.worldState.clearTurnSnapshots(cleanCampaignId);
      this.#store.setCampaignWorldStateMigratedAt(cleanCampaignId, nowIso);
      this.#store.setCampaignWorldStateLastTurnSeq(cleanCampaignId, this.#store.getMaxTurnSeq(cleanCampaignId));
      return Object.freeze({
        dismissed: true,
        worldStateMigratedAt: nowIso,
      });
    });
  }

  static {
    Object.freeze(this);
  }
}
