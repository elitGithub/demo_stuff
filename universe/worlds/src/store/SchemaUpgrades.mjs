import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { EncounterNpcRoster } from '../engine/EncounterNpcRoster.mjs';
import { ModelCatalog } from '../openrouter/ModelCatalog.mjs';
import { CardFiling } from '../scribe/CardFiling.mjs';
import { ScribeCategory } from '../scribe/ScribeCategory.mjs';
import { ScribeLogCore } from '../scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../scribe/ScribeReplay.mjs';
import { CampaignModelSettings } from './CampaignModelSettings.mjs';
import { CampaignProtocolCopy } from './CampaignProtocolCopy.mjs';
import { CharacterCard } from './CharacterCard.mjs';
import { RuleDefaults } from './RuleDefaults.mjs';
import { SceneStyleProfile } from './SceneStyleProfile.mjs';
import { WorldStateEntityResolver } from './WorldStateEntityResolver.mjs';
import { EntityRefKind } from './enums/EntityRefKind.mjs';
import { EntryAuthor } from './enums/EntryAuthor.mjs';
import { EntryKind } from './enums/EntryKind.mjs';
import { EntryState } from './enums/EntryState.mjs';
import { RelationshipMilestoneWeight } from './enums/RelationshipMilestoneWeight.mjs';
import { SceneStyle } from './enums/SceneStyle.mjs';
import { WorldStateVisibility } from './enums/WorldStateVisibility.mjs';

export class SchemaUpgrades {
  static Latest = 35;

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
    DirectorInitiativeColumn: 'director_initiative',
    AddDirectorInitiativeSql: "ALTER TABLE campaigns ADD COLUMN director_initiative TEXT NOT NULL DEFAULT 'balanced' CHECK (director_initiative IN ('wait_for_player', 'balanced', 'pull_the_plot'))",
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
    CampaignSceneStylesTable: 'campaign_scene_styles',
    CustomizedColumn: 'customized',
    AddStyleCustomizedSql: 'ALTER TABLE campaign_scene_styles ADD COLUMN customized INTEGER NOT NULL DEFAULT 0 CHECK (customized IN (0, 1))',
    CampaignRulesTable: 'campaign_rules',
    TextCustomizedColumn: 'text_customized',
    AddRuleTextCustomizedSql: 'ALTER TABLE campaign_rules ADD COLUMN text_customized INTEGER NOT NULL DEFAULT 0 CHECK (text_customized IN (0, 1))',
    SelectAllCampaignStylesSql: 'SELECT campaign_id, style, text FROM campaign_scene_styles',
    UpdateCampaignStyleMigrationSql: 'UPDATE campaign_scene_styles SET text = ?, customized = ? WHERE campaign_id = ? AND style = ?',
    SelectAllCampaignRulesSql: 'SELECT id, rule_id, text FROM campaign_rules',
    UpdateCampaignRuleMigrationSql: 'UPDATE campaign_rules SET text = ?, text_customized = ? WHERE id = ?',
    BrainAutoApplyColumn: 'brain_auto_apply',
    AddBrainAutoApplySql: 'ALTER TABLE campaigns ADD COLUMN brain_auto_apply INTEGER CHECK (brain_auto_apply IS NULL OR brain_auto_apply IN (0, 1))',
    BrainSummariesTable: 'brain_summaries',
    SceneNumberColumn: 'scene_number',
    AddBrainSummarySceneNumberSql: 'ALTER TABLE brain_summaries ADD COLUMN scene_number INTEGER CHECK (scene_number IS NULL OR scene_number >= 1)',
    DeepNotesColumn: 'deep_notes',
    KnowledgeDomainsColumn: 'knowledge_domains_json',
    CreateGlossaryEntriesNewSql: `CREATE TABLE glossary_entries_new (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      term TEXT NOT NULL CHECK (length(trim(term)) > 0),
      aliases_json TEXT NOT NULL DEFAULT '[]',
      definition TEXT NOT NULL DEFAULT '',
      deep_notes TEXT NOT NULL DEFAULT '',
      knowledge_domains_json TEXT NOT NULL DEFAULT '[]',
      known_by_json TEXT NOT NULL DEFAULT '[]',
      category TEXT NOT NULL DEFAULT 'lore' CHECK (category IN ('faction', 'location', 'lore', 'rule', 'item', 'other')),
      secret_notes TEXT NOT NULL DEFAULT '',
      always_active INTEGER NOT NULL DEFAULT 0 CHECK (always_active IN (0, 1)),
      position INTEGER NOT NULL CHECK (position >= 1),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      CHECK (length(trim(definition)) > 0 OR length(trim(deep_notes)) > 0 OR length(trim(secret_notes)) > 0)
    )`,
    CopyGlossaryEntriesToNewSql: `INSERT INTO glossary_entries_new (
      id, campaign_id, term, aliases_json, definition, deep_notes,
      knowledge_domains_json, known_by_json, category, secret_notes,
      always_active, position, created_at, updated_at
    )
    SELECT
      id, campaign_id, term, aliases_json, definition, '',
      '[]', '[]', category, secret_notes,
      always_active, position, created_at, updated_at
    FROM glossary_entries`,
    DropOldGlossaryEntriesSql: 'DROP TABLE glossary_entries',
    RenameNewGlossaryEntriesSql: 'ALTER TABLE glossary_entries_new RENAME TO glossary_entries',
    CreateGlossaryCampaignPosIndexSql:
      'CREATE INDEX IF NOT EXISTS idx_glossary_campaign_pos ON glossary_entries (campaign_id, always_active DESC, position ASC, id ASC)',
    AddCharacterKnowledgeDomainsSql:
      "ALTER TABLE characters ADD COLUMN knowledge_domains_json TEXT NOT NULL DEFAULT '[]'",
    CharacterTemplatesTable: 'character_templates',
    AddCharacterTemplateKnowledgeDomainsSql:
      "ALTER TABLE character_templates ADD COLUMN knowledge_domains_json TEXT NOT NULL DEFAULT '[]'",
    AddEncounterNpcKnowledgeDomainsSql:
      "ALTER TABLE encounter_npcs ADD COLUMN knowledge_domains_json TEXT NOT NULL DEFAULT '[]'",
    SelectScribeBooksSql: 'SELECT campaign_id, book_json FROM scribe_books',
    SelectCampaignTurnOrderSql: 'SELECT id, seq FROM turns WHERE campaign_id = ? ORDER BY seq ASC',
    SelectCampaignCharacterCardsSql: 'SELECT id, card_json FROM characters WHERE campaign_id = ?',
    UpdateScribeBookJsonSql: 'UPDATE scribe_books SET book_json = ? WHERE campaign_id = ?',
    KnownByColumn: 'known_by_json',
    CardEntriesTable: 'card_entries',
    BrainProposalsTable: 'brain_proposals',
    CreateGlossaryEntryKnowersTableSql: `CREATE TABLE IF NOT EXISTS glossary_entry_knowers (
      glossary_entry_id TEXT NOT NULL REFERENCES glossary_entries(id) ON DELETE CASCADE,
      character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      PRIMARY KEY (glossary_entry_id, character_id)
    )`,
    CreateGlossaryEntryKnowersIndexSql: `CREATE INDEX IF NOT EXISTS idx_glossary_entry_knowers_character
      ON glossary_entry_knowers (character_id, glossary_entry_id)`,
    CreateHiddenFeatureKnowersTableSql: `CREATE TABLE IF NOT EXISTS character_hidden_feature_knowers (
      subject_character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      knower_character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      PRIMARY KEY (subject_character_id, knower_character_id),
      CHECK (subject_character_id <> knower_character_id)
    )`,
    CreateHiddenFeatureKnowersIndexSql: `CREATE INDEX IF NOT EXISTS idx_hidden_feature_knowers_knower
      ON character_hidden_feature_knowers (knower_character_id, subject_character_id)`,
    SelectAllCharactersCampaignSql: 'SELECT id, campaign_id FROM characters',
    SelectGlossaryKnownBySql: 'SELECT id, campaign_id, known_by_json FROM glossary_entries',
    InsertGlossaryKnowerSql: 'INSERT OR IGNORE INTO glossary_entry_knowers (glossary_entry_id, character_id) VALUES (?, ?)',
    CreateGlossaryEntriesV21Sql: `CREATE TABLE glossary_entries_v21 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      term TEXT NOT NULL CHECK (length(trim(term)) > 0),
      aliases_json TEXT NOT NULL DEFAULT '[]',
      definition TEXT NOT NULL DEFAULT '',
      deep_notes TEXT NOT NULL DEFAULT '',
      knowledge_domains_json TEXT NOT NULL DEFAULT '[]',
      category TEXT NOT NULL DEFAULT 'lore' CHECK (category IN ('faction', 'location', 'lore', 'rule', 'item', 'other')),
      secret_notes TEXT NOT NULL DEFAULT '',
      always_active INTEGER NOT NULL DEFAULT 0 CHECK (always_active IN (0, 1)),
      position INTEGER NOT NULL CHECK (position >= 1),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      CHECK (length(trim(definition)) > 0 OR length(trim(deep_notes)) > 0 OR length(trim(secret_notes)) > 0)
    )`,
    CopyGlossaryEntriesV21Sql: `INSERT INTO glossary_entries_v21 (
      id, campaign_id, term, aliases_json, definition, deep_notes,
      knowledge_domains_json, category, secret_notes,
      always_active, position, created_at, updated_at
    )
    SELECT
      id, campaign_id, term, aliases_json, definition, deep_notes,
      knowledge_domains_json, category, secret_notes,
      always_active, position, created_at, updated_at
    FROM glossary_entries`,
    RenameGlossaryEntriesV21Sql: 'ALTER TABLE glossary_entries_v21 RENAME TO glossary_entries',
    SelectAllCharacterCardsSql: 'SELECT id, campaign_id, card_json FROM characters',
    InsertHiddenFeatureKnowerSql: 'INSERT OR IGNORE INTO character_hidden_feature_knowers (subject_character_id, knower_character_id) VALUES (?, ?)',
    UpdateCharacterCardJsonSql: 'UPDATE characters SET card_json = ? WHERE id = ?',
    CreateCardEntriesV21Sql: `CREATE TABLE card_entries_v21 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('direction', 'status', 'relationship', 'knowledge', 'want', 'belief', 'like', 'dislike',
        'sexual_preference', 'trait', 'habit', 'ability', 'other')),
      about_name TEXT,
      about_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
      text TEXT NOT NULL CHECK (length(trim(text)) > 0),
      author TEXT NOT NULL CHECK (author IN ('operator', 'round')),
      round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
      retired_by_round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
      state TEXT NOT NULL CHECK (state IN ('current', 'replaced', 'retired')),
      replaces_entry_id TEXT REFERENCES card_entries(id) ON DELETE SET NULL,
      position INTEGER NOT NULL CHECK (position >= 1),
      needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      CHECK (
        (kind = 'relationship' AND about_name IS NOT NULL AND length(trim(about_name)) > 0)
        OR (kind = 'knowledge' AND (
          (about_name IS NULL AND about_character_id IS NULL)
          OR (about_name IS NOT NULL AND length(trim(about_name)) > 0)
        ))
        OR (kind NOT IN ('relationship', 'knowledge') AND about_name IS NULL AND about_character_id IS NULL)
      )
    )`,
    CopyCardEntriesV21Sql: `INSERT INTO card_entries_v21 (
      id, campaign_id, character_id, kind, about_name, about_character_id, text, author,
      round_character_id, retired_by_round_character_id, state, replaces_entry_id, position,
      needs_review, created_at, updated_at
    )
    SELECT
      id, campaign_id, character_id, kind, about_name, about_character_id, text, author,
      round_character_id, retired_by_round_character_id, state, replaces_entry_id, position,
      needs_review, created_at, updated_at
    FROM card_entries`,
    DropOldCardEntriesSql: 'DROP TABLE card_entries',
    RenameCardEntriesV21Sql: 'ALTER TABLE card_entries_v21 RENAME TO card_entries',
    CreateCardEntriesIndexSql: 'CREATE INDEX IF NOT EXISTS idx_card_entries_character_state ON card_entries(character_id, state, kind, position)',
    CreateBrainProposalsV21Sql: `CREATE TABLE brain_proposals_v21 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      round_character_id TEXT NOT NULL REFERENCES brain_round_characters(id) ON DELETE CASCADE,
      character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      action TEXT NOT NULL CHECK (action IN ('add', 'replace', 'retire', 'field')),
      entry_id TEXT REFERENCES card_entries(id) ON DELETE CASCADE,
      kind TEXT CHECK (kind IS NULL OR kind IN ('direction', 'status', 'relationship', 'knowledge', 'want', 'belief', 'like',
        'dislike', 'sexual_preference', 'trait', 'habit', 'ability', 'other')),
      about_name TEXT,
      field TEXT,
      text TEXT,
      state TEXT NOT NULL CHECK (state IN ('pending', 'accepted', 'dropped')),
      created_at TEXT NOT NULL,
      decided_at TEXT
    )`,
    CopyBrainProposalsV21Sql: `INSERT INTO brain_proposals_v21 (
      id, campaign_id, round_character_id, character_id, action, entry_id, kind, about_name,
      field, text, state, created_at, decided_at
    )
    SELECT
      id, campaign_id, round_character_id, character_id, action, entry_id, kind, about_name,
      field, text, state, created_at, decided_at
    FROM brain_proposals`,
    DropOldBrainProposalsSql: 'DROP TABLE brain_proposals',
    RenameBrainProposalsV21Sql: 'ALTER TABLE brain_proposals_v21 RENAME TO brain_proposals',
    CreateBrainProposalsIndexSql: 'CREATE INDEX IF NOT EXISTS idx_brain_proposals_campaign_state ON brain_proposals(campaign_id, state)',
    VisualStyleColumn: 'visual_style_json',
    AddVisualStyleJsonSql: "ALTER TABLE campaigns ADD COLUMN visual_style_json TEXT NOT NULL DEFAULT '{}'",
    CreateSceneImagesTableSql: `CREATE TABLE IF NOT EXISTS scene_images (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      turn_id TEXT REFERENCES turns(id) ON DELETE CASCADE,
      scene_number INTEGER NOT NULL CHECK (scene_number >= 1),
      mime_type TEXT NOT NULL CHECK (mime_type IN ('image/webp', 'image/jpeg', 'image/png')),
      image_blob BLOB NOT NULL,
      byte_length INTEGER NOT NULL CHECK (byte_length > 0),
      width INTEGER CHECK (width IS NULL OR width > 0),
      height INTEGER CHECK (height IS NULL OR height > 0),
      aspect_ratio TEXT NOT NULL CHECK (aspect_ratio IN ('16:9', '4:3', '1:1', '3:4', '9:16')),
      user_focus TEXT NOT NULL DEFAULT '',
      prompt TEXT NOT NULL CHECK (length(trim(prompt)) > 0),
      style_preset TEXT NOT NULL DEFAULT 'painterly_fantasy',
      custom_style TEXT NOT NULL DEFAULT '',
      safe_framing INTEGER NOT NULL DEFAULT 1 CHECK (safe_framing IN (0, 1)),
      model TEXT NOT NULL CHECK (length(trim(model)) > 0),
      prompt_model TEXT NOT NULL DEFAULT '',
      reference_character_ids_json TEXT NOT NULL DEFAULT '[]',
      used_previous_scene_image_id TEXT REFERENCES scene_images(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    CreateSceneImagesCampaignTurnIndexSql: `CREATE INDEX IF NOT EXISTS idx_scene_images_campaign_turn
      ON scene_images (campaign_id, turn_id, created_at ASC, id ASC)`,
    CreateSceneImagesCampaignSceneIndexSql: `CREATE INDEX IF NOT EXISTS idx_scene_images_campaign_scene
      ON scene_images (campaign_id, scene_number, created_at DESC, id DESC)`,
    FlashbackStepVersion: 23,
    FlashbackIdColumn: 'flashback_id',
    FlashbackModeColumn: 'flashback_mode',
    AddTurnsFlashbackIdSql: 'ALTER TABLE turns ADD COLUMN flashback_id TEXT',
    AddTurnsFlashbackModeSql: "ALTER TABLE turns ADD COLUMN flashback_mode TEXT CHECK (flashback_mode IS NULL OR flashback_mode IN ('told', 'private'))",
    CreateTurnsCampaignFlashbackIndexSql: 'CREATE INDEX IF NOT EXISTS idx_turns_campaign_flashback ON turns (campaign_id, flashback_id, seq)',
    FindingsTable: 'findings',
    WorldStateBeforeColumn: 'world_state_before_json',
    WorldStateMigratedAtColumn: 'world_state_migrated_at',
    SpeakerKindColumn: 'speaker_kind',
    SpeakerRefColumn: 'speaker_ref',
    SpeakerLabelColumn: 'speaker_label',
    BelongingCategory: 'belonging',
    AddTurnsWorldStateBeforeSql: 'ALTER TABLE turns ADD COLUMN world_state_before_json TEXT',
    AddCampaignWorldStateMigratedAtSql: 'ALTER TABLE campaigns ADD COLUMN world_state_migrated_at TEXT',
    AddFindingsSpeakerKindSql: 'ALTER TABLE findings ADD COLUMN speaker_kind TEXT',
    AddFindingsSpeakerRefSql: 'ALTER TABLE findings ADD COLUMN speaker_ref TEXT',
    AddFindingsSpeakerLabelSql: 'ALTER TABLE findings ADD COLUMN speaker_label TEXT',
    CreateFindingsV26Sql: `CREATE TABLE findings_v26 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      turn_id TEXT NOT NULL REFERENCES turns(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('contradiction', 'secret_leak', 'name_mismatch')),
      subject_id TEXT,
      subject_name TEXT NOT NULL DEFAULT '',
      speaker_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
      speaker_kind TEXT,
      speaker_ref TEXT,
      speaker_label TEXT,
      fact_id TEXT,
      category TEXT,
      book_text TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL CHECK (length(trim(summary)) > 0),
      quote TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'dismissed', 'ruled', 'told', 'fixed_by_hand')),
      created_at TEXT NOT NULL
    )`,
    CopyFindingsV26Sql: `INSERT INTO findings_v26 (
      id, campaign_id, turn_id, kind, subject_id, subject_name, speaker_character_id,
      speaker_kind, speaker_ref, speaker_label, fact_id, category, book_text, summary,
      quote, status, created_at
    )
    SELECT
      id, campaign_id, turn_id, kind, subject_id, subject_name, speaker_character_id,
      speaker_kind, speaker_ref, speaker_label, fact_id, category, book_text, summary,
      quote, status, created_at
    FROM findings`,
    DropOldFindingsSql: 'DROP TABLE findings',
    RenameFindingsV26Sql: 'ALTER TABLE findings_v26 RENAME TO findings',
    CreateFindingsStatusIndexSql: 'CREATE INDEX IF NOT EXISTS idx_findings_campaign_status ON findings (campaign_id, status)',
    CreateFindingsCreatedIndexSql: 'CREATE INDEX IF NOT EXISTS idx_findings_campaign_created ON findings (campaign_id, created_at DESC, id DESC)',
    CreateCampaignItemsTableSql: `CREATE TABLE IF NOT EXISTS campaign_items (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      quantity_text TEXT NOT NULL DEFAULT '',
      holder_kind TEXT NOT NULL CHECK (holder_kind IN ('character', 'npc', 'place', 'storage')),
      holder_ref TEXT NOT NULL,
      holder_label TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'consumed', 'destroyed', 'lost')),
      end_reason TEXT NOT NULL DEFAULT '',
      visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'hidden')),
      pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
      source_turn_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (campaign_id, code)
    )`,
    CreateCampaignItemsStatusIndexSql:
      'CREATE INDEX IF NOT EXISTS idx_campaign_items_campaign_status ON campaign_items (campaign_id, status)',
    CreateCampaignItemsHolderIndexSql:
      'CREATE INDEX IF NOT EXISTS idx_campaign_items_holder ON campaign_items (campaign_id, holder_kind, holder_ref)',
    CreateCampaignItemKnowersTableSql: `CREATE TABLE IF NOT EXISTS campaign_item_knowers (
      item_id TEXT NOT NULL REFERENCES campaign_items(id) ON DELETE CASCADE,
      knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
      knower_ref TEXT NOT NULL,
      knower_label TEXT NOT NULL,
      PRIMARY KEY (item_id, knower_kind, knower_ref)
    )`,
    CreateCharacterRelationshipsTableSql: `CREATE TABLE IF NOT EXISTS character_relationships (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      from_kind TEXT NOT NULL CHECK (from_kind IN ('character', 'npc', 'subject')),
      from_ref TEXT NOT NULL,
      from_label TEXT NOT NULL,
      to_kind TEXT NOT NULL CHECK (to_kind IN ('character', 'npc', 'subject')),
      to_ref TEXT NOT NULL,
      to_label TEXT NOT NULL,
      stance TEXT NOT NULL,
      visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'hidden')),
      pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
      source_turn_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (campaign_id, code),
      UNIQUE (campaign_id, from_kind, from_ref, to_kind, to_ref)
    )`,
    CreateCharacterRelationshipsIndexSql:
      'CREATE INDEX IF NOT EXISTS idx_char_rels_campaign ON character_relationships (campaign_id)',
    CreateCharacterRelationshipKnowersTableSql: `CREATE TABLE IF NOT EXISTS character_relationship_knowers (
      relationship_id TEXT NOT NULL REFERENCES character_relationships(id) ON DELETE CASCADE,
      knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
      knower_ref TEXT NOT NULL,
      knower_label TEXT NOT NULL,
      PRIMARY KEY (relationship_id, knower_kind, knower_ref)
    )`,
    CreateCharacterPactsTableSql: `CREATE TABLE IF NOT EXISTS character_pacts (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      from_kind TEXT NOT NULL CHECK (from_kind IN ('character', 'npc', 'subject')),
      from_ref TEXT NOT NULL,
      from_label TEXT NOT NULL,
      to_kind TEXT NOT NULL CHECK (to_kind IN ('character', 'npc', 'subject')),
      to_ref TEXT NOT NULL,
      to_label TEXT NOT NULL,
      summary TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'fulfilled', 'broken', 'ended')),
      end_reason TEXT NOT NULL DEFAULT '',
      visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'hidden')),
      pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
      source_turn_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (campaign_id, code)
    )`,
    CreateCharacterPactsIndexSql:
      'CREATE INDEX IF NOT EXISTS idx_char_pacts_campaign_status ON character_pacts (campaign_id, status)',
    CreateCharacterPactKnowersTableSql: `CREATE TABLE IF NOT EXISTS character_pact_knowers (
      pact_id TEXT NOT NULL REFERENCES character_pacts(id) ON DELETE CASCADE,
      knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
      knower_ref TEXT NOT NULL,
      knower_label TEXT NOT NULL,
      PRIMARY KEY (pact_id, knower_kind, knower_ref)
    )`,
    CreateWorldStateCountersTableSql: `CREATE TABLE IF NOT EXISTS world_state_counters (
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      counter_kind TEXT NOT NULL CHECK (counter_kind IN ('item', 'relationship', 'pact')),
      last_number INTEGER NOT NULL DEFAULT 0 CHECK (last_number >= 0),
      PRIMARY KEY (campaign_id, counter_kind)
    )`,
    SelectCampaignMigrationRowsSql: 'SELECT id, created_at, world_state_migrated_at FROM campaigns',
    SelectScribeBookByCampaignSql: 'SELECT book_json FROM scribe_books WHERE campaign_id = ?',
    UpdateCampaignMigratedAtSql: 'UPDATE campaigns SET world_state_migrated_at = ? WHERE id = ?',
    WorldStateLastTurnSeqColumn: 'world_state_last_turn_seq',
    AddCampaignWorldStateLastTurnSeqSql:
      'ALTER TABLE campaigns ADD COLUMN world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0 CHECK (world_state_last_turn_seq >= 0)',
    BackfillCampaignWorldStateLastTurnSeqSql: `UPDATE campaigns
      SET world_state_last_turn_seq = COALESCE(
        (SELECT last_turn_seq FROM scribe_books WHERE scribe_books.campaign_id = campaigns.id),
        0
      )
      WHERE world_state_last_turn_seq = 0`,
    CharacterRelationshipsTable: 'character_relationships',
    WorldStateCountersTable: 'world_state_counters',
    CampaignBuilderDraftsTable: 'campaign_builder_drafts',
    StanceColumn: 'stance',
    RelationshipsRestructuredAtColumn: 'relationships_restructured_at',
    PresetRelationshipsJsonColumn: 'preset_relationships_json',
    PayloadJsonColumn: 'payload_json',
    SelectTableSql: "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?",
    RelationshipMilestoneCounterKind: 'relationship_milestone',
    RelationshipFacetCounterKind: 'relationship_facet',
    RelationshipCounterKind: 'relationship',
    RelationshipCodePrefix: 'R',
    RelationshipMilestoneCodePrefix: 'RM',
    QuotedRelationshipLiteral: "'relationship'",
    GroupKeySeparator: '\0',
    ZeroFlag: 0,
    One: 1,
    AddCampaignRelationshipsRestructuredAtSql:
      'ALTER TABLE campaigns ADD COLUMN relationships_restructured_at TEXT',
    AddCharacterTemplatePresetRelationshipsSql:
      "ALTER TABLE character_templates ADD COLUMN preset_relationships_json TEXT NOT NULL DEFAULT '[]'",
    WorldDefaultColumn: 'world_default',
    WorldDefaultHeadingColumn: 'world_default_heading',
    AddCampaignWorldDefaultSql: 'ALTER TABLE campaigns ADD COLUMN world_default TEXT',
    AddGlossaryWorldDefaultHeadingSql: 'ALTER TABLE glossary_entries ADD COLUMN world_default_heading TEXT',
    BeatsTable: 'beats',
    SceneLineColumn: 'scene_line',
    MergedIntoCharacterIdColumn: 'merged_into_character_id',
    AddBeatSceneLineSql: 'ALTER TABLE beats ADD COLUMN scene_line INTEGER CHECK (scene_line IS NULL OR scene_line = 1)',
    AddEncounterNpcMergedIntoSql:
      'ALTER TABLE encounter_npcs ADD COLUMN merged_into_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL',
    CreateCharacterRelationshipsV27Sql: `CREATE TABLE character_relationships_v27 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      from_kind TEXT NOT NULL CHECK (from_kind IN ('character', 'npc', 'subject')),
      from_ref TEXT NOT NULL,
      from_label TEXT NOT NULL,
      to_kind TEXT NOT NULL CHECK (to_kind IN ('character', 'npc', 'subject')),
      to_ref TEXT NOT NULL,
      to_label TEXT NOT NULL,
      bond TEXT NOT NULL,
      temperature TEXT NOT NULL DEFAULT '',
      visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'hidden')),
      pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
      needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1)),
      round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
      source_turn_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (campaign_id, code),
      UNIQUE (campaign_id, from_kind, from_ref, to_kind, to_ref)
    )`,
    CopyCharacterRelationshipsV27Sql: `INSERT INTO character_relationships_v27 (
      id, campaign_id, code, from_kind, from_ref, from_label,
      to_kind, to_ref, to_label, bond, temperature, visibility, pinned,
      needs_review, round_character_id, source_turn_id, created_at, updated_at
    )
    SELECT
      id, campaign_id, code, from_kind, from_ref, from_label,
      to_kind, to_ref, to_label, stance, '', visibility, pinned,
      0, NULL, source_turn_id, created_at, updated_at
    FROM character_relationships`,
    DropOldCharacterRelationshipsSql: 'DROP TABLE character_relationships',
    RenameCharacterRelationshipsV27Sql: 'ALTER TABLE character_relationships_v27 RENAME TO character_relationships',
    CreateCharacterRelationshipsFromIndexSql:
      'CREATE INDEX IF NOT EXISTS idx_char_rels_from ON character_relationships (campaign_id, from_kind, from_ref)',
    CreateRelationshipFacetsTableSql: `CREATE TABLE IF NOT EXISTS relationship_facets (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      relationship_id TEXT NOT NULL REFERENCES character_relationships(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN (
        'likes', 'loves', 'desires', 'trusts', 'respects',
        'protects', 'distrusts', 'resents', 'hates', 'fears'
      )),
      text TEXT NOT NULL CHECK (length(trim(text)) > 0),
      strength TEXT NOT NULL DEFAULT 'steady' CHECK (strength IN ('faint', 'steady', 'deep')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'faded')),
      visibility TEXT NOT NULL DEFAULT 'hidden' CHECK (visibility IN ('public', 'hidden')),
      pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
      needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1)),
      round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
      source_turn_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (campaign_id, code)
    )`,
    CreateRelationshipFacetsIndexSql: `CREATE INDEX IF NOT EXISTS idx_rel_facets_rel_status
      ON relationship_facets (relationship_id, status, kind, created_at)`,
    CreateRelationshipFacetKnowersTableSql: `CREATE TABLE IF NOT EXISTS relationship_facet_knowers (
      facet_id TEXT NOT NULL REFERENCES relationship_facets(id) ON DELETE CASCADE,
      knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
      knower_ref TEXT NOT NULL,
      knower_label TEXT NOT NULL,
      PRIMARY KEY (facet_id, knower_kind, knower_ref)
    )`,
    CreateRelationshipMilestonesTableSql: `CREATE TABLE IF NOT EXISTS relationship_milestones (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      relationship_id TEXT NOT NULL REFERENCES character_relationships(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      facet_id TEXT REFERENCES relationship_facets(id) ON DELETE SET NULL,
      day INTEGER CHECK (day IS NULL OR day >= 1),
      scene_number INTEGER CHECK (scene_number IS NULL OR scene_number >= 1),
      turn_seq INTEGER CHECK (turn_seq IS NULL OR turn_seq >= 0),
      summary TEXT NOT NULL CHECK (length(trim(summary)) > 0),
      weight TEXT NOT NULL DEFAULT 'notable' CHECK (weight IN ('core', 'notable')),
      visibility TEXT NOT NULL DEFAULT 'hidden' CHECK (visibility IN ('public', 'hidden')),
      pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
      needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1)),
      round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
      source_turn_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (campaign_id, code)
    )`,
    CreateRelationshipMilestonesIndexSql: `CREATE INDEX IF NOT EXISTS idx_rel_milestones_rel_seq
      ON relationship_milestones (relationship_id, weight, turn_seq DESC, created_at DESC)`,
    CreateRelationshipMilestoneKnowersTableSql: `CREATE TABLE IF NOT EXISTS relationship_milestone_knowers (
      milestone_id TEXT NOT NULL REFERENCES relationship_milestones(id) ON DELETE CASCADE,
      knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
      knower_ref TEXT NOT NULL,
      knower_label TEXT NOT NULL,
      PRIMARY KEY (milestone_id, knower_kind, knower_ref)
    )`,
    CreateWorldStateCountersV27Sql: `CREATE TABLE world_state_counters_v27 (
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      counter_kind TEXT NOT NULL CHECK (counter_kind IN ('item', 'relationship', 'pact', 'relationship_facet', 'relationship_milestone')),
      last_number INTEGER NOT NULL DEFAULT 0 CHECK (last_number >= 0),
      PRIMARY KEY (campaign_id, counter_kind)
    )`,
    CopyWorldStateCountersV27Sql: `INSERT INTO world_state_counters_v27 (campaign_id, counter_kind, last_number)
      SELECT campaign_id, counter_kind, last_number FROM world_state_counters`,
    DropOldWorldStateCountersSql: 'DROP TABLE world_state_counters',
    RenameWorldStateCountersV27Sql: 'ALTER TABLE world_state_counters_v27 RENAME TO world_state_counters',
    SelectRelationshipCardEntriesSql: `SELECT
        id, campaign_id, character_id, about_name, about_character_id,
        text, author, state, needs_review, position, created_at, updated_at
      FROM card_entries
      WHERE kind = 'relationship'
      ORDER BY campaign_id ASC, created_at ASC, position ASC, id ASC`,
    SelectCampaignCharactersForResolveSql:
      'SELECT id, name, slug, aliases_json FROM characters WHERE campaign_id = ?',
    SelectMaxRelationshipCodeSql:
      'SELECT COALESCE(MAX(CAST(SUBSTR(code, 2) AS INTEGER)), 0) AS max_num FROM character_relationships WHERE campaign_id = ?',
    SelectMaxFacetCodeSql:
      'SELECT COALESCE(MAX(CAST(SUBSTR(code, 3) AS INTEGER)), 0) AS max_num FROM relationship_facets WHERE campaign_id = ?',
    SelectMaxMilestoneCodeSql:
      'SELECT COALESCE(MAX(CAST(SUBSTR(code, 3) AS INTEGER)), 0) AS max_num FROM relationship_milestones WHERE campaign_id = ?',
    SelectCounterNumberSql:
      'SELECT last_number FROM world_state_counters WHERE campaign_id = ? AND counter_kind = ?',
    SelectExistingRelationshipByPairSql: `SELECT id, code, bond, temperature, visibility, pinned, needs_review, created_at, updated_at
      FROM character_relationships
      WHERE campaign_id = ? AND from_kind = ? AND from_ref = ? AND to_kind = ? AND to_ref = ?`,
    InsertMigratedRelationshipSql: `INSERT INTO character_relationships (
      id, campaign_id, code, from_kind, from_ref, from_label,
      to_kind, to_ref, to_label, bond, temperature, visibility, pinned,
      needs_review, round_character_id, source_turn_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`,
    UpdateMigratedRelationshipSql: `UPDATE character_relationships
      SET bond = ?, temperature = ?, pinned = ?, needs_review = ?, updated_at = ?
      WHERE id = ?`,
    InsertRelationshipKnowerSql: `INSERT OR IGNORE INTO character_relationship_knowers (
      relationship_id, knower_kind, knower_ref, knower_label
    ) VALUES (?, ?, ?, ?)`,
    InsertMigratedMilestoneSql: `INSERT INTO relationship_milestones (
      id, campaign_id, relationship_id, code, facet_id, day, scene_number, turn_seq,
      summary, weight, visibility, pinned, needs_review, round_character_id,
      source_turn_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, NULL, NULL, NULL, NULL, ?, ?, ?, ?, 0, NULL, NULL, ?, ?)`,
    InsertMilestoneKnowerSql: `INSERT OR IGNORE INTO relationship_milestone_knowers (
      milestone_id, knower_kind, knower_ref, knower_label
    ) VALUES (?, ?, ?, ?)`,
    ClearCampaignTurnWorldSnapshotsSql:
      'UPDATE turns SET world_state_before_json = NULL WHERE campaign_id = ?',
    DeleteLegacyRelationshipProposalsWithEntriesSql: `DELETE FROM brain_proposals
      WHERE kind = 'relationship'
        OR entry_id IN (SELECT id FROM card_entries WHERE kind = 'relationship')`,
    DeleteLegacyRelationshipProposalsOnlySql:
      "DELETE FROM brain_proposals WHERE kind = 'relationship'",
    ClearReplacesRelationshipEntriesSql: `UPDATE card_entries
      SET replaces_entry_id = NULL
      WHERE replaces_entry_id IN (SELECT id FROM card_entries WHERE kind = 'relationship')`,
    DeleteRelationshipCardEntriesSql: "DELETE FROM card_entries WHERE kind = 'relationship'",
    CreateCardEntriesV27Sql: `CREATE TABLE card_entries_v27 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('direction', 'status', 'knowledge', 'want', 'belief', 'like', 'dislike',
        'sexual_preference', 'trait', 'habit', 'ability', 'other')),
      about_name TEXT,
      about_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
      text TEXT NOT NULL CHECK (length(trim(text)) > 0),
      author TEXT NOT NULL CHECK (author IN ('operator', 'round')),
      round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
      retired_by_round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
      state TEXT NOT NULL CHECK (state IN ('current', 'replaced', 'retired')),
      replaces_entry_id TEXT REFERENCES card_entries(id) ON DELETE SET NULL,
      position INTEGER NOT NULL CHECK (position >= 1),
      needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      CHECK (
        (kind = 'knowledge' AND (
          (about_name IS NULL AND about_character_id IS NULL)
          OR (about_name IS NOT NULL AND length(trim(about_name)) > 0)
        ))
        OR (kind <> 'knowledge' AND about_name IS NULL AND about_character_id IS NULL)
      )
    )`,
    CopyCardEntriesV27Sql: `INSERT INTO card_entries_v27 (
      id, campaign_id, character_id, kind, about_name, about_character_id, text, author,
      round_character_id, retired_by_round_character_id, state, replaces_entry_id, position,
      needs_review, created_at, updated_at
    )
    SELECT
      id, campaign_id, character_id, kind, about_name, about_character_id, text, author,
      round_character_id, retired_by_round_character_id, state, replaces_entry_id, position,
      needs_review, created_at, updated_at
    FROM card_entries`,
    RenameCardEntriesV27Sql: 'ALTER TABLE card_entries_v27 RENAME TO card_entries',
    CreateBrainProposalsV27Sql: `CREATE TABLE brain_proposals_v27 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      round_character_id TEXT NOT NULL REFERENCES brain_round_characters(id) ON DELETE CASCADE,
      character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      action TEXT NOT NULL CHECK (action IN ('add', 'replace', 'retire', 'field', 'rel_root', 'rel_facet_add', 'rel_facet_update', 'rel_facet_fade', 'rel_milestone')),
      entry_id TEXT REFERENCES card_entries(id) ON DELETE CASCADE,
      kind TEXT CHECK (kind IS NULL OR kind IN ('direction', 'status', 'knowledge', 'want', 'belief', 'like',
        'dislike', 'sexual_preference', 'trait', 'habit', 'ability', 'other')),
      about_name TEXT,
      field TEXT,
      text TEXT,
      payload_json TEXT,
      state TEXT NOT NULL CHECK (state IN ('pending', 'accepted', 'dropped')),
      created_at TEXT NOT NULL,
      decided_at TEXT
    )`,
    CopyBrainProposalsV27Sql: `INSERT INTO brain_proposals_v27 (
      id, campaign_id, round_character_id, character_id, action, entry_id, kind, about_name,
      field, text, payload_json, state, created_at, decided_at
    )
    SELECT
      id, campaign_id, round_character_id, character_id, action, entry_id, kind, about_name,
      field, text, NULL, state, created_at, decided_at
    FROM brain_proposals`,
    RenameBrainProposalsV27Sql: 'ALTER TABLE brain_proposals_v27 RENAME TO brain_proposals',
    SelectCharacterTemplatesLorebookSql:
      'SELECT id, lorebook_entries_json, preset_relationships_json FROM character_templates',
    UpdateCharacterTemplateMigrationSql:
      'UPDATE character_templates SET lorebook_entries_json = ?, preset_relationships_json = ? WHERE id = ?',
    SelectBuilderDraftsSql: 'SELECT id, draft_json FROM campaign_builder_drafts',
    UpdateBuilderDraftJsonSql: 'UPDATE campaign_builder_drafts SET draft_json = ? WHERE id = ?',
    MarkEmptyCampaignsRestructuredSql: `UPDATE campaigns
      SET relationships_restructured_at = created_at
      WHERE relationships_restructured_at IS NULL
        AND NOT EXISTS (
          SELECT 1 FROM character_relationships
          WHERE character_relationships.campaign_id = campaigns.id
        )`,
    UpsertWorldStateCounterSql: `INSERT INTO world_state_counters (campaign_id, counter_kind, last_number)
      VALUES (?, ?, ?)
      ON CONFLICT(campaign_id, counter_kind)
      DO UPDATE SET last_number = MAX(world_state_counters.last_number, excluded.last_number)`,
    AmbienceCadenceColumn: 'ambience_cadence',
    StreetLifePoolsColumn: 'street_life_pools_json',
    ExplicitOpenCheckFragment: "'explicit_open'",
    DefaultDirectorInitiativeSql: "'balanced'",
    DefaultAmbienceCadenceSql: "'occasional'",
    DefaultStreetLifePoolsSql: "'[]'",
    SqlCommaSeparator: ', ',
    CreateCampaignsV31Sql: `CREATE TABLE campaigns_v31 (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL CHECK (length(trim(title)) > 0),
      premise TEXT NOT NULL DEFAULT '',
      secret_premise TEXT NOT NULL DEFAULT '',
      style_notes TEXT NOT NULL DEFAULT '',
      reply_length TEXT NOT NULL DEFAULT 'detailed',
      prose_pov TEXT NOT NULL DEFAULT 'third_person',
      prose_tense TEXT NOT NULL DEFAULT 'past',
      prose_sample TEXT NOT NULL DEFAULT '',
      content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit', 'explicit_open')),
      refusal_policy TEXT NOT NULL DEFAULT 'non_explicit_then_fallback' CHECK (refusal_policy IN ('non_explicit_then_fallback', 'fallback_then_non_explicit', 'non_explicit_only', 'fallback_only')),
      director_initiative TEXT NOT NULL DEFAULT 'balanced' CHECK (director_initiative IN ('wait_for_player', 'balanced', 'pull_the_plot')),
      player_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
      scene_state_json TEXT NOT NULL,
      encounter_public_odds INTEGER NOT NULL DEFAULT 8 CHECK (encounter_public_odds >= 0),
      encounter_private_odds INTEGER NOT NULL DEFAULT 30 CHECK (encounter_private_odds >= 0),
      scribe_interval INTEGER NOT NULL DEFAULT 1 CHECK (scribe_interval >= 0),
      brain_auto_apply INTEGER CHECK (brain_auto_apply IS NULL OR brain_auto_apply IN (0, 1)),
      campaign_type TEXT NOT NULL DEFAULT 'ensemble' CHECK (campaign_type IN ('ensemble', 'solo')),
      encounter_config_json TEXT NOT NULL DEFAULT '{}',
      time_roll_odds INTEGER NOT NULL DEFAULT 4 CHECK (time_roll_odds >= 0),
      models_json TEXT NOT NULL DEFAULT '{}',
      sampling_json TEXT NOT NULL DEFAULT '{}',
      visual_style_json TEXT NOT NULL DEFAULT '{}',
      world_state_migrated_at TEXT,
      world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0 CHECK (world_state_last_turn_seq >= 0),
      relationships_restructured_at TEXT,
      world_default TEXT,
      ambience_cadence TEXT NOT NULL DEFAULT 'occasional' CHECK (ambience_cadence IN ('off', 'occasional', 'steady')),
      street_life_pools_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    CampaignsV31InsertPrefixSql: `INSERT INTO campaigns_v31 (
      id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
      prose_sample, content_ceiling, refusal_policy, director_initiative, player_character_id,
      scene_state_json, encounter_public_odds, encounter_private_odds, scribe_interval,
      brain_auto_apply, campaign_type, encounter_config_json, time_roll_odds, models_json,
      sampling_json, visual_style_json, world_state_migrated_at, world_state_last_turn_seq,
      relationships_restructured_at, world_default, ambience_cadence, street_life_pools_json,
      created_at, updated_at
    )
    SELECT
      id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
      prose_sample, content_ceiling, refusal_policy, `,
    CampaignsV31SelectMiddleSql: `, player_character_id,
      scene_state_json, encounter_public_odds, encounter_private_odds, scribe_interval,
      brain_auto_apply, campaign_type, encounter_config_json, time_roll_odds, models_json,
      sampling_json, visual_style_json, world_state_migrated_at, world_state_last_turn_seq,
      relationships_restructured_at, world_default, `,
    CampaignsV31SelectSuffixSql: `, created_at, updated_at FROM campaigns`,
    DropOldCampaignsSql: 'DROP TABLE campaigns',
    RenameCampaignsV31Sql: 'ALTER TABLE campaigns_v31 RENAME TO campaigns',
    CreateCampaignsUpdatedAtIndexSql: 'CREATE INDEX IF NOT EXISTS idx_campaigns_updated_at ON campaigns (updated_at DESC, id DESC)',
    WorldDefaultExplicitColumn: 'world_default_explicit',
    ExplicitNsfwCheckFragment: "'explicit_nsfw'",
    DefaultWorldDefaultExplicitSql: '0',
    CreateCampaignsV32Sql: `CREATE TABLE campaigns_v32 (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL CHECK (length(trim(title)) > 0),
      premise TEXT NOT NULL DEFAULT '',
      secret_premise TEXT NOT NULL DEFAULT '',
      style_notes TEXT NOT NULL DEFAULT '',
      reply_length TEXT NOT NULL DEFAULT 'detailed',
      prose_pov TEXT NOT NULL DEFAULT 'third_person',
      prose_tense TEXT NOT NULL DEFAULT 'past',
      prose_sample TEXT NOT NULL DEFAULT '',
      content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit', 'explicit_open', 'explicit_nsfw')),
      refusal_policy TEXT NOT NULL DEFAULT 'non_explicit_then_fallback' CHECK (refusal_policy IN ('non_explicit_then_fallback', 'fallback_then_non_explicit', 'non_explicit_only', 'fallback_only')),
      director_initiative TEXT NOT NULL DEFAULT 'balanced' CHECK (director_initiative IN ('wait_for_player', 'balanced', 'pull_the_plot')),
      player_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
      scene_state_json TEXT NOT NULL,
      encounter_public_odds INTEGER NOT NULL DEFAULT 8 CHECK (encounter_public_odds >= 0),
      encounter_private_odds INTEGER NOT NULL DEFAULT 30 CHECK (encounter_private_odds >= 0),
      scribe_interval INTEGER NOT NULL DEFAULT 1 CHECK (scribe_interval >= 0),
      brain_auto_apply INTEGER CHECK (brain_auto_apply IS NULL OR brain_auto_apply IN (0, 1)),
      campaign_type TEXT NOT NULL DEFAULT 'ensemble' CHECK (campaign_type IN ('ensemble', 'solo')),
      encounter_config_json TEXT NOT NULL DEFAULT '{}',
      time_roll_odds INTEGER NOT NULL DEFAULT 4 CHECK (time_roll_odds >= 0),
      models_json TEXT NOT NULL DEFAULT '{}',
      sampling_json TEXT NOT NULL DEFAULT '{}',
      visual_style_json TEXT NOT NULL DEFAULT '{}',
      world_state_migrated_at TEXT,
      world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0 CHECK (world_state_last_turn_seq >= 0),
      relationships_restructured_at TEXT,
      world_default TEXT,
      world_default_explicit INTEGER NOT NULL DEFAULT 0 CHECK (world_default_explicit IN (0, 1)),
      ambience_cadence TEXT NOT NULL DEFAULT 'occasional' CHECK (ambience_cadence IN ('off', 'occasional', 'steady')),
      street_life_pools_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    CampaignsV32InsertPrefixSql: `INSERT INTO campaigns_v32 (
      id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
      prose_sample, content_ceiling, refusal_policy, director_initiative, player_character_id,
      scene_state_json, encounter_public_odds, encounter_private_odds, scribe_interval,
      brain_auto_apply, campaign_type, encounter_config_json, time_roll_odds, models_json,
      sampling_json, visual_style_json, world_state_migrated_at, world_state_last_turn_seq,
      relationships_restructured_at, world_default, world_default_explicit, ambience_cadence,
      street_life_pools_json, created_at, updated_at
    )
    SELECT
      id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
      prose_sample, content_ceiling, refusal_policy, director_initiative, player_character_id,
      scene_state_json, encounter_public_odds, encounter_private_odds, scribe_interval,
      brain_auto_apply, campaign_type, encounter_config_json, time_roll_odds, models_json,
      sampling_json, visual_style_json, world_state_migrated_at, world_state_last_turn_seq,
      relationships_restructured_at, world_default, `,
    CampaignsV32SelectSuffixSql: `, ambience_cadence, street_life_pools_json, created_at, updated_at FROM campaigns`,
    RenameCampaignsV32Sql: 'ALTER TABLE campaigns_v32 RENAME TO campaigns',
    WorldDirectionColumn: 'world_direction',
    ProseContentGuidanceColumn: 'prose_content_guidance',
    DirectorContentGuidanceColumn: 'director_content_guidance',
    AddWorldDirectionSql: "ALTER TABLE campaigns ADD COLUMN world_direction TEXT NOT NULL DEFAULT ''",
    AddProseContentGuidanceSql: 'ALTER TABLE campaigns ADD COLUMN prose_content_guidance TEXT',
    AddDirectorContentGuidanceSql: 'ALTER TABLE campaigns ADD COLUMN director_content_guidance TEXT',
    SelectAllCampaignStylesWithCustomizedSql: 'SELECT campaign_id, style, text, customized FROM campaign_scene_styles',
    UpdateCampaignStyleWithTimestampSql:
      'UPDATE campaign_scene_styles SET text = ?, customized = ?, updated_at = ? WHERE campaign_id = ? AND style = ?',
    V34AddedRuleIds: Object.freeze(['X2', 'X3']),
    V35AddedRuleIds: Object.freeze(['A1', 'A2', 'A3', 'P1', 'P2', 'K3', 'K4', 'V2', 'I3', 'I4']),
    V35CampaignColumns: Object.freeze([
      Object.freeze({
        name: 'style_anchor',
        sql: "ALTER TABLE campaigns ADD COLUMN style_anchor TEXT NOT NULL DEFAULT ''",
      }),
      Object.freeze({
        name: 'prose_density',
        sql: "ALTER TABLE campaigns ADD COLUMN prose_density TEXT NOT NULL DEFAULT 'unset' CHECK (prose_density IN ('unset', 'sparse', 'balanced', 'dense'))",
      }),
      Object.freeze({
        name: 'vocabulary_register',
        sql: "ALTER TABLE campaigns ADD COLUMN vocabulary_register TEXT NOT NULL DEFAULT 'unset' CHECK (vocabulary_register IN ('unset', 'plain', 'conversational', 'hardboiled', 'literary', 'ornate'))",
      }),
      Object.freeze({
        name: 'show_tell',
        sql: "ALTER TABLE campaigns ADD COLUMN show_tell TEXT NOT NULL DEFAULT 'unset' CHECK (show_tell IN ('unset', 'strict_show', 'balanced', 'direct_tell'))",
      }),
      Object.freeze({
        name: 'pov_tightness',
        sql: "ALTER TABLE campaigns ADD COLUMN pov_tightness TEXT NOT NULL DEFAULT 'unset' CHECK (pov_tightness IN ('unset', 'tight', 'balanced', 'loose'))",
      }),
      Object.freeze({
        name: 'genre_flavor',
        sql: "ALTER TABLE campaigns ADD COLUMN genre_flavor TEXT NOT NULL DEFAULT ''",
      }),
      Object.freeze({
        name: 'avoid_words',
        sql: "ALTER TABLE campaigns ADD COLUMN avoid_words TEXT NOT NULL DEFAULT ''",
      }),
      Object.freeze({
        name: 'session_focus',
        sql: "ALTER TABLE campaigns ADD COLUMN session_focus TEXT NOT NULL DEFAULT ''",
      }),
    ]),
    V35StyleColumns: Object.freeze([
      Object.freeze({
        name: 'prose_density',
        sql: "ALTER TABLE campaign_scene_styles ADD COLUMN prose_density TEXT NOT NULL DEFAULT 'inherit' CHECK (prose_density IN ('inherit', 'sparse', 'balanced', 'dense'))",
      }),
      Object.freeze({
        name: 'show_tell',
        sql: "ALTER TABLE campaign_scene_styles ADD COLUMN show_tell TEXT NOT NULL DEFAULT 'inherit' CHECK (show_tell IN ('inherit', 'strict_show', 'balanced', 'direct_tell'))",
      }),
      Object.freeze({
        name: 'prose_sample',
        sql: "ALTER TABLE campaign_scene_styles ADD COLUMN prose_sample TEXT NOT NULL DEFAULT ''",
      }),
    ]),
    SelectDistinctStyleCampaignIdsSql: 'SELECT DISTINCT campaign_id FROM campaign_scene_styles',
    InsertNoneStyleProfileIgnoreSql: `INSERT OR IGNORE INTO campaign_scene_styles (
      campaign_id, style, text, customized, prose_density, show_tell, prose_sample, created_at, updated_at
    ) VALUES (?, 'none', ?, 0, 'inherit', 'inherit', '', ?, ?)`,
    SelectCampaignRuleIdsSql: 'SELECT rule_id FROM campaign_rules WHERE campaign_id = ?',
    SelectMaxCampaignRulePositionSql:
      'SELECT COALESCE(MAX(position), 0) AS max_position FROM campaign_rules WHERE campaign_id = ?',
    InsertCampaignRuleIgnoreSql: `INSERT OR IGNORE INTO campaign_rules (
      id, campaign_id, rule_id, title, stages_json, style, text, enabled,
      text_customized, position, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
    Object.freeze({
      version: 17,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignSceneStylesTable, settings.CustomizedColumn)) {
          db.exec(settings.AddStyleCustomizedSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignRulesTable, settings.TextCustomizedColumn)) {
          db.exec(settings.AddRuleTextCustomizedSql);
        }

        const styleSettingRow = db.prepare(settings.SelectSettingSql).get(settings.SceneStylesKey);
        if (styleSettingRow !== undefined && typeof styleSettingRow.value_json === settings.StringType) {
          let parsedStyles = null;
          try {
            parsedStyles = JSON.parse(styleSettingRow.value_json);
          } catch {
            parsedStyles = null;
          }
          if (SchemaUpgrades.#isPlainObject(parsedStyles)) {
            const overridesOnly = {};
            for (const styleKey of SceneStyle.EditableValues) {
              if (!Object.hasOwn(parsedStyles, styleKey)) {
                continue;
              }
              const storedEntry = parsedStyles[styleKey];
              if (typeof storedEntry === settings.StringType) {
                if (!SceneStyle.isStockDefaultText(styleKey, storedEntry)) {
                  overridesOnly[styleKey] = storedEntry;
                }
              } else if (SchemaUpgrades.#isPlainObject(storedEntry)) {
                const resolvedProfile = CampaignProtocolCopy.styleProfilesFrom({ [styleKey]: storedEntry })[styleKey];
                if (!SceneStyleProfile.isDefaultProfile(styleKey, resolvedProfile)) {
                  overridesOnly[styleKey] = {
                    text: resolvedProfile.text,
                    proseDensity: resolvedProfile.proseDensity,
                    showTell: resolvedProfile.showTell,
                    proseSample: resolvedProfile.proseSample,
                  };
                }
              }
            }
            const nextJson = JSON.stringify(overridesOnly);
            if (nextJson !== styleSettingRow.value_json) {
              db.prepare(settings.UpdateSettingSql).run(nextJson, settings.SceneStylesKey);
            }
          }
        }

        const updateStyleStmt = db.prepare(settings.UpdateCampaignStyleMigrationSql);
        for (const styleRow of db.prepare(settings.SelectAllCampaignStylesSql).all()) {
          if (SceneStyle.isStockDefaultText(styleRow.style, styleRow.text)) {
            updateStyleStmt.run(
              SceneStyle.Defaults[styleRow.style],
              CampaignProtocolCopy.Settings.DisabledFlag,
              styleRow.campaign_id,
              styleRow.style,
            );
          } else {
            updateStyleStmt.run(
              styleRow.text,
              CampaignProtocolCopy.Settings.EnabledFlag,
              styleRow.campaign_id,
              styleRow.style,
            );
          }
        }

        const ruleDefaults = new RuleDefaults();
        const updateRuleStmt = db.prepare(settings.UpdateCampaignRuleMigrationSql);
        for (const ruleRow of db.prepare(settings.SelectAllCampaignRulesSql).all()) {
          const currentRule = ruleDefaults.byId(ruleRow.rule_id);
          if (currentRule !== null && ruleDefaults.isStockDefaultText(ruleRow.rule_id, ruleRow.text)) {
            updateRuleStmt.run(
              currentRule.text,
              CampaignProtocolCopy.Settings.DisabledFlag,
              ruleRow.id,
            );
          } else {
            updateRuleStmt.run(
              ruleRow.text,
              CampaignProtocolCopy.Settings.EnabledFlag,
              ruleRow.id,
            );
          }
        }
      },
    }),
    Object.freeze({
      version: 18,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.BrainAutoApplyColumn)) {
          db.exec(settings.AddBrainAutoApplySql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.BrainSummariesTable, settings.SceneNumberColumn)) {
          db.exec(settings.AddBrainSummarySceneNumberSql);
        }
      },
    }),
    Object.freeze({
      version: 19,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasColumn(db, settings.GlossaryEntriesTable, settings.DeepNotesColumn)) {
          db.exec(settings.CreateGlossaryEntriesNewSql);
          db.exec(settings.CopyGlossaryEntriesToNewSql);
          db.exec(settings.DropOldGlossaryEntriesSql);
          db.exec(settings.RenameNewGlossaryEntriesSql);
          db.exec(settings.CreateGlossaryCampaignPosIndexSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.CharactersTable, settings.KnowledgeDomainsColumn)) {
          db.exec(settings.AddCharacterKnowledgeDomainsSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.CharacterTemplatesTable, settings.KnowledgeDomainsColumn)) {
          db.exec(settings.AddCharacterTemplateKnowledgeDomainsSql);
        }
        if (!SchemaUpgrades.hasColumn(db, settings.EncounterNpcsTable, settings.KnowledgeDomainsColumn)) {
          db.exec(settings.AddEncounterNpcKnowledgeDomainsSql);
        }
      },
    }),
    Object.freeze({
      version: 20,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (
          !SchemaUpgrades.hasTable(db, settings.ScribeBooksTable) ||
          !SchemaUpgrades.hasTable(db, settings.CharactersTable)
        ) {
          return;
        }
        const selectTurnsStmt = db.prepare(settings.SelectCampaignTurnOrderSql);
        const selectCardsStmt = db.prepare(settings.SelectCampaignCharacterCardsSql);
        const updateBookStmt = db.prepare(settings.UpdateScribeBookJsonSql);
        const books = db.prepare(settings.SelectScribeBooksSql).all();

        for (const bookRow of books) {
          if (typeof bookRow.book_json !== settings.StringType) {
            continue;
          }
          let log = null;
          try {
            log = JSON.parse(bookRow.book_json);
          } catch {
            continue;
          }
          if (
            !SchemaUpgrades.#isPlainObject(log) ||
            !Array.isArray(log.entries) ||
            !Number.isInteger(log.revision)
          ) {
            continue;
          }
          const turnRows = selectTurnsStmt.all(bookRow.campaign_id);
          const order = turnRows.map((turnRow) => ({ id: turnRow.id, position: Number(turnRow.seq) }));
          let state = ScribeReplay.run(log, order);
          let bookChanged = false;

          for (const characterRow of selectCardsStmt.all(bookRow.campaign_id)) {
            if (typeof characterRow.card_json !== settings.StringType) {
              continue;
            }
            let parsedCard = null;
            try {
              parsedCard = JSON.parse(characterRow.card_json);
            } catch {
              continue;
            }
            if (
              !SchemaUpgrades.#isPlainObject(parsedCard) ||
              !SchemaUpgrades.#isPlainObject(parsedCard.filedFactIds)
            ) {
              continue;
            }
            const rawFeatureFactId = parsedCard.filedFactIds[CharacterCard.Field.Features];
            if (typeof rawFeatureFactId !== settings.StringType || rawFeatureFactId.trim().length === settings.Zero) {
              continue;
            }
            const featureFactId = rawFeatureFactId.trim();
            const featureFact = state.facts.find((fact) => fact.id === featureFactId);
            if (
              featureFact === undefined ||
              !ScribeReplay.live(featureFact) ||
              featureFact.position !== CardFiling.CardPosition ||
              featureFact.origin !== ScribeLogCore.Origin.Operator ||
              featureFact.category !== ScribeCategory.Names.Feature ||
              featureFact.hidden !== true ||
              featureFact.widened === ScribeLogCore.Settings.Everyone
            ) {
              continue;
            }
            ScribeLogCore.rule(log, state, {
              type: ScribeLogCore.Ruling.Widen,
              fact: featureFact.id,
              to: ScribeLogCore.Settings.Everyone,
              exact: true,
            });
            state = ScribeReplay.run(log, order);
            bookChanged = true;
          }

          if (bookChanged) {
            updateBookStmt.run(JSON.stringify(log), bookRow.campaign_id);
          }
        }
      },
    }),
    Object.freeze({
      version: 21,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        db.exec(settings.CreateGlossaryEntryKnowersTableSql);
        db.exec(settings.CreateGlossaryEntryKnowersIndexSql);
        db.exec(settings.CreateHiddenFeatureKnowersTableSql);
        db.exec(settings.CreateHiddenFeatureKnowersIndexSql);

        const characterIdsByCampaign = new Map();
        if (SchemaUpgrades.hasTable(db, settings.CharactersTable)) {
          for (const characterRow of db.prepare(settings.SelectAllCharactersCampaignSql).all()) {
            let campaignCharacters = characterIdsByCampaign.get(characterRow.campaign_id);
            if (campaignCharacters === undefined) {
              campaignCharacters = new Set();
              characterIdsByCampaign.set(characterRow.campaign_id, campaignCharacters);
            }
            campaignCharacters.add(characterRow.id);
          }
        }

        if (
          SchemaUpgrades.hasTable(db, settings.GlossaryEntriesTable) &&
          SchemaUpgrades.hasColumn(db, settings.GlossaryEntriesTable, settings.KnownByColumn)
        ) {
          const insertGlossaryKnowerStmt = db.prepare(settings.InsertGlossaryKnowerSql);
          for (const glossaryRow of db.prepare(settings.SelectGlossaryKnownBySql).all()) {
            if (typeof glossaryRow.known_by_json !== settings.StringType) {
              continue;
            }
            let parsedKnownBy = null;
            try {
              parsedKnownBy = JSON.parse(glossaryRow.known_by_json);
            } catch {
              continue;
            }
            if (!Array.isArray(parsedKnownBy)) {
              continue;
            }
            const campaignCharacters = characterIdsByCampaign.get(glossaryRow.campaign_id);
            if (campaignCharacters === undefined) {
              continue;
            }
            for (const rawKnowerId of parsedKnownBy) {
              if (typeof rawKnowerId !== settings.StringType) {
                continue;
              }
              const trimmedKnowerId = rawKnowerId.trim();
              if (trimmedKnowerId.length > settings.Zero && campaignCharacters.has(trimmedKnowerId)) {
                insertGlossaryKnowerStmt.run(glossaryRow.id, trimmedKnowerId);
              }
            }
          }
          db.exec(settings.CreateGlossaryEntriesV21Sql);
          db.exec(settings.CopyGlossaryEntriesV21Sql);
          db.exec(settings.DropOldGlossaryEntriesSql);
          db.exec(settings.RenameGlossaryEntriesV21Sql);
          db.exec(settings.CreateGlossaryCampaignPosIndexSql);
        }

        if (SchemaUpgrades.hasTable(db, settings.CharactersTable)) {
          const insertHiddenKnowerStmt = db.prepare(settings.InsertHiddenFeatureKnowerSql);
          const updateCharacterCardStmt = db.prepare(settings.UpdateCharacterCardJsonSql);
          const hiddenKnownByKey = CharacterCard.SpecialField.HiddenFeaturesKnownBy;
          for (const characterRow of db.prepare(settings.SelectAllCharacterCardsSql).all()) {
            if (typeof characterRow.card_json !== settings.StringType) {
              continue;
            }
            let parsedCard = null;
            try {
              parsedCard = JSON.parse(characterRow.card_json);
            } catch {
              continue;
            }
            if (!SchemaUpgrades.#isPlainObject(parsedCard)) {
              continue;
            }
            const rawKnownBy = parsedCard[hiddenKnownByKey];
            if (Array.isArray(rawKnownBy)) {
              const campaignCharacters = characterIdsByCampaign.get(characterRow.campaign_id);
              if (campaignCharacters !== undefined) {
                for (const rawKnowerId of rawKnownBy) {
                  if (typeof rawKnowerId !== settings.StringType) {
                    continue;
                  }
                  const trimmedKnowerId = rawKnowerId.trim();
                  if (
                    trimmedKnowerId.length > settings.Zero &&
                    trimmedKnowerId !== characterRow.id &&
                    campaignCharacters.has(trimmedKnowerId)
                  ) {
                    insertHiddenKnowerStmt.run(characterRow.id, trimmedKnowerId);
                  }
                }
              }
            }
            if (Object.hasOwn(parsedCard, hiddenKnownByKey)) {
              delete parsedCard[hiddenKnownByKey];
              updateCharacterCardStmt.run(JSON.stringify(parsedCard), characterRow.id);
            }
          }
        }

        const isAlreadyV27Proposals =
          SchemaUpgrades.hasTable(db, settings.BrainProposalsTable) &&
          SchemaUpgrades.hasColumn(db, settings.BrainProposalsTable, settings.PayloadJsonColumn);
        if (!isAlreadyV27Proposals && SchemaUpgrades.hasTable(db, settings.CardEntriesTable)) {
          db.exec(settings.CreateCardEntriesV21Sql);
          db.exec(settings.CopyCardEntriesV21Sql);
          db.exec(settings.DropOldCardEntriesSql);
          db.exec(settings.RenameCardEntriesV21Sql);
          db.exec(settings.CreateCardEntriesIndexSql);
        }

        if (!isAlreadyV27Proposals && SchemaUpgrades.hasTable(db, settings.BrainProposalsTable)) {
          db.exec(settings.CreateBrainProposalsV21Sql);
          db.exec(settings.CopyBrainProposalsV21Sql);
          db.exec(settings.DropOldBrainProposalsSql);
          db.exec(settings.RenameBrainProposalsV21Sql);
          db.exec(settings.CreateBrainProposalsIndexSql);
        }
      },
    }),
    Object.freeze({
      version: 22,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (
          SchemaUpgrades.hasTable(db, settings.CampaignsTable) &&
          !SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.VisualStyleColumn)
        ) {
          db.exec(settings.AddVisualStyleJsonSql);
        }
        db.exec(settings.CreateSceneImagesTableSql);
        db.exec(settings.CreateSceneImagesCampaignTurnIndexSql);
        db.exec(settings.CreateSceneImagesCampaignSceneIndexSql);
      },
    }),
    Object.freeze({
      version: 23,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (SchemaUpgrades.hasTable(db, settings.TurnsTable)) {
          if (!SchemaUpgrades.hasColumn(db, settings.TurnsTable, settings.FlashbackIdColumn)) {
            db.exec(settings.AddTurnsFlashbackIdSql);
          }
          if (!SchemaUpgrades.hasColumn(db, settings.TurnsTable, settings.FlashbackModeColumn)) {
            db.exec(settings.AddTurnsFlashbackModeSql);
          }
          db.exec(settings.CreateTurnsCampaignFlashbackIndexSql);
        }
      },
    }),
    Object.freeze({
      version: 24,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        db.exec(settings.CreateCampaignItemsTableSql);
        db.exec(settings.CreateCampaignItemsStatusIndexSql);
        db.exec(settings.CreateCampaignItemsHolderIndexSql);
        db.exec(settings.CreateCampaignItemKnowersTableSql);
        db.exec(settings.CreateCharacterRelationshipsTableSql);
        db.exec(settings.CreateCharacterRelationshipsIndexSql);
        db.exec(settings.CreateCharacterRelationshipKnowersTableSql);
        db.exec(settings.CreateCharacterPactsTableSql);
        db.exec(settings.CreateCharacterPactsIndexSql);
        db.exec(settings.CreateCharacterPactKnowersTableSql);
        db.exec(settings.CreateWorldStateCountersTableSql);

        if (
          SchemaUpgrades.hasTable(db, settings.TurnsTable) &&
          !SchemaUpgrades.hasColumn(db, settings.TurnsTable, settings.WorldStateBeforeColumn)
        ) {
          db.exec(settings.AddTurnsWorldStateBeforeSql);
        }
        if (
          SchemaUpgrades.hasTable(db, settings.CampaignsTable) &&
          !SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.WorldStateMigratedAtColumn)
        ) {
          db.exec(settings.AddCampaignWorldStateMigratedAtSql);
        }
        if (SchemaUpgrades.hasTable(db, settings.FindingsTable)) {
          if (!SchemaUpgrades.hasColumn(db, settings.FindingsTable, settings.SpeakerKindColumn)) {
            db.exec(settings.AddFindingsSpeakerKindSql);
          }
          if (!SchemaUpgrades.hasColumn(db, settings.FindingsTable, settings.SpeakerRefColumn)) {
            db.exec(settings.AddFindingsSpeakerRefSql);
          }
          if (!SchemaUpgrades.hasColumn(db, settings.FindingsTable, settings.SpeakerLabelColumn)) {
            db.exec(settings.AddFindingsSpeakerLabelSql);
          }
        }

        if (!SchemaUpgrades.hasTable(db, settings.CampaignsTable)) {
          return;
        }
        const hasScribeBooks = SchemaUpgrades.hasTable(db, settings.ScribeBooksTable);
        const hasTurns = SchemaUpgrades.hasTable(db, settings.TurnsTable);
        const selectBookStmt = hasScribeBooks ? db.prepare(settings.SelectScribeBookByCampaignSql) : null;
        const selectTurnsStmt = hasTurns ? db.prepare(settings.SelectCampaignTurnOrderSql) : null;
        const updateMigratedStmt = db.prepare(settings.UpdateCampaignMigratedAtSql);

        for (const campaignRow of db.prepare(settings.SelectCampaignMigrationRowsSql).all()) {
          if (campaignRow.world_state_migrated_at !== null) {
            continue;
          }
          let hasLegacyFacts = false;
          if (selectBookStmt !== null) {
            const bookRow = selectBookStmt.get(campaignRow.id);
            if (bookRow !== undefined && typeof bookRow.book_json === settings.StringType) {
              let parsedLog = null;
              try {
                parsedLog = JSON.parse(bookRow.book_json);
              } catch {
                parsedLog = null;
              }
              if (
                SchemaUpgrades.#isPlainObject(parsedLog) &&
                Array.isArray(parsedLog.entries) &&
                Number.isInteger(parsedLog.revision)
              ) {
                const turnRows = selectTurnsStmt === null ? [] : selectTurnsStmt.all(campaignRow.id);
                const order = turnRows.map((turnRow) => ({ id: turnRow.id, position: Number(turnRow.seq) }));
                const state = ScribeReplay.run(parsedLog, order);
                hasLegacyFacts = state.facts.some((fact) => {
                  const isLegacyCategory =
                    fact.category === settings.BelongingCategory ||
                    fact.category === ScribeCategory.Settings.RelationCategory;
                  const isActiveOrDisputed =
                    fact.status === ScribeReplay.Status.InForce ||
                    fact.status === ScribeReplay.Status.Disputed;
                  return isLegacyCategory && isActiveOrDisputed;
                });
              }
            }
          }
          if (!hasLegacyFacts) {
            updateMigratedStmt.run(campaignRow.created_at, campaignRow.id);
          }
        }
      },
    }),
    Object.freeze({
      version: 25,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasTable(db, settings.CampaignsTable)) {
          return;
        }
        if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.WorldStateLastTurnSeqColumn)) {
          db.exec(settings.AddCampaignWorldStateLastTurnSeqSql);
          if (SchemaUpgrades.hasTable(db, settings.ScribeBooksTable)) {
            db.exec(settings.BackfillCampaignWorldStateLastTurnSeqSql);
          }
        }
      },
    }),
    Object.freeze({
      version: 26,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasTable(db, settings.FindingsTable)) {
          return;
        }
        db.exec(settings.CreateFindingsV26Sql);
        db.exec(settings.CopyFindingsV26Sql);
        db.exec(settings.DropOldFindingsSql);
        db.exec(settings.RenameFindingsV26Sql);
        db.exec(settings.CreateFindingsStatusIndexSql);
        db.exec(settings.CreateFindingsCreatedIndexSql);
      },
    }),
    Object.freeze({
      version: 27,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (SchemaUpgrades.hasTable(db, settings.CharacterRelationshipsTable)) {
          if (SchemaUpgrades.hasColumn(db, settings.CharacterRelationshipsTable, settings.StanceColumn)) {
            db.exec(settings.CreateCharacterRelationshipsV27Sql);
            db.exec(settings.CopyCharacterRelationshipsV27Sql);
            db.exec(settings.DropOldCharacterRelationshipsSql);
            db.exec(settings.RenameCharacterRelationshipsV27Sql);
            db.exec(settings.CreateCharacterRelationshipsIndexSql);
          }
          db.exec(settings.CreateCharacterRelationshipsFromIndexSql);
        }

        db.exec(settings.CreateRelationshipFacetsTableSql);
        db.exec(settings.CreateRelationshipFacetsIndexSql);
        db.exec(settings.CreateRelationshipFacetKnowersTableSql);
        db.exec(settings.CreateRelationshipMilestonesTableSql);
        db.exec(settings.CreateRelationshipMilestonesIndexSql);
        db.exec(settings.CreateRelationshipMilestoneKnowersTableSql);

        if (
          SchemaUpgrades.hasTable(db, settings.CampaignsTable) &&
          !SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.RelationshipsRestructuredAtColumn)
        ) {
          db.exec(settings.AddCampaignRelationshipsRestructuredAtSql);
        }
        if (
          SchemaUpgrades.hasTable(db, settings.CharacterTemplatesTable) &&
          !SchemaUpgrades.hasColumn(db, settings.CharacterTemplatesTable, settings.PresetRelationshipsJsonColumn)
        ) {
          db.exec(settings.AddCharacterTemplatePresetRelationshipsSql);
        }

        if (SchemaUpgrades.hasTable(db, settings.WorldStateCountersTable)) {
          const counterTableRow = db.prepare(settings.SelectTableSql).get(settings.WorldStateCountersTable);
          const counterSql = typeof counterTableRow?.sql === settings.StringType ? counterTableRow.sql : settings.EmptyText;
          if (!counterSql.includes(settings.RelationshipMilestoneCounterKind)) {
            db.exec(settings.CreateWorldStateCountersV27Sql);
            db.exec(settings.CopyWorldStateCountersV27Sql);
            db.exec(settings.DropOldWorldStateCountersSql);
            db.exec(settings.RenameWorldStateCountersV27Sql);
          }
        }

        const hasCardEntries = SchemaUpgrades.hasTable(db, settings.CardEntriesTable);
        const hasCharacterRelationships = SchemaUpgrades.hasTable(db, settings.CharacterRelationshipsTable);
        const hasCharacters = SchemaUpgrades.hasTable(db, settings.CharactersTable);
        const migratedCampaignIds = new Set();

        if (hasCardEntries && hasCharacterRelationships && hasCharacters) {
          const legacyEntries = db.prepare(settings.SelectRelationshipCardEntriesSql).all();
          if (legacyEntries.length > settings.Zero) {
            const entriesByCampaign = new Map();
            for (const entryRow of legacyEntries) {
              let campaignList = entriesByCampaign.get(entryRow.campaign_id);
              if (campaignList === undefined) {
                campaignList = [];
                entriesByCampaign.set(entryRow.campaign_id, campaignList);
              }
              campaignList.push(entryRow);
            }

            const hasEncounterNpcs = SchemaUpgrades.hasTable(db, settings.EncounterNpcsTable);
            const hasScribeBooks = SchemaUpgrades.hasTable(db, settings.ScribeBooksTable);
            const hasTurns = SchemaUpgrades.hasTable(db, settings.TurnsTable);
            const hasCounters = SchemaUpgrades.hasTable(db, settings.WorldStateCountersTable);
            const selectCharsStmt = db.prepare(settings.SelectCampaignCharactersForResolveSql);
            const selectNpcsStmt = hasEncounterNpcs ? db.prepare(settings.SelectEncounterNpcsSql) : null;
            const selectBookStmt = hasScribeBooks ? db.prepare(settings.SelectScribeBookByCampaignSql) : null;
            const selectTurnsStmt = hasTurns ? db.prepare(settings.SelectCampaignTurnOrderSql) : null;
            const selectMaxRelStmt = db.prepare(settings.SelectMaxRelationshipCodeSql);
            const selectMaxMilestoneStmt = db.prepare(settings.SelectMaxMilestoneCodeSql);
            const selectCounterStmt = hasCounters ? db.prepare(settings.SelectCounterNumberSql) : null;
            const selectExistingRelStmt = db.prepare(settings.SelectExistingRelationshipByPairSql);
            const insertRelStmt = db.prepare(settings.InsertMigratedRelationshipSql);
            const updateRelStmt = db.prepare(settings.UpdateMigratedRelationshipSql);
            const insertRelKnowerStmt = db.prepare(settings.InsertRelationshipKnowerSql);
            const insertMilestoneStmt = db.prepare(settings.InsertMigratedMilestoneSql);
            const insertMilestoneKnowerStmt = db.prepare(settings.InsertMilestoneKnowerSql);

            for (const [campaignId, campaignEntries] of entriesByCampaign.entries()) {
              const charRows = selectCharsStmt.all(campaignId);
              const charactersById = new Map();
              const resolvedCharacters = [];
              for (const charRow of charRows) {
                let parsedAliases = [];
                if (typeof charRow.aliases_json === settings.StringType) {
                  try {
                    const candidateAliases = JSON.parse(charRow.aliases_json);
                    if (Array.isArray(candidateAliases)) {
                      parsedAliases = candidateAliases;
                    }
                  } catch {
                    parsedAliases = [];
                  }
                }
                const characterRecord = {
                  id: charRow.id,
                  name: charRow.name,
                  slug: charRow.slug,
                  aliases: parsedAliases,
                };
                charactersById.set(charRow.id, characterRecord);
                resolvedCharacters.push(characterRecord);
              }
              const encounterNpcs = selectNpcsStmt === null ? [] : selectNpcsStmt.all(campaignId);
              let subjects = [];
              if (selectBookStmt !== null) {
                const bookRow = selectBookStmt.get(campaignId);
                if (bookRow !== undefined && typeof bookRow.book_json === settings.StringType) {
                  let parsedLog = null;
                  try {
                    parsedLog = JSON.parse(bookRow.book_json);
                  } catch {
                    parsedLog = null;
                  }
                  if (
                    SchemaUpgrades.#isPlainObject(parsedLog) &&
                    Array.isArray(parsedLog.entries) &&
                    Number.isInteger(parsedLog.revision)
                  ) {
                    const turnRows = selectTurnsStmt === null ? [] : selectTurnsStmt.all(campaignId);
                    const order = turnRows.map((turnRow) => ({ id: turnRow.id, position: Number(turnRow.seq) }));
                    const replayState = ScribeReplay.run(parsedLog, order);
                    subjects = Array.isArray(replayState.subjects) ? replayState.subjects : [];
                  }
                }
              }
              const entityContext = {
                characters: resolvedCharacters,
                encounterNpcs,
                subjects,
              };

              let maxRelNum = Number(selectMaxRelStmt.get(campaignId)?.max_num ?? settings.Zero);
              let maxMilestoneNum = Number(selectMaxMilestoneStmt.get(campaignId)?.max_num ?? settings.Zero);
              if (selectCounterStmt !== null) {
                const relCounter = selectCounterStmt.get(campaignId, settings.RelationshipCounterKind);
                if (relCounter !== undefined) {
                  maxRelNum = Math.max(maxRelNum, Number(relCounter.last_number));
                }
                const milestoneCounter = selectCounterStmt.get(campaignId, settings.RelationshipMilestoneCounterKind);
                if (milestoneCounter !== undefined) {
                  maxMilestoneNum = Math.max(maxMilestoneNum, Number(milestoneCounter.last_number));
                }
              }

              const pairGroups = new Map();
              for (const entryRow of campaignEntries) {
                const fromCharacter = charactersById.get(entryRow.character_id);
                if (fromCharacter === undefined) {
                  continue;
                }
                let targetRef = null;
                if (
                  typeof entryRow.about_character_id === settings.StringType &&
                  charactersById.has(entryRow.about_character_id)
                ) {
                  const toCharacter = charactersById.get(entryRow.about_character_id);
                  targetRef = {
                    kind: EntityRefKind.Character,
                    ref: toCharacter.id,
                    label: toCharacter.name,
                  };
                } else if (typeof entryRow.about_name === settings.StringType && entryRow.about_name.trim().length > settings.Zero) {
                  targetRef = WorldStateEntityResolver.resolveEntity(entryRow.about_name, entityContext);
                }
                if (targetRef === null) {
                  continue;
                }
                const groupKey = `${fromCharacter.id}${settings.GroupKeySeparator}${targetRef.kind}${settings.GroupKeySeparator}${targetRef.ref}`;
                let group = pairGroups.get(groupKey);
                if (group === undefined) {
                  group = {
                    from: {
                      kind: EntityRefKind.Character,
                      ref: fromCharacter.id,
                      label: fromCharacter.name,
                    },
                    to: targetRef,
                    entries: [],
                  };
                  pairGroups.set(groupKey, group);
                }
                group.entries.push(entryRow);
              }

              for (const group of pairGroups.values()) {
                const chain = group.entries;
                const earliest = chain[settings.Zero];
                const currentEntries = chain.filter((item) => item.state === EntryState.Current);
                const latestCurrent = currentEntries.length > settings.Zero
                  ? currentEntries[currentEntries.length - settings.One]
                  : null;
                const anyCurrentNeedsReview = currentEntries.some(
                  (item) => Number(item.needs_review) === settings.One,
                );
                const usedEntryIds = new Set();
                const displacedMilestones = [];
                const existingRoot = selectExistingRelStmt.get(
                  campaignId,
                  group.from.kind,
                  group.from.ref,
                  group.to.kind,
                  group.to.ref,
                );
                let relationshipId;

                if (existingRoot === undefined) {
                  relationshipId = randomUUID();
                  maxRelNum += settings.One;
                  const relCode = `${settings.RelationshipCodePrefix}${maxRelNum}`;
                  const bondText = earliest.text.trim();
                  usedEntryIds.add(earliest.id);
                  const pinnedFlag = earliest.author === EntryAuthor.Operator ? settings.One : settings.ZeroFlag;
                  let temperatureText = settings.EmptyText;
                  if (chain.length > settings.One && latestCurrent !== null && latestCurrent.id !== earliest.id) {
                    const candidateTemp = latestCurrent.text.trim();
                    if (candidateTemp !== bondText) {
                      temperatureText = candidateTemp;
                    }
                    usedEntryIds.add(latestCurrent.id);
                  }
                  const updatedAt = latestCurrent !== null
                    ? latestCurrent.updated_at
                    : chain[chain.length - settings.One].updated_at;
                  insertRelStmt.run(
                    relationshipId,
                    campaignId,
                    relCode,
                    group.from.kind,
                    group.from.ref,
                    group.from.label,
                    group.to.kind,
                    group.to.ref,
                    group.to.label,
                    bondText,
                    temperatureText,
                    WorldStateVisibility.Hidden,
                    pinnedFlag,
                    anyCurrentNeedsReview ? settings.One : settings.ZeroFlag,
                    earliest.created_at,
                    updatedAt,
                  );
                  insertRelKnowerStmt.run(
                    relationshipId,
                    group.from.kind,
                    group.from.ref,
                    group.from.label,
                  );
                } else {
                  relationshipId = existingRoot.id;
                  let bondText = existingRoot.bond;
                  let temperatureText = existingRoot.temperature;
                  let pinnedFlag = Number(existingRoot.pinned);
                  const needsReviewFlag =
                    Number(existingRoot.needs_review) === settings.One || anyCurrentNeedsReview
                      ? settings.One
                      : settings.ZeroFlag;

                  if (earliest.author === EntryAuthor.Operator) {
                    const operatorBaseline = earliest.text.trim();
                    const previousBond = bondText.trim();
                    if (previousBond.length > settings.Zero && previousBond !== operatorBaseline) {
                      displacedMilestones.push({
                        summary: previousBond,
                        weight: RelationshipMilestoneWeight.Notable,
                        pinned: settings.ZeroFlag,
                        createdAt: existingRoot.created_at,
                        updatedAt: existingRoot.updated_at,
                      });
                    }
                    bondText = operatorBaseline;
                    pinnedFlag = settings.One;
                    usedEntryIds.add(earliest.id);
                  }

                  if (latestCurrent !== null && !usedEntryIds.has(latestCurrent.id)) {
                    const candidateTemp = latestCurrent.text.trim();
                    if (candidateTemp !== bondText.trim()) {
                      temperatureText = candidateTemp;
                    }
                    usedEntryIds.add(latestCurrent.id);
                  }

                  const updatedAt = latestCurrent !== null ? latestCurrent.updated_at : existingRoot.updated_at;
                  updateRelStmt.run(
                    bondText,
                    temperatureText,
                    pinnedFlag,
                    needsReviewFlag,
                    updatedAt,
                    relationshipId,
                  );
                }

                for (const displaced of displacedMilestones) {
                  maxMilestoneNum += settings.One;
                  const milestoneId = randomUUID();
                  insertMilestoneStmt.run(
                    milestoneId,
                    campaignId,
                    relationshipId,
                    `${settings.RelationshipMilestoneCodePrefix}${maxMilestoneNum}`,
                    displaced.summary,
                    displaced.weight,
                    WorldStateVisibility.Hidden,
                    displaced.pinned,
                    displaced.createdAt,
                    displaced.updatedAt,
                  );
                  insertMilestoneKnowerStmt.run(
                    milestoneId,
                    group.from.kind,
                    group.from.ref,
                    group.from.label,
                  );
                }

                for (const entryRow of chain) {
                  if (usedEntryIds.has(entryRow.id)) {
                    continue;
                  }
                  const summaryText = entryRow.text.trim();
                  if (summaryText.length === settings.Zero) {
                    continue;
                  }
                  maxMilestoneNum += settings.One;
                  const milestoneId = randomUUID();
                  const isOperator = entryRow.author === EntryAuthor.Operator;
                  insertMilestoneStmt.run(
                    milestoneId,
                    campaignId,
                    relationshipId,
                    `${settings.RelationshipMilestoneCodePrefix}${maxMilestoneNum}`,
                    summaryText,
                    isOperator ? RelationshipMilestoneWeight.Core : RelationshipMilestoneWeight.Notable,
                    WorldStateVisibility.Hidden,
                    isOperator ? settings.One : settings.ZeroFlag,
                    entryRow.created_at,
                    entryRow.created_at,
                  );
                  insertMilestoneKnowerStmt.run(
                    milestoneId,
                    group.from.kind,
                    group.from.ref,
                    group.from.label,
                  );
                }
              }

              migratedCampaignIds.add(campaignId);
            }
          }
        }

        if (
          migratedCampaignIds.size > settings.Zero &&
          SchemaUpgrades.hasTable(db, settings.TurnsTable) &&
          SchemaUpgrades.hasColumn(db, settings.TurnsTable, settings.WorldStateBeforeColumn)
        ) {
          const clearSnapshotsStmt = db.prepare(settings.ClearCampaignTurnWorldSnapshotsSql);
          for (const campaignId of migratedCampaignIds) {
            clearSnapshotsStmt.run(campaignId);
          }
        }

        const hasBrainProposals = SchemaUpgrades.hasTable(db, settings.BrainProposalsTable);
        const needsBrainProposalsRebuild =
          hasBrainProposals &&
          !SchemaUpgrades.hasColumn(db, settings.BrainProposalsTable, settings.PayloadJsonColumn);
        let needsCardEntriesRebuild = false;
        if (hasCardEntries) {
          const cardTableRow = db.prepare(settings.SelectTableSql).get(settings.CardEntriesTable);
          const cardTableSql = typeof cardTableRow?.sql === settings.StringType ? cardTableRow.sql : settings.EmptyText;
          needsCardEntriesRebuild = cardTableSql.includes(settings.QuotedRelationshipLiteral);
        }

        if (needsBrainProposalsRebuild) {
          if (hasCardEntries) {
            db.exec(settings.DeleteLegacyRelationshipProposalsWithEntriesSql);
          } else {
            db.exec(settings.DeleteLegacyRelationshipProposalsOnlySql);
          }
        }
        if (needsCardEntriesRebuild) {
          db.exec(settings.ClearReplacesRelationshipEntriesSql);
          db.exec(settings.DeleteRelationshipCardEntriesSql);
          db.exec(settings.CreateCardEntriesV27Sql);
          db.exec(settings.CopyCardEntriesV27Sql);
          db.exec(settings.DropOldCardEntriesSql);
          db.exec(settings.RenameCardEntriesV27Sql);
          db.exec(settings.CreateCardEntriesIndexSql);
        }
        if (needsBrainProposalsRebuild) {
          db.exec(settings.CreateBrainProposalsV27Sql);
          db.exec(settings.CopyBrainProposalsV27Sql);
          db.exec(settings.DropOldBrainProposalsSql);
          db.exec(settings.RenameBrainProposalsV27Sql);
          db.exec(settings.CreateBrainProposalsIndexSql);
        }

        if (SchemaUpgrades.hasTable(db, settings.CharacterTemplatesTable)) {
          const updateTemplateStmt = db.prepare(settings.UpdateCharacterTemplateMigrationSql);
          for (const templateRow of db.prepare(settings.SelectCharacterTemplatesLorebookSql).all()) {
            let lorebookEntries = [];
            let presetRelationships = [];
            try {
              const parsedLore = JSON.parse(templateRow.lorebook_entries_json);
              if (Array.isArray(parsedLore)) {
                lorebookEntries = parsedLore;
              }
            } catch {
              continue;
            }
            try {
              const parsedPresets = JSON.parse(templateRow.preset_relationships_json);
              if (Array.isArray(parsedPresets)) {
                presetRelationships = parsedPresets;
              }
            } catch {
              presetRelationships = [];
            }
            const splitResult = SchemaUpgrades.#splitLegacyRelationshipLorebook(lorebookEntries, presetRelationships);
            if (splitResult.converted) {
              updateTemplateStmt.run(
                JSON.stringify(splitResult.remainingLorebook),
                JSON.stringify(splitResult.presetRelationships),
                templateRow.id,
              );
            }
          }
        }

        if (SchemaUpgrades.hasTable(db, settings.CampaignBuilderDraftsTable)) {
          const updateDraftStmt = db.prepare(settings.UpdateBuilderDraftJsonSql);
          for (const draftRow of db.prepare(settings.SelectBuilderDraftsSql).all()) {
            if (typeof draftRow.draft_json !== settings.StringType) {
              continue;
            }
            let parsedDraft = null;
            try {
              parsedDraft = JSON.parse(draftRow.draft_json);
            } catch {
              continue;
            }
            if (!SchemaUpgrades.#isPlainObject(parsedDraft) || !Array.isArray(parsedDraft.cast)) {
              continue;
            }
            let draftChanged = false;
            for (const member of parsedDraft.cast) {
              if (!SchemaUpgrades.#isPlainObject(member) || !Array.isArray(member.lorebookEntries)) {
                continue;
              }
              const existingPresets = Array.isArray(member.presetRelationships) ? member.presetRelationships : [];
              const splitResult = SchemaUpgrades.#splitLegacyRelationshipLorebook(
                member.lorebookEntries,
                existingPresets,
              );
              if (splitResult.converted) {
                member.lorebookEntries = splitResult.remainingLorebook;
                member.presetRelationships = splitResult.presetRelationships;
                draftChanged = true;
              }
            }
            if (draftChanged) {
              updateDraftStmt.run(JSON.stringify(parsedDraft), draftRow.id);
            }
          }
        }

        if (SchemaUpgrades.hasTable(db, settings.CampaignsTable)) {
          if (hasCharacterRelationships) {
            db.exec(settings.MarkEmptyCampaignsRestructuredSql);
          }
          if (SchemaUpgrades.hasTable(db, settings.WorldStateCountersTable)) {
            const selectMaxRelStmt = hasCharacterRelationships
              ? db.prepare(settings.SelectMaxRelationshipCodeSql)
              : null;
            const selectMaxFacetStmt = db.prepare(settings.SelectMaxFacetCodeSql);
            const selectMaxMilestoneStmt = db.prepare(settings.SelectMaxMilestoneCodeSql);
            const upsertCounterStmt = db.prepare(settings.UpsertWorldStateCounterSql);
            for (const campaignRow of db.prepare(settings.SelectCampaignIdsSql).all()) {
              if (selectMaxRelStmt !== null) {
                const maxRel = Number(selectMaxRelStmt.get(campaignRow.id)?.max_num ?? settings.Zero);
                if (maxRel > settings.Zero) {
                  upsertCounterStmt.run(campaignRow.id, settings.RelationshipCounterKind, maxRel);
                }
              }
              const maxFacet = Number(selectMaxFacetStmt.get(campaignRow.id)?.max_num ?? settings.Zero);
              upsertCounterStmt.run(campaignRow.id, settings.RelationshipFacetCounterKind, maxFacet);
              const maxMilestone = Number(selectMaxMilestoneStmt.get(campaignRow.id)?.max_num ?? settings.Zero);
              upsertCounterStmt.run(campaignRow.id, settings.RelationshipMilestoneCounterKind, maxMilestone);
            }
          }
        }
      },
    }),
    Object.freeze({
      version: 28,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (
          SchemaUpgrades.hasTable(db, settings.CampaignsTable) &&
          !SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.WorldDefaultColumn)
        ) {
          db.exec(settings.AddCampaignWorldDefaultSql);
        }
        if (
          SchemaUpgrades.hasTable(db, settings.GlossaryEntriesTable) &&
          !SchemaUpgrades.hasColumn(db, settings.GlossaryEntriesTable, settings.WorldDefaultHeadingColumn)
        ) {
          db.exec(settings.AddGlossaryWorldDefaultHeadingSql);
        }
      },
    }),
    Object.freeze({
      version: 29,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (
          SchemaUpgrades.hasTable(db, settings.BeatsTable) &&
          !SchemaUpgrades.hasColumn(db, settings.BeatsTable, settings.SceneLineColumn)
        ) {
          db.exec(settings.AddBeatSceneLineSql);
        }
        if (
          SchemaUpgrades.hasTable(db, settings.EncounterNpcsTable) &&
          !SchemaUpgrades.hasColumn(db, settings.EncounterNpcsTable, settings.MergedIntoCharacterIdColumn)
        ) {
          db.exec(settings.AddEncounterNpcMergedIntoSql);
        }
      },
    }),
    Object.freeze({
      version: 30,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (
          SchemaUpgrades.hasTable(db, settings.CampaignsTable) &&
          !SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.DirectorInitiativeColumn)
        ) {
          db.exec(settings.AddDirectorInitiativeSql);
        }
      },
    }),
    Object.freeze({
      version: 31,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasTable(db, settings.CampaignsTable)) {
          return;
        }
        const hasDirectorInitiative = SchemaUpgrades.hasColumn(
          db,
          settings.CampaignsTable,
          settings.DirectorInitiativeColumn,
        );
        const hasAmbience = SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.AmbienceCadenceColumn);
        const hasPools = SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.StreetLifePoolsColumn);
        const tableRow = db.prepare(settings.SelectTableSql).get(settings.CampaignsTable);
        const hasExplicitOpen =
          typeof tableRow?.sql === settings.StringType &&
          tableRow.sql.includes(settings.ExplicitOpenCheckFragment);
        if (hasDirectorInitiative && hasAmbience && hasPools && hasExplicitOpen) {
          return;
        }
        const directorInitiativeSelect = hasDirectorInitiative
          ? settings.DirectorInitiativeColumn
          : settings.DefaultDirectorInitiativeSql;
        const ambienceSelect = hasAmbience ? settings.AmbienceCadenceColumn : settings.DefaultAmbienceCadenceSql;
        const poolsSelect = hasPools ? settings.StreetLifePoolsColumn : settings.DefaultStreetLifePoolsSql;
        const copySql =
          `${settings.CampaignsV31InsertPrefixSql}${directorInitiativeSelect}${settings.CampaignsV31SelectMiddleSql}${ambienceSelect}${settings.SqlCommaSeparator}${poolsSelect}${settings.CampaignsV31SelectSuffixSql}`;
        db.exec(settings.CreateCampaignsV31Sql);
        db.exec(copySql);
        db.exec(settings.DropOldCampaignsSql);
        db.exec(settings.RenameCampaignsV31Sql);
        db.exec(settings.CreateCampaignsUpdatedAtIndexSql);
      },
    }),
    Object.freeze({
      version: 32,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (!SchemaUpgrades.hasTable(db, settings.CampaignsTable)) {
          return;
        }
        const hasWorldDefaultExplicit = SchemaUpgrades.hasColumn(
          db,
          settings.CampaignsTable,
          settings.WorldDefaultExplicitColumn,
        );
        const tableRow = db.prepare(settings.SelectTableSql).get(settings.CampaignsTable);
        const hasExplicitNsfw =
          typeof tableRow?.sql === settings.StringType &&
          tableRow.sql.includes(settings.ExplicitNsfwCheckFragment);
        if (hasWorldDefaultExplicit && hasExplicitNsfw) {
          return;
        }
        const worldDefaultExplicitSelect = hasWorldDefaultExplicit
          ? settings.WorldDefaultExplicitColumn
          : settings.DefaultWorldDefaultExplicitSql;
        const copySql =
          `${settings.CampaignsV32InsertPrefixSql}${worldDefaultExplicitSelect}${settings.CampaignsV32SelectSuffixSql}`;
        db.exec(settings.CreateCampaignsV32Sql);
        db.exec(copySql);
        db.exec(settings.DropOldCampaignsSql);
        db.exec(settings.RenameCampaignsV32Sql);
        db.exec(settings.CreateCampaignsUpdatedAtIndexSql);
      },
    }),
    Object.freeze({
      version: 33,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        if (SchemaUpgrades.hasTable(db, settings.CampaignsTable)) {
          if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.WorldDirectionColumn)) {
            db.exec(settings.AddWorldDirectionSql);
          }
          if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.ProseContentGuidanceColumn)) {
            db.exec(settings.AddProseContentGuidanceSql);
          }
          if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.DirectorContentGuidanceColumn)) {
            db.exec(settings.AddDirectorContentGuidanceSql);
          }
        }
        if (SchemaUpgrades.hasTable(db, settings.CampaignSceneStylesTable)) {
          SchemaUpgrades.#refreshStockCampaignStyles(db, new Date().toISOString());
        }
      },
    }),
    Object.freeze({
      version: 34,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        SchemaUpgrades.#appendMissingCampaignRules(db, settings.V34AddedRuleIds, new Date().toISOString());
      },
    }),
    Object.freeze({
      version: 35,

      /**
       * @param {import('node:sqlite').DatabaseSync} db
       * @returns {void}
       * @throws {Error}
       */
      apply(db) {
        const settings = SchemaUpgrades.Settings;
        const now = new Date().toISOString();

        if (SchemaUpgrades.hasTable(db, settings.CampaignsTable)) {
          for (const columnSpec of settings.V35CampaignColumns) {
            if (!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, columnSpec.name)) {
              db.exec(columnSpec.sql);
            }
          }
        }

        if (SchemaUpgrades.hasTable(db, settings.CampaignSceneStylesTable)) {
          for (const columnSpec of settings.V35StyleColumns) {
            if (!SchemaUpgrades.hasColumn(db, settings.CampaignSceneStylesTable, columnSpec.name)) {
              db.exec(columnSpec.sql);
            }
          }
          const insertNoneStmt = db.prepare(settings.InsertNoneStyleProfileIgnoreSql);
          for (const campaignStyleRow of db.prepare(settings.SelectDistinctStyleCampaignIdsSql).all()) {
            insertNoneStmt.run(campaignStyleRow.campaign_id, SceneStyle.Defaults[SceneStyle.None], now, now);
          }
          SchemaUpgrades.#refreshStockCampaignStyles(db, now);
        }

        SchemaUpgrades.#appendMissingCampaignRules(db, settings.V35AddedRuleIds, now);
      },
    }),
  ]);

  /**
   * @param {import('node:sqlite').DatabaseSync} db
   * @param {string} now
   * @returns {void}
   * @throws {Error}
   */
  static #refreshStockCampaignStyles(db, now) {
    const settings = SchemaUpgrades.Settings;
    const rows = db.prepare(settings.SelectAllCampaignStylesWithCustomizedSql).all();
    const updateStyleStmt = db.prepare(settings.UpdateCampaignStyleWithTimestampSql);
    for (const row of rows) {
      if (!Object.hasOwn(SceneStyle.Defaults, row.style)) {
        continue;
      }
      const customizedFlag = Number(row.customized);
      const isUncustomizedOrStock =
        customizedFlag === CampaignProtocolCopy.Settings.DisabledFlag ||
        SceneStyle.isStockDefaultText(row.style, row.text);
      if (!isUncustomizedOrStock) {
        continue;
      }
      const targetText = SceneStyle.Defaults[row.style];
      if (row.text !== targetText || customizedFlag !== CampaignProtocolCopy.Settings.DisabledFlag) {
        updateStyleStmt.run(
          targetText,
          CampaignProtocolCopy.Settings.DisabledFlag,
          now,
          row.campaign_id,
          row.style,
        );
      }
    }
  }

  /**
   * @param {import('node:sqlite').DatabaseSync} db
   * @param {ReadonlyArray<string>} ruleIds
   * @param {string} now
   * @returns {void}
   * @throws {Error}
   */
  static #appendMissingCampaignRules(db, ruleIds, now) {
    const settings = SchemaUpgrades.Settings;
    if (
      !SchemaUpgrades.hasTable(db, settings.CampaignsTable) ||
      !SchemaUpgrades.hasTable(db, settings.CampaignRulesTable)
    ) {
      return;
    }
    const rulesToAppend = new RuleDefaults()
      .list()
      .filter((rule) => ruleIds.includes(rule.ruleId));
    const campaignRows = db.prepare(settings.SelectCampaignIdsSql).all();
    const selectRuleIdsStmt = db.prepare(settings.SelectCampaignRuleIdsSql);
    const selectMaxPositionStmt = db.prepare(settings.SelectMaxCampaignRulePositionSql);
    const insertRuleStmt = db.prepare(settings.InsertCampaignRuleIgnoreSql);
    for (const campaignRow of campaignRows) {
      const existingRuleIds = new Set(
        selectRuleIdsStmt.all(campaignRow.id).map((ruleRow) => ruleRow.rule_id),
      );
      if (existingRuleIds.size === settings.Zero) {
        continue;
      }
      let nextPosition = Number(selectMaxPositionStmt.get(campaignRow.id).max_position);
      for (const rule of rulesToAppend) {
        if (existingRuleIds.has(rule.ruleId)) {
          continue;
        }
        nextPosition += settings.One;
        insertRuleStmt.run(
          randomUUID(),
          campaignRow.id,
          rule.ruleId,
          rule.title,
          JSON.stringify(rule.stages),
          rule.style,
          rule.text,
          CampaignProtocolCopy.flagFrom(rule.enabled),
          CampaignProtocolCopy.Settings.DisabledFlag,
          nextPosition,
          now,
          now,
        );
      }
    }
  }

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
   * @param {ReadonlyArray<unknown>} lorebookEntries
   * @param {ReadonlyArray<unknown>} existingPresets
   * @returns {{converted: boolean, remainingLorebook: Array<unknown>, presetRelationships: Array<unknown>}}
   */
  static #splitLegacyRelationshipLorebook(lorebookEntries, existingPresets) {
    const settings = SchemaUpgrades.Settings;
    const remainingLorebook = [];
    const presetRelationships = [...existingPresets];
    let converted = false;
    for (const item of lorebookEntries) {
      if (SchemaUpgrades.#isPlainObject(item) && item.kind === EntryKind.Relationship) {
        converted = true;
        const toLabel = typeof item.about === settings.StringType ? item.about.trim() : settings.EmptyText;
        const bond = typeof item.text === settings.StringType ? item.text.trim() : settings.EmptyText;
        if (toLabel.length > settings.Zero && bond.length > settings.Zero) {
          presetRelationships.push({
            toLabel,
            bond,
            temperature: settings.EmptyText,
            visibility: WorldStateVisibility.Hidden,
            pinned: true,
            facets: [],
            milestones: [],
          });
        }
      } else {
        remainingLorebook.push(item);
      }
    }
    return { converted, remainingLorebook, presetRelationships };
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
