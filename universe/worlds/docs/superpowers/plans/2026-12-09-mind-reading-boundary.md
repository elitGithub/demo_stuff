# Epistemic Boundary & Private Player Thoughts Implementation Plan

Date: 2026-12-09
Scope: `universe/worlds`
Design Spec: `docs/superpowers/specs/2026-12-09-mind-reading-boundary-design.md` (approved 2026-12-09)
Status: Approved by operator (2026-12-09) — Task 1 complete (commit-ready); Task 2 pending

## Code-Law & Gate Checklist (Applies to Every Task)

- Run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` before reporting back (0 hits required before adversarial review).
- One declaration per file; frozen classes/settings; tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every touched/new function and class method; zero prose comments anywhere.
- Braces always; zero single-letter or `_` identifiers; zero inline magic strings/numbers in `src/`, `public/`, and `tests/`; zero unused symbols/constants; zero single-caller private helpers.
- Zero new files under `public/components/` (preserves `tests/ui.test.mjs` static audit).
- Tests use isolated `:memory:` SQLite only.

---

## Task 1: `PrivateThoughts` Stripper, All Model-Facing Chokepoints & Layer 1 Epistemic Prompt Rules

### Goal
Guarantee zero `((...))` private player thought tokens ever reach `Director`, `Narrator` (Solo & Ensemble), `CharacterBrain`, `SceneGate`, `GlossaryMatcher`, `ScribeService`, `PedantService`, `MuseService`, or `BrainRoundService` (while preserving raw turns verbatim in SQLite and reply logs), and add Layer 1 epistemic no-mind-reading rules to `Director`, `Narrator`, and `CharacterBrain` without breaking shared world narration in `*...*`.

### Files
- **Create:**
  - `src/engine/PrivateThoughts.mjs`:
    - `PrivateThoughts.strip(text)`: linear single-paren-depth scanner removing balanced non-empty `((...))` spans (handles nested single parens `((door (at work)))`, triple parens `(((foo)))`, nested `((outer ((inner)) outer))`, multiline spans, unclosed rollback to `start + 1` so `(((foo))` strips `((foo))` leaving `(`, empty `(())` / `((   ))` left verbatim before subsequent `((real))`, single `(...)` untouched, clean horizontal/newline whitespace collapse).
    - `PrivateThoughts.hasThought(text)`: returns `true` iff at least one valid non-empty `((...))` span exists.
    - `PrivateThoughts.visibleText(text)`: returns stripped text; if stripped is empty and `hasThought(text)` is true, returns `'*(remains silent)*'`; if `PlayerSceneHeader.parse(text)` matched a leading header and `stripped === header.rawHeader` while `hasThought(text)` is true, returns `${header.rawHeader}\n*(remains silent)*`.
    - `PrivateThoughts.forBeat(beat, turnRole)`: returns `PrivateThoughts.visibleText(beat.text)` iff `turnRole === TurnRole.User && beat.speakerType === SpeakerType.Player`; otherwise returns `beat.text` unchanged.
  - `tests/private-thoughts.test.mjs`: break-it tests covering all `PrivateThoughts` scanner edge cases plus end-to-end zero-leakage across `TurnEngine` (Solo & Ensemble, Play & Regenerate, thought-only turn, `SceneGate`, `GlossaryMatcher`), `ScribeService`, `PedantService`, `MuseService`, `BrainRoundService`, and Layer 1 epistemic rules in `Director`/`Narrator`/`CharacterBrain`.
- **Modify:**
  - `src/engine/SpeakerLabel.mjs`: apply `PrivateThoughts.forBeat(beat, turnRole)` inside `SpeakerLabel.line` (covers `TurnEngine` `directorTurnInput` & `inSceneUserTurnLines`, `HistoryWindow` user lines, `ScribeIntakeAdapter.blockLine`, and `BrainRoundService`).
  - `src/engine/HistoryWindow.mjs`: apply `PrivateThoughts.forBeat(beat, turn.role)` on all direct user/player `beat.text` reads (lines 189, 384–385, 430, 470, 532, 547–550) so zero `((...))` tokens leak into Solo/Ensemble history messages.
  - `src/engine/TurnEngine.mjs`:
    - Build `visiblePlayerText` for `SceneGate.evaluate` from in-scene beats across BOTH `resolvedBeats` (play) and `regenBeatEntries` (regenerate), applying `PrivateThoughts.forBeat(beat, TurnRole.User)` strictly to `SpeakerType.Player` beats.
    - Strip recent user beats via `PrivateThoughts.forBeat(beat, recentTurn.role)` in Solo and Ensemble glossary / `namedText` haystacks.
    - Keep SQLite `storedRawText`/`resolvedBeats` and `ReplyLog` `playerInput` verbatim.
  - `src/engine/Director.mjs`:
    - Strip user beats via `PrivateThoughts.forBeat(beat, turn.role)` in `glossaryHaystack` (lines 666–679).
    - Add unnumbered `EpistemicRule` + WRONG/RIGHT example block right after the numbered `Strict rules:` list in BOTH Solo and Ensemble prompts (preserving all existing numbered rule assertions `10.`, `11.`, `12..17.`).
  - `src/engine/Narrator.mjs`:
    - Add `EpistemicRule` on `Narrator.Settings` and insert into `rulesLines` before `WRONG:`/`RIGHT:` (Solo) and before `EnsembleSecretRule` (Ensemble), preserving existing `outputIndex - 1 / - 2` invariants.
  - `src/engine/CharacterBrain.mjs`:
    - Add epistemic rule line in `rulesLines` right after the canon/lorebook/scene-facts lines.
  - `src/scribe/ScribeIntakeAdapter.mjs`:
    - Strip player beats via `PrivateThoughts.forBeat` in `fromTurns` at `beatText` (before `block.text` and before `fingerprintSource`) and on the `TurnRole.User` `turn.rawText` fallback (protecting `ScribeService`, `PedantService`, and `MuseService`).

### Verification
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` -> 0 hits
- `node --test tests/private-thoughts.test.mjs tests/engine.test.mjs tests/solo-engine.test.mjs tests/story-drive-stage3-engine.test.mjs tests/scribe.test.mjs tests/pedant.test.mjs tests/brain.test.mjs`
- Full `node --test tests/*.test.mjs`

---

## Task 2: Chat UI `((...))` Thought Rendering, UI Tests & Ledger Sync

### Goal
Render `((...))` spans distinctly as private player thoughts in player chat bubbles (without affecting assistant prose or breaking `*...*` italics), add break-it UI tests, and sync `docs/MAJOR-TASKS-LEDGER.md` (recording completed foundation and parking Layer 3).

### Files
- **Modify:**
  - `public/components/BeatTextFormatter.mjs`:
    - Add `Kind.Thought: 'thought'`, `ThoughtClass: 'beat-player-thought'`, `ThoughtTitle: 'Private thought (hidden from AI)'`.
    - Accept optional `{ formatThoughts = false }` on `tokenize(text, options = {})` and `renderInto(container, text, documentRef, options = {})`.
    - When `formatThoughts === true`, scan balanced non-empty `((...))` ranges across the full string first (same single-paren-safe + rollback algorithm as `PrivateThoughts`), then tokenize `*...*` per line while skipping `*` inside thought ranges and splitting `Action` segments cleanly around embedded `Thought` spans. Render `Thought` as `<span class="beat-player-thought" title="Private thought (hidden from AI)">{innerText}</span>`.
    - When `formatThoughts === false`, preserve existing behavior verbatim.
  - `public/components/ChatView.mjs`: pass `{ formatThoughts: beatData.speakerType === ChatView.#Speaker.Player }` (using existing player speaker constant) to `BeatTextFormatter.renderInto` for committed and preview player beats.
  - `public/styles.css`: style `.beat-player-thought` using CSS custom-property tokens only (muted italic, subtle token accent/padding, zero raw colors, zero inline styles).
  - `tests/ui.test.mjs`: update `BeatTextFormatter.Kind` snapshot (`:6299`) to include `Thought: 'thought'`, add break-it unit & DOM tests for `formatThoughts: true` vs `false` (nested single parens, `*action ((thought)) action*`, multiline thoughts, unbalanced `((`, empty `(())`, assistant beats untouched), and verify `public/**` static audit passes.
  - `docs/MAJOR-TASKS-LEDGER.md`: add Epistemic Boundary & Private Player Thoughts (`((...))`) to `Completed Foundations` and park Layer 3 (fast/decision-model automatic private-thought vs. public-action classifier) under `Parked Backlog`.

### Verification
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` -> 0 hits
- `node --test tests/ui.test.mjs`
- Full `node --test tests/*.test.mjs`
