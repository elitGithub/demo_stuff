import { randomUUID } from 'node:crypto';
import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { GlossaryMatcher } from './GlossaryMatcher.mjs';
import { RequestBudget } from './RequestBudget.mjs';
import { SceneGate } from './SceneGate.mjs';

export class EncounterNpcRoster {
  static Settings = Object.freeze({
    MaxHandleLength: 48,
    MaxNameLength: 80,
    MaxFieldLength: 120,
    MaxAppearanceLength: 600,
    MaxPersonalityLength: 600,
    MaxStatusLength: 300,
    DefaultDepartedLimit: 20,
    One: 1,
    MinMatchTokenLength: 3,
    HandleFallback: 'npc',
    HandleHyphen: '-',
    HandleSlugStripPattern: /[^a-z0-9]+/g,
    HandleTrimHyphenPattern: /^-+|-+$/g,
    ControlCharPattern: /\p{Cc}+/gu,
    AngleBracketPattern: /[<>]/g,
    Space: ' ',
    EmptyText: '',
    LineSeparator: '\n',
    PipeSeparator: ' | ',
    CommaSeparator: ', ',
    CommaDelimiter: ',',
    SemicolonSeparator: '; ',
    EarlierLabelSeparator: ' / ',
    EarlierLabelsTypeError: 'encounterNpcs must be an array.',
    ActiveOpenTag: '<active_encounters>',
    ActiveCloseTag: '</active_encounters>',
    RemoteOpenTag: '<remote_encounters>',
    RemoteCloseTag: '</remote_encounters>',
    DepartedOpenTag: '<departed_encounters>',
    DepartedCloseTag: '</departed_encounters>',
    BulletHandlePrefix: '- [handle: ',
    HandleCloseBracket: '] ',
    UnnamedLabel: '(unnamed)',
    LockedPrefix: 'LOCKED: ',
    AppearancePrefix: 'Appearance: ',
    RolePrefix: 'Role: ',
    DemeanorPrefix: 'Demeanor: ',
    StatusPrefix: 'Status: ',
    MannerPrefix: 'Manner: ',
    WantsPrefix: 'Wants: ',
    LimitPrefix: 'Limit: ',
    KnowledgePrefix: 'Knowledge: ',
    KnowledgeCommonOnly: 'common only',
    MaxKnowledgeDomainLength: 60,
    MaxKnowledgeDomains: 20,
    EmptyKnowledgeDomains: Object.freeze([]),
    KnowledgeDomainsTypeError: 'NPC knowledge domains must be a string, array of strings, null, or undefined.',
    Zero: 0,
    StringType: 'string',
    PersonalityRejectionKind: 'npc_personality',
    PersonalityRejectionReason: 'npc_personality_blocked',
    PersonalityFields: Object.freeze(['manner', 'limit']),
    ParenOpen: ' (',
    ParenClose: ')',
    ResolutionStatus: Object.freeze({
      Matched: 'matched',
      Ambiguous: 'ambiguous',
      Unknown: 'unknown',
    }),
    PresenceFilter: Object.freeze({
      NonDeparted: 'non_departed',
      NonActive: 'non_active',
      Departed: 'departed',
    }),
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {unknown} rawValue
   * @returns {string}
   * @throws {TypeError}
   */
  static slugify(rawValue) {
    if (rawValue === null || rawValue === undefined) {
      return EncounterNpcRoster.Settings.EmptyText;
    }
    if (typeof rawValue !== 'string') {
      throw new TypeError('Handle input must be a string, null, or undefined.');
    }
    const settings = EncounterNpcRoster.Settings;
    return rawValue
      .toLowerCase()
      .replace(settings.HandleSlugStripPattern, settings.HandleHyphen)
      .replace(settings.HandleTrimHyphenPattern, settings.EmptyText)
      .slice(0, settings.MaxHandleLength)
      .replace(settings.HandleTrimHyphenPattern, settings.EmptyText);
  }

  /**
   * @param {unknown} rawValue
   * @param {number} maxLength
   * @returns {string}
   * @throws {TypeError}
   */
  static sanitizeText(rawValue, maxLength) {
    const settings = EncounterNpcRoster.Settings;
    if (rawValue === null || rawValue === undefined) {
      return settings.EmptyText;
    }
    if (typeof rawValue !== 'string') {
      throw new TypeError('NPC text field must be a string, null, or undefined.');
    }
    const cleaned = rawValue
      .toWellFormed()
      .replace(settings.ControlCharPattern, settings.Space)
      .replace(settings.AngleBracketPattern, settings.EmptyText)
      .trim();
    if (cleaned.length === 0) {
      return settings.EmptyText;
    }
    return Array.from(cleaned).slice(0, maxLength).join(settings.EmptyText).trim();
  }

  /**
   * @param {unknown} existingName
   * @param {unknown} candidateName
   * @param {{allowPrefix?: boolean}} [options]
   * @returns {boolean}
   */
  static namesMatch(existingName, candidateName, { allowPrefix = false } = {}) {
    if (typeof existingName !== 'string' || typeof candidateName !== 'string') {
      return false;
    }
    const left = existingName.trim().toLowerCase();
    const right = candidateName.trim().toLowerCase();
    if (left.length === 0 || right.length === 0) {
      return false;
    }
    if (left === right) {
      return true;
    }
    if (!allowPrefix) {
      return false;
    }
    const space = EncounterNpcRoster.Settings.Space;
    return left.startsWith(`${right}${space}`) || right.startsWith(`${left}${space}`);
  }

  /**
   * @param {{mergedIntoCharacterId?: string | null}} npc
   * @returns {boolean}
   */
  static isMerged(npc) {
    return typeof npc.mergedIntoCharacterId === EncounterNpcRoster.Settings.StringType &&
      npc.mergedIntoCharacterId.length > EncounterNpcRoster.Settings.Zero;
  }

  /**
   * @param {ReadonlyArray<{name?: string, handle: string, mergedIntoCharacterId?: string | null}>} encounterNpcs
   * @param {string} characterId
   * @returns {string}
   * @throws {TypeError}
   */
  static earlierLabels(encounterNpcs, characterId) {
    const settings = EncounterNpcRoster.Settings;
    if (!Array.isArray(encounterNpcs)) {
      throw new TypeError(settings.EarlierLabelsTypeError);
    }
    return encounterNpcs
      .filter((npc) => EncounterNpcRoster.isMerged(npc) && npc.mergedIntoCharacterId === characterId)
      .map((npc) => {
        const name = EncounterNpcRoster.sanitizeText(npc.name, settings.MaxNameLength);
        return name.length > settings.Zero ? name : npc.handle;
      })
      .join(settings.EarlierLabelSeparator);
  }

  /**
   * @param {object} npc
   * @returns {string}
   */
  static presenceOf(npc) {
    if (EncounterNpcPresence.isValid(npc.presence)) {
      return npc.presence;
    }
    return npc.active === true ? EncounterNpcPresence.Active : EncounterNpcPresence.Departed;
  }

  /**
   * @param {unknown} rawValue
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static parseKnowledgeDomains(rawValue) {
    const settings = EncounterNpcRoster.Settings;
    if (rawValue === null || rawValue === undefined) {
      return settings.EmptyKnowledgeDomains;
    }
    let rawItems;
    if (typeof rawValue === settings.StringType) {
      rawItems = rawValue.split(settings.CommaDelimiter);
    } else if (Array.isArray(rawValue)) {
      for (const item of rawValue) {
        if (typeof item !== settings.StringType) {
          throw new TypeError(settings.KnowledgeDomainsTypeError);
        }
      }
      rawItems = rawValue;
    } else {
      throw new TypeError(settings.KnowledgeDomainsTypeError);
    }
    const seenDomains = new Set();
    const normalized = [];
    for (const rawItem of rawItems) {
      const cleaned = EncounterNpcRoster.sanitizeText(rawItem, settings.MaxKnowledgeDomainLength).toLowerCase();
      if (cleaned.length === settings.Zero || seenDomains.has(cleaned)) {
        continue;
      }
      seenDomains.add(cleaned);
      normalized.push(cleaned);
      if (normalized.length >= settings.MaxKnowledgeDomains) {
        break;
      }
    }
    return Object.freeze(normalized);
  }

  /**
   * @param {object} npc
   * @param {{includePrivatePersonality?: boolean}} [options]
   * @returns {string}
   * @throws {TypeError}
   */
  static formatNpcDetailLine(npc, { includePrivatePersonality = true } = {}) {
    if (!EncounterNpcRoster.#isPlainObject(npc)) {
      throw new TypeError('Each NPC entry must be a plain object.');
    }
    if (typeof includePrivatePersonality !== 'boolean') {
      throw new TypeError('includePrivatePersonality must be a boolean.');
    }
    const settings = EncounterNpcRoster.Settings;
    const displayName = typeof npc.name === 'string' && npc.name.trim().length > 0
      ? npc.name.trim()
      : settings.UnnamedLabel;
    const segments = [displayName];
    const lockedTraits = [npc.species, npc.gender, npc.age]
      .filter((trait) => typeof trait === 'string' && trait.trim().length > 0)
      .map((trait) => trait.trim());
    if (lockedTraits.length > 0) {
      segments.push(`${settings.LockedPrefix}${lockedTraits.join(settings.CommaSeparator)}`);
    }
    if (typeof npc.appearance === 'string' && npc.appearance.trim().length > 0) {
      segments.push(`${settings.AppearancePrefix}${npc.appearance.trim()}`);
    }
    if (typeof npc.role === 'string' && npc.role.trim().length > 0) {
      segments.push(`${settings.RolePrefix}${npc.role.trim()}`);
    }
    if (typeof npc.demeanor === 'string' && npc.demeanor.trim().length > 0) {
      segments.push(`${settings.DemeanorPrefix}${npc.demeanor.trim()}`);
    }
    if (typeof npc.status === 'string' && npc.status.trim().length > 0) {
      segments.push(`${settings.StatusPrefix}${npc.status.trim()}`);
    }
    if (typeof npc.manner === 'string' && npc.manner.trim().length > 0) {
      segments.push(`${settings.MannerPrefix}${npc.manner.trim()}`);
    }
    if (includePrivatePersonality) {
      if (typeof npc.wants === 'string' && npc.wants.trim().length > 0) {
        segments.push(`${settings.WantsPrefix}${npc.wants.trim()}`);
      }
      if (typeof npc.limit === 'string' && npc.limit.trim().length > 0) {
        segments.push(`${settings.LimitPrefix}${npc.limit.trim()}`);
      }
      const knowledgeDomains = EncounterNpcRoster.parseKnowledgeDomains(
        npc.knowledgeDomains !== undefined ? npc.knowledgeDomains : npc.knowledge,
      );
      const knowledgeLabel = knowledgeDomains.length > settings.Zero
        ? knowledgeDomains.join(settings.CommaSeparator)
        : settings.KnowledgeCommonOnly;
      segments.push(`${settings.KnowledgePrefix}${knowledgeLabel}`);
    }
    return segments.join(settings.PipeSeparator);
  }

  /**
   * @param {ReadonlyArray<object>} workingNpcs
   * @param {unknown} rawHandle
   * @param {unknown} [rawName]
   * @param {{presenceFilter?: string | null, preferNonDeparted?: boolean}} [options]
   * @returns {Readonly<{status: 'matched', npc: object} | {status: 'ambiguous', candidates: ReadonlyArray<object>} | {status: 'unknown'}>}
   * @throws {TypeError | RangeError}
   */
  static findByHandleOrName(
    workingNpcs,
    rawHandle,
    rawName = EncounterNpcRoster.Settings.EmptyText,
    { presenceFilter = null, preferNonDeparted = false } = {},
  ) {
    if (!Array.isArray(workingNpcs)) {
      throw new TypeError('workingNpcs must be an array.');
    }
    if (typeof preferNonDeparted !== 'boolean') {
      throw new TypeError('preferNonDeparted must be a boolean.');
    }
    const settings = EncounterNpcRoster.Settings;
    const validFilters = Object.values(settings.PresenceFilter);
    if (presenceFilter !== null && (typeof presenceFilter !== 'string' || !validFilters.includes(presenceFilter))) {
      throw new RangeError(`Invalid presenceFilter: ${String(presenceFilter)}`);
    }

    /**
     * @param {object} npc
     * @returns {boolean}
     */
    const matchesFilter = (npc) => {
      if (presenceFilter === null) {
        return true;
      }
      const npcPresence = EncounterNpcRoster.presenceOf(npc);
      if (presenceFilter === settings.PresenceFilter.NonDeparted) {
        return npcPresence !== EncounterNpcPresence.Departed;
      }
      if (presenceFilter === settings.PresenceFilter.NonActive) {
        return npcPresence !== EncounterNpcPresence.Active;
      }
      return npcPresence === EncounterNpcPresence.Departed;
    };

    const lookupHandle = EncounterNpcRoster.slugify(rawHandle);
    if (lookupHandle.length > 0) {
      const handleMatch = workingNpcs.find((npc) => npc.handle === lookupHandle);
      if (handleMatch !== undefined) {
        if (matchesFilter(handleMatch)) {
          return Object.freeze({ status: settings.ResolutionStatus.Matched, npc: handleMatch });
        }
        return Object.freeze({ status: settings.ResolutionStatus.Unknown });
      }
    }

    const cleanName = EncounterNpcRoster.sanitizeText(rawName, settings.MaxNameLength);
    const cleanHandle = EncounterNpcRoster.sanitizeText(rawHandle, settings.MaxNameLength);
    const candidateTexts = [];
    if (cleanName.length > 0) {
      candidateTexts.push(cleanName);
    }
    if (cleanHandle.length > 0 && cleanHandle.toLowerCase() !== cleanName.toLowerCase()) {
      candidateTexts.push(cleanHandle);
    }

    for (const candidateText of candidateTexts) {
      const filteredMatches = workingNpcs.filter((npc) => {
        return matchesFilter(npc) && EncounterNpcRoster.namesMatch(npc.name, candidateText);
      });
      if (preferNonDeparted && filteredMatches.length > settings.One) {
        const nonDepartedMatches = filteredMatches.filter((npc) => {
          return EncounterNpcRoster.presenceOf(npc) !== EncounterNpcPresence.Departed;
        });
        if (nonDepartedMatches.length === settings.One) {
          return Object.freeze({ status: settings.ResolutionStatus.Matched, npc: nonDepartedMatches[0] });
        }
      }
      if (filteredMatches.length === settings.One) {
        return Object.freeze({ status: settings.ResolutionStatus.Matched, npc: filteredMatches[0] });
      }
      if (filteredMatches.length > settings.One) {
        return Object.freeze({
          status: settings.ResolutionStatus.Ambiguous,
          candidates: Object.freeze([...filteredMatches]),
        });
      }
    }
    return Object.freeze({ status: settings.ResolutionStatus.Unknown });
  }

  /**
   * @param {object} targetNpc
   * @param {{name?: unknown, role?: unknown, demeanor?: unknown, status?: unknown, manner?: unknown, wants?: unknown, limit?: unknown, knowledge?: unknown, knowledgeDomains?: unknown}} fields
   * @param {{playerText?: string, rejectedChanges?: Array<object>, nowIso: string, forceTimestamp?: boolean}} [options]
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static applyMutableAndPersonality(
    targetNpc,
    fields,
    { playerText = EncounterNpcRoster.Settings.EmptyText, rejectedChanges = [], nowIso, forceTimestamp = false } = {},
  ) {
    if (!EncounterNpcRoster.#isPlainObject(targetNpc)) {
      throw new TypeError('targetNpc must be a plain object.');
    }
    if (!EncounterNpcRoster.#isPlainObject(fields)) {
      throw new TypeError('fields must be a plain object.');
    }
    if (typeof playerText !== 'string') {
      throw new TypeError('playerText must be a string.');
    }
    if (!Array.isArray(rejectedChanges)) {
      throw new TypeError('rejectedChanges must be an array.');
    }
    if (typeof nowIso !== 'string' || nowIso.trim().length === 0) {
      throw new RangeError('nowIso must be a non-empty string.');
    }
    if (typeof forceTimestamp !== 'boolean') {
      throw new TypeError('forceTimestamp must be a boolean.');
    }

    const settings = EncounterNpcRoster.Settings;
    const cleanName = EncounterNpcRoster.sanitizeText(fields.name, settings.MaxNameLength);
    const cleanRole = EncounterNpcRoster.sanitizeText(fields.role, settings.MaxFieldLength);
    const cleanDemeanor = EncounterNpcRoster.sanitizeText(fields.demeanor, settings.MaxFieldLength);
    const cleanStatus = EncounterNpcRoster.sanitizeText(fields.status, settings.MaxStatusLength);
    const cleanWants = EncounterNpcRoster.sanitizeText(fields.wants, settings.MaxPersonalityLength);
    const incomingPersonality = {
      manner: EncounterNpcRoster.sanitizeText(fields.manner, settings.MaxPersonalityLength),
      limit: EncounterNpcRoster.sanitizeText(fields.limit, settings.MaxPersonalityLength),
    };

    let mutableChanged = false;
    const existingNameEmpty = typeof targetNpc.name !== 'string' || targetNpc.name.length === 0;
    if (existingNameEmpty && cleanName.length > 0) {
      targetNpc.name = cleanName;
      mutableChanged = true;
    }
    if (cleanRole.length > 0 && targetNpc.role !== cleanRole) {
      targetNpc.role = cleanRole;
      mutableChanged = true;
    }
    if (cleanDemeanor.length > 0 && targetNpc.demeanor !== cleanDemeanor) {
      targetNpc.demeanor = cleanDemeanor;
      mutableChanged = true;
    }
    if (cleanStatus.length > 0 && targetNpc.status !== cleanStatus) {
      targetNpc.status = cleanStatus;
      mutableChanged = true;
    }
    if (cleanWants.length > settings.Zero && targetNpc.wants !== cleanWants) {
      targetNpc.wants = cleanWants;
      mutableChanged = true;
    }
    if (fields.knowledgeDomains !== undefined || fields.knowledge !== undefined) {
      const nextKnowledge = EncounterNpcRoster.parseKnowledgeDomains(
        fields.knowledgeDomains !== undefined ? fields.knowledgeDomains : fields.knowledge,
      );
      if (nextKnowledge.length > settings.Zero) {
        const existingKnowledge = EncounterNpcRoster.parseKnowledgeDomains(targetNpc.knowledgeDomains);
        const knowledgeChanged =
          nextKnowledge.length !== existingKnowledge.length ||
          nextKnowledge.some((domain, domainIndex) => domain !== existingKnowledge[domainIndex]);
        if (knowledgeChanged) {
          targetNpc.knowledgeDomains = nextKnowledge;
          mutableChanged = true;
        }
      }
    }

    let personalityChanged = false;
    let playerMatched = null;
    for (const field of settings.PersonalityFields) {
      const nextValue = incomingPersonality[field];
      if (typeof nextValue !== 'string' || nextValue.length === 0) {
        continue;
      }
      const existingValue = typeof targetNpc[field] === 'string' ? targetNpc[field] : settings.EmptyText;
      if (nextValue === existingValue) {
        continue;
      }
      if (existingValue.length === 0) {
        targetNpc[field] = nextValue;
        personalityChanged = true;
        continue;
      }
      if (playerMatched === null) {
        const playerTokens = GlossaryMatcher.tokenize(playerText);
        if (playerTokens.length === 0) {
          playerMatched = false;
        } else {
          const playerTokenSet = new Set(playerTokens);
          let matched = false;
          if (typeof targetNpc.name === 'string' && targetNpc.name.trim().length > 0) {
            const nameTokens = GlossaryMatcher.tokenize(targetNpc.name);
            const isSingleStopWordName = nameTokens.length === settings.One &&
              SceneGate.Settings.StopWords.has(nameTokens[0]);
            if (!isSingleStopWordName && GlossaryMatcher.containsTokenPhrase(playerTokens, nameTokens)) {
              matched = true;
            } else {
              for (const token of nameTokens) {
                if (
                  token.length >= settings.MinMatchTokenLength &&
                  !SceneGate.Settings.StopWords.has(token) &&
                  playerTokenSet.has(token)
                ) {
                  matched = true;
                  break;
                }
              }
            }
          }
          if (!matched) {
            for (const candidate of [targetNpc.handle, targetNpc.role]) {
              if (typeof candidate !== 'string' || candidate.trim().length === 0) {
                continue;
              }
              for (const token of GlossaryMatcher.tokenize(candidate)) {
                if (
                  token.length >= settings.MinMatchTokenLength &&
                  !SceneGate.Settings.StopWords.has(token) &&
                  playerTokenSet.has(token)
                ) {
                  matched = true;
                  break;
                }
              }
              if (matched) {
                break;
              }
            }
          }
          playerMatched = matched;
        }
      }
      if (playerMatched) {
        targetNpc[field] = nextValue;
        personalityChanged = true;
      } else {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.PersonalityRejectionKind,
            reason: settings.PersonalityRejectionReason,
            handle: targetNpc.handle,
            field,
          }),
        );
      }
    }

    if (forceTimestamp || mutableChanged || personalityChanged) {
      targetNpc.updatedAt = nowIso;
    }
  }

  /**
   * @param {{workingNpcs: Array<object>, allTakenHandles: Set<string>, createdThisTurnIds: Set<string>, rawAdd: object, sceneNumber: number, turnSeq: number, playerText?: string, rejectedChanges?: Array<object>, nowIso: string, arrivedIds: Set<string>, remoteConnectedIds: Set<string>, leftIds: Set<string>}} [options]
   * @returns {object}
   * @throws {TypeError | RangeError}
   */
  static applyAddEntry(options = {}) {
    if (!EncounterNpcRoster.#isPlainObject(options)) {
      throw new TypeError('applyAddEntry options must be a plain object.');
    }
    const settings = EncounterNpcRoster.Settings;
    const {
      workingNpcs,
      allTakenHandles,
      createdThisTurnIds,
      rawAdd,
      sceneNumber,
      turnSeq,
      playerText = settings.EmptyText,
      rejectedChanges = [],
      nowIso,
      arrivedIds,
      remoteConnectedIds,
      leftIds,
    } = options;

    if (!Array.isArray(workingNpcs)) {
      throw new TypeError('workingNpcs must be an array.');
    }
    if (!(allTakenHandles instanceof Set)) {
      throw new TypeError('allTakenHandles must be a Set.');
    }
    if (!(createdThisTurnIds instanceof Set)) {
      throw new TypeError('createdThisTurnIds must be a Set.');
    }
    if (!EncounterNpcRoster.#isPlainObject(rawAdd)) {
      throw new TypeError('Each entry in plan.npcAdds must be a plain object.');
    }
    if (!Number.isInteger(sceneNumber) || sceneNumber < settings.One) {
      throw new RangeError(`sceneNumber must be a positive integer: ${String(sceneNumber)}`);
    }
    if (!Number.isInteger(turnSeq) || turnSeq < 0) {
      throw new RangeError(`turnSeq must be a non-negative integer: ${String(turnSeq)}`);
    }
    if (typeof playerText !== 'string') {
      throw new TypeError('playerText must be a string.');
    }
    if (!Array.isArray(rejectedChanges)) {
      throw new TypeError('rejectedChanges must be an array.');
    }
    if (typeof nowIso !== 'string' || nowIso.trim().length === 0) {
      throw new RangeError('nowIso must be a non-empty string.');
    }
    if (!(arrivedIds instanceof Set) || !(remoteConnectedIds instanceof Set) || !(leftIds instanceof Set)) {
      throw new TypeError('arrivedIds, remoteConnectedIds, and leftIds must be Sets.');
    }

    const targetPresence = rawAdd.presence === EncounterNpcPresence.Remote
      ? EncounterNpcPresence.Remote
      : EncounterNpcPresence.Active;
    const targetIsActive = targetPresence === EncounterNpcPresence.Active;
    const cleanName = EncounterNpcRoster.sanitizeText(rawAdd.name, settings.MaxNameLength);
    const cleanSpecies = EncounterNpcRoster.sanitizeText(rawAdd.species, settings.MaxFieldLength);
    const cleanGender = EncounterNpcRoster.sanitizeText(rawAdd.gender, settings.MaxFieldLength);
    const cleanAge = EncounterNpcRoster.sanitizeText(rawAdd.age, settings.MaxFieldLength);
    const cleanAppearance = EncounterNpcRoster.sanitizeText(rawAdd.appearance, settings.MaxAppearanceLength);
    const cleanRole = EncounterNpcRoster.sanitizeText(rawAdd.role, settings.MaxFieldLength);
    const cleanDemeanor = EncounterNpcRoster.sanitizeText(rawAdd.demeanor, settings.MaxFieldLength);
    const cleanStatus = EncounterNpcRoster.sanitizeText(rawAdd.status, settings.MaxStatusLength);
    const cleanManner = EncounterNpcRoster.sanitizeText(rawAdd.manner, settings.MaxPersonalityLength);
    const cleanWants = EncounterNpcRoster.sanitizeText(rawAdd.wants, settings.MaxPersonalityLength);
    const cleanLimit = EncounterNpcRoster.sanitizeText(rawAdd.limit, settings.MaxPersonalityLength);
    const cleanKnowledgeDomains = EncounterNpcRoster.parseKnowledgeDomains(
      rawAdd.knowledgeDomains !== undefined ? rawAdd.knowledgeDomains : rawAdd.knowledge,
    );

    const fallbackSeed = cleanName.length > 0 ? cleanName : cleanSpecies;
    const explicitHandleSlug = EncounterNpcRoster.slugify(rawAdd.handle);
    const baseHandle = EncounterNpcRoster.normalizeHandle(rawAdd.handle, fallbackSeed);

    let matchedNonDeparted = explicitHandleSlug.length > 0
      ? workingNpcs.find((npc) => {
          return (
            npc.handle === baseHandle &&
            npc.presence !== EncounterNpcPresence.Departed &&
            !createdThisTurnIds.has(npc.id)
          );
        })
      : undefined;
    const matchedByHandle = matchedNonDeparted !== undefined;

    if (matchedNonDeparted === undefined && cleanName.length > 0) {
      const nonDepartedNameMatches = workingNpcs.filter((npc) => {
        return (
          npc.presence !== EncounterNpcPresence.Departed &&
          EncounterNpcRoster.namesMatch(npc.name, cleanName)
        );
      });
      if (nonDepartedNameMatches.length === settings.One) {
        matchedNonDeparted = nonDepartedNameMatches[0];
      }
    }

    if (matchedNonDeparted !== undefined) {
      const presenceChanged = matchedNonDeparted.presence !== targetPresence;
      if (presenceChanged) {
        matchedNonDeparted.presence = targetPresence;
        matchedNonDeparted.active = targetIsActive;
        matchedNonDeparted.leftTurnSeq = null;
        if (targetIsActive) {
          arrivedIds.add(matchedNonDeparted.id);
          remoteConnectedIds.delete(matchedNonDeparted.id);
        } else {
          remoteConnectedIds.add(matchedNonDeparted.id);
          arrivedIds.delete(matchedNonDeparted.id);
        }
        leftIds.delete(matchedNonDeparted.id);
      }
      EncounterNpcRoster.applyMutableAndPersonality(
        matchedNonDeparted,
        matchedByHandle
          ? {
              name: cleanName,
              role: cleanRole,
              demeanor: cleanDemeanor,
              status: cleanStatus,
              manner: cleanManner,
              wants: cleanWants,
              limit: cleanLimit,
              ...(cleanKnowledgeDomains.length > settings.Zero ? { knowledgeDomains: cleanKnowledgeDomains } : {}),
            }
          : {
              role: cleanRole,
              demeanor: cleanDemeanor,
              status: cleanStatus,
              manner: cleanManner,
              wants: cleanWants,
              limit: cleanLimit,
              ...(cleanKnowledgeDomains.length > settings.Zero ? { knowledgeDomains: cleanKnowledgeDomains } : {}),
            },
        { playerText, rejectedChanges, nowIso, forceTimestamp: presenceChanged },
      );
      return matchedNonDeparted;
    }

    let departedMatch = explicitHandleSlug.length > 0 && cleanName.length > 0
      ? workingNpcs.find((npc) => {
          return (
            npc.presence === EncounterNpcPresence.Departed &&
            !createdThisTurnIds.has(npc.id) &&
            npc.handle === baseHandle &&
            EncounterNpcRoster.namesMatch(npc.name, cleanName, { allowPrefix: true })
          );
        })
      : undefined;

    if (departedMatch === undefined && cleanName.length > 0) {
      const departedNameMatches = workingNpcs.filter((npc) => {
        return (
          npc.presence === EncounterNpcPresence.Departed &&
          !EncounterNpcRoster.isMerged(npc) &&
          !createdThisTurnIds.has(npc.id) &&
          EncounterNpcRoster.namesMatch(npc.name, cleanName)
        );
      });
      if (departedNameMatches.length === settings.One) {
        departedMatch = departedNameMatches[0];
      }
    }

    if (departedMatch !== undefined) {
      departedMatch.presence = targetPresence;
      departedMatch.active = targetIsActive;
      departedMatch.leftTurnSeq = null;
      EncounterNpcRoster.applyMutableAndPersonality(
        departedMatch,
        {
          role: cleanRole,
          demeanor: cleanDemeanor,
          status: cleanStatus,
          manner: cleanManner,
          wants: cleanWants,
          limit: cleanLimit,
          ...(cleanKnowledgeDomains.length > settings.Zero ? { knowledgeDomains: cleanKnowledgeDomains } : {}),
        },
        { playerText, rejectedChanges, nowIso, forceTimestamp: true },
      );
      if (targetIsActive) {
        arrivedIds.add(departedMatch.id);
        remoteConnectedIds.delete(departedMatch.id);
      } else {
        remoteConnectedIds.add(departedMatch.id);
        arrivedIds.delete(departedMatch.id);
      }
      leftIds.delete(departedMatch.id);
      return departedMatch;
    }

    const uniqueHandle = EncounterNpcRoster.disambiguateHandle(baseHandle, allTakenHandles);
    allTakenHandles.add(uniqueHandle);
    const createdId = randomUUID();
    createdThisTurnIds.add(createdId);
    const createdNpc = {
      id: createdId,
      handle: uniqueHandle,
      name: cleanName,
      species: cleanSpecies,
      gender: cleanGender,
      age: cleanAge,
      appearance: cleanAppearance,
      role: cleanRole,
      demeanor: cleanDemeanor,
      status: cleanStatus,
      manner: cleanManner,
      wants: cleanWants,
      limit: cleanLimit,
      knowledgeDomains: cleanKnowledgeDomains,
      presence: targetPresence,
      active: targetIsActive,
      introducedScene: sceneNumber,
      introducedTurnSeq: turnSeq,
      leftTurnSeq: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    workingNpcs.push(createdNpc);
    if (targetIsActive) {
      arrivedIds.add(createdId);
    } else {
      remoteConnectedIds.add(createdId);
    }
    return createdNpc;
  }

  /**
   * @param {object} npc
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #validateNpcHandle(npc) {
    if (typeof npc.handle !== 'string') {
      throw new TypeError('Each NPC entry must have a string handle.');
    }
    const trimmedHandle = npc.handle.trim();
    if (trimmedHandle.length === 0) {
      throw new RangeError('Each NPC entry must have a non-empty handle.');
    }
    return trimmedHandle;
  }

  /**
   * @param {string | null | undefined} rawHandle
   * @param {string | null | undefined} [fallbackSeed]
   * @returns {string}
   * @throws {TypeError}
   */
  static normalizeHandle(rawHandle, fallbackSeed = EncounterNpcRoster.Settings.EmptyText) {
    const primarySlug = EncounterNpcRoster.slugify(rawHandle);
    if (primarySlug.length > 0) {
      return primarySlug;
    }
    const fallbackSlug = EncounterNpcRoster.slugify(fallbackSeed);
    if (fallbackSlug.length > 0) {
      return fallbackSlug;
    }
    return EncounterNpcRoster.Settings.HandleFallback;
  }

  /**
   * @param {string} baseHandle
   * @param {ReadonlySet<string> | ReadonlyArray<string>} takenHandles
   * @returns {string}
   * @throws {TypeError}
   */
  static disambiguateHandle(baseHandle, takenHandles) {
    const settings = EncounterNpcRoster.Settings;
    const normalizedBase = EncounterNpcRoster.normalizeHandle(baseHandle);
    let takenSet;
    if (takenHandles instanceof Set) {
      takenSet = takenHandles;
    } else if (Array.isArray(takenHandles)) {
      takenSet = new Set(takenHandles);
    } else {
      throw new TypeError('takenHandles must be a Set or an Array.');
    }

    if (!takenSet.has(normalizedBase)) {
      return normalizedBase;
    }

    let suffixNumber = 2;
    while (true) {
      const suffix = `${settings.HandleHyphen}${suffixNumber}`;
      const maxPrefixLength = settings.MaxHandleLength - suffix.length;
      const trimmedPrefix = normalizedBase
        .slice(0, maxPrefixLength)
        .replace(settings.HandleTrimHyphenPattern, settings.EmptyText);
      const safePrefix = trimmedPrefix.length > 0
        ? trimmedPrefix
        : settings.HandleFallback.slice(0, Math.max(1, maxPrefixLength));
      const candidate = `${safePrefix}${suffix}`;
      if (!takenSet.has(candidate)) {
        return candidate;
      }
      suffixNumber += 1;
    }
  }

  /**
   * @param {{preNpcs: ReadonlyArray<object>, plan: {sceneChanged?: boolean, npcReturns?: ReadonlyArray<string | object>, npcRemotes?: ReadonlyArray<string | object>, npcAdds?: ReadonlyArray<object>, npcUpdates?: ReadonlyArray<object>, npcLeaves?: ReadonlyArray<string | object>}, sceneNumber: number, turnSeq: number, playerText?: string, nowIso?: string}} [options]
   * @returns {Readonly<{nextNpcs: ReadonlyArray<Readonly<object>>, arrivedNpcs: ReadonlyArray<Readonly<object>>, remoteConnectedNpcs: ReadonlyArray<Readonly<object>>, leftNpcs: ReadonlyArray<Readonly<object>>, rejectedChanges: ReadonlyArray<Readonly<object>>}>}
   * @throws {TypeError | RangeError}
   */
  static applyPlan(options = {}) {
    if (!EncounterNpcRoster.#isPlainObject(options)) {
      throw new TypeError('applyPlan options must be a plain object.');
    }
    const settings = EncounterNpcRoster.Settings;
    const {
      preNpcs,
      plan,
      sceneNumber,
      turnSeq,
      playerText = settings.EmptyText,
      nowIso = new Date().toISOString(),
    } = options;

    if (!Array.isArray(preNpcs)) {
      throw new TypeError('preNpcs must be an array.');
    }
    if (!EncounterNpcRoster.#isPlainObject(plan)) {
      throw new TypeError('plan must be a plain object.');
    }
    if (!Number.isInteger(sceneNumber) || sceneNumber < 1) {
      throw new RangeError(`sceneNumber must be a positive integer: ${String(sceneNumber)}`);
    }
    if (!Number.isInteger(turnSeq) || turnSeq < 0) {
      throw new RangeError(`turnSeq must be a non-negative integer: ${String(turnSeq)}`);
    }
    if (typeof playerText !== 'string') {
      throw new TypeError('playerText must be a string.');
    }
    if (typeof nowIso !== 'string' || nowIso.trim().length === 0) {
      throw new RangeError('nowIso must be a non-empty string.');
    }

    const npcReturns = plan.npcReturns === undefined ? [] : plan.npcReturns;
    const npcRemotes = plan.npcRemotes === undefined ? [] : plan.npcRemotes;
    const npcAdds = plan.npcAdds === undefined ? [] : plan.npcAdds;
    const npcUpdates = plan.npcUpdates === undefined ? [] : plan.npcUpdates;
    const npcLeaves = plan.npcLeaves === undefined ? [] : plan.npcLeaves;
    if (!Array.isArray(npcReturns)) {
      throw new TypeError('plan.npcReturns must be an array.');
    }
    if (!Array.isArray(npcRemotes)) {
      throw new TypeError('plan.npcRemotes must be an array.');
    }
    if (!Array.isArray(npcAdds)) {
      throw new TypeError('plan.npcAdds must be an array.');
    }
    if (!Array.isArray(npcUpdates)) {
      throw new TypeError('plan.npcUpdates must be an array.');
    }
    if (!Array.isArray(npcLeaves)) {
      throw new TypeError('plan.npcLeaves must be an array.');
    }

    const workingNpcs = [];
    const allTakenHandles = new Set();
    const rejectedChanges = [];
    for (const rawNpc of preNpcs) {
      if (!EncounterNpcRoster.#isPlainObject(rawNpc)) {
        throw new TypeError('Each entry in preNpcs must be a plain object.');
      }
      const normalizedPresence = EncounterNpcRoster.presenceOf(rawNpc);
      const clonedNpc = {
        id: rawNpc.id,
        handle: rawNpc.handle,
        name: rawNpc.name,
        species: rawNpc.species,
        gender: rawNpc.gender,
        age: rawNpc.age,
        appearance: rawNpc.appearance,
        role: rawNpc.role,
        demeanor: rawNpc.demeanor,
        status: rawNpc.status,
        manner: typeof rawNpc.manner === 'string' ? rawNpc.manner : settings.EmptyText,
        wants: typeof rawNpc.wants === 'string' ? rawNpc.wants : settings.EmptyText,
        limit: typeof rawNpc.limit === 'string' ? rawNpc.limit : settings.EmptyText,
        knowledgeDomains: EncounterNpcRoster.parseKnowledgeDomains(rawNpc.knowledgeDomains),
        presence: normalizedPresence,
        active: normalizedPresence === EncounterNpcPresence.Active,
        introducedScene: rawNpc.introducedScene,
        introducedTurnSeq: rawNpc.introducedTurnSeq,
        leftTurnSeq: rawNpc.leftTurnSeq,
        createdAt: rawNpc.createdAt,
        updatedAt: rawNpc.updatedAt,
      };
      if (rawNpc.campaignId !== undefined) {
        clonedNpc.campaignId = rawNpc.campaignId;
      }
      if (rawNpc.mergedIntoCharacterId !== undefined) {
        clonedNpc.mergedIntoCharacterId = rawNpc.mergedIntoCharacterId;
      }
      workingNpcs.push(clonedNpc);
      allTakenHandles.add(clonedNpc.handle);
    }

    const createdThisTurnIds = new Set();
    const arrivedIds = new Set();
    const remoteConnectedIds = new Set();
    const leftIds = new Set();

    for (const rawReturn of npcReturns) {
      let returnEntry;
      if (typeof rawReturn === 'string') {
        returnEntry = { handle: rawReturn };
      } else if (EncounterNpcRoster.#isPlainObject(rawReturn)) {
        returnEntry = rawReturn;
      } else {
        throw new TypeError('Each entry in plan.npcReturns must be a string or plain object.');
      }
      const matchResult = EncounterNpcRoster.findByHandleOrName(
        workingNpcs,
        returnEntry.handle,
        returnEntry.name ?? settings.EmptyText,
        { presenceFilter: settings.PresenceFilter.NonActive },
      );
      if (matchResult.status !== settings.ResolutionStatus.Matched) {
        continue;
      }
      const targetNpc = matchResult.npc;
      targetNpc.presence = EncounterNpcPresence.Active;
      targetNpc.active = true;
      targetNpc.leftTurnSeq = null;
      EncounterNpcRoster.applyMutableAndPersonality(
        targetNpc,
        {
          role: returnEntry.role,
          demeanor: returnEntry.demeanor,
          status: returnEntry.status,
          manner: returnEntry.manner,
          wants: returnEntry.wants,
          limit: returnEntry.limit,
          ...(returnEntry.knowledgeDomains !== undefined ? { knowledgeDomains: returnEntry.knowledgeDomains } : {}),
          ...(returnEntry.knowledge !== undefined ? { knowledge: returnEntry.knowledge } : {}),
        },
        { playerText, rejectedChanges, nowIso, forceTimestamp: true },
      );
      arrivedIds.add(targetNpc.id);
      leftIds.delete(targetNpc.id);
      remoteConnectedIds.delete(targetNpc.id);
    }

    for (const rawRemote of npcRemotes) {
      let remoteEntry;
      if (typeof rawRemote === 'string') {
        remoteEntry = { handle: rawRemote };
      } else if (EncounterNpcRoster.#isPlainObject(rawRemote)) {
        remoteEntry = rawRemote;
      } else {
        throw new TypeError('Each entry in plan.npcRemotes must be a string or plain object.');
      }
      const matchResult = EncounterNpcRoster.findByHandleOrName(
        workingNpcs,
        remoteEntry.handle,
        remoteEntry.name ?? settings.EmptyText,
      );
      if (matchResult.status !== settings.ResolutionStatus.Matched) {
        continue;
      }
      const targetNpc = matchResult.npc;
      const alreadyRemote = targetNpc.presence === EncounterNpcPresence.Remote;
      if (!alreadyRemote) {
        targetNpc.presence = EncounterNpcPresence.Remote;
        targetNpc.active = false;
        targetNpc.leftTurnSeq = null;
      }
      EncounterNpcRoster.applyMutableAndPersonality(
        targetNpc,
        {
          role: remoteEntry.role,
          demeanor: remoteEntry.demeanor,
          status: remoteEntry.status,
          manner: remoteEntry.manner,
          wants: remoteEntry.wants,
          limit: remoteEntry.limit,
          ...(remoteEntry.knowledgeDomains !== undefined ? { knowledgeDomains: remoteEntry.knowledgeDomains } : {}),
          ...(remoteEntry.knowledge !== undefined ? { knowledge: remoteEntry.knowledge } : {}),
        },
        { playerText, rejectedChanges, nowIso, forceTimestamp: !alreadyRemote },
      );
      if (!alreadyRemote) {
        remoteConnectedIds.add(targetNpc.id);
        leftIds.delete(targetNpc.id);
        arrivedIds.delete(targetNpc.id);
      }
    }

    for (const rawAdd of npcAdds) {
      EncounterNpcRoster.applyAddEntry({
        workingNpcs,
        allTakenHandles,
        createdThisTurnIds,
        rawAdd,
        sceneNumber,
        turnSeq,
        playerText,
        rejectedChanges,
        nowIso,
        arrivedIds,
        remoteConnectedIds,
        leftIds,
      });
    }

    for (const rawUpdate of npcUpdates) {
      if (!EncounterNpcRoster.#isPlainObject(rawUpdate)) {
        throw new TypeError('Each entry in plan.npcUpdates must be a plain object.');
      }
      const matchResult = EncounterNpcRoster.findByHandleOrName(
        workingNpcs,
        rawUpdate.handle,
        rawUpdate.name ?? settings.EmptyText,
        { presenceFilter: settings.PresenceFilter.NonDeparted },
      );
      if (matchResult.status !== settings.ResolutionStatus.Matched) {
        continue;
      }
      EncounterNpcRoster.applyMutableAndPersonality(
        matchResult.npc,
        {
          name: rawUpdate.name,
          role: rawUpdate.role,
          demeanor: rawUpdate.demeanor,
          status: rawUpdate.status,
          manner: rawUpdate.manner,
          wants: rawUpdate.wants,
          limit: rawUpdate.limit,
          ...(rawUpdate.knowledgeDomains !== undefined ? { knowledgeDomains: rawUpdate.knowledgeDomains } : {}),
          ...(rawUpdate.knowledge !== undefined ? { knowledge: rawUpdate.knowledge } : {}),
        },
        { playerText, rejectedChanges, nowIso },
      );
    }

    for (const rawLeave of npcLeaves) {
      let leaveHandle;
      let leaveName;
      if (typeof rawLeave === 'string') {
        leaveHandle = rawLeave;
        leaveName = null;
      } else if (EncounterNpcRoster.#isPlainObject(rawLeave)) {
        leaveHandle = rawLeave.handle;
        leaveName = rawLeave.name;
      } else {
        throw new TypeError('Each entry in plan.npcLeaves must be a string or plain object.');
      }
      const matchResult = EncounterNpcRoster.findByHandleOrName(
        workingNpcs,
        leaveHandle,
        leaveName ?? settings.EmptyText,
        { presenceFilter: settings.PresenceFilter.NonDeparted },
      );
      if (matchResult.status !== settings.ResolutionStatus.Matched) {
        continue;
      }
      const targetNpc = matchResult.npc;
      targetNpc.presence = EncounterNpcPresence.Departed;
      targetNpc.active = false;
      targetNpc.leftTurnSeq = turnSeq;
      targetNpc.updatedAt = nowIso;
      leftIds.add(targetNpc.id);
      arrivedIds.delete(targetNpc.id);
      remoteConnectedIds.delete(targetNpc.id);
    }

    const nextNpcs = Object.freeze(workingNpcs.map((npc) => Object.freeze({ ...npc })));
    const arrivedNpcs = Object.freeze(nextNpcs.filter((npc) => arrivedIds.has(npc.id)));
    const remoteConnectedNpcs = Object.freeze(nextNpcs.filter((npc) => remoteConnectedIds.has(npc.id)));
    const leftNpcs = Object.freeze(nextNpcs.filter((npc) => leftIds.has(npc.id)));

    return Object.freeze({
      nextNpcs,
      arrivedNpcs,
      remoteConnectedNpcs,
      leftNpcs,
      rejectedChanges: Object.freeze(rejectedChanges),
    });
  }

  /**
   * @param {{npcs: ReadonlyArray<object>, targetPresence: string, openTag: string, closeTag: string, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens: number, includePrivatePersonality: boolean}} options
   * @returns {Readonly<{text: string, tokens: number, count: number, includedHandles: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static #formatPresenceBlock({
    npcs,
    targetPresence,
    openTag,
    closeTag,
    budget,
    usedTokens,
    includePrivatePersonality,
  }) {
    if (!Array.isArray(npcs)) {
      throw new TypeError('npcs must be an array.');
    }
    if (typeof includePrivatePersonality !== 'boolean') {
      throw new TypeError('includePrivatePersonality must be a boolean.');
    }
    RequestBudget.validateUsage(budget, usedTokens);

    const settings = EncounterNpcRoster.Settings;
    const matchedEntries = [];
    for (let index = 0; index < npcs.length; index += 1) {
      const npc = npcs[index];
      if (!EncounterNpcRoster.#isPlainObject(npc)) {
        throw new TypeError('Each NPC entry must be a plain object.');
      }
      const handle = EncounterNpcRoster.#validateNpcHandle(npc);
      if (EncounterNpcRoster.presenceOf(npc) !== targetPresence) {
        continue;
      }
      const detailLine = EncounterNpcRoster.formatNpcDetailLine(npc, { includePrivatePersonality });
      matchedEntries.push({
        handle,
        introducedTurnSeq: Number.isInteger(npc.introducedTurnSeq) ? npc.introducedTurnSeq : 0,
        inputIndex: index,
        line: `${settings.BulletHandlePrefix}${handle}${settings.HandleCloseBracket}${detailLine}`,
      });
    }

    if (matchedEntries.length === 0) {
      return Object.freeze({
        text: settings.EmptyText,
        tokens: 0,
        count: 0,
        includedHandles: Object.freeze([]),
      });
    }

    matchedEntries.sort((leftEntry, rightEntry) => {
      if (leftEntry.introducedTurnSeq !== rightEntry.introducedTurnSeq) {
        return leftEntry.introducedTurnSeq - rightEntry.introducedTurnSeq;
      }
      return leftEntry.inputIndex - rightEntry.inputIndex;
    });
    const indexedEntries = matchedEntries.map((entry, orderIndex) => ({
      ...entry,
      orderIndex,
    }));

    const newestFirst = [...indexedEntries].reverse();
    const acceptedEntries = [];
    for (const candidateEntry of newestFirst) {
      const orderedCandidate = [...acceptedEntries, candidateEntry].sort(
        (leftEntry, rightEntry) => leftEntry.orderIndex - rightEntry.orderIndex,
      );
      const wrappedBlock = [
        openTag,
        ...orderedCandidate.map((entry) => entry.line),
        closeTag,
      ].join(settings.LineSeparator);
      if (budget.fits(usedTokens, wrappedBlock)) {
        acceptedEntries.push(candidateEntry);
      }
    }

    if (acceptedEntries.length === 0) {
      return Object.freeze({
        text: settings.EmptyText,
        tokens: 0,
        count: 0,
        includedHandles: Object.freeze([]),
      });
    }

    acceptedEntries.sort((leftEntry, rightEntry) => leftEntry.orderIndex - rightEntry.orderIndex);
    const text = [
      openTag,
      ...acceptedEntries.map((entry) => entry.line),
      closeTag,
    ].join(settings.LineSeparator);

    return Object.freeze({
      text,
      tokens: budget.estimate(text),
      count: acceptedEntries.length,
      includedHandles: Object.freeze(acceptedEntries.map((entry) => entry.handle)),
    });
  }

  /**
   * @param {{npcs: ReadonlyArray<object>, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number, includePrivatePersonality?: boolean}} [options]
   * @returns {Readonly<{text: string, tokens: number, count: number, includedHandles: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static formatActiveBlock(options = {}) {
    if (!EncounterNpcRoster.#isPlainObject(options)) {
      throw new TypeError('formatActiveBlock options must be a plain object.');
    }
    const {
      npcs,
      budget,
      usedTokens = 0,
      includePrivatePersonality = true,
    } = options;
    const settings = EncounterNpcRoster.Settings;
    return EncounterNpcRoster.#formatPresenceBlock({
      npcs,
      targetPresence: EncounterNpcPresence.Active,
      openTag: settings.ActiveOpenTag,
      closeTag: settings.ActiveCloseTag,
      budget,
      usedTokens,
      includePrivatePersonality,
    });
  }

  /**
   * @param {{npcs: ReadonlyArray<object>, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number, includePrivatePersonality?: boolean}} [options]
   * @returns {Readonly<{text: string, tokens: number, count: number, includedHandles: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static formatRemoteBlock(options = {}) {
    if (!EncounterNpcRoster.#isPlainObject(options)) {
      throw new TypeError('formatRemoteBlock options must be a plain object.');
    }
    const {
      npcs,
      budget,
      usedTokens = 0,
      includePrivatePersonality = true,
    } = options;
    const settings = EncounterNpcRoster.Settings;
    return EncounterNpcRoster.#formatPresenceBlock({
      npcs,
      targetPresence: EncounterNpcPresence.Remote,
      openTag: settings.RemoteOpenTag,
      closeTag: settings.RemoteCloseTag,
      budget,
      usedTokens,
      includePrivatePersonality,
    });
  }

  /**
   * @param {{npcs: ReadonlyArray<object>, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number, maxEntries?: number}} [options]
   * @returns {Readonly<{text: string, tokens: number, count: number, includedHandles: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static formatDepartedIndex(options = {}) {
    if (!EncounterNpcRoster.#isPlainObject(options)) {
      throw new TypeError('formatDepartedIndex options must be a plain object.');
    }
    const settings = EncounterNpcRoster.Settings;
    const {
      npcs,
      budget,
      usedTokens = 0,
      maxEntries = settings.DefaultDepartedLimit,
    } = options;

    if (!Array.isArray(npcs)) {
      throw new TypeError('npcs must be an array.');
    }
    RequestBudget.validateUsage(budget, usedTokens);
    if (!Number.isInteger(maxEntries) || maxEntries < 1) {
      throw new RangeError(`maxEntries must be a positive integer: ${String(maxEntries)}`);
    }

    const departedEntries = [];
    for (let index = 0; index < npcs.length; index += 1) {
      const npc = npcs[index];
      if (!EncounterNpcRoster.#isPlainObject(npc)) {
        throw new TypeError('Each NPC entry must be a plain object.');
      }
      const handle = EncounterNpcRoster.#validateNpcHandle(npc);
      if (EncounterNpcRoster.presenceOf(npc) !== EncounterNpcPresence.Departed || EncounterNpcRoster.isMerged(npc)) {
        continue;
      }
      const introducedTurnSeq = Number.isInteger(npc.introducedTurnSeq) ? npc.introducedTurnSeq : 0;
      const sortTurnSeq = Number.isInteger(npc.leftTurnSeq) ? npc.leftTurnSeq : introducedTurnSeq;
      const details = [npc.name, npc.species]
        .filter((part) => typeof part === 'string' && part.trim().length > 0)
        .map((part) => part.trim());
      const label = details.length > 0
        ? `${handle}${settings.ParenOpen}${details.join(settings.CommaSeparator)}${settings.ParenClose}`
        : handle;
      departedEntries.push({
        handle,
        label,
        sortTurnSeq,
        introducedTurnSeq,
        inputIndex: index,
      });
    }

    if (departedEntries.length === 0) {
      return Object.freeze({
        text: settings.EmptyText,
        tokens: 0,
        count: 0,
        includedHandles: Object.freeze([]),
      });
    }

    departedEntries.sort((leftEntry, rightEntry) => {
      if (rightEntry.sortTurnSeq !== leftEntry.sortTurnSeq) {
        return rightEntry.sortTurnSeq - leftEntry.sortTurnSeq;
      }
      if (rightEntry.introducedTurnSeq !== leftEntry.introducedTurnSeq) {
        return rightEntry.introducedTurnSeq - leftEntry.introducedTurnSeq;
      }
      return rightEntry.inputIndex - leftEntry.inputIndex;
    });

    const boundedEntries = departedEntries.slice(0, maxEntries);
    const acceptedLabels = [];
    const acceptedHandles = [];
    for (const entry of boundedEntries) {
      const candidateLine = [...acceptedLabels, entry.label].join(settings.SemicolonSeparator);
      const wrappedBlock = [
        settings.DepartedOpenTag,
        candidateLine,
        settings.DepartedCloseTag,
      ].join(settings.LineSeparator);
      if (!budget.fits(usedTokens, wrappedBlock)) {
        break;
      }
      acceptedLabels.push(entry.label);
      acceptedHandles.push(entry.handle);
    }

    if (acceptedLabels.length === 0) {
      return Object.freeze({
        text: settings.EmptyText,
        tokens: 0,
        count: 0,
        includedHandles: Object.freeze([]),
      });
    }

    const text = [
      settings.DepartedOpenTag,
      acceptedLabels.join(settings.SemicolonSeparator),
      settings.DepartedCloseTag,
    ].join(settings.LineSeparator);

    return Object.freeze({
      text,
      tokens: budget.estimate(text),
      count: acceptedHandles.length,
      includedHandles: Object.freeze(acceptedHandles),
    });
  }

  static {
    Object.freeze(this);
  }
}
