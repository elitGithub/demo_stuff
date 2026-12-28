export class WorldDefaultChoices {
  static Settings = Object.freeze({
    NoSets: Object.freeze([]),
    NoSetKey: '',
    NoSetLabel: 'None',
    NoNotice: '',
    NoLength: 0,
    StepOne: 1,
    SkippedPrefix: 'Not copied, the name is already used: ',
    SkippedSeparator: ', ',
    LineBreakPattern: /\r?\n/,
    ValueType: Object.freeze({
      Object: 'object',
      String: 'string',
    }),
  });

  /**
   * @param {unknown} sets
   * @returns {Array<{value: string, label: string}>}
   */
  static setOptions(sets) {
    const settings = WorldDefaultChoices.Settings;
    return [
      { value: settings.NoSetKey, label: settings.NoSetLabel },
      ...WorldDefaultChoices.#listOf(sets).map(({ key, label }) => ({ value: key, label })),
    ];
  }

  /**
   * @param {unknown} sets
   * @param {string} setKey
   * @returns {Array<{key: string, label: string, variants: ReadonlyArray<{key: string, label: string}>}>}
   */
  static variantHeadings(sets, setKey) {
    const worldSet = WorldDefaultChoices.#setOf(sets, setKey);
    const headings = Array.isArray(worldSet?.headings) ? worldSet.headings : WorldDefaultChoices.Settings.NoSets;
    return headings.filter(
      (heading) => Array.isArray(heading?.variants) && heading.variants.length > WorldDefaultChoices.Settings.NoLength,
    );
  }

  /**
   * @param {string[]} labels
   * @returns {string}
   */
  static skippedNotice(labels) {
    const settings = WorldDefaultChoices.Settings;
    return labels.length === settings.NoLength ? settings.NoNotice : `${settings.SkippedPrefix}${labels.join(settings.SkippedSeparator)}`;
  }

  /**
   * @param {unknown} sets
   * @returns {Array<{value: string, label: string}>}
   */
  static headingOptions(sets) {
    const settings = WorldDefaultChoices.Settings;
    const labelByKey = new Map();
    for (const worldSet of WorldDefaultChoices.#listOf(sets)) {
      const headingLists = [
        Array.isArray(worldSet?.headings) ? worldSet.headings : settings.NoSets,
        Array.isArray(worldSet?.explicitHeadings) ? worldSet.explicitHeadings : settings.NoSets,
      ];
      for (const headingList of headingLists) {
        for (const heading of headingList) {
          if (!labelByKey.has(heading.key)) {
            labelByKey.set(heading.key, heading.label);
          }
        }
      }
    }
    return Array.from(labelByKey, ([value, label]) => ({ value, label }));
  }

  /**
   * @param {unknown} sets
   * @param {string | null | undefined} headingKey
   * @returns {string | null}
   */
  static headingLabel(sets, headingKey) {
    const match = WorldDefaultChoices.headingOptions(sets).find((option) => option.value === headingKey);
    return match === undefined ? null : match.label;
  }

  /**
   * @param {unknown} sets
   * @param {string | null} setKey
   * @param {string | null | undefined} headingKey
   * @param {boolean} [useExplicit]
   * @returns {{key: string, label: string, variants?: ReadonlyArray<{key: string, label: string}>} | null}
   */
  static setHeading(sets, setKey, headingKey, useExplicit = false) {
    const settings = WorldDefaultChoices.Settings;
    const worldSet = WorldDefaultChoices.#setOf(sets, setKey);
    if (worldSet === undefined) {
      return null;
    }
    const baseHeadings = Array.isArray(worldSet.headings) ? worldSet.headings : settings.NoSets;
    const explicitHeadings = Array.isArray(worldSet.explicitHeadings) ? worldSet.explicitHeadings : settings.NoSets;
    const primaryHeadings = useExplicit ? explicitHeadings : baseHeadings;
    const fallbackHeadings = useExplicit ? baseHeadings : explicitHeadings;
    return primaryHeadings.find((heading) => heading.key === headingKey)
      ?? fallbackHeadings.find((heading) => heading.key === headingKey)
      ?? null;
  }

  /**
   * @param {{variants?: ReadonlyArray<{key: string, label: string}>} | null | undefined} heading
   * @returns {Array<{value: string, label: string}>}
   */
  static variantOptions(heading) {
    const variants = Array.isArray(heading?.variants)
      ? heading.variants
      : WorldDefaultChoices.Settings.NoSets;
    return variants.map(({ key, label }) => ({ value: key, label }));
  }

  /**
   * @param {unknown} sets
   * @param {string | null | undefined} setKey
   * @param {boolean} [useExplicit]
   * @returns {ReadonlyArray<{label: string, setting: string, lines: ReadonlyArray<string>}>}
   */
  static poolsFor(sets, setKey, useExplicit = false) {
    const settings = WorldDefaultChoices.Settings;
    if (typeof setKey !== settings.ValueType.String || setKey === settings.NoSetKey) {
      return settings.NoSets;
    }
    const worldSet = WorldDefaultChoices.#setOf(sets, setKey);
    if (worldSet === undefined) {
      return settings.NoSets;
    }
    const rawPools = useExplicit ? worldSet.explicitPools : worldSet.pools;
    return Array.isArray(rawPools) ? rawPools : settings.NoSets;
  }

  /**
   * @param {unknown} sets
   * @param {string | null | undefined} setKey
   * @param {unknown} draftPools
   * @param {boolean} [useExplicit]
   * @returns {boolean}
   */
  static poolsMatchStock(sets, setKey, draftPools, useExplicit = false) {
    const settings = WorldDefaultChoices.Settings;
    if (!Array.isArray(draftPools)) {
      return false;
    }
    const stockPools = WorldDefaultChoices.poolsFor(sets, setKey, useExplicit);
    if (stockPools.length === settings.NoLength || draftPools.length !== stockPools.length) {
      return false;
    }
    for (let poolIndex = settings.NoLength; poolIndex < stockPools.length; poolIndex += settings.StepOne) {
      const draftPool = draftPools[poolIndex];
      const stockPool = stockPools[poolIndex];
      if (draftPool === null || typeof draftPool !== settings.ValueType.Object) {
        return false;
      }
      const draftLabel = typeof draftPool.label === settings.ValueType.String
        ? draftPool.label.trim()
        : settings.NoSetKey;
      const stockLabel = typeof stockPool.label === settings.ValueType.String
        ? stockPool.label.trim()
        : settings.NoSetKey;
      if (draftLabel !== stockLabel || draftPool.setting !== stockPool.setting) {
        return false;
      }
      let draftLines = null;
      if (Array.isArray(draftPool.lines)) {
        if (!draftPool.lines.every((line) => typeof line === settings.ValueType.String)) {
          return false;
        }
        draftLines = draftPool.lines
          .map((line) => line.trim())
          .filter((line) => line.length > settings.NoLength);
      } else if (typeof draftPool.linesText === settings.ValueType.String) {
        draftLines = draftPool.linesText
          .split(settings.LineBreakPattern)
          .map((line) => line.trim())
          .filter((line) => line.length > settings.NoLength);
      } else {
        return false;
      }
      const stockLines = Array.isArray(stockPool.lines)
        ? stockPool.lines
          .map((line) => (typeof line === settings.ValueType.String ? line.trim() : settings.NoSetKey))
          .filter((line) => line.length > settings.NoLength)
        : settings.NoSets;
      if (draftLines.length !== stockLines.length) {
        return false;
      }
      for (let lineIndex = settings.NoLength; lineIndex < stockLines.length; lineIndex += settings.StepOne) {
        if (draftLines[lineIndex] !== stockLines[lineIndex]) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * @param {unknown} sets
   * @param {string | null} setKey
   * @returns {{key: string, label: string, headings?: ReadonlyArray<object>, explicitHeadings?: ReadonlyArray<object>, pools?: ReadonlyArray<object>, explicitPools?: ReadonlyArray<object>} | undefined}
   */
  static #setOf(sets, setKey) {
    return WorldDefaultChoices.#listOf(sets).find((candidate) => candidate.key === setKey);
  }

  /**
   * @param {unknown} sets
   * @returns {ReadonlyArray<{key: string, label: string, headings?: ReadonlyArray<object>, explicitHeadings?: ReadonlyArray<object>, pools?: ReadonlyArray<object>, explicitPools?: ReadonlyArray<object>}>}
   */
  static #listOf(sets) {
    return Array.isArray(sets) ? sets : WorldDefaultChoices.Settings.NoSets;
  }
}
