import { EnumNames } from '../EnumNames.mjs';

export const PactStatus = Object.freeze({
  Active: 'active',
  Fulfilled: 'fulfilled',
  Broken: 'broken',
  Ended: 'ended',
  AllValues: Object.freeze(['active', 'fulfilled', 'broken', 'ended']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown PactStatus: ',
    Labels: Object.freeze({
      Active: 'Active',
      Fulfilled: 'Fulfilled',
      Broken: 'Broken',
      Ended: 'Ended',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === PactStatus.Settings.StringType &&
      PactStatus.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = PactStatus.Settings.Labels;
    switch (value) {
      case PactStatus.Active: {
        return labels.Active;
      }
      case PactStatus.Fulfilled: {
        return labels.Fulfilled;
      }
      case PactStatus.Broken: {
        return labels.Broken;
      }
      case PactStatus.Ended: {
        return labels.Ended;
      }
      default: {
        throw new RangeError(`${PactStatus.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(PactStatus.AllValues, PactStatus.label, text);
  },
});
