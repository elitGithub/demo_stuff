# Cast Alias Collision Guards (`RP #22` Part 1) — Design Spec

Date: 2026-12-10
Scope: `universe/worlds`
Status: Approved by operator (2026-12-10)
Source: `docs/RP-TUNING-LEDGER.md` (`#22` items 1 & 2, observed in `Echoes of Eldoria` `4782dac5` Turns #5 & #7)

## Goal

Eliminate two concrete name/alias collision bugs tightly scoped to **campaign cast characters** (`characters` table — non-archived, non-player cast cards across `Main` and `Recurring` tiers, never walk-ons or arbitrary world subjects) while respecting that unrelated people in the world can share names or surnames:

1. **Ensemble Narrator cast-alias double-speak (`@Bram:` + `Bram Oakhart`):** Prevent Narrator from emitting walk-on beats for an in-scene cast member's alias or first name right before that cast member's `CharacterBrain` runs.
2. **Scribe absent-cast surname/title false-merge (`Master Vane` -> absent `Darius Vane`):** Prevent Scribe from attaching a surname-only or titled reference onto an absent cast member who was not explicitly named, and prevent cascading misattributed facts/changes/tolds from poisoning that cast member's ledger.

## Locked Decisions

- **Scope:** Both collisions in one tight pass.
- **Narrator collision policy (Option A):** Prompt aliases + runtime drop in `NarratorBeatSplitter`, tightly scoped to **in-scene (`present`/`remote`) campaign cast characters** only.
- **Scribe collision policy (Option A):** Prompt rule in `ScribeAnalyzer` + deterministic `ScribeService` filter dropping false absent-cast `Alias` (`=== NAMES`) ops and cascading `Fact`/`Change`/`Refine`/`End`/`Told` ops on the same turn, tightly scoped to **campaign cast characters** only.
- **Identical real-world names constraint:** Never block absent cast names in Narrator (a tavern walk-on may share a name with an absent cast member), never block a derived first name or single-word alias that collides with an active walk-on in `encounter_npcs`, and never restrict non-cast world subjects in Scribe.

---

## Part 1: Shared Helper (`src/engine/CastNameMatcher.mjs`)

Frozen utility class with zero imports from `src/scribe/` (self-contained Unicode folding & word-boundary matching):

- `Settings`:
  - `MinFirstNameLength: 3`, `MinAliasLength: 2`, `MinMultiWordTokens: 2`, `Zero: 0`, `One: 1`
  - `HonorificTokens`: frozen `Set` of lowercase titles (`lord`, `lady`, `master`, `mistress`, `sir`, `ser`, `dame`, `captain`, `commander`, `lieutenant`, `sergeant`, `general`, `king`, `queen`, `prince`, `princess`, `duke`, `duchess`, `baron`, `baroness`, `count`, `countess`, `archmage`, `mage`, `doctor`, `dr`, `professor`, `father`, `mother`, `brother`, `sister`, `elder`, `steward`, `warden`, `keeper`, `high`, `grand`, `old`, `young`).
  - `WhitespaceSplitPattern: /\s+/u`, `PunctuationTrimPattern: /^[^a-z0-9]+|[^a-z0-9]+$/giu`, `DiacriticPattern: /\p{M}+/gu`, `WordCharPattern: /[\p{L}\p{N}_]/u`.
- `static extractFirstName(fullName)`:
  - Trims `fullName`, splits on whitespace.
  - Filters out leading honorific tokens (matching lowercased stripped token against `HonorificTokens`).
  - Returns the first remaining token only if at least `MinMultiWordTokens` (2) non-honorific tokens remain (so single-word names are already covered by `fullName` and titled surnames like `"Master Vane"` return `null`) AND `Array.from(firstToken).length >= MinFirstNameLength`.
  - Examples: `"Bram Oakhart"` -> `"Bram"`; `"Archmage Thaddeus Crowe"` -> `"Thaddeus"`; `"Master Vane"` -> `null`; `"Frost"` -> `null`.
- `static collectInSceneCastLabels(characters, activeEncounterNpcs = [])`:
  - Builds a lowercase `Set` of active walk-on names/handles (`npc.active === true` -> trimmed `npc.name`, `npc.handle`).
  - Enforces `!character.archived && character.isPlayer !== true` internally.
  - For each eligible character:
    - Always includes trimmed `character.name`.
    - Includes each trimmed non-empty alias in `character.aliases`, skipping any single-word alias whose lowercase form matches `activeWalkOnNames`.
    - Includes `extractFirstName(character.name)` if non-null and its lowercase form is not in `activeWalkOnNames`.
  - Deduplicates case-insensitively preserving first-seen display casing; returns frozen `ReadonlyArray<string>`.
- `static isExplicitlyNamedInText(character, subjectAka, text)`:
  - Builds candidate phrases: trimmed `character.name`, every alias in `character.aliases` and `subjectAka` with `Array.from(trimmed).length >= MinAliasLength`, and `extractFirstName(character.name)` (if non-null).
  - Normalizes `text` and each candidate via NFKD + diacritic strip + whitespace collapse + `.toLowerCase()`.
  - Returns `true` if any candidate matches in `foldedText` with non-word boundaries (`WordCharPattern`) on both sides (so `"Master Vane"` does NOT match `"Darius Vane"`, `"Darius"`, or `"Darek Holt"`, while `"Darius"`, `"Darius Vane"`, and `"Darek Holt"` all match).
- `static filterAbsentCastOperations({ operations, castBySubjectId, subjectIdByNormName, subjectAkaById, factSubjectById, presentSubjectIdsBySeq, turnTextBySeq, aliasType, factLikeTypes, toldType })`:
  - Pure static filter called from `ScribeService.updateMemory` (no single-caller private helper on `ScribeService`).
  - Exact semantics detailed in Part 3.

---

## Part 2: Ensemble Narrator Cast-Alias Boundary & Runtime Drop

### 2.1 `TurnEngine.mjs` Wiring

- Hoist `let ensembleCastNames = engineSettings.EmptyCastNames;` above `if (profile.usesSoloEncounterSlots)` (around `TurnEngine.mjs:2260`) so lines `2376` and `2442` share the exact same array.
- Inside the Ensemble branch (`TurnEngine.mjs:2286-2304`):
  - Collect in-scene cast characters from `[...nextState.presentIds, ...nextState.remoteIds]` via `nonArchivedById`.
  - Assign `ensembleCastNames = CastNameMatcher.collectInSceneCastLabels(inSceneCastChars, nextEncounterNpcs ?? [])`.
  - Pass `castNames: ensembleCastNames` to `Narrator.buildMessages` and `Narrator.narrate` (`Narrator.mjs:240-242` already formats the Cast boundary rule forbidding `@Name:` for every listed label).
- Pass `blockedSpeakers: ensembleCastNames` to both:
  - `new NarratorBeatSplitter({ baseBeatIndex: nextStreamBeatIndex, blockedSpeakers: ensembleCastNames })` (`TurnEngine.mjs:2376`)
  - `NarratorBeatSplitter.parse(narratorResult.narration, { baseBeatIndex: nextStreamBeatIndex, blockedSpeakers: ensembleCastNames })` (`TurnEngine.mjs:2442`)

### 2.2 `NarratorBeatSplitter.mjs` Runtime Drop

- Extend constructor & `static parse` options: `{ baseBeatIndex?: number, blockedSpeakers?: ReadonlyArray<string> }`.
  - Validate `blockedSpeakers` if provided: must be an array of strings (`TypeError` otherwise).
  - Normalize non-empty trimmed lowercased strings into private `#blockedSpeakers = new Set()`.
- Add `#suppressed = false`:
  - In `#processChar` (`LineState.Label` on `:`):
    - When `trimmedLabel` is non-empty and not `narrator`, check `this.#blockedSpeakers.has(trimmedLabel.toLowerCase())`.
    - **If blocked:**
      - Clear `#leadingSpaces`, `#labelBuffer`, `#pendingNewlines`.
      - If `!this.#suppressed && this.#hasContent`: finalize the active non-blocked beat (`this.#finalizeActiveBeat()`) and increment `this.#currentBeatIndex += settings.IndexStep`.
      - Set `this.#suppressed = true`, `this.#hasContent = false`, `this.#activeBeatText = settings.EmptyText`, `this.#lineState = settings.LineState.PostDirectiveSpace`, and return.
    - **If NOT blocked** (including `@:` / `@Narrator:` or an allowed walk-on `@Tobin:`):
      - If `this.#suppressed`:
        - Set `this.#suppressed = false`, `this.#hasContent = false`, `this.#activeBeatText = settings.EmptyText`, `this.#pendingNewlines = settings.EmptyText`, `this.#currentSpeaker = nextSpeaker`, `this.#lineState = settings.LineState.PostDirectiveSpace`, and return (keeps `#currentBeatIndex` contiguous and ensures no leading newline/whitespace leaks from the dropped beat).
      - Otherwise run existing transition logic unchanged.
  - Guard all `#hasContent = true` sites (`#flushBufferedLabel`, `LeadingSpace`, `PostDirectiveSpace`, `Body`) with `if (!this.#suppressed)` (and early-return in `#appendBodyText` and `#finalizeActiveBeat` when `this.#suppressed === true`).
  - Edge case — Narrator emits ONLY `@Bram: "Hello."`: `finish().beats` is `[]`, zero SSE deltas emitted, `nextBeatIndex` stays `baseBeatIndex`, `TurnEngine` emits `NarratorEmptyText` warning, and `Bram Oakhart`'s `CharacterBrain` runs cleanly with no duplicate beat.

---

## Part 3: Scribe Absent-Cast Alias Collision Guard

### 3.1 `ScribeAnalyzer.mjs` Prompt Rule

Tighten `StoryPrompt` Rule 5 (`NAMES`) in `ScribeAnalyzer.mjs:181`:
- Add: never attach a surname-only or titled reference (such as `Master Vane` or `Lady Reed`) as a `NAMES` alias onto an absent subject who was not named by full name, first name, or an existing alias in that message — different people can share surnames, so create a separate `SUBJECTS` entry instead.

### 3.2 `ScribeService.mjs` Deterministic Guard in `updateMemory`

Applied to `llmOps` inside `ScribeService.updateMemory` (lines `954-974`, right before `ScribeLogCore.append`; **not** applied to `tellPreview` so manual operator "Tell Scribe" edits remain unrestricted):

1. **Cast subject & name lookup maps (campaign cast cards only):**
   - `castBySubjectId`: for every character in `allCharacters` with `!character.archived && character.isPlayer !== true && typeof character.scribeSubjectId === 'string' && character.scribeSubjectId.trim().length > 0`, map `ScribeKnowledge.survivor(state, character.scribeSubjectId.trim())` -> `character`.
   - `subjectIdByNormName`: from non-merged `state.subjects`, populate `subject.label` first (highest precedence, matching `ScribeLogCore.find`), then `subject.name`, then each `subject.aka` entry only if key not already set, all normalized via `ScribeText.normaliseName`.
   - `subjectAkaById`: map surviving `subject.id` -> `subject.aka` array.
   - `factSubjectById`: map `fact.id` -> `ScribeKnowledge.survivor(state, fact.subject)` from `state.facts`.

2. **Accurate per-turn presence (`presentSubjectIdsBySeq`) — away-beat and scene-interval safe:**
   - For each `turn` in `turns`, build a `Set<string>` of surviving subject IDs for `turn.seq`:
     - From `turn.beats`: skip away beats using `!PlayerMessageReader.isAwayStoredBeat(turn, beat)` (matching `synthesizeSceneOperations` at `ScribeService.mjs:481-505`), then collect `beat.characterId` and `beat.witnessIds` mapped through `charactersById` -> surviving `scribeSubjectId`. (Do NOT read raw `turn.witnessIds`, which includes away-beat recipients.)
     - From covering scene in `state.scenes`: `const existingScene = ScribeKnowledge.sceneAt(state, turn.seq)` -> for each attendee in `existingScene.present` where `ScribeKnowledge.within(attendee, turn.seq)`, add `ScribeKnowledge.survivor(state, attendee.subject)`.
     - From covering synthesized `sceneOps` where `op.first <= turn.seq && turn.seq <= op.last`: for each attendee in `op.present` where `ScribeKnowledge.within(attendee, turn.seq)`, add `ScribeKnowledge.survivor(state, attendee.subject)`.
   - `turnTextBySeq`: map `message.position` -> `message.text` from `messages`.

3. **Two-pass filter in `CastNameMatcher.filterAbsentCastOperations`:**
   - **Pass 1 (`ScribeAnswer.Type.Alias` — from `=== NAMES`):**
     - Resolve `operation.label` via `subjectIdByNormName` -> `castChar = castBySubjectId.get(subjectId)`.
     - If `castChar` exists, is **absent** at `operation.position` (`!presentSubjectIdsBySeq.get(operation.position)?.has(subjectId)`), and `!CastNameMatcher.isExplicitlyNamedInText(castChar, subjectAkaById.get(subjectId), turnTextBySeq.get(operation.position) ?? '')`:
       - **Drop** the `Alias` op and add `${subjectId}|${operation.position}` to `blockedAbsentCastAtPosition`.
   - **Pass 2 (`Fact`, `Change`, `Refine`, `End`, `Told`):**
     - Helper `isBlockedAbsentCast(subjectId, position)`:
       - Returns `false` if `!castBySubjectId.has(subjectId)` (non-cast subjects are never blocked).
       - Returns `true` if `blockedAbsentCastAtPosition.has(`${subjectId}|${position}`)`.
       - Otherwise returns `true` if `subjectId` is absent at `position` AND `!isExplicitlyNamedInText` in `turnTextBySeq.get(position)` AND `!isExplicitlyNamedInText` in `turnTextBySeq.get(position - 1)` (preserves cross-turn pronouns while blocking unmentioned absent-cast poisoning).
     - For `Fact`: check resolved `operation.label` AND (if non-null) `operation.target`.
     - For `Change`, `Refine`, `End`: check resolved `factSubjectById.get(operation.fact)` (when `operation.fact` is present), resolved `operation.label`, AND (if non-null) `operation.target`.
     - For `Told`: check BOTH fact owner (`factSubjectById.get(operation.fact)` / resolved `operation.owner`) AND recipient (resolved `operation.label`).
     - Drop the operation if any checked subject ID satisfies `isBlockedAbsentCast(subjectId, operation.position)`.

---

## Testing Strategy

Add focused adversarial test file `universe/worlds/tests/cast-alias-collision.test.mjs`:
1. `CastNameMatcher`: honorific stripping (`Archmage Thaddeus Crowe` -> `Thaddeus`), titled surname (`Master Vane` -> `null`), single-word name (`Frost` -> `null`), active walk-on collision preservation (`Darius` walk-on vs `Darius Vane` cast), Unicode whole-word `isExplicitlyNamedInText` rejecting `"Master Vane"` for `Darius Vane` while accepting `"Darius"`, `"Darius Vane"`, and `"Darek Holt"`.
2. `NarratorBeatSplitter`: mid-stream `@Bram:` suppression (0 SSE deltas, 0 saved beats, clean `#hasContent` reset on subsequent `@:` / `@Tobin:`, contiguous `beatIndex`), case-insensitivity (`@bram:`, `@BRAM OAKHART:`), narrator-only-blocked-beat returning `[]`, and absent cast name allowed when not in `blockedSpeakers`.
3. `TurnEngine` Ensemble integration: reproduces Turn #5 (`Bram Oakhart` tier `recurring` with alias `Bram`, Narrator emitting prose + `@Bram:` + `@:`), verifies `Narrator` prompt includes `Bram`, zero `[character:Bram]` beat streamed or stored, `Bram Oakhart` speaks once, and an active walk-on sharing a name with an absent cast member passes untouched.
4. `ScribeService` integration: reproduces Turn #7 (`Master Vane | Darius Vane | #7` + `Darius Vane | location | ... | #7` + `Refine`/`End`/`Told` variants when Darius Vane is absent, including an away-beat test proving away beats do not count as present), Turn #17 (`Darek Holt | Darius Vane | #17` when Darius Vane IS present), cross-turn explicit mention (`"Darius Vane"` on `#N`, pronoun on `#N+1`), non-cast `Vane (Frost's household)` unaffected, and `tellPreview` unaffected.
