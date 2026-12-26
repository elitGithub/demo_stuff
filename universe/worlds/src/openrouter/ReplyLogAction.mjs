export const ReplyLogAction = Object.freeze({
  Play: 'play',
  Regenerate: 'regenerate',
  DirectorRepair: 'director_repair',
  DirectorGateReplan: 'director_gate_replan',
  ScribeUpdate: 'scribe_update',
  ScribeRepair: 'scribe_repair',
  ScribeTell: 'scribe_tell',
  PedantCheck: 'pedant_check',
  PedantRepair: 'pedant_repair',
  MuseSuggest: 'muse_suggest',
  MuseSuggestRepair: 'muse_suggest_repair',
  MuseReplyOptions: 'muse_reply_options',
  MuseReplyOptionsRepair: 'muse_reply_options_repair',
  MuseDiscuss: 'muse_discuss',
  MuseDiscussRepair: 'muse_discuss_repair',
  MuseRemindPlan: 'muse_remind_plan',
  MuseRemindPlanRepair: 'muse_remind_plan_repair',
  MuseRemindAnswer: 'muse_remind_answer',
  MuseRemindAnswerRepair: 'muse_remind_answer_repair',
  BookPass: 'book_pass',
  BookPassRepair: 'book_pass_repair',
  BrainRound: 'brain_round',
  BrainRoundRepair: 'brain_round_repair',
  BrainSummary: 'brain_summary',
  GenerateScenario: 'generate_scenario',
  GeneratePlayer: 'generate_player',
  GenerateCharacter: 'generate_character',
  RegenerateCharacterField: 'regenerate_character_field',
  GenerateEncounterConfig: 'generate_encounter_config',
  GenerateGlossary: 'generate_glossary',
  GenerateOpening: 'generate_opening',
  GenerateEncounterNpcs: 'generate_encounter_npcs',
  GenerateAvatar: 'generate_avatar',
  DraftScenePrompt: 'draft_scene_prompt',
  DraftScenePromptRepair: 'draft_scene_prompt_repair',
  GenerateSceneImage: 'generate_scene_image',
  ZetaImport: 'zeta_import',
  RefusalRetryNonExplicit: 'refusal_retry_non_explicit',
  RefusalFallback: 'refusal_fallback',
  ReasoningFallback: 'reasoning_fallback',
  DegenerateRetry: 'degenerate_retry',
  DegenerateFallback: 'degenerate_fallback',
  RegenerateBeat: 'regenerate_beat',
  WorldStateExtract: 'world_state_extract',
  WorldStateExtractRepair: 'world_state_extract_repair',
  WorldStateAudit: 'world_state_audit',
  WorldStateAuditRepair: 'world_state_audit_repair',
  WorldStateMigration: 'world_state_migration',
  WorldStateMigrationRepair: 'world_state_migration_repair',
  RelationshipRestructure: 'relationship_restructure',
  RelationshipRestructureRepair: 'relationship_restructure_repair',
  AllValues: Object.freeze([
    'play',
    'regenerate',
    'director_repair',
    'director_gate_replan',
    'scribe_update',
    'scribe_repair',
    'scribe_tell',
    'pedant_check',
    'pedant_repair',
    'muse_suggest',
    'muse_suggest_repair',
    'muse_reply_options',
    'muse_reply_options_repair',
    'muse_discuss',
    'muse_discuss_repair',
    'muse_remind_plan',
    'muse_remind_plan_repair',
    'muse_remind_answer',
    'muse_remind_answer_repair',
    'book_pass',
    'book_pass_repair',
    'brain_round',
    'brain_round_repair',
    'brain_summary',
    'generate_scenario',
    'generate_player',
    'generate_character',
    'regenerate_character_field',
    'generate_encounter_config',
    'generate_glossary',
    'generate_opening',
    'generate_encounter_npcs',
    'generate_avatar',
    'draft_scene_prompt',
    'draft_scene_prompt_repair',
    'generate_scene_image',
    'zeta_import',
    'refusal_retry_non_explicit',
    'refusal_fallback',
    'reasoning_fallback',
    'degenerate_retry',
    'degenerate_fallback',
    'regenerate_beat',
    'world_state_extract',
    'world_state_extract_repair',
    'world_state_audit',
    'world_state_audit_repair',
    'world_state_migration',
    'world_state_migration_repair',
    'relationship_restructure',
    'relationship_restructure_repair',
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
      case ReplyLogAction.DirectorRepair: {
        return 'Director Repair';
      }
      case ReplyLogAction.DirectorGateReplan: {
        return 'Director Gate Replan';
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
      case ReplyLogAction.PedantRepair: {
        return 'Pedant Repair';
      }
      case ReplyLogAction.MuseSuggest: {
        return 'Muse Suggest';
      }
      case ReplyLogAction.MuseSuggestRepair: {
        return 'Muse Suggest Repair';
      }
      case ReplyLogAction.MuseReplyOptions: {
        return 'Muse Reply Options';
      }
      case ReplyLogAction.MuseReplyOptionsRepair: {
        return 'Muse Reply Options Repair';
      }
      case ReplyLogAction.MuseDiscuss: {
        return 'Muse Discuss';
      }
      case ReplyLogAction.MuseDiscussRepair: {
        return 'Muse Discuss Repair';
      }
      case ReplyLogAction.MuseRemindPlan: {
        return 'Muse Remind Plan';
      }
      case ReplyLogAction.MuseRemindPlanRepair: {
        return 'Muse Remind Plan Repair';
      }
      case ReplyLogAction.MuseRemindAnswer: {
        return 'Muse Remind Answer';
      }
      case ReplyLogAction.MuseRemindAnswerRepair: {
        return 'Muse Remind Answer Repair';
      }
      case ReplyLogAction.BookPass: {
        return 'Book Pass';
      }
      case ReplyLogAction.BookPassRepair: {
        return 'Book Pass Repair';
      }
      case ReplyLogAction.BrainRound: {
        return 'Brain Round';
      }
      case ReplyLogAction.BrainRoundRepair: {
        return 'Brain Round Repair';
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
      case ReplyLogAction.GenerateAvatar: {
        return 'Generate Avatar';
      }
      case ReplyLogAction.DraftScenePrompt: {
        return 'Draft Scene Prompt';
      }
      case ReplyLogAction.DraftScenePromptRepair: {
        return 'Draft Scene Prompt Repair';
      }
      case ReplyLogAction.GenerateSceneImage: {
        return 'Generate Scene Image';
      }
      case ReplyLogAction.ZetaImport: {
        return 'Zeta Import';
      }
      case ReplyLogAction.RefusalRetryNonExplicit: {
        return 'Refusal Retry Non-Explicit';
      }
      case ReplyLogAction.RefusalFallback: {
        return 'Refusal Fallback';
      }
      case ReplyLogAction.ReasoningFallback: {
        return 'Reasoning Fallback';
      }
      case ReplyLogAction.DegenerateRetry: {
        return 'Degenerate Retry';
      }
      case ReplyLogAction.DegenerateFallback: {
        return 'Degenerate Fallback';
      }
      case ReplyLogAction.RegenerateBeat: {
        return 'Regenerate Beat';
      }
      case ReplyLogAction.WorldStateExtract: {
        return 'World-State Extract';
      }
      case ReplyLogAction.WorldStateExtractRepair: {
        return 'World-State Extract Repair';
      }
      case ReplyLogAction.WorldStateAudit: {
        return 'World-State Audit';
      }
      case ReplyLogAction.WorldStateAuditRepair: {
        return 'World-State Audit Repair';
      }
      case ReplyLogAction.WorldStateMigration: {
        return 'World-State Migration';
      }
      case ReplyLogAction.WorldStateMigrationRepair: {
        return 'World-State Migration Repair';
      }
      case ReplyLogAction.RelationshipRestructure: {
        return 'Relationship Restructure';
      }
      case ReplyLogAction.RelationshipRestructureRepair: {
        return 'Relationship Restructure Repair';
      }
      default: {
        throw new RangeError(`Unknown ReplyLogAction: ${String(value)}`);
      }
    }
  },
});
