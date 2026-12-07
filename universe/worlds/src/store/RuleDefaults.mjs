import fs from 'node:fs';
import path from 'node:path';
import { CampaignRule } from './CampaignRule.mjs';

export class RuleDefaults {
  static Settings = Object.freeze({
    DefaultFileName: 'roleplay-rules.json',
    Encoding: 'utf8',
    FirstPosition: 1,
    EntryKeys: Object.freeze(['id', 'title', 'stages', 'style', 'text', 'enabled']),
    OptionsMessage: 'RuleDefaults options must be a plain object.',
    PathTypeMessage: 'rulesPath must be a string.',
    PathEmptyMessage: 'rulesPath must not be empty.',
    RootMessage: 'Rules file must be a JSON object.',
    RulesTypeMessage: 'Rules file must hold a rules array.',
    RulesEmptyMessage: 'Rules file must hold at least one rule.',
    EntryMessage: 'Every rule entry must be a plain object.',
    KeysMessage: 'Every rule entry must have exactly the keys: ',
    KeysSeparator: ', ',
    DuplicateMessage: 'Rules file repeats a rule id: ',
    MinimumTimeRollOdds: 0,
    TimeRollOddsTypeMessage: 'Rules file must hold timeRollOdds as a number.',
    TimeRollOddsRangeMessage: 'timeRollOdds must be a non-negative integer: ',
  });

  #rules;
  #timeRollOdds;

  /**
   * @param {{rulesPath?: string}} [options]
   * @throws {TypeError | RangeError | Error}
   */
  constructor(options = {}) {
    if (!CampaignRule.isPlainObject(options)) {
      throw new TypeError(RuleDefaults.Settings.OptionsMessage);
    }
    const { rulesPath = path.resolve(import.meta.dirname, RuleDefaults.Settings.DefaultFileName) } = options;
    if (typeof rulesPath !== 'string') {
      throw new TypeError(RuleDefaults.Settings.PathTypeMessage);
    }
    if (rulesPath.trim().length === 0) {
      throw new RangeError(RuleDefaults.Settings.PathEmptyMessage);
    }

    const parsed = JSON.parse(fs.readFileSync(rulesPath, RuleDefaults.Settings.Encoding));
    if (!CampaignRule.isPlainObject(parsed)) {
      throw new TypeError(RuleDefaults.Settings.RootMessage);
    }
    if (!Array.isArray(parsed.rules)) {
      throw new TypeError(RuleDefaults.Settings.RulesTypeMessage);
    }
    if (parsed.rules.length === 0) {
      throw new RangeError(RuleDefaults.Settings.RulesEmptyMessage);
    }

    const seenIds = new Set();
    const rules = [];
    for (const [index, entry] of parsed.rules.entries()) {
      if (!CampaignRule.isPlainObject(entry)) {
        throw new TypeError(RuleDefaults.Settings.EntryMessage);
      }
      const keys = Object.keys(entry);
      const hasExactKeys =
        keys.length === RuleDefaults.Settings.EntryKeys.length &&
        RuleDefaults.Settings.EntryKeys.every((key) => keys.includes(key));
      if (!hasExactKeys) {
        throw new RangeError(
          `${RuleDefaults.Settings.KeysMessage}${RuleDefaults.Settings.EntryKeys.join(RuleDefaults.Settings.KeysSeparator)}`,
        );
      }
      const rule = new CampaignRule({
        ruleId: entry.id,
        title: entry.title,
        stages: entry.stages,
        style: entry.style,
        text: entry.text,
        enabled: entry.enabled,
        position: index + RuleDefaults.Settings.FirstPosition,
      });
      if (seenIds.has(rule.ruleId)) {
        throw new RangeError(`${RuleDefaults.Settings.DuplicateMessage}${rule.ruleId}`);
      }
      seenIds.add(rule.ruleId);
      rules.push(rule);
    }
    if (typeof parsed.timeRollOdds !== 'number') {
      throw new TypeError(RuleDefaults.Settings.TimeRollOddsTypeMessage);
    }
    if (!Number.isInteger(parsed.timeRollOdds) || parsed.timeRollOdds < RuleDefaults.Settings.MinimumTimeRollOdds) {
      throw new RangeError(`${RuleDefaults.Settings.TimeRollOddsRangeMessage}${String(parsed.timeRollOdds)}`);
    }
    this.#timeRollOdds = parsed.timeRollOdds;
    this.#rules = Object.freeze(rules);
  }

  /**
   * @returns {ReadonlyArray<CampaignRule>}
   */
  list() {
    return this.#rules;
  }

  /**
   * @returns {number}
   */
  timeRollOdds() {
    return this.#timeRollOdds;
  }
}
