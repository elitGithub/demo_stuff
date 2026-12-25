import { ScribeAnswer } from '../scribe/ScribeAnswer.mjs';

export class CharacterCard {
  static Field = Object.freeze({
    Age: 'age',
    Hair: 'hair',
    Eyes: 'eyes',
    Height: 'height',
    Body: 'body',
    Face: 'face',
    Features: 'features',
    HiddenFeatures: 'hiddenFeatures',
  });

  static SpecialField = Object.freeze({
    SpeechExamples: 'speechExamples',
    HiddenFeaturesKnownBy: 'hiddenFeaturesKnownBy',
    FiledFactIds: 'filedFactIds',
  });

  static AppearanceFields = Object.freeze(Object.values(CharacterCard.Field));

  static Unknown = '?';
  static UnknownLabel = 'unknown';

  static TextFields = Object.freeze([
    'age',
    'hair',
    'eyes',
    'height',
    'body',
    'face',
    'features',
    'hiddenFeatures',
    'traits',
    'habits',
    'behavior',
    'likes',
    'dislikes',
    'sexualityOrientation',
    'sexualityKinks',
    'sexualityLikes',
    'sexualityDislikes',
    'speakingStyle',
    'speakingQuirks',
    'personalitySummary',
    'scenario',
    'characterNote',
  ]);

  /**
   * @param {Record<string, unknown>} values
   * @throws {TypeError}
   */
  constructor(values) {
    if (!CharacterCard.isPlainObject(values)) {
      throw new TypeError('card must be a plain object.');
    }
    const specialFields = CharacterCard.SpecialField;
    const knownFields = new Set([
      ...CharacterCard.TextFields,
      specialFields.SpeechExamples,
      specialFields.HiddenFeaturesKnownBy,
      specialFields.FiledFactIds,
    ]);
    for (const key of Object.keys(values)) {
      if (!knownFields.has(key)) {
        throw new TypeError(`Unsupported card field: ${key}`);
      }
    }

    for (const field of CharacterCard.TextFields) {
      const rawField = values[field];
      const fieldValue = rawField === undefined ? '' : rawField;
      if (typeof fieldValue !== 'string') {
        throw new TypeError(`${field} must be a string.`);
      }
      this[field] = CharacterCard.normalise(fieldValue);
    }

    const rawExamples = values.speechExamples;
    const speechExamples = rawExamples === undefined ? [] : rawExamples;
    if (!Array.isArray(speechExamples)) {
      throw new TypeError('speechExamples must be an array of strings.');
    }
    const exampleCopy = [...speechExamples];
    for (const entry of exampleCopy) {
      if (typeof entry !== 'string') {
        throw new TypeError('speechExamples must be an array of strings.');
      }
    }

    const rawFiled = values.filedFactIds;
    const filedFactIds = rawFiled === undefined ? {} : rawFiled;
    if (!CharacterCard.isPlainObject(filedFactIds)) {
      throw new TypeError('filedFactIds must be an object.');
    }
    if (Object.getOwnPropertySymbols(filedFactIds).length > 0) {
      throw new TypeError('filedFactIds must not have symbol keys.');
    }
    const filedCopy = { ...filedFactIds };
    for (const [field, factId] of Object.entries(filedCopy)) {
      if (!CharacterCard.AppearanceFields.includes(field)) {
        throw new TypeError(`filedFactIds has an unsupported field: ${field}`);
      }
      if (typeof factId !== 'string' || factId.length === 0) {
        throw new TypeError(`filedFactIds.${field} must be a non-empty string.`);
      }
    }

    const rawKnownBy = values.hiddenFeaturesKnownBy;
    const hiddenFeaturesKnownBy = rawKnownBy === undefined ? [] : rawKnownBy;
    if (!Array.isArray(hiddenFeaturesKnownBy)) {
      throw new TypeError('hiddenFeaturesKnownBy must be an array of non-empty strings.');
    }
    const seenKnownBy = new Set();
    const knownByCopy = [];
    for (const entry of [...hiddenFeaturesKnownBy]) {
      if (typeof entry !== 'string' || entry.trim().length === 0) {
        throw new TypeError('hiddenFeaturesKnownBy must be an array of non-empty strings.');
      }
      const trimmedEntry = entry.trim();
      if (!seenKnownBy.has(trimmedEntry)) {
        seenKnownBy.add(trimmedEntry);
        knownByCopy.push(trimmedEntry);
      }
    }

    this.speechExamples = Object.freeze(exampleCopy);
    this.hiddenFeaturesKnownBy = Object.freeze(knownByCopy);
    this.filedFactIds = Object.freeze(filedCopy);
    Object.freeze(this);
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static normalise(text) {
    return text.trim().length > 0 && !ScribeAnswer.Settings.HasContent.test(text) ? CharacterCard.Unknown : text;
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static requestValue(text) {
    return text.trim() === CharacterCard.Unknown ? CharacterCard.UnknownLabel : text;
  }

  /**
   * @returns {CharacterCard}
   * @throws {TypeError}
   */
  static empty() {
    return new CharacterCard({});
  }

  /**
   * @param {unknown} value
   * @returns {CharacterCard}
   * @throws {TypeError}
   */
  static fromObject(value) {
    if (value instanceof CharacterCard) {
      return value;
    }
    return new CharacterCard(value);
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static isPlainObject(value) {
    if (value === null || typeof value !== 'object') {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @returns {Record<string, string | Array<string> | Record<string, string>>}
   */
  toObject() {
    const result = {};
    for (const field of CharacterCard.TextFields) {
      result[field] = this[field];
    }
    result.speechExamples = [...this.speechExamples];
    result.hiddenFeaturesKnownBy = [...this.hiddenFeaturesKnownBy];
    result.filedFactIds = { ...this.filedFactIds };
    return result;
  }
}
