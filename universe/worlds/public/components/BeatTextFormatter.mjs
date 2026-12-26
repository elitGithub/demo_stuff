export const BeatTextFormatter = Object.freeze({
  ActionClass: 'beat-action',
  ThoughtClass: 'beat-player-thought',
  ThoughtTitle: 'Private thought (hidden from AI)',
  TitleAttr: 'title',
  Kind: Object.freeze({ Plain: 'plain', Action: 'action', Thought: 'thought' }),
  RichKind: Object.freeze({ Plain: 'plain', Bold: 'bold', Italic: 'italic' }),
  Marker: '*',
  PairedMarkers: '**',
  Quote: '"',
  OpenParen: '(',
  CloseParen: ')',
  LineBreak: '\n',
  CrlfPattern: /\r\n/g,
  SpanTag: 'span',
  StrongTag: 'strong',
  Empty: '',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  NotFound: -1,
  MinimumActionLineMarkers: 3,
  PairSize: 2,
  DelimiterLength: 2,
  TypeString: 'string',
  TypeObject: 'object',
  TextTypeError: 'BeatTextFormatter.tokenize expects a string.',
  RichTextTypeError: 'BeatTextFormatter.tokenizeRich expects a string.',
  OptionsTypeError: 'BeatTextFormatter options must be a plain object.',

  /**
   * @param {string} text
   * @param {{formatThoughts?: boolean}} [options]
   * @returns {ReadonlyArray<Readonly<{kind: string, text: string}>>}
   * @throws {TypeError}
   */
  tokenize(text, options = {}) {
    if (typeof text !== BeatTextFormatter.TypeString) {
      throw new TypeError(BeatTextFormatter.TextTypeError);
    }
    if (options === null || typeof options !== BeatTextFormatter.TypeObject || Array.isArray(options)) {
      throw new TypeError(BeatTextFormatter.OptionsTypeError);
    }
    if (text === BeatTextFormatter.Empty) {
      return Object.freeze([]);
    }

    const formatThoughts = options.formatThoughts === true;
    const normalized = text.replace(BeatTextFormatter.CrlfPattern, BeatTextFormatter.LineBreak);
    const length = normalized.length;
    const ranges = [];

    if (formatThoughts) {
      const openStack = [];
      let index = BeatTextFormatter.Zero;
      while (index < length) {
        const currentChar = normalized[index];
        if (currentChar === BeatTextFormatter.OpenParen) {
          openStack.push(index);
          index += BeatTextFormatter.One;
          continue;
        }
        if (currentChar === BeatTextFormatter.CloseParen) {
          const stackLength = openStack.length;
          if (
            index + BeatTextFormatter.One < length &&
            normalized[index + BeatTextFormatter.One] === BeatTextFormatter.CloseParen &&
            stackLength >= BeatTextFormatter.Two &&
            openStack[stackLength - BeatTextFormatter.One] ===
              openStack[stackLength - BeatTextFormatter.Two] + BeatTextFormatter.One
          ) {
            if (
              index + BeatTextFormatter.Two < length &&
              normalized[index + BeatTextFormatter.Two] === BeatTextFormatter.CloseParen &&
              stackLength >= BeatTextFormatter.Three &&
              openStack[stackLength - BeatTextFormatter.Two] ===
                openStack[stackLength - BeatTextFormatter.Three] + BeatTextFormatter.One
            ) {
              openStack.pop();
              index += BeatTextFormatter.One;
              continue;
            }
            openStack.pop();
            const spanStart = openStack.pop();
            const spanEnd = index + BeatTextFormatter.DelimiterLength;
            const innerText = normalized.slice(spanStart + BeatTextFormatter.DelimiterLength, index);
            if (innerText.trim().length > BeatTextFormatter.Zero) {
              while (
                ranges.length > BeatTextFormatter.Zero &&
                ranges[ranges.length - BeatTextFormatter.One].start > spanStart
              ) {
                ranges.pop();
              }
              ranges.push({
                start: spanStart,
                end: spanEnd,
                text: innerText,
                isMultiline: innerText.includes(BeatTextFormatter.LineBreak),
              });
            }
            index = spanEnd;
            continue;
          }
          if (
            stackLength > BeatTextFormatter.Zero &&
            !(
              stackLength >= BeatTextFormatter.Two &&
              openStack[stackLength - BeatTextFormatter.One] ===
                openStack[stackLength - BeatTextFormatter.Two] + BeatTextFormatter.One
            )
          ) {
            openStack.pop();
          }
          index += BeatTextFormatter.One;
          continue;
        }
        index += BeatTextFormatter.One;
      }
    }

    const segments = [];
    let pendingPlain = BeatTextFormatter.Empty;

    /**
     * @returns {void}
     */
    const flushPlain = () => {
      if (pendingPlain.length > BeatTextFormatter.Zero) {
        segments.push(Object.freeze({ kind: BeatTextFormatter.Kind.Plain, text: pendingPlain }));
        pendingPlain = BeatTextFormatter.Empty;
      }
    };

    /**
     * @param {string} actionText
     * @returns {void}
     */
    const pushAction = (actionText) => {
      flushPlain();
      segments.push(Object.freeze({ kind: BeatTextFormatter.Kind.Action, text: actionText }));
    };

    /**
     * @param {string} thoughtText
     * @returns {void}
     */
    const pushThought = (thoughtText) => {
      flushPlain();
      segments.push(Object.freeze({ kind: BeatTextFormatter.Kind.Thought, text: thoughtText }));
    };

    let cursor = BeatTextFormatter.Zero;
    let rangeIndex = BeatTextFormatter.Zero;
    let multilineCursor = BeatTextFormatter.Zero;

    while (cursor <= length) {
      while (
        multilineCursor < ranges.length &&
        (multilineCursor < rangeIndex || !ranges[multilineCursor].isMultiline)
      ) {
        multilineCursor += BeatTextFormatter.One;
      }
      const nextMultilineRange = multilineCursor < ranges.length ? ranges[multilineCursor] : null;
      const nextNewline = normalized.indexOf(BeatTextFormatter.LineBreak, cursor);
      const endsWithNewline =
        nextNewline !== BeatTextFormatter.NotFound &&
        (nextMultilineRange === null || nextNewline < nextMultilineRange.start);
      const scopeEnd = endsWithNewline
        ? nextNewline
        : nextMultilineRange !== null
          ? nextMultilineRange.start
          : length;

      const lineThoughts = [];
      while (rangeIndex < ranges.length && ranges[rangeIndex].end <= scopeEnd) {
        lineThoughts.push(ranges[rangeIndex]);
        rangeIndex += BeatTextFormatter.One;
      }

      if (scopeEnd > cursor) {
        const positions = [];
        let markerSubStart = cursor;
        for (const thought of lineThoughts) {
          let found = normalized.indexOf(BeatTextFormatter.Marker, markerSubStart);
          while (found !== BeatTextFormatter.NotFound && found < thought.start) {
            positions.push(found);
            found = normalized.indexOf(BeatTextFormatter.Marker, found + BeatTextFormatter.One);
          }
          markerSubStart = thought.end;
        }
        let found = normalized.indexOf(BeatTextFormatter.Marker, markerSubStart);
        while (found !== BeatTextFormatter.NotFound && found < scopeEnd) {
          positions.push(found);
          found = normalized.indexOf(BeatTextFormatter.Marker, found + BeatTextFormatter.One);
        }

        let thoughtCursor = BeatTextFormatter.Zero;

        /**
         * @param {number} sliceStart
         * @param {number} sliceEnd
         * @param {string} targetKind
         * @returns {void}
         */
        const emitSlice = (sliceStart, sliceEnd, targetKind) => {
          if (sliceStart >= sliceEnd) {
            return;
          }
          while (
            thoughtCursor < lineThoughts.length &&
            lineThoughts[thoughtCursor].end <= sliceStart
          ) {
            thoughtCursor += BeatTextFormatter.One;
          }
          let segmentCursor = sliceStart;
          while (
            thoughtCursor < lineThoughts.length &&
            lineThoughts[thoughtCursor].start < sliceEnd
          ) {
            const thought = lineThoughts[thoughtCursor];
            if (thought.start > segmentCursor) {
              const piece = normalized.slice(segmentCursor, thought.start);
              if (targetKind === BeatTextFormatter.Kind.Action) {
                pushAction(piece);
              } else {
                pendingPlain += piece;
              }
            }
            pushThought(thought.text);
            segmentCursor = thought.end;
            thoughtCursor += BeatTextFormatter.One;
          }
          if (segmentCursor < sliceEnd) {
            const piece = normalized.slice(segmentCursor, sliceEnd);
            if (targetKind === BeatTextFormatter.Kind.Action) {
              pushAction(piece);
            } else {
              pendingPlain += piece;
            }
          }
        };

        if (positions.length < BeatTextFormatter.PairSize) {
          emitSlice(cursor, scopeEnd, BeatTextFormatter.Kind.Plain);
        } else {
          let isNestedActionLine = false;
          if (
            positions.length % BeatTextFormatter.PairSize === BeatTextFormatter.One &&
            positions.length >= BeatTextFormatter.MinimumActionLineMarkers &&
            positions[BeatTextFormatter.Zero] === cursor &&
            positions[positions.length - BeatTextFormatter.One] === scopeEnd - BeatTextFormatter.One
          ) {
            let hasQuoteOutsideThoughts = false;
            let quoteSubStart = cursor;
            for (const thought of lineThoughts) {
              if (normalized.slice(quoteSubStart, thought.start).includes(BeatTextFormatter.Quote)) {
                hasQuoteOutsideThoughts = true;
                break;
              }
              quoteSubStart = thought.end;
            }
            if (
              !hasQuoteOutsideThoughts &&
              normalized.slice(quoteSubStart, scopeEnd).includes(BeatTextFormatter.Quote)
            ) {
              hasQuoteOutsideThoughts = true;
            }
            isNestedActionLine = !hasQuoteOutsideThoughts;
          }

          if (isNestedActionLine) {
            let pendingAction = BeatTextFormatter.Empty;
            let emittedNestedThought = false;
            let actionSubStart = cursor;
            for (const thought of lineThoughts) {
              pendingAction += normalized
                .slice(actionSubStart, thought.start)
                .replaceAll(BeatTextFormatter.Marker, BeatTextFormatter.Empty);
              if (pendingAction.length > BeatTextFormatter.Zero) {
                pushAction(pendingAction);
                pendingAction = BeatTextFormatter.Empty;
              }
              pushThought(thought.text);
              emittedNestedThought = true;
              actionSubStart = thought.end;
            }
            pendingAction += normalized
              .slice(actionSubStart, scopeEnd)
              .replaceAll(BeatTextFormatter.Marker, BeatTextFormatter.Empty);
            if (pendingAction.length > BeatTextFormatter.Zero) {
              pushAction(pendingAction);
            } else if (!emittedNestedThought) {
              pendingPlain += normalized.slice(cursor, scopeEnd);
            }
          } else {
            let sliceCursor = cursor;
            for (
              let pairStart = BeatTextFormatter.Zero;
              pairStart + BeatTextFormatter.One < positions.length;
              pairStart += BeatTextFormatter.PairSize
            ) {
              const open = positions[pairStart];
              const close = positions[pairStart + BeatTextFormatter.One];
              emitSlice(sliceCursor, open, BeatTextFormatter.Kind.Plain);
              if (close > open + BeatTextFormatter.One) {
                emitSlice(open + BeatTextFormatter.One, close, BeatTextFormatter.Kind.Action);
              } else {
                pendingPlain += BeatTextFormatter.PairedMarkers;
              }
              sliceCursor = close + BeatTextFormatter.One;
            }
            emitSlice(sliceCursor, scopeEnd, BeatTextFormatter.Kind.Plain);
          }
        }
      }

      if (endsWithNewline) {
        pendingPlain += BeatTextFormatter.LineBreak;
        cursor = nextNewline + BeatTextFormatter.One;
      } else if (nextMultilineRange !== null) {
        pushThought(nextMultilineRange.text);
        rangeIndex = multilineCursor + BeatTextFormatter.One;
        cursor = nextMultilineRange.end;
      } else {
        break;
      }
    }

    flushPlain();
    return Object.freeze(segments);
  },

  /**
   * @param {HTMLElement} container
   * @param {string} text
   * @param {Document} documentRef
   * @param {{formatThoughts?: boolean}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  renderInto(container, text, documentRef, options = {}) {
    const segments = BeatTextFormatter.tokenize(text, options);
    container.textContent = BeatTextFormatter.Empty;
    for (const segment of segments) {
      if (segment.kind === BeatTextFormatter.Kind.Action) {
        const span = documentRef.createElement(BeatTextFormatter.SpanTag);
        span.className = BeatTextFormatter.ActionClass;
        span.textContent = segment.text;
        container.append(span);
      } else if (segment.kind === BeatTextFormatter.Kind.Thought) {
        const span = documentRef.createElement(BeatTextFormatter.SpanTag);
        span.className = BeatTextFormatter.ThoughtClass;
        span.setAttribute(BeatTextFormatter.TitleAttr, BeatTextFormatter.ThoughtTitle);
        span.textContent = segment.text;
        container.append(span);
      } else {
        container.append(documentRef.createTextNode(segment.text));
      }
    }
  },

  /**
   * @param {string} text
   * @returns {ReadonlyArray<Readonly<{kind: string, text: string}>>}
   * @throws {TypeError}
   */
  tokenizeRich(text) {
    if (typeof text !== BeatTextFormatter.TypeString) {
      throw new TypeError(BeatTextFormatter.RichTextTypeError);
    }
    if (text === BeatTextFormatter.Empty) {
      return Object.freeze([]);
    }

    const normalized = text.replace(BeatTextFormatter.CrlfPattern, BeatTextFormatter.LineBreak);
    const lines = normalized.split(BeatTextFormatter.LineBreak);
    const segments = [];
    let pendingPlain = BeatTextFormatter.Empty;

    /**
     * @returns {void}
     */
    const flushPlain = () => {
      if (pendingPlain.length > BeatTextFormatter.Zero) {
        segments.push(Object.freeze({ kind: BeatTextFormatter.RichKind.Plain, text: pendingPlain }));
        pendingPlain = BeatTextFormatter.Empty;
      }
    };

    for (let lineIndex = BeatTextFormatter.Zero; lineIndex < lines.length; lineIndex += BeatTextFormatter.One) {
      if (lineIndex > BeatTextFormatter.Zero) {
        pendingPlain += BeatTextFormatter.LineBreak;
      }
      const line = lines[lineIndex];
      const lineLength = line.length;
      let cursor = BeatTextFormatter.Zero;

      while (cursor < lineLength) {
        if (line[cursor] !== BeatTextFormatter.Marker) {
          const nextStar = line.indexOf(BeatTextFormatter.Marker, cursor);
          if (nextStar === BeatTextFormatter.NotFound) {
            pendingPlain += line.slice(cursor);
            break;
          }
          pendingPlain += line.slice(cursor, nextStar);
          cursor = nextStar;
          continue;
        }

        if (
          cursor + BeatTextFormatter.One < lineLength &&
          line[cursor + BeatTextFormatter.One] === BeatTextFormatter.Marker
        ) {
          const bodyStart = cursor + BeatTextFormatter.DelimiterLength;
          const closeBold = line.indexOf(BeatTextFormatter.PairedMarkers, bodyStart);
          if (closeBold !== BeatTextFormatter.NotFound && closeBold > bodyStart) {
            flushPlain();
            segments.push(
              Object.freeze({
                kind: BeatTextFormatter.RichKind.Bold,
                text: line.slice(bodyStart, closeBold),
              }),
            );
            cursor = closeBold + BeatTextFormatter.DelimiterLength;
          } else {
            pendingPlain += BeatTextFormatter.PairedMarkers;
            cursor = bodyStart;
          }
          continue;
        }

        const italicBodyStart = cursor + BeatTextFormatter.One;
        const closeItalic = line.indexOf(BeatTextFormatter.Marker, italicBodyStart);
        if (
          closeItalic !== BeatTextFormatter.NotFound &&
          closeItalic > italicBodyStart &&
          (closeItalic + BeatTextFormatter.One >= lineLength ||
            line[closeItalic + BeatTextFormatter.One] !== BeatTextFormatter.Marker)
        ) {
          flushPlain();
          segments.push(
            Object.freeze({
              kind: BeatTextFormatter.RichKind.Italic,
              text: line.slice(italicBodyStart, closeItalic),
            }),
          );
          cursor = closeItalic + BeatTextFormatter.One;
        } else {
          pendingPlain += BeatTextFormatter.Marker;
          cursor = italicBodyStart;
        }
      }
    }

    flushPlain();
    return Object.freeze(segments);
  },

  /**
   * @param {HTMLElement} container
   * @param {string} text
   * @param {Document} documentRef
   * @returns {void}
   * @throws {TypeError}
   */
  renderRichInto(container, text, documentRef) {
    const segments = BeatTextFormatter.tokenizeRich(text);
    container.textContent = BeatTextFormatter.Empty;
    for (const segment of segments) {
      if (segment.kind === BeatTextFormatter.RichKind.Bold) {
        const strong = documentRef.createElement(BeatTextFormatter.StrongTag);
        strong.textContent = segment.text;
        container.append(strong);
      } else if (segment.kind === BeatTextFormatter.RichKind.Italic) {
        const span = documentRef.createElement(BeatTextFormatter.SpanTag);
        span.className = BeatTextFormatter.ActionClass;
        span.textContent = segment.text;
        container.append(span);
      } else {
        container.append(documentRef.createTextNode(segment.text));
      }
    }
  },
});
