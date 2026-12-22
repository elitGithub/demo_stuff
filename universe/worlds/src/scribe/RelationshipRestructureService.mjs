import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { RequestBudget } from '../engine/RequestBudget.mjs';
import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLog } from '../openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { ConflictError } from '../store/ConflictError.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { RelationshipFacetKind } from '../store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from '../store/enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from '../store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../store/enums/RelationshipMilestoneWeight.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';
import { ScribeAnalyzer } from './ScribeAnalyzer.mjs';
import { WorldStateRoster } from './WorldStateRoster.mjs';

export class RelationshipRestructureService {
  static #EnumLists = Object.freeze({
    FacetKinds: RelationshipFacetKind.AllValues.join(', '),
    FacetStrengths: RelationshipFacetStrength.AllValues.join(', '),
    MilestoneWeights: RelationshipMilestoneWeight.AllValues.join(', '),
    Visibilities: WorldStateVisibility.AllValues.join(', '),
  });

  static SystemPrompt = Object.freeze([
    'You are a relationship structure editor for an ongoing adult fiction roleplay between consenting adult characters.',
    'Restructure ONLY the directed relationships listed in TARGET RELATIONSHIPS into compact JSON.',
    'Return ONLY a single JSON object with these exact top-level keys:',
    '{',
    '  "pairs": [',
    '    {',
    '      "code": "R1",',
    '      "bond": "One concise sentence summarizing the durable core bond.",',
    '      "temperature": "Optional short phrase capturing the current emotional temperature, or empty string.",',
    '      "facets": [',
    `        { "kind": "${RelationshipFacetKind.Trusts}", "strength": "${RelationshipFacetStrength.Steady}", "text": "Concise distinct facet.", "visibility": "${WorldStateVisibility.Hidden}", "pinned": false }`,
    '      ],',
    '      "milestones": [',
    `        { "summary": "Concise defining moment.", "weight": "${RelationshipMilestoneWeight.Core}", "visibility": "${WorldStateVisibility.Hidden}", "pinned": false, "facetIndex": 0 }`,
    '      ]',
    '    },',
    '    { "code": "R2", "skip": true }',
    '  ],',
    '  "warnings": []',
    '}',
    '',
    'Rules:',
    '1. Emit exactly ONE entry for EVERY relationship code in TARGET RELATIONSHIPS. Never omit a code, duplicate a code, or emit codes outside TARGET RELATIONSHIPS.',
    '2. If a relationship is already clean and needs no changes, emit { "code": "R#", "skip": true }.',
    '3. Allowed facet kind values: ' + RelationshipRestructureService.#EnumLists.FacetKinds + '.',
    '4. Allowed facet strength values: ' + RelationshipRestructureService.#EnumLists.FacetStrengths + '.',
    '5. Allowed milestone weight values: ' + RelationshipRestructureService.#EnumLists.MilestoneWeights + '.',
    '6. Allowed visibility values: ' + RelationshipRestructureService.#EnumLists.Visibilities + '.',
    '7. Each milestone facetIndex must be null or a valid zero-based integer index into that pair\'s facets array.',
    '8. Existing pinned milestones marked [pinned] are preserved automatically by code; do not duplicate them.',
    `9. Preserve privacy: emit "visibility": "${WorldStateVisibility.Hidden}" for every facet and milestone on a visibility=${WorldStateVisibility.Hidden} relationship, for any facet or milestone derived from an existing (${WorldStateVisibility.Hidden}) facet or milestone, and for unshared inner feelings. Only emit "visibility": "${WorldStateVisibility.Public}" when the root and source facts are plainly public.`,
    '10. Output valid JSON only. Do not include prose outside the JSON object.',
    ...ContentGuidance.logicLines(),
  ]).join('\n');

  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    PairBatchSize: 8,
    CharacterPageLimit: 50,
    MaxOutputTokens: 4000,
    MaxReasoningHeadroom: 6000,
    MaxRepairDiagnostics: 8,
    SpendStage: SpendStage.Scribe,
    ProgressPhase: 'relationships',
    EmptyText: '',
    BlankLine: '\n\n',
    Colon: ':',
    ColonSpace: ': ',
    CommaSpace: ', ',
    Slash: '/',
    Period: '.',
    PipeJoin: ' | ',
    RelationArrow: ' -> ',
    IndentTwo: '  ',
    IndentFour: '    ',
    BulletPrefix: '- ',
    OpenParen: ' (',
    CloseParen: ')',
    OpenBracket: '[',
    CloseBracket: ']',
    EntityLabelPrefix: 'Entity: ',
    VisibilityPrefix: 'visibility=',
    PinnedMarker: ' [pinned]',
    CommaPinnedMarker: ', [pinned]',
    BondPrefix: 'bond: ',
    TemperaturePrefix: 'temperature: ',
    FacetsHeading: 'existing active facets:',
    MilestonesHeading: 'existing milestones:',
    RoleSystem: 'system',
    RoleUser: 'user',
    FencePattern: /```(?:json)?\s*([\s\S]*?)\s*```/iu,
    JsonObjectSliceStart: '{',
    JsonObjectSliceEnd: '}',
    Types: Object.freeze({
      String: 'string',
      Boolean: 'boolean',
      Number: 'number',
      Object: 'object',
      Function: 'function',
    }),
    Headings: Object.freeze({
      Roster: 'ENTITY ROSTER:',
      TargetPairsPrefix: 'TARGET RELATIONSHIPS (restructure ONLY these ',
      TargetPairsSuffix: ' pairs):',
    }),
    FieldNames: Object.freeze({
      Pairs: 'pairs',
      Code: 'code',
      Skip: 'skip',
      Bond: 'bond',
      Temperature: 'temperature',
      Facets: 'facets',
      Milestones: 'milestones',
      Kind: 'kind',
      Strength: 'strength',
      Text: 'text',
      Visibility: 'visibility',
      Pinned: 'pinned',
      Summary: 'summary',
      Weight: 'weight',
      FacetIndex: 'facetIndex',
    }),
    AllowedConstructorKeys: Object.freeze(['store', 'client', 'modelProvider', 'modelCatalog']),
    AllowedPreviewOptionKeys: Object.freeze(['campaignId', 'onProgress', 'signal']),
    AllowedApplyPayloadKeys: Object.freeze(['pairs']),
    AllowedApplyPairKeys: Object.freeze(['code', 'skip', 'bond', 'temperature', 'facets', 'milestones']),
    AllowedApplyFacetKeys: Object.freeze(['kind', 'strength', 'text', 'visibility', 'pinned']),
    AllowedApplyMilestoneKeys: Object.freeze(['summary', 'weight', 'visibility', 'pinned', 'facetIndex']),
    AllowedResponseKeys: Object.freeze(['pairs', 'warnings']),
    Labels: Object.freeze({
      Constructor: 'RelationshipRestructureService options',
      PreviewOptions: 'RelationshipRestructureService.previewStream options',
      ApplyPayload: 'RelationshipRestructureService.apply payload',
      ApplyPair: 'restructure pair',
      ApplyFacet: 'restructure facet',
      ApplyMilestone: 'restructure milestone',
    }),
    ProgressLabels: Object.freeze({
      AnalyzingPrefix: 'Restructuring relationships (batch ',
      CompletedPrefix: 'Completed relationships (batch ',
      BatchOf: ' of ',
      AnalyzingClose: ')...',
      CompletedClose: ').',
    }),
    RepairBaseLines: Object.freeze([
      'Your previous relationship restructure batch response had schema, coverage, or truncation errors.',
      'Re-output ONLY a single valid JSON object with keys: pairs, warnings.',
      `Allowed facet kinds: ${RelationshipRestructureService.#EnumLists.FacetKinds}.`,
      `Allowed facet strengths: ${RelationshipRestructureService.#EnumLists.FacetStrengths}.`,
      `Allowed milestone weights: ${RelationshipRestructureService.#EnumLists.MilestoneWeights}.`,
      `Allowed visibilities: ${RelationshipRestructureService.#EnumLists.Visibilities}.`,
      `Preserve privacy: emit "visibility": "${WorldStateVisibility.Hidden}" on visibility=${WorldStateVisibility.Hidden} relationships, for facts derived from (${WorldStateVisibility.Hidden}) facets or milestones, and for unshared inner feelings.`,
      'Fix every diagnostic below while covering every target code exactly once:',
    ]),
    Messages: Object.freeze({
      MustBePlainObjectSuffix: ' must be a plain object.',
      MustNotHaveSymbolsSuffix: ' must not have symbol keys.',
      UnknownKeyPrefix: 'Unsupported ',
      UnknownKeyJoin: ' key: ',
      StoreInvalid:
        'store must be a valid StoryStore instance with getCampaign(), getSettings(), setCampaignRelationshipsRestructuredAt(), and worldState relationship methods.',
      ClientInvalid: 'client must be null or an OpenRouterClient with complete().',
      ModelProviderInvalid: 'modelProvider must be null or a function.',
      ModelCatalogInvalid: 'modelCatalog must be null or an object with contextLength().',
      OnProgressInvalid: 'onProgress must be null, undefined, or a function.',
      CampaignIdType: 'campaignId must be a string.',
      CampaignIdEmpty: 'campaignId must be a non-empty string.',
      CampaignNotFoundPrefix: 'Campaign not found: ',
      AlreadyRestructured: 'Campaign relationships have already been restructured.',
      ClientRequired: 'OpenRouterClient is required for RelationshipRestructureService.previewStream().',
      ModelNotConfigured: 'Scribe model is not configured for relationship restructuring.',
      BudgetExceededPrefix: 'Relationship restructure prompt exceeds ',
      BudgetExceededSuffix: ' context limit.',
      BatchTagPrefix: 'batch ',
      TruncatedDiagnostic: 'Previous output was truncated; return a complete, more concise JSON object covering every target code.',
      InvalidJsonDiagnostic: 'Response was not a valid JSON object.',
      RepairFailedPrefix: 'Relationship restructure failed on ',
      RepairBudgetCause: 'repair exceeded context budget.',
      RepairTruncatedPrefix: 'repair output truncated (limit ',
      TokensOnInfix: ' tokens on ',
      CloseParenPeriod: ').',
      RepairInvalidJsonCause: 'repair returned invalid JSON.',
      RepairValidationCausePrefix: 'repair still failed validation: ',
      UnknownTopLevelWarningPrefix: 'Ignored unsupported top-level key "',
      UnknownTopLevelWarningInfix: '" on ',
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
      BooleanFieldPrefix: 'Field "',
      BooleanFieldSuffix: '" must be a boolean.',
      ArrayFieldPrefix: 'Field "',
      ArrayFieldSuffix: '" must be an array.',
      ObjectElementPrefix: 'Element in "',
      ObjectElementSuffix: '" must be a plain object.',
      OutOfBatchCodePrefix: 'Out-of-batch code "',
      OutOfBatchCodeSuffix: '"; restructure only codes in TARGET RELATIONSHIPS.',
      DuplicateCodePrefix: 'Duplicate entry for code "',
      DuplicateCodeSuffix: '".',
      MissingCodePrefix: 'Missing entry for target code "',
      MissingCodeSuffix: '".',
      InvalidEnumPrefix: 'Invalid value for "',
      InvalidEnumInfix: '": ',
      InvalidFacetIndex: 'Field "facetIndex" must be null or a valid zero-based integer index into facets.',
      ApplyArrayPrefix: 'Field "',
      ApplyArraySuffix: '" must be an array.',
      ApplyStringTypePrefix: 'Field "',
      ApplyStringTypeSuffix: '" must be a string.',
      ApplyEmptyStringPrefix: 'Field "',
      ApplyEmptyStringSuffix: '" must be a non-empty string.',
      ApplyNumberTypePrefix: 'Field "',
      ApplyNumberTypeSuffix: '" must be null or a number.',
      ApplyRelationshipNotFoundPrefix: 'Relationship not found for campaign: ',
      InvalidRelationshipCodePrefix: 'Invalid relationship code "',
      InvalidRelationshipCodeSuffix: '"; expected R# format.',
      HiddenRootFacetClampWarning: `Clamped public facet visibility to ${WorldStateVisibility.Hidden} because root relationship is ${WorldStateVisibility.Hidden}.`,
      HiddenRootMilestoneClampWarning: `Clamped public milestone visibility to ${WorldStateVisibility.Hidden} because root relationship is ${WorldStateVisibility.Hidden}.`,
    }),
  });

  #store;
  #client;
  #modelProvider;
  #modelCatalog;

  /**
   * @param {{store: object, client?: object | null, modelProvider?: ((context: {stage: string, campaignId: string}) => string | Promise<string>) | null, modelCatalog?: {contextLength: (modelId: string) => number | null} | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const settings = RelationshipRestructureService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    RelationshipRestructureService.#assertPlainOptions(
      options,
      settings.AllowedConstructorKeys,
      settings.Labels.Constructor,
    );
    const {
      store,
      client = null,
      modelProvider = null,
      modelCatalog = null,
    } = options;

    if (
      store === null ||
      store === undefined ||
      typeof store !== types.Object ||
      Array.isArray(store) ||
      typeof store.getCampaign !== types.Function ||
      typeof store.getSettings !== types.Function ||
      typeof store.setCampaignRelationshipsRestructuredAt !== types.Function ||
      store.worldState === null ||
      store.worldState === undefined ||
      typeof store.worldState !== types.Object ||
      Array.isArray(store.worldState) ||
      typeof store.worldState.listRelationships !== types.Function ||
      typeof store.worldState.getRelationship !== types.Function ||
      typeof store.worldState.upsertRelationship !== types.Function ||
      typeof store.worldState.createFacet !== types.Function ||
      typeof store.worldState.updateFacet !== types.Function ||
      typeof store.worldState.createMilestone !== types.Function ||
      typeof store.worldState.updateMilestone !== types.Function ||
      typeof store.worldState.deleteMilestone !== types.Function ||
      typeof store.worldState.clearTurnSnapshots !== types.Function
    ) {
      throw new TypeError(messages.StoreInvalid);
    }
    if (
      client !== null &&
      (typeof client !== types.Object || Array.isArray(client) || typeof client.complete !== types.Function)
    ) {
      throw new TypeError(messages.ClientInvalid);
    }
    if (modelProvider !== null && typeof modelProvider !== types.Function) {
      throw new TypeError(messages.ModelProviderInvalid);
    }
    if (
      modelCatalog !== null &&
      (typeof modelCatalog !== types.Object || Array.isArray(modelCatalog) || typeof modelCatalog.contextLength !== types.Function)
    ) {
      throw new TypeError(messages.ModelCatalogInvalid);
    }

    this.#store = store;
    this.#client = client;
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
    const settings = RelationshipRestructureService.Settings;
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
    const settings = RelationshipRestructureService.Settings;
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
   * @param {Record<string, unknown>} objectValue
   * @param {ReadonlyArray<string>} allowedKeys
   * @returns {string | null}
   */
  static #findUnknownKeyError(objectValue, allowedKeys) {
    const messages = RelationshipRestructureService.Settings.Messages;
    for (const key of Object.keys(objectValue)) {
      if (!allowedKeys.includes(key)) {
        return `${messages.UnknownEntryKeyPrefix}${key}${messages.UnknownEntryKeySuffix}`;
      }
    }
    return null;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @param {boolean} [allowEmpty]
   * @returns {Readonly<{value: string | null, error: string | null}>}
   */
  static #validateModelText(value, fieldName, maxLength, allowEmpty = false) {
    const settings = RelationshipRestructureService.Settings;
    const messages = settings.Messages;
    if (allowEmpty && (value === undefined || value === null)) {
      return Object.freeze({ value: settings.EmptyText, error: null });
    }
    if (typeof value !== settings.Types.String) {
      const suffix = allowEmpty ? messages.OptionalStringSuffix : messages.RequiredStringSuffix;
      return Object.freeze({
        value: null,
        error: `${messages.RequiredStringPrefix}${fieldName}${suffix}`,
      });
    }
    const trimmed = value.trim();
    if (!allowEmpty && trimmed.length === settings.Zero) {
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
   * @param {boolean} [allowEmpty]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #validateApplyText(value, fieldName, maxLength, allowEmpty = false) {
    const settings = RelationshipRestructureService.Settings;
    const messages = settings.Messages;
    if (allowEmpty && (value === undefined || value === null)) {
      return settings.EmptyText;
    }
    if (typeof value !== settings.Types.String) {
      throw new TypeError(`${messages.ApplyStringTypePrefix}${fieldName}${messages.ApplyStringTypeSuffix}`);
    }
    const trimmed = value.trim();
    if (!allowEmpty && trimmed.length === settings.Zero) {
      throw new RangeError(`${messages.ApplyEmptyStringPrefix}${fieldName}${messages.ApplyEmptyStringSuffix}`);
    }
    if (Array.from(trimmed).length > maxLength) {
      throw new RangeError(
        `${messages.RequiredStringPrefix}${fieldName}${messages.MaxLengthInfix}${maxLength}${messages.MaxLengthSuffix}`,
      );
    }
    return trimmed;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {(candidate: unknown) => boolean} validator
   * @param {string | null} [defaultValue]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #validateApplyEnum(value, fieldName, validator, defaultValue = null) {
    const settings = RelationshipRestructureService.Settings;
    const messages = settings.Messages;
    if (value === undefined && defaultValue !== null) {
      return defaultValue;
    }
    if (typeof value !== settings.Types.String) {
      throw new TypeError(`${messages.ApplyStringTypePrefix}${fieldName}${messages.ApplyStringTypeSuffix}`);
    }
    if (!validator(value)) {
      throw new RangeError(`${messages.InvalidEnumPrefix}${fieldName}${messages.InvalidEnumInfix}${value}`);
    }
    return value;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {boolean} defaultValue
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #validateApplyBoolean(value, fieldName, defaultValue) {
    const settings = RelationshipRestructureService.Settings;
    const messages = settings.Messages;
    if (value === undefined) {
      return defaultValue;
    }
    if (typeof value !== settings.Types.Boolean) {
      throw new TypeError(`${messages.BooleanFieldPrefix}${fieldName}${messages.BooleanFieldSuffix}`);
    }
    return value;
  }

  /**
   * @param {ReadonlyArray<ReadonlyArray<{knowerKind: string, knowerRef: string, knowerLabel: string}>>} knowerLists
   * @returns {Array<{knowerKind: string, knowerRef: string, knowerLabel: string}>}
   */
  static #mergeKnowers(knowerLists) {
    const colon = RelationshipRestructureService.Settings.Colon;
    const seen = new Set();
    const merged = [];
    for (const list of knowerLists) {
      for (const knower of list) {
        const key = `${knower.knowerKind}${colon}${knower.knowerRef}`;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push({
            knowerKind: knower.knowerKind,
            knowerRef: knower.knowerRef,
            knowerLabel: knower.knowerLabel,
          });
        }
      }
    }
    return merged;
  }

  /**
   * @param {string} rawText
   * @returns {Record<string, unknown> | null}
   * @throws {SyntaxError}
   */
  static #parseJsonObject(rawText) {
    const settings = RelationshipRestructureService.Settings;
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
   * @param {((progress: Readonly<{phase: string, batchIndex: number, totalBatches: number, completedPairs: number, totalPairs: number, message: string}>) => void | Promise<void>) | null} onProgress
   * @param {Readonly<{phase: string, batchIndex: number, totalBatches: number, completedPairs: number, totalPairs: number, message: string}>} payload
   * @returns {Promise<void>}
   */
  async #emitProgress(onProgress, payload) {
    if (onProgress !== null) {
      await onProgress(Object.freeze(payload));
    }
  }

  /**
   * @param {string} cleanCampaignId
   * @returns {object}
   * @throws {RangeError}
   */
  #requireCampaign(cleanCampaignId) {
    const campaign = this.#store.getCampaign(cleanCampaignId);
    if (campaign === null || campaign === undefined) {
      throw new RangeError(`${RelationshipRestructureService.Settings.Messages.CampaignNotFoundPrefix}${cleanCampaignId}`);
    }
    return campaign;
  }

  /**
   * @template ResultType
   * @param {() => ResultType} operation
   * @returns {ResultType}
   * @throws {Error}
   */
  #executeAtomic(operation) {
    if (typeof this.#store.runTransaction === RelationshipRestructureService.Settings.Types.Function) {
      return this.#store.runTransaction(operation);
    }
    return operation();
  }

  /**
   * @param {{campaignId: string, onProgress?: ((progress: Readonly<{phase: string, batchIndex: number, totalBatches: number, completedPairs: number, totalPairs: number, message: string}>) => void | Promise<void>) | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{pairs: ReadonlyArray<object>, warnings: readonly string[], alreadyRestructured: boolean}>>}
   * @throws {TypeError | RangeError | AbortError | Error}
   */
  async previewStream(options = {}) {
    const settings = RelationshipRestructureService.Settings;
    const storeSettings = WorldStateStore.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    const fields = settings.FieldNames;
    const progressLabels = settings.ProgressLabels;

    RelationshipRestructureService.#assertPlainOptions(
      options,
      settings.AllowedPreviewOptionKeys,
      settings.Labels.PreviewOptions,
    );
    const {
      campaignId,
      onProgress = null,
      signal = null,
    } = options;

    const cleanCampaignId = RelationshipRestructureService.#validateCampaignId(campaignId);
    if (onProgress !== null && typeof onProgress !== types.Function) {
      throw new TypeError(messages.OnProgressInvalid);
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const campaign = this.#requireCampaign(cleanCampaignId);
    if (campaign.relationshipsRestructuredAt !== null && campaign.relationshipsRestructuredAt !== undefined) {
      return Object.freeze({
        pairs: Object.freeze([]),
        warnings: Object.freeze([]),
        alreadyRestructured: true,
      });
    }

    const allRelationships = [];
    let currentPage = storeSettings.DefaultPage;
    while (true) {
      const pageResult = this.#store.worldState.listRelationships(cleanCampaignId, {
        includeFaded: false,
        page: currentPage,
        pageSize: storeSettings.MaxPageSize,
      });
      allRelationships.push(...pageResult.relationships);
      if (
        allRelationships.length >= pageResult.total ||
        pageResult.relationships.length === settings.Zero
      ) {
        break;
      }
      currentPage += settings.One;
    }

    if (allRelationships.length === settings.Zero) {
      return Object.freeze({
        pairs: Object.freeze([]),
        warnings: Object.freeze([]),
        alreadyRestructured: false,
      });
    }

    if (this.#client === null) {
      throw new Error(messages.ClientRequired);
    }

    const characters = [];
    if (typeof this.#store.listCharacters === types.Function) {
      let afterCursor = null;
      while (true) {
        const charPage = this.#store.listCharacters(cleanCampaignId, {
          includeArchived: true,
          limit: settings.CharacterPageLimit,
          after: afterCursor,
        });
        if (Array.isArray(charPage.items)) {
          characters.push(...charPage.items);
        }
        if (charPage.nextCursor === null || charPage.nextCursor === undefined) {
          break;
        }
        afterCursor = charPage.nextCursor;
      }
    }
    const encounterNpcs = typeof this.#store.listAllEncounterNpcs === types.Function
      ? this.#store.listAllEncounterNpcs(cleanCampaignId)
      : [];

    const seenEntityLabels = new Set();
    for (const character of characters) {
      if (typeof character.name === types.String && character.name.trim().length > settings.Zero) {
        seenEntityLabels.add(character.name.trim().toLowerCase());
      }
    }
    for (const npc of encounterNpcs) {
      if (typeof npc.name === types.String && npc.name.trim().length > settings.Zero) {
        seenEntityLabels.add(npc.name.trim().toLowerCase());
      }
      if (typeof npc.handle === types.String && npc.handle.trim().length > settings.Zero) {
        seenEntityLabels.add(npc.handle.trim().toLowerCase());
      }
    }
    const rosterLines = [...WorldStateRoster.buildLines({ characters, encounterNpcs })];
    for (const relationship of allRelationships) {
      for (const rawLabel of [relationship.fromLabel, relationship.toLabel]) {
        if (typeof rawLabel === types.String) {
          const cleanLabel = rawLabel.trim();
          const lowered = cleanLabel.toLowerCase();
          if (cleanLabel.length > settings.Zero && !seenEntityLabels.has(lowered)) {
            seenEntityLabels.add(lowered);
            rosterLines.push(`${settings.EntityLabelPrefix}${cleanLabel}`);
          }
        }
      }
    }

    const storeSettingsRow = this.#store.getSettings();
    const resolvedSettings = CampaignModelSettings.resolveForCampaign(this.#store, cleanCampaignId, storeSettingsRow);
    const scribeSlot = CampaignModelSettings.Settings.SlotNames.Scribe;
    const primarySampling = resolvedSettings.sampling[scribeSlot]
      ?? CampaignModelSettings.Settings.DefaultSampling[scribeSlot];
    let primaryModel = settings.EmptyText;
    if (this.#modelProvider !== null) {
      const providedModel = await this.#modelProvider({ stage: settings.SpendStage, campaignId: cleanCampaignId });
      primaryModel = typeof providedModel === types.String ? providedModel.trim() : settings.EmptyText;
    } else {
      primaryModel = typeof resolvedSettings.models[scribeSlot] === types.String
        ? resolvedSettings.models[scribeSlot].trim()
        : settings.EmptyText;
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
    const refusalPolicy = RefusalPolicy.isValid(campaign.refusalPolicy)
      ? campaign.refusalPolicy
      : RefusalPolicy.Default;

    const primaryLogContext = ReplyLog.mergeContext(null, ReplyLogAction.RelationshipRestructure, {
      overrideAction: true,
    });
    const repairLogContext = ReplyLog.mergeContext(null, ReplyLogAction.RelationshipRestructureRepair, {
      overrideAction: true,
    });

    const batches = [];
    for (
      let startIndex = settings.Zero;
      startIndex < allRelationships.length;
      startIndex += settings.PairBatchSize
    ) {
      batches.push(allRelationships.slice(startIndex, startIndex + settings.PairBatchSize));
    }

    const totalBatches = batches.length;
    const totalPairs = allRelationships.length;
    let completedPairs = settings.Zero;
    const normalizedPairs = [];
    const warnings = [];
    const maxTokens = settings.MaxOutputTokens;
    const maxReasoningHeadroom = settings.MaxReasoningHeadroom;

    for (
      let batchZeroIndex = settings.Zero;
      batchZeroIndex < totalBatches;
      batchZeroIndex += settings.One
    ) {
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
      const batchRelationships = batches[batchZeroIndex];
      const batchIndex = batchZeroIndex + settings.One;
      const batchTag = `${messages.BatchTagPrefix}${batchIndex}${settings.Slash}${totalBatches}`;

      await this.#emitProgress(onProgress, {
        phase: settings.ProgressPhase,
        batchIndex,
        totalBatches,
        completedPairs,
        totalPairs,
        message: `${progressLabels.AnalyzingPrefix}${batchIndex}${progressLabels.BatchOf}${totalBatches}${progressLabels.AnalyzingClose}`,
      });
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

      const batchByCode = new Map();
      const targetLines = [];
      for (const relationship of batchRelationships) {
        const canonicalCode = relationship.code.trim().toUpperCase();
        batchByCode.set(canonicalCode, relationship);
        const rootPinnedSuffix = relationship.pinned ? settings.PinnedMarker : settings.EmptyText;
        targetLines.push(
          `${relationship.code}${settings.PipeJoin}${relationship.fromLabel}${settings.RelationArrow}${relationship.toLabel}${settings.PipeJoin}${settings.VisibilityPrefix}${relationship.visibility}${rootPinnedSuffix}`,
        );
        targetLines.push(`${settings.IndentTwo}${settings.BondPrefix}${relationship.bond}`);
        if (relationship.temperature.length > settings.Zero) {
          targetLines.push(`${settings.IndentTwo}${settings.TemperaturePrefix}${relationship.temperature}`);
        }
        if (relationship.facets.length > settings.Zero) {
          targetLines.push(`${settings.IndentTwo}${settings.FacetsHeading}`);
          for (const facet of relationship.facets) {
            const facetPinnedSuffix = facet.pinned ? settings.CommaPinnedMarker : settings.EmptyText;
            targetLines.push(
              `${settings.IndentFour}${facet.code}${settings.PipeJoin}${facet.kind}${settings.OpenParen}${facet.strength}${settings.CommaSpace}${facet.visibility}${facetPinnedSuffix}${settings.CloseParen}${settings.ColonSpace}${facet.text}`,
            );
          }
        }
        if (relationship.milestones.length > settings.Zero) {
          targetLines.push(`${settings.IndentTwo}${settings.MilestonesHeading}`);
          for (const milestone of relationship.milestones) {
            const milestonePinnedSuffix = milestone.pinned ? settings.CommaPinnedMarker : settings.EmptyText;
            targetLines.push(
              `${settings.IndentFour}${milestone.code}${settings.PipeJoin}${milestone.weight}${settings.OpenParen}${milestone.visibility}${milestonePinnedSuffix}${settings.CloseParen}${settings.ColonSpace}${milestone.summary}`,
            );
          }
        }
      }

      const targetHeading = `${settings.Headings.TargetPairsPrefix}${batchRelationships.length}${settings.Headings.TargetPairsSuffix}`;
      const promptSections = [];
      if (rosterLines.length > settings.Zero) {
        promptSections.push(ScribeAnalyzer.section(settings.Headings.Roster, rosterLines));
      }
      promptSections.push(ScribeAnalyzer.section(targetHeading, targetLines));
      const userPrompt = promptSections.join(settings.BlankLine);

      /**
       * @param {Record<string, unknown>} parsedJson
       * @returns {Readonly<{diagnostics: readonly string[], validByCode: Map<string, object>, unknownTopKeys: readonly string[], responseWarnings: readonly string[], clampWarnings: readonly string[]}>}
       */
      const validateBatchResponse = (parsedJson) => {
        const diagnostics = [];
        const unknownTopKeys = [];
        const clampWarnings = [];
        for (const topKey of Object.keys(parsedJson)) {
          if (!settings.AllowedResponseKeys.includes(topKey)) {
            unknownTopKeys.push(topKey);
          }
        }
        const responseWarnings = [];
        if (parsedJson.warnings !== undefined) {
          if (!Array.isArray(parsedJson.warnings)) {
            diagnostics.push(messages.WarningsArrayInvalid);
          } else {
            for (const rawWarning of parsedJson.warnings) {
              if (typeof rawWarning !== types.String) {
                diagnostics.push(messages.WarningsArrayInvalid);
              } else if (rawWarning.trim().length > settings.Zero) {
                responseWarnings.push(rawWarning.trim());
              }
            }
          }
        }
        if (!Array.isArray(parsedJson.pairs)) {
          diagnostics.push(messages.MissingPairsArray);
          return Object.freeze({
            diagnostics: Object.freeze(diagnostics),
            validByCode: new Map(),
            unknownTopKeys: Object.freeze(unknownTopKeys),
            responseWarnings: Object.freeze(responseWarnings),
            clampWarnings: Object.freeze(clampWarnings),
          });
        }

        const validByCode = new Map();
        const seenCodes = new Set();

        for (
          let pairIndex = settings.Zero;
          pairIndex < parsedJson.pairs.length;
          pairIndex += settings.One
        ) {
          const entry = parsedJson.pairs[pairIndex];
          if (!EncounterConfig.isPlainObject(entry)) {
            diagnostics.push(`${messages.EntryNotObjectPrefix}${pairIndex}${messages.EntryNotObjectSuffix}`);
            continue;
          }
          const codeCheck = RelationshipRestructureService.#validateModelText(
            entry.code,
            fields.Code,
            storeSettings.MaxLabelLength,
          );
          if (codeCheck.error !== null) {
            diagnostics.push(`${fields.Pairs}${settings.OpenBracket}${pairIndex}${settings.CloseBracket}${settings.ColonSpace}${codeCheck.error}`);
            continue;
          }
          const canonicalCode = codeCheck.value.toUpperCase();
          const targetRel = batchByCode.get(canonicalCode);
          if (targetRel === undefined) {
            diagnostics.push(`${messages.OutOfBatchCodePrefix}${canonicalCode}${messages.OutOfBatchCodeSuffix}`);
            continue;
          }
          if (seenCodes.has(canonicalCode)) {
            diagnostics.push(`${messages.DuplicateCodePrefix}${canonicalCode}${messages.DuplicateCodeSuffix}`);
            continue;
          }
          seenCodes.add(canonicalCode);

          const unknownPairKey = RelationshipRestructureService.#findUnknownKeyError(
            entry,
            settings.AllowedApplyPairKeys,
          );
          if (unknownPairKey !== null) {
            diagnostics.push(`${canonicalCode}${settings.ColonSpace}${unknownPairKey}`);
            continue;
          }

          let skipFlag = false;
          if (entry.skip !== undefined) {
            if (typeof entry.skip !== types.Boolean) {
              diagnostics.push(
                `${canonicalCode}${settings.ColonSpace}${messages.BooleanFieldPrefix}${fields.Skip}${messages.BooleanFieldSuffix}`,
              );
              continue;
            }
            skipFlag = entry.skip;
          }

          if (skipFlag) {
            validByCode.set(
              canonicalCode,
              Object.freeze({
                code: targetRel.code,
                relationshipId: targetRel.id,
                fromLabel: targetRel.fromLabel,
                toLabel: targetRel.toLabel,
                currentBond: targetRel.bond,
                currentTemperature: targetRel.temperature,
                visibility: targetRel.visibility,
                pinned: targetRel.pinned,
                skip: true,
                bond: targetRel.bond,
                temperature: targetRel.temperature,
                facets: Object.freeze([]),
                milestones: Object.freeze([]),
              }),
            );
            continue;
          }

          const bondCheck = RelationshipRestructureService.#validateModelText(
            entry.bond,
            fields.Bond,
            storeSettings.MaxBondLength,
          );
          if (bondCheck.error !== null) {
            diagnostics.push(`${canonicalCode}${settings.ColonSpace}${bondCheck.error}`);
            continue;
          }
          const tempCheck = RelationshipRestructureService.#validateModelText(
            entry.temperature,
            fields.Temperature,
            storeSettings.MaxTemperatureLength,
            true,
          );
          if (tempCheck.error !== null) {
            diagnostics.push(`${canonicalCode}${settings.ColonSpace}${tempCheck.error}`);
            continue;
          }

          const rawFacets = entry.facets === undefined ? [] : entry.facets;
          if (!Array.isArray(rawFacets)) {
            diagnostics.push(
              `${canonicalCode}${settings.ColonSpace}${messages.ArrayFieldPrefix}${fields.Facets}${messages.ArrayFieldSuffix}`,
            );
            continue;
          }
          const parsedFacets = [];
          const entryClampWarnings = [];
          let hasEntryError = false;
          for (const rawFacet of rawFacets) {
            if (!EncounterConfig.isPlainObject(rawFacet)) {
              diagnostics.push(
                `${canonicalCode}${settings.ColonSpace}${messages.ObjectElementPrefix}${fields.Facets}${messages.ObjectElementSuffix}`,
              );
              hasEntryError = true;
              break;
            }
            const unknownFacetKey = RelationshipRestructureService.#findUnknownKeyError(
              rawFacet,
              settings.AllowedApplyFacetKeys,
            );
            if (unknownFacetKey !== null) {
              diagnostics.push(`${canonicalCode}${settings.ColonSpace}${unknownFacetKey}`);
              hasEntryError = true;
              break;
            }
            if (!RelationshipFacetKind.isValid(rawFacet.kind)) {
              diagnostics.push(
                `${canonicalCode}${settings.ColonSpace}${messages.InvalidEnumPrefix}${fields.Kind}${messages.InvalidEnumInfix}${String(rawFacet.kind)}`,
              );
              hasEntryError = true;
              break;
            }
            const facetStrength = rawFacet.strength === undefined
              ? RelationshipFacetStrength.Steady
              : rawFacet.strength;
            if (!RelationshipFacetStrength.isValid(facetStrength)) {
              diagnostics.push(
                `${canonicalCode}${settings.ColonSpace}${messages.InvalidEnumPrefix}${fields.Strength}${messages.InvalidEnumInfix}${String(rawFacet.strength)}`,
              );
              hasEntryError = true;
              break;
            }
            const textCheck = RelationshipRestructureService.#validateModelText(
              rawFacet.text,
              fields.Text,
              storeSettings.MaxFacetTextLength,
            );
            if (textCheck.error !== null) {
              diagnostics.push(`${canonicalCode}${settings.ColonSpace}${textCheck.error}`);
              hasEntryError = true;
              break;
            }
            const rawFacetVisibility = rawFacet.visibility === undefined
              ? targetRel.visibility
              : rawFacet.visibility;
            if (!WorldStateVisibility.isValid(rawFacetVisibility)) {
              diagnostics.push(
                `${canonicalCode}${settings.ColonSpace}${messages.InvalidEnumPrefix}${fields.Visibility}${messages.InvalidEnumInfix}${String(rawFacet.visibility)}`,
              );
              hasEntryError = true;
              break;
            }
            let facetVisibility = rawFacetVisibility;
            if (
              targetRel.visibility === WorldStateVisibility.Hidden &&
              facetVisibility === WorldStateVisibility.Public
            ) {
              facetVisibility = WorldStateVisibility.Hidden;
              entryClampWarnings.push(`${canonicalCode}${settings.ColonSpace}${messages.HiddenRootFacetClampWarning}`);
            }
            const facetPinned = rawFacet.pinned === undefined ? false : rawFacet.pinned;
            if (typeof facetPinned !== types.Boolean) {
              diagnostics.push(
                `${canonicalCode}${settings.ColonSpace}${messages.BooleanFieldPrefix}${fields.Pinned}${messages.BooleanFieldSuffix}`,
              );
              hasEntryError = true;
              break;
            }
            parsedFacets.push(Object.freeze({
              kind: rawFacet.kind,
              strength: facetStrength,
              text: textCheck.value,
              visibility: facetVisibility,
              pinned: facetPinned,
            }));
          }
          if (hasEntryError) {
            continue;
          }

          const rawMilestones = entry.milestones === undefined ? [] : entry.milestones;
          if (!Array.isArray(rawMilestones)) {
            diagnostics.push(
              `${canonicalCode}${settings.ColonSpace}${messages.ArrayFieldPrefix}${fields.Milestones}${messages.ArrayFieldSuffix}`,
            );
            continue;
          }
          const parsedMilestones = [];
          for (const rawMilestone of rawMilestones) {
            if (!EncounterConfig.isPlainObject(rawMilestone)) {
              diagnostics.push(
                `${canonicalCode}${settings.ColonSpace}${messages.ObjectElementPrefix}${fields.Milestones}${messages.ObjectElementSuffix}`,
              );
              hasEntryError = true;
              break;
            }
            const unknownMilestoneKey = RelationshipRestructureService.#findUnknownKeyError(
              rawMilestone,
              settings.AllowedApplyMilestoneKeys,
            );
            if (unknownMilestoneKey !== null) {
              diagnostics.push(`${canonicalCode}${settings.ColonSpace}${unknownMilestoneKey}`);
              hasEntryError = true;
              break;
            }
            const summaryCheck = RelationshipRestructureService.#validateModelText(
              rawMilestone.summary,
              fields.Summary,
              storeSettings.MaxMilestoneSummaryLength,
            );
            if (summaryCheck.error !== null) {
              diagnostics.push(`${canonicalCode}${settings.ColonSpace}${summaryCheck.error}`);
              hasEntryError = true;
              break;
            }
            const milestoneWeight = rawMilestone.weight === undefined
              ? RelationshipMilestoneWeight.Notable
              : rawMilestone.weight;
            if (!RelationshipMilestoneWeight.isValid(milestoneWeight)) {
              diagnostics.push(
                `${canonicalCode}${settings.ColonSpace}${messages.InvalidEnumPrefix}${fields.Weight}${messages.InvalidEnumInfix}${String(rawMilestone.weight)}`,
              );
              hasEntryError = true;
              break;
            }
            const rawMilestoneVisibility = rawMilestone.visibility === undefined
              ? targetRel.visibility
              : rawMilestone.visibility;
            if (!WorldStateVisibility.isValid(rawMilestoneVisibility)) {
              diagnostics.push(
                `${canonicalCode}${settings.ColonSpace}${messages.InvalidEnumPrefix}${fields.Visibility}${messages.InvalidEnumInfix}${String(rawMilestone.visibility)}`,
              );
              hasEntryError = true;
              break;
            }
            let milestoneVisibility = rawMilestoneVisibility;
            if (
              targetRel.visibility === WorldStateVisibility.Hidden &&
              milestoneVisibility === WorldStateVisibility.Public
            ) {
              milestoneVisibility = WorldStateVisibility.Hidden;
              entryClampWarnings.push(`${canonicalCode}${settings.ColonSpace}${messages.HiddenRootMilestoneClampWarning}`);
            }
            const milestonePinned = rawMilestone.pinned === undefined ? false : rawMilestone.pinned;
            if (typeof milestonePinned !== types.Boolean) {
              diagnostics.push(
                `${canonicalCode}${settings.ColonSpace}${messages.BooleanFieldPrefix}${fields.Pinned}${messages.BooleanFieldSuffix}`,
              );
              hasEntryError = true;
              break;
            }
            let facetIndex = null;
            if (rawMilestone.facetIndex !== undefined && rawMilestone.facetIndex !== null) {
              if (
                typeof rawMilestone.facetIndex !== types.Number ||
                !Number.isInteger(rawMilestone.facetIndex) ||
                rawMilestone.facetIndex < settings.Zero ||
                rawMilestone.facetIndex >= parsedFacets.length
              ) {
                diagnostics.push(`${canonicalCode}${settings.ColonSpace}${messages.InvalidFacetIndex}`);
                hasEntryError = true;
                break;
              }
              facetIndex = rawMilestone.facetIndex;
            }
            parsedMilestones.push(Object.freeze({
              summary: summaryCheck.value,
              weight: milestoneWeight,
              visibility: milestoneVisibility,
              pinned: milestonePinned,
              facetIndex,
            }));
          }
          if (hasEntryError) {
            continue;
          }

          clampWarnings.push(...entryClampWarnings);
          validByCode.set(
            canonicalCode,
            Object.freeze({
              code: targetRel.code,
              relationshipId: targetRel.id,
              fromLabel: targetRel.fromLabel,
              toLabel: targetRel.toLabel,
              currentBond: targetRel.bond,
              currentTemperature: targetRel.temperature,
              visibility: targetRel.visibility,
              pinned: targetRel.pinned,
              skip: false,
              bond: bondCheck.value,
              temperature: tempCheck.value,
              facets: Object.freeze(parsedFacets),
              milestones: Object.freeze(parsedMilestones),
            }),
          );
        }

        for (const targetRel of batchRelationships) {
          const canonicalCode = targetRel.code.trim().toUpperCase();
          if (!seenCodes.has(canonicalCode)) {
            diagnostics.push(`${messages.MissingCodePrefix}${canonicalCode}${messages.MissingCodeSuffix}`);
          }
        }

        return Object.freeze({
          diagnostics: Object.freeze(diagnostics),
          validByCode,
          unknownTopKeys: Object.freeze(unknownTopKeys),
          responseWarnings: Object.freeze(responseWarnings),
          clampWarnings: Object.freeze(clampWarnings),
        });
      };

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
          const attemptSystemPrompt = ContentGuidance.withLogicRetry(
            RelationshipRestructureService.SystemPrompt,
            nonExplicit,
          );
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
            maxReasoningHeadroom,
            stage: settings.SpendStage,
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
      const initialTruncated = completion.truncated === true;
      const parsedInitial = initialTruncated
        ? null
        : RelationshipRestructureService.#parseJsonObject(completion.text);
      const initialValidation = parsedInitial === null ? null : validateBatchResponse(parsedInitial);

      let finalOutcome = initialValidation;
      const needsRepair =
        initialTruncated ||
        parsedInitial === null ||
        initialValidation.diagnostics.length > settings.Zero;

      if (needsRepair) {
        const repairDiagnostics = initialTruncated
          ? [messages.TruncatedDiagnostic]
          : (parsedInitial === null ? [messages.InvalidJsonDiagnostic] : initialValidation.diagnostics);
        const repairInstructions = [
          ...settings.RepairBaseLines,
          ...repairDiagnostics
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
          campaignId: cleanCampaignId,
          logContext: repairLogContext,
          signal,
        });
        AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

        if (repairResult.skippedBudget === true) {
          throw new Error(`${messages.RepairFailedPrefix}${batchTag}${settings.ColonSpace}${messages.RepairBudgetCause}`);
        }
        if (repairResult.completion === null || repairResult.completion.truncated === true) {
          throw new Error(
            `${messages.RepairFailedPrefix}${batchTag}${settings.ColonSpace}${messages.RepairTruncatedPrefix}${maxTokens}${messages.TokensOnInfix}${routed.finalModel}${messages.CloseParenPeriod}`,
          );
        }
        const parsedRepair = RelationshipRestructureService.#parseJsonObject(repairResult.completion.text);
        if (parsedRepair === null) {
          throw new Error(`${messages.RepairFailedPrefix}${batchTag}${settings.ColonSpace}${messages.RepairInvalidJsonCause}`);
        }
        const repairValidation = validateBatchResponse(parsedRepair);
        if (repairValidation.diagnostics.length > settings.Zero) {
          const joinedDiagnostics = repairValidation.diagnostics
            .slice(settings.Zero, settings.MaxRepairDiagnostics)
            .join(settings.PipeJoin);
          throw new Error(
            `${messages.RepairFailedPrefix}${batchTag}${settings.ColonSpace}${messages.RepairValidationCausePrefix}${joinedDiagnostics}`,
          );
        }
        finalOutcome = repairValidation;
      }

      for (const responseWarning of finalOutcome.responseWarnings) {
        warnings.push(responseWarning);
      }
      for (const clampWarning of finalOutcome.clampWarnings) {
        warnings.push(clampWarning);
      }
      for (const unknownKey of finalOutcome.unknownTopKeys) {
        warnings.push(
          `${messages.UnknownTopLevelWarningPrefix}${unknownKey}${messages.UnknownTopLevelWarningInfix}${batchTag}${settings.Period}`,
        );
      }
      for (const targetRel of batchRelationships) {
        const canonicalCode = targetRel.code.trim().toUpperCase();
        normalizedPairs.push(finalOutcome.validByCode.get(canonicalCode));
      }

      completedPairs += batchRelationships.length;
      await this.#emitProgress(onProgress, {
        phase: settings.ProgressPhase,
        batchIndex,
        totalBatches,
        completedPairs,
        totalPairs,
        message: `${progressLabels.CompletedPrefix}${batchIndex}${progressLabels.BatchOf}${totalBatches}${progressLabels.CompletedClose}`,
      });
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
    }

    return Object.freeze({
      pairs: Object.freeze(normalizedPairs),
      warnings: Object.freeze(warnings),
      alreadyRestructured: false,
    });
  }

  /**
   * @param {string} campaignId
   * @param {{pairs: ReadonlyArray<object>}} approvedPayload
   * @returns {Readonly<{pairsUpdated: number, pairsSkipped: number, facetsCreated: number, milestonesCreated: number, milestonesReplaced: number, relationshipsRestructuredAt: string}>}
   * @throws {TypeError | RangeError | ConflictError | Error}
   */
  apply(campaignId, approvedPayload) {
    const settings = RelationshipRestructureService.Settings;
    const storeSettings = WorldStateStore.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    const fields = settings.FieldNames;

    const cleanCampaignId = RelationshipRestructureService.#validateCampaignId(campaignId);
    const campaign = this.#requireCampaign(cleanCampaignId);
    if (campaign.relationshipsRestructuredAt !== null && campaign.relationshipsRestructuredAt !== undefined) {
      throw new ConflictError(messages.AlreadyRestructured);
    }

    RelationshipRestructureService.#assertPlainOptions(
      approvedPayload,
      settings.AllowedApplyPayloadKeys,
      settings.Labels.ApplyPayload,
    );
    if (!Array.isArray(approvedPayload.pairs)) {
      throw new TypeError(`${messages.ApplyArrayPrefix}${fields.Pairs}${messages.ApplyArraySuffix}`);
    }

    const seenCodes = new Set();
    const seenRelationshipIds = new Set();
    const validatedPairs = [];
    for (const rawPair of approvedPayload.pairs) {
      RelationshipRestructureService.#assertPlainOptions(
        rawPair,
        settings.AllowedApplyPairKeys,
        settings.Labels.ApplyPair,
      );
      const cleanCode = RelationshipRestructureService.#validateApplyText(
        rawPair.code,
        fields.Code,
        storeSettings.MaxLabelLength,
      ).toUpperCase();
      if (!storeSettings.CodePatterns.relationship.test(cleanCode)) {
        throw new RangeError(
          `${messages.InvalidRelationshipCodePrefix}${cleanCode}${messages.InvalidRelationshipCodeSuffix}`,
        );
      }
      if (seenCodes.has(cleanCode)) {
        throw new RangeError(`${messages.DuplicateCodePrefix}${cleanCode}${messages.DuplicateCodeSuffix}`);
      }
      seenCodes.add(cleanCode);

      const existingRel = this.#store.worldState.getRelationship(cleanCampaignId, cleanCode);
      if (existingRel === null) {
        throw new RangeError(`${messages.ApplyRelationshipNotFoundPrefix}${cleanCode}`);
      }
      if (seenRelationshipIds.has(existingRel.id)) {
        throw new RangeError(`${messages.DuplicateCodePrefix}${cleanCode}${messages.DuplicateCodeSuffix}`);
      }
      seenRelationshipIds.add(existingRel.id);

      const skipFlag = RelationshipRestructureService.#validateApplyBoolean(rawPair.skip, fields.Skip, false);
      if (skipFlag) {
        validatedPairs.push(Object.freeze({
          code: cleanCode,
          skip: true,
        }));
        continue;
      }

      const cleanBond = RelationshipRestructureService.#validateApplyText(
        rawPair.bond,
        fields.Bond,
        storeSettings.MaxBondLength,
      );
      const cleanTemperature = RelationshipRestructureService.#validateApplyText(
        rawPair.temperature,
        fields.Temperature,
        storeSettings.MaxTemperatureLength,
        true,
      );

      const rawFacets = rawPair.facets === undefined ? [] : rawPair.facets;
      if (!Array.isArray(rawFacets)) {
        throw new TypeError(`${messages.ApplyArrayPrefix}${fields.Facets}${messages.ApplyArraySuffix}`);
      }
      const validatedFacets = [];
      for (const rawFacet of rawFacets) {
        RelationshipRestructureService.#assertPlainOptions(
          rawFacet,
          settings.AllowedApplyFacetKeys,
          settings.Labels.ApplyFacet,
        );
        const facetKind = RelationshipRestructureService.#validateApplyEnum(
          rawFacet.kind,
          fields.Kind,
          RelationshipFacetKind.isValid,
        );
        const facetStrength = RelationshipRestructureService.#validateApplyEnum(
          rawFacet.strength,
          fields.Strength,
          RelationshipFacetStrength.isValid,
          RelationshipFacetStrength.Steady,
        );
        const facetText = RelationshipRestructureService.#validateApplyText(
          rawFacet.text,
          fields.Text,
          storeSettings.MaxFacetTextLength,
        );
        const facetVisibility = RelationshipRestructureService.#validateApplyEnum(
          rawFacet.visibility,
          fields.Visibility,
          WorldStateVisibility.isValid,
          existingRel.visibility,
        );
        const facetPinned = RelationshipRestructureService.#validateApplyBoolean(
          rawFacet.pinned,
          fields.Pinned,
          false,
        );
        validatedFacets.push(Object.freeze({
          kind: facetKind,
          strength: facetStrength,
          text: facetText,
          visibility: facetVisibility,
          pinned: facetPinned,
        }));
      }

      const rawMilestones = rawPair.milestones === undefined ? [] : rawPair.milestones;
      if (!Array.isArray(rawMilestones)) {
        throw new TypeError(`${messages.ApplyArrayPrefix}${fields.Milestones}${messages.ApplyArraySuffix}`);
      }
      const validatedMilestones = [];
      for (const rawMilestone of rawMilestones) {
        RelationshipRestructureService.#assertPlainOptions(
          rawMilestone,
          settings.AllowedApplyMilestoneKeys,
          settings.Labels.ApplyMilestone,
        );
        const milestoneSummary = RelationshipRestructureService.#validateApplyText(
          rawMilestone.summary,
          fields.Summary,
          storeSettings.MaxMilestoneSummaryLength,
        );
        const milestoneWeight = RelationshipRestructureService.#validateApplyEnum(
          rawMilestone.weight,
          fields.Weight,
          RelationshipMilestoneWeight.isValid,
          RelationshipMilestoneWeight.Notable,
        );
        const milestoneVisibility = RelationshipRestructureService.#validateApplyEnum(
          rawMilestone.visibility,
          fields.Visibility,
          WorldStateVisibility.isValid,
          existingRel.visibility,
        );
        const milestonePinned = RelationshipRestructureService.#validateApplyBoolean(
          rawMilestone.pinned,
          fields.Pinned,
          false,
        );
        let facetIndex = null;
        if (rawMilestone.facetIndex !== undefined && rawMilestone.facetIndex !== null) {
          if (typeof rawMilestone.facetIndex !== types.Number) {
            throw new TypeError(`${messages.ApplyNumberTypePrefix}${fields.FacetIndex}${messages.ApplyNumberTypeSuffix}`);
          }
          if (
            !Number.isInteger(rawMilestone.facetIndex) ||
            rawMilestone.facetIndex < settings.Zero ||
            rawMilestone.facetIndex >= validatedFacets.length
          ) {
            throw new RangeError(messages.InvalidFacetIndex);
          }
          facetIndex = rawMilestone.facetIndex;
        }
        validatedMilestones.push(Object.freeze({
          summary: milestoneSummary,
          weight: milestoneWeight,
          visibility: milestoneVisibility,
          pinned: milestonePinned,
          facetIndex,
        }));
      }

      validatedPairs.push(Object.freeze({
        code: cleanCode,
        skip: false,
        bond: cleanBond,
        temperature: cleanTemperature,
        facets: Object.freeze(validatedFacets),
        milestones: Object.freeze(validatedMilestones),
      }));
    }

    const nowIso = new Date().toISOString();
    return this.#executeAtomic(() => {
      const freshCampaign = this.#requireCampaign(cleanCampaignId);
      if (freshCampaign.relationshipsRestructuredAt !== null && freshCampaign.relationshipsRestructuredAt !== undefined) {
        throw new ConflictError(messages.AlreadyRestructured);
      }

      let pairsUpdated = settings.Zero;
      let pairsSkipped = settings.Zero;
      let facetsCreated = settings.Zero;
      let milestonesCreated = settings.Zero;
      let milestonesReplaced = settings.Zero;

      for (const pair of validatedPairs) {
        if (pair.skip) {
          pairsSkipped += settings.One;
          continue;
        }
        const existingRel = this.#store.worldState.getRelationship(cleanCampaignId, pair.code);
        if (existingRel === null) {
          throw new RangeError(`${messages.ApplyRelationshipNotFoundPrefix}${pair.code}`);
        }

        const existingKnowers = RelationshipRestructureService.#mergeKnowers([existingRel.knowers]);

        this.#store.worldState.upsertRelationship(cleanCampaignId, {
          fromKind: existingRel.fromKind,
          fromRef: existingRel.fromRef,
          fromLabel: existingRel.fromLabel,
          toKind: existingRel.toKind,
          toRef: existingRel.toRef,
          toLabel: existingRel.toLabel,
          bond: pair.bond,
          temperature: pair.temperature,
          visibility: existingRel.visibility,
          knowers: existingKnowers,
          pinned: existingRel.pinned,
          needsReview: false,
          roundCharacterId: null,
          respectPinned: false,
        });

        const replacedHiddenKnowerLists = [];
        const seenMilestoneSummaries = new Set();
        for (const existingMilestone of existingRel.milestones) {
          if (!existingMilestone.pinned) {
            const deleted = this.#store.worldState.deleteMilestone(cleanCampaignId, existingMilestone.id);
            if (deleted) {
              milestonesReplaced += settings.One;
              if (existingMilestone.visibility === WorldStateVisibility.Hidden) {
                replacedHiddenKnowerLists.push(existingMilestone.knowers);
              }
            }
          } else {
            seenMilestoneSummaries.add(existingMilestone.summary.trim().toLowerCase());
            if (existingMilestone.needsReview === true) {
              this.#store.worldState.updateMilestone(cleanCampaignId, existingMilestone.id, {
                needsReview: false,
                respectPinned: false,
              });
            }
          }
        }

        const hiddenKnowers = RelationshipRestructureService.#mergeKnowers([
          [
            {
              knowerKind: existingRel.fromKind,
              knowerRef: existingRel.fromRef,
              knowerLabel: existingRel.fromLabel,
            },
          ],
          existingRel.knowers,
          ...replacedHiddenKnowerLists,
        ]);

        const activeFacetByKey = new Map();
        for (const existingFacet of existingRel.facets) {
          if (existingFacet.status === RelationshipFacetStatus.Active) {
            const existingKey = `${existingFacet.kind}${settings.Colon}${existingFacet.text.trim().toLowerCase()}`;
            if (!activeFacetByKey.has(existingKey)) {
              activeFacetByKey.set(existingKey, existingFacet);
            }
          }
        }

        const facetIdByIndex = [];
        for (const facet of pair.facets) {
          const dedupeKey = `${facet.kind}${settings.Colon}${facet.text.toLowerCase()}`;
          const existingFacet = activeFacetByKey.get(dedupeKey);
          if (existingFacet !== undefined) {
            if (!existingFacet.pinned) {
              const facetKnowers = facet.visibility === WorldStateVisibility.Hidden
                ? RelationshipRestructureService.#mergeKnowers([existingFacet.knowers, hiddenKnowers])
                : [];
              const updatedFacet = this.#store.worldState.updateFacet(cleanCampaignId, existingFacet.id, {
                strength: facet.strength,
                visibility: facet.visibility,
                knowers: facetKnowers,
                pinned: facet.pinned,
                needsReview: false,
                respectPinned: false,
              });
              activeFacetByKey.set(dedupeKey, updatedFacet ?? existingFacet);
            } else if (existingFacet.needsReview === true) {
              const clearedFacet = this.#store.worldState.updateFacet(cleanCampaignId, existingFacet.id, {
                needsReview: false,
                respectPinned: false,
              });
              activeFacetByKey.set(dedupeKey, clearedFacet ?? existingFacet);
            }
            facetIdByIndex.push(existingFacet.id);
            continue;
          }
          const createdFacet = this.#store.worldState.createFacet(cleanCampaignId, existingRel.id, {
            kind: facet.kind,
            strength: facet.strength,
            text: facet.text,
            visibility: facet.visibility,
            knowers: facet.visibility === WorldStateVisibility.Hidden ? hiddenKnowers : [],
            pinned: facet.pinned,
            needsReview: false,
          });
          activeFacetByKey.set(dedupeKey, createdFacet);
          facetIdByIndex.push(createdFacet.id);
          facetsCreated += settings.One;
        }

        for (const milestone of pair.milestones) {
          const normalizedSummary = milestone.summary.trim().toLowerCase();
          if (seenMilestoneSummaries.has(normalizedSummary)) {
            continue;
          }
          seenMilestoneSummaries.add(normalizedSummary);
          const linkedFacetId = milestone.facetIndex === null
            ? null
            : facetIdByIndex[milestone.facetIndex];
          this.#store.worldState.createMilestone(cleanCampaignId, existingRel.id, {
            facetId: linkedFacetId,
            day: null,
            sceneNumber: null,
            turnSeq: null,
            summary: milestone.summary,
            weight: milestone.weight,
            visibility: milestone.visibility,
            knowers: milestone.visibility === WorldStateVisibility.Hidden ? hiddenKnowers : [],
            pinned: milestone.pinned,
            needsReview: false,
          });
          milestonesCreated += settings.One;
        }

        pairsUpdated += settings.One;
      }

      this.#store.worldState.clearTurnSnapshots(cleanCampaignId);
      this.#store.setCampaignRelationshipsRestructuredAt(cleanCampaignId, nowIso);

      return Object.freeze({
        pairsUpdated,
        pairsSkipped,
        facetsCreated,
        milestonesCreated,
        milestonesReplaced,
        relationshipsRestructuredAt: nowIso,
      });
    });
  }

  /**
   * @param {string} campaignId
   * @returns {Readonly<{dismissed: boolean, relationshipsRestructuredAt: string}>}
   * @throws {TypeError | RangeError | Error}
   */
  dismiss(campaignId) {
    const cleanCampaignId = RelationshipRestructureService.#validateCampaignId(campaignId);
    const nowIso = new Date().toISOString();
    return this.#executeAtomic(() => {
      const freshCampaign = this.#requireCampaign(cleanCampaignId);
      if (
        freshCampaign.relationshipsRestructuredAt !== null &&
        freshCampaign.relationshipsRestructuredAt !== undefined
      ) {
        return Object.freeze({
          dismissed: true,
          relationshipsRestructuredAt: freshCampaign.relationshipsRestructuredAt,
        });
      }
      this.#store.worldState.clearTurnSnapshots(cleanCampaignId);
      this.#store.setCampaignRelationshipsRestructuredAt(cleanCampaignId, nowIso);
      return Object.freeze({
        dismissed: true,
        relationshipsRestructuredAt: nowIso,
      });
    });
  }

  static {
    Object.freeze(this);
  }
}
