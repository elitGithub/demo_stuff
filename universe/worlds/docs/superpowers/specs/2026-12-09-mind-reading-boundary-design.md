# Epistemic Boundary & Private Player Thoughts (`((...))`) Design

Date: 2026-12-09
Scope: `universe/worlds`
Status: Approved by operator (2026-12-09)
Trigger: Playtest of *Echoes of Eldoria (Solo)* (`4033f65a`, Turn #3 -> Turn #7) where player wrote an unspoken memory inside `*asterisks*` (`*The last thing I recall is stepping through a door at my work*`), `Director` misread it as spoken dialogue (`specifically asking about the "door" mentioned`), and `Narrator` had Elara say `"You said a door. At your work."`

## Locked Operator Rulings (2026-12-09)

1. **Two-layer defense (Layer 1 + Layer 2):**
   - **Layer 1 (Epistemic prompt rules):** Natural `*...*` syntax continues to work with zero friction; explicit no-mind-reading rules in `Director`, `Narrator`, and `CharacterBrain` forbid treating unspoken thoughts, memories, private backstory, or `Narrator (player):` lines as NPC knowledge.
   - **Layer 2 (Optional `((...))` private player thought syntax):** `*...*` remains actions/narration; `((...))` marks explicit private player thoughts.
2. **Hard strip in BOTH Solo and Ensemble (Option A):**
   - *"If the narrator doesn't see it, it can't know about it."*
   - Code strips `((...))` from ALL NPC-facing and world-processing model inputs (`Director`, Solo & Ensemble `Narrator`, Ensemble `CharacterBrain`, `Scribe`, `Pedant`, `GlossaryMatcher`, and `SceneGate`).
   - Raw user messages (including `((...))`) remain persisted verbatim in SQLite (`turns.raw_text`, `beats.text`), rendered distinctly in chat UI, and preserved across Edit Turn, Regenerate, and reply logs.
3. **Future Layer 3 (parked):** Automatic private-thought vs. public-action classification via a fast decision model is deferred to `docs/MAJOR-TASKS-LEDGER.md` Parked Backlog.

## Non-Goals & Anti-Goals

Non-goals:
- No SQLite schema change (`v7` stays intact; raw text in `turns` and `beats` keeps `((...))` verbatim).
- No separate LLM classifier call per turn (Layer 3 parked).
- No new files under `public/components/` (preserves `tests/ui.test.mjs` static audit).
- Ensemble Narrator unprompted walk-on tuning and `RP #18` model defaults remain separate follow-ups.

Anti-goals:
- Any token inside a player's `((...))` reaches `Director`, `Narrator`, `CharacterBrain`, `Scribe`, `Pedant`, `GlossaryMatcher`, or `SceneGate`.
- Single-parenthesis prose `(like this)` or assistant-authored text is mangled or stripped.
- A thought-only player message `((I need to leave.))` crashes `TurnEngine`, `Director`, `Narrator`, or `CharacterBrain` with an empty-turn error.
- Unbalanced `((` without closing `))` swallows the rest of the message silently.

---

## 1. Layer 2 — `PrivateThoughts` Pure Stripper (`src/engine/PrivateThoughts.mjs`)

One frozen class `PrivateThoughts` (`static Settings = Object.freeze({...})`, `static { Object.freeze(this); }`):

### Parsing & Stripping Rules (`PrivateThoughts.strip(text)`)
- Validates `typeof text === 'string'` (`TypeError` otherwise).
- Linear character scanner (no catastrophic backtracking):
  - Opens a candidate private-thought span at `((` with `parenDepth = 0`.
  - Inside an active span: `(` increments `parenDepth`; when encountering `))` while `parenDepth > 0`, consume ONLY one `)` to decrement `parenDepth` (so `((door (at work)))` and `(((foo)))` close the inner `)` first and match the real outer `))`). When `parenDepth === 0` at `))`, the span closes.
  - **Empty / whitespace-only spans (`(())`, `((   ))`):** NOT treated as thoughts — leave verbatim as literal text and advance past `))` so subsequent thoughts like `((   )) ((real))` still strip cleanly.
  - **Unclosed `((` reaching EOF:** roll back to `start + 1` (advancing 1 char, not 2) and emit the single `(` as literal text, so `(((foo))` strips `((foo))` leaving `(` and `((unclosed ((closed))` strips `((closed))`.
  - Supports nested `((outer ((inner)) outer))`, multiple `((...))` spans in one message, and multi-line `((...))` spans.
  - Does NOT touch single `(...)` parentheticals.
- Whitespace cleanup after removing `((...))` spans:
  - Collapse repeated horizontal spaces (`[ \t]{2,}`) left around a removed span on each line, trim leading/trailing horizontal spaces per line, collapse `3+` consecutive newlines to `\n\n`, and trim outer whitespace.

### Visible Text & Fallback (`PrivateThoughts.visibleText(text)`)
- Calls `stripped = PrivateThoughts.strip(text)`.
- If `stripped.length > 0`:
  - If `PlayerSceneHeader.parse(text)` matched a leading header AND `stripped === header.rawHeader` AND `PrivateThoughts.hasThought(text)` (e.g. `*[09:15, Morning]*\n((I need to leave.))`): append `\n*(remains silent)*` so the model sees both the header and silence without any leaked thought.
  - Otherwise returns `stripped`.
- If `text.trim().length > 0` AND `PrivateThoughts.hasThought(text)` (i.e. the player's entire visible turn was private `((...))` thought(s)): returns `PrivateThoughts.Settings.SilentFallback` (`'*(remains silent)*'`), ensuring downstream prompts always receive a non-empty turn indicating silence without leaking a single token of the thought.
- Otherwise returns `''`.

### Beat Helper (`PrivateThoughts.forBeat(beat, turnRole)`)
- Strips when `turnRole === TurnRole.User && (beat.speakerType === SpeakerType.Player || beat.speakerType === SpeakerType.Narrator)` so unmarked player beats converted to `SpeakerType.Narrator` by `convertUnmarkedToNarrator` (cut-away scenes, thought-only turns in Ensemble, or `TurnMode.Narrator`) can NEVER re-expose `((...))` tokens. Assistant turns (`TurnRole.Assistant`) and `@Name:` cast beats are NOT stripped.
- Returns `PrivateThoughts.visibleText(beat.text)` for matching user player/narrator beats, otherwise `beat.text`.

---

## 2. Model-Facing Chokepoints (Zero-Leakage Enforcement)

Every place where player turn text enters a model prompt, matcher, or gate uses `PrivateThoughts`:

1. **`src/engine/SpeakerLabel.mjs` (`SpeakerLabel.line`):**
   - Uses `PrivateThoughts.forBeat(beat, turnRole)` when formatting the line so every caller (`TurnEngine` `directorTurnInput` & `inSceneUserTurnLines`, `HistoryWindow` user lines, `ScribeIntakeAdapter.blockLine`, and **`BrainRoundService.run`** via `#turnsText` -> `BrainSummaryRequest` / `BrainRoundRequest` / `HistoryWindow` / `StorySlice` `namedText`) automatically receives stripped visible text (and `*(remains silent)*` on thought-only player beats).
2. **`src/engine/HistoryWindow.mjs`:**
   - Pass every direct `beat.text` read on user/player turns (lines 189, 384–385, 430, 470, 532, 547–550) through `PrivateThoughts.forBeat(beat, turn.role)` so zero raw `((...))` tokens leak into Solo or Ensemble `historyMessages` (including `Narrator` and `CharacterBrain`).
3. **`src/engine/TurnEngine.mjs`:**
   - **Order of operations in `#executePipeline`:**
     1. Parse `PlayerSceneHeader.parse(rawPlayerText)` first (unaffected by `((...))`).
     2. Compute `visiblePlayerText` across BOTH normal turns (`resolvedBeats`) AND `regenerateLastTurn` (`regenBeatEntries`, where `resolvedBeats === null`), joining `PrivateThoughts.forBeat(beat, TurnRole.User)` over in-scene beats (scoping stripping strictly to `SpeakerType.Player` beats so `@:` / `@Name:` beats stay intact, while `regenerateLastTurn` never throws `TypeError`).
     3. Pass `visiblePlayerText` to `SceneGate.evaluate({ ..., playerText: visiblePlayerText })` — so thinking `((I wish it were midnight))` NEVER triggers `PlayerTimeCuePattern` or unlocks a scene fact update/drop!
     4. Strip recent user beats via `PrivateThoughts.forBeat(beat, recentTurn.role)` in `SoloGlossaryHistoryTurns` haystack and Ensemble `namedText` / `GlossaryMatcher` haystacks so thinking `((I wonder about the Secret Guild))` NEVER injects that glossary definition into Narrator or CharacterBrain!
     5. Raw `storedRawText` and `resolvedBeats` stored in SQLite (`commitTurnPair`) remain **100% verbatim** with `((...))` intact!
     6. `ReplyLog` `turn` record keeps `playerInput: loggedPlayerInput` verbatim so playtest logs show what the player actually typed.
4. **`src/engine/Director.mjs`:**
   - In `glossaryHaystack` (lines 666–679): strip user beats via `PrivateThoughts.forBeat(beat, turn.role)`.
   - `turnInput` arrives already stripped via `SpeakerLabel.line` in `TurnEngine` (and note direct callers passing raw player text to `Director.planTurn` without `SpeakerLabel.line` can strip `turnInput` or pass pre-formatted lines).
5. **`src/scribe/ScribeIntakeAdapter.mjs` (`ScribeService`, `PedantService`, AND `MuseService`):**
   - In `fromTurns`: strip player beats via `PrivateThoughts.forBeat` when building `beatText` (line 156, BEFORE `block.text` at line 185 AND BEFORE `fingerprintSource` at line 199), AND strip the `turn.rawText` fallback (lines 128–136) for `TurnRole.User` turns!
   - Result: `ScribeService` never files a private `((...))` thought as public world canon and does not spuriously re-read turns when only a `((...))` thought is edited; `PedantService` never flags an NPC for "ignoring" a private thought; `MuseService.suggestDevelopment` (which reads via `ScribeIntakeAdapter.fromTurns` -> `transcript`) never sees private thoughts.

---

## 3. Layer 1 — Epistemic / No Mind-Reading Prompt Rules

Protects natural `*...*` thoughts, memories, private backstory, and `@:` narrator-only facts even when the player does not use `((...))`:

1. **`src/engine/Director.mjs` (both Solo and Ensemble):**
   - Place `Director.Settings.EpistemicRule` and its 1-line WRONG/RIGHT example as an unnumbered `Information boundary (no mind-reading):` block right after the numbered `Strict rules:` list (preserving ALL existing numbered rule assertions `10.`, `11.`, `12.`, `13.`, `14.`, `15.`, `17.`):
     - `Information boundary (no mind-reading): Treat shared world narration, established routines, and visible actions inside *asterisks* as true canon that relevant NPCs know or see. However, NPCs and cast members NEVER hear or read unspoken inner thoughts, silent memories ("I recall...", "I think to myself..."), or secrets framed as unshared unless spoken aloud or revealed in play (unless telepathy is canon). NEVER put unspoken inner thoughts into <narrator>, <direction>, <situation>, or <fact> as something an NPC heard or knows.`
     - `WRONG <narrator>: Elara asks Frost about the door at his work that he remembered.`
     - `RIGHT <narrator>: Elara notices Frost's shock and dead phone and presses him on how he ended up in the clearing.`
2. **`src/engine/Narrator.mjs` (Solo & Ensemble):**
   - Add `Narrator.Settings.EpistemicRule` and insert it into `rulesLines` **before** `WRONG:`/`RIGHT:` (Solo) and **before** `EnsembleSecretRule` (Ensemble), preserving existing `ruleLines[outputIndex - 1] === SecretRule` and `ruleLines[outputIndex - 2].startsWith('RIGHT:')` invariants:
     `Information boundary: Treat shared world narration, established routines, and visible actions inside *asterisks* as canon relevant NPCs know or see; however, NPCs and walk-ons NEVER hear or read unspoken inner thoughts, silent memories, or secrets framed as unshared unless spoken aloud or revealed in play.`
3. **`src/engine/CharacterBrain.mjs` (Ensemble):**
   - Add a concise epistemic rule line in `rulesLines` right after the canon/lorebook/scene-facts lines:
     `Information boundary: Treat shared world narration, routines, and visible actions in the transcript as canon; however, ${characterName} NEVER hears or reads unspoken inner thoughts, silent memories, or secrets framed as unshared unless spoken aloud or revealed in play.`

---

## 4. Chat UI Formatting (`public/components/BeatTextFormatter.mjs`, `public/components/ChatView.mjs`, `public/styles.css`)

*(Zero new files under `public/components/`.)*

- Extend `BeatTextFormatter`:
  - Add `ThoughtClass: 'beat-player-thought'` (distinct from existing `.beat-thoughts` CharacterBrain disclosure panel), `ThoughtTitle: 'Private thought (hidden from AI)'`, `Kind.Thought: 'thought'`.
  - `BeatTextFormatter.tokenize(text, options = {})` and `renderInto(container, text, documentRef, options = {})` accept optional `{ formatThoughts = false }`:
    - When `formatThoughts === false` (default — assistant turns, `@:` narrator beats, and existing direct callers): behavior is 100% unchanged; assistant prose containing `((...))` is NEVER falsely labeled as a private player thought!
    - When `formatThoughts === true` (`SpeakerType.Player` user beats in `ChatView.mjs`):
      1. Scan balanced non-empty `((...))` ranges across the full string FIRST (same single-paren-safe + rollback algorithm as `PrivateThoughts`, supporting multi-line `((line 1\nline 2))`, leaving empty `(())` / unbalanced `((` / single `(...)` as plain text).
      2. Tokenize `*action*` per line while skipping `*` inside thought ranges and splitting `Action` spans cleanly around embedded `Thought` spans (so `*I nod ((she's lying)) slowly*` renders `Action("I nod ")`, `Thought("she's lying")`, `Action(" slowly")` without breaking `*...*` italics!).
    - Render `Kind.Thought` as `<span class="beat-player-thought" title="Private thought (hidden from AI)">{innerText}</span>`.
- In `public/components/ChatView.mjs`: pass `{ formatThoughts: beatData.speakerType === 'player' }` (via existing speaker-type constant) to `BeatTextFormatter.renderInto` when rendering committed and preview player beats.
- In `public/styles.css`: style `.beat-player-thought` using CSS custom-property tokens ONLY (`font-style: italic; color: var(--text-muted);`, subtle token border/padding, zero raw colors, zero inline styles).

---

## 5. Known Existing Test Updates & Verification Plan

Existing tests to update cleanly:
- `tests/ui.test.mjs:6299`: update `BeatTextFormatter.Kind` snapshot assertion to include `Thought: 'thought'`, and add tests for `formatThoughts: true` vs `false` (nested single parens, `*action ((thought)) action*`, multi-line thoughts, unbalanced `((`, empty `(())`, assistant beats unaffected) + `public/**` static audit.
- `tests/engine.test.mjs` & `tests/solo-engine.test.mjs`: `Director` numbered rules (`10.`, `11.`, `12..17.`) and `Narrator` `outputIndex - 1 / - 2` assertions remain intact by placement!

New break-it tests (`tests/private-thoughts.test.mjs`, isolated `:memory:` SQLite only):
- `PrivateThoughts.strip` / `visibleText` / `hasThought` / `forBeat`: inline, multiple spans, multiline, nested single parens `((door (at work)))`, triple parens `(((foo)))`, unclosed rollback `(((foo))` and `((unclosed ((closed))`, empty `(())` / `((   ))` left literal before `((real))`, single `(aside)` untouched, `*I nod ((she's lying)) slowly*`, thought-only message -> `*(remains silent)*`, `*[09:15, Morning]*\n((thought))` header + silent fallback, non-player beats (`@:`, `@Name:`, assistant) untouched, non-string throws `TypeError`.
- End-to-end `TurnEngine` (Solo & Ensemble), `ScribeService`, `PedantService`, `MuseService`, and `BrainRoundService`:
  - Player message `*I stare at her.* Where am I? ((The last thing I recall is stepping through a door at my work.))`:
    - Assert raw SQLite `userTurn.rawText` and `userTurn.beats[0].text` preserve `((...))` verbatim.
    - Assert ZERO occurrences of `"door"` or `"work"` in `Director`, Solo `Narrator`, Ensemble `Narrator`, Ensemble `CharacterBrain` (both current turn AND subsequent turn's history!), `ScribeService`, `PedantService`, `MuseService`, and `BrainRoundService` request payloads!
    - Assert `regenerateLastTurn` works cleanly without throwing and still strips `((...))` from `SceneGate` and all model prompts.
    - Assert `GlossaryMatcher` does NOT load a glossary entry mentioned ONLY inside `((...))`.
    - Assert `SceneGate` does NOT accept `<time cause="player">` when the time cue (`midnight`) appears ONLY inside `((...))`.
    - Assert thought-only turn `((I wonder if she's lying.))` completes cleanly with `*(remains silent)*` sent to models.
  - Epistemic prompt rule present in `Director` (Solo & Ensemble), `Narrator` (Solo & Ensemble), and `CharacterBrain`.
- Update `docs/MAJOR-TASKS-LEDGER.md`: record Layer 3 (automatic fast/decision-model private-thought vs. public-action classifier) in `Parked Backlog`.
