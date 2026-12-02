# Worlds Major Tasks Ledger

Last updated: 2026-12-01 (HEAD `cd2adb7`)

Living index of completed foundations and upcoming major initiatives discussed for `universe/worlds`. Nothing in the upcoming sections is approved for implementation until brainstormed, specified under `docs/superpowers/specs/`, planned under `docs/superpowers/plans/`, and ruled on by the operator.

---

## Completed Foundations

| Initiative | Spec / Plan | Status | Final Commit |
|---|---|---|---|
| Worlds POC (multi-character engine, SQLite, Scribe, Pedant, Muse, R2 sync, UI) | `docs/superpowers/specs/2026-11-24-worlds-poc-design.md` | Done | Earlier |
| Live OpenRouter Model Catalog & Dead-Model Guard | `docs/superpowers/specs/2026-11-25-live-model-catalog-design.md` | Done | Earlier |
| Reply Tuning Project 1 (23-field cards, book appearance filing, player narration, measured `RequestBudget`, `StorySlice`, `HistoryWindow`, `SceneStyle`, tagged `Director`, `Narrator`, sequential `CharacterBrain` + `<thoughts>` + `<next>`, UI) | `docs/superpowers/specs/2026-11-25-reply-tuning-design.md` | Done (Tasks 1–8) | `da8e270` |
| Playtest Polish (hardened `?q=` cast search, full active Scene presence + live filter + Present/Remote/Absent sort, scroll/focus/draft preservation, `*action*` italic styling, budget-aware Scribe batching, Pedant context capping, `<thoughts>` rule tightening) | `docs/superpowers/specs/2026-11-28-playtest-polish-design.md` | Done (Tasks 1–3) | `cd2adb7` |

---

## Upcoming Major Tasks

### Major Task #0 — Solo Campaign Mode, Encounter System, Glossary & Campaign Builder Wizard

- **Reference:** `docs/superpowers/specs/2026-12-01-solo-campaign-design.md`, `docs/superpowers/plans/2026-12-01-solo-campaign.md`
- **Status:** Tasks 1-8 implemented and reviewed (2026-12-02).
- **Goal:** Add an extensible `campaign_type` architecture (`ensemble`, `solo`, foundation for `one_scene`/`survival`/`horde`), locked-trait Narrator-voiced `encounter_npcs`, JS-rolled weighted demographic/attitude `EncounterConfig` (plus all-campaign `forcedRelation`), per-campaign `Always`/`On mention` Glossary injected into Director and Narrator, cross-scene solo Narrator history (`maxTurns: 100`) with Scribe/Pedant skipped, and a TSB-style 5-step Campaign Builder wizard + in-play Inspector generators.

---

### Campaign Builder Draft Sync (SQLite-Backed Drafts)

- **Reference:** `public/components/CampaignBuilderModal.mjs`, `src/sync/WorldSync.mjs`
- **Status:** Queued (not brainstormed/specified yet).
- **Goal:** Persist in-progress Campaign Builder drafts in SQLite (bumping `sync_meta.local_change_seq`) instead of browser-only `localStorage` (`worlds_campaign_builder_draft_v1`), so unfinished drafts travel across PCs automatically via Cloudflare R2 sync.
- **Core components:**
  1. **SQLite draft storage (`SchemaUpgrades` v3):** Table/store methods to load, save, list, and delete Campaign Builder draft(s), bumping `local_change_seq` on every mutation.
  2. **HTTP API & client (`Router`, `api.mjs`):** CSRF-protected CRUD endpoints for reading, saving, and clearing the active builder draft(s).
  3. **Builder migration (`CampaignBuilderModal`):** Replace `localStorage`-only persistence with server-backed draft load/save (with optional one-time import/fallback from any existing `localStorage` draft).

---

### `@` Lines in the Player's Message (before Character Brain Task 13)

- **Reference:** `docs/superpowers/specs/2026-12-01-at-lines-design.md`
- **Status:** Brainstormed and design approved by the operator 2026-12-01. Runs before Character Brain Task 13.
  Plan not written yet. The operator expects to revise the design later.
- **Goal:** One player message carries several beats in the order written, using Zeta's `@` lines: `@:` or
  `@Narrator:` for narration, `@Name:` for the player, a cast member (present or away) or a walk-on. It replaces
  the `Narrator:` prefix, the hidden `<narration>` tags and the narration facts box. A line for someone away is
  known to her alone. The composer previews the server's beats 500 ms after typing pauses. Identical character
  names are refused on create and rename.

---

### Major Task #1 — Character Brain, Dreaming & Consolidation (Reply Tuning Project 2)

- **Reference:** `docs/CHARACTER-BRAIN-IDEA.md`, `docs/superpowers/specs/2026-11-25-reply-tuning-design.md` ("Project split")
- **Status:** Brainstormed and specified 2026-11-28. Design approved by the operator:
  `docs/superpowers/specs/2026-11-28-character-brain-design.md` (card lorebook, brain round started by hand with
  review, Director wants). It replaces the component list and sub-phases below: no per-turn Thinker; mood meters
  and off-screen ticks are listed there under "Later". Plan `docs/superpowers/plans/2026-11-28-character-brain.md`:
  Tasks 1-12 committed (Task 12, the Brain tab Round block, in `4aef901` and `ae96fe3`; not yet checked in the real
  app). Task 13 waits until `@` lines are done.
- **Goal:** Give characters persistent private mental continuity (goals, secrets, emotional state, subjective beliefs) rather than stateless turn-by-turn replies.
- **Core components:**
  1. **Persistent Mental State + Async Thinker Pass (Talker/Thinker split):** After a turn commits, a background Thinker pass updates a compact, budgeted per-character private state (current goals, hidden agendas, rolling `<subconscious>` summary) injected into that character's next Talker request without inflating history.
  2. **Mood & Disposition FSM:** Deterministic database-backed mood/relationship trackers (e.g., trust, alertness, disposition toward player and key cast) mapped to short behavioral directives injected into prompts to prevent bland agreeableness drift. Must coordinate cleanly with Scribe `relation to <Label>` facts.
  3. **Scene-Break Dreaming / Consolidation:** At scene changes or session breaks (plus manual trigger), distill each participating character's witnessed scene into 1–3 durable subjective beliefs, lessons, or grudges (distinct from objective Scribe facts; characters may hold biased or mistaken beliefs).
  4. **3-Layer Knowledge & Off-Screen World Ticks:** Layer 1 direct witnesses (done), Layer 2 explicit `told` chains (partially in Scribe), Layer 3 scene-break gossip/rumor spread and story-event-triggered off-screen updates for absent characters (triggered by scene/day transitions or manual button — never idle wall-clock daemons).
  5. **Turn Rollback Safety & Inspector Overrides:** Event-sourced or turn-keyed snapshots so editing, deleting, or regenerating a turn cleanly rewinds mental state, moods, and dreamed beliefs; full visibility and manual pinning/editing in the Inspector.
- **Explicit exclusions / deferrals from research notes:**
  - Tool-use memory (`recall_person`, `check_journal`) deferred due to poor function-calling reliability across unrestricted RP models and streaming latency overhead.
  - Note 2's flat 10-fact JSON overwrite schema does not replace Worlds' event-sourced Scribe Book (only its strict-cap and compact-XML principles carry over).
  - No wall-clock background timers that spend OpenRouter credits while idle or conflict with R2 sync.
- **Recommended sub-phases:**
  - `1A`: Turn-rollback-safe mental state store + async Thinker pass + Inspector view/overrides.
  - `1B`: Scene-break Dreaming / Consolidation into subjective beliefs.
  - `1C`: Deterministic Mood & Disposition FSM.
  - `1D`: Off-screen cast ticks & rumor/gossip propagation.

---

### Major Task #2 — Prompt Protocol System, Lorebooks & Pipeline Reliability (Includes Reply Tuning Project 3)

- **Reference:** `docs/PROMPTS-TO-CHECK.md`, `docs/superpowers/specs/2026-11-25-reply-tuning-design.md` ("Project split" #3)
- **Status:** Queued (prompt tuning informed by live playtesting).
- **Goal:** Make all LLM prompts inspectable/editable without code edits, add on-demand keyword world info, and harden every non-turn LLM pipeline.
- **Core components:**
  1. **Editable / Inspectable Prompt Protocol Templates:** UI and storage for viewing, tweaking, and resetting prompt templates across `Director`, `Narrator`, `CharacterBrain`, `Scribe`, `Pedant`, and `Muse` (plus live prompt refinements discovered during `Hero Gone` playtesting).
  2. **Lorebooks / Keyword-Triggered World Info:** Structured lore entries triggered by keywords in recent turns/scene state, injected under `RequestBudget` so world lore costs zero tokens until mentioned.
  3. **Pedant Reliability Fixes (`docs/PROMPTS-TO-CHECK.md`):**
     - Reject misspelling findings whose written name is already a known subject name/alias or does not appear in the reply.
     - Reject any contradiction/leak finding whose quoted text does not appear verbatim in the reply (blocks prompt-example copy hallucinations).
     - Optional dedicated model slot for Pedant (decoupled from Scribe if desired).
  4. **Scribe & Muse Pipeline Audit + Project 3 Book Pass:**
     - Audit `ScribeAnalyzer`, `ScribeService`, and `MuseService` prompts and parsers against real playtest logs.
     - Periodic scene-scoped book pass by a larger model (updating plot threads touched by a scene) and format-miss reformat retries.

---

### Major Task #3 — AI-Assisted Plot Builder & Zeta Plot/Chat Importer

- **Reference:** `zeta-dm-memory/scribe/scribe.user.js` (`@version 0.3.50`), `universe/seed-plots/` (`zeta-plot-chat-*.json`)
- **Status:** Queued.
- **Goal:** Eliminate manual campaign/cast setup and bring existing Zeta plots cleanly into Worlds.
- **Core components:**
  1. **Zeta Plot & Chat Importer:** CLI and/or UI importer for `zeta-plot-*.json` and `zeta-plot-chat-*.json` exports (distinct from full Scribe book exports handled by `scripts/seed-from-export.mjs`), handling unadopted plots, character lists, opening premises, and optional chat history import.
  2. **AI-Assisted Plot Builder Wizard:** Guided workflow + plot prompt protocol to generate campaign premise, world notes, opening scene, and initial 23-field `CharacterCard` drafts for review before saving.
  3. **Walk-On Promotion Wizard:** Promote recurring walk-on NPCs from `sceneState.activeWalkOns` into full cast members with AI-drafted cards seeded from turns where they appeared.

---

## Parked Backlog & Known Limits

- **Regenerate scene/witness retention (`docs/HANDOFF-2026-11-26-reply-tuning.md:32`):** On Regenerate, the player turn keeps its first plan's `sceneNumber` and `witnessIds`.
- **Zeta seeder malformed-subject guard (optional):** Warn or filter bogus `kind: null` fact-ID subjects (e.g. `F220`–`F226` from column-shifted Zeta Scribe logs) during `seed-from-export.mjs`.
- **Single-box regeneration & image generation:** Deferred from POC scope (`README.md`).
- **Model defaults tuning:** Revisit `src/openrouter/recommended-models.json` once live playtests identify the best cost/quality models per slot (especially larger-context Scribe/Pedant and Main character models).
