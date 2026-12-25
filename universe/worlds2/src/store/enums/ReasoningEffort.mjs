export const ReasoningEffort = Object.freeze({
  Default: 'default',
  None: 'none',
  Minimal: 'minimal',
  Low: 'low',
  Medium: 'medium',
  High: 'high',
  AllValues: Object.freeze(['default', 'none', 'minimal', 'low', 'medium', 'high']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case ReasoningEffort.Default: {
        return 'Provider default';
      }
      case ReasoningEffort.None: {
        return 'Off (none)';
      }
      case ReasoningEffort.Minimal: {
        return 'Minimal';
      }
      case ReasoningEffort.Low: {
        return 'Low';
      }
      case ReasoningEffort.Medium: {
        return 'Medium';
      }
      case ReasoningEffort.High: {
        return 'High';
      }
      default: {
        throw new RangeError(`Unknown ReasoningEffort: ${String(value)}`);
      }
    }
  },
});
