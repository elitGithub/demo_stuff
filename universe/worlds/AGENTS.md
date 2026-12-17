# Worlds demo: scoped agent rules

Primary workspace rules live in `/var/www/demo_stuff/AGENTS.md`; where they differ, the root file wins.

## Knowledge & Epistemic Architecture

- **"Who knows what" is world-info-driven, never scene-type-driven:** `SceneType.Private` controls encounter odds and indoor ambience only. Knowledge visibility is governed by Worlds' shared `knowledgeDomains` model across `glossary_entries`, `characters`, `encounter_npcs`, and 4-tier Scribe fact scopes (`public` / `domain` / `scene` / `hidden`), with only flashbacks and explicit operator `Narrow` rulings kept `Closed`.
- **Single campaign domain vocabulary:** Collect campaign `knowledgeDomains` through `CampaignKnowledgeDomains.collect(...)` (glossary, characters, encounter NPCs, and in-force Scribe domain facts) rather than reading glossary entries alone.
- **NPC status/affiliation seeding:** Any flow that introduces or updates non-major NPCs (`Director`, generators, importers) must assign `knowledgeDomains` from status, faction, church/order, guild, office, profession, or background (leaving blank only for ordinary unaffiliated civilians).

## Code & Verification Guardrails

- **`PlainObjectCheck` vs. `TypeError` law:** `src/store/PlainObjectCheck.mjs` throws `RangeError` on unknown keys. When enforcing the root Security law (`reject unknown config or option keys loudly (TypeError)`), validate plain objects and unknown keys with explicit `TypeError` (following `CampaignKnowledgeDomains.collect` / `ScribeRepairFeedback.#assertPlainOptions`).
- **Cross-suite check before adversarial review:** Whenever a task changes a shared Scribe, knowledge, or engine contract, run sibling integration suites (`tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`) in addition to the task's targeted unit tests before dispatching the reviewer.
