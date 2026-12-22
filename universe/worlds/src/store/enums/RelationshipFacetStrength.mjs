export const RelationshipFacetStrength = Object.freeze({
  Faint: 'faint',
  Steady: 'steady',
  Deep: 'deep',
  AllValues: Object.freeze(['faint', 'steady', 'deep']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown RelationshipFacetStrength: ',
    Labels: Object.freeze({
      Faint: 'Faint',
      Steady: 'Steady',
      Deep: 'Deep',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === RelationshipFacetStrength.Settings.StringType &&
      RelationshipFacetStrength.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = RelationshipFacetStrength.Settings.Labels;
    switch (value) {
      case RelationshipFacetStrength.Faint: {
        return labels.Faint;
      }
      case RelationshipFacetStrength.Steady: {
        return labels.Steady;
      }
      case RelationshipFacetStrength.Deep: {
        return labels.Deep;
      }
      default: {
        throw new RangeError(`${RelationshipFacetStrength.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
