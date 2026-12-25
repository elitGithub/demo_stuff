export const RuleStage = Object.freeze({
  Director: 'director',
  Narrator: 'narrator',
  Character: 'character',
  AllValues: Object.freeze(['director', 'narrator', 'character']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'director': {
        return 'Director';
      }
      case 'narrator': {
        return 'Narrator';
      }
      case 'character': {
        return 'Character';
      }
      default: {
        throw new RangeError(`Unknown RuleStage: ${String(value)}`);
      }
    }
  },
});
