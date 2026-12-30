import { randomUUID } from 'node:crypto';
import { CharacterCard } from './CharacterCard.mjs';
import { SceneStyleProfile } from './SceneStyleProfile.mjs';
import { ProseDensity } from './enums/ProseDensity.mjs';
import { SceneStyle } from './enums/SceneStyle.mjs';
import { ShowTell } from './enums/ShowTell.mjs';

export class CampaignProtocolCopy {
  static Settings = Object.freeze({
    InsertRuleSql: `INSERT INTO campaign_rules (
      id, campaign_id, rule_id, title, stages_json, style, text, enabled, text_customized, position, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    InsertStyleSql: `INSERT OR IGNORE INTO campaign_scene_styles (
      campaign_id, style, text, customized, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    InsertStyleProfileSql: `INSERT OR IGNORE INTO campaign_scene_styles (
      campaign_id, style, text, customized, prose_density, show_tell, prose_sample, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
   * @param {import('node:sqlite').DatabaseSync} db
   * @param {string} campaignId
   * @param {Record<string, Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>>} styleProfiles
   * @param {string} now
   * @returns {void}
   * @throws {Error}
   */
  static insertStyleProfiles(db, campaignId, styleProfiles, now) {
    const insert = db.prepare(CampaignProtocolCopy.Settings.InsertStyleProfileSql);
    for (const style of SceneStyle.EditableValues) {
      const profile = styleProfiles[style] ?? SceneStyleProfile.defaultProfile(style);
      const customizedFlag = CampaignProtocolCopy.flagFrom(profile.text !== SceneStyle.Defaults[style]);
      insert.run(
        campaignId,
        style,
        profile.text,
        customizedFlag,
        profile.proseDensity,
        profile.showTell,
        profile.proseSample,
        now,
        now,
      );
    }
  }

  /**
   * @param {unknown} storedValue
   * @returns {Record<string, Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>>}
   */
  static styleProfilesFrom(storedValue) {
    const settings = CampaignProtocolCopy.Settings;
    const profiles = {};
    for (const style of SceneStyle.EditableValues) {
      profiles[style] = SceneStyleProfile.defaultProfile(style);
    }
    if (!CharacterCard.isPlainObject(storedValue)) {
      return profiles;
    }
    for (const style of SceneStyle.EditableValues) {
      if (!Object.hasOwn(storedValue, style)) {
        continue;
      }
      const storedEntry = storedValue[style];
      const defaultProfile = profiles[style];
      if (typeof storedEntry === settings.StringType) {
        if (!SceneStyle.isStockDefaultText(style, storedEntry)) {
          profiles[style] = Object.freeze({
            ...defaultProfile,
            text: storedEntry,
          });
        }
      } else if (CharacterCard.isPlainObject(storedEntry)) {
        const nextText =
          typeof storedEntry.text === settings.StringType && !SceneStyle.isStockDefaultText(style, storedEntry.text)
            ? storedEntry.text
            : defaultProfile.text;
        const nextProseDensity = ProseDensity.isValidOverride(storedEntry.proseDensity)
          ? storedEntry.proseDensity
          : defaultProfile.proseDensity;
        const nextShowTell = ShowTell.isValidOverride(storedEntry.showTell)
          ? storedEntry.showTell
          : defaultProfile.showTell;
        const nextProseSample = typeof storedEntry.proseSample === settings.StringType
          ? storedEntry.proseSample
          : defaultProfile.proseSample;
        profiles[style] = Object.freeze({
          text: nextText,
          proseDensity: nextProseDensity,
          showTell: nextShowTell,
          proseSample: nextProseSample,
        });
      }
    }
    return profiles;
  }

  /**
   * @param {unknown} storedValue
   * @returns {Record<string, string>}
   */
  static styleTextsFrom(storedValue) {
    const profiles = CampaignProtocolCopy.styleProfilesFrom(storedValue);
    const styleTexts = {};
    for (const style of SceneStyle.EditableValues) {
      styleTexts[style] = profiles[style].text;
    }
    return styleTexts;
  }

  /**
   * @param {Record<string, Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>>} styleProfiles
   * @returns {Record<string, {text: string, proseDensity: string, showTell: string, proseSample: string}>}
   */
  static styleProfileOverridesFrom(styleProfiles) {
    const settings = CampaignProtocolCopy.Settings;
    const overrides = {};
    if (!CharacterCard.isPlainObject(styleProfiles)) {
      return overrides;
    }
    for (const style of SceneStyle.EditableValues) {
      if (!Object.hasOwn(styleProfiles, style)) {
        continue;
      }
      const profile = styleProfiles[style];
      if (
        !CharacterCard.isPlainObject(profile) ||
        typeof profile.text !== settings.StringType ||
        typeof profile.proseSample !== settings.StringType ||
        !ProseDensity.isValidOverride(profile.proseDensity) ||
        !ShowTell.isValidOverride(profile.showTell) ||
        SceneStyleProfile.isDefaultProfile(style, profile)
      ) {
        continue;
      }
      overrides[style] = {
        text: profile.text,
        proseDensity: profile.proseDensity,
        showTell: profile.showTell,
        proseSample: profile.proseSample,
      };
    }
    return overrides;
  }
}
