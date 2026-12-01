export const CampaignType = Object.freeze({
  Ensemble: 'ensemble',
  Solo: 'solo',
  AllValues: Object.freeze(['ensemble', 'solo']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case CampaignType.Ensemble: {
        return 'Ensemble';
      }
      case CampaignType.Solo: {
        return 'Solo';
      }
      default: {
        throw new RangeError(`Unknown CampaignType: ${String(value)}`);
      }
    }
  },
});
