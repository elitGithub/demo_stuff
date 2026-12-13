# Pedant Scoping, Output Cap & Non-Reasoning Scratchpad Design Spec

Date: 2026-12-13
Scope: `universe/worlds`
Status: Builder-reviewed draft (pending operator approval — do not implement yet)

## Summary

Addresses three Pedant failure modes observed in the *Echoes of Eldoria* (`4782dac5`) playtest (Turns 23, 25, 27, 29):

1. **Unscoped `LEDGER` cross-subject noise:** Pedant sent all active public facts across every subject (`142` rows / `15.6k` chars on Turn 29), causing absent characters (e.g., Lord-Marshal Garrick Dorn) to collide with present walk-ons (e.g., Alric's notched ear) and bloating prompts for fallback models.
2. **Length-blind `RECENT MESSAGES` window & explicit-scene hangover:** `MaxRecentMessages: 10` packed `19.2k` chars of dense narration (ignoring `FallbackRecentChars` whenever the model had a known context length) and kept explicit turns inside Gemini's Pedant prompt for 5 exchanges even after the scene ended.
3. **Unbounded Pedant `max_tokens` (`10,500`) & zero-scratchpad `reasoning: none` commits:** Pedant borrowed `replyReserve` (`8,000` + `2,500` headroom = `10,500`) for a ~150-token checklist, while `"Write nothing else."` forced `reasoning: none` fallback models to emit a fact ID on token 1 before verifying incompatibility (producing `F113 | Frost | belonging | nine silver pieces` and `coints | F113`).

---

## Locked Operator Rulings (2026-12-13)

- **Fork 1 — Option A (`LEDGER` & `DOES NOT KNOW` filtering):** Keep `SUBJECT ROSTER` full for `MISSPELLINGS`. Filter public `LEDGER` facts to subjects who are (a) present or remote in the current scene (plus active/remote encounter NPCs, the current scene's location subject, and the player subject), (b) speakers in the reply, or (c) matched by name, alias, surname/token, or 1-edit fuzzy token in the current turn (reply + player input) or the previous turn. Always keep all `(hidden)` facts appearing in `DOES NOT KNOW` (and all `DOES NOT KNOW` entries), so indirect leaks about absent characters without naming them are still caught.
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
- Letting short stopwords, bare titles (`lord`, `lady`, `captain`, `master`, etc.), or parenthetical label disambiguators (`Oswin (Tamsin's uncle)`) pull unrelated absent subjects into `LEDGER`.
- Calling `SqliteStore.listEncounterNpcs` with `limit > 50` or breaking minimal test stores (`syntheticStore` in `tests/scribe.test.mjs`) that implement `listAllEncounterNpcs` instead of `listEncounterNpcs`.

---

## Component Design

### 1. Optional `maxReasoningHeadroom` Ceiling (`src/openrouter/OpenRouterClient.mjs` & `src/openrouter/FormatRepair.mjs`)

1. **`OpenRouterClient.#prepareRequest(requestOptions, isStream)` & `complete()`:**
   - Accept optional `maxReasoningHeadroom = null` on `requestOptions`.
   - Validate: if `maxReasoningHeadroom !== null && maxReasoningHeadroom !== undefined`, require `typeof maxReasoningHeadroom === 'number' && Number.isSafeInteger(maxReasoningHeadroom) && maxReasoningHeadroom >= 0`; otherwise throw `RangeError(clientSettings.MaxReasoningHeadroomError)`.
   - When computing `effectiveMaxTokens`:
     ```js
     const rawHeadroom = clientSettings.ReasoningMaxTokensHeadroom[normalizedReasoning];
     const appliedHeadroom = maxReasoningHeadroom === null || maxReasoningHeadroom === undefined
       ? rawHeadroom
       : Math.min(rawHeadroom, maxReasoningHeadroom);
     effectiveMaxTokens += appliedHeadroom;
     ```
   - `OpenRouterClient.#completeInternal()` spreads `requestOptions`, so `maxReasoningHeadroom` is automatically preserved across Branch 1 (`none -> minimal` mandatory-reasoning fallback) and naturally skipped on Branch 2 (`minimal -> none` exhaustion retry because `normalizedReasoning === ReasoningEffort.None`).
   - All existing callers omit `maxReasoningHeadroom`, preserving exact existing behavior.

2. **`FormatRepair.run(options)`:**
   - Accept optional `maxReasoningHeadroom = null`.
   - Validate identically (`typeof maxReasoningHeadroom === 'number' && Number.isSafeInteger(maxReasoningHeadroom) && maxReasoningHeadroom >= 0`, else throw `RangeError(messages.InvalidMaxReasoningHeadroom)`) and forward `maxReasoningHeadroom` to `client.complete(...)`.

---

### 2. Scoped `LEDGER` Subject Resolution (`src/scribe/PedantService.mjs`)

Add a private helper `this.#collectRelevantSubjectIds({ state, message, messages, campaign, allCharacters, charactersById, speakers, player, activeEncounterNpcs })` returning a `Set<string>` of canonical surviving subject IDs (`ScribeKnowledge.survivor(state, id)`):

1. **Stored message backfill when `beats !== null`:**
   - When `beats !== null` and `ScribeIntakeAdapter.fromTurns([turnWithBeats], ...)` builds `message`, look up `storedMessage = messages.find((item) => item.id === turnWithBeats.id) ?? null`.
   - If `turnWithBeats.sceneNumber === undefined || turnWithBeats.sceneNumber === null`, preserve `storedMessage?.sceneNumber` on `message`; if `turnWithBeats.sceneStateAfter === undefined || turnWithBeats.sceneStateAfter === null`, preserve `storedMessage?.sceneStateAfter ?? null` on `message`.

2. **Always-included grounded subjects:**
   - **Player subject:** resolve `campaign?.playerCharacterId` via `charactersById`, falling back to `allCharacters.find((character) => character.isPlayer) ?? null` (for legacy/seeded campaigns where `campaign.playerCharacterId === null`). Resolve its `scribeSubjectId` (via `ScribeKnowledge.survivor`) and/or `this.#findSubject(state, playerCharacter?.name ?? player)`.
   - **Speakers in `message`:** every `speakerEntry.subject.id` already resolved in `speakers` (via `ScribeKnowledge.survivor`).
   - **Present and remote scene subjects:** read `sceneState = message.sceneStateAfter ?? campaign?.sceneState ?? null`.
     - Resolve cast IDs from `[...(sceneState?.presentIds ?? []), ...(sceneState?.remoteIds ?? [])]` against `charactersById` -> resolve each character's `scribeSubjectId` (or `this.#findSubject(state, character.name)`).
     - Resolve walk-on handles/names from `sceneState?.activeWalkOns ?? []` via `this.#findSubject(state, entry)` and against `activeEncounterNpcs` (`npc.handle === entry` -> `this.#findSubject(state, npc.name)`).
     - Query encounter NPCs via `typeof this.#store.listAllEncounterNpcs === 'function' ? this.#store.listAllEncounterNpcs(campaignId) : []`, filtering to `npc.presence === EncounterNpcPresence.Active || npc.presence === EncounterNpcPresence.Remote`, and resolve each active/remote NPC's `npc.name` via `this.#findSubject(state, npc.name)`.
     - **Current scene location:** include `sceneState?.location ?? ''` in the mention scan text so matching place subject(s) are included automatically.

3. **Mention-matched subjects across current turn + previous turn:**
   - **Scan window (`MentionWindowPrecedingMessages: 3`):** Collect `[...messages.filter((item) => item.position < message.position).slice(-3), message]`.
     - Because user inputs and assistant replies are separate messages (e.g., `#24` user, `#25` assistant, `#26` user, `#27` assistant), `message` plus the 3 immediately preceding messages always covers the current turn (player input + reply) and the entire previous turn (previous player input + previous reply), as well as standalone `Go on...` / forced-encounter turns.
   - **Symmetric tokenization via `ScribeText.words`:**
     - Tokenize every block's `text` and `speaker` in the scan window plus `sceneState?.location ?? ''` using `ScribeText.words(...)` (`ScribeText.words("Dorn's")` yields `["dorn", "s"]` and `ScribeText.words("James'")` yields `["james"]` symmetrically for both scan text and candidate phrases).
     - Build `scanWordsJoined = scanWords.join(' ')` and `scanTokenSet = new Set(scanWords)`.
   - **Per-subject candidate extraction (for each active subject with `mergedInto === null`):**
     - **Candidate phrases:** `[subject.label, ScribeLogCore.name(subject.label), subject.name, ...(subject.aka ?? [])]`, each normalized with `ScribeText.words(raw).join(' ')` (deduplicated, length >= `Settings.MentionMinPhraseLength` = `2`).
     - **Candidate single tokens:** extracted ONLY from `[ScribeLogCore.name(subject.label), subject.name, ...(subject.aka ?? [])]` (stripping parenthetical disambiguators like `Oswin (Tamsin's uncle)` so `"Tamsin"` or `"uncle"` never pulls Oswin into `LEDGER`), keeping tokens with `token.length >= Settings.MentionMinTokenLength` (`4`) that are NOT in `Settings.MentionStopTokens` (frozen `Set` of generic titles/articles/prepositions: `lord`, `lady`, `captain`, `master`, `mistress`, `high`, `archmage`, `marshal`, `warden`, `knight`, `princess`, `prince`, `king`, `queen`, `duke`, `duchess`, `baron`, `sir`, `dame`, `elder`, `steward`, `factor`, `house`, `order`, `guild`, `clan`, `from`, `with`, `that`, `this`, `into`, `over`, `under`, `near`, `back`, `here`, `there`).
     - Match a subject if ANY of the following holds:
       1. **Exact phrase match:** any candidate phrase appears as a contiguous word sequence in `scanWordsJoined` via `PedantService.#containsWordSequence(scanWordsJoined, phrase)`. Handles short 2–3 letter names (`"Ed"`, `"Lia"`) and multi-word places (`"The Broken Ward"`, `"Queen's Guard"`).
       2. **Exact distinctive token match:** any candidate single token is in `scanTokenSet` (e.g., `"dorn"` from `"Lord-Marshal Garrick Dorn"` or `"valecrest"` from `"Seraphina Valecrest"`).
       3. **1-edit fuzzy token match:** any candidate single token (length >= `Settings.FuzzyMentionMinLength` = `4`) has `ScribeText.distance(scanToken, candidateToken) === 1` against any `scanToken` in `scanTokenSet` with `scanToken.length >= Settings.FuzzyMentionMinLength` and `Math.abs(scanToken.length - candidateToken.length) <= 1` (e.g., `"dorne"` -> `"dorn"`, `"alaric"` -> `"alric"`, `"serafina"` -> `"seraphina"`).

4. **Applying the filter to `LEDGER`:**
   - `scopedPublicFacts = publicFacts.filter((fact) => relevantSubjectIds.has(fact.subject) || (fact.target !== null && relevantSubjectIds.has(fact.target)))`.
   - `unknownPairs`: unchanged (every `speakerEntry` against every `activeFact` via `ScribeKnowledge.knows`).
   - `unknownFactSet = new Set(unknownPairs.map((pair) => pair.fact))`.
   - `ledgerFacts = activeFacts.filter((fact) => scopedPublicFactsSet.has(fact) || unknownFactSet.has(fact))`.
   - `rosterLines`: unchanged (all active non-merged subjects).

---

### 3. Budget-Capped, Scene-Bounded `RECENT MESSAGES` (`src/scribe/PedantService.mjs`)

1. **Updated settings in `PedantService.Settings`:**
   - `MaxRecentMessages: 20` (replaces `10`).
   - `MinRecentMessages: 2` (floor — always keeps up to the 2 most recent non-unread messages if they fit the model context budget).
   - `RecentMessagesMaxChars: 8000` (applies unconditionally whether `attemptBudget.limitTokens` is known or `null`).
   - Remove `FallbackRecentChars` (superseded by unconditional `RecentMessagesMaxChars`); keep `FallbackSinceChars: 20000` unchanged for `SINCE THE BOOK WAS LAST READ`.

2. **Selection algorithm inside `fitPromptForAttempt`:**
   - Build `candidateRecentMessages`:
     ```js
     const candidateRecentMessages = messages
       .filter((item) => item.position < message.position && !seenEarlierIds.has(item.id))
       .slice(-PedantService.Settings.MaxRecentMessages);
     ```
   - `currentSceneNumber = Number.isInteger(message.sceneNumber) ? message.sceneNumber : null`.
   - Walk backward from `recentIndex = candidateRecentMessages.length - 1` down to `0`:
     - `const candidateMessage = candidateRecentMessages[recentIndex];`
     - `const candidateRecent = [candidateMessage, ...selectedRecent];`
     - `const withinFloor = selectedRecent.length < settings.MinRecentMessages;`
     - `const transcriptChars = ScribeIntakeAdapter.transcript(candidateRecent).length;`
     - If `!withinFloor`:
       - If `currentSceneNumber !== null && Number.isInteger(candidateMessage.sceneNumber) && candidateMessage.sceneNumber !== currentSceneNumber`, `break;` (scene boundary reached).
       - If `transcriptChars > settings.RecentMessagesMaxChars`, `break;` (`8,000`-char budget reached).
     - Context-window safety check:
       - When `attemptBudget.limitTokens !== null`: require `attemptBudget.fits(systemTokens, buildUserPrompt(candidateRecent, selectedSince))`; if false, `break;`.
       - When `attemptBudget.limitTokens === null`: allow `selectedRecent.length === 0` unconditionally (newest single message always fits unknown context), and for `selectedRecent.length >= 1` require `transcriptChars <= settings.RecentMessagesMaxChars`; if false, `break;`.
     - Accept `selectedRecent = candidateRecent`.
   - **Invariant:** Messages already in `SINCE THE BOOK WAS LAST READ` (`earlierUnread`) are excluded from `candidateRecentMessages` via `!seenEarlierIds.has(item.id)` and never duplicated.

---

### 4. Dedicated Pedant `maxTokens` Cap & Conditional `<check>` Scratchpad (`src/scribe/PedantService.mjs`)

1. **Settings & Prompt helper in `PedantService`:**
   - `MaxOutputTokens: 1500`
   - `MaxReasoningHeadroom: 1500`
   - Keep `PedantService.Prompt` intact as the base prompt for reasoning-enabled attempts.
   - Add `PedantService.PromptWithScratchpad`: identical to `PedantService.Prompt` except the format sentence replaces `'Answer with these three blocks, each starting with its === line. Leave a block out if it has nothing. Write nothing else.'` with:
     `'First write a <check>...</check> block (at most 5 short lines) verifying each candidate against the LEDGER and REPLY—discarding anything that is not a true factual impossibility, leak, or misspelling. Then answer with these three blocks, each starting with its === line (or (none) if nothing remains). Leave an empty block out. Write nothing else outside <check> and the === blocks.'`
   - Add static `PedantService.buildSystemPrompt({ nonExplicit = false, includeScratchpad = false } = {})`:
     - Picks `includeScratchpad ? PedantService.PromptWithScratchpad : PedantService.Prompt`, then applies `ContentGuidance.withLogicRetry(basePrompt, nonExplicit)`.

2. **Output token budget and ceiling:**
   - `pedantMaxTokens = Math.min(replyReserve, settings.MaxOutputTokens)` (clamps `8000 -> 1500`, preserves low reserves like `500 -> 500`).
   - `effectiveAttemptReserve(attemptSampling)`:
     - When `attemptSampling.reasoning` is a non-null effort in `OpenRouterClient.Settings.ReasoningMaxTokensHeadroom` (and not `ReasoningEffort.None`), returns `pedantMaxTokens + Math.min(OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[attemptSampling.reasoning], settings.MaxReasoningHeadroom)`.
     - Otherwise returns `pedantMaxTokens`.
   - Pass `replyReserve: effectiveAttemptReserve(attemptSampling)` into `RequestBudget.create(...)` inside `fitPromptForAttempt`.
   - Pass `maxTokens: pedantMaxTokens` and `maxReasoningHeadroom: settings.MaxReasoningHeadroom` into BOTH `this.#client.complete(...)` (inside `RefusalRouter.run`) AND `FormatRepair.run(...)`.
   - Note on `OpenRouterClient` mandatory-reasoning internal fallback (`none -> minimal`): `maxReasoningHeadroom` is forwarded by `OpenRouterClient.#completeInternal`, so `max_tokens` is still capped at `3,000` (`1500 + 1500`).

3. **Parser handling of `<check>...</check>` (`PedantService.parseReply(text)`):**
   - Add `CheckBlockPattern: /<check\b[^>]*>[\s\S]*?<\/check>/giu` to `PedantService.#Parse`.
   - Strip closed scratchpad blocks without stateful `.test()` `lastIndex` bugs:
     ```js
     const strippedText = text.replace(parse.CheckBlockPattern, parse.EmptyText);
     const hadScratchpad = strippedText !== text;
     ```
   - Parse `strippedText` line-by-line with the existing block parser.
   - **Unclosed `<check>` guard:** An unclosed `<check>` tag is not matched by `CheckBlockPattern`, so its lines remain as unrecognized content (`hasValidBlock === false`, `isExplicitNone === false`, `unrecognizedContentLines > 0`), triggering `FormatRepair`.
   - **Scratchpad-only guard:** If `hadScratchpad && strippedText.trim().length === 0`, set `isExplicitNone = false` and `unrecognizedContentLines = Math.max(unrecognizedContentLines, parse.One)` so a reply containing only `<check>...</check>` without `(none)` or `===` blocks triggers `FormatRepair` instead of silently returning zero findings.
   - Otherwise preserve existing `isExplicitNone`: `(!hadScratchpad && text.trim().length === 0) || (!hasValidBlock && !sawIgnoredBlock && explicitNoneLines > 0 && unrecognizedContentLines === 0)`.
   - Keep `PedantService.Settings.RepairLines` strict (no scratchpad requested on repair) so format repair always emits clean pipe-delimited blocks or `(none)`.

---

## Verification & Break-It Tests

1. **`tests/openrouter.test.mjs`**:
   - `OpenRouterClient.complete()` with `maxTokens: 1500`, `maxReasoningHeadroom: 1500`: sends `max_tokens: 3000` for `minimal` and `high`, `1500` for `none`.
   - `maxReasoningHeadroom: 0` suppresses headroom (`max_tokens: 1500` even for `minimal`).
   - Invalid `maxReasoningHeadroom` (`-1`, `1.5`, `'1500'`) throws `RangeError`.
   - Omitting `maxReasoningHeadroom` preserves existing `+2500/+4000/+8000/+12000` headroom.
   - Mandatory-reasoning fallback (`none -> minimal`) preserves `maxReasoningHeadroom: 1500` (`max_tokens: 3000`); exhaustion retry (`minimal -> none`) sends `max_tokens: 1500`.

2. **`tests/format-repair.test.mjs`**:
   - `FormatRepair.run()` forwards `maxReasoningHeadroom` to `client.complete(...)` and throws `RangeError` on invalid values (`-1`, `1.5`, `'1500'`).

3. **`tests/scribe.test.mjs`**:
   - **New break-it tests for Fork 1 (Scoped `LEDGER`):**
     - Absent, unmentioned character (Dorn) has public facts excluded from `LEDGER` while staying in `SUBJECT ROSTER` (`"Dorne"` misspelling still caught).
     - Mentioning `"Dorn"` or `"Dorne"` (1-edit fuzzy) in the reply, its player input, OR the previous turn pulls Dorn's public facts into `LEDGER`.
     - Present/remote cast (`presentIds`/`remoteIds`), active/remote encounter NPCs (`listAllEncounterNpcs`), current scene location, player (including when `campaign.playerCharacterId === null`), and speakers always have their public facts included.
     - Generic stopword/title (`"Lord"`, `"Captain"`) and parenthetical disambiguator (`Oswin (Tamsin's uncle)` when `"Tamsin"` is mentioned) do NOT pull unrelated absent subjects into `LEDGER`.
     - `(hidden)` facts in `DOES NOT KNOW` for an absent, unmentioned character STILL appear in `LEDGER` and `DOES NOT KNOW`, and an indirect leak is still caught.
     - Partial `turnWithBeats` with `beats !== null` backfills `sceneNumber` and `sceneStateAfter` from stored `messages`.
   - **New break-it tests for Fork 2 (`RECENT MESSAGES` budget & scene boundary):**
     - 18 short turns (< `8,000` chars, same scene) are all included (up to `MaxRecentMessages: 20`).
     - Dense turns (> `8,000` chars across 4 turns) stop at the `8,000`-char cap while preserving `MinRecentMessages: 2`.
     - Scene boundary (`sceneNumber` changes from `1` to `2`) drops older Scene-1 messages beyond the `MinRecentMessages: 2` floor while keeping at least the newest 2 non-unread messages (and leaving `SINCE THE BOOK WAS LAST READ` untouched).
   - **New break-it tests for Fork 3 (`maxTokens` cap & `<check>` scratchpad):**
     - `replyReserve: 8000` + `reasoning: none` -> `max_tokens: 1500` + `PromptWithScratchpad`; `replyReserve: 500` + `reasoning: none` -> `max_tokens: 500`.
     - `replyReserve: 8000` + `reasoning: minimal` -> `max_tokens: 3000` + `Prompt` (no `<check>`).
     - Pedant `FormatRepair` retry forwards `maxTokens: 1500` and `maxReasoningHeadroom: 1500`.
     - `PedantService.parseReply`: strips `<check>...</check>` before `=== CONTRADICTIONS` and before `(none)`; rejects scratchpad-only `<check>...</check>` (`isExplicitNone === false`, `unrecognizedContentLines >= 1`) and unclosed `<check>` (`isExplicitNone === false`, `hasValidBlock === false`), triggering `FormatRepair`.
   - **Existing `tests/scribe.test.mjs` updates required by the new contract:**
     - `ExpectedPedantSettings` (`lines 6582-6627`, `8146`): update for `MaxRecentMessages: 20`, `MinRecentMessages: 2`, `RecentMessagesMaxChars: 8000`, `MaxOutputTokens: 1500`, `MaxReasoningHeadroom: 1500`, mention constants, and removed `FallbackRecentChars`.
     - `lines 7682, 7697, 7710-7749, 7775`: update expected system prompt (`PedantService.buildSystemPrompt({ includeScratchpad: true })`) and Pedant reserve (`1500` instead of `BudgetSuite.ReplyReserve = 2222`).
     - `lines 7794, 7941-7969`: compute `contextLength` against Pedant's `1500` reserve so the mandatory-overflow `> 50 input budget` assertion tests the real Pedant budget.
     - `lines 7853-7860, 7873-7882, 7927-7939`: align `BudgetSuite.MaxRecent` (`20`), `requestFits` system prompt/reserve, and the huge-turn / 12-message recent assertions with the `MinRecentMessages: 2` floor and `8,000`-char / `20`-turn budget.
     - `lines 11478-11517` (`SCRIBE_TASK1_HYGIENE_SUITE`): `HighReserve` (`8000`) expects Pedant `1500`, `LowReserve` (`500`) expects `500`.
