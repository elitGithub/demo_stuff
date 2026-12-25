export const HttpStatus = Object.freeze({
  Ok: 200,
  NotModified: 304,
  BadRequest: 400,
  NotFound: 404,
  Conflict: 409,
  PayloadTooLarge: 413,
  ServerError: 500,
  ServiceUnavailable: 503,

  /**
   * @param {number} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case HttpStatus.Ok: {
        return 'OK';
      }
      case HttpStatus.NotModified: {
        return 'Not Modified';
      }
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
      case HttpStatus.ServiceUnavailable: {
        return 'Service Unavailable';
      }
      default: {
        throw new RangeError(`Unknown HttpStatus: ${String(value)}`);
      }
    }
  },
});
