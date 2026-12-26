import http from 'node:http';
import Fastify from 'fastify';
import { RequestChecks } from './RequestChecks.mjs';
import { Security } from './Security.mjs';
import { HttpStatus } from './enums/HttpStatus.mjs';
import { RouteBucket } from './enums/RouteBucket.mjs';

export class RouteApp {
  static #Settings = Object.freeze({
    AnyContentType: '*',
    ContextDecorator: 'worldsContext',
    RequestHook: 'onRequest',
    EmptyParam: '',
    StringType: 'string',
    Zero: 0,
    LoopbackClientKey: '127.0.0.1',
    RateLimitedMessage: 'Rate limit exceeded. Try again shortly.',
    RetryAfterHeader: 'Retry-After',
  });

  static #shared = null;

  /**
   * @param {import('fastify').FastifyReply} reply
   * @returns {import('fastify').FastifyReply}
   */
  static #answerNotFound(reply) {
    return reply.code(HttpStatus.NotFound).send({ error: RequestChecks.NotFoundMessage });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {unknown}
   * @throws {Error}
   */
  static #tableHandler = (request, reply) => {
    const handler = request.worldsContext.table.handlerFor(request.method, request.routeOptions.url);
    if (handler === null) {
      return RouteApp.#answerNotFound(reply);
    }
    return handler(request, reply);
  };

  /**
   * @returns {RouteApp}
   */
  static shared() {
    RouteApp.#shared ??= new RouteApp();
    return RouteApp.#shared;
  }

  #app;
  #contexts = new WeakMap();
  #registered = new Set();
  #isReady = false;

  constructor() {
    const settings = RouteApp.#Settings;
    this.#app = Fastify({
      exposeHeadRoutes: false,
      /**
       * @param {import('node:http').IncomingMessage} rawRequest
       * @returns {string}
       */
      rewriteUrl: (rawRequest) => this.#contexts.get(rawRequest).routedUrl,
      routerOptions: { maxParamLength: http.maxHeaderSize },
    });
    this.#app.removeAllContentTypeParsers();
    this.#app.addContentTypeParser(
      settings.AnyContentType,
      /**
       * @param {import('fastify').FastifyRequest} request
       * @param {import('node:http').IncomingMessage} payload
       * @param {(error?: Error | null) => void} done
       * @returns {void}
       */
      (request, payload, done) => {
        done();
      },
    );
    this.#app.decorateRequest(settings.ContextDecorator, null);
    this.#app.addHook(
      settings.RequestHook,
      /**
       * @param {import('fastify').FastifyRequest} request
       * @param {import('fastify').FastifyReply} reply
       * @param {(error?: Error) => void} done
       * @returns {void}
       */
      (request, reply, done) => {
        reply.headers(Security.SecurityHeaders);
        request.worldsContext = this.#contexts.get(request.raw);
        const isUnrouted = request.is404 || Object.values(request.params).includes(settings.EmptyParam);
        const { table } = request.worldsContext;
        const bucket = isUnrouted ? RouteBucket.Api : table.bucketFor(request.method, request.routeOptions.url);
        if (bucket !== RouteBucket.Exempt) {
          const { socket } = request.raw;
          const clientKey =
            typeof socket?.remoteAddress === settings.StringType && socket.remoteAddress.length > settings.Zero
              ? socket.remoteAddress
              : settings.LoopbackClientKey;
          const limitResult = table.rateLimiter.consume(bucket, clientKey);
          if (!limitResult.allowed) {
            reply
              .code(HttpStatus.TooManyRequests)
              .header(settings.RetryAfterHeader, String(limitResult.retryAfterSeconds))
              .send({ error: settings.RateLimitedMessage });
            return;
          }
        }
        if (isUnrouted) {
          RouteApp.#answerNotFound(reply);
          return;
        }
        done();
      },
    );
    this.#app.setErrorHandler(
      /**
       * @param {Error} error
       * @param {import('fastify').FastifyRequest} request
       * @param {import('fastify').FastifyReply} reply
       * @returns {void}
       */
      (error, request, reply) => {
        const { table, method, pathname, extraSecrets, syncErrorLogged } = request.worldsContext;
        const { statusCode, payload, headers } = table.errorAnswer.resolve({
          error,
          method,
          pathname,
          extraSecrets,
          alreadyLogged: syncErrorLogged,
        });
        reply.code(statusCode).headers(headers).send(payload);
      },
    );
  }

  /**
   * @param {string} method
   * @param {string} path
   * @param {{value?: string}} config
   * @returns {void}
   * @throws {Error}
   */
  ensureRoute(method, path, config) {
    const routeKey = JSON.stringify([method, path]);
    if (this.#registered.has(routeKey)) {
      return;
    }
    this.#app.route({ method, url: path, config, handler: RouteApp.#tableHandler });
    this.#registered.add(routeKey);
  }

  /**
   * @param {import('node:http').IncomingMessage} rawRequest
   * @param {import('node:http').ServerResponse} rawResponse
   * @param {import('./RequestContext.mjs').RequestContext} context
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async dispatch(rawRequest, rawResponse, context) {
    this.#contexts.set(rawRequest, context);
    if (!this.#isReady) {
      await this.#app.ready();
      this.#isReady = true;
    }
    this.#app.routing(rawRequest, rawResponse);
  }
}
