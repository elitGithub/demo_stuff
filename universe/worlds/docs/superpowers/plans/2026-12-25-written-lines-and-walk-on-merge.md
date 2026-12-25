# Written Lines and Walk-on Merge - Implementation Plan

**Date:** 2026-12-25
**Goal:** (1) A line the player writes for a cast member who is not in the scene is judged by the Director from what it says: in the scene, she is there and has been; elsewhere or unclear, a cut-away as today. (2) The Director can merge a walk-on into the cast member she clearly is.
**Spec:** `docs/superpowers/specs/2026-12-25-written-lines-and-walk-on-merge-design.md` (Draft 2, approved by the operator 2026-12-25). Where a task below differs from the design, the task wins.
**Status:** texts written by the assistant; task steps drafted against the code; **adversarial plan review (Opus) 2026-12-25: three blockers, seven mediums, folded in ("Corrections after the adversarial plan review") and the task sections rewritten; scoped re-review (Opus) the same day: no blocker, three contradictions and four mediums, folded into the texts of Tasks 2, 3a, 3b and 4 and listed under "Corrections after the scoped re-review".** **Built 2026-12-25, task by task (1, 2, 3a, 3b, 4), each with its adversarial review and fix rounds; the plan is complete and was handed off to the operator as commit-ready the same day.** Each task's Status note below holds what its build and review found.

All paths are relative to `/var/www/demo_stuff/universe/worlds/`. Line numbers are for the working tree at commit `8e2c7bb`; the builder confirms each and finds places by name.

## New files

None. New tests go into the existing suites named in each task.

## Global constraints (bind every task)

- No database access: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers.
- The builder runs no test and does not start the app; the orchestrator runs the suites one file at a time under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 300 node --test tests/<file>`.
- Git is read-only. Every file change goes through Edit or Write. No file is deleted. No dependency is added.
- Code laws: one declaration per file; tag-only docblocks (`@param`, `@returns`, `@throws`, `[optional]`); braces always; no single-letter or `_` names; no magic strings or numbers outside frozen settings (tests included); no private method with one caller; no single-use wrapper; no default on a parameter every caller passes; no unused symbol; no verbatim repeat inside a class or across classes (compare each new test with its sibling tests and suites for shared set-up, assertion blocks and constants, and share them); no swallowed errors; unknown option keys rejected with `TypeError`.
- Every prompt and screen text below is used exactly as written here (the backticks around tags are markdown and are left out, as the existing prompt lines are written). A builder who finds a text that cannot work as written stops and reports; it does not reword.
- Nothing already stored changes meaning: a row written before this change reads exactly as it did. The schema step only adds nullable fields.
- Tests use real builders and real engine paths, with explicit Ensemble fixtures (neither feature exists in Solo), and cover delete-last-turn, whole-turn regenerate and single-beat regenerate wherever a task stores something.
- `universe/worlds2/` is never read or changed.

## Names fixed by this plan

| Thing | Name |
|-------|------|
| Schema step | 29 |
| Stored yes/no on a line | column `beats.scene_line` (nullable integer, 1 or NULL); on the mapped beat `sceneLine` (boolean) |
| Link on a walk-on's entry | column `encounter_npcs.merged_into_character_id` (nullable, references `characters(id)`, set null when the character is deleted); on the mapped entry `mergedIntoCharacterId` |
| Attribute on `<npc_return>` | `here` (only the value `yes` counts) |
| New tag | `<npc_merge handle="..." into="..."/>` |
| Roster result lists | `describedCastIds` (exists: there all along AND addressed), `writtenCastIds` (new: there all along, not addressed) |
| Stored with the turn's plan | `writtenCastIds`; `mergedWalkOns`: an array of `{ handle, characterId, witnessBeatIds }` |
| Rejection reasons | `merge_unknown_walk_on`, `merge_cast_unavailable` (both among the reasons that allow the Director a second answer) |

A merged walk-on's entry has presence `departed`, its `left_turn_seq` set to the merging turn, and `mergedIntoCharacterId` set.

## Exact texts

### W1. The mark on a line of THIS turn written for a cast member who was not in the scene (the Director's CURRENT TURN INPUT; a new setting beside today's away suffix, which stays for RECENT TURNS)

> ` (not in the scene before this line)`

### W2. Director, Ensemble rule 1: its last sentence (today: `Talking ABOUT an absent character NEVER makes them present or remote, and a line marked "(away, not in the scene)" describes an absent character elsewhere—NEVER bring them in or emit <direction> for them.`) is replaced by

> Talking ABOUT an absent character NEVER makes them present or remote. A line marked "(away, not in the scene)" in RECENT TURNS was a cut-away elsewhere. A line marked "(not in the scene before this line)" in CURRENT TURN INPUT was written by the player for a Cast member who was not here: decide from the line and from the player's narration where it happens. If it happens in this scene (they act on, answer, are seen by, or walk up to someone or something here), they ARE here—emit `<npc_return handle="{slug}" here="yes"/>`, and give them a `<direction>` only for what comes after the line the player wrote for them, never to redo it. If it happens elsewhere, if the player's narration places it elsewhere ("Elsewhere…", "Meanwhile, at…"), or if it is not clear, it is a cut-away—NEVER bring them in or emit `<direction>` for them; a cut-away is not a scene change and does not move the player character: the scene stays where it is.

In the same rule the parenthesis `(only on explicit arrival, scene transition, player/OOC cue, accepted encounter, or a described match under the Described cast rule)` becomes `(only on explicit arrival, scene transition, player/OOC cue, accepted encounter, a described match under the Described cast rule, or a player-written line that happens here)`.

### W3. Director format line for `<npc_return>` (replaces today's)

> `<npc_return handle="{slug-or-handle}" seen="{only for an absent Cast member the player described: the player's exact describing words}" here="{yes, only for an absent Cast member the player wrote a line for this turn, when that line happens in this scene}" role="{optional}" demeanor="{optional}" status="{optional}" manner="{optional}" wants="{optional}" limit="{optional}"/>`

### W4. Gate correction: the sentence that exists for described cast (`The one exception to the listed handles: ...`) is REPLACED by the sentence below, and it is pushed when a rejected roster action is an unprompted cast arrival OR a direction to an absent cast member

> Exceptions to the listed handles: an absent Cast member the player described as there in the scene comes in with the player's exact describing words in seen="..." on `<npc_return>`; an absent Cast member the player wrote a line for this turn, when that line happens here, comes in with here="yes" on `<npc_return>`. If neither fits, use `<npc_add>` for a walk-on.

### W5. Composer preview, the mark on a line written for a cast member who is not in the scene (replaces ` (away)`)

> ` (not in scene)`

### W6. Director format line for the merge (Ensemble only; placed after the `<npc_return>` line)

> `<npc_merge handle="{walk-on handle}" into="{Cast slug}"/>`

### W7. Director, Ensemble: the merge rule (a new numbered rule directly after the Described cast rule; later rules renumber)

> Merged walk-ons: when a walk-on in the scene is clearly one specific Cast member who is not in the scene (the walk-on's looks fit exactly one Cast member listed with looks:, or the player's line or narration says who they are), merge them—emit `<npc_merge handle="{handle}" into="{slug}"/>` in place of `<npc_return>` for that Cast member, and from this turn on direct the Cast member, not the walk-on. NEVER merge on a guess, NEVER into a Cast member who is already Present or Remote, and NEVER `<npc_add>` that walk-on again.

In the Described cast rule (rule 5, built by the turn brief) the words `describes a person who is there in the scene now (not one only asked about, remembered, or pictured)` become `describes a person who is there in the scene now (not one only asked about, remembered, or pictured, and not someone who is already a walk-on in <scene_roster>: for them see Merged walk-ons)`.

### W8. Director, Ensemble repair line: `<npc_merge>` is added to its list of tags directly after `<npc_return>`. The Solo repair line is not changed.

### W9. Gate correction, one sentence when a rejected roster action is a refused merge

> A merge needs a walk-on now in the scene and a non-player Cast member who is neither Present nor Remote.

### W10. The cast member's own request, one line of her stage note on every turn while a walk-on's entry is merged into her (placed directly before the `Reacting to:` line; `{labels}` is, for each such entry, its name, or its handle when it has no name, joined by ` / `)

> Earlier names: this story first called you {labels}; what was said and done under that name was you.

### W11. Timeline notice for a merge (in place of "left" for the walk-on and "arrived" for the cast member; `{label}` is the walk-on's name, or her handle when she has none)

> {label} is {cast name}

### W12. Inspector, walk-on list: the state shown for a merged entry (in place of its presence label; no control to bring her back)

> Merged into {cast name}

### W13. Director cast list, a cast member who has a walk-on's entry merged into her (appended to her line directly after `presence: ...`, before `| looks:` and `| summary:`; `{labels}` as in W10)

> ` | earlier called: {labels}`

### W14. Narrator stage note, one line for each Present or Remote cast member who has a walk-on's entry merged into her (placed directly before the `Intent:` line, or where it would stand; `{labels}` as in W10)

> Earlier names: {labels} was {cast name} all along, a named cast member; never voice them.

## Behaviour fixed by this plan (beyond the design's wording)

1. `here` counts only with the value `yes` (trimmed, any letter case), only on `<npc_return>`, only for a non-player cast member who was absent before the turn and for whom the player wrote at least one line in this turn. Otherwise the attribute is ignored and the arrival is judged as today.
2. `writtenCastIds` members: there all along (given this turn's lines, witnesses of the player's turn, no arrival line, not counted for the scene gate's arrival signal, not shown as arrived) and NOT added to the addressed cast.
3. The lines the player wrote this turn for a member of `writtenCastIds` are stored with `sceneLine` true and with the scene's witnesses; they are among this turn's lines for the Narrator and the cast who answer. Lines written for a cast member who was NOT admitted stay cut-aways exactly as today.
4. `isAwayStoredBeat` is today's test AND `sceneLine` not true. The mark W1 on this turn's input comes from today's presence test alone, never from `sceneLine`, so a regenerate asks the Director again.
5. In a flashback turn nothing here applies (today's auto-join stands); `here` and `<npc_merge>` are ignored there.
6. A merge is applied after returns and before directions. A return of the same cast member in the same answer is dropped in favour of the merge. From then on the walk-on's handle resolves to the cast member wherever the roster resolves a handle (a direction, a later `npc_return`, `npc_update`, `npc_leave`), so the Director's old habit of using the handle does no harm; the handle stays taken.
7. The merged cast member is in `writtenCastIds`' sense "there all along" for the merging turn, and IS counted as addressed when the Director directed the walk-on or her in that answer.
8. `witnessBeatIds`: every stored line of a turn, from the player's turn of the exchange that introduced the walk-on (the user turn directly before `introduced_turn_seq` when there is one; otherwise `introduced_turn_seq` itself) up to the turn before the merging turn, that is not a cut-away, is not in a flashback turn, and does not already list the cast member as a witness. She is added to each inside the merging turn's commit, and her brain's reading mark is moved back to before the earliest of those turns.
9. Undo: deleting the merging turn (pair or assistant turn), regenerating it (before the Director is asked again), and the reset to turn one each take her out of exactly the recorded `witnessBeatIds`; the walk-on's entry returns through the walk-on snapshot that already exists.
10. A merged entry is not offered to the Director among Present, Remote or Departed walk-ons, is not a candidate when the player writes `@Name:`, and cannot be returned, updated or made to leave as a walk-on.

## Corrections after the adversarial plan review (2026-12-25)

The review found three blockers and seven mediums. The texts W2, W4, W7 and W10 above already carry its wording changes, W13 and W14 are new, and the task sections below were rewritten to match this list; where anything still differs, this list wins.

1. **`<npc_add>` must not re-create a merged walk-on.** A merged entry's handle and name are put into the roster's cast-collision maps, pointing at the cast member's slug. An `<npc_add>` of that handle or name, in the merging answer or on any later turn, is refused as `cast_collision_add` (which already allows a second answer) and never becomes `hearth-woman-2`.
2. **The merging turn (ruling 1) has a step.** After the turn's final roster and before the scene context is built, the in-memory turns from which the merged cast member's history is made are mapped so that she is a witness of the lines behaviour 8 names; the same mapped turns serve the budget build and the real call. Which lines those are is decided ONCE, by one pure helper in the engine; the engine hands the resulting line ids to the store's commit, which writes them and never works them out again.
3. **Only presence active; the bound of ruling 4.** No step or test speaks of merging a remote walk-on. The witnessed lines begin with the player's turn of the exchange that introduced the walk-on.
4. **`here` wins over `seen`.** A cast member admitted on `here` is not put in the described list, also when her tag carries a `seen` that matches: she must not be made to answer her own written line.
5. **The Director and the Narrator learn of a merge** (W13, W14), as the approved design's 5.2.1 says. The merged ENTRY stays out of every walk-on list; the cast member's line carries what she was called.
6. **Undo reaches the brain.** The turn numbers whose lines lose her as a witness are reported as changed turns for her (not removed), on delete and on regenerate, so summaries made from them are marked stale.
7. **Task 3 is two tasks.** 3a: the store (a merged entry at commit, `mergedWalkOns` with the line ids handed in, the added witnesses, the reading mark, undo on delete, on regenerate and in the reset, the report of correction 6), with no caller yet. 3b: the Director (W6 to W9 and W7's change to rule 5), the roster (the merge, correction 1, the rejections, the correction text) and the engine (applying it, correction 2, the in-memory undo on regenerate).
8. **Accepted with the design's 5.3:** the world-state roster still lists a merged entry among departed walk-ons (`src/scribe/WorldStateRoster.mjs:237-241`).
9. **W4 is pushed on a refused arrival and on a refused direction to an absent cast member.**
10. **On regenerate the in-memory undo covers every list of turns the run reads** (`priorTurns` and `remainingTurns`).
11. Accepted as they are: a walk-on added by hand is taken as introduced in the last exchange before she existed; deleting a merged entry in the Inspector frees its handle; the list of line ids stored with a merge has no bound.

## Corrections after the scoped re-review (2026-12-25)

No blocker. Each item below is already written into the task text it names; the list is the record.

1. Behaviour 8 said "from `introduced_turn_seq`"; it now gives the bound of ruling 4, as Task 3b's helper does.
2. A merged entry never resolves as a walk-on, also when its cast member is archived and has no roster entry: the tag is refused as `unknown_handle` (Task 3b, `resolve`).
3. The Inspector hides a merged entry's controls on the link alone, whether or not the cast member's name can be shown (Task 4).
4. Collision maps: the merged entry's handle always; its name only when no unmerged entry shares it; an add whose handle matches an unmerged entry is not tested against merged names (Task 3b). A later stranger with a merged walk-on's unshared name is refused: accepted.
5. The commit of a merge also reports the turns whose lines gained her as changed for her, not removed, so a fresh summary cannot keep her from reading them (Task 3a).
6. Task 3b lists the four engine tests whose rule-number constants move again.
7. `#storeAssistantTurn` validates the merge entries itself, from the plan it stores (Task 3a).
8. Task 2 pins W2 and W3 by their whole text.
9. Tests to add in Task 3b beyond its list: a regenerate that reads `remainingTurns` (correction 10 of the first list) and two merges in one answer.

## Rulings on the points the task draft left open (the assistant, 2026-12-25; they bind the tasks, and where a task step says otherwise the ruling wins)

The numbers are those of "Where the code forced a choice" at the end of this plan.

1. **The merging turn itself.** When the Director directs the merged cast member in the same answer, her request for that turn is built as if she were already a witness of the lines behaviour 8 names (in memory; the stored witnesses are still written at commit). She must not answer blind on the turn she is merged.
2. **Regenerate.** Met in memory, as drafted: the Director is shown the walk-ons from the turn's snapshot and decides afresh; at commit the old turn's recorded witnesses are taken out before the new answer's merge, if any, is applied.
3. **Editing a merged entry through the API** stays possible; the screens offer no control for it. No store refusal.
4. **The introducing pair.** The lines of behaviour 8 start with the player's turn of the pair that introduced the walk-on (the user turn directly before `introduced_turn_seq` when it belongs to the same exchange), not with the assistant turn.
5. A line admitted as a scene line is still not read by the scene gate or by the matching of addressed names. Accepted.
6. **Only a walk-on who is physically in the scene (presence active) can be merged.** A remote or departed walk-on is refused with `merge_unknown_walk_on`.
7. W12 stands where the controls of a past entry stood. Accepted.
8. A merged entry is left out of the walk-on lists (behaviour 10); who she was is shown on the cast member's own line to the Director (W13) and in a line to the Narrator (W14), as correction 5 says.
9. W3 is shared with Solo, and W2, W6 and W7 reach flashback prompts where the tags are ignored. Accepted.
10. Only lines gain the witness; the turn-level witness list is not changed unless the plan review shows a reader that needs it. W10 is not sent in a flashback.
11. The real player messages and Director answers of the hearth scene are at `sdd-snapshots/turn-brief/echoes-17-director-replies.txt` and `sdd-snapshots/written-lines-merge/echoes-18-23-player-lines.txt`; the builders of Tasks 2 and 3 are handed both as the shape for fixtures.

Points A to E, left open by the rewrite of the task sections (listed at the end of this plan), all accepted as they are:

- A. Undoing a merge does not put her brain's reading mark back where it was; it stays moved back, so her next round reads a few turns again. "The stored state from before the merge" in the tests leaves that mark out.
- B. On the merging turn she is shown the earlier lines of the current scene only, which is all a cast member's request ever holds.
- C. A summary marked stale by the undo is still sent to her until a round renews it, as stale summaries are today.
- D. A remote tag for the merge target in the same answer is judged as usual and then overridden by the merge.
- E. The sentence W4 is not pushed for a direction to a cast member who left in the same answer.

## Task 1 - Schema step 29 and the two stored fields

**Status (2026-12-25):** built (Sonnet), uncommitted on `8e2c7bb`. Audit 0 hits. Runs and review: see the findings ledger, `GF-52`. Two things its builder found by reading, which bind later tasks:
- **For Task 2:** the regenerate path's beat updates (`src/engine/TurnEngine.mjs` near `:6823`) carry no `sceneLine`, and the store's witness update now writes the mark from the update (absent clears it). Task 2 must pass `sceneLine` on every beat update it sends, or a regenerate clears the mark.
- **For Task 3b:** `src/engine/EncounterNpcRoster.mjs:887-909` rebuilds each walk-on row field by field and does not carry `mergedIntoCharacterId`; once a merge sets it, the next turn's rebuild would drop it. Task 3b must carry the field there.

Review (Opus): nothing of Medium or higher; the upgrade, every beat writer and reader, every walk-on path and the away test held. One code-law hit (a missing `@throws` on `#replaceEncounterNpcsInTx`) and one reuse point in the tests (older tests of the suite write out the set-up the new helper `createSceneCast` holds) are Step 0 of Task 2. Two things it found for Task 3a:
- **A stored walk-on snapshot keeps the link as an id.** A later turn's snapshot (and a flashback's set-aside walk-ons) holds `mergedIntoCharacterId`; were that character deleted, restoring the snapshot would fail on the foreign key. Not reachable as far as read: a character cannot be deleted while she is a witness (`SqliteStore.mjs:4497`), she is a witness of the merging turn, and every snapshot that holds the link belongs to a turn or flashback after it. No guard is added on a case nobody has produced; Task 3a's reviewer attacks it (its list already holds "delete the member, then the turn") and a guard follows only from a path that reaches it.
- **The link is only checked by the foreign key.** Task 3a's `#setBeatWitnessInTx` refuses a character of another campaign; it does so also when the list of lines is empty.
**Task 1 complete; uncommitted.**

No behaviour changes: nothing sets either field.

**Files**
- Modify: `src/store/schema.sql`, `src/store/SchemaUpgrades.mjs`, `src/store/SqliteStore.mjs`, `src/engine/PlayerMessageReader.mjs`
- Test: `tests/store.test.mjs`, `tests/engine.test.mjs`, and the schema pins below

**Interfaces**
- Produces: mapped beat `sceneLine: boolean`; mapped walk-on `mergedIntoCharacterId: string | null`; `SqliteStore#validateSceneLine(value, fieldName)` returns a boolean (`undefined` is `false`, any other non-boolean throws `TypeError`); beat inputs and `userTurnUpdate.beatUpdates` entries take an optional `sceneLine`.

**Facts the order rests on**
- `schema.sql` only creates missing tables, so the columns go there and in the step.
- Every list reaching `#replaceEncounterNpcsInTx` is validated except `startFlashback`'s (`SqliteStore.mjs:6834-6857`); `node:sqlite` cannot bind `undefined`.
- Suspended flashback walk-ons pass the same validator (`:10172`).

**Steps**
- [ ] `schema.sql`: `beats` (`:136`) gains `scene_line INTEGER CHECK (scene_line IS NULL OR scene_line = 1)`; `encounter_npcs` (`:353`) gains `merged_into_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL`.
- [ ] `SchemaUpgrades`: `Latest = 29`; step `{ version: 29 }` in the form of step 28 (`:2345`), each `ALTER TABLE` guarded by `hasTable` and `!hasColumn`; table names, column names and SQL in `Settings`.
- [ ] `SqliteStore`: add `#validateSceneLine`; call it for `userBeat` in `commitTurnPair`, in `#validateTurnBeat` (returns `sceneLine`) and for each beat update in `commitAssistantTurn`; add `sceneLine` to `Settings.BeatWitnessUpdateKeys` (`:205`) and its field name to `UserTurnUpdateMessages`.
- [ ] Move `BeatSegment.InsertBeatSql` to `Settings.InsertBeatSql`, add `scene_line`, and use it in `commitTurnPair` (`:5193`), `#storeAssistantTurn` (`:5883`) and `replaceAssistantBeatSegment`; bind `sceneLine ? Settings.One : null`. `importTurns` and the wizard's inserts stay as they are (NULL).
- [ ] The witness update in `commitAssistantTurn` (`:5422`) also sets `scene_line`.
- [ ] `#loadBeatsForTurnIds` (`:10326`): `sceneLine: row.scene_line === 1` (frozen constant).
- [ ] `#validateEncounterNpcRows`: absent or `null` gives `mergedIntoCharacterId: null`, otherwise a non-empty string. `#replaceEncounterNpcsInTx` writes it; `#mapEncounterNpc` reads it; `startFlashback`'s rows carry `null`. `#insertEncounterNpcRow` and `updateEncounterNpc` are unchanged (the update leaves the column).
- [ ] `PlayerMessageReader.isAwayStoredBeat`: false when `beat.sceneLine === true`.

**Tests**
(a) Change, 28 to 29:
- `store.test.mjs`: "a fresh database starts at the latest version" (`LatestVersion`, `Steps`); the latest-version constants at `:9351`, `:9474`, `:9927`, `:11212`, `:11549`, `:12999`, `:13309`, `:13650`, `:14094`; `:14095-14096` become 30 and 29; "refuses a database whose schema version is newer than 28" is renamed.
- The one latest-version constant in each of `builder-drafts-store`, `flashback-store`, `library-store`, `relational-knowledge`, `relationship-tree-store`, `scene-images-store`, `solo-store`, `stage5-hooks-lorebook-core`, `story-drive-stage4-core`, `world-defaults`, `world-state-store` (their upgrade or fresh-boot tests).

(b) New:
- `store.test.mjs`, suite `REGEN_USER_TURN_STORE_SUITE` (reuse `buildRegenSceneState`, `addCampaignCharacter`): "stores and maps a line's scene mark": true and absent on first and extra beats; a beat update sets and clears it; `'yes'` throws `TypeError` on each of the three inputs; imported turns read `false`.
- "keeps a walk-on's merged link through snapshot, restore and flashback": set by `replaceEncounterNpcs`; survives `commitTurnPair` with snapshot then `deleteLastTurnPair`, and `startFlashback` then `restoreSuspendedFlashback`; becomes `null` when an unreferenced character is deleted.
- Model `world-defaults` "upgrades a version 27 database and keeps its rows": "upgrades a version 28 database": both columns added, old rows read `false` and `null`, second open is a no-op.
- `engine.test.mjs`, `PlayerMessageReader` tests: "a stored line marked as a scene line is not away".

**Orchestrator runs:** `tests/store.test.mjs`, `tests/engine.test.mjs`, every suite listed under (a), `tests/http.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/flashback-engine.test.mjs`, `tests/campaign-reset.test.mjs`.

**Reviewer attack list**
- Upgraded and fresh databases: same columns in both tables.
- An old walk-on snapshot without the key, restored.
- Single-beat regenerate after the SQL move: ids, order, `sceneLine` of untouched rows.
- A merged id of another campaign or of no character: is the transaction whole.

## Task 2 - The Director decides where a written line happens

**Status (2026-12-25):** built (Sonnet), uncommitted on top of Task 1. Audit 0 hits; suites passing (the findings ledger, `GF-52`, lists them). Adversarial review (Opus): no functional defect, no text difference; three reuse-law hits and one test that passed by accident, removed in fix round 1 (checked on the lines by the assistant; suites passing). **Task 2 complete; uncommitted.** For Task 3b: `writtenCastIds` is produced in `SceneRoster.applyPlan`, stored with the plan by `TurnEngine`, and read back from the stored plan together with `describedCastIds` as one "there all along" set.

**Files**
- Modify: `src/engine/Director.mjs`, `SceneRoster.mjs`, `PlayerMessageReader.mjs`, `SpeakerLabel.mjs`, `TurnEngine.mjs`, `public/components/ComposerBar.mjs`, `SceneChangeSummary.mjs`
- Test: `tests/engine.test.mjs`, `scene-roster.test.mjs`, `flashback-engine.test.mjs`, `beat-regenerate.test.mjs`, `ui.test.mjs`, `scene-change-summary.test.mjs`

**Interfaces**
- Consumes: Task 1 (`beat.sceneLine`).
- `PlayerMessageReader.isAbsentSpeakerBeat(turn, beat)`: today's presence test. `isAwayStoredBeat` = that AND `beat.sceneLine !== true`. `Settings.NotInSceneDirectorSuffix` (W1).
- `SpeakerLabel.line(beat, turnRole, isAway)`: same signature, appends W1. `AwayDirectorSuffix` stays for `HistoryWindow`.
- `SceneRoster.assertCastIds(value, errorMessage)` (`TypeError` unless an array of non-empty strings): used by `applyPlan` for `addressedCastIds` and `writtenForCastIds`, and by `Director.planTurn`.
- New options: `writtenForCastIds = []` on `applyPlan` and `Director.planTurn`; `inFlashback = false` on `applyPlan` (boolean, else `TypeError`; the Director passes `flashbackFrame !== null`).
- Produces: `npcReturns` entries carry `here` when non-empty. The roster result and stored plan gain `writtenCastIds`.

**Facts the order rests on**
- A cast member admitted on a description is added to the addressed cast (`SceneRoster.mjs:1839`), so `here` must keep her out of the described list.
- `formatGateCorrection` (`SceneRoster.mjs:2069`) gets the roster from before the turn and rejections carrying `reason` and `target`.
- Ruling 11's two files are the fixture shape.

**Every place away beats are filtered, labelled or given witnesses**

| Place | What it does after this task |
|---|---|
| `TurnEngine.mjs:5418` (stored turn replayed) | `isAway` comes from `isAbsentSpeakerBeat` |
| `TurnEngine.mjs:5442`, `:5517` (Director's current input) | marked W1 |
| `TurnEngine.mjs:5773-5779` (`addressedPlayerText`, gate and addressed text) | unchanged: every written-for line stays out |
| `TurnEngine.mjs:6223-6226`, `:6234-6236` (witnesses) | cut-away = absent and not in `writtenCastIds` |
| `TurnEngine.mjs:6227-6229`, `:6256-6258` (this turn's lines for Narrator and minds) | same test |
| `TurnEngine.mjs:1043`, `:4024`, `:4145`; `HistoryWindow.mjs:185`, `:189`; `Director.mjs:1072`, `:1294`, `:1589`; `SceneImageService.mjs:634`; `ScribeIntakeAdapter.mjs:170`, `:393`; `ScribeOperationFilter.mjs:420`; `ScribeWorldStateBridge.mjs:221`; `MuseService.mjs:1264`; `ScribeService.mjs:686` | no edit: they follow `isAwayStoredBeat` |
| `Director.mjs:2176` (fallback that strips marked lines) | strips on W1 |

Consumers of `describedCastIds`, each to also read `writtenCastIds`: `TurnEngine.mjs:1060`, `:3255` (lost Director, empty), `:3408` (`#hasCastArrival`, so evaluation and clamp), `:6124`, `:6206`, `:6267`; `SceneChangeSummary.mjs:246`. The addressed loop (`SceneRoster.mjs:1810`) does not.

**Steps**
- [ ] `PlayerMessageReader`, `SpeakerLabel`, `assertCastIds`: as under Interfaces.
- [ ] `Director`: `#AttrNames.Here: 'here'`; `#parseNpcDeltaTags` reads it; rule 1 (`:1360`) takes W2's sentence and parenthesis; `NpcFormatLines` return line becomes W3 (`:193`); the fallback marker is W1's; `planTurn` passes both options to `applyPlan` (`:2238`).
- [ ] `SceneRoster.applyPlan`, return loop (`:1382-1430`): `isWrittenHere` is true when not `inFlashback`, the member is a non-player absent before the turn, `here` is a string equal to `yes` after trim and lower-case (`Settings.HereYes`), and the id is in `writtenForCastIds`. `#isCastArrivalAllowed`'s third parameter becomes `isGrounded` (described or written here); the remote caller still passes `false`. A written-here member is collected and is NOT added to the described list, also when `seen` matches (correction 4). `writtenCastIds` is the collected ids that end in `nextPresentIds` (a later `npc_remote` in the same answer removes her: no call by written line).
- [ ] `formatGateCorrection`: `GateCorrection.DescribedCastException` is replaced by `GateCorrection.CastArrivalException` (W4), pushed once when an actionable rejection is `UnpromptedCastArrival`, or is `AbsentDirection` whose target is the key of a cast entry in `preRoster.absentEntries` (correction 9).
- [ ] `TurnEngine`: compute `writtenForCastIds` once (frozen, unique): new turn, `characterId` of `parsedBeats` of kind `Absent`; stored turn, of `regenBeatEntries` with `isAway`; standalone, empty. Pass it in `baseDirectorOptions` (`:5804`), `baseEvalOptions` into `#evaluateDirectorAttempt` (`applyPlan` `:3268`) and the clamp (`:6005`), with `inFlashback` at both `applyPlan` sites.
- [ ] After the final roster, one set of `writtenCastIds` drives the table: new beats get `sceneLine` true when kind `Absent` and in the set; stored-turn beat updates get `sceneLine` = `isAway` and in the set; the set joins `userWitnessSet`; a changed `sceneLine` also sets `userSceneOrWitnessesChanged` (`:6247-6254`).
- [ ] `#computeArrivingNonPlayerSet`: rename `describedCastSet` to `thereAllAlongSet`; both callers pass the union (`:1060` reads both lists from the stored plan).
- [ ] `ComposerBar.#Label.AwaySuffix` becomes W5. `SceneChangeSummary`: `#Keys.WrittenCastIds`; the there-all-along set is the union.

**Tests**
(a) Change:
- `engine.test.mjs`: "executes the spec five-line example end-to-end ...", "regenerates a multi-beat turn with an absent beat ...", "completes an all-absent-beat turn cleanly ..." (current-input lines take W1; history labels keep the old mark); "line joins the label, the away suffix ..." (W1's setting); "prevents standalone multi-line away/prefix false addressing ..." (its input takes W1).
- `scene-roster.test.mjs` "says how to admit her in the correction": uses `CastArrivalException`; it also ends the correction for a refused direction to an absent cast member, and is absent for a refused direction to a departed walk-on.
- `ui.test.mjs` "omits legacy narration UI, runs manual Preview toggle ..." and "previews multi-beat @ lines ...": `AwayViola` takes W5.
- `flashback-engine.test.mjs`, the `@Name` auto-join and regenerate tests: W1 is absent from the prompts too.
- `engine.test.mjs`, the test that checks the Ensemble Director's rules by their full text ("emits Ensemble state-and-intent rules, ..."): one assertion that rule 1 ends with W2's sentence and holds W2's parenthesis, and one that the `<npc_return>` format line is W3, each by the whole text (no test fails today if either is missing).

(b) New:
- `scene-roster.test.mjs`, `applyDescribedPlan` (`:311`) extended with the two options: "admits an absent cast member whose line happens here": ` YES ` admits; `here` with a matching `seen` gives `writtenCastIds` only, no `describedCastIds` and no responder; no `here`, `here="no"`, not written for, player, present, `inFlashback`, later `npc_remote` give no `writtenCastIds`; two written for, one admitted; no responder unless directed; bad option types throw.
- `engine.test.mjs`, reusing `describedReply` and `writerEntries` (moved out of "brings in a described cast member through runTurn"): "a written line that happens here is a line of the scene" (W1 in the Director input; `sceneLine` and scene witnesses; Narrator and mind requests hold it; no arrival line); "a written line elsewhere stays a cut-away"; "regenerate decides again" (both directions, W1 both times); "delete takes the line with the turn".
- `beat-regenerate.test.mjs` (`createEnsembleStoreFixture`, `seedMultiBeatLatestTurn`): "keeps a written line in the scene when one beat is written again".
- `scene-change-summary.test.mjs`: the `buildArrivalTurn` described cases, run for `writtenCastIds`.

**Orchestrator runs:** `engine`, `scene-roster`, `solo-engine`, `rp22-hygiene`, `beat-regenerate`, `flashback-engine`, `http`, `ui`, `scene-change-summary`, `book-pass`, `scribe`, `scene-image-service`, `muse`.

**Reviewer attack list**
- `here="yes"` in a flashback, or for a member named only in an unmarked line.
- A turn stored before this change: history, Scribe and scene images identical.
- A replan or clamp that drops her after the first attempt admitted her.
- A scene change in the same turn, with and without `here`.
- A written line that is only a `((thought))`.
- Regenerate where only `sceneLine` flips.
- `here` on a member who also leaves.

## Task 3a - The merge in the store

**Status (2026-12-25):** built (Sonnet). Its store code is in commit `c727486` (swept in while it was being built, before check and review); its tests are partly uncommitted. Audit 0 hits on its lines; suites passing (the findings ledger, `GF-52`, lists them). Adversarial review (Opus): three findings of Medium, all true on the lines. Fix round 1 running: (1) in the reset the undo runs before `removePlayMadeRows`, which clears the review flags the undo's report can set on kept relationship rows; (2) `finishBrainRoundCharacter` leaves a reading mark alone that was moved back below the round's `from_seq` while the round ran, so a merge committed during a running round still gets read; (3) two single-use test wrappers inline, one repeated string test as one private method. Not fixed here, recorded as `GF-53`: a pair stored without a walk-on snapshot (imported turns, the wizard's opening pair) does not give walk-ons back when its reply is deleted or regenerated, so a merge made on a regenerate of such a pair is only half undone. Fix round 1 built; one existing store test opened a round from a made-up starting point above her mark and was put right (fix round 1b); scoped re-review (Opus): nothing of Medium or higher. **Task 3a complete; fix rounds and tests uncommitted.** For Task 3b, from the builder: the report of changed turns is made inside `#setBeatWitnessInTx`; `witnessBeatIds` must never hold a line that already lists her (the undo removes her from every listed line); the merged row in `nextEncounterNpcs` is the whole row with presence departed, `active` false, `leftTurnSeq` the merging turn and `mergedIntoCharacterId`.

No caller yet: nothing hands the store `mergedWalkOns` until Task 3b.

**Files**
- Modify: `src/store/SqliteStore.mjs`
- Test: `tests/store.test.mjs`, `tests/campaign-reset.test.mjs`

**Interfaces**
- Consumes: Task 1 (`mergedIntoCharacterId` on walk-on rows); `reportChangedTurns(campaignId, { turns, removed })` (`:3743`).
- Consumes on every assistant commit: `assistantTurn.directorPlan.mergedWalkOns`, optional array of `{ handle, characterId, witnessBeatIds }`. The walk-on's merged entry arrives in `nextEncounterNpcs` (presence departed, `leftTurnSeq` the merging turn, `mergedIntoCharacterId`).
- Produces: `SqliteStore#validateMergedWalkOns(directorPlan)` returns a frozen array, empty when the plan is null or has no such key. Not an array: `TypeError`; an entry that is not a plain object or has a key outside `Settings.MergedWalkOnKeys`: `TypeError`; `handle` and `characterId` non-empty strings; `witnessBeatIds` an array of non-empty strings.
- `#setBeatWitnessInTx(campaignId, characterId, beatIds, isWitness)` returns the changed turns' seqs. It adds (never twice) or removes the id. A beat of another campaign or a character of another campaign: `RangeError` (the character is checked also when `beatIds` is empty). A missing beat: `RangeError` when adding, skipped when removing.
- `#rewindBrainReadsInTx(campaignId, turnSeq, characterIds)`: the SQL of `:5434`, moved to `Settings`.
- `#undoMergedWalkOnsInTx(campaignId, assistantRow)`.

**Facts the order rests on**
- All four commit methods write the assistant turn through `#storeAssistantTurn` (`:5842`); importers hand it a null plan or bypass it.
- `#runTransaction` (`:9690`) nests, so the undo can call `reportChangedTurns`.
- The reset deletes brain reads, summaries and rounds (`:1090-1093`).
- The store never works out which lines gain the witness (correction 2).

**Paths**

| Path | Action |
|---|---|
| `#storeAssistantTurn` | add the witnesses; rewind the reading mark |
| `commitAssistantTurn` (`:5434`) | uses the rewind method |
| `deleteLastAssistantTurn` (`:6349`, caller `TurnEngine.mjs:847`), `deleteLastTurnPair` (`:6435`) | undo before the `DELETE` |
| `replaceStandaloneAssistantTurn` (`:5635`) | undo before the old row is deleted |
| `resetCampaignToTurnOne`, removed assistant rows (`:6593`) | undo before `DeleteRemovedTurns` |
| `replaceAssistantBeatSegment` | nothing: the merge stands |

**Steps**
- [ ] `Settings`: `MergedWalkOnKeys`, the beat select and update SQL, the rewind SQL, messages.
- [ ] `#validateMergedWalkOns`: called by `#storeAssistantTurn` ITSELF on `validated.directorPlan` (never carried on `validated`: `commitFlashbackExit` near `:7086` and the two wizard calls near `:9323` and `:9385` build `validated` by hand, with or without a plan), and by the undo on the parsed `director_plan_json`.
- [ ] `#storeAssistantTurn`: for each entry call `#setBeatWitnessInTx` (adding), then `#rewindBrainReadsInTx` to before the earliest changed turn, then `reportChangedTurns` for the turn numbers whose lines gained her, with `{ seq, witnessIds: [characterId] }` and `removed: false` (a fresh summary that already spans those turns would otherwise keep her from ever reading the lines she gained: `BrainRoundService.mjs:464-468`). The plan is stored as handed in.
- [ ] `#undoMergedWalkOnsInTx`: for each entry remove the witness from exactly the listed ids; when seqs changed, call `reportChangedTurns` with `{ seq, witnessIds: [characterId] }` for each and `removed: false` (correction 6).
- [ ] Call the undo from the paths in the table. The walk-on's entry and the scene return through the existing snapshots.

**Tests**
(a) No existing test changes.
(b) New, `store.test.mjs`, suite `REGEN_USER_TURN_STORE_SUITE` (reuse `buildRegenSceneState`, `addCampaignCharacter`, `seedBrainReadSeqs`, `commitTurnPair`), over several committed exchanges and then a merging commit with `directorPlan.mergedWalkOns` and a merged `nextEncounterNpcs` row. One shared helper reads the stored state compared below (beat witness lists, walk-on rows without `updatedAt`, scene state):
- "a merging commit writes the entry and adds the witness to exactly the handed lines": entry fields; unlisted beats and turn witness lists unchanged; her read mark rewound, others' not; through `commitTurnPair` and `commitAssistantTurn`.
- "undoing a merge leaves the stored state from before it": once each for `deleteLastTurnPair`, `deleteLastAssistantTurn` followed by a same-answer and by a different-answer commit, and `replaceStandaloneAssistantTurn`.
- "a brain summary made after the merge is marked stale by the undo": `saveBrainSummary(null, ...)` over a listed turn's seq; after each delete `loadBrainSummaries` shows `stale` true; another character's summary stays fresh.
- "rejects a bad merge list": each shape error, another campaign's beat and character; nothing written.
- `campaign-reset.test.mjs` (`createFenCampaign`, `commitExchange`): "a reset takes a merged witness off the kept opening": the stored state equals the one before the merge.

**Orchestrator runs:** `store`, `campaign-reset`, `brain`, `beat-regenerate`, `flashback-http`, `http`.

**Reviewer attack list**
- Two entries for one member; a failed commit: is the transaction whole.
- Delete the merged entry in the Inspector, or the member, then the turn.
- Delete after `regenerateBeat` of the merging turn.

## Task 3b - The merge in the Director, the roster and the engine

**Status (2026-12-25):** built (Sonnet). Audit 0 hits; suites passing (the findings ledger, `GF-52`, lists them). One existing engine test failed after the build and was traced by measurement, not to the merge logic but to prompt size: the Ensemble Director's system prompt is 674 characters longer (22,181 now), and the fallback model of 13,000 tokens that test sets up could no longer fit its format-repair request (208 tokens over; 25 under before). The test's `SmallDirectorFallbackContext` is 14000 now. Fact for play: a fallback Director model with a context under about 13,200 tokens can no longer have a malformed answer repaired. Fix round 0 (that constant; `TypeError` on unknown options of `mergedWitnessBeatIds` through a helper shared with the reset's check) built and checked. Adversarial review (Opus): nothing of Medium or higher, no text difference; four code-law hits and two lows removed in fix round 1 (one retiring helper in `SceneRoster`, one "outside a flashback" predicate in `TurnEngine`, test clean-ups, and the name exemption: an add that names an unmerged walk-on by handle or by name is not tested against merged labels, an add of a merged handle always is). Not fixed, by design 5.3: after a merge the Scribe's extraction over earlier turns can still write rows under the walk-on's name. **Task 3b complete; in commit `70bb8c8` except the last part of fix round 1 (`TurnEngine.mjs` and two test files, uncommitted).** For Task 4, from the builder: `EncounterNpcRoster.isMerged`; the walk-on rows are held by the Director as `preRoster.encounterNpcs`, by the Narrator's runner context and by the cast mind's runner as `nextEncounterNpcs`.

**Files**
- Modify: `src/engine/Director.mjs`, `SceneRoster.mjs`, `EncounterNpcRoster.mjs`, `TurnEngine.mjs`
- Test: `tests/engine.test.mjs`, `scene-roster.test.mjs`, `solo-engine.test.mjs`, `rp22-hygiene.test.mjs`

**Interfaces**
- Consumes: Task 2 (`writtenCastIds`, `inFlashback`), Task 3a.
- `EncounterNpcRoster.isMerged(npc)`: true when `mergedIntoCharacterId` is a non-empty string.
- `plan.npcMerges`: frozen `[{ handle, into }]`. `applyPlan` reads it (default empty; not an array, or a non-object entry: `TypeError`) and returns `mergedWalkOns: [{ handle, characterId }]`.
- `SceneRoster.RejectionReason.MergeUnknownWalkOn`, `MergeCastUnavailable`, both in `ReplanReasons`; `Settings.Ops.NpcMerge`; `GateCorrection.RefusedMerge` (W9).
- `static TurnEngine.mergedWitnessBeatIds({ turns, introducedTurnSeq, characterId })`: pure, frozen ids, options checked with `PlainObjectCheck.assert`, `turns` an array, seq a non-negative integer, id a non-empty string (`TypeError`).
- Produces `directorPlan.mergedWalkOns` with `witnessBeatIds`.

**Facts the order rests on**
- `introducedTurnSeq` is the assistant turn's seq (`TurnEngine.mjs:5385-5397`); a walk-on added by hand takes the latest turn's (`SqliteStore.mjs:8674`).
- `timelineTurns` (`TurnEngine.mjs:5638`) holds the non-flashback prior turns; the scene context (`:6278`), Narrator (`:6361`) and mind (`:6574`) read it. A mind's message history covers the current scene; earlier scenes reach it through brain summaries.
- A regenerate deletes the old turn only at commit (`:843-849`).
- Ruling 11's two files are the fixture shape.

**Walk-on handles and lists**

| Place | After this task |
|---|---|
| `SceneRoster.mjs` leave `:1340`, return `:1385`, remote `:1461` (earlier merges); update `:1616`, direction `:1705`, reacting `:1745` (also this answer's) | a merged handle is the cast member |
| `candidateParticipantIds` (`:912-950`) | also resolves each `npcMerges.into` |
| cast-collision maps (`:1524-1545`) | merged handles and names point at the member's slug |
| `EncounterNpcRoster.formatDepartedIndex` (`:1261`), `formatGateCorrection` departed list (`:2105`) | skip merged |
| `leftEncounterNpcs` (`:1914`), the single-beat diff (`TurnEngine.mjs:1324-1340`) | no "left" for a merged walk-on |
| `formatForDirector`, Narrator blocks, `PlayerMessageReader.mjs:145`, `CastNameMatcher.mjs:158`, `findAddressedCastIds`, glossary haystacks | no edit: departed entries are skipped |
| `WorldStateRoster.mjs:237-241` | no edit (correction 8) |

`resolve` (`:596`): a matched walk-on that `isMerged` yields its cast entry when cast is an allowed kind (merged entries stay candidates then, also with walk-ons excluded), counted once. A merged entry NEVER resolves as a walk-on: with only walk-ons allowed, or when the cast member has no roster entry (an archived cast member has none, `:495`), the handle is unknown and the tag is refused as `unknown_handle`. For `preferNonAbsent` a merged entry counts as absent until it is mapped to its cast member.

**Steps**
- [ ] `EncounterNpcRoster`: `isMerged`; the departed-index filter.
- [ ] `Director`: `#TagNames.NpcMerge`, `#AttrNames.Into`; the tag in `RecognisedTags` only; `Settings.NpcMergeFormatLine` (W6, after `...settings.NpcFormatLines` in the Ensemble prompt, `:1439`); `MergedWalkOnsRule` (W7) as rule `6.`, the responder rule becoming `7.` in both variants and `7.`-`12.` becoming `8.`-`13.`; W7's change to rule 5 (`:1364`); W8 in `EnsembleRepairLines` (`:205`); parse into `npcMerges` (Ensemble only), into `rawPlanDelta` and the plan.
- [ ] `SceneRoster.applyPlan`, ignored when `isSolo` or `inFlashback`. Before the leave loop judge each entry against `preRoster`: `handle` must match a walk-on with presence active, not already being merged, else `merge_unknown_walk_on`; `into` must match a non-player cast member neither Present nor Remote, not already targeted, else `merge_cast_unavailable`. An identical repeated pair is skipped.
- [ ] Return loop: skip a return resolving to an accepted target, before the gate.
- [ ] After the remote loop, before the collision maps: the walk-on becomes `departed`, `active` false, `leftTurnSeq` = `turnSeq`, `updatedAt` = `nowIso`, `mergedIntoCharacterId`; the member joins present (and leaves remote) and is collected for `writtenCastIds`.
- [ ] Collision maps: add each merged entry's HANDLE (lower-case and slug forms) after the cast's own labels, and its NAME only when no unmerged walk-on entry of the campaign bears the same name, so `<npc_add>` of her is refused as `cast_collision_add` in this answer and later. The add loop tests the name before the handle (`:1558`): when the add's handle matches an unmerged entry, the merged-label test is skipped, so `<npc_add handle="guard-2" name="Guard">` still updates `guard-2` after another "Guard" was merged. A later stranger given the merged walk-on's exact, unshared name is refused and the Director names them otherwise on its second answer: accepted.
- [ ] Addressed loop: append merged members that are in `seenCastIds`.
- [ ] `formatGateCorrection`: W9 when either merge reason is actionable. `resolve`, `candidateParticipantIds` as above.
- [ ] `TurnEngine.mergedWitnessBeatIds`: the first seq is `introducedTurnSeq - 1` when that turn is a user turn, else `introducedTurnSeq`; from there, over turns without `flashbackId`, the ids of beats that are not `isAwayStoredBeat` and do not list the member.
- [ ] After `finalRosterResult`, before `gatedPlanPayload`: for each merge call the helper once with `timelineTurns` and the walk-on's `introducedTurnSeq` (found by handle in `nextEncounterNpcs`); the payload's `mergedWalkOns` carries the ids.
- [ ] Before `#buildSceneContextBundle`: `witnessedTurns` is `timelineTurns` with each member appended to the `witnessIds` of her listed beats (copies; the originals when there is no merge). Pass it at `:6278`, `:6361`, `:6574`, so budget build and real call see the same turns.
- [ ] Lost-Director result (`:3249`): `mergedWalkOns` empty.
- [ ] `regenerateLastTurn` (`:779-782`): from `assistantTurn.directorPlan.mergedWalkOns` take each member out of the listed beats in copies of both `priorTurns` and `remainingTurns` (correction 10).

**Tests**
(a) Change (Ensemble rule numbers above 5 shift by one; titles that name numbers follow):
- `engine.test.mjs`: "includes place-native walkons allowance, ... preserving rules 13 and 14"; "emits Ensemble state-and-intent rules, ... to 15/18" (now 16/19).
- `solo-engine.test.mjs`: "includes forcedRelation and solo canon rules ..."; "includes player agency boundary and consecutive rule numbering ...".
- `rp22-hygiene.test.mjs`: "includes Ensemble hostile outcome rule ..." and "includes Ensemble Director EpistemicRule, ..." (13 to 14).
- `engine.test.mjs`, four more that pin Ensemble rule numbers through suite constants (the turn brief's Task 4 missed the same four): `SCENE_WANTS_SUITE` `FirstSceneRuleNumber`, `PlayerAgencyNumber`, `PlayerAgencyNumberWithoutScene`, `ForcedNumber` and `DIRECTOR_CLOCK_SUITE.EnsembleRuleNumber` each go up by one, serving "numbers the three scene rules 13 to 15 ..." (its title becomes "14 to 16"), "sends the same request with empty line lists ...", "puts the time rule and the clock format lines in the Ensemble prompt once each" and "sends neither block nor rule text ...". After the edit, search the test files for every other number that names an Ensemble rule above 5.

(b) New, one frozen hearth-scene suite:
- `scene-roster.test.mjs` (`applyDescribedPlan`, `buildBaseRoster`): "merges a walk-on into an absent cast member" (entry fields, lists, no `leftEncounterNpcs`; a return with `here` and a matching `seen` dropped, no rejection, no responder unless directed; `npc_leave` of the walk-on in the same answer); "resolves a merged handle to the cast member" (direction, reacting, update, leave, return, remote); "refuses a bad merge" (Present, Remote, player, two walk-ons into one; a remote and a departed walk-on give `merge_unknown_walk_on`; W9 in the correction); "never adds a merged walk-on again" (`npc_add` of the handle and of the name, in the merging answer and on a roster built from its result: `cast_collision_add`, no second entry); "ignores a merge in Solo and in a flashback".
- `engine.test.mjs`, "picks the merged witness lines": starts at the player's turn of the introducing exchange; cut-away, flashback and already-listed beats and earlier turns excluded; introduced at the latest turn and at 0.
- `engine.test.mjs`, reusing `createScriptedTurnEngine`, `runGarrickTurn`, `describedReply`, `writerEntries`: "merges through runTurn" (rule and format lines, numbering, departed index omits her, stored `witnessBeatIds`, her request on the merging turn and the next holds the earlier same-scene lines, a later `npc_add` refused); "delete, regenerate and reset take the merge back" (regenerate with the same answer records the same ids; with a different one, none; each leaves the pre-merge witness lists and walk-on rows; the regenerate's Director input shows the walk-on).

**Orchestrator runs:** `engine`, `scene-roster`, `solo-engine`, `rp22-hygiene`, `store`, `campaign-reset`, `beat-regenerate`, `flashback-engine`, `brain`, `http`, `story-drive-stage4-engine`, `stage5-hooks-lorebook-engine`.

**Reviewer attack list**
- Merge in a continue or standalone encounter turn; regenerate, then delete.
- Regenerate twice, and a failed one: witnesses never doubled or lost.
- Two merges in one answer; two walk-ons sharing a name, one merged.
- A replan or clamp after the first answer merged.

## Task 4 - The identity lines and the screens

**Status (2026-12-25):** built (Sonnet), uncommitted. Audit 0 hits; suites passing (the findings ledger, `GF-52`, lists them). Beyond the steps below, from the builder: the scene editor's save skips merged ids; `EncountersTab.isMerged` is shared by the three Inspector places; the Narrator's method is `narrate`. Left as they are: the controls on the Active and Remote walk-on cards (a merged entry reaches them only through the API, ruling 3). The browser check named under "Orchestrator runs" was not done: the look of the screens is the operator's to check. Adversarial review (Opus): nothing of Medium or higher, the five texts as written; four code-law hits removed in fix round 1 (laws only). Final run of all 69 test files: 2,988 of 2,991 pass, 1 old skip, 2 older failures outside this work. **Task 4 complete; uncommitted.**

**Files**
- Modify: `src/engine/EncounterNpcRoster.mjs`, `CharacterBrain.mjs`, `Director.mjs`, `Narrator.mjs`, `TurnEngine.mjs`, `public/components/SceneChangeSummary.mjs`, `EncountersTab.mjs`, `InspectorDrawer.mjs`
- Test: `tests/engine.test.mjs`, `scene-change-summary.test.mjs`, `ui.test.mjs`

**Interfaces**
- `EncounterNpcRoster.earlierLabels(encounterNpcs, characterId)`: `{labels}` of W10, empty when none. Used by all three prompts. Joiner in its `Settings`.
- `CharacterBrain.buildMessages` and `reply`: `earlierLabels = ''` (not a string: `TypeError`), forwarded by `reply`.
- `Narrator.buildMessages` and `reply`: `earlierNameCast = []`, an array of `{ name, labels }` with non-empty strings (`TypeError`), forwarded at `:525` and `:573`.
- `EncountersTab.mergedLabel(npc, characters)`: W12, or `null` when not merged or the member is not in `characters` (an archived cast member is not in the list). `EncountersTab#setCharacters(characters)`. The controls of a merged entry (presence pills, the select, any way to bring her back) are hidden on `mergedIntoCharacterId` ALONE, whether or not a label resolves; W12 is shown when it does.

**Facts the order rests on**
- `#runCharacterBrainProse` and `#prepareNarratorRunnerContext` (`TurnEngine.mjs:3746`) serve both the turn and the single-beat regenerate and hold `nextEncounterNpcs`.
- Walk-ons can be brought back in three places: `EncountersTab`'s Past cards, the Now tab's Absent rows (`InspectorDrawer#buildHereWalkOnRow`, `:8755`), the scene editor's select (`:3719`).

**Paths**

| Reader | Text |
|---|---|
| her mind, turn and single-beat regenerate, not in a flashback | W10 |
| Director cast list, Narrator stage note (Ensemble) | W13, W14 |
| timeline; the three walk-on places | W11; W12 |

**Steps**
- [ ] `EncounterNpcRoster.earlierLabels`.
- [ ] `CharacterBrain`: W10 directly before the `Reacting to:` line (`:522`). `#runCharacterBrainProse` passes the labels to the budgeted `buildMessages` (`TurnEngine.mjs:4602`) and `reply` (`:4685`), empty when `flashbackFrame` is set.
- [ ] `Director` (`:1305-1332`): W13 directly after `presence: ...`, before looks and summary.
- [ ] `Narrator`: one W14 line per entry, directly before the `Intent:` line or where it would stand (`:430`). `#prepareNarratorRunnerContext` builds the entries for members of `nextState.presentIds` and `remoteIds` with labels, and passes them in both ensemble payloads.
- [ ] `SceneChangeSummary`: `#indexWalkOns` also returns the handle; for each `directorPlan.mergedWalkOns` entry whose walk-on label and cast name resolve, push W11 and skip that walk-on's presence line and that member's.
- [ ] `InspectorDrawer`: call `setCharacters` beside each `#glossaryTab.setCharacters` (`:1862`, `:1914`). Merged rows: no presence pills, no select, W12 in their place (ruling 7). `EncountersTab` Past card: W12, no Re-enter and no Connect remotely; Delete stays.

**Tests**
(a) No existing test changes.
(b) New:
- `engine.test.mjs`, model "formats [Stage note] lines, ...": "tells her the names she went by": one and two entries, handle fallback, order before `Reacting to:`, none when empty, bad option throws; and through the Task 3b fixture, on the merging turn, the next turn and a single beat written again.
- `engine.test.mjs`, model "shows looks for cast who are not present": "shows the Director what she was called": position in the line, absent after delete.
- `engine.test.mjs`, model "places state blocks in system, keeps [Stage note] ...": "tells the Narrator who was whom": one line per member, before `Intent:`, also without an intent, none for an absent member, bad option throws; present in the Task 3b fixture's Narrator requests.
- `scene-change-summary.test.mjs`: "says who a merged walk-on is": one line, no "left", "arrived" or "joined remotely"; handle fallback; unknown member.
- `ui.test.mjs`, reusing the set-up helpers of "EncountersTab renders Active/Remote/Past sections, ..." and "renders Here Now Walk-on presence toggles ...": a merged entry shows W12 with no return control in all three places.

**Orchestrator runs:** `engine`, `scene-change-summary`, `ui`, `beat-regenerate`, `solo-engine`; then the hearth flow in a browser on a scratch database copy, phone width first.

**Reviewer attack list**
- A retry request without the line, or another mind receiving it.
- Saving the scene editor with a merged row present.
- A merged entry on the second page of Past.
- A walk-on name containing `$&`.
- Cast list not loaded when the tab renders.
- The merged member leaves later: W13 stays, W14 goes.

## Self-review

| Item | Task, step |
|---|---|
| Design 4.2.1, 4.2.3 | 2: return loop; addressed loop untouched |
| 4.2.2, 4.2.4 | 2: consumers, table, final-roster step |
| 4.2.5, 4.2.6 | 1 (`scene_line`); 2 (`isAbsentSpeakerBeat`) |
| 5.1 | 3b: `Director`, `applyPlan`, W9 |
| 5.2.1 | 3a (entry); 3b (roster); 4 (W13, W14, W12) |
| 5.2.2 | 3b (helper, mapped turns); 3a (commit) |
| 5.2.3, 5.2.4 | 4: W10, W11 |
| 5.2.5 | 3a (undo, reading mark); 3b (regenerate) |
| Behaviour 1, 2, 3, 5 | 2: return loop, final-roster step |
| Behaviour 4 | 1, 2: `isAwayStoredBeat`, W1 |
| Behaviour 6, 7 | 3b: `applyPlan`, `resolve`, addressed loop |
| Behaviour 8, 9 | 3b: helper; 3a: commit, undo, reset |
| Behaviour 10 | 3b: lists table; 4: screens |
| Correction 1, 3, 8 | 3b: collision maps, judging, lists table |
| Correction 2, 10 | 3b: helper, mapped turns, regenerate step |
| Correction 4, 9 | 2: return loop, `formatGateCorrection` |
| Correction 5 | 4: W13, W14 |
| Correction 6 | 3a: `#undoMergedWalkOnsInTx` |
| Correction 7 | 3a, 3b |
| Correction 11 | 3b: helper (hand-added); otherwise no step |
| Ruling 1, 2, 4, 6 | 3b: mapped turns, regenerate, helper, judging |
| Ruling 3 | no step: no store refusal |
| Ruling 5 | 2: `:5773-5779` unchanged |
| Ruling 7, 8 | 4: screens, W13, W14; 3b: lists |
| Ruling 9 | 2 (W2, W3); 3b (W6, W7) |
| Ruling 10 | 3a: lines only; 4: W10 flashback |
| Ruling 11 | 2, 3b: fixtures |

Where the code forced a choice. The numbers in "Rulings" refer to the first draft's list; the points below are the ones still open and are lettered.

- A. `SqliteStore.mjs:5434`: the undo does not put the reading mark back where it stood before the merge; no earlier value is kept. "The stored state from before the merge" in the tests means witness lists, walk-on rows and scene.
- B. `TurnEngine.mjs:3559`: her message history covers the current scene. When the walk-on was introduced in an earlier scene, those lines are not in her request on the merging turn; they reach her only through brain summaries made afterwards.
- C. `TurnEngine.mjs:4485-4500`: summaries are not filtered on `stale`, so one made after a merge is still sent, during a regenerate and after a delete.
- D. `SceneRoster.mjs:1461`: an `npc_remote` of the merge target in the merging answer is judged as usual (a refusal still asks for a second answer); if admitted, the merge moves her from remote to present.
- E. `SceneRoster.mjs:2069`: `formatGateCorrection` is handed only the roster from before the turn, so W4 is pushed for a refused direction only when the member was absent then, not when she left in the same answer.
