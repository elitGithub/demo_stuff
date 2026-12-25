export const ReplyLength = Object.freeze({
  Compact: 'compact',
  Standard: 'standard',
  Detailed: 'detailed',
  Novelistic: 'novelistic',
  Default: 'detailed',
  AllValues: Object.freeze(['compact', 'standard', 'detailed', 'novelistic']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case ReplyLength.Compact: {
        return 'Compact';
      }
      case ReplyLength.Standard: {
        return 'Standard';
      }
      case ReplyLength.Detailed: {
        return 'Detailed';
      }
      case ReplyLength.Novelistic: {
        return 'Novelistic';
      }
      default: {
        throw new RangeError(`Unknown ReplyLength: ${String(value)}`);
      }
    }
  },
});
