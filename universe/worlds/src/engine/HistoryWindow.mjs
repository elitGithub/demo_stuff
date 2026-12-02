import { PlayerMessageReader } from './PlayerMessageReader.mjs';
import { WitnessFilter } from './WitnessFilter.mjs';

export const HistoryWindow = Object.freeze({
  AwayBeatMode: Object.freeze({
    Raw: 'raw',
    Omit: 'omit',
    Label: 'label',
  }),

  Settings: Object.freeze({
    LineSeparator: '\n',
    SpeakerSeparator: ': ',
    EmptyText: '',
    SceneHeaderOpen: '[Scene #',
    SceneHeaderDetailSeparator: ': ',
    SceneHeaderPartSeparator: ' | ',
    SceneHeaderClose: ']',
    DayPrefix: 'Day ',
    TimePartSeparator: ', ',
  }),

  /**
   * @param {{turns: ReadonlyArray<object>, characterId?: string | null, maxTurns: number, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number, includeSceneHeaders?: boolean, awayBeatMode?: string}} [options]
   * @returns {Readonly<{text: string, tokens: number, turnCount: number}>}
   * @throws {TypeError | RangeError | Error}
   */
  build(options = {}) {
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError('HistoryWindow options must be a plain object.');
    }

    const {
      turns,
      characterId = null,
      maxTurns,
      budget,
      usedTokens = 0,
      includeSceneHeaders = false,
      awayBeatMode = HistoryWindow.AwayBeatMode.Raw,
    } = options;

    if (!Array.isArray(turns)) {
      throw new TypeError('turns must be an array.');
    }
    let trimmedCharacterId = null;
    if (characterId !== null) {
      if (typeof characterId !== 'string') {
        throw new TypeError('characterId must be null or a non-empty string.');
      }
      trimmedCharacterId = characterId.trim();
      if (trimmedCharacterId.length === 0) {
        throw new RangeError('characterId must be null or a non-empty string.');
      }
    }
    if (typeof maxTurns !== 'number') {
      throw new TypeError('maxTurns must be a positive integer.');
    }
    if (!Number.isInteger(maxTurns) || maxTurns <= 0) {
      throw new RangeError(`maxTurns must be a positive integer: ${String(maxTurns)}`);
    }
    if (
      budget === null ||
      typeof budget !== 'object' ||
      Array.isArray(budget) ||
      typeof budget.estimate !== 'function' ||
      typeof budget.fits !== 'function'
    ) {
      throw new TypeError('budget must provide estimate(), fits(), and limitTokens.');
    }
    if (budget.limitTokens !== null) {
      if (typeof budget.limitTokens !== 'number') {
        throw new TypeError('budget.limitTokens must be null or a non-negative integer.');
      }
      if (!Number.isInteger(budget.limitTokens) || budget.limitTokens < 0) {
        throw new RangeError('budget.limitTokens must be null or a non-negative integer.');
      }
    }
    if (typeof usedTokens !== 'number') {
      throw new TypeError('usedTokens must be a finite non-negative number.');
    }
    if (!Number.isFinite(usedTokens) || usedTokens < 0) {
      throw new RangeError('usedTokens must be a finite non-negative number.');
    }
    if (typeof includeSceneHeaders !== 'boolean') {
      throw new TypeError('includeSceneHeaders must be a boolean.');
    }
    if (typeof awayBeatMode !== 'string') {
      throw new TypeError('awayBeatMode must be a string.');
    }
    if (!Object.values(HistoryWindow.AwayBeatMode).includes(awayBeatMode)) {
      throw new RangeError(`Unknown HistoryWindow.AwayBeatMode: ${awayBeatMode}`);
    }

    let candidateTurns;
    if (trimmedCharacterId !== null) {
      candidateTurns = WitnessFilter.selectWitnessedBeats({
        turns,
        characterId: trimmedCharacterId,
        maxTurns,
      });
    } else {
      const sortedTurns = [...turns];
      for (const turn of sortedTurns) {
        if (turn === null || typeof turn !== 'object' || Array.isArray(turn)) {
          throw new TypeError('Each turn must be an object.');
        }
        if (!Number.isInteger(turn.seq)) {
          throw new RangeError('Each turn must have an integer seq.');
        }
      }
      sortedTurns.sort((leftTurn, rightTurn) => leftTurn.seq - rightTurn.seq);

      const nonEmptyTurns = [];
      for (const turn of sortedTurns) {
        const rawBeats = Array.isArray(turn.beats) ? turn.beats : [];
        const sortedValidBeats = rawBeats
          .filter((beat) => {
            return (
              beat !== null &&
              typeof beat === 'object' &&
              !Array.isArray(beat) &&
              typeof beat.speakerName === 'string' &&
              typeof beat.text === 'string'
            );
          })
          .sort((leftBeat, rightBeat) => (leftBeat.seq ?? 0) - (rightBeat.seq ?? 0));
        const filteredBeats = awayBeatMode === HistoryWindow.AwayBeatMode.Omit
          ? sortedValidBeats.filter((beat) => !PlayerMessageReader.isAwayStoredBeat(turn, beat))
          : sortedValidBeats;
        const cleanBeats = filteredBeats.map((beat) => {
          const isAway = awayBeatMode === HistoryWindow.AwayBeatMode.Label &&
            PlayerMessageReader.isAwayStoredBeat(turn, beat);
          return {
            speakerName: isAway
              ? `${beat.speakerName}${PlayerMessageReader.Settings.AwayDirectorSuffix}`
              : beat.speakerName,
            text: beat.text,
          };
        });
        if (cleanBeats.length > 0) {
          const hasSceneStateAfter =
            turn.sceneStateAfter !== undefined &&
            turn.sceneStateAfter !== null &&
            typeof turn.sceneStateAfter === 'object' &&
            !Array.isArray(turn.sceneStateAfter);
          nonEmptyTurns.push({
            sceneNumber: Number.isInteger(turn.sceneNumber) ? turn.sceneNumber : null,
            sceneStateAfter: hasSceneStateAfter ? turn.sceneStateAfter : null,
            beats: cleanBeats,
          });
        }
      }
      candidateTurns = nonEmptyTurns.slice(-maxTurns);
    }

    const settings = HistoryWindow.Settings;
    const candidateItems = candidateTurns.map((turn) => ({
      sceneNumber: Number.isInteger(turn.sceneNumber) ? turn.sceneNumber : null,
      sceneStateAfter:
        turn.sceneStateAfter !== undefined &&
        turn.sceneStateAfter !== null &&
        typeof turn.sceneStateAfter === 'object' &&
        !Array.isArray(turn.sceneStateAfter)
          ? turn.sceneStateAfter
          : null,
      text: turn.beats
        .map((beat) => `${beat.speakerName}${settings.SpeakerSeparator}${beat.text}`)
        .join(settings.LineSeparator),
    }));

    const selectedReversed = [];
    let acceptedText = settings.EmptyText;
    for (let turnIndex = candidateItems.length - 1; turnIndex >= 0; turnIndex -= 1) {
      const candidateOrdered = [...selectedReversed, candidateItems[turnIndex]].reverse();
      let candidateRendered;
      if (includeSceneHeaders) {
        const renderedBlocks = [];
        let lastSceneNumber = null;
        for (const item of candidateOrdered) {
          if (Number.isInteger(item.sceneNumber) && item.sceneNumber !== lastSceneNumber) {
            const detailParts = [];
            if (item.sceneStateAfter !== null) {
              const rawLocation = typeof item.sceneStateAfter.location === 'string'
                ? item.sceneStateAfter.location.trim()
                : settings.EmptyText;
              if (rawLocation.length > 0) {
                detailParts.push(rawLocation);
              }
              const timeParts = [];
              if (Number.isInteger(item.sceneStateAfter.day)) {
                timeParts.push(`${settings.DayPrefix}${item.sceneStateAfter.day}`);
              }
              const rawTimeLabel = typeof item.sceneStateAfter.timeLabel === 'string'
                ? item.sceneStateAfter.timeLabel.trim()
                : settings.EmptyText;
              if (rawTimeLabel.length > 0) {
                timeParts.push(rawTimeLabel);
              }
              if (timeParts.length > 0) {
                detailParts.push(timeParts.join(settings.TimePartSeparator));
              }
            }
            const headerLine = detailParts.length > 0
              ? `${settings.SceneHeaderOpen}${item.sceneNumber}${settings.SceneHeaderDetailSeparator}${detailParts.join(settings.SceneHeaderPartSeparator)}${settings.SceneHeaderClose}`
              : `${settings.SceneHeaderOpen}${item.sceneNumber}${settings.SceneHeaderClose}`;
            renderedBlocks.push(headerLine);
            lastSceneNumber = item.sceneNumber;
          }
          renderedBlocks.push(item.text);
        }
        candidateRendered = renderedBlocks.join(settings.LineSeparator);
      } else {
        candidateRendered = candidateOrdered
          .map((item) => item.text)
          .join(settings.LineSeparator);
      }

      if (!budget.fits(usedTokens, candidateRendered)) {
        break;
      }
      selectedReversed.push(candidateItems[turnIndex]);
      acceptedText = candidateRendered;
    }

    const text = selectedReversed.length === 0 ? settings.EmptyText : acceptedText;
    return Object.freeze({
      text,
      tokens: budget.estimate(text),
      turnCount: selectedReversed.length,
    });
  },
});
