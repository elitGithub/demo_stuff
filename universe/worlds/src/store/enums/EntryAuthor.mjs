const AUTHOR_VALUES = Object.freeze({
  Operator: 'operator',
  Round: 'round',
});

const AUTHOR_LABELS = Object.freeze({
  [AUTHOR_VALUES.Operator]: 'You',
  [AUTHOR_VALUES.Round]: 'Brain',
});

export const EntryAuthor = Object.freeze({
  ...AUTHOR_VALUES,
  AllValues: Object.freeze(Object.values(AUTHOR_VALUES)),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    if (typeof value !== 'string' || !Object.hasOwn(AUTHOR_LABELS, value)) {
      throw new RangeError(`Unknown EntryAuthor: ${String(value)}`);
    }
    return AUTHOR_LABELS[value];
  },
});
