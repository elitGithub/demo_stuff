export class CampaignRuleText {
  static Settings = Object.freeze({
    MissingRule: 'Rule is not in the campaign: ',
  });

  /**
   * @param {{listCampaignRules: (campaignId: string) => ReadonlyArray<{ruleId: string, text: string}>}} store
   * @param {string} campaignId
   * @param {string} ruleId
   * @returns {string}
   * @throws {RangeError}
   */
  static of(store, campaignId, ruleId) {
    const rule = store.listCampaignRules(campaignId).find((candidate) => candidate.ruleId === ruleId);
    if (rule === undefined) {
      throw new RangeError(`${CampaignRuleText.Settings.MissingRule}${ruleId}`);
    }
    return rule.text;
  }

  static {
    Object.freeze(this);
  }
}
