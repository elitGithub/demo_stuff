import fs from 'node:fs';
import path from 'node:path';
import { ArgumentCheck } from '../engine/ArgumentCheck.mjs';
import { CampaignRule } from './CampaignRule.mjs';
import { PlainObjectCheck } from './PlainObjectCheck.mjs';
import { WorldDefaultHeading } from './WorldDefaultHeading.mjs';
import { WorldDefaultSet } from './WorldDefaultSet.mjs';
import { WorldDefaultVariant } from './WorldDefaultVariant.mjs';

export class WorldDefaults {
  static Settings = Object.freeze({
    DefaultFileName: 'world-defaults.json',
    Encoding: 'utf8',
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
    KeyListsSeparator: ' or ',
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
    StringType: 'string',
    SetKeyTypeMessage: 'worldDefault must be a string or null.',
    UnknownSetKeyMessage: 'Unknown world default set: ',
    HeadingKeyTypeMessage: 'worldDefaultHeading must be a string or null.',
    UnknownHeadingKeyMessage: 'Unknown world default heading: ',
    VariantsWithoutSetMessage: 'worldDefaultVariants needs a worldDefault set.',
    VariantsTypeMessage: 'worldDefaultVariants must be a plain object.',
    HeadingWithoutVersionsMessage: 'World default set has no heading with versions: ',
    VariantTypeMessage: 'worldDefaultVariants values must be strings: ',
    UnknownVariantMessage: 'Unknown world default version: ',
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
    ArgumentCheck.requireNonEmptyString(filePath, settings.PathName);

    const parsed = JSON.parse(fs.readFileSync(filePath, settings.Encoding));
    WorldDefaults.#requireShape(parsed, settings.RootKeys);
    ArgumentCheck.requireNonEmptyString(parsed.entryNamePrefix, settings.PrefixName);
    WorldDefaults.#requireList(parsed.sets, settings.SetsName);

    const sets = [];
    const setKeys = new Set();
    for (const set of parsed.sets) {
      WorldDefaults.#requireEntry(set, settings.SetKeys);
      WorldDefaults.#requireList(set.headings, settings.HeadingsName);
      WorldDefaults.#requireUnique(setKeys, set.key, settings.DuplicateSetMessage);

      const headings = [];
      const headingKeys = new Set();
      const headingLabels = new Set();
      for (const heading of set.headings) {
        WorldDefaults.#requireEntry(heading, settings.TextHeadingKeys, settings.VariantHeadingKeys);
        WorldDefaults.#requireUnique(headingKeys, heading.key, settings.DuplicateHeadingKeyMessage);
        WorldDefaults.#requireUnique(headingLabels, heading.label.toLowerCase(), settings.DuplicateHeadingLabelMessage);

        let text = null;
        const variants = [];
        if (Object.hasOwn(heading, settings.VariantsKey)) {
          WorldDefaults.#requireList(heading.variants, settings.VariantsKey);
          const variantKeys = new Set();
          for (const variant of heading.variants) {
            WorldDefaults.#requireEntry(variant, settings.VariantKeys);
            ArgumentCheck.requireNonEmptyString(variant.text, settings.TextName);
            WorldDefaults.#requireUnique(variantKeys, variant.key, settings.DuplicateVariantMessage);
            variants.push(new WorldDefaultVariant({ key: variant.key, label: variant.label, text: variant.text }));
          }
        } else {
          ArgumentCheck.requireNonEmptyString(heading.text, settings.TextName);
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
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  requireSetKey(value) {
    const settings = WorldDefaults.Settings;
    return WorldDefaults.#requireStoredKey(
      value,
      (setKey) => this.setByKey(setKey),
      settings.SetKeyTypeMessage,
      settings.UnknownSetKeyMessage,
    );
  }

  /**
   * @param {unknown} value
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  requireHeadingKey(value) {
    const settings = WorldDefaults.Settings;
    return WorldDefaults.#requireStoredKey(
      value,
      (headingKey) => this.headingByKey(headingKey),
      settings.HeadingKeyTypeMessage,
      settings.UnknownHeadingKeyMessage,
    );
  }

  /**
   * @param {?string} setKey
   * @param {unknown} variants
   * @returns {Readonly<Record<string, string>>}
   * @throws {TypeError | RangeError}
   */
  requireVariants(setKey, variants) {
    const settings = WorldDefaults.Settings;
    if (variants === undefined) {
      return Object.freeze({});
    }
    if (setKey === null) {
      throw new RangeError(settings.VariantsWithoutSetMessage);
    }
    if (!CampaignRule.isPlainObject(variants)) {
      throw new TypeError(settings.VariantsTypeMessage);
    }
    const set = this.setByKey(setKey);
    for (const headingKey of Reflect.ownKeys(variants)) {
      const heading = set.headingByKey(headingKey);
      if (heading === null || heading.variants.length === settings.EmptyLength) {
        throw new TypeError(`${settings.HeadingWithoutVersionsMessage}${String(headingKey)}`);
      }
      const variantKey = variants[headingKey];
      if (typeof variantKey !== settings.StringType) {
        throw new TypeError(`${settings.VariantTypeMessage}${heading.key}`);
      }
      if (!heading.variants.some((variant) => variant.key === variantKey)) {
        throw new RangeError(`${settings.UnknownVariantMessage}${variantKey}`);
      }
    }
    return Object.freeze({ ...variants });
  }

  /**
   * @param {unknown} value
   * @param {(key: string) => object | null} find
   * @param {string} typeMessage
   * @param {string} unknownMessage
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  static #requireStoredKey(value, find, typeMessage, unknownMessage) {
    if (value === null) {
      return null;
    }
    if (typeof value !== WorldDefaults.Settings.StringType) {
      throw new TypeError(typeMessage);
    }
    if (find(value) === null) {
      throw new RangeError(`${unknownMessage}${value}`);
    }
    return value;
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
    const matches = keyLists.some((expected) => PlainObjectCheck.hasExactKeys(value, expected));
    if (!matches) {
      const described = keyLists.map((expected) => expected.join(WorldDefaults.Settings.KeysSeparator));
      throw new TypeError(`${WorldDefaults.Settings.KeysMessage}${described.join(WorldDefaults.Settings.KeyListsSeparator)}`);
    }
  }

  /**
   * @param {unknown} value
   * @param {...ReadonlyArray<string>} keyLists
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #requireEntry(value, ...keyLists) {
    WorldDefaults.#requireShape(value, ...keyLists);
    ArgumentCheck.requireNonEmptyString(value.key, WorldDefaults.Settings.KeyName);
    ArgumentCheck.requireNonEmptyString(value.label, WorldDefaults.Settings.LabelName);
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
