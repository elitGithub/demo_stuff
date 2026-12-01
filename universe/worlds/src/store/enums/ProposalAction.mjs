export const ProposalAction = Object.freeze({
  Add: 'add',
  Replace: 'replace',
  Retire: 'retire',
  Field: 'field',
  AllValues: Object.freeze(['add', 'replace', 'retire', 'field']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'add': {
        return 'Add';
      }
      case 'replace': {
        return 'Replace';
      }
      case 'retire': {
        return 'Retire';
      }
      case 'field': {
        return 'Field';
      }
      default: {
        throw new RangeError(`Unknown ProposalAction: ${String(value)}`);
      }
    }
  },
});
