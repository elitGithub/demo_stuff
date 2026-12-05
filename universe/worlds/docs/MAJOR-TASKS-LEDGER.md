# Worlds Major Tasks Ledger

Last updated: 2026-12-05 (HEAD `2565222`)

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

---

## Upcoming Major Tasks

### Narrator Dialogue & Multi-Turn Chat History (remainder)

- **Reference:** `docs/superpowers/specs/2026-12-03-narrator-dialogue-design.md`, `docs/superpowers/plans/2026-12-03-narrator-dialogue.md`
- **Status:** Tasks 1–2 built (last `65b9e05`). Task 3 (Narrator length word and tag-only line strip, spec Decisions 5 and 8) not built.

---

### Story Drive (absorbs Role-Play Rules from Zeta Lorebooks)

- **Reference:** `docs/superpowers/specs/2026-12-05-story-drive-design.md` (approved 2026-12-05), which absorbs
  `docs/superpowers/specs/2026-11-30-roleplay-rules-design.md`.
- **Status:** Designed and approved 2026-12-05 after the Unchained Princess play-test ("didn't drive the story
  forward enough"). Built in five stages, one plan each: (1) rules protocol and tone, (2) clock, (3) scene facts,
  busy level and the encounter table with the gate, (4) NPC personality and Ensemble NPC records, (5) hooks. Plan 1
  being written.
- **Goal:** The story pushes forward from what is in the scene (NPCs with a saved personality), rolled encounters
  keyed to the scene, and the campaign's hooks; the Narrator expands on the player's line; time, scene facts and
  personalities stay true; each campaign's tone sits with its own scene style texts.

---

### Campaign Builder as a Dedicated Screen

- **Reference:** `public/components/CampaignBuilderModal.mjs`
- **Status:** Queued by the operator 2026-12-05 (not brainstormed/specified yet). The operator wants to get to it.
- **Goal:** Replace the Campaign Builder popup with its own screen.
- **Operator notes:**
  - Step 3 (Main Cast), "Lorebook entries" list: each entry's Remove button sits right after its text, so the
    buttons land at a different spot on every line. Entries must line up: text in one column, Remove buttons in one
    column (as the Speech examples rows already do).

---

### Encounter Regions

- **Reference:** `src/store/EncounterConfig.mjs`, `src/engine/EncounterRoller.mjs`, `campaigns.encounter_config_json`
  (`src/store/SchemaUpgrades.mjs:49-50`), Campaign Builder step 4 (World & Encounters)
- **Status:** Queued by the operator 2026-12-05 (not brainstormed/specified yet).
- **Today:** one encounter config per campaign: a region prompt, a forced relation, group size, and weighted
  species, genders, age brackets and stances. Encounters roll from that one table wherever the story is.
- **Goal:** Several regions per campaign, each with its own population and encounter mix. As the story moves, the
  current region changes and new encounters roll from its table. Operator's examples:
  - Starting location Havenport town: 70% human, 20% dwarves, 10% elves, so encounters are mostly human.
  - Frontier town Xamashu: equal split of beastkin, human, elf, half-elf and orc, so a different encounter mix.
- **Open for the brainstorm:** how the current region is chosen when the story moves.

---

### Large Encounter Groups (and Removing the Group Size Cap)

- **Reference:** `src/engine/EncounterRoller.mjs:249-272` (one slot per group member), `src/engine/Director.mjs:611-630`
  (the solo `ENCOUNTER ROLL` sends every slot; a request too big for the model fails the turn with "Mandatory prompt
  exceeds context budget"), `docs/encounter_engine.md` section 2 (background crowd as silent scenery, only
  Director-placed NPCs speak)
- **Status:** Queued by the operator 2026-12-05 (not brainstormed/specified yet); after Major Task #2. Not to be
  built before it is designed.
- **Goal (operator):** group size has no fixed ceiling: an army that arrives can be three thousand soldiers. Not all
  of them take turns. When a group is large, the Director narrows the turn to a logical area around the player,
  speaking turns are limited ("Limit speaking turns to up to something and summarize the rest"), and the Narrator
  says in summary what the rest of the group does.
- **The cap to remove (ruled 2026-12-05: "the condition shouldn't be in place"):** group size max is held to 12 with
  no recorded reason (solo campaign design `:289`, built in `4aef901`). It sits in four places:
  `EncounterConfig.Settings.MaxGroupSize` (`src/store/EncounterConfig.mjs:8`, checks `:121-141`), the generator's
  clamp (`src/generator/CampaignGeneratorService.mjs:622-632`), and the Builder and Encounters tab
  (`CampaignBuilderModal.mjs:175`, `:673-674`, `:1305-1326`, `:3491`, `:3507`; `EncountersTab.mjs:12`, `:253-254`,
  `:889`, `:903`, `:1090-1112`). The field's `max` does not stop typing past it, so the error only shows on save. The
  two screens hold the same check and messages word for word (reuse law: one shared helper when this is built).
- **Must be solved by the design, not by a new cap:** the roller builds one record per member in memory before the
  Director's budget check, so a typo like 100,000,000 would crash the server on every roll until fixed. Today the 12
  blocks that by accident. With the crowd design, the roller draws individual members only for those who act and
  passes the rest as a count.

---

### One Card per Speaker

- **Reference:** `docs/superpowers/specs/2026-12-03-narrator-dialogue-design.md` Fork 2 and Non-Goals (separate
  speaker boxes deferred; NPC and walk-on dialogue is woven into the one Narrator box)
- **Status:** Queued by the operator 2026-12-05 (not brainstormed/specified yet).
- **Goal (operator):** every speaker in a turn gets its own card, walk-ons and encounter NPCs included (operator's
  play-test 2026-12-05: Gorv the slaver's lines sit inside the Narrator's card). Needed for avatars with pictures
  and image generation later.

---

### Organizations and Factions Pages

- **Reference:** Campaign Builder step 4 "World Glossary", the per-campaign Glossary (Major Task #0)
- **Status:** Queued by the operator 2026-12-05 (not brainstormed/specified yet).
- **Operator's note:** the World Glossary is unclear and confusing. World organizations and factions matter to the
  story as much as the rest of the lore, so each needs its own page, as a character has (example: the setting's
  Adventurer's Guild).
- **Seen in the operator's screenshot (2026-12-05):** with guidance "Adventurer's Guild" and count 5, Generate
  Glossary produced an entry for Frost Stormcrown, the player, who already has a card. That entry's Aliases field
  holds the literal text "None".
- **Related:** Major Task #2 component 2 (world lorebooks); raise it in that brainstorm. Tavern Scenario Builder
  (checked 2026-12-05) gets its richness from setup material: a scenario outline with conflict points and hooks, a
  character note per card, lorebook entries of 2-5 paragraphs.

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

- **Character Brain later items (`docs/superpowers/specs/2026-11-28-character-brain-design.md`, "Later"):** a timer that starts rounds, saved thoughts as round input, a running record per character, a second draft of an empty card, mood or trust meters, off-screen life and rumour spreading, a campaign-wide direction, rounds for recurring characters.
- **Regenerate scene/witness retention (`docs/HANDOFF-2026-11-26-reply-tuning.md:32`):** On Regenerate, the player turn keeps its first plan's `sceneNumber` and `witnessIds`.
- **Zeta seeder malformed-subject guard (optional):** Warn or filter bogus `kind: null` fact-ID subjects (e.g. `F220`–`F226` from column-shifted Zeta Scribe logs) during `seed-from-export.mjs`.
- **Single-box regeneration & image generation:** Deferred from POC scope (`README.md`).
- **Model defaults tuning:** Revisit `src/openrouter/recommended-models.json` once live playtests identify the best cost/quality models per slot (especially larger-context Scribe/Pedant and Main character models).
- **Repeated blocks in the UI components:** about 30 blocks written word for word more than once (found 2026-12-04, not yet scheduled).
