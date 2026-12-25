import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeText } from './ScribeText.mjs';

export class WorldStateRoster {
  static Settings = Object.freeze({
    Zero: 0,
    EmptyText: '',
    CommaSpace: ', ',
    CastPrefix: 'Cast: ',
    NpcPrefix: 'NPC: ',
    NpcHandleOpen: ' (@',
    NpcHandleClose: ')',
    SubjectPrefix: 'Subject: ',
    SubjectKindSeparator: ' | ',
    AliasOpen: ' (aliases: ',
    AliasClose: ')',
    DefaultSubjectKind: ScribeCategory.SubjectKinds.Character,
    OwnershipRoles: Object.freeze({
      Player: ' [Player]',
      MainCast: ' [Main Cast - BrainRound-owned]',
      RecurringCast: ' [Recurring Cast]',
    }),
    AllowedBuildKeys: Object.freeze([
      'characters',
      'encounterNpcs',
      'subjects',
      'state',
      'filterSubjectIds',
      'includeOwnershipRoles',
    ]),
    AllowedResolveKeys: Object.freeze(['state', 'characters', 'encounterNpcs', 'subjects']),
    AllowedResolveCanonicalKeys: Object.freeze(['entityContext', 'state']),
    OptionLabels: Object.freeze({
      BuildLines: 'WorldStateRoster.buildLines options',
      Resolve: 'WorldStateRoster.resolveSubjectIdToEntityRef options',
      ResolveCanonical: 'WorldStateRoster.resolveEntityCanonical options',
    }),
    FieldNames: Object.freeze({
      Characters: 'characters',
      EncounterNpcs: 'encounterNpcs',
      Subjects: 'subjects',
    }),
    Types: Object.freeze({
      String: 'string',
      Object: 'object',
      Boolean: 'boolean',
    }),
    Messages: Object.freeze({
      InvalidOptionsSuffix: ' must be a plain object.',
      SymbolKeysSuffix: ' must not have symbol keys.',
      UnknownOptionKeyPrefix: 'Unsupported ',
      UnknownOptionKeyJoin: ' key: ',
      ArrayOptionSuffix: ' must be an array.',
      InvalidState: 'state must be null or a Scribe replay state with a subjects array.',
      InvalidFilterSubjectIds: 'filterSubjectIds must be null, undefined, an array of strings, or a Set of strings.',
      InvalidIncludeOwnershipRoles: 'includeOwnershipRoles must be a boolean.',
      SubjectIdType: 'subjectId must be a string.',
      SubjectIdEmpty: 'subjectId must be a non-empty string.',
    }),
  });

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} label
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(options, allowedKeys, label) {
    const settings = WorldStateRoster.Settings;
    const messages = settings.Messages;
    if (!EncounterConfig.isPlainObject(options)) {
      throw new TypeError(`${label}${messages.InvalidOptionsSuffix}`);
    }
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(`${label}${messages.SymbolKeysSuffix}`);
    }
    for (const optionKey of Object.keys(options)) {
      if (!allowedKeys.includes(optionKey)) {
        throw new TypeError(`${messages.UnknownOptionKeyPrefix}${label}${messages.UnknownOptionKeyJoin}${optionKey}`);
      }
    }
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {ReadonlyArray<object>}
   * @throws {TypeError}
   */
  static #validateArrayOption(value, fieldName) {
    if (!Array.isArray(value)) {
      throw new TypeError(`${fieldName}${WorldStateRoster.Settings.Messages.ArrayOptionSuffix}`);
    }
    return value;
  }

  /**
   * @param {unknown} state
   * @returns {object | null}
   * @throws {TypeError}
   */
  static #validateStateOption(state) {
    const settings = WorldStateRoster.Settings;
    if (state === null || state === undefined) {
      return null;
    }
    if (
      typeof state !== settings.Types.Object ||
      Array.isArray(state) ||
      !Array.isArray(state.subjects)
    ) {
      throw new TypeError(settings.Messages.InvalidState);
    }
    return state;
  }

  /**
   * @param {ReadonlyArray<object>} subjects
   * @param {object | null} state
   * @returns {Readonly<{subjectById: Map<string, object>, activeSubjects: Array<object>}>}
   */
  static #buildSubjectIndex(subjects, state) {
    const settings = WorldStateRoster.Settings;
    const types = settings.Types;
    const subjectById = new Map();
    const activeSubjects = [];
    const sourceSubjects = subjects.length > settings.Zero
      ? subjects
      : (state !== null ? state.subjects : []);
    for (const subject of sourceSubjects) {
      if (subject === null || typeof subject !== types.Object || typeof subject.id !== types.String) {
        continue;
      }
      const trimmedId = subject.id.trim();
      if (trimmedId.length === settings.Zero) {
        continue;
      }
      subjectById.set(trimmedId, subject);
      if (subject.mergedInto === null || subject.mergedInto === undefined) {
        activeSubjects.push(subject);
      }
    }
    if (state !== null && sourceSubjects !== state.subjects) {
      for (const stateSubject of state.subjects) {
        if (stateSubject === null || typeof stateSubject !== types.Object || typeof stateSubject.id !== types.String) {
          continue;
        }
        const trimmedId = stateSubject.id.trim();
        if (trimmedId.length > settings.Zero && !subjectById.has(trimmedId)) {
          subjectById.set(trimmedId, stateSubject);
        }
      }
    }
    return Object.freeze({ subjectById, activeSubjects });
  }

  /**
   * @param {string} rawSubjectId
   * @param {object | null} state
   * @param {Map<string, object>} subjectById
   * @returns {string}
   */
  static #resolveSurvivorId(rawSubjectId, state, subjectById) {
    const settings = WorldStateRoster.Settings;
    const types = settings.Types;
    let currentId = rawSubjectId.trim();
    if (state !== null) {
      currentId = ScribeKnowledge.survivor(state, currentId);
    }
    const visited = new Set([currentId]);
    while (true) {
      const candidate = subjectById.get(currentId);
      if (
        candidate === undefined ||
        typeof candidate.mergedInto !== types.String ||
        candidate.mergedInto.trim().length === settings.Zero
      ) {
        break;
      }
      const nextId = candidate.mergedInto.trim();
      if (visited.has(nextId)) {
        break;
      }
      visited.add(nextId);
      currentId = nextId;
    }
    return currentId;
  }

  /**
   * @param {ReadonlyArray<unknown>} rawNames
   * @returns {Set<string>}
   */
  static #collectNormalizedNames(rawNames) {
    const settings = WorldStateRoster.Settings;
    const names = new Set();
    for (const rawName of rawNames) {
      if (typeof rawName !== settings.Types.String) {
        continue;
      }
      const trimmed = rawName.trim();
      if (trimmed.length === settings.Zero) {
        continue;
      }
      names.add(trimmed.toLowerCase());
      const normalized = ScribeText.normaliseName(trimmed);
      if (normalized.length > settings.Zero) {
        names.add(normalized);
      }
    }
    return names;
  }

  /**
   * @param {ReadonlyArray<object>} characters
   * @returns {Array<object>}
   */
  static #orderCharacters(characters) {
    const objectType = WorldStateRoster.Settings.Types.Object;
    return [
      ...characters.filter((character) => character !== null && typeof character === objectType && character.archived !== true),
      ...characters.filter((character) => character !== null && typeof character === objectType && character.archived === true),
    ];
  }

  /**
   * @param {ReadonlyArray<object>} encounterNpcs
   * @returns {Array<object>}
   */
  static #orderNpcs(encounterNpcs) {
    const objectType = WorldStateRoster.Settings.Types.Object;
    return [
      ...encounterNpcs.filter((npc) => npc !== null && typeof npc === objectType && npc.presence !== EncounterNpcPresence.Departed),
      ...encounterNpcs.filter((npc) => npc !== null && typeof npc === objectType && npc.presence === EncounterNpcPresence.Departed),
    ];
  }

  /**
   * @param {object} subject
   * @returns {boolean}
   */
  static #isCharacterSubject(subject) {
    return (
      typeof subject.kind !== WorldStateRoster.Settings.Types.String ||
      subject.kind.trim().toLowerCase() === ScribeCategory.SubjectKinds.Character
    );
  }

  /**
   * @param {object} subject
   * @returns {Set<string>}
   */
  static #collectCanonicalSubjectNames(subject) {
    return WorldStateRoster.#collectNormalizedNames([subject.label, subject.name]);
  }

  /**
   * @param {ReadonlyArray<unknown>} rawAliases
   * @param {ReadonlySet<string>} excludedLowerNames
   * @returns {string}
   */
  static #formatAliasSuffix(rawAliases, excludedLowerNames) {
    const settings = WorldStateRoster.Settings;
    const seenLower = new Set(excludedLowerNames);
    const dedupedAliases = [];
    for (const rawAlias of rawAliases) {
      if (typeof rawAlias !== settings.Types.String) {
        continue;
      }
      const trimmed = rawAlias.trim();
      if (trimmed.length === settings.Zero) {
        continue;
      }
      const lowered = trimmed.toLowerCase();
      if (seenLower.has(lowered)) {
        continue;
      }
      seenLower.add(lowered);
      dedupedAliases.push(trimmed);
    }
    if (dedupedAliases.length === settings.Zero) {
      return settings.EmptyText;
    }
    return `${settings.AliasOpen}${dedupedAliases.join(settings.CommaSpace)}${settings.AliasClose}`;
  }

  /**
   * @param {{characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, subjects?: ReadonlyArray<object>, state?: object | null, filterSubjectIds?: ReadonlyArray<string> | ReadonlySet<string> | null, includeOwnershipRoles?: boolean}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  static buildLines(options = {}) {
    return Object.freeze(WorldStateRoster.buildEntries(options).map((entry) => entry.line));
  }

  /**
   * @param {{characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, subjects?: ReadonlyArray<object>, state?: object | null, filterSubjectIds?: ReadonlyArray<string> | ReadonlySet<string> | null, includeOwnershipRoles?: boolean}} options
   * @returns {ReadonlyArray<Readonly<{name: string, line: string}>>}
   * @throws {TypeError}
   */
  static buildEntries(options) {
    const settings = WorldStateRoster.Settings;
    const types = settings.Types;
    WorldStateRoster.#assertPlainOptions(
      options,
      settings.AllowedBuildKeys,
      settings.OptionLabels.BuildLines,
    );
    const {
      characters = [],
      encounterNpcs = [],
      subjects = [],
      state = null,
      filterSubjectIds = null,
      includeOwnershipRoles = false,
    } = options;

    const validCharacters = WorldStateRoster.#validateArrayOption(characters, settings.FieldNames.Characters);
    const validNpcs = WorldStateRoster.#validateArrayOption(encounterNpcs, settings.FieldNames.EncounterNpcs);
    const validSubjects = WorldStateRoster.#validateArrayOption(subjects, settings.FieldNames.Subjects);
    const validState = WorldStateRoster.#validateStateOption(state);
    if (typeof includeOwnershipRoles !== types.Boolean) {
      throw new TypeError(settings.Messages.InvalidIncludeOwnershipRoles);
    }

    const { subjectById, activeSubjects } = WorldStateRoster.#buildSubjectIndex(validSubjects, validState);

    let filterSubjectSet = null;
    if (filterSubjectIds !== null && filterSubjectIds !== undefined) {
      if (!Array.isArray(filterSubjectIds) && !(filterSubjectIds instanceof Set)) {
        throw new TypeError(settings.Messages.InvalidFilterSubjectIds);
      }
      filterSubjectSet = new Set();
      for (const rawId of filterSubjectIds) {
        if (typeof rawId !== types.String) {
          throw new TypeError(settings.Messages.InvalidFilterSubjectIds);
        }
        const trimmed = rawId.trim();
        if (trimmed.length > settings.Zero) {
          filterSubjectSet.add(WorldStateRoster.#resolveSurvivorId(trimmed, validState, subjectById));
        }
      }
    }

    const coveredSubjectIds = new Set();
    const entries = [];

    const orderedCharacters = WorldStateRoster.#orderCharacters(validCharacters);

    for (const character of orderedCharacters) {
      if (typeof character.scribeSubjectId === types.String && character.scribeSubjectId.trim().length > settings.Zero) {
        const rawLinkedId = character.scribeSubjectId.trim();
        const survivorId = WorldStateRoster.#resolveSurvivorId(rawLinkedId, validState, subjectById);
        coveredSubjectIds.add(rawLinkedId);
        coveredSubjectIds.add(survivorId);
      }
    }

    for (const character of orderedCharacters) {
      const charName = typeof character.name === types.String ? character.name.trim() : settings.EmptyText;
      if (charName.length === settings.Zero) {
        continue;
      }
      const rawAliases = Array.isArray(character.aliases) ? [...character.aliases] : [];
      const rawLinkedId = typeof character.scribeSubjectId === types.String
        ? character.scribeSubjectId.trim()
        : settings.EmptyText;
      if (rawLinkedId.length > settings.Zero) {
        const survivorId = WorldStateRoster.#resolveSurvivorId(rawLinkedId, validState, subjectById);
        const linkedSubject = subjectById.get(survivorId) ?? subjectById.get(rawLinkedId);
        if (linkedSubject !== undefined) {
          if (typeof linkedSubject.label === types.String) {
            rawAliases.push(linkedSubject.label);
          }
          if (Array.isArray(linkedSubject.aka)) {
            rawAliases.push(...linkedSubject.aka);
          }
        }
      } else {
        const characterNameSet = WorldStateRoster.#collectNormalizedNames([charName]);
        for (const subject of activeSubjects) {
          const subjectId = subject.id.trim();
          if (coveredSubjectIds.has(subjectId) || !WorldStateRoster.#isCharacterSubject(subject)) {
            continue;
          }
          const subjectNameSet = WorldStateRoster.#collectCanonicalSubjectNames(subject);
          const overlapsCast = [...subjectNameSet].some((nameKey) => characterNameSet.has(nameKey));
          if (overlapsCast) {
            coveredSubjectIds.add(subjectId);
            if (typeof subject.label === types.String) {
              rawAliases.push(subject.label);
            }
            if (Array.isArray(subject.aka)) {
              rawAliases.push(...subject.aka);
            }
          }
        }
      }

      const excludedCast = new Set([charName.toLowerCase()]);
      const aliasSuffix = WorldStateRoster.#formatAliasSuffix(rawAliases, excludedCast);
      let roleSuffix = settings.EmptyText;
      if (includeOwnershipRoles) {
        if (character.isPlayer === true) {
          roleSuffix = settings.OwnershipRoles.Player;
        } else if (
          typeof character.id === types.String &&
          WorldStateEntityResolver.isMainCastOwner({ kind: EntityRefKind.Character, ref: character.id }, validCharacters)
        ) {
          roleSuffix = settings.OwnershipRoles.MainCast;
        } else if (character.archived !== true) {
          roleSuffix = settings.OwnershipRoles.RecurringCast;
        }
      }
      entries.push(Object.freeze({
        name: charName,
        line: `${settings.CastPrefix}${charName}${aliasSuffix}${roleSuffix}`,
      }));
    }

    const orderedNpcs = WorldStateRoster.#orderNpcs(validNpcs);

    for (const npc of orderedNpcs) {
      const handle = typeof npc.handle === types.String ? npc.handle.trim() : settings.EmptyText;
      if (handle.length === settings.Zero) {
        continue;
      }
      const trimmedName = typeof npc.name === types.String ? npc.name.trim() : settings.EmptyText;
      const displayName = trimmedName.length > settings.Zero ? trimmedName : handle;
      const npcNameSet = WorldStateRoster.#collectNormalizedNames([displayName, handle]);
      const rawNpcAliases = [];

      for (const subject of activeSubjects) {
        const subjectId = subject.id.trim();
        if (coveredSubjectIds.has(subjectId) || !WorldStateRoster.#isCharacterSubject(subject)) {
          continue;
        }
        const subjectNameSet = WorldStateRoster.#collectCanonicalSubjectNames(subject);
        const overlapsNpc = [...subjectNameSet].some((nameKey) => npcNameSet.has(nameKey));
        if (overlapsNpc) {
          coveredSubjectIds.add(subjectId);
          if (typeof subject.label === types.String) {
            rawNpcAliases.push(subject.label);
          }
          if (Array.isArray(subject.aka)) {
            rawNpcAliases.push(...subject.aka);
          }
        }
      }

      const excludedNpc = new Set([displayName.toLowerCase(), handle.toLowerCase()]);
      const aliasSuffix = WorldStateRoster.#formatAliasSuffix(rawNpcAliases, excludedNpc);
      entries.push(Object.freeze({
        name: displayName,
        line: `${settings.NpcPrefix}${displayName}${settings.NpcHandleOpen}${handle}${settings.NpcHandleClose}${aliasSuffix}`,
      }));
    }

    for (const subject of activeSubjects) {
      const subjectId = subject.id.trim();
      if (coveredSubjectIds.has(subjectId)) {
        continue;
      }
      if (filterSubjectSet !== null && !filterSubjectSet.has(subjectId)) {
        continue;
      }
      const label = typeof subject.label === types.String ? subject.label.trim() : settings.EmptyText;
      if (label.length === settings.Zero) {
        continue;
      }
      const kind = typeof subject.kind === types.String && subject.kind.trim().length > settings.Zero
        ? subject.kind.trim()
        : settings.DefaultSubjectKind;
      const excludedSubject = new Set([label.toLowerCase()]);
      const aliasSuffix = WorldStateRoster.#formatAliasSuffix(
        Array.isArray(subject.aka) ? subject.aka : [],
        excludedSubject,
      );
      entries.push(Object.freeze({
        name: label,
        line: `${settings.SubjectPrefix}${label}${settings.SubjectKindSeparator}${kind}${aliasSuffix}`,
      }));
    }

    return Object.freeze(entries);
  }

  /**
   * @param {string} subjectId
   * @param {{state?: object | null, characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, subjects?: ReadonlyArray<object>}} [options]
   * @returns {Readonly<{kind: string, ref: string, label: string}>}
   * @throws {TypeError | RangeError}
   */
  static resolveSubjectIdToEntityRef(subjectId, options = {}) {
    const settings = WorldStateRoster.Settings;
    const types = settings.Types;
    if (typeof subjectId !== types.String) {
      throw new TypeError(settings.Messages.SubjectIdType);
    }
    const cleanSubjectId = subjectId.trim();
    if (cleanSubjectId.length === settings.Zero) {
      throw new RangeError(settings.Messages.SubjectIdEmpty);
    }
    WorldStateRoster.#assertPlainOptions(
      options,
      settings.AllowedResolveKeys,
      settings.OptionLabels.Resolve,
    );
    const {
      state = null,
      characters = [],
      encounterNpcs = [],
      subjects = [],
    } = options;

    const validState = WorldStateRoster.#validateStateOption(state);
    const validCharacters = WorldStateRoster.#validateArrayOption(characters, settings.FieldNames.Characters);
    const validNpcs = WorldStateRoster.#validateArrayOption(encounterNpcs, settings.FieldNames.EncounterNpcs);
    const validSubjects = WorldStateRoster.#validateArrayOption(subjects, settings.FieldNames.Subjects);

    const { subjectById } = WorldStateRoster.#buildSubjectIndex(validSubjects, validState);
    const survivorId = WorldStateRoster.#resolveSurvivorId(cleanSubjectId, validState, subjectById);
    const orderedCharacters = WorldStateRoster.#orderCharacters(validCharacters);
    const orderedNpcs = WorldStateRoster.#orderNpcs(validNpcs);

    for (const character of orderedCharacters) {
      const charId = typeof character.id === types.String ? character.id.trim() : settings.EmptyText;
      const charName = typeof character.name === types.String ? character.name.trim() : settings.EmptyText;
      const linkedSubjectId = typeof character.scribeSubjectId === types.String
        ? character.scribeSubjectId.trim()
        : settings.EmptyText;
      if (charId.length === settings.Zero || charName.length === settings.Zero || linkedSubjectId.length === settings.Zero) {
        continue;
      }
      const linkedSurvivorId = WorldStateRoster.#resolveSurvivorId(linkedSubjectId, validState, subjectById);
      if (linkedSubjectId === survivorId || linkedSurvivorId === survivorId || linkedSubjectId === cleanSubjectId) {
        return Object.freeze({
          kind: EntityRefKind.Character,
          ref: charId,
          label: charName,
        });
      }
    }

    const subject = subjectById.get(survivorId) ?? subjectById.get(cleanSubjectId);
    if (subject !== undefined && WorldStateRoster.#isCharacterSubject(subject)) {
      const subjectNames = WorldStateRoster.#collectCanonicalSubjectNames(subject);
      if (subjectNames.size > settings.Zero) {
        for (const character of orderedCharacters) {
          const linkedSubjectId = typeof character.scribeSubjectId === types.String
            ? character.scribeSubjectId.trim()
            : settings.EmptyText;
          if (linkedSubjectId.length > settings.Zero) {
            continue;
          }
          const charId = typeof character.id === types.String ? character.id.trim() : settings.EmptyText;
          const charName = typeof character.name === types.String ? character.name.trim() : settings.EmptyText;
          if (charId.length === settings.Zero || charName.length === settings.Zero) {
            continue;
          }
          const characterNames = WorldStateRoster.#collectNormalizedNames([charName]);
          if ([...characterNames].some((nameKey) => subjectNames.has(nameKey))) {
            return Object.freeze({
              kind: EntityRefKind.Character,
              ref: charId,
              label: charName,
            });
          }
        }

        for (const npc of orderedNpcs) {
          const npcHandle = typeof npc.handle === types.String ? npc.handle.trim() : settings.EmptyText;
          if (npcHandle.length === settings.Zero) {
            continue;
          }
          const npcName = typeof npc.name === types.String ? npc.name.trim() : settings.EmptyText;
          const npcDisplayName = npcName.length > settings.Zero ? npcName : npcHandle;
          const npcNames = WorldStateRoster.#collectNormalizedNames([npcDisplayName, npcHandle]);
          if ([...npcNames].some((nameKey) => subjectNames.has(nameKey))) {
            return Object.freeze({
              kind: EntityRefKind.Npc,
              ref: npcHandle,
              label: npcDisplayName,
            });
          }
        }
      }
    }

    const subjectLabel = subject !== undefined && typeof subject.label === types.String && subject.label.trim().length > settings.Zero
      ? subject.label.trim()
      : survivorId;
    return Object.freeze({
      kind: EntityRefKind.Subject,
      ref: survivorId,
      label: subjectLabel,
    });
  }

  /**
   * @param {string} rawName
   * @param {{entityContext?: {characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, subjects?: ReadonlyArray<object>}, state?: object | null}} [options]
   * @returns {Readonly<{kind: string, ref: string, label: string, storeToken: string}>}
   * @throws {TypeError | RangeError}
   */
  static resolveEntityCanonical(rawName, options = {}) {
    const settings = WorldStateRoster.Settings;
    const types = settings.Types;
    WorldStateRoster.#assertPlainOptions(
      options,
      settings.AllowedResolveCanonicalKeys,
      settings.OptionLabels.ResolveCanonical,
    );
    const { entityContext = {}, state = null } = options;
    const normalizedContext = WorldStateEntityResolver.normalizeContext(entityContext);
    const validState = WorldStateRoster.#validateStateOption(state);
    const orderedContext = Object.freeze({
      characters: WorldStateRoster.#orderCharacters(normalizedContext.characters),
      encounterNpcs: WorldStateRoster.#orderNpcs(normalizedContext.encounterNpcs),
      subjects: normalizedContext.subjects,
    });

    let resolved = WorldStateEntityResolver.resolveEntity(rawName, orderedContext);
    let cataloguedSubject = undefined;
    if (resolved.kind === EntityRefKind.Subject) {
      const promoted = WorldStateRoster.resolveSubjectIdToEntityRef(resolved.ref, {
        state: validState,
        characters: normalizedContext.characters,
        encounterNpcs: normalizedContext.encounterNpcs,
        subjects: normalizedContext.subjects,
      });
      if (promoted.kind !== EntityRefKind.Subject) {
        resolved = promoted;
      }
      if (resolved.kind === EntityRefKind.Subject) {
        /**
         * @param {ReadonlyArray<object>} subjectList
         * @returns {object | undefined}
         */
        const findSubjectByRef = (subjectList) => subjectList.find((subject) => (
          subject !== null &&
          typeof subject === types.Object &&
          typeof subject.id === types.String &&
          subject.id.trim() === resolved.ref &&
          typeof subject.label === types.String &&
          subject.label.trim().length > settings.Zero
        ));
        cataloguedSubject = findSubjectByRef(normalizedContext.subjects);
        const matchedSubject = cataloguedSubject ?? (
          validState !== null ? findSubjectByRef(validState.subjects) : undefined
        );
        if (matchedSubject === undefined || WorldStateRoster.#isCharacterSubject(matchedSubject)) {
          const labelContext = matchedSubject === undefined
            ? orderedContext
            : Object.freeze({
              characters: orderedContext.characters.filter((character) => (
                typeof character.scribeSubjectId !== types.String ||
                character.scribeSubjectId.trim().length === settings.Zero
              )),
              encounterNpcs: orderedContext.encounterNpcs,
              subjects: orderedContext.subjects,
            });
          const labelResolved = WorldStateEntityResolver.resolveEntity(resolved.label, labelContext);
          if (labelResolved.kind !== EntityRefKind.Subject) {
            resolved = labelResolved;
          }
        }
      }
    }
    const storeToken =
      resolved.kind === EntityRefKind.Character ||
      resolved.kind === EntityRefKind.Npc ||
      (resolved.kind === EntityRefKind.Subject && cataloguedSubject !== undefined)
        ? resolved.ref
        : resolved.label;
    return Object.freeze({
      kind: resolved.kind,
      ref: resolved.ref,
      label: resolved.label,
      storeToken,
    });
  }

  static {
    Object.freeze(this);
  }
}
