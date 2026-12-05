import { CampaignRule } from '../store/CampaignRule.mjs';
import { RuleStage } from '../store/enums/RuleStage.mjs';
import { SceneStyle } from '../store/enums/SceneStyle.mjs';

export class RuleLines {
  static Settings = Object.freeze({
    AuthorityLine:
      "What the player writes (the player's note and lines marked as the player's narration) wins over everything else. Then the player overrules in the story state. Then the campaign premise. Then the rules below.",
    LinePrefix: '- ',
    BlockTag: 'campaign_rules',
    RulesTypeMessage: 'rules must be an array.',
    RuleTypeMessage: 'rules must hold only CampaignRule instances.',
    LinesTypeMessage: 'Rule lines must be an array of strings.',
  });

  /**
   * @param {ReadonlyArray<CampaignRule>} rules
   * @param {string} stage
   * @param {?string} style
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  static #lines(rules, stage, style) {
    if (!Array.isArray(rules)) {
      throw new TypeError(RuleLines.Settings.RulesTypeMessage);
    }
    for (const rule of rules) {
      if (!(rule instanceof CampaignRule)) {
        throw new TypeError(RuleLines.Settings.RuleTypeMessage);
      }
    }
    RuleStage.label(stage);

    return Object.freeze(
      rules
        .filter((rule) => rule.enabled && rule.stages.includes(stage) && rule.style === style)
        .map((rule) => `${RuleLines.Settings.LinePrefix}${rule.text}`),
    );
  }

  /**
   * @param {ReadonlyArray<CampaignRule>} rules
   * @param {string} stage
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  static core(rules, stage) {
    return RuleLines.#lines(rules, stage, null);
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
