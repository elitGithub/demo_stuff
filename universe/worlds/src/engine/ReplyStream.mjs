import { AbortError } from '../store/AbortError.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';
import { RequestBudget } from './RequestBudget.mjs';
import { ReplyStreamSplitter } from './ReplyStreamSplitter.mjs';

export class ReplyStream {
  static Settings = Object.freeze({
    ModelField: 'model',
    ClientMessage: 'client must provide a stream() method.',
    OnDeltaMessage: 'onDelta must be null or a function.',
  });

  /**
   * @param {{model: string, messages: readonly object[], temperature?: number | null, minP?: number | null, replyReserve: number, client: {stream: (requestOptions: object) => Promise<{text?: string, truncated?: boolean, spendId?: string | null}>}, signal: AbortSignal | null, onDelta: ((delta: string) => void | Promise<void>) | null, stage: string, campaignId: string, splitterOptions: {visibleTag: string, hiddenTags?: readonly string[]}}} options
   * @returns {Promise<Readonly<{raw: string, visible: string, truncated: boolean, spendId: string | null}>>}
   * @throws {TypeError | RangeError | AbortError}
   */
  static async run({
    model,
    messages,
    temperature = null,
    minP = null,
    replyReserve,
    client,
    signal,
    onDelta,
    stage,
    campaignId,
    splitterOptions,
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

    AbortError.throwIfAborted(signal, AbortError.Settings.TurnMessage);

    const splitter = new ReplyStreamSplitter(splitterOptions);

    const streamResult = await client.stream({
      model: trimmedModel,
      messages,
      temperature,
      minP,
      maxTokens: replyReserve,
      stage,
      campaignId,
      signal,
      onDelta: async (deltaChunk) => {
        const visibleChunk = splitter.push(deltaChunk);
        if (onDelta !== null && visibleChunk.length > 0) {
          await onDelta(visibleChunk);
        }
      },
    });

    AbortError.throwIfAborted(signal, AbortError.Settings.TurnMessage);

    const splitResult = splitter.finish();
    const raw = typeof streamResult.text === 'string' && streamResult.text.length > 0
      ? streamResult.text
      : splitResult.raw;

    let visible = splitResult.visible;
    if (splitResult.raw.length === 0 && raw.length > 0) {
      const fallbackSplitter = new ReplyStreamSplitter(splitterOptions);
      fallbackSplitter.push(raw);
      visible = fallbackSplitter.finish().visible;
    }

    return Object.freeze({
      raw,
      visible,
      truncated: Boolean(streamResult.truncated),
      spendId: typeof streamResult.spendId === 'string' && streamResult.spendId.length > 0 ? streamResult.spendId : null,
    });
  }

  static {
    Object.freeze(this);
  }
}
