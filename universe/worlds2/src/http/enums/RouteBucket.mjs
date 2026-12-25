export const RouteBucket = Object.freeze({
  Llm: 'llm',
  Api: 'api',
  Exempt: 'exempt',

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case RouteBucket.Llm: {
        return 'LLM';
      }
      case RouteBucket.Api: {
        return 'API';
      }
      case RouteBucket.Exempt: {
        return 'Exempt';
      }
      default: {
        throw new RangeError(`Unknown RouteBucket: ${String(value)}`);
      }
    }
  },
});
