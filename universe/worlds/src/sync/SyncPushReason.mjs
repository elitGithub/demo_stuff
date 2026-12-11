export const SyncPushReason = Object.freeze({
  Manual: 'manual',
  Auto: 'auto',
  Startup: 'startup',
  Shutdown: 'shutdown',
  AllValues: Object.freeze(['manual', 'auto', 'startup', 'shutdown']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case SyncPushReason.Manual: {
        return 'Manual';
      }
      case SyncPushReason.Auto: {
        return 'Auto';
      }
      case SyncPushReason.Startup: {
        return 'Startup';
      }
      case SyncPushReason.Shutdown: {
        return 'Shutdown';
      }
      default: {
        throw new RangeError(`Unknown SyncPushReason: ${String(value)}`);
      }
    }
  },
});
