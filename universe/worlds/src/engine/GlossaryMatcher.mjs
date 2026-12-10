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
    SecretPrefix: 'Secret: ',
    IndexPrefix: 'Available world lore entries (mention in your plan to load full canon for the Narrator): ',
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
   * @param {{entries: ReadonlyArray<object>, haystackText?: string, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number}} options
   * @param {{includeUnmatchedIndex: boolean, includeSecrets: boolean}} selectionFlags
   * @returns {Readonly<{text: string, tokens: number, matchedIds: ReadonlyArray<string>, alwaysIds: ReadonlyArray<string>, indexedTerms?: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static #select(options, { includeUnmatchedIndex, includeSecrets }) {
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError('GlossaryMatcher options must be a plain object.');
    }
    const {
      entries,
      haystackText = GlossaryMatcher.Settings.EmptyText,
      budget,
      usedTokens = 0,
    } = options;

    if (!Array.isArray(entries)) {
      throw new TypeError('entries must be an array.');
    }
    if (typeof haystackText !== 'string') {
      throw new TypeError('haystackText must be a string.');
    }
    RequestBudget.validateUsage(budget, usedTokens);

    const settings = GlossaryMatcher.Settings;
    const normalizedEntries = [];
    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index];
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
        throw new TypeError('Each glossary entry must be an object.');
      }
      if (typeof entry.id !== 'string' || entry.id.trim().length === 0) {
        throw new RangeError('Each glossary entry must have a non-empty string id.');
      }
      if (typeof entry.term !== 'string' || entry.term.trim().length === 0) {
        throw new RangeError('Each glossary entry must have a non-empty string term.');
      }
      if (typeof entry.definition !== 'string' || entry.definition.trim().length === 0) {
        throw new RangeError('Each glossary entry must have a non-empty string definition.');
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
      const rawSecretNotes = entry.secretNotes === undefined ? settings.EmptyText : entry.secretNotes;
      if (typeof rawSecretNotes !== 'string') {
        throw new TypeError('Glossary entry secretNotes must be a string.');
      }
      const trimmedSecretNotes = rawSecretNotes.trim();
      const aliases = entry.aliases.map((alias) => {
        if (typeof alias !== 'string') {
          throw new TypeError('Glossary alias must be a string.');
        }
        return alias.trim();
      }).filter((alias) => alias.length > 0);

      const trimmedTerm = entry.term.trim();
      const trimmedDefinition = entry.definition.trim();
      const aliasesSuffix = aliases.length > 0
        ? `${settings.AliasesPrefix}${aliases.join(settings.CommaSeparator)}${settings.AliasesSuffix}`
        : settings.EmptyText;
      const categoryBadge = `${settings.CategoryOpen}${categoryLabel}${settings.CategoryClose}`;
      const header = `${settings.HeadingPrefix}${categoryBadge}${trimmedTerm}${aliasesSuffix}`;
      const body = `${header}${settings.LineSeparator}${trimmedDefinition}`;
      const block = includeSecrets && trimmedSecretNotes.length > 0
        ? `${body}${settings.BlockSeparator}${settings.SecretPrefix}${trimmedSecretNotes}`
        : body;
      normalizedEntries.push({
        id: entry.id,
        term: trimmedTerm,
        indexLabel: `${categoryBadge}${trimmedTerm}`,
        aliases,
        alwaysActive: entry.alwaysActive,
        position: entry.position,
        inputIndex: index,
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

    const alwaysEntries = normalizedEntries.filter((entry) => entry.alwaysActive).sort(sortByPosition);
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
    for (const entry of alwaysEntries) {
      const candidateBlock = wrapBlocks([...acceptedBlocks, entry.block]);
      if (fitsWithinCap(candidateBlock)) {
        acceptedBlocks.push(entry.block);
        alwaysIds.push(entry.id);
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
    return GlossaryMatcher.#select(options, { includeUnmatchedIndex: true, includeSecrets: true });
  }

  /**
   * @param {{entries: ReadonlyArray<object>, haystackText?: string, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number}} [options]
   * @returns {Readonly<{text: string, tokens: number, matchedIds: ReadonlyArray<string>, alwaysIds: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static selectForNarrator(options = {}) {
    return GlossaryMatcher.#select(options, { includeUnmatchedIndex: false, includeSecrets: true });
  }

  /**
   * @param {{entries: ReadonlyArray<object>, haystackText?: string, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number}} [options]
   * @returns {Readonly<{text: string, tokens: number, matchedIds: ReadonlyArray<string>, alwaysIds: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static selectForCharacter(options = {}) {
    return GlossaryMatcher.#select(options, { includeUnmatchedIndex: false, includeSecrets: false });
  }

  static {
    Object.freeze(this);
  }
}
