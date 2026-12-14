# Finding Source Context & Turn Jump — Implementation Plan

Date: 2026-12-14
Spec: `docs/superpowers/specs/2026-12-14-finding-source-context-turn-jump-design.md`
Scope: `universe/worlds`
Status: In progress — Task 1 complete (2026-12-14)

## Task 1 — Backend `FindingExcerpt` & Batched `SqliteStore.listFindings` Enrichment

### Exact Files & Changes

1. **`src/store/FindingExcerpt.mjs`** (new — single export `FindingExcerpt`)
   - Imports `FindingKind` from `./enums/FindingKind.mjs`.
   - Frozen `FindingExcerpt.Settings`:
     - `NameMismatchMaxChars: 180`
     - `DefaultMaxChars: 220`
     - `WordSnapWindow: 24`
     - `Ellipsis: '...'`
     - `EmptyText: ''`
     - `Space: ' '`
     - `Zero: 0`, `One: 1`, `Two: 2`, `NotFound: -1`
     - `StringType: 'string'`
     - `WhitespacePattern: /\s+/g`
     - `TokenPattern: /[\p{L}\p{N}]+/gu`
   - Public methods (tag-only JSDoc on every method):
     - `FindingExcerpt.findMatchRange(normalizedText, normalizedQuote)` (`@param {string} normalizedText`, `@param {string} normalizedQuote`, `@returns {{start: number, end: number} | null}`):
       - Returns `null` if `normalizedText.length === 0 || normalizedQuote.length === 0`.
       - Matches contiguous whole-word lowercase `TokenPattern` spans using `Array.from(text.matchAll(Settings.TokenPattern))` against original `normalizedText` UTF-16 indices (prevents `"Bran"` false-matching `"branch"` and avoids `.toLowerCase()` length-shift issues). Returns `null` if `quoteTokens.length === 0` or no contiguous match.
     - `FindingExcerpt.build({ kind = null, quote = '', speakerCharacterId = null, turn = null, beats = [] } = {})` (`@param {{kind?: string | null, quote?: string | null, speakerCharacterId?: string | null, turn?: object | null, beats?: ReadonlyArray<object>}} [options]`, `@returns {{turnSeq: number | null, turnBeatId: string | null, turnSpeaker: string | null, turnExcerpt: string | null}}`):
       - If `turn === null || turn === undefined`, returns `{ turnSeq: null, turnBeatId: null, turnSpeaker: null, turnExcerpt: null }`.
       - `turnSeq = Number.isInteger(turn.seq) && turn.seq > 0 ? turn.seq : null`.
       - Builds normalized candidates from `beats` (`beat.id ?? null`, `beat.character_id ?? beat.characterId ?? null`, `beat.speaker_name ?? beat.speakerName ?? null`, whitespace-collapsed `beat.text`); if none have non-empty text, falls back to `{ id: null, characterId: null, speakerName: null, text: normalizedRawText }` from `turn.raw_text ?? turn.rawText`.
       - If `candidates.length === 0`, returns `{ turnSeq, turnBeatId: null, turnSpeaker: null, turnExcerpt: null }`.
       - `trimmedSpeakerId = typeof speakerCharacterId === Settings.StringType ? speakerCharacterId.trim() : Settings.EmptyText`.
       - Picks candidate by priority: (1) `trimmedSpeakerId.length > 0 && candidate.characterId === trimmedSpeakerId` + quote match, (2) any candidate + quote match, (3) `trimmedSpeakerId.length > 0 && candidate.characterId === trimmedSpeakerId`, (4) `candidates[0]`.
       - Centers window of `maxChars` (`180` for `FindingKind.NameMismatch`, `220` otherwise) around match range `{ start, end }` (or `{ start: 0, end: 0 }` when unmatched):
         - Returns `text` verbatim if `text.length <= maxChars`.
         - Snaps `windowStart > 0` forward to `spaceIndex + 1` within `WordSnapWindow` only when `windowStart < start`; snaps `windowEnd < text.length` backward to `spaceIndex` within `WordSnapWindow` only when `windowEnd > end`.
         - Trims sliced inner text and adds leading/trailing `'...'` only on truncated edges.
       - Returns `{ turnSeq, turnBeatId: chosen.id, turnSpeaker: trimmedSpeakerOrNull, turnExcerpt }`.

2. **`src/store/SqliteStore.mjs`**
   - Import `FindingExcerpt` from `./FindingExcerpt.mjs`.
   - In `listFindings(campaignId, options)` (`:4826-4868`):
     - Collect distinct non-empty `turnId`s from `items`.
     - When `turnIds.length > 0`:
       - Build parameterized placeholders (`?` joined by `, `).
       - Query 1: `SELECT id, seq, role, raw_text FROM turns WHERE campaign_id = ? AND id IN (...)` with `[campaignId, ...turnIds]`.
       - Query 2: `SELECT id, turn_id, seq, speaker_type, character_id, speaker_name, text FROM beats WHERE turn_id IN (...) ORDER BY turn_id ASC, seq ASC` with `[...turnIds]`.
       - Index into `turnsById` (`Map`) and `beatsByTurnId` (`Map`).
     - Enrich every item in `items` with `FindingExcerpt.build({ kind: item.kind, quote: item.quote, speakerCharacterId: item.speakerCharacterId, turn: turnsById.get(item.turnId) ?? null, beats: beatsByTurnId.get(item.turnId) ?? [] })`.
     - Zero schema changes, zero N+1 queries.

3. **Tests (`tests/store.test.mjs`, `tests/http.test.mjs`)**
   - `tests/store.test.mjs`:
     - `FindingExcerpt.build`:
       - Centers ~180-char excerpt on `NameMismatch` (`"Bran"`) and ~220-char excerpt on `Contradiction` / `SecretLeak`, snapping cleanly on word boundaries without leading/trailing spaces inside `'...'`, and returning short text verbatim without ellipses.
       - Prefers speaker+quote beat match over other beats with the same quote; falls back to any beat with the quote when speaker doesn't match; matches token sequences across punctuation/casing; never matches `null === null` on narrator beats when `speakerCharacterId` is null/empty; handles punctuation-only quotes (`"..."`) and long quotes (`> maxChars`) without crashing; falls back to `turn.raw_text` when `beats` is empty; returns all `null`s when `turn` is null or empty.
     - `SqliteStore.listFindings`:
       - Verifies multi-beat ensemble turn and solo `raw_text` turn return `turnSeq`, `turnBeatId`, `turnSpeaker`, and centered `turnExcerpt` alongside all existing fields.
   - `tests/http.test.mjs`:
     - Verifies `GET /api/campaigns/:id/findings` returns `turnSeq`, `turnBeatId`, `turnSpeaker`, and `turnExcerpt` for `NameMismatch` and `Contradiction` findings.

### Verification Commands (Task 1)
- `cd /var/www/demo_stuff/universe/worlds && node --test tests/store.test.mjs tests/http.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs universe/worlds/src/store/FindingExcerpt.mjs universe/worlds/src/store/SqliteStore.mjs universe/worlds/tests/store.test.mjs universe/worlds/tests/http.test.mjs`

---

## Task 2 — Frontend `Turn #N` Jump Button, Excerpt Rendering, Auto-Load Scroll/Highlight & Ledger

### Exact Files & Changes

1. **`public/components/InspectorDrawer.mjs`**
   - Add `#jumpingFindingId = null` field (reset in `setCampaign()` when `previousId !== nextId`).
   - Add frozen constants to `InspectorDrawer.#Findings` (zero unused keys):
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
   - Support optional `onJumpToTurn?: (target: { turnId: string, turnSeq: number | null, beatId: string | null }) => void | Promise<void>` in constructor callbacks JSDoc.
   - In findings card loop:
     - Compute `turnSeq = Number.isInteger(finding.turnSeq) && finding.turnSeq > findingsCopy.Zero ? finding.turnSeq : null`, `turnId = this.#trimFindingText(finding.turnId)`, `turnBeatId = this.#trimFindingText(finding.turnBeatId) || null`, `turnSpeaker = this.#trimFindingText(finding.turnSpeaker)`, `turnExcerpt = this.#trimFindingText(finding.turnExcerpt)`.
     - In `headRow`: when `turnSeq !== null && turnId.length > findingsCopy.Zero`:
       - If `typeof this.#callbacks.onJumpToTurn === findingsCopy.FunctionType`: create compact ghost button via `this.#buildButton(`${findingsCopy.TurnPrefix}${turnSeq}`, { variant: findingsCopy.GhostVariant, compact: true, busy: this.#jumpingFindingId === finding.id, busyLabel: findingsCopy.JumpingLabel, disabled: this.#jumpingFindingId !== null || this.#findingsData.resolvingId !== null, onClick: ... })`, add `jumpBtn.classList.add(findingsCopy.TurnJumpButtonClass)` and `jumpBtn.setAttribute(findingsCopy.AriaLabelAttr, `${findingsCopy.JumpToTurnAriaPrefix}${turnSeq}`)`. Click handler guards concurrent jumps/resolves, sets `#jumpingFindingId = finding.id`, re-renders, awaits `onJumpToTurn({ turnId, turnSeq, beatId: turnBeatId })`, catches error into `#findingsData.error`, and in `finally` clears `#jumpingFindingId = null` (only if `this.#jumpingFindingId === finding.id`) and re-renders.
       - Else append `<span class="item-meta">Turn #${turnSeq}</span>`.
     - `KindNameMismatch`: after title, when `turnExcerpt.length > Zero`, append `<div class="item-meta finding-excerpt">` with `${turnSpeaker}: "${turnExcerpt}"` (if `turnSpeaker.length > Zero`) or `"${turnExcerpt}"`. Keep alias input pre-filled with exact `finding.quote`.
     - `KindContradiction` / `default` & `KindSecretLeak`: update `#appendFindingDetails(card, bookText, quote, turnExcerpt, turnSpeaker)` so `Book:` stays `.item-meta` and `Story:` uses `storyText = turnExcerpt.length > Zero ? turnExcerpt : quote` with class `turnExcerpt.length > Zero ? ExcerptClass : ItemMetaClass` and label `Story (${turnSpeaker}): ${storyText}` (when `turnExcerpt.length > Zero && turnSpeaker.length > Zero`) else `Story: ${storyText}`. Keep `Contradiction` input pre-filled with exact `finding.quote`.

2. **`public/components/ChatView.mjs`**
   - Add `static #TurnCardHighlightedClass = 'turn-card-highlighted';`, `static #TurnCardSelector = '.turn-card';`, `static #HighlightDurationMs = 2400;`, `static #ScrollBehaviorSmooth = 'smooth';`, `static #ScrollBlockCenter = 'center';`.
   - Accept optional `highlightDurationMs = ChatView.#HighlightDurationMs` in constructor (`@param` updated with optional property).
   - Track `#highlightDurationMs`, `#highlightTimer = null`, `#highlightedElement = null`.
   - Add `hasTurn(turnId)` (`@param {string} turnId`, `@returns {boolean}`).
   - Add `scrollToTurn(turnId, options = {})` (`@param {string} turnId`, `@param {{beatId?: string | null}} [options]`, `@returns {boolean}`): matches `.turn-card` elements by `getAttribute('data-turn-id') === turnId` and exact `getAttribute('data-beat-id') === beatId` first, falling back to first card with `getAttribute('data-turn-id') === turnId`; calls `scrollIntoView({ behavior: 'smooth', block: 'center' })` if function; applies `.turn-card-highlighted` and schedules unref'd cleanup timer.
   - Add `#clearTurnHighlight()` (2+ callers: `scrollToTurn`, `render`, `destroy`) and public `destroy()`.

3. **`public/app.mjs`**
   - Add `static #FindingJump = Object.freeze({ MaxLoadPages: 5, PageLimit: 50, Zero: 0, InfoLevel: 'info', DangerLevel: 'danger', EarlierNoticePrefix: 'Turn #', EarlierNoticeSuffix: ' is further back — click Load earlier in chat.', MissingTurnNotice: 'Source turn is not in the loaded chat history.' });`.
   - Extract `#loadEarlierTurnsPage()` (2 callers: `ChatView` `onLoadEarlier` and `#jumpToFindingTurn`): guards `campaignId`/`cursor`/`loadSeq`, normalizes `this.#turnsNextCursor = page.nextCursor ?? null`, calls `prependTurnsPage`, resets `setLoadingEarlier(false)` on error and re-throws.
   - Add `#jumpToFindingTurn({ turnId, turnSeq, beatId })`: auto-loads up to `5` earlier pages while `#turnsNextCursor !== null && !this.#chatView.hasTurn(turnId)` (breaking early if `turnSeq !== null && #oldestTurnSeq !== null && #oldestTurnSeq <= turnSeq`), scrolls & highlights via `this.#chatView.scrollToTurn(turnId, { beatId })`, calls `this.#inspectorDrawer.setOpen(false)` when jumped, else calls `this.#setGlobalBanner(...)` with info notice.
   - Wire `onJumpToTurn` in `InspectorDrawer` callbacks and `this.#chatView.destroy()` in `WorldsApp.destroy()`.

4. **`public/styles.css`**
   - Add `--highlight-ring-shadow: 0 0 0 2px rgba(155, 111, 214, 0.35);` in `:root` and `--highlight-ring-shadow: 0 0 0 2px rgba(86, 57, 198, 0.28);` in `:root[data-theme="light"]`.
   - Add `.finding-turn-jump`, `.finding-excerpt`, and `.turn-card.turn-card-highlighted, .turn-card.beat-card-continuation.turn-card-highlighted, .turn-card.beat-card-narrator.turn-card-highlighted, .turn-card.beat-card-continuation.beat-card-narrator.turn-card-highlighted` rules using tokens (`--border-accent`, `--text-secondary`, `--highlight-ring-shadow`, `--transition-fast`).

5. **Tests & Ledger (`tests/ui.test.mjs`, `docs/MAJOR-TASKS-LEDGER.md`)**
   - `tests/ui.test.mjs`:
     - Finding card tests for `Name Mismatch` (`Turn #N` button, `${speaker}: "${excerpt}"`, input stays exact `finding.quote`), `Contradiction` / `Secret Leak` (`Turn #N` button, `Story (${speaker}): ${excerpt}`, fallback `Story: ${quote}`, input stays exact `finding.quote`), `Jumping...` busy/error handling, and missing `turnSeq` (`undefined`) never rendering `Turn #undefined`.
     - `ChatView.scrollToTurn`: exact beat match, turn fallback, `documentRef.scrollLog`, `.turn-card-highlighted` add & auto-clear after `highlightDurationMs`, and `destroy()` timer cleanup.
     - `WorldsApp` jump flow: loaded turn (0 fetches + mobile drawer closed), older turn 2 pages back (2 fetches + highlight + drawer closed), turn beyond 5-page cap (stops at 5 fetches + info banner), and network error propagation into `#findingsData.error` (never overwritten by info banner).
     - CSS assertions for `--highlight-ring-shadow` in both themes, `.finding-turn-jump`, `.finding-excerpt`, and narrator-safe `.turn-card-highlighted` selector.
   - Update `docs/MAJOR-TASKS-LEDGER.md` upon Task 2 completion.

### Verification Commands (Task 2)
- `cd /var/www/demo_stuff/universe/worlds && node --test tests/ui.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs universe/worlds/public/components/InspectorDrawer.mjs universe/worlds/public/components/ChatView.mjs universe/worlds/public/app.mjs universe/worlds/tests/ui.test.mjs`
