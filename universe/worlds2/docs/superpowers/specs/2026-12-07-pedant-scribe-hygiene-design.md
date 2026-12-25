# Pedant & Scribe Hygiene Design Spec

Date: 2026-12-07
Scope: `universe/worlds`
Ledger: `docs/RP-TUNING-LEDGER.md` (Items #8 and #13; Brainstorm Decisions P1–P4; scheduled ahead of Wave 3)
References: `docs/PROMPTS-TO-CHECK.md`

## Goals

Live playtesting (*The Unchained Princess* Ensemble + *Hero Gone* screenshots) exposed severe false-positive noise from `PedantService` and upstream transient bloat from `ScribeAnalyzer`:

1. **Unverified `CONTRADICTIONS` in `PedantService` (`src/scribe/PedantService.mjs:422-450`):**
   - Unlike `LEAKS` (`:483-508`), `CONTRADICTIONS` performs zero verification on `claim.said`.
   - `hermes-4-405b` filed ~22 `Quote === Book` echoes in one session, copied prompt placeholder text (`"the words of the reply that say otherwise"`), and fabricated synthetic `"X" vs "Y"` comparisons on passing `condition` facts (e.g., Book: `"raw band at her wrist"` vs Quote: `"\"raw band at her wrist\" vs \"freed wrist turns over once, slow, as if testing whether the air would hold it\""`).
2. **Unverified `MISSPELLINGS` in `PedantService` (`src/scribe/PedantService.mjs:531-555`):**
   - `MISSPELLINGS` performs zero verification on `row.written` or target plausibility.
   - Models filed player-turn typos (`"ahint"`) absent from the assistant reply, known subject aliases (`"Collette-chan"`) as misspellings of another character (`Lize`), and unrelated typos attributed to the speaker instead of the misspelled subject (`"Collete" -> Lize`).
3. **Scribe transient-event bloat (`src/scribe/ScribeAnalyzer.mjs:155-177`):**
   - `ScribeAnalyzer.Settings.PromptLines` lists `"a mood"` and `"flushed cheeks, hair in disarray (passing: condition)"` as `condition` examples and provides only one weak `trait` counter-example, causing `hermes-4-405b` to file one-off dialogue lines, haggling/offers, single-turn reactions, and fleeting visual descriptions (`"raw band at her wrist"`) as permanent `trait:` or noisy `condition:` facts.
4. **No bulk dismissal for existing finding backlogs (`public/components/InspectorDrawer.mjs:2361-2510`):**
   - Campaigns already carrying dozens of false open findings must currently dismiss them one click at a time.

---

## Locked Brainstorm Decisions (2026-12-07)

- **P1 (Contradiction categories):** Exclude `Passing` (`condition`) facts from Pedant `CONTRADICTIONS` checking (both ledger filtering and parser guard). Keep hidden `condition` facts eligible for `LEAKS`. Keep `Fixed`, `Moving`, and `List` facts eligible for `CONTRADICTIONS`.
- **P2 (Deterministic code guards in `PedantService`):**
  - `CONTRADICTIONS`: reject `Passing` (`condition`) facts; strip matching outer quotes from `claim.said`; require `claim.said` to appear verbatim or by normalized word sequence inside the assistant reply (`message.blocks`); reject `Quote === Book` echoes (identical normalized words or verbatim sub-phrase of `fact.text` / `ScribeCategory.displayValue(fact)`).
  - `MISSPELLINGS`: strip matching outer quotes from `row.written`; require `row.written` to appear as a whole word/phrase inside the assistant reply (`message.blocks`); reject if `row.written` matches any known surviving subject or character name/alias; require `row.written` to resemble at least one name/alias (or name token) of the intended subject via bounded Levenshtein distance.
- **P3 (Scribe bloat curb):** Tighten `ScribeAnalyzer.mjs` prompts (narrow `condition` to material multi-scene states, add concrete anti-bloat `trait` / `condition` wrong examples and rules) alongside tightening `PedantService.Prompt`; keep Scribe replay parsing untouched.
- **P4 (Bulk dismiss):** Add `POST /api/campaigns/:id/findings/dismiss-all` (CSRF-protected, Ensemble + idle-campaign guarded) and a **Dismiss all** button in the Inspector Findings tab backed by `ConfirmModal`.

---

## Component Design

### 1. `PedantService` Deterministic Guards & Prompt Tightening (`src/scribe/PedantService.mjs`)

#### Constants (`PedantService.Settings`)
Add frozen guard constants (no magic literals):
- `MisspellingMinLength: 3` (minimum normalized length for bounded Levenshtein matching, preventing 1–2 letter common words from matching short names)
- `MisspellingMaxDistanceCap: 3`
- `MisspellingDistanceRatio: 0.4`
- `OuterQuotePairs: Object.freeze([['"', '"'], ["'", "'"], ['\u201c', '\u201d'], ['\u2018', '\u2019']])`
- `EmptyText: ''`, `Space: ' '`, `Zero: 0`, `One: 1`

#### Static Helper Methods on `PedantService`
1. `static #isPassingFact(fact)`:
   - Calls `ScribeCategory.parse(fact.category)` and returns `parsed !== null && parsed.kind === ScribeCategory.Kind.Passing`.
2. `static #stripOuterQuotes(text)`:
   - Trims whitespace and iteratively removes one matching pair `[open, close]` from `OuterQuotePairs` while `text.length >= 2`, `text.startsWith(open)`, `text.endsWith(close)`, and the inner slice `text.slice(1, -1)` does NOT contain `close` (prevents corrupting separate spans like `'"chestnut" and "raven"'` into unbalanced quotes), trimming after each unwrap; returns the unwrapped trimmed string.
3. `static #appearsInReply(message, text, { wordsOnly = false } = {})`:
   - Returns `false` if `text.length === 0`.
   - Computes `targetWords = ScribeText.words(text).join(Space)`.
   - Checks every block in `message.blocks` (`message` is strictly the assistant turn being checked, so both `Narrator` and `Character` blocks belong to the assistant reply and user turns are never scanned):
     - If `!wordsOnly && block.text.includes(text)`, returns `true`.
     - Computes `blockWords = ScribeText.words(block.text).join(Space)`; if `targetWords.length > 0 && (` ${blockWords} `).includes(` ${targetWords} `)`, returns `true`.
   - Returns `false` otherwise.
4. `static #isBookEcho(quoteText, fact)`:
   - Computes `quoteWords = ScribeText.words(quoteText).join(Space)`.
   - If `quoteWords.length === 0`, returns `true` (punctuation-only quote is never a valid contradiction).
   - Evaluates `[fact.text, CharacterCard.requestValue(fact.text), ScribeCategory.displayValue(fact)]`:
     - For each non-empty string `bookCandidate`:
       - If `ScribeCategory.same(quoteText, bookCandidate)`, returns `true`.
       - Computes `bookWords = ScribeText.words(bookCandidate).join(Space)`.
       - If `bookWords.length > 0 && (` ${bookWords} `).includes(` ${quoteWords} `)`, returns `true` (rejects quotes that merely echo a verbatim sub-phrase of the book fact itself without opposing wording).
   - Returns `false`.
5. `static #collectKnownNames(state, allCharacters)`:
   - Returns a `Set<string>` of non-empty `ScribeText.normaliseName(...)` values gathered from:
     - Every surviving subject (`subject.mergedInto === null`) in `state.subjects`: `subject.label`, `subject.name`, and every entry in `subject.aka`.
     - Every character in `allCharacters`: `character.name` and every entry in `character.aliases ?? []`.
6. `static #isKnownNameOrPossessive(written, knownNames)`:
   - Computes `normWritten = ScribeText.normaliseName(written)`.
   - Returns `true` if `knownNames.has(normWritten)`.
   - Strips trailing English possessive (`/'s$/u` -> base, or `/s'$/u` -> base keeping trailing `s`) and returns `true` if `knownNames.has(possessiveBase)` (prevents `"Mara's"`, `"Collette's"`, `"James'"` from passing as misspellings).
7. `static #resemblesSubjectName(written, subject)`:
   - Reuses existing `ScribeText.distance(left, right)` (`src/scribe/ScribeText.mjs:166-185`; no duplicate Levenshtein implementation).
   - Computes `normWritten = ScribeText.normaliseName(written)`.
   - If `normWritten.length < settings.MisspellingMinLength`, returns `false`.
   - Builds candidate targets:
     - Adds full normalized `subject.label` as a whole-string candidate ONLY (never split on spaces, so parenthetical disambiguators like `"Oswin (Tamsin's uncle)"` never leak `"tamsin's"` or `"uncle"` as target tokens).
     - For each raw name in `[subject.name, ...(subject.aka ?? [])]`, computes `normName = ScribeText.normaliseName(rawName)` and adds `normName`; if `normWritten` contains no spaces or hyphens (single token), also splits `normName` on `/[\s-]+/u` and adds each token (so `"Stormcown"` matches `"stormcrown"` inside `"Frost Stormcrown"` and `"Luk"` matches `"luc"` inside `"Jean-Luc"`).
   - For each unique candidate `target`:
     - Skip if `target.length < settings.MisspellingMinLength`.
     - Compute `distance = ScribeText.distance(normWritten, target)`.
     - Compute `maxLength = Math.max(normWritten.length, target.length)`.
     - Compute `maxAllowed = Math.max(settings.One, Math.min(settings.MisspellingMaxDistanceCap, Math.floor(maxLength * settings.MisspellingDistanceRatio)))`.
     - If `distance > settings.Zero && distance <= maxAllowed`, returns `true`.
   - Returns `false`.

#### Ledger Filtering & Guard Application in `PedantService.checkTurn`
- **Ledger filtering (`PedantService.mjs:220-237`):**
  - `publicFacts = activeFacts.filter((fact) => !this.isRestricted(state, fact) && !PedantService.#isPassingFact(fact))`
  - `unknownPairs` stays unchanged (iterates all `activeFacts`, so hidden `condition` facts remain checkable for `LEAKS`).
  - `ledgerFacts = activeFacts.filter((fact) => publicFacts.includes(fact) || unknownPairs.some((pair) => pair.fact === fact))`
- **`CONTRADICTIONS` loop (`PedantService.mjs:422-450`):**
  - Keep existing validation (`fact !== undefined && fact.status === InForce && owner !== undefined && !this.isRestricted(state, fact)`).
  - Add:
    1. `if (PedantService.#isPassingFact(fact)) { continue; }` (defense-in-depth).
    2. `const cleanedSaid = PedantService.#stripOuterQuotes(claim.said);` -> `if (cleanedSaid.length === 0) { continue; }`
    3. `if (!PedantService.#appearsInReply(message, cleanedSaid)) { continue; }`
    4. `if (PedantService.#isBookEcho(cleanedSaid, fact)) { continue; }`
  - Pass `cleanedSaid` to `#findSpeakerCharacterIdForQuote(...)` and persist `quote: cleanedSaid`.
- **`MISSPELLINGS` loop (`PedantService.mjs:531-555`):**
  - Precompute `knownNames = PedantService.#collectKnownNames(state, allCharacters)` once before the loop.
  - Inside the loop, after resolving `subject`:
    1. `const cleanedWritten = PedantService.#stripOuterQuotes(row.written);` -> `if (cleanedWritten.length === 0) { continue; }`
    2. `if (PedantService.#isKnownNameOrPossessive(cleanedWritten, knownNames)) { continue; }`
    3. `if (!PedantService.#appearsInReply(message, cleanedWritten, { wordsOnly: true })) { continue; }`
    4. `if (!PedantService.#resemblesSubjectName(cleanedWritten, subject)) { continue; }`
  - Pass `cleanedWritten` to `#findSpeakerCharacterIdForQuote(...)`, `summary`, and `quote: cleanedWritten`.
- **`LEAKS` loop (`PedantService.mjs:452-529`):**
  - Keep `LEAKS` per-speaker attribution and quote-verification behavior completely unchanged.

#### `PedantService.Prompt` Tightening (`PedantService.mjs:19-40`)
- Rule 1:
  - Clarify that a contradiction must be a **mutually exclusive factual impossibility** in the REPLY about that fact's subject (e.g., different age, eye colour, hair colour, species, dead vs alive, or impossible location/object).
  - Explicitly require copying **ONLY exact contiguous words directly from the REPLY** for the contradicting claim: never write `"X" vs "Y"` comparisons, never copy placeholder text, never quote the player's message, and never echo the LEDGER text back as a quote.
  - Explicitly state: never report a `(hidden)` fact or a passing `condition` as contradicted.
- Rule 2:
  - Reinforce: echoing or restating the LEDGER fact, adding or omitting detail, using different phrasing, or showing normal scene progression (unshackling, standing up, moving, changing posture or mood) is NOT a contradiction.
- Rule 6:
  - Explicitly require `spelling used in the reply` to appear verbatim in the REPLY, NOT already appear as any subject name or alias in `SUBJECT ROSTER`, and map to the roster ID of the subject whose name was actually misspelled (never the speaker addressing them).

#### Bulk Dismiss Service Method (`PedantService.mjs`)
- Add `dismissAllOpenFindings(campaignId)`:
  - Validates `typeof campaignId === 'string' && campaignId.trim().length > 0` (`RangeError` otherwise).
  - Delegates to `this.#store.dismissAllOpenFindings(campaignId.trim())` and returns `Readonly<{dismissed: number}>`.

---

### 2. `ScribeAnalyzer` Prompt Tightening (`src/scribe/ScribeAnalyzer.mjs`, P3)

Update `ScribeAnalyzer.Settings.PromptLines` (`:155-177`) and `NotesPromptLines` (`:225-227`):
- **`trait` definition (`:155`, `:225`):**
  `'  trait (a lasting personality habit, taste, fear or preference shown repeatedly or stated as how they always are — never a one-off reaction, single-turn action, offer, threat, haggling line, or quoted speech)'`
- **`condition` definition (`:156`, `:226`):**
  `'  condition (a material passing state that persists beyond the current exchange: wounds, injuries, illness, bindings or shackles, intoxication, or a notable current outfit — never fleeting expressions, blushes, moods, postures, or poetic surface marks)'`
- **Tighten fact-vs-condition decision line (`:160`):**
  `'Yes: it is a fact. No, it is a material passing state that lasts beyond this exchange: it is a condition. It is a fleeting detail, reaction, or something that happened: omit it from FACTS.'`
- **Replace/expand `Wrong, and why:` (`:168-173`):**
  - Remove `Mirelle | appearance | flushed cheeks, hair in disarray      (passing: condition)` (which previously trained models to file fleeting expressions as `condition`).
  - Use:
    - `'  Mirelle | condition | flushed cheeks, raw mark at her wrist       (fleeting surface detail: omit)'`
    - `'  Isolde | appearance | her cloak slips from one shoulder            (one moment: omit)'`
    - `'  Mirelle | trait | tells Halvard to turn down the post              (one reaction: not a trait)'`
    - `'  Mirelle | trait | quotes three hundred gold for the captive        (one-off dialogue or offer: omit)'`
    - `'  Halvard | relation to Kira | she slapped him                       (an event, not a standing relation)'`
- **Tighten Rule 2 (`:176`):**
  `'2. Facts are what stays true: what a storyteller must know to keep this person consistent next scene or next month. Never file quoted dialogue, single-turn actions, haggling, or fleeting visual beats as trait or condition. An event produces a fact only through what it leaves behind: a title, a belonging, a scar, a lasting wound, or a changed relation.'`
- Leave `ScribeAnswer` parsing and replay logic 100% untouched.

---

### 3. Bulk Dismiss Open Findings Across Store, HTTP, API & UI (P4)

#### `src/store/SqliteStore.mjs`
- Add `dismissAllOpenFindings(campaignId)`:
  - Validates `this.#validateNonEmptyString(campaignId, 'campaignId')`.
  - Runs inside `this.#runTransaction`:
    - `UPDATE findings SET status = ? WHERE campaign_id = ? AND status = ?` with `(FindingStatus.Dismissed, campaignId, FindingStatus.Open)`.
    - `const dismissed = Number(result.changes);`
    - If `dismissed > 0`, calls `this.#bumpChangeSeq()`.
    - Returns `Object.freeze({ dismissed })`.

#### `src/http/Router.mjs`
- Add route `POST /api/campaigns/:id/findings/dismiss-all` (matched at `segments.length === 5 && segments[3] === 'findings' && segments[4] === 'dismiss-all'`):
  - Rejects non-`POST` with `405` (`{ error: 'Method not allowed.' }`).
  - Inherits Router's global CSRF enforcement for mutating requests.
  - Calls `this.#requireEnsembleCampaign(campaignId)` (404 unknown / 400 Solo).
  - Parses body via `const body = await Security.readJsonBody(request, { allowEmpty: true });` and validates `this.#assertAllowedKeys(body, [], 'dismissAllFindings');` (matching every other bodyless `POST` action route in `Router.mjs`, allowing empty bodies from `public/api.mjs` while returning `400`/`413` on malformed, oversized, or unexpected-key payloads).
  - Calls `this.#requireIdleCampaign(campaignId)` (409 busy, matching `resolveFinding` at `:2234`).
  - Calls `const result = this.#pedantService.dismissAllOpenFindings(campaignId)` and sends `200` with `result` (`{ dismissed }`).

#### `public/api.mjs`
- Add `dismissAllFindings(campaignId, { signal = null } = {})`:
  - Sends `POST /api/campaigns/${encodeURIComponent(campaignId)}/findings/dismiss-all` with `{ signal }`.

#### `public/components/InspectorDrawer.mjs` & `public/app.mjs`
- In `InspectorDrawer.mjs`:
  - Keep constructor `this.#callbacks = callbacks` unchanged (do NOT mutate or require `onDismissAllFindings`, preserving compatibility with existing partial/frozen callback objects in `tests/ui.test.mjs`). Check `typeof this.#callbacks.onDismissAllFindings === 'function'` at render/click time (matching `onOpenChange`, `onTabChange`, `onSaveCampaignModels`).
  - In `setFindingsPage`: when `!append` (fresh reload, e.g., after dismissing all), prune `this.#findingsData.replacements` to keep only IDs still present in `this.#findingsData.items` so stale replacement inputs never linger.
  - In `case 'findings'` (`:2367-2376`):
    - Wrap the section heading `Open Findings (${this.#findingsData.total})` and a compact `Dismiss all` ghost button (`id="findings-dismiss-all-btn"`, rendered only when `this.#findingsData.total > 0 && typeof this.#callbacks.onDismissAllFindings === 'function'`, disabled when `this.#findingsData.resolvingId !== null`) inside a `.item-card-row` header so heading sits left and `Dismiss all` sits right (phone-first wrap via existing CSS).
    - Clicking `Dismiss all` guards `if (this.#findingsData.resolvingId !== null || this.#findingsData.total <= 0) { return; }` and invokes `this.#callbacks.onDismissAllFindings(this.#findingsData.total)`.
- In `public/app.mjs`:
  - Wire `onDismissAllFindings: (openTotal) => { ... }`:
    - Guards `campaignId = this.#activeCampaignId; if (campaignId === null) { return; }`.
    - Opens `this.#confirmModal.open(...)`:
      - `title: 'Dismiss all open findings?'`
      - `message: \`Dismiss all ${openTotal} open Pedant ${openTotal === 1 ? 'finding' : 'findings'} for this campaign? Dismissed findings are removed from the open list.\``
      - `confirmLabel: 'Dismiss All'`
      - `busyLabel: 'Dismissing...'`
      - `onConfirm: async () => { const loadSeq = this.#campaignLoadSeq; await this.#api.dismissAllFindings(campaignId); if (this.#activeCampaignId === campaignId && this.#campaignLoadSeq === loadSeq) { await this.#refreshFindings(campaignId, { loadSeq }); } }`
    - `ConfirmModal` provides the destructive confirmation dialog, immediate `'Dismissing...'` loading state, disabled buttons during flight, Escape/backdrop lock, and inline danger alert on API error (matching `onDeleteCharacter` at `app.mjs:597-613`).

---

## Existing Test Collisions & Required Updates

1. **`tests/scribe.test.mjs`:**
   - Verified existing Pedant contradiction/misspelling tests (`L995-996`, `L1186`, `L1729`) already use verbatim reply quotes (`'chestnut hair'`, `'loves tea'`, `'red'`) and a plausible reply misspelling (`'Mra'` -> `'Mara'`, distance 1 on length 4) and do NOT rely on `condition` contradictions — zero existing test regressions expected, though verify any test asserting literal substrings of `PedantService.Prompt` or `ScribeAnalyzer.StoryPrompt` (none found in grep; tests compare against `ScribeAnalyzer.StoryPrompt` / `PedantService.Prompt` constants directly).
   - Add dedicated breaking tests in `tests/scribe.test.mjs` for every new guard and prompt rule:
     - `Passing` (`condition`) fact excluded from `LEDGER:` when public and rejected by parser guard even if mocked in `CONTRADICTIONS`; hidden `condition` fact still included in `DOES NOT KNOW:` and detected in `LEAKS`.
     - Synthetic `"X" vs "Y"` contradiction quote (`"raw band at her wrist" vs "freed wrist turns over once..."`) rejected.
     - Prompt-example hallucination (`"the words of the reply that say otherwise"`) rejected.
     - Player-turn text not in assistant reply rejected for both `CONTRADICTIONS` and `MISSPELLINGS` (`"ahint"`).
     - `Quote === Book` exact echo and verbatim sub-phrase echo rejected (`"brown hair"` against `"dark brown hair"`), while genuine opposing quote (`"blonde hair"`, `"not brown hair"`) accepted.
     - Quoted `claim.said` (`"chestnut hair"`) unwrapped cleanly and accepted when present in reply.
     - Known subject/character name, alias, or possessive (`"Collette-chan"` -> `Lize`, `"Mirra"` -> `Mirra`, `"Mara's"` -> `Mara`) rejected in `MISSPELLINGS`.
     - Parenthetical label disambiguators (`"Oswin (Tamsin's uncle)"`) do not match `"Tamsins"` or `"uncle"` as misspellings of `Oswin`.
     - Short 2-letter token (`"Al"` / `"an"`) rejected by `MisspellingMinLength`, and wrong-target misspelling (`"Collete"` -> `Lize`) rejected by bounded `ScribeText.distance` check, while real typos (`"Collete"` -> `Collette`, `"Mira"` -> `Mirra`, `"Stormcown"` -> `Frost Stormcrown`, `"Luk"` -> `Jean-Luc`) accepted.
     - `ScribeAnalyzer.StoryPrompt` / `NotesPrompt` assert tightened `condition` / `trait` guidance and anti-bloat examples.
     - `PedantService.dismissAllOpenFindings` marks only `open` findings `dismissed`, leaves `ruled`/`told` findings untouched, and validates `campaignId`.
2. **`tests/store.test.mjs`:**
   - Test `SqliteStore.dismissAllOpenFindings(campaignId)`: updates only `open` findings in that campaign (never other campaigns, never `ruled`/`told`), returns `{ dismissed }`, bumps `local_change_seq` only when `dismissed > 0`.
3. **`tests/http.test.mjs`:**
   - Test `POST /api/campaigns/:id/findings/dismiss-all`: 200 `{ dismissed }`, 405 on GET, CSRF protection, 400/404 on Solo or unknown campaign, 409 when campaign is busy (`#requireIdleCampaign`).
4. **`tests/ui.test.mjs`:**
   - Test Inspector Findings tab: **Dismiss all** button hidden when `total === 0`, visible when `total > 0`, disabled while `resolvingId !== null`, opens `ConfirmModal` on click, `Cancel` makes no API call, `Dismiss All` shows `'Dismissing...'` loading state, calls `POST .../findings/dismiss-all`, refreshes findings to empty (`Open Findings (0)`), prunes `replacements`, and surfaces API error inside `ConfirmModal`.

---

## Verification Plan

1. Run targeted suites: `node --test tests/scribe.test.mjs tests/store.test.mjs tests/http.test.mjs tests/ui.test.mjs`.
2. Run full 12-suite regression sweep (`openrouter`, `store`, `solo-store`, `http`, `ui`, `engine`, `solo-engine`, `scribe`, `generator`, `rule-defaults`, `zeta-plot-import`, `catalog`).
3. Live check on *The Unchained Princess (Zeta)*: click **Dismiss all** in Findings to clear the existing junk backlog, play a turn, and verify `PedantService` produces zero `Quote === Book`, zero `"X vs Y"`, zero `condition`, and zero alias/player-typo false findings.
