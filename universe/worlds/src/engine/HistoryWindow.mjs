import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { PlayerMessageReader } from './PlayerMessageReader.mjs';
import { RequestBudget } from './RequestBudget.mjs';
import { SpeakerLabel } from './SpeakerLabel.mjs';
import { TagReader } from './TagReader.mjs';
import { WitnessFilter } from './WitnessFilter.mjs';

export class HistoryWindow {
  static AwayBeatMode = Object.freeze({
    Raw: 'raw',
    Omit: 'omit',
    Label: 'label',
  });

  static Settings = Object.freeze({
    LineSeparator: '\n',
    SpeakerSeparator: SpeakerLabel.Settings.Separator,
    EmptyText: '',
    SceneHeaderOpen: '[Scene #',
    SceneHeaderDetailSeparator: ': ',
    SceneHeaderPartSeparator: ' | ',
    SceneHeaderClose: ']',
    DayPrefix: 'Day ',
    TimePartSeparator: ', ',
    ParagraphSeparator: '\n\n',
    NarrationTag: 'narration',
    OpeningLeadIn: '[Scene opens.]',
  });

  /**
   * @param {unknown} options
   * @returns {Readonly<{turns: Array<object>, maxTurns: number, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens: number, includeSceneHeaders: boolean, awayBeatMode: string}>}
   * @throws {TypeError | RangeError}
   */
  static #readOptions(options) {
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
      maxTurns,
      budget,
      usedTokens = 0,
      includeSceneHeaders = false,
      awayBeatMode = HistoryWindow.AwayBeatMode.Raw,
    } = options;

    if (!Array.isArray(turns)) {
      throw new TypeError('turns must be an array.');
    }
    if (typeof maxTurns !== 'number') {
      throw new TypeError('maxTurns must be a positive integer.');
    }
    if (!Number.isInteger(maxTurns) || maxTurns <= 0) {
      throw new RangeError(`maxTurns must be a positive integer: ${String(maxTurns)}`);
    }
    RequestBudget.validateUsage(budget, usedTokens);
    if (typeof includeSceneHeaders !== 'boolean') {
      throw new TypeError('includeSceneHeaders must be a boolean.');
    }
    if (typeof awayBeatMode !== 'string') {
      throw new TypeError('awayBeatMode must be a string.');
    }
    if (!Object.values(HistoryWindow.AwayBeatMode).includes(awayBeatMode)) {
      throw new RangeError(`Unknown HistoryWindow.AwayBeatMode: ${awayBeatMode}`);
    }

    return Object.freeze({ turns, maxTurns, budget, usedTokens, includeSceneHeaders, awayBeatMode });
  }

  /**
   * @param {unknown} value
   * @returns {object | null}
   */
  static #sceneStateOrNull(value) {
    if (value !== undefined && value !== null && typeof value === 'object' && !Array.isArray(value)) {
      return value;
    }
    return null;
  }

  /**
   * @param {Array<object>} turns
   * @param {string} awayBeatMode
   * @param {boolean} requireRole
   * @returns {Array<{role: string, sceneNumber: number | null, sceneStateAfter: object | null, beats: Array<{speakerType: string, speakerName: string, text: string}>}>}
   * @throws {TypeError | RangeError}
   */
  static #collectTurns(turns, awayBeatMode, requireRole) {
    const sortedTurns = [...turns];
    for (const turn of sortedTurns) {
      if (turn === null || typeof turn !== 'object' || Array.isArray(turn)) {
        throw new TypeError('Each turn must be an object.');
      }
      if (!Number.isInteger(turn.seq)) {
        throw new RangeError('Each turn must have an integer seq.');
      }
      if (requireRole) {
        if (typeof turn.role !== 'string') {
          throw new TypeError('Each turn must have a string role.');
        }
        TurnRole.label(turn.role);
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
          speakerType: beat.speakerType,
          speakerName: isAway
            ? `${beat.speakerName}${PlayerMessageReader.Settings.AwayDirectorSuffix}`
            : beat.speakerName,
          text: beat.text,
        };
      });
      if (cleanBeats.length > 0) {
        nonEmptyTurns.push({
          role: turn.role,
          sceneNumber: Number.isInteger(turn.sceneNumber) ? turn.sceneNumber : null,
          sceneStateAfter: HistoryWindow.#sceneStateOrNull(turn.sceneStateAfter),
          beats: cleanBeats,
        });
      }
    }
    return nonEmptyTurns;
  }

  /**
   * @param {number} sceneNumber
   * @param {object | null} sceneStateAfter
   * @returns {string}
   */
  static #formatSceneHeader(sceneNumber, sceneStateAfter) {
    const settings = HistoryWindow.Settings;
    const detailParts = [];
    if (sceneStateAfter !== null) {
      const rawLocation = typeof sceneStateAfter.location === 'string'
        ? sceneStateAfter.location.trim()
        : settings.EmptyText;
      if (rawLocation.length > 0) {
        detailParts.push(rawLocation);
      }
      const timeParts = [];
      if (Number.isInteger(sceneStateAfter.day)) {
        timeParts.push(`${settings.DayPrefix}${sceneStateAfter.day}`);
      }
      const rawTimeLabel = typeof sceneStateAfter.timeLabel === 'string'
        ? sceneStateAfter.timeLabel.trim()
        : settings.EmptyText;
      if (rawTimeLabel.length > 0) {
        timeParts.push(rawTimeLabel);
      }
      if (timeParts.length > 0) {
        detailParts.push(timeParts.join(settings.TimePartSeparator));
      }
    }
    return detailParts.length > 0
      ? `${settings.SceneHeaderOpen}${sceneNumber}${settings.SceneHeaderDetailSeparator}${detailParts.join(settings.SceneHeaderPartSeparator)}${settings.SceneHeaderClose}`
      : `${settings.SceneHeaderOpen}${sceneNumber}${settings.SceneHeaderClose}`;
  }

  /**
   * @param {{turns: ReadonlyArray<object>, characterId?: string | null, maxTurns: number, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number, includeSceneHeaders?: boolean, awayBeatMode?: string}} [options]
   * @returns {Readonly<{text: string, tokens: number, turnCount: number}>}
   * @throws {TypeError | RangeError | Error}
   */
  static build(options = {}) {
    const { turns, maxTurns, budget, usedTokens, includeSceneHeaders, awayBeatMode } =
      HistoryWindow.#readOptions(options);
    const { characterId = null } = options;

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

    let candidateTurns;
    if (trimmedCharacterId !== null) {
      candidateTurns = WitnessFilter.selectWitnessedBeats({
        turns,
        characterId: trimmedCharacterId,
        maxTurns,
      });
    } else {
      candidateTurns = HistoryWindow.#collectTurns(turns, awayBeatMode, false).slice(-maxTurns);
    }

    const settings = HistoryWindow.Settings;
    const candidateItems = candidateTurns.map((turn) => ({
      sceneNumber: Number.isInteger(turn.sceneNumber) ? turn.sceneNumber : null,
      sceneStateAfter: HistoryWindow.#sceneStateOrNull(turn.sceneStateAfter),
      text: turn.beats
        .map((beat) => SpeakerLabel.line(beat, turn.role, false))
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
            renderedBlocks.push(HistoryWindow.#formatSceneHeader(item.sceneNumber, item.sceneStateAfter));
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
  }

  /**
   * @param {string} body
   * @returns {string}
   */
  static #wrapNarration(body) {
    const settings = HistoryWindow.Settings;
    return `<${settings.NarrationTag}>${settings.LineSeparator}${body}${settings.LineSeparator}</${settings.NarrationTag}>`;
  }

  /**
   * @param {{turns: readonly object[], maxTurns: number, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number, includeSceneHeaders?: boolean, awayBeatMode?: string, wrapAssistantNarration?: boolean, onlyNarratorAssistant?: boolean, wrapAllAssistantBeats?: boolean}} [options]
   * @returns {Readonly<{messages: readonly Readonly<{role: string, content: string}>[], tokens: number, turnCount: number}>}
   * @throws {TypeError | RangeError}
   */
  static buildMessages(options = {}) {
    const { turns, maxTurns, budget, usedTokens, includeSceneHeaders, awayBeatMode } =
      HistoryWindow.#readOptions(options);
    const {
      wrapAssistantNarration = true,
      onlyNarratorAssistant = false,
      wrapAllAssistantBeats = false,
    } = options;
    if (typeof wrapAssistantNarration !== 'boolean') {
      throw new TypeError('wrapAssistantNarration must be a boolean.');
    }
    if (typeof onlyNarratorAssistant !== 'boolean') {
      throw new TypeError('onlyNarratorAssistant must be a boolean.');
    }
    if (typeof wrapAllAssistantBeats !== 'boolean') {
      throw new TypeError('wrapAllAssistantBeats must be a boolean.');
    }

    const settings = HistoryWindow.Settings;
    const renderedTurns = [];
    for (const turn of HistoryWindow.#collectTurns(turns, awayBeatMode, true)) {
      if (turn.role === TurnRole.User) {
        const renderedBeats = [];
        for (const beat of turn.beats) {
          if (beat.text.trim().length > 0) {
            renderedBeats.push(SpeakerLabel.line(beat, turn.role, false));
          }
        }
        if (renderedBeats.length > 0) {
          renderedTurns.push({
            items: [{ role: TurnRole.User, content: renderedBeats.join(settings.LineSeparator) }],
            sceneNumber: turn.sceneNumber,
            sceneStateAfter: turn.sceneStateAfter,
          });
        }
        continue;
      }

      const turnItems = [];
      const rawParts = [];
      for (const beat of turn.beats) {
        let isNarrationBeat = false;
        let beatText = settings.EmptyText;
        if (beat.speakerType === SpeakerType.Narrator) {
          const trimmedText = beat.text.trim();
          const narrationTags = TagReader.read(trimmedText, settings.NarrationTag);
          beatText = narrationTags.length === 1 &&
            TagReader.outside(trimmedText, [settings.NarrationTag]).length === 0
            ? narrationTags[0].body.trim()
            : trimmedText;
          isNarrationBeat = true;
        } else if (beat.text.trim().length > 0) {
          beatText = wrapAllAssistantBeats && !onlyNarratorAssistant
            ? beat.text.trim()
            : SpeakerLabel.line(beat, turn.role, false);
        }
        if (beatText.length === 0) {
          continue;
        }
        if (onlyNarratorAssistant) {
          if (isNarrationBeat) {
            turnItems.push({
              role: TurnRole.Assistant,
              content: wrapAssistantNarration ? HistoryWindow.#wrapNarration(beatText) : beatText,
            });
          } else {
            turnItems.push({ role: TurnRole.User, content: beatText });
          }
        } else if (wrapAllAssistantBeats && wrapAssistantNarration) {
          rawParts.push(beatText);
        } else {
          rawParts.push(
            isNarrationBeat && wrapAssistantNarration ? HistoryWindow.#wrapNarration(beatText) : beatText,
          );
        }
      }
      if (!onlyNarratorAssistant && rawParts.length > 0) {
        const joined = rawParts.join(settings.ParagraphSeparator);
        turnItems.push({
          role: TurnRole.Assistant,
          content: wrapAllAssistantBeats && wrapAssistantNarration
            ? HistoryWindow.#wrapNarration(joined)
            : joined,
        });
      }
      if (turnItems.length > 0) {
        renderedTurns.push({
          items: turnItems,
          sceneNumber: turn.sceneNumber,
          sceneStateAfter: turn.sceneStateAfter,
        });
      }
    }

    const candidateTurns = renderedTurns.slice(-maxTurns);
    let acceptedMessages = [];
    let acceptedTokens = 0;
    let acceptedTurnCount = 0;
    for (let startIndex = candidateTurns.length - 1; startIndex >= 0; startIndex -= 1) {
      let lastSceneNumber = null;
      let leadingHeader = settings.EmptyText;
      const mergedMessages = [];
      const sliceItems = candidateTurns.slice(startIndex);
      for (let sliceIndex = 0; sliceIndex < sliceItems.length; sliceIndex += 1) {
        const turnEntry = sliceItems[sliceIndex];
        for (let subIndex = 0; subIndex < turnEntry.items.length; subIndex += 1) {
          const subItem = turnEntry.items[subIndex];
          let content = subItem.content;
          if (subIndex === 0 && includeSceneHeaders && Number.isInteger(turnEntry.sceneNumber) && turnEntry.sceneNumber !== lastSceneNumber) {
            const headerLine = HistoryWindow.#formatSceneHeader(turnEntry.sceneNumber, turnEntry.sceneStateAfter);
            lastSceneNumber = turnEntry.sceneNumber;
            if (sliceIndex === 0 && subIndex === 0 && subItem.role === TurnRole.Assistant) {
              leadingHeader = headerLine;
            } else {
              content = headerLine + settings.LineSeparator + content;
            }
          }
          const lastMessage = mergedMessages[mergedMessages.length - 1];
          if (lastMessage !== undefined && lastMessage.role === subItem.role) {
            lastMessage.content += settings.ParagraphSeparator + content;
          } else {
            mergedMessages.push({ role: subItem.role, content });
          }
        }
      }
      if (mergedMessages[0].role === TurnRole.Assistant) {
        mergedMessages.unshift({
          role: TurnRole.User,
          content: leadingHeader.length > 0
            ? leadingHeader + settings.LineSeparator + settings.OpeningLeadIn
            : settings.OpeningLeadIn,
        });
      }
      const candidateMessages = mergedMessages.map((entry) => Object.freeze({ role: entry.role, content: entry.content }));
      const messagesTokens = candidateMessages.reduce((total, entry) => total + budget.estimate(entry.content), 0);
      const fitTokens = messagesTokens + (
        candidateMessages[candidateMessages.length - 1].role === TurnRole.User
          ? budget.estimate(settings.ParagraphSeparator)
          : 0
      );
      if (budget.limitTokens !== null && usedTokens + fitTokens > budget.limitTokens) {
        break;
      }
      acceptedMessages = candidateMessages;
      acceptedTokens = messagesTokens;
      acceptedTurnCount = candidateTurns.length - startIndex;
    }

    return Object.freeze({
      messages: Object.freeze(acceptedMessages),
      tokens: acceptedTokens,
      turnCount: acceptedTurnCount,
    });
  }

  static {
    Object.freeze(this);
  }
}
