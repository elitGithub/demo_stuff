const STATE_VALUES = Object.freeze({
  Pending: 'pending',
  Accepted: 'accepted',
  Dropped: 'dropped',
});

const STATE_LABELS = Object.freeze({
  [STATE_VALUES.Pending]: 'Pending',
  [STATE_VALUES.Accepted]: 'Accepted',
  [STATE_VALUES.Dropped]: 'Dropped',
});

export const ProposalState = Object.freeze({
  ...STATE_VALUES,
  AllValues: Object.freeze(Object.values(STATE_VALUES)),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    if (typeof value !== 'string' || !Object.hasOwn(STATE_LABELS, value)) {
      throw new RangeError(`Unknown ProposalState: ${String(value)}`);
    }
    return STATE_LABELS[value];
  },
});
