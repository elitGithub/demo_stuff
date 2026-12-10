import { SpeakerType } from '../store/enums/SpeakerType.mjs';

export class NarratorBeatSplitter {
  static Settings = Object.freeze({
    SlugStripPattern: /[^a-z0-9]+/g,
    SlugTrimPattern: /^-+|-+$/g,
    SlugHyphen: '-',
    MaxLabelLength: 80,
    DefaultBaseBeatIndex: 0,
    IndexStep: 1,
    NotEmittedIndex: -1,
    NarratorName: SpeakerType.label(SpeakerType.Narrator),
    NarratorLower: SpeakerType.label(SpeakerType.Narrator).toLowerCase(),
    NarratorSlug: 'narrator',
    FallbackWalkOnSlug: 'walk-on',
    LineSeparator: '\n',
    CarriageReturn: '\r',
    Space: ' ',
    Tab: '\t',
    AtSign: '@',
    Colon: ':',
    EmptyText: '',
    EmptyDeltas: Object.freeze([]),
    EmptyBlockedSpeakers: Object.freeze([]),
    OptionsError: 'NarratorBeatSplitter options must be a plain object.',
    BaseIndexError: 'baseBeatIndex must be a non-negative integer.',
    BlockedSpeakersTypeError: 'blockedSpeakers must be an array of strings.',
    ChunkTypeError: 'chunk must be a string.',
    FinishedError: 'NarratorBeatSplitter has already finished.',
    LineState: Object.freeze({
      LeadingSpace: 'leading_space',
      Label: 'label',
      Body: 'body',
      PostDirectiveSpace: 'post_directive_space',
    }),
  });

  #baseBeatIndex;
  #currentBeatIndex;
  #maxEmittedBeatIndex = NarratorBeatSplitter.Settings.NotEmittedIndex;
  #currentSpeaker = {
    speakerType: SpeakerType.Narrator,
    slug: NarratorBeatSplitter.Settings.NarratorSlug,
    speakerName: NarratorBeatSplitter.Settings.NarratorName,
  };
  #lineState = NarratorBeatSplitter.Settings.LineState.LeadingSpace;
  #leadingSpaces = NarratorBeatSplitter.Settings.EmptyText;
  #labelBuffer = NarratorBeatSplitter.Settings.EmptyText;
  #pendingNewlines = NarratorBeatSplitter.Settings.EmptyText;
  #pendingCarriageReturn = false;
  #activeBeatText = NarratorBeatSplitter.Settings.EmptyText;
  #hasContent = false;
  #suppressed = false;
  #blockedSpeakers = new Set();
  #completedBeats = [];
  #finished = false;
  #finishedBeats = NarratorBeatSplitter.Settings.EmptyDeltas;
  #finishedNextBeatIndex = NarratorBeatSplitter.Settings.DefaultBaseBeatIndex;

  /**
   * @param {{baseBeatIndex?: number, blockedSpeakers?: ReadonlyArray<string>}} [options]
   * @throws {TypeError | RangeError}
   */
  constructor(options = {}) {
    const settings = NarratorBeatSplitter.Settings;
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError(settings.OptionsError);
    }

    const {
      baseBeatIndex = settings.DefaultBaseBeatIndex,
      blockedSpeakers = settings.EmptyBlockedSpeakers,
    } = options;
    if (typeof baseBeatIndex !== 'number') {
      throw new TypeError(settings.BaseIndexError);
    }
    if (!Number.isInteger(baseBeatIndex) || baseBeatIndex < settings.DefaultBaseBeatIndex) {
      throw new RangeError(settings.BaseIndexError);
    }
    if (!Array.isArray(blockedSpeakers)) {
      throw new TypeError(settings.BlockedSpeakersTypeError);
    }
    for (const speakerName of blockedSpeakers) {
      if (typeof speakerName !== 'string') {
        throw new TypeError(settings.BlockedSpeakersTypeError);
      }
      const normalizedSpeaker = speakerName.trim().toLowerCase();
      if (normalizedSpeaker.length > 0) {
        this.#blockedSpeakers.add(normalizedSpeaker);
      }
    }

    this.#baseBeatIndex = baseBeatIndex;
    this.#currentBeatIndex = baseBeatIndex;
    this.#finishedNextBeatIndex = baseBeatIndex;
  }

  /**
   * @param {string} text
   * @param {Array<{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}>} packets
   * @returns {void}
   */
  #appendBodyText(text, packets) {
    if (this.#suppressed || text.length === 0) {
      return;
    }
    const settings = NarratorBeatSplitter.Settings;
    this.#activeBeatText += text;
    if (this.#currentBeatIndex > this.#maxEmittedBeatIndex) {
      this.#maxEmittedBeatIndex = this.#currentBeatIndex;
    }
    const lastPacket = packets.length > 0 ? packets[packets.length - settings.IndexStep] : null;
    if (lastPacket !== null && lastPacket.beatIndex === this.#currentBeatIndex) {
      lastPacket.delta += text;
      return;
    }
    packets.push({
      beatIndex: this.#currentBeatIndex,
      speakerType: this.#currentSpeaker.speakerType,
      slug: this.#currentSpeaker.slug,
      speakerName: this.#currentSpeaker.speakerName,
      delta: text,
    });
  }

  /**
   * @param {Array<{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}>} packets
   * @returns {readonly Readonly<{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}>[]}
   */
  #freezePackets(packets) {
    const settings = NarratorBeatSplitter.Settings;
    if (packets.length === 0) {
      return settings.EmptyDeltas;
    }
    return Object.freeze(packets.map((packet) => Object.freeze(packet)));
  }

  /**
   * @returns {void}
   */
  #finalizeActiveBeat() {
    const settings = NarratorBeatSplitter.Settings;
    if (this.#suppressed || !this.#hasContent) {
      return;
    }
    const trimmedBeatText = this.#activeBeatText.trim();
    if (trimmedBeatText.length > 0) {
      this.#completedBeats.push(
        Object.freeze({
          beatIndex: this.#currentBeatIndex,
          speakerType: this.#currentSpeaker.speakerType,
          slug: this.#currentSpeaker.slug,
          speakerName: this.#currentSpeaker.speakerName,
          text: trimmedBeatText,
        }),
      );
    }
    this.#activeBeatText = settings.EmptyText;
    this.#hasContent = false;
  }

  /**
   * @param {Array<{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}>} packets
   * @returns {void}
   */
  #flushBufferedLabel(packets) {
    const settings = NarratorBeatSplitter.Settings;
    if (this.#suppressed) {
      this.#leadingSpaces = settings.EmptyText;
      this.#labelBuffer = settings.EmptyText;
      this.#pendingNewlines = settings.EmptyText;
      return;
    }
    const prefix = this.#hasContent
      ? this.#pendingNewlines + this.#leadingSpaces
      : settings.EmptyText;
    const flushedText = prefix + settings.AtSign + this.#labelBuffer;
    this.#leadingSpaces = settings.EmptyText;
    this.#labelBuffer = settings.EmptyText;
    this.#pendingNewlines = settings.EmptyText;
    this.#hasContent = true;
    this.#appendBodyText(flushedText, packets);
  }

  /**
   * @param {Array<{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}>} packets
   * @returns {void}
   */
  #handleCarriageReturn(packets) {
    const settings = NarratorBeatSplitter.Settings;
    if (this.#lineState === settings.LineState.Label) {
      this.#flushBufferedLabel(packets);
      this.#appendBodyText(settings.CarriageReturn, packets);
      this.#lineState = settings.LineState.Body;
      return;
    }

    if (
      this.#lineState === settings.LineState.LeadingSpace ||
      this.#lineState === settings.LineState.PostDirectiveSpace
    ) {
      this.#lineState = settings.LineState.Body;
    }

    if (this.#suppressed || !this.#hasContent) {
      this.#leadingSpaces = settings.EmptyText;
      this.#pendingNewlines = settings.EmptyText;
      return;
    }

    const prefix = this.#pendingNewlines + this.#leadingSpaces;
    this.#leadingSpaces = settings.EmptyText;
    this.#pendingNewlines = settings.EmptyText;
    this.#appendBodyText(prefix + settings.CarriageReturn, packets);
  }

  /**
   * @param {string} char
   * @param {Array<{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}>} packets
   * @returns {void}
   */
  #processChar(char, packets) {
    const settings = NarratorBeatSplitter.Settings;
    switch (this.#lineState) {
      case settings.LineState.LeadingSpace: {
        if (char === settings.Space || char === settings.Tab) {
          this.#leadingSpaces += char;
          return;
        }
        if (char === settings.AtSign) {
          this.#lineState = settings.LineState.Label;
          this.#labelBuffer = settings.EmptyText;
          return;
        }
        if (char === settings.LineSeparator) {
          this.#leadingSpaces = settings.EmptyText;
          if (!this.#suppressed && this.#hasContent) {
            this.#pendingNewlines += settings.LineSeparator;
          }
          return;
        }
        if (this.#suppressed) {
          this.#leadingSpaces = settings.EmptyText;
          this.#pendingNewlines = settings.EmptyText;
          this.#lineState = settings.LineState.Body;
          return;
        }
        const prefix = this.#hasContent
          ? this.#pendingNewlines + this.#leadingSpaces
          : settings.EmptyText;
        this.#leadingSpaces = settings.EmptyText;
        this.#pendingNewlines = settings.EmptyText;
        this.#lineState = settings.LineState.Body;
        this.#hasContent = true;
        this.#appendBodyText(prefix + char, packets);
        return;
      }

      case settings.LineState.Label: {
        if (char === settings.Colon) {
          const trimmedLabel = this.#labelBuffer.trim();
          const loweredLabel = trimmedLabel.toLowerCase();
          const isNarratorDirective = trimmedLabel.length === 0 || loweredLabel === settings.NarratorLower;
          if (!isNarratorDirective && this.#blockedSpeakers.has(loweredLabel)) {
            this.#leadingSpaces = settings.EmptyText;
            this.#labelBuffer = settings.EmptyText;
            this.#pendingNewlines = settings.EmptyText;
            if (!this.#suppressed && this.#hasContent) {
              this.#finalizeActiveBeat();
              this.#currentBeatIndex += settings.IndexStep;
            }
            this.#suppressed = true;
            this.#hasContent = false;
            this.#activeBeatText = settings.EmptyText;
            this.#lineState = settings.LineState.PostDirectiveSpace;
            return;
          }

          let nextSpeaker;
          if (isNarratorDirective) {
            nextSpeaker = {
              speakerType: SpeakerType.Narrator,
              slug: settings.NarratorSlug,
              speakerName: settings.NarratorName,
            };
          } else {
            const rawSlug = loweredLabel
              .replace(settings.SlugStripPattern, settings.SlugHyphen)
              .replace(settings.SlugTrimPattern, settings.EmptyText);
            nextSpeaker = {
              speakerType: SpeakerType.Character,
              slug: rawSlug.length > 0 ? rawSlug : settings.FallbackWalkOnSlug,
              speakerName: trimmedLabel,
            };
          }

          this.#leadingSpaces = settings.EmptyText;
          this.#labelBuffer = settings.EmptyText;

          if (this.#suppressed) {
            this.#suppressed = false;
            this.#hasContent = false;
            this.#activeBeatText = settings.EmptyText;
            this.#pendingNewlines = settings.EmptyText;
            this.#currentSpeaker = nextSpeaker;
            this.#lineState = settings.LineState.PostDirectiveSpace;
            return;
          }

          const isSameSpeaker =
            nextSpeaker.speakerType === this.#currentSpeaker.speakerType &&
            nextSpeaker.speakerName.toLowerCase() === this.#currentSpeaker.speakerName.toLowerCase();

          if (isSameSpeaker) {
            if (this.#hasContent && this.#pendingNewlines.length === 0) {
              this.#pendingNewlines = settings.LineSeparator;
            }
          } else if (this.#hasContent) {
            this.#finalizeActiveBeat();
            this.#currentBeatIndex += settings.IndexStep;
            this.#pendingNewlines = settings.EmptyText;
            this.#currentSpeaker = nextSpeaker;
          } else {
            this.#pendingNewlines = settings.EmptyText;
            this.#currentSpeaker = nextSpeaker;
          }

          this.#lineState = settings.LineState.PostDirectiveSpace;
          return;
        }

        if (char === settings.LineSeparator) {
          this.#flushBufferedLabel(packets);
          this.#pendingNewlines = settings.LineSeparator;
          this.#lineState = settings.LineState.LeadingSpace;
          return;
        }

        this.#labelBuffer += char;
        if (this.#labelBuffer.length > settings.MaxLabelLength) {
          this.#flushBufferedLabel(packets);
          this.#lineState = settings.LineState.Body;
        }
        return;
      }

      case settings.LineState.PostDirectiveSpace: {
        if (char === settings.Space || char === settings.Tab) {
          return;
        }
        if (char === settings.LineSeparator) {
          this.#lineState = settings.LineState.LeadingSpace;
          return;
        }
        if (this.#suppressed) {
          this.#pendingNewlines = settings.EmptyText;
          this.#lineState = settings.LineState.Body;
          return;
        }
        const prefix = this.#hasContent ? this.#pendingNewlines : settings.EmptyText;
        this.#pendingNewlines = settings.EmptyText;
        this.#lineState = settings.LineState.Body;
        this.#hasContent = true;
        this.#appendBodyText(prefix + char, packets);
        return;
      }

      case settings.LineState.Body: {
        if (char === settings.LineSeparator) {
          this.#lineState = settings.LineState.LeadingSpace;
          if (!this.#suppressed && this.#hasContent) {
            this.#pendingNewlines += settings.LineSeparator;
          }
          return;
        }
        if (this.#suppressed) {
          return;
        }
        if (!this.#hasContent && (char === settings.Space || char === settings.Tab)) {
          return;
        }
        this.#hasContent = true;
        this.#appendBodyText(char, packets);
        return;
      }
    }
  }

  /**
   * @param {string} chunk
   * @returns {readonly Readonly<{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}>[]}
   * @throws {TypeError | Error}
   */
  push(chunk) {
    const settings = NarratorBeatSplitter.Settings;
    if (typeof chunk !== 'string') {
      throw new TypeError(settings.ChunkTypeError);
    }
    if (this.#finished) {
      throw new Error(settings.FinishedError);
    }
    if (chunk.length === 0) {
      return settings.EmptyDeltas;
    }

    const packets = [];
    let index = settings.DefaultBaseBeatIndex;

    if (this.#pendingCarriageReturn) {
      this.#pendingCarriageReturn = false;
      if (chunk[index] === settings.LineSeparator) {
        this.#processChar(settings.LineSeparator, packets);
        index += settings.IndexStep;
      } else {
        this.#handleCarriageReturn(packets);
      }
    }

    while (index < chunk.length) {
      const currentChar = chunk[index];
      if (currentChar === settings.CarriageReturn) {
        const nextIndex = index + settings.IndexStep;
        if (nextIndex < chunk.length) {
          if (chunk[nextIndex] === settings.LineSeparator) {
            this.#processChar(settings.LineSeparator, packets);
            index += settings.IndexStep + settings.IndexStep;
          } else {
            this.#handleCarriageReturn(packets);
            index = nextIndex;
          }
        } else {
          this.#pendingCarriageReturn = true;
          index = nextIndex;
        }
        continue;
      }
      this.#processChar(currentChar, packets);
      index += settings.IndexStep;
    }

    return this.#freezePackets(packets);
  }

  /**
   * @returns {Readonly<{deltas: readonly Readonly<{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}>[], beats: readonly Readonly<{beatIndex: number, speakerType: string, slug: string, speakerName: string, text: string}>[], nextBeatIndex: number}>}
   */
  finish() {
    const settings = NarratorBeatSplitter.Settings;
    if (this.#finished) {
      return Object.freeze({
        deltas: settings.EmptyDeltas,
        beats: this.#finishedBeats,
        nextBeatIndex: this.#finishedNextBeatIndex,
      });
    }

    this.#finished = true;
    const flushPackets = [];

    this.#pendingCarriageReturn = false;

    if (this.#lineState === settings.LineState.Label) {
      this.#flushBufferedLabel(flushPackets);
    }

    this.#leadingSpaces = settings.EmptyText;
    this.#pendingNewlines = settings.EmptyText;

    this.#finalizeActiveBeat();

    this.#finishedBeats = Object.freeze(this.#completedBeats);
    if (this.#finishedBeats.length > 0 || this.#maxEmittedBeatIndex >= settings.DefaultBaseBeatIndex) {
      const lastBeatIndex = this.#finishedBeats.length > 0
        ? this.#finishedBeats[this.#finishedBeats.length - settings.IndexStep].beatIndex
        : settings.NotEmittedIndex;
      this.#finishedNextBeatIndex = Math.max(this.#maxEmittedBeatIndex, lastBeatIndex) + settings.IndexStep;
    } else {
      this.#finishedNextBeatIndex = this.#baseBeatIndex;
    }

    return Object.freeze({
      deltas: this.#freezePackets(flushPackets),
      beats: this.#finishedBeats,
      nextBeatIndex: this.#finishedNextBeatIndex,
    });
  }

  /**
   * @param {string} text
   * @param {{baseBeatIndex?: number, blockedSpeakers?: ReadonlyArray<string>}} [options]
   * @returns {readonly Readonly<{beatIndex: number, speakerType: string, slug: string, speakerName: string, text: string}>[]}
   * @throws {TypeError | RangeError}
   */
  static parse(text, options = {}) {
    const splitter = new NarratorBeatSplitter(options);
    splitter.push(text);
    return splitter.finish().beats;
  }

  static {
    Object.freeze(this);
  }
}
