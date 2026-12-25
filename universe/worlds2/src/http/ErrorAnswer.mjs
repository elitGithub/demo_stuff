import { AbortError } from '../store/AbortError.mjs';
import { OptionsCheck } from './OptionsCheck.mjs';
import { Security } from './Security.mjs';

export class ErrorAnswer {
  static ServerErrorStatus = 500;

  static #Settings = Object.freeze({
    ObjectType: 'object',
    OptionKeys: Object.freeze(['serverLog', 'redactor']),
    OptionsLabel: 'ErrorAnswer',
    BadRequestStatus: 400,
    ConflictStatus: 409,
    PayloadTooLargeStatus: 413,
    ConflictErrorName: 'ConflictError',
    ReferencedCharacterPattern: /Cannot delete referenced character/i,
    UniqueConstraintPattern: /UNIQUE constraint failed/i,
    LogScope: 'http.error',
    ConnectionCloseHeaders: Object.freeze({ Connection: 'close' }),
    EmptyHeaders: Object.freeze({}),
  });

  #serverLog;
  #redactor;

  /**
   * @param {{serverLog: object | null, redactor: import('./SecretRedactor.mjs').SecretRedactor}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = ErrorAnswer.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.#serverLog = options.serverLog;
    this.#redactor = options.redactor;
  }

  /**
   * @param {unknown} error
   * @param {number} [fallbackStatus]
   * @returns {number}
   */
  static statusFor(error, fallbackStatus = ErrorAnswer.ServerErrorStatus) {
    const settings = ErrorAnswer.#Settings;
    if (error !== null && typeof error === settings.ObjectType && Number.isInteger(error.statusCode)) {
      return error.statusCode;
    }
    if (error instanceof Error) {
      if (error.name === settings.ConflictErrorName) {
        return settings.ConflictStatus;
      }
      if (
        settings.ReferencedCharacterPattern.test(error.message) ||
        settings.UniqueConstraintPattern.test(error.message)
      ) {
        return settings.ConflictStatus;
      }
      if (error instanceof TypeError || error instanceof RangeError) {
        return settings.BadRequestStatus;
      }
    }
    return fallbackStatus;
  }

  /**
   * @param {{error: unknown, method: string, pathname: string, extraSecrets: ReadonlyArray<string>, alreadyLogged: boolean}} failure
   * @param {number} statusCode
   * @returns {void}
   */
  #logServerError({ error, method, pathname, extraSecrets, alreadyLogged }, statusCode) {
    if (
      statusCode >= ErrorAnswer.ServerErrorStatus &&
      !alreadyLogged &&
      !AbortError.is(error)
    ) {
      this.#serverLog?.error(
        ErrorAnswer.#Settings.LogScope,
        { method, path: pathname, statusCode },
        error,
        extraSecrets,
      );
    }
  }

  /**
   * @param {{error: unknown, method: string, pathname: string, extraSecrets: ReadonlyArray<string>, alreadyLogged: boolean}} failure
   * @returns {Readonly<{statusCode: number, payload: {error: string}, headers: Readonly<Record<string, string>>}>}
   */
  resolve(failure) {
    const settings = ErrorAnswer.#Settings;
    const { error, extraSecrets } = failure;
    const statusCode = ErrorAnswer.statusFor(error, ErrorAnswer.ServerErrorStatus);
    this.#logServerError(failure, statusCode);
    const rawMessage = error instanceof Error ? error.message : String(error);
    const safeMessage = this.#redactor.redact(rawMessage, extraSecrets);
    const headers = statusCode === settings.PayloadTooLargeStatus
      ? settings.ConnectionCloseHeaders
      : settings.EmptyHeaders;
    return Object.freeze({ statusCode, payload: { error: safeMessage }, headers });
  }

  /**
   * @param {import('node:http').ServerResponse} response
   * @param {{error: unknown, method: string, pathname: string, extraSecrets: ReadonlyArray<string>, alreadyLogged: boolean}} failure
   * @returns {void}
   */
  writeRaw(response, failure) {
    if (!response.headersSent && !response.writableEnded && !response.destroyed) {
      const { statusCode, payload, headers } = this.resolve(failure);
      Security.sendJson(response, statusCode, payload, headers);
      return;
    }
    this.#logServerError(failure, ErrorAnswer.statusFor(failure.error, ErrorAnswer.ServerErrorStatus));
    if (!response.writableEnded && !response.destroyed) {
      response.end();
    }
  }
}
