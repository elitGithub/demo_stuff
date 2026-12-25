# Relational Character Knowledge & Character-Scoped Intel — Design

**Date:** 2026-12-16
**Scope:** `/var/www/demo_stuff/universe/worlds/` (Schema v21) + *Finally Unsealed* seed/live alignment
**Status:** Builder-reviewed (pending operator approval)

---

## 1. Problem & Goal

Today, per-character knowledge visibility is stored as denormalized JSON ID arrays without foreign keys and is only editable from the target side:

1. `glossary_entries.known_by_json` holds character IDs in a JSON string with no `ON DELETE CASCADE` and can only be edited from `GlossaryTab`, not from a character's modal.
2. `characters.card_json` stores `hiddenFeaturesKnownBy` as a JSON array with no `ON DELETE CASCADE` and can only be edited from the *subject* character's modal (e.g. Frost's card), not from the *knower*'s modal (e.g. Tralliska's card).
3. `card_entries` (character `<lorebook>`) has no dedicated `knowledge` kind for character-local `"Knows about <topic>: ..."` intel (such as an enemy NPC's briefing when they enter play), forcing operators to either overload `belief`/`relationship` or put NPC-private intel into world glossary/Book records.

**Goal:** Move both `knownBy` relationships into real SQLite join tables with `ON DELETE CASCADE`, add `EntryKind.Knowledge` (`'knowledge'`) to `card_entries` + `brain_proposals`, expose bidirectional `"Knows about..."` controls directly on `CharacterModal`, support slug resolution in wizard/seed imports, and then update *Finally Unsealed* (seed JSON + lorebook doc + live campaign).

---

## 2. Architecture & Schema (v21)

### 2.1 Relational Join Tables

1. **`glossary_entry_knowers`** (replaces `glossary_entries.known_by_json`):
   ```sql
   CREATE TABLE IF NOT EXISTS glossary_entry_knowers (
     glossary_entry_id TEXT NOT NULL REFERENCES glossary_entries(id) ON DELETE CASCADE,
     character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
     PRIMARY KEY (glossary_entry_id, character_id)
   );
   CREATE INDEX IF NOT EXISTS idx_glossary_entry_knowers_character
     ON glossary_entry_knowers (character_id, glossary_entry_id);
   ```
   - `glossary_entries` is rebuilt without `known_by_json` so the join table is the single source of truth.
   - Store validates same-campaign ownership on every write from either side (`glossary_entries.campaign_id === characters.campaign_id`); cross-campaign or unknown IDs throw `RangeError` (HTTP `400`).
   - Deterministic reads: `ORDER BY character_id ASC` when hydrating `entry.knownBy`, and `ORDER BY glossary_entry_id ASC` when hydrating `character.knownGlossaryIds`.

2. **`character_hidden_feature_knowers`** (replaces `characters.card_json.hiddenFeaturesKnownBy` in SQLite):
   ```sql
   CREATE TABLE IF NOT EXISTS character_hidden_feature_knowers (
     subject_character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
     knower_character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
     PRIMARY KEY (subject_character_id, knower_character_id),
     CHECK (subject_character_id <> knower_character_id)
   );
   CREATE INDEX IF NOT EXISTS idx_hidden_feature_knowers_knower
     ON character_hidden_feature_knowers (knower_character_id, subject_character_id);
   ```
   - All 4 `characters.card_json` write paths in `SqliteStore` (`createCharacter`, `updateCharacter`, `setCardFiledFactIds`, `#applyBrainProposal`) omit `hiddenFeaturesKnownBy` from `card_json`; `SqliteStore` hydrates `character.card.hiddenFeaturesKnownBy` from `character_hidden_feature_knowers WHERE subject_character_id = ? ORDER BY knower_character_id ASC` on read so `CharacterCard`, `CardFiling`, and `ScribeService` keep their existing in-memory contract unchanged.
   - `LibraryStore.saveCharacterTemplateFromCampaign` strips `hiddenFeaturesKnownBy: []` when saving a character template so old-campaign character UUIDs never leak into reusable templates.
   - Store validates same-campaign ownership on every write; unknown or cross-campaign IDs throw `RangeError` (HTTP `400`). Self-IDs are silently ignored when passed via a subject's own `card.hiddenFeaturesKnownBy` (backwards-compatible with existing callers) and rejected with `RangeError` when passed in `knownHiddenFeatureCharacterIds`.
   - Linking `(S, K)` in `character_hidden_feature_knowers` is permitted in the store even when `S.card.hiddenFeatures` is currently empty (UI hides `S` from the picker; `CardFiling` treats it as a no-op until `hiddenFeatures` is populated).
   - Deterministic reads: `ORDER BY knower_character_id ASC` for `card.hiddenFeaturesKnownBy`, and `ORDER BY subject_character_id ASC` for `character.knownHiddenFeatureCharacterIds`.
   - **Scribe Book Sync from Every Mutation Path:**
     - `PATCH /api/campaigns/:id/characters/:charId` (subject edit): editing `card.hiddenFeaturesKnownBy` on subject `S` triggers `#syncCharacterInBook(campaignId, S, beforeCard)` (existing path).
     - `PATCH /api/campaigns/:id/characters/:charId` (knower edit): editing `knownHiddenFeatureCharacterIds` on knower `K` computes the symmetric difference of subject IDs (added + removed), snapshots each affected subject's `before.card` before `updateCharacter`, then runs `#syncCharacterInBook(campaignId, updatedSubject, beforeSubjectCard)` for every affected subject inside the same transaction.
     - `POST /api/campaigns/:id/characters` (new character as knower): if `knownHiddenFeatureCharacterIds` is non-empty, snapshot each affected subject `S`'s `before.card` before `createCharacter`, sync the new character `K` into the Book first (so `K.scribeSubjectId` exists), then re-sync each affected subject `S` via `#syncCharacterInBook` inside the same transaction.
     - `DELETE /api/campaigns/:id/characters/:charId`: wrap the entire delete in `this.#store.runTransaction(...)` — before deleting `K`, snapshot all subjects `S` that have `(S, K)` in `character_hidden_feature_knowers` (plus their `before.card`); delete `K` (cascading the join rows); then re-sync each affected subject `S` via `#syncCharacterInBook` inside the same transaction so no stale `scribeSubjectId` remains in `audience`.
     - `POST /api/campaigns/from-wizard`: match `ZetaPlotImporter.mjs` — if any created character has appearance fields to file (or a Book exists), sync all character subjects first so every character has a `scribeSubjectId`, then run `fileCardAppearance` for every character in a second pass so forward references (e.g. `player` Frost known by `cast` Tralliska) resolve cleanly.

### 2.2 Character Lorebook `EntryKind.Knowledge`

- Add `EntryKind.Knowledge = 'knowledge'` with `EntryKind.label('knowledge') -> 'Knowledge'`.
- Rebuild `card_entries` and `brain_proposals` in Schema v21 to include `'knowledge'` in `kind CHECK (...)`.
- Update `card_entries` `about_name` / `about_character_id` constraint:
  ```sql
  CHECK (
    (kind = 'relationship' AND about_name IS NOT NULL AND length(trim(about_name)) > 0)
    OR (kind = 'knowledge' AND (
      (about_name IS NULL AND about_character_id IS NULL)
      OR (about_name IS NOT NULL AND length(trim(about_name)) > 0)
    ))
    OR (kind NOT IN ('relationship', 'knowledge') AND about_name IS NULL AND about_character_id IS NULL)
  )
  ```
- **Multi-slot:** `knowledge` is NOT in `CardEntryRules.Settings.SingleSlotKinds` (a character can hold multiple distinct `knowledge` entries, including multiple facts about the same topic).
- **Optional `about` validation (`CardEntryRules.checkAbout`):**
  - For `EntryKind.Knowledge`: `undefined`, `null`, or empty/whitespace-only strings normalize to `null` (so UI empty inputs and `about=""` LLM tags never violate SQLite `CHECK`); non-string/non-null values throw `TypeError`; non-empty strings are validated via `findAboutProblem` (respecting `MaxAboutLength = 60`, single-line, no angle brackets).
  - When `about` matches a campaign character (name/alias), `about_character_id` links to that character; when it names a place/faction/artifact, `about_character_id` stays `NULL` while `about_name` stores the label.
  - `SqliteStore.editCardEntry` (`PATCH /entries/:entryId`) keeps `about` immutable after creation (matching `relationship` — `Router.#Entry.EditKeys` stays `['text']`; retire + re-add to change topic).
- **Formatting in `<lorebook>` (`CardEntryRules.requestLine(entry)`):**
  - With `aboutName`: `Knows about <aboutName>: <text>`
  - Without `aboutName`: `Knowledge: <text>`
- **Prompt payload:** Rendered inside that character's `<lorebook>` block in `CharacterBrain` only when that character speaks (0 tokens when absent; never enters `scribe_books`).
- **BrainRound & Import/Generator support:**
  - `CardEntryRules.Settings.RoundKinds` includes `EntryKind.Knowledge` right after `EntryKind.Relationship`.
  - `BrainRoundRequest` documents `<add kind="knowledge" about="optional topic">...</add>`.
  - `BrainRoundAnswer` accepts and validates optional `about` for `EntryKind.Knowledge` (via `findAboutProblem` when non-empty, normalizing empty to `null`) and includes `aboutName` in `isRepeat` comparison.
  - `BrainRoundService` collects `aboutIds` / `unlinkedNames` for `StorySlice.build` from both `EntryKind.Relationship` and `EntryKind.Knowledge` entries where `aboutName !== null`.
  - `ZetaPlotStructurer` and `CampaignGeneratorService` update both their LLM prompts and XML/JSON parsers to allow optional `about` on `kind="knowledge"`.

### 2.3 Character DTO & API Contract

- **Character DTO** (returned by `GET /api/campaigns/:id/characters`, `GET /api/campaigns/:id/characters/:charId`, `POST`, `PATCH`):
  - Keeps `card.hiddenFeaturesKnownBy: readonly string[]` (hydrated from `character_hidden_feature_knowers WHERE subject_character_id = ?`).
  - Adds `knownGlossaryIds: readonly string[]` (hydrated from `glossary_entry_knowers WHERE character_id = ?`).
  - Adds `knownHiddenFeatureCharacterIds: readonly string[]` (hydrated from `character_hidden_feature_knowers WHERE knower_character_id = ?`).
- **Glossary Entry DTO** (unchanged external shape):
  - Keeps `knownBy: readonly string[]` (hydrated from `glossary_entry_knowers WHERE glossary_entry_id = ?`).
- **Write endpoints & allowlists:**
  - Add `knownGlossaryIds` and `knownHiddenFeatureCharacterIds` to `Router` `POST` and `PATCH /api/campaigns/:id/characters` allowlists, and to `SqliteStore.createCharacter` / `SqliteStore.updateCharacter` allowlists.
  - `POST` / `PATCH /api/campaigns/:id/glossary` continue accepting `knownBy` (writing to `glossary_entry_knowers`; unknown/cross-campaign character IDs return `400`).
  - If a single `PATCH` passes both `card.hiddenFeaturesKnownBy` (subject = `id`) and `knownHiddenFeatureCharacterIds` (knower = `id`), they touch disjoint rows (`subject <> knower`), so both apply cleanly in one transaction.
- **Wizard / Seed Import (`SqliteStore.createCampaignFromWizard`):**
  - Add `knownHiddenFeatureCharacterIds` to `WizardPlayerKeys`, `WizardCastKeys`, and `WizardCharacterOptionalFields` (do NOT add `character.knownGlossaryIds` to wizard payloads — glossary entries have no wizard IDs/slugs; wizard/seed payloads declare glossary knowers via `glossary[].knownBy`).
  - Strip/defer `card.hiddenFeaturesKnownBy` and `knownHiddenFeatureCharacterIds` while inserting characters so forward references do not fail FK checks.
  - After all characters are created, resolve `{ id, slug }` references (case-insensitive trimmed slug, deduplicated) for `card.hiddenFeaturesKnownBy` (ignoring self-ref), `knownHiddenFeatureCharacterIds` (rejecting self-ref with `RangeError`), and `glossary[].knownBy`. Unknown identifiers throw `RangeError`.
  - Insert join rows and re-hydrate the returned `characters` array so `Router` (`from-wizard`) and `ZetaPlotImporter` pass resolved `hiddenFeaturesKnownBy` into `ScribeService.fileCardAppearance`.

### 2.4 Schema v21 Migration & Foreign-Key Safety (`SqliteStore.mjs` + `SchemaUpgrades.mjs`)

- **Critical SQLite FK safety:** In `SqliteStore` constructor, when upgrading an existing database (`existedBefore && storedVersion < SchemaUpgrades.Latest`):
  1. Execute `PRAGMA foreign_keys = OFF` **before** `#runTransaction(...)` (SQLite forbids toggling `foreign_keys` inside a transaction).
  2. Inside the transaction, run `schemaSql` and `SchemaUpgrades` steps (so `DROP TABLE glossary_entries` / `DROP TABLE card_entries` cannot cascade-delete backfilled `glossary_entry_knowers` or `brain_proposals` rows, and self-referential `replaces_entry_id` copies cleanly).
  3. Before committing, run `PRAGMA foreign_key_check` and throw if any violation row is returned.
  4. In a `finally` block after the transaction commits/rolls back, restore `PRAGMA foreign_keys = ON`.
- **Step 21 operations (`SchemaUpgrades.Latest = 21`):**
  1. Ensure `glossary_entry_knowers` + `idx_glossary_entry_knowers_character` exist.
  2. Guarded by `SchemaUpgrades.hasColumn(db, 'glossary_entries', 'known_by_json')`: backfill `glossary_entry_knowers` from `glossary_entries.known_by_json` (valid same-campaign `characters.id` only; drop invalid JSON, stale, or cross-campaign IDs), then rebuild `glossary_entries` without `known_by_json` preserving all other columns, `CHECK` constraints, and `idx_glossary_campaign_pos`.
  3. Ensure `character_hidden_feature_knowers` + `idx_hidden_feature_knowers_knower` exist.
  4. For each `characters` row, parse `card_json`; if `hiddenFeaturesKnownBy` exists, backfill `character_hidden_feature_knowers` (valid same-campaign `characters.id` where `knower_id <> subject_id`) and rewrite `card_json` without `hiddenFeaturesKnownBy`.
  5. Rebuild `card_entries` and `brain_proposals` with `'knowledge'` in `kind CHECK` and the updated optional-`about` `CHECK` on `card_entries`, preserving all rows, FKs, and indexes (`idx_card_entries_character_state`, `idx_brain_proposals_campaign_state`).

### 2.5 Frontend UI (`CharacterModal`, `LorebookSection`, `CharacterTemplateEditor`, `BuilderCharactersSection`, `BuilderDraftState`, `GlossaryTab`, `app.mjs`)

- **`app.mjs`:**
  - Add `#loadAllCampaignGlossary(campaignId)` (paginating to collect all entries, matching `#loadAllActiveCharacters`) because `#loadGlossary` only holds one filtered 25-item page.
  - Pass `glossaryEntries` into all 3 `characterModal.open(...)` sites, refresh both `#activeCharacters` and cached glossary entries after `CharacterModal` `onSave` and after `GlossaryTab` create/update/delete mutations, and pass updated lists into `CharacterModal.updateCharacter`.
- **`CharacterModal` (View & Edit modes):**
  - Update View mode lorebook `#LorebookKindLabels` and rendering to display `knowledge` (`Knows about <aboutName>: ...` / `Knowledge: ...`).
  - Add a `"Knows about"` section (View mode readable lists + Edit mode responsive checkbox grids):
    1. **Glossary deep knowledge** (`knownGlossaryIds`): lists campaign glossary entries with non-empty `deepNotes` (showing term + category badge, plus a subtle note if already granted by matching `knowledgeDomains`).
    2. **Other characters' hidden features** (`knownHiddenFeatureCharacterIds`): lists other non-archived campaign characters with non-empty `card.hiddenFeatures` (excluding self).
  - Keep existing `"Hidden features known by"` on the Appearance section (`card.hiddenFeaturesKnownBy`).
- **`LorebookSection` (and `BrainTab`):**
  - Add `{ value: 'knowledge', label: 'Knowledge' }` to `#Kinds`.
  - Update `LorebookSection.kindLabel` (shared with `BrainTab`) to return `Knows about <aboutName>` when `kind === 'knowledge'` and `aboutName` is present, else `'Knowledge'`.
  - Add `required` parameter to `#buildField` so `knowledge`'s `"Topic or person (optional)"` input (`maxLength = 60`) omits `<span class="required-marker">*</span>` and `required`/`aria-required="true"`.
  - Update `#submitForm` to include `about` for `knowledge` when non-empty.
- **`CharacterTemplateEditor`, `BuilderCharactersSection`, `BuilderDraftState`:**
  - Add `'knowledge'` to allowed lorebook kinds with optional `about` (`maxLength = 60`, no required-`about` error), preserving `about` in row display, add handler, `#mapLorebookEntries`, validation, and Save to Library.
- **`GlossaryTab`:**
  - Unchanged UI behavior (reads/writes `entry.knownBy`), now backed by `glossary_entry_knowers`.

---

## 3. Contract Matrix (Producer -> Consumer -> Persistence/Migration -> Templates/Importers/UI -> Verification)

| Contract | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| `glossary_entry_knowers` (`entry.knownBy` <-> `character.knownGlossaryIds`) | `GlossaryTab` (`POST/PATCH /glossary`), `CharacterModal` (`POST/PATCH /characters`), `createCampaignFromWizard` (`glossary[].knownBy` slug/ID) | `GlossaryMatcher.selectForCharacter` (via `entry.knownBy`), `CharacterModal`, `GlossaryTab` | `glossary_entry_knowers` join table (`ON DELETE CASCADE`); v21 runs with `foreign_keys = OFF` + `foreign_key_check`, migrates `known_by_json` & drops column | `SqliteStore.createCampaignFromWizard` resolves slugs; `BuilderDraftState` + `GlossaryTab` + `CharacterModal` + `app.mjs` (`#loadAllCampaignGlossary`) | Unit tests: v20->v21 migration (valid + orphan/cross-campaign strip, no cascade wipe), cascade delete of character/entry, bidirectional save from both endpoints, same-campaign validation, `GlossaryMatcher` gating |
| `character_hidden_feature_knowers` (`card.hiddenFeaturesKnownBy` <-> `character.knownHiddenFeatureCharacterIds`) | Subject `CharacterModal` (`card.hiddenFeaturesKnownBy`), Knower `CharacterModal` (`knownHiddenFeatureCharacterIds`), `createCampaignFromWizard` (slug/ID) | `CardFiling` -> `ScribeService.fileCardAppearance` -> `ScribeReplay` / `StorySlice` / `PedantService`, `CharacterModal` | `character_hidden_feature_knowers` join table (`ON DELETE CASCADE`, `CHECK subject <> knower`); v21 migrates `card_json.hiddenFeaturesKnownBy` & strips from all 4 `card_json` write paths + `LibraryStore` template save | `createCampaignFromWizard` defers & resolves slugs; `Router` two-pass `from-wizard` Book sync + `POST`/`PATCH`/`DELETE` transactional subject re-sync; `CharacterModal` + `app.mjs` | Unit tests: v20->v21 migration, update `tests/store.test.mjs` dummy IDs to real characters, cascade delete + Book audience re-sync, knower `POST`/`PATCH`/`DELETE` updates subject Book & Pedant `DOES NOT KNOW`, forward-ref `from-wizard` sync, self/cross-campaign rejection |
| `EntryKind.Knowledge` (`'knowledge'`, optional `about`) | `LorebookSection`, `BrainRoundService` / `BrainRoundAnswer`, `CampaignGeneratorService`, `ZetaPlotStructurer`, `createCampaignFromWizard`, `CharacterTemplateEditor`, `BuilderCharactersSection` | `CardEntryRules.requestLine` -> `CharacterBrain` `<lorebook>`, `BrainRoundRequest`, `BrainRoundService` (`StorySlice`), `BrainTab` | `card_entries` & `brain_proposals` v21 rebuild (`foreign_keys = OFF` + `foreign_key_check`) adding `'knowledge'` + optional `about_name`/`about_character_id` `CHECK` | `EntryKind.mjs`, `CardEntryRules.mjs`, `SqliteStore.mjs`, `Router.mjs`, `BrainRoundRequest/Answer/Service`, `ZetaPlotStructurer`, `CampaignGeneratorService`, `LorebookSection`, `CharacterModal`, `CharacterTemplateEditor`, `BuilderCharactersSection`, `BuilderDraftState` | Unit tests: v20->v21 migration preserving `brain_proposals` & `replaces_entry_id`, `knowledge` with `about` (char match, topic, empty->null), multi-slot coexistence, `requestLine` formatting, BrainRound propose/repeat/accept/StorySlice, UI optional-`about` + template/builder preservation |
| *Finally Unsealed* Data Alignment | Seed JSON + Lorebook doc + Operator-approved live HTTP API updates | Live *Finally Unsealed* campaign & new imports | Seed file (`finally-unsealed-expanded.json`) + live campaign via HTTP API | Splits Frost/Tralliska/Evander/Astorion/Bastian `features` vs `hiddenFeatures` + ages; assigns `knowledgeDomains`, glossary `deepNotes` + `knownBy`, and NPC `knowledge` lorebook entries | Temp-SQLite import test of updated `finally-unsealed-expanded.json` verifying zero errors, expected join rows, and `hiddenFeatures` Book privacy |

---

## 4. Implementation Wave Split

- **Task 1 (Schema v21 + Store + Scribe/Router/Brain + Import/Generator):**
  - `schema.sql`, `SchemaUpgrades.mjs`, `EntryKind.mjs`, `CardEntryRules.mjs`, `SqliteStore.mjs`, `LibraryStore.mjs`, `Router.mjs`, `BrainRoundRequest.mjs`, `BrainRoundAnswer.mjs`, `BrainRoundService.mjs`, `ZetaPlotStructurer.mjs`, `CampaignGeneratorService.mjs` + exhaustive tests (including updating `tests/store.test.mjs` dummy knower IDs).
- **Task 2 (Frontend UI — Bidirectional `CharacterModal`, `LorebookSection`, Templates/Builder, `app.mjs`):**
  - `CharacterModal.mjs`, `LorebookSection.mjs`, `CharacterTemplateEditor.mjs`, `BuilderCharactersSection.mjs`, `BuilderDraftState.mjs`, `app.mjs`, `styles.css` (if needed) + UI tests.
- **Task 3 (*Finally Unsealed* Seed & Live Campaign Alignment):**
  - Update [finally-unsealed-expanded.json](file:///var/www/demo_stuff/universe/seed-plots/finally-unsealed-expanded.json) & [FINALLY-UNSEALED-LOREBOOK.md](file:///var/www/demo_stuff/universe/worlds/docs/FINALLY-UNSEALED-LOREBOOK.md); verify clean import in temp SQLite; output (or run on approval) live HTTP PATCH updates for the active *Finally Unsealed* campaign.

---

## 5. Non-Goals

- Not moving `knowledge_domains_json` or `aliases_json` into separate tables in this wave (plain string tag lists, not foreign-keyed character relations).
- Not changing `ScribeReplay` or `GlossaryMatcher` runtime filtering logic (they already filter server-side per speaker using the hydrated DTOs).
- Not touching `local/worlds.sqlite` directly; live campaign updates happen only after operator approval via the app's HTTP API (or UI).
