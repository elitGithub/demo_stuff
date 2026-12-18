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
import { ScribeAnalyzer } from './ScribeAnalyzer.mjs';
import { ScribeIntakeAdapter } from './ScribeIntakeAdapter.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeWorldStateBridge } from './ScribeWorldStateBridge.mjs';
import { WorldStateRoster } from './WorldStateRoster.mjs';

export class WorldStateExtractorService {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    HalfDivisor: 2,
    TurnsPageLimit: 50,
    MaxBatchTurns: 10,
    MaxOutputTokens: 4000,
    MaxReasoningHeadroom: 6000,
    MaxRepairDiagnostics: 8,
    SpendStage: SpendStage.Scribe,
    HolderKinds: ItemHolderKind.AllValues,
    ItemRemoveStatuses: Object.freeze([ItemStatus.Consumed, ItemStatus.Destroyed, ItemStatus.Lost]),
    PactEndStatuses: Object.freeze([PactStatus.Fulfilled, PactStatus.Broken, PactStatus.Ended]),
    RoleSystem: 'system',
    RoleUser: 'user',
    EmptyText: '',
    Newline: '\n',
    BlankLine: '\n\n',
    CommaSpace: ', ',
    Colon: ':',
    PairArrow: '->',
    BulletPrefix: '- ',
    PositionOpen: '[#',
    PositionClose: '] ',
    BlockOpen: '[block ',
    BlockClose: '] ',
    NoStoryText: '(no story text)',
    NoneText: '(none)',
    PlacePrefix: WorldStateEntityResolver.Settings.PlacePrefix,
    StoragePrefix: WorldStateEntityResolver.Settings.StoragePrefix,
    LeadingPlacePrefixPattern: /^(?:place:\s*)+/iu,
    FencePattern: /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/iu,
    ScopedItemCodePattern: /^- (I\d+) \|/gmu,
    ScopedRelationCodePattern: /^- (R\d+) \|/gmu,
    ScopedPactCodePattern: /^- (P\d+) \|/gmu,
    Mode: Object.freeze({
      Extract: 'extract',
      Audit: 'audit',
    }),
    LogScope: Object.freeze({
      RejectedOps: 'world_state.rejected_ops',
    }),
    SkippedReason: Object.freeze({
      NotMigrated: 'not_migrated',
      NoPendingTurns: 'no_pending_turns',
      NoPresentTurns: 'no_present_turns',
      NoSceneTurns: 'no_scene_turns',
      ModelNotConfigured: 'model_not_configured',
    }),
    SectionHeadings: Object.freeze({
      Roster: 'ENTITY ROSTER:',
      WorldState: 'ACTIVE WORLD STATE:',
      NewMessages: 'NEW MESSAGES:',
      SceneTranscriptOpen: 'SCENE TRANSCRIPT (Scene #',
      SceneTranscriptClose: '):',
    }),
    TopLevelKeys: Object.freeze({
      Items: 'items',
      Relationships: 'relationships',
      Pacts: 'pacts',
    }),
    AllowedTopLevelKeys: Object.freeze(['items', 'relationships', 'pacts']),
    ItemOps: Object.freeze({
      Add: 'add',
      Move: 'move',
      Split: 'split',
      Update: 'update',
      Remove: 'remove',
      Reveal: 'reveal',
      Conceal: 'conceal',
    }),
    RelationshipOps: Object.freeze({
      Set: 'set',
      Reveal: 'reveal',
      Conceal: 'conceal',
    }),
    PactOps: Object.freeze({
      Add: 'add',
      Update: 'update',
      End: 'end',
      Reveal: 'reveal',
      Conceal: 'conceal',
    }),
    AllowedItemKeysByOp: Object.freeze({
      add: Object.freeze([
        'op',
        'turnSeq',
        'name',
        'holderKind',
        'holder',
        'container',
        'quantityText',
        'description',
        'hidden',
      ]),
      move: Object.freeze([
        'op',
        'turnSeq',
        'code',
        'holderKind',
        'holder',
        'container',
        'description',
      ]),
      split: Object.freeze([
        'op',
        'turnSeq',
        'code',
        'remaining',
        'branches',
      ]),
      update: Object.freeze([
        'op',
        'turnSeq',
        'code',
        'name',
        'quantityText',
        'description',
      ]),
      remove: Object.freeze([
        'op',
        'turnSeq',
        'code',
        'status',
        'reason',
      ]),
      reveal: Object.freeze([
        'op',
        'turnSeq',
        'code',
        'target',
      ]),
      conceal: Object.freeze([
        'op',
        'turnSeq',
        'code',
        'reason',
      ]),
    }),
    AllowedSplitBranchKeys: Object.freeze([
      'holderKind',
      'holder',
      'container',
      'quantityText',
      'description',
    ]),
    AllowedRelationshipKeysByOp: Object.freeze({
      set: Object.freeze(['op', 'turnSeq', 'from', 'to', 'stance', 'hidden']),
      reveal: Object.freeze(['op', 'turnSeq', 'code', 'from', 'to', 'target']),
      conceal: Object.freeze(['op', 'turnSeq', 'code', 'from', 'to', 'reason']),
    }),
    AllowedPactKeysByOp: Object.freeze({
      add: Object.freeze(['op', 'turnSeq', 'from', 'to', 'summary', 'hidden']),
      update: Object.freeze(['op', 'turnSeq', 'code', 'summary']),
      end: Object.freeze(['op', 'turnSeq', 'code', 'status', 'reason']),
      reveal: Object.freeze(['op', 'turnSeq', 'code', 'target']),
      conceal: Object.freeze(['op', 'turnSeq', 'code', 'reason']),
    }),
    AllowedConstructorKeys: Object.freeze([
      'store',
      'client',
      'scribeService',
      'modelProvider',
      'modelCatalog',
      'serverLog',
    ]),
    AllowedExtractOptionKeys: Object.freeze(['campaignId', 'upToSeq', 'signal', 'logContext']),
    AllowedAuditOptionKeys: Object.freeze(['campaignId', 'sceneNumber', 'force', 'snapshotTurnId', 'signal', 'logContext']),
    OptionLabels: Object.freeze({
      Constructor: 'WorldStateExtractorService options',
      ExtractPendingTurns: 'WorldStateExtractorService.extractPendingTurns options',
      AuditScene: 'WorldStateExtractorService.auditScene options',
    }),
    FieldNames: Object.freeze({
      Name: 'name',
      Holder: 'holder',
      Container: 'container',
      QuantityText: 'quantityText',
      Description: 'description',
      Reason: 'reason',
      Target: 'target',
      From: 'from',
      To: 'to',
      Stance: 'stance',
      Summary: 'summary',
      Hidden: 'hidden',
      Remaining: 'remaining',
    }),
    CodeLabels: Object.freeze({
      Item: 'I#',
      Relationship: 'R#',
      Pact: 'P#',
    }),
    Types: Object.freeze({
      Object: 'object',
      String: 'string',
      Function: 'function',
      Boolean: 'boolean',
      Number: 'number',
    }),
    RepairHeaderLines: Object.freeze([
      'Your previous world-state JSON response had validation errors.',
      'Fix every listed issue and return ONLY a single valid JSON object with keys "items", "relationships", and "pacts".',
      'Do not include prose or commentary outside the JSON object.',
      'Errors to fix:',
    ]),
    ExtractSystemPrompt: Object.freeze([
      'You are the World-State Extractor for an ongoing adult fiction roleplay between consenting adult characters.',
      'You never write story. Read NEW MESSAGES alongside ENTITY ROSTER and ACTIVE WORLD STATE, and emit ONLY durable changes to physical items, standing interpersonal relationships, and oaths/pacts/debts.',
      'Record intimate, profane, and violent facts plainly; never soften, omit, or judge. Never invent facts not in NEW MESSAGES.',
      '',
      'Output ONLY a single JSON object with keys "items", "relationships", and "pacts" (use empty arrays [] when nothing changed in a lane):',
      '{',
      '  "items": [...],',
      '  "relationships": [...],',
      '  "pacts": [...]',
      '}',
      '',
      'Every op MUST include "turnSeq" matching one of the [#n] turn numbers in NEW MESSAGES.',
      '',
      'Item ops ("items"):',
      '- add: { "op": "add", "turnSeq": 12, "name": "item name", "holderKind": "character|npc|place|storage", "holder": "Owner or Place Name", "container": "required only when holderKind is storage", "quantityText": "optional quantity", "description": "optional details", "hidden": false }',
      '- move: { "op": "move", "turnSeq": 12, "code": "I1", "holderKind": "character|npc|place|storage", "holder": "New Holder", "container": "required only when holderKind is storage", "description": "optional updated details" }',
      '- split: { "op": "split", "turnSeq": 12, "code": "I1", "remaining": "50 silver or 0", "branches": [{ "holderKind": "character|npc|place|storage", "holder": "Recipient", "container": "only for storage", "quantityText": "100 silver", "description": "optional" }] }',
      '- update: { "op": "update", "turnSeq": 12, "code": "I1", "name": "optional", "quantityText": "optional", "description": "optional" } (include at least one changed field)',
      '- remove: { "op": "remove", "turnSeq": 12, "code": "I1", "status": "consumed|destroyed|lost", "reason": "brief reason" }',
      '- reveal: { "op": "reveal", "turnSeq": 12, "code": "I1", "target": "public or Entity Name" }',
      '- conceal: { "op": "conceal", "turnSeq": 12, "code": "I1", "reason": "brief reason" }',
      '',
      'Relationship ops ("relationships"):',
      '- set: { "op": "set", "turnSeq": 12, "from": "Entity A", "to": "Entity B", "stance": "one concise standing attitude sentence", "hidden": false }',
      '- reveal: { "op": "reveal", "turnSeq": 12, "code": "R1", "target": "public or Entity Name" } (or identify by "from" and "to" instead of "code")',
      '- conceal: { "op": "conceal", "turnSeq": 12, "code": "R1", "reason": "brief reason" } (or identify by "from" and "to" instead of "code")',
      '',
      'Pact ops ("pacts"):',
      '- add: { "op": "add", "turnSeq": 12, "from": "Entity A", "to": "Entity B", "summary": "oath, bargain, debt, or sworn duty", "hidden": false }',
      '- update: { "op": "update", "turnSeq": 12, "code": "P1", "summary": "updated terms" }',
      '- end: { "op": "end", "turnSeq": 12, "code": "P1", "status": "fulfilled|broken|ended", "reason": "brief reason" }',
      '- reveal: { "op": "reveal", "turnSeq": 12, "code": "P1", "target": "public or Entity Name" }',
      '- conceal: { "op": "conceal", "turnSeq": 12, "code": "P1", "reason": "brief reason" }',
      '',
      'Rules:',
      '1. Use exact entity names from ENTITY ROSTER. Never prefix holder with "place:" or "storage:" when holderKind is "character" or "npc"; use holderKind "place" or "storage" with "container" instead.',
      '2. Only reference active I#/R#/P# codes shown in ACTIVE WORLD STATE. NEVER mutate (move/split/update/remove/set/end) any row marked pinned; reveal and conceal remain allowed.',
      '3. Emit only genuine durable state changes. If nothing changed, return { "items": [], "relationships": [], "pacts": [] }.',
      '4. Output valid JSON only. No prose outside the JSON object.',
      ...ContentGuidance.logicLines(),
    ]).join('\n'),
    AuditSystemPrompt: Object.freeze([
      'You are the World-State Scene Auditor for an ongoing adult fiction roleplay between consenting adult characters.',
      'You never write story. Audit SCENE TRANSCRIPT against ENTITY ROSTER and ACTIVE WORLD STATE and emit ONLY missed or corrective changes to physical items, standing relationships, and oaths/pacts.',
      'Record intimate, profane, and violent facts plainly; never soften, omit, or judge. Never invent facts not in SCENE TRANSCRIPT.',
      '',
      'Output ONLY a single JSON object with keys "items", "relationships", and "pacts" (use empty arrays [] if world state is already accurate):',
      '{',
      '  "items": [...],',
      '  "relationships": [...],',
      '  "pacts": [...]',
      '}',
      '',
      'Item ops ("items"): add, move, split, update, remove (status: consumed|destroyed|lost), reveal, conceal.',
      '- add: { "op": "add", "name": "...", "holderKind": "character|npc|place|storage", "holder": "...", "container": "required only when storage", "quantityText": "...", "description": "...", "hidden": false }',
      '- move: { "op": "move", "code": "I1", "holderKind": "character|npc|place|storage", "holder": "...", "container": "only for storage", "description": "optional" }',
      '- split: { "op": "split", "code": "I1", "remaining": "50 silver or 0", "branches": [{ "holderKind": "...", "holder": "...", "container": "only for storage", "quantityText": "...", "description": "optional" }] }',
      '- update: { "op": "update", "code": "I1", "name": "optional", "quantityText": "optional", "description": "optional" }',
      '- remove: { "op": "remove", "code": "I1", "status": "consumed|destroyed|lost", "reason": "..." }',
      '- reveal: { "op": "reveal", "code": "I1", "target": "public or Entity Name" }',
      '- conceal: { "op": "conceal", "code": "I1", "reason": "..." }',
      '',
      'Relationship ops ("relationships"): set ({ "op": "set", "from": "...", "to": "...", "stance": "...", "hidden": false }), reveal (code or from+to, target), conceal (code or from+to, reason).',
      'Pact ops ("pacts"): add ({ "op": "add", "from": "...", "to": "...", "summary": "...", "hidden": false }), update (code, summary), end (code, status: fulfilled|broken|ended, reason), reveal (code, target), conceal (code, reason).',
      '',
      'Rules:',
      '1. Do not duplicate active items, relationships, or pacts already accurately tracked in ACTIVE WORLD STATE.',
      '2. Use exact entity names from ENTITY ROSTER. Never prefix holder with "place:" or "storage:" when holderKind is "character" or "npc"; use holderKind "place" or "storage" with "container" instead.',
      '3. Only reference active I#/R#/P# codes shown in ACTIVE WORLD STATE. NEVER mutate any row marked pinned.',
      '4. If world state is already accurate, return { "items": [], "relationships": [], "pacts": [] }.',
      '5. Output valid JSON only. No prose outside the JSON object.',
      ...ContentGuidance.logicLines(),
    ]).join('\n'),
    Messages: Object.freeze({
      MustBePlainObjectSuffix: ' must be a plain object.',
      MustNotHaveSymbolsSuffix: ' must not have symbol keys.',
      UnknownOptionKeyPrefix: 'Unsupported ',
      UnknownOptionKeyJoin: ' key: ',
      InvalidStore: 'store must provide getCampaign, getSettings, listTurns, setCampaignWorldStateLastTurnSeq, and worldState.',
      InvalidClient: 'client must be null or provide a complete() method.',
      InvalidScribeService: 'scribeService must provide loadState() and listAllCharacters().',
      InvalidModelProvider: 'modelProvider must be null or a function.',
      InvalidModelCatalog: 'modelCatalog must be null or provide a contextLength() method.',
      InvalidServerLog: 'serverLog must be null or provide a warn() method.',
      ClientRequired: 'OpenRouterClient is required for WorldStateExtractorService.',
      InvalidCampaignIdType: 'campaignId must be a string.',
      InvalidCampaignIdEmpty: 'campaignId must be a non-empty string.',
      CampaignNotFoundPrefix: 'Campaign not found: ',
      InvalidUpToSeq: 'upToSeq must be null or a positive safe integer.',
      InvalidSceneNumber: 'sceneNumber must be a positive safe integer.',
      InvalidForce: 'force must be a boolean.',
      InvalidSnapshotTurnId: 'snapshotTurnId must be null or a non-empty string.',
      EmptyOutput: 'Response was empty; expected a JSON object with items, relationships, and pacts arrays.',
      InvalidJsonPrefix: 'Response was not valid JSON: ',
      TopLevelNotObject: 'Top-level JSON value must be a plain object.',
      TopLevelUnknownKeyPrefix: 'Unknown top-level key "',
      TopLevelUnknownKeySuffix: '"; allowed keys are items, relationships, pacts.',
      TopLevelNoKnownKeys: 'Top-level JSON object must include at least one of items, relationships, or pacts.',
      TopLevelNotArrayPrefix: 'Top-level "',
      TopLevelNotArraySuffix: '" must be an array.',
      EntryNotObject: 'Operation must be a plain JSON object.',
      UnknownOpKeyPrefix: 'Unknown key "',
      UnknownOpKeySuffix: '" for this operation.',
      MissingOpField: 'Missing or invalid "op" string.',
      UnsupportedOpPrefix: 'Unsupported op "',
      UnsupportedOpSuffix: '".',
      InvalidTurnSeqPrefix: 'Invalid turnSeq; must be a positive integer matching one of the batch turns (',
      InvalidTurnSeqSuffix: ').',
      InvalidHolderKindPrefix: 'Invalid holderKind "',
      InvalidHolderKindSuffix: '"; expected character, npc, place, or storage.',
      HolderPrefixForbiddenPrefix: 'holder "',
      HolderPrefixForbiddenSuffix: '" must not start with place: or storage: when holderKind is character or npc.',
      ContainerForbiddenForNonStorage: 'container is only allowed when holderKind is "storage".',
      PlaceNameEmpty: 'holder must contain a non-empty place name when holderKind is "place".',
      StorageOwnerInvalid: 'holder must be an entity name without ":" or place:/storage: prefix when holderKind is "storage".',
      StorageHolderRefTooLongPrefix: 'Resolved storage holderRef exceeds maximum length of ',
      StorageHolderLabelTooLongPrefix: 'Resolved storage holderLabel exceeds maximum length of ',
      InvalidCodeFormatPrefix: 'Invalid code format; expected ',
      InvalidCodeFormatSuffix: '.',
      UnknownItemCodePrefix: 'Unknown item code "',
      ActiveItemCodesInfix: '"; active scoped item codes are ',
      PinnedItemPrefix: 'Item ',
      PinnedSuffix: ' is pinned and cannot be modified.',
      InactiveItemPrefix: 'Item ',
      InactiveItemInfix: ' is already ',
      InactiveSuffix: ' and cannot be modified.',
      InvalidRemaining: 'remaining must be a non-empty string or non-negative finite number.',
      InvalidBranches: 'branches must be a non-empty array of plain objects.',
      InvalidBranchPrefix: 'branches[',
      InvalidBranchSuffix: ']: ',
      UpdateNeedsField: 'update requires at least one non-empty string among name, quantityText, or description.',
      InvalidRemoveStatusPrefix: 'Invalid remove status "',
      InvalidRemoveStatusSuffix: '"; expected consumed, destroyed, or lost.',
      PinnedRelationshipPrefix: 'Relationship ',
      PinnedRelationshipSuffix: ' is pinned and cannot be modified.',
      MissingRelationTarget: 'Must provide either "code" (R#) or both "from" and "to".',
      UnknownRelationCodePrefix: 'Unknown relationship code "',
      ActiveRelationCodesInfix: '"; active scoped relationship codes are ',
      UnknownRelationPairPrefix: 'Unknown relationship for ',
      UnknownRelationPairSuffix: '.',
      UnknownPactCodePrefix: 'Unknown pact code "',
      ActivePactCodesInfix: '"; active scoped pact codes are ',
      PinnedPactPrefix: 'Pact ',
      InactivePactPrefix: 'Pact ',
      InvalidPactEndStatusPrefix: 'Invalid pact end status "',
      InvalidPactEndStatusSuffix: '"; expected fulfilled, broken, or ended.',
      RequiredStringPrefix: '"',
      RequiredStringSuffix: '" must be a non-empty string.',
      OptionalStringSuffix: '" must be a string when provided.',
      MaxLengthInfix: '" exceeds maximum length of ',
      MaxLengthSuffix: ' characters.',
      BooleanFieldSuffix: '" must be a boolean when provided.',
      RepairBudgetExceeded: 'World-state repair prompt exceeds model context budget.',
      RepairSkippedPartialWarning: 'World-state repair skipped due to model context budget; applied valid operations from initial response.',
      RepairInvalidJson: 'World-state returned invalid JSON after repair retry.',
      SkippedPinnedWarningPrefix: 'Skipped ',
      SkippedPinnedWarningSuffix: ' world-state operation(s) targeting pinned rows.',
      SkippedMissingWarningPrefix: 'Skipped ',
      SkippedMissingWarningSuffix: ' world-state operation(s) targeting missing rows.',
    }),
  });

  #store;
  #client;
  #scribeService;
  #modelProvider;
  #modelCatalog;
  #serverLog;

  /**
   * @param {{store: object, client?: object | null, scribeService: object, modelProvider?: ((context: {stage: string, campaignId: string}) => string | Promise<string>) | null, modelCatalog?: {contextLength: (modelId: string) => number | null} | null, serverLog?: {warn: (scope: string, fields?: Record<string, unknown>) => void} | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const settings = WorldStateExtractorService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    this.#assertPlainOptions(options, settings.AllowedConstructorKeys, settings.OptionLabels.Constructor);

    const {
      store,
      client = null,
      scribeService,
      modelProvider = null,
      modelCatalog = null,
      serverLog = null,
    } = options;

    if (
      store === null ||
      typeof store !== types.Object ||
      Array.isArray(store) ||
      typeof store.getCampaign !== types.Function ||
      typeof store.getSettings !== types.Function ||
      typeof store.listTurns !== types.Function ||
      typeof store.setCampaignWorldStateLastTurnSeq !== types.Function ||
      store.worldState === null ||
      store.worldState === undefined ||
      typeof store.worldState !== types.Object ||
      Array.isArray(store.worldState) ||
      typeof store.worldState.applyStructuredDeltas !== types.Function ||
      typeof store.worldState.getItem !== types.Function ||
      typeof store.worldState.getRelationship !== types.Function ||
      typeof store.worldState.getRelationshipByPair !== types.Function ||
      typeof store.worldState.getPact !== types.Function
    ) {
      throw new TypeError(messages.InvalidStore);
    }
    if (
      client !== null &&
      (typeof client !== types.Object || Array.isArray(client) || typeof client.complete !== types.Function)
    ) {
      throw new TypeError(messages.InvalidClient);
    }
    if (
      scribeService === null ||
      typeof scribeService !== types.Object ||
      Array.isArray(scribeService) ||
      typeof scribeService.loadState !== types.Function ||
      typeof scribeService.listAllCharacters !== types.Function
    ) {
      throw new TypeError(messages.InvalidScribeService);
    }
    if (modelProvider !== null && typeof modelProvider !== types.Function) {
      throw new TypeError(messages.InvalidModelProvider);
    }
    if (
      modelCatalog !== null &&
      (typeof modelCatalog !== types.Object || Array.isArray(modelCatalog) || typeof modelCatalog.contextLength !== types.Function)
    ) {
      throw new TypeError(messages.InvalidModelCatalog);
    }
    if (
      serverLog !== null &&
      (typeof serverLog !== types.Object || Array.isArray(serverLog) || typeof serverLog.warn !== types.Function)
    ) {
      throw new TypeError(messages.InvalidServerLog);
    }

    this.#store = store;
    this.#client = client;
    this.#scribeService = scribeService;
    this.#modelProvider = modelProvider;
    this.#modelCatalog = modelCatalog;
    this.#serverLog = serverLog;
  }

  /**
   * @returns {boolean}
   */
  usesCustomModelProvider() {
    return this.#modelProvider !== null;
  }

  /**
   * @param {{campaignId: string, upToSeq?: number | null, signal?: AbortSignal | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null}} [options]
   * @returns {Promise<Readonly<{ran: boolean, skippedReason: string | null, appliedCount: number, rejectedCount: number, warnings: readonly string[], lastTurnSeq: number}>>}
   * @throws {TypeError | RangeError | AbortError | Error}
   */
  async extractPendingTurns(options = {}) {
    const settings = WorldStateExtractorService.Settings;
    const messages = settings.Messages;
    this.#assertPlainOptions(options, settings.AllowedExtractOptionKeys, settings.OptionLabels.ExtractPendingTurns);

    const {
      campaignId,
      upToSeq = null,
      signal = null,
      logContext = null,
    } = options;

    const cleanCampaignId = this.#validateCampaignId(campaignId);
    if (upToSeq !== null && (!Number.isSafeInteger(upToSeq) || upToSeq < settings.One)) {
      throw new RangeError(messages.InvalidUpToSeq);
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const campaign = this.#store.getCampaign(cleanCampaignId);
    if (campaign === null) {
      throw new RangeError(`${messages.CampaignNotFoundPrefix}${cleanCampaignId}`);
    }
    const startingLastTurnSeq = Number.isSafeInteger(campaign.worldStateLastTurnSeq)
      ? campaign.worldStateLastTurnSeq
      : settings.Zero;

    if (!this.#isMigrated(campaign)) {
      return Object.freeze({
        ran: false,
        skippedReason: settings.SkippedReason.NotMigrated,
        appliedCount: settings.Zero,
        rejectedCount: settings.Zero,
        warnings: Object.freeze([]),
        lastTurnSeq: startingLastTurnSeq,
      });
    }

    const allTurns = this.#loadAllTurns(cleanCampaignId);
    const pendingTurns = allTurns.filter((turn) => {
      return turn.seq > startingLastTurnSeq && (upToSeq === null || turn.seq <= upToSeq);
    });
    if (pendingTurns.length === settings.Zero) {
      return Object.freeze({
        ran: false,
        skippedReason: settings.SkippedReason.NoPendingTurns,
        appliedCount: settings.Zero,
        rejectedCount: settings.Zero,
        warnings: Object.freeze([]),
        lastTurnSeq: startingLastTurnSeq,
      });
    }

    const hasPresentTurn = pendingTurns.some((turn) => turn.flashbackId === null || turn.flashbackId === undefined);
    if (!hasPresentTurn) {
      const maxFlashbackSeq = pendingTurns[pendingTurns.length - settings.One].seq;
      this.#store.setCampaignWorldStateLastTurnSeq(cleanCampaignId, maxFlashbackSeq);
      return Object.freeze({
        ran: false,
        skippedReason: settings.SkippedReason.NoPresentTurns,
        appliedCount: settings.Zero,
        rejectedCount: settings.Zero,
        warnings: Object.freeze([]),
        lastTurnSeq: maxFlashbackSeq,
      });
    }

    const modelConfig = await this.#resolveModelAndSampling(
      cleanCampaignId,
      CampaignModelSettings.Settings.SlotNames.Scribe,
    );
    if (modelConfig.model.length === settings.Zero) {
      return Object.freeze({
        ran: false,
        skippedReason: settings.SkippedReason.ModelNotConfigured,
        appliedCount: settings.Zero,
        rejectedCount: settings.Zero,
        warnings: Object.freeze([]),
        lastTurnSeq: startingLastTurnSeq,
      });
    }
    if (this.#client === null) {
      throw new Error(messages.ClientRequired);
    }

    const loaded = this.#scribeService.loadState(cleanCampaignId);
    const refusalPolicy = RefusalPolicy.isValid(campaign.refusalPolicy)
      ? campaign.refusalPolicy
      : RefusalPolicy.Default;
    const primaryLogContext = ReplyLog.mergeContext(logContext, ReplyLogAction.WorldStateExtract, { overrideAction: true });
    const repairLogContext = ReplyLog.mergeContext(
      logContext,
      ReplyLogAction.WorldStateExtractRepair,
      { overrideAction: true },
    );

    let cursor = settings.Zero;
    let batchCeiling = settings.MaxBatchTurns;
    let lastTurnSeq = startingLastTurnSeq;
    let totalAppliedCount = settings.Zero;
    let totalRejectedCount = settings.Zero;
    const allWarnings = [];

    while (cursor < pendingTurns.length) {
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

      let flashbackEnd = cursor;
      while (
        flashbackEnd < pendingTurns.length &&
        pendingTurns[flashbackEnd].flashbackId !== null &&
        pendingTurns[flashbackEnd].flashbackId !== undefined
      ) {
        flashbackEnd += settings.One;
      }
      if (flashbackEnd > cursor) {
        const flashbackMaxSeq = pendingTurns[flashbackEnd - settings.One].seq;
        this.#store.setCampaignWorldStateLastTurnSeq(cleanCampaignId, flashbackMaxSeq);
        lastTurnSeq = flashbackMaxSeq;
        cursor = flashbackEnd;
        continue;
      }

      let presentRunEnd = cursor;
      while (
        presentRunEnd < pendingTurns.length &&
        (pendingTurns[presentRunEnd].flashbackId === null || pendingTurns[presentRunEnd].flashbackId === undefined)
      ) {
        presentRunEnd += settings.One;
      }
      const batchEdgeLimit = Math.min(presentRunEnd, cursor + batchCeiling);

      /**
       * @param {string} attemptModel
       * @param {string} attemptSystemPrompt
       * @returns {{budget: ReturnType<typeof RequestBudget.create>, batchTurns: Array<object>, batchPrompt: string, contextData: object}}
       * @throws {RangeError | Error}
       */
      const buildBatchForAttempt = (attemptModel, attemptSystemPrompt) => {
        const charsPerToken = RequestBudget.charsPerToken({ store: this.#store, model: attemptModel });
        const contextLength = this.#modelCatalog === null ? null : this.#modelCatalog.contextLength(attemptModel);
        const attemptBudget = RequestBudget.create({
          contextLength,
          replyReserve: settings.MaxOutputTokens,
          charsPerToken,
        });
        const systemTokens = attemptBudget.estimate(attemptSystemPrompt);

        let selectedTurns = [];
        let selectedPrompt = settings.EmptyText;
        let selectedContextData = null;

        for (let batchEdge = cursor + settings.One; batchEdge <= batchEdgeLimit; batchEdge += settings.One) {
          const candidateTurns = pendingTurns.slice(cursor, batchEdge);
          const candidateEntries = this.#formatTurnEntries(candidateTurns, loaded.messages);
          const candidateTranscript = candidateEntries.join(settings.BlankLine);
          const candidateContextData = this.#buildContextData(
            cleanCampaignId,
            candidateTurns,
            loaded,
            candidateTranscript,
          );
          const candidatePrompt = this.#buildUserPrompt(
            candidateContextData.rosterLines,
            candidateContextData.scopedWorldStateText,
            settings.SectionHeadings.NewMessages,
            candidateEntries,
          );
          if (!attemptBudget.fits(systemTokens, candidatePrompt)) {
            if (candidateTurns.length === settings.One) {
              const usedTokens = systemTokens + attemptBudget.estimate(candidatePrompt);
              throw new RangeError(
                `World-state extract prompt for turn #${candidateTurns[settings.Zero].seq} exceeds ${attemptModel} context limit (${usedTokens} estimated tokens > ${attemptBudget.limitTokens} input budget).`,
              );
            }
            break;
          }
          selectedTurns = candidateTurns;
          selectedPrompt = candidatePrompt;
          selectedContextData = candidateContextData;
        }

        return {
          budget: attemptBudget,
          batchTurns: selectedTurns,
          batchPrompt: selectedPrompt,
          contextData: selectedContextData,
        };
      };

      const routed = await RefusalRouter.run({
        policy: refusalPolicy,
        primaryModel: modelConfig.model,
        primarySampling: modelConfig.sampling,
        fallbackModel: modelConfig.fallbackModel,
        fallbackSampling: modelConfig.fallbackSampling,
        expectXmlTags: false,
        stage: settings.SpendStage,
        signal,
        executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
          const attemptSystemPrompt = ContentGuidance.withLogicRetry(settings.ExtractSystemPrompt, nonExplicit);
          const batchData = buildBatchForAttempt(attemptModel, attemptSystemPrompt);
          const attemptLogContext = action !== null
            ? ReplyLog.mergeContext(primaryLogContext, action, { overrideAction: true })
            : primaryLogContext;
          const attemptCompletion = await this.#client.complete({
            model: attemptModel,
            messages: [
              { role: settings.RoleSystem, content: attemptSystemPrompt },
              { role: settings.RoleUser, content: batchData.batchPrompt },
            ],
            temperature: attemptSampling.temperature,
            minP: attemptSampling.minP,
            frequencyPenalty: attemptSampling.frequencyPenalty,
            presencePenalty: attemptSampling.presencePenalty,
            reasoning: attemptSampling.reasoning,
            maxTokens: settings.MaxOutputTokens,
            maxReasoningHeadroom: settings.MaxReasoningHeadroom,
            stage: settings.SpendStage,
            campaignId: cleanCampaignId,
            logContext: attemptLogContext,
            signal,
          });
          return {
            ...attemptCompletion,
            systemPrompt: attemptSystemPrompt,
            budget: batchData.budget,
            batchTurns: batchData.batchTurns,
            batchPrompt: batchData.batchPrompt,
            contextData: batchData.contextData,
          };
        },
      });

      const completion = routed.result;
      const finalModel = routed.finalModel;
      const finalSampling = routed.finalSampling;
      const batchTurns = completion.batchTurns;

      if (completion.truncated === true) {
        if (batchTurns.length > settings.One) {
          batchCeiling = Math.max(settings.One, Math.floor(batchTurns.length / settings.HalfDivisor));
          continue;
        }
        throw new RangeError(
          `World-state extract was truncated at ${settings.MaxOutputTokens} tokens on ${finalModel}.`,
        );
      }

      const allowedTurnSeqs = new Set(batchTurns.map((turn) => turn.seq));
      const batchTurnsBySeq = new Map(batchTurns.map((turn) => [turn.seq, turn]));
      const outcome = await this.#validateWithRepair({
        rawText: completion.text,
        campaignId: cleanCampaignId,
        requireTurnSeq: true,
        allowedTurnSeqs,
        entityContext: completion.contextData.entityContext,
        scribeState: loaded.state,
        activeScopedCodes: completion.contextData.activeScopedCodes,
        finalModel,
        finalSampling,
        systemPrompt: completion.systemPrompt,
        userPrompt: completion.batchPrompt,
        budget: completion.budget,
        repairLogContext,
        signal,
      });

      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

      const batchLastSeq = batchTurns[batchTurns.length - settings.One].seq;
      let batchApplied = settings.Zero;
      let batchSkippedPinned = settings.Zero;
      let batchSkippedMissing = settings.Zero;

      this.#runTransaction(() => {
        const groupedBySeq = new Map();
        for (const validOp of outcome.validOps) {
          const existingGroup = groupedBySeq.get(validOp.turnSeq);
          if (existingGroup !== undefined) {
            existingGroup.push(validOp.delta);
          } else {
            groupedBySeq.set(validOp.turnSeq, [validOp.delta]);
          }
        }
        const sortedSeqs = [...groupedBySeq.keys()].sort((left, right) => left - right);
        for (const turnSeq of sortedSeqs) {
          const turn = batchTurnsBySeq.get(turnSeq);
          const turnAttendees = ScribeWorldStateBridge.collectSceneAttendees({
            turns: [turn],
            charactersById: completion.contextData.charactersById,
            encounterNpcs: completion.contextData.encounterNpcs,
          });
          const applyResult = this.#store.worldState.applyStructuredDeltas(cleanCampaignId, {
            deltas: groupedBySeq.get(turnSeq),
            context: completion.contextData.entityContext,
            snapshotTurnId: turn.id,
            sceneAttendees: turnAttendees,
          });
          batchApplied += applyResult.appliedCount;
          batchSkippedPinned += applyResult.skippedPinnedCount;
          batchSkippedMissing += applyResult.skippedMissingCount;
        }
        this.#store.setCampaignWorldStateLastTurnSeq(cleanCampaignId, batchLastSeq);
      });

      const batchWarnings = [...outcome.warnings];
      if (batchSkippedPinned > settings.Zero) {
        batchWarnings.push(`${messages.SkippedPinnedWarningPrefix}${batchSkippedPinned}${messages.SkippedPinnedWarningSuffix}`);
      }
      if (batchSkippedMissing > settings.Zero) {
        batchWarnings.push(`${messages.SkippedMissingWarningPrefix}${batchSkippedMissing}${messages.SkippedMissingWarningSuffix}`);
      }

      const batchRejectedCount = outcome.rejectedOps.length + batchSkippedPinned + batchSkippedMissing;
      this.#reportWarnings(cleanCampaignId, settings.Mode.Extract, batchWarnings, batchRejectedCount);

      totalAppliedCount += batchApplied;
      totalRejectedCount += batchRejectedCount;
      allWarnings.push(...batchWarnings);
      lastTurnSeq = batchLastSeq;
      cursor += batchTurns.length;
    }

    return Object.freeze({
      ran: true,
      skippedReason: null,
      appliedCount: totalAppliedCount,
      rejectedCount: totalRejectedCount,
      warnings: Object.freeze(allWarnings),
      lastTurnSeq,
    });
  }

  /**
   * @param {{campaignId: string, sceneNumber: number, force?: boolean, snapshotTurnId?: string | null, signal?: AbortSignal | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null}} [options]
   * @returns {Promise<Readonly<{ran: boolean, sceneNumber: number, skippedReason: string | null, appliedCount: number, rejectedCount: number, warnings: readonly string[]}>>}
   * @throws {TypeError | RangeError | AbortError | Error}
   */
  async auditScene(options = {}) {
    const settings = WorldStateExtractorService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    this.#assertPlainOptions(options, settings.AllowedAuditOptionKeys, settings.OptionLabels.AuditScene);

    const {
      campaignId,
      sceneNumber,
      force = false,
      snapshotTurnId = null,
      signal = null,
      logContext = null,
    } = options;

    const cleanCampaignId = this.#validateCampaignId(campaignId);
    if (!Number.isSafeInteger(sceneNumber) || sceneNumber < settings.One) {
      throw new RangeError(messages.InvalidSceneNumber);
    }
    if (typeof force !== types.Boolean) {
      throw new TypeError(messages.InvalidForce);
    }
    let cleanSnapshotTurnId = null;
    if (snapshotTurnId !== null) {
      if (typeof snapshotTurnId !== types.String || snapshotTurnId.trim().length === settings.Zero) {
        throw new TypeError(messages.InvalidSnapshotTurnId);
      }
      cleanSnapshotTurnId = snapshotTurnId.trim();
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const campaign = this.#store.getCampaign(cleanCampaignId);
    if (campaign === null) {
      throw new RangeError(`${messages.CampaignNotFoundPrefix}${cleanCampaignId}`);
    }
    if (!this.#isMigrated(campaign)) {
      return Object.freeze({
        ran: false,
        sceneNumber,
        skippedReason: settings.SkippedReason.NotMigrated,
        appliedCount: settings.Zero,
        rejectedCount: settings.Zero,
        warnings: Object.freeze([]),
      });
    }

    const allTurns = this.#loadAllTurns(cleanCampaignId);
    const sceneTurns = allTurns.filter((turn) => {
      return turn.sceneNumber === sceneNumber && (turn.flashbackId === null || turn.flashbackId === undefined);
    });
    if (sceneTurns.length === settings.Zero) {
      return Object.freeze({
        ran: false,
        sceneNumber,
        skippedReason: settings.SkippedReason.NoSceneTurns,
        appliedCount: settings.Zero,
        rejectedCount: settings.Zero,
        warnings: Object.freeze([]),
      });
    }

    const modelConfig = await this.#resolveModelAndSampling(
      cleanCampaignId,
      CampaignModelSettings.Settings.SlotNames.BookPass,
    );
    if (modelConfig.model.length === settings.Zero) {
      return Object.freeze({
        ran: false,
        sceneNumber,
        skippedReason: settings.SkippedReason.ModelNotConfigured,
        appliedCount: settings.Zero,
        rejectedCount: settings.Zero,
        warnings: Object.freeze([]),
      });
    }
    if (this.#client === null) {
      throw new Error(messages.ClientRequired);
    }

    const loaded = this.#scribeService.loadState(cleanCampaignId);
    const sceneEntries = this.#formatTurnEntries(sceneTurns, loaded.messages);
    const fullTranscript = sceneEntries.join(settings.BlankLine);
    const contextData = this.#buildContextData(cleanCampaignId, sceneTurns, loaded, fullTranscript);
    const transcriptHeading = `${settings.SectionHeadings.SceneTranscriptOpen}${sceneNumber}${settings.SectionHeadings.SceneTranscriptClose}`;
    const refusalPolicy = RefusalPolicy.isValid(campaign.refusalPolicy)
      ? campaign.refusalPolicy
      : RefusalPolicy.Default;
    const primaryLogContext = ReplyLog.mergeContext(logContext, ReplyLogAction.WorldStateAudit, { overrideAction: true });
    const repairLogContext = ReplyLog.mergeContext(
      logContext,
      ReplyLogAction.WorldStateAuditRepair,
      { overrideAction: true },
    );

    /**
     * @param {string} attemptModel
     * @param {string} attemptSystemPrompt
     * @returns {{budget: ReturnType<typeof RequestBudget.create>, userPrompt: string}}
     * @throws {RangeError | Error}
     */
    const fitPromptForAttempt = (attemptModel, attemptSystemPrompt) => {
      const charsPerToken = RequestBudget.charsPerToken({ store: this.#store, model: attemptModel });
      const contextLength = this.#modelCatalog === null ? null : this.#modelCatalog.contextLength(attemptModel);
      const attemptBudget = RequestBudget.create({
        contextLength,
        replyReserve: settings.MaxOutputTokens,
        charsPerToken,
      });
      const systemTokens = attemptBudget.estimate(attemptSystemPrompt);
      const mandatoryPrompt = this.#buildUserPrompt(
        contextData.rosterLines,
        contextData.scopedWorldStateText,
        transcriptHeading,
        [],
      );
      if (!attemptBudget.fits(systemTokens, mandatoryPrompt)) {
        const usedTokens = systemTokens + attemptBudget.estimate(mandatoryPrompt);
        throw new RangeError(
          `World-state audit prompt for scene #${sceneNumber} exceeds ${attemptModel} context limit (${usedTokens} estimated tokens > ${attemptBudget.limitTokens} input budget).`,
        );
      }

      const keptEntries = [];
      for (let entryIndex = sceneEntries.length - settings.One; entryIndex >= settings.Zero; entryIndex -= settings.One) {
        const candidateSlice = [sceneEntries[entryIndex], ...keptEntries];
        const candidatePrompt = this.#buildUserPrompt(
          contextData.rosterLines,
          contextData.scopedWorldStateText,
          transcriptHeading,
          candidateSlice,
        );
        if (attemptBudget.fits(systemTokens, candidatePrompt)) {
          keptEntries.unshift(sceneEntries[entryIndex]);
        } else {
          break;
        }
      }
      if (sceneEntries.length > settings.Zero && keptEntries.length === settings.Zero) {
        const latestPrompt = this.#buildUserPrompt(
          contextData.rosterLines,
          contextData.scopedWorldStateText,
          transcriptHeading,
          [sceneEntries[sceneEntries.length - settings.One]],
        );
        const latestTokens = systemTokens + attemptBudget.estimate(latestPrompt);
        throw new RangeError(
          `World-state audit transcript for scene #${sceneNumber} exceeds ${attemptModel} context limit (${latestTokens} estimated tokens > ${attemptBudget.limitTokens} input budget).`,
        );
      }

      return {
        budget: attemptBudget,
        userPrompt: this.#buildUserPrompt(
          contextData.rosterLines,
          contextData.scopedWorldStateText,
          transcriptHeading,
          keptEntries,
        ),
      };
    };

    const routed = await RefusalRouter.run({
      policy: refusalPolicy,
      primaryModel: modelConfig.model,
      primarySampling: modelConfig.sampling,
      fallbackModel: modelConfig.fallbackModel,
      fallbackSampling: modelConfig.fallbackSampling,
      expectXmlTags: false,
      stage: settings.SpendStage,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const attemptSystemPrompt = ContentGuidance.withLogicRetry(settings.AuditSystemPrompt, nonExplicit);
        const fitted = fitPromptForAttempt(attemptModel, attemptSystemPrompt);
        const attemptLogContext = action !== null
          ? ReplyLog.mergeContext(primaryLogContext, action, { overrideAction: true })
          : primaryLogContext;
        const attemptCompletion = await this.#client.complete({
          model: attemptModel,
          messages: [
            { role: settings.RoleSystem, content: attemptSystemPrompt },
            { role: settings.RoleUser, content: fitted.userPrompt },
          ],
          temperature: attemptSampling.temperature,
          minP: attemptSampling.minP,
          frequencyPenalty: attemptSampling.frequencyPenalty,
          presencePenalty: attemptSampling.presencePenalty,
          reasoning: attemptSampling.reasoning,
          maxTokens: settings.MaxOutputTokens,
          maxReasoningHeadroom: settings.MaxReasoningHeadroom,
          stage: settings.SpendStage,
          campaignId: cleanCampaignId,
          logContext: attemptLogContext,
          signal,
        });
        return {
          ...attemptCompletion,
          systemPrompt: attemptSystemPrompt,
          userPrompt: fitted.userPrompt,
          budget: fitted.budget,
        };
      },
    });

    const completion = routed.result;
    const finalModel = routed.finalModel;
    const finalSampling = routed.finalSampling;

    if (completion.truncated === true) {
      throw new RangeError(
        `World-state audit was truncated at ${settings.MaxOutputTokens} tokens on ${finalModel}.`,
      );
    }

    const outcome = await this.#validateWithRepair({
      rawText: completion.text,
      campaignId: cleanCampaignId,
      requireTurnSeq: false,
      allowedTurnSeqs: null,
      entityContext: contextData.entityContext,
      scribeState: loaded.state,
      activeScopedCodes: contextData.activeScopedCodes,
      finalModel,
      finalSampling,
      systemPrompt: completion.systemPrompt,
      userPrompt: completion.userPrompt,
      budget: completion.budget,
      repairLogContext,
      signal,
    });

    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const latestSceneTurn = sceneTurns[sceneTurns.length - settings.One];
    const sceneAttendees = ScribeWorldStateBridge.collectSceneAttendees({
      turns: sceneTurns,
      charactersById: contextData.charactersById,
      encounterNpcs: contextData.encounterNpcs,
    });
    const deltasWithSource = outcome.validOps.map((validOp) => {
      const allowedKeys = WorldStateStore.Settings.AllowedDeltaKeysByType[validOp.delta.type];
      if (allowedKeys.includes(WorldStateStore.Settings.Fields.SourceTurnId)) {
        return { ...validOp.delta, sourceTurnId: latestSceneTurn.id };
      }
      return validOp.delta;
    });

    let applyResult = Object.freeze({
      appliedCount: settings.Zero,
      skippedPinnedCount: settings.Zero,
      skippedMissingCount: settings.Zero,
    });

    if (deltasWithSource.length > settings.Zero) {
      this.#runTransaction(() => {
        applyResult = this.#store.worldState.applyStructuredDeltas(cleanCampaignId, {
          deltas: deltasWithSource,
          context: contextData.entityContext,
          snapshotTurnId: cleanSnapshotTurnId,
          sceneAttendees,
        });
      });
    }

    const warnings = [...outcome.warnings];
    if (applyResult.skippedPinnedCount > settings.Zero) {
      warnings.push(
        `${messages.SkippedPinnedWarningPrefix}${applyResult.skippedPinnedCount}${messages.SkippedPinnedWarningSuffix}`,
      );
    }
    if (applyResult.skippedMissingCount > settings.Zero) {
      warnings.push(
        `${messages.SkippedMissingWarningPrefix}${applyResult.skippedMissingCount}${messages.SkippedMissingWarningSuffix}`,
      );
    }
    const rejectedCount = outcome.rejectedOps.length + applyResult.skippedPinnedCount + applyResult.skippedMissingCount;

    this.#reportWarnings(cleanCampaignId, settings.Mode.Audit, warnings, rejectedCount);

    return Object.freeze({
      ran: true,
      sceneNumber,
      skippedReason: null,
      appliedCount: applyResult.appliedCount,
      rejectedCount,
      warnings: Object.freeze(warnings),
    });
  }

  /**
   * @param {unknown} value
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} label
   * @returns {void}
   * @throws {TypeError}
   */
  #assertPlainOptions(value, allowedKeys, label) {
    const settings = WorldStateExtractorService.Settings;
    const messages = settings.Messages;
    if (!EncounterConfig.isPlainObject(value)) {
      throw new TypeError(`${label}${messages.MustBePlainObjectSuffix}`);
    }
    if (Object.getOwnPropertySymbols(value).length > settings.Zero) {
      throw new TypeError(`${label}${messages.MustNotHaveSymbolsSuffix}`);
    }
    for (const optionKey of Object.keys(value)) {
      if (!allowedKeys.includes(optionKey)) {
        throw new TypeError(`${messages.UnknownOptionKeyPrefix}${label}${messages.UnknownOptionKeyJoin}${optionKey}`);
      }
    }
  }

  /**
   * @param {unknown} campaignId
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  #validateCampaignId(campaignId) {
    const settings = WorldStateExtractorService.Settings;
    const messages = settings.Messages;
    if (typeof campaignId !== settings.Types.String) {
      throw new TypeError(messages.InvalidCampaignIdType);
    }
    const trimmed = campaignId.trim();
    if (trimmed.length === settings.Zero) {
      throw new RangeError(messages.InvalidCampaignIdEmpty);
    }
    return trimmed;
  }

  /**
   * @param {object} campaign
   * @returns {boolean}
   */
  #isMigrated(campaign) {
    const settings = WorldStateExtractorService.Settings;
    return (
      typeof campaign.worldStateMigratedAt === settings.Types.String &&
      campaign.worldStateMigratedAt.trim().length > settings.Zero
    );
  }

  /**
   * @param {string} campaignId
   * @returns {Array<object>}
   */
  #loadAllTurns(campaignId) {
    const settings = WorldStateExtractorService.Settings;
    const collected = [];
    let beforeSeq = null;
    while (true) {
      const page = this.#store.listTurns(campaignId, { limit: settings.TurnsPageLimit, beforeSeq });
      collected.push(...page.items);
      if (page.nextCursor === null || page.items.length === settings.Zero) {
        break;
      }
      beforeSeq = page.nextCursor;
    }
    return collected.sort((left, right) => left.seq - right.seq);
  }

  /**
   * @param {string} campaignId
   * @param {string} slotName
   * @returns {Promise<Readonly<{model: string, sampling: object, fallbackModel: string | null, fallbackSampling: object}>>}
   * @throws {Error}
   */
  async #resolveModelAndSampling(campaignId, slotName) {
    const settings = WorldStateExtractorService.Settings;
    const types = settings.Types;
    const storeSettings = this.#store.getSettings();
    const resolved = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, storeSettings);
    const rawModel = this.#modelProvider !== null
      ? await this.#modelProvider({ stage: settings.SpendStage, campaignId })
      : resolved.models[slotName];
    const model = typeof rawModel === types.String ? rawModel.trim() : settings.EmptyText;
    const sampling = resolved.sampling[slotName] ?? CampaignModelSettings.Settings.DefaultSampling[slotName];
    const fallbackSlot = CampaignModelSettings.Settings.SlotNames.LogicFallback;
    const rawFallback = resolved.models[fallbackSlot];
    const fallbackModel = typeof rawFallback === types.String && rawFallback.trim().length > settings.Zero
      ? rawFallback.trim()
      : null;
    const fallbackSampling =
      resolved.sampling[fallbackSlot] ?? CampaignModelSettings.Settings.DefaultSampling[fallbackSlot];
    return Object.freeze({
      model,
      sampling,
      fallbackModel,
      fallbackSampling,
    });
  }

  /**
   * @param {ReadonlyArray<object>} targetTurns
   * @param {ReadonlyArray<object>} allMessages
   * @returns {Array<string>}
   */
  #formatTurnEntries(targetTurns, allMessages) {
    const settings = WorldStateExtractorService.Settings;
    const messageById = new Map(allMessages.map((message) => [message.id, message]));
    const entries = [];
    for (const turn of targetTurns) {
      const message = messageById.get(turn.id);
      if (message === undefined) {
        entries.push(`${settings.PositionOpen}${turn.seq}${settings.PositionClose}${settings.NoStoryText}`);
        continue;
      }
      const visibleBlocks = Array.isArray(message.blocks)
        ? message.blocks.filter((block) => block.isAway !== true)
        : [];
      if (visibleBlocks.length === settings.Zero) {
        entries.push(`${settings.PositionOpen}${message.position}${settings.PositionClose}${settings.NoStoryText}`);
      } else if (visibleBlocks.length === settings.One) {
        entries.push(ScribeIntakeAdapter.transcript([message]));
      } else {
        const blockLines = visibleBlocks.map((block) => {
          return `${settings.BlockOpen}${block.blockNumber}${settings.BlockClose}${ScribeIntakeAdapter.blockLine(block, message.role)}`;
        });
        entries.push(`${settings.PositionOpen}${message.position}${settings.PositionClose}${blockLines.join(settings.Newline)}`);
      }
    }
    return entries;
  }

  /**
   * @param {string} campaignId
   * @param {ReadonlyArray<object>} targetTurns
   * @param {object} loaded
   * @param {string} transcriptText
   * @returns {Readonly<{allCharacters: ReadonlyArray<object>, charactersById: Map<string, object>, encounterNpcs: ReadonlyArray<object>, entityContext: Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>, rosterLines: readonly string[], scopedWorldStateText: string, activeScopedCodes: Readonly<{items: readonly string[], relationships: readonly string[], pacts: readonly string[]}>}>}
   * @throws {TypeError}
   */
  #buildContextData(campaignId, targetTurns, loaded, transcriptText) {
    const settings = WorldStateExtractorService.Settings;
    const types = settings.Types;
    const allCharacters = this.#scribeService.listAllCharacters(campaignId);
    const charactersById = new Map(allCharacters.map((character) => [character.id, character]));
    const encounterNpcs = typeof this.#store.listAllEncounterNpcs === types.Function
      ? this.#store.listAllEncounterNpcs(campaignId)
      : [];
    const state = loaded.state;
    const firstTurnSeq = targetTurns.length > settings.Zero ? targetTurns[settings.Zero].seq : settings.Zero;
    const selectedSubjectSet = new Set(
      ScribeAnalyzer.select(state, transcriptText, loaded.player, firstTurnSeq),
    );

    /**
     * @param {unknown} characterId
     * @returns {void}
     */
    const addCharacterSubject = (characterId) => {
      if (typeof characterId !== types.String) {
        return;
      }
      const character = charactersById.get(characterId);
      if (
        character !== undefined &&
        typeof character.scribeSubjectId === types.String &&
        character.scribeSubjectId.trim().length > settings.Zero
      ) {
        selectedSubjectSet.add(ScribeKnowledge.survivor(state, character.scribeSubjectId.trim()));
      }
    };

    const sceneLocations = [];
    for (const turn of targetTurns) {
      for (const stateSnapshot of [turn.sceneStateBefore, turn.sceneStateAfter]) {
        if (stateSnapshot === null || typeof stateSnapshot !== types.Object) {
          continue;
        }
        if (typeof stateSnapshot.location === types.String && stateSnapshot.location.trim().length > settings.Zero) {
          sceneLocations.push(stateSnapshot.location.trim());
        }
        for (const idList of [stateSnapshot.presentIds, stateSnapshot.remoteIds]) {
          if (Array.isArray(idList)) {
            for (const characterId of idList) {
              addCharacterSubject(characterId);
            }
          }
        }
      }
      if (Array.isArray(turn.witnessIds)) {
        for (const witnessId of turn.witnessIds) {
          addCharacterSubject(witnessId);
        }
      }
      if (Array.isArray(turn.beats)) {
        for (const beat of turn.beats) {
          addCharacterSubject(beat?.characterId);
          if (Array.isArray(beat?.witnessIds)) {
            for (const witnessId of beat.witnessIds) {
              addCharacterSubject(witnessId);
            }
          }
        }
      }
      const recordedScene = ScribeKnowledge.sceneAt(state, turn.seq);
      if (recordedScene !== null && Array.isArray(recordedScene.present)) {
        for (const attendee of recordedScene.present) {
          if (typeof attendee.subject === types.String && attendee.subject.trim().length > settings.Zero) {
            selectedSubjectSet.add(ScribeKnowledge.survivor(state, attendee.subject.trim()));
          }
        }
      }
    }

    const activeSubjectIds = new Set(
      state.subjects
        .filter((subject) => subject.mergedInto === null)
        .map((subject) => subject.id),
    );
    const chosenSubjectIds = [...selectedSubjectSet].filter((subjectId) => activeSubjectIds.has(subjectId));

    const rosterLines = WorldStateRoster.buildLines({
      characters: allCharacters,
      encounterNpcs,
      subjects: state.subjects,
      state,
      filterSubjectIds: chosenSubjectIds,
    });
    const scopedWorldStateText = ScribeWorldStateBridge.buildScopedWorldStateText({
      store: this.#store,
      campaignId,
      characters: allCharacters,
      encounterNpcs,
      subjects: state.subjects,
      chosenSubjectIds,
      turns: targetTurns,
      sceneLocations,
      transcriptText,
    });

    const activeScopedCodes = Object.freeze({
      items: this.#extractCodes(scopedWorldStateText, settings.ScopedItemCodePattern),
      relationships: this.#extractCodes(scopedWorldStateText, settings.ScopedRelationCodePattern),
      pacts: this.#extractCodes(scopedWorldStateText, settings.ScopedPactCodePattern),
    });

    const entityContext = Object.freeze({
      characters: allCharacters,
      encounterNpcs,
      subjects: state.subjects,
    });

    return Object.freeze({
      allCharacters,
      charactersById,
      encounterNpcs,
      entityContext,
      rosterLines,
      scopedWorldStateText,
      activeScopedCodes,
    });
  }

  /**
   * @param {string} text
   * @param {RegExp} pattern
   * @returns {readonly string[]}
   */
  #extractCodes(text, pattern) {
    const settings = WorldStateExtractorService.Settings;
    if (text.length === settings.Zero) {
      return Object.freeze([]);
    }
    const found = [];
    const clonedPattern = new RegExp(pattern.source, pattern.flags);
    let match = clonedPattern.exec(text);
    while (match !== null) {
      found.push(match[settings.One]);
      match = clonedPattern.exec(text);
    }
    return Object.freeze(found);
  }

  /**
   * @param {readonly string[]} rosterLines
   * @param {string} scopedWorldStateText
   * @param {string} transcriptHeading
   * @param {ReadonlyArray<string>} transcriptEntries
   * @returns {string}
   */
  #buildUserPrompt(rosterLines, scopedWorldStateText, transcriptHeading, transcriptEntries) {
    const settings = WorldStateExtractorService.Settings;
    const sections = [
      `${settings.SectionHeadings.Roster}${settings.Newline}${rosterLines.length > settings.Zero ? rosterLines.join(settings.Newline) : settings.NoneText}`,
      scopedWorldStateText.length > settings.Zero
        ? scopedWorldStateText
        : `${settings.SectionHeadings.WorldState}${settings.Newline}${settings.NoneText}`,
      `${transcriptHeading}${settings.Newline}${transcriptEntries.length > settings.Zero ? transcriptEntries.join(settings.BlankLine) : settings.NoneText}`,
    ];
    return sections.join(settings.BlankLine);
  }

  /**
   * @param {{rawText: string, campaignId: string, requireTurnSeq: boolean, allowedTurnSeqs: ReadonlySet<number> | null, entityContext: object, scribeState: object | null, activeScopedCodes: Readonly<{items: readonly string[], relationships: readonly string[], pacts: readonly string[]}>, finalModel: string, finalSampling: object, systemPrompt: string, userPrompt: string, budget: object, repairLogContext: object, signal: AbortSignal | null}} options
   * @returns {Promise<Readonly<{validOps: readonly object[], rejectedOps: readonly object[], warnings: readonly string[]}>>}
   * @throws {RangeError | AbortError | Error}
   */
  async #validateWithRepair(options) {
    const settings = WorldStateExtractorService.Settings;
    const messages = settings.Messages;
    let validation = this.#parseAndValidate(options.rawText, {
      campaignId: options.campaignId,
      requireTurnSeq: options.requireTurnSeq,
      allowedTurnSeqs: options.allowedTurnSeqs,
      entityContext: options.entityContext,
      scribeState: options.scribeState,
      activeScopedCodes: options.activeScopedCodes,
    });
    const extraWarnings = [];

    if (validation.parseError !== null || validation.rejectedOps.length > settings.Zero) {
      const diagnostics = [];
      if (validation.parseError !== null) {
        diagnostics.push(`${settings.BulletPrefix}${validation.parseError}`);
      }
      for (const rejected of validation.rejectedOps.slice(settings.Zero, settings.MaxRepairDiagnostics)) {
        diagnostics.push(`${settings.BulletPrefix}${rejected.path}: ${rejected.reason}`);
      }
      const repairInstructions = [
        ...settings.RepairHeaderLines,
        ...diagnostics,
      ];

      const repairResult = await FormatRepair.run({
        client: this.#client,
        model: options.finalModel,
        systemPrompt: options.systemPrompt,
        originalUserPrompt: options.userPrompt,
        invalidOutput: options.rawText,
        repairInstructions,
        budget: options.budget,
        sampling: options.finalSampling,
        maxTokens: settings.MaxOutputTokens,
        maxReasoningHeadroom: settings.MaxReasoningHeadroom,
        stage: settings.SpendStage,
        campaignId: options.campaignId,
        logContext: options.repairLogContext,
        signal: options.signal,
      });

      if (repairResult.skippedBudget === true) {
        if (validation.parseError !== null) {
          throw new Error(messages.RepairBudgetExceeded);
        }
        extraWarnings.push(messages.RepairSkippedPartialWarning);
      } else if (repairResult.completion === null || repairResult.completion.truncated === true) {
        throw new RangeError(
          `World-state repair output was truncated at ${settings.MaxOutputTokens} tokens on ${options.finalModel}.`,
        );
      } else {
        const repairedValidation = this.#parseAndValidate(repairResult.completion.text, {
          campaignId: options.campaignId,
          requireTurnSeq: options.requireTurnSeq,
          allowedTurnSeqs: options.allowedTurnSeqs,
          entityContext: options.entityContext,
          scribeState: options.scribeState,
          activeScopedCodes: options.activeScopedCodes,
        });
        if (repairedValidation.parseError !== null) {
          throw new Error(messages.RepairInvalidJson);
        }
        validation = repairedValidation;
      }
    }

    const warnings = [
      ...extraWarnings,
      ...validation.rejectedOps.map((rejected) => `${rejected.path}: ${rejected.reason}`),
    ];

    return Object.freeze({
      validOps: Object.freeze(validation.validOps),
      rejectedOps: Object.freeze(validation.rejectedOps),
      warnings: Object.freeze(warnings),
    });
  }

  /**
   * @param {string} rawText
   * @param {{campaignId: string, requireTurnSeq: boolean, allowedTurnSeqs: ReadonlySet<number> | null, entityContext: object, scribeState: object | null, activeScopedCodes: Readonly<{items: readonly string[], relationships: readonly string[], pacts: readonly string[]}>}} context
   * @returns {Readonly<{parseError: string | null, validOps: readonly object[], rejectedOps: readonly object[]}>}
   * @throws {TypeError | RangeError}
   */
  #parseAndValidate(rawText, context) {
    const settings = WorldStateExtractorService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    const trimmedText = typeof rawText === types.String ? rawText.trim() : settings.EmptyText;
    if (trimmedText.length === settings.Zero) {
      return Object.freeze({
        parseError: messages.EmptyOutput,
        validOps: Object.freeze([]),
        rejectedOps: Object.freeze([]),
      });
    }

    const fenceMatch = settings.FencePattern.exec(trimmedText);
    const jsonSource = fenceMatch !== null ? fenceMatch[settings.One].trim() : trimmedText;

    let parsed;
    try {
      parsed = JSON.parse(jsonSource);
    } catch (parseErr) {
      const detail = parseErr instanceof Error ? parseErr.message : String(parseErr);
      return Object.freeze({
        parseError: `${messages.InvalidJsonPrefix}${detail}`,
        validOps: Object.freeze([]),
        rejectedOps: Object.freeze([]),
      });
    }

    if (!EncounterConfig.isPlainObject(parsed)) {
      return Object.freeze({
        parseError: messages.TopLevelNotObject,
        validOps: Object.freeze([]),
        rejectedOps: Object.freeze([]),
      });
    }

    const topKeys = Object.keys(parsed);
    if (topKeys.length === settings.Zero) {
      return Object.freeze({
        parseError: messages.TopLevelNoKnownKeys,
        validOps: Object.freeze([]),
        rejectedOps: Object.freeze([]),
      });
    }
    for (const topKey of topKeys) {
      if (!settings.AllowedTopLevelKeys.includes(topKey)) {
        return Object.freeze({
          parseError: `${messages.TopLevelUnknownKeyPrefix}${topKey}${messages.TopLevelUnknownKeySuffix}`,
          validOps: Object.freeze([]),
          rejectedOps: Object.freeze([]),
        });
      }
      if (!Array.isArray(parsed[topKey])) {
        return Object.freeze({
          parseError: `${messages.TopLevelNotArrayPrefix}${topKey}${messages.TopLevelNotArraySuffix}`,
          validOps: Object.freeze([]),
          rejectedOps: Object.freeze([]),
        });
      }
    }

    const rawItems = parsed[settings.TopLevelKeys.Items] ?? [];
    const rawRelationships = parsed[settings.TopLevelKeys.Relationships] ?? [];
    const rawPacts = parsed[settings.TopLevelKeys.Pacts] ?? [];

    const validOps = [];
    const rejectedOps = [];
    const pendingRelationPairs = new Set();
    const deactivatedItemCodes = new Set();
    const deactivatedPactCodes = new Set();
    const storeSettings = WorldStateStore.Settings;
    const deltaTypes = WorldStateStore.DeltaType;
    const itemOps = settings.ItemOps;
    const relOps = settings.RelationshipOps;
    const pactOps = settings.PactOps;

    const preparedItems = this.#prepareLaneEntries(
      rawItems,
      settings.TopLevelKeys.Items,
      settings.AllowedItemKeysByOp,
      context,
      rejectedOps,
    );
    const preparedRelationships = this.#prepareLaneEntries(
      rawRelationships,
      settings.TopLevelKeys.Relationships,
      settings.AllowedRelationshipKeysByOp,
      context,
      rejectedOps,
    );
    const preparedPacts = this.#prepareLaneEntries(
      rawPacts,
      settings.TopLevelKeys.Pacts,
      settings.AllowedPactKeysByOp,
      context,
      rejectedOps,
    );

    for (const preparedItem of preparedItems) {
      const { entry, opPath, opName, turnSeq } = preparedItem;

      if (opName === itemOps.Add) {
        const nameCheck = this.#validateRequiredString(entry.name, settings.FieldNames.Name, storeSettings.MaxNameLength);
        if (nameCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: nameCheck.error }));
          continue;
        }
        const holderCheck = this.#resolveOpHolder(entry, context.entityContext, context.scribeState);
        if (holderCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: holderCheck.error }));
          continue;
        }
        const qtyCheck = this.#validateOptionalString(
          entry.quantityText,
          settings.FieldNames.QuantityText,
          storeSettings.MaxQuantityLength,
        );
        if (qtyCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: qtyCheck.error }));
          continue;
        }
        const descCheck = this.#validateOptionalString(
          entry.description,
          settings.FieldNames.Description,
          storeSettings.MaxDescriptionLength,
        );
        if (descCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: descCheck.error }));
          continue;
        }
        const hiddenCheck = this.#validateOptionalBoolean(entry.hidden, settings.FieldNames.Hidden);
        if (hiddenCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: hiddenCheck.error }));
          continue;
        }
        validOps.push(Object.freeze({
          turnSeq,
          delta: {
            type: deltaTypes.ItemAdd,
            name: nameCheck.value,
            holderKind: holderCheck.holder.holderKind,
            holderRef: holderCheck.holder.holderRef,
            holderLabel: holderCheck.holder.holderLabel,
            quantityText: qtyCheck.value ?? settings.EmptyText,
            description: descCheck.value ?? settings.EmptyText,
            hidden: hiddenCheck.value === true,
          },
        }));
        continue;
      }

      const codeCheck = this.#validateCode(
        entry.code,
        storeSettings.CodePatterns.item,
        settings.CodeLabels.Item,
      );
      if (codeCheck.error !== null) {
        rejectedOps.push(Object.freeze({ path: opPath, reason: codeCheck.error }));
        continue;
      }
      const existingItem = this.#store.worldState.getItem(context.campaignId, codeCheck.value);
      if (existingItem === null) {
        const activeList = context.activeScopedCodes.items.length > settings.Zero
          ? context.activeScopedCodes.items.join(settings.CommaSpace)
          : settings.NoneText;
        rejectedOps.push(Object.freeze({
          path: opPath,
          reason: `${messages.UnknownItemCodePrefix}${codeCheck.value}${messages.ActiveItemCodesInfix}${activeList}.`,
        }));
        continue;
      }

      const isMutating =
        opName === itemOps.Move ||
        opName === itemOps.Split ||
        opName === itemOps.Update ||
        opName === itemOps.Remove;
      if (isMutating) {
        if (existingItem.pinned === true) {
          rejectedOps.push(Object.freeze({
            path: opPath,
            reason: `${messages.PinnedItemPrefix}${existingItem.code}${messages.PinnedSuffix}`,
          }));
          continue;
        }
        if (existingItem.status !== ItemStatus.Active || deactivatedItemCodes.has(existingItem.code)) {
          const effectiveStatus = existingItem.status !== ItemStatus.Active ? existingItem.status : ItemStatus.Consumed;
          rejectedOps.push(Object.freeze({
            path: opPath,
            reason: `${messages.InactiveItemPrefix}${existingItem.code}${messages.InactiveItemInfix}${effectiveStatus}${messages.InactiveSuffix}`,
          }));
          continue;
        }
      }

      if (opName === itemOps.Move) {
        const holderCheck = this.#resolveOpHolder(entry, context.entityContext, context.scribeState);
        if (holderCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: holderCheck.error }));
          continue;
        }
        const descCheck = this.#validateOptionalString(
          entry.description,
          settings.FieldNames.Description,
          storeSettings.MaxDescriptionLength,
        );
        if (descCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: descCheck.error }));
          continue;
        }
        const delta = {
          type: deltaTypes.ItemMove,
          code: existingItem.code,
          holderKind: holderCheck.holder.holderKind,
          holderRef: holderCheck.holder.holderRef,
          holderLabel: holderCheck.holder.holderLabel,
        };
        if (descCheck.value !== null && descCheck.value.length > settings.Zero) {
          delta.description = descCheck.value;
        }
        validOps.push(Object.freeze({ turnSeq, delta }));
        continue;
      }

      if (opName === itemOps.Split) {
        let remainingValue = null;
        let remainingError = null;
        if (typeof entry.remaining === types.Number) {
          if (!Number.isFinite(entry.remaining) || entry.remaining < settings.Zero) {
            remainingError = messages.InvalidRemaining;
          } else {
            remainingValue = String(entry.remaining);
          }
        } else if (typeof entry.remaining === types.String) {
          const trimmedRemaining = entry.remaining.trim();
          if (trimmedRemaining.length === settings.Zero) {
            remainingError = messages.InvalidRemaining;
          } else if (Array.from(trimmedRemaining).length > storeSettings.MaxQuantityLength) {
            remainingError = `${messages.RequiredStringPrefix}${settings.FieldNames.Remaining}${messages.MaxLengthInfix}${storeSettings.MaxQuantityLength}${messages.MaxLengthSuffix}`;
          } else {
            remainingValue = trimmedRemaining;
          }
        } else {
          remainingError = messages.InvalidRemaining;
        }
        if (remainingError !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: remainingError }));
          continue;
        }
        if (!Array.isArray(entry.branches) || entry.branches.length === settings.Zero) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: messages.InvalidBranches }));
          continue;
        }
        const validatedBranches = [];
        let branchFailure = null;
        for (let branchIndex = settings.Zero; branchIndex < entry.branches.length; branchIndex += settings.One) {
          const rawBranch = entry.branches[branchIndex];
          const branchErrorPrefix = `${messages.InvalidBranchPrefix}${branchIndex}${messages.InvalidBranchSuffix}`;
          if (!EncounterConfig.isPlainObject(rawBranch)) {
            branchFailure = `${branchErrorPrefix}${messages.EntryNotObject}`;
            break;
          }
          const branchKeyError = this.#findUnknownKeyError(rawBranch, settings.AllowedSplitBranchKeys);
          if (branchKeyError !== null) {
            branchFailure = `${branchErrorPrefix}${branchKeyError}`;
            break;
          }
          const branchHolderCheck = this.#resolveOpHolder(rawBranch, context.entityContext, context.scribeState);
          if (branchHolderCheck.error !== null) {
            branchFailure = `${branchErrorPrefix}${branchHolderCheck.error}`;
            break;
          }
          const branchQtyCheck = this.#validateRequiredString(
            rawBranch.quantityText,
            settings.FieldNames.QuantityText,
            storeSettings.MaxQuantityLength,
          );
          if (branchQtyCheck.error !== null) {
            branchFailure = `${branchErrorPrefix}${branchQtyCheck.error}`;
            break;
          }
          const branchDescCheck = this.#validateOptionalString(
            rawBranch.description,
            settings.FieldNames.Description,
            storeSettings.MaxDescriptionLength,
          );
          if (branchDescCheck.error !== null) {
            branchFailure = `${branchErrorPrefix}${branchDescCheck.error}`;
            break;
          }
          const mappedBranch = {
            holderKind: branchHolderCheck.holder.holderKind,
            holderRef: branchHolderCheck.holder.holderRef,
            holderLabel: branchHolderCheck.holder.holderLabel,
            quantityText: branchQtyCheck.value,
          };
          if (branchDescCheck.value !== null && branchDescCheck.value.length > settings.Zero) {
            mappedBranch.description = branchDescCheck.value;
          }
          validatedBranches.push(mappedBranch);
        }
        if (branchFailure !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: branchFailure }));
          continue;
        }
        if (storeSettings.RetiredRemainingValues.includes(remainingValue.toLowerCase())) {
          deactivatedItemCodes.add(existingItem.code);
        }
        validOps.push(Object.freeze({
          turnSeq,
          delta: {
            type: deltaTypes.ItemSplit,
            code: existingItem.code,
            remainingQuantityText: remainingValue,
            branches: validatedBranches,
          },
        }));
        continue;
      }

      if (opName === itemOps.Update) {
        const nameCheck = this.#validateOptionalString(
          entry.name,
          settings.FieldNames.Name,
          storeSettings.MaxNameLength,
        );
        if (nameCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: nameCheck.error }));
          continue;
        }
        const qtyCheck = this.#validateOptionalString(
          entry.quantityText,
          settings.FieldNames.QuantityText,
          storeSettings.MaxQuantityLength,
        );
        if (qtyCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: qtyCheck.error }));
          continue;
        }
        const descCheck = this.#validateOptionalString(
          entry.description,
          settings.FieldNames.Description,
          storeSettings.MaxDescriptionLength,
        );
        if (descCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: descCheck.error }));
          continue;
        }
        const hasName = nameCheck.value !== null && nameCheck.value.length > settings.Zero;
        const hasQty = qtyCheck.value !== null && qtyCheck.value.length > settings.Zero;
        const hasDesc = descCheck.value !== null && descCheck.value.length > settings.Zero;
        if (!hasName && !hasQty && !hasDesc) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: messages.UpdateNeedsField }));
          continue;
        }
        const delta = {
          type: deltaTypes.ItemUpdate,
          code: existingItem.code,
        };
        if (hasName) {
          delta.name = nameCheck.value;
        }
        if (hasQty) {
          delta.quantityText = qtyCheck.value;
        }
        if (hasDesc) {
          delta.description = descCheck.value;
        }
        validOps.push(Object.freeze({ turnSeq, delta }));
        continue;
      }

      if (opName === itemOps.Remove) {
        const rawStatus = typeof entry.status === types.String
          ? entry.status.trim().toLowerCase()
          : settings.EmptyText;
        if (!settings.ItemRemoveStatuses.includes(rawStatus)) {
          rejectedOps.push(Object.freeze({
            path: opPath,
            reason: `${messages.InvalidRemoveStatusPrefix}${String(entry.status)}${messages.InvalidRemoveStatusSuffix}`,
          }));
          continue;
        }
        const reasonCheck = this.#validateOptionalString(
          entry.reason,
          settings.FieldNames.Reason,
          storeSettings.MaxEndReasonLength,
        );
        if (reasonCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: reasonCheck.error }));
          continue;
        }
        deactivatedItemCodes.add(existingItem.code);
        validOps.push(Object.freeze({
          turnSeq,
          delta: {
            type: deltaTypes.ItemRemove,
            code: existingItem.code,
            status: rawStatus,
            reason: reasonCheck.value ?? settings.EmptyText,
          },
        }));
        continue;
      }

      if (opName === itemOps.Reveal) {
        const targetCheck = this.#validateRequiredString(
          entry.target,
          settings.FieldNames.Target,
          storeSettings.MaxLabelLength,
        );
        if (targetCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: targetCheck.error }));
          continue;
        }
        const revealTarget = targetCheck.value.toLowerCase() === storeSettings.PublicKeyword
          ? storeSettings.PublicKeyword
          : this.#resolveEntityCanonical(targetCheck.value, context.entityContext, context.scribeState).storeToken;
        validOps.push(Object.freeze({
          turnSeq,
          delta: {
            type: deltaTypes.ItemReveal,
            code: existingItem.code,
            target: revealTarget,
          },
        }));
        continue;
      }

      const reasonCheck = this.#validateOptionalString(
        entry.reason,
        settings.FieldNames.Reason,
        storeSettings.MaxEndReasonLength,
      );
      if (reasonCheck.error !== null) {
        rejectedOps.push(Object.freeze({ path: opPath, reason: reasonCheck.error }));
        continue;
      }
      validOps.push(Object.freeze({
        turnSeq,
        delta: {
          type: deltaTypes.ItemConceal,
          code: existingItem.code,
          reason: reasonCheck.value ?? settings.EmptyText,
        },
      }));
    }

    for (const preparedRel of preparedRelationships) {
      const { entry, opPath, opName, turnSeq } = preparedRel;

      if (opName === relOps.Set) {
        const fromCheck = this.#validateRequiredString(entry.from, settings.FieldNames.From, storeSettings.MaxLabelLength);
        if (fromCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: fromCheck.error }));
          continue;
        }
        const toCheck = this.#validateRequiredString(entry.to, settings.FieldNames.To, storeSettings.MaxLabelLength);
        if (toCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: toCheck.error }));
          continue;
        }
        const stanceCheck = this.#validateRequiredString(
          entry.stance,
          settings.FieldNames.Stance,
          storeSettings.MaxStanceLength,
        );
        if (stanceCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: stanceCheck.error }));
          continue;
        }
        const hiddenCheck = this.#validateOptionalBoolean(entry.hidden, settings.FieldNames.Hidden);
        if (hiddenCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: hiddenCheck.error }));
          continue;
        }

        const fromEntity = this.#resolveEntityCanonical(fromCheck.value, context.entityContext, context.scribeState);
        const toEntity = this.#resolveEntityCanonical(toCheck.value, context.entityContext, context.scribeState);
        const existingRelationship = this.#store.worldState.getRelationshipByPair(
          context.campaignId,
          fromEntity.kind,
          fromEntity.ref,
          toEntity.kind,
          toEntity.ref,
        );
        if (existingRelationship !== null && existingRelationship.pinned === true) {
          rejectedOps.push(Object.freeze({
            path: opPath,
            reason: `${messages.PinnedRelationshipPrefix}${existingRelationship.code}${messages.PinnedRelationshipSuffix}`,
          }));
          continue;
        }

        const pairKey = `${fromEntity.kind}${settings.Colon}${fromEntity.ref}${settings.PairArrow}${toEntity.kind}${settings.Colon}${toEntity.ref}`;
        pendingRelationPairs.add(pairKey);

        const delta = {
          type: deltaTypes.RelationSet,
          from: fromEntity.storeToken,
          to: toEntity.storeToken,
          stance: stanceCheck.value,
        };
        if (hiddenCheck.value !== null) {
          delta.hidden = hiddenCheck.value;
        }
        validOps.push(Object.freeze({ turnSeq, delta }));
        continue;
      }

      const hasCode = entry.code !== undefined && entry.code !== null;
      const hasFrom = entry.from !== undefined && entry.from !== null;
      const hasTo = entry.to !== undefined && entry.to !== null;
      let resolvedIdentifier = null;

      if (hasCode) {
        const codeCheck = this.#validateCode(
          entry.code,
          storeSettings.CodePatterns.relationship,
          settings.CodeLabels.Relationship,
        );
        if (codeCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: codeCheck.error }));
          continue;
        }
        const existingByCode = this.#store.worldState.getRelationship(context.campaignId, codeCheck.value);
        if (existingByCode === null) {
          const activeList = context.activeScopedCodes.relationships.length > settings.Zero
            ? context.activeScopedCodes.relationships.join(settings.CommaSpace)
            : settings.NoneText;
          rejectedOps.push(Object.freeze({
            path: opPath,
            reason: `${messages.UnknownRelationCodePrefix}${codeCheck.value}${messages.ActiveRelationCodesInfix}${activeList}.`,
          }));
          continue;
        }
        resolvedIdentifier = { code: existingByCode.code };
      } else if (hasFrom && hasTo) {
        const fromCheck = this.#validateRequiredString(entry.from, settings.FieldNames.From, storeSettings.MaxLabelLength);
        if (fromCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: fromCheck.error }));
          continue;
        }
        const toCheck = this.#validateRequiredString(entry.to, settings.FieldNames.To, storeSettings.MaxLabelLength);
        if (toCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: toCheck.error }));
          continue;
        }
        const fromEntity = this.#resolveEntityCanonical(fromCheck.value, context.entityContext, context.scribeState);
        const toEntity = this.#resolveEntityCanonical(toCheck.value, context.entityContext, context.scribeState);
        const pairKey = `${fromEntity.kind}${settings.Colon}${fromEntity.ref}${settings.PairArrow}${toEntity.kind}${settings.Colon}${toEntity.ref}`;
        const existingByPair = this.#store.worldState.getRelationshipByPair(
          context.campaignId,
          fromEntity.kind,
          fromEntity.ref,
          toEntity.kind,
          toEntity.ref,
        );
        if (existingByPair === null && !pendingRelationPairs.has(pairKey)) {
          rejectedOps.push(Object.freeze({
            path: opPath,
            reason: `${messages.UnknownRelationPairPrefix}${fromEntity.label}${settings.PairArrow}${toEntity.label}${messages.UnknownRelationPairSuffix}`,
          }));
          continue;
        }
        resolvedIdentifier = existingByPair !== null
          ? { code: existingByPair.code }
          : { from: fromEntity.storeToken, to: toEntity.storeToken };
      } else {
        rejectedOps.push(Object.freeze({ path: opPath, reason: messages.MissingRelationTarget }));
        continue;
      }

      if (opName === relOps.Reveal) {
        const targetCheck = this.#validateRequiredString(
          entry.target,
          settings.FieldNames.Target,
          storeSettings.MaxLabelLength,
        );
        if (targetCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: targetCheck.error }));
          continue;
        }
        const revealTarget = targetCheck.value.toLowerCase() === storeSettings.PublicKeyword
          ? storeSettings.PublicKeyword
          : this.#resolveEntityCanonical(targetCheck.value, context.entityContext, context.scribeState).storeToken;
        validOps.push(Object.freeze({
          turnSeq,
          delta: {
            type: deltaTypes.RelationReveal,
            ...resolvedIdentifier,
            target: revealTarget,
          },
        }));
        continue;
      }

      const reasonCheck = this.#validateOptionalString(
        entry.reason,
        settings.FieldNames.Reason,
        storeSettings.MaxEndReasonLength,
      );
      if (reasonCheck.error !== null) {
        rejectedOps.push(Object.freeze({ path: opPath, reason: reasonCheck.error }));
        continue;
      }
      validOps.push(Object.freeze({
        turnSeq,
        delta: {
          type: deltaTypes.RelationConceal,
          ...resolvedIdentifier,
          reason: reasonCheck.value ?? settings.EmptyText,
        },
      }));
    }

    for (const preparedPact of preparedPacts) {
      const { entry, opPath, opName, turnSeq } = preparedPact;

      if (opName === pactOps.Add) {
        const fromCheck = this.#validateRequiredString(entry.from, settings.FieldNames.From, storeSettings.MaxLabelLength);
        if (fromCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: fromCheck.error }));
          continue;
        }
        const toCheck = this.#validateRequiredString(entry.to, settings.FieldNames.To, storeSettings.MaxLabelLength);
        if (toCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: toCheck.error }));
          continue;
        }
        const summaryCheck = this.#validateRequiredString(
          entry.summary,
          settings.FieldNames.Summary,
          storeSettings.MaxSummaryLength,
        );
        if (summaryCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: summaryCheck.error }));
          continue;
        }
        const hiddenCheck = this.#validateOptionalBoolean(entry.hidden, settings.FieldNames.Hidden);
        if (hiddenCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: hiddenCheck.error }));
          continue;
        }
        const fromEntity = this.#resolveEntityCanonical(fromCheck.value, context.entityContext, context.scribeState);
        const toEntity = this.#resolveEntityCanonical(toCheck.value, context.entityContext, context.scribeState);
        validOps.push(Object.freeze({
          turnSeq,
          delta: {
            type: deltaTypes.PactAdd,
            from: fromEntity.storeToken,
            to: toEntity.storeToken,
            summary: summaryCheck.value,
            hidden: hiddenCheck.value === true,
          },
        }));
        continue;
      }

      const codeCheck = this.#validateCode(
        entry.code,
        storeSettings.CodePatterns.pact,
        settings.CodeLabels.Pact,
      );
      if (codeCheck.error !== null) {
        rejectedOps.push(Object.freeze({ path: opPath, reason: codeCheck.error }));
        continue;
      }
      const existingPact = this.#store.worldState.getPact(context.campaignId, codeCheck.value);
      if (existingPact === null) {
        const activeList = context.activeScopedCodes.pacts.length > settings.Zero
          ? context.activeScopedCodes.pacts.join(settings.CommaSpace)
          : settings.NoneText;
        rejectedOps.push(Object.freeze({
          path: opPath,
          reason: `${messages.UnknownPactCodePrefix}${codeCheck.value}${messages.ActivePactCodesInfix}${activeList}.`,
        }));
        continue;
      }

      if (opName === pactOps.Update || opName === pactOps.End) {
        if (existingPact.pinned === true) {
          rejectedOps.push(Object.freeze({
            path: opPath,
            reason: `${messages.PinnedPactPrefix}${existingPact.code}${messages.PinnedSuffix}`,
          }));
          continue;
        }
        if (existingPact.status !== PactStatus.Active || deactivatedPactCodes.has(existingPact.code)) {
          const effectiveStatus = existingPact.status !== PactStatus.Active ? existingPact.status : PactStatus.Ended;
          rejectedOps.push(Object.freeze({
            path: opPath,
            reason: `${messages.InactivePactPrefix}${existingPact.code}${messages.InactiveItemInfix}${effectiveStatus}${messages.InactiveSuffix}`,
          }));
          continue;
        }
      }

      if (opName === pactOps.Update) {
        const summaryCheck = this.#validateRequiredString(
          entry.summary,
          settings.FieldNames.Summary,
          storeSettings.MaxSummaryLength,
        );
        if (summaryCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: summaryCheck.error }));
          continue;
        }
        validOps.push(Object.freeze({
          turnSeq,
          delta: {
            type: deltaTypes.PactUpdate,
            code: existingPact.code,
            summary: summaryCheck.value,
          },
        }));
        continue;
      }

      if (opName === pactOps.End) {
        const rawStatus = typeof entry.status === types.String
          ? entry.status.trim().toLowerCase()
          : settings.EmptyText;
        if (!settings.PactEndStatuses.includes(rawStatus)) {
          rejectedOps.push(Object.freeze({
            path: opPath,
            reason: `${messages.InvalidPactEndStatusPrefix}${String(entry.status)}${messages.InvalidPactEndStatusSuffix}`,
          }));
          continue;
        }
        const reasonCheck = this.#validateOptionalString(
          entry.reason,
          settings.FieldNames.Reason,
          storeSettings.MaxEndReasonLength,
        );
        if (reasonCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: reasonCheck.error }));
          continue;
        }
        deactivatedPactCodes.add(existingPact.code);
        validOps.push(Object.freeze({
          turnSeq,
          delta: {
            type: deltaTypes.PactEnd,
            code: existingPact.code,
            status: rawStatus,
            reason: reasonCheck.value ?? settings.EmptyText,
          },
        }));
        continue;
      }

      if (opName === pactOps.Reveal) {
        const targetCheck = this.#validateRequiredString(
          entry.target,
          settings.FieldNames.Target,
          storeSettings.MaxLabelLength,
        );
        if (targetCheck.error !== null) {
          rejectedOps.push(Object.freeze({ path: opPath, reason: targetCheck.error }));
          continue;
        }
        const revealTarget = targetCheck.value.toLowerCase() === storeSettings.PublicKeyword
          ? storeSettings.PublicKeyword
          : this.#resolveEntityCanonical(targetCheck.value, context.entityContext, context.scribeState).storeToken;
        validOps.push(Object.freeze({
          turnSeq,
          delta: {
            type: deltaTypes.PactReveal,
            code: existingPact.code,
            target: revealTarget,
          },
        }));
        continue;
      }

      const reasonCheck = this.#validateOptionalString(
        entry.reason,
        settings.FieldNames.Reason,
        storeSettings.MaxEndReasonLength,
      );
      if (reasonCheck.error !== null) {
        rejectedOps.push(Object.freeze({ path: opPath, reason: reasonCheck.error }));
        continue;
      }
      validOps.push(Object.freeze({
        turnSeq,
        delta: {
          type: deltaTypes.PactConceal,
          code: existingPact.code,
          reason: reasonCheck.value ?? settings.EmptyText,
        },
      }));
    }

    return Object.freeze({
      parseError: null,
      validOps: Object.freeze(validOps),
      rejectedOps: Object.freeze(rejectedOps),
    });
  }

  /**
   * @param {ReadonlyArray<unknown>} rawEntries
   * @param {string} laneKey
   * @param {Record<string, ReadonlyArray<string>>} allowedKeysByOp
   * @param {{requireTurnSeq: boolean, allowedTurnSeqs: ReadonlySet<number> | null}} context
   * @param {Array<object>} rejectedOps
   * @returns {Array<{entry: Record<string, unknown>, opPath: string, opName: string, turnSeq: number | null, originalIndex: number}>}
   */
  #prepareLaneEntries(rawEntries, laneKey, allowedKeysByOp, context, rejectedOps) {
    const settings = WorldStateExtractorService.Settings;
    const messages = settings.Messages;
    const prepared = [];
    for (let entryIndex = settings.Zero; entryIndex < rawEntries.length; entryIndex += settings.One) {
      const opPath = `${laneKey}[${entryIndex}]`;
      const entry = rawEntries[entryIndex];
      if (!EncounterConfig.isPlainObject(entry)) {
        rejectedOps.push(Object.freeze({ path: opPath, reason: messages.EntryNotObject }));
        continue;
      }
      if (typeof entry.op !== settings.Types.String || entry.op.trim().length === settings.Zero) {
        rejectedOps.push(Object.freeze({ path: opPath, reason: messages.MissingOpField }));
        continue;
      }
      const opName = entry.op.trim().toLowerCase();
      if (!Object.hasOwn(allowedKeysByOp, opName)) {
        rejectedOps.push(Object.freeze({
          path: opPath,
          reason: `${messages.UnsupportedOpPrefix}${entry.op}${messages.UnsupportedOpSuffix}`,
        }));
        continue;
      }
      const unknownKeyError = this.#findUnknownKeyError(entry, allowedKeysByOp[opName]);
      if (unknownKeyError !== null) {
        rejectedOps.push(Object.freeze({ path: opPath, reason: unknownKeyError }));
        continue;
      }
      let turnSeq = null;
      if (context.requireTurnSeq) {
        if (
          typeof entry.turnSeq !== settings.Types.Number ||
          !Number.isSafeInteger(entry.turnSeq) ||
          entry.turnSeq < settings.One ||
          !context.allowedTurnSeqs.has(entry.turnSeq)
        ) {
          const validSeqList = [...context.allowedTurnSeqs].sort((left, right) => left - right).join(settings.CommaSpace);
          rejectedOps.push(Object.freeze({
            path: opPath,
            reason: `${messages.InvalidTurnSeqPrefix}${validSeqList}${messages.InvalidTurnSeqSuffix}`,
          }));
          continue;
        }
        turnSeq = entry.turnSeq;
      }
      prepared.push({
        entry,
        opPath,
        opName,
        turnSeq,
        originalIndex: entryIndex,
      });
    }
    if (context.requireTurnSeq) {
      prepared.sort((left, right) => {
        if (left.turnSeq !== right.turnSeq) {
          return left.turnSeq - right.turnSeq;
        }
        return left.originalIndex - right.originalIndex;
      });
    }
    return prepared;
  }

  /**
   * @param {string} rawName
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} entityContext
   * @param {object | null} scribeState
   * @returns {Readonly<{kind: string, ref: string, label: string, storeToken: string}>}
   * @throws {TypeError | RangeError}
   */
  #resolveEntityCanonical(rawName, entityContext, scribeState) {
    let resolved = WorldStateEntityResolver.resolveEntity(rawName, entityContext);
    if (resolved.kind === EntityRefKind.Subject) {
      const promoted = WorldStateRoster.resolveSubjectIdToEntityRef(resolved.ref, {
        state: scribeState,
        characters: entityContext.characters,
        encounterNpcs: entityContext.encounterNpcs,
        subjects: entityContext.subjects,
      });
      if (promoted.kind !== EntityRefKind.Subject) {
        resolved = promoted;
      }
    }
    const storeToken =
      resolved.kind === EntityRefKind.Character || resolved.kind === EntityRefKind.Npc
        ? resolved.ref
        : resolved.label;
    return Object.freeze({
      kind: resolved.kind,
      ref: resolved.ref,
      label: resolved.label,
      storeToken,
    });
  }

  /**
   * @param {Record<string, unknown>} objectValue
   * @param {ReadonlyArray<string>} allowedKeys
   * @returns {string | null}
   */
  #findUnknownKeyError(objectValue, allowedKeys) {
    const messages = WorldStateExtractorService.Settings.Messages;
    for (const key of Object.keys(objectValue)) {
      if (!allowedKeys.includes(key)) {
        return `${messages.UnknownOpKeyPrefix}${key}${messages.UnknownOpKeySuffix}`;
      }
    }
    return null;
  }

  /**
   * @param {Record<string, unknown>} entry
   * @param {object} entityContext
   * @param {object | null} scribeState
   * @returns {Readonly<{holder: Readonly<{holderKind: string, holderRef: string, holderLabel: string}> | null, error: string | null}>}
   * @throws {TypeError | RangeError}
   */
  #resolveOpHolder(entry, entityContext, scribeState) {
    const settings = WorldStateExtractorService.Settings;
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

    const holderCheck = this.#validateRequiredString(
      entry.holder,
      settings.FieldNames.Holder,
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
      const resolvedEntity = this.#resolveEntityCanonical(cleanHolder, entityContext, scribeState);
      const mappedKind = resolvedEntity.kind === EntityRefKind.Character
        ? ItemHolderKind.Character
        : ItemHolderKind.Npc;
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
        entityContext,
      );
      return Object.freeze({ holder: resolvedPlace, error: null });
    }

    if (
      lowerHolder.startsWith(settings.PlacePrefix) ||
      lowerHolder.startsWith(settings.StoragePrefix) ||
      cleanHolder.includes(settings.Colon)
    ) {
      return Object.freeze({ holder: null, error: messages.StorageOwnerInvalid });
    }
    const containerCheck = this.#validateRequiredString(
      entry.container,
      settings.FieldNames.Container,
      storeSettings.MaxLabelLength,
    );
    if (containerCheck.error !== null) {
      return Object.freeze({ holder: null, error: containerCheck.error });
    }
    const resolvedOwner = this.#resolveEntityCanonical(cleanHolder, entityContext, scribeState);
    const containerSlug = WorldStateEntityResolver.normalizeSlug(containerCheck.value);
    const safeContainerSlug = containerSlug.length > settings.Zero
      ? containerSlug
      : resolverSettings.FallbackSlug;
    const holderRef = `${WorldStateEntityResolver.ownerPrefixForEntity(resolvedOwner.kind, resolvedOwner.ref)}${safeContainerSlug}`;
    const holderLabel = `${resolvedOwner.label}${resolverSettings.OpenContainer}${containerCheck.value}${resolverSettings.CloseContainer}`;
    if (Array.from(holderRef).length > storeSettings.MaxRefLength) {
      return Object.freeze({
        holder: null,
        error: `${messages.StorageHolderRefTooLongPrefix}${storeSettings.MaxRefLength}${messages.MaxLengthSuffix}`,
      });
    }
    if (Array.from(holderLabel).length > storeSettings.MaxLabelLength) {
      return Object.freeze({
        holder: null,
        error: `${messages.StorageHolderLabelTooLongPrefix}${storeSettings.MaxLabelLength}${messages.MaxLengthSuffix}`,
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
   * @param {unknown} rawCode
   * @param {RegExp} pattern
   * @param {string} codeLabel
   * @returns {Readonly<{value: string | null, error: string | null}>}
   */
  #validateCode(rawCode, pattern, codeLabel) {
    const settings = WorldStateExtractorService.Settings;
    const messages = settings.Messages;
    if (typeof rawCode !== settings.Types.String) {
      return Object.freeze({
        value: null,
        error: `${messages.InvalidCodeFormatPrefix}${codeLabel}${messages.InvalidCodeFormatSuffix}`,
      });
    }
    const upperCode = rawCode.trim().toUpperCase();
    const match = pattern.exec(upperCode);
    if (
      match === null ||
      Number.parseInt(match[settings.One], WorldStateStore.Settings.DecimalRadix) < settings.One
    ) {
      return Object.freeze({
        value: null,
        error: `${messages.InvalidCodeFormatPrefix}${codeLabel}${messages.InvalidCodeFormatSuffix}`,
      });
    }
    return Object.freeze({ value: upperCode, error: null });
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {Readonly<{value: string | null, error: string | null}>}
   */
  #validateRequiredString(value, fieldName, maxLength) {
    const settings = WorldStateExtractorService.Settings;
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
  #validateOptionalString(value, fieldName, maxLength) {
    const settings = WorldStateExtractorService.Settings;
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
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {Readonly<{value: boolean | null, error: string | null}>}
   */
  #validateOptionalBoolean(value, fieldName) {
    const settings = WorldStateExtractorService.Settings;
    const messages = settings.Messages;
    if (value === undefined) {
      return Object.freeze({ value: null, error: null });
    }
    if (typeof value !== settings.Types.Boolean) {
      return Object.freeze({
        value: null,
        error: `${messages.RequiredStringPrefix}${fieldName}${messages.BooleanFieldSuffix}`,
      });
    }
    return Object.freeze({ value, error: null });
  }

  /**
   * @param {() => void} work
   * @returns {void}
   * @throws {Error}
   */
  #runTransaction(work) {
    if (typeof this.#store.runTransaction === WorldStateExtractorService.Settings.Types.Function) {
      this.#store.runTransaction(work);
    } else {
      work();
    }
  }

  /**
   * @param {string} campaignId
   * @param {string} mode
   * @param {ReadonlyArray<string>} warnings
   * @param {number} rejectedCount
   * @returns {void}
   */
  #reportWarnings(campaignId, mode, warnings, rejectedCount) {
    const settings = WorldStateExtractorService.Settings;
    if (rejectedCount > settings.Zero || warnings.length > settings.Zero) {
      this.#serverLog?.warn(settings.LogScope.RejectedOps, {
        campaignId,
        mode,
        rejectedCount,
        warnings: [...warnings],
      });
    }
  }

  static {
    Object.freeze(this);
  }
}
