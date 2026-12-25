import { FindingKind } from './enums/FindingKind.mjs';

export const FindingExcerpt = Object.freeze({
  Settings: Object.freeze({
    NameMismatchMaxChars: 180,
    DefaultMaxChars: 220,
    WordSnapWindow: 24,
    Ellipsis: '...',
    EmptyText: '',
    Space: ' ',
    Zero: 0,
    One: 1,
    Two: 2,
    NotFound: -1,
    StringType: 'string',
    WhitespacePattern: /\s+/g,
    TokenPattern: /[\p{L}\p{N}]+/gu,
  }),

  /**
   * @param {string} normalizedText
   * @param {string} normalizedQuote
   * @returns {{start: number, end: number} | null}
   */
  findMatchRange(normalizedText, normalizedQuote) {
    const { Zero, One, TokenPattern } = FindingExcerpt.Settings;
    if (normalizedText.length === Zero || normalizedQuote.length === Zero) {
      return null;
    }

    const quoteTokens = Array.from(normalizedQuote.matchAll(TokenPattern))
      .map((match) => match[Zero].toLowerCase());
    const textTokens = Array.from(normalizedText.matchAll(TokenPattern))
      .map((match) => ({
        word: match[Zero].toLowerCase(),
        start: match.index,
        end: match.index + match[Zero].length,
      }));
    if (quoteTokens.length === Zero || textTokens.length < quoteTokens.length) {
      return null;
    }

    const maxOffset = textTokens.length - quoteTokens.length;
    for (let offset = Zero; offset <= maxOffset; offset += One) {
      let allMatched = true;
      for (let tokenIndex = Zero; tokenIndex < quoteTokens.length; tokenIndex += One) {
        if (textTokens[offset + tokenIndex].word !== quoteTokens[tokenIndex]) {
          allMatched = false;
          break;
        }
      }
      if (allMatched) {
        return {
          start: textTokens[offset].start,
          end: textTokens[offset + quoteTokens.length - One].end,
        };
      }
    }

    return null;
  },

  /**
   * @param {{kind?: string | null, quote?: string | null, speakerCharacterId?: string | null, turn?: object | null, beats?: ReadonlyArray<object>}} [options]
   * @returns {{turnSeq: number | null, turnBeatId: string | null, turnSpeaker: string | null, turnExcerpt: string | null}}
   */
  build({ kind = null, quote = '', speakerCharacterId = null, turn = null, beats = [] } = {}) {
    const {
      NameMismatchMaxChars,
      DefaultMaxChars,
      WordSnapWindow,
      Ellipsis,
      EmptyText,
      Space,
      Zero,
      One,
      Two,
      NotFound,
      StringType,
      WhitespacePattern,
    } = FindingExcerpt.Settings;

    if (turn === null || turn === undefined) {
      return { turnSeq: null, turnBeatId: null, turnSpeaker: null, turnExcerpt: null };
    }

    const turnSeq = Number.isInteger(turn.seq) && turn.seq > Zero ? turn.seq : null;

    const collapseWhitespace = (value) => (
      typeof value === StringType
        ? value.replace(WhitespacePattern, Space).trim()
        : EmptyText
    );
    const trimOptionalText = (value) => {
      if (typeof value !== StringType) {
        return null;
      }
      const trimmed = value.trim();
      return trimmed.length > Zero ? trimmed : null;
    };

    const candidates = [];
    const beatList = Array.isArray(beats) ? beats : [];
    for (const beat of beatList) {
      const text = collapseWhitespace(beat?.text);
      if (text.length > Zero) {
        candidates.push({
          id: trimOptionalText(beat?.id),
          characterId: trimOptionalText(beat?.character_id ?? beat?.characterId),
          speakerName: trimOptionalText(beat?.speaker_name ?? beat?.speakerName),
          text,
        });
      }
    }

    if (candidates.length === Zero) {
      const normalizedRaw = collapseWhitespace(turn.raw_text ?? turn.rawText);
      if (normalizedRaw.length > Zero) {
        candidates.push({
          id: null,
          characterId: null,
          speakerName: null,
          text: normalizedRaw,
        });
      }
    }

    if (candidates.length === Zero) {
      return { turnSeq, turnBeatId: null, turnSpeaker: null, turnExcerpt: null };
    }

    const trimmedSpeakerId = trimOptionalText(speakerCharacterId);
    const normalizedQuote = collapseWhitespace(quote);

    let chosen = null;
    let matchRange = null;
    let firstAnyMatched = null;
    let firstAnyRange = null;
    let firstSpeakerCandidate = null;

    for (const candidate of candidates) {
      const isSpeakerMatch = trimmedSpeakerId !== null && candidate.characterId === trimmedSpeakerId;
      if (isSpeakerMatch && firstSpeakerCandidate === null) {
        firstSpeakerCandidate = candidate;
      }
      const range = FindingExcerpt.findMatchRange(candidate.text, normalizedQuote);
      if (range !== null) {
        if (isSpeakerMatch) {
          chosen = candidate;
          matchRange = range;
          break;
        }
        if (firstAnyMatched === null) {
          firstAnyMatched = candidate;
          firstAnyRange = range;
        }
      }
    }

    if (chosen === null) {
      if (firstAnyMatched !== null) {
        chosen = firstAnyMatched;
        matchRange = firstAnyRange;
      } else {
        chosen = firstSpeakerCandidate ?? candidates[Zero];
      }
    }

    const maxChars = kind === FindingKind.NameMismatch ? NameMismatchMaxChars : DefaultMaxChars;
    let turnExcerpt;
    if (chosen.text.length <= maxChars) {
      turnExcerpt = chosen.text;
    } else {
      const anchorStart = matchRange === null ? Zero : matchRange.start;
      const anchorEnd = matchRange === null ? Zero : matchRange.end;
      const midpoint = Math.floor((anchorStart + anchorEnd) / Two);
      let windowStart = Math.max(
        Zero,
        Math.min(midpoint - Math.floor(maxChars / Two), chosen.text.length - maxChars),
      );
      let windowEnd = windowStart + maxChars;
      const truncatedLeft = windowStart > Zero;
      const truncatedRight = windowEnd < chosen.text.length;

      if (truncatedLeft && windowStart < anchorStart) {
        const leftSliceEnd = Math.min(windowStart + WordSnapWindow, anchorStart);
        const spaceOffset = chosen.text.slice(windowStart, leftSliceEnd).indexOf(Space);
        if (spaceOffset !== NotFound) {
          windowStart = windowStart + spaceOffset + One;
        }
      }

      if (truncatedRight && windowEnd > anchorEnd) {
        const rightSliceStart = Math.max(windowEnd - WordSnapWindow, anchorEnd);
        const spaceOffset = chosen.text.slice(rightSliceStart, windowEnd).lastIndexOf(Space);
        if (spaceOffset !== NotFound) {
          windowEnd = rightSliceStart + spaceOffset;
        }
      }

      const inner = chosen.text.slice(windowStart, windowEnd).trim();
      turnExcerpt = `${truncatedLeft ? Ellipsis : EmptyText}${inner}${truncatedRight ? Ellipsis : EmptyText}`;
    }

    return {
      turnSeq,
      turnBeatId: chosen.id,
      turnSpeaker: chosen.speakerName,
      turnExcerpt,
    };
  },
});
