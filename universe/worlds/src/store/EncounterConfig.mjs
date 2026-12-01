export class EncounterConfig {
  static Settings = Object.freeze({
    MaxWeightedEntries: 30,
    MaxLabelLength: 80,
    MinWeight: 1,
    MaxWeight: 10000,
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
    ]),
    EntryKeys: Object.freeze(['label', 'weight']),
    EmptyText: '',
    EmptyJson: '{}',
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

    this.groupSizeMin = groupSizeMin;
    this.groupSizeMax = groupSizeMax;
    this.regionNotes = regionNotes;
    this.forcedRelation = forcedRelation;
    Object.freeze(this);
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
   * @returns {{species: Array<{label: string, weight: number}>, genders: Array<{label: string, weight: number}>, ageBrackets: Array<{label: string, weight: number}>, stances: Array<{label: string, weight: number}>, groupSizeMin: number, groupSizeMax: number, regionNotes: string, forcedRelation: string}}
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
    return result;
  }

  /**
   * @returns {string}
   */
  toJson() {
    return JSON.stringify(this.toObject());
  }
}
