export const EntryState = Object.freeze({
  Current: 'current',
  Replaced: 'replaced',
  Retired: 'retired',
  AllValues: Object.freeze(['current', 'replaced', 'retired']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'current': {
        return 'Current';
      }
      case 'replaced': {
        return 'Replaced';
      }
      case 'retired': {
        return 'Retired';
      }
      default: {
        throw new RangeError(`Unknown EntryState: ${String(value)}`);
      }
    }
  },
});
