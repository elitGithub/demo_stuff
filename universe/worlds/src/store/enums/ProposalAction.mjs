const ACTION_VALUES = Object.freeze({
  Add: 'add',
  Replace: 'replace',
  Retire: 'retire',
  Field: 'field',
});

const ACTION_LABELS = Object.freeze({
  [ACTION_VALUES.Add]: 'Add',
  [ACTION_VALUES.Replace]: 'Replace',
  [ACTION_VALUES.Retire]: 'Retire',
  [ACTION_VALUES.Field]: 'Field',
});

export const ProposalAction = Object.freeze({
  ...ACTION_VALUES,
  AllValues: Object.freeze(Object.values(ACTION_VALUES)),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    if (typeof value !== 'string' || !Object.hasOwn(ACTION_LABELS, value)) {
      throw new RangeError(`Unknown ProposalAction: ${String(value)}`);
    }
    return ACTION_LABELS[value];
  },
});
