export const RelationshipMilestoneWeight = Object.freeze({
  Core: 'core',
  Notable: 'notable',
  AllValues: Object.freeze(['core', 'notable']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown RelationshipMilestoneWeight: ',
    Labels: Object.freeze({
      Core: 'Core',
      Notable: 'Notable',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === RelationshipMilestoneWeight.Settings.StringType &&
      RelationshipMilestoneWeight.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = RelationshipMilestoneWeight.Settings.Labels;
    switch (value) {
      case RelationshipMilestoneWeight.Core: {
        return labels.Core;
      }
      case RelationshipMilestoneWeight.Notable: {
        return labels.Notable;
      }
      default: {
        throw new RangeError(`${RelationshipMilestoneWeight.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
