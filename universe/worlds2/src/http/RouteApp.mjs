import http from 'node:http';
import Fastify from 'fastify';
import { Security } from './Security.mjs';

export class RouteApp {
  static #Settings = Object.freeze({
    AnyContentType: '*',
    ContextDecorator: 'worldsContext',
    RequestHook: 'onRequest',
    EmptyParam: '',
  });

  static #shared = null;

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {import('fastify').FastifyReply}
   */
  static #answerThroughLegacy(request, reply) {
    const context = request.worldsContext;
    reply.hijack();
    void context.table.runLegacy(request.raw, reply.raw, context);
    return reply;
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
      return RouteApp.#answerThroughLegacy(request, reply);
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
        if (!request.is404 && Object.values(request.params).includes(settings.EmptyParam)) {
          RouteApp.#answerThroughLegacy(request, reply);
          return;
        }
        done();
      },
    );
    this.#app.setNotFoundHandler(
      /**
       * @param {import('fastify').FastifyRequest} request
       * @param {import('fastify').FastifyReply} reply
       * @returns {import('fastify').FastifyReply}
       */
      (request, reply) => {
        return RouteApp.#answerThroughLegacy(request, reply);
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
   * @param {{bucket: string, value?: string}} config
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
