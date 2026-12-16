# Scribe Citation Tolerance & Diagnostic Repair Feedback — Implementation Plan

Date: 2026-12-16
Design Spec: [2026-12-16-scribe-citation-tolerance-diagnostic-repair-design.md](../specs/2026-12-16-scribe-citation-tolerance-diagnostic-repair-design.md)
Scope: `universe/worlds` (RP Tuning Ledger `#33`)

Two atomic tasks (one commit each), following `AGENTS.md`: code first, break-it tests, `code-law-audit` 0 hits, adversarial review, ledger sync.

---

## Task 1 — Parenthesized & Glued Trailing Citation Tolerance in `ScribeAnswer`

### Files
- `universe/worlds/src/scribe/ScribeAnswer.mjs`
- `universe/worlds/tests/scribe.test.mjs`

### Exact Changes

1. **`src/scribe/ScribeAnswer.mjs`:**
   - Add frozen block-name and arity constants on `ScribeAnswer.Settings` (reusing existing `Zero`, `One`, `Two`, `Last`, `HiddenWord`, `Pipe`, `Colon`, `Subjects`, `Nights`, `NameFields`, `FactFields`, `ChangeFields`, `ToldFields`, `CloseOnlyFields`, `QuestionFields`):
     - `Names: 'NAMES'`
     - `Facts: 'FACTS'`
     - `Changes: 'CHANGES'`
     - `Told: 'TOLD'`
     - `Threads: 'THREADS'`
     - `Questions: 'QUESTIONS'`
     - `MinFactFieldsWithTrailingHidden: 4`
     - `MinChangeTrailingFields: 4`
     - `MinToldTrailingFields: 3`
     - `MinNameTrailingFields: 2`
   - Add three regex getters on `ScribeAnswer.Settings`:
     - `get Parenthesized()` -> `/^\(([\s\S]*)\)$/`
     - `get TrailingParenthesizedCitation()` -> `/^([\s\S]+?)\s*(\([^()]+\))$/`
     - `get TrailingParenthesizedCitationHidden()` -> `/^([\s\S]+?)\s*(\([^()]+\))\s+hidden$/i`
   - Add `ScribeAnswer.unwrapCitationWrapper(raw)` (`@param {string} raw`, `@returns {string | null}`):
     - Matches `settings.Bracketed` or `settings.Parenthesized` and returns `match[settings.One]`, or `null` when unmatched.
   - Update `ScribeAnswer.citation(field)` (`ScribeAnswer.mjs:322-353`):
     - Replace direct `settings.Bracketed` calls with `ScribeAnswer.unwrapCitationWrapper(...)` for both the outer container (`attempts`) and per-item wrappers (`own` when `itemBrackets` is `true`).
     - Preserve non-nesting (`itemBrackets` is `false` after an outer unwrap, so `([#67])`, `((#67))`, `[[#67]]` return `null`).
   - Add `ScribeAnswer.cleanLine(raw)` (`@param {string} raw`, `@returns {string}`):
     - Exact cleanup sequence previously inline in `parse()` (`FormatCharacter` strip -> trim -> `ListMarkers` strip -> `Bold` unwrap -> `ListMarkers` strip -> trim).
   - Add `ScribeAnswer.extractTrailingCitation(value, { allowTrailingHidden = false } = {})` (`@param {string} value`, `@param {{allowTrailingHidden?: boolean}} [options]`, `@returns {Readonly<{prefix: string, citation: string, trailingHidden: boolean}> | null}`):
     - If `allowTrailingHidden` is `true`, test `settings.TrailingParenthesizedCitationHidden`: if matched, trim group 1 (`prefix`), require `prefix.length > settings.Zero` and `ScribeAnswer.citation(citation) !== null`, return `Object.freeze({ prefix, citation, trailingHidden: true })`.
     - Test `settings.TrailingParenthesizedCitation`: if matched, trim group 1 (`prefix`), require `prefix.length > settings.Zero` and `ScribeAnswer.citation(citation) !== null`, return `Object.freeze({ prefix, citation, trailingHidden: false })`.
     - Return `null` otherwise.
   - Add `ScribeAnswer.extractFields(block, line)` (`@param {string} block`, `@param {string} line`, `@returns {Array<string> | null}`):
     - If `line.includes(settings.Pipe)`:
       - Split by `settings.Pipe` and trim each field into `fields`.
       - Apply trailing parenthesized citation normalization only for the 6 citation-ending blocks:
         - `settings.Facts`: if `fields.length >= settings.FactFields`:
           - Check `isTrailingHidden = ScribeAnswer.bare(fields.at(settings.Last)) === settings.HiddenWord`.
           - If `isTrailingHidden`: if `fields.length < settings.MinFactFieldsWithTrailingHidden`, return `fields` unchanged (never fall through). Otherwise inspect `target = fields.at(settings.Last - settings.One)`; if `ScribeAnswer.citation(target) === null`, try `extractTrailingCitation(target)` and replace `target` with `[match.prefix, match.citation]`, keeping trailing hidden field.
           - Else (`!isTrailingHidden`): inspect `target = fields.at(settings.Last)`; if `ScribeAnswer.citation(target) === null`, try `extractTrailingCitation(target, { allowTrailingHidden: true })` and replace `target` with `match.trailingHidden ? [match.prefix, match.citation, settings.HiddenWord] : [match.prefix, match.citation]`.
         - `settings.Names`: only when `fields.length === settings.MinNameTrailingFields` and `ScribeAnswer.citation(fields.at(settings.Last)) === null`, try `extractTrailingCitation(fields.at(settings.Last))` -> `[fields[settings.Zero], match.prefix, match.citation]`.
         - `settings.Told`: only when `fields.length === settings.MinToldTrailingFields` and `ScribeAnswer.citation(fields.at(settings.Last)) === null`, try `extractTrailingCitation(fields.at(settings.Last))` -> `[...fields.slice(settings.Zero, settings.Last), match.prefix, match.citation]`.
         - `settings.Changes`: when `fields.length >= settings.MinChangeTrailingFields` and `ScribeAnswer.citation(fields.at(settings.Last)) === null`, try `extractTrailingCitation(fields.at(settings.Last))` -> `[...fields.slice(settings.Zero, settings.Last), match.prefix, match.citation]`.
         - `settings.Threads`: when `fields.length >= settings.CloseOnlyFields` and `ScribeAnswer.citation(fields.at(settings.Last)) === null`, try `extractTrailingCitation(fields.at(settings.Last))` -> `[...fields.slice(settings.Zero, settings.Last), match.prefix, match.citation]`.
         - `settings.Questions`: when `fields.length >= settings.QuestionFields` and `ScribeAnswer.citation(fields.at(settings.Last)) === null`, try `extractTrailingCitation(fields.at(settings.Last))` -> `[...fields.slice(settings.Zero, settings.Last), match.prefix, match.citation]`.
       - Return `fields`.
     - Else (unpiped line):
       - Keep existing `settings.Nights` (`#n: marker`) and `settings.Subjects` (`Label (kind)`) fallbacks.
       - Add `settings.Questions`: if `extractTrailingCitation(line)` matches, return `[match.prefix, match.citation]`.
       - Add `settings.Threads`: if `extractTrailingCitation(line)` matches and `settings.CloseThread.test(match.prefix)`, return `[match.prefix, match.citation]`.
       - Return `null` otherwise.
   - Update `ScribeAnswer.parse(text)` (`ScribeAnswer.mjs:1000-1073`):
     - Use `const line = ScribeAnswer.cleanLine(raw);` and `const fields = ScribeAnswer.extractFields(block, line);`.
   - Update `ScribeAnswer.parseStory(text)` (`ScribeAnswer.mjs:977-989`):
     - Derive `fields` via `ScribeAnswer.extractFields(block, ScribeAnswer.cleanLine(line)) ?? line.split(settings.Pipe).map((segment) => segment.trim())`.
     - Detect trailing hidden via `ScribeAnswer.bare(fields.at(settings.Last)) === settings.HiddenWord` (matching `Readers.FACTS`).
     - Preserve `sourceCitation` whenever `cited && (cited.first !== cited.last || cited.count > settings.One)`.

2. **`tests/scribe.test.mjs` (break-it suite, zero magic strings/numbers, tag-only docblocks):**
   - `ScribeAnswer.citation` unit tests:
     - Accepts `(#67)`, `(#66, #67)`, `(#66-#67)`, `(#66 and #67)`, `(#66), (#67)`.
     - Rejects `([#67])`, `((#67))`, `[[#67]]`, `(owner)`, `(none)`, `(from #67)`, `(#0)`, `(#67-#65)`.
   - All 6 citation-ending blocks (`NAMES`, `FACTS`, `CHANGES`, `TOLD`, `THREADS`, `QUESTIONS`) in both `parse()` and `parseStory()` (with `QUESTIONS` tested via `parse()` since `parseStory()` skips `QUESTIONS`):
     - Piped `| (#n)` and glued trailing `(#n)` (including `CHANGES` with `FULLER:`, `ENDED:`, `CONCEALED:`, and reasonless `ENDED (#67)`; `THREADS` `OPEN`, `CLOSE T3 | how (#67)`, and unpiped `CLOSE T3 (#67)`; unpiped `QUESTIONS`).
     - `FACTS` hidden permutations: `| hidden | (#20)`, `| (#20) | hidden`, `| hidden (#20)`, `(#20) | hidden`, `(#20) | **hidden**`, `(#20) hidden`, and multi-pipe statements `part A | part B (#67)`.
     - `parseStory()` `sourceCitation` preservation for glued `(#66, #67)`, `(#66-#67)`, `(#66, #67) hidden`, and `(#66, #67) | **hidden**`.
   - Non-splitting & rejection break-it guards:
     - Statement ending in word `hidden` before `(#20)` (`Halvard | belonging | keeps a dagger hidden (#20)`) parses with `hidden: false` and `text: 'keeps a dagger hidden'`.
     - Statement containing `(#10)` when a piped citation `| #67` (or `| #67 | hidden`) already exists keeps `(#10)` inside `text` and cites `67`.
     - `Label | cat | hidden` (3 fields ending in `hidden`) and `Label | cat | hidden (#20)` (empty statement) both fail with `Reason.Shape`.
     - Bare unpiped trailing `#67` without parentheses (`Frost | trait | stubborn #67`) fails with `Reason.Shape`.
     - Fixed-arity `NAMES` (3 fields with bad citation) and `TOLD` (4 fields with bad citation) preserve `Reason.Citation`.
     - Glued block header (`FACTS ... (#67)`) stays quarantined with `Reason.Shape`; unpiped `OPEN something (#67)` in `THREADS` fails with `Reason.Shape`.
   - End-to-end *Finally Unsealed* Turn `#67` regression replay through `ScribeService.updateMemory()`:
     - Feed the exact Turn `#67` reply (`2` `FACTS` + `1` `THREADS`, all ending with `(#67)`) and assert `calls.length === 1` (zero repair calls) and all operations are parsed and filed cleanly.

### Verification Commands (Task 1)
1. `node --test /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`
2. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs /var/www/demo_stuff/universe/worlds/src/scribe/ScribeAnswer.mjs /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`

---

## Task 2 — Shared `ScribeRepairFeedback` Helper, `ScribeService` & `BookPassService` Wiring, and Ledger Sync

### Files
- `universe/worlds/src/scribe/ScribeRepairFeedback.mjs` (new)
- `universe/worlds/src/scribe/ScribeService.mjs`
- `universe/worlds/src/scribe/BookPassService.mjs`
- `universe/worlds/tests/scribe.test.mjs`
- `universe/worlds/tests/book-pass.test.mjs`
- `universe/worlds/docs/RP-TUNING-LEDGER.md`
- `universe/worlds/docs/MAJOR-TASKS-LEDGER.md`

### Exact Changes

1. **New `src/scribe/ScribeRepairFeedback.mjs`:**
   - Export frozen class `ScribeRepairFeedback` (`static { Object.freeze(this); }`).
   - `static Settings = Object.freeze({ ... })`:
     - `MaxRejectedRows: 8`
     - `MaxLineChars: 180`
     - `Zero: 0`
     - `EmptyText: ''`
     - `SingleSpace: ' '`
     - `RejectedHeading: 'Rejected rows from your previous response:'`
     - `RowPrefix: '- ['`
     - `BlockReasonSeparator: '] '`
     - `ReasonLineSeparator: ': '`
     - `TruncationSuffix: '...'`
     - `OverflowPrefix: '- ...and '`
     - `OverflowSuffix: ' more rejected row(s).'`
     - `LineWhitespacePattern: /[\r\n\t]+/gu`
     - `TrailingLeadSurrogatePattern: /[\uD800-\uDBFF]$/u`
     - `BuildOptionKeys: Object.freeze(['baseLines', 'refused'])`
     - `SelectOptionKeys: Object.freeze(['baseLines', 'refused', 'budget', 'systemPrompt', 'originalUserPrompt'])`
     - `ReasonOrder: Object.freeze([ScribeAnswer.Reason.Shape, ScribeAnswer.Reason.Citation, ScribeAnswer.Reason.Category, ScribeAnswer.Reason.Name])`
     - `ReasonHints: Object.freeze({ [ScribeAnswer.Reason.Shape]: '...', [ScribeAnswer.Reason.Citation]: '...', [ScribeAnswer.Reason.Category]: '...', [ScribeAnswer.Reason.Name]: '...' })`
     - `Types: Object.freeze({ String: 'string', Object: 'object', Function: 'function', Number: 'number' })`
     - `Messages: Object.freeze({ InvalidOptions, UnknownOptionKeyPrefix, InvalidBaseLines, InvalidRefused, InvalidRefusedEntry, InvalidBudget, InvalidSystemPrompt, InvalidOriginalUserPrompt })`
   - `static buildInstructions(options = {})`:
     - Validates `options` is a plain object with only `BuildOptionKeys` (throws `TypeError` on unknown keys).
     - Validates `baseLines` is a non-empty array of strings where every `line.trim().length > 0`.
     - Validates `refused` is an array of plain objects with non-empty trimmed string `block`, string `line`, and non-empty trimmed string `reason`.
     - If `refused.length === 0`, returns `Object.freeze([...baseLines])`.
     - Samples up to `MaxRejectedRows` entries; sanitizes each `entry.line` by collapsing `LineWhitespacePattern` to `SingleSpace`, trimming, and if longer than `MaxLineChars`, slicing to `MaxLineChars - TruncationSuffix.length`, stripping `TrailingLeadSurrogatePattern`, and appending `TruncationSuffix` (`<= MaxLineChars` total).
     - Appends overflow summary line when `refused.length > MaxRejectedRows`.
     - Appends one hint line per unique seen reason in `ReasonOrder` (ignoring unknown reason labels gracefully without throwing).
     - Returns `Object.freeze([...baseLines, RejectedHeading, ...sampleLines, ...hintLines])`.
   - `static selectInstructions(options = {})`:
     - Validates `options` is a plain object with only `SelectOptionKeys` (throws `TypeError` on unknown keys).
     - Validates `systemPrompt` (`string`), `originalUserPrompt` (`string`), and when `budget !== null` validates `budget` (plain object with `estimate()` and `fits()` functions, and `limitTokens === null` or non-negative integer) **before** any early return.
     - Computes `diagnosticLines = ScribeRepairFeedback.buildInstructions({ baseLines, refused })`.
     - If `refused.length === 0 || budget === null || budget.limitTokens === null`, returns `diagnosticLines`.
     - Computes `systemTokens = budget.estimate(systemPrompt)` and `emptyDiagnosticPrompt = FormatRepair.buildUserPrompt({ repairInstructions: diagnosticLines, invalidOutput: settings.EmptyText, originalUserPrompt })`.
     - Returns `budget.fits(systemTokens, emptyDiagnosticPrompt) ? diagnosticLines : Object.freeze([...baseLines])`.

2. **`src/scribe/ScribeService.mjs`:**
   - Import `ScribeRepairFeedback` from `./ScribeRepairFeedback.mjs`.
   - Keep `ScribeService.Settings.RepairLines` unchanged.
   - At `ScribeService.mjs:1062` (inside `updateMemory()` repair branch), compute:
     ```js
     const repairInstructions = ScribeRepairFeedback.selectInstructions({
       baseLines: settings.RepairLines,
       refused: parsed.refused,
       budget: finalBudget,
       systemPrompt: finalSystemPrompt,
       originalUserPrompt: batchPrompt,
     });
     ```
     and pass `repairInstructions` to `FormatRepair.run(...)`.

3. **`src/scribe/BookPassService.mjs`:**
   - Import `ScribeRepairFeedback` from `./ScribeRepairFeedback.mjs`.
   - Keep `BookPassService.Settings.RepairLines` unchanged.
   - At `BookPassService.mjs:521` (inside `runForScene()` repair branch), compute:
     ```js
     const repairInstructions = ScribeRepairFeedback.selectInstructions({
       baseLines: settings.RepairLines,
       refused: parsed.refused,
       budget: completion.budget,
       systemPrompt: completion.systemPrompt,
       originalUserPrompt: completion.userPrompt,
     });
     ```
     and pass `repairInstructions` to `FormatRepair.run(...)`.

4. **`tests/scribe.test.mjs`:**
   - Import `ScribeRepairFeedback` from `../src/scribe/ScribeRepairFeedback.mjs`.
   - Update exact-match assertion in `Scribe repair retry under the context budget` (`scribe.test.mjs:7407-7416`) to use `ScribeRepairFeedback.buildInstructions({ baseLines: BudgetSuite.ExpectedScribeSettings.RepairLines, refused: ScribeAnswer.parseStory(BudgetSuite.Garbage).refused })`.
   - Add `ScribeRepairFeedback` unit & break-it tests:
     - Rejects unknown option keys (`TypeError`) on both `buildInstructions` and `selectInstructions`.
     - Rejects invalid `baseLines` (empty array, whitespace-only element), invalid `refused` / refused entries, invalid `systemPrompt`, invalid `originalUserPrompt`, and malformed `budget` (even when `refused` is empty or `limitTokens` is `null`).
     - Returns frozen copy of `baseLines` when `refused` is empty.
     - Orders and deduplicates hints across `Shape`, `Citation`, `Category`, `Name`, and tolerates an unknown reason string without throwing.
     - Enforces `MaxRejectedRows` cap + overflow count line, and `MaxLineChars` truncation with surrogate-pair safety (`<= 180` chars, no trailing lone lead surrogate).
     - `selectInstructions` returns diagnostic lines when `budget` is `null`, `limitTokens` is `null`, or empty-invalid diagnostic prompt fits; falls back to `baseLines` when empty-invalid diagnostic prompt overflows budget.
   - Add `ScribeService.updateMemory()` integration test verifying genuinely malformed rows (e.g., invalid category + bad citation) send `[FACTS] Category:` / `[FACTS] Citation:` diagnostics and reason hints on the repair call and succeed on retry.

5. **`tests/book-pass.test.mjs`:**
   - Import `ScribeRepairFeedback` from `../src/scribe/ScribeRepairFeedback.mjs`.
   - Add tests verifying:
     - `BookPassService.runForScene()` accepts glued trailing `(#n)` rows on attempt 1 without triggering a repair call.
     - On genuinely malformed output (e.g., invalid category or missing fields), `BookPassService.runForScene()` passes diagnostic `ScribeRepairFeedback` lines (rejected rows + reason hints) into the repair call and applies the repaired operations.
     - Under a tight budget where base `RepairLines` fit but diagnostics overflow, `BookPassService.runForScene()` falls back cleanly to `BookPassService.Settings.RepairLines` and repairs without throwing `RepairBudgetExceeded`.

6. **Ledger Sync (`docs/RP-TUNING-LEDGER.md` and `docs/MAJOR-TASKS-LEDGER.md`):**
   - Add RP `#33` row + decision table in `docs/RP-TUNING-LEDGER.md`.
   - Add RP `#33` entry to `docs/MAJOR-TASKS-LEDGER.md` Completed Foundations (syncing against latest `git log` at execution time).

### Verification Commands (Task 2)
1. `node --test /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`
2. `node --test /var/www/demo_stuff/universe/worlds/tests/book-pass.test.mjs`
3. `node --test /var/www/demo_stuff/universe/worlds/tests/format-repair.test.mjs`
4. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs /var/www/demo_stuff/universe/worlds/src/scribe/ScribeRepairFeedback.mjs /var/www/demo_stuff/universe/worlds/src/scribe/ScribeService.mjs /var/www/demo_stuff/universe/worlds/src/scribe/BookPassService.mjs /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs /var/www/demo_stuff/universe/worlds/tests/book-pass.test.mjs`
