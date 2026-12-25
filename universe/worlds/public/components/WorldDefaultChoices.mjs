export class WorldDefaultChoices {
  static Settings = Object.freeze({
    NoSets: Object.freeze([]),
    NoSetKey: '',
    NoSetLabel: 'None',
    NoNotice: '',
    NoLength: 0,
    SkippedPrefix: 'Not copied, the name is already used: ',
    SkippedSeparator: ', ',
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
    return WorldDefaultChoices.#setOf(sets, setKey)?.headings
      .filter((heading) => heading.variants.length > WorldDefaultChoices.Settings.NoLength) ?? [];
  }

  /**
   * @param {string[]} labels
   * @returns {string}
   */
  static skippedNotice(labels) {
    const settings = WorldDefaultChoices.Settings;
    return labels.length === settings.NoLength ? settings.NoNotice :`${settings.SkippedPrefix}${labels.join(settings.SkippedSeparator)}`;
  }

  /**
   * @param {unknown} sets
   * @returns {Array<{value: string, label: string}>}
   */
  static headingOptions(sets) {
    const labelByKey = new Map();
    for (const worldSet of WorldDefaultChoices.#listOf(sets)) {
      for (const heading of worldSet.headings) {
        if (!labelByKey.has(heading.key)) {
          labelByKey.set(heading.key, heading.label);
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
   * @returns {{key: string, label: string, variants: ReadonlyArray<{key: string, label: string}>} | null}
   */
  static setHeading(sets, setKey, headingKey) {
    return WorldDefaultChoices.#setOf(sets, setKey)?.headings.find((heading) => heading.key === headingKey) ?? null;
  }

  /**
   * @param {{variants: ReadonlyArray<{key: string, label: string}>}} heading
   * @returns {Array<{value: string, label: string}>}
   */
  static variantOptions(heading) {
    return heading.variants.map(({ key, label }) => ({ value: key, label }));
  }

  /**
   * @param {unknown} sets
   * @param {string | null} setKey
   * @returns {{key: string, label: string, headings: ReadonlyArray<{key: string, label: string, variants: ReadonlyArray<{key: string, label: string}>}>} | undefined}
   */
  static #setOf(sets, setKey) {
    return WorldDefaultChoices.#listOf(sets).find((candidate) => candidate.key === setKey);
  }

  /**
   * @param {unknown} sets
   * @returns {ReadonlyArray<{key: string, label: string, headings: ReadonlyArray<{key: string, label: string, variants: ReadonlyArray<{key: string, label: string}>}>}>}
   */
  static #listOf(sets) {
    return Array.isArray(sets) ? sets : WorldDefaultChoices.Settings.NoSets;
  }
}
