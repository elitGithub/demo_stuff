export const RelationshipFacetKind = Object.freeze({
  Likes: 'likes',
  Loves: 'loves',
  Desires: 'desires',
  Trusts: 'trusts',
  Respects: 'respects',
  Protects: 'protects',
  Distrusts: 'distrusts',
  Resents: 'resents',
  Hates: 'hates',
  Fears: 'fears',
  AllValues: Object.freeze([
    'likes',
    'loves',
    'desires',
    'trusts',
    'respects',
    'protects',
    'distrusts',
    'resents',
    'hates',
    'fears',
  ]),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown RelationshipFacetKind: ',
    Labels: Object.freeze({
      Likes: 'Likes',
      Loves: 'Loves',
      Desires: 'Desires',
      Trusts: 'Trusts',
      Respects: 'Respects',
      Protects: 'Protects',
      Distrusts: 'Distrusts',
      Resents: 'Resents',
      Hates: 'Hates',
      Fears: 'Fears',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === RelationshipFacetKind.Settings.StringType &&
      RelationshipFacetKind.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = RelationshipFacetKind.Settings.Labels;
    switch (value) {
      case RelationshipFacetKind.Likes: {
        return labels.Likes;
      }
      case RelationshipFacetKind.Loves: {
        return labels.Loves;
      }
      case RelationshipFacetKind.Desires: {
        return labels.Desires;
      }
      case RelationshipFacetKind.Trusts: {
        return labels.Trusts;
      }
      case RelationshipFacetKind.Respects: {
        return labels.Respects;
      }
      case RelationshipFacetKind.Protects: {
        return labels.Protects;
      }
      case RelationshipFacetKind.Distrusts: {
        return labels.Distrusts;
      }
      case RelationshipFacetKind.Resents: {
        return labels.Resents;
      }
      case RelationshipFacetKind.Hates: {
        return labels.Hates;
      }
      case RelationshipFacetKind.Fears: {
        return labels.Fears;
      }
      default: {
        throw new RangeError(`${RelationshipFacetKind.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
