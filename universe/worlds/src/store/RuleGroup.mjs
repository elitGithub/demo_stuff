import { CampaignRule } from './CampaignRule.mjs';

export class RuleGroup {
  static Settings = Object.freeze({
    ArgumentsMessage: 'RuleGroup arguments must be a plain object.',
    RulesTypeMessage: 'RuleGroup rules must be an array.',
    RulesEmptyMessage: 'RuleGroup rules must not be empty.',
    RuleItemMessage: 'RuleGroup rules must all be CampaignRule instances.',
    StringTypeSuffix: ' must be a string.',
    StringEmptySuffix: ' must not be empty.',
    StringPrefix: 'RuleGroup ',
    FieldNames: Object.freeze({
      Key: 'key',
      Label: 'label',
    }),
  });

  /**
   * @param {string} value
   * @param {string} name
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #requireText(value, name) {
    if (typeof value !== 'string') {
      throw new TypeError(`${RuleGroup.Settings.StringPrefix}${name}${RuleGroup.Settings.StringTypeSuffix}`);
    }
    if (value.trim().length === 0) {
      throw new RangeError(`${RuleGroup.Settings.StringPrefix}${name}${RuleGroup.Settings.StringEmptySuffix}`);
    }
  }

  /**
   * @param {{key: string, label: string, rules: ReadonlyArray<CampaignRule>}} fields
   * @throws {TypeError | RangeError}
   */
  constructor(fields) {
    if (!CampaignRule.isPlainObject(fields)) {
      throw new TypeError(RuleGroup.Settings.ArgumentsMessage);
    }
    const { key, label, rules } = fields;

    RuleGroup.#requireText(key, RuleGroup.Settings.FieldNames.Key);
    RuleGroup.#requireText(label, RuleGroup.Settings.FieldNames.Label);
    if (!Array.isArray(rules)) {
      throw new TypeError(RuleGroup.Settings.RulesTypeMessage);
    }
    if (rules.length === 0) {
      throw new RangeError(RuleGroup.Settings.RulesEmptyMessage);
    }
    if (!rules.every((rule) => rule instanceof CampaignRule)) {
      throw new TypeError(RuleGroup.Settings.RuleItemMessage);
    }

    this.key = key;
    this.label = label;
    this.rules = Object.freeze([...rules]);
    Object.freeze(this);
  }
}
