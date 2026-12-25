import { OptionsCheck } from './OptionsCheck.mjs';
import { HttpMethod } from './enums/HttpMethod.mjs';
import { HttpStatus } from './enums/HttpStatus.mjs';
import { RouteBucket } from './enums/RouteBucket.mjs';

export class RouteTable {
  static MethodNotAllowedMessage = 'Method not allowed.';

  static #Settings = Object.freeze({
    OptionKeys: Object.freeze(['app']),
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

  /**
   * @param {{app: import('fastify').FastifyInstance}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = RouteTable.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.#app = options.app;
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
      const { bucket, handler, value } = Object.hasOwn(routes, method)
        ? routes[method]
        : { bucket: RouteBucket.Api, handler: RouteTable.#methodNotAllowedHandler };
      const config = value === undefined ? { bucket } : { bucket, value };
      this.#app.route({ method, url: path, config, handler });
    }
  }
}
