import { EnumNames } from '../EnumNames.mjs';

export const TimeCause = Object.freeze({
  Player: 'player',
  Story: 'story',
  Values: Object.freeze(['player', 'story']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown TimeCause: ',
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case TimeCause.Player: {
        return 'Player';
      }
      case TimeCause.Story: {
        return 'Story';
      }
      default: {
        throw new RangeError(`${TimeCause.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(TimeCause.Values, TimeCause.label, text);
  },
});
