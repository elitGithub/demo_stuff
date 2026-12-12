# Playtest Hygiene Pass 2 (`RP #22` Remainder) & Offline CLI R2 Sync — Design Spec

Date: 2026-12-12
Scope: `universe/worlds`
Status: Approved by operator (2026-12-12; builder-checked)
Ledger items covered: `RP #22` items 3–5 + Offline CLI R2 Sync (`docs/RP-TUNING-LEDGER.md`)

---

## 1. Locked Operator Decisions (2026-12-12)

| Fork | Question | Decision |
|---|---|---|
| Scope | Which remaining `RP #22` items to include | All 4 remaining items together: Director topic/monologue looping, Narrator invented physical state & prop bleed, unrequested overnight time-skip/relocation & `SceneGate` split-brain, and offline CLI R2 sync. |
| Q1 | Unrequested relocation & `SceneGate` split-brain | **Option A:** Tabletop GM **Doorway ("Bridge Beat")** prompt rule (no brittle location-keyword block) + **1-shot Director re-plan** whenever `SceneGate` rejects a `Clock` or `Location` change (`ReplyLogAction.DirectorGateReplan`), plus binding `[Stage note]` fallback anchor if the re-plan is still rejected. |
| Q2 | Director looping & Narrator physical-state / prop bleed | **Option A:** Targeted prompt rules across `Director`, `Narrator`, and `CharacterBrain` (Anti-Loop & Pushback + Physical-State & Prop Attribution). Zero extra LLM calls, zero brittle keyword heuristics. |
| Q3 | Offline CLI R2 sync | **Option A:** Dedicated `scripts/sync-r2.mjs` (`status` \| `pull` \| `push`) backed by a shared `R2CliSync` helper, plus opt-in `--sync` flag on `scripts/import-zeta-plot.mjs` (refused with `--dry-run` or custom `--db`). |

---

## 2. Goals & Anti-Goals

### Goals
1. Eliminate stored-state vs. prose split-brain when `SceneGate` rejects an unrequested Director clock or location jump, without blocking natural ambiguous player dialogue (`"Ok, let's try Bram"`).
2. Stop Director / `CharacterBrain` from looping a character through the same lecture across turns after player pushback.
3. Stop `Narrator` / `CharacterBrain` from inventing unestablished physical state (blood, wounds, stains, bindings) or transferring one character's props onto another.
4. Provide a safe, testable offline CLI workflow (`scripts/sync-r2.mjs` + `scripts/import-zeta-plot.mjs --sync`) that keeps local SQLite and Cloudflare R2 aligned without creating `local/conflicts/` backups.

### Anti-Goals (A Build That Does Any of These Fails)
- Adding a brittle travel-verb keyword gate to `SceneGate` that blocks legitimate dialogue transitions like `"Ok, let's try Bram"` or `"Lead the way"`.
- Triggering more than 1 Director re-plan per turn, or triggering a re-plan when `SceneGate` only rejected non-clock/location items (e.g. a malformed `<fact>` or `<busy>`).
- Breaking existing numbered rule assertions (`1..15`) in `Director` or index-sensitive rule assertions (`outputIndex - 1`, `outputIndex - 2`) in `Narrator`.
- Allowing `scripts/sync-r2.mjs push` to overwrite a newer remote R2 head (`SyncStatus.Conflict` MUST fail with non-zero exit code).
- Allowing `scripts/sync-r2.mjs` to take an arbitrary `--db` path that mismatches `local/sync-state.json` (R2 CLI sync always targets the configured default DB; tests inject a custom `config`).
- Opening SQLite read-write via `new SqliteStore(...)` during `scripts/sync-r2.mjs status` (must use read-only `DatabaseSync` so `status` never creates WAL files or runs migrations).
- Echoing rejected Director clock text or `clockReport.reason` inside `<gate_correction>` (prevents leaking rejected/hallucinated tokens like `"midnight"` back into user prompts).
- Changing SQLite schema version (zero schema changes needed; stays v11).

---

## 3. Part 1 — Doorway Prompt Rule & 1-Shot `SceneGate` Re-Plan

### 3.1 `ReplyLogAction.mjs`

- Add `DirectorGateReplan: 'director_gate_replan'` to `ReplyLogAction`, `AllValues`, and `label()` (`'Director Gate Replan'`).

### 3.2 `Director.mjs` — Doorway Rule & `gateCorrection` Support

1. **`Director.Settings.DoorwaySceneRule`** (unnumbered rule placed right alongside `EpistemicRule` / `CampaignHooksRule` in both Solo and Ensemble prompts — preserves all existing numbered rule indices):
   - `"Scene transitions & bridge beats (Doorway rule): Transition cleanly to a new location or time when the player explicitly moves, travels, sleeps, writes @: narration, sets a *[Day/Time]* header, or gives an OOC nudge. When the player only agrees in dialogue or has ambiguous intent (such as \"Ok, let's try Bram\" or \"Lead the way\"), do NOT teleport or jump time yet—play the departure/bridge beat in the current scene (standing up, gathering gear, heading for the door) so the player can either take another beat here or move on next turn. When the player stays in place (such as sitting back or drinking), stay in the current location and time; never invent an overnight jump or relocate the player."`
2. **`Director.planTurn` optional parameter `gateCorrection = null`:**
   - Validate `gateCorrection === null || typeof gateCorrection === 'string'` (`TypeError` otherwise).
   - When `trimmedGateCorrection.length > 0`, wrap it in `<gate_correction>...</gate_correction>` and append it to `soloFixedAfter` (Solo, `Director.mjs:941`) and `fixedAfterHistory` (Ensemble, `Director.mjs:1184`) so it is part of the mandatory budgeted prompt and included automatically in `FormatRepair.run` without affecting `glossaryHaystack`.
   - **Zero-leakage invariant:** `<gate_correction>` MUST NEVER echo the rejected Director clock text or `clockReport.reason`; state only the rejection kind/code and the authoritative locked clock and location.

### 3.3 `SceneGate.mjs` & `TurnEngine.mjs` — 1-Shot Re-Plan, Paired Relocation Clamp & Binding Anchor

1. **`SceneGate.mjs:274-290` (`playerHeader !== null` `<scene>`-only clock check):**
   - When `playerHeader !== null` and `plan.clockReport === null`, also check `plan.sceneClock` (if present) against `nextClock`, recording `Clock / PlayerHeaderBinding` if Director emitted a conflicting `<scene>` clock without a `<time>` tag.
2. **State isolation across Attempt 0 -> Attempt 1 (`TurnEngine.mjs`):**
   - Capture `const initialMode = effectiveMode;` before Attempt 0. Compute `attemptMode`, `resolvedBeats`, `filteredNpcAdds`, `CampaignHookRoster.applyPlan`, `encounterArrived`, `visiblePlayerText`, and `SceneGate.evaluate` cleanly per attempt without mutating `initialMode`; commit `effectiveMode = attemptMode` only when the final attempt is adopted.
3. **Trigger condition** (after Attempt 0's `Director.planTurn` and `SceneGate.evaluate`):
   - `hasClockOrLocationRejection = gateResult.rejectedChanges.some((entry) => entry.kind === SceneGate.Settings.RejectionKind.Clock || entry.kind === SceneGate.Settings.RejectionKind.Location)`
   - Re-plan runs ONCE (`attempt === 0`) when `hasClockOrLocationRejection && !plan.directorMissed && (signal === null || !signal.aborted)`.
4. **Authoritative target clock & location for `gateCorrection`:**
   - `targetClock = gateResult.nextClock` (`Day ${targetClock.day}, ${Clock.timeLabel(targetClock)}`).
   - `clockWasRejected = gateResult.rejectedChanges.some((entry) => entry.kind === SceneGate.Settings.RejectionKind.Clock)`.
   - `locationWasRejected = gateResult.rejectedChanges.some((entry) => entry.kind === SceneGate.Settings.RejectionKind.Location)`.
   - `isPairedUnrequestedRelocation = clockWasRejected && plan.sceneChanged && !headerSceneChanged && (playerHeader === null || playerHeader.location === null) && !SceneGate.Settings.TravelCuePattern.test(visiblePlayerText)`.
   - Determine `targetLocation`:
     - If `locationWasRejected || isPairedUnrequestedRelocation`: `effectivePreState.location` (prevents an unrequested relocation paired with a rejected overnight skip, as in Turn #17's `Day 2 Dawn` loft jump on `*I sit back, drinking*`).
     - Else: `gateResult.nextLocation`.
   - Build `gateCorrection` using ONLY authoritative locked values (never echoing rejected clock/reason text):
     - Locks `Day ${targetClock.day}, ${Clock.timeLabel(targetClock)}` and `${targetLocation}`, explicitly directs `<scene changed="no">` when `targetLocation === effectivePreState.location && !headerSceneChanged`, and instructs Director to rewrite `<scene>`, `<situation>`, `<narrator>`, and `<direction>` for that scene.
5. **Re-plan execution & error handling:**
   - Re-call `Director.planTurn` with `gateCorrection` and `logContext: ReplyLog.mergeContext(turnLogContext, ReplyLogAction.DirectorGateReplan, { overrideAction: true })`.
   - Append all returned `spendIds` to `collectedSpendIds`.
   - If Attempt 1 throws: rethrow `AbortError` (`AbortError.is(err) || signal?.aborted`); for any non-abort error (e.g. mandatory budget overflow or transient 5xx), catch, push a warning to `turnWarnings` + `serverLog.warn`, and fall back to Attempt 0's gated state + binding anchor.
   - If Attempt 1 succeeds with `directorMissed === false`: adopt Attempt 1's plan and re-evaluate `resolvedBeats`, `filteredNpcAdds`, `CampaignHookRoster.applyPlan`, `SceneGate.evaluate`, and `EncounterNpcRoster.applyPlan`.
   - If Attempt 1 returns `directorMissed === true`: keep Attempt 0's gated plan + binding anchor (never regressing to a missed plan).
   - Emit `director_done` **once** after the final adopted attempt; preserve Attempt 0's rejections alongside any Attempt 1 rejections in `gatedPlan.gateRejections` and log once to `serverLog.info('gate', ...)` so audit trails and existing gate-rejection assertions remain intact.
6. **Double-failure safety clamp & binding scene anchor:**
   - If the final adopted attempt STILL has a `Clock`/`Location` rejection (or Attempt 1 missed/errored):
     - When `isPairedUnrequestedRelocation` holds on the final adopted plan, clamp `gateResult` to `sceneChanged = false`, `nextLocation = effectivePreState.location`, `nextSceneNumber = preState.sceneNumber`, and re-run `EncounterNpcRoster.applyPlan` against `sceneChanged: false` so even a stubborn double-failing model cannot teleport the player or wipe Tavern NPCs/facts.
     - Append `\nBinding scene anchor: stay on Day ${nextState.day}, ${nextState.timeLabel} at ${nextState.location}; do NOT skip time or relocate.` to `effectiveSceneAnchor` passed to BOTH `Narrator` and `CharacterBrain` (leaving `directionParts`, `brainDirection.beatGoal`, `mindPacket.direction`, and `characterGlossaryHaystack` completely clean).

---

## 4. Part 2 — Anti-Loop / Pushback & Physical-State / Prop Attribution Rules

### 4.1 `Director.mjs`
- Add `Director.Settings.AntiLoopRule` (unnumbered rule right after `DoorwaySceneRule` in both Solo and Ensemble):
  `"Anti-loop & player pushback: Review recent turns before directing any character or walk-on. Never re-assign an argument, lecture, warning, or topic that already played out—especially when the player pushed back, brushed it off, or redirected the conversation. Pivot to a concrete reaction, concession, quiet beat, or fresh development instead of repeating the same speech."`

### 4.2 `Narrator.mjs`
- Add `Narrator.Settings.PhysicalStateAndPropRule` in `rulesLines` immediately after `settings.EpistemicRule` (and BEFORE Solo `WRONG:`/`RIGHT:` and Ensemble `EnsembleSecretRule`, preserving all existing index invariants):
  `"Physical state & prop ownership: Ground sensory texture in the environment and established canon—never invent unestablished physical conditions, injuries, blood, stains, bindings, or carried items on the player or named cast members. Keep every prop and held object anchored strictly to the specific character holding or using it; never drift or copy one character's prop onto another."`

### 4.3 `CharacterBrain.mjs`
- Add two frozen constants in `CharacterBrain.Settings` and push them into `rulesLines` immediately after the inline `Information boundary:` line (`CharacterBrain.mjs:357`, BEFORE `CanonRule*`, `LorebookRule`, and `Start directly with <thoughts>...` so `tests/engine.test.mjs:10087` stays intact):
  - `AntiLoopRule`: `"Anti-loop & pushback: Never repeat arguments, lectures, or points you already made in recent turns. When the player pushes back, deflects, or changes the subject, react naturally in the moment and move the exchange forward instead of rehashing your prior speech."`
  - `PhysicalStateAndPropRule`: `"Physical state & prop ownership: Never invent unestablished injuries, blood, stains, bindings, or carried items on yourself, the player, or other characters, and keep props anchored strictly to whoever actually holds them—never copy another character's prop onto yourself."`

---

## 5. Part 3 — Offline CLI R2 Sync (`src/sync/R2CliSync.mjs`, `scripts/sync-r2.mjs`, `ZetaPlotImporter`, `scripts/import-zeta-plot.mjs`)

### 5.1 Shared Sync Runner (`src/sync/R2CliSync.mjs`)

One frozen class `R2CliSync` (`static Settings = Object.freeze({...})`, `static { Object.freeze(this); }`) encapsulating offline R2 sync operations so `scripts/sync-r2.mjs` and `ZetaPlotImporter` share identical config/transport/conflict handling:

- `static createSyncService({ config, fetchImpl = null })`:
  - Returns `null` if `config.r2 === null`.
  - Otherwise builds `new R2Transport(config.r2, fetchImpl === null ? {} : { fetchImpl })` + `new WorldSync({ transport, bucket: config.r2.bucket })` (matching `WorldsServer.main` at `src/server.mjs:578-583` — note `config.r2` holds `{ account, accessKey, secret, bucket }` and `WorldSync` defaults `prefix` to `WorldSync.Settings.DefaultPrefix`).
- `static status({ config })`:
  - Uses `config.dbPath` and `config.syncStatePath` directly (zero read-write mutations!).
  - Checks `fs.existsSync(config.dbPath)`. If present, opens SQLite **read-only** via `new DatabaseSync(readTarget, { readOnly: true })` (mirroring `ZetaPlotImporter.readDbPreflight`: using `pathToFileURL(config.dbPath)` with `?immutable=1` when neither `-wal` nor `-shm` exists), verifies `sync_meta` exists in `sqlite_master`, and queries `SELECT local_change_seq FROM sync_meta WHERE id = 1` inside `try/finally { db.close(); }` (never creating `-wal` files or running migrations on `status`).
  - Reads `config.syncStatePath` JSON (if present) for `lastSyncedSeq = Number.isInteger(state.syncedChangeSeq) ? state.syncedChangeSeq : null`, `lastSyncedHead = typeof state.head === 'string' ? state.head : null`, and `pendingHead = typeof state.pendingHead === 'string' ? state.pendingHead : null`.
  - Computes `hasUnsavedChanges` consistently with `WorldSync.hasUnsavedChanges` (`dbExists && localChangeSeq !== null && (pendingHead !== null || lastSyncedSeq === null || localChangeSeq > lastSyncedSeq)`).
  - Returns frozen `{ configured: config.r2 !== null, bucket: config.r2?.bucket ?? null, prefix: config.r2 !== null ? WorldSync.Settings.DefaultPrefix : null, dbPath: config.dbPath, dbExists, localChangeSeq, lastSyncedSeq, lastSyncedHead, pendingHead, hasUnsavedChanges }`.
- `static async pull({ config, syncService = null, fetchImpl = null })`:
  - Resolves `activeSync = syncService ?? R2CliSync.createSyncService({ config, fetchImpl })`; throws clear error `'R2 sync is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET.'` if `null`.
  - Calls `activeSync.pullOnStartup({ dbPath: config.dbPath, syncStatePath: config.syncStatePath, conflictsDir: config.conflictsDir })`.
  - Returns frozen pull outcome `{ status, head, offline, conflictBackupPath, warning }`.
- `static async push({ config, syncService = null, fetchImpl = null })`:
  - Resolves `activeSync = syncService ?? R2CliSync.createSyncService({ config, fetchImpl })`; throws if `null`.
  - Verifies `config.dbPath` exists (`Error` if missing).
  - Opens `SqliteStore(config.dbPath)` inside `try/finally { store.close(); }`, calls `activeSync.pushSnapshot({ store, syncStatePath: config.syncStatePath, reason: SyncPushReason.Manual })` (matching real `WorldSync.pushSnapshot` signature).
  - Maps the real `pushSnapshot` return shape (`{ status, saved, head, prunedCount, message }`) plus `activeSync.getStatus?.().warning ?? null` into frozen `{ status, head, pushed: result.saved === true, skipped: result.status === SyncStatus.Unchanged, conflict: result.status === SyncStatus.Conflict, prunedCount: result.prunedCount ?? 0, message: result.message ?? null, warning }`.

### 5.2 Standalone CLI (`scripts/sync-r2.mjs`)

Frozen class `R2SyncCli` (mirroring `scripts/import-zeta-plot.mjs` structure and exit-code conventions):
- Usage: `node scripts/sync-r2.mjs <status|pull|push> [--json] [--help|-h]` (always targets the configured default DB from `WorldsConfig.load()`, preventing `--db` mismatch against `local/sync-state.json`; tests pass custom `config` / `syncService` directly to `R2SyncCli.run`).
- Rejects unknown flags, duplicate flags, or missing/extra commands.
- Exit codes:
  - `status`: prints human summary (or JSON with `--json`), exits `0`.
  - `pull`: prints status/head/warning/conflictBackupPath (or JSON); exits `0` on `InSync | Pulled | Ready | Initialized | Recovered | ConflictBackedUp` (printing clear warning + backup path on `ConflictBackedUp`), exits `1` on `offline === true` or unconfigured/error.
  - `push`: prints status/head/message/warning (or JSON); exits `0` on `Saved` or `Unchanged`, exits `1` on `SyncStatus.Conflict` (telling the operator to run `node scripts/sync-r2.mjs pull` first) or error.

### 5.3 Opt-In `--sync` on `scripts/import-zeta-plot.mjs` & `src/import/ZetaPlotImporter.mjs`

- `ZetaPlotCli`:
  - Add `Flag.Sync: '--sync'` to `Flag`, `KnownFlags`, `Usage`, and `parseCliArgs` (`sync: boolean`).
- `ZetaPlotImporter.run({ ..., sync = false, syncService = null })`:
  - Validate `sync` is boolean (`TypeError`) and `syncService === null || (typeof syncService === 'object' && typeof syncService.pullOnStartup === 'function' && typeof syncService.pushSnapshot === 'function')` (`TypeError`).
  - Guardrails before any DB/network work:
    - If `sync && dryRun`: throw `Error('--sync cannot be combined with --dry-run.')`.
    - If `sync && dbPath !== null`: throw `Error('--sync cannot be combined with --db; R2 sync targets the configured default database.')`.
  - When `sync === true`:
    1. Resolve `activeSync = syncService ?? R2CliSync.createSyncService({ config: resolvedConfig, fetchImpl })`; throw if `null`.
    2. **Pre-import pull (AFTER `resolvedConfig`, BEFORE `resolveModelAndReserve` / `readDbPreflight`):** Call `pullResult = await R2CliSync.pull({ config: resolvedConfig, syncService: activeSync })`. If `pullResult.offline === true`, throw clear error (`'R2 pull failed (offline); aborting import before writing locally.'`). If `pullResult.conflictBackupPath !== null || pullResult.status === SyncStatus.ConflictBackedUp`, throw clear error naming `pullResult.conflictBackupPath` before touching the DB or calling the LLM.
    3. Execute the normal Zeta import into `resolvedConfig.dbPath` and ensure `store.close()` completes in `finally` BEFORE pushing!
    4. **Post-import push (AFTER `store.close()`):** Call `pushResult = await R2CliSync.push({ config: resolvedConfig, syncService: activeSync })`. If `pushResult.conflict === true || pushResult.status === SyncStatus.Conflict`, throw clear error (`'Import saved locally, but R2 push hit a remote conflict. Run node scripts/sync-r2.mjs pull to reconcile.'`).
    5. Include `sync: Object.freeze({ pull: pullResult, push: pushResult })` in the returned result object ONLY when `sync === true` (omitted when `sync === false` so existing return-shape assertions stay identical).

---

## 6. Verification & Break-It Test Coverage

1. **`SceneGate` 1-shot Re-Plan & Prompt Rules (`tests/rp22-hygiene.test.mjs`, `tests/reply-log.test.mjs`, `tests/story-drive-stage3-engine.test.mjs`):**
   - `ReplyLogAction.DirectorGateReplan` enum value & label (`AllValues` length updated).
   - Director prompts (Solo & Ensemble) contain `DoorwaySceneRule` and `AntiLoopRule` without breaking any numbered rule index assertions.
   - Narrator (Solo & Ensemble) and `CharacterBrain` prompts contain `PhysicalStateAndPropRule` (and `AntiLoopRule` in `CharacterBrain`) without breaking Solo `outputIndex - 1` / `outputIndex - 2` invariants.
   - Turn #17 exact reproduction (`*I sit back, drinking*`, preState = `Day 1 Night, Tavern`, Director Attempt 0 emits `<scene changed="yes">Loft | Day 2 | Dawn</scene>` + `<narrator>At dawn in the loft...</narrator>`):
     - `TurnEngine` triggers exactly 1 `DirectorGateReplan` call with `<gate_correction>` locking `Day 1, Night` and `Tavern`.
     - Re-planned Attempt 1 emits `Day 1 Night, Tavern` -> `Narrator` and `CharacterBrain` receive Tavern / Day 1 Night (zero loft/dawn split-brain!), and BOTH Director `spendIds` are recorded.
   - Re-plan cap & fallback: when Attempt 1 STILL emits an illegal clock jump, `TurnEngine` stops after 1 re-plan (never loops) and injects the `Binding scene anchor` line into Narrator's and CharacterBrain's `[Stage note]`; when Attempt 1 returns `directorMissed`, keeps Attempt 0's gated state + binding anchor.
   - Non-clock/location rejections (e.g. only `<fact>` or `<busy>` rejected) do NOT trigger a Director re-plan (`0` extra calls).
   - Existing tests updated where a mock queued only 1 Director response for a rejected clock/location jump (`tests/story-drive-stage3-engine.test.mjs:783-860, 1380-1426`, `tests/private-thoughts.test.mjs:567-627` — verifying `<gate_correction>` NEVER leaks `'midnight'`, `tests/solo-engine.test.mjs:5303-5392`) plus `tests/reply-log.test.mjs:108` (`26 -> 27`).
2. **Offline CLI R2 Sync (`tests/cli-sync.test.mjs`):**
   - `R2CliSync.status`: read-only `DatabaseSync` check (proves zero `-wal`/`-shm` created and DB mtime untouched), reads `syncedChangeSeq` & `pendingHead`, reports unconfigured vs configured, missing DB vs existing DB, synced vs unsaved changes.
   - `R2CliSync.pull` & `R2CliSync.push`: end-to-end against fake `R2Transport` / `WorldSync` — `pull` exits `0` on `InSync`/`Pulled`/`Ready`/`Initialized`/`Recovered`/`ConflictBackedUp` and `1` on `offline`, `push` uploads changed DB, second push is `Unchanged` no-op (`0`), push against newer remote head returns `Conflict` (`1`).
   - `R2SyncCli.parseCliArgs` & `run`: `status`, `pull`, `push`, `--json`, `--help`, invalid flags/subcommands.
   - `ZetaPlotCli` & `ZetaPlotImporter.run({ sync: true })`: refuses `--sync --dry-run` and `--sync --db`, fails fast when R2 unconfigured / pull offline / pull conflict BEFORE preflight DB reads or LLM calls, closes `SqliteStore` before post-import push, omits `sync` when `sync === false`, and on clean run executes `pull -> import -> push` with zero subsequent startup conflict!

---

## 7. Builder Check (2026-12-12, Folded In)

A fresh adversarial builder-reviewer audited this spec against the codebase and reported 6 High, 4 Medium, and 3 Low/Nit findings; all 13 were folded directly into §§2–6:
- Fixed `R2Transport(config.r2, ...)`, `WorldSync({ transport, bucket })`, real `sync-state.json` fields (`syncedChangeSeq` + `pendingHead`), read-only `DatabaseSync` in `R2CliSync.status()`, real `pullOnStartup` statuses (`InSync`/`Pulled`/`Ready`/`Initialized`/`Recovered`/`ConflictBackedUp`), real `pushSnapshot` signature/return mapping, and removed unsafe `--db` from `scripts/sync-r2.mjs`.
- Isolated `initialMode` across Attempt 0 -> Attempt 1 in `TurnEngine`, added paired unrequested relocation clamping on Attempt 1 miss/double-rejection, handled non-abort Attempt 1 errors cleanly, preserved Attempt 0 rejections in `gatedPlan.gateRejections`, appended fallback binding anchor cleanly via `effectiveSceneAnchor` for both `Narrator` and `CharacterBrain`, added `<scene>`-only clock check on `playerHeader !== null`, and enforced zero echoing of rejected clock/reason text in `<gate_correction>` (protecting `private-thoughts.test.mjs`).
- Ordered `ZetaPlotImporter.run({ sync: true })` pre-pull before `resolveModelAndReserve` and post-push after `finally { store.close(); }`, with full validation and exact impacted test file list.

---

## 8. Ledger Sync (Included in Implementation)

- Update `docs/RP-TUNING-LEDGER.md` marking `#22` **Done (2026-12-12)** and record completion in `docs/MAJOR-TASKS-LEDGER.md` Completed Foundations.
