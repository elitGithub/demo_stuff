import { randomUUID } from 'node:crypto';
import { CharacterCard } from './CharacterCard.mjs';
import { SceneStyle } from './enums/SceneStyle.mjs';

export class CampaignProtocolCopy {
  static Settings = Object.freeze({
    InsertRuleSql: `INSERT INTO campaign_rules (
      id, campaign_id, rule_id, title, stages_json, style, text, enabled, position, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    InsertStyleSql: `INSERT OR IGNORE INTO campaign_scene_styles (
      campaign_id, style, text, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?)`,
    EnabledFlag: 1,
    DisabledFlag: 0,
  });

  /**
   * @param {boolean} enabled
   * @returns {number}
   */
  static flagFrom(enabled) {
    return enabled ? CampaignProtocolCopy.Settings.EnabledFlag : CampaignProtocolCopy.Settings.DisabledFlag;
  }

  /**
   * @param {import('node:sqlite').DatabaseSync} db
   * @param {string} campaignId
   * @param {ReadonlyArray<import('./CampaignRule.mjs').CampaignRule>} rules
   * @param {string} now
   * @returns {void}
   * @throws {Error}
   */
  static insertRules(db, campaignId, rules, now) {
    const settings = CampaignProtocolCopy.Settings;
    const insert = db.prepare(settings.InsertRuleSql);
    for (const rule of rules) {
      insert.run(
        randomUUID(),
        campaignId,
        rule.ruleId,
        rule.title,
        JSON.stringify(rule.stages),
        rule.style,
        rule.text,
        CampaignProtocolCopy.flagFrom(rule.enabled),
        rule.position,
        now,
        now,
      );
    }
  }

  /**
   * @param {import('node:sqlite').DatabaseSync} db
   * @param {string} campaignId
   * @param {Record<string, string>} styleTexts
   * @param {string} now
   * @returns {void}
   * @throws {Error}
   */
  static insertStyles(db, campaignId, styleTexts, now) {
    const insert = db.prepare(CampaignProtocolCopy.Settings.InsertStyleSql);
    for (const style of SceneStyle.EditableValues) {
      insert.run(campaignId, style, styleTexts[style], now, now);
    }
  }

  /**
   * @param {unknown} storedValue
   * @returns {Record<string, string>}
   */
  static styleTextsFrom(storedValue) {
    const styleTexts = { ...SceneStyle.Defaults };
    if (!CharacterCard.isPlainObject(storedValue)) {
      return styleTexts;
    }
    for (const style of SceneStyle.EditableValues) {
      if (Object.hasOwn(storedValue, style) && typeof storedValue[style] === 'string') {
        styleTexts[style] = storedValue[style];
      }
    }
    return styleTexts;
  }
}
