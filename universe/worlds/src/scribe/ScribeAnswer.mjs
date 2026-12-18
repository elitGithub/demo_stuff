import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { WorldTemplate } from '../store/WorldTemplate.mjs';
import { ItemStatus } from '../store/enums/ItemStatus.mjs';
import { PactStatus } from '../store/enums/PactStatus.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeText } from './ScribeText.mjs';

export const ScribeAnswer = Object.freeze({
  Reason: Object.freeze({
    Shape: 'Shape',
    Category: 'Category',
    Citation: 'Citation',
    Name: 'Name',
  }),

  Type: Object.freeze({
    Subject: 'Subject',
    Alias: 'Alias',
    Fact: 'Fact',
    Change: 'Change',
    Refine: 'Refine',
    End: 'End',
    Conceal: 'Conceal',
    Told: 'Told',
    Scene: 'Scene',
    Night: 'Night',
    ThreadOpen: 'ThreadOpen',
    ThreadClose: 'ThreadClose',
    Question: 'Question',
    Contradiction: 'Contradiction',
    ItemAdd: 'ItemAdd',
    ItemMove: 'ItemMove',
    ItemSplit: 'ItemSplit',
    ItemUpdate: 'ItemUpdate',
    ItemRemove: 'ItemRemove',
    ItemReveal: 'ItemReveal',
    ItemConceal: 'ItemConceal',
    RelationSet: 'RelationSet',
    RelationReveal: 'RelationReveal',
    RelationConceal: 'RelationConceal',
    PactAdd: 'PactAdd',
    PactUpdate: 'PactUpdate',
    PactEnd: 'PactEnd',
    PactReveal: 'PactReveal',
    PactConceal: 'PactConceal',
  }),

  StructuredTypes: Object.freeze([
    'ItemAdd',
    'ItemMove',
    'ItemSplit',
    'ItemUpdate',
    'ItemRemove',
    'ItemReveal',
    'ItemConceal',
    'RelationSet',
    'RelationReveal',
    'RelationConceal',
    'PactAdd',
    'PactUpdate',
    'PactEnd',
    'PactReveal',
    'PactConceal',
  ]),

  Reach: Object.freeze({
    Public: 'Public',
    Private: 'Private',
  }),

  Scope: Object.freeze({
    Public: 'public',
    Domain: 'domain',
    Scene: 'scene',
    Hidden: 'hidden',
  }),

  Blocks: Object.freeze([
    'SUBJECTS',
    'NAMES',
    'FACTS',
    'CHANGES',
    'TOLD',
    'SCENES',
    'NIGHTS',
    'THREADS',
    'QUESTIONS',
    'CONTRADICTIONS',
    'ITEMS',
    'RELATIONS',
    'PACTS',
  ]),

  Settings: Object.freeze({
    Preamble: 'PREAMBLE',
    Unknown: 'UNKNOWN',
    Subjects: 'SUBJECTS',
    Names: 'NAMES',
    Facts: 'FACTS',
    Changes: 'CHANGES',
    Told: 'TOLD',
    Nights: 'NIGHTS',
    Threads: 'THREADS',
    Questions: 'QUESTIONS',
    Items: 'ITEMS',
    Relations: 'RELATIONS',
    Pacts: 'PACTS',
    StructuredBlocks: Object.freeze(['ITEMS', 'RELATIONS', 'PACTS']),
    Nothing: '',
    Pipe: '|',
    Joiner: ' | ',
    Comma: ',',
    Colon: ':',
    OpenBracket: '(',
    CloseBracket: ')',
    FromWord: 'from',
    EndedWord: 'ended',
    FullerWord: 'fuller',
    ConcealedWord: 'CONCEALED:',
    NarratorName: 'narrator',
    HiddenWord: 'hidden',
    SceneWord: 'scene',
    PublicWord: 'public',
    PlacePrefix: 'place:',
    StoragePrefix: 'storage:',
    BranchSeparator: ';;',
    BranchPairSeparator: '::',
    StringType: 'string',
    ItemActions: Object.freeze({
      Add: 'ADD',
      Move: 'MOVE',
      Split: 'SPLIT',
      Update: 'UPDATE',
      Remove: 'REMOVE',
      Reveal: 'REVEAL',
      Conceal: 'CONCEAL',
    }),
    RelationActions: Object.freeze({
      Set: 'SET',
      Reveal: 'REVEAL',
      Conceal: 'CONCEAL',
    }),
    PactActions: Object.freeze({
      Add: 'ADD',
      Update: 'UPDATE',
      End: 'END',
      Reveal: 'REVEAL',
      Conceal: 'CONCEAL',
    }),
    RemovedItemStatuses: Object.freeze([ItemStatus.Consumed, ItemStatus.Destroyed, ItemStatus.Lost]),
    EndedPactStatuses: Object.freeze([PactStatus.Fulfilled, PactStatus.Broken, PactStatus.Ended]),
    AllowedParseStoryOptionKeys: Object.freeze(['forbidCategories']),
    ParseStoryMessages: Object.freeze({
      TextType: 'text must be a string.',
      OptionsType: 'parseStory options must be a plain object.',
      OptionsSymbols: 'parseStory options must not have symbol keys.',
      UnknownOptionKeyPrefix: 'Unsupported parseStory option key: ',
      ForbidCategoriesType: 'forbidCategories must be null, undefined, an array of strings, or a Set of strings.',
    }),
    DomainFieldLabel: 'fact.domains',
    DomainSeparator: ',',
    ErrorKey: 'error',
    LabelEdges: '*_`',
    LabelStart: '*_`-–—+•·> ',
    MarkerWrappers: '*_`])',
    MarkerLeaders: ' :|-–—.;*_`])"',
    MarkerTrailers: '*_`"',
    BoldInner: '$1',
    NotFound: -1,
    MinPosition: 1,
    MaxLabel: 60,
    Attributions: Object.freeze(['witnessed', 'claimed', 'inferred', 'promised', 'ruled']),
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    SecondField: 1,
    ThirdField: 2,
    StatementStart: 3,
    SummaryStart: 5,
    Last: -1,
    SubjectFields: 2,
    NameFields: 3,
    FactFields: 3,
    MinFactFieldsWithTrailingHidden: 4,
    MinStructuredFields: 3,
    MinStructuredFieldsWithTrailingHidden: 4,
    SplitBranchCoreFields: 4,
    ChangeFields: 5,
    MinChangeTrailingFields: 4,
    ToldFields: 4,
    MinToldTrailingFields: 3,
    MinNameTrailingFields: 2,
    SceneFields: 6,
    NightFields: 2,
    ThreadFields: 3,
    CloseOnlyFields: 2,
    QuestionFields: 2,
    ContradictionFields: 3,

    /**
     * @returns {RegExp}
     */
    get LineBreak() {
      return /\r\n|\n|\r/;
    },

    /**
     * @returns {RegExp}
     */
    get FormatCharacter() {
      return /\p{Cf}/gu;
    },

    /**
     * @returns {RegExp}
     */
    get ListMarkers() {
      return /^(?:(?:[-*+•>]|\d+[.)]) )+/;
    },

    /**
     * @returns {RegExp}
     */
    get Bold() {
      return /^\*\*([\s\S]*)\*\*$/;
    },

    /**
     * @returns {RegExp}
     */
    get Fence() {
      return /^```\w*$/;
    },

    /**
     * @returns {RegExp}
     */
    get NoneLine() {
      return /^(?:none|\(none|no new|nothing)(?!\p{L})/iu;
    },

    /**
     * @returns {RegExp}
     */
    get HashDigit() {
      return /#\d/;
    },

    /**
     * @returns {RegExp}
     */
    get LeadingHashDigit() {
      return /^(?:#|\[#|\(#)\d/;
    },

    /**
     * @returns {RegExp}
     */
    get NonAlphanumerics() {
      return /[^\p{L}\p{N}]/gu;
    },

    /**
     * @returns {RegExp}
     */
    get Bracketed() {
      return /^\[([\s\S]*)\]$/;
    },

    /**
     * @returns {RegExp}
     */
    get Parenthesized() {
      return /^\(([\s\S]*)\)$/;
    },

    /**
     * @returns {RegExp}
     */
    get TrailingParenthesizedCitation() {
      return /^([\s\S]+?)\s*(\([^()]+\))$/;
    },

    /**
     * @returns {RegExp}
     */
    get DomainPrefixPattern() {
      return /^domains?\s*:\s*([\s\S]*)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get TrailingParenthesizedCitationScope() {
      return /^([\s\S]+?)\s*(\([^()]+\))\s+(hidden|scene|domains?\s*:[\s\S]+)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get CitationSeparator() {
      return /,\s*and\b|,|\band\b/i;
    },

    /**
     * @returns {RegExp}
     */
    get CitationItem() {
      return /^#(\d+)(?:\s*[-‐–—−]\s*#?(\d+))?$/;
    },

    /**
     * @returns {RegExp}
     */
    get HasContent() {
      return /[\p{L}\p{N}]/u;
    },

    /**
     * @returns {RegExp}
     */
    get FactId() {
      return /^F\d+$/i;
    },

    /**
     * @returns {RegExp}
     */
    get FactIdPrefix() {
      return /^(?:F\d+\s+)+/i;
    },

    /**
     * @returns {RegExp}
     */
    get ParenthesizedSubject() {
      return /^([\s\S]+?)\s*\((character|group|place|item|world)\)\s*$/i;
    },

    /**
     * @returns {RegExp}
     */
    get MarkerWord() {
      return /^[^\p{L}\p{N}]*(\p{L}+)(?![\p{L}\p{N}])/u;
    },

    /**
     * @returns {RegExp}
     */
    get GluedHeader() {
      return /^[^\p{L}]*(\p{L}+)(?![\p{L}\p{N}])/u;
    },

    /**
     * @returns {RegExp}
     */
    get EntrySplitters() {
      return /\band\b|[&;]/i;
    },

    /**
     * @returns {RegExp}
     */
    get UnmarkedBound() {
      return /\(\s*(?:from|until)\b[^()\d]*\d[^()]*\)/i;
    },

    /**
     * @returns {RegExp}
     */
    get DayField() {
      return /^day\s+(\d+)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get PresentField() {
      return /^present:([\s\S]*)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get EmptyAttendance() {
      return /^(?:|none|nobody|noone)$/;
    },

    /**
     * @returns {RegExp}
     */
    get BoundBoth() {
      return /\(\s*from\s+#(\d+)(?:\s*,)?\s*until\s+#(\d+)\s*\)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get BoundOne() {
      return /\(\s*(from|until)\s+#(\d+)\s*\)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get OpenThread() {
      return /^open$/i;
    },

    /**
     * @returns {RegExp}
     */
    get CloseThread() {
      return /^close\s+(T\d+)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get QuotedCitation() {
      return /^([^\s"“”]*)\s*["“”]([\s\S]*)["“”]$/u;
    },

    /**
     * @returns {RegExp}
     */
    get CitedNumber() {
      return /^#(\d+)$/;
    },

    /**
     * @returns {RegExp}
     */
    get EntryId() {
      return /^(?:#\d+\s+)?["'“”‘’]?([FT]\d+)\.?["'“”‘’]?\.?(?:\s*\(\s*#\d+\s*\))?$/i;
    },

    /**
     * @returns {RegExp}
     */
    get ItemCode() {
      return /^I([1-9]\d*)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get RelationCode() {
      return /^R([1-9]\d*)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get PactCode() {
      return /^P([1-9]\d*)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get HolderPrefix() {
      return /^holder\s*:\s*([\s\S]+)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get RemainingPrefix() {
      return /^remaining\s*:\s*([\s\S]*)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get IntoPrefix() {
      return /^into\s*:\s*([\s\S]+)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get StatusPrefix() {
      return /^status\s*:\s*([\s\S]+)$/i;
    },

    /**
     * @returns {RegExp}
     */
    get SplitFallbackSeparator() {
      return /;\s*(?=[^;]*::)/;
    },
  }),

  /**
   * @param {string} digits
   * @returns {number | null}
   */
  positiveInteger(digits) {
    const number = Number(digits);
    if (!Number.isSafeInteger(number) || number < ScribeAnswer.Settings.MinPosition) {
      return null;
    }
    return number;
  },

  /**
   * @param {string} raw
   * @returns {string | null}
   */
  unwrapCitationWrapper(raw) {
    const settings = ScribeAnswer.Settings;
    const match = raw.match(settings.Bracketed) ?? raw.match(settings.Parenthesized);
    return match === null ? null : match[settings.One];
  },

  /**
   * @param {string} raw
   * @returns {string}
   */
  cleanLine(raw) {
    const settings = ScribeAnswer.Settings;
    return raw
      .replace(settings.FormatCharacter, settings.Nothing)
      .trim()
      .replace(settings.ListMarkers, settings.Nothing)
      .replace(settings.Bold, settings.BoldInner)
      .replace(settings.ListMarkers, settings.Nothing)
      .trim();
  },

  /**
   * @param {string} field
   * @returns {Readonly<{scope: string, domains: readonly string[]}> | Readonly<{error: string}> | null}
   */
  parseScopeField(field) {
    const settings = ScribeAnswer.Settings;
    const bareField = ScribeAnswer.bare(field);
    if (bareField === settings.HiddenWord) {
      return Object.freeze({ scope: ScribeAnswer.Scope.Hidden, domains: Object.freeze([]) });
    }
    if (bareField === settings.SceneWord) {
      return Object.freeze({ scope: ScribeAnswer.Scope.Scene, domains: Object.freeze([]) });
    }
    const domainMatch = settings.DomainPrefixPattern.exec(field.trim());
    if (domainMatch === null) {
      return null;
    }
    const rawParts = domainMatch[settings.One].split(settings.DomainSeparator);
    let normalized;
    try {
      normalized = WorldTemplate.normalizeKnowledgeDomains(rawParts, settings.DomainFieldLabel);
    } catch {
      return Object.freeze({ error: ScribeAnswer.Reason.Shape });
    }
    if (normalized.length === settings.Zero) {
      return Object.freeze({ error: ScribeAnswer.Reason.Shape });
    }
    return Object.freeze({
      scope: ScribeAnswer.Scope.Domain,
      domains: Object.freeze([...normalized].sort()),
    });
  },

  /**
   * @param {string} field
   * @returns {boolean}
   */
  isValidScopeField(field) {
    const parsed = ScribeAnswer.parseScopeField(field);
    return parsed !== null && !Object.hasOwn(parsed, ScribeAnswer.Settings.ErrorKey);
  },

  /**
   * @param {string} value
   * @param {{allowTrailingScope?: boolean}} [options]
   * @returns {Readonly<{prefix: string, citation: string, trailingScope: string | null}> | null}
   */
  extractTrailingCitation(value, { allowTrailingScope = false } = {}) {
    const settings = ScribeAnswer.Settings;
    const match = value.match(settings.TrailingParenthesizedCitation);
    if (match !== null) {
      const prefix = match[settings.One].trim();
      const citation = match[settings.Two];
      if (prefix.length > settings.Zero && ScribeAnswer.citation(citation) !== null) {
        return Object.freeze({ prefix, citation, trailingScope: null });
      }
    }
    if (allowTrailingScope) {
      const scopeMatch = value.match(settings.TrailingParenthesizedCitationScope);
      if (scopeMatch !== null) {
        const prefix = scopeMatch[settings.One].trim();
        const citation = scopeMatch[settings.Two];
        const scopeText = scopeMatch[settings.Three].trim();
        if (
          prefix.length > settings.Zero &&
          ScribeAnswer.citation(citation) !== null &&
          ScribeAnswer.isValidScopeField(scopeText)
        ) {
          return Object.freeze({ prefix, citation, trailingScope: scopeText });
        }
      }
    }
    return null;
  },

  /**
   * @param {string} block
   * @param {string} line
   * @returns {Array<string> | null}
   */
  extractFields(block, line) {
    const settings = ScribeAnswer.Settings;
    if (line.includes(settings.Pipe)) {
      const fields = line.split(settings.Pipe).map((field) => field.trim());
      if (block === settings.Facts && fields.length >= settings.FactFields) {
        const lastField = fields.at(settings.Last);
        if (ScribeAnswer.citation(lastField) === null) {
          const directMatch = ScribeAnswer.extractTrailingCitation(lastField);
          if (directMatch !== null) {
            return [...fields.slice(settings.Zero, settings.Last), directMatch.prefix, directMatch.citation];
          }
          const gluedScopeMatch = ScribeAnswer.extractTrailingCitation(lastField, { allowTrailingScope: true });
          if (gluedScopeMatch !== null && gluedScopeMatch.trailingScope !== null) {
            return [
              ...fields.slice(settings.Zero, settings.Last),
              gluedScopeMatch.prefix,
              gluedScopeMatch.citation,
              gluedScopeMatch.trailingScope,
            ];
          }
          if (
            fields.length >= settings.MinFactFieldsWithTrailingHidden &&
            ScribeAnswer.isValidScopeField(lastField)
          ) {
            const target = fields.at(settings.Last - settings.One);
            if (ScribeAnswer.citation(target) === null) {
              const targetMatch = ScribeAnswer.extractTrailingCitation(target);
              if (targetMatch !== null) {
                return [
                  ...fields.slice(settings.Zero, settings.Last - settings.One),
                  targetMatch.prefix,
                  targetMatch.citation,
                  lastField,
                ];
              }
            }
          }
        }
        return fields;
      }
      if (settings.StructuredBlocks.includes(block) && fields.length >= settings.MinStructuredFields) {
        const lastField = fields.at(settings.Last);
        if (ScribeAnswer.citation(lastField) === null) {
          const directMatch = ScribeAnswer.extractTrailingCitation(lastField);
          if (directMatch !== null) {
            return [...fields.slice(settings.Zero, settings.Last), directMatch.prefix, directMatch.citation];
          }
          const gluedHiddenMatch = ScribeAnswer.extractTrailingCitation(lastField, { allowTrailingScope: true });
          if (
            gluedHiddenMatch !== null &&
            gluedHiddenMatch.trailingScope !== null &&
            ScribeAnswer.bare(gluedHiddenMatch.trailingScope) === settings.HiddenWord
          ) {
            return [
              ...fields.slice(settings.Zero, settings.Last),
              gluedHiddenMatch.prefix,
              gluedHiddenMatch.citation,
              gluedHiddenMatch.trailingScope,
            ];
          }
          if (
            fields.length >= settings.MinStructuredFieldsWithTrailingHidden &&
            ScribeAnswer.bare(lastField) === settings.HiddenWord
          ) {
            const target = fields.at(settings.Last - settings.One);
            if (ScribeAnswer.citation(target) === null) {
              const targetMatch = ScribeAnswer.extractTrailingCitation(target);
              if (targetMatch !== null) {
                return [
                  ...fields.slice(settings.Zero, settings.Last - settings.One),
                  targetMatch.prefix,
                  targetMatch.citation,
                  lastField,
                ];
              }
            }
          }
        }
        return fields;
      }
      const fixedArityTrailing =
        (block === settings.Names && fields.length === settings.MinNameTrailingFields) ||
        (block === settings.Told && fields.length === settings.MinToldTrailingFields);
      const minArityTrailing =
        (block === settings.Changes && fields.length >= settings.MinChangeTrailingFields) ||
        (block === settings.Threads && fields.length >= settings.CloseOnlyFields) ||
        (block === settings.Questions && fields.length >= settings.QuestionFields);
      if ((fixedArityTrailing || minArityTrailing) && ScribeAnswer.citation(fields.at(settings.Last)) === null) {
        const match = ScribeAnswer.extractTrailingCitation(fields.at(settings.Last));
        if (match !== null) {
          return [...fields.slice(settings.Zero, settings.Last), match.prefix, match.citation];
        }
      }
      return fields;
    }
    if (block === settings.Nights) {
      const colon = line.indexOf(settings.Colon);
      const lead = line.slice(settings.Zero, colon);
      const cited = colon === settings.NotFound ? null : ScribeAnswer.citation(lead);
      if (cited !== null && cited.count === settings.One && lead === lead.trim()) {
        return [lead, line.slice(colon + settings.One).trim()];
      }
      return null;
    }
    if (block === settings.Subjects) {
      const parenMatch = settings.ParenthesizedSubject.exec(line);
      if (parenMatch !== null) {
        return [parenMatch[settings.One].trim(), parenMatch[settings.Two].trim()];
      }
      return null;
    }
    if (block === settings.Questions) {
      const match = ScribeAnswer.extractTrailingCitation(line);
      if (match !== null) {
        return [match.prefix, match.citation];
      }
      return null;
    }
    if (block === settings.Threads) {
      const match = ScribeAnswer.extractTrailingCitation(line);
      if (match !== null && settings.CloseThread.test(match.prefix)) {
        return [match.prefix, match.citation];
      }
      return null;
    }
    return null;
  },

  /**
   * @param {string} field
   * @returns {Readonly<{first: number, last: number, count: number}> | null}
   */
  citation(field) {
    const settings = ScribeAnswer.Settings;
    const wrapped = ScribeAnswer.unwrapCitationWrapper(field);
    const attempts = wrapped === null ? [[field, true]] : [[field, true], [wrapped, false]];
    for (const [body, itemBrackets] of attempts) {
      const items = body.split(settings.CitationSeparator);
      let head = null;
      let valid = true;
      for (const item of items) {
        const trimmed = item.trim();
        const own = itemBrackets ? ScribeAnswer.unwrapCitationWrapper(trimmed) : null;
        const match = (own === null ? trimmed : own.trim()).match(settings.CitationItem);
        if (match === null) {
          valid = false;
          break;
        }
        const first = ScribeAnswer.positiveInteger(match[settings.One]);
        const last = match[settings.Two] === undefined ? first : ScribeAnswer.positiveInteger(match[settings.Two]);
        if (first === null || last === null || last < first) {
          valid = false;
          break;
        }
        if (head === null) {
          head = { first, last };
        }
      }
      if (valid) {
        return Object.freeze({ first: head.first, last: head.last, count: items.length });
      }
    }
    return null;
  },

  /**
   * @param {string} text
   * @returns {string}
   */
  bare(text) {
    return text.replace(ScribeAnswer.Settings.NonAlphanumerics, ScribeAnswer.Settings.Nothing).toLowerCase();
  },

  /**
   * @param {string} raw
   * @returns {string | null}
   */
  label(raw) {
    const settings = ScribeAnswer.Settings;
    const trimmed = raw.trim();
    let start = 0;
    let end = trimmed.length;
    while (start < end && settings.LabelStart.includes(trimmed[start])) {
      start += 1;
    }
    while (end > start && settings.LabelEdges.includes(trimmed[end - 1])) {
      end -= 1;
    }
    let label = trimmed.slice(start, end).trim();
    if (settings.FactId.test(label)) {
      return null;
    }
    label = label.replace(settings.FactIdPrefix, settings.Nothing).trim();
    if (label.length === settings.Zero || label.length > settings.MaxLabel || settings.FactId.test(label)) {
      return null;
    }
    const name = ScribeText.normaliseName(label);
    if (!settings.HasContent.test(name) || name === settings.NarratorName) {
      return null;
    }
    return label;
  },

  /**
   * @param {Array<string>} fields
   * @param {{rejectScopeMarkers?: boolean}} [options]
   * @returns {string | null}
   */
  text(fields, { rejectScopeMarkers = false } = {}) {
    const settings = ScribeAnswer.Settings;
    const unusable = fields.some((field, index) => {
      return (
        !settings.HasContent.test(field) ||
        ScribeAnswer.bare(field) === settings.HiddenWord ||
        (rejectScopeMarkers && ScribeAnswer.parseScopeField(field) !== null) ||
        (index > settings.Zero && settings.LeadingHashDigit.test(field))
      );
    });
    if (fields.length === settings.Zero || unusable) {
      return null;
    }
    return fields.join(settings.Joiner);
  },

  /**
   * @param {Array<string>} fields
   * @param {boolean} allowHidden
   * @returns {Readonly<{core: Array<string>, citationField: string | undefined, hidden: boolean}> | string}
   */
  extractStructuredTail(fields, allowHidden) {
    const settings = ScribeAnswer.Settings;
    const hiddenAfter =
      allowHidden &&
      fields.length > settings.Zero &&
      ScribeAnswer.bare(fields.at(settings.Last)) === settings.HiddenWord;
    const withoutTail = hiddenAfter ? fields.slice(settings.Zero, settings.Last) : fields;
    if (withoutTail.length === settings.Zero) {
      return ScribeAnswer.Reason.Shape;
    }
    const citationField = withoutTail.at(settings.Last);
    const body = withoutTail.slice(settings.Zero, settings.Last);
    const hiddenBefore =
      allowHidden &&
      body.length > settings.Zero &&
      ScribeAnswer.bare(body.at(settings.Last)) === settings.HiddenWord;
    if (hiddenBefore && hiddenAfter) {
      return ScribeAnswer.Reason.Shape;
    }
    const core = hiddenBefore ? body.slice(settings.Zero, settings.Last) : body;
    return Object.freeze({
      core,
      citationField,
      hidden: hiddenBefore || hiddenAfter,
    });
  },

  /**
   * @param {string} rawHolder
   * @returns {Readonly<{holder: string | null, reason: string | null}>}
   */
  parseHolderValue(rawHolder) {
    const settings = ScribeAnswer.Settings;
    const reasons = ScribeAnswer.Reason;
    const trimmed = rawHolder.trim();
    if (
      trimmed.length === settings.Zero ||
      !settings.HasContent.test(trimmed) ||
      ScribeAnswer.bare(trimmed) === settings.HiddenWord
    ) {
      return Object.freeze({ holder: null, reason: reasons.Shape });
    }
    const lowered = trimmed.toLowerCase();
    if (lowered.startsWith(settings.PlacePrefix)) {
      const placeName = trimmed.slice(settings.PlacePrefix.length).trim();
      if (!settings.HasContent.test(placeName)) {
        return Object.freeze({ holder: null, reason: reasons.Shape });
      }
      return Object.freeze({ holder: `${settings.PlacePrefix}${placeName}`, reason: null });
    }
    if (lowered.startsWith(settings.StoragePrefix)) {
      const remainder = trimmed.slice(settings.StoragePrefix.length).trim();
      const separatorIndex = remainder.indexOf(settings.Colon);
      if (separatorIndex <= settings.Zero) {
        return Object.freeze({ holder: null, reason: reasons.Shape });
      }
      const ownerPart = remainder.slice(settings.Zero, separatorIndex).trim();
      const containerPart = remainder.slice(separatorIndex + settings.One).trim();
      const validatedOwner = ScribeAnswer.label(ownerPart);
      if (validatedOwner === null) {
        return Object.freeze({ holder: null, reason: reasons.Name });
      }
      if (!settings.HasContent.test(containerPart)) {
        return Object.freeze({ holder: null, reason: reasons.Shape });
      }
      return Object.freeze({
        holder: `${settings.StoragePrefix}${validatedOwner}${settings.Colon}${containerPart}`,
        reason: null,
      });
    }
    const label = ScribeAnswer.label(trimmed);
    if (label === null) {
      return Object.freeze({ holder: null, reason: reasons.Name });
    }
    return Object.freeze({ holder: label, reason: null });
  },

  /**
   * @param {string} rawTarget
   * @returns {string | null}
   */
  parseRevealTarget(rawTarget) {
    const settings = ScribeAnswer.Settings;
    if (ScribeAnswer.bare(rawTarget) === settings.PublicWord) {
      return settings.PublicWord;
    }
    return ScribeAnswer.label(rawTarget);
  },

  Readers: Object.freeze({
    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    SUBJECTS(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      if (fields.length !== settings.SubjectFields) {
        return reasons.Shape;
      }
      const [labelField, kindField] = fields;
      const kind = Object.values(ScribeCategory.SubjectKinds).find((value) => value === kindField.toLowerCase());
      if (kind === undefined) {
        return reasons.Shape;
      }
      const label = ScribeAnswer.label(labelField);
      if (label === null) {
        return reasons.Name;
      }
      return Object.freeze({ type: ScribeAnswer.Type.Subject, label, kind });
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    NAMES(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      if (fields.length !== settings.NameFields) {
        return reasons.Shape;
      }
      const [nameField, labelField, citationField] = fields;
      const name = ScribeAnswer.label(nameField);
      const label = ScribeAnswer.label(labelField);
      if (name === null || label === null) {
        return reasons.Name;
      }
      const cited = ScribeAnswer.citation(citationField);
      if (cited === null) {
        return reasons.Citation;
      }
      return Object.freeze({ type: ScribeAnswer.Type.Alias, name, label, position: cited.first });
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    FACTS(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      const scopes = ScribeAnswer.Scope;
      const tailParsed = fields.length > settings.Zero ? ScribeAnswer.parseScopeField(fields.at(settings.Last)) : null;
      if (tailParsed !== null && Object.hasOwn(tailParsed, settings.ErrorKey)) {
        return reasons.Shape;
      }
      const scopeAfter = tailParsed;
      const withoutTail = scopeAfter !== null ? fields.slice(settings.Zero, settings.Last) : fields;
      const citationField = withoutTail.at(settings.Last);
      const body = withoutTail.slice(settings.Zero, settings.Last);
      const preParsed = body.length > settings.Zero ? ScribeAnswer.parseScopeField(body.at(settings.Last)) : null;
      if (preParsed !== null && Object.hasOwn(preParsed, settings.ErrorKey)) {
        return reasons.Shape;
      }
      if (preParsed !== null && scopeAfter !== null) {
        return reasons.Shape;
      }
      const scopeBefore = preParsed;
      const core = scopeBefore !== null ? body.slice(settings.Zero, settings.Last) : body;
      if (core.length < settings.FactFields) {
        return reasons.Shape;
      }
      const [labelField, categoryField] = core;
      const text = ScribeAnswer.text(core.slice(settings.ThirdField), { rejectScopeMarkers: true });
      if (text === null) {
        return reasons.Shape;
      }
      const label = ScribeAnswer.label(labelField);
      if (label === null) {
        return reasons.Name;
      }
      const parsed = ScribeCategory.parse(categoryField);
      if (parsed === null) {
        return reasons.Category;
      }
      const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
      if (cited === null) {
        return reasons.Citation;
      }
      const effective = scopeBefore ?? scopeAfter ?? Object.freeze({ scope: scopes.Public, domains: Object.freeze([]) });
      return Object.freeze({
        type: ScribeAnswer.Type.Fact,
        label,
        category: parsed.category,
        target: parsed.target,
        text,
        position: cited.first,
        hidden: effective.scope === scopes.Hidden,
        scope: effective.scope,
        domains: effective.domains,
      });
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    CHANGES(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      const types = ScribeAnswer.Type;
      if (fields.length < settings.ChangeFields || !settings.FactId.test(fields[0])) {
        return reasons.Shape;
      }
      const statement = ScribeAnswer.text(fields.slice(settings.StatementStart, settings.Last));
      if (statement === null) {
        return reasons.Shape;
      }
      const word = statement.match(settings.MarkerWord);
      const lower = word === null ? settings.Nothing : word[1].toLowerCase();
      const concealedWord = ScribeAnswer.bare(settings.ConcealedWord);
      const marked =
        lower === settings.EndedWord ||
        lower === settings.FullerWord ||
        lower === concealedWord;
      let hasMarker = false;
      if (marked) {
        let after = word[0].length;
        while (after < statement.length && settings.MarkerWrappers.includes(statement[after])) {
          after += 1;
        }
        hasMarker = word[1] === word[1].toUpperCase() || statement[after] === settings.Colon;
        if (!hasMarker) {
          return reasons.Shape;
        }
      }
      let rest = settings.Nothing;
      if (hasMarker) {
        let start = word[0].length;
        let end = statement.length;
        while (start < end && settings.MarkerLeaders.includes(statement[start])) {
          start += 1;
        }
        while (end > start && settings.MarkerTrailers.includes(statement[end - 1])) {
          end -= 1;
        }
        rest = statement.slice(start, end).trim();
        const hollow = rest !== settings.Nothing && !settings.HasContent.test(rest);
        if (
          hollow ||
          ((lower === settings.FullerWord || lower === concealedWord) && rest === settings.Nothing)
        ) {
          return reasons.Shape;
        }
      }
      const label = ScribeAnswer.label(fields[settings.SecondField]);
      if (label === null) {
        return reasons.Name;
      }
      const parsed = ScribeCategory.parse(fields[settings.ThirdField]);
      if (parsed === null) {
        return reasons.Category;
      }
      const cited = ScribeAnswer.citation(fields.at(settings.Last));
      if (cited === null) {
        return reasons.Citation;
      }
      const named = {
        fact: fields[0].toUpperCase(),
        label,
        category: parsed.category,
        target: parsed.target,
      };
      if (hasMarker && lower === settings.EndedWord) {
        return Object.freeze({ type: types.End, ...named, reason: rest, position: cited.first });
      }
      if (hasMarker && lower === concealedWord) {
        return Object.freeze({ type: types.Conceal, ...named, text: rest, position: cited.first });
      }
      if (hasMarker) {
        return Object.freeze({ type: types.Refine, ...named, text: rest, position: cited.first });
      }
      return Object.freeze({ type: types.Change, ...named, text: statement, position: cited.first });
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    TOLD(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      if (fields.length !== settings.ToldFields || !settings.FactId.test(fields[0])) {
        return reasons.Shape;
      }
      const [fact, ownerField, labelField, citationField] = fields;
      const owner = ScribeAnswer.label(ownerField);
      const label = ScribeAnswer.label(labelField);
      if (owner === null || label === null) {
        return reasons.Name;
      }
      const cited = ScribeAnswer.citation(citationField);
      if (cited === null) {
        return reasons.Citation;
      }
      return Object.freeze({
        type: ScribeAnswer.Type.Told,
        fact: fact.toUpperCase(),
        owner,
        label,
        position: cited.first,
      });
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    SCENES(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      if (fields.length < settings.SceneFields) {
        return reasons.Shape;
      }
      const [dayField, spanField, place, reachField, presentField] = fields;
      const dayMatch = dayField.match(settings.DayField);
      const day = dayMatch === null ? null : ScribeAnswer.positiveInteger(dayMatch[1]);
      const reach = Object.values(ScribeAnswer.Reach).find((value) => value.toLowerCase() === reachField.toLowerCase());
      const presentMatch = presentField.match(settings.PresentField);
      const summary = ScribeAnswer.text(fields.slice(settings.SummaryStart));
      if (
        day === null ||
        place === settings.Nothing ||
        reach === undefined ||
        presentMatch === null ||
        summary === null
      ) {
        return reasons.Shape;
      }
      const attendance = presentMatch[1].trim();
      const entries = [];
      if (!settings.EmptyAttendance.test(ScribeAnswer.bare(attendance))) {
        const pieces = [];
        let depth = 0;
        let piece = settings.Nothing;
        let outside = settings.Nothing;
        for (const character of attendance) {
          if (character === settings.OpenBracket) {
            depth += 1;
          } else if (character === settings.CloseBracket) {
            depth -= 1;
            if (depth < 0) {
              return reasons.Shape;
            }
          }
          if (character === settings.Comma && depth === 0) {
            pieces.push({ piece, outside });
            piece = settings.Nothing;
            outside = settings.Nothing;
          } else {
            piece += character;
            if (depth === 0 && character !== settings.CloseBracket) {
              outside += character;
            }
          }
        }
        if (depth !== 0) {
          return reasons.Shape;
        }
        pieces.push({ piece, outside });
        for (const entry of pieces) {
          let rest = entry.piece.trim();
          if (rest === settings.Nothing) {
            continue;
          }
          if (settings.EntrySplitters.test(entry.outside)) {
            return reasons.Shape;
          }
          let from = null;
          let until = null;
          let both = rest.match(settings.BoundBoth);
          let one = both === null ? rest.match(settings.BoundOne) : null;
          while (both !== null || one !== null) {
            let found = null;
            let newFrom = null;
            let newUntil = null;
            if (both !== null) {
              found = both;
              newFrom = ScribeAnswer.positiveInteger(both[1]);
              newUntil = ScribeAnswer.positiveInteger(both[2]);
              if (newFrom === null || newUntil === null) {
                return reasons.Shape;
              }
            } else {
              found = one;
              const bound = ScribeAnswer.positiveInteger(one[2]);
              if (bound === null) {
                return reasons.Shape;
              }
              newFrom = one[1].toLowerCase() === settings.FromWord ? bound : null;
              newUntil = newFrom === null ? bound : null;
            }
            if ((newFrom !== null && from !== null) || (newUntil !== null && until !== null)) {
              return reasons.Shape;
            }
            from = newFrom ?? from;
            until = newUntil ?? until;
            rest = rest.slice(0, found.index).trim();
            both = rest.match(settings.BoundBoth);
            one = both === null ? rest.match(settings.BoundOne) : null;
          }
          const backwards = from !== null && until !== null && from > until;
          if (backwards || settings.HashDigit.test(rest) || settings.UnmarkedBound.test(rest)) {
            return reasons.Shape;
          }
          entries.push({ rest, from, until });
        }
      }
      const present = [];
      for (const { rest, from, until } of entries) {
        const label = ScribeAnswer.label(rest);
        if (label === null) {
          return reasons.Name;
        }
        present.push(Object.freeze({ label, from, until }));
      }
      const cited = ScribeAnswer.citation(spanField);
      if (cited === null || cited.count !== 1) {
        return reasons.Citation;
      }
      return Object.freeze({
        type: ScribeAnswer.Type.Scene,
        day,
        first: cited.first,
        last: cited.last,
        place,
        reach,
        present: Object.freeze(present),
        summary,
      });
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    NIGHTS(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      if (fields.length < settings.NightFields) {
        return reasons.Shape;
      }
      const marker = ScribeAnswer.text(fields.slice(settings.SecondField));
      if (marker === null) {
        return reasons.Shape;
      }
      const cited = ScribeAnswer.citation(fields[0]);
      if (cited === null) {
        return reasons.Citation;
      }
      return Object.freeze({ type: ScribeAnswer.Type.Night, position: cited.first, marker });
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    THREADS(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      const opening = settings.OpenThread.test(fields[0]);
      const closing = fields[0].match(settings.CloseThread);
      const accountless = fields.length === settings.CloseOnlyFields && closing !== null;
      if (fields.length < settings.ThreadFields && !accountless) {
        return reasons.Shape;
      }
      const body = accountless
        ? settings.Nothing
        : ScribeAnswer.text(fields.slice(settings.SecondField, settings.Last));
      if ((!opening && closing === null) || body === null) {
        return reasons.Shape;
      }
      const cited = ScribeAnswer.citation(fields.at(settings.Last));
      if (cited === null) {
        return reasons.Citation;
      }
      if (opening) {
        return Object.freeze({ type: ScribeAnswer.Type.ThreadOpen, text: body, position: cited.first });
      }
      return Object.freeze({
        type: ScribeAnswer.Type.ThreadClose,
        thread: closing[1].toUpperCase(),
        how: body,
        position: cited.first,
      });
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    QUESTIONS(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      if (fields.length < settings.QuestionFields) {
        return reasons.Shape;
      }
      const text = ScribeAnswer.text(fields.slice(0, settings.Last));
      if (text === null) {
        return reasons.Shape;
      }
      const cited = ScribeAnswer.citation(fields.at(settings.Last));
      if (cited === null) {
        return reasons.Citation;
      }
      return Object.freeze({ type: ScribeAnswer.Type.Question, text, position: cited.first });
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    CONTRADICTIONS(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      if (fields.length !== settings.ContradictionFields) {
        return reasons.Shape;
      }
      const [saidField, beforeField, whyField] = fields;
      const saidMatch = saidField.match(settings.QuotedCitation);
      const named = beforeField.match(settings.EntryId);
      const entry = named === null ? null : named[1].toUpperCase();
      const beforeMatch = entry === null ? beforeField.match(settings.QuotedCitation) : null;
      const why = ScribeAnswer.text([whyField]);
      if (saidMatch === null || (entry === null && beforeMatch === null) || why === null) {
        return reasons.Shape;
      }
      const said = saidMatch[2].trim();
      const before = beforeMatch === null ? null : beforeMatch[2].trim();
      if (!settings.HasContent.test(said) || (before !== null && !settings.HasContent.test(before))) {
        return reasons.Shape;
      }
      const saidNumber = saidMatch[1].match(settings.CitedNumber);
      const position = saidNumber === null ? null : ScribeAnswer.positiveInteger(saidNumber[1]);
      if (position === null) {
        return reasons.Citation;
      }
      if (entry !== null) {
        return Object.freeze({
          type: ScribeAnswer.Type.Contradiction,
          position,
          said,
          earlier: null,
          before: null,
          entry,
          why,
        });
      }
      const beforeNumber = beforeMatch[1].match(settings.CitedNumber);
      const earlier = beforeNumber === null ? null : ScribeAnswer.positiveInteger(beforeNumber[1]);
      if (earlier === null || earlier >= position) {
        return reasons.Citation;
      }
      const type = ScribeAnswer.Type.Contradiction;
      return Object.freeze({ type, position, said, earlier, before, entry, why });
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    ITEMS(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      const types = ScribeAnswer.Type;
      const actions = settings.ItemActions;
      if (fields.length < settings.MinStructuredFields) {
        return reasons.Shape;
      }
      const action = fields[settings.Zero].trim().toUpperCase();
      const allowHidden = action === actions.Add;
      const tail = ScribeAnswer.extractStructuredTail(fields, allowHidden);
      if (typeof tail === settings.StringType) {
        return tail;
      }
      const { core, citationField, hidden } = tail;

      if (action === actions.Add) {
        if (core.length < settings.Three) {
          return reasons.Shape;
        }
        const name = ScribeAnswer.text([core[settings.SecondField]]);
        const holderMatch = settings.HolderPrefix.exec(core[settings.ThirdField]);
        if (name === null || holderMatch === null) {
          return reasons.Shape;
        }
        const parsedHolder = ScribeAnswer.parseHolderValue(holderMatch[settings.One]);
        if (parsedHolder.reason !== null) {
          return parsedHolder.reason;
        }
        const notes = core.length > settings.Three
          ? ScribeAnswer.text(core.slice(settings.StatementStart))
          : settings.Nothing;
        if (notes === null) {
          return reasons.Shape;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.ItemAdd,
          name,
          holder: parsedHolder.holder,
          notes,
          hidden,
          position: cited.first,
        });
      }

      if (action === actions.Move) {
        if (core.length < settings.Three || !settings.ItemCode.test(core[settings.SecondField])) {
          return reasons.Shape;
        }
        const holderMatch = settings.HolderPrefix.exec(core[settings.ThirdField]);
        if (holderMatch === null) {
          return reasons.Shape;
        }
        const parsedHolder = ScribeAnswer.parseHolderValue(holderMatch[settings.One]);
        if (parsedHolder.reason !== null) {
          return parsedHolder.reason;
        }
        const notes = core.length > settings.Three
          ? ScribeAnswer.text(core.slice(settings.StatementStart))
          : settings.Nothing;
        if (notes === null) {
          return reasons.Shape;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.ItemMove,
          code: core[settings.SecondField].toUpperCase(),
          holder: parsedHolder.holder,
          notes,
          position: cited.first,
        });
      }

      if (action === actions.Split) {
        if (core.length !== settings.SplitBranchCoreFields || !settings.ItemCode.test(core[settings.SecondField])) {
          return reasons.Shape;
        }
        const remainingMatch = settings.RemainingPrefix.exec(core[settings.ThirdField]);
        const intoMatch = settings.IntoPrefix.exec(core[settings.StatementStart]);
        if (remainingMatch === null || intoMatch === null) {
          return reasons.Shape;
        }
        const remaining = ScribeAnswer.text([remainingMatch[settings.One].trim()]);
        const rawInto = intoMatch[settings.One].trim();
        if (remaining === null || !settings.HasContent.test(rawInto)) {
          return reasons.Shape;
        }
        const rawBranches = rawInto.includes(settings.BranchSeparator)
          ? rawInto.split(settings.BranchSeparator)
          : rawInto.split(settings.SplitFallbackSeparator);
        const branches = [];
        for (const rawBranch of rawBranches) {
          const trimmedBranch = rawBranch.trim();
          const pairIndex = trimmedBranch.indexOf(settings.BranchPairSeparator);
          if (
            pairIndex <= settings.Zero ||
            trimmedBranch.indexOf(settings.BranchPairSeparator, pairIndex + settings.BranchPairSeparator.length) !== settings.NotFound
          ) {
            return reasons.Shape;
          }
          const rawBranchHolder = trimmedBranch.slice(settings.Zero, pairIndex).trim();
          const rawBranchNotes = trimmedBranch.slice(pairIndex + settings.BranchPairSeparator.length).trim();
          const parsedHolder = ScribeAnswer.parseHolderValue(rawBranchHolder);
          if (parsedHolder.reason !== null) {
            return parsedHolder.reason;
          }
          const branchNotes = ScribeAnswer.text([rawBranchNotes]);
          if (branchNotes === null) {
            return reasons.Shape;
          }
          branches.push(Object.freeze({ holder: parsedHolder.holder, notes: branchNotes }));
        }
        if (branches.length === settings.Zero) {
          return reasons.Shape;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.ItemSplit,
          code: core[settings.SecondField].toUpperCase(),
          remaining,
          branches: Object.freeze(branches),
          position: cited.first,
        });
      }

      if (action === actions.Update) {
        if (core.length < settings.Three || !settings.ItemCode.test(core[settings.SecondField])) {
          return reasons.Shape;
        }
        const notes = ScribeAnswer.text(core.slice(settings.ThirdField));
        if (notes === null) {
          return reasons.Shape;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.ItemUpdate,
          code: core[settings.SecondField].toUpperCase(),
          notes,
          position: cited.first,
        });
      }

      if (action === actions.Remove) {
        if (core.length < settings.Three || !settings.ItemCode.test(core[settings.SecondField])) {
          return reasons.Shape;
        }
        const statusMatch = settings.StatusPrefix.exec(core[settings.ThirdField]);
        if (statusMatch === null) {
          return reasons.Shape;
        }
        const status = statusMatch[settings.One].trim().toLowerCase();
        if (!settings.RemovedItemStatuses.includes(status)) {
          return reasons.Shape;
        }
        const reason = core.length > settings.Three
          ? ScribeAnswer.text(core.slice(settings.StatementStart))
          : settings.Nothing;
        if (reason === null) {
          return reasons.Shape;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.ItemRemove,
          code: core[settings.SecondField].toUpperCase(),
          status,
          reason,
          position: cited.first,
        });
      }

      if (action === actions.Reveal) {
        if (core.length !== settings.Three || !settings.ItemCode.test(core[settings.SecondField])) {
          return reasons.Shape;
        }
        const target = ScribeAnswer.parseRevealTarget(core[settings.ThirdField]);
        if (target === null) {
          return reasons.Name;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.ItemReveal,
          code: core[settings.SecondField].toUpperCase(),
          target,
          position: cited.first,
        });
      }

      if (action === actions.Conceal) {
        if (core.length < settings.Three || !settings.ItemCode.test(core[settings.SecondField])) {
          return reasons.Shape;
        }
        const reason = ScribeAnswer.text(core.slice(settings.ThirdField));
        if (reason === null) {
          return reasons.Shape;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.ItemConceal,
          code: core[settings.SecondField].toUpperCase(),
          reason,
          position: cited.first,
        });
      }

      return reasons.Shape;
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    RELATIONS(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      const types = ScribeAnswer.Type;
      const actions = settings.RelationActions;
      if (fields.length < settings.MinStructuredFields) {
        return reasons.Shape;
      }
      const action = fields[settings.Zero].trim().toUpperCase();
      const allowHidden = action === actions.Set;
      const tail = ScribeAnswer.extractStructuredTail(fields, allowHidden);
      if (typeof tail === settings.StringType) {
        return tail;
      }
      const { core, citationField, hidden } = tail;

      if (action === actions.Set) {
        if (core.length < settings.Four) {
          return reasons.Shape;
        }
        const stance = ScribeAnswer.text(core.slice(settings.StatementStart));
        if (stance === null) {
          return reasons.Shape;
        }
        const from = ScribeAnswer.label(core[settings.SecondField]);
        const to = ScribeAnswer.label(core[settings.ThirdField]);
        if (from === null || to === null) {
          return reasons.Name;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.RelationSet,
          from,
          to,
          stance,
          hidden,
          position: cited.first,
        });
      }

      if (action === actions.Reveal) {
        if (core.length === settings.Three && settings.RelationCode.test(core[settings.SecondField])) {
          const target = ScribeAnswer.parseRevealTarget(core[settings.ThirdField]);
          if (target === null) {
            return reasons.Name;
          }
          const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
          if (cited === null) {
            return reasons.Citation;
          }
          return Object.freeze({
            type: types.RelationReveal,
            code: core[settings.SecondField].toUpperCase(),
            target,
            position: cited.first,
          });
        }
        if (core.length === settings.Four && !settings.RelationCode.test(core[settings.SecondField])) {
          const from = ScribeAnswer.label(core[settings.SecondField]);
          const to = ScribeAnswer.label(core[settings.ThirdField]);
          const target = ScribeAnswer.parseRevealTarget(core[settings.StatementStart]);
          if (from === null || to === null || target === null) {
            return reasons.Name;
          }
          const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
          if (cited === null) {
            return reasons.Citation;
          }
          return Object.freeze({
            type: types.RelationReveal,
            from,
            to,
            target,
            position: cited.first,
          });
        }
        return reasons.Shape;
      }

      if (action === actions.Conceal) {
        if (core.length >= settings.Three && settings.RelationCode.test(core[settings.SecondField])) {
          const reason = ScribeAnswer.text(core.slice(settings.ThirdField));
          if (reason === null) {
            return reasons.Shape;
          }
          const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
          if (cited === null) {
            return reasons.Citation;
          }
          return Object.freeze({
            type: types.RelationConceal,
            code: core[settings.SecondField].toUpperCase(),
            reason,
            position: cited.first,
          });
        }
        if (core.length >= settings.Four && !settings.RelationCode.test(core[settings.SecondField])) {
          const reason = ScribeAnswer.text(core.slice(settings.StatementStart));
          if (reason === null) {
            return reasons.Shape;
          }
          const from = ScribeAnswer.label(core[settings.SecondField]);
          const to = ScribeAnswer.label(core[settings.ThirdField]);
          if (from === null || to === null) {
            return reasons.Name;
          }
          const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
          if (cited === null) {
            return reasons.Citation;
          }
          return Object.freeze({
            type: types.RelationConceal,
            from,
            to,
            reason,
            position: cited.first,
          });
        }
        return reasons.Shape;
      }

      return reasons.Shape;
    },

    /**
     * @param {Array<string>} fields
     * @returns {object | string}
     */
    PACTS(fields) {
      const settings = ScribeAnswer.Settings;
      const reasons = ScribeAnswer.Reason;
      const types = ScribeAnswer.Type;
      const actions = settings.PactActions;
      if (fields.length < settings.MinStructuredFields) {
        return reasons.Shape;
      }
      const action = fields[settings.Zero].trim().toUpperCase();
      const allowHidden = action === actions.Add;
      const tail = ScribeAnswer.extractStructuredTail(fields, allowHidden);
      if (typeof tail === settings.StringType) {
        return tail;
      }
      const { core, citationField, hidden } = tail;

      if (action === actions.Add) {
        if (core.length < settings.Four) {
          return reasons.Shape;
        }
        const summary = ScribeAnswer.text(core.slice(settings.StatementStart));
        if (summary === null) {
          return reasons.Shape;
        }
        const from = ScribeAnswer.label(core[settings.SecondField]);
        const to = ScribeAnswer.label(core[settings.ThirdField]);
        if (from === null || to === null) {
          return reasons.Name;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.PactAdd,
          from,
          to,
          summary,
          hidden,
          position: cited.first,
        });
      }

      if (action === actions.Update) {
        if (core.length < settings.Three || !settings.PactCode.test(core[settings.SecondField])) {
          return reasons.Shape;
        }
        const summary = ScribeAnswer.text(core.slice(settings.ThirdField));
        if (summary === null) {
          return reasons.Shape;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.PactUpdate,
          code: core[settings.SecondField].toUpperCase(),
          summary,
          position: cited.first,
        });
      }

      if (action === actions.End) {
        if (core.length < settings.Three || !settings.PactCode.test(core[settings.SecondField])) {
          return reasons.Shape;
        }
        const statusMatch = settings.StatusPrefix.exec(core[settings.ThirdField]);
        if (statusMatch === null) {
          return reasons.Shape;
        }
        const status = statusMatch[settings.One].trim().toLowerCase();
        if (!settings.EndedPactStatuses.includes(status)) {
          return reasons.Shape;
        }
        const reason = core.length > settings.Three
          ? ScribeAnswer.text(core.slice(settings.StatementStart))
          : settings.Nothing;
        if (reason === null) {
          return reasons.Shape;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.PactEnd,
          code: core[settings.SecondField].toUpperCase(),
          status,
          reason,
          position: cited.first,
        });
      }

      if (action === actions.Reveal) {
        if (core.length !== settings.Three || !settings.PactCode.test(core[settings.SecondField])) {
          return reasons.Shape;
        }
        const target = ScribeAnswer.parseRevealTarget(core[settings.ThirdField]);
        if (target === null) {
          return reasons.Name;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.PactReveal,
          code: core[settings.SecondField].toUpperCase(),
          target,
          position: cited.first,
        });
      }

      if (action === actions.Conceal) {
        if (core.length < settings.Three || !settings.PactCode.test(core[settings.SecondField])) {
          return reasons.Shape;
        }
        const reason = ScribeAnswer.text(core.slice(settings.ThirdField));
        if (reason === null) {
          return reasons.Shape;
        }
        const cited = citationField === undefined ? null : ScribeAnswer.citation(citationField);
        if (cited === null) {
          return reasons.Citation;
        }
        return Object.freeze({
          type: types.PactConceal,
          code: core[settings.SecondField].toUpperCase(),
          reason,
          position: cited.first,
        });
      }

      return reasons.Shape;
    },
  }),

  /**
   * @param {string} text
   * @param {{forbidCategories?: ReadonlyArray<string> | ReadonlySet<string> | null}} [options]
   * @returns {object}
   * @throws {TypeError}
   */
  parseStory(text, options = {}) {
    const settings = ScribeAnswer.Settings;
    const parseMessages = settings.ParseStoryMessages;
    if (typeof text !== settings.StringType) {
      throw new TypeError(parseMessages.TextType);
    }
    if (!EncounterConfig.isPlainObject(options)) {
      throw new TypeError(parseMessages.OptionsType);
    }
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(parseMessages.OptionsSymbols);
    }
    for (const optionKey of Object.keys(options)) {
      if (!settings.AllowedParseStoryOptionKeys.includes(optionKey)) {
        throw new TypeError(`${parseMessages.UnknownOptionKeyPrefix}${optionKey}`);
      }
    }
    const forbiddenCategories = new Set();
    const rawForbid = options.forbidCategories;
    if (rawForbid !== undefined && rawForbid !== null) {
      if (!Array.isArray(rawForbid) && !(rawForbid instanceof Set)) {
        throw new TypeError(parseMessages.ForbidCategoriesType);
      }
      for (const rawCategory of rawForbid) {
        if (typeof rawCategory !== settings.StringType) {
          throw new TypeError(parseMessages.ForbidCategoriesType);
        }
        const normalizedCategory = rawCategory.trim().toLowerCase();
        if (normalizedCategory.length > settings.Zero) {
          forbiddenCategories.add(normalizedCategory);
        }
      }
    }
    const sections = new Set([...ScribeAnswer.Blocks, 'READ', 'EVIDENCE']);
    const counts = new Map();
    const evidence = new Map();
    const read = new Map();
    const rows = new Map();
    const refused = [];
    const rejectedRows = new Map();
    const rejectedRead = new Map();
    let block = ScribeAnswer.Settings.Preamble;
    const trimmed = text.trimStart();
    const jsonStart = /^(?:\{|\[\s*(?:[[{"\d\]-]|true\b|false\b|null\b))/;
    let structured =
      jsonStart.test(trimmed) ||
      /^\s*```json\b/im.test(text) ||
      text.split(/^\s*```[ \t]*\r?$/m).slice(1).some((part) => jsonStart.test(part.trimStart())) ||
      /^\s*===\s*[A-Z]+(?:\s*===)?\s*$/m.test(text);
    const lines = text.split(ScribeAnswer.Settings.LineBreak);
    let paragraph = false;
    for (const [index, raw] of lines.entries()) {
      const line = raw.trim();
      if (!line || /^`{3,}(?:[\w+-]+)?$/.test(line)) {
        continue;
      }
      const heading = ScribeAnswer.bare(line).toUpperCase();
      if (sections.has(heading) && !line.includes('|') && !line.startsWith('{')) {
        block = heading;
        structured = true;
        paragraph = false;
        continue;
      }
      if (block === 'QUESTIONS') {
        continue;
      }
      if (/^\(no change\)$/i.test(line) || (structured && /^(?:none|\(none(?: new)?\))$/i.test(line))) {
        continue;
      }
      if (
        (block === 'READ' || block === 'EVIDENCE') &&
        /^\p{L}/u.test(line) &&
        !line.includes('|') &&
        (paragraph || !lines[index - 1]?.trim())
      ) {
        paragraph = true;
        continue;
      }
      paragraph = false;
      if (block === 'EVIDENCE') {
        let item = null;
        try {
          item = JSON.parse(line);
        } catch {
          refused.push({ block, line, reason: ScribeAnswer.Reason.Shape });
          continue;
        }
        if (item?.section === 'READ' || item?.section === 'QUESTIONS') {
          continue;
        }
        const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';
        const isNullableString = (value) => value === null || isNonEmptyString(value);
        const shape =
          item &&
          ScribeAnswer.Blocks.includes(item.section) &&
          [item.row, item.messageNumber, item.blockNumber].every((number) => Number.isSafeInteger(number) && number > 0) &&
          isNonEmptyString(item.quote) &&
          ScribeAnswer.Settings.Attributions.includes(item.attribution) &&
          isNullableString(item.form) &&
          isNullableString(item.dimension) &&
          ['event', 'time', 'subject', 'attribute', 'value'].every((key) => item[key] === undefined || isNullableString(item[key])) &&
          (item.day === undefined || isNullableString(item.day) || (Number.isSafeInteger(item.day) && item.day > 0)) &&
          (item.related == null || (Array.isArray(item.related) && item.related.every(isNonEmptyString)));
        const key = shape ? item.section + ':' + item.row : null;
        if (!shape || evidence.has(key)) {
          refused.push({ block, line, reason: ScribeAnswer.Reason.Shape });
        } else {
          evidence.set(key, item);
        }
        continue;
      }
      if (block === 'READ') {
        const mark = /^#([1-9]\d*)\s*\|\s*(read|no change)$/i.exec(line);
        const prefix = mark ?? /^#([1-9]\d*)\s*(?:\|[^#]*)?$/.exec(line);
        const number = prefix ? Number(prefix[1]) : null;
        if (!mark || !Number.isSafeInteger(number) || read.has(number)) {
          const problem = { block, line, reason: ScribeAnswer.Reason.Shape };
          refused.push(problem);
          if (Number.isSafeInteger(number)) {
            rejectedRead.set(problem, { number, reason: mark ? 'duplicateRead' : 'invalidRead' });
          }
        } else {
          read.set(number, mark[2].toLowerCase());
        }
        continue;
      }
      const row = (counts.get(block) ?? 0) + 1;
      counts.set(block, row);
      const result = ScribeAnswer.parse('=== ' + block + '\n' + line);
      if (result.operations.length !== 1 || result.refused.length > 0) {
        const problem = { block, line, reason: result.refused.at(-1)?.reason ?? ScribeAnswer.Reason.Shape };
        refused.push(problem);
        rejectedRows.set(problem, block + ':' + row);
      } else {
        const operation = result.operations[settings.Zero];
        if (
          block === settings.Facts &&
          operation.type === ScribeAnswer.Type.Fact &&
          typeof operation.category === settings.StringType &&
          forbiddenCategories.has(operation.category.trim().toLowerCase())
        ) {
          const problem = { block, line, reason: ScribeAnswer.Reason.Category };
          refused.push(problem);
          rejectedRows.set(problem, block + settings.Colon + row);
          continue;
        }
        const fields =
          ScribeAnswer.extractFields(block, ScribeAnswer.cleanLine(line)) ??
          line.split(settings.Pipe).map((segment) => segment.trim());
        const hasTrailingHiddenOnStructured =
          settings.StructuredBlocks.includes(block) &&
          ScribeAnswer.bare(fields.at(settings.Last)) === settings.HiddenWord;
        const field =
          block === settings.Nights
            ? fields[settings.Zero].split(settings.Colon)[settings.Zero]
            : (block === settings.Facts && ScribeAnswer.isValidScopeField(fields.at(settings.Last))) ||
                hasTrailingHiddenOnStructured
              ? fields.at(settings.Last - settings.One)
              : fields.at(settings.Last);
        const cited = operation.position && field ? ScribeAnswer.citation(field) : null;
        rows.set(
          block + settings.Colon + row,
          cited && (cited.first !== cited.last || cited.count > settings.One)
            ? { ...operation, sourceCitation: field }
            : operation,
        );
      }
    }
    return { rows, read, evidence, refused, rejectedRows, rejectedRead, structured };
  },

  /**
   * @param {string} text
   * @returns {Readonly<{operations: readonly object[], refused: ReadonlyArray<Readonly<{block: string, line: string, reason: string}>>}>}
   * @throws {TypeError}
   */
  parse(text) {
    if (typeof text !== 'string') {
      throw new TypeError('text must be a string.');
    }
    const settings = ScribeAnswer.Settings;
    const operations = [];
    const refused = [];
    let block = settings.Preamble;
    for (const raw of text.split(settings.LineBreak)) {
      const line = ScribeAnswer.cleanLine(raw);
      const fields = ScribeAnswer.extractFields(block, line);
      let reason = null;
      let quarantine = false;
      if (fields === null) {
        const name = ScribeAnswer.bare(line).toUpperCase();
        if (ScribeAnswer.Blocks.includes(name)) {
          block = name;
          continue;
        }
        if (
          line === settings.Nothing ||
          settings.Fence.test(line) ||
          (!settings.HashDigit.test(line) && settings.NoneLine.test(line))
        ) {
          continue;
        }
        quarantine = true;
      } else {
        const glued = fields[0].match(settings.GluedHeader);
        quarantine = glued !== null && ScribeAnswer.Blocks.includes(glued[1]);
      }
      if (quarantine) {
        reason = ScribeAnswer.Reason.Shape;
        if (block !== settings.Preamble) {
          block = settings.Unknown;
        }
      } else if (ScribeAnswer.Readers[block] === undefined) {
        reason = ScribeAnswer.Reason.Shape;
      } else {
        const result = ScribeAnswer.Readers[block](fields);
        if (typeof result === 'string') {
          reason = result;
        } else {
          operations.push(result);
        }
      }
      if (reason !== null) {
        refused.push(Object.freeze({ block, line, reason }));
      }
    }
    return Object.freeze({ operations: Object.freeze(operations), refused: Object.freeze(refused) });
  },
});
