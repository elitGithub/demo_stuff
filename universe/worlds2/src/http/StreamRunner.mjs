import { TurnEngine } from '../engine/TurnEngine.mjs';
import { ErrorAnswer } from './ErrorAnswer.mjs';
import { OptionsCheck } from './OptionsCheck.mjs';
import { SseStream } from './SseStream.mjs';
import { HttpStatus } from './enums/HttpStatus.mjs';

export class StreamRunner {
  static DoneEvent = 'done';

  static #Settings = Object.freeze({
    OptionKeys: Object.freeze(['activeControllers', 'redactor', 'serverLog']),
    OptionsLabel: 'StreamRunner',
    ObjectType: 'object',
    StringType: 'string',
    AbortEvent: 'abort',
    RequestAbortedEvent: 'aborted',
    ResponseCloseEvent: 'close',
    ErrorEvent: 'error',
    ErrorLogScope: 'sse.error',
    ClientDisconnectedReason: 'Client disconnected',
    ClientAbortedReason: 'Client aborted request',
    ClientClosedReason: 'Client closed connection',
  });

  #activeControllers;
  #redactor;
  #serverLog;

  /**
   * @param {{activeControllers: Set<AbortController>, redactor: import('./SecretRedactor.mjs').SecretRedactor, serverLog: object | null}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = StreamRunner.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.#activeControllers = options.activeControllers;
    this.#redactor = options.redactor;
    this.#serverLog = options.serverLog;
  }

  /**
   * @param {AbortController} controller
   * @param {string} reason
   * @returns {void}
   */
  static #abortOnce(controller, reason) {
    if (!controller.signal.aborted) {
      controller.abort(new Error(reason));
    }
  }

  /**
   * @returns {AbortController}
   */
  #trackController() {
    const requestController = new AbortController();
    this.#activeControllers.add(requestController);
    return requestController;
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {(signal: AbortSignal, emit: (payload: {event: string, data: unknown}) => Promise<void>) => Promise<object>} executor
   * @param {{sendTurnDone: boolean, campaignId?: string | null}} options
   * @returns {Promise<void>}
   * @throws {TypeError}
   */
  async runSseStream(request, response, executor, { sendTurnDone, campaignId = null }) {
    const settings = StreamRunner.#Settings;
    const engineEvents = TurnEngine.Settings.Event;
    const sse = new SseStream({ request, response });
    const requestController = this.#trackController();

    /**
     * @returns {void}
     */
    const abortOnDisconnect = () => {
      StreamRunner.#abortOnce(requestController, settings.ClientDisconnectedReason);
    };

    /**
     * @returns {void}
     */
    const abortOnShutdown = () => {
      sse.abort();
    };
    sse.signal.addEventListener(settings.AbortEvent, abortOnDisconnect, { once: true });
    requestController.signal.addEventListener(settings.AbortEvent, abortOnShutdown, { once: true });

    let findings = [];
    let memoryUpdated = null;

    try {
      sse.open();
      const result = await executor(requestController.signal, async ({ event, data }) => {
        if (event === engineEvents.Findings && Array.isArray(data)) {
          findings = data;
        } else if (event === engineEvents.MemoryUpdated) {
          memoryUpdated = data;
        }
        if (
          event === engineEvents.Warning &&
          data !== null &&
          typeof data === settings.ObjectType &&
          typeof data.message === settings.StringType
        ) {
          sse.send(event, {
            ...data,
            message: this.#redactor.redact(data.message),
          });
          return;
        }
        sse.send(event, data);
      });

      if (sendTurnDone) {
        sse.send(StreamRunner.DoneEvent, {
          userTurn: result.userTurn,
          assistantTurn: result.assistantTurn,
          sceneState: result.sceneState,
          findings,
          memoryUpdated,
          bookkeepingPending: Boolean(result?.bookkeepingPending),
          ...(result.encounterNpcs !== undefined ? { encounterNpcs: result.encounterNpcs } : {}),
          ...(result.hooks !== undefined ? { hooks: result.hooks } : {}),
        });
      }
    } catch (turnError) {
      if (!sse.signal.aborted && !requestController.signal.aborted) {
        const statusCode = ErrorAnswer.statusFor(turnError, HttpStatus.ServerError);
        if (statusCode >= HttpStatus.ServerError) {
          this.#serverLog?.error(
            settings.ErrorLogScope,
            { campaignId, statusCode },
            turnError,
          );
        }
        const rawMessage = turnError instanceof Error ? turnError.message : String(turnError);
        sse.send(settings.ErrorEvent, {
          statusCode,
          message: this.#redactor.redact(rawMessage),
        });
      }
    } finally {
      sse.signal.removeEventListener(settings.AbortEvent, abortOnDisconnect);
      requestController.signal.removeEventListener(settings.AbortEvent, abortOnShutdown);
      this.#activeControllers.delete(requestController);
      sse.end();
    }
  }

  /**
   * @template ResultType
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {(signal: AbortSignal) => Promise<ResultType>} task
   * @returns {Promise<ResultType>}
   * @throws {Error}
   */
  async runWithAbortController(request, response, task) {
    const settings = StreamRunner.#Settings;
    const requestController = this.#trackController();

    /**
     * @returns {void}
     */
    const onRequestAborted = () => {
      StreamRunner.#abortOnce(requestController, settings.ClientAbortedReason);
    };

    /**
     * @returns {void}
     */
    const onResponseClose = () => {
      if (!response.writableEnded) {
        StreamRunner.#abortOnce(requestController, settings.ClientClosedReason);
      }
    };

    request.on(settings.RequestAbortedEvent, onRequestAborted);
    response.on(settings.ResponseCloseEvent, onResponseClose);
    try {
      return await task(requestController.signal);
    } finally {
      request.off(settings.RequestAbortedEvent, onRequestAborted);
      response.off(settings.ResponseCloseEvent, onResponseClose);
      this.#activeControllers.delete(requestController);
    }
  }
}
