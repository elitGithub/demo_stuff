import { RateLimiter } from '../../src/http/RateLimiter.mjs';

export class RecordingRateLimiter extends RateLimiter {
  static #Limit = 1_000_000;

  buckets = [];

  /**
   * @throws {TypeError | RangeError}
   */
  constructor() {
    super({ llmLimit: RecordingRateLimiter.#Limit, apiLimit: RecordingRateLimiter.#Limit });
  }

  /**
   * @param {string} bucketName
   * @param {string} [clientKey]
   * @returns {Readonly<{allowed: boolean, retryAfterSeconds: number, remaining: number}>}
   * @throws {RangeError}
   */
  consume(bucketName, clientKey) {
    this.buckets.push(bucketName);
    return super.consume(bucketName, clientKey);
  }
}
