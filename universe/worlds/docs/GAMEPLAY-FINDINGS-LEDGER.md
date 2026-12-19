# Gameplay Findings Ledger (Found During Play)

Created: 2026-12-17
Scope: `universe/worlds`

Separate observation log for defects, model quirks, and continuity leaks spotted during live playtests. Track recurrence counts and turn evidence here before promoting items to brainstorms or `docs/RP-TUNING-LEDGER.md` / `docs/MAJOR-TASKS-LEDGER.md`.

## Summary Table

| ID | Area | Finding | Hits | Last Seen | Status |
|---|---|---|---:|---|---|
| GF-01 | Scribe / BookPass | Stale `belonging` (`List`) facts survive after items are split, moved, or spent | 1 | 2026-12-17 (`6cc6fbfa` `#176` -> `#208`/`#210`) | Done (`RP #36`: `f2fff37`, `73c3820`, `b80aa20`, `801ddac` + Task 4) |
| GF-02 | BookPass / OpenRouter | `book_pass` exhausts `maxTokens: 4500` on `deepseek/deepseek-v4.1-flash-1214` at `reasoning: low` | 3 | 2026-12-17 (`6cc6fbfa` `#203` x2, `#208`) | Done (`RP #36`: `73c3820`, `b80aa20`) |
| GF-03 | Scribe / BookPass | Premature thread close, duplicate facts, stale locations/conditions, and one-off `ability` bloat | 2 | 2026-12-17 (`6cc6fbfa` `#208`, `#210`) | Done (`RP #36`: `f2fff37`, `73c3820`, `b80aa20`) |
| GF-04 | BrainRound / BookPass | Premature secret knowledge leak & stale want in scene-end `brain_round` | 1 | 2026-12-17 (`6cc6fbfa` `#208` Lysandra) | Watching (queued: full system pass) |
| GF-05 | Narrator / BeatSplitter | Ensemble Narrator emits raw walk-on handles (`@handle:`) on fresh scenes | 1 | 2026-12-17 (`6cc6fbfa` `#203` first run) | Watching (queued: full system pass) |
| GF-06 | Director / SceneGate | `SceneGate` silently drops over-length Director `<fact>` entries (`invalid_text`) | 2 | 2026-12-17 (`6cc6fbfa` `#203` rerun, `#208`) | Watching (queued: full system pass) |
| GF-07 | Director / Model | `deepseek/deepseek-v4.1-flash-1017` Director loops beats, invents handles, and skips cast | 2 | 2026-12-17 (`6cc6fbfa` `#202`, `#203` first run) | Watching |
| GF-08 | CharacterBrain / Model | `deepseek/deepseek-v4.1-flash-1214` omits `<thoughts>`/`<reply>` tags, slips disguise alias, or stalls | 3 | 2026-12-17 (`6cc6fbfa` `#204`, `#208`, `#210`) | Watching |
| GF-09 | WorldStateMigration / Budget | `WorldStateMigrationService.preview` truncates mid-JSON (`finishReason: length`) on 58-fact campaign and reports generic `"invalid JSON"` | 1 | 2026-12-18 (`6cc6fbfa` `#265`) | Fixed in code (`RP #37`: `c5e2b93`..`fa091e7`); live smoke check pending |
| GF-10 | BrainRound / Summary parser | `brain_summary` replies written as one paragraph are discarded (`"<Name>'s older turns could not be summarised."`) | 3 | 2026-12-18 (`6cc6fbfa` `#274` scene-end + regenerate) | Fixed in code (`RP #38`, commit-ready 2026-12-19); not yet seen live |

---

## Detailed Log

### GF-01 — Stale `belonging` (`List`) facts survive after items are split, moved, or spent
- **Status:** Done (`RP #36`: `f2fff37`, `73c3820`, `b80aa20`, `801ddac` + Task 4)
- **Hits:** 1
- **Root cause:** `belonging` is a multi-valued `List` category (`src/scribe/ScribeCategory.mjs:33`), so filing new belongings appends without retiring old ones. Retiring requires an explicit `ENDED:` row in `=== CHANGES`. `ScribeAnalyzer.mjs:195` only gives `"loses a belonging"` (not split/spent/moved/stored), `BookPassService.mjs:120` rule 2 does not mention belongings at all, and rule 6 (`:124`) restricts edits to citing a `#n` from the closing scene—leaving no later mechanism to reconcile contradictory ledger pairs.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#176` -> `#208` / `#210`** (`local/reply-logs/finally-unsealed-6cc6fbfa.jsonl:69,72,75,83`): Scribe filed `F618` (150 silver in Frost's void) and `F626` (50 silver in Lysandra's pouch) on `#176` without ending `F575` (`three hundred replicated silver sovereigns piled on the attic wash-stand, spilling against the stone pitcher`, `#154`). On `#208`, Narrator rendered the 300 coins back by the pitcher from `<story_state>`, Pedant passed it as canon (`F575` still active), and `#210` Director copied the pile into `<situation>`.

### GF-02 — `book_pass` exhausts `maxTokens: 4500` on `deepseek/deepseek-v4.1-flash-1214` at `reasoning: low`
- **Status:** Done (`RP #36`: `73c3820`, `b80aa20`)
- **Hits:** 3
- **Root cause:** Every scene-end `book_pass` on `deepseek/deepseek-v4.1-flash-1214` with `reasoning: low` and `maxTokens: 4500` spent all 4,500 completion tokens on hidden reasoning (`content: null`, `finishReason: length`), forcing `reasoning_fallback` (`reasoning: none`, `maxTokens: 2500`). Adds ~12–49s wasted latency per scene cut and degrades `book_pass` audit quality (feeds `GF-03` and `GF-04`).
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#203` (first run)** (`finally-unsealed-6cc6fbfa.jsonl:38`, `worlds.log`): 48.7s wasted, `reasoning_tokens: 4500`, fell back to `reasoning: none`.
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#203` (rerun)** (`finally-unsealed-6cc6fbfa.jsonl:55`, `worlds.log`): 44.8s wasted, `reasoning_tokens: 4500`, fell back to `reasoning: none`.
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#208`** (`finally-unsealed-6cc6fbfa.jsonl:76`, `worlds.log`): 11.7s wasted, `reasoning_tokens: 4500`, fell back to `reasoning: none` (32.0s).

### GF-03 — Premature thread close, duplicate facts, stale locations/conditions, and one-off `ability` bloat
- **Status:** Done (`RP #36`: `f2fff37`, `73c3820`, `b80aa20`)
- **Hits:** 2
- **Root cause:** `book_pass` running on `reasoning: none` fallback (after `GF-02`) re-filed facts already added during the scene and closed an active time-gated thread prematurely. Per-turn Scribe (`deepseek/deepseek-v4.1-flash-1017`) also filed one-off conversational remarks as permanent `ability` facts, and older `location`/`condition`/`ability` entries accumulated without cleanup.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#208` `book_pass`** (`finally-unsealed-6cc6fbfa.jsonl:77`): Prematurely closed `T179` (*Garrow's tally-board did not come up short*) before the second bell even rang (while `#208`–`#210` actively revolved around the second-bell count), and duplicated Frost's writ-swap `ability` and Garrow's unclaimed-chit `trait` already filed on `#206`. Active ledger on `#208` also showed 4 near-identical copies of Frost's obscurity-field `ability`, stale `location` entries (`Glass-Fissure Vault`, `silt-crusher's den`), and stale `condition` (`visibly atrophied and emaciated`).
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#210` Scribe** (`finally-unsealed-6cc6fbfa.jsonl:87`): Filed two one-off Taryn lines (aging vellum in flour/ash; Guild finder's fee rule) as permanent `ability` facts, and emitted 4 `ENDED` rows with glued `(#207)` citations (tolerated by `RP #33`).

### GF-04 — Premature secret knowledge leak & stale want in scene-end `brain_round`
- **Status:** Watching
- **Hits:** 1
- **Root cause:** Two leaks on Scene 13 close (`#203`–`#206`): (1) Turn `#208` `book_pass` wrongly emitted `TOLD` on `F768` (`Marillion Gorge writ`) for Lysandra and Taryn on `#206` before Frost revealed it in `#207`; (2) `brain_round` received Frost's raw `#205` stealth narration verbatim (`"heavy vellum bearing the cracked red wax of three stars. The Marillion Gorge... quiet nudging of probabilities"`).
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#208` `brain_round` (Lysandra, `deepseek/deepseek-v4.1-flash-1017`)** (`finally-unsealed-6cc6fbfa.jsonl:78`): Added `<add kind="knowledge" about="the Marillion Gorge writ">` naming the Marillion Gorge writ, three stars, and Frost's probability nudge inside Scene 13 memory (before `#207`), and replaced `e24` with a stale want (*"Get the brute-glands onto Corve's scales"*—after Corve's shop was already done and charmed in `#193`).

### GF-05 — Ensemble Narrator emits raw walk-on handles (`@handle:`) on fresh scenes
- **Status:** Watching
- **Hits:** 1
- **Root cause:** On `scene changed="yes"`, Narrator has empty `historyMessages` (no prior `@Display Name:` examples). Prompts expose handles in `Walk-on beats:` (`TurnEngine.mjs:3345-3353`: `- Mab Fenwick (guild-porter-mab):`) and `<active_encounters>` (`[handle: guild-porter-mab]`), and `NarratorBeatSplitter.mjs:291-300` stores `@Label:` verbatim as `speakerName` without resolving handles back to display names.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#203` (first run, `deepseek/deepseek-v4.1-flash-1214`, `reasoning: minimal`)** (`finally-unsealed-6cc6fbfa.jsonl:36,49`): Emitted `@guild-porter-mab:`, `@chit-writer-osk:`, `@perrin-voss:` as beat headers; committed and rendered as raw slugs. Did not recur on `#203` rerun–`#208` after switching Composer to `reasoning: low`.

### GF-06 — `SceneGate` silently drops over-length Director `<fact>` entries (`invalid_text`)
- **Status:** Watching
- **Hits:** 2
- **Root cause:** `google/gemini-4-argon` writes detailed multi-clause `<fact>` sentences (~245–275 chars) that exceed `SceneGate`'s fact text length limit; `SceneGate` rejects them (`invalid_text`) and drops the fact without triggering a replan.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#203` rerun** (`finally-unsealed-6cc6fbfa.jsonl:50`, `worlds.log`): `scullery-entry` (272 chars) rejected with `invalid_text`.
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#208`** (`finally-unsealed-6cc6fbfa.jsonl:71`, `worlds.log`): `marillion_writ_revealed` (247 chars) rejected with `invalid_text`.

### GF-07 — `deepseek/deepseek-v4.1-flash-1017` Director loops beats, invents handles, and skips cast
- **Status:** Watching (model note; mitigated by switching Director to `google/gemini-4-argon`, which costs `~$0.085/turn` vs `~$0.0016/turn`)
- **Hits:** 2
- **Root cause:** Model quality failure at `reasoning: minimal` on dense Ensemble state.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#202`** (`finally-unsealed-6cc6fbfa.jsonl:28-29`, `worlds.log`): Emitted unknown handle `osk-tandy` (instead of `chit-writer-osk`) and blocked `<fact_drop key="frost-unremarked"/>`, triggering `director_gate_replan`.
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#203` (first run)** (`finally-unsealed-6cc6fbfa.jsonl:35,49`): Repeated Turn `#202`'s Mab (Garrow deaf ear / head-count groat) and Osk (writeman chit / six silver) beats verbatim despite `#202` being in its prompt, and routed 0 cast responders (`responders: []`) / 3 walk-ons. (Note: even `google/gemini-4-argon` on `#203` rerun had one minor Mab arrival reminder echo, but advanced the scene cleanly.)

### GF-08 — `CharacterBrain` (`deepseek/deepseek-v4.1-flash-1214`) omits `<thoughts>`/`<reply>` tags, slips disguise alias, or stalls
- **Status:** Watching
- **Hits:** 3
- **Root cause:** Minor format/model drift on `deepseek/deepseek-v4.1-flash-1214` (`reasoning: low`) and occasional upstream latency spikes.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#204` Taryn** (`finally-unsealed-6cc6fbfa.jsonl:60`): Upstream stall of `31.5s` (normal `3–5s`).
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#208` Lysandra** (`finally-unsealed-6cc6fbfa.jsonl:73`): Omitted both `<thoughts>` and `<reply>` wrapper tags (parsed as raw prose) and still called Frost `"Master Scurcurry"` right after he dropped his disguise indoors.
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#210` Lysandra** (`finally-unsealed-6cc6fbfa.jsonl:84`): Omitted `<thoughts>` tag (emitted `<reply>` + `<next>` only).

### GF-09 — `WorldStateMigrationService.preview` pipeline is structurally broken (truncation, monolithic JSON ETL, no keep-in-Scribe lane)
- **Status:** Fixed in code — RP #37 Tasks 1–4 committed (`c5e2b93`..`fa091e7`); live *Finally Unsealed* smoke check pending
- **Hits:** 1
- **Root cause:** Five core flaws in `WorldStateMigrationService.mjs`: (1) monolithic single-call JSON ETL dumping all legacy facts (`30` belongings + `28` relations = `58`) plus a 77-line duplicated roster into one verbose pretty-printed JSON response; (2) forcing the LLM to echo Scribe-owned metadata (`visibility`, `knowers`, `pinned`, `sourceFactIds`, canonical entity names) while still failing `storage:`/`place:` conventions on live data (`F618`, `F617`, `F323`); (3) no explicit "keep in Scribe / do not migrate" lane for misfiled non-item `belonging` facts (`F143` armor nickname forced into an item, `F614` ledger clue silently dropped); (4) `maxTokens = Math.min(replyReserve, 6500)` coupled to prose `replyReserve` (`2500`), inheriting DeepSeek `reasoning: low`, and lines `998-1027` masking `finishReason: "length"` as generic HTTP `500` `"World-state migration preview returned invalid JSON."`; (5) `apply()` re-running full `ScribeReplay.run()` once per retired fact (`O(N * turns)`).
- **Occurrences:**
  - **2026-12-18 — *Finally Unsealed* (`6cc6fbfa`, `#265`)** (`finally-unsealed-6cc6fbfa.jsonl`, `worlds.log` `14:51:59Z`): `promptTokens: 3699`, `completionTokens: 10500`, `finishReason: "length"`, `replyLen: 9210` (cut off after 27 items and mid-relationship 1), HTTP `500` `"World-state migration preview returned invalid JSON."`.

### GF-10 — `brain_summary` replies written as one paragraph are discarded (`"<Name>'s older turns could not be summarised."`)
- **Status:** Fixed in code (`RP #38`, commit-ready 2026-12-19; not yet seen live) — designed 2026-12-17 (`docs/superpowers/specs/2026-12-17-brain-summary-uncapped-parser-design.md`, operator rulings locked that day), never planned, built or ledgered until it recurred
- **Hits:** 3
- **Root cause:** `BrainSummaryRequest.read()` (`src/brain/BrainSummaryRequest.mjs`) split the `<summary>` body only on line breaks and dropped every line over `CardEntryRules.Settings.MaxTextLength` (`500`). A valid five-sentence summary written as one paragraph is a single line over 500 characters, so `read()` returned `[]`, `BrainRoundService` reported the failure, and no `brain_summaries` row was saved for that character and scene (the scene is missing from her `<witnessed_memory>`). Model on every hit: `deepseek/deepseek-v4.1-flash-1017`, `reasoning: low`, `finishReason: stop`.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#194` Taryn Greymark** (as recorded in the spec's Summary): one 1,190-character paragraph of five sentences, no line breaks.
  - **2026-12-18 — *Finally Unsealed* (`6cc6fbfa`), `#274` scene-end** (`finally-unsealed-6cc6fbfa.jsonl:94,95`, `worlds.log` `22:39:02Z`): Morwen Halgrave (958 characters) and Sylphira Redbrook (1,267 characters), five sentences each, no line breaks.
  - **2026-12-18 — *Finally Unsealed* (`6cc6fbfa`), `#274` regenerate** (`finally-unsealed-6cc6fbfa.jsonl:103,104`, `worlds.log` `23:01:16Z`): the same two characters (818 and 853 characters), same shape.
- **Check of the design on the real replies (2026-12-19):** the old rule keeps 0 lines of each of the four `#274` replies; the sentence split gives 5 lines each (126–398 characters), none rejected by the line hygiene rules.
