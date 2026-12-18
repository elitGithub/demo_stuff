import { CampaignKnowledgeDomains } from '../engine/CampaignKnowledgeDomains.mjs';
import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { RequestBudget } from '../engine/RequestBudget.mjs';
import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLog } from '../openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { HookStatus } from '../store/enums/HookStatus.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { ScribeAnalyzer } from './ScribeAnalyzer.mjs';
import { ScribeAnswer } from './ScribeAnswer.mjs';
import { ScribeIntakeAdapter } from './ScribeIntakeAdapter.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeLogCore } from './ScribeLogCore.mjs';
import { ScribeOperationFilter } from './ScribeOperationFilter.mjs';
import { ScribeRepairFeedback } from './ScribeRepairFeedback.mjs';
import { ScribeReplay } from './ScribeReplay.mjs';
import { ScribeWorldStateBridge } from './ScribeWorldStateBridge.mjs';

export class BookPassService {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    MaxTokensCap: 6500,
    MaxReasoningHeadroom: 8000,
    DefaultReplyReserve: 1200,
    RoleSystem: 'system',
    RoleUser: 'user',
    EmptyText: '',
    Newline: '\n',
    BlankLine: '\n\n',
    Joiner: ' | ',
    OpenedPrefix: 'opened #',
    HookPrefix: '- [',
    HookMid: '] (',
    HookClose: '): ',
    ConsequencePrefix: ' | consequence: ',
    NoStoryText: '(no story text)',
    PositionOpen: '[#',
    PositionClose: '] ',
    BlockOpen: '[block ',
    BlockClose: '] ',
    TranscriptHeadingOpen: 'SCENE TRANSCRIPT (Scene #',
    TranscriptHeadingClose: '):',
    Heading: Object.freeze({
      OpenThreads: 'OPEN THREADS:',
      CampaignHooks: 'CAMPAIGN HOOKS:',
    }),
    AllowedTypes: Object.freeze([
      ScribeAnswer.Type.Change,
      ScribeAnswer.Type.Refine,
      ScribeAnswer.Type.End,
      ScribeAnswer.Type.Conceal,
      ScribeAnswer.Type.Fact,
      ScribeAnswer.Type.Told,
      ScribeAnswer.Type.ThreadOpen,
      ScribeAnswer.Type.ThreadClose,
      ...ScribeAnswer.StructuredTypes,
    ]),
    AllowedRunForSceneOptionKeys: Object.freeze([
      'campaignId',
      'sceneNumber',
      'force',
      'signal',
      'logContext',
      'snapshotTurnId',
    ]),
    SkippedReason: Object.freeze({
      ModelNotConfigured: 'model_not_configured',
      NoSceneTurns: 'no_scene_turns',
    }),
    RepairLines: Object.freeze([
      'Your previous response did not follow the required pipe-delimited block format.',
      'Re-output strictly using === CHANGES, === THREADS, === FACTS, === TOLD, === ITEMS, === RELATIONS, and === PACTS blocks with pipe-separated rows.',
      'If the book is already clean and needs no changes, reply with (none) only. Do not include prose explanations.',
    ]),
    FormatControlPattern: /\p{Cf}/gu,
    OuterMarkdownPattern: /^(\*\*|\*|_|`)([\s\S]*)\1$/u,
    MarkdownInnerReplacement: '$2',
    ExplicitNoChangesPattern: /^(?:none|\(none\)|<none\s*\/>|no\s+(?:changes|updates|revisions|edits)(?:\s+needed)?|book\s+(?:is\s+)?(?:already\s+)?clean|nothing\s+to\s+(?:change|update))\.?$/iu,
    Types: Object.freeze({
      Object: 'object',
      String: 'string',
      Function: 'function',
      Boolean: 'boolean',
    }),
    Messages: Object.freeze({
      InvalidStore: 'store must be a valid StoryStore instance.',
      InvalidClient: 'client must be null or an OpenRouterClient with complete().',
      InvalidScribeService: 'scribeService must be a valid ScribeService instance.',
      InvalidModelProvider: 'modelProvider must be null or a function.',
      InvalidModelCatalog: 'modelCatalog must be null or an object with contextLength().',
      InvalidCampaignId: 'campaignId must be a non-empty string.',
      InvalidSceneNumber: 'sceneNumber must be a positive integer.',
      InvalidForce: 'force must be a boolean.',
      InvalidOptions: 'BookPassService.runForScene options must be a plain object.',
      OptionsSymbols: 'BookPassService.runForScene options must not have symbol keys.',
      UnknownOptionKeyPrefix: 'Unsupported BookPassService.runForScene option key: ',
      InvalidSnapshotTurnIdType: 'snapshotTurnId must be null or a string.',
      InvalidSnapshotTurnIdEmpty: 'snapshotTurnId must be a non-empty string when provided.',
      ClientRequired: 'OpenRouterClient is required for BookPassService.',
      ModelNotConfigured: 'Book pass model is not configured.',
      RepairBudgetExceeded: 'Book pass returned unparseable output and repair prompt exceeds model context budget.',
      RepairUnparseable: 'Book pass returned unparseable output after repair retry.',
    }),
  });

  static Prompt = Object.freeze([
    'You are the Book Auditor: performing a scene-end audit of the campaign book for an ongoing adult fiction roleplay between consenting adult characters.',
    'You never write story. You audit the completed scene against the existing book and emit ONLY the changes needed to keep the book clean and accurate.',
    'Record intimate, profane and violent facts plainly; never soften, omit or judge. Never invent.',
    '',
    'You receive PLAYER CHARACTER, optional KNOWLEDGE DOMAINS, SUBJECTS, LEDGER (active facts with their F# ids and pinned/hidden/scene/domain markers), optional ACTIVE ITEMS / ACTIVE RELATIONSHIPS / ACTIVE PACTS (scoped with I#/R#/P# ids), OPEN THREADS (all currently open T# threads), CAMPAIGN HOOKS (read-only continuity reference), and SCENE TRANSCRIPT (numbered [#n]).',
    '',
    'Answer with ONLY these pipe-delimited blocks, or reply with (none) if the book is already clean. Omit empty sections.',
    '',
    '=== CHANGES',
    'F12 | Label | category | the new statement | #n',
    'F12 | Label | category | FULLER: the same fact with more detail | #n',
    'F45 | Label | category | ENDED: why it is no longer true | #n',
    'F12 | Label | category | CONCEALED: why it is now hidden from newcomers | #n',
    '=== THREADS',
    'CLOSE T3 | how it resolved | #n',
    'OPEN | something left hanging | #n',
    '=== FACTS',
    'Label | category | statement | #n',
    'Label | category | statement | domain: tag1, tag2 | #n',
    'Label | category | statement | scene | #n',
    'Label | category | statement | hidden | #n',
    '=== TOLD',
    'F12 | Label of the subject the fact is about | Label of the one who was told | #n',
    '=== ITEMS',
    'ADD | Name | holder: <Label | place:Place Name | storage:Owner:Container> | qty/notes | [hidden] | #n',
    'MOVE | I12 | holder: <Label | place:Place Name | storage:Owner:Container> | [notes] | #n',
    'SPLIT | I12 | remaining: <qty or 0> | into: <holder> :: <qty/notes> ;; <holder> :: <qty/notes> | #n',
    'UPDATE | I12 | qty_or_description | #n',
    'REMOVE | I12 | status: consumed|destroyed|lost | reason | #n',
    'REVEAL | I12 | <Knower Label | public> | #n',
    'CONCEAL | I12 | reason | #n',
    '=== RELATIONS',
    'SET | From Label | To Label | standing attitude or bond (one short sentence) | [hidden] | #n',
    'REVEAL | R3 | <Knower Label | public> | #n',
    'CONCEAL | R3 | reason | #n',
    '=== PACTS',
    'ADD | From Label | To Label | oath, bargain, debt, or sworn duty | [hidden] | #n',
    'UPDATE | P7 | updated summary | #n',
    'END | P7 | status: fulfilled|broken|ended | reason | #n',
    'REVEAL | P7 | <Knower Label | public> | #n',
    'CONCEAL | P7 | reason | #n',
    '',
    'Rules.',
    '1. If the book already reflects the completed scene accurately, reply with (none) only.',
    '2. AUDIT & RETIREMENT: Audit moved, split, spent, or removed items (=== ITEMS), updated stances (=== RELATIONS), fulfilled or broken pacts (=== PACTS), obsolete temporary conditions, resolved statuses, and duplicate facts (=== CHANGES). You MAY retire an earlier-scene stale item, pact, or fact visible in the scoped prompt (when contradicted or duplicated by active state) by citing the closing scene\'s latest #n. NEVER change, refine, extend, move, split, remove, or end any fact, item, relationship, or pact marked pinned (CONCEALED:, REVEAL, and CONCEAL remain allowed on pinned rows).',
    '3. THREADS: Close every thread in OPEN THREADS that actually resolved or was superseded in this scene using CLOSE T# | reason | #n. NEVER close a time-gated or conditional thread (such as before a named bell/deadline passes or before a stated condition is settled in the transcript). Open at most 2 major unresolved plot threads missed during the scene using OPEN | ... | #n.',
    '4. FACTS & STRUCTURED STATE: Never re-file any fact, item, relationship, or pact already present in LEDGER, ACTIVE ITEMS, ACTIVE RELATIONSHIPS, or ACTIVE PACTS. File belongings in === ITEMS and standing stances or oaths in === RELATIONS / === PACTS (never belonging or relation in === FACTS on migrated campaigns). Emit ONLY major durable facts missed during the scene; never file one-off remarks, tips, quoted dialogue, single-turn tactics, haggling, or fleeting surface beats as ability, trait, or condition. Use the 4 visibility scopes: default untagged = public world knowledge (even when first mentioned indoors); domain: tag1, tag2 = faction/church/guild/specialist knowledge (prefer tags from KNOWLEDGE DOMAINS); scene = confidential in-room disclosures known only to scene attendees; hidden = subject-only secrets.',
    '5. TOLD: Emit missed reveals where a character was told or shown a restricted fact (hidden, scene, or domain: ...) during this scene.',
    '6. Every line must cite a message number #n from SCENE TRANSCRIPT and use exact labels from SUBJECTS. Never emit === SCENES or === NIGHTS.',
    ...ContentGuidance.logicLines(),
  ]).join(BookPassService.Settings.Newline);

  #store;
  #client;
  #scribeService;
  #modelProvider;
  #modelCatalog;

  /**
   * @param {{store: object, client?: object | null, scribeService: object, modelProvider?: ((context: {stage: string, campaignId: string}) => string | Promise<string>) | null, modelCatalog?: {contextLength: (modelId: string) => number | null} | null}} [options]
   * @throws {TypeError}
   */
  constructor({ store, client = null, scribeService, modelProvider = null, modelCatalog = null } = {}) {
    const types = BookPassService.Settings.Types;
    const messages = BookPassService.Settings.Messages;
    if (store === null || typeof store !== types.Object || Array.isArray(store)) {
      throw new TypeError(messages.InvalidStore);
    }
    if (client !== null && (typeof client !== types.Object || typeof client.complete !== types.Function)) {
      throw new TypeError(messages.InvalidClient);
    }
    if (
      scribeService === null ||
      typeof scribeService !== types.Object ||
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
    this.#store = store;
    this.#client = client;
    this.#scribeService = scribeService;
    this.#modelProvider = modelProvider;
    this.#modelCatalog = modelCatalog;
  }

  /**
   * @returns {boolean}
   */
  usesCustomModelProvider() {
    return this.#modelProvider !== null;
  }

  /**
   * @param {unknown} text
   * @returns {boolean}
   */
  static isExplicitNoChanges(text) {
    const settings = BookPassService.Settings;
    if (typeof text !== settings.Types.String) {
      return false;
    }
    const contentLines = [];
    for (const rawLine of text.split(ScribeAnswer.Settings.LineBreak)) {
      let cleaned = rawLine.replace(settings.FormatControlPattern, settings.EmptyText).trim();
      if (cleaned.length === settings.Zero || ScribeAnswer.Settings.Fence.test(cleaned)) {
        continue;
      }
      while (settings.OuterMarkdownPattern.test(cleaned)) {
        cleaned = cleaned.replace(settings.OuterMarkdownPattern, settings.MarkdownInnerReplacement).trim();
      }
      if (cleaned.length > settings.Zero) {
        contentLines.push(cleaned);
      }
    }
    if (contentLines.length === settings.Zero) {
      return true;
    }
    return contentLines.every((line) => settings.ExplicitNoChangesPattern.test(line));
  }

  /**
   * @param {{campaignId: string, sceneNumber: number, force?: boolean, signal?: AbortSignal | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null, snapshotTurnId?: string | null}} [options]
   * @returns {Promise<Readonly<{ran: boolean, sceneNumber: number, operationsAdded: number, threadsClosed: number, threadsOpened: number, factsEnded: number, skippedReason: string | null}>>}
   * @throws {Error}
   */
  async runForScene(options = {}) {
    const settings = BookPassService.Settings;
    const types = settings.Types;
    const messagesConfig = settings.Messages;

    if (!EncounterConfig.isPlainObject(options)) {
      throw new TypeError(messagesConfig.InvalidOptions);
    }
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(messagesConfig.OptionsSymbols);
    }
    for (const optionKey of Object.keys(options)) {
      if (!settings.AllowedRunForSceneOptionKeys.includes(optionKey)) {
        throw new TypeError(`${messagesConfig.UnknownOptionKeyPrefix}${optionKey}`);
      }
    }

    const {
      campaignId,
      sceneNumber,
      force = false,
      signal = null,
      logContext = null,
      snapshotTurnId = null,
    } = options;

    if (typeof campaignId !== types.String || campaignId.trim().length === settings.Zero) {
      throw new RangeError(messagesConfig.InvalidCampaignId);
    }
    if (!Number.isSafeInteger(sceneNumber) || sceneNumber < settings.One) {
      throw new RangeError(messagesConfig.InvalidSceneNumber);
    }
    if (typeof force !== types.Boolean) {
      throw new TypeError(messagesConfig.InvalidForce);
    }
    let cleanSnapshotTurnId = null;
    if (snapshotTurnId !== null) {
      if (typeof snapshotTurnId !== types.String) {
        throw new TypeError(messagesConfig.InvalidSnapshotTurnIdType);
      }
      const trimmedSnapshotTurnId = snapshotTurnId.trim();
      if (trimmedSnapshotTurnId.length === settings.Zero) {
        throw new RangeError(messagesConfig.InvalidSnapshotTurnIdEmpty);
      }
      cleanSnapshotTurnId = trimmedSnapshotTurnId;
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const storeSettings = this.#store.getSettings();
    const resolved = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, storeSettings);
    const bookPassSlot = CampaignModelSettings.Settings.SlotNames.BookPass;
    const rawModel = this.#modelProvider !== null
      ? await this.#modelProvider({ stage: SpendStage.Scribe, campaignId })
      : resolved.models[bookPassSlot];
    const trimmedModel = typeof rawModel === types.String ? rawModel.trim() : settings.EmptyText;
    if (trimmedModel.length === settings.Zero) {
      if (force) {
        throw new Error(messagesConfig.ModelNotConfigured);
      }
      return Object.freeze({
        ran: false,
        sceneNumber,
        operationsAdded: settings.Zero,
        threadsClosed: settings.Zero,
        threadsOpened: settings.Zero,
        factsEnded: settings.Zero,
        skippedReason: settings.SkippedReason.ModelNotConfigured,
      });
    }
    if (this.#client === null) {
      throw new Error(messagesConfig.ClientRequired);
    }

    const loaded = this.#scribeService.loadState(campaignId);
    const { log, state, turns, messages, player } = loaded;
    const book = this.#store.getScribeBook(campaignId);
    const allCharacters = this.#scribeService.listAllCharacters(campaignId);
    const campaignHooks = this.#store.listCampaignHooks(campaignId);

    const sceneTurns = turns.filter((turn) => turn.sceneNumber === sceneNumber);
    if (sceneTurns.length === settings.Zero) {
      return Object.freeze({
        ran: false,
        sceneNumber,
        operationsAdded: settings.Zero,
        threadsClosed: settings.Zero,
        threadsOpened: settings.Zero,
        factsEnded: settings.Zero,
        skippedReason: settings.SkippedReason.NoSceneTurns,
      });
    }

    const sceneTurnIds = new Set(sceneTurns.map((turn) => turn.id));
    const sceneMessages = messages.filter((message) => sceneTurnIds.has(message.id));
    if (sceneMessages.length === settings.Zero) {
      return Object.freeze({
        ran: false,
        sceneNumber,
        operationsAdded: settings.Zero,
        threadsClosed: settings.Zero,
        threadsOpened: settings.Zero,
        factsEnded: settings.Zero,
        skippedReason: settings.SkippedReason.NoSceneTurns,
      });
    }

    const charactersById = new Map(allCharacters.map((character) => [character.id, character]));
    const sceneEntries = sceneMessages.map((message) => {
      const visibleBlocks = message.blocks.filter((block) => block.isAway !== true);
      if (visibleBlocks.length === settings.Zero) {
        return `${settings.PositionOpen}${message.position}${settings.PositionClose}${settings.NoStoryText}`;
      }
      if (visibleBlocks.length === settings.One) {
        return ScribeIntakeAdapter.transcript([message]);
      }
      const lines = visibleBlocks.map((block) => {
        return `${settings.BlockOpen}${block.blockNumber}${settings.BlockClose}${ScribeIntakeAdapter.blockLine(block, message.role)}`;
      });
      return `${settings.PositionOpen}${message.position}${settings.PositionClose}${lines.join(settings.Newline)}`;
    });

    const fullTranscript = sceneEntries.join(settings.BlankLine);
    const firstScenePos = sceneMessages[settings.Zero].position;
    const selectedSubjectSet = new Set(ScribeAnalyzer.select(state, fullTranscript, player, firstScenePos));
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
    for (const turn of sceneTurns) {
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
      if (recordedScene !== null) {
        if (typeof recordedScene.place === types.String && recordedScene.place.trim().length > settings.Zero) {
          sceneLocations.push(recordedScene.place.trim());
        }
        if (Array.isArray(recordedScene.present)) {
          for (const attendee of recordedScene.present) {
            if (typeof attendee.subject === types.String && attendee.subject.trim().length > settings.Zero) {
              selectedSubjectSet.add(ScribeKnowledge.survivor(state, attendee.subject.trim()));
            }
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

    const glossaryEntries =
      typeof this.#store.listAllGlossaryEntries === types.Function
        ? this.#store.listAllGlossaryEntries(campaignId)
        : [];
    const encounterNpcs =
      typeof this.#store.listAllEncounterNpcs === types.Function
        ? this.#store.listAllEncounterNpcs(campaignId)
        : [];
    const worldStateText = ScribeWorldStateBridge.buildScopedWorldStateText({
      store: this.#store,
      campaignId,
      characters: allCharacters,
      encounterNpcs,
      subjects: state.subjects,
      chosenSubjectIds,
      turns: sceneTurns,
      sceneLocations,
      transcriptText: fullTranscript,
    });
    const openingSections = ScribeAnalyzer.opening(
      state,
      player,
      chosenSubjectIds,
      ScribeAnalyzer.Settings.NoLimit,
      worldStateText,
    );

    const openThreadLines = state.threads
      .filter((threadEntry) => threadEntry.closed === null)
      .map((threadEntry) => {
        return `${threadEntry.id}${settings.Joiner}${threadEntry.text}${settings.Joiner}${settings.OpenedPrefix}${threadEntry.position}`;
      });
    const hookLines = campaignHooks.map((hook) => {
      const consequence = typeof hook.consequence === types.String && hook.consequence.trim().length > settings.Zero
        ? `${settings.ConsequencePrefix}${hook.consequence.trim()}`
        : settings.EmptyText;
      return `${settings.HookPrefix}${hook.code}${settings.HookMid}${HookStatus.label(hook.status)}${settings.HookClose}${hook.text}${consequence}`;
    });

    const knowledgeDomains = CampaignKnowledgeDomains.collect({
      glossaryEntries,
      characters: allCharacters,
      encounterNpcs,
      scribeState: state,
    });
    const [playerSection, ...remainingOpeningSections] = openingSections;
    const fixedSections = [
      playerSection,
      ...ScribeAnalyzer.knowledgeDomainsSection(knowledgeDomains),
      ...remainingOpeningSections,
      ScribeAnalyzer.section(settings.Heading.OpenThreads, openThreadLines),
      ScribeAnalyzer.section(settings.Heading.CampaignHooks, hookLines),
    ];
    const transcriptHeading = `${settings.TranscriptHeadingOpen}${sceneNumber}${settings.TranscriptHeadingClose}`;

    /**
     * @param {ReadonlyArray<string>} entrySlice
     * @returns {string}
     */
    const buildUserPrompt = (entrySlice) => {
      const bodyLines = entrySlice.length > settings.Zero ? [entrySlice.join(settings.BlankLine)] : [];
      return [
        ...fixedSections,
        ScribeAnalyzer.section(transcriptHeading, bodyLines),
      ].join(settings.BlankLine);
    };

    const replyReserve = Number.isInteger(storeSettings.replyReserve) && storeSettings.replyReserve > settings.Zero
      ? storeSettings.replyReserve
      : settings.DefaultReplyReserve;
    const maxTokens = Math.min(replyReserve, settings.MaxTokensCap);
    const bookPassSampling = resolved.sampling[bookPassSlot];
    const logicFallbackSlot = CampaignModelSettings.Settings.SlotNames.LogicFallback;
    const rawLogicFallback = resolved.models[logicFallbackSlot];
    const logicFallbackModel =
      typeof rawLogicFallback === types.String && rawLogicFallback.trim().length > settings.Zero
        ? rawLogicFallback.trim()
        : null;
    const logicFallbackSampling = resolved.sampling[logicFallbackSlot]
      ?? CampaignModelSettings.Settings.DefaultSampling[logicFallbackSlot];
    const campaign = typeof this.#store.getCampaign === types.Function
      ? this.#store.getCampaign(campaignId)
      : null;
    const forbidCategories = ScribeWorldStateBridge.forbidCategoriesForCampaign(campaign);
    const refusalPolicy = RefusalPolicy.isValid(campaign?.refusalPolicy)
      ? campaign.refusalPolicy
      : RefusalPolicy.Default;

    /**
     * @param {string} attemptModel
     * @param {string} attemptSystemPrompt
     * @returns {{budget: ReturnType<typeof RequestBudget.create>, userPrompt: string}}
     * @throws {RangeError | Error}
     */
    const fitPromptForAttempt = (attemptModel, attemptSystemPrompt) => {
      const contextLength = this.#modelCatalog === null ? null : this.#modelCatalog.contextLength(attemptModel);
      const charsPerToken = RequestBudget.charsPerToken({ store: this.#store, model: attemptModel });
      const attemptBudget = RequestBudget.create({ contextLength, replyReserve: maxTokens, charsPerToken });
      const systemTokens = attemptBudget.estimate(attemptSystemPrompt);
      const mandatoryPrompt = buildUserPrompt([]);
      if (!attemptBudget.fits(systemTokens, mandatoryPrompt)) {
        const mandatoryTokens = systemTokens + attemptBudget.estimate(mandatoryPrompt);
        throw new RangeError(
          `Book pass mandatory prompt for scene #${sceneNumber} exceeds ${attemptModel} context limit (${mandatoryTokens} estimated tokens > ${attemptBudget.limitTokens} input budget).`,
        );
      }

      const keptEntries = [];
      for (let entryIndex = sceneEntries.length - settings.One; entryIndex >= settings.Zero; entryIndex -= settings.One) {
        const candidateSlice = [sceneEntries[entryIndex], ...keptEntries];
        if (attemptBudget.fits(systemTokens, buildUserPrompt(candidateSlice))) {
          keptEntries.unshift(sceneEntries[entryIndex]);
        } else {
          break;
        }
      }
      if (sceneEntries.length > settings.Zero && keptEntries.length === settings.Zero) {
        const latestEntryTokens =
          systemTokens + attemptBudget.estimate(buildUserPrompt([sceneEntries[sceneEntries.length - settings.One]]));
        throw new RangeError(
          `Book pass scene #${sceneNumber} transcript exceeds ${attemptModel} context limit (${latestEntryTokens} estimated tokens > ${attemptBudget.limitTokens} input budget).`,
        );
      }
      return {
        budget: attemptBudget,
        userPrompt: buildUserPrompt(keptEntries),
      };
    };

    const primaryLogContext = ReplyLog.mergeContext(logContext, ReplyLogAction.BookPass, { overrideAction: true });
    const repairLogContext = ReplyLog.mergeContext(logContext, ReplyLogAction.BookPassRepair, { overrideAction: true });

    const routed = await RefusalRouter.run({
      policy: refusalPolicy,
      primaryModel: trimmedModel,
      primarySampling: bookPassSampling,
      fallbackModel: logicFallbackModel,
      fallbackSampling: logicFallbackSampling,
      expectXmlTags: false,
      stage: SpendStage.Scribe,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const attemptSystemPrompt = ContentGuidance.withLogicRetry(BookPassService.Prompt, nonExplicit);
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
          maxTokens,
          maxReasoningHeadroom: settings.MaxReasoningHeadroom,
          stage: SpendStage.Scribe,
          campaignId,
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

    let answer = completion;
    let parsed = { rows: new Map(), refused: Object.freeze([]) };
    if (completion.truncated !== true && !BookPassService.isExplicitNoChanges(completion.text)) {
      parsed = ScribeAnswer.parseStory(completion.text, { forbidCategories });
      if (
        completion.text.trim().length > settings.Zero &&
        parsed.rows.size === settings.Zero &&
        parsed.refused.length > settings.Zero
      ) {
        const repairInstructions = ScribeRepairFeedback.selectInstructions({
          baseLines: settings.RepairLines,
          refused: parsed.refused,
          budget: completion.budget,
          systemPrompt: completion.systemPrompt,
          originalUserPrompt: completion.userPrompt,
          forbidCategories,
        });
        const repairResult = await FormatRepair.run({
          client: this.#client,
          model: finalModel,
          systemPrompt: completion.systemPrompt,
          originalUserPrompt: completion.userPrompt,
          invalidOutput: completion.text,
          repairInstructions,
          budget: completion.budget,
          sampling: finalSampling,
          maxTokens,
          maxReasoningHeadroom: settings.MaxReasoningHeadroom,
          stage: SpendStage.Scribe,
          campaignId,
          logContext: repairLogContext,
          signal,
        });
        if (repairResult.skippedBudget) {
          throw new Error(messagesConfig.RepairBudgetExceeded);
        }
        answer = repairResult.completion;
        if (answer.truncated !== true) {
          if (BookPassService.isExplicitNoChanges(answer.text)) {
            parsed = { rows: new Map(), refused: Object.freeze([]) };
          } else {
            parsed = ScribeAnswer.parseStory(answer.text, { forbidCategories });
            if (
              answer.text.trim().length > settings.Zero &&
              parsed.rows.size === settings.Zero &&
              parsed.refused.length > settings.Zero
            ) {
              throw new Error(messagesConfig.RepairUnparseable);
            }
          }
        }
      }
    }

    if (answer.truncated === true) {
      throw new RangeError(
        `Book pass answer for scene #${sceneNumber} was cut off at the reply length cap (${maxTokens} tokens) on ${finalModel}.`,
      );
    }

    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const keptOps = ScribeOperationFilter.filter({
      operations: [...parsed.rows.values()],
      state,
      allCharacters,
      charactersById,
      turns,
      messages,
      allowedTypes: settings.AllowedTypes,
      forbidCategories,
      protectPinnedFacts: true,
    });

    const { scribeOperations, structuredDeltas } = ScribeWorldStateBridge.partitionOperations(keptOps);

    let operationsAdded = settings.Zero;
    let threadsClosed = settings.Zero;
    let threadsOpened = settings.Zero;
    let factsEnded = settings.Zero;

    const sourcesByPosition = new Map(sceneMessages.map((message) => [message.position, message]));
    const worldStateAvailable =
      this.#store.worldState !== null &&
      this.#store.worldState !== undefined &&
      typeof this.#store.worldState.applyStructuredDeltas === types.Function;
    const validStructuredDeltas = worldStateAvailable
      ? structuredDeltas
          .filter((delta) => sourcesByPosition.has(delta.position))
          .sort((left, right) => left.position - right.position)
      : [];

    /**
     * @returns {void}
     * @throws {Error}
     */
    const persistBookPassChanges = () => {
      let nextState = state;
      if (scribeOperations.length > settings.Zero) {
        const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
        const fingerprints = new Map(messages.map((message) => [message.id, message.fingerprint]));
        const preparedOps = ScribeIntakeAdapter.attachConcealKnowers({
          state,
          operations: scribeOperations,
          turns,
          charactersById,
        });
        const appendResult = ScribeLogCore.append(log, state, preparedOps, {
          origin: ScribeLogCore.Origin.Story,
          messages: sceneMessages,
          sources: sourcesByPosition,
          recordRead: false,
        });
        nextState = ScribeReplay.run(log, order, null, fingerprints, null, null, messages, {
          characters: allCharacters,
          encounterNpcs,
        });
        this.#store.saveScribeBook(campaignId, {
          bookJson: JSON.stringify(log),
          lastTurnSeq: book?.lastTurnSeq ?? settings.Zero,
          dirty: book?.dirty ?? false,
        });
        const acceptedOps = appendResult.entry.operations;
        operationsAdded += acceptedOps.length;
        for (const operation of acceptedOps) {
          if (operation.type === ScribeAnswer.Type.ThreadClose) {
            threadsClosed += settings.One;
          } else if (operation.type === ScribeAnswer.Type.ThreadOpen) {
            threadsOpened += settings.One;
          } else if (operation.type === ScribeAnswer.Type.End) {
            factsEnded += settings.One;
          }
        }
      } else if (book === null) {
        this.#store.saveScribeBook(campaignId, {
          bookJson: JSON.stringify(log),
          lastTurnSeq: settings.Zero,
          dirty: false,
        });
      }

      if (validStructuredDeltas.length > settings.Zero) {
        const storeDeltas = validStructuredDeltas.map((delta) => {
          return ScribeWorldStateBridge.toStoreDelta(delta, sourcesByPosition.get(delta.position).id);
        });
        const sceneAttendees = ScribeWorldStateBridge.collectSceneAttendees({
          turns: sceneTurns,
          charactersById,
          encounterNpcs,
        });
        const deltaResult = this.#store.worldState.applyStructuredDeltas(campaignId, {
          deltas: storeDeltas,
          context: {
            characters: allCharacters,
            encounterNpcs,
            subjects: nextState.subjects,
          },
          snapshotTurnId: cleanSnapshotTurnId,
          sceneAttendees,
        });
        operationsAdded += deltaResult.appliedCount;
      }

      const nextLastBookPassScene = Math.max(book?.lastBookPassScene ?? settings.Zero, sceneNumber);
      this.#store.updateScribeBookPassScene(campaignId, nextLastBookPassScene);
    };

    if (typeof this.#store.runTransaction === types.Function) {
      this.#store.runTransaction(persistBookPassChanges);
    } else {
      persistBookPassChanges();
    }

    return Object.freeze({
      ran: true,
      sceneNumber,
      operationsAdded,
      threadsClosed,
      threadsOpened,
      factsEnded,
      skippedReason: null,
    });
  }
}
