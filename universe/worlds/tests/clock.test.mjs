import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Clock } from '../src/engine/Clock.mjs';
import { EncounterRoller } from '../src/engine/EncounterRoller.mjs';
import { EnumNames } from '../src/store/EnumNames.mjs';
import { TimeCause } from '../src/store/enums/TimeCause.mjs';
import { TimeOfDay } from '../src/store/enums/TimeOfDay.mjs';

const Suite = Object.freeze({
  Day: 3,
  PreviousDay: 2,
  NextDay: 4,
  DayAfterTwenty: 6,
  FailMessage: 'random must not be called',
  InvalidDays: Object.freeze([0, -1, 1.5, Number.NaN]),
  InvalidDayType: '3',
  NoSteps: 0,
  OneStep: 1,
  TenSteps: 10,
  TwentySteps: 20,
  InvalidCounts: Object.freeze([-1, 1.5, Number.NaN, '2']),
  Odds: 4,
  NoOdds: 0,
  OddsOne: 1,
  Count: 3,
  NoCount: 0,
  SingleCount: 1,
  BelowDraw: 0.1,
  AtDraw: 0.25,
  AboveDraw: 0.9,
  OutOfRangeDraw: 1,
  UnknownValue: 'nowhere',
  NotText: 42,
  NotFunction: 'random',
  TieText: 'dawn till dusk',
  PaddedEvening: ' evening ',
  UpperPlayer: ' PLAYER ',
  UpperLabel: 'STORY',
  TextCases: Object.freeze([
    Object.freeze({ text: 'late afternoon', expected: TimeOfDay.Afternoon }),
    Object.freeze({ text: 'MIDNIGHT', expected: TimeOfDay.Midnight }),
    Object.freeze({ text: 'noon', expected: TimeOfDay.Noon }),
    Object.freeze({ text: 'overnight', expected: TimeOfDay.Night }),
    Object.freeze({ text: 'noonday', expected: TimeOfDay.Noon }),
    Object.freeze({ text: 'DUSK', expected: TimeOfDay.Dusk }),
    Object.freeze({ text: 'afternoon', expected: TimeOfDay.Afternoon }),
    Object.freeze({ text: 'midnight', expected: TimeOfDay.Midnight }),
    Object.freeze({ text: '3pm', expected: TimeOfDay.Default }),
    Object.freeze({ text: 'Twilight', expected: TimeOfDay.Default }),
    Object.freeze({ text: '', expected: TimeOfDay.Default }),
  ]),
  RejectedNames: Object.freeze(['late evening', '3pm', '', 'eve']),
  StepLabels: Object.freeze(['Dawn', 'Morning', 'Noon', 'Afternoon', 'Dusk', 'Evening', 'Night', 'Midnight']),
});

/**
 * @param {ReadonlyArray<number>} draws
 * @returns {{random: () => number, drawCount: () => number}}
 */
function scriptedRandom(draws) {
  let used = Suite.NoCount;
  return {
    random: () => {
      const draw = draws[used];
      used += Suite.SingleCount;
      return draw;
    },
    drawCount: () => used,
  };
}

/**
 * @returns {number}
 * @throws {Error}
 */
function failingRandom() {
  throw new Error(Suite.FailMessage);
}

/**
 * @param {number} day
 * @param {string} timeOfDay
 * @returns {Readonly<{day: number, timeOfDay: string}>}
 * @throws {TypeError | RangeError}
 */
function clockAt(day, timeOfDay) {
  return Clock.of(day, TimeOfDay.label(timeOfDay));
}

/**
 * @param {{day: number, timeOfDay: string}} clock
 * @returns {void}
 */
function assertFrozenClock(clock) {
  assert.equal(Object.isFrozen(clock), true);
  assert.throws(() => {
    clock.day = Suite.NextDay;
  }, TypeError);
}

describe('TimeOfDay', () => {
  it('fromText maps by the longest contained label', () => {
    for (const { text, expected } of Suite.TextCases) {
      assert.equal(TimeOfDay.fromText(text), expected, text);
    }
  });

  it('fromText gives the earlier step on a tie', () => {
    assert.equal(TimeOfDay.fromText(Suite.TieText), TimeOfDay.Dawn);
  });

  it('fromText refuses non-text', () => {
    assert.throws(() => TimeOfDay.fromText(Suite.NotText), TypeError);
  });

  it('fromName accepts only the eight names', () => {
    assert.equal(TimeOfDay.fromName(Suite.PaddedEvening), TimeOfDay.Evening);
    for (const value of TimeOfDay.Order) {
      assert.equal(TimeOfDay.fromName(TimeOfDay.label(value)), value);
    }
    for (const text of Suite.RejectedNames) {
      assert.equal(TimeOfDay.fromName(text), null, text);
    }
  });

  it('label throws on an unknown value', () => {
    assert.throws(() => TimeOfDay.label(Suite.UnknownValue), RangeError);
  });

  it('labels lists the eight step labels in order and is frozen', () => {
    const labels = TimeOfDay.labels();
    assert.deepEqual(labels, Suite.StepLabels);
    assert.equal(Object.isFrozen(labels), true);
  });
});

describe('TimeCause', () => {
  it('fromName accepts only the two names', () => {
    assert.equal(TimeCause.fromName(Suite.UpperPlayer), TimeCause.Player);
    assert.equal(TimeCause.fromName(Suite.UpperLabel), TimeCause.Story);
    assert.equal(TimeCause.fromName(Suite.UnknownValue), null);
  });

  it('label throws on an unknown value', () => {
    assert.throws(() => TimeCause.label(Suite.UnknownValue), RangeError);
  });
});

describe('EnumNames', () => {
  it('find throws on a non-string', () => {
    assert.throws(() => EnumNames.find(TimeCause.Values, TimeCause.label, Suite.NotText), TypeError);
  });
});

describe('Clock', () => {
  it('of builds a frozen clock and maps the text', () => {
    const clock = Clock.of(Suite.Day, Suite.PaddedEvening);
    assert.deepEqual(clock, clockAt(Suite.Day, TimeOfDay.Evening));
    assertFrozenClock(clock);
  });

  it('of refuses a bad day', () => {
    for (const day of Suite.InvalidDays) {
      assert.throws(() => Clock.of(day, Suite.PaddedEvening), RangeError);
    }
    assert.throws(() => Clock.of(Suite.InvalidDayType, Suite.PaddedEvening), TypeError);
    assert.throws(() => Clock.of(Suite.Day, Suite.NotText), TypeError);
  });

  it('advance crosses midnight into the next day', () => {
    const night = clockAt(Suite.Day, TimeOfDay.Night);
    const midnight = clockAt(Suite.Day, TimeOfDay.Midnight);
    const evening = clockAt(Suite.Day, TimeOfDay.Evening);

    assert.deepEqual(Clock.advance(night, Suite.OneStep), midnight);
    assert.deepEqual(Clock.advance(midnight, Suite.OneStep), clockAt(Suite.NextDay, TimeOfDay.Dawn));
    assert.deepEqual(Clock.advance(evening, Suite.TenSteps), clockAt(Suite.NextDay, TimeOfDay.Midnight));
    assert.deepEqual(Clock.advance(evening, Suite.TwentySteps), clockAt(Suite.DayAfterTwenty, TimeOfDay.Morning));
    assert.deepEqual(Clock.advance(evening, Suite.NoSteps), evening);
    assertFrozenClock(Clock.advance(evening, Suite.NoSteps));
    assertFrozenClock(Clock.advance(evening, Suite.TwentySteps));
  });

  it('advance refuses bad steps', () => {
    const clock = Clock.of(Suite.Day, Suite.PaddedEvening);
    for (const steps of Suite.InvalidCounts) {
      assert.throws(() => Clock.advance(clock, steps), RangeError);
    }
  });

  it('compare and later order by day then by step', () => {
    const dawnLater = clockAt(Suite.Day, TimeOfDay.Dawn);
    const midnightEarlier = clockAt(Suite.PreviousDay, TimeOfDay.Midnight);
    const noon = clockAt(Suite.Day, TimeOfDay.Noon);
    const noonCopy = clockAt(Suite.Day, TimeOfDay.Noon);

    assert.ok(Clock.compare(dawnLater, midnightEarlier) > Clock.Settings.EqualComparison);
    assert.ok(Clock.compare(midnightEarlier, dawnLater) < Clock.Settings.EqualComparison);
    assert.ok(Clock.compare(noon, dawnLater) > Clock.Settings.EqualComparison);
    assert.equal(Clock.compare(noon, noonCopy), Clock.Settings.EqualComparison);
    assert.equal(Clock.later(dawnLater, midnightEarlier), dawnLater);
    assert.equal(Clock.later(midnightEarlier, dawnLater), dawnLater);
    assert.equal(Clock.later(noon, noonCopy), noon);
    assertFrozenClock(Clock.later(dawnLater, midnightEarlier));
  });

  it('timeLabel is the step label', () => {
    assert.equal(Clock.timeLabel(Clock.of(Suite.Day, Suite.PaddedEvening)), TimeOfDay.label(TimeOfDay.Evening));
  });

  it('rollSteps counts hits with one draw per item', () => {
    const none = scriptedRandom([]);
    assert.equal(Clock.rollSteps({ count: Suite.NoCount, odds: Suite.Odds, random: none.random }), Suite.NoCount);
    assert.equal(none.drawCount(), Suite.NoCount);

    const single = scriptedRandom([Suite.BelowDraw]);
    assert.equal(Clock.rollSteps({ count: Suite.SingleCount, odds: Suite.Odds, random: single.random }), Suite.SingleCount);
    assert.equal(single.drawCount(), Suite.SingleCount);

    const miss = scriptedRandom([Suite.AboveDraw]);
    assert.equal(Clock.rollSteps({ count: Suite.SingleCount, odds: Suite.Odds, random: miss.random }), Suite.NoCount);

    const several = scriptedRandom([Suite.BelowDraw, Suite.AboveDraw, Suite.BelowDraw]);
    assert.equal(
      Clock.rollSteps({ count: Suite.Count, odds: Suite.Odds, random: several.random }),
      Suite.Count - Suite.SingleCount,
    );
    assert.equal(several.drawCount(), Suite.Count);
  });

  it('rollSteps with odds 0 never draws', () => {
    assert.equal(Clock.rollSteps({ count: Suite.Count, odds: Suite.NoOdds, random: failingRandom }), Suite.NoCount);
  });

  it('rollSteps throws on a draw outside [0, 1)', () => {
    const outside = scriptedRandom([Suite.OutOfRangeDraw]);
    assert.throws(
      () => Clock.rollSteps({ count: Suite.SingleCount, odds: Suite.Odds, random: outside.random }),
      RangeError,
    );
  });

  it('rollSteps refuses bad arguments', () => {
    for (const bad of Suite.InvalidCounts) {
      assert.throws(() => Clock.rollSteps({ count: bad, odds: Suite.Odds, random: failingRandom }), RangeError);
      assert.throws(() => Clock.rollSteps({ count: Suite.Count, odds: bad, random: failingRandom }), RangeError);
    }
    assert.throws(
      () => Clock.rollSteps({ count: Suite.Count, odds: Suite.Odds, random: Suite.NotFunction }),
      TypeError,
    );
  });
});

describe('EncounterRoller.rollsOneIn', () => {
  it('never draws when odds is 0', () => {
    assert.equal(EncounterRoller.rollsOneIn(Suite.NoOdds, failingRandom), false);
  });

  it('hits below 1 / odds and misses at it', () => {
    const below = scriptedRandom([Suite.BelowDraw]);
    const at = scriptedRandom([Suite.AtDraw]);
    const above = scriptedRandom([Suite.AboveDraw]);

    assert.equal(EncounterRoller.rollsOneIn(Suite.Odds, below.random), true);
    assert.equal(EncounterRoller.rollsOneIn(Suite.Odds, at.random), false);
    assert.equal(EncounterRoller.rollsOneIn(Suite.Odds, above.random), false);
    assert.equal(below.drawCount(), Suite.SingleCount);
    assert.equal(at.drawCount(), Suite.SingleCount);
  });

  it('odds 1 always hits', () => {
    const above = scriptedRandom([Suite.AboveDraw]);
    assert.equal(EncounterRoller.rollsOneIn(Suite.OddsOne, above.random), true);
  });
});
