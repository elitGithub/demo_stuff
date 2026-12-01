import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { EncounterNpcRoster } from './EncounterNpcRoster.mjs';

export class OpeningTurnParser {
  static Settings = Object.freeze({
    MarkerPrefix: '@',
    MarkerSeparator: ':',
    NarratorLabel: SpeakerType.label(SpeakerType.Narrator),
    NarratorLower: SpeakerType.label(SpeakerType.Narrator).toLowerCase(),
    LineSeparator: '\n',
    LineSplitPattern: /\r?\n/,
    SpeakerLinePattern: /^[ \t]*@([^:\r\n]*):(.*)$/,
    CandidateKindPlayer: 'player',
    CandidateKindCast: 'cast',
    CandidateKindNpc: 'npc',
    EmptyText: '',
    CommaSpace: ', ',
    EmptyBeatsMessage: 'Opening turn must contain at least one non-empty beat.',
  });

  /**
   * @param {{role: string, text: string, player?: {id: string, name: string, aliases?: ReadonlyArray<string>} | null, cast?: ReadonlyArray<{id: string, name: string, aliases?: ReadonlyArray<string>}>, openingEncounterNpcs?: ReadonlyArray<{handle: string, name?: string}>, witnessIds?: ReadonlyArray<string>}} [options]
   * @returns {Readonly<{role: string, rawText: string, mode: string, beats: ReadonlyArray<Readonly<{speakerType: string, characterId: string | null, speakerName: string, text: string, witnessIds: ReadonlyArray<string>, mindPacket: null}>>}>}
   * @throws {TypeError | RangeError}
   */
  static parse(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('OpeningTurnParser options must be a plain object.');
    }

    const settings = OpeningTurnParser.Settings;
    const {
      role,
      text,
      player = null,
      cast = [],
      openingEncounterNpcs = [],
      witnessIds = [],
    } = options;

    TurnRole.label(role);
    if (typeof text !== 'string') {
      throw new TypeError('Opening turn text must be a string.');
    }
    if (player !== null && (typeof player !== 'object' || Array.isArray(player))) {
      throw new TypeError('player must be null or an object.');
    }
    if (!Array.isArray(cast)) {
      throw new TypeError('cast must be an array.');
    }
    if (!Array.isArray(openingEncounterNpcs)) {
      throw new TypeError('openingEncounterNpcs must be an array.');
    }
    if (!Array.isArray(witnessIds)) {
      throw new TypeError('witnessIds must be an array.');
    }

    const candidates = [];
    if (player !== null) {
      const playerName = typeof player.name === 'string' ? player.name.trim() : settings.EmptyText;
      const playerAliases = Array.isArray(player.aliases)
        ? player.aliases
            .filter((alias) => typeof alias === 'string')
            .map((alias) => alias.trim())
            .filter((alias) => alias.length > 0)
        : [];
      candidates.push({
        kind: settings.CandidateKindPlayer,
        id: player.id,
        name: playerName,
        foldedName: playerName.toLowerCase(),
        foldedAliases: playerAliases.map((alias) => alias.toLowerCase()),
        handle: settings.EmptyText,
        label: playerName.length > 0 ? playerName : String(player.id),
      });
    }

    for (const member of cast) {
      if (member === null || typeof member !== 'object' || Array.isArray(member)) {
        throw new TypeError('Each cast entry must be an object.');
      }
      const memberName = typeof member.name === 'string' ? member.name.trim() : settings.EmptyText;
      const memberAliases = Array.isArray(member.aliases)
        ? member.aliases
            .filter((alias) => typeof alias === 'string')
            .map((alias) => alias.trim())
            .filter((alias) => alias.length > 0)
        : [];
      candidates.push({
        kind: settings.CandidateKindCast,
        id: member.id,
        name: memberName,
        foldedName: memberName.toLowerCase(),
        foldedAliases: memberAliases.map((alias) => alias.toLowerCase()),
        handle: settings.EmptyText,
        label: memberName.length > 0 ? memberName : String(member.id),
      });
    }

    for (const npc of openingEncounterNpcs) {
      if (npc === null || typeof npc !== 'object' || Array.isArray(npc)) {
        throw new TypeError('Each openingEncounterNpcs entry must be an object.');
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

    const rosterSettings = EncounterNpcRoster.Settings;
    const rawBeats = [];
    let currentBeat = null;

    for (const rawLine of text.split(settings.LineSplitPattern)) {
      const markerMatch = settings.SpeakerLinePattern.exec(rawLine);
      if (markerMatch !== null) {
        const trimmedSpeaker = markerMatch[1].trim();
        const firstLineText = markerMatch[2].trim();
        let speakerMeta = null;

        if (trimmedSpeaker.length === 0 || trimmedSpeaker.toLowerCase() === settings.NarratorLower) {
          speakerMeta = {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: settings.NarratorLabel,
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
                `Ambiguous opening turn speaker "${trimmedSpeaker}" matches multiple entities: ${matchedLabels}.`,
              );
            }
            const winner = matchedCandidates[0];
            if (winner.kind === settings.CandidateKindPlayer) {
              speakerMeta = {
                speakerType: SpeakerType.Player,
                characterId: winner.id,
                speakerName: winner.name,
              };
            } else if (winner.kind === settings.CandidateKindCast) {
              speakerMeta = {
                speakerType: SpeakerType.Character,
                characterId: winner.id,
                speakerName: winner.name,
              };
            } else {
              speakerMeta = {
                speakerType: SpeakerType.Character,
                characterId: null,
                speakerName: winner.name.length > 0 ? winner.name : trimmedSpeaker,
              };
            }
            break;
          }

          if (speakerMeta === null) {
            speakerMeta = {
              speakerType: SpeakerType.Character,
              characterId: null,
              speakerName: trimmedSpeaker,
            };
          }
        }

        currentBeat = {
          ...speakerMeta,
          lines: [firstLineText],
        };
        rawBeats.push(currentBeat);
      } else {
        if (currentBeat === null) {
          const isNarratorDefault = role === TurnRole.Assistant || player === null;
          currentBeat = {
            speakerType: isNarratorDefault ? SpeakerType.Narrator : SpeakerType.Player,
            characterId: isNarratorDefault ? null : player.id,
            speakerName: isNarratorDefault ? settings.NarratorLabel : player.name.trim(),
            lines: [],
          };
          rawBeats.push(currentBeat);
        }
        currentBeat.lines.push(rawLine);
      }
    }

    const frozenWitnessIds = Object.freeze([...witnessIds]);
    const beats = [];
    for (const rawBeat of rawBeats) {
      const trimmedBody = rawBeat.lines.join(settings.LineSeparator).trim();
      if (trimmedBody.length === 0) {
        continue;
      }
      beats.push(
        Object.freeze({
          speakerType: rawBeat.speakerType,
          characterId: rawBeat.characterId,
          speakerName: rawBeat.speakerName,
          text: trimmedBody,
          witnessIds: frozenWitnessIds,
          mindPacket: null,
        }),
      );
    }

    if (beats.length === 0) {
      throw new RangeError(settings.EmptyBeatsMessage);
    }

    const allNarrator = beats.every((beat) => beat.speakerType === SpeakerType.Narrator);
    const mode = role === TurnRole.Assistant || allNarrator ? TurnMode.Narrator : TurnMode.Normal;

    return Object.freeze({
      role,
      rawText: text,
      mode,
      beats: Object.freeze(beats),
    });
  }

  static {
    Object.freeze(this);
  }
}
