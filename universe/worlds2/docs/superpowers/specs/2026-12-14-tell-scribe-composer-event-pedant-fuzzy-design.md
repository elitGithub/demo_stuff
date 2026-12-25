# Tell Scribe Placement, Composer Event Suggestions & Pedant Fuzzy Scoping Design Spec

Date: 2026-12-14
Scope: `universe/worlds`
Status: Approved

## Summary

Addresses four live playtest usability and Pedant-precision defects reported on 2026-12-14:

1. **`Tell Scribe` buried below `Memory (Book)` (`InspectorDrawer.mjs`):**
   - Operators had to scroll past the entire `Memory (Book)` list to reach `Tell Scribe`, and its preview/commit buttons (`'Work it out'` -> `'File it'`) were unclear.
2. **Buried & misnamed `Muse` ("Suggest development") UI (`ComposerBar.mjs`, `InspectorDrawer.mjs`, `GlossaryTab.mjs`, `app.mjs`):**
   - `MuseService.suggest` produces a `<= 40`-word `@: <narrator event>` draft that drops directly into the chat input box, yet its UI was buried at the bottom of `Book -> Memory` (Ensemble) and under `World -> Muse` (Solo) under the internal name `Muse`.
   - Meanwhile `ComposerBar`'s `'Suggest a reply'` did not explicitly contrast itself as player-perspective against storyteller event suggestions.
3. **Pedant false-positive fuzzy scoping on short lowercase words (`PedantService.mjs`):**
   - `PedantService` scoped absent subjects into Pedant's `LEDGER` using `FuzzyMentionMinLength: 4` and `FuzzyMentionMaxDistance: 1` across all lowercased words in the last 4 messages. Ordinary English words like `"down"` / `"Down"` (`d-o-w-n`, distance 1 from `d-o-r-n`) pulled absent `Lord-Marshal Garrick Dorn` into the ledger, causing Pedant to misattribute Captain Alric's `"iron-grey eyes"` to Dorn.

---

## Locked Operator Rulings (2026-12-14)

- **Fork 1 — `Tell Scribe` placement & copy (Option A):** Move `Tell Scribe` to the top of `Book -> Memory` (always open, right above `Memory (Book)`), rename `'Work it out'` -> `'Preview changes'` (`busyLabel: 'Previewing...'`), and rename `'File it'` -> `'Apply to book'` (`busyLabel: 'Applying...'`).
- **Fork 2 — Composer suggestions pairing & removal of Inspector `Muse` (Option 2):**
  - Rename `ComposerBar`'s `'Suggest a reply'` button to **`Suggest my reply`** (tray heading `'My reply ideas'`).
  - Add **`Suggest event`** (`busyLabel: 'Thinking...'`, tray heading `'Story event'`) directly beside `Suggest my reply` in `ComposerBar`'s toolbar, opening an inline tray directly above the chat input (`Use`, `Another`, `Dismiss`) that fills the chat draft with the `@: <event>` text on `Use`.
  - Remove the buried `Muse` section from the bottom of `Book -> Memory` (`InspectorDrawer.mjs`) and remove Solo's `World -> Muse` subtab (`InspectorDrawer.mjs` + `GlossaryTab.mjs`) so there is one clean place for story events in both Ensemble and Solo campaigns.
- **Fork 3 — Pedant fuzzy-mention scoping guard (Option A):** Bump `FuzzyMentionMinLength` from `4` to `5` and restrict 1-edit fuzzy mention scanning (`fuzzyScanTokens`) to capitalized prose tokens (while keeping exact phrase and exact token matching case-insensitive).

---

## Anti-Goals (A Build That Does Any of These Fails)

- Changing backend API routes or `MuseService` endpoints (`/api/campaigns/:id/memory/muse`, `/api/campaigns/:id/muse/replies` stay untouched).
- Leaving duplicate `Muse` UI panels in `InspectorDrawer` (`Book -> Memory`) or `GlossaryTab` (`World -> Muse`).
- Letting both `My reply ideas` and `Story event` trays remain open at the same time in `ComposerBar` (opening or loading one hides/clears the other to preserve mobile viewport space).
- Breaking case-insensitive **exact** phrase or exact token matching in `PedantService` (exact `"dorn"` or `"alric"` in prose must still scope the subject into Pedant's `LEDGER`).
- Breaking `public/**` Screen-Law / Code-Law static checks or leaving dead `Muse` state/constants/callbacks behind in `InspectorDrawer.mjs`, `GlossaryTab.mjs`, or `app.mjs`.

---

## Component Design

### 1. `Tell Scribe` Placement & Copy + Inspector `Muse` Removal (`public/components/InspectorDrawer.mjs`, `public/components/GlossaryTab.mjs`)

1. **`InspectorDrawer.mjs` (`Book -> Memory`):**
   - Move `tellSection` construction and `body.append(tellSection)` **before** `bookSection` (`body.append(tellSection)` first, then `body.append(bookSection)`).
   - Add frozen constants on `InspectorDrawer.#TellScribe` for every literal on touched lines inside `tellSection` (zero unused keys, zero inline magic literals):
     - `Title: 'Tell Scribe'`, `InstructionLabel: 'Instruction'`, `Placeholder: 'State a canonical ruling or fact update directly to Scribe...'`, `InputId: 'tell-scribe-input'`, `InputRows: 2`, `PreviewButtonLabel: 'Preview changes'`, `PreviewBusyLabel: 'Previewing...'`, `ApplyButtonLabel: 'Apply to book'`, `ApplyBusyLabel: 'Applying...'`, `CancelLabel: 'Cancel'`, `EmptyInstructionError: 'Enter an instruction for Scribe first.'`, `ProposedChangesTitle: 'Proposed book changes'`, `RefusedPrefix: 'Refused: '`, `RefusedSeparator: '; '`, `PrimaryVariant: 'primary'`, `SecondaryVariant: 'secondary'`, `SectionTag: 'section'`, `HeadingTag: 'h3'`, `TextareaTag: 'textarea'`, `DivTag: 'div'`, `InputEvent: 'input'`, `SectionClass: 'inspector-section'`, `SectionTitleClass: 'section-title'`, `FieldControlClass: 'field-control'`, `ActionRowClass: 'action-row-end'`, `CardClass: 'item-card'`, `ItemTitleClass: 'item-title'`, `ItemCopyClass: 'item-copy'`.
   - Remove the buried `museSection` from the bottom of `Book -> Memory`, remove `#WorldSub.Muse` / `#SubTabCopy.Muse` / `#MuseCopy` / `#memoryData.muse*` fields, remove Solo `drawer-subtab-muse`, remove `case InspectorDrawer.#WorldSub.Muse:` in `setTab(tabId)` (`:1257-1263`), remove the `#WorldSub.Muse` reset guard in `setCampaign()` (`:1336-1339`), and remove `onMuseSuggest` / `onUseMuse` forwarding to `GlossaryTab`. (Keep `Settings -> Model overrides` `muse` model slot untouched — that configures the backend model for both `Suggest my reply` and `Suggest event`.)

2. **`GlossaryTab.mjs`:**
   - Remove the Solo `World -> Muse` subtab completely: remove `GlossaryTab.ViewMode.Muse` (`:18`), the `ViewMode.Muse` branch in `build()` (`:1355-1371`), the `#buildMuseSectionElement()` call in `ViewMode.All` (`:2079-2082`), `#buildMuseSectionElement` (`:2114`), `#requestMuseSuggestion`, `#museSuggestion`, `#museExcludeIds`, `#museLoading`, `#museError`, `#Callback.MuseSuggest`, `#Callback.UseMuse`, `#CampaignTypeSolo` (`:62`, only used in `#buildMuseSectionElement`), `#campaignType` (`:364`, if write-only after removal — verify `setCampaign` signature still accepts optional `campaignType` cleanly without leaving an unused field), `'or muse'` in `#Errors.InvalidViewMode` (`:303`), and all Muse-only keys in `#Ids` / `#Text` (zero unused keys). Keep `World Lore` and `Story Hooks` subtabs untouched.

### 2. Paired `Suggest my reply` & `Suggest event` in `ComposerBar` (`public/components/ComposerBar.mjs`, `public/app.mjs`)

1. **`ComposerBar.mjs`:**
   - Add optional callback `onSuggestEvent = null` (`@param` updated: `onSuggestEvent?: ((excludeThreadIds: ReadonlyArray<string>, options?: {signal?: AbortSignal}) => Promise<{sourceKind?: string, threadId?: string | null, threadTitle?: string, text: string} | null>) | null`), validated in constructor (`null` or `'function'`, throwing `TypeError(ComposerBar.#Error.SuggestEventCallbackType)`).
   - Update frozen `#Label`, `#Id`, `#Error` constants (reusing existing `#Class.ReplyOptionsTray` = `'composer-reply-options'`, `#Class.BtnGhostCompact`, `#Class.BtnPrimaryCompact`, `#Class.ReplyOptionCard`, `#Class.ReplyOptionLabel`, `#Class.ReplyOptionText`, `#Class.ReplyOptionFooter` — zero unused keys):
     - `#Label.SuggestReplies`: `'Suggest my reply'` (was `'Suggest a reply'`)
     - `#Label.ReplyOptionsHeading`: `'My reply ideas'` (was `'Suggested replies'`)
     - `#Label.SuggestEvent`: `'Suggest event'`
     - `#Label.SuggestEventBusy`: `'Thinking...'`
     - `#Label.EventSuggestionHeading`: `'Story event'`
     - `#Label.Another`: `'Another'`
     - `#Label.SourceKindHook`: `'hook'`
     - `#Label.HookPrefix`: `'Hook: '`
     - `#Label.ThreadPrefix`: `'Thread: '`
     - `#Label.EventEmptyInitial`: `'No open hooks or story threads to suggest yet.'`
     - `#Label.EventEmptyExhausted`: `'No more open hooks or story threads to suggest.'`
     - `#Id.SuggestEventButton`: `'composer-suggest-event-btn'`
     - `#Id.EventSuggestion`: `'composer-event-suggestion'`
     - `#Id.EventAnotherButton`: `'composer-event-another-btn'`
     - `#Id.EventDismissButton`: `'composer-event-dismiss-btn'`
     - `#Id.EventUseButton`: `'composer-event-use-btn'`
     - `#Error.SuggestEventCallbackType`: `'onSuggestEvent must be null or a function.'`
     - `#Error.EmptyReplySuggestions`: `'Could not draft reply options.'` (removing internal `'Muse'` branding from user-facing error copy).
   - Add button `#suggestEventButton` directly after `#suggestRepliesButton` in `metaRow` (`aria-controls="composer-event-suggestion"`, `aria-expanded="false"`).
   - Add `#eventSuggestionEl` container directly beside `#replyOptionsEl` using `${ComposerBar.#Class.ReplyOptionsTray} ${ComposerBar.#Class.IsHidden}` (i.e. `composer-reply-options is-hidden`, matching `styles.css:1643`), `role="group"`, `aria-label="Story event"`.
   - Track `#eventSuggestion = null`, `#eventExcludeIds = []`, `#eventSuggestionLoading = false`, `#eventSuggestionRequestSeq = 0`, `#eventSuggestionAbortController = null`.
   - Add `clearEventSuggestion()` (`@returns {void}`): cancels any `#eventSuggestionAbortController`, increments `#eventSuggestionRequestSeq`, resets `#eventSuggestion = null`, `#eventExcludeIds = []`, `#eventSuggestionLoading = false`, guards `if (this.#documentRef !== null && this.#eventSuggestionEl !== undefined)` before clearing/hiding `#eventSuggestionEl`, and calls `this.#updateControls()`.
   - Mutual exclusion & cleanup call sites:
     - Starting `Suggest my reply` (`#requestReplySuggestions`) calls `this.clearEventSuggestion()`.
     - Starting `Suggest event` (`#requestEventSuggestion`) calls `this.clearReplySuggestions()`.
     - `clearDraft()`, `Send`, `Go on...`, `Encounter`, `setCampaignActive(false)`, `setStreaming(true)`, and `destroy()` call BOTH `this.clearReplySuggestions()` and `this.clearEventSuggestion()`.
   - `#requestEventSuggestion(options = {})` (`@param {{excludeId?: string | null}} [options]`, `@returns {Promise<void>}`):
     - Guards `!this.#campaignActive || this.#streaming || this.#eventSuggestionLoading || this.#onSuggestEvent === null`.
     - If `options.excludeId` is null/empty, resets `#eventExcludeIds = []`; else pushes `options.excludeId` if not already present.
     - Cancels any prior `#eventSuggestionAbortController`, creates a fresh `AbortController` (when available), captures `requestSeq = ++this.#eventSuggestionRequestSeq`, sets `#eventSuggestionLoading = true`, clears alert & reply tray, calls `this.#updateControls()`.
     - Awaits `this.#onSuggestEvent([...this.#eventExcludeIds], { signal: controller?.signal })`; bails if `requestSeq !== this.#eventSuggestionRequestSeq || !this.#campaignActive || this.#streaming`.
     - If result is `null` or has no non-empty `text`: clears `#eventSuggestion`, hides tray, and shows warning alert (`excludeId === null ? EventEmptyInitial : EventEmptyExhausted`).
     - Otherwise stores `#eventSuggestion = result` and renders `#eventSuggestionEl` (guarding `this.#documentRef !== null`):
       - Header (`.composer-reply-options-header`): `Story event` title + actions `Another` (`#composer-event-another-btn`, `BtnGhostCompact`, calls `#requestEventSuggestion({ excludeId: suggestion.threadId ?? null })`) and `Dismiss` (`#composer-event-dismiss-btn`, `BtnGhostCompact`, calls `clearEventSuggestion()` and restores focus to `#suggestEventButton` matching `ReplyOptionsDismiss`).
       - Card (`.composer-reply-option-card`):
         - Source meta line (`.composer-reply-option-label`): `${sourceKind === 'hook' ? 'Hook: ' : 'Thread: '}${threadTitle}` (when `threadTitle` non-empty).
         - Event text (`.composer-reply-option-text`): `suggestion.text`.
         - Footer (`.composer-reply-option-footer`): primary compact `Use` button (`#composer-event-use-btn`) -> guards `if (!this.#campaignActive || this.#streaming) { return; }`, calls `this.setDraftText(suggestion.text)` and `this.clearEventSuggestion()`.
     - On catch (ignoring `AbortError`): surfaces `ErrorText.of(eventError)` via `this.setAlert(..., { level: 'error' })`.
     - On finally (matching `requestSeq`): clears `#eventSuggestionLoading = false` and `#eventSuggestionAbortController`, calls `this.#updateControls()`.
   - Update `#updateControls()` (`ComposerBar.mjs:1113`) so `#suggestEventButton` is disabled when `!this.#campaignActive || this.#streaming || this.#eventSuggestionLoading || this.#replyOptionsLoading || this.#onSuggestEvent === null` (and `#suggestRepliesButton` also disables while `#eventSuggestionLoading`), updating `textContent` (`Thinking...` vs `Suggest event`) and `aria-expanded`.

2. **`public/app.mjs` (`WorldsApp`):**
   - Pass `onSuggestEvent` into `new ComposerBar({ ... })` (moving the existing `onMuseSuggest` handler logic — checking `#activeCampaignId`, `#campaignLoadSeq`, calling `this.#api.museSuggest(campaignId, { excludeThreadIds, signal })`, calling `await this.#refreshHealth()`, returning `result.suggestion ?? null`).
   - Call `this.#composerBar.clearEventSuggestion()` alongside every existing `this.#composerBar.clearReplySuggestions()` call site (`app.mjs:605`, `:2109`, `:3676`).
   - Remove `onMuseSuggest` and `onUseMuse` callbacks from `new InspectorDrawer({ ... })`.

### 3. `PedantService` Capitalized 5+ Char Fuzzy Mention Scoping (`src/scribe/PedantService.mjs`)

1. **Constants (`PedantService.Settings`):**
   - Change `FuzzyMentionMinLength: 5` (was `4`).
   - Add `CapitalizedTokenPattern: /\p{Lu}[\p{L}\p{N}'’-]*/gu` (matches capitalized tokens in raw prose/speaker text before lowercasing; MUST be used via `String.prototype.matchAll(...)`, never `.exec()` or `.test()`).
2. **Scoped subject scan (inline in `PedantService.checkTurn`, `:698-778`):**
   - Keep `scanWords`, `scanWordsJoined`, and `scanTokenSet` unchanged so **exact** phrase and **exact** token matching remain 100% case-insensitive (exact `"dorn"` or `"Dorn"` still matches).
   - Build `fuzzyScanTokens` ONLY from capitalized tokens extracted via `matchAll(settings.CapitalizedTokenPattern)` across `scanWindow` blocks (`block.speaker`, `block.text`) and `locationText`, normalized with `ScribeText.words(rawCapToken)` and filtered to `token.length >= settings.FuzzyMentionMinLength` (`5`) and `!stopTokenSet.has(token)`.
   - Effect:
     - `"Down"` / `"down"` (`4` chars) cannot fuzzy-match `"dorn"` (`4` chars).
     - Lowercase 5+ char ordinary words (`"grain"`, `"slate"`, `"stone"`, `"guard"`) cannot fuzzy-match absent proper names.
     - Misspelled capitalized proper names of `>= 5` chars (`"Alrik"` -> `"alric"`, `"Serephina"` -> `"seraphina"`, `"Garrik"` -> `"garrick"`) still fuzzy-match at distance 1 and scope the subject into `LEDGER`.

### 4. Ledger Update (`docs/MAJOR-TASKS-LEDGER.md`)

- Move `Tell Scribe Placement, Button Copy & Composer Muse Surface` from `Upcoming Major Tasks` to `Completed Foundations` once finished.

---

## Verification & Break-It Tests

1. **`Tell Scribe` & Inspector cleanup (`tests/ui.test.mjs`):**
   - On `Book -> Memory`, `Tell Scribe` section appears in DOM **before** `Memory (Book)`.
   - Buttons read `'Preview changes'` (`'Previewing...'` while busy) and `'Apply to book'` (`'Applying...'` while busy); `'Work it out'` and `'File it'` no longer appear.
   - `Book -> Memory` no longer renders a `Muse` section, and Solo's `World` subtabs no longer include `Muse` (`#drawer-subtab-muse` absent).
2. **Composer `Suggest my reply` & `Suggest event` (`tests/ui.test.mjs`):**
   - Toolbar renders both `'Suggest my reply'` and `'Suggest event'` side by side (`'Suggest a reply'` no longer appears).
   - Clicking `'Suggest event'` calls `onSuggestEvent([])`, shows `'Thinking...'` while pending, renders `'Story event'` tray with `Hook: ...` / `Thread: ...` meta, suggestion text, `Another`, `Dismiss`, and `Use`.
   - Clicking `Another` passes `[threadId]` to `onSuggestEvent`, cycles to next suggestion, and shows warning alert when exhausted (`null`).
   - Clicking `Use` fills the composer textarea with `suggestion.text` and closes the tray.
   - Mutual exclusion: opening `Suggest event` hides `My reply ideas` and vice versa; sending / `Go on...` / campaign switch clears both trays and drops stale in-flight responses.
   - Works in both Ensemble and Solo campaigns through `WorldsApp` wiring.
   - Update existing `tests/ui.test.mjs` suites affected by the rename/relocation (with zero unused keys): `TaskThreeHudAndSheetSuite` (`:33649-34188` — remove `Muse` subtab/ViewMode assertions), `DismissibleAlertsUiSuite` (`:39742-40330` — update `'Work it out'` -> `'Preview changes'` and drop removed Inspector/Glossary `Muse` alert checks), and `Rp18UiSuite` (`:30726-31682` — migrate to `ComposerBar`'s `'Suggest my reply'` / `'Suggest event'` flow).
3. **`PedantService` fuzzy-mention scoping (`tests/scribe.test.mjs`):**
   - Update `BudgetSuite.ExpectedPedantSettings` (`:6594, :8181`) for `FuzzyMentionMinLength: 5` and `CapitalizedTokenPattern`, and update `DornFuzzyInput` (`:14467, :14736`) to test a capitalized `>= 5`-char misspelling (`'Garrik'` -> `Lord-Marshal Garrick Dorn`).
   - Add break-it assertions proving `"Down in the pit"` / `"down by the runnel"` and lowercase 5+ char near-miss words do NOT pull absent `Lord-Marshal Garrick Dorn` into Pedant's `LEDGER`, while exact lowercase `"dorn"` and capitalized `>= 5`-char misspellings (`"Alrik"`, `"Garrik"`) DO scope the subject into `LEDGER`.
