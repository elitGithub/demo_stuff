export const EntryAuthor = Object.freeze({
  Operator: 'operator',
  Round: 'round',
  AllValues: Object.freeze(['operator', 'round']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'operator': {
        return 'You';
      }
      case 'round': {
        return 'Brain';
      }
      default: {
        throw new RangeError(`Unknown EntryAuthor: ${String(value)}`);
      }
    }
  },
});
