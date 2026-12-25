# Briefs and Cast Marks - Implementation Plan

**Date:** 2026-12-26
**Goal:** The Director's notes to the writers name one thing and never a conclusion; one cast member carries a turn and the others answer; a cast writer's `answer` is as brief as what it answers; a cast writer starts from the last thing said and does not describe its own looks and voice again.
**Design:** `docs/superpowers/specs/2026-12-26-briefs-and-cast-marks-design.md` (the four texts B1 to B4 live there, in its section 6, and are the only copy).
**Findings:** `GF-56`, `GF-57`, `GF-58` (`docs/GAMEPLAY-FINDINGS-LEDGER.md`); batch 4 of the Playtest Log (`docs/RP-TUNING-LEDGER.md`).
**Status:** written by the assistant 2026-12-26; the design is in builder check; **not approved, nothing built.**

All paths are relative to `/var/www/demo_stuff/universe/worlds/`.

## What changes for play

1. The Director writes, for each person it directs, one thing: an answer, one act, or one point. A chain of three is three turns. Only a `scene` holds more.
2. A note never holds a conclusion. When the player is looking into something, the cast hand over what is there to be found, one piece per turn, and nobody names the answer unless the player asks that person.
3. A note never ends on a choice of options put to the player.
4. When several cast members answer in one turn, one carries it (`beat` or `scene`) and the others get `answer`.
5. A cast writer given `answer` writes as briefly as the line it answers.
6. A cast writer who speaks after others starts from the last thing said or done; it brings its own looks or clothes in only when they do something, and plays its speaking style instead of describing its voice.

Nothing changes in: the narrator's size lines, the Solo narrator, the scene sheets, the campaign rule texts, the tagged output format, stored plans, the schema, any screen.

## Global constraints (carried into every brief)

- No database access of any kind: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. All runtime debugging must go through isolated test files (`node --test`, `phpunit`) using explicit temp or in-memory databases.
- Git is read-only (`status`, `diff`, `log`, `show`, `blame`). Every file change through Edit or Write. No new file. No deletion. No dependency change.
- Nothing under `local/` is read; nothing under `universe/worlds2/` is read or touched; the app is not started.
- The builder runs no tests; the orchestrator runs them, one file at a time, under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 300 node --test tests/<file>`.
- Code laws of `/var/www/demo_stuff/CLAUDE.md` and `AGENTS.md`: tag-only docblocks, braces always, no magic strings or numbers (tests included), no single-letter or `_` names, no private helper with one caller, no single-use wrappers, no verbatim repeats in or across classes. The builder runs `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` and reads its own diff before reporting.
- The four texts are copied from the design character for character, including the long dashes.

## Task 1 (the only task)

**Files:**
- Modify: `src/engine/Director.mjs`
- Modify: `src/engine/CharacterBrain.mjs`
- Modify: `src/engine/ProseGuidance.mjs`
- Tests: `tests/engine.test.mjs` and any other test file that pins one of the four texts (list below).

**Source changes:**

1. `Director.Settings.BriefRule`: the value becomes B1. Its two uses (the Solo rule 7 join and the Ensemble rule 7 join) are untouched.
2. `Director.Settings.TurnSizeRuleEnsembleSharing`: new frozen setting, value B2, declared beside `TurnSizeRuleEnsembleOpening`. In the Ensemble rule 7 the size sentence becomes `[settings.TurnSizeRuleEnsembleOpening, settings.TurnSizeRuleBody, settings.TurnSizeRuleEnsembleSharing].join(settings.Space)`. The Solo join is untouched.
3. `CharacterBrain`: the third entry of `rulesLines` becomes B3 with `${characterName}` in the three places the design shows `{name}`.
4. `ProseGuidance.Settings.CharacterSizeLines[TurnSize.Answer]`: the value becomes B4, placeholders `{name}`, `{aside}`, `{voice}` as today.

**Tests that try to break it (in the existing suites, with the existing helpers):**

1. The Solo Director system prompt and the Ensemble Director system prompt each hold B1 as one whole text (the existing `BriefRule` pin, updated).
2. The Ensemble Director system prompt holds `TurnSizeRuleBody` directly followed by a space and B2; the Solo Director system prompt does not hold B2 anywhere.
3. Rule numbers in both Director prompts are what they were: the line after rule 7's block still starts with the same number in Solo and in Ensemble.
4. A cast writer's request holds B3 as one whole text with the character's name filled in three times, for a fixture name that holds a space; the existing fragment pin (`PerspectiveRuleFragment`) still passes unchanged.
5. The cast `answer` line equals B4 filled, with an Intent (aside present) and without one; the cast `beat` and `scene` lines and every narrator size line are byte for byte what they were (existing pins untouched).
6. A turn stored before this change is still read, shown and written again as one beat (no stored field changed: the existing regenerate tests pass untouched).
7. The Director's format repair on the small fallback model still runs (`SmallDirectorFallbackContext` in `tests/engine.test.mjs`): the system prompt grows by about 800 characters; if the measured request no longer fits, the test's constant is raised to the measured need and the hand-off states the new floor as a fact.

**Pins known today (the builder check adds to this list):**
- `tests/engine.test.mjs` about line 784 (`BriefRule`), 891 and 894 (its two uses), 781 and 782 (the two openings, unchanged), 23834 and 23835 (cast `answer` with and without Intent), 28654 (`CastAnswerPrefix`, a prefix that B4 keeps), 29669 (`PerspectiveRuleFragment`, a prefix that B3 keeps).

**Review attack list (adversarial reviewer, Opus):** each text against the design character for character; the Solo prompt free of B2; rule numbering in both modes; every path that builds a cast writer's request (play, continue, continue with the player, a single beat written again, a flashback turn) carries B3 and, on `answer`, B4; no other writer's line changed; no test weakened to pass; reuse law (a new test set-up that repeats an existing helper's body is a hit); the fallback-context floor.

**Runs by the orchestrator after the build:** `engine`, `solo-engine`, `rp22-hygiene`, `beat-regenerate`, `scene-roster`, `flashback-engine`, `generator`, `http`. Known and unrelated: the splitter's wall-clock test in `engine`.

## Proof in play

Batch 5 against batch 4, as listed in the design's section 10.
