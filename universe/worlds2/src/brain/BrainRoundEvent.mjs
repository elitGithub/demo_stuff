export const BrainRoundEvent = Object.freeze({
  RoundStarted: 'round_started',
  CharacterStarted: 'character_started',
  SummaryDone: 'summary_done',
  CharacterDone: 'character_done',
  CharacterFailed: 'character_failed',
  Done: 'done',
  AllValues: Object.freeze([
    'round_started',
    'character_started',
    'summary_done',
    'character_done',
    'character_failed',
    'done',
  ]),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'round_started': {
        return 'Round started';
      }
      case 'character_started': {
        return 'Character started';
      }
      case 'summary_done': {
        return 'Summary done';
      }
      case 'character_done': {
        return 'Character done';
      }
      case 'character_failed': {
        return 'Character failed';
      }
      case 'done': {
        return 'Done';
      }
      default: {
        throw new RangeError(`Unknown BrainRoundEvent: ${String(value)}`);
      }
    }
  },
});
