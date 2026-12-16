# Scribe Citation Tolerance & Diagnostic Repair Feedback — Design Spec

Date: 2026-12-16
Scope: `universe/worlds` (RP Tuning Ledger `#33`)
Status: Approved (2026-12-16)

## Summary

Addresses a Scribe bookkeeping failure observed in *Finally Unsealed* (`6cc6fbfa`, Turn `#67`, `local/worlds.log:323`, `local/reply-logs/finally-unsealed-6cc6fbfa.jsonl:11-12`):

- On Turn `#67`, `deepseek/deepseek-v4.1-flash-1017` emitted valid `=== FACTS` and `=== THREADS` rows but mimicked the input `LEDGER` format by appending `(#67)` directly to the end of the statement field instead of using a separate pipe-delimited `| #67` column.
- Every row failed `ScribeAnswer.Readers.FACTS` / `ScribeAnswer.Readers.THREADS` with `Reason.Shape`, leaving `parsed.rows.size === 0` and `parsed.refused.length > 0`.
- `ScribeService.updateMemory()` retried via `FormatRepair.run()` using static `RepairLines` that only warned the model about `=== BLOCK` headers without naming which lines failed or why. The retry repeated `(#66)` / `(#67)` at the end of the text fields and failed with `Scribe returned unparseable output after repair retry.`.
- `BookPassService.runForScene()` shares the same `ScribeAnswer.parseStory()` + `FormatRepair.run()` pipeline and static `RepairLines` pattern.

---

## Locked Operator Rulings (2026-12-16)

- **Fork 1 (Parser tolerance in `ScribeAnswer`):** Accept parenthesized citations `(#n)` (and multi-citation / span forms already supported by `ScribeAnswer.citation`, such as `(#66, #67)` and `(#66-#67)`) both piped (`| (#n)`) and glued to the end of the preceding field — including `hidden (#n)`, `(#n) | hidden`, and LEDGER-style `(#n) hidden` in `FACTS` — across all citation-ending blocks (`NAMES`, `FACTS`, `CHANGES`, `TOLD`, `THREADS`, `QUESTIONS`), only when the row is otherwise missing its trailing citation field, consistently in both `parse()` and `parseStory()`.
- **Fork 2 (Repair feedback):** Add a shared diagnostic repair helper used by both `ScribeService` and `BookPassService` that appends bounded rejected-row diagnostics (`- [BLOCK] Reason: line`) and reason-specific format hints to the caller's `RepairLines`, falling back to base `RepairLines` if adding diagnostics would exceed context budget.
- **Fork 3 (System prompts):** Leave `ScribeAnalyzer.StoryPrompt` and `BookPassService.Prompt` untouched.

---

## Anti-Goals (A Build That Does Any of These Fails)

- Accepting bare unpiped trailing `#n` without parentheses (e.g., `... challenge #67`), which risks mis-splitting prose that ends in `#1` or numbered items.
- Splitting a trailing `(#n)` out of a statement when a valid piped citation field is already present (e.g., `Frost | background | recalls duel (#10) | #67` must keep `(#10)` inside the statement text and cite `#67`).
- Treating an unpiped word `hidden` before `(#n)` as the `hidden` visibility flag (e.g., `Halvard | belonging | keeps a dagger hidden (#20)` must parse as `hidden: false`, `text: 'keeps a dagger hidden'`).
- Modifying `ScribeAnalyzer.StoryPrompt`, `BookPassService.Prompt`, `FormatRepair.mjs`, database schemas, HTTP routes, or UI files.
- Regressing tight-budget repair behavior into `RepairBudgetExceeded` when base `RepairLines` would fit.

---

## Shared Contract Matrix

| Layer | Contract / Seam | Owner | Change in This Wave |
|---|---|---|---|
| **Producer** | LLM Scribe / BookPass / Tell output (`=== BLOCK` pipe rows, including piped `\| (#n)` or glued trailing `(#n)` / `(#n) hidden`) | `ScribeService`, `BookPassService`, `ScribeService.tellPreview` | Unchanged prompts (Fork 3); retry path passes diagnostic `repairInstructions` built from `parsed.refused` |
| **Consumer** | `ScribeAnswer.citation`, `ScribeAnswer.parse`, `ScribeAnswer.parseStory` | `src/scribe/ScribeAnswer.mjs` | Accept parenthesized citations in `citation()`; normalize glued trailing `(#n)` across all 6 citation-ending blocks via one shared field-extraction helper used by both `parse()` and `parseStory()` (preserving `sourceCitation`) |
| **Repair Consumer** | `ScribeRepairFeedback.buildInstructions` & `ScribeRepairFeedback.selectInstructions` -> `FormatRepair.run` | `src/scribe/ScribeRepairFeedback.mjs`, `src/scribe/ScribeService.mjs`, `src/scribe/BookPassService.mjs` | Both `ScribeService.updateMemory` and `BookPassService.runForScene` select bounded diagnostic repair instructions with budget fallback to base `RepairLines` |
| **Persistence / Migration** | None | N/A | Zero schema or store changes |
| **Templates / Importers / UI** | None | N/A | Zero template, importer, or UI changes |
| **Verification** | Unit + integration break-it tests | `tests/scribe.test.mjs`, `tests/book-pass.test.mjs` | Cover all 6 blocks (`parse` + `parseStory` + `sourceCitation`), Turn `#67` regression replay, non-splitting guards, `ScribeRepairFeedback` unit/cap/budget-fallback tests, and `ScribeService` + `BookPassService` repair prompt assertions |

---

## Component Design

### 1. `src/scribe/ScribeAnswer.mjs`

#### 1.1 Parenthesized citations in `ScribeAnswer.citation(field)`
- Add `Settings.Parenthesized` (`/^\(([\s\S]*)\)$/`) alongside `Settings.Bracketed` (`/^(?:\[([\s\S]*)\])$/`), or a single shared helper `unwrapCitationWrapper(raw)` that strips one outer `[...]` or `(...)` layer.
- Update `ScribeAnswer.citation(field)` so:
  - Both outer container (`(#67)`, `(#66, #67)`, `(#66-#67)`, `(#66 and #67)`) and per-item wrappers (`(#66), (#67)`, `[#66], [#67]`) unwrap via the same helper.
  - Non-nesting behavior is preserved (`itemBrackets` becomes `false` after an outer unwrap, so `([#67])`, `((#67))`, and `[[#67]]` remain rejected as `null`).
  - Non-citation parens (`(owner)`, `(none)`, `(from #67)`, `(#0)`, `(#67-#65)`) remain rejected as `null`.

#### 1.2 Shared line cleaning and field extraction (`cleanLine`, `extractFields`, `normalizeTrailingCitation`)
Extract two small helpers on `ScribeAnswer` (keeping `parse()` and `parseStory()` 100% consistent):

1. `ScribeAnswer.cleanLine(raw)`:
   - Applies the exact existing cleanup from `parse()` (`FormatCharacter` strip -> trim -> `ListMarkers` strip -> `Bold` unwrap -> `ListMarkers` strip -> trim).
2. `ScribeAnswer.extractTrailingCitation(value, { allowTrailingHidden = false } = {})`:
   - Uses two frozen regexes on `ScribeAnswer.Settings`:
     - `TrailingParenthesizedCitation`: `/^([\s\S]+?)\s*(\([^()]+\))$/`
     - `TrailingParenthesizedCitationHidden`: `/^([\s\S]+?)\s*(\([^()]+\))\s+hidden$/i`
   - When `allowTrailingHidden` is `true`, first checks `TrailingParenthesizedCitationHidden`: if matched, trims `prefix`, verifies `prefix.length > 0` and `ScribeAnswer.citation(citationToken) !== null`, and returns `{ prefix, citation: citationToken, trailingHidden: true }`.
   - Otherwise checks `TrailingParenthesizedCitation`: if matched, trims `prefix`, verifies `prefix.length > 0` and `ScribeAnswer.citation(citationToken) !== null`, and returns `{ prefix, citation: citationToken, trailingHidden: false }`.
   - Returns `null` when unmatched or invalid.
3. `ScribeAnswer.normalizeTrailingCitation(block, fields)`:
   - Applies only to the 6 citation-ending blocks (`NAMES`, `FACTS`, `CHANGES`, `TOLD`, `THREADS`, `QUESTIONS`):
     - **`FACTS`** (`fields.length >= 3`):
       - Inspect whether the last field is `hidden` (`ScribeAnswer.bare(fields.at(-1)) === settings.HiddenWord`):
         - If last field IS `hidden`: when `fields.length < 4` (e.g., `Label | cat | hidden`), return `fields` unchanged immediately (never fall through to the non-hidden branch). When `fields.length >= 4`, check `target = fields.at(-2)`. If `ScribeAnswer.citation(target) !== null`, return `fields` unchanged (already has a piped citation before `hidden`). Otherwise try `extractTrailingCitation(target)` (with `allowTrailingHidden: false`). If matched, replace `target` with `[match.prefix, match.citation]`, keeping trailing `'hidden'`.
         - If last field is NOT `hidden`: check `target = fields.at(-1)`. If `ScribeAnswer.citation(target) !== null`, return `fields` unchanged (already has a piped citation). Otherwise try `extractTrailingCitation(target, { allowTrailingHidden: true })`. If matched, replace `target` with `match.trailingHidden ? [match.prefix, match.citation, settings.HiddenWord] : [match.prefix, match.citation]`.
           - Note: This handles `Label | cat | stmt (#67)`, `Label | cat | stmt | part2 (#67)`, `Label | cat | stmt (#67) hidden`, `Label | cat | stmt | hidden (#67)`, and `Label | cat | stmt (#67) | hidden`, while leaving `Label | cat | keeps a dagger hidden (#20)` as `hidden: false` and `Label | cat | hidden (#20)` rejected as `Reason.Shape` (because `core.length` becomes `2 < 3`).
     - **`NAMES`** (fixed arity 3): only when `fields.length === 2` and `ScribeAnswer.citation(fields[1]) === null`, try `extractTrailingCitation(fields[1])` -> `[fields[0], match.prefix, match.citation]`. (Rows with 3+ fields keep their existing `Citation` / `Shape` validation.)
     - **`TOLD`** (fixed arity 4): only when `fields.length === 3` and `ScribeAnswer.citation(fields[2]) === null`, try `extractTrailingCitation(fields[2])` -> `[fields[0], fields[1], match.prefix, match.citation]`.
     - **`CHANGES`** (min arity 5, variable statement pipes): when `fields.length >= 4` and `ScribeAnswer.citation(fields.at(-1)) === null`, try `extractTrailingCitation(fields.at(-1))` -> `[...fields.slice(0, -1), match.prefix, match.citation]`.
     - **`THREADS`** (min arity 2 for `CLOSE T#`, min arity 3 for `OPEN` / `CLOSE T# | how`): when `fields.length >= 2` and `ScribeAnswer.citation(fields.at(-1)) === null`, try `extractTrailingCitation(fields.at(-1))` -> `[...fields.slice(0, -1), match.prefix, match.citation]`.
     - **`QUESTIONS`** (min arity 2): when `fields.length >= 2` and `ScribeAnswer.citation(fields.at(-1)) === null`, try `extractTrailingCitation(fields.at(-1))` -> `[...fields.slice(0, -1), match.prefix, match.citation]`.
   - For unpiped lines in `extractFields(block, cleanedLine)`:
     - Existing `NIGHTS` (`#n: marker`) and `SUBJECTS` (`Label (kind)`) fallbacks stay intact.
     - Add unpiped fallback for `QUESTIONS`: if `extractTrailingCitation(cleanedLine)` matches, return `[match.prefix, match.citation]`.
     - Add unpiped fallback for accountless `THREADS` close: if `extractTrailingCitation(cleanedLine)` matches AND `settings.CloseThread.test(match.prefix)`, return `[match.prefix, match.citation]`.
   - Update `parse()` to use `cleanLine` + `extractFields` (which runs `normalizeTrailingCitation`).
   - Update `parseStory()` lines 978-988 to derive `fields` from `ScribeAnswer.extractFields(block, ScribeAnswer.cleanLine(line))` instead of raw `line.split('|')`, and use `ScribeAnswer.bare(fields.at(settings.Last)) === settings.HiddenWord` (matching `Readers.FACTS` and `normalizeTrailingCitation`) so formatted hidden markers like `| **hidden**` and multi-citation / span forms like `(#66, #67)` and `(#66-#67)` preserve `sourceCitation` identically in `parseStory()`.
   - Keep all block names (`Names`, `Facts`, `Changes`, `Told`, `Threads`, `Questions`) and numeric constants in frozen `ScribeAnswer.Settings` (zero magic strings/numbers).

### 2. `src/scribe/ScribeRepairFeedback.mjs` (New Shared Helper)

One frozen class `ScribeRepairFeedback` with:

- `static Settings`:
  - `MaxRejectedRows: 8`
  - `MaxLineChars: 180`
  - `RejectedHeading: 'Rejected rows from your previous response:'`
  - `TruncationSuffix: '...'`
  - `OverflowPrefix: '- ...and '`
  - `OverflowSuffix: ' more rejected row(s).'`
  - `ReasonOrder: Object.freeze([ScribeAnswer.Reason.Shape, ScribeAnswer.Reason.Citation, ScribeAnswer.Reason.Category, ScribeAnswer.Reason.Name])`
  - `ReasonHints: Object.freeze({ ... })`:
    - `Shape`: `'Fix Shape: place every row under a === BLOCK heading with exact pipe-separated columns, ending in a separate | #n citation column (never (#n) inside the statement).'`
    - `Citation`: `'Fix Citation: end each row with a valid | #n (or | #n-#m) message number from the input.'`
    - `Category`: `'Fix Category: use a valid category (e.g. trait, condition, background, ability, belonging, appearance, location, role, status, relation to <Label>, feature, rule).'`
    - `Name`: `'Fix Name: use a non-empty subject label (not a fact ID like F12 or Narrator).'`
  - Whitelisted option keys and frozen error messages (`TypeError` on unknown keys or invalid arguments).

- `static buildInstructions(options = {})`:
  - Options: `{ baseLines, refused }` (strict key validation — unknown keys throw `TypeError`).
  - Validates `baseLines` (non-empty array of strings where `line.trim().length > 0`, matching `FormatRepair.buildUserPrompt`) and `refused` (array of plain objects with non-empty string `block`, string `line`, non-empty string `reason`).
  - If `refused.length === 0`, returns `Object.freeze([...baseLines])`.
  - Sanitizes each sampled row line (replaces line breaks/control whitespace with single space, trims; if longer than `MaxLineChars`, slices to `MaxLineChars - TruncationSuffix.length`, strips any trailing lone lead surrogate `/[\uD800-\uDBFF]$/u`, and appends `'...'` so final snippet length is `<= MaxLineChars`).
  - Builds up to `MaxRejectedRows` bullet lines `- [${entry.block}] ${entry.reason}: ${snippet}`, plus overflow line if `refused.length > MaxRejectedRows`.
  - Appends one hint line per unique seen reason in `ReasonOrder`.
  - Returns `Object.freeze([...baseLines, RejectedHeading, ...sampleLines, ...hintLines])`.

- `static selectInstructions(options = {})`:
  - Options: `{ baseLines, refused, budget = null, systemPrompt = '', originalUserPrompt = '' }` (strict key validation — unknown keys throw `TypeError`).
  - Validates `systemPrompt` (`string`), `originalUserPrompt` (`string`), and when `budget !== null` validates `budget` (plain object with `estimate()` and `fits()` functions, and `limitTokens === null` or non-negative integer — matching `FormatRepair.run`) **before** any early return.
  - Calls `ScribeRepairFeedback.buildInstructions({ baseLines, refused })`.
  - If `refused.length === 0 || budget === null || budget.limitTokens === null`, returns `diagnosticLines`.
  - Computes `systemTokens = budget.estimate(systemPrompt)` and checks `budget.fits(systemTokens, FormatRepair.buildUserPrompt({ repairInstructions: diagnosticLines, invalidOutput: '', originalUserPrompt }))`.
  - If it fits, returns `diagnosticLines`; otherwise falls back to `Object.freeze([...baseLines])`.
  - Rationale: `FormatRepair.run` trims `invalidOutput` down to `''` before returning `skippedBudget: true`. Checking against `invalidOutput: ''` guarantees that diagnostic instructions never trigger `RepairBudgetExceeded` on a request where `baseLines` would have fit.

### 3. `src/scribe/ScribeService.mjs` & `src/scribe/BookPassService.mjs`

- Keep `ScribeService.Settings.RepairLines` and `BookPassService.Settings.RepairLines` unchanged as frozen base instructions.
- In `ScribeService.updateMemory()` (around line 1062):
  - Compute `repairInstructions = ScribeRepairFeedback.selectInstructions({ baseLines: settings.RepairLines, refused: parsed.refused, budget: finalBudget, systemPrompt: finalSystemPrompt, originalUserPrompt: batchPrompt })`.
  - Pass `repairInstructions` to `FormatRepair.run(...)`.
- In `BookPassService.runForScene()` (around line 521):
  - Compute `repairInstructions = ScribeRepairFeedback.selectInstructions({ baseLines: settings.RepairLines, refused: parsed.refused, budget: completion.budget, systemPrompt: completion.systemPrompt, originalUserPrompt: completion.userPrompt })`.
  - Pass `repairInstructions` to `FormatRepair.run(...)`.

### 4. Tests & Ledger Updates

- `tests/scribe.test.mjs`:
  - Update the exact-match repair prompt test (`tests/scribe.test.mjs:7392-7420`) to expect `ScribeRepairFeedback.buildInstructions({ baseLines: BudgetSuite.ExpectedScribeSettings.RepairLines, refused: ScribeAnswer.parseStory(BudgetSuite.Garbage).refused })`.
  - Add comprehensive break-it tests for:
    - `ScribeAnswer` parenthesized citation tolerance across all 6 blocks (`NAMES`, `FACTS`, `CHANGES`, `TOLD`, `THREADS`, `QUESTIONS`), both piped `| (#n)` and glued `(#n)`, multi-citations `(#66, #67)` and spans `(#66-#67)`, `FACTS` `hidden` combinations (`| hidden (#n)`, `(#n) | hidden`, `(#n) hidden`, `| (#n) | hidden`), exact Turn `#67` *Finally Unsealed* payload replay (verifying zero repair calls needed!), `parseStory` `sourceCitation` parity, and non-splitting / rejection guards (prose ending in `hidden (#20)`, existing piped citation `(#10) | #20`, bare unpiped `#67`, nested `([#67])`, invalid `(#0)` / `(#67-#65)`, empty statement `hidden (#20)`).
    - `ScribeRepairFeedback`: unknown-key `TypeError`, invalid-argument `TypeError`, empty `refused`, multi-reason ordering & deduplication, `MaxRejectedRows` cap + overflow line, `MaxLineChars` truncation + surrogate safety, and `selectInstructions` budget fallback to `baseLines`.
    - `ScribeService` repair retry sending diagnostic rejected rows + reason hints when output truly fails parsing (e.g., invalid category or missing fields), plus tight-budget fallback keeping `baseLines` without `RepairBudgetExceeded`.
- `tests/book-pass.test.mjs`:
  - Add tests verifying `BookPassService` accepts glued `(#n)` rows without triggering repair, sends diagnostic `ScribeRepairFeedback` instructions on genuinely malformed rows, and falls back to base `RepairLines` under tight budget without regressing `RepairBudgetExceeded`.
- `docs/RP-TUNING-LEDGER.md` and `docs/MAJOR-TASKS-LEDGER.md`:
  - Record RP `#33` (Scribe parenthesized citation tolerance & shared diagnostic repair feedback) when implemented.

---

## Verification Commands

1. `node --test /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`
2. `node --test /var/www/demo_stuff/universe/worlds/tests/book-pass.test.mjs`
3. `node --test /var/www/demo_stuff/universe/worlds/tests/format-repair.test.mjs`
4. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs <touched JS/MJS files>`
