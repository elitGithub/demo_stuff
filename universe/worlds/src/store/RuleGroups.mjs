import { RuleGroup } from './RuleGroup.mjs';
import { RuleStage } from './enums/RuleStage.mjs';
import { SceneStyle } from './enums/SceneStyle.mjs';

export class RuleGroups {
  static Settings = Object.freeze({
    RulesTypeMessage: 'RuleGroups rules must be an array.',
    KeySeparator: '+',
    LabelSeparator: ', ',
  });

  /**
   * @param {ReadonlyArray<import('./CampaignRule.mjs').CampaignRule>} rules
   * @returns {ReadonlyArray<RuleGroup>}
   * @throws {TypeError | RangeError}
   */
  static group(rules) {
    if (!Array.isArray(rules)) {
      throw new TypeError(RuleGroups.Settings.RulesTypeMessage);
    }

    const buckets = new Map();
    for (const rule of rules) {
      const hasStyle = rule.style !== null;
      const key = hasStyle ? rule.style : rule.stages.join(RuleGroups.Settings.KeySeparator);
      if (!buckets.has(key)) {
        const label = hasStyle
          ? SceneStyle.label(rule.style)
          : rule.stages.map((stage) => RuleStage.label(stage)).join(RuleGroups.Settings.LabelSeparator);
        buckets.set(key, { key, label, rules: [] });
      }
      buckets.get(key).rules.push(rule);
    }

    return Object.freeze([...buckets.values()].map((bucket) => new RuleGroup(bucket)));
  }
}
