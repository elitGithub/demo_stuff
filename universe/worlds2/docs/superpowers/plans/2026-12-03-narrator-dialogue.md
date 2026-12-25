# Narrator Dialogue & Multi-Turn Chat History — Implementation Plan

Date: 2026-12-03
Spec: [2026-12-03-narrator-dialogue-design.md](../specs/2026-12-03-narrator-dialogue-design.md)
Scope: `universe/worlds`
Baseline `HEAD`: `61d01c5`

Three sequential, independently verifiable tasks (one task per commit, executed in the operator's loop). Task 3 carries spec Decisions 5 and 8; Decisions 6 and 7 are prompt wording inside Task 2.

## Global Constraints

- Operator laws in `/var/www/demo_stuff/AGENTS.md`: no live DB access (tests use `:memory:` or temp files they remove), git read-only, no dependency changes, no file deletion without approval, visible Edit/Write tools only, no emojis.
- Code laws apply to source and tests: one declaration per file; enums TitleCase with `label()`; tag-only docblocks (`@param`, `@returns`, `@throws`) on every method, no prose comments; braces always; no single-letter or `_` throwaway names; no magic strings or inline mode/phase literals (frozen constants / enums); no private method with one caller; no single-use wrappers; no swallowed errors; no defensive fallbacks on guaranteed values; reuse code wherever duplicated.
- Real-flow tests only (no mutant checks by implementers). Run test files one at a time under resource limits from `universe/worlds`:
  `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>.test.mjs`
- Out of scope: separate speaker boxes (Fork 2), `OpenRouterClient` sampling parameters (Fork 4), `CharacterBrain` / `Scribe` / `Pedant` / `Muse` / `BrainRoundService` / UI / schema changes.

---

## Task 1 — Multi-Turn `HistoryWindow.buildMessages()`

### Files
- `src/engine/HistoryWindow.mjs` (modify)
- `tests/engine.test.mjs` (extend)
- `tests/solo-engine.test.mjs` (extend)

### Exact Signatures & Values
1. **`src/engine/HistoryWindow.mjs`:**
   - Import `SpeakerType` (`../store/enums/SpeakerType.mjs`), `TurnRole` (`../store/enums/TurnRole.mjs`), and `TagReader` (`./TagReader.mjs`).
   - Add frozen constants to `HistoryWindow.Settings`:
     - `ParagraphSeparator: '\n\n'`
     - `NarrationTag: 'narration'`
     - `OpeningLeadIn: '[Scene opens.]'`
   - Keep `HistoryWindow.build(options = {})` signature, validation, and return value 100% unchanged (including NOT requiring `turn.role`).
   - Extract shared internal helpers called by both `build()` and `buildMessages()` (no private helper with a single caller):
     - Shared options validator (plain object, `turns` array, positive integer `maxTurns`, valid `budget`, finite non-negative `usedTokens`, boolean `includeSceneHeaders`, valid `awayBeatMode`).
     - Shared turn-sorting & beat-filtering helper (sorts turns by integer `seq`, filters valid beats, sorts beats by `beat.seq ?? 0`, applies `awayBeatMode`, preserves `sceneNumber` and `sceneStateAfter`; accepts boolean `requireRole` so `buildMessages()` validates `typeof turn.role === 'string'` -> `TypeError` and `TurnRole.label(turn.role)` -> `RangeError`, while `build()` leaves `role` unchecked).
     - Shared scene-header formatter (`Number.isInteger(item.sceneNumber)` guard -> `[Scene #N: location | Day D, timeLabel]` or `[Scene #N]`).
   - Add `HistoryWindow.buildMessages(options = {})`:
     - Options: `{ turns, maxTurns, budget, usedTokens = 0, includeSceneHeaders = false, awayBeatMode = HistoryWindow.AwayBeatMode.Raw, wrapAssistantNarration = true }`.
     - Validate `typeof wrapAssistantNarration === 'boolean'` (`TypeError` otherwise).
     - Per-turn beat rendering:
       - `TurnRole.Assistant`:
         - When `beat.speakerType === SpeakerType.Narrator`: trim `beat.text`; if `TagReader.read(trimmed, 'narration').length === 1 && TagReader.outside(trimmed, ['narration']).length === 0`, unwrap to that tag's trimmed body; omit beat if empty; format as `<narration>\n${body}\n</narration>` when `wrapAssistantNarration` is `true`, else `${body}`. Never add `Narrator: ` prefix.
         - Otherwise (`SpeakerType.Character` or non-Narrator): omit beat if `beat.text.trim().length === 0`; format as `${beat.speakerName}: ${beat.text}` (outside `<narration>`).
         - Join non-empty beats with `\n\n`. Drop turn if zero formatted beats remain.
       - `TurnRole.User`:
         - Omit beat if `beat.text.trim().length === 0`; format as `${speakerName}: ${beat.text}` (preserving `AwayDirectorSuffix` when `awayBeatMode === AwayBeatMode.Label` and beat is away).
         - Join non-empty beats with `\n`. Drop turn if zero formatted beats remain.
     - Take `candidateTurns.slice(-maxTurns)` and pack newest-first:
       - For each chronological slice, emit scene headers (`includeSceneHeaders === true` and `Number.isInteger(item.sceneNumber) && item.sceneNumber !== lastSceneNumber`):
         - If index `0` of the slice has `role === TurnRole.Assistant`, hold its scene header for the synthetic opening `user` lead-in (`${headerLine}\n${OpeningLeadIn}`) rather than placing it inside the `assistant` message.
         - Otherwise prepend `${headerLine}\n` to that turn's rendered content.
       - Merge adjacent same-role turns with `\n\n`.
       - If the merged list starts with `TurnRole.Assistant`, prepend `{ role: TurnRole.User, content: leadingHeader ? `${leadingHeader}\n${OpeningLeadIn}` : OpeningLeadIn }`.
       - Compute `messagesTokens = candidateMessages.reduce((total, entry) => total + budget.estimate(entry.content), 0)`.
       - Compute `fitTokens = messagesTokens + (candidateMessages.at(-1)?.role === TurnRole.User ? budget.estimate('\n\n') : 0)`.
       - Break if `budget.limitTokens !== null && usedTokens + fitTokens > budget.limitTokens`.
       - Record accepted `messages` (each entry frozen `{ role, content }`), `tokens: messagesTokens`, `turnCount`.
     - Return `Object.freeze({ messages: Object.freeze(acceptedMessages), tokens: acceptedTokens, turnCount: acceptedTurnCount })`.

### Break-It Tests
- `tests/engine.test.mjs`:
  - Normal `user`/`assistant` turns produce strictly alternating frozen `{ role, content }` entries, Narrator beats wrapped in `<narration>\n...\n</narration>` with no `Narrator:` prefix, Ensemble cast beats rendered as `Name: text` outside `<narration>`.
  - `wrapAssistantNarration: false` emits unwrapped Narrator prose without `Narrator:` prefix.
  - Pre-wrapped `<narration>text</narration>` beat is unwrapped once (no double `<narration><narration>`), and whitespace-only `<narration>   </narration>` beat is omitted (never `<narration>\n\n</narration>`).
  - Consecutive `user`/`user` and `assistant`/`assistant` turns merge with `\n\n`.
  - Leading `assistant` turn prepends `{ role: 'user', content: '[Scene opens.]' }`.
  - `awayBeatMode: Omit` drops away beats; `awayBeatMode: Label` suffixes away user beats.
  - Budget trimming drops oldest turns first; trailing `user` entry accounts for `\n\n` merge margin (`fitTokens`) while returned `tokens` equals exact sum of `budget.estimate(m.content)`; trimming that leaves an `assistant` turn oldest prepends `[Scene opens.]` and still stays within `budget.limitTokens`.
  - Validation errors: non-plain options, non-array `turns`, missing/non-string `turn.role` (`TypeError`), unknown `turn.role` (`RangeError`), non-boolean `wrapAssistantNarration` (`TypeError`), invalid `maxTurns`/`budget`/`usedTokens`/`awayBeatMode`.
  - Existing `HistoryWindow.build()` tests (including turns without `role`) continue passing unchanged.
- `tests/solo-engine.test.mjs`:
  - Cross-scene `includeSceneHeaders: true` with leading `assistant` Turn #1 attaches `[Scene #1: ...]` onto the synthetic `[Scene opens.]` `user` turn (NOT inside the `assistant` message), and emits `[Scene #2: ...]` on the first turn of Scene 2.
  - Missing/null `sceneNumber` never emits `[Scene #null]`.
  - Budget trimming that drops Scene 1's `user` turn and leaves Scene 1's `assistant` turn first attaches Scene 1's header to `[Scene opens.]` and fits `budget.limitTokens`.

---

## Task 2 — Multi-Turn `Narrator`, Dialogue-Forward Prompts (`Narrator` & `Director`), and `TurnEngine` Integration

### Files
- `src/engine/Narrator.mjs` (modify)
- `src/engine/Director.mjs` (modify)
- `src/engine/TurnEngine.mjs` (modify)
- `tests/engine.test.mjs` (update affected assertions + extend)
- `tests/solo-engine.test.mjs` (update affected assertions + extend)

### Exact Signatures & Values
1. **`src/engine/Narrator.mjs`:**
   - Import `TurnRole` (`../store/enums/TurnRole.mjs`).
   - Remove `Narrator.Settings.Tag.History`; add `Narrator.Settings.OpeningLeadIn = '[Scene opens.]'` and `Narrator.Settings.RoleAssistant = TurnRole.Assistant`.
   - Update `Narrator.buildMessages(options = {})` and `Narrator.narrate(options = {})`:
     - Replace `history = ''` option with `historyMessages = []`.
     - Validate `historyMessages`: must be an array (`TypeError`); each entry must be a plain object (`TypeError`), `typeof entry.role === 'string'` (`TypeError`), `TurnRole.label(entry.role)` (`RangeError`), `typeof entry.content === 'string'` (`TypeError`).
     - Normalize `historyMessages`:
       1. Trim each `entry.content`; drop entries with empty trimmed content.
       2. Merge consecutive same-role entries with `\n\n`.
       3. If the first entry has `role === TurnRole.Assistant`, prepend `{ role: TurnRole.User, content: settings.OpeningLeadIn }`.
     - **`system` message:**
       - Solo role line: `You are the Game Master and voice of every non-player character in an ongoing solo adult fiction roleplay. Bring active NPCs to life through spoken dialogue, reactions, and actions woven with concrete scene prose; the player controls the player character.`
       - Ensemble role line: `You are the Narrator and voice of walk-ons and non-cast NPCs in an ongoing adult fiction roleplay. Ground the scene in concrete prose and voice walk-ons or non-cast characters with active spoken dialogue and reactions while leaving named cast members to their own turns.`
       - `<campaign>` (unchanged).
       - Solo `<player>` moved into `system` (when `trimmedPlayerSummary.length > 0`), no negative warning banner:
         - Named player: `Player character (${playerShort}, controlled by the player):` + `trimmedPlayerSummary`.
         - Unnamed player: `Player character (controlled by the player):` + `trimmedPlayerSummary`.
       - `<rules>`:
         - Single `playerOwnershipRule` (spec Decision 7):
           `Player boundary (strict): Never write speech, spoken lines, internal thoughts, feelings, choices, or actions for ${playerRef}. Never make ${playerShort}, "you", a pronoun referring to ${playerShort}, or a part of ${playerShort}'s body the grammatical subject of any verb of speech, musing, thought, feeling, movement, touch, gaze, or observation, and never write quoted speech or musing by ${playerShort}. Only exception: a brief involuntary body state the scene forces on ${playerShort} (sweat, hard breathing, a racing heartbeat).`
         - Solo rules (exact numbered 1-8 + `WRONG`/`RIGHT` with double-quoted speech + optional forced relation + output format `<narration>your in-scene response: NPC dialogue in double quotes, actions, and world reactions</narration>` per spec Section 2.3). Rule 6 uses the spec's Decision 6 wording: `<scene_state> and <this_turn> are background the player already knows—never quote, repeat, paraphrase, or summarize their wording; start from what happens next, building on any spoken or acted beats already in <this_turn>.`
         - Ensemble rules (exact numbered 1-6 + optional forced relation + output format `<narration>your in-scene response: scene prose and walk-on dialogue in double quotes</narration>` per spec Section 2.3).
     - **Final `user` message:**
       - Solo volatile blocks: `<scene_state>`, `<active_encounters>`, `<glossary>`, `<this_turn>`, `<style>`, `<direction>`.
       - Ensemble volatile blocks: `<glossary>`, `<story_state>`, `<this_turn>`, `<style>`, `<direction>`.
       - `<direction>` appends positive 1-line cue (Fork 3 Option A):
         - Solo: `Write active NPCs' spoken replies, physical reactions, and world consequences; stop where ${playerShort} acts next.`
         - Ensemble: `Ground the scene and voice any active walk-ons in dialogue; leave named cast replies and ${playerShort}'s next action open.`
       - If the last normalized history entry has `role === TurnRole.User`, pop it and prepend its `content` onto `finalUserContent` separated by `\n\n`.
     - Return `Object.freeze([systemMessage, ...normalizedHistory, finalUserMessage])`.
   - `Narrator.narrate()` passes `historyMessages` through to `Narrator.buildMessages()`; streaming via `ReplyStreamSplitter({ visibleTag: 'narration' })` unchanged.

2. **`src/engine/Director.mjs`:**
   - Solo strict rule 7 (`:537`):
     `7. Always emit <pacing>narrator_only</pacing> and a concrete <narrator> directive naming how active NPCs verbally and physically engage with the scene (what they say, ask, or push on—never finished prose). NEVER emit <direction>, <walkons>, <present>, <remote>, or <offscreen>.`
   - Solo `<narrator>` format line (`:563`, spec Decision 7; the `length` attribute is added in Task 3):
     `<narrator>{brief instructions for the Narrator: what active NPCs say, ask, or do to engage the player, plus key environmental beats; NPC and world beats only, never the player character's choices or actions; not finished prose}</narrator>`
   - Ensemble `<narrator>` format line (`:795`, spec Decision 7; the `length` attribute is added in Task 3):
     `<narrator>{brief instructions for the Narrator: scene grounding, arrivals, and what walk-ons or non-cast NPCs say or do to engage the scene; NPC and world beats only, never the player character's choices or actions; never direct named cast dialogue here; not finished prose}</narrator>`
   - The player-agency rule (`playerAgencyRule`, `:524`; rule 9 solo at `:538`, rule 11 ensemble at `:768`) unchanged.

3. **`src/engine/TurnEngine.mjs`:**
   - Add frozen `HistoryMode: Object.freeze({ Text: 'text', Messages: 'messages' })` to `TurnEngine.Settings`.
   - Add private helper `#estimateMessagesTokens(budget, messages)` returning `messages.reduce((total, message) => total + budget.estimate(message.content), 0)` (called by solo Narrator assembly AND `#assembleBudgetedContext`).
   - Update `#assembleBudgetedContext` (still shared by Ensemble Narrator and `CharacterBrain`):
     - Accept `historyMode = TurnEngine.Settings.HistoryMode.Text`.
     - Use `#estimateMessagesTokens` for mandatory/glossary/slice token accounting.
     - When `historyMode === HistoryMode.Text` (`CharacterBrain`): keep `HistoryWindow.build(...)` + `<history>` wrapper margin unchanged, returning `{ glossaryText, storyState, history }`.
     - When `historyMode === HistoryMode.Messages` (Ensemble Narrator): pass `[]` for empty history during mandatory/glossary/slice passes, compute `historyUsedTokens = #estimateMessagesTokens(budget, withSliceMessages)`, call `HistoryWindow.buildMessages({ turns: historyTurns, maxTurns: historyMaxTurns, budget, usedTokens: historyUsedTokens, includeSceneHeaders: false, awayBeatMode, wrapAssistantNarration: true })`, and return `{ glossaryText, storyState, historyMessages: historyWindow.messages }`.
   - Update solo Narrator assembly (`:1212-1365`):
     - Pass `historyMessages: []` when checking mandatory/active/glossary budgets with `#estimateMessagesTokens`.
     - Compute `historyUsedTokens = #estimateMessagesTokens(narratorBudget, withGlossaryMessages)`.
     - Call `HistoryWindow.buildMessages({ turns: priorTurns, maxTurns: engineSettings.SoloNarratorHistoryMaxTurns, budget: narratorBudget, usedTokens: historyUsedTokens, includeSceneHeaders: profile.crossSceneNarratorHistory, wrapAssistantNarration: true })`.
     - Pass `historyMessages: soloHistoryWindow.messages` into `Narrator.narrate(...)`.
   - Update ensemble Narrator assembly (`:1386-1430`):
     - Pass `historyMode: engineSettings.HistoryMode.Messages` to `#assembleBudgetedContext`, accept `historyMessages` in `buildMessages`, and pass `historyMessages: narratorContext.historyMessages` into `Narrator.narrate(...)`.
   - Keep `TurnEngine.Settings.HistoryTag` (still used by `CharacterBrain`).

### Existing Tests to Update & Break-It Tests to Add
- Update affected assertions mapped by the builder check:
  - `tests/engine.test.mjs`: lines `2331`, `3243-3251`, `8146`, `8526-8531`, `8600-8605`.
  - `tests/solo-engine.test.mjs`: lines `328`, `342`, `347`, `2073`, `2077-2078`, `2350-2361`, `3280`, `3434-3436`, `3521-3524`, `3741-3743`, `3767`, `3769`, `3774-3789`, `3849`, `3851`, `3911`, `3928`, `3947-4061`, `4108-4154`, `4218-4231`, `4287`.
- Add break-it tests:
  - `Narrator.buildMessages`: empty history, normal pairs, leading `assistant` -> `[Scene opens.]`, consecutive same-role merge, trailing `user` merged into final `user` message, blank history entries dropped, invalid `historyMessages` types/roles throw `TypeError`/`RangeError`, `<player>` in `system` (named & unnamed) with no negative warning banner, single `Player boundary (strict)` rule in `system`, dialogue-bearing `RIGHT` example with double quotes, positive 1-line `<direction>` cue (and absence of `External-camera boundary` in `<direction>`).
  - `Narrator.narrate`: passes multi-turn `messages` to `client.stream`, streams `<narration>` chunks live via `ReplyStreamSplitter`.
  - `Director.planTurn`: verifies solo rule 7 + solo/ensemble `<narrator>` verbal-engagement instructions.
  - `TurnEngine`: solo multi-turn run (including Turn #1 assistant opening + follow-up turns) sends strictly alternating `system -> user -> assistant -> ... -> user` messages within `RequestBudget`; ensemble multi-turn run sends cast beats outside `<narration>` and omits away beats while leaving `CharacterBrain` `<history>` unchanged; `regenerateLastTurn` sends exact pre-turn history without duplicating the regenerated turn.
- Run both `tests/engine.test.mjs` and `tests/solo-engine.test.mjs` (plus `tests/ui.test.mjs` / `tests/generator.test.mjs` as sanity check) one file at a time under memory/time limits.
- `tests/solo-engine.test.mjs:3769` `DirectorNarratorTemplate` is one shared string today (solo `:563` and ensemble `:795` are identical); Decision 7 makes them differ. Replace it with two frozen constants, a solo template asserted at `:3851` and an ensemble template asserted at `:3911` and `:3928`, each holding the full Task 2 format line.
- Tests read the Narrator `<direction>` through `TagReader.read(...)`, never a literal `<direction>` string (Task 3 adds an attribute to the tag).
- Task 2 prompt assertions also cover: the involuntary-state exception and body-part subject wording in `system`; the solo rule 6 `<scene_state>` no-repeat wording; the "never the player character's choices or actions" wording in both Director `<narrator>` format lines.

---

## Task 3 — Narrator Length Word and Tag-Only Line Strip (spec Decisions 5 and 8)

### Files
- `src/engine/Director.mjs` (modify)
- `src/engine/Narrator.mjs` (modify)
- `src/engine/TurnEngine.mjs` (modify)
- `tests/engine.test.mjs` (update affected assertions + extend)
- `tests/solo-engine.test.mjs` (update affected assertions + extend)

### Exact Signatures & Values
1. **`src/engine/Director.mjs`:**
   - Extract the responder length parse at `:1268-1274` into one private static helper `#readLength(attributes)` returning a value from `settings.Length.ValidValues`: `Director.#readAttr(attributes, settings.Attr.Length).toLowerCase()` (`#readAttr` at `:201-204` already trims and returns `''` when absent; no second trim), then the `ValidValues.includes` check with `settings.Length.Medium` fallback; the responder parse calls it.
   - Plan gains `narratorLength`: `Director.#readLength(narratorTags[0].attributes)` when a `<narrator>` tag exists (`:1130-1133`); `settings.Length.Medium` when the tag is missing and when `directorMissed` is true. Returned in the frozen plan next to `narratorDirective` (`:1451`).
   - Solo rule 7 (`:537`) and both `<narrator>` format lines (`:563`, `:795`) gain `length="short|medium|long"` on `<narrator>`, wording otherwise as Task 2 left it (spec Part 3).
2. **`src/engine/Narrator.mjs`:**
   - `buildMessages` and `narrate` take a required `length` option; no default. Validation lives only in `buildMessages`: `const trimmedLength = Narrator.#requireNonEmptyString(length, 'length');` (`:58-65`; non-string -> `TypeError`, blank -> `RangeError`), placed with the other `#requireString(...)` option checks, after the `playerName` check (`:125`). `narrate` destructures `length` with no default and no own check, and passes it to `buildMessages`. Add `length: string` to both docblock option types.
   - Add frozen `Settings.Attr: Object.freeze({ Length: 'length' })`. The opening tag is built from `settings.Tag.Direction` and `settings.Attr.Length`: `<direction length="${trimmedLength}">${directionBody}</direction>`.
   - Add frozen `Settings.TagOnlyLinePattern: /^<[^<>]*>$/` and `Settings.ExtraBlankLinesPattern: /\n{3,}/g`.
   - In `narrate`, inline (one caller, no helper), after the existing `narration` resolution (`:374-386`): split on `settings.LineSeparator`, drop lines whose trimmed text matches `TagOnlyLinePattern`, join with `settings.LineSeparator`, replace `ExtraBlankLinesPattern` with `settings.SectionSeparator`, trim. Streamed `onDelta` chunks untouched.
3. **`src/engine/TurnEngine.mjs`:**
   - Add `length: plan.narratorLength` to: the three solo budget `Narrator.buildMessages` calls (`:1229`, `:1299`, `:1325`), the ensemble `buildMessages` closure (`:1391`), and both `narratorPayload` literals (`:1352` solo, `:1419` ensemble) that `Narrator.narrate` spreads at `:1436`. `plan` is in scope at every site (`:988`); no fallback.

### Existing Tests to Update
Line numbers are HEAD before Task 2; Task 2 shifts them, so the implementer re-finds each call by `grep -n "Narrator\.\(buildMessages\|narrate\)("`.
- Every direct Narrator call in tests gains `length` (a missing `length` now throws `TypeError` inside `buildMessages`, which `narrate` calls before its model, `replyReserve`, client and abort checks, so those tests would pass or fail for the wrong error):
  - `tests/solo-engine.test.mjs`: `3274`, `3283`, `3292`, `3302`, `3438`, `3448`, `3939`, `3969`, `3979`, `3997`, `4013`, `4027`, `4037`, `4049`, `4135`, `4144`.
  - `tests/engine.test.mjs`: `2237`, `8143`, `8235`, `8252`, `8268`, `8294`, `8314`, `8335`, `8349-8353`.
  - Every Narrator call Task 2 adds.
  - `tests/engine.test.mjs:8346-8348` stay as they are (they throw before `buildMessages`).
- The Task 2 solo and ensemble `<narrator>` template constants (split from `tests/solo-engine.test.mjs:3769`) and the rule-7 constant (`:3767`, asserted at `:3849`) take the final spec Part 3 text.
- `buildTaggedDirectorPlan` (`tests/engine.test.mjs:344-391`, writes `<narrator>${narratorDirective}</narrator>` at `:390`): add an optional `narratorLength` option that renders ` length="..."` on `<narrator>` only when given; existing callers unchanged. Add `narratorLength?: string` to its docblock.
- Existing plan assertions (`tests/engine.test.mjs:725`, `:803`, `:5798`; `tests/solo-engine.test.mjs:2191`) gain a `narratorLength` assertion beside them.

### Break-It Tests
- `Director.planTurn` (solo and ensemble): `length="short"` -> `'short'`; `length="LONG "` -> `'long'`; missing, blank or unknown -> `'medium'`; no `<narrator>` tag -> `'medium'`; director miss -> `'medium'`; responder `length` results unchanged; each mode's prompt contains its full spec Part 3 `<narrator length="short|medium|long">{...}</narrator>` line, asserted as the whole string (the bare attribute already sits on the ensemble `<direction>` line at `:796`).
- `Narrator.buildMessages`: `<direction length="long">` from `length: 'long'`; missing / non-string `length` -> `TypeError`; blank -> `RangeError`.
- `Narrator.narrate`: the opening of the real reply at `local/model-replies.log` lines 2381-2386 (copied into the test: `<open up new section>`, the non-explicit clothing-store paragraph, and `<explicit camera boundary - describe the walk-ons and environment>`, each on its own line inside `<narration>`, followed by one neutral closing paragraph) returns `narration` without those lines and without a run of three newlines; prose containing an inline `<` (`"I <3 you," she says.`) is kept whole; a reply made only of tag lines returns `narration === ''`; `onDelta` receives the unfiltered streamed chunks.
- `TurnEngine` solo and ensemble runs: the Director's `length` reaches the Narrator request as `<direction length="...">`; an all-tag-lines Narrator reply goes down the existing empty-narration warning path (`:1473`).
