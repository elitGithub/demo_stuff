export const HttpStatus = Object.freeze({
  BadRequest: 400,
  NotFound: 404,
  Conflict: 409,
  PayloadTooLarge: 413,
  ServerError: 500,

  /**
   * @param {number} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case HttpStatus.BadRequest: {
        return 'Bad Request';
      }
      case HttpStatus.NotFound: {
        return 'Not Found';
      }
      case HttpStatus.Conflict: {
        return 'Conflict';
      }
      case HttpStatus.PayloadTooLarge: {
        return 'Payload Too Large';
      }
      case HttpStatus.ServerError: {
        return 'Internal Server Error';
      }
      default: {
        throw new RangeError(`Unknown HttpStatus: ${String(value)}`);
      }
    }
  },
});
