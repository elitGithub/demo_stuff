# Gameplay Findings Ledger (Found During Play)

Created: 2026-12-17
Scope: `universe/worlds`

Separate observation log for defects, model quirks, and continuity leaks spotted during live playtests. Track recurrence counts and turn evidence here before promoting items to brainstorms or `docs/RP-TUNING-LEDGER.md` / `docs/MAJOR-TASKS-LEDGER.md`.

**Log citations:** the files under `local/reply-logs/` rotate. Occurrences dated 2026-12-19 and every entry from `GF-11` on name the file as it stood on 2026-12-19: `finally-unsealed-6cc6fbfa.jsonl.1` (2026-12-18 14:21Z to 2026-12-19 18:57Z, `#259` to the `#286` Director and Composer calls) and `finally-unsealed-6cc6fbfa.jsonl` (from 2026-12-19 18:58Z). Older citations count lines in the live file as it stood when they were written. The logs are local to each PC: on the PC used on 2026-12-20 the same file names hold other records (`.jsonl.2` 2026-12-16 14:50Z to 2026-12-17 10:43Z, `#65`–`#158`; `.jsonl.1` 2026-12-17 10:43Z to 14:48Z, `#158`–`#190`; `.jsonl` 2026-12-17 14:49Z to 15:23Z and from 2026-12-20 09:03Z, `#190`–`#294`), and the 2026-12-18 and 2026-12-19 records cited here are not on it. Citations marked "this PC, 2026-12-20" count lines in those files. Those files rotated again at 12:47 local time on 2026-12-20: every such citation written before then (`GF-15`, `GF-18` to `GF-24`, the `#297` and `#299` occurrences under `GF-08` and `GF-22`) now sits one file later with the same line number (`.jsonl:N` is `.jsonl.1:N`, `.jsonl.1:N` is `.jsonl.2:N`), and the old `.jsonl.2` (`#65`–`#158`, among them the `#158` Pedant record cited under `GF-15`) is no longer on that PC. Three files are kept; each rotation drops the oldest.

## Summary Table

| ID | Area | Finding | Hits | Last Seen | Status |
|---|---|---|---:|---|---|
| GF-01 | Scribe / BookPass | Stale `belonging` (`List`) facts survive after items are split, moved, or spent | 1 | 2026-12-17 (`6cc6fbfa` `#176` -> `#208`/`#210`) | Done (`RP #36`: `f2fff37`, `73c3820`, `b80aa20`, `801ddac` + Task 4) |
| GF-02 | BookPass / OpenRouter | `book_pass` exhausts `maxTokens: 4500` on `deepseek/deepseek-v4.1-flash-1214` at `reasoning: low`; recurs at `maxTokens: 10500` | 8 | 2026-12-19 (`6cc6fbfa` `#278`, `#284`) | Reopened (5 hits since the `RP #36` fix); fix set `RP #40` item 1 (operator 2026-12-20), brainstorm started |
| GF-03 | Scribe / BookPass | Premature thread close, duplicate facts, stale locations/conditions, and one-off `ability` bloat | 2 | 2026-12-17 (`6cc6fbfa` `#208`, `#210`) | Done (`RP #36`: `f2fff37`, `73c3820`, `b80aa20`) |
| GF-04 | BrainRound / BookPass | Premature secret knowledge leak & stale want in scene-end `brain_round` | 1 | 2026-12-17 (`6cc6fbfa` `#208` Lysandra) | Fix set `RP #40` item 3 (operator 2026-12-20); not brainstormed |
| GF-05 | Narrator / BeatSplitter | Ensemble Narrator emits raw walk-on handles (`@handle:`) on fresh scenes | 4 | 2026-12-19 (`6cc6fbfa` `#278`, `#280`, `#282`) | Watching (queued: full system pass) |
| GF-06 | Director / SceneGate | `SceneGate` silently drops over-length Director `<fact>` entries (`invalid_text`) | 2 | 2026-12-17 (`6cc6fbfa` `#203` rerun, `#208`) | Fix set `RP #40` item 6 (operator 2026-12-20); not brainstormed |
| GF-07 | Director / Model | `deepseek/deepseek-v4.1-flash-1017` Director loops beats, invents handles, and skips cast | 2 | 2026-12-17 (`6cc6fbfa` `#202`, `#203` first run) | Watching |
| GF-08 | CharacterBrain / Model | `deepseek/deepseek-v4.1-flash-1214` omits `<thoughts>`/`<reply>` tags, slips disguise alias, or stalls | 13 | 2026-12-20 (`6cc6fbfa` `#299`) | Watching |
| GF-09 | WorldStateMigration / Budget | `WorldStateMigrationService.preview` truncates mid-JSON (`finishReason: length`) on 58-fact campaign and reports generic `"invalid JSON"` | 1 | 2026-12-18 (`6cc6fbfa` `#265`) | Done (`RP #37`: `c5e2b93`..`fa091e7`; live smoke check passed, operator run 2026-12-18 23:04Z) |
| GF-10 | BrainRound / Summary parser | `brain_summary` replies written as one paragraph are discarded (`"<Name>'s older turns could not be summarised."`) | 3 | 2026-12-18 (`6cc6fbfa` `#274` scene-end + regenerate) | Fixed in code (`RP #38`, `d69c581`); not yet seen live |
| GF-11 | Director / Combat | A creature's target stays on the POV character instead of following who hit or blocked it; the operator wrote the switch by hand | 1 | 2026-12-19 (`6cc6fbfa` `#286` -> `#288`) | Watching (operator-proposed rule; not brainstormed) |
| GF-12 | CharacterBrain / Combat | Defensive holds and cast attacks cost nothing: a full charge is absorbed and four attacks land with no one hurt, winded or moved | 1 | 2026-12-19 (`6cc6fbfa` `#286`) | Watching (operator-proposed rule; not brainstormed) |
| GF-13 | Narrator / Scribe / Pedant | Narrator invents an NPC name that already belongs to another subject; cast, Scribe and Pedant merge the two people (`Pell Ashgrove` into `S33 Pell`) | 1 | 2026-12-19 (`6cc6fbfa` `#280`, carried to `#284`) | Fix set `RP #40` item 5 (operator 2026-12-20); not brainstormed (keep or undo the merge: operator's call) |
| GF-14 | Scribe / WorldState | An operator `oocNudge` continuity correction reaches the Director's scene facts but not the book (`I31` clean writ, `T241`) | 1 | 2026-12-19 (`6cc6fbfa` `#284` -> `#286`, `#288`) | Fix set `RP #40` item 4 (operator 2026-12-20); not brainstormed (cause not traced) |
| GF-15 | Pedant / OpenRouter | Pedant spends its whole `maxTokens: 5500` on hidden reasoning on `deepseek/deepseek-v4.1-flash-1017` at `reasoning: low` | 5 | 2026-12-19 (`6cc6fbfa` `#276`) | Fix set `RP #40` item 2, taken with `GF-02` (operator 2026-12-20), brainstorm started |
| GF-16 | Director / Story drive | Scene outcomes in `#278`–`#288` were scripted by an operator `oocNudge` on 6 of 7 turns | 6 | 2026-12-19 (`6cc6fbfa` `#288`) | Watching (observation; cause not established) |
| GF-17 | SceneImage / OpenRouter | Image-only models (`meta/muse-image-2`) fail with `HTTP 404`: every image request goes to `/chat/completions`, and the catalog never lists image-only models | 1 | 2026-12-19 (`6cc6fbfa` scene image render) | Designed 2026-12-20 (`RP #39`); awaiting operator approval; nothing built |
| GF-18 | WorldStateMigration / Scribe | Facts retired by the world-state migration show the citation `(#undefined)` in the Scribe's story state | 4 | 2026-12-20 (`6cc6fbfa` `#290`, `#292`, `#294`) | Fix set `RP #40` item 7 (operator 2026-12-20); not brainstormed; cause not traced |
| GF-19 | CharacterBrain / Prose | One simile is reused by every cast member in a single turn ("biscuit", four of four) | 2 | 2026-12-20 (`6cc6fbfa` `#297`, `#317`) | Watching (operator note 2026-12-20; not brainstormed) |
| GF-20 | CharacterBrain / Continuity | A character's `<thoughts>` contradict her own prose in the same beat, and a later character repeats her phrase word for word ("that grin gone flat") | 1 | 2026-12-20 (`6cc6fbfa` `#297`) | Watching (operator note 2026-12-20; not brainstormed) |
| GF-21 | Director / CharacterBrain | Guild rank letters used as in-character shorthand in a panic ("A-rank pack beast"), taken from the Director's own direction | 1 | 2026-12-20 (`6cc6fbfa` `#297`) | Watching (operator note 2026-12-20; not brainstormed) |
| GF-22 | CharacterBrain / Props | Watch item: Taryn still holds a pencil through a life-or-death standoff | 2 | 2026-12-20 (`6cc6fbfa` `#294`, `#295`, `#297`, `#299`) | Watching (operator note 2026-12-20; not a defect yet) |
| GF-23 | CharacterBrain / Combat state | Watch item: Lysandra's rapier is still sheathed while the others have weapons in hand | 1 | 2026-12-20 (`6cc6fbfa` `#297`) | Watching (operator note 2026-12-20; not a defect yet) |
| GF-24 | Narrator / Cast handoff | Ensemble Narrator narrates a cast member (Morwen, also Taryn) before her own beat | 1 | 2026-12-20 (`6cc6fbfa` `#299`) | Watching (operator note 2026-12-20; not brainstormed) |
| GF-25 | BrainRound / Character Lorebook | A "Relationship with ..." entry holds the last scene's moment, not the relationship; each round replaces the one before. Operator: the relationship ledger has to be dynamic and continuous | 1 | 2026-12-20 (`6cc6fbfa` Taryn Greymark, round of 12:07Z) | Logged for later (operator note 2026-12-20; not brainstormed) |
| GF-26 | CharacterBrain / Prose | A phrase or filler action from an earlier turn is reused in a later one, by the same character or another ("a quarter-turn", "price" / "invoice") | 2 | 2026-12-20 (`6cc6fbfa` `#317`) | Watching (operator note 2026-12-20; not brainstormed) |

---

## Detailed Log

### GF-01 — Stale `belonging` (`List`) facts survive after items are split, moved, or spent
- **Status:** Done (`RP #36`: `f2fff37`, `73c3820`, `b80aa20`, `801ddac` + Task 4)
- **Hits:** 1
- **Root cause:** `belonging` is a multi-valued `List` category (`src/scribe/ScribeCategory.mjs:33`), so filing new belongings appends without retiring old ones. Retiring requires an explicit `ENDED:` row in `=== CHANGES`. `ScribeAnalyzer.mjs:195` only gives `"loses a belonging"` (not split/spent/moved/stored), `BookPassService.mjs:120` rule 2 does not mention belongings at all, and rule 6 (`:124`) restricts edits to citing a `#n` from the closing scene—leaving no later mechanism to reconcile contradictory ledger pairs.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#176` -> `#208` / `#210`** (`local/reply-logs/finally-unsealed-6cc6fbfa.jsonl:69,72,75,83`): Scribe filed `F618` (150 silver in Frost's void) and `F626` (50 silver in Lysandra's pouch) on `#176` without ending `F575` (`three hundred replicated silver sovereigns piled on the attic wash-stand, spilling against the stone pitcher`, `#154`). On `#208`, Narrator rendered the 300 coins back by the pitcher from `<story_state>`, Pedant passed it as canon (`F575` still active), and `#210` Director copied the pile into `<situation>`.

### GF-02 — `book_pass` exhausts `maxTokens: 4500` on `deepseek/deepseek-v4.1-flash-1214` at `reasoning: low`
- **Status:** Reopened 2026-12-19 — fixed for the `4500` budget by `RP #36` (`73c3820`, `b80aa20`); the same failure recurs at `maxTokens: 10500` (5 hits since the fix). In the fix set `RP #40` as item 1 (operator 2026-12-20); brainstorm started, measurements in `docs/RP-TUNING-LEDGER.md` `RP #40`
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
- **Status:** In the fix set `RP #40` as item 3 (operator 2026-12-20); not brainstormed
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
- **Status:** In the fix set `RP #40` as item 6 (operator 2026-12-20); not brainstormed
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
- **Hits:** 13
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
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#297` Sylphira** (this PC, 2026-12-20: `finally-unsealed-6cc6fbfa.jsonl:138`; found while reading `GF-19`): bare prose, no `<thoughts>` and no `<reply>`. Morwen, Taryn and Lysandra wrote both tags in the same turn (`:136,137,139`). Sylphira had omitted none in the 2026-12-19 count.
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#299` Sylphira** (this PC, 2026-12-20: `finally-unsealed-6cc6fbfa.jsonl:147`): no `<thoughts>` and no opening `<reply>`; the text starts with prose ("Sylphira had both hands hooked over the shelf's rim now") and ends with a closing `</reply>`. Morwen, Taryn and Lysandra wrote both tags in the same turn (`:146,148,149`).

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
- **Status:** In the fix set `RP #40` as item 5 (operator 2026-12-20); not brainstormed — the book now says the south-track tinker is Hale's buyer; keeping or undoing that is the operator's call
- **Hits:** 1
- **Root cause (read from the prompts):** The `#280` Director left the name to the Narrator (`<direction to="clerk-corvin">`: "give up the name and description of Hale's man"). The Narrator's prompt holds no `Pell` entry, so it could not see that `S33 Pell` exists (the south-track tinker, a woman: `F518` role, `F519` `wiry`, `F520`; "Morwen paid Pell and told her to move north"). No later stage separated the two.
- **Occurrences:**
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#280`** (`finally-unsealed-6cc6fbfa.jsonl.1:136-142`): Narrator (`deepseek/deepseek-v4.1-flash-1214`) had Corvin name "Pell Ashgrove — thin man, grey at the temples, wax-sealed satchel, never once gave a name" (named, and never gave a name, in one line). Morwen and Sylphira, whose prompts carry the tinker's facts, took him for the tinker; Sylphira called the "thin man" "she" in the same turn. The Pedant weighed exactly this and dropped all five lines (`Pell Ashgrove | S33 | "Ashgrove" is a new surname, not a misspelling ... | DROP`; `F519 ... compatible with wiry ... | DROP`). The Scribe filed `=== NAMES` `Pell Ashgrove | Pell`, `Pell | appearance | thin, grey at the temples`, `Pell | background | paid Corvin in sovereigns ...`, and the thread "Pell Ashgrove, the roadside tinker who sold the party road news, is the man who paid Corvin for the Red Silt stamp"; `world_state_extract` set Morwen's and Sylphira's relationships to "Pell Ashgrove" and rewrote pact `P8`.
  - **Carried forward:** `#282` Scribe thread ("swears to Pell Ashgrove in his own voice", `.jsonl.1:148`); `#284` Director carried fact `corvin-and-stamp-delivered` ("Corvin testified to Pell Ashgrove's bribe", `.jsonl.1:151`).

### GF-14 — An operator `oocNudge` continuity correction reaches the Director's scene facts but not the book
- **Status:** In the fix set `RP #40` as item 4 (operator 2026-12-20); not brainstormed (cause not traced: whether `oocNudge` text is sent to the Scribe or the world-state extractor was not checked)
- **Hits:** 1
- **Occurrences:**
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#282` -> `#284` -> `#286`, `#288`** (`finally-unsealed-6cc6fbfa.jsonl.1:148,151`, `finally-unsealed-6cc6fbfa.jsonl:7,21`): The `#282` player message laid a "clean, unbroken" three-star writ on the crate; Sylphira read it as "A second one." and the Scribe opened `T241` ("Frost's plan: lay the clean three-star writ and the recovered stamp before Pike ..."). The `#284` `oocNudge` corrected it: "there is only ONE three-star Marillion Gorge writ—the weathered one Frost already slipped to Lysandra". The Director complied (`<fact_drop key="clean-gorge-writ-revealed"/>`; fact `both-writs-legally-stamped`: "the single weathered three-star Marillion Gorge writ"). The book did not: on `#286` `world_state_extract` moved `I31` to Lysandra as "Clean three-star Marillion Gorge writ, now carried with the ditch-digging cover writ in Lysandra's satchel", and `T241` is still an open thread in the `#288` Scribe prompt. The second writ began in the operator's own message, not in a model reply; the finding is that the correction did not reach the book.

### GF-15 — Pedant spends its whole `maxTokens: 5500` on hidden reasoning (`deepseek/deepseek-v4.1-flash-1017`, `reasoning: low`)
- **Status:** In the fix set `RP #40` as item 2, taken with `GF-02` (operator 2026-12-20); brainstorm started, measurements in `docs/RP-TUNING-LEDGER.md` `RP #40`
- **Hits:** 5
- **Root cause:** Same shape as `GF-02` on the Pedant slot: the first attempt (`PedantService.Settings` `MaxOutputTokens: 1500` + `MaxReasoningHeadroom: 4000`) ends `finishReason: length` with no visible text, and the turn waits for it before the `reasoning: none` fallback (`maxTokens: 1500`) answers.
- **Occurrences:**
  - **2026-12-17 — *Finally Unsealed* (`6cc6fbfa`), `#158` regenerate, `#182`, `#192`** (this PC, 2026-12-20: `finally-unsealed-6cc6fbfa.jsonl.1:12,13`, `.jsonl.1:116,117`, `.jsonl:25,26`; found 2026-12-20, not ledgered at the time): `OpenRouter reasoning exhausted max_tokens (5500) before emitting visible text.` on all three; the raw reply bodies show `content: null`, `reasoning_tokens: 5500`, provider `Relace`; 22s, 21s and 23s wasted; the fallback answered in 1–2s (157, 135 and 153 completion tokens).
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

### GF-18 — Facts retired by the world-state migration show the citation `(#undefined)` in the Scribe's story state
- **Status:** In the fix set `RP #40` as item 7 (operator 2026-12-20); not brainstormed; cause not traced (which code writes the retirement line was not read)
- **Hits:** 4
- **What the log shows:** every fact the migration retired is listed to the Scribe as `ENDED: migrated to structured world state (#undefined)`, where other ended facts carry the turn that ended them. First noted 2026-12-19 as a leftover inside `GF-09`.
- **Occurrences:**
  - **2026-12-19 — *Finally Unsealed* (`6cc6fbfa`), `#288`** (`finally-unsealed-6cc6fbfa.jsonl:21`, as recorded under `GF-09`): `F859`, `F925`.
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#290` regenerate beat, `#292`, `#294`** (this PC, 2026-12-20: `finally-unsealed-6cc6fbfa.jsonl:92,102,112`): 43 lines in each Scribe prompt, for example `F111 Taryn Greymark belonging: a small brass-rimmed focus lens (#5) ENDED: migrated to structured world state (#undefined)`.

*`GF-19` to `GF-23` come from the operator's note of 2026-12-20 on turn `#297` ("These are errors in the recent passages"). The quotes and causes below were read from the reply log on this PC (2026-12-20: `finally-unsealed-6cc6fbfa.jsonl:134-139`, the `#297` Director, Composer and four `mind` calls, all `mind` calls on `deepseek/deepseek-v4.1-flash-1214`). The "suggested fix" lines are the note's own wording, not brainstormed and not ruled.*

### GF-19 — One simile is reused by every cast member in a single turn ("biscuit")
- **Status:** Watching (operator note 2026-12-20; not brainstormed)
- **Hits:** 2
- **Root cause (read from the log):** the cast answer one after another and each later call is shown the earlier beats of the same turn. Morwen's prompt holds no "biscuit" (`:136`) and neither do the Director's or the Composer's replies; Taryn's prompt holds it twice, Sylphira's once, Lysandra's three times (`:137,138,139`).
- **Occurrences:**
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#297`:** Morwen's prose "it had taken a carapaced wolf in half as a man breaks a biscuit"; Taryn's `<thoughts>` "eats an A-rank pack beast like a biscuit"; Sylphira "it had broken a keep-door wolf like a biscuit"; Lysandra's `<thoughts>` "ate an A-rank wolf like a biscuit" and her prose "snapped in half like a dry biscuit". Four of four, five uses. All four also write "thirty-five feet of"; the Director's `<direction>` gives "a thirty-five-foot steel-scaled apex predator" (`:134`).
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#317`** (this PC, 2026-12-20: `finally-unsealed-6cc6fbfa.jsonl:94,96,97`): one word, "sleeves", in three beats. Sylphira's prose "what else have you got hidden in those sleeves"; Lysandra's prose, the next beat, "do mind the sleeves"; Morwen's prose, the one after, "Whatever he's got in those sleeves will still be there at dawn". Lysandra's prompt holds Sylphira's line (the "hidden in those sleeves" sentence is in it once); Morwen's prompt holds both Sylphira's and Lysandra's. Taryn's beat (`:95`) has no "sleeves". The cast sheets in the prompts also hold the word for Frost's clothing ("dark blue sleeves with thick cuffs", "rolls his sleeves back past his forearms before drafting"); the Composer's beat (`:93`) has none.
- **Suggested fix in the operator's note:** "Add a quick director/prompt rule against repeating metaphors across sequential character replies in the same turn (each character shouldn't borrow the previous character's exact analogy)."

### GF-20 — A character's `<thoughts>` contradict her own prose, and a later character repeats her phrase word for word
- **Status:** Watching (operator note 2026-12-20; not brainstormed; the note calls it "Worth noting, not fatal")
- **Hits:** 1
- **Root cause (read from the log):** for the repeat, the same as `GF-19`: "grin gone flat" is absent from Morwen's prompt and present once in Lysandra's (`:136,139`). For the contradiction inside Morwen's own beat, not traced.
- **Occurrences:**
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#297`:** Morwen's `<thoughts>` "Frost is standing at the rim smiling at it" against her prose "shoulders squared, hands loose, that grin gone flat"; Lysandra's prose "squared shoulders, loose hands, that grin gone flat".

### GF-21 — Guild rank letters used as in-character shorthand in a panic ("A-rank pack beast")
- **Status:** Watching (operator note 2026-12-20; not brainstormed)
- **Hits:** 1
- **Root cause (read from the log):** the wording is the Director's. Its `#297` `<direction>` reads "effortlessly snapping an armored A-rank pack beast in half ten paces below" (`:134`; `google/gemini-4-argon`), and every `#297` cast prompt holds "A-rank" two or three times (`:136-139`). The `#295` Director had already written "an A-rank horror-gorge" (`:116`).
- **Occurrences:**
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#297`:** Morwen's `<thoughts>` "ate an A-rank pack beast like a dog snapping a rat"; Taryn's `<thoughts>` "eats an A-rank pack beast"; Lysandra's `<thoughts>` "an A-rank wolf" and her prose "An A-rank pack beast, snapped in half". Three of the four cast; the note says four, and Sylphira's beat reads "keep-door wolf".
- **Suggested fix in the operator's note:** "Tell the AI to keep rank letters strictly for guild talk/writs, and let characters gauge danger physically in panic ("armoured pack wolf", "carapaced brute", etc.)."

### GF-22 — Watch item: Taryn still holds a pencil through a life-or-death standoff
- **Status:** Watching (operator note 2026-12-20; "fine as a character quirk once"; a defect only if she still holds it when she next raises a barrier)
- **Hits:** 2
- **Occurrences:**
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#294`, `#295`, `#297`** (this PC, 2026-12-20: `finally-unsealed-6cc6fbfa.jsonl:108,119,137`): "gesturing at the swept-clean shale with her pencil stump"; "She snapped the pencil up and leveled it at the pulsing crystal"; "the other still clutching the pencil she had no business still holding".
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#299`** (this PC, 2026-12-20: `finally-unsealed-6cc6fbfa.jsonl:148`): Taryn's prose "Taryn's pencil was moving before she had decided to move it, scratching a rough arc into the margin of her notebook" and "Her pencil stopped". No barrier is raised in `#299`.

### GF-23 — Watch item: Lysandra's rapier is still sheathed while the others have weapons in hand
- **Status:** Watching (operator note 2026-12-20; "Not a bug, just a slight pacing drag"; a defect only if a later turn has her fighting without drawing it)
- **Hits:** 1
- **Occurrences:**
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#297`** (`finally-unsealed-6cc6fbfa.jsonl:139`): her `<thoughts>` "My rapier is a toothpick against that; my voice is all I have left to hold the shelf", her prose "her rapier still sheathed".

### GF-24 — Ensemble Narrator narrates a cast member (Morwen) before her own beat
- **Status:** Watching (operator note 2026-12-20; not brainstormed)
- **Hits:** 1
- **Root cause (read from the log):** the Director's narrator instruction does not name any cast member. It reads "Down on the crystal seam, the enraged thirty-five-foot serpent wrenches its scraped jaw off the fractured blue stone ... for a full-width lateral sweep that leaves no centerline to slip." (`finally-unsealed-6cc6fbfa.jsonl:144`). The Director gave Morwen "call down a sharp warning about the tail's wide arc along the rock face" and Taryn "tracking how the serpent's sheared tooth and slammed jaw discharge a violent flare of raw blue vein-mana" (`:144`). The Composer's prompt carries the rule against it three times: "Cast boundary: Never write dialogue, answers, choices, actions, or private thoughts for named cast members (Morwen Halgrave, Morwen, ...)—they have their own turns right after yours", "NEVER narrate named cast members' facial expressions, emotions, or reactions", and the stage-note line "do not speak, answer direct questions, or act for them". The same prompt also carries the player's OOC nudge "let the elves react in distinct voices without repeating metaphors or using "A-rank" shorthand in their panic" (`:145`). Why the Narrator wrote the lines anyway: not traced.
- **Related earlier work (reference only):** `RP #23` in `docs/RP-TUNING-LEDGER.md` ("Ensemble Narrator cast handoff", Done 2026-12-14); `GF-05` "Related, not counted" (Corvin's confession written inside the Narrator beat at `#280`).
- **Occurrences:**
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#299`** (this PC, 2026-12-20: `finally-unsealed-6cc6fbfa.jsonl:145,146,147,148,149`): the Narrator's beat (`:145`) gives Morwen a line and a posture: ""Then he'd best not be standing in the middle of it," Morwen said flatly, her half-drawn blade motionless at her hip." It also gives Taryn an action and a speech: "Up on the shelf, Taryn's hand went flat against the limestone as she read the geometry of it. "It's not going to strike straight," she said". Sylphira and Lysandra are not named in the Narrator's beat.
    - Morwen's own beat (`:146`) does not repeat the Narrator's line. It continues the posture ("Her gauntlet flexed once on the half-drawn hilt and did not pull it") and speaks a different line ("The tail leads," she called down ... "The head is a feint."). Her prompt holds the Narrator's beat, including "Then he'd best not be standing" and "Taryn's hand went flat", as the last message before her turn (`:146`).
    - Taryn's own beat (`:148`) speaks again on the same point the Narrator gave her ("That fan's not a sweep, it's a *net*"; the Narrator's version: "that's a sweep, edge to edge").
    - Later beats refer back to Morwen's own beat: Sylphira "he'd already heard Morwen say it" (`:147`), Taryn "Morwen's right and it's worse than she says" (`:148`).

### GF-25 — A Character Lorebook "Relationship with ..." entry holds the last scene's moment, not the relationship
- **Status:** Logged for later (operator note 2026-12-20; not brainstormed)
- **Hits:** 1
- **Operator (2026-12-20):** "The character lorebookd is summarised badly." On the two entries below: "This is CURRENT STATE, NOT relationship. Note to the ledger that the relationship ledger has to be dynamic and continuous."
- **The entries as the operator saw them (Taryn Greymark's Character Lorebook, *Finally Unsealed*):**
  - Status: "the Sunken Basin drainage chit is stamped, ink dried flat and pressed between clean pages of her notebook — and Frost's cuff is hiding a wax-sealed writ he never asked leave to take."
  - Relationship with Sylphira Redbrook: "Sylphira dropped flat under the closing jaw and cracked the skull from beneath, then crowed for ciders — Taryn's relief came out as a snapped order to get up the wall, and she is not sure Syph heard the fear underneath it."
- **What the stored history shows (`card_entries`, read-only, 2026-12-20):** Taryn has one current `relationship` entry about Sylphira, and each brain round replaced the one before it with whatever had just happened:
  - 2026-12-15, written by the operator: "Constant source of grey hairs; spends half every delve begging Syph not to touch mysterious levers." Replaced on 2026-12-16.
  - 2026-12-16 22:19, brain round: "Trading bathhouse wagers with an eight-thousand-year-old hazard in the middle of a toll road; Taryn's ears burn and she cannot decide whether to log it or flee." Replaced on 2026-12-18.
  - 2026-12-18 14:29, brain round: "Sylphira pledged to be the loud one so Taryn can run if the Salt-Eye turns ugly — a scout's plain courage that sits oddly warm beside the bathhouse wagers." Replaced on 2026-12-20.
  - 2026-12-20 12:07, brain round, current: the entry quoted above.
  All three round-written entries describe one moment; the operator's standing description is no longer current and nothing of the earlier moments carries into the later ones.
- **Also seen in the same read:** her current `status` entry was written on 2026-12-17 20:58 and has not been replaced since, while play has gone on to `#299` (2026-12-20). The same kind of stale entry is recorded under `GF-04` (a stale want).
- **Root cause (read from the data; the brain-round prompt and code were not read):** a relationship is kept as a single entry per pair that a round replaces whole. Nothing accumulates.
- **Not ruled:** which store the operator's "relationship ledger" requirement lands on. Relationships are held in two places: these lorebook entries (`card_entries`, kind `relationship`, written by brain rounds) and the structured `character_relationships` table (`R#`, one standing stance per pair, `RP #36`).

### GF-26 — A phrase or filler action from an earlier turn is reused in a later one, by the same character or another
- **Status:** Watching (operator note 2026-12-20; not brainstormed)
- **Hits:** 2
- **Operator (2026-12-20):** "Also, two quick #317 slips for your playbook ledger: The "Quarter-Turn" Tic: Lysandra ("turned her cup a quarter-turn") and Morwen ("turned her bowl a quarter-turn") both reused the exact same filler action from Morwen's earlier turn. Classic AI body-language loop. Repeated Metaphor Bleed: Lysandra echoing "sleeves" right after Syph's "sleeves", and "price" echoing her own previous turn's "invoice/price"."
- **Root cause (read from the log):** each cast call is shown the earlier beats of the story, and the reused words are in the prompt of the call that reused them. "Quarter-turn": Lysandra's `#317` prompt holds it three times (Morwen's character sheet, the `#313` Morwen beat, the `#315` Morwen beat) and Morwen's `#317` prompt four times (the same three, and Lysandra's `#317` beat). Morwen's character sheet carries the trait "turns her bowl a quarter-turn on the boards when she is thinking". "Price" / "invoice": Lysandra's `#317` prompt holds her own `#309` beat (her `<thoughts>` "without a price attached", her prose "A compliment without a price attached" and "I keep waiting for the invoice"), and holds "invoice" twice and "price" eight times in all. Why the model chose the words again: not traced.
- **Related, for reference only:** `GF-19` and `GF-20` (the same-turn forms: one call repeats a phrase from a beat written earlier in the same turn); `RP #16` in `docs/RP-TUNING-LEDGER.md` (motifs echoed across consecutive turns, Done 2026-12-08).
- **Occurrences:**
  - **2026-12-20 — *Finally Unsealed* (`6cc6fbfa`), `#317`** (this PC, 2026-12-20: `finally-unsealed-6cc6fbfa.jsonl:78,86` for `#313` and `#315`; `:96,97` for `#317`; `:65` for `#309`):
    - Quarter-turn. First use in the three files: Morwen at `#313` (`:78`), "She turned her bowl a quarter-turn on the stone". Again Morwen at `#315` (`:86`), "turning it a quarter-turn on the slate" (her cup). Then `#317`: Lysandra (`:96`) "she merely turned her cup a quarter-turn on her knee", and Morwen (`:97`) "She turned her bowl a quarter-turn on the slate". No earlier use of "quarter-turn" or "quarter turn" in any reply in the three files. The `#313` and `#315` beats are both Morwen's; the note names one earlier turn.
    - Price / invoice. Lysandra at `#317` (`:96`): "whether the lesson comes with a price". Her own earlier beat that holds both words is `#309` (`:65`): "A compliment without a price attached is a rare commodity" and "I keep waiting for the invoice". Her beats at `#311`, `#313` and `#315` (`:71,77,85`) hold neither word, so the earlier use is not her previous beat: three of her beats lie between `#309` and `#317`.
