import { ArgumentCheck } from '../../engine/ArgumentCheck.mjs';
import { EnumNames } from '../EnumNames.mjs';

export const TimeOfDay = Object.freeze({
  Dawn: 'dawn',
  Morning: 'morning',
  Noon: 'noon',
  Afternoon: 'afternoon',
  Dusk: 'dusk',
  Evening: 'evening',
  Night: 'night',
  Midnight: 'midnight',
  Order: Object.freeze([
    'dawn',
    'morning',
    'noon',
    'afternoon',
    'dusk',
    'evening',
    'night',
    'midnight',
  ]),
  Default: 'morning',
  Settings: Object.freeze({
    UnknownMessage: 'Unknown TimeOfDay: ',
    NoMatchLength: 0,
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case TimeOfDay.Dawn: {
        return 'Dawn';
      }
      case TimeOfDay.Morning: {
        return 'Morning';
      }
      case TimeOfDay.Noon: {
        return 'Noon';
      }
      case TimeOfDay.Afternoon: {
        return 'Afternoon';
      }
      case TimeOfDay.Dusk: {
        return 'Dusk';
      }
      case TimeOfDay.Evening: {
        return 'Evening';
      }
      case TimeOfDay.Night: {
        return 'Night';
      }
      case TimeOfDay.Midnight: {
        return 'Midnight';
      }
      default: {
        throw new RangeError(`${TimeOfDay.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @returns {ReadonlyArray<string>}
   */
  labels() {
    return Object.freeze(TimeOfDay.Order.map((value) => TimeOfDay.label(value)));
  },

  /**
   * @param {string} text
   * @returns {string}
   * @throws {TypeError}
   */
  fromText(text) {
    const lowered = ArgumentCheck.requireString(text, EnumNames.Settings.TextField).toLowerCase();
    let best = TimeOfDay.Default;
    let bestLength = TimeOfDay.Settings.NoMatchLength;
    for (const value of TimeOfDay.Order) {
      const name = TimeOfDay.label(value).toLowerCase();
      if (lowered.includes(name) && name.length > bestLength) {
        best = value;
        bestLength = name.length;
      }
    }
    return best;
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(TimeOfDay.Order, TimeOfDay.label, text);
  },
});
