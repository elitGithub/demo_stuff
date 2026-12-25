# Relationship Engine Tree & BrainRound Continuity — Implementation Plan

Date: 2026-12-21
Spec: `docs/superpowers/specs/2026-12-21-relationship-engine-tree-design.md` (approved by operator 2026-12-21, builder-checked with all 19 findings folded in, all 10 Section 6 calls locked, plus plan-time amendments recorded in Spec Section 9)
Scope: `universe/worlds` (`RP #41` / `GF-25`, `GF-29`, `GF-04` BrainRound side)
Status: Approved by operator 2026-12-22 (adversarially reviewed 2026-12-21, `7H/5M/2L/1N` cured). **Task 1 Done** (`e47e257`, 2026-12-22 — `0` audit hits across 44 files; `21/21` initial + `17/17` FR1 + `6/6` FR2 serial suites green; Fix Round 2 scoped re-review clean `0H/0M/0L/0N`). **Task 2 Done** (`6dad22b`, 2026-12-22 — `0` audit hits across 17 files; `12/12` serial suites green; Fix Round 5 scoped re-review clean `0H/0M/0L/0N`). **Task 3 Done** (`3399d51`, `bf1b942`, `2c532d7` — `0` audit hits across 3 FR3 files; `4/4` FR3 serial suites green; Fix Round 3 scoped re-review clean `0H/0M/0L/0N`). **Task 4 Done** (`ab94215`, 2026-12-22 — `0` audit hits across 12 files; `12/12` serial suites green; Fix Round 1 scoped re-review clean `0H/0M/0L/0N`). **Task 5 Done** (`17b9931`, 2026-12-22 — `0` audit hits across 4 files; `4/4` serial suites green; Fix Round 1 scoped re-review clean `0H/0M/0L/0N`). **Task 6 Done** (`5cfadae`, `21a0999`, `23130c7`, 2026-12-22 — `0` `code-law-audit` hits; `9/9` serial suites green [`http` `158/158`, `ui` `591/591`, `builder-ui` `20/20`, `library-ui` `15/15`, `relationship-tree-store` `15/15`, `builder-drafts-store` `14/14`, `store` `198/198`, `library-http` `7/7`, `builder-drafts-http` `4/4`]; FR3 scoped re-review `0H/0M/1L/0N` [`L1-new-b` noted]; isolated browser check passed on scratch copy of `local/worlds.sqlite` with `0` console/page errors across all 5 surfaces on Desktop `1280x800` and Phone `390x844`). **RP #41 Done.**

**Goal:** Replace the split flat-string relationship stores (`card_entries` `kind = 'relationship'` and `character_relationships.stance`) with a single SQLite 3-table qualitative relationship tree (`R#` root `bond` + `temperature`, `RF#` typed facets with strength/status/per-facet visibility/pinned, append-only `RM#` milestones with weight/optional facet link/per-milestone visibility/pinned), split ownership cleanly (`BrainRound` owns Main Cast outgoing trees with saved own `<thoughts>` and `GF-04` rules; `WorldStateExtractorService` owns Recurring/NPC/Subject outgoing trees), wire `Director.planTurn` to read full trees and emit optional `<direction refs="..." focus="...">` forwarded through `SceneRoster` with deterministic epistemically filtered code pull into `CharacterBrain` `[Stage note]`, ship preset seeding (Templates, Builder, Generator, Zeta Importer), and provide a one-shot batched SSE **Restructure relationships** upgrade tool plus shared UI editing.

**Architecture:** Six sequential, independently commit-ready, always-green tasks matching Spec Section 8, shipping both sides of every changed contract seam in the same task:
1. **Task 1 — Enums, Schema v27, Zero-Loss Migration, `WorldStateStore` Tree CRUD, `SqliteStore` Proposal Seams & Mechanical `stance -> bond` / `EntryKind.Relationship` Cutover:** Every schema-pinned test and existing caller stays green at Commit 1.
2. **Task 2 — Preset Relationships End-to-End:** Shared preset DTO (with explicit `TypeError` validation) across `CharacterTemplate`, `LibraryStore` (`saveCharacterTemplateFromCampaign` + `loadOutgoingRelationships` callback), `BuilderDraftState` (keeping `LorebookKind.Relationship` until Task 6 UI retirement), `SqliteStore.createCampaignFromWizard`, `CampaignGeneratorService`, `ZetaPlotStructurer`, and `ZetaPlotImporter`.
3. **Task 3 — Producers (`BrainRound` + `WorldStateExtractorService`):** Own `<thoughts>` + `[#seq]` prefix + `GF-04` rules + XML `<rel_*>` grammar in `BrainRound` (setting `proposal.kind = null` with facet kind inside `payload`); Main Cast ownership guard + upgraded JSON relationship ops in `WorldStateExtractorService`.
4. **Task 4 — Consumers & Deterministic Ref Pull:** `WorldStateSlice` (`relationshipsPublicOnly`, `toKind`/`toRef` shortcut restricted to `Pact` only, node-level visibility, `core` + `5` `notable` milestone cap, `hiddenForViewer`, `resolveDirectionRefs`), `StorySlice` `includeWorldStateIds`, `Director.planTurn` `relationshipsText` + `<direction refs focus>`, **`SceneRoster.mjs` forwarding `refs`/`focus`**, `CharacterBrain` `<relationships>` (deduplicated from `<story_state>`) + `[Stage note]`, `TurnEngine` wiring (all 4 direction/regen sites + `<next>` fallback + `mindPacket.direction` + `#selectWorldStateForScene`), `PedantService` `FactNumberPattern` + `structuredByCode` + `codePatterns` for `R#`/`RF#`/`RM#` & `Told`/`Ruled`.
5. **Task 5 — Batched `RelationshipRestructureService` (SSE Preview / Apply / Dismiss):** Mirrors `RP #37` (`PairBatchSize: 8`, `4000+6000` budget, 1-shot `FormatRepair`, 100% pair coverage, atomic `apply()` via `setCampaignRelationshipsRestructuredAt` + `clearTurnSnapshots`, `dismiss()` clearing snapshots), wired into `Router.mjs` (with auto-instantiation fallback) and `src/server.mjs`.
6. **Task 6 — HTTP API & Shared Frontend UI:** Combined `GET` (including `relationshipsRestructuredAt`) + `PUT` + facet/milestone CRUD sub-routes + SSE restructure routes, `Router.#Brain.AcceptKeys` widened (`text`, `bond`, `temperature`), shared `RelationshipsSection.mjs` (Live + Draft adapters), `RelationsSubTab.mjs` upgrade + Restructure modal + `needs_review` clear action, `InspectorDrawer` callback forwarding, `CharacterModal` / `BuilderCharactersSection` / `BuilderDraftState` (`LorebookKind.Relationship` retired here) / `CharacterTemplateEditor` / `LorebookSection` / `BrainTab` wiring, `app.mjs` relationship refresh on `rel_*` accept, dead-code cleanup, token-only `styles.css`.

**Tech:** Node (`node --test`), `node:sqlite`, ES modules, browser ES modules under `public/`. Zero new dependencies. SQLite schema bumps `26 -> 27`.

---

## Global Constraints (Every Task)

- **Code first, then breaking tests.** No TDD. Every task includes breaking tests shaped from real *Finally Unsealed* cases (`#208` stealth/stale want, `#309 -> #327` Lysandra arc, Taryn -> Sylphira `card_entries` replacement chain, Tralliska -> Frost preset relationship, cross-character private `refs` leak attempt).
- **Database ban (carry verbatim into every implementer brief):** "No database access without the operator's approval: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. All runtime debugging must go through isolated test files (`node --test`) using explicit temp or in-memory databases."
- **Git is read-only for agents.** One task per operator commit. No file deletion.
- **Code laws (production and tests):** frozen `Settings` constants, no magic strings/numbers, tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every method and function, braces always, no single-letter or `_` names, no single-caller private helper, no unused symbols, no verbatim repetition (extract shared helpers), explicit `TypeError` for unknown config/option keys (never `PlainObjectCheck.assert`, which throws `RangeError`). One declaration per file; TitleCase enum cases with `label()` (and `isValid()` on the 4 new relationship enums).
- **Pre-review audit & bounded serial test gate:** Implementer runs `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` until 0 hits and inspects `git diff` line by line. Orchestrator re-runs the audit script, performs a second diff check, and runs affected test files **one file at a time** under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`.
- **Model routing:** Orchestrator `Gemini Neon (High)`; Adversarial code/plan reviewer `Gemini Carbon (High)` with directive *"Assume this code has defects and try to prove it. A finding counts only with an input that reproduces it; if you cannot break something, say so."*; Implementers `Gemini Neon (High)`.
- **Ledger & plan sync:** Update this plan's Status line, `docs/RP-TUNING-LEDGER.md` (`RP #41`), `docs/GAMEPLAY-FINDINGS-LEDGER.md` (`GF-25`, `GF-29`, `GF-04`), and `docs/MAJOR-TASKS-LEDGER.md` on every state change.
- **Browser check:** Task 6 touches UI (`RelationshipsSection`, `RelationsSubTab`, `CharacterModal`, `BuilderCharactersSection`, `CharacterTemplateEditor`, `LorebookSection`, `BrainTab`), so verify the real flows in a browser against a scratch copy of `local/worlds.sqlite` (no API key, no cloud sync) before declaring Task 6 commit-ready.

---

## Contract Seam Matrix

| Seam | Task | Producer | Consumer(s) | Persistence / Migration | Verification |
|---|---|---|---|---|---|
| 4 new enums + `ProposalAction` + `ReplyLogAction` + `EntryKind.Relationship` retirement | 1 | `RelationshipFacetKind`, `RelationshipFacetStrength`, `RelationshipFacetStatus`, `RelationshipMilestoneWeight`, `ProposalAction`, `ReplyLogAction`, `CardEntryRules` | `WorldStateStore`, `SqliteStore`, `BrainRound`, `WorldStateExtractorService`, `WorldStateSlice`, `PedantService`, `Router`, UI | Schema v27 `CHECK` constraints | `tests/relationship-tree-store.test.mjs`, `tests/store.test.mjs`, `tests/reply-log.test.mjs` |
| Schema v27 DDL + idempotent zero-loss merge + `turns.world_state_before_json` safety + `stance` removal | 1 | `schema.sql`, `SchemaUpgrades.mjs` (`Latest = 27`) | `WorldStateStore`, `SqliteStore`, `WorldStateMigrationService`, `ScribeWorldStateBridge`, `PedantService`, `WorldStateSlice`, `Router`, `RelationsSubTab`, `InspectorDrawer` | `character_relationships` (`bond`, `temperature`, `needs_review`, `round_character_id`), `relationship_facets` + knowers, `relationship_milestones` (+ `updated_at`) + knowers, `world_state_counters`, `campaigns.relationships_restructured_at`, `character_templates.preset_relationships_json`, rebuilt `card_entries` & `brain_proposals`, template/draft JSON migration, snapshot clear | All 10 schema-pinned suites + `tests/relationship-tree-store.test.mjs` |
| `brain_proposals` 5 `rel_*` actions & `payload_json` + `acceptBrainProposal` keys | 1 (store) + 6 (HTTP/UI) | `SqliteStore.finishBrainRoundCharacter`, `acceptBrainProposal`, `acceptAllBrainProposals`, `Router.#Brain.AcceptKeys` | `SqliteStore.#readBrainProposalFit`, `#applyBrainProposal`, `#mapBrainProposal`, `listPendingBrainProposals`, `public/api.mjs`, `public/app.mjs`, `BrainTab.mjs` | `brain_proposals.payload_json` (`kind = NULL` for `rel_*`) | `tests/relationship-tree-store.test.mjs`, `tests/store.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs` |
| Preset relationship DTO across templates/drafts/importers | 1 (compat) + 2 (full) + 6 (draft UI retire) | `CharacterTemplate` (explicit `TypeError`), `LibraryStore` (`saveCharacterTemplateFromCampaign` + `loadOutgoingRelationships`), `BuilderDraftState`, `CampaignGeneratorService`, `ZetaPlotStructurer`, `ZetaPlotImporter`, `Router.mjs:2054,2075-2082` | `SqliteStore.createCampaignFromWizard` (pass-2 separate name/alias lookup) | `character_templates.preset_relationships_json`, `campaign_builder_drafts.draft_json` | `tests/library-store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/generator.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/relational-knowledge.test.mjs` |
| `BrainRound` XML relationship producer + own `<thoughts>` + `GF-04` rules | 3 | `BrainRoundService`, `BrainRoundRequest`, `BrainRoundAnswer` | `SqliteStore.finishBrainRoundCharacter` -> `WorldStateStore` | `brain_proposals` (`kind = null`, facet kind in `payload`) / `character_relationships` trees | `tests/brain.test.mjs`, `tests/engine.test.mjs`, `tests/format-repair.test.mjs` |
| `WorldStateExtractorService` Main Cast guard + JSON tree ops | 3 | `WorldStateExtractorService` | `WorldStateStore.applyStructuredDeltas` | `character_relationships` trees + `turns.world_state_before_json` | `tests/world-state-extractor.test.mjs` |
| Node-filtered trees + `resolveDirectionRefs` + `Director -> SceneRoster -> CharacterBrain` handoff | 4 | `WorldStateSlice`, `StorySlice`, `Director`, `SceneRoster` | `TurnEngine` (all 4 direction/regen sites + `<next>` fallback + `mindPacket.direction` + `#selectWorldStateForScene`), `CharacterBrain` (`<relationships>`, deduped from `<story_state>`, `[Stage note]`), `Narrator` (`relationshipsPublicOnly: true`), `PedantService` (`FactNumberPattern`, `structuredByCode`, `codePatterns`) | `beats.mind_packet_json.direction` | `tests/engine.test.mjs`, `tests/scene-roster.test.mjs`, `tests/scribe.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/http-beat-regenerate.test.mjs`, `tests/solo-engine.test.mjs`, `tests/flashback-engine.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/book-pass.test.mjs`, `tests/http.test.mjs` |
| Batched SSE **Restructure relationships** | 5 | `RelationshipRestructureService` | `Router.mjs` (auto-instantiation fallback), `src/server.mjs`, Task 6 `RelationsSubTab` | `campaigns.relationships_restructured_at` via `SqliteStore.setCampaignRelationshipsRestructuredAt`, `clearTurnSnapshots` on `apply()` & `dismiss()` | `tests/relationship-restructure.test.mjs` |
| REST CRUD + SSE routes + shared UI | 6 | `Router.mjs`, `public/api.mjs`, `public/app.mjs` | `RelationshipsSection.mjs`, `RelationsSubTab.mjs`, `InspectorDrawer.mjs`, `CharacterModal.mjs`, `BuilderCharactersSection.mjs`, `BuilderDraftState.mjs` (`LorebookKind.Relationship` retired), `CharacterTemplateEditor.mjs`, `LorebookSection.mjs`, `BrainTab.mjs`, `styles.css` | Out-of-band writes call `clearTurnSnapshots` | `tests/http.test.mjs`, `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/library-http.test.mjs`, `tests/builder-drafts-http.test.mjs` + browser check |

---

## Task 1 — Enums, Schema v27, Zero-Loss Migration, `WorldStateStore` Tree CRUD, `SqliteStore` Proposal Seams & Mechanical `stance -> bond` / `EntryKind.Relationship` Cutover

### New Files
1. `src/store/enums/RelationshipFacetKind.mjs` — `Likes`, `Loves`, `Desires`, `Trusts`, `Respects`, `Protects`, `Distrusts`, `Resents`, `Hates`, `Fears`; `AllValues`, `label(value)` (throws `RangeError`), `isValid(value)`.
2. `src/store/enums/RelationshipFacetStrength.mjs` — `Faint` (`'faint'`), `Steady` (`'steady'`), `Deep` (`'deep'`); `AllValues`, `label(value)`, `isValid(value)`.
3. `src/store/enums/RelationshipFacetStatus.mjs` — `Active` (`'active'`), `Faded` (`'faded'`); `AllValues`, `label(value)`, `isValid(value)`.
4. `src/store/enums/RelationshipMilestoneWeight.mjs` — `Core` (`'core'`), `Notable` (`'notable'`); `AllValues`, `label(value)`, `isValid(value)`.
   - All 4 follow frozen TitleCase enum conventions (one declaration per file, zero magic strings).

### Modify Existing Files
5. `src/store/enums/ProposalAction.mjs`:
   - Add `RelRoot` (`'rel_root'`), `RelFacetAdd` (`'rel_facet_add'`), `RelFacetUpdate` (`'rel_facet_update'`), `RelFacetFade` (`'rel_facet_fade'`), `RelMilestone` (`'rel_milestone'`) to constants, `AllValues`, and `label()`.
6. `src/openrouter/ReplyLogAction.mjs`:
   - Add `RelationshipRestructure` (`'relationship_restructure'`) and `RelationshipRestructureRepair` (`'relationship_restructure_repair'`) to constants, `AllValues`, and `label()`.
7. `src/store/CardEntryRules.mjs`:
   - Remove `EntryKind.Relationship` from `#RoundKinds` (`:9`) and `SingleSlotKinds` (`:30`).
   - Update `checkAbout` (`:196`) and `requestLine` (`:276`) to treat only `EntryKind.Knowledge` as having an optional `about` field.
   - Remove now-unused `RelationshipPrefix` (`:35`) and `AboutRequired` (`:41`), and update `AboutOnlyForRelationship` copy (`:40`) to reflect `Knowledge` only so `audit-js-diff.mjs` reports zero unused symbols.
   - Keep `'relationship'` in `EntryKind.mjs` only as a deprecated label fallback (per Spec Author's Call #1).
8. `src/store/schema.sql`:
   - Add `relationships_restructured_at TEXT` on `campaigns` (`:37-40`).
   - Add `preset_relationships_json TEXT NOT NULL DEFAULT '[]'` on `character_templates` (`:69-70`).
   - Replace `character_relationships` (`:510-531`): drop `stance`, add `bond TEXT NOT NULL`, `temperature TEXT NOT NULL DEFAULT ''`, `needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1))`, `round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL`, and add `idx_char_rels_from (campaign_id, from_kind, from_ref)` (uses only pre-existing columns — safe when `schema.sql` executes before `SchemaUpgrades.steps` at `SqliteStore.mjs:1138`).
   - Add `relationship_facets`, `relationship_facet_knowers`, `relationship_milestones` (**including `updated_at TEXT NOT NULL`** so `#applyVisibilityDelta` and `updateMilestone` match the 4-arg SQL bind contract), and `relationship_milestone_knowers`.
   - Widen `world_state_counters` `CHECK` to `('item', 'relationship', 'pact', 'relationship_facet', 'relationship_milestone')`.
   - Rebuild `card_entries` `CHECK` removing `'relationship'` from both `kind` and `about_name` rules (`:241-262`).
   - Rebuild `brain_proposals` `CHECK` adding the 5 `rel_*` actions, removing `'relationship'` from `kind`, and adding nullable `payload_json TEXT` (`:267-282`).
9. `src/store/SchemaUpgrades.mjs`:
   - Bump `static Latest = 27` (`:16`) and append step `27`, **fully idempotent** when re-run against an already-v27 schema (tests like `tests/store.test.mjs:1887-1906, 1928-1942`, `tests/solo-store.test.mjs:468-484`, and `tests/world-state-store.test.mjs:220-221, 547, 1562-1590` execute latest `schema.sql` or reset `user_version = 0`):
     1. Guard `character_relationships` rebuild with `SchemaUpgrades.hasColumn(db, 'character_relationships', 'stance')`. When present, rebuild copying `stance -> bond`, `temperature = ''`, `needs_review = 0`, `round_character_id = NULL`, preserving `id`, `code`, `visibility`, `pinned`, `source_turn_id`, `created_at`, `updated_at`, and `character_relationship_knowers`.
     2. Create `relationship_facets`, `relationship_facet_knowers`, `relationship_milestones` (with `updated_at TEXT NOT NULL`), `relationship_milestone_knowers` and indexes (`IF NOT EXISTS`).
     3. Guard `ALTER TABLE campaigns ADD COLUMN relationships_restructured_at` and `ALTER TABLE character_templates ADD COLUMN preset_relationships_json` with `hasColumn`.
     4. Rebuild `world_state_counters` with widened `counter_kind` `CHECK` (guarded by checking table SQL for `'relationship_milestone'`).
     5. Replay each campaign's `scribe_books.book_json` via `ScribeReplay.run(log, order)` (same pattern as v24 in `SchemaUpgrades.mjs:1508`) to supply Scribe subjects (no `subjects` SQLite table exists) alongside `characters` (**explicitly parsing `aliases: JSON.parse(row.aliases_json)`** for `WorldStateEntityResolver.resolveEntity` at `:150`) and `encounter_npcs`.
     6. Merge all `card_entries` rows where `kind = 'relationship'` grouped by `(campaign_id, character_id, targetKey)` ordered by `created_at ASC, position ASC, id ASC`. **Prefer `card_entries.about_character_id` when non-null** (handles renamed characters) before falling back to `WorldStateEntityResolver.resolveEntity(entry.about_name, context)`:
        - No existing `character_relationships` root -> insert `R#` with earliest entry's `text` as `bond` (`pinned = author === 'operator' ? 1 : 0`, `visibility = 'hidden'`, knower = `from`); if chain length > 1, set latest `current` entry's `text` as `temperature` (if distinct from `bond`).
        - Existing `character_relationships` root -> if earliest `card_entries` row has `author === 'operator'`, move existing `bond` to a `notable` milestone (if distinct) and set `bond` to the operator baseline; set `temperature` to latest `current` entry's `text` (if distinct from `bond`).
        - Every intermediate/replaced/retired/displaced entry in the chain -> insert `RM#` milestone (`weight = author === 'operator' ? 'core' : 'notable'`, `visibility = 'hidden'`, `pinned = author === 'operator' ? 1 : 0`, `summary = entry.text`, `created_at = entry.created_at`, `updated_at = entry.created_at`).
        - Set `needs_review = 1` on root if any `current` `card_entries` row had `needs_review = 1`.
        - Track every `campaign_id` whose `card_entries` `relationship` rows were merged and execute `UPDATE turns SET world_state_before_json = NULL WHERE campaign_id = ?` so pre-v27 turn rollback cannot permanently erase migrated baselines/milestones.
     7. **Before rebuilding `card_entries` and `brain_proposals` (critical under `PRAGMA foreign_keys = OFF` at `SqliteStore.mjs:1084`):**
        - Guard rebuild with `hasColumn(db, 'brain_proposals', 'payload_json')` check.
        - `DELETE FROM brain_proposals WHERE kind = 'relationship' OR entry_id IN (SELECT id FROM card_entries WHERE kind = 'relationship')` (covers `pending`, `accepted`, and `dropped`).
        - `UPDATE card_entries SET replaces_entry_id = NULL WHERE replaces_entry_id IN (SELECT id FROM card_entries WHERE kind = 'relationship')`.
        - `DELETE FROM card_entries WHERE kind = 'relationship'`.
        - Rebuild `card_entries` and `brain_proposals` with tightened `CHECK` constraints and `payload_json`.
     8. Convert legacy `kind === 'relationship'` entries inside `character_templates.lorebook_entries_json` into `preset_relationships_json`, and inside `campaign_builder_drafts.draft_json` cast members' `lorebookEntries` into `presetRelationships[]`.
     9. Set `campaigns.relationships_restructured_at = created_at` for campaigns with zero `character_relationships` rows (`WHERE relationships_restructured_at IS NULL`); leave `NULL` for campaigns with migrated rows so the Inspector banner invites the operator to run **Restructure relationships**.
     10. Seed `world_state_counters` for `relationship_facet` (`RF`) and `relationship_milestone` (`RM`) at max allocated numeric suffix (`0` if none).
10. `src/store/WorldStateStore.mjs`:
    - Add `MaxBondLength: 600`, `MaxTemperatureLength: 600`, `MaxFacetTextLength: 400`, `MaxMilestoneSummaryLength: 600`; replace `MaxStanceLength` callers.
    - Add `CounterKinds.RelationshipFacet: 'relationship_facet'`, `CounterKinds.RelationshipMilestone: 'relationship_milestone'`, `CodePrefixes: { ..., relationship_facet: 'RF', relationship_milestone: 'RM' }`, `CodePatterns` for `/^RF\d+$/`, `/^RM\d+$/`.
    - Fix `#allocateCode` (`:451`): replace hardcoded `SUBSTR(code, 2)` with `SUBSTR(code, ?)` passing `CodePrefixes[kind].length + 1` so `RF10` parses as `10` (not `0`).
    - Replace `DeltaType.RelationSet` with `RelationRoot`, `RelationFacetAdd`, `RelationFacetUpdate`, `RelationFacetFade`, `RelationMilestone`; extend `RelationReveal`/`RelationConceal` (`:1802`), `UpdateVisibilityByKind`, and `addKnower` (`:1469`) for `RF#` and `RM#`.
    - Add `clearTurnSnapshots(campaignId)` helper (`UPDATE turns SET world_state_before_json = NULL WHERE campaign_id = ?`) reused by `SqliteStore` out-of-band `rel_*` proposal accepts, `PedantService` `Told`/`Ruled` on `R#`/`RF#`/`RM#`, `Router` manual edits, and `RelationshipRestructureService` `apply()`/`dismiss()`.
    - Update `listRelationships` / `getRelationship` / `getRelationshipByPair` to return enriched roots (`bond`, `temperature`, `needsReview`, `roundCharacterId`, `knowers`, `facets[]` with `knowers`, `milestones[]` with `knowers`), ordered deterministically (active facets before faded, grouped by `RelationshipFacetKind` order; `core` milestones + recent `notable` milestones newest first). Add `getRelationshipTree`, `getFacet`, `getMilestone`.
    - Update `upsertRelationship` to require non-empty `bond`, optional `temperature` (default `''`), optional `needsReview`, `roundCharacterId`; reject unknown key `stance` loudly via `#assertPlainObject`.
    - Add `createFacet`, `updateFacet`, `fadeFacet`, `deleteFacet`, `createMilestone`, `updateMilestone`, `deleteMilestone`.
    - Update `captureSnapshot` (`:1934`) to emit **flat root objects** in `snapshot.relationships` (no nested `facets`/`milestones` arrays on root entries so `AllowedSnapshotRelationshipKeys` stays strict) alongside `snapshot.relationshipFacets[]` and `snapshot.relationshipMilestones[]` (each with `knowers`).
    - Update `restoreSnapshot` (`:1953`): normalize pre-v27 snapshots *before* `#assertPlainObject` (`:1956, :2006`) by defaulting missing `relationshipFacets`/`relationshipMilestones` to `[]` and remapping `rawRel.stance -> rawRel.bond` (`temperature: ''`, `needsReview: false`, `roundCharacterId: null`) solely inside snapshot restore. Delete children before parents, insert parents before children inside `#runTx`.
    - Extend `syncEntityLabel` (`:2198`) and `cleanupDeletedCharacter` (`SqliteStore.mjs:4268`) to update/delete `relationship_facet_knowers` and `relationship_milestone_knowers`.
11. `src/store/SqliteStore.mjs`:
    - `createCampaign`: set `relationships_restructured_at = created_at`.
    - Expose `setCampaignRelationshipsRestructuredAt(campaignId, isoTimestamp)` (mirroring `setCampaignWorldStateMigratedAt` at `:832`).
    - `#mapCampaign` (`:10065`): expose `relationshipsRestructuredAt`.
    - Validate `kind` in `createCardEntry` (`:2744`) against `SqliteStore.Settings.EntryListKindOrder` (`[EntryKind.Direction, ...CardEntryRules.Settings.RequestOrder]`) instead of `EntryKind.AllValues` so `{ kind: 'relationship' }` returns `RangeError` (HTTP `400`) instead of hitting SQLite `CHECK constraint failed` (HTTP `500`).
    - Trim `#slotTakenMessage` (`:10372-10404`) to `EntryKind.Status` only and remove unused `relationshipTaken` helper (`:514`).
    - `WizardCastKeys` (`:353-366`): add `'presetRelationships'`.
    - `createCampaignFromWizard` (`:8613-8652`): auto-convert any legacy `lorebookEntries` entry with `kind === 'relationship'` into a preset relationship (`bond: entry.text`, `pinned: true`, `visibility: 'hidden'`) and insert via a separate name/alias lookup (`ScribeText.normaliseName` over `id`/`slug`/`name`/`aliases`, leaving strict `id`/`slug` `characterLookup` untouched for `hiddenFeaturesKnownBy` and `glossary`). Seed nested `facets[]`/`milestones[]` if present (full DTO validation finalized in Task 2).
    - Brain proposal seams:
      - `finishBrainRoundCharacter` (`:3197-3232`): include `payload_json` in `insertProposalStmt` and `autoApply` `proposalRow`.
      - `#readBrainProposalFit` (`:10659-10697`): branch all 5 `rel_*` actions to check target relationship/facet existence and `pinned` protection.
      - `#applyBrainProposal` (`:10706`): execute `rel_root`, `rel_facet_add`, `rel_facet_update`, `rel_facet_fade`, `rel_milestone` via `this.#worldState` (clearing `needs_review = 0` on operator edits/keeps), returning `{ refusal: null, entryId: null, relationshipId }`.
      - `#mapBrainProposal` (`:10800`) and `listPendingBrainProposals` (`:3962-4010`): parse/return `payload` and populate `currentText` from targeted root/facet.
      - `acceptBrainProposal` (`:3860`): accept `{ text = null, bond = null, temperature = null }` (for `rel_root` independent editing), call `this.#worldState.clearTurnSnapshots(campaignId)` when accepting any `rel_*` proposal (so later tail-turn rollback cannot wipe accepted out-of-band relationship updates), and return `{ proposal, entry, relationship }`.
      - `acceptAllBrainProposals` (`:3945`): wrap `#applyBrainProposal` in `try/catch` for `RangeError`/`TypeError` (matching `autoApply` at `:3239`), and call `clearTurnSnapshots(campaignId)` if any `rel_*` proposal was accepted.
    - **`needs_review` lifecycle (Spec consistency):** Update `#markBrainAfterTurnChange` (`:3625`) to also mark `character_relationships`, `relationship_facets`, and `relationship_milestones` rows whose `round_character_id` matches invalidated rounds as `needs_review = 1`; clear `needs_review = 0` whenever the operator updates/edits the row (or runs `RelationshipRestructureService.apply()`).
12. **Mechanical `stance -> bond` & `EntryKind.Relationship` cutover (keeps Task 1 commit green across all existing tests):**
    - `src/engine/WorldStateSlice.mjs`: replace `relationship.stance` reads with `relationship.bond` (+ `temperature` when non-empty).
    - `src/scribe/ScribeWorldStateBridge.mjs:518`: format `relationship.bond` (+ ` | now: ${temperature}` when non-empty).
    - `src/scribe/WorldStateMigrationService.mjs` (`:61, 211, 239, 2104, 2315, 2395, 2418, 2694, 2716, 2805-2812`): replace `stance` with `bond` (`temperature: ''`).
    - `src/scribe/WorldStateExtractorService.mjs` (`:172, 208, 255, 294, 1977-1979, 2012, 2015`): minimal `stance -> bond` rename and `deltaTypes.RelationSet -> deltaTypes.RelationRoot` at `:2012` (full tree ops + Main Cast guard in Task 3).
    - `src/scribe/PedantService.mjs` (`:1289, 2126-2135`): read `bond` (+ `temperature`); on `Ruled` update `bond` preserving `temperature`, `visibility`, `knowers`, and call `clearTurnSnapshots(campaignId)`.
    - `src/http/Router.mjs`: remove unused `Relationship: 'relationship'` (`:1003`); add `presetRelationships` handling and auto-convert legacy `lorebookEntries` `kind === 'relationship'` *before* `CardEntryRules.checkAbout` (`:2054, 2075-2082`); expose `relationshipsRestructuredAt` (`:3837`); update `PUT /api/campaigns/:id/relationships` (`:5059`) to accept `bond` + optional `temperature` and call `clearTurnSnapshots`.
    - `public/components/RelationsSubTab.mjs` & `public/components/InspectorDrawer.mjs:5917`: minimal `stance -> bond` display/submit swap (full tree UI in Task 6).
    - `src/brain/BrainRoundService.mjs:663-674`: switch `EntryKind.Relationship` filter to outgoing `character_relationships` rows.
    - `src/brain/BrainRoundAnswer.mjs:95`: drop legacy `EntryKind.Relationship` handling (full XML tree grammar in Task 3).
    - `src/store/CharacterTemplate.mjs` (`:315-318`) & `src/store/LibraryStore.mjs` (`:119, 123, 804, 890, 1072, 1105, 1170, 1197`): persist `preset_relationships_json` and auto-convert legacy `lorebookEntries` `kind === 'relationship'` so `library-store` stays green.
    - `src/generator/CampaignGeneratorService.mjs` (`:441, 1617, 1638`) & `src/import/ZetaPlotStructurer.mjs` (`:152, 1162, 1179, 1205`): minimal compile-safe switch converting `<lorebook kind="relationship" about="...">` before `CardEntryRules.checkAbout` (full DTO emission in Task 2).

### Tests (Task 1)
- Update **all 10 schema-pinned test files** from `26 -> 27`:
  - `tests/builder-drafts-store.test.mjs:23`
  - `tests/scene-images-store.test.mjs:74`
  - `tests/story-drive-stage4-core.test.mjs:26`
  - `tests/solo-store.test.mjs:25`
  - `tests/relational-knowledge.test.mjs:64`
  - `tests/flashback-store.test.mjs:38`
  - `tests/world-state-store.test.mjs:41`
  - `tests/stage5-hooks-lorebook-core.test.mjs:25`
  - `tests/library-store.test.mjs:29`
  - `tests/store.test.mjs` (`:2042, 2043` add `27`; `:9375, 9498, 9951, 11236, 11573, 13023, 13333, 13674, 14118, 14119` (`PRAGMA user_version = 28`), `:14120` (`28` vs `27`), `:14423` description).
- Update **`tests/reply-log.test.mjs:112, 191`** (`43 -> 45` `ReplyLogAction.AllValues` + label assertions for the 2 new actions).
- Update `stance -> bond` assertions in `tests/world-state-store.test.mjs`, `tests/world-state-migration.test.mjs`, `tests/world-state-extractor.test.mjs`, `tests/scribe.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`, `tests/engine.test.mjs`.
- Update `EntryKind.Relationship` / proposal-shape assertions:
  - `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/relational-knowledge.test.mjs`, `tests/library-store.test.mjs`.
  - `tests/generator.test.mjs:440-449, 836-839`.
  - `tests/zeta-plot-import.test.mjs:932-940`.
  - `tests/engine.test.mjs:6864, 8297, 8519, 10069-10082, 14991-15160, 15232-15443, 17416-17420, 17909-17920`.
  - `tests/http.test.mjs:5416, 5596-5608, 5772-5787, 5856-5864, 5980-5998, 6430, 7069` (`ProposalKeys` adding `payload`), `:7246` (`ProposalResultKeys` adding `relationship`).
- **New `tests/relationship-tree-store.test.mjs`:**
  - All 4 enums (`label()` throws `RangeError` on unknown, `isValid()`).
  - Schema v26 -> v27 upgrade on an isolated temp SQLite DB seeded with: flat `character_relationships.stance`, multi-version `card_entries` `relationship` chain (operator baseline + replaced round entries + current entry + `needs_review = 1` + `replaces_entry_id` self-ref + renamed character via `about_character_id` + character with `aliases_json`), `pending`/`accepted`/`dropped` `brain_proposals` referencing those `card_entries`, a Scribe subject in `scribe_books.book_json`, a `character_templates` row with legacy `relationship` lorebook entry, a `campaign_builder_drafts` row with legacy `relationship` entry, and a non-null `turns.world_state_before_json`. Assert zero lost history, `PRAGMA foreign_key_check` empty, `turns.world_state_before_json` cleared for migrated campaign, `card_entries` rejects new `kind = 'relationship'`, `brain_proposals` accepts all 5 `rel_*` actions (with `kind = null`), and **re-running Step 27 on the already-v27 schema succeeds idempotently**.
  - `createCardEntry` rejects `{ kind: 'relationship', text: 'x' }` with `RangeError` (not SQLite `CHECK` error).
  - Counter allocation past `9`: allocate `RF1..RF11` and `RM1..RM11`, verify zero collision and monotonic suffixes (`SUBSTR` fix).
  - `RelationReveal` / `RelationConceal` succeeds on `RM#` (`updated_at` bound cleanly).
  - `captureSnapshot` emits flat roots + `relationshipFacets` + `relationshipMilestones`; legacy pre-v27 `restoreSnapshot` containing `stance` restores cleanly without `TypeError`.
  - `syncEntityLabel` updates facet & milestone knower labels; `cleanupDeletedCharacter` removes facet & milestone knower rows.
  - `#applyBrainProposal` / `acceptBrainProposal` (`{ bond, temperature }`) / `acceptAllBrainProposals` (bad row skipped, good rows applied) across all 5 `rel_*` actions, including `pinned` refusal and `clearTurnSnapshots` call.
  - `upsertRelationship` rejects unknown key `stance` with `TypeError`.

**Task 1 verification suites (bounded serial):**
`tests/relationship-tree-store.test.mjs`, `tests/reply-log.test.mjs`, `tests/world-state-store.test.mjs`, `tests/world-state-migration.test.mjs`, `tests/world-state-extractor.test.mjs`, `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/relational-knowledge.test.mjs`, `tests/library-store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/flashback-store.test.mjs`, `tests/scene-images-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/stage5-hooks-lorebook-core.test.mjs`, `tests/brain.test.mjs`, `tests/scribe.test.mjs`, `tests/engine.test.mjs`, `tests/generator.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`.

---

## Task 2 — Preset Relationships End-to-End (Templates, Builder Drafts, Generator & Zeta Importer)

### Modify Files
1. `src/store/CharacterTemplate.mjs`:
   - Full strict validation helper `CharacterTemplate.validatePresetRelationships(raw)` for the shared DTO (`toLabel`, `bond`, `temperature`, `visibility`, `pinned`, `facets[]`, `milestones[]`), using **explicit `TypeError` plain-object/allowed-key checks** (NOT `PlainObjectCheck.assert`, which throws `RangeError`), validating `RelationshipFacetKind`/`Strength`/`MilestoneWeight`/`WorldStateVisibility` enums, enforcing `MaxBondLength`/`MaxTemperatureLength`/`MaxFacetTextLength`/`MaxMilestoneSummaryLength`.
2. `src/store/LibraryStore.mjs` (`:119, 123, 178-205, 804, 890, 1032-1130, 1170, 1197`):
   - Add `loadOutgoingRelationships` callback to `LibraryStore.Settings.RequiredFunctionDependencies` (wired in `SqliteStore.mjs:1161` as `(campaignId, characterId) => this.#worldState.listRelationships(campaignId, ...)`).
   - Full round-trip for `preset_relationships_json`, including **`saveCharacterTemplateFromCampaign`** (`:1032`) copying outgoing `character_relationships` trees (with facets/milestones) from the campaign into `character_templates.preset_relationships_json`.
3. `public/components/BuilderDraftState.mjs` (`:250-256, 518-521, 2102-2225`):
   - Add `presetRelationships[]` normalization, validation, and add/edit/remove helpers on cast member drafts (keeping `src/store/BuilderDraft.mjs` opaque).
   - **Keep `LorebookKind.Relationship` present in `BuilderDraftState.mjs` until Task 6** (so `BuilderCharactersSection.mjs` and `tests/builder-ui.test.mjs` stay green at Commit 2; retired together in Task 6).
4. `src/store/SqliteStore.mjs`:
   - Complete `createCampaignFromWizard` pass-2 seeding using `CharacterTemplate.validatePresetRelationships`, resolving `toLabel` via the separate name/alias lookup (fallback `subject:<slug>`), inserting `R#`, `RF#`, and `RM#` rows with default `visibility: 'hidden'`, default knower = `from`, and `pinned: true` on authored baselines/core milestones.
5. `src/generator/CampaignGeneratorService.mjs` (`:441, 1622-1670`) & `src/import/ZetaPlotStructurer.mjs` (`:152, 1165-1227`) & `src/import/ZetaPlotImporter.mjs`:
   - Emit `presetRelationships[]` (instead of `lorebookEntries` `kind: 'relationship'`), updating prompt instruction constants at `CampaignGeneratorService.mjs:441` and `ZetaPlotStructurer.mjs:152`, and converting legacy `<lorebook kind="relationship" about="...">` cleanly into `{ toLabel, bond, temperature: '', visibility: 'hidden', pinned: true, facets: [], milestones: [] }`.

### Tests (Task 2)
- `tests/library-store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/generator.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/relational-knowledge.test.mjs`, `tests/store.test.mjs`, `tests/library-ui.test.mjs:3011-3018` (update expected `lorebookEntries.length` if `validateInput` auto-converts legacy `relationship` out of `lorebookEntries` into `presetRelationships`).
- Breaking test: seed a Tralliska the Gray -> Frost Stormcrown preset relationship (former lovers, currently brother/sister, `loves` + `trusts` `deep` hidden pinned facets, `core` pinned milestone) via `createCampaignFromWizard` using an alias target name (`"Frost"` -> resolved to Frost's UUID); assert `R#`/`RF#`/`RM#` rows created, `pinned === true`, zero `card_entries` `kind = 'relationship'` rows, and unknown key on preset DTO throws `TypeError` (not `RangeError`).

**Task 2 verification suites (bounded serial):**
`tests/library-store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/generator.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/relational-knowledge.test.mjs`, `tests/store.test.mjs`, `tests/relationship-tree-store.test.mjs`, `tests/builder-ui.test.mjs`, `tests/library-ui.test.mjs`.

---

## Task 3 — Producers (`BrainRound` + `WorldStateExtractorService`)

### Modify Files
1. `src/brain/BrainRoundService.mjs`:
   - `#witnessedTurns(turns, characterId, { includeOwnMindPacket = false } = {})` (`:1228-1233`): pass `includeOwnMindPacket: true` for the main `BrainRound` call, `false` for `BrainSummaryRequest` (`:1264`).
   - `#turnsText(witnessedTurns, { includeTurnSeq = false, includeOwnThoughts = false } = {})` (`:1240-1254`): for `BrainRound`, prefix each turn line with `[#${turn.seq}] ` (grounding `<rel_milestone turn="...">`) and append `[private thought: ...]` on the character's own beats with non-empty `mindPacket.thoughts`. (Do NOT include thoughts in `BrainSummaryRequest`.)
   - Pass outgoing `character_relationships` trees (with `RF#`/`RM#` codes, `[pinned]`, `[public|hidden]`) to `BrainRoundRequest.buildMessages` and `BrainRoundAnswer.read`.
   - Update `RepairLines` / `DraftRepairLines` (`:59-63`) to document all 5 `<rel_*>` tags.
2. `src/brain/BrainRoundRequest.mjs`:
   - Render `<relationships>` section in `system` (replacing `EntryKind.Relationship` lines in `<lorebook>`).
   - Add `GF-04` rules in `Settings.Rule`:
     - **Non-observation boundary:** never record beliefs, knowledge, or relationship shifts from events framed as unseen, silent, or unshared unless plainly witnessed or told in `<witnessed>`.
     - **Anti-stale-want:** confirm a `want` has not been completed or superseded in `<story_state>` / `<witnessed>`; retire completed wants.
   - Add relationship instructions (never overwrite `bond` with one scene's moment; put scene carryover in `temperature`; evolve facets in small steps; never mutate `[pinned]`).
   - Document XML tags: `<rel_root>`, `<rel_facet>`, `<rel_facet_update>`, `<rel_facet_fade>`, `<rel_milestone>`.
3. `src/brain/BrainRoundAnswer.mjs`:
   - Extend `read({ text, aliases, entries, draft, cast, relationshipTrees = [], entityContext = null, turnMetaBySeq = new Map() })`:
     - Parse and validate all 5 `<rel_*>` tags (enum values, line hygiene via `CardEntryRules.findLineProblem`, target resolution via `WorldStateEntityResolver`, `RF#` ownership belonging to `character`, `pinned` protection on root/facet updates/fades).
     - Map `turn="..."` via `turnMetaBySeq` to `{ day, sceneNumber, turnSeq }` (defaulting to latest witnessed turn when omitted).
     - Invalid tags increment `droppedTags`.
     - Emit `ProposalAction.RelRoot` / `RelFacetAdd` / `RelFacetUpdate` / `RelFacetFade` / `RelMilestone` proposals with **top-level `kind: null`, `entryId: null`, `field: null`**, placing `facetKind` / `strength` / `weight` / `visibility` / `bond` / `temperature` / `summary` / `turnSeq` inside `proposal.payload` so `brain_proposals.kind` `CHECK` never fails.
4. `src/scribe/WorldStateExtractorService.mjs`:
   - Add shared `isMainCastOwner(entityRef, characters)` check (`from_kind === 'character' && tier === CharacterTier.Main && !isPlayer && !archived`). Reject any JSON relationship op whose `from` resolves to a Main Cast character with diagnostic `"Main Cast outgoing relationships are owned by Brain Rounds."` (logged via `serverLog.warn`, zero mutation).
   - Replace `"op": "set"` with full tree JSON ops: `root`, `facet_add`, `facet_update`, `facet_fade`, `milestone`, and `reveal`/`conceal` supporting `R#`, `RF#`, and `RM#`. Update system prompts and `RepairHeaderLines`.
   - Prompt defaults: `WorldStateExtractorService` creates `public` rows unless the event/scene marks it hidden.

### Tests (Task 3)
- `tests/brain.test.mjs`, `tests/engine.test.mjs` (`:14985-15560, 17340-19400`, including `:17901` `<witnessed>` `[#${turn.seq}] ` assertions), `tests/world-state-extractor.test.mjs`, `tests/format-repair.test.mjs`.
- Breaking tests:
  - `#309` Lysandra beat with saved own `<thoughts>` (*"I do not know what to do with a compliment that is not a bargaining chip"*) reaches `BrainRoundRequest` as `[private thought: ...]` with `[#309]` prefix; `BrainSummaryRequest` does NOT receive `[private thought: ...]`.
  - `#208`-shaped prompt verifies `GF-04` non-observation & anti-stale-want rules are present and unspoken player `((...))` remains stripped via `SpeakerLabel.line`.
  - `BrainRoundAnswer.read` sets `proposal.kind === null` on all 5 `rel_*` proposals, drops `<rel_facet_update>` targeting another character's `RF#`, drops mutations to `pinned` root/facet, rejects invalid facet kind, and maps `turn="309"` accurately.
  - `WorldStateExtractorService` rejects a `root`/`facet_add`/`milestone` op whose `from` is a Main Cast character (logged, zero DB change), accepts Recurring Cast / Walk-on NPC / Subject ops, and enforces `pinned` protection.

**Task 3 verification suites (bounded serial):**
`tests/brain.test.mjs`, `tests/engine.test.mjs`, `tests/world-state-extractor.test.mjs`, `tests/format-repair.test.mjs`, `tests/relationship-tree-store.test.mjs`, `tests/world-state-store.test.mjs`.

---

## Task 4 — Consumers & Deterministic Ref Pull (`WorldStateSlice`, `StorySlice`, `Director`, `SceneRoster`, `CharacterBrain`, `TurnEngine`, `PedantService`)

### Modify Files
1. `src/engine/WorldStateSlice.mjs`:
   - Add `'relationshipsPublicOnly'` to `AllowedSelectOptionKeys` (`:51`, boolean default `false`).
   - **Fix `#isVisibleToViewer` (`:173-178`):** restrict the `toKind`/`toRef` visibility shortcut strictly to `settings.EntryKind.Pact` so a `hidden` relationship/facet/milestone `from -> to` is NEVER leaked to `to` unless `to` is in `knowers`.
   - Node-level visibility filtering in `select()`:
     - `viewerRef === null && !relationshipsPublicOnly` (`Director`, `PedantService`): full tree.
     - `relationshipsPublicOnly === true` (`Narrator`): existing item/pact scoping unchanged; relationships filtered strictly to `visibility === 'public'` roots, facets, and milestones.
     - `viewerRef` equals `(fromKind, fromRef)` (`CharacterBrain` outgoing): full outgoing tree.
     - Other viewers: only `public` nodes or nodes where viewer appears in `knowers` (a `hidden` root hides the entire pair unless viewer is `from` or in root `knowers`).
   - Populate `hiddenForViewer` with hidden roots **plus** hidden `RF#` facets and `RM#` milestones belonging to visible `public` roots.
   - Milestone cap (`Settings.MaxNotableMilestonesPerPair: 5`): always emit all `core` milestones (newest first) + up to `5` most recent `notable` milestones per pair.
   - Reuse existing `includeIds` option (`:62`) in `formatForPrompt()`:
     - `includeIds: true`: `R#`, `RF#`, `RM#`, strength/status, `[hidden (known by: ...)]`, `[pinned]`.
     - `includeIds: false`: clean prose (`Bond:`, `Now:`, `Feels:`, `Key moments:`).
   - Add `WorldStateSlice.resolveDirectionRefs({ store, campaignId, targetCharacter, refs, maxRefs = 8, serverLog = null })`:
     - Parses/trims/uppercases/deduplicates comma-separated `RF#`/`RM#` codes capped at `Settings.MaxDirectionRefs: 8`.
     - Strict epistemic gate: keep row iff parent root `(fromKind, fromRef)` equals `('character', targetCharacter.id)`, OR both parent root and row are `public`, OR both parent root and row list `('character', targetCharacter.id)` in `knowers`.
     - Drops unknown/deleted/forbidden codes silently from prompt and calls `serverLog?.warn('relationship.ref_dropped', ...)`.
2. `src/engine/StorySlice.mjs`:
   - Add optional `includeWorldStateIds` (boolean, default `false`) to `AllowedBuildOptionKeys` and pass it as `includeIds` to `WorldStateSlice.formatForPrompt` (`:285-288`).
3. `src/engine/Director.mjs`:
   - Add optional `relationshipsText = ''` to `Director.planTurn` (`:628-683`) and `buildMessages`, rendering `<relationships>...</relationships>` in `system`.
   - Add `Settings.Attr.Refs: 'refs'`, `Settings.Attr.Focus: 'focus'`.
   - Parse optional `refs` (comma-separated array) and `focus` (trimmed string) on `<direction>` (`:1980-1993`); default `refs: []`, `focus: ''`.
   - Initialize `refs: Object.freeze([])`, `focus: ''` in `directorMissed` fallback synthesis (`:1685-1692`).
   - Add Ensemble Director `RelationshipContinuityRule` instructing Director to check `<relationships>`, cite `RF#`/`RM#` in `refs`, set `focus`, and never copy another character's private facet into `<situation>`, `<narrator>`, or a different character's `<direction>`.
4. **`src/engine/SceneRoster.mjs` (`:1667-1748, 1817-1825`):**
   - Normalize and forward `refs` (default `Object.freeze([])`) and `focus` (default `''`) from `rawDirections` onto Cast `responders` (`Object.freeze({ characterId, slug, name, beatGoal, reacting, refs, focus })`).
   - Initialize `refs: Object.freeze([])`, `focus: ''` on addressed-cast synthesis (`:1818-1825`).
5. `src/engine/CharacterBrain.mjs`:
   - Add optional `relationshipsText = ''` to `buildMessages` / `reply` (`:240-568`), rendered as `<relationships>` right after `<lorebook>` in `system` (`:391`).
   - Accept optional `direction.refs`, `direction.focus`, and `direction.resolvedRefLines`. Inside `[Stage note]` (`:464-492`), immediately after `Intent:` (`trimmedBeatGoal`), emit `Relationship anchors:` (with resolved lines) when non-empty and `Emotional focus: <focus>` when non-empty.
6. `src/engine/TurnEngine.mjs`:
   - Select `WorldStateSlice.select({ ..., viewerRef: null })` + `formatForPrompt(..., { includeIds: true })` and pass `relationshipsText` to `Director.planTurn`.
   - Add `relationshipsPublicOnly = false` to `#selectWorldStateForScene` (`:2741`) and pass `true` for `Narrator` (`:3968`).
   - For `CharacterBrain`, pass `{ ...brainWorldStateSelection, relationships: Object.freeze([]) }` into `StorySlice.build` (`:4502`) so relationships render **once** inside `<relationships>` (never duplicated inside `<story_state>`).
   - Before each `CharacterBrain` call, resolve `direction.refs` via `WorldStateSlice.resolveDirectionRefs` and pass `resolvedRefLines` + `focus` + `relationshipsText`.
   - Preserve `{ reacting, beatGoal, refs, focus }` across **all five** sites (`:1164-1171`, `:1191-1198`, `:1205-1208`, `:6364-6367`, and `<next>` handoff queue `:6532-6538`) and persist in `mindPacket.direction`.
7. `src/scribe/PedantService.mjs`:
   - Update `FactNumberPattern` (`:166`) to `/^(RF|RM|F|I|R|P)0*(\d+)$/iu` so `:570` accepts `RF#` and `RM#` lines.
   - Index in-scope `RF#` facets and `RM#` milestones inside `ledgerLines` and `structuredByCode` (`:1283-1302`) and inspect hidden `RF#`/`RM#` nodes under `public` roots from `speakerWorldSelection.hiddenForViewer` (`:1214-1234`).
   - Add `codePatterns.relationship_facet` and `codePatterns.relationship_milestone` branches at `:2026-2035`.
   - Support `R#`, `RF#`, and `RM#` in `resolveFinding()` (`:2085-2153`): `Told` calls `worldState.addKnower(campaignId, code, speakerKnower)` + `clearTurnSnapshots`; `Ruled` updates `bond` (preserving `temperature`, `visibility`, `knowers`), facet `text`, or milestone `summary` with `pinned: true` (or deletes row on empty replacement) + `clearTurnSnapshots`.

### Tests (Task 4)
- `tests/engine.test.mjs` (update `assert.deepEqual` on `result.plan.responders` at `:814-827, 879-894` + add new tests), `tests/scene-roster.test.mjs`, `tests/scribe.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/solo-engine.test.mjs`.
- Breaking tests:
  - **Real `#309 -> #327` arc survival:** Lysandra has `core` milestone `RM1` (`#309` firelight compliment) + `6` `notable` milestones; `Director` sees `RM1` with code, emits `refs="RF1,RM1" focus="keep firelight warmth under brisk harvest command"`; `SceneRoster.applyPlan` preserves `refs` and `focus`; `CharacterBrain` receives both exact lines inside `[Stage note]` right after `Intent:`, renders `<relationships>` **once** (absent from `<story_state>`), and drops the oldest `notable` milestone (keeping `RM1` + 5 recent `notable`).
  - **Cross-character leak denial:** `Director` cites Taryn's private `RF2` on Lysandra's `<direction>`; `resolveDirectionRefs` strips `RF2` from Lysandra's prompt and logs `relationship.ref_dropped`. Also verify `hidden` relationship `Frost -> Lysandra` is **not** visible to `Lysandra` (`toKind`/`toRef` shortcut restricted to `Pact` only).
  - **`Narrator` private-facet exclusion:** `public` root with a `hidden` facet omits the `hidden` facet from `Narrator`'s prompt while preserving `Narrator`'s item/pact scoping.
  - **Beat regeneration:** `regenerateBeat` preserves `refs` and `focus` from `mindPacket.direction` and re-resolves anchors.
  - **`PedantService`:** `FactNumberPattern` accepts `RF#`/`RM#`; `SecretLeak` fires on a `hidden` `RF#` under a `public` root; `Told` adds speaker to `relationship_facet_knowers`; `Ruled` on `R#` preserves `temperature`.

**Task 4 verification suites (bounded serial):**
`tests/engine.test.mjs`, `tests/scene-roster.test.mjs`, `tests/scribe.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/http-beat-regenerate.test.mjs`, `tests/solo-engine.test.mjs`, `tests/flashback-engine.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/book-pass.test.mjs`, `tests/http.test.mjs`, `tests/relationship-tree-store.test.mjs`, `tests/world-state-store.test.mjs`.

---

## Task 5 — Batched `RelationshipRestructureService` (SSE Preview / Apply / Dismiss)

### New Files
1. `src/scribe/RelationshipRestructureService.mjs` — mirrors `WorldStateMigrationService.mjs` (`RP #37`):
   - `Settings`: `PairBatchSize: 8`, `MaxOutputTokens: 4000`, `MaxReasoningHeadroom: 6000`, `ReplyLogAction.RelationshipRestructure`, `ReplyLogAction.RelationshipRestructureRepair`.
   - `previewStream({ campaignId, onProgress, signal })`: runs only when `relationships_restructured_at IS NULL` and relationship rows exist. **Zero transcript reads** — reads only existing `character_relationships` rows, their migrated `relationship_milestones` prose chains, and entity roster labels. Batches `8` pairs per call, 1-shot `FormatRepair`, 100% pair coverage verification. Per-pair output: `{ code, bond, temperature, facets[], milestones[] }` or `{ code, skip: true }`.
   - `apply(campaignId, approvedPayload)`: inside one transaction, updates each non-skipped pair's `bond`/`temperature`, replaces non-pinned migrated prose milestones with reviewed facets + milestones, clears `needs_review = 0` on restructured rows, calls `this.#store.worldState.clearTurnSnapshots(cleanCampaignId)`, and calls `this.#store.setCampaignRelationshipsRestructuredAt(cleanCampaignId, now)`.
   - `dismiss(campaignId)`: calls `this.#store.worldState.clearTurnSnapshots(cleanCampaignId)` (matching `WorldStateMigrationService.dismiss()` at `:2905`) and `this.#store.setCampaignRelationshipsRestructuredAt(cleanCampaignId, now)` without modifying relationship rows.
2. `tests/relationship-restructure.test.mjs`.

### Modify Files
3. `src/http/Router.mjs` (`:1113, 1307-1326`): accept optional `relationshipRestructureService = null` constructor dependency with auto-instantiation fallback when `null` (so direct `new Router(...)` test harnesses continue working).
4. `src/server.mjs` (`:430-440`): instantiate and pass `relationshipRestructureService` into `new Router(...)`.

### Tests (Task 5)
- `tests/relationship-restructure.test.mjs`:
  - 10-pair fixture splits into batches of `8` + `2`, asserts SSE progress events, 100% pair coverage, zero transcript reads.
  - Truncated/invalid JSON triggers 1-shot `FormatRepair` using `ReplyLogAction.RelationshipRestructureRepair`.
  - `skip: true` leaves pair untouched; `pinned` migrated milestones survive `apply()`; `turns.world_state_before_json` cleared; `campaigns.relationships_restructured_at` set.
  - `dismiss()` clears `turns.world_state_before_json` and sets timestamp without mutating relationships.
  - Unknown keys in `apply()` payload throw `TypeError`.

**Task 5 verification suites (bounded serial):**
`tests/relationship-restructure.test.mjs`, `tests/relationship-tree-store.test.mjs`, `tests/world-state-store.test.mjs`, `tests/http.test.mjs`.

---

## Task 6 — HTTP API & Shared Frontend UI

### New Files
1. `public/components/RelationshipsSection.mjs` — shared phone-first tree editor supporting:
   - *Live adapter* (`CharacterModal.mjs`): persists via `/api/campaigns/:id/relationships*`.
   - *Draft adapter* (`BuilderCharactersSection.mjs`, `CharacterTemplateEditor.mjs`): edits `presetRelationships[]` in memory until draft/template save.
   - Exported tree-card rendering/form helpers reused by `RelationsSubTab.mjs` (zero duplicated editor markup).
   - Required markers, `Save` rightmost / `Cancel` left, visibility/pin toggles at top of forms, `Clear review` control for `needs_review === true` rows, token-only CSS classes.

### Modify Files
2. `src/http/Router.mjs`:
   - Widen `Router.#Brain.AcceptKeys` (`:223`) to `Object.freeze(['text', 'bond', 'temperature'])` and forward validated `bond`/`temperature` at `:2635-2648`.
   - Keep combined `GET /api/campaigns/:id/relationships` response shape (`relationships`, `relationshipsTotal`, `pacts`, `pactsTotal`, `page`, `pactPage`, `pageSize`), upgrading each relationship with nested `facets[]` and `milestones[]`, adding **`relationshipsRestructuredAt`**, `?fromKind=`, `?fromRef=`, `?includeFaded=`.
   - Keep `PUT /api/campaigns/:id/relationships` verb and `#requireEnsembleCampaign` guard (using `bond` + `temperature`) and call `clearTurnSnapshots(campaignId)` on manual writes.
   - Add CSRF-protected, strict-key-validated, lock/idle-guarded routes (each calling `clearTurnSnapshots(campaignId)` on mutation):
     - `PATCH /api/campaigns/:id/relationships/:relId`
     - `DELETE /api/campaigns/:id/relationships/:relId`
     - `POST /api/campaigns/:id/relationships/:relId/facets`
     - `PATCH /api/campaigns/:id/relationships/:relId/facets/:facetId`
     - `DELETE /api/campaigns/:id/relationships/:relId/facets/:facetId`
     - `POST /api/campaigns/:id/relationships/:relId/milestones`
     - `PATCH /api/campaigns/:id/relationships/:relId/milestones/:milestoneId`
     - `DELETE /api/campaigns/:id/relationships/:relId/milestones/:milestoneId`
     - `POST /api/campaigns/:id/world-state/restructure-relationships/preview` (SSE `Accept: text/event-stream`)
     - `POST /api/campaigns/:id/world-state/restructure-relationships/apply`
     - `POST /api/campaigns/:id/world-state/restructure-relationships/dismiss`
3. `public/api.mjs` (`:1125-1136` and relationship client methods) & `public/app.mjs` (`:1885-1912`):
   - Forward `{ text, bond, temperature }` in `acceptBrainProposal`; refresh `RelationsSubTab` whenever any `rel_*` proposal is accepted (single or `Accept All`).
   - Add client methods and state refresh for roots/facets/milestones and SSE restructure stream.
4. `public/components/RelationsSubTab.mjs`: expandable relationship tree cards reusing `RelationshipsSection.mjs` helpers + conditional **Restructure relationships** banner (`relationshipsRestructuredAt === null`) & 3-state (`running`/`error`/`review`) SSE modal mirroring `RP #37`. Pacts stay unchanged below.
5. `public/components/InspectorDrawer.mjs` (`:1756, 1916, 1970-2030, 5917`): forward `relationshipsRestructuredAt` and restructure preview/apply/dismiss callbacks to `RelationsSubTab.mjs`, and display `entry.bond` instead of `entry.stance` in migration preview UI (`:5917`).
6. `public/components/CharacterModal.mjs` (`:45, 52, 341, 1781`), `public/components/BuilderCharactersSection.mjs` (`:272-275, 1465-1604`), `public/components/BuilderDraftState.mjs` (`:250-256, 518-521, 2102-2225`), `public/components/CharacterTemplateEditor.mjs` (`:86-105, 380, 676, 1219, 1821, 2010-2061`): retire hardcoded `Relationship` lorebook handling (including dead constants `LorebookAboutRequired` and `LorebookDuplicateRelationship`); mount `RelationshipsSection.mjs`.
7. `public/components/LorebookSection.mjs`: remove `Relationship` from add-entry kind selector.
8. `public/components/BrainTab.mjs` (`:148-151`): add all 5 `rel_*` action constants and render structured relationship proposal cards with Accept / Edit (`bond` + `temperature` inputs for `rel_root`) / Drop / Accept All.
9. `public/styles.css`: token-only phone-first styles matching Warm Ink & Warm Paper themes (zero inline styles, zero raw colors).

### Tests & Browser Check (Task 6)
- `tests/http.test.mjs`, `tests/ui.test.mjs`, `tests/builder-ui.test.mjs` (`:3755-3767`), `tests/library-ui.test.mjs` (`:2978, 3011-3018`), `tests/library-http.test.mjs`, `tests/builder-drafts-http.test.mjs`.
- Isolated browser check against a scratch copy of `local/worlds.sqlite` (no API key, no cloud sync): verify `Book -> Memory -> Relations & Pacts` expandable tree cards & Restructure banner, `CharacterModal` Relationships section, `LorebookSection` omitting `Relationship`, `BrainTab` rendering a `rel_root` (editing `bond` and `temperature` independently) + `rel_facet_add` + `rel_milestone` proposal card, and `Builder` / `Library` preset relationship editing.

**Task 6 verification suites (bounded serial):**
`tests/http.test.mjs`, `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/library-http.test.mjs`, `tests/builder-drafts-http.test.mjs`, `tests/relationship-restructure.test.mjs`, `tests/relationship-tree-store.test.mjs`.

---

## Adversarial Plan Review Log (2026-12-21)

Reviewed by fresh `research` subagent (`Gemini Carbon (High)`). Returned **7 High, 5 Medium, 2 Low, 1 Nit**; key findings spot-checked on actual code lines and all 15 cured above (0 contradictions to locked Forks 1–6):
- **High (7):** (1) added `SceneRoster.mjs:1667-1748, 1817-1825` + `Director.mjs:1685-1692` + `TurnEngine.mjs:6532-6538` to forward `refs`/`focus` (plus `tests/scene-roster.test.mjs` & `tests/engine.test.mjs:814-827, 879-894`); (2) added `clearTurnSnapshots` in Step 27, `dismiss()`, `acceptBrainProposal`/`acceptAllBrainProposals`, `PedantService`, and manual REST edits so turn rollback cannot erase migrated or accepted relationships; (3) fixed Task 1 green boundary (`tests/reply-log.test.mjs:112, 191`, `generator.test.mjs`, `zeta-plot-import.test.mjs`, `engine.test.mjs`, `http.test.mjs` `ProposalKeys`/`ProposalResultKeys`, `SqliteStore.createCardEntry:2744` `EntryListKindOrder`, `#slotTakenMessage`, `CardEntryRules` dead constants); (4) made Step 27 idempotent via `hasColumn` guards and added `updated_at TEXT NOT NULL` to `relationship_milestones`; (5) widened `Router.#Brain.AcceptKeys` (`:223`) + `public/api.mjs` + `public/app.mjs` for `{ bond, temperature }` and `RelationsSubTab` refresh; (6) added `PedantService` `FactNumberPattern` (`:166`), `structuredByCode` (`:1283-1302`), and `codePatterns` (`:2026-2035`) for `RF#`/`RM#`; (7) kept `LorebookKind.Relationship` in `BuilderDraftState.mjs` until Task 6 and updated `tests/library-ui.test.mjs:3018`.
- **Medium (5):** (8) restricted `WorldStateSlice.#isVisibleToViewer` `toKind`/`toRef` shortcut to `Pact` only, deduped `<relationships>` from `<story_state>` in `CharacterBrain`, and forwarded `relationshipsPublicOnly` through `TurnEngine.#selectWorldStateForScene`; (9) added `tests/engine.test.mjs` to Task 3; (10) specified `JSON.parse(aliases_json)` + `about_character_id` priority in Step 27, `proposal.kind = null` for all 5 `rel_*` actions, and flat roots in `captureSnapshot`; (11) added `SqliteStore.setCampaignRelationshipsRestructuredAt`, `Router` constructor auto-instantiation fallback in Task 5, and `InspectorDrawer` -> `RelationsSubTab` callback forwarding in Task 6; (12) explicit `TypeError` check in `CharacterTemplate.validatePresetRelationships` (not `PlainObjectCheck.assert`), fixed method name `saveCharacterTemplateFromCampaign`, and wired `loadOutgoingRelationships` in `SqliteStore.mjs:1161`.
- **Low (2) & Nit (1):** (13) wired `needs_review` lifecycle into `#markBrainAfterTurnChange`, operator edits, `Restructure.apply()`, and UI; (14) added missing sibling integration suites to Task 4; (15) fixed line citations (`tests/store.test.mjs:14119`, `WizardCastKeys:353`, `WorldStateExtractorService.mjs:2012`, `CampaignGeneratorService.mjs:441`, `ZetaPlotStructurer.mjs:152`, and dead UI constants in `BuilderCharactersSection.mjs:272-275` / `CharacterTemplateEditor.mjs:380`).
