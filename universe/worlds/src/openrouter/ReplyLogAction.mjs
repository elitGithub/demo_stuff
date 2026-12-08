export const ReplyLogAction = Object.freeze({
  Play: 'play',
  Regenerate: 'regenerate',
  ScribeUpdate: 'scribe_update',
  ScribeRepair: 'scribe_repair',
  ScribeTell: 'scribe_tell',
  PedantCheck: 'pedant_check',
  MuseSuggest: 'muse_suggest',
  BrainRound: 'brain_round',
  BrainSummary: 'brain_summary',
  GenerateScenario: 'generate_scenario',
  GeneratePlayer: 'generate_player',
  GenerateCharacter: 'generate_character',
  RegenerateCharacterField: 'regenerate_character_field',
  GenerateEncounterConfig: 'generate_encounter_config',
  GenerateGlossary: 'generate_glossary',
  GenerateOpening: 'generate_opening',
  GenerateEncounterNpcs: 'generate_encounter_npcs',
  ZetaImport: 'zeta_import',
  AllValues: Object.freeze([
    'play',
    'regenerate',
    'scribe_update',
    'scribe_repair',
    'scribe_tell',
    'pedant_check',
    'muse_suggest',
    'brain_round',
    'brain_summary',
    'generate_scenario',
    'generate_player',
    'generate_character',
    'regenerate_character_field',
    'generate_encounter_config',
    'generate_glossary',
    'generate_opening',
    'generate_encounter_npcs',
    'zeta_import',
  ]),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case ReplyLogAction.Play: {
        return 'Play';
      }
      case ReplyLogAction.Regenerate: {
        return 'Regenerate';
      }
      case ReplyLogAction.ScribeUpdate: {
        return 'Scribe Update';
      }
      case ReplyLogAction.ScribeRepair: {
        return 'Scribe Repair';
      }
      case ReplyLogAction.ScribeTell: {
        return 'Scribe Tell';
      }
      case ReplyLogAction.PedantCheck: {
        return 'Pedant Check';
      }
      case ReplyLogAction.MuseSuggest: {
        return 'Muse Suggest';
      }
      case ReplyLogAction.BrainRound: {
        return 'Brain Round';
      }
      case ReplyLogAction.BrainSummary: {
        return 'Brain Summary';
      }
      case ReplyLogAction.GenerateScenario: {
        return 'Generate Scenario';
      }
      case ReplyLogAction.GeneratePlayer: {
        return 'Generate Player';
      }
      case ReplyLogAction.GenerateCharacter: {
        return 'Generate Character';
      }
      case ReplyLogAction.RegenerateCharacterField: {
        return 'Regenerate Character Field';
      }
      case ReplyLogAction.GenerateEncounterConfig: {
        return 'Generate Encounter Config';
      }
      case ReplyLogAction.GenerateGlossary: {
        return 'Generate Glossary';
      }
      case ReplyLogAction.GenerateOpening: {
        return 'Generate Opening';
      }
      case ReplyLogAction.GenerateEncounterNpcs: {
        return 'Generate Encounter NPCs';
      }
      case ReplyLogAction.ZetaImport: {
        return 'Zeta Import';
      }
      default: {
        throw new RangeError(`Unknown ReplyLogAction: ${String(value)}`);
      }
    }
  },
});
