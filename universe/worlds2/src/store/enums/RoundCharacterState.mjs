export const RoundCharacterState = Object.freeze({
  Queued: 'queued',
  Running: 'running',
  Done: 'done',
  Failed: 'failed',
  Interrupted: 'interrupted',
  AllValues: Object.freeze(['queued', 'running', 'done', 'failed', 'interrupted']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'queued': {
        return 'Queued';
      }
      case 'running': {
        return 'Running';
      }
      case 'done': {
        return 'Done';
      }
      case 'failed': {
        return 'Failed';
      }
      case 'interrupted': {
        return 'Interrupted';
      }
      default: {
        throw new RangeError(`Unknown RoundCharacterState: ${String(value)}`);
      }
    }
  },
});
