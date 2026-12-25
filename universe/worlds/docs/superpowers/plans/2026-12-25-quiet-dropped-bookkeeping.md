# Dropped Bookkeeping Entries Are Logged, Not Shown - Implementation Plan

**Date:** 2026-12-25
**Goal:** When the world-state bookkeeping model writes an entry the engine drops (a relationship for a Main Cast member, an entry that fails a check), the player is no longer shown a warning for it. The entry is still dropped and still written to the server log.
**Finding:** `GF-55` (`docs/GAMEPLAY-FINDINGS-LEDGER.md`).
**Status:** written by the assistant 2026-12-25 on the operator's word ("What about what I sent? The brain round thing? And don't show me iurrelevant errors"); **approved by the operator 2026-12-25 ("Go").** Task 1 built (Sonnet) with fix round 1 (the two count lines); in the operator's commit `4b836bc` (2026-12-25 23:36), taken before the review. Adversarial review (Opus): nothing of Medium or higher, no code-law hit on the changed lines; one repeated test set-up beside the new helper, for two worlds of one older test, removed in fix rounds 2 and 3 (uncommitted, `tests/engine.test.mjs`; `engine` 567 of 567 afterwards). **The plan is complete; handed off to the operator as commit-ready 2026-12-25.** Facts from the review, accepted: a manual book pass whose answer was all dropped now reads "Book already clean."; the order of the lines inside the log entry changed; the dropped entries' log lines no longer carry the turn number.

All paths are relative to `/var/www/demo_stuff/universe/worlds/`.

## What happens today (read from the code and the logs, 2026-12-25)

- After a turn the engine asks the bookkeeping model for world-state entries (`WorldStateExtractorService.extractPendingTurns`, and `auditScene` when a scene ends). Each entry is checked; a failing entry is dropped and listed in `rejectedOps` with a path and a reason. A relationship written from a Main Cast member is dropped with the reason "Main Cast outgoing relationships are owned by Brain Rounds." (`RP #41` Fork 3).
- The service turns every dropped entry into a line `"{path}: {reason}"` and returns those lines in `warnings`, together with its own notices (today one: the repair was skipped because the model's context is too small, and the valid entries of the first answer were applied).
- `TurnEngine#recordBookkeepingWarnings` puts every line of `warnings` on the turn, where the player sees it, and into the server log (`turn.bookkeeping`). The three world-state routes in `Router` hand the same `warnings` to the screen for a manual extract or audit.
- The service also logs dropped entries itself: `world_state.rejected_ops` (the count and the lines) and `world_state.main_cast_relation_rejected` (one line per Main Cast entry).
- *Echoes of Eldoria* `#61` (2026-12-25): one dropped Main Cast relationship showed to the operator as `relationships[0]: Main Cast outgoing relationships are owned by Brain Rounds.` The turn was whole.

## Behaviour fixed by this plan

1. `warnings`, as returned by `extractPendingTurns` and `auditScene`, holds only the service's own notices (today: the skipped repair). It no longer holds a line for a dropped entry. So neither the turn nor a manual extract or audit shows one.
2. Dropped entries are dropped exactly as today. `rejectedOps` is returned as today.
3. The server log keeps everything it has today: `world_state.rejected_ops` still carries the count and one `"{path}: {reason}"` line per dropped entry (and the service's notices), and `world_state.main_cast_relation_rejected` is unchanged. The `turn.bookkeeping` log line for a dropped entry goes away with the turn warning. The other two lines hold the same reasons and counts but not the turn's number or the stage, which only `turn.bookkeeping` carried (found by the review, accepted: the lines are matched to a turn by their time, as was done for `GF-55`).
4. Nothing else changes: no rule, no check, no prompt, no storage, no screen code.

## Correction after the build of Task 1 (2026-12-25)

The plan said the service has one notice of its own. It has three: the skipped repair, and two counts, "Skipped N world-state operation(s) targeting pinned rows." and "Skipped N world-state operation(s) targeting missing rows." (`batchWarnings` in the extract, `warnings` in the audit). The two counts are the same kind of thing as a dropped entry: the bookkeeping model wrote an entry the engine did not apply (the player pinned that row; the row does not exist), and there is nothing for the player to do. Under the operator's ruling they are not shown either: fix round 1 takes them out of the returned `warnings` and keeps them in the `world_state.rejected_ops` log line. After it, the only thing the service returns as a warning is the skipped repair.

## Task 1 - The service returns its notices only

**Files**
- Modify: `src/scribe/WorldStateExtractorService.mjs`
- Test: `tests/world-state-extractor.test.mjs`, `tests/engine.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs` (only where a test pins a dropped entry's line as a warning)

**Facts the steps rest on**
- The lines are built in one place: where the validated result is returned (`const warnings = [...extraWarnings, ...allRejected.map(...)]`).
- The public methods collect `outcome.warnings` (two places) and call `#reportWarnings(campaignId, mode, warnings, rejectedCount)` for the log.
- Consumers of the returned `warnings`: `TurnEngine` (two calls of `#recordBookkeepingWarnings`) and `Router` (three world-state routes). Neither is edited.

**Steps**
- [ ] Where the validated result is returned: `warnings` holds the notices only (`extraWarnings`). The `"{path}: {reason}"` lines are no longer part of it.
- [ ] Where `#reportWarnings` is called: the log still receives the notices and one `"{path}: {reason}"` line per dropped entry, built from `rejectedOps` at that place (one small helper if the same lines are built in more than one place). The format of the line is today's.
- [ ] Remove any setting or symbol that loses its last use.

**Tests**
(a) Change: every test that expects a dropped entry's line in a returned `warnings`, on a turn's warnings, in a route's response or on the screen now expects it absent there; where such a test also has a server log spy, it expects the line in `world_state.rejected_ops`. Titles follow.
(b) New, in `tests/world-state-extractor.test.mjs`, reusing the suite's helpers:
- "a dropped Main Cast relationship is logged and not returned as a warning": an extract whose answer holds one relationship from a Main Cast member and one valid entry: the valid entry is applied; `rejectedOps` holds the dropped one; `warnings` is empty; the log has `world_state.main_cast_relation_rejected` and `world_state.rejected_ops` with the line.
- "the skipped-repair notice is still returned": the existing case that skips the repair still returns that notice in `warnings`.
(c) New, in `tests/engine.test.mjs`, modelled on the existing test of bookkeeping warnings on a turn: "a dropped bookkeeping entry puts no warning on the turn".

**Orchestrator runs:** `world-state-extractor`, `engine`, `http`, `ui`, `scribe`, `book-pass`, `world-state-store`, `solo-engine`.

**Reviewer attack list**
- A turn whose bookkeeping answer is ALL dropped entries; one that cannot be parsed at all (that failure must still be reported as today).
- The skipped-repair notice on a turn and in a manual audit.
- The manual extract and audit routes: what the screen shows when entries were dropped (an empty list, not an error).
- The server log: every fact it had before is still there.
- Anything on a screen that counted or listed these lines.
