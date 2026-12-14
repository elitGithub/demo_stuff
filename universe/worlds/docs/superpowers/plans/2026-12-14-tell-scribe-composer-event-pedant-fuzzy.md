# Tell Scribe Placement, Composer Event Suggestions & Pedant Fuzzy Scoping — Implementation Plan

Date: 2026-12-14
Spec: `docs/superpowers/specs/2026-12-14-tell-scribe-composer-event-pedant-fuzzy-design.md`
Scope: `universe/worlds`
Status: In progress — Task 1 complete (2026-12-14)

## Task 1 — `PedantService` Capitalized `>= 5`-Char Fuzzy Mention Scoping

### Exact Files & Changes

1. **`src/scribe/PedantService.mjs`**
   - Update `PedantService.Settings`:
     - Change `FuzzyMentionMinLength: 5` (was `4`).
     - Add `CapitalizedTokenPattern: /\p{Lu}[\p{L}\p{N}'’-]*/gu`.
   - In `checkTurn` (`:698-778`):
     - Keep `scanWords`, `scanWordsJoined`, and `scanTokenSet` unchanged (exact phrase and exact token matching remain 100% case-insensitive).
     - Build `fuzzyScanTokenSet = new Set()` ONLY from capitalized tokens extracted via `rawText.matchAll(settings.CapitalizedTokenPattern)` across `scanWindow` blocks (`block.speaker`, `block.text`) and `locationText`, normalizing each matched raw capitalized token with `ScribeText.words(...)` and keeping tokens with `token.length >= settings.FuzzyMentionMinLength && !stopTokenSet.has(token)`.
     - Set `const fuzzyScanTokens = [...fuzzyScanTokenSet];` (reusing the existing `candidateToken.length >= settings.FuzzyMentionMinLength` loop at `:755-775`).
     - Never call `.exec()` or `.test()` on `CapitalizedTokenPattern` (only `.matchAll()`).

2. **`tests/scribe.test.mjs`**
   - Update `BudgetSuite.ExpectedPedantSettings` (`:6594, :8181`) for `FuzzyMentionMinLength: 5` and `CapitalizedTokenPattern: /\p{Lu}[\p{L}\p{N}'’-]*/gu`.
   - Update `DornFuzzyInput` (`:14467, :14736`) to test a capitalized `>= 5`-char misspelling (`'Garrik'` -> `Lord-Marshal Garrick Dorn`).
   - Add break-it assertions verifying:
     - Turn prose containing `"Down in the pit"` / `"down by the runnel"` and lowercase 5+ char near-miss words (`"grain"`, `"alibi"`) does NOT pull absent `Lord-Marshal Garrick Dorn` or `Alric` into Pedant's `LEDGER`.
     - Exact lowercase `"dorn"` STILL scopes `Lord-Marshal Garrick Dorn` into `LEDGER`.
     - Capitalized `>= 5`-char 1-edit misspellings (`"Alrik"` -> `Alric`, `"Garrik"` -> `Lord-Marshal Garrick Dorn`) STILL scope the subject into `LEDGER`.

### Verification Commands (Task 1)
- `cd /var/www/demo_stuff/universe/worlds && node --test tests/scribe.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`

---

## Task 2 — `Tell Scribe` Placement & Copy, Paired Composer `Suggest my reply` / `Suggest event`, Inspector `Muse` Removal & Ledger

### Exact Files & Changes

1. **`public/components/InspectorDrawer.mjs`**
   - Add frozen `InspectorDrawer.#TellScribe` constants covering all literals on touched lines of `tellSection` (zero unused keys, zero inline magic literals):
     - `Title: 'Tell Scribe'`, `InstructionLabel: 'Instruction'`, `Placeholder: 'State a canonical ruling or fact update directly to Scribe...'`, `InputId: 'tell-scribe-input'`, `InputRows: 2`, `PreviewButtonLabel: 'Preview changes'`, `PreviewBusyLabel: 'Previewing...'`, `ApplyButtonLabel: 'Apply to book'`, `ApplyBusyLabel: 'Applying...'`, `CancelLabel: 'Cancel'`, `EmptyInstructionError: 'Enter an instruction for Scribe first.'`, `ProposedChangesTitle: 'Proposed book changes'`, `RefusedPrefix: 'Refused: '`, `RefusedSeparator: '; '`, `PrimaryVariant: 'primary'`, `SecondaryVariant: 'secondary'`, `SectionTag: 'section'`, `HeadingTag: 'h3'`, `TextareaTag: 'textarea'`, `DivTag: 'div'`, `InputEvent: 'input'`, `SectionClass: 'inspector-section'`, `SectionTitleClass: 'section-title'`, `FieldControlClass: 'field-control'`, `ActionRowClass: 'action-row-end'`, `CardClass: 'item-card'`, `ItemTitleClass: 'item-title'`, `ItemCopyClass: 'item-copy'`.
   - Move `tellSection` construction and `body.append(tellSection)` **before** `bookSection` in `Book -> Memory`.
   - Rename `'Work it out'` -> `'Preview changes'` (`busyLabel: 'Previewing...'`) and `'File it'` -> `'Apply to book'` (`busyLabel: 'Applying...'`).
   - Remove the buried `museSection` from `Book -> Memory`, remove `#WorldSub.Muse`, `#SubTabCopy.Muse`, `#MuseCopy`, `#memoryData.muse*` fields, Solo `drawer-subtab-muse` subtab, `case InspectorDrawer.#WorldSub.Muse:` in `setTab(tabId)` (`:1257-1263`), `#WorldSub.Muse` reset guard in `setCampaign()` (`:1336-1339`), and `onMuseSuggest` / `onUseMuse` forwarding to `GlossaryTab`. Keep `Settings -> Model overrides` `muse` slot untouched.

2. **`public/components/GlossaryTab.mjs`**
   - Remove Solo `World -> Muse` support completely: `GlossaryTab.ViewMode.Muse`, `ViewMode.Muse` branch in `build()`, `#buildMuseSectionElement()` call in `ViewMode.All`, `#buildMuseSectionElement`, `#requestMuseSuggestion`, `#museSuggestion`, `#museExcludeIds`, `#museLoading`, `#museError`, `#Callback.MuseSuggest`, `#Callback.UseMuse`, `#CampaignTypeSolo`, write-only `#campaignType` (keep `setCampaign(campaignId, campaignType)` parameter compatibility without unused fields), `'or muse'` in `#Errors.InvalidViewMode`, and all Muse-only keys in `#Ids` / `#Text` (zero unused keys).

3. **`public/components/ComposerBar.mjs`**
   - Add optional `onSuggestEvent = null` constructor option (`@param` updated, validated `null` or `'function'` throwing `TypeError(ComposerBar.#Error.SuggestEventCallbackType)`).
   - Update `#Label`, `#Id`, `#Error` frozen constants (reusing existing `#Class.ReplyOptionsTray` = `'composer-reply-options'`, `#Class.BtnGhostCompact`, `#Class.BtnPrimaryCompact`, `#Class.ReplyOptionCard`, `#Class.ReplyOptionLabel`, `#Class.ReplyOptionText`, `#Class.ReplyOptionFooter` — zero unused keys):
     - `#Label.SuggestReplies: 'Suggest my reply'`, `#Label.ReplyOptionsHeading: 'My reply ideas'`
     - `#Label.SuggestEvent: 'Suggest event'`, `#Label.SuggestEventBusy: 'Thinking...'`, `#Label.EventSuggestionHeading: 'Story event'`, `#Label.Another: 'Another'`, `#Label.SourceKindHook: 'hook'`, `#Label.HookPrefix: 'Hook: '`, `#Label.ThreadPrefix: 'Thread: '`, `#Label.EventEmptyInitial: 'No open hooks or story threads to suggest yet.'`, `#Label.EventEmptyExhausted: 'No more open hooks or story threads to suggest.'`
     - `#Id.SuggestEventButton: 'composer-suggest-event-btn'`, `#Id.EventSuggestion: 'composer-event-suggestion'`, `#Id.EventAnotherButton: 'composer-event-another-btn'`, `#Id.EventDismissButton: 'composer-event-dismiss-btn'`, `#Id.EventUseButton: 'composer-event-use-btn'`
     - `#Error.SuggestEventCallbackType: 'onSuggestEvent must be null or a function.'`, `#Error.EmptyReplySuggestions: 'Could not draft reply options.'`
   - Mount `#suggestEventButton` immediately after `#suggestRepliesButton` in `metaRow` and `#eventSuggestionEl` (`.composer-reply-options.is-hidden`) beside `#replyOptionsEl`.
   - Implement `clearEventSuggestion()` (cancels `#eventSuggestionAbortController`, increments `#eventSuggestionRequestSeq`, resets state, guards `this.#documentRef !== null && this.#eventSuggestionEl !== undefined`, calls `this.#updateControls()`).
   - Implement `#requestEventSuggestion(options = {})` (`@param {{excludeId?: string | null}} [options]`, `@returns {Promise<void>}`): mutual exclusion (`clearReplySuggestions()`), `AbortController` + `{ signal }`, post-await `!this.#campaignActive || this.#streaming` guard, warning alert on empty/exhausted, `Story event` tray with `Another` (`BtnGhostCompact`), `Dismiss` (`BtnGhostCompact`, refocusing `#suggestEventButton`), and `Use` (`BtnPrimaryCompact`, guarding `!this.#campaignActive || this.#streaming`, calling `setDraftText(suggestion.text)` + `clearEventSuggestion()`).
   - Mutual exclusion & cleanup: `#requestReplySuggestions` calls `clearEventSuggestion()`; `clearDraft()`, `Send`, `Go on...`, `Encounter`, `setCampaignActive(false)`, `setStreaming(true)`, and `destroy()` clear both trays.
   - Update `#updateControls()` to manage `#suggestEventButton` and `#suggestRepliesButton` disabled/busy/`aria-expanded` states.

4. **`public/app.mjs`**
   - Pass `onSuggestEvent` into `new ComposerBar({ ... })` (calling `this.#api.museSuggest(campaignId, { excludeThreadIds, signal })` with `#activeCampaignId` + `#campaignLoadSeq` guards and `await this.#refreshHealth()`).
   - Call `this.#composerBar.clearEventSuggestion()` alongside every `this.#composerBar.clearReplySuggestions()` call site (`:605`, `:2109`, `:3676`).
   - Remove `onMuseSuggest` and `onUseMuse` from `new InspectorDrawer({ ... })`.

5. **Tests & Ledger (`tests/ui.test.mjs`, `docs/MAJOR-TASKS-LEDGER.md`)**
   - Update affected existing suites in `tests/ui.test.mjs` with zero unused constants:
     - `TaskThreeHudAndSheetSuite` (`:33649-34188`): remove `Muse` subtab / `ViewMode.Muse` assertions.
     - `DismissibleAlertsUiSuite` (`:39742-40330`): update `'Work it out'` -> `'Preview changes'`, drop removed Inspector/Glossary `Muse` alert assertions, verify `ComposerBar` `Suggest event` warning/error alerts dismiss via `AlertBanner`.
     - `Rp18UiSuite` (`:30726-31682`): migrate `'Suggest a reply'` / `'Suggested replies'` -> `'Suggest my reply'` / `'My reply ideas'` and migrate Ensemble/Solo `Muse` tests to `ComposerBar`'s `'Suggest event'` flow.
     - Prune dead `muse: ['world', 'muse']` / `onMuseSuggest` / `onUseMuse` stubs (`:2294-2295`, `:7717`) if unused.
   - Add break-it assertions verifying:
     - `Tell Scribe` renders in DOM **before** `Memory (Book)`, with `'Preview changes'` (`'Previewing...'`) and `'Apply to book'` (`'Applying...'`), and zero `Muse` section in `Book -> Memory` or Solo `World`.
     - `ComposerBar` renders `'Suggest my reply'` + `'Suggest event'` side by side, mutual tray exclusion, `Another` exclusion cycling + exhausted warning, `Use` filling draft + closing tray, `Dismiss` focusing `#suggestEventButton`, `AbortController`/stale-response drop on `clearDraft`/`Send`/campaign switch, and Solo + Ensemble `WorldsApp` wiring.
   - Move `Tell Scribe Placement, Button Copy & Composer Muse Surface` to `Completed Foundations` in `docs/MAJOR-TASKS-LEDGER.md` upon Task 2 completion.

### Verification Commands (Task 2)
- `cd /var/www/demo_stuff/universe/worlds && node --test tests/ui.test.mjs tests/alert-banner.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`
