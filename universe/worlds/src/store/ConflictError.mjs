export class ConflictError extends Error {
  static Settings = Object.freeze({
    Name: 'ConflictError',
    StatusCode: 409,
  });

  /**
   * @param {string} message
   */
  constructor(message) {
    super(message);
    this.name = ConflictError.Settings.Name;
    this.statusCode = ConflictError.Settings.StatusCode;
  }
}
