import { CampaignKnowledgeDomains } from '../engine/CampaignKnowledgeDomains.mjs';
import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { PlayerMessageReader } from '../engine/PlayerMessageReader.mjs';
import { RequestBudget } from '../engine/RequestBudget.mjs';
import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLog } from '../openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { CardFiling } from './CardFiling.mjs';
import { ScribeAnalyzer } from './ScribeAnalyzer.mjs';
import { ScribeAnswer } from './ScribeAnswer.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeIntakeAdapter } from './ScribeIntakeAdapter.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeLogCore } from './ScribeLogCore.mjs';
import { ScribeOperationFilter } from './ScribeOperationFilter.mjs';
import { ScribeRepairFeedback } from './ScribeRepairFeedback.mjs';
import { ScribeReplay } from './ScribeReplay.mjs';
import { ScribeText } from './ScribeText.mjs';
import { ScribeWorldStateBridge } from './ScribeWorldStateBridge.mjs';

export class ScribeService {
  static Settings = Object.freeze({
    MaxBatchTurns: 20,
    MaxOutputTokens: 6500,
    MaxReasoningHeadroom: 8000,
    AbortMessage: 'Scribe update aborted.',
    ReadResultStatus: 'read',
    RepairLines: Object.freeze([
      'Your previous response did not follow the required pipe-delimited block format.',
      'Re-output strictly using === SUBJECTS, === NAMES, === FACTS, === CHANGES, === TOLD, === NIGHTS, and === THREADS blocks.',
      'If there are no entries for a section, omit it or write (none). Do not include prose explanations.',
    ]),
    TraitCategory: ScribeOperationFilter.Settings.TraitCategory,
    QuotedDialogueTraitPattern: ScribeOperationFilter.Settings.QuotedDialogueTraitPattern,
    FactOperationTypes: ScribeOperationFilter.Settings.FactOperationTypes,
    LabeledOperationTypes: ScribeOperationFilter.Settings.LabeledOperationTypes,
  });

  static #ExcludedStoryTypes = Object.freeze([ScribeAnswer.Type.Scene]);

  static #Defaults = Object.freeze({
    Zero: 0,
    One: 1,
    RoleSystem: 'system',
    RoleUser: 'user',
    StringType: 'string',
    NumberType: 'number',
    FunctionType: 'function',
    EmptyText: '',
    Space: ' ',
    FlashbackDefaultEra: 'Past',
    FlashbackSummaryPrefix: '[Flashback — ',
    FlashbackSummarySuffix: ']',
    InitialDirty: false,
  });

  /**
   * @param {{models: Record<string, string>, sampling: Record<string, object>}} resolvedSettings
   * @returns {Readonly<{model: string | null, sampling: object}>}
   */
  static #resolveLogicFallback(resolvedSettings) {
    const defaults = ScribeService.#Defaults;
    const logicFallbackSlot = CampaignModelSettings.Settings.SlotNames.LogicFallback;
    const rawLogicFallback = resolvedSettings.models[logicFallbackSlot];
    const model =
      typeof rawLogicFallback === defaults.StringType &&
      rawLogicFallback.trim().length > defaults.Zero
        ? rawLogicFallback.trim()
        : null;
    const sampling = resolvedSettings.sampling[logicFallbackSlot]
      ?? CampaignModelSettings.Settings.DefaultSampling[logicFallbackSlot];
    return Object.freeze({ model, sampling });
  }

  static #Messages = Object.freeze({
    RepairBudgetExceeded: 'Scribe returned unparseable output and repair prompt exceeds model context budget.',
    RepairUnparseable: 'Scribe returned unparseable output after repair retry.',
    InvalidFactId: 'factId must be a non-empty string.',
    InvalidKnowerList: 'knowerSubjectIds must be a non-empty array of subject IDs.',
    FactNotFoundPrefix: 'Fact not found or removed: ',
    InvalidKnowerId: 'Each knower subject ID must be a non-empty string.',
    SubjectNotFoundPrefix: 'Subject not found: ',
    InvalidPrepareWideningOptions: 'prepareFlashbackExitWidening options must be a plain object.',
    InvalidCampaignId: 'campaignId must be a non-empty string.',
    InvalidFlashbackId: 'flashbackId must be a non-empty string.',
    InvalidSeqRange: 'firstSeq and lastSeq must be positive integers with firstSeq <= lastSeq.',
    InvalidPovSubjectId: 'povSubjectId must be a non-empty string.',
    InvalidListenerSubjectIds: 'listenerSubjectIds must be an array of non-empty strings.',
    InvalidCharacterIdList: 'characterIds must be an array of non-empty strings.',
  });

  #store;
  #client;
  #modelProvider;
  #modelCatalog;

  /**
   * @param {{store: object, client?: object | null, modelProvider?: ((context: {stage: string, campaignId: string}) => string | Promise<string>) | null, modelCatalog?: {contextLength: (modelId: string) => number | null} | null}} options
   * @throws {TypeError}
   */
  constructor({ store, client = null, modelProvider = null, modelCatalog = null } = {}) {
    if (store === null || typeof store !== 'object') {
      throw new TypeError('store must be a valid StoryStore instance.');
    }
    if (client !== null && (typeof client !== 'object' || typeof client.complete !== 'function')) {
      throw new TypeError('client must be null or an OpenRouterClient with complete().');
    }
    if (modelProvider !== null && typeof modelProvider !== 'function') {
      throw new TypeError('modelProvider must be null or a function.');
    }
    if (modelCatalog !== null && (typeof modelCatalog !== 'object' || typeof modelCatalog.contextLength !== 'function')) {
      throw new TypeError('modelCatalog must be null or an object with contextLength().');
    }
    this.#store = store;
    this.#client = client;
    this.#modelProvider = modelProvider;
    this.#modelCatalog = modelCatalog;
  }

  /**
   * @param {string} campaignId
   * @returns {Array<object>}
   * @throws {RangeError}
   */
  listAllCharacters(campaignId) {
    if (typeof campaignId !== 'string' || campaignId.trim().length === 0) {
      throw new RangeError('campaignId must be a non-empty string.');
    }
    const allCharacters = [];
    let after = null;
    while (true) {
      const page = this.#store.listCharacters(campaignId, { includeArchived: true, limit: 50, after });
      allCharacters.push(...page.items);
      if (page.nextCursor === null) {
        break;
      }
      after = page.nextCursor;
    }
    return allCharacters;
  }

  /**
   * @param {string} campaignId
   * @returns {Readonly<{characters: Array<object>, encounterNpcs: Array<object>}>}
   * @throws {RangeError}
   */
  #loadDomainSources(campaignId) {
    const defaults = ScribeService.#Defaults;
    const characters =
      typeof this.#store.listCharacters === defaults.FunctionType
        ? this.listAllCharacters(campaignId)
        : [];
    const encounterNpcs =
      typeof this.#store.listAllEncounterNpcs === defaults.FunctionType
        ? this.#store.listAllEncounterNpcs(campaignId)
        : [];
    return Object.freeze({
      characters,
      encounterNpcs,
    });
  }

  /**
   * @param {string} campaignId
   * @param {{characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>}} domainSources
   * @param {object | null} scribeState
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  #collectKnowledgeDomains(campaignId, domainSources, scribeState) {
    const defaults = ScribeService.#Defaults;
    const glossaryEntries =
      typeof this.#store.listAllGlossaryEntries === defaults.FunctionType
        ? this.#store.listAllGlossaryEntries(campaignId)
        : [];
    return CampaignKnowledgeDomains.collect({
      glossaryEntries,
      characters: domainSources.characters,
      encounterNpcs: domainSources.encounterNpcs,
      scribeState,
    });
  }

  /**
   * @param {string} campaignId
   * @returns {{log: object, state: object, turns: Array<object>, messages: readonly object[], player: string, lastTurnSeq: number, dirty: boolean, premise: string, secretPremise: string, refusalPolicy: string, worldStateMigratedAt: string | null}}
   * @throws {Error}
   */
  loadState(campaignId) {
    if (typeof campaignId !== 'string' || campaignId.trim().length === 0) {
      throw new RangeError('campaignId must be a non-empty string.');
    }
    const campaign = this.#store.getCampaign(campaignId);
    if (campaign === null) {
      throw new RangeError(`Campaign not found: ${campaignId}`);
    }

    const turnPages = [];
    let beforeSeq = null;
    while (true) {
      const page = this.#store.listTurns(campaignId, { limit: 50, beforeSeq });
      turnPages.push(...page.items);
      if (page.nextCursor === null) {
        break;
      }
      beforeSeq = page.nextCursor;
    }
    const turns = turnPages.sort((left, right) => left.seq - right.seq);

    let playerName = null;
    if (campaign.playerCharacterId !== null) {
      const playerCharacter = this.#store.getCharacter(campaignId, campaign.playerCharacterId);
      if (playerCharacter !== null) {
        playerName = playerCharacter.name;
      }
    }

    const intake = ScribeIntakeAdapter.fromTurns(turns, {
      playerCharacterId: campaign.playerCharacterId,
      playerName,
    });

    const bookRow = this.#store.getScribeBook(campaignId);
    let log;
    let lastTurnSeq = 0;
    let dirty = false;
    if (bookRow === null) {
      log = ScribeLogCore.create();
    } else {
      log = JSON.parse(bookRow.bookJson);
      if (log === null || typeof log !== 'object' || !Array.isArray(log.entries)) {
        throw new Error(`Invalid scribe_books.book_json for campaign ${campaignId}.`);
      }
      lastTurnSeq = bookRow.lastTurnSeq;
      dirty = bookRow.dirty;
    }

    const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(intake.messages.map((message) => [message.id, message.fingerprint]));
    const domainSources = this.#loadDomainSources(campaignId);
    const state = ScribeReplay.run(log, order, null, fingerprints, null, null, intake.messages, domainSources);

    return {
      log,
      state,
      turns,
      messages: intake.messages,
      player: intake.player,
      lastTurnSeq,
      dirty,
      premise: campaign.premise,
      secretPremise: typeof campaign.secretPremise === 'string' ? campaign.secretPremise : ScribeAnalyzer.Settings.Nothing,
      refusalPolicy: RefusalPolicy.isValid(campaign.refusalPolicy) ? campaign.refusalPolicy : RefusalPolicy.Default,
      worldStateMigratedAt: campaign.worldStateMigratedAt ?? null,
    };
  }

  /**
   * @param {{campaignId: string, subjectId: string, before: CharacterCard, after: CharacterCard}} options
   * @returns {CharacterCard}
   * @throws {Error}
   */
  fileCardAppearance({ campaignId, subjectId, before, after }) {
    const loaded = this.loadState(campaignId);
    const { log, turns, messages } = loaded;
    const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(messages.map((message) => [message.id, message.fingerprint]));
    const defaults = ScribeService.#Defaults;
    const domainSources = this.#loadDomainSources(campaignId);
    let hiddenFeaturesAudience = null;
    if (after.hiddenFeaturesKnownBy.length > defaults.Zero) {
      const allCharacters = domainSources.characters;
      const charactersById = new Map(allCharacters.map((character) => [character.id, character]));
      const activeSubjectIds = new Set(
        loaded.state.subjects.filter((subject) => subject.mergedInto === null).map((subject) => subject.id),
      );
      const resolvedAudience = [];
      for (const characterId of after.hiddenFeaturesKnownBy) {
        const knowerCharacter = charactersById.get(characterId);
        if (
          knowerCharacter !== undefined &&
          typeof knowerCharacter.scribeSubjectId === defaults.StringType &&
          knowerCharacter.scribeSubjectId.trim().length > defaults.Zero
        ) {
          const survivorId = ScribeKnowledge.survivor(loaded.state, knowerCharacter.scribeSubjectId.trim());
          if (activeSubjectIds.has(survivorId) && !resolvedAudience.includes(survivorId)) {
            resolvedAudience.push(survivorId);
          }
        }
      }
      if (resolvedAudience.length > defaults.Zero) {
        hiddenFeaturesAudience = resolvedAudience;
      }
    }
    const steps = CardFiling.operations({
      state: loaded.state,
      subjectId,
      before,
      after,
      hiddenFeaturesAudience,
    });
    const filedFactIds = { ...before.filedFactIds };
    for (const field of CardFiling.changedFields(before, after)) {
      delete filedFactIds[field];
    }
    let state = loaded.state;
    for (const [index, step] of steps.entries()) {
      if (index > defaults.Zero) {
        state = ScribeReplay.run(log, order, null, fingerprints, null, null, messages, domainSources);
      }
      const entry = ScribeLogCore.rule(log, state, step.operation);
      if (step.operation.type === ScribeLogCore.Ruling.AddFact && CardFiling.ListFields.includes(step.field)) {
        filedFactIds[step.field] = entry.operations[defaults.Zero].fact;
      }
    }
    if (steps.length > defaults.Zero) {
      this.#store.saveScribeBook(campaignId, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: loaded.lastTurnSeq,
        dirty: loaded.dirty,
      });
    }
    return CharacterCard.fromObject({ ...after.toObject(), filedFactIds });
  }

  /**
   * @param {{campaignId: string, factId: string, knowerSubjectIds: ReadonlyArray<string>}} [options]
   * @returns {Readonly<{log: object, state: object, factId: string, knowers: readonly string[]}>}
   * @throws {Error}
   */
  concealFact({ campaignId, factId, knowerSubjectIds } = {}) {
    const defaults = ScribeService.#Defaults;
    const messages = ScribeService.#Messages;
    if (typeof factId !== defaults.StringType || factId.trim().length === defaults.Zero) {
      throw new RangeError(messages.InvalidFactId);
    }
    if (!Array.isArray(knowerSubjectIds) || knowerSubjectIds.length === defaults.Zero) {
      throw new RangeError(messages.InvalidKnowerList);
    }
    const loaded = this.loadState(campaignId);
    const { log, turns, messages: intakeMessages } = loaded;
    const trimmedFactId = factId.trim();
    const targetFact = ScribeLogCore.lookup(loaded.state.facts, trimmedFactId);
    if (targetFact === undefined || targetFact.status === ScribeReplay.Status.Removed) {
      throw new RangeError(`${messages.FactNotFoundPrefix}${trimmedFactId}`);
    }
    const activeSubjectIds = new Set(
      loaded.state.subjects.filter((subject) => subject.mergedInto === null).map((subject) => subject.id),
    );
    const factOwner = ScribeKnowledge.survivor(loaded.state, targetFact.subject);
    const knowers = [factOwner];
    for (const rawSubjectId of knowerSubjectIds) {
      if (typeof rawSubjectId !== defaults.StringType || rawSubjectId.trim().length === defaults.Zero) {
        throw new RangeError(messages.InvalidKnowerId);
      }
      const survivorId = ScribeKnowledge.survivor(loaded.state, rawSubjectId.trim());
      if (!activeSubjectIds.has(survivorId)) {
        throw new RangeError(`${messages.SubjectNotFoundPrefix}${rawSubjectId}`);
      }
      if (!knowers.includes(survivorId)) {
        knowers.push(survivorId);
      }
    }
    ScribeLogCore.rule(log, loaded.state, {
      type: ScribeLogCore.Ruling.ConcealFact,
      fact: targetFact.id,
      knowers,
    });
    const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(intakeMessages.map((message) => [message.id, message.fingerprint]));
    const domainSources = this.#loadDomainSources(campaignId);
    const nextState = ScribeReplay.run(log, order, null, fingerprints, null, null, intakeMessages, domainSources);
    this.#store.saveScribeBook(campaignId, {
      bookJson: JSON.stringify(log),
      lastTurnSeq: loaded.lastTurnSeq,
      dirty: loaded.dirty,
    });
    return Object.freeze({
      log,
      state: nextState,
      factId: targetFact.id,
      knowers: Object.freeze(knowers),
    });
  }

  /**
   * @param {{state: object, subjectId: string}} options
   * @returns {Readonly<Record<string, string>>}
   */
  bookAppearance({ state, subjectId }) {
    const owner = ScribeKnowledge.survivor(state, subjectId);
    const appearance = {};
    for (const slot of CardFiling.Slots) {
      const texts = state.facts
        .filter((fact) => {
          const matchesVisibility =
            slot.category !== ScribeCategory.Names.Feature ||
            (fact.hidden && fact.widened !== ScribeLogCore.Settings.Everyone) === slot.hidden;
          return (
            fact.subject === owner &&
            fact.category === slot.category &&
            matchesVisibility &&
            fact.status === ScribeReplay.Status.InForce
          );
        })
        .map((fact) => fact.text);
      if (texts.length > 0) {
        appearance[slot.key] = texts.join(CardFiling.Separator);
      }
    }
    return Object.freeze(appearance);
  }

  /**
   * @param {{state: object, subjectId: string, card: CharacterCard}} options
   * @returns {Readonly<Record<string, string>>}
   */
  bookHints({ state, subjectId, card }) {
    const appearance = this.bookAppearance({ state, subjectId });
    const hints = {};
    for (const slot of CardFiling.Slots) {
      if (Object.hasOwn(appearance, slot.key) && appearance[slot.key] !== CardFiling.text(slot, card)) {
        hints[slot.key] = appearance[slot.key];
      }
    }
    return Object.freeze(hints);
  }

  /**
   * @param {{state: object, character: object, presentCharacters?: ReadonlyArray<object>, turnsById?: ReadonlyMap<string, object> | Record<string, object>}} options
   * @returns {Readonly<{knownFacts: readonly object[], relationships: readonly object[], visibleThreads: readonly object[], rulings: readonly object[]}>}
   * @throws {TypeError}
   */
  characterKnowledgePacket({ state, character, presentCharacters = [], turnsById = new Map() } = {}) {
    if (state === null || typeof state !== 'object' || !Array.isArray(state.facts) || !Array.isArray(state.threads)) {
      throw new TypeError('state must be a valid Scribe replay state.');
    }
    if (character === null || typeof character !== 'object' || typeof character.id !== 'string') {
      throw new TypeError('character must be an object with an id string.');
    }
    if (!Array.isArray(presentCharacters)) {
      throw new TypeError('presentCharacters must be an array.');
    }

    const turnsMap = turnsById instanceof Map
      ? turnsById
      : turnsById !== null && typeof turnsById === 'object'
        ? new Map(Object.entries(turnsById))
        : null;
    if (turnsMap === null) {
      throw new TypeError('turnsById must be a Map or plain object.');
    }

    const knowerSubjectId = typeof character.scribeSubjectId === 'string' && character.scribeSubjectId.trim().length > 0
      ? character.scribeSubjectId.trim()
      : null;
    const knowerSurvivor = knowerSubjectId === null ? null : ScribeKnowledge.survivor(state, knowerSubjectId);
    const knowerNames = new Set();
    if (typeof character.name === 'string' && character.name.trim().length > 0) {
      knowerNames.add(ScribeText.normaliseName(character.name));
    }
    if (Array.isArray(character.aliases)) {
      for (const alias of character.aliases) {
        if (typeof alias === 'string' && alias.trim().length > 0) {
          knowerNames.add(ScribeText.normaliseName(alias));
        }
      }
    }
    if (knowerSurvivor !== null) {
      const knowerSubject = state.subjects.find((subject) => subject.id === knowerSurvivor);
      if (knowerSubject !== undefined) {
        for (const subjectName of [knowerSubject.label, knowerSubject.name, ...(knowerSubject.aka ?? [])]) {
          if (typeof subjectName === 'string' && subjectName.trim().length > 0) {
            knowerNames.add(ScribeText.normaliseName(subjectName));
          }
        }
      }
    }

    const knownFacts = [];
    for (const fact of state.facts) {
      if (fact.status === ScribeReplay.Status.InForce && ScribeKnowledge.knows(state, knowerSubjectId, fact)) {
        knownFacts.push(fact);
      }
    }

    const presentSubjectIds = new Set();
    const presentNames = new Set();
    for (const presentCharacter of presentCharacters) {
      if (presentCharacter === null || typeof presentCharacter !== 'object') {
        continue;
      }
      if (typeof presentCharacter.scribeSubjectId === 'string' && presentCharacter.scribeSubjectId.trim().length > 0) {
        presentSubjectIds.add(ScribeKnowledge.survivor(state, presentCharacter.scribeSubjectId.trim()));
      }
      if (typeof presentCharacter.name === 'string' && presentCharacter.name.trim().length > 0) {
        presentNames.add(ScribeText.normaliseName(presentCharacter.name));
      }
      if (Array.isArray(presentCharacter.aliases)) {
        for (const alias of presentCharacter.aliases) {
          if (typeof alias === 'string' && alias.trim().length > 0) {
            presentNames.add(ScribeText.normaliseName(alias));
          }
        }
      }
    }

    const relationships = [];
    for (const fact of knownFacts) {
      if (fact.category !== ScribeCategory.Settings.RelationCategory) {
        continue;
      }
      const matchesSubjectToPresent =
        knowerSurvivor !== null &&
        fact.subject === knowerSurvivor &&
        (
          (fact.target !== null && presentSubjectIds.has(fact.target)) ||
          (fact.target === null && fact.targetText !== null && presentNames.has(ScribeText.normaliseName(fact.targetText)))
        );
      const matchesPresentToSubject =
        knowerSurvivor !== null &&
        presentSubjectIds.has(fact.subject) &&
        (
          fact.target === knowerSurvivor ||
          (fact.target === null && fact.targetText !== null && knowerNames.has(ScribeText.normaliseName(fact.targetText)))
        );
      if (matchesSubjectToPresent || matchesPresentToSubject) {
        relationships.push(fact);
      }
    }

    const visibleThreads = [];
    for (const thread of state.threads) {
      if (thread.closed !== null) {
        continue;
      }
      let isVisible =
        thread.position === 0 ||
        thread.origin === ScribeLogCore.Origin.Notes ||
        thread.origin === ScribeLogCore.Origin.Operator;
      if (!isVisible && typeof thread.cite === 'string') {
        const openingTurn = turnsMap.get(thread.cite);
        if (openingTurn !== undefined) {
          if (Array.isArray(openingTurn.witnessIds) && openingTurn.witnessIds.includes(character.id)) {
            isVisible = true;
          } else if (
            Array.isArray(openingTurn.beats) &&
            openingTurn.beats.some((beat) => Array.isArray(beat.witnessIds) && beat.witnessIds.includes(character.id))
          ) {
            isVisible = true;
          }
        }
      }
      if (isVisible) {
        visibleThreads.push(thread);
      }
    }

    const rulings = [];
    for (const fact of knownFacts) {
      if (
        fact.pinned === true ||
        fact.made === true ||
        fact.origin === ScribeLogCore.Origin.Operator ||
        fact.origin === ScribeLogCore.Origin.Notes ||
        Boolean(state.editOrigins?.[fact.id])
      ) {
        rulings.push(fact);
      }
    }

    return Object.freeze({
      knownFacts: Object.freeze(knownFacts),
      relationships: Object.freeze(relationships),
      visibleThreads: Object.freeze(visibleThreads),
      rulings: Object.freeze(rulings),
    });
  }

  /**
   * @param {ReadonlyArray<object>} unreadTurns
   * @param {ReadonlyMap<string, object> | Record<string, object>} charactersById
   * @returns {readonly object[]}
   * @throws {TypeError}
   */
  synthesizeSceneOperations(unreadTurns, charactersById) {
    if (!Array.isArray(unreadTurns)) {
      throw new TypeError('unreadTurns must be an array.');
    }
    const lookupCharacter = charactersById instanceof Map
      ? (characterId) => charactersById.get(characterId)
      : charactersById !== null && typeof charactersById === 'object'
        ? (characterId) => charactersById[characterId]
        : null;
    if (lookupCharacter === null) {
      throw new TypeError('charactersById must be a Map or plain object.');
    }
    if (unreadTurns.length === 0) {
      return Object.freeze([]);
    }

    const sortedTurns = [...unreadTurns].sort((left, right) => left.seq - right.seq);
    const groups = [];
    let currentGroup = null;

    /**
     * @param {object | null | undefined} stateObj
     * @returns {string[]}
     */
    const collectSceneMemberIds = (stateObj) => {
      const memberIds = [];
      const seenIds = new Set();
      for (const list of [stateObj?.presentIds, stateObj?.remoteIds]) {
        if (Array.isArray(list)) {
          for (const characterId of list) {
            if (typeof characterId === 'string' && !seenIds.has(characterId)) {
              seenIds.add(characterId);
              memberIds.push(characterId);
            }
          }
        }
      }
      return memberIds;
    };

    const defaults = ScribeService.#Defaults;
    for (const turn of sortedTurns) {
      const sceneState = turn.sceneStateAfter ?? null;
      const turnFlashbackId = typeof turn.flashbackId === defaults.StringType && turn.flashbackId.trim().length > defaults.Zero
        ? turn.flashbackId.trim()
        : null;
      const isFlashbackTurn = turnFlashbackId !== null;
      const rawEraLabel = typeof sceneState?.flashback?.eraLabel === defaults.StringType
        ? sceneState.flashback.eraLabel.trim()
        : typeof turn.sceneStateBefore?.flashback?.eraLabel === defaults.StringType
          ? turn.sceneStateBefore.flashback.eraLabel.trim()
          : defaults.EmptyText;
      const sceneNumber = Number.isInteger(turn.sceneNumber)
        ? turn.sceneNumber
        : Number.isInteger(sceneState?.sceneNumber)
          ? sceneState.sceneNumber
          : 1;
      const day = Number.isInteger(sceneState?.day) && sceneState.day >= 1 ? sceneState.day : 1;
      const place = typeof sceneState?.location === 'string' && sceneState.location.trim().length > 0
        ? sceneState.location.trim()
        : 'Unknown';
      const timeLabel = typeof sceneState?.timeLabel === 'string' && sceneState.timeLabel.trim().length > 0
        ? sceneState.timeLabel.trim()
        : '';
      const reach = isFlashbackTurn ? ScribeAnswer.Reach.Private : ScribeAnswer.Reach.Public;

      const sceneMemberIds = collectSceneMemberIds(sceneState);

      const witnessUnion = new Set();
      if (Array.isArray(turn.witnessIds)) {
        for (const witnessId of turn.witnessIds) {
          if (typeof witnessId === 'string') {
            witnessUnion.add(witnessId);
          }
        }
      }
      if (Array.isArray(turn.beats)) {
        for (const beat of turn.beats) {
          if (Array.isArray(beat?.witnessIds)) {
            for (const witnessId of beat.witnessIds) {
              if (typeof witnessId === 'string') {
                witnessUnion.add(witnessId);
              }
            }
          }
        }
      }

      let activeCharacterIds;
      if (isFlashbackTurn) {
        activeCharacterIds = witnessUnion.size > defaults.Zero ? [...witnessUnion] : sceneMemberIds;
      } else if (turn.role === TurnRole.User && turn.sceneStateBefore !== null && turn.sceneStateBefore !== undefined) {
        if (Array.isArray(turn.beats) && turn.beats.length > 0) {
          const inSceneBeats = turn.beats.filter((beat) => !PlayerMessageReader.isAwayStoredBeat(turn, beat));
          if (inSceneBeats.length > 0) {
            const inSceneUserWitnessIds = new Set();
            for (const beat of inSceneBeats) {
              const beatWitnesses = Array.isArray(beat?.witnessIds)
                ? beat.witnessIds
                : (Array.isArray(turn.witnessIds) ? turn.witnessIds : []);
              for (const witnessId of beatWitnesses) {
                if (typeof witnessId === 'string') {
                  inSceneUserWitnessIds.add(witnessId);
                }
              }
            }
            activeCharacterIds = [...inSceneUserWitnessIds];
          } else {
            activeCharacterIds = collectSceneMemberIds(turn.sceneStateBefore);
          }
        } else {
          activeCharacterIds = Array.isArray(turn.witnessIds) ? [...new Set(turn.witnessIds)] : [...sceneMemberIds];
        }
      } else {
        activeCharacterIds = [...new Set([...sceneMemberIds, ...witnessUnion])];
      }

      const subjectMap = new Map();
      for (const characterId of activeCharacterIds) {
        const character = lookupCharacter(characterId);
        if (character === undefined || character === null) {
          continue;
        }
        const subjectId = typeof character.scribeSubjectId === 'string' && character.scribeSubjectId.trim().length > 0
          ? character.scribeSubjectId.trim()
          : null;
        const label = typeof character.name === 'string' && character.name.trim().length > 0
          ? character.name.trim()
          : characterId;
        const key = subjectId ?? `label:${label}`;
        if (!subjectMap.has(key)) {
          subjectMap.set(key, { subject: subjectId, label });
        }
      }

      const canExtendGroup =
        currentGroup !== null &&
        currentGroup.flashbackId === turnFlashbackId &&
        currentGroup.sceneNumber === sceneNumber &&
        currentGroup.reach === reach &&
        currentGroup.place === place &&
        currentGroup.day === day;

      if (!canExtendGroup) {
        currentGroup = {
          flashbackId: turnFlashbackId,
          flashbackEraLabel: rawEraLabel,
          sceneNumber,
          day,
          place,
          timeLabel,
          reach,
          turns: [],
          turnSubjects: [],
        };
        groups.push(currentGroup);
      } else {
        if (timeLabel.length > 0) {
          currentGroup.timeLabel = timeLabel;
        }
        if (currentGroup.flashbackEraLabel.length === defaults.Zero && rawEraLabel.length > defaults.Zero) {
          currentGroup.flashbackEraLabel = rawEraLabel;
        }
      }
      currentGroup.turns.push(turn);
      currentGroup.turnSubjects.push(subjectMap);
    }

    const operations = [];
    for (const group of groups) {
      const openEntries = new Map();
      const completedEntries = [];
      const seenLabels = [];
      const seenLabelSet = new Set();

      for (let turnIndex = 0; turnIndex < group.turns.length; turnIndex += 1) {
        const turnSeq = group.turns[turnIndex].seq;
        const previousSeq = turnIndex > 0 ? group.turns[turnIndex - 1].seq : null;
        const presentAtTurn = group.turnSubjects[turnIndex];

        for (const [key, entry] of openEntries.entries()) {
          if (!presentAtTurn.has(key)) {
            entry.until = previousSeq;
            completedEntries.push(entry);
            openEntries.delete(key);
          }
        }
        for (const [key, info] of presentAtTurn.entries()) {
          if (!seenLabelSet.has(info.label)) {
            seenLabelSet.add(info.label);
            seenLabels.push(info.label);
          }
          if (!openEntries.has(key)) {
            openEntries.set(key, {
              subject: info.subject,
              label: info.label,
              from: turnIndex === 0 ? null : turnSeq,
              until: null,
            });
          }
        }
      }

      for (const entry of openEntries.values()) {
        completedEntries.push(entry);
      }

      const present = completedEntries.map((entry) => {
        return Object.freeze({
          ...(entry.subject !== null ? { subject: entry.subject } : {}),
          label: entry.label,
          from: entry.from,
          until: entry.until,
        });
      });

      const timePart = group.timeLabel.length > 0 ? ` (${group.timeLabel})` : '';
      const castPart = seenLabels.length > 0 ? ` with ${seenLabels.join(', ')}` : '';
      let summary;
      if (group.flashbackId !== null) {
        const eraText = group.flashbackEraLabel.length > defaults.Zero
          ? group.flashbackEraLabel
          : defaults.FlashbackDefaultEra;
        const flashbackPrefix = `${defaults.FlashbackSummaryPrefix}${eraText}${defaults.FlashbackSummarySuffix}`;
        summary = `${flashbackPrefix}${defaults.Space}${group.place}${castPart}`.trim();
      } else {
        summary = `${group.place}${timePart}${castPart}`.trim();
      }

      operations.push(Object.freeze({
        type: ScribeAnswer.Type.Scene,
        day: group.day,
        first: group.turns[0].seq,
        last: group.turns[group.turns.length - 1].seq,
        place: group.place,
        reach: group.reach,
        ...(group.flashbackId !== null ? { flashback: true } : {}),
        present: Object.freeze(present),
        summary,
      }));
    }

    return Object.freeze(operations);
  }

  /**
   * @param {{campaignId: string, flashbackId: string, firstSeq: number, lastSeq: number, povSubjectId: string, listenerSubjectIds: ReadonlyArray<string>}} [options]
   * @returns {Readonly<{scribeBookUpdate: Readonly<{bookJson: string, lastTurnSeq: number, lastBookPassScene: number, dirty: boolean}> | null, widenedFactCount: number}>}
   * @throws {TypeError | RangeError | Error}
   */
  prepareFlashbackExitWidening(options = {}) {
    const defaults = ScribeService.#Defaults;
    const messages = ScribeService.#Messages;
    if (!CharacterCard.isPlainObject(options)) {
      throw new TypeError(messages.InvalidPrepareWideningOptions);
    }
    const { campaignId, flashbackId, firstSeq, lastSeq, povSubjectId, listenerSubjectIds } = options;
    if (typeof campaignId !== defaults.StringType || campaignId.trim().length === defaults.Zero) {
      throw new RangeError(messages.InvalidCampaignId);
    }
    if (typeof flashbackId !== defaults.StringType || flashbackId.trim().length === defaults.Zero) {
      throw new RangeError(messages.InvalidFlashbackId);
    }
    if (
      !Number.isInteger(firstSeq) ||
      !Number.isInteger(lastSeq) ||
      firstSeq < defaults.One ||
      lastSeq < firstSeq
    ) {
      throw new RangeError(messages.InvalidSeqRange);
    }
    if (typeof povSubjectId !== defaults.StringType || povSubjectId.trim().length === defaults.Zero) {
      throw new RangeError(messages.InvalidPovSubjectId);
    }
    if (!Array.isArray(listenerSubjectIds)) {
      throw new TypeError(messages.InvalidListenerSubjectIds);
    }
    for (const rawListenerId of listenerSubjectIds) {
      if (typeof rawListenerId !== defaults.StringType || rawListenerId.trim().length === defaults.Zero) {
        throw new RangeError(messages.InvalidListenerSubjectIds);
      }
    }

    const loaded = this.loadState(campaignId);
    const existingBookRow = this.#store.getScribeBook(campaignId);
    const lastBookPassScene = existingBookRow === null ? defaults.Zero : existingBookRow.lastBookPassScene;
    const activeSubjectIds = new Set(
      loaded.state.subjects
        .filter((subject) => subject.mergedInto === null)
        .map((subject) => subject.id),
    );
    const resolvedPovSubjectId = ScribeKnowledge.survivor(loaded.state, povSubjectId.trim());
    if (!activeSubjectIds.has(resolvedPovSubjectId)) {
      return Object.freeze({ scribeBookUpdate: null, widenedFactCount: defaults.Zero });
    }

    const validListenerIds = [];
    for (const rawListenerId of listenerSubjectIds) {
      const survivorId = ScribeKnowledge.survivor(loaded.state, rawListenerId.trim());
      if (activeSubjectIds.has(survivorId) && !validListenerIds.includes(survivorId)) {
        validListenerIds.push(survivorId);
      }
    }
    if (validListenerIds.length === defaults.Zero) {
      return Object.freeze({ scribeBookUpdate: null, widenedFactCount: defaults.Zero });
    }

    const clonedLog = structuredClone(loaded.log);
    const stateView = ScribeLogCore.view(loaded.state);
    const widenOps = [];

    for (const fact of loaded.state.facts) {
      if (fact.status === ScribeReplay.Status.Removed) {
        continue;
      }
      if (
        typeof fact.position !== defaults.NumberType ||
        fact.position < firstSeq ||
        fact.position > lastSeq
      ) {
        continue;
      }
      const currentAudience = ScribeKnowledge.audience(loaded.state, fact);
      if (currentAudience === ScribeKnowledge.Everyone) {
        continue;
      }
      if (!ScribeKnowledge.heard(currentAudience, resolvedPovSubjectId)) {
        continue;
      }
      const addsListener = validListenerIds.some((listenerId) => !currentAudience.includes(listenerId));
      if (!addsListener) {
        continue;
      }

      const mergedKnowers = [];
      const candidateKnowers = [
        ...currentAudience,
        ...(Array.isArray(fact.widened) ? fact.widened : []),
        ...validListenerIds,
      ];
      for (const rawKnowerId of candidateKnowers) {
        const survivorId = ScribeKnowledge.survivor(loaded.state, rawKnowerId);
        if (activeSubjectIds.has(survivorId) && !mergedKnowers.includes(survivorId)) {
          mergedKnowers.push(survivorId);
        }
      }

      const outcome = {
        counters: { nextFact: clonedLog.nextFact, nextSubject: clonedLog.nextSubject },
        stored: null,
      };
      const reason = ScribeLogCore.Rulers.Widen(
        {
          type: ScribeLogCore.Ruling.Widen,
          fact: fact.id,
          to: mergedKnowers,
          exact: true,
        },
        stateView,
        outcome,
      );
      if (reason !== null) {
        throw new Error(reason);
      }
      if (loaded.state.editOrigins?.[fact.id]) {
        outcome.stored.editedSource = { ...loaded.state.editOrigins[fact.id] };
      }
      widenOps.push(outcome.stored);
    }

    if (widenOps.length === defaults.Zero) {
      return Object.freeze({ scribeBookUpdate: null, widenedFactCount: defaults.Zero });
    }

    ScribeLogCore.fileBatch(clonedLog, widenOps, { flashbackExitId: flashbackId.trim() });
    const order = loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(loaded.messages.map((message) => [message.id, message.fingerprint]));
    const domainSources = this.#loadDomainSources(campaignId);
    ScribeReplay.run(clonedLog, order, null, fingerprints, null, null, loaded.messages, domainSources);

    return Object.freeze({
      scribeBookUpdate: Object.freeze({
        bookJson: JSON.stringify(clonedLog),
        lastTurnSeq: loaded.lastTurnSeq,
        lastBookPassScene,
        dirty: loaded.dirty,
      }),
      widenedFactCount: widenOps.length,
    });
  }

  /**
   * @param {string} campaignId
   * @param {ReadonlyArray<string>} characterIds
   * @returns {Map<string, string>}
   * @throws {TypeError | RangeError | Error}
   */
  ensureCharacterSubjects(campaignId, characterIds) {
    const defaults = ScribeService.#Defaults;
    const messages = ScribeService.#Messages;
    if (typeof campaignId !== defaults.StringType || campaignId.trim().length === defaults.Zero) {
      throw new RangeError(messages.InvalidCampaignId);
    }
    if (!Array.isArray(characterIds)) {
      throw new TypeError(messages.InvalidCharacterIdList);
    }
    const targetIds = new Set();
    for (const rawCharacterId of characterIds) {
      if (typeof rawCharacterId !== defaults.StringType || rawCharacterId.trim().length === defaults.Zero) {
        throw new RangeError(messages.InvalidCharacterIdList);
      }
      targetIds.add(rawCharacterId.trim());
    }

    const resolvedMap = new Map();
    if (targetIds.size === defaults.Zero) {
      return resolvedMap;
    }

    const loaded = this.loadState(campaignId);
    const { log, turns, messages: intakeMessages } = loaded;
    let state = loaded.state;
    const initialRevision = log.revision;
    const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(intakeMessages.map((message) => [message.id, message.fingerprint]));
    const domainSources = this.#loadDomainSources(campaignId);
    const allCharacters = domainSources.characters;
    const pendingSubjectUpdates = [];

    for (const character of allCharacters) {
      if (!targetIds.has(character.id) || (character.archived && character.scribeSubjectId === null)) {
        continue;
      }
      const existingSubject = character.scribeSubjectId === null
        ? undefined
        : state.subjects.find((subject) => subject.id === character.scribeSubjectId && subject.mergedInto === null);
      if (character.scribeSubjectId === null || existingSubject === undefined) {
        const synced = this.#syncSubjectApartFromOthers(log, state, character, allCharacters);
        if (character.scribeSubjectId !== synced.subjectId) {
          pendingSubjectUpdates.push({ characterId: character.id, scribeSubjectId: synced.subjectId });
          character.scribeSubjectId = synced.subjectId;
        }
        if (synced.changed) {
          state = ScribeReplay.run(log, order, null, fingerprints, null, null, intakeMessages, domainSources);
        }
      }
      if (typeof character.scribeSubjectId === defaults.StringType && character.scribeSubjectId.trim().length > defaults.Zero) {
        resolvedMap.set(character.id, ScribeKnowledge.survivor(state, character.scribeSubjectId.trim()));
      }
    }

    if (log.revision !== initialRevision || pendingSubjectUpdates.length > defaults.Zero) {
      this.#persistBookAndCharacters(
        campaignId,
        {
          bookJson: JSON.stringify(log),
          lastTurnSeq: loaded.lastTurnSeq,
          dirty: loaded.dirty,
        },
        pendingSubjectUpdates,
      );
    }

    return resolvedMap;
  }

  /**
   * @param {object} log
   * @param {object} state
   * @param {object} character
   * @param {ReadonlyArray<object>} allCharacters
   * @returns {{subjectId: string, changed: boolean}}
   * @throws {Error}
   */
  #syncSubjectApartFromOthers(log, state, character, allCharacters) {
    const defaults = ScribeService.#Defaults;
    const excludeSubjectIds = new Set();
    for (const otherCharacter of allCharacters) {
      if (
        otherCharacter.id !== character.id &&
        typeof otherCharacter.scribeSubjectId === defaults.StringType &&
        otherCharacter.scribeSubjectId.trim().length > defaults.Zero
      ) {
        const trimmedId = otherCharacter.scribeSubjectId.trim();
        excludeSubjectIds.add(trimmedId);
        excludeSubjectIds.add(ScribeKnowledge.survivor(state, trimmedId));
      }
    }
    return ScribeLogCore.syncCharacterSubject(log, state, {
      subjectId: character.scribeSubjectId,
      name: character.name,
      aliases: character.aliases,
      kind: ScribeCategory.SubjectKinds.Character,
      excludeSubjectIds,
    });
  }

  /**
   * @param {string} campaignId
   * @param {object} character
   * @returns {object}
   * @throws {Error}
   */
  syncCharacterSubjectInBook(campaignId, character) {
    const loaded = this.loadState(campaignId);
    const synced = this.#syncSubjectApartFromOthers(
      loaded.log,
      loaded.state,
      character,
      this.listAllCharacters(campaignId),
    );
    if (synced.changed) {
      this.#store.saveScribeBook(campaignId, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: loaded.lastTurnSeq,
        dirty: loaded.dirty,
      });
    }
    if (character.scribeSubjectId !== synced.subjectId) {
      const updated = this.#store.updateCharacter(campaignId, character.id, {
        scribeSubjectId: synced.subjectId,
      });
      if (updated !== null) {
        return updated;
      }
    }
    return character;
  }

  /**
   * @param {string} campaignId
   * @param {object} character
   * @param {CharacterCard} before
   * @returns {object}
   * @throws {Error}
   */
  syncCharacterInBook(campaignId, character, before) {
    const bookRow = this.#store.getScribeBook(campaignId);
    const baseline = character.scribeSubjectId === null ? CharacterCard.empty() : before;
    const appearanceChanged = CardFiling.changedFields(baseline, character.card).length > ScribeService.#Defaults.Zero;
    if (bookRow === null && !appearanceChanged) {
      return character;
    }
    if (character.archived && character.scribeSubjectId === null) {
      return character;
    }
    const synchronized = this.syncCharacterSubjectInBook(campaignId, character);
    if (!appearanceChanged) {
      return synchronized;
    }
    if (
      synchronized.card.hiddenFeatures.trim().length > ScribeService.#Defaults.Zero &&
      synchronized.card.hiddenFeaturesKnownBy.length > ScribeService.#Defaults.Zero
    ) {
      for (const knowerId of synchronized.card.hiddenFeaturesKnownBy) {
        const knower = this.#store.getCharacter(campaignId, knowerId);
        if (knower !== null && !knower.archived && knower.scribeSubjectId === null) {
          this.syncCharacterSubjectInBook(campaignId, knower);
        }
      }
    }
    const filedCard = this.fileCardAppearance({
      campaignId,
      subjectId: synchronized.scribeSubjectId,
      before: baseline,
      after: synchronized.card,
    });
    return this.#store.setCardFiledFactIds(campaignId, synchronized.id, filedCard.filedFactIds);
  }

  /**
   * @param {string} campaignId
   * @param {ReadonlyArray<object>} characters
   * @returns {Array<object>}
   * @throws {Error}
   */
  openCampaignBook(campaignId, characters) {
    const hasAppearanceToFile = characters.some(
      (character) =>
        !character.archived &&
        CardFiling.changedFields(CharacterCard.empty(), character.card).length > ScribeService.#Defaults.Zero,
    );
    if (!hasAppearanceToFile && this.#store.getScribeBook(campaignId) === null) {
      return characters;
    }
    const withSubjects = characters.map((character) => {
      if (character.archived && character.scribeSubjectId === null) {
        return character;
      }
      return this.syncCharacterSubjectInBook(campaignId, character);
    });
    return withSubjects.map((character) => {
      return this.syncCharacterInBook(campaignId, character, CharacterCard.empty());
    });
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   * @throws {Error}
   */
  renewCampaignBook(campaignId) {
    const previousLog = this.#store.getScribeBook(campaignId) === null ? null : this.loadState(campaignId).log;
    this.#store.deleteScribeBook(campaignId);
    for (const character of this.listAllCharacters(campaignId)) {
      this.#store.updateCharacter(campaignId, character.id, { scribeSubjectId: null });
      this.#store.setCardFiledFactIds(campaignId, character.id, {});
    }
    if (previousLog !== null) {
      this.#store.saveScribeBook(campaignId, {
        bookJson: JSON.stringify({
          ...ScribeLogCore.create(),
          nextFact: previousLog.nextFact,
          nextSubject: previousLog.nextSubject,
          nextThread: previousLog.nextThread,
          nextQuestion: previousLog.nextQuestion,
          nextSequence: previousLog.nextSequence,
          revision: previousLog.revision,
        }),
        lastTurnSeq: ScribeService.#Defaults.Zero,
        dirty: ScribeService.#Defaults.InitialDirty,
      });
    }
    this.openCampaignBook(campaignId, this.listAllCharacters(campaignId));
  }

  /**
   * @param {string} campaignId
   * @param {string} flashbackId
   * @returns {number}
   * @throws {RangeError | Error}
   */
  withdrawFlashbackExit(campaignId, flashbackId) {
    const defaults = ScribeService.#Defaults;
    const messages = ScribeService.#Messages;
    if (typeof campaignId !== defaults.StringType || campaignId.trim().length === defaults.Zero) {
      throw new RangeError(messages.InvalidCampaignId);
    }
    if (typeof flashbackId !== defaults.StringType || flashbackId.trim().length === defaults.Zero) {
      throw new RangeError(messages.InvalidFlashbackId);
    }
    const existingBookRow = this.#store.getScribeBook(campaignId);
    if (existingBookRow === null) {
      return defaults.Zero;
    }
    const loaded = this.loadState(campaignId);
    const withdrawnCount = ScribeLogCore.withdrawFlashbackExit(loaded.log, flashbackId.trim());
    if (withdrawnCount === defaults.Zero) {
      return defaults.Zero;
    }
    const order = loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(loaded.messages.map((message) => [message.id, message.fingerprint]));
    const domainSources = this.#loadDomainSources(campaignId);
    ScribeReplay.run(loaded.log, order, null, fingerprints, null, null, loaded.messages, domainSources);
    this.#store.saveScribeBook(campaignId, {
      bookJson: JSON.stringify(loaded.log),
      lastTurnSeq: loaded.lastTurnSeq,
      dirty: loaded.dirty,
    });
    return withdrawnCount;
  }

  /**
   * @param {{campaignId: string, upToSeq?: number | null, signal?: AbortSignal | null, profile?: string | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null}} options
   * @returns {Promise<Readonly<{log: object, state: object, lastTurnSeq: number, updated: boolean, scenesAdded: number, operationsAdded: number, refused: readonly object[]}>>}
   * @throws {Error}
   */
  async updateMemory({ campaignId, upToSeq = null, signal = null, profile = null, logContext = null } = {}) {
    if (upToSeq !== null && (!Number.isInteger(upToSeq) || upToSeq < 1)) {
      throw new RangeError('upToSeq must be null or a positive integer.');
    }
    AbortError.requireSignal(signal);
    const primaryLogContext = ReplyLog.mergeContext(logContext, ReplyLogAction.ScribeUpdate);
    const repairLogContext = ReplyLog.mergeContext(logContext, ReplyLogAction.ScribeRepair, { overrideAction: true });

    const loaded = this.loadState(campaignId);
    const { log, turns, messages, player, premise, secretPremise } = loaded;
    let state = loaded.state;
    const initialRevision = log.revision;

    const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(messages.map((message) => [message.id, message.fingerprint]));

    const changedTurnIds = new Set();
    for (const entry of log.entries) {
      if (entry.withdrawn || entry.origin !== ScribeLogCore.Origin.Story) {
        continue;
      }
      if (Array.isArray(entry.sources)) {
        for (const source of entry.sources) {
          if (typeof source?.id === 'string' && log.read[source.id] === entry.sequence) {
            const currentFingerprint = fingerprints.get(source.id);
            if (currentFingerprint === undefined || currentFingerprint !== source.fingerprint) {
              changedTurnIds.add(source.id);
            }
          }
        }
      }
      const entryRetired = new Set(entry.retired ?? []);
      for (const operation of entry.operations) {
        if (operation.revoked === true) {
          continue;
        }
        for (const citedId of [operation.cite, operation.first, operation.last]) {
          if (
            typeof citedId === 'string' &&
            citedId.length > 0 &&
            !entryRetired.has(citedId) &&
            !fingerprints.has(citedId)
          ) {
            changedTurnIds.add(citedId);
          }
        }
      }
    }
    const domainSources = this.#loadDomainSources(campaignId);
    if (changedTurnIds.size > 0) {
      ScribeLogCore.withdrawSources(log, changedTurnIds);
      state = ScribeReplay.run(log, order, null, fingerprints, null, null, messages, domainSources);
    }

    const allCharacters = domainSources.characters;
    const pendingSubjectUpdates = [];
    for (const character of allCharacters) {
      if (character.archived && character.scribeSubjectId === null) {
        continue;
      }
      const existingSubject = character.scribeSubjectId === null
        ? undefined
        : state.subjects.find((subject) => subject.id === character.scribeSubjectId && subject.mergedInto === null);
      const trimmedCharacterName = character.name.trim();
      const labelChanged = existingSubject !== undefined && existingSubject.label !== trimmedCharacterName;
      let missingAlias = false;
      if (existingSubject !== undefined && Array.isArray(character.aliases)) {
        const existingAliasForms = new Set(existingSubject.aka.map((entry) => ScribeText.normaliseName(entry)));
        const normCharName = ScribeText.normaliseName(trimmedCharacterName);
        missingAlias = character.aliases.some((alias) => {
          if (typeof alias !== 'string' || alias.trim().length === 0) {
            return false;
          }
          const normAlias = ScribeText.normaliseName(alias);
          return normAlias.length > 0 && normAlias !== normCharName && !existingAliasForms.has(normAlias);
        });
      }
      if (character.scribeSubjectId === null || existingSubject === undefined || labelChanged || missingAlias) {
        const synced = this.#syncSubjectApartFromOthers(log, state, character, allCharacters);
        if (character.scribeSubjectId !== synced.subjectId) {
          pendingSubjectUpdates.push({ characterId: character.id, scribeSubjectId: synced.subjectId });
          character.scribeSubjectId = synced.subjectId;
        }
        if (synced.changed) {
          state = ScribeReplay.run(log, order, null, fingerprints, null, null, messages, domainSources);
        }
      }
    }

    const unreadTurns = turns.filter((turn) => {
      return !Object.hasOwn(log.read, turn.id) && (upToSeq === null || turn.seq <= upToSeq);
    });
    const missingSceneTurns = turns.filter((turn) => {
      return (
        (upToSeq === null || turn.seq <= upToSeq) &&
        Object.hasOwn(log.read, turn.id) &&
        ScribeKnowledge.sceneAt(state, turn.seq) === null
      );
    });
    const charactersById = new Map(allCharacters.map((character) => [character.id, character]));
    const sourcesByPosition = new Map(messages.map((message) => [message.position, message]));

    if (unreadTurns.length === 0) {
      if (missingSceneTurns.length > 0) {
        const recoverySceneOps = this.synthesizeSceneOperations(missingSceneTurns, charactersById);
        if (recoverySceneOps.length > 0) {
          const recoveryAppend = ScribeLogCore.append(log, state, recoverySceneOps, {
            messages: [],
            origin: ScribeLogCore.Origin.Story,
            sources: sourcesByPosition,
          });
          const nextState = ScribeReplay.run(log, order, null, fingerprints, null, null, messages, domainSources);
          const readSeqs = turns
            .filter((turn) => Object.hasOwn(log.read, turn.id))
            .map((turn) => turn.seq);
          const lastTurnSeq = readSeqs.length > 0 ? Math.max(...readSeqs) : 0;
          const scenesAdded = recoveryAppend.entry.operations.filter(
            (operation) => operation.type === ScribeAnswer.Type.Scene,
          ).length;
          this.#persistBookAndCharacters(
            campaignId,
            {
              bookJson: JSON.stringify(log),
              lastTurnSeq,
              dirty: false,
            },
            pendingSubjectUpdates,
          );
          return Object.freeze({
            log,
            state: nextState,
            lastTurnSeq,
            updated: true,
            scenesAdded,
            operationsAdded: recoveryAppend.entry.operations.length,
            refused: recoveryAppend.refused,
          });
        }
      }

      const readSeqs = turns
        .filter((turn) => Object.hasOwn(log.read, turn.id))
        .map((turn) => turn.seq);
      const lastTurnSeq = readSeqs.length > 0 ? Math.max(...readSeqs) : 0;
      if (loaded.dirty || log.revision !== initialRevision || pendingSubjectUpdates.length > 0) {
        this.#persistBookAndCharacters(
          campaignId,
          {
            bookJson: JSON.stringify(log),
            lastTurnSeq,
            dirty: false,
          },
          pendingSubjectUpdates,
        );
      }
      return Object.freeze({
        log,
        state,
        lastTurnSeq,
        updated: false,
        scenesAdded: 0,
        operationsAdded: 0,
        refused: Object.freeze([]),
      });
    }

    const model = await this.#resolveModel(campaignId);
    const storeSettings = this.#store.getSettings();
    const defaults = ScribeService.#Defaults;
    const settings = ScribeService.Settings;
    const scribeMaxTokens = settings.MaxOutputTokens;
    const resolvedSettings = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, storeSettings);
    const scribeSampling = resolvedSettings.sampling[CampaignModelSettings.Settings.SlotNames.Scribe];
    const logicFallback = ScribeService.#resolveLogicFallback(resolvedSettings);
    const analyzerSettings = ScribeAnalyzer.Settings;
    const forbidCategories = ScribeWorldStateBridge.forbidCategoriesForCampaign({
      worldStateMigratedAt: loaded.worldStateMigratedAt,
    });
    const baseStoryPrompt = ScribeAnalyzer.storyPrompt({ forbidCategories });
    let remainingMissingSceneTurns = [...missingSceneTurns];
    let unpersistedSubjectUpdates = pendingSubjectUpdates;
    let cursor = 0;
    let batchCeiling = ScribeService.Settings.MaxBatchTurns;
    let lastTurnSeq = 0;
    let totalScenesAdded = 0;
    let totalOperationsAdded = 0;
    const allRefused = [];

    while (cursor < unreadTurns.length) {
      AbortError.throwIfAborted(signal, ScribeService.Settings.AbortMessage);

      const batchEnd = Math.min(unreadTurns.length, cursor + batchCeiling);
      const knowledgeDomains = this.#collectKnowledgeDomains(campaignId, domainSources, state);

      /**
       * @param {string} attemptModel
       * @param {string} attemptSystemPrompt
       * @returns {{budget: ReturnType<typeof RequestBudget.create>, batchTurns: Array<object>, batchMessages: Array<object>, batchPrompt: string}}
       * @throws {RangeError | Error}
       */
      const buildBatchForAttempt = (attemptModel, attemptSystemPrompt) => {
        const charsPerToken = RequestBudget.charsPerToken({ store: this.#store, model: attemptModel });
        const contextLength = this.#modelCatalog === null ? null : this.#modelCatalog.contextLength(attemptModel);
        const attemptBudget = RequestBudget.create({ contextLength, replyReserve: scribeMaxTokens, charsPerToken });
        const systemTokens = attemptBudget.estimate(attemptSystemPrompt);

        let selectedTurns = [];
        let selectedMessages = [];
        let selectedPrompt = analyzerSettings.Nothing;
        for (let batchEdge = cursor + defaults.One; batchEdge <= batchEnd; batchEdge += defaults.One) {
          const candidateTurns = unreadTurns.slice(cursor, batchEdge);
          const candidateIds = new Set(candidateTurns.map((turn) => turn.id));
          const candidateMessages = messages.filter((message) => candidateIds.has(message.id));
          const candidatePrompt = ScribeAnalyzer.input(
            state,
            player,
            candidateMessages,
            profile,
            premise,
            secretPremise,
            knowledgeDomains,
          );
          const candidateRepairPrompt = FormatRepair.buildUserPrompt({
            repairInstructions: settings.RepairLines,
            invalidOutput: analyzerSettings.Nothing,
            originalUserPrompt: candidatePrompt,
          });
          if (!attemptBudget.fits(systemTokens, candidateRepairPrompt)) {
            if (candidateTurns.length === defaults.One) {
              const usedTokens = systemTokens + attemptBudget.estimate(candidateRepairPrompt);
              throw new RangeError(
                `Scribe prompt for turn #${candidateTurns[defaults.Zero].seq} exceeds ${attemptModel} context limit (${usedTokens} estimated tokens > ${attemptBudget.limitTokens} input budget). Switch to a larger-context Scribe model.`,
              );
            }
            break;
          }
          selectedTurns = candidateTurns;
          selectedMessages = candidateMessages;
          selectedPrompt = candidatePrompt;
        }
        return {
          budget: attemptBudget,
          batchTurns: selectedTurns,
          batchMessages: selectedMessages,
          batchPrompt: selectedPrompt,
        };
      };

      const routed = await RefusalRouter.run({
        policy: loaded.refusalPolicy,
        primaryModel: model,
        primarySampling: scribeSampling,
        fallbackModel: logicFallback.model,
        fallbackSampling: logicFallback.sampling,
        expectXmlTags: false,
        stage: SpendStage.Scribe,
        signal,
        executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
          const attemptSystemPrompt = ContentGuidance.withLogicRetry(baseStoryPrompt, nonExplicit);
          const batchData = buildBatchForAttempt(attemptModel, attemptSystemPrompt);
          const attemptLogContext = action !== null
            ? ReplyLog.mergeContext(primaryLogContext, action, { overrideAction: true })
            : primaryLogContext;
          const attemptCompletion = await this.#client.complete({
            model: attemptModel,
            messages: [
              { role: defaults.RoleSystem, content: attemptSystemPrompt, cacheable: true },
              { role: defaults.RoleUser, content: batchData.batchPrompt },
            ],
            temperature: attemptSampling.temperature,
            minP: attemptSampling.minP,
            frequencyPenalty: attemptSampling.frequencyPenalty,
            presencePenalty: attemptSampling.presencePenalty,
            reasoning: attemptSampling.reasoning,
            maxTokens: scribeMaxTokens,
            maxReasoningHeadroom: settings.MaxReasoningHeadroom,
            stage: SpendStage.Scribe,
            campaignId,
            logContext: attemptLogContext,
            signal,
          });
          return {
            ...attemptCompletion,
            systemPrompt: attemptSystemPrompt,
            budget: batchData.budget,
            batchTurns: batchData.batchTurns,
            batchMessages: batchData.batchMessages,
            batchPrompt: batchData.batchPrompt,
          };
        },
      });

      const completion = routed.result;
      const finalModel = routed.finalModel;
      const finalSampling = routed.finalSampling;
      const finalBudget = completion.budget;
      const finalSystemPrompt = completion.systemPrompt;
      const batchTurns = completion.batchTurns;
      const batchMessages = completion.batchMessages;
      const batchPrompt = completion.batchPrompt;

      let answer = completion;
      let parsed = null;
      if (completion.truncated !== true) {
        parsed = ScribeAnswer.parseStory(completion.text, { forbidCategories });
        if (completion.text.trim().length > defaults.Zero && parsed.rows.size === defaults.Zero && parsed.refused.length > defaults.Zero) {
          const repairInstructions = ScribeRepairFeedback.selectInstructions({
            baseLines: settings.RepairLines,
            refused: parsed.refused,
            budget: finalBudget,
            systemPrompt: finalSystemPrompt,
            originalUserPrompt: batchPrompt,
            forbidCategories,
          });
          const repairResult = await FormatRepair.run({
            client: this.#client,
            model: finalModel,
            systemPrompt: finalSystemPrompt,
            systemCacheable: true,
            originalUserPrompt: batchPrompt,
            invalidOutput: completion.text,
            repairInstructions,
            budget: finalBudget,
            sampling: finalSampling,
            maxTokens: scribeMaxTokens,
            maxReasoningHeadroom: settings.MaxReasoningHeadroom,
            stage: SpendStage.Scribe,
            campaignId,
            logContext: repairLogContext,
            signal,
          });
          if (repairResult.skippedBudget) {
            throw new Error(ScribeService.#Messages.RepairBudgetExceeded);
          }
          answer = repairResult.completion;
          if (answer.truncated !== true) {
            parsed = ScribeAnswer.parseStory(answer.text, { forbidCategories });
            if (answer.text.trim().length > defaults.Zero && parsed.rows.size === defaults.Zero && parsed.refused.length > defaults.Zero) {
              throw new Error(ScribeService.#Messages.RepairUnparseable);
            }
          }
        }
      }

      if (answer.truncated === true) {
        if (batchTurns.length === defaults.One) {
          throw new RangeError(
            `Scribe answer for turn #${batchTurns[defaults.Zero].seq} was cut off at the Scribe output cap (${scribeMaxTokens} tokens) on ${finalModel}.`,
          );
        }
        batchCeiling = Math.floor(batchTurns.length / 2);
        continue;
      }

      AbortError.throwIfAborted(signal, ScribeService.Settings.AbortMessage);

      const nextBatchIndex = cursor + batchTurns.length;
      const nextBatchFirstSeq = nextBatchIndex < unreadTurns.length ? unreadTurns[nextBatchIndex].seq : null;
      const batchMissingScenes = remainingMissingSceneTurns.filter((turn) => {
        return nextBatchFirstSeq === null || turn.seq < nextBatchFirstSeq;
      });
      remainingMissingSceneTurns = remainingMissingSceneTurns.filter((turn) => !batchMissingScenes.includes(turn));
      const sceneTurnMap = new Map();
      for (const turn of [...batchMissingScenes, ...batchTurns]) {
        sceneTurnMap.set(turn.id, turn);
      }
      const sceneTurns = [...sceneTurnMap.values()].sort((left, right) => left.seq - right.seq);
      const sceneOps = this.synthesizeSceneOperations(sceneTurns, charactersById);

      const filteredLlmOps = ScribeOperationFilter.filter({
        operations: [...parsed.rows.values()],
        state,
        allCharacters,
        charactersById,
        turns,
        messages,
        sceneOps,
        excludedTypes: ScribeService.#ExcludedStoryTypes,
        forbidCategories,
      });

      const preparedLlmOps = ScribeIntakeAdapter.attachConcealKnowers({
        state,
        operations: filteredLlmOps,
        turns,
        charactersById,
        sceneOps,
      });

      const appendResult = ScribeLogCore.append(log, state, [...sceneOps, ...preparedLlmOps], {
        messages: batchMessages,
        origin: ScribeLogCore.Origin.Story,
        sources: sourcesByPosition,
        results: new Map(
          batchMessages.map((message) => [message.position, ScribeService.Settings.ReadResultStatus]),
        ),
      });

      state = ScribeReplay.run(log, order, null, fingerprints, null, null, messages, domainSources);
      const readSeqs = turns
        .filter((turn) => Object.hasOwn(log.read, turn.id))
        .map((turn) => turn.seq);
      lastTurnSeq = readSeqs.length > 0 ? Math.max(...readSeqs) : 0;

      const pendingUpdatesForCommit = unpersistedSubjectUpdates;
      this.#persistBookAndCharacters(
        campaignId,
        {
          bookJson: JSON.stringify(log),
          lastTurnSeq,
          dirty: nextBatchIndex < unreadTurns.length,
        },
        pendingUpdatesForCommit,
      );
      unpersistedSubjectUpdates = [];

      totalScenesAdded += appendResult.entry.operations.filter(
        (operation) => operation.type === ScribeAnswer.Type.Scene,
      ).length;
      totalOperationsAdded += appendResult.entry.operations.length;
      allRefused.push(...appendResult.refused);
      cursor = nextBatchIndex;
    }

    return Object.freeze({
      log,
      state,
      lastTurnSeq,
      updated: true,
      scenesAdded: totalScenesAdded,
      operationsAdded: totalOperationsAdded,
      refused: Object.freeze(allRefused),
    });
  }

  /**
   * @param {{campaignId: string, instruction: string, signal?: AbortSignal | null}} options
   * @returns {Promise<Readonly<{operations: readonly object[], refused: readonly object[], changes: readonly string[]}>>}
   * @throws {Error}
   */
  async tellPreview({ campaignId, instruction, signal = null } = {}) {
    if (typeof instruction !== 'string' || instruction.trim().length === 0) {
      throw new RangeError('instruction must be a non-empty string.');
    }
    AbortError.requireSignal(signal);

    const model = await this.#resolveModel(campaignId);
    const loaded = this.loadState(campaignId);
    const domainSources = this.#loadDomainSources(campaignId);
    const knowledgeDomains = this.#collectKnowledgeDomains(campaignId, domainSources, loaded.state);
    const latestTurn = loaded.turns.at(-1) ?? null;
    const anchorPosition = latestTurn?.seq ?? 0;
    const anchorId = latestTurn?.id ?? null;
    const promptPosition = anchorPosition > 0 ? anchorPosition : 1;

    const userPrompt = ScribeAnalyzer.notesInput(
      loaded.state,
      loaded.player,
      [{ text: instruction.trim(), position: promptPosition }],
      loaded.premise,
      loaded.secretPremise,
      knowledgeDomains,
    );

    const storeSettings = this.#store.getSettings();
    const tellMaxTokens = ScribeService.Settings.MaxOutputTokens;
    const resolvedSettings = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, storeSettings);
    const scribeSampling = resolvedSettings.sampling[CampaignModelSettings.Settings.SlotNames.Scribe];
    const logicFallback = ScribeService.#resolveLogicFallback(resolvedSettings);
    const defaults = ScribeService.#Defaults;
    const routedTell = await RefusalRouter.run({
      policy: loaded.refusalPolicy,
      primaryModel: model,
      primarySampling: scribeSampling,
      fallbackModel: logicFallback.model,
      fallbackSampling: logicFallback.sampling,
      expectXmlTags: false,
      stage: SpendStage.Scribe,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const attemptSystemPrompt = ContentGuidance.withLogicRetry(ScribeAnalyzer.NotesPrompt, nonExplicit);
        return await this.#client.complete({
          model: attemptModel,
          messages: [
            { role: defaults.RoleSystem, content: attemptSystemPrompt },
            { role: defaults.RoleUser, content: userPrompt },
          ],
          temperature: attemptSampling.temperature,
          minP: attemptSampling.minP,
          frequencyPenalty: attemptSampling.frequencyPenalty,
          presencePenalty: attemptSampling.presencePenalty,
          reasoning: attemptSampling.reasoning,
          maxTokens: tellMaxTokens,
          maxReasoningHeadroom: ScribeService.Settings.MaxReasoningHeadroom,
          stage: SpendStage.Scribe,
          campaignId,
          logContext: Object.freeze({ action: action ?? ReplyLogAction.ScribeTell }),
          signal,
        });
      },
    });
    const completion = routedTell.result;

    const parsed = ScribeAnswer.parse(completion.text);
    const operations = Object.freeze(
      parsed.operations.map((operation) => {
        if (anchorPosition === 0 && typeof operation.position === 'number') {
          return Object.freeze({ ...operation, position: 0 });
        }
        return operation;
      }),
    );

    const previewLog = structuredClone(loaded.log);
    const charactersById = new Map(domainSources.characters.map((character) => [character.id, character]));
    const applied = this.#applyTellOperations(previewLog, loaded.state, operations, loaded.turns, loaded.messages, {
      anchorPosition,
      anchorId,
      charactersById,
      domainSources,
    });

    return Object.freeze({
      operations,
      refused: Object.freeze([...parsed.refused, ...applied.refused]),
      changes: applied.changes,
    });
  }

  /**
   * @param {{campaignId: string, operations: ReadonlyArray<object>}} options
   * @returns {Readonly<{state: object, changes: readonly string[]}>}
   * @throws {Error}
   */
  tellCommit({ campaignId, operations } = {}) {
    if (!Array.isArray(operations)) {
      throw new TypeError('operations must be an array.');
    }

    const loaded = this.loadState(campaignId);
    if (operations.length === 0) {
      return Object.freeze({
        state: loaded.state,
        changes: this.describeChanges(loaded.state, loaded.state),
      });
    }

    const latestTurn = loaded.turns.at(-1) ?? null;
    const anchorPosition = latestTurn?.seq ?? 0;
    const anchorId = latestTurn?.id ?? null;

    const commitLog = structuredClone(loaded.log);
    const domainSources = this.#loadDomainSources(campaignId);
    const charactersById = new Map(domainSources.characters.map((character) => [character.id, character]));
    const applied = this.#applyTellOperations(commitLog, loaded.state, operations, loaded.turns, loaded.messages, {
      anchorPosition,
      anchorId,
      charactersById,
      domainSources,
    });

    if (applied.refused.length > 0) {
      const firstRefusal = applied.refused[0];
      throw new Error(`Tell operation refused (${firstRefusal.reason}): ${firstRefusal.operation.type}`);
    }

    if (commitLog.revision !== loaded.log.revision) {
      this.#store.saveScribeBook(campaignId, {
        bookJson: JSON.stringify(commitLog),
        lastTurnSeq: loaded.lastTurnSeq,
        dirty: loaded.dirty,
      });
    }

    return Object.freeze({
      state: applied.afterState,
      changes: applied.changes,
    });
  }

  /**
   * @param {object} beforeState
   * @param {object} afterState
   * @returns {readonly string[]}
   */
  describeChanges(beforeState, afterState) {
    const labelLimit = 60;
    const textLimit = 200;
    const cutText = '...';
    const controlChars = /[\p{Cc}\p{Zl}\p{Zp}]/gu;
    const formatChars = /\p{Cf}/gu;
    const quoteMarks = /(?!['’])\p{Quotation_Mark}/gu;
    const coveredStateKeys = [
      'revision',
      'subjects',
      'subjectDomains',
      'facts',
      'threads',
      'conflicts',
      'lookAlikes',
      'resolutions',
      'editOrigins',
      'editedSince',
      'inheritedForms',
      'decidedFacts',
    ];
    const subjectCoveredKeys = ['id', 'kind', 'label', 'aka'];
    const factCoveredKeys = ['id', 'status', 'hidden', 'scope', 'domains', 'told', 'widened', 'audience'];
    const factLinkKeys = ['replacedBy', 'ended'];
    const status = ScribeReplay.Status;

    /**
     * @param {unknown} value
     * @param {number} limit
     * @returns {string}
     */
    const clean = (value, limit) => {
      const flat = ScribeIntakeAdapter.collapse(
        String(value).replace(controlChars, ' ').replace(formatChars, ''),
      );
      const points = Array.from(flat);
      if (points.length <= limit) {
        return flat;
      }
      return points.slice(0, limit - cutText.length).join('') + cutText;
    };

    /**
     * @param {unknown} value
     * @param {number} limit
     * @returns {string}
     */
    const quote = (value, limit) => {
      const inside = clean(value, limit).replace(quoteMarks, "'");
      return `"${inside}"`;
    };

    /**
     * @param {ReadonlyMap<string, string>} labelsMap
     * @param {object} fact
     * @returns {string}
     */
    const describeFact = (labelsMap, fact) => {
      const subjectLabel = quote(labelsMap.get(fact.subject), labelLimit);
      const textSuffix = `: ${quote(fact.text, textLimit)}`;
      if (fact.category !== ScribeCategory.Settings.RelationCategory) {
        return `${subjectLabel}, ${clean(fact.category, labelLimit)}${textSuffix}`;
      }
      const target = fact.target === null ? fact.targetText : labelsMap.get(fact.target);
      return `${subjectLabel} toward ${quote(target, labelLimit)}${textSuffix}`;
    };

    /**
     * @param {object} entry
     * @param {readonly string[]} omitted
     * @returns {string}
     */
    const serial = (entry, omitted) => {
      const kept = {};
      for (const key of Object.keys(entry)) {
        if (!omitted.includes(key)) {
          kept[key] = entry[key];
        }
      }
      return JSON.stringify(kept, (key, value) => {
        const tag = Object.prototype.toString.call(value);
        if (tag === '[object Map]' || tag === '[object Set]') {
          return Array.from(value, (item) => JSON.stringify(item)).sort();
        }
        return value;
      });
    };

    const lines = [];
    const labelOf = new Map();
    const subjects = new Map();
    const kept = new Map();
    const facts = new Map();
    const finals = new Map();
    const threads = new Map();
    const conflicts = new Map();

    for (const subject of beforeState.subjects) {
      subjects.set(subject.id, subject);
      labelOf.set(subject.id, subject.label);
    }
    for (const subject of afterState.subjects) {
      labelOf.set(subject.id, subject.label);
      kept.set(subject.id, subject);
    }
    for (const fact of beforeState.facts) {
      facts.set(fact.id, fact);
    }
    for (const fact of afterState.facts) {
      finals.set(fact.id, fact);
    }
    for (const thread of beforeState.threads) {
      threads.set(thread.id, thread);
    }
    /**
     * @param {{subject: string, category: string}} conflict
     * @returns {string}
     */
    const conflictKey = (conflict) => JSON.stringify([conflict.subject, conflict.category]);
    for (const conflict of beforeState.conflicts) {
      conflicts.set(conflictKey(conflict), conflict);
    }

    /**
     * @param {{hidden: boolean}} fact
     * @returns {string}
     */
    const mark = (fact) => (fact.hidden ? 'Hidden' : 'Not hidden');
    const named = new Set();
    /**
     * @param {string} subjectId
     * @param {string} aliasName
     * @returns {string}
     * @throws {TypeError}
     */
    const nameKey = (subjectId, aliasName) => `${subjectId}|${ScribeText.normaliseName(aliasName)}`;

    for (const subject of afterState.subjects) {
      if (!subjects.has(subject.id)) {
        lines.push(`New ${clean(subject.kind, labelLimit)}: ${quote(subject.label, labelLimit)}`);
        const own = [ScribeText.normaliseName(subject.label), ScribeText.normaliseName(subject.name)];
        for (const alias of subject.aka) {
          if (!own.includes(ScribeText.normaliseName(alias))) {
            named.add(nameKey(subject.id, alias));
            lines.push(`Another name for ${quote(subject.label, labelLimit)}: ${quote(alias, labelLimit)}`);
          }
        }
      }
    }
    for (const subject of afterState.subjects) {
      const earlier = subjects.get(subject.id);
      if (earlier !== undefined && earlier.kind !== subject.kind) {
        lines.push(`Becomes a ${clean(subject.kind, labelLimit)}: ${quote(subject.label, labelLimit)}`);
      }
    }
    for (const subject of afterState.subjects) {
      const earlier = subjects.get(subject.id);
      if (earlier !== undefined && earlier.label !== subject.label) {
        lines.push(`Renamed: ${quote(earlier.label, labelLimit)} is now ${quote(subject.label, labelLimit)}`);
      }
    }
    for (const subject of afterState.subjects) {
      const earlier = subjects.get(subject.id);
      if (earlier === undefined) {
        continue;
      }
      for (const alias of subject.aka) {
        if (!earlier.aka.includes(alias)) {
          named.add(nameKey(subject.id, alias));
          lines.push(`Another name for ${quote(subject.label, labelLimit)}: ${quote(alias, labelLimit)}`);
        }
      }
      for (const alias of earlier.aka) {
        if (!subject.aka.includes(alias)) {
          named.add(nameKey(subject.id, alias));
          lines.push(`No longer a name for ${quote(subject.label, labelLimit)}: ${quote(alias, labelLimit)}`);
        }
      }
    }
    for (const subject of beforeState.subjects) {
      if (!kept.has(subject.id)) {
        lines.push(`Leaves the book: ${quote(subject.label, labelLimit)}`);
      }
    }
    for (const subject of afterState.subjects) {
      const earlier = subjects.get(subject.id);
      if (earlier !== undefined && serial(earlier, subjectCoveredKeys) !== serial(subject, subjectCoveredKeys)) {
        lines.push(`Something else changes: ${quote(subject.label, labelLimit)}`);
      }
    }
    for (const fact of afterState.facts) {
      if (facts.has(fact.id)) {
        continue;
      }
      const said = `: ${describeFact(labelOf, fact)}`;
      const pinned = fact.made || fact.pinned ? ', pinned' : '';
      lines.push(
        fact.status === status.InForce
          ? `${mark(fact)}, new${pinned}${said}`
          : `${mark(fact)}, new but not in force (${clean(fact.status, labelLimit)})${pinned}${said}`,
      );
    }
    for (const fact of beforeState.facts) {
      if (!finals.has(fact.id)) {
        lines.push(`${mark(fact)}, removed: ${describeFact(labelOf, fact)}`);
      }
    }
    for (const fact of afterState.facts) {
      const earlier = facts.get(fact.id);
      if (earlier !== undefined && earlier.status !== fact.status) {
        lines.push(
          `${mark(fact)}, was ${clean(earlier.status, labelLimit)}, becomes ${clean(fact.status, labelLimit)}: ${describeFact(labelOf, fact)}`,
        );
        const reason = fact.status === status.Ended && fact.ended ? fact.ended.reason : '';
        if (clean(reason, textLimit) !== '') {
          lines.push(`${mark(fact)}, reason given for the end: ${describeFact(labelOf, fact)}: ${quote(reason, textLimit)}`);
        }
      }
    }
    for (const fact of afterState.facts) {
      const earlier = facts.get(fact.id);
      if (earlier !== undefined && earlier.hidden !== fact.hidden) {
        const prefix = earlier.hidden ? 'Was hidden, becomes not hidden: ' : 'Was not hidden, becomes hidden: ';
        lines.push(`${prefix}${describeFact(labelOf, fact)}`);
      }
    }
    for (const fact of afterState.facts) {
      const earlier = facts.get(fact.id);
      if (
        earlier !== undefined &&
        JSON.stringify([earlier.told, earlier.widened, earlier.audience ?? null]) !==
          JSON.stringify([fact.told, fact.widened, fact.audience ?? null])
      ) {
        lines.push(`${mark(fact)}, who knows it changes: ${describeFact(labelOf, fact)}`);
      }
    }
    for (const fact of afterState.facts) {
      const earlier = facts.get(fact.id);
      if (earlier === undefined) {
        continue;
      }
      const omitted = earlier.status === fact.status ? factCoveredKeys : [...factCoveredKeys, ...factLinkKeys];
      const members = Object.keys(fact).filter((member) => {
        return (
          !omitted.includes(member) &&
          serial({ member: earlier[member] }, []) !== serial({ member: fact[member] }, [])
        );
      });
      if (members.length > 0) {
        lines.push(`${mark(fact)}, also changes (${members.join(', ')}): ${describeFact(labelOf, fact)}`);
      }
    }
    const presentConflicts = new Set();
    for (const conflict of afterState.conflicts) {
      presentConflicts.add(conflictKey(conflict));
      const earlier = conflicts.get(conflictKey(conflict));
      const said = `${quote(labelOf.get(conflict.subject), labelLimit)}, ${clean(conflict.category, labelLimit)}`;
      if (earlier === undefined) {
        lines.push(`A conflict for you to rule: ${said}`);
      } else if (serial(earlier, []) !== serial(conflict, [])) {
        lines.push(`A conflict changes: ${said}`);
      }
    }
    for (const conflict of beforeState.conflicts) {
      if (!presentConflicts.has(conflictKey(conflict))) {
        lines.push(
          `A conflict would be settled: ${quote(labelOf.get(conflict.subject), labelLimit)}, ${clean(conflict.category, labelLimit)}`,
        );
      }
    }
    const remainingThreads = new Set();
    for (const thread of afterState.threads) {
      remainingThreads.add(thread.id);
      const earlier = threads.get(thread.id);
      const threadText = quote(thread.text, textLimit);
      if (earlier === undefined) {
        lines.push(`${thread.closed === null ? 'Open thread: ' : 'New thread, already closed: '}${threadText}`);
      } else if (earlier.closed === null && thread.closed !== null) {
        lines.push(`Thread closed: ${threadText}`);
      } else if (earlier.closed !== null && thread.closed === null) {
        lines.push(`Thread reopened: ${threadText}`);
      } else if (serial(earlier, []) !== serial(thread, [])) {
        lines.push(`Thread changes: ${threadText}`);
      }
    }
    for (const thread of beforeState.threads) {
      if (!remainingThreads.has(thread.id)) {
        lines.push(`Thread removed: ${quote(thread.text, textLimit)}`);
      }
    }
    for (const member of Object.keys(afterState)) {
      if (
        coveredStateKeys.includes(member) ||
        serial({ member: beforeState[member] }, []) === serial({ member: afterState[member] }, [])
      ) {
        continue;
      }
      let said = false;
      if (member === 'aliases') {
        const known = new Set(beforeState[member].map((entry) => JSON.stringify(entry)));
        const final = new Set(afterState[member].map((entry) => JSON.stringify(entry)));
        const moved = [
          ...afterState[member].filter((entry) => !known.has(JSON.stringify(entry))),
          ...beforeState[member].filter((entry) => !final.has(JSON.stringify(entry))),
        ];
        said = moved.every((entry) => named.has(nameKey(entry.subject, entry.name)));
      }
      if (!said) {
        lines.push(`Something else in the book would change: ${clean(member, labelLimit)}`);
      }
    }
    return Object.freeze(lines.length === 0 ? ['Nothing in the book would change.'] : lines);
  }

  /**
   * @param {string} campaignId
   * @returns {Promise<string>}
   * @throws {Error}
   */
  async #resolveModel(campaignId) {
    if (this.#client === null) {
      throw new Error('OpenRouterClient is required for Scribe LLM operations.');
    }
    let resolved = null;
    if (this.#modelProvider !== null) {
      resolved = await this.#modelProvider({ stage: SpendStage.Scribe, campaignId });
    } else {
      resolved = CampaignModelSettings.resolveForCampaign(this.#store, campaignId).models.scribe;
    }
    if (typeof resolved !== 'string' || resolved.trim().length === 0) {
      throw new Error('Scribe model is not configured.');
    }
    return resolved.trim();
  }

  /**
   * @param {string} campaignId
   * @param {{bookJson: string, lastTurnSeq: number, dirty: boolean}} bookPayload
   * @param {ReadonlyArray<{characterId: string, scribeSubjectId: string}>} pendingSubjectUpdates
   * @returns {void}
   */
  #persistBookAndCharacters(campaignId, bookPayload, pendingSubjectUpdates) {
    this.#store.saveScribeBook(campaignId, bookPayload);
    for (const update of pendingSubjectUpdates) {
      this.#store.updateCharacter(campaignId, update.characterId, { scribeSubjectId: update.scribeSubjectId });
    }
  }

  /**
   * @param {object} log
   * @param {object} beforeState
   * @param {ReadonlyArray<object>} operations
   * @param {ReadonlyArray<object>} turns
   * @param {readonly object[]} messages
   * @param {{anchorPosition: number, anchorId: string | null, charactersById?: ReadonlyMap<string, object>, domainSources?: {characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>} | null}} anchor
   * @returns {{afterState: object, changes: readonly string[], refused: readonly object[]}}
   * @throws {Error}
   */
  #applyTellOperations(log, beforeState, operations, turns, messages, anchor) {
    const answerOps = [];
    const rulingOps = [];
    for (const operation of operations) {
      if (operation === null || typeof operation !== 'object') {
        throw new TypeError('Each tell operation must be an object.');
      }
      if (Object.hasOwn(ScribeAnswer.Type, operation.type)) {
        answerOps.push(operation);
      } else if (Object.hasOwn(ScribeLogCore.Ruling, operation.type)) {
        rulingOps.push(operation);
      } else {
        throw new RangeError(`Unsupported tell operation type: ${String(operation.type)}`);
      }
    }

    const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(messages.map((message) => [message.id, message.fingerprint]));
    let currentState = beforeState;

    let refused = Object.freeze([]);
    if (answerOps.length > 0) {
      const noteMessagesMap = new Map();
      noteMessagesMap.set(0, { id: null, position: 0, text: 'note' });
      noteMessagesMap.set(anchor.anchorPosition, {
        id: anchor.anchorId,
        position: anchor.anchorPosition,
        text: 'note',
      });
      for (const turn of turns) {
        if (!noteMessagesMap.has(turn.seq)) {
          noteMessagesMap.set(turn.seq, { id: turn.id, position: turn.seq, text: 'note' });
        }
      }
      const preparedAnswerOps = ScribeIntakeAdapter.attachConcealKnowers({
        state: currentState,
        operations: answerOps,
        turns,
        charactersById: anchor.charactersById ?? new Map(),
      });
      const appendResult = ScribeLogCore.append(log, currentState, preparedAnswerOps, {
        messages: [...noteMessagesMap.values()],
        origin: ScribeLogCore.Origin.Notes,
      });
      refused = appendResult.refused;
      if (refused.length === 0 && appendResult.entry.operations.length === 0) {
        log.entries.pop();
        log.nextSequence -= 1;
        log.revision -= 1;
      } else {
        currentState = ScribeReplay.run(log, order, null, fingerprints, null, null, messages, anchor.domainSources ?? null);
      }
    }

    for (const rulingOp of rulingOps) {
      ScribeLogCore.rule(log, currentState, rulingOp);
      currentState = ScribeReplay.run(log, order, null, fingerprints, null, null, messages, anchor.domainSources ?? null);
    }

    return {
      afterState: currentState,
      changes: this.describeChanges(beforeState, currentState),
      refused,
    };
  }
}
