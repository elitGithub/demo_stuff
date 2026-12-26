export const HttpStatus = Object.freeze({
  Ok: 200,
  Created: 201,
  NotModified: 304,
  BadRequest: 400,
  Forbidden: 403,
  NotFound: 404,
  MethodNotAllowed: 405,
  Conflict: 409,
  PayloadTooLarge: 413,
  UnsupportedMediaType: 415,
  UnprocessableEntity: 422,
  TooManyRequests: 429,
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
      case HttpStatus.Created: {
        return 'Created';
      }
      case HttpStatus.NotModified: {
        return 'Not Modified';
      }
      case HttpStatus.BadRequest: {
        return 'Bad Request';
      }
      case HttpStatus.Forbidden: {
        return 'Forbidden';
      }
      case HttpStatus.NotFound: {
        return 'Not Found';
      }
      case HttpStatus.MethodNotAllowed: {
        return 'Method Not Allowed';
      }
      case HttpStatus.Conflict: {
        return 'Conflict';
      }
      case HttpStatus.PayloadTooLarge: {
        return 'Payload Too Large';
      }
      case HttpStatus.UnsupportedMediaType: {
        return 'Unsupported Media Type';
      }
      case HttpStatus.UnprocessableEntity: {
        return 'Unprocessable Entity';
      }
      case HttpStatus.TooManyRequests: {
        return 'Too Many Requests';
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
