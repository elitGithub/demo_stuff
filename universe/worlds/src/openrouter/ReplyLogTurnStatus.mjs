export const ReplyLogTurnStatus = Object.freeze({
  Committed: 'committed',
  Failed: 'failed',
  Aborted: 'aborted',
  AllValues: Object.freeze(['committed', 'failed', 'aborted']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case ReplyLogTurnStatus.Committed: {
        return 'Committed';
      }
      case ReplyLogTurnStatus.Failed: {
        return 'Failed';
      }
      case ReplyLogTurnStatus.Aborted: {
        return 'Aborted';
      }
      default: {
        throw new RangeError(`Unknown ReplyLogTurnStatus: ${String(value)}`);
      }
    }
  },
});
