const REASON_VALUES = Object.freeze({
  NothingNew: 'nothing_new',
  ProposalsWaiting: 'proposals_waiting',
});

const REASON_LABELS = Object.freeze({
  [REASON_VALUES.NothingNew]: 'nothing new',
  [REASON_VALUES.ProposalsWaiting]: 'proposals waiting',
});

export const CoverageReason = Object.freeze({
  ...REASON_VALUES,
  AllValues: Object.freeze(Object.values(REASON_VALUES)),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    if (typeof value !== 'string' || !Object.hasOwn(REASON_LABELS, value)) {
      throw new RangeError(`Unknown CoverageReason: ${String(value)}`);
    }
    return REASON_LABELS[value];
  },
});
