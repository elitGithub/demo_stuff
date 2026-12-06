import { CampaignProtocolCopy } from './CampaignProtocolCopy.mjs';
import { CharacterCard } from './CharacterCard.mjs';
import { RuleDefaults } from './RuleDefaults.mjs';

export class SchemaUpgrades {
  static Latest = 4;

  static Settings = Object.freeze({
    SceneStylesKey: 'sceneStyles',
    SelectSettingSql: 'SELECT value_json FROM settings WHERE key = ?',
    SelectCampaignIdsSql: 'SELECT id FROM campaigns',
    SelectCampaignIdsWithoutRulesSql: `SELECT id FROM campaigns
      WHERE NOT EXISTS (SELECT 1 FROM campaign_rules WHERE campaign_rules.campaign_id = campaigns.id)`,
    CampaignsTable: 'campaigns',
    TimeRollOddsColumn: 'time_roll_odds',
    AddTimeRollOddsSql: 'ALTER TABLE campaigns ADD COLUMN time_roll_odds INTEGER NOT NULL DEFAULT 4 CHECK (time_roll_odds >= 0)',
    SetTimeRollOddsSql: 'UPDATE campaigns SET time_roll_odds = ?',
  });

  static steps = Object.freeze([
    Object.freeze({
      version: 1,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        if (!SchemaUpgrades.hasColumn(db, 'characters', 'card_json')) {
          db.exec("ALTER TABLE characters ADD COLUMN card_json TEXT NOT NULL DEFAULT '{}'");
        }
        if (!SchemaUpgrades.hasColumn(db, 'spend_log', 'prompt_chars')) {
          db.exec('ALTER TABLE spend_log ADD COLUMN prompt_chars INTEGER');
        }
        const rows = db.prepare(
          "SELECT id, persona, voice_notes FROM characters WHERE card_json = '{}' AND (persona <> '' OR voice_notes <> '')",
        ).all();
        const update = db.prepare('UPDATE characters SET card_json = ? WHERE id = ?');
        for (const row of rows) {
          const card = CharacterCard.fromObject({
            personalitySummary: row.persona,
            speakingStyle: row.voice_notes,
          });
          update.run(JSON.stringify(card.toObject()), row.id);
        }
      },
    }),
    Object.freeze({
      version: 2,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        if (!SchemaUpgrades.hasColumn(db, 'campaigns', 'campaign_type')) {
          db.exec(
            "ALTER TABLE campaigns ADD COLUMN campaign_type TEXT NOT NULL DEFAULT 'ensemble' CHECK (campaign_type IN ('ensemble', 'solo'))",
          );
        }
        if (!SchemaUpgrades.hasColumn(db, 'campaigns', 'encounter_config_json')) {
          db.exec("ALTER TABLE campaigns ADD COLUMN encounter_config_json TEXT NOT NULL DEFAULT '{}'");
        }
        if (!SchemaUpgrades.hasColumn(db, 'turns', 'encounter_npcs_before_json')) {
          db.exec('ALTER TABLE turns ADD COLUMN encounter_npcs_before_json TEXT');
        }
      },
    }),
    Object.freeze({
      version: 3,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        const defaultRules = new RuleDefaults().list();
        const settingRow = db.prepare(settings.SelectSettingSql).get(settings.SceneStylesKey);
        const storedValue = settingRow === undefined ? null : JSON.parse(settingRow.value_json);
        const styleTexts = CampaignProtocolCopy.styleTextsFrom(storedValue);
        const now = new Date().toISOString();
        for (const row of db.prepare(settings.SelectCampaignIdsWithoutRulesSql).all()) {
          CampaignProtocolCopy.insertRules(db, row.id, defaultRules, now);
        }
        for (const row of db.prepare(settings.SelectCampaignIdsSql).all()) {
          CampaignProtocolCopy.insertStyles(db, row.id, styleTexts, now);
        }
      },
    }),
    Object.freeze({
      version: 4,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.TimeRollOddsColumn)) {
          db.exec(settings.AddTimeRollOddsSql);
          db.prepare(settings.SetTimeRollOddsSql).run(new RuleDefaults().timeRollOdds());
        }
      },
    }),
  ]);

  /**
   * @param {import('node:sqlite').DatabaseSync} db
   * @param {string} tableName
   * @param {string} columnName
   * @returns {boolean}
   * @throws {Error}
   */
  static hasColumn(db, tableName, columnName) {
    return db.prepare(`PRAGMA table_info(${tableName})`).all().some((column) => column.name === columnName);
  }
}
