export class AbortError extends Error {
  static Settings = Object.freeze({
    Name: 'AbortError',
    InvalidSignalMessage: 'signal must be null or an AbortSignal.',
    TurnMessage: 'Turn aborted',
    RequestMessage: 'Request aborted',
  });

  /**
   * @param {string} message
   */
  constructor(message) {
    super(message);
    this.name = AbortError.Settings.Name;
  }

  /**
   * @param {AbortSignal|null|undefined} signal
   * @param {string} message
   * @returns {void}
   * @throws {AbortError}
   */
  static throwIfAborted(signal, message) {
    if (signal?.aborted) {
      throw new AbortError(message);
    }
  }

  /**
   * @param {unknown} signal
   * @returns {void}
   * @throws {TypeError}
   */
  static requireSignal(signal) {
    if (signal !== null && (typeof signal !== 'object' || typeof signal.aborted !== 'boolean')) {
      throw new TypeError(AbortError.Settings.InvalidSignalMessage);
    }
  }

  /**
   * @param {unknown} error
   * @returns {boolean}
   */
  static is(error) {
    return error instanceof Error && error.name === AbortError.Settings.Name;
  }
}
