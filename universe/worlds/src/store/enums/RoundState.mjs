export const RoundState = Object.freeze({
  Running: 'running',
  Done: 'done',
  Interrupted: 'interrupted',
  AllValues: Object.freeze(['running', 'done', 'interrupted']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'running': {
        return 'Running';
      }
      case 'done': {
        return 'Done';
      }
      case 'interrupted': {
        return 'Interrupted';
      }
      default: {
        throw new RangeError(`Unknown RoundState: ${String(value)}`);
      }
    }
  },
});
