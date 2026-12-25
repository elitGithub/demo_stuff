# Reset a Campaign to Turn One - Implementation Plan

**Date:** 2026-12-25
**Goal:** One confirmed action takes a campaign back to its start: the opening turn stays, everything play produced goes, everything the operator authored stays.
**Architecture:** `SqliteStore#resetCampaignToTurnOne` does the database work in one transaction, with `WorldStateStore#removePlayMadeRows` for the five world-state tables. `ScribeService` gets the book code the router holds today and a `renewCampaignBook`. `TurnEngine` wraps the store call and `renewCampaignBook` in one transaction behind the refusals; a route, a client method, a button, a confirmation and a full campaign reload put it on screen. Five tasks: 1a store (turns, scene, walk-ons, hooks, world state), 1b store (card fields, card entries, brain rows, findings, the result), 2a behaviour-neutral move of the book code, 2b book renewal, engine, route and client, 3 screens. Each task leaves the app working and its tests passing.
**Spec:** `docs/superpowers/specs/2026-12-25-campaign-reset-design.md` (Draft 2), all of it. Where a task below differs from the design, the task wins.

All paths are relative to `/var/www/demo_stuff/universe/worlds/`. Line numbers are for the working tree at `c9a5df2` plus the uncommitted world defaults work; the builder confirms each. Where a line has moved, find the named symbol.

The `// ...` comments in the test snippets below explain the plan to its reader. They are not copied into test files: the code laws allow no prose comments.

## Rulings folded into this plan (2026-12-25)

- Five tasks (1a, 1b, 2a, 2b, 3) instead of three.
- Walk-ons come from the first removed turn that carries a snapshot; with none they are not touched.
- World state: a marked row goes only when created at or after the first engine-played removed turn; with no such turn nothing in world state is touched.
- `world_state_last_turn_seq` becomes 0 when a turn was removed.
- The relationship list is read from the rows that survive, not from proposal actions.
- Card fields the brain filled are emptied again; `rewrittenCardFields` left the result.
- Card entries are restored by one code pass, newest first; the operator's latest word wins and one status stays current.
- The route answers "a brain round is running" before "a model call is active".
- The page clears the Inspector drawer before the reload, and the confirmation ends when the server has answered.
- The `encounterNpcsBefore` field name is a setting.
- Tests changed and added to match.

## New files

| File | Task | For |
|---|---|---|
| `tests/campaign-reset.test.mjs` | 1a (created), 1b and 2b (extended) | Store and engine tests of the reset |

## Global constraints (bind every task)

- No database access: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. Debugging goes through isolated test files. Carry this line verbatim into every brief.
- Git is read-only for agents. No dependency is added or changed. No file is deleted. Every file change goes through Edit or Write.
- Code first, then tests that try to break it. The builder runs no test file and says so in its report.
- Tests use isolated databases only (`:memory:`, or temp files the test removes).
- One declaration per file.
- Tag-only docblocks with `@param`, `@return` and `@throws` on every touched method and function; `[optional]` brackets for defaulted parameters; no prose comments.
- Braces always. No single-letter or `_` names.
- No magic strings or numbers outside frozen `Settings` / suite fixture objects, in tests too.
- No private method with one caller, no single-use wrappers, no default on a parameter every caller passes, no unused symbol (remove imports a move leaves unused).
- A separator between pieces is a setting, never a literal in a template.
- No verbatim repeat inside a class or across classes: extract a helper.
- Unknown option keys are rejected with an explicit `TypeError`.
- No inline `style` attributes, no `.style`, no raw colours. Phone-first. Every round-trip shows a loading state. Save is rightmost. Confirmation only for destructive actions. A click shows its result where the user is looking.
- No emojis.
- Before reporting back the builder runs `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (0 hits) and reads its own `git diff` line by line.
- The orchestrator keeps the ledgers and this plan in sync after each task.
- Do not touch `universe/worlds2`.

Orchestrator test command, one file at a time:
`NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`

## Review focus

1. A campaign whose first turn is the player's: no turn stays, and the scene comes from that turn's "before" state.
2. Card entries after a reset: an operator entry that rounds replaced, or replaced twice, is current again; one the operator later edited, or whose successor the operator retired by hand, is not; a character never ends with two current statuses; a second reset changes none of this.
3. An authored relationship the brain rewrote, beside one the brain created and one the extractor created.
4. A reset asked while a brain round is running: refused with the brain-round message, and the after-turn job is not aborted on the way.
5. Playing a turn straight after a reset, Solo (no Scribe's book) and Ensemble (fresh book).

---

## Task 1a - Store: turns, scene, walk-ons, hooks, world state

**Status (2026-12-25):** built (Sonnet), plus one small round for the flashback rule in step 4. Audit 0 hits. Runs, all passing: `campaign-reset` 11, `store` 198, `world-state-store` 17, `flashback-store` 8, `flashback-engine` 9, `flashback-http` 7, `relationship-tree-store` 15, `solo-store` 16. In commit `c7a7f59` (the operator's commit took the working tree as it stood, before the adversarial review); the review (Opus) runs on that commit. `buildPlayedCampaign` was not written (no 1a test uses it); Task 1b adds it if it needs it. **Review back:** one HIGH and one MEDIUM with one cause (the reset did not look at the campaign's current scene for an open flashback: set-aside walk-ons lost when no removed turn carries a snapshot; campaign left in the flashback when nothing is removed). **Fix round 1** (brief `sdd-snapshots/campaign-reset/task-1a-fix-1-brief.md`) builds this rule, which replaces steps 4 and 5 where they differ: the campaign's current scene is read; with no turn removed and a flashback open, the scene that flashback set aside is restored; the walk-ons come from the first of (1) the source scene's flashback, (2) the first removed turn that carries a snapshot (that turn's flashback's set-aside walk-ons when it was played inside one), (3) the current scene's flashback, (4) nothing (untouched). Fix round 1 built: audit 0 hits; `campaign-reset` 13, `flashback-store` 8, `store` 198 pass; scoped re-review (Opus) found nothing of Medium or higher and no code-law hit. **Task 1a complete; the fix round is uncommitted.**

**Files**
- Modify: `src/store/WorldStateStore.mjs` (`Settings.Fields`, `Settings.Messages`, `Settings.Sql` at `:632-896`; new method after `clearTurnSnapshots`, `:3282-3292`)
- Modify: `src/store/SqliteStore.mjs` (`Settings`, near `DeleteCardEntriesByIdsSql` `:1053`; `deleteLastTurnPair` `:6431` for the field-name setting; new public method after `deleteLastTurnPair`, ends `:6478`)
- Create: `tests/campaign-reset.test.mjs`
- Test: `tests/campaign-reset.test.mjs`

**Interfaces**
- Consumes (all existing): `#validateNonEmptyString`; `#runTransaction(operation)` (`SqliteStore.mjs:9478`); `#parseSceneState(rawJson)` (`:10003`); `#validateEncounterNpcRows(rows, fieldName)` (`:12367`); `#replaceEncounterNpcsInTx(campaignId, validatedRows)` (`:12481`); `#cleanupFlashbackExitOnDelete(campaignId, assistantRow)` (`:11646`); `#clampCampaignWorldStateLastTurnSeq(campaignId, maxSeq, now)` (`:1892`); `#bumpChangeSeq()`; `this.#worldState.clearTurnSnapshots(campaignId)` (`WorldStateStore.mjs:3282`); enums `TurnRole`, `HookStatus`; `ConflictError`.
- Produces:
  - `WorldStateStore#removePlayMadeRows(campaignId, keptSeq, playBeganAt): void`.
  - `SqliteStore#resetCampaignToTurnOne(campaignId): {removedTurnCount: number, keptOpening: boolean} | null` (`null` when the campaign does not exist). Throws `ConflictError` with `SqliteStore.Settings.ResetMessages.NoSceneState`, before any write, when turns are to be removed and no scene can be restored. Task 1b adds the card, brain and findings work and one more result key to this same method; nothing calls it before Task 2b.

**Facts the order rests on (`src/store/schema.sql`)**
- `beats.turn_id`, `findings.turn_id`, `scene_images.turn_id`: `ON DELETE CASCADE`. `spend_log.turn_id` and `scene_images.used_previous_scene_image_id`: `ON DELETE SET NULL`. Deleting turns needs nothing first.
- Knower tables cascade. `relationship_facets.relationship_id`, `relationship_milestones.relationship_id`: `ON DELETE CASCADE`. `relationship_milestones.facet_id`: `ON DELETE SET NULL`.
- The engine passes `hooksBefore` on every turn it commits, and `commitTurnPair` stores it on the user turn. Wizard opening turns and `importTurns` turns carry no hooks snapshot. So the first removed turn with a hooks snapshot is the first turn the engine played.

**Steps**
- [ ] `WorldStateStore.Settings`: add `Fields.KeptSeq: 'keptSeq'`, `Fields.PlayBeganAt: 'playBeganAt'`, `Messages.KeptSeqInvalid: 'keptSeq must be a non-negative integer.'`, and to `Sql` (the mark condition is written once, as a frozen module-level constant or a static field, and reused):
```sql
-- marked-by-play condition for tables with both columns, one "?" = playBeganAt
((source_turn_id IS NOT NULL OR round_character_id IS NOT NULL) AND created_at >= ?)

DeletePlayMadeMilestones:    DELETE FROM relationship_milestones WHERE campaign_id = ? AND (turn_seq > ? OR <marked>)
DeletePlayMadeFacets:        DELETE FROM relationship_facets WHERE campaign_id = ? AND <marked>
DeletePlayMadeRelationships: DELETE FROM character_relationships WHERE campaign_id = ? AND <marked>
DeletePlayMadeItems:         DELETE FROM campaign_items WHERE campaign_id = ? AND source_turn_id IS NOT NULL AND created_at >= ?
DeletePlayMadePacts:         DELETE FROM character_pacts WHERE campaign_id = ? AND source_turn_id IS NOT NULL AND created_at >= ?
ClearRelationshipReview:     UPDATE character_relationships SET needs_review = 0 WHERE campaign_id = ? AND needs_review = 1
ClearFacetReview:            UPDATE relationship_facets SET needs_review = 0 WHERE campaign_id = ? AND needs_review = 1
ClearMilestoneReview:        UPDATE relationship_milestones SET needs_review = 0 WHERE campaign_id = ? AND needs_review = 1
```
`campaign_items` and `character_pacts` have no `round_character_id` and no `needs_review` column.
- [ ] `removePlayMadeRows(campaignId, keptSeq, playBeganAt)`: validate the id as `clearTurnSnapshots` does; `!Number.isSafeInteger(keptSeq) || keptSeq < settings.Zero` throws `RangeError(settings.Messages.KeptSeqInvalid)`; `playBeganAt` through `#validateNonEmptyText(playBeganAt, settings.Fields.PlayBeganAt, settings.MaxRefLength)` (the helper takes the maximum length as its third argument, `WorldStateStore.mjs:3584`, as its neighbours pass it). Inside `#runTx`: run milestones, facets, relationships, items, pacts, then the three review clears, in that order, every one with the campaign condition; if the summed `changes` is above zero, `#bumpChangeSeq()`. A milestone whose `turn_seq` is above `keptSeq` goes whatever its `created_at`. Counters (`world_state_counters`) are not touched.
- [ ] `SqliteStore.Settings`: add `EncounterNpcFieldNames: Object.freeze({ EncounterNpcsBefore: 'encounterNpcsBefore' })` (no field-name setting exists for it today) and use it in `deleteLastTurnPair` (`:6431`) and in the reset. Add `ResetMessages: Object.freeze({ NoSceneState: 'This campaign cannot be reset: no stored scene state from before play began.' })` and `ResetSql: Object.freeze({...})` with:
```sql
SelectCampaign:      SELECT id FROM campaigns WHERE id = ?
SelectFirstTurn:     SELECT seq, role, scene_state_after_json FROM turns WHERE campaign_id = ? ORDER BY seq ASC LIMIT 1
SelectRemovedTurns:  SELECT * FROM turns WHERE campaign_id = ? AND seq > ? ORDER BY seq ASC
DeleteRemovedTurns:  DELETE FROM turns WHERE campaign_id = ? AND seq > ?
ResetHooks:          UPDATE campaign_hooks SET status = ?, consequence = '', started_turn_seq = NULL, resolved_turn_seq = NULL, updated_at = ? WHERE campaign_id = ?
UpdateCampaign:      UPDATE campaigns SET scene_state_json = COALESCE(?, scene_state_json), updated_at = ? WHERE id = ?
```
- [ ] `resetCampaignToTurnOne(campaignId)`, following `deleteLastTurnPair` (`:6394-6478`): `#validateNonEmptyString`, then one `#runTransaction` doing, in this order:
  1. campaign row; missing: `return null`.
  2. first turn; `keptSeq = first !== undefined && first.role === TurnRole.Assistant ? Number(first.seq) : settings.Zero`; `keptOpening = keptSeq > settings.Zero`.
  3. removed turns (`seq > keptSeq`).
  4. Scene: with no removed turn, `restoredSceneJson = null`. Otherwise `sourceJson = removed[0].scene_state_before_json ?? (keptOpening ? first.scene_state_after_json : null)`; `null` throws `ConflictError(ResetMessages.NoSceneState)` before any write; else the parsed scene (`#parseSceneState(sourceJson)`). When that scene holds a flashback (a flashback begun right after the opening, before any normal exchange: the first removed turn was played inside it), the scene to restore is the one that flashback set aside, built by `#buildPresentSceneFromFlashback(flashback)` (one helper, extracted from `restoreSuspendedFlashback` and `commitFlashbackExit`, which now call it), and the walk-ons to restore in step 5 are that flashback's `suspendedEncounterNpcs`, whatever any turn's snapshot says. (Added 2026-12-25 from the builder's read of Task 1a.)
  5. Walk-ons: take the FIRST removed turn, in seq order, whose `encounter_npcs_before_json` is not null. If there is none, walk-ons are not touched. If there is one, the rows to restore are that snapshot, with one exception: when that turn's own `scene_state_before_json` holds a flashback (its `flashback` is not null) and the scene being restored in step 4 holds none, the turn was played inside a flashback whose start replaced the walk-ons (`startFlashback`, near `:6656`), so the rows to restore are the `suspendedEncounterNpcs` kept in that flashback (read the exact field name and shape where `startFlashback` writes it, near `:6619`), not the snapshot. Either way: `#validateEncounterNpcRows(rows, EncounterNpcFieldNames.EncounterNpcsBefore)`, then `#replaceEncounterNpcsInTx`.
  6. `ResetHooks` with `HookStatus.Unused`.
  7. World state: take the FIRST removed turn, in seq order, whose `hooks_before_json` is not null; its `created_at` is `playBeganAt`. If there is one, `this.#worldState.removePlayMadeRows(campaignId, keptSeq, playBeganAt)`. If there is none, do not call it: no world-state row is deleted and no review flag is cleared. In both cases `this.#worldState.clearTurnSnapshots(campaignId)` (a kept turn's snapshot must not bring removed rows back on a regenerate).
  8. For each removed row with `role === TurnRole.Assistant`: `this.#cleanupFlashbackExitOnDelete(campaignId, row)`.
  9. `DeleteRemovedTurns`.
  10. Only when at least one turn was removed: `#clampCampaignWorldStateLastTurnSeq(campaignId, settings.Zero, now)`. The existing helper stores `MIN(current, 0)`, which is exactly "set to 0", so the extractor reads the kept opening turn again (it reads only `seq > last`). With nothing removed the column is untouched.
  11. `UpdateCampaign` (`restoredSceneJson`, now, id), `#bumpChangeSeq()`.
  12. Return `{ removedTurnCount: removed.length, keptOpening }`.

**Tests** (`tests/campaign-reset.test.mjs`, store level; frozen suite object `ResetSuite`; `new SqliteStore(':memory:')`, or a temp dir removed in `after` where a row has to be read raw)

Two builders, only through real commit paths.

`createFenCampaign(store)`:
- `store.createCampaignFromWizard({ campaignType: 'ensemble', title: 'Echoes of the Fen', player: { slug: 'rowan', name: 'Rowan' }, cast: [{ slug: 'lize', name: 'Lize', card: { hair: 'black' } }, { slug: 'frost', name: 'Frost' }], openingMessage: 'The ferry horn sounds.' })` (opening turn seq 1).
- two hooks by `createCampaignHook` (`'A sealed letter arrives.'`, `'The toll doubles.'`); one operator walk-on by `createEncounterNpc` (`'Toll Keeper'`).
- operator card entries by `createCardEntry` on Lize: want `'Wants the ferry deed.'`, trait `'Counts coins twice.'`.

`playFenExchanges(store, campaign)`:
- two played exchanges by `commitTurnPair` (shape as `tests/store.test.mjs:529-560`), seq 2-3 and 4-5, both passing `hooksBefore` = `listCampaignHooks` as the engine does; the second with `nextSceneState.sceneNumber` 2 and location `'Salt Stairs'`; the first also passes `encounterNpcsBefore` = `listAllEncounterNpcs`, `nextEncounterNpcs` = that list plus a copy with id `'npc-late'`, a new handle and name `'Bargeman'`, and `nextHooks` = the hooks with the first one `active`, `startedTurnSeq: 3`.
- a third hook added by the operator after the exchanges.

`buildPlayedCampaign(store)` calls one then the other.

- [ ] `keeps the opening turn and removes the rest`. Before the reset: `setCampaignWorldStateLastTurnSeq(campaign.id, 5)`, one finding on seq 3 by `insertFindings`, one scene image on the opening turn and one on seq 3 (payload as `tests/scene-images-store.test.mjs:486-525`; read the exact list shapes of `listSceneImages` and `listCampaignHooks` before writing).
```js
const result = store.resetCampaignToTurnOne(campaign.id);
assert.deepEqual(result, { removedTurnCount: 4, keptOpening: true });
assert.deepEqual(store.listTurns(campaign.id).items.map((turn) => turn.seq), [1]);
assert.equal(store.getCampaign(campaign.id).sceneState.sceneNumber, 1);
assert.equal(store.getCampaign(campaign.id).sceneState.location, openingLocation);
assert.equal(store.getCampaign(campaign.id).worldStateLastTurnSeq, 0);
assert.deepEqual(store.listAllEncounterNpcs(campaign.id).map((npc) => npc.name), ['Toll Keeper']);
assert.deepEqual(store.listCampaignHooks(campaign.id).map((hook) => [hook.status, hook.consequence, hook.startedTurnSeq, hook.resolvedTurnSeq]),
  [['unused', '', null, null], ['unused', '', null, null], ['unused', '', null, null]]);
assert.equal(store.listFindings(campaign.id).total, 0);
assert.equal(store.listSceneImages(campaign.id).total, 1);   // the one on the opening turn; assert its turnId
```
- [ ] `keeps no turns when the player wrote the first one`: `createCampaign` (no opening); a scene image with no turn, made BEFORE the first exchange (`createSceneImage` refuses a null turn once the campaign has a turn, `SqliteStore.mjs:4705-4710`); one `commitTurnPair`; reset: `removedTurnCount` 2, `keptOpening` false, `listTurns` empty, scene equals the scene before the exchange, the image is still there.
- [ ] `takes the kept turn's after state, and refuses when there is neither`: two campaigns filled by `importTurns`. First: assistant turn with `sceneStateAfter`, later turns with no `sceneStateBefore`: reset restores the after state. Second: no scene states at all: `assert.throws(..., (error) => error instanceof ConflictError && error.message === SqliteStore.Settings.ResetMessages.NoSceneState)`, and turns, hooks and findings are unchanged.
- [ ] `leaves walk-ons alone when no removed turn carries a snapshot`: `createFenCampaign`, one exchange without `encounterNpcsBefore`, then `createEncounterNpc` (`'Bargeman'`); after reset both walk-ons are there.
- [ ] `removes play-made world state and keeps authored rows`: `createFenCampaign`; then author, BETWEEN campaign creation and the first `commitTurnPair`: a pinned item (`createItem`), relationship Lize to Frost (`upsertRelationship`, bond `'Wary'`) with one facet, a milestone with `turnSeq: 1`, a milestone with `turnSeq: 4`. `await` 5 ms (`node:timers/promises`), then `playFenExchanges`. Play-made: an item with `sourceTurnId` of seq 3 and a relationship root by `applyStructuredDeltas` with `snapshotTurnId`, a pact with `sourceTurnId` (`createPact`). Then a real round (`createBrainRound`, `startBrainRoundCharacter`, `finishBrainRoundCharacter`, `acceptBrainProposal` for each id of `listPendingBrainProposals`) with, on Lize's row, `rel_root` rewriting Lize to Frost (bond `'Sworn'`) and `rel_facet_add` on it, and on Frost's row `rel_root` creating Frost to Rowan (payload shape as `tests/store.test.mjs:7402-7415`). Assert after reset: items are exactly the authored one; relationships are exactly Lize to Frost with bond `'Sworn'` and `needsReview` false; its facets are exactly the authored one; its milestones are exactly the `turnSeq: 1` one; pacts empty.
- [ ] `leaves world state alone when no removed turn was played by the engine`: turns from `importTurns` only (assistant turn with `sceneStateAfter`, then two more); add an item with `sourceTurnId` of a removed turn, a relationship made by `applyStructuredDeltas` with that `snapshotTurnId`, a milestone with `turnSeq` above 1 and a relationship with `needsReview: true`. After reset all of them are still there and the flag is still set.
- [ ] `removes what a flashback exit wrote`: `startFlashback` (mode `told`, listeners Lize) then `commitFlashbackExit` (as `tests/flashback-store.test.mjs:963-969`, no `scribeBookUpdate`); Lize's knowledge entry exists before and is gone after.
- [ ] `restores the walk-ons a flashback set aside`: a campaign with one operator walk-on (`'Toll Keeper'`) and turns from `importTurns` only (an assistant turn with `sceneStateAfter`, then one more with a `sceneStateBefore` that holds no flashback); then `startFlashback` (as `tests/flashback-store.test.mjs` starts one, with its own flashback walk-on) and one exchange by `commitTurnPair` inside it, passing `encounterNpcsBefore` = `listAllEncounterNpcs` (the flashback's cast). After the reset the walk-ons are exactly `['Toll Keeper']` and the campaign's scene holds no flashback.
- [ ] `resets a Solo campaign`: `campaignType: 'solo'` with opening and one exchange: opening stays, result `{ removedTurnCount: 2, keptOpening: true }`, `getScribeBook` null.
- [ ] `is harmless with nothing to remove, and unknown campaigns return null`: fresh wizard campaign: `removedTurnCount` 0, scene unchanged, `worldStateLastTurnSeq` unchanged after `setCampaignWorldStateLastTurnSeq(id, 1)`; a second reset gives the same result; `resetCampaignToTurnOne('missing')` is `null`; `''` throws `RangeError`.

**Orchestrator runs:** `tests/campaign-reset.test.mjs`, `tests/store.test.mjs`, `tests/world-state-store.test.mjs`, `tests/flashback-store.test.mjs`, `tests/relationship-tree-store.test.mjs`, `tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`.

**Reviewer attack list**
- A removed turn list whose first turn has no hooks or walk-on snapshot and a later one does.
- A row authored before play and rewritten by the extractor or the brain (stays); a row the operator added during play (stays when unmarked).
- Throw from the middle of the transaction (bad `encounter_npcs_before_json`) and check nothing changed.
- A second campaign in the same database: not one row of it changes.
- A second reset in a row.

---

## Task 1b - Store: card fields, card entries, brain rows, findings, the result

**Status (2026-12-25):** built (Sonnet) on top of Task 1a's uncommitted fix round. Audit 0 hits. Runs: `campaign-reset` 21, `store` 198, `brain` 8, `world-state-store` 17, `flashback-store` 8 pass; `scribe` 352 of 353 (the one failure is a hard-coded count of the files in `src/scribe/`, 19 expected and 20 present since commit `17b9931`; not this work). One difference from the SQL below: `RestoreEntry` also carries the campaign condition. `buildPlayedCampaign` added (two tests call it). Three cases the builder reported, ruled as accepted behaviour and written into the design (section 9, items 12 to 14). Adversarial review (Opus) back: one MEDIUM. Step 12 below walks the candidates by `updated_at`, which Keep rewrites on retired entries, so an older status could come back in place of a newer one. **Fix round 1** (brief `sdd-snapshots/campaign-reset/task-1b-fix-1-brief.md`) replaces that order: candidates are walked by the latest `decided_at` of the accepted `retire` or `replace` proposal whose `entry_id` is theirs (new `ResetSql.SelectEntryStopTimes`, read before the walk), newest first, `updated_at` as the fallback. The same round removes one repeated test body and adds the tests that prove `DeleteFindings` and `ClearEntryReview`. Fix round 1 built: audit 0 hits; `campaign-reset` 23, `store` 198, `brain` 8 pass; scoped re-review (Opus) found nothing of Medium or higher and no code-law hit. **Task 1b complete; uncommitted together with Task 1a's fix round.**

**Files**
- Modify: `src/store/SqliteStore.mjs` (`Settings.ResetSql`; `resetCampaignToTurnOne`; one new private card-write helper used by `#applyBrainProposal` `:11470`, `setCardFiledFactIds` `:4293` and the reset)
- Test: `tests/campaign-reset.test.mjs`

**Interfaces**
- Consumes: `SqliteStore#resetCampaignToTurnOne` and `ResetSql` from Task 1a; `getCharacter`, `CharacterCard.fromObject`, `#serializeCardForStore(card)` (`:10457`); `CardEntryRules.Settings.SingleSlotKinds` (`src/store/CardEntryRules.mjs`; today only `status`; `#slotTakenMessage` `:10751` shows that the store allows one current entry of such a kind per character); enums `EntryAuthor`, `EntryState`, `ProposalAction`, `ProposalState`.
- Produces: `SqliteStore#resetCampaignToTurnOne(campaignId): {removedTurnCount: number, keptOpening: boolean, rewrittenRelationshipCharacters: string[]} | null`.

**Facts the order rests on (`src/store/schema.sql`)**
- `character_relationships`, `relationship_facets`, `relationship_milestones` `.round_character_id`: `REFERENCES brain_round_characters(id) ON DELETE SET NULL`. So the relationship list is read BEFORE any brain row is deleted.
- `card_entries.round_character_id`, `.retired_by_round_character_id`: `ON DELETE SET NULL`. So card entries are handled BEFORE the brain rows.
- `card_entries.replaces_entry_id`: `ON DELETE SET NULL`. So restores happen BEFORE the delete of round entries.
- `brain_proposals.entry_id`: `ON DELETE CASCADE`; `brain_proposals.round_character_id`, `brain_round_characters.round_id`: `ON DELETE CASCADE`; `brain_summaries.round_character_id`: `ON DELETE SET NULL`; `brain_reads.campaign_id` has no foreign key. So the field proposals are read BEFORE any card entry is deleted.
- A `field` proposal is only ever accepted on an EMPTY card field (`SqliteStore.mjs:11289-11295`, the `FieldFilled` refusal), so emptying it again loses no older text.

**Steps**
- [ ] Add to `SqliteStore.Settings.ResetSql`:
```sql
SelectRewrittenRelationshipCharacters: SELECT DISTINCT characters.name AS characterName FROM brain_round_characters JOIN characters ON characters.id = brain_round_characters.character_id WHERE brain_round_characters.id IN (SELECT round_character_id FROM character_relationships WHERE campaign_id = ? UNION SELECT round_character_id FROM relationship_facets WHERE campaign_id = ?) ORDER BY characters.name ASC
SelectAcceptedFieldProposals: SELECT character_id, field, text FROM brain_proposals WHERE campaign_id = ? AND state = ? AND action = ? ORDER BY created_at ASC, id ASC
SelectEntries:       SELECT * FROM card_entries WHERE campaign_id = ? ORDER BY updated_at DESC, created_at DESC, id DESC
RestoreEntry:        UPDATE card_entries SET state = ?, retired_by_round_character_id = NULL, updated_at = ? WHERE id = ?
DeleteRoundEntries:  DELETE FROM card_entries WHERE campaign_id = ? AND author = ?
ClearEntryReview:    UPDATE card_entries SET needs_review = 0 WHERE campaign_id = ? AND needs_review = 1
DeleteProposals:     DELETE FROM brain_proposals WHERE campaign_id = ?
DeleteReads:         DELETE FROM brain_reads WHERE campaign_id = ?
DeleteSummaries:     DELETE FROM brain_summaries WHERE campaign_id = ?
DeleteRounds:        DELETE FROM brain_rounds WHERE campaign_id = ?
DeleteFindings:      DELETE FROM findings WHERE campaign_id = ?
```
`brain_round_characters` rows go by cascade from `DeleteRounds`.
- [ ] The `UPDATE characters SET card_json = ?, updated_at = ? WHERE campaign_id = ? AND id = ?` statement with `#serializeCardForStore` becomes one private helper `#writeCharacterCard(campaignId, characterId, card, now)`, called by `#applyBrainProposal`, `setCardFiledFactIds` and the reset. Behaviour unchanged.
- [ ] The whole order of `resetCampaignToTurnOne` inside its one transaction is now (steps marked NEW are this task's; the others exist from Task 1a):
  1. campaign row; missing: `return null`.
  2. first turn, `keptSeq`, `keptOpening`.
  3. removed turns.
  4. scene source (refuses before any write when there is none).
  5. walk-ons.
  6. hooks.
  7. world state (`removePlayMadeRows` when a removed turn has a hooks snapshot) and `clearTurnSnapshots`.
  8. NEW: `rewrittenRelationshipCharacters` = `SelectRewrittenRelationshipCharacters` (id, id), mapped to names. It is read after `removePlayMadeRows`, so it names the characters whose brain round rows are referenced by the SURVIVING relationships and facets.
  9. flashback-exit clean-up for each removed assistant turn.
  10. delete turns.
  11. NEW, card fields: for each row of `SelectAcceptedFieldProposals` (id, `ProposalState.Accepted`, `ProposalAction.Field`): read the character with `getCharacter` (inside the loop, so it is current); if `character.card[row.field] !== row.text`, leave it (the operator changed it); otherwise write `CharacterCard.fromObject({ ...character.card.toObject(), [row.field]: '' })` through `#writeCharacterCard`, the same card object and serialisation `#applyBrainProposal` uses for a field. The empty string is a frozen setting.
  12. NEW, card entries, one code pass over `SelectEntries` read ONCE (rows already newest first; not one SQL restore statement):
      - Candidates: (a) operator-written entries in state `retired` whose `retired_by_round_character_id` is not null; (b) operator-written entries in state `replaced` that have AT LEAST ONE successor (an entry whose `replaces_entry_id` is theirs) and for which every entry reached by following successors was written by a round (`author` = `EntryAuthor.Round`) and none of those is retired by hand (state `retired` with a null `retired_by_round_character_id`).
      - Walk the candidates in the order read (`updated_at`, then `created_at`, then `id`, descending). Before restoring one whose kind is in `CardEntryRules.Settings.SingleSlotKinds`, skip it when the same character already has a current OPERATOR-written entry of that kind, including one restored earlier in this pass (set the row's in-memory `state` to current when you restore it).
      - Restore with `RestoreEntry` (`EntryState.Current`, now, entry id): state `current`, `retired_by_round_character_id` cleared, `updated_at` set.
      - Then `DeleteRoundEntries` (id, `EntryAuthor.Round`), then `ClearEntryReview` on what remains.
      - Written inline; no private method with one caller.
  13. NEW: `DeleteProposals`, `DeleteReads`, `DeleteSummaries`, `DeleteRounds`.
  14. NEW: `DeleteFindings`.
  15. `world_state_last_turn_seq` set to 0 when at least one turn was removed.
  16. campaign row (`UpdateCampaign`).
  17. change sequence.
  18. Return `{ removedTurnCount: removed.length, keptOpening, rewrittenRelationshipCharacters }`.

  Steps 8 and 11 to 14 run whether or not a turn was removed.

**Tests** (`tests/campaign-reset.test.mjs`; the builders `createFenCampaign`, `playFenExchanges` and `buildPlayedCampaign` from Task 1a are in the file; rounds only through `createBrainRound`, `startBrainRoundCharacter`, `finishBrainRoundCharacter`, `acceptBrainProposal`, `endBrainRound(id, 'done')`)
- [ ] Every earlier `deepEqual` of the result gains `rewrittenRelationshipCharacters: []`.
- [ ] In `removes play-made world state and keeps authored rows` add: the surviving relationship's `roundCharacterId` is null, and `result.rewrittenRelationshipCharacters` is `['Lize']` (Lize's row rewrote the authored root; Frost's root was only added and is deleted).
- [ ] `puts the operator's card entries back`: round one replaces the want, retires the trait and adds a belief; round two replaces round one's want entry. After reset:
```js
assert.deepEqual(currentTexts(store, campaign.id, lize.id), ['Wants the ferry deed.', 'Counts coins twice.']);   // by kind, via listCardEntries state current
assert.equal(historyTotal(store, campaign.id, lize.id), 0);   // no replaced, retired or round entry left. `listCardEntries` reads only `current` and `retired` and throws for `replaced` (`SqliteStore.mjs:511`, `:2759`), so `historyTotal` is the retired total from `listCardEntries` plus a raw count of `replaced` and round-written rows read from a temp-file database
```
Sort the current texts as `listCardEntries` returns them; fix the expected order to that.
- [ ] `empties a card field the brain filled`: an accepted `field` proposal fills Lize's empty `eyes` field (not `hair`, which the builder set); after the reset `getCharacter(...).card.eyes` is `''` and `card.hair` is still `'black'`.
- [ ] `keeps the operator's edit of a field the brain filled`: the same, then `updateCharacter` changes `eyes` before the reset; after it the operator's text is there.
- [ ] `an operator's later edit wins over the entry a round replaced`: a round replaces the want, the operator `editCardEntry`s the round's entry to `'Wants the deed burned.'`; after reset the only current want is that text.
- [ ] `a second reset does not bring back a superseded entry`: operator want A, replaced by round entry B, edited by the operator to C; reset; reset again: only C is current.
- [ ] `one status stays current`: operator status A; round 1 retires A; the operator writes status D; round 2 retires D (`await` 5 ms between the steps so `updated_at` differs); after reset exactly one status is current: D.
- [ ] `an entry the operator retired by hand is not undone`: round entry B replaces A; the operator retires B by `retireCardEntry`; after reset A is not current.
- [ ] `clears the brain`: after a round with a `saveBrainSummary` on the running row, `getLastBrainRound` is `null`, `listPendingBrainProposals` total 0, `listBrainSummaries` total 0, `getBrainReadSeq(lize.id)` 0, `getRunningBrainRound` null.

**Orchestrator runs:** `tests/campaign-reset.test.mjs`, `tests/store.test.mjs`, `tests/brain.test.mjs`, `tests/scribe.test.mjs`, `tests/world-state-store.test.mjs`, `tests/flashback-store.test.mjs`, `tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`.

**Reviewer attack list**
- A replaced chain where the operator entry is two links below the current one; a retired entry that was restored and retired again by hand (`retired_by_round_character_id` null, must stay retired).
- A status retired by a round with a new operator status since; two retired operator statuses; an operator edit of a status.
- A second reset in a row, and a reset after a reset plus a new brain round.
- A field accepted, emptied by the operator, accepted again; a field accepted with edited text.
- Throw from the middle of the transaction and check nothing changed; a second campaign in the same database changes in no row.

---

## Task 2a - Move the book code from the router to the ScribeService (no behaviour change)

**Status (2026-12-25):** built (Sonnet), uncommitted. Audit 0 hits. Runs: `zeta-plot-import` 24, `solo-engine` 83, `flashback-http` 7, `book-pass` 19, `stage5-hooks-lorebook-engine` 8, `http` 161 pass; `scribe` 352 of 353 and `engine` 538 of 539, both failures in code and tests this work does not touch (a hard-coded file count; a wall-clock bound under machine load). The importer was moved too. Adversarial review (Opus) back: nothing of Medium or higher. One reuse-law hit goes into Task 2b as its Step 0: the block that builds the exclusion set and calls `ScribeLogCore.syncCharacterSubject` stands three times in `ScribeService` and becomes one private helper with three callers. One low dropped (the importer syncs each subject twice, as the wizard route does; one more alias log entry for a bracketed name, nothing visible). **Task 2a complete, uncommitted.**

**Files**
- Modify: `src/scribe/ScribeService.mjs` (three public methods beside `ensureCharacterSubjects`, `:989-1074`)
- Modify: `src/http/Router.mjs` (wizard block `:2327-2349`; calls `:2647`, `:3266`, `:7838`, `:7853`; remove `#syncCharacterSubjectInBook` and `#syncCharacterInBook`, `:7856-7945`)
- Modify: `src/import/ZetaPlotImporter.mjs` (`:655-706` and the imports `:8-16`)
- Test: existing suites only (nothing new behaves differently)

**Where a new campaign gets its book today**
- Wizard route `Router.mjs:2327-2349`: only for Ensemble with characters; only if some non-archived card has something to file, or a book already exists. Then `#syncCharacterSubjectInBook` for each character (archived ones without a subject skipped), then `#syncCharacterInBook(..., CharacterCard.empty())` for each, in one `runTransaction`.
- Importer `ZetaPlotImporter.mjs:655-706`: for Ensemble always saves a book (`ScribeLogCore.create()`, `dirty` when turns were imported), syncs every subject and files the cards, written out again inline.
- A plain `POST /api/campaigns` writes no book.

**Interfaces**
- Consumes: `ScribeService#loadState` (`:195`), `#listAllCharacters` (`:131`), `#fileCardAppearance({campaignId, subjectId, before, after})` (`:269`); `ScribeLogCore.create()`, `.syncCharacterSubject(log, state, {...})`; `store.getScribeBook`, `saveScribeBook`, `updateCharacter`, `setCardFiledFactIds`, `getCharacter`, `runTransaction`.
- Produces:
  - `ScribeService#syncCharacterSubjectInBook(campaignId, character): object` and `#syncCharacterInBook(campaignId, character, before): object` (public, moved from the router with their behaviour unchanged).
  - `ScribeService#openCampaignBook(campaignId, characters): Array<object>`. It opens no transaction; callers do.

**Steps**
- [ ] Move `#syncCharacterSubjectInBook` and `#syncCharacterInBook` into `ScribeService` as the public methods above, bodies as they are (`Router.#Solo.Zero` becomes `ScribeService.#Defaults.Zero`, `this.#scribeService.x` becomes `this.x`, `this.#store` stays; `CharacterCard` and `CardFiling` are already imported there). Point every router call at `this.#scribeService`. Before editing, search `tests/` for hand-made `scribeService` doubles passed to the router or server and give them what they now need.
- [ ] `openCampaignBook(campaignId, characters)`: the wizard block moved: `hasAppearanceToFile` (non-archived and `CardFiling.changedFields(CharacterCard.empty(), character.card).length > 0`); if false and `getScribeBook(campaignId) === null`, return `characters`; else subjects for all (skipping archived with `scribeSubjectId === null`), then `syncCharacterInBook(campaignId, character, CharacterCard.empty())` for each, returning those. The wizard route keeps its Ensemble and non-empty condition and becomes `characters = this.#store.runTransaction(() => this.#scribeService.openCampaignBook(created.campaign.id, created.characters))`.
- [ ] Importer: inside the existing `if (campaignType === CampaignType.Ensemble)`, keep only `store.saveScribeBook(id, { bookJson: JSON.stringify(ScribeLogCore.create()), lastTurnSeq: settings.InitialScribeLastTurnSeq, dirty: insertedTurns.length > 0 })` followed by `new ScribeService({ store }).openCampaignBook(id, created.characters)` (the book exists, so every subject is synced, as today). Remove imports now unused (`CardFiling`, `ScribeCategory`, `ScribeKnowledge`, `ScribeReplay`, `CharacterCard`; check each). Remove router imports now unused too.

**Tests:** none new. The existing suites below are the proof that nothing changed.

**Orchestrator runs:** `tests/http.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scribe.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/flashback-http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`.

**Reviewer attack list**
- Diff the moved sync methods against the removed router ones line by line.
- A wizard campaign with an archived character, and one whose card names hidden-feature knowers: same book before and after the move.
- Import a plot with history before and after the change: same book, same `dirty`.
- A route that called a moved method and now reaches a `scribeService` that is null or a double.

---

## Task 2b - Fresh book, engine, route, client

**Status (2026-12-25):** built (Sonnet), uncommitted (Tasks 1a to 2a are in commit `a226d8a`). Step 0 done first: the thrice-repeated subject-sync block in `ScribeService` is `#syncSubjectApartFromOthers`. Two folds beyond the steps below, for the reuse law: `TurnEngine#acquireIdleLock` (lock, then refuse while the after-turn job runs; used by the reset, `deleteLastTurnPair` and `editTurn`) and `WorldsApi#postCampaignAction` (used by `resetCampaign` and `copyWorldDefaults`). Audit 0 hits. Runs: `campaign-reset` 32, `http` 163, `solo-engine` 83, `zeta-plot-import` 24, `flashback-http` 7, `book-pass` 19, `stage5-hooks-lorebook-engine` 8, `store` 198, `ui` 618 pass; `scribe` 352 of 353 and `engine` 538 of 539 (the two unrelated failures). Adversarial review (Opus) back: one MEDIUM. `renewCampaignBook` as written below starts the fresh log's subject counter at 1, so an id a kept world-state row points at can be handed to a different subject later, and the row is taken over. **Fix round 1** (brief `sdd-snapshots/campaign-reset/task-2b-fix-1-brief.md`) replaces the rule "there is a book exactly when a new campaign would have one" with **"the reset empties the book and never renumbers it"**: when a book existed, an emptied log with the old log's counters and revision is saved (initial `lastTurnSeq`, `dirty` false) before `openCampaignBook` runs; with no book before, nothing changes. The test `writes no book when a new campaign would have none` becomes `empties the book without renumbering it`; a new test proves a kept row is not taken over. The same round fixes the review's code-law hits in the two test files. Fix round 1 built: audit 0 hits; `campaign-reset` 33, `http` 163, `solo-engine` 83, `store` 198 pass; scoped re-review (Opus) found nothing of Medium or higher. Two small reuse-law folds in `tests/campaign-reset.test.mjs` are Step 0 of Task 3. **Task 2b complete but for those; uncommitted.**

**Files**
- Modify: `src/store/SqliteStore.mjs` (`deleteScribeBook` beside `getScribeBook`, `:6959`; `Settings.ResetSql`)
- Modify: `src/scribe/ScribeService.mjs` (`renewCampaignBook` beside `openCampaignBook`)
- Modify: `src/engine/TurnEngine.mjs` (`Settings` near `:230`; new method after `deleteLastTurnPair`, `:1588-1650`)
- Modify: `src/http/Router.mjs` (`#Solo` `:250-300`; DELETE campaign `:2509-2545`; new route directly before `turns/last`, `:3846`)
- Modify: `public/api.mjs` (method after `deleteLastTurnPair`, `:1384-1390`)
- Test: `tests/campaign-reset.test.mjs`, `tests/http.test.mjs`

The reset matches what a new campaign gets: drop the book row, then run `openCampaignBook`, the method the wizard route runs, so there is a book exactly when a new campaign would have one (`lastTurnSeq` 0, `dirty` false; the Scribe reads the kept turn at its next update). A wizard campaign with nothing to file has no `scribe_books` row.

**Interfaces**
- Consumes: `SqliteStore#resetCampaignToTurnOne(campaignId)`, which returns `{removedTurnCount: number, keptOpening: boolean, rewrittenRelationshipCharacters: string[]}` or `null` and can throw `ConflictError`; `ScribeService#openCampaignBook(campaignId, characters)` (Task 2a, opens no transaction), `#listAllCharacters`; `store.updateCharacter(campaignId, id, {scribeSubjectId})`, `setCardFiledFactIds(campaignId, id, filedFactIds)` (`SqliteStore.mjs:4293`; `updateCharacter` does not take `filedFactIds`), `getRunningBrainRound`, `runTransaction`, `getCampaign`; `TurnEngine#acquireLock`, `#bookkeepingJobs`, `#bookkeepingStatus`, `#assertPlainObject`; `Router#requireCampaign`, `#requireIdleCampaign`, `#withCampaignLock`, `#abortCampaignBookkeeping`, `#activeCampaignLlmCounts`, `#assertAllowedKeys`, `#sendMethodNotAllowed`.
- Produces:
  - `SqliteStore#deleteScribeBook(campaignId): boolean`.
  - `ScribeService#renewCampaignBook(campaignId): void`. It opens no transaction; callers do.
  - `TurnEngine#resetCampaignToTurnOne({ campaignId }): Readonly<{removedTurnCount: number, keptOpening: boolean, rewrittenRelationshipCharacters: string[]}>`.
  - `POST /api/campaigns/:campaignId/reset`, body `{}`: `200` that result; `400` unknown body key; `404` no campaign; `405` other verbs; `409` refused.
  - `WorldsApi#resetCampaign(campaignId, { signal = null } = {}): Promise<result>`.

**Steps**
- [ ] `SqliteStore#deleteScribeBook`: validate id; `DELETE FROM scribe_books WHERE campaign_id = ?` (SQL in `ResetSql.DeleteScribeBook`); inside `#runTransaction`, bump when a row went; return whether it did.
- [ ] `renewCampaignBook(campaignId)`: `deleteScribeBook`; for every character of `listAllCharacters(campaignId)`: `updateCharacter(..., { scribeSubjectId: null })` and `setCardFiledFactIds(campaignId, character.id, {})`; then `openCampaignBook(campaignId, this.listAllCharacters(campaignId))`. `card_json` changes in `filedFactIds` only.
- [ ] `TurnEngine.Settings`: `ResetOptionsMessage: 'resetCampaignToTurnOne options must be a plain object.'`, `ResetOptionKeys: Object.freeze(['campaignId'])`, `ResetUnknownOptionPrefix: 'Unsupported resetCampaignToTurnOne option: '`, `ResetBrainRunningMessage: 'A brain round is still running for this campaign.'`, `ResetCampaignMissingPrefix: 'Campaign not found: '`.
- [ ] `resetCampaignToTurnOne(options)`: `#assertPlainObject`; any key outside `ResetOptionKeys` throws `TypeError`; `#acquireLock(campaignId)`; in `try`: `#bookkeepingJobs.has` throws `ConflictError(BookkeepingConflictMessage)`; `getRunningBrainRound(campaignId) !== null` throws `ConflictError(ResetBrainRunningMessage)`; `runTransaction`: store reset; `null` throws `Error`; if `CampaignTypeProfile.for(this.#store.getCampaign(campaignId).campaignType).runsScribe`, `this.#scribeService.renewCampaignBook(campaignId)`. After it `#bookkeepingStatus.delete(campaignId)`; return `Object.freeze({ ...result })`. `finally` releases `#inFlight` as the neighbouring method does (`:1647-1652`).
- [ ] Router: `Segment.Reset: 'reset'`, `CampaignResetKeys: Object.freeze([])`, `Label.CampaignReset: 'campaignReset'`, `CampaignResetRoute: { SegmentCount: 4, ResourceIndex: 3 }` beside `WorldDefaultRoute`. The delete route's three LLM checks (`:2512-2533`) and the reset's become one private helper `#assertNoOtherLlm(campaignId, allowedCount)` (throws 409 with the same message, taken from a frozen setting: prefix `'An LLM operation is currently active for campaign '`, suffix `'.'`); the delete route keeps its behaviour.
- [ ] Route, in this order: POST only; `#requireCampaign`; read body; `#assertAllowedKeys`; `#requireIdleCampaign`; `getRunningBrainRound(campaignId) !== null` throws 409 `TurnEngine.Settings.ResetBrainRunningMessage`; only then `#assertNoOtherLlm(campaignId, Zero)`; then `#withCampaignLock(campaignId, { exclusive: true }, ...)`: `#assertNoOtherLlm(One)`, `await #abortCampaignBookkeeping(campaignId, { clearStatus: true })`, `#assertNoOtherLlm(One)`, return `this.#turnEngine.resetCampaignToTurnOne({ campaignId })`. Send 200. The brain check comes before the model-call check so the user is told that a brain round is running, and before any abort (the after-turn job can be what runs the round, and aborting it would end the round and let the reset through). A campaign being deleted is refused by `#withCampaignLock` itself.
- [ ] `public/api.mjs`: `resetCampaign`, as `deleteLastTurnPair`, but `'POST'`, `/api/campaigns/${encodeURIComponent(campaignId)}/reset`, `{ body: {}, signal }`.

**Tests, `tests/campaign-reset.test.mjs`** (real `TurnEngine` and `ScribeService`; a small `OpenRouterClient` with a scripted `fetchImpl` local to this file, `modelCatalog` stub `contextLength: () => null`; the store builders from Task 1a are in the file)
- [ ] `renews the book the way a new campaign gets one`: wizard campaign (hair `'black'`), then `fileCardAppearance` adding build `'tall'` to Lize's subject (the DB card is not given it). Reset through the engine. A second wizard campaign with the same payload gets `openCampaignBook`. Compare, by subject label, the in-force facts as `{label, category, text, hidden}` sorted: deep equal; no fact text `'tall'`; every character has a `scribeSubjectId`; Lize's `card.filedFactIds` ids all exist in the new book; `getScribeBook(id).lastTurnSeq` 0, `dirty` false.
- [ ] `writes no book when a new campaign would have none`: wizard campaign with empty cards, a book saved by `ensureCharacterSubjects`, reset: `getScribeBook` null, every `scribeSubjectId` null.
- [ ] `leaves a Solo campaign without a book`.
- [ ] `rolls everything back when the book cannot be renewed`: engine built with a scribe double (`loadState`, `updateMemory` from the real service, `renewCampaignBook` throwing `Error(ResetSuite.BookFailure)`): reset throws that message; turn seqs still `[1, 2, 3, 4, 5]`, hook status still `active`.
- [ ] `refuses while a turn is in flight` (the director answer held on a gate), `while the after-turn job runs` (`scribeInterval: 1`, scribe answer held), `while a brain round runs` (`createBrainRound` only): each `assert.throws(..., ConflictError)` with the exact message, turns unchanged.
- [ ] `rejects unknown options`: `{ campaignId, force: true }` throws `TypeError`.
- [ ] `plays a turn after a reset`, Ensemble and Solo: `runTurn` after reset commits seq 2 and 3; the director request holds no text of a removed turn.

**Tests, `tests/http.test.mjs`** (`startSoloHttpServer`, `requestSoloJson`, `createSoloApiClient`, `campaignRoute`; segment in `SoloHttp.Segments.Reset: 'reset'`)
- [ ] `POST reset answers the result`:
```js
assert.equal(response.status, SoloHttp.Status.Ok);
assert.deepEqual(response.json, { removedTurnCount: 2, keptOpening: true, rewrittenRelationshipCharacters: [] });
assert.equal((await api.resetCampaign(campaign.id)).removedTurnCount, SoloHttp.Values.Zero);
```
- [ ] `reset statuses`: missing campaign 404; `GET` 405; body `{ force: true }` 400; no CSRF header 403; a running brain round 409 with `TurnEngine.Settings.ResetBrainRunningMessage`; a held turn 409; a held non-exclusive model call 409 with the LLM message (model the hold on the delete-campaign case that asserts `LlmActivePrefix`, `tests/http.test.mjs:7600-7650`); a running brain round WITH a held model call answers the brain-round message; turns unchanged after each.

**Orchestrator runs:** `tests/campaign-reset.test.mjs`, `tests/http.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scribe.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/flashback-http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`.

**Reviewer attack list**
- A wizard campaign with an archived character, and one whose card names hidden-feature knowers: the book after a reset equals a new campaign's.
- Ask for a reset while the after-turn job is running a brain round: 409 with the brain-round message, and the job still finishes.
- A book renewal that throws: nothing at all has changed.
- Two resets sent at once.
- The delete-campaign route behaves as before the helper extraction.

---

## Task 3 - Button, confirmation, reload, banner

**Status (2026-12-25):** built (Sonnet), uncommitted with Task 2b. Step 0 first: two reuse-law folds in `tests/campaign-reset.test.mjs` (`listSubjectIds`, `assertBookUnread`). Audit 0 hits. Runs, all passing: `ui` 625, `campaign-reset` 33, `builder-ui` 24, `flashback-ui` 13, `beat-regenerate-ui` 4, `library-ui` 15, `http` 163, `book-pass` 19, `stage5-hooks-lorebook-engine` 8. Adversarial review (Opus) back: nothing of Medium or higher, no law hit; four lows, none built (a failed re-read after a successful reset leaves the chat stale until the page is reloaded; picking another campaign or sending a turn while the list re-read is in flight; the two-row wrap at phone width). **Task 3 complete; this plan is complete.** The browser check named under "Orchestrator runs" below was NOT done: starting the app from the assistant's session would share the operator's cloud save; the look of the footer at phone width is the operator's to check.

**Files**
- Modify: `public/components/CampaignModal.mjs` (`#Text` `:252`; `#Errors` `:315`; constructor `:405-450`; footer `:1509-1523`)
- Modify: `public/app.mjs` (a frozen setting beside `#ResetWorldDefault`, `:211`; callback beside `onRequestDelete`, `:849`)
- Test: `tests/ui.test.mjs`

**Interfaces**
- Consumes: `WorldsApi#resetCampaign(campaignId)`, which answers `{removedTurnCount: number, keptOpening: boolean, rewrittenRelationshipCharacters: string[]}`; `#listCampaigns({limit})`; `ConfirmModal#open({title, message, confirmLabel, busyLabel, onConfirm})`; `InspectorDrawer#setCampaign(null)` (as the delete-campaign flow calls it, `public/app.mjs:879`); `WorldsApp#selectCampaign(campaignId)` (`:3011`; it closes the confirm modal and shows its own load errors in the banner), `#setGlobalBanner(message, [level])` (default level: info, stays until dismissed), `#requestBrainRefresh(campaignId)`.
- Produces: `CampaignModal` option `onRequestReset: ((campaign: object) => void) | null = null`. Optional, so existing harnesses keep working.

**Steps**
- [ ] `CampaignModal`: `#Text.Reset: 'Reset to turn one'`; a type check like `onOpenBuilder`'s with `#Errors.ResetCallback: 'onRequestReset must be null or a function.'`; store it. In the footer, when `isEdit && this.#onRequestReset !== null`, append the reset button (`type = 'button'`, `ButtonDanger`, `disabled = isBusy`) BEFORE the delete button, with the delete button's click shape (close, then `this.#onRequestReset(targetCampaign)`). Extract the two buttons' shared construction into one helper `#dangerButton(label, state, isBusy, onRequest)` (reuse law). Save stays rightmost. No CSS change: `.modal-footer-actions` has `margin-left: auto` (`public/styles.css:2478`), so both danger buttons sit left; check at phone width.
- [ ] `WorldsApp.#ResetCampaign` (frozen): `Title: 'Reset campaign?'`, `MessagePrefix: 'Remove every turn after turn one of "'`, `MessageSuffix: '" and everything play produced? This cannot be undone.'`, `ConfirmLabel: 'Reset'`, `BusyLabel: 'Resetting...'`, `DonePrefix: 'Reset done: '`, `DoneSuffix: ' turns removed.'`, `RelationshipsPrefix: ' Relationships the brain rewrote, not changed back: '`, `ListSeparator: ', '`, `SentenceEnd: '.'`.
- [ ] `onRequestReset: (targetCampaign) => this.#confirmModal.open({...})`. `onConfirm`, in this order:
  1. `const result = await this.#api.resetCampaign(targetCampaign.id);` A refused reset throws here; the confirm modal shows the server's message and nothing else happens.
  2. Set the banner: the done sentence (`DonePrefix`, `removedTurnCount`, `DoneSuffix`), then, only when `rewrittenRelationshipCharacters` is not empty, `RelationshipsPrefix`, the names joined by `ListSeparator`, `SentenceEnd`.
  3. `this.#inspectorDrawer.setCampaign(null);` so stale drawer state (an open conceal form, a memory search) does not survive.
  4. Start the reload WITHOUT awaiting it, so the confirmation completes now that the server has answered: `void this.#api.listCampaigns({ limit: WorldsApp.#CampaignPinning.ListLimit })`, then replace entries of `this.#campaigns` with the page's entry of the same id (there is no single-campaign GET; the reset set `updated_at`, so the campaign is on page one), `await this.selectCampaign(targetCampaign.id)` (the app's usual campaign-load path; its errors show as it shows them), then `this.#requestBrainRefresh(targetCampaign.id)`. A failure of the list read is shown with `#setGlobalBanner(ErrorText.of(error), WorldsApp.#BannerLevel.Danger)`, as the other load errors are.

**Tests** (`tests/ui.test.mjs`, `createBrowserHarness` with `routeOverride` answering `POST /api/campaigns/camp-1/reset`; constants in a frozen suite object)
- [ ] `offers reset only when editing, left of Delete`: edit window footer button labels in DOM order are `['Reset to turn one', 'Delete', 'Cancel', 'Save']` (take the real Save and Cancel labels from the modal); the New campaign window has no `'Reset to turn one'`.
- [ ] `asks before it resets`:
```js
await findButton(modalRoot, 'Reset to turn one').dispatchEvent('click');
assert.ok(modalRoot.textContent.includes('Remove every turn after turn one of "Harbor Nights" and everything play produced? This cannot be undone.'));
assert.equal(harness.requests.filter((request) => request.path === '/api/campaigns/camp-1/reset').length, 0);
```
Cancel then: still no such request.
- [ ] `reloads the campaign and reports`: confirm with result `{ removedTurnCount: 4, keptOpening: true, rewrittenRelationshipCharacters: ['Frost', 'Lize'] }` (wait for the reload with the harness's usual settle step):
```js
assert.equal(readBannerText(harness).includes('Reset done: 4 turns removed. Relationships the brain rewrote, not changed back: Frost, Lize.'), true);
```
and, after the POST in `harness.requests`, there is a `GET /api/campaigns` and a `GET /api/campaigns/camp-1/turns`; the confirm window is closed; `harness.unexpected` is empty. (The banner's text may include its dismiss control; hence `includes`.)
- [ ] `clears drawer state on reload`: with a memory search typed in the Inspector before the reset, the search box is empty afterwards.
- [ ] `reports only the turn count when nothing was rewritten`: the text holds `'Reset done: 0 turns removed.'` and not `'rewrote'`.
- [ ] `shows a refusal in the confirmation and reloads nothing`: route answers 409 `{ error: 'A brain round is still running for this campaign.' }`: the confirm window is still open with that text, banner empty, no further turns request.
- [ ] `shows the busy label while waiting`: with a deferred answer the confirm button reads `'Resetting...'` and is disabled.

**Orchestrator runs:** `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`. Then a browser check of the flow against a scratch database copy, at phone width too.

**Reviewer attack list**
- Reset while a turn is streaming in the same tab.
- Reset with the Book, Findings, Memory, Relationships and Brain tabs each open: every list and count matches the server afterwards (the "Cross-flow Inspector refreshes" rule), including a Relationships page above 1.
- Reset a Solo campaign: no Ensemble-only request.
- The campaign list read fails after a successful reset.
- Double click on Reset in the confirmation.

---

## Self-review

| Design item | Task, step |
|---|---|
| 3.1 which turns stay, nothing-to-remove case | 1a, method steps 2-3, 12 |
| 3.2 scene order of preference, refusal, parser | 1a, method step 4, 11 |
| 3.3 `turns`, `beats` | 1a, step 9 (cascades) |
| 3.3 flashback-exit entries | 1a, step 8 |
| 3.3 `encounter_npcs` | 1a, step 5 |
| 3.3 `campaign_hooks` | 1a, step 6 |
| 3.3 world state, counters, no snapshot, `world_state_last_turn_seq` | 1a, `removePlayMadeRows`, steps 7 and 10 |
| 3.3 `card_entries` | 1b, step 12 |
| 3.3 `characters` card fields the brain filled | 1b, step 11 |
| 3.3 brain tables | 1b, step 13 (after 8, 11 and 12) |
| 3.3 `findings` | 1b, step 14 |
| 3.3 `scene_images` | 1a, step 9 (cascade) |
| 3.3 `scribe_books`, subject ids, `filedFactIds` | 2a, `openCampaignBook`; 2b, `renewCampaignBook` |
| 3.3 `campaigns` | 1a, step 11 |
| 3.3 untouched tables | no statement names them |
| 3.4 counts and the relationship list | 1a, step 12; 1b, steps 8 and 18; 3, banner |
| 4 limits | 1a world-state tests; 1b card tests; the list below |
| 5 turn in flight | 2b, engine `#acquireLock`; route `#requireIdleCampaign` |
| 5 after-turn job | 2b, engine refusal; route aborts first |
| 5 brain round | 2b, route and engine |
| 5 model call active | 2b, `#assertNoOtherLlm` |
| 5 campaign being deleted | 2b, `#withCampaignLock` |
| 5 exclusive lock, abort, status forgotten | 2b, route and engine |
| 6, 7, 8 | Tasks 1a-3 |

## Where the design does not hold as written

1. A relationship, facet or other world-state row authored before play that the extractor or the brain later changed stays with the changed text; the database holds no older values. A row the operator added during play that play later changed carries a mark and is deleted.
2. Where no removed turn was played by the engine, world state made by a brain round stays.
3. Section 5 says refused while the after-turn job runs, and also that the route aborts it first as Delete campaign does. Through the route the job is aborted; only a direct engine call refuses.
4. A walk-on the operator added during play is removed by the snapshot replace; with no snapshot on any removed turn it stays.
5. A card field the brain filled stays filled when its text no longer equals the proposal's text, including a text the operator edited while accepting.
6. Authored world-state rows that name a Scribe subject (`EntityRefKind` `subject`) keep the old subject id, which the fresh book renumbers.
7. A flashback started after the opening and before the second turn is part of the "before" scene of that turn, so the reset returns to inside it.
8. "Turn one" for a campaign that opens with the player's turn keeps nothing, while the confirmation still says "after turn one".
