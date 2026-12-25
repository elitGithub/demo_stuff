# Narrator Dialogue & Multi-Turn Chat History

Date: 2026-12-03
Scope: `universe/worlds`
Ledger: `~/.claude/projects/-var-www-demo-stuff/sdd-snapshots/2026-12-03-narrator-dialogue/ledger.md`

## Why

The Narrator AI describes actions and scenery instead of making characters speak and actively roleplay with the user (example from playtest: `"The freckled redhead's pace slows but doesn't stop as rough hands grab her shoulders...."`). This affects both campaign types:

- **Solo:** `CharacterBrain` does not run (`usesCharacterBrains: false`), so the Narrator is the sole voice of all active encounter NPCs.
- **Ensemble:** The Narrator voices walk-ons, bystanders, and `narrator_only` turns while leaving named cast members to `CharacterBrain`.

Three concrete causes live in the current code:

1. **Single-message flattened history (`Narrator.mjs:248-251`, `HistoryWindow.mjs:173`):** All prior turns are flattened into one `<history>` text block inside a single `user` message with `Narrator:` prefixes, instead of real alternating `user` / `assistant` turns (as SillyTavern sends). Chat-tuned RP models fall into summary/narration mode rather than conversational turn-taking.
2. **Passive camera framing and 3x negative repetition (`Narrator.mjs:142, 176-188, 212, 243-246`):** The heavy negative `"External-camera boundary: NEVER..."` rule is repeated three times—including at the very end of `<direction>` right before generation. The sole `RIGHT:` example (`#L179`) is pure scenery with zero dialogue, the `<narration>` placeholder reads `"the scene narration"`, and `<rules>` never directs NPCs to speak or engage verbally (only `"Put NPC dialogue in double quotes"`).
3. **Environment-first Director framing (`Director.mjs:537, 563, 795`):** Director's `<narrator>` slot asks for `"environment and NPCs only"` without prompting for what active NPCs or walk-ons want to say, ask, or push on verbally.

## Operator Decisions (2026-12-03)

1. **Fork 1 -> Option B (Both modes, multi-turn history + prompt rewrite, keep `<narration>`):** Switch Narrator requests in both `solo` and `ensemble` to real alternating `user` / `assistant` history messages, rewrite Narrator and Director prompts for active spoken dialogue plus narration, and keep the `<narration>` output wrapper (reworded away from passive `"the scene narration"`).
2. **Fork 2 -> Option A (Single Narrator box, blended prose + quotes):** Keep one Narrator beat with `"quoted NPC dialogue"` woven directly with actions and scene prose. Separate speaker boxes (Zeta/SecretX style) are explicitly deferred.
3. **Fork 3 -> Option A (Strict player-ownership once in `system` + positive 1-line cue in `<direction>`):** Keep the strict no-gaze/no-action player-ownership boundary once in `system` (replacing the scenery-only `RIGHT:` example with an NPC actively speaking to the player), drop the copy from `<player>`, and replace the negative `External-camera` wall at the bottom of `<direction>` with a positive 1-line cue.
4. **Fork 4 -> Option A (Sampling out of scope):** Do not change `OpenRouterClient` sampling parameters (`temperature`, `min_p`, etc.) in this change; fine-tuning belongs to Major Task #2 / memory work.

Added after measuring the 66 Narrator replies of the 2026-12-02 solo session (campaign `28cc3c63`, `local/model-replies.log`):

5. **Reply length -> Director picks the word:** the Director adds `length="short|medium|long"` on `<narrator>` every turn (the same words the ensemble cast already gets on `<direction>`, `Director.mjs:796`); the Narrator receives it as `<direction length="...">`. No numbers, no `max_tokens` cut. Saved `explicit` style text untouched. (Replies ran 285-1460 output tokens; the word salad sits in the tail paragraphs.)
6. **Situation echo -> no-repeat rule:** the Director's `Situation:` line stays in the solo `<scene_state>` (`TurnEngine.mjs:1225`); the Narrator rule says `<scene_state>` is background and its wording is never repeated or paraphrased. (Replies at log lines 2265 and 2674 open with the `<situation>` sentence word for word.)
7. **Player side -> Director and Narrator:** a brief involuntary body state of the player character is allowed when the scene forces it (sweat, hard breathing, heartbeat); anything the player chooses (moving, touching, speaking, looking, deciding) is never written. The Narrator's player boundary gains this allowance and also covers the player's body parts as subjects; the Director's `<narrator>` format line (solo and ensemble) says NPC and world beats only, never the player character's choices or actions. The Director's player-agency rule (rule 9 solo, rule 11 ensemble) stays. (The Director asked for "Frost's reactions", log 2240; the Narrator wrote "your left hand slides across her calf", log 2228.)
8. **Leaks -> strip tag-only lines:** before the reply is saved, `Narrator.narrate` drops every line of the narration that is only a `<...>` tag. Such lines still show while streaming; the committed turn re-renders from the saved text (`ChatView.mjs:277`). Saved turns from before this change are untouched. No code check for copied player text. (Log 2382, 2386.)

## Goals, Non-Goals, Anti-Goals

### Goals
- Both `solo` and `ensemble` Narrator calls send real alternating `system -> user -> assistant -> ... -> user` message arrays to OpenRouter, with static blocks in `system`, prior turns as alternating chat messages, and current-turn state + `<this_turn>` + `<style>` + `<direction>` in the final `user` message.
- Solo Narrator actively voices encounter NPCs in `"double quotes"` alongside actions and scene beats without violating the player-ownership boundary.
- Ensemble Narrator actively voices walk-ons and non-cast NPCs in `"double quotes"` alongside scene grounding while preserving the named-cast boundary (`CharacterBrain` still owns named cast dialogue, choices, and private thoughts).
- Live SSE streaming via `ReplyStreamSplitter` continues working chunk-by-chunk on every turn.
- `RequestBudget` accurately budgets multi-turn history messages so mandatory sections are never truncated and total tokens stay within `budget.limitTokens`.
- `Director` (`solo` and `ensemble`) directs NPC/walk-on verbal intent and engagement hooks in `<narrator>` without writing finished prose or dialogue.

### Non-Goals
- Separate chat boxes per speaking NPC/walk-on (deferred per Fork 2).
- Changes to `OpenRouterClient` sampling parameters (`temperature`, `min_p`, etc.) (out of scope per Fork 4).
- Changes to `CharacterBrain`, `Scribe`, `Pedant`, `Muse`, `BrainRoundService`, `CampaignGeneratorService`, `SqliteStore`, HTTP routes, or UI components.
- Changes to `HistoryWindow.build()` string output used by `Director`, `CharacterBrain`, and `BrainRoundService`.

### Anti-Goals (a build that does these fails even if tests pass)
- Emitting an `assistant` message directly after `system` (with no leading `user` message), or emitting two consecutive messages with the same role (`user`/`user` or `assistant`/`assistant`), or ending the message array on `assistant`.
- Dropping live SSE streaming because prior `assistant` turns omitted `<narration>` tags and taught the model to drop `<narration>`.
- Wrapping Ensemble cast-member beats (`Lize: ...`) inside `<narration>...</narration>` in history, which would teach the Narrator to speak for named cast members.
- Under-budgeting multi-turn history (ignoring `[Scene opens.]`, scene headers, `<narration>` wrappers, or merge separators) and overflowing `budget.limitTokens`.
- Breaking existing player-agency guarantees (allowing Narrator to author the player's speech, thoughts, gaze, or actions).
- Saving a Narrator reply that still contains a line made only of a `<...>` tag.
- A Director plan whose `narratorLength` is anything other than one of `Director.Settings.Length.ValidValues`.

## Part 1 — Multi-Turn History Builder (`HistoryWindow.buildMessages`)

Module: `src/engine/HistoryWindow.mjs`.

Keep `HistoryWindow.build()` unchanged for `Director`, `CharacterBrain`, and `BrainRoundService`. Extract shared input validation and turn-sorting/beat-filtering helpers inside `HistoryWindow.mjs` so there is no duplicated logic between `build()` and `buildMessages()`.

### 1.1 Signature & Validation

```js
HistoryWindow.buildMessages({
  turns,
  maxTurns,
  budget,
  usedTokens = 0,
  includeSceneHeaders = false,
  awayBeatMode = HistoryWindow.AwayBeatMode.Raw,
  wrapAssistantNarration = true,
})
```

Returns:
`Object.freeze({ messages: Object.freeze([...]), tokens, turnCount })`
where each entry in `messages` is `Object.freeze({ role: TurnRole.User | TurnRole.Assistant, content: string })`.

Validation rules (matching `HistoryWindow.build()`):
- Plain object check on `options`; `turns` array; positive integer `maxTurns`; valid `budget` object; finite non-negative `usedTokens`; boolean `includeSceneHeaders`; valid `awayBeatMode`; boolean `wrapAssistantNarration`.
- Every turn in `turns` must be a plain object with integer `seq`. `buildMessages()` additionally requires every turn to have a string `role` (`typeof turn.role !== 'string'` throws `TypeError`) matching `TurnRole` (`TurnRole.label(turn.role)` throws `RangeError`). Gate `turn.role` validation strictly to `buildMessages()` so `HistoryWindow.build()` continues accepting turns without a `role` field.

### 1.2 Per-Turn Rendering

For each turn (after sorting by `seq`, filtering valid beats, sorting beats by `beat.seq ?? 0`, and applying `awayBeatMode`):

- **Role:** `turn.role` (`TurnRole.User` -> `'user'`, `TurnRole.Assistant` -> `'assistant'`).
- **Beat formatting inside a `TurnRole.Assistant` turn:**
  - If `beat.speakerType === SpeakerType.Narrator`:
    - Trim `beat.text`. If `TagReader.read(trimmed, 'narration').length === 1 && TagReader.outside(trimmed, ['narration']).length === 0`, unwrap to that tag's trimmed body (prevents double-wrapping).
    - If the resulting trimmed text is empty, omit this beat (never emit `<narration>\n\n</narration>`).
    - If `wrapAssistantNarration` is `true`, format as `<narration>\n${body}\n</narration>`; else `${body}`.
    - Never prefix with `Narrator: `.
  - Otherwise (`SpeakerType.Character` or any non-Narrator beat, e.g. Ensemble cast replies):
    - If `beat.text.trim().length === 0`, omit this beat; else format as `${beat.speakerName}: ${beat.text}` (outside `<narration>`).
  - Join non-empty formatted beats within one assistant turn with `\n\n`. Drop the turn if zero formatted beats remain.
- **Beat formatting inside a `TurnRole.User` turn:**
  - Keep `${speakerName}: ${beat.text}` (including `AwayDirectorSuffix` when `awayBeatMode === AwayBeatMode.Label` and the beat is away), omitting beats whose `beat.text.trim().length === 0`. This preserves clear distinction between player dialogue/actions, player-written `Narrator:` facts, and `@NPC:` beats.
  - Join non-empty beats within one user turn with `\n`. Drop the turn if zero formatted beats remain.
- **Scene headers (`includeSceneHeaders === true`):**
  - Reuse the exact scene header formatting helper from `HistoryWindow.build()` (`[Scene #N: location | Day D, timeLabel]`), keeping the `Number.isInteger(item.sceneNumber)` guard so missing/null scene numbers never emit a header.
  - Whenever `Number.isInteger(item.sceneNumber) && item.sceneNumber !== lastSceneNumber`, emit that scene header:
    - If this is the very first turn in the slice AND its role is `TurnRole.Assistant` (so step 1.3 prepends the synthetic `user` opening lead-in), attach the header to the synthetic `user` lead-in (`${headerLine}\n[Scene opens.]`) instead of placing it inside the `assistant` message.
    - Otherwise, prepend `${headerLine}\n` to that turn's rendered text before merging consecutive same-role turns.

### 1.3 Strict Role Alternation & Provider Compatibility

Given the chronologically ordered candidate slice of rendered turns:

1. **Merge consecutive same-role turns:** Iterate through the rendered turns; if two adjacent turns share the same `role`, merge their contents with `\n\n` into a single message of that `role`.
2. **Leading `assistant` guard (e.g., Solo opening Turn #1 or budget trimming leaving an `assistant` turn first):** If the merged list starts with `role === TurnRole.Assistant`, prepend `{ role: TurnRole.User, content: '[Scene opens.]' }` (frozen constant `HistoryWindow.Settings.OpeningLeadIn`), prefixed with the leading turn's scene header if `includeSceneHeaders` emitted one for it (see 1.2).
3. **Trailing `user` turn:** Leave it in `messages` during `buildMessages()`; `Narrator.buildMessages()` merges a trailing `TurnRole.User` history message into the final current-turn `user` message (separated by `\n\n`).

### 1.4 Budget Packing

Inside the newest-first selection loop (taking from `candidateTurns.slice(-maxTurns)`):
- Build the normalized `candidateMessages` array for the current chronological slice (including scene headers and any leading `[Scene opens.]` message).
- Compute `messagesTokens = candidateMessages.reduce((sum, message) => sum + budget.estimate(message.content), 0)`.
- Compute `fitTokens = messagesTokens + (candidateMessages.at(-1)?.role === TurnRole.User ? budget.estimate('\n\n') : 0)` to account for the `\n\n` merge separator when `Narrator.buildMessages()` merges a trailing `user` history entry into the final `user` message.
- Stop adding older turns when `budget.limitTokens !== null && usedTokens + fitTokens > budget.limitTokens`.
- Return the largest fitting normalized `messages`, `tokens: messagesTokens` (exact estimated tokens of `messages`), and `turnCount` (number of source turns included).

## Part 2 — Narrator Message Assembly & Prompts (`Narrator.mjs`)

Module: `src/engine/Narrator.mjs`.

### 2.1 `Narrator.buildMessages(options)`

Signature change:
- Accept `historyMessages = []` (array of `{ role: 'user' | 'assistant', content: string }`), validated strictly:
  - Non-array `historyMessages` -> `TypeError`.
  - Non-plain-object entry -> `TypeError`.
  - Non-string `entry.role` -> `TypeError`; string `entry.role` not in `TurnRole` (`TurnRole.label(entry.role)`) -> `RangeError`.
  - Non-string `entry.content` -> `TypeError`.
- Remove the obsolete `history` string option and `Narrator.Settings.Tag.History` constant (no callers remain once `TurnEngine.mjs` and tests update; `TurnEngine.Settings.HistoryTag` stays because `CharacterBrain` still uses `<history>`).
- Return type: `ReadonlyArray<Readonly<{role: string, content: string}>>` (length `>= 2`, always starting with `system`, index `1` always `user`, strictly alternating `user` / `assistant`, ending on `user`).

### 2.2 Role Normalization inside `Narrator.buildMessages`

Even if a caller passes raw `historyMessages` directly (e.g., unit tests or future callers), `Narrator.buildMessages` enforces the invariant:
1. Trim each entry's `content`; ignore entries whose trimmed `content` is empty.
2. Merge consecutive same-role entries with `\n\n`.
3. If the first remaining entry has `role === 'assistant'`, prepend `{ role: 'user', content: '[Scene opens.]' }`.
4. Build `finalUserContent` from the current turn's volatile blocks (see 2.4).
5. If the last remaining history entry has `role === 'user'`, remove it from `historyEntries` and prepend its trimmed `content` onto `finalUserContent` separated by `\n\n`.
6. Return `Object.freeze([systemMessage, ...normalizedHistory, finalUserMessage])`.

### 2.3 `system` Message Layout (Prefix-Cache Stable)

1. **Opening role line:**
   - **Solo:**
     `You are the Game Master and voice of every non-player character in an ongoing solo adult fiction roleplay. Bring active NPCs to life through spoken dialogue, reactions, and actions woven with concrete scene prose; the player controls the player character.`
   - **Ensemble:**
     `You are the Narrator and voice of walk-ons and non-cast NPCs in an ongoing adult fiction roleplay. Ground the scene in concrete prose and voice walk-ons or non-cast characters with active spoken dialogue and reactions while leaving named cast members to their own turns.`
2. **`<campaign>`** (unchanged: `Premise:` and `Style:` when non-empty).
3. **`<player>` (Solo only, moved from `user` to `system`):**
   - Included when `trimmedPlayerSummary.length > 0`.
   - No negative warning banner (Fork 3 Option A). Format:
     ```text
     <player>
     Player character ({playerShort}, controlled by the player):
     {trimmedPlayerSummary}
     </player>
     ```
     (When `playerName` is null/blank: `Player character (controlled by the player):`.)
4. **`<rules>`:**
   - Single `playerOwnershipRule` stated **once** in `system` (Decision 7):
     `Player boundary (strict): Never write speech, spoken lines, internal thoughts, feelings, choices, or actions for ${playerRef}. Never make ${playerShort}, "you", a pronoun referring to ${playerShort}, or a part of ${playerShort}'s body the grammatical subject of any verb of speech, musing, thought, feeling, movement, touch, gaze, or observation, and never write quoted speech or musing by ${playerShort}. Only exception: a brief involuntary body state the scene forces on ${playerShort} (sweat, hard breathing, a racing heartbeat).`
   - **Solo rules (numbered 1-8, high-signal for Cydonia-24B):**
     1. `1. Role & division of labor: You narrate the world, environment, active NPCs, and brief walk-ons. The player controls ${playerRef}.`
     2. `2. ${playerOwnershipRule}`
     3. `3. Speaking & walk-ons: When active NPCs or walk-ons are present or enter the scene, have them speak and react naturally in character using double quotes ("..."). Give active NPCs a distinct spoken voice, attitude, and physical continuity; let walk-ons drop short, grounded lines or reactions when present.`
     4. `4. Describing the scene: Pair action and dialogue with brief, concrete sensory details (light, sound, movement, spatial cues) tied to the current moment—avoid long static scenery dumps when characters are interacting.`
     5. `5. Handing off the turn: End at a natural point where ${playerShort} can respond, act, or decide next. Never supply that choice or action.`
     6. `6. Continuity & canon: Treat <glossary>, <scene_state>, and <active_encounters> as binding canon; never alter an active NPC's locked species, gender, age, or appearance. Follow player-established facts, Narrator: lines, walk-on lines, and OOC direction without contradiction or railroading. <scene_state> and <this_turn> are background the player already knows—never quote, repeat, paraphrase, or summarize their wording; start from what happens next, building on any spoken or acted beats already in <this_turn>.` (Decision 6)
     7. `7. Direction: Treat <direction> as a beat brief for this turn, not prose to echo or continue.`
     8. (Optional, when `trimmedForcedRelation.length > 0`, placed before Output format): `Forced encounter disposition: Every newly arriving encounter NPC or walk-on starts with this attitude toward ${playerShort} unless the player explicitly overrides it: ${trimmedForcedRelation}.`
     9. `WRONG: As ${playerShort} steps inside, ${playerShort}'s eyes scan the booth. "Must be closing soon," ${playerShort} muses.`
     10. `RIGHT: Rain ticks against the streaked glass as the back door swings shut. A server in a stained apron sets two glasses down with a dull clink. "Kitchen's closing in ten, friend—unless you're just here to dry out," he says, nodding toward the corner booth.`
     11. `8. Output format: Output ONLY <narration>...</narration> with nothing outside the tags:`
     12. `<narration>your in-scene response: NPC dialogue in double quotes, actions, and world reactions</narration>`
   - **Ensemble rules (matching concise numbered shape):**
     1. `1. Role & walk-ons: Ground the scene with brief, concrete sensory details (light, sound, movement, arrivals) and bring walk-ons or non-cast NPCs to life—when walk-ons or bystanders are present or engaged, have them speak naturally in double quotes ("...") and react rather than summarizing them in silent narration.`
     2. `2. Cast boundary: Never decide a named cast member's choices, dialogue, or private thoughts.`
     3. `3. ${playerOwnershipRule}`
     4. `4. Canon: Treat any Narrator: lines in <this_turn> as established narrator facts.`
     5. `5. Style: Write in third-person narrative prose with inline double-quoted ("...") dialogue for walk-ons and non-cast NPCs; avoid long static scenery dumps when walk-ons are interacting.`
     6. (Optional, when `trimmedForcedRelation.length > 0`): same forced encounter disposition rule.
     7. `6. Output format: Output ONLY <narration>...</narration> with nothing outside the tags:`
     8. `<narration>your in-scene response: scene prose and walk-on dialogue in double quotes</narration>`

### 2.4 Final `user` Message Layout (Volatile Suffix)

Ordered top-to-bottom:
- **Solo:** `<scene_state>`, `<active_encounters>`, `<glossary>`, `<this_turn>`, `<style>`, `<direction>`.
- **Ensemble:** `<glossary>`, `<story_state>`, `<this_turn>`, `<style>`, `<direction>`.
- **`<direction>` body (Fork 3 Option A):**
  - Append a single positive cue line instead of repeating `playerOwnershipRule`:
    - **Solo:** `Write active NPCs' spoken replies, physical reactions, and world consequences; stop where ${playerShort} acts next.`
    - **Ensemble:** `Ground the scene and voice any active walk-ons in dialogue; leave named cast replies and ${playerShort}'s next action open.`
  - When `trimmedDirection` is non-empty, join `[trimmedDirection, directionCue]` with `\n`; otherwise use `directionCue` alone.
- **`<direction>` length (Decision 5):** the opening tag carries the Director's word: `<direction length="${trimmedLength}">${directionBody}</direction>`. `Narrator.buildMessages` and `Narrator.narrate` take a required `length` option, validated the way `CharacterBrain` validates `direction.length` (`CharacterBrain.mjs:247`): non-string -> `TypeError`, blank after trim -> `RangeError`; no default value. The check is `Narrator.#requireNonEmptyString(length, 'length')` inside `buildMessages`, placed with the other `#requireString(...)` option checks (after the `playerName` check); `narrate` only destructures `length` (no default, no own check) and passes it on. The attribute name is the frozen constant `Narrator.Settings.Attr.Length` (`'length'`), and the opening tag is built from `Settings.Tag.Direction` and `Settings.Attr.Length`. No rule line explains the words, matching the cast path.

### 2.5 `Narrator.narrate(options)`

- Passes `historyMessages` and `length` through to `Narrator.buildMessages(...)`.
- Streaming via `ReplyStreamSplitter({ visibleTag: 'narration' })` and tag fallback extraction remain unchanged.
- **Tag-only line strip (Decision 8):** after the existing three-way `narration` resolution (tag bodies, visible fallback, outside-text fallback), split `narration` on `Settings.LineSeparator`, drop every line whose trimmed text matches the frozen constant `Narrator.Settings.TagOnlyLinePattern` (`/^<[^<>]*>$/`), join with `Settings.LineSeparator`, replace runs of three or more newlines (frozen `Narrator.Settings.ExtraBlankLinesPattern`, `/\n{3,}/g`) with `Settings.SectionSeparator`, and trim. Written inline in `narrate` (one caller, no helper). A reply that becomes empty goes down the existing empty-narration path unchanged (`TurnEngine.mjs:1473`: warning event plus `NarratorEmptyText` failure reason). Streamed deltas are not filtered.

## Part 3 — Director Verbal Engagement Directives (`Director.mjs`)

Module: `src/engine/Director.mjs`.

Keep `Director`'s strict no-prose rule, player-agency boundary, and tag schema unchanged. Update the `<narrator>` instructions so the Director steers *spoken engagement*, not just scenery:

- **Solo strict rule 7 (`Director.mjs:537`):**
  `7. Always emit <pacing>narrator_only</pacing> and a concrete <narrator length="short|medium|long"> directive naming how active NPCs verbally and physically engage with the scene (what they say, ask, or push on—never finished prose). NEVER emit <direction>, <walkons>, <present>, <remote>, or <offscreen>.`
- **Solo `<narrator>` format line (`Director.mjs:563`, Decisions 5 and 7):**
  `<narrator length="short|medium|long">{brief instructions for the Narrator: what active NPCs say, ask, or do to engage the player, plus key environmental beats; NPC and world beats only, never the player character's choices or actions; not finished prose}</narrator>`
- **Ensemble `<narrator>` format line (`Director.mjs:795`, Decisions 5 and 7):**
  `<narrator length="short|medium|long">{brief instructions for the Narrator: scene grounding, arrivals, and what walk-ons or non-cast NPCs say or do to engage the scene; NPC and world beats only, never the player character's choices or actions; never direct named cast dialogue here; not finished prose}</narrator>`
- The player-agency rule (`playerAgencyRule`, `Director.mjs:524`; rule 9 solo at `:538`, rule 11 ensemble at `:768`) stays as it is.

### 3.1 Narrator length parse (Decision 5)

- The responder length parse at `Director.mjs:1268-1274` (attribute read, trim, lowercase, `Length.ValidValues` check, `Length.Medium` fallback) is extracted into one private static helper that takes a tag's `attributes` and returns a valid length; the responder parse and the new narrator parse both call it. The helper reads the attribute through the existing `Director.#readAttr(attributes, settings.Attr.Length)` (`Director.mjs:201-204`, already trims and returns `''` when absent), then lowercases, checks `Length.ValidValues`, and falls back to `Length.Medium`.
- The plan gains a `narratorLength` field, always one of `Director.Settings.Length.ValidValues`: read from `narratorTags[0].attributes` when a `<narrator>` tag exists (`Director.mjs:1130-1133`); `Director.Settings.Length.Medium` when the tag is missing or `directorMissed` is true (the same fallback the responder path uses at `Director.mjs:966`).

## Part 4 — TurnEngine Integration (`TurnEngine.mjs`)

Module: `src/engine/TurnEngine.mjs`.

Every `Narrator.buildMessages(...)` and `Narrator.narrate(...)` call in solo and ensemble assembly passes `length: plan.narratorLength` (Decision 5): the three solo budget calls (`TurnEngine.mjs:1229`, `:1299`, `:1325`), the ensemble `buildMessages` closure (`:1391`), and both `narratorPayload` literals (`:1352` solo, `:1419` ensemble) that `Narrator.narrate` spreads at `:1436`. The budget calls carry the same `length` so the mandatory-token estimate includes the attribute. All sites sit inside the `shouldRunNarrator` block where `plan` (`:988`) is in scope; `plan.narratorLength` is always valid, so no fallback.

Add a small private helper `#estimateMessagesTokens(budget, messages)` returning `messages.reduce((total, message) => total + budget.estimate(message.content), 0)` and reuse it for all Narrator mandatory/variable budget calculations.

### 4.1 Solo Narrator Assembly (`TurnEngine.mjs:1212-1365`)

1. Build `soloMandatoryMessages` via `Narrator.buildMessages({ ..., activeEncountersText: '', glossaryText: '', historyMessages: [] })`.
2. Verify `#estimateMessagesTokens(narratorBudget, soloMandatoryMessages) <= narratorBudget.limitTokens` (throw existing mandatory-budget error on overflow).
3. Pack `<active_encounters>` using `activeUsedTokens = mandatoryTokens + narratorBudget.estimate('\n\n')`.
4. Pack `<glossary>` using `#estimateMessagesTokens(narratorBudget, withActiveMessages) + narratorBudget.estimate('\n\n')`.
5. Compute `historyUsedTokens = #estimateMessagesTokens(narratorBudget, withGlossaryMessages)`.
6. Call `HistoryWindow.buildMessages({ turns: priorTurns, maxTurns: engineSettings.SoloNarratorHistoryMaxTurns, budget: narratorBudget, usedTokens: historyUsedTokens, includeSceneHeaders: profile.crossSceneNarratorHistory, wrapAssistantNarration: true })`.
7. Pass `historyMessages: soloHistoryWindow.messages` into `Narrator.narrate(...)`.

### 4.2 Ensemble Narrator Assembly (`TurnEngine.mjs:1366-1430`)

Do not disturb `CharacterBrain`'s path in `#assembleBudgetedContext`. Either add a dedicated `#assembleEnsembleNarratorContext(...)` helper or pass a mode flag so:
1. Build mandatory messages via `Narrator.buildMessages({ ..., glossaryText: '', storyState: '', historyMessages: [] })` and enforce `budget.limitTokens`.
2. Pack `<glossary>` (`GlossaryMatcher.selectForNarrator`) and `<story_state>` (`StorySlice.build`) exactly as today, using `#estimateMessagesTokens`.
3. Compute `historyUsedTokens = #estimateMessagesTokens(narratorBudget, withSliceMessages)`.
4. Call `HistoryWindow.buildMessages({ turns: currentSceneTurns, maxTurns: engineSettings.NarratorHistoryMaxTurns, budget: narratorBudget, usedTokens: historyUsedTokens, includeSceneHeaders: false, awayBeatMode: HistoryWindow.AwayBeatMode.Omit, wrapAssistantNarration: true })`.
5. Pass `historyMessages: historyWindow.messages` into `Narrator.narrate(...)`.

## Orchestrator Calls (for Operator Visibility)

- **Wrap Narrator beats in `<narration>...</narration>` inside prior `assistant` history messages, leaving Ensemble cast beats as `Name: text` outside `<narration>`:** Ensures models follow the `<narration>` format consistently so live SSE streaming via `ReplyStreamSplitter` never degrades to end-of-turn fallback, while preventing Ensemble Narrator from absorbing cast dialogue into `<narration>`.
- **Move `<player>` from `user` to `system` in Solo Narrator:** Keeps static player reference in the cacheable system prefix and removes the redundant negative warning banner per Fork 3.
- **Normalize leading `assistant` turns with `{ role: 'user', content: '[Scene opens.]' }` and merge consecutive same-role turns:** Matches SillyTavern's `[Start a new Chat]` pattern and guarantees every OpenRouter provider accepts the payload (including Solo campaigns with a Turn #1 assistant opening).
- **Remove the old `history` string option from `Narrator.buildMessages`:** Avoids dead code / dual-path drift; all callers are internal (`TurnEngine.mjs` + unit tests).

## Verification & Tests

Tests run against isolated in-memory/temporary SQLite databases only (never `local/worlds.sqlite`):

1. **`HistoryWindow.buildMessages` unit tests (`tests/engine.test.mjs`, `tests/solo-engine.test.mjs`):**
   - Strictly alternating `user`/`assistant` output across normal pairs.
   - Leading `assistant` Turn #1 (solo opening) prepends `[Scene opens.]` `user` turn.
   - Consecutive `user`/`user` and `assistant`/`assistant` turns merge cleanly with `\n\n`.
   - Solo Narrator assistant beats wrap in `<narration>...</narration>` without `Narrator:` prefix; Ensemble assistant turns wrap Narrator beats in `<narration>...</narration>` and keep cast beats as `Name: text` outside `<narration>`.
   - Scene headers appear on scene transitions when `includeSceneHeaders: true`.
   - Away beats are omitted when `awayBeatMode: Omit`.
   - Budget trimming drops oldest turns first and accounts for `[Scene opens.]`, scene headers, `<narration>` wrappers, and trailing-`user` merge separator so total tokens never exceed `budget.limitTokens`.
   - Invalid options/roles throw `TypeError` / `RangeError`.
2. **`Narrator.buildMessages` & `Narrator.narrate` tests (`tests/engine.test.mjs`, `tests/solo-engine.test.mjs`):**
   - Multi-turn message array invariants: index 0 `system`, index 1 `user`, strict alternation, ends on `user` (including empty history, leading `assistant`, and trailing `user` merged into final `user` message).
   - Solo `system` contains `<player>` without the negative warning banner, single player-ownership boundary, active dialogue/roleplay rule, dialogue-bearing `RIGHT:` example, and dialogue-forward `<narration>` shape.
   - Ensemble `system` contains active walk-on dialogue rule, cast boundary, single player-ownership boundary, and walk-on `<narration>` shape.
   - `<direction>` ends with the positive 1-line cue (not the old `"External-camera boundary: NEVER..."` block).
   - Validation rejects malformed `historyMessages` (`TypeError` / `RangeError`).
   - Streaming via `ReplyStreamSplitter` still emits `<narration>` body chunks live.
3. **`Director.planTurn` tests (`tests/engine.test.mjs`, `tests/solo-engine.test.mjs`):**
   - Solo Director prompt includes verbal + physical NPC engagement instructions in rule 7 and `<narrator>` schema.
   - Ensemble Director prompt includes walk-on verbal engagement instruction and cast-dialogue prohibition in `<narrator>` schema.
4. **`TurnEngine` integration tests (`tests/engine.test.mjs`, `tests/solo-engine.test.mjs`):**
   - Solo multi-turn run sends alternating `user`/`assistant` history messages to `Narrator` (including Turn #1 assistant opening + follow-up turns) and enforces `RequestBudget`.
   - Ensemble multi-turn run sends alternating `user`/`assistant` current-scene history (with cast beats outside `<narration>` and away beats omitted) to `Narrator`, while `CharacterBrain` stays completely unchanged.
   - Regenerate of last turn still passes the exact pre-turn history (without duplicating the regenerated turn).
5. **Real-reply tightening (Decisions 5-8):**
   - `Director.planTurn` (solo and ensemble): `<narrator length="short">` -> `plan.narratorLength === 'short'`; `length="LONG "` -> `'long'`; missing, blank or unknown `length` -> `'medium'`; missing `<narrator>` tag and `directorMissed` -> `'medium'`; responder `<direction length=...>` results unchanged.
   - Director prompts contain the full Part 3 `<narrator length="short|medium|long">{...}</narrator>` format line for each mode, asserted as the whole string (the bare attribute already appears on the ensemble `<direction>` line at `Director.mjs:796`, so a substring check on it proves nothing).
   - `Narrator.buildMessages`: `<direction length="long">` rendered from `length: 'long'`; missing or non-string `length` -> `TypeError`; blank `length` -> `RangeError`; `system` contains the involuntary-state exception and the body-part subject wording; solo rule 6 contains the `<scene_state>` no-repeat wording.
   - `Narrator.narrate`: the opening of the real leaked reply at log lines 2381-2386 (`<open up new section>`, the non-explicit clothing-store paragraph, and `<explicit camera boundary - describe the walk-ons and environment>`, each on its own line inside `<narration>`) is saved without those lines and with no run of three newlines; prose with an inline `<` (`"I <3 you"`) is kept; a reply made only of tag lines returns empty `narration`; streamed `onDelta` chunks are unchanged.
   - `TurnEngine` solo and ensemble runs pass the Director's `narratorLength` into the Narrator request's `<direction length="...">`.
