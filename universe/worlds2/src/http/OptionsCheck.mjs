export class OptionsCheck {
  static #Settings = Object.freeze({
    ObjectType: 'object',
    InvalidOptionsSuffix: ' options must be a plain object.',
    UnknownOptionPrefix: 'Unsupported ',
    UnknownOptionJoin: ' option: ',
  });

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} label
   * @returns {void}
   * @throws {TypeError}
   */
  static assert(options, allowedKeys, label) {
    const settings = OptionsCheck.#Settings;
    if (options === null || typeof options !== settings.ObjectType || Array.isArray(options)) {
      throw new TypeError(`${label}${settings.InvalidOptionsSuffix}`);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(`${label}${settings.InvalidOptionsSuffix}`);
    }
    for (const key of Reflect.ownKeys(options)) {
      if (!allowedKeys.includes(key)) {
        throw new TypeError(`${settings.UnknownOptionPrefix}${label}${settings.UnknownOptionJoin}${String(key)}`);
      }
    }
  }
}
