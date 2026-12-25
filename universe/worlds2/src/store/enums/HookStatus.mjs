import { EnumNames } from '../EnumNames.mjs';

export const HookStatus = Object.freeze({
  Unused: 'unused',
  Active: 'active',
  Resolved: 'resolved',
  AllValues: Object.freeze(['unused', 'active', 'resolved']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown HookStatus: ',
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case HookStatus.Unused: {
        return 'Unused';
      }
      case HookStatus.Active: {
        return 'Active';
      }
      case HookStatus.Resolved: {
        return 'Resolved';
      }
      default: {
        throw new RangeError(`${HookStatus.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(HookStatus.AllValues, HookStatus.label, text);
  },
});
