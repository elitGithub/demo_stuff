# Gameplay Findings Ledger (Found During Play)

Created: 2026-12-17
Scope: `universe/worlds`

Separate observation log for defects, model quirks, and continuity leaks spotted during live playtests. Track recurrence counts and turn evidence here before promoting items to brainstorms or `docs/RP-TUNING-LEDGER.md` / `docs/MAJOR-TASKS-LEDGER.md`.

**Log citations:** the files under `local/reply-logs/` rotate. Occurrences dated 2026-12-19 and every entry from `GF-11` on name the file as it stood on 2026-12-19: `finally-unsealed-6cc6fbfa.jsonl.1` (2026-12-18 14:21Z to 2026-12-19 18:57Z, `#259` to the `#286` Director and Composer calls) and `finally-unsealed-6cc6fbfa.jsonl` (from 2026-12-19 18:58Z). Older citations count lines in the live file as it stood when they were written.

## Summary Table

| ID | Area | Finding | Hits | Last Seen | Status |
|---|---|---|---:|---|---|
| GF-01 | Scribe / BookPass | Stale `belonging` (`List`) facts survive after items are split, moved, or spent | 1 | 2026-12-17 (`6cc6fbfa` `#176` -> `#208`/`#210`) | Done (`RP #36`: `f2fff37`, `73c3820`, `b80aa20`, `801ddac` + Task 4) |
| GF-02 | BookPass / OpenRouter | `book_pass` exhausts `maxTokens: 4500` on `deepseek/deepseek-v4.1-flash-1214` at `reasoning: low`; recurs at `maxTokens: 10500` | 8 | 2026-12-19 (`6cc6fbfa` `#278`, `#284`) | Reopened (5 hits since the `RP #36` fix) |
| GF-03 | Scribe / BookPass | Premature thread close, duplicate facts, stale locations/conditions, and one-off `ability` bloat | 2 | 2026-12-17 (`6cc6fbfa` `#208`, `#210`) | Done (`RP #36`: `f2fff37`, `73c3820`, `b80aa20`) |
| GF-04 | BrainRound / BookPass | Premature secret knowledge leak & stale want in scene-end `brain_round` | 1 | 2026-12-17 (`6cc6fbfa` `#208` Lysandra) | Watching (queued: full system pass) |
| GF-05 | Narrator / BeatSplitter | Ensemble Narrator emits raw walk-on handles (`@handle:`) on fresh scenes | 4 | 2026-12-19 (`6cc6fbfa` `#278`, `#280`, `#282`) | Watching (queued: full system pass) |
| GF-06 | Director / SceneGate | `SceneGate` silently drops over-length Director `<fact>` entries (`invalid_text`) | 2 | 2026-12-17 (`6cc6fbfa` `#203` rerun, `#208`) | Watching (queued: full system pass) |
| GF-07 | Director / Model | `deepseek/deepseek-v4.1-flash-1017` Director loops beats, invents handles, and skips cast | 2 | 2026-12-17 (`6cc6fbfa` `#202`, `#203` first run) | Watching |
| GF-08 | CharacterBrain / Model | `deepseek/deepseek-v4.1-flash-1214` omits `<thoughts>`/`<reply>` tags, slips disguise alias, or stalls | 11 | 2026-12-19 (`6cc6fbfa` `#276`, `#284`, `#286`, `#288`) | Watching |
| GF-09 | WorldStateMigration / Budget | `WorldStateMigrationService.preview` truncates mid-JSON (`finishReason: length`) on 58-fact campaign and reports generic `"invalid JSON"` | 1 | 2026-12-18 (`6cc6fbfa` `#265`) | Done (`RP #37`: `c5e2b93`..`fa091e7`; live smoke check passed, operator run 2026-12-18 23:04Z) |
| GF-10 | BrainRound / Summary parser | `brain_summary` replies written as one paragraph are discarded (`"<Name>'s older turns could not be summarised."`) | 3 | 2026-12-18 (`6cc6fbfa` `#274` scene-end + regenerate) | Fixed in code (`RP #38`, `d69c581`); not yet seen live |
| GF-11 | Director / Combat | A creature's target stays on the POV character instead of following who hit or blocked it; the operator wrote the switch by hand | 1 | 2026-12-19 (`6cc6fbfa` `#286` -> `#288`) | Watching (operator-proposed rule; not brainstormed) |
| GF-12 | CharacterBrain / Combat | Defensive holds and cast attacks cost nothing: a full charge is absorbed and four attacks land with no one hurt, winded or moved | 1 | 2026-12-19 (`6cc6fbfa` `#286`) | Watching (operator-proposed rule; not brainstormed) |
| GF-13 | Narrator / Scribe / Pedant | Narrator invents an NPC name that already belongs to another subject; cast, Scribe and Pedant merge the two people (`Pell Ashgrove` into `S33 Pell`) | 1 | 2026-12-19 (`6cc6fbfa` `#280`, carried to `#284`) | Watching (keep or undo the merge: operator's call) |
| GF-14 | Scribe / WorldState | An operator `oocNudge` continuity correction reaches the Director's scene facts but not the book (`I31` clean writ, `T241`) | 1 | 2026-12-19 (`6cc6fbfa` `#284` -> `#286`, `#288`) | Watching (cause not traced) |
| GF-15 | Pedant / OpenRouter | Pedant spends its whole `maxTokens: 5500` on hidden reasoning on `deepseek/deepseek-v4.1-flash-1017` at `reasoning: low` | 2 | 2026-12-19 (`6cc6fbfa` `#276`) | Watching |
| GF-16 | Director / Story drive | Scene outcomes in `#278`–`#288` were scripted by an operator `oocNudge` on 6 of 7 turns | 6 | 2026-12-19 (`6cc6fbfa` `#288`) | Watching (observation; cause not established) |
| GF-17 | SceneImage / OpenRouter | Image-only models (`meta/muse-image-2`) fail with `HTTP 404`: every image request goes to `/chat/completions`, and the catalog never lists image-only models | 1 | 2026-12-19 (`6cc6fbfa` scene image render) | Designed 2026-12-20 (`RP #39`); awaiting operator approval; nothing built |

---

## Detailed Log

### GF-01 — Stale `belonging` (`List`) facts survive after items are split, moved, or spent
- **Status:** Done (`RP #36`: `f2fff37`, `73c3820`, `b80aa20`, `801ddac` + Task 4)
- **Hits:** 1
- **Root cause:** `belonging` is a multi-valued `List` category (`src/scribe/ScribeCategory.mjs:33`), so filing new belongings appends without retiring old ones. Retiring requires an explicit `ENDED:` row in `=== CHANGES`. `ScribeAnalyzer.mjs:195` only gives `"loses a belonging"` (not split/spent/moved/stored), `BookPassService.mjs:120` rule 2 does not mention belongings at all, and rule 6 (`:124`) restricts edits to citing a `#n` from the closing scene—leaving no later mechanism to reconcile contradictory ledger pairs.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#176` -> `#208` / `#210`** (`local/reply-logs/finally-unsealed-6cc6fbfa.jsonl:69,72,75,83`): Scribe filed `F618` (150 silver in Frost's void) and `F626` (50 silver in Lysandra's pouch) on `#176` without ending `F575` (`three hundred replicated silver sovereigns piled on the attic wash-stand, spilling against the stone pitcher`, `#154`). On `#208`, Narrator rendered the 300 coins back by the pitcher from `<story_state>`, Pedant passed it as canon (`F575` still active), and `#210` Director copied the pile into `<situation>`.

### GF-02 — `book_pass` exhausts `maxTokens: 4500` on `deepseek/deepseek-v4.1-flash-1214` at `reasoning: low`
- **Status:** Reopened 2026-12-19 — fixed for the `4500` budget by `RP #36` (`73c3820`, `b80aa20`); the same failure recurs at `maxTokens: 10500` (5 hits since the fix)
- **Hits:** 8
- **Root cause:** Every scene-end `book_pass` on `deepseek/deepseek-v4.1-flash-1214` with `reasoning: low` and `maxTokens: 4500` spent all 4,500 completion tokens on hidden reasoning (`content: null`, `finishReason: length`), forcing `reasoning_fallback` (`reasoning: none`, `maxTokens: 2500`). Adds ~12–49s wasted latency per scene cut and degrades `book_pass` audit quality (feeds `GF-03` and `GF-04`).
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#203` (first run)** (`finally-unsealed-6cc6fbfa.jsonl:38`, `worlds.log`): 48.7s wasted, `reasoning_tokens: 4500`, fell back to `reasoning: none`.
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#203` (rerun)** (`finally-unsealed-6cc6fbfa.jsonl:55`, `worlds.log`): 44.8s wasted, `reasoning_tokens: 4500`, fell back to `reasoning: none`.
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#208`** (`finally-unsealed-6cc6fbfa.jsonl:76`, `worlds.log`): 11.7s wasted, `reasoning_tokens: 4500`, fell back to `reasoning: none` (32.0s).
  - **2026-12-18 — *Finally Unsealed* (`6cc6fbfa`), `#261` play, `#261` regenerate, `#269`** (`finally-unsealed-6cc6fbfa.jsonl.1:9,26,65`; found 2026-12-19, not ledgered at the time): `OpenRouter reasoning exhausted max_tokens (10500) before emitting visible text.` on all three; 26s, 26s and 98s wasted before the `reasoning_fallback` call.
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#278`** (`finally-unsealed-6cc6fbfa.jsonl.1:125,126`): first attempt `reasoning: low`, `maxTokens: 10500`, `completionTokens: 10500`, `finishReason: length`, no visible text, 58.0s wasted; fallback `reasoning: none`, `maxTokens: 6500` answered in 5.7s (593 completion tokens).
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#284`** (`finally-unsealed-6cc6fbfa.jsonl.1:158,159`): same shape, 48.5s wasted; fallback answered in 4.1s (780 completion tokens).
- **Note (2026-12-19):** both 2026-12-19 hits ran on the `RP #37` code (the same turns log `world_state_audit`). Every scene-end `book_pass` in `#276`–`#288` failed its first attempt (2 of 2), so the scene-end audit still runs on the `reasoning: none` fallback each time.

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
- **Hits:** 4
- **Root cause:** On `scene changed="yes"`, Narrator has empty `historyMessages` (no prior `@Display Name:` examples). Prompts expose handles in `Walk-on beats:` (`TurnEngine.mjs:3345-3353`: `- Mab Fenwick (guild-porter-mab):`) and `<active_encounters>` (`[handle: guild-porter-mab]`), and `NarratorBeatSplitter.mjs:291-300` stores `@Label:` verbatim as `speakerName` without resolving handles back to display names.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#203` (first run, `deepseek/deepseek-v4.1-flash-1214`, `reasoning: minimal`)** (`finally-unsealed-6cc6fbfa.jsonl:36,49`): Emitted `@guild-porter-mab:`, `@chit-writer-osk:`, `@perrin-voss:` as beat headers; committed and rendered as raw slugs. Did not recur on `#203` rerun–`#208` after switching Composer to `reasoning: low`.
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#278` and `#280` (`deepseek/deepseek-v4.1-flash-1214`)** (`finally-unsealed-6cc6fbfa.jsonl.1:121,132,136,142`): beat header `@canyon-watcher-lead:` on both turns, committed with `speakerName: canyon-watcher-lead`. Second cause, read from the prompt: the Director's `#278` `<npc_add handle="canyon-watcher-lead">` gave the walk-on no name, so the roster shows `[handle: canyon-watcher-lead] (unnamed)` and the beat list `- canyon-watcher-lead (canyon-watcher-lead):`; the handle is the only label the Narrator has. `#278` is a fresh scene (`changed="yes"`).
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#282`** (`finally-unsealed-6cc6fbfa.jsonl.1:144,150`): `@clerk-corvin:` for a walk-on that has a display name (prompt line `- Corvin (clerk-corvin):`; `#276` used `@Corvin:`), written after the two `@canyon-watcher-lead:` beats in the Narrator's own history; committed with `speakerName: clerk-corvin`.
  - **Related, not counted:** `#276` `@Hale-Lookout:` (a capitalised handle for an unnamed walk-on, `.jsonl.1:112`); `#280` Corvin's directed confession was written inside the `@:` Narrator beat, not under `@Corvin:` (`.jsonl.1:136`).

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
- **Hits:** 11
- **Root cause:** Minor format/model drift on `deepseek/deepseek-v4.1-flash-1214` (`reasoning: low`) and occasional upstream latency spikes. Added 2026-12-19, read from the requests: one omission sustains itself. A character's own earlier beats are replayed to her as `assistant` history; once a beat was saved without `<thoughts>`, that history shows `<reply>` alone (Morwen `#286`, message 4) and she keeps omitting it, while Sylphira's replayed beat carries `<thoughts>` and she keeps writing them. On the fresh scene 20 (`#284`) Morwen's and Lysandra's requests held only the voice-calibration pair before the stage note; both answered in bare prose with no tags at all, and neither wrote `<thoughts>` again in that scene.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#204` Taryn** (`finally-unsealed-6cc6fbfa.jsonl:60`): Upstream stall of `31.5s` (normal `3–5s`).
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#208` Lysandra** (`finally-unsealed-6cc6fbfa.jsonl:73`): Omitted both `<thoughts>` and `<reply>` wrapper tags (parsed as raw prose) and still called Frost `"Master Scurcurry"` right after he dropped his disguise indoors.
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#210` Lysandra** (`finally-unsealed-6cc6fbfa.jsonl:84`): Omitted `<thoughts>` tag (emitted `<reply>` + `<next>` only).
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#276`–`#288`, 8 of 21 `mind` calls:** by character, Morwen 5 of 8, Lysandra 3 of 3, Sylphira 0 of 7, Taryn 0 of 3.
    - `#276` Morwen (`finally-unsealed-6cc6fbfa.jsonl.1:114`): no `<thoughts>`.
    - `#284` Morwen and Lysandra (`finally-unsealed-6cc6fbfa.jsonl.1:153,155`): no `<thoughts>`, `<reply>` or `<next>`; bare prose.
    - `#286` Morwen and Lysandra, and Morwen's `regenerate_beat` (`finally-unsealed-6cc6fbfa.jsonl:3,4,9`): no `<thoughts>`.
    - `#288` Morwen and Lysandra (`finally-unsealed-6cc6fbfa.jsonl:18,19`): no `<thoughts>`.

### GF-09 — `WorldStateMigrationService.preview` pipeline is structurally broken (truncation, monolithic JSON ETL, no keep-in-Scribe lane)
- **Status:** Done — RP #37 Tasks 1–4 committed (`c5e2b93`..`fa091e7`); live *Finally Unsealed* smoke check run by the operator and confirmed in the reply log 2026-12-19
- **Live check (operator ran it 2026-12-18 23:04Z; log read 2026-12-19):** `finally-unsealed-6cc6fbfa.jsonl.1:106-109`, 23:04:04Z to 23:04:32Z: four `world_state_migration` calls on `deepseek/deepseek-v4.1-flash-1214` (`reasoning: low`, `maxTokens: 8000`), all `ok` / `finishReason: stop`, all valid JSON with `warnings: []`. Two belonging batches of 15 decisions each (30 facts; `F143` went to `keep_in_scribe`) and two relation batches of 8 and 6 pairs citing 22 and 6 source facts (28), which matches the 58 (`30` belongings + `28` relations) recorded below. Completion tokens 1,754 / 2,499 / 1,981 / 564, against the old single call's 10,500 cut off mid-JSON. Apply is visible downstream: the `#280` Pedant prompt lists `I16` in the batch-1 decision's wording, and the `#288` Scribe prompt shows `F859` and `F925` as `ENDED: migrated to structured world state`.
- **Leftover seen in the same check:** the retired facts' citation reads `(#undefined)` (`F859`, `F925` in the `#288` Scribe prompt, `finally-unsealed-6cc6fbfa.jsonl:21`). Not captured by the read: one decision in each belonging batch uses an action other than `migrate` or `keep_in_scribe`.
- **Hits:** 1
- **Root cause:** Five core flaws in `WorldStateMigrationService.mjs`: (1) monolithic single-call JSON ETL dumping all legacy facts (`30` belongings + `28` relations = `58`) plus a 77-line duplicated roster into one verbose pretty-printed JSON response; (2) forcing the LLM to echo Scribe-owned metadata (`visibility`, `knowers`, `pinned`, `sourceFactIds`, canonical entity names) while still failing `storage:`/`place:` conventions on live data (`F618`, `F617`, `F323`); (3) no explicit "keep in Scribe / do not migrate" lane for misfiled non-item `belonging` facts (`F143` armor nickname forced into an item, `F614` ledger clue silently dropped); (4) `maxTokens = Math.min(replyReserve, 6500)` coupled to prose `replyReserve` (`2500`), inheriting DeepSeek `reasoning: low`, and lines `998-1027` masking `finishReason: "length"` as generic HTTP `500` `"World-state migration preview returned invalid JSON."`; (5) `apply()` re-running full `ScribeReplay.run()` once per retired fact (`O(N * turns)`).
- **Occurrences:**
  - **2026-12-18 — *Finally Unsealed* (`6cc6fbfa`, `#265`)** (`finally-unsealed-6cc6fbfa.jsonl`, `worlds.log` `14:51:59Z`): `promptTokens: 3699`, `completionTokens: 10500`, `finishReason: "length"`, `replyLen: 9210` (cut off after 27 items and mid-relationship 1), HTTP `500` `"World-state migration preview returned invalid JSON."`.

### GF-10 — `brain_summary` replies written as one paragraph are discarded (`"<Name>'s older turns could not be summarised."`)
- **Status:** Fixed in code (`RP #38`, committed `d69c581` 2026-12-19; not yet seen live) — designed 2026-12-17 (`docs/superpowers/specs/2026-12-17-brain-summary-uncapped-parser-design.md`, operator rulings locked that day), never planned, built or ledgered until it recurred
- **Hits:** 3
- **Root cause:** `BrainSummaryRequest.read()` (`src/brain/BrainSummaryRequest.mjs`) split the `<summary>` body only on line breaks and dropped every line over `CardEntryRules.Settings.MaxTextLength` (`500`). A valid five-sentence summary written as one paragraph is a single line over 500 characters, so `read()` returned `[]`, `BrainRoundService` reported the failure, and no `brain_summaries` row was saved for that character and scene (the scene is missing from her `<witnessed_memory>`). Model on every hit: `deepseek/deepseek-v4.1-flash-1017`, `reasoning: low`, `finishReason: stop`.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#194` Taryn Greymark** (as recorded in the spec's Summary): one 1,190-character paragraph of five sentences, no line breaks.
  - **2026-12-18 — *Finally Unsealed* (`6cc6fbfa`), `#274` scene-end** (`finally-unsealed-6cc6fbfa.jsonl:94,95`, `worlds.log` `22:39:02Z`): Morwen Halgrave (958 characters) and Sylphira Redbrook (1,267 characters), five sentences each, no line breaks.
  - **2026-12-18 — *Finally Unsealed* (`6cc6fbfa`), `#274` regenerate** (`finally-unsealed-6cc6fbfa.jsonl:103,104`, `worlds.log` `23:01:16Z`): the same two characters (818 and 853 characters), same shape.
- **Check of the design on the real replies (2026-12-19):** the old rule keeps 0 lines of each of the four `#274` replies; the sentence split gives 5 lines each (126–398 characters), none rejected by the line hygiene rules.

### GF-11 — Combat: a creature's target stays on the POV character instead of following who hit or blocked it
- **Status:** Watching (operator-proposed rule 2026-12-19; not brainstormed)
- **Hits:** 1
- **Operator's rule (2026-12-19, verbatim):** "Aggro follows proximity & damage, not POV: Explicitly instruct the director/NPCs that creatures re-target to whoever just struck or blocked them unless a spell/taunt holds aggro."
- **Root cause (read from the prompts; not brainstormed):** No stage is told how a hostile creature picks its target. `Director.mjs`, `Narrator.mjs`, `CharacterBrain.mjs` and `src/store/roleplay-rules.json` hold no targeting wording; the combat guidance is `Director.mjs:309` (`'blow-by-blow fighting, footing, weapons, injuries, momentum'`) and rules `K1`/`K2` (`roleplay-rules.json:55-56`). The beast also has no record: the `#286` Director answered `<encounter accepted="yes">` with no `<npc_add>`, so on `#288` `<scene_roster>` lists only the five cast and no stage carries the beast's state or target from one turn to the next.
- **Occurrences:**
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#286` -> `#288`** (`finally-unsealed-6cc6fbfa.jsonl.1:166`, `finally-unsealed-6cc6fbfa.jsonl:8,14,23`): On `#286` the Director fact `ridge-stalker-ambush` and `<narrator>` sent the charge at Frost (as that turn's `oocNudge` asked) and the Narrator kept its "small black eyes ... fixed on the hooded figure". Sylphira's mace, Morwen's cut and Lysandra's thrust all landed that turn; the beast turning on an attacker appeared only inside that attacker's own beat ("jaws swinging for her", "its head snapping round toward her") and nothing carried it forward (the Scribe filed `slow to turn once committed to a charge, driving straight up the track at its chosen target`). On `#288` the operator wrote the switch by hand in `oocNudge` ("break the beast's lock on Frost ... violently shift its aggro onto the four women"), and the Director then produced it (fact `ridge-stalker-second-phase`).
  - **Not in the log:** an un-nudged turn after the hits, so what the Director would have done alone is unknown.

### GF-12 — Combat: defensive holds and cast attacks cost nothing
- **Status:** Watching (operator-proposed rule 2026-12-19; not brainstormed)
- **Hits:** 1
- **Operator's rule (2026-12-19, verbatim):** "No "free" defensive holds: Require multi-hit/heavy impacts to degrade barriers, stamina, or footing so characters actually have to spend their next action recovering or rotating."
- **Root cause (read from the prompts; not brainstormed):** `HostileOutcomeRule` (`RP #27`; `Director.mjs:205`, `Narrator.mjs:88`, `CharacterBrain.mjs:83`) covers "hostile outcomes on the player" only; nothing says what an enemy's blow does to a cast member or to a barrier. Rule `K1` ("Stamina, pain, fear and injuries count. Abilities have limits. Wins come from skill and preparation.") was in Taryn's `#286` prompt (`finally-unsealed-6cc6fbfa.jsonl:1`) and produced no cost. Each `CharacterBrain` writes her own action, its result and the beast's reaction to it, so four beats in a row each settled in their writer's favour.
- **Occurrences:**
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#286`** (`finally-unsealed-6cc6fbfa.jsonl.1:166`, `finally-unsealed-6cc6fbfa.jsonl:1-4,6,8`): The Narrator brought the beast up "forty paces ... in six thunderous strides"; Taryn's improvised lattice took the charge "like a boulder dropped from a cliff", shed it and held, costing her one gasp ("It's too heavy—"). In the same turn Sylphira's mace "landed true" and buckled the foreleg, Morwen's cut drew "a short hot line of blood" while the jaws missed her by "a hand's breadth", and Lysandra's thrust "drew a thin red line" ("I'll have it turning in circles until it drops."). Four for four; no cast member hurt, winded or moved. The Scribe filed a `condition` on the beast (`foreleg buckled at the shoulder joint, a blood line across the joint and a thin cut on the throat`) and none on the cast. The Director's `<direction>` lines had already worded each action as a success ("absorb and deflect the ridge-stalker's crushing frontal momentum"); that turn's `oocNudge` asked for the barrier to "absorb or deflect the beast's charge" and did not ask for it to be free.
  - **What it took to get a cost, `#288`** (`finally-unsealed-6cc6fbfa.jsonl:14,16-19,21`): the operator's `oocNudge` ordered it line by line ("Let Taryn's lattice buckle or shear along one edge ... instead of holding it effortlessly. Escalate the actual danger: real bruising ..."). The Director then wrote the damage into each cast `<direction>`, all four beats delivered it, and the Scribe filed Sylphira's bruised ribs and Morwen's bruised arms.

### GF-13 — Narrator invents an NPC name that already belongs to another subject, and the two people get merged
- **Status:** Watching — the book now says the south-track tinker is Hale's buyer; keeping or undoing that is the operator's call
- **Hits:** 1
- **Root cause (read from the prompts):** The `#280` Director left the name to the Narrator (`<direction to="clerk-corvin">`: "give up the name and description of Hale's man"). The Narrator's prompt holds no `Pell` entry, so it could not see that `S33 Pell` exists (the south-track tinker, a woman: `F518` role, `F519` `wiry`, `F520`; "Morwen paid Pell and told her to move north"). No later stage separated the two.
- **Occurrences:**
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#280`** (`finally-unsealed-6cc6fbfa.jsonl.1:136-142`): Narrator (`deepseek/deepseek-v4.1-flash-1214`) had Corvin name "Pell Ashgrove — thin man, grey at the temples, wax-sealed satchel, never once gave a name" (named, and never gave a name, in one line). Morwen and Sylphira, whose prompts carry the tinker's facts, took him for the tinker; Sylphira called the "thin man" "she" in the same turn. The Pedant weighed exactly this and dropped all five lines (`Pell Ashgrove | S33 | "Ashgrove" is a new surname, not a misspelling ... | DROP`; `F519 ... compatible with wiry ... | DROP`). The Scribe filed `=== NAMES` `Pell Ashgrove | Pell`, `Pell | appearance | thin, grey at the temples`, `Pell | background | paid Corvin in sovereigns ...`, and the thread "Pell Ashgrove, the roadside tinker who sold the party road news, is the man who paid Corvin for the Red Silt stamp"; `world_state_extract` set Morwen's and Sylphira's relationships to "Pell Ashgrove" and rewrote pact `P8`.
  - **Carried forward:** `#282` Scribe thread ("swears to Pell Ashgrove in his own voice", `.jsonl.1:148`); `#284` Director carried fact `corvin-and-stamp-delivered` ("Corvin testified to Pell Ashgrove's bribe", `.jsonl.1:151`).

### GF-14 — An operator `oocNudge` continuity correction reaches the Director's scene facts but not the book
- **Status:** Watching (cause not traced: whether `oocNudge` text is sent to the Scribe or the world-state extractor was not checked)
- **Hits:** 1
- **Occurrences:**
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#282` -> `#284` -> `#286`, `#288`** (`finally-unsealed-6cc6fbfa.jsonl.1:148,151`, `finally-unsealed-6cc6fbfa.jsonl:7,21`): The `#282` player message laid a "clean, unbroken" three-star writ on the crate; Sylphira read it as "A second one." and the Scribe opened `T241` ("Frost's plan: lay the clean three-star writ and the recovered stamp before Pike ..."). The `#284` `oocNudge` corrected it: "there is only ONE three-star Marillion Gorge writ—the weathered one Frost already slipped to Lysandra". The Director complied (`<fact_drop key="clean-gorge-writ-revealed"/>`; fact `both-writs-legally-stamped`: "the single weathered three-star Marillion Gorge writ"). The book did not: on `#286` `world_state_extract` moved `I31` to Lysandra as "Clean three-star Marillion Gorge writ, now carried with the ditch-digging cover writ in Lysandra's satchel", and `T241` is still an open thread in the `#288` Scribe prompt. The second writ began in the operator's own message, not in a model reply; the finding is that the correction did not reach the book.

### GF-15 — Pedant spends its whole `maxTokens: 5500` on hidden reasoning (`deepseek/deepseek-v4.1-flash-1017`, `reasoning: low`)
- **Status:** Watching
- **Hits:** 2
- **Root cause:** Same shape as `GF-02` on the Pedant slot: the first attempt (`PedantService.Settings` `MaxOutputTokens: 1500` + `MaxReasoningHeadroom: 4000`) ends `finishReason: length` with no visible text, and the turn waits for it before the `reasoning: none` fallback (`maxTokens: 1500`) answers.
- **Occurrences:**
  - **2026-12-18 — *Finally Unsealed* (`6cc6fbfa`), `#267`** (`finally-unsealed-6cc6fbfa.jsonl.1:56,57`; found 2026-12-19): `OpenRouter reasoning exhausted max_tokens (5500) before emitting visible text.`; 22s wasted, fallback answered in 1s.
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#276`** (`finally-unsealed-6cc6fbfa.jsonl.1:115,116`): `completionTokens: 5500`, 21.6s wasted; fallback answered in 2.3s (202 completion tokens). 1 of the 8 Pedant runs in `#276`–`#288`.

### GF-16 — Scene outcomes in `#278`–`#288` were scripted by an operator `oocNudge` on 6 of 7 turns
- **Status:** Watching (observation; cause not established)
- **Hits:** 6
- **What the log shows:** `#278`, `#280`, `#282`, `#284`, `#286` and `#288` each carry an `oocNudge` of 260–760 characters; `#276` has none, and its `@:` input is the `muse_suggest` text used as written (`finally-unsealed-6cc6fbfa.jsonl.1:110,119`). The nudges set: how the three watchers behave and what the cellar can hear (`#278`); their rout, Corvin's confession and Frost's return (`#280`); leaving the tavern (`#282`); the single-writ correction and the skip past the Guildhall (`#284`, see `GF-14`); who does what in the fight (`#286`); the target switch, the barrier shearing and the injuries (`#288`, see `GF-11`, `GF-12`). The Director followed each one.
- **Not in the log:** an un-nudged turn in this stretch, so it cannot show what the Director would have planned alone. Reading the count as "the Director does not drive scenes by itself" is an interpretation, not a logged fact; it matches the 2026-12-05 play-test verdict ("didn't drive the story forward enough").
- **Occurrences:**
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#278`–`#288`** (`finally-unsealed-6cc6fbfa.jsonl.1:132,142,150,165`, `finally-unsealed-6cc6fbfa.jsonl:8,23`).

### GF-17 — Image-only models fail with `HTTP 404` (`meta/muse-image-2`): image requests always go to `/chat/completions`
- **Status:** Designed, awaiting operator approval (`RP #39`; spec written and builder-checked 2026-12-20; no plan, nothing built)
- **Hits:** 1
- **What happened:** a scene image render on `meta/muse-image-2` was rejected by OpenRouter and no image was made: "meta/muse-image-2 is an image generation model and cannot be used with the chat/completions endpoint. Use the /api/v1/images endpoint instead."
- **Root cause, in two parts:**
  1. **Worlds sends every image request to chat completions.** `OpenRouterClient.generateImage` always posts to `${baseUrl}/chat/completions` (`src/openrouter/OpenRouterClient.mjs:350`). OpenRouter serves image-only models on `POST /api/v1/images` only.
  2. **The catalog cannot see image-only models.** `ModelCatalog` reads plain `GET /api/v1/models` (`src/openrouter/ModelCatalog.mjs:103`), which leaves them out. The ID was typed into the modal's `Image model ID` input, `getModel()` returned `null`, and the "does not support image generation" guard only covers models the catalog knows (`src/engine/SceneImageService.mjs:1179`; avatars: `src/http/Router.mjs:6034`), so the request went out.
- **Works today:** the 9 image models in the local catalog, which OpenRouter also serves on chat completions: `google/gemini-2.5-flash-image`, `google/gemini-3-pro-image`, `google/gemini-3-pro-image-preview`, `google/gemini-3.1-flash-image`, `google/gemini-3.1-flash-image-preview`, `google/gemini-3.1-flash-lite-image`, `google/gemini-nano-banana-2.1`, `google/gemini-nano-banana-3`, `openai/gpt-5.4-image-2`.
- **Operator's purpose (2026-12-20):** anime battle scenes; "gemini fails at that, makes everyone chibi".
- **Operator rulings (2026-12-20; full wording in `docs/RP-TUNING-LEDGER.md` `RP #39`):**
  - **Fork 1:** every scene image and avatar goes through `POST /api/v1/images`; the chat-completions image path is replaced, not kept beside it.
  - **Fork 2:** the scene modal caps likeness references at the selected model's maximum and names any it unchecks.
  - **Fork 3:** OpenAI image moderation and Black Forest Labs safety tolerance get controls in Settings, Image Generation.
- **Design:** `docs/superpowers/specs/2026-12-20-images-api-design.md`. Three waves: (1) request path, after which a hand-typed `meta/muse-image-2` renders; (2) catalog and reference cap; (3) provider options. The measurements behind it are in its section 3; the main ones follow.
- **Measured (public OpenRouter lists, no key, nothing rendered, 2026-12-20):**
  - Every listed model carries an `endpoints` array. Of the 79 models with image output: 60 list `/api/v1/images` only, 9 list chat completions and `/api/v1/images` (the 9 in the local cache), 7 are `:batch` variants, and 3 are routers on chat completions only (`openrouter/auto`, `openrouter/auto-beta`, `openrouter/auto-code`, all three already in the cache's `unservedIds`).
  - `GET /api/v1/images/models` returns 69 models with per-model `supported_parameters`. Reference-image maximum (`input_references.max`): 0 on 4 models, 1 on 15, 3 on 3, 4 on 3, 5 on 5, 8 on 4, 10 on 15, 14 on 11, 16 on 8, 20 on 1; so 34 of 69 take fewer than the 9 references Worlds can send. `meta/muse-image-2`: 10. `google/gemini-2.5-flash-image`: 3.
  - Worlds' five aspect ratios (`ImageAspectRatio.AllValues`) are accepted by 66 of 69; `recraft/remove-background` and `tencent/hy-world-2.1-panorama` declare no `aspect_ratio`, and `krea/k3-edit` lacks `3:4`.
  - Provider check: `GET /api/v1/models/meta/muse-image-2/endpoints` answers `200` with 1 provider, so the existing availability check works for image-only models.
  - Price: `google/gemini-3-pro-image` shows the same per-token image rates on both endpoint listings (`0.000002` in, `0.00012` out); `meta/muse-image-2` is listed at `0.01` USD per output image.
  - Provider options (each image model's `GET /api/v1/images/models/{id}/endpoints` record): `moderation` is accepted by 6 models, all OpenAI (`openai/gpt-5.4-image-2`, `openai/gpt-image-2`, `openai/gpt-image-2.5-flare`, `openai/gpt-image-2.5-sunburst`, `openai/gpt-image-2.6-flare`, `openai/gpt-image-2.6-sunburst`); `safety_tolerance` by 7 models, all Black Forest Labs (`flux-3-1-image`, `flux-3-image`, `flux-3-image-klein`, `flux.2-flex`, `flux.2-klein-4b`, `flux.2-max`, `flux.2-pro`). `meta/muse-image-2` accepts neither. OpenRouter's docs give `moderation` as `"auto"` or `"low"` and `safety_tolerance` as an integer `0` to `6`, model-dependent; neither value range has been exercised.
- **Still unknown (to see in real use):** how the Images API reports a content refusal (not documented, none seen yet); whether `usage.cost` is reported for per-image priced models such as `meta/muse-image-2`.
- **Occurrences:**
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), scene image render** (`finally-unsealed-6cc6fbfa.jsonl:49`, `local/worlds.log:430`): `generate_scene_image` on `meta/muse-image-2` with 5 reference images; `http 404` after 366 ms, one attempt: "meta/muse-image-2 is an image generation model and cannot be used with the chat/completions endpoint. Use the /api/v1/images endpoint instead."; the route answered `500`.
