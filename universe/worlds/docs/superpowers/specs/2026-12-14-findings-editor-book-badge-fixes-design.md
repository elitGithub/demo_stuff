# Findings Actions, Beat Inline Editor Width, Book Tab Indicator & Alias Hygiene Design Spec

Date: 2026-12-14
Scope: `universe/worlds`
Status: Approved (revised after builder review)

## Summary

Fixes four live playtest UI, resolution, and Scribe-book defects reported on 2026-12-14:

1. **Findings card copy, actions & override flow (`InspectorDrawer.mjs`, `PedantService.mjs`):**
   - `PedantService.checkTurn` baked `fact.text` into `summary` (`Contradicts ${owner.label}'s ${fact.category}: book states "${fact.text}"`), and `InspectorDrawer` rendered `finding.summary` AND `Book: ${finding.bookText}` back-to-back — printing the full book fact twice verbatim, repeating `subjectName` after the header row, and producing broken plural possessives (`The Seven Raiders's feature`). `name_mismatch` cards likewise duplicated `subjectName` and `quote` across `summary`, `Book:`, and `Quote:`.
   - `InspectorDrawer` rendered `They were told` on every finding kind (`contradiction`, `secret_leak`, `name_mismatch`) and enabled it whenever `factId` and `speakerCharacterId` existed. Because `PedantService` populates both on public-fact contradictions, clicking `They were told` on a `Contradiction` always failed with `RangeError: Fact ... is already known to everyone`.
   - On `Contradiction` cards, `Dismiss` did not state that it preserves the Scribe Book, and the empty `"Optional replacement text for Override book"` box silently deleted the fact when left blank rather than showing or applying the story's quote.
   - In `PedantService.resolveFinding`, two `ruled` replacement edge cases could leave the Scribe Book without the replacement value (or unpinned): `Reported` non-`Fixed` facts skipped both `EditFact` and `Pin`, and `EditFact` falling back to `RemoveFact` on `'combine two facts'` skipped `Pin` / `AddFact`.
2. **Squished beat inline editor (`ChatView.mjs`, `styles.css`):**
   - `.turn-card.beat-card-npc`, `.beat-card-walkon`, and `.beat-card-player` use `align-self` + `max-width` without `width: 100%`. Swapping beat prose for `.inline-editor` shrank the card to the `<textarea>`'s ~20-column intrinsic width (`rows = 4`, `min-height: 84px`), clipping multi-line beats while leaving a disabled `Edit` button floating in the header.
3. **Top `Book` tab `Out of date` overflow (`InspectorDrawer.mjs`, `styles.css`):**
   - `.tab-btn` divides the top drawer tab bar into 5 equal `flex: 1 1 0; min-width: 0; white-space: nowrap` cells (~75px wide). `#applyBookBadgeContent` placed the full `Out of date` pill (~80px) beside `Book`, overflowing across both `World` and `Settings` and repeating the same label already shown on the `Memory` subtab and `Memory (Book)` card header.
4. **Repeated / prose-bloated subject `aka` aliases (`ScribeReplay.mjs`, `ScribeAnalyzer.mjs`, `ScribeOperationFilter.mjs`):**
   - `ScribeReplay.run` kept `status.Replaced` `aka` facts inside `subject.aka` and deduplicated case-sensitively, so every `FULLER:` refinement of an `aka` fact accumulated every superseded version (`Frost Stormcrown`, `Frost Stormcrown, the name he gives strangers`, `Frost Stormcrown, the name he gives strangers; also gives the short name Frost on the road`), wasting prompt tokens across Scribe, Pedant, and Memory UI.
   - `ScribeAnalyzer` prompts did not forbid explanatory prose or `FULLER:` commentary on `aka`, and `ScribeOperationFilter` had no deterministic guard against `Refine` on `aka` or prose-bloated alias strings.

---

## Locked Operator Rulings (2026-12-14)

- **Fork 1 — Contradiction "book is right" (Option A):** Restrict `They were told` to `secret_leak` findings only (both UI and `PedantService`). On `Contradiction`, present two actions: `Keep book` (resolves as `dismissed`, leaving the Scribe Book untouched with no extra ruling) and `Override book` (resolves as `ruled`).
- **Fork 2 — Contradiction override text input (Option 1):** Pre-fill the override input with `finding.quote`, clearly labeled (`Replacement book fact (leave empty to remove)`), and guarantee that submitting any non-empty value (pre-filled or edited) actually overwrites the Scribe Book fact.
- **Fork 3 — Top `Book` tab out-of-date indicator (Option A):** Replace the `Out of date` pill on the top-level `Book` tab with the existing 8px amber `.pending-dot` (with tooltip + `aria-label`), keeping the full `Out of date` pill on the `Memory` subtab and `Memory (Book)` header.
- **Fork 4 — Subject `aka` alias repetition & prose bloat (Option A):** Exclude `status.Replaced` `aka` facts from `subject.aka` and deduplicate via `ScribeText.normaliseName` in `ScribeReplay`; tighten `ScribeAnalyzer` prompts to require bare names/nicknames only; add deterministic `aka` guards in `ScribeOperationFilter` blocking `Refine` on `aka` and prose-bloated `aka` / `Alias` values.
- **Fork 5 — Findings card copy & deduplication (Option A):** Format findings cards in `InspectorDrawer` from structured fields (`subjectName`, `category`, `bookText`, `quote`) so both existing DB rows and new rows render without duplicated book text, redundant `Book:`/`Quote:` lines on `name_mismatch`, or mangled possessives; trim `PedantService` `summary` strings for new `contradiction` and `secret_leak` rows to concise `<Subject> (<category>)` phrasing with no duplicated `book states "..."`.

---

## Anti-Goals (A Build That Does Any of These Fails)

- Adding database columns, migrations, or changing the `/api/campaigns/:id/findings/:findingId/resolve` HTTP schema (`{ action, replacementText }`).
- Filing a `Pin` or any Scribe ruling on `Keep book` (`action: 'dismissed'` must remain a pure status update on `findings`).
- Using inline `style` attributes or raw color values in JS templates (use CSS classes and tokens in `public/styles.css`).
- Re-rendering the entire `InspectorDrawer` on every keystroke inside a finding replacement input (breaks input focus and caret position).
- Dropping the numeric `bookAlertCount` (`findings.total + brainWaiting`) warning badge on the top `Book` tab when alerts exist.
- Removing or changing the `Out of date` pill on the `Memory` subtab (`#drawer-subtab-memory`) or `Memory (Book)` section header.
- Blocking operator-filed `aka` rulings (`Tell Scribe` / `PedantService` `Add alias` / `CardFiling`) — the prose-bloat filter applies only inside `ScribeOperationFilter.filter` (LLM Scribe and Book Pass operations).
- Dropping explicit `NAMES` (`Alias`) mentions (`mention.fact === null`) from `subject.aka` during `ScribeReplay.run`.
- Leaving legacy DB `contradiction` rows rendering duplicated `book states "..."` text in `InspectorDrawer` (UI formatting must use structured fields rather than printing `finding.summary` verbatim on `contradiction` cards when `subjectName` is present).
- Breaking minimal test fixtures that pass `{ id, kind: 'contradiction', summary }` without `subjectName` or `category` (must fall back cleanly to `finding.summary`).

---

## Component Design

### 1. Per-Kind Findings Cards (`public/components/InspectorDrawer.mjs`)

1. **Constants (`InspectorDrawer.#Findings`):**
   - Replace ad-hoc string literals in the Findings renderer with frozen constants on `InspectorDrawer.#Findings` (zero unused constants):
     - Kind values: `KindContradiction: 'contradiction'`, `KindSecretLeak: 'secret_leak'`, `KindNameMismatch: 'name_mismatch'`.
     - Kind badge labels: `ContradictionBadgeLabel: 'Contradiction'`, `SecretLeakBadgeLabel: 'Secret Leak'`, `NameMismatchBadgeLabel: 'Name Mismatch'`.
     - Action values: `ActionDismissed: 'dismissed'`, `ActionTold: 'told'`, `ActionRuled: 'ruled'`.
     - Button labels: `KeepBookLabel: 'Keep book'`, `DismissLabel: 'Dismiss'`, `OverrideButtonLabel: 'Override book'`, `AddAliasButtonLabel: 'Add alias'`, `FallbackToldLabel: 'They were told'`, `ToldLabelSuffix: ' was told'`, `WorkingLabel: 'Working...'`.
     - Copy & accessibility:
       - `OverrideInputLabel: 'Replacement book fact (leave empty to remove)'`
       - `OverridePlaceholder: 'Leave empty to remove the book fact'`
       - `OverrideHelperNote: 'Keep book leaves the Scribe Book as-is. Override book writes the value above into the book (or removes the fact if empty).'`
       - `AliasInputLabel: 'Alias to add to book'`
       - `AliasPlaceholder: 'Enter alias to add'`
       - `AliasHelperNote: 'Dismiss ignores the misspelling. Add alias records the value above as a known name.'`
       - `ToldHelperNote: 'Records that this speaker already knew the hidden fact.'`
       - `ReplacementInputIdPrefix: 'finding-replacement-'`
       - `BookPrefix: 'Book: '`, `StoryPrefix: 'Story: '`
       - `MisspellingQuoteOpen: '"'`, `MisspellingArrow: '" -> '`, `MisspellingQuestion: '?'`
       - `SpanTag: 'span'`, `ItemMetaClass: 'item-meta'`, `ItemTitleClass: 'item-title'`, `StringType: 'string'`, `InputTag: 'input'`, `InputTypeText: 'text'`, `FieldControlClass: 'field-control'`, `InputEvent: 'input'`, `ActionRowEndClass: 'action-row-end'`, `CardClass: 'item-card'`, `CardListClass: 'card-list'`, `WarningBadgeClass: 'is-warning'`, `KindLabelContradiction: 'Contradiction'`, `KindLabelSecretLeak: 'Secret Leak'`, `KindLabelNameMismatch: 'Name Mismatch'`
       - `PrimaryVariant: 'primary'`, `GhostVariant: 'ghost'` (reuse `GhostVariant` on `Dismiss all` too instead of keeping a duplicate `DismissAllVariant`).
   - Reuse existing `this.#buildField(labelText, controlElement)` (`InspectorDrawer.mjs:5703-5714`) to wrap labeled inputs (it creates `<div class="field-group"><label class="field-label" for="...">...</label><control></div>` using `controlElement.id`).

2. **Replacement draft map lifecycle (`this.#findingsData.replacements`):**
   - `setFindingsPage` (`InspectorDrawer.mjs:1507-1514`) already prunes `this.#findingsData.replacements` keys missing from non-append pages; keep that intact.
   - Helper `this.#getFindingReplacementValue(finding)` (called in both input initialization and `Override book` / `Add alias` submit handlers — 2+ callers):
     - If `this.#findingsData.replacements.has(finding.id)`, return `this.#findingsData.replacements.get(finding.id)`.
     - Otherwise return `typeof finding.quote === 'string' ? finding.quote : InspectorDrawer.#EmptyText`.
   - This guarantees clicking `Override book` immediately (without editing) submits the pre-filled `finding.quote`, typing custom text submits the typed text, and explicitly clearing the box stores `''` in `replacements` and submits `replacementText: null` (remove fact).

3. **Shared finding-resolution runner (`this.#resolveFindingCard(findingId, payload, { clearReplacement = false } = {})`):**
   - Extracts the repeated resolving-lock / error-handling / re-render try-finally block currently duplicated across finding action buttons into one private helper with 4+ action call sites.
   - When `clearReplacement` is `true`, `this.#findingsData.replacements.delete(findingId)` runs inside `try` *after* `await this.#callbacks.onResolveFinding(findingId, payload)` resolves (never in `finally`), so a failed request preserves the user's draft text.

4. **Per-kind card layout (dispatched via `switch (finding.kind)` with explicit `case KindSecretLeak:`, `case KindNameMismatch:`, `case KindContradiction: default:` so all three kind constants are referenced):**
   - **Structured header, title & detail lines (eliminates duplicated book text on both existing DB rows and newly inserted rows):**
     - Safely trim `subjectName`, `category`, `bookText`, `quote`, `summary` (treating non-strings or whitespace-only strings as empty).
     - **`contradiction` (and any unknown fallback kind):**
       - `headRow`: kind badge (`Contradiction`) + `category` as `.item-meta` on the right when non-empty (avoids repeating `subjectName` in both header and title).
       - Title (`.item-title`): `subjectName` when non-empty (e.g. `The Seven Raiders`), falling back to `summary` only when `subjectName` is empty (preserves minimal test fixtures). Never prints legacy `Contradicts ...: book states "..."` when `subjectName` is present.
       - Detail lines: render `Book: ${bookText}` (when `bookText` non-empty) and `Story: ${quote}` (when `quote` non-empty).
       - Creates `<input id="finding-replacement-<id>" type="text" class="field-control">` initialized via `#getFindingReplacementValue(finding)`, with `placeholder = OverridePlaceholder`, `disabled = isResolving`, and an `input` listener updating `this.#findingsData.replacements.set(finding.id, replacementInput.value)`; appends `this.#buildField(OverrideInputLabel, replacementInput)`.
       - Renders `OverrideHelperNote`.
       - Action row (non-destructive left, primary save right):
         - `Keep book` (`ghost`, compact) -> `{ action: 'dismissed' }` (`clearReplacement: true`).
         - `Override book` (`primary`, compact) -> `{ action: 'ruled', replacementText: trimmed.length > 0 ? trimmed : null }` (`clearReplacement: true`).
       - Does **not** render `They were told`.
     - **`secret_leak`:**
       - `headRow`: kind badge (`Secret Leak`) + `category` as `.item-meta` on the right when non-empty.
       - Title (`.item-title`): `summary` when non-empty (already identifies the speaker even for walk-on speakers absent from `#castData`), falling back to `subjectName` when `summary` is empty.
       - Detail lines: render `Book: ${bookText}` (when `bookText` non-empty) and `Story: ${quote}` (when `quote` non-empty).
       - Does **not** render the replacement input or `Override book`.
       - Resolves speaker display name when `typeof finding.speakerCharacterId === 'string' && finding.speakerCharacterId.length > 0` by searching `this.#sceneCast` then `this.#castData.items`; if `typeof speaker?.name === 'string' && speaker.name.trim().length > 0`, button label is `${speaker.name.trim()} was told`, otherwise `'They were told'`.
       - Renders `ToldHelperNote`.
       - Action row:
         - `Dismiss` (`ghost`, compact) -> `{ action: 'dismissed' }`.
         - `${name} was told` / `They were told` (`primary`, compact, `disabled: !canTell` where `canTell = Boolean(finding.factId && finding.speakerCharacterId)`) -> `{ action: 'told' }`.
     - **`name_mismatch`:**
       - `headRow`: kind badge (`Name Mismatch`) only (omits internal `'aka'` category meta).
       - Title (`.item-title`): `"${quote}" -> ${subjectName}?` when both `quote` and `subjectName` are non-empty, falling back to `summary` otherwise.
       - Detail lines: **omit** `Book:` and `Quote:` (both values are already in the title, and `quote` is pre-filled in the alias input right below).
       - Creates `<input id="finding-replacement-<id>" type="text" class="field-control">` initialized via `#getFindingReplacementValue(finding)`, with `placeholder = AliasPlaceholder` and `disabled = isResolving`; appends `this.#buildField(AliasInputLabel, replacementInput)`.
       - Renders `AliasHelperNote`.
       - Action row:
         - `Dismiss` (`ghost`, compact) -> `{ action: 'dismissed' }` (`clearReplacement: true`).
         - `Add alias` (`primary`, compact, initially `disabled: isResolving || initialValue.trim().length === 0`) -> guards `if (trimmed.length === 0) return;` inside `onClick` (so programmatic/`FakeElement` clicks while disabled cannot fall through to `PedantService`'s `finding.quote` fallback), then resolves `{ action: 'ruled', replacementText: trimmed }` (`clearReplacement: true`).
       - In the `name_mismatch` input's `input` listener, update `this.#findingsData.replacements.set(finding.id, replacementInput.value)` and toggle `addAliasBtn.disabled = isResolving || replacementInput.value.trim().length === 0` directly without re-rendering the drawer.
       - Does **not** render `They were told`.

### 2. Concise Finding Summaries, Guaranteed Book Overwrite & `Told` Kind Guard (`src/scribe/PedantService.mjs`)

1. **Concise `summary` formatting on new findings (`PedantService.checkTurn`):**
   - `Contradiction` (`PedantService.mjs:813`): change `summary` from `` `Contradicts ${owner.label}'s ${fact.category}: book states "${fact.text}"` `` to `` `Contradicts ${owner.label} (${fact.category})` `` so API responses and newly stored rows do not duplicate `fact.text` or mangle plural possessives.
   - `SecretLeak` (`PedantService.mjs:889`): change `summary` from `` `${speakerSubject.label} may have leaked ${owner.label}'s ${fact.category}` `` to `` `${speakerSubject.label} may have leaked ${owner.label} (${fact.category})` `` to avoid broken plural possessives (`The Seven Raiders's`).
   - `NameMismatch` (`PedantService.mjs:1002`): keep `` `"${cleanedWritten}" may be a misspelling of ${subject.label}` ``.

2. **`Told` kind guard:**
   - In `resolveFinding`, inside `if (action === FindingStatus.Told)`, first check:
     ```js
     if (finding.kind !== FindingKind.SecretLeak) {
       throw new RangeError(PedantService.#Messages.ToldKindError);
     }
     ```
     adding `ToldKindError: 'Told resolution is only valid for secret leak findings.'` to `PedantService.#Messages` (`PedantService.mjs:132`). `Router.mjs` (`lines 3120-3123`) already maps `RangeError` from `resolveFinding` to HTTP `400`.

3. **Guaranteed book overwrite for non-empty `replacementText`:**
   - Extract shared helper `this.#resolveRelationTarget(state, existingFact)` (called lazily ONLY when filing a relation `AddFact` in Case C and in the no-live-fact `else` branch — 2 callers — never eagerly before `EditFact`, so editing an off-book `targetText` relation still succeeds).
   - Extract shared helper `this.#revokePinEntry(log, factId)` (called both in the empty-replacement `targetFact.made` removal path at `lines 1228-1239` and in Case A's `made` `'combine two facts'` fallback — 2 callers).
   - When `trimmedReplacement !== null` and `existingFact` is found with status `InForce`, `Disputed`, or `Reported`:
     - Capture `preEditScope = ScribeCategory.scope(existingFact)` and `preEditForm = ScribeReplay.decisionForm(state, existingFact)` *before* any `EditFact` / `RemoveFact` mutation so inherited `Build` forms are not lost.
     - **Case A (`!reported && existingFact.text !== trimmedReplacement`):**
       - Run `EditFact` as today; if it throws `'combine two facts'`:
         - When `!ScribeLogCore.unnamed(existingFact)`: run `RemoveFact` and replay (`removedDueToCombine = true`).
         - When `existingFact.made`: revoke its `Pin` entry via `this.#revokePinEntry(log, existingFact.id)` and replay (`removedDueToCombine = true`).
         - Otherwise re-throw `editError`.
     - **Case B (Post-edit guarantee for `Fixed` categories):**
       - Determine `isFixed = ScribeLogCore.categoryKind(existingFact.category) === ScribeCategory.Kind.Fixed`.
       - If `isFixed`:
         - If `refreshedFact !== undefined && refreshedFact.status !== ScribeReplay.Status.Removed`, file `Pin` exactly as today (keeping `keepsForm` handling for `Build`).
         - Else if `removedDueToCombine`: compute `derivedReplacement = ScribeCategory.derive({ category: existingFact.category, text: trimmedReplacement })`. When `existingFact.category === ScribeCategory.Names.Build`: if `derivedReplacement.form !== null`, set `pinScope = { form: derivedReplacement.form, dimension: derivedReplacement.dimension }` (preserving explicit replacement form and its own dimension rather than dropping `form` while leaving `dimension`, which would cause `ScribeCategory.derive` to force `form: null`); otherwise start from `{ ...preEditScope }`, set `pinScope.form = preEditForm` when `pinScope.form == null && preEditForm !== null`, and set `pinScope.dimension = derivedReplacement.dimension` when `derivedReplacement.dimension !== null`. For non-`Build` `Fixed` categories, `pinScope = preEditScope`. File `Pin` on `(ScribeKnowledge.survivor(state, existingFact.subject), existingFact.category, ...pinScope, text: trimmedReplacement, hidden: Boolean(existingFact.hidden))` so the book is guaranteed to hold `trimmedReplacement` as the pinned `InForce` fact.
     - **Case C (Post-edit guarantee for non-`Fixed` categories):**
       - If `!isFixed` and (`reported` OR `removedDueToCombine`):
         - Compute `resolvedSubjectId = ScribeKnowledge.survivor(state, existingFact.subject)`.
         - Lazily resolve `relationTarget = existingFact.category === ScribeCategory.Settings.RelationCategory ? this.#resolveRelationTarget(state, existingFact) : null`.
         - Check whether any fact in `state.facts` already satisfies: `fact.subject === resolvedSubjectId && fact.status === ScribeReplay.Status.InForce && fact.category === existingFact.category && ScribeCategory.sameScope(fact, existingFact) && fact.target === relationTarget && ScribeCategory.same(fact.text, trimmedReplacement)`.
         - If not, file `ScribeLogCore.rule(log, state, { type: ScribeLogCore.Ruling.AddFact, subject: resolvedSubjectId, category: existingFact.category, target: relationTarget, text: trimmedReplacement, hidden: Boolean(existingFact.hidden), cite: null, position: 0 })` so the replacement value is guaranteed to be present in the Scribe Book.
   - No-live-fact branch (`else` at line 1182) and empty-replacement removal branch (`else if (finding.factId)` at line 1223) remain intact.

### 3. Beat Inline Editor Width & Height (`public/components/ChatView.mjs`, `public/styles.css`)

1. **`ChatView.mjs`:**
   - Add `static #TurnCardEditingClass = 'turn-card-editing';`.
   - Increase `static #EditTextareaRows = 7;` (up from `4`).
   - Multi-beat rendering loop (`ChatView.render`):
     - Compute `const isEditingBeat = this.#editingTurnId === turn.id && this.#editingBeatIndex === beatIndex;`.
     - When `isEditingBeat`, push `ChatView.#TurnCardEditingClass` onto `cardClasses`.
     - Append `header` only when `beatIndex === ChatView.#Zero || !isEditingBeat`; omit `editTrigger` from `header` when `isEditingBeat`.
   - Single-beat / solo turn rendering branch (`ChatView.render`):
     - Compute `const isEditingTurn = this.#editingTurnId === turn.id;`.
     - When `isEditingTurn`, include `ChatView.#TurnCardEditingClass` in `turnCard.className` and omit `editTrigger` from `header` (keeping `metaLeft`).

2. **`public/styles.css`:**
   - Add:
     ```css
     .turn-card.turn-card-editing {
       width: 100%;
     }
     ```
     Because `.beat-card-npc` / `.beat-card-walkon` (`max-width: 94%`, desktop `85%`), `.beat-card-player` (`max-width: 92%`, desktop `78%`), and `.beat-card-narrator` (`max-width: 94%`, desktop `85%`) already declare `max-width`, `width: 100%` expands the editing card smoothly to its full permitted bubble width without exceeding it.
   - Add:
     ```css
     .inline-editor textarea.field-control {
       min-height: 140px;
       line-height: 1.55;
     }
     ```

### 4. Top `Book` Tab Out-of-Date Indicator (`public/components/InspectorDrawer.mjs`, `public/styles.css`)

1. **`InspectorDrawer.mjs`:**
   - Add frozen constants to `InspectorDrawer.#SubTabCopy`:
     - `BookOutOfDateTitle: 'Memory out of date'`
     - `BookOutOfDateAriaLabel: 'Book — Memory out of date'`
     - `AriaLabel: 'aria-label'`
     - `TitleAttr: 'title'`
   - Update `InspectorDrawer.#applyBookBadgeContent(bookButton)`:
     - When `bookAlertCount > 0`: append `this.#buildBadge(String(bookAlertCount), 'is-warning')`; clear `title` and `aria-label` via `removeAttribute`.
     - Else when `this.#memoryData.dirty`: create `<span class="pending-dot" aria-hidden="true"></span>` and append it; set `bookButton.setAttribute('title', InspectorDrawer.#SubTabCopy.BookOutOfDateTitle)` and `bookButton.setAttribute('aria-label', InspectorDrawer.#SubTabCopy.BookOutOfDateAriaLabel)`.
     - Else: label only; clear `title` and `aria-label` via `removeAttribute`.
   - Leave `#drawer-subtab-memory` (`Out of date` badge) and `Memory (Book)` heading (`Memory out of date` badge) unchanged.

2. **`public/styles.css`:**
   - Add `overflow: hidden;` to `.tab-btn` as a defensive guard so no tab content can bleed across sibling borders on narrow viewports.

### 5. Subject `aka` Alias Deduplication & Prose-Bloat Guard (`src/scribe/ScribeReplay.mjs`, `src/scribe/ScribeAnalyzer.mjs`, `src/scribe/ScribeOperationFilter.mjs`)

1. **`ScribeReplay.mjs` (`lines 1863-1886`):**
   - Change the `live` predicate when collecting `book.mentions.get(id)` from:
     `mention.fact === null || mention.fact.status === status.InForce || mention.fact.status === status.Replaced`
     to:
     `mention.fact === null || mention.fact.status === status.InForce`
     so superseded (`Replaced`) `aka` facts are never retained in `subject.aka` (retroactively cleaning existing campaigns on replay), while explicit `NAMES` (`Alias`) mentions (`mention.fact === null`) remain preserved.
   - Deduplicate `aka` case-insensitively and whitespace/punctuation-insensitively using `ScribeText.normaliseName`:
     - Seed `seen` with non-empty `ScribeText.normaliseName(...)` of `declared.label` and `name`.
     - For each `text` in `offered`, trim (`typeof text === 'string' ? text.trim() : settings.Nothing`), compute `normalized = trimmed.length > settings.Zero ? ScribeText.normaliseName(trimmed) : settings.Nothing`, and push `trimmed` only when `normalized.length > settings.Zero && !seen.has(normalized)`.
     - Add `Zero: 0` and `StringType: 'string'` to `ScribeReplay.Settings` (no magic literals).

2. **`ScribeAnalyzer.mjs` (`lines 151, 223`):**
   - Update the `aka` category description in both `PromptLines` and `NotesPromptLines` to:
     `'  aka (bare alternate name, full name, or nickname ONLY — no commentary, commas, semicolons, or usage notes, and never FULLER-expanded; put when or why they use a name in background or trait)'`

3. **`ScribeOperationFilter.mjs`:**
   - Add frozen constants on `ScribeOperationFilter.Settings`:
     - `AkaCategory: ScribeLogCore.Settings.AkaCategory`
     - `AkaChangeTypes: Object.freeze([ScribeAnswer.Type.Fact, ScribeAnswer.Type.Change])`
     - `AkaDisallowedPunctuationPattern: /[,;]/`
     - `WordSplitPattern: /\s+/`
     - `MaxAkaWords: 6`
     - `MaxAkaLength: 60`
   - Inside `candidateOps = operations.filter(...)`:
     - **Block `Refine` on `aka`:** When `operation.type === ScribeAnswer.Type.Refine`, drop the operation if `operation.category === settings.AkaCategory` OR if `typeof operation.fact === types.String` and `ScribeLogCore.lookup(state.facts, operation.fact.trim().toUpperCase())?.category === settings.AkaCategory` (`ScribeLogCore.lookup` uses strict `item.id === id` against uppercase IDs and resolves any fact ID in `state.facts`, including already-`Replaced` facts).
     - **Block prose-bloated `aka` / `Alias` strings:** When `(settings.AkaChangeTypes.includes(operation.type) && operation.category === settings.AkaCategory)` (checking `operation.text`) OR `operation.type === ScribeAnswer.Type.Alias` (checking `operation.name`), drop the operation if `typeof rawValue !== types.String`, OR if `trimmed = rawValue.trim()`:
       - is empty, OR
       - matches `settings.AkaDisallowedPunctuationPattern` (contains `,` or `;`), OR
       - has `trimmed.length > settings.MaxAkaLength`, OR
       - has `trimmed.split(settings.WordSplitPattern).length > settings.MaxAkaWords`.

### 6. Ledger Update (`docs/MAJOR-TASKS-LEDGER.md`)

- Record this completed polish pass in `universe/worlds/docs/MAJOR-TASKS-LEDGER.md` before final hand-off.

---

## Verification & Break-It Tests

1. **Findings UI tests (`tests/ui.test.mjs`):**
   - `Contradiction` card renders `[Contradiction]` + `category` in header, `subjectName` as `.item-title` (even when `finding.summary` contains legacy `Contradicts ...: book states "..."` text), `Book: <bookText>` and `Story: <quote>` with zero duplication of `bookText`, falls back to `finding.summary` when `subjectName` is absent, renders `Keep book` + `Override book`, pre-fills input with `finding.quote`, shows `Replacement book fact (leave empty to remove)` label, and does **not** render `They were told`.
   - Clicking `Override book` immediately without editing sends `{ action: 'ruled', replacementText: finding.quote }`.
   - Editing the input to a custom value sends `{ action: 'ruled', replacementText: '<custom>' }`.
   - Clearing the input to empty/whitespace sends `{ action: 'ruled', replacementText: null }`.
   - Clicking `Keep book` sends `{ action: 'dismissed' }`.
   - `Secret Leak` card renders `[Secret Leak]` + `category` in header, `finding.summary` as `.item-title`, `Book:` and `Story:` lines, `Dismiss` + `<SpeakerName> was told` (falling back to `They were told` when speaker is not in cast lists), renders **no** replacement input and **no** `Override book`, and disables the told button if `factId` or `speakerCharacterId` is missing.
   - `Name Mismatch` card renders `[Name Mismatch]` without `'aka'` category meta, `"<quote>" -> <subjectName>?` as `.item-title`, omits redundant `Book:` and `Quote:` detail lines, renders `Dismiss` + `Add alias` with pre-filled `finding.quote`, does **not** render `They were told`, and disables `Add alias` dynamically when the input is cleared without losing input focus/re-rendering.
   - Update `DISMISS_ALL_FINDINGS_UI_SUITE` (`tests/ui.test.mjs:25169, 25386`) so its `contradiction` card dismissal clicks `Keep book` (replacing `Dismiss`), and verify `TaskThreeHudAndSheetSuite` (`tests/ui.test.mjs:34608-34623`) continues to pass.
2. **PedantService backend tests (`tests/scribe.test.mjs`, `tests/http.test.mjs`):**
   - Verifies `PedantService.checkTurn()` writes concise `summary` strings: `Contradicts <Subject> (<category>)` (zero `: book states "` duplication, zero `'s` mangling on plural names like `The Seven Raiders`) and `<Speaker> may have leaked <Subject> (<category>)`.
   - Rejects `action: FindingStatus.Told` on `Contradiction` and `NameMismatch` findings with `RangeError` (HTTP `400` through `Router`).
   - Verifies `action: FindingStatus.Ruled` with custom `replacementText` actually overwrites and persists in `scribe_books` (visible via `scribeService.loadState` + `GET /api/campaigns/:id/memory`) across:
     - `Fixed` fact (`eyes`: `"Storm-colored blue-grey"` -> `"storm-grey eyes"`), including pinning against later contradicting story turns.
     - Already-pinned (`made: true`) `Fixed` fact overwritten a second time (both distinct wording and `'combine two facts'` collision).
     - `Moving` / `Multi` fact (`trait` / `wearing`) overwritten with new text.
     - `Reported` non-`Fixed` fact overwritten with new text (formerly a silent no-op).
     - `'combine two facts'` collision on a `Fixed` fact (including `Build` with inherited/explicit form) still ends with `trimmedReplacement` pinned `InForce`.
3. **ChatView inline editor & CSS tests (`tests/ui.test.mjs`):**
   - Clicking `Edit` on an NPC beat card, continuation beat card, player bubble, and solo turn adds `.turn-card-editing` to the active card only, hides the `Edit` button on that card (omits empty header on continuation beats), sets textarea `rows === 7`, and removes `.turn-card-editing` on `Cancel` or `Save`.
   - CSS rules assert `.turn-card.turn-card-editing` sets `width: 100%`, `.inline-editor textarea.field-control` sets `min-height: 140px`, and `.tab-btn` sets `overflow: hidden`.
4. **Book tab out-of-date indicator tests (`tests/ui.test.mjs`):**
   - When `memory.dirty === true` and `bookAlertCount === 0`, `#drawer-tab-book` renders `.pending-dot` (not `.tag-pill` / `Out of date` text), sets `title="Memory out of date"` and `aria-label="Book — Memory out of date"` (asserted via `getAttribute` for `FakeElement` compatibility), while `#drawer-subtab-memory` still renders the `Out of date` `.tag-pill`.
   - When `bookAlertCount > 0` while `memory.dirty === true`, `#drawer-tab-book` shows the numeric warning `.tag-pill` and clears `title` / `aria-label`.
   - When `memory.dirty` flips back to `false`, `#drawer-tab-book` removes `.pending-dot` and clears `title` / `aria-label`.
5. **Alias hygiene & replay tests (`tests/scribe.test.mjs`):**
   - `ScribeReplay.run`: refining an `aka` fact once or multiple times (`F1 -> F2 -> F3`) yields only the final `InForce` text in `subject.aka` (zero `Replaced` duplicates); explicit `NAMES` (`Alias`) mentions (`mention.fact === null`) remain in `subject.aka`; case/spacing duplicates (e.g. `"Frost Stormcrown"` vs `"frost stormcrown"`, `"Lord Frost"` vs `"  Lord   Frost  "`, or alias matching `declared.label` case-insensitively) deduplicate to one trimmed entry.
   - `ScribeOperationFilter.filter`:
     - Drops `Refine` targeting an `aka` fact (whether `operation.category` is `'aka'` or omitted/mismatched while the referenced `state.facts` entry has `category: 'aka'`).
     - Drops `Fact`/`Change` (`category: 'aka'`) and `Alias` operations containing commas (`"Frost Stormcrown, the name he gives strangers"`), semicolons (`"Frost; also Lord Frost"`), > 6 words, or > 60 characters.
     - Preserves valid bare names and multi-word fantasy titles (`"Lord Frost"`, `"Frost Stormcrown"`, `"Sir Gareth of the Silver Vale"` — 6 words, <= 60 chars, no comma/semicolon).
   - `ScribeAnalyzer`: verifies both `PromptLines` and `NotesPromptLines` instruct bare names only with no `FULLER:` commentary on `aka`.
