import { EnumNames } from '../EnumNames.mjs';

export const WorldStateVisibility = Object.freeze({
  Public: 'public',
  Hidden: 'hidden',
  AllValues: Object.freeze(['public', 'hidden']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown WorldStateVisibility: ',
    Labels: Object.freeze({
      Public: 'Public',
      Hidden: 'Hidden',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === WorldStateVisibility.Settings.StringType &&
      WorldStateVisibility.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = WorldStateVisibility.Settings.Labels;
    switch (value) {
      case WorldStateVisibility.Public: {
        return labels.Public;
      }
      case WorldStateVisibility.Hidden: {
        return labels.Hidden;
      }
      default: {
        throw new RangeError(`${WorldStateVisibility.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(WorldStateVisibility.AllValues, WorldStateVisibility.label, text);
  },
});
