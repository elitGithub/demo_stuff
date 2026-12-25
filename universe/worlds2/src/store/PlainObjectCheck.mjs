import { EncounterConfig } from './EncounterConfig.mjs';

export class PlainObjectCheck {
  static Settings = Object.freeze({
    Zero: 0,
    Messages: Object.freeze({
      MustBePlainObject: ' must be a plain object.',
      MustNotHaveSymbols: ' must not have symbol keys.',
      UnsupportedFieldPrefix: 'Unsupported ',
      UnsupportedFieldJoin: ' field: ',
    }),
  });

  /**
   * @param {unknown} value
   * @param {string} label
   * @param {ReadonlyArray<string> | null} [allowedKeys]
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static assert(value, label, allowedKeys = null) {
    const settings = PlainObjectCheck.Settings;
    const messages = settings.Messages;
    if (!EncounterConfig.isPlainObject(value)) {
      throw new TypeError(`${label}${messages.MustBePlainObject}`);
    }
    if (Object.getOwnPropertySymbols(value).length > settings.Zero) {
      throw new TypeError(`${label}${messages.MustNotHaveSymbols}`);
    }
    if (allowedKeys !== null) {
      const allowedSet = new Set(allowedKeys);
      for (const key of Object.keys(value)) {
        if (!allowedSet.has(key)) {
          throw new RangeError(`${messages.UnsupportedFieldPrefix}${label}${messages.UnsupportedFieldJoin}${key}`);
        }
      }
    }
  }

  /**
   * @param {object} value
   * @param {ReadonlyArray<string>} expectedKeys
   * @returns {boolean}
   */
  static hasExactKeys(value, expectedKeys) {
    const keys = Object.keys(value);
    return keys.length === expectedKeys.length && expectedKeys.every((key) => keys.includes(key));
  }
}
