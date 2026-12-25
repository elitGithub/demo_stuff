import { TimeOfDay } from '../store/enums/TimeOfDay.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';

export class PlayerSceneHeader {
  static Settings = Object.freeze({
    TextField: 'rawText',
    CommaSeparator: ',',
    LocationJoiner: ', ',
    Zero: 0,
    One: 1,
    GroupTwo: 2,
    GroupThree: 3,
    MaxSegments: 5,
    MaxLocationLength: 120,
    AmMarker: 'am',
    MinHour24: 0,
    MaxHour24: 23,
    MinHour12: 1,
    MaxHour12: 12,
    TwelveHourOffset: 12,
    MinMinute: 0,
    MaxMinute: 59,
    MinDay: 1,
    Radix: 10,
    HeaderLinePattern: /^(?:(\*{1,2}|_{1,2})\[([^\[\]\r\n]+)\]\1|\[([^\[\]\r\n]+)\])[ \t]*(?:\r?\n|$)/,
    ForbiddenPattern: /[\p{Cc}<>]/u,
    TimeLookalikePattern: /^\d{1,2}:\d{1,2}(?:\s*(?:am|pm))?$/i,
    Time12Pattern: /^(\d{1,2}):(\d{2})\s*(am|pm)$/i,
    Time24Pattern: /^(\d{1,2}):(\d{2})$/,
    DayTokenPattern: /^day\s+(-?\d+)$/i,
    WeekdayMap: Object.freeze({
      monday: 'Monday',
      mon: 'Monday',
      tuesday: 'Tuesday',
      tue: 'Tuesday',
      wednesday: 'Wednesday',
      wed: 'Wednesday',
      thursday: 'Thursday',
      thu: 'Thursday',
      friday: 'Friday',
      fri: 'Friday',
      saturday: 'Saturday',
      sat: 'Saturday',
      sunday: 'Sunday',
      sun: 'Sunday',
    }),
  });

  /**
   * @param {string} rawText
   * @returns {Readonly<{hours: number | null, minutes: number | null, timeOfDay: string | null, explicitDay: number | null, dayOfWeek: string | null, location: string | null, rawHeader: string}> | null}
   * @throws {TypeError}
   */
  static parse(rawText) {
    const settings = PlayerSceneHeader.Settings;
    const text = ArgumentCheck.requireString(rawText, settings.TextField).trim();
    if (text.length === settings.Zero) {
      return null;
    }
    const headerMatch = settings.HeaderLinePattern.exec(text);
    if (headerMatch === null) {
      return null;
    }
    const rawHeader = headerMatch[settings.Zero].trim();
    const interior = headerMatch[settings.GroupTwo] ?? headerMatch[settings.GroupThree];
    if (!interior.isWellFormed() || settings.ForbiddenPattern.test(interior)) {
      return null;
    }
    const segments = interior.split(settings.CommaSeparator).map((segment) => segment.trim());
    if (
      segments.length < settings.One ||
      segments.length > settings.MaxSegments ||
      segments.some((segment) => segment.length === settings.Zero)
    ) {
      return null;
    }

    let wallClockCount = settings.Zero;
    let namedTimeCount = settings.Zero;
    let hours = null;
    let minutes = null;
    let timeOfDay = null;
    let explicitDay = null;
    let dayCount = settings.Zero;
    let dayOfWeek = null;
    let weekdayCount = settings.Zero;
    const locationParts = [];

    for (const segment of segments) {
      if (settings.TimeLookalikePattern.test(segment)) {
        const twelveMatch = settings.Time12Pattern.exec(segment);
        if (twelveMatch !== null) {
          const rawHour = Number.parseInt(twelveMatch[settings.One], settings.Radix);
          const parsedMinute = Number.parseInt(twelveMatch[settings.GroupTwo], settings.Radix);
          if (
            rawHour < settings.MinHour12 ||
            rawHour > settings.MaxHour12 ||
            parsedMinute < settings.MinMinute ||
            parsedMinute > settings.MaxMinute
          ) {
            return null;
          }
          const isAm = twelveMatch[settings.GroupThree].toLowerCase() === settings.AmMarker;
          if (isAm) {
            hours = rawHour === settings.MaxHour12 ? settings.MinHour24 : rawHour;
          } else {
            hours = rawHour === settings.MaxHour12 ? settings.MaxHour12 : rawHour + settings.TwelveHourOffset;
          }
          minutes = parsedMinute;
          wallClockCount += settings.One;
          continue;
        }

        const twentyFourMatch = settings.Time24Pattern.exec(segment);
        if (twentyFourMatch === null) {
          return null;
        }
        const parsedHour = Number.parseInt(twentyFourMatch[settings.One], settings.Radix);
        const parsedMinute = Number.parseInt(twentyFourMatch[settings.GroupTwo], settings.Radix);
        if (
          parsedHour < settings.MinHour24 ||
          parsedHour > settings.MaxHour24 ||
          parsedMinute < settings.MinMinute ||
          parsedMinute > settings.MaxMinute
        ) {
          return null;
        }
        hours = parsedHour;
        minutes = parsedMinute;
        wallClockCount += settings.One;
        continue;
      }

      const namedTime = TimeOfDay.fromName(segment);
      if (namedTime !== null) {
        timeOfDay = namedTime;
        namedTimeCount += settings.One;
        continue;
      }

      const dayMatch = settings.DayTokenPattern.exec(segment);
      if (dayMatch !== null) {
        const parsedDay = Number.parseInt(dayMatch[settings.One], settings.Radix);
        if (!Number.isSafeInteger(parsedDay) || parsedDay < settings.MinDay) {
          return null;
        }
        explicitDay = parsedDay;
        dayCount += settings.One;
        continue;
      }

      const loweredSegment = segment.toLowerCase();
      if (Object.hasOwn(settings.WeekdayMap, loweredSegment)) {
        dayOfWeek = settings.WeekdayMap[loweredSegment];
        weekdayCount += settings.One;
        continue;
      }

      locationParts.push(segment);
    }

    if (
      wallClockCount > settings.One ||
      namedTimeCount > settings.One ||
      wallClockCount + namedTimeCount === settings.Zero ||
      dayCount > settings.One ||
      weekdayCount > settings.One
    ) {
      return null;
    }

    const location = locationParts.length > settings.Zero
      ? locationParts.join(settings.LocationJoiner)
      : null;
    if (
      location !== null &&
      Array.from(location).length > settings.MaxLocationLength
    ) {
      return null;
    }

    return Object.freeze({
      hours,
      minutes,
      timeOfDay,
      explicitDay,
      dayOfWeek,
      location,
      rawHeader,
    });
  }

  static {
    Object.freeze(this);
  }
}
