export const ProposalState = Object.freeze({
  Pending: 'pending',
  Accepted: 'accepted',
  Dropped: 'dropped',
  AllValues: Object.freeze(['pending', 'accepted', 'dropped']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'pending': {
        return 'Pending';
      }
      case 'accepted': {
        return 'Accepted';
      }
      case 'dropped': {
        return 'Dropped';
      }
      default: {
        throw new RangeError(`Unknown ProposalState: ${String(value)}`);
      }
    }
  },
});
