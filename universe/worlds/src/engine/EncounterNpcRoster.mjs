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
    SemicolonSeparator: '; ',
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
    PersonalityRejectionKind: 'npc_personality',
    PersonalityRejectionReason: 'npc_personality_blocked',
    PersonalityFields: Object.freeze(['manner', 'wants', 'limit']),
    ParenOpen: ' (',
    ParenClose: ')',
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
  static #slugify(rawValue) {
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
  static #sanitizeText(rawValue, maxLength) {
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
  static #namesMatch(existingName, candidateName, { allowPrefix = false } = {}) {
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
   * @param {object} targetNpc
   * @param {{name?: string, role?: string, demeanor?: string, status?: string}} fields
   * @param {string} nowIso
   * @param {{forceTimestamp?: boolean}} [options]
   * @returns {void}
   */
  static #updateMutableFields(targetNpc, fields, nowIso, { forceTimestamp = false } = {}) {
    const emptyText = EncounterNpcRoster.Settings.EmptyText;
    const {
      name = emptyText,
      role = emptyText,
      demeanor = emptyText,
      status = emptyText,
    } = fields;
    let changed = false;
    const existingNameEmpty = typeof targetNpc.name !== 'string' || targetNpc.name.length === 0;
    if (existingNameEmpty && name.length > 0) {
      targetNpc.name = name;
      changed = true;
    }
    if (role.length > 0 && targetNpc.role !== role) {
      targetNpc.role = role;
      changed = true;
    }
    if (demeanor.length > 0 && targetNpc.demeanor !== demeanor) {
      targetNpc.demeanor = demeanor;
      changed = true;
    }
    if (status.length > 0 && targetNpc.status !== status) {
      targetNpc.status = status;
      changed = true;
    }
    if (forceTimestamp || changed) {
      targetNpc.updatedAt = nowIso;
    }
  }

  /**
   * @param {object} targetNpc
   * @param {{manner?: string, wants?: string, limit?: string}} incoming
   * @param {string} playerText
   * @param {Array<object>} rejectedChanges
   * @param {string} nowIso
   * @returns {void}
   * @throws {TypeError}
   */
  static #applyPersonalityFields(targetNpc, incoming, playerText, rejectedChanges, nowIso) {
    const settings = EncounterNpcRoster.Settings;
    let changed = false;
    let playerMatched = null;
    for (const field of settings.PersonalityFields) {
      const nextValue = incoming[field];
      if (typeof nextValue !== 'string' || nextValue.length === 0) {
        continue;
      }
      const existingValue = typeof targetNpc[field] === 'string' ? targetNpc[field] : settings.EmptyText;
      if (nextValue === existingValue) {
        continue;
      }
      if (existingValue.length === 0) {
        targetNpc[field] = nextValue;
        changed = true;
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
        changed = true;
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
    if (changed) {
      targetNpc.updatedAt = nowIso;
    }
  }

  /**
   * @param {object} npc
   * @returns {string}
   */
  static #presenceOf(npc) {
    if (EncounterNpcPresence.isValid(npc.presence)) {
      return npc.presence;
    }
    return npc.active === true ? EncounterNpcPresence.Active : EncounterNpcPresence.Departed;
  }

  /**
   * @param {Array<object>} workingNpcs
   * @param {unknown} rawHandle
   * @param {unknown} rawName
   * @returns {object | null}
   * @throws {TypeError}
   */
  static #findNonDepartedNpc(workingNpcs, rawHandle, rawName) {
    const lookupHandle = EncounterNpcRoster.#slugify(rawHandle);
    if (lookupHandle.length > 0) {
      const handleMatch = workingNpcs.find((npc) => npc.handle === lookupHandle);
      if (handleMatch !== undefined) {
        return handleMatch.presence !== EncounterNpcPresence.Departed ? handleMatch : null;
      }
    }

    const cleanName = EncounterNpcRoster.#sanitizeText(rawName, EncounterNpcRoster.Settings.MaxNameLength);
    if (cleanName.length === 0) {
      return null;
    }
    const nonDepartedMatches = workingNpcs.filter((npc) => {
      return (
        npc.presence !== EncounterNpcPresence.Departed &&
        EncounterNpcRoster.#namesMatch(npc.name, cleanName)
      );
    });
    return nonDepartedMatches.length === 1 ? nonDepartedMatches[0] : null;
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
    const primarySlug = EncounterNpcRoster.#slugify(rawHandle);
    if (primarySlug.length > 0) {
      return primarySlug;
    }
    const fallbackSlug = EncounterNpcRoster.#slugify(fallbackSeed);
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
   * @param {{preNpcs: ReadonlyArray<object>, plan: {sceneChanged?: boolean, npcStayHandles?: ReadonlyArray<string>, npcReturns?: ReadonlyArray<string | object>, npcRemotes?: ReadonlyArray<string | object>, npcAdds?: ReadonlyArray<object>, npcUpdates?: ReadonlyArray<object>, npcLeaves?: ReadonlyArray<string | object>}, sceneNumber: number, turnSeq: number, playerText?: string, nowIso?: string}} [options]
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

    const sceneChanged = plan.sceneChanged === undefined ? false : plan.sceneChanged;
    if (typeof sceneChanged !== 'boolean') {
      throw new TypeError('plan.sceneChanged must be a boolean.');
    }
    const npcStayHandles = plan.npcStayHandles === undefined ? [] : plan.npcStayHandles;
    const npcReturns = plan.npcReturns === undefined ? [] : plan.npcReturns;
    const npcRemotes = plan.npcRemotes === undefined ? [] : plan.npcRemotes;
    const npcAdds = plan.npcAdds === undefined ? [] : plan.npcAdds;
    const npcUpdates = plan.npcUpdates === undefined ? [] : plan.npcUpdates;
    const npcLeaves = plan.npcLeaves === undefined ? [] : plan.npcLeaves;
    if (!Array.isArray(npcStayHandles)) {
      throw new TypeError('plan.npcStayHandles must be an array.');
    }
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
      const normalizedPresence = EncounterNpcRoster.#presenceOf(rawNpc);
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
      workingNpcs.push(clonedNpc);
      allTakenHandles.add(clonedNpc.handle);
    }

    const createdThisTurnIds = new Set();
    const arrivedIds = new Set();
    const remoteConnectedIds = new Set();
    const leftIds = new Set();

    if (sceneChanged) {
      const stayHandleSet = new Set();
      for (const rawStayHandle of npcStayHandles) {
        const normalizedStay = EncounterNpcRoster.#slugify(rawStayHandle);
        if (normalizedStay.length > 0) {
          stayHandleSet.add(normalizedStay);
        }
      }
      for (const npc of workingNpcs) {
        if (npc.presence !== EncounterNpcPresence.Departed && !stayHandleSet.has(npc.handle)) {
          npc.presence = EncounterNpcPresence.Departed;
          npc.active = false;
          npc.leftTurnSeq = turnSeq;
          npc.updatedAt = nowIso;
          leftIds.add(npc.id);
        }
      }
    }

    for (const rawReturn of npcReturns) {
      let returnEntry;
      if (typeof rawReturn === 'string') {
        returnEntry = { handle: rawReturn };
      } else if (EncounterNpcRoster.#isPlainObject(rawReturn)) {
        returnEntry = rawReturn;
      } else {
        throw new TypeError('Each entry in plan.npcReturns must be a string or plain object.');
      }
      const lookupHandle = EncounterNpcRoster.#slugify(returnEntry.handle);
      if (lookupHandle.length === 0) {
        continue;
      }
      const targetNpc = workingNpcs.find((npc) => {
        return npc.handle === lookupHandle && npc.presence !== EncounterNpcPresence.Active;
      });
      if (targetNpc === undefined) {
        continue;
      }
      targetNpc.presence = EncounterNpcPresence.Active;
      targetNpc.active = true;
      targetNpc.leftTurnSeq = null;
      const cleanRole = EncounterNpcRoster.#sanitizeText(returnEntry.role, settings.MaxFieldLength);
      const cleanDemeanor = EncounterNpcRoster.#sanitizeText(returnEntry.demeanor, settings.MaxFieldLength);
      const cleanStatus = EncounterNpcRoster.#sanitizeText(returnEntry.status, settings.MaxStatusLength);
      const cleanManner = EncounterNpcRoster.#sanitizeText(returnEntry.manner, settings.MaxPersonalityLength);
      const cleanWants = EncounterNpcRoster.#sanitizeText(returnEntry.wants, settings.MaxPersonalityLength);
      const cleanLimit = EncounterNpcRoster.#sanitizeText(returnEntry.limit, settings.MaxPersonalityLength);
      EncounterNpcRoster.#updateMutableFields(
        targetNpc,
        { role: cleanRole, demeanor: cleanDemeanor, status: cleanStatus },
        nowIso,
        { forceTimestamp: true },
      );
      EncounterNpcRoster.#applyPersonalityFields(
        targetNpc,
        { manner: cleanManner, wants: cleanWants, limit: cleanLimit },
        playerText,
        rejectedChanges,
        nowIso,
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
      const lookupHandle = EncounterNpcRoster.#slugify(remoteEntry.handle);
      const cleanName = EncounterNpcRoster.#sanitizeText(remoteEntry.name, settings.MaxNameLength);
      let targetNpc;
      if (lookupHandle.length > 0) {
        targetNpc = workingNpcs.find((npc) => npc.handle === lookupHandle);
      } else if (cleanName.length > 0) {
        const nameMatches = workingNpcs.filter((npc) => {
          return EncounterNpcRoster.#namesMatch(npc.name, cleanName);
        });
        if (nameMatches.length === 1) {
          targetNpc = nameMatches[0];
        }
      }
      if (targetNpc === undefined) {
        continue;
      }
      const cleanRole = EncounterNpcRoster.#sanitizeText(remoteEntry.role, settings.MaxFieldLength);
      const cleanDemeanor = EncounterNpcRoster.#sanitizeText(remoteEntry.demeanor, settings.MaxFieldLength);
      const cleanStatus = EncounterNpcRoster.#sanitizeText(remoteEntry.status, settings.MaxStatusLength);
      const cleanManner = EncounterNpcRoster.#sanitizeText(remoteEntry.manner, settings.MaxPersonalityLength);
      const cleanWants = EncounterNpcRoster.#sanitizeText(remoteEntry.wants, settings.MaxPersonalityLength);
      const cleanLimit = EncounterNpcRoster.#sanitizeText(remoteEntry.limit, settings.MaxPersonalityLength);
      const incomingPersonality = { manner: cleanManner, wants: cleanWants, limit: cleanLimit };

      if (targetNpc.presence === EncounterNpcPresence.Remote) {
        EncounterNpcRoster.#updateMutableFields(
          targetNpc,
          { role: cleanRole, demeanor: cleanDemeanor, status: cleanStatus },
          nowIso,
        );
        EncounterNpcRoster.#applyPersonalityFields(
          targetNpc,
          incomingPersonality,
          playerText,
          rejectedChanges,
          nowIso,
        );
        continue;
      }

      targetNpc.presence = EncounterNpcPresence.Remote;
      targetNpc.active = false;
      targetNpc.leftTurnSeq = null;
      EncounterNpcRoster.#updateMutableFields(
        targetNpc,
        { role: cleanRole, demeanor: cleanDemeanor, status: cleanStatus },
        nowIso,
        { forceTimestamp: true },
      );
      EncounterNpcRoster.#applyPersonalityFields(
        targetNpc,
        incomingPersonality,
        playerText,
        rejectedChanges,
        nowIso,
      );
      remoteConnectedIds.add(targetNpc.id);
      leftIds.delete(targetNpc.id);
      arrivedIds.delete(targetNpc.id);
    }

    for (const rawAdd of npcAdds) {
      if (!EncounterNpcRoster.#isPlainObject(rawAdd)) {
        throw new TypeError('Each entry in plan.npcAdds must be a plain object.');
      }
      const targetPresence = rawAdd.presence === EncounterNpcPresence.Remote
        ? EncounterNpcPresence.Remote
        : EncounterNpcPresence.Active;
      const targetIsActive = targetPresence === EncounterNpcPresence.Active;
      const cleanName = EncounterNpcRoster.#sanitizeText(rawAdd.name, settings.MaxNameLength);
      const cleanSpecies = EncounterNpcRoster.#sanitizeText(rawAdd.species, settings.MaxFieldLength);
      const cleanGender = EncounterNpcRoster.#sanitizeText(rawAdd.gender, settings.MaxFieldLength);
      const cleanAge = EncounterNpcRoster.#sanitizeText(rawAdd.age, settings.MaxFieldLength);
      const cleanAppearance = EncounterNpcRoster.#sanitizeText(rawAdd.appearance, settings.MaxAppearanceLength);
      const cleanRole = EncounterNpcRoster.#sanitizeText(rawAdd.role, settings.MaxFieldLength);
      const cleanDemeanor = EncounterNpcRoster.#sanitizeText(rawAdd.demeanor, settings.MaxFieldLength);
      const cleanStatus = EncounterNpcRoster.#sanitizeText(rawAdd.status, settings.MaxStatusLength);
      const cleanManner = EncounterNpcRoster.#sanitizeText(rawAdd.manner, settings.MaxPersonalityLength);
      const cleanWants = EncounterNpcRoster.#sanitizeText(rawAdd.wants, settings.MaxPersonalityLength);
      const cleanLimit = EncounterNpcRoster.#sanitizeText(rawAdd.limit, settings.MaxPersonalityLength);
      const incomingPersonality = { manner: cleanManner, wants: cleanWants, limit: cleanLimit };

      const fallbackSeed = cleanName.length > 0 ? cleanName : cleanSpecies;
      const explicitHandleSlug = EncounterNpcRoster.#slugify(rawAdd.handle);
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
      let matchedByHandle = matchedNonDeparted !== undefined;

      if (matchedNonDeparted === undefined && cleanName.length > 0) {
        const nonDepartedNameMatches = workingNpcs.filter((npc) => {
          return (
            npc.presence !== EncounterNpcPresence.Departed &&
            EncounterNpcRoster.#namesMatch(npc.name, cleanName)
          );
        });
        if (nonDepartedNameMatches.length === 1) {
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
        EncounterNpcRoster.#updateMutableFields(
          matchedNonDeparted,
          matchedByHandle
            ? { name: cleanName, role: cleanRole, demeanor: cleanDemeanor, status: cleanStatus }
            : { role: cleanRole, demeanor: cleanDemeanor, status: cleanStatus },
          nowIso,
          { forceTimestamp: presenceChanged },
        );
        EncounterNpcRoster.#applyPersonalityFields(
          matchedNonDeparted,
          incomingPersonality,
          playerText,
          rejectedChanges,
          nowIso,
        );
        continue;
      }

      let departedMatch = explicitHandleSlug.length > 0 && cleanName.length > 0
        ? workingNpcs.find((npc) => {
            return (
              npc.presence === EncounterNpcPresence.Departed &&
              !createdThisTurnIds.has(npc.id) &&
              npc.handle === baseHandle &&
              EncounterNpcRoster.#namesMatch(npc.name, cleanName, { allowPrefix: true })
            );
          })
        : undefined;

      if (departedMatch === undefined && cleanName.length > 0) {
        const departedNameMatches = workingNpcs.filter((npc) => {
          return (
            npc.presence === EncounterNpcPresence.Departed &&
            !createdThisTurnIds.has(npc.id) &&
            EncounterNpcRoster.#namesMatch(npc.name, cleanName)
          );
        });
        if (departedNameMatches.length === 1) {
          departedMatch = departedNameMatches[0];
        }
      }

      if (departedMatch !== undefined) {
        departedMatch.presence = targetPresence;
        departedMatch.active = targetIsActive;
        departedMatch.leftTurnSeq = null;
        EncounterNpcRoster.#updateMutableFields(
          departedMatch,
          { role: cleanRole, demeanor: cleanDemeanor, status: cleanStatus },
          nowIso,
          { forceTimestamp: true },
        );
        EncounterNpcRoster.#applyPersonalityFields(
          departedMatch,
          incomingPersonality,
          playerText,
          rejectedChanges,
          nowIso,
        );
        if (targetIsActive) {
          arrivedIds.add(departedMatch.id);
          remoteConnectedIds.delete(departedMatch.id);
        } else {
          remoteConnectedIds.add(departedMatch.id);
          arrivedIds.delete(departedMatch.id);
        }
        leftIds.delete(departedMatch.id);
        continue;
      }

      const uniqueHandle = EncounterNpcRoster.disambiguateHandle(baseHandle, allTakenHandles);
      allTakenHandles.add(uniqueHandle);
      const createdId = randomUUID();
      createdThisTurnIds.add(createdId);
      workingNpcs.push({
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
        presence: targetPresence,
        active: targetIsActive,
        introducedScene: sceneNumber,
        introducedTurnSeq: turnSeq,
        leftTurnSeq: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      if (targetIsActive) {
        arrivedIds.add(createdId);
      } else {
        remoteConnectedIds.add(createdId);
      }
    }

    for (const rawUpdate of npcUpdates) {
      if (!EncounterNpcRoster.#isPlainObject(rawUpdate)) {
        throw new TypeError('Each entry in plan.npcUpdates must be a plain object.');
      }
      const targetNpc = EncounterNpcRoster.#findNonDepartedNpc(workingNpcs, rawUpdate.handle, rawUpdate.name);
      if (targetNpc === null) {
        continue;
      }
      const cleanName = EncounterNpcRoster.#sanitizeText(rawUpdate.name, settings.MaxNameLength);
      const cleanRole = EncounterNpcRoster.#sanitizeText(rawUpdate.role, settings.MaxFieldLength);
      const cleanDemeanor = EncounterNpcRoster.#sanitizeText(rawUpdate.demeanor, settings.MaxFieldLength);
      const cleanStatus = EncounterNpcRoster.#sanitizeText(rawUpdate.status, settings.MaxStatusLength);
      const cleanManner = EncounterNpcRoster.#sanitizeText(rawUpdate.manner, settings.MaxPersonalityLength);
      const cleanWants = EncounterNpcRoster.#sanitizeText(rawUpdate.wants, settings.MaxPersonalityLength);
      const cleanLimit = EncounterNpcRoster.#sanitizeText(rawUpdate.limit, settings.MaxPersonalityLength);
      EncounterNpcRoster.#updateMutableFields(
        targetNpc,
        { name: cleanName, role: cleanRole, demeanor: cleanDemeanor, status: cleanStatus },
        nowIso,
      );
      EncounterNpcRoster.#applyPersonalityFields(
        targetNpc,
        { manner: cleanManner, wants: cleanWants, limit: cleanLimit },
        playerText,
        rejectedChanges,
        nowIso,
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
      const targetNpc = EncounterNpcRoster.#findNonDepartedNpc(workingNpcs, leaveHandle, leaveName);
      if (targetNpc === null) {
        continue;
      }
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
      if (EncounterNpcRoster.#presenceOf(npc) !== targetPresence) {
        continue;
      }
      const displayName = typeof npc.name === 'string' && npc.name.trim().length > 0
        ? npc.name.trim()
        : settings.UnnamedLabel;
      const segments = [`${settings.BulletHandlePrefix}${handle}${settings.HandleCloseBracket}${displayName}`];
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
      }
      matchedEntries.push({
        handle,
        introducedTurnSeq: Number.isInteger(npc.introducedTurnSeq) ? npc.introducedTurnSeq : 0,
        inputIndex: index,
        line: segments.join(settings.PipeSeparator),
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
      if (EncounterNpcRoster.#presenceOf(npc) !== EncounterNpcPresence.Departed) {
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
