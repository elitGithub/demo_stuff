export const ImageModeration = Object.freeze({
  Auto: 'auto',
  Low: 'low',
  AllValues: Object.freeze(['auto', 'low']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown ImageModeration: ',
    Labels: Object.freeze({
      Auto: 'Auto',
      Low: 'Low',
    }),
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = ImageModeration.Settings.Labels;
    switch (value) {
      case ImageModeration.Auto: {
        return labels.Auto;
      }
      case ImageModeration.Low: {
        return labels.Low;
      }
      default: {
        throw new RangeError(`${ImageModeration.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
