# UI & Workspace Overhaul — Phase 2A: World Templates & Character Library Design

Date: 2026-12-15
Scope: `universe/worlds`
Status: Builder-reviewed (pending operator approval)

## 1. Goal & Strategic Context

Build the reusable **Library** layer for `universe/worlds` — **World Templates** (with typed editable variables, modular World Lore entries, and optional encounter/rule defaults) and **Character Templates** (unified **Player Personas** and **Cast Cards** with portrait avatars and AI generation help) — inside a full-page **Library** workspace view.

This is **Wave 2A** of the three-wave UI & Workspace Overhaul Phase 2 roadmap:
- **Wave 2A (this spec):** SQLite + R2-synced `world_templates` and `character_templates` libraries, starter fantasy/magic templates distilled from `docs/sourcebook examples/`, full-page Library workspace view, AI generation help, and one-click **Save to Library** from existing campaigns/characters. **Zero edits to the legacy 5,251-line `CampaignBuilderModal.mjs`.**
- **Wave 2B (next):** Dedicated full-page **Campaign Builder** screen wired natively to Wave 2A's World Templates and Character Templates (both use/clone and save-back), backed by SQLite/R2-synced builder drafts, retiring `CampaignBuilderModal.mjs`.
- **Wave 2C (after 2B):** Campaign Management workspace screen (replacing hidden modal actions) and Direct Book Editing (`RP #17`) + UI component deduplication.

This work also supports the operator's 3-layer RP control roadmap (Layer 1: prompts + code defense -> Layer 2: semantic/vector RAG after templates -> Layer 3: fine-tuned RP model) and aligns with the workspace UI direction to **remove most modals unless they are for small focused tasks** (`ConfirmModal`, `AvatarEditorModal`).

---

## 2. Locked Brainstorm Decisions

| Fork | Decision |
|---|---|
| 1. Storage & lifecycle | **Option A:** In-app SQLite library (`world_templates`, `character_templates`, `character_template_avatars`), automatically R2-synced via `sync_meta.local_change_seq`, seeded with starter templates. |
| 2. Editable values | **Option A:** Typed template variables (`[[key]]` placeholders) + editable modular World Lore entry cards, resolved into self-contained `glossary_entries` on clone/preview. |
| 3. Bundled sections | **Option B (extensible to C):** World Lore + variables + optional `EncounterConfig` weighted pools/region notes & `CampaignRule` toggles stored in an extensible `defaults_json` object so adding `sceneStyles` / prose defaults later needs no schema migration. |
| 4. Wave packaging | **2A -> 2B -> 2C:** Libraries + full-page Library UI first with zero changes to `CampaignBuilderModal.mjs`. |
| 5. Starter template semantics | **Option A:** Starter templates seed once into SQLite as normal editable templates (tracked by `builtin_key` + one-time seed marker so deleted starters never resurrect on restart), with an explicit **Restore starters** action. Templates are edited independently in the Library and cloned into campaigns separately. |
| 6. Player personas & AI help | **Option A + AI help:** Full `CharacterCard` fields + optional stored portrait image (reusing `AvatarEditorModal`) + AI card/field/glossary/encounter generation via `CampaignGeneratorService`, 1-to-many reusable across campaigns and isolated once cloned into a campaign. |
| 7. Unified vs. separate character tables | **Option A:** Single `character_templates` table with `role` (`'player'` \| `'cast'`) + nullable `characters.source_template_id` provenance FK (`ON DELETE SET NULL`), supporting future BG3-style player-character switching cleanly. |
| 8. Applying to existing campaigns | **Disallowed:** Running campaigns (including *Echoes of Eldoria*) are never mutated by template application; instead, existing campaigns can be **saved into the Library** as templates/cards, and templates stamp into new campaigns in Wave 2B's Builder. |
| 9. Library navigation surface | **Option A:** Full-page **Library** workspace view toggled from `#top-bar` (`Play` / `Library`), keeping modals strictly for small focused flows. |

---

## 3. Data Model & Schema Upgrade (v14 -> v15)

Bump `SchemaUpgrades.Latest` from `14` to `15` in `src/store/SchemaUpgrades.mjs` and mirror all DDL in `src/store/schema.sql`.

### 3.1 New Tables

#### `world_templates`
```sql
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
```

#### `character_templates`
Placed **before** `characters` in `src/store/schema.sql` so `characters.source_template_id REFERENCES character_templates(id) ON DELETE SET NULL` resolves cleanly on fresh databases.
```sql
CREATE TABLE IF NOT EXISTS character_templates (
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
);

CREATE INDEX IF NOT EXISTS idx_character_templates_role_updated
  ON character_templates (role, updated_at DESC, id DESC);
```
*(No `persona` or `voice_notes` columns: `SqliteStore` already rejects `persona`/`voiceNotes` on characters and stores all personality and voice data inside `CharacterCard` (`personalitySummary`, `speakingStyle`, `speakingQuirks`, `speechExamples`).)*

#### `character_template_avatars`
```sql
CREATE TABLE IF NOT EXISTS character_template_avatars (
  template_id TEXT PRIMARY KEY REFERENCES character_templates(id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/webp', 'image/jpeg', 'image/png')),
  image_blob BLOB NOT NULL,
  prompt TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
```

### 3.2 Existing Table Column Addition (`characters`) & Pre-`schemaSql` Guard
```sql
ALTER TABLE characters
  ADD COLUMN source_template_id TEXT REFERENCES character_templates(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_characters_source_template_id
  ON characters (source_template_id);
```

**Critical startup ordering (`SqliteStore.mjs`):** Because `SqliteStore` executes `schema.sql` **before** running `SchemaUpgrades.steps`, executing `CREATE INDEX IF NOT EXISTS idx_characters_source_template_id ON characters (source_template_id)` from `schema.sql` on an existing v14 database would fail with `no such column: source_template_id`. Mirror the existing `PresenceStepVersion` (v12) guard in `SqliteStore` constructor:
- Before `this.#db.exec(schemaSql)`, if `currentVersion > 0 && currentVersion < SchemaUpgrades.Settings.LibraryStepVersion` (`15`) and `SchemaUpgrades.hasTable(db, 'characters')`, run step 15's table creation (`world_templates`, `character_templates`, `character_template_avatars`) and idempotent `ALTER TABLE characters ADD COLUMN source_template_id ...` inside `SchemaUpgrades` step 15 (guarded by `!SchemaUpgrades.hasColumn(db, 'characters', 'source_template_id')`), so `schema.sql` then succeeds cleanly on both fresh and upgraded databases.

### 3.3 R2 Sync Integration
`WorldSync` snapshots the entire SQLite file via `vacuumInto` whenever `sync_meta.local_change_seq` increases. Every mutating method in `LibraryStore` MUST execute through `SqliteStore`'s `runTransaction` callback and call `bumpChangeSeq()` inside it so `#transactionDepth` / `#txBumpStack` defer `onChange` cleanly until outermost `COMMIT`.

### 3.4 Starter Seeding Semantics
- One-time seed marker in `settings`: key `'worldTemplatesSeeded'`, value `'true'`.
- On `SqliteStore` initialization (after schema upgrade v15 completes), if `worldTemplatesSeeded` is absent in `settings`, seed all built-in templates from `src/store/world-template-seeds.json` into `world_templates` (skipping any `builtin_key` already present) and write `worldTemplatesSeeded = true` inside a single `runTransaction`.
- **No-op on clean boot for R2:** Boot starter seeding executes inside `SqliteStore` initialization without calling `bumpChangeSeq()`, preserving `local_change_seq === 0` on fresh databases and unchanged `local_change_seq` across upgrades (preventing false `WorldSync` conflict backups). Explicit `restoreStarterWorldTemplates()` calls `bumpChangeSeq()` whenever rows are inserted or updated.
- **Restore starters (`restoreStarterWorldTemplates`):**
  - With `builtinKey` specified: upserts that single starter template from `world-template-seeds.json`, preserving its existing `id` if present (updating content to starter defaults) or inserting a new row with a fresh UUID if deleted.
  - With `builtinKey` omitted: restores all missing built-in starters without overwriting user-modified starters unless `overwriteExisting: true` is passed.

---

## 4. Domain Objects, Validation & Placeholder Resolution

### 4.1 New Enums (`src/store/enums/`)
- **`CharacterTemplateRole.mjs`**: `Player: 'player'`, `Cast: 'cast'`, `AllValues`, `label(value)`, `fromName(text)`.
- **`TemplateVariableType.mjs`**: `Text: 'text'`, `Select: 'select'`, `Multiline: 'multiline'`, `AllValues`, `label(value)`, `fromName(text)`.

### 4.2 `WorldTemplate.mjs` (`src/store/WorldTemplate.mjs`)
Pure validation, normalization, and deterministic placeholder resolution class.

**Validation limits (`WorldTemplate.Settings`):**
- `name`: required trimmed string, `1..120` chars, forbids `SqliteStore.Settings.GlossaryForbiddenPattern` (`/[\p{Cc}<>]/u`).
- `description`: string, `0..1,000` chars, normalized `\r\n?` -> `\n`, forbids `SqliteStore.Settings.MultilineForbiddenPattern` (`/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029<>]/u`).
- `tags`: array of `0..12` unique case-insensitive trimmed strings (`1..40` chars each, forbids `GlossaryForbiddenPattern`).
- `variables`: array of `0..30` variable objects:
  - `key`: matches `/^[a-z][a-z0-9_]{0,39}$/`, unique within template.
  - `label`: required trimmed string, `1..80` chars, forbids `GlossaryForbiddenPattern`.
  - `type`: `TemplateVariableType` (`'text' | 'select' | 'multiline'`).
  - `defaultValue`: string, `0..400` chars; forbids `GlossaryForbiddenPattern` when `type !== 'multiline'`, or normalizes `\r\n?` -> `\n` and forbids `MultilineForbiddenPattern` when `type === 'multiline'`.
  - `options`: array of `0..20` trimmed non-empty strings (`1..120` chars each, forbids `GlossaryForbiddenPattern`); required with at least 2 unique options when `type === 'select'`, and `defaultValue` must be either empty or in `options`; must be empty when `type !== 'select'`.
  - `helpText`: optional string, `0..200` chars, forbids `GlossaryForbiddenPattern`.
- `entries`: array of `0..80` modular World Lore entry objects:
  - `id`: non-empty string unique within template (UUID assigned on create if omitted).
  - `term`: `1..120` chars, forbids `GlossaryForbiddenPattern`. Duplicate trimmed case-insensitive `term` values inside one template are rejected.
  - `aliases`: `0..20` non-empty trimmed strings (`1..120` chars each, forbids `GlossaryForbiddenPattern`, deduplicated case-insensitively).
  - `category`: valid `LoreCategory` (`faction`, `location`, `lore`, `rule`, `item`, `other`).
  - `definition`: `1..4,000` chars, normalized `\r\n?` -> `\n`, forbids `MultilineForbiddenPattern` (exact parity with `SqliteStore` glossary).
  - `secretNotes`: `0..2,000` chars, normalized `\r\n?` -> `\n`, forbids `MultilineForbiddenPattern`.
  - `alwaysActive`: boolean.
  - `defaultIncluded`: boolean (default `true`; lets optional sub-entries start unchecked in Wave 2B's Builder).
- `defaults`: plain object with strict allowed-key whitelist for 2A (`encounterDefaults`, `ruleToggles` — extensible later in Option C by whitelisting `sceneStyles` / `proseSettings` with zero DB migration):
  - `encounterDefaults`: optional plain object matching `EncounterConfig`'s real fields and bounds (`EncounterConfig.Settings.MaxLabelLength = 80`, `EncounterConfig.Settings.MaxWeight = 10000`, `MaxEntriesPerList`):
    - `species`: optional weighted array `[{ label, weight }]`
    - `genders`: optional weighted array `[{ label, weight }]`
    - `ageBrackets`: optional weighted array `[{ label, weight }]`
    - `stances`: optional weighted array `[{ label, weight }]`
    - `regionNotes`: optional string (`0..EncounterConfig.Settings.MaxRegionNotesLength`)
    *(Reuses `EncounterConfig` validation constants directly so every saved campaign config round-trips losslessly.)*
  - `ruleToggles`: optional array of `0..60` `{ ruleId: string, enabled: boolean }`, where `ruleId` must exist in `RuleDefaults` and be unique within `ruleToggles`.

**Placeholder syntax & resolution (`WorldTemplate.resolve`):**
- Placeholder token: `[[key]]` where `key` matches `/^[a-z][a-z0-9_]{0,39}$/`. Square brackets pass `GlossaryForbiddenPattern` / `MultilineForbiddenPattern` and never collide with XML tags or Zeta `{{user}}`.
- `WorldTemplate.resolve(template, { variableValues = {}, selectedEntryIds = null } = {})`:
  - Uses a `Map` built from `template.variables` (prototype-safe; keys like `constructor` or `toString` never hit `Object.prototype`).
  - Merges `variableValues` (checked via `Object.hasOwn` / `Object.entries`) over each variable's `defaultValue`, rejecting unknown variable keys and validating override values against `type`, `options`, length, and forbidden-char rules.
  - Runs a **single-pass** regex replacement `/\[\[([a-z][a-z0-9_]{0,39})\]\]/g` across each selected entry's `term`, `aliases`, `definition`, and `secretNotes` (a substituted value containing `[[other]]` is never recursively expanded).
  - Unknown `[[key]]` tokens not declared in `template.variables` are reported in `warnings` and left literal so authors spot typos immediately in Preview.
  - Post-substitution validation checks every resolved entry against full `SqliteStore` glossary limits: non-empty `term <= 120`, non-empty `aliases` (`1..120` chars each, `<= 20`), non-empty `definition <= 4000`, `secretNotes <= 2000`, forbidden-char compliance, and no duplicate case-insensitive resolved `term`s — returning structured `errors` if an override overflows or empties a required field.
  - Returns frozen `{ entries, defaults, resolvedVariables, warnings, errors }`.

### 4.3 `CharacterTemplate.mjs` (`src/store/CharacterTemplate.mjs`)
Validates and normalizes character template payloads using exact campaign `characters` parity:
- `role`: `CharacterTemplateRole` (`'player'` | `'cast'`).
- `label`: required `1..120` chars, forbids `GlossaryForbiddenPattern`.
- `name`: required `1..60` chars (`ScribeAnswer.Settings.MaxLabel`, matching `Router.mjs`, `SqliteStore.mjs`, and `CharacterModal.mjs`); cannot normalize to `'narrator'` (`ScribeAnswer.Settings.NarratorName`).
- `slug`: auto-derived lowercase ASCII slug from `name` if omitted (falling back to `'player-character'` for `player` or `'character'` for `cast` when ASCII stripping yields empty), validated against `/^[a-z0-9][a-z0-9_-]{0,47}$/` (matching `SqliteStore.mjs`) and not `'narrator'`.
- `aliases`: `0..20` trimmed non-empty strings (`1..60` chars each).
- `tier`: `CharacterTier` (`'main'` | `'recurring'`; forced to `'main'` when `role === 'player'`).
- `card`: validated via `new CharacterCard({ ...rawCard, filedFactIds: {} })` — `filedFactIds` is always stripped so library templates never leak campaign Scribe IDs.
- `lorebookEntries`: `0..40` items `{ kind, about, text }` validated with `CardEntryRules` (`kind` in `CardEntryRules.Settings.RoundKinds`, `about` required when `kind === 'relationship'` and `null` otherwise, `text` non-empty within `CardEntryRules` max length). Allowed on both roles (typical on `cast`, optional on `player`).
- `avatarToken` / `avatarInitials`: validated identically to campaign `characters` (auto-derived deterministic defaults when omitted).

### 4.4 Starter Templates (`src/store/world-template-seeds.json` + `src/store/WorldTemplateSeeds.mjs`)
Six curated starter templates distilled cleanly from the 5 fantasy/magic books in `docs/sourcebook examples/` (all yen references, `{{user}}`, `<`/`>`, Fate `"servant"`, and `"Elyndor"` artifacts stripped):
1. **`grounded-medieval-fantasy`** (*Grounded Low/Mid-Fantasy*):
   - Variables: `world_name` (`"the realm"`), `coin_ladder` (`"1 Platinum = 10 Gold = 100 Silver = 1,000 Copper"`), `adventurer_ranks` (`"E to S"`), `guild_fee` (`"5%"`), `slavery_law` (`select`: `"Regionally legal (debt and war captives)"` | `"Outlawed across the realm"` | `"Illegal in free cities, legal in frontier realms"`).
   - Entries (10): 3 `Always` (`World Standard & Daily Reality`, `Coinage & Wage Baseline`, `Law, Medicine & Urban Magic`), 7 `On mention` (`Adventurer & Merchant Guilds`, `Mercenary & Thief Guilds`, `Steel, Bows & Plate Combat`, `Incantation & Elemental Magic`, `Alchemy & Priestly Healing`, `Settlements, Shops & Lodging`, `Races & Social Friction`).
   - Defaults: `encounterDefaults` (grounded human/elf/dwarf/beastfolk `species`, standard `genders`/`ageBrackets`/`stances`, `regionNotes`) and `ruleToggles` (`K1: true`, `K2: true`, `V1: true`).
2. **`guild-dungeon-expedition`** (*Guild & Dungeon Expedition Fantasy*):
   - Variables: `world_name` (`"the continent"`), `guild_ranks` (`"F to S"`), `apex_rank_note` (`"S-rank is the highest public tier"`), `guild_fee` (`"5%"`), `coin_ladder` (`"1 Platinum = 10 Gold = 100 Silver = 1,000 Copper"`).
   - Entries (12): 3 `Always` (`Adventurer Guild & Rank System`, `Mana, Barriers & Exhaustion`, `Coinage & Expedition Gear`), 9 `On mention` (`Elemental Magic Matchups`, `Light, Dark & Forbidden Sorcery`, `Familiars & Summoning Contracts`, `Dungeons, Cores & Traps`, `Knight Orders & Mage Circles`, `Adventurer's Inn & Request Board`, `Goblin, Orc & Undead Tiers`, `Wyverns & True Dragons`, `Major Races & Guild Factions`).
   - Defaults: `encounterDefaults` (adventurer/fantasy `species`, `stances`, `regionNotes`).
3. **`module-tactical-magic`** (*Module: Tactical 7-Element Magic & Sorcery*):
   - Variables: `sorcery_penalty` (`"immediate arrest and execution"`), `dark_stigma` (`"feared as ill-omened"`).
   - Entries (4 `On mention`): `Mana, Barriers & Physical Enhancement`, `Elemental Matchups (Fire, Water, Lightning, Wind, Earth)`, `Light, Darkness & Forbidden Sorcery`, `Familiars & Summoning Contracts`.
4. **`module-multi-guild-politics`** (*Module: Multi-Guild Politics & Noble Clubs*):
   - Variables: `mercenary_fee` (`"7%"`), `thief_fee` (`"15%"`), `noble_dues` (`"5 Gold per month"`).
   - Entries (3 `On mention`): `Multi-Guild Commissions & ID Cards`, `Mercenary & Knight Grade Ladders`, `Noble Guild & Beastfolk Geopolitics`.
5. **`module-biome-encounters`** (*Module: Procedural Biome Encounter Pack*):
   - Variables: `wilderness_threat_tone` (`"dangerous beyond patrolled roads"`).
   - Entries (3 `On mention` with `secretNotes` encounter guidelines): `Forest & Woodland Encounters`, `Ocean & Coastal Encounters`, `Ruins, Caves & Labyrinth Encounters`.
6. **`module-feudal-marriage-polygyny`** (*Module: Feudal Marriage & Polygyny Customs*):
   - Variables: `legal_custom` (`"legally and religiously recognized for households that can afford it"`), `inheritance_rule` (`"first-wife lineage holds precedence over concubines"`).
   - Entries (2 `On mention`): `Marriage Contracts & Dowries`, `Polygyny, Concubines & Household Rank`.

---

## 5. Store Architecture (`src/store/LibraryStore.mjs` + `SqliteStore.mjs`)

To keep `SqliteStore.mjs` (currently 8,507 lines) maintainable, place all template persistence logic in a dedicated `src/store/LibraryStore.mjs` owned by `SqliteStore` and instantiated with:
`{ db, runTransaction: (op) => this.#runTransaction(op), bumpChangeSeq: () => this.#bumpChangeSeq(), ruleDefaults, clock: () => new Date().toISOString(), getCampaign, listAllGlossaryEntries, getCharacter, getCharacterAvatar, loadCurrentCardEntries, listCampaignRules }`
*(Never passes raw `notifyChange` or opens independent SQLite transactions, preserving `SqliteStore`'s `#transactionDepth` and `#txBumpStack` commit-safe R2 sync invariant.)*

Exposed via concise delegating methods on `SqliteStore`.

### 5.1 Core Store Methods
- **World Templates:**
  - `seedStarterWorldTemplatesIfNeeded()` — called once at boot if `worldTemplatesSeeded` is unset.
  - `listWorldTemplates({ limit = 25, after = null, q = '' } = {})` — keyset-paginated (`updated_at DESC, id DESC`), optional case-insensitive search across `name`, `description`, `tags_json`; returns `{ items, total, nextCursor }` (exact codebase pagination convention). Each summary includes `id`, `builtinKey`, `name`, `description`, `tags`, `variableCount`, `entryCount`, `hasEncounterDefaults`, `hasRuleDefaults`, `createdAt`, `updatedAt`.
  - `getWorldTemplate(id)` — full template record (parsed `tags`, `variables`, `entries`, `defaults`) or `null`.
  - `createWorldTemplate(input)` / `updateWorldTemplate(id, patch)` / `deleteWorldTemplate(id)` / `duplicateWorldTemplate(id, { name } = {})`.
  - `restoreStarterWorldTemplates({ builtinKey = null, overwriteExisting = false } = {})` — returns `{ restoredIds, skippedKeys }`.
  - `saveWorldTemplateFromCampaign(campaignId, { name, description = '', tags = [], includeEncounters = false, includeRules = false } = {})`:
    - Reads all campaign glossary entries via `listAllGlossaryEntries(campaignId)`; fails loudly with `RangeError` if count exceeds 80 (no silent truncation).
    - When `includeEncounters` is true, copies `encounterConfig`'s `species`, `genders`, `ageBrackets`, `stances`, and `regionNotes` into `defaults.encounterDefaults`.
    - When `includeRules` is true, diffs `listCampaignRules(campaignId)` against `ruleDefaults.list()` and stores `{ ruleId, enabled }` for every rule whose `enabled` differs from the default.
    - Creates and returns the new `world_template`.
- **Character Templates:**
  - `listCharacterTemplates({ role = null, limit = 25, after = null, q = '' } = {})` — keyset-paginated (`updated_at DESC, id DESC`), optional `role` filter (`'player'` | `'cast'`), optional case-insensitive search across `label`, `name`, `aliases_json`; joins `character_template_avatars` (`updated_at`, `prompt`) so cards include `hasAvatar`, `avatarUpdatedAt`, `avatarPrompt` without loading blobs. Returns `{ items, total, nextCursor }`.
  - `getCharacterTemplate(id)` — full character template record + avatar metadata (`hasAvatar`, `avatarUpdatedAt`, `avatarPrompt`).
  - `createCharacterTemplate(input)` / `updateCharacterTemplate(id, patch)` / `deleteCharacterTemplate(id)` / `duplicateCharacterTemplate(id, { label, role } = {})`.
  - `getCharacterTemplateAvatar(templateId)` / `setCharacterTemplateAvatar(templateId, { mimeType, imageBlob, prompt })` / `deleteCharacterTemplateAvatar(templateId)` — reuses `AvatarImage` validation.
  - `saveCharacterTemplateFromCampaign(campaignId, characterId, { label = '', role = null } = {})`:
    - Reads campaign + character; derives default `label` (`"${character.name} (${campaign.title})"` trimmed to 120 chars if omitted) and `role` (`character.isPlayer ? 'player' : 'cast'` if omitted).
    - Strips `filedFactIds` from `card`.
    - Reads current `card_entries` via `loadCurrentCardEntries(campaignId, [characterId])`; fails loudly with `RangeError` if count exceeds 40 (matching `saveWorldTemplateFromCampaign`'s fail-loud rule; no silent truncation).
    - Copies the `character_avatars` row (if present) into `character_template_avatars` inside the same transaction.
- **Campaign Character Provenance:**
  - Add `'sourceTemplateId'` to `SqliteStore.Settings.WizardPlayerKeys`, `WizardCastKeys`, `WizardCharacterOptionalFields`, `Router.mjs` `POST /api/campaigns/:id/characters` allowed keys, and `SqliteStore.#mapCharacter` (`sourceTemplateId: row.source_template_id ?? null`).
  - Validate `sourceTemplateId` as either `null` or an existing `character_templates.id` on `createCharacter` and `createCampaignFromWizard`.

---

## 6. HTTP API (`src/http/Router.mjs` & `public/api.mjs`)

All write endpoints (`POST`, `PATCH`, `PUT`, `DELETE`) require CSRF validation (`#requireCsrf`) and pass through the existing mutation/LLM rate limits. All paginated list endpoints accept `limit`, `after` (`#parseCursorParam`), and `q`, returning `{ items, total, nextCursor }`.

### 6.1 World Templates Routes
- `GET /api/library/world-templates?limit=&after=&q=` -> `200 { items, total, nextCursor }`
- `POST /api/library/world-templates` -> `201 { template }`
- `POST /api/library/world-templates/restore-starters` -> `200 { restoredIds, skippedKeys }` (body: `{ builtinKey?, overwriteExisting? }`; matched **statically before `:id`** so `GET /api/library/world-templates/restore-starters` returns `405 Method Not Allowed`)
- `GET /api/library/world-templates/:id` -> `200 { template }` (or `404`)
- `PATCH /api/library/world-templates/:id` -> `200 { template }`
- `DELETE /api/library/world-templates/:id` -> `200 { deleted: true, id }`
- `POST /api/library/world-templates/:id/duplicate` -> `201 { template }`
- `POST /api/library/world-templates/:id/preview` -> `200 { resolved }` (body: `{ variableValues?, selectedEntryIds? }`; runs `WorldTemplate.resolve` without mutating DB)
- `POST /api/campaigns/:id/save-as-world-template` -> `201 { template }` (body: `{ name, description?, tags?, includeEncounters?, includeRules? }`)

### 6.2 Character Templates Routes
- `GET /api/library/characters?role=&limit=&after=&q=` -> `200 { items, total, nextCursor }`
- `POST /api/library/characters` -> `201 { characterTemplate }`
- `GET /api/library/characters/:id` -> `200 { characterTemplate }` (or `404`)
- `PATCH /api/library/characters/:id` -> `200 { characterTemplate }`
- `DELETE /api/library/characters/:id` -> `200 { deleted: true, id }`
- `POST /api/library/characters/:id/duplicate` -> `201 { characterTemplate }` (optional `{ label?, role? }`)
- `GET /api/library/characters/:id/avatar` -> `200` binary image with `Content-Type`, `ETag`, `Cache-Control` (shared HTTP avatar response helper with campaign character avatars; `304` on `If-None-Match`)
- `PUT /api/library/characters/:id/avatar` -> `200 { characterTemplate }` (base64 + `AvatarImage` validation, identical to campaign character avatar upload)
- `DELETE /api/library/characters/:id/avatar` -> `200 { characterTemplate }`
- `POST /api/library/characters/:id/avatar/generate` -> `200 { mimeType, dataBase64, model, prompt, usage }` (explicitly included in `Router`'s `isLlmRoute` check for the `30/min` LLM rate-limit bucket; calls `OpenRouterClient.generateImage` with `logContext` `campaignId: null`, `campaignTitle: null`, and logs spend with `campaignId: null`)
- `POST /api/campaigns/:id/characters/:charId/save-to-library` -> `201 { characterTemplate }` (body: `{ label?, role? }`)

### 6.3 AI Generation Reuse
Library editors reuse the existing standalone `/api/generator/*` routes and `WorldsApi` methods:
- `POST /api/generator/player` (`api.generatePlayer`) — Player Personas
- `POST /api/generator/character` (`api.generateCharacter`) — Cast Cards
- `POST /api/generator/character-field` (`api.regenerateCharacterField`) — per-field regeneration on both roles
- `POST /api/generator/glossary` (`api.generateGlossary`) — generating World Lore entries inside a World Template
- `POST /api/generator/encounter-config` (`api.generateEncounterConfig`) — generating weighted encounter pools (`species`, `genders`, `ageBrackets`, `stances`, `regionNotes`) inside a World Template

Passing `{ title, premise }` as `scenario` works with `CampaignGeneratorService` with zero new backend generator endpoints.

---

## 7. Frontend UI Architecture (`public/`)

### 7.1 Workspace Shell (`public/index.html`, `public/app.mjs`, `public/styles.css`)
- Add a **Library** toggle button in `#top-bar` beside `Builder` (`id="library-view-btn"`, `aria-pressed="false"`).
- Add `<section id="library-view" class="library-view is-hidden" aria-label="Library"></section>` inside `#app` alongside `.workspace-grid`.
- Track `#activeWorkspaceView` (`'play'` | `'library'`) in `WorldsApp`:
  - Switching to `'library'` calls `inspectorDrawer.setOpen(false)` (clearing any mobile backdrop), hides `.workspace-grid`, shows `#library-view`, disables Play-only top-bar controls (`#inspector-toggle-btn`, `#campaign-select`, `#new-campaign-btn`, `#edit-campaign-btn`), and preserves `ChatView` DOM, scroll position, and unsent `ComposerBar` draft.
  - `#syncDocumentIdentity` checks `#activeWorkspaceView` so the 10-second health poll never overwrites `"Library — Worlds"` back to the active campaign title while Library is open.
  - Switching back to `'play'` restores `.workspace-grid`, Play controls, and campaign title/favicon immediately.
- **Modal discipline:** Zero new large modals. All browsing, creating, editing, AI generation, and resolved-template preview happen inline inside `#library-view`. Only `ConfirmModal` (destructive deletes / overwrite-restore confirmation) and `AvatarEditorModal` (Canvas 2D zoom/crop & AI portrait generation) open as modals.

### 7.2 Reusable `AvatarEditorModal` Adapter (`public/components/AvatarEditorModal.mjs`)
- Extend `AvatarEditorModal.open(options)` to accept an optional `avatarAdapter`:
  `{ putAvatar(payload, opts), deleteAvatar(opts), generateAvatar(payload, opts), avatarUrl(entity) }`
  and allow `campaign = null` when `avatarAdapter` is provided.
- Route all generate/put/delete/URL calls inside `AvatarEditorModal` through `state.avatarAdapter` (defaulting to the existing campaign `api` methods + `#avatarUrlBuilder` when `avatarAdapter` is omitted so existing campaign call sites work unchanged).
- When `campaign === null`, pass `{ premise: character.card?.scenario || character.card?.personalitySummary || '', styleNotes: '' }` to `AvatarPromptBuilder.build`.

### 7.3 `LibraryView.mjs` (`public/components/LibraryView.mjs`)
Phone-first full-page workspace with:
- **Sub-navigation tabs:** `World Templates (N)` | `Player Personas (N)` | `Cast Cards (N)` (counts match server `total`).
- **Toolbar:** Search input (`?q=`, debounced), `+ New` primary button, and on **World Templates** tab a **Restore starters** secondary button.
- **Paginated card grid:** Displays cards with title/label, description/tags or portrait avatar + tier/name summary, entry/variable counts, and quick actions (`Edit`, `Duplicate`, `Delete`). **Load more** button when `nextCursor !== null`.
- **Inline editor switch:** Clicking `+ New` or `Edit` replaces the list pane inside `#library-view` with `WorldTemplateEditor` or `CharacterTemplateEditor` (with a `<- Back to Library` breadcrumb and `ConfirmModal` discard guard if dirty).

### 7.4 `WorldTemplateEditor.mjs` (`public/components/WorldTemplateEditor.mjs`)
Full-page inline editor structured in clean stacked cards:
- **Sticky action header:** `<- Back`, template title, **Preview resolved** toggle, **Cancel** (left) and **Save** (rightmost), plus **Duplicate** / **Delete** (`ConfirmModal`) on saved templates.
- **Identity card:** Name (`*` required), Description, Tags (comma-separated).
- **Editable Variables card:** Add/remove/edit variable rows (`key`, `label`, `type` select, `defaultValue`, `options` when `select`, `helpText`), showing a `[[key]]` token pill per variable.
- **World Lore Entries card:**
  - Inline **AI Generate Entries** collapsible bar (guidance prompt + count `1..8` + **Generate** button with immediate loading state & `AbortController`, calling `api.generateGlossary` and appending drafts into editor state).
  - Add-entry bar + editable entry cards (`term *`, `category`, `aliases`, `alwaysActive`, `defaultIncluded`, `definition *` with char counter, `secretNotes` with char counter, **Remove**).
- **Optional World Defaults card (collapsible):**
  - **Encounter Defaults:** Weighted label/weight lists for `species`, `genders`, `ageBrackets`, `stances` + `regionNotes`, plus inline **AI Generate** button calling `api.generateEncounterConfig`.
  - **Rule Toggles:** Tri-state selector (`Inherit` / `Force On` / `Force Off`) for rules fetched from `GET /api/protocol/defaults`.
- **Resolved Preview panel (inline toggle):** Renders input controls for each declared variable (pre-filled with defaults) and entry inclusion checkboxes; calls `POST /api/library/world-templates/:id/preview` for saved templates (or prompts to save first / runs lightweight validation) to display rendered `glossary_entries`, unresolved-placeholder warnings, and length-limit errors.

### 7.5 `CharacterTemplateEditor.mjs` (`public/components/CharacterTemplateEditor.mjs`)
Full-page inline editor for both Player Personas and Cast Cards:
- **Sticky action header:** `<- Back`, label, **Cancel** (left) and **Save** (rightmost), plus **Duplicate** / **Delete** (`ConfirmModal`) on saved templates.
- **Identity & Portrait card:**
  - Portrait thumbnail + **Edit Portrait** button (opens `AvatarEditorModal` with library `avatarAdapter`; disabled with clear inline hint until the template is saved once so it has an `id`).
  - `Role` toggle (`Player Persona` | `Cast Card`), `Library Label *`, `In-World Name *` (max 60), `Aliases`, `Tier` (`Main` | `Recurring`, shown when `role === 'cast'`), `Avatar Token` color & `Initials`.
- **AI Generation Help bar (inline collapsible):**
  - Optional `Setting / World Context` input (free text or quick-fill from an existing World Template's name + description), `Concept / Prompt` input, and **Generate Card** button (calls `api.generatePlayer` for `player` or `api.generateCharacter` for `cast` with loading state & abort, populating card fields + initial lorebook entries).
- **Character Sheet fields (2-column desktop / 1-column phone):**
  - All `CharacterCard` fields grouped into Appearance, Personality & Preferences, Sexuality & Boundaries, Voice & Speech Examples, Scenario & Notes — each key text field paired with a compact **AI Regen** button calling `api.regenerateCharacterField`.
- **Initial Lorebook Entries card (collapsible):**
  - Add/edit/remove initial `card_entries` (`kind`, `about` when `relationship`, `text`).

### 7.6 Save-to-Library Entry Points in Play View
- **Inspector -> World Lore tab (`GlossaryTab.mjs`):** Compact **Save as template** button in the tab header toggles a small inline form (`Name *`, `Description`, checkboxes `Include encounter defaults` and `Include rule toggles`, **Cancel** left / **Save template** rightmost). On success, displays a dismissible `AlertBanner` plus an inline **Open Library** button (calling `WorldsApp`'s workspace switcher, which closes the Inspector drawer cleanly and opens the saved template in Library).
- **Character Sheet (`CharacterModal.mjs`):** Pass `campaignTitle` into `CharacterModal.open()`. In View mode's `actionBar`, add a **Save to Library** button (for both Player and Cast characters) that toggles an inline label input (pre-filled with `"<Name> (<Campaign>)"`) + **Cancel** / **Save** action, posts to `POST /api/campaigns/:id/characters/:charId/save-to-library`, and shows a dismissible `AlertBanner` confirmation.

### 7.7 Styling & Screen Laws (`public/styles.css`)
- All new classes use existing Warm Ink / Warm Paper CSS custom properties (`--surface-*`, `--text-*`, `--border-*`, `--accent-*`) — zero inline `style` attributes and zero raw colors.
- Phone-first single-column stacking below `768px`, clean 2-column grids on desktop (`>= 900px`).
- Required fields marked with `<span class="required-marker" aria-hidden="true">*</span>`, `aria-invalid` on validation errors, visible keyboard focus rings, reduced-motion respected, and immediate disabled/loading labels on every network call.

---

## 8. Security & Edge Cases

1. **CSRF & Rate Limiting:** Every new `POST`/`PATCH`/`PUT`/`DELETE` route enforces `#requireCsrf`, existing mutation rate limits, and `isLlmRoute` on `POST /api/library/characters/:id/avatar/generate`.
2. **Input & Payload Bounds:** Strict key whitelists on JSON payloads, `GlossaryForbiddenPattern` / `MultilineForbiddenPattern` parity with `SqliteStore`, `EncounterConfig` bounds (`MaxLabelLength: 80`, `MaxWeight: 10000`), `AvatarImage` magic-byte/size/SSRF checks, `ScribeAnswer.Settings.MaxLabel` (60) + slug regex parity, and non-`"Narrator"` guards.
3. **XSS Safety:** All Library rendering uses DOM APIs (`textContent`, never `innerHTML`) and sanitized attribute bindings.
4. **No Recursive Placeholder Expansion / Prototype Pollution:** Single-pass regex + `Map` / `Object.hasOwn` lookup in `WorldTemplate.resolve`.
5. **Cascade & Provenance Safety:** Deleting a `character_template` sets `characters.source_template_id = NULL` (`ON DELETE SET NULL`) without touching any campaign character or its avatar. Deleting a `world_template` has zero effect on any campaign.
6. **Concurrency / Unsaved Edits:** `AbortController` cancels in-flight AI generation or search requests when switching tabs, navigating back, or closing editors; stale response sequence guards prevent out-of-order overwrites.

---

## 9. Verification & Test Plan

- **Unit & Store tests (`tests/library-store.test.mjs`):**
  - Fresh DB creation AND v14 -> v15 upgrade on an existing DB with characters + idempotency + `characters.source_template_id` FK `ON DELETE SET NULL`.
  - Starter seeding runs once, respects deletions across restarts, and `restoreStarterWorldTemplates` restores missing or explicitly overwritten starters without clobbering user edits by default.
  - `WorldTemplate` validation (bad variable keys, missing `select` options, duplicate terms, forbidden chars including `\t`/`\u2028`/`<`/`>`, unknown `defaults` keys, unknown `ruleId`, `EncounterConfig` max bounds) and `WorldTemplate.resolve` edge cases (single-pass non-recursive substitution, prototype-safe keys like `constructor`, unknown `[[key]]` warnings, resolved length/empty-alias errors).
  - `CharacterTemplate` validation (`name > 60`, bad `slug`, `"Narrator"` rejection, `filedFactIds` stripping, `role` / `tier` rules, `lorebookEntries` validation) and avatar CRUD + cascade delete.
  - `saveWorldTemplateFromCampaign` (> 80 glossary `RangeError`, optional `encounterDefaults`/rule diff) and `saveCharacterTemplateFromCampaign` (> 40 `card_entries` `RangeError`, avatar copy + `filedFactIds` strip + isolation after edit/delete).
  - `after` cursor pagination (`{ items, total, nextCursor }`), search filtering, and commit-safe `sync_meta.local_change_seq` / `onChange` firing.
- **HTTP API tests (`tests/library-http.test.mjs`):**
  - All `/api/library/world-templates/*`, `/api/library/characters/*`, static `restore-starters` route (`GET` -> `405`), avatar `GET`/`PUT`/`DELETE`/`POST generate` (ETag/304, magic-byte rejection, `isLlmRoute` rate limit, `prompt` in response), `POST /api/campaigns/:id/characters` with `sourceTemplateId`, and `/api/campaigns/:id/save-*` routes including CSRF rejection and 400/404/409 handling.
- **UI tests (`tests/library-ui.test.mjs`):**
  - `#top-bar` Play <-> Library switching preserves Play DOM & draft state, closes mobile Inspector backdrop, disables Play-only controls, and keeps `"Library — Worlds"` title across 10s health polls.
  - `LibraryView` tab switching, `after` pagination ("Load more"), search, and Restore starters.
  - `WorldTemplateEditor` CRUD, variable editing, AI glossary/encounter generation via `/api/generator/*`, resolved preview warnings/errors, Save rightmost / Cancel left, `ConfirmModal` delete.
  - `CharacterTemplateEditor` CRUD for both Player Personas and Cast Cards, AI card + per-field generation via `/api/generator/*`, `AvatarEditorModal` library adapter integration.
  - Save-to-Library inline flows in `GlossaryTab` (including **Open Library** jump) and `CharacterModal` View `actionBar`.
