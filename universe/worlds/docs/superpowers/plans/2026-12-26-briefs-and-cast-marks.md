# Briefs and Cast Marks - Implementation Plan

**Date:** 2026-12-26
**Goal:** The Director's notes to the writers name one thing and never a conclusion; at most one cast member in a turn gets more than `answer`; a cast writer's `answer` is the answer and nothing around it; a cast writer does not show again what was already shown and does not describe its own looks and voice as a matter of course.
**Design:** `docs/superpowers/specs/2026-12-26-briefs-and-cast-marks-design.md`, Draft 2 (the four texts B1 to B4 live there, in its section 6, and are the only copy).
**Findings:** `GF-56`, `GF-57`, `GF-58` (`docs/GAMEPLAY-FINDINGS-LEDGER.md`); batch 4 of the Playtest Log (`docs/RP-TUNING-LEDGER.md`).
**Status:** written by the assistant 2026-12-26; the design's builder check (Sonnet) is folded into the design and into this plan; put to the operator with the four texts. **Approved by the operator 2026-12-26 ("OK").** Task 1 dispatched to a builder (Sonnet) on base commit `7547bb5`, brief at `sdd-snapshots/briefs-and-cast-marks/task-1-brief.md`. **Task 1 built 2026-12-26** (uncommitted: `src/engine/Director.mjs`, `src/engine/CharacterBrain.mjs`, `src/engine/ProseGuidance.mjs`, `tests/engine.test.mjs`). Audit 0 hits. Each of the four texts found once in its source file and once in the tests by a character-for-character search for the design's text; source and test diffs read by the assistant. See "Correction after the build" below. **Adversarial review (Opus) back 2026-12-26: no defect in the three source files.** The four texts equal the design's in source and tests; B2 is in every captured Ensemble request once and in none of 83 captured Solo requests (a gate replan among them); rule numbers unchanged; the source diff holds only the four texts and the join; every path that builds a cast writer's request carries B3, and B4 on `answer` (36 combinations called directly, no literal placeholder); the changed and new assertions each fail on the old Director, the old cast rule, the old size line, B2 in Solo and B2 before the size body; the format repair on the small fallback model has a margin of 652 tokens at 14000. One Low, on the assistant's own test fix, closed in fix round 2 (below). Nits left: two older assertions are now implied by the new joined ones and stay, as planned. **The plan is complete; handed off to the operator as commit-ready 2026-12-26.** Proof is in play: batch 5 against batch 4.

All paths are relative to `/var/www/demo_stuff/universe/worlds/`.

## What changes for play

1. The Director writes, for each person it directs, one thing: an answer, one act, or one point. A chain of three is three turns. Only a `scene` holds more.
2. A note never holds a conclusion. When the player is looking into something, the cast hand over what is there to be found a piece at a time, and nobody names the answer unless the player asks that person what they make of it.
3. When several cast members answer in one turn, at most one gets `beat` or `scene`; the others get `answer`.
4. A cast writer given `answer` writes the answer and nothing around it.
5. A cast writer who speaks after others does not show the event again; it mentions its own looks or clothes only when they matter to the beat, and plays its speaking style instead of describing its voice.

Nothing changes in: the narrator's size lines, the Solo narrator, the scene sheets, the campaign rule texts, the Director's examples and tagged output format, stored plans, the schema, any screen.

## Global constraints (carried into every brief)

- No database access of any kind: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. All runtime debugging must go through isolated test files (`node --test`, `phpunit`) using explicit temp or in-memory databases.
- Git is read-only (`status`, `diff`, `log`, `show`, `blame`). Every file change through Edit or Write. No new file. No deletion. No dependency change.
- Nothing under `local/` is read; nothing under `universe/worlds2/` is read or touched; the app is not started.
- The builder runs no tests; the orchestrator runs them, one file at a time, under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 300 node --test tests/<file>`.
- Code laws of `/var/www/demo_stuff/CLAUDE.md` and `AGENTS.md`: tag-only docblocks, braces always, no magic strings or numbers (tests included), no single-letter or `_` names, no private helper with one caller, no single-use wrappers, no verbatim repeats in or across classes. The builder runs `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` and reads its own diff before reporting.
- The four texts are copied from the design's "New" blocks character for character, including the long dashes.

## Task 1 (the only task)

**Files:**
- Modify: `src/engine/Director.mjs`
- Modify: `src/engine/CharacterBrain.mjs`
- Modify: `src/engine/ProseGuidance.mjs`
- Tests: `tests/engine.test.mjs` (every pin of the four texts is in this file).

**Source changes:**

1. `Director.Settings.BriefRule`: the value becomes B1. Its two uses (the Solo rule 7 join and the Ensemble rule 7 join) are untouched.
2. `Director.Settings.TurnSizeRuleEnsembleSharing`: new frozen setting, value B2, declared beside `TurnSizeRuleEnsembleOpening`. In the Ensemble rule 7 the size line becomes `[settings.TurnSizeRuleEnsembleOpening, settings.TurnSizeRuleBody, settings.TurnSizeRuleEnsembleSharing].join(settings.Space)`; `settings.BriefRule` follows on its own line as today. The Solo join is untouched.
3. `CharacterBrain`: the third entry of `rulesLines` becomes B3 with `${characterName}` in the three places the design shows `{name}`.
4. `ProseGuidance.Settings.CharacterSizeLines[TurnSize.Answer]`: the value becomes B4, placeholders `{name}`, `{aside}`, `{voice}` as today.

**Tests that try to break it (in the existing suites, with the existing helpers):**

1. The Solo Director system prompt and the Ensemble Director system prompt each hold B1 as one whole text (the existing `BriefRule` pin at about line 784, asserted at 891 and 894, updated).
2. The Ensemble Director system prompt holds `TurnSizeRuleBody` directly followed by one space and B2, and B2 directly followed by the line separator and B1; the Solo Director system prompt does not hold B2 anywhere. The existing assertion of the Ensemble opening joined to the size body (about line 893) stays as it is.
3. The rule-numbering check (about lines 897 to 906) passes untouched.
4. A cast writer's request holds B3 as one whole text with the character's name filled in three times (no test pins rule 3 whole today; `PerspectiveRuleFragment` at about line 29669 stays untouched and passing).
5. The cast `answer` line equals B4 filled, with an Intent and without one (about lines 23834 and 23835, updated); `CastAnswerPrefix` (28654), the cast `beat` and `scene` pins and every narrator size pin stay byte for byte.
6. The regenerate tests pass untouched (no stored field changes).
7. The Director's format repair on the small fallback model still runs (`SmallDirectorFallbackContext`, the test at about line 27980), and `tests/story-drive-stage3-engine.test.mjs` passes: the system prompt grows by about 850 characters. If the repair request no longer fits, the constant is raised to the measured need and the hand-off states the new floor as a fact.

**Review attack list (adversarial reviewer, Opus):** each text against the design character for character; the Solo prompt free of B2; rule numbering in both modes; every path that builds a cast writer's request (play, continue, continue with the player, a single beat written again, a flashback turn) carries B3 and, on `answer`, B4; no other writer's line changed; no example or format line changed; no test weakened to pass; reuse law (a new test set-up that repeats an existing helper's body is a hit); the fallback-context floor.

**Runs by the orchestrator after the build:** `engine`, `solo-engine`, `rp22-hygiene`, `beat-regenerate`, `scene-roster`, `flashback-engine`, `story-drive-stage3-engine`, `generator`, `http`. Known and unrelated: the splitter's wall-clock test in `engine`.

## Correction after the build (2026-12-26)

The plan and the builder check missed one test that depends on a context size: `tests/engine.test.mjs`, "bounds Hero-Gone-scale 300-turn history under ModelCatalog 131072 and trims actively under tight 12000". It failed on the first run, at its last assertion (every request still holds the latest earlier turn). Measured by running that one test with a preload that prints the size of each request (`/tmp/claude-1000/s/383268179976/scratchpad/briefs-budget/measure-budget.mjs`; no repository file changed): in the test's tight world the Director's system prompt is now 23,030 characters (7,677 tokens at the budget's three characters per token), its user message without history 547 tokens, and one earlier turn of the test's 3,000 characters 1,005 tokens: 9,229 against a limit of 9,000 (a 12,000-token window less the 3,000-token reply reserve). Before this change the same sum was 8,922. So the Director, on a model with a 12,000-token window, no longer has room for one earlier turn of that length; the need is 12,229. The brief was wrong, not the build. **Fix round 1 (Haiku, mechanical):** the test's own constant `CONTEXT_TIGHT` (used only by this test) goes from 12000 to 13000 and the test's title says 13000. **That alone did not pass, and the assistant's first reading was incomplete:** at 13000 the test failed one assertion earlier, on the cast writer's request (10,395 tokens by the test's count against a limit of 10,000). Cause, read in `RequestBudget.charsPerToken`: after the first call the engine sizes later requests by the lowest characters-per-token the store has recorded, and the test's scripted model reports 9,000 prompt tokens for every call; the Director's request, now 27,669 characters with one earlier turn, then counts as 3.07 characters per token, so the later requests are allowed more characters than the test's own count at 3.0 accepts. The scripted 9,000 was the old limit (12,000 less the reply reserve) and has to move with the window. **Fix round 1b (Haiku, mechanical):** `tightUsage.prompt_tokens` 9000 to 10000. Result: `engine` 566 of 567 (the splitter's wall-clock test only). Three numbers and one title of one test changed; no assertion changed. `SmallDirectorFallbackContext` (14000) needed no change. The second Haiku agent reported one stray call to an artifact-reading tool with a placeholder name, which failed and changed nothing.

**Corrected by the adversarial review (Opus, 2026-12-26), and fix round 2 (Haiku, mechanical):** the pair 13000 / 10000 passed but left the test looser than it was. The engine then sizes the later requests at 2.77 characters per token while the test counts at 3.0, so an overshoot of about 8% in the narrator's request went unseen: a mutant that under-counts the narrator's used tokens by 1,100 failed the test at `HEAD` and passed it with those numbers. The reviewer measured that `CONTEXT_TIGHT` 12300 with `prompt_tokens` 9300 passes on the current source and catches that mutant, a 1,700 one, and a 1,700 mutant of the cast writer's request. Those are the final numbers (12,229 is the measured need; 9,300 is the new limit, 12,300 less the reply reserve), and the title says 12300. The same review corrected the assistant's account of the second failure: the cast writer runs on the main model, whose only recorded call was the narrator's (29,773 characters for 9,000 reported tokens, 3.31 characters per token), not the Director's 3.07. `engine` 566 of 567 after it (the splitter's wall-clock test); audit 0 hits. The test is again as tight as it was: the Director has 76 tokens to spare in it, so the next lengthening of the Director's rules by more than about 230 characters will need the same re-basing.

## Facts for the hand-off (from the builder check; nothing to build)

- A Director model with a context window under about 12,300 tokens no longer has room for the previous turn when that turn is 3,000 characters long (it had room down to about 11,900 before). Every Director model in the two playtest campaigns is far above that.

- Directions the engine makes up itself have an empty brief and size `beat`; B1 and B2 do not reach them.
- A single beat written again uses its stored direction: a reply from before this change keeps its old multi-part brief.
- Closing questions are not ruled on: the Solo Director's own example ends on one. B2 and the `answer` line leave at most one cast member per turn room for one.

## Proof in play

Batch 5 against batch 4, as listed in the design's section 10.
