export const HttpMethod = Object.freeze({
  Get: 'GET',
  Post: 'POST',
  Put: 'PUT',
  Patch: 'PATCH',
  Delete: 'DELETE',
  Values: Object.freeze(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case HttpMethod.Get:
      case HttpMethod.Post:
      case HttpMethod.Put:
      case HttpMethod.Patch:
      case HttpMethod.Delete: {
        return value;
      }
      default: {
        throw new RangeError(`Unknown HttpMethod: ${String(value)}`);
      }
    }
  },
});
