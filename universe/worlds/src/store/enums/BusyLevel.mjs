import { EnumNames } from '../EnumNames.mjs';

export const BusyLevel = Object.freeze({
  Empty: 'empty',
  Sparse: 'sparse',
  Busy: 'busy',
  Packed: 'packed',
  AllValues: Object.freeze(['empty', 'sparse', 'busy', 'packed']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown BusyLevel: ',
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case BusyLevel.Empty: {
        return 'Empty';
      }
      case BusyLevel.Sparse: {
        return 'Sparse';
      }
      case BusyLevel.Busy: {
        return 'Busy';
      }
      case BusyLevel.Packed: {
        return 'Packed';
      }
      default: {
        throw new RangeError(`${BusyLevel.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(BusyLevel.AllValues, BusyLevel.label, text);
  },
});
