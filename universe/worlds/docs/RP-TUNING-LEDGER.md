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
| 5 | "Yes, and" prompt pass, negative rules & `playerOwnershipRule` tuning | 20+ negative/defensive rules (`C2` "not rewarded by default", refusal-heavy framing) + hardcoded `playerOwnershipRule` (`Narrator.mjs:112`) and `playerAgencyRule` (`Director.mjs:574`) produce defensive, clinical prose; Solo Director also still leaked quoted dialogue/prose on `4730f19c` (`local/model-replies.log:16256`). | **Next (Wave 3 Brainstorm)** |
| 6 | `CharacterBrain` native multi-turn chat history | `CharacterBrain` still sends 2 messages (`system` + XML `<history>` blob) instead of alternating `user`/`assistant` messages like `Narrator`. | **Next (Wave 3 Brainstorm)** |
| 7 | Story Drive Stage 4 (Ensemble persistent NPC records) | Ensemble walk-ons are still bare strings (`activeWalkOns`), unlike Solo's locked `encounter_npcs` (already specced in `docs/superpowers/specs/2026-12-05-story-drive-design.md`). | Queued |
| 8 | `PedantService` sanity guards & prompt tightening | `PedantService` (`src/scribe/PedantService.mjs:420-554`) does not verify `quote !== bookText` or that contradiction/misspelling quotes exist in the assistant reply; `hermes-4-405b` filed 28 false findings in a single playtest (~22 `Quote === Book` echoes + player-turn typo `"ahint"`). Needs both code guards and prompt tightening in its own focused wave. | Queued |
| 9 | Solo book prose & Ensemble cast isolation | Imported Solo openings carried synthetic `Mirra: ` prefixes into `assistant` history (`cydonia-24b` imitated `Mirra: *...*`); Solo-only rules `D10` and `N14` leaked into Ensemble prompts, causing Narrator to voice Mirra before Mirra's brain ran. | Done (2026-12-06, Wave 2 Task 1) |
| 10 | Ensemble `@Name:` walk-on splitting & separate beat cards | Ensemble Narrator walk-ons stayed inside the Narrator row and all beats rendered inside one shared `.turn-card`. Add `NarratorBeatSplitter` (`@Name:` / `@:`) and render one `.turn-card.beat-card` per speaker beat in Ensemble. | Done (2026-12-06, Wave 2 Tasks 2-3) |
| 11 | Per-campaign model & sampling settings + Global default editor | `models` and `sampling` were shared globally across campaigns, so editing Solo overwrote Ensemble. Move `models` + `sampling` per-campaign (`SchemaUpgrades` v5) with `Use defaults` reading from a `Global default editor`. | Done (2026-12-06, Wave 2 Tasks 4-5) |
| 12 | Chat readability contrast & prose typography | Italic `.beat-action` used dim `--text-muted` (`#8896ae`) on dark cards and `.beat-text` was small (`1.0625rem`). Raised text/border contrast tokens to WCAG AAA, moved `.beat-action` to `--text-secondary`, and bumped `.beat-text` to `1.1875rem`. | Done (2026-12-06) |
| 13 | Scribe transient-event `trait:` bloat | `hermes-4-405b` on Scribe filed one-off dialogue lines and single-turn actions as permanent `trait:` facts (`local/model-replies.log:16397-16449`), bloating `<story_state>` and feeding false positives to Pedant. | Queued |
| 14 | Multi-campaign workspace UX & modal overhaul | Operator note (2026-12-06): current UI is cumbersome for playing several campaigns at once and modals are painful to use. Schedule a dedicated UI design discussion once the underlying RP engine works cleanly. | Queued (post-engine) |

## Wave 3 Brainstorm Decisions (2026-12-07)

Scope: Ledger #5 ("Yes, and" prompt pass, negative rules & `playerOwnershipRule` / `playerAgencyRule`) + Ledger #6 (`CharacterBrain` native multi-turn chat history).

| Fork | Question | Decision |
|---|---|---|
| F1 | Scope: #5 alone vs #5 + #6 together | **#5 + #6 together** in Wave 3. |
| F2 | Default `<campaign_rules>` weight & framing (`roleplay-rules.json`) | **Option A + positive rewrite:** ~4–6 sharp, positively framed "yes, and" core rules enabled by default per stage; remaining guardrails kept switchable with `enabled: false` by default, with most negative rules rewritten into positive phrasing. |
| F3 | How existing campaigns pick up updated `roleplay-rules.json` defaults | **Option A:** Manual **Reset rules to defaults** button in Edit Campaign (loads defaults from `GET /api/protocol/defaults` into draft before Save; no automatic DB migration). |
| F4 | `playerOwnershipRule` / `playerAgencyRule` strictness vs "Yes, and" | **Option A:** Replace 60-word grammatical-subject ban with crisp 2-sentence plain-language agency boundary + explicit "Yes, and" lead in `Director`, `Narrator`, and `CharacterBrain` (may revisit soft Option B after playtesting). |
| F5 | `CharacterBrain` native multi-turn `assistant` history format (#6) | **Option A:** Full `<thoughts>...</thoughts>\n<reply>...</reply>\n<next>...</next>` when `mindPacket` exists, else `<reply>...</reply>`; all other speakers go in `user`. |
| F6 | `CharacterBrain` prose style (`*asterisks*` vs book prose) | **Option A + opt-in `*asterisk*` support:** Default `CharacterBrain` to continuous third-person book prose (matching Solo/Ensemble Narrator), keep `BeatTextFormatter` `*asterisk*` rendering, and include a switchable opt-in rule (`enabled: false` by default) to test standard `*asterisk*` RP styling per campaign. |
| F7 | Director prose-leak hardening & "Yes, and" steering placement | **Option A:** Add `WRONG`/`RIGHT` `<narrator>` beat-brief example + positive "Yes, and" rule in `Director.mjs`, and place a 1-sentence positive "Yes, and" cue in `<direction>` at the end of the final `user` message in `Narrator.mjs` and `CharacterBrain.mjs` (may revisit Depth-2 splicing later). |
