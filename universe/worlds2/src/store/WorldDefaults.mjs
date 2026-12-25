import fs from 'node:fs';
import path from 'node:path';
import { CampaignRule } from './CampaignRule.mjs';
import { WorldDefaultHeading } from './WorldDefaultHeading.mjs';
import { WorldDefaultSet } from './WorldDefaultSet.mjs';
import { WorldDefaultVariant } from './WorldDefaultVariant.mjs';

export class WorldDefaults {
  static Settings = Object.freeze({
    DefaultFileName: 'world-defaults.json',
    Encoding: 'utf8',
    StringType: 'string',
    EmptyLength: 0,
    OptionKeys: Object.freeze(['filePath']),
    RootKeys: Object.freeze(['entryNamePrefix', 'sets']),
    SetKeys: Object.freeze(['key', 'label', 'headings']),
    TextHeadingKeys: Object.freeze(['key', 'label', 'text']),
    VariantHeadingKeys: Object.freeze(['key', 'label', 'variants']),
    VariantKeys: Object.freeze(['key', 'label', 'text']),
    VariantsKey: 'variants',
    OptionsMessage: 'WorldDefaults options must be a plain object with no key but filePath.',
    ObjectMessage: 'World defaults file entries must be plain objects.',
    KeysMessage: 'World defaults file entry must have exactly the keys: ',
    KeysSeparator: ', ',
    TextTypeMessage: 'World defaults value must be a string: ',
    TextEmptyMessage: 'World defaults value must not be empty: ',
    ListTypeMessage: 'World defaults value must be an array: ',
    ListEmptyMessage: 'World defaults array must not be empty: ',
    DuplicateSetMessage: 'World defaults file repeats a set key: ',
    DuplicateHeadingKeyMessage: 'World defaults set repeats a heading key: ',
    DuplicateHeadingLabelMessage: 'World defaults set repeats a heading label: ',
    DuplicateVariantMessage: 'World defaults heading repeats a version key: ',
    PathName: 'filePath',
    PrefixName: 'entryNamePrefix',
    SetsName: 'sets',
    HeadingsName: 'headings',
    KeyName: 'key',
    LabelName: 'label',
    TextName: 'text',
  });

  #entryNamePrefix;
  #sets;

  /**
   * @param {{filePath?: string}} [options]
   * @throws {TypeError | RangeError | Error}
   */
  constructor(options = {}) {
    const settings = WorldDefaults.Settings;
    if (!CampaignRule.isPlainObject(options) || !Object.keys(options).every((key) => settings.OptionKeys.includes(key))) {
      throw new TypeError(settings.OptionsMessage);
    }
    const { filePath = path.resolve(import.meta.dirname, settings.DefaultFileName) } = options;
    WorldDefaults.#requireText(filePath, settings.PathName);

    const parsed = JSON.parse(fs.readFileSync(filePath, settings.Encoding));
    WorldDefaults.#requireShape(parsed, settings.RootKeys);
    WorldDefaults.#requireText(parsed.entryNamePrefix, settings.PrefixName);
    WorldDefaults.#requireList(parsed.sets, settings.SetsName);

    const sets = [];
    const setKeys = new Set();
    for (const set of parsed.sets) {
      WorldDefaults.#requireShape(set, settings.SetKeys);
      WorldDefaults.#requireText(set.key, settings.KeyName);
      WorldDefaults.#requireText(set.label, settings.LabelName);
      WorldDefaults.#requireList(set.headings, settings.HeadingsName);
      WorldDefaults.#requireUnique(setKeys, set.key, settings.DuplicateSetMessage);

      const headings = [];
      const headingKeys = new Set();
      const headingLabels = new Set();
      for (const heading of set.headings) {
        WorldDefaults.#requireShape(heading, settings.TextHeadingKeys, settings.VariantHeadingKeys);
        WorldDefaults.#requireText(heading.key, settings.KeyName);
        WorldDefaults.#requireText(heading.label, settings.LabelName);
        WorldDefaults.#requireUnique(headingKeys, heading.key, settings.DuplicateHeadingKeyMessage);
        WorldDefaults.#requireUnique(headingLabels, heading.label.toLowerCase(), settings.DuplicateHeadingLabelMessage);

        let text = null;
        const variants = [];
        if (Object.hasOwn(heading, settings.VariantsKey)) {
          WorldDefaults.#requireList(heading.variants, settings.VariantsKey);
          const variantKeys = new Set();
          for (const variant of heading.variants) {
            WorldDefaults.#requireShape(variant, settings.VariantKeys);
            WorldDefaults.#requireText(variant.key, settings.KeyName);
            WorldDefaults.#requireText(variant.label, settings.LabelName);
            WorldDefaults.#requireText(variant.text, settings.TextName);
            WorldDefaults.#requireUnique(variantKeys, variant.key, settings.DuplicateVariantMessage);
            variants.push(new WorldDefaultVariant({ key: variant.key, label: variant.label, text: variant.text }));
          }
        } else {
          WorldDefaults.#requireText(heading.text, settings.TextName);
          text = heading.text;
        }
        headings.push(new WorldDefaultHeading({ key: heading.key, label: heading.label, text, variants }));
      }
      sets.push(new WorldDefaultSet({ key: set.key, label: set.label, headings }));
    }
    this.#entryNamePrefix = parsed.entryNamePrefix;
    this.#sets = Object.freeze(sets);
  }

  /**
   * @returns {ReadonlyArray<WorldDefaultSet>}
   */
  list() {
    return this.#sets;
  }

  /**
   * @param {string} setKey
   * @returns {WorldDefaultSet | null}
   */
  setByKey(setKey) {
    return this.#sets.find((set) => set.key === setKey) ?? null;
  }

  /**
   * @param {string} headingKey
   * @returns {WorldDefaultHeading | null}
   */
  headingByKey(headingKey) {
    for (const set of this.#sets) {
      const heading = set.headingByKey(headingKey);
      if (heading !== null) {
        return heading;
      }
    }
    return null;
  }

  /**
   * @param {WorldDefaultHeading} heading
   * @returns {string}
   */
  entryTerm(heading) {
    return `${this.#entryNamePrefix}${heading.label}`;
  }

  /**
   * @param {unknown} value
   * @param {...ReadonlyArray<string>} keyLists
   * @returns {void}
   * @throws {TypeError}
   */
  static #requireShape(value, ...keyLists) {
    if (!CampaignRule.isPlainObject(value)) {
      throw new TypeError(WorldDefaults.Settings.ObjectMessage);
    }
    const keys = Object.keys(value);
    const matches = keyLists.some((expected) => keys.length === expected.length && expected.every((key) => keys.includes(key)));
    if (!matches) {
      const described = keyLists.map((expected) => expected.join(WorldDefaults.Settings.KeysSeparator));
      throw new TypeError(`${WorldDefaults.Settings.KeysMessage}${described.join(WorldDefaults.Settings.KeysSeparator)}`);
    }
  }

  /**
   * @param {unknown} value
   * @param {string} name
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #requireText(value, name) {
    if (typeof value !== WorldDefaults.Settings.StringType) {
      throw new TypeError(`${WorldDefaults.Settings.TextTypeMessage}${name}`);
    }
    if (value.trim().length === WorldDefaults.Settings.EmptyLength) {
      throw new RangeError(`${WorldDefaults.Settings.TextEmptyMessage}${name}`);
    }
  }

  /**
   * @param {unknown} value
   * @param {string} name
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #requireList(value, name) {
    if (!Array.isArray(value)) {
      throw new TypeError(`${WorldDefaults.Settings.ListTypeMessage}${name}`);
    }
    if (value.length === WorldDefaults.Settings.EmptyLength) {
      throw new RangeError(`${WorldDefaults.Settings.ListEmptyMessage}${name}`);
    }
  }

  /**
   * @param {Set<string>} seen
   * @param {string} value
   * @param {string} message
   * @returns {void}
   * @throws {RangeError}
   */
  static #requireUnique(seen, value, message) {
    if (seen.has(value)) {
      throw new RangeError(`${message}${value}`);
    }
    seen.add(value);
  }
}
