import assert from 'node:assert/strict';

export class OptionsContract {
  static #Settings = Object.freeze({
    NonObjects: Object.freeze([undefined, null, 'text', 123, Object.freeze([]), Object.freeze(new Date())]),
    UnknownKeyOptions: Object.freeze({ unknown: true }),
  });

  /**
   * @param {(options: unknown) => object} construct
   * @param {Readonly<Record<string, unknown>>} validOptions
   * @returns {void}
   * @throws {assert.AssertionError}
   */
  static assertRejectsBadOptions(construct, validOptions) {
    const settings = OptionsContract.#Settings;
    assert.doesNotThrow(() => construct(validOptions));
    for (const options of [...settings.NonObjects, { ...validOptions, ...settings.UnknownKeyOptions }]) {
      assert.throws(() => construct(options), TypeError);
    }
  }

  static {
    Object.freeze(this);
  }
}
