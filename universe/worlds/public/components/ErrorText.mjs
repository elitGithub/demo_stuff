export class ErrorText {
  /**
   * @param {unknown} error
   * @returns {string}
   */
  static of(error) {
    return error instanceof Error ? error.message : String(error);
  }
}
