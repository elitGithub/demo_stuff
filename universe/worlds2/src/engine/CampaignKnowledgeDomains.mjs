import { ScribeReplay } from '../scribe/ScribeReplay.mjs';

export const CampaignKnowledgeDomains = Object.freeze({
  Settings: Object.freeze({
    Zero: 0,
    StringType: 'string',
    ObjectType: 'object',
    AllowedKeys: Object.freeze(['glossaryEntries', 'characters', 'encounterNpcs', 'scribeState']),
    Errors: Object.freeze({
      InvalidSources: 'CampaignKnowledgeDomains sources must be a plain object.',
      UnknownKeyPrefix: 'Unknown CampaignKnowledgeDomains source key: ',
      InvalidGlossaryEntries: 'glossaryEntries must be an array.',
      InvalidCharacters: 'characters must be an array.',
      InvalidEncounterNpcs: 'encounterNpcs must be an array.',
      InvalidScribeState: 'scribeState must be null or a plain object.',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isPlainObject(value) {
    const settings = CampaignKnowledgeDomains.Settings;
    if (value === null || typeof value !== settings.ObjectType || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  },

  /**
   * @param {Set<string>} targetSet
   * @param {ReadonlyArray<unknown>} values
   * @returns {void}
   */
  addDomains(targetSet, values) {
    const settings = CampaignKnowledgeDomains.Settings;
    for (const rawDomain of values) {
      if (typeof rawDomain !== settings.StringType) {
        continue;
      }
      const cleaned = rawDomain.trim().toLowerCase();
      if (cleaned.length > settings.Zero) {
        targetSet.add(cleaned);
      }
    }
  },

  /**
   * @param {{glossaryEntries?: ReadonlyArray<object>, characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, scribeState?: object | null}} [sources]
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  collect(sources = {}) {
    const settings = CampaignKnowledgeDomains.Settings;
    const errors = settings.Errors;
    if (!CampaignKnowledgeDomains.isPlainObject(sources)) {
      throw new TypeError(errors.InvalidSources);
    }
    for (const key of Object.keys(sources)) {
      if (!settings.AllowedKeys.includes(key)) {
        throw new TypeError(`${errors.UnknownKeyPrefix}${key}`);
      }
    }

    const { glossaryEntries, characters, encounterNpcs, scribeState } = sources;
    if (glossaryEntries !== undefined && !Array.isArray(glossaryEntries)) {
      throw new TypeError(errors.InvalidGlossaryEntries);
    }
    if (characters !== undefined && !Array.isArray(characters)) {
      throw new TypeError(errors.InvalidCharacters);
    }
    if (encounterNpcs !== undefined && !Array.isArray(encounterNpcs)) {
      throw new TypeError(errors.InvalidEncounterNpcs);
    }
    if (scribeState !== undefined && scribeState !== null && !CampaignKnowledgeDomains.isPlainObject(scribeState)) {
      throw new TypeError(errors.InvalidScribeState);
    }

    const domainSet = new Set();
    for (const collection of [glossaryEntries, characters, encounterNpcs]) {
      if (collection === undefined) {
        continue;
      }
      for (const entry of collection) {
        if (entry !== null && typeof entry === settings.ObjectType && Array.isArray(entry.knowledgeDomains)) {
          CampaignKnowledgeDomains.addDomains(domainSet, entry.knowledgeDomains);
        }
      }
    }

    if (scribeState !== undefined && scribeState !== null && Array.isArray(scribeState.facts)) {
      for (const fact of scribeState.facts) {
        if (
          fact !== null &&
          typeof fact === settings.ObjectType &&
          fact.status === ScribeReplay.Status.InForce &&
          Array.isArray(fact.domains)
        ) {
          CampaignKnowledgeDomains.addDomains(domainSet, fact.domains);
        }
      }
    }

    return Object.freeze([...domainSet].sort());
  },
});
