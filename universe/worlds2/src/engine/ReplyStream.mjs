import { AbortError } from '../store/AbortError.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';
import { ReplyStreamSplitter } from './ReplyStreamSplitter.mjs';
import { RequestBudget } from './RequestBudget.mjs';

export class ReplyStream {
  static Settings = Object.freeze({
    ModelField: 'model',
    DeltaChunkField: 'deltaChunk',
    ClientMessage: 'client must provide a stream() method.',
    OnDeltaMessage: 'onDelta must be null or a function.',
    StripWrapperTagTypeError: 'stripWrapperTag must be null or a string.',
    StripWrapperTagRangeError: 'stripWrapperTag must be a valid XML tag name.',
    MutuallyExclusiveStreamOptionsError: 'splitterOptions and stripWrapperTag cannot both be non-null.',
    TagNamePattern: ReplyStreamSplitter.Settings.TagNamePattern,
    TagNameCharPattern: ReplyStreamSplitter.Settings.TagNameCharPattern,
    WhitespacePattern: ReplyStreamSplitter.Settings.WhitespacePattern,
    LeadingWhitespacePattern: /^\s+/,
    OpenBracket: ReplyStreamSplitter.Settings.OpenBracket,
    CloseBracket: ReplyStreamSplitter.Settings.CloseBracket,
    Slash: ReplyStreamSplitter.Settings.Slash,
    DoubleQuote: ReplyStreamSplitter.Settings.DoubleQuote,
    SingleQuote: ReplyStreamSplitter.Settings.SingleQuote,
    EmptyText: ReplyStreamSplitter.Settings.EmptyText,
    StringType: 'string',
    Zero: 0,
    One: 1,
    NotFound: -1,
    ScanState: Object.freeze({
      Prose: 'prose',
      OpenTagAttrs: 'open_tag_attrs',
      CloseTagEnd: 'close_tag_end',
    }),
    CandidateStatus: Object.freeze({
      Wait: 'wait',
      Emit: 'emit',
      Matched: 'matched',
    }),
  });

  /**
   * @param {string} tagName
   * @returns {{push: (chunk: string) => string, finish: () => Readonly<{raw: string, visible: string}>}}
   */
  static #createWrapperStripper(tagName) {
    const settings = ReplyStream.Settings;
    const lowerTag = tagName.toLowerCase();
    let raw = settings.EmptyText;
    let visible = settings.EmptyText;
    let buffer = settings.EmptyText;
    let scanState = settings.ScanState.Prose;
    let scanIndex = settings.Zero;
    let scanQuote = null;
    let stripLeadingWhitespace = false;
    let hasEmittedVisible = false;

    /**
     * @param {string} text
     * @returns {string}
     */
    const acceptProse = (text) => {
      if (text.length === settings.Zero) {
        return settings.EmptyText;
      }
      let nextText = text;
      if (stripLeadingWhitespace && !hasEmittedVisible) {
        nextText = nextText.replace(settings.LeadingWhitespacePattern, settings.EmptyText);
        if (nextText.length === settings.Zero) {
          return settings.EmptyText;
        }
        stripLeadingWhitespace = false;
      }
      hasEmittedVisible = true;
      visible += nextText;
      return nextText;
    };

    /**
     * @param {string} text
     * @param {number} startIndex
     * @returns {number}
     */
    const readTagNameEnd = (text, startIndex) => {
      let index = startIndex;
      while (index < text.length && settings.TagNameCharPattern.test(text[index])) {
        index += settings.One;
      }
      return index;
    };

    /**
     * @param {number} cursor
     * @param {number} afterOpen
     * @param {number} nameStart
     * @returns {{status: string, text?: string, nextCursor?: number, nameEnd?: number}}
     */
    const matchCandidateTag = (cursor, afterOpen, nameStart) => {
      const nameEnd = readTagNameEnd(buffer, nameStart);
      if (nameEnd === nameStart) {
        return { status: settings.CandidateStatus.Emit, text: settings.OpenBracket, nextCursor: afterOpen };
      }
      const candidateLower = buffer.slice(nameStart, nameEnd).toLowerCase();
      if (nameEnd === buffer.length) {
        if (lowerTag.startsWith(candidateLower)) {
          return { status: settings.CandidateStatus.Wait };
        }
        return { status: settings.CandidateStatus.Emit, text: buffer.slice(cursor, nameEnd), nextCursor: nameEnd };
      }
      if (candidateLower !== lowerTag) {
        return { status: settings.CandidateStatus.Emit, text: buffer.slice(cursor, nameEnd), nextCursor: nameEnd };
      }
      return { status: settings.CandidateStatus.Matched, nameEnd };
    };

    return {
      /**
       * @param {string} chunk
       * @returns {string}
       * @throws {TypeError}
       */
      push(chunk) {
        ArgumentCheck.requireString(chunk, settings.DeltaChunkField);
        raw += chunk;
        if (chunk.length === settings.Zero) {
          return settings.EmptyText;
        }

        buffer += chunk;
        let emitted = settings.EmptyText;
        let cursor = settings.Zero;

        while (cursor < buffer.length) {
          if (scanState === settings.ScanState.OpenTagAttrs) {
            let foundEnd = false;
            while (scanIndex < buffer.length) {
              if (scanQuote !== null) {
                const closeQuote = buffer.indexOf(scanQuote, scanIndex);
                if (closeQuote === settings.NotFound) {
                  scanIndex = buffer.length;
                  break;
                }
                scanQuote = null;
                scanIndex = closeQuote + settings.One;
                continue;
              }
              const currentChar = buffer[scanIndex];
              if (currentChar === settings.DoubleQuote || currentChar === settings.SingleQuote) {
                scanQuote = currentChar;
                scanIndex += settings.One;
                continue;
              }
              if (currentChar === settings.CloseBracket) {
                buffer = buffer.slice(scanIndex + settings.One);
                cursor = settings.Zero;
                scanState = settings.ScanState.Prose;
                scanIndex = settings.Zero;
                scanQuote = null;
                if (!hasEmittedVisible) {
                  stripLeadingWhitespace = true;
                }
                foundEnd = true;
                break;
              }
              scanIndex += settings.One;
            }
            if (!foundEnd) {
              break;
            }
            continue;
          }

          if (scanState === settings.ScanState.CloseTagEnd) {
            while (scanIndex < buffer.length && settings.WhitespacePattern.test(buffer[scanIndex])) {
              scanIndex += settings.One;
            }
            if (scanIndex >= buffer.length) {
              break;
            }
            if (buffer[scanIndex] === settings.CloseBracket) {
              buffer = buffer.slice(scanIndex + settings.One);
              cursor = settings.Zero;
              scanState = settings.ScanState.Prose;
              scanIndex = settings.Zero;
              continue;
            }
            emitted += acceptProse(settings.OpenBracket);
            buffer = buffer.slice(settings.One);
            cursor = settings.Zero;
            scanState = settings.ScanState.Prose;
            scanIndex = settings.Zero;
            continue;
          }

          const openPos = buffer.indexOf(settings.OpenBracket, cursor);
          if (openPos === settings.NotFound) {
            emitted += acceptProse(buffer.slice(cursor));
            cursor = buffer.length;
            break;
          }
          if (openPos > cursor) {
            emitted += acceptProse(buffer.slice(cursor, openPos));
            cursor = openPos;
          }

          const afterOpen = cursor + settings.One;
          if (afterOpen >= buffer.length) {
            break;
          }

          const isClose = buffer[afterOpen] === settings.Slash;
          const nameStart = isClose ? afterOpen + settings.One : afterOpen;
          if (isClose && nameStart >= buffer.length) {
            break;
          }

          const candidate = matchCandidateTag(cursor, afterOpen, nameStart);
          if (candidate.status === settings.CandidateStatus.Wait) {
            break;
          }
          if (candidate.status === settings.CandidateStatus.Emit) {
            emitted += acceptProse(candidate.text);
            cursor = candidate.nextCursor;
            continue;
          }

          const nameEnd = candidate.nameEnd;
          if (isClose) {
            scanIndex = nameEnd - cursor;
            if (cursor > settings.Zero) {
              buffer = buffer.slice(cursor);
              cursor = settings.Zero;
            }
            scanState = settings.ScanState.CloseTagEnd;
            continue;
          }

          const boundaryChar = buffer[nameEnd];
          if (boundaryChar === settings.CloseBracket) {
            cursor = nameEnd + settings.One;
            buffer = buffer.slice(cursor);
            cursor = settings.Zero;
            if (!hasEmittedVisible) {
              stripLeadingWhitespace = true;
            }
            continue;
          }
          if (settings.WhitespacePattern.test(boundaryChar)) {
            scanIndex = nameEnd - cursor + settings.One;
            scanQuote = null;
            if (cursor > settings.Zero) {
              buffer = buffer.slice(cursor);
              cursor = settings.Zero;
            }
            scanState = settings.ScanState.OpenTagAttrs;
            continue;
          }

          emitted += acceptProse(buffer.slice(cursor, nameEnd));
          cursor = nameEnd;
        }

        if (cursor >= buffer.length) {
          buffer = settings.EmptyText;
        } else if (cursor > settings.Zero) {
          buffer = buffer.slice(cursor);
        }

        return emitted;
      },

      /**
       * @returns {Readonly<{raw: string, visible: string}>}
       */
      finish() {
        if (scanState === settings.ScanState.Prose && buffer === settings.OpenBracket) {
          acceptProse(buffer);
        }
        buffer = settings.EmptyText;
        scanState = settings.ScanState.Prose;
        scanIndex = settings.Zero;
        scanQuote = null;
        return Object.freeze({ raw, visible });
      },
    };
  }

  /**
   * @param {{model: string, messages: readonly object[], temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string | null, replyReserve: number, client: {stream: (requestOptions: object) => Promise<{text?: string, truncated?: boolean, spendId?: string | null, refused?: boolean, refusal?: string | null, finishReason?: string | null}>}, signal: AbortSignal | null, onDelta: ((delta: string) => void | Promise<void>) | null, stage: string, campaignId: string, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null, splitterOptions?: {visibleTag: string, hiddenTags?: readonly string[]} | null, stripWrapperTag?: string | null}} options
   * @returns {Promise<Readonly<{raw: string, visible: string, truncated: boolean, spendId: string | null, refused: boolean, refusal: string | null, finishReason: string | null}>>}
   * @throws {TypeError | RangeError | AbortError}
   */
  static async run({
    model,
    messages,
    temperature = null,
    minP = null,
    frequencyPenalty = null,
    presencePenalty = null,
    reasoning = null,
    replyReserve,
    client,
    signal,
    onDelta,
    stage,
    campaignId,
    logContext = null,
    splitterOptions = null,
    stripWrapperTag = null,
  }) {
    const settings = ReplyStream.Settings;

    const trimmedModel = ArgumentCheck.requireNonEmptyString(model, settings.ModelField);

    RequestBudget.requireReplyReserve(replyReserve);
    if (client === null || typeof client !== 'object' || Array.isArray(client) || typeof client.stream !== 'function') {
      throw new TypeError(settings.ClientMessage);
    }
    AbortError.requireSignal(signal);
    if (onDelta !== null && typeof onDelta !== 'function') {
      throw new TypeError(settings.OnDeltaMessage);
    }

    let normalizedWrapperTag = null;
    if (stripWrapperTag !== null) {
      if (typeof stripWrapperTag !== 'string') {
        throw new TypeError(settings.StripWrapperTagTypeError);
      }
      const trimmedTag = stripWrapperTag.trim();
      if (!settings.TagNamePattern.test(trimmedTag)) {
        throw new RangeError(settings.StripWrapperTagRangeError);
      }
      normalizedWrapperTag = trimmedTag;
    }

    if (splitterOptions !== null && normalizedWrapperTag !== null) {
      throw new RangeError(settings.MutuallyExclusiveStreamOptionsError);
    }

    const processor = splitterOptions !== null
      ? new ReplyStreamSplitter(splitterOptions)
      : normalizedWrapperTag !== null
        ? ReplyStream.#createWrapperStripper(normalizedWrapperTag)
        : null;

    AbortError.throwIfAborted(signal, AbortError.Settings.TurnMessage);

    let accumulatedRaw = settings.EmptyText;
    let emittedVisibleLength = settings.Zero;

    const streamResult = await client.stream({
      model: trimmedModel,
      messages,
      temperature,
      minP,
      frequencyPenalty,
      presencePenalty,
      reasoning,
      maxTokens: replyReserve,
      stage,
      campaignId,
      logContext,
      signal,
      /**
       * @param {string} deltaChunk
       * @returns {Promise<void>}
       * @throws {TypeError}
       */
      onDelta: async (deltaChunk) => {
        if (processor !== null) {
          const visibleChunk = processor.push(deltaChunk);
          if (visibleChunk.length > settings.Zero) {
            emittedVisibleLength += visibleChunk.length;
            if (onDelta !== null) {
              await onDelta(visibleChunk);
            }
          }
          return;
        }
        ArgumentCheck.requireString(deltaChunk, settings.DeltaChunkField);
        accumulatedRaw += deltaChunk;
        if (onDelta !== null && deltaChunk.length > settings.Zero) {
          await onDelta(deltaChunk);
        }
      },
    });

    AbortError.throwIfAborted(signal, AbortError.Settings.TurnMessage);

    let raw;
    let visible;

    if (processor !== null) {
      const processResult = processor.finish();
      if (
        onDelta !== null &&
        processResult.raw.length > settings.Zero &&
        processResult.visible.length > emittedVisibleLength
      ) {
        await onDelta(processResult.visible.slice(emittedVisibleLength));
      }
      raw = typeof streamResult.text === 'string' && streamResult.text.length > settings.Zero
        ? streamResult.text
        : processResult.raw;
      visible = processResult.visible;
      if (processResult.raw.length === settings.Zero && raw.length > settings.Zero) {
        const fallbackProcessor = splitterOptions !== null
          ? new ReplyStreamSplitter(splitterOptions)
          : ReplyStream.#createWrapperStripper(normalizedWrapperTag);
        fallbackProcessor.push(raw);
        visible = fallbackProcessor.finish().visible;
      }
    } else {
      raw = typeof streamResult.text === 'string' && streamResult.text.length > settings.Zero
        ? streamResult.text
        : accumulatedRaw;
      visible = raw;
    }

    return Object.freeze({
      raw,
      visible,
      truncated: Boolean(streamResult.truncated),
      spendId: typeof streamResult.spendId === settings.StringType && streamResult.spendId.length > settings.Zero ? streamResult.spendId : null,
      refused: Boolean(streamResult.refused),
      refusal: typeof streamResult.refusal === settings.StringType && streamResult.refusal.length > settings.Zero ? streamResult.refusal : null,
      finishReason: typeof streamResult.finishReason === settings.StringType && streamResult.finishReason.length > settings.Zero ? streamResult.finishReason : null,
    });
  }

  static {
    Object.freeze(this);
  }
}
