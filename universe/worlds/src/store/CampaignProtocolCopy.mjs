import { randomUUID } from 'node:crypto';
import { CharacterCard } from './CharacterCard.mjs';
import { SceneStyle } from './enums/SceneStyle.mjs';

export class CampaignProtocolCopy {
  static Settings = Object.freeze({
    InsertRuleSql: `INSERT INTO campaign_rules (
      id, campaign_id, rule_id, title, stages_json, style, text, enabled, text_customized, position, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    InsertStyleSql: `INSERT OR IGNORE INTO campaign_scene_styles (
      campaign_id, style, text, customized, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    EnabledFlag: 1,
    DisabledFlag: 0,
    StringType: 'string',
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
        CampaignProtocolCopy.flagFrom(rule.textCustomized === true),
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
      const styleText = styleTexts[style];
      const customizedFlag = CampaignProtocolCopy.flagFrom(styleText !== SceneStyle.Defaults[style]);
      insert.run(campaignId, style, styleText, customizedFlag, now, now);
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
      if (
        Object.hasOwn(storedValue, style) &&
        typeof storedValue[style] === CampaignProtocolCopy.Settings.StringType &&
        !SceneStyle.isStockDefaultText(style, storedValue[style])
      ) {
        styleTexts[style] = storedValue[style];
      }
    }
    return styleTexts;
  }

  /**
   * @param {Record<string, string>} styleTexts
   * @returns {Record<string, string>}
   */
  static styleOverridesFrom(styleTexts) {
    const overrides = {};
    if (!CharacterCard.isPlainObject(styleTexts)) {
      return overrides;
    }
    for (const style of SceneStyle.EditableValues) {
      if (
        Object.hasOwn(styleTexts, style) &&
        typeof styleTexts[style] === CampaignProtocolCopy.Settings.StringType &&
        styleTexts[style] !== SceneStyle.Defaults[style]
      ) {
        overrides[style] = styleTexts[style];
      }
    }
    return overrides;
  }
}
