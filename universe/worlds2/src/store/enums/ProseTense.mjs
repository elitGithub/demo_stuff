export const ProseTense = Object.freeze({
  Past: 'past',
  Present: 'present',
  Default: 'past',
  AllValues: Object.freeze(['past', 'present']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case ProseTense.Past: {
        return 'Past';
      }
      case ProseTense.Present: {
        return 'Present';
      }
      default: {
        throw new RangeError(`Unknown ProseTense: ${String(value)}`);
      }
    }
  },
});
