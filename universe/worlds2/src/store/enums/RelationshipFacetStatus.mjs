export const RelationshipFacetStatus = Object.freeze({
  Active: 'active',
  Faded: 'faded',
  AllValues: Object.freeze(['active', 'faded']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown RelationshipFacetStatus: ',
    Labels: Object.freeze({
      Active: 'Active',
      Faded: 'Faded',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === RelationshipFacetStatus.Settings.StringType &&
      RelationshipFacetStatus.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = RelationshipFacetStatus.Settings.Labels;
    switch (value) {
      case RelationshipFacetStatus.Active: {
        return labels.Active;
      }
      case RelationshipFacetStatus.Faded: {
        return labels.Faded;
      }
      default: {
        throw new RangeError(`${RelationshipFacetStatus.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
