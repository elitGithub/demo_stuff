import { EnumNames } from '../EnumNames.mjs';

export const TurnDuration = Object.freeze({
  Moment: 'moment',
  Short: 'short',
  Medium: 'medium',
  Long: 'long',
  Default: 'moment',
  NarrationMinimum: 'short',
  AllValues: Object.freeze(['moment', 'short', 'medium', 'long']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown TurnDuration: ',
    MomentMinutes: 2,
    ShortMinutes: 10,
    MediumMinutes: 30,
    LongMinutes: 60,
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case TurnDuration.Moment: {
        return 'Moment';
      }
      case TurnDuration.Short: {
        return 'Short';
      }
      case TurnDuration.Medium: {
        return 'Medium';
      }
      case TurnDuration.Long: {
        return 'Long';
      }
      default: {
        throw new RangeError(`${TurnDuration.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} value
   * @returns {number}
   * @throws {RangeError}
   */
  minutes(value) {
    switch (value) {
      case TurnDuration.Moment: {
        return TurnDuration.Settings.MomentMinutes;
      }
      case TurnDuration.Short: {
        return TurnDuration.Settings.ShortMinutes;
      }
      case TurnDuration.Medium: {
        return TurnDuration.Settings.MediumMinutes;
      }
      case TurnDuration.Long: {
        return TurnDuration.Settings.LongMinutes;
      }
      default: {
        throw new RangeError(`${TurnDuration.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(TurnDuration.AllValues, TurnDuration.label, text);
  },
});
