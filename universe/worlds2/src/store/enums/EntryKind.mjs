export const EntryKind = Object.freeze({
  Direction: 'direction',
  Status: 'status',
  Relationship: 'relationship',
  Knowledge: 'knowledge',
  Want: 'want',
  Belief: 'belief',
  Like: 'like',
  Dislike: 'dislike',
  SexualPreference: 'sexual_preference',
  Trait: 'trait',
  Habit: 'habit',
  Ability: 'ability',
  Other: 'other',
  AllValues: Object.freeze([
    'direction',
    'status',
    'relationship',
    'knowledge',
    'want',
    'belief',
    'like',
    'dislike',
    'sexual_preference',
    'trait',
    'habit',
    'ability',
    'other',
  ]),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'direction': {
        return 'Direction';
      }
      case 'status': {
        return 'Status';
      }
      case 'relationship': {
        return 'Relationship';
      }
      case 'knowledge': {
        return 'Knowledge';
      }
      case 'want': {
        return 'Want';
      }
      case 'belief': {
        return 'Belief';
      }
      case 'like': {
        return 'Like';
      }
      case 'dislike': {
        return 'Dislike';
      }
      case 'sexual_preference': {
        return 'Sexual preference';
      }
      case 'trait': {
        return 'Trait';
      }
      case 'habit': {
        return 'Habit';
      }
      case 'ability': {
        return 'Ability';
      }
      case 'other': {
        return 'Other';
      }
      default: {
        throw new RangeError(`Unknown EntryKind: ${String(value)}`);
      }
    }
  },
});
