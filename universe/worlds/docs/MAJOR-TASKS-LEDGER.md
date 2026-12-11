# Worlds Major Tasks Ledger

Last updated: 2026-12-11 (R2 Auto-Sync & No-Op Guard complete; Hosted Deployment held; 7 parked backlog items promoted to standalone tasks)

Living index of completed foundations and upcoming major initiatives discussed for `universe/worlds`. Nothing in the upcoming sections is approved for implementation until brainstormed, specified under `docs/superpowers/specs/`, planned under `docs/superpowers/plans/`, and ruled on by the operator.

---

## Completed Foundations

| Initiative | Spec / Plan | Status | Final Commit |
|---|---|---|---|
| Worlds POC (multi-character engine, SQLite, Scribe, Pedant, Muse, R2 sync, UI) | `docs/superpowers/specs/2026-11-24-worlds-poc-design.md` | Done | Earlier |
| Live OpenRouter Model Catalog & Dead-Model Guard | `docs/superpowers/specs/2026-11-25-live-model-catalog-design.md` | Done | Earlier |
| Reply Tuning Project 1 (23-field cards, book appearance filing, player narration, measured `RequestBudget`, `StorySlice`, `HistoryWindow`, `SceneStyle`, tagged `Director`, `Narrator`, sequential `CharacterBrain` + `<thoughts>` + `<next>`, UI) | `docs/superpowers/specs/2026-11-25-reply-tuning-design.md` | Done (Tasks 1–8) | `da8e270` |
| Playtest Polish (hardened `?q=` cast search, full active Scene presence + live filter + Present/Remote/Absent sort, scroll/focus/draft preservation, `*action*` italic styling, budget-aware Scribe batching, Pedant context capping, `<thoughts>` rule tightening) | `docs/superpowers/specs/2026-11-28-playtest-polish-design.md` | Done (Tasks 1–3) | `cd2adb7` |
| Major Task #0: Solo Campaign Mode, Encounter System, Glossary & Campaign Builder Wizard (`campaign_type`, locked-trait `encounter_npcs`, `EncounterConfig` + all-campaign `forcedRelation`, `Always`/`On mention` Glossary, solo Narrator history, 5-step Campaign Builder, Inspector generators) | `docs/superpowers/specs/2026-12-01-solo-campaign-design.md`, `docs/superpowers/plans/2026-12-01-solo-campaign.md` | Done (Tasks 1–8) | `8d7577e` |
| `@` Lines in the Player's Message (ordered beats, away-character beats, duplicate-name guard, composer preview) | `docs/superpowers/specs/2026-12-01-at-lines-design.md`, `docs/superpowers/plans/2026-12-02-at-lines.md` | Done (Tasks 1–4) | `af34144` |
| Major Task #1: Character Brain (card lorebook, brain round started by hand with review, pending-approval notice, Director wants and intimate preferences) | `docs/superpowers/specs/2026-11-28-character-brain-design.md`, `docs/superpowers/plans/2026-11-28-character-brain.md` | Done (Tasks 1–14) | `2565222` |
| Request Messages in the Model Reply Log | `docs/superpowers/specs/2026-12-03-request-log-design.md`, `docs/superpowers/plans/2026-12-03-request-log.md` | Done (Task 1) | `65b9e05` |
| Story Drive Stage 1 (rules protocol, per-campaign tone, player overrules) | `docs/superpowers/specs/2026-12-05-story-drive-design.md` | Done | `f04f685` |
| Story Drive Stage 2 (8-step clock, time rolls, odds UI) | `docs/superpowers/specs/2026-12-05-story-drive-design.md` | Done | `0b15a54` |
| Zeta Plot Importer CLI (Major Task #3, part 1) | `scripts/import-zeta-plot.mjs` | Done | `0b15a54` |
| RP Tuning Wave 1 (per-slot `temperature`/`min_p`, Ensemble Narrator history isolation, Director ambience/dialogue guard) | `docs/RP-TUNING-LEDGER.md` | Done | `9f07262` |
| RP Tuning Wave 2 (Solo book prose & Ensemble cast isolation, Ensemble `@Name:` walk-on splitting + separate beat cards, per-campaign model/sampling settings + global default editor, contrast/typography) | `docs/RP-TUNING-LEDGER.md` | Done | `0c3ea29` |
| Pedant & Scribe Hygiene (deterministic Pedant guards, Scribe anti-bloat, bulk Dismiss All; covers Major Task #2 part 3) | `docs/superpowers/specs/2026-12-07-pedant-scribe-hygiene-design.md` | Done | `f14cf10` |
| RP Tuning Wave 3 (lean positive rules, unclamped `SceneStyle`, State & Intent Director without `length` clamp, tagless Narrator, native multi-turn `CharacterBrain` history + few-shot voice priming, Edit Campaign reset buttons, per-tab campaign pinning) | `docs/RP-TUNING-LEDGER.md` | Done (Task 6) | `f538c63` |
| RP #4 Secret Isolation (`secretPremise` schema v6, hidden `CardFiling` `features`, `<glossary>` in `CharacterBrain`, Solo `<player>` privacy split, generator/Zeta importer/UI support) | `docs/superpowers/specs/2026-12-07-rp4-secret-isolation-design.md`, `docs/superpowers/plans/2026-12-07-rp4-secret-isolation.md` | Done (Tasks 1–4) | `2bd5fb1` |
| Server & Sync Logging (`local/worlds.log` rotating structured log, `WORLDS_LOG_SERVER`, boot/shutdown/R2 sync/HTTP 5xx/SSE 5xx/fatal crash logging, secret redaction) | `docs/superpowers/specs/2026-12-08-server-logging-design.md`, `docs/superpowers/plans/2026-12-08-server-logging.md` | Done (Task 1) | `0cb8120` |
| RP Tuning Wave 4 (`RP #16`: Reply Length / POV / Tense / optional Prose Sample, per-slot `frequencyPenalty`/`presencePenalty`/`reasoning` with `exclude: true`, `Narrator.stripStrayTagLines`, UI controls) | `docs/superpowers/specs/2026-12-08-rp-tuning-wave-4-design.md`, `docs/superpowers/plans/2026-12-08-rp-tuning-wave-4.md`, `docs/RP-TUNING-LEDGER.md` | Done (Tasks 1–4) | `1073220` + Task 4 |
| Per-Campaign Structured Playtest Reply Log & CLI Reader (`local/reply-logs/<slug>-<shortId>.jsonl` + `general.jsonl`, shared `LogFileRotator`, `call`/`turn` JSONL records, call-site `logContext`, `ReplyLogReader` & `scripts/read-replies.mjs`) | `docs/superpowers/specs/2026-12-08-playtest-reply-log-design.md`, `docs/superpowers/plans/2026-12-08-playtest-reply-log.md` | Done (Tasks 1–3) | `3ba0338`, `a465453` + Task 3 |
| Story Drive Stage 3 (`BusyLevel`, `SceneSetting`, `Daylight`, `TurnDuration`, 16-cell `EncounterConfig` table, 24h accumulating `Clock`, `PlayerSceneHeader` parser, `SceneGate`, authoritative manual Scene saves on Regenerate, `autoAdvanceClock`, Scene facts/busy/setting & 16-cell table UI) | `docs/superpowers/specs/2026-12-08-story-drive-stage-3-design.md`, `docs/superpowers/plans/2026-12-09-story-drive-stage-3.md` | Done (Tasks 1–3) | `e1fe64b`, `476d8c9` + Task 3 |
| Epistemic Boundary & Private Player Thoughts (`((...))`) | `docs/superpowers/specs/2026-12-09-mind-reading-boundary-design.md`, `docs/superpowers/plans/2026-12-09-mind-reading-boundary.md` | Done (Tasks 1–2) | `c42696e` + Task 2 |
| Playtest Hygiene, Model Defaults & Async Post-Turn Bookkeeping (`RP #18` partial, `RP #21`, Scribe subject-label guard, Ensemble quiet-room walk-ons, Zeta Turn-1 presence) | `docs/superpowers/specs/2026-12-09-playtest-hygiene-async-bookkeeping-design.md`, `docs/superpowers/plans/2026-12-09-playtest-hygiene-async-bookkeeping.md` | Done (Tasks 1–3) | `eec6cc1`, `9b9970c` |
| Story Drive Stage 4 (`RP #7`: NPC personality `manner`/`wants`/`limit` + Part H gate, persistent Ensemble `encounter_npcs`, schema v8 `activeWalkOns` migration, observable-only `CharacterBrain` `<active_encounters>`, standalone empty forced `Encounter` turns, scene-aware encounter stance, Ensemble `Encounters` tab & CRUD/generator parity) | `docs/superpowers/specs/2026-12-10-story-drive-stage-4-design.md`, `docs/superpowers/plans/2026-12-10-story-drive-stage-4.md` | Done (Tasks 1–3) | `f8fa6e8`, `65f5645`, `43db3ba` |
| Story Drive Stage 5 (Living Campaign Hooks) & World Lorebook (`LoreCategory` + `4,000`-char multiline content + `2,000`-char Director/Narrator-only `secretNotes` in `glossary_entries`, structured `GlossaryMatcher` + categorized Director index, `HookStatus` 3-state `campaign_hooks` with `H1`/`H2` codes, consequences, `hooks_before_json` rollback, haystack handoff, generator cast/placeholder fixes, Wizard/Zeta importer wiring, `/hooks` & `/glossary?category=` API, **World Lore** + **Story Hooks** UI) | `docs/superpowers/specs/2026-12-10-stage-5-hooks-world-lorebook-design.md`, `docs/superpowers/plans/2026-12-10-stage-5-hooks-world-lorebook.md` | Done (Tasks 1–3) | `00c00a1` |
| R2 Auto-Sync & No-Op Guard (commit-safe `SqliteStore.setOnChange`, `SyncPushReason` / `SyncStatus` enums, no-op push guard, 24h prune throttle, `AutoSyncScheduler` 2m/10m debounce + retry backoff + 60s shutdown flush, `WorldsServer` / `Router` wiring, live top-bar sync badge & 10s tab-visible polling) | `docs/superpowers/specs/2026-12-10-r2-auto-sync-design.md`, `docs/superpowers/plans/2026-12-10-r2-auto-sync.md` | Done (Tasks 1–2) | `688f833` + Task 2 |

---

## Upcoming Major Tasks

### Walk-On Promotion Wizard

- **Reference:** Story Drive Stage 4 (`encounter_npcs`), `CharacterCard`
- **Status:** Queued, unblocked now that **Story Drive Stage 4** is complete (ruled 2026-12-07). *Major Task #3 part 1 (Zeta Plot Importer CLI) shipped (`0b15a54`); part 2 (AI-Assisted Plot Builder Wizard) closed as delivered by the 5-step Campaign Builder Wizard (`8d7577e`).*
- **Goal:** Promote recurring `encounter_npcs` records into full cast `CharacterCard` members with AI-drafted cards seeded from the NPC record and turns where they appeared.

---

### Encounter Regions & Large Encounter Groups (Remove Cap of 12)

- **Reference:** `src/store/EncounterConfig.mjs`, `src/engine/EncounterRoller.mjs`, `src/engine/Director.mjs`, `docs/encounter_engine.md` section 2
- **Status:** Queued by the operator 2026-12-05 (not brainstormed/specified yet).
- **Encounter Regions:** Several regions per campaign, each with its own population/encounter mix (e.g. Havenport town mostly human vs. frontier town Xamashu equal split); open for brainstorm how the current region changes as the story moves.
- **Large Encounter Groups (remove arbitrary cap of 12):** No fixed ceiling on group size (e.g. an army of 3,000); roller draws individual slots only for acting/speaking members and passes the rest as a count so the Narrator summarizes the crowd without crashing memory or overflowing context budget. Remove `MaxGroupSize = 12` across `EncounterConfig.mjs`, `CampaignGeneratorService.mjs`, `CampaignBuilderModal.mjs`, and `EncountersTab.mjs` (consolidating the duplicated validation into one shared helper).

---

### Scribe / Pedant / Muse Pipeline, Latency & Model Defaults (`RP #18`, `RP #21`)

- **Reference:** `src/openrouter/recommended-models.json`, `src/engine/TurnEngine.mjs`, `src/scribe/ScribeService.mjs`, `src/scribe/PedantService.mjs`, `src/scribe/MuseService.mjs`, `public/app.mjs`, `docs/RP-TUNING-LEDGER.md` (`#18`, `#21`), `docs/superpowers/specs/2026-12-09-playtest-hygiene-async-bookkeeping-design.md`
- **Status:** Consolidated 2026-12-07; expanded 2026-12-09 after `f6827d13` playtest latency audit (supersedes `docs/PROMPTS-TO-CHECK.md` and old Major Task #2 parts 3–4; Pedant deterministic guards shipped in `d533cfb`–`f14cf10`; Major Task #2 part 1 *Editable Prompt Protocol Templates* closed as covered by per-campaign rules/styles + Wave 4). **`RP #21` async post-turn bookkeeping, `hermes-4-405b` removal (`google/gemini-3.8-flash` + `deepseek/deepseek-v4.1-flash-1017` defaults), and logic-stage `maxTokens` caps (`Director = 1500`, `Pedant = 1500`, `Scribe = 3000`, `BrainRound = 2500`) shipped 2026-12-10; dedicated Pedant slot, Muse audit, and periodic book pass remain queued.**
- **Goal:**
  - ~~Remove `nousresearch/hermes-4-405b` from `recommended-models.json` and tune model defaults~~ **(shipped 2026-12-10)**; ~~cap logic-stage `maxTokens`~~ **(shipped 2026-12-10)**; ~~ship server-managed async post-turn bookkeeping (`RP #21`)~~ **(shipped 2026-12-10)**.
  - Evaluate a dedicated Pedant model slot / multi-model flow (uncensored extractor + strict Stage-2 contradiction verifier / refusal fallback).
  - Audit `MuseService` prompts/parsers and add the Reply Tuning Project 3 periodic scene-scoped book pass + format-miss reformat retries.

---

### UI & Workspace Overhaul (`RP #14` + `RP #17` + Builder Screen & Draft Sync)

- **Reference:** `public/app.mjs`, `public/components/CampaignBuilderModal.mjs`, `public/components/InspectorDrawer.mjs`, `src/sync/WorldSync.mjs`
- **Status:** Unified post-engine frontend umbrella (ruled 2026-12-07: collect all playtest UI pain points while finishing engine/data work, then redesign once).
- **Scope bundled here:**
  - Multi-campaign workspace UX & modal overhaul (`RP #14`).
  - Unified Speaker Cards across Solo & Ensemble (avatar-ready `.beat-card` + `@Name:` / `@:` walk-on splitting in Solo linked to `encounter_npcs` IDs — folded in 2026-12-10).
  - Campaign Builder as a dedicated screen (replacing the popup modal) + fix Step 3 Lorebook entries Remove-button column alignment.
  - SQLite-backed Campaign Builder drafts synced via Cloudflare R2 (`SchemaUpgrades`, bumping `sync_meta.local_change_seq`, replacing `localStorage`-only draft storage).
  - Direct Book Editing in Inspector (`RP #17`: edit text, toggle pinned/hidden, end/delete/bulk-delete subjects, facts, relations, threads without routing through an LLM).
  - UI component deduplication (~30 repeated blocks found 2026-12-04).
  - Any UI polish for Wave 4 controls, World Lorebook pages, or speaker card avatars/images.
  - Stage 3 UI polish (2026-12-09): auto-expand collapsed Builder Step 4 `#builder-table-section` on table validation error (`CampaignBuilderModal.mjs`), and move focus to `#scene-fact-key-{i}` on Add fact / `#scene-fact-add-btn` on removing the last fact (`InspectorDrawer.mjs`).

---

### Strict TypeScript Migration (Then Evaluate NestJS)

- **Reference:** `src/`, `tests/`, `package.json`
- **Status:** Queued after **UI & Workspace Overhaul** (ruled 2026-12-08; not yet brainstormed/specified).
- **Goal:** Migrate the backend from raw JS + manual runtime/JSDoc checks to strict TypeScript first (`strict: true`, real enums and readonly DTO types) to eliminate raw-JS boilerplate and type-boundary bugs, then evaluate whether a subsequent NestJS migration is worth its framework/rewrite cost for stricter architectural enforcement.

---

### Hosted Deployment (Wasmer Edge / Hosting Option TBD)

- **Reference:** `src/server.mjs`, `src/store/SqliteStore.mjs`, `src/config.mjs`, `src/http/Router.mjs`
- **Status:** Held until operator commits to a hosting option (ruled 2026-12-11; originally queued 2026-12-10; not yet brainstormed/specified).
- **Goal:** Deploy `universe/worlds` as a hosted app with persistent SQLite storage (e.g., Wasmer Edge or another chosen host):
  - Persistent volume mount + `DELETE` journal mode.
  - Verify `node:sqlite` and SSE streaming behavior on the target runtime.
  - Authentication gate for hosted access.
  - `0.0.0.0` / `PORT` binding and deployment layout.

---

### Character Brain Phase 2 ("Later" Items)

- **Reference:** `docs/superpowers/specs/2026-11-28-character-brain-design.md` ("Later"), `src/brain/`
- **Status:** Promoted from Parked Backlog to standalone task (ruled by operator 2026-12-11; not yet brainstormed/specified).
- **Goal:** Expand Character Brain with timed automatic rounds, saved `<thoughts>` as round input, a running record per character, a second draft of an empty card, mood or trust meters, off-screen life and rumour spreading, a campaign-wide direction, and brain rounds for recurring characters.

---

### Regenerate Scene & Witness Retention

- **Reference:** `docs/HANDOFF-2026-11-26-reply-tuning.md:32`, `src/engine/TurnEngine.mjs`
- **Status:** Promoted from Parked Backlog to standalone task (ruled by operator 2026-12-11; not yet brainstormed/specified).
- **Goal:** Revisit Regenerate behavior where the player turn currently keeps its first plan's `sceneNumber` and `witnessIds` instead of aligning with the regenerated plan.

---

### Zeta Seeder Malformed-Subject Guard

- **Reference:** `scripts/seed-from-export.mjs`
- **Status:** Promoted from Parked Backlog to standalone task (ruled by operator 2026-12-11; not yet brainstormed/specified).
- **Goal:** Warn or filter bogus `kind: null` fact-ID subjects (e.g. `F220`–`F226` from column-shifted Zeta Scribe logs) during `seed-from-export.mjs`.

---

### Single-Box Regeneration & Image/Avatar Generation

- **Reference:** `README.md`, `src/engine/TurnEngine.mjs`, `public/components/ChatView.mjs`
- **Status:** Promoted from Parked Backlog to standalone task (ruled by operator 2026-12-11; deferred until after unified speaker cards and **UI & Workspace Overhaul**; not yet brainstormed/specified).
- **Goal:** Regenerate an individual speaker beat/box without rerunning the entire turn, and support image/avatar generation on character and speaker cards.

---

### Solo `encounter_npcs` `remote` Presence Tier

- **Reference:** `docs/superpowers/specs/2026-12-09-solo-director-npc-hygiene-design.md` (Option C), `src/engine/EncounterNpcRoster.mjs`, `src/engine/Director.mjs`
- **Status:** Promoted from Parked Backlog to standalone task (ruled by operator 2026-12-11; not yet brainstormed/specified).
- **Goal:** Add a `remote` presence state (mirroring Ensemble's `<remote>`) to Solo `encounter_npcs` for persistent phone/group-chat contacts without marking them physically present.

---

### Layer 3 Private-Thought vs. Public-Action Classifier

- **Reference:** `docs/superpowers/specs/2026-12-09-mind-reading-boundary-design.md`, `src/engine/PrivateThoughts.mjs`, `src/engine/TurnEngine.mjs`
- **Status:** Promoted from Parked Backlog to standalone task (ruled by operator 2026-12-11; not yet brainstormed/specified).
- **Goal:** Fast/decision-model classifier to separate unspoken private player thoughts from public actions automatically when not wrapped in `((...))`, if playtesting shows Layers 1–2 are not sufficient on their own.

---

### Multi-Model Refusal & Explicit-Content Routing

- **Reference:** `docs/superpowers/specs/2026-12-09-playtest-hygiene-async-bookkeeping-design.md`, `src/openrouter/OpenRouterClient.mjs`, `src/engine/TurnEngine.mjs`
- **Status:** Promoted from Parked Backlog to standalone task (ruled by operator 2026-12-11; not yet brainstormed/specified).
- **Goal:** Rather than refusing consenting-adult scenes or letting models invent unapproved explicit scenarios, route/fallback to an uncensored model or retry with guidance to keep prose non-explicit and strictly within player-approved bounds.

---

## Parked Backlog & Known Limits

*(None — all prior parked items promoted to standalone tasks above on 2026-12-11.)*
