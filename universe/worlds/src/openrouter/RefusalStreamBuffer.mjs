import { RefusalDetector } from './RefusalDetector.mjs';

export class RefusalStreamBuffer {
  static Settings = Object.freeze({
    DefaultMaxOpeningChars: 160,
    DefaultMaxHoldChars: 600,
    EmptyText: '',
    Zero: 0,
    Types: Object.freeze({
      Object: 'object',
      Function: 'function',
      String: 'string',
    }),
    Messages: Object.freeze({
      InvalidOptions: 'RefusalStreamBuffer options must be a plain object.',
      InvalidOnDelta: 'onDelta must be null or a function.',
      InvalidMaxOpeningChars: 'maxOpeningChars must be a positive safe integer.',
      InvalidMaxHoldChars: 'maxHoldChars must be a positive safe integer >= maxOpeningChars.',
      InvalidChunk: 'chunk must be a string.',
    }),
  });

  /**
   * @param {{onDelta?: ((chunk: string) => void | Promise<void>) | null, maxOpeningChars?: number, maxHoldChars?: number}} [options]
   * @returns {Readonly<{push: (chunk: string) => Promise<void>, flushRemaining: () => Promise<void>, discard: () => void, hasFlushed: () => boolean}>}
   * @throws {TypeError | RangeError}
   */
  static create(options = {}) {
    const settings = RefusalStreamBuffer.Settings;
    if (options === null || typeof options !== settings.Types.Object || Array.isArray(options)) {
      throw new TypeError(settings.Messages.InvalidOptions);
    }
    const {
      onDelta = null,
      maxOpeningChars = settings.DefaultMaxOpeningChars,
      maxHoldChars = settings.DefaultMaxHoldChars,
    } = options;

    if (onDelta !== null && typeof onDelta !== settings.Types.Function) {
      throw new TypeError(settings.Messages.InvalidOnDelta);
    }
    if (!Number.isSafeInteger(maxOpeningChars) || maxOpeningChars <= settings.Zero) {
      throw new RangeError(settings.Messages.InvalidMaxOpeningChars);
    }
    if (!Number.isSafeInteger(maxHoldChars) || maxHoldChars < maxOpeningChars) {
      throw new RangeError(settings.Messages.InvalidMaxHoldChars);
    }

    let buffer = settings.EmptyText;
    let flushed = false;

    /**
     * @returns {Promise<void>}
     */
    const emitBuffered = async () => {
      flushed = true;
      const pendingText = buffer;
      buffer = settings.EmptyText;
      if (onDelta !== null) {
        await onDelta(pendingText);
      }
    };

    return Object.freeze({
      /**
       * @param {string} chunk
       * @returns {Promise<void>}
       * @throws {TypeError}
       */
      async push(chunk) {
        if (typeof chunk !== settings.Types.String) {
          throw new TypeError(settings.Messages.InvalidChunk);
        }
        if (chunk.length === settings.Zero) {
          return;
        }
        if (flushed) {
          if (onDelta !== null) {
            await onDelta(chunk);
          }
          return;
        }
        buffer += chunk;
        const trimmed = buffer.trimStart();
        const hasSafePrefix =
          trimmed.length > settings.Zero &&
          RefusalDetector.Settings.InlineQuoteOrActionPrefixPattern.test(trimmed);
        const reachedMaxHold = buffer.length >= maxHoldChars;
        const passedOpeningWithoutRefusalLead =
          trimmed.length >= maxOpeningChars &&
          !RefusalDetector.Settings.InlineRefusalLeadPattern.test(trimmed);
        if (hasSafePrefix || reachedMaxHold || passedOpeningWithoutRefusalLead) {
          await emitBuffered();
        }
      },

      /**
       * @returns {Promise<void>}
       */
      async flushRemaining() {
        if (flushed || buffer.length === settings.Zero) {
          return;
        }
        await emitBuffered();
      },

      /**
       * @returns {void}
       */
      discard() {
        buffer = settings.EmptyText;
      },

      /**
       * @returns {boolean}
       */
      hasFlushed() {
        return flushed;
      },
    });
  }

  static {
    Object.freeze(this);
  }
}
