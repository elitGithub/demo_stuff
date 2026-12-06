import { CampaignRule } from '../store/CampaignRule.mjs';
import { CampaignType } from '../store/enums/CampaignType.mjs';
import { RuleStage } from '../store/enums/RuleStage.mjs';
import { SceneStyle } from '../store/enums/SceneStyle.mjs';

export class RuleLines {
  static Settings = Object.freeze({
    AuthorityLine:
      "What the player writes (the player's note and lines marked as the player's narration) wins over everything else. Then the player overrules in the story state. Then the campaign premise. Then the rules below.",
    LinePrefix: '- ',
    BlockTag: 'campaign_rules',
    SoloOnlyIds: Object.freeze(new Set(['D10', 'N14'])),
    OptionsTypeMessage: 'RuleLines options must be a plain object.',
    RuleTypeMessage: 'rules must hold only CampaignRule instances.',
    LinesTypeMessage: 'Rule lines must be an array of strings.',
  });

  /**
   * @param {readonly CampaignRule[]} rules
   * @param {string} stage
   * @param {?string} style
   * @param {?string} [campaignType]
   * @returns {readonly string[]}
   * @throws {TypeError | RangeError}
   */
  static #lines(rules, stage, style, campaignType = null) {
    if (!Array.isArray(rules)) {
      throw new TypeError(CampaignRule.Settings.ListTypeMessage);
    }
    for (const rule of rules) {
      if (!(rule instanceof CampaignRule)) {
        throw new TypeError(RuleLines.Settings.RuleTypeMessage);
      }
    }
    RuleStage.label(stage);
    const excludeSoloOnly = campaignType === CampaignType.Ensemble;

    return Object.freeze(
      rules
        .filter((rule) => {
          return (
            rule.enabled &&
            rule.stages.includes(stage) &&
            rule.style === style &&
            (!excludeSoloOnly || !RuleLines.Settings.SoloOnlyIds.has(rule.ruleId))
          );
        })
        .map((rule) => `${RuleLines.Settings.LinePrefix}${rule.text}`),
    );
  }

  /**
   * @param {readonly CampaignRule[]} rules
   * @param {string} stage
   * @param {{campaignType?: string | null}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError | RangeError}
   */
  static core(rules, stage, options = {}) {
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError(RuleLines.Settings.OptionsTypeMessage);
    }
    const { campaignType = null } = options;
    if (campaignType !== null) {
      CampaignType.label(campaignType);
    }
    return RuleLines.#lines(rules, stage, null, campaignType);
  }

  /**
   * @param {ReadonlyArray<CampaignRule>} rules
   * @param {string} stage
   * @param {string} style
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  static style(rules, stage, style) {
    SceneStyle.label(style);

    return RuleLines.#lines(rules, stage, style);
  }

  /**
   * @param {unknown} value
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static requireLines(value) {
    if (!Array.isArray(value) || value.some((line) => typeof line !== 'string')) {
      throw new TypeError(RuleLines.Settings.LinesTypeMessage);
    }

    return value;
  }
}
