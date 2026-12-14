# Finding Source Context & Turn Jump Design Spec

Date: 2026-12-14
Scope: `universe/worlds`
Status: Approved

## Summary

Fixes a live playtest usability gap on Pedant Findings cards (`Name Mismatch`, `Contradiction`, and `Secret Leak`):

- `Name Mismatch` cards (`"Bran" -> Bram Oakhart?`) showed only the isolated token `"Bran"` without the turn number or surrounding sentence, making it impossible to judge whether the name was a typo, nickname, or different character.
- `Contradiction` and `Secret Leak` cards showed only an isolated `Story:` clause without the turn number or surrounding context (e.g., `"Two small, unshod mountain ponies had scrambled up the grade"` with no way to tell whether the passage referred to The Seven Raiders or another group), and offered no jump link to inspect the full turn in chat.

Every finding row in SQLite already carries `turn_id` referencing `turns(id)`, so full source context and turn navigation work retroactively for existing and new findings with zero database schema changes.

---

## Locked Operator Rulings (2026-12-14)

- **Fork 1 — Source message context (Option A):** Enrich `listFindings` responses with `turnSeq`, `turnBeatId`, `turnSpeaker`, and a centered `turnExcerpt` around `finding.quote` (no DB migration), and add a clickable `Turn #N` jump button on every finding card.
- **Fork 2 — Per-kind snippet display without duplication (Option 1):**
  - Show a clickable `Turn #N` jump control in every finding card's header (`Contradiction`, `Secret Leak`, `Name Mismatch`).
  - On `Name Mismatch`: display the centered ~180-char excerpt around `quote` with speaker prefix (e.g., `Lyra: "...asked Bran to check the gate..."`), still omitting redundant `Book:` and raw `Quote:` lines.
  - On `Contradiction` and `Secret Leak`: keep `Book:` unchanged and upgrade `Story:` to render the centered ~220-char excerpt around `quote` (with speaker label when available, falling back to `finding.quote` when no excerpt is available) while keeping the `Replacement book fact` input pre-filled with the exact `finding.quote` (never the expanded excerpt).
- **Fork 3 — Jumping to an older unloaded turn (Option 1):** Auto-fetch earlier turn pages via `listTurns` (capped at `5` pages / `250` turns) until the target turn is loaded in `ChatView`, then scroll and briefly highlight the matched beat/turn card; if the turn is still beyond the cap or absent, display a brief banner notice (`Turn #N is further back — click Load earlier in chat.`).

---

## Anti-Goals (A Build That Does Any of These Fails)

- Adding database tables, columns, or schema migrations (`findings.turn_id`, `turns`, and `beats` already contain all required data).
- Pre-filling the `Contradiction` `Replacement book fact` input or `Name Mismatch` `Alias to add to book` input with `turnExcerpt` (both inputs must continue pre-filling from exact `finding.quote`).
- Printing both `Story: <quote>` and a second separate `Context: <excerpt>` line on `Contradiction` / `Secret Leak` cards (zero text duplication).
- Running N+1 SQL queries per finding inside `SqliteStore.listFindings` (must batch-load `turns` and `beats` for the page's distinct `turnId`s).
- Interpolating untrusted `turnId` / `beatId` strings into CSS attribute selectors (use DOM attribute comparison instead).
- Using inline `style` attributes or raw color values in JS templates (tokens in `public/styles.css`, respecting `prefers-reduced-motion`).
- Leaking highlight `setTimeout` timers in `ChatView` (must clear prior timers, call `.unref?.()`, and clear on `destroy()`).

---

## Component Design

### 1. Pure Excerpt Builder (`src/store/FindingExcerpt.mjs` — new module, 1 export)

Export frozen object `FindingExcerpt` with frozen `Settings`:
- `NameMismatchMaxChars: 180`
- `DefaultMaxChars: 220`
- `WordSnapWindow: 24`
- `Ellipsis: '...'`
- `Zero: 0`, `One: 1`, `Two: 2`
- `StringType: 'string'`
- `WhitespacePattern: /\s+/g`
- `Space: ' '`
- `TokenPattern: /[\p{L}\p{N}]+/gu`

Public method:
- `FindingExcerpt.build({ kind, quote, speakerCharacterId, turn, beats })`:
  - Returns `{ turnSeq: number | null, turnBeatId: string | null, turnSpeaker: string | null, turnExcerpt: string | null }`.
  - If `turn === null || turn === undefined`, returns all `null`s.
  - `turnSeq = Number.isInteger(turn.seq) && turn.seq > 0 ? turn.seq : null`.
  - Reads beat fields consistently from SQLite row shape (`beat.id`, `beat.character_id`, `beat.speaker_name`, `beat.text`, also tolerating camelCase `beat.characterId` / `beat.speakerName` for direct unit calls) and turn raw text from `turn.raw_text ?? turn.rawText`.
  - Normalizes candidate sources from `beats` (ordered by `seq ASC`), keeping those with non-empty whitespace-collapsed `text`. If no non-empty beats exist, creates a single fallback candidate `{ id: null, characterId: null, speakerName: null, text: normalizedRawText }` when `normalizedRawText.length > 0`.
  - If `candidates.length === 0`, returns early `{ turnSeq, turnBeatId: null, turnSpeaker: null, turnExcerpt: null }`.
  - `trimmedSpeakerId = typeof speakerCharacterId === Settings.StringType ? speakerCharacterId.trim() : ''`. Only treat a beat as speaker-matched when `trimmedSpeakerId.length > 0 && candidate.characterId === trimmedSpeakerId` (never match `null === null`).
  - When `normalizedQuote` is non-empty, matches candidates via `FindingExcerpt.findMatchRange(normalizedText, normalizedQuote)` using contiguous whole-word lowercase `matchAll(TokenPattern)` spans against original `normalizedText` indices (never mutating a shared RegExp's `lastIndex` via `.exec()`, preventing `"Bran"` from false-matching `"branch"`, and avoiding `.toLowerCase()` UTF-16 length shifts). If `quoteTokens.length === 0`, returns `null`; otherwise returns `{ start: firstToken.start, end: lastToken.end }` on the first contiguous match.
  - Candidate priority:
    1. First candidate with `trimmedSpeakerId.length > 0 && candidate.characterId === trimmedSpeakerId` that matches `normalizedQuote`.
    2. First candidate (any speaker) that matches `normalizedQuote`.
    3. First candidate with `trimmedSpeakerId.length > 0 && candidate.characterId === trimmedSpeakerId` (no quote match).
    4. First non-empty candidate (`candidates[0]`).
  - Windowing around match `{ start, end }` (or `{ start: 0, end: 0 }` when unmatched):
    - `maxChars = kind === FindingKind.NameMismatch ? Settings.NameMismatchMaxChars : Settings.DefaultMaxChars` (window budget before `'...'` affixes).
    - If `text.length <= maxChars`, returns `text` verbatim (no ellipses).
    - Otherwise centers `[windowStart, windowEnd]` of length `maxChars` around `Math.floor((start + end) / 2)`, clamped to `[0, text.length - maxChars]`.
    - If `windowStart > 0`: only when `windowStart < start`, look for a space in `[windowStart, Math.min(windowStart + WordSnapWindow, start)]` and snap to `spaceIndex + 1` (excluding the leading space); prepend `'...'`.
    - If `windowEnd < text.length`: only when `windowEnd > end`, look for the last space in `[Math.max(windowEnd - WordSnapWindow, end), windowEnd]` and snap to `spaceIndex` (excluding the trailing space); append `'...'`.
    - Trim the sliced inner text before adding `'...'` affixes so excerpts never render `"... word ..."`.
  - Returns `{ turnSeq, turnBeatId: chosen.id, turnSpeaker: trimmedSpeakerNameOrNull, turnExcerpt }`.

### 2. Batched Turn & Beat Enrichment (`src/store/SqliteStore.mjs`)

In `SqliteStore.listFindings(campaignId, options)`:
- After mapping `pageRows` to `items` via `this.#mapFinding(row)`:
- Collect distinct non-empty `turnId`s from `items`.
- When `turnIds.length > 0`:
  - Build parameterized placeholder list (`?`, repeated `turnIds.length` times).
  - Query 1: `SELECT id, seq, role, raw_text FROM turns WHERE campaign_id = ? AND id IN (...)` with `[campaignId, ...turnIds]`.
  - Query 2: `SELECT id, turn_id, seq, speaker_type, character_id, speaker_name, text FROM beats WHERE turn_id IN (...) ORDER BY turn_id ASC, seq ASC` with `[...turnIds]`.
  - Index turns in `turnsById` (`Map`) and beats in `beatsByTurnId` (`Map`).
- For each mapped finding, merge `FindingExcerpt.build({ kind: finding.kind, quote: finding.quote, speakerCharacterId: finding.speakerCharacterId, turn: turnsById.get(finding.turnId) ?? null, beats: beatsByTurnId.get(finding.turnId) ?? [] })` into the returned item.
- `Router.mjs` (`GET /api/campaigns/:id/findings`) returns the enriched items automatically with zero route changes.

### 3. Finding Card Context & `Turn #N` Jump Button (`public/components/InspectorDrawer.mjs`)

1. **Callbacks & state:**
   - Support optional `onJumpToTurn?: (target: { turnId: string, turnSeq: number | null, beatId: string | null }) => void | Promise<void>` in `InspectorDrawer` callbacks.
   - Add `#jumpingFindingId = null` (reset to `null` in `setCampaign()` when campaign changes) so clicking `Turn #N` shows immediate loading feedback (`Jumping...` / disabled) while auto-fetching earlier pages (Screen Law: every server round-trip shows an immediate loading state). Guard `finally` (`if (this.#jumpingFindingId === finding.id) { this.#jumpingFindingId = null; }`) so a campaign switch during an in-flight jump cannot clobber a newer state. Disable `Turn #N` while `this.#jumpingFindingId !== null || this.#findingsData.resolvingId !== null`.
2. **Constants (`InspectorDrawer.#Findings`):**
   - Add frozen constants (zero unused keys):
     - `TurnPrefix: 'Turn #'`
     - `JumpToTurnAriaPrefix: 'Jump to turn '`
     - `TurnJumpButtonClass: 'finding-turn-jump'`
     - `ExcerptClass: 'item-meta finding-excerpt'`
     - `StorySpeakerPrefix: 'Story ('`
     - `StorySpeakerSuffix: '): '`
     - `SpeakerExcerptSuffix: ': "'`
     - `QuoteClose: '"'`
     - `JumpingLabel: 'Jumping...'`
     - `AriaLabelAttr: 'aria-label'`
3. **Card header (`headRow`):**
   - Keep kind badge + `category` (for `contradiction` / `secret_leak`).
   - Compute `turnSeq = Number.isInteger(finding.turnSeq) && finding.turnSeq > findingsCopy.Zero ? finding.turnSeq : null` (never treat `undefined` as a valid turn number).
   - When `turnSeq !== null && turnId.length > 0`:
     - If `typeof this.#callbacks.onJumpToTurn === FunctionType`: build compact ghost button via `this.#buildButton(...)` (without inventing unsupported `#buildButton` options), then apply `jumpBtn.classList.add(findingsCopy.TurnJumpButtonClass)` and `jumpBtn.setAttribute(findingsCopy.AriaLabelAttr, `${findingsCopy.JumpToTurnAriaPrefix}${turnSeq}`)` directly on the returned button element (keeps `#buildButton` unchanged and uses `AriaLabelAttr` with zero unused keys). Wire `busy: this.#jumpingFindingId === finding.id`, `busyLabel: JumpingLabel`, `disabled: this.#jumpingFindingId !== null || this.#findingsData.resolvingId !== null`, and an async `onClick` that guards concurrent jumps, sets `#jumpingFindingId = finding.id`, re-renders, `await this.#callbacks.onJumpToTurn({ turnId, turnSeq, beatId: turnBeatId })`, catches errors into `this.#findingsData.error`, and clears `#jumpingFindingId` + re-renders in `finally`.
     - Else append `<span class="item-meta">Turn #${turnSeq}</span>`.
4. **Card details (Fork 2 Option 1):**
   - **`KindNameMismatch`:**
     - Title: `"${quote}" -> ${subjectName}?` (fallback `summary`).
     - When `turnExcerpt.length > 0`: append `<div class="item-meta finding-excerpt">` with `${turnSpeaker}: "${turnExcerpt}"` (if `turnSpeaker.length > 0`) or `"${turnExcerpt}"`.
     - Input remains pre-filled via `#getFindingReplacementValue(finding)` (exact `finding.quote`).
   - **`KindContradiction` / `default` & `KindSecretLeak`:**
     - Keep `Book: ${bookText}` unchanged (`ItemMetaClass`).
     - Update `#appendFindingDetails(card, bookText, quote, turnExcerpt, turnSpeaker)`:
       - Determine `storyText = turnExcerpt.length > 0 ? turnExcerpt : quote`.
       - When `storyText.length > 0`:
         - Keep `storyEl.className = turnExcerpt.length > 0 ? findingsCopy.ExcerptClass : findingsCopy.ItemMetaClass` so expanded excerpts carry `.finding-excerpt` styling cleanly while plain-quote fallback keeps `.item-meta`.
         - If `turnExcerpt.length > 0 && turnSpeaker.length > 0`: render `Story (${turnSpeaker}): ${storyText}`.
         - Else: render `Story: ${storyText}`.
     - `Contradiction` replacement input remains pre-filled via `#getFindingReplacementValue(finding)` (exact `finding.quote`, NEVER `turnExcerpt`).

### 4. Chat Turn Highlight & Auto-Load Jump (`public/components/ChatView.mjs`, `public/app.mjs`, `public/styles.css`)

1. **`ChatView.mjs`:**
   - Add `static #TurnCardHighlightedClass = 'turn-card-highlighted';` and `static #HighlightDurationMs = 2400;`.
   - Accept optional `highlightDurationMs` constructor option (default `ChatView.#HighlightDurationMs`) for deterministic testing.
   - Track `#highlightTimer = null` and `#highlightedElement = null`.
   - Add `hasTurn(turnId)` (`@param {string} turnId`, `@returns {boolean}`): returns `this.#turns.some((turn) => turn.id === turnId)`.
   - Add `scrollToTurn(turnId, options = {})` (`@param {string} turnId`, `@param {{beatId?: string | null}} [options]`, `@returns {boolean}`):
     - Queries all `.turn-card` elements in `this.#container`.
     - When `options.beatId` is a non-empty string, first looks for a card with `getAttribute('data-turn-id') === turnId && getAttribute('data-beat-id') === options.beatId`.
     - Falls back to the first card with `getAttribute('data-turn-id') === turnId`.
     - If not found, returns `false`.
     - Clears any active highlight class/timer via `#clearTurnHighlight()`.
     - Calls `target.scrollIntoView({ behavior: 'smooth', block: 'center' })` if `typeof target.scrollIntoView === 'function'`.
     - Adds `ChatView.#TurnCardHighlightedClass`, stores `#highlightedElement = target`, schedules `#highlightTimer = setTimeout(() => this.#clearTurnHighlight(), this.#highlightDurationMs)`, and calls `this.#highlightTimer.unref?.()`.
     - Returns `true`.
   - Add `destroy()` (calling `this.#clearTurnHighlight()`) and wire it in `WorldsApp.destroy()`. Also call `#clearTurnHighlight()` if `render()` runs while a highlight element is detached.

2. **`public/app.mjs` (`WorldsApp`):**
   - Add frozen constants on `WorldsApp.#FindingJump`:
     - `MaxLoadPages: 5`
     - `PageLimit: 50`
     - `Zero: 0`
     - `InfoLevel: 'info'`
     - `EarlierNoticePrefix: 'Turn #'`
     - `EarlierNoticeSuffix: ' is further back — click Load earlier in chat.'`
     - `MissingTurnNotice: 'Source turn is not in the loaded chat history.'`
   - Extract `#loadEarlierTurnsPage()` (2 callers: `ChatView` `onLoadEarlier` and `#jumpToFindingTurn`):
     - Captures `campaignId = this.#activeCampaignId` and `loadSeq = this.#campaignLoadSeq`; returns `0` if `campaignId === null` or `currentCursor === null`.
     - Calls `this.#chatView.setLoadingEarlier(true)`, fetches `listTurns(campaignId, { limit: PageLimit, beforeSeq: currentCursor })`.
     - If campaign or `loadSeq` changed while awaiting, calls `this.#chatView.setLoadingEarlier(false)` and returns `0`.
     - Updates `#oldestTurnSeq` and `this.#turnsNextCursor = page.nextCursor ?? null` (normalizing omitted `undefined` to `null` so jump loops terminate cleanly), calls `this.#chatView.prependTurnsPage(page)`, and returns `page.items.length`.
     - On error: calls `this.#chatView.setLoadingEarlier(false)` and re-throws so `onLoadEarlier` sets the danger global banner and `#jumpToFindingTurn` propagates cleanly into `InspectorDrawer`'s `#findingsData.error` (never overwriting an error with the `Turn #N is further back` info banner).
   - Add `#jumpToFindingTurn({ turnId, turnSeq, beatId })`:
     - Capture `campaignId = this.#activeCampaignId` and `loadSeq = this.#campaignLoadSeq`; bail if `campaignId === null`.
     - If `!this.#chatView.hasTurn(turnId)`:
       - Loop up to `MaxLoadPages` (`5`) while `this.#turnsNextCursor !== null && !this.#chatView.hasTurn(turnId)`:
         - If `turnSeq !== null && this.#oldestTurnSeq !== null && this.#oldestTurnSeq <= turnSeq`, break early (turn is already within/above the loaded range and absent).
         - `const loadedCount = await this.#loadEarlierTurnsPage();`
         - If `this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq`, return.
         - If `loadedCount === 0`, break.
     - Call `const jumped = this.#chatView.scrollToTurn(turnId, { beatId });`.
     - If `jumped`: call `this.#inspectorDrawer.setOpen(false)` (closes mobile overlay drawer so user sees the highlighted beat; desktop layout stays side-by-side).
     - Else: show notice via `this.#setGlobalBanner(turnSeq !== null ? `Turn #${turnSeq} is further back — click Load earlier in chat.` : MissingTurnNotice, InfoLevel)`.
   - Wire `onJumpToTurn` in `InspectorDrawer` callbacks and `this.#chatView.destroy()` in `WorldsApp.destroy()`.

3. **`public/styles.css`:**
   - Declare `--highlight-ring-shadow` in BOTH `:root` (`0 0 0 2px rgba(155, 111, 214, 0.35)`) and `:root[data-theme="light"]` (`0 0 0 2px rgba(86, 57, 198, 0.28)`) — zero raw colors outside `:root` / `:root[data-theme="light"]`.
   - `.finding-turn-jump`: `margin-left: auto; color: var(--border-accent);` compact subtle link/button styling using existing tokens (high contrast on both dark `#9b6fd6` and light `#5639c6`, visible `:focus-visible`).
   - `.finding-excerpt`: subtle quoted excerpt styling (`font-style: italic; color: var(--text-secondary);`).
   - `.turn-card.turn-card-highlighted, .turn-card.beat-card-continuation.turn-card-highlighted, .turn-card.beat-card-narrator.turn-card-highlighted, .turn-card.beat-card-continuation.beat-card-narrator.turn-card-highlighted`: `outline: 2px solid var(--border-accent); outline-offset: 2px; box-shadow: var(--highlight-ring-shadow); transition: box-shadow var(--transition-fast), outline-color var(--transition-fast);` (beats `(0,3,0)` narrator continuation specificity and works cleanly on borderless narrator cards as well as NPC/player cards without shifting layout). Keep the existing global `@media (prefers-reduced-motion: reduce)` rule intact (`styles.css:3493-3503`).

---

## Verification & Break-It Tests

1. **`FindingExcerpt` unit tests (`tests/store.test.mjs`):**
   - Centers ~180-char excerpt on `NameMismatch` (`"Bran"`) and ~220-char excerpt on `Contradiction` / `SecretLeak` with clean word-boundary snapping and `...` ellipses; returns verbatim text without ellipses when shorter than max length.
   - Prefers beat matching `speakerCharacterId` + `quote`, falls back to any beat matching `quote`, falls back to token-sequence match across punctuation/casing differences, and falls back to `turn.raw_text` when `beats` is empty.
   - Returns all `null`s cleanly when `turn` is `null` or empty.
2. **`SqliteStore.listFindings` & HTTP tests (`tests/store.test.mjs`, `tests/http.test.mjs`):**
   - Verifies `listFindings` and `GET /api/campaigns/:id/findings` include `turnSeq`, `turnBeatId`, `turnSpeaker`, and centered `turnExcerpt` across multi-beat turns and solo turns, with zero schema changes and backwards-compatible existing fields.
3. **UI & Jump tests (`tests/ui.test.mjs`):**
   - `Name Mismatch` card renders `Turn #N` jump button in header, `${speaker}: "${excerpt}"` excerpt line, and keeps alias input pre-filled with exact `finding.quote` (not `turnExcerpt`).
   - `Contradiction` and `Secret Leak` cards render `Turn #N` jump button in header and `Story (${speaker}): ${excerpt}` (falling back to `Story: ${quote}` when `turnExcerpt` is null), while `Contradiction` input remains pre-filled with exact `finding.quote`.
   - Clicking `Turn #N` sets loading state (`Jumping...`), invokes `onJumpToTurn({ turnId, turnSeq, beatId })`, and clears loading state cleanly (including on error).
   - `ChatView.scrollToTurn(turnId, { beatId })` matches exact `[data-beat-id]` first, falls back to `[data-turn-id]`, calls `scrollIntoView`, adds `.turn-card-highlighted`, removes it after `highlightDurationMs`, and cleans up on `destroy()`.
   - `WorldsApp` jump flow:
     - Loaded turn: scrolls & highlights immediately with 0 extra `listTurns` calls and closes mobile drawer.
     - Unloaded older turn (2 pages back): auto-loads pages via `listTurns`, scrolls & highlights matched beat, closes mobile drawer.
     - Turn beyond 5-page cap: stops at 5 `listTurns` calls and displays the `Turn #N is further back` info banner.
   - CSS assertions for `.finding-turn-jump`, `.finding-excerpt`, `.turn-card.turn-card-highlighted`, and reduced-motion rule.
