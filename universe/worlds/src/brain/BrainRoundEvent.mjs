const EVENT_VALUES = Object.freeze({
  RoundStarted: 'round_started',
  CharacterStarted: 'character_started',
  SummaryDone: 'summary_done',
  CharacterDone: 'character_done',
  CharacterFailed: 'character_failed',
  Done: 'done',
});

const EVENT_LABELS = Object.freeze({
  [EVENT_VALUES.RoundStarted]: 'Round started',
  [EVENT_VALUES.CharacterStarted]: 'Character started',
  [EVENT_VALUES.SummaryDone]: 'Summary done',
  [EVENT_VALUES.CharacterDone]: 'Character done',
  [EVENT_VALUES.CharacterFailed]: 'Character failed',
  [EVENT_VALUES.Done]: 'Done',
});

export const BrainRoundEvent = Object.freeze({
  ...EVENT_VALUES,
  AllValues: Object.freeze(Object.values(EVENT_VALUES)),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    if (typeof value !== 'string' || !Object.hasOwn(EVENT_LABELS, value)) {
      throw new RangeError(`Unknown BrainRoundEvent: ${String(value)}`);
    }
    return EVENT_LABELS[value];
  },
});
