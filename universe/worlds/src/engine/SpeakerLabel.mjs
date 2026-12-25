import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { PlayerMessageReader } from './PlayerMessageReader.mjs';
import { PrivateThoughts } from './PrivateThoughts.mjs';

export class SpeakerLabel {
  static Settings = Object.freeze({
    PlayerSuffix: ' (player)',
    Separator: ': ',
    EmptyText: '',
  });

  static PlayerNarratorName = SpeakerType.label(SpeakerType.Narrator) + SpeakerLabel.Settings.PlayerSuffix;

  /**
   * @param {{speakerType: string, speakerName: string}} beat
   * @param {string} turnRole
   * @returns {string}
   * @throws {TypeError}
   */
  static of(beat, turnRole) {
    if (beat.speakerType === SpeakerType.Narrator && turnRole === TurnRole.User) {
      return beat.speakerName + SpeakerLabel.Settings.PlayerSuffix;
    }
    return beat.speakerName;
  }

  /**
   * @param {{speakerType: string, speakerName: string, text: string}} beat
   * @param {string} turnRole
   * @param {boolean} isAway
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static line(beat, turnRole, isAway) {
    const settings = SpeakerLabel.Settings;
    const awaySuffix = isAway ? PlayerMessageReader.Settings.NotInSceneDirectorSuffix : settings.EmptyText;
    return SpeakerLabel.of(beat, turnRole) + awaySuffix + settings.Separator + PrivateThoughts.forBeat(beat, turnRole);
  }

  static {
    Object.freeze(this);
  }
}
