# Cast Alias Collision Guards (`RP #22` Part 1) — Implementation Plan

Date: 2026-12-10
Scope: `universe/worlds`
Design Spec: `docs/superpowers/specs/2026-12-10-cast-alias-collision-guards-design.md` (approved 2026-12-10)
Status: Complete (2026-12-10) — Task 1 complete (commit-ready)

## Code-Law & Gate Checklist

- Run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` before reporting back (0 hits required).
- One declaration per file; frozen classes/settings; tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every new/touched function and method; zero prose comments anywhere.
- Braces always; zero single-letter or `_` identifiers; zero inline magic strings/numbers in `src/` and new/touched tests; zero unused symbols/constants; zero single-caller private helpers; zero defensive `??` on guaranteed values.
- Tests use isolated `:memory:` SQLite only. Full suite `node --test --test-concurrency=1 universe/worlds/tests/*.test.mjs` must pass 100%.

---

## Task 1: `CastNameMatcher`, Narrator Cast-Alias Drop & Scribe Absent-Cast Filter

### Exact Files & Changes

1. **`src/engine/CastNameMatcher.mjs` (new, frozen class, zero `src/scribe/` imports):**
   - `static Settings`: frozen constants (`Zero`, `One`, `MinFirstNameLength: 3`, `MinAliasLength: 2`, `MinMultiWordTokens: 2`, `EmptyText`, `Space`, `KeySeparator: '|'`, `NormalizeForm: 'NFKD'`, `WhitespaceSplitPattern: /\s+/u`, `WhitespaceCollapsePattern: /\s+/gu`, `PunctuationTrimPattern: /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu`, `DiacriticPattern: /\p{M}+/gu`, `WordCharPattern: /[\p{L}\p{N}_]/u`, `HonorificTokens` frozen `Set`, `Errors`).
   - `static extractFirstName(fullName)`: trims, splits on whitespace, strips leading honorific tokens (`HonorificTokens`), returns first remaining token only if `>= 2` non-honorific tokens remain and `Array.from(firstToken).length >= 3`; else `null`.
   - `static collectInSceneCastLabels(characters, activeEncounterNpcs = [])`: builds lowercase `Set` of active walk-on names/handles (`npc.active === true`); filters `!char.archived && char.isPlayer !== true`; adds trimmed `char.name`, trimmed non-empty `char.aliases` (skipping single-word aliases matching an active walk-on), and `extractFirstName(char.name)` (if non-null and not matching an active walk-on); case-insensitive dedupe preserving first display casing; returns frozen `ReadonlyArray<string>`.
   - `static isExplicitlyNamedInText(character, subjectAka, text)`: builds candidate phrases (`character.name`, aliases from `character.aliases` + `subjectAka` with length `>= 2`, and `extractFirstName(character.name)`); folds text + candidate (`NFKD`, strip diacritics, collapse whitespace, lowercase); matches with non-word boundaries (`WordCharPattern`) on both sides.
   - `static filterAbsentCastOperations({ operations, castBySubjectId, subjectIdByNormName, subjectAkaById, factSubjectById, presentSubjectIdsBySeq, turnTextBySeq, aliasType, factLikeTypes, toldType, normaliseName })`:
     - Pass 1 (`operation.type === aliasType`): resolves `operation.label` -> `subjectId` -> `castChar`. If `castChar` exists, is absent at `operation.position`, and `!isExplicitlyNamedInText` in `turnTextBySeq.get(operation.position)`, drops op and records `${subjectId}|${operation.position}` in `blockedAbsentCastAtPosition`.
     - Pass 2 (`factLikeTypes.includes(operation.type)` or `operation.type === toldType`): checks subject IDs (`factSubjectById.get(operation.fact)` when present, resolved `operation.label`, resolved `operation.target` when non-null, and for `toldType` resolved `operation.owner`). Drops op if any checked subject is in `castBySubjectId` and either in `blockedAbsentCastAtPosition` for `(subjectId, position)` OR (absent at `position` AND not explicitly named in `position` AND not explicitly named in `position - 1`).

2. **`src/engine/NarratorBeatSplitter.mjs`:**
   - Extend constructor & `static parse` options with `blockedSpeakers = []` (validate array of strings -> `TypeError`).
   - Store normalized lowercased non-empty strings in `#blockedSpeakers = new Set()`.
   - Track `#suppressed = false`:
     - On `@Label:` where `trimmedLabel.length > 0 && trimmedLabel.toLowerCase() !== settings.NarratorLower && this.#blockedSpeakers.has(trimmedLabel.toLowerCase())`:
       - Clear `#leadingSpaces`, `#labelBuffer`, `#pendingNewlines`.
       - If `!this.#suppressed && this.#hasContent`, call `#finalizeActiveBeat()` and increment `#currentBeatIndex`.
       - Set `#suppressed = true`, `#hasContent = false`, `#activeBeatText = settings.EmptyText`, `#lineState = PostDirectiveSpace`, return.
     - On exiting `#suppressed` at any non-blocked `@:` / `@Narrator:` / `@WalkOn:`:
       - Set `#suppressed = false`, `#hasContent = false`, `#activeBeatText = settings.EmptyText`, `#pendingNewlines = settings.EmptyText`, `#currentSpeaker = nextSpeaker`, `#lineState = PostDirectiveSpace`, return.
     - Guard `#hasContent = true`, `#appendBodyText`, and `#finalizeActiveBeat` with `#suppressed` check so zero SSE deltas and zero beats emit while suppressed, and `#hasContent` never leaks across exit.

3. **`src/engine/TurnEngine.mjs`:**
   - Import `CastNameMatcher`.
   - Hoist `let ensembleCastNames = engineSettings.EmptyCastNames;` above `if (profile.usesSoloEncounterSlots)`.
   - In the Ensemble branch, gather eligible cast characters from `[...nextState.presentIds, ...nextState.remoteIds]` and set `ensembleCastNames = CastNameMatcher.collectInSceneCastLabels(inSceneCastChars, nextEncounterNpcs ?? [])`.
   - Pass `blockedSpeakers: ensembleCastNames` into both `new NarratorBeatSplitter({ baseBeatIndex: nextStreamBeatIndex, blockedSpeakers: ensembleCastNames })` and `NarratorBeatSplitter.parse(narratorResult.narration, { baseBeatIndex: nextStreamBeatIndex, blockedSpeakers: ensembleCastNames })`.

4. **`src/scribe/ScribeAnalyzer.mjs`:**
   - Tighten `StoryPrompt` Rule 5 (`NAMES`) with explicit prohibition against merging surname-only or titled references (e.g. `Master Vane`, `Lady Reed`) onto an absent subject not named by full name, first name, or existing alias in that message.

5. **`src/scribe/ScribeService.mjs`:**
   - Import `CastNameMatcher`.
   - In `updateMemory`, right after the existing `llmOps` filter (before `ScribeLogCore.append`), build `castBySubjectId`, `subjectIdByNormName` (with `subject.label` precedence over `subject.name` and `subject.aka`), `subjectAkaById`, `factSubjectById`, `presentSubjectIdsBySeq` (filtering away beats via `!PlayerMessageReader.isAwayStoredBeat(turn, beat)` and bounding `scene.present` via `ScribeKnowledge.within(attendee, seq)` on covering `ScribeKnowledge.sceneAt(state, seq)` and covering `sceneOps`), and `turnTextBySeq`, then filter `llmOps` through `CastNameMatcher.filterAbsentCastOperations(...)`.
   - Do NOT restrict `tellPreview`.

6. **`tests/cast-alias-collision.test.mjs` (new):**
   - Full adversarial tests covering all 4 test groups in the spec.
