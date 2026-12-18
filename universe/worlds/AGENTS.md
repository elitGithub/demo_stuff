# Worlds demo: scoped agent rules

Primary workspace rules live in `/var/www/demo_stuff/AGENTS.md`; where they differ, the root file wins.

## Knowledge & Epistemic Architecture

- **"Who knows what" is world-info-driven, never scene-type-driven:** `SceneType.Private` controls encounter odds and indoor ambience only. Knowledge visibility is governed by Worlds' shared `knowledgeDomains` model across `glossary_entries`, `characters`, `encounter_npcs`, and 4-tier Scribe fact scopes (`public` / `domain` / `scene` / `hidden`), with only flashbacks and explicit operator `Narrow` rulings kept `Closed`.
- **Single campaign domain vocabulary:** Collect campaign `knowledgeDomains` through `CampaignKnowledgeDomains.collect(...)` (glossary, characters, encounter NPCs, and in-force Scribe domain facts) rather than reading glossary entries alone.
- **NPC status/affiliation seeding:** Any flow that introduces or updates non-major NPCs (`Director`, generators, importers) must assign `knowledgeDomains` from status, faction, church/order, guild, office, profession, or background (leaving blank only for ordinary unaffiliated civilians).

## Code & Verification Guardrails

- **`PlainObjectCheck` vs. `TypeError` law:** `src/store/PlainObjectCheck.mjs` throws `RangeError` on unknown keys. When enforcing the root Security law (`reject unknown config or option keys loudly (TypeError)`), validate plain objects and unknown keys with explicit `TypeError` (following `CampaignKnowledgeDomains.collect` / `ScribeRepairFeedback.#assertPlainOptions`).
- **Cross-suite check before adversarial review:** Whenever a task changes a shared Scribe, knowledge, or engine contract, run sibling integration suites (`tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`) in addition to the task's targeted unit tests before dispatching the reviewer.

## Gameplay Findings & Structured World State

- **Separate gameplay findings ledger (`docs/GAMEPLAY-FINDINGS-LEDGER.md`):** Log live playtest defects, model quirks, and continuity leaks as `GF-##` entries (with hit counts, turn/log citations, root cause, and status) in `docs/GAMEPLAY-FINDINGS-LEDGER.md` before promoting them to brainstorms or `docs/RP-TUNING-LEDGER.md` / `docs/MAJOR-TASKS-LEDGER.md`. Increment hit counts when known issues resurface.
- **Structured SQLite state vs. lean Scribe:** Large datasets (`campaigns`, `glossary_entries`, `card_entries`) and mutable transitional world state (`campaign_items` `I#`, `character_relationships` `R#`, `character_pacts` `P#`, plus `*_knowers`) live in dedicated SQLite tables—never simulate them as new pipe-delimited Scribe text categories. Scribe stays lean (`Fixed` identity, auto-replacing `location`/`status`/`role`, narrative `background`/`ability`/`trait`/`feature`/`rule`, temporary `condition`, `THREADS`, `NIGHTS`), and Scribe / `book_pass` / migration passes must never read full campaign transcripts (scoped new-turn / closing-scene messages + scoped active state only).

## UI & Pagination Invariants

- **Independent pagination & empty-page clamping:** Multi-list endpoints (such as `GET /relationships` returning relationships + pacts) must default secondary page params (`pactPage`) to `1`, never coupled to `page`. After delete, consume, or end mutations, clamp empty `page > 1` responses back to `Math.max(1, Math.ceil(total / pageSize))` and re-fetch once so header counts never disagree with an empty list.
- **Cross-flow Inspector refreshes:** Any action that mutates, rolls back, or syncs world-state labels in SQLite (turn delete/rollback, character/NPC rename, flashback exit, finding resolution, inline SSE `memory_updated`/`done`, migration apply/dismiss) must refresh all affected Inspector sub-tabs in Ensemble while keeping Solo isolated.
