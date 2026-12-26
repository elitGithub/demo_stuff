import { EnumNames } from '../EnumNames.mjs';

export const AmbienceCadence = Object.freeze({
  Off: 'off',
  Occasional: 'occasional',
  Steady: 'steady',
  Default: 'occasional',
  AllValues: Object.freeze(['off', 'occasional', 'steady']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown AmbienceCadence: ',
    Labels: Object.freeze({
      Off: 'Off',
      Occasional: 'Occasional',
      Steady: 'Steady',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === AmbienceCadence.Settings.StringType &&
      AmbienceCadence.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = AmbienceCadence.Settings.Labels;
    switch (value) {
      case AmbienceCadence.Off: {
        return labels.Off;
      }
      case AmbienceCadence.Occasional: {
        return labels.Occasional;
      }
      case AmbienceCadence.Steady: {
        return labels.Steady;
      }
      default: {
        throw new RangeError(`${AmbienceCadence.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(AmbienceCadence.AllValues, AmbienceCadence.label, text);
  },
});
