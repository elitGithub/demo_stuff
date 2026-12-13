# Pedant Scoping, Output Cap & Non-Reasoning Scratchpad Design Spec

Date: 2026-12-13
Scope: `universe/worlds`
Status: Draft (pending builder review and operator approval — do not implement yet)

## Summary

Addresses three Pedant failure modes observed in the *Echoes of Eldoria* (`4782dac5`) playtest (Turns 23, 25, 27, 29):

1. **Unscoped `LEDGER` cross-subject noise:** Pedant sent all active public facts across every subject (`142` rows / `15.6k` chars on Turn 29), causing absent characters (e.g., Lord-Marshal Garrick Dorn) to collide with present walk-ons (e.g., Alric's notched ear) and bloating prompts for fallback models.
2. **Length-blind `RECENT MESSAGES` window & explicit-scene hangover:** `MaxRecentMessages: 10` packed `19.2k` chars of dense narration (ignoring `FallbackRecentChars` whenever the model had a known context length) and kept explicit turns inside Gemini's Pedant prompt for 5 exchanges even after the scene ended.
3. **Unbounded Pedant `max_tokens` (`10,500`) & zero-scratchpad `reasoning: none` commits:** Pedant borrowed `replyReserve` (`8,000` + `2,500` headroom = `10,500`) for a ~150-token checklist, while `"Write nothing else."` forced `reasoning: none` fallback models to emit a fact ID on token 1 before verifying incompatibility (producing `F113 | Frost | belonging | nine silver pieces` and `coints | F113`).

---

## Locked Operator Rulings (2026-12-13)

- **Fork 1 — Option A (`LEDGER` & `DOES NOT KNOW` filtering):** Keep `SUBJECT ROSTER` full for `MISSPELLINGS`. Filter public `LEDGER` facts to subjects who are (a) present or remote in the current scene (plus the current scene's location subject and the player subject), (b) speakers in the reply, or (c) matched by name, alias, surname/token, or 1-edit fuzzy token in the current turn (reply + player input) or the previous turn. Always keep all `(hidden)` facts appearing in `DOES NOT KNOW` (and all `DOES NOT KNOW` entries), so indirect leaks about absent characters without naming them are still caught.
- **Fork 2 — Option E (Budget-capped `RECENT MESSAGES` with scene boundary):** Replace the fixed 10-turn window with an unconditional `8,000`-char budget, max `20` turns (so rapid one-liners fit up to 20 turns while dense prose stops at ~2–3 turns), a floor of at least the newest `2` non-unread messages (subject only to the model context budget), and stop at the current `sceneNumber` boundary beyond the 2-message floor so finished scenes (including explicit scenes) drop out immediately. `SINCE THE BOOK WAS LAST READ` remains unchanged.
- **Fork 3 — Option A (Dedicated Pedant `max_tokens` cap & conditional `<check>` scratchpad):** Cap Pedant's base output tokens at `Math.min(replyReserve, 1500)` and clamp reasoning headroom to at most `1,500` (`3,000` hard ceiling) across both primary/fallback Pedant calls and `FormatRepair.run()`. Add a brief `<check>...</check>` scratchpad instruction (at most 5 short lines) ONLY when `attemptSampling.reasoning === ReasoningEffort.None`, and strip closed `<check>...</check>` blocks before parsing `===` blocks.
- **Fork 4 — Option A (Default `pedant.reasoning`):** Keep `CampaignModelSettings.Settings.DefaultSampling.pedant.reasoning` and `InspectorDrawer` default at `ReasoningEffort.None`.

---

## Anti-Goals (A Build That Does Any of These Fails)

- Filtering `SUBJECT ROSTER` (must stay full so `MISSPELLINGS` catches misspelled absent character names).
- Filtering `(hidden)` facts out of `DOES NOT KNOW` or out of `LEDGER` when referenced by `DOES NOT KNOW` (would miss indirect secret leaks about absent characters).
- Silently treating a `<check>...</check>`-only reply (with no `(none)` and no `===` heading after `</check>`) or an unclosed `<check>` block as `isExplicitNone: true` (must fail parsing and trigger `FormatRepair` so findings inside a malformed scratchpad are never silently dropped).
- Changing `maxTokens` or `ReasoningMaxTokensHeadroom` behavior for non-Pedant callers (`TurnEngine`, `ScribeService`, `BookPassService`, `MuseService`, `CharacterBrain`, `Director`, `Narrator`).
- Dropping `SINCE THE BOOK WAS LAST READ` messages or applying the `8,000`-char `RECENT MESSAGES` cap to `SINCE THE BOOK WAS LAST READ`.
- Changing `CampaignModelSettings` or `InspectorDrawer` defaults (no schema change, no UI change).
- Letting short stopwords or bare titles (`lord`, `lady`, `captain`, `master`, `the`, etc.) pull unrelated absent subjects into `LEDGER` via single-token or fuzzy matching.

---

## Component Design

### 1. Optional `maxReasoningHeadroom` Ceiling (`src/openrouter/OpenRouterClient.mjs` & `src/openrouter/FormatRepair.mjs`)

1. **`OpenRouterClient.#prepareRequest(requestOptions, isStream)` & `complete()`:**
   - Accept optional `maxReasoningHeadroom = null` on `requestOptions` (validated: must be `null`/`undefined` or a non-negative safe integer; throw `RangeError` with a dedicated `Settings.MaxReasoningHeadroomError` message otherwise).
   - When computing `effectiveMaxTokens`:
     ```js
     const rawHeadroom = clientSettings.ReasoningMaxTokensHeadroom[normalizedReasoning];
     const appliedHeadroom = maxReasoningHeadroom === null || maxReasoningHeadroom === undefined
       ? rawHeadroom
       : Math.min(rawHeadroom, maxReasoningHeadroom);
     effectiveMaxTokens += appliedHeadroom;
     ```
   - `OpenRouterClient.#completeInternal()` preserves `maxReasoningHeadroom` across Branch 1 (`none -> minimal` mandatory-reasoning fallback) and naturally skips headroom on Branch 2 (`minimal -> none` exhaustion retry because `normalizedReasoning === ReasoningEffort.None`).
   - All existing callers omit `maxReasoningHeadroom`, preserving exact existing behavior.

2. **`FormatRepair.run(options)`:**
   - Accept optional `maxReasoningHeadroom = null` (validated identically: `null`/`undefined` or non-negative safe integer, throwing `RangeError` on invalid input) and forward `maxReasoningHeadroom` to `client.complete(...)`.

---

### 2. Scoped `LEDGER` Subject Resolution (`src/scribe/PedantService.mjs`)

Add a static helper `PedantService.#collectRelevantSubjectIds({ state, message, messages, campaign, allCharacters, speakers, activeEncounterNpcs })` returning a `Set<string>` of canonical surviving subject IDs (`ScribeKnowledge.survivor(state, id)`):

1. **Always-included grounded subjects:**
   - **Player subject:** resolve `campaign?.playerCharacterId` via `allCharacters` (`scribeSubjectId`, fallback to name lookup in `state.subjects`).
   - **Speakers in `message`:** every `speakerEntry.subject.id` already resolved in `speakers`.
   - **Present and remote scene subjects:** read `sceneState = message.sceneStateAfter ?? turnWithBeats.sceneStateAfter ?? campaign?.sceneState ?? null`.
     - For each slug/handle in `[...(sceneState?.presentSlugs ?? []), ...(sceneState?.remoteSlugs ?? [])]`:
       - Match against `allCharacters` by `character.slug` -> resolve `character.scribeSubjectId` (or subject by `character.name`).
       - Match against `activeEncounterNpcs` (`this.#store.listEncounterNpcs(campaignId, { active: true, limit: PedantService.Settings.EncounterNpcScanLimit })` plus remote NPCs via `presence: EncounterNpcPresence.Remote` if `active: true` excludes remote — note: verify `listEncounterNpcs` semantics in the plan; `active: true` returns active-only, so query both `EncounterNpcPresence.Active` and `EncounterNpcPresence.Remote` or read all non-departed handles cleanly!) by `npc.handle` -> resolve subject by `npc.name`.
     - **Current scene location:** if `typeof sceneState?.location === 'string' && sceneState.location.trim().length > 0`, resolve matching place subject(s) against `sceneState.location` using the same mention matcher below.

2. **Mention-matched subjects across current turn + previous turn:**
   - **Scan window (`MentionWindowPrecedingMessages: 3`):** Collect `[...messages.filter((item) => item.position < message.position).slice(-3), message]`.
     - Because user inputs and assistant replies are separate messages in `messages` (e.g. `#24` user, `#25` assistant, `#26` user, `#27` assistant), taking `message` plus the 3 immediately preceding messages always covers the current turn (player input + reply) AND the entire previous turn (previous player input + previous reply), as well as standalone `Go on...` / forced-encounter turns.
     - Extract normalized word list `scanWords` (`ScribeText.words(...)`) and unique normalized token set `scanTokenSet` across the raw text of every block in those scan messages plus `sceneState?.location ?? ''`.
     - Strip trailing English possessive (`'s` / `’s` / `s'`) before tokenizing (note: `ScribeText.words("Dorn's")` splits into `["dorn", "s"]`, which already yields `"dorn"` cleanly!).
   - **Per-subject candidate extraction (for each active subject with `mergedInto === null`):**
     - Candidate phrases: `[subject.label, subject.name, ...(subject.aka ?? [])]`, normalized with `ScribeText.words(raw).join(' ')` (skip empty).
     - Candidate single tokens: every word from those phrases with `token.length >= Settings.MentionMinTokenLength` (`4`) that is NOT in `Settings.MentionStopTokens` (frozen `Set` of generic titles/articles/prepositions: `lord`, `lady`, `captain`, `master`, `mistress`, `high`, `archmage`, `marshal`, `warden`, `knight`, `princess`, `prince`, `king`, `queen`, `duke`, `duchess`, `baron`, `sir`, `dame`, `elder`, `steward`, `factor`, `house`, `order`, `guild`, `clan`, `from`, `with`, `that`, `this`, `into`, `over`, `under`, `near`, `back`, `here`, `there`).
     - Match a subject if ANY of the following holds:
       1. **Exact phrase match:** any candidate phrase (length >= `Settings.MentionMinPhraseLength` = `2`) appears as a contiguous word sequence in `scanWords` (`PedantService.#containsWordSequence(scanWordsJoined, phrase)`). This handles short 2–3 letter names like `"Ed"` or `"Lia"` or multi-word places like `"The Broken Ward"` without single-token noise.
       2. **Exact distinctive token match:** any candidate single token (length >= `4`, non-stopword) is in `scanTokenSet` (e.g., `"dorn"` from `"Lord-Marshal Garrick Dorn"` or `"valecrest"` from `"Seraphina Valecrest"`).
       3. **1-edit fuzzy token match:** any candidate single token (length >= `Settings.FuzzyMentionMinLength` = `4`, non-stopword) has `ScribeText.distance(scanToken, candidateToken) === 1` against any `scanToken` in `scanTokenSet` with `scanToken.length >= Settings.FuzzyMentionMinLength` and `Math.abs(scanToken.length - candidateToken.length) <= 1` (e.g., `"dorne"` -> `"dorn"`, `"alaric"` -> `"alric"`, `"serafina"` -> `"seraphina"`).

3. **Applying the filter to `LEDGER`:**
   - `scopedPublicFacts = publicFacts.filter((fact) => relevantSubjectIds.has(fact.subject) || (fact.target !== null && relevantSubjectIds.has(fact.target)))`.
   - `unknownPairs`: unchanged (still checks every `speakerEntry` against every `activeFact` via `ScribeKnowledge.knows`).
   - `unknownFactSet = new Set(unknownPairs.map((pair) => pair.fact))`.
   - `ledgerFacts = activeFacts.filter((fact) => scopedPublicFactsSet.has(fact) || unknownFactSet.has(fact))`.
   - `rosterLines`: unchanged (all active non-merged subjects).

---

### 3. Budget-Capped, Scene-Bounded `RECENT MESSAGES` (`src/scribe/PedantService.mjs`)

1. **Updated settings in `PedantService.Settings`:**
   - `MaxRecentMessages: 20` (replaces `10`).
   - `MinRecentMessages: 2` (floor — always keeps up to the 2 most recent non-unread messages if they fit the model context budget).
   - `RecentMessagesMaxChars: 8000` (applies unconditionally, whether `attemptBudget.limitTokens` is known or `null`).
   - Remove unused `FallbackRecentChars` (replaced by unconditional `RecentMessagesMaxChars`; keep `FallbackSinceChars: 20000` unchanged for `SINCE THE BOOK WAS LAST READ`).

2. **Selection algorithm inside `fitPromptForAttempt`:**
   - Build `candidateRecentMessages` as:
     ```js
     const candidateRecentMessages = messages
       .filter((item) => item.position < message.position && !seenEarlierIds.has(item.id))
       .slice(-PedantService.Settings.MaxRecentMessages);
     ```
   - Determine `currentSceneNumber = Number.isInteger(message.sceneNumber) ? message.sceneNumber : null`.
   - Walk backward from `recentIndex = candidateRecentMessages.length - 1` down to `0`:
     - `const candidateMessage = candidateRecentMessages[recentIndex];`
     - `const candidateRecent = [candidateMessage, ...selectedRecent];`
     - `const withinFloor = selectedRecent.length < settings.MinRecentMessages;`
     - If `!withinFloor`:
       - If `currentSceneNumber !== null && Number.isInteger(candidateMessage.sceneNumber) && candidateMessage.sceneNumber !== currentSceneNumber`, `break;` (scene boundary reached).
       - If `ScribeIntakeAdapter.transcript(candidateRecent).length > settings.RecentMessagesMaxChars`, `break;` (`8,000`-char budget reached).
     - Context-window safety check (applies to both floor and non-floor messages):
       - When `attemptBudget.limitTokens !== null`: require `attemptBudget.fits(systemTokens, buildUserPrompt(candidateRecent, selectedSince))`; if false, `break;`.
       - When `attemptBudget.limitTokens === null`: allow `withinFloor` (up to `MinRecentMessages` = `2` messages, capped by `RecentMessagesMaxChars` on the 2nd message if `selectedRecent.length > 0` so a single huge message doesn't blow up an unknown-context model — wait: to keep the floor honest and deterministic, allow the newest 1 message unconditionally when `limitTokens === null`, and allow the 2nd floor message if `transcript.length <= settings.RecentMessagesMaxChars` OR `limitTokens !== null && fits`; beyond floor, `RecentMessagesMaxChars` already applies unconditionally!).
     - Accept `selectedRecent = candidateRecent`.
   - **Invariant check:** If the previous 2 messages are already in `SINCE THE BOOK WAS LAST READ` (`earlierUnread`), they are already excluded from `candidateRecentMessages` via `!seenEarlierIds.has(item.id)` and already present in `SINCE THE BOOK WAS LAST READ` — zero duplication.

---

### 4. Dedicated Pedant `maxTokens` Cap & Conditional `<check>` Scratchpad (`src/scribe/PedantService.mjs`)

1. **Settings in `PedantService.Settings`:**
   - `MaxOutputTokens: 1500`
   - `MaxReasoningHeadroom: 1500`
   - `ScratchpadLines`: frozen array for the `reasoning: none` prompt addendum:
     - Replaces the final sentence `"Write nothing else."` in `PedantService.Prompt` (keep `PedantService.Prompt` intact as the base prompt for reasoning-enabled attempts!).
     - Static helper `PedantService.buildSystemPrompt({ nonExplicit = false, includeScratchpad = false } = {})`:
       - Starts from `includeScratchpad ? PedantService.PromptWithScratchpad : PedantService.Prompt`.
       - Passes through `ContentGuidance.withLogicRetry(basePrompt, nonExplicit)`.
     - `PromptWithScratchpad` replaces `'Answer with these three blocks, each starting with its === line. Leave a block out if it has nothing. Write nothing else.'` with:
       `'First write a <check>...</check> block (at most 5 short lines) verifying each candidate against the LEDGER and REPLY—discarding anything that is not a true factual impossibility, leak, or misspelling. Then answer with these three blocks, each starting with its === line (or (none) if nothing remains). Leave an empty block out. Write nothing else outside <check> and the === blocks.'`

2. **Output token budget and ceiling:**
   - `pedantMaxTokens = Math.min(replyReserve, settings.MaxOutputTokens)` (e.g., `Math.min(8000, 1500) = 1500`; if a test or setting uses `replyReserve = 500`, it becomes `500`).
   - Compute `effectiveAttemptReserve(attemptSampling)`:
     - If `attemptSampling.reasoning` is a non-null effort in `OpenRouterClient.Settings.ReasoningMaxTokensHeadroom` (and not `ReasoningEffort.None`), `pedantMaxTokens + Math.min(OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[attemptSampling.reasoning], settings.MaxReasoningHeadroom)`.
     - Otherwise `pedantMaxTokens`.
   - Pass `replyReserve: effectiveAttemptReserve(attemptSampling)` into `RequestBudget.create(...)` inside `fitPromptForAttempt`.
   - Pass `maxTokens: pedantMaxTokens` and `maxReasoningHeadroom: settings.MaxReasoningHeadroom` into BOTH `this.#client.complete(...)` (inside `RefusalRouter.run`) AND `FormatRepair.run(...)`.
   - Note: `FormatRepair.run(...)` uses `finalSystemPrompt = completion.systemPrompt` (from `RefusalRouter`'s winning attempt, which already reflects whether `finalSampling.reasoning === ReasoningEffort.None` and `nonExplicit`!).

3. **Parser handling of `<check>...</check>` (`PedantService.parseReply(text)`):**
   - Before splitting lines, detect and strip closed `<check>[\s\S]*?<\/check>` blocks (case-insensitive, global):
     - `const CheckBlockPattern = /<check\b[^>]*>[\s\S]*?<\/check>/giu;`
     - `const hadScratchpad = parse.CheckBlockPattern.test(text);` (reset or use fresh match/replace without stateful `lastIndex` bugs).
     - `const strippedText = text.replace(parse.CheckBlockPattern, parse.EmptyText);`
   - Parse `strippedText` line-by-line with the existing parser.
   - **Unclosed `<check>` guard:** If an unclosed `<check>` tag was emitted (no closing `</check>`), `CheckBlockPattern` does NOT strip it, so its lines remain as unrecognized prose (`hasValidBlock === false`, `isExplicitNone === false`, `unrecognizedContentLines > 0`), triggering `FormatRepair`.
   - **Scratchpad-only guard:** Compute `isExplicitNone`:
     - If `hadScratchpad && strippedText.trim().length === 0`: `isExplicitNone` MUST be `false` and `unrecognizedContentLines` MUST be at least `1` (so a model that wrote `<check>F12 contradicts...</check>` and forgot `=== CONTRADICTIONS` or `(none)` triggers `FormatRepair` instead of silently returning zero findings).
     - Otherwise keep existing rule: `(!hadScratchpad && text.trim().length === 0) || (!hasValidBlock && !sawIgnoredBlock && explicitNoneLines > 0 && unrecognizedContentLines === 0)`.
   - `RepairLines` in `PedantService.Settings`: keep strict (`Re-output strictly using === CONTRADICTIONS, === LEAKS, and === MISSPELLINGS blocks with pipe-separated rows. If there are no findings, reply with (none) only. Do not include prose explanations.`) so format repair always outputs clean blocks even if `<check>` went wrong.

---

## Verification & Break-It Tests

1. **`tests/openrouter.test.mjs`**:
   - `OpenRouterClient.complete()` with `maxTokens: 1500`, `reasoning: minimal`, `maxReasoningHeadroom: 1500` sends `max_tokens: 3000` (not `4000`); with `reasoning: high` sends `3000` (not `13500`); with `reasoning: none` sends `1500`.
   - Invalid `maxReasoningHeadroom` (`-1`, `1.5`, `'1500'`) throws `RangeError`.
   - Omitting `maxReasoningHeadroom` preserves existing `+2500/+4000/+8000/+12000` headroom.
   - `FormatRepair.run()` forwards `maxReasoningHeadroom` and validates invalid values with `RangeError`.

2. **`tests/scribe.test.mjs`**:
   - **Ledger scoping (Fork 1):**
     - Absent, unmentioned character (e.g., Dorn) has public facts excluded from `LEDGER`, while remaining in `SUBJECT ROSTER` (so misspelling `"Dorne"` is still caught).
     - Mentioning `"Dorn"` or `"Dorne"` (1-edit fuzzy) in the reply, its player input, OR the previous turn pulls Dorn's public facts into `LEDGER`.
     - Present/remote cast, active/remote walk-on NPCs, current scene location, player, and speakers always have their public facts included.
     - Generic stopword/title (`"Lord"`, `"Captain"`) in prose does NOT pull unrelated absent titled characters into `LEDGER`.
     - `(hidden)` facts in `DOES NOT KNOW` for an absent, unmentioned character STILL appear in both `LEDGER` and `DOES NOT KNOW`, and a speaker leaking that secret is still caught.
   - **`RECENT MESSAGES` budget & scene boundary (Fork 2):**
     - Rapid short turns (e.g., 18 short turns totaling < `8,000` chars in the same scene) are all included (up to `MaxRecentMessages: 20`).
     - Dense prose turns (> `8,000` chars across 4 turns) stop once `8,000` chars is exceeded, while preserving the `MinRecentMessages: 2` floor.
     - Scene change (`sceneNumber` increments from `1` to `2`) drops older Scene-1 messages beyond the 2-message floor while keeping at least the newest 2 non-unread messages for continuity.
     - `SINCE THE BOOK WAS LAST READ` is unaffected by the `8,000`-char `RECENT MESSAGES` cap.
   - **Pedant `maxTokens` cap & `<check>` scratchpad (Fork 3):**
     - With `replyReserve: 8000` and `reasoning: none`, Pedant sends `max_tokens: 1500` and system prompt includes `<check>...</check>` instructions.
     - With `replyReserve: 500` and `reasoning: none`, Pedant sends `max_tokens: 500` (honors smaller `replyReserve`).
     - With `replyReserve: 8000` and `reasoning: minimal`, Pedant sends `max_tokens: 3000` (`1500 + 1500`) and system prompt omits `<check>` instructions.
     - `FormatRepair` retry for Pedant also sends `max_tokens: 1500` (or `3000` with `minimal`), not `8000`.
     - `PedantService.parseReply`:
       - Strips `<check>...</check>` followed by `=== CONTRADICTIONS ...` and parses findings cleanly (`unrecognizedContentLines === 0`).
       - Strips `<check>...</check>` followed by `(none)` -> `isExplicitNone === true`.
       - Rejects `<check>F12 contradicts...</check>` with nothing after it (`isExplicitNone === false`, `unrecognizedContentLines >= 1`) so `FormatRepair` fires instead of dropping findings.
       - Rejects unclosed `<check>...` with no `===` blocks (`isExplicitNone === false`, `hasValidBlock === false`) so `FormatRepair` fires.
   - Update existing Pedant `max_tokens` assertions in `tests/scribe.test.mjs` (`BudgetSuite` ~line 7696–7777 and `SCRIBE_TASK1_HYGIENE_SUITE` ~line 11478–11515) to expect `Math.min(replyReserve, PedantService.Settings.MaxOutputTokens)` and `PedantService.buildSystemPrompt(...)`.
