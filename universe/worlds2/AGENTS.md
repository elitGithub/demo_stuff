# Worlds demo: scoped agent rules

Primary workspace rules live in `/var/www/demo_stuff/AGENTS.md`; where they differ, the root file wins.

## Knowledge & Epistemic Architecture

- **"Who knows what" is world-info-driven, never scene-type-driven:** `SceneType.Private` controls encounter odds and indoor ambience only. Knowledge visibility is governed by Worlds' shared `knowledgeDomains` model across `glossary_entries`, `characters`, `encounter_npcs`, and 4-tier Scribe fact scopes (`public` / `domain` / `scene` / `hidden`), with only flashbacks and explicit operator `Narrow` rulings kept `Closed`.
- **Single campaign domain vocabulary:** Collect campaign `knowledgeDomains` through `CampaignKnowledgeDomains.collect(...)` (glossary, characters, encounter NPCs, and in-force Scribe domain facts) rather than reading glossary entries alone.
- **NPC status/affiliation seeding:** Any flow that introduces or updates non-major NPCs (`Director`, generators, importers) must assign `knowledgeDomains` from status, faction, church/order, guild, office, profession, or background (leaving blank only for ordinary unaffiliated civilians).

## Code & Verification Guardrails

- **`PlainObjectCheck` vs. `TypeError` law:** `src/store/PlainObjectCheck.mjs` throws `RangeError` on unknown keys. When enforcing the root Security law (`reject unknown config or option keys loudly (TypeError)`), validate plain objects and unknown keys with explicit `TypeError` (following `CampaignKnowledgeDomains.collect` / `ScribeRepairFeedback.#assertPlainOptions`).
- **Real-shape regression fixtures:** Every plan task must include at least one breaking test shaped from real `local/reply-logs/` payloads or multi-scene campaign scale (not toy 2-fact mocks), plus explicit Solo vs. Ensemble and rollback/regenerate coverage whenever the task touches turn, scene, or memory state.
- **Bounded serial cross-suite check before adversarial review:** Run the task's target test files and, whenever a task changes a shared Scribe, knowledge, store, HTTP, or engine contract, the sibling integration suites (`tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`, plus any affected sibling suite) **one file at a time** under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>` after `audit-js-diff.mjs` reports 0 hits; hand that output to the reviewer (never run parallel `npm test` across the full `tests/` tree). For UI tasks, verify the real flow in a browser against a scratch DB copy before declaring the task commit-ready.

## Execution Loop & Model Routing

- **Gemini model routing by seat (Antigravity):**
  - **Orchestrator (main session):** `Gemini Neon (High)`.
  - **Adversarial gates (spec builder-check, plan review, code review):** `Gemini Carbon (High)`.
  - **Implementer subagents:** `Gemini Neon (Medium)` or `Gemini Neon (High)` for engine, store, `Scribe*`, `Pedant`, `BookPass`, or multi-file tasks; `Gemini Helium (High)` for tightly specified mechanical tasks (CSS, contained UI wiring, straightforward tests). Do not use `Gemini Hydrogen` on `worlds`.
  - **Codebase and log scouting (`research`):** `Gemini Helium`.
- **Mandatory adversarial plan review before Task 1:** Any plan touching `SqliteStore`, `TurnEngine`, `Scribe*`, `BookPass`, `Pedant`, `Router`, or `InspectorDrawer` must pass an adversarial `Gemini Carbon (High)` review before Task 1 is dispatched, checking the full `Producer -> Consumer -> Persistence/Rollback -> UI -> Verification` seam matrix and exact line/test references.
- **Short sessions:** Keep one session per design/plan and start a fresh session (or `/compact`) per wave or complex task so context does not drift and ledgers stay synced with every commit.

## Gameplay Findings & Structured World State

- **Separate gameplay findings ledger (`docs/GAMEPLAY-FINDINGS-LEDGER.md`):** Log live playtest defects, model quirks, and continuity leaks as `GF-##` entries (with hit counts, turn/log citations, root cause, and status) in `docs/GAMEPLAY-FINDINGS-LEDGER.md` before promoting them to brainstorms or `docs/RP-TUNING-LEDGER.md` / `docs/MAJOR-TASKS-LEDGER.md`. Increment hit counts when known issues resurface.
- **Structured SQLite state vs. lean Scribe:** Large datasets (`campaigns`, `glossary_entries`, `card_entries`) and mutable transitional world state (`campaign_items` `I#`, `character_relationships` `R#`, `character_pacts` `P#`, plus `*_knowers`) live in dedicated SQLite tables—never simulate them as new pipe-delimited Scribe text categories. Scribe stays lean (`Fixed` identity, auto-replacing `location`/`status`/`role`, narrative `background`/`ability`/`trait`/`feature`/`rule`, temporary `condition`, `THREADS`, `NIGHTS`), and Scribe / `book_pass` / migration passes must never read full campaign transcripts (scoped new-turn / closing-scene messages + scoped active state only).
- **Full-prompt and log playtest diagnosis before blaming models or adding code:** Never diagnose live RP issues from reply summaries alone or guess campaign state. Before blaming a model or proposing engine edits, inspect (1) the full raw sent prompts (`system` + `messages` of Director, Narrator, and `CharacterBrain` in `local/reply-logs/`, checking `STYLE NOTES`, `<glossary>`, `[Stage note]` scene style, `<rules>`, `<active_encounters>`, and `<place>`), (2) `local/worlds.log` for silent engine blocks or clamps (`npc_personality_blocked`, `ambienceGuard`, gate clamps, bookkeeping rejections), and (3) actual saved campaign config (ask operator approval before reading SQLite). For tone or style drift, audit and tighten contradictory campaign prompt data (`STYLE NOTES`, `World default` glossary entries, `Street life` pools) before writing more engine code.
- **Cross-campaign regression and lorebook check before narrowing RP rules:** Before proposing or tightening any Director, Narrator, or `CharacterBrain` rule or RP guardrail, check (1) prior `GF-##` entries and specs for why an existing rule was written broadly so fixing one campaign never regresses another (such as cast or narration-seeded encounters), and (2) `docs/sourcebook examples/` (indexed under `RP #25` in `docs/RP-TUNING-LEDGER.md`) alongside deterministic engine levers so existing operator-curated guardrails are reused rather than reinvented.

## UI & Pagination Invariants

- **Independent pagination & empty-page clamping:** Multi-list endpoints (such as `GET /relationships` returning relationships + pacts) must default secondary page params (`pactPage`) to `1`, never coupled to `page`. After delete, consume, or end mutations, clamp empty `page > 1` responses back to `Math.max(1, Math.ceil(total / pageSize))` and re-fetch once so header counts never disagree with an empty list.
- **Cross-flow Inspector refreshes:** Any action that mutates, rolls back, or syncs world-state labels in SQLite (turn delete/rollback, character/NPC rename, flashback exit, finding resolution, inline SSE `memory_updated`/`done`, migration apply/dismiss) must refresh all affected Inspector sub-tabs in Ensemble while keeping Solo isolated.
