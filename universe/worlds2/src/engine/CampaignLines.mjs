export class CampaignLines {
  static Settings = Object.freeze({
    Label: Object.freeze({
      Premise: 'Premise',
      Style: 'Style',
    }),
    ColonSeparator: ': ',
  });

  /**
   * @param {ReadonlyArray<readonly [string, string | undefined]>} fields
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static labeled(fields) {
    const settings = CampaignLines.Settings;
    const lines = [];
    for (const [label, value] of fields) {
      if (value === undefined) {
        continue;
      }
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        lines.push(`${label}${settings.ColonSeparator}${trimmed}`);
      }
    }
    return Object.freeze(lines);
  }

  /**
   * @param {{premise?: string, styleNotes?: string}} campaign
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static of(campaign) {
    const settings = CampaignLines.Settings;
    return CampaignLines.labeled([
      [settings.Label.Premise, campaign.premise],
      [settings.Label.Style, campaign.styleNotes],
    ]);
  }

  /**
   * @param {{premise?: string}} campaign
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static premise(campaign) {
    return CampaignLines.labeled([[CampaignLines.Settings.Label.Premise, campaign.premise]]);
  }
}
