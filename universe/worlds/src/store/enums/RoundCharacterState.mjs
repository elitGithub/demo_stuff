const STATE_VALUES = Object.freeze({
  Queued: 'queued',
  Running: 'running',
  Done: 'done',
  Failed: 'failed',
  Interrupted: 'interrupted',
});

const STATE_LABELS = Object.freeze({
  [STATE_VALUES.Queued]: 'Queued',
  [STATE_VALUES.Running]: 'Running',
  [STATE_VALUES.Done]: 'Done',
  [STATE_VALUES.Failed]: 'Failed',
  [STATE_VALUES.Interrupted]: 'Interrupted',
});

export const RoundCharacterState = Object.freeze({
  ...STATE_VALUES,
  AllValues: Object.freeze(Object.values(STATE_VALUES)),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    if (typeof value !== 'string' || !Object.hasOwn(STATE_LABELS, value)) {
      throw new RangeError(`Unknown RoundCharacterState: ${String(value)}`);
    }
    return STATE_LABELS[value];
  },
});
