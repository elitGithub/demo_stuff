import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { EncounterNpcRoster } from './EncounterNpcRoster.mjs';
import { PlayerBeatKind } from './enums/PlayerBeatKind.mjs';

export class PlayerMessageReader {
  static Settings = Object.freeze({
    LineSeparator: '\n',
    LineSplitPattern: /\r?\n/,
    SpeakerLinePattern: /^[ \t]*@([^:\r\n]*):(.*)$/,
    NarratorLabel: SpeakerType.label(SpeakerType.Narrator),
    NarratorLower: SpeakerType.label(SpeakerType.Narrator).toLowerCase(),
    AwayDirectorSuffix: ' (away, not in the scene)',
    NotInSceneDirectorSuffix: ' (not in the scene before this line)',
    CandidateKindPlayer: 'player',
    CandidateKindCast: 'cast',
    CandidateKindNpc: 'npc',
    EmptyText: '',
    Zero: 0,
    StringType: 'string',
    ObjectType: 'object',
    CommaSpace: ', ',
    Period: '.',
    EmptyBeatsMessage: 'Turn text must not be empty.',
    OptionsTypeError: 'PlayerMessageReader options must be a plain object.',
    TextTypeError: 'Turn text must be a string.',
    PlayerTypeError: 'player must be null or a plain object.',
    CastArrayError: 'cast must be an array.',
    PresentIdsArrayError: 'presentIds must be an array.',
    RemoteIdsArrayError: 'remoteIds must be an array.',
    ActiveEncounterNpcsArrayError: 'activeEncounterNpcs must be an array.',
    CastEntryError: 'Each cast entry must be a plain object.',
    NpcEntryError: 'Each activeEncounterNpcs entry must be a plain object.',
    ReadResultError: 'readResult must be a plain object with a beats array.',
    BeatEntryError: 'Each beat in readResult.beats must be a valid beat object.',
    AmbiguousSpeakerPrefix: 'Ambiguous speaker "',
    AmbiguousSpeakerInfix: '" matches multiple entities: ',
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {unknown} value
   * @param {string} errorMessage
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertArray(value, errorMessage) {
    if (!Array.isArray(value)) {
      throw new TypeError(errorMessage);
    }
  }

  /**
   * @param {{id: string, name?: unknown, aliases?: unknown}} character
   * @param {string} kind
   * @returns {{kind: string, id: string, name: string, foldedName: string, foldedAliases: Array<string>, handle: string, label: string}}
   */
  static #buildCharacterCandidate(character, kind) {
    const settings = PlayerMessageReader.Settings;
    const trimmedName = typeof character.name === 'string' ? character.name.trim() : settings.EmptyText;
    const foldedAliases = Array.isArray(character.aliases)
      ? character.aliases
          .filter((alias) => typeof alias === 'string')
          .map((alias) => alias.trim())
          .filter((alias) => alias.length > 0)
          .map((alias) => alias.toLowerCase())
      : [];
    return {
      kind,
      id: character.id,
      name: trimmedName,
      foldedName: trimmedName.toLowerCase(),
      foldedAliases,
      handle: settings.EmptyText,
      label: trimmedName.length > 0 ? trimmedName : String(character.id),
    };
  }

  /**
   * @param {{text: string, player?: {id: string, name: string, aliases?: ReadonlyArray<string>} | null, cast?: ReadonlyArray<{id: string, name: string, aliases?: ReadonlyArray<string>, archived?: boolean}>, presentIds?: ReadonlyArray<string>, remoteIds?: ReadonlyArray<string>, activeEncounterNpcs?: ReadonlyArray<{handle?: string, name?: string, active?: boolean, presence?: string}>, mode?: string}} [options]
   * @returns {Readonly<{mode: string, beats: ReadonlyArray<Readonly<{kind: string, speakerType: string, characterId: string | null, speakerName: string, text: string, explicit: boolean}>>}>}
   * @throws {TypeError | RangeError}
   */
  static read(options = {}) {
    const settings = PlayerMessageReader.Settings;
    if (!PlayerMessageReader.#isPlainObject(options)) {
      throw new TypeError(settings.OptionsTypeError);
    }

    const {
      text,
      player = null,
      cast = [],
      presentIds = [],
      remoteIds = [],
      activeEncounterNpcs = [],
      mode = TurnMode.Normal,
    } = options;

    if (typeof text !== 'string') {
      throw new TypeError(settings.TextTypeError);
    }
    TurnMode.label(mode);
    if (player !== null && !PlayerMessageReader.#isPlainObject(player)) {
      throw new TypeError(settings.PlayerTypeError);
    }
    PlayerMessageReader.#assertArray(cast, settings.CastArrayError);
    PlayerMessageReader.#assertArray(presentIds, settings.PresentIdsArrayError);
    PlayerMessageReader.#assertArray(remoteIds, settings.RemoteIdsArrayError);
    PlayerMessageReader.#assertArray(activeEncounterNpcs, settings.ActiveEncounterNpcsArrayError);

    const candidates = [];
    if (player !== null) {
      candidates.push(PlayerMessageReader.#buildCharacterCandidate(player, settings.CandidateKindPlayer));
    }

    for (const member of cast) {
      if (!PlayerMessageReader.#isPlainObject(member)) {
        throw new TypeError(settings.CastEntryError);
      }
      if (member.archived === true) {
        continue;
      }
      if (player !== null && member.id === player.id) {
        continue;
      }
      candidates.push(PlayerMessageReader.#buildCharacterCandidate(member, settings.CandidateKindCast));
    }

    for (const npc of activeEncounterNpcs) {
      if (!PlayerMessageReader.#isPlainObject(npc)) {
        throw new TypeError(settings.NpcEntryError);
      }
      const isDeparted = EncounterNpcPresence.isValid(npc.presence)
        ? npc.presence === EncounterNpcPresence.Departed
        : npc.active === false;
      if (isDeparted) {
        continue;
      }
      const npcName = typeof npc.name === 'string' ? npc.name.trim() : settings.EmptyText;
      const npcHandle = typeof npc.handle === 'string' ? npc.handle.trim().toLowerCase() : settings.EmptyText;
      candidates.push({
        kind: settings.CandidateKindNpc,
        id: null,
        name: npcName,
        foldedName: npcName.toLowerCase(),
        foldedAliases: [],
        handle: npcHandle,
        label: npcName.length > 0 ? npcName : npcHandle,
      });
    }

    const inSceneSet = new Set([...presentIds, ...remoteIds]);
    const rosterSettings = EncounterNpcRoster.Settings;
    const rawBeats = [];
    let currentBeat = null;

    for (const rawLine of text.split(settings.LineSplitPattern)) {
      const markerMatch = settings.SpeakerLinePattern.exec(rawLine);
      if (markerMatch !== null) {
        const trimmedSpeaker = markerMatch[1].trim();
        const firstLineText = markerMatch[2].trim();
        let beatMeta = null;

        if (trimmedSpeaker.length === 0 || trimmedSpeaker.toLowerCase() === settings.NarratorLower) {
          beatMeta = {
            kind: PlayerBeatKind.Narration,
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: settings.NarratorLabel,
            explicit: true,
          };
        } else {
          const foldedSpeaker = trimmedSpeaker.toLowerCase();
          const rawSlug = foldedSpeaker
            .replace(rosterSettings.HandleSlugStripPattern, rosterSettings.HandleHyphen)
            .replace(rosterSettings.HandleTrimHyphenPattern, rosterSettings.EmptyText)
            .slice(0, rosterSettings.MaxHandleLength)
            .replace(rosterSettings.HandleTrimHyphenPattern, rosterSettings.EmptyText);
          const normalizedSpeakerHandle = rawSlug.length > 0
            ? EncounterNpcRoster.normalizeHandle(trimmedSpeaker)
            : settings.EmptyText;

          const tierMatchers = [
            (candidate) => candidate.name.length > 0 && candidate.name === trimmedSpeaker,
            (candidate) => candidate.foldedName.length > 0 && candidate.foldedName === foldedSpeaker,
            (candidate) => (
              (candidate.kind === settings.CandidateKindPlayer || candidate.kind === settings.CandidateKindCast) &&
              candidate.foldedAliases.includes(foldedSpeaker)
            ),
            (candidate) => (
              normalizedSpeakerHandle.length > 0 &&
              candidate.kind === settings.CandidateKindNpc &&
              candidate.handle === normalizedSpeakerHandle
            ),
          ];

          for (const matchesTier of tierMatchers) {
            const matchedCandidates = candidates.filter(matchesTier);
            if (matchedCandidates.length === 0) {
              continue;
            }
            if (matchedCandidates.length > 1) {
              const matchedLabels = matchedCandidates.map((candidate) => candidate.label).join(settings.CommaSpace);
              throw new RangeError(
                `${settings.AmbiguousSpeakerPrefix}${trimmedSpeaker}${settings.AmbiguousSpeakerInfix}${matchedLabels}${settings.Period}`,
              );
            }
            const winner = matchedCandidates[0];
            if (winner.kind === settings.CandidateKindPlayer) {
              beatMeta = {
                kind: PlayerBeatKind.Player,
                speakerType: SpeakerType.Player,
                characterId: winner.id,
                speakerName: winner.name,
                explicit: true,
              };
            } else if (winner.kind === settings.CandidateKindCast) {
              beatMeta = {
                kind: inSceneSet.has(winner.id) ? PlayerBeatKind.Character : PlayerBeatKind.Absent,
                speakerType: SpeakerType.Character,
                characterId: winner.id,
                speakerName: winner.name,
                explicit: true,
              };
            } else {
              beatMeta = {
                kind: PlayerBeatKind.Character,
                speakerType: SpeakerType.Character,
                characterId: null,
                speakerName: winner.name.length > 0 ? winner.name : trimmedSpeaker,
                explicit: true,
              };
            }
            break;
          }

          if (beatMeta === null) {
            beatMeta = {
              kind: PlayerBeatKind.WalkOn,
              speakerType: SpeakerType.Character,
              characterId: null,
              speakerName: trimmedSpeaker,
              explicit: true,
            };
          }
        }

        currentBeat = {
          ...beatMeta,
          lines: [firstLineText],
        };
        rawBeats.push(currentBeat);
      } else {
        if (currentBeat === null) {
          if (player !== null) {
            const playerName = typeof player.name === 'string' ? player.name.trim() : settings.EmptyText;
            currentBeat = {
              kind: PlayerBeatKind.Player,
              speakerType: SpeakerType.Player,
              characterId: player.id,
              speakerName: playerName,
              explicit: false,
              lines: [],
            };
          } else {
            currentBeat = {
              kind: PlayerBeatKind.Narration,
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: settings.NarratorLabel,
              explicit: false,
              lines: [],
            };
          }
          rawBeats.push(currentBeat);
        }
        currentBeat.lines.push(rawLine);
      }
    }

    const beats = [];
    for (const rawBeat of rawBeats) {
      const trimmedBody = rawBeat.lines.join(settings.LineSeparator).trim();
      if (trimmedBody.length === 0) {
        continue;
      }
      beats.push(
        Object.freeze({
          kind: rawBeat.kind,
          speakerType: rawBeat.speakerType,
          characterId: rawBeat.characterId,
          speakerName: rawBeat.speakerName,
          text: trimmedBody,
          explicit: rawBeat.explicit,
        }),
      );
    }

    if (beats.length === 0) {
      throw new RangeError(settings.EmptyBeatsMessage);
    }

    let resolvedMode;
    if (mode === TurnMode.Encounter) {
      resolvedMode = TurnMode.Encounter;
    } else if (beats.every((beat) => beat.kind === PlayerBeatKind.Narration)) {
      resolvedMode = TurnMode.Narrator;
    } else {
      resolvedMode = TurnMode.Normal;
    }

    return Object.freeze({
      mode: resolvedMode,
      beats: Object.freeze(beats),
    });
  }

  /**
   * @param {{mode: string, beats: ReadonlyArray<{kind: string, speakerName: string, characterId: string | null, text: string}>}} readResult
   * @returns {Readonly<{mode: string, beats: ReadonlyArray<Readonly<{kind: string, speakerName: string, characterId: string | null, text: string}>>}>}
   * @throws {TypeError | RangeError}
   */
  static formatPreview(readResult) {
    const settings = PlayerMessageReader.Settings;
    if (!PlayerMessageReader.#isPlainObject(readResult) || !Array.isArray(readResult.beats)) {
      throw new TypeError(settings.ReadResultError);
    }
    TurnMode.label(readResult.mode);

    const previewBeats = [];
    for (const beat of readResult.beats) {
      if (!PlayerMessageReader.#isPlainObject(beat)) {
        throw new TypeError(settings.BeatEntryError);
      }
      PlayerBeatKind.label(beat.kind);
      if (
        typeof beat.speakerName !== 'string' ||
        typeof beat.text !== 'string' ||
        (beat.characterId !== null && typeof beat.characterId !== 'string')
      ) {
        throw new TypeError(settings.BeatEntryError);
      }
      previewBeats.push(
        Object.freeze({
          kind: beat.kind,
          speakerName: beat.speakerName,
          characterId: beat.characterId,
          text: beat.text,
        }),
      );
    }

    return Object.freeze({
      mode: readResult.mode,
      beats: Object.freeze(previewBeats),
    });
  }

  /**
   * @param {object | null | undefined} turn
   * @param {object | null | undefined} beat
   * @returns {boolean}
   */
  static isAwayStoredBeat(turn, beat) {
    return PlayerMessageReader.isAbsentSpeakerBeat(turn, beat) && beat.sceneLine !== true;
  }

  /**
   * @param {object | null | undefined} turn
   * @param {object | null | undefined} beat
   * @returns {boolean}
   */
  static isAbsentSpeakerBeat(turn, beat) {
    const settings = PlayerMessageReader.Settings;
    if (
      turn === null ||
      turn === undefined ||
      typeof turn !== settings.ObjectType ||
      (typeof turn.flashbackId === settings.StringType && turn.flashbackId.length > settings.Zero) ||
      turn.role !== TurnRole.User ||
      turn.sceneStateBefore === null ||
      turn.sceneStateBefore === undefined ||
      typeof turn.sceneStateBefore !== settings.ObjectType
    ) {
      return false;
    }
    if (
      beat === null ||
      beat === undefined ||
      typeof beat !== 'object' ||
      beat.speakerType !== SpeakerType.Character ||
      typeof beat.characterId !== 'string' ||
      beat.characterId.length === 0
    ) {
      return false;
    }
    const { presentIds, remoteIds } = turn.sceneStateBefore;
    if (Array.isArray(presentIds) && presentIds.includes(beat.characterId)) {
      return false;
    }
    if (Array.isArray(remoteIds) && remoteIds.includes(beat.characterId)) {
      return false;
    }
    return true;
  }

  static {
    Object.freeze(this);
  }
}
