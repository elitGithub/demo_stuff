export const WitnessFilter = Object.freeze({
  Settings: Object.freeze({
    EmptyText: '',
    Zero: 0,
    OptionsTypeError: 'WitnessFilter options must be a plain object.',
    TurnsArrayError: 'turns must be an array.',
    CharacterIdError: 'characterId must be a non-empty string.',
    MaxTurnsPrefix: 'maxTurns must be a positive integer: ',
    IncludeOwnMindPacketError: 'includeOwnMindPacket must be a boolean.',
    TurnObjectError: 'Each turn must be an object.',
    TurnSeqError: 'Each turn must have an integer seq.',
  }),

  /**
   * @param {{turns: ReadonlyArray<object>, characterId: string, maxTurns: number, includeOwnMindPacket?: boolean}} [options]
   * @returns {ReadonlyArray<Readonly<{turnId: string, seq: number, role: string, mode: string, sceneNumber: number, flashbackId: string | null, flashbackMode: string | null, sceneStateAfter?: object | null, beats: ReadonlyArray<Readonly<{id: string, seq: number, speakerType: string, characterId: string | null, speakerName: string, text: string, mindPacket?: Readonly<{thoughts: string, next: string | null}> | null}>>}>>}
   * @throws {TypeError | RangeError}
   */
  selectWitnessedBeats(options = {}) {
    const settings = WitnessFilter.Settings;
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(settings.OptionsTypeError);
    }

    const { turns, characterId, maxTurns, includeOwnMindPacket = false } = options;

    if (!Array.isArray(turns)) {
      throw new TypeError(settings.TurnsArrayError);
    }
    if (typeof characterId !== 'string' || characterId.trim().length === settings.Zero) {
      throw new RangeError(settings.CharacterIdError);
    }
    if (!Number.isInteger(maxTurns) || maxTurns <= settings.Zero) {
      throw new RangeError(`${settings.MaxTurnsPrefix}${String(maxTurns)}`);
    }
    if (typeof includeOwnMindPacket !== 'boolean') {
      throw new TypeError(settings.IncludeOwnMindPacketError);
    }

    const sortedTurns = [...turns];
    for (const turn of sortedTurns) {
      if (turn === null || typeof turn !== 'object' || Array.isArray(turn)) {
        throw new TypeError(settings.TurnObjectError);
      }
      if (!Number.isInteger(turn.seq)) {
        throw new RangeError(settings.TurnSeqError);
      }
    }
    sortedTurns.sort((leftTurn, rightTurn) => leftTurn.seq - rightTurn.seq);

    const witnessedTurns = [];
    for (const turn of sortedTurns) {
      const rawBeats = Array.isArray(turn.beats) ? [...turn.beats] : [];
      const matchingBeats = rawBeats
        .filter((beat) => {
          return (
            beat !== null &&
            typeof beat === 'object' &&
            Array.isArray(beat.witnessIds) &&
            beat.witnessIds.includes(characterId)
          );
        })
        .sort((leftBeat, rightBeat) => (leftBeat.seq ?? settings.Zero) - (rightBeat.seq ?? settings.Zero))
        .map((beat) => {
          const baseBeat = {
            id: beat.id,
            seq: beat.seq,
            speakerType: beat.speakerType,
            characterId: beat.characterId ?? null,
            speakerName: beat.speakerName,
            text: beat.text,
          };
          if (!includeOwnMindPacket) {
            return Object.freeze(baseBeat);
          }
          const hasOwnMindPacket =
            beat.characterId === characterId &&
            beat.mindPacket !== null &&
            typeof beat.mindPacket === 'object' &&
            !Array.isArray(beat.mindPacket);
          const mindPacket = hasOwnMindPacket
            ? Object.freeze({
                thoughts: typeof beat.mindPacket.thoughts === 'string' ? beat.mindPacket.thoughts : settings.EmptyText,
                next: typeof beat.mindPacket.next === 'string' ? beat.mindPacket.next : null,
              })
            : null;
          return Object.freeze({
            ...baseBeat,
            mindPacket,
          });
        });

      if (matchingBeats.length === settings.Zero) {
        continue;
      }

      const baseTurn = {
        turnId: turn.id,
        seq: turn.seq,
        role: turn.role,
        mode: turn.mode,
        sceneNumber: turn.sceneNumber,
        flashbackId: turn.flashbackId ?? null,
        flashbackMode: turn.flashbackMode ?? null,
        beats: Object.freeze(matchingBeats),
      };
      if (includeOwnMindPacket) {
        baseTurn.sceneStateAfter = turn.sceneStateAfter ?? null;
      }

      witnessedTurns.push(Object.freeze(baseTurn));
    }

    return Object.freeze(witnessedTurns.slice(-maxTurns));
  },
});
