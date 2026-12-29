export class ArgumentCheck {
  static Settings = Object.freeze({
    StringType: 'string',
    ObjectType: 'object',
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
    if (typeof value !== ArgumentCheck.Settings.StringType) {
      throw new TypeError(`${fieldName}${ArgumentCheck.Settings.StringSuffix}`);
    }
    return value;
  }

  /**
   * @param {unknown} value
   * @param {string} errorMessage
   * @returns {string | null}
   * @throws {TypeError}
   */
  static requireNullableString(value, errorMessage) {
    if (value === undefined || value === null) {
      return null;
    }
    if (typeof value !== ArgumentCheck.Settings.StringType) {
      throw new TypeError(errorMessage);
    }
    return value;
  }

  /**
   * @param {unknown} value
   * @param {readonly string[]} allowedKeys
   * @param {string} invalidError
   * @param {string} unknownPrefix
   * @returns {Record<string, unknown>}
   * @throws {TypeError}
   */
  static requirePlainOptions(value, allowedKeys, invalidError, unknownPrefix) {
    const settings = ArgumentCheck.Settings;
    const prototype =
      value !== null && typeof value === settings.ObjectType && !Array.isArray(value)
        ? Object.getPrototypeOf(value)
        : undefined;
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(invalidError);
    }
    for (const optionKey of Reflect.ownKeys(value)) {
      if (!allowedKeys.includes(optionKey)) {
        throw new TypeError(`${unknownPrefix}${String(optionKey)}`);
      }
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
