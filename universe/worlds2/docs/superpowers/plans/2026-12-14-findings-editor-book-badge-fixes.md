# Findings Actions, Beat Inline Editor Width, Book Tab Indicator & Alias Hygiene — Implementation Plan

Date: 2026-12-14
Spec: `docs/superpowers/specs/2026-12-14-findings-editor-book-badge-fixes-design.md`
Scope: `universe/worlds`
Status: Complete (Tasks 1–3 finished 2026-12-14)

## Task 1 — `PedantService` `Told` Kind Guard & Guaranteed `Ruled` Overwrite

### Exact Files & Changes

1. **`src/scribe/PedantService.mjs`**
   - Add `ToldKindError: 'Told resolution is only valid for secret leak findings.'` (and frozen constants for `'combine two facts'`, `'form'`, `'dimension'`, `Zero: 0`, `'string'`, `'Cannot file relation ruling without a target subject.'`, `'Cannot locate Pin entry for fact '`) in `PedantService.#Messages` / `PedantService.#Settings` as needed so touched lines have zero inline magic literals.
   - Extract two private helpers (2 callers each — zero single-caller private helpers):
     - `#resolveRelationTarget(state, existingFact)` (`@param {object} state`, `@param {object | undefined} existingFact`, `@returns {string}`, `@throws {Error}`): resolves `existingFact.target` via `ScribeKnowledge.survivor` or `existingFact.targetText` via `this.#findSubject`; throws `Error` if unresolved. Called lazily ONLY in Case C (non-`Fixed` `AddFact` for `RelationCategory`) and in the no-live-fact `else` branch for `RelationCategory`.
     - `#revokePinEntry(log, factId)` (`@param {object} log`, `@param {string} factId`, `@returns {void}`, `@throws {Error}`): locates the non-withdrawn `Operator` `Pin` entry matching `op.fact === factId` and calls `ScribeLogCore.revoke(log, pinEntry.sequence)`; throws `Error` if not found. Called in Case A's `existingFact.made` combine-collision fallback and in the empty-replacement `targetFact.made` removal branch.
   - In `resolveFinding(campaignId, findingId, options)`:
     - Inside `if (action === FindingStatus.Told)`, guard first:
       ```js
       if (finding.kind !== FindingKind.SecretLeak) {
         throw new RangeError(PedantService.#Messages.ToldKindError);
       }
       ```
     - Inside `if (trimmedReplacement !== null)` when `existingFact` has status `InForce`, `Disputed`, or `Reported`:
       - Capture `preEditScope = ScribeCategory.scope(existingFact)` and `preEditForm = ScribeReplay.decisionForm(state, existingFact)` before any mutation.
       - Track `let removedDueToCombine = false;`.
       - **Case A (`!reported && existingFact.text !== trimmedReplacement`):**
         - Attempt `EditFact`; if caught error message includes `'combine two facts'`:
           - If `!ScribeLogCore.unnamed(existingFact)`: file `RemoveFact` on `existingFact.id`, set `removedDueToCombine = true`.
           - Else if `existingFact.made`: call `this.#revokePinEntry(log, existingFact.id)`, set `removedDueToCombine = true`.
           - Else: re-throw `editError`.
         - Replay `state = ScribeReplay.run(log, order, null, fingerprints, null, null, messages)`.
       - **Case B (`isFixed = ScribeLogCore.categoryKind(existingFact.category) === ScribeCategory.Kind.Fixed`):**
         - Look up `refreshedFact = ScribeLogCore.lookup(state.facts, existingFact.id)`.
         - If `refreshedFact !== undefined && refreshedFact.status !== ScribeReplay.Status.Removed`: file `Pin` as today (preserving `keepsForm` for `Reported` `Build`).
         - Else if `removedDueToCombine`:
           - Compute `derivedReplacement = ScribeCategory.derive({ category: existingFact.category, text: trimmedReplacement })`.
           - Compute `pinScope`:
             - If `existingFact.category === ScribeCategory.Names.Build`:
               - If `derivedReplacement.form !== null`: `{ form: derivedReplacement.form, dimension: derivedReplacement.dimension }`.
               - Else: `{ ...preEditScope, ...(preEditScope.form == null && preEditForm !== null ? { form: preEditForm } : {}), ...(derivedReplacement.dimension !== null ? { dimension: derivedReplacement.dimension } : {}) }`.
             - Else: `preEditScope`.
           - File `Pin` on `{ type: ScribeLogCore.Ruling.Pin, subject: ScribeKnowledge.survivor(state, existingFact.subject), category: existingFact.category, ...pinScope, target: null, text: trimmedReplacement, hidden: Boolean(existingFact.hidden) }`.
       - **Case C (`!isFixed && (reported || removedDueToCombine)`):**
         - Resolve `resolvedSubjectId = ScribeKnowledge.survivor(state, existingFact.subject)`.
         - Resolve `relationTarget = existingFact.category === ScribeCategory.Settings.RelationCategory ? this.#resolveRelationTarget(state, existingFact) : null`.
         - If no `InForce` fact in `state.facts` already matches `(resolvedSubjectId, existingFact.category, ScribeCategory.sameScope(fact, existingFact), relationTarget, ScribeCategory.same(fact.text, trimmedReplacement))`, file `AddFact` with `{ type: ScribeLogCore.Ruling.AddFact, subject: resolvedSubjectId, category: existingFact.category, target: relationTarget, text: trimmedReplacement, hidden: Boolean(existingFact.hidden), cite: null, position: 0 }`.

2. **Tests (`tests/scribe.test.mjs`, `tests/http.test.mjs`)**
   - `Told` rejection: rejects `FindingStatus.Told` on `Contradiction` and `NameMismatch` with `RangeError` in `PedantService.resolveFinding`, and HTTP `400` via `POST /api/campaigns/:id/findings/:findingId/resolve` in `tests/http.test.mjs`; verifies `SecretLeak` `Told` still succeeds.
   - Guaranteed `Ruled` overwrite (persisted in `scribe_books` and visible via `scribeService.loadState` + `GET /api/campaigns/:id/memory`):
     - `Fixed` fact (`eyes`) overwritten with custom text and stays pinned against a later contradicting story turn.
     - Already-pinned (`made: true`) `Fixed` fact overwritten a second time (both normal edit and `'combine two facts'` collision).
     - `Moving` / `Multi` fact (`trait`, `condition`/`wearing`) overwritten with new text.
     - `Reported` non-`Fixed` fact overwritten with new text (was a silent no-op before).
     - `'combine two facts'` collision on a `Fixed` `Build` fact:
       - replacement names a new form while old fact had `dimension: 'height'` (e.g. `'12 feet long in dragon form'` replacing `'6 feet tall in human form'`) -> pinned `InForce` with `form: 'dragon', dimension: 'length'` (does NOT wipe `form` to `null` or keep `'height'`).
       - replacement omits form while old fact had inherited `form: 'human'` -> preserves `form: 'human'`.
     - Off-book relation (`target: null, targetText: ...`) normal `EditFact` still succeeds without throwing missing-target error.

### Verification Commands (Task 1)
- `node --test tests/scribe.test.mjs tests/http.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`

---

## Task 2 — Subject `aka` Deduplication, Prompt Tightening & Operation Filter Guards

### Exact Files & Changes

1. **`src/scribe/ScribeReplay.mjs`**
   - Add `Zero: 0` and `StringType: 'string'` to `ScribeReplay.Settings` (`:26-33`).
   - In `ScribeReplay.run` (`:1863-1886`):
     - Change `live` predicate on `book.mentions.get(id)` from `mention.fact === null || mention.fact.status === status.InForce || mention.fact.status === status.Replaced` to `mention.fact === null || mention.fact.status === status.InForce`.
     - Seed `seen = new Set()` with non-empty `ScribeText.normaliseName(...)` values for `declared.label` and `name`.
     - Deduplicate `offered` by trimmed value and `ScribeText.normaliseName(trimmed)`: push `trimmed` and add `normalized` to `seen` only when `normalized.length > settings.Zero && !seen.has(normalized)`.

2. **`src/scribe/ScribeAnalyzer.mjs`**
   - Update `aka` guidance line in both `PromptLines` (`:151`) and `NotesPromptLines` (`:223`) to:
     `'  aka (bare alternate name, full name, or nickname ONLY — no commentary, commas, semicolons, or usage notes, and never FULLER-expanded; put when or why they use a name in background or trait)'`

3. **`src/scribe/ScribeOperationFilter.mjs`**
   - Add frozen constants to `ScribeOperationFilter.Settings` (`:9-57`):
     - `AkaCategory: ScribeLogCore.Settings.AkaCategory`
     - `AkaChangeTypes: Object.freeze([ScribeAnswer.Type.Fact, ScribeAnswer.Type.Change])`
     - `AkaDisallowedPunctuationPattern: /[,;]/`
     - `WordSplitPattern: /\s+/`
     - `MaxAkaWords: 6`
     - `MaxAkaLength: 60`
   - Inside `candidateOps = operations.filter((operation) => ...)` (`:160-199`):
     - Block `Refine` on `aka`: when `operation.type === ScribeAnswer.Type.Refine`, return `false` if `operation.category === settings.AkaCategory` OR (`typeof operation.fact === types.String` && `ScribeLogCore.lookup(state.facts, operation.fact.trim().toUpperCase())?.category === settings.AkaCategory`).
     - Block invalid/prose-bloated `aka` / `Alias` strings: when `(settings.AkaChangeTypes.includes(operation.type) && operation.category === settings.AkaCategory)` (checking `operation.text`) OR `operation.type === ScribeAnswer.Type.Alias` (checking `operation.name`):
       - Return `false` if `typeof rawValue !== types.String`.
       - Compute `trimmed = rawValue.trim()`; return `false` if `trimmed.length === settings.Zero`, `settings.AkaDisallowedPunctuationPattern.test(trimmed)`, `trimmed.length > settings.MaxAkaLength`, or `trimmed.split(settings.WordSplitPattern).length > settings.MaxAkaWords`.

4. **Tests (`tests/scribe.test.mjs`)**
   - `ScribeReplay.run`:
     - Chained `aka` refinements (`F1 -> F2 -> F3`) yield only the final `InForce` text in `subject.aka` (zero `Replaced` duplicates).
     - Explicit `NAMES` (`Alias`) mentions (`mention.fact === null`) remain in `subject.aka`.
     - Case, whitespace, and `declared.label` duplicates deduplicate to one trimmed entry via `ScribeText.normaliseName`.
   - `ScribeOperationFilter.filter`:
     - Drops `Refine` targeting an `aka` fact when `operation.category === 'aka'`, when `category` is omitted/mismatched, and when `operation.fact` is lowercase/padded (`' f1 '`), including targeting an already-`Replaced` `aka` fact.
     - Drops `Fact`/`Change` (`category: 'aka'`) and `Alias` with non-string/empty value, commas, semicolons, `> 6` words, or `> 60` chars.
     - Preserves valid bare names and multi-word titles (`"Lord Frost"`, `"Frost Stormcrown"`, `"Sir Gareth of the Silver Vale"` — 6 words, <= 60 chars).
     - Confirms non-`aka` `Refine` / `Fact` operations are untouched.
   - `ScribeAnalyzer`: verifies both `PromptLines` and `NotesPromptLines` carry the updated bare-name `aka` rule.

### Verification Commands (Task 2)
- `node --test tests/scribe.test.mjs tests/book-pass.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`

---

## Task 3 — Findings Per-Kind Cards, Beat Inline Editor Width, Top `Book` Tab Indicator & Ledger Update

### Exact Files & Changes

1. **`public/components/InspectorDrawer.mjs`**
   - Update `InspectorDrawer.#Findings` (`:646-657`) with frozen constants (replacing `DismissAllVariant` with `GhostVariant`, adding kind values, badge labels, action values, labels, copy, accessibility, and tag/class constants; zero unused keys).
   - Update `InspectorDrawer.#SubTabCopy` (`:58-80`) to add `BookOutOfDateTitle: 'Memory out of date'`, `BookOutOfDateAriaLabel: 'Book — Memory out of date'`, `AriaLabel: 'aria-label'`, `AriaHidden: 'aria-hidden'`, `TitleAttr: 'title'`, `SpanTag: 'span'`, `WarningBadgeClass: 'is-warning'`.
   - Add two private helpers (2+ callers each):
     - `#getFindingReplacementValue(finding)` (`@param {object} finding`, `@returns {string}`): returns `this.#findingsData.replacements.get(finding.id)` if present, else `typeof finding.quote === InspectorDrawer.#Findings.StringType ? finding.quote : InspectorDrawer.#EmptyText`. Called during input init and `Override book` / `Add alias` submit handlers.
     - `#resolveFindingCard(findingId, payload, options = {})` (`@param {string} findingId`, `@param {object} payload`, `@param {{clearReplacement?: boolean}} [options]`, `@returns {Promise<void>}`): shared resolving-lock / `this.render()` / `try-catch-finally` runner across all finding action buttons; deletes `findingId` from `this.#findingsData.replacements` inside `try` after `await onResolveFinding(...)` resolves when `clearReplacement === true`.
   - Refactor the findings card loop (`:4488-4623`) per Fork 5 Spec §1.4:
     - Replace inline card/badge literals with `#Findings` constants and trim structured fields (`subjectName`, `category`, `bookText`, `quote`, `summary`, `factId`, `speakerCharacterId`) via `#trimFindingText`.
     - Dispatch card header, title, detail lines, controls, and actions by `switch (finding.kind)` with explicit `case KindSecretLeak:`, `case KindNameMismatch:`, `case KindContradiction: default:`:
       - **`contradiction` / default:** `[Contradiction]` + `category` header, `subjectName` title (fallback `summary`), `Book:` + `Story:` details, `#buildField(OverrideInputLabel, replacementInput)` pre-filled via `#getFindingReplacementValue(finding)`, `OverrideHelperNote`, action row: `Keep book` (`ghost`, compact -> `{ action: 'dismissed' }`, `clearReplacement: true`) left, `Override book` (`primary`, compact -> `{ action: 'ruled', replacementText: trimmed.length > 0 ? trimmed : null }`, `clearReplacement: true`) right. No `They were told`.
       - **`secret_leak`:** `[Secret Leak]` + `category` header, `summary` title (fallback `subjectName`), `Book:` + `Story:` details, no replacement input and no `Override book`. Resolve speaker name from `this.#sceneCast` then `this.#castData.items` (`${name} was told`, fallback `'They were told'`). `ToldHelperNote`. Action row: `Dismiss` (`ghost`, compact -> `{ action: 'dismissed' }`) left, `${name} was told` (`primary`, compact, `disabled: !canTell` with trimmed `factId`/`speakerCharacterId` -> guards `!canTell`, `{ action: 'told' }`) right.
       - **`name_mismatch`:** `[Name Mismatch]` header only (omits `'aka'`), `"${quote}" -> ${subjectName}?` title (fallback `summary`), omits `Book:`/`Quote:`/`Story:` details, `#buildField(AliasInputLabel, replacementInput)` pre-filled via `#getFindingReplacementValue(finding)`, `AliasHelperNote`, action row: `Dismiss` (`ghost`, compact -> `{ action: 'dismissed' }`, `clearReplacement: true`) left, `Add alias` (`primary`, compact, `disabled: isResolving || initialValue.trim().length === 0` -> guards `trimmed.length === 0` inside `onClick`, `{ action: 'ruled', replacementText: trimmed }`, `clearReplacement: true`) right. On `input`, store draft and update `addAliasBtn.disabled` directly without calling `this.render()`. No `They were told`.
   - In **`src/scribe/PedantService.mjs`** (Fork 5 Spec §2.1): shorten `Contradiction` summary to `` `Contradicts ${owner.label} (${fact.category})` `` and `SecretLeak` summary to `` `${speakerSubject.label} may have leaked ${owner.label} (${fact.category})` `` (leaving `NameMismatch` unchanged).
   - Update `#applyBookBadgeContent(bookButton)` (`:6700-6714`):
     - When `bookAlertCount > 0`: warning badge count, `removeAttribute('title')`, `removeAttribute('aria-label')`.
     - Else when `this.#memoryData.dirty`: append `<span class="pending-dot" aria-hidden="true"></span>`, set `title="Memory out of date"` and `aria-label="Book — Memory out of date"`.
     - Else: label only, clear `title` and `aria-label`.

2. **`public/components/ChatView.mjs`**
   - Add `static #TurnCardEditingClass = 'turn-card-editing';` and bump `static #EditTextareaRows = 7;` (`:126`).
   - Multi-beat loop (`:786-846`): compute `isEditingBeat = this.#editingTurnId === turn.id && this.#editingBeatIndex === beatIndex`; push `#TurnCardEditingClass` onto `cardClasses` when `isEditingBeat`; append `header` only when `beatIndex === ChatView.#Zero || !isEditingBeat`; omit `editTrigger` from `header` when `isEditingBeat`.
   - Solo/single-beat branch (`:848-893`): compute `isEditingTurn = this.#editingTurnId === turn.id`; include `#TurnCardEditingClass` in `turnCard.className` when `isEditingTurn`; omit `editTrigger` from `header` when `isEditingTurn` (keeping `metaLeft`).

3. **`public/styles.css`**
   - Add `.turn-card.turn-card-editing { width: 100%; }` (after `.turn-card.beat-card-narrator` rules around `:1079`).
   - Add `.inline-editor textarea.field-control { min-height: 140px; line-height: 1.55; }` (after `.inline-editor` around `:1524`).
   - Add `overflow: hidden;` to `.tab-btn` (`:1833-1851`).

4. **Tests (`tests/ui.test.mjs`)**
   - Update `DISMISS_ALL_FINDINGS_UI_SUITE` (`:25169, 25386`) to click `Keep book` on `contradiction` cards; verify `TaskThreeHudAndSheetSuite` (`:34608-34623`) passes.
   - Add break-it UI tests covering:
     - Per-kind findings cards (`contradiction` pre-fill / immediate submit / edited submit / cleared -> `null` / `Keep book` -> `dismissed` / no `They were told`; `secret_leak` speaker-named `was told` + fallback + disabled when missing `factId`/`speakerCharacterId` + no input / no `Override book`; `name_mismatch` pre-fill + dynamic `Add alias` disable on empty without re-render + `onClick` empty guard + no `They were told`; failed resolve preserves draft).
     - `ChatView` inline editor width class `.turn-card-editing`, `rows === 7`, hidden `Edit` button / omitted empty continuation header during edit, and cleanup on `Cancel` / `Save` across NPC beat, continuation beat, player bubble, and solo turn.
     - CSS assertions for `.turn-card.turn-card-editing`, `.inline-editor textarea.field-control`, and `.tab-btn` `overflow: hidden`.
     - Top `#drawer-tab-book` `.pending-dot` + `title`/`aria-label` when dirty and `bookAlertCount === 0` (while `#drawer-subtab-memory` keeps `Out of date` pill), warning count precedence clearing attributes, and clean-state cleanup.

5. **Ledger (`docs/MAJOR-TASKS-LEDGER.md`)**
   - Append completed entry for the 2026-12-14 Findings Actions, Beat Inline Editor, Book Tab Indicator & Alias Hygiene pass before hand-off.

### Verification Commands (Task 3)
- `node --test tests/ui.test.mjs`
- Full sweep: `node --test tests/*.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`
