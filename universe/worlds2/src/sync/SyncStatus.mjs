export const SyncStatus = Object.freeze({
  Pending: 'pending',
  Initialized: 'initialized',
  Recovered: 'recovered',
  Ready: 'ready',
  InSync: 'in_sync',
  Pulled: 'pulled',
  ConflictBackedUp: 'conflict_backed_up',
  Offline: 'offline',
  Saving: 'saving',
  Saved: 'saved',
  Unchanged: 'unchanged',
  Conflict: 'conflict',
  Unsaved: 'unsaved',
  Error: 'error',
  LocalOnly: 'local_only',
  AllValues: Object.freeze([
    'pending',
    'initialized',
    'recovered',
    'ready',
    'in_sync',
    'pulled',
    'conflict_backed_up',
    'offline',
    'saving',
    'saved',
    'unchanged',
    'conflict',
    'unsaved',
    'error',
    'local_only',
  ]),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case SyncStatus.Pending: {
        return 'Pending';
      }
      case SyncStatus.Initialized: {
        return 'Initialized';
      }
      case SyncStatus.Recovered: {
        return 'Recovered';
      }
      case SyncStatus.Ready: {
        return 'Ready';
      }
      case SyncStatus.InSync: {
        return 'In Sync';
      }
      case SyncStatus.Pulled: {
        return 'Pulled';
      }
      case SyncStatus.ConflictBackedUp: {
        return 'Conflict Backed Up';
      }
      case SyncStatus.Offline: {
        return 'Offline';
      }
      case SyncStatus.Saving: {
        return 'Saving';
      }
      case SyncStatus.Saved: {
        return 'Saved';
      }
      case SyncStatus.Unchanged: {
        return 'Unchanged';
      }
      case SyncStatus.Conflict: {
        return 'Conflict';
      }
      case SyncStatus.Unsaved: {
        return 'Unsaved';
      }
      case SyncStatus.Error: {
        return 'Error';
      }
      case SyncStatus.LocalOnly: {
        return 'Local Only';
      }
      default: {
        throw new RangeError(`Unknown SyncStatus: ${String(value)}`);
      }
    }
  },
});
