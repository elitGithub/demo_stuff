export class ArgumentCheck {
  static Settings = Object.freeze({
    StringSuffix: ' must be a string.',
    NonEmptyStringSuffix: ' must be a non-empty string.',
  });

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {string}
   * @throws {TypeError}
   */
  static requireString(value, fieldName) {
    if (typeof value !== 'string') {
      throw new TypeError(`${fieldName}${ArgumentCheck.Settings.StringSuffix}`);
    }
    return value;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static requireNonEmptyString(value, fieldName) {
    const stringValue = ArgumentCheck.requireString(value, fieldName);
    const trimmed = stringValue.trim();
    if (trimmed.length === 0) {
      throw new RangeError(`${fieldName}${ArgumentCheck.Settings.NonEmptyStringSuffix}`);
    }
    return trimmed;
  }

  /**
   * @param {ReadonlyArray<[unknown, string]>} fields
   * @param {string} prefix
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static requireNonEmptyStrings(fields, prefix) {
    for (const [value, fieldName] of fields) {
      ArgumentCheck.requireNonEmptyString(value, `${prefix}${fieldName}`);
    }
  }

  static {
    Object.freeze(this);
  }
}
