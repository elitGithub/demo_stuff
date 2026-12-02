export const PlayerBeatKind = Object.freeze({
  Player: 'player',
  Narration: 'narration',
  Character: 'character',
  WalkOn: 'walkOn',
  Absent: 'absent',
  AllValues: Object.freeze(['player', 'narration', 'character', 'walkOn', 'absent']),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case PlayerBeatKind.Player: {
        return 'Player';
      }
      case PlayerBeatKind.Narration: {
        return 'Narration';
      }
      case PlayerBeatKind.Character: {
        return 'Character';
      }
      case PlayerBeatKind.WalkOn: {
        return 'Walk-on';
      }
      case PlayerBeatKind.Absent: {
        return 'Absent';
      }
      default: {
        throw new RangeError(`Unknown PlayerBeatKind: ${String(value)}`);
      }
    }
  },
});
