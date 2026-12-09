# Playtest Hygiene, Model Defaults & Async Post-Turn Bookkeeping Implementation Plan

Date: 2026-12-09
Scope: `universe/worlds`
Design Spec: `docs/superpowers/specs/2026-12-09-playtest-hygiene-async-bookkeeping-design.md` (approved 2026-12-09)
Status: Approved by operator (2026-12-09) — Tasks 1–2 complete (commit-ready); Task 3 pending

## Code-Law & Gate Checklist (Applies to Every Task)

- Run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` before reporting back (0 hits required before adversarial review).
- One declaration per file; frozen classes/settings; tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every touched/new function and class method; zero prose comments anywhere.
- Braces always; zero single-letter or `_` identifiers; zero inline magic strings/numbers in `src/`, `public/`, and new/touched `tests/`; zero unused symbols/constants; zero single-caller private helpers.
- Zero new files under `public/components/` (preserves `tests/ui.test.mjs` static audit).
- Tests use isolated `:memory:` SQLite or temp files cleaned up in `finally` only.

---

## Task 1: Model Defaults, Logic-Stage `maxTokens` Caps, Scribe Subject-Label Guard & Ensemble Walk-On Obedience

### Goal
Replace `nousresearch/hermes-4-405b` and legacy defaults with Gemini 3.8 Flash / DeepSeek V4.1 Flash 1017, cap logic-stage `maxTokens` so runaway loops cannot burn 8,000 tokens, block live `F62 Corwin` / `Danath (character)` Scribe corruption in `ScribeAnswer`, and prevent Ensemble Narrator from forcing uninvited walk-ons in quiet/private rooms.

### Exact Files & Changes
- **Modify `src/openrouter/recommended-models.json`:**
  - `defaultSlots`:
    - `director`: `"deepseek/deepseek-v4.1-flash-1017"`
    - `composer`: `"google/gemini-3.8-flash"`
    - `main`: `"google/gemini-3.8-flash"`
    - `recurring`: `"deepseek/deepseek-v4.1-flash-1017"`
    - `scribe`: `"deepseek/deepseek-v4.1-flash-1017"`
    - `brainRound`: `"deepseek/deepseek-v4.1-flash-1017"`
- **Modify `src/engine/Director.mjs`:**
  - Add `MaxOutputTokens: 1500` to `Director.Settings`.
  - In `Director.planTurn` (`client.complete` call around line 1169): send `maxTokens: replyReserve === null ? Director.Settings.MaxOutputTokens : Math.min(replyReserve, Director.Settings.MaxOutputTokens)`.
- **Modify `src/scribe/PedantService.mjs`:**
  - Add `MaxOutputTokens: 1500` to `PedantService.Settings`.
  - In `PedantService.checkTurn` (`client.complete` around line 477): send `maxTokens: Math.min(replyReserve, PedantService.Settings.MaxOutputTokens)`.
- **Modify `src/scribe/ScribeService.mjs`:**
  - Add `MaxOutputTokens: 3000` to `ScribeService.Settings`.
  - Compute `effectiveMaxTokens = Math.min(replyReserve, ScribeService.Settings.MaxOutputTokens)` in `#analyzeRange` (lines 878 & 915) and update the cutoff error message (line 933) to report `effectiveMaxTokens` instead of raw `replyReserve`.
  - In `tellPreview` (`client.complete` around line 1047): pass `maxTokens: Math.min(storeSettings.replyReserve, ScribeService.Settings.MaxOutputTokens)`.
- **Modify `src/brain/BrainRoundService.mjs`:**
  - Add `MaxOutputTokens: 2500` to `BrainRoundService.Settings`.
  - In both `client.complete` calls (lines 557 & 732): send `maxTokens: Math.min(planned.replyReserve, BrainRoundService.Settings.MaxOutputTokens)`.
- **Modify `src/scribe/ScribeAnswer.mjs`:**
  - Add `Subjects: 'SUBJECTS'`, `FactIdPrefix` getter (`/^(?:F\d+\s+)+/i`), and `ParenthesizedSubject` getter (`/^([\s\S]+?)\s*\((character|group|place|item|world)\)\s*$/i`) to `ScribeAnswer.Settings`.
  - In `ScribeAnswer.label(raw)`:
    - Reject bare fact IDs (`settings.FactId.test(label)` -> `null`).
    - Strip leading fact-ID prefixes (`label = label.replace(settings.FactIdPrefix, settings.Nothing).trim()`), then reject if empty, bare fact ID, longer than `MaxLabel`, lacks `HasContent`, or normalizes to `NarratorName`.
  - In `ScribeAnswer.parse` (around lines 982–1028): when `!piped && block === settings.Subjects`, test `settings.ParenthesizedSubject.exec(cleanLine)`; when matched, set `fields = [matched[1].trim(), matched[2].trim()]` so `Readers.SUBJECTS` parses `Danath (character)` cleanly without quarantining or resetting `block = settings.Unknown`. Keep piped `Oswin (Tamsin's uncle) | character` untouched.
- **Modify `src/engine/Narrator.mjs`:**
  - Update Ensemble Rule 1 (line 252) to condition walk-on voicing on walk-ons already in the scene, called/introduced by the player, or entering in `[Stage note]` — never inventing uninvited visitors in a private or empty room.
  - Update Ensemble `Yes, and:` stage cue (line 320) from `"vivid room texture, and active walk-on beats"` to `"vivid room texture, and any walk-on beats in the scene"`.
- **Modify `src/engine/TurnEngine.mjs`:**
  - Add `EnsembleQuietRoomNote: 'No walk-on NPCs are present; keep the scene to atmosphere and surroundings unless the player explicitly calls or introduces someone.'` to `TurnEngine.Settings`.
  - In Ensemble `[Stage note]` assembly (around lines 1681–1688): when `nextState.activeWalkOns.length === 0 && plan.walkOnsEnter.length === 0 && !plan.encounterAccepted && (nextState.sceneType === SceneType.Private || nextState.busyLevel === BusyLevel.Empty)`, push `engineSettings.EnsembleQuietRoomNote` to `directionParts`.

### Tests to Update & Break-It Tests to Add
- Update hardcoded `recommended-models.json` assertions in `tests/catalog.test.mjs` (`:38, 261-268`), `tests/http.test.mjs` (`:2477`), `tests/ui.test.mjs` (`:2937-2938, 3093-3094, 3125`), `tests/zeta-plot-import.test.mjs` (`:494, 1097`).
- Update `max_tokens` assertions in `tests/engine.test.mjs` (`:16244`) and `tests/scribe.test.mjs` (`:6914, 7065, 7340, 7341, 7393, 7419, 7657, 7704, 7729`), and add break-it tests proving:
  - When `replyReserve = 8000`, `Director` sends `1500`, `Pedant` sends `1500`, `Scribe` (`updateMemory` & `tellPreview`) sends `3000`, `BrainRound` sends `2500`, while `Narrator` and `CharacterBrain` still send `8000`.
  - When `replyReserve = 500` (smaller than stage cap), each logic stage sends `500` (`Math.min` ceiling honored).
  - Scribe cutoff error reports the effective capped token limit (`3000`), not `8000`.
- Add break-it `ScribeAnswer` tests in `tests/scribe.test.mjs`:
  - `F62 Corwin | condition | wiped apron | #15` parses with `label: 'Corwin'` (and multiple stacked prefixes `F62 F63 Corwin` -> `'Corwin'`).
  - Bare `F62 | condition | bogus | #15` and `F62 | character` are refused as `Reason.Name`.
  - `=== SUBJECTS` with `Danath (character)` (and `Greyhollow (Place)` case-insensitively) parses cleanly AND does NOT break subsequent `SUBJECTS` lines in the same block; `Danath (wizard)` (unknown kind) is still quarantined as `Reason.Shape`; `Oswin (Tamsin's uncle) | character` stays intact; `F12 | Corwin | condition | ENDED: ... | #15` in `CHANGES` is unaffected.
- Update Ensemble Rule 1 / stage cue assertions in `tests/engine.test.mjs` (`:19195, 19202, 19419-19448`) and add break-it tests verifying:
  - Ensemble private scene OR `busyLevel: 'empty'` scene with empty `activeWalkOns`, empty `walkOnsEnter`, and no accepted encounter emits `EnsembleQuietRoomNote` in `[Stage note]`.
  - Ensemble public non-empty scene, OR scene with `activeWalkOns`, OR `walkOnsEnter`, OR `encounterAccepted` does NOT emit `EnsembleQuietRoomNote`.

### Verification
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` -> 0 hits
- `node --test universe/worlds/tests/catalog.test.mjs universe/worlds/tests/scribe.test.mjs universe/worlds/tests/engine.test.mjs universe/worlds/tests/http.test.mjs universe/worlds/tests/ui.test.mjs universe/worlds/tests/zeta-plot-import.test.mjs`
- Full `node --test universe/worlds/tests/*.test.mjs`

---

## Task 2: Zeta Importer Turn-1 Starting Presence (`--all-present` & `active` NPC Support)

### Goal
Stop imported Zeta campaigns from dumping the entire cast into Turn 1: support optional `active` boolean on Solo `openingEncounterNpcs`, infer starting presence from opening beats (or last history turn under `--with-history`) / explicit `<scene present="...">` defaulting to absent/departed, and expose `--all-present` for explicit opt-in.

### Exact Files & Changes
- **Modify `src/store/SqliteStore.mjs`:**
  - Add `'active'` to `SqliteStore.Settings.WizardOpeningNpcKeys` (line 155).
  - In `#normalizeNpcCreateDto(dto)` (line 6491): validate optional `dto.active` (if `dto.active !== undefined && typeof dto.active !== 'boolean'`, throw `TypeError`), default `active = true`, include `active` in returned DTO.
  - In `#insertEncounterNpcRow(npcFields)` (line 6575): replace literal `1` with `?` and bind `npcFields.active === false ? 0 : 1` (using frozen integer constants). Existing `createEncounterNpc` and Builder Wizard calls continue inserting `active = 1`.
- **Modify `src/import/ZetaPlotStructurer.mjs`:**
  - Add `#inferOpeningPresence(parsedPlot)` helper:
    - Guard `Array.isArray(parsedPlot.openingBeats)`: use `parsedPlot.openingBeats` when non-empty; else if `Array.isArray(parsedPlot.historyTurns)` and non-empty, use the latest turn's `beats` (or synthetic single beat from `rawText`).
    - Read `beat.speakerName` and `beat.text` (matching `ZetaPlotReader.mjs:716-720`).
    - Return `Set<string>` of lowercase cast slugs whose `name` or `slug` matches `beat.speakerName` (case-insensitive) OR whose full `name` or first name (length >= 3, regex-escaped word boundary) appears in `beat.text`.
  - Update `#sanitizeNpcRecord(..., active = true)` to include `active: Boolean(active)` on the frozen NPC object.
  - Update `buildDeterministicPayload(parsedPlot, options = {})` and `structure(parsedPlot, options = {})` to accept `allPresent = false` (validate boolean -> `TypeError`).
  - Deterministic (`--no-parse`):
    - Ensemble: `present: allPresent ? true : openingPresentSlugs.has(slugLower)` (ignoring `ZetaPlotReader`'s default `present: true`).
    - Solo: pass `active: allPresent ? true : openingPresentSlugs.has(slugLower)` to `#sanitizeNpcRecord`.
  - LLM-structured:
    - Initialize `castPresenceBySlug` to `allPresent ? true : openingPresentSlugs.has(slugLower)` (NOT `true`).
    - On `<scene ...>` when `!allPresent`: check `Object.hasOwn(sceneAttrs, settings.Attr.Present)` (fixing the empty `present=""` / player-only `present="frost"` bug); when present, set every `castPresenceBySlug` key to `matchedCastSlugs.has(slugKey)`.
    - Apply `castPresenceBySlug` to both Ensemble `cast[i].present` AND Solo `openingEncounterNpcs[i].active`.
- **Modify `src/import/ZetaPlotImporter.mjs`:**
  - Accept optional `allPresent = false` (validate boolean -> `TypeError`) in `ZetaPlotImporter.run` and pass `allPresent` into both `ZetaPlotStructurer.structure` and `ZetaPlotStructurer.buildDeterministicPayload`.
- **Modify `scripts/import-zeta-plot.mjs`:**
  - Add `AllPresent: '--all-present'` to `Flag`, `KnownFlags`, `Usage`, `parseCliArgs` (returning `allPresent`), and forward `allPresent: cliOptions.allPresent` into `ZetaPlotImporter.run`.

### Tests to Update & Break-It Tests to Add
- Update affected tests in `tests/zeta-plot-import.test.mjs` (`:723-730`, `:1002-1003` where absent cast now default `false`) and add break-it tests covering:
  - `SqliteStore.createCampaignFromWizard` (`tests/solo-store.test.mjs`): Solo `openingEncounterNpcs` accepts `active: false` (persisted as departed in `listAllEncounterNpcs`, excluded from `listActiveEncounterNpcs`), defaults omitted `active` to `true`, and rejects non-boolean `active` with `TypeError`.
  - Deterministic (`--no-parse`) Ensemble & Solo: cast member speaking/named in `openingBeats` starts `present: true` / `active: true`, unmentioned cast starts `present: false` / `active: false`; empty `openingBeats` marks everyone absent/departed; `--all-present` marks everyone `present: true` / `active: true`.
  - LLM-structured Ensemble & Solo: `<scene present=""/>` and `<scene present="frost"/>` (player-only) set every cast member to `present: false` / `active: false`; `<scene present="elara"/>` marks only `elara` active and others departed; missing `present` attribute falls back to opening-text inference; `--all-present` overrides LLM `<scene present=""/>`.
  - `--with-history` (empty `openingBeats`, populated `historyTurns`) infers presence from the last history turn; `soloParsed` missing `openingBeats` does not throw.
  - CLI `ZetaPlotCli.parseCliArgs`: parses `--all-present`, rejects duplicate `--all-present`, defaults `allPresent: false`.

### Verification
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` -> 0 hits
- `node --test universe/worlds/tests/solo-store.test.mjs universe/worlds/tests/zeta-plot-import.test.mjs`
- Full `node --test universe/worlds/tests/*.test.mjs`

---

## Task 3: Server-Managed Async Post-Turn Bookkeeping (`RP #21`), Browser Refresh & Ledger Sync

### Goal
Release SSE and the exclusive campaign lock immediately on `committed` -> `done` while Pedant + Scribe run in a server-managed per-campaign background job with strict race-free coordination, shutdown draining, live browser polling refresh across multi-campaign switches/reloads, and synced ledgers.

### Exact Files & Changes
- **Modify `src/engine/TurnEngine.mjs`:**
  - Add `Phase.Bookkeeping: 'bookkeeping'` and bookkeeping status/error constants to `TurnEngine.Settings`.
  - Add private `#bookkeepingJobs = new Map()` and `#bookkeepingStatus = new Map()`.
  - Add public methods:
    - `isBookkeepingPending(campaignId)`
    - `getBookkeepingStatus(campaignId)` -> frozen `{ pending, lastCompletedSeq, lastError }`
    - `awaitBookkeeping(campaignId, { signal = null } = {})` -> awaits active job (if `signal` aborts while waiting, stops waiting and throws `AbortError` without aborting the background job).
    - `abortBookkeeping(campaignId, { clearStatus = false } = {})` -> aborts job's `AbortController` and awaits its promise to settle; deletes `#bookkeepingStatus` entry when `clearStatus === true`.
    - `abortAllBookkeeping()` -> aborts and awaits all active entries in `#bookkeepingJobs`.
  - In `runTurn`: right after `#acquireLock(campaignId)`, input checks, and `#throwIfAborted(signal)` — **BEFORE `#loadCampaignSnapshot` & `scribeService.loadState` (line 296)** — if `this.isBookkeepingPending(campaignId)`, emit `phase: { phase: 'bookkeeping' }` and `await this.awaitBookkeeping(campaignId, { signal })`.
  - In `regenerateLastTurn`: right after `#acquireLock(campaignId)` and `#throwIfAborted(signal)` — **BEFORE `getLatestTurnPair`, `#loadCampaignSnapshot`, and `scribeService.loadState` (line 348)** — `await this.abortBookkeeping(campaignId)`.
  - In `deleteLastTurnPair` and `editTurn`: guard synchronously with `if (this.isBookkeepingPending(campaignId)) { throw new ConflictError(...); }`.
  - After `committed` emit (line 2484):
    - Determine `willRunPedant` and `willRunScribe` synchronously.
    - If `(willRunPedant || willRunScribe) && (signal === null || !signal.aborted)`:
      - Start detached `#startBookkeeping(...)` with fresh internal `AbortController` (decoupled from request `signal`, NEVER calls `emit`).
      - Inside `#startBookkeeping`: run Pedant (if `willRunPedant` and not aborted), run Scribe (if `willRunScribe` and not aborted), write `ReplyLog` `turn` record with final `pedant`/`scribe`/`warnings`, catch all errors (never unhandledRejection, log via `serverLog`), and in `finally` (guarded by `#bookkeepingJobs.get(campaignId) === job`) remove job and update `#bookkeepingStatus` to `{ pending: false, lastCompletedSeq: committed.assistantTurn.seq, lastError }`.
      - Return `{ ..., bookkeepingPending: true }` immediately so `#inFlight` releases and SSE closes.
    - Else: log `ReplyLog` `turn` record synchronously as today and return `{ ..., bookkeepingPending: false }`.
- **Modify `src/http/Router.mjs`:**
  - Exempt `GET /api/campaigns/:id/bookkeeping` BEFORE `this.#rateLimiter.consume(...)` (line 687).
  - Add route `GET /api/campaigns/:id/bookkeeping` -> verify campaign exists (`404` otherwise), return `200` with `this.#turnEngine.getBookkeepingStatus(campaignId)` (when `turnEngine` provides it, else default idle DTO for minimal test stubs).
  - Update `#runSseStream` `done` payload (lines 3278–3287) to include `bookkeepingPending: Boolean(result?.bookkeepingPending)`.
  - Coordinate conflicting routes safely under `#withCampaignLock(campaignId, { exclusive: true })` (or existing lock):
    - `DELETE /api/campaigns/:id` (`1317`): check `#activeCampaignLlmCounts.get(campaignId) > 0` before entering exclusive lock, then `await abortBookkeeping(campaignId, { clearStatus: true })`, then delete.
    - `DELETE /api/campaigns/:id/turns/last` (`1956`) & `PATCH /api/campaigns/:id/turns/:turnId` (`1972`): wrap in `#withCampaignLock(campaignId, { exclusive: true })` + `await abortBookkeeping(campaignId)`.
    - `POST /api/campaigns/:id/characters` (`1375`), `PATCH /api/campaigns/:id/characters/:characterId` (`1741`), `DELETE /api/campaigns/:id/characters/:characterId` (`1819`): wrap in `#withCampaignLock(campaignId, { exclusive: true })` + `await awaitBookkeeping(campaignId)` before mutating/syncing `scribe_books`.
    - `POST /api/campaigns/:id/memory/update` (`2171`), `POST /api/campaigns/:id/memory/tell` (`2211` preview & `2227` commit), `POST /api/campaigns/:id/memory/muse` (`2258`), `POST /api/campaigns/:id/brain/rounds` (`1700`): `await awaitBookkeeping(campaignId)` inside lock before reading/writing book.
    - `POST /api/campaigns/:id/findings/dismiss-all` (`2313`) & `POST /api/campaigns/:id/findings/:findingId/resolve` (`2337`): wrap in `#withCampaignLock(campaignId, { exclusive: true })` + `await awaitBookkeeping(campaignId)`.
  - Leave non-conflicting routes (`PATCH /api/campaigns/:id` Scene/Settings/Models/Rules/Styles/EncounterConfig, card-entry CRUD, glossary CRUD, encounter NPC CRUD, generators, `GET` routes) completely unblocked during background bookkeeping.
- **Modify `src/server.mjs`:**
  - Store `#turnEngine` on `WorldsServer` (passed from `WorldsServer.create` line 343).
  - In `WorldsServer.stop()` (around line 735, after `#httpServer.close` and before `pushSnapshot` / `store.close()`): call `await this.#turnEngine.abortAllBookkeeping()`.
- **Modify `public/api.mjs`:**
  - Add `getBookkeepingStatus(campaignId)` calling `GET /api/campaigns/${encodeURIComponent(campaignId)}/bookkeeping`.
- **Modify `public/app.mjs`:**
  - Add `Phase.Bookkeeping: 'bookkeeping'`, `PhaseLabel.Bookkeeping: 'Finishing memory update...'`, and `BookkeepingPollIntervalMs: 1500`.
  - Track `#bookkeepingPollTimer` and `#bookkeepingPollToken` (incremented on campaign switch, new turn start, or unmount/dispose so stale timers can never fire for a prior campaign).
  - In `onEvent` `Phase`: map `data.phase === Phase.Bookkeeping` -> `PhaseLabel.Bookkeeping`.
  - In `onEvent` `Done`: when `!this.#isSoloCampaign()` and `data?.bookkeepingPending === true`, start polling `getBookkeepingStatus(campaignId)` every `1500ms` until `pending === false`, then refresh `findings`, `memory`, `rulings`, `#requestBrainRefresh`, and surface non-null `lastError` as a warning alert. When `bookkeepingPending !== true`, refresh immediately as today.
  - In `selectCampaign(campaignId)`: cancel any previous campaign's poll timer; when `!this.#isSoloCampaign()`, check `getBookkeepingStatus(campaignId)` once (ignoring errors gracefully so offline/test mocks without pending jobs stay clean) and attach polling only if `pending === true`.
- **Sync Ledgers & Plan:**
  - Update `docs/MAJOR-TASKS-LEDGER.md`:
    - Add completed row for **Playtest Hygiene, Model Defaults & Async Post-Turn Bookkeeping**.
    - Update `Scribe / Pedant / Muse Pipeline, Latency & Model Defaults (RP #18, RP #21)` status to reflect `RP #21`, `hermes-4-405b` removal, and logic-stage `maxTokens` caps shipped (leaving dedicated Pedant slot, Muse audit, and periodic book pass queued).
    - Add **Multi-model refusal / explicit-content routing** under `Parked Backlog & Known Limits`.
  - Update `docs/RP-TUNING-LEDGER.md`: mark `#21` Done and update `#18` status note.
  - Update `docs/superpowers/plans/2026-12-09-playtest-hygiene-async-bookkeeping.md` status to complete.

### Tests to Update & Break-It Tests to Add
- Update existing tests expecting synchronous post-turn Pedant/Scribe completion (`tests/engine.test.mjs`, `tests/turn-engine-reply-log.test.mjs`, `tests/private-thoughts.test.mjs`) to `await engine.awaitBookkeeping(campaignId)` before inspecting post-turn Scribe DB state, JSONL `turn` summary, or `store.close()`, and update `tests/http.test.mjs` stubs + `tests/ui.test.mjs` `createBrowserHarness` mock route for `GET /api/campaigns/:id/bookkeeping`.
- Add break-it concurrency & lifecycle tests:
  - `tests/engine.test.mjs`:
    - `runTurn` resolves with `bookkeepingPending: true` BEFORE a gated slow Pedant/Scribe promise resolves, releases `isInFlight(campaignId) === false`, and does NOT invoke `emit` from the background task.
    - Next `runTurn` emits `phase: 'bookkeeping'`, waits for previous Scribe to write its facts, then loads the freshly updated `scribeState` into Director (proving zero stale-book read).
    - Aborting the waiting second `runTurn`'s `signal` throws `AbortError` without aborting the first turn's background bookkeeping.
    - `regenerateLastTurn` aborts + awaits slow Pedant/Scribe so late findings/facts from the superseded turn NEVER land in SQLite.
    - `deleteLastTurnPair` / `editTurn` throw `ConflictError` if called directly while bookkeeping is pending.
    - Background Pedant/Scribe throw records `lastError` in `getBookkeepingStatus` without unhandled rejection and still writes the `ReplyLog` `turn` record.
  - `tests/http.test.mjs`:
    - During slow background bookkeeping after `done`: `PATCH /api/campaigns/:id` (Scene save) succeeds `200` immediately (zero `409`), while `GET /api/campaigns/:id/bookkeeping` returns `pending: true`, is exempt from `RateLimiter` (>150 rapid calls -> all `200`), and flips to `pending: false` once settled.
    - `DELETE /api/campaigns/:id/turns/last`, `PATCH /api/campaigns/:id/turns/:id`, `DELETE /api/campaigns/:id`, `POST /api/campaigns/:id/characters`, and `POST /api/campaigns/:id/findings/dismiss-all` coordinate cleanly with slow bookkeeping (zero `409`, zero lost updates, zero late writes).
    - `WorldsServer.stop()` aborts and drains active bookkeeping before closing store / pushing R2 snapshot.
  - `tests/ui.test.mjs`:
    - `done` with `bookkeepingPending: true` unlocks composer immediately, polls `GET /api/campaigns/:id/bookkeeping`, refreshes Findings badge & Book once `pending` becomes `false`, and displays warning alert on non-null `lastError`.
    - Switching campaigns cancels the prior campaign's poll timer cleanly, and switching to a campaign with `pending: true` attaches polling.

### Verification
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` -> 0 hits
- `node --test universe/worlds/tests/engine.test.mjs universe/worlds/tests/turn-engine-reply-log.test.mjs universe/worlds/tests/private-thoughts.test.mjs universe/worlds/tests/http.test.mjs universe/worlds/tests/ui.test.mjs`
- Full `node --test universe/worlds/tests/*.test.mjs`
