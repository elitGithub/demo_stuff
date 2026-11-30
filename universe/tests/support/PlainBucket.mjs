import { MemoryBucket } from './MemoryBucket.mjs';

const PLAIN = Object.freeze({
  Put: 'PUT',
  Status: Object.freeze({ Ok: 200 }),
  NoTimeout: 'Request without a timeout',
});

export class PlainBucket extends MemoryBucket {
  /**
   * @param {string} method
   * @param {string} key
   * @param {{body?: Buffer | string, match?: string, absent?: boolean, timeoutMs: number}} options
   * @returns {Promise<Response>}
   * @throws {Error}
   */
  async request(method, key, options) {
    if (method !== PLAIN.Put || options.match !== undefined || options.absent === true) {
      return super.request(method, key, options);
    }
    this.requests.push({ method, key, options });
    if (!Number.isSafeInteger(options.timeoutMs) || options.timeoutMs <= 0) {
      throw new Error(`${PLAIN.NoTimeout}: ${method} ${key}`);
    }
    this.seed(key, options.body);
    return new Response(null, { status: PLAIN.Status.Ok, headers: { etag: this.objects.get(key).etag } });
  }
}
