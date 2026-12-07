# RP Tuning & Immersion Ledger

Created: 2026-12-06
Scope: `universe/worlds`
Baseline playtest: *The Unchained Princess* (`zeta-plot-chat-the-unchained-princess.json`), Turn 1 comparison against Zeta (`local/model-replies.log:4891-5369`).

## Active Model Setup (2026-12-06)

- **Solo playtest (`The Unchained Princess (Solo)`):** Narrator on `thedrummer/cydonia-24b-v4.1` (to be tuned with `temperature` + `min_p`).
- **Ensemble playtest (`The Unchained Princess (Zeta)`):** Prose slots swapped to `x-ai/grok-4.7`.
- **Director / Scribe / Pedant:** `nousresearch/hermes-4-405b`.

## Completed Foundation

| # | Item | Notes | Status |
|---|---|---|---|
| 0 | Zeta Plot Importer CLI (`scripts/import-zeta-plot.mjs`) | Imports `zeta-scribe-plot` v1 exports (`--no-parse`, `--with-history`, `--solo`, `--dry-run`, `--force`) into `createCampaignFromWizard` + `importTurns` + Scribe sync. | Done (2026-12-06) |

## Tracked Improvements

| # | Item | Problem Observed | Status |
|---|---|---|---|
| 1 | Stage sampling controls (`temperature`, `min_p`) | No engine caller passes `temperature` and `OpenRouterClient` does not send `min_p`; `cydonia-24b-v4.1` ran at provider default `temperature: 1.0` and emitted word salad (`"Bolt replins"`, `"let himstick"`, broken tags). | Done (2026-12-06, Wave 1 Tasks 1-2) |
| 2 | Ensemble Narrator history bleed | Ensemble Narrator received `assistant` history turns prefixed with `Mirra: *...*`, causing Narrator to impersonate Mirra (`Mirra: *Her head tilts...*`) before Mirra's `CharacterBrain` ran (Mirra spoke twice). | Done (2026-12-06, Wave 1 Task 3) |
| 3 | Director dialogue leak & Ensemble ambience | Solo Director wrote verbatim dialogue inside `<narrator>` (`"Another gawker, then,"`), making Narrator say `"she continues"`. Ensemble Director skipped walk-ons/ambience (empty Slaver's Hall, no slaver) and Ensemble skipped Narrator on turns without `<narrator>`. | Done (2026-12-06, Wave 1 Task 3) |
| 4 | Premise & public card-filing secret leaks | `<campaign>` leaked player-only guild-tip info into Mirra's turn (`"the 'exceptional one'"`), and card `features` (hidden rune tattoos under armor) were filed as public Scribe facts visible to Mirra on Turn 1. | Queued |
| 5 | "Yes, and" prompt pass, negative rules & `playerOwnershipRule` tuning | 20+ negative/defensive rules (`C2` "not rewarded by default", refusal-heavy framing) + hardcoded `playerOwnershipRule` (`Narrator.mjs:112`) and `playerAgencyRule` (`Director.mjs:574`) produce defensive, clinical prose; Solo Director also still leaked quoted dialogue/prose on `4730f19c` (`local/model-replies.log:16256`). | **Next (Wave 3 Spec)** |
| 6 | `CharacterBrain` native multi-turn chat history | `CharacterBrain` still sends 2 messages (`system` + XML `<history>` blob) instead of alternating `user`/`assistant` messages like `Narrator`. | **Next (Wave 3 Spec)** |
| 7 | Story Drive Stage 4 (Ensemble persistent NPC records) | Ensemble walk-ons are still bare strings (`activeWalkOns`), unlike Solo's locked `encounter_npcs` (already specced in `docs/superpowers/specs/2026-12-05-story-drive-design.md`). | Queued |
| 8 | `PedantService` sanity guards & prompt tightening | `PedantService` (`src/scribe/PedantService.mjs:422-450, 531-555`) checks verbatim reply presence for `LEAKS` (`:483-508`) but does ZERO quote/echo/existence verification for `CONTRADICTIONS` or `MISSPELLINGS`; `hermes-4-405b` filed 28 false findings (~22 `Quote === Book` echoes + player-turn typo `"ahint"`) and synthetic `"X" vs "Y"` non-contradictions on passing `condition` facts (e.g., Book: `"raw band at her wrist"` vs Quote: `"\"raw band at her wrist\" vs \"freed wrist turns over once, slow, as if testing whether the air would hold it\""`). Needs code guards (verbatim reply match, `quote !== bookText`, skip known aliases/non-reply misspellings, edit-distance target check), prompt tightening, and bulk "Dismiss all" in Inspector. | Done (2026-12-07) |
| 9 | Solo book prose & Ensemble cast isolation | Imported Solo openings carried synthetic `Mirra: ` prefixes into `assistant` history (`cydonia-24b` imitated `Mirra: *...*`); Solo-only rules `D10` and `N14` leaked into Ensemble prompts, causing Narrator to voice Mirra before Mirra's brain ran. | Done (2026-12-06, Wave 2 Task 1) |
| 10 | Ensemble `@Name:` walk-on splitting & separate beat cards | Ensemble Narrator walk-ons stayed inside the Narrator row and all beats rendered inside one shared `.turn-card`. Add `NarratorBeatSplitter` (`@Name:` / `@:`) and render one `.turn-card.beat-card` per speaker beat in Ensemble. | Done (2026-12-06, Wave 2 Tasks 2-3) |
| 11 | Per-campaign model & sampling settings + Global default editor | `models` and `sampling` were shared globally across campaigns, so editing Solo overwrote Ensemble. Move `models` + `sampling` per-campaign (`SchemaUpgrades` v5) with `Use defaults` reading from a `Global default editor`. | Done (2026-12-06, Wave 2 Tasks 4-5) |
| 12 | Chat readability contrast & prose typography | Italic `.beat-action` used dim `--text-muted` (`#8896ae`) on dark cards and `.beat-text` was small (`1.0625rem`). Raised text/border contrast tokens to WCAG AAA, moved `.beat-action` to `--text-secondary`, and bumped `.beat-text` to `1.1875rem`. | Done (2026-12-06) |
| 13 | Scribe transient-event `trait:` bloat | `hermes-4-405b` on Scribe filed one-off dialogue lines and single-turn actions as permanent `trait:` facts (`local/model-replies.log:16397-16449`) and fleeting surface descriptions (`"raw band at her wrist"`) as `condition:` facts, bloating `<story_state>` and feeding false positives to Pedant. | Done (2026-12-07) |
| 14 | Multi-campaign workspace UX & modal overhaul | Operator note (2026-12-06): current UI is cumbersome for playing several campaigns at once and modals are painful to use. Schedule a dedicated UI design discussion once the underlying RP engine works cleanly. | Queued (post-engine) |
| 15 | Enterprise prose engine core (State & Intent Director, tagless Narrator, clean story stream, unclamped `SceneStyle`) | Playtests (`local/model-replies.log`) showed short, clipped replies with no wiggle room: Director scripted micro-gestures and clamped `length="short"`, `SceneStyle` (`tension`/`banter`) demanded brevity/withholding, `<narration>` XML wrapped every Narrator turn, and state XML sandwiched `<this_turn>` in the final `user` message. | **Next (Wave 3 Spec)** |
| 16 | Per-campaign prose controls & OpenRouter reasoning/anti-repetition sampling | Reasoning models (`x-ai/grok-4.7`, `google/gemini-4-hydrogen`) burned 1,264–8,000 hidden thinking tokens (including exhausting all 8,000 output tokens on Scribe with `content: null` and `finish_reason: "length"`), motifs echoed across consecutive turns (`"winter-glass eyes"`, `"Keys tick"`, `"the way a man/woman..."`), and campaigns lack user-selectable Reply Length, POV, Tense, and Prose Sample controls. | **Queued (Wave 4 — Locked Decisions)** |
| 17 | Direct Book Editing in Inspector (Subjects, Facts, Relations, Threads) | Inspector Book tab (`public/components/InspectorDrawer.mjs`) is read-only + "Tell Scribe" LLM rewrite. When Scribe mangles facts (`F409`–`F415` grafting murderess attributes onto Mirra) or creates junk subjects (`F174`–`F213`), the operator cannot directly edit text, toggle pinned/hidden, end/delete entries, or bulk-delete junk without routing through an LLM. | Parked (post-Wave 4) |
| 18 | Scribe/Pedant model defaults & SillyTavern-style multi-model flow | `nousresearch/hermes-4-405b` (still default for `director`/`brainRound` in `src/openrouter/recommended-models.json`) failed basic schema compliance, filed single-turn gestures as traits, and flagged agreeing quotes as Pedant contradictions (`local/model-replies.log:35238-38045`). Remove `hermes-4-405b` from defaults and evaluate a multi-model flow (e.g. uncensored extractor + strict Stage-2 contradiction verifier / refusal fallback). | Parked (post-Wave 4) |

## Pedant & Scribe Hygiene Brainstorm Decisions (2026-12-07 — Scheduled Ahead of Wave 3)

Scope: Ledger #8 (`PedantService` sanity guards, prompt tightening & bulk dismiss) + Ledger #13 (`ScribeAnalyzer` transient `trait:`/`condition:` bloat). Spec: `docs/superpowers/specs/2026-12-07-pedant-scribe-hygiene-design.md`.

| Fork | Question | Decision |
|---|---|---|
| P1 | Fact categories eligible for Pedant `CONTRADICTIONS` | **Option A:** Exclude `Passing` (`condition`) from Pedant contradiction checks (keep hidden `condition` facts eligible for `LEAKS` only); keep `Fixed`, `Moving`, and `List` eligible under strict mutually-exclusive contradiction rules. |
| P2 | Deterministic code guards in `PedantService` | **Option A (Full Guard Suite):** `CONTRADICTIONS` must reject `Passing` facts, require `quote` (outer quotes stripped) to appear verbatim or by normalized word sequence in the assistant reply, and reject `Quote === Book` echoes (identical or verbatim sub-phrase of `bookText`). `MISSPELLINGS` must appear as whole words in the assistant reply, must not match any known subject/character name or alias, and must resemble at least one name/alias of the intended subject via bounded Levenshtein distance. |
| P3 | Scribe transient-event bloat (`ScribeAnalyzer.mjs`) | **Option A (Prompt Tightening + Anti-Bloat Examples):** Narrow `condition` to material multi-scene states (wounds, injuries, illness, bindings/shackles, intoxication, notable current outfit) — drop `"a mood"`, `"flushed cheeks"`, and fleeting marks/postures; tighten `trait` with concrete wrong examples (one-off dialogue, offers/haggling, single-turn reactions); keep Scribe replay parsing untouched. |
| P4 | Clearing existing open junk findings | **Option A:** Add `POST /api/campaigns/:id/findings/dismiss-all` (CSRF-protected, idle-campaign guarded) and a **Dismiss all** button in the Inspector Findings tab backed by `ConfirmModal`. |

## Wave 3 Brainstorm Decisions (2026-12-07, Revised for Enterprise Prose Core)

Scope: Ledger #5 ("Yes, and" prompt pass, negative rules & `playerOwnershipRule` / `playerAgencyRule`) + Ledger #6 (`CharacterBrain` native multi-turn chat history) + Ledger #15 (State & Intent Director, tagless `Narrator`, clean story stream, unclamped `SceneStyle`, default Third-Person Past + Detailed length guidance).

| Fork | Question | Decision |
|---|---|---|
| F1 | Scope & Wave Packaging | **Split Wave 3 (Engine Core) + Wave 4 (Controls/UI & Sampling):** Wave 3 covers #5 + #6 + #15 (all engine-core prose upgrades with zero new DB columns); Wave 4 (#16) adds schema/UI prose controls and OpenRouter reasoning/anti-repetition sampling. |
| F2 | Default `<campaign_rules>` weight & framing (`roleplay-rules.json`) | **Option A + positive rewrite:** ~4–6 sharp, positively framed "yes, and" core rules enabled by default per stage; remaining guardrails kept switchable with `enabled: false` by default, with most negative rules rewritten into positive phrasing. |
| F3 | How existing campaigns pick up updated `roleplay-rules.json` & `SceneStyle.Defaults` | **Option A:** Manual **Reset rules to defaults** and **Reset scene styles to defaults** buttons in Edit Campaign (load defaults from `GET /api/protocol/defaults` into draft before Save; no automatic DB migration). |
| F4 | `playerOwnershipRule` / `playerAgencyRule` strictness vs "Yes, and" | **Option A:** Replace 60-word grammatical-subject ban with crisp 2-sentence plain-language agency boundary + explicit "Yes, and" lead in `Director`, `Narrator`, and `CharacterBrain`. |
| F5 | `CharacterBrain` native multi-turn `assistant` history format & `<thoughts>` (#6, Revised) | **Option A (Light `<thoughts>` + clean older history):** Cap `<thoughts>` to 1–2 punchy lines; in `assistant` history, emit full `<thoughts>/<reply>/<next>` only on the character's **most recent** own beat (when `mindPacket` exists) to anchor output shape, and emit clean `<reply>...</reply>` (no `<thoughts>`/`<next>`) on all earlier own beats to prevent internal-monologue bleed. All other witnessed speakers go in `user`. |
| F6 | `CharacterBrain` prose style & voice priming | **Option A + few-shot voice priming:** Default `CharacterBrain` to continuous third-person past book prose (matching `Narrator`), preserve `BeatTextFormatter` `*asterisk*` rendering with opt-in rule `C13` (`enabled: false`), and wire `card.speechExamples` as a native few-shot voice-calibration `user`/`assistant` pair before live history (instead of flat text in `system`). |
| F7 | Director leash over prose (#15) | **Option A (State & Intent Director):** Director owns scene, clock, presence, encounters, routing, and an optional 1-line macro **intent/hook** — never micro-choreography/gestures, never quoted dialogue/prose (`WRONG`/`RIGHT` examples included), and drop `length="short|medium|long"` from Director prompts and responder DTOs. |
| F8 | `Narrator` XML wrappers & `ReplyStream` (#15) | **Option A (Tagless `Narrator`):** Remove `<narration>...</narration>` from `Narrator` history and output contract; `ReplyStream.run` supports pass-through streaming (`splitterOptions: null`); `Narrator.narrate` still strips accidental `<narration>` wrappers on finalize. Keep `@Name:`/`@:` for Ensemble walk-on splitting. |
| F9 | Reply length & `SceneStyle` unclamping (#15) | **Option A (Unclamped styles + Detailed default):** Rewrite `SceneStyle.Defaults` (`tension`, `banter`, etc.) to steer mood and texture only — never brevity or stalling. Bake generous `Detailed` pacing/expansion guidance (3–5 full paragraphs in Solo, 2–3 per Ensemble beat; explicit permission to advance 1–2 beats with grounded props, movement, and NPC follow-through) and **Third-person Past** book-prose default into `Narrator` and `CharacterBrain` (made configurable per campaign in Wave 4). |
| F10 | Clean story stream layout (#15) | **Option A (State in `system`, clean `user` turn):** Move reference state blocks (`<scene_state>`, `<active_encounters>`, `<glossary>`, `<story_state>`, `<portrayal>`) out of the final `user` turn into `system`. Send `thisTurn` as clean un-wrapped `user` dialogue/prose, preceded by a compact `[Stage note]` block (tone, clock change, Director macro intent, length + "Yes, and" cue) so the player's actual words sit directly before generation. |

## Wave 4 Locked Brainstorm Decisions (2026-12-07 — Queued After Wave 3)

Scope: Ledger #16 (Per-campaign prose controls & OpenRouter reasoning/anti-repetition sampling).

| Item | Decision |
|---|---|
| Per-campaign Prose Controls (schema + Builder/Edit Campaign UI) | Add **Reply Length** (`Compact` / `Standard` / `Detailed` / `Novelistic`, default `Detailed`), **POV** (`Third person` / `Second person`, default `Third person`), **Tense** (`Past` / `Present`, default `Past`), and optional **Prose Sample** (1–2 paragraph style exemplar for `Narrator`). |
| Per-slot Reasoning Suppression (`CampaignModelSettings` + `OpenRouterClient` + `InspectorDrawer`) | Add per-slot OpenRouter `reasoning` control defaulting prose slots (`composer`, `main`, `recurring`) to off/minimal so reasoning models stop burning thousands of hidden thinking tokens on RP turns. |
| Per-slot Anti-Repetition Sampling (`CampaignModelSettings` + `OpenRouterClient` + `InspectorDrawer`) | Add per-slot `frequencyPenalty` and `presencePenalty` defaulting gently to `0.15` / `0.15` on prose slots (`composer`, `main`, `recurring`) and `null` on logic slots (`director`, `scribe`, `brainRound`). |
