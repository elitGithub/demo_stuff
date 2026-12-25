export const CoverageReason = Object.freeze({
  NothingNew: 'nothing_new',
  ProposalsWaiting: 'proposals_waiting',
  AllValues: Object.freeze(['nothing_new', 'proposals_waiting']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'nothing_new': {
        return 'nothing new';
      }
      case 'proposals_waiting': {
        return 'proposals waiting';
      }
      default: {
        throw new RangeError(`Unknown CoverageReason: ${String(value)}`);
      }
    }
  },
});
