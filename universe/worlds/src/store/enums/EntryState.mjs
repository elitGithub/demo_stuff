const STATE_VALUES = Object.freeze({
  Current: 'current',
  Replaced: 'replaced',
  Retired: 'retired',
});

const STATE_LABELS = Object.freeze({
  [STATE_VALUES.Current]: 'Current',
  [STATE_VALUES.Replaced]: 'Replaced',
  [STATE_VALUES.Retired]: 'Retired',
});

export const EntryState = Object.freeze({
  ...STATE_VALUES,
  AllValues: Object.freeze(Object.values(STATE_VALUES)),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    if (typeof value !== 'string' || !Object.hasOwn(STATE_LABELS, value)) {
      throw new RangeError(`Unknown EntryState: ${String(value)}`);
    }
    return STATE_LABELS[value];
  },
});
