import { TimeOfDay } from '../store/enums/TimeOfDay.mjs';
import { EncounterRoller } from './EncounterRoller.mjs';

export class Clock {
  static Settings = Object.freeze({
    MinimumDay: 1,
    MinimumCount: 0,
    EqualComparison: 0,
    DayMessage: 'day must be a positive integer: ',
    DayTypeMessage: 'day must be a number.',
    StepsMessage: 'steps must be a non-negative integer: ',
    CountMessage: 'count must be a non-negative integer: ',
    OddsMessage: 'odds must be a non-negative integer: ',
    RandomMessage: 'random must be a function.',
    BlockTag: 'clock',
    LineField: 'clockLine',
  });

  /**
   * @param {number} day
   * @param {string} timeLabel
   * @returns {Readonly<{day: number, timeOfDay: string}>}
   * @throws {TypeError | RangeError}
   */
  static of(day, timeLabel) {
    if (typeof day !== 'number') {
      throw new TypeError(Clock.Settings.DayTypeMessage);
    }
    if (!Number.isInteger(day) || day < Clock.Settings.MinimumDay) {
      throw new RangeError(`${Clock.Settings.DayMessage}${String(day)}`);
    }
    return Object.freeze({ day, timeOfDay: TimeOfDay.fromText(timeLabel) });
  }

  /**
   * @param {{day: number, timeOfDay: string}} first
   * @param {{day: number, timeOfDay: string}} second
   * @returns {number}
   */
  static compare(first, second) {
    return (first.day - second.day)
      || (TimeOfDay.Order.indexOf(first.timeOfDay) - TimeOfDay.Order.indexOf(second.timeOfDay));
  }

  /**
   * @param {{day: number, timeOfDay: string}} clock
   * @param {number} steps
   * @returns {Readonly<{day: number, timeOfDay: string}>}
   * @throws {RangeError}
   */
  static advance(clock, steps) {
    Clock.#requireCount(steps, Clock.Settings.StepsMessage);
    const position = TimeOfDay.Order.indexOf(clock.timeOfDay) + steps;
    return Object.freeze({
      day: clock.day + Math.floor(position / TimeOfDay.Order.length),
      timeOfDay: TimeOfDay.Order[position % TimeOfDay.Order.length],
    });
  }

  /**
   * @param {{day: number, timeOfDay: string}} first
   * @param {{day: number, timeOfDay: string}} second
   * @returns {Readonly<{day: number, timeOfDay: string}>}
   */
  static later(first, second) {
    return Clock.compare(first, second) >= Clock.Settings.EqualComparison ? first : second;
  }

  /**
   * @param {{count: number, odds: number, random: () => number}} options
   * @returns {number}
   * @throws {TypeError | RangeError}
   */
  static rollSteps({ count, odds, random }) {
    Clock.#requireCount(count, Clock.Settings.CountMessage);
    Clock.#requireCount(odds, Clock.Settings.OddsMessage);
    if (typeof random !== 'function') {
      throw new TypeError(Clock.Settings.RandomMessage);
    }
    return Array.from({ length: count }, () => EncounterRoller.rollsOneIn(odds, random))
      .filter(Boolean)
      .length;
  }

  /**
   * @param {{day: number, timeOfDay: string}} clock
   * @returns {string}
   */
  static timeLabel(clock) {
    return TimeOfDay.label(clock.timeOfDay);
  }

  /**
   * @param {number} value
   * @param {string} message
   * @returns {void}
   * @throws {RangeError}
   */
  static #requireCount(value, message) {
    if (!Number.isInteger(value) || value < Clock.Settings.MinimumCount) {
      throw new RangeError(`${message}${String(value)}`);
    }
  }

  static {
    Object.freeze(this);
  }
}
