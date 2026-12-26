import { WorldsConfig } from '../config.mjs';
import { OptionsCheck } from './OptionsCheck.mjs';
import { Security } from './Security.mjs';

export class SecretRedactor {
  static #Settings = Object.freeze({
    StringType: 'string',
    EmptyText: '',
    Zero: 0,
    OptionKeys: Object.freeze(['config']),
    OptionsLabel: 'SecretRedactor',
  });

  #config;

  /**
   * @param {{config: object}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = SecretRedactor.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.#config = options.config;
  }

  /**
   * @param {string[]} secretsToRedact
   * @param {unknown} candidate
   * @returns {void}
   */
  static #addSecret(secretsToRedact, candidate) {
    const settings = SecretRedactor.#Settings;
    if (typeof candidate === settings.StringType && candidate.length > settings.Zero) {
      secretsToRedact.push(candidate);
    }
  }

  /**
   * @param {unknown} error
   * @param {ReadonlyArray<string>} [extraSecrets]
   * @returns {string}
   */
  redactError(error, extraSecrets = []) {
    return this.redact(error instanceof Error ? error.message : String(error), extraSecrets);
  }

  /**
   * @param {unknown} message
   * @param {ReadonlyArray<string>} [extraSecrets]
   * @returns {string}
   */
  redact(message, extraSecrets = []) {
    const settings = SecretRedactor.#Settings;
    let safeText = typeof message === settings.StringType ? message : String(message ?? settings.EmptyText);
    const secretsToRedact = [...extraSecrets];
    try {
      const resolved = WorldsConfig.resolveApiKey(this.#config);
      SecretRedactor.#addSecret(secretsToRedact, resolved.key);
    } catch {
      SecretRedactor.#addSecret(secretsToRedact, this.#config.envApiKey);
    }
    SecretRedactor.#addSecret(secretsToRedact, this.#config.envApiKey);
    if (this.#config.r2 !== null && this.#config.r2 !== undefined) {
      SecretRedactor.#addSecret(secretsToRedact, this.#config.r2.secret);
      SecretRedactor.#addSecret(secretsToRedact, this.#config.r2.accessKey);
    }
    for (const secretValue of secretsToRedact) {
      safeText = Security.redactSecret(safeText, secretValue);
    }
    return safeText;
  }
}
