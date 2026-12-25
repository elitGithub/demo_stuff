import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { ScribeAnswer } from './ScribeAnswer.mjs';

export class ScribeRepairFeedback {
  static Settings = Object.freeze({
    MaxRejectedRows: 8,
    MaxLineChars: 180,
    Zero: 0,
    EmptyText: '',
    SingleSpace: ' ',
    RejectedHeading: 'Rejected rows from your previous response:',
    RowPrefix: '- [',
    BlockReasonSeparator: '] ',
    ReasonLineSeparator: ': ',
    TruncationSuffix: '...',
    OverflowPrefix: '- ...and ',
    OverflowSuffix: ' more rejected row(s).',
    LineWhitespacePattern: /[\r\n\t]+/gu,
    TrailingLeadSurrogatePattern: /[\uD800-\uDBFF]$/u,
    BuildOptionKeys: Object.freeze(['baseLines', 'refused', 'forbidCategories']),
    SelectOptionKeys: Object.freeze(['baseLines', 'refused', 'budget', 'systemPrompt', 'originalUserPrompt', 'forbidCategories']),
    MigratedTriggerCategories: Object.freeze(['belonging', 'relation']),
    ReasonOrder: Object.freeze([
      ScribeAnswer.Reason.Shape,
      ScribeAnswer.Reason.Citation,
      ScribeAnswer.Reason.Category,
      ScribeAnswer.Reason.Name,
    ]),
    ReasonHints: Object.freeze({
      [ScribeAnswer.Reason.Shape]:
        'Fix Shape: place every row under a === BLOCK heading (=== SUBJECTS, === NAMES, === FACTS, === CHANGES, === TOLD, === NIGHTS, or === THREADS) with exact pipe-separated columns (for FACTS, optional | scene, | hidden, or | domain: tag1, tag2 before | #n), ending in a separate | #n citation column (never (#n) inside the statement).',
      [ScribeAnswer.Reason.Citation]:
        'Fix Citation: end each row with a valid | #n (or | #n-#m) message number from the input.',
      [ScribeAnswer.Reason.Category]:
        'Fix Category: use a valid category (e.g. trait, condition, background, ability, belonging, appearance, location, role, status, relation to <Label>, feature, rule).',
      [ScribeAnswer.Reason.Name]:
        'Fix Name: use a non-empty subject label (not a fact ID like F12 or Narrator).',
    }),
    MigratedCategoryHint:
      'Fix Category: use a valid FACTS category (e.g. trait, condition, background, ability, appearance, location, role, status, feature, rule). Omit belonging and relation lines on migrated campaigns — physical belongings, standing relationships, and oaths/pacts are tracked by the separate World-State updater.',
    Types: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
      Number: 'number',
    }),
    Messages: Object.freeze({
      InvalidOptions: 'ScribeRepairFeedback options must be a plain object.',
      OptionsSymbols: 'ScribeRepairFeedback options must not have symbol keys.',
      UnknownOptionKeyPrefix: 'Unknown ScribeRepairFeedback option key: ',
      InvalidBaseLines: 'baseLines must be a non-empty array of non-empty strings.',
      InvalidRefused: 'refused must be an array of rejected-row entries.',
      InvalidRefusedEntry: 'Each refused entry must provide non-empty block/reason strings and a string line.',
      InvalidForbidCategories: 'forbidCategories must be null, undefined, an array of strings, or a Set of strings.',
      InvalidBudget: 'budget must be null or provide limitTokens, estimate(), and fits().',
      InvalidSystemPrompt: 'systemPrompt must be a string.',
      InvalidOriginalUserPrompt: 'originalUserPrompt must be a string.',
    }),
  });

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(options, allowedKeys) {
    const settings = ScribeRepairFeedback.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    if (options === null || typeof options !== types.Object || Array.isArray(options)) {
      throw new TypeError(messages.InvalidOptions);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(messages.InvalidOptions);
    }
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(messages.OptionsSymbols);
    }
    for (const key of Object.keys(options)) {
      if (!allowedKeys.includes(key)) {
        throw new TypeError(`${messages.UnknownOptionKeyPrefix}${key}`);
      }
    }
  }

  /**
   * @param {{baseLines: ReadonlyArray<string>, refused: ReadonlyArray<{block: string, line: string, reason: string}>, forbidCategories?: ReadonlyArray<string> | ReadonlySet<string> | null}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  static buildInstructions(options = {}) {
    const settings = ScribeRepairFeedback.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    ScribeRepairFeedback.#assertPlainOptions(options, settings.BuildOptionKeys);

    const { baseLines, refused, forbidCategories = null } = options;
    if (
      !Array.isArray(baseLines) ||
      baseLines.length === settings.Zero ||
      !baseLines.every((line) => typeof line === types.String && line.trim().length > settings.Zero)
    ) {
      throw new TypeError(messages.InvalidBaseLines);
    }
    if (!Array.isArray(refused)) {
      throw new TypeError(messages.InvalidRefused);
    }
    const forbiddenCategorySet = new Set();
    if (forbidCategories !== null) {
      if (!Array.isArray(forbidCategories) && !(forbidCategories instanceof Set)) {
        throw new TypeError(messages.InvalidForbidCategories);
      }
      for (const rawCategory of forbidCategories) {
        if (typeof rawCategory !== types.String) {
          throw new TypeError(messages.InvalidForbidCategories);
        }
        const normalizedCategory = rawCategory.trim().toLowerCase();
        if (normalizedCategory.length > settings.Zero) {
          forbiddenCategorySet.add(normalizedCategory);
        }
      }
    }

    const seenReasons = new Set();
    const sampleLines = [];
    for (const [entryIndex, entry] of refused.entries()) {
      const entryPrototype = entry !== null && typeof entry === types.Object ? Object.getPrototypeOf(entry) : null;
      if (
        entry === null ||
        typeof entry !== types.Object ||
        Array.isArray(entry) ||
        (entryPrototype !== Object.prototype && entryPrototype !== null) ||
        typeof entry.block !== types.String ||
        entry.block.trim().length === settings.Zero ||
        typeof entry.line !== types.String ||
        typeof entry.reason !== types.String ||
        entry.reason.trim().length === settings.Zero
      ) {
        throw new TypeError(messages.InvalidRefusedEntry);
      }
      const block = entry.block.trim();
      const reason = entry.reason.trim();
      seenReasons.add(reason);
      if (entryIndex < settings.MaxRejectedRows) {
        const collapsed = entry.line.replace(settings.LineWhitespacePattern, settings.SingleSpace).trim();
        const snippet =
          collapsed.length > settings.MaxLineChars
            ? `${collapsed
                .slice(settings.Zero, settings.MaxLineChars - settings.TruncationSuffix.length)
                .replace(settings.TrailingLeadSurrogatePattern, settings.EmptyText)}${settings.TruncationSuffix}`
            : collapsed;
        sampleLines.push(
          `${settings.RowPrefix}${block}${settings.BlockReasonSeparator}${reason}${settings.ReasonLineSeparator}${snippet}`,
        );
      }
    }

    if (refused.length === settings.Zero) {
      return Object.freeze([...baseLines]);
    }
    if (refused.length > settings.MaxRejectedRows) {
      sampleLines.push(
        `${settings.OverflowPrefix}${refused.length - settings.MaxRejectedRows}${settings.OverflowSuffix}`,
      );
    }

    const useMigratedCategoryHint = settings.MigratedTriggerCategories.some((category) => {
      return forbiddenCategorySet.has(category);
    });
    const hintLines = [];
    for (const reason of settings.ReasonOrder) {
      if (seenReasons.has(reason)) {
        if (reason === ScribeAnswer.Reason.Category && useMigratedCategoryHint) {
          hintLines.push(settings.MigratedCategoryHint);
        } else {
          hintLines.push(settings.ReasonHints[reason]);
        }
      }
    }

    return Object.freeze([...baseLines, settings.RejectedHeading, ...sampleLines, ...hintLines]);
  }

  /**
   * @param {{baseLines: ReadonlyArray<string>, refused: ReadonlyArray<{block: string, line: string, reason: string}>, budget?: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean} | null, systemPrompt?: string, originalUserPrompt?: string, forbidCategories?: ReadonlyArray<string> | ReadonlySet<string> | null}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  static selectInstructions(options = {}) {
    const settings = ScribeRepairFeedback.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    ScribeRepairFeedback.#assertPlainOptions(options, settings.SelectOptionKeys);

    const {
      baseLines,
      refused,
      budget = null,
      systemPrompt = settings.EmptyText,
      originalUserPrompt = settings.EmptyText,
      forbidCategories = null,
    } = options;

    if (typeof systemPrompt !== types.String) {
      throw new TypeError(messages.InvalidSystemPrompt);
    }
    if (typeof originalUserPrompt !== types.String) {
      throw new TypeError(messages.InvalidOriginalUserPrompt);
    }
    if (budget !== null) {
      if (
        typeof budget !== types.Object ||
        Array.isArray(budget) ||
        typeof budget.estimate !== types.Function ||
        typeof budget.fits !== types.Function ||
        (
          budget.limitTokens !== null &&
          (
            typeof budget.limitTokens !== types.Number ||
            !Number.isInteger(budget.limitTokens) ||
            budget.limitTokens < settings.Zero
          )
        )
      ) {
        throw new TypeError(messages.InvalidBudget);
      }
    }

    const diagnosticLines = ScribeRepairFeedback.buildInstructions({ baseLines, refused, forbidCategories });
    if (refused.length === settings.Zero || budget === null || budget.limitTokens === null) {
      return diagnosticLines;
    }

    const systemTokens = budget.estimate(systemPrompt);
    const emptyDiagnosticPrompt = FormatRepair.buildUserPrompt({
      repairInstructions: diagnosticLines,
      invalidOutput: settings.EmptyText,
      originalUserPrompt,
    });
    if (budget.fits(systemTokens, emptyDiagnosticPrompt)) {
      return diagnosticLines;
    }
    if (diagnosticLines.includes(settings.MigratedCategoryHint)) {
      const migratedFallbackLines = Object.freeze([...baseLines, settings.MigratedCategoryHint]);
      const emptyMigratedPrompt = FormatRepair.buildUserPrompt({
        repairInstructions: migratedFallbackLines,
        invalidOutput: settings.EmptyText,
        originalUserPrompt,
      });
      if (budget.fits(systemTokens, emptyMigratedPrompt)) {
        return migratedFallbackLines;
      }
    }
    return Object.freeze([...baseLines]);
  }

  static {
    Object.freeze(this);
  }
}
