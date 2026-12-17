import { ScribeAnswer } from './ScribeAnswer.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeLogCore } from './ScribeLogCore.mjs';
import { ScribeReplay } from './ScribeReplay.mjs';
import { ScribeText } from './ScribeText.mjs';

export const ScribeKnowledge = Object.freeze({
  Cover: Object.freeze({
    None: 'None',
    Open: 'Open',
    Closed: 'Closed',
  }),

  Settings: Object.freeze({
    Zero: 0,
    One: 1,
    ObjectType: 'object',
    StringType: 'string',
    EmptyText: '',
    AllowedDomainSourceKeys: Object.freeze(['characters', 'encounterNpcs']),
    Errors: Object.freeze({
      InvalidDomainSources: 'domainSources must be null or a plain object.',
      UnknownDomainSourceKeyPrefix: 'Unknown domainSources key: ',
      InvalidCharacters: 'domainSources.characters must be an array.',
      InvalidEncounterNpcs: 'domainSources.encounterNpcs must be an array.',
    }),
  }),

  /**
   * @returns {string}
   */
  get Everyone() {
    return ScribeLogCore.Settings.Everyone;
  },

  /**
   * @param {{narrowed: boolean, flashback?: boolean}} scene
   * @returns {boolean}
   */
  open(scene) {
    return !scene.narrowed && scene.flashback !== true;
  },

  /**
   * @param {{from: number | null, until: number | null}} entry
   * @param {number} position
   * @returns {boolean}
   */
  within(entry, position) {
    return (entry.from === null || entry.from <= position) && (entry.until === null || entry.until >= position);
  },

  /**
   * @param {readonly object[]} scenes
   * @returns {object | null}
   */
  narrowest(scenes) {
    let found = null;
    for (const scene of scenes) {
      const span = scene.lastPosition - scene.firstPosition;
      const shorter = found === null || span < found.lastPosition - found.firstPosition;
      const tied = found !== null && span === found.lastPosition - found.firstPosition;
      if (shorter || (tied && scene.firstPosition > found.firstPosition)) {
        found = scene;
      }
    }
    return found;
  },

  /**
   * @param {object} state
   * @param {number} position
   * @returns {{closed: object[], open: object[]}}
   */
  covering(state, position) {
    const closed = [];
    const open = [];
    for (const scene of state.scenes) {
      if (scene.firstPosition > position || position > scene.lastPosition) {
        continue;
      }
      if (ScribeKnowledge.open(scene)) {
        open.push(scene);
      } else {
        closed.push(scene);
      }
    }
    return { closed, open };
  },

  /**
   * @param {object} state
   * @param {string} id
   * @returns {string}
   */
  survivor(state, id) {
    const subject = state.subjects.find((candidate) => candidate.id === id);
    return subject === undefined || subject.mergedInto === null ? id : subject.mergedInto;
  },

  /**
   * @param {Map<string, Set<string>>} map
   * @param {string} subjectId
   * @param {ReadonlyArray<unknown>} rawDomains
   * @returns {void}
   */
  addSubjectDomains(map, subjectId, rawDomains) {
    const settings = ScribeKnowledge.Settings;
    let domainSet = map.get(subjectId);
    for (const rawDomain of rawDomains) {
      if (typeof rawDomain !== settings.StringType) {
        continue;
      }
      const cleaned = rawDomain.trim().toLowerCase();
      if (cleaned.length === settings.Zero) {
        continue;
      }
      if (domainSet === undefined) {
        domainSet = new Set();
        map.set(subjectId, domainSet);
      }
      domainSet.add(cleaned);
    }
  },

  /**
   * @param {ReadonlyArray<object>} subjects
   * @param {{characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>} | null} [domainSources]
   * @returns {Readonly<Record<string, readonly string[]>>}
   * @throws {TypeError}
   */
  buildSubjectDomains(subjects, domainSources = null) {
    const settings = ScribeKnowledge.Settings;
    const errors = settings.Errors;
    if (domainSources === null || domainSources === undefined) {
      return Object.freeze({});
    }
    if (typeof domainSources !== settings.ObjectType || Array.isArray(domainSources)) {
      throw new TypeError(errors.InvalidDomainSources);
    }
    const prototype = Object.getPrototypeOf(domainSources);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(errors.InvalidDomainSources);
    }
    for (const key of Object.keys(domainSources)) {
      if (!settings.AllowedDomainSourceKeys.includes(key)) {
        throw new TypeError(`${errors.UnknownDomainSourceKeyPrefix}${key}`);
      }
    }
    const { characters, encounterNpcs } = domainSources;
    if (characters !== undefined && !Array.isArray(characters)) {
      throw new TypeError(errors.InvalidCharacters);
    }
    if (encounterNpcs !== undefined && !Array.isArray(encounterNpcs)) {
      throw new TypeError(errors.InvalidEncounterNpcs);
    }

    const survivorById = new Map();
    const activeSubjectIds = new Set();
    const activeCharacterSubjects = [];
    if (Array.isArray(subjects)) {
      for (const subject of subjects) {
        if (subject === null || typeof subject !== settings.ObjectType || typeof subject.id !== settings.StringType) {
          continue;
        }
        const survivorId =
          typeof subject.mergedInto === settings.StringType && subject.mergedInto.length > settings.Zero
            ? subject.mergedInto
            : subject.id;
        survivorById.set(subject.id, survivorId);
        if (subject.mergedInto === null) {
          activeSubjectIds.add(subject.id);
          if (subject.kind === ScribeCategory.SubjectKinds.Character) {
            activeCharacterSubjects.push(subject);
          }
        }
      }
    }

    const castLinkedSubjectIds = new Set();
    for (const character of characters ?? []) {
      if (character === null || typeof character !== settings.ObjectType) {
        continue;
      }
      if (typeof character.scribeSubjectId === settings.StringType && character.scribeSubjectId.trim().length > settings.Zero) {
        const trimmedId = character.scribeSubjectId.trim();
        const survivorId = survivorById.get(trimmedId) ?? trimmedId;
        if (activeSubjectIds.has(survivorId)) {
          castLinkedSubjectIds.add(survivorId);
        }
      }
    }

    const castCandidatesByName = new Map();
    const npcCandidatesByName = new Map();
    for (const subject of activeCharacterSubjects) {
      for (const baseName of [subject.label, subject.name]) {
        if (typeof baseName !== settings.StringType) {
          continue;
        }
        const normalized = ScribeText.normaliseName(baseName);
        if (normalized.length === settings.Zero) {
          continue;
        }
        const castSet = castCandidatesByName.get(normalized) ?? new Set();
        castSet.add(subject.id);
        castCandidatesByName.set(normalized, castSet);
        const npcSet = npcCandidatesByName.get(normalized) ?? new Set();
        npcSet.add(subject.id);
        npcCandidatesByName.set(normalized, npcSet);
      }
      if (Array.isArray(subject.aka)) {
        for (const alias of subject.aka) {
          if (typeof alias !== settings.StringType) {
            continue;
          }
          const normalized = ScribeText.normaliseName(alias);
          if (normalized.length === settings.Zero) {
            continue;
          }
          const npcSet = npcCandidatesByName.get(normalized) ?? new Set();
          npcSet.add(subject.id);
          npcCandidatesByName.set(normalized, npcSet);
        }
      }
    }

    const domainsBySubject = new Map();
    for (const character of characters ?? []) {
      if (
        character === null ||
        typeof character !== settings.ObjectType ||
        !Array.isArray(character.knowledgeDomains) ||
        character.knowledgeDomains.length === settings.Zero
      ) {
        continue;
      }
      const hasExplicitLink =
        typeof character.scribeSubjectId === settings.StringType &&
        character.scribeSubjectId.trim().length > settings.Zero;
      if (hasExplicitLink) {
        const trimmedId = character.scribeSubjectId.trim();
        const survivorId = survivorById.get(trimmedId) ?? trimmedId;
        if (activeSubjectIds.has(survivorId)) {
          ScribeKnowledge.addSubjectDomains(domainsBySubject, survivorId, character.knowledgeDomains);
        }
        continue;
      }
      if (typeof character.name !== settings.StringType) {
        continue;
      }
      const normalizedCharName = ScribeText.normaliseName(character.name);
      if (normalizedCharName.length === settings.Zero) {
        continue;
      }
      const matches = [...(castCandidatesByName.get(normalizedCharName) ?? [])].filter(
        (candidateId) => !castLinkedSubjectIds.has(candidateId),
      );
      if (matches.length === settings.One) {
        ScribeKnowledge.addSubjectDomains(domainsBySubject, matches[settings.Zero], character.knowledgeDomains);
      }
    }

    for (const npc of encounterNpcs ?? []) {
      if (
        npc === null ||
        typeof npc !== settings.ObjectType ||
        !Array.isArray(npc.knowledgeDomains) ||
        npc.knowledgeDomains.length === settings.Zero
      ) {
        continue;
      }
      const normalizedNpcName =
        typeof npc.name === settings.StringType ? ScribeText.normaliseName(npc.name) : settings.EmptyText;
      if (normalizedNpcName.length === settings.Zero) {
        continue;
      }
      for (const candidateId of npcCandidatesByName.get(normalizedNpcName) ?? []) {
        if (!castLinkedSubjectIds.has(candidateId)) {
          ScribeKnowledge.addSubjectDomains(domainsBySubject, candidateId, npc.knowledgeDomains);
        }
      }
    }

    const result = {};
    for (const [subjectId, domainSet] of domainsBySubject.entries()) {
      if (domainSet.size > settings.Zero) {
        result[subjectId] = Object.freeze([...domainSet].sort());
      }
    }
    return Object.freeze(result);
  },

  /**
   * @param {object} state
   * @param {number} position
   * @returns {Readonly<{cover: string, there: readonly string[]}>}
   */
  presentAt(state, position) {
    const cover = ScribeKnowledge.Cover;
    const settings = ScribeKnowledge.Settings;
    const { closed, open } = ScribeKnowledge.covering(state, position);
    if (closed.length > settings.Zero) {
      const there = [];
      for (const attendee of ScribeKnowledge.narrowest(closed).present) {
        const everywhere = closed.every((scene) => {
          return scene.present.some((entry) => {
            return entry.subject === attendee.subject && ScribeKnowledge.within(entry, position);
          });
        });
        if (ScribeKnowledge.within(attendee, position) && everywhere && !there.includes(attendee.subject)) {
          there.push(attendee.subject);
        }
      }
      return Object.freeze({ cover: cover.Closed, there: Object.freeze(there) });
    }
    if (open.length > settings.Zero) {
      const there = [];
      for (const attendee of ScribeKnowledge.narrowest(open).present) {
        if (ScribeKnowledge.within(attendee, position) && !there.includes(attendee.subject)) {
          there.push(attendee.subject);
        }
      }
      return Object.freeze({ cover: cover.Open, there: Object.freeze(there) });
    }
    return Object.freeze({ cover: cover.None, there: Object.freeze([]) });
  },

  /**
   * @param {object} state
   * @param {object} fact
   * @param {Readonly<Record<string, readonly string[]>> | null} [subjectDomains]
   * @returns {readonly string[]}
   */
  domainKnowers(state, fact, subjectDomains = null) {
    const settings = ScribeKnowledge.Settings;
    const map = subjectDomains ?? state.subjectDomains ?? null;
    if (
      map === null ||
      typeof map !== settings.ObjectType ||
      !Array.isArray(fact.domains) ||
      fact.domains.length === settings.Zero
    ) {
      return Object.freeze([]);
    }
    const factDomainSet = new Set();
    for (const rawDomain of fact.domains) {
      if (typeof rawDomain === settings.StringType) {
        const cleaned = rawDomain.trim().toLowerCase();
        if (cleaned.length > settings.Zero) {
          factDomainSet.add(cleaned);
        }
      }
    }
    if (factDomainSet.size === settings.Zero) {
      return Object.freeze([]);
    }
    const knowers = [];
    for (const [subjectId, domains] of Object.entries(map)) {
      if (!Array.isArray(domains)) {
        continue;
      }
      const matches = domains.some((domain) => {
        return typeof domain === settings.StringType && factDomainSet.has(domain.trim().toLowerCase());
      });
      if (matches) {
        const survivorId = ScribeKnowledge.survivor(state, subjectId);
        if (!knowers.includes(survivorId)) {
          knowers.push(survivorId);
        }
      }
    }
    return Object.freeze(knowers);
  },

  /**
   * @param {object} fact
   * @param {string} cover
   * @param {readonly string[]} there
   * @param {readonly string[]} [domainKnowers]
   * @returns {string | readonly string[]}
   */
  listeners(fact, cover, there, domainKnowers = []) {
    const everyone = ScribeKnowledge.Everyone;
    const origins = ScribeLogCore.Origin;
    const scopes = ScribeAnswer.Scope;
    if (fact.widened === everyone) {
      return everyone;
    }
    if (Array.isArray(fact.audience)) {
      return Object.freeze([...new Set([fact.subject, ...fact.audience, ...fact.told, ...(fact.widened ?? [])])]);
    }
    const scope = fact.scope ?? (fact.hidden ? scopes.Hidden : scopes.Public);
    if (scope === scopes.Hidden) {
      return Object.freeze([...new Set([fact.subject, ...fact.told, ...(fact.widened ?? [])])]);
    }
    if (scope === scopes.Domain) {
      if (cover === ScribeKnowledge.Cover.Closed) {
        return Object.freeze([...new Set([fact.subject, ...there, ...fact.told, ...(fact.widened ?? [])])]);
      }
      return Object.freeze([
        ...new Set([fact.subject, ...domainKnowers, ...there, ...fact.told, ...(fact.widened ?? [])]),
      ]);
    }
    if (scope === scopes.Scene) {
      return Object.freeze([...new Set([fact.subject, ...there, ...fact.told, ...(fact.widened ?? [])])]);
    }
    const noted = fact.origin === origins.Notes || fact.origin === origins.Operator;
    if (noted || cover !== ScribeKnowledge.Cover.Closed) {
      return everyone;
    }
    return Object.freeze([...new Set([fact.subject, ...there, ...fact.told, ...(fact.widened ?? [])])]);
  },

  /**
   * @param {string | readonly string[]} audience
   * @param {string} knower
   * @returns {boolean}
   */
  heard(audience, knower) {
    return audience === ScribeKnowledge.Everyone || audience.includes(knower);
  },

  /**
   * @param {object} state
   * @param {number} position
   * @returns {object | null}
   */
  sceneAt(state, position) {
    const { closed, open } = ScribeKnowledge.covering(state, position);
    return ScribeKnowledge.narrowest(closed.length > ScribeKnowledge.Settings.Zero ? closed : open);
  },

  /**
   * @param {object} state
   * @param {object} fact
   * @param {Readonly<Record<string, readonly string[]>> | null} [subjectDomains]
   * @returns {string | readonly string[]}
   */
  audience(state, fact, subjectDomains = null) {
    const { cover, there } = ScribeKnowledge.presentAt(state, fact.position);
    const knowers = ScribeKnowledge.domainKnowers(state, fact, subjectDomains);
    return ScribeKnowledge.listeners(fact, cover, there, knowers);
  },

  /**
   * @param {object} state
   * @param {string} knower
   * @param {object} fact
   * @param {Readonly<Record<string, readonly string[]>> | null} [subjectDomains]
   * @returns {boolean}
   */
  knows(state, knower, fact, subjectDomains = null) {
    return ScribeKnowledge.heard(
      ScribeKnowledge.audience(state, fact, subjectDomains),
      ScribeKnowledge.survivor(state, knower),
    );
  },

  /**
   * @param {object} state
   * @param {string} knower
   * @param {string} subject
   * @param {Readonly<Record<string, readonly string[]>> | null} [subjectDomains]
   * @returns {Readonly<{facts: readonly object[], scenes: readonly object[]}>}
   */
  about(state, knower, subject, subjectDomains = null) {
    const settings = ScribeKnowledge.Settings;
    const reader = ScribeKnowledge.survivor(state, knower);
    const owner = ScribeKnowledge.survivor(state, subject);
    const byId = new Map();
    for (const fact of state.facts) {
      byId.set(fact.id, fact);
    }
    const thinner = new Map();
    for (const refinement of state.refinements) {
      thinner.set(refinement.to, byId.get(refinement.from));
    }
    const chains = [];
    for (const fact of state.facts) {
      if (fact.subject !== owner || fact.status !== ScribeReplay.Status.InForce) {
        continue;
      }
      const chain = [];
      for (let wording = fact; wording !== undefined; wording = thinner.get(wording.id)) {
        chain.push(wording);
      }
      chains.push(chain);
    }
    const attended = [];
    for (const scene of state.scenes) {
      const spans = [];
      let listed = false;
      for (const attendee of scene.present) {
        const start = Math.max(attendee.from ?? scene.firstPosition, scene.firstPosition);
        const end = Math.min(attendee.until ?? scene.lastPosition, scene.lastPosition);
        listed = listed || attendee.subject === owner;
        if (attendee.subject === reader && start <= end) {
          spans.push({ start, end });
        }
      }
      spans.sort((first, second) => first.start - second.start);
      let reached = scene.firstPosition;
      let hasGap = false;
      for (const span of spans) {
        if (span.start > reached) {
          hasGap = true;
          break;
        }
        reached = Math.max(reached, span.end + settings.One);
      }
      if (reached <= scene.lastPosition) {
        hasGap = true;
      }
      if (listed && (ScribeKnowledge.open(scene) || !hasGap)) {
        attended.push(scene);
      }
    }
    const facts = [];
    for (const chain of chains) {
      const known = chain.find((wording) => ScribeKnowledge.knows(state, reader, wording, subjectDomains));
      if (known !== undefined) {
        facts.push(known);
      }
    }
    return Object.freeze({ facts: Object.freeze(facts), scenes: Object.freeze(attended) });
  },
});
