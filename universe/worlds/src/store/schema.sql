CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  local_change_seq INTEGER NOT NULL DEFAULT 0 CHECK (local_change_seq >= 0)
);

INSERT OR IGNORE INTO sync_meta (id, local_change_seq) VALUES (1, 0);

CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  premise TEXT NOT NULL DEFAULT '',
  secret_premise TEXT NOT NULL DEFAULT '',
  style_notes TEXT NOT NULL DEFAULT '',
  world_direction TEXT NOT NULL DEFAULT '',
  prose_content_guidance TEXT,
  director_content_guidance TEXT,
  reply_length TEXT NOT NULL DEFAULT 'detailed',
  prose_pov TEXT NOT NULL DEFAULT 'third_person',
  prose_tense TEXT NOT NULL DEFAULT 'past',
  prose_sample TEXT NOT NULL DEFAULT '',
  style_anchor TEXT NOT NULL DEFAULT '',
  prose_density TEXT NOT NULL DEFAULT 'unset' CHECK (prose_density IN ('unset', 'sparse', 'balanced', 'dense')),
  vocabulary_register TEXT NOT NULL DEFAULT 'unset' CHECK (vocabulary_register IN ('unset', 'plain', 'conversational', 'hardboiled', 'literary', 'ornate')),
  show_tell TEXT NOT NULL DEFAULT 'unset' CHECK (show_tell IN ('unset', 'strict_show', 'balanced', 'direct_tell')),
  pov_tightness TEXT NOT NULL DEFAULT 'unset' CHECK (pov_tightness IN ('unset', 'tight', 'balanced', 'loose')),
  genre_flavor TEXT NOT NULL DEFAULT '',
  avoid_words TEXT NOT NULL DEFAULT '',
  session_focus TEXT NOT NULL DEFAULT '',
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
);

CREATE TABLE IF NOT EXISTS world_templates (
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
);

CREATE INDEX IF NOT EXISTS idx_world_templates_updated_at
  ON world_templates (updated_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS character_templates (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('player', 'cast')),
  label TEXT NOT NULL CHECK (length(trim(label)) > 0),
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  slug TEXT NOT NULL CHECK (length(slug) > 0),
  aliases_json TEXT NOT NULL DEFAULT '[]',
  tier TEXT NOT NULL DEFAULT 'main' CHECK (tier IN ('main', 'recurring')),
  card_json TEXT NOT NULL DEFAULT '{}',
  knowledge_domains_json TEXT NOT NULL DEFAULT '[]',
  lorebook_entries_json TEXT NOT NULL DEFAULT '[]',
  preset_relationships_json TEXT NOT NULL DEFAULT '[]',
  avatar_token TEXT NOT NULL CHECK (avatar_token IN ('sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral')),
  avatar_initials TEXT NOT NULL CHECK (length(trim(avatar_initials)) > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_character_templates_role_updated
  ON character_templates (role, updated_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS character_template_avatars (
  template_id TEXT PRIMARY KEY REFERENCES character_templates(id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/webp', 'image/jpeg', 'image/png')),
  image_blob BLOB NOT NULL,
  prompt TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS characters (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  slug TEXT NOT NULL CHECK (length(slug) > 0),
  scribe_subject_id TEXT,
  source_template_id TEXT REFERENCES character_templates(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  aliases_json TEXT NOT NULL DEFAULT '[]',
  is_player INTEGER NOT NULL DEFAULT 0 CHECK (is_player IN (0, 1)),
  tier TEXT NOT NULL CHECK (tier IN ('main', 'recurring')),
  model_override TEXT,
  persona TEXT NOT NULL DEFAULT '',
  voice_notes TEXT NOT NULL DEFAULT '',
  card_json TEXT NOT NULL DEFAULT '{}',
  knowledge_domains_json TEXT NOT NULL DEFAULT '[]',
  avatar_token TEXT NOT NULL CHECK (avatar_token IN ('sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral')),
  avatar_initials TEXT NOT NULL CHECK (length(trim(avatar_initials)) > 0),
  archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (campaign_id, slug)
);

CREATE TABLE IF NOT EXISTS turns (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL CHECK (seq > 0),
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  mode TEXT NOT NULL CHECK (mode IN ('normal', 'narrator', 'encounter')),
  raw_text TEXT NOT NULL,
  ooc_nudge TEXT,
  flashback_id TEXT,
  flashback_mode TEXT CHECK (flashback_mode IS NULL OR flashback_mode IN ('told', 'private')),
  scene_number INTEGER NOT NULL CHECK (scene_number >= 1),
  witness_ids_json TEXT NOT NULL DEFAULT '[]',
  scene_state_before_json TEXT,
  scene_state_after_json TEXT,
  encounter_npcs_before_json TEXT,
  hooks_before_json TEXT,
  world_state_before_json TEXT,
  director_plan_json TEXT,
  truncated INTEGER NOT NULL DEFAULT 0 CHECK (truncated IN (0, 1)),
  created_at TEXT NOT NULL,
  UNIQUE (campaign_id, seq)
);

CREATE TABLE IF NOT EXISTS beats (
  id TEXT PRIMARY KEY,
  turn_id TEXT NOT NULL REFERENCES turns(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL CHECK (seq > 0),
  speaker_type TEXT NOT NULL CHECK (speaker_type IN ('narrator', 'character', 'player')),
  character_id TEXT REFERENCES characters(id) ON DELETE RESTRICT,
  speaker_name TEXT NOT NULL CHECK (length(trim(speaker_name)) > 0),
  text TEXT NOT NULL,
  witness_ids_json TEXT NOT NULL DEFAULT '[]',
  mind_packet_json TEXT,
  scene_line INTEGER CHECK (scene_line IS NULL OR scene_line = 1),
  UNIQUE (turn_id, seq)
);

CREATE TABLE IF NOT EXISTS scribe_books (
  campaign_id TEXT PRIMARY KEY REFERENCES campaigns(id) ON DELETE CASCADE,
  book_json TEXT NOT NULL,
  last_turn_seq INTEGER NOT NULL DEFAULT 0 CHECK (last_turn_seq >= 0),
  last_book_pass_scene INTEGER NOT NULL DEFAULT 0 CHECK (last_book_pass_scene >= 0),
  dirty INTEGER NOT NULL DEFAULT 0 CHECK (dirty IN (0, 1)),
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS findings (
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
);

CREATE TABLE IF NOT EXISTS spend_log (
  id TEXT PRIMARY KEY,
  campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
  turn_id TEXT REFERENCES turns(id) ON DELETE SET NULL,
  stage TEXT NOT NULL CHECK (stage IN ('director', 'mind', 'composer', 'scribe', 'pedant', 'muse')),
  model TEXT NOT NULL CHECK (length(trim(model)) > 0),
  prompt_chars INTEGER,
  prompt_tokens INTEGER NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  completion_tokens INTEGER NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
  cost_usd REAL CHECK (cost_usd IS NULL OR cost_usd >= 0),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_turns_campaign_seq ON turns (campaign_id, seq);
CREATE INDEX IF NOT EXISTS idx_turns_campaign_flashback ON turns (campaign_id, flashback_id, seq);
CREATE INDEX IF NOT EXISTS idx_beats_turn_seq ON beats (turn_id, seq);
CREATE INDEX IF NOT EXISTS idx_beats_character_id ON beats (character_id);
CREATE INDEX IF NOT EXISTS idx_findings_campaign_status ON findings (campaign_id, status);
CREATE INDEX IF NOT EXISTS idx_findings_campaign_created ON findings (campaign_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_spend_log_created_at ON spend_log (created_at);
CREATE INDEX IF NOT EXISTS idx_campaigns_updated_at ON campaigns (updated_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_characters_campaign_name ON characters (campaign_id, archived, name, id);
CREATE INDEX IF NOT EXISTS idx_characters_source_template_id ON characters (source_template_id);

CREATE TABLE IF NOT EXISTS brain_rounds (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  state TEXT NOT NULL CHECK (state IN ('running', 'done', 'interrupted')),
  model TEXT NOT NULL CHECK (length(trim(model)) > 0),
  to_seq INTEGER NOT NULL CHECK (to_seq >= 0),
  started_at TEXT NOT NULL,
  finished_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_brain_rounds_campaign ON brain_rounds(campaign_id, started_at);

CREATE TABLE IF NOT EXISTS brain_round_characters (
  id TEXT PRIMARY KEY,
  round_id TEXT NOT NULL REFERENCES brain_rounds(id) ON DELETE CASCADE,
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  state TEXT NOT NULL CHECK (state IN ('queued', 'running', 'done', 'failed', 'interrupted')),
  from_seq INTEGER NOT NULL CHECK (from_seq >= 0),
  to_seq INTEGER NOT NULL CHECK (to_seq >= 0),
  read_from_seq INTEGER,
  read_to_seq INTEGER,
  read_turns INTEGER NOT NULL DEFAULT 0 CHECK (read_turns >= 0),
  summarised_turns INTEGER NOT NULL DEFAULT 0 CHECK (summarised_turns >= 0),
  skipped_turns INTEGER NOT NULL DEFAULT 0 CHECK (skipped_turns >= 0),
  dropped_tags INTEGER NOT NULL DEFAULT 0 CHECK (dropped_tags >= 0),
  truncated INTEGER NOT NULL DEFAULT 0 CHECK (truncated IN (0, 1)),
  stale INTEGER NOT NULL DEFAULT 0 CHECK (stale IN (0, 1)),
  draft INTEGER NOT NULL DEFAULT 0 CHECK (draft IN (0, 1)),
  message TEXT,
  spend_id TEXT REFERENCES spend_log(id) ON DELETE SET NULL,
  repair_spend_id TEXT REFERENCES spend_log(id) ON DELETE SET NULL,
  started_at TEXT,
  finished_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_brain_round_characters_round ON brain_round_characters(round_id);
CREATE INDEX IF NOT EXISTS idx_brain_round_characters_character ON brain_round_characters(character_id);

CREATE TABLE IF NOT EXISTS card_entries (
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
);

CREATE INDEX IF NOT EXISTS idx_card_entries_character_state ON card_entries(character_id, state, kind, position);

CREATE TABLE IF NOT EXISTS brain_proposals (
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
);

CREATE INDEX IF NOT EXISTS idx_brain_proposals_campaign_state ON brain_proposals(campaign_id, state);

CREATE TABLE IF NOT EXISTS brain_reads (
  character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
  campaign_id TEXT NOT NULL,
  read_seq INTEGER NOT NULL CHECK (read_seq >= 0)
);

CREATE TABLE IF NOT EXISTS brain_summaries (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  from_seq INTEGER NOT NULL,
  to_seq INTEGER NOT NULL,
  turn_count INTEGER NOT NULL,
  scene_number INTEGER CHECK (scene_number IS NULL OR scene_number >= 1),
  text TEXT NOT NULL,
  stale INTEGER NOT NULL DEFAULT 0 CHECK (stale IN (0, 1)),
  round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
  spend_id TEXT REFERENCES spend_log(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_brain_summaries_character_from ON brain_summaries(character_id, from_seq);

CREATE TABLE IF NOT EXISTS glossary_entries (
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
  world_default_heading TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (length(trim(definition)) > 0 OR length(trim(deep_notes)) > 0 OR length(trim(secret_notes)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_glossary_campaign_pos
  ON glossary_entries (campaign_id, always_active DESC, position ASC, id ASC);

CREATE TABLE IF NOT EXISTS glossary_entry_knowers (
  glossary_entry_id TEXT NOT NULL REFERENCES glossary_entries(id) ON DELETE CASCADE,
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  PRIMARY KEY (glossary_entry_id, character_id)
);

CREATE INDEX IF NOT EXISTS idx_glossary_entry_knowers_character
  ON glossary_entry_knowers (character_id, glossary_entry_id);

CREATE TABLE IF NOT EXISTS character_hidden_feature_knowers (
  subject_character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  knower_character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  PRIMARY KEY (subject_character_id, knower_character_id),
  CHECK (subject_character_id <> knower_character_id)
);

CREATE INDEX IF NOT EXISTS idx_hidden_feature_knowers_knower
  ON character_hidden_feature_knowers (knower_character_id, subject_character_id);

CREATE TABLE IF NOT EXISTS encounter_npcs (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  handle TEXT NOT NULL CHECK (length(trim(handle)) > 0),
  name TEXT NOT NULL DEFAULT '',
  species TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT '',
  age TEXT NOT NULL DEFAULT '',
  appearance TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  demeanor TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '',
  manner TEXT NOT NULL DEFAULT '',
  wants TEXT NOT NULL DEFAULT '',
  npc_limit TEXT NOT NULL DEFAULT '',
  knowledge_domains_json TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  presence TEXT NOT NULL DEFAULT 'active' CHECK (presence IN ('active', 'remote', 'departed')),
  introduced_scene INTEGER NOT NULL DEFAULT 1 CHECK (introduced_scene >= 1),
  introduced_turn_seq INTEGER NOT NULL DEFAULT 0 CHECK (introduced_turn_seq >= 0),
  left_turn_seq INTEGER CHECK (left_turn_seq IS NULL OR left_turn_seq >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  merged_into_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
  UNIQUE (campaign_id, handle)
);

CREATE INDEX IF NOT EXISTS idx_encounter_npcs_campaign_active
  ON encounter_npcs (campaign_id, active DESC, introduced_turn_seq ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_encounter_npcs_campaign_presence
  ON encounter_npcs (campaign_id, presence, introduced_turn_seq, id);

CREATE TABLE IF NOT EXISTS campaign_hooks (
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
);

CREATE INDEX IF NOT EXISTS idx_campaign_hooks_campaign_pos
  ON campaign_hooks (campaign_id, position ASC, id ASC);

CREATE TABLE IF NOT EXISTS campaign_rules (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  rule_id TEXT NOT NULL CHECK (length(trim(rule_id)) > 0),
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  stages_json TEXT NOT NULL,
  style TEXT,
  text TEXT NOT NULL CHECK (length(trim(text)) > 0),
  enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
  text_customized INTEGER NOT NULL DEFAULT 0 CHECK (text_customized IN (0, 1)),
  position INTEGER NOT NULL CHECK (position >= 1),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (campaign_id, rule_id)
);
CREATE INDEX IF NOT EXISTS idx_campaign_rules_campaign_pos ON campaign_rules (campaign_id, position);
CREATE TABLE IF NOT EXISTS campaign_scene_styles (
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  style TEXT NOT NULL,
  text TEXT NOT NULL,
  customized INTEGER NOT NULL DEFAULT 0 CHECK (customized IN (0, 1)),
  prose_density TEXT NOT NULL DEFAULT 'inherit' CHECK (prose_density IN ('inherit', 'sparse', 'balanced', 'dense')),
  show_tell TEXT NOT NULL DEFAULT 'inherit' CHECK (show_tell IN ('inherit', 'strict_show', 'balanced', 'direct_tell')),
  prose_sample TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (campaign_id, style)
);

CREATE TABLE IF NOT EXISTS character_avatars (
  character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/webp', 'image/jpeg', 'image/png')),
  image_blob BLOB NOT NULL,
  prompt TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS campaign_builder_drafts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  campaign_type TEXT NOT NULL DEFAULT 'ensemble' CHECK (campaign_type IN ('ensemble', 'solo')),
  active_section TEXT NOT NULL DEFAULT 'scenario' CHECK (active_section IN ('scenario', 'player', 'cast', 'world', 'opening')),
  draft_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_campaign_builder_drafts_updated_at
  ON campaign_builder_drafts (updated_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS scene_images (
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
);

CREATE INDEX IF NOT EXISTS idx_scene_images_campaign_turn
  ON scene_images (campaign_id, turn_id, created_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_scene_images_campaign_scene
  ON scene_images (campaign_id, scene_number, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS campaign_items (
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
);

CREATE INDEX IF NOT EXISTS idx_campaign_items_campaign_status
  ON campaign_items (campaign_id, status);

CREATE INDEX IF NOT EXISTS idx_campaign_items_holder
  ON campaign_items (campaign_id, holder_kind, holder_ref);

CREATE TABLE IF NOT EXISTS campaign_item_knowers (
  item_id TEXT NOT NULL REFERENCES campaign_items(id) ON DELETE CASCADE,
  knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
  knower_ref TEXT NOT NULL,
  knower_label TEXT NOT NULL,
  PRIMARY KEY (item_id, knower_kind, knower_ref)
);

CREATE TABLE IF NOT EXISTS character_relationships (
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
);

CREATE INDEX IF NOT EXISTS idx_char_rels_campaign
  ON character_relationships (campaign_id);

CREATE INDEX IF NOT EXISTS idx_char_rels_from
  ON character_relationships (campaign_id, from_kind, from_ref);

CREATE TABLE IF NOT EXISTS character_relationship_knowers (
  relationship_id TEXT NOT NULL REFERENCES character_relationships(id) ON DELETE CASCADE,
  knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
  knower_ref TEXT NOT NULL,
  knower_label TEXT NOT NULL,
  PRIMARY KEY (relationship_id, knower_kind, knower_ref)
);

CREATE TABLE IF NOT EXISTS relationship_facets (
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
);

CREATE INDEX IF NOT EXISTS idx_rel_facets_rel_status
  ON relationship_facets (relationship_id, status, kind, created_at);

CREATE TABLE IF NOT EXISTS relationship_facet_knowers (
  facet_id TEXT NOT NULL REFERENCES relationship_facets(id) ON DELETE CASCADE,
  knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
  knower_ref TEXT NOT NULL,
  knower_label TEXT NOT NULL,
  PRIMARY KEY (facet_id, knower_kind, knower_ref)
);

CREATE TABLE IF NOT EXISTS relationship_milestones (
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
);

CREATE INDEX IF NOT EXISTS idx_rel_milestones_rel_seq
  ON relationship_milestones (relationship_id, weight, turn_seq DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS relationship_milestone_knowers (
  milestone_id TEXT NOT NULL REFERENCES relationship_milestones(id) ON DELETE CASCADE,
  knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
  knower_ref TEXT NOT NULL,
  knower_label TEXT NOT NULL,
  PRIMARY KEY (milestone_id, knower_kind, knower_ref)
);

CREATE TABLE IF NOT EXISTS character_pacts (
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
);

CREATE INDEX IF NOT EXISTS idx_char_pacts_campaign_status
  ON character_pacts (campaign_id, status);

CREATE TABLE IF NOT EXISTS character_pact_knowers (
  pact_id TEXT NOT NULL REFERENCES character_pacts(id) ON DELETE CASCADE,
  knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
  knower_ref TEXT NOT NULL,
  knower_label TEXT NOT NULL,
  PRIMARY KEY (pact_id, knower_kind, knower_ref)
);

CREATE TABLE IF NOT EXISTS world_state_counters (
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  counter_kind TEXT NOT NULL CHECK (counter_kind IN ('item', 'relationship', 'pact', 'relationship_facet', 'relationship_milestone')),
  last_number INTEGER NOT NULL DEFAULT 0 CHECK (last_number >= 0),
  PRIMARY KEY (campaign_id, counter_kind)
);
