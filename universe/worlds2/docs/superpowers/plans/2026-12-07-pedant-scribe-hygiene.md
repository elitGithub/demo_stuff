# Pedant & Scribe Hygiene Implementation Plan

Date: 2026-12-07
Spec: `docs/superpowers/specs/2026-12-07-pedant-scribe-hygiene-design.md`
Scope: `universe/worlds`

Execution rule: one task at a time, implementer -> adversarial reviewer -> orchestrator claim check -> operator commit before next task. Every implementer runs a mechanical `git diff` code-law audit across all touched `src/`, `public/`, and `tests/` files before reporting done (tag-only docblocks with `@param`/`@return`/`@throws`, no prose comments, braces always, no single-letter or `_` throwaway variables, no magic strings or inline mode/phase literals, reuse helpers, no single-caller private wrappers except clean logical helpers).

---

## Task 1: `PedantService` Deterministic Guards & Prompt Tightening

### Files
- Edit: `src/scribe/PedantService.mjs`
- Edit: `tests/scribe.test.mjs`

### Exact Changes
1. **`src/scribe/PedantService.mjs` (`Settings` constants):**
   - Add frozen constants to `PedantService.Settings`:
     - `MisspellingMinLength: 3`
     - `MisspellingMaxDistanceCap: 3`
     - `MisspellingDistanceRatio: 0.4`
     - `OuterQuotePairs: Object.freeze([Object.freeze(['"', '"']), Object.freeze(["'", "'"]), Object.freeze(['\u201c', '\u201d']), Object.freeze(['\u2018', '\u2019'])])`
     - `EmptyText: ''`
     - `Space: ' '`
     - `Zero: 0`
     - `One: 1`
     - `MinQuoteWrapLength: 2`
     - `PossessiveSuffixPattern: /'s$/u`
     - `TrailingPluralPossessivePattern: /s'$/u`
     - `TokenSplitPattern: /[\s-]+/u`
2. **`src/scribe/PedantService.mjs` (static helpers — reuse `ScribeText.distance`, `ScribeText.words`, `ScribeText.normaliseName`, `ScribeCategory.parse`, `ScribeCategory.same`, `ScribeCategory.displayValue`, `CharacterCard.requestValue`):**
   - `static #isPassingFact(fact)`:
     - `const parsed = ScribeCategory.parse(fact.category);`
     - Returns `parsed !== null && parsed.kind === ScribeCategory.Kind.Passing`.
   - `static #stripOuterQuotes(text)`:
     - Trims `text`. In a loop while `current.length >= settings.MinQuoteWrapLength`, checks each `[openQuote, closeQuote]` in `settings.OuterQuotePairs`: if `current.startsWith(openQuote) && current.endsWith(closeQuote)` AND the inner slice `current.slice(settings.One, -settings.One)` does NOT contain `closeQuote`, unwraps and trims; breaks when no pair matches. Returns `current`.
   - `static #appearsInReply(message, text, { wordsOnly = false } = {})`:
     - Returns `false` if `text.length === settings.Zero`.
     - Computes `targetWords = ScribeText.words(text).join(settings.Space)`.
     - Loops `for (const block of message.blocks)`:
       - If `!wordsOnly && block.text.includes(text)`, returns `true`.
       - Computes `blockWords = ScribeText.words(block.text).join(settings.Space)`.
       - If `targetWords.length > settings.Zero && `${settings.Space}${blockWords}${settings.Space}`.includes(`${settings.Space}${targetWords}${settings.Space}`)`, returns `true`.
     - Returns `false`.
   - `static #isBookEcho(quoteText, fact)`:
     - Computes `quoteWords = ScribeText.words(quoteText).join(settings.Space)`.
     - If `quoteWords.length === settings.Zero`, returns `true`.
     - Evaluates `[fact.text, CharacterCard.requestValue(fact.text), ScribeCategory.displayValue(fact)]`:
       - For each candidate string with `trimmed.length > settings.Zero`:
         - If `ScribeCategory.same(quoteText, candidate)`, returns `true`.
         - Computes `bookWords = ScribeText.words(candidate).join(settings.Space)`.
         - If `bookWords.length > settings.Zero && `${settings.Space}${bookWords}${settings.Space}`.includes(`${settings.Space}${quoteWords}${settings.Space}`)`, returns `true`.
     - Returns `false`.
   - `static #collectKnownNames(state, allCharacters)`:
     - Builds and returns a `Set` of non-empty `ScribeText.normaliseName(...)` strings from:
       - Every `subject` in `state.subjects` with `subject.mergedInto === null`: `subject.label`, `subject.name`, and every entry in `subject.aka`.
       - Every `character` in `allCharacters`: `character.name` and every entry in `character.aliases ?? []`.
   - `static #isKnownNameOrPossessive(written, knownNames)`:
     - Computes `normWritten = ScribeText.normaliseName(written)`.
     - If `knownNames.has(normWritten)`, returns `true`.
     - If `settings.PossessiveSuffixPattern.test(normWritten)` and `knownNames.has(normWritten.replace(settings.PossessiveSuffixPattern, settings.EmptyText))`, returns `true`.
     - If `settings.TrailingPluralPossessivePattern.test(normWritten)` and `knownNames.has(normWritten.slice(settings.Zero, -settings.One))`, returns `true`.
     - Returns `false`.
   - `static #resemblesSubjectName(written, subject)`:
     - Computes `normWritten = ScribeText.normaliseName(written)`.
     - If `normWritten.length < settings.MisspellingMinLength`, returns `false`.
     - Collects unique normalized targets into a `Set`:
       - Adds `ScribeText.normaliseName(subject.label)` as a full-string candidate ONLY (never split, preventing parenthetical disambiguators such as `"Oswin (Tamsin's uncle)"` from leaking `"tamsin's"` or `"uncle"`).
       - Computes `isSingleToken = !settings.TokenSplitPattern.test(normWritten)`.
       - For each raw name in `[subject.name, ...(subject.aka ?? [])]`:
         - Computes `normName = ScribeText.normaliseName(rawName)`; adds `normName` if non-empty.
         - If `isSingleToken`, splits `normName` on `settings.TokenSplitPattern` and adds each non-empty token.
     - For each `target` in candidate targets:
       - If `target.length < settings.MisspellingMinLength`, `continue`.
       - Computes `distance = ScribeText.distance(normWritten, target)`.
       - Computes `maxLength = Math.max(normWritten.length, target.length)`.
       - Computes `maxAllowed = Math.max(settings.One, Math.min(settings.MisspellingMaxDistanceCap, Math.floor(maxLength * settings.MisspellingDistanceRatio)))`.
       - If `distance > settings.Zero && distance <= maxAllowed`, returns `true`.
     - Returns `false`.
3. **`src/scribe/PedantService.mjs` (`checkTurn` ledger filter & parser loops):**
   - At `:220`: `const publicFacts = activeFacts.filter((fact) => !this.isRestricted(state, fact) && !PedantService.#isPassingFact(fact));`
   - Leave `unknownPairs` (`:226-233`) unchanged so hidden `condition` facts remain in `DOES NOT KNOW:` and `LEDGER:` for `LEAKS`.
   - In `parsedContradictions` loop (`:422-450`):
     - Reject if `PedantService.#isPassingFact(fact)`.
     - `const cleanedSaid = PedantService.#stripOuterQuotes(claim.said);` -> reject if `cleanedSaid.length === settings.Zero`.
     - Reject if `!PedantService.#appearsInReply(message, cleanedSaid)`.
     - Reject if `PedantService.#isBookEcho(cleanedSaid, fact)`.
     - Pass `cleanedSaid` to `#findSpeakerCharacterIdForQuote` and persist `quote: cleanedSaid`.
   - In `parsedMisspellings` loop (`:531-555`):
     - Precompute `const knownNames = PedantService.#collectKnownNames(state, allCharacters);` once before the loop.
     - `const cleanedWritten = PedantService.#stripOuterQuotes(row.written);` -> reject if `cleanedWritten.length === settings.Zero`.
     - Reject if `PedantService.#isKnownNameOrPossessive(cleanedWritten, knownNames)`.
     - Reject if `!PedantService.#appearsInReply(message, cleanedWritten, { wordsOnly: true })`.
     - Reject if `!PedantService.#resemblesSubjectName(cleanedWritten, subject)`.
     - Pass `cleanedWritten` to `#findSpeakerCharacterIdForQuote`, `summary`, and `quote: cleanedWritten`.
   - Keep `parsedLeaks` loop (`:452-529`) unchanged.
4. **`src/scribe/PedantService.mjs` (`PedantService.Prompt`, `:19-40`):**
   - Tighten Rules 1, 2, and 6:
     - Rule 1: `"1. A contradiction is a mutually exclusive factual impossibility in the REPLY, about the LEDGER fact's own subject, that cannot be true together with that fact: another age, species, number, colour, name, impossible place, or mutually exclusive description. Give the fact's id, its subject's label and its category exactly as the LEDGER shows them, and copy ONLY exact contiguous words directly from the REPLY that state the opposing value. Never write \"X\" vs \"Y\" comparisons, never copy placeholder text, never quote the player's message, and never echo the LEDGER text back as a quote. Never report a (hidden) fact or a passing condition as contradicted."`
     - Rule 2: `'2. Echoing or restating the LEDGER fact is not a contradiction. More detail about the same thing is not a contradiction. Less detail is not a contradiction. The same thing in other words is not a contradiction. Normal scene progression or something the story has plainly changed (unshackling, standing up, moving, changing posture or mood, a promotion, a wound), in the REPLY or in the messages since the book was last read, is not a contradiction.'`
     - Rule 6: `'6. Judge from context whether a name in the REPLY is a misspelling of a known subject. The written spelling must appear verbatim in the REPLY, must NOT already appear as any subject name or alias in SUBJECT ROSTER, and must map to the roster ID of the subject whose name was actually misspelled—never the speaker addressing them. Give the written name and intended roster ID, one pair per line.'`

### Task 1 Break-It Tests
- `tests/scribe.test.mjs`:
  - Add a dedicated `PedantService sanity guards` suite covering:
    1. Public `Passing` (`condition`, e.g., `"raw band at her wrist"`) excluded from `LEDGER:` prompt AND rejected by parser guard even when the model emits a contradiction line for its fact ID.
    2. Hidden `Passing` (`condition`) STILL included in `DOES NOT KNOW:` / `LEDGER:` and STILL caught as a `SecretLeak` when spoken by a character who does not know it.
    3. Synthetic `"X" vs "Y"` contradiction (`'"raw band at her wrist" vs "freed wrist turns over once, slow, as if testing whether the air would hold it"'`) rejected.
    4. Prompt placeholder hallucination (`'the words of the reply that say otherwise'`) rejected.
    5. Player-turn phrase absent from assistant reply rejected in both `CONTRADICTIONS` and `MISSPELLINGS` (`'ahint'`).
    6. `Quote === Book` exact echo (`'raven'`), `CharacterCard.requestValue` `'unknown'` echo against `'?'`, and verbatim sub-phrase echo (`'brown hair'` against `'dark brown hair'`) rejected; genuine opposing quotes (`'blonde hair'`, `'not brown hair'`, `'light brown hair'`) accepted.
    7. Quoted `claim.said` (`'"chestnut hair"'`) stripped cleanly to `'chestnut hair'` and accepted when in reply; unbalanced multi-span (`'"chestnut" and "raven"'`) not corrupted by outer quote stripping.
    8. Known subject/character name, alias, or possessive (`'Collette-chan'` -> `Lize`, `'Mirra'` -> `Mirra`, `"Mara's"` -> `Mara`, `"James'"` -> `James`) rejected in `MISSPELLINGS`.
    9. Parenthetical label disambiguator (`'Oswin (Tamsin\'s uncle)'`) rejects `'Tamsins'` and `'uncle'` as misspellings of `Oswin`, while accepting `'Ozwin'` -> `Oswin`.
    10. Short 2-letter tokens (`'Al'`, `'an'`) rejected; wrong-target typo (`'Collete'` -> `Lize`) rejected; genuine typos (`'Collete'` -> `Collette`, `'Mira'` -> `Mirra`, `'Stormcown'` -> `Frost Stormcrown`, `'Luk'` -> `Jean-Luc`) accepted.
    11. `PedantService.Prompt` assertions verifying Rules 1, 2, and 6 tightened wording.
- Run: `node --test tests/scribe.test.mjs`.

---

## Task 2: `ScribeAnalyzer` Anti-Bloat Prompt Tightening

### Files
- Edit: `src/scribe/ScribeAnalyzer.mjs`
- Edit: `tests/scribe.test.mjs`

### Exact Changes
1. **`src/scribe/ScribeAnalyzer.mjs` (`PromptLines`, `:155-177`):**
   - Update line 155 (`trait`):
     `'  trait (a lasting personality habit, taste, fear or preference shown repeatedly or stated as how they always are — never a one-off reaction, single-turn action, offer, threat, haggling line, or quoted speech)'`
   - Update line 156 (`condition`):
     `'  condition (a material passing state that persists beyond the current exchange: wounds, injuries, illness, bindings or shackles, intoxication, or a notable current outfit — never fleeting expressions, blushes, moods, postures, or poetic surface marks)'`
   - Update line 160 (fact-vs-condition decision rule):
     `'Yes: it is a fact. No, it is a material passing state that lasts beyond this exchange: it is a condition. It is a fleeting detail, reaction, or something that happened: omit it from FACTS.'`
   - Replace `Wrong, and why:` (`:168-173`) with:
     - `'Wrong, and why:'`
     - `'  Mirelle | condition | flushed cheeks, raw mark at her wrist       (fleeting surface detail: omit)'`
     - `'  Isolde | appearance | her cloak slips from one shoulder            (one moment: omit)'`
     - `'  Mirelle | trait | tells Halvard to turn down the post              (one reaction: not a trait)'`
     - `'  Mirelle | trait | quotes three hundred gold for the captive        (one-off dialogue or offer: omit)'`
     - `'  Halvard | relation to Kira | she slapped him                       (an event, not a standing relation)'`
   - Update Rule 2 (`:176`):
     `'2. Facts are what stays true: what a storyteller must know to keep this person consistent next scene or next month. Never file quoted dialogue, single-turn actions, haggling, or fleeting visual beats as trait or condition. An event produces a fact only through what it leaves behind: a title, a belonging, a scar, a lasting wound, or a changed relation.'`
2. **`src/scribe/ScribeAnalyzer.mjs` (`NotesPromptLines`, `:225-226`):**
   - Update line 225 (`trait`):
     `'  trait (a lasting personality habit, taste, fear or preference — never a one-off reaction, single-turn action, or quoted speech)'`
   - Update line 226 (`condition`):
     `'  condition (a material passing state that lasts beyond one exchange: wounds, illness, bindings, intoxication, or notable outfit — never fleeting expressions or moods)'`
3. Keep `ScribeAnswer` parsing and `ScribeReplay` untouched.

### Task 2 Break-It Tests
- `tests/scribe.test.mjs`:
  - Add prompt-hygiene assertions verifying `ScribeAnalyzer.StoryPrompt` and `ScribeAnalyzer.NotesPrompt`:
    - Do NOT contain `'flushed cheeks, hair in disarray      (passing: condition)'` or `'a mood)'`.
    - Include the narrowed `condition` definition, anti-bloat `trait` constraints, tightened line `:160` decision rule, updated `Wrong, and why:` examples (`raw mark at her wrist`, `quotes three hundred gold`), and updated Rule 2.
    - Existing `PromptLines` narrator-index check (`:8417-8425`) and all Scribe budget / replay tests still pass unchanged.
- Run: `node --test tests/scribe.test.mjs`.

---

## Task 3: Bulk Dismiss Open Findings (Store, Service, HTTP, API & Inspector UI)

### Files
- Edit: `src/store/SqliteStore.mjs`
- Edit: `src/scribe/PedantService.mjs`
- Edit: `src/http/Router.mjs`
- Edit: `public/api.mjs`
- Edit: `public/components/InspectorDrawer.mjs`
- Edit: `public/app.mjs`
- Edit: `docs/RP-TUNING-LEDGER.md`
- Edit: `tests/store.test.mjs`, `tests/scribe.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`

### Exact Changes
1. **`src/store/SqliteStore.mjs` (`dismissAllOpenFindings`):**
   - Add `dismissAllOpenFindings(campaignId)` directly after `resolveFinding` (`:3963`):
     - Validates `this.#validateNonEmptyString(campaignId, 'campaignId')`.
     - Runs inside `this.#runTransaction`:
       - `UPDATE findings SET status = ? WHERE campaign_id = ? AND status = ?` with `(FindingStatus.Dismissed, campaignId, FindingStatus.Open)`.
       - `const dismissed = Number(result.changes);`
       - If `dismissed > SqliteStore.Settings.NoRows`, calls `this.#bumpChangeSeq()`.
       - Returns `Object.freeze({ dismissed })`.
2. **`src/scribe/PedantService.mjs` (`dismissAllOpenFindings`):**
   - Add `dismissAllOpenFindings(campaignId)` directly after `resolveFinding` (`:820`):
     - Validates `typeof campaignId === 'string' && campaignId.trim().length > PedantService.Settings.Zero` (`RangeError('campaignId must be a non-empty string.')` otherwise).
     - Returns `this.#store.dismissAllOpenFindings(campaignId.trim())`.
3. **`src/http/Router.mjs` (`POST /api/campaigns/:id/findings/dismiss-all`):**
   - Add frozen route/key constants alongside existing findings routing constants (`DismissAllSegment: 'dismiss-all'`, `DismissAllOperation: 'dismissAllFindings'`, `NoAllowedKeys: Object.freeze([])`).
   - Match `segments.length === 5 && segments[3] === 'findings' && segments[4] === 'dismiss-all'` (right above the 6-segment `/resolve` route at `:2211`):
     - If `method !== 'POST'`, `this.#sendJson(response, 405, { error: 'Method not allowed.' }); return;`.
     - Call `this.#requireEnsembleCampaign(campaignId)`.
     - Call `const body = await Security.readJsonBody(request, { allowEmpty: true });` and `this.#assertAllowedKeys(body, [], 'dismissAllFindings');`.
     - Call `this.#requireIdleCampaign(campaignId)`.
     - Call `const result = this.#pedantService.dismissAllOpenFindings(campaignId);` and `this.#sendJson(response, 200, result);`.
4. **`public/api.mjs` (`dismissAllFindings`):**
   - Add directly after `resolveFinding` (`:1058`):
     - `async dismissAllFindings(campaignId, { signal = null } = {})` -> `return await this.#requestJson('POST', \`/api/campaigns/${encodeURIComponent(campaignId)}/findings/dismiss-all\`, { signal });`.
5. **`public/components/InspectorDrawer.mjs`:**
   - Do NOT mutate or validate `callbacks.onDismissAllFindings` in constructor (preserve compatibility with existing partial/frozen callback objects in `tests/ui.test.mjs`).
   - Add frozen Findings constants (`DismissAllButtonId: 'findings-dismiss-all-btn'`, `DismissAllLabel: 'Dismiss all'`).
   - In `setFindingsPage` (`:717-722`): when `!append`, prune `this.#findingsData.replacements` by keeping only keys whose `id` is present in `this.#findingsData.items`.
   - In `case 'findings'` (`:2367-2376`):
     - Create `openHeader = document.createElement('div')` with `className = 'item-card-row'`, append `openTitle` (`Open Findings (${this.#findingsData.total})`).
     - When `this.#findingsData.total > 0 && typeof this.#callbacks.onDismissAllFindings === 'function'`, append `this.#buildButton(DismissAllLabel, { id: DismissAllButtonId, variant: 'ghost', compact: true, disabled: this.#findingsData.resolvingId !== null, onClick: () => { if (this.#findingsData.resolvingId !== null || this.#findingsData.total <= 0) { return; } this.#callbacks.onDismissAllFindings(this.#findingsData.total); } })` to `openHeader`.
     - Append `openHeader` to `openSection`.
6. **`public/app.mjs`:**
   - Wire `onDismissAllFindings` next to `onResolveFinding` (`:716`):
     - Guard `const campaignId = this.#activeCampaignId; if (campaignId === null) { return; }`.
     - Open `this.#confirmModal.open(...)`:
       - `title: 'Dismiss all open findings?'`
       - `message: \`Dismiss all ${openTotal} open Pedant ${openTotal === 1 ? 'finding' : 'findings'} for this campaign? Dismissed findings are removed from the open list.\``
       - `confirmLabel: 'Dismiss All'`
       - `busyLabel: 'Dismissing...'`
       - `onConfirm: async () => { const loadSeq = this.#campaignLoadSeq; await this.#api.dismissAllFindings(campaignId); if (this.#activeCampaignId === campaignId && this.#campaignLoadSeq === loadSeq) { await this.#refreshFindings(campaignId, { loadSeq }); } }`
7. **`docs/RP-TUNING-LEDGER.md`:**
   - Mark Ledger #8 and #13 `Done (2026-12-07)` once verified.

### Task 3 Break-It Tests
- `tests/store.test.mjs`:
  - `SqliteStore.dismissAllOpenFindings`: dismisses only `open` findings in the target campaign (leaves `ruled`/`told` findings and other campaigns' `open` findings untouched), returns `{ dismissed: N }`, bumps `local_change_seq` when `N > 0`, does NOT bump `local_change_seq` when `N === 0`, throws `RangeError` on empty/non-string `campaignId`.
- `tests/scribe.test.mjs`:
  - `PedantService.dismissAllOpenFindings`: returns `{ dismissed }` and rejects invalid `campaignId` (`RangeError`).
- `tests/http.test.mjs`:
  - `POST /api/campaigns/:id/findings/dismiss-all`: 200 `{ dismissed: 2 }` with empty body and with `{}`; 200 `{ dismissed: 0 }` on second call; 405 on GET; 403 without CSRF token; 400 on unexpected body keys or malformed JSON; 400 on Solo campaign; 404 on unknown campaign; 409 when campaign is busy (`#requireIdleCampaign`).
- `tests/ui.test.mjs`:
  - `InspectorDrawer` Findings tab: `#findings-dismiss-all-btn` hidden when `total === 0` or when `onDismissAllFindings` callback omitted (frozen callbacks object safe), visible when `total > 0`, disabled while `resolvingId !== null`, `setFindingsPage(..., { append: false })` prunes stale `replacements`.
  - `WorldsApp` integration: clicking `#findings-dismiss-all-btn` opens `ConfirmModal` (`Dismiss all open findings?`), `Cancel` makes zero API calls, confirming shows `'Dismissing...'` loading state, calls `POST /api/campaigns/:id/findings/dismiss-all`, refreshes findings to `Open Findings (0)` with button hidden, surfaces API error inside `ConfirmModal` without closing on failure, and skips stale refresh if active campaign switched mid-flight (`loadSeq` guard).
- Full 12-suite verification sweep after Task 3:
  `node --test tests/openrouter.test.mjs tests/store.test.mjs tests/solo-store.test.mjs tests/http.test.mjs tests/ui.test.mjs tests/engine.test.mjs tests/solo-engine.test.mjs tests/scribe.test.mjs tests/generator.test.mjs tests/rule-defaults.test.mjs tests/zeta-plot-import.test.mjs tests/catalog.test.mjs`
