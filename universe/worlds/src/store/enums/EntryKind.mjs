const KIND_VALUES = Object.freeze({
  Direction: 'direction',
  Status: 'status',
  Relationship: 'relationship',
  Want: 'want',
  Belief: 'belief',
  Like: 'like',
  Dislike: 'dislike',
  SexualPreference: 'sexual_preference',
  Trait: 'trait',
  Habit: 'habit',
  Ability: 'ability',
  Other: 'other',
});

const KIND_LABELS = Object.freeze({
  [KIND_VALUES.Direction]: 'Direction',
  [KIND_VALUES.Status]: 'Status',
  [KIND_VALUES.Relationship]: 'Relationship',
  [KIND_VALUES.Want]: 'Want',
  [KIND_VALUES.Belief]: 'Belief',
  [KIND_VALUES.Like]: 'Like',
  [KIND_VALUES.Dislike]: 'Dislike',
  [KIND_VALUES.SexualPreference]: 'Sexual preference',
  [KIND_VALUES.Trait]: 'Trait',
  [KIND_VALUES.Habit]: 'Habit',
  [KIND_VALUES.Ability]: 'Ability',
  [KIND_VALUES.Other]: 'Other',
});

export const EntryKind = Object.freeze({
  ...KIND_VALUES,
  AllValues: Object.freeze(Object.values(KIND_VALUES)),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    if (typeof value !== 'string' || !Object.hasOwn(KIND_LABELS, value)) {
      throw new RangeError(`Unknown EntryKind: ${String(value)}`);
    }
    return KIND_LABELS[value];
  },
});
