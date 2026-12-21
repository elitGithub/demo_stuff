export const ImageSafetyTolerance = Object.freeze({
  Min: 0,
  Max: 6,
  AllValues: Object.freeze([0, 1, 2, 3, 4, 5, 6]),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown ImageSafetyTolerance: ',
  }),

  /**
   * @param {number} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    if (
      Number.isSafeInteger(value) &&
      value >= ImageSafetyTolerance.Min &&
      value <= ImageSafetyTolerance.Max
    ) {
      return String(value);
    }
    throw new RangeError(`${ImageSafetyTolerance.Settings.UnknownMessage}${String(value)}`);
  },
});
