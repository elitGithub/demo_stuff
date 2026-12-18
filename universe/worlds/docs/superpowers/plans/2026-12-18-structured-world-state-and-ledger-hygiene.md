# Structured World State (Items, Relationships & Pacts) and Scribe/BookPass Hygiene (RP #36) — Implementation Plan

Date: 2026-12-18
Spec: `docs/superpowers/specs/2026-12-18-structured-world-state-and-ledger-hygiene-design.md` (Approved 2026-12-18)
Scope: `universe/worlds` (`RP #36` / `GF-01`, `GF-02`, `GF-03`)
Status: In progress (Task 1 committed `f2fff37`; Task 2 committed `73c3820` + fix round `b80aa20`; Task 3 commit-ready 2026-12-18 — fix round scoped re-review 0 defects; Task 4 pending)

## Execution Overview

Four self-contained tasks executed one at a time. Every task leaves the full test suite green (`node --test`) and passes `code-law-audit` with zero hits (and carries the operator no-DB-access / isolated-temp-or-in-memory-SQLite law verbatim in every implementer brief):

- **Task 1 — Schema v24, Enums, Entity Resolver, `WorldStateStore`, Rollback & `ScribeReplay` `Moving` Fix**
- **Task 2 — Structured Delta Parser (`=== ITEMS`/`=== RELATIONS`/`=== PACTS`), `ScribeService` & `BookPassService` Hygiene**
- **Task 3 — `WorldStateSlice`, `StorySlice`, `PedantService` Parity & `WorldStateMigrationService`**
- **Task 4 — HTTP API, Frontend `Book -> Memory` (`ItemsSubTab` & `RelationsSubTab`), Migration Preview/Apply UI & Ledger Sync**

---

## Task 1 — Schema v24, Enums, Entity Resolver, `WorldStateStore`, Rollback & `ScribeReplay` `Moving` Fix

### Files to Create / Edit

1. **Create frozen TitleCase enums under `src/store/enums/`** (matching `HookStatus.mjs`: `AllValues`, `Settings.UnknownMessage`, `label(value)` throwing `RangeError`, `isValid(value)` returning boolean, `fromName(text)` via `EnumNames.find`):
   - `src/store/enums/ItemHolderKind.mjs`: `Character: 'character'`, `Npc: 'npc'`, `Place: 'place'`, `Storage: 'storage'`
   - `src/store/enums/ItemStatus.mjs`: `Active: 'active'`, `Consumed: 'consumed'`, `Destroyed: 'destroyed'`, `Lost: 'lost'`
   - `src/store/enums/PactStatus.mjs`: `Active: 'active'`, `Fulfilled: 'fulfilled'`, `Broken: 'broken'`, `Ended: 'ended'`
   - `src/store/enums/WorldStateVisibility.mjs`: `Public: 'public'`, `Hidden: 'hidden'`
   - `src/store/enums/EntityRefKind.mjs`: `Character: 'character'`, `Npc: 'npc'`, `Subject: 'subject'`

2. **Create `src/store/WorldStateEntityResolver.mjs`**
   - Exports frozen `WorldStateEntityResolver` with `Settings` (prefixes `place:`, `storage:`, separator `:`, slug strip/trim regexes, `AllowedContextKeys: Object.freeze(['characters', 'encounterNpcs', 'subjects'])`, error messages).
   - Signatures:
     - `normalizeSlug(rawText)` -> `string`
     - `resolveEntity(rawText, context)` -> `Readonly<{kind: string, ref: string, label: string}>` (`@throws {TypeError | RangeError}`; resolves `characters` [id/name/slug/aliases] -> `encounterNpcs` [handle/name] -> `subjects` [id/label/aka] -> fallback `{ kind: EntityRefKind.Subject, ref: normalizeSlug(trimmed), label: trimmed }`).
     - `resolveHolder(rawText, context)` -> `Readonly<{holderKind: string, holderRef: string, holderLabel: string}>`:
       - `place:<Name>` -> `{ holderKind: 'place', holderRef: normalizeSlug(name), holderLabel: name }`
       - `storage:<Owner>:<Container>` -> resolves `<Owner>` via `resolveEntity`, returns `{ holderKind: 'storage', holderRef: `${owner.kind}:${owner.ref}:${normalizeSlug(container)}`, holderLabel: `${owner.label} (${container})` }`
       - Otherwise resolves via `resolveEntity` and maps `EntityRefKind.Subject` -> `ItemHolderKind.Place` if matched subject has `kind === 'place'`, else `ItemHolderKind.Character`/`Npc` (or `ItemHolderKind.Place` for place subjects / `ItemHolderKind.Storage` never implicit). For unknown non-cast persons not in `characters`/`encounterNpcs`, store `{ holderKind: ItemHolderKind.Npc, holderRef: normalizeSlug(trimmed), holderLabel: trimmed }` (never drop a valid holder!).
     - `ownerPrefixForEntity(kind, ref)` -> `${kind}:${ref}:` (used for storage ownership matching and rename/delete cascades).
     - Strict plain-object + unknown-key `TypeError` guard on `context`.

3. **Create `src/store/WorldStateStore.mjs`**
   - Owns all SQLite reads/writes for `campaign_items`, `campaign_item_knowers`, `character_relationships`, `character_relationship_knowers`, `character_pacts`, `character_pact_knowers`, and `turns.world_state_before_json` snapshots.
   - Constructor: `new WorldStateStore({ db, bumpChangeSeq })` (validates `db` and `bumpChangeSeq` function).
   - Exact methods & signatures (all option objects reject unknown keys with `TypeError`):
     - `listItems(campaignId, options = {})` -> `{ items, total, page, pageSize }` (`options`: `{ status?, holderKind?, holderRef?, q?, page?, pageSize? }`; attaches `knowers: ReadonlyArray<{knowerKind, knowerRef, knowerLabel}>`).
     - `getItem(campaignId, itemIdOrCode)` -> item DTO or `null`.
     - `createItem(campaignId, input)` -> created item DTO (allocates monotonic `I#`, inserts `knowers`, bumps `changeSeq`).
     - `updateItem(campaignId, itemId, patch)` -> updated item DTO (supports editing `name`, `description`, `quantityText`, `holderKind`/`holderRef`/`holderLabel`, `status`, `endReason`, `visibility`, `knowers`, `pinned`, `sourceTurnId`; bumps `changeSeq`).
     - `splitItem(campaignId, itemIdOrCode, { remainingQuantityText, branches, sourceTurnId, respectPinned = false })` -> `{ parent, createdItems }` (transactional; when `remainingQuantityText` is `'0'`/`'none'`/`'empty'`/`''`, marks parent `status = 'consumed'`, `end_reason = 'split'`; spawns one active child per branch inheriting `name`, `description`, `visibility`, `knowers` unless overridden; refuses when `respectPinned && parent.pinned`).
     - `deleteItem(campaignId, itemId)` -> `boolean` (bumps `changeSeq`).
     - `listRelationships(campaignId, options = {})` -> `{ relationships, total, page, pageSize }` (attaches `knowers`).
     - `getRelationship(campaignId, relationshipIdOrCode)` -> relationship DTO or `null`.
     - `upsertRelationship(campaignId, input)` -> relationship DTO (`UNIQUE(campaign_id, from_kind, from_ref, to_kind, to_ref)`: updates `stance`/`visibility`/`knowers`/`pinned` on conflict, allocates `R#` on insert; respects `respectPinned`).
     - `deleteRelationship(campaignId, relationshipId)` -> `boolean`.
     - `listPacts(campaignId, options = {})` -> `{ pacts, total, page, pageSize }` (attaches `knowers`).
     - `getPact(campaignId, pactIdOrCode)` -> pact DTO or `null`.
     - `createPact(campaignId, input)` -> pact DTO (allocates monotonic `P#`).
     - `updatePact(campaignId, pactId, patch)` -> pact DTO (respects `respectPinned`).
     - `deletePact(campaignId, pactId)` -> `boolean`.
     - `addKnower(campaignId, targetCode, knower)` -> `boolean` (resolves `I#`/`R#`/`P#` and `INSERT OR IGNORE` into matching `*_knowers` table; bumps `changeSeq`).
     - `applyStructuredDeltas(campaignId, { deltas, context, snapshotTurnId = null, sceneAttendees = [] })` -> `{ appliedCount, skippedPinnedCount, skippedMissingCount }` (single SQLite transaction: if `snapshotTurnId !== null` and `turns.world_state_before_json IS NULL`, writes snapshot first; executes `ITEMS`, `RELATIONS`, `PACTS` ops; bumps `changeSeq` if any row changed).
     - `captureSnapshot(campaignId)` -> `{ items, relationships, pacts }` (full campaign snapshot including knowers).
     - `restoreSnapshot(campaignId, snapshot)` -> `void` (replaces all 6 tables' rows for `campaignId` inside caller's transaction).
     - `clearTurnSnapshots(campaignId)` -> `void` (`UPDATE turns SET world_state_before_json = NULL WHERE campaign_id = ?`).
     - `hasAnyRecords(campaignId)` -> `boolean` (fast `EXISTS` check across items/relationships/pacts for Pedant gating).
     - `syncEntityLabel(campaignId, kind, ref, newLabel)` -> `void` (updates `holder_label`, `knower_label`, `from_label`, `to_label`, and `storage:<kind>:<ref>:*` labels).
     - `cleanupDeletedCharacter(campaignId, characterId)` -> `void` (deletes `*_knowers`, `character_relationships`, `character_pacts` referencing `('character', characterId)`; marks items held by `('character', characterId)` or `storage:character:<characterId>:*` as `status = 'lost'`, `end_reason = 'holder removed'`).

4. **Edit `src/store/SchemaUpgrades.mjs`, `src/store/schema.sql`, and `src/store/SqliteStore.mjs`**
   - Bump `SchemaUpgrades.Latest = 24`.
   - Add v24 upgrade in `SchemaUpgrades.mjs` (creating all 6 tables + indexes + `turns.world_state_before_json` + `campaigns.world_state_migrated_at` + `findings.speaker_kind`/`speaker_ref`/`speaker_label`, mirrored in `schema.sql`).
   - v24 backfill: for every campaign in `campaigns`, load `scribe_books` + ordered `turns` (`SELECT id, seq FROM turns WHERE campaign_id = ? ORDER BY seq ASC`), replay via `ScribeReplay.run(log, order)`, check if any `belonging` or `relation` fact has `status === InForce || status === Disputed`; if none, set `world_state_migrated_at = created_at`.
   - `SqliteStore`:
     - Instantiate `this.#worldState = new WorldStateStore({ db: this.#db, bumpChangeSeq: () => this.#bumpChangeSeq() })` and expose `worldState` getter (or delegating methods) cleanly.
     - `createCampaign`: set `world_state_migrated_at = createdAt`.
     - `#mapCampaign`: expose `worldStateMigratedAt: row.world_state_migrated_at ?? null`.
     - `setCampaignWorldStateMigratedAt(campaignId, isoTimestamp)` -> updates `campaigns.world_state_migrated_at` and bumps `changeSeq`.
     - `deleteLastAssistantTurn`, `deleteLastTurnPair`: if any deleted turn has non-null `world_state_before_json` (earliest deleted turn with snapshot), call `this.#worldState.restoreSnapshot(campaignId, JSON.parse(snapshotJson))` inside the delete transaction.
     - `replaceAssistantBeatSegment`: if `turnId` has non-null `world_state_before_json`, restore snapshot AND set `world_state_before_json = NULL` on `turnId`.
     - `updateCharacter` & `updateEncounterNpc`: when `name` changes, call `this.#worldState.syncEntityLabel(...)` inside the transaction.
     - `deleteCharacter`: call `this.#worldState.cleanupDeletedCharacter(campaignId, characterId)` inside the transaction.
     - `insertFindings` & `listFindings` / `#mapFinding`: persist and return optional `speakerKind`, `speakerRef`, `speakerLabel` (nullable strings; `speakerCharacterId` remains validated against `characters` when non-null).

5. **Edit `src/scribe/ScribeReplay.mjs` and `src/scribe/ScribeLogCore.mjs`**
   - `ScribeReplay.Settings.AutoReplaceMovingCategories: Object.freeze(new Set(['location', 'status', 'role']))`.
   - Add `ScribeReplay.supersedeMovingHolders(book, fact, keys)` called in both `ScribeReplay.file()` (before entering `InForce`) and `ScribeReplay.succeed()` (when `fact.status === Status.InForce`): supersedes older `InForce` holders sharing `keys` where `holder.id !== fact.id && holder.pinned !== true` (`ScribeReplay.leave`, `holder.status = Status.Replaced`, `holder.replacedBy = fact.id`).
   - Narrow `ScribeReplay.run` lines `1664` and `1777` `decided` freeze to `ScribeCategory.Kind.Fixed` only so `EditFact`-corrected `location`/`status`/`role` facts can be superseded by later chronological story facts.
   - Add `ScribeLogCore.Ruling.RetireMigratedFact: 'RetireMigratedFact'` + `ScribeLogCore.Rulers.RetireMigratedFact` (validates `fact` exists in `state.facts`, stores `{ type: 'RetireMigratedFact', fact: fact.id, reason }`) + `ScribeReplay.Rulings.RetireMigratedFact` (sets `fact.status = Status.Ended`, `fact.ended = { reason }`, removes from `book.inForce`, works even when `fact.made === true` or `book.decided.has(fact.id)`).

### Break-It Tests (Task 1)
- Create `tests/world-state-store.test.mjs`:
  - Schema v23 -> v24 upgrade leaves `world_state_migrated_at = NULL` for campaigns with active/disputed `belonging`/`relation` and sets it for campaigns without; fresh `createCampaign` sets `world_state_migrated_at`.
  - Monotonic `I#`/`R#`/`P#` allocation even after deletes; `UNIQUE(campaign_id, from_kind, from_ref, to_kind, to_ref)` enforces 1 standing relationship per pair.
  - `splitItem` with `remaining: '0'` retires parent (`status = 'consumed'`, `endReason = 'split'`) and creates 3 child holdings (Lysandra 50, Morwen 100, `storage:character:<frost>:void` 150) inheriting visibility/knowers; `pinned = 1` blocks LLM mutations (`respectPinned: true`) while allowing `addKnower` / `REVEAL` / `CONCEAL`.
  - Rename sync (`updateCharacter` / `updateEncounterNpc`) updates all denormalized labels including `storage:` labels; `deleteCharacter` cleans up knowers/relations/pacts and marks held items `lost`.
  - Rollback on `deleteLastAssistantTurn`, `deleteLastTurnPair`, and `replaceAssistantBeatSegment` (which also resets snapshot to `NULL`) restores exact pre-turn tables; `clearTurnSnapshots` prevents rollback after migration.
  - Unknown keys in `WorldStateStore` / `WorldStateEntityResolver` throw `TypeError`.
- Edit `tests/scribe.test.mjs`:
  - Sequential `location`, `status`, `role` facts (including via `Change`/`Refine` and after `EditFact`) leave only the latest `InForce` and mark older ones `Replaced`; `Fixed` `decided` rulings stay frozen; legacy `relation` stays multi-facet.
  - `ScribeLogCore.Ruling.RetireMigratedFact` ends both regular, `made: true`, and `decided` facts cleanly.

---

## Task 2 — Structured Delta Parser (`=== ITEMS`/`=== RELATIONS`/`=== PACTS`), `ScribeService` & `BookPassService` Hygiene

### Files to Create / Edit

1. **Edit `src/scribe/ScribeAnswer.mjs`**
   - Add `Type` constants: `ItemAdd`, `ItemMove`, `ItemSplit`, `ItemUpdate`, `ItemRemove`, `ItemReveal`, `ItemConceal`, `RelationSet`, `RelationReveal`, `RelationConceal`, `PactAdd`, `PactUpdate`, `PactEnd`, `PactReveal`, `PactConceal`.
   - Add block names `ITEMS`, `RELATIONS`, `PACTS` to `Settings` and `Readers`.
   - Extend `extractFields(block, line)` to extract trailing piped or glued `(#n)` citations (and optional `hidden` before/after `#n`) for `ITEMS`, `RELATIONS`, and `PACTS`.
   - Strip optional `hidden` field before calling `ScribeAnswer.text()`.
   - Parse `SPLIT` branches on `;;` with fallback `/;\s*(?=[^;]*::)/`, validating each `<holder> :: <qty/notes>` pair (reject malformed branches with `Reason.Shape`).
   - Update `parseStory(text, options = {})`: accept `{ forbidCategories = [] }`; when a `FACTS` row has `forbidCategories.includes(parsedRow.category)`, push a refused row with `Reason.Category` and preserve `sourceCitation` for all new blocks.

2. **Edit `src/scribe/ScribeRepairFeedback.mjs`**
   - Add concise shape hints for `ITEMS`, `RELATIONS`, `PACTS`.
   - Update `ReasonHints.Category`: when `forbidCategories` includes `belonging`/`relation`, direct the model to `=== ITEMS` for belongings and `=== RELATIONS` / `=== PACTS` for relationships/oaths instead of `=== FACTS`.

3. **Edit `src/scribe/ScribeOperationFilter.mjs`**
   - Add optional `forbidCategories` (default empty) to `filter()` options (reject unknown keys with `TypeError`) as defense-in-depth dropping forbidden `FACTS` categories if repair is skipped/exhausted.

4. **Edit `src/scribe/ScribeAnalyzer.mjs`**
   - Update Rule 7: `location`, `status`, `role` auto-replace on replay; `belonging` and `relation` belong in `=== ITEMS`, `=== RELATIONS`, `=== PACTS` (never `=== FACTS` on migrated campaigns).
   - Add concise syntax + example lines for `=== ITEMS` (`ADD`/`MOVE`/`SPLIT`/`UPDATE`/`REMOVE`/`REVEAL`/`CONCEAL`), `=== RELATIONS` (`SET`/`REVEAL`/`CONCEAL`), and `=== PACTS` (`ADD`/`UPDATE`/`END`/`REVEAL`/`CONCEAL`), including a concrete coin-split `SPLIT` example.
   - Extend the one-off-line ban to `ability` (mirroring `trait` anti-bloat examples: no one-off tips, conversational remarks, or single-turn tactics).
   - Accept optional `worldStateText` (`ACTIVE ITEMS:`, `ACTIVE RELATIONSHIPS:`, `ACTIVE PACTS:`) in `buildPrompt()` and inject it right after `LEDGER:`.

5. **Edit `src/scribe/BookPassService.mjs`**
   - Bump `Settings.MaxTokensCap: 6500` and `Settings.MaxReasoningHeadroom: 8000` (`GF-02`).
   - Extend `Settings.AllowedTypes` with all `ITEMS`, `RELATIONS`, `PACTS` operation types.
   - Update `SystemPrompt`:
     - Document `=== ITEMS`, `=== RELATIONS`, `=== PACTS` blocks.
     - Rule 2 explicitly audits moved/split/spent/removed items, updated stances, fulfilled/broken pacts, obsolete conditions/statuses, and duplicate facts—and explicitly permits retiring an earlier-scene stale item/pact/fact visible in the scoped prompt by citing the closing scene's latest `#n` (`GF-01`).
     - Rule 3 explicitly forbids closing time-gated or conditional threads before the deadline passes or condition settles (`GF-03`).
     - Rule 4 forbids re-filing existing ledger/item/pact rows and bans one-off remarks/tips as `ability` (`GF-03`).
   - Accept optional `snapshotTurnId = null` in `runForScene(campaignId, sceneNumber, options = {})`.
   - Pass scoped `worldStateText` (built via `WorldStateSlice` or direct scoped query of participants + scene location) into the prompt.
   - Pass `forbidCategories: campaign.worldStateMigratedAt !== null ? ['belonging', 'relation'] : []` into `ScribeAnswer.parseStory()` and `ScribeRepairFeedback.selectInstructions()`.
   - Re-check `AbortError.throwIfAborted(signal)` immediately before writing Scribe log + structured deltas; apply structured deltas via `store.worldState.applyStructuredDeltas(..., { snapshotTurnId })`.

6. **Edit `src/scribe/ScribeService.mjs` and `src/engine/TurnEngine.mjs`**
   - `ScribeService.updateMemory()`:
     - Build scoped `worldStateText` for subjects/places in the batch turns.
     - Pass `forbidCategories` when `campaign.worldStateMigratedAt !== null`.
     - Re-check `AbortError.throwIfAborted(signal)` after LLM completion before DB writes.
     - Partition parsed rows into Scribe book ops vs structured world-state deltas (`ITEMS`/`RELATIONS`/`PACTS`).
     - Skip live structured table mutations for any delta whose cited turn has `turn.flashbackId !== null`.
     - Sort structured deltas ascending by `position` (`seq`), group by `turnId`, and apply per `turnId` via `store.worldState.applyStructuredDeltas(..., { snapshotTurnId: turnId, sceneAttendees })` inside a single SQLite transaction.
   - `TurnEngine.mjs`: pass `{ snapshotTurnId: assistantTurnId }` into `BookPassService.runForScene(...)` when triggering scene-change `BookPass`.

### Break-It Tests (Task 2)
- Edit `tests/scribe.test.mjs`:
  - `ScribeAnswer.parseStory` parses all 15 `ITEMS`/`RELATIONS`/`PACTS` op variants, RP #33 glued `(#n)` citations, trailing/pre-citation `hidden`, `SPLIT` with `;;` and single `;` inside prose notes, and rejects `belonging`/`relation` into `parsed.refused` when `forbidCategories` is set.
  - `#176` end-to-end Scribe test: `SPLIT` retires 300-coin wash-stand pile and creates Lysandra (50), Morwen (100), `storage:Frost:void` (150); multi-turn batch applies deltas in ascending `seq` order with per-turn rollback snapshots; flashback turn skips live structured table writes.
  - Migrated campaign all-forbidden reply triggers `FormatRepair` with `ScribeRepairFeedback` redirect hints; mixed valid + forbidden reply keeps valid rows and drops forbidden rows without extra repair call.
- Edit `tests/book-pass.test.mjs`:
  - Asserts `BookPassService.Settings.MaxTokensCap === 6500` and `MaxReasoningHeadroom === 8000`.
  - Retires an earlier-scene stale item/fact visible in scoped state citing closing scene's `#n`, and attributes snapshot to `snapshotTurnId` so deleting the scene-break turn rolls back `BookPass` mutations.
  - Verifies prompt rules for time-gated threads, duplicate suppression, and one-off `ability` ban.

---

## Task 3 — `WorldStateSlice`, `StorySlice`, `PedantService` Parity & `WorldStateMigrationService`

### Files to Create / Edit

1. **Create `src/engine/WorldStateSlice.mjs`**
   - Frozen helper with strict plain-object / unknown-key `TypeError` validation:
     - `select({ store, campaignId, subjectRefs, sceneLocation = '', viewerRef = null, includeRetiredForTurnIds = [] })` -> `Readonly<{ items, retiredItems, relationships, pacts, hiddenForViewer: { items, relationships, pacts } }>`:
       - Scopes `items` to active items held by `subjectRefs`, `storage:` owned by `subjectRefs`, or `place:` matching normalized `sceneLocation` or mentioned place refs.
       - Scopes `relationships` and `pacts` to rows where `from` or `to` matches `subjectRefs`.
       - Computes visibility for `viewerRef`: visible iff `visibility === 'public'` OR `viewerRef` is holder/storage-owner/participant OR `viewerRef` is in `knowers`; hidden items/relations/pacts go into `hiddenForViewer` (for `PedantService` `DOES NOT KNOW`).
       - Includes current-scene retired items (`source_turn_id` in `includeRetiredForTurnIds`) in `retiredItems` (for `PedantService`).
     - `formatForPrompt(selection, { includeIds = false, includeHiddenTag = true } = {})` -> `{ itemsLines, relationsLines, pactsLines }` (shared by `StorySlice`, `ScribeAnalyzer`, and `BookPassService`).

2. **Edit `src/engine/StorySlice.mjs` and `src/engine/TurnEngine.mjs`**
   - `StorySlice`: accept optional `worldStateSelection` (and `suppressLegacyBelongingRelation = campaign.worldStateMigratedAt !== null`).
   - When `suppressLegacyBelongingRelation` is true, omit legacy Scribe `belonging` (`Items:`) and `relation` (`Relations:`) lines from `<story_state>` so nothing double-prints; emit structured `Items:`, `Relationships:`, and `Pacts & Oaths:` from `WorldStateSlice`.
   - `TurnEngine`: build `WorldStateSlice.select(...)` for Director/Narrator (`viewerRef: null`) and each `CharacterBrain` (`viewerRef: { kind: 'character', ref: character.id }`).
   - `TurnEngine.#schedulePostTurnBookkeeping`: run Pedant whenever `state.facts.length > 0 || state.subjects.length > 0 || store.worldState.hasAnyRecords(campaignId)`.

3. **Edit `src/scribe/PedantService.mjs`**
   - Remove early-exit when `state.facts.length === 0 && state.subjects.length === 0` if `store.worldState.hasAnyRecords(campaignId)` is true.
   - Extend `FactNumberPattern` to `/^(F|I|R|P)0*(\d+)$/iu` so `parseReply` accepts `F#`, `I#`, `R#`, `P#` targets cleanly.
   - Include Encounter NPC speakers (keyed as `{ kind: 'npc', ref: npc.handle, label: npc.name }`) in `checkTurn()` even without a Scribe subject; persist `speakerKind`, `speakerRef`, `speakerLabel` on created findings.
   - Inject scoped active `I#`/`R#`/`P#` rows plus current-scene `retiredItems` (`(NO LONGER PRESENT — <status>: <reason>)`) into Pedant's `LEDGER`, and `hiddenForViewer` `I#`/`R#`/`P#` rows into `DOES NOT KNOW`.
   - Update `resolveFinding()` for `I#`/`R#`/`P#` targets:
     - `Told`: resolve speaker from `finding.speakerKind`/`speakerRef`/`speakerLabel` (works for both Cast and Encounter NPCs) and call `store.worldState.addKnower(campaignId, targetCode, speaker)`.
     - `Ruled`: update the `I#` description, `R#` stance, or `P#` summary with `overrideText` and set `pinned = 1` in `WorldStateStore`.

4. **Create `src/scribe/WorldStateMigrationService.mjs`**
   - Constructor: `new WorldStateMigrationService({ store, client, scribeService, modelProvider, modelCatalog })`.
   - `countLegacyFacts(campaignId)` -> `{ belongingCount, relationCount, total }` (counts active/disputed Scribe `belonging` & `relation` facts).
   - `preview(campaignId, { signal } = {})`:
     - Loads ONLY active/disputed Scribe `belonging` + `relation` facts + Cast/NPC/Subject roster (zero turns/transcripts).
     - Runs 1 structured LLM pass (`bookPass` -> `scribe` model via `RefusalRouter` + `FormatRepair` if needed), parses & validates proposed `{ items, relationships, pacts, retiredFactIds, flaggedDuplicates, warnings }` against `WorldStateEntityResolver` and enum validators without touching SQLite.
   - `apply(campaignId, approvedPayload)`:
     - Strict validation of `approvedPayload` (unknown keys throw `TypeError`).
     - Inside one SQLite transaction: inserts approved items/relationships/pacts + knowers, appends `ScribeLogCore.Ruling.RetireMigratedFact` for every `retiredFactIds` entry + replays & saves Scribe book, calls `store.worldState.clearTurnSnapshots(campaignId)`, sets `world_state_migrated_at = nowIso`, bumps `changeSeq`.
   - `dismiss(campaignId)`:
     - Inside one SQLite transaction: calls `store.worldState.clearTurnSnapshots(campaignId)`, sets `world_state_migrated_at = nowIso`, bumps `changeSeq`.

### Break-It Tests (Task 3)
- Create `tests/world-state-migration.test.mjs`:
  - `preview()` sends zero turn transcripts, flags `F575` superseded by `F618`/`F626`, splits 7 `Lysandra -> Frost` rows into 1 stance + pacts.
  - `apply()` writes tables, retires legacy Scribe facts via `RetireMigratedFact`, clears `turns.world_state_before_json`, sets `world_state_migrated_at`, and proves deleting the latest turn afterwards does NOT wipe migrated rows.
  - `StorySlice` renders legacy facts pre-migration and suppresses them post-migration (zero double-printing).
- Edit `tests/scribe.test.mjs` & `tests/engine.test.mjs`:
  - `WorldStateSlice` excludes distant unmentioned items and hides `hidden` `I#`/`R#`/`P#` from non-knowers in `CharacterBrain` while exposing them to holders, knowers, Director, and Narrator.
  - `PedantService` runs with empty `state.facts` when `campaign_items` has rows; catches Narrator reviving a retired/split `I#` item (`CONTRADICTION`); catches non-knower Cast & Encounter NPC mentioning a `hidden` `I#`/`R#`/`P#` (`SecretLeak`); resolves `Told` into `*_knowers` and `Ruled` into pinned structured update.

---

## Task 4 — HTTP API, Frontend `Book -> Memory` (`ItemsSubTab` & `RelationsSubTab`), Migration Preview/Apply UI & Ledger Sync

### Files to Create / Edit

1. **Edit `src/http/Router.mjs` and `src/server.mjs`**
   - Wire `WorldStateMigrationService` in `server.mjs` and pass to `Router`.
   - Add endpoints (all writes CSRF-protected, strict unknown-key rejection returning `400`, wrapped in `#withCampaignLock(campaignId, { exclusive: true })` + `#requireIdleCampaign(campaignId)` + `await this.#awaitCampaignBookkeeping(campaignId)`):
     - `GET /api/campaigns/:id/items` (`status`, `holder`, `q`, `page`, `pageSize`)
     - `POST /api/campaigns/:id/items`
     - `PATCH /api/campaigns/:id/items/:itemId`
     - `DELETE /api/campaigns/:id/items/:itemId`
     - `GET /api/campaigns/:id/relationships` (`q`, `page`, `pageSize` -> returns `{ relationships, pacts }`)
     - `PUT /api/campaigns/:id/relationships`
     - `DELETE /api/campaigns/:id/relationships/:relationshipId`
     - `POST /api/campaigns/:id/pacts`
     - `PATCH /api/campaigns/:id/pacts/:pactId`
     - `DELETE /api/campaigns/:id/pacts/:pactId`
     - `POST /api/campaigns/:id/world-state/migrate/preview` (`isLlmRoute`)
     - `POST /api/campaigns/:id/world-state/migrate/apply`
     - `POST /api/campaigns/:id/world-state/migrate/dismiss`
   - Enrich `GET /api/campaigns/:id/memory` with `worldStateMigratedAt` and `legacyWorldStateCount`.

2. **Edit `public/api.mjs` and `public/app.mjs`**
   - Add client API methods for all new endpoints in `public/api.mjs`.
   - Load and refresh campaign `items`, `relationships`, and `pacts` in `public/app.mjs` on campaign load, `Book -> Memory` open, and post-turn bookkeeping completion; pass handlers into `InspectorDrawer`.

3. **Create `public/components/ItemsSubTab.mjs` and `public/components/RelationsSubTab.mjs`; edit `public/components/InspectorDrawer.mjs` and `public/styles.css`**
   - Keep `Book`'s 3 sub-tabs (`Memory | Findings | Brain`) intact.
   - Update `Book -> Memory` `#MemorySections` pills to: `Items | Relations & Pacts | Subjects | Facts | Threads | Rulings`.
   - Render conditional **Migrate to Tables** banner at top of `Book -> Memory` when `campaign.worldStateMigratedAt === null && memory.legacyWorldStateCount > 0` with loading state on **Preview migration**, interactive Preview/Apply modal (checkboxes to include/exclude proposed items/relations/pacts/retired facts, Cancel left / Apply right), and **Dismiss**.
   - `ItemsSubTab.mjs`: filter bar (`Active`/`History`/`All`, holder filter, search), paginated cards (`[I#]`, name, qty/notes, holder badge, `Hidden` + knowers, `Pinned`), Add/Edit/Move/Split/Status/Delete (`ConfirmModal`), Save right / Cancel left, visible required markers, immediate loading states.
   - `RelationsSubTab.mjs`: paginated **Standing Relationships** (`[R#]`, `From -> To`, stance, visibility/knowers, pinned, CRUD) and **Pacts, Oaths & Debts** (`[P#]`, `From <-> To`, summary, `Active`/`Ended` filter, CRUD).
   - Phone-first, token-only CSS in `public/styles.css` (zero inline `style`, zero raw colours).

4. **Sync Ledgers**
   - Update `docs/RP-TUNING-LEDGER.md` (`RP #36`), `docs/MAJOR-TASKS-LEDGER.md`, and `docs/GAMEPLAY-FINDINGS-LEDGER.md` (`GF-01`, `GF-02`, `GF-03` -> `Done` with commit hashes).

### Break-It Tests (Task 4)
- Edit `tests/http.test.mjs`:
  - Full CRUD round-trip, pagination, CSRF enforcement, exclusive lock / busy rejection, unknown-key `400` validation, `GET /memory` `legacyWorldStateCount` & `worldStateMigratedAt`, and `/world-state/migrate/{preview,apply,dismiss}` flows.
- Edit `tests/ui.test.mjs`:
  - Verifies `Book` retains `Memory | Findings | Brain`, `#MemorySections` renders `Items` and `Relations & Pacts`, migration banner appears only when unmigrated with legacy facts, Preview/Apply modal toggles and submits cleanly, and `ItemsSubTab` / `RelationsSubTab` Add/Edit/Delete (`ConfirmModal`) update UI state without raw inline styles.
