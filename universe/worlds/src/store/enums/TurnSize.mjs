import { EnumNames } from '../EnumNames.mjs';

export const TurnSize = Object.freeze({
  Answer: 'answer',
  Beat: 'beat',
  Scene: 'scene',
  Default: 'beat',
  AllValues: Object.freeze(['answer', 'beat', 'scene']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown TurnSize: ',
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case TurnSize.Answer: {
        return 'Answer';
      }
      case TurnSize.Beat: {
        return 'Beat';
      }
      case TurnSize.Scene: {
        return 'Scene';
      }
      default: {
        throw new RangeError(`${TurnSize.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {unknown} value
   * @returns {string}
   * @throws {TypeError}
   */
  resolve(value) {
    if (typeof value !== 'string') {
      return TurnSize.Default;
    }
    return EnumNames.find(TurnSize.AllValues, TurnSize.label, value) ?? TurnSize.Default;
  },
});
