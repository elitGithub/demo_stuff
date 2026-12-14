# Worlds Major Tasks Ledger

Last updated: 2026-12-14 (Tell Scribe Placement, Composer Event Suggestions & Pedant Fuzzy Scoping complete [Tasks 1–2: `a35465f` + Task 2]; Unified Character Popup, Widescreen Modals & Dismissible Alerts complete [Tasks 1–3: `6e51420`, `fcfc9ab`, `220c944`]; Finding Source Context & Turn Jump complete [Tasks 1–2: `3c639d9`, `c56810b`]; Pedant Scoping, Output Cap & Non-Reasoning Scratchpad complete [Tasks 1–2]; Findings Actions, Beat Inline Editor Width, Book Tab Indicator & Alias Hygiene complete [Tasks 1–3: `18a4cd2`, `aefe4be` + Task 3]; RP #23 Ensemble Narrator Cast Handoff complete [Task 1: `3fc608c`]; Unified In-Memory SceneRoster, Explicit-Delta Director Presence & Scene Participant UI complete [Tasks 1–3: `9cc8cea`, `4bc60e0`, `a742fcb` + `Walk-on` -> `NPC` UI copy]; UI & Workspace Overhaul Phase 1: Playtest Reading UI, Image Avatars & Live HUD complete [Tasks 1–4]; OpenRouter Reasoning-Exhaustion 1-Shot Retry & Pedant Default `none` complete [`ee693a1`]; Multi-Model Refusal & Explicit-Content Routing complete [`440b279`])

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
| RP #18 Scribe / Pedant / Muse Pipeline, `Go on...` + `Include me`, `Suggest a reply`, Format-Miss Retries & Project 3 Book Pass (9 model/sampling slots `pedant`/`muse`/`bookPass`, schema v11 + `bookPassInterval`, shared budgeted `FormatRepair` across 6 structured stages, Solo+Ensemble `MuseService` + epistemically isolated `suggestPlayerReplies`, standalone `Go on...` + `Include me` turns, `BookPassService` + `ScribeOperationFilter` + `ScribeLogCore` `recordRead: false`, and full UI controls) | `docs/superpowers/specs/2026-12-11-rp18-pipeline-muse-bookpass-design.md`, `docs/superpowers/plans/2026-12-11-rp18-pipeline-muse-bookpass.md` | Done (Tasks 1–5) | `0230a03` + Task 5 |
| RP #22 Playtest Hygiene Pass 2 & Offline CLI R2 Sync (cast-alias collision guards, `DoorwaySceneRule` / `AntiLoopRule` / `PhysicalStateAndPropRule` prompt rules, 1-shot `SceneGate` Director re-plan with `ReplyLogAction.DirectorGateReplan`, paired relocation clamp & binding scene anchor, shared `R2CliSync`, `scripts/sync-r2.mjs`, opt-in `scripts/import-zeta-plot.mjs --sync`) | `docs/superpowers/specs/2026-12-12-rp22-playtest-hygiene-cli-sync-design.md`, `docs/superpowers/plans/2026-12-12-rp22-playtest-hygiene-cli-sync.md` | Done (Tasks 1–2) | `5ddab79` + Task 2 |
| Regenerate Scene & Witness Retention, Unified `encounter_npcs` `remote` Presence Tier & Zeta Seeder Guard (`SqliteStore.commitAssistantTurn` atomic `userTurnUpdate` + `scene_state_after_json` + selective `brain_reads` rewind, `TurnEngine` regenerate diff & conditional Scribe withdrawal, `ZetaSeeder.isMalformedFactIdSubject` `stderr` warning; `EncounterNpcPresence` enum + schema v12 `presence` column, `<npc_remote>` / `<remote_encounters>`, scene-change drop unless `<npc_stay>`, API `?presence=` pagination, Encounters/Scene UI & `@` autocomplete for remote NPCs) | `docs/superpowers/specs/2026-12-12-regenerate-witnesses-remote-npcs-seeder-guard-design.md`, `docs/superpowers/plans/2026-12-12-regenerate-witnesses-remote-npcs-seeder-guard.md` | Done (Tasks 1–3) | `8ebb673` |
| Multi-Model Refusal & Explicit-Content Routing (`ContentCeiling` & `RefusalPolicy` enums, optional `proseFallback` / `logicFallback` slots with blank-inherit semantics, schema v13, `RefusalDetector` across all 4 signals, `ContentRefusalError`, `RefusalStreamBuffer`, `RefusalRouter`, `ContentGuidance` calm fictional/editorial framing + `SceneStyle.Explicit` clamp, all prose & logic stage wiring with `FormatRepair` fallback re-budgeting, `beat_reset` SSE & UI controls) | `docs/superpowers/specs/2026-12-12-refusal-explicit-routing-design.md`, `docs/superpowers/plans/2026-12-12-refusal-explicit-routing.md` | Done (Tasks 1–4) | `440b279` |
| OpenRouter Reasoning-Exhaustion 1-Shot Retry & Pedant Default (`OpenRouterClient.#completeInternal` loop-guarded 1-shot `reasoning: none` retry on `finish_reason: length` + missing/blank visible content, exhausted-attempt `spend_log` & `ReplyLog` usage recording, `#isMandatoryReasoningError`, `pedant` default `reasoning: none` in `CampaignModelSettings` & `InspectorDrawer`) | `docs/superpowers/specs/2026-12-13-reasoning-exhaustion-retry-design.md`, `docs/superpowers/plans/2026-12-13-reasoning-exhaustion-retry.md` | Done (Task 1) | `ee693a1` |
| UI & Workspace Overhaul — Phase 1: Playtest Reading UI, Image Avatars & Live HUD (SQLite `character_avatars` schema v14 + `AvatarImage` magic-byte/SSRF validator + `ModelCatalog` v3 `output_modalities` + `OpenRouterClient.generateImage` + avatar HTTP API; messaging-app `ChatView` with Zeta-purple Player bubbles, left-aligned Cast NPC `avatarToken` cards, Walk-on pills, borderless Narrator prose, `SceneChangeSummary` inline scene dividers & mid-scene change pills, sticky `SceneRibbon`; collapsible desktop `Now` Live HUD, grouped 5-tab Ensemble / 4-tab Solo navigation, read-only `CharacterSheetModal`, Pedant `Override book` copy, Stage 3 fact focus; `AvatarPromptBuilder` + `AvatarEditorModal` Canvas 2D interactive Zoom & Crop, Upload/Paste & OpenRouter AI Portrait Generation) | `docs/superpowers/specs/2026-12-13-playtest-reading-ui-avatars-hud-design.md`, `docs/superpowers/plans/2026-12-13-playtest-reading-ui-avatars-hud.md` | Done (Tasks 1–4) | `7cfa9b5` |
| Warm Ink / Warm Paper Themes, Custom Scrollbars & Browser-Local Appearance Controls (`AppearancePrefs` `localStorage` Dark/Light theme, Clean Sans / Editorial Serif toggle, `14px`–`20px` adjustable prose font size, top-bar `#theme-toggle-btn`, Settings -> Appearance card outside `settingsForm`, full Warm Paper light-mode WCAG token suite, generous phone-first prose spacing, and `8px` arrowless theme-matched scrollbars) | `docs/superpowers/specs/2026-12-13-warm-themes-appearance-controls-design.md`, `docs/superpowers/plans/2026-12-13-warm-themes-appearance-controls.md` | Done (Task 1) | `c3699eb` |
| Unified Character Popup, Widescreen Desktop Modals, Drawer-Tabs Fix & Dismissible Alerts (Task 1 [`6e51420`]: crushed drawer-tabs `flex: 0 0 auto` fix, Ensemble `Encounters & Walk-ons` sub-tab label, widescreen `AvatarEditorModal` 820px side-by-side + sticky crop canvas / `CampaignModal` 900px 2-column pairs / compact `ConfirmModal` 460px, top-of-body `AvatarEditorModal` alerts with `FocusKeeper.reveal`, required markers, `aria-invalid` validation & 0-image-model catalog warning; Task 2 [`fcfc9ab`]: unified View/Edit `CharacterModal` in 1080px 2-column layout, single `Cast -> Open` action, `WorldsApp` wiring & deletion of `CharacterSheetModal.mjs`; Task 3 [`220c944`]: shared `AlertBanner` helper with `×` dismiss buttons, 5s `success` auto-dismiss & timer cleanup across top banners, `ComposerBar`, all Inspector tabs & modals, keeping neutral info/initial-load errors non-dismissible) | `docs/superpowers/specs/2026-12-13-unified-character-modal-widescreen-design.md`, `docs/superpowers/plans/2026-12-13-unified-character-modal-widescreen.md` | Done (Tasks 1–3) | `220c944` |
| Unified In-Memory SceneRoster, Explicit-Delta Director Presence & Scene Participant UI (Task 1 [`9cc8cea`]: `SceneRoster` domain engine, shared `EncounterNpcRoster` helpers & `npcReturns` name fallback, `tests/scene-roster.test.mjs`; Task 2 [`4bc60e0`]: deleted `sceneChanged` auto-wipes and `<present>`/`<remote>`/`<npc_stay>`, switched `EncounterNpcRoster`/`Director`/`TurnEngine` to unified `<scene_roster>`, explicit presence deltas, 1-shot `DirectorGateReplan` with isolated `needsFallbackAnchor`, `clampPairedRelocation` re-run, and Ensemble Narrator `Walk-on beats:` forwarding; Task 3 [`a742fcb`]: atomic `PATCH /api/campaigns/:id` `encounterNpcPresence` + `#requireIdleCampaign`, unified Cast + NPC `Participants` & inline `+ Add NPC` in `Edit scene`, full NPC presence controls and paginated `Absent (N)` in `Here Now` for Ensemble & Solo; follow-up: renamed user-facing `Walk-on` UI copy to `NPC` across `InspectorDrawer`, `ChatView`, `SceneRibbon`, `ComposerBar`) | `docs/superpowers/specs/2026-12-13-unified-scene-roster-design.md`, `docs/superpowers/plans/2026-12-13-unified-scene-roster.md` | Done (Tasks 1–3) | `a742fcb` + Copy pass |
| RP #23 Ensemble Narrator Cast Handoff (prompt-only Ensemble cast boundary & recency handoff: tightened `Director.Settings.EnsembleWalkOnIntentRule` & Ensemble `<narrator>` template against anonymous cast cues, tightened `Narrator` Rule 2 against anonymous/`@:` cast voicing, added `stageCastNames` option & `In-scene cast` handoff line inside Ensemble `[Stage note]` with walk-on-inclusive paragraph-total phrasing while keeping `ProseGuidance` `ReplyLength` targets untouched, wired canonical deduplicated `ensembleStageCastNames` through `TurnEngine` budget assembly and narrator payload) | `docs/superpowers/specs/2026-12-13-ensemble-narrator-cast-handoff-design.md`, `docs/superpowers/plans/2026-12-14-ensemble-narrator-cast-handoff.md`, `docs/RP-TUNING-LEDGER.md` | Done (Task 1) | `3fc608c` |
| Findings Actions, Beat Inline Editor Width, Book Tab Indicator & Alias Hygiene (Task 1 [`18a4cd2`]: `PedantService` `SecretLeak`-only `Told` guard, guaranteed `Ruled` overwrite across `Fixed`/`Build`/re-pinned/`Reported`/combine-collision paths; Task 2 [`aefe4be`]: `ScribeReplay` `Replaced` `aka` exclusion & `ScribeText.normaliseName` dedup, tightened `ScribeAnalyzer` `aka` rules, `ScribeOperationFilter` `Refine`/`Change`/`Fact`/`Alias` `aka` guards; Task 3: Fork 5 structured per-kind Findings cards & concise `PedantService` summaries, `.turn-card-editing` full-width `rows = 7` beat inline editor, top `Book` tab amber `.pending-dot` with `title`/`aria-label` & `.tab-btn` `overflow: hidden`) | `docs/superpowers/specs/2026-12-14-findings-editor-book-badge-fixes-design.md`, `docs/superpowers/plans/2026-12-14-findings-editor-book-badge-fixes.md` | Done (Tasks 1–3) | `18a4cd2`, `aefe4be` + Task 3 |
| Pedant Scoping, Output Cap & Non-Reasoning Scratchpad (Task 1 [`d093c4c`]: optional `maxReasoningHeadroom` ceiling in `OpenRouterClient` and `FormatRepair`; Task 2: `PedantService` scoped `LEDGER` preserving full `SUBJECT ROSTER` and `DOES NOT KNOW` `(hidden)` facts, stored-message `sceneNumber`/`sceneStateAfter` backfill on `beats`, `8,000`-char / `20`-turn / `MinRecentMessages: 2` / `sceneNumber`-bounded `RECENT MESSAGES`, `1,500`-token output cap + `1,500` headroom ceiling, and `reasoning: none`-only `<check>` scratchpad with closed-tag stripping & repair fallback) | `docs/superpowers/specs/2026-12-13-pedant-scoping-cap-scratchpad-design.md`, `docs/superpowers/plans/2026-12-13-pedant-scoping-cap-scratchpad.md` | Done (Tasks 1–2) | `d093c4c` + Task 2 |
| Finding Source Context & Turn Jump (Task 1 [`3c639d9`]: `FindingExcerpt` whole-word token matching & centered word-snapped excerpts, batched `SqliteStore.listFindings` `turns`/`beats` enrichment with zero schema changes; Task 2 [`c56810b`]: `Turn #N` jump button & per-kind excerpt rendering in `InspectorDrawer`, `ChatView.hasTurn`/`scrollToTurn`/`destroy` highlight ring across NPC/player/narrator cards, shared `#loadEarlierTurnsPage` 5-page auto-load jump & campaign-switch race guards in `WorldsApp`, theme tokens in `styles.css`) | `docs/superpowers/specs/2026-12-14-finding-source-context-turn-jump-design.md`, `docs/superpowers/plans/2026-12-14-finding-source-context-turn-jump.md` | Done (Tasks 1–2) | `c56810b` |
| Tell Scribe Placement, Composer Event Suggestions & Pedant Fuzzy Scoping (Task 1 [`a35465f`]: `PedantService` `FuzzyMentionMinLength: 5` & capitalized-token-only 1-edit fuzzy scan preserving case-insensitive exact mentions; Task 2: moved `Tell Scribe` above `Memory (Book)` with `Preview changes` / `Apply to book` labels, renamed `Suggest my reply` (`My reply ideas`) & added paired `Suggest event` (`Story event`) tray with mutual exclusion and `AbortController` in `ComposerBar` across Ensemble & Solo, removed buried Inspector/Glossary `Muse` panels) | `docs/superpowers/specs/2026-12-14-tell-scribe-composer-event-pedant-fuzzy-design.md`, `docs/superpowers/plans/2026-12-14-tell-scribe-composer-event-pedant-fuzzy.md` | Done (Tasks 1–2) | `a35465f` + Task 2 |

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
- **Collective Group NPC Entries (operator note 2026-12-13):** Support lightweight collective/group entries in `SceneRoster` (e.g., `"12 garrison guards"` alongside individual named walk-ons) acting as an optional presence cue to Director/Narrator (Ensemble & Solo) — "there are N people here, use them if relevant" — without inflating individual character rows; until dedicated group support ships, operators can represent retinues/groups as a single collective Walk-on NPC entry via **Edit scene -> + Add NPC**.

---

### UI & Workspace Overhaul — Phase 2: Builder Screen, Draft Sync & Direct Book Editing (`RP #14` + `RP #17`)

- **Reference:** `public/app.mjs`, `public/components/CampaignBuilderModal.mjs`, `public/components/InspectorDrawer.mjs`, `src/sync/WorldSync.mjs`
- **Status:** Deferred to Phase 2 by operator ruling on 2026-12-13 (waiting for exact Builder/Lorebook requirements after Phase 1 reading/HUD/avatar pass ships).
- **Scope remaining here:**
  - Campaign Builder as a dedicated screen (replacing the popup modal) + Step 3 Lorebook entries Remove-button alignment + auto-expand collapsed Step 4 `#builder-table-section` on table validation error.
  - SQLite-backed Campaign Builder drafts synced via Cloudflare R2 (`SchemaUpgrades`, bumping `sync_meta.local_change_seq`, replacing `localStorage`-only draft storage).
  - Direct Book Editing in Inspector (`RP #17`: edit text, toggle pinned/hidden, end/delete/bulk-delete subjects, facts, relations, threads without routing through an LLM) + one-click Pedant ruling revoke.
  - Deeper UI component deduplication (~30 repeated blocks found 2026-12-04).
  - Unified Solo/Ensemble `@Name:` speaker cards (deferred to a dedicated engine unification pass per 2026-12-13 ruling).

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

### Single-Box Regeneration & Image/Avatar Generation

- **Reference:** `README.md`, `src/engine/TurnEngine.mjs`, `public/components/ChatView.mjs`
- **Status:** Promoted from Parked Backlog to standalone task (ruled by operator 2026-12-11; deferred until after unified speaker cards and **UI & Workspace Overhaul**; not yet brainstormed/specified).
- **Goal:** Regenerate an individual speaker beat/box without rerunning the entire turn, and support image/avatar generation on character and speaker cards.

---

### Layer 3 Private-Thought vs. Public-Action Classifier

- **Reference:** `docs/superpowers/specs/2026-12-09-mind-reading-boundary-design.md`, `src/engine/PrivateThoughts.mjs`, `src/engine/TurnEngine.mjs`
- **Status:** Promoted from Parked Backlog to standalone task (ruled by operator 2026-12-11; not yet brainstormed/specified).
- **Goal:** Fast/decision-model classifier to separate unspoken private player thoughts from public actions automatically when not wrapped in `((...))`, if playtesting shows Layers 1–2 are not sufficient on their own.

---

## Parked Backlog & Known Limits

*(None — all prior parked items promoted to standalone tasks above on 2026-12-11.)*
