import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';

export class CastNameMatcher {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    MinFirstNameLength: 3,
    MinAliasLength: 2,
    MinMultiWordTokens: 2,
    SurrogatePairWidth: 2,
    EmptyText: '',
    Space: ' ',
    KeySeparator: '|',
    NormalizeForm: 'NFKD',
    EmptyList: Object.freeze([]),
    WhitespaceSplitPattern: /\s+/u,
    WhitespaceCollapsePattern: /\s+/gu,
    PunctuationTrimPattern: /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,
    DiacriticPattern: /\p{M}+/gu,
    WordCharPattern: /[\p{L}\p{N}_]/u,
    HonorificTokens: Object.freeze(
      new Set([
        'lord',
        'lady',
        'master',
        'mistress',
        'sir',
        'ser',
        'dame',
        'captain',
        'commander',
        'lieutenant',
        'sergeant',
        'general',
        'king',
        'queen',
        'prince',
        'princess',
        'duke',
        'duchess',
        'baron',
        'baroness',
        'count',
        'countess',
        'archmage',
        'mage',
        'doctor',
        'dr',
        'professor',
        'father',
        'mother',
        'brother',
        'sister',
        'elder',
        'steward',
        'warden',
        'keeper',
        'high',
        'grand',
        'old',
        'young',
      ]),
    ),
    Errors: Object.freeze({
      FullNameType: 'fullName must be a string.',
      CharactersArray: 'characters must be an array.',
      EncounterNpcsArray: 'activeEncounterNpcs must be an array.',
      TextType: 'text must be a string.',
      FilterOptionsObject: 'filterAbsentCastOperations options must be a plain object.',
    }),
  });

  /**
   * @param {string} rawText
   * @returns {string}
   */
  static #foldPhrase(rawText) {
    const settings = CastNameMatcher.Settings;
    return rawText
      .normalize(settings.NormalizeForm)
      .replace(settings.DiacriticPattern, settings.EmptyText)
      .replace(settings.WhitespaceCollapsePattern, settings.Space)
      .trim()
      .toLowerCase();
  }

  /**
   * @param {Array<string>} labels
   * @param {Set<string>} seenLower
   * @param {string} candidate
   * @returns {void}
   */
  static #pushUniqueLabel(labels, seenLower, candidate) {
    const lowered = candidate.toLowerCase();
    if (!seenLower.has(lowered)) {
      seenLower.add(lowered);
      labels.push(candidate);
    }
  }

  /**
   * @param {string} fullName
   * @returns {string | null}
   * @throws {TypeError}
   */
  static extractFirstName(fullName) {
    const settings = CastNameMatcher.Settings;
    if (typeof fullName !== 'string') {
      throw new TypeError(settings.Errors.FullNameType);
    }
    const trimmed = fullName.trim();
    if (trimmed.length === settings.Zero) {
      return null;
    }
    const tokens = trimmed.split(settings.WhitespaceSplitPattern);
    let startIndex = settings.Zero;
    while (startIndex < tokens.length) {
      const normalizedToken = tokens[startIndex]
        .normalize(settings.NormalizeForm)
        .replace(settings.DiacriticPattern, settings.EmptyText)
        .replace(settings.PunctuationTrimPattern, settings.EmptyText)
        .toLowerCase();
      if (!settings.HonorificTokens.has(normalizedToken)) {
        break;
      }
      startIndex += settings.One;
    }
    if (tokens.length - startIndex < settings.MinMultiWordTokens) {
      return null;
    }
    const firstToken = tokens[startIndex].replace(settings.PunctuationTrimPattern, settings.EmptyText);
    if (Array.from(firstToken).length < settings.MinFirstNameLength) {
      return null;
    }
    return firstToken;
  }

  /**
   * @param {ReadonlyArray<{name?: unknown, aliases?: unknown, archived?: boolean, isPlayer?: boolean}>} characters
   * @param {ReadonlyArray<{name?: unknown, handle?: unknown, active?: boolean, presence?: string}>} [activeEncounterNpcs]
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static collectInSceneCastLabels(characters, activeEncounterNpcs = CastNameMatcher.Settings.EmptyList) {
    const settings = CastNameMatcher.Settings;
    if (!Array.isArray(characters)) {
      throw new TypeError(settings.Errors.CharactersArray);
    }
    if (!Array.isArray(activeEncounterNpcs)) {
      throw new TypeError(settings.Errors.EncounterNpcsArray);
    }

    const activeWalkOnNames = new Set();
    for (const npc of activeEncounterNpcs) {
      if (npc === null || typeof npc !== 'object') {
        continue;
      }
      const isNonDeparted = EncounterNpcPresence.isValid(npc.presence)
        ? npc.presence !== EncounterNpcPresence.Departed
        : npc.active === true;
      if (!isNonDeparted) {
        continue;
      }
      for (const rawField of [npc.name, npc.handle]) {
        if (typeof rawField === 'string') {
          const trimmedField = rawField.trim();
          if (trimmedField.length > settings.Zero) {
            activeWalkOnNames.add(trimmedField.toLowerCase());
          }
        }
      }
    }

    const labels = [];
    const seenLower = new Set();
    for (const character of characters) {
      if (
        character === null ||
        typeof character !== 'object' ||
        character.archived ||
        character.isPlayer === true ||
        typeof character.name !== 'string'
      ) {
        continue;
      }
      const trimmedName = character.name.trim();
      if (trimmedName.length === settings.Zero) {
        continue;
      }
      CastNameMatcher.#pushUniqueLabel(labels, seenLower, trimmedName);

      if (Array.isArray(character.aliases)) {
        for (const alias of character.aliases) {
          if (typeof alias !== 'string') {
            continue;
          }
          const trimmedAlias = alias.trim();
          if (trimmedAlias.length === settings.Zero) {
            continue;
          }
          const isSingleWord = !settings.WhitespaceSplitPattern.test(trimmedAlias);
          if (isSingleWord && activeWalkOnNames.has(trimmedAlias.toLowerCase())) {
            continue;
          }
          CastNameMatcher.#pushUniqueLabel(labels, seenLower, trimmedAlias);
        }
      }

      const firstName = CastNameMatcher.extractFirstName(trimmedName);
      if (firstName !== null && !activeWalkOnNames.has(firstName.toLowerCase())) {
        CastNameMatcher.#pushUniqueLabel(labels, seenLower, firstName);
      }
    }

    return Object.freeze(labels);
  }

  /**
   * @param {{name?: unknown, aliases?: unknown} | null | undefined} character
   * @param {ReadonlyArray<string> | null | undefined} subjectAka
   * @param {string} text
   * @returns {boolean}
   * @throws {TypeError}
   */
  static isExplicitlyNamedInText(character, subjectAka, text) {
    const settings = CastNameMatcher.Settings;
    if (typeof text !== 'string') {
      throw new TypeError(settings.Errors.TextType);
    }
    if (character === null || typeof character !== 'object') {
      return false;
    }
    const foldedText = CastNameMatcher.#foldPhrase(text);
    if (foldedText.length === settings.Zero) {
      return false;
    }

    const candidates = [];
    const trimmedName = typeof character.name === 'string' ? character.name.trim() : settings.EmptyText;
    if (trimmedName.length > settings.Zero) {
      candidates.push(trimmedName);
      const firstName = CastNameMatcher.extractFirstName(trimmedName);
      if (firstName !== null) {
        candidates.push(firstName);
      }
    }
    for (const aliasList of [character.aliases, subjectAka]) {
      if (!Array.isArray(aliasList)) {
        continue;
      }
      for (const alias of aliasList) {
        if (typeof alias !== 'string') {
          continue;
        }
        const trimmedAlias = alias.trim();
        if (Array.from(trimmedAlias).length >= settings.MinAliasLength) {
          candidates.push(trimmedAlias);
        }
      }
    }

    for (const candidate of candidates) {
      const foldedCandidate = CastNameMatcher.#foldPhrase(candidate);
      if (foldedCandidate.length === settings.Zero) {
        continue;
      }
      let searchFrom = settings.Zero;
      while (searchFrom <= foldedText.length - foldedCandidate.length) {
        const matchIndex = foldedText.indexOf(foldedCandidate, searchFrom);
        if (matchIndex < settings.Zero) {
          break;
        }
        const charBefore = matchIndex > settings.Zero
          ? Array.from(
              foldedText.slice(Math.max(settings.Zero, matchIndex - settings.SurrogatePairWidth), matchIndex),
            ).pop()
          : settings.EmptyText;
        const afterIndex = matchIndex + foldedCandidate.length;
        const charAfter = afterIndex < foldedText.length
          ? Array.from(foldedText.slice(afterIndex, afterIndex + settings.SurrogatePairWidth))[settings.Zero]
          : settings.EmptyText;
        const beforeBoundary = charBefore.length === settings.Zero || !settings.WordCharPattern.test(charBefore);
        const afterBoundary = charAfter.length === settings.Zero || !settings.WordCharPattern.test(charAfter);
        if (beforeBoundary && afterBoundary) {
          return true;
        }
        searchFrom = matchIndex + settings.One;
      }
    }

    return false;
  }

  /**
   * @param {{operations: ReadonlyArray<object>, castBySubjectId: Map<string, object>, subjectIdByNormName: Map<string, string>, subjectAkaById: Map<string, ReadonlyArray<string>>, factSubjectById: Map<string, string>, presentSubjectIdsBySeq: Map<number, Set<string>>, turnTextBySeq: Map<number, string>, aliasType: string, factLikeTypes: ReadonlyArray<string>, toldType: string, normaliseName: (name: string) => string}} options
   * @returns {Array<object>}
   * @throws {TypeError}
   */
  static filterAbsentCastOperations(options) {
    const settings = CastNameMatcher.Settings;
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError(settings.Errors.FilterOptionsObject);
    }

    const {
      operations,
      castBySubjectId,
      subjectIdByNormName,
      subjectAkaById,
      factSubjectById,
      presentSubjectIdsBySeq,
      turnTextBySeq,
      aliasType,
      factLikeTypes,
      toldType,
      normaliseName,
    } = options;

    if (castBySubjectId.size === settings.Zero || operations.length === settings.Zero) {
      return [...operations];
    }

    /**
     * @param {unknown} rawName
     * @returns {string | null}
     */
    const resolveSubjectId = (rawName) => {
      if (typeof rawName !== 'string') {
        return null;
      }
      const trimmed = rawName.trim();
      if (trimmed.length === settings.Zero) {
        return null;
      }
      const normalized = normaliseName(trimmed);
      if (typeof normalized !== 'string' || normalized.length === settings.Zero) {
        return null;
      }
      return subjectIdByNormName.get(normalized) ?? null;
    };

    /**
     * @param {string} subjectId
     * @param {number} seq
     * @returns {boolean}
     */
    const isPresentAtSeq = (subjectId, seq) => {
      const presentSet = presentSubjectIdsBySeq.get(seq);
      return presentSet !== undefined && presentSet.has(subjectId);
    };

    /**
     * @param {object} castCharacter
     * @param {string} subjectId
     * @param {number} seq
     * @returns {boolean}
     */
    const isNamedAtSeq = (castCharacter, subjectId, seq) => {
      const text = turnTextBySeq.get(seq) ?? settings.EmptyText;
      return CastNameMatcher.isExplicitlyNamedInText(castCharacter, subjectAkaById.get(subjectId), text);
    };

    const blockedAbsentCastAtPosition = new Set();
    const afterAliasPass = [];

    for (const operation of operations) {
      if (operation.type === aliasType) {
        const subjectId = resolveSubjectId(operation.label);
        const castCharacter = subjectId === null ? undefined : castBySubjectId.get(subjectId);
        if (
          castCharacter !== undefined &&
          !isPresentAtSeq(subjectId, operation.position) &&
          !isNamedAtSeq(castCharacter, subjectId, operation.position)
        ) {
          blockedAbsentCastAtPosition.add(`${subjectId}${settings.KeySeparator}${operation.position}`);
          continue;
        }
      }
      afterAliasPass.push(operation);
    }

    /**
     * @param {string} subjectId
     * @param {number} position
     * @returns {boolean}
     */
    const isBlockedAbsentCast = (subjectId, position) => {
      const castCharacter = castBySubjectId.get(subjectId);
      if (castCharacter === undefined) {
        return false;
      }
      if (blockedAbsentCastAtPosition.has(`${subjectId}${settings.KeySeparator}${position}`)) {
        return true;
      }
      if (isPresentAtSeq(subjectId, position)) {
        return false;
      }
      return (
        !isNamedAtSeq(castCharacter, subjectId, position) &&
        !isNamedAtSeq(castCharacter, subjectId, position - settings.One)
      );
    };

    const keptOperations = [];
    for (const operation of afterAliasPass) {
      const checkedSubjectIds = [];
      if (factLikeTypes.includes(operation.type)) {
        if (typeof operation.fact === 'string') {
          const factSubjectId = factSubjectById.get(operation.fact);
          if (factSubjectId !== undefined) {
            checkedSubjectIds.push(factSubjectId);
          }
        }
        const labelSubjectId = resolveSubjectId(operation.label);
        if (labelSubjectId !== null) {
          checkedSubjectIds.push(labelSubjectId);
        }
        if (operation.target !== null && operation.target !== undefined) {
          const targetSubjectId = resolveSubjectId(operation.target);
          if (targetSubjectId !== null) {
            checkedSubjectIds.push(targetSubjectId);
          }
        }
      } else if (operation.type === toldType) {
        if (typeof operation.fact === 'string') {
          const factSubjectId = factSubjectById.get(operation.fact);
          if (factSubjectId !== undefined) {
            checkedSubjectIds.push(factSubjectId);
          }
        }
        const ownerSubjectId = resolveSubjectId(operation.owner);
        if (ownerSubjectId !== null) {
          checkedSubjectIds.push(ownerSubjectId);
        }
        const recipientSubjectId = resolveSubjectId(operation.label);
        if (recipientSubjectId !== null) {
          checkedSubjectIds.push(recipientSubjectId);
        }
      }

      const hasBlockedCastSubject = checkedSubjectIds.some((subjectId) => {
        return isBlockedAbsentCast(subjectId, operation.position);
      });
      if (!hasBlockedCastSubject) {
        keptOperations.push(operation);
      }
    }

    return keptOperations;
  }

  static {
    Object.freeze(this);
  }
}
