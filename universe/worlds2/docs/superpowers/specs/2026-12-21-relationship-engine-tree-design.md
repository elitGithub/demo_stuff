# Relationship Engine Tree & BrainRound Continuity — Design Spec

Date: 2026-12-21
Scope: `universe/worlds` (`RP #41` / `GF-25`, `GF-29`, `GF-04` BrainRound side)
Status: Approved (2026-12-21, with all 10 Section 6 calls locked; see Section 9 for plan-time amendments)

## 1. Summary & Root Cause

Live playtesting on *Finally Unsealed* (`6cc6fbfa`, Turns `#194`–`#341`, recorded in `docs/GAMEPLAY-FINDINGS-LEDGER.md`) exposed four linked defects in how Worlds stores, evolves, and delivers interpersonal relationships:

1. **Overwrite-only single-line lorebook relationships (`GF-25`):** `card_entries` (`kind = 'relationship'`) allows one current 500-character line per pair (`src/store/CardEntryRules.mjs:30`, `src/store/schema.sql:255-262`). Each Brain Round replaces that line whole with whatever happened in the last scene (`BrainRoundRequest.mjs:89`, `BrainRoundAnswer.mjs:122-140`). In Taryn Greymark's lorebook, the operator's standing baseline (*"Constant source of grey hairs; spends half every delve begging Syph not to touch mysterious levers"*) and every interim moment were overwritten and lost from prompt context.
2. **Split-brain duplicate relationship stores:** Relationships live simultaneously in `card_entries` (`kind = 'relationship'`, written by `BrainRound`, read only by `CharacterBrain` — never by `Director`) and in `character_relationships` (`R#`, one flat `stance` sentence per pair, written by `WorldStateExtractorService`, read by `Narrator`, `CharacterBrain`, and `PedantService`, while `Director` receives no relationship data at all today). Neither store carries typed attitudes, strength, visibility per facet, or accumulated turning points, and the two drift out of sync.
3. **Emotional amnesia & generic voice snap-back (`GF-29`):** At Turn `#327`, Lysandra snapped back to brisk, commanding noblewoman (*"you are on sacks and hauling"*, `<thoughts>` *"Frost's compliance is noted"*) with no trace of the `#309` firelight vulnerability scene 18 turns earlier. Both the `#327` `Director` direction and Lysandra's prompt lacked the `#309` beat because `character_relationships` held only the carcass moment, `Director` received no relationships, and `CharacterBrain` only receives current-scene history. Furthermore, `BrainRoundService.mjs:1232` calls `WitnessFilter.selectWitnessedBeats` without `includeOwnMindPacket: true`, so a character's own saved `<thoughts>` never feed her relationship evolution.
4. **Premature knowledge & stale wants in `BrainRound` (`GF-04`, BrainRound side):** `SpeakerLabel.line` (`src/engine/SpeakerLabel.mjs:38`) already passes every beat through `PrivateThoughts.forBeat`, so unspoken player `((...))` thoughts are stripped; however, `BrainRoundRequest` carries no explicit rule against promoting unshared stealth/non-observed narration into beliefs/knowledge/relationship shifts or keeping already-completed wants (e.g., Lysandra's `#208` *"Get the brute-glands onto Corve's scales"* after Corve's shop was already settled). *(The `book_pass` `TOLD` leak on `F768` stays in `RP #40`.)*

**Architectural shift:** Replace the split flat-string relationship stores with a single SQLite **3-table qualitative relationship tree** per directed pair (`from -> to`): slow-moving Root (`bond` + `temperature`), typed per-facet attitudes (`RF#` with `strength`, `status`, per-facet `visibility`, and `pinned`), and append-only chronological Milestones (`RM#` with `weight`, optional `facet_id`, per-milestone `visibility`, and `pinned`). Split ownership cleanly by `from` entity (`BrainRound` owns Main Cast outgoing trees; `WorldStateExtractorService` owns Recurring Cast, Walk-on NPC, and Scribe Subject outgoing trees), wire `Director.planTurn` to read the full tree and emit optional `refs="RF#,RM#"` + `focus="..."` on `<direction>`, and have deterministic code pull the resolved, epistemically filtered rows straight into `CharacterBrain`'s `[Stage note]`.

---

## 2. Inherited Rulings & Locked Operator Rulings

### Inherited Rulings (Do Not Re-Open)
- **Canonical directed pairs & epistemic join tables (`RP #36` / `RP #37`):** `character_relationships` (`R#`) already uses canonical directed `(from_kind, from_ref, from_label) -> (to_kind, to_ref, to_label)` keys across Cast (`character`), Encounter NPCs (`npc`), and Scribe Subjects (`subject`), with `public`/`hidden` visibility, knower join tables, `pinned` protection, and `turns.world_state_before_json` rollback snapshots. Oaths, bargains, and debts remain separate in `character_pacts` (`P#`).
- **Epistemic boundary (`Character Brain` + `RP #36`):** `Direction` (author intent) stays operator-only (read only by `BrainRound`). One character's private inner feelings never enter another character's or the `Narrator`'s prompt; `Director` may read private character state (same pattern as `src/engine/SceneWants.mjs`) solely to steer `<direction>`, never copying private feelings into `<situation>` or `<narrator>`.
- **No unreviewed AI card/lorebook mutation (`Character Brain`):** When `autoApply` is `false`, `BrainRound` changes wait in `Book -> Brain` for operator approval.

### Locked Operator Rulings (2026-12-21)

| Fork | Decision | Summary |
|---|---|---|
| Fork 1 | **Option A** | **Single unified SQLite relationship store.** Upgrade `character_relationships` into the tree root and retire `EntryKind.Relationship` from `card_entries`, migrating existing entries into the tree. |
| Fork 2 | **Option A** | **3-table qualitative tree per directed pair:** Root (`character_relationships` `R#`: `bond` + `temperature`), Facets (`relationship_facets` `RF#`: 10 typed attitudes with `strength`, `status`, per-facet `visibility` + knowers, `pinned`), Milestones (`relationship_milestones` `RM#`: append-only turning points with `day`, `scene_number`, `turn_seq`, `summary`, `weight`, optional `facet_id`, per-milestone `visibility` + knowers, `pinned`). |
| Fork 3 | **Option A (+ Preset Seeding)** | **Split ownership by `from` entity:** Main Cast outgoing trees owned exclusively by `BrainRound` (now receiving saved own `<thoughts>` via `includeOwnMindPacket: true` and carrying `GF-04` non-observation + anti-stale-want rules). Recurring Cast, Walk-on NPCs, and Scribe Subjects owned by `WorldStateExtractorService`. Preset/authored relationships (e.g., Tralliska the Gray -> Frost: former lovers, currently brother/sister relationship) seeded directly into the relationship tables at campaign creation across Builder, Templates, Generator, Zeta Importer, and `from-wizard` seeds, protected by `pinned`. |
| Fork 4 | **Option A (Deterministic Code Pull)** | `Director` reads full relationship trees (public + private facets of active/remote/mentioned cast) with `RF#`/`RM#` codes and emits optional `refs="RF#,RM#"` + `focus="..."` on `<direction>`. Deterministic code resolves cited `RF#`/`RM#` rows from SQLite, strictly enforces epistemic visibility (target `CharacterBrain` receives a row only if `from` is herself, or `public`, or she is in `knowers`), and injects them beside `focus` inside `[Stage note]`. `CharacterBrain` also reads her full outgoing `<relationships>` tree in `system`. `Narrator` receives `public` relationship nodes only. |
| Fork 5 | **Option A** | **Zero-loss Schema v27 upgrade + optional batched LLM restructure:** DB open performs a deterministic zero-loss merge of `character_relationships` + `card_entries` `relationship` chains (preserving `R#`, knowers, `pinned`, earliest operator baseline -> `bond`, latest distinct text -> `temperature`, replaced history -> `relationship_milestones`). An optional one-shot batched Preview/Apply **Restructure relationships** LLM pass (SSE progress, `RP #37` pattern) in Inspector splits migrated prose into clean `bond` + typed `RF#` facets + `RM#` milestones. |
| Fork 6 | **Option A (+ UI Overhaul Ruling)** | Shared editing in both `Book -> Memory -> Relations & Pacts` (`RelationsSubTab.mjs`) and `CharacterModal` / Builder / Character Templates via one shared `RelationshipsSection.mjs` component; `BrainRound` relationship tree proposals queue in unified `Book -> Brain` (`brain_proposals` + Accept/Edit/Drop/Accept All) when `autoApply = false`. **UI Overhaul note:** In Wave 2C, the relationship tree gets a dedicated full screen (recorded in `MAJOR-TASKS-LEDGER.md`). |

---

## 3. Anti-Goals (A Build That Does Any of These Fails)

- Adding a per-turn relationship Thinker or extra per-turn LLM call.
- Adding numeric RPG meters (`trust: 73`, `affection: -2`, etc.) to the schema or prompts.
- Letting `WorldStateExtractorService` mutate outgoing relationships whose `from` entity is an active Main Cast character (`tier === 'main' && !isPlayer && !archived`).
- Leaking another character's `hidden` facet or milestone into a `CharacterBrain` prompt via `Director` `refs="..."` or into `Narrator`'s `<relationships>` block.
- Writing `BrainRound` relationship proposals straight to the relationship tables when `autoApply` is `false`.
- Losing any existing `card_entries` `relationship` version history during Schema v27 upgrade.
- Breaking Solo campaigns (Solo keeps its existing flow with no `BrainRound` and no `Director` `<direction>` cast routing).
- Duplicating the relationship tree editor form across `CharacterModal`, `BuilderCharactersSection`, and `CharacterTemplateEditor` instead of sharing `RelationshipsSection.mjs`.
- Including `book_pass` `TOLD` bug fixes (`GF-04` Scribe/BookPass side) or `GF-16` story-drive changes inside this wave.
- Leaving `stance` references behind in `WorldStateMigrationService.mjs`, `ScribeWorldStateBridge.mjs`, `PedantService.mjs`, or `InspectorDrawer.mjs`.

---

## 4. Contract Seam Matrix

| Layer | File(s) | Producer -> Consumer Contract | Change in This Wave |
|---|---|---|---|
| Frozen Enums | `src/store/enums/RelationshipFacetKind.mjs` (new), `RelationshipFacetStrength.mjs` (new), `RelationshipFacetStatus.mjs` (new), `RelationshipMilestoneWeight.mjs` (new), `ProposalAction.mjs`, `ReplyLogAction.mjs`, `EntryKind.mjs`, `CardEntryRules.mjs` | Frozen TitleCase enums (`AllValues`, `label()` throwing `RangeError`, plus `isValid()` on the 4 new enums — note existing enums like `EntryKind`/`ProposalAction` omit `isValid`). `EntryKind.Relationship` retired from `CardEntryRules.RoundKinds` and `SingleSlotKinds`. | Add 4 relationship enums; add 5 `ProposalAction` values (`rel_root`, `rel_facet_add`, `rel_facet_update`, `rel_facet_fade`, `rel_milestone`); add `ReplyLogAction.RelationshipRestructure` + `RelationshipRestructureRepair`; retire `relationship` from `CardEntryRules` and `card_entries`. |
| Persistence & Schema v27 | `src/store/schema.sql`, `src/store/SchemaUpgrades.mjs`, `src/store/WorldStateStore.mjs`, `src/store/SqliteStore.mjs` | Schema **v27**: upgraded `character_relationships` (`bond`, `temperature`, `needs_review`, `round_character_id`, `stance` dropped), new `relationship_facets` (`RF#`), `relationship_facet_knowers`, `relationship_milestones` (`RM#`), `relationship_milestone_knowers`, widened `world_state_counters`, `campaigns.relationships_restructured_at`, `character_templates.preset_relationships_json`, widened `brain_proposals` (`payload_json` + new actions), rebuilt `card_entries` / `brain_proposals` `CHECK` constraints. | Atomic v27 zero-loss merge of `card_entries` `relationship` chains (resolving subjects via `ScribeReplay.run` on `scribe_books.book_json`); clean FK handling under `PRAGMA foreign_keys = OFF`; `SUBSTR(code, prefixLen + 1)` counter allocation for `RF#`/`RM#`; snapshot/restore including legacy pre-v27 `stance` remap; `syncEntityLabel` + `cleanupDeletedCharacter` for new knower tables; `#mapCampaign` exposes `relationshipsRestructuredAt`; `finishBrainRoundCharacter`, `#readBrainProposalFit`, `#applyBrainProposal`, `#mapBrainProposal`, `listPendingBrainProposals`, `acceptBrainProposal`, `acceptAllBrainProposals` updated. |
| Producers & Legacy Bridges | `src/brain/BrainRoundRequest.mjs`, `src/brain/BrainRoundAnswer.mjs`, `src/brain/BrainRoundService.mjs`, `src/scribe/WorldStateExtractorService.mjs`, `src/scribe/WorldStateMigrationService.mjs`, `src/scribe/ScribeWorldStateBridge.mjs` | `BrainRound` owns Main Cast outgoing trees (reads own `<thoughts>`, emits `[#seq]` prefixes for `turn="..."`, carries `GF-04` rules, emits XML `<rel_*>` tags). `WorldStateExtractorService` owns Recurring/NPC/Subject outgoing trees and rejects Main Cast outgoing mutations. `WorldStateMigrationService` and `ScribeWorldStateBridge` migrate from `stance` to `bond` (+ `temperature` summary). | New `<rel_root>`, `<rel_facet>`, `<rel_facet_update>`, `<rel_facet_fade>`, `<rel_milestone>` XML grammar + updated `RepairLines`/`DraftRepairLines`; `BrainRoundAnswer.read` receives relationship context (`worldState`/resolver/trees); `BrainRoundService.mjs:663-674` reads outgoing `character_relationships` instead of `EntryKind.Relationship`; `WorldStateExtractorService` JSON ops (`root`, `facet_add`, `facet_update`, `facet_fade`, `milestone`, `reveal`/`conceal` for `R#`/`RF#`/`RM#`); `WorldStateMigrationService` writes `bond` instead of `stance`; `ScribeWorldStateBridge` formats `bond` (+ `temperature`). |
| Consumers & Deterministic Ref Pull | `src/engine/WorldStateSlice.mjs`, `src/engine/StorySlice.mjs`, `src/engine/Director.mjs`, `src/engine/CharacterBrain.mjs`, `src/engine/TurnEngine.mjs`, `src/scribe/PedantService.mjs` | `WorldStateSlice.select` adds `relationshipsPublicOnly` (for `Narrator`) and returns node-filtered trees with milestone cap; `WorldStateSlice.formatForPrompt` reuses existing `includeIds` (no rename) to emit `R#`/`RF#`/`RM#` codes; `StorySlice.build` adds `includeWorldStateIds` option; `WorldStateSlice.resolveDirectionRefs` resolves `RF#`/`RM#` with strict target-viewer epistemic check. `Director.planTurn` receives new `relationshipsText` input and emits optional `refs` + `focus` on `<direction>`. `CharacterBrain` receives outgoing/visible `<relationships>` in `system` + resolved `refs`/`focus` in `[Stage note]`. `TurnEngine` preserves `refs`/`focus` across all 4 direction/regeneration sites + `mindPacket.direction`. `PedantService` checks `R#`/`RF#`/`RM#`, handles hidden facets/milestones on `public` roots in `hiddenForViewer`, and resolves `Told`/`Ruled` preserving `temperature`. | Ship producer (`Director`) and consumers (`TurnEngine` + `CharacterBrain`) together. `Narrator` keeps existing item/pact scoping and adds `relationshipsPublicOnly: true`. |
| One-Shot Batched Restructure | `src/scribe/RelationshipRestructureService.mjs` (new), `src/server.mjs` | Preview/Apply/Dismiss service using `RP #37` batched SSE pattern over campaigns with `relationships_restructured_at IS NULL`. Zero transcript reads; reads only existing relationship roots + migrated prose milestones + entity roster. | Decoupled `4000+6000` logic budget, batches of `8` pairs, 1-shot `FormatRepair`, 100% pair coverage, atomic `apply()` updating `bond`/`temperature`/facets/milestones and setting `relationships_restructured_at`. |
| Presets, Templates & Importers | `src/store/CharacterTemplate.mjs`, `src/store/LibraryStore.mjs`, `src/store/WorldTemplate.mjs`, `src/store/SqliteStore.mjs` (`WizardCastKeys` + `createCampaignFromWizard`), `src/generator/CampaignGeneratorService.mjs`, `src/import/ZetaPlotStructurer.mjs`, `src/import/ZetaPlotImporter.mjs`, `public/components/BuilderDraftState.mjs` | Shared preset DTO (`toLabel`, `bond`, `temperature`, `visibility`, `pinned`, `facets[]`, `milestones[]`). `LibraryStore` persists `character_templates.preset_relationships_json`. `BuilderDraftState` validates/edits cast `presetRelationships[]` (while `BuilderDraft.mjs` stays opaque). `Router.mjs:2054,2075-2082` accepts `presetRelationships` and converts legacy `lorebookEntries` `kind: 'relationship'` *before* calling `CardEntryRules.checkAbout`. `createCampaignFromWizard` uses a dedicated name/alias lookup (separate from strict `id`/`slug` `characterLookup`) in pass 2 to seed `R#`/`RF#`/`RM#`. | Tralliska the Gray -> Frost (and any authored preset) lands directly in `character_relationships` + `relationship_facets` + `relationship_milestones` with `pinned: true`. Existing `character_templates.lorebook_entries_json` and `campaign_builder_drafts.draft_json` legacy `relationship` entries converted in Schema v27. |
| HTTP API & Frontend UI | `src/http/Router.mjs`, `public/api.mjs`, `public/app.mjs`, `public/components/RelationshipsSection.mjs` (new), `public/components/RelationsSubTab.mjs`, `public/components/InspectorDrawer.mjs`, `public/components/CharacterModal.mjs`, `public/components/BuilderCharactersSection.mjs`, `public/components/CharacterTemplateEditor.mjs`, `public/components/LorebookSection.mjs`, `public/components/BrainTab.mjs`, `public/styles.css` | Keeps existing `GET /api/campaigns/:id/relationships` combined `{ relationships, relationshipsTotal, pacts, pactsTotal, page, pactPage, pageSize }` shape and `PUT /api/campaigns/:id/relationships` (keeping `#requireEnsembleCampaign` guard), adding facet/milestone sub-routes and SSE restructure routes. One shared `RelationshipsSection.mjs` for `CharacterModal`, `BuilderCharactersSection`, and `CharacterTemplateEditor`. `RelationsSubTab.mjs` renders expandable tree cards + Restructure banner/modal. `InspectorDrawer.mjs:5917` displays `bond` instead of `stance`. `BrainTab.mjs` adds all 5 `rel_*` action constants and renders structured proposal cards. `LorebookSection.mjs` drops `Relationship` from kind selector. | Clean up `Router.mjs:1003` (`Relationship: 'relationship'`) and `SqliteStore.mjs:514` (`relationshipTaken`). Dedicated Relationship Tree screen queued for UI Overhaul Wave 2C. |
| Verification | `tests/relationship-tree-store.test.mjs` (new), `tests/relationship-restructure.test.mjs` (new), `tests/brain.test.mjs`, `tests/world-state-store.test.mjs`, `tests/world-state-migration.test.mjs`, `tests/world-state-extractor.test.mjs`, `tests/engine.test.mjs`, `tests/scribe.test.mjs`, `tests/relational-knowledge.test.mjs`, `tests/solo-store.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/generator.test.mjs`, `tests/store.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/library-store.test.mjs`, `tests/builder-drafts-store.test.mjs` | Isolated temp/in-memory SQLite tests exercising every seam and break-it cases (real `#309 -> #327` arc survival, cross-character `refs` leak denial, v27 merge of `card_entries` + `brain_proposals` + `character_templates` + `campaign_builder_drafts`, `RF#`/`RM#` counter parsing, `GF-04` non-observation/anti-stale-want, Main Cast extractor block, preset seeding, pinned protection). | Zero code-law hits via `audit-js-diff.mjs`. |

---

## 5. Component Design

### 5.1 Frozen Enums (`src/store/enums/`)

Each new enum uses `Object.freeze`, `AllValues`, `label(value)` throwing `RangeError`, and `isValid(value)` (matching newer enums in `src/store/enums/`; older enums like `EntryKind` and `ProposalAction` omit `isValid`):

- **`RelationshipFacetKind`:** `Likes` (`'likes'`), `Loves` (`'loves'`), `Desires` (`'desires'`), `Trusts` (`'trusts'`), `Respects` (`'respects'`), `Protects` (`'protects'`), `Distrusts` (`'distrusts'`), `Resents` (`'resents'`), `Hates` (`'hates'`), `Fears` (`'fears'`).
- **`RelationshipFacetStrength`:** `Faint` (`'faint'`), `Steady` (`'steady'`), `Deep` (`'deep'`).
- **`RelationshipFacetStatus`:** `Active` (`'active'`), `Faded` (`'faded'`).
- **`RelationshipMilestoneWeight`:** `Core` (`'core'`), `Notable` (`'notable'`).
- **`ProposalAction` additions** (`src/store/enums/ProposalAction.mjs`):
  - Keep `Add`, `Replace`, `Retire`, `Field`.
  - Add `RelRoot` (`'rel_root'`), `RelFacetAdd` (`'rel_facet_add'`), `RelFacetUpdate` (`'rel_facet_update'`), `RelFacetFade` (`'rel_facet_fade'`), `RelMilestone` (`'rel_milestone'`).
- **`ReplyLogAction` additions** (`src/openrouter/ReplyLogAction.mjs`):
  - `RelationshipRestructure` (`'relationship_restructure'`), `RelationshipRestructureRepair` (`'relationship_restructure_repair'`).
- **`EntryKind.Relationship` retirement:**
  - Remove `EntryKind.Relationship` from `CardEntryRules.Settings.RoundKinds` and `SingleSlotKinds`.
  - `CardEntryRules.checkAbout` and `CardEntryRules.requestLine` handle `EntryKind.Knowledge` only.
  - Keep `'relationship'` label fallback in `EntryKind.mjs` only if needed for display of historical log exports; `card_entries` `CHECK` constraint in Schema v27 rejects new `kind = 'relationship'` inserts.

### 5.2 Schema v27 DDL (`src/store/schema.sql` & `src/store/SchemaUpgrades.mjs`)

Upgrade `SchemaUpgrades.Latest` from `26` to `27` (mirror in `src/store/schema.sql`). **Watch-out:** `SqliteStore.mjs:1138` executes `schema.sql` *before* `SchemaUpgrades.steps` run (`line 1140`), so any new index in `schema.sql` on an existing table must only reference pre-existing columns (e.g., `idx_char_rels_from` uses `(campaign_id, from_kind, from_ref)`, which already exist). Rebuild tables using the existing `PRAGMA foreign_keys = OFF` (`SqliteStore.mjs:1084`) + temp table copy + `PRAGMA foreign_key_check` (`SqliteStore.mjs:1150`) pattern.

```sql
-- New columns on existing tables
ALTER TABLE campaigns ADD COLUMN relationships_restructured_at TEXT;
ALTER TABLE character_templates ADD COLUMN preset_relationships_json TEXT NOT NULL DEFAULT '[]';

-- Rebuilt character_relationships (R# root; stance column dropped)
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

-- Existing character_relationship_knowers kept unchanged (ON DELETE CASCADE)

-- New relationship_facets (RF#)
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

-- New relationship_milestones (RM#)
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

-- Widened world_state_counters CHECK
-- counter_kind IN ('item', 'relationship', 'pact', 'relationship_facet', 'relationship_milestone')

-- Rebuilt card_entries: 'relationship' removed from kind CHECK and about CHECK

-- Rebuilt brain_proposals:
-- action IN ('add', 'replace', 'retire', 'field', 'rel_root', 'rel_facet_add', 'rel_facet_update', 'rel_facet_fade', 'rel_milestone')
-- kind CHECK removes 'relationship'
-- new nullable column: payload_json TEXT
```

**Deterministic Zero-Loss v27 Upgrade Algorithm (`SchemaUpgrades.mjs`):**
1. Rebuild `character_relationships`, copying `stance -> bond`, `temperature = ''`, `needs_review = 0`, `round_character_id = NULL`, preserving `id`, `code`, `visibility`, `pinned`, `source_turn_id`, `created_at`, `updated_at`, and `character_relationship_knowers`.
2. Create `relationship_facets`, `relationship_facet_knowers`, `relationship_milestones`, `relationship_milestone_knowers`.
3. Rebuild `world_state_counters` with widened `counter_kind` `CHECK`.
4. Read all `card_entries` where `kind = 'relationship'` grouped by `(campaign_id, character_id, targetKey)` ordered by `created_at ASC, position ASC, id ASC`. Because there is no `subjects` SQLite table, load each campaign's `scribe_books.book_json` and replay via `ScribeReplay.run` (matching v24 in `SchemaUpgrades.mjs:1508`) to supply Scribe subjects alongside `characters` and `encounter_npcs` for `WorldStateEntityResolver`:
   - **If no `character_relationships` row exists for `(from -> to)`:** create one (`R#`), using the earliest entry's `text` as `bond` (`pinned = 1` if `author === 'operator'`, `visibility = 'hidden'`, default knower = `from`). If more than one entry exists in the chain, set the latest `current` entry's `text` as `temperature` (if different from `bond`).
   - **If a `character_relationships` row already exists:** if the earliest `card_entries` row has `author === 'operator'`, move existing `bond` to a `notable` milestone (if distinct) and set `bond` to the operator baseline; set `temperature` to the latest `current` entry's `text` (if distinct from `bond`).
   - **For every intermediate/replaced/retired entry in the chain** (plus any entry displaced from `bond`/`temperature`): insert a `relationship_milestones` (`RM#`) row with `weight = 'notable'` (`'core'` if `author === 'operator'`), `visibility = 'hidden'`, `pinned = author === 'operator' ? 1 : 0`, `summary = entry.text`, `created_at = entry.created_at`.
   - Preserve `needs_review = 1` on the root if any `current` `card_entries` row had `needs_review = 1`.
5. **Clean `brain_proposals` + `card_entries` BEFORE rebuilding both tables** (critical because `PRAGMA foreign_keys = OFF` disables `ON DELETE CASCADE`):
   - Delete ALL `brain_proposals` rows where `kind = 'relationship'` **or** `entry_id IN (SELECT id FROM card_entries WHERE kind = 'relationship')` (in **all** states — `pending`, `accepted`, and `dropped` — so neither the tightened `kind CHECK` nor `PRAGMA foreign_key_check` can fail). *(See Author's Call #3.)*
   - Clear self-referencing pointers: `UPDATE card_entries SET replaces_entry_id = NULL WHERE replaces_entry_id IN (SELECT id FROM card_entries WHERE kind = 'relationship')`.
   - Delete migrated `kind = 'relationship'` rows from `card_entries`.
   - Rebuild `card_entries` with `'relationship'` removed from both `kind CHECK` and the `about_name` `CHECK`.
   - Rebuild `brain_proposals` with the 5 new `action` values, `'relationship'` removed from `kind CHECK`, and nullable `payload_json TEXT`.
6. **Convert template & draft JSON:**
   - Migrate any `lorebookEntries` element with `kind === 'relationship'` inside `character_templates.lorebook_entries_json` into `character_templates.preset_relationships_json` (`{ toLabel: about, bond: text, temperature: '', visibility: 'hidden', pinned: true, facets: [], milestones: [] }`).
   - Migrate any cast member's `lorebookEntries` element with `kind === 'relationship'` inside `campaign_builder_drafts.draft_json` into that cast member's `presetRelationships[]`.
7. Set `campaigns.relationships_restructured_at = created_at` for campaigns with zero relationship rows; leave `NULL` for campaigns with any migrated row so the Inspector banner invites the operator to run **Restructure relationships**.
8. Seed `world_state_counters` for `relationship_facet` and `relationship_milestone` at `0` (or max allocated suffix).
9. New campaigns (`SqliteStore.createCampaign`) set `relationships_restructured_at = created_at`.

### 5.3 `WorldStateStore.mjs` & `SqliteStore.mjs` Contracts

- **Validation limits & counter allocation:**
  - `MaxBondLength: 600` (matches existing `MaxStanceLength` at `WorldStateStore.mjs:44`), `MaxTemperatureLength: 600`, `MaxFacetTextLength: 400`, `MaxMilestoneSummaryLength: 600` (matches `MaxBondLength` / legacy `MaxStanceLength` so displaced v26 stances restore cleanly from snapshots).
  - `#allocateCode` (`WorldStateStore.mjs:451`): replace hardcoded `SUBSTR(code, 2)` with `SUBSTR(code, ?)` passing `CodePrefixes[kind].length + 1` so `RF#` and `RM#` parse from index 3 instead of yielding `'F1'`/`'M1' -> 0`.
- **Delta types (`WorldStateStore.DeltaType`):**
  - Replace `RelationSet` with `RelationRoot`, `RelationFacetAdd`, `RelationFacetUpdate`, `RelationFacetFade`, `RelationMilestone`.
  - Extend `RelationReveal` / `RelationConceal` (`WorldStateStore.mjs:1802`) and `addKnower` (`WorldStateStore.mjs:1469`) to accept `RF#` and `RM#` alongside `I#`, `R#`, `P#`.
- **Tree reads:**
  - `listRelationships(campaignId, options)` returns root rows enriched with `knowers`, `facets[]` (with `knowers`), and `milestones[]` (with `knowers`), ordered deterministically (active facets before faded, grouped by `RelationshipFacetKind` order; `core` milestones + recent `notable` milestones newest first).
  - `getRelationshipTree(campaignId, idOrCode)`, `getFacet(campaignId, idOrCode)`, and `getMilestone(campaignId, idOrCode)`.
- **Tree writes:**
  - `upsertRelationship(campaignId, input)` requires non-empty `bond`, optional `temperature` (default `''`), optional `needsReview`/`roundCharacterId`. Respects `pinned` when `respectPinned: true`. Legacy `stance` key rejected loudly once callers migrate.
  - `createFacet`, `updateFacet`, `fadeFacet`, `deleteFacet`.
  - `createMilestone`, `updateMilestone`, `deleteMilestone`.
- **Snapshots & rollback:**
  - `captureSnapshot(campaignId)` includes `relationshipFacets[]` and `relationshipMilestones[]` (each with `knowers`).
  - `restoreSnapshot(campaignId, snapshot)` handles pre-v27 snapshots *before* `#assertPlainObject` (`WorldStateStore.mjs:1956, 2006`) by normalizing missing `relationshipFacets`/`relationshipMilestones` to `[]` and mapping legacy `rawRel.stance -> rawRel.bond` (with `temperature: ''`, `needsReview: false`, `roundCharacterId: null`) only inside snapshot restore. Deletes children before parents and inserts parents before children inside `#runTx`.
- **Entity sync & deletion:**
  - `syncEntityLabel(campaignId, kind, ref, newLabel)` (`WorldStateStore.mjs:2198`) additionally updates `relationship_facet_knowers.knower_label` and `relationship_milestone_knowers.knower_label`.
  - `cleanupDeletedCharacter(campaignId, characterId)` (called from `SqliteStore.deleteCharacter` at line `4268`) additionally deletes `relationship_facet_knowers` and `relationship_milestone_knowers` rows matching `('character', characterId)`.
- **`SqliteStore` campaign & proposal seams:**
  - `#mapCampaign` (`SqliteStore.mjs:10065`) and `Router.mjs:3837` expose `relationshipsRestructuredAt`.
  - `finishBrainRoundCharacter` (`SqliteStore.mjs:3197-3232`): `insertProposalStmt` and the `autoApply` `proposalRow` include `payload_json`.
  - `#readBrainProposalFit` (`SqliteStore.mjs:10659-10697`): branch all 5 `rel_*` actions to check target relationship/facet existence and `pinned` protection instead of falling through to `SELECT * FROM card_entries`.
  - `#applyBrainProposal` (`SqliteStore.mjs:10706`): handles `rel_root`, `rel_facet_add`, `rel_facet_update`, `rel_facet_fade`, `rel_milestone` atomically via `this.#worldState`, returning `{ refusal: null, entryId: null, relationshipId }` (callers check `entryId === null && relationshipId !== null`).
  - `#mapBrainProposal` (`SqliteStore.mjs:10800`) and `listPendingBrainProposals` (`SqliteStore.mjs:3962-4010`): parse/return `payload` and populate `currentText` from the targeted root/facet when applicable.
  - `acceptBrainProposal` (`SqliteStore.mjs:3860`): accepts optional `{ text, bond, temperature }` so `rel_root` can edit `bond` and `temperature` independently without ambiguity; single-text actions (`rel_facet_add`, `rel_facet_update`, `rel_milestone`) accept `{ text }`. Returns `{ proposal, entry, relationship }` (with `entry: null` for `rel_*` proposals and `relationship: null` for card proposals).
  - `acceptAllBrainProposals` (`SqliteStore.mjs:3945`): wrap `#applyBrainProposal` in `try/catch` for `RangeError`/`TypeError` (matching `autoApply` at `line 3239`) so one stale/invalid relationship proposal marks itself skipped/refused instead of rolling back the whole batch.

### 5.4 Producers & Legacy Bridges

**Ownership rule (shared helper `isMainCastOwner`):**
A directed relationship `(from_kind, from_ref)` is **BrainRound-owned** iff `from_kind === 'character'` and that character exists with `tier === CharacterTier.Main && !isPlayer && !archived`. All other outgoing pairs (`tier === 'recurring'`, `from_kind === 'npc'`, `from_kind === 'subject'`) are **Extractor-owned**.

#### A. `BrainRoundService`, `BrainRoundRequest`, `BrainRoundAnswer` (Main Cast)
1. **Saved `<thoughts>` input (BrainRound only, NOT `BrainSummaryRequest`):**
   - `BrainRoundService.#witnessedTurns` (`src/brain/BrainRoundService.mjs:1228-1233`) accepts `{ includeOwnMindPacket = false }` and passes it to `WitnessFilter.selectWitnessedBeats` (`true` for the main `BrainRound` call, `false` for `BrainSummaryRequest` at `line 1264` so summaries stay factual past-tense).
   - `#turnsText` accepts `{ includeTurnSeq = false, includeOwnThoughts = false }`: for `BrainRound`, prefix each turn with `[#${turn.seq}] ` (grounding `<rel_milestone turn="...">`) and append `[private thought: ...]` on the character's own beats with non-empty `mindPacket.thoughts`. `SpeakerLabel.line` already runs `PrivateThoughts.forBeat` (`SpeakerLabel.mjs:38`), keeping unspoken player `((...))` thoughts stripped.
2. **`GF-04` rules in `BrainRoundRequest.Settings.Rule`:**
   - **Non-observation boundary:** *"Do not record facts, beliefs, knowledge, or relationship shifts from events framed as unseen, silent, or unshared by another character (including stealth actions or unrevealed items) unless this character plainly witnessed or was told them in `<witnessed>`."*
   - **Anti-stale-want:** *"Before proposing or keeping a `want`, check `<story_state>` and `<witnessed>` to confirm the goal has not already been completed or superseded; retire completed wants."*
3. **Relationship tree section in `BrainRoundRequest` & `BrainRoundService`:**
   - Update `BrainRoundService.mjs:663-674` (currently filtering `EntryKind.Relationship` for `StorySlice.build` `aboutIds`/`unlinkedNames`) to collect targets from the character's outgoing `character_relationships` rows.
   - Replace `EntryKind.Relationship` lines in `<lorebook>` with a dedicated `<relationships>` section showing this character's outgoing `R#` trees (`bond`, `temperature`, `RF#` facets with `[pinned]`/`[public|hidden]`, `core` + recent `notable` `RM#` milestones).
   - Update `BrainRoundService.mjs:59-63` (`RepairLines` / `DraftRepairLines`) to document the 5 `<rel_*>` tags.
4. **XML answer grammar & `BrainRoundAnswer.read`:**
   ```xml
   <rel_root to="Frost Stormcrown" bond="optional updated standing bond" temperature="optional current emotional carryover"/>
   <rel_facet to="Frost Stormcrown" kind="trusts" strength="faint|steady|deep" visibility="hidden|public">one short line</rel_facet>
   <rel_facet_update id="RF3" strength="deep" visibility="hidden">updated short line</rel_facet_update>
   <rel_facet_fade id="RF2"/>
   <rel_milestone to="Frost Stormcrown" weight="core|notable" facet="RF3" visibility="hidden|public" turn="309">one concise turning point</rel_milestone>
   ```
   - Extend `BrainRoundAnswer.read` (`src/brain/BrainRoundAnswer.mjs:55`) to accept `{ relationshipTrees, entityContext }` (optional default empty for unit isolation) so it validates `to` via `WorldStateEntityResolver`, verifies `RF#` ownership (must belong to `character`), rejects mutations targeting `pinned` roots/facets, checks `CardEntryRules.findLineProblem`, and maps `turn="..."` to the witnessed turn's `{ day, sceneNumber, seq }` (defaulting to the latest witnessed turn in the round if omitted). Invalid tags increment `droppedTags`.

#### B. `WorldStateExtractorService`, `WorldStateMigrationService`, `ScribeWorldStateBridge`
1. **`WorldStateExtractorService` Main Cast guard:** If any JSON relationship op resolves `from` to a Main Cast character (`isMainCastOwner`), reject it with `"Main Cast outgoing relationships are owned by Brain Rounds."` (logged via `serverLog.warn`, zero overwrite).
2. **`WorldStateExtractorService` JSON ops (`relationships`):**
   - `root`: `{ "op": "root", "turnSeq": 12, "from": "Entity A", "to": "Entity B", "bond": "...", "temperature": "...", "hidden": false }` (`"op": "set"` and `"stance"` removed; update `RepairHeaderLines` and prompts).
   - `facet_add`: `{ "op": "facet_add", "turnSeq": 12, "from": "...", "to": "...", "kind": "trusts", "strength": "steady", "text": "...", "hidden": false }`
   - `facet_update`: `{ "op": "facet_update", "turnSeq": 12, "code": "RF1", "strength": "deep", "text": "..." }`
   - `facet_fade`: `{ "op": "facet_fade", "turnSeq": 12, "code": "RF1" }`
   - `milestone`: `{ "op": "milestone", "turnSeq": 12, "from": "...", "to": "...", "weight": "notable", "summary": "...", "facetCode": "RF1", "hidden": false }`
   - `reveal` / `conceal`: support `R#`, `RF#`, and `RM#` codes.
3. **`WorldStateMigrationService.mjs`:** Replace `stance` across lines `61, 211, 239, 2104, 2315, 2395, 2418, 2694, 2716` and `upsertRelationship` at `lines 2805-2812` with `bond` (plus empty `temperature`).
4. **`ScribeWorldStateBridge.mjs:518`:** Format `R# | from -> to | bond` (appending ` | now: temperature` when non-empty).

### 5.5 Consumers & Deterministic Ref Pull (`WorldStateSlice`, `StorySlice`, `Director`, `CharacterBrain`, `TurnEngine`, `PedantService`)

#### A. `WorldStateSlice.mjs` & `StorySlice.mjs`
- **`WorldStateSlice.Settings.AllowedSelectOptionKeys` (`line 51`):** add `'relationshipsPublicOnly'` (boolean, default `false`).
- **`WorldStateSlice.select()`:**
  - Filters relationship trees **node-by-node** (root, each facet, each milestone independently):
    - `viewerRef === null && !relationshipsPublicOnly` (omniscient: `Director`, `PedantService`): full tree.
    - `relationshipsPublicOnly === true` (`Narrator`): keeps existing item/pact scoping untouched; filters relationships to `visibility === 'public'` roots, facets, and milestones only.
    - `viewerRef` equals `(fromKind, fromRef)` (`CharacterBrain` outgoing): full outgoing tree.
    - `viewerRef` is anyone else: only `public` nodes or nodes where `viewerRef` is in `knowers` (a `hidden` root hides the entire pair unless viewer is `from` or in root `knowers`).
  - Populates `hiddenForViewer` with hidden roots **plus** hidden `RF#` facets and hidden `RM#` milestones belonging to visible `public` roots (needed by `PedantService` `SecretLeak` checks).
- **Milestone prompt cap (Author's Call #2):** Emit **all `core` milestones** (newest first) + up to **`MaxNotableMilestonesPerPair: 5`** most recent `notable` milestones per pair.
- **`WorldStateSlice.formatForPrompt()`:** Reuse existing `includeIds` option (`WorldStateSlice.mjs:62`) rather than renaming to `includeCodes`. When `includeIds: true` (`Director`, `PedantService`), emit `R#`, `RF#`, `RM#`, strength/status, `[hidden (known by: ...)]`, `[pinned]`. When `includeIds: false` (`CharacterBrain`, `Narrator`), emit clean prose lines (`Bond:`, `Now:`, `Feels:`, `Key moments:`).
- **`StorySlice.build()` (`StorySlice.mjs:285-288`):** Add optional `includeWorldStateIds` (boolean, default `false`) to `AllowedBuildOptionKeys` and pass it as `includeIds` to `WorldStateSlice.formatForPrompt`.
- **`WorldStateSlice.resolveDirectionRefs({ store, campaignId, targetCharacter, refs, maxRefs })`:**
  - Parses comma-separated `RF#`/`RM#` codes (trimmed, uppercased, deduplicated, capped at `MaxDirectionRefs: 8`).
  - **Strict epistemic gate:** Keeps a row ONLY if parent root's `(fromKind, fromRef)` equals `('character', targetCharacter.id)`, OR both parent root and row are `public`, OR both parent root and row list `('character', targetCharacter.id)` in their `knowers` tables.
  - Drops unknown/deleted/forbidden codes silently from prompt and logs `serverLog.warn` (`relationship.ref_dropped`).

#### B. `Director.mjs`
- **New `Director.planTurn` input:** `Director` currently receives no world-state or relationship data (`Director.mjs:632-683`). Add optional `relationshipsText` string parameter to `Director.planTurn` / `buildMessages` (rendered in `system` as `<relationships>...</relationships>`).
- **New optional `<direction>` attributes (`Director.mjs:1980-1993`):**
  - `refs="RF3,RM2"` — comma-separated facet/milestone codes to pull deterministically into that speaker's `[Stage note]`.
  - `focus="..."` — concise emotional/relational lens for the beat.
- **Ensemble Director rule:** *"Relationship continuity: Check `<relationships>` before writing `<direction>`. When a bond, active facet (`RF#`), or milestone (`RM#`) bears on how a speaker feels or reacts right now (even during practical/tactical scenes), cite its codes in `refs=\"RF#,RM#\"` and set `focus=\"...\"` so their true dynamic shapes their tone. Never copy another character's private facet into `<situation>`, `<narrator>`, or a different character's `<direction>`."*
- `Director.parse()` returns `{ to, reacting, beatGoal, refs, focus }` (defaults: `refs: []`, `focus: ''`).

#### C. `CharacterBrain.mjs` & `TurnEngine.mjs`
- `CharacterBrain.buildMessages` (`CharacterBrain.mjs:240-505`) accepts optional `relationshipsText` (rendered as `<relationships>` in `system` after `<lorebook>`) and `direction.refs` / `direction.focus` / `direction.resolvedRefLines`.
- Inside `[Stage note]` (`CharacterBrain.mjs:464-492`), immediately after `Intent:` (`trimmedBeatGoal`):
  - If `resolvedRefLines.length > 0`, emit `Relationship anchors:` followed by those resolved lines.
  - If `direction.focus.length > 0`, emit `Emotional focus: <focus>`.
- `TurnEngine.mjs`:
  - Call `WorldStateSlice.select({ ..., viewerRef: null })` + `WorldStateSlice.formatForPrompt(..., { includeIds: true })` for `Director.planTurn`.
  - At `TurnEngine.mjs:3968` (`Narrator`), pass `relationshipsPublicOnly: true` to `WorldStateSlice.select`.
  - Call `WorldStateSlice.resolveDirectionRefs` per Cast speaker right before `CharacterBrain` assembly.
  - Preserve `{ reacting, beatGoal, refs, focus }` across **all four** construction sites (`TurnEngine.mjs:1164-1171`, `1191-1198`, `1205-1208`, `6364-6367`) and `mindPacket.direction` persistence so beat regeneration keeps Director's relational anchors.

#### D. `PedantService.mjs`
- Read `relationship.bond` (+ `temperature`) instead of `relationship.stance` at `PedantService.mjs:1289`.
- At `PedantService.mjs:1214-1234`, inspect `hidden` `RF#` facets and `RM#` milestones surfaced via `speakerWorldSelection.hiddenForViewer` (including those under `public` roots).
- In `resolveFinding()` (`PedantService.mjs:2085-2153`), support `R#`, `RF#`, and `RM#`:
  - `Told`: calls `worldState.addKnower(campaignId, code, speakerKnower)`.
  - `Ruled`: updates `bond` for `R#` (**preserving existing `temperature`, `visibility`, and `knowers`**), `text` for `RF#`, or `summary` for `RM#`, setting `pinned: true` (or deletes row on empty replacement).

### 5.6 One-Shot Batched Restructure (`RelationshipRestructureService.mjs`)

Mirrors `WorldStateMigrationService.mjs` (`RP #37`):
- Runs only when `campaigns.relationships_restructured_at IS NULL` and relationship rows exist.
- **Zero transcript reads:** Reads only existing `character_relationships` rows, their migrated `relationship_milestones` text chains, and entity roster labels.
- **Batched SSE preview (`previewStream`):** `PairBatchSize: 8`, decoupled logic budgets (`MaxOutputTokens: 4000`, `MaxReasoningHeadroom: 6000`), 1-shot `FormatRepair`, `ReplyLogAction.RelationshipRestructure` / `RelationshipRestructureRepair`, 100% pair coverage.
- **Output per pair:** `{ code, bond, temperature, facets: [{ kind, strength, text, visibility, pinned }], milestones: [{ summary, weight, visibility, pinned, facetIndex }] }` or `{ code, skip: true }`.
- **Atomic `apply()`:** Inside one transaction, updates each non-skipped pair's `bond`/`temperature`, replaces non-pinned migrated prose milestones with the reviewed facets + milestones, clears `turns.world_state_before_json = NULL` for the campaign, and sets `campaigns.relationships_restructured_at = now`.
- **`dismiss()`:** Sets `campaigns.relationships_restructured_at = now` without modifying rows.

### 5.7 Preset Relationships, Templates & Importers

- **Shared preset DTO:**
  ```js
  {
    toLabel: 'Frost Stormcrown',
    bond: 'Former lovers who share a deep, fiercely protective brother/sister bond.',
    temperature: '',
    visibility: 'hidden',
    pinned: true,
    facets: [
      { kind: 'loves', strength: 'deep', text: 'Familial devotion forged over millennia.', visibility: 'hidden', pinned: true },
      { kind: 'trusts', strength: 'deep', text: 'Knows his true nature and keeps his secrets.', visibility: 'hidden', pinned: true },
    ],
    milestones: [
      { summary: 'Parted as lovers millennia ago and rebuilt an unbreakable sibling bond.', weight: 'core', day: null, sceneNumber: null, turnSeq: null, visibility: 'hidden', pinned: true },
    ],
  }
  ```
- **Exact integration points:**
  - `CharacterTemplate.mjs` + `LibraryStore.mjs` (`lines 119, 123, 804, 890, 1072, 1105, 1170, 1197`): persist/validate `preset_relationships_json` (`presetRelationships[]`). Remove `EntryKind.Relationship` handling at `CharacterTemplate.mjs:315-318`.
  - `public/components/BuilderDraftState.mjs` (`lines 250-256, 518-521, 2102-2225`): validate/manage `presetRelationships[]` on cast drafts (`src/store/BuilderDraft.mjs` keeps `cast` opaque).
  - `src/http/Router.mjs:2054, 2075-2082`: add `'presetRelationships'` to cast allowlist and auto-convert any legacy `lorebookEntries` entry with `kind === 'relationship'` *before* calling `CardEntryRules.checkAbout`.
  - `src/store/SqliteStore.mjs:365` (`WizardCastKeys`): add `'presetRelationships'`.
  - `src/store/SqliteStore.mjs:8613-8652` (`createCampaignFromWizard`): after characters are inserted (leaving strict `id`/`slug` `characterLookup` untouched for `hiddenFeaturesKnownBy` and `glossary`), build a separate name/alias lookup (`ScribeText.normaliseName` over `id`/`slug`/`name`/`aliases`) to resolve each preset's `toLabel` (falling back to `subject:<slug>`) and insert `R#`/`RF#`/`RM#` via `this.#worldState`. Auto-convert any legacy `lorebookEntries` `kind === 'relationship'` passed directly to `createCampaignFromWizard`.
  - `CampaignGeneratorService.mjs` & `ZetaPlotStructurer.mjs`: emit `presetRelationships[]` instead of `lorebookEntries` `kind: 'relationship'`.
  - `ZetaPlotImporter.mjs`: pass `presetRelationships[]` into `createCampaignFromWizard`.

### 5.8 HTTP API & Frontend UI

#### HTTP Endpoints (`src/http/Router.mjs` — CSRF-protected, strict unknown-key check, `#withCampaignLock(id, { exclusive: true })`, `#requireIdleCampaign`, keeping `#requireEnsembleCampaign`)
- `GET /api/campaigns/:id/relationships` — **keeps existing combined response shape** (`relationships`, `relationshipsTotal`, `pacts`, `pactsTotal`, `page`, `pactPage`, `pageSize`), upgrading each relationship with nested `facets[]` and `milestones[]` (`?q=`, `?fromKind=`, `?fromRef=`, `?includeFaded=`).
- `PUT /api/campaigns/:id/relationships` — **keeps existing `PUT` verb** (`Router.mjs:5039`, `public/api.mjs:2557`), updated to accept `bond` + `temperature` (replacing `stance`).
- `PATCH /api/campaigns/:id/relationships/:relId` — update root.
- `DELETE /api/campaigns/:id/relationships/:relId` — delete root (cascades facets/milestones).
- `POST /api/campaigns/:id/relationships/:relId/facets` — add facet (`RF#`).
- `PATCH /api/campaigns/:id/relationships/:relId/facets/:facetId` — update / fade / visibility / pin / knowers.
- `DELETE /api/campaigns/:id/relationships/:relId/facets/:facetId` — delete facet.
- `POST /api/campaigns/:id/relationships/:relId/milestones` — add milestone (`RM#`).
- `PATCH /api/campaigns/:id/relationships/:relId/milestones/:milestoneId` — update milestone.
- `DELETE /api/campaigns/:id/relationships/:relId/milestones/:milestoneId` — delete milestone.
- `POST /api/campaigns/:id/world-state/restructure-relationships/preview` — SSE streaming preview (`Accept: text/event-stream`).
- `POST /api/campaigns/:id/world-state/restructure-relationships/apply` — atomic apply.
- `POST /api/campaigns/:id/world-state/restructure-relationships/dismiss` — dismiss banner.

#### Frontend Components (`public/components/`)
- **`RelationshipsSection.mjs` (new shared component):** Reusable phone-first tree editor supporting two adapters:
  - *Live adapter* (`CharacterModal.mjs`): persists via `/api/campaigns/:id/relationships*`.
  - *Draft adapter* (`BuilderCharactersSection.mjs`, `CharacterTemplateEditor.mjs`): edits `presetRelationships[]` in memory until save.
  - Displays expandable `bond`, `temperature`, `RF#` facet chips (strength, fade, visibility, pin), and chronological `RM#` milestone timeline. Required markers, `Save` rightmost / `Cancel` left, visibility/pin toggles at top of forms.
- **`RelationsSubTab.mjs` (`Book -> Memory -> Relations & Pacts`):** Reuses `RelationshipsSection.mjs` rendering/form helpers for expandable tree cards + conditional **Restructure relationships** banner & 3-state (`running`/`error`/`review`) SSE modal. Pacts remain below unchanged.
- **`InspectorDrawer.mjs:5917`:** Update migration preview card to display `entry.bond` instead of `entry.stance`.
- **`CharacterModal.mjs`, `BuilderCharactersSection.mjs`, `CharacterTemplateEditor.mjs`, `LorebookSection.mjs`:** Retire hardcoded `Relationship` lorebook handling (`CharacterModal.mjs:45,52,341,1781`, `CharacterTemplateEditor.mjs:86-105,676,1219,1821,2010-2061`, `BuilderCharactersSection.mjs:1465-1604`); mount `RelationshipsSection.mjs`; drop `Relationship` from `LorebookSection.mjs` kind selector.
- **`BrainTab.mjs` (`lines 148-151`):** Add all 5 `rel_*` action constants and render structured proposal cards with Accept / Edit (`bond` & `temperature` fields for `rel_root`) / Drop / Accept All.
- **Cleanup:** Remove unused `Relationship: 'relationship'` (`Router.mjs:1003`) and `relationshipTaken` (`SqliteStore.mjs:514`).
- **`styles.css`:** Token-only phone-first styles matching Warm Ink & Warm Paper themes.
- **UI Overhaul Wave 2C note:** The relationship tree gets its own dedicated full screen in Wave 2C (logged in `MAJOR-TASKS-LEDGER.md`).

---

## 9. Plan-Time Amendments (2026-12-21, Adversarial Plan Review)

During adversarial plan review (`docs/superpowers/plans/2026-12-21-relationship-engine-tree.md`), 15 verified defects were cured in the plan text and reflected back here:
- `relationship_milestones` carries `updated_at TEXT NOT NULL` (matching `WorldStateStore.#applyVisibilityDelta` 4-arg bind contract and `updateMilestone`).
- `SchemaUpgrades` Step 27 is idempotent via `hasColumn` guards and clears `turns.world_state_before_json = NULL` for campaigns whose `card_entries` `relationship` rows were merged; `RelationshipRestructureService.dismiss()`, `acceptBrainProposal`/`acceptAllBrainProposals` (on `rel_*`), `PedantService` (`Told`/`Ruled` on `R#`/`RF#`/`RM#`), and manual REST relationship writes all call `WorldStateStore.clearTurnSnapshots` so tail-turn rollback cannot erase migrated or accepted relationships.
- `SceneRoster.mjs` (`:1667-1748, 1817-1825`) forwards `refs` and `focus` onto Cast `responders` (plus `Director.mjs:1685-1692` and `TurnEngine.mjs:6532-6538` fallbacks).
- `WorldStateSlice.#isVisibleToViewer` restricts the `toKind`/`toRef` shortcut to `Pact` only (preventing private `from -> to` feelings from leaking to `to`); `CharacterBrain` receives empty `relationships` inside `StorySlice.build` so relationships render once in `<relationships>`.
- `BrainRoundAnswer.read` emits top-level `proposal.kind = null` on all 5 `rel_*` actions (facet kind sits in `proposal.payload`).
- `Router.#Brain.AcceptKeys` widens to `['text', 'bond', 'temperature']`.
- `PedantService` updates `FactNumberPattern` (`:166`), `structuredByCode` (`:1283-1302`), and `codePatterns` (`:2026-2035`) for `RF#`/`RM#`.
- `CharacterTemplate.validatePresetRelationships` uses explicit `TypeError` validation (not `PlainObjectCheck.assert`); `LibraryStore` method is `saveCharacterTemplateFromCampaign` (`:1032`) with a `loadOutgoingRelationships` callback.
- `SqliteStore.createCardEntry` (`:2744`) validates against `EntryListKindOrder` (throwing `RangeError` -> `400` instead of SQLite `CHECK` -> `500`); `SqliteStore` exposes `setCampaignRelationshipsRestructuredAt`.

---

## 6. Explicit Author's Calls (Operator May Strike Any Before Approval)

1. **Retiring `EntryKind.Relationship` completely from `card_entries`:** Remove from `CardEntryRules` and `card_entries` `CHECK`; keep `'relationship'` label fallback in `EntryKind.mjs` only if needed for display of historical log exports.
2. **Milestone prompt cap:** Always include **all `core` milestones** + up to **`5` most recent `notable` milestones** per pair in `WorldStateSlice.formatForPrompt`.
3. **All legacy `brain_proposals` referencing `card_entries` relationship rows during v27 upgrade:** Delete them in **all** states (`pending`, `accepted`, `dropped`) before rebuilding `card_entries` and `brain_proposals` so `PRAGMA foreign_key_check` and the tightened `kind CHECK` stay clean. *(Operator can re-run a Brain Round after upgrade.)*
4. **Default facet & milestone visibility:** `BrainRound` and preset relationship facets/milestones default to **`visibility: 'hidden'`** (private to `from` + `Director` + explicit `knowers`); `WorldStateExtractorService` facets/milestones default to **`public`** unless the scene/event says otherwise.
5. **Restructure batch size:** **`8` pairs per LLM batch** with decoupled `4000+6000` budget (matches `RP #37`'s proven relation batch size).
6. **`stance` field removal:** Drop `stance` column cleanly in Schema v27 (no dual-write column) and migrate every live caller (`WorldStateMigrationService`, `ScribeWorldStateBridge`, `PedantService`, `InspectorDrawer`, `Router`, `RelationsSubTab`) to `bond` + `temperature`, keeping legacy `stance` remap strictly inside `WorldStateStore.restoreSnapshot` for pre-v27 `world_state_before_json` rollback snapshots.
7. **`MaxDirectionRefs`:** Cap `refs="..."` pulled per `<direction>` tag at **`8` codes** per speaker per turn.
8. **Recurring Cast ownership:** Recurring Cast (`tier === 'recurring'`) stays with `WorldStateExtractorService` (per Fork 3 Option A). Flip `isMainCastOwner` if Brain Rounds later cover Recurring Cast.
9. **Solo campaign REST guard:** Keep `#requireEnsembleCampaign` on `PUT`/`POST`/`PATCH`/`DELETE /api/campaigns/:id/relationships*` routes (Solo keeps its existing flow).
10. **Reuse `includeIds` & add `relationshipsPublicOnly`:** Keep `WorldStateSlice.formatForPrompt`'s existing `includeIds` key (no rename to `includeCodes`), and scope `Narrator`'s public-only filter strictly to relationships (`relationshipsPublicOnly: true`) so existing item/pact scoping stays unchanged.

---

## 7. Builder-Check Log (2026-12-21)

Verified by a fresh read-only builder-reviewer subagent against the codebase. All 19 findings folded into this document (0 contradictions to locked Forks 1–6):
- **BLOCKERs fixed:** (1) `brain_proposals` deletion of *all* states + `entry_id` references before rebuilding `card_entries` & `brain_proposals` under `PRAGMA foreign_keys = OFF`; (2) `Director.planTurn` new `relationshipsText` contract + `TurnEngine` wiring; (3) `WorldStateSlice` `relationshipsPublicOnly` + existing `includeIds` + `StorySlice.build` `includeWorldStateIds`; (4) added `WorldStateMigrationService.mjs`, `ScribeWorldStateBridge.mjs`, `PedantService.mjs` (`temperature`-preserving `Ruled`), and `InspectorDrawer.mjs:5917`; (5) `Router.mjs:2075-2082` pre-`checkAbout` legacy conversion + v27 migration of `character_templates` and `campaign_builder_drafts`.
- **GAP/BUGs fixed:** (6) `SUBSTR(code, prefixLen + 1)` for `RF#`/`RM#`; (7) `ScribeReplay.run` for v27 subject resolution (no `subjects` SQL table); (8) added `LibraryStore.mjs`, `BuilderDraftState.mjs`, `WizardCastKeys`, and separate name/alias lookup in `createCampaignFromWizard`; (9) added `finishBrainRoundCharacter`, `#readBrainProposalFit`, `#mapBrainProposal`, `listPendingBrainProposals`, `acceptBrainProposal` `{ text, bond, temperature }`, `acceptAllBrainProposals` `try/catch`, and `relationshipsRestructuredAt` exposure; (10) explicit length caps, `DeltaType` additions, and legacy `restoreSnapshot` normalization; (11) `includeOwnMindPacket` scoped off `BrainSummaryRequest`, `[#seq]` prefix for `turn="..."`, `BrainRoundService.mjs:663-674`, `RepairLines`, and `BrainRoundAnswer.read` inputs; (12) `refs`/`focus` preserved across all 4 `TurnEngine` sites + `mindPacket.direction`; (13) `hiddenForViewer` facets/milestones on `public` roots; (14) kept `GET` combined shape + `PUT` verb + `#requireEnsembleCampaign`.
- **MISMATCHes fixed:** (15) corrected false premise on `SpeakerLabel.mjs:38` (already calls `PrivateThoughts.forBeat`); (16) clarified `isValid()` is on the 4 new enums only; (17) fixed `SqliteStore.mjs:8613-8652` citation and real test filenames; (18) listed hardcoded UI `Relationship` / `BrainTab` / cleanup locations; (19) documented `schema.sql`-before-`SchemaUpgrades` index watch-out.

---

## 8. High-Level Wave Preview (Detailed Plan After Approval)

1. **Task 1 — Enums, Schema v27, Zero-Loss Migration & `WorldStateStore` Tree CRUD:** 4 new enums, `ProposalAction`/`ReplyLogAction` updates, `EntryKind.Relationship` retirement, `schema.sql` + `SchemaUpgrades` v27 (including `brain_proposals`/`card_entries` cleanup, `ScribeReplay` resolution, template/draft conversion), `WorldStateStore` tree CRUD + `SUBSTR` fix + snapshots + `syncEntityLabel` + `cleanupDeletedCharacter`, `SqliteStore` proposal & campaign-map seams, store tests.
2. **Task 2 — Presets, Templates, Generator & Importers:** `character_templates.preset_relationships_json` (`CharacterTemplate` + `LibraryStore`), `BuilderDraftState`, `Router.mjs` pre-`checkAbout` conversion + `WizardCastKeys`, two-pass `createCampaignFromWizard` name/alias lookup, `CampaignGeneratorService`, `ZetaPlotStructurer`, `ZetaPlotImporter`, tests.
3. **Task 3 — Producers & Legacy Bridges:** `BrainRound` (`includeOwnMindPacket`, `[#seq]` prefix, `GF-04` rules, `663-674` switch, XML tags, `RepairLines`, `BrainRoundAnswer.read`), `WorldStateExtractorService` Main Cast guard + JSON ops, `WorldStateMigrationService` & `ScribeWorldStateBridge` `bond` updates, tests.
4. **Task 4 — Consumers & Deterministic Ref Pull:** `WorldStateSlice` (`relationshipsPublicOnly`, node-level visibility, milestone cap, `hiddenForViewer`, `resolveDirectionRefs`), `StorySlice` `includeWorldStateIds`, `Director.planTurn` `relationshipsText` + `<direction refs focus>`, `CharacterBrain` `<relationships>` + `[Stage note]`, `TurnEngine` wiring (all 4 direction sites + `mindPacket`), `PedantService` `R#`/`RF#`/`RM#` checks & `Told`/`Ruled`, tests.
5. **Task 5 — Batched `RelationshipRestructureService`:** SSE preview/apply/dismiss mirroring `RP #37`, tests.
6. **Task 6 — HTTP API & Shared Frontend UI:** Combined `GET` + `PUT` + facet/milestone sub-routes + SSE restructure route, `RelationshipsSection.mjs`, `RelationsSubTab.mjs` upgrade + Restructure modal, `InspectorDrawer.mjs:5917`, `CharacterModal` / `BuilderCharactersSection` / `CharacterTemplateEditor` / `LorebookSection` / `BrainTab` wiring, dead-code cleanup, token-only `styles.css`, UI/HTTP tests.
