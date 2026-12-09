import { BusyLevel } from './enums/BusyLevel.mjs';
import { Daylight } from './enums/Daylight.mjs';
import { SceneSetting } from './enums/SceneSetting.mjs';

export class EncounterConfig {
  static Settings = Object.freeze({
    MaxWeightedEntries: 30,
    MaxLabelLength: 80,
    MinWeight: 1,
    MaxWeight: 10000,
    MinTableOdds: 0,
    MaxTableOdds: 10000,
    MinGroupSize: 1,
    MaxGroupSize: 12,
    DefaultGroupSizeMin: 1,
    DefaultGroupSizeMax: 3,
    MaxRegionNotesLength: 1000,
    MaxForcedRelationLength: 200,
    ForcedRelationPresets: Object.freeze([
      'Hostile',
      'Friendly',
      'Friendly + attracted to the player',
      'Wary / guarded',
    ]),
    DefaultEncounterTable: Object.freeze({
      [BusyLevel.Empty]: Object.freeze({
        [SceneSetting.Indoors]: Object.freeze({ [Daylight.Day]: 30, [Daylight.Night]: 40 }),
        [SceneSetting.Outdoors]: Object.freeze({ [Daylight.Day]: 20, [Daylight.Night]: 30 }),
      }),
      [BusyLevel.Sparse]: Object.freeze({
        [SceneSetting.Indoors]: Object.freeze({ [Daylight.Day]: 15, [Daylight.Night]: 20 }),
        [SceneSetting.Outdoors]: Object.freeze({ [Daylight.Day]: 12, [Daylight.Night]: 15 }),
      }),
      [BusyLevel.Busy]: Object.freeze({
        [SceneSetting.Indoors]: Object.freeze({ [Daylight.Day]: 8, [Daylight.Night]: 12 }),
        [SceneSetting.Outdoors]: Object.freeze({ [Daylight.Day]: 6, [Daylight.Night]: 10 }),
      }),
      [BusyLevel.Packed]: Object.freeze({
        [SceneSetting.Indoors]: Object.freeze({ [Daylight.Day]: 5, [Daylight.Night]: 6 }),
        [SceneSetting.Outdoors]: Object.freeze({ [Daylight.Day]: 4, [Daylight.Night]: 5 }),
      }),
    }),
    ControlOrTagPattern: /[\p{Cc}<>]/u,
    WeightedFields: Object.freeze(['species', 'genders', 'ageBrackets', 'stances']),
    AllowedKeys: Object.freeze([
      'species',
      'genders',
      'ageBrackets',
      'stances',
      'groupSizeMin',
      'groupSizeMax',
      'regionNotes',
      'forcedRelation',
      'encounterTable',
    ]),
    EntryKeys: Object.freeze(['label', 'weight']),
    EmptyText: '',
    EmptyJson: '{}',
    TableLabel: 'encounterConfig.encounterTable',
    OddsOptionsError: 'oddsFor options must be a plain object.',
  });

  /**
   * @param {Record<string, unknown>} raw
   * @throws {TypeError | RangeError}
   */
  constructor(raw) {
    const settings = EncounterConfig.Settings;
    if (!EncounterConfig.isPlainObject(raw)) {
      throw new TypeError('encounterConfig must be a plain object.');
    }
    if (Object.getOwnPropertySymbols(raw).length > 0) {
      throw new TypeError('encounterConfig must not have symbol keys.');
    }
    const allowedKeySet = new Set(settings.AllowedKeys);
    for (const key of Object.keys(raw)) {
      if (!allowedKeySet.has(key)) {
        throw new RangeError(`Unsupported encounterConfig field: ${key}`);
      }
    }

    const entryKeySet = new Set(settings.EntryKeys);
    for (const listField of settings.WeightedFields) {
      const rawList = raw[listField];
      const listValue = rawList === undefined ? [] : rawList;
      if (!Array.isArray(listValue)) {
        throw new TypeError(`encounterConfig.${listField} must be an array.`);
      }
      const listCopy = [...listValue];
      if (listCopy.length > settings.MaxWeightedEntries) {
        throw new RangeError(
          `encounterConfig.${listField} must contain at most ${settings.MaxWeightedEntries} entries.`,
        );
      }
      const seenLabels = new Set();
      const normalizedEntries = [];
      for (const entry of listCopy) {
        if (!EncounterConfig.isPlainObject(entry)) {
          throw new TypeError(`encounterConfig.${listField} entries must be plain objects.`);
        }
        if (Object.getOwnPropertySymbols(entry).length > 0) {
          throw new TypeError(`encounterConfig.${listField} entries must not have symbol keys.`);
        }
        for (const entryKey of Object.keys(entry)) {
          if (!entryKeySet.has(entryKey)) {
            throw new RangeError(`Unsupported encounterConfig.${listField} entry field: ${entryKey}`);
          }
        }
        if (typeof entry.label !== 'string') {
          throw new TypeError(`encounterConfig.${listField} label must be a string.`);
        }
        if (!entry.label.isWellFormed()) {
          throw new RangeError(`encounterConfig.${listField} label must be well-formed text.`);
        }
        if (settings.ControlOrTagPattern.test(entry.label)) {
          throw new RangeError(
            `encounterConfig.${listField} label must not contain <, >, or control characters.`,
          );
        }
        const trimmedLabel = entry.label.trim();
        const labelLength = Array.from(trimmedLabel).length;
        if (labelLength < 1 || labelLength > settings.MaxLabelLength) {
          throw new RangeError(
            `encounterConfig.${listField} label must be 1 to ${settings.MaxLabelLength} characters.`,
          );
        }
        const foldedLabel = trimmedLabel.toLowerCase();
        if (seenLabels.has(foldedLabel)) {
          throw new RangeError(
            `encounterConfig.${listField} contains duplicate label: ${trimmedLabel}`,
          );
        }
        seenLabels.add(foldedLabel);
        if (
          !Number.isInteger(entry.weight) ||
          entry.weight < settings.MinWeight ||
          entry.weight > settings.MaxWeight
        ) {
          throw new RangeError(
            `encounterConfig.${listField} weight must be an integer from ${settings.MinWeight} to ${settings.MaxWeight}.`,
          );
        }
        normalizedEntries.push(Object.freeze({ label: trimmedLabel, weight: entry.weight }));
      }
      this[listField] = Object.freeze(normalizedEntries);
    }

    const groupSizeMin = raw.groupSizeMin === undefined ? settings.DefaultGroupSizeMin : raw.groupSizeMin;
    if (
      !Number.isInteger(groupSizeMin) ||
      groupSizeMin < settings.MinGroupSize ||
      groupSizeMin > settings.MaxGroupSize
    ) {
      throw new RangeError(
        `encounterConfig.groupSizeMin must be an integer from ${settings.MinGroupSize} to ${settings.MaxGroupSize}.`,
      );
    }

    const groupSizeMax = raw.groupSizeMax === undefined ? settings.DefaultGroupSizeMax : raw.groupSizeMax;
    if (
      !Number.isInteger(groupSizeMax) ||
      groupSizeMax < groupSizeMin ||
      groupSizeMax > settings.MaxGroupSize
    ) {
      throw new RangeError(
        `encounterConfig.groupSizeMax must be an integer from ${groupSizeMin} to ${settings.MaxGroupSize}.`,
      );
    }

    const rawRegionNotes = raw.regionNotes === undefined ? settings.EmptyText : raw.regionNotes;
    if (typeof rawRegionNotes !== 'string') {
      throw new TypeError('encounterConfig.regionNotes must be a string.');
    }
    if (!rawRegionNotes.isWellFormed()) {
      throw new RangeError('encounterConfig.regionNotes must be well-formed text.');
    }
    if (settings.ControlOrTagPattern.test(rawRegionNotes)) {
      throw new RangeError('encounterConfig.regionNotes must not contain <, >, or control characters.');
    }
    const regionNotes = rawRegionNotes.trim();
    if (Array.from(regionNotes).length > settings.MaxRegionNotesLength) {
      throw new RangeError(
        `encounterConfig.regionNotes must be at most ${settings.MaxRegionNotesLength} characters.`,
      );
    }

    const rawForcedRelation = raw.forcedRelation === undefined ? settings.EmptyText : raw.forcedRelation;
    if (typeof rawForcedRelation !== 'string') {
      throw new TypeError('encounterConfig.forcedRelation must be a string.');
    }
    if (!rawForcedRelation.isWellFormed()) {
      throw new RangeError('encounterConfig.forcedRelation must be well-formed text.');
    }
    if (settings.ControlOrTagPattern.test(rawForcedRelation)) {
      throw new RangeError('encounterConfig.forcedRelation must not contain <, >, or control characters.');
    }
    const forcedRelation = rawForcedRelation.trim();
    if (Array.from(forcedRelation).length > settings.MaxForcedRelationLength) {
      throw new RangeError(
        `encounterConfig.forcedRelation must be at most ${settings.MaxForcedRelationLength} characters.`,
      );
    }

    let encounterTable;
    if (raw.encounterTable === undefined) {
      encounterTable = EncounterConfig.#cloneEncounterTable(settings.DefaultEncounterTable, true);
    } else {
      EncounterConfig.#assertTableLevel(raw.encounterTable, BusyLevel.AllValues, settings.TableLabel);
      const normalizedTable = {};
      for (const busyKey of BusyLevel.AllValues) {
        const busyLabel = `${settings.TableLabel}.${busyKey}`;
        const rawBusyCell = raw.encounterTable[busyKey];
        EncounterConfig.#assertTableLevel(rawBusyCell, SceneSetting.AllValues, busyLabel);
        const normalizedBusyCell = {};
        for (const settingKey of SceneSetting.AllValues) {
          const settingLabel = `${busyLabel}.${settingKey}`;
          const rawSettingCell = rawBusyCell[settingKey];
          EncounterConfig.#assertTableLevel(rawSettingCell, Daylight.AllValues, settingLabel);
          const normalizedSettingCell = {};
          for (const daylightKey of Daylight.AllValues) {
            const cellValue = rawSettingCell[daylightKey];
            if (
              !Number.isInteger(cellValue) ||
              cellValue < settings.MinTableOdds ||
              cellValue > settings.MaxTableOdds
            ) {
              throw new RangeError(
                `${settingLabel}.${daylightKey} must be an integer from ${settings.MinTableOdds} to ${settings.MaxTableOdds}.`,
              );
            }
            normalizedSettingCell[daylightKey] = cellValue;
          }
          normalizedBusyCell[settingKey] = Object.freeze(normalizedSettingCell);
        }
        normalizedTable[busyKey] = Object.freeze(normalizedBusyCell);
      }
      encounterTable = Object.freeze(normalizedTable);
    }

    this.groupSizeMin = groupSizeMin;
    this.groupSizeMax = groupSizeMax;
    this.regionNotes = regionNotes;
    this.forcedRelation = forcedRelation;
    this.encounterTable = encounterTable;
    Object.freeze(this);
  }

  /**
   * @returns {Record<string, Record<string, Record<string, number>>>}
   */
  static defaultEncounterTable() {
    return EncounterConfig.#cloneEncounterTable(EncounterConfig.Settings.DefaultEncounterTable, false);
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static isPlainObject(value) {
    if (value === null || typeof value !== 'object') {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @returns {EncounterConfig}
   * @throws {TypeError | RangeError}
   */
  static empty() {
    return new EncounterConfig({});
  }

  /**
   * @param {unknown} raw
   * @returns {EncounterConfig}
   * @throws {TypeError | RangeError}
   */
  static fromObject(raw) {
    if (raw instanceof EncounterConfig) {
      return raw;
    }
    return new EncounterConfig(raw);
  }

  /**
   * @param {string} rawJson
   * @returns {EncounterConfig}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  static fromJson(rawJson) {
    if (typeof rawJson !== 'string') {
      throw new TypeError('encounterConfig JSON must be a string.');
    }
    const trimmed = rawJson.trim();
    if (trimmed.length === 0 || trimmed === EncounterConfig.Settings.EmptyJson) {
      return EncounterConfig.empty();
    }
    return EncounterConfig.fromObject(JSON.parse(trimmed));
  }

  /**
   * @param {{busyLevel: string | null, setting: string | null, daylight: string}} options
   * @returns {number | null}
   * @throws {TypeError | RangeError}
   */
  oddsFor(options) {
    if (!EncounterConfig.isPlainObject(options)) {
      throw new TypeError(EncounterConfig.Settings.OddsOptionsError);
    }
    const { busyLevel, setting, daylight } = options;
    if (busyLevel === null || busyLevel === undefined || setting === null || setting === undefined) {
      return null;
    }
    BusyLevel.label(busyLevel);
    SceneSetting.label(setting);
    Daylight.label(daylight);
    return this.encounterTable[busyLevel][setting][daylight];
  }

  /**
   * @returns {{species: Array<{label: string, weight: number}>, genders: Array<{label: string, weight: number}>, ageBrackets: Array<{label: string, weight: number}>, stances: Array<{label: string, weight: number}>, groupSizeMin: number, groupSizeMax: number, regionNotes: string, forcedRelation: string, encounterTable: Record<string, Record<string, Record<string, number>>>}}
   */
  toObject() {
    const result = {};
    for (const listField of EncounterConfig.Settings.WeightedFields) {
      result[listField] = this[listField].map((entry) => ({
        label: entry.label,
        weight: entry.weight,
      }));
    }
    result.groupSizeMin = this.groupSizeMin;
    result.groupSizeMax = this.groupSizeMax;
    result.regionNotes = this.regionNotes;
    result.forcedRelation = this.forcedRelation;
    result.encounterTable = EncounterConfig.#cloneEncounterTable(this.encounterTable, false);
    return result;
  }

  /**
   * @returns {string}
   */
  toJson() {
    return JSON.stringify(this.toObject());
  }

  /**
   * @param {unknown} value
   * @param {ReadonlyArray<string>} expectedKeys
   * @param {string} label
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #assertTableLevel(value, expectedKeys, label) {
    if (!EncounterConfig.isPlainObject(value)) {
      throw new TypeError(`${label} must be a plain object.`);
    }
    if (Object.getOwnPropertySymbols(value).length > 0) {
      throw new TypeError(`${label} must not have symbol keys.`);
    }
    const expectedSet = new Set(expectedKeys);
    for (const key of Object.keys(value)) {
      if (!expectedSet.has(key)) {
        throw new RangeError(`Unsupported ${label} field: ${key}`);
      }
    }
    for (const expectedKey of expectedKeys) {
      if (!Object.hasOwn(value, expectedKey)) {
        throw new RangeError(`Missing ${label} field: ${expectedKey}`);
      }
    }
  }

  /**
   * @param {Record<string, Record<string, Record<string, number>>>} sourceTable
   * @param {boolean} shouldFreeze
   * @returns {Record<string, Record<string, Record<string, number>>>}
   */
  static #cloneEncounterTable(sourceTable, shouldFreeze) {
    const cloned = {};
    for (const busyKey of BusyLevel.AllValues) {
      const busyCopy = {};
      for (const settingKey of SceneSetting.AllValues) {
        const settingCopy = {};
        for (const daylightKey of Daylight.AllValues) {
          settingCopy[daylightKey] = sourceTable[busyKey][settingKey][daylightKey];
        }
        busyCopy[settingKey] = shouldFreeze ? Object.freeze(settingCopy) : settingCopy;
      }
      cloned[busyKey] = shouldFreeze ? Object.freeze(busyCopy) : busyCopy;
    }
    return shouldFreeze ? Object.freeze(cloned) : cloned;
  }
}
