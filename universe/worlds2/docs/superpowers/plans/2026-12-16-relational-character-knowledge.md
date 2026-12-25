# Relational Character Knowledge & Character-Scoped Intel — Implementation Plan

**Date:** 2026-12-16
**Spec:** [2026-12-16-relational-character-knowledge-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-16-relational-character-knowledge-design.md)
**Scope:** `/var/www/demo_stuff/universe/worlds/` (Schema v21, 3 Tasks)

---

## Task 1: Schema v21, Relational Join Tables, `EntryKind.Knowledge`, Store/Router/Brain/Import/Generator

### Exact Files & Changes

1. **[src/store/enums/EntryKind.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/enums/EntryKind.mjs)**
   - Add `Knowledge: 'knowledge'` to `EntryKind` and insert `'knowledge'` right after `'relationship'` in `AllValues`.
   - Add `case 'knowledge': return 'Knowledge';` in `EntryKind.label(value)`.

2. **[src/store/CardEntryRules.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/CardEntryRules.mjs)**
   - Insert `EntryKind.Knowledge` right after `EntryKind.Relationship` in `#RoundKinds` (keep `SingleSlotKinds` as `[EntryKind.Status, EntryKind.Relationship]`).
   - Add `KnowledgePrefix: 'Knows about '` to `Settings`.
   - `checkAbout(kind, about)`:
     - When `kind === EntryKind.Knowledge`:
       - `undefined` or `null` -> return `null`.
       - Non-string -> throw `TypeError(messages.notString(AboutField))`.
       - Trimmed empty string (`about.trim().length === 0`) -> return `null`.
       - Non-empty string -> validate with `CardEntryRules.findAboutProblem(about)` (throws `RangeError` if invalid, max `60` chars, single-line, no `<`/`>`), return `about.trim()`.
     - When `kind === EntryKind.Relationship`: unchanged (required non-empty).
     - All other kinds: unchanged (`about` must be absent/`null`).
   - `requestLine(entry)`:
     - If `entry.kind === EntryKind.Relationship`: `${Settings.RelationshipPrefix}${entry.aboutName}${Settings.LineSeparator}${entry.text}`.
     - If `entry.kind === EntryKind.Knowledge` and `typeof entry.aboutName === 'string' && entry.aboutName.trim().length > 0`: `${Settings.KnowledgePrefix}${entry.aboutName}${Settings.LineSeparator}${entry.text}`.
     - Else: `${EntryKind.label(entry.kind)}${Settings.LineSeparator}${entry.text}`.

3. **[src/store/schema.sql](file:///var/www/demo_stuff/universe/worlds/src/store/schema.sql)**
   - `glossary_entries`: remove `known_by_json TEXT NOT NULL DEFAULT '[]'`.
   - Add `glossary_entry_knowers`:
     ```sql
     CREATE TABLE IF NOT EXISTS glossary_entry_knowers (
       glossary_entry_id TEXT NOT NULL REFERENCES glossary_entries(id) ON DELETE CASCADE,
       character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
       PRIMARY KEY (glossary_entry_id, character_id)
     );
     CREATE INDEX IF NOT EXISTS idx_glossary_entry_knowers_character
       ON glossary_entry_knowers (character_id, glossary_entry_id);
     ```
   - Add `character_hidden_feature_knowers`:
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
   - `card_entries`: add `'knowledge'` to `kind CHECK (...)` and replace the `about_name` `CHECK` with:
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
   - `brain_proposals`: add `'knowledge'` to `kind CHECK (...)`.

4. **[src/store/SchemaUpgrades.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/SchemaUpgrades.mjs)**
   - Bump `SchemaUpgrades.Latest` from `20` to `21`.
   - Add Step `version: 21`:
     - Ensure `glossary_entry_knowers` + `idx_glossary_entry_knowers_character` exist.
     - If `SchemaUpgrades.hasColumn(db, 'glossary_entries', 'known_by_json')`:
       - Backfill `glossary_entry_knowers` from `glossary_entries.known_by_json`, keeping only valid `characters.id` rows matching `glossary_entries.campaign_id`.
       - Rebuild `glossary_entries` without `known_by_json`, recreating `idx_glossary_campaign_pos`.
     - Ensure `character_hidden_feature_knowers` + `idx_hidden_feature_knowers_knower` exist.
     - For every row in `characters`: parse `card_json`; if `Array.isArray(parsed.hiddenFeaturesKnownBy)`, insert valid same-campaign `knower_id <> subject_id` rows into `character_hidden_feature_knowers`; if `Object.hasOwn(parsed, 'hiddenFeaturesKnownBy')`, delete `parsed.hiddenFeaturesKnownBy` and update `characters.card_json`.
     - Rebuild `card_entries` and `brain_proposals` with `'knowledge'` in `kind CHECK` and the updated optional-`about` `CHECK` on `card_entries`, recreating `idx_card_entries_character_state` and `idx_brain_proposals_campaign_state`.

5. **[src/store/SqliteStore.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/SqliteStore.mjs)**
   - **Constructor FK safety for upgrades (`713–763`):**
     - Determine `existedBefore` and `needsUpgrade = existedBefore && storedVersion < SchemaUpgrades.Latest` before running `#runTransaction`.
     - If `needsUpgrade`, execute `PRAGMA foreign_keys = OFF;` before `#runTransaction`, execute `PRAGMA foreign_key_check;` inside the transaction after `SchemaUpgrades.steps` (throwing an `Error` if any violation rows are returned), and restore `PRAGMA foreign_keys = ON;` in a `finally` block after `#runTransaction`.
   - **Shared `card_json` serializer helper `#serializeCardForStore(card)`:**
     - Serializes `card.toObject()` with `hiddenFeaturesKnownBy` omitted. Used in all 4 write paths (`createCharacter`, `updateCharacter`, `setCardFiledFactIds`, `#applyBrainProposal`).
   - **Join-table helpers:**
     - `#replaceGlossaryKnowers(campaignId, glossaryEntryId, knowerIds)`: validates each ID is a non-empty string belonging to `campaignId` in `characters` (throws `RangeError` otherwise), deduplicates, replaces rows in `glossary_entry_knowers`.
     - `#replaceCharacterKnownGlossary(campaignId, characterId, glossaryEntryIds)`: validates each ID belongs to `campaignId` in `glossary_entries` (throws `RangeError` otherwise), deduplicates, replaces rows in `glossary_entry_knowers` for `character_id`.
     - `#replaceSubjectHiddenFeatureKnowers(campaignId, subjectCharacterId, knowerIds)`: ignores `knowerId === subjectCharacterId`, validates every other ID belongs to `campaignId` in `characters` (throws `RangeError` otherwise), deduplicates, replaces rows in `character_hidden_feature_knowers` for `subject_character_id`.
     - `#replaceKnowerHiddenFeatureSubjects(campaignId, knowerCharacterId, subjectIds)`: rejects `subjectId === knowerCharacterId` with `RangeError`, validates every ID belongs to `campaignId` in `characters` (throws `RangeError` otherwise), deduplicates, replaces rows in `character_hidden_feature_knowers` for `knower_character_id`.
   - **Hydration:**
     - `#hydrateCharacter` / `listCharacters`: query `character_hidden_feature_knowers` (`WHERE subject_character_id = ? ORDER BY knower_character_id ASC` -> `card.hiddenFeaturesKnownBy`, and `WHERE knower_character_id = ? ORDER BY subject_character_id ASC` -> `knownHiddenFeatureCharacterIds`) and `glossary_entry_knowers` (`WHERE character_id = ? ORDER BY glossary_entry_id ASC` -> `knownGlossaryIds`). Batch-load in `listCharacters` to avoid N+1 queries.
     - `#hydrateGlossaryEntry` / `listGlossaryEntries` / `listAllGlossaryEntries`: query `glossary_entry_knowers` (`WHERE glossary_entry_id = ? ORDER BY character_id ASC` -> `knownBy`). Batch-load in list queries.
   - **`createCharacter` / `updateCharacter`:**
     - Add `knownGlossaryIds` and `knownHiddenFeatureCharacterIds` to allowed patch/create keys.
     - Write `card.hiddenFeaturesKnownBy` to `character_hidden_feature_knowers` (subject side), `knownGlossaryIds` to `glossary_entry_knowers`, and `knownHiddenFeatureCharacterIds` to `character_hidden_feature_knowers` (knower side) inside the transaction.
   - **`createGlossaryEntry` / `updateGlossaryEntry`:**
     - Remove `known_by_json` from `INSERT`/`UPDATE` SQL; write `knownBy` via `#replaceGlossaryKnowers`.
   - **`createCardEntry` (`2135+`) & `#applyBrainProposal`:**
     - Handle `EntryKind.Knowledge` via `CardEntryRules.checkAbout(kind, about)` -> if non-null, link `about_character_id` when matching a campaign character (else `NULL`).
   - **`createCampaignFromWizard` (`6574–6815`):**
     - Add `knownHiddenFeatureCharacterIds` to `WizardPlayerKeys`, `WizardCastKeys`, and `WizardCharacterOptionalFields`.
     - Strip/defer `card.hiddenFeaturesKnownBy` and `knownHiddenFeatureCharacterIds` during individual `createCharacter` calls.
     - After all characters exist, build `characterLookup` map (by `id` and lowercased `slug`), resolve `{ id, slug }` (deduplicated; throw `RangeError` on unknown; ignore self in `card.hiddenFeaturesKnownBy`, reject self in `knownHiddenFeatureCharacterIds`), write join rows, and resolve `glossary[].knownBy` via `characterLookup` when creating glossary entries.
     - Re-hydrate `characters` before returning so callers see final `card.hiddenFeaturesKnownBy`, `knownGlossaryIds`, and `knownHiddenFeatureCharacterIds`.

6. **[src/store/CharacterTemplate.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/CharacterTemplate.mjs)**
   - In `validateInput` (`289–292`), force `hiddenFeaturesKnownBy: []` alongside `filedFactIds: {}` so saved templates never carry stale campaign character UUIDs.
   - In lorebook entry validation (`314+`), allow optional `about` for `EntryKind.Knowledge` (via `CardEntryRules.checkAbout`).

7. **[src/http/Router.mjs](file:///var/www/demo_stuff/universe/worlds/src/http/Router.mjs)**
   - Add `knownGlossaryIds` and `knownHiddenFeatureCharacterIds` to character `POST` (`1805–1820`) and `PATCH` (`2342–2356`) allowlists.
   - `POST /api/campaigns/:id/characters`: if `knownHiddenFeatureCharacterIds` is non-empty, snapshot affected subjects' `before.card` before `createCharacter`, sync the new character `K` into the Book first (`#syncCharacterInBook`), then re-sync each affected subject `S` via `#syncCharacterInBook` in the same transaction.
   - `PATCH /api/campaigns/:id/characters/:charId`: if `knownHiddenFeatureCharacterIds` is provided, compute symmetric difference against `freshExisting.knownHiddenFeatureCharacterIds`, snapshot affected subjects' `before.card` before `updateCharacter`, run `#syncCharacterInBook` on `character`, then run `#syncCharacterInBook` on each affected subject `S` inside the same transaction.
   - `DELETE /api/campaigns/:id/characters/:charId`: wrap in `this.#store.runTransaction(...)`; before `deleteCharacter`, snapshot all subjects `S` in `freshExisting.knownHiddenFeatureCharacterIds` (with `before.card`), delete `K`, then re-sync each affected subject `S` via `#syncCharacterInBook`.
   - `POST /api/campaigns/from-wizard` (`1580–1593`): two-pass Book sync (Pass 1: sync all character subjects so every `scribeSubjectId` exists; Pass 2: file card appearances for every character) so forward references (e.g. Frost -> Tralliska) populate `hiddenFeaturesAudience` cleanly.

8. **[src/brain/BrainRoundRequest.mjs](file:///var/www/demo_stuff/universe/worlds/src/brain/BrainRoundRequest.mjs), [src/brain/BrainRoundAnswer.mjs](file:///var/www/demo_stuff/universe/worlds/src/brain/BrainRoundAnswer.mjs), [src/brain/BrainRoundService.mjs](file:///var/www/demo_stuff/universe/worlds/src/brain/BrainRoundService.mjs)**
   - `BrainRoundRequest`: document `knowledge` kind and optional `about="topic or person"` in the prompt tag spec.
   - `BrainRoundAnswer`: accept optional `about` for `EntryKind.Knowledge` (empty -> `null`, non-empty validated via `CardEntryRules.findAboutProblem`), link `aboutName` on the proposal, and include `aboutName` in `isRepeat` comparison so two knowledge lines with identical text on different topics are distinct while identical `(kind, aboutName, text)` is dropped.
   - `BrainRoundService`: in `StorySlice` context assembly (`645–653`), collect `aboutIds` and `unlinkedNames` from `EntryKind.Knowledge` entries with `aboutName !== null` as well as `EntryKind.Relationship`.

9. **[src/import/ZetaPlotStructurer.mjs](file:///var/www/demo_stuff/universe/worlds/src/import/ZetaPlotStructurer.mjs) & [src/generator/CampaignGeneratorService.mjs](file:///var/www/demo_stuff/universe/worlds/src/generator/CampaignGeneratorService.mjs)**
   - Update lorebook generation prompts (`152`, `441`) and parsers (`1179`, `1638`) to allow `kind="knowledge"` with optional `about="..."` (empty -> `null`).

### Adversarial Breaking Tests (Task 1)
- Update `tests/store.test.mjs:13566-13621` to use real same-campaign characters for `hiddenFeaturesKnownBy`.
- **v20 -> v21 migration test:** Build a real v20 database containing: (a) glossary entries with valid same-campaign `known_by_json`, stale/orphaned IDs, cross-campaign IDs, and malformed JSON; (b) characters with `card_json.hiddenFeaturesKnownBy` including valid IDs, self-ID, stale IDs, and cross-campaign IDs; (c) `card_entries` with self-referential `replaces_entry_id` chains and `brain_proposals` referencing `card_entries(id)`. Open with `SqliteStore` (upgrading to v21) and prove: zero cascade data loss in `glossary_entry_knowers` and `brain_proposals`, `replaces_entry_id` preserved, `known_by_json` column removed, `hiddenFeaturesKnownBy` stripped from `card_json`, invalid/cross-campaign/self IDs dropped, `PRAGMA foreign_key_check` clean, `PRAGMA foreign_keys` restored to `1`.
- **Relational cascade & validation tests:** Delete a character -> verify `glossary_entry_knowers` and `character_hidden_feature_knowers` rows cascade; delete a glossary entry -> verify `glossary_entry_knowers` cascades; cross-campaign ID rejected with `RangeError` / HTTP `400`; self-link in `knownHiddenFeatureCharacterIds` rejected with `RangeError` / HTTP `400`.
- **Bidirectional Book & Pedant sync tests:** Edit knower `K`'s `knownHiddenFeatureCharacterIds` via `POST`/`PATCH`/`DELETE /characters` -> verify subject `S`'s Scribe Book fact `audience` updates immediately and `Pedant` / `StorySlice` reflects the new visibility; `from-wizard` with `player` Frost referencing `cast` Tralliska by slug -> verify Frost's Turn-0 hidden feature fact has Tralliska in `audience`!
- **`EntryKind.Knowledge` tests:** Create with character `about` (links `aboutCharacterId`), with non-character topic `about` (`aboutCharacterId === null`), with empty `""` / omitted `about` (`aboutName === null`), multi-slot coexistence on same topic, `CardEntryRules.requestLine` output (`Knows about ...` vs `Knowledge: ...`), `BrainRoundAnswer` repeat/optional-`about`/invalid-`about` rejection, `BrainRoundService` `StorySlice` inclusion, `CharacterTemplate` stripping `hiddenFeaturesKnownBy` and preserving `knowledge` `about`.

---

## Task 2: Frontend UI — Bidirectional `CharacterModal`, `LorebookSection`, Templates/Builder, `app.mjs`

### Exact Files & Changes

1. **[public/app.mjs](file:///var/www/demo_stuff/universe/worlds/public/app.mjs)**
   - Add `#allCampaignGlossary = []` and `#loadAllCampaignGlossary(campaignId)` (paginating through `api.listGlossary` like `#loadAllActiveCharacters`).
   - Pass `glossaryEntries: this.#allCampaignGlossary` to all 3 `this.#characterModal.open(...)` call sites (`716`, `1047`, `3511`).
   - After `CharacterModal` `onSave` succeeds (`753–781`), reload `#activeCharacters` and `#allCampaignGlossary` (and refresh visible `GlossaryTab` if open) and pass refreshed lists into `this.#characterModal.updateCharacter(...)`.
   - After `GlossaryTab` create/update/delete (`1562–1593`, `1644–1652`), refresh `#allCampaignGlossary` and `#activeCharacters`.

2. **[public/components/CharacterModal.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/CharacterModal.mjs)**
   - Accept `glossaryEntries` in `open(...)` and `updateCharacter(...)` (defaulting to `[]`).
   - Add `knowledge: 'Knowledge'` to `#LorebookKindLabels` and render `Knows about <aboutName>: <text>` / `Knowledge: <text>` in View mode lorebook list (`1658–1669`).
   - Track `knownGlossaryIds` and `knownHiddenFeatureCharacterIds` in `#buildValues` and form state.
   - Render a `"Knows about"` section in both View and Edit modes:
     - **Glossary deep knowledge (`knownGlossaryIds`):** checkbox list of campaign glossary entries with non-empty `deepNotes` (showing term + category badge; showing subtle `(via domain)` hint when matched by current `knowledgeDomains`, without disabling explicit toggle).
     - **Hidden features of other characters (`knownHiddenFeatureCharacterIds`):** checkbox list of other non-archived campaign characters with non-empty `card.hiddenFeatures` (excluding self).
     - Include both arrays in the `PATCH` / `POST` save payload.

3. **[public/components/LorebookSection.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/LorebookSection.mjs)**
   - Add `{ value: 'knowledge', label: 'Knowledge' }` right after `relationship` in `#Kinds`.
   - Update `LorebookSection.kindLabel(kind, aboutName)` (also used by `BrainTab`) to return `Knows about ${aboutName}` for `knowledge` with non-empty `aboutName`, else `'Knowledge'`.
   - Add optional `required = true` option to `#buildField` so `knowledge`'s `"Topic or person (optional)"` input (`maxLength = 60`) omits `<span class="required-marker">*</span>` and `required` / `aria-required="true"`.
   - Update `#submitForm` to include `about` for `knowledge` when trimmed non-empty (omit otherwise).

4. **[public/components/CharacterTemplateEditor.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/CharacterTemplateEditor.mjs), [public/components/BuilderCharactersSection.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/BuilderCharactersSection.mjs), [public/components/BuilderDraftState.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/BuilderDraftState.mjs)**
   - Add `'knowledge'` (`'Knowledge'`) to lorebook kind lists.
   - Allow optional `about` (`maxLength = 60`, no required marker, no required-`about` validation error) on `knowledge` in row display, add handler, `#mapLorebookEntries`, validation, and Save to Library.

5. **[public/styles.css](file:///var/www/demo_stuff/universe/worlds/public/styles.css)** (only if needed for any subtle `(via domain)` hint token; zero raw colors or inline styles).

### Adversarial Breaking Tests (Task 2)
- `CharacterModal`: toggling `knownGlossaryIds` and `knownHiddenFeatureCharacterIds` in Edit mode sends both arrays in payload; self is never listed in `knownHiddenFeatureCharacterIds`; characters with empty `hiddenFeatures` and glossary entries with empty `deepNotes` are filtered out; View mode renders `knowledge` lorebook entries both with and without `aboutName`, plus readable `"Knows about"` lists.
- `LorebookSection` + `BrainTab`: adding `knowledge` with empty `about` succeeds without required error and sends no `about`; adding with `about: "Silver-Skin"` sends `about: "Silver-Skin"`; `kindLabel('knowledge', 'Silver-Skin')` -> `'Knows about Silver-Skin'`, `kindLabel('knowledge', null)` -> `'Knowledge'`; required marker `*` absent on `knowledge` topic input and present on `relationship` person input.
- `BuilderDraftState` + `BuilderCharactersSection` + `CharacterTemplateEditor`: round-tripping `knowledge` entries with and without `about` preserves `about` without stripping or failing validation.

---

## Task 3: *Finally Unsealed* Seed, Lorebook Doc & Live Campaign Alignment

### Exact Files & Changes

1. **[universe/seed-plots/finally-unsealed-expanded.json](file:///var/www/demo_stuff/universe/seed-plots/finally-unsealed-expanded.json)**
   - Split `features` / `hiddenFeatures` (+ `hiddenFeaturesKnownBy` by slug) and clean leaked ages on **Frost Stormcrown** (`hiddenFeaturesKnownBy: ["tralliska-the-gray"]`), **Tralliska the Gray** (`hiddenFeaturesKnownBy: ["frost-stormcrown"]`), **Lord Evander Belmere**, **Astorion**, and **Bastian Hale**.
   - Add `knowledgeDomains` to all 15 characters per the agreed domain map (`pre_schism`, `arcane_theory`, `court_politics`, `martial_guild`, `underworld`, `church_doctrine`, `dwarven_craft`, `elven_heritage`).
   - Split the 10 specialist glossary entries into common `definition` + domain-gated `deepNotes` + `knowledgeDomains` (plus `knownBy` slugs where specific NPCs know them; `Cabal of the Returning Crown` gets `definition: ""` + `deepNotes` gated to `underworld`, `church_doctrine`, `arcane_theory` + `knownBy: ["bastian-hale", "astorion", "evander-belmere"]`).
   - Add concise character-scoped `kind: "knowledge"` lorebook entries for absent antagonists/allies (Astorion, Evander/Solene, Bastian Hale, Tralliska, Clara Veren, Edric Halloway) so their private intel loads only when they enter play.

2. **[universe/worlds/docs/FINALLY-UNSEALED-LOREBOOK.md](file:///var/www/demo_stuff/universe/worlds/docs/FINALLY-UNSEALED-LOREBOOK.md)**
   - Document the knowledge domain assignments and hidden-feature visibility boundaries cleanly.

3. **Live *Finally Unsealed* Campaign (`6cc6fbfa-0a00-4060-9b7d-715a62a7c082`)**
   - After Tasks 1 & 2 pass and the operator restarts the local server (so Schema v21 upgrades cleanly on startup), present exact `curl` PATCH/POST commands against `http://127.0.0.1:8768` (or run them only with the operator's explicit approval) to update Frost/Tralliska/Evander/Astorion/Bastian cards, assign `knowledgeDomains`, split glossary `deepNotes`/`knownBy`, and add NPC `knowledge` lorebook entries — preserving all in-play Scribe facts (`'Bob'`, `'Silver-Skin'` clothing shifts, `'defender'` mode).

### Verification (Task 3)
- Isolated temp-SQLite test importing the updated `finally-unsealed-expanded.json` via `SqliteStore.createCampaignFromWizard` + `ScribeService.fileCardAppearance`: prove zero import errors, Frost's Turn-0 `hiddenFeatures` fact is hidden from Morwen/Taryn/Lysandra/Sylphira and visible to Frost + Tralliska, Morwen gets common folklore without `arcane_theory` `deepNotes`, Taryn gets `arcane_theory` `deepNotes`, and Astorion's `knowledge` entries exist in `card_entries` and zero leak into `scribe_books`.
