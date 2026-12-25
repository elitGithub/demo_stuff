import { TagReader } from './TagReader.mjs';

export class TagBlock {
  static Settings = Object.freeze({
    LineSeparator: '\n',
    NoLines: Object.freeze([]),
  });

  /**
   * @param {string} tagName
   * @param {ReadonlyArray<string>} lines
   * @returns {string}
   * @throws {TypeError}
   */
  static wrap(tagName, lines) {
    const settings = TagBlock.Settings;
    return `<${tagName}>${settings.LineSeparator}${lines.join(settings.LineSeparator)}${settings.LineSeparator}</${tagName}>`;
  }

  /**
   * @param {string} tagName
   * @param {ReadonlyArray<string>} lines
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static wrapIfAny(tagName, lines) {
    if (lines.length === 0) {
      return Object.freeze([]);
    }
    return Object.freeze([TagBlock.wrap(tagName, lines)]);
  }

  /**
   * @param {string} tagName
   * @param {string} text
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static wrapTextIfAny(tagName, text) {
    return TagBlock.wrapIfAny(tagName, text.length === 0 ? TagBlock.Settings.NoLines : [text]);
  }

  /**
   * @param {string} tagName
   * @param {string} trimmedText
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static wrapIfNeeded(tagName, trimmedText) {
    const isAlreadyWrapped =
      TagReader.read(trimmedText, tagName).length === 1 &&
      TagReader.outside(trimmedText, [tagName]).length === 0;
    return isAlreadyWrapped ? trimmedText : TagBlock.wrap(tagName, [trimmedText]);
  }
}
