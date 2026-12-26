import { OptionsCheck } from './OptionsCheck.mjs';
import { HttpMethod } from './enums/HttpMethod.mjs';
import { HttpStatus } from './enums/HttpStatus.mjs';
import { RouteBucket } from './enums/RouteBucket.mjs';

export class RouteTable {
  static MethodNotAllowedMessage = 'Method not allowed.';

  static #Settings = Object.freeze({
    OptionKeys: Object.freeze(['app', 'errorAnswer', 'rateLimiter']),
    OptionsLabel: 'RouteTable',
    Buckets: Object.freeze([RouteBucket.Llm, RouteBucket.Api, RouteBucket.Exempt]),
    RoutesLabel: 'RouteTable routes',
    EntryKeys: Object.freeze(['bucket', 'handler', 'value']),
    EntryLabel: 'RouteTable route',
    ValueKey: 'value',
    StringType: 'string',
    FunctionType: 'function',
    Zero: 0,
    BadPathMessage: 'RouteTable path must be a non-empty string.',
    DuplicatePathPrefix: 'RouteTable path was already added: ',
    NoRoutesMessage: 'RouteTable routes must name at least one method.',
    BadBucketMessage: 'RouteTable route bucket must be a RouteBucket value.',
    BadHandlerMessage: 'RouteTable route handler must be a function.',
    BadValueMessage: 'RouteTable route value must be a non-empty string.',
  });

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {void}
   */
  static #methodNotAllowedHandler = (request, reply) => {
    reply.code(HttpStatus.MethodNotAllowed).send({ error: RouteTable.MethodNotAllowedMessage });
  };

  #app;
  #errorAnswer;
  #rateLimiter;
  #routes = new Map();

  /**
   * @param {{app: import('./RouteApp.mjs').RouteApp, errorAnswer: import('./ErrorAnswer.mjs').ErrorAnswer, rateLimiter: import('./RateLimiter.mjs').RateLimiter}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = RouteTable.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.#app = options.app;
    this.#errorAnswer = options.errorAnswer;
    this.#rateLimiter = options.rateLimiter;
  }

  /**
   * @returns {import('./ErrorAnswer.mjs').ErrorAnswer}
   */
  get errorAnswer() {
    return this.#errorAnswer;
  }

  /**
   * @returns {import('./RateLimiter.mjs').RateLimiter}
   */
  get rateLimiter() {
    return this.#rateLimiter;
  }

  /**
   * @param {string} path
   * @param {Record<string, {bucket: string, handler: Function, value?: string}>} routes
   * @returns {void}
   * @throws {TypeError}
   */
  add(path, routes) {
    const settings = RouteTable.#Settings;
    if (typeof path !== settings.StringType || path.length === settings.Zero) {
      throw new TypeError(settings.BadPathMessage);
    }
    if (this.#routes.has(path)) {
      throw new TypeError(`${settings.DuplicatePathPrefix}${path}`);
    }
    OptionsCheck.assert(routes, HttpMethod.Values, settings.RoutesLabel);
    const entries = Object.values(routes);
    if (entries.length === settings.Zero) {
      throw new TypeError(settings.NoRoutesMessage);
    }
    for (const entry of entries) {
      OptionsCheck.assert(entry, settings.EntryKeys, settings.EntryLabel);
      if (!settings.Buckets.includes(entry.bucket)) {
        throw new TypeError(settings.BadBucketMessage);
      }
      if (typeof entry.handler !== settings.FunctionType) {
        throw new TypeError(settings.BadHandlerMessage);
      }
      if (
        Object.hasOwn(entry, settings.ValueKey) &&
        (typeof entry.value !== settings.StringType || entry.value.length === settings.Zero)
      ) {
        throw new TypeError(settings.BadValueMessage);
      }
    }
    for (const method of HttpMethod.Values) {
      const { value } = Object.hasOwn(routes, method) ? routes[method] : {};
      const config = value === undefined ? {} : { value };
      this.#app.ensureRoute(method, path, config);
    }
    const listed = Object.entries(routes).map(([method, { bucket, handler }]) => [method, { bucket, handler }]);
    this.#routes.set(path, new Map(listed));
  }

  /**
   * @param {string} method
   * @param {string} path
   * @returns {Function | null}
   */
  handlerFor(method, path) {
    const listed = this.#routes.get(path);
    if (listed === undefined) {
      return null;
    }
    return listed.get(method)?.handler ?? RouteTable.#methodNotAllowedHandler;
  }

  /**
   * @param {string} method
   * @param {string} path
   * @returns {string}
   */
  bucketFor(method, path) {
    return this.#routes.get(path)?.get(method)?.bucket ?? RouteBucket.Api;
  }
}
