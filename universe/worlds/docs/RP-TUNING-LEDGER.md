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
| 1 | Stage sampling controls (`temperature`, `min_p`) | No engine caller passes `temperature` and `OpenRouterClient` does not send `min_p`; `cydonia-24b-v4.1` ran at provider default `temperature: 1.0` and emitted word salad (`"Bolt replins"`, `"let himstick"`, broken tags). | **Next (Wave 1 — Brainstorming)** |
| 2 | Ensemble Narrator history bleed | Ensemble Narrator received `assistant` history turns prefixed with `Mirra: *...*`, causing Narrator to impersonate Mirra (`Mirra: *Her head tilts...*`) before Mirra's `CharacterBrain` ran (Mirra spoke twice). | **Next (Wave 1 — Brainstorming)** |
| 3 | Director dialogue leak & Ensemble ambience | Solo Director wrote verbatim dialogue inside `<narrator>` (`"Another gawker, then,"`), making Narrator say `"she continues"`. Ensemble Director skipped walk-ons/ambience (empty Slaver's Hall, no slaver) and Ensemble skipped Narrator on turns without `<narrator>`. | **Next (Wave 1 — Brainstorming)** |
| 4 | Premise & public card-filing secret leaks | `<campaign>` leaked player-only guild-tip info into Mirra's turn (`"the 'exceptional one'"`), and card `features` (hidden rune tattoos under armor) were filed as public Scribe facts visible to Mirra on Turn 1. | Queued |
| 5 | Negative rules & `playerOwnershipRule` tuning | 20+ negative rules + hardcoded `playerOwnershipRule` (`Narrator.mjs:112`) and `playerAgencyRule` (`Director.mjs:574`) produce defensive, clinical prose. | Queued |
| 6 | `CharacterBrain` native multi-turn chat history | `CharacterBrain` still sends 2 messages (`system` + XML `<history>` blob) instead of alternating `user`/`assistant` messages like `Narrator`. | Queued |
| 7 | Story Drive Stage 4 (Ensemble persistent NPC records) | Ensemble walk-ons are still bare strings (`activeWalkOns`), unlike Solo's locked `encounter_npcs` (already specced in `docs/superpowers/specs/2026-12-05-story-drive-design.md`). | Queued |
| 8 | `PedantService` sanity guards | `PedantService` (`src/scribe/PedantService.mjs:420-550`) does not verify `quote !== bookText` or that contradiction/misspelling quotes exist in the reply, letting weak models file verbatim book echoes and random words as findings. | Queued |
