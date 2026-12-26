# Director Relationship Scope - Implementation Plan

**Date:** 2026-12-26
**Goal:** The Director is sent a relationship only when its people are in the scene or named; nothing else that reads relationships changes. Part B (the assistant's proposal): the Director stops citing a pair's own code.
**Design:** `docs/superpowers/specs/2026-12-26-director-relationship-scope-design.md`, Draft 2.
**Ruling:** operator, 2026-12-26: "Let's make it so that the director only received present and named characters". Inherited: RP #41 fork 4 (the Director reads relationships and picks with `refs` and `focus`).
**Finding:** `GF-59` (`docs/GAMEPLAY-FINDINGS-LEDGER.md`).
**Status:** written by the assistant 2026-12-26; reviewed with the design (Sonnet, fresh, read-only: the mandatory plan review for a plan that touches `TurnEngine`), corrected after it; **approved by the operator 2026-12-26 ("yes"), part B included**; "Briefs and cast marks" was committed by the operator as `422ec7b`; Task 1 built 2026-12-26 (Sonnet, brief `~/.claude/projects/-var-www-demo-stuff/sdd-snapshots/director-relationship-scope/task-1-brief.md`); audit 0 hits; one test set-up corrected (section "Correction after the build"); suites run by the orchestrator; adversarial review back (Opus): one Medium and two Lows; fix round 1 approved by the operator ("Run a fix round"), built, run and re-reviewed (section "Adversarial review"); **complete, handed off as commit-ready 2026-12-26; not yet seen in play.**

## What changes for play

- The Director's `<relationships>` block drops a pair when one of its people is a card or a walk-on who is neither in the scene nor named in the player's line, the player's note or the reply before it.
- Estimated on the 44 Director calls of 2026-12-25 that carried a block: about 60% of the block goes, about 960 tokens a call.
- Part B: the Director is told that only `RF#` and `RM#` can be cited.

Nothing changes in: what the writers, the narrator and the pedant are sent; how a cited code is resolved; how names are matched; stored plans; the schema; any screen.

## Global constraints (carried into every brief)

- No database access of any kind: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. All runtime debugging must go through isolated test files (`node --test`, `phpunit`) using explicit temp or in-memory databases.
- Git is read-only (`status`, `diff`, `log`, `show`, `blame`). Every file change through Edit or Write. No new file. No deletion. No dependency change.
- Nothing under `local/` is read; nothing under `universe/worlds2/` is read or touched; the app is not started.
- The builder runs no tests; the orchestrator runs them, one file at a time, under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 300 node --test tests/<file>`.
- Code laws of `/var/www/demo_stuff/CLAUDE.md` and `AGENTS.md`: tag-only docblocks, braces always, no magic strings or numbers (tests included), no single-letter or `_` names, no private helper with one caller, no single-use wrappers, no verbatim repeats in or across classes, unknown option keys and wrong option types rejected with an explicit `TypeError`. The builder runs `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` and reads its own diff before reporting.
- The rule sentence of part B is copied from the design's "New" block character for character.

## Task 1 (the only task)

**Files:**
- Modify: `src/engine/WorldStateSlice.mjs`
- Modify: `src/engine/TurnEngine.mjs`
- Modify: `src/engine/Director.mjs` (part B only)
- Tests: `tests/engine.test.mjs`

**Source changes:**

1. `WorldStateSlice.Settings.AllowedSelectOptionKeys`: add `'relationshipsInScopePeopleOnly'` after `'relationshipsPublicOnly'`. `WorldStateSlice.Settings.Messages`: add `RelationshipsInScopePeopleOnlyBoolean: 'relationshipsInScopePeopleOnly must be a boolean.'` after `RelationshipsPublicOnlyBoolean`.
2. `WorldStateSlice.select(options)`: new option `relationshipsInScopePeopleOnly` (boolean, default `false`), added to the `@param` type as `relationshipsInScopePeopleOnly?: boolean`. A value that is not a boolean throws `new TypeError(messages.RelationshipsInScopePeopleOnlyBoolean)`, checked beside the `relationshipsPublicOnly` check.
3. In the relationship loop of `select` (the `continue` at about lines 554 to 561): work out once per relationship whether the from-end is in scope and whether the to-end is in scope (an end is in scope when `entityKeys` has its `kind:ref` key or `subjectIdSet` has its ref: today's two tests per end). Skip when neither is in scope (today's result, unchanged). With the option `true`, also skip when the from-end is out of scope and `relationship.fromKind` is not `EntityRefKind.Subject`, or the to-end is out of scope and `relationship.toKind` is not `EntityRefKind.Subject`. Nothing after the `continue` changes (facets, milestones, visibility, the hidden lists).
4. `TurnEngine.#selectWorldStateForScene(options)`: new option `relationshipsInScopePeopleOnly = false`, added to the `@param` type, passed to `WorldStateSlice.select` beside `relationshipsPublicOnly`. In the walk-on loop (about lines 2883 to 2904), with the option `true`: a walk-on that is departed, for which `EncounterNpcRoster.isMerged(npc)` is true, and whose `mergedIntoCharacterId` is already among the collected character refs (`seenKeys`), is added with `addRef(EntityRefKind.Npc, npc.handle)`. With the option `false` the loop behaves as today.
5. The Director's call (`directorWorldStateSelection`, about line 5926): pass `relationshipsInScopePeopleOnly: true`. Its `namedText` becomes the non-empty parts of `directorTurnInput`, `playerNote`, and for each beat of `lastTimelineTurn` its `speakerName` and its `text` (no parts from it when `lastTimelineTurn` is `null`), joined with the line separator as today. The narrator's call (about 4204) and the writers' call (about 4642) are not touched.
6. Part B: `Director.Settings.RelationshipContinuityRule` becomes the design's "New" sentence. Its one use (the Ensemble rules) is untouched.

**Tests that try to break it (in `tests/engine.test.mjs`, beside the RP #41 Task 4 suite, with the existing helpers):**

1. Selection, direct. A campaign with the player's character, three more cards (one present, two absent: A and B), one book subject and one walk-on handle; relationships: present card to player, present card to A, A to present card, present card to B, B to present card, A to the subject, present card to the subject, present card to the walk-on (kind `npc`), the subject to the present card.
   - option on, subjects = player and present card: the result holds the present-to-player pair, the present-to-subject pair and the subject-to-present pair, and no pair with A, with B or with the walk-on.
   - option on, subjects = player, present card and A: the pairs among those three, the two pairs between the subject and the present card, and the A-to-subject pair (its card end is in scope); no pair with B and none with the walk-on.
   - option on, subjects = present card and the walk-on (kind `npc`): the present-to-walk-on pair is held.
   - option omitted and option `false`, subjects = player and present card: the same result as each other, holding every relationship with at least one of the two as an end (today's rule), pairs with the absent cards and the walk-on included.
   - option on together with `relationshipsPublicOnly: true`: a relationship with an absent card at one end is in neither `relationships` nor `hiddenForViewer.relationships`.
   - option set to a string: `TypeError` with `WorldStateSlice.Settings.Messages.RelationshipsInScopePeopleOnlyBoolean`.
2. Real flow, one turn, nobody absent named (`engine.runTurn`, scripted client, an Ensemble campaign with the player and one present card, two absent cards A and B, public relationships present-to-player, present-to-A, A-to-present, present-to-B, B-to-present): the Director's system prompt holds the present-to-player pair line and no pair line with A or B; the present card's writer request still holds its bonds to A and to B; the narrator's request still holds those public bonds.
3. Real flow, one turn, the player's line names A by an alias: the Director's system prompt holds both pair lines with A and neither pair line with B.
4. Real flow, two turns, the reply of turn 1 names A in its text and the player's line of turn 2 names nobody: the Director's system prompt of turn 2 holds both pair lines with A and neither with B.
5. Real flow, two turns, a card speaks in the reply of turn 1 and is taken out of the scene before turn 2 (the campaign's scene state updated between the two turns), the player's line of turn 2 names nobody: the Director's system prompt of turn 2 holds that card's pair lines with the people present (the speaker name counts), and no pair line with B.
6. Real flow, a merged walk-on: a walk-on with a stored pair to the player (`npc` end) is merged into a card; with that card and the player present and nobody named, the Director's system prompt holds the walk-on's pair line. The same set-up with that card absent and not named: it does not.
7. Real flow, a book-only end: a pair from the player's character to a subject stored under a slug that matches no book subject; with the player's character present and nobody named, the Director's system prompt holds that pair line.
8. The two existing tests pass untouched: "preserves #309 core milestone RM1 ..." (both people present) and "includes absent cast and subject named in oocNudge ..." (the card named in the player's note, the other end a book subject).
9. Part B: the Ensemble Director's system prompt holds the new sentence whole; the Solo Director's system prompt does not hold `Relationship continuity:` (as today). Asserted where the Solo and Ensemble system prompts are already captured (the turn-size suite, about lines 890 to 905).
10. The tight-window test ("bounds Hero-Gone-scale 300-turn history under ModelCatalog 131072 and trims actively under tight 12300") still passes: part B adds 113 characters to the Ensemble Director's rules, about 38 tokens of the 76 that test has to spare. If it fails, the window and the scripted token count are re-based to the measured need, as on 2026-12-26, and the hand-off states it.

**Review attack list (adversarial reviewer, Opus):** every caller of `WorldStateSlice.select` and of `#selectWorldStateForScene` and what each now sends (narrator, writers, pedant unchanged, by a captured request, not by reading); the Director's first plan, gate replan, refusal retry and regenerate all send the narrowed block; Solo and Ensemble; a flashback turn (the previous turn of the flashback timeline is the one read, and the player's character absent from it); the first turn of a campaign (no previous turn); a previous turn that is the player's own; a walk-on that has departed and is named; a merged walk-on whose card is only named, not present; a pair stored under an absorbed book id; the option with a viewer set; a relationship whose two ends are both book-only (still needs one end in scope); no test weakened; each test of the narrowing (1 to 5, the second case of 6) fails on the code before the change, and each guard (the first case of 6, and 7) fails when the exemption it guards is taken out; reuse law; the rule sentence against the design character for character; the tight-window test's margin.

**Runs by the orchestrator after the build:** `engine`, `solo-engine`, `scribe`, `world-state-migration`, `world-state-extractor`, `relational-knowledge`, `beat-regenerate`, `scene-roster`, `flashback-engine`, `story-drive-stage3-engine`, `http`. Known and unrelated: the splitter's wall-clock test in `engine`; the hard-coded file count in `scribe`.

**Ledgers (the orchestrator, on every state change):** `GF-59` in `docs/GAMEPLAY-FINDINGS-LEDGER.md` and the trail paragraph "Cost of 2026-12-25's play, and the Director's relationship scope" in `docs/RP-TUNING-LEDGER.md`: approval, build, review findings, fix rounds, hand-off.

## Correction after the build (2026-12-26)

The build matched the source changes as written; the orchestrator's read of the diff found nothing to send back; audit 0 hits. Test 6 was written as two tests (the guard and the narrowing case report separately). New test titles: `TestScopeSelection`, `TestScopeNobodyAbsentNamed`, `TestScopeAliasNamed`, `TestScopePreviousReplyText`, `TestScopeDepartedSpeaker`, `TestScopeMergedWalkOnPresent`, `TestScopeMergedWalkOnAbsent`, `TestScopeBookOnlyEnd`.

One new test failed on the first run, and the fault was the plan's: test 5 needs a card to speak in turn 1, and the plan did not say that the player's line of that turn must address that card. The test used a line that addresses another card, and the engine has the addressed card answer (an engine-made direction; seen by tracing the turn's result from a preload, no repository file changed). Corrected by a mechanical edit (Haiku): a new constant `TarynPrompt` and its use in the first turn of that test. No assertion changed.

Runs on the final tree: `engine` 575 of 575; `solo-engine` 84; `world-state-migration` 10; `world-state-extractor` 25; `relational-knowledge` 6 and 1 skipped (the optional local seed); `beat-regenerate` 13; `scene-roster` 35; `flashback-engine` 9; `story-drive-stage3-engine` 13; `http` 163; `scribe` 352 of 353 (the old hard-coded file count, not part of this change).

## Adversarial review (Opus, 2026-12-26) and the fix round proposed

Report: `~/.claude/projects/-var-www-demo-stuff/sdd-snapshots/director-relationship-scope/task-1-review-report.md`. No code-law breach. The narrator's, writers' and pedant's requests are byte-identical before and after; every Director request is narrowed (first plan, gate replan, refusal retry, regenerate; Solo and Ensemble); each test of the narrowing fails on the code before the change and each guard fails when its exemption is taken out; the tight-window test passes with 38 tokens to spare (it was 76).

Findings, each checked by the orchestrator in code:

- **F1, Medium.** Inside a flashback the present-day walk-ons are set aside (`sceneState.flashback.suspendedEncounterNpcs`; `SqliteStore.startFlashback` replaces the live roster) and the Director's call passes only the live roster. So a present-day walk-on cannot be named and a merged one does not count as its card: their pairs are dropped where the code before the change sent them. Reproduced through `engine.runTurn`.
- **F2, Low.** A merged walk-on named by its old name does not bring in the card it became (the rule runs one way only).
- **F3, Low.** An archived card that is named is not matched (the Director's call matches names against non-archived cards, as before this change); under the new rule its pairs are never sent. Left as it is: an archived card is out of play by the operator's own action. Stated in the hand-off.

**Fix round 1, approved by the operator 2026-12-26 ("Run a fix round"); with the builder (Sonnet, brief `~/.claude/projects/-var-www-demo-stuff/sdd-snapshots/director-relationship-scope/fix-round-1-brief.md`).** One addition made while writing the brief: the merged check runs in a second pass after the naming pass, so the result does not depend on the order of the walk-ons (two walk-ons merged into one card, the later one named).

**Built 2026-12-26 (Sonnet), `src/engine/TurnEngine.mjs` and `tests/engine.test.mjs` only.** New tests: `TestScopeFlashbackMergedWalkOn`, `TestScopeFlashbackWalkOnNamed`, `TestScopeMergedOldName`, `TestScopeMergedWalkOnOrder`; new test helpers `scopeWalkOnEnd`, `createMergedWalkOn`, `startScopeFlashback`. The orchestrator's read of the diff found one reuse-law slip (the Task 1 helper `captureMergedWalkOnDirectorSystem` and one line of `TestScopeSelection` repeated what the new helpers do); cleaned up by a mechanical edit (Haiku). Checked in history: `suspendedEncounterNpcs` has been on every stored flashback since the commit that introduced flashback storage (`f24f50a`), so the Director's call reads it without a fallback. Audit 0 hits. Runs on this tree: `engine` 578 of 579 (the splitter's wall-clock test only; it passed on the run before), `flashback-engine` 9, `scene-roster` 35, `solo-engine` 84, `beat-regenerate` 13, `story-drive-stage3-engine` 13, `world-state-migration` 10, `world-state-extractor` 25, `relational-knowledge` 6 and 1 skipped, `http` 163, `scribe` 352 of 353 (the old file count).

**Scoped re-review back 2026-12-26 (the same Opus reviewer, with its reproductions): F1 and F2 fixed; nothing Medium or higher; no code-law or reuse breach.** Narrator, writer, pedant and scribe requests identical to the code before the whole piece over seven turns (one before a flashback, three inside, three after) with set-aside, departed and merged walk-ons and absent cards in play; only Director requests differ. Set-aside walk-ons stay out until named; the gate replan and a regenerated turn inside a flashback send the same block; after the flashback ends the roster behaves as outside one; three walk-ons merged into one absent card all come in whichever is named. The four new tests fail on the tree before the round; six mutants are each caught by a named test. Two new Lows, both the orchestrator's call, left as they are and stated in the hand-off:

- **R1, Low.** When a new live walk-on has the same name as a walk-on that was merged into a card (a generic name reused, for example "Guard"), saying that name also brings in the absent card's pairs. More is sent, nothing is lost.
- **R2, Low.** An archived card comes into scope through the old name of a walk-on merged into it, though not through its own name (F3).

Not checked by the reviewer: the pedant inside a flashback (the engine made no pedant request there); told-mode flashbacks in the round's own flows (private mode was used; the told-mode flow of the first report now sends the merged walk-on's pair).

**The plan is complete; handed off to the operator as commit-ready 2026-12-26; the operator's commit `c5e8cad` holds the whole piece.**

1. `TurnEngine.#selectWorldStateForScene`: new option `suspendedEncounterNpcs` (default the empty walk-on list): walk-ons set aside by a flashback. They are never in scope by presence; they are in scope when named, or, with `relationshipsInScopePeopleOnly` on, when merged into a card that is in scope. The existing named and merged checks move into one local function used for departed walk-ons of the live roster and for every suspended walk-on.
2. The Director's call passes the flashback's `suspendedEncounterNpcs` when a flashback is active.
3. With `relationshipsInScopePeopleOnly` on, a merged walk-on that is named also puts its card in scope (F2).
4. Tests through `engine.runTurn`: a flashback with a merged walk-on's card present (its pair is sent); a flashback naming a present-day walk-on (its pair is sent) and not naming it (not sent); outside a flashback, a merged walk-on's old name said while its card is absent (the card's own pairs are sent, an unrelated absent card's are not). The narrator's and writers' requests in the same scenes unchanged.
5. Scoped re-review of the round.

## Proof in play

The design's section 9: block size and pair count against `#87`, every pair with its cards and walk-ons in the scene or named, the `invalid_code` drops against 53, the Director's prompt tokens per call.
