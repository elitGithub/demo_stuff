import { CastNameMatcher } from '../engine/CastNameMatcher.mjs';
import { PlayerMessageReader } from '../engine/PlayerMessageReader.mjs';
import { ScribeAnswer } from './ScribeAnswer.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeLogCore } from './ScribeLogCore.mjs';
import { ScribeText } from './ScribeText.mjs';

export class ScribeOperationFilter {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    MaxNewTraitsPerSubjectPerTurn: 1,
    MaxNewTraitsPerBatch: 2,
    UnknownPositionKey: '',
    TraitCapKeySeparator: '::',
    TraitCategory: 'trait',
    AkaCategory: ScribeLogCore.Settings.AkaCategory,
    AkaChangeTypes: Object.freeze([ScribeAnswer.Type.Fact, ScribeAnswer.Type.Change]),
    AkaDisallowedPunctuationPattern: /[,;]/,
    WordSplitPattern: /\s+/,
    MaxAkaWords: 6,
    MaxAkaLength: 60,
    QuotedDialogueTraitPattern: /^(?:states|says|said|asks|asked|tells|told|replies|replied|whispers|whispered|mutters|muttered|shouts|shouted|calls|called|remarks|remarked|declares|declared|adds|added|answers|answered|comments|commented)\s+["\u201c'\u2018]/i,
    FactOperationTypes: Object.freeze([
      ScribeAnswer.Type.Fact,
      ScribeAnswer.Type.Change,
      ScribeAnswer.Type.Refine,
    ]),
    LabeledOperationTypes: Object.freeze([
      ScribeAnswer.Type.Subject,
      ScribeAnswer.Type.Alias,
      ScribeAnswer.Type.Fact,
      ScribeAnswer.Type.Change,
      ScribeAnswer.Type.Refine,
      ScribeAnswer.Type.End,
      ScribeAnswer.Type.Conceal,
      ScribeAnswer.Type.Told,
    ]),
    AbsentCastFilterTypes: Object.freeze([
      ScribeAnswer.Type.Fact,
      ScribeAnswer.Type.Change,
      ScribeAnswer.Type.Refine,
      ScribeAnswer.Type.End,
    ]),
    PinnedProtectedTypes: Object.freeze([
      ScribeAnswer.Type.Change,
      ScribeAnswer.Type.Refine,
      ScribeAnswer.Type.End,
    ]),
    EmptyList: Object.freeze([]),
    AllowedOptionKeys: Object.freeze([
      'operations',
      'state',
      'allCharacters',
      'charactersById',
      'turns',
      'messages',
      'sceneOps',
      'allowedTypes',
      'excludedTypes',
      'forbidCategories',
      'protectPinnedFacts',
      'maxNewTraitsPerSubjectPerTurn',
      'maxNewTraitsPerBatch',
    ]),
    Types: Object.freeze({
      Object: 'object',
      String: 'string',
      Boolean: 'boolean',
      Number: 'number',
    }),
    Errors: Object.freeze({
      OptionsObject: 'ScribeOperationFilter.filter options must be a plain object.',
      OptionsSymbols: 'ScribeOperationFilter.filter options must not have symbol keys.',
      UnknownOptionKeyPrefix: 'Unsupported ScribeOperationFilter.filter option key: ',
      OperationsArray: 'operations must be an array.',
      StateObject: 'state must be a valid Scribe replay state.',
      AllCharactersArray: 'allCharacters must be an array.',
      CharactersByIdMap: 'charactersById must be a Map.',
      TurnsArray: 'turns must be an array.',
      MessagesArray: 'messages must be an array.',
      SceneOpsArray: 'sceneOps must be an array.',
      AllowedTypesList: 'allowedTypes must be null, an array, or a Set.',
      ExcludedTypesList: 'excludedTypes must be null, an array, or a Set.',
      ForbidCategoriesList: 'forbidCategories must be null, an array of strings, or a Set of strings.',
      ProtectPinnedFactsBoolean: 'protectPinnedFacts must be a boolean.',
      MaxNewTraitsPerSubjectPerTurnInvalid: 'maxNewTraitsPerSubjectPerTurn must be null or a non-negative safe integer.',
      MaxNewTraitsPerBatchInvalid: 'maxNewTraitsPerBatch must be null or a non-negative safe integer.',
    }),
  });

  /**
   * @param {unknown} value
   * @param {string} errorMessage
   * @param {boolean} [normalizeLower]
   * @returns {Set<string> | null}
   * @throws {TypeError}
   */
  static #toTypeSet(value, errorMessage, normalizeLower = false) {
    const settings = ScribeOperationFilter.Settings;
    if (value === null || value === undefined) {
      return null;
    }
    if (!(value instanceof Set) && !Array.isArray(value)) {
      throw new TypeError(errorMessage);
    }
    const normalizedSet = new Set();
    for (const entry of value) {
      if (typeof entry !== settings.Types.String) {
        throw new TypeError(errorMessage);
      }
      if (normalizeLower) {
        const cleaned = entry.trim().toLowerCase();
        if (cleaned.length > settings.Zero) {
          normalizedSet.add(cleaned);
        }
      } else {
        normalizedSet.add(entry);
      }
    }
    return normalizedSet;
  }

  /**
   * @param {unknown} value
   * @param {string} errorMessage
   * @returns {number | null}
   * @throws {TypeError | RangeError}
   */
  static #validateOptionalCap(value, errorMessage) {
    const settings = ScribeOperationFilter.Settings;
    if (value === null) {
      return null;
    }
    if (typeof value !== settings.Types.Number) {
      throw new TypeError(errorMessage);
    }
    if (!Number.isSafeInteger(value) || value < settings.Zero) {
      throw new RangeError(errorMessage);
    }
    return value;
  }

  /**
   * @param {{operations: ReadonlyArray<object>, state: object, allCharacters: ReadonlyArray<object>, charactersById: ReadonlyMap<string, object>, turns: ReadonlyArray<object>, messages: ReadonlyArray<object>, sceneOps?: ReadonlyArray<object>, allowedTypes?: ReadonlyArray<string> | ReadonlySet<string> | null, excludedTypes?: ReadonlyArray<string> | ReadonlySet<string> | null, forbidCategories?: ReadonlyArray<string> | ReadonlySet<string> | null, protectPinnedFacts?: boolean, maxNewTraitsPerSubjectPerTurn?: number | null, maxNewTraitsPerBatch?: number | null}} options
   * @returns {Array<object>}
   * @throws {TypeError | RangeError}
   */
  static filter(options) {
    const settings = ScribeOperationFilter.Settings;
    const types = settings.Types;
    const errors = settings.Errors;

    if (
      options === null ||
      typeof options !== types.Object ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError(errors.OptionsObject);
    }
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(errors.OptionsSymbols);
    }
    for (const optionKey of Object.keys(options)) {
      if (!settings.AllowedOptionKeys.includes(optionKey)) {
        throw new TypeError(`${errors.UnknownOptionKeyPrefix}${optionKey}`);
      }
    }

    const {
      operations,
      state,
      allCharacters,
      charactersById,
      turns,
      messages,
      sceneOps = settings.EmptyList,
      allowedTypes = null,
      excludedTypes = null,
      forbidCategories = null,
      protectPinnedFacts = false,
      maxNewTraitsPerSubjectPerTurn = settings.MaxNewTraitsPerSubjectPerTurn,
      maxNewTraitsPerBatch = settings.MaxNewTraitsPerBatch,
    } = options;

    if (!Array.isArray(operations)) {
      throw new TypeError(errors.OperationsArray);
    }
    if (
      state === null ||
      typeof state !== types.Object ||
      !Array.isArray(state.subjects) ||
      !Array.isArray(state.facts)
    ) {
      throw new TypeError(errors.StateObject);
    }
    if (!Array.isArray(allCharacters)) {
      throw new TypeError(errors.AllCharactersArray);
    }
    if (!(charactersById instanceof Map)) {
      throw new TypeError(errors.CharactersByIdMap);
    }
    if (!Array.isArray(turns)) {
      throw new TypeError(errors.TurnsArray);
    }
    if (!Array.isArray(messages)) {
      throw new TypeError(errors.MessagesArray);
    }
    if (!Array.isArray(sceneOps)) {
      throw new TypeError(errors.SceneOpsArray);
    }
    if (typeof protectPinnedFacts !== types.Boolean) {
      throw new TypeError(errors.ProtectPinnedFactsBoolean);
    }

    const allowedSet = ScribeOperationFilter.#toTypeSet(allowedTypes, errors.AllowedTypesList);
    const excludedSet = ScribeOperationFilter.#toTypeSet(excludedTypes, errors.ExcludedTypesList);
    const forbiddenCategorySet = ScribeOperationFilter.#toTypeSet(forbidCategories, errors.ForbidCategoriesList, true);
    const resolvedSubjectTurnCap = ScribeOperationFilter.#validateOptionalCap(
      maxNewTraitsPerSubjectPerTurn,
      errors.MaxNewTraitsPerSubjectPerTurnInvalid,
    );
    const resolvedBatchCap = ScribeOperationFilter.#validateOptionalCap(
      maxNewTraitsPerBatch,
      errors.MaxNewTraitsPerBatchInvalid,
    );
    const refinementTargetByFrom = new Map();
    if (protectPinnedFacts && Array.isArray(state.refinements)) {
      for (const refinement of state.refinements) {
        if (
          refinement !== null &&
          typeof refinement === types.Object &&
          typeof refinement.from === types.String &&
          typeof refinement.to === types.String
        ) {
          const fromId = refinement.from.trim().toUpperCase();
          const toId = refinement.to.trim().toUpperCase();
          if (fromId.length > settings.Zero && toId.length > settings.Zero) {
            refinementTargetByFrom.set(fromId, toId);
          }
        }
      }
    }

    const candidateOps = operations.filter((operation) => {
      if (allowedSet !== null && !allowedSet.has(operation.type)) {
        return false;
      }
      if (excludedSet !== null && excludedSet.has(operation.type)) {
        return false;
      }
      if (
        forbiddenCategorySet !== null &&
        operation.type === ScribeAnswer.Type.Fact &&
        typeof operation.category === types.String &&
        forbiddenCategorySet.has(operation.category.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        settings.FactOperationTypes.includes(operation.type) &&
        operation.category === settings.TraitCategory &&
        typeof operation.text === types.String &&
        settings.QuotedDialogueTraitPattern.test(operation.text.trim())
      ) {
        return false;
      }
      const isAkaCategory =
        typeof operation.category === types.String &&
        operation.category.trim().toLowerCase() === settings.AkaCategory;
      const referencedAkaFact =
        typeof operation.fact === types.String &&
        ScribeLogCore.lookup(state.facts, operation.fact.trim().toUpperCase())?.category === settings.AkaCategory;
      if (operation.type === ScribeAnswer.Type.Refine && (isAkaCategory || referencedAkaFact)) {
        return false;
      }
      const isAkaFactOp =
        settings.AkaChangeTypes.includes(operation.type) &&
        (isAkaCategory || (operation.type === ScribeAnswer.Type.Change && referencedAkaFact));
      const isAliasOp = operation.type === ScribeAnswer.Type.Alias;
      if (isAkaFactOp || isAliasOp) {
        const rawAlias = isAliasOp ? operation.name : operation.text;
        if (typeof rawAlias !== types.String) {
          return false;
        }
        const trimmedAlias = rawAlias.trim();
        if (
          trimmedAlias.length === settings.Zero ||
          settings.AkaDisallowedPunctuationPattern.test(trimmedAlias) ||
          trimmedAlias.length > settings.MaxAkaLength ||
          trimmedAlias.split(settings.WordSplitPattern).length > settings.MaxAkaWords
        ) {
          return false;
        }
      }
      if (settings.LabeledOperationTypes.includes(operation.type)) {
        for (const fieldValue of [operation.label, operation.name, operation.target, operation.owner]) {
          if (typeof fieldValue === types.String && ScribeAnswer.Settings.FactId.test(fieldValue.trim())) {
            return false;
          }
        }
      }
      if (
        protectPinnedFacts &&
        settings.PinnedProtectedTypes.includes(operation.type) &&
        typeof operation.fact === types.String
      ) {
        const visitedFactIds = new Set();
        let currentFactId = operation.fact.trim().toUpperCase();
        while (currentFactId !== undefined && !visitedFactIds.has(currentFactId)) {
          visitedFactIds.add(currentFactId);
          const targetFact = ScribeLogCore.lookup(state.facts, currentFactId);
          if (targetFact !== undefined && targetFact.pinned === true) {
            return false;
          }
          currentFactId = refinementTargetByFrom.get(currentFactId);
        }
      }
      return true;
    });

    const castBySubjectId = new Map();
    for (const character of allCharacters) {
      if (
        !character.archived &&
        character.isPlayer !== true &&
        typeof character.scribeSubjectId === types.String &&
        character.scribeSubjectId.trim().length > settings.Zero
      ) {
        const survivingId = ScribeKnowledge.survivor(state, character.scribeSubjectId.trim());
        castBySubjectId.set(survivingId, character);
      }
    }

    const subjectIdByNormName = new Map();
    const subjectAkaById = new Map();
    /**
     * @param {unknown} rawName
     * @param {string} subjectId
     * @returns {void}
     */
    const registerNormName = (rawName, subjectId) => {
      if (typeof rawName !== types.String || rawName.trim().length === settings.Zero) {
        return;
      }
      const normName = ScribeText.normaliseName(rawName);
      if (normName.length > settings.Zero && !subjectIdByNormName.has(normName)) {
        subjectIdByNormName.set(normName, subjectId);
      }
    };

    const activeSubjects = state.subjects.filter((subject) => subject.mergedInto === null);
    for (const subject of activeSubjects) {
      subjectAkaById.set(subject.id, subject.aka);
      registerNormName(subject.label, subject.id);
    }
    for (const subject of activeSubjects) {
      registerNormName(subject.name, subject.id);
    }
    for (const subject of activeSubjects) {
      if (Array.isArray(subject.aka)) {
        for (const aka of subject.aka) {
          registerNormName(aka, subject.id);
        }
      }
    }

    const factSubjectById = new Map();
    for (const fact of state.facts) {
      factSubjectById.set(fact.id, ScribeKnowledge.survivor(state, fact.subject));
    }

    /**
     * @param {Set<string>} targetSet
     * @param {unknown} characterId
     * @returns {void}
     */
    const addCharacterSubject = (targetSet, characterId) => {
      if (typeof characterId !== types.String) {
        return;
      }
      const character = charactersById.get(characterId);
      if (
        character !== undefined &&
        typeof character.scribeSubjectId === types.String &&
        character.scribeSubjectId.trim().length > settings.Zero
      ) {
        targetSet.add(ScribeKnowledge.survivor(state, character.scribeSubjectId.trim()));
      }
    };

    /**
     * @param {Set<string>} targetSet
     * @param {{subject?: unknown, label?: unknown, from: number | null, until: number | null}} attendee
     * @param {number} seq
     * @returns {void}
     */
    const addAttendeeSubject = (targetSet, attendee, seq) => {
      if (!ScribeKnowledge.within(attendee, seq)) {
        return;
      }
      if (typeof attendee.subject === types.String && attendee.subject.trim().length > settings.Zero) {
        targetSet.add(ScribeKnowledge.survivor(state, attendee.subject.trim()));
        return;
      }
      if (typeof attendee.label === types.String && attendee.label.trim().length > settings.Zero) {
        const resolvedId = subjectIdByNormName.get(ScribeText.normaliseName(attendee.label));
        if (resolvedId !== undefined) {
          targetSet.add(resolvedId);
        }
      }
    };

    const presentSubjectIdsBySeq = new Map();
    for (const turn of turns) {
      const presentSet = new Set();
      if (Array.isArray(turn.beats)) {
        for (const beat of turn.beats) {
          if (PlayerMessageReader.isAwayStoredBeat(turn, beat)) {
            continue;
          }
          addCharacterSubject(presentSet, beat?.characterId);
          if (Array.isArray(beat?.witnessIds)) {
            for (const witnessId of beat.witnessIds) {
              addCharacterSubject(presentSet, witnessId);
            }
          }
        }
      }

      const existingScene = ScribeKnowledge.sceneAt(state, turn.seq);
      if (existingScene !== null && Array.isArray(existingScene.present)) {
        for (const attendee of existingScene.present) {
          addAttendeeSubject(presentSet, attendee, turn.seq);
        }
      }

      for (const sceneOp of sceneOps) {
        if (sceneOp.first <= turn.seq && turn.seq <= sceneOp.last) {
          for (const attendee of sceneOp.present) {
            addAttendeeSubject(presentSet, attendee, turn.seq);
          }
        }
      }

      presentSubjectIdsBySeq.set(turn.seq, presentSet);
    }

    const turnTextBySeq = new Map(messages.map((message) => [message.position, message.text]));
    const castFilteredOps = CastNameMatcher.filterAbsentCastOperations({
      operations: candidateOps,
      castBySubjectId,
      subjectIdByNormName,
      subjectAkaById,
      factSubjectById,
      presentSubjectIdsBySeq,
      turnTextBySeq,
      aliasType: ScribeAnswer.Type.Alias,
      factLikeTypes: settings.AbsentCastFilterTypes,
      toldType: ScribeAnswer.Type.Told,
      normaliseName: ScribeText.normaliseName,
    });

    const keptOps = [];
    let batchTraitCount = settings.Zero;
    const subjectTurnTraitCounts = new Map();
    for (const operation of castFilteredOps) {
      const isNewTraitFact =
        operation.type === ScribeAnswer.Type.Fact &&
        typeof operation.category === types.String &&
        operation.category.trim().toLowerCase() === settings.TraitCategory;
      if (!isNewTraitFact) {
        keptOps.push(operation);
        continue;
      }
      const normLabel = typeof operation.label === types.String
        ? ScribeText.normaliseName(operation.label)
        : settings.UnknownPositionKey;
      const subjectKey = subjectIdByNormName.get(normLabel) ?? normLabel;
      const positionKey = Number.isInteger(operation.position)
        ? String(operation.position)
        : settings.UnknownPositionKey;
      const subjectTurnKey = `${subjectKey}${settings.TraitCapKeySeparator}${positionKey}`;
      const currentSubjectTurnCount = subjectTurnTraitCounts.get(subjectTurnKey) ?? settings.Zero;
      if (
        (resolvedBatchCap !== null && batchTraitCount >= resolvedBatchCap) ||
        (resolvedSubjectTurnCap !== null && currentSubjectTurnCount >= resolvedSubjectTurnCap)
      ) {
        continue;
      }
      batchTraitCount += settings.One;
      subjectTurnTraitCounts.set(subjectTurnKey, currentSubjectTurnCount + settings.One);
      keptOps.push(operation);
    }
    return keptOps;
  }

  static {
    Object.freeze(this);
  }
}
