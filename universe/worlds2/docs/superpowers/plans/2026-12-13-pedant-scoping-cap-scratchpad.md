# Pedant Scoping, Output Cap & Non-Reasoning Scratchpad Implementation Plan

Date: 2026-12-13
Spec: `docs/superpowers/specs/2026-12-13-pedant-scoping-cap-scratchpad-design.md`
Scope: `universe/worlds`
Status: Complete (Tasks 1–2 finished 2026-12-14)

## Task Breakdown

Two focused, commit-sized tasks executed strictly in topological order (Task 1 -> Task 2):

1. **Task 1 — `OpenRouterClient` & `FormatRepair` `maxReasoningHeadroom` ceiling** (`src/openrouter/OpenRouterClient.mjs`, `src/openrouter/FormatRepair.mjs`, `tests/openrouter.test.mjs`, `tests/format-repair.test.mjs`)
2. **Task 2 — `PedantService` scoped `LEDGER`, budgeted/scene-bounded `RECENT MESSAGES`, output cap, `<check>` scratchpad & ledger update** (`src/scribe/PedantService.mjs`, `tests/scribe.test.mjs`, `tests/engine.test.mjs`, `docs/MAJOR-TASKS-LEDGER.md`)

---

## Task 1: `maxReasoningHeadroom` Ceiling in `OpenRouterClient` and `FormatRepair`

### Files to Edit

1. **`universe/worlds/src/openrouter/OpenRouterClient.mjs`**
   - Add `MaxReasoningHeadroomError: 'maxReasoningHeadroom must be null or a non-negative safe integer.'` to `OpenRouterClient.Settings`.
   - Update JSDoc `@param` on `complete(requestOptions = {})`, `#completeInternal(requestOptions, retryControl = {})`, `stream(requestOptions = {})`, and `#prepareRequest(requestOptions, isStream)` to include `maxReasoningHeadroom?: number | null`.
   - In `#prepareRequest(requestOptions, isStream)`:
     - Destructure `maxReasoningHeadroom = null`.
     - Validate when `maxReasoningHeadroom !== null && maxReasoningHeadroom !== undefined`:
       ```js
       if (
         typeof maxReasoningHeadroom !== clientSettings.NumberType ||
         !Number.isSafeInteger(maxReasoningHeadroom) ||
         maxReasoningHeadroom < clientSettings.Zero
       ) {
         throw new RangeError(clientSettings.MaxReasoningHeadroomError);
       }
       ```
     - Replace `effectiveMaxTokens += clientSettings.ReasoningMaxTokensHeadroom[normalizedReasoning];` with:
       ```js
       const rawHeadroom = clientSettings.ReasoningMaxTokensHeadroom[normalizedReasoning];
       const appliedHeadroom = maxReasoningHeadroom === null || maxReasoningHeadroom === undefined
         ? rawHeadroom
         : Math.min(rawHeadroom, maxReasoningHeadroom);
       effectiveMaxTokens += appliedHeadroom;
       ```
   - Verify `#completeInternal` preserves `maxReasoningHeadroom` via `{ ...requestOptions, reasoning: ... }` on both Branch 1 (`none -> minimal`) and Branch 2 (`minimal -> none`).

2. **`universe/worlds/src/openrouter/FormatRepair.mjs`**
   - Add `InvalidMaxReasoningHeadroom: 'maxReasoningHeadroom must be null or a non-negative safe integer.'` to `FormatRepair.Settings.Messages`.
   - Update JSDoc `@param` on `FormatRepair.run(options = {})` to include `maxReasoningHeadroom?: number | null` and `@throws {TypeError | RangeError | Error}`.
   - Destructure `maxReasoningHeadroom = null`, validate with the exact same `Number.isSafeInteger` / `>= 0` guard (throwing `RangeError`), and pass `maxReasoningHeadroom` into `client.complete({ ..., maxTokens, maxReasoningHeadroom, ... })`.

### Tests to Add (Code-Law Checked)

3. **`universe/worlds/tests/openrouter.test.mjs`**
   - `complete()` with `maxTokens: 1500`, `maxReasoningHeadroom: 1500`:
     - `reasoning: ReasoningEffort.Minimal` -> `payload.max_tokens === 3000`.
     - `reasoning: ReasoningEffort.High` -> `payload.max_tokens === 3000` (clamped from `13500`).
     - `reasoning: ReasoningEffort.None` -> `payload.max_tokens === 1500`.
   - `complete()` with `maxTokens: 1500`, `maxReasoningHeadroom: 0`, `reasoning: ReasoningEffort.Minimal` -> `payload.max_tokens === 1500`.
   - Invalid `maxReasoningHeadroom` (`-1`, `1.5`, `'1500'`, `Number.NaN`) rejects with `RangeError`.
   - Mandatory-reasoning fallback (`none -> minimal`) preserves `maxReasoningHeadroom: 1500` (`payload.max_tokens === 3000` on attempt 2).
   - Exhaustion retry (`minimal -> none`) drops headroom (`payload.max_tokens === 1500` on attempt 2).
   - Omitting `maxReasoningHeadroom` keeps default `+2500/+4000/+8000/+12000`.

4. **`universe/worlds/tests/format-repair.test.mjs`**
   - `FormatRepair.run()` forwards `maxReasoningHeadroom: 1500` to `client.complete(...)` and defaults to `null` when omitted.
   - Invalid `maxReasoningHeadroom` (`-1`, `1.5`, `'1500'`) rejects with `RangeError`.

### Verification

- Run `node --test tests/openrouter.test.mjs tests/format-repair.test.mjs` and `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs`.

---

## Task 2: `PedantService` Scoped `LEDGER`, Budgeted `RECENT MESSAGES`, Output Cap & `<check>` Scratchpad

### Files to Edit

1. **`universe/worlds/src/scribe/PedantService.mjs`**
   - Add imports:
     - `import { OpenRouterClient } from '../openrouter/OpenRouterClient.mjs';`
     - `import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';`
     - `import { ReasoningEffort } from '../store/enums/ReasoningEffort.mjs';`
   - Prompt constants & helper:
     - Keep `PedantService.Prompt` unchanged for reasoning-enabled attempts.
     - Add `PedantService.PromptWithScratchpad`: built from the same prompt lines except the format instruction requests a brief `<check>...</check>` block (at most 5 short lines) verifying each candidate against `LEDGER` and `REPLY`—discarding anything about a different person/group/object or not a true factual impossibility, leak, or misspelling—before the `===` blocks (or `(none)`).
     - Add static `PedantService.buildSystemPrompt({ nonExplicit = false, includeScratchpad = false } = {})` returning `ContentGuidance.withLogicRetry(includeScratchpad ? PedantService.PromptWithScratchpad : PedantService.Prompt, nonExplicit)`.
   - Update `PedantService.Settings`:
     - `MaxRecentMessages: 20` (replaces `10`).
     - `MinRecentMessages: 2`.
     - `RecentMessagesMaxChars: 8000` (replaces `FallbackRecentChars`).
     - `MaxOutputTokens: 1500`.
     - `MaxReasoningHeadroom: 1500`.
     - `MentionWindowPrecedingMessages: 3`.
     - `MentionMinPhraseLength: 2`.
     - `MentionMinTokenLength: 4`.
     - `FuzzyMentionMinLength: 4`.
     - `FuzzyMentionMaxDistance: 1`.
     - `MentionStopTokens`: `Object.freeze(['lord', 'lady', 'captain', 'master', 'mistress', 'high', 'archmage', 'marshal', 'warden', 'knight', 'princess', 'prince', 'king', 'queen', 'duke', 'duchess', 'baron', 'sir', 'dame', 'elder', 'steward', 'factor', 'house', 'order', 'guild', 'clan', 'from', 'with', 'that', 'this', 'into', 'over', 'under', 'near', 'back', 'here', 'there'])` (use a frozen `Set` or `Array` — note `ExpectedPedantSettings` uses `assert.deepEqual`, so keep `Settings` clean plain frozen values!).
   - Update `PedantService.#Parse`:
     - Add `CheckBlockPattern: /<check\b[^>]*>[\s\S]*?<\/check>/giu`.
   - Update `PedantService.parseReply(text)`:
     - Strip closed scratchpad blocks:
       ```js
       const strippedText = text.replace(parse.CheckBlockPattern, parse.EmptyText);
       const hadScratchpad = strippedText !== text;
       ```
     - Parse `strippedText.split(ScribeAnswer.Settings.LineBreak)`.
     - If `hadScratchpad && strippedText.trim().length === parse.Zero`, force `isExplicitNone = false` and `unrecognizedContentLines = Math.max(unrecognizedContentLines, parse.One)`.
     - Otherwise `isExplicitNone = (!hadScratchpad && text.trim().length === parse.Zero) || (!hasValidBlock && !sawIgnoredBlock && explicitNoneLines > parse.Zero && unrecognizedContentLines === parse.Zero)`.
   - Stored-message backfill when `beats !== null` in `checkTurn()`:
     - Look up `storedMessage = messages.find((item) => item.id === turnWithBeats.id) ?? null`.
     - Because `ScribeIntakeAdapter.fromTurns` defaults missing `turn.sceneNumber` to `1` (`ScribeIntakeAdapter.mjs:216`), check `turnWithBeats` BEFORE calling `fromTurns` (never rely on `message.sceneNumber` being null/undefined): pass `{ ...turnWithBeats, ...(turnWithBeats.sceneNumber === undefined || turnWithBeats.sceneNumber === null ? { sceneNumber: storedMessage?.sceneNumber } : {}), ...(turnWithBeats.sceneStateAfter === undefined || turnWithBeats.sceneStateAfter === null ? { sceneStateAfter: storedMessage?.sceneStateAfter ?? null } : {}) }` into `ScribeIntakeAdapter.fromTurns([hydratedTurn], ...)`.
   - Scoped `LEDGER` subject resolution in `checkTurn()`:
     - Collect `activeEncounterNpcs = typeof this.#store.listAllEncounterNpcs === 'function' ? this.#store.listAllEncounterNpcs(campaignId).filter((npc) => npc.presence === EncounterNpcPresence.Active || npc.presence === EncounterNpcPresence.Remote) : []`.
     - Resolve `relevantSubjectIds` (Set of `ScribeKnowledge.survivor(state, id)`):
       - Player subject (`campaign?.playerCharacterId` via `charactersById`, falling back to `allCharacters.find((c) => c.isPlayer)` and `#findSubject(state, player)`).
       - All `speakers` subject IDs.
       - Present & remote cast from `sceneState = message.sceneStateAfter ?? campaign?.sceneState ?? null` (`sceneState?.presentIds ?? []`, `sceneState?.remoteIds ?? []` via `charactersById`).
       - Walk-ons from `sceneState?.activeWalkOns ?? []` and `activeEncounterNpcs` (`npc.name`, matched via `#findSubject`).
       - Mention-matched active subjects across `[...messages.filter((item) => item.position < message.position).slice(-settings.MentionWindowPrecedingMessages), message]` plus `sceneState?.location ?? ''`:
         - Symmetric `ScribeText.words(...)` tokenization on scan text and candidate phrases.
         - Candidate phrases: `[subject.label, ScribeLogCore.name(subject.label), subject.name, ...(subject.aka ?? [])]`.
         - Candidate single tokens: from `[ScribeLogCore.name(subject.label), subject.name, ...(subject.aka ?? [])]` only (excluding parenthetical label notes like `Oswin (Tamsin's uncle)`), length >= `MentionMinTokenLength` (`4`), excluding `MentionStopTokens`.
         - Match on exact phrase (`#containsWordSequence`), exact distinctive token (`scanTokenSet.has`), or 1-edit fuzzy token (`ScribeText.distance === 1`, length >= `4`, length delta <= `1`).
     - Filter `publicFacts` to `relevantSubjectIds.has(fact.subject) || (fact.target !== null && relevantSubjectIds.has(fact.target))`.
     - Keep `unknownPairs` unchanged and `ledgerFacts = activeFacts.filter((fact) => scopedPublicFactSet.has(fact) || unknownFactSet.has(fact))`.
     - Keep `rosterLines` full (all non-merged subjects).
   - Budget-capped, scene-bounded `RECENT MESSAGES` in `fitPromptForAttempt`:
     - Walk backward from newest of `candidateRecentMessages` (`MaxRecentMessages: 20`).
     - For `selectedRecent.length >= settings.MinRecentMessages` (`2`), break on scene change (`candidateMessage.sceneNumber !== currentSceneNumber`) or `transcriptChars > settings.RecentMessagesMaxChars` (`8000`).
     - Respect `attemptBudget.fits(...)` when `attemptBudget.limitTokens !== null`, and allow the 1st message unconditionally + require `transcriptChars <= RecentMessagesMaxChars` for the 2nd+ message when `attemptBudget.limitTokens === null`.
   - Output cap & `<check>` wiring in `checkTurn()`:
     - `const pedantMaxTokens = Math.min(replyReserve, settings.MaxOutputTokens);`
     - Compute `effectiveReserve` per `attemptSampling` (`pedantMaxTokens + Math.min(headroom, settings.MaxReasoningHeadroom)` when reasoning is active; `pedantMaxTokens` when `none`/`default`/`null`), and pass `replyReserve: effectiveReserve` to `RequestBudget.create(...)`.
     - Build system prompt via `PedantService.buildSystemPrompt({ nonExplicit, includeScratchpad: attemptSampling.reasoning === ReasoningEffort.None })`.
     - Pass `maxTokens: pedantMaxTokens` and `maxReasoningHeadroom: settings.MaxReasoningHeadroom` to BOTH `this.#client.complete(...)` and `FormatRepair.run(...)`.

### Tests to Update & Add (`universe/worlds/tests/scribe.test.mjs`)

2. **Existing tests to update for the new contract (line numbers verified against current `tests/scribe.test.mjs`):**
   - `ExpectedPedantSettings` (`lines 6583-6628`, `8147`).
   - `lines 7683, 7698-7700, 7711-7750, 7776-7778`: `PedantService.buildSystemPrompt({ includeScratchpad: true })` and `Math.min(BudgetSuite.ReplyReserve, PedantService.Settings.MaxOutputTokens)` (`1500`).
   - `lines 7795, 7942-7970`: mandatory-overflow context calculation against Pedant's `1500` reserve.
   - `lines 7854-7861, 7872-7883, 7928-7940`: `MaxRecent` (`20`), `MinRecentMessages: 2` floor, `RecentMessagesMaxChars: 8000`, and `requestFits` system prompt/reserve.
   - `lines 11479-11515` (`SCRIBE_TASK1_HYGIENE_SUITE`): `HighReserve: 8000` -> Pedant `1500`; `LowReserve: 500` -> Pedant `500`.
   - `tests/engine.test.mjs` (`line 1538`): compute Pedant mandatory-overflow `contextLength` against `Math.min(DEFAULT_REPLY_RESERVE, PedantService.Settings.MaxOutputTokens)` (`1500`).

3. **New break-it tests to add in `tests/scribe.test.mjs`:**
   - Absent unmentioned character omitted from `LEDGER`, kept in `SUBJECT ROSTER`, and misspelling (`"Dorne"`) still flagged.
   - Exact, surname, and 1-edit fuzzy mention (`"Dorn"`, `"Dorne"`) in reply, current player input, OR previous turn includes Dorn in `LEDGER`.
   - Present/remote cast (`presentIds`/`remoteIds`), active/remote encounter NPCs (`listAllEncounterNpcs`), current scene location, player (including `playerCharacterId === null`), and speakers always included; `syntheticStore` without `listEncounterNpcs` still works cleanly.
   - Generic title/stopword (`"Lord"`, `"Captain"`) and parenthetical disambiguator (`Oswin (Tamsin's uncle)`) do NOT pull unrelated absent characters into `LEDGER`.
   - Absent character's `(hidden)` fact in `DOES NOT KNOW` remains in both `LEDGER` and `DOES NOT KNOW` and catches indirect leaks.
   - Partial `turnWithBeats` with `beats !== null` preserves stored `sceneNumber` and `sceneStateAfter`.
   - 18 short turns (< `8,000` chars, same scene) all fit in `RECENT MESSAGES`; dense turns (> `8,000` chars) stop at `8,000` while keeping the `MinRecentMessages: 2` floor.
   - Scene change (`sceneNumber` `1 -> 2`) stops older Scene-1 turns beyond the 2-message floor while keeping `SINCE THE BOOK WAS LAST READ` intact.
   - `reasoning: none` -> `max_tokens: 1500` + `<check>` prompt; `reasoning: minimal` -> `max_tokens: 3000` + base `Prompt` (no `<check>`); Pedant `FormatRepair` forwards `maxTokens: 1500` + `maxReasoningHeadroom: 1500`.
   - `PedantService.parseReply`: strips `<check>...</check>` before `===` blocks and before `(none)`; rejects scratchpad-only `<check>...</check>` and unclosed `<check>` so `FormatRepair` triggers instead of silently dropping findings.

4. **Ledger (`universe/worlds/docs/MAJOR-TASKS-LEDGER.md`):**
   - Move `Pedant Scoping, Output Cap & Non-Reasoning Scratchpad` from `Upcoming Major Tasks` to `Completed Major Tasks` once Task 2 passes review.

### Verification

- Run `node --test tests/scribe.test.mjs` and the full suite `node --test tests/*.test.mjs` in `universe/worlds`.
- Run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` before reviewer dispatch.
