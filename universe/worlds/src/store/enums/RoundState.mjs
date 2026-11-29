const STATE_VALUES = Object.freeze({
  Running: 'running',
  Done: 'done',
  Interrupted: 'interrupted',
});

const STATE_LABELS = Object.freeze({
  [STATE_VALUES.Running]: 'Running',
  [STATE_VALUES.Done]: 'Done',
  [STATE_VALUES.Interrupted]: 'Interrupted',
});

export const RoundState = Object.freeze({
  ...STATE_VALUES,
  AllValues: Object.freeze(Object.values(STATE_VALUES)),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    if (typeof value !== 'string' || !Object.hasOwn(STATE_LABELS, value)) {
      throw new RangeError(`Unknown RoundState: ${String(value)}`);
    }
    return STATE_LABELS[value];
  },
});
