import fs from 'node:fs';
import path from 'node:path';
import { ArgumentCheck } from '../engine/ArgumentCheck.mjs';
import { PlainObjectCheck } from './PlainObjectCheck.mjs';
import { WorldDefaultHeading } from './WorldDefaultHeading.mjs';
import { WorldDefaultPool } from './WorldDefaultPool.mjs';
import { WorldDefaultSet } from './WorldDefaultSet.mjs';
import { WorldDefaultVariant } from './WorldDefaultVariant.mjs';
import { SceneSetting } from './enums/SceneSetting.mjs';

export class WorldDefaults {
  static Settings = Object.freeze({
    DefaultFileName: 'world-defaults.json',
    Encoding: 'utf8',
    EmptyLength: 0,
    MinPositiveInteger: 1,
    MaxPoolsPerCampaign: 32,
    MinPoolLabelLength: 1,
    MaxPoolLabelLength: 60,
    MinLinesPerPool: 1,
    MaxLinesPerPool: 50,
    MinLineLength: 1,
    MaxLineLength: 240,
    LabelForbiddenPattern: /[\p{Cc}<>|]/u,
    LineForbiddenPattern: /[\p{Cc}<>]/u,
    NoneLabel: 'none',
    OptionKeys: Object.freeze(['filePath']),
    RootKeys: Object.freeze(['entryNamePrefix', 'openingDealCount', 'turnDealCount', 'sets']),
    SetKeys: Object.freeze(['key', 'label', 'headings', 'pools', 'explicit']),
    ExplicitOverlayKeys: Object.freeze(['headings', 'pools']),
    PoolKeys: Object.freeze(['label', 'setting', 'lines']),
    NormalizePoolsOptionKeys: Object.freeze(['requireNonEmpty']),
    TextHeadingKeys: Object.freeze(['key', 'label', 'text']),
    VariantHeadingKeys: Object.freeze(['key', 'label', 'variants']),
    VariantKeys: Object.freeze(['key', 'label', 'text']),
    VariantsKey: 'variants',
    OptionsMessage: 'WorldDefaults options must be a plain object with no key but filePath.',
    NormalizePoolsOptionsMessage: 'normalizePools options must be a plain object with no key but requireNonEmpty.',
    RequireNonEmptyTypeMessage: 'normalizePools requireNonEmpty must be a boolean.',
    ObjectMessage: 'World defaults file entries must be plain objects.',
    KeysMessage: 'World defaults file entry must have exactly the keys: ',
    KeysSeparator: ', ',
    KeyListsSeparator: ' or ',
    ListTypeMessage: 'World defaults value must be an array: ',
    ListEmptyMessage: 'World defaults array must not be empty: ',
    DuplicateSetMessage: 'World defaults file repeats a set key: ',
    DuplicateHeadingKeyMessage: 'World defaults set repeats a heading key: ',
    DuplicateHeadingLabelMessage: 'World defaults set repeats a heading label: ',
    ExplicitDuplicateHeadingKeyMessage: 'World defaults explicit overlay repeats a heading key: ',
    ExplicitDuplicateHeadingLabelMessage: 'World defaults explicit overlay repeats a heading label: ',
    ExplicitVariantOverrideMessage: 'World defaults explicit overlay must not override a heading with versions: ',
    ExplicitOverrideLabelMismatchMessage: 'World defaults explicit overlay heading label must match base heading: ',
    ExplicitLabelCollisionMessage: 'World defaults explicit overlay heading label collides with base heading: ',
    ExplicitPoolParityMessage: 'World defaults explicit pools must match base pools in length, label, and setting: ',
    DuplicateVariantMessage: 'World defaults heading repeats a version key: ',
    PositiveIntTypeSuffix: ' must be a number.',
    PositiveIntRangeSuffix: ' must be a positive integer.',
    PoolsTypeMessage: 'streetLifePools must be an array.',
    PoolsEmptyMessage: 'streetLifePools must not be empty.',
    PoolsMaxMessage: 'streetLifePools must contain at most 32 pools.',
    PoolObjectMessage: 'Each street life pool must be a plain object with exactly the keys: label, setting, lines.',
    PoolLabelTypeMessage: 'Street life pool label must be a string.',
    PoolLabelWellFormedMessage: 'Street life pool label must be well-formed text.',
    PoolLabelForbiddenMessage: 'Street life pool label must not contain <, >, |, or control characters.',
    PoolLabelLengthMessage: 'Street life pool label must be 1 to 60 characters.',
    PoolLabelNoneMessage: 'Street life pool label must not be "none".',
    DuplicatePoolLabelMessage: 'Street life pools must not repeat a label: ',
    PoolSettingTypeMessage: 'Street life pool setting must be a string.',
    PoolSettingRangeMessage: 'Street life pool setting must be a valid SceneSetting: ',
    PoolLinesTypeMessage: 'Street life pool lines must be an array.',
    PoolLinesRangeMessage: 'Street life pool lines must contain 1 to 50 entries.',
    PoolLineTypeMessage: 'Each street life pool line must be a string.',
    PoolLineWellFormedMessage: 'Each street life pool line must be well-formed text.',
    PoolLineForbiddenMessage: 'Each street life pool line must not contain <, >, or control characters.',
    PoolLineLengthMessage: 'Each street life pool line must be 1 to 240 characters.',
    PathName: 'filePath',
    PrefixName: 'entryNamePrefix',
    OpeningDealCountName: 'openingDealCount',
    TurnDealCountName: 'turnDealCount',
    SetsName: 'sets',
    HeadingsName: 'headings',
    ExplicitHeadingsName: 'explicit.headings',
    KeyName: 'key',
    LabelName: 'label',
    TextName: 'text',
    StringType: 'string',
    ObjectType: 'object',
    NumberType: 'number',
    BooleanType: 'boolean',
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
  #openingDealCount;
  #turnDealCount;
  #sets;

  /**
   * @param {{filePath?: string}} [options]
   * @throws {TypeError | RangeError | Error}
   */
  constructor(options = {}) {
    const settings = WorldDefaults.Settings;
    if (
      !WorldDefaults.#isStrictPlainObject(options) ||
      !Reflect.ownKeys(options).every((key) => settings.OptionKeys.includes(key))
    ) {
      throw new TypeError(settings.OptionsMessage);
    }
    const { filePath = path.resolve(import.meta.dirname, settings.DefaultFileName) } = options;
    ArgumentCheck.requireNonEmptyString(filePath, settings.PathName);

    const parsed = JSON.parse(fs.readFileSync(filePath, settings.Encoding));
    WorldDefaults.#requireShape(parsed, settings.RootKeys);
    ArgumentCheck.requireNonEmptyString(parsed.entryNamePrefix, settings.PrefixName);
    const openingDealCount = WorldDefaults.#requirePositiveInteger(
      parsed.openingDealCount,
      settings.OpeningDealCountName,
    );
    const turnDealCount = WorldDefaults.#requirePositiveInteger(
      parsed.turnDealCount,
      settings.TurnDealCountName,
    );
    WorldDefaults.#requireList(parsed.sets, settings.SetsName);

    const sets = [];
    const setKeys = new Set();
    for (const set of parsed.sets) {
      WorldDefaults.#requireEntry(set, settings.SetKeys);
      WorldDefaults.#requireList(set.headings, settings.HeadingsName);
      WorldDefaults.#requireUnique(setKeys, set.key, settings.DuplicateSetMessage);

      const headings = [];
      const baseHeadingsByKey = new Map();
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
        const builtHeading = new WorldDefaultHeading({ key: heading.key, label: heading.label, text, variants });
        headings.push(builtHeading);
        baseHeadingsByKey.set(builtHeading.key, builtHeading);
      }
      const pools = WorldDefaults.normalizePools(set.pools, { requireNonEmpty: true });

      WorldDefaults.#requireShape(set.explicit, settings.ExplicitOverlayKeys);
      WorldDefaults.#requireList(set.explicit.headings, settings.ExplicitHeadingsName);
      const explicitHeadings = [];
      const explicitHeadingKeys = new Set();
      const explicitHeadingLabels = new Set();
      for (const explicitHeading of set.explicit.headings) {
        WorldDefaults.#requireEntry(explicitHeading, settings.TextHeadingKeys);
        ArgumentCheck.requireNonEmptyString(explicitHeading.text, settings.TextName);
        WorldDefaults.#requireUnique(
          explicitHeadingKeys,
          explicitHeading.key,
          settings.ExplicitDuplicateHeadingKeyMessage,
        );
        const foldedExplicitLabel = explicitHeading.label.toLowerCase();
        WorldDefaults.#requireUnique(
          explicitHeadingLabels,
          foldedExplicitLabel,
          settings.ExplicitDuplicateHeadingLabelMessage,
        );
        const baseHeading = baseHeadingsByKey.get(explicitHeading.key) ?? null;
        if (baseHeading !== null) {
          if (baseHeading.variants.length > settings.EmptyLength) {
            throw new RangeError(`${settings.ExplicitVariantOverrideMessage}${explicitHeading.key}`);
          }
          if (baseHeading.label !== explicitHeading.label) {
            throw new RangeError(`${settings.ExplicitOverrideLabelMismatchMessage}${explicitHeading.key}`);
          }
        } else if (headingLabels.has(foldedExplicitLabel)) {
          throw new RangeError(`${settings.ExplicitLabelCollisionMessage}${explicitHeading.label}`);
        }
        explicitHeadings.push(
          new WorldDefaultHeading({
            key: explicitHeading.key,
            label: explicitHeading.label,
            text: explicitHeading.text,
            variants: [],
          }),
        );
      }
      const explicitPools = WorldDefaults.normalizePools(set.explicit.pools, { requireNonEmpty: true });
      if (explicitPools.length !== pools.length) {
        throw new RangeError(`${settings.ExplicitPoolParityMessage}${set.key}`);
      }
      for (let poolIndex = settings.EmptyLength; poolIndex < pools.length; poolIndex += settings.MinPositiveInteger) {
        if (
          explicitPools[poolIndex].label !== pools[poolIndex].label ||
          explicitPools[poolIndex].setting !== pools[poolIndex].setting
        ) {
          throw new RangeError(`${settings.ExplicitPoolParityMessage}${set.key}`);
        }
      }
      sets.push(new WorldDefaultSet({ key: set.key, label: set.label, headings, pools, explicitHeadings, explicitPools }));
    }
    this.#entryNamePrefix = parsed.entryNamePrefix;
    this.#openingDealCount = openingDealCount;
    this.#turnDealCount = turnDealCount;
    this.#sets = Object.freeze(sets);
  }

  /**
   * @returns {number}
   */
  get openingDealCount() {
    return this.#openingDealCount;
  }

  /**
   * @returns {number}
   */
  get turnDealCount() {
    return this.#turnDealCount;
  }

  /**
   * @param {unknown} rawPools
   * @param {{requireNonEmpty?: boolean}} [options]
   * @returns {ReadonlyArray<WorldDefaultPool>}
   * @throws {TypeError | RangeError}
   */
  static normalizePools(rawPools, options = {}) {
    const settings = WorldDefaults.Settings;
    if (
      !WorldDefaults.#isStrictPlainObject(options) ||
      !Reflect.ownKeys(options).every((key) => settings.NormalizePoolsOptionKeys.includes(key))
    ) {
      throw new TypeError(settings.NormalizePoolsOptionsMessage);
    }
    const { requireNonEmpty = false } = options;
    if (typeof requireNonEmpty !== settings.BooleanType) {
      throw new TypeError(settings.RequireNonEmptyTypeMessage);
    }
    if (!Array.isArray(rawPools)) {
      throw new TypeError(settings.PoolsTypeMessage);
    }
    if (requireNonEmpty && rawPools.length === settings.EmptyLength) {
      throw new RangeError(settings.PoolsEmptyMessage);
    }
    if (rawPools.length > settings.MaxPoolsPerCampaign) {
      throw new RangeError(settings.PoolsMaxMessage);
    }
    const normalized = [];
    const seenLabels = new Set();
    for (const rawPool of rawPools) {
      if (!WorldDefaults.#isStrictPlainObject(rawPool) && !(rawPool instanceof WorldDefaultPool)) {
        throw new TypeError(settings.PoolObjectMessage);
      }
      const ownKeys = Reflect.ownKeys(rawPool);
      const hasExactKeys =
        ownKeys.length === settings.PoolKeys.length &&
        settings.PoolKeys.every((expectedKey) => Object.hasOwn(rawPool, expectedKey));
      if (!hasExactKeys) {
        throw new TypeError(settings.PoolObjectMessage);
      }
      if (typeof rawPool.label !== settings.StringType) {
        throw new TypeError(settings.PoolLabelTypeMessage);
      }
      if (!rawPool.label.isWellFormed()) {
        throw new RangeError(settings.PoolLabelWellFormedMessage);
      }
      if (settings.LabelForbiddenPattern.test(rawPool.label)) {
        throw new RangeError(settings.PoolLabelForbiddenMessage);
      }
      const label = rawPool.label.trim();
      const labelLength = Array.from(label).length;
      if (labelLength < settings.MinPoolLabelLength || labelLength > settings.MaxPoolLabelLength) {
        throw new RangeError(settings.PoolLabelLengthMessage);
      }
      const foldedLabel = label.toLowerCase();
      if (foldedLabel === settings.NoneLabel) {
        throw new RangeError(settings.PoolLabelNoneMessage);
      }
      WorldDefaults.#requireUnique(seenLabels, foldedLabel, settings.DuplicatePoolLabelMessage);

      if (typeof rawPool.setting !== settings.StringType) {
        throw new TypeError(settings.PoolSettingTypeMessage);
      }
      if (!SceneSetting.AllValues.includes(rawPool.setting)) {
        throw new RangeError(`${settings.PoolSettingRangeMessage}${rawPool.setting}`);
      }

      if (!Array.isArray(rawPool.lines)) {
        throw new TypeError(settings.PoolLinesTypeMessage);
      }
      if (rawPool.lines.length < settings.MinLinesPerPool || rawPool.lines.length > settings.MaxLinesPerPool) {
        throw new RangeError(settings.PoolLinesRangeMessage);
      }
      const seenLines = new Set();
      const lines = [];
      for (const rawLine of rawPool.lines) {
        if (typeof rawLine !== settings.StringType) {
          throw new TypeError(settings.PoolLineTypeMessage);
        }
        if (!rawLine.isWellFormed()) {
          throw new RangeError(settings.PoolLineWellFormedMessage);
        }
        if (settings.LineForbiddenPattern.test(rawLine)) {
          throw new RangeError(settings.PoolLineForbiddenMessage);
        }
        const trimmedLine = rawLine.trim();
        const lineLength = Array.from(trimmedLine).length;
        if (lineLength < settings.MinLineLength || lineLength > settings.MaxLineLength) {
          throw new RangeError(settings.PoolLineLengthMessage);
        }
        const foldedLine = trimmedLine.toLowerCase();
        if (seenLines.has(foldedLine)) {
          continue;
        }
        seenLines.add(foldedLine);
        lines.push(trimmedLine);
      }
      normalized.push(new WorldDefaultPool({ label, setting: rawPool.setting, lines }));
    }
    return Object.freeze(normalized);
  }

  /**
   * @param {ReadonlyArray<{label: string, setting: string, lines: ReadonlyArray<string>}>} leftPools
   * @param {ReadonlyArray<{label: string, setting: string, lines: ReadonlyArray<string>}>} rightPools
   * @returns {boolean}
   */
  static poolsEqual(leftPools, rightPools) {
    const settings = WorldDefaults.Settings;
    if (!Array.isArray(leftPools) || !Array.isArray(rightPools)) {
      return false;
    }
    if (leftPools.length !== rightPools.length) {
      return false;
    }
    for (let poolIndex = settings.EmptyLength; poolIndex < leftPools.length; poolIndex += settings.MinPositiveInteger) {
      const leftPool = leftPools[poolIndex];
      const rightPool = rightPools[poolIndex];
      if (
        !leftPool ||
        !rightPool ||
        typeof leftPool.label !== settings.StringType ||
        typeof rightPool.label !== settings.StringType ||
        leftPool.label.trim() !== rightPool.label.trim() ||
        leftPool.setting !== rightPool.setting ||
        !Array.isArray(leftPool.lines) ||
        !Array.isArray(rightPool.lines) ||
        leftPool.lines.length !== rightPool.lines.length
      ) {
        return false;
      }
      for (let lineIndex = settings.EmptyLength; lineIndex < leftPool.lines.length; lineIndex += settings.MinPositiveInteger) {
        const leftLine = leftPool.lines[lineIndex];
        const rightLine = rightPool.lines[lineIndex];
        if (
          typeof leftLine !== settings.StringType ||
          typeof rightLine !== settings.StringType ||
          leftLine.trim() !== rightLine.trim()
        ) {
          return false;
        }
      }
    }
    return true;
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
      const heading = set.headingByKey(headingKey) ?? set.headingByKey(headingKey, true);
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
    if (!WorldDefaults.#isStrictPlainObject(variants)) {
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
   * @returns {boolean}
   */
  static #isStrictPlainObject(value) {
    if (typeof value !== WorldDefaults.Settings.ObjectType || value === null || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {unknown} value
   * @param {...ReadonlyArray<string>} keyLists
   * @returns {void}
   * @throws {TypeError}
   */
  static #requireShape(value, ...keyLists) {
    if (!WorldDefaults.#isStrictPlainObject(value)) {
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
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {number}
   * @throws {TypeError | RangeError}
   */
  static #requirePositiveInteger(value, fieldName) {
    const settings = WorldDefaults.Settings;
    if (typeof value !== settings.NumberType) {
      throw new TypeError(`${fieldName}${settings.PositiveIntTypeSuffix}`);
    }
    if (!Number.isInteger(value) || value < settings.MinPositiveInteger) {
      throw new RangeError(`${fieldName}${settings.PositiveIntRangeSuffix}`);
    }
    return value;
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
