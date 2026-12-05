export class CampaignLines {
  static Settings = Object.freeze({
    Label: Object.freeze({
      Premise: 'Premise',
      Style: 'Style',
    }),
    ColonSeparator: ': ',
  });

  /**
   * @param {{premise?: string, styleNotes?: string}} campaign
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static of(campaign) {
    const settings = CampaignLines.Settings;
    const fields = [
      [settings.Label.Premise, campaign.premise],
      [settings.Label.Style, campaign.styleNotes],
    ];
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
}
