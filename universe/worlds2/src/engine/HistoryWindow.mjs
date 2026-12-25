import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { NarratorBeatSplitter } from './NarratorBeatSplitter.mjs';
import { PlayerMessageReader } from './PlayerMessageReader.mjs';
import { PrivateThoughts } from './PrivateThoughts.mjs';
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
    FlashbackHeaderPrefix: 'Flashback (',
    FlashbackHeaderSuffix: ')',
    FlashbackDefaultEra: 'Past',
    StringType: 'string',
    ObjectType: 'object',
    TimePartSeparator: ', ',
    ParagraphSeparator: '\n\n',
    NarrationTag: 'narration',
    ThoughtsTag: 'thoughts',
    ReplyTag: 'reply',
    NextTag: 'next',
    NextNone: 'none',
    OpeningLeadIn: '[Scene opens.]',
    WalkOnPrefix: NarratorBeatSplitter.Settings.AtSign,
    DirectiveSeparator: `${NarratorBeatSplitter.Settings.Colon}${NarratorBeatSplitter.Settings.Space}`,
    NarratorReturnPrefix: `${NarratorBeatSplitter.Settings.AtSign}${NarratorBeatSplitter.Settings.Colon}${NarratorBeatSplitter.Settings.Space}`,
    Zero: 0,
    One: 1,
    NotFound: -1,
    MaxFullPacketOwnBeats: 3,
    BeatKeySeparator: ':',
    OptionsError: 'HistoryWindow options must be a plain object.',
    TurnsArrayError: 'turns must be an array.',
    MaxTurnsTypeError: 'maxTurns must be a positive integer.',
    MaxTurnsRangePrefix: 'maxTurns must be a positive integer: ',
    IncludeSceneHeadersError: 'includeSceneHeaders must be a boolean.',
    AwayBeatModeTypeError: 'awayBeatMode must be a string.',
    UnknownAwayBeatModePrefix: 'Unknown HistoryWindow.AwayBeatMode: ',
    CharacterIdError: 'characterId must be null or a non-empty string.',
    WrapAssistantNarrationError: 'wrapAssistantNarration must be a boolean.',
    OnlyNarratorAssistantError: 'onlyNarratorAssistant must be a boolean.',
    WrapAllAssistantBeatsError: 'wrapAllAssistantBeats must be a boolean.',
    CharacterModeConflictError: 'characterId cannot be combined with onlyNarratorAssistant or wrapAllAssistantBeats.',
    TurnObjectError: 'Each turn must be an object.',
    TurnSeqError: 'Each turn must have an integer seq.',
    TurnRoleError: 'Each turn must have a string role.',
  });

  /**
   * @param {unknown} options
   * @returns {Readonly<{turns: Array<object>, maxTurns: number, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens: number, includeSceneHeaders: boolean, awayBeatMode: string}>}
   * @throws {TypeError | RangeError}
   */
  static #readOptions(options) {
    const settings = HistoryWindow.Settings;
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError(settings.OptionsError);
    }

    const {
      turns,
      maxTurns,
      budget,
      usedTokens = settings.Zero,
      includeSceneHeaders = false,
      awayBeatMode = HistoryWindow.AwayBeatMode.Raw,
    } = options;

    if (!Array.isArray(turns)) {
      throw new TypeError(settings.TurnsArrayError);
    }
    if (typeof maxTurns !== 'number') {
      throw new TypeError(settings.MaxTurnsTypeError);
    }
    if (!Number.isInteger(maxTurns) || maxTurns <= settings.Zero) {
      throw new RangeError(`${settings.MaxTurnsRangePrefix}${String(maxTurns)}`);
    }
    RequestBudget.validateUsage(budget, usedTokens);
    if (typeof includeSceneHeaders !== 'boolean') {
      throw new TypeError(settings.IncludeSceneHeadersError);
    }
    if (typeof awayBeatMode !== 'string') {
      throw new TypeError(settings.AwayBeatModeTypeError);
    }
    if (!Object.values(HistoryWindow.AwayBeatMode).includes(awayBeatMode)) {
      throw new RangeError(`${settings.UnknownAwayBeatModePrefix}${awayBeatMode}`);
    }

    return Object.freeze({ turns, maxTurns, budget, usedTokens, includeSceneHeaders, awayBeatMode });
  }

  /**
   * @param {unknown} characterId
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  static #normalizeOptionalCharacterId(characterId) {
    const settings = HistoryWindow.Settings;
    if (characterId === null) {
      return null;
    }
    if (typeof characterId !== 'string') {
      throw new TypeError(settings.CharacterIdError);
    }
    const trimmedCharacterId = characterId.trim();
    if (trimmedCharacterId.length === settings.Zero) {
      throw new RangeError(settings.CharacterIdError);
    }
    return trimmedCharacterId;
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
   * @returns {Array<{role: string, sceneNumber: number | null, sceneStateAfter: object | null, flashbackId: string | null, beats: Array<{speakerType: string, characterId: string | null, speakerName: string, text: string}>}>}
   * @throws {TypeError | RangeError}
   */
  static #collectTurns(turns, awayBeatMode, requireRole) {
    const settings = HistoryWindow.Settings;
    const sortedTurns = [...turns];
    for (const turn of sortedTurns) {
      if (turn === null || typeof turn !== 'object' || Array.isArray(turn)) {
        throw new TypeError(settings.TurnObjectError);
      }
      if (!Number.isInteger(turn.seq)) {
        throw new RangeError(settings.TurnSeqError);
      }
      if (requireRole) {
        if (typeof turn.role !== 'string') {
          throw new TypeError(settings.TurnRoleError);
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
        .sort((leftBeat, rightBeat) => (leftBeat.seq ?? settings.Zero) - (rightBeat.seq ?? settings.Zero));
      const filteredBeats = awayBeatMode === HistoryWindow.AwayBeatMode.Omit
        ? sortedValidBeats.filter((beat) => !PlayerMessageReader.isAwayStoredBeat(turn, beat))
        : sortedValidBeats;
      const cleanBeats = filteredBeats.map((beat) => {
        const isAway = awayBeatMode === HistoryWindow.AwayBeatMode.Label &&
          PlayerMessageReader.isAwayStoredBeat(turn, beat);
        const rawCharacterId = typeof beat.characterId === 'string' ? beat.characterId.trim() : settings.EmptyText;
        return {
          speakerType: beat.speakerType,
          characterId: rawCharacterId.length > settings.Zero ? rawCharacterId : null,
          speakerName: isAway
            ? `${beat.speakerName}${PlayerMessageReader.Settings.AwayDirectorSuffix}`
            : beat.speakerName,
          text: PrivateThoughts.forBeat(beat, turn.role),
        };
      });
      if (cleanBeats.length > settings.Zero) {
        nonEmptyTurns.push({
          role: turn.role,
          sceneNumber: Number.isInteger(turn.sceneNumber) ? turn.sceneNumber : null,
          sceneStateAfter: HistoryWindow.#sceneStateOrNull(turn.sceneStateAfter),
          flashbackId: typeof turn.flashbackId === settings.StringType && turn.flashbackId.trim().length > settings.Zero
            ? turn.flashbackId.trim()
            : null,
          beats: cleanBeats,
        });
      }
    }
    return nonEmptyTurns;
  }

  /**
   * @param {number} sceneNumber
   * @param {object | null} sceneStateAfter
   * @param {string | null} [flashbackId]
   * @returns {string}
   */
  static #formatSceneHeader(sceneNumber, sceneStateAfter, flashbackId = null) {
    const settings = HistoryWindow.Settings;
    const detailParts = [];
    const flashbackFrame =
      sceneStateAfter !== null &&
      sceneStateAfter.flashback !== null &&
      sceneStateAfter.flashback !== undefined &&
      typeof sceneStateAfter.flashback === settings.ObjectType
        ? sceneStateAfter.flashback
        : null;
    const isFlashback =
      (typeof flashbackId === settings.StringType && flashbackId.trim().length > settings.Zero) ||
      flashbackFrame !== null;
    if (sceneStateAfter !== null) {
      const rawLocation = typeof sceneStateAfter.location === settings.StringType
        ? sceneStateAfter.location.trim()
        : settings.EmptyText;
      if (rawLocation.length > settings.Zero) {
        detailParts.push(rawLocation);
      }
      if (isFlashback) {
        const rawEraLabel = typeof flashbackFrame?.eraLabel === settings.StringType
          ? flashbackFrame.eraLabel.trim()
          : settings.EmptyText;
        const eraText = rawEraLabel.length > settings.Zero ? rawEraLabel : settings.FlashbackDefaultEra;
        detailParts.push(`${settings.FlashbackHeaderPrefix}${eraText}${settings.FlashbackHeaderSuffix}`);
      } else {
        const timeParts = [];
        if (Number.isInteger(sceneStateAfter.day)) {
          timeParts.push(`${settings.DayPrefix}${sceneStateAfter.day}`);
        }
        const rawTimeLabel = typeof sceneStateAfter.timeLabel === settings.StringType
          ? sceneStateAfter.timeLabel.trim()
          : settings.EmptyText;
        if (rawTimeLabel.length > settings.Zero) {
          timeParts.push(rawTimeLabel);
        }
        if (timeParts.length > settings.Zero) {
          detailParts.push(timeParts.join(settings.TimePartSeparator));
        }
      }
    } else if (isFlashback) {
      detailParts.push(`${settings.FlashbackHeaderPrefix}${settings.FlashbackDefaultEra}${settings.FlashbackHeaderSuffix}`);
    }
    return detailParts.length > settings.Zero
      ? `${settings.SceneHeaderOpen}${sceneNumber}${settings.SceneHeaderDetailSeparator}${detailParts.join(settings.SceneHeaderPartSeparator)}${settings.SceneHeaderClose}`
      : `${settings.SceneHeaderOpen}${sceneNumber}${settings.SceneHeaderClose}`;
  }

  /**
   * @param {{turns: ReadonlyArray<object>, characterId?: string | null, maxTurns: number, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number, includeSceneHeaders?: boolean, awayBeatMode?: string}} [options]
   * @returns {Readonly<{text: string, tokens: number, turnCount: number}>}
   * @throws {TypeError | RangeError | Error}
   */
  static build(options = {}) {
    const settings = HistoryWindow.Settings;
    const { turns, maxTurns, budget, usedTokens, includeSceneHeaders, awayBeatMode } =
      HistoryWindow.#readOptions(options);
    const { characterId = null } = options;
    const trimmedCharacterId = HistoryWindow.#normalizeOptionalCharacterId(characterId);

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

    const candidateItems = candidateTurns.map((turn) => ({
      sceneNumber: Number.isInteger(turn.sceneNumber) ? turn.sceneNumber : null,
      sceneStateAfter: HistoryWindow.#sceneStateOrNull(turn.sceneStateAfter),
      flashbackId: typeof turn.flashbackId === settings.StringType && turn.flashbackId.trim().length > settings.Zero
        ? turn.flashbackId.trim()
        : null,
      text: turn.beats
        .map((beat) => SpeakerLabel.line(beat, turn.role, false))
        .join(settings.LineSeparator),
    }));

    const selectedReversed = [];
    let acceptedText = settings.EmptyText;
    for (let turnIndex = candidateItems.length - settings.One; turnIndex >= settings.Zero; turnIndex -= settings.One) {
      const candidateOrdered = [...selectedReversed, candidateItems[turnIndex]].reverse();
      let candidateRendered;
      if (includeSceneHeaders) {
        const renderedBlocks = [];
        let lastSceneNumber = null;
        for (const item of candidateOrdered) {
          if (Number.isInteger(item.sceneNumber) && item.sceneNumber !== lastSceneNumber) {
            renderedBlocks.push(
              HistoryWindow.#formatSceneHeader(item.sceneNumber, item.sceneStateAfter, item.flashbackId),
            );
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

    const text = selectedReversed.length === settings.Zero ? settings.EmptyText : acceptedText;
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
   * @param {string} tagName
   * @param {string} body
   * @returns {string}
   */
  static #formatTag(tagName, body) {
    return `<${tagName}>${body}</${tagName}>`;
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static #unwrapNarratorText(text) {
    const settings = HistoryWindow.Settings;
    const trimmedText = text.trim();
    const narrationTags = TagReader.read(trimmedText, settings.NarrationTag);
    return narrationTags.length === settings.One &&
      TagReader.outside(trimmedText, [settings.NarrationTag]).length === settings.Zero
      ? narrationTags[settings.Zero].body.trim()
      : trimmedText;
  }

  /**
   * @param {{turns: readonly object[], characterId?: string | null, maxTurns: number, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number, includeSceneHeaders?: boolean, awayBeatMode?: string, wrapAssistantNarration?: boolean, onlyNarratorAssistant?: boolean, wrapAllAssistantBeats?: boolean}} [options]
   * @returns {Readonly<{messages: readonly Readonly<{role: string, content: string}>[], tokens: number, turnCount: number}>}
   * @throws {TypeError | RangeError}
   */
  static buildMessages(options = {}) {
    const settings = HistoryWindow.Settings;
    const { turns, maxTurns, budget, usedTokens, includeSceneHeaders, awayBeatMode } =
      HistoryWindow.#readOptions(options);
    const {
      characterId = null,
      wrapAssistantNarration = true,
      onlyNarratorAssistant = false,
      wrapAllAssistantBeats = false,
    } = options;
    const trimmedCharacterId = HistoryWindow.#normalizeOptionalCharacterId(characterId);
    if (typeof wrapAssistantNarration !== 'boolean') {
      throw new TypeError(settings.WrapAssistantNarrationError);
    }
    if (typeof onlyNarratorAssistant !== 'boolean') {
      throw new TypeError(settings.OnlyNarratorAssistantError);
    }
    if (typeof wrapAllAssistantBeats !== 'boolean') {
      throw new TypeError(settings.WrapAllAssistantBeatsError);
    }
    if (trimmedCharacterId !== null && (onlyNarratorAssistant || wrapAllAssistantBeats)) {
      throw new RangeError(settings.CharacterModeConflictError);
    }

    const renderedTurns = [];
    if (trimmedCharacterId !== null) {
      const witnessedTurns = WitnessFilter.selectWitnessedBeats({
        turns,
        characterId: trimmedCharacterId,
        maxTurns: Math.max(turns.length, settings.One),
        includeOwnMindPacket: true,
      });
      const validTurns = [];
      for (const turn of witnessedTurns) {
        if (typeof turn.role !== 'string') {
          throw new TypeError(settings.TurnRoleError);
        }
        TurnRole.label(turn.role);
        const validBeats = turn.beats.filter((beat) => {
          return (
            typeof beat.speakerName === 'string' &&
            typeof beat.text === 'string' &&
            PrivateThoughts.forBeat(beat, turn.role).trim().length > settings.Zero
          );
        });
        if (validBeats.length > settings.Zero) {
          validTurns.push({
            role: turn.role,
            sceneNumber: Number.isInteger(turn.sceneNumber) ? turn.sceneNumber : null,
            sceneStateAfter: HistoryWindow.#sceneStateOrNull(turn.sceneStateAfter),
            flashbackId: typeof turn.flashbackId === settings.StringType && turn.flashbackId.trim().length > settings.Zero
              ? turn.flashbackId.trim()
              : null,
            beats: validBeats,
          });
        }
      }

      let latestOwnKey = null;
      const ownBeatKeysWithThoughts = [];
      for (let turnIndex = settings.Zero; turnIndex < validTurns.length; turnIndex += settings.One) {
        const turn = validTurns[turnIndex];
        if (turn.role !== TurnRole.Assistant) {
          continue;
        }
        for (let beatIndex = settings.Zero; beatIndex < turn.beats.length; beatIndex += settings.One) {
          const beat = turn.beats[beatIndex];
          if (beat.speakerType === SpeakerType.Character && beat.characterId === trimmedCharacterId) {
            const beatKey = `${turnIndex}${settings.BeatKeySeparator}${beatIndex}`;
            latestOwnKey = beatKey;
            if (beat.mindPacket !== null && beat.mindPacket.thoughts.trim().length > settings.Zero) {
              ownBeatKeysWithThoughts.push(beatKey);
            }
          }
        }
      }
      const fullPacketOwnKeys = new Set(ownBeatKeysWithThoughts.slice(-settings.MaxFullPacketOwnBeats));
      if (latestOwnKey !== null) {
        fullPacketOwnKeys.add(latestOwnKey);
      }

      for (let turnIndex = settings.Zero; turnIndex < validTurns.length; turnIndex += settings.One) {
        const turn = validTurns[turnIndex];
        if (turn.role === TurnRole.User) {
          const userLines = turn.beats.map((beat) => SpeakerLabel.line(beat, turn.role, false));
          renderedTurns.push({
            items: [{ role: TurnRole.User, content: userLines.join(settings.LineSeparator) }],
            sceneNumber: turn.sceneNumber,
            sceneStateAfter: turn.sceneStateAfter,
            flashbackId: turn.flashbackId,
          });
          continue;
        }

        const turnItems = [];
        for (let beatIndex = settings.Zero; beatIndex < turn.beats.length; beatIndex += settings.One) {
          const beat = turn.beats[beatIndex];
          if (beat.speakerType === SpeakerType.Character && beat.characterId === trimmedCharacterId) {
            const trimmedText = beat.text.trim();
            const beatKey = `${turnIndex}${settings.BeatKeySeparator}${beatIndex}`;
            if (fullPacketOwnKeys.has(beatKey) && beat.mindPacket !== null) {
              const parts = [];
              const trimmedThoughts = beat.mindPacket.thoughts.trim();
              if (trimmedThoughts.length > settings.Zero) {
                parts.push(HistoryWindow.#formatTag(settings.ThoughtsTag, trimmedThoughts));
              }
              parts.push(HistoryWindow.#formatTag(settings.ReplyTag, trimmedText));
              const rawNext = beat.mindPacket.next === null ? settings.EmptyText : beat.mindPacket.next.trim();
              parts.push(
                HistoryWindow.#formatTag(
                  settings.NextTag,
                  rawNext.length > settings.Zero ? rawNext : settings.NextNone,
                ),
              );
              turnItems.push({ role: TurnRole.Assistant, content: parts.join(settings.LineSeparator) });
            } else {
              turnItems.push({
                role: TurnRole.Assistant,
                content: HistoryWindow.#formatTag(settings.ReplyTag, trimmedText),
              });
            }
          } else {
            turnItems.push({ role: TurnRole.User, content: SpeakerLabel.line(beat, turn.role, false) });
          }
        }
        if (turnItems.length > settings.Zero) {
          renderedTurns.push({
            items: turnItems,
            sceneNumber: turn.sceneNumber,
            sceneStateAfter: turn.sceneStateAfter,
            flashbackId: turn.flashbackId,
          });
        }
      }
    } else {
      for (const turn of HistoryWindow.#collectTurns(turns, awayBeatMode, true)) {
        if (turn.role === TurnRole.User) {
          const renderedBeats = [];
          for (const beat of turn.beats) {
            if (PrivateThoughts.forBeat(beat, turn.role).trim().length > settings.Zero) {
              renderedBeats.push(SpeakerLabel.line(beat, turn.role, false));
            }
          }
          if (renderedBeats.length > settings.Zero) {
            renderedTurns.push({
              items: [{ role: TurnRole.User, content: renderedBeats.join(settings.LineSeparator) }],
              sceneNumber: turn.sceneNumber,
              sceneStateAfter: turn.sceneStateAfter,
              flashbackId: turn.flashbackId,
            });
          }
          continue;
        }

        const turnItems = [];
        if (onlyNarratorAssistant) {
          const narratorRun = [];
          let previousWasWalkOn = false;

          /**
           * @returns {void}
           */
          const flushNarratorRun = () => {
            if (narratorRun.length === settings.Zero) {
              return;
            }
            const joinedRun = narratorRun.join(settings.ParagraphSeparator);
            turnItems.push({
              role: TurnRole.Assistant,
              content: wrapAssistantNarration ? HistoryWindow.#wrapNarration(joinedRun) : joinedRun,
            });
            narratorRun.length = settings.Zero;
            previousWasWalkOn = false;
          };

          for (const beat of turn.beats) {
            if (beat.speakerType === SpeakerType.Narrator) {
              const beatText = HistoryWindow.#unwrapNarratorText(beat.text);
              if (beatText.length === settings.Zero) {
                continue;
              }
              narratorRun.push(previousWasWalkOn ? `${settings.NarratorReturnPrefix}${beatText}` : beatText);
              previousWasWalkOn = false;
              continue;
            }
            if (beat.speakerType === SpeakerType.Character && beat.characterId === null) {
              const trimmedText = beat.text.trim();
              if (trimmedText.length === settings.Zero) {
                continue;
              }
              const trimmedSpeakerName = beat.speakerName.trim();
              if (trimmedSpeakerName.length > settings.Zero) {
                narratorRun.push(
                  `${settings.WalkOnPrefix}${trimmedSpeakerName}${settings.DirectiveSeparator}${trimmedText}`,
                );
                previousWasWalkOn = true;
              } else {
                narratorRun.push(previousWasWalkOn ? `${settings.NarratorReturnPrefix}${trimmedText}` : trimmedText);
                previousWasWalkOn = false;
              }
              continue;
            }
            if (beat.text.trim().length === settings.Zero) {
              continue;
            }
            flushNarratorRun();
            turnItems.push({ role: TurnRole.User, content: SpeakerLabel.line(beat, turn.role, false) });
          }
          flushNarratorRun();
        } else {
          const rawParts = [];
          for (const beat of turn.beats) {
            let isNarrationBeat = false;
            let beatText = settings.EmptyText;
            if (beat.speakerType === SpeakerType.Narrator) {
              beatText = HistoryWindow.#unwrapNarratorText(beat.text);
              isNarrationBeat = true;
            } else if (beat.text.trim().length > settings.Zero) {
              beatText = wrapAllAssistantBeats
                ? beat.text.trim()
                : SpeakerLabel.line(beat, turn.role, false);
            }
            if (beatText.length === settings.Zero) {
              continue;
            }
            if (wrapAllAssistantBeats && wrapAssistantNarration) {
              rawParts.push(beatText);
            } else {
              rawParts.push(
                isNarrationBeat && wrapAssistantNarration ? HistoryWindow.#wrapNarration(beatText) : beatText,
              );
            }
          }
          if (rawParts.length > settings.Zero) {
            const joined = rawParts.join(settings.ParagraphSeparator);
            turnItems.push({
              role: TurnRole.Assistant,
              content: wrapAllAssistantBeats && wrapAssistantNarration
                ? HistoryWindow.#wrapNarration(joined)
                : joined,
            });
          }
        }

        if (turnItems.length > settings.Zero) {
          renderedTurns.push({
            items: turnItems,
            sceneNumber: turn.sceneNumber,
            sceneStateAfter: turn.sceneStateAfter,
            flashbackId: turn.flashbackId,
          });
        }
      }
    }

    const candidateTurns = renderedTurns.slice(-maxTurns);
    let acceptedMessages = [];
    let acceptedTokens = settings.Zero;
    let acceptedTurnCount = settings.Zero;
    for (let startIndex = candidateTurns.length - settings.One; startIndex >= settings.Zero; startIndex -= settings.One) {
      let lastSceneNumber = null;
      let leadingHeader = settings.EmptyText;
      const mergedMessages = [];
      const sliceItems = candidateTurns.slice(startIndex);
      for (let sliceIndex = settings.Zero; sliceIndex < sliceItems.length; sliceIndex += settings.One) {
        const turnEntry = sliceItems[sliceIndex];
        for (let subIndex = settings.Zero; subIndex < turnEntry.items.length; subIndex += settings.One) {
          const subItem = turnEntry.items[subIndex];
          let content = subItem.content;
          if (
            subIndex === settings.Zero &&
            includeSceneHeaders &&
            Number.isInteger(turnEntry.sceneNumber) &&
            turnEntry.sceneNumber !== lastSceneNumber
          ) {
            const headerLine = HistoryWindow.#formatSceneHeader(
              turnEntry.sceneNumber,
              turnEntry.sceneStateAfter,
              turnEntry.flashbackId,
            );
            lastSceneNumber = turnEntry.sceneNumber;
            if (sliceIndex === settings.Zero && subIndex === settings.Zero && subItem.role === TurnRole.Assistant) {
              leadingHeader = headerLine;
            } else {
              content = headerLine + settings.LineSeparator + content;
            }
          }
          const lastMessage = mergedMessages[mergedMessages.length - settings.One];
          if (lastMessage !== undefined && lastMessage.role === subItem.role) {
            lastMessage.content += settings.ParagraphSeparator + content;
          } else {
            mergedMessages.push({ role: subItem.role, content });
          }
        }
      }
      if (mergedMessages[settings.Zero].role === TurnRole.Assistant) {
        mergedMessages.unshift({
          role: TurnRole.User,
          content: leadingHeader.length > settings.Zero
            ? leadingHeader + settings.LineSeparator + settings.OpeningLeadIn
            : settings.OpeningLeadIn,
        });
      }
      const candidateMessages = mergedMessages.map((entry) => Object.freeze({ role: entry.role, content: entry.content }));
      const messagesTokens = candidateMessages.reduce((total, entry) => total + budget.estimate(entry.content), settings.Zero);
      const fitTokens = messagesTokens + (
        candidateMessages[candidateMessages.length - settings.One].role === TurnRole.User
          ? budget.estimate(settings.ParagraphSeparator)
          : settings.Zero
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
