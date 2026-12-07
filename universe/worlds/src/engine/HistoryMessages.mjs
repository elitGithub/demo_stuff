import { TurnRole } from '../store/enums/TurnRole.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';

export class HistoryMessages {
  static Settings = Object.freeze({
    RoleUser: TurnRole.User,
    RoleAssistant: TurnRole.Assistant,
    EmptyText: '',
    Zero: 0,
    One: 1,
    HistoryArrayError: 'historyMessages must be an array.',
    OptionsObjectError: 'HistoryMessages options must be a plain object.',
    OpeningLeadInError: 'openingLeadIn must be a string.',
    SectionSeparatorError: 'sectionSeparator must be a string.',
    EntryObjectError: 'historyMessages entries must be plain objects.',
    EntryRoleError: 'historyMessages entry role must be a string.',
    EntryContentField: 'historyMessages entry content',
    FinalUserContentField: 'finalUserContent',
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    return (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
    );
  }

  /**
   * @param {unknown} historyEntry
   * @returns {{role: string, content: string}}
   * @throws {TypeError | RangeError}
   */
  static #validateEntry(historyEntry) {
    const settings = HistoryMessages.Settings;
    if (!HistoryMessages.#isPlainObject(historyEntry)) {
      throw new TypeError(settings.EntryObjectError);
    }
    if (typeof historyEntry.role !== 'string') {
      throw new TypeError(settings.EntryRoleError);
    }
    TurnRole.label(historyEntry.role);
    const entryContent = ArgumentCheck.requireString(historyEntry.content, settings.EntryContentField);
    return { role: historyEntry.role, content: entryContent };
  }

  /**
   * @param {readonly Readonly<{role: string, content: string}>[]} historyMessages
   * @param {{openingLeadIn: string, sectionSeparator: string}} options
   * @returns {Array<{role: string, content: string}>}
   * @throws {TypeError | RangeError}
   */
  static normalize(historyMessages, options) {
    const settings = HistoryMessages.Settings;
    if (!Array.isArray(historyMessages)) {
      throw new TypeError(settings.HistoryArrayError);
    }
    if (!HistoryMessages.#isPlainObject(options)) {
      throw new TypeError(settings.OptionsObjectError);
    }
    const { openingLeadIn, sectionSeparator } = options;
    if (typeof openingLeadIn !== 'string') {
      throw new TypeError(settings.OpeningLeadInError);
    }
    if (typeof sectionSeparator !== 'string') {
      throw new TypeError(settings.SectionSeparatorError);
    }

    const normalized = [];
    for (const historyEntry of historyMessages) {
      const validated = HistoryMessages.#validateEntry(historyEntry);
      const trimmedContent = validated.content.trim();
      if (trimmedContent.length === settings.Zero) {
        continue;
      }
      const previousEntry = normalized[normalized.length - settings.One];
      if (previousEntry !== undefined && previousEntry.role === validated.role) {
        previousEntry.content += `${sectionSeparator}${trimmedContent}`;
      } else {
        normalized.push({ role: validated.role, content: trimmedContent });
      }
    }

    if (normalized.length > settings.Zero && normalized[settings.Zero].role === settings.RoleAssistant) {
      normalized.unshift({ role: settings.RoleUser, content: openingLeadIn });
    }

    return normalized;
  }

  /**
   * @param {readonly Readonly<{role: string, content: string}>[]} normalizedHistory
   * @param {string} finalUserContent
   * @param {{sectionSeparator: string}} options
   * @returns {Readonly<{historyMessages: readonly Readonly<{role: string, content: string}>[], finalUserContent: string}>}
   * @throws {TypeError | RangeError}
   */
  static appendFinalUser(normalizedHistory, finalUserContent, options) {
    const settings = HistoryMessages.Settings;
    if (!Array.isArray(normalizedHistory)) {
      throw new TypeError(settings.HistoryArrayError);
    }
    ArgumentCheck.requireString(finalUserContent, settings.FinalUserContentField);
    if (!HistoryMessages.#isPlainObject(options)) {
      throw new TypeError(settings.OptionsObjectError);
    }
    const { sectionSeparator } = options;
    if (typeof sectionSeparator !== 'string') {
      throw new TypeError(settings.SectionSeparatorError);
    }

    const copied = normalizedHistory.map((historyEntry) => HistoryMessages.#validateEntry(historyEntry));

    let combinedFinal = finalUserContent;
    const lastHistoryEntry = copied[copied.length - settings.One];
    if (lastHistoryEntry !== undefined && lastHistoryEntry.role === settings.RoleUser) {
      copied.pop();
      combinedFinal = `${lastHistoryEntry.content}${sectionSeparator}${finalUserContent}`;
    }

    return Object.freeze({
      historyMessages: Object.freeze(
        copied.map((entry) => Object.freeze({ role: entry.role, content: entry.content })),
      ),
      finalUserContent: combinedFinal,
    });
  }

  static {
    Object.freeze(this);
  }
}
