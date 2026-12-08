export const ProsePov = Object.freeze({
  ThirdPerson: 'third_person',
  SecondPerson: 'second_person',
  Default: 'third_person',
  AllValues: Object.freeze(['third_person', 'second_person']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case ProsePov.ThirdPerson: {
        return 'Third person';
      }
      case ProsePov.SecondPerson: {
        return 'Second person';
      }
      default: {
        throw new RangeError(`Unknown ProsePov: ${String(value)}`);
      }
    }
  },
});
