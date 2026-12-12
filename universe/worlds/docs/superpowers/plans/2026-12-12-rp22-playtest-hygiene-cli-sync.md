# RP #22 Implementation Plan: Playtest Hygiene Pass 2 & Offline CLI R2 Sync

Date: 2026-12-12
Scope: `universe/worlds`
Design Spec: `docs/superpowers/specs/2026-12-12-rp22-playtest-hygiene-cli-sync-design.md` (Approved 2026-12-12)
Status: Complete — Task 1 Done (`5ddab79`), Task 2 Commit-ready (2026-12-12)

Execution rule: One task at a time, each leaving the full `node --test` suite green and commit-ready. No task starts until the operator commits the previous task. Code laws and `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` apply to every touched source and test file.

---

## Task 1 — Engine Prompt Hygiene (`DoorwaySceneRule`, `AntiLoopRule`, `PhysicalStateAndPropRule`) & 1-Shot `SceneGate` Director Re-Plan

### Files
- `src/openrouter/ReplyLogAction.mjs`
- `src/engine/SceneGate.mjs`
- `src/engine/Director.mjs`
- `src/engine/Narrator.mjs`
- `src/engine/CharacterBrain.mjs`
- `src/engine/TurnEngine.mjs`
- `tests/rp22-hygiene.test.mjs` (new)
- Updates in `tests/reply-log.test.mjs`, `tests/story-drive-stage3-engine.test.mjs`, `tests/private-thoughts.test.mjs`, `tests/solo-engine.test.mjs`

### Exact Changes & Signatures

1. **`src/openrouter/ReplyLogAction.mjs`:**
   - Add `DirectorGateReplan: 'director_gate_replan'` to `ReplyLogAction`, `AllValues`, and `label()` (`'Director Gate Replan'`).

2. **`src/engine/SceneGate.mjs`:**
   - In `SceneGate.evaluate` (`playerHeader !== null`, lines 274–290): when `plan.clockReport === null` and `plan.sceneClock !== null && plan.sceneClock !== undefined`, also compare `plan.sceneClock` against `nextClock`, recording `{ kind: Clock, reason: PlayerHeaderBinding }` if Director emitted a conflicting `<scene>` clock without a `<time>` tag.

3. **`src/engine/Director.mjs`:**
   - Add frozen `Director.Settings.DoorwaySceneRule` and `Director.Settings.AntiLoopRule` (placed as unnumbered rules right alongside `EpistemicRule` / `CampaignHooksRule` in both Solo and Ensemble prompts — zero impact on numbered rule indices `1..15`).
   - Add optional `gateCorrection = null` parameter to `Director.planTurn` (`gateCorrection === null || typeof gateCorrection === 'string'`, `TypeError` otherwise).
   - When `trimmedGateCorrection.length > 0`, wrap in `<gate_correction>...</gate_correction>` and append to `soloFixedAfter` (Solo) and `fixedAfterHistory` (Ensemble) so it is mandatory under `RequestBudget` and included in `FormatRepair.run` without touching `glossaryHaystack`.

4. **`src/engine/Narrator.mjs`:**
   - Add frozen `Narrator.Settings.PhysicalStateAndPropRule` and insert into `rulesLines` immediately after `settings.EpistemicRule` (BEFORE Solo `WRONG:`/`RIGHT:` and BEFORE Ensemble `EnsembleSecretRule`, preserving all existing index assertions).

5. **`src/engine/CharacterBrain.mjs`:**
   - Add frozen `CharacterBrain.Settings.AntiLoopRule` and `CharacterBrain.Settings.PhysicalStateAndPropRule` and insert into `rulesLines` immediately after the inline `Information boundary:` rule (`CharacterBrain.mjs:357`, BEFORE `CanonRule*` / `LorebookRule` / shape line).

6. **`src/engine/TurnEngine.mjs`:**
   - Capture `const initialMode = effectiveMode;` before Attempt 0 so Attempt 1 never inherits an Attempt 0 `TurnMode.Narrator` mutation.
   - Extract a clean per-attempt post-Director evaluation helper computing `attemptMode`, `resolvedBeats`, `filteredNpcAdds`, `CampaignHookRoster.applyPlan`, `nextParticipantSet`, `encounterArrived`, `visiblePlayerText`, and `SceneGate.evaluate` (called on Attempt 0 and on Attempt 1 when re-planning -> 2 callers!).
   - Trigger 1-shot re-plan ONLY when Attempt 0 has `!plan.directorMissed && hasClockOrLocationRejection && (signal === null || !signal.aborted)`:
     - `isPairedUnrequestedRelocation = clockWasRejected && plan.sceneChanged && !headerSceneChanged && (playerHeader === null || playerHeader.location === null) && !SceneGate.Settings.TravelCuePattern.test(visiblePlayerText)`.
     - `targetLocation = (locationWasRejected || isPairedUnrequestedRelocation) ? effectivePreState.location : gateResult.nextLocation`.
     - Build `gateCorrection` using ONLY authoritative locked values (`Day ${targetClock.day}, ${Clock.timeLabel(targetClock)}`, `targetLocation`, `<scene changed="no">` when staying in `effectivePreState.location && !headerSceneChanged`) — **NEVER echoing rejected clock labels or `clockReport.reason`**.
     - Call `Director.planTurn` with `gateCorrection` and `logContext: ReplyLog.mergeContext(turnLogContext, ReplyLogAction.DirectorGateReplan, { overrideAction: true })`.
     - Append returned `spendIds` to `collectedSpendIds`.
     - Rethrow `AbortError`; catch non-abort Attempt 1 errors into `turnWarnings` + `serverLog.warn` and fall back cleanly to Attempt 0's gated state + binding anchor.
     - Adopt Attempt 1 if `directorMissed === false`; keep Attempt 0 if Attempt 1 returned `directorMissed === true`.
   - Emit `director_done` **once** after final adoption; preserve Attempt 0's rejections alongside any Attempt 1 rejections in `gatedPlan.gateRejections` and log once to `serverLog.info('gate', ...)`.
   - Double-failure safety clamp & binding scene anchor: if the final adopted attempt still has a `Clock`/`Location` rejection (or Attempt 1 missed/errored):
     - If `isPairedUnrequestedRelocation` holds on the final adopted plan, clamp `sceneChanged = false`, `nextLocation = effectivePreState.location`, `nextSceneNumber = preState.sceneNumber` BEFORE running `EncounterNpcRoster.applyPlan`.
     - Append `\nBinding scene anchor: stay on Day ${nextState.day}, ${nextState.timeLabel} at ${nextState.location}; do NOT skip time or relocate.` to `effectiveSceneAnchor` passed to BOTH `Narrator` and `CharacterBrain`.

### Break-It Tests (Task 1 — `tests/rp22-hygiene.test.mjs` + existing suites)
- Prompt assertions for `DoorwaySceneRule`, `AntiLoopRule`, `PhysicalStateAndPropRule` across Solo/Ensemble `Director`, `Narrator`, and `CharacterBrain`.
- Turn #17 exact repro (`*I sit back, drinking*`, `Day 1 Night, Tavern` -> Attempt 0 emits `<scene changed="yes">Loft | Day 2 | Dawn</scene>`): verifies 1 `DirectorGateReplan` call, `<gate_correction>` locking `Day 1, Night` + `Tavern` without echoing rejected text, re-planned Tavern prose, and both Director `spendIds` recorded.
- Double-failure / Attempt 1 `directorMissed` / Attempt 1 error fallback: stops after 1 re-plan, clamps paired unrequested relocation back to `Tavern` (`sceneChanged = false`, Tavern NPCs preserved), and injects `Binding scene anchor` into BOTH `Narrator` and `CharacterBrain` `sceneAnchor` (not `mindPacket.direction`).
- `initialMode` isolation: Attempt 0 classifying as `Narrator` cut-away does NOT poison Attempt 1's `mode`.
- Non-clock/location rejections (`Fact`, `Busy`, `Setting`) trigger 0 re-plans.
- `SceneGate` `<scene>`-only clock mismatch under `playerHeader !== null` records `Clock / PlayerHeaderBinding`.
- Update impacted fixtures in `tests/reply-log.test.mjs`, `tests/story-drive-stage3-engine.test.mjs`, `tests/private-thoughts.test.mjs` (verifying `'midnight'` never leaks via `<gate_correction>`), and `tests/solo-engine.test.mjs`.

---

## Task 2 — Offline CLI R2 Sync (`R2CliSync`, `scripts/sync-r2.mjs`, `ZetaPlotImporter --sync`, `scripts/import-zeta-plot.mjs`) & Ledger Sync

### Files
- `src/sync/R2CliSync.mjs` (new)
- `scripts/sync-r2.mjs` (new)
- `src/import/ZetaPlotImporter.mjs`
- `scripts/import-zeta-plot.mjs`
- `tests/cli-sync.test.mjs` (new)
- `docs/RP-TUNING-LEDGER.md`
- `docs/MAJOR-TASKS-LEDGER.md`
- `docs/superpowers/plans/2026-12-12-rp22-playtest-hygiene-cli-sync.md`

### Exact Changes & Signatures

1. **`src/sync/R2CliSync.mjs`:**
   - Frozen class `R2CliSync` (`static Settings = Object.freeze({...})`, `static { Object.freeze(this); }`):
   - `static createSyncService({ config, fetchImpl = null })`: returns `null` when `config.r2 === null`; otherwise `new WorldSync({ transport: new R2Transport(config.r2, fetchImpl === null ? {} : { fetchImpl }), bucket: config.r2.bucket })`.
   - `static status({ config })`: opens `config.dbPath` **read-only** via `new DatabaseSync(readTarget, { readOnly: true })` (with `?immutable=1` when no `-wal`/`-shm` exists), queries `SELECT local_change_seq FROM sync_meta WHERE id = 1` (checking `sync_meta` exists first), reads `syncedChangeSeq` / `head` / `pendingHead` from `config.syncStatePath`, computes `hasUnsavedChanges`, returns frozen status DTO (zero DB/WAL mutations!).
   - `static async pull({ config, syncService = null, fetchImpl = null })`: requires configured R2 (or injected `syncService`), calls `pullOnStartup({ dbPath: config.dbPath, syncStatePath: config.syncStatePath, conflictsDir: config.conflictsDir })`, returns frozen `{ status, head, offline, conflictBackupPath, warning }`.
   - `static async push({ config, syncService = null, fetchImpl = null })`: requires configured R2 (or injected `syncService`) and existing `config.dbPath`, opens `SqliteStore(config.dbPath)` inside `try/finally { store.close(); }`, calls `pushSnapshot({ store, syncStatePath: config.syncStatePath, reason: SyncPushReason.Manual })`, maps to frozen `{ status, head, pushed, skipped, conflict, prunedCount, message, warning }`.

2. **`scripts/sync-r2.mjs`:**
   - Frozen class `R2SyncCli` (`parseCliArgs`, `run`, `main`):
   - Usage: `node scripts/sync-r2.mjs <status|pull|push> [--json] [--help|-h]` (no `--db` flag; targets `WorldsConfig.load()` default DB; tests pass custom `config` / `syncService` into `R2SyncCli.run`).
   - Exit codes:
     - `status`: `0`.
     - `pull`: `0` on `InSync | Pulled | Ready | Initialized | Recovered | ConflictBackedUp` (prints clear warning + backup path on `ConflictBackedUp`), `1` on `offline === true` or error.
     - `push`: `0` on `Saved | Unchanged`, `1` on `Conflict` (instructing operator to run `pull` first) or error.

3. **`scripts/import-zeta-plot.mjs` & `src/import/ZetaPlotImporter.mjs`:**
   - Add `Flag.Sync: '--sync'` to `ZetaPlotCli`.
   - In `ZetaPlotImporter.run({ ..., sync = false, syncService = null })`:
     - Validate `sync` (boolean) and `syncService` (`null` or `{ pullOnStartup, pushSnapshot }`).
     - Refuse `sync && dryRun` and `sync && dbPath !== null` BEFORE any DB or network call.
     - When `sync === true`:
       1. Pre-pull via `R2CliSync.pull` AFTER `resolvedConfig` and BEFORE `resolveModelAndReserve` / `readDbPreflight`; abort before DB/LLM work if `offline === true` or `conflictBackupPath !== null || status === SyncStatus.ConflictBackedUp`.
       2. Run import and close `SqliteStore` in `finally`.
       3. Post-push via `R2CliSync.push` AFTER `store.close()`; throw clear message on `conflict === true`.
       4. Attach `sync: Object.freeze({ pull: pullResult, push: pushResult })` to returned summary (omitted when `sync === false`).

4. **Ledger Sync:**
   - Mark `#22` **Done (2026-12-12)** in `docs/RP-TUNING-LEDGER.md` and add to Completed Foundations in `docs/MAJOR-TASKS-LEDGER.md`.

### Break-It Tests (Task 2 — `tests/cli-sync.test.mjs`)
- `R2CliSync.status`: verifies read-only access (no `-wal`/`-shm` created, DB mtime unchanged), reads `syncedChangeSeq` + `pendingHead`, detects unsaved changes & missing DB & unconfigured R2.
- `R2CliSync.pull` & `R2CliSync.push`: real `WorldSync` + fake `R2Transport` end-to-end (`Initialized` / `Pulled` / `InSync` / `ConflictBackedUp` / `offline` / `Saved` / `Unchanged` / `Conflict`), verifying exact exit codes (`0` vs `1`) and `--json` output in `R2SyncCli`.
- `ZetaPlotCli` & `ZetaPlotImporter.run({ sync: true })`: refuses `--sync --dry-run` and `--sync --db`, aborts on unconfigured R2 / offline pull / pull conflict BEFORE preflight DB reads or LLM calls, closes `SqliteStore` before post-push, omits `sync` when `sync === false`, and executes `pull -> import -> push` cleanly with zero conflict on subsequent `pullOnStartup`.

---

## Full Verification Gate (Every Task)
1. `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` passes with 0 findings.
2. `node --test tests/*.test.mjs` passes with 0 failures.
3. Fresh adversarial reviewer verifies each task before hand-off.
