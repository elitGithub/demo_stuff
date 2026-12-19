import { ScribeAnswer } from '../scribe/ScribeAnswer.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { EntryKind } from './enums/EntryKind.mjs';
import { EntryState } from './enums/EntryState.mjs';

export class CardEntryRules {
  static #RoundKinds = Object.freeze([
    EntryKind.Status,
    EntryKind.Relationship,
    EntryKind.Knowledge,
    EntryKind.Want,
    EntryKind.Belief,
    EntryKind.Like,
    EntryKind.Dislike,
    EntryKind.SexualPreference,
    EntryKind.Trait,
    EntryKind.Habit,
    EntryKind.Ability,
    EntryKind.Other,
  ]);

  static Settings = Object.freeze({
    MaxTextLength: 500,
    MaxAboutLength: ScribeAnswer.Settings.MaxLabel,
    MinLength: 1,
    SingleLineViolationPattern: /[\p{Cc}\p{Zl}\p{Zp}]/u,
    TagCharPattern: /[<>]/u,
    VisibleCharPattern: /[\p{L}\p{N}\p{P}\p{S}]/u,
    RequestOrder: CardEntryRules.#RoundKinds,
    SingleSlotKinds: Object.freeze([EntryKind.Status, EntryKind.Relationship]),
    RoundKinds: CardEntryRules.#RoundKinds,
    TextField: 'text',
    AboutField: 'about',
    LineSeparator: ': ',
    RelationshipPrefix: 'Relationship with ',
    KnowledgePrefix: 'Knows about ',
    ZeroLength: 0,
    StringType: 'string',
    Messages: Object.freeze({
      AboutOnlyForRelationship: 'about is only accepted for a relationship.',
      AboutRequired: 'about is required for a relationship.',
      AboutNeedsName: 'about must hold a name.',
      BadMaxLength: 'maxLength must be null or a positive integer.',
      /**
       * @param {string} fieldName
       * @returns {string}
       */
      notString(fieldName) {
        return `${fieldName} must be a string.`;
      },
      /**
       * @param {string} fieldName
       * @param {number} minLength
       * @param {number} maxLength
       * @returns {string}
       */
      badLength(fieldName, minLength, maxLength) {
        return `${fieldName} must be ${minLength} to ${maxLength} characters.`;
      },
      /**
       * @param {string} fieldName
       * @returns {string}
       */
      notSingleLine(fieldName) {
        return `${fieldName} must be a single line without control characters.`;
      },
      /**
       * @param {string} fieldName
       * @returns {string}
       */
      hasTagChars(fieldName) {
        return `${fieldName} must not contain < or >.`;
      },
      /**
       * @param {string} fieldName
       * @returns {string}
       */
      notWellFormed(fieldName) {
        return `${fieldName} must be well-formed text.`;
      },
      /**
       * @param {string} fieldName
       * @returns {string}
       */
      notVisible(fieldName) {
        return `${fieldName} must hold visible characters.`;
      },
    }),
  });

  /**
   * @param {string} value
   * @param {string} fieldName
   * @param {number | null} [maxLength]
   * @returns {string | null}
   * @throws {RangeError}
   */
  static findLineProblem(value, fieldName, maxLength = null) {
    const settings = CardEntryRules.Settings;
    if (maxLength !== null && (!Number.isInteger(maxLength) || maxLength < settings.MinLength)) {
      throw new RangeError(settings.Messages.BadMaxLength);
    }
    if (!value.isWellFormed()) {
      return settings.Messages.notWellFormed(fieldName);
    }
    const trimmed = value.trim();
    if (maxLength !== null) {
      const length = Array.from(trimmed).length;
      if (length < settings.MinLength || length > maxLength) {
        return settings.Messages.badLength(fieldName, settings.MinLength, maxLength);
      }
    }
    if (settings.SingleLineViolationPattern.test(trimmed)) {
      return settings.Messages.notSingleLine(fieldName);
    }
    if (settings.TagCharPattern.test(trimmed)) {
      return settings.Messages.hasTagChars(fieldName);
    }
    if (!settings.VisibleCharPattern.test(trimmed)) {
      return settings.Messages.notVisible(fieldName);
    }
    return null;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {string}
   * @throws {TypeError|RangeError}
   */
  static checkLine(value, fieldName, maxLength) {
    if (typeof value !== 'string') {
      throw new TypeError(CardEntryRules.Settings.Messages.notString(fieldName));
    }
    const problem = CardEntryRules.findLineProblem(value, fieldName, maxLength);
    if (problem !== null) {
      throw new RangeError(problem);
    }
    return value.trim();
  }

  /**
   * @param {unknown} text
   * @returns {string}
   * @throws {TypeError|RangeError}
   */
  static checkText(text) {
    return CardEntryRules.checkLine(
      text,
      CardEntryRules.Settings.TextField,
      CardEntryRules.Settings.MaxTextLength,
    );
  }

  /**
   * @param {string} about
   * @returns {string | null}
   * @throws {TypeError}
   */
  static findAboutProblem(about) {
    const settings = CardEntryRules.Settings;
    const lineProblem = CardEntryRules.findLineProblem(about, settings.AboutField, settings.MaxAboutLength);
    if (lineProblem !== null) {
      return lineProblem;
    }
    return ScribeText.normaliseName(about.trim()).length === 0 ? settings.Messages.AboutNeedsName : null;
  }

  /**
   * @param {string} kind
   * @param {unknown} about
   * @returns {string | null}
   * @throws {TypeError|RangeError}
   */
  static checkAbout(kind, about) {
    const settings = CardEntryRules.Settings;
    const isMissing = about === undefined || about === null;
    if (kind === EntryKind.Knowledge) {
      if (isMissing) {
        return null;
      }
      if (typeof about !== settings.StringType) {
        throw new TypeError(settings.Messages.notString(settings.AboutField));
      }
      const trimmedKnowledgeAbout = about.trim();
      if (trimmedKnowledgeAbout.length === settings.ZeroLength) {
        return null;
      }
      const knowledgeProblem = CardEntryRules.findAboutProblem(about);
      if (knowledgeProblem !== null) {
        throw new RangeError(knowledgeProblem);
      }
      return trimmedKnowledgeAbout;
    }
    if (kind !== EntryKind.Relationship) {
      if (!isMissing) {
        throw new RangeError(settings.Messages.AboutOnlyForRelationship);
      }
      return null;
    }
    if (isMissing) {
      throw new RangeError(settings.Messages.AboutRequired);
    }
    if (typeof about !== settings.StringType) {
      throw new TypeError(settings.Messages.notString(settings.AboutField));
    }
    const problem = CardEntryRules.findAboutProblem(about);
    if (problem !== null) {
      throw new RangeError(problem);
    }
    return about.trim();
  }

  /**
   * @param {{aboutName: string, aboutCharacterId: string | null, linked: {name: string, slug: string, aliases: ReadonlyArray<string>} | null}} first
   * @param {{aboutName: string, aboutCharacterId: string | null, linked: {name: string, slug: string, aliases: ReadonlyArray<string>} | null}} second
   * @returns {boolean}
   * @throws {TypeError}
   */
  static samePerson(first, second) {
    const firstName = ScribeText.normaliseName(first.aboutName);
    const secondName = ScribeText.normaliseName(second.aboutName);
    if (firstName === secondName) {
      return true;
    }
    if (first.aboutCharacterId !== null && first.aboutCharacterId === second.aboutCharacterId) {
      return true;
    }
    if (first.linked !== null && CardEntryRules.linkedNames(first.linked).includes(secondName)) {
      return true;
    }
    return second.linked !== null && CardEntryRules.linkedNames(second.linked).includes(firstName);
  }

  /**
   * @param {{name: string, slug: string, aliases: ReadonlyArray<string>}} linked
   * @returns {string[]}
   * @throws {TypeError}
   */
  static linkedNames(linked) {
    return [linked.name, linked.slug, ...linked.aliases].map(
      (candidate) => ScribeText.normaliseName(candidate),
    );
  }

  /**
   * @param {ReadonlyArray<{id: string, name: string, slug: string, aliases: ReadonlyArray<string>}>} cast
   * @param {string} aboutName
   * @returns {{id: string, name: string, slug: string, aliases: ReadonlyArray<string>} | null}
   * @throws {TypeError}
   */
  static findLinked(cast, aboutName) {
    const normalisedAbout = ScribeText.normaliseName(aboutName);
    const matches = cast.filter((member) => CardEntryRules.linkedNames(member).includes(normalisedAbout));
    return matches.length === 1 ? matches[0] : null;
  }

  /**
   * @param {ReadonlyArray<{kind: string, aboutName: string | null, text: string, state: string}>} entries
   * @returns {Array<{kind: string, aboutName: string | null, text: string, state: string}>}
   */
  static requestEntries(entries) {
    return CardEntryRules.Settings.RequestOrder.flatMap((kind) => entries
      .filter((entry) => entry.kind === kind && entry.state === EntryState.Current));
  }

  /**
   * @param {{kind: string, aboutName: string | null, text: string}} entry
   * @returns {string}
   * @throws {RangeError}
   */
  static requestLine(entry) {
    const settings = CardEntryRules.Settings;
    let label;
    if (entry.kind === EntryKind.Relationship) {
      label = `${settings.RelationshipPrefix}${entry.aboutName}`;
    } else if (
      entry.kind === EntryKind.Knowledge &&
      typeof entry.aboutName === settings.StringType &&
      entry.aboutName.trim().length > settings.ZeroLength
    ) {
      label = `${settings.KnowledgePrefix}${entry.aboutName}`;
    } else {
      label = EntryKind.label(entry.kind);
    }
    return `${label}${settings.LineSeparator}${entry.text}`;
  }

  /**
   * @param {ReadonlyArray<{kind: string, aboutName: string | null, text: string, state: string}>} entries
   * @returns {string[]}
   * @throws {RangeError}
   */
  static requestLines(entries) {
    return CardEntryRules.requestEntries(entries).map((entry) => CardEntryRules.requestLine(entry));
  }

  static {
    Object.freeze(this);
  }
}
