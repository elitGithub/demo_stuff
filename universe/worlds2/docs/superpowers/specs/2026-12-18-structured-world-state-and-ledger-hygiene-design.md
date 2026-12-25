# Structured World State (Items, Relationships & Pacts) and Scribe/BookPass Hygiene — Design Spec

Date: 2026-12-18
Scope: `universe/worlds` (`RP #36` / `GF-01`, `GF-02`, `GF-03`)
Status: Approved (2026-12-18)

## 1. Summary & Root Cause

Live playtesting on *Finally Unsealed* (`6cc6fbfa-0a00-4060-9b7d-715a62a7c082`, Turns `#176`–`#210`, `local/reply-logs/finally-unsealed-6cc6fbfa.jsonl`) surfaced four linked defects in Worlds' flat-text Scribe ledger:

1. **Stale `belonging` (`List`) facts survive forever (`GF-01`):** On Turn `#176`, Lysandra split the 300 replicated silver coins on the attic wash-stand (`F575`, `#154`) into 50 in her pouch (`F626`), 100 for Morwen, and 150 in Frost's void (`F618`). Because `belonging` is a `List` category (`src/scribe/ScribeCategory.mjs:33`), filing `F618`/`F626` appended without retiring `F575`. Neither `#176` Scribe nor Scene 9's `book_pass` emitted `ENDED:` on `F575`, and `BookPassService.mjs:609` restricts `sourcesByPosition` to the closing scene's messages—so once Scene 9 closed, nothing could ever reconcile `F575` against `F618`/`F626`. On Turn `#208`, Narrator rendered the 300 coins back by the pitcher, Pedant passed it as canon, and Turn `#210` Director copied them into `<situation>`.
2. **`ScribeReplay` never auto-replaces `Moving` facts:** `ScribeAnalyzer.mjs:195` tells Scribe that adding a new `status`, `location`, `role`, or `relation` in `=== FACTS` replaces the old one, yet `ScribeReplay.file()` (`src/scribe/ScribeReplay.mjs:622-693`) never supersedes prior `Moving` facts. As a result, Frost's `<story_state>` stacked three active `location` facts (`Glass-Fissure Vault`, `silt-crusher's den`, `registry wicket`), and `Lysandra -> Frost` stacked seven overlapping `relation` lines mixing attitudes and oaths.
3. **`book_pass` reasoning token exhaustion (`GF-02`):** `BookPassService.Settings` (`MaxTokensCap: 2500`, `MaxReasoningHeadroom: 2000`, `4500` total) exhausted all `4500` tokens in hidden reasoning 3/3 times on `deepseek/deepseek-v4.1-flash-1214` at `reasoning: low` (`#203` x2, `#208`), wasting 12–49s per scene cut and falling back to `reasoning: none`.
4. **`book_pass` / Scribe bloat & premature thread close (`GF-03`):** On `#208`, `book_pass` (on `reasoning: none` fallback) prematurely closed `T179` (*Garrow's tally-board*) before the second bell even rang and re-added `#206` facts; Frost accumulated four near-identical copies of his obscurity-field `ability`; and `#210` Scribe filed two one-off Taryn remarks as permanent `ability` facts.

**Architectural shift:** Mutable world state that changes by transition—**Items/Inventory** (owner/place/split/consume) and **Relationships & Pacts** (1 standing attitude per pair + multi-row durable oaths/bargains/debts)—belongs in queryable SQLite tables with explicit delta operations, not append-only flat text rows inside `scribe_books.book_json`.

---

## 2. Locked Operator Rulings (2026-12-17 – 2026-12-18)

1. **Fork 1 -> Option A (Core ledger hygiene + ledger wider cleanup):** Tackle `ScribeReplay` `Moving` auto-replacement, structured Items + Relationships & Pacts tables, cross-scene scoped reconciliation, and `book_pass` reasoning/anti-bloat hygiene (`GF-01`, `GF-02`, `GF-03`). Keep wider playtest items (`GF-04` `brain_round` leak, `GF-05` Narrator `@handle:` resolution, `GF-06` `SceneGate` `<fact>` length cap) ledgered for a future full system pass.
2. **Fork 2 & 2b & 3 -> Option A (Items + Relationships & Pacts in SQLite; `location`/`status`/`role` auto-replace in `ScribeReplay`):**
   - Move **Items / Inventory** (replacing Scribe `belonging`) and **Relationships & Pacts** (replacing Scribe `relation`, split into 1 standing `stance` per `(from -> to)` plus multi-row durable `pacts` for oaths/bargains/debts) into SQLite tables now before *Finally Unsealed* grows larger.
   - Fix `ScribeReplay` to auto-replace older non-pinned `location`, `status`, and `role` facts on new `=== FACTS` and `Change`/`Refine`.
   - Keep `campaigns`, `glossary_entries`, and `card_entries` in their existing SQLite tables; keep Scribe lean for Fixed identity, single-slot `location`/`status`/`role`, durable narrative facts (`background`, `ability`, `trait`, `feature`, `rule`), temporary `condition`, `THREADS`, and `NIGHTS`.
3. **Fork 4 -> Option A (Scribe + `book_pass` emit structured deltas — strictly scoped, never full-story reads):** Post-turn Scribe and scene-end `book_pass` emit `=== ITEMS`, `=== RELATIONS`, and `=== PACTS` delta blocks referencing stable IDs (`I#`, `R#`, `P#`) in the same LLM calls (zero extra LLM calls per turn). Only post-turn stages see what Cast minds hand over, split, or swear during their replies.
4. **Fork 5 -> Option A (Scoped opportunistic cleanup inside `book_pass`):** Neither Scribe nor `book_pass` ever reads the full transcript. Both receive only new-turn / closing-scene messages plus scoped active state (items held by active/mentioned people or at the current scene; relations/pacts involving active/mentioned people). Lift `book_pass`'s rule barring edits to facts/items/pacts created in earlier scenes so `book_pass` can retire contradictions or duplicates visible in its scoped state.
5. **Fork 6 -> Option A (One-shot Inspector "Migrate to Tables" with Preview/Apply):** Schema v24 creates empty tables for existing campaigns (new campaigns and importers start migrated). Legacy campaigns with active Scribe `belonging`/`relation` rows show a **Migrate to Tables** banner in Inspector `Book -> Memory` that runs one LLM pass over **only** those active `belonging`/`relation` rows (never transcripts), presents an editable/reviewable diff preview, and on Apply writes the tables and retires the migrated Scribe rows.
6. **Fork 7 -> Option A (Inside Ensemble `Book` tab):** Keep the 5 top-level Ensemble Inspector tabs (`Now`, `Cast`, `World`, `Book`, `Settings`) and `Book`'s 3 sub-tabs (`Memory`, `Findings`, `Brain`). Inside `Book -> Memory`, add `Items` and upgrade `Relations` -> `Relations & Pacts` in `#MemorySections`, and surface the **Migrate to Tables** banner at the top of `Book -> Memory`.
7. **Fork 8 -> Option A (Full epistemic parity — `public` | `hidden` + explicit knower join tables, wired to `StorySlice` & `Pedant`):** Items, Relationships, and Pacts support `visibility: 'public' | 'hidden'` plus knower join tables and `REVEAL`/`CONCEAL` delta ops. `StorySlice` filters by visibility for `CharacterBrain`; `Pedant` checks active/recently-changed Items, Relationships, and Pacts for `CONTRADICTIONS` and `hidden` rows for `SecretLeak` (with `Told` resolution adding Cast or Encounter NPC speakers to the knower table, and `Ruled` resolution updating and pinning the structured row).
8. **Fork 9 -> Option A (Raise `BookPassService` budget to match `ScribeService` + tighten anti-bloat rules):** Raise `BookPassService.Settings` to `MaxTokensCap: 6500` and `MaxReasoningHeadroom: 8000` (matching operator's live `ScribeService` values) and tighten `BookPassService` + `ScribeAnalyzer` prompts against premature time-gated thread closes, duplicate re-filings, and one-off `ability` bloat.

---

## 3. Anti-Goals (A Build That Does Any of These Fails)

- Reading full campaign transcripts in `ScribeService`, `BookPassService`, or `WorldStateMigrationService`.
- Adding an extra per-turn LLM call ("State Clerk") or new model/sampling slot.
- Wiring Scribe or `Book` into Solo campaigns (Solo stays untouched).
- Fixing `GF-04` (`brain_round` leak), `GF-05` (Narrator `@handle:` resolution), or `GF-06` (`SceneGate` `<fact>` length cap) in this wave — they stay queued for the wider system pass.
- Breaking legacy pre-migration campaigns: until a legacy campaign applies or dismisses **Migrate to Tables**, its existing Scribe `belonging`/`relation` facts must continue rendering in `<story_state>` and Pedant without data loss.
- Weakening `RP #34` 4-tier Scribe visibility, `RP #33` parenthesized citation tolerance, flashback isolation, pinned-fact protection, or turn-delete/regenerate rollback.
- Removing `Book -> Findings` or `Book -> Brain` sub-tabs, or adding direct Book `Facts` editing (still deferred to UI Phase 2C; direct CRUD in this wave applies strictly to the new `Items`, `Relations`, and `Pacts` tables).

---

## 4. Contract Seam Matrix

| Layer | File(s) | Responsibility / Contract | Change in This Wave |
|---|---|---|---|
| Enums & Entity Resolver | `src/store/enums/ItemHolderKind.mjs` (new), `src/store/enums/ItemStatus.mjs` (new), `src/store/enums/PactStatus.mjs` (new), `src/store/enums/WorldStateVisibility.mjs` (new), `src/store/enums/EntityRefKind.mjs` (new), `src/store/WorldStateEntityResolver.mjs` (new) | Frozen TitleCase enums matching `HookStatus` / `EncounterNpcPresence` (`AllValues`, `label()` throwing `RangeError`, `isValid()`); canonical `(kind, ref, label)` resolution across Cast (`character:<id>`), Encounter NPCs (`npc:<handle>`), Places (`place:<slug>`), Storage (`storage:<ownerKind>:<ownerRef>:<slug>`), and Scribe Subjects (`subject:<slug>`). | New frozen enums + single resolver used across store, Scribe, BookPass, StorySlice, Pedant, Migration, and HTTP. |
| Persistence & Migration | `src/store/SchemaUpgrades.mjs`, `src/store/SqliteStore.mjs`, `src/store/WorldStateStore.mjs` (new), `src/store/schema.sql` | Schema **v24**: `campaign_items` (`code: I#`), `campaign_item_knowers`, `character_relationships` (`code: R#`), `character_relationship_knowers`, `character_pacts` (`code: P#`), `character_pact_knowers`, `turns.world_state_before_json`, `campaigns.world_state_migrated_at`, and `findings.speaker_kind` / `speaker_ref` / `speaker_label`. Atomic snapshot rollback on `deleteLastAssistantTurn`, `deleteLastTurnPair`, and `replaceAssistantBeatSegment`; label sync on `updateCharacter` / `updateEncounterNpc`; ref cleanup on `deleteCharacter`; `#mapCampaign` exposes `worldStateMigratedAt`; `createCampaign` initializes `world_state_migrated_at = created_at`. | Schema v24 upgrade (`PRAGMA foreign_keys = OFF` + `foreign_key_check` safe); v24 backfill passes `turns` `order` into `ScribeReplay.run` and leaves `world_state_migrated_at = NULL` only when active (`InForce` or `Disputed`) Scribe `belonging`/`relation` rows exist. |
| Scribe Replay & Retire Ruling | `src/scribe/ScribeReplay.mjs`, `src/scribe/ScribeLogCore.mjs` | Auto-supersede older `InForce` `location`, `status`, and `role` facts in both `ScribeReplay.file()` and `ScribeReplay.succeed()` (`Change`/`Refine`); limit permanent `book.decided` freeze at `ScribeReplay.run:1664,1777` to `Kind.Fixed` so an `EditFact`-corrected `location`/`status`/`role` can still move in later turns. Add `ScribeLogCore.Ruling.RetireMigratedFact` so `WorldStateMigrationService.apply` can cleanly end any migrated `belonging`/`relation` fact (including `made: true` or `decided` facts) without failing `unnamed` or skipping `decided`. | Targeted replay helpers + clean migration retirement ruling. |
| Structured Delta Parsing & Producers | `src/scribe/ScribeAnswer.mjs`, `src/scribe/ScribeAnalyzer.mjs`, `src/scribe/ScribeRepairFeedback.mjs`, `src/scribe/ScribeOperationFilter.mjs`, `src/scribe/ScribeService.mjs`, `src/scribe/BookPassService.mjs` | Parse `=== ITEMS`, `=== RELATIONS`, `=== PACTS` in `ScribeAnswer` (`extractFields` glued `(#n)` citations, `sourceCitation`, optional `hidden` stripped before `ScribeAnswer.text()`, `SPLIT` `;;` / lookahead `;` splitting). Pass `forbidCategories: ['belonging', 'relation']` into `ScribeAnswer.parseStory()` when `worldStateMigratedAt !== null` so forbidden rows enter `parsed.refused` BEFORE `FormatRepair.run` (with updated `ScribeRepairFeedback` hints) plus defense-in-depth drop in `ScribeOperationFilter`. `BookPassService` bumps `MaxTokensCap: 6500` / `MaxReasoningHeadroom: 8000`, lifts closing-scene-only lock on retirement ops, attributes scene-break `world_state_before_json` snapshots to the triggering `snapshotTurnId`, and enforces anti-bloat / time-gated-thread rules. Multi-turn batch Scribe sorts deltas ascending by `seq` and snapshots per `turnId`; both services re-check `AbortError.throwIfAborted(signal)` before DB writes. | Both sides of delta contract shipped together; flashback turns never mutate live present-day structured tables. |
| Scoped State Slice & Prompt Consumers | `src/engine/WorldStateSlice.mjs` (new), `src/engine/StorySlice.mjs`, `src/engine/TurnEngine.mjs`, `src/scribe/PedantService.mjs` | `WorldStateSlice` selects scoped Items/Relations/Pacts filtered by visibility (`public`, holder/participant, or knower). `StorySlice` renders `<items>`, `<relations>`, `<pacts>` and suppresses legacy Scribe `belonging`/`relation` once `worldStateMigratedAt !== null`. `PedantService` parses `F#`/`I#`/`P#`/`R#`, includes Encounter NPC speakers, removes the empty-`state.facts` early-exit when structured state exists (matching `TurnEngine.#schedulePostTurnBookkeeping`), checks active + current-scene-retired Items/Relations/Pacts for `CONTRADICTIONS` and `hidden` rows for `SecretLeak`, and handles `resolveFinding()` (`Told` knower insert + `Ruled` pinned row update) for `I#`/`P#`/`R#`. | Single visibility/scoping helper across Director, Narrator, CharacterBrain, Scribe, BookPass, and Pedant. |
| One-Shot Legacy Migration | `src/scribe/WorldStateMigrationService.mjs` (new) | `preview(campaignId)`: reads ONLY active Scribe `belonging` + `relation` rows (zero turn transcripts), runs 1 structured LLM pass (`bookPass` -> `scribe` model), validates proposed rows. `apply(campaignId, approvedPayload)`: inside one transaction, writes tables, appends `ScribeLogCore.Ruling.RetireMigratedFact` for retired fact IDs, clears `turns.world_state_before_json = NULL` for the campaign (preventing post-migration turn rollback from wiping migrated tables), sets `world_state_migrated_at`, bumps `changeSeq`. `dismiss(campaignId)`: clears `world_state_before_json` and sets `world_state_migrated_at`. | Safe one-shot migration for *Finally Unsealed* and any pre-v24 campaign. |
| Templates, Importers & Generators | `src/store/SqliteStore.mjs` (`createCampaign`), `src/import/ZetaPlotImporter.mjs`, `src/generator/CampaignGeneratorService.mjs` | New campaigns created via Builder/Wizard/Generator/Zeta Importer inherit `world_state_migrated_at = created_at` via `createCampaign`. `ZetaPlotImporter` keeps its existing `dirty: insertedTurns.length > 0` post-import Scribe sync flow (which naturally emits the new structured blocks on first Scribe run); `ZetaPlotStructurer` and `CampaignGeneratorService` keep initial subjective relationships in `card_entries` (`kind = 'relationship'`). | Zero split-brain on fresh or imported campaigns. |
| HTTP API & Frontend UI | `src/http/Router.mjs`, `public/api.mjs`, `public/app.mjs`, `public/components/InspectorDrawer.mjs`, `public/components/ItemsSubTab.mjs` (new), `public/components/RelationsSubTab.mjs` (new), `public/styles.css` | Paginated REST CRUD for `/items`, `/relationships`, `/pacts` + `/world-state/migrate/{preview,apply,dismiss}` (CSRF, strict unknown-key validation, `#withCampaignLock(id, { exclusive: true })` + `#requireIdleCampaign` + `#awaitCampaignBookkeeping`). `GET /api/campaigns/:id/memory` returns `legacyWorldStateCount` and `worldStateMigratedAt`. `Book` keeps `Memory \| Findings \| Brain` sub-tabs; `Book -> Memory` `#MemorySections` becomes `Items \| Relations & Pacts \| Subjects \| Facts \| Threads \| Rulings` with the conditional **Migrate to Tables** banner + Preview/Apply modal. `public/app.mjs` loads/refreshes `/items` and `/relationships` on campaign load, tab open, and bookkeeping completion. | Modular sub-tab components keep `InspectorDrawer.mjs` maintainable; phone-first token-only CSS. |
| Verification & Docs | `tests/world-state-store.test.mjs` (new), `tests/world-state-migration.test.mjs` (new), `tests/scribe.test.mjs`, `tests/book-pass.test.mjs`, `tests/engine.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`, `docs/RP-TUNING-LEDGER.md`, `docs/MAJOR-TASKS-LEDGER.md`, `docs/GAMEPLAY-FINDINGS-LEDGER.md` | Isolated temp/in-memory SQLite tests covering every contract seam, break-it cases, and `code-law-audit`. | All seams verified together. |

---

## 5. Component Design

### 5.1 Enums & Canonical Entity Identity

New frozen TitleCase enums under `src/store/enums/` (matching `HookStatus.mjs` / `EncounterNpcPresence.mjs`: frozen key constants, `AllValues`, `label(value)` throwing `RangeError`, `isValid(value)`):
- `ItemHolderKind`: `Character` (`'character'`), `Npc` (`'npc'`), `Place` (`'place'`), `Storage` (`'storage'`)
- `ItemStatus`: `Active` (`'active'`), `Consumed` (`'consumed'`), `Destroyed` (`'destroyed'`), `Lost` (`'lost'`)
- `PactStatus`: `Active` (`'active'`), `Fulfilled` (`'fulfilled'`), `Broken` (`'broken'`), `Ended` (`'ended'`)
- `WorldStateVisibility`: `Public` (`'public'`), `Hidden` (`'hidden'`)
- `EntityRefKind`: `Character` (`'character'`), `Npc` (`'npc'`), `Subject` (`'subject'`)

`WorldStateEntityResolver` (`src/store/WorldStateEntityResolver.mjs`):
- Resolves any label, alias, or handle from Scribe/BookPass/API into a canonical `{ kind, ref, label }`:
  1. Exact match against Cast/Player `characters` (`id`, `name`, `slug`, aliases) -> `{ kind: 'character', ref: character.id, label: character.name }`.
  2. Exact match against active/departed `encounter_npcs` (`handle`, `name`) -> `{ kind: 'npc', ref: npc.handle, label: npc.name }`.
  3. Match against Scribe `subjects` (canonical label or `aka`) -> `{ kind: 'subject', ref: subject.id, label: subject.label }`.
  4. For item holders with explicit prefix `place:<Name>` -> `{ kind: 'place', ref: normalizeSlug(name), label: name }`; `storage:<Owner>:<Container>` -> resolves `<Owner>` then `{ kind: 'storage', ref: `${owner.kind}:${owner.ref}:${normalizeSlug(container)}`, label: `${owner.label} (${container})` }`.
  5. Unmatched named non-cast person/place fallback -> `{ kind: 'subject', ref: normalizeSlug(label), label }`.

### 5.2 Schema v24 (`SchemaUpgrades.mjs`, `schema.sql`, `WorldStateStore.mjs`)

Upgrade `SchemaUpgrades.Latest` from `23` to `24` (and mirror in `src/store/schema.sql` for fresh databases):

```sql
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
CREATE INDEX IF NOT EXISTS idx_campaign_items_campaign_status ON campaign_items (campaign_id, status);
CREATE INDEX IF NOT EXISTS idx_campaign_items_holder ON campaign_items (campaign_id, holder_kind, holder_ref);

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
  stance TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'hidden')),
  pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
  source_turn_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (campaign_id, code),
  UNIQUE (campaign_id, from_kind, from_ref, to_kind, to_ref)
);
CREATE INDEX IF NOT EXISTS idx_char_rels_campaign ON character_relationships (campaign_id);

CREATE TABLE IF NOT EXISTS character_relationship_knowers (
  relationship_id TEXT NOT NULL REFERENCES character_relationships(id) ON DELETE CASCADE,
  knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
  knower_ref TEXT NOT NULL,
  knower_label TEXT NOT NULL,
  PRIMARY KEY (relationship_id, knower_kind, knower_ref)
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
CREATE INDEX IF NOT EXISTS idx_char_pacts_campaign_status ON character_pacts (campaign_id, status);

CREATE TABLE IF NOT EXISTS character_pact_knowers (
  pact_id TEXT NOT NULL REFERENCES character_pacts(id) ON DELETE CASCADE,
  knower_kind TEXT NOT NULL CHECK (knower_kind IN ('character', 'npc', 'subject')),
  knower_ref TEXT NOT NULL,
  knower_label TEXT NOT NULL,
  PRIMARY KEY (pact_id, knower_kind, knower_ref)
);

ALTER TABLE turns ADD COLUMN world_state_before_json TEXT;
ALTER TABLE campaigns ADD COLUMN world_state_migrated_at TEXT;
ALTER TABLE findings ADD COLUMN speaker_kind TEXT;
ALTER TABLE findings ADD COLUMN speaker_ref TEXT;
ALTER TABLE findings ADD COLUMN speaker_label TEXT;
```

**Migration backfill rule in v24:**
- For each existing campaign, read its `scribe_books` row (if any) and `turns` (`SELECT id, seq FROM turns WHERE campaign_id = ? ORDER BY seq ASC`), replay via `ScribeReplay.run(log, order)`, and check whether any `belonging` or `relation` fact has `status === Status.InForce || status === Status.Disputed`.
- Campaigns with zero active/disputed `belonging`/`relation` facts (including all Solo campaigns) get `world_state_migrated_at = created_at`. Campaigns that do have active/disputed legacy facts keep `world_state_migrated_at = NULL`.
- `SqliteStore.createCampaign()` sets `world_state_migrated_at = created_at` for every newly created campaign; `SqliteStore.#mapCampaign()` exposes `worldStateMigratedAt`.

**Turn rollback contract (`world_state_before_json`):**
- Mirrors `turns.hooks_before_json`:
  - **Per-turn Scribe (including multi-turn batches):** Sort parsed structured deltas ascending by `position` (`seq`). Group by `turnId` in ascending `seq` order. Inside a single SQLite transaction, for each `turnId`, if `turns.world_state_before_json` is still `NULL`, snapshot `{ items, relationships, pacts }` (with knowers) onto that turn row immediately before applying that turn's deltas.
  - **Scene-break `BookPass`:** `TurnEngine` passes `snapshotTurnId = assistantTurnId` (the turn that triggered the scene change, e.g. `#15` opening Scene 3) to `BookPassService.runForScene()`. `BookPassService` snapshots pre-`BookPass` world state onto `snapshotTurnId.world_state_before_json` (if `NULL`) before applying structured deltas—so deleting/regenerating `#15` rolls back `BookPass`'s structured mutations too. Manual `POST /book-pass` passes `snapshotTurnId = null`.
  - **Delete / Regenerate / Beat-Replace:**
    - `SqliteStore.deleteLastAssistantTurn()` and `SqliteStore.deleteLastTurnPair()`: if any deleted turn carries a non-null `world_state_before_json` (choosing the earliest deleted turn in the pair with a non-null snapshot), restore the snapshot atomically inside the delete transaction.
    - `SqliteStore.replaceAssistantBeatSegment()`: if `turnId` carries a non-null `world_state_before_json`, restore the snapshot AND reset `turns.world_state_before_json = NULL` on `turnId` so the re-scheduled Scribe pass captures a fresh snapshot.
  - **Post-migration safety:** `WorldStateMigrationService.apply()` and `dismiss()` execute `UPDATE turns SET world_state_before_json = NULL WHERE campaign_id = ?` inside the migration transaction so deleting or regenerating a pre-migration turn can never overwrite migrated tables with an empty pre-migration snapshot.

**Entity rename & character deletion hygiene:**
- `WorldStateStore.syncEntityLabel(campaignId, kind, ref, newLabel)` runs inside `SqliteStore.updateCharacter` (on name change) and `SqliteStore.updateEncounterNpc` (on name change), refreshing `holder_label`, `knower_label`, `from_label`, `to_label`, and `storage:<kind>:<ref>:*` labels atomically.
- `SqliteStore.deleteCharacter(campaignId, characterId)` runs inside its delete transaction: deletes `*_knowers` rows matching `('character', characterId)`, deletes `character_relationships` and `character_pacts` where `from` or `to` is `('character', characterId)`, and marks items held by `('character', characterId)` or `storage:character:<characterId>:*` as `status = 'lost'`, `end_reason = 'holder removed'`.

**Code allocation & pinned protection:**
- Monotonic per-campaign codes (`I1..In`, `R1..Rn`, `P1..Pn`) computed as `max(numeric suffix) + 1` inside the write transaction, never reused.
- LLM deltas (`ScribeService` / `BookPassService`) NEVER modify, move, split, remove, or end any row with `pinned = 1`. (`REVEAL` and `CONCEAL` remain permitted on pinned rows.)

### 5.3 `ScribeReplay` `Moving` Auto-Replacement & Migration Retirement Ruling

In `src/scribe/ScribeReplay.mjs`:
- Add frozen `AutoReplaceMovingCategories = new Set(['location', 'status', 'role'])`.
- Extract shared helper `ScribeReplay.supersedeMovingHolders(book, fact, keys)`:
  - When `AutoReplaceMovingCategories.has(fact.category)` and `fact.status === Status.InForce`:
    - For every existing `InForce` holder in `book.inForce.get(key)` where `holder.id !== fact.id && holder.pinned !== true`:
      - Remove via `ScribeReplay.leave(book, holder, keys)` and set `holder.status = Status.Replaced`, `holder.replacedBy = fact.id`.
- Call `supersedeMovingHolders` from **both** `ScribeReplay.file()` (for new non-`Reported` `FACTS`) AND `ScribeReplay.succeed()` (when `Change`/`Refine` enters an `InForce` fact in `AutoReplaceMovingCategories`).
- Narrow `ScribeReplay.run` lines `1664` and `1777` permanent `decided` freeze to `ScribeCategory.Kind.Fixed` only, so an `EditFact` correction on a `location`/`status`/`role` fact updates that turn's value without permanently freezing future movement/status/role transitions into `Status.Reported`.
- Keep `relation` out of `AutoReplaceMovingCategories` so pre-migration campaigns preserve multi-facet legacy relations until migrated.
- Add `ScribeLogCore.Ruling.RetireMigratedFact` (`src/scribe/ScribeLogCore.mjs` + `ScribeReplay.mjs`): retires any referenced fact ID (`fact.id`, including `made: true` or `book.decided.has(id)`) to `Status.Ended` with `ended = { reason: 'migrated to structured world state' }` and leaves `book.inForce`.
- Align `ScribeAnalyzer.mjs` rule 7: state that `location`, `status`, and `role` auto-replace on replay, while `belonging` and `relation` go to `=== ITEMS`, `=== RELATIONS`, and `=== PACTS`.

### 5.4 Structured Delta Grammar (`=== ITEMS`, `=== RELATIONS`, `=== PACTS`)

Parsed by `ScribeAnswer.parseStory(text, { forbidCategories })`:
- Extend `ScribeAnswer.extractFields` (`src/scribe/ScribeAnswer.mjs:476-527`) to handle `ITEMS`, `RELATIONS`, and `PACTS` (including RP #33 piped or glued `(#n)` citations, `sourceCitation`, and stripping optional `hidden` token before calling `ScribeAnswer.text()`).

```text
=== ITEMS
ADD | Name | holder: <Label | place:Place Name | storage:Owner:Container> | qty/notes | [hidden] | #n
MOVE | I12 | holder: <Label | place:Place Name | storage:Owner:Container> | [notes] | #n
SPLIT | I12 | remaining: <qty or 0> | into: <holder> :: <qty/notes> ;; <holder> :: <qty/notes> | #n
UPDATE | I12 | qty_or_description | #n
REMOVE | I12 | status: consumed|destroyed|lost | reason | #n
REVEAL | I12 | <Knower Label | public> | #n
CONCEAL | I12 | reason | #n

=== RELATIONS
SET | From Label | To Label | standing attitude or bond (one short sentence) | [hidden] | #n
REVEAL | R3 | <Knower Label | public> | #n
CONCEAL | R3 | reason | #n

=== PACTS
ADD | From Label | To Label | oath, bargain, debt, or sworn duty | [hidden] | #n
UPDATE | P7 | updated summary | #n
END | P7 | status: fulfilled|broken|ended | reason | #n
REVEAL | P7 | <Knower Label | public> | #n
CONCEAL | P7 | reason | #n
```

**Grammar & validation details:**
- `SPLIT` branches split on `;;` (and fall back to `/;\s*(?=[^;]*::)/` if a model uses single `;`), so semicolons inside prose notes do not split branches mid-sentence. When `remaining` is `0` / `none` / `empty`, `I12` becomes `status = 'consumed'`, `end_reason = 'split'`, and each `into:` branch spawns a new `active` `campaign_items` row inheriting `name`, base description, `visibility`, and `knowers`.
- `RELATIONS` `REVEAL` / `CONCEAL` accept either `R#` code or `From Label | To Label` for resilience.
- **Migrated-campaign guard (wired BEFORE `FormatRepair`):** When `campaign.worldStateMigratedAt !== null`, `ScribeService` and `BookPassService` pass `forbidCategories: ['belonging', 'relation']` into `ScribeAnswer.parseStory()`. Forbidden `=== FACTS` rows are rejected directly into `parsed.refused` with `Reason.Category`. Following existing `FormatRepair` gating (`parsed.rows.size === 0 && parsed.refused.length > 0`), all-rejected replies trigger `FormatRepair.run` with updated `ScribeRepairFeedback` hints (documenting `=== ITEMS`, `=== RELATIONS`, `=== PACTS` and dropping `belonging`/`relation` from `FACTS` hints); mixed replies that already contain valid rows simply drop the forbidden `belonging`/`relation` rows without spending an extra repair call. `ScribeOperationFilter` keeps a defense-in-depth drop if repair is skipped/exhausted.
- **Flashback isolation:** When `turn.flashbackId !== null`, `ScribeService` skips structured world-state mutations on live tables (preserving suspended-present isolation).

### 5.5 Scoped State Slice (`WorldStateSlice.mjs`) & `BookPassService` Hygiene

**`WorldStateSlice.select(options)`** (`src/engine/WorldStateSlice.mjs`):
Inputs: `{ campaignId, store, subjectRefs, sceneLocation, viewerRef, includeRetiredForTurnIds }`.
- **Items selected:** `status = 'active'` AND (`holder_ref` matches any active/mentioned subject OR `holder_kind = 'storage'` whose owner prefix matches an active/mentioned subject OR `holder_kind = 'place'` matching normalized `sceneLocation` or a mentioned place). For `PedantService`, also include items retired (`consumed`/`destroyed`/`lost`) whose `source_turn_id` is in `includeRetiredForTurnIds` (current scene turns).
- **Relationships & Pacts selected:** `from` OR `to` matches any active/mentioned subject (`character_pacts.status = 'active'`, plus current-scene-ended pacts for Pedant).
- **Visibility filter (`viewerRef !== null` for `CharacterBrain`):** visible iff `visibility === 'public'` OR `viewerRef` is holder/storage-owner/participant OR `viewerRef` is in `*_knowers`.
- **Formatting in `StorySlice.mjs`:** renders `Items:`, `Relationships:`, and `Pacts & Oaths:` blocks inside `<story_state>` (omitted when empty), and suppresses legacy Scribe `belonging`/`relation` lines once `campaign.worldStateMigratedAt !== null`.

**`BookPassService` upgrades (`GF-01`, `GF-02`, `GF-03`):**
1. **Budget (`GF-02`):** `MaxTokensCap: 6500`, `MaxReasoningHeadroom: 8000` (matching operator's live `ScribeService` settings).
2. **Scoped opportunistic cross-scene retirement (`GF-01`):** `BookPassService` reads ONLY the closing scene's messages plus scoped active Items/Relations/Pacts/Facts. Retirement ops (`ScribeAnswer.Type.End`, `ITEMS: REMOVE/MOVE/SPLIT`, `PACTS: END`) may cite the closing scene's latest `#n` even when the stale row originated in an earlier scene, whenever active entries in the scoped view contradict or duplicate each other.
3. **Anti-bloat & thread-close tightening (`GF-03`):**
   - Rule in `BookPassService`: never close a time-gated or conditional thread (e.g., *"before the second bell"*, *"if the tally comes up short"*) until that deadline has passed or the condition is settled in the transcript.
   - Rule in `BookPassService` and `ScribeAnalyzer`: never re-file a fact, item, or pact already present in the prompt, and never file one-off remarks, tips, or single-turn tactics as permanent `ability` facts.

### 5.6 Pedant Integration (`PedantService.mjs`)

- **No false early-exit:** Both `TurnEngine.#schedulePostTurnBookkeeping` and `PedantService.checkTurn` continue whenever either Scribe has facts/subjects OR `WorldStateStore` has active/current-scene-retired items, relationships, or pacts.
- **Speaker resolution:** Include Encounter NPC speakers (keyed as `{ kind: 'npc', ref: npc.handle, label: npc.name }`) in `PedantService.checkTurn` even if they do not yet have a Scribe subject; persist `speaker_kind`, `speaker_ref`, `speaker_label` on `findings` (alongside `speaker_character_id` for Cast speakers).
- **Target ID parsing:** Extend `PedantService.parseReply` to accept `F#`, `I#`, `R#`, and `P#` IDs cleanly.
- **Contradictions & Secret Leaks:** Inject scoped active Items (plus current-scene-retired items marked `(NO LONGER PRESENT — <status>: <reason>)`), active Relationships (`R#`), and active Pacts (`P#`) into `LEDGER`; inject `hidden` Items/Relationships/Pacts unknown to a speaker into `DOES NOT KNOW`.
- **Finding resolution (`PedantService.resolveFinding`):**
  - `Told` on `I#`/`R#`/`P#`: resolves speaker from `finding.speakerKind` / `finding.speakerRef` / `finding.speakerLabel` (works for both Cast and Encounter NPC speakers) and inserts into the matching `*_knowers` table.
  - `Ruled` on `I#`/`R#`/`P#`: updates the row's description/stance/summary with `overrideText` and sets `pinned = 1` directly in `WorldStateStore`.

### 5.7 One-Shot Legacy Migration (`WorldStateMigrationService.mjs`)

For pre-v24 campaigns (`world_state_migrated_at === null`):
- **Preview (`preview(campaignId)`):** Extracts ONLY active/disputed Scribe `belonging` and `relation` rows + canonical Cast/NPC/Subject roster (zero turn transcripts). Runs 1 structured LLM pass (`bookPass` -> `scribe` model), validates proposed `{ items, relationships, pacts, retiredFactIds, flaggedDuplicates, warnings }` against `WorldStateEntityResolver` and enum validators without touching SQLite.
- **Apply (`apply(campaignId, approvedPayload)`):** Re-validates the operator-approved payload. Inside one SQLite transaction:
  1. Inserts approved `campaign_items`, `character_relationships`, `character_pacts`, and `*_knowers`.
  2. Appends `ScribeLogCore.Ruling.RetireMigratedFact` entries retiring `retiredFactIds` and replays the Scribe book.
  3. Clears `UPDATE turns SET world_state_before_json = NULL WHERE campaign_id = ?`.
  4. Sets `campaigns.world_state_migrated_at = nowIso` and bumps `changeSeq`.
- **Dismiss (`dismiss(campaignId)`):** Clears `turns.world_state_before_json = NULL`, sets `campaigns.world_state_migrated_at = nowIso`, bumps `changeSeq`.

### 5.8 HTTP API (`Router.mjs`) & Inspector UI (`ItemsSubTab.mjs`, `RelationsSubTab.mjs`)

**HTTP Endpoints** (all writes CSRF-protected, validated with strict unknown-key rejection, wrapped in `#withCampaignLock(campaignId, { exclusive: true })` + `#requireIdleCampaign(campaignId)` + `await this.#awaitCampaignBookkeeping(campaignId)`):
- `GET /api/campaigns/:id/items?status=active&holder=&q=&page=&pageSize=`
- `POST /api/campaigns/:id/items`
- `PATCH /api/campaigns/:id/items/:itemId` (edit, move, split, change status, toggle `pinned`, update `visibility` + `knowers`)
- `DELETE /api/campaigns/:id/items/:itemId`
- `GET /api/campaigns/:id/relationships?q=&page=&pageSize=` (returns paginated `{ relationships, pacts }`)
- `PUT /api/campaigns/:id/relationships` (upsert `(from, to)` stance, visibility, knowers, pinned)
- `DELETE /api/campaigns/:id/relationships/:relationshipId`
- `POST /api/campaigns/:id/pacts`
- `PATCH /api/campaigns/:id/pacts/:pactId`
- `DELETE /api/campaigns/:id/pacts/:pactId`
- `POST /api/campaigns/:id/world-state/migrate/preview` (`isLlmRoute`)
- `POST /api/campaigns/:id/world-state/migrate/apply`
- `POST /api/campaigns/:id/world-state/migrate/dismiss`
- `GET /api/campaigns/:id/memory` adds `worldStateMigratedAt` and `legacyWorldStateCount`.

**Inspector UI & `public/app.mjs`:**
- Ensemble `Book` tab preserves all 3 sub-tabs: `Memory | Findings | Brain`.
- Inside `Book -> Memory`, `#MemorySections` pills become: `Items | Relations & Pacts | Subjects | Facts | Threads | Rulings`.
- **Migration banner** renders at the top of `Book -> Memory` only when `campaign.worldStateMigratedAt === null && book.legacyWorldStateCount > 0`, offering **Preview migration** (loading state -> review/edit modal with checkboxes, Cancel left / Apply right) and **Dismiss**.
- `ItemsSubTab.mjs`: filter bar (`Active` / `History` / `All`, holder filter, search), paginated cards (`[I#]`, name, qty/notes, holder badge, `Hidden` + knowers / `Pinned`), Add/Edit/Move/Split/Status/Delete (`ConfirmModal`).
- `RelationsSubTab.mjs`: paginated **Standing Relationships** (`[R#]`, `From -> To`, stance, visibility/knowers, pinned, CRUD) and **Pacts, Oaths & Debts** (`[P#]`, `From <-> To`, summary, `Active`/`Ended` filter, CRUD).
- `public/app.mjs` loads/refreshes `/items` and `/relationships` on campaign load, `Book -> Memory` tab open, and post-turn bookkeeping completion.
- Phone-first layout, token-only CSS in `public/styles.css`, Save right / Cancel left, visible required markers, loading states on all round-trips.

---

## 6. Verification Plan (Break-It Cases)

1. **Schema v24, Entity Sync & Rollback (`tests/world-state-store.test.mjs`):**
   - Upgrade from v23 DB with active/disputed `belonging`/`relation` leaves `world_state_migrated_at = NULL`; fresh `createCampaign` sets `world_state_migrated_at`.
   - `UNIQUE` enforces 1 standing relationship per `(from, to)` with stable `R#` codes; `SPLIT` retires parent on `remaining: 0` and spawns child items atomically; `pinned = 1` blocks LLM writes while allowing `REVEAL`/`CONCEAL`.
   - `updateCharacter` / `updateEncounterNpc` rename refreshes denormalized labels; `deleteCharacter` cleans up knowers/relations/pacts and marks held items `lost`.
   - Turn rollback on `deleteLastAssistantTurn`, `deleteLastTurnPair`, `replaceAssistantBeatSegment` (resetting snapshot to `NULL`), multi-turn ascending-`seq` batch Scribe, and scene-break `BookPass` (`snapshotTurnId`) restores exact pre-turn tables.
   - Unknown keys throw `TypeError`.
2. **`ScribeReplay` `Moving` Auto-Replacement & `RetireMigratedFact` (`tests/scribe.test.mjs`):**
   - Sequential `location`, `status`, `role` facts (including via `Change`/`Refine` and after an `EditFact`) supersede older holders to `Replaced`; `Fixed` `decided` rulings stay frozen; legacy `relation` stays multi-facet.
   - `RetireMigratedFact` ends `made: true` and `decided` facts cleanly.
3. **Structured Deltas, Scoping & `BookPassService` Hygiene (`tests/scribe.test.mjs`, `tests/book-pass.test.mjs`):**
   - `#176` regression: `SPLIT` on 300-coin wash-stand pile creates Lysandra (50), Morwen (100), and `storage:Frost:void` (150), retires the wash-stand pile, and tolerates semicolons inside notes.
   - `WorldStateSlice` hides distant unmentioned items and `hidden` rows from non-knowers in `CharacterBrain`, while showing them to holders, knowers, Director, and Narrator.
   - Migrated campaigns route `belonging`/`relation` `=== FACTS` into `parsed.refused` -> `FormatRepair` with `ScribeRepairFeedback` hints; flashback turns never mutate live tables.
   - `BookPassService` uses `MaxTokensCap: 6500` / `MaxReasoningHeadroom: 8000`, retires earlier-scene stale rows visible in scoped state, and enforces anti-bloat / time-gated-thread rules.
4. **Pedant Parity (`tests/scribe.test.mjs`):**
   - Runs even when `state.facts` is empty if structured tables are populated.
   - Flags Narrator reviving a retired/split `I#` item (`CONTRADICTION`), flags non-knower Cast or Encounter NPC mentioning a `hidden` `I#`/`R#`/`P#` (`SecretLeak`), and resolves `Told` (inserting into `*_knowers`) and `Ruled` (updating + pinning row).
5. **Migration Preview/Apply (`tests/world-state-migration.test.mjs`):**
   - Reads zero turn transcripts, flags `F575` superseded by `F618`/`F626`, separates 7 `Lysandra -> Frost` rows into 1 stance + pacts; Apply writes tables, retires legacy facts via `RetireMigratedFact`, clears `turns.world_state_before_json = NULL` (deleting latest turn afterwards does NOT wipe migrated rows), sets `world_state_migrated_at`, and prevents double-printing in `StorySlice`.
6. **HTTP & UI (`tests/http.test.mjs`, `tests/ui.test.mjs`):**
   - CSRF, exclusive campaign lock + bookkeeping wait, pagination, and strict validation on all endpoints.
   - `Book -> Memory` preserves `Findings`/`Brain` sub-tabs, renders `Items` & `Relations & Pacts` CRUD, and drives the migration banner + Preview/Apply modal.
