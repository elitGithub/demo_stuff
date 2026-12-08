export const ReplyLogRecordType = Object.freeze({
  Call: 'call',
  Turn: 'turn',
  AllValues: Object.freeze(['call', 'turn']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case ReplyLogRecordType.Call: {
        return 'Call';
      }
      case ReplyLogRecordType.Turn: {
        return 'Turn';
      }
      default: {
        throw new RangeError(`Unknown ReplyLogRecordType: ${String(value)}`);
      }
    }
  },
});
