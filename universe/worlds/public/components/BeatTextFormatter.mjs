export const BeatTextFormatter = Object.freeze({
  ActionClass: 'beat-action',
  Kind: Object.freeze({ Plain: 'plain', Action: 'action' }),
  Marker: '*',
  PairedMarkers: '**',
  Quote: '"',
  LineBreak: '\n',
  LineSplitPattern: /\r?\n/,
  SpanTag: 'span',
  Empty: '',
  MinimumActionLineMarkers: 3,
  PairSize: 2,

  /**
   * @param {string} text
   * @returns {ReadonlyArray<Readonly<{kind: string, text: string}>>}
   * @throws {TypeError}
   */
  tokenize(text) {
    if (typeof text !== 'string') {
      throw new TypeError('BeatTextFormatter.tokenize expects a string.');
    }
    if (text === BeatTextFormatter.Empty) {
      return Object.freeze([]);
    }

    const segments = [];
    let pendingPlain = BeatTextFormatter.Empty;

    /**
     * @returns {void}
     */
    const flushPlain = () => {
      if (pendingPlain.length > 0) {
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

    const lines = text.split(BeatTextFormatter.LineSplitPattern);
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      const line = lines[lineIndex];
      if (lineIndex > 0) {
        pendingPlain += BeatTextFormatter.LineBreak;
      }

      const positions = [];
      let found = line.indexOf(BeatTextFormatter.Marker);
      while (found !== -1) {
        positions.push(found);
        found = line.indexOf(BeatTextFormatter.Marker, found + 1);
      }

      if (positions.length < BeatTextFormatter.PairSize) {
        pendingPlain += line;
        continue;
      }

      const isNestedActionLine = positions.length % BeatTextFormatter.PairSize === 1
        && positions.length >= BeatTextFormatter.MinimumActionLineMarkers
        && line.startsWith(BeatTextFormatter.Marker)
        && line.endsWith(BeatTextFormatter.Marker)
        && !line.includes(BeatTextFormatter.Quote);
      if (isNestedActionLine) {
        const stripped = line.replaceAll(BeatTextFormatter.Marker, BeatTextFormatter.Empty);
        if (stripped.length > 0) {
          pushAction(stripped);
        } else {
          pendingPlain += line;
        }
        continue;
      }

      let cursor = 0;
      for (let pairStart = 0; pairStart + 1 < positions.length; pairStart += BeatTextFormatter.PairSize) {
        const open = positions[pairStart];
        const close = positions[pairStart + 1];
        pendingPlain += line.slice(cursor, open);
        if (close > open + 1) {
          pushAction(line.slice(open + 1, close));
        } else {
          pendingPlain += BeatTextFormatter.PairedMarkers;
        }
        cursor = close + 1;
      }
      pendingPlain += line.slice(cursor);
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
  renderInto(container, text, documentRef) {
    const segments = BeatTextFormatter.tokenize(text);
    container.textContent = BeatTextFormatter.Empty;
    for (const segment of segments) {
      if (segment.kind === BeatTextFormatter.Kind.Action) {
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
