import { ArgumentCheck } from '../engine/ArgumentCheck.mjs';

export class EnumNames {
  static Settings = Object.freeze({
    TextField: 'text',
  });

  /**
   * @param {ReadonlyArray<string>} values
   * @param {(value: string) => string} label
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  static find(values, label, text) {
    const wanted = ArgumentCheck.requireString(text, EnumNames.Settings.TextField).trim().toLowerCase();
    return values.find((value) => label(value).toLowerCase() === wanted) ?? null;
  }

  static {
    Object.freeze(this);
  }
}
