import { LoreCategory } from '../store/enums/LoreCategory.mjs';
import { RequestBudget } from './RequestBudget.mjs';

export class GlossaryMatcher {
  static Settings = Object.freeze({
    BudgetCapFraction: 0.3,
    NonTokenPattern: /[^\p{L}\p{N}]+/gu,
    WhitespacePattern: /\s+/,
    Space: ' ',
    EmptyText: '',
    LineSeparator: '\n',
    BlockSeparator: '\n\n',
    OpenTag: '<glossary>',
    CloseTag: '</glossary>',
    HeadingPrefix: '### ',
    CategoryOpen: '[',
    CategoryClose: '] ',
    AliasesPrefix: ' (also: ',
    AliasesSuffix: ')',
    CommaSeparator: ', ',
    DeepKnowledgeLabel: 'Deep knowledge',
    DeepKnowledgePrefix: 'Deep knowledge: ',
    DomainsOpen: ' [domains: ',
    DomainsClose: ']',
    ColonSpace: ': ',
    SecretPrefix: 'Secret: ',
    StringType: 'string',
    Zero: 0,
    EmptyList: Object.freeze([]),
    CharacterIdTypeError: 'characterId must be null or a string.',
    CharacterDomainsTypeError: 'characterDomains must be an array of strings.',
    EntryDefinitionTypeError: 'Each glossary entry must have a string definition.',
    EntryDeepNotesTypeError: 'Glossary entry deepNotes must be a string.',
    EntrySecretNotesTypeError: 'Glossary entry secretNotes must be a string.',
    EntryKnowledgeDomainsTypeError: 'Glossary entry knowledgeDomains must be an array of strings.',
    EntryKnownByTypeError: 'Glossary entry knownBy must be an array of strings.',
    EntryContentRangeError: 'Each glossary entry must have non-empty definition, deepNotes, or secretNotes.',
    IndexPrefix: 'Available world lore entries (mention in your plan to load full canon for the Narrator): ',
    WorldDefaultsLine:
      'World defaults (the entries titled "World default"): the general normal of this kind of world. Where this campaign\'s other lore says something different, the other lore wins.',
    EntryHeadingTypeError: 'Glossary entry worldDefaultHeading must be a string or null.',
  });

  /**
   * @param {string} text
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static tokenize(text) {
    if (typeof text !== 'string') {
      throw new TypeError('text must be a string.');
    }
    const settings = GlossaryMatcher.Settings;
    const cleaned = text.toLowerCase().replace(settings.NonTokenPattern, settings.Space).trim();
    if (cleaned.length === 0) {
      return Object.freeze([]);
    }
    return Object.freeze(cleaned.split(settings.WhitespacePattern));
  }

  /**
   * @param {readonly string[]} haystackTokens
   * @param {readonly string[]} needleTokens
   * @returns {boolean}
   */
  static containsTokenPhrase(haystackTokens, needleTokens) {
    if (needleTokens.length === 0 || haystackTokens.length < needleTokens.length) {
      return false;
    }
    const maxStart = haystackTokens.length - needleTokens.length;
    for (let startIndex = 0; startIndex <= maxStart; startIndex += 1) {
      let matched = true;
      for (let offset = 0; offset < needleTokens.length; offset += 1) {
        if (haystackTokens[startIndex + offset] !== needleTokens[offset]) {
          matched = false;
          break;
        }
      }
      if (matched) {
        return true;
      }
    }
    return false;
  }

  /**
   * @param {ReadonlyArray<string>} haystackTokens
   * @param {{term: string, aliases: ReadonlyArray<string>}} entry
   * @returns {boolean}
   * @throws {TypeError}
   */
  static matchesEntry(haystackTokens, entry) {
    if (!Array.isArray(haystackTokens)) {
      throw new TypeError('haystackTokens must be an array.');
    }
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new TypeError('entry must be an object.');
    }
    if (typeof entry.term !== 'string') {
      throw new TypeError('entry.term must be a string.');
    }
    if (!Array.isArray(entry.aliases)) {
      throw new TypeError('entry.aliases must be an array.');
    }
    if (haystackTokens.length === 0) {
      return false;
    }

    const phrases = [entry.term, ...entry.aliases];
    for (const phrase of phrases) {
      const needleTokens = GlossaryMatcher.tokenize(phrase);
      if (GlossaryMatcher.containsTokenPhrase(haystackTokens, needleTokens)) {
        return true;
      }
    }
    return false;
  }

  /**
   * @param {{entries: ReadonlyArray<object>, haystackText?: string, characterId?: string | null, characterDomains?: ReadonlyArray<string>, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number}} options
   * @param {{includeUnmatchedIndex: boolean, includeSecrets: boolean, filterByCharacterKnowledge: boolean}} selectionFlags
   * @returns {Readonly<{text: string, tokens: number, matchedIds: ReadonlyArray<string>, alwaysIds: ReadonlyArray<string>, indexedTerms?: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static #select(options, { includeUnmatchedIndex, includeSecrets, filterByCharacterKnowledge }) {
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError('GlossaryMatcher options must be a plain object.');
    }
    const settings = GlossaryMatcher.Settings;
    const {
      entries,
      haystackText = settings.EmptyText,
      characterId = null,
      characterDomains = settings.EmptyList,
      budget,
      usedTokens = settings.Zero,
    } = options;

    if (!Array.isArray(entries)) {
      throw new TypeError('entries must be an array.');
    }
    if (typeof haystackText !== settings.StringType) {
      throw new TypeError('haystackText must be a string.');
    }
    if (characterId !== null && typeof characterId !== settings.StringType) {
      throw new TypeError(settings.CharacterIdTypeError);
    }
    if (
      !Array.isArray(characterDomains) ||
      characterDomains.some((domain) => typeof domain !== settings.StringType)
    ) {
      throw new TypeError(settings.CharacterDomainsTypeError);
    }
    RequestBudget.validateUsage(budget, usedTokens);

    const normalizedCharacterId = characterId === null ? null : characterId.trim();
    const charDomainSet = new Set();
    for (const rawDomain of characterDomains) {
      const cleanedDomain = rawDomain.trim().toLowerCase();
      if (cleanedDomain.length > settings.Zero) {
        charDomainSet.add(cleanedDomain);
      }
    }

    const normalizedEntries = [];
    for (let index = settings.Zero; index < entries.length; index += 1) {
      const entry = entries[index];
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
        throw new TypeError('Each glossary entry must be an object.');
      }
      if (typeof entry.id !== settings.StringType || entry.id.trim().length === settings.Zero) {
        throw new RangeError('Each glossary entry must have a non-empty string id.');
      }
      if (typeof entry.term !== settings.StringType || entry.term.trim().length === settings.Zero) {
        throw new RangeError('Each glossary entry must have a non-empty string term.');
      }
      if (typeof entry.definition !== settings.StringType) {
        throw new TypeError(settings.EntryDefinitionTypeError);
      }
      if (typeof entry.alwaysActive !== 'boolean') {
        throw new TypeError('Each glossary entry must have a boolean alwaysActive flag.');
      }
      if (!Number.isInteger(entry.position)) {
        throw new RangeError('Each glossary entry must have an integer position.');
      }
      if (!Array.isArray(entry.aliases)) {
        throw new TypeError('Glossary entry aliases must be an array.');
      }
      const rawCategory = entry.category === undefined ? LoreCategory.Default : entry.category;
      const categoryLabel = LoreCategory.label(rawCategory);
      const rawDeepNotes = entry.deepNotes === undefined ? settings.EmptyText : entry.deepNotes;
      if (typeof rawDeepNotes !== settings.StringType) {
        throw new TypeError(settings.EntryDeepNotesTypeError);
      }
      const rawKnowledgeDomains = entry.knowledgeDomains === undefined ? settings.EmptyList : entry.knowledgeDomains;
      if (
        !Array.isArray(rawKnowledgeDomains) ||
        rawKnowledgeDomains.some((domain) => typeof domain !== settings.StringType)
      ) {
        throw new TypeError(settings.EntryKnowledgeDomainsTypeError);
      }
      const rawKnownBy = entry.knownBy === undefined ? settings.EmptyList : entry.knownBy;
      if (!Array.isArray(rawKnownBy) || rawKnownBy.some((knowerId) => typeof knowerId !== settings.StringType)) {
        throw new TypeError(settings.EntryKnownByTypeError);
      }
      const rawSecretNotes = entry.secretNotes === undefined ? settings.EmptyText : entry.secretNotes;
      if (typeof rawSecretNotes !== settings.StringType) {
        throw new TypeError(settings.EntrySecretNotesTypeError);
      }
      const rawHeading = entry.worldDefaultHeading === undefined ? null : entry.worldDefaultHeading;
      if (rawHeading !== null && typeof rawHeading !== settings.StringType) {
        throw new TypeError(settings.EntryHeadingTypeError);
      }
      const trimmedDefinition = entry.definition.trim();
      const trimmedDeepNotes = rawDeepNotes.trim();
      const trimmedSecretNotes = rawSecretNotes.trim();
      if (
        trimmedDefinition.length === settings.Zero &&
        trimmedDeepNotes.length === settings.Zero &&
        trimmedSecretNotes.length === settings.Zero
      ) {
        throw new RangeError(settings.EntryContentRangeError);
      }

      const knowledgeDomains = [];
      const seenDomains = new Set();
      for (const rawDomain of rawKnowledgeDomains) {
        const cleanedDomain = rawDomain.trim().toLowerCase();
        if (cleanedDomain.length > settings.Zero && !seenDomains.has(cleanedDomain)) {
          seenDomains.add(cleanedDomain);
          knowledgeDomains.push(cleanedDomain);
        }
      }

      const knownBy = [];
      const seenKnowers = new Set();
      for (const rawKnower of rawKnownBy) {
        const trimmedKnower = rawKnower.trim();
        if (trimmedKnower.length > settings.Zero && !seenKnowers.has(trimmedKnower)) {
          seenKnowers.add(trimmedKnower);
          knownBy.push(trimmedKnower);
        }
      }

      const aliases = entry.aliases.map((alias) => {
        if (typeof alias !== settings.StringType) {
          throw new TypeError('Glossary alias must be a string.');
        }
        return alias.trim();
      }).filter((alias) => alias.length > settings.Zero);

      const bodyParts = [];
      if (filterByCharacterKnowledge) {
        const hasDeepAccess =
          trimmedDeepNotes.length > settings.Zero &&
          (
            (
              normalizedCharacterId !== null &&
              normalizedCharacterId.length > settings.Zero &&
              knownBy.includes(normalizedCharacterId)
            ) ||
            knowledgeDomains.some((domain) => charDomainSet.has(domain))
          );
        if (trimmedDefinition.length === settings.Zero && !hasDeepAccess) {
          continue;
        }
        if (trimmedDefinition.length > settings.Zero) {
          bodyParts.push(trimmedDefinition);
        }
        if (hasDeepAccess) {
          bodyParts.push(`${settings.DeepKnowledgePrefix}${trimmedDeepNotes}`);
        }
      } else {
        if (trimmedDefinition.length > settings.Zero) {
          bodyParts.push(trimmedDefinition);
        }
        if (trimmedDeepNotes.length > settings.Zero) {
          const domainSuffix = knowledgeDomains.length > settings.Zero
            ? `${settings.DomainsOpen}${knowledgeDomains.join(settings.CommaSeparator)}${settings.DomainsClose}`
            : settings.EmptyText;
          bodyParts.push(`${settings.DeepKnowledgeLabel}${domainSuffix}${settings.ColonSpace}${trimmedDeepNotes}`);
        }
        if (includeSecrets && trimmedSecretNotes.length > settings.Zero) {
          bodyParts.push(`${settings.SecretPrefix}${trimmedSecretNotes}`);
        }
      }

      const trimmedTerm = entry.term.trim();
      const aliasesSuffix = aliases.length > settings.Zero
        ? `${settings.AliasesPrefix}${aliases.join(settings.CommaSeparator)}${settings.AliasesSuffix}`
        : settings.EmptyText;
      const categoryBadge = `${settings.CategoryOpen}${categoryLabel}${settings.CategoryClose}`;
      const header = `${settings.HeadingPrefix}${categoryBadge}${trimmedTerm}${aliasesSuffix}`;
      const block = `${header}${settings.LineSeparator}${bodyParts.join(settings.BlockSeparator)}`;
      normalizedEntries.push({
        id: entry.id,
        term: trimmedTerm,
        indexLabel: `${categoryBadge}${trimmedTerm}`,
        aliases,
        alwaysActive: entry.alwaysActive,
        position: entry.position,
        inputIndex: index,
        standsForHeading: rawHeading !== null && rawHeading.length > settings.Zero,
        block,
      });
    }

    /**
     * @param {{position: number, inputIndex: number}} leftEntry
     * @param {{position: number, inputIndex: number}} rightEntry
     * @returns {number}
     */
    const sortByPosition = (leftEntry, rightEntry) => {
      if (leftEntry.position !== rightEntry.position) {
        return leftEntry.position - rightEntry.position;
      }
      return leftEntry.inputIndex - rightEntry.inputIndex;
    };

    const positionedAlwaysEntries = normalizedEntries.filter((entry) => entry.alwaysActive).sort(sortByPosition);
    const alwaysEntries = [
      ...positionedAlwaysEntries.filter((entry) => entry.standsForHeading),
      ...positionedAlwaysEntries.filter((entry) => !entry.standsForHeading),
    ];
    const onMentionEntries = normalizedEntries.filter((entry) => !entry.alwaysActive).sort(sortByPosition);
    const haystackTokens = GlossaryMatcher.tokenize(haystackText);

    const matchedEntries = [];
    const unmatchedEntries = [];
    for (const entry of onMentionEntries) {
      if (GlossaryMatcher.matchesEntry(haystackTokens, entry)) {
        matchedEntries.push(entry);
      } else {
        unmatchedEntries.push(entry);
      }
    }

    const capLimit = budget.limitTokens === null
      ? null
      : usedTokens + Math.floor(Math.max(0, budget.limitTokens - usedTokens) * settings.BudgetCapFraction);

    /**
     * @param {ReadonlyArray<string>} blocks
     * @returns {string}
     */
    const wrapBlocks = (blocks) => {
      return `${settings.OpenTag}${settings.LineSeparator}${blocks.join(settings.BlockSeparator)}${settings.LineSeparator}${settings.CloseTag}`;
    };

    /**
     * @param {string} wrappedBlock
     * @returns {boolean}
     */
    const fitsWithinCap = (wrappedBlock) => {
      if (!budget.fits(usedTokens, wrappedBlock)) {
        return false;
      }
      if (capLimit !== null && usedTokens + budget.estimate(wrappedBlock) > capLimit) {
        return false;
      }
      return true;
    };

    const acceptedBlocks = [];
    const alwaysIds = [];
    let lineAccepted = false;
    for (const entry of alwaysEntries) {
      const newBlocks = entry.standsForHeading && !lineAccepted
        ? [settings.WorldDefaultsLine, entry.block]
        : [entry.block];
      if (fitsWithinCap(wrapBlocks([...acceptedBlocks, ...newBlocks]))) {
        acceptedBlocks.push(...newBlocks);
        alwaysIds.push(entry.id);
        lineAccepted = lineAccepted || entry.standsForHeading;
      }
    }

    const matchedIds = [];
    for (const entry of matchedEntries) {
      const candidateBlock = wrapBlocks([...acceptedBlocks, entry.block]);
      if (fitsWithinCap(candidateBlock)) {
        acceptedBlocks.push(entry.block);
        matchedIds.push(entry.id);
      }
    }

    const indexedTerms = [];
    const indexedLabels = [];
    if (includeUnmatchedIndex) {
      for (const entry of unmatchedEntries) {
        const candidateLabels = [...indexedLabels, entry.indexLabel];
        const candidateIndexLine = `${settings.IndexPrefix}${candidateLabels.join(settings.CommaSeparator)}`;
        const candidateBlock = wrapBlocks([...acceptedBlocks, candidateIndexLine]);
        if (!fitsWithinCap(candidateBlock)) {
          break;
        }
        indexedTerms.push(entry.term);
        indexedLabels.push(entry.indexLabel);
      }
      if (indexedLabels.length > 0) {
        acceptedBlocks.push(`${settings.IndexPrefix}${indexedLabels.join(settings.CommaSeparator)}`);
      }
    }

    const text = acceptedBlocks.length === 0 ? settings.EmptyText : wrapBlocks(acceptedBlocks);
    const tokens = budget.estimate(text);

    if (includeUnmatchedIndex) {
      return Object.freeze({
        text,
        tokens,
        matchedIds: Object.freeze(matchedIds),
        alwaysIds: Object.freeze(alwaysIds),
        indexedTerms: Object.freeze(indexedTerms),
      });
    }

    return Object.freeze({
      text,
      tokens,
      matchedIds: Object.freeze(matchedIds),
      alwaysIds: Object.freeze(alwaysIds),
    });
  }

  /**
   * @param {{entries: ReadonlyArray<object>, haystackText?: string, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number}} [options]
   * @returns {Readonly<{text: string, tokens: number, matchedIds: ReadonlyArray<string>, alwaysIds: ReadonlyArray<string>, indexedTerms: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static selectForDirector(options = {}) {
    return GlossaryMatcher.#select(options, {
      includeUnmatchedIndex: true,
      includeSecrets: true,
      filterByCharacterKnowledge: false,
    });
  }

  /**
   * @param {{entries: ReadonlyArray<object>, haystackText?: string, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number}} [options]
   * @returns {Readonly<{text: string, tokens: number, matchedIds: ReadonlyArray<string>, alwaysIds: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static selectForNarrator(options = {}) {
    return GlossaryMatcher.#select(options, {
      includeUnmatchedIndex: false,
      includeSecrets: true,
      filterByCharacterKnowledge: false,
    });
  }

  /**
   * @param {{entries: ReadonlyArray<object>, haystackText?: string, characterId?: string | null, characterDomains?: ReadonlyArray<string>, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number}} [options]
   * @returns {Readonly<{text: string, tokens: number, matchedIds: ReadonlyArray<string>, alwaysIds: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static selectForCharacter(options = {}) {
    return GlossaryMatcher.#select(options, {
      includeUnmatchedIndex: false,
      includeSecrets: false,
      filterByCharacterKnowledge: true,
    });
  }

  static {
    Object.freeze(this);
  }
}
