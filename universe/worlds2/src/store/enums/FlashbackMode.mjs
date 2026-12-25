export const FlashbackMode = Object.freeze({
  Told: 'told',
  Private: 'private',
  AllValues: Object.freeze(['told', 'private']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown FlashbackMode: ',
    Labels: Object.freeze({
      Told: 'Told to present company',
      Private: 'Private memory / dream',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return typeof value === FlashbackMode.Settings.StringType && FlashbackMode.AllValues.includes(value);
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = FlashbackMode.Settings.Labels;
    switch (value) {
      case FlashbackMode.Told: {
        return labels.Told;
      }
      case FlashbackMode.Private: {
        return labels.Private;
      }
      default: {
        throw new RangeError(`${FlashbackMode.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
