# Brain Summary Uncapped Parser & Single-Line Sentence Split — Design Spec

Date: 2026-12-17
Scope: `universe/worlds` (RP Tuning Ledger `#38`; drafted as `#36`, a number that went to Structured World State on 2026-12-18)
Status: Approved (operator 2026-12-19: build from the spec, no plan document); built 2026-12-19. See "Amendments (2026-12-19)" at the end.

## Summary

Addresses a false summary failure observed in *Finally Unsealed* (`6cc6fbfa-0a00-4060-9b7d-715a62a7c082`, Turn `#194`, `2026-12-17T15:24:22Z`, `local/worlds.log:408`, `local/reply-logs/finally-unsealed-6cc6fbfa.jsonl`):

- During scene-end bookkeeping on Turn `#194`, `BrainRoundService` ran `brain_summary` (`deepseek/deepseek-v4.1-flash-1017`) for four characters.
- Lysandra Mirelen, Morwen Halgrave, and Sylphira Redbrook returned 5 newline-separated lines of 168–377 characters each and succeeded.
- Taryn Greymark returned a valid 5-sentence `<summary>...</summary>` (1,190 characters), but emitted all 5 sentences as a single paragraph with no `\n` characters.
- `BrainSummaryRequest.read()` (`src/brain/BrainSummaryRequest.mjs:52-66`) splits only on `\r?\n` and filters every line through `CardEntryRules.findLineProblem(line, CardEntryRules.Settings.TextField, CardEntryRules.Settings.MaxTextLength)` (`500` characters, `src/store/CardEntryRules.mjs:23`).
- Because the single 1,190-character line exceeded 500 characters, `.filter()` dropped it, `read()` returned `[]`, and `BrainRoundService` (`src/brain/BrainRoundService.mjs:1101-1103`) emitted `"Taryn Greymark's older turns could not be summarised."` even though the reply was valid.
- Nothing downstream (`SqliteStore`, `BrainRoundRequest`, `BrainTab`) requires a 500-character per-line cap or a 5-line cap; output is already bounded at generation by `maxTokens` and dynamically token-budgeted in `BrainRoundService` (`packRoundForBudget`).

---

## Locked Operator Rulings (2026-12-17)

1. **Single-line sentence split via `Intl.Segmenter`:** When the trimmed `<summary>` body (or full trimmed text when `<summary>` is absent) contains no `\r?\n` line breaks, split it into sentences using Node's built-in `Intl.Segmenter('en', { granularity: 'sentence' })`. When it already contains `\r?\n`, preserve the model's line breaks via `\r?\n` splitting.
2. **No character cap and no line-count cap:** Remove the 500-character per-line cap and remove the `MaxLines: 5` truncation cap in `BrainSummaryRequest.read()`. Do not add a replacement character cap or line cap. Retain only the existing non-length line hygiene checks (well-formed UTF-16, visible characters, no control/line/paragraph separator characters, no `<` or `>`).
3. **Keep prompt guidance unchanged:** Leave `BrainSummaryRequest.Settings.instruction(name)` (`"in at most five lines of one sentence each"`) and `AnswerRule` (`Answer only with: <summary>one line per sentence</summary>`) intact as soft brevity guidance.

---

## Anti-Goals (A Build That Does Any of These Fails)

- Adding any character-length cap (per-line or total, e.g., 500 or 2,500) or line-count cap on parsed summaries.
- Weakening or changing `CardEntryRules.Settings.MaxTextLength` (`500`) or `MaxAboutLength` for lorebook card entries (`CardEntryRules.checkText`, `CardEntryRules.findAboutProblem`, `CardEntryRules.checkAbout`, `BrainRoundAnswer`, `CampaignGeneratorService`, `FlashbackSummarizer`).
- Changing `BrainSummaryRequest.buildMessages()` prompt wording, `BrainRoundService` token budgeting (`packRoundForBudget`), `SqliteStore` schema, `BrainRoundRequest`, or `BrainTab`.
- Adding an extra LLM retry / format-repair call for summaries.

---

## Contract Seam Matrix

| Layer | File(s) | Responsibility / Contract | Change in This Wave |
|---|---|---|---|
| Producer | `src/brain/BrainSummaryRequest.mjs` (`buildMessages`) | Sends soft `"at most five lines of one sentence each"` guidance; `BrainRoundService` bounds LLM output with `maxTokens = Math.min(replyReserve, 2500)`. | Unchanged. |
| Parser & Validation | `src/brain/BrainSummaryRequest.mjs` (`read`), `src/store/CardEntryRules.mjs` (`findLineProblem`) | Extracts `<summary>` body (or raw text), trims outer whitespace, splits on `\r?\n` when multiline or `Intl.Segmenter('en', { granularity: 'sentence' })` when single-line, drops blank lines, validates each line via `CardEntryRules.findLineProblem(line, CardEntryRules.Settings.TextField, null) === null` (well-formed, visible, no control/separator chars, no `<`/`>`, **no maxLength**), returns all valid lines frozen (no `MaxLines` slice). | Updated (`CardEntryRules.findLineProblem` accepts optional `maxLength = null`; `BrainSummaryRequest.read` removes `MaxLines` and 500-char cap and adds single-line `Intl.Segmenter` split). |
| Consumer | `src/brain/BrainRoundService.mjs`, `src/brain/BrainRoundRequest.mjs` | Joins returned lines with `\n`, saves/rewrites summary, embeds `summary.text` inside `<earlier>` dynamically budgeted by `packRoundForBudget`. | Unchanged (already handles arbitrary line counts and lengths). |
| Persistence / Migration | `src/store/SqliteStore.mjs`, `src/store/schema.sql` | `brain_summaries.text TEXT NOT NULL`, validated only via `#validateNonEmptyString`. | Unchanged; zero schema migration. |
| Templates / Importers / UI | `public/components/BrainTab.mjs` | Renders `summary.text` verbatim in a single `div.summary-text`. No templates/importers parse `<summary>`. | Unchanged. |
| Docs & Verification | `docs/superpowers/specs/2026-11-28-character-brain-design.md`, `docs/RP-TUNING-LEDGER.md`, `docs/MAJOR-TASKS-LEDGER.md`, `tests/store.test.mjs`, `tests/engine.test.mjs`, `tests/brain.test.mjs` | Spec amendment, ledger sync (`RP #38`), unit + break-it tests covering real Turn `#194` Taryn shape, uncapped lines/length, `Intl.Segmenter` abbreviations/quotes, `CardEntryRules.findLineProblem` `null` vs numeric/invalid `maxLength`, and `code-law-audit`. | Updated in the same wave. |

---

## Component Design

### 1. `src/store/CardEntryRules.mjs`

Update `CardEntryRules.findLineProblem(value, fieldName, maxLength = null)`:

- Add `BadMaxLength: 'maxLength must be null or a positive integer.'` to `CardEntryRules.Settings.Messages`.
- JSDoc signature:
  ```js
  /**
   * @param {string} value
   * @param {string} fieldName
   * @param {number | null} [maxLength]
   * @returns {string | null}
   * @throws {RangeError}
   */
  static findLineProblem(value, fieldName, maxLength = null)
  ```
- Behavior:
  1. Validate `maxLength`:
     ```js
     if (maxLength !== null && (!Number.isInteger(maxLength) || maxLength < settings.MinLength)) {
       throw new RangeError(settings.Messages.BadMaxLength);
     }
     ```
  2. Keep `if (!value.isWellFormed())` check -> `settings.Messages.notWellFormed(fieldName)`.
  3. `const trimmed = value.trim();`
  4. Only run the length check when `maxLength !== null`:
     ```js
     if (maxLength !== null) {
       const length = Array.from(trimmed).length;
       if (length < settings.MinLength || length > maxLength) {
         return settings.Messages.badLength(fieldName, settings.MinLength, maxLength);
       }
     }
     ```
  5. Keep the remaining hygiene checks verbatim:
     - `settings.SingleLineViolationPattern.test(trimmed)` -> `notSingleLine(fieldName)`
     - `settings.TagCharPattern.test(trimmed)` -> `hasTagChars(fieldName)`
     - `!settings.VisibleCharPattern.test(trimmed)` -> `notVisible(fieldName)` (also catches empty/whitespace-only strings when `maxLength === null`)
  6. Return `null`.
- All existing callers (`CardEntryRules.checkLine`, `CardEntryRules.findAboutProblem`, `BrainRoundAnswer`, `CampaignGeneratorService`, `FlashbackSummarizer`) continue passing a positive integer `maxLength` and see zero behavioral change.

### 2. `src/brain/BrainSummaryRequest.mjs`

1. Update `BrainSummaryRequest.Settings`:
   - Remove `MaxLines: 5` (unused once truncation is removed; code law prohibits unused constants).
   - Add:
     - `Count: Object.freeze({ None: 0 })`
     - `Index: Object.freeze({ First: 0 })`
     - `SentenceSegmenter: new Intl.Segmenter('en', { granularity: 'sentence' })`
   - Keep `Tag`, `AnswerRule`, `RoleSystem`, `RoleUser`, `LineSeparator`, `LineBreakPattern`, and `instruction(name)` unchanged.
2. Update `BrainSummaryRequest.read(text)`:
   - Extract `tags = TagReader.read(text, settings.Tag.Summary)` and `source = tags.length > settings.Count.None ? tags[settings.Index.First].body : text`.
   - Trim outer whitespace first: `const trimmedSource = source.trim();`.
   - If `trimmedSource.length === settings.Count.None`, return `Object.freeze([])`.
   - Determine candidate raw lines:
     - If `settings.LineBreakPattern.test(trimmedSource)`: `trimmedSource.split(settings.LineBreakPattern)`.
     - Else (single-line text, including `<summary>\nSingle paragraph...\n</summary>` whose outer newlines were trimmed): `Array.from(settings.SentenceSegmenter.segment(trimmedSource), (part) => part.segment)`.
   - Normalize and filter:
     ```js
     const lines = rawLines
       .map((line) => line.trim())
       .filter((line) => line.length > settings.Count.None)
       .filter((line) => CardEntryRules.findLineProblem(
         line,
         CardEntryRules.Settings.TextField,
         null,
       ) === null);
     return Object.freeze(lines);
     ```
   - Edge cases verified:
     - **Outer newlines around a single paragraph** (`<summary>\nSentence one. Sentence two.\n</summary>`): `trimmedSource` has no `\r?\n`, so `SentenceSegmenter` splits it into `['Sentence one.', 'Sentence two.']`.
     - **Quoted speech in a single paragraph** (`Pike took the coin. "Leave now," he said. Taryn drew a circle.`): split at the three sentence ends; the quotation stays inside its sentence.
     - **Abbreviations (corrected 2026-12-19, measured on Node v24.21.0):** `Intl.Segmenter('en', { granularity: 'sentence' })` does break after `Mr.`, `Dr.`, `Mrs.` and `St.` (`Mr. Pike took the coin.` becomes `Mr.` and `Pike took the coin.`), with or without the `-u-ss-standard` locale extension. No text is lost: the pieces are stored joined by a line break. The draft's claim that `Mr. Pike` stays intact was wrong.
     - **Single long sentence > 500 characters** (with or without newlines): passes because `maxLength` is `null`.
     - **Six or more lines** (multiline or single-line split into > 5 sentences): all valid lines are kept with no truncation.
     - **Tag character inside one sentence of a single-line paragraph** (`One. He counted 1 < 2. Two.`): only the sentence containing `<` is dropped; `['One.', 'Two.']` are preserved.
     - **Control characters & unpaired surrogates:** non-whitespace control characters (`\u0000`, `\u0007`, `\u0085`, interior `\t`) and unpaired UTF-16 surrogates are rejected per line by `CardEntryRules.findLineProblem(..., null)`. Note: in single-line mode, `Intl.Segmenter` breaks after Unicode line terminators (`\r`, `\u2028`, `\u2029`) and `.trim()` strips them, so those characters never survive in any stored summary line either; in multiline mode, interior `\r`/`\u2028`/`\u2029` are rejected by `SingleLineViolationPattern`.
     - **Unmatched / malformed `<summary>` or untagged single-line paragraph**: falls back to raw `text`, trims, splits sentences, and validates identically.

### 3. Tests (`tests/store.test.mjs`, `tests/engine.test.mjs`, and `tests/brain.test.mjs`)

1. `tests/store.test.mjs` (`CardEntryRules` suite):
   - Add unit tests for `CardEntryRules.findLineProblem` verifying:
     - `maxLength = null` (and omitted default) accepts lines over 500 characters while still rejecting empty/whitespace-only (`notVisible`), `<`/`>` (`hasTagChars`), control chars (`notSingleLine`), and unpaired surrogates (`notWellFormed`).
     - Numeric `maxLength` still enforces `badLength`.
     - Invalid non-null `maxLength` (`0`, `-1`, `NaN`, `1.5`, `'500'`) throws `RangeError` with `CardEntryRules.Settings.Messages.BadMaxLength`.
2. `tests/engine.test.mjs`:
   - Update `SUMMARY_REQUEST_SUITE.Readings`:
     - Replace `'keeps the first five of six lines'` with `'keeps all lines beyond five without capping'` (`One.\n...\nSix.` -> all 6 lines).
     - Replace `'drops a line over 500 characters'` with `'keeps lines over 500 characters without capping'` (`One.\n${'a'.repeat(501)}\nTwo.` -> all 3 lines).
     - Add readings for:
       - Single-line multi-sentence `<summary>` matching Taryn Greymark's Turn `#194` failure shape (>1,100 chars, 5 sentences, no newlines) -> splits into 5 sentences, none dropped.
       - Single-line paragraph wrapped in outer newlines (`<summary>\nSentence one. Sentence two.\n</summary>`) -> splits into 2 sentences.
       - Single-line paragraph with quoted dialogue -> the quotation stays inside its sentence (no abbreviation reading; see the corrected edge case above).
       - Single-line paragraph with > 5 sentences -> keeps all sentences without capping.
       - Single-line paragraph where one sentence contains `<` -> drops only the offending sentence, keeps the rest.
       - Single-line paragraph where one sentence contains a control character (`\u0007`) or unpaired UTF-16 surrogate -> drops only the malformed sentence.
   - Update `tests/engine.test.mjs:17753` (`FirstThatDoesNotFit` test) to replace removed `BrainSummaryRequest.Settings.MaxLines` with a local frozen suite constant (`LongSummaryLines: 5`).
3. `tests/brain.test.mjs`:
   - Verify end-to-end `BrainRoundService` scene/round summary saving succeeds when the Scribe model returns a single-line >1,000-character multi-sentence `<summary>` (proving Turn `#194` no longer throws `olderTurnsFailed` and persists the newline-joined sentences).

### 4. Documentation & Ledger Updates

1. `docs/superpowers/specs/2026-11-28-character-brain-design.md` (lines `305`, `337–340`, `962`, `1199`): add concise amendment notes pointing to this spec (no 5-line or 500-char cap; single-line `Intl.Segmenter` split).
2. `docs/RP-TUNING-LEDGER.md`: add Row `#38` (`BrainSummaryRequest` uncapped parser & single-line `Intl.Segmenter` sentence split, referencing Turn `#194` Taryn Greymark) and a concise decision table.
3. `docs/MAJOR-TASKS-LEDGER.md`: record `RP #38` upon completion.

---

## Verification Commands

1. `node --test /var/www/demo_stuff/universe/worlds/tests/store.test.mjs`
2. `node --test /var/www/demo_stuff/universe/worlds/tests/engine.test.mjs`
3. `node --test /var/www/demo_stuff/universe/worlds/tests/brain.test.mjs`
4. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs /var/www/demo_stuff/universe/worlds/src/store/CardEntryRules.mjs /var/www/demo_stuff/universe/worlds/src/brain/BrainSummaryRequest.mjs /var/www/demo_stuff/universe/worlds/tests/store.test.mjs /var/www/demo_stuff/universe/worlds/tests/engine.test.mjs /var/www/demo_stuff/universe/worlds/tests/brain.test.mjs`

---

## Amendments (2026-12-19)

1. **Ledger number:** `RP #38` (drafted as `#36`). Live finding: `GF-10` in `docs/GAMEPLAY-FINDINGS-LEDGER.md`.
2. **Recurrence before the build:** *Finally Unsealed* Turn `#274`, scene-end and regenerate runs (`local/reply-logs/finally-unsealed-6cc6fbfa.jsonl:94,95,103,104`): Morwen Halgrave and Sylphira Redbrook, four one-paragraph replies of 818 to 1,267 characters, all discarded by the old parser. The sentence split gives five lines for each of the four.
3. **Abbreviation edge case corrected** (Component Design 2 and Tests 2): the segmenter breaks after `Mr.` and similar abbreviations. Ruling 1 is kept as ruled; the abbreviation reading was dropped from the tests.
4. **Built as specified, with two differences in wording only:** `read()` calls `CardEntryRules.findLineProblem(line, CardEntryRules.Settings.TextField)` with two arguments, so the `null` default has a production caller; the real-shape fixtures are the Turn `#274` replies (Sylphira Redbrook in `tests/engine.test.mjs`, Morwen Halgrave in `tests/brain.test.mjs`) instead of a reconstruction of Taryn Greymark's Turn `#194` reply.
