import { SyncPushReason } from './SyncPushReason.mjs';
import { SyncStatus } from './SyncStatus.mjs';
import { WorldSync } from './WorldSync.mjs';

export class AutoSyncScheduler {
  static Settings = Object.freeze({
    DefaultDebounceMs: 120_000,
    DefaultMaxWaitMs: 600_000,
    DefaultRetryDelaysMs: Object.freeze([15_000, 30_000, 60_000, 120_000, 300_000]),
    DefaultShutdownTimeoutMs: 60_000,
    Zero: 0,
    One: 1,
    TypeNames: Object.freeze({
      Object: 'object',
      String: 'string',
      Function: 'function',
    }),
    LogScope: Object.freeze({
      SyncAuto: 'sync.auto',
      SyncStartup: 'sync.startup',
      SyncShutdown: 'sync.shutdown',
    }),
    SyncServiceMethods: Object.freeze(['pushSnapshot', 'getStatus', 'hasUnsavedChanges']),
    StoreMethods: Object.freeze(['getLocalChangeSeq']),
    ServerLogMethods: Object.freeze(['info', 'warn', 'error']),
    AbortEvent: 'abort',
    Messages: Object.freeze({
      OptionsNotObject: 'AutoSyncScheduler options must be a plain object.',
      InvalidSyncService: 'AutoSyncScheduler requires a syncService with pushSnapshot, getStatus, and hasUnsavedChanges.',
      InvalidStore: 'AutoSyncScheduler requires a store with getLocalChangeSeq.',
      InvalidSyncStatePath: 'AutoSyncScheduler syncStatePath must be a non-empty string.',
      InvalidDebounceMs: 'AutoSyncScheduler debounceMs must be a positive safe integer.',
      InvalidMaxWaitMs: 'AutoSyncScheduler maxWaitMs must be a positive safe integer >= debounceMs.',
      InvalidRetryDelaysMs: 'AutoSyncScheduler retryDelaysMs must be a non-empty array of positive safe integers.',
      InvalidClock: 'AutoSyncScheduler clock must be a function.',
      InvalidTimerFns: 'AutoSyncScheduler setTimer and clearTimer must be functions.',
      InvalidServerLog: 'AutoSyncScheduler serverLog must be null or provide info, warn, and error.',
      InvalidManualOptions: 'runManualPush options must be a plain object.',
      InvalidStopOptions: 'stopAndFlush options must be a plain object.',
      InvalidShutdownTimeoutMs: 'stopAndFlush timeoutMs must be a positive safe integer.',
      ShutdownTimeoutReason: 'AutoSyncScheduler shutdown flush timed out.',
      OfflineWarningPrefix: 'Cloud sync offline; retrying automatically: ',
      PermanentErrorPrefix: 'Cloud sync failed: ',
      ConflictHaltMessage: 'Remote snapshot conflict requires restart to resolve.',
    }),
  });

  #syncService;
  #store;
  #syncStatePath;
  #debounceMs;
  #maxWaitMs;
  #retryDelaysMs;
  #clock;
  #setTimer;
  #clearTimer;
  #serverLog;
  #started = false;
  #stopped = false;
  #haltedConflict = false;
  #haltedPermanentError = false;
  #debounceTimer = null;
  #maxWaitTimer = null;
  #retryTimer = null;
  #dirtySinceMs = null;
  #nextAutoSaveAt = null;
  #retryAttempt = AutoSyncScheduler.Settings.Zero;
  #inFlightPromise = null;
  #activePushController = null;
  #manualInFlightCount = AutoSyncScheduler.Settings.Zero;
  #stopPromise = null;

  /**
   * @param {{syncService: object, store: object, syncStatePath: string, debounceMs?: number, maxWaitMs?: number, retryDelaysMs?: ReadonlyArray<number>, clock?: () => number, setTimer?: (callback: () => void, delayMs: number) => unknown, clearTimer?: (timerId: unknown) => void, serverLog?: object | null}} [options]
   * @throws {TypeError | RangeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== AutoSyncScheduler.Settings.TypeNames.Object || Array.isArray(options)) {
      throw new TypeError(AutoSyncScheduler.Settings.Messages.OptionsNotObject);
    }
    const {
      syncService,
      store,
      syncStatePath,
      debounceMs = AutoSyncScheduler.Settings.DefaultDebounceMs,
      maxWaitMs = AutoSyncScheduler.Settings.DefaultMaxWaitMs,
      retryDelaysMs = AutoSyncScheduler.Settings.DefaultRetryDelaysMs,
      clock = () => Date.now(),
      setTimer = setTimeout,
      clearTimer = clearTimeout,
      serverLog = null,
    } = options;

    if (
      syncService === null
      || typeof syncService !== AutoSyncScheduler.Settings.TypeNames.Object
      || !AutoSyncScheduler.Settings.SyncServiceMethods.every(
        (methodName) => typeof syncService[methodName] === AutoSyncScheduler.Settings.TypeNames.Function,
      )
    ) {
      throw new TypeError(AutoSyncScheduler.Settings.Messages.InvalidSyncService);
    }
    if (
      store === null
      || typeof store !== AutoSyncScheduler.Settings.TypeNames.Object
      || !AutoSyncScheduler.Settings.StoreMethods.every(
        (methodName) => typeof store[methodName] === AutoSyncScheduler.Settings.TypeNames.Function,
      )
    ) {
      throw new TypeError(AutoSyncScheduler.Settings.Messages.InvalidStore);
    }
    if (
      typeof syncStatePath !== AutoSyncScheduler.Settings.TypeNames.String
      || syncStatePath.trim().length === AutoSyncScheduler.Settings.Zero
    ) {
      throw new RangeError(AutoSyncScheduler.Settings.Messages.InvalidSyncStatePath);
    }
    if (!Number.isSafeInteger(debounceMs) || debounceMs <= AutoSyncScheduler.Settings.Zero) {
      throw new RangeError(AutoSyncScheduler.Settings.Messages.InvalidDebounceMs);
    }
    if (!Number.isSafeInteger(maxWaitMs) || maxWaitMs < debounceMs) {
      throw new RangeError(AutoSyncScheduler.Settings.Messages.InvalidMaxWaitMs);
    }
    if (
      !Array.isArray(retryDelaysMs)
      || retryDelaysMs.length === AutoSyncScheduler.Settings.Zero
      || !retryDelaysMs.every((delay) => Number.isSafeInteger(delay) && delay > AutoSyncScheduler.Settings.Zero)
    ) {
      throw new RangeError(AutoSyncScheduler.Settings.Messages.InvalidRetryDelaysMs);
    }
    if (typeof clock !== AutoSyncScheduler.Settings.TypeNames.Function) {
      throw new TypeError(AutoSyncScheduler.Settings.Messages.InvalidClock);
    }
    if (
      typeof setTimer !== AutoSyncScheduler.Settings.TypeNames.Function
      || typeof clearTimer !== AutoSyncScheduler.Settings.TypeNames.Function
    ) {
      throw new TypeError(AutoSyncScheduler.Settings.Messages.InvalidTimerFns);
    }
    if (
      serverLog !== null
      && (
        typeof serverLog !== AutoSyncScheduler.Settings.TypeNames.Object
        || Array.isArray(serverLog)
        || !AutoSyncScheduler.Settings.ServerLogMethods.every(
          (methodName) => typeof serverLog[methodName] === AutoSyncScheduler.Settings.TypeNames.Function,
        )
      )
    ) {
      throw new TypeError(AutoSyncScheduler.Settings.Messages.InvalidServerLog);
    }

    this.#syncService = syncService;
    this.#store = store;
    this.#syncStatePath = syncStatePath;
    this.#debounceMs = debounceMs;
    this.#maxWaitMs = maxWaitMs;
    this.#retryDelaysMs = Object.freeze([...retryDelaysMs]);
    this.#clock = clock;
    this.#setTimer = setTimer;
    this.#clearTimer = clearTimer;
    this.#serverLog = serverLog;
  }

  /**
   * @returns {void}
   * @throws {Error}
   */
  start() {
    if (this.#started || this.#stopped) {
      return;
    }
    this.#started = true;
    if (!this.#syncService.hasUnsavedChanges(this.#store, this.#syncStatePath)) {
      return;
    }
    const currentStatus = this.#syncService.getStatus({
      localChangeSeq: this.#store.getLocalChangeSeq(),
    });
    if (currentStatus.status === SyncStatus.Conflict) {
      this.#haltedConflict = true;
      return;
    }
    if (currentStatus.offline === true) {
      this.#retryAttempt = AutoSyncScheduler.Settings.One;
      this.#scheduleRetry();
      return;
    }
    void this.#executeBackgroundPush(SyncPushReason.Startup);
  }

  /**
   * @returns {void}
   */
  notifyDirty() {
    if (
      !this.#started
      || this.#stopped
      || this.#haltedConflict
      || this.#haltedPermanentError
      || this.#inFlightPromise !== null
      || this.#manualInFlightCount > AutoSyncScheduler.Settings.Zero
    ) {
      return;
    }
    if (this.#retryTimer !== null) {
      this.#clearTimer(this.#retryTimer);
      this.#retryTimer = null;
      this.#dirtySinceMs = null;
    }
    this.#scheduleDebounce();
  }

  /**
   * @param {{signal?: AbortSignal}} [options]
   * @returns {Promise<{status: string, saved: boolean, head: ?string, prunedCount?: number, message: string}>}
   * @throws {Error}
   */
  async runManualPush(options = {}) {
    if (options === null || typeof options !== AutoSyncScheduler.Settings.TypeNames.Object || Array.isArray(options)) {
      throw new TypeError(AutoSyncScheduler.Settings.Messages.InvalidManualOptions);
    }
    const { signal } = options;
    this.#manualInFlightCount += AutoSyncScheduler.Settings.One;
    this.#clearPendingTimers();
    try {
      const result = await this.#syncService.pushSnapshot({
        store: this.#store,
        syncStatePath: this.#syncStatePath,
        signal,
        reason: SyncPushReason.Manual,
      });
      if (result.status === SyncStatus.Saved || result.status === SyncStatus.Unchanged) {
        this.#retryAttempt = AutoSyncScheduler.Settings.Zero;
        this.#dirtySinceMs = null;
        this.#haltedPermanentError = false;
      } else if (result.status === SyncStatus.Conflict) {
        this.#haltedConflict = true;
      }
      return result;
    } catch (manualError) {
      if (!this.#stopped && !this.#haltedConflict && !signal?.aborted) {
        const errorMessage = manualError instanceof Error ? manualError.message : String(manualError);
        if (WorldSync.isTransientError(manualError)) {
          this.#syncService.markOffline?.(`${AutoSyncScheduler.Settings.Messages.OfflineWarningPrefix}${errorMessage}`);
          this.#retryAttempt += AutoSyncScheduler.Settings.One;
          this.#scheduleRetry();
        } else {
          this.#haltedPermanentError = true;
          this.#syncService.markError?.(`${AutoSyncScheduler.Settings.Messages.PermanentErrorPrefix}${errorMessage}`);
        }
      }
      throw manualError;
    } finally {
      this.#manualInFlightCount -= AutoSyncScheduler.Settings.One;
      if (this.#retryTimer === null) {
        this.#clearPendingTimers();
      }
      let shouldRearm = false;
      if (
        this.#manualInFlightCount === AutoSyncScheduler.Settings.Zero
        && !this.#stopped
        && !this.#haltedConflict
        && !this.#haltedPermanentError
        && this.#retryTimer === null
        && this.#inFlightPromise === null
      ) {
        try {
          shouldRearm = this.#syncService.hasUnsavedChanges(this.#store, this.#syncStatePath);
        } catch {
          shouldRearm = false;
        }
      }
      if (shouldRearm) {
        this.#dirtySinceMs = this.#clock();
        this.#scheduleDebounce();
      }
    }
  }

  /**
   * @returns {object}
   */
  getStatus() {
    return {
      ...this.#syncService.getStatus({
        localChangeSeq: this.#store.getLocalChangeSeq(),
      }),
      nextAutoSaveAt: this.#nextAutoSaveAt,
    };
  }

  /**
   * @param {{timeoutMs?: number}} [options]
   * @returns {Promise<{status: string, saved: boolean, head: ?string, prunedCount?: number, message: string}>}
   * @throws {TypeError | RangeError | Error}
   */
  async stopAndFlush(options = {}) {
    if (options === null || typeof options !== AutoSyncScheduler.Settings.TypeNames.Object || Array.isArray(options)) {
      throw new TypeError(AutoSyncScheduler.Settings.Messages.InvalidStopOptions);
    }
    const { timeoutMs = AutoSyncScheduler.Settings.DefaultShutdownTimeoutMs } = options;
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= AutoSyncScheduler.Settings.Zero) {
      throw new RangeError(AutoSyncScheduler.Settings.Messages.InvalidShutdownTimeoutMs);
    }
    if (this.#stopPromise !== null) {
      return this.#stopPromise;
    }

    this.#stopped = true;
    this.#clearPendingTimers();

    this.#stopPromise = (async () => {
      const shutdownController = new AbortController();
      const timeoutTimer = this.#setTimer(() => {
        shutdownController.abort(new Error(AutoSyncScheduler.Settings.Messages.ShutdownTimeoutReason));
      }, timeoutMs);
      timeoutTimer?.unref?.();

      try {
        if (this.#inFlightPromise !== null) {
          const activeController = this.#activePushController;
          const onShutdownAbort = () => {
            activeController?.abort(shutdownController.signal.reason);
          };
          shutdownController.signal.addEventListener(
            AutoSyncScheduler.Settings.AbortEvent,
            onShutdownAbort,
            { once: true },
          );
          try {
            await this.#inFlightPromise;
          } catch {
          } finally {
            shutdownController.signal.removeEventListener(
              AutoSyncScheduler.Settings.AbortEvent,
              onShutdownAbort,
            );
          }
        }

        if (this.#haltedConflict) {
          const currentStatus = this.#syncService.getStatus({
            localChangeSeq: this.#store.getLocalChangeSeq(),
          });
          const conflictResult = {
            status: SyncStatus.Conflict,
            saved: false,
            head: currentStatus.head,
            message: currentStatus.warning ?? AutoSyncScheduler.Settings.Messages.ConflictHaltMessage,
          };
          this.#serverLog?.warn(AutoSyncScheduler.Settings.LogScope.SyncShutdown, conflictResult);
          return conflictResult;
        }

        try {
          const shutdownResult = await this.#syncService.pushSnapshot({
            store: this.#store,
            syncStatePath: this.#syncStatePath,
            signal: shutdownController.signal,
            reason: SyncPushReason.Shutdown,
          });
          if (shutdownResult.status === SyncStatus.Conflict) {
            this.#haltedConflict = true;
            this.#serverLog?.warn(AutoSyncScheduler.Settings.LogScope.SyncShutdown, {
              status: shutdownResult.status,
              saved: shutdownResult.saved,
              head: shutdownResult.head,
              message: shutdownResult.message,
            });
          } else {
            this.#serverLog?.info(AutoSyncScheduler.Settings.LogScope.SyncShutdown, {
              status: shutdownResult.status,
              saved: shutdownResult.saved,
              head: shutdownResult.head,
              prunedCount: shutdownResult.prunedCount ?? AutoSyncScheduler.Settings.Zero,
            });
          }
          return shutdownResult;
        } catch (pushError) {
          this.#serverLog?.error(
            AutoSyncScheduler.Settings.LogScope.SyncShutdown,
            { timeoutMs },
            pushError,
          );
          throw pushError;
        }
      } finally {
        this.#clearTimer(timeoutTimer);
      }
    })();

    return this.#stopPromise;
  }

  /**
   * @returns {void}
   */
  #clearPendingTimers() {
    if (this.#debounceTimer !== null) {
      this.#clearTimer(this.#debounceTimer);
      this.#debounceTimer = null;
    }
    if (this.#maxWaitTimer !== null) {
      this.#clearTimer(this.#maxWaitTimer);
      this.#maxWaitTimer = null;
    }
    if (this.#retryTimer !== null) {
      this.#clearTimer(this.#retryTimer);
      this.#retryTimer = null;
    }
    this.#nextAutoSaveAt = null;
  }

  /**
   * @returns {void}
   */
  #scheduleDebounce() {
    const now = this.#clock();
    if (this.#dirtySinceMs === null) {
      this.#dirtySinceMs = now;
    }
    if (this.#debounceTimer !== null) {
      this.#clearTimer(this.#debounceTimer);
      this.#debounceTimer = null;
    }
    const triggerAutoPush = () => {
      this.#clearPendingTimers();
      void this.#executeBackgroundPush(SyncPushReason.Auto);
    };
    this.#debounceTimer = this.#setTimer(triggerAutoPush, this.#debounceMs);
    this.#debounceTimer?.unref?.();
    if (this.#maxWaitTimer === null) {
      const maxWaitRemainingMs = Math.max(
        AutoSyncScheduler.Settings.Zero,
        this.#maxWaitMs - (now - this.#dirtySinceMs),
      );
      this.#maxWaitTimer = this.#setTimer(triggerAutoPush, maxWaitRemainingMs);
      this.#maxWaitTimer?.unref?.();
    }
    this.#nextAutoSaveAt = new Date(
      Math.min(now + this.#debounceMs, this.#dirtySinceMs + this.#maxWaitMs),
    ).toISOString();
  }

  /**
   * @returns {number}
   */
  #scheduleRetry() {
    if (this.#retryTimer !== null) {
      this.#clearTimer(this.#retryTimer);
      this.#retryTimer = null;
    }
    const delayIndex = Math.min(
      Math.max(AutoSyncScheduler.Settings.Zero, this.#retryAttempt - AutoSyncScheduler.Settings.One),
      this.#retryDelaysMs.length - AutoSyncScheduler.Settings.One,
    );
    const delayMs = this.#retryDelaysMs[delayIndex];
    this.#nextAutoSaveAt = new Date(this.#clock() + delayMs).toISOString();
    this.#retryTimer = this.#setTimer(() => {
      this.#retryTimer = null;
      this.#nextAutoSaveAt = null;
      void this.#executeBackgroundPush(SyncPushReason.Auto);
    }, delayMs);
    this.#retryTimer?.unref?.();
    return delayMs;
  }

  /**
   * @param {string} reason
   * @returns {Promise<void>}
   */
  async #executeBackgroundPush(reason) {
    if (this.#stopped || this.#haltedConflict || this.#haltedPermanentError) {
      return;
    }
    if (this.#inFlightPromise !== null) {
      return this.#inFlightPromise;
    }
    this.#clearPendingTimers();
    this.#dirtySinceMs = null;

    const scope = reason === SyncPushReason.Startup
      ? AutoSyncScheduler.Settings.LogScope.SyncStartup
      : AutoSyncScheduler.Settings.LogScope.SyncAuto;
    const pushController = new AbortController();
    this.#activePushController = pushController;

    const runPromise = (async () => {
      try {
        const result = await this.#syncService.pushSnapshot({
          store: this.#store,
          syncStatePath: this.#syncStatePath,
          signal: pushController.signal,
          reason,
        });
        if (result.status === SyncStatus.Saved) {
          this.#retryAttempt = AutoSyncScheduler.Settings.Zero;
          this.#serverLog?.info(scope, {
            reason,
            status: result.status,
            head: result.head,
            prunedCount: result.prunedCount ?? AutoSyncScheduler.Settings.Zero,
          });
        } else if (result.status === SyncStatus.Unchanged) {
          this.#retryAttempt = AutoSyncScheduler.Settings.Zero;
        } else if (result.status === SyncStatus.Conflict) {
          this.#haltedConflict = true;
          this.#serverLog?.warn(scope, {
            reason,
            status: SyncStatus.Conflict,
            head: result.head,
            message: result.message,
          });
        }
      } catch (pushError) {
        if (this.#stopped) {
          return;
        }
        const errorMessage = pushError instanceof Error ? pushError.message : String(pushError);
        if (WorldSync.isTransientError(pushError)) {
          this.#retryAttempt += AutoSyncScheduler.Settings.One;
          const delayMs = this.#scheduleRetry();
          this.#syncService.markOffline?.(`${AutoSyncScheduler.Settings.Messages.OfflineWarningPrefix}${errorMessage}`);
          this.#serverLog?.warn(scope, { reason, retryInMs: delayMs }, pushError);
        } else {
          this.#haltedPermanentError = true;
          this.#syncService.markError?.(`${AutoSyncScheduler.Settings.Messages.PermanentErrorPrefix}${errorMessage}`);
          this.#serverLog?.error(scope, { reason }, pushError);
        }
      } finally {
        if (this.#activePushController === pushController) {
          this.#activePushController = null;
        }
        if (this.#inFlightPromise === runPromise) {
          this.#inFlightPromise = null;
        }
      }

      if (
        !this.#stopped
        && !this.#haltedConflict
        && !this.#haltedPermanentError
        && this.#retryTimer === null
        && this.#manualInFlightCount === AutoSyncScheduler.Settings.Zero
        && this.#syncService.hasUnsavedChanges(this.#store, this.#syncStatePath)
      ) {
        this.#dirtySinceMs = this.#clock();
        this.#scheduleDebounce();
      }
    })();

    this.#inFlightPromise = runPromise;
    return runPromise;
  }
}
