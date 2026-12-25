export const LogLevel = Object.freeze({
  Info: 'INFO',
  Warn: 'WARN',
  Error: 'ERROR',
  AllValues: Object.freeze(['INFO', 'WARN', 'ERROR']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case LogLevel.Info: {
        return LogLevel.Info;
      }
      case LogLevel.Warn: {
        return LogLevel.Warn;
      }
      case LogLevel.Error: {
        return LogLevel.Error;
      }
      default: {
        throw new RangeError(`Unknown LogLevel: ${String(value)}`);
      }
    }
  },
});
