import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';
import { PlayerSceneHeader } from './PlayerSceneHeader.mjs';

export class PrivateThoughts {
  static Settings = Object.freeze({
    TextField: 'text',
    BeatError: 'beat must be an object with a string text.',
    OpenParen: '(',
    CloseParen: ')',
    DelimiterLength: 2,
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    EmptyText: '',
    Space: ' ',
    Newline: '\n',
    BlankLine: '\n\n',
    SilentFallback: '*(remains silent)*',
    LineBreakPattern: /\r\n?/g,
    TrailingSpacesPattern: /[ \t]+$/,
    LeadingSpacesPattern: /^[ \t]+/,
    OuterLineSpacesPattern: /^[ \t]+|[ \t]+$/g,
    ExcessBlankLinesPattern: /\n{3,}/g,
  });

  /**
   * @param {string} text
   * @returns {Readonly<{stripped: string, hasThought: boolean}>}
   * @throws {TypeError}
   */
  static #scan(text) {
    const settings = PrivateThoughts.Settings;
    ArgumentCheck.requireString(text, settings.TextField);

    const length = text.length;
    const openStack = [];
    const ranges = [];
    let index = settings.Zero;

    while (index < length) {
      const currentChar = text[index];
      if (currentChar === settings.OpenParen) {
        openStack.push(index);
        index += settings.One;
        continue;
      }
      if (currentChar === settings.CloseParen) {
        const stackLength = openStack.length;
        if (
          index + settings.One < length &&
          text[index + settings.One] === settings.CloseParen &&
          stackLength >= settings.Two &&
          openStack[stackLength - settings.One] === openStack[stackLength - settings.Two] + settings.One
        ) {
          if (
            index + settings.Two < length &&
            text[index + settings.Two] === settings.CloseParen &&
            stackLength >= settings.Three &&
            openStack[stackLength - settings.Two] === openStack[stackLength - settings.Three] + settings.One
          ) {
            openStack.pop();
            index += settings.One;
            continue;
          }
          openStack.pop();
          const spanStart = openStack.pop();
          const spanEnd = index + settings.DelimiterLength;
          const innerText = text.slice(spanStart + settings.DelimiterLength, index);
          if (innerText.trim().length > settings.Zero) {
            while (ranges.length > settings.Zero && ranges[ranges.length - settings.One].start > spanStart) {
              ranges.pop();
            }
            ranges.push({ start: spanStart, end: spanEnd });
          }
          index = spanEnd;
          continue;
        }
        if (
          stackLength > settings.Zero &&
          !(
            stackLength >= settings.Two &&
            openStack[stackLength - settings.One] === openStack[stackLength - settings.Two] + settings.One
          )
        ) {
          openStack.pop();
        }
        index += settings.One;
        continue;
      }
      index += settings.One;
    }

    if (ranges.length === settings.Zero) {
      return Object.freeze({
        stripped: text.trim(),
        hasThought: false,
      });
    }

    const literalChunks = [];
    let literalStart = settings.Zero;
    for (const range of ranges) {
      literalChunks.push(text.slice(literalStart, range.start));
      literalStart = range.end;
    }
    literalChunks.push(text.slice(literalStart));

    let combined = literalChunks[settings.Zero];
    for (let chunkIndex = settings.One; chunkIndex < literalChunks.length; chunkIndex += settings.One) {
      const nextChunk = literalChunks[chunkIndex];
      const trailingMatch = settings.TrailingSpacesPattern.exec(combined);
      const leadingMatch = settings.LeadingSpacesPattern.exec(nextChunk);
      const trailingLength = trailingMatch === null ? settings.Zero : trailingMatch[settings.Zero].length;
      const leadingLength = leadingMatch === null ? settings.Zero : leadingMatch[settings.Zero].length;
      if (trailingLength + leadingLength >= settings.Two) {
        const trimmedLeft = trailingLength > settings.Zero
          ? combined.slice(settings.Zero, combined.length - trailingLength)
          : combined;
        const trimmedRight = leadingLength > settings.Zero
          ? nextChunk.slice(leadingLength)
          : nextChunk;
        combined = `${trimmedLeft}${settings.Space}${trimmedRight}`;
      } else {
        combined += nextChunk;
      }
    }

    const cleaned = combined
      .replace(settings.LineBreakPattern, settings.Newline)
      .split(settings.Newline)
      .map((line) => line.replace(settings.OuterLineSpacesPattern, settings.EmptyText))
      .join(settings.Newline)
      .replace(settings.ExcessBlankLinesPattern, settings.BlankLine)
      .trim();

    return Object.freeze({
      stripped: cleaned,
      hasThought: true,
    });
  }

  /**
   * @param {string} text
   * @returns {string}
   * @throws {TypeError}
   */
  static strip(text) {
    return PrivateThoughts.#scan(text).stripped;
  }

  /**
   * @param {string} text
   * @returns {boolean}
   * @throws {TypeError}
   */
  static hasThought(text) {
    return PrivateThoughts.#scan(text).hasThought;
  }

  /**
   * @param {string} text
   * @returns {string}
   * @throws {TypeError}
   */
  static visibleText(text) {
    const settings = PrivateThoughts.Settings;
    const { stripped, hasThought } = PrivateThoughts.#scan(text);
    if (stripped.length > settings.Zero) {
      if (hasThought) {
        const header = PlayerSceneHeader.parse(text);
        if (header !== null && stripped === header.rawHeader) {
          return `${header.rawHeader}${settings.Newline}${settings.SilentFallback}`;
        }
      }
      return stripped;
    }
    if (text.trim().length > settings.Zero && hasThought) {
      return settings.SilentFallback;
    }
    return settings.EmptyText;
  }

  /**
   * @param {{speakerType?: unknown, text: string}} beat
   * @param {string | undefined} turnRole
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static forBeat(beat, turnRole) {
    const settings = PrivateThoughts.Settings;
    if (
      beat === null ||
      typeof beat !== 'object' ||
      Array.isArray(beat) ||
      typeof beat.text !== 'string'
    ) {
      throw new TypeError(settings.BeatError);
    }
    if (turnRole !== undefined) {
      TurnRole.label(turnRole);
    }
    if (
      turnRole === TurnRole.User &&
      (beat.speakerType === SpeakerType.Player || beat.speakerType === SpeakerType.Narrator)
    ) {
      return PrivateThoughts.visibleText(beat.text);
    }
    return beat.text;
  }

  static {
    Object.freeze(this);
  }
}
