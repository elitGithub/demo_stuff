import { EnumNames } from '../EnumNames.mjs';

export const SceneSetting = Object.freeze({
  Indoors: 'indoors',
  Outdoors: 'outdoors',
  AllValues: Object.freeze(['indoors', 'outdoors']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown SceneSetting: ',
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case SceneSetting.Indoors: {
        return 'Indoors';
      }
      case SceneSetting.Outdoors: {
        return 'Outdoors';
      }
      default: {
        throw new RangeError(`${SceneSetting.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(SceneSetting.AllValues, SceneSetting.label, text);
  },
});
