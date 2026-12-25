# Playtest Hygiene, Model Defaults & Async Post-Turn Bookkeeping Design

Date: 2026-12-09
Scope: `universe/worlds`
Status: Approved by operator (2026-12-09)
Ledger items covered: `RP #18` (partial: default models & per-stage token caps), `RP #21` (async post-turn bookkeeping), live Scribe subject-label corruption (`f6827d13`), Ensemble Narrator quiet-room walk-on obedience (`f6827d13`), Zeta importer Turn-1 starting presence (`f6827d13`, `4033f65a`).

---

## 1. Goals & Problem Statement

Playtesting *Echoes of Eldoria* in both Ensemble (`f6827d13`) and Solo (`4033f65a`) exposed five concrete friction points:

1. **Post-turn lock wait (`RP #21`):** Director + Narrator finish in ~7–10s, then the SSE stream and exclusive campaign lock stay held for another ~17–21s while Pedant and Scribe run. Switching between 2–3 active campaigns, reloading tabs, or tweaking Inspector Scene/Settings right after reading prose either stalls, hits `409 Campaign busy`, or cancels Scribe mid-flight.
2. **Stale model defaults & uncapped logic calls (`RP #18`):** `recommended-models.json` still defaults `director` and `brainRound` to `nousresearch/hermes-4-405b` (which ignores `reasoning: minimal` and hits `maxTokens: 8000` loops), and every logic stage (`Director`, `Pedant`, `Scribe`, `BrainRound`) sends the full `replyReserve` (`8000`).
3. **Live Scribe subject corruption (`f6827d13`):** Weak Scribe outputs emitted `F62 Corwin | condition | ...` (auto-creating junk subjects named `F62 Corwin`, `F70 Hana`, `F77 Well`) and `Danath (character)` under `=== SUBJECTS` (missing `|`, causing refusal).
4. **Ensemble Narrator unprompted walk-ons (`f6827d13`):** Ensemble Narrator Rule 1 unconditionally pushes `"lively walk-on NPCs"`, and `[Stage note]` never signals when a private/empty room has zero walk-ons, causing Narrator to walk in visitors even when Director emits `<walkons enter="">`.
5. **Zeta importer Turn-1 roster dump (`f6827d13`, `4033f65a`):** `ZetaPlotStructurer` defaults every imported cast member to `present: true` (Ensemble) and every imported NPC to `active: 1` (Solo), crowding Turn 1 with the entire cast even when the opening scene is solo.

---

## 2. Locked Operator Decisions

| Fork | Decision |
|---|---|
| Scope | Option B: Playtest hygiene + model defaults & stage caps + server-managed async post-turn bookkeeping (`RP #21`). |
| 1 — Async post-turn bookkeeping | **Option B:** Close SSE immediately on `committed` -> `done`; run Pedant + Scribe as a server-managed per-campaign background bookkeeping task with explicit conflict coordination, shutdown drain, and a lightweight status poll for live Findings/Book UI refresh. |
| 2 — Model defaults & `maxTokens` caps | **Option A:** `google/gemini-3.8-flash` on `composer` and `main`; `deepseek/deepseek-v4.1-flash-1017` on `director`, `recurring`, `scribe`, and `brainRound`. Logic-stage `maxTokens` capped at `Math.min(stageCap, replyReserve)`: `Director = 1500`, `Pedant = 1500`, `Scribe = 3000`, `BrainRound = 2500`. Prose stages and generators keep full `replyReserve`. |
| 3 — Scribe subject-label guard | **Option A:** Strip leading `F\d+\s+` prefixes in `ScribeAnswer.label`, reject bare `F\d+` fact IDs as `Name`, and accept trailing ` (character\|group\|place\|item\|world)` in `ScribeAnswer.Readers.SUBJECTS` when a line has no `\|`. |
| 4 — Ensemble Narrator walk-ons | **Option A:** Make Ensemble Narrator Rule 1 conditional on present/called/entering walk-ons, and append a quiet-room cue in `[Stage note]` when `activeWalkOns` and `walkOnsEnter` are empty (and no encounter was accepted) in a `private` or `empty`-busy scene. |
| 5 — Zeta importer Turn-1 presence | **Option A:** Default imported cast to absent (`present: false` in Ensemble) / departed (`active: false` in Solo `openingEncounterNpcs`), marking present/active only for characters present in the opening scene, plus an opt-in `--all-present` CLI flag. |
| Backlog ruling (logged to ledger) | Record **Multi-model refusal / explicit-content routing** in `docs/MAJOR-TASKS-LEDGER.md` (fallback to an uncensored model or retry with non-explicit guidance instead of refusing consenting-adult scenes or letting models invent unapproved explicit scenarios). |

---

## 3. Component Design

### 3.1 Server-Managed Async Post-Turn Bookkeeping (`RP #21`)

#### Architecture & Lifecycle (`src/engine/TurnEngine.mjs`)
- Add per-campaign bookkeeping state tracked in `TurnEngine`:
  - `#bookkeepingJobs = new Map()` (`campaignId -> { promise: Promise<void>, controller: AbortController, turnSeq: number, startedAt: number }`)
  - `#bookkeepingStatus = new Map()` (`campaignId -> { pending: boolean, lastCompletedSeq: number, lastError: string | null }`)
- Expose explicit lifecycle methods on `TurnEngine`:
  - `isBookkeepingPending(campaignId)`: returns `this.#bookkeepingJobs.has(campaignId)`.
  - `getBookkeepingStatus(campaignId)`: returns frozen `{ pending, lastCompletedSeq, lastError }` (default `{ pending: false, lastCompletedSeq: 0, lastError: null }`).
  - `awaitBookkeeping(campaignId, { signal } = {})`: if a job exists, awaits it (racing `signal` if provided — if `signal` aborts while waiting, stops waiting and throws `AbortError` without aborting the background bookkeeping job itself).
  - `abortBookkeeping(campaignId, { clearStatus = false } = {})`: if a job exists, aborts its internal `AbortController` and awaits its promise to settle so zero late SQLite writes can interleave; if `clearStatus` is true, also deletes `#bookkeepingStatus.get(campaignId)`.
  - `abortAllBookkeeping()`: aborts and awaits all active entries in `#bookkeepingJobs` (used by `WorldsServer.stop()`).
- **When a turn runs (`runTurn` and `regenerateLastTurn`):**
  1. In `runTurn`: right after `#acquireLock(campaignId)`, input checks, and `#throwIfAborted(signal)` — **BEFORE `#loadCampaignSnapshot(campaignId)` and `this.#scribeService.loadState(campaignId)` (line 296)** so Director/Narrator/CharacterBrain never read stale `scribeState` — if `#bookkeepingJobs.has(campaignId)`, emit `phase: { phase: 'bookkeeping' }` (so the browser shows `"Finishing memory update..."`) and `await this.awaitBookkeeping(campaignId, { signal })`.
  2. In `regenerateLastTurn`: right after `#acquireLock(campaignId)` and `#throwIfAborted(signal)` — **BEFORE `getLatestTurnPair`, `#loadCampaignSnapshot`, and `scribeService.loadState` (line 348)** — call `await this.abortBookkeeping(campaignId)` so any in-flight Pedant/Scribe for the superseded turn is cancelled and settled BEFORE SQLite rolls back or reads state.
  3. On `deleteLastTurnPair` / `editTurn`: `Router` awaits `this.#turnEngine.abortBookkeeping(campaignId)` inside `#withCampaignLock(campaignId, { exclusive: true })` before calling them; additionally `deleteLastTurnPair` and `editTurn` guard synchronously with `if (this.isBookkeepingPending(campaignId)) { throw new ConflictError(...); }` so direct non-Router callers can never race active bookkeeping.
  4. After `this.#store.runTransaction(...)` commits `userTurn` + `assistantTurn`:
     - Decide synchronously whether post-turn bookkeeping has any work to run:
       - `willRunPedant = profile.runsPedant && this.#pedantService !== null && settings.pedantEnabled && scribeState !== null && (scribeState.facts.length > 0 || scribeState.subjects.length > 0)`
       - `willRunScribe`: same condition as today (`gateResult.sceneChanged && priorSceneMaxSeq > 0`, OR `campaign.scribeInterval > 0 && countTurnsSinceScribe(campaign.id) >= campaign.scribeInterval`).
     - Emit `committed` event (unchanged payload).
     - **If `willRunPedant || willRunScribe` (and `signal` is not already aborted):**
       - Launch `#startBookkeeping(...)` with a fresh internal `AbortController` (decoupled from the HTTP SSE request's `signal` so closing SSE or switching/reloading tabs does NOT abort Pedant/Scribe). Detached `#startBookkeeping` **never calls `emit`** (the SSE stream is already closing).
       - Record the job in `#bookkeepingJobs` and set `#bookkeepingStatus` to `{ pending: true, lastCompletedSeq: previousSeq, lastError: null }`.
       - Return from `runTurn` / `regenerateLastTurn` immediately with `bookkeepingPending: true` (`#inFlight` is released in `finally`, `Router` sends `done` with `bookkeepingPending: true`, closes SSE, and releases `#withCampaignLock`).
       - Inside `#startBookkeeping`:
         1. Run Pedant (if `willRunPedant` and `!jobController.signal.aborted`). Capture `pedantSummary` + warnings.
         2. Run Scribe (if `willRunScribe` and `!jobController.signal.aborted`). Capture `scribeSummary` + warnings.
         3. Write the `ReplyLog` `turn` record (with accurate `pedant`, `scribe`, and `warnings`) once bookkeeping completes or aborts so no committed turn is missing from the reply log.
         4. In `finally`: only if `#bookkeepingJobs.get(campaignId) === job`, delete from `#bookkeepingJobs` and update `#bookkeepingStatus` to `{ pending: false, lastCompletedSeq: committed.assistantTurn.seq, lastError: firstWarningOrNull }`.
         5. Never let an unhandled rejection escape `#startBookkeeping` (catch all errors, log via `serverLog`, store `lastError`, settle cleanly).
     - **If neither Pedant nor Scribe will run** (e.g. Solo campaigns, or Ensemble turns between `scribeInterval` ticks with Pedant disabled/empty book):
       - Log the `ReplyLog` `turn` record synchronously as today, return `bookkeepingPending: false` (zero background job created).

#### Coordination Matrix (`src/http/Router.mjs` & `src/server.mjs`)
- **Exclusive campaign lock (`#withCampaignLock` / `#requireIdleCampaign`)** continues to guard active turns, regeneration, brain rounds, and manual scribe calls — releasing immediately when SSE closes on `done`.
- **Non-conflicting mutations (NEVER wait on or fail due to background bookkeeping):**
  - `PATCH /api/campaigns/:id` (Scene edits, settings, models, sampling, prose controls, rules, styles, encounter config)
  - Card-entry CRUD (`POST/PATCH/DELETE /api/campaigns/:id/characters/:characterId/entries*`)
  - Glossary CRUD
  - Encounter NPC CRUD
  - Campaign Builder & Inspector generator calls
  - Read-only `GET` endpoints (including switching between 2–3 campaigns)
- **Book/Findings/Turn-conflicting operations (wrapped in `#withCampaignLock` where async `await` is added so a concurrent `runTurn` cannot interleave during the `await`):**
  - `POST /api/campaigns/:id/turns` (`play`): `TurnEngine.runTurn` awaits `#bookkeepingJobs` transparently inside `#withCampaignLock` (emitting `phase: 'bookkeeping'` if pending).
  - `POST /api/campaigns/:id/turns/regenerate`: `TurnEngine.regenerateLastTurn` aborts + awaits `#bookkeepingJobs` inside `#withCampaignLock` before rolling back.
  - `DELETE /api/campaigns/:id/turns/last` & `PATCH /api/campaigns/:id/turns/:turnId`: wrap in `#withCampaignLock(campaignId, { exclusive: true })`, `await this.#turnEngine.abortBookkeeping(campaignId)`, then mutate turns.
  - `DELETE /api/campaigns/:id`: check `#activeCampaignLlmCounts.get(campaignId) > 0` before entering `#withCampaignLock(campaignId, { exclusive: true })` (and verify no extra concurrent non-exclusive LLM op inside), `await this.#turnEngine.abortBookkeeping(campaignId, { clearStatus: true })`, then delete campaign.
  - `POST /api/campaigns/:id/characters`, `PATCH /api/campaigns/:id/characters/:characterId`, `DELETE /api/campaigns/:id/characters/:characterId` (mutate `scribe_books.book_json` via `#syncCharacterInBook`): wrap in `#withCampaignLock(campaignId, { exclusive: true })` and `await this.#turnEngine.awaitBookkeeping(campaignId)` before mutating/syncing the book.
  - `POST /api/campaigns/:id/memory/update`, `POST /api/campaigns/:id/memory/tell` (preview & commit), `POST /api/campaigns/:id/memory/muse`, `POST /api/campaigns/:id/brain/rounds`: `await this.#turnEngine.awaitBookkeeping(campaignId)` inside `#withCampaignLock` before reading/updating the book.
  - `POST /api/campaigns/:id/findings/:findingId/resolve` & `POST /api/campaigns/:id/findings/dismiss-all`: wrap in `#withCampaignLock(campaignId, { exclusive: true })` and `await this.#turnEngine.awaitBookkeeping(campaignId)` before mutating findings.
- **New lightweight status endpoint (`src/http/Router.mjs`):**
  - `GET /api/campaigns/:id/bookkeeping` -> `200 { pending: boolean, lastCompletedSeq: number, lastError: string | null }` (`404` if campaign missing).
  - **RateLimiter exemption:** Exempt `GET /api/campaigns/:id/bookkeeping` BEFORE `this.#rateLimiter.consume(...)` (`Router.mjs:687`) so 1.5s polling across 2–3 open tabs never hits `429`.
- **SSE `done` payload (`Router.mjs:3278-3287`):**
  - Include `bookkeepingPending: Boolean(result.bookkeepingPending)` in `#runSseStream`'s `done` event data.
- **Graceful shutdown (`src/server.mjs`):**
  - Pass `turnEngine` into `new WorldsServer({ ..., turnEngine })`.
  - In `WorldsServer.stop()`, after aborting `#activeControllers` and closing `#httpServer` and BEFORE `this.#syncService.pushSnapshot(...)` and `this.#store.close()`, call `await this.#turnEngine.abortAllBookkeeping()` so zero background Pedant/Scribe writes can occur during R2 upload or after SQLite closes.

#### Browser Refresh (`public/app.mjs` & `public/api.mjs`)
- Add `WorldsApi.getBookkeepingStatus(campaignId)` -> `GET /api/campaigns/:id/bookkeeping`.
- Add `Phase.Bookkeeping: 'bookkeeping'` -> `PhaseLabel.Bookkeeping: 'Finishing memory update...'`.
- On SSE `done`:
  - `this.#applyTurnState(data?.sceneState, data?.encounterNpcs)`
  - If `!this.#isSoloCampaign()`:
    - If `data?.bookkeepingPending === true`: start a lightweight per-campaign poll timer (`1500 ms` interval, tracked by generation token so switching campaigns or starting a new turn cancels the old timer cleanly).
    - Each poll calls `getBookkeepingStatus(campaignId)`. While `pending === true`, schedule the next tick. Once `pending === false`, stop polling and refresh `findings`, `memory`, `rulings`, and `brainPending` (and surface non-null `lastError` via `#composerBar.setAlert(lastError, { level: 'warning' })`).
    - If `data?.bookkeepingPending !== true`: refresh immediately as today.
- On `selectCampaign(campaignId)` (`public/app.mjs:1434`), if `!this.#isSoloCampaign()`, check `getBookkeepingStatus(campaignId)` once (ignoring missing/offline gracefully); if `pending === true`, attach the poll timer so switching back to a campaign picks up its Findings badge and updated Book automatically.

---

### 3.2 Model Defaults & Per-Stage `maxTokens` Caps (`RP #18`)

#### `src/openrouter/recommended-models.json`
```json
{
  "defaultSlots": {
    "director": "deepseek/deepseek-v4.1-flash-1017",
    "composer": "google/gemini-3.8-flash",
    "main": "google/gemini-3.8-flash",
    "recurring": "deepseek/deepseek-v4.1-flash-1017",
    "scribe": "deepseek/deepseek-v4.1-flash-1017",
    "brainRound": "deepseek/deepseek-v4.1-flash-1017"
  }
}
```
- Existing saved campaigns and saved global `settings` rows in SQLite are untouched unless the user resets defaults or starts a fresh DB/campaign.

#### Logic-Stage `maxTokens` Caps
Define frozen stage caps in each stage's `Settings`:
- `Director.Settings.MaxOutputTokens = 1500` -> in `Director.planTurn` (`src/engine/Director.mjs:1161`), send `maxTokens: replyReserve === null ? Director.Settings.MaxOutputTokens : Math.min(replyReserve, Director.Settings.MaxOutputTokens)`.
- `PedantService.Settings.MaxOutputTokens = 1500` -> in `PedantService.checkTurn`, send `maxTokens: Math.min(replyReserve, PedantService.Settings.MaxOutputTokens)`.
- `ScribeService.Settings.MaxOutputTokens = 3000` -> in `ScribeService.#analyzeRange` (both `client.complete` calls, and update the cutoff error message at line 933 to report the effective capped `maxTokens`) AND `ScribeService.tellPreview` (`line 1047`), send `maxTokens: Math.min(replyReserve, ScribeService.Settings.MaxOutputTokens)`.
- `BrainRoundService.Settings.MaxOutputTokens = 2500` -> in both `client.complete` calls in `BrainRoundService.mjs`, send `maxTokens: Math.min(replyReserve, BrainRoundService.Settings.MaxOutputTokens)`.
- `ReplyStream` (`Narrator`, `CharacterBrain`), `CampaignGeneratorService`, `MuseService`, and `ZetaPlotStructurer` continue sending full `replyReserve` (or existing settings) so long Novelistic prose and large plot imports are never clipped.

---

### 3.3 Scribe Subject-Label Guard (`src/scribe/ScribeAnswer.mjs`)

1. **`ScribeAnswer.label(raw)`:**
   - After trimming leading/trailing markdown/list edge characters (existing lines 350–358):
     - If `settings.FactId.test(label)` (bare `F12`, `f220`): return `null` (refused as `Reason.Name`).
     - Strip leading fact-ID prefix `settings.FactIdPrefix` (`/^(?:F\d+\s+)+/i`) — e.g. `F62 Corwin` -> `Corwin`, `F77 Well` -> `Well` — and re-trim.
     - Re-check `label.length === 0`, `label.length > settings.MaxLabel`, `FactId.test(label)` (defensive), `HasContent`, and `name === NarratorName`.
   - Because `ScribeAnswer.label` is used by `SUBJECTS`, `NAMES`, `FACTS`, `CHANGES`, `TOLD`, `SCENES`, and `CONTRADICTIONS`, fixing it in one place automatically cleans every Scribe block!
2. **`ScribeAnswer.parse` & `ScribeAnswer.Readers.SUBJECTS`:**
   - In `ScribeAnswer.parse` (`src/scribe/ScribeAnswer.mjs:982-1028`), when `block === 'SUBJECTS'` and a line has no `|` (`!piped`), check if the line matches trailing parenthesized subject kind (`/^([\s\S]+?)\s*\((character|group|place|item|world)\)\s*$/i`, after existing header/`(none)` checks). If matched, convert into `[match[1].trim(), match[2].trim()]` and pass into `Readers.SUBJECTS` instead of quarantining and resetting `block = settings.Unknown`.
   - Keep existing `fields.length === 2` (`Label | kind`) behavior unchanged so `Oswin (Tamsin's uncle) | character` continues to parse as label `"Oswin (Tamsin's uncle)"`, kind `"character"`.

---

### 3.4 Ensemble Narrator Walk-On Obedience (`src/engine/Narrator.mjs`, `src/engine/TurnEngine.mjs`)

1. **`Narrator.mjs` (Ensemble Rule 1, line 252, and Ensemble `[Stage note]` cue, line 320):**
   - Replace the unconditional `"ground the room with vivid sensory texture and lively walk-on NPCs"` phrasing in Ensemble Rule 1 with conditional phrasing:
     `"1. Role, \"Yes, and\" & walk-ons: Embrace \"yes, and\"—accept what the player just introduced and ground the room with vivid sensory texture, expanding the beat with grounded props and movement. Voice walk-on or non-cast NPCs when they are already in the scene, called or introduced by the player, or entering in [Stage note]—never invent uninvited visitors in a private or empty room. When a walk-on or unnamed NPC acts or speaks in a distinct beat (including recurring walk-ons like an innkeeper or slaver), start a new line with @Name: (such as @Slaver: or @Barkeep:) so both their action and double-quoted (\"...\") dialogue stay in their beat, woven in ${narratorRuleVoice} book prose; start a new line with @: to return to scene narration."`
   - Update the Ensemble `Yes, and:` stage cue (`Narrator.mjs:320`) from `"...vivid room texture, and active walk-on beats..."` to `"...vivid room texture, and any walk-on beats in the scene..."` so `[Stage note]` never contradicts the quiet-room cue.
2. **`TurnEngine.mjs` (Ensemble `[Stage note]` walk-on lines, lines 1681–1688):**
   - When `!profile.usesEncounterNpcs`:
     - Keep existing `Walk-ons entering: ...` and `Walk-ons leaving: ...` lines.
     - If `nextState.activeWalkOns.length === 0 && plan.walkOnsEnter.length === 0 && !plan.encounterAccepted && (nextState.sceneType === SceneType.Private || nextState.busyLevel === BusyLevel.Empty)`:
       - Push `engineSettings.EnsembleQuietRoomNote` (`'No walk-on NPCs are present; keep the scene to atmosphere and surroundings unless the player explicitly calls or introduces someone.'`) to `directionParts`.

---

### 3.5 Zeta Importer Turn-1 Starting Presence (`src/store/SqliteStore.mjs`, `src/import/ZetaPlotStructurer.mjs`, `src/import/ZetaPlotImporter.mjs`, `scripts/import-zeta-plot.mjs`)

1. **`SqliteStore.mjs`:**
   - Add `'active'` to `SqliteStore.Settings.WizardOpeningNpcKeys`.
   - In `#normalizeNpcCreateDto(dto)`: accept optional `active` (`boolean`, default `true`; throw `TypeError` if provided and not boolean).
   - In `#insertEncounterNpcRow(npcFields)`: bind `npcFields.active === false ? 0 : 1` instead of hardcoded `1` for the `active` column (existing callers omitting `active` continue inserting `1`).
2. **Opening-text presence helper in `ZetaPlotStructurer.mjs`:**
   - Add `#inferOpeningPresence(parsedPlot)` returning a `Set<string>` of lowercase cast slugs actually present in the opening scene:
     - Guard `Array.isArray(parsedPlot.openingBeats)`: collect beats from `parsedPlot.openingBeats` when non-empty; if `openingBeats` is empty and `Array.isArray(parsedPlot.historyTurns)` is non-empty (i.e. `--with-history`), inspect the latest turn's `beats` (or `rawText`) so resumed-history imports reflect who is in the scene.
     - Read `{ speakerName, text }` from each beat (matching `ZetaPlotReader.mjs:716-720`).
     - For each cast member, mark present if either:
       - a beat's `speakerName` matches the member's `name` or `slug` (case-insensitive), OR
       - the beat `text` mentions the member's full `name` or first name (length >= 3, escaped word-boundary regex).
     - If no beats are available, returns an empty `Set`.
3. **`ZetaPlotStructurer.buildDeterministicPayload(parsedPlot, options)` & `ZetaPlotStructurer.structure(parsedPlot, options)`:**
   - Accept optional `allPresent = false` (boolean; validate boolean -> `TypeError` if not).
   - Update `#sanitizeNpcRecord` to accept and emit `active: boolean` (default `true`).
   - **Deterministic (`--no-parse`) mode:**
     - Compute `openingPresentSlugs = allPresent ? null : ZetaPlotStructurer.#inferOpeningPresence(parsedPlot)`.
     - Ensemble: `present: allPresent ? true : openingPresentSlugs.has(member.slug.trim().toLowerCase())` (do NOT blindly trust `ZetaPlotReader`'s default `member.present: true`).
     - Solo: include `active: allPresent ? true : openingPresentSlugs.has(member.slug.trim().toLowerCase())` on each `openingEncounterNpcs` entry.
   - **LLM-structured mode:**
     - Initialize `castPresenceBySlug` for every cast member to `allPresent ? true : openingPresentSlugs.has(slugLower)` (NOT `true`).
     - When the structurer LLM returns `<scene ...>` and `!allPresent`:
       - Check `Object.hasOwn(sceneAttrs, settings.Attr.Present)` (NOT `rawPresent.length > 0`!) so `<scene present=""/>` or `<scene present="frost"/>` explicitly marks all cast `false` instead of skipping the update.
       - Parse valid cast slugs in `rawPresent` into `matchedCastSlugs` and set every `castPresenceBySlug` entry to `matchedCastSlugs.has(slugKey)`.
       - If `<scene>` omits the `present` attribute completely, keep the opening-text `castPresenceBySlug` (default `false` unless present in opening beats).
     - **Ensemble:** `present: allPresent ? true : (castPresenceBySlug.get(slugLower) ?? false)`.
     - **Solo:** pass `active: allPresent ? true : (castPresenceBySlug.get(slugLower) ?? false)` onto every `openingEncounterNpcs` record so Solo imported cast who are NOT in the opening scene start in `encounter_npcs` with `active = 0` (`departed`), ready for Director to bring in later.
4. **CLI & Importer wiring (`scripts/import-zeta-plot.mjs`, `src/import/ZetaPlotImporter.mjs`):**
   - Add `--all-present` boolean flag to `ZetaPlotCli.Settings.Flag` and `Usage`, parsed into `allPresent: boolean` (default `false`), forwarded through `ZetaPlotImporter.run({ ..., allPresent })` into `ZetaPlotStructurer`.

---

## 4. Compatibility, Safety & Edge Cases

- **Zero DB schema changes:** `encounter_npcs.active` already exists (`0` or `1`). No `SchemaUpgrades` bump needed.
- **No breaking API changes:**
  - `done` SSE payload adds optional `bookkeepingPending: boolean`; existing fields (`sceneState`, `encounterNpcs`) remain identical.
  - `GET /api/campaigns/:id/bookkeeping` is purely additive.
  - `WizardOpeningNpcKeys` adds optional `active` defaulting to `true`, keeping Campaign Builder Wizard payloads 100% unchanged.
  - Existing tests calling `TurnEngine.runTurn` / `regenerateLastTurn` in Ensemble mode that assert Pedant findings or Scribe updates right after `runTurn` returns will be audited and updated (or call `await turnEngine.awaitBookkeeping(campaignId)`) as part of the plan.
- **Race safety:**
  - Every `TurnEngine` bookkeeping promise is wrapped with `try/catch/finally` so it can NEVER trigger `unhandledRejection`.
  - Identity check (`#bookkeepingJobs.get(campaignId) === job`) in `finally` prevents a cancelled old job from clobbering a newer job's map entry.
  - `abortBookkeeping` aborts the `AbortController` AND awaits the job promise so SQLite writes from the aborted job cannot interleave with `deleteLastTurnPair`, `regenerateLastTurn`, `editTurn`, or `deleteCampaign`.
  - `WorldsServer.stop()` aborts & awaits all active bookkeeping jobs before R2 snapshot push and before `store.close()`.
- **Rate limiting on polling:** `GET /api/campaigns/:id/bookkeeping` is exempted before `this.#rateLimiter.consume(...)` (`Router.mjs:687`) so 1.5s polling across 2–3 tabs never hits `429`.

---

## 5. Ledger Sync (Included in Implementation)

- Update `docs/MAJOR-TASKS-LEDGER.md`:
  - Record completed foundation for this initiative once shipped.
  - Update `Scribe / Pedant / Muse Pipeline, Latency & Model Defaults (RP #18, RP #21)` to note `RP #21` async bookkeeping + `hermes-4-405b` removal + logic-stage `maxTokens` caps shipped, leaving dedicated Pedant slot, Muse audit, and periodic book pass queued.
  - Add **Multi-model refusal / explicit-content routing** under `Parked Backlog & Known Limits` (or `Scribe / Pedant / Muse Pipeline` / prose resilience).
- Update `docs/RP-TUNING-LEDGER.md`:
  - Mark `#21` Done once shipped, and update `#18` status note.
