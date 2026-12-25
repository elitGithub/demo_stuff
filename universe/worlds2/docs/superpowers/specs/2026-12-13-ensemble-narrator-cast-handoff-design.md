# Ensemble Narrator Cast Handoff Design Spec

Date: 2026-12-13
Scope: `universe/worlds`
Status: Approved by operator (2026-12-14)

## Summary

Addresses Turn #34 playtest defect in *Echoes of Eldoria* (`4782dac5`, `local/reply-logs/echoes-of-eldoria-4782dac5.jsonl:8-14`), where the Ensemble Narrator (`google/gemini-3.8-flash`) answered Frost's direct question (`"What is your name, kind lady?"`) for named cast member **Faye Summerspire** inside an explicit `@:` (Narrator) beat — causing Faye to introduce herself twice in the same turn (once via Narrator, then via her own `CharacterBrain`).

Four causes compounded on Turn #34:
1. Director's `<narrator>` intent referred to Faye anonymously (`"while the stranger weighs the lord's greeting"`), cueing Narrator to play her reaction.
2. Rule 2 (`ensembleCastBoundaryRule`) sat ~15k characters earlier in the system prompt and forbade `@Name:` without explicitly forbidding voicing cast anonymously (`"the woman"`, `"the stranger"`) or inside `@:` narration.
3. `[Stage note]` right above the player's direct question only said `"leaving named cast replies and Frost's next move open"` without naming which characters in the scene are cast.
4. `[Stage note]` did not clarify that walk-on beats (`@Captain Alric:`) count toward the paragraph target, nudging the model to pad another `@:` beat after the walk-on.

This spec fixes all four at the prompt layer without choking model creativity, cutting `ReplyLength` targets, adding heuristic text stripping, or introducing extra LLM calls.

---

## Locked Operator Rulings (2026-12-13)

- **Fork 1 — Option A (Prompt-only, no code stripping or retry guard):** Fix the recency, anonymous-label, and Director handoff traps in prompts only; no regex/heuristic filtering on `@:` beats and no streaming-reset retry calls.
- **Fork 2 — Option 2 (Keep `ReplyLength` targets untouched):** Preserve `ProseGuidance` paragraph targets (`Compact` / `Standard` / `Detailed` / `Novelistic`) unchanged so Ensemble Narrator stays lush on atmospheric turns (e.g., Turns #23 and #36), and clarify in `[Stage note]` that walk-on beats count toward the paragraph total.

---

## Anti-Goals (A Build That Does Any of These Fails)

- Altering `ProseGuidance.Settings` paragraph targets or `ReplyLength` behavior.
- Adding heuristic/regex dialogue stripping or retry/reset loops inside `NarratorBeatSplitter` or `TurnEngine`.
- Changing Solo Narrator or Solo Director prompts (Ensemble-only boundary).
- Adding database columns, migrations, or UI changes.
- Passing `stageCastNames` to `Narrator.narrate` without passing the identical `stageCastNames` inside `TurnEngine.#assembleBudgetedContext`'s `buildMessages` callback (would desync token budgeting).

---

## Component Design

### 1. Ensemble Director `<narrator>` Cast-Reaction Guard (`src/engine/Director.mjs`)

- Update `Director.Settings.EnsembleWalkOnIntentRule`:
  ```text
  Walk-on direction & intent: Emit <direction to="{handle}"> for active or remote walk-ons in <scene_roster> who should take a beat this turn; use <narrator> ONLY for room ambience, transitions, arrivals, and unscripted background crowd—never cue a cast member's reaction, dialogue, or reply inside <narrator>, even under an anonymous label like "the stranger" or "the woman".
  ```
- Update the Ensemble `<narrator>` tag template line in `Director.planTurn` (`buildEnsemblePrompt`, `src/engine/Director.mjs:1275`; Solo `<narrator>` lines remain untouched):
  ```text
  <narrator>{1–2 sentence macro intent note ONLY for room ambience, location shifts, arrivals, or unscripted background crowd (leave empty on tight rapid 1-on-1 exchanges); direct specific active or remote walk-ons via <direction to="{handle}"> instead; leave specific gestures, phrasing, and pacing to the Narrator; NEVER put cast reactions, dialogue, or replies here—even under an anonymous label like "the stranger" or "the woman"—and NEVER write quoted dialogue ("...") or finished prose}</narrator>
  ```

### 2. Ensemble Narrator Cast Boundary & `[Stage note]` Handoff (`src/engine/Narrator.mjs`)

1. **New optional option `stageCastNames` on `Narrator.buildMessages(options)` and `Narrator.narrate(options)`:**
   - Default: `undefined` (omitted; `Narrator.narrate` destructures `stageCastNames` without a default and forwards it verbatim to `Narrator.buildMessages`).
   - Validation (runs in both Solo and Ensemble, matching `castNames` validation): when `stageCastNames !== undefined`, require `Array.isArray(stageCastNames)` and every entry `typeof entry === 'string'`; otherwise throw `new TypeError(Narrator.Settings.StageCastNamesTypeError)` (`'stageCastNames must be an array of strings.'`). Passing `stageCastNames: null` throws `TypeError`, matching `castNames: null`.
   - Normalization (shared private helper `Narrator.#normalizeNameList(names, errorMessage, dedupe = false)` called for BOTH `castNames` with `dedupe = false` and `stageCastNames` with `dedupe = true` — 2 callers, zero single-caller private helpers):
     - `castNames`: trim and drop empty entries, preserving exact existing non-deduplicating behavior.
     - `stageCastNames`: when `stageCastNames === undefined`, compute `normalizedStageCastNames` by case-insensitively deduplicating `normalizedCastNames` preserving first-seen order (so direct callers passing only `castNames` still get a clean, deduplicated `[Stage note]` handoff line); when `stageCastNames` is explicitly provided (including `[]`), validate, trim, drop empty, and case-insensitively deduplicate preserving first-seen order.
   - Add `StageCastNamesTypeError` and `StageCastPrefix` to `Narrator.Settings`, use `settings.CastNameSeparator` (no raw `', '`), and add `stageCastNames?: readonly string[]` to `@param` on both `Narrator.buildMessages` and `Narrator.narrate`.

2. **Tightened Ensemble Rule 2 (`ensembleCastBoundaryRule`):**
   - When `normalizedCastNames.length > 0`:
     ```text
     2. Cast boundary: Never write dialogue, answers, choices, actions, or private thoughts for named cast members (${normalizedCastNames.join(', ')})—they have their own turns right after yours. Never use @Name: for them, and never voice or answer for them anonymously (such as "the woman" or "the stranger") or inside @: narration.
     ```
   - When `normalizedCastNames.length === 0`: unchanged (`2. Cast boundary: Never decide a named cast member's choices, dialogue, or private thoughts.`).

3. **High-recency `[Stage note]` cast-handoff line (Ensemble only):**
   - Emitted in `stageLines` immediately after `Intent:` (`trimmedDirection`) and immediately before the final `Yes, and:` / `Continue the scene` cue line ONLY when `!isSolo && normalizedStageCastNames.length > 0`:
     ```text
     In-scene cast (they have their own turns—do not speak, answer direct questions, or act for them, even anonymously as "the woman"/"the stranger" or under @:): ${normalizedStageCastNames.join(', ')}
     ```
   - Omitted in Solo (`isSolo === true`), omitted when `normalizedStageCastNames.length === 0`.

4. **Ensemble `[Stage note]` paragraph-total phrasing (preserving `ProseGuidance` targets):**
   - Extract a local `ensembleStageProseClause` (`with ${stageParagraphTarget} of ${narratorStageVoice} prose total (room texture plus any walk-on beats in the scene)`) and reuse it across all 3 Ensemble stage cue branches (`continueScene && includePlayer`, `continueScene`, normal) so the clause is never repeated verbatim.
   - Exact Ensemble cue strings:
     - `continueScene && includePlayer`:
       `Continue the scene naturally from the previous beat with ${stageParagraphTarget} of ${narratorStageVoice} prose total (room texture plus any walk-on beats in the scene). Weave in a brief, natural in-character reaction or short response (1–2 sentences) from ${playerShort} grounded in their voice, leaving named cast replies and ${playerShort}'s next move open.`
     - `continueScene`:
       `Continue the scene naturally from the previous beat with ${stageParagraphTarget} of ${narratorStageVoice} prose total (room texture plus any walk-on beats in the scene). Do not speak, act, or decide for ${playerShort}; leave named cast replies and ${playerShort}'s next move open.`
     - normal:
       `Yes, and: build on ${playerShort}'s latest move with ${stageParagraphTarget} of ${narratorStageVoice} prose total (room texture plus any walk-on beats in the scene), leaving named cast replies and ${playerShort}'s next move open.`
   - Solo stage cue strings remain 100% untouched.

### 3. Canonical In-Scene Cast Display Names in `TurnEngine` (`src/engine/TurnEngine.mjs`)

- Immediately after `inSceneCastChars` and `ensembleCastNames` are computed (around lines 2941–2956):
  - Collect `ensembleStageCastNames` as a frozen array of canonical trimmed non-empty `participantChar.name` strings from `inSceneCastChars`, case-insensitively deduplicated preserving encounter order (Present, then Remote), excluding the player character (already excluded from `inSceneCastChars`).
  - Keep `ensembleCastNames` (`CastNameMatcher.collectInSceneCastLabels(...)`) unchanged for Rule 2 (`castNames`) and `NarratorBeatSplitter` (`blockedSpeakers`).
  - Pass `stageCastNames: ensembleStageCastNames` to `Narrator.buildMessages(...)` inside `this.#assembleBudgetedContext({ buildMessages: ... })` AND in the returned payload object forwarded to `Narrator.narrate(...)`.

### 4. Ledger Update (`docs/RP-TUNING-LEDGER.md`)

- Record the Ensemble Narrator cast-handoff entry (`#23`) and decisions in `docs/RP-TUNING-LEDGER.md` upon completion.

---

## Verification & Break-It Tests

1. **Director tests (`tests/engine.test.mjs`, `tests/solo-engine.test.mjs`):**
   - Update existing exact-string fixtures for the Ensemble `<narrator>` template: `HYGIENE_SUITE.EnsembleNarratorAmbience` (`tests/engine.test.mjs:4546`), `TASK4_SUITE.EnsembleNarratorTemplate` (`tests/engine.test.mjs:22233`), and `AGENCY_SUITE.DirectorNarratorTemplateEnsemble` (`tests/solo-engine.test.mjs:4711`).
   - Verify `EnsembleWalkOnIntentRule` and `<narrator>` template forbid anonymous cast cues (`"the stranger"` / `"the woman"`) in Ensemble and do NOT leak into Solo Director prompts.
2. **Narrator tests (`tests/engine.test.mjs`, `tests/solo-engine.test.mjs`):**
   - Update existing exact-string fixtures for Ensemble Rule 2 (`ScopedCastBoundary`, `ExpectedTurnCastBoundary`) and Ensemble `[Stage note]` cue (`EnsembleCueFrost`, `EnsembleDirectionCueFrost`).
   - Verify `[Stage note]` emits `In-scene cast (...)` with canonical names right before the `Yes, and:` / `Continue the scene` cue in Ensemble (normal, `continueScene`, and `continueScene + includePlayer`), falls back to `castNames` when `stageCastNames` is omitted, omits the line when `stageCastNames` is `[]` or in Solo, and throws `TypeError` on invalid `stageCastNames` (non-array or non-string entries) in both `buildMessages` and `narrate`.
   - Verify `ProseGuidance` paragraph targets (`Compact` / `Standard` / `Detailed` / `Novelistic`) remain unchanged.
3. **TurnEngine integration tests (`tests/engine.test.mjs`):**
   - Verify Ensemble `TurnEngine.runTurn` sends canonical deduplicated in-scene cast names (Present + Remote, excluding player and without alias/first-name clutter) in `[Stage note]` while keeping full `CastNameMatcher` labels in Rule 2 and `NarratorBeatSplitter`.
   - Verify `stageCastNames` is accounted for in `TurnEngine.#assembleBudgetedContext` (no budget underestimation when long cast names are present).
   - Verify Ensemble turn with zero non-player in-scene cast omits the `In-scene cast` line from `[Stage note]`.
