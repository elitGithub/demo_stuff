export const ProposalAction = Object.freeze({
  Add: 'add',
  Replace: 'replace',
  Retire: 'retire',
  Field: 'field',
  RelRoot: 'rel_root',
  RelFacetAdd: 'rel_facet_add',
  RelFacetUpdate: 'rel_facet_update',
  RelFacetFade: 'rel_facet_fade',
  RelMilestone: 'rel_milestone',
  AllValues: Object.freeze([
    'add',
    'replace',
    'retire',
    'field',
    'rel_root',
    'rel_facet_add',
    'rel_facet_update',
    'rel_facet_fade',
    'rel_milestone',
  ]),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown ProposalAction: ',
    Labels: Object.freeze({
      Add: 'Add',
      Replace: 'Replace',
      Retire: 'Retire',
      Field: 'Field',
      RelRoot: 'Update relationship',
      RelFacetAdd: 'Add feeling',
      RelFacetUpdate: 'Update feeling',
      RelFacetFade: 'Fade feeling',
      RelMilestone: 'Record turning point',
    }),
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = ProposalAction.Settings.Labels;
    switch (value) {
      case ProposalAction.Add: {
        return labels.Add;
      }
      case ProposalAction.Replace: {
        return labels.Replace;
      }
      case ProposalAction.Retire: {
        return labels.Retire;
      }
      case ProposalAction.Field: {
        return labels.Field;
      }
      case ProposalAction.RelRoot: {
        return labels.RelRoot;
      }
      case ProposalAction.RelFacetAdd: {
        return labels.RelFacetAdd;
      }
      case ProposalAction.RelFacetUpdate: {
        return labels.RelFacetUpdate;
      }
      case ProposalAction.RelFacetFade: {
        return labels.RelFacetFade;
      }
      case ProposalAction.RelMilestone: {
        return labels.RelMilestone;
      }
      default: {
        throw new RangeError(`${ProposalAction.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
