import { TimeOfDay } from '../store/enums/TimeOfDay.mjs';
import { EncounterRoller } from './EncounterRoller.mjs';

export class Clock {
  static Settings = Object.freeze({
    MinimumDay: 1,
    MinimumCount: 0,
    EqualComparison: 0,
    DefaultSlotMinutes: 0,
    DayIncrement: 1,
    MinutesPerHour: 60,
    MinutesPerDay: 1440,
    MinHour: 0,
    MaxHour: 23,
    MinMinute: 0,
    MaxMinute: 59,
    Weekdays: Object.freeze([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]),
    SlotSchedule: Object.freeze([
      Object.freeze({ timeOfDay: TimeOfDay.Dawn, startHour: 5, endHour: 5, durationMinutes: 60, offsetMinutes: 0 }),
      Object.freeze({ timeOfDay: TimeOfDay.Morning, startHour: 6, endHour: 10, durationMinutes: 300, offsetMinutes: 60 }),
      Object.freeze({ timeOfDay: TimeOfDay.Noon, startHour: 11, endHour: 12, durationMinutes: 120, offsetMinutes: 360 }),
      Object.freeze({ timeOfDay: TimeOfDay.Afternoon, startHour: 13, endHour: 16, durationMinutes: 240, offsetMinutes: 480 }),
      Object.freeze({ timeOfDay: TimeOfDay.Dusk, startHour: 17, endHour: 17, durationMinutes: 60, offsetMinutes: 720 }),
      Object.freeze({ timeOfDay: TimeOfDay.Evening, startHour: 18, endHour: 20, durationMinutes: 180, offsetMinutes: 780 }),
      Object.freeze({ timeOfDay: TimeOfDay.Night, startHour: 21, endHour: 23, durationMinutes: 180, offsetMinutes: 960 }),
      Object.freeze({ timeOfDay: TimeOfDay.Midnight, startHour: 0, endHour: 4, durationMinutes: 300, offsetMinutes: 1140 }),
    ]),
    DayMessage: 'day must be a positive integer: ',
    DayTypeMessage: 'day must be a number.',
    SlotMinutesTypeMessage: 'slotMinutes must be a number.',
    SlotMinutesRangeMessage: 'slotMinutes must be within the slot duration: ',
    TimeOfDayMessage: 'Unknown TimeOfDay for Clock: ',
    ClockTypeMessage: 'clock must be an object with day and timeOfDay.',
    OptionsTypeMessage: 'fromWallClock options must be a plain object.',
    HoursTypeMessage: 'hours must be a number.',
    HoursRangeMessage: 'hours must be an integer from 0 to 23: ',
    MinutesTypeMessage: 'minutes must be a number.',
    MinutesRangeMessage: 'minutes must be an integer from 0 to 59: ',
    ExplicitDayTypeMessage: 'explicitDay must be null or a number.',
    DayDeltaTypeMessage: 'dayDelta must be a number.',
    DayDeltaRangeMessage: 'dayDelta must be an integer: ',
    StepsMessage: 'steps must be a non-negative integer: ',
    MinutesAddMessage: 'minutes must be a non-negative integer: ',
    CountMessage: 'count must be a non-negative integer: ',
    OddsMessage: 'odds must be a non-negative integer: ',
    RandomMessage: 'random must be a function.',
    BlockTag: 'clock',
    LineField: 'clockLine',
  });

  /**
   * @param {string} timeOfDay
   * @returns {number}
   * @throws {RangeError}
   */
  static slotDurationMinutes(timeOfDay) {
    return Clock.#requireSlotEntry(timeOfDay).durationMinutes;
  }

  /**
   * @param {number} day
   * @param {string} timeLabel
   * @param {number} [slotMinutes]
   * @returns {Readonly<{day: number, timeOfDay: string, slotMinutes: number}>}
   * @throws {TypeError | RangeError}
   */
  static of(day, timeLabel, slotMinutes = Clock.Settings.DefaultSlotMinutes) {
    Clock.#requireIntRange(
      day,
      Clock.Settings.MinimumDay,
      Number.MAX_SAFE_INTEGER,
      Clock.Settings.DayTypeMessage,
      Clock.Settings.DayMessage,
    );
    const timeOfDay = TimeOfDay.fromText(timeLabel);
    const slotDuration = Clock.slotDurationMinutes(timeOfDay);
    Clock.#requireIntRange(
      slotMinutes,
      Clock.Settings.MinimumCount,
      slotDuration - Clock.Settings.DayIncrement,
      Clock.Settings.SlotMinutesTypeMessage,
      Clock.Settings.SlotMinutesRangeMessage,
    );
    return Object.freeze({ day, timeOfDay, slotMinutes });
  }

  /**
   * @param {{day: number, timeOfDay: string, slotMinutes?: number}} first
   * @param {{day: number, timeOfDay: string, slotMinutes?: number}} second
   * @returns {number}
   */
  static compare(first, second) {
    return (first.day - second.day)
      || (TimeOfDay.Order.indexOf(first.timeOfDay) - TimeOfDay.Order.indexOf(second.timeOfDay))
      || ((first.slotMinutes ?? Clock.Settings.DefaultSlotMinutes) - (second.slotMinutes ?? Clock.Settings.DefaultSlotMinutes));
  }

  /**
   * @param {{day: number, timeOfDay: string, slotMinutes?: number}} clock
   * @param {number} steps
   * @returns {Readonly<{day: number, timeOfDay: string, slotMinutes: number}>}
   * @throws {TypeError | RangeError}
   */
  static advance(clock, steps) {
    const normalized = Clock.#normalizeClock(clock);
    Clock.#requireCount(steps, Clock.Settings.StepsMessage);
    const position = TimeOfDay.Order.indexOf(normalized.timeOfDay) + steps;
    return Object.freeze({
      day: normalized.day + Math.floor(position / TimeOfDay.Order.length),
      timeOfDay: TimeOfDay.Order[position % TimeOfDay.Order.length],
      slotMinutes: Clock.Settings.DefaultSlotMinutes,
    });
  }

  /**
   * @param {{day: number, timeOfDay: string, slotMinutes?: number}} clock
   * @param {number} minutes
   * @returns {Readonly<{day: number, timeOfDay: string, slotMinutes: number}>}
   * @throws {TypeError | RangeError}
   */
  static addMinutes(clock, minutes) {
    const normalized = Clock.#normalizeClock(clock);
    Clock.#requireCount(minutes, Clock.Settings.MinutesAddMessage);
    const currentSlot = Clock.#requireSlotEntry(normalized.timeOfDay);
    const totalMinutes = currentSlot.offsetMinutes + normalized.slotMinutes + minutes;
    const dayDelta = Math.floor(totalMinutes / Clock.Settings.MinutesPerDay);
    let remaining = totalMinutes % Clock.Settings.MinutesPerDay;
    for (const slotEntry of Clock.Settings.SlotSchedule) {
      if (remaining < slotEntry.durationMinutes) {
        return Object.freeze({
          day: normalized.day + dayDelta,
          timeOfDay: slotEntry.timeOfDay,
          slotMinutes: remaining,
        });
      }
      remaining -= slotEntry.durationMinutes;
    }
    return normalized;
  }

  /**
   * @param {{currentClock: {day: number, timeOfDay: string, slotMinutes?: number}, hours: number, minutes: number, explicitDay?: number | null}} options
   * @returns {Readonly<{day: number, timeOfDay: string, slotMinutes: number}>}
   * @throws {TypeError | RangeError}
   */
  static fromWallClock(options) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(Clock.Settings.OptionsTypeMessage);
    }
    const {
      currentClock,
      hours,
      minutes,
      explicitDay = null,
    } = options;
    const normalizedCurrent = Clock.#normalizeClock(currentClock);
    Clock.#requireIntRange(
      hours,
      Clock.Settings.MinHour,
      Clock.Settings.MaxHour,
      Clock.Settings.HoursTypeMessage,
      Clock.Settings.HoursRangeMessage,
    );
    Clock.#requireIntRange(
      minutes,
      Clock.Settings.MinMinute,
      Clock.Settings.MaxMinute,
      Clock.Settings.MinutesTypeMessage,
      Clock.Settings.MinutesRangeMessage,
    );
    if (explicitDay !== null) {
      Clock.#requireIntRange(
        explicitDay,
        Clock.Settings.MinimumDay,
        Number.MAX_SAFE_INTEGER,
        Clock.Settings.ExplicitDayTypeMessage,
        Clock.Settings.DayMessage,
      );
    }
    const matchedSlot = Clock.Settings.SlotSchedule.find(
      (entry) => hours >= entry.startHour && hours <= entry.endHour,
    );
    const slotMinutes = (hours - matchedSlot.startHour) * Clock.Settings.MinutesPerHour + minutes;
    if (explicitDay !== null) {
      return Object.freeze({
        day: explicitDay,
        timeOfDay: matchedSlot.timeOfDay,
        slotMinutes,
      });
    }
    const candidate = Object.freeze({
      day: normalizedCurrent.day,
      timeOfDay: matchedSlot.timeOfDay,
      slotMinutes,
    });
    if (Clock.compare(candidate, normalizedCurrent) < Clock.Settings.EqualComparison) {
      return Object.freeze({
        day: normalizedCurrent.day + Clock.Settings.DayIncrement,
        timeOfDay: matchedSlot.timeOfDay,
        slotMinutes,
      });
    }
    return candidate;
  }

  /**
   * @param {string | null} dayOfWeek
   * @param {number} dayDelta
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  static advanceWeekday(dayOfWeek, dayDelta) {
    if (typeof dayDelta !== 'number') {
      throw new TypeError(Clock.Settings.DayDeltaTypeMessage);
    }
    if (!Number.isInteger(dayDelta)) {
      throw new RangeError(`${Clock.Settings.DayDeltaRangeMessage}${String(dayDelta)}`);
    }
    if (typeof dayOfWeek !== 'string' || dayDelta <= Clock.Settings.MinimumCount) {
      return dayOfWeek;
    }
    const lowered = dayOfWeek.trim().toLowerCase();
    const currentIndex = Clock.Settings.Weekdays.findIndex(
      (weekday) => weekday.toLowerCase() === lowered,
    );
    if (currentIndex < Clock.Settings.MinimumCount) {
      return dayOfWeek;
    }
    const nextIndex = (currentIndex + (dayDelta % Clock.Settings.Weekdays.length)) % Clock.Settings.Weekdays.length;
    return Clock.Settings.Weekdays[nextIndex];
  }

  /**
   * @param {{day: number, timeOfDay: string, slotMinutes?: number}} first
   * @param {{day: number, timeOfDay: string, slotMinutes?: number}} second
   * @returns {Readonly<{day: number, timeOfDay: string, slotMinutes?: number}>}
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
   * @throws {RangeError}
   */
  static timeLabel(clock) {
    return TimeOfDay.label(clock.timeOfDay);
  }

  /**
   * @param {string} timeOfDay
   * @returns {Readonly<{timeOfDay: string, startHour: number, endHour: number, durationMinutes: number, offsetMinutes: number}>}
   * @throws {RangeError}
   */
  static #requireSlotEntry(timeOfDay) {
    const slotEntry = Clock.Settings.SlotSchedule.find((entry) => entry.timeOfDay === timeOfDay);
    if (slotEntry === undefined) {
      throw new RangeError(`${Clock.Settings.TimeOfDayMessage}${String(timeOfDay)}`);
    }
    return slotEntry;
  }

  /**
   * @param {{day: number, timeOfDay: string, slotMinutes?: number}} clock
   * @returns {Readonly<{day: number, timeOfDay: string, slotMinutes: number}>}
   * @throws {TypeError | RangeError}
   */
  static #normalizeClock(clock) {
    if (clock === null || typeof clock !== 'object' || Array.isArray(clock)) {
      throw new TypeError(Clock.Settings.ClockTypeMessage);
    }
    Clock.#requireIntRange(
      clock.day,
      Clock.Settings.MinimumDay,
      Number.MAX_SAFE_INTEGER,
      Clock.Settings.DayTypeMessage,
      Clock.Settings.DayMessage,
    );
    const slotEntry = Clock.#requireSlotEntry(clock.timeOfDay);
    const rawSlotMinutes = clock.slotMinutes === undefined
      ? Clock.Settings.DefaultSlotMinutes
      : clock.slotMinutes;
    Clock.#requireIntRange(
      rawSlotMinutes,
      Clock.Settings.MinimumCount,
      slotEntry.durationMinutes - Clock.Settings.DayIncrement,
      Clock.Settings.SlotMinutesTypeMessage,
      Clock.Settings.SlotMinutesRangeMessage,
    );
    return Object.freeze({
      day: clock.day,
      timeOfDay: slotEntry.timeOfDay,
      slotMinutes: rawSlotMinutes,
    });
  }

  /**
   * @param {unknown} value
   * @param {number} min
   * @param {number} max
   * @param {string} typeMessage
   * @param {string} rangeMessage
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #requireIntRange(value, min, max, typeMessage, rangeMessage) {
    if (typeof value !== 'number') {
      throw new TypeError(typeMessage);
    }
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new RangeError(`${rangeMessage}${String(value)}`);
    }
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
