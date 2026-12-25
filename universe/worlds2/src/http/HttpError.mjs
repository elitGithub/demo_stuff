export class HttpError {
  /**
   * @param {number} statusCode
   * @param {string} message
   * @returns {Error}
   */
  static create(statusCode, message) {
    const httpError = new Error(message);
    httpError.statusCode = statusCode;
    return httpError;
  }
}
