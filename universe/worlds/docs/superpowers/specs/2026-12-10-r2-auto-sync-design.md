# Worlds R2 Auto-Sync & No-Op Guard Design Spec

Date: 2026-12-10
Scope: `universe/worlds`
Priority: Immediate operational fix ahead of hosted SQLite deployment

## Problem

`universe/worlds` currently pushes SQLite snapshots to Cloudflare R2 only on two events: clicking **Save to Cloud** (`POST /api/sync/save`) and graceful server shutdown (`SIGINT` / `SIGTERM` in `WorldsServer.stop()`). In real two-PC usage (`local/worlds.log`, 2026-12-08 to 2026-12-10), sessions stopped by terminal close, hard kill, or fast restart never finish the shutdown upload (~13.6 MB SQLite snapshot, 3-20s), leaving unpushed local changes on disk while the other PC advances remote `head`. On the next boot, `pullOnStartup()` triggers `conflict_backed_up`.

Additionally:
1. `WorldSync.pushSnapshot()` uploads a brand-new snapshot and advances remote `head` even when `localChangeSeq === syncedChangeSeq` (zero local writes), so an untouched PC shutting down cleanly can trigger false conflicts on the other PC.
2. `WorldSync.pushSnapshot()` lists the bucket (`LIST _worlds/v1/snapshots/`) to prune on every single push rather than throttling pruning to once per 24 hours.
3. Startup `pullOnStartup()` leaves unpushed local changes sitting on disk when local and remote heads match (`in_sync`) after an earlier hard kill.
4. The top-bar `#sync-badge` in `public/app.mjs` only updates on initial load and manual Save clicks, and collapses most sync states into `"Cloud ready"`.

## Goals

1. **Automatic debounced background pushes:** Whenever `SqliteStore` commits a write (`local_change_seq` advances), schedule a background R2 push after a **2-minute quiet window**, capped at **10 minutes max wait** from the first dirty write during continuous play.
2. **Startup catch-up push:** If startup finishes with heads matching (not `conflict` and not `offline`) while `localChangeSeq > syncedChangeSeq` (or `pendingHead !== null`), trigger an immediate background push (`reason: 'startup'`). If startup fell back to `offline` with unsaved local changes, start backoff retry so changes push once R2 is reachable (still checking remote `head` first so another PC's newer snapshot is never overwritten).
3. **Backoff retry on transient failures:** When an automatic push fails with a transient error (network error, timeout, HTTP `429` or `5xx`), mark status `offline` and retry on a gentle backoff schedule (`15s, 30s, 60s, 120s, 300s`). Stop retrying immediately on `conflict` or permanent errors (`401`/`403`/bucket-swap domain errors).
4. **Skip no-op pushes:**
   - Automatic, startup, and shutdown pushes perform **0 R2 requests** when there are no unsaved local changes (`localState !== null && localState.pendingHead === null && localChangeSeq <= localState.syncedChangeSeq`), returning `{ status: 'unchanged', saved: false, head }`.
   - Manual **Save to Cloud** (`POST /api/sync/save`) performs **1 Class B `GET control.json`** when nothing changed locally to verify the other PC has not advanced remote `head` (surfacing `conflict` immediately if it did), otherwise returning `{ status: 'unchanged', saved: false, head, message: 'Already up to date with cloud.' }` without uploading a duplicate snapshot.
5. **Throttle snapshot pruning to 24 hours:** Persist `lastPrunedAt` (ISO-8601 UTC timestamp) in `local/sync-state.json` and only run `LIST` + delete pruning when `lastPrunedAt` is absent or at least 24 hours old (or clock moved backward). Non-pruning pushes drop from 3 Class A + 1 Class B ops to **2 Class A + 1 Class B ops**.
6. **Coordinated shutdown flush:** On `SIGINT`/`SIGTERM`, `WorldsServer.stop()` lets any already in-flight background push finish within a **60-second** shutdown budget (bumped from 30s), then runs a final `shutdown` push (which is an instant 0-op `unchanged` no-op if already caught up).
7. **Live UI sync badge:** Poll local `GET /api/health` every 10 seconds while the browser tab is visible (0 R2 calls, R2 mode only) and on tab visibility restore, rendering accurate states (`Local only`, `Cloud synced`, `Unsaved changes`, `Saving...`, `Cloud offline`, `Conflict backed up`, `Cloud conflict`, `Sync error`) and surfacing conflict/backup banners once per state transition.

## Anti-Goals (A Build That Does Any of These Fails)

- Making R2 network calls on `GET /api/health` polls or on no-op automatic/shutdown pushes.
- Allowing a rolled-back SQLite transaction or rolled-back nested savepoint to fire the store change listener.
- Silently overwriting a newer remote `head` after an offline boot or during a background retry.
- Clearing a `conflict` status back to `in_sync` on a subsequent no-op check or shutdown.
- Retrying in a loop after a `conflict`, `401`/`403` auth failure, or bucket-swap domain error.
- Leaving active background timers (`setTimeout`/`setInterval`) ref'd so tests or CLI shutdown hang.
- Breaking existing `WorldsServer.create()` / `Router` / `SqliteStore` callers that omit optional sync/listener arguments.

## Locked Brainstorm Decisions (2026-12-10)

| Fork | Question | Decision |
|---|---|---|
| S1 | Auto-push cadence | **Option A:** 2-minute quiet debounce after last write, 10-minute max wait during continuous play, backoff retry on transient failures, startup catch-up push if local is ahead while heads match, 24-hour pruning throttle. |
| S2 | No-op push handling (`localChangeSeq <= syncedChangeSeq`) | **Option A:** Auto/startup/shutdown skip with 0 R2 calls; manual **Save to Cloud** performs 1 `GET control.json` to check for remote conflict, then returns `unchanged` without uploading a duplicate snapshot. |
| S3 | Top-bar UI sync visibility | **Option A:** Local 10s poll of `GET /api/health` while tab is visible (0 R2 calls) + immediate refresh after user actions/tab restore, displaying all real sync states and conflict/backup banners. |

---

## Component Design

### 1. Sync Enums (`src/sync/SyncPushReason.mjs`, `src/sync/SyncStatus.mjs`)

Two frozen enum modules (one declaration per file, TitleCase cases, `AllValues`, `label(value)` throwing `RangeError` so zero inline status/reason magic strings exist in source or tests):

- `SyncPushReason` (`src/sync/SyncPushReason.mjs`):
  - `Manual: 'manual'` -> `'Manual'`
  - `Auto: 'auto'` -> `'Auto'`
  - `Startup: 'startup'` -> `'Startup'`
  - `Shutdown: 'shutdown'` -> `'Shutdown'`
  - `AllValues: Object.freeze(['manual', 'auto', 'startup', 'shutdown'])`
- `SyncStatus` (`src/sync/SyncStatus.mjs`):
  - `Pending: 'pending'`, `Initialized: 'initialized'`, `Recovered: 'recovered'`, `Ready: 'ready'`, `InSync: 'in_sync'`, `Pulled: 'pulled'`, `ConflictBackedUp: 'conflict_backed_up'`, `Offline: 'offline'`, `Saving: 'saving'`, `Saved: 'saved'`, `Unchanged: 'unchanged'`, `Conflict: 'conflict'`, `Unsaved: 'unsaved'`, `Error: 'error'`, `LocalOnly: 'local_only'`.

### 2. Store Change Listener (`src/store/SqliteStore.mjs`)

Add commit-safe change notifications to `SqliteStore`:
- Add private fields:
  - `#onChange = null;`
  - `#txBumpStack = [];`
- Add public method `setOnChange(listener)`:
  - Validates `listener === null || typeof listener === 'function'` (`@throws {TypeError}`).
  - Assigns `this.#onChange = listener`.
- Update `#runTransaction(operation)`:
  - Push `false` onto `#txBumpStack` on entry for both outer transactions (`#transactionDepth === 0`) and nested savepoints (`#transactionDepth > 0`).
  - **Outer transaction (`#transactionDepth === 0`):** track `let committed = false; let bumped = false;`. Inside `try`: run `operation()`, `COMMIT`, set `committed = true`. Inside `finally`: pop `bumped = Boolean(this.#txBumpStack.pop())` and reset `this.#transactionDepth = 0`. **After** the `try/catch/finally` block completes (so `#transactionDepth === 0` and `#txBumpStack` is clean before invoking any callback), if `committed && bumped`, call `this.#notifyChange()`.
  - **Nested savepoint (`#transactionDepth > 0`):** track `let released = false;`. Inside `try`: run `operation()`, `RELEASE SAVEPOINT`, set `released = true`. Inside `finally`: pop `const childBumped = Boolean(this.#txBumpStack.pop())`, decrement `this.#transactionDepth -= 1`, and if `released && childBumped && this.#txBumpStack.length > 0`, merge into parent (`this.#txBumpStack[this.#txBumpStack.length - 1] = true`). On `ROLLBACK TO SAVEPOINT`, `released` stays `false` so `childBumped` is discarded without drifting `#txBumpStack`.
- Update `#bumpChangeSeq()`:
  - Execute the `UPDATE sync_meta SET local_change_seq = local_change_seq + 1 WHERE id = 1` statement as today.
  - If `this.#txBumpStack.length > 0`, set `this.#txBumpStack[this.#txBumpStack.length - 1] = true`.
  - Otherwise (autocommit write outside `#runTransaction`), call `this.#notifyChange()` directly.
- Add `#notifyChange()`:
  - If `this.#onChange !== null`, invoke `this.#onChange(this.getLocalChangeSeq())`. (Invoked only after outer `COMMIT` or autocommit write, when `#transactionDepth === 0`.)
- Note: `SqliteStore` constructor runs `schema.sql` and `SchemaUpgrades` before any caller can call `setOnChange(...)`, so initial schema setup never triggers spurious notifications.

### 3. `WorldSync` Enhancements (`src/sync/WorldSync.mjs`)

#### Constants (`WorldSync.Settings` / private statics)
- Keep existing defaults (`pullTimeoutMs = 15_000`, `maxSnapshots = 30`, `maxAgeMs = 24 * 60 * 60 * 1000`).
- Add `DefaultPruneIntervalMs = 24 * 60 * 60 * 1000` (24 hours).
- Use `SyncStatus` constants and frozen `TransientNetworkCodes` (`ECONNREFUSED`, `ECONNRESET`, `ENOTFOUND`, `EAI_AGAIN`, `ETIMEDOUT`, `EHOSTUNREACH`, `ENETUNREACH`, `UND_ERR_CONNECT_TIMEOUT`, `UND_ERR_SOCKET`, `EPIPE`, `ECONNABORTED`).
- Add `pruneIntervalMs = WorldSync.#DefaultPruneIntervalMs` option to constructor (must be a non-negative finite number; throws `RangeError`, which extends `Error`, otherwise).

#### Shared Transient Error Classifier
- Static method `WorldSync.isTransientError(error, options = {})` (destructuring `{ timedOut = false } = options`):
  - Returns `false` when `error?.isSyncDomainError === true` or `error?.name === 'AbortError'` (unless `timedOut === true`).
  - Returns `true` when `timedOut`, `error?.name === 'TimeoutError'`, `error?.name === 'TypeError'`, HTTP `statusCode >= 500 || statusCode === 429`, or `error?.code` / `error?.cause?.code` is in `TransientNetworkCodes`.
  - Reuse this method in both `pullOnStartup()` and `AutoSyncScheduler`.

#### State Persistence (`sync-state.json`) & In-Memory Tracking
- Extend `sync-state.json` (`version: 1`, backward-compatible) with optional `lastPrunedAt: string | null`:
  - `#readLocalState(syncStatePath)`: validate `lastPrunedAt` is `undefined`, `null`, or a non-empty string with `Number.isFinite(Date.parse(parsed.lastPrunedAt))`; normalize missing to `null`.
  - Preserve `lastPrunedAt` across all `#writeLocalState(...)` calls unless explicitly updated after a successful prune.
- Track in-memory metadata on `WorldSync`:
  - `#stateKnown = false` (`true` once `#readLocalState` or `#writeLocalState` has run).
  - `#syncedChangeSeq = null` (`number | null`; `null` when `sync-state.json` does not exist yet, integer once read/written).
  - `#hasPendingHead = false` (updated alongside `#syncedChangeSeq`).
  - `#lastSavedAt = null` (`string | null`, set from `sync-state.json` `updatedAt` when `head !== null` and updated on successful save/recovery).
  - `#pushing = false` (set `true` while a push is actively executing inside `#pushQueue`, cleared in `finally`).
- Add helper `hasUnsavedChanges(store, syncStatePath)`:
  - Validates `store` (`getLocalChangeSeq` function) and `syncStatePath` (non-empty string), `@throws {Error}`.
  - Reads `localState = this.#readLocalState(syncStatePath)` (which refreshes `#stateKnown`, `#syncedChangeSeq`, `#hasPendingHead`, `#lastSavedAt`) and `localChangeSeq = store.getLocalChangeSeq()`.
  - Returns `localState === null || localState.pendingHead !== null || localChangeSeq > localState.syncedChangeSeq`.
- Enhance `getStatus(options = {})` (destructuring `{ localChangeSeq = null } = options`):
  - Computes `unsavedChanges`:
    - If `this.#hasPendingHead` -> `true`.
    - Else if `Number.isSafeInteger(localChangeSeq)` and `this.#stateKnown`: `this.#syncedChangeSeq === null || localChangeSeq > this.#syncedChangeSeq` (so offline boot with missing `sync-state.json` agrees with `hasUnsavedChanges()` and reports `unsavedChanges: true`).
    - Else -> `false`.
  - Computes effective `status`:
    - If `this.#status.status === SyncStatus.Conflict` -> `SyncStatus.Conflict` (never masked).
    - Else if `this.#pushing` -> `SyncStatus.Saving`.
    - Else if `this.#status.status === SyncStatus.Offline` -> `SyncStatus.Offline`.
    - Else if `this.#status.status === SyncStatus.Error` -> `SyncStatus.Error`.
    - Else if `unsavedChanges` -> `SyncStatus.Unsaved`.
    - Else -> `this.#status.status` (e.g. `in_sync`, `pulled`, `saved`, `conflict_backed_up`, `ready`, `initialized`, `recovered`).
  - Returns `{ ...this.#status, status: effectiveStatus, saving: this.#pushing, unsavedChanges, lastSavedAt: this.#lastSavedAt }`.

#### `pushSnapshot(options = {})`
- Destructure `{ store, syncStatePath, signal, reason = SyncPushReason.Manual } = options` inside the method body (clean JSDoc `[options]`) and validate `SyncPushReason.label(reason)` (`@throws {RangeError}`).
- Inside `#pushQueue`:
  1. Check `signal?.aborted`.
  2. Read `localState = this.#readLocalState(syncStatePath)` and `localChangeSeq = store.getLocalChangeSeq()`.
  3. Compute `hasUnsavedLocal = localState === null || localState.pendingHead !== null || localChangeSeq > localState.syncedChangeSeq`.
  4. **No-op branch (`!hasUnsavedLocal`):**
     - If `reason !== SyncPushReason.Manual` (`Auto`, `Startup`, `Shutdown`):
       - **0 R2 calls.**
       - If `this.#status.status === SyncStatus.Conflict`, return `{ status: SyncStatus.Conflict, saved: false, head: this.#status.head, message: this.#status.warning ?? 'Remote snapshot conflict.' }` without altering `#status`.
       - Otherwise, leave `this.#status` untouched (preserving `offline` if offline, `conflict_backed_up` if just backed up on startup, or `in_sync`/`saved`/`ready`), and return `{ status: SyncStatus.Unchanged, saved: false, head: localState.head, message: 'No local changes to sync.' }`.
     - If `reason === SyncPushReason.Manual`:
       - Set `#pushing = true` (with `try/finally` reset to `false`).
       - Read `remoteControl = await this.#readRemoteControl(signal)` (**1 Class B `GET`**) and run `#assertSameBucketAndLineage(localState, remoteControl)`.
       - If `remoteControl.exists && remoteControl.data.head !== localState.head`:
         - Update `#status` to `SyncStatus.Conflict` and return `{ status: SyncStatus.Conflict, saved: false, head: remoteControl.data.head, message: 'Remote snapshot has changed since the last sync; restart to pull and resolve conflict.' }`.
       - Otherwise:
         - If `remoteControl.exists && remoteControl.etag !== localState.etag`, refresh `etag` in `sync-state.json` (preserving `lastPrunedAt`).
         - Set `#status = { mode: 'r2', status: SyncStatus.InSync, bucket: this.#bucket, head: localState.head, offline: false, warning: null, conflictBackupPath: null }`.
         - Return `{ status: SyncStatus.Unchanged, saved: false, head: localState.head, message: 'Already up to date with cloud.' }`.
  5. **Upload branch (`hasUnsavedLocal === true`):**
     - Set `#pushing = true` (with `try/finally` reset to `false`).
     - Read `remoteControl`, assert bucket/lineage, recover `pendingHead` if remote already committed it:
       - **Special case after `pendingHead` recovery:** if `localState.pendingHead !== null && remoteControl.exists && remoteControl.data.head === localState.pendingHead`, persist the recovered `sync-state.json` (clearing `pendingHead`/`pendingSeq`, advancing `head` and `syncedChangeSeq`, preserving `lastPrunedAt`), update `#syncedChangeSeq = recoveredSeq`, `#hasPendingHead = false`, `#lastSavedAt = recoveredIso`, and if `localChangeSeq <= recoveredSeq`:
         - Set `#status = { mode: 'r2', status: SyncStatus.InSync, bucket: this.#bucket, head: remoteControl.data.head, offline: false, warning: null, conflictBackupPath: null }` (clears any startup `offline` state!).
         - Return `{ status: SyncStatus.Unchanged, saved: false, head: remoteControl.data.head, message: 'Recovered previously committed snapshot; already up to date.' }` without uploading a duplicate!
     - Perform existing conflict checks (`localState === null && remoteControl.data.head !== null`, or `localState !== null && remoteControl.data.head !== localState.head`) -> set `#status.status = SyncStatus.Conflict` and return conflict result.
     - Export `vacuumInto`, write `pendingHead` state (preserving `lastPrunedAt`), `PUT` snapshot, `PUT control.json` with conditional `ifMatch` / `ifNoneMatch`, handle 412 conflict cleanup (preserving `lastPrunedAt`), commit final `sync-state.json`.
     - **Throttled pruning:**
       - Compute `referenceNowMs = controlPut.date ?? remoteControl.serverNowMs ?? this.#clock()`.
       - Compute `lastPrunedMs = localState?.lastPrunedAt ? Date.parse(localState.lastPrunedAt) : Number.NaN`.
       - Run `listObjects` + delete loop ONLY when `!Number.isFinite(lastPrunedMs) || referenceNowMs < lastPrunedMs || (referenceNowMs - lastPrunedMs) >= this.#pruneIntervalMs`.
       - If pruning ran and succeeded (no throw), persist `lastPrunedAt: new Date(referenceNowMs).toISOString()` into `sync-state.json`.
       - If pruning was skipped due to throttle, `prunedCount = 0` and 0 `LIST` calls are made.
     - Update `#syncedChangeSeq = localChangeSeq`, `#hasPendingHead = false`, `#lastSavedAt = commitIso`, `#status = { mode: 'r2', status: SyncStatus.Saved, bucket: this.#bucket, head: newHead, offline: false, warning: pruneWarning, conflictBackupPath: null }`.
     - Return `{ status: SyncStatus.Saved, saved: true, head: newHead, prunedCount, message: pruneWarning ?? ... }`.

#### Status Mutation Helpers for Scheduler
- Add `markOffline(warning)` and `markError(warning)` on `WorldSync` (no-op if current status is `'conflict'` so a conflict is never downgraded to `offline`/`error`), letting `AutoSyncScheduler` reflect transient offline retries or permanent background failures in `getStatus()` cleanly.

### 4. Auto-Sync Scheduler (`src/sync/AutoSyncScheduler.mjs`)

Dedicated class managing debounce, max-wait cap, startup catch-up, retry backoff, manual push coordination, and shutdown flushing.

#### Settings (`AutoSyncScheduler.Settings`)
- `DefaultDebounceMs: 120_000` (2 minutes)
- `DefaultMaxWaitMs: 600_000` (10 minutes)
- `DefaultRetryDelaysMs: Object.freeze([15_000, 30_000, 60_000, 120_000, 300_000])`
- `DefaultShutdownTimeoutMs: 60_000` (60 seconds)
- `LogScope: Object.freeze({ SyncAuto: 'sync.auto', SyncStartup: 'sync.startup', SyncShutdown: 'sync.shutdown' })`

#### Constructor & Public API
- `constructor(options = {})`:
  - Validates all inputs strictly (`syncService` must provide `pushSnapshot`, `getStatus`, `hasUnsavedChanges`; `store` must provide `getLocalChangeSeq`; `syncStatePath` non-empty string; `debounceMs > 0`, `maxWaitMs >= debounceMs`, non-empty positive integer `retryDelaysMs`).
- `start()`:
  - Idempotent; ignored if already started or stopped.
  - Checks `this.#syncService.hasUnsavedChanges(this.#store, this.#syncStatePath)`:
    - If `true`:
      - Reads `currentStatus = this.#syncService.getStatus()`.
      - If `currentStatus.status === SyncStatus.Conflict` -> sets `#haltedConflict = true` and does nothing.
      - Else if `currentStatus.offline === true` -> sets `#retryAttempt = 1`, schedules backoff retry (`retryDelaysMs[0]`), and sets `#nextAutoSaveAt`.
      - Else -> triggers immediate background push with `SyncPushReason.Startup`.
- `notifyDirty()`:
  - Ignored if `!#started || #stopped || #haltedConflict || #haltedPermanentError`.
  - If `#inFlightPromise !== null || #manualInFlightCount > 0`: return (post-push settlement checks `hasUnsavedChanges()` and re-arms debounce if the write landed after `vacuumInto`).
  - If `#retryTimer !== null`: clear `#retryTimer`, set `#retryTimer = null`, and reset `#dirtySinceMs = null` so a fresh edit after a long offline period receives a full `debounceMs` quiet window instead of firing `#maxWaitTimer` immediately at `0ms`.
  - Set `#dirtySinceMs ??= now`.
  - Clear and reset `#debounceTimer` for `debounceMs` (`.unref?.()`).
  - If `#maxWaitTimer === null`: start `#maxWaitTimer` for `Math.max(0, maxWaitMs - (now - #dirtySinceMs))` (`.unref?.()`).
  - Both timer callbacks clear BOTH `#debounceTimer` and `#maxWaitTimer`, clear `#nextAutoSaveAt = null`, and invoke `#executeBackgroundPush(SyncPushReason.Auto)`.
  - Update `#nextAutoSaveAt = new Date(Math.min(now + debounceMs, #dirtySinceMs + maxWaitMs)).toISOString()`.
- `runManualPush(options = {})`:
  - Destructure `{ signal } = options`.
  - Increment `#manualInFlightCount += 1`, clear all pending timers (`#debounceTimer`, `#maxWaitTimer`, `#retryTimer`) and `#nextAutoSaveAt = null`.
  - Inside `try`: delegate to `this.#syncService.pushSnapshot({ store, syncStatePath, signal, reason: SyncPushReason.Manual })` (serialized cleanly via `WorldSync.#pushQueue`).
    - On `saved` or `unchanged`: reset `#retryAttempt = 0`, `#dirtySinceMs = null`, `#haltedPermanentError = false`.
    - On `conflict`: set `#haltedConflict = true`.
    - Return the `pushSnapshot` result.
  - Inside `catch (manualError)`:
    - If `!#stopped && !#haltedConflict && !(signal?.aborted)`:
      - If `WorldSync.isTransientError(manualError)`: call `syncService.markOffline?.(...)`, increment `#retryAttempt`, schedule backoff retry timer.
      - Else: set `#haltedPermanentError = true`, call `syncService.markError?.(...)`.
    - Rethrow `manualError` to the HTTP caller.
  - Inside `finally`:
    - Decrement `#manualInFlightCount -= 1`.
    - Clear any timers armed before/during settlement (`#clearPendingTimers()`), and if `#manualInFlightCount === 0 && !#stopped && !#haltedConflict && !#haltedPermanentError && #retryTimer === null && #inFlightPromise === null && this.#syncService.hasUnsavedChanges(this.#store, this.#syncStatePath)`, re-arm debounce (`#dirtySinceMs = this.#clock()`, schedule debounce + maxWait).
- `getStatus()`:
  - Calls `this.#syncService.getStatus({ localChangeSeq: this.#store.getLocalChangeSeq() })` and merges `nextAutoSaveAt: this.#nextAutoSaveAt`.
- `stopAndFlush(options = {})`:
  - Destructure `{ timeoutMs = AutoSyncScheduler.Settings.DefaultShutdownTimeoutMs } = options` (validate positive safe integer, `@throws {RangeError}`).
  - Idempotent: if `#stopPromise !== null`, return `#stopPromise`.
  - Mark `#stopped = true` and clear all pending timers (`#debounceTimer`, `#maxWaitTimer`, `#retryTimer`, `#nextAutoSaveAt = null`).
  - Create `shutdownController = new AbortController()` with `timeoutMs` timer.
  - If `#inFlightPromise !== null`:
    - Attach an abort listener on `shutdownController.signal` that aborts `#activePushController` ONLY if the shutdown timeout expires; await `#inFlightPromise` (catching non-fatal errors), and remove the abort listener in `finally`.
  - If `#haltedConflict`:
    - Log `warn('sync.shutdown', { status: SyncStatus.Conflict, saved: false, head, message })` and return `{ status: SyncStatus.Conflict, saved: false, head, message }` without uploading.
  - Call `this.#syncService.pushSnapshot({ store, syncStatePath, signal: shutdownController.signal, reason: SyncPushReason.Shutdown })`:
    - On result: log `sync.shutdown` (`warn` on `conflict`, `info` on `saved`/`unchanged`) and return the result.
    - On throw: log `error('sync.shutdown', { timeoutMs }, pushError)` and **rethrow** (matching existing `WorldsServer.stop()` contract so `WorldsServer.stop()` marks it logged via `#markLoggedError` and propagates the failure).
  - Clear shutdown timeout in `finally`.

#### Background Push Error & Post-Settlement Rules (`#executeBackgroundPush(reason)`)
- Clear all pending timers (`#debounceTimer`, `#maxWaitTimer`, `#retryTimer`, `#nextAutoSaveAt = null`) and reset `#dirtySinceMs = null` on entry.
- Uses `scope = reason === SyncPushReason.Startup ? LogScope.SyncStartup : LogScope.SyncAuto`.
- On `saved`: resets `#retryAttempt = 0`, logs `info(scope, { reason, status, head, prunedCount })`.
- On `unchanged`: resets `#retryAttempt = 0`.
- On `conflict`: sets `#haltedConflict = true`, logs `warn(scope, { reason, status: SyncStatus.Conflict, head, message })`. Does NOT retry.
- On error:
  - If `#stopped && activePushController.signal.aborted`: exits silently (shutdown took over).
  - If `WorldSync.isTransientError(error)`:
    - Increments `#retryAttempt`, chooses `delay = retryDelaysMs[Math.min(#retryAttempt - 1, retryDelaysMs.length - 1)]`.
    - Calls `syncService.markOffline?.(...)` with concise warning.
    - Logs `warn(scope, { reason, retryInMs: delay }, error)`.
    - Schedules `#retryTimer` (`.unref?.()`) to clear `#retryTimer = null` on fire and run `#executeBackgroundPush(SyncPushReason.Auto)`, setting `#nextAutoSaveAt`.
  - Otherwise (permanent error — auth 401/403, bucket swap domain error, corrupt state):
    - Sets `#haltedPermanentError = true`.
    - Calls `syncService.markError?.(...)`.
    - Logs `error(scope, { reason }, error)`. Does NOT retry.
- After settlement (if not `#stopped`, not `#haltedConflict`, not `#haltedPermanentError`, `#retryTimer === null`, and `#manualInFlightCount === 0`):
  - If `this.#syncService.hasUnsavedChanges(this.#store, this.#syncStatePath)`:
    - Sets `#dirtySinceMs = this.#clock()` and schedules normal debounce + maxWait timers.

### 5. Server & Router Integration (`src/server.mjs`, `src/http/Router.mjs`)

- In `WorldsServer.create()`:
  - When `syncService !== null && typeof syncService.hasUnsavedChanges === 'function'`:
    - Construct `autoSync = new AutoSyncScheduler({ syncService, store: activeStore, syncStatePath: resolvedConfig.syncStatePath, serverLog, ...autoSyncOptions })` (configurable via optional `autoSyncOptions` in `WorldsServer.create()` for fast deterministic tests).
    - Attach `activeStore.setOnChange?.(() => autoSync.notifyDirty())`.
    - In `catch (initError)`: call `activeStore.setOnChange?.(null)` even when `ownsStore === false`, so an externally injected `store` never retains a dangling listener on partial init failure.
  - Update `getSyncStatus`:
    - When `autoSync !== null`, return `autoSync.getStatus()`.
    - Otherwise fall back to `syncService.getStatus({ localChangeSeq: activeStore.getLocalChangeSeq() })` or `syncStatus`.
  - Pass `autoSync` into `Router`.
- In `WorldsServer.start()`:
  - Call `this.#autoSync?.start()` after HTTP server binds (only once, not on idempotent re-calls).
- In `WorldsServer.stop({ timeoutMs = 60_000 } = {})`:
  - Detach `this.#store.setOnChange?.(null)`.
  - Abort active HTTP/SSE controllers, close HTTP server, `await this.#turnEngine?.abortAllBookkeeping()` (so any in-flight Scribe/Pedant write finishes or aborts cleanly BEFORE the final snapshot).
  - If `this.#autoSync !== null`: call `await this.#autoSync.stopAndFlush({ timeoutMs })`; on throw, mark the error via `WorldsServer.#markLoggedError(pushError)` and rethrow (matching existing fallback behavior).
  - Else if `this.#syncService !== null`: keep direct fallback `pushSnapshot({ store, syncStatePath, signal, reason: SyncPushReason.Shutdown })` (supports custom mock `syncService` objects injected in existing tests that only implement `pullOnStartup` + `pushSnapshot`).
- In `Router` (`POST /api/sync/save`):
  - If `this.#autoSync !== null`, call `this.#autoSync.runManualPush({ signal })`; otherwise call `this.#syncService.pushSnapshot({ store: this.#store, syncStatePath: this.#config.syncStatePath, signal, reason: SyncPushReason.Manual })`.
  - Handle `status === SyncStatus.Unchanged` cleanly with HTTP 200 `{ saved: false, status: SyncStatus.Unchanged, head, message }` and `info` log under `sync.manual`.

### 6. UI Top-Bar Sync Badge & Live Polling (`public/app.mjs`)

- Add frozen sync UI settings on `WorldsApp` (`HealthPollIntervalMs: 10_000`, frozen sync status keys, labels, badge classes, and banner levels — zero inline magic strings).
- Accept optional `healthPollIntervalMs = WorldsApp.Settings.HealthPollIntervalMs` in `WorldsApp` constructor options (matching existing `brainRefreshDebounceMs` and `bookkeepingPollIntervalMs`).
- Poll `/api/health` every `healthPollIntervalMs` while the page is visible (`!this.#documentRef?.hidden`) and R2 mode is actively enabled (`this.#health?.sync?.mode === 'r2'`), calling `timer?.unref?.()` so tests never hang, guarded by `#healthRefreshing` so requests never overlap.
- Listen for `visibilitychange` on `this.#documentRef`: when the tab returns to visible with `sync.mode === 'r2'`, call `#refreshHealth({ silent: true })` immediately.
- Add `destroy()` method on `WorldsApp` that clears the health poll interval and removes the `visibilitychange` listener (safe to call multiple times).
- Add `silent = false` option to `#refreshHealth(options = {})` so transient background poll failures during a local server restart do not spam the global banner (while foreground calls keep existing behavior).
- Update `#syncSaveBtn` click handler:
  - On `saved` or `unchanged`: patch `this.#health.sync` with `status: result.status`, `unsavedChanges: false`, `saving: false`, `nextAutoSaveAt: null`, `warning: null`, `head: result.head ?? this.#health.sync?.head`, and `lastSavedAt` when `result.saved === true`, so `#renderTopBar()` immediately renders `Cloud synced` rather than stale `Unsaved changes`.
  - On HTTP 409 conflict: patch `status: 'conflict'`, `saving: false`, `warning: ErrorText.of(syncError)`, and record `#lastSyncBannerKey` before `finally { this.#renderTopBar(); }` so the conflict banner is not overwritten.
- Update `#renderTopBar()` sync badge mapping:
  - `mode === 'local_only'` (or `mode === 'configured' && status === 'local_only'`) -> `Local only` (`status-pill`)
  - `status === 'foreign_bucket'` -> `Bucket guard error` (`status-pill is-danger`)
  - `status === 'conflict'` -> `Cloud conflict` (`status-pill is-danger`)
  - `status === 'error'` -> `Sync error` (`status-pill is-danger`)
  - `status === 'conflict_backed_up'` -> `Conflict backed up` (`status-pill is-warning`)
  - `status === 'offline'` -> `Cloud offline` (`status-pill is-warning`)
  - `status === 'saving' || sync.saving === true` -> `Saving...` (`status-pill`)
  - `status === 'unsaved' || sync.unsavedChanges === true` -> `Unsaved changes` (`status-pill is-warning`)
  - `status` in `['in_sync', 'saved', 'unchanged', 'pulled', 'initialized', 'recovered', 'ready', 'synced']` -> `Cloud synced` (`status-pill is-success`)
- Tooltip (`#syncBadge.title`): show concise detail (e.g. `Last synced: <time>`, `Auto-save scheduled`, or the `warning` text).
- Banner surfacing on state transitions: track `#lastSyncBannerKey`; when `sync.status` enters `conflict` / `error` (`danger` level) or `conflict_backed_up` (`warning` level) — including on initial page load after a startup backup — display `sync.warning` in `#globalStatusBanner` once without overwriting it on every poll. Reset `#lastSyncBannerKey = null` whenever `sync.status` leaves `{ conflict, conflict_backed_up, error }` so any later failure re-surfaces cleanly.
- Disable `#syncSaveBtn` while `this.#syncSaving || Boolean(this.#health?.sync?.saving) || isTurnRunning`, showing `'Saving...'` when either manual or background saving is active.

---

## Verification & Edge-Case Matrix

1. **Store commit-only hook (`tests/store.test.mjs`):**
   - Outer committed write fires `onChange` once after `COMMIT`.
   - Outer rolled-back write does NOT fire `onChange`.
   - Nested savepoint rolled back inside an outer transaction that made no other bumps does NOT fire `onChange`; nested savepoint released into a committed outer transaction DOES fire `onChange` once after outer `COMMIT`.
2. **`WorldSync` no-op & throttled pruning (`tests/sync.test.mjs`):**
   - `pushSnapshot(..., reason: 'auto' | 'startup' | 'shutdown')` when `localChangeSeq <= syncedChangeSeq`: returns `unchanged` with **0 R2 calls** (and never clears an existing `conflict` status).
   - `pushSnapshot(..., reason: 'manual')` when `localChangeSeq <= syncedChangeSeq`: performs **1 `GET control.json`**, returns `unchanged` when heads match, and returns `conflict` when remote head advanced.
   - `pendingHead` recovery on push when no newer local writes occurred returns `unchanged` without duplicate upload.
   - Pruning runs on first push (`lastPrunedAt === null`), writes `lastPrunedAt`, skips `LIST` on subsequent pushes within 24h, and prunes again once 24h elapses (or clock moves backward).
   - Existing concurrent push serialization test updated to verify: two parallel pushes with no intervening write serialize so first returns `saved` and second returns `unchanged` with the same `head`; a second push after a new write returns `saved` with a new `head`.
3. **`AutoSyncScheduler` (`tests/sync.test.mjs`):**
   - Quiet debounce resets on repeated `notifyDirty()` calls and fires once `debounceMs` after the last write.
   - Continuous writes hit `maxWaitMs` cap and push without waiting forever for silence.
   - Writes arriving during an in-flight push re-arm debounce after the in-flight push completes.
   - Startup with `localChangeSeq > syncedChangeSeq` and matching heads triggers immediate `startup` push; startup with `offline` status schedules backoff retry instead of immediate push.
   - Transient push failures transition to `offline` and follow `retryDelaysMs` backoff; recovery clears `offline`.
   - `conflict` and permanent `403` / domain errors halt retries permanently until restart/manual action.
   - `stopAndFlush` waits for an in-flight push instead of aborting prematurely, then performs a 0-op shutdown check if already caught up, or flushes remaining dirty writes within `timeoutMs`.
4. **Server + Router + UI (`tests/http.test.mjs`, `tests/ui.test.mjs`):**
   - `POST /api/sync/save` returns HTTP 200 `{ saved: false, status: 'unchanged' }` when clean, HTTP 409 on remote conflict, and cancels pending auto-sync timers.
   - `WorldsServer.stop()` runs `autoSync.stopAndFlush()` with 60s default budget and logs `sync.shutdown`.
   - `GET /api/health` reflects `unsaved`, `saving`, `in_sync`/`saved`, `offline`, `conflict`, `conflict_backed_up`, `nextAutoSaveAt`.
   - UI top bar renders every sync badge label/class, polls `/api/health` only while visible in R2 mode, does not poll in `local_only` mode, and displays conflict/backup banner once on transition.
