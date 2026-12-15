import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { EncounterNpcRoster } from '../engine/EncounterNpcRoster.mjs';
import { ModelCatalog } from '../openrouter/ModelCatalog.mjs';
import { CampaignModelSettings } from './CampaignModelSettings.mjs';
import { CampaignProtocolCopy } from './CampaignProtocolCopy.mjs';
import { CharacterCard } from './CharacterCard.mjs';
import { RuleDefaults } from './RuleDefaults.mjs';

export class SchemaUpgrades {
  static Latest = 16;

  static Settings = Object.freeze({
    SceneStylesKey: 'sceneStyles',
    ModelsKey: CampaignModelSettings.Settings.ModelsKey,
    SamplingKey: CampaignModelSettings.Settings.SamplingKey,
    SelectSettingSql: 'SELECT value_json FROM settings WHERE key = ?',
    SelectCampaignIdsSql: 'SELECT id FROM campaigns',
    SelectCampaignIdsWithoutRulesSql: `SELECT id FROM campaigns
      WHERE NOT EXISTS (SELECT 1 FROM campaign_rules WHERE campaign_rules.campaign_id = campaigns.id)`,
    CampaignsTable: 'campaigns',
    TimeRollOddsColumn: 'time_roll_odds',
    AddTimeRollOddsSql: 'ALTER TABLE campaigns ADD COLUMN time_roll_odds INTEGER NOT NULL DEFAULT 4 CHECK (time_roll_odds >= 0)',
    SetTimeRollOddsSql: 'UPDATE campaigns SET time_roll_odds = ?',
    ModelsColumn: 'models_json',
    SamplingColumn: 'sampling_json',
    AddModelsJsonSql: "ALTER TABLE campaigns ADD COLUMN models_json TEXT NOT NULL DEFAULT '{}'",
    AddSamplingJsonSql: "ALTER TABLE campaigns ADD COLUMN sampling_json TEXT NOT NULL DEFAULT '{}'",
    BackfillModelsJsonSql: "UPDATE campaigns SET models_json = ? WHERE models_json = '{}'",
    BackfillSamplingJsonSql: "UPDATE campaigns SET sampling_json = ? WHERE sampling_json = '{}'",
    SecretPremiseColumn: 'secret_premise',
    AddSecretPremiseSql: "ALTER TABLE campaigns ADD COLUMN secret_premise TEXT NOT NULL DEFAULT ''",
    ReplyLengthColumn: 'reply_length',
    ProsePovColumn: 'prose_pov',
    ProseTenseColumn: 'prose_tense',
    ProseSampleColumn: 'prose_sample',
    AddReplyLengthSql: "ALTER TABLE campaigns ADD COLUMN reply_length TEXT NOT NULL DEFAULT 'detailed'",
    AddProsePovSql: "ALTER TABLE campaigns ADD COLUMN prose_pov TEXT NOT NULL DEFAULT 'third_person'",
    AddProseTenseSql: "ALTER TABLE campaigns ADD COLUMN prose_tense TEXT NOT NULL DEFAULT 'past'",
    AddProseSampleSql: "ALTER TABLE campaigns ADD COLUMN prose_sample TEXT NOT NULL DEFAULT ''",
    EncounterNpcsTable: 'encounter_npcs',
    MannerColumn: 'manner',
    WantsColumn: 'wants',
    LimitColumn: 'npc_limit',
    AddMannerSql: "ALTER TABLE encounter_npcs ADD COLUMN manner TEXT NOT NULL DEFAULT ''",
    AddWantsSql: "ALTER TABLE encounter_npcs ADD COLUMN wants TEXT NOT NULL DEFAULT ''",
    AddLimitSql: "ALTER TABLE encounter_npcs ADD COLUMN npc_limit TEXT NOT NULL DEFAULT ''",
    SelectCampaignSceneSql: 'SELECT id, scene_state_json FROM campaigns',
    SelectEncounterNpcsSql: 'SELECT handle, name FROM encounter_npcs WHERE campaign_id = ?',
    SelectMaxTurnSeqSql: 'SELECT COALESCE(MAX(seq), 0) AS max_seq FROM turns WHERE campaign_id = ?',
    InsertMigratedNpcSql: `INSERT INTO encounter_npcs (
      id, campaign_id, handle, name, species, gender, age, appearance,
      role, demeanor, status, manner, wants, npc_limit, active,
      introduced_scene, introduced_turn_seq, left_turn_seq, created_at, updated_at
    ) VALUES (?, ?, ?, ?, '', '', '', '', '', '', '', '', '', '', ?, ?, ?, NULL, ?, ?)`,
    UpdateCampaignSceneSql: 'UPDATE campaigns SET scene_state_json = ? WHERE id = ?',
    DefaultSceneNumber: 1,
    ActiveFlag: 1,
    Zero: 0,
    RecommendedModelsRelativePath: '../openrouter/recommended-models.json',
    Utf8Encoding: 'utf8',
    RetiredDefaultModels: Object.freeze(['nousresearch/hermes-4-405b']),
    UpdateSettingSql: 'UPDATE settings SET value_json = ? WHERE key = ?',
    SelectCampaignModelsSql: 'SELECT id, models_json FROM campaigns',
    UpdateCampaignModelsSql: 'UPDATE campaigns SET models_json = ? WHERE id = ?',
    StringType: 'string',
    ObjectType: 'object',
    InvalidRecommendedCatalogMessage: 'Recommended models catalog must define valid defaultSlots.',
    GlossaryEntriesTable: 'glossary_entries',
    CategoryColumn: 'category',
    SecretNotesColumn: 'secret_notes',
    AddGlossaryCategorySql: "ALTER TABLE glossary_entries ADD COLUMN category TEXT NOT NULL DEFAULT 'lore' CHECK (category IN ('faction', 'location', 'lore', 'rule', 'item', 'other'))",
    AddGlossarySecretNotesSql: "ALTER TABLE glossary_entries ADD COLUMN secret_notes TEXT NOT NULL DEFAULT ''",
    TurnsTable: 'turns',
    HooksBeforeColumn: 'hooks_before_json',
    AddTurnsHooksBeforeSql: 'ALTER TABLE turns ADD COLUMN hooks_before_json TEXT',
    CreateCampaignHooksTableSql: `CREATE TABLE IF NOT EXISTS campaign_hooks (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      code TEXT NOT NULL CHECK (length(trim(code)) > 0),
      text TEXT NOT NULL CHECK (length(trim(text)) > 0),
      status TEXT NOT NULL DEFAULT 'unused' CHECK (status IN ('unused', 'active', 'resolved')),
      consequence TEXT NOT NULL DEFAULT '',
      started_turn_seq INTEGER CHECK (started_turn_seq IS NULL OR started_turn_seq >= 0),
      resolved_turn_seq INTEGER CHECK (resolved_turn_seq IS NULL OR resolved_turn_seq >= 0),
      position INTEGER NOT NULL CHECK (position >= 1),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (campaign_id, code)
    )`,
    CreateCampaignHooksIndexSql: `CREATE INDEX IF NOT EXISTS idx_campaign_hooks_campaign_pos
      ON campaign_hooks (campaign_id, position ASC, id ASC)`,
    ScribeBooksTable: 'scribe_books',
    LastBookPassSceneColumn: 'last_book_pass_scene',
    AddLastBookPassSceneSql: 'ALTER TABLE scribe_books ADD COLUMN last_book_pass_scene INTEGER NOT NULL DEFAULT 0 CHECK (last_book_pass_scene >= 0)',
    BrainRoundCharactersTable: 'brain_round_characters',
    RepairSpendIdColumn: 'repair_spend_id',
    AddRepairSpendIdSql: 'ALTER TABLE brain_round_characters ADD COLUMN repair_spend_id TEXT REFERENCES spend_log(id) ON DELETE SET NULL',
    PresenceColumn: 'presence',
    AddPresenceSql: "ALTER TABLE encounter_npcs ADD COLUMN presence TEXT NOT NULL DEFAULT 'active' CHECK (presence IN ('active', 'remote', 'departed'))",
    BackfillPresenceSql: "UPDATE encounter_npcs SET presence = CASE WHEN active = 1 THEN 'active' ELSE 'departed' END",
    CreateEncounterNpcPresenceIndexSql: 'CREATE INDEX IF NOT EXISTS idx_encounter_npcs_campaign_presence ON encounter_npcs (campaign_id, presence, introduced_turn_seq, id)',
    SelectTableExistsSql: "SELECT 1 AS present FROM sqlite_master WHERE type = 'table' AND name = ?",
    CharactersTable: 'characters',
    EmptyText: '',
    PresenceStepVersion: 12,
    ContentCeilingColumn: 'content_ceiling',
    RefusalPolicyColumn: 'refusal_policy',
    AddContentCeilingSql: "ALTER TABLE campaigns ADD COLUMN content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit'))",
    AddRefusalPolicySql: "ALTER TABLE campaigns ADD COLUMN refusal_policy TEXT NOT NULL DEFAULT 'non_explicit_then_fallback' CHECK (refusal_policy IN ('non_explicit_then_fallback', 'fallback_then_non_explicit', 'non_explicit_only', 'fallback_only'))",
    CreateCharacterAvatarsTableSql: `CREATE TABLE IF NOT EXISTS character_avatars (
      character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
      mime_type TEXT NOT NULL CHECK (mime_type IN ('image/webp', 'image/jpeg', 'image/png')),
      image_blob BLOB NOT NULL,
      prompt TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    )`,
    LibraryStepVersion: 15,
    SourceTemplateIdColumn: 'source_template_id',
    CreateWorldTemplatesTableSql: `CREATE TABLE IF NOT EXISTS world_templates (
      id TEXT PRIMARY KEY,
      builtin_key TEXT UNIQUE,
      name TEXT NOT NULL CHECK (length(trim(name)) > 0),
      description TEXT NOT NULL DEFAULT '',
      tags_json TEXT NOT NULL DEFAULT '[]',
      variables_json TEXT NOT NULL DEFAULT '[]',
      entries_json TEXT NOT NULL DEFAULT '[]',
      defaults_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    CreateWorldTemplatesIndexSql: `CREATE INDEX IF NOT EXISTS idx_world_templates_updated_at
      ON world_templates (updated_at DESC, id DESC)`,
    CreateCharacterTemplatesTableSql: `CREATE TABLE IF NOT EXISTS character_templates (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK (role IN ('player', 'cast')),
      label TEXT NOT NULL CHECK (length(trim(label)) > 0),
      name TEXT NOT NULL CHECK (length(trim(name)) > 0),
      slug TEXT NOT NULL CHECK (length(slug) > 0),
      aliases_json TEXT NOT NULL DEFAULT '[]',
      tier TEXT NOT NULL DEFAULT 'main' CHECK (tier IN ('main', 'recurring')),
      card_json TEXT NOT NULL DEFAULT '{}',
      lorebook_entries_json TEXT NOT NULL DEFAULT '[]',
      avatar_token TEXT NOT NULL CHECK (avatar_token IN ('sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral')),
      avatar_initials TEXT NOT NULL CHECK (length(trim(avatar_initials)) > 0),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    CreateCharacterTemplatesIndexSql: `CREATE INDEX IF NOT EXISTS idx_character_templates_role_updated
      ON character_templates (role, updated_at DESC, id DESC)`,
    CreateCharacterTemplateAvatarsTableSql: `CREATE TABLE IF NOT EXISTS character_template_avatars (
      template_id TEXT PRIMARY KEY REFERENCES character_templates(id) ON DELETE CASCADE,
      mime_type TEXT NOT NULL CHECK (mime_type IN ('image/webp', 'image/jpeg', 'image/png')),
      image_blob BLOB NOT NULL,
      prompt TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    )`,
    AddCharacterSourceTemplateIdSql:
      'ALTER TABLE characters ADD COLUMN source_template_id TEXT REFERENCES character_templates(id) ON DELETE SET NULL',
    CreateCharacterSourceTemplateIdIndexSql:
      'CREATE INDEX IF NOT EXISTS idx_characters_source_template_id ON characters (source_template_id)',
    CreateCampaignBuilderDraftsTableSql: `CREATE TABLE IF NOT EXISTS campaign_builder_drafts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      campaign_type TEXT NOT NULL DEFAULT 'ensemble' CHECK (campaign_type IN ('ensemble', 'solo')),
      active_section TEXT NOT NULL DEFAULT 'scenario' CHECK (active_section IN ('scenario', 'player', 'cast', 'world', 'opening')),
      draft_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    CreateCampaignBuilderDraftsIndexSql: `CREATE INDEX IF NOT EXISTS idx_campaign_builder_drafts_updated_at
      ON campaign_builder_drafts (updated_at DESC, id DESC)`,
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
    Object.freeze({
      version: 5,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.ModelsColumn)) {
          db.exec(settings.AddModelsJsonSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.SamplingColumn)) {
          db.exec(settings.AddSamplingJsonSql);
        }
        const modelsRow = db.prepare(settings.SelectSettingSql).get(settings.ModelsKey);
        const samplingRow = db.prepare(settings.SelectSettingSql).get(settings.SamplingKey);
        const normalizedModels = CampaignModelSettings.normalizeModels(
          modelsRow === undefined ? null : JSON.parse(modelsRow.value_json),
        );
        const normalizedSampling = CampaignModelSettings.normalizeSampling(
          samplingRow === undefined ? null : JSON.parse(samplingRow.value_json),
        );
        db.prepare(settings.BackfillModelsJsonSql).run(JSON.stringify(normalizedModels));
        db.prepare(settings.BackfillSamplingJsonSql).run(JSON.stringify(normalizedSampling));
      },
    }),
    Object.freeze({
      version: 6,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.SecretPremiseColumn)) {
          db.exec(settings.AddSecretPremiseSql);
        }
      },
    }),
    Object.freeze({
      version: 7,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.ReplyLengthColumn)) {
          db.exec(settings.AddReplyLengthSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.ProsePovColumn)) {
          db.exec(settings.AddProsePovSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.ProseTenseColumn)) {
          db.exec(settings.AddProseTenseSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.ProseSampleColumn)) {
          db.exec(settings.AddProseSampleSql);
        }
      },
    }),
    Object.freeze({
      version: 8,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.EncounterNpcsTable, settings.MannerColumn)) {
          db.exec(settings.AddMannerSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.EncounterNpcsTable, settings.WantsColumn)) {
          db.exec(settings.AddWantsSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.EncounterNpcsTable, settings.LimitColumn)) {
          db.exec(settings.AddLimitSql);
        }

        const campaignRows = db.prepare(settings.SelectCampaignSceneSql).all();
        const selectNpcsStmt = db.prepare(settings.SelectEncounterNpcsSql);
        const selectMaxTurnStmt = db.prepare(settings.SelectMaxTurnSeqSql);
        const insertNpcStmt = db.prepare(settings.InsertMigratedNpcSql);
        const updateSceneStmt = db.prepare(settings.UpdateCampaignSceneSql);
        const rosterSettings = EncounterNpcRoster.Settings;
        const now = new Date().toISOString();

        for (const campaignRow of campaignRows) {
          let sceneState;
          try {
            sceneState = JSON.parse(campaignRow.scene_state_json);
          } catch {
            continue;
          }
          if (
            sceneState === null ||
            typeof sceneState !== 'object' ||
            Array.isArray(sceneState) ||
            !Array.isArray(sceneState.activeWalkOns) ||
            sceneState.activeWalkOns.length === settings.Zero
          ) {
            continue;
          }

          const existingNpcRows = selectNpcsStmt.all(campaignRow.id);
          const takenHandles = new Set();
          const existingNames = new Set();
          for (const npcRow of existingNpcRows) {
            takenHandles.add(npcRow.handle);
            if (typeof npcRow.name === 'string') {
              const trimmedExisting = npcRow.name.trim();
              if (trimmedExisting.length > settings.Zero) {
                existingNames.add(trimmedExisting.toLowerCase());
              }
            }
          }

          const maxTurnRow = selectMaxTurnStmt.get(campaignRow.id);
          const maxTurnSeq = maxTurnRow === undefined ? settings.Zero : Number(maxTurnRow.max_seq);
          const introducedScene = Number.isInteger(sceneState.sceneNumber) &&
            sceneState.sceneNumber >= settings.DefaultSceneNumber
            ? sceneState.sceneNumber
            : settings.DefaultSceneNumber;

          for (const rawWalkOn of sceneState.activeWalkOns) {
            if (typeof rawWalkOn !== 'string') {
              continue;
            }
            const cleanedName = rawWalkOn
              .toWellFormed()
              .replace(rosterSettings.ControlCharPattern, rosterSettings.Space)
              .replace(rosterSettings.AngleBracketPattern, rosterSettings.EmptyText)
              .trim();
            const trimmedName = Array.from(cleanedName)
              .slice(settings.Zero, rosterSettings.MaxNameLength)
              .join(rosterSettings.EmptyText)
              .trim();
            if (trimmedName.length === settings.Zero) {
              continue;
            }
            const foldedName = trimmedName.toLowerCase();
            if (existingNames.has(foldedName)) {
              continue;
            }
            existingNames.add(foldedName);
            const baseHandle = EncounterNpcRoster.normalizeHandle(trimmedName);
            const uniqueHandle = EncounterNpcRoster.disambiguateHandle(baseHandle, takenHandles);
            takenHandles.add(uniqueHandle);
            insertNpcStmt.run(
              randomUUID(),
              campaignRow.id,
              uniqueHandle,
              trimmedName,
              settings.ActiveFlag,
              introducedScene,
              maxTurnSeq,
              now,
              now,
            );
          }

          const updatedSceneState = {
            ...sceneState,
            activeWalkOns: [],
          };
          updateSceneStmt.run(JSON.stringify(updatedSceneState), campaignRow.id);
        }
      },
    }),
    Object.freeze({
      version: 9,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        const recommendedSlots = SchemaUpgrades.#loadRecommendedSlots();

        const modelsSettingRow = db.prepare(settings.SelectSettingSql).get(settings.ModelsKey);
        if (modelsSettingRow !== undefined && typeof modelsSettingRow.value_json === settings.StringType) {
          let parsedGlobalModels = null;
          try {
            parsedGlobalModels = JSON.parse(modelsSettingRow.value_json);
          } catch {
            parsedGlobalModels = null;
          }
          const globalOutcome = SchemaUpgrades.#replaceRetiredSlots(parsedGlobalModels, recommendedSlots);
          if (globalOutcome.changed) {
            db.prepare(settings.UpdateSettingSql).run(JSON.stringify(globalOutcome.models), settings.ModelsKey);
          }
        }

        const updateCampaignStmt = db.prepare(settings.UpdateCampaignModelsSql);
        for (const campaignRow of db.prepare(settings.SelectCampaignModelsSql).all()) {
          if (typeof campaignRow.models_json !== settings.StringType) {
            continue;
          }
          let parsedCampaignModels = null;
          try {
            parsedCampaignModels = JSON.parse(campaignRow.models_json);
          } catch {
            continue;
          }
          const campaignOutcome = SchemaUpgrades.#replaceRetiredSlots(parsedCampaignModels, recommendedSlots);
          if (campaignOutcome.changed) {
            updateCampaignStmt.run(JSON.stringify(campaignOutcome.models), campaignRow.id);
          }
        }
      },
    }),
    Object.freeze({
      version: 10,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.GlossaryEntriesTable, settings.CategoryColumn)) {
          db.exec(settings.AddGlossaryCategorySql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.GlossaryEntriesTable, settings.SecretNotesColumn)) {
          db.exec(settings.AddGlossarySecretNotesSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.TurnsTable, settings.HooksBeforeColumn)) {
          db.exec(settings.AddTurnsHooksBeforeSql);
        }
        db.exec(settings.CreateCampaignHooksTableSql);
        db.exec(settings.CreateCampaignHooksIndexSql);
      },
    }),
    Object.freeze({
      version: 11,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.ScribeBooksTable, settings.LastBookPassSceneColumn)) {
          db.exec(settings.AddLastBookPassSceneSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.BrainRoundCharactersTable, settings.RepairSpendIdColumn)) {
          db.exec(settings.AddRepairSpendIdSql);
        }

        const recommendedSlots = SchemaUpgrades.#loadRecommendedSlots();

        const modelsSettingRow = db.prepare(settings.SelectSettingSql).get(settings.ModelsKey);
        if (modelsSettingRow !== undefined && typeof modelsSettingRow.value_json === settings.StringType) {
          let parsedGlobalModels = null;
          try {
            parsedGlobalModels = JSON.parse(modelsSettingRow.value_json);
          } catch {
            parsedGlobalModels = null;
          }
          const globalOutcome = SchemaUpgrades.#backfillNewSlots(parsedGlobalModels, recommendedSlots, {
            requireNonEmptyValue: true,
          });
          if (globalOutcome.changed) {
            db.prepare(settings.UpdateSettingSql).run(JSON.stringify(globalOutcome.models), settings.ModelsKey);
          }
        }

        const updateCampaignStmt = db.prepare(settings.UpdateCampaignModelsSql);
        for (const campaignRow of db.prepare(settings.SelectCampaignModelsSql).all()) {
          if (typeof campaignRow.models_json !== settings.StringType) {
            continue;
          }
          let parsedCampaignModels = null;
          try {
            parsedCampaignModels = JSON.parse(campaignRow.models_json);
          } catch {
            continue;
          }
          const campaignOutcome = SchemaUpgrades.#backfillNewSlots(parsedCampaignModels, recommendedSlots, {
            requireNonEmptyValue: false,
          });
          if (campaignOutcome.changed) {
            updateCampaignStmt.run(JSON.stringify(campaignOutcome.models), campaignRow.id);
          }
        }
      },
    }),
    Object.freeze({
      version: 12,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.EncounterNpcsTable, settings.PresenceColumn)) {
          db.exec(settings.AddPresenceSql);
          db.exec(settings.BackfillPresenceSql);
        }
        db.exec(settings.CreateEncounterNpcPresenceIndexSql);
      },
    }),
    Object.freeze({
      version: 13,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.ContentCeilingColumn)) {
          db.exec(settings.AddContentCeilingSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.RefusalPolicyColumn)) {
          db.exec(settings.AddRefusalPolicySql);
        }

        const modelsSettingRow = db.prepare(settings.SelectSettingSql).get(settings.ModelsKey);
        if (modelsSettingRow !== undefined && typeof modelsSettingRow.value_json === settings.StringType) {
          let parsedGlobalModels = null;
          try {
            parsedGlobalModels = JSON.parse(modelsSettingRow.value_json);
          } catch {
            parsedGlobalModels = null;
          }
          const globalOutcome = SchemaUpgrades.#backfillOptionalFallbackSlots(parsedGlobalModels);
          if (globalOutcome.changed) {
            db.prepare(settings.UpdateSettingSql).run(JSON.stringify(globalOutcome.models), settings.ModelsKey);
          }
        }

        const updateCampaignStmt = db.prepare(settings.UpdateCampaignModelsSql);
        for (const campaignRow of db.prepare(settings.SelectCampaignModelsSql).all()) {
          if (typeof campaignRow.models_json !== settings.StringType) {
            continue;
          }
          let parsedCampaignModels = null;
          try {
            parsedCampaignModels = JSON.parse(campaignRow.models_json);
          } catch {
            continue;
          }
          const campaignOutcome = SchemaUpgrades.#backfillOptionalFallbackSlots(parsedCampaignModels);
          if (campaignOutcome.changed) {
            updateCampaignStmt.run(JSON.stringify(campaignOutcome.models), campaignRow.id);
          }
        }
      },
    }),
    Object.freeze({
      version: 14,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        db.exec(SchemaUpgrades.Settings.CreateCharacterAvatarsTableSql);
      },
    }),
    Object.freeze({
      version: 15,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        db.exec(settings.CreateWorldTemplatesTableSql);
        db.exec(settings.CreateWorldTemplatesIndexSql);
        db.exec(settings.CreateCharacterTemplatesTableSql);
        db.exec(settings.CreateCharacterTemplatesIndexSql);
        db.exec(settings.CreateCharacterTemplateAvatarsTableSql);
        if (!SchemaUpgrades.hasColumn(db, settings.CharactersTable, settings.SourceTemplateIdColumn)) {
          db.exec(settings.AddCharacterSourceTemplateIdSql);
        }
        db.exec(settings.CreateCharacterSourceTemplateIdIndexSql);
      },
    }),
    Object.freeze({
      version: 16,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        db.exec(settings.CreateCampaignBuilderDraftsTableSql);
        db.exec(settings.CreateCampaignBuilderDraftsIndexSql);
      },
    }),
  ]);

  /**
   * @returns {Record<string, string>}
   * @throws {Error}
   */
  static #loadRecommendedSlots() {
    const settings = SchemaUpgrades.Settings;
    const rawCatalog = fs.readFileSync(
      new URL(settings.RecommendedModelsRelativePath, import.meta.url),
      settings.Utf8Encoding,
    );
    const parsedCatalog = JSON.parse(rawCatalog);
    if (
      !SchemaUpgrades.#isPlainObject(parsedCatalog) ||
      !SchemaUpgrades.#isPlainObject(parsedCatalog.defaultSlots)
    ) {
      throw new Error(settings.InvalidRecommendedCatalogMessage);
    }
    const recommendedSlots = parsedCatalog.defaultSlots;
    const optionalSlots = CampaignModelSettings.Settings.OptionalSlotSet;
    for (const slotKey of CampaignModelSettings.Settings.Slots) {
      const defaultModel = recommendedSlots[slotKey];
      if (typeof defaultModel !== settings.StringType) {
        throw new Error(settings.InvalidRecommendedCatalogMessage);
      }
      const trimmedModel = defaultModel.trim();
      if (!optionalSlots.has(slotKey) && trimmedModel.length === settings.Zero) {
        throw new Error(settings.InvalidRecommendedCatalogMessage);
      }
      if (optionalSlots.has(slotKey) && trimmedModel.length > settings.Zero && !ModelCatalog.isValidModelId(trimmedModel)) {
        throw new Error(settings.InvalidRecommendedCatalogMessage);
      }
    }
    return recommendedSlots;
  }

  /**
   * @param {unknown} parsedModels
   * @returns {{changed: boolean, models: unknown}}
   */
  static #backfillOptionalFallbackSlots(parsedModels) {
    const settings = SchemaUpgrades.Settings;
    if (!SchemaUpgrades.#isPlainObject(parsedModels)) {
      return { changed: false, models: parsedModels };
    }
    if (Object.keys(parsedModels).length === settings.Zero) {
      return { changed: false, models: parsedModels };
    }
    const nextModels = { ...parsedModels };
    let changed = false;
    for (const slotKey of CampaignModelSettings.Settings.OptionalSlotSet) {
      if (!Object.hasOwn(nextModels, slotKey)) {
        nextModels[slotKey] = settings.EmptyText;
        changed = true;
      }
    }
    return { changed, models: nextModels };
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    return typeof value === SchemaUpgrades.Settings.ObjectType && value !== null && !Array.isArray(value);
  }

  /**
   * @param {unknown} parsedModels
   * @param {Record<string, string>} recommendedSlots
   * @param {{requireNonEmptyValue?: boolean}} [options]
   * @returns {{changed: boolean, models: unknown}}
   */
  static #backfillNewSlots(parsedModels, recommendedSlots, { requireNonEmptyValue = false } = {}) {
    const settings = SchemaUpgrades.Settings;
    if (!SchemaUpgrades.#isPlainObject(parsedModels)) {
      return { changed: false, models: parsedModels };
    }
    if (Object.keys(parsedModels).length === settings.Zero) {
      return { changed: false, models: parsedModels };
    }
    if (requireNonEmptyValue) {
      const hasPopulatedSlot = Object.values(parsedModels).some((slotValue) => {
        return typeof slotValue === settings.StringType && slotValue.trim().length > settings.Zero;
      });
      if (!hasPopulatedSlot) {
        return { changed: false, models: parsedModels };
      }
    }
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    const nextModels = { ...parsedModels };
    const existingScribe = typeof nextModels[slotNames.Scribe] === settings.StringType
      ? nextModels[slotNames.Scribe].trim()
      : settings.EmptyText;
    const newSlotDefaults = [
      [
        slotNames.Pedant,
        existingScribe.length > settings.Zero ? existingScribe : recommendedSlots[slotNames.Pedant].trim(),
      ],
      [slotNames.Muse, recommendedSlots[slotNames.Muse].trim()],
      [slotNames.BookPass, recommendedSlots[slotNames.BookPass].trim()],
    ];
    let changed = false;
    for (const [slotKey, defaultValue] of newSlotDefaults) {
      if (!Object.hasOwn(nextModels, slotKey)) {
        nextModels[slotKey] = defaultValue;
        changed = true;
      }
    }
    return { changed, models: nextModels };
  }

  /**
   * @param {unknown} parsedModels
   * @param {Record<string, string>} recommendedSlots
   * @returns {{changed: boolean, models: unknown}}
   */
  static #replaceRetiredSlots(parsedModels, recommendedSlots) {
    const settings = SchemaUpgrades.Settings;
    if (!SchemaUpgrades.#isPlainObject(parsedModels)) {
      return { changed: false, models: parsedModels };
    }
    const nextModels = { ...parsedModels };
    let changed = false;
    for (const slotKey of CampaignModelSettings.Settings.Slots) {
      const rawValue = nextModels[slotKey];
      if (typeof rawValue !== settings.StringType) {
        continue;
      }
      const trimmed = rawValue.trim();
      if (trimmed.length === settings.Zero) {
        continue;
      }
      const isRetired =
        settings.RetiredDefaultModels.includes(trimmed.toLowerCase()) ||
        ModelCatalog.isNonChatVariant(trimmed);
      if (!isRetired) {
        continue;
      }
      const replacement = recommendedSlots[slotKey];
      if (typeof replacement === settings.StringType && replacement.trim().length > settings.Zero) {
        nextModels[slotKey] = replacement.trim();
        changed = true;
      }
    }
    return { changed, models: nextModels };
  }

  /**
   * @param {import('node:sqlite').DatabaseSync} db
   * @param {string} tableName
   * @returns {boolean}
   * @throws {Error}
   */
  static hasTable(db, tableName) {
    return db.prepare(SchemaUpgrades.Settings.SelectTableExistsSql).get(tableName) !== undefined;
  }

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
