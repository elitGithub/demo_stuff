import { PlayerMessageReader } from '../engine/PlayerMessageReader.mjs';
import { PrivateThoughts } from '../engine/PrivateThoughts.mjs';
import { SpeakerLabel } from '../engine/SpeakerLabel.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { ScribeAnswer } from './ScribeAnswer.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeText } from './ScribeText.mjs';

export const ScribeIntakeAdapter = Object.freeze({
  Role: Object.freeze({
    Player: 'Player',
    Narrator: 'Narrator',
    Character: 'Character',
  }),

  Settings: Object.freeze({
    NarratorName: 'Narrator',
    UnknownPlayer: 'unknown',
    Nothing: '',
    Space: ' ',
    Newline: '\n',
    BlankLine: '\n\n',
    PositionOpen: '[#',
    PositionClose: '] ',
    UnorderedMessage: 'Messages must be given oldest first.',
    Zero: 0,
    StringType: 'string',
    ObjectType: 'object',

    /**
     * @returns {RegExp}
     */
    get Whitespace() {
      return /\s+/g;
    },
  }),

  /**
   * @param {string} text
   * @returns {string}
   * @throws {TypeError}
   */
  collapse(text) {
    if (typeof text !== 'string') {
      throw new TypeError('text must be a string.');
    }
    const settings = ScribeIntakeAdapter.Settings;
    return text.replace(settings.Whitespace, settings.Space).trim();
  },

  /**
   * @param {readonly object[]} messages
   * @returns {string}
   * @throws {TypeError}
   */
  transcript(messages) {
    if (!Array.isArray(messages)) {
      throw new TypeError('messages must be an array.');
    }
    const settings = ScribeIntakeAdapter.Settings;
    return messages
      .filter((message) => typeof message?.text === 'string' && message.text !== settings.Nothing)
      .map((message) => settings.PositionOpen + message.position + settings.PositionClose + message.text)
      .join(settings.BlankLine);
  },

  /**
   * @param {{speaker: string, role: string, text: string, speakerType: string}} block
   * @param {string} turnRole
   * @returns {string}
   * @throws {TypeError}
   */
  blockLine(block, turnRole) {
    const speakerName = block.role === ScribeIntakeAdapter.Role.Player
      ? block.speaker + SpeakerLabel.Settings.PlayerSuffix
      : block.speaker;
    return SpeakerLabel.line(
      { speakerType: block.speakerType, speakerName, text: block.text },
      turnRole,
      false,
    );
  },

  /**
   * @param {readonly object[]} turns
   * @param {{playerCharacterId?: string | null, playerName?: string | null}} [options]
   * @returns {Readonly<{messages: readonly object[], player: string}>}
   * @throws {Error}
   */
  fromTurns(turns, options = {}) {
    if (!Array.isArray(turns)) {
      throw new TypeError('turns must be an array.');
    }
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('options must be a plain object.');
    }
    const settings = ScribeIntakeAdapter.Settings;
    const roleEnum = ScribeIntakeAdapter.Role;
    const playerCharacterId = options.playerCharacterId ?? null;
    const configuredPlayerName = typeof options.playerName === 'string' && options.playerName.trim().length > 0
      ? options.playerName.trim()
      : null;

    let previousSeq = 0;
    let detectedPlayerName = configuredPlayerName;
    const messages = [];

    for (const turn of turns) {
      if (turn === null || typeof turn !== 'object' || Array.isArray(turn)) {
        throw new TypeError('Each turn must be an object.');
      }
      if (typeof turn.id !== 'string' || turn.id.trim().length === 0) {
        throw new RangeError('turn.id must be a non-empty string.');
      }
      if (!Number.isInteger(turn.seq) || turn.seq < 1) {
        throw new RangeError('turn.seq must be a positive integer.');
      }
      if (turn.seq <= previousSeq) {
        throw new Error(settings.UnorderedMessage);
      }
      previousSeq = turn.seq;

      TurnRole.label(turn.role);
      const turnMode = turn.mode ?? TurnMode.Normal;
      TurnMode.label(turnMode);
      const fromPlayer = turn.role === TurnRole.User;
      const turnWitnessIds = Array.isArray(turn.witnessIds) ? [...turn.witnessIds] : [];

      let rawBeats = [];
      if (Array.isArray(turn.beats) && turn.beats.length > 0) {
        rawBeats = [...turn.beats].sort((left, right) => (left.seq ?? 0) - (right.seq ?? 0));
      } else if (typeof turn.rawText === 'string' && turn.rawText.trim().length > 0) {
        if (fromPlayer && turnMode !== TurnMode.Narrator) {
          rawBeats = [{
            speakerType: SpeakerType.Player,
            characterId: playerCharacterId,
            speakerName: configuredPlayerName ?? 'Player',
            text: turn.rawText,
            witnessIds: turnWitnessIds,
          }];
        } else {
          rawBeats = [{
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: settings.NarratorName,
            text: turn.rawText,
            witnessIds: turnWitnessIds,
          }];
        }
      }

      const blocks = [];
      const inSceneBlocks = [];
      for (const beat of rawBeats) {
        if (beat === null || typeof beat !== 'object') {
          continue;
        }
        const speakerType = beat.speakerType ?? SpeakerType.Narrator;
        SpeakerType.label(speakerType);
        const rawBeatText = typeof beat.text === 'string' ? beat.text : settings.Nothing;
        let beatText = PrivateThoughts.forBeat({ speakerType, text: rawBeatText }, turn.role).trim();
        if (speakerType === SpeakerType.Narrator) {
          beatText = beatText.replace(/^narrator:\s*/i, '').trim();
        }
        if (beatText === settings.Nothing) {
          continue;
        }
        const isAway = PlayerMessageReader.isAwayStoredBeat(turn, beat);
        let blockRole = roleEnum.Character;
        if (speakerType === SpeakerType.Player) {
          blockRole = roleEnum.Player;
        } else if (speakerType === SpeakerType.Narrator) {
          blockRole = roleEnum.Narrator;
        }
        const speaker = speakerType === SpeakerType.Narrator
          ? settings.NarratorName
          : (typeof beat.speakerName === 'string' && beat.speakerName.trim().length > 0
            ? beat.speakerName.trim()
            : settings.NarratorName);
        if (!isAway && blockRole === roleEnum.Player && detectedPlayerName === null) {
          detectedPlayerName = speaker;
        }
        const blockWitnessIds = Array.isArray(beat.witnessIds)
          ? [...beat.witnessIds]
          : [...turnWitnessIds];
        const block = Object.freeze({
          blockNumber: blocks.length + 1,
          speaker,
          role: blockRole,
          text: beatText,
          characterId: beat.characterId ?? null,
          speakerType,
          isAway,
          witnessIds: Object.freeze(blockWitnessIds),
        });
        blocks.push(block);
        if (!isAway) {
          inSceneBlocks.push(block);
        }
      }

      const lines = inSceneBlocks.map((block) => ScribeIntakeAdapter.blockLine(block, turn.role));
      const messageText = lines.join(settings.Newline);
      const fallbackRawText = typeof turn.rawText === 'string'
        ? (fromPlayer ? PrivateThoughts.visibleText(turn.rawText) : turn.rawText)
        : settings.Nothing;
      const fingerprintSource = inSceneBlocks.length > 0
        ? inSceneBlocks.map((block) => [block.speaker, block.speakerType, block.text].join(settings.Newline)).join(settings.Newline)
        : (blocks.length > 0
          ? blocks.map((block) => [block.speaker, block.speakerType, block.text].join(settings.Newline)).join(settings.Newline)
          : fallbackRawText);

      messages.push(Object.freeze({
        id: turn.id,
        position: turn.seq,
        role: turn.role,
        mode: turnMode,
        fromPlayer,
        sceneNumber: Number.isInteger(turn.sceneNumber) ? turn.sceneNumber : 1,
        flashbackId: turn.flashbackId ?? null,
        flashbackMode: turn.flashbackMode ?? null,
        witnessIds: Object.freeze(turnWitnessIds),
        sceneStateAfter: turn.sceneStateAfter ?? null,
        blocks: Object.freeze(blocks),
        text: messageText,
        fingerprint: ScribeText.fingerprint(fingerprintSource),
      }));
    }

    return Object.freeze({
      messages: Object.freeze(messages),
      player: detectedPlayerName ?? settings.UnknownPlayer,
    });
  },

  /**
   * @param {{state: object, operations: ReadonlyArray<object>, turns?: ReadonlyArray<object>, charactersById?: ReadonlyMap<string, object> | Record<string, object>, sceneOps?: ReadonlyArray<object>}} options
   * @returns {readonly object[]}
   * @throws {TypeError}
   */
  attachConcealKnowers({ state, operations, turns = [], charactersById = new Map(), sceneOps = [] }) {
    const settings = ScribeIntakeAdapter.Settings;
    if (state === null || typeof state !== settings.ObjectType || !Array.isArray(state.facts) || !Array.isArray(state.subjects)) {
      throw new TypeError('state must be a valid Scribe replay state.');
    }
    if (!Array.isArray(operations)) {
      throw new TypeError('operations must be an array.');
    }
    if (!Array.isArray(turns)) {
      throw new TypeError('turns must be an array.');
    }
    if (!Array.isArray(sceneOps)) {
      throw new TypeError('sceneOps must be an array.');
    }
    const lookupCharacter = charactersById instanceof Map
      ? (characterId) => charactersById.get(characterId)
      : charactersById !== null && typeof charactersById === settings.ObjectType && !Array.isArray(charactersById)
        ? (characterId) => charactersById[characterId]
        : null;
    if (lookupCharacter === null) {
      throw new TypeError('charactersById must be a Map or plain object.');
    }

    const activeSubjectIds = new Set();
    const subjectIdByNormName = new Map();
    for (const subject of state.subjects) {
      if (subject.mergedInto !== null) {
        continue;
      }
      activeSubjectIds.add(subject.id);
      for (const candidateName of [subject.label, subject.name, ...(Array.isArray(subject.aka) ? subject.aka : [])]) {
        if (typeof candidateName === settings.StringType && candidateName.trim().length > settings.Zero) {
          const normName = ScribeText.normaliseName(candidateName);
          if (normName.length > settings.Zero && !subjectIdByNormName.has(normName)) {
            subjectIdByNormName.set(normName, subject.id);
          }
        }
      }
    }

    const factsById = new Map(state.facts.map((fact) => [fact.id, fact]));
    const nextRefinementByFrom = new Map();
    if (Array.isArray(state.refinements)) {
      for (const refinement of state.refinements) {
        if (
          refinement !== null &&
          typeof refinement === settings.ObjectType &&
          typeof refinement.from === settings.StringType &&
          typeof refinement.to === settings.StringType
        ) {
          nextRefinementByFrom.set(refinement.from, refinement.to);
        }
      }
    }
    const turnsBySeq = new Map(turns.map((turn) => [turn.seq, turn]));

    /**
     * @param {Set<string>} targetSet
     * @param {unknown} rawSubjectId
     * @returns {void}
     */
    const addSubjectId = (targetSet, rawSubjectId) => {
      if (typeof rawSubjectId !== settings.StringType || rawSubjectId.trim().length === settings.Zero) {
        return;
      }
      const survivorId = ScribeKnowledge.survivor(state, rawSubjectId.trim());
      if (activeSubjectIds.has(survivorId)) {
        targetSet.add(survivorId);
      }
    };

    /**
     * @param {Set<string>} targetSet
     * @param {unknown} characterId
     * @returns {void}
     */
    const addCharacterId = (targetSet, characterId) => {
      if (typeof characterId !== settings.StringType || characterId.trim().length === settings.Zero) {
        return;
      }
      const character = lookupCharacter(characterId);
      if (character !== undefined && character !== null) {
        addSubjectId(targetSet, character.scribeSubjectId);
      }
    };

    /**
     * @param {Set<string>} targetSet
     * @param {ReadonlyArray<object>} attendees
     * @param {number} position
     * @returns {void}
     */
    const addAttendeesAtPosition = (targetSet, attendees, position) => {
      for (const attendee of attendees) {
        if (!ScribeKnowledge.within(attendee, position)) {
          continue;
        }
        if (typeof attendee.subject === settings.StringType && attendee.subject.trim().length > settings.Zero) {
          addSubjectId(targetSet, attendee.subject);
        } else if (typeof attendee.label === settings.StringType && attendee.label.trim().length > settings.Zero) {
          const matchedId = subjectIdByNormName.get(ScribeText.normaliseName(attendee.label));
          if (matchedId !== undefined) {
            targetSet.add(matchedId);
          }
        }
      }
    };

    /**
     * @param {Set<string>} targetSet
     * @param {number} position
     * @returns {void}
     */
    const addParticipantsAtPosition = (targetSet, position) => {
      if (!Number.isInteger(position) || position <= settings.Zero) {
        return;
      }
      for (const scene of state.scenes) {
        if (scene.firstPosition <= position && position <= scene.lastPosition && Array.isArray(scene.present)) {
          addAttendeesAtPosition(targetSet, scene.present, position);
        }
      }
      for (const sceneOp of sceneOps) {
        if (sceneOp.first <= position && position <= sceneOp.last && Array.isArray(sceneOp.present)) {
          addAttendeesAtPosition(targetSet, sceneOp.present, position);
        }
      }
      const turn = turnsBySeq.get(position);
      if (turn === undefined) {
        return;
      }
      for (const stateSnapshot of [turn.sceneStateBefore, turn.sceneStateAfter]) {
        if (stateSnapshot === null || typeof stateSnapshot !== settings.ObjectType) {
          continue;
        }
        for (const idList of [stateSnapshot.presentIds, stateSnapshot.remoteIds]) {
          if (Array.isArray(idList)) {
            for (const characterId of idList) {
              addCharacterId(targetSet, characterId);
            }
          }
        }
      }
      if (Array.isArray(turn.witnessIds)) {
        for (const witnessId of turn.witnessIds) {
          addCharacterId(targetSet, witnessId);
        }
      }
      if (Array.isArray(turn.beats)) {
        for (const beat of turn.beats) {
          if (PlayerMessageReader.isAwayStoredBeat(turn, beat)) {
            continue;
          }
          addCharacterId(targetSet, beat?.characterId);
          if (Array.isArray(beat?.witnessIds)) {
            for (const witnessId of beat.witnessIds) {
              addCharacterId(targetSet, witnessId);
            }
          }
        }
      }
    };

    return Object.freeze(
      operations.map((operation) => {
        if (
          operation === null ||
          typeof operation !== settings.ObjectType ||
          operation.type !== ScribeAnswer.Type.Conceal ||
          (Array.isArray(operation.knowers) && operation.knowers.length > settings.Zero)
        ) {
          return operation;
        }
        let resolvedFact = typeof operation.fact === settings.StringType ? factsById.get(operation.fact) : undefined;
        const visitedFactIds = new Set();
        while (
          resolvedFact !== undefined &&
          nextRefinementByFrom.has(resolvedFact.id) &&
          !visitedFactIds.has(resolvedFact.id)
        ) {
          visitedFactIds.add(resolvedFact.id);
          const nextFact = factsById.get(nextRefinementByFrom.get(resolvedFact.id));
          if (nextFact === undefined) {
            break;
          }
          resolvedFact = nextFact;
        }
        if (resolvedFact === undefined) {
          return operation;
        }
        const factOwner = ScribeKnowledge.survivor(state, resolvedFact.subject);
        const knowerSet = new Set();
        addSubjectId(knowerSet, factOwner);

        const currentAudience = ScribeKnowledge.audience(state, resolvedFact);
        if (Array.isArray(currentAudience)) {
          for (const listenerId of currentAudience) {
            addSubjectId(knowerSet, listenerId);
          }
        } else {
          if (Array.isArray(resolvedFact.told)) {
            for (const toldId of resolvedFact.told) {
              addSubjectId(knowerSet, toldId);
            }
          }
          addParticipantsAtPosition(knowerSet, resolvedFact.position);
          addParticipantsAtPosition(knowerSet, operation.position);
        }

        return Object.freeze({
          ...operation,
          knowers: Object.freeze([...knowerSet]),
        });
      }),
    );
  },
});
