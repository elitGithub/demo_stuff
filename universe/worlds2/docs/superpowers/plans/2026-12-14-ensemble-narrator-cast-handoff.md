# Ensemble Narrator Cast Handoff — Implementation Plan

Date: 2026-12-14
Spec: `docs/superpowers/specs/2026-12-13-ensemble-narrator-cast-handoff-design.md`
Scope: `universe/worlds`
Status: Complete (Task 1 finished 2026-12-14)

## Task 1 (Single Atomic Task) — Ensemble Director & Narrator Cast Handoff Prompts

### Exact Files & Changes

1. **`src/engine/Director.mjs`**
   - Update `Director.Settings.EnsembleWalkOnIntentRule` (`:206`) to:
     `'Walk-on direction & intent: Emit <direction to="{handle}"> for active or remote walk-ons in <scene_roster> who should take a beat this turn; use <narrator> ONLY for room ambience, transitions, arrivals, and unscripted background crowd—never cue a cast member\'s reaction, dialogue, or reply inside <narrator>, even under an anonymous label like "the stranger" or "the woman".'`
   - Update the Ensemble `<narrator>` tag template line in `Director.planTurn` (`buildEnsemblePrompt`, `:1275`) to:
     `'<narrator>{1–2 sentence macro intent note ONLY for room ambience, location shifts, arrivals, or unscripted background crowd (leave empty on tight rapid 1-on-1 exchanges); direct specific active or remote walk-ons via <direction to="{handle}"> instead; leave specific gestures, phrasing, and pacing to the Narrator; NEVER put cast reactions, dialogue, or replies here—even under an anonymous label like "the stranger" or "the woman"—and NEVER write quoted dialogue ("...") or finished prose}</narrator>'`
   - Leave Solo `<narrator>` instructions (`:1001`, `:1039`) untouched.

2. **`src/engine/Narrator.mjs`**
   - Add to `Narrator.Settings`:
     - `StageCastNamesTypeError: 'stageCastNames must be an array of strings.'`
     - `StageCastPrefix: 'In-scene cast (they have their own turns—do not speak, answer direct questions, or act for them, even anonymously as "the woman"/"the stranger" or under @:): '`
   - Add shared private helper `Narrator.#normalizeNameList(names, errorMessage, dedupe = false)` (2 callers inside `buildMessages`: once for `castNames` with `dedupe = false`, once for `stageCastNames` with `dedupe = true`):
     - Tag-only JSDoc: `@param {unknown} names`, `@param {string} errorMessage`, `@param {boolean} [dedupe]`, `@returns {readonly string[]}`, `@throws {TypeError}`.
     - Validates `Array.isArray(names)` and every entry `typeof entry === 'string'`; trims entries, drops empty strings (`length === settings.Zero`), and when `dedupe === true`, deduplicates case-insensitively (`toLowerCase()`) preserving first-seen order.
   - Update `Narrator.buildMessages(options = {})` (`:125`):
     - Add `stageCastNames?: readonly string[]` to `@param` JSDoc.
     - Destructure `stageCastNames` (no default; `undefined` means omitted).
     - Compute:
       - `const normalizedCastNames = Narrator.#normalizeNameList(castNames, settings.CastNamesTypeError, false);`
       - `const normalizedStageCastNames = Narrator.#normalizeNameList(stageCastNames === undefined ? normalizedCastNames : stageCastNames, settings.StageCastNamesTypeError, true);`
       (Note: validates `stageCastNames` in both Solo and Ensemble; passing `stageCastNames: null` throws `TypeError`.)
     - Update `ensembleCastBoundaryRule` (`:274-276`):
       - Non-empty `normalizedCastNames`:
         `` `2. Cast boundary: Never write dialogue, answers, choices, actions, or private thoughts for named cast members (${normalizedCastNames.join(settings.CastNameSeparator)})—they have their own turns right after yours. Never use @Name: for them, and never voice or answer for them anonymously (such as "the woman" or "the stranger") or inside @: narration.` ``
       - Empty `normalizedCastNames`: unchanged.
     - In `[Stage note]` (`stageLines`, right after `trimmedDirection` and before the final cue line):
       - When `!isSolo && normalizedStageCastNames.length > settings.Zero`:
         `stageLines.push(`${settings.StageCastPrefix}${normalizedStageCastNames.join(settings.CastNameSeparator)}`);`
     - Extract local `const ensembleStageProseClause = `with ${stageParagraphTarget} of ${narratorStageVoice} prose total (room texture plus any walk-on beats in the scene)`;` and reuse across all 3 Ensemble stage cue branches (`continueScene && includePlayer`, `continueScene`, normal). Leave Solo stage cue strings untouched.
   - Update `Narrator.narrate(options = {})` (`:425`):
     - Add `stageCastNames?: readonly string[]` to `@param` JSDoc.
     - Destructure `stageCastNames` without a default and forward `stageCastNames` to `Narrator.buildMessages(...)`.

3. **`src/engine/TurnEngine.mjs`**
   - In the Ensemble narrator branch right after `inSceneCastChars` and `ensembleCastNames` (`~2956`):
     - Build `ensembleStageCastNames` (trimmed, non-empty, case-insensitively deduplicated canonical `participantChar.name` strings from `inSceneCastChars`, using `engineSettings.StringType`, `engineSettings.Zero`, and `engineSettings.EmptyCastNames` when empty).
   - Pass `stageCastNames: ensembleStageCastNames` in BOTH:
     - `this.#assembleBudgetedContext`'s `buildMessages` callback (`:2969-2992`), AND
     - the returned payload object (`:3014-3037`) forwarded to `Narrator.narrate(...)`.
   - Keep `castNames: ensembleCastNames` and `NarratorBeatSplitter` `blockedSpeakers: ensembleCastNames` unchanged.

4. **Tests & Ledger**
   - Update existing exact-string test fixtures:
     - `tests/engine.test.mjs:4546` (`HYGIENE_SUITE.EnsembleNarratorAmbience`)
     - `tests/engine.test.mjs:19445` (`NARRATOR_DIALOGUE_SUITE.EnsembleCueFrost`)
     - `tests/engine.test.mjs:19966-19967` (`ISOLATION_SUITE.ScopedCastBoundary`, `ISOLATION_SUITE.ExpectedTurnCastBoundary`)
     - `tests/engine.test.mjs:22233` (`TASK4_SUITE.EnsembleNarratorTemplate`)
     - `tests/solo-engine.test.mjs:4711` (`AGENCY_SUITE.DirectorNarratorTemplateEnsemble`)
     - `tests/solo-engine.test.mjs:4741` (`AGENCY_SUITE.EnsembleDirectionCueFrost`)
   - Add break-it tests in `tests/engine.test.mjs` and `tests/solo-engine.test.mjs`:
     - Director Ensemble prompt includes anonymous cast-cue ban in both `EnsembleWalkOnIntentRule` and `<narrator>` template; Solo Director prompt does NOT contain the Ensemble cast-handoff text.
     - `Narrator.buildMessages` & `Narrator.narrate`:
       - Emits `In-scene cast (...): ...` inside `[Stage note]` immediately before the Ensemble `Yes, and:` / `Continue the scene` cue across all 3 Ensemble cue branches (normal, `continueScene`, `continueScene + includePlayer`), using canonical `stageCastNames` with case-insensitive dedup.
       - Falls back to deduplicated `castNames` when `stageCastNames` is omitted (`undefined`).
       - Omits `In-scene cast` when `stageCastNames` is `[]` (even when `castNames` is non-empty) and omits it in Solo (even when `stageCastNames` is non-empty).
       - Rejects invalid `stageCastNames` (`null`, non-array, non-string entry) with `TypeError` in both Solo and Ensemble and via `Narrator.narrate`.
       - Confirms `ProseGuidance` paragraph targets remain unchanged (`Compact` / `Standard` / `Detailed` / `Novelistic`).
     - `TurnEngine.runTurn` (Ensemble):
       - Sends canonical in-scene non-player cast names (Present + Remote, excluding player, no alias/first-name duplicates) in `[Stage note]` while preserving full `CastNameMatcher` labels in Rule 2 and `NarratorBeatSplitter`.
       - Accounts for `stageCastNames` in `#assembleBudgetedContext` (long `stageCastNames` cannot silently slip past budget).
       - Omits `In-scene cast` from `[Stage note]` when no non-player cast are present/remote.
   - Update `docs/RP-TUNING-LEDGER.md` with `#23` after review passes.

### Verification Commands
- `node --test tests/engine.test.mjs tests/solo-engine.test.mjs tests/story-drive-stage4-engine.test.mjs`
- Full sweep: `node --test tests/*.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`
