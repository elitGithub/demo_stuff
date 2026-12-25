import { EnumNames } from '../EnumNames.mjs';
import { TimeOfDay } from './TimeOfDay.mjs';

export const Daylight = Object.freeze({
  Day: 'day',
  Night: 'night',
  AllValues: Object.freeze(['day', 'night']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown Daylight: ',
    UnknownTimeMessage: 'Unknown TimeOfDay for Daylight: ',
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case Daylight.Day: {
        return 'Day';
      }
      case Daylight.Night: {
        return 'Night';
      }
      default: {
        throw new RangeError(`${Daylight.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(Daylight.AllValues, Daylight.label, text);
  },

  /**
   * @param {string} timeOfDay
   * @returns {string}
   * @throws {RangeError}
   */
  fromTimeOfDay(timeOfDay) {
    switch (timeOfDay) {
      case TimeOfDay.Dawn:
      case TimeOfDay.Morning:
      case TimeOfDay.Noon:
      case TimeOfDay.Afternoon:
      case TimeOfDay.Dusk: {
        return Daylight.Day;
      }
      case TimeOfDay.Evening:
      case TimeOfDay.Night:
      case TimeOfDay.Midnight: {
        return Daylight.Night;
      }
      default: {
        throw new RangeError(`${Daylight.Settings.UnknownTimeMessage}${String(timeOfDay)}`);
      }
    }
  },
});
