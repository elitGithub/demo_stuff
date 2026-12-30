import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Clock } from '../engine/Clock.mjs';
import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { ProseDials } from '../engine/ProseDials.mjs';
import { AvatarImage } from './AvatarImage.mjs';
import { BuilderDraftStore } from './BuilderDraftStore.mjs';
import { CampaignModelSettings } from './CampaignModelSettings.mjs';
import { CampaignProtocolCopy } from './CampaignProtocolCopy.mjs';
import { CampaignRule } from './CampaignRule.mjs';
import { CampaignVisualStyle } from './CampaignVisualStyle.mjs';
import { CardEntryRules } from './CardEntryRules.mjs';
import { OpeningTurnParser } from '../engine/OpeningTurnParser.mjs';
import { ScribeAnswer } from '../scribe/ScribeAnswer.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { CharacterCard } from './CharacterCard.mjs';
import { CharacterTemplate } from './CharacterTemplate.mjs';
import { ConflictError } from './ConflictError.mjs';
import { EncounterConfig } from './EncounterConfig.mjs';
import { FindingExcerpt } from './FindingExcerpt.mjs';
import { LibraryStore } from './LibraryStore.mjs';
import { PlainObjectCheck } from './PlainObjectCheck.mjs';
import { RuleDefaults } from './RuleDefaults.mjs';
import { SceneStyleProfile } from './SceneStyleProfile.mjs';
import { SchemaUpgrades } from './SchemaUpgrades.mjs';
import { WorldDefaultPool } from './WorldDefaultPool.mjs';
import { WorldDefaults } from './WorldDefaults.mjs';
import { WorldStateEntityResolver } from './WorldStateEntityResolver.mjs';
import { WorldStateStore } from './WorldStateStore.mjs';
import { WorldTemplate } from './WorldTemplate.mjs';
import { AmbienceCadence } from './enums/AmbienceCadence.mjs';
import { AvatarToken } from './enums/AvatarToken.mjs';
import { BusyLevel } from './enums/BusyLevel.mjs';
import { CampaignType } from './enums/CampaignType.mjs';
import { CharacterTier } from './enums/CharacterTier.mjs';
import { ContentCeiling } from './enums/ContentCeiling.mjs';
import { CoverageReason } from './enums/CoverageReason.mjs';
import { DirectorInitiative } from './enums/DirectorInitiative.mjs';
import { EncounterNpcPresence } from './enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from './enums/EntityRefKind.mjs';
import { EntryAuthor } from './enums/EntryAuthor.mjs';
import { EntryKind } from './enums/EntryKind.mjs';
import { EntryState } from './enums/EntryState.mjs';
import { FindingKind } from './enums/FindingKind.mjs';
import { FindingStatus } from './enums/FindingStatus.mjs';
import { FlashbackMode } from './enums/FlashbackMode.mjs';
import { HookStatus } from './enums/HookStatus.mjs';
import { ImageModeration } from './enums/ImageModeration.mjs';
import { ImageSafetyTolerance } from './enums/ImageSafetyTolerance.mjs';
import { LoreCategory } from './enums/LoreCategory.mjs';
import { ProposalAction } from './enums/ProposalAction.mjs';
import { ProposalState } from './enums/ProposalState.mjs';
import { ProseDensity } from './enums/ProseDensity.mjs';
import { ProsePov } from './enums/ProsePov.mjs';
import { ProseTense } from './enums/ProseTense.mjs';
import { RefusalPolicy } from './enums/RefusalPolicy.mjs';
import { RelationshipFacetStatus } from './enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from './enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from './enums/RelationshipMilestoneWeight.mjs';
import { ReplyLength } from './enums/ReplyLength.mjs';
import { RoundCharacterState } from './enums/RoundCharacterState.mjs';
import { RoundState } from './enums/RoundState.mjs';
import { SceneSetting } from './enums/SceneSetting.mjs';
import { SceneStyle } from './enums/SceneStyle.mjs';
import { SceneType } from './enums/SceneType.mjs';
import { ShowTell } from './enums/ShowTell.mjs';
import { SpeakerType } from './enums/SpeakerType.mjs';
import { SpendStage } from './enums/SpendStage.mjs';
import { TimeOfDay } from './enums/TimeOfDay.mjs';
import { TurnMode } from './enums/TurnMode.mjs';
import { TurnRole } from './enums/TurnRole.mjs';
import { WorldStateVisibility } from './enums/WorldStateVisibility.mjs';

export class SqliteStore {
  static #MaxRepliesPerCharacter = 5;

  static Settings = Object.freeze({
    MaxCharacterQueryLength: 100,
    MaxGlossaryTermLength: 120,
    MaxGlossaryAliases: 20,
    MaxGlossaryDefinitionLength: 4000,
    MaxGlossaryDeepNotesLength: 4000,
    MaxGlossarySecretNotesLength: 2000,
    MaxKnowledgeDomains: 20,
    MaxKnowledgeDomainLength: 60,
    MaxGlossaryKnownBy: 50,
    MaxCharacterKnownGlossaryIds: 500,
    MaxCharacterKnownHiddenFeatures: 200,
    MaxGlossaryQueryLength: 100,
    CharacterRelationFields: Object.freeze({
      KnownGlossaryIds: 'knownGlossaryIds',
      KnownHiddenFeatureCharacterIds: 'knownHiddenFeatureCharacterIds',
    }),
    PragmaForeignKeysOnSql: 'PRAGMA foreign_keys = ON;',
    PragmaForeignKeysOffSql: 'PRAGMA foreign_keys = OFF;',
    PragmaForeignKeyCheckSql: 'PRAGMA foreign_key_check;',
    ForeignKeyCheckFailedMessage: 'Database upgrade failed foreign key integrity check.',
    SelectCharactersInCampaignSql: 'SELECT id FROM characters WHERE campaign_id = ? AND id IN (SELECT value FROM json_each(?))',
    SelectGlossaryEntriesInCampaignSql: 'SELECT id FROM glossary_entries WHERE campaign_id = ? AND id IN (SELECT value FROM json_each(?))',
    DeleteGlossaryKnowersByEntrySql: 'DELETE FROM glossary_entry_knowers WHERE glossary_entry_id = ?',
    DeleteGlossaryKnowersByCharacterSql: 'DELETE FROM glossary_entry_knowers WHERE character_id = ?',
    InsertGlossaryKnowerSql: 'INSERT INTO glossary_entry_knowers (glossary_entry_id, character_id) VALUES (?, ?)',
    DeleteHiddenKnowersBySubjectSql: 'DELETE FROM character_hidden_feature_knowers WHERE subject_character_id = ?',
    DeleteHiddenKnowersByKnowerSql: 'DELETE FROM character_hidden_feature_knowers WHERE knower_character_id = ?',
    InsertHiddenKnowerSql: 'INSERT INTO character_hidden_feature_knowers (subject_character_id, knower_character_id) VALUES (?, ?)',
    InsertIgnoreHiddenKnowerSql: 'INSERT OR IGNORE INTO character_hidden_feature_knowers (subject_character_id, knower_character_id) VALUES (?, ?)',
    SelectHiddenKnowersBySubjectsSql: `SELECT subject_character_id, knower_character_id
      FROM character_hidden_feature_knowers
      WHERE subject_character_id IN (SELECT value FROM json_each(?))
      ORDER BY subject_character_id ASC, knower_character_id ASC`,
    SelectHiddenSubjectsByKnowersSql: `SELECT knower_character_id, subject_character_id
      FROM character_hidden_feature_knowers
      WHERE knower_character_id IN (SELECT value FROM json_each(?))
      ORDER BY knower_character_id ASC, subject_character_id ASC`,
    SelectGlossaryByCharactersSql: `SELECT character_id, glossary_entry_id
      FROM glossary_entry_knowers
      WHERE character_id IN (SELECT value FROM json_each(?))
      ORDER BY character_id ASC, glossary_entry_id ASC`,
    SelectKnowersByGlossaryEntriesSql: `SELECT glossary_entry_id, character_id
      FROM glossary_entry_knowers
      WHERE glossary_entry_id IN (SELECT value FROM json_each(?))
      ORDER BY glossary_entry_id ASC, character_id ASC`,
    RelationMessages: Object.freeze({
      UnknownCharacterPrefix: 'Character does not belong to campaign: ',
      UnknownGlossaryPrefix: 'Glossary entry does not belong to campaign: ',
      SelfHiddenFeatureKnower: 'knownHiddenFeatureCharacterIds cannot include the character itself.',
      UnknownWizardCharacterPrefix: 'Unknown wizard character reference: ',
      DuplicatePresetTarget: 'presetRelationships must not resolve to duplicate targets for the same cast member.',
    }),
    MaxHookTextLength: 600,
    MaxHookConsequenceLength: 600,
    MaxHooksPerCampaign: 50,
    MultilineForbiddenPattern: WorldTemplate.Settings.MultilineForbiddenPattern,
    CrLfPattern: /\r\n?/g,
    LineSeparator: '\n',
    HookCodePrefix: 'H',
    HookCodePattern: /^H(\d+)$/,
    HookCreateKeys: Object.freeze(['text', 'status', 'consequence']),
    HookUpdateKeys: Object.freeze(['text', 'status', 'consequence']),
    WizardHookKeys: Object.freeze(['text']),
    HookIdField: 'hookId',
    HookFieldNames: Object.freeze({
      Text: 'text',
      Status: 'status',
      Consequence: 'consequence',
      HooksBefore: 'hooksBefore',
      NextHooks: 'nextHooks',
    }),
    GlossaryFieldNames: Object.freeze({
      Definition: 'definition',
      DeepNotes: 'deepNotes',
      KnowledgeDomains: 'knowledgeDomains',
      KnownBy: 'knownBy',
      SecretNotes: 'secretNotes',
    }),
    GlossaryContentRequiredError: 'At least one of definition, deepNotes, or secretNotes must be non-empty.',
    Transcript: Object.freeze({
      DefaultRadius: 2,
      MinRadius: 0,
      MaxRadius: 10,
      BeatBatchSize: 400,
      Placeholder: '?',
      PlaceholderJoin: ', ',
      Zero: 0,
      One: 1,
      NumberType: 'number',
      TurnIdField: 'turnId',
      RadiusTypeError: 'radius must be a number.',
      RadiusRangeError: 'radius must be an integer between 0 and 10.',
      SelectTargetTurnSql:
        'SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? AND id = ?',
      SelectPresentBeforeSql:
        'SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? AND flashback_id IS NULL AND seq < ? ORDER BY seq DESC LIMIT ?',
      SelectPresentAfterSql:
        'SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? AND flashback_id IS NULL AND seq > ? ORDER BY seq ASC LIMIT ?',
      SelectFlashbackBeforeSql:
        'SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? AND flashback_id = ? AND seq < ? ORDER BY seq DESC LIMIT ?',
      SelectFlashbackAfterSql:
        'SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? AND flashback_id = ? AND seq > ? ORDER BY seq ASC LIMIT ?',
      SelectAllTranscriptTurnsSql:
        'SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? ORDER BY seq ASC',
      SelectBeatsPrefixSql:
        'SELECT id, turn_id, seq, speaker_type, character_id, speaker_name, text, witness_ids_json, mind_packet_json, scene_line FROM beats WHERE turn_id IN (',
      SelectBeatsSuffixSql: ') ORDER BY turn_id ASC, seq ASC',
    }),
    HookMessages: Object.freeze({
      CapReached: 'Campaign has reached the maximum of 50 hooks.',
      HooksArrayType: 'hooks must be an array.',
      HookItemType: 'Each hook entry must be a string or plain object.',
    }),
    MaxNpcHandleLength: 48,
    MaxNpcNameLength: 80,
    MaxNpcFieldLength: 120,
    MaxNpcAppearanceLength: 600,
    MaxNpcStatusLength: 300,
    NpcActiveFlag: 1,
    NpcInactiveFlag: 0,
    BooleanType: 'boolean',
    GlossaryForbiddenPattern: WorldTemplate.Settings.GlossaryForbiddenPattern,
    NpcHandleFallback: 'npc',
    NpcHandlePattern: /^[a-z0-9-]+$/,
    NpcHandleSlugStripPattern: /[^a-z0-9]+/g,
    NpcHandleTrimHyphenPattern: /^-+|-+$/g,
    BinaryFlagPattern: /^[01]$/,
    NarratorSpeakerName: 'Narrator',
    EmptyJsonArray: '[]',
    EmptyText: '',
    SecretPremiseKey: 'secretPremise',
    SecretPremiseStringError: 'secretPremise must be a string.',
    MaxProseSampleLength: 2000,
    MaxWorldDirectionLength: 2000,
    MaxContentGuidanceLength: 2000,
    WorldDirectionKey: 'worldDirection',
    ProseContentGuidanceKey: 'proseContentGuidance',
    DirectorContentGuidanceKey: 'directorContentGuidance',
    GuidanceMessages: Object.freeze({
      WorldDirectionString: 'worldDirection must be a string.',
      WorldDirectionLength: 'worldDirection must be at most 2000 characters.',
      WorldDirectionChars: 'worldDirection must not contain NUL or control characters.',
      MustBeNullOrStringSuffix: ' must be null or a string.',
      MaxLengthPrefix: ' must be at most ',
      MaxLengthSuffix: ' characters.',
      ControlCharsSuffix: ' must not contain NUL or control characters.',
    }),
    ProseSampleForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/,
    ProseKeys: Object.freeze({
      ReplyLength: 'replyLength',
      ProsePov: 'prosePov',
      ProseTense: 'proseTense',
      ProseSample: 'proseSample',
      StyleAnchor: 'styleAnchor',
      ProseDensity: 'proseDensity',
      VocabularyRegister: 'vocabularyRegister',
      ShowTell: 'showTell',
      PovTightness: 'povTightness',
      GenreFlavor: 'genreFlavor',
      AvoidWords: 'avoidWords',
      SessionFocus: 'sessionFocus',
      ContentCeiling: 'contentCeiling',
      RefusalPolicy: 'refusalPolicy',
      DirectorInitiative: 'directorInitiative',
    }),
    ProseDefaults: Object.freeze({
      replyLength: ReplyLength.Default,
      prosePov: ProsePov.Default,
      proseTense: ProseTense.Default,
      proseSample: '',
      ...ProseDials.defaultValues(),
      contentCeiling: ContentCeiling.Default,
      refusalPolicy: RefusalPolicy.Default,
      directorInitiative: DirectorInitiative.Default,
    }),
    ProseMessages: Object.freeze({
      ProseSampleString: 'proseSample must be a string.',
      ProseSampleWellFormed: 'proseSample must be well-formed text.',
      ProseSampleLength: 'proseSample must be at most 2000 characters.',
      ProseSampleChars: 'proseSample must not contain NUL or control characters.',
      ContentCeilingInvalid: 'contentCeiling must be a valid ContentCeiling.',
      RefusalPolicyInvalid: 'refusalPolicy must be a valid RefusalPolicy.',
      DirectorInitiativeInvalid: 'directorInitiative must be a valid DirectorInitiative.',
    }),
    GlossaryCursorKeys: Object.freeze(['alwaysActive', 'position', 'id']),
    EncounterNpcCursorKeys: Object.freeze(['presenceRank', 'introducedTurnSeq', 'id']),
    EncounterNpcPresenceRankPattern: /^[012]$/,
    EncounterNpcPresenceRankSql: "CASE presence WHEN 'active' THEN 2 WHEN 'remote' THEN 1 ELSE 0 END",
    UserTurnUpdateKeys: Object.freeze(['sceneNumber', 'witnessIds', 'beatUpdates']),
    BeatWitnessUpdateKeys: Object.freeze(['beatId', 'witnessIds', 'sceneLine']),
    UserTurnUpdateMessages: Object.freeze({
      Label: 'userTurnUpdate',
      WitnessIdsField: 'userTurnUpdate.witnessIds',
      BeatUpdateLabel: 'userTurnUpdate.beatUpdates entry',
      BeatIdField: 'userTurnUpdate.beatUpdates[].beatId',
      BeatWitnessIdsField: 'userTurnUpdate.beatUpdates[].witnessIds',
      BeatSceneLineField: 'userTurnUpdate.beatUpdates[].sceneLine',
      SceneNumberInvalid: 'userTurnUpdate.sceneNumber must be a positive integer.',
      BeatUpdatesEmpty: 'userTurnUpdate.beatUpdates must be a non-empty array.',
      DuplicateBeatId: 'userTurnUpdate.beatUpdates must not contain duplicate beatId values.',
      CoverageMismatch: 'userTurnUpdate.beatUpdates must cover every beat of the target user turn.',
    }),
    GlossaryAllowedKeys: Object.freeze([
      'term',
      'aliases',
      'definition',
      'deepNotes',
      'knowledgeDomains',
      'knownBy',
      'category',
      'secretNotes',
      'alwaysActive',
      'worldDefaultHeading',
    ]),
    NpcCreateKeys: Object.freeze([
      'handle',
      'name',
      'species',
      'gender',
      'age',
      'appearance',
      'role',
      'demeanor',
      'status',
      'manner',
      'wants',
      'limit',
      'knowledgeDomains',
      'active',
      'presence',
    ]),
    NpcUpdateKeys: Object.freeze([
      'name',
      'species',
      'gender',
      'age',
      'appearance',
      'role',
      'demeanor',
      'status',
      'manner',
      'wants',
      'limit',
      'knowledgeDomains',
      'active',
      'presence',
    ]),
    WizardAllowedKeys: Object.freeze([
      'campaignType',
      'title',
      'premise',
      'secretPremise',
      'styleNotes',
      'worldDirection',
      'proseContentGuidance',
      'directorContentGuidance',
      'replyLength',
      'prosePov',
      'proseTense',
      'proseSample',
      ...ProseDials.Settings.DialKeys,
      'contentCeiling',
      'refusalPolicy',
      'directorInitiative',
      'encounterConfig',
      'encounterPublicOdds',
      'encounterPrivateOdds',
      'scribeInterval',
      'brainAutoApply',
      'timeRollOdds',
      'autoAdvanceClock',
      'sceneState',
      'player',
      'cast',
      'glossary',
      'hooks',
      'openingMessage',
      'openingEncounterNpcs',
      'openingTurns',
      'ruleToggles',
      'draftId',
      'visualStyle',
      CampaignModelSettings.Settings.ModelsKey,
      CampaignModelSettings.Settings.SamplingKey,
      'worldDefault',
      'worldDefaultExplicit',
      'worldDefaultVariants',
      'ambienceCadence',
      'streetLifePools',
    ]),
    WorldDefaultKey: 'worldDefault',
    WorldDefaultExplicitKey: 'worldDefaultExplicit',
    WorldDefaultVariantsKey: 'worldDefaultVariants',
    WorldDefaultExplicitTypeError: 'worldDefaultExplicit must be a boolean.',
    WorldDefaultExplicitRequiresSetError: 'worldDefaultExplicit requires a worldDefault set.',
    AmbienceCadenceKey: 'ambienceCadence',
    StreetLifePoolsKey: 'streetLifePools',
    AmbienceCadenceTypeError: 'ambienceCadence must be a string.',
    AmbienceCadenceInvalidError: 'ambienceCadence must be a valid AmbienceCadence.',
    UpdateCampaignStreetLifePoolsSql: 'UPDATE campaigns SET street_life_pools_json = ?, scene_state_json = ?, updated_at = ? WHERE id = ?',
    UpdateCampaignWorldDefaultSql: 'UPDATE campaigns SET world_default = ?, world_default_explicit = ?, updated_at = ? WHERE id = ?',
    CopyWorldDefaultsOptionKeys: Object.freeze(['worldDefault', 'worldDefaultExplicit']),
    CopyWorldDefaultsOptionsMessage: 'copyWorldDefaults options must be a plain object with only allowed keys: worldDefault, worldDefaultExplicit.',
    CopyWorldDefaultsKeyTypeMessage: 'worldDefault must be a string.',
    EmptyFrozenArray: Object.freeze([]),
    SceneAmbienceFields: Object.freeze({
      DealtStreetLife: 'sceneState.dealtStreetLife',
      AmbienceDeck: 'sceneState.ambienceDeck',
      LastTurnAmbience: 'sceneState.lastTurnAmbience',
    }),
    PlaceTypeTypeError: 'sceneState.placeType must be null or a string.',
    PlaceTypeWellFormedError: 'sceneState.placeType must be well-formed text.',
    PlaceTypeForbiddenError: 'sceneState.placeType must not contain <, >, |, or control characters.',
    PlaceTypeLengthError: 'sceneState.placeType must be at most 60 characters.',
    PlaceTypeNoneError: 'sceneState.placeType must not be "none".',
    MustBeArraySuffix: ' must be an array.',
    MustContainStringsSuffix: ' must contain strings.',
    StrokeListMaxSuffix: ' must contain at most 50 entries.',
    StrokeWellFormedSuffix: ' entries must be well-formed text.',
    StrokeForbiddenSuffix: ' entries must not contain <, >, or control characters.',
    StrokeLengthSuffix: ' entries must be at most 240 characters.',
    CreateCampaignOptionKeys: Object.freeze(['copyWorldDefaults']),
    CreateCampaignOptionsMessage: 'createCampaign options must be a plain object with no key but copyWorldDefaults.',
    CopyWorldDefaultsTypeMessage: 'copyWorldDefaults must be a boolean.',
    SelectWorldDefaultGlossaryRowsSql: 'SELECT id, world_default_heading, definition FROM glossary_entries WHERE campaign_id = ? AND world_default_heading IS NOT NULL',
    UpdateGlossaryDefinitionSql: 'UPDATE glossary_entries SET definition = ?, updated_at = ? WHERE id = ? AND campaign_id = ?',
    SelectGlossaryTermsSql: 'SELECT id, term FROM glossary_entries WHERE campaign_id = ?',
    ResetWorldDefaultOptionKeys: Object.freeze(['variantKey']),
    ResetWorldDefaultOptionsMessage: 'resetWorldDefaultEntry options must be a plain object with no key but variantKey.',
    NoWorldDefaultMessage: 'The campaign has no world default set.',
    NoWorldDefaultHeadingMessage: 'The lore entry stands for no world default heading.',
    UnknownCampaignHeadingMessage: 'The campaign\'s world default set has no heading for this entry.',
    VariantRequiredMessage: 'This world default heading has versions; variantKey is required.',
    WizardRuleTogglesField: 'ruleToggles',
    WizardDraftIdControlPattern: /\p{Cc}/u,
    WizardDraftIdTypeError: 'draftId must be null or a string.',
    WizardDraftIdEmptyError: 'draftId must be a non-empty string.',
    WizardDraftIdControlError: 'draftId must not contain control characters.',
    DeleteBuilderDraftSql: 'DELETE FROM campaign_builder_drafts WHERE id = ?',
    TimeRollOddsField: 'timeRollOdds',
    AutoAdvanceClockField: 'autoAdvanceClock',
    AutoAdvanceClockTypeError: 'autoAdvanceClock must be a boolean.',
    EncounterNpcPresenceField: 'encounterNpcPresence',
    MaxBatchNpcPresenceUpdates: 200,
    EncounterNpcPresenceEntryKeys: Object.freeze(['id', 'presence']),
    EncounterNpcPresenceLabel: 'encounterNpcPresence entry',
    EncounterNpcPresenceIdField: 'encounterNpcPresence[].id',
    EncounterNpcPresenceMessages: Object.freeze({
      NotArray: 'encounterNpcPresence must be an array.',
      TooMany: 'encounterNpcPresence must contain at most 200 entries.',
      DuplicateId: 'encounterNpcPresence must not contain duplicate id values.',
      InvalidPresence: 'encounterNpcPresence[].presence must be active, remote, or departed.',
      NotFoundPrefix: 'Encounter NPC does not belong to campaign: ',
    }),
    SelectEncounterNpcPresenceSql: 'SELECT id, presence, left_turn_seq FROM encounter_npcs WHERE campaign_id = ? AND id = ?',
    SelectMaxTurnSeqSql: 'SELECT COALESCE(MAX(seq), 0) AS max_seq FROM turns WHERE campaign_id = ?',
    UpdateEncounterNpcPresenceSql: 'UPDATE encounter_npcs SET active = ?, presence = ?, left_turn_seq = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
    ZeroValue: 0,
    DefaultSlotMinutes: 0,
    StepOne: 1,
    MaxSceneDayOfWeekLength: 32,
    MaxSceneFacts: 20,
    MinSceneFactKeyLength: 1,
    MaxSceneFactKeyLength: 40,
    MaxSceneFactTextLength: 200,
    SceneFactKeys: Object.freeze(['key', 'text']),
    SceneFactKeyForbiddenPattern: /[\p{Cc}<>:]/u,
    MaxWizardOpeningTurns: 50,
    MaxWizardOpeningNpcs: 30,
    WizardOpeningTurnKeys: Object.freeze(['role', 'text']),
    WizardOpeningNpcKeys: Object.freeze([
      'handle',
      'name',
      'species',
      'gender',
      'age',
      'appearance',
      'role',
      'demeanor',
      'status',
      'manner',
      'wants',
      'limit',
      'knowledgeDomains',
      'active',
      'presence',
    ]),
    WizardPlayerKeys: Object.freeze([
      'slug',
      'name',
      'aliases',
      'tier',
      'modelOverride',
      'card',
      'knowledgeDomains',
      'knownHiddenFeatureCharacterIds',
      'avatarToken',
      'avatarInitials',
      'sourceTemplateId',
    ]),
    WizardCastKeys: Object.freeze([
      'slug',
      'name',
      'aliases',
      'tier',
      'modelOverride',
      'card',
      'knowledgeDomains',
      'knownHiddenFeatureCharacterIds',
      'avatarToken',
      'avatarInitials',
      'present',
      'lorebookEntries',
      'presetRelationships',
      'sourceTemplateId',
    ]),
    WizardCampaignFields: Object.freeze([
      'campaignType',
      'premise',
      'secretPremise',
      'styleNotes',
      'worldDirection',
      'proseContentGuidance',
      'directorContentGuidance',
      'replyLength',
      'prosePov',
      'proseTense',
      'proseSample',
      ...ProseDials.Settings.DialKeys,
      'contentCeiling',
      'refusalPolicy',
      'directorInitiative',
      'encounterConfig',
      'encounterPublicOdds',
      'encounterPrivateOdds',
      'scribeInterval',
      'brainAutoApply',
      'timeRollOdds',
      'autoAdvanceClock',
      'sceneState',
      'visualStyle',
      CampaignModelSettings.Settings.ModelsKey,
      CampaignModelSettings.Settings.SamplingKey,
      'worldDefault',
      'worldDefaultExplicit',
      'ambienceCadence',
      'streetLifePools',
    ]),
    WizardCharacterOptionalFields: Object.freeze([
      'aliases',
      'tier',
      'modelOverride',
      'card',
      'knowledgeDomains',
      'knownHiddenFeatureCharacterIds',
      'avatarToken',
      'avatarInitials',
      'sourceTemplateId',
    ]),
    WizardLorebookEntryKeys: Object.freeze(['kind', 'about', 'text']),
    SoloMessages: Object.freeze({
      CampaignTypeImmutable: 'campaignType cannot be changed after creation.',
      GlossaryDuplicateTerm: 'Glossary term already exists in this campaign.',
      NpcIdentityRequired: 'At least one of name, species, or appearance must be non-empty.',
      ReservedNarratorSlug: 'Character slug "narrator" is reserved.',
      ReservedNarratorName: 'Character name "Narrator" is reserved.',
      FiledFactIdsRejected: 'card.filedFactIds is not accepted from clients.',
      WizardSceneIdsNotAllowed: 'Wizard sceneState.presentIds and sceneState.remoteIds must be empty.',
      OpeningExclusive: 'openingMessage and openingTurns cannot both be non-empty.',
      OpeningTurnsLimit: 'openingTurns must contain at most 50 entries.',
      OpeningNpcsLimit: 'openingEncounterNpcs must contain at most 30 entries.',
      NpcActiveTypeError: 'encounter NPC active must be a boolean.',
      NpcPresenceInvalid: 'encounter NPC presence must be active, remote, or departed.',
      NpcPresenceActiveConflict: 'encounter NPC active conflicts with presence.',
      NpcFilterActiveType: 'active must be null or a boolean.',
      NpcFilterPresenceInvalid: 'presence must be null or a valid EncounterNpcPresence.',
      NpcFilterMutualExclusion: 'Cannot filter encounter NPCs by both active and presence.',
    }),
    RegenerableKindPair: 'pair',
    RegenerableKindStandaloneEncounter: 'standalone_encounter',
    StandaloneEncounterModeError: 'Standalone assistant turn mode must be encounter.',
    ProtocolMessages: Object.freeze({
      RuleSwitchesLabel: 'ruleSwitches',
      RuleSwitchType: 'ruleSwitches values must be booleans.',
      RuleItemLabel: 'rules item',
      RuleUnknown: 'Rule is not in this campaign: ',
      RuleNothingToChange: 'Each rule edit needs enabled or text.',
      RuleEnabledType: 'enabled must be a boolean.',
      RuleTextType: 'text must be a string.',
      RuleTextEmpty: 'Rule text cannot be empty. Switch the rule off instead.',
      SceneStylesLabel: 'sceneStyles',
      SceneStyleProfilesLabel: 'sceneStyleProfiles',
      SettingsPatchLabel: 'Settings patch',
      CampaignPayloadLabel: 'Campaign payload',
      CampaignPatchLabel: 'Campaign patch',
      SceneStylesAndProfilesMutualExclusion: 'Cannot provide both sceneStyles and sceneStyleProfiles in the same update.',
    }),
    SettingsAllowedKeys: Object.freeze([
      'models',
      CampaignModelSettings.Settings.SamplingKey,
      'sceneStyles',
      'sceneStyleProfiles',
      'publicOdds',
      'privateOdds',
      'scribeInterval',
      'pedantEnabled',
      'dailyWarnUsd',
      'maxRepliesPerCharacter',
      'replyReserve',
      'brainRoundTurns',
      'brainRoundAutoApply',
      'soloDirectorHistoryTurns',
      'bookPassInterval',
      'avatarImageModel',
      'sceneImageModel',
      'imageModeration',
      'imageSafetyTolerance',
    ]),
    CreateCampaignAllowedKeys: Object.freeze([
      'title',
      'premise',
      'secretPremise',
      'styleNotes',
      'worldDirection',
      'proseContentGuidance',
      'directorContentGuidance',
      'replyLength',
      'prosePov',
      'proseTense',
      'proseSample',
      ...ProseDials.Settings.DialKeys,
      'contentCeiling',
      'refusalPolicy',
      'directorInitiative',
      'campaignType',
      'encounterConfig',
      'encounterPublicOdds',
      'encounterPrivateOdds',
      'scribeInterval',
      'brainAutoApply',
      'timeRollOdds',
      'autoAdvanceClock',
      'sceneState',
      'ruleSwitches',
      CampaignModelSettings.Settings.ModelsKey,
      CampaignModelSettings.Settings.SamplingKey,
      'visualStyle',
      'worldDefault',
      'worldDefaultExplicit',
      'worldDefaultVariants',
      'ambienceCadence',
      'streetLifePools',
    ]),
    RuleEditKeys: Object.freeze([
      CampaignRule.Settings.FieldNames.RuleId,
      CampaignRule.Settings.FieldNames.Enabled,
      CampaignRule.Settings.FieldNames.Text,
    ]),
    SelectCampaignRulesSql: `SELECT rule_id, title, stages_json, style, text, enabled, text_customized, position
                             FROM campaign_rules
                             WHERE campaign_id = ?
                             ORDER BY position, rule_id`,
    SelectCampaignStylesSql: `SELECT style, text, customized, prose_density, show_tell, prose_sample
                              FROM campaign_scene_styles
                              WHERE campaign_id = ?`,
    UpdateCampaignRuleSql: `UPDATE campaign_rules
      SET enabled = COALESCE(?, enabled),
          text = COALESCE(?, text),
          text_customized = COALESCE(?, text_customized),
          updated_at = ?
      WHERE campaign_id = ? AND rule_id = ?`,
    UpsertCampaignStyleSql: `INSERT INTO campaign_scene_styles (
      campaign_id, style, text, customized, prose_density, show_tell, prose_sample, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'inherit', 'inherit', '', ?, ?)
    ON CONFLICT(campaign_id, style) DO UPDATE SET
      text = excluded.text,
      customized = excluded.customized,
      updated_at = excluded.updated_at`,
    UpsertCampaignStyleProfileSql: `INSERT INTO campaign_scene_styles (
      campaign_id, style, text, customized, prose_density, show_tell, prose_sample, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(campaign_id, style) DO UPDATE SET
      text = excluded.text,
      customized = excluded.customized,
      prose_density = excluded.prose_density,
      show_tell = excluded.show_tell,
      prose_sample = excluded.prose_sample,
      updated_at = excluded.updated_at`,
    BrainRoundTurnsMin: 10,
    BrainRoundTurnsDefault: 50,
    BrainRoundAutoApplyKey: 'brainRoundAutoApply',
    BrainRoundAutoApplyDefault: true,
    BrainRoundAutoApplyTypeError: 'brainRoundAutoApply must be a boolean.',
    BrainAutoApplyField: 'brainAutoApply',
    BrainAutoApplyTypeError: 'brainAutoApply must be null or a boolean.',
    RowIdField: 'rowId',
    CharacterIdField: 'characterId',
    SummaryIdField: 'summaryId',
    TextField: 'text',
    SpendIdField: 'spendId',
    ReadTurnsField: 'readTurns',
    SummarisedTurnsField: 'summarisedTurns',
    SkippedTurnsField: 'skippedTurns',
    DroppedTagsField: 'droppedTags',
    SoloDirectorHistoryTurnsKey: 'soloDirectorHistoryTurns',
    SoloDirectorHistoryTurnsDefault: 24,
    SoloDirectorHistoryTurnsMin: 2,
    SoloDirectorHistoryTurnsMax: 100,
    BookPassIntervalKey: 'bookPassInterval',
    BookPassIntervalDefault: 1,
    BookPassIntervalMin: 0,
    BookPassIntervalMax: 50,
    SceneNumberError: 'sceneNumber must be a non-negative integer.',
    RepairSpendIdField: 'repairSpendId',
    UpdateScribeBookPassSceneSql: 'UPDATE scribe_books SET last_book_pass_scene = ?, updated_at = ? WHERE campaign_id = ?',
    ClampScribeBookPassSceneSql: 'UPDATE scribe_books SET last_book_pass_scene = MIN(last_book_pass_scene, ?), updated_at = ? WHERE campaign_id = ?',
    LikeEscapeChar: '\\',
    ControlCharPattern: /\p{Cc}/u,
    EntryListKindOrder: Object.freeze([EntryKind.Direction, ...CardEntryRules.Settings.RequestOrder]),
    EntryListStates: Object.freeze([EntryState.Current, EntryState.Retired]),
    DigitsPattern: /^\d+$/,
    EntryListCursorKeys: Object.freeze(['characterId', 'state', 'kindRank', 'position']),
    EntryHistoryCursorKeys: Object.freeze(['entryId', 'depth']),
    BrainCharacterCursorKeys: Object.freeze(['name', 'id']),
    BrainSummaryCursorKeys: Object.freeze(['characterId', 'fromSeq']),
    BrainProposalCursorKeys: Object.freeze(['name', 'createdAt', 'id']),
    BrainReviewCursorKeys: Object.freeze(['name', 'position', 'id']),
    EntryMessages: Object.freeze({
      PayloadNotObject: 'Entry payload must be an object.',
      CharacterIdsNotArray: 'characterIds must be an array.',
      UnknownKind: 'kind is not a known entry kind.',
      BadListState: 'state must be "current" or "retired".',
      BadCursor: 'Invalid pagination cursor.',
      PlayerHasNoLorebook: 'The player character has no lorebook.',
      NotCurrent: 'This entry is not current.',
      NotRetired: 'This entry is not retired.',
      /**
       * @param {string} characterName
       * @returns {string}
       */
      statusTaken(characterName) {
        return `${characterName} already has a status entry.`;
      },
      /**
       * @param {string} fact
       * @returns {string}
       */
      editThatOne(fact) {
        return `${fact} Edit that one.`;
      },
    }),
    RelationshipProposalActions: Object.freeze([
      ProposalAction.RelRoot,
      ProposalAction.RelFacetAdd,
      ProposalAction.RelFacetUpdate,
      ProposalAction.RelFacetFade,
      ProposalAction.RelMilestone,
    ]),
    RelationshipCurrentTextSeparator: ' | ',
    ProposalApplyRank: Object.freeze({
      [ProposalAction.RelRoot]: 0,
      [ProposalAction.RelFacetAdd]: 1,
      [ProposalAction.RelFacetUpdate]: 2,
      [ProposalAction.RelFacetFade]: 3,
      [ProposalAction.RelMilestone]: 4,
    }),
    DefaultProposalApplyRank: 5,
    SelectPendingSiblingRootsSql:
      'SELECT payload_json FROM brain_proposals WHERE campaign_id = ? AND character_id = ? AND state = ? AND action = ?',
    SelectAcceptAllProposalsSql: `SELECT * FROM brain_proposals
      WHERE campaign_id = ? AND state = ? AND id IN (SELECT value FROM json_each(?))
      ORDER BY CASE action
        WHEN ? THEN 0
        WHEN ? THEN 1
        WHEN ? THEN 2
        WHEN ? THEN 3
        WHEN ? THEN 4
        ELSE 5
      END ASC, created_at ASC, id ASC`,
    BrainMessages: Object.freeze({
      RoundRunning: 'A brain round is already running for this campaign.',
      AppStopped: 'The app stopped during this round.',
      BadEndState: 'state must be "done" or "interrupted".',
      CharactersNotArray: 'characters must be a non-empty array.',
      DraftNotBoolean: 'draft must be a boolean.',
      ProposalsNotArray: 'proposals must be an array.',
      UnknownAction: 'action is not a known proposal action.',
      ReadRangeInvalid: 'readFromSeq and readToSeq must both be null or both be positive integers in order.',
      TruncatedNotBoolean: 'truncated must be a boolean.',
      SummaryRangeInvalid: 'fromSeq and toSeq must be positive integers in order.',
      SummarySceneNumberInvalid: 'sceneNumber must be null or a positive integer.',
      TurnCountInvalid: 'turnCount must be a positive integer.',
      AutoApplyNotBoolean: 'autoApply must be a boolean.',
      AlreadyDecided: 'This proposal has already been decided.',
      EntryChanged: 'This entry changed since the round ran.',
      FieldFilled: 'This field has been filled in since the round ran.',
      ProtectedField: 'This card field cannot be changed by a brain round.',
      TextNotString: 'text must be a string or null.',
      BondNotString: 'bond must be a string or null.',
      TemperatureNotString: 'temperature must be a string or null.',
      RelationshipMissing: 'This relationship no longer exists.',
      FacetMissing: 'This relationship feeling no longer exists.',
      RelationshipPinned: 'This relationship is pinned and cannot be changed by a brain round.',
      FacetPinned: 'This relationship feeling is pinned and cannot be changed by a brain round.',
      FacetAlreadyFaded: 'This relationship feeling has already faded.',
      InvalidRelationshipPayload: 'Relationship proposal payload is invalid.',
      ChangedTurnsNotArray: 'turns must be a non-empty array.',
      ChangedTurnNotObject: 'each turn must be an object with seq and witnessIds.',
      ChangedTurnSeqInvalid: 'turn seq must be a positive integer.',
      WitnessIdsNotArray: 'witnessIds must be an array.',
      WitnessIdInvalid: 'witnessIds must contain only non-empty strings.',
      RemovedNotBoolean: 'removed must be a boolean.',
      ProposalIdsNotArray: 'proposalIds must be a non-empty array of distinct non-empty strings.',
      /**
       * @param {string} characterName
       * @returns {string}
       */
      noLongerMain(characterName) {
        return `${characterName} is no longer a main character in play.`;
      },
      /**
       * @param {string} characterName
       * @returns {string}
       */
      turnChangedDuringRound(characterName) {
        return `A turn changed while ${characterName}'s round was running. Run it again.`;
      },
    }),
    ReportedOpenRowSql: `EXISTS (
      SELECT 1 FROM json_each(?) AS reported
      WHERE json_extract(reported.value, '$.characterId') = brain_round_characters.character_id
        AND (
          (json_extract(reported.value, '$.seq') > brain_round_characters.from_seq
            AND json_extract(reported.value, '$.seq') <= brain_round_characters.to_seq)
          OR EXISTS (
            SELECT 1 FROM brain_summaries
            WHERE brain_summaries.character_id = brain_round_characters.character_id
              AND brain_summaries.campaign_id = brain_rounds.campaign_id
              AND json_extract(reported.value, '$.seq') >= brain_summaries.from_seq
              AND json_extract(reported.value, '$.seq') <= brain_summaries.to_seq
          )
        )
    )`,
    AttachSpendToFailedRowSql: `UPDATE brain_round_characters
      SET spend_id = COALESCE(spend_id, ?), repair_spend_id = COALESCE(repair_spend_id, ?)
      WHERE id = ? AND state = ?
        AND ((? IS NOT NULL AND spend_id IS NULL) OR (? IS NOT NULL AND repair_spend_id IS NULL))`,
    UndeliveredSummaryIdsSql: `SELECT brain_summaries.id AS id FROM brain_summaries
      WHERE brain_summaries.character_id = ?
        AND brain_summaries.stale = 0
        AND brain_summaries.updated_at > brain_summaries.created_at
        AND NOT EXISTS (
          SELECT 1 FROM brain_round_characters
          WHERE brain_round_characters.character_id = brain_summaries.character_id
            AND brain_round_characters.state = ?
            AND brain_round_characters.finished_at >= brain_summaries.updated_at
        )
      ORDER BY brain_summaries.from_seq ASC`,
    ReportedDoneRowSql: `EXISTS (
      SELECT 1 FROM json_each(?) AS reported
      WHERE json_extract(reported.value, '$.characterId') = brain_round_characters.character_id
        AND json_extract(reported.value, '$.seq') >= brain_round_characters.read_from_seq
        AND json_extract(reported.value, '$.seq') <= brain_round_characters.read_to_seq
    )`,
    ReportedSummarySql: `EXISTS (
      SELECT 1 FROM json_each(?) AS reported
      WHERE json_extract(reported.value, '$.characterId') = brain_summaries.character_id
        AND json_extract(reported.value, '$.seq') >= brain_summaries.from_seq
        AND json_extract(reported.value, '$.seq') <= brain_summaries.to_seq
    )`,
    CampaignRoundIdsSql: '(SELECT id FROM brain_rounds WHERE campaign_id = ?)',
    OneSeq: 1,
    NoRows: 0,
    FirstSeq: 1,
    CampaignIdField: 'campaignId',
    DismissAllOpenFindingsSql: 'UPDATE findings SET status = ? WHERE campaign_id = ? AND status = ?',
    ListOpenFindingsForTurnSql: 'SELECT * FROM findings WHERE campaign_id = ? AND turn_id = ? AND status = ? ORDER BY created_at ASC, id ASC',
    HistoryChainSql: `WITH RECURSIVE chain(entry_id, depth) AS (
      SELECT replaces_entry_id, 1 FROM card_entries WHERE id = ? AND replaces_entry_id IS NOT NULL
      UNION ALL
      SELECT earlier.replaces_entry_id, chain.depth + 1
      FROM chain JOIN card_entries AS earlier ON earlier.id = chain.entry_id
      WHERE earlier.replaces_entry_id IS NOT NULL
    )`,
    WitnessedTurnsSql: `FROM turns
      WHERE turns.campaign_id = ?
        AND turns.seq > ?
        AND turns.seq <= COALESCE(?, turns.seq)
        AND EXISTS (
          SELECT 1 FROM beats JOIN json_each(beats.witness_ids_json) AS witness
          WHERE beats.turn_id = turns.id AND witness.value = ?
        )`,
    FailRoundCharacterSql: 'UPDATE brain_round_characters SET state = ?, message = ?, spend_id = ?, repair_spend_id = ?, finished_at = ? WHERE id = ?',
    BrainCastSql: 'FROM characters c LEFT JOIN character_avatars ca ON ca.character_id = c.id WHERE c.campaign_id = ? AND c.archived = 0 AND c.tier = ? AND c.is_player = 0',
    BrainCastOrderSql: 'ORDER BY c.name ASC, c.id ASC',
    CharacterSelectFromSql: `SELECT c.*, ca.updated_at AS avatar_updated_at, ca.prompt AS avatar_prompt
      FROM characters c
      LEFT JOIN character_avatars ca ON ca.character_id = c.id`,
    SelectCharacterAvatarSql: `SELECT ca.character_id, ca.mime_type, ca.image_blob, ca.prompt, ca.updated_at
      FROM character_avatars ca
      JOIN characters c ON c.id = ca.character_id
      WHERE c.campaign_id = ? AND c.id = ?`,
    UpsertCharacterAvatarSql: `INSERT INTO character_avatars (character_id, mime_type, image_blob, prompt, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(character_id) DO UPDATE SET
        mime_type = excluded.mime_type,
        image_blob = excluded.image_blob,
        prompt = excluded.prompt,
        updated_at = excluded.updated_at`,
    DeleteCharacterAvatarSql: 'DELETE FROM character_avatars WHERE character_id = ?',
    SelectCharacterIdInCampaignSql: 'SELECT id FROM characters WHERE campaign_id = ? AND id = ?',
    SourceTemplateIdField: 'sourceTemplateId',
    SelectCharacterTemplateExistsSql: 'SELECT id FROM character_templates WHERE id = ?',
    UnknownSourceTemplatePrefix: 'Character template not found: ',
    AvatarImageModelKey: 'avatarImageModel',
    AvatarImageModelStringError: 'avatarImageModel must be a string.',
    AvatarImageModelControlCharError: 'avatarImageModel must not contain CR, LF, or NUL characters.',
    SceneImageModelKey: 'sceneImageModel',
    SceneImageModelStringError: 'sceneImageModel must be a string.',
    SceneImageModelControlCharError: 'sceneImageModel must not contain CR, LF, or NUL characters.',
    ImageModerationKey: 'imageModeration',
    ImageModerationTypeError: 'imageModeration must be null or a string.',
    ImageModerationRangeError: 'imageModeration must be "auto" or "low".',
    ImageSafetyToleranceKey: 'imageSafetyTolerance',
    ImageSafetyToleranceTypeError: 'imageSafetyTolerance must be null or a number.',
    ImageSafetyToleranceRangeError: 'imageSafetyTolerance must be an integer from 0 to 6.',
    NumberType: 'number',
    VisualStyleKey: 'visualStyle',
    AvatarImageModelControlPattern: /[\r\n\0]/,
    AvatarBlobTypeError: 'imageBlob must be a Buffer or Uint8Array.',
    AvatarPayloadObjectError: 'Avatar payload must be an object.',
    AvatarBlobEmptyError: 'Avatar image must not be empty.',
    AvatarBlobSizeError: 'Avatar image exceeds maximum allowed byte size.',
    AvatarBlobMagicError: 'Avatar image binary header does not match declared MIME type.',
    AvatarMimeError: 'Avatar image must be WebP, JPEG, or PNG.',
    EmptySceneImages: Object.freeze([]),
    MaxSceneImageReferenceCharacters: 8,
    MaxSceneImageUserFocusChars: 500,
    DefaultSceneImageListLimit: 50,
    SceneImageCreateKeys: Object.freeze([
      'mimeType',
      'dataBase64',
      'width',
      'height',
      'aspectRatio',
      'userFocus',
      'prompt',
      'stylePreset',
      'customStyle',
      'safeFraming',
      'model',
      'promptModel',
      'referenceCharacterIds',
      'usedPreviousSceneImageId',
      'turnId',
      'sceneNumber',
    ]),
    SceneImageUpdateKeys: Object.freeze([
      'mimeType',
      'dataBase64',
      'width',
      'height',
      'aspectRatio',
      'userFocus',
      'prompt',
      'stylePreset',
      'customStyle',
      'safeFraming',
      'model',
      'promptModel',
      'referenceCharacterIds',
      'usedPreviousSceneImageId',
    ]),
    SceneImageListOptionKeys: Object.freeze(['limit', 'beforeId', 'sceneNumber']),
    SceneImageLabels: Object.freeze({
      CreatePayload: 'sceneImage payload',
      UpdatePayload: 'sceneImage update payload',
      ListOptions: 'listSceneImages options',
      ImageId: 'imageId',
    }),
    SceneImageDimensions: Object.freeze({
      Width: 'width',
      Height: 'height',
    }),
    SceneImageMessages: Object.freeze({
      UnknownKeyPrefix: 'Unsupported ',
      UnknownKeyJoin: ' key: ',
      EmptyPrompt: 'Scene image prompt must not be empty.',
      UserFocusType: 'userFocus must be a string.',
      UserFocusNul: 'userFocus must not contain NUL characters.',
      UserFocusLength: 'userFocus must be at most 500 characters.',
      SafeFramingType: 'safeFraming must be a boolean.',
      ModelType: 'model must be a string.',
      ModelEmpty: 'model must be a non-empty single-line string.',
      PromptModelType: 'promptModel must be a string.',
      PromptModelControl: 'promptModel must not contain CR, LF, or NUL characters.',
      DimensionInvalidSuffix: ' must be null or a positive safe integer.',
      ReferenceIdsType: 'referenceCharacterIds must be an array.',
      ReferenceIdItemType: 'Each referenceCharacterIds entry must be a non-empty string.',
      ReferenceIdsLimit: 'referenceCharacterIds must contain at most 8 entries.',
      PreviousImageIdType: 'usedPreviousSceneImageId must be null or a non-empty string.',
      PreviousImageNotFoundPrefix: 'Previous scene image does not belong to campaign: ',
      PreviousImageSelfRef: 'usedPreviousSceneImageId cannot reference the image being updated.',
      TurnIdType: 'turnId must be null or a non-empty string.',
      TurnNotFoundPrefix: 'Turn does not belong to campaign: ',
      TurnSceneMismatch: 'sceneNumber must match the anchored turn sceneNumber.',
      NullTurnRequiresZeroTurns: 'turnId may only be null when the campaign has no turns yet.',
      SceneNumberInvalid: 'sceneNumber must be a positive integer.',
      BeforeIdType: 'beforeId must be null or a non-empty string.',
      BeforeIdNotFoundPrefix: 'Unknown scene image cursor: ',
      CampaignNotFoundPrefix: 'Campaign not found: ',
    }),
    SelectSceneImagesByTurnIdsSql: `SELECT id, campaign_id, turn_id, scene_number, mime_type, byte_length, width, height,
      aspect_ratio, user_focus, prompt, style_preset, custom_style, safe_framing, model, prompt_model,
      reference_character_ids_json, used_previous_scene_image_id, created_at, updated_at
      FROM scene_images
      WHERE campaign_id = ? AND turn_id IN (SELECT value FROM json_each(?))
      ORDER BY created_at ASC, id ASC`,
    SelectOpeningSceneImagesSql: `SELECT id, campaign_id, turn_id, scene_number, mime_type, byte_length, width, height,
      aspect_ratio, user_focus, prompt, style_preset, custom_style, safe_framing, model, prompt_model,
      reference_character_ids_json, used_previous_scene_image_id, created_at, updated_at
      FROM scene_images
      WHERE campaign_id = ? AND turn_id IS NULL
      ORDER BY created_at ASC, id ASC`,
    SelectSceneImageMetaByIdSql: `SELECT id, campaign_id, turn_id, scene_number, mime_type, byte_length, width, height,
      aspect_ratio, user_focus, prompt, style_preset, custom_style, safe_framing, model, prompt_model,
      reference_character_ids_json, used_previous_scene_image_id, created_at, updated_at
      FROM scene_images
      WHERE campaign_id = ? AND id = ?`,
    SelectSceneImageFileByIdSql: `SELECT id, mime_type, image_blob, byte_length, updated_at
      FROM scene_images
      WHERE campaign_id = ? AND id = ?`,
    SelectLatestSceneImageForSceneSql: `SELECT id, campaign_id, turn_id, scene_number, mime_type, byte_length, width, height,
      aspect_ratio, user_focus, prompt, style_preset, custom_style, safe_framing, model, prompt_model,
      reference_character_ids_json, used_previous_scene_image_id, created_at, updated_at
      FROM scene_images
      WHERE campaign_id = ? AND scene_number = ?
      ORDER BY created_at DESC, id DESC
      LIMIT 1`,
    SelectSceneImageCursorSql: 'SELECT created_at, id FROM scene_images WHERE campaign_id = ? AND id = ?',
    SelectSceneImageExistsSql: 'SELECT id FROM scene_images WHERE campaign_id = ? AND id = ?',
    SelectMaxSceneImageCreatedAtSql: 'SELECT MAX(created_at) AS max_created_at FROM scene_images WHERE campaign_id = ?',
    SelectCampaignSceneStateSql: 'SELECT id, scene_state_json FROM campaigns WHERE id = ?',
    SelectTurnForCampaignSql: 'SELECT id, scene_number FROM turns WHERE campaign_id = ? AND id = ?',
    SelectLatestTurnForCampaignSql: 'SELECT id, scene_number FROM turns WHERE campaign_id = ? ORDER BY seq DESC LIMIT 1',
    InsertSceneImageSql: `INSERT INTO scene_images (
      id, campaign_id, turn_id, scene_number, mime_type, image_blob, byte_length, width, height,
      aspect_ratio, user_focus, prompt, style_preset, custom_style, safe_framing, model, prompt_model,
      reference_character_ids_json, used_previous_scene_image_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    UpdateSceneImageSql: `UPDATE scene_images
      SET mime_type = ?, image_blob = ?, byte_length = ?, width = ?, height = ?, aspect_ratio = ?,
          user_focus = ?, prompt = ?, style_preset = ?, custom_style = ?, safe_framing = ?, model = ?,
          prompt_model = ?, reference_character_ids_json = ?, used_previous_scene_image_id = ?, updated_at = ?
      WHERE campaign_id = ? AND id = ?`,
    DeleteSceneImageSql: 'DELETE FROM scene_images WHERE campaign_id = ? AND id = ?',
    CountSceneImagesSql: 'SELECT COUNT(*) AS total FROM scene_images WHERE campaign_id = ?',
    CountSceneImagesBySceneSql: 'SELECT COUNT(*) AS total FROM scene_images WHERE campaign_id = ? AND scene_number = ?',
    ListSceneImagesSql: `SELECT id, campaign_id, turn_id, scene_number, mime_type, byte_length, width, height,
      aspect_ratio, user_focus, prompt, style_preset, custom_style, safe_framing, model, prompt_model,
      reference_character_ids_json, used_previous_scene_image_id, created_at, updated_at
      FROM scene_images
      WHERE campaign_id = ?
      ORDER BY created_at DESC, id DESC
      LIMIT ?`,
    ListSceneImagesBeforeSql: `SELECT id, campaign_id, turn_id, scene_number, mime_type, byte_length, width, height,
      aspect_ratio, user_focus, prompt, style_preset, custom_style, safe_framing, model, prompt_model,
      reference_character_ids_json, used_previous_scene_image_id, created_at, updated_at
      FROM scene_images
      WHERE campaign_id = ? AND (created_at < ? OR (created_at = ? AND id < ?))
      ORDER BY created_at DESC, id DESC
      LIMIT ?`,
    ListSceneImagesBySceneSql: `SELECT id, campaign_id, turn_id, scene_number, mime_type, byte_length, width, height,
      aspect_ratio, user_focus, prompt, style_preset, custom_style, safe_framing, model, prompt_model,
      reference_character_ids_json, used_previous_scene_image_id, created_at, updated_at
      FROM scene_images
      WHERE campaign_id = ? AND scene_number = ?
      ORDER BY created_at DESC, id DESC
      LIMIT ?`,
    ListSceneImagesBySceneBeforeSql: `SELECT id, campaign_id, turn_id, scene_number, mime_type, byte_length, width, height,
      aspect_ratio, user_focus, prompt, style_preset, custom_style, safe_framing, model, prompt_model,
      reference_character_ids_json, used_previous_scene_image_id, created_at, updated_at
      FROM scene_images
      WHERE campaign_id = ? AND scene_number = ? AND (created_at < ? OR (created_at = ? AND id < ?))
      ORDER BY created_at DESC, id DESC
      LIMIT ?`,
    SelectAllCampaignModelsSql: 'SELECT models_json FROM campaigns',
    InsertCampaignSql: `INSERT INTO campaigns (
      id, title, premise, secret_premise, style_notes, world_direction, prose_content_guidance,
      director_content_guidance, reply_length, prose_pov, prose_tense,
      prose_sample, style_anchor, prose_density, vocabulary_register, show_tell, pov_tightness,
      genre_flavor, avoid_words, session_focus, content_ceiling, refusal_policy, director_initiative,
      player_character_id, scene_state_json,
      encounter_public_odds, encounter_private_odds, scribe_interval, brain_auto_apply, time_roll_odds,
      campaign_type, encounter_config_json, models_json, sampling_json, visual_style_json,
      world_state_migrated_at, relationships_restructured_at, world_default, world_default_explicit,
      ambience_cadence, street_life_pools_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    UpdateCampaignWorldStateMigratedAtSql:
      'UPDATE campaigns SET world_state_migrated_at = ?, updated_at = ? WHERE id = ?',
    UpdateCampaignRelationshipsRestructuredAtSql:
      'UPDATE campaigns SET relationships_restructured_at = ?, updated_at = ? WHERE id = ?',
    MarkRelationshipsNeedsReviewSql: `UPDATE character_relationships
      SET needs_review = 1
      WHERE campaign_id = ? AND needs_review = 0
        AND round_character_id IN (SELECT value FROM json_each(?))`,
    MarkFacetsNeedsReviewSql: `UPDATE relationship_facets
      SET needs_review = 1
      WHERE campaign_id = ? AND needs_review = 0
        AND round_character_id IN (SELECT value FROM json_each(?))`,
    MarkMilestonesNeedsReviewSql: `UPDATE relationship_milestones
      SET needs_review = 1
      WHERE campaign_id = ? AND needs_review = 0
        AND round_character_id IN (SELECT value FROM json_each(?))`,
    UpdateCampaignWorldStateLastTurnSeqSql:
      'UPDATE campaigns SET world_state_last_turn_seq = ?, updated_at = ? WHERE id = ?',
    ClampCampaignWorldStateLastTurnSeqSql:
      'UPDATE campaigns SET world_state_last_turn_seq = MIN(world_state_last_turn_seq, ?), updated_at = ? WHERE id = ?',
    WorldStateMigratedAtField: 'isoTimestamp',
    RelationshipsRestructuredAtField: 'relationshipsRestructuredAt',
    WorldStateLastTurnSeqTypeError: 'seq must be a number.',
    WorldStateLastTurnSeqRangeError: 'seq must be a non-negative safe integer.',
    FindingSpeakerKindField: 'speakerKind',
    FindingSpeakerRefField: 'speakerRef',
    FindingSpeakerLabelField: 'speakerLabel',
    FindingSpeakerKindTypeError: 'speakerKind must be a string or null.',
    UpdateCampaignSql: `UPDATE campaigns
      SET title = ?, premise = ?, secret_premise = ?, style_notes = ?, world_direction = ?,
          prose_content_guidance = ?, director_content_guidance = ?, reply_length = ?,
          prose_pov = ?, prose_tense = ?, prose_sample = ?, style_anchor = ?, prose_density = ?,
          vocabulary_register = ?, show_tell = ?, pov_tightness = ?, genre_flavor = ?,
          avoid_words = ?, session_focus = ?, content_ceiling = ?,
          refusal_policy = ?, director_initiative = ?, player_character_id = ?, scene_state_json = ?,
          encounter_config_json = ?, encounter_public_odds = ?, encounter_private_odds = ?,
          scribe_interval = ?, brain_auto_apply = ?, time_roll_odds = ?, models_json = ?, sampling_json = ?,
          visual_style_json = ?, world_default = ?, world_default_explicit = ?, ambience_cadence = ?, street_life_pools_json = ?,
          updated_at = ?
      WHERE id = ?`,
    SelectSummaryCharacterSql: `SELECT id AS character_id, campaign_id, name, tier, is_player, archived
      FROM characters
      WHERE campaign_id = ? AND id = ?`,
    InsertBrainSummarySql: `INSERT INTO brain_summaries (
      id, campaign_id, character_id, from_seq, to_seq, turn_count, scene_number, text, stale,
      round_character_id, spend_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
    UpsertDirectBrainSummarySql: `INSERT INTO brain_summaries (
      id, campaign_id, character_id, from_seq, to_seq, turn_count, scene_number, text, stale,
      round_character_id, spend_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?, ?)
    ON CONFLICT(character_id, from_seq) DO UPDATE SET
      to_seq = excluded.to_seq,
      turn_count = excluded.turn_count,
      scene_number = excluded.scene_number,
      text = excluded.text,
      stale = 0,
      round_character_id = NULL,
      spend_id = excluded.spend_id,
      updated_at = excluded.updated_at`,
    RewriteBrainSummaryKeepSceneSql: `UPDATE brain_summaries
      SET turn_count = ?, text = ?, spend_id = ?, round_character_id = ?, stale = 0, updated_at = ?
      WHERE id = ? AND character_id = ?`,
    RewriteBrainSummaryWithSceneSql: `UPDATE brain_summaries
      SET turn_count = ?, scene_number = ?, text = ?, spend_id = ?, round_character_id = ?, stale = 0, updated_at = ?
      WHERE id = ? AND character_id = ?`,
    DropBrainProposalSql: 'UPDATE brain_proposals SET state = ?, decided_at = ? WHERE id = ?',
    SamplingSlots: CampaignModelSettings.Settings.Slots,
    SamplingFields: CampaignModelSettings.Settings.SamplingFields,
    SamplingFieldKeys: CampaignModelSettings.Settings.SamplingFieldKeys,
    SamplingBounds: CampaignModelSettings.Settings.SamplingBounds,
    DefaultSampling: CampaignModelSettings.Settings.DefaultSampling,
    Zero: 0,
    One: 1,
    FunctionType: 'function',
    ObjectType: 'object',
    StringType: 'string',
    ThenMethod: 'then',
    SqlPlaceholder: '?',
    SqlPlaceholderSeparator: ', ',
    EmptyBeats: Object.freeze([]),
    OnChangeTypeError: 'onChange listener must be null or a function.',
    TransactionSyncError: 'runTransaction operation must be synchronous.',
    BeginImmediateSql: 'BEGIN IMMEDIATE',
    CommitSql: 'COMMIT',
    RollbackSql: 'ROLLBACK',
    SavepointPrefix: 'worlds_sp_',
    SavepointSqlPrefix: 'SAVEPOINT ',
    ReleaseSavepointPrefix: 'RELEASE SAVEPOINT ',
    RollbackToSavepointPrefix: 'ROLLBACK TO SAVEPOINT ',
    BumpChangeSeqSql: 'UPDATE sync_meta SET local_change_seq = local_change_seq + 1 WHERE id = 1',
    FlashbackAllowedKeys: Object.freeze([
      'id',
      'mode',
      'povCharacterId',
      'povName',
      'eraLabel',
      'startedAfterSeq',
      'listenerIds',
      'suspendedScene',
      'suspendedEncounterNpcs',
    ]),
    FlashbackScribeBookUpdateKeys: Object.freeze([
      'bookJson',
      'lastTurnSeq',
      'lastBookPassScene',
      'dirty',
    ]),
    FlashbackMaxNameLength: 120,
    FlashbackMaxEraLength: 120,
    FlashbackMaxLocationLength: 120,
    FlashbackFields: Object.freeze({
      FlashbackId: 'flashbackId',
      FlashbackMode: 'flashbackMode',
      PovCharacterId: 'povCharacterId',
      PovName: 'povName',
      EraLabel: 'eraLabel',
      Location: 'location',
      StartedAfterSeq: 'startedAfterSeq',
      ListenerIds: 'listenerIds',
      CastIds: 'castIds',
      InitialNpcEntry: 'initialNpcs entry',
      SuspendedEncounterNpcs: 'sceneState.flashback.suspendedEncounterNpcs',
      SceneFlashbackId: 'sceneState.flashback.id',
      SceneFlashbackPovCharacterId: 'sceneState.flashback.povCharacterId',
      SceneFlashbackPovName: 'sceneState.flashback.povName',
      SceneFlashbackEraLabel: 'sceneState.flashback.eraLabel',
      SceneFlashbackStartedAfterSeq: 'sceneState.flashback.startedAfterSeq',
      SceneFlashbackListenerIds: 'sceneState.flashback.listenerIds',
      UserTurnPrefix: 'userTurn',
      AssistantTurnPrefix: 'assistantTurn',
      ImportTurnPrefix: 'turn',
      ScribeBookLastTurnSeq: 'scribeBookUpdate.lastTurnSeq',
      ScribeBookLastBookPassScene: 'scribeBookUpdate.lastBookPassScene',
      SpendIds: 'spendIds',
    }),
    FlashbackMessages: Object.freeze({
      OptionsType: 'Flashback options must be a plain object.',
      AlreadyInFlashback: 'Campaign is already in flashback mode.',
      NotInFlashback: 'Campaign is not currently in flashback mode.',
      ExitModeNotTold: 'Flashback exit commit is only valid for told flashbacks.',
      NestedNotAllowed: 'suspendedScene cannot contain a nested flashback.',
      InvalidFrame: 'sceneState.flashback must be null or a plain object.',
      UnknownFrameKeyPrefix: 'Unsupported sceneState.flashback field: ',
      FrameSymbolKeys: 'sceneState.flashback must not have symbol keys.',
      InvalidSuspendedScene: 'sceneState.flashback.suspendedScene must be a plain object.',
      SuspendedSceneSymbolKeys: 'sceneState.flashback.suspendedScene must not have symbol keys.',
      InvalidModeType: 'flashbackMode must be a string.',
      FlashbackPairMismatch: 'flashbackId and flashbackMode must either both be null or both be valid.',
      InvalidCharacterPrefix: 'Character is missing, archived, or does not belong to campaign: ',
      PovRequiredForEnsemble: 'povCharacterId is required for ensemble flashbacks.',
      InvalidInitialNpcs: 'initialNpcs must be an array.',
      InvalidBridgeTextType: 'bridgeText must be a string.',
      EmptyBridgeText: 'bridgeText must be a non-empty string.',
      InvalidScribeBookUpdate: 'scribeBookUpdate must be null or a plain object.',
      ScribeBookSymbolKeys: 'scribeBookUpdate must not have symbol keys.',
      UnknownScribeBookKeyPrefix: 'Unsupported scribeBookUpdate field: ',
      InvalidScribeBookJson: 'scribeBookUpdate.bookJson must be a JSON string.',
      InvalidScribeBookObject: 'scribeBookUpdate.bookJson must serialize a JSON object.',
      InvalidScribeBookDirty: 'scribeBookUpdate.dirty must be a boolean.',
      CampaignNotFoundPrefix: 'Campaign not found: ',
      EmptyListItemSuffix: ' must contain non-empty strings.',
    }),
    SelectFlashbackTurnsSql: 'SELECT * FROM turns WHERE campaign_id = ? AND flashback_id = ? ORDER BY seq ASC',
    SelectTurnByIdSql: 'SELECT * FROM turns WHERE id = ?',
    SelectMaxTurnSceneNumberSql: 'SELECT COALESCE(MAX(scene_number), 0) AS max_scene_number FROM turns WHERE campaign_id = ?',
    SelectActiveCharactersInCampaignSql: `SELECT id, is_player FROM characters
      WHERE campaign_id = ? AND archived = 0 AND id IN (SELECT value FROM json_each(?))`,
    SelectCharacterExistsInCampaignSql: 'SELECT id FROM characters WHERE campaign_id = ? AND id = ?',
    UpdateCampaignSceneStateSql: 'UPDATE campaigns SET scene_state_json = ?, updated_at = ? WHERE id = ?',
    DeleteCardEntriesByIdsSql: `DELETE FROM card_entries
      WHERE campaign_id = ? AND id IN (SELECT value FROM json_each(?))`,
    EncounterNpcFieldNames: Object.freeze({
      EncounterNpcsBefore: 'encounterNpcsBefore',
    }),
    ResetMessages: Object.freeze({
      NoSceneState: 'This campaign cannot be reset: no stored scene state from before play began.',
    }),
    ResetSql: Object.freeze({
      SelectCampaign: 'SELECT id, scene_state_json FROM campaigns WHERE id = ?',
      SelectFirstTurn: 'SELECT seq, role, scene_state_after_json FROM turns WHERE campaign_id = ? ORDER BY seq ASC LIMIT 1',
      SelectRemovedTurns: 'SELECT * FROM turns WHERE campaign_id = ? AND seq > ? ORDER BY seq ASC',
      DeleteRemovedTurns: 'DELETE FROM turns WHERE campaign_id = ? AND seq > ?',
      ResetHooks: `UPDATE campaign_hooks
        SET status = ?, consequence = '', started_turn_seq = NULL, resolved_turn_seq = NULL, updated_at = ?
        WHERE campaign_id = ?`,
      UpdateCampaign: 'UPDATE campaigns SET scene_state_json = COALESCE(?, scene_state_json), updated_at = ? WHERE id = ?',
      SelectRewrittenRelationshipCharacters: `SELECT DISTINCT characters.name AS characterName
        FROM brain_round_characters
        JOIN characters ON characters.id = brain_round_characters.character_id
        WHERE brain_round_characters.id IN (
          SELECT round_character_id FROM character_relationships WHERE campaign_id = ?
          UNION
          SELECT round_character_id FROM relationship_facets WHERE campaign_id = ?
        )
        ORDER BY characters.name ASC`,
      SelectAcceptedFieldProposals: `SELECT character_id, field, text FROM brain_proposals
        WHERE campaign_id = ? AND state = ? AND action = ?
        ORDER BY created_at ASC, id ASC`,
      SelectEntries: 'SELECT * FROM card_entries WHERE campaign_id = ? ORDER BY updated_at DESC, created_at DESC, id DESC',
      SelectEntryStopTimes: `SELECT entry_id, MAX(decided_at) AS stopped_at FROM brain_proposals
        WHERE campaign_id = ? AND state = ? AND action IN (?, ?) AND entry_id IS NOT NULL
        GROUP BY entry_id`,
      RestoreEntry: `UPDATE card_entries SET state = ?, retired_by_round_character_id = NULL, updated_at = ?
        WHERE campaign_id = ? AND id = ?`,
      DeleteRoundEntries: 'DELETE FROM card_entries WHERE campaign_id = ? AND author = ?',
      ClearEntryReview: 'UPDATE card_entries SET needs_review = 0 WHERE campaign_id = ? AND needs_review = 1',
      DeleteProposals: 'DELETE FROM brain_proposals WHERE campaign_id = ?',
      DeleteReads: 'DELETE FROM brain_reads WHERE campaign_id = ?',
      DeleteSummaries: 'DELETE FROM brain_summaries WHERE campaign_id = ?',
      DeleteRounds: 'DELETE FROM brain_rounds WHERE campaign_id = ?',
      DeleteFindings: 'DELETE FROM findings WHERE campaign_id = ?',
      DeleteScribeBook: 'DELETE FROM scribe_books WHERE campaign_id = ?',
    }),
    UpdateCharacterCardSql: 'UPDATE characters SET card_json = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
    UpsertScribeBookWithPassSceneSql: `INSERT INTO scribe_books (
      campaign_id, book_json, last_turn_seq, last_book_pass_scene, dirty, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(campaign_id) DO UPDATE SET
      book_json = excluded.book_json,
      last_turn_seq = excluded.last_turn_seq,
      last_book_pass_scene = excluded.last_book_pass_scene,
      dirty = excluded.dirty,
      updated_at = excluded.updated_at`,
    InsertBeatSql: `INSERT INTO beats (
      id, turn_id, seq, speaker_type, character_id, speaker_name, text, witness_ids_json, mind_packet_json, scene_line
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    SceneLineFields: Object.freeze({
      UserBeat: 'userBeat.sceneLine',
      Beat: 'beat.sceneLine',
    }),
    SceneLineTypeSuffix: ' must be a boolean.',
    MergedWalkOnKeys: Object.freeze(['handle', 'characterId', 'witnessBeatIds']),
    NoMergedWalkOns: Object.freeze([]),
    MergedWalkOnMessages: Object.freeze({
      NotArray: 'directorPlan.mergedWalkOns must be an array.',
      EntryNotObject: 'Each merged walk-on must be a plain object.',
      UnknownKeyPrefix: 'Unsupported merged walk-on field: ',
      NameInvalid: 'A merged walk-on handle and characterId must be non-empty strings.',
      BeatIdsInvalid: 'A merged walk-on witnessBeatIds must be an array of non-empty strings.',
      ForeignBeatPrefix: 'Beat does not belong to campaign: ',
    }),
    SelectBeatWitnessSql: `SELECT beats.witness_ids_json, turns.seq, turns.campaign_id
      FROM beats JOIN turns ON turns.id = beats.turn_id
      WHERE beats.id = ?`,
    UpdateBeatWitnessSql: 'UPDATE beats SET witness_ids_json = ? WHERE id = ?',
    RewindBrainReadsSql: `UPDATE brain_reads SET read_seq = ?
      WHERE campaign_id = ? AND read_seq >= ? AND character_id IN (SELECT value FROM json_each(?))`,
    FinishBrainReadSql: `INSERT INTO brain_reads (character_id, campaign_id, read_seq) VALUES (?, ?, ?)
      ON CONFLICT(character_id) DO UPDATE SET read_seq = CASE
        WHEN brain_reads.read_seq < (SELECT from_seq FROM brain_round_characters WHERE id = ?)
          THEN brain_reads.read_seq
        ELSE excluded.read_seq
      END`,
    BeatSegment: Object.freeze({
      OptionsLabel: 'replaceAssistantBeatSegment options',
      AllowedKeys: Object.freeze([
        'campaignId',
        'turnId',
        'replaceStartIndex',
        'replaceCount',
        'replacementBeats',
        'rawText',
        'truncated',
        'spendIds',
      ]),
      TurnIdField: 'turnId',
      ReplacementOwner: 'replacement',
      MindPacketLabel: 'beat.mindPacket',
      NumberType: 'number',
      NonNegativeIntError: 'replaceStartIndex must be a non-negative integer.',
      PositiveIntError: 'replaceCount must be a positive integer.',
      BeatsArrayError: 'replacementBeats must be a non-empty array.',
      RawTextTypeError: 'rawText must be a string.',
      TruncatedTypeError: 'truncated must be a boolean.',
      StaleTurnError: 'Target turn is no longer the latest regenerable assistant turn.',
      RangeOutOfBoundsError: 'replaceStartIndex and replaceCount exceed existing beats length.',
      CharacterWrongCampaignPrefix: 'Character does not belong to campaign: ',
      UnableToLinkSpendPrefix: 'Unable to link spend entry: ',
      SelectBeatsSql: 'SELECT * FROM beats WHERE turn_id = ? ORDER BY seq ASC',
      SelectCharacterCampaignSql: 'SELECT campaign_id FROM characters WHERE id = ?',
      UpdateBeatInPlaceSql: `UPDATE beats
        SET speaker_type = ?, character_id = ?, speaker_name = ?, text = ?, mind_packet_json = ?
        WHERE id = ? AND turn_id = ?`,
      DeleteBeatByIdSql: 'DELETE FROM beats WHERE turn_id = ? AND id = ?',
      UpdateBeatSeqSql: 'UPDATE beats SET seq = ? WHERE turn_id = ? AND id = ?',
      UpdateTurnSql: 'UPDATE turns SET raw_text = ?, truncated = ? WHERE id = ? AND campaign_id = ?',
      SelectTurnWorldStateBeforeSql: 'SELECT world_state_before_json FROM turns WHERE campaign_id = ? AND id = ?',
      ClearTurnWorldStateBeforeSql: 'UPDATE turns SET world_state_before_json = NULL WHERE id = ? AND campaign_id = ?',
      DeleteFindingsSql: 'DELETE FROM findings WHERE campaign_id = ? AND turn_id = ?',
      LinkSpendSql: `UPDATE spend_log
        SET turn_id = ?, campaign_id = COALESCE(campaign_id, ?)
        WHERE id = ? AND turn_id IS NULL AND (campaign_id = ? OR campaign_id IS NULL)`,
    }),
    /**
     * @returns {RegExp}
     */
    get AsciiUpperPattern() {
      return /[A-Z]/g;
    },
  });

  #db;
  #closed = false;
  #transactionDepth = 0;
  #onChange = null;
  #txBumpStack = [];
  #ruleDefaults;
  #worldDefaults = new WorldDefaults();
  #libraryStore;
  #builderDraftStore;
  #worldState;

  /**
   * @param {string} dbPath
   * @throws {Error}
   */
  constructor(dbPath) {
    if (typeof dbPath !== 'string' || dbPath.trim().length === 0) {
      throw new TypeError('Database path must be a non-empty string.');
    }
    this.#ruleDefaults = new RuleDefaults();
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
    }
    this.#db = new DatabaseSync(dbPath);
    try {
      this.#db.exec('PRAGMA busy_timeout = 5000;');
      const storedVersion = Number(this.#db.prepare('PRAGMA user_version').get().user_version);
      if (storedVersion > SchemaUpgrades.Latest) {
        throw new Error(
          `Database schema version ${storedVersion} is newer than this app supports (${SchemaUpgrades.Latest}).`,
        );
      }
      this.#db.exec('PRAGMA journal_mode = WAL;');
      this.#db.exec(SqliteStore.Settings.PragmaForeignKeysOnSql);
      const schemaPath = new URL('./schema.sql', import.meta.url);
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      const existedBefore = SchemaUpgrades.hasTable(this.#db, SchemaUpgrades.Settings.CharactersTable);
      const needsUpgrade = existedBefore && storedVersion < SchemaUpgrades.Latest;
      if (needsUpgrade) {
        this.#db.exec(SqliteStore.Settings.PragmaForeignKeysOffSql);
      }
      try {
        this.#runTransaction(() => {
          if (
            existedBefore &&
            storedVersion < SchemaUpgrades.Latest &&
            SchemaUpgrades.hasTable(this.#db, SchemaUpgrades.Settings.EncounterNpcsTable) &&
            !SchemaUpgrades.hasColumn(
              this.#db,
              SchemaUpgrades.Settings.EncounterNpcsTable,
              SchemaUpgrades.Settings.PresenceColumn,
            )
          ) {
            const presenceStep = SchemaUpgrades.steps.find(
              (step) => step.version === SchemaUpgrades.Settings.PresenceStepVersion,
            );
            if (presenceStep !== undefined) {
              presenceStep.apply(this.#db);
            }
          }
          if (
            existedBefore &&
            storedVersion < SchemaUpgrades.Latest &&
            !SchemaUpgrades.hasColumn(
              this.#db,
              SchemaUpgrades.Settings.CharactersTable,
              SchemaUpgrades.Settings.SourceTemplateIdColumn,
            )
          ) {
            const libraryStep = SchemaUpgrades.steps.find(
              (step) => step.version === SchemaUpgrades.Settings.LibraryStepVersion,
            );
            if (libraryStep !== undefined) {
              libraryStep.apply(this.#db);
            }
          }
          if (
            existedBefore &&
            storedVersion < SchemaUpgrades.Latest &&
            SchemaUpgrades.hasTable(this.#db, SchemaUpgrades.Settings.TurnsTable) &&
            !SchemaUpgrades.hasColumn(
              this.#db,
              SchemaUpgrades.Settings.TurnsTable,
              SchemaUpgrades.Settings.FlashbackIdColumn,
            )
          ) {
            const flashbackStep = SchemaUpgrades.steps.find(
              (step) => step.version === SchemaUpgrades.Settings.FlashbackStepVersion,
            );
            if (flashbackStep !== undefined) {
              flashbackStep.apply(this.#db);
            }
          }
          this.#db.exec(schemaSql);
          if (existedBefore) {
            for (const step of SchemaUpgrades.steps) {
              if (step.version > storedVersion) {
                step.apply(this.#db);
              }
            }
          }
          if (storedVersion < SchemaUpgrades.Latest) {
            this.#db.exec(`PRAGMA user_version = ${SchemaUpgrades.Latest}`);
          }
          if (needsUpgrade) {
            const violations = this.#db.prepare(SqliteStore.Settings.PragmaForeignKeyCheckSql).all();
            if (violations.length > SqliteStore.Settings.ZeroValue) {
              throw new Error(SqliteStore.Settings.ForeignKeyCheckFailedMessage);
            }
          }
        });
      } finally {
        if (needsUpgrade) {
          this.#db.exec(SqliteStore.Settings.PragmaForeignKeysOnSql);
        }
      }
      this.#libraryStore = new LibraryStore({
        db: this.#db,
        runTransaction: (operation) => this.#runTransaction(operation),
        bumpChangeSeq: () => this.#bumpChangeSeq(),
        ruleDefaults: this.#ruleDefaults,
        clock: () => new Date().toISOString(),
        getCampaign: (campaignId) => this.getCampaign(campaignId),
        listAllGlossaryEntries: (campaignId) => this.listAllGlossaryEntries(campaignId),
        getCharacter: (campaignId, characterId) => this.getCharacter(campaignId, characterId),
        getCharacterAvatar: (campaignId, characterId) => this.getCharacterAvatar(campaignId, characterId),
        loadCurrentCardEntries: (campaignId, characterIds) => this.loadCurrentCardEntries(campaignId, characterIds),
        loadOutgoingRelationships: (campaignId, characterId) =>
          this.#worldState.listAllOutgoingRelationships(campaignId, characterId, { includeFaded: false }),
        listCampaignRules: (campaignId) => this.listCampaignRules(campaignId),
      });
      this.#libraryStore.seedStarterWorldTemplatesIfNeeded();
      this.#builderDraftStore = new BuilderDraftStore({
        db: this.#db,
        runTransaction: (operation) => this.#runTransaction(operation),
        bumpChangeSeq: () => this.#bumpChangeSeq(),
        clock: () => new Date().toISOString(),
      });
      this.#worldState = new WorldStateStore({
        db: this.#db,
        bumpChangeSeq: () => this.#bumpChangeSeq(),
        runTransaction: (operation) => this.#runTransaction(operation),
      });
    } catch (error) {
      this.close();
      throw error;
    }
  }

  /**
   * @returns {WorldStateStore}
   */
  get worldState() {
    return this.#worldState;
  }

  /**
   * @returns {void}
   */
  close() {
    if (!this.#closed) {
      this.#db.close();
      this.#closed = true;
    }
  }

  /**
   * @param {((localChangeSeq: number) => void) | null} listener
   * @returns {void}
   * @throws {TypeError}
   */
  setOnChange(listener) {
    if (listener !== null && typeof listener !== SqliteStore.Settings.FunctionType) {
      throw new TypeError(SqliteStore.Settings.OnChangeTypeError);
    }
    this.#onChange = listener;
  }

  /**
   * @param {string} targetPath
   * @returns {string}
   * @throws {Error}
   */
  vacuumInto(targetPath) {
    this.#validateNonEmptyString(targetPath, 'targetPath');
    if (targetPath.includes('\0')) {
      throw new RangeError('targetPath must not contain NUL bytes.');
    }
    const resolvedTarget = path.resolve(targetPath);
    if (fs.existsSync(resolvedTarget)) {
      throw new Error(`Snapshot target already exists: ${resolvedTarget}`);
    }
    const escapedTarget = resolvedTarget.replaceAll("'", "''");
    this.#db.exec(`VACUUM INTO '${escapedTarget}'`);
    return resolvedTarget;
  }

  /**
   * @returns {number}
   */
  getLocalChangeSeq() {
    const row = this.#db.prepare('SELECT local_change_seq FROM sync_meta WHERE id = 1').get();
    return Number(row.local_change_seq);
  }

  /**
   * @returns {{models: {director: string, composer: string, main: string, recurring: string, scribe: string, pedant: string, muse: string, bookPass: string, brainRound: string}, sampling: {director: {temperature: number | null, minP: number | null}, composer: {temperature: number | null, minP: number | null}, main: {temperature: number | null, minP: number | null}, recurring: {temperature: number | null, minP: number | null}, scribe: {temperature: number | null, minP: number | null}, pedant: {temperature: number | null, minP: number | null}, muse: {temperature: number | null, minP: number | null}, bookPass: {temperature: number | null, minP: number | null}, brainRound: {temperature: number | null, minP: number | null}}, sceneStyles: Record<string, string>, sceneStyleProfiles: Record<string, Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>>, publicOdds: number, privateOdds: number, scribeInterval: number, pedantEnabled: boolean, dailyWarnUsd: number | null, maxRepliesPerCharacter: number, replyReserve: number, brainRoundTurns: number, brainRoundAutoApply: boolean, soloDirectorHistoryTurns: number, bookPassInterval: number, avatarImageModel: string, sceneImageModel: string, imageModeration: string | null, imageSafetyTolerance: number | null}}
   * @throws {SyntaxError}
   */
  getSettings() {
    const defaultProfiles = CampaignProtocolCopy.styleProfilesFrom(null);
    const defaults = {
      models: CampaignModelSettings.emptyModels(),
      sampling: CampaignModelSettings.defaultSampling(),
      sceneStyles: { ...SceneStyle.Defaults },
      sceneStyleProfiles: defaultProfiles,
      publicOdds: 8,
      privateOdds: 30,
      scribeInterval: 1,
      pedantEnabled: true,
      dailyWarnUsd: null,
      maxRepliesPerCharacter: 1,
      replyReserve: 3000,
      brainRoundTurns: SqliteStore.Settings.BrainRoundTurnsDefault,
      brainRoundAutoApply: SqliteStore.Settings.BrainRoundAutoApplyDefault,
      soloDirectorHistoryTurns: SqliteStore.Settings.SoloDirectorHistoryTurnsDefault,
      bookPassInterval: SqliteStore.Settings.BookPassIntervalDefault,
      avatarImageModel: SqliteStore.Settings.EmptyText,
      sceneImageModel: SqliteStore.Settings.EmptyText,
      imageModeration: null,
      imageSafetyTolerance: null,
    };
    const rows = this.#db.prepare('SELECT key, value_json FROM settings').all();
    for (const row of rows) {
      const parsedValue = JSON.parse(row.value_json);
      if (row.key === CampaignModelSettings.Settings.ModelsKey) {
        defaults.models = CampaignModelSettings.normalizeModels(parsedValue);
      } else if (row.key === CampaignModelSettings.Settings.SamplingKey) {
        defaults.sampling = CampaignModelSettings.normalizeSampling(parsedValue);
      } else if (row.key === SqliteStore.Settings.ProtocolMessages.SceneStylesLabel) {
        const profiles = CampaignProtocolCopy.styleProfilesFrom(parsedValue);
        defaults.sceneStyleProfiles = profiles;
        defaults.sceneStyles = Object.fromEntries(
          SceneStyle.EditableValues.map((style) => [style, profiles[style].text]),
        );
      } else if (Object.hasOwn(defaults, row.key)) {
        defaults[row.key] = parsedValue;
      }
    }
    return defaults;
  }

  /**
   * @param {Record<string, unknown>} patch
   * @returns {{models: {director: string, composer: string, main: string, recurring: string, scribe: string, pedant: string, muse: string, bookPass: string, brainRound: string}, sampling: {director: {temperature: number | null, minP: number | null}, composer: {temperature: number | null, minP: number | null}, main: {temperature: number | null, minP: number | null}, recurring: {temperature: number | null, minP: number | null}, scribe: {temperature: number | null, minP: number | null}, pedant: {temperature: number | null, minP: number | null}, muse: {temperature: number | null, minP: number | null}, bookPass: {temperature: number | null, minP: number | null}, brainRound: {temperature: number | null, minP: number | null}}, sceneStyles: Record<string, string>, sceneStyleProfiles: Record<string, Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>>, publicOdds: number, privateOdds: number, scribeInterval: number, pedantEnabled: boolean, dailyWarnUsd: number | null, maxRepliesPerCharacter: number, replyReserve: number, brainRoundTurns: number, brainRoundAutoApply: boolean, soloDirectorHistoryTurns: number, bookPassInterval: number, avatarImageModel: string, sceneImageModel: string, imageModeration: string | null, imageSafetyTolerance: number | null}}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  updateSettings(patch) {
    const protocolMessages = SqliteStore.Settings.ProtocolMessages;
    this.#assertPlainObject(patch, protocolMessages.SettingsPatchLabel, SqliteStore.Settings.SettingsAllowedKeys);
    const patchEntries = Object.entries(patch);
    if (
      Object.hasOwn(patch, protocolMessages.SceneStylesLabel) &&
      patch[protocolMessages.SceneStylesLabel] !== undefined &&
      Object.hasOwn(patch, protocolMessages.SceneStyleProfilesLabel) &&
      patch[protocolMessages.SceneStyleProfilesLabel] !== undefined
    ) {
      throw new RangeError(protocolMessages.SceneStylesAndProfilesMutualExclusion);
    }

    return this.#runTransaction(() => {
      const current = this.getSettings();
      const updates = [];
      for (const [patchKey, patchValue] of patchEntries) {
        if (patchValue === undefined) {
          continue;
        }
        if (patchKey === CampaignModelSettings.Settings.ModelsKey) {
          const mergedModels = CampaignModelSettings.mergeModelsPatch(current.models, patchValue);
          if (mergedModels.changed) {
            updates.push([CampaignModelSettings.Settings.ModelsKey, JSON.stringify(mergedModels.models)]);
          }
        } else if (patchKey === CampaignModelSettings.Settings.SamplingKey) {
          const mergedSampling = CampaignModelSettings.mergeSamplingPatch(current.sampling, patchValue);
          if (mergedSampling.changed) {
            updates.push([CampaignModelSettings.Settings.SamplingKey, JSON.stringify(mergedSampling.sampling)]);
          }
        } else if (patchKey === protocolMessages.SceneStylesLabel) {
          this.#assertPlainObject(patchValue, protocolMessages.SceneStylesLabel, SceneStyle.EditableValues);
          const nextProfiles = { ...current.sceneStyleProfiles };
          let stylesChanged = false;
          for (const [styleKey, styleText] of Object.entries(patchValue)) {
            if (styleText === undefined) {
              continue;
            }
            const validated = SceneStyleProfile.fromText(styleKey, styleText);
            const existingProfile = nextProfiles[styleKey];
            if (validated.text !== existingProfile.text) {
              nextProfiles[styleKey] = Object.freeze({
                ...existingProfile,
                text: validated.text,
              });
              stylesChanged = true;
            }
          }
          if (stylesChanged) {
            const overridesOnly = CampaignProtocolCopy.styleProfileOverridesFrom(nextProfiles);
            updates.push([protocolMessages.SceneStylesLabel, JSON.stringify(overridesOnly)]);
          }
        } else if (patchKey === protocolMessages.SceneStyleProfilesLabel) {
          this.#assertPlainObject(patchValue, protocolMessages.SceneStyleProfilesLabel, SceneStyle.EditableValues);
          const nextProfiles = { ...current.sceneStyleProfiles };
          let profilesChanged = false;
          for (const [styleKey, profilePatch] of Object.entries(patchValue)) {
            if (profilePatch === undefined) {
              continue;
            }
            const existingProfile = nextProfiles[styleKey];
            const validated = SceneStyleProfile.validate(styleKey, profilePatch, existingProfile);
            if (
              validated.text !== existingProfile.text ||
              validated.proseDensity !== existingProfile.proseDensity ||
              validated.showTell !== existingProfile.showTell ||
              validated.proseSample !== existingProfile.proseSample
            ) {
              nextProfiles[styleKey] = validated;
              profilesChanged = true;
            }
          }
          if (profilesChanged) {
            const overridesOnly = CampaignProtocolCopy.styleProfileOverridesFrom(nextProfiles);
            updates.push([protocolMessages.SceneStylesLabel, JSON.stringify(overridesOnly)]);
          }
        } else if (patchKey === 'publicOdds' || patchKey === 'privateOdds' || patchKey === 'scribeInterval') {
          this.#validateNonNegativeInt(patchValue, patchKey);
          updates.push([patchKey, JSON.stringify(patchValue)]);
        } else if (patchKey === 'maxRepliesPerCharacter') {
          if (!Number.isInteger(patchValue) || patchValue < 1 || patchValue > SqliteStore.#MaxRepliesPerCharacter) {
            throw new RangeError(`${patchKey} must be an integer from 1 to ${SqliteStore.#MaxRepliesPerCharacter}.`);
          }
          updates.push([patchKey, JSON.stringify(patchValue)]);
        } else if (patchKey === 'replyReserve') {
          if (!Number.isInteger(patchValue) || patchValue < 1) {
            throw new RangeError(`${patchKey} must be an integer of at least 1.`);
          }
          updates.push([patchKey, JSON.stringify(patchValue)]);
        } else if (patchKey === 'brainRoundTurns') {
          if (!Number.isInteger(patchValue) || patchValue < SqliteStore.Settings.BrainRoundTurnsMin) {
            throw new RangeError(
              `${patchKey} must be an integer of at least ${SqliteStore.Settings.BrainRoundTurnsMin}.`,
            );
          }
          updates.push([patchKey, JSON.stringify(patchValue)]);
        } else if (patchKey === SqliteStore.Settings.BrainRoundAutoApplyKey) {
          if (typeof patchValue !== SqliteStore.Settings.BooleanType) {
            throw new TypeError(SqliteStore.Settings.BrainRoundAutoApplyTypeError);
          }
          updates.push([patchKey, JSON.stringify(patchValue)]);
        } else if (patchKey === SqliteStore.Settings.SoloDirectorHistoryTurnsKey) {
          if (
            !Number.isInteger(patchValue) ||
            patchValue < SqliteStore.Settings.SoloDirectorHistoryTurnsMin ||
            patchValue > SqliteStore.Settings.SoloDirectorHistoryTurnsMax
          ) {
            throw new RangeError(
              `${patchKey} must be an integer from ${SqliteStore.Settings.SoloDirectorHistoryTurnsMin} to ${SqliteStore.Settings.SoloDirectorHistoryTurnsMax}.`,
            );
          }
          updates.push([patchKey, JSON.stringify(patchValue)]);
        } else if (patchKey === SqliteStore.Settings.BookPassIntervalKey) {
          if (
            !Number.isSafeInteger(patchValue) ||
            patchValue < SqliteStore.Settings.BookPassIntervalMin ||
            patchValue > SqliteStore.Settings.BookPassIntervalMax
          ) {
            throw new RangeError(
              `${patchKey} must be an integer from ${SqliteStore.Settings.BookPassIntervalMin} to ${SqliteStore.Settings.BookPassIntervalMax}.`,
            );
          }
          updates.push([patchKey, JSON.stringify(patchValue)]);
        } else if (patchKey === 'pedantEnabled') {
          if (typeof patchValue !== 'boolean') {
            throw new TypeError('pedantEnabled must be a boolean.');
          }
          updates.push([patchKey, JSON.stringify(patchValue)]);
        } else if (patchKey === 'dailyWarnUsd') {
          if (patchValue !== null && (typeof patchValue !== 'number' || !Number.isFinite(patchValue) || patchValue < 0)) {
            throw new RangeError('dailyWarnUsd must be null or a non-negative finite number.');
          }
          updates.push([patchKey, JSON.stringify(patchValue)]);
        } else if (patchKey === SqliteStore.Settings.AvatarImageModelKey) {
          if (typeof patchValue !== SqliteStore.Settings.StringType) {
            throw new TypeError(SqliteStore.Settings.AvatarImageModelStringError);
          }
          if (SqliteStore.Settings.AvatarImageModelControlPattern.test(patchValue)) {
            throw new RangeError(SqliteStore.Settings.AvatarImageModelControlCharError);
          }
          const trimmedAvatarModel = patchValue.trim();
          if (trimmedAvatarModel !== current.avatarImageModel) {
            updates.push([patchKey, JSON.stringify(trimmedAvatarModel)]);
          }
        } else if (patchKey === SqliteStore.Settings.SceneImageModelKey) {
          if (typeof patchValue !== SqliteStore.Settings.StringType) {
            throw new TypeError(SqliteStore.Settings.SceneImageModelStringError);
          }
          if (SqliteStore.Settings.AvatarImageModelControlPattern.test(patchValue)) {
            throw new RangeError(SqliteStore.Settings.SceneImageModelControlCharError);
          }
          const trimmedSceneModel = patchValue.trim();
          if (trimmedSceneModel !== current.sceneImageModel) {
            updates.push([patchKey, JSON.stringify(trimmedSceneModel)]);
          }
        } else if (patchKey === SqliteStore.Settings.ImageModerationKey) {
          if (patchValue !== null && typeof patchValue !== SqliteStore.Settings.StringType) {
            throw new TypeError(SqliteStore.Settings.ImageModerationTypeError);
          }
          if (patchValue !== null && !ImageModeration.AllValues.includes(patchValue)) {
            throw new RangeError(SqliteStore.Settings.ImageModerationRangeError);
          }
          if (patchValue !== current.imageModeration) {
            updates.push([patchKey, JSON.stringify(patchValue)]);
          }
        } else if (patchKey === SqliteStore.Settings.ImageSafetyToleranceKey) {
          if (patchValue !== null && typeof patchValue !== SqliteStore.Settings.NumberType) {
            throw new TypeError(SqliteStore.Settings.ImageSafetyToleranceTypeError);
          }
          if (
            patchValue !== null &&
            (
              !Number.isInteger(patchValue) ||
              patchValue < ImageSafetyTolerance.Min ||
              patchValue > ImageSafetyTolerance.Max
            )
          ) {
            throw new RangeError(SqliteStore.Settings.ImageSafetyToleranceRangeError);
          }
          if (patchValue !== current.imageSafetyTolerance) {
            updates.push([patchKey, JSON.stringify(patchValue)]);
          }
        }
      }

      if (updates.length > 0) {
        const upsertStmt = this.#db.prepare(
          'INSERT INTO settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json',
        );
        for (const [settingKey, settingJson] of updates) {
          upsertStmt.run(settingKey, settingJson);
        }
        this.#bumpChangeSeq();
      }
      return this.getSettings();
    });
  }

  /**
   * @param {{limit?: number, after?: string | null}} options
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {RangeError}
   */
  listCampaigns({ limit = 25, after = null } = {}) {
    const validLimit = this.#validateLimit(limit);
    const totalRow = this.#db.prepare('SELECT COUNT(*) AS total FROM campaigns').get();
    let rows;
    if (after !== null) {
      const cursor = this.#decodeCursor(after, ['updatedAt', 'id']);
      rows = this.#db.prepare(
        `SELECT * FROM campaigns
         WHERE (updated_at < ? OR (updated_at = ? AND id < ?))
         ORDER BY updated_at DESC, id DESC
         LIMIT ?`,
      ).all(cursor.updatedAt, cursor.updatedAt, cursor.id, validLimit + 1);
    } else {
      rows = this.#db.prepare(
        'SELECT * FROM campaigns ORDER BY updated_at DESC, id DESC LIMIT ?',
      ).all(validLimit + 1);
    }

    const defaultSettings = this.getSettings();
    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(0, validLimit) : rows;
    const items = pageRows.map((row) => this.#mapCampaign(row, defaultSettings));
    const nextCursor = hasMore
      ? this.#encodeCursor({
          updatedAt: items[items.length - 1].updatedAt,
          id: items[items.length - 1].id,
        })
      : null;
    return { items, total: Number(totalRow.total), nextCursor };
  }

  /**
   * @param {string} campaignId
   * @returns {object | null}
   * @throws {RangeError}
   */
  getCampaign(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const row = this.#db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
    if (row === undefined) {
      return null;
    }
    return this.#mapCampaign(row, this.getSettings());
  }

  /**
   * @param {Record<string, unknown>} dto
   * @param {{copyWorldDefaults?: boolean}} [options]
   * @returns {object}
   * @throws {Error}
   */
  createCampaign(dto, options = {}) {
    this.#assertPlainObject(
      dto,
      SqliteStore.Settings.ProtocolMessages.CampaignPayloadLabel,
      SqliteStore.Settings.CreateCampaignAllowedKeys,
    );
    this.#assertOptionKeys(
      options,
      SqliteStore.Settings.CreateCampaignOptionKeys,
      SqliteStore.Settings.CreateCampaignOptionsMessage,
    );
    const { copyWorldDefaults = true } = options;
    if (typeof copyWorldDefaults !== SqliteStore.Settings.BooleanType) {
      throw new TypeError(SqliteStore.Settings.CopyWorldDefaultsTypeMessage);
    }
    this.#validateNonEmptyString(dto.title, 'title');
    const title = dto.title.trim();
    const premise = dto.premise === undefined ? '' : dto.premise;
    if (typeof premise !== 'string') {
      throw new TypeError('premise must be a string.');
    }
    const secretPremise = dto.secretPremise === undefined ? SqliteStore.Settings.EmptyText : dto.secretPremise;
    if (typeof secretPremise !== 'string') {
      throw new TypeError(SqliteStore.Settings.SecretPremiseStringError);
    }
    const styleNotes = dto.styleNotes === undefined ? '' : dto.styleNotes;
    if (typeof styleNotes !== 'string') {
      throw new TypeError('styleNotes must be a string.');
    }
    const worldDirection = this.#validateWorldDirection(
      dto[SqliteStore.Settings.WorldDirectionKey],
      SqliteStore.Settings.EmptyText,
    );
    const {
      replyLength,
      prosePov,
      proseTense,
      proseSample,
      styleAnchor,
      proseDensity,
      vocabularyRegister,
      showTell,
      povTightness,
      genreFlavor,
      avoidWords,
      sessionFocus,
      contentCeiling,
      refusalPolicy,
      directorInitiative,
    } = this.#validateProseSettings(dto, SqliteStore.Settings.ProseDefaults);
    const proseContentGuidance = this.#validateContentGuidanceOverride(
      dto[SqliteStore.Settings.ProseContentGuidanceKey],
      null,
      ContentGuidance.defaultProseText(contentCeiling),
      SqliteStore.Settings.ProseContentGuidanceKey,
    );
    const directorContentGuidance = this.#validateContentGuidanceOverride(
      dto[SqliteStore.Settings.DirectorContentGuidanceKey],
      null,
      ContentGuidance.defaultDirectorText(contentCeiling),
      SqliteStore.Settings.DirectorContentGuidanceKey,
    );

    const campaignType = dto.campaignType === undefined ? CampaignType.Ensemble : dto.campaignType;
    CampaignType.label(campaignType);
    const encounterConfig = dto.encounterConfig === undefined
      ? EncounterConfig.empty()
      : EncounterConfig.fromObject(dto.encounterConfig);

    const settings = this.getSettings();
    const encounterPublicOdds = dto.encounterPublicOdds === undefined
      ? settings.publicOdds
      : dto.encounterPublicOdds;
    this.#validateNonNegativeInt(encounterPublicOdds, 'encounterPublicOdds');

    const encounterPrivateOdds = dto.encounterPrivateOdds === undefined
      ? settings.privateOdds
      : dto.encounterPrivateOdds;
    this.#validateNonNegativeInt(encounterPrivateOdds, 'encounterPrivateOdds');

    const defaultScribeInterval = campaignType === CampaignType.Solo ? 0 : settings.scribeInterval;
    const scribeInterval = dto.scribeInterval === undefined
      ? defaultScribeInterval
      : dto.scribeInterval;
    this.#validateNonNegativeInt(scribeInterval, 'scribeInterval');

    const brainAutoApply = this.#validateBrainAutoApply(dto.brainAutoApply);
    const brainAutoApplyDbValue = brainAutoApply === null
      ? null
      : (brainAutoApply ? SqliteStore.Settings.One : SqliteStore.Settings.Zero);

    const timeRollOdds = this.#resolveTimeRollOdds(dto, this.#ruleDefaults.timeRollOdds());

    const defaultSceneState = {
      sceneNumber: 1,
      day: 1,
      timeLabel: TimeOfDay.label(TimeOfDay.Default),
      slotMinutes: SqliteStore.Settings.DefaultSlotMinutes,
      dayOfWeek: null,
      location: '',
      sceneType: SceneType.Public,
      busyLevel: null,
      setting: null,
      placeType: null,
      dealtStreetLife: SqliteStore.Settings.EmptyFrozenArray,
      ambienceDeck: SqliteStore.Settings.EmptyFrozenArray,
      lastTurnAmbience: SqliteStore.Settings.EmptyFrozenArray,
      facts: Object.freeze([]),
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
      style: SceneStyle.None,
      pinnedStyle: null,
    };
    const sceneState = dto.sceneState === undefined
      ? defaultSceneState
      : this.#normalizeSceneState(dto.sceneState, defaultSceneState);

    const messages = SqliteStore.Settings.ProtocolMessages;
    const defaultRules = this.#ruleDefaults.list();
    const ruleSwitches = dto.ruleSwitches === undefined ? {} : dto.ruleSwitches;
    this.#assertPlainObject(ruleSwitches, messages.RuleSwitchesLabel, defaultRules.map((rule) => rule.ruleId));
    for (const switchValue of Object.values(ruleSwitches)) {
      if (typeof switchValue !== 'boolean') {
        throw new TypeError(messages.RuleSwitchType);
      }
    }
    const campaignRules = defaultRules.map((rule) => new CampaignRule({
      ruleId: rule.ruleId,
      title: rule.title,
      stages: rule.stages,
      style: rule.style,
      text: rule.text,
      enabled: ruleSwitches[rule.ruleId] ?? rule.enabled,
      position: rule.position,
    }));

    const createBaseModels = CampaignModelSettings.normalizeModels(settings.models);
    for (const optionalSlot of CampaignModelSettings.Settings.OptionalSlotSet) {
      createBaseModels[optionalSlot] = CampaignModelSettings.Settings.EmptyText;
    }
    const models = dto.models === undefined
      ? createBaseModels
      : CampaignModelSettings.mergeModelsPatch(createBaseModels, dto.models).models;
    const sampling = dto.sampling === undefined
      ? CampaignModelSettings.normalizeSampling(settings.sampling)
      : CampaignModelSettings.mergeSamplingPatch(settings.sampling, dto.sampling).sampling;
    const visualStyle = CampaignVisualStyle.normalize(dto.visualStyle);
    const worldDefault = this.#worldDefaults.requireSetKey(dto.worldDefault ?? null);
    const worldDefaultExplicit = this.#resolveWorldDefaultExplicit(
      dto[SqliteStore.Settings.WorldDefaultExplicitKey],
      worldDefault,
      contentCeiling,
    );
    const worldDefaultVariants = this.#worldDefaults.requireVariants(worldDefault, dto.worldDefaultVariants);
    const ambienceCadence = this.#validateAmbienceCadence(dto.ambienceCadence, AmbienceCadence.Default);
    let streetLifePools;
    if (dto.streetLifePools !== undefined) {
      streetLifePools = WorldDefaults.normalizePools(dto.streetLifePools);
    } else if (copyWorldDefaults && worldDefault !== null) {
      streetLifePools = this.#worldDefaults.setByKey(worldDefault).poolsFor(worldDefaultExplicit);
    } else {
      streetLifePools = SqliteStore.Settings.EmptyFrozenArray;
    }

    const campaignId = randomUUID();
    const now = new Date().toISOString();

    return this.#runTransaction(() => {
      this.#db.prepare(SqliteStore.Settings.InsertCampaignSql).run(
        campaignId,
        title,
        premise,
        secretPremise,
        styleNotes,
        worldDirection,
        proseContentGuidance,
        directorContentGuidance,
        replyLength,
        prosePov,
        proseTense,
        proseSample,
        styleAnchor,
        proseDensity,
        vocabularyRegister,
        showTell,
        povTightness,
        genreFlavor,
        avoidWords,
        sessionFocus,
        contentCeiling,
        refusalPolicy,
        directorInitiative,
        JSON.stringify(sceneState),
        encounterPublicOdds,
        encounterPrivateOdds,
        scribeInterval,
        brainAutoApplyDbValue,
        timeRollOdds,
        campaignType,
        encounterConfig.toJson(),
        JSON.stringify(models),
        JSON.stringify(sampling),
        JSON.stringify(visualStyle),
        now,
        now,
        worldDefault,
        worldDefaultExplicit ? SqliteStore.Settings.One : SqliteStore.Settings.Zero,
        ambienceCadence,
        JSON.stringify(streetLifePools),
        now,
        now,
      );
      CampaignProtocolCopy.insertRules(this.#db, campaignId, campaignRules, now);
      CampaignProtocolCopy.insertStyleProfiles(this.#db, campaignId, settings.sceneStyleProfiles, now);
      if (copyWorldDefaults && worldDefault !== null) {
        this.#copyWorldDefaultHeadings(campaignId, worldDefault, worldDefaultVariants, worldDefaultExplicit);
      }
      this.#bumpChangeSeq();
      const insertedRow = this.#db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
      return this.#mapCampaign(insertedRow, settings);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string | null} isoTimestamp
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  setCampaignWorldStateMigratedAt(campaignId, isoTimestamp) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    let normalizedTimestamp = null;
    if (isoTimestamp !== null) {
      this.#validateNonEmptyString(isoTimestamp, settings.WorldStateMigratedAtField);
      normalizedTimestamp = isoTimestamp.trim();
    }
    return this.#runTransaction(() => {
      const now = new Date().toISOString();
      const result = this.#db.prepare(settings.UpdateCampaignWorldStateMigratedAtSql).run(
        normalizedTimestamp,
        now,
        campaignId,
      );
      if (Number(result.changes) === settings.Zero) {
        return null;
      }
      this.#bumpChangeSeq();
      return this.getCampaign(campaignId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string | null} isoTimestamp
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  setCampaignRelationshipsRestructuredAt(campaignId, isoTimestamp) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    let normalizedTimestamp = null;
    if (isoTimestamp !== null) {
      this.#validateNonEmptyString(isoTimestamp, settings.RelationshipsRestructuredAtField);
      normalizedTimestamp = isoTimestamp.trim();
    }
    return this.#runTransaction(() => {
      const now = new Date().toISOString();
      const result = this.#db.prepare(settings.UpdateCampaignRelationshipsRestructuredAtSql).run(
        normalizedTimestamp,
        now,
        campaignId,
      );
      if (Number(result.changes) === settings.Zero) {
        return null;
      }
      this.#bumpChangeSeq();
      return this.getCampaign(campaignId);
    });
  }

  /**
   * @param {string} campaignId
   * @returns {number}
   * @throws {TypeError | RangeError}
   */
  getMaxTurnSeq(campaignId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    const row = this.#db.prepare(settings.SelectMaxTurnSeqSql).get(campaignId);
    return row === undefined ? settings.Zero : Number(row.max_seq);
  }

  /**
   * @param {string} campaignId
   * @param {number} seq
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  setCampaignWorldStateLastTurnSeq(campaignId, seq) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    if (typeof seq !== settings.BeatSegment.NumberType) {
      throw new TypeError(settings.WorldStateLastTurnSeqTypeError);
    }
    if (!Number.isSafeInteger(seq) || seq < settings.Zero) {
      throw new RangeError(settings.WorldStateLastTurnSeqRangeError);
    }
    return this.#runTransaction(() => {
      const now = new Date().toISOString();
      const result = this.#db.prepare(settings.UpdateCampaignWorldStateLastTurnSeqSql).run(
        seq,
        now,
        campaignId,
      );
      if (Number(result.changes) === settings.Zero) {
        return null;
      }
      this.#bumpChangeSeq();
      return this.getCampaign(campaignId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {number} maxSeq
   * @param {string} now
   * @returns {void}
   */
  #clampCampaignWorldStateLastTurnSeq(campaignId, maxSeq, now) {
    const settings = SqliteStore.Settings;
    const clampedMax = Math.max(settings.Zero, maxSeq);
    this.#db.prepare(settings.ClampCampaignWorldStateLastTurnSeqSql).run(clampedMax, now, campaignId);
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {Error}
   */
  updateCampaign(campaignId, patch) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const protocolMessages = SqliteStore.Settings.ProtocolMessages;
    this.#assertPlainObject(patch, protocolMessages.CampaignPatchLabel, null);
    if (Object.hasOwn(patch, 'campaignType')) {
      throw new RangeError(SqliteStore.Settings.SoloMessages.CampaignTypeImmutable);
    }
    const allowedKeys = new Set([
      'title',
      'premise',
      SqliteStore.Settings.SecretPremiseKey,
      'styleNotes',
      SqliteStore.Settings.WorldDirectionKey,
      SqliteStore.Settings.ProseContentGuidanceKey,
      SqliteStore.Settings.DirectorContentGuidanceKey,
      SqliteStore.Settings.ProseKeys.ReplyLength,
      SqliteStore.Settings.ProseKeys.ProsePov,
      SqliteStore.Settings.ProseKeys.ProseTense,
      SqliteStore.Settings.ProseKeys.ProseSample,
      SqliteStore.Settings.ProseKeys.StyleAnchor,
      SqliteStore.Settings.ProseKeys.ProseDensity,
      SqliteStore.Settings.ProseKeys.VocabularyRegister,
      SqliteStore.Settings.ProseKeys.ShowTell,
      SqliteStore.Settings.ProseKeys.PovTightness,
      SqliteStore.Settings.ProseKeys.GenreFlavor,
      SqliteStore.Settings.ProseKeys.AvoidWords,
      SqliteStore.Settings.ProseKeys.SessionFocus,
      SqliteStore.Settings.ProseKeys.ContentCeiling,
      SqliteStore.Settings.ProseKeys.RefusalPolicy,
      SqliteStore.Settings.ProseKeys.DirectorInitiative,
      'playerCharacterId',
      'sceneState',
      'encounterConfig',
      'encounterPublicOdds',
      'encounterPrivateOdds',
      'scribeInterval',
      SqliteStore.Settings.BrainAutoApplyField,
      SqliteStore.Settings.TimeRollOddsField,
      SqliteStore.Settings.AutoAdvanceClockField,
      'rules',
      protocolMessages.SceneStylesLabel,
      protocolMessages.SceneStyleProfilesLabel,
      SqliteStore.Settings.EncounterNpcPresenceField,
      SqliteStore.Settings.VisualStyleKey,
      CampaignModelSettings.Settings.ModelsKey,
      CampaignModelSettings.Settings.SamplingKey,
      SqliteStore.Settings.WorldDefaultKey,
      SqliteStore.Settings.WorldDefaultExplicitKey,
      SqliteStore.Settings.AmbienceCadenceKey,
      SqliteStore.Settings.StreetLifePoolsKey,
    ]);
    for (const patchKey of Object.keys(patch)) {
      if (!allowedKeys.has(patchKey)) {
        throw new RangeError(`Unsupported campaign field: ${patchKey}`);
      }
    }
    if (
      Object.hasOwn(patch, protocolMessages.SceneStylesLabel) &&
      patch[protocolMessages.SceneStylesLabel] !== undefined &&
      Object.hasOwn(patch, protocolMessages.SceneStyleProfilesLabel) &&
      patch[protocolMessages.SceneStyleProfilesLabel] !== undefined
    ) {
      throw new RangeError(protocolMessages.SceneStylesAndProfilesMutualExclusion);
    }

    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
      if (existingRow === undefined) {
        return null;
      }
      const defaultSettings = this.getSettings();
      const existing = this.#mapCampaign(existingRow, defaultSettings);

      let title = existing.title;
      if (patch.title !== undefined) {
        this.#validateNonEmptyString(patch.title, 'title');
        title = patch.title.trim();
      }
      let premise = existing.premise;
      if (patch.premise !== undefined) {
        if (typeof patch.premise !== 'string') {
          throw new TypeError('premise must be a string.');
        }
        premise = patch.premise;
      }
      let secretPremise = existing.secretPremise;
      if (patch.secretPremise !== undefined) {
        if (typeof patch.secretPremise !== 'string') {
          throw new TypeError(SqliteStore.Settings.SecretPremiseStringError);
        }
        secretPremise = patch.secretPremise;
      }
      let styleNotes = existing.styleNotes;
      if (patch.styleNotes !== undefined) {
        if (typeof patch.styleNotes !== 'string') {
          throw new TypeError('styleNotes must be a string.');
        }
        styleNotes = patch.styleNotes;
      }
      const worldDirection = this.#validateWorldDirection(
        patch[SqliteStore.Settings.WorldDirectionKey],
        existing.worldDirection,
      );
      const {
        replyLength,
        prosePov,
        proseTense,
        proseSample,
        styleAnchor,
        proseDensity,
        vocabularyRegister,
        showTell,
        povTightness,
        genreFlavor,
        avoidWords,
        sessionFocus,
        contentCeiling,
        refusalPolicy,
        directorInitiative,
      } = this.#validateProseSettings(patch, existing);
      const proseContentGuidance = this.#validateContentGuidanceOverride(
        patch[SqliteStore.Settings.ProseContentGuidanceKey],
        existing.proseContentGuidance,
        ContentGuidance.defaultProseText(contentCeiling),
        SqliteStore.Settings.ProseContentGuidanceKey,
      );
      const directorContentGuidance = this.#validateContentGuidanceOverride(
        patch[SqliteStore.Settings.DirectorContentGuidanceKey],
        existing.directorContentGuidance,
        ContentGuidance.defaultDirectorText(contentCeiling),
        SqliteStore.Settings.DirectorContentGuidanceKey,
      );
      let playerCharacterId = existing.playerCharacterId;
      if (patch.playerCharacterId !== undefined) {
        if (patch.playerCharacterId !== null) {
          this.#validateNonEmptyString(patch.playerCharacterId, 'playerCharacterId');
          const charRow = this.#db.prepare(
            'SELECT id FROM characters WHERE id = ? AND campaign_id = ?',
          ).get(patch.playerCharacterId, campaignId);
          if (charRow === undefined) {
            throw new RangeError(`Player character does not belong to campaign: ${patch.playerCharacterId}`);
          }
        }
        playerCharacterId = patch.playerCharacterId;
      }
      let sceneState = existing.sceneState;
      let clearSceneAmbience = false;
      if (patch.sceneState !== undefined) {
        sceneState = this.#normalizeSceneState(patch.sceneState, existing.sceneState);
        const locationChanged =
          sceneState.location.trim().toLowerCase() !== existing.sceneState.location.trim().toLowerCase();
        const settingChanged = sceneState.setting !== existing.sceneState.setting;
        if ((locationChanged || settingChanged) && patch.sceneState.placeType === undefined) {
          clearSceneAmbience = true;
        }
      }
      if (
        existing.campaignType === CampaignType.Solo &&
        patch.playerCharacterId !== undefined &&
        playerCharacterId !== null &&
        sceneState.presentIds.length === 0
      ) {
        sceneState = {
          ...sceneState,
          presentIds: [playerCharacterId],
          remoteIds: sceneState.remoteIds.filter((remoteId) => remoteId !== playerCharacterId),
        };
      }
      let encounterConfigJson = existingRow.encounter_config_json;
      if (patch.encounterConfig !== undefined) {
        encounterConfigJson = EncounterConfig.fromObject(patch.encounterConfig).toJson();
      }
      let encounterPublicOdds = existing.encounterPublicOdds;
      if (patch.encounterPublicOdds !== undefined) {
        this.#validateNonNegativeInt(patch.encounterPublicOdds, 'encounterPublicOdds');
        encounterPublicOdds = patch.encounterPublicOdds;
      }
      let encounterPrivateOdds = existing.encounterPrivateOdds;
      if (patch.encounterPrivateOdds !== undefined) {
        this.#validateNonNegativeInt(patch.encounterPrivateOdds, 'encounterPrivateOdds');
        encounterPrivateOdds = patch.encounterPrivateOdds;
      }
      let scribeInterval = existing.scribeInterval;
      if (patch.scribeInterval !== undefined) {
        this.#validateNonNegativeInt(patch.scribeInterval, 'scribeInterval');
        scribeInterval = patch.scribeInterval;
      }
      let brainAutoApply = existing.brainAutoApply;
      if (patch.brainAutoApply !== undefined) {
        brainAutoApply = this.#validateBrainAutoApply(patch.brainAutoApply);
      }
      const brainAutoApplyDbValue = brainAutoApply === null
        ? null
        : (brainAutoApply ? SqliteStore.Settings.One : SqliteStore.Settings.Zero);
      const timeRollOdds = this.#resolveTimeRollOdds(patch, existing.timeRollOdds);
      let modelsJson = existingRow.models_json;
      if (patch.models !== undefined) {
        const storedRawModels = JSON.parse(existingRow.models_json);
        const patchBaseModels = { ...existing.models };
        for (const optionalSlot of CampaignModelSettings.Settings.OptionalSlotSet) {
          patchBaseModels[optionalSlot] =
            CharacterCard.isPlainObject(storedRawModels) &&
            typeof storedRawModels[optionalSlot] === SqliteStore.Settings.StringType
              ? storedRawModels[optionalSlot].trim()
              : CampaignModelSettings.Settings.EmptyText;
        }
        modelsJson = JSON.stringify(CampaignModelSettings.mergeModelsPatch(patchBaseModels, patch.models).models);
      }
      let sampling = existing.sampling;
      if (patch.sampling !== undefined) {
        sampling = CampaignModelSettings.mergeSamplingPatch(existing.sampling, patch.sampling).sampling;
      }
      let visualStyle = existing.visualStyle;
      if (patch.visualStyle !== undefined) {
        visualStyle = CampaignVisualStyle.normalize(patch.visualStyle);
      }
      let worldDefault = existing.worldDefault;
      if (patch.worldDefault !== undefined) {
        worldDefault = this.#worldDefaults.requireSetKey(patch.worldDefault);
      }
      const rawNextWorldDefaultExplicit = patch[SqliteStore.Settings.WorldDefaultExplicitKey] !== undefined
        ? patch[SqliteStore.Settings.WorldDefaultExplicitKey]
        : (patch.worldDefault === null ? false : existing.worldDefaultExplicit);
      const worldDefaultExplicit = this.#resolveWorldDefaultExplicit(
        rawNextWorldDefaultExplicit,
        worldDefault,
        contentCeiling,
      );
      const worldDefaultChanged = worldDefault !== existing.worldDefault;
      const worldDefaultExplicitChanged = worldDefaultExplicit !== existing.worldDefaultExplicit;
      const ambienceCadence = this.#validateAmbienceCadence(patch.ambienceCadence, existing.ambienceCadence);
      let streetLifePools = existing.streetLifePools;
      if (patch.streetLifePools !== undefined) {
        streetLifePools = WorldDefaults.normalizePools(patch.streetLifePools);
      } else if ((worldDefaultChanged || worldDefaultExplicitChanged) && worldDefault !== null) {
        const targetPools = this.#worldDefaults.setByKey(worldDefault).poolsFor(worldDefaultExplicit);
        if (
          targetPools.length > SqliteStore.Settings.ZeroValue &&
          this.#shouldReplaceStockPools(existing.streetLifePools, targetPools)
        ) {
          streetLifePools = targetPools;
        }
      }
      const poolsChanged = !WorldDefaults.poolsEqual(existing.streetLifePools, streetLifePools);
      if (clearSceneAmbience) {
        sceneState = {
          ...sceneState,
          placeType: null,
          dealtStreetLife: SqliteStore.Settings.EmptyFrozenArray,
          ambienceDeck: SqliteStore.Settings.EmptyFrozenArray,
          lastTurnAmbience: SqliteStore.Settings.EmptyFrozenArray,
        };
      }
      if (
        patch.streetLifePools !== undefined ||
        poolsChanged ||
        worldDefaultChanged ||
        worldDefaultExplicitChanged
      ) {
        sceneState = this.#clearMismatchedCampaignSceneState(
          sceneState,
          streetLifePools,
          poolsChanged || worldDefaultChanged || worldDefaultExplicitChanged,
        );
      }

      const now = new Date().toISOString();
      this.#db.prepare(SqliteStore.Settings.UpdateCampaignSql).run(
        title,
        premise,
        secretPremise,
        styleNotes,
        worldDirection,
        proseContentGuidance,
        directorContentGuidance,
        replyLength,
        prosePov,
        proseTense,
        proseSample,
        styleAnchor,
        proseDensity,
        vocabularyRegister,
        showTell,
        povTightness,
        genreFlavor,
        avoidWords,
        sessionFocus,
        contentCeiling,
        refusalPolicy,
        directorInitiative,
        playerCharacterId,
        JSON.stringify(sceneState),
        encounterConfigJson,
        encounterPublicOdds,
        encounterPrivateOdds,
        scribeInterval,
        brainAutoApplyDbValue,
        timeRollOdds,
        modelsJson,
        JSON.stringify(sampling),
        JSON.stringify(visualStyle),
        worldDefault,
        worldDefaultExplicit ? SqliteStore.Settings.One : SqliteStore.Settings.Zero,
        ambienceCadence,
        JSON.stringify(streetLifePools),
        now,
        campaignId,
      );
      if ((worldDefaultChanged || worldDefaultExplicitChanged) && worldDefault !== null) {
        this.#copyWorldDefaultHeadings(
          campaignId,
          worldDefault,
          this.#worldDefaults.requireVariants(worldDefault, undefined),
          worldDefaultExplicit,
          true,
        );
      }
      const messages = SqliteStore.Settings.ProtocolMessages;
      if (patch.rules !== undefined) {
        if (!Array.isArray(patch.rules)) {
          throw new TypeError(CampaignRule.Settings.ListTypeMessage);
        }
        for (const ruleEdit of patch.rules) {
          this.#assertPlainObject(ruleEdit, messages.RuleItemLabel, SqliteStore.Settings.RuleEditKeys);
          this.#validateNonEmptyString(ruleEdit.ruleId, CampaignRule.Settings.FieldNames.RuleId);
          if (ruleEdit.enabled === undefined && ruleEdit.text === undefined) {
            throw new RangeError(messages.RuleNothingToChange);
          }
          if (ruleEdit.enabled !== undefined && typeof ruleEdit.enabled !== 'boolean') {
            throw new TypeError(messages.RuleEnabledType);
          }
          if (ruleEdit.text !== undefined && typeof ruleEdit.text !== 'string') {
            throw new TypeError(messages.RuleTextType);
          }
          if (ruleEdit.text !== undefined && ruleEdit.text.trim().length === 0) {
            throw new RangeError(messages.RuleTextEmpty);
          }
          const enabledFlag = ruleEdit.enabled === undefined
            ? null
            : CampaignProtocolCopy.flagFrom(ruleEdit.enabled);
          const trimmedText = ruleEdit.text === undefined ? null : ruleEdit.text.trim();
          const defaultRule = this.#ruleDefaults.byId(ruleEdit.ruleId);
          const textCustomizedFlag = trimmedText === null
            ? null
            : CampaignProtocolCopy.flagFrom(defaultRule === null || trimmedText !== defaultRule.text);
          const result = this.#db.prepare(SqliteStore.Settings.UpdateCampaignRuleSql).run(
            enabledFlag,
            trimmedText,
            textCustomizedFlag,
            now,
            campaignId,
            ruleEdit.ruleId,
          );
          if (Number(result.changes) === SqliteStore.Settings.NoRows) {
            if (defaultRule === null) {
              throw new RangeError(`${messages.RuleUnknown}${ruleEdit.ruleId}`);
            }
            const insertedRule = new CampaignRule({
              ruleId: defaultRule.ruleId,
              title: defaultRule.title,
              stages: defaultRule.stages,
              style: defaultRule.style,
              text: trimmedText ?? defaultRule.text,
              enabled: ruleEdit.enabled ?? defaultRule.enabled,
              position: defaultRule.position,
              textCustomized: textCustomizedFlag === CampaignProtocolCopy.Settings.EnabledFlag,
            });
            CampaignProtocolCopy.insertRules(this.#db, campaignId, [insertedRule], now);
          }
        }
      }
      if (patch.sceneStyles !== undefined) {
        this.#assertPlainObject(patch.sceneStyles, messages.SceneStylesLabel, SceneStyle.EditableValues);
        const existingStyleRows = new Map(
          this.#db.prepare(SqliteStore.Settings.SelectCampaignStylesSql).all(campaignId).map((row) => [row.style, row]),
        );
        const upsertStyleStmt = this.#db.prepare(SqliteStore.Settings.UpsertCampaignStyleSql);
        for (const [style, styleText] of Object.entries(patch.sceneStyles)) {
          if (styleText === undefined) {
            continue;
          }
          const validated = SceneStyleProfile.fromText(style, styleText);
          const customizedFlag = CampaignProtocolCopy.flagFrom(validated.text !== SceneStyle.Defaults[style]);
          const existingStyleRow = existingStyleRows.get(style);
          if (
            existingStyleRow !== undefined &&
            existingStyleRow.text === validated.text &&
            Number(existingStyleRow.customized) === customizedFlag
          ) {
            continue;
          }
          upsertStyleStmt.run(
            campaignId,
            style,
            validated.text,
            customizedFlag,
            now,
            now,
          );
        }
      }
      if (patch.sceneStyleProfiles !== undefined) {
        this.#assertPlainObject(patch.sceneStyleProfiles, messages.SceneStyleProfilesLabel, SceneStyle.EditableValues);
        const existingStyleRows = new Map(
          this.#db.prepare(SqliteStore.Settings.SelectCampaignStylesSql).all(campaignId).map((row) => [row.style, row]),
        );
        const currentProfiles = this.getCampaignSceneStyleProfiles(campaignId);
        const upsertProfileStmt = this.#db.prepare(SqliteStore.Settings.UpsertCampaignStyleProfileSql);
        for (const [style, profilePatch] of Object.entries(patch.sceneStyleProfiles)) {
          if (profilePatch === undefined) {
            continue;
          }
          const baseProfile = currentProfiles?.[style] ?? SceneStyleProfile.defaultProfile(style);
          const validated = SceneStyleProfile.validate(style, profilePatch, baseProfile);
          const customizedFlag = CampaignProtocolCopy.flagFrom(validated.text !== SceneStyle.Defaults[style]);
          const existingStyleRow = existingStyleRows.get(style);
          if (
            existingStyleRow !== undefined &&
            existingStyleRow.text === validated.text &&
            Number(existingStyleRow.customized) === customizedFlag &&
            existingStyleRow.prose_density === validated.proseDensity &&
            existingStyleRow.show_tell === validated.showTell &&
            existingStyleRow.prose_sample === validated.proseSample
          ) {
            continue;
          }
          upsertProfileStmt.run(
            campaignId,
            style,
            validated.text,
            customizedFlag,
            validated.proseDensity,
            validated.showTell,
            validated.proseSample,
            now,
            now,
          );
        }
      }
      if (patch.encounterNpcPresence !== undefined) {
        const settings = SqliteStore.Settings;
        const npcMessages = settings.EncounterNpcPresenceMessages;
        if (!Array.isArray(patch.encounterNpcPresence)) {
          throw new TypeError(npcMessages.NotArray);
        }
        if (patch.encounterNpcPresence.length > settings.MaxBatchNpcPresenceUpdates) {
          throw new RangeError(npcMessages.TooMany);
        }
        const seenNpcIds = new Set();
        const normalizedEncounterNpcPresence = [];
        for (const presenceEntry of patch.encounterNpcPresence) {
          this.#assertPlainObject(
            presenceEntry,
            settings.EncounterNpcPresenceLabel,
            settings.EncounterNpcPresenceEntryKeys,
          );
          this.#validateNonEmptyString(presenceEntry.id, settings.EncounterNpcPresenceIdField);
          const trimmedNpcId = presenceEntry.id.trim();
          if (seenNpcIds.has(trimmedNpcId)) {
            throw new RangeError(npcMessages.DuplicateId);
          }
          seenNpcIds.add(trimmedNpcId);
          if (!EncounterNpcPresence.isValid(presenceEntry.presence)) {
            throw new RangeError(npcMessages.InvalidPresence);
          }
          normalizedEncounterNpcPresence.push({
            id: trimmedNpcId,
            presence: presenceEntry.presence,
          });
        }
        if (normalizedEncounterNpcPresence.length > settings.ZeroValue) {
          let cachedMaxTurnSeq = null;
          const selectNpcStmt = this.#db.prepare(settings.SelectEncounterNpcPresenceSql);
          const updateNpcStmt = this.#db.prepare(settings.UpdateEncounterNpcPresenceSql);
          for (const npcEntry of normalizedEncounterNpcPresence) {
            const npcRow = selectNpcStmt.get(campaignId, npcEntry.id);
            if (npcRow === undefined) {
              throw new RangeError(`${npcMessages.NotFoundPrefix}${npcEntry.id}`);
            }
            const activeFlag = npcEntry.presence === EncounterNpcPresence.Active
              ? settings.NpcActiveFlag
              : settings.NpcInactiveFlag;
            let leftTurnSeq = null;
            if (npcEntry.presence === EncounterNpcPresence.Departed) {
              if (npcRow.presence === EncounterNpcPresence.Departed && npcRow.left_turn_seq !== null) {
                leftTurnSeq = Number(npcRow.left_turn_seq);
              } else {
                if (cachedMaxTurnSeq === null) {
                  const maxTurnRow = this.#db.prepare(settings.SelectMaxTurnSeqSql).get(campaignId);
                  cachedMaxTurnSeq = Number(maxTurnRow.max_seq);
                }
                leftTurnSeq = cachedMaxTurnSeq;
              }
            }
            updateNpcStmt.run(activeFlag, npcEntry.presence, leftTurnSeq, now, campaignId, npcEntry.id);
          }
        }
      }
      this.#bumpChangeSeq();
      const updatedRow = this.#db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
      return this.#mapCampaign(updatedRow, defaultSettings);
    });
  }

  /**
   * @param {string} campaignId
   * @returns {boolean}
   * @throws {Error}
   */
  deleteCampaign(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare('SELECT id FROM campaigns WHERE id = ?').get(campaignId);
      if (existingRow === undefined) {
        return false;
      }
      this.#db.prepare('DELETE FROM turns WHERE campaign_id = ?').run(campaignId);
      this.#db.prepare('UPDATE campaigns SET player_character_id = NULL WHERE id = ?').run(campaignId);
      this.#db.prepare('DELETE FROM campaigns WHERE id = ?').run(campaignId);
      this.#bumpChangeSeq();
      return true;
    });
  }

  /**
   * @returns {string[]}
   */
  listModelOverrides() {
    const rows = this.#db.prepare(
      'SELECT DISTINCT model_override FROM characters WHERE archived = 0 AND model_override IS NOT NULL',
    ).all();
    return rows.map((row) => row.model_override);
  }

  /**
   * @returns {string[]}
   * @throws {SyntaxError}
   */
  listAllCampaignModels() {
    const rows = this.#db.prepare(SqliteStore.Settings.SelectAllCampaignModelsSql).all();
    const modelIds = new Set();
    for (const row of rows) {
      const normalized = CampaignModelSettings.normalizeModels(JSON.parse(row.models_json));
      for (const slotKey of CampaignModelSettings.Settings.Slots) {
        const trimmed = normalized[slotKey].trim();
        if (trimmed.length > CampaignModelSettings.Settings.Zero) {
          modelIds.add(trimmed);
        }
      }
    }
    return [...modelIds];
  }

  /**
   * @param {string} campaignId
   * @param {{includeArchived?: boolean, limit?: number, after?: string | null, query?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {Error}
   */
  listCharacters(campaignId, { includeArchived = false, limit = 25, after = null, query = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    if (typeof includeArchived !== 'boolean') {
      throw new TypeError('includeArchived must be a boolean.');
    }
    const validLimit = this.#validateLimit(limit);
    let normalizedQuery = null;
    if (query !== null) {
      if (typeof query !== 'string') {
        throw new TypeError('query must be null or a string.');
      }
      if (query.length > SqliteStore.Settings.MaxCharacterQueryLength) {
        throw new RangeError(`query must be at most ${SqliteStore.Settings.MaxCharacterQueryLength} characters.`);
      }
      if (SqliteStore.Settings.ControlCharPattern.test(query)) {
        throw new RangeError('query must not contain control characters.');
      }
      const trimmedQuery = query.trim();
      if (trimmedQuery.length > 0) {
        normalizedQuery = trimmedQuery;
      }
    }

    const archivedClause = includeArchived ? '' : ' AND c.archived = 0';
    const escapeChar = SqliteStore.Settings.LikeEscapeChar;
    let queryClause = '';
    const filterParams = [campaignId];
    if (normalizedQuery !== null) {
      const foldedQuery = normalizedQuery.replace(
        SqliteStore.Settings.AsciiUpperPattern,
        (letter) => letter.toLowerCase(),
      );
      const escapedQuery = foldedQuery
        .replaceAll(escapeChar, `${escapeChar}${escapeChar}`)
        .replaceAll('%', `${escapeChar}%`)
        .replaceAll('_', `${escapeChar}_`);
      const likePattern = `%${escapedQuery}%`;
      queryClause = `
        AND (
          lower(c.name) LIKE ? ESCAPE '${escapeChar}'
          OR lower(c.slug) LIKE ? ESCAPE '${escapeChar}'
          OR EXISTS (
            SELECT 1
            FROM json_each(c.aliases_json)
            WHERE lower(CAST(value AS TEXT)) LIKE ? ESCAPE '${escapeChar}'
          )
        )`;
      filterParams.push(likePattern, likePattern, likePattern);
    }

    const totalRow = this.#db.prepare(
      `SELECT COUNT(*) AS total FROM characters c WHERE c.campaign_id = ?${archivedClause}${queryClause}`,
    ).get(...filterParams);

    let rows;
    if (after !== null) {
      const cursor = this.#decodeCursor(after, ['name', 'id']);
      rows = this.#db.prepare(
        `${SqliteStore.Settings.CharacterSelectFromSql}
         WHERE c.campaign_id = ?${archivedClause}${queryClause}
           AND (c.name > ? OR (c.name = ? AND c.id > ?))
         ORDER BY c.name ASC, c.id ASC
         LIMIT ?`,
      ).all(...filterParams, cursor.name, cursor.name, cursor.id, validLimit + 1);
    } else {
      rows = this.#db.prepare(
        `${SqliteStore.Settings.CharacterSelectFromSql}
         WHERE c.campaign_id = ?${archivedClause}${queryClause}
         ORDER BY c.name ASC, c.id ASC
         LIMIT ?`,
      ).all(...filterParams, validLimit + 1);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(0, validLimit) : rows;
    const items = this.#mapCharacters(pageRows);
    const nextCursor = hasMore
      ? this.#encodeCursor({
          name: items[items.length - 1].name,
          id: items[items.length - 1].id,
        })
      : null;
    return { items, total: Number(totalRow.total), nextCursor };
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {object | null}
   * @throws {RangeError}
   */
  getCharacter(campaignId, characterId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    const row = this.#db.prepare(
      `${SqliteStore.Settings.CharacterSelectFromSql} WHERE c.campaign_id = ? AND c.id = ?`,
    ).get(campaignId, characterId);
    if (row === undefined) {
      return null;
    }
    return this.#mapCharacter(row);
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} dto
   * @returns {object}
   * @throws {Error}
   */
  createCharacter(campaignId, dto) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    if (dto === null || typeof dto !== 'object' || Array.isArray(dto)) {
      throw new TypeError('Character payload must be an object.');
    }
    this.#validateSlug(dto.slug);
    this.#validateNonEmptyString(dto.name, 'name');
    const name = dto.name.trim();
    const tier = dto.tier === undefined ? CharacterTier.Main : dto.tier;
    CharacterTier.label(tier);
    const avatarToken = dto.avatarToken === undefined ? AvatarToken.Slate : dto.avatarToken;
    AvatarToken.label(avatarToken);

    let avatarInitials;
    if (dto.avatarInitials !== undefined) {
      this.#validateNonEmptyString(dto.avatarInitials, 'avatarInitials');
      avatarInitials = dto.avatarInitials.trim().slice(0, 4);
    } else {
      const nameParts = name.split(/\s+/);
      avatarInitials = nameParts.length >= 2
        ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
        : nameParts[0].slice(0, 2).toUpperCase();
    }

    const aliases = dto.aliases === undefined ? [] : this.#validateStringArray(dto.aliases, 'aliases');
    const isPlayer = dto.isPlayer === undefined ? false : dto.isPlayer;
    if (typeof isPlayer !== 'boolean') {
      throw new TypeError('isPlayer must be a boolean.');
    }
    const archived = dto.archived === undefined ? false : dto.archived;
    if (typeof archived !== 'boolean') {
      throw new TypeError('archived must be a boolean.');
    }
    for (const removedKey of ['persona', 'voiceNotes']) {
      if (Object.hasOwn(dto, removedKey)) {
        throw new TypeError(`Unsupported character field: ${removedKey}`);
      }
    }
    const settings = SqliteStore.Settings;
    const card = dto.card === undefined ? CharacterCard.empty() : CharacterCard.fromObject(dto.card);
    const knowledgeDomains = dto.knowledgeDomains === undefined
      ? Object.freeze([])
      : this.#normalizeKnowledgeDomains(dto.knowledgeDomains);
    const knownGlossaryIds = dto.knownGlossaryIds === undefined
      ? Object.freeze([])
      : this.#normalizeKnownBy(
          dto.knownGlossaryIds,
          settings.CharacterRelationFields.KnownGlossaryIds,
          settings.MaxCharacterKnownGlossaryIds,
        );
    const knownHiddenFeatureCharacterIds = dto.knownHiddenFeatureCharacterIds === undefined
      ? Object.freeze([])
      : this.#normalizeKnownBy(
          dto.knownHiddenFeatureCharacterIds,
          settings.CharacterRelationFields.KnownHiddenFeatureCharacterIds,
          settings.MaxCharacterKnownHiddenFeatures,
        );
    let modelOverride = null;
    if (dto.modelOverride !== undefined && dto.modelOverride !== null) {
      if (typeof dto.modelOverride !== 'string') {
        throw new TypeError('modelOverride must be a string or null.');
      }
      const trimmedOverride = dto.modelOverride.trim();
      modelOverride = trimmedOverride.length > 0 ? trimmedOverride : null;
    }
    let scribeSubjectId = null;
    if (dto.scribeSubjectId !== undefined && dto.scribeSubjectId !== null) {
      this.#validateNonEmptyString(dto.scribeSubjectId, 'scribeSubjectId');
      scribeSubjectId = dto.scribeSubjectId.trim();
    }
    let sourceTemplateId = null;
    if (dto.sourceTemplateId !== undefined && dto.sourceTemplateId !== null) {
      this.#validateNonEmptyString(dto.sourceTemplateId, SqliteStore.Settings.SourceTemplateIdField);
      sourceTemplateId = dto.sourceTemplateId.trim();
    }

    const characterId = randomUUID();
    const now = new Date().toISOString();

    return this.#runTransaction(() => {
      if (sourceTemplateId !== null) {
        const templateRow = this.#db.prepare(
          SqliteStore.Settings.SelectCharacterTemplateExistsSql,
        ).get(sourceTemplateId);
        if (templateRow === undefined) {
          throw new RangeError(`${SqliteStore.Settings.UnknownSourceTemplatePrefix}${sourceTemplateId}`);
        }
      }
      this.#db.prepare(
        `INSERT INTO characters (
          id, campaign_id, slug, scribe_subject_id, source_template_id, name, aliases_json, is_player,
          tier, model_override, card_json, knowledge_domains_json, avatar_token, avatar_initials,
          archived, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        characterId,
        campaignId,
        dto.slug,
        scribeSubjectId,
        sourceTemplateId,
        name,
        JSON.stringify(aliases),
        isPlayer ? 1 : 0,
        tier,
        modelOverride,
        this.#serializeCardForStore(card),
        JSON.stringify(knowledgeDomains),
        avatarToken,
        avatarInitials,
        archived ? 1 : 0,
        now,
        now,
      );
      if (card.hiddenFeaturesKnownBy.length > settings.ZeroValue) {
        this.#replaceSubjectHiddenFeatureKnowers(campaignId, characterId, card.hiddenFeaturesKnownBy);
      }
      if (knownGlossaryIds.length > settings.ZeroValue) {
        this.#replaceCharacterKnownGlossary(campaignId, characterId, knownGlossaryIds);
      }
      if (knownHiddenFeatureCharacterIds.length > settings.ZeroValue) {
        this.#replaceKnowerHiddenFeatureSubjects(campaignId, characterId, knownHiddenFeatureCharacterIds);
      }
      if (isPlayer) {
        const campaignRow = this.#db.prepare(
          'SELECT campaign_type, scene_state_json FROM campaigns WHERE id = ?',
        ).get(campaignId);
        if (campaignRow !== undefined && campaignRow.campaign_type === CampaignType.Solo) {
          const currentSceneState = this.#parseSceneState(campaignRow.scene_state_json);
          if (currentSceneState.presentIds.length === 0) {
            const nextSceneState = {
              ...currentSceneState,
              presentIds: [characterId],
            };
            this.#db.prepare(
              'UPDATE campaigns SET scene_state_json = ?, updated_at = ? WHERE id = ?',
            ).run(JSON.stringify(nextSceneState), now, campaignId);
          }
        }
      }
      this.#bumpChangeSeq();
      const insertedRow = this.#db.prepare(
        `${SqliteStore.Settings.CharacterSelectFromSql} WHERE c.id = ?`,
      ).get(characterId);
      return this.#mapCharacter(insertedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {Error}
   */
  updateCharacter(campaignId, characterId, patch) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
      throw new TypeError('Character patch must be an object.');
    }
    const settings = SqliteStore.Settings;
    const allowedKeys = new Set([
      'slug',
      'scribeSubjectId',
      'name',
      'aliases',
      'isPlayer',
      'tier',
      'modelOverride',
      'card',
      'knowledgeDomains',
      settings.CharacterRelationFields.KnownGlossaryIds,
      settings.CharacterRelationFields.KnownHiddenFeatureCharacterIds,
      'avatarToken',
      'avatarInitials',
      'archived',
    ]);
    for (const patchKey of Object.keys(patch)) {
      if (!allowedKeys.has(patchKey)) {
        throw new RangeError(`Unsupported character field: ${patchKey}`);
      }
    }

    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare(
        `${SqliteStore.Settings.CharacterSelectFromSql} WHERE c.campaign_id = ? AND c.id = ?`,
      ).get(campaignId, characterId);
      if (existingRow === undefined) {
        return null;
      }
      const existing = this.#mapCharacter(existingRow);

      let slug = existing.slug;
      if (patch.slug !== undefined) {
        this.#validateSlug(patch.slug);
        slug = patch.slug;
      }
      let scribeSubjectId = existing.scribeSubjectId;
      if (patch.scribeSubjectId !== undefined) {
        if (patch.scribeSubjectId === null) {
          scribeSubjectId = null;
        } else {
          this.#validateNonEmptyString(patch.scribeSubjectId, 'scribeSubjectId');
          scribeSubjectId = patch.scribeSubjectId.trim();
        }
      }
      let name = existing.name;
      if (patch.name !== undefined) {
        this.#validateNonEmptyString(patch.name, 'name');
        name = patch.name.trim();
        if (name !== existing.name.trim()) {
          this.assertUniqueCharacterName(campaignId, name, characterId);
        }
      }
      let aliases = existing.aliases;
      if (patch.aliases !== undefined) {
        aliases = this.#validateStringArray(patch.aliases, 'aliases');
      }
      let isPlayer = existing.isPlayer;
      if (patch.isPlayer !== undefined) {
        if (typeof patch.isPlayer !== 'boolean') {
          throw new TypeError('isPlayer must be a boolean.');
        }
        isPlayer = patch.isPlayer;
      }
      let tier = existing.tier;
      if (patch.tier !== undefined) {
        CharacterTier.label(patch.tier);
        tier = patch.tier;
      }
      let modelOverride = existing.modelOverride;
      if (patch.modelOverride !== undefined) {
        if (patch.modelOverride === null) {
          modelOverride = null;
        } else if (typeof patch.modelOverride === 'string') {
          const trimmedOverride = patch.modelOverride.trim();
          modelOverride = trimmedOverride.length > 0 ? trimmedOverride : null;
        } else {
          throw new TypeError('modelOverride must be a string or null.');
        }
      }
      let card = existing.card;
      let hasHiddenFeaturesKnownByPatch = false;
      if (patch.card !== undefined) {
        const patchCard = patch.card;
        if (!(patchCard instanceof CharacterCard) && !CharacterCard.isPlainObject(patchCard)) {
          throw new TypeError('card must be an object.');
        }
        const snapshot = Object.fromEntries(Object.keys(patchCard).map((cardKey) => [cardKey, patchCard[cardKey]]));
        hasHiddenFeaturesKnownByPatch =
          Object.hasOwn(snapshot, CharacterCard.SpecialField.HiddenFeaturesKnownBy) &&
          snapshot[CharacterCard.SpecialField.HiddenFeaturesKnownBy] !== undefined;
        const validatedPatch = CharacterCard.fromObject(snapshot);
        const mergedCard = existing.card.toObject();
        for (const cardKey of Object.keys(snapshot)) {
          if (cardKey !== 'filedFactIds' && snapshot[cardKey] !== undefined) {
            mergedCard[cardKey] = validatedPatch[cardKey];
          }
        }
        card = CharacterCard.fromObject(mergedCard);
      }
      let knowledgeDomains = existing.knowledgeDomains;
      if (patch.knowledgeDomains !== undefined) {
        knowledgeDomains = this.#normalizeKnowledgeDomains(patch.knowledgeDomains);
      }
      const nextKnownGlossaryIds = patch.knownGlossaryIds === undefined
        ? null
        : this.#normalizeKnownBy(
            patch.knownGlossaryIds,
            settings.CharacterRelationFields.KnownGlossaryIds,
            settings.MaxCharacterKnownGlossaryIds,
          );
      const nextKnownHiddenFeatureCharacterIds = patch.knownHiddenFeatureCharacterIds === undefined
        ? null
        : this.#normalizeKnownBy(
            patch.knownHiddenFeatureCharacterIds,
            settings.CharacterRelationFields.KnownHiddenFeatureCharacterIds,
            settings.MaxCharacterKnownHiddenFeatures,
          );
      let avatarToken = existing.avatarToken;
      if (patch.avatarToken !== undefined) {
        AvatarToken.label(patch.avatarToken);
        avatarToken = patch.avatarToken;
      }
      let avatarInitials = existing.avatarInitials;
      if (patch.avatarInitials !== undefined) {
        this.#validateNonEmptyString(patch.avatarInitials, 'avatarInitials');
        avatarInitials = patch.avatarInitials.trim().slice(0, 4);
      }
      let archived = existing.archived;
      if (patch.archived !== undefined) {
        if (typeof patch.archived !== 'boolean') {
          throw new TypeError('archived must be a boolean.');
        }
        archived = patch.archived;
      }

      const now = new Date().toISOString();
      this.#db.prepare(
        `UPDATE characters
         SET slug = ?, scribe_subject_id = ?, name = ?, aliases_json = ?, is_player = ?,
             tier = ?, model_override = ?, card_json = ?, knowledge_domains_json = ?, avatar_token = ?,
             avatar_initials = ?, archived = ?, updated_at = ?
         WHERE campaign_id = ? AND id = ?`,
      ).run(
        slug,
        scribeSubjectId,
        name,
        JSON.stringify(aliases),
        isPlayer ? 1 : 0,
        tier,
        modelOverride,
        this.#serializeCardForStore(card),
        JSON.stringify(knowledgeDomains),
        avatarToken,
        avatarInitials,
        archived ? 1 : 0,
        now,
        campaignId,
        characterId,
      );
      if (hasHiddenFeaturesKnownByPatch) {
        this.#replaceSubjectHiddenFeatureKnowers(campaignId, characterId, card.hiddenFeaturesKnownBy);
      }
      if (nextKnownGlossaryIds !== null) {
        this.#replaceCharacterKnownGlossary(campaignId, characterId, nextKnownGlossaryIds);
      }
      if (nextKnownHiddenFeatureCharacterIds !== null) {
        this.#replaceKnowerHiddenFeatureSubjects(campaignId, characterId, nextKnownHiddenFeatureCharacterIds);
      }
      if (!existing.isPlayer && isPlayer) {
        this.#db.prepare(
          'UPDATE card_entries SET needs_review = 0, updated_at = ? WHERE character_id = ? AND needs_review = 1',
        ).run(now, characterId);
        this.#db.prepare(
          'UPDATE brain_proposals SET state = ?, decided_at = ? WHERE character_id = ? AND state = ?',
        ).run(ProposalState.Dropped, now, characterId, ProposalState.Pending);
      }
      if (name !== existing.name) {
        this.#worldState.syncEntityLabel(campaignId, EntityRefKind.Character, characterId, name);
      }
      this.#bumpChangeSeq();
      const updatedRow = this.#db.prepare(
        `${SqliteStore.Settings.CharacterSelectFromSql} WHERE c.campaign_id = ? AND c.id = ?`,
      ).get(campaignId, characterId);
      return this.#mapCharacter(updatedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{state?: string, limit?: number, after?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null} | null}
   * @throws {TypeError|RangeError}
   */
  listCardEntries(campaignId, characterId, { state = EntryState.Current, limit = 25, after = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    const settings = SqliteStore.Settings;
    if (this.getCharacter(campaignId, characterId) === null) {
      return null;
    }
    if (!settings.EntryListStates.includes(state)) {
      throw new RangeError(settings.EntryMessages.BadListState);
    }
    const validLimit = this.#validateLimit(limit);
    let cursor = null;
    if (after !== null) {
      cursor = this.#decodeCursor(after, settings.EntryListCursorKeys);
      if (
        cursor.characterId !== characterId ||
        cursor.state !== state ||
        !settings.DigitsPattern.test(cursor.kindRank) ||
        !settings.DigitsPattern.test(cursor.position)
      ) {
        throw new RangeError(settings.EntryMessages.BadCursor);
      }
    }

    const totalRow = this.#db.prepare(
      'SELECT COUNT(*) AS total FROM card_entries WHERE campaign_id = ? AND character_id = ? AND state = ?',
    ).get(campaignId, characterId, state);
    const rankedSql = `SELECT * FROM (
      SELECT card_entries.*,
        (SELECT ranked.key FROM json_each(?) AS ranked WHERE ranked.value = card_entries.kind) AS kind_rank
      FROM card_entries
      WHERE campaign_id = ? AND character_id = ? AND state = ?
    )`;
    const cursorSql = ' WHERE (kind_rank > ? OR (kind_rank = ? AND position > ?))';
    const orderSql = ' ORDER BY kind_rank ASC, position ASC LIMIT ?';
    const baseParams = [JSON.stringify(settings.EntryListKindOrder), campaignId, characterId, state];
    let rows;
    if (cursor === null) {
      rows = this.#db.prepare(`${rankedSql}${orderSql}`).all(...baseParams, validLimit + 1);
    } else {
      const rank = Number(cursor.kindRank);
      rows = this.#db.prepare(`${rankedSql}${cursorSql}${orderSql}`).all(
        ...baseParams,
        rank,
        rank,
        Number(cursor.position),
        validLimit + 1,
      );
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(0, validLimit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor = hasMore
      ? this.#encodeCursor({
          characterId,
          state,
          kindRank: String(lastRow.kind_rank),
          position: String(lastRow.position),
        })
      : null;
    return {
      items: pageRows.map((row) => this.#mapCardEntry(row)),
      total: Number(totalRow.total),
      nextCursor,
    };
  }

  /**
   * @param {string} campaignId
   * @param {ReadonlyArray<string>} characterIds
   * @returns {Map<string, ReadonlyArray<object>>}
   * @throws {TypeError|RangeError}
   */
  loadCurrentCardEntries(campaignId, characterIds) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    if (!Array.isArray(characterIds)) {
      throw new TypeError(SqliteStore.Settings.EntryMessages.CharacterIdsNotArray);
    }
    for (const characterId of characterIds) {
      this.#validateNonEmptyString(characterId, 'characterId');
    }
    const grouped = new Map(characterIds.map((characterId) => [characterId, []]));
    const rows = this.#db.prepare(
      `SELECT * FROM card_entries
       WHERE campaign_id = ? AND state = ? AND character_id IN (SELECT value FROM json_each(?))
       ORDER BY position ASC`,
    ).all(campaignId, EntryState.Current, JSON.stringify(characterIds));
    for (const row of rows) {
      grouped.get(row.character_id).push(this.#mapCardEntry(row));
    }
    for (const [characterId, entries] of grouped) {
      grouped.set(characterId, Object.freeze(entries));
    }
    return grouped;
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{kind: string, about?: string | null, text: string}} payload
   * @returns {object | null}
   * @throws {TypeError|RangeError|ConflictError}
   */
  createCardEntry(campaignId, characterId, payload) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    return this.#runTransaction(() => {
      const character = this.getCharacter(campaignId, characterId);
      if (character === null) {
        return null;
      }
      if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new TypeError(SqliteStore.Settings.EntryMessages.PayloadNotObject);
      }
      const { kind, about = null, text } = payload;
      if (!SqliteStore.Settings.EntryListKindOrder.includes(kind)) {
        throw new RangeError(SqliteStore.Settings.EntryMessages.UnknownKind);
      }
      const cleanText = CardEntryRules.checkText(text);
      const aboutName = CardEntryRules.checkAbout(kind, about);
      if (character.isPlayer) {
        throw new ConflictError(SqliteStore.Settings.EntryMessages.PlayerHasNoLorebook);
      }
      const aboutCharacterId = aboutName === null ? null : this.#findLinkedCharacterId(campaignId, aboutName);
      const slotTaken = this.#slotTakenMessage(character, kind);
      if (slotTaken !== null) {
        throw new ConflictError(SqliteStore.Settings.EntryMessages.editThatOne(slotTaken));
      }
      const entryId = this.#insertCardEntry({
        campaignId,
        characterId,
        kind,
        aboutName,
        aboutCharacterId,
        text: cleanText,
        author: EntryAuthor.Operator,
        roundCharacterId: null,
        replacesEntryId: null,
        position: null,
        now: new Date().toISOString(),
      });
      this.#bumpChangeSeq();
      return this.#mapCardEntry(this.#db.prepare('SELECT * FROM card_entries WHERE id = ?').get(entryId));
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @param {{text: string}} payload
   * @returns {object | null}
   * @throws {TypeError|RangeError|ConflictError}
   */
  editCardEntry(campaignId, characterId, entryId, payload) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    this.#validateNonEmptyString(entryId, 'entryId');
    return this.#runTransaction(() => {
      const found = this.#findCardEntry(campaignId, characterId, entryId);
      if (found === null) {
        return null;
      }
      if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new TypeError(SqliteStore.Settings.EntryMessages.PayloadNotObject);
      }
      const cleanText = CardEntryRules.checkText(payload.text);
      if (found.character.isPlayer) {
        throw new ConflictError(SqliteStore.Settings.EntryMessages.PlayerHasNoLorebook);
      }
      if (found.row.state !== EntryState.Current) {
        throw new ConflictError(SqliteStore.Settings.EntryMessages.NotCurrent);
      }
      if (found.row.text === cleanText) {
        return this.#mapCardEntry(found.row);
      }
      const now = new Date().toISOString();
      const newEntryId = this.#insertCardEntry({
        campaignId,
        characterId,
        kind: found.row.kind,
        aboutName: found.row.about_name,
        aboutCharacterId: found.row.about_character_id,
        text: cleanText,
        author: EntryAuthor.Operator,
        roundCharacterId: null,
        replacesEntryId: entryId,
        position: found.row.position,
        now,
      });
      this.#db.prepare('UPDATE card_entries SET state = ?, needs_review = 0, updated_at = ? WHERE id = ?').run(
        EntryState.Replaced,
        now,
        entryId,
      );
      this.#bumpChangeSeq();
      return this.#mapCardEntry(this.#db.prepare('SELECT * FROM card_entries WHERE id = ?').get(newEntryId));
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @returns {object | null}
   * @throws {TypeError|RangeError|ConflictError}
   */
  retireCardEntry(campaignId, characterId, entryId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    this.#validateNonEmptyString(entryId, 'entryId');
    return this.#runTransaction(() => {
      const found = this.#findCardEntry(campaignId, characterId, entryId);
      if (found === null) {
        return null;
      }
      if (found.row.state !== EntryState.Current) {
        throw new ConflictError(SqliteStore.Settings.EntryMessages.NotCurrent);
      }
      this.#db.prepare('UPDATE card_entries SET state = ?, needs_review = 0, updated_at = ? WHERE id = ?').run(
        EntryState.Retired,
        new Date().toISOString(),
        entryId,
      );
      this.#bumpChangeSeq();
      return this.#mapCardEntry(this.#db.prepare('SELECT * FROM card_entries WHERE id = ?').get(entryId));
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @returns {object | null}
   * @throws {TypeError|RangeError|ConflictError}
   */
  restoreCardEntry(campaignId, characterId, entryId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    this.#validateNonEmptyString(entryId, 'entryId');
    return this.#runTransaction(() => {
      const found = this.#findCardEntry(campaignId, characterId, entryId);
      if (found === null) {
        return null;
      }
      if (found.character.isPlayer) {
        throw new ConflictError(SqliteStore.Settings.EntryMessages.PlayerHasNoLorebook);
      }
      if (found.row.state !== EntryState.Retired) {
        throw new ConflictError(SqliteStore.Settings.EntryMessages.NotRetired);
      }
      const slotTaken = this.#slotTakenMessage(
        found.character,
        found.row.kind,
        found.row.about_name,
        found.row.about_character_id,
      );
      if (slotTaken !== null) {
        throw new ConflictError(SqliteStore.Settings.EntryMessages.editThatOne(slotTaken));
      }
      this.#db.prepare(
        `UPDATE card_entries
         SET state = ?, needs_review = 0, retired_by_round_character_id = NULL, updated_at = ?
         WHERE id = ?`,
      ).run(
        EntryState.Current,
        new Date().toISOString(),
        entryId,
      );
      this.#bumpChangeSeq();
      return this.#mapCardEntry(this.#db.prepare('SELECT * FROM card_entries WHERE id = ?').get(entryId));
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @returns {object | null}
   * @throws {TypeError|RangeError}
   */
  keepCardEntry(campaignId, characterId, entryId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    this.#validateNonEmptyString(entryId, 'entryId');
    return this.#runTransaction(() => {
      const found = this.#findCardEntry(campaignId, characterId, entryId);
      if (found === null) {
        return null;
      }
      if (found.row.needs_review === 0) {
        return this.#mapCardEntry(found.row);
      }
      this.#db.prepare('UPDATE card_entries SET needs_review = 0, updated_at = ? WHERE id = ?').run(
        new Date().toISOString(),
        entryId,
      );
      this.#bumpChangeSeq();
      return this.#mapCardEntry(this.#db.prepare('SELECT * FROM card_entries WHERE id = ?').get(entryId));
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @returns {boolean}
   * @throws {RangeError}
   */
  hasCardEntry(campaignId, characterId, entryId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    this.#validateNonEmptyString(entryId, 'entryId');
    return this.#findCardEntry(campaignId, characterId, entryId) !== null;
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @param {{limit?: number, after?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null} | null}
   * @throws {TypeError|RangeError}
   */
  listCardEntryHistory(campaignId, characterId, entryId, { limit = 25, after = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    this.#validateNonEmptyString(entryId, 'entryId');
    const settings = SqliteStore.Settings;
    if (this.#findCardEntry(campaignId, characterId, entryId) === null) {
      return null;
    }
    const validLimit = this.#validateLimit(limit);
    let depthAfter = 0;
    if (after !== null) {
      const cursor = this.#decodeCursor(after, settings.EntryHistoryCursorKeys);
      if (cursor.entryId !== entryId || !settings.DigitsPattern.test(cursor.depth)) {
        throw new RangeError(settings.EntryMessages.BadCursor);
      }
      depthAfter = Number(cursor.depth);
    }

    const totalRow = this.#db.prepare(
      `${settings.HistoryChainSql} SELECT COUNT(*) AS total FROM chain`,
    ).get(entryId);
    const rows = this.#db.prepare(
      `${settings.HistoryChainSql}
       SELECT earlier.*, chain.depth AS chain_depth
       FROM chain JOIN card_entries AS earlier ON earlier.id = chain.entry_id
       WHERE chain.depth > ?
       ORDER BY chain.depth ASC
       LIMIT ?`,
    ).all(entryId, depthAfter, validLimit + 1);
    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(0, validLimit) : rows;
    const nextCursor = hasMore
      ? this.#encodeCursor({ entryId, depth: String(pageRows[pageRows.length - 1].chain_depth) })
      : null;
    return {
      items: pageRows.map((row) => this.#mapCardEntry(row)),
      total: Number(totalRow.total),
      nextCursor,
    };
  }

  /**
   * @param {string} characterId
   * @returns {number}
   * @throws {RangeError}
   */
  getBrainReadSeq(characterId) {
    this.#validateNonEmptyString(characterId, 'characterId');
    const row = this.#db.prepare('SELECT read_seq FROM brain_reads WHERE character_id = ?').get(characterId);
    return row === undefined ? 0 : Number(row.read_seq);
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{afterSeq: number, upToSeq?: number | null}} range
   * @returns {number}
   * @throws {RangeError}
   */
  countWitnessedTurns(campaignId, characterId, { afterSeq, upToSeq = null }) {
    const row = this.#db.prepare(
      `SELECT COUNT(*) AS total ${SqliteStore.Settings.WitnessedTurnsSql}`,
    ).get(...this.#witnessedTurnParams(campaignId, characterId, afterSeq, upToSeq));
    return Number(row.total);
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{afterSeq: number, upToSeq?: number | null}} range
   * @returns {number[]}
   * @throws {RangeError}
   */
  listWitnessedTurnSeqs(campaignId, characterId, { afterSeq, upToSeq = null }) {
    const rows = this.#db.prepare(
      `SELECT turns.seq AS seq ${SqliteStore.Settings.WitnessedTurnsSql} ORDER BY turns.seq ASC`,
    ).all(...this.#witnessedTurnParams(campaignId, characterId, afterSeq, upToSeq));
    return rows.map((row) => Number(row.seq));
  }

  /**
   * @param {string} campaignId
   * @param {{model: string, toSeq: number, characters: ReadonlyArray<{characterId: string, fromSeq: number, draft: boolean}>}} options
   * @returns {{round: {id: string, campaignId: string, state: string, model: string, toSeq: number, startedAt: string, finishedAt: string | null}, rows: Array<{id: string, roundId: string, characterId: string, state: string, fromSeq: number, toSeq: number, draft: boolean}>}}
   * @throws {TypeError|RangeError|ConflictError}
   */
  createBrainRound(campaignId, { model, toSeq, characters }) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(model, 'model');
    this.#validateNonNegativeInt(toSeq, 'toSeq');
    const messages = SqliteStore.Settings.BrainMessages;
    if (!Array.isArray(characters) || characters.length === 0) {
      throw new TypeError(messages.CharactersNotArray);
    }
    for (const { characterId, fromSeq, draft } of characters) {
      this.#validateNonEmptyString(characterId, 'characterId');
      this.#validateNonNegativeInt(fromSeq, 'fromSeq');
      if (typeof draft !== 'boolean') {
        throw new TypeError(messages.DraftNotBoolean);
      }
    }
    return this.#runTransaction(() => {
      if (this.getRunningBrainRound(campaignId) !== null) {
        throw new ConflictError(messages.RoundRunning);
      }
      const roundId = randomUUID();
      this.#db.prepare(
        'INSERT INTO brain_rounds (id, campaign_id, state, model, to_seq, started_at) VALUES (?, ?, ?, ?, ?, ?)',
      ).run(roundId, campaignId, RoundState.Running, model.trim(), toSeq, new Date().toISOString());
      const insertRowStmt = this.#db.prepare(
        `INSERT INTO brain_round_characters (id, round_id, character_id, state, from_seq, to_seq, draft)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      );
      const rows = characters.map(({ characterId, fromSeq, draft }) => {
        const rowId = randomUUID();
        insertRowStmt.run(rowId, roundId, characterId, RoundCharacterState.Queued, fromSeq, toSeq, draft ? 1 : 0);
        return { id: rowId, roundId, characterId, state: RoundCharacterState.Queued, fromSeq, toSeq, draft };
      });
      this.#bumpChangeSeq();
      return {
        round: this.#mapBrainRound(this.#db.prepare('SELECT * FROM brain_rounds WHERE id = ?').get(roundId)),
        rows,
      };
    });
  }

  /**
   * @param {string} rowId
   * @returns {boolean}
   * @throws {RangeError}
   */
  startBrainRoundCharacter(rowId) {
    this.#validateNonEmptyString(rowId, 'rowId');
    return this.#runTransaction(() => {
      if (this.#checkRoundCharacter(rowId, RoundCharacterState.Queued, null) === null) {
        return false;
      }
      this.#db.prepare('UPDATE brain_round_characters SET state = ?, started_at = ? WHERE id = ?').run(
        RoundCharacterState.Running,
        new Date().toISOString(),
        rowId,
      );
      this.#bumpChangeSeq();
      return true;
    });
  }

  /**
   * @param {string} rowId
   * @param {string} message
   * @param {string | null} [spendId]
   * @param {string | null} [repairSpendId]
   * @returns {boolean}
   * @throws {RangeError}
   */
  failBrainRoundCharacter(rowId, message, spendId = null, repairSpendId = null) {
    this.#validateNonEmptyString(rowId, 'rowId');
    this.#validateNonEmptyString(message, 'message');
    if (spendId !== null) {
      this.#validateNonEmptyString(spendId, 'spendId');
    }
    if (repairSpendId !== null) {
      this.#validateNonEmptyString(repairSpendId, SqliteStore.Settings.RepairSpendIdField);
    }
    return this.#runTransaction(() => {
      if (this.#checkRoundCharacter(rowId, RoundCharacterState.Running, spendId, repairSpendId) === null) {
        return false;
      }
      this.#db.prepare(SqliteStore.Settings.FailRoundCharacterSql).run(
        RoundCharacterState.Failed,
        message,
        spendId,
        repairSpendId,
        new Date().toISOString(),
        rowId,
      );
      this.#bumpChangeSeq();
      return true;
    });
  }

  /**
   * @param {string} rowId
   * @param {{proposals: ReadonlyArray<{action: string, entryId: string | null, kind: string | null, aboutName: string | null, field: string | null, text: string | null}>, readFromSeq: number | null, readToSeq: number | null, readTurns: number, summarisedTurns: number, skippedTurns: number, droppedTags: number, truncated: boolean, spendId: string | null, repairSpendId?: string | null, autoApply?: boolean}} result
   * @returns {boolean}
   * @throws {TypeError | RangeError | Error}
   */
  finishBrainRoundCharacter(rowId, {
    proposals,
    readFromSeq,
    readToSeq,
    readTurns,
    summarisedTurns,
    skippedTurns,
    droppedTags,
    truncated,
    spendId,
    repairSpendId = null,
    autoApply = false,
  }) {
    const storeSettings = SqliteStore.Settings;
    this.#validateNonEmptyString(rowId, storeSettings.RowIdField);
    const messages = storeSettings.BrainMessages;
    if (!Array.isArray(proposals)) {
      throw new TypeError(messages.ProposalsNotArray);
    }
    for (const proposal of proposals) {
      if (!ProposalAction.AllValues.includes(proposal.action)) {
        throw new RangeError(messages.UnknownAction);
      }
      if (proposal.action === ProposalAction.Field && proposal.field === CharacterCard.Field.HiddenFeatures) {
        throw new RangeError(messages.ProtectedField);
      }
    }
    const rangeIsEmpty = readFromSeq === null && readToSeq === null;
    const rangeIsOrdered = Number.isInteger(readFromSeq)
      && Number.isInteger(readToSeq)
      && readFromSeq > storeSettings.Zero
      && readFromSeq <= readToSeq;
    if (!rangeIsEmpty && !rangeIsOrdered) {
      throw new RangeError(messages.ReadRangeInvalid);
    }
    this.#validateNonNegativeInt(readTurns, storeSettings.ReadTurnsField);
    this.#validateNonNegativeInt(summarisedTurns, storeSettings.SummarisedTurnsField);
    this.#validateNonNegativeInt(skippedTurns, storeSettings.SkippedTurnsField);
    this.#validateNonNegativeInt(droppedTags, storeSettings.DroppedTagsField);
    if (typeof truncated !== storeSettings.BooleanType) {
      throw new TypeError(messages.TruncatedNotBoolean);
    }
    if (typeof autoApply !== storeSettings.BooleanType) {
      throw new TypeError(messages.AutoApplyNotBoolean);
    }
    if (spendId !== null) {
      this.#validateNonEmptyString(spendId, storeSettings.SpendIdField);
    }
    if (repairSpendId !== null) {
      this.#validateNonEmptyString(repairSpendId, storeSettings.RepairSpendIdField);
    }
    return this.#runTransaction(() => {
      const row = this.#checkRoundCharacter(rowId, RoundCharacterState.Running, spendId, repairSpendId);
      if (row === null) {
        return false;
      }
      const now = new Date().toISOString();
      const insertProposalStmt = this.#db.prepare(
        `INSERT INTO brain_proposals (
           id, campaign_id, round_character_id, character_id, action, entry_id, kind, about_name, field, text,
           payload_json, state, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      const dropProposalStmt = autoApply ? this.#db.prepare(storeSettings.DropBrainProposalSql) : null;
      const autoApplyRows = [];
      for (const [originalIndex, proposal] of proposals.entries()) {
        const proposalId = randomUUID();
        const payloadJson = proposal.payload === undefined || proposal.payload === null
          ? null
          : JSON.stringify(proposal.payload);
        insertProposalStmt.run(
          proposalId,
          row.campaign_id,
          rowId,
          row.character_id,
          proposal.action,
          proposal.entryId,
          proposal.kind,
          proposal.aboutName,
          proposal.field,
          proposal.text,
          payloadJson,
          ProposalState.Pending,
          now,
        );
        if (autoApply) {
          autoApplyRows.push({
            originalIndex,
            proposalRow: {
              id: proposalId,
              campaign_id: row.campaign_id,
              round_character_id: rowId,
              character_id: row.character_id,
              action: proposal.action,
              entry_id: proposal.entryId,
              kind: proposal.kind,
              about_name: proposal.aboutName,
              field: proposal.field,
              text: proposal.text,
              payload_json: payloadJson,
            },
          });
        }
      }
      let autoAppliedRelationship = false;
      if (autoApply) {
        autoApplyRows.sort((left, right) => {
          const leftRank = storeSettings.ProposalApplyRank[left.proposalRow.action] ?? storeSettings.DefaultProposalApplyRank;
          const rightRank = storeSettings.ProposalApplyRank[right.proposalRow.action] ?? storeSettings.DefaultProposalApplyRank;
          if (leftRank !== rightRank) {
            return leftRank - rightRank;
          }
          return left.originalIndex - right.originalIndex;
        });
        for (const { proposalRow } of autoApplyRows) {
          let appliedRefusal = null;
          let failedApply = false;
          try {
            const applied = this.#applyBrainProposal(proposalRow, proposalRow.text, now);
            appliedRefusal = applied.refusal;
            if (applied.refusal === null && applied.relationshipId !== null) {
              autoAppliedRelationship = true;
            }
          } catch (applyError) {
            if (applyError instanceof RangeError || applyError instanceof TypeError) {
              failedApply = true;
            } else {
              throw applyError;
            }
          }
          if (failedApply || appliedRefusal !== null) {
            dropProposalStmt.run(ProposalState.Dropped, now, proposalRow.id);
          }
        }
      }
      if (autoAppliedRelationship) {
        this.#worldState.clearTurnSnapshots(row.campaign_id);
      }
      this.#db.prepare(
        `UPDATE brain_round_characters
         SET state = ?, read_from_seq = ?, read_to_seq = ?, read_turns = ?, summarised_turns = ?,
             skipped_turns = ?, dropped_tags = ?, truncated = ?, spend_id = ?, repair_spend_id = ?, finished_at = ?
         WHERE id = ?`,
      ).run(
        RoundCharacterState.Done,
        readFromSeq,
        readToSeq,
        readTurns,
        summarisedTurns,
        skippedTurns,
        droppedTags,
        truncated ? storeSettings.One : storeSettings.Zero,
        spendId,
        repairSpendId,
        now,
        rowId,
      );
      this.#db.prepare(storeSettings.FinishBrainReadSql).run(row.character_id, row.campaign_id, row.to_seq, rowId);
      this.#bumpChangeSeq();
      return true;
    });
  }

  /**
   * @param {string} roundId
   * @param {string} state
   * @returns {void}
   * @throws {RangeError}
   */
  endBrainRound(roundId, state) {
    this.#validateNonEmptyString(roundId, 'roundId');
    if (state !== RoundState.Done && state !== RoundState.Interrupted) {
      throw new RangeError(SqliteStore.Settings.BrainMessages.BadEndState);
    }
    this.#runTransaction(() => {
      const now = new Date().toISOString();
      const ended = this.#db.prepare(
        'UPDATE brain_rounds SET state = ?, finished_at = ? WHERE id = ? AND state = ?',
      ).run(state, now, roundId, RoundState.Running);
      if (Number(ended.changes) === 0) {
        return;
      }
      if (state === RoundState.Interrupted) {
        this.#db.prepare(
          `UPDATE brain_round_characters SET state = ?, finished_at = ?
           WHERE round_id = ? AND state IN (?, ?)`,
        ).run(
          RoundCharacterState.Interrupted,
          now,
          roundId,
          RoundCharacterState.Queued,
          RoundCharacterState.Running,
        );
      }
      this.#bumpChangeSeq();
    });
  }

  /**
   * @returns {number}
   */
  interruptOpenBrainRounds() {
    return this.#runTransaction(() => {
      const now = new Date().toISOString();
      this.#db.prepare(
        `UPDATE brain_round_characters SET state = ?, message = ?, finished_at = ?
         WHERE state IN (?, ?) AND round_id IN (SELECT id FROM brain_rounds WHERE state = ?)`,
      ).run(
        RoundCharacterState.Interrupted,
        SqliteStore.Settings.BrainMessages.AppStopped,
        now,
        RoundCharacterState.Queued,
        RoundCharacterState.Running,
        RoundState.Running,
      );
      const interrupted = Number(this.#db.prepare(
        'UPDATE brain_rounds SET state = ?, finished_at = ? WHERE state = ?',
      ).run(RoundState.Interrupted, now, RoundState.Running).changes);
      if (interrupted > 0) {
        this.#bumpChangeSeq();
      }
      return interrupted;
    });
  }

  /**
   * @param {string} campaignId
   * @returns {{id: string, campaignId: string, state: string, model: string, toSeq: number, startedAt: string, finishedAt: string | null} | null}
   * @throws {RangeError}
   */
  getRunningBrainRound(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const row = this.#db.prepare(
      'SELECT * FROM brain_rounds WHERE campaign_id = ? AND state = ?',
    ).get(campaignId, RoundState.Running);
    return row === undefined ? null : this.#mapBrainRound(row);
  }

  /**
   * @param {string} rowId
   * @returns {{id: string, roundId: string, characterId: string, state: string, message: string | null} | null}
   * @throws {RangeError}
   */
  getBrainRoundCharacter(rowId) {
    this.#validateNonEmptyString(rowId, 'rowId');
    const row = this.#db.prepare(
      'SELECT id, round_id, character_id, state, message FROM brain_round_characters WHERE id = ?',
    ).get(rowId);
    if (row === undefined) {
      return null;
    }
    return {
      id: row.id,
      roundId: row.round_id,
      characterId: row.character_id,
      state: row.state,
      message: row.message,
    };
  }

  /**
   * @param {string | null} rowId
   * @param {{fromSeq: number, toSeq: number, turnCount: number, text: string, spendId?: string | null, sceneNumber?: number | null, campaignId?: string | null, characterId?: string | null}} summary
   * @returns {boolean}
   * @throws {TypeError | RangeError | Error}
   */
  saveBrainSummary(rowId, {
    fromSeq,
    toSeq,
    turnCount,
    text,
    spendId = null,
    sceneNumber = null,
    campaignId = null,
    characterId = null,
  }) {
    const storeSettings = SqliteStore.Settings;
    if (rowId !== null) {
      this.#validateNonEmptyString(rowId, storeSettings.RowIdField);
    } else {
      this.#validateNonEmptyString(campaignId, storeSettings.CampaignIdField);
      this.#validateNonEmptyString(characterId, storeSettings.CharacterIdField);
    }
    const messages = storeSettings.BrainMessages;
    const rangeIsOrdered = Number.isInteger(fromSeq)
      && Number.isInteger(toSeq)
      && fromSeq > storeSettings.Zero
      && fromSeq <= toSeq;
    if (!rangeIsOrdered) {
      throw new RangeError(messages.SummaryRangeInvalid);
    }
    if (!Number.isInteger(turnCount) || turnCount < storeSettings.One) {
      throw new RangeError(messages.TurnCountInvalid);
    }
    const validSceneNumber = this.#validateOptionalSceneNumber(sceneNumber);
    this.#validateNonEmptyString(text, storeSettings.TextField);
    if (spendId !== null) {
      this.#validateNonEmptyString(spendId, storeSettings.SpendIdField);
    }
    return this.#runTransaction(() => {
      const now = new Date().toISOString();
      if (rowId !== null) {
        const row = this.#checkRoundCharacter(rowId, RoundCharacterState.Running, spendId);
        if (row === null) {
          return false;
        }
        this.#db.prepare(storeSettings.InsertBrainSummarySql).run(
          randomUUID(),
          row.campaign_id,
          row.character_id,
          fromSeq,
          toSeq,
          turnCount,
          validSceneNumber,
          text,
          rowId,
          spendId,
          now,
          now,
        );
      } else {
        const summaryCharacter = this.#checkSummaryCharacter(campaignId, characterId);
        if (summaryCharacter === null) {
          return false;
        }
        this.#db.prepare(storeSettings.UpsertDirectBrainSummarySql).run(
          randomUUID(),
          summaryCharacter.campaign_id,
          summaryCharacter.character_id,
          fromSeq,
          toSeq,
          turnCount,
          validSceneNumber,
          text,
          spendId,
          now,
          now,
        );
      }
      this.#bumpChangeSeq();
      return true;
    });
  }

  /**
   * @param {string | null} rowId
   * @param {string} summaryId
   * @param {{turnCount: number, text: string, spendId?: string | null, sceneNumber?: number | null, campaignId?: string | null, characterId?: string | null}} summary
   * @returns {boolean}
   * @throws {TypeError | RangeError | Error}
   */
  rewriteBrainSummary(rowId, summaryId, {
    turnCount,
    text,
    spendId = null,
    sceneNumber = undefined,
    campaignId = null,
    characterId = null,
  }) {
    const storeSettings = SqliteStore.Settings;
    if (rowId !== null) {
      this.#validateNonEmptyString(rowId, storeSettings.RowIdField);
    } else {
      this.#validateNonEmptyString(campaignId, storeSettings.CampaignIdField);
      this.#validateNonEmptyString(characterId, storeSettings.CharacterIdField);
    }
    this.#validateNonEmptyString(summaryId, storeSettings.SummaryIdField);
    if (!Number.isInteger(turnCount) || turnCount < storeSettings.One) {
      throw new RangeError(storeSettings.BrainMessages.TurnCountInvalid);
    }
    const hasSceneNumber = sceneNumber !== undefined;
    const validSceneNumber = hasSceneNumber ? this.#validateOptionalSceneNumber(sceneNumber) : null;
    this.#validateNonEmptyString(text, storeSettings.TextField);
    if (spendId !== null) {
      this.#validateNonEmptyString(spendId, storeSettings.SpendIdField);
    }
    return this.#runTransaction(() => {
      const targetCharacter = rowId !== null
        ? this.#checkRoundCharacter(rowId, RoundCharacterState.Running, spendId)
        : this.#checkSummaryCharacter(campaignId, characterId);
      if (targetCharacter === null) {
        return false;
      }
      const now = new Date().toISOString();
      const rewritten = hasSceneNumber
        ? this.#db.prepare(storeSettings.RewriteBrainSummaryWithSceneSql).run(
            turnCount,
            validSceneNumber,
            text,
            spendId,
            rowId,
            now,
            summaryId,
            targetCharacter.character_id,
          )
        : this.#db.prepare(storeSettings.RewriteBrainSummaryKeepSceneSql).run(
            turnCount,
            text,
            spendId,
            rowId,
            now,
            summaryId,
            targetCharacter.character_id,
          );
      if (Number(rewritten.changes) === storeSettings.NoRows) {
        return false;
      }
      this.#bumpChangeSeq();
      return true;
    });
  }

  /**
   * @param {string} summaryId
   * @returns {void}
   * @throws {RangeError}
   */
  deleteBrainSummary(summaryId) {
    this.#validateNonEmptyString(summaryId, 'summaryId');
    this.#runTransaction(() => {
      const deleted = this.#db.prepare('DELETE FROM brain_summaries WHERE id = ?').run(summaryId);
      if (Number(deleted.changes) > 0) {
        this.#bumpChangeSeq();
      }
    });
  }

  /**
   * @param {string} campaignId
   * @param {{turns: ReadonlyArray<{seq: number, witnessIds: ReadonlyArray<string>}>, removed: boolean}} change
   * @returns {{failedRows: number, markedEntries: number, staleSummaries: number}}
   * @throws {TypeError|RangeError|Error}
   */
  reportChangedTurns(campaignId, { turns, removed }) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const messages = SqliteStore.Settings.BrainMessages;
    const settings = SqliteStore.Settings;
    if (!Array.isArray(turns) || turns.length === settings.NoRows) {
      throw new TypeError(messages.ChangedTurnsNotArray);
    }
    const witnessedPairs = [];
    for (const turn of turns) {
      if (turn === null || typeof turn !== 'object' || Array.isArray(turn)) {
        throw new TypeError(messages.ChangedTurnNotObject);
      }
      if (!Number.isInteger(turn.seq) || turn.seq < settings.FirstSeq) {
        throw new RangeError(messages.ChangedTurnSeqInvalid);
      }
      if (!Array.isArray(turn.witnessIds)) {
        throw new TypeError(messages.WitnessIdsNotArray);
      }
      for (const witnessId of turn.witnessIds) {
        if (typeof witnessId !== 'string' || witnessId.trim().length === settings.NoRows) {
          throw new RangeError(messages.WitnessIdInvalid);
        }
        witnessedPairs.push({ seq: turn.seq, characterId: witnessId });
      }
    }
    if (typeof removed !== 'boolean') {
      throw new TypeError(messages.RemovedNotBoolean);
    }
    const lowestSeq = Math.min(...turns.map((turn) => turn.seq));
    const keptSeq = lowestSeq - settings.OneSeq;
    const pairsJson = JSON.stringify(witnessedPairs);
    return this.#runTransaction(() => {
      const now = new Date().toISOString();
      let changed = settings.NoRows;

      const openRows = this.#db.prepare(
        `SELECT brain_round_characters.id AS id, brain_round_characters.spend_id AS spend_id,
                brain_round_characters.repair_spend_id AS repair_spend_id,
                characters.name AS name
         FROM brain_round_characters
         JOIN brain_rounds ON brain_rounds.id = brain_round_characters.round_id
         JOIN characters ON characters.id = brain_round_characters.character_id
         WHERE brain_rounds.campaign_id = ? AND brain_rounds.state = ?
           AND brain_round_characters.state IN (?, ?)
           AND ${settings.ReportedOpenRowSql}`,
      ).all(
        campaignId,
        RoundState.Running,
        RoundCharacterState.Queued,
        RoundCharacterState.Running,
        pairsJson,
      );
      const failStmt = this.#db.prepare(settings.FailRoundCharacterSql);
      for (const openRow of openRows) {
        failStmt.run(
          RoundCharacterState.Failed,
          messages.turnChangedDuringRound(openRow.name),
          openRow.spend_id,
          openRow.repair_spend_id,
          now,
          openRow.id,
        );
      }
      const failedRows = openRows.length;
      changed += failedRows;

      const doneRowIds = this.#db.prepare(
        `SELECT brain_round_characters.id AS id
         FROM brain_round_characters
         WHERE brain_round_characters.round_id IN ${settings.CampaignRoundIdsSql}
           AND brain_round_characters.state = ?
           AND ${settings.ReportedDoneRowSql}`,
      ).all(campaignId, RoundCharacterState.Done, pairsJson).map((row) => row.id);
      let markedEntries = settings.NoRows;
      if (doneRowIds.length > settings.NoRows) {
        const doneRowIdsJson = JSON.stringify(doneRowIds);
        markedEntries = Number(this.#db.prepare(
          `UPDATE card_entries SET needs_review = 1
           WHERE campaign_id = ? AND needs_review = 0
             AND ((state = ? AND round_character_id IN (SELECT value FROM json_each(?)))
               OR (state = ? AND retired_by_round_character_id IN (SELECT value FROM json_each(?))))`,
        ).run(campaignId, EntryState.Current, doneRowIdsJson, EntryState.Retired, doneRowIdsJson).changes);
        markedEntries += Number(this.#db.prepare(settings.MarkRelationshipsNeedsReviewSql).run(campaignId, doneRowIdsJson).changes);
        markedEntries += Number(this.#db.prepare(settings.MarkFacetsNeedsReviewSql).run(campaignId, doneRowIdsJson).changes);
        markedEntries += Number(this.#db.prepare(settings.MarkMilestonesNeedsReviewSql).run(campaignId, doneRowIdsJson).changes);
        changed += markedEntries;
        changed += Number(this.#db.prepare(
          'UPDATE brain_round_characters SET stale = 1 WHERE stale = 0 AND id IN (SELECT value FROM json_each(?))',
        ).run(doneRowIdsJson).changes);
      }

      const staleSummaries = Number(this.#db.prepare(
        `UPDATE brain_summaries SET stale = 1
         WHERE campaign_id = ? AND stale = 0 AND ${settings.ReportedSummarySql}`,
      ).run(campaignId, pairsJson).changes);
      changed += staleSummaries;

      if (removed) {
        changed += Number(this.#db.prepare(
          'UPDATE brain_reads SET read_seq = ? WHERE campaign_id = ? AND read_seq > ?',
        ).run(keptSeq, campaignId, keptSeq).changes);
        changed += Number(this.#db.prepare(
          `UPDATE brain_round_characters SET read_from_seq = NULL, read_to_seq = NULL
           WHERE round_id IN ${settings.CampaignRoundIdsSql} AND read_from_seq >= ?`,
        ).run(campaignId, lowestSeq).changes);
        changed += Number(this.#db.prepare(
          `UPDATE brain_round_characters SET read_to_seq = ?
           WHERE round_id IN ${settings.CampaignRoundIdsSql} AND read_to_seq >= ?`,
        ).run(keptSeq, campaignId, lowestSeq).changes);
        changed += Number(this.#db.prepare(
          `UPDATE brain_round_characters SET to_seq = ?
           WHERE round_id IN ${settings.CampaignRoundIdsSql} AND state IN (?, ?) AND to_seq >= ?`,
        ).run(
          keptSeq,
          campaignId,
          RoundCharacterState.Queued,
          RoundCharacterState.Running,
          lowestSeq,
        ).changes);
        changed += Number(this.#db.prepare(
          'DELETE FROM brain_summaries WHERE campaign_id = ? AND from_seq >= ?',
        ).run(campaignId, lowestSeq).changes);
        changed += Number(this.#db.prepare(
          'UPDATE brain_summaries SET to_seq = ?, stale = 1 WHERE campaign_id = ? AND to_seq >= ?',
        ).run(keptSeq, campaignId, lowestSeq).changes);
      }

      if (changed > settings.NoRows) {
        this.#bumpChangeSeq();
      }
      return { failedRows, markedEntries, staleSummaries };
    });
  }

  /**
   * @param {string} characterId
   * @returns {ReadonlyArray<{id: string, characterId: string, fromSeq: number, toSeq: number, turnCount: number, text: string, stale: boolean, createdAt: string, updatedAt: string}>}
   * @throws {RangeError}
   */
  loadBrainSummaries(characterId) {
    this.#validateNonEmptyString(characterId, 'characterId');
    const rows = this.#db.prepare(
      'SELECT * FROM brain_summaries WHERE character_id = ? ORDER BY from_seq ASC',
    ).all(characterId);
    return Object.freeze(rows.map((row) => this.#mapBrainSummary(row)));
  }

  /**
   * @param {string} characterId
   * @returns {ReadonlyArray<string>}
   * @throws {RangeError}
   */
  listUndeliveredBrainSummaryIds(characterId) {
    this.#validateNonEmptyString(characterId, 'characterId');
    const rows = this.#db.prepare(SqliteStore.Settings.UndeliveredSummaryIdsSql).all(
      characterId,
      RoundCharacterState.Done,
    );
    return Object.freeze(rows.map((row) => row.id));
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{limit?: number, after?: string | null}} [options]
   * @returns {{items: Array<{id: string, characterId: string, fromSeq: number, toSeq: number, turnCount: number, text: string, stale: boolean, createdAt: string, updatedAt: string}>, total: number, nextCursor: string | null} | null}
   * @throws {RangeError}
   */
  listBrainSummaries(campaignId, characterId, { limit = 25, after = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    const settings = SqliteStore.Settings;
    if (this.getCharacter(campaignId, characterId) === null) {
      return null;
    }
    const validLimit = this.#validateLimit(limit);
    let cursor = null;
    if (after !== null) {
      cursor = this.#decodeCursor(after, settings.BrainSummaryCursorKeys);
      if (cursor.characterId !== characterId || !settings.DigitsPattern.test(cursor.fromSeq)) {
        throw new RangeError(settings.EntryMessages.BadCursor);
      }
    }

    const totalRow = this.#db.prepare(
      'SELECT COUNT(*) AS total FROM brain_summaries WHERE campaign_id = ? AND character_id = ?',
    ).get(campaignId, characterId);
    let rows;
    if (cursor === null) {
      rows = this.#db.prepare(
        `SELECT * FROM brain_summaries
         WHERE campaign_id = ? AND character_id = ?
         ORDER BY from_seq DESC
         LIMIT ?`,
      ).all(campaignId, characterId, validLimit + 1);
    } else {
      rows = this.#db.prepare(
        `SELECT * FROM brain_summaries
         WHERE campaign_id = ? AND character_id = ? AND from_seq < ?
         ORDER BY from_seq DESC
         LIMIT ?`,
      ).all(campaignId, characterId, Number(cursor.fromSeq), validLimit + 1);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(0, validLimit) : rows;
    const items = pageRows.map((row) => this.#mapBrainSummary(row));
    const nextCursor = hasMore
      ? this.#encodeCursor({ characterId, fromSeq: String(items[items.length - 1].fromSeq) })
      : null;
    return { items, total: Number(totalRow.total), nextCursor };
  }

  /**
   * @param {string} campaignId
   * @param {{limit?: number, after?: string | null}} [options]
   * @returns {{items: Array<{characterId: string, name: string, slug: string, readSeq: number, firstRound: boolean, newTurns: number, storedSummaries: number, staleSummaries: number, summaryCount: number, pendingProposals: number, draft: boolean, covered: boolean, reason: string | null, lastRow: {id: string, roundId: string, state: string, message: string | null, proposals: number, readTurns: number, summarisedTurns: number, skippedTurns: number, droppedTags: number, truncated: boolean} | null}>, total: number, nextCursor: string | null} | null}
   * @throws {Error}
   */
  listBrainCharacters(campaignId, { limit = 25, after = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const settings = SqliteStore.Settings;
    if (this.getCampaign(campaignId) === null) {
      return null;
    }
    const validLimit = this.#validateLimit(limit);
    const totalRow = this.#db.prepare(
      `SELECT COUNT(*) AS total ${settings.BrainCastSql}`,
    ).get(campaignId, CharacterTier.Main);

    let rows;
    if (after !== null) {
      const cursor = this.#decodeCursor(after, settings.BrainCharacterCursorKeys);
      rows = this.#db.prepare(
        `SELECT c.*, ca.updated_at AS avatar_updated_at, ca.prompt AS avatar_prompt ${settings.BrainCastSql}
         AND (c.name > ? OR (c.name = ? AND c.id > ?))
         ${settings.BrainCastOrderSql}
         LIMIT ?`,
      ).all(campaignId, CharacterTier.Main, cursor.name, cursor.name, cursor.id, validLimit + 1);
    } else {
      rows = this.#db.prepare(
        `SELECT c.*, ca.updated_at AS avatar_updated_at, ca.prompt AS avatar_prompt ${settings.BrainCastSql} ${settings.BrainCastOrderSql} LIMIT ?`,
      ).all(campaignId, CharacterTier.Main, validLimit + 1);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(0, validLimit) : rows;
    const items = this.#buildBrainCoverage(campaignId, pageRows);
    const nextCursor = hasMore
      ? this.#encodeCursor({
          name: items[items.length - 1].name,
          id: items[items.length - 1].characterId,
        })
      : null;
    return { items, total: Number(totalRow.total), nextCursor };
  }

  /**
   * @param {string} campaignId
   * @returns {ReadonlyArray<{characterId: string, name: string, slug: string, readSeq: number, firstRound: boolean, newTurns: number, storedSummaries: number, staleSummaries: number, summaryCount: number, pendingProposals: number, draft: boolean, covered: boolean, reason: string | null, lastRow: {id: string, roundId: string, state: string, message: string | null, proposals: number, readTurns: number, summarisedTurns: number, skippedTurns: number, droppedTags: number, truncated: boolean} | null}>}
   * @throws {Error}
   */
  loadBrainCoverage(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const settings = SqliteStore.Settings;
    const rows = this.#db.prepare(
      `SELECT c.*, ca.updated_at AS avatar_updated_at, ca.prompt AS avatar_prompt ${settings.BrainCastSql} ${settings.BrainCastOrderSql}`,
    ).all(campaignId, CharacterTier.Main);
    return Object.freeze(this.#buildBrainCoverage(campaignId, rows));
  }

  /**
   * @param {string} campaignId
   * @returns {{id: string, state: string, startedAt: string, finishedAt: string | null, characters: number, proposals: number, costUsd: number | null} | null}
   * @throws {RangeError}
   */
  getLastBrainRound(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const round = this.#findNewestBrainRound(campaignId);
    if (round === null) {
      return null;
    }
    const totals = this.#db.prepare(
      `WITH round_rows AS (SELECT id, spend_id, repair_spend_id FROM brain_round_characters WHERE round_id = ?)
       SELECT
         (SELECT COUNT(*) FROM round_rows) AS characters,
         (SELECT COUNT(*) FROM brain_proposals
          WHERE round_character_id IN (SELECT id FROM round_rows)) AS proposals,
         (SELECT SUM(cost_usd) FROM spend_log
          WHERE id IN (
            SELECT spend_id FROM round_rows WHERE spend_id IS NOT NULL
            UNION
            SELECT repair_spend_id FROM round_rows WHERE repair_spend_id IS NOT NULL
            UNION
            SELECT spend_id FROM brain_summaries WHERE round_character_id IN (SELECT id FROM round_rows)
          )) AS cost_usd`,
    ).get(round.id);
    return {
      id: round.id,
      state: round.state,
      startedAt: round.startedAt,
      finishedAt: round.finishedAt,
      characters: Number(totals.characters),
      proposals: Number(totals.proposals),
      costUsd: totals.cost_usd === null ? null : Number(totals.cost_usd),
    };
  }

  /**
   * @param {string} campaignId
   * @param {string} proposalId
   * @param {{text?: string | null, bond?: string | null, temperature?: string | null}} [options]
   * @returns {{proposal: {id: string, characterId: string, action: string, kind: string | null, aboutName: string | null, field: string | null, text: string | null, payload: object | null, entryId: string | null, state: string, decidedAt: string | null}, entry: object | null, relationship: object | null} | null}
   * @throws {TypeError|RangeError|ConflictError}
   */
  acceptBrainProposal(campaignId, proposalId, { text = null, bond = null, temperature = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(proposalId, 'proposalId');
    const messages = SqliteStore.Settings.BrainMessages;
    if (text !== null && typeof text !== 'string') {
      throw new TypeError(messages.TextNotString);
    }
    if (bond !== null && typeof bond !== SqliteStore.Settings.StringType) {
      throw new TypeError(messages.BondNotString);
    }
    if (temperature !== null && typeof temperature !== SqliteStore.Settings.StringType) {
      throw new TypeError(messages.TemperatureNotString);
    }
    return this.#runTransaction(() => {
      const row = this.#db.prepare(
        'SELECT * FROM brain_proposals WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, proposalId);
      if (row === undefined) {
        return null;
      }
      if (row.state !== ProposalState.Pending) {
        throw new ConflictError(messages.AlreadyDecided);
      }
      const applied = this.#applyBrainProposal(
        row,
        text === null ? row.text : text,
        new Date().toISOString(),
        { bond, temperature },
      );
      if (applied.refusal !== null) {
        throw new ConflictError(applied.refusal);
      }
      if (applied.relationshipId !== null) {
        this.#worldState.clearTurnSnapshots(campaignId);
      }
      this.#bumpChangeSeq();
      return {
        proposal: this.#mapBrainProposal(this.#db.prepare('SELECT * FROM brain_proposals WHERE id = ?').get(proposalId)),
        entry: applied.entryId === null
          ? null
          : this.#mapCardEntry(this.#db.prepare('SELECT * FROM card_entries WHERE id = ?').get(applied.entryId)),
        relationship: applied.relationshipId === null
          ? null
          : this.#worldState.getRelationship(campaignId, applied.relationshipId),
      };
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} proposalId
   * @returns {{id: string, characterId: string, action: string, kind: string | null, aboutName: string | null, field: string | null, text: string | null, entryId: string | null, state: string, decidedAt: string | null} | null}
   * @throws {RangeError|ConflictError}
   */
  dropBrainProposal(campaignId, proposalId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(proposalId, 'proposalId');
    return this.#runTransaction(() => {
      const row = this.#db.prepare(
        'SELECT * FROM brain_proposals WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, proposalId);
      if (row === undefined) {
        return null;
      }
      if (row.state !== ProposalState.Pending) {
        throw new ConflictError(SqliteStore.Settings.BrainMessages.AlreadyDecided);
      }
      this.#db.prepare('UPDATE brain_proposals SET state = ?, decided_at = ? WHERE id = ?').run(
        ProposalState.Dropped,
        new Date().toISOString(),
        proposalId,
      );
      this.#bumpChangeSeq();
      return this.#mapBrainProposal(this.#db.prepare('SELECT * FROM brain_proposals WHERE id = ?').get(proposalId));
    });
  }

  /**
   * @param {string} campaignId
   * @param {{proposalIds: Array<string>}} options
   * @returns {{accepted: number, skipped: number}}
   * @throws {TypeError|RangeError}
   */
  acceptAllBrainProposals(campaignId, { proposalIds }) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    if (
      !Array.isArray(proposalIds)
      || proposalIds.length === 0
      || new Set(proposalIds).size !== proposalIds.length
      || proposalIds.some((proposalId) => typeof proposalId !== 'string' || proposalId.length === 0)
    ) {
      throw new TypeError(SqliteStore.Settings.BrainMessages.ProposalIdsNotArray);
    }
    return this.#runTransaction(() => {
      const rows = this.#db.prepare(SqliteStore.Settings.SelectAcceptAllProposalsSql).all(
        campaignId,
        ProposalState.Pending,
        JSON.stringify(proposalIds),
        ProposalAction.RelRoot,
        ProposalAction.RelFacetAdd,
        ProposalAction.RelFacetUpdate,
        ProposalAction.RelFacetFade,
        ProposalAction.RelMilestone,
      );
      const now = new Date().toISOString();
      let accepted = 0;
      let acceptedRelationship = false;
      for (const row of rows) {
        try {
          const applied = this.#applyBrainProposal(row, row.text, now);
          if (applied.refusal === null) {
            accepted += 1;
            if (applied.relationshipId !== null) {
              acceptedRelationship = true;
            }
          }
        } catch (applyError) {
          if (!(applyError instanceof RangeError || applyError instanceof TypeError)) {
            throw applyError;
          }
        }
      }
      if (acceptedRelationship) {
        this.#worldState.clearTurnSnapshots(campaignId);
      }
      if (accepted > 0) {
        this.#bumpChangeSeq();
      }
      return { accepted, skipped: proposalIds.length - accepted };
    });
  }

  /**
   * @param {string} campaignId
   * @param {{limit?: number, after?: string | null}} [options]
   * @returns {{items: Array<{id: string, characterId: string, characterName: string, action: string, kind: string | null, aboutName: string | null, field: string | null, text: string | null, payload: object | null, entryId: string | null, currentText: string | null, currentBond: string | null, currentTemperature: string | null, basedOnChangedTurn: boolean, refusal: string | null}>, total: number, nextCursor: string | null} | null}
   * @throws {Error}
   */
  listPendingBrainProposals(campaignId, { limit = 25, after = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    if (this.getCampaign(campaignId) === null) {
      return null;
    }
    const validLimit = this.#validateLimit(limit);
    const selectSql = `SELECT brain_proposals.*, characters.name AS character_name,
        card_entries.text AS current_text, brain_round_characters.stale AS round_stale
      FROM brain_proposals
      JOIN characters ON characters.id = brain_proposals.character_id
      JOIN brain_round_characters ON brain_round_characters.id = brain_proposals.round_character_id
      LEFT JOIN card_entries ON card_entries.id = brain_proposals.entry_id
      WHERE brain_proposals.campaign_id = ? AND brain_proposals.state = ?`;
    const orderSql = ' ORDER BY characters.name ASC, brain_proposals.created_at ASC, brain_proposals.id ASC LIMIT ?';
    let rows;
    if (after === null) {
      rows = this.#db.prepare(`${selectSql}${orderSql}`).all(campaignId, ProposalState.Pending, validLimit + 1);
    } else {
      const cursor = this.#decodeCursor(after, SqliteStore.Settings.BrainProposalCursorKeys);
      rows = this.#db.prepare(
        `${selectSql} AND (characters.name, brain_proposals.created_at, brain_proposals.id) > (?, ?, ?)${orderSql}`,
      ).all(campaignId, ProposalState.Pending, cursor.name, cursor.createdAt, cursor.id, validLimit + 1);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(0, validLimit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor = hasMore
      ? this.#encodeCursor({ name: lastRow.character_name, createdAt: lastRow.created_at, id: lastRow.id })
      : null;
    return {
      items: pageRows.map((row) => {
        const fit = this.#readBrainProposalFit(row, { allowPendingSiblingRoot: true });
        const payload = this.#parseProposalPayload(row.payload_json);
        const isExistingRelRoot = row.action === ProposalAction.RelRoot && fit.targetRelationship !== null;
        let currentText = row.current_text;
        if (this.#isRelationshipProposalAction(row.action)) {
          if (isExistingRelRoot) {
            currentText = fit.targetRelationship.temperature.length > SqliteStore.Settings.Zero
              ? `${fit.targetRelationship.bond}${SqliteStore.Settings.RelationshipCurrentTextSeparator}${fit.targetRelationship.temperature}`
              : fit.targetRelationship.bond;
          } else if (
            (row.action === ProposalAction.RelFacetUpdate || row.action === ProposalAction.RelFacetFade) &&
            fit.targetFacet !== null
          ) {
            currentText = fit.targetFacet.text;
          }
        }
        return {
          id: row.id,
          characterId: row.character_id,
          characterName: row.character_name,
          action: row.action,
          kind: row.kind,
          aboutName: row.about_name,
          field: row.field,
          text: row.text,
          payload,
          entryId: row.entry_id,
          currentText,
          currentBond: isExistingRelRoot ? fit.targetRelationship.bond : null,
          currentTemperature: isExistingRelRoot ? fit.targetRelationship.temperature : null,
          basedOnChangedTurn: row.round_stale === 1,
          refusal: fit.refusal,
        };
      }),
      total: this.countBrainWaiting(campaignId).pending,
      nextCursor,
    };
  }

  /**
   * @param {string} campaignId
   * @param {{limit?: number, after?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null} | null}
   * @throws {Error}
   */
  listEntriesNeedingReview(campaignId, { limit = 25, after = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const settings = SqliteStore.Settings;
    if (this.getCampaign(campaignId) === null) {
      return null;
    }
    const validLimit = this.#validateLimit(limit);
    const selectSql = `SELECT card_entries.*, characters.name AS character_name
      FROM card_entries
      JOIN characters ON characters.id = card_entries.character_id
      WHERE card_entries.campaign_id = ? AND card_entries.needs_review = 1
        AND card_entries.state IN (SELECT value FROM json_each(?))`;
    const orderSql = ' ORDER BY characters.name ASC, card_entries.position ASC, card_entries.id ASC LIMIT ?';
    const baseParams = [campaignId, JSON.stringify(settings.EntryListStates)];
    let rows;
    if (after === null) {
      rows = this.#db.prepare(`${selectSql}${orderSql}`).all(...baseParams, validLimit + 1);
    } else {
      const cursor = this.#decodeCursor(after, settings.BrainReviewCursorKeys);
      if (!settings.DigitsPattern.test(cursor.position)) {
        throw new RangeError(settings.EntryMessages.BadCursor);
      }
      rows = this.#db.prepare(
        `${selectSql} AND (characters.name, card_entries.position, card_entries.id) > (?, ?, ?)${orderSql}`,
      ).all(...baseParams, cursor.name, Number(cursor.position), cursor.id, validLimit + 1);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(0, validLimit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor = hasMore
      ? this.#encodeCursor({ name: lastRow.character_name, position: String(lastRow.position), id: lastRow.id })
      : null;
    return {
      items: pageRows.map((row) => ({ ...this.#mapCardEntry(row), characterName: row.character_name })),
      total: this.countBrainWaiting(campaignId).needsReview,
      nextCursor,
    };
  }

  /**
   * @param {string} campaignId
   * @returns {{pending: number, needsReview: number}}
   * @throws {RangeError}
   */
  countBrainWaiting(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const row = this.#db.prepare(
      `SELECT
         (SELECT COUNT(*) FROM brain_proposals WHERE campaign_id = ? AND state = ?) AS pending,
         (SELECT COUNT(*) FROM card_entries
          WHERE campaign_id = ? AND needs_review = 1 AND state IN (SELECT value FROM json_each(?))) AS needs_review`,
    ).get(campaignId, ProposalState.Pending, campaignId, JSON.stringify(SqliteStore.Settings.EntryListStates));
    return { pending: Number(row.pending), needsReview: Number(row.needs_review) };
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {Record<string, string>} filedFactIds
   * @returns {object | null}
   * @throws {Error}
   */
  setCardFiledFactIds(campaignId, characterId, filedFactIds) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    if (!CharacterCard.isPlainObject(filedFactIds)) {
      throw new TypeError('filedFactIds must be an object.');
    }
    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare(
        `${SqliteStore.Settings.CharacterSelectFromSql} WHERE c.campaign_id = ? AND c.id = ?`,
      ).get(campaignId, characterId);
      if (existingRow === undefined) {
        return null;
      }
      const card = CharacterCard.fromObject({
        ...this.#mapCharacter(existingRow).card.toObject(),
        filedFactIds,
      });
      this.#writeCharacterCard(campaignId, characterId, card, new Date().toISOString());
      this.#bumpChangeSeq();
      const updatedRow = this.#db.prepare(
        `${SqliteStore.Settings.CharacterSelectFromSql} WHERE c.campaign_id = ? AND c.id = ?`,
      ).get(campaignId, characterId);
      return this.#mapCharacter(updatedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {{characterId: string, mimeType: string, imageBlob: Buffer, prompt: string, updatedAt: string} | null}
   * @throws {RangeError}
   */
  getCharacterAvatar(campaignId, characterId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    const row = this.#db.prepare(SqliteStore.Settings.SelectCharacterAvatarSql).get(campaignId, characterId);
    if (row === undefined) {
      return null;
    }
    const imageBlob = Buffer.isBuffer(row.image_blob) ? row.image_blob : Buffer.from(row.image_blob);
    return {
      characterId: row.character_id,
      mimeType: row.mime_type,
      imageBlob,
      prompt: row.prompt,
      updatedAt: row.updated_at,
    };
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{mimeType: string, imageBlob: Buffer | Uint8Array, prompt?: string}} payload
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  upsertCharacterAvatar(campaignId, characterId, payload) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    const settings = SqliteStore.Settings;
    if (payload === null || typeof payload !== settings.ObjectType || Array.isArray(payload)) {
      throw new TypeError(settings.AvatarPayloadObjectError);
    }
    const { mimeType, imageBlob, prompt = settings.EmptyText } = payload;
    if (!AvatarImage.isAllowedMimeType(mimeType)) {
      const mimeError = new RangeError(settings.AvatarMimeError);
      mimeError.statusCode = AvatarImage.Settings.BadRequestStatus;
      throw mimeError;
    }
    const normalizedMime = mimeType.trim().toLowerCase();
    if (!(Buffer.isBuffer(imageBlob) || imageBlob instanceof Uint8Array)) {
      throw new TypeError(settings.AvatarBlobTypeError);
    }
    const blobBuffer = Buffer.isBuffer(imageBlob) ? imageBlob : Buffer.from(imageBlob);
    if (blobBuffer.length === settings.Zero) {
      const emptyError = new RangeError(settings.AvatarBlobEmptyError);
      emptyError.statusCode = AvatarImage.Settings.BadRequestStatus;
      throw emptyError;
    }
    if (blobBuffer.length > AvatarImage.Settings.MaxBytes) {
      const sizeError = new RangeError(settings.AvatarBlobSizeError);
      sizeError.statusCode = AvatarImage.Settings.PayloadTooLargeStatus;
      throw sizeError;
    }
    if (!AvatarImage.matchesMagicBytes(normalizedMime, blobBuffer)) {
      const magicError = new RangeError(settings.AvatarBlobMagicError);
      magicError.statusCode = AvatarImage.Settings.BadRequestStatus;
      throw magicError;
    }
    const normalizedPrompt = AvatarImage.normalizePrompt(prompt);

    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare(settings.SelectCharacterIdInCampaignSql).get(campaignId, characterId);
      if (existingRow === undefined) {
        return null;
      }
      const now = new Date().toISOString();
      this.#db.prepare(settings.UpsertCharacterAvatarSql).run(
        characterId,
        normalizedMime,
        blobBuffer,
        normalizedPrompt,
        now,
      );
      this.#bumpChangeSeq();
      return this.getCharacter(campaignId, characterId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {object | null}
   * @throws {RangeError}
   */
  deleteCharacterAvatar(campaignId, characterId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    const settings = SqliteStore.Settings;
    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare(settings.SelectCharacterIdInCampaignSql).get(campaignId, characterId);
      if (existingRow === undefined) {
        return null;
      }
      const result = this.#db.prepare(settings.DeleteCharacterAvatarSql).run(characterId);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
      }
      return this.getCharacter(campaignId, characterId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {boolean}
   * @throws {Error}
   */
  deleteCharacter(campaignId, characterId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare(
        'SELECT id FROM characters WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, characterId);
      if (existingRow === undefined) {
        return false;
      }
      const refRow = this.#db.prepare(
        `SELECT (
           EXISTS (SELECT 1 FROM beats WHERE character_id = ?)
           OR EXISTS (SELECT 1 FROM findings WHERE speaker_character_id = ?)
           OR EXISTS (
             SELECT 1 FROM campaigns
             WHERE id = ?
               AND (
                 EXISTS (SELECT 1 FROM json_each(campaigns.scene_state_json, '$.presentIds') WHERE value = ?)
                 OR EXISTS (SELECT 1 FROM json_each(campaigns.scene_state_json, '$.remoteIds') WHERE value = ?)
               )
           )
           OR EXISTS (
             SELECT 1 FROM turns, json_each(turns.witness_ids_json)
             WHERE turns.campaign_id = ? AND json_each.value = ?
           )
           OR EXISTS (
             SELECT 1 FROM beats
             JOIN turns ON turns.id = beats.turn_id
             JOIN json_each(beats.witness_ids_json)
             WHERE turns.campaign_id = ? AND json_each.value = ?
           )
         ) AS is_referenced`,
      ).get(
        characterId,
        characterId,
        campaignId,
        characterId,
        characterId,
        campaignId,
        characterId,
        campaignId,
        characterId,
      );
      if (Number(refRow.is_referenced) === 1) {
        throw new Error(`Cannot delete referenced character ${characterId}; archive it instead.`);
      }
      this.#worldState.cleanupDeletedCharacter(campaignId, characterId);
      this.#db.prepare('DELETE FROM characters WHERE campaign_id = ? AND id = ?').run(campaignId, characterId);
      this.#bumpChangeSeq();
      return true;
    });
  }

  /**
   * @param {string} campaignId
   * @param {{limit?: number, beforeSeq?: number | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: number | null, openingSceneImages: ReadonlyArray<object>}}
   * @throws {RangeError}
   */
  listTurns(campaignId, { limit = 50, beforeSeq = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const validLimit = this.#validateLimit(limit);
    if (beforeSeq !== null && (!Number.isInteger(beforeSeq) || beforeSeq <= 0)) {
      throw new RangeError(`beforeSeq must be a positive integer: ${String(beforeSeq)}`);
    }

    const totalRow = this.#db.prepare(
      'SELECT COUNT(*) AS total FROM turns WHERE campaign_id = ?',
    ).get(campaignId);

    let rows;
    if (beforeSeq !== null) {
      rows = this.#db.prepare(
        `SELECT * FROM turns
         WHERE campaign_id = ? AND seq < ?
         ORDER BY seq DESC
         LIMIT ?`,
      ).all(campaignId, beforeSeq, validLimit + 1);
    } else {
      rows = this.#db.prepare(
        `SELECT * FROM turns
         WHERE campaign_id = ?
         ORDER BY seq DESC
         LIMIT ?`,
      ).all(campaignId, validLimit + 1);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(0, validLimit) : rows;
    const turnIds = pageRows.map((row) => row.id);
    const beatsByTurnId = this.#loadBeatsForTurnIds(turnIds);
    const sceneImagesByTurnId = this.#loadSceneImagesForTurnIds(campaignId, turnIds);
    const items = pageRows.map((row) => this.#mapTurn(row, beatsByTurnId.get(row.id), sceneImagesByTurnId.get(row.id)));
    const nextCursor = hasMore ? items[items.length - 1].seq : null;
    const openingSceneImages = nextCursor === null
      ? Object.freeze(
          this.#db
            .prepare(SqliteStore.Settings.SelectOpeningSceneImagesSql)
            .all(campaignId)
            .map((imageRow) => this.#mapSceneImageMeta(imageRow)),
        )
      : SqliteStore.Settings.EmptySceneImages;
    return { items, total: Number(totalRow.total), nextCursor, openingSceneImages };
  }

  /**
   * @param {string} campaignId
   * @param {string} turnId
   * @returns {object | null}
   * @throws {RangeError}
   */
  getTurn(campaignId, turnId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(turnId, 'turnId');
    const row = this.#db.prepare(
      'SELECT * FROM turns WHERE campaign_id = ? AND id = ?',
    ).get(campaignId, turnId);
    if (row === undefined) {
      return null;
    }
    const beatsByTurnId = this.#loadBeatsForTurnIds([row.id]);
    const sceneImagesByTurnId = this.#loadSceneImagesForTurnIds(campaignId, [row.id]);
    return this.#mapTurn(row, beatsByTurnId.get(row.id), sceneImagesByTurnId.get(row.id));
  }

  /**
   * @param {string} campaignId
   * @param {string} flashbackId
   * @returns {Array<object>}
   * @throws {RangeError | SyntaxError | TypeError}
   */
  listFlashbackTurns(campaignId, flashbackId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(flashbackId, settings.FlashbackFields.FlashbackId);
    const rows = this.#db.prepare(settings.SelectFlashbackTurnsSql).all(campaignId, flashbackId.trim());
    if (rows.length === settings.ZeroValue) {
      return [];
    }
    const turnIds = rows.map((row) => row.id);
    const beatsByTurnId = this.#loadBeatsForTurnIds(turnIds);
    const sceneImagesByTurnId = this.#loadSceneImagesForTurnIds(campaignId, turnIds);
    return rows.map((row) => this.#mapTurn(row, beatsByTurnId.get(row.id), sceneImagesByTurnId.get(row.id)));
  }

  /**
   * @param {string} campaignId
   * @param {string} turnId
   * @param {number} [radius]
   * @returns {Readonly<{targetTurn: Readonly<object>, turns: ReadonlyArray<Readonly<object>>}> | null}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  getTurnContextWindow(campaignId, turnId, radius = SqliteStore.Settings.Transcript.DefaultRadius) {
    const settings = SqliteStore.Settings;
    const transcript = settings.Transcript;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(turnId, transcript.TurnIdField);
    if (typeof radius !== transcript.NumberType) {
      throw new TypeError(transcript.RadiusTypeError);
    }
    if (!Number.isInteger(radius) || radius < transcript.MinRadius || radius > transcript.MaxRadius) {
      throw new RangeError(transcript.RadiusRangeError);
    }
    const targetRow = this.#db.prepare(transcript.SelectTargetTurnSql).get(campaignId, turnId);
    if (targetRow === undefined) {
      return null;
    }
    let beforeRows = [];
    let afterRows = [];
    if (radius > transcript.Zero) {
      if (targetRow.flashback_id === null) {
        beforeRows = this.#db
          .prepare(transcript.SelectPresentBeforeSql)
          .all(campaignId, targetRow.seq, radius)
          .reverse();
        afterRows = this.#db
          .prepare(transcript.SelectPresentAfterSql)
          .all(campaignId, targetRow.seq, radius);
      } else {
        beforeRows = this.#db
          .prepare(transcript.SelectFlashbackBeforeSql)
          .all(campaignId, targetRow.flashback_id, targetRow.seq, radius)
          .reverse();
        afterRows = this.#db
          .prepare(transcript.SelectFlashbackAfterSql)
          .all(campaignId, targetRow.flashback_id, targetRow.seq, radius);
      }
    }
    const combinedRows = [...beforeRows, targetRow, ...afterRows];
    const turns = this.#hydrateTranscriptTurns(combinedRows);
    const targetTurn = turns[beforeRows.length];
    return Object.freeze({ targetTurn, turns });
  }

  /**
   * @param {string} campaignId
   * @returns {ReadonlyArray<Readonly<object>>}
   * @throws {RangeError | SyntaxError}
   */
  listTranscriptTurns(campaignId) {
    const settings = SqliteStore.Settings;
    const transcript = settings.Transcript;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    const rows = this.#db.prepare(transcript.SelectAllTranscriptTurnsSql).all(campaignId);
    return this.#hydrateTranscriptTurns(rows);
  }

  /**
   * @param {string} campaignId
   * @returns {number}
   * @throws {Error}
   */
  getMaxSceneNumber(campaignId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    const campaignRow = this.#db.prepare(settings.SelectCampaignSceneStateSql).get(campaignId);
    if (campaignRow === undefined) {
      throw new Error(`${settings.FlashbackMessages.CampaignNotFoundPrefix}${campaignId}`);
    }
    const sceneState = this.#parseSceneState(campaignRow.scene_state_json);
    const maxTurnRow = this.#db.prepare(settings.SelectMaxTurnSceneNumberSql).get(campaignId);
    return Math.max(sceneState.sceneNumber, Number(maxTurnRow.max_scene_number));
  }

  /**
   * @param {string} campaignId
   * @returns {{userTurn: object | null, assistantTurn: object | null} | null}
   * @throws {RangeError}
   */
  getLatestTurnPair(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const rows = this.#db.prepare(
      'SELECT * FROM turns WHERE campaign_id = ? ORDER BY seq DESC LIMIT 2',
    ).all(campaignId);
    if (rows.length === 0) {
      return null;
    }
    const turnIds = rows.map((row) => row.id);
    const beatsByTurnId = this.#loadBeatsForTurnIds(turnIds);
    const sceneImagesByTurnId = this.#loadSceneImagesForTurnIds(campaignId, turnIds);
    const latestRow = rows[0];
    const latestTurn = this.#mapTurn(latestRow, beatsByTurnId.get(latestRow.id), sceneImagesByTurnId.get(latestRow.id));
    if (latestTurn.role === TurnRole.Assistant) {
      const previousRow = rows[1];
      const userTurn = previousRow !== undefined && previousRow.role === TurnRole.User
        ? this.#mapTurn(previousRow, beatsByTurnId.get(previousRow.id), sceneImagesByTurnId.get(previousRow.id))
        : null;
      return { userTurn, assistantTurn: latestTurn };
    }
    return { userTurn: latestTurn, assistantTurn: null };
  }

  /**
   * @param {string} campaignId
   * @returns {{kind: 'pair', userTurn: object, assistantTurn: object} | {kind: 'standalone_encounter', userTurn: null, assistantTurn: object} | null}
   * @throws {Error}
   */
  getLatestRegenerableTurn(campaignId) {
    this.#validateNonEmptyString(campaignId, SqliteStore.Settings.CampaignIdField);
    const rows = this.#db.prepare(
      'SELECT * FROM turns WHERE campaign_id = ? ORDER BY seq DESC LIMIT 2',
    ).all(campaignId);
    if (rows.length === 0) {
      return null;
    }
    if (rows[0].role === TurnRole.Assistant && rows.length >= 2 && rows[1].role === TurnRole.User) {
      const pairTurnIds = [rows[1].id, rows[0].id];
      const beatsByTurnId = this.#loadBeatsForTurnIds(pairTurnIds);
      const sceneImagesByTurnId = this.#loadSceneImagesForTurnIds(campaignId, pairTurnIds);
      return {
        kind: SqliteStore.Settings.RegenerableKindPair,
        userTurn: this.#mapTurn(rows[1], beatsByTurnId.get(rows[1].id), sceneImagesByTurnId.get(rows[1].id)),
        assistantTurn: this.#mapTurn(rows[0], beatsByTurnId.get(rows[0].id), sceneImagesByTurnId.get(rows[0].id)),
      };
    }
    if (this.#isStandaloneAssistantTail(rows)) {
      const standaloneTurnIds = [rows[0].id];
      const beatsByTurnId = this.#loadBeatsForTurnIds(standaloneTurnIds);
      const sceneImagesByTurnId = this.#loadSceneImagesForTurnIds(campaignId, standaloneTurnIds);
      return {
        kind: SqliteStore.Settings.RegenerableKindStandaloneEncounter,
        userTurn: null,
        assistantTurn: this.#mapTurn(rows[0], beatsByTurnId.get(rows[0].id), sceneImagesByTurnId.get(rows[0].id)),
      };
    }
    return null;
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} payload
   * @returns {Readonly<Record<string, unknown>>}
   * @throws {TypeError | RangeError | Error}
   */
  createSceneImage(campaignId, payload) {
    const settings = SqliteStore.Settings;
    const messages = settings.SceneImageMessages;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    const validated = this.#validateSceneImagePayload(payload, { isUpdate: false });

    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare(settings.SelectCampaignSceneStateSql).get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`${messages.CampaignNotFoundPrefix}${campaignId}`);
      }
      const campaignSceneState = this.#parseSceneState(campaignRow.scene_state_json);

      this.#assertCampaignCharactersExist(campaignId, validated.referenceCharacterIds);
      if (validated.usedPreviousSceneImageId !== null) {
        const previousRow = this.#db
          .prepare(settings.SelectSceneImageExistsSql)
          .get(campaignId, validated.usedPreviousSceneImageId);
        if (previousRow === undefined) {
          throw new RangeError(`${messages.PreviousImageNotFoundPrefix}${validated.usedPreviousSceneImageId}`);
        }
      }

      let resolvedTurnId = null;
      let resolvedSceneNumber = campaignSceneState.sceneNumber;
      if (validated.turnIdProvided) {
        if (validated.turnId !== null) {
          const turnRow = this.#db
            .prepare(settings.SelectTurnForCampaignSql)
            .get(campaignId, validated.turnId);
          if (turnRow === undefined) {
            throw new RangeError(`${messages.TurnNotFoundPrefix}${validated.turnId}`);
          }
          resolvedTurnId = turnRow.id;
          resolvedSceneNumber = Number(turnRow.scene_number);
          if (validated.sceneNumber !== null && validated.sceneNumber !== resolvedSceneNumber) {
            throw new RangeError(messages.TurnSceneMismatch);
          }
        } else {
          const existingLatestTurn = this.#db
            .prepare(settings.SelectLatestTurnForCampaignSql)
            .get(campaignId);
          if (existingLatestTurn !== undefined) {
            throw new RangeError(messages.NullTurnRequiresZeroTurns);
          }
          if (validated.sceneNumber !== null) {
            resolvedSceneNumber = validated.sceneNumber;
          }
        }
      } else {
        const latestTurnRow = this.#db
          .prepare(settings.SelectLatestTurnForCampaignSql)
          .get(campaignId);
        if (latestTurnRow !== undefined) {
          resolvedTurnId = latestTurnRow.id;
          resolvedSceneNumber = Number(latestTurnRow.scene_number);
          if (validated.sceneNumber !== null && validated.sceneNumber !== resolvedSceneNumber) {
            throw new RangeError(messages.TurnSceneMismatch);
          }
        } else if (validated.sceneNumber !== null) {
          resolvedSceneNumber = validated.sceneNumber;
        }
      }

      const maxCreatedRow = this.#db
        .prepare(settings.SelectMaxSceneImageCreatedAtSql)
        .get(campaignId);
      const maxCreatedMs = maxCreatedRow !== undefined && typeof maxCreatedRow.max_created_at === settings.StringType
        ? Date.parse(maxCreatedRow.max_created_at)
        : Number.NaN;
      const nowMs = Date.now();
      const nextMs = Number.isFinite(maxCreatedMs) && nowMs <= maxCreatedMs
        ? maxCreatedMs + settings.StepOne
        : nowMs;
      const imageId = randomUUID();
      const now = new Date(nextMs).toISOString();
      this.#db.prepare(settings.InsertSceneImageSql).run(
        imageId,
        campaignId,
        resolvedTurnId,
        resolvedSceneNumber,
        validated.mimeType,
        validated.imageBlob,
        validated.byteLength,
        validated.width,
        validated.height,
        validated.aspectRatio,
        validated.userFocus,
        validated.prompt,
        validated.stylePreset,
        validated.customStyle,
        validated.safeFraming ? settings.One : settings.Zero,
        validated.model,
        validated.promptModel,
        JSON.stringify(validated.referenceCharacterIds),
        validated.usedPreviousSceneImageId,
        now,
        now,
      );
      this.#bumpChangeSeq();
      const insertedRow = this.#db
        .prepare(settings.SelectSceneImageMetaByIdSql)
        .get(campaignId, imageId);
      return this.#mapSceneImageMeta(insertedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} imageId
   * @param {Record<string, unknown>} payload
   * @returns {Readonly<Record<string, unknown>> | null}
   * @throws {TypeError | RangeError | Error}
   */
  updateSceneImage(campaignId, imageId, payload) {
    const settings = SqliteStore.Settings;
    const messages = settings.SceneImageMessages;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(imageId, settings.SceneImageLabels.ImageId);
    const validated = this.#validateSceneImagePayload(payload, { isUpdate: true });

    return this.#runTransaction(() => {
      const existingRow = this.#db
        .prepare(settings.SelectSceneImageMetaByIdSql)
        .get(campaignId, imageId);
      if (existingRow === undefined) {
        return null;
      }
      this.#assertCampaignCharactersExist(campaignId, validated.referenceCharacterIds);
      if (validated.usedPreviousSceneImageId !== null) {
        if (validated.usedPreviousSceneImageId === imageId) {
          throw new RangeError(messages.PreviousImageSelfRef);
        }
        const previousRow = this.#db
          .prepare(settings.SelectSceneImageExistsSql)
          .get(campaignId, validated.usedPreviousSceneImageId);
        if (previousRow === undefined) {
          throw new RangeError(`${messages.PreviousImageNotFoundPrefix}${validated.usedPreviousSceneImageId}`);
        }
      }

      const existingMs = Date.parse(existingRow.updated_at);
      const nowMs = Date.now();
      const nextMs = Number.isFinite(existingMs) && nowMs <= existingMs
        ? existingMs + settings.StepOne
        : nowMs;
      const updatedAt = new Date(nextMs).toISOString();

      this.#db.prepare(settings.UpdateSceneImageSql).run(
        validated.mimeType,
        validated.imageBlob,
        validated.byteLength,
        validated.width,
        validated.height,
        validated.aspectRatio,
        validated.userFocus,
        validated.prompt,
        validated.stylePreset,
        validated.customStyle,
        validated.safeFraming ? settings.One : settings.Zero,
        validated.model,
        validated.promptModel,
        JSON.stringify(validated.referenceCharacterIds),
        validated.usedPreviousSceneImageId,
        updatedAt,
        campaignId,
        imageId,
      );
      this.#bumpChangeSeq();
      const updatedRow = this.#db
        .prepare(settings.SelectSceneImageMetaByIdSql)
        .get(campaignId, imageId);
      return this.#mapSceneImageMeta(updatedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} imageId
   * @returns {boolean}
   * @throws {RangeError}
   */
  deleteSceneImage(campaignId, imageId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(imageId, settings.SceneImageLabels.ImageId);
    return this.#runTransaction(() => {
      const result = this.#db.prepare(settings.DeleteSceneImageSql).run(campaignId, imageId);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} imageId
   * @returns {Readonly<Record<string, unknown>> | null}
   * @throws {RangeError | SyntaxError}
   */
  getSceneImage(campaignId, imageId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(imageId, settings.SceneImageLabels.ImageId);
    const row = this.#db.prepare(settings.SelectSceneImageMetaByIdSql).get(campaignId, imageId);
    if (row === undefined) {
      return null;
    }
    return this.#mapSceneImageMeta(row);
  }

  /**
   * @param {string} campaignId
   * @param {string} imageId
   * @returns {Readonly<{id: string, mimeType: string, imageBlob: Buffer, byteLength: number, updatedAt: string}> | null}
   * @throws {RangeError}
   */
  getSceneImageFile(campaignId, imageId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(imageId, settings.SceneImageLabels.ImageId);
    const row = this.#db.prepare(settings.SelectSceneImageFileByIdSql).get(campaignId, imageId);
    if (row === undefined) {
      return null;
    }
    const imageBlob = Buffer.isBuffer(row.image_blob) ? row.image_blob : Buffer.from(row.image_blob);
    return Object.freeze({
      id: row.id,
      mimeType: row.mime_type,
      imageBlob,
      byteLength: Number(row.byte_length),
      updatedAt: row.updated_at,
    });
  }

  /**
   * @param {string} campaignId
   * @param {number} sceneNumber
   * @returns {Readonly<Record<string, unknown>> | null}
   * @throws {RangeError | SyntaxError}
   */
  getLatestSceneImageForScene(campaignId, sceneNumber) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    if (!Number.isInteger(sceneNumber) || sceneNumber < settings.One) {
      throw new RangeError(settings.SceneImageMessages.SceneNumberInvalid);
    }
    const row = this.#db
      .prepare(settings.SelectLatestSceneImageForSceneSql)
      .get(campaignId, sceneNumber);
    if (row === undefined) {
      return null;
    }
    return this.#mapSceneImageMeta(row);
  }

  /**
   * @param {string} campaignId
   * @param {{limit?: number, beforeId?: string | null, sceneNumber?: number | null}} [options]
   * @returns {{items: ReadonlyArray<object>, total: number, nextCursor: string | null}}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  listSceneImages(campaignId, options = {}) {
    const settings = SqliteStore.Settings;
    const messages = settings.SceneImageMessages;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#assertSceneImagePlainObject(options, settings.SceneImageLabels.ListOptions, settings.SceneImageListOptionKeys);

    const {
      limit = settings.DefaultSceneImageListLimit,
      beforeId = null,
      sceneNumber = null,
    } = options;
    const validLimit = this.#validateLimit(limit);
    if (sceneNumber !== null && (!Number.isInteger(sceneNumber) || sceneNumber < settings.One)) {
      throw new RangeError(messages.SceneNumberInvalid);
    }
    let normalizedBeforeId = null;
    if (beforeId !== null) {
      if (typeof beforeId !== settings.StringType) {
        throw new TypeError(messages.BeforeIdType);
      }
      normalizedBeforeId = beforeId.trim();
      if (normalizedBeforeId.length === settings.Zero) {
        throw new RangeError(messages.BeforeIdType);
      }
    }

    const totalRow = sceneNumber === null
      ? this.#db.prepare(settings.CountSceneImagesSql).get(campaignId)
      : this.#db.prepare(settings.CountSceneImagesBySceneSql).get(campaignId, sceneNumber);

    let rows;
    if (normalizedBeforeId !== null) {
      const cursorRow = this.#db
        .prepare(settings.SelectSceneImageCursorSql)
        .get(campaignId, normalizedBeforeId);
      if (cursorRow === undefined) {
        throw new RangeError(`${messages.BeforeIdNotFoundPrefix}${normalizedBeforeId}`);
      }
      rows = sceneNumber === null
        ? this.#db.prepare(settings.ListSceneImagesBeforeSql).all(
            campaignId,
            cursorRow.created_at,
            cursorRow.created_at,
            cursorRow.id,
            validLimit + settings.StepOne,
          )
        : this.#db.prepare(settings.ListSceneImagesBySceneBeforeSql).all(
            campaignId,
            sceneNumber,
            cursorRow.created_at,
            cursorRow.created_at,
            cursorRow.id,
            validLimit + settings.StepOne,
          );
    } else {
      rows = sceneNumber === null
        ? this.#db.prepare(settings.ListSceneImagesSql).all(campaignId, validLimit + settings.StepOne)
        : this.#db.prepare(settings.ListSceneImagesBySceneSql).all(campaignId, sceneNumber, validLimit + settings.StepOne);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(settings.Zero, validLimit) : rows;
    const items = Object.freeze(pageRows.map((row) => this.#mapSceneImageMeta(row)));
    const nextCursor = hasMore ? items[items.length - settings.StepOne].id : null;
    return { items, total: Number(totalRow.total), nextCursor };
  }

  /**
   * @param {string} campaignId
   * @returns {number}
   * @throws {RangeError}
   */
  countTurnsSinceScribe(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const row = this.#db.prepare(
      `SELECT COUNT(*) AS turn_count
       FROM turns
       WHERE campaign_id = ?
         AND role = ?
         AND seq > COALESCE(
           (SELECT last_turn_seq FROM scribe_books WHERE campaign_id = ?),
           0
         )`,
    ).get(campaignId, TurnRole.Assistant, campaignId);
    return Number(row.turn_count);
  }

  /**
   * @param {{campaignId: string, userTurn: Record<string, unknown>, userBeat: Record<string, unknown>, userExtraBeats?: Array<Record<string, unknown>>, assistantTurn: Record<string, unknown>, assistantBeats: Array<Record<string, unknown>>, nextSceneState: Record<string, unknown>, spendIds?: Array<string>, encounterNpcsBefore?: Array<Record<string, unknown>> | null, nextEncounterNpcs?: Array<Record<string, unknown>> | null, hooksBefore?: Array<Record<string, unknown>> | null, nextHooks?: Array<Record<string, unknown>> | null, flashbackId?: string | null, flashbackMode?: string | null}} payload
   * @returns {{userTurn: object, assistantTurn: object}}
   * @throws {Error}
   */
  commitTurnPair({
    campaignId,
    userTurn,
    userBeat,
    userExtraBeats = [],
    assistantTurn,
    assistantBeats,
    nextSceneState,
    spendIds = [],
    encounterNpcsBefore = null,
    nextEncounterNpcs = null,
    hooksBefore = null,
    nextHooks = null,
    flashbackId = null,
    flashbackMode = null,
  }) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, 'campaignId');
    if (userTurn === null || typeof userTurn !== 'object') {
      throw new TypeError('userTurn must be an object.');
    }
    if (userBeat === null || typeof userBeat !== 'object') {
      throw new TypeError('userBeat must be an object.');
    }
    if (assistantTurn === null || typeof assistantTurn !== 'object') {
      throw new TypeError('assistantTurn must be an object.');
    }
    if (!Array.isArray(assistantBeats) || assistantBeats.length === 0) {
      throw new RangeError('assistantBeats must be a non-empty array.');
    }
    if (!Array.isArray(userExtraBeats)) {
      throw new TypeError('userExtraBeats must be an array.');
    }

    const normalizedNextSceneState = this.#normalizeSceneState(nextSceneState, null);
    const validSpendIds = this.#validateStringArray(spendIds, 'spendIds');
    const validatedBeforeNpcs = encounterNpcsBefore === null
      ? null
      : this.#validateEncounterNpcRows(encounterNpcsBefore, 'encounterNpcsBefore');
    const validatedNextNpcs = nextEncounterNpcs === null
      ? null
      : this.#validateEncounterNpcRows(nextEncounterNpcs, 'nextEncounterNpcs');
    const validatedBeforeHooks = hooksBefore === null
      ? null
      : this.#validateHookRows(hooksBefore, settings.HookFieldNames.HooksBefore);
    const validatedNextHooks = nextHooks === null
      ? null
      : this.#validateHookRows(nextHooks, settings.HookFieldNames.NextHooks);

    TurnMode.label(userTurn.mode);
    if (typeof userTurn.rawText !== 'string') {
      throw new TypeError('userTurn.rawText must be a string.');
    }
    const oocNudge = userTurn.oocNudge === undefined ? null : userTurn.oocNudge;
    if (oocNudge !== null && typeof oocNudge !== 'string') {
      throw new TypeError('userTurn.oocNudge must be a string or null.');
    }
    const userFlashback = this.#normalizeTurnFlashback(
      userTurn.flashbackId !== undefined ? userTurn.flashbackId : flashbackId,
      userTurn.flashbackMode !== undefined ? userTurn.flashbackMode : flashbackMode,
      settings.FlashbackFields.UserTurnPrefix,
    );
    const userSceneNumber = userTurn.sceneNumber === undefined
      ? normalizedNextSceneState.sceneNumber
      : userTurn.sceneNumber;
    if (!Number.isInteger(userSceneNumber) || userSceneNumber < 1) {
      throw new RangeError('userTurn.sceneNumber must be a positive integer.');
    }
    const userWitnessIds = userTurn.witnessIds === undefined
      ? []
      : this.#validateStringArray(userTurn.witnessIds, 'userTurn.witnessIds');

    SpeakerType.label(userBeat.speakerType);
    if (userBeat.characterId !== undefined && userBeat.characterId !== null) {
      this.#validateNonEmptyString(userBeat.characterId, 'userBeat.characterId');
    }
    this.#validateNonEmptyString(userBeat.speakerName, 'userBeat.speakerName');
    if (typeof userBeat.text !== 'string') {
      throw new TypeError('userBeat.text must be a string.');
    }
    const userBeatWitnessIds = userBeat.witnessIds === undefined
      ? userWitnessIds
      : this.#validateStringArray(userBeat.witnessIds, 'userBeat.witnessIds');
    const userBeatMindPacket = userBeat.mindPacket === undefined ? null : userBeat.mindPacket;
    const userBeatSceneLine = this.#validateSceneLine(userBeat.sceneLine, settings.SceneLineFields.UserBeat);

    const validatedAssistant = this.#validateAssistantTurn(
      {
        ...assistantTurn,
        flashbackId: assistantTurn.flashbackId !== undefined ? assistantTurn.flashbackId : flashbackId,
        flashbackMode: assistantTurn.flashbackMode !== undefined ? assistantTurn.flashbackMode : flashbackMode,
      },
      assistantBeats,
      userTurn.mode,
      normalizedNextSceneState.sceneNumber,
    );

    const validatedUserExtraBeats = userExtraBeats.map((beat) => {
      return this.#validateTurnBeat(beat, 'user extra', userWitnessIds);
    });

    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare(
        'SELECT scene_state_json FROM campaigns WHERE id = ?',
      ).get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`Campaign not found: ${campaignId}`);
      }

      const maxRow = this.#db.prepare(
        'SELECT COALESCE(MAX(seq), 0) AS max_seq FROM turns WHERE campaign_id = ?',
      ).get(campaignId);
      const userSeq = Number(maxRow.max_seq) + 1;
      const assistantSeq = userSeq + 1;

      const userTurnId = randomUUID();
      const assistantTurnId = randomUUID();
      const now = new Date().toISOString();
      const beforeJson = campaignRow.scene_state_json;
      const afterJson = JSON.stringify(normalizedNextSceneState);
      const beforeNpcsJson = validatedBeforeNpcs === null ? null : JSON.stringify(validatedBeforeNpcs);
      const beforeHooksJson = validatedBeforeHooks === null ? null : JSON.stringify(validatedBeforeHooks);

      const insertTurnStmt = this.#db.prepare(
        `INSERT INTO turns (
          id, campaign_id, seq, role, mode, raw_text, ooc_nudge, flashback_id, flashback_mode, scene_number,
          witness_ids_json, scene_state_before_json, scene_state_after_json,
          encounter_npcs_before_json, hooks_before_json, director_plan_json, truncated, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      const insertBeatStmt = this.#db.prepare(settings.InsertBeatSql);

      insertTurnStmt.run(
        userTurnId,
        campaignId,
        userSeq,
        TurnRole.User,
        userTurn.mode,
        userTurn.rawText,
        oocNudge,
        userFlashback.flashbackId,
        userFlashback.flashbackMode,
        userSceneNumber,
        JSON.stringify(userWitnessIds),
        beforeJson,
        afterJson,
        beforeNpcsJson,
        beforeHooksJson,
        null,
        0,
        now,
      );

      const checkCharCampaignStmt = this.#db.prepare(
        'SELECT campaign_id FROM characters WHERE id = ?',
      );
      if (userBeat.characterId !== undefined && userBeat.characterId !== null) {
        const userCharRow = checkCharCampaignStmt.get(userBeat.characterId);
        if (userCharRow !== undefined && userCharRow.campaign_id !== campaignId) {
          throw new RangeError(`Character does not belong to campaign: ${userBeat.characterId}`);
        }
      }

      insertBeatStmt.run(
        randomUUID(),
        userTurnId,
        1,
        userBeat.speakerType,
        userBeat.characterId === undefined ? null : userBeat.characterId,
        userBeat.speakerName.trim(),
        userBeat.text,
        JSON.stringify(userBeatWitnessIds),
        userBeatMindPacket === null ? null : JSON.stringify(userBeatMindPacket),
        userBeatSceneLine ? settings.One : null,
      );

      for (let extraIndex = 0; extraIndex < validatedUserExtraBeats.length; extraIndex += 1) {
        const extraBeat = validatedUserExtraBeats[extraIndex];
        if (extraBeat.characterId !== null) {
          const extraCharRow = checkCharCampaignStmt.get(extraBeat.characterId);
          if (extraCharRow !== undefined && extraCharRow.campaign_id !== campaignId) {
            throw new RangeError(`Character does not belong to campaign: ${extraBeat.characterId}`);
          }
        }
        insertBeatStmt.run(
          randomUUID(),
          userTurnId,
          extraIndex + 2,
          extraBeat.speakerType,
          extraBeat.characterId,
          extraBeat.speakerName,
          extraBeat.text,
          JSON.stringify(extraBeat.witnessIds),
          null,
          extraBeat.sceneLine ? settings.One : null,
        );
      }

      this.#storeAssistantTurn({
        campaignId,
        turnId: assistantTurnId,
        seq: assistantSeq,
        validated: validatedAssistant,
        sceneBeforeJson: beforeJson,
        sceneAfterJson: afterJson,
        encounterNpcsBeforeJson: null,
        hooksBeforeJson: null,
        spendIds: validSpendIds,
        now,
      });

      if (validatedNextNpcs !== null) {
        this.#replaceEncounterNpcsInTx(campaignId, validatedNextNpcs);
      }
      if (validatedNextHooks !== null) {
        this.#replaceCampaignHooksInTx(campaignId, validatedNextHooks);
      }

      this.#bumpChangeSeq();

      const insertedTurns = this.#db.prepare(
        'SELECT * FROM turns WHERE id IN (?, ?) ORDER BY seq ASC',
      ).all(userTurnId, assistantTurnId);
      const beatsByTurnId = this.#loadBeatsForTurnIds([userTurnId, assistantTurnId]);
      return {
        userTurn: this.#mapTurn(insertedTurns[0], beatsByTurnId.get(userTurnId)),
        assistantTurn: this.#mapTurn(insertedTurns[1], beatsByTurnId.get(assistantTurnId)),
      };
    });
  }

  /**
   * @param {{campaignId: string, userTurnId: string, assistantTurn: Record<string, unknown>, assistantBeats: Array<Record<string, unknown>>, nextSceneState: Record<string, unknown>, spendIds: Array<string>, nextEncounterNpcs?: Array<Record<string, unknown>> | null, sceneStateBefore?: Record<string, unknown> | null, hooksBefore?: Array<Record<string, unknown>> | null, nextHooks?: Array<Record<string, unknown>> | null, userTurnUpdate?: {sceneNumber: number, witnessIds: Array<string>, beatUpdates: Array<{beatId: string, witnessIds: Array<string>}>} | null, flashbackId?: string | null, flashbackMode?: string | null}} payload
   * @returns {{id: string, campaignId: string, seq: number, role: string, mode: string, rawText: string, oocNudge: string | null, flashbackId: string | null, flashbackMode: string | null, sceneNumber: number, witnessIds: Array<string>, sceneStateBefore: object | null, sceneStateAfter: object | null, encounterNpcsBefore: Array<object> | null, hooksBefore: Array<object> | null, directorPlan: object | null, truncated: boolean, createdAt: string, beats: Array<object>}}
   * @throws {Error}
   */
  commitAssistantTurn({
    campaignId,
    userTurnId,
    assistantTurn,
    assistantBeats,
    nextSceneState,
    spendIds,
    nextEncounterNpcs = null,
    sceneStateBefore = null,
    hooksBefore = null,
    nextHooks = null,
    userTurnUpdate = null,
    flashbackId = null,
    flashbackMode = null,
  }) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(userTurnId, 'userTurnId');
    if (assistantTurn === null || typeof assistantTurn !== 'object') {
      throw new TypeError('assistantTurn must be an object.');
    }
    if (!Array.isArray(assistantBeats) || assistantBeats.length === 0) {
      throw new RangeError('assistantBeats must be a non-empty array.');
    }
    let validatedUserTurnUpdate = null;
    if (userTurnUpdate !== null) {
      const updateMessages = settings.UserTurnUpdateMessages;
      this.#assertPlainObject(userTurnUpdate, updateMessages.Label, settings.UserTurnUpdateKeys);
      if (!Number.isInteger(userTurnUpdate.sceneNumber) || userTurnUpdate.sceneNumber < settings.StepOne) {
        throw new RangeError(updateMessages.SceneNumberInvalid);
      }
      const updatedWitnessIds = this.#validateStringArray(
        userTurnUpdate.witnessIds,
        updateMessages.WitnessIdsField,
      );
      if (!Array.isArray(userTurnUpdate.beatUpdates) || userTurnUpdate.beatUpdates.length === settings.ZeroValue) {
        throw new RangeError(updateMessages.BeatUpdatesEmpty);
      }
      const seenBeatIds = new Set();
      const validatedBeatUpdates = [];
      for (const beatUpdate of userTurnUpdate.beatUpdates) {
        this.#assertPlainObject(beatUpdate, updateMessages.BeatUpdateLabel, settings.BeatWitnessUpdateKeys);
        this.#validateNonEmptyString(beatUpdate.beatId, updateMessages.BeatIdField);
        if (seenBeatIds.has(beatUpdate.beatId)) {
          throw new RangeError(updateMessages.DuplicateBeatId);
        }
        seenBeatIds.add(beatUpdate.beatId);
        validatedBeatUpdates.push({
          beatId: beatUpdate.beatId,
          witnessIds: this.#validateStringArray(beatUpdate.witnessIds, updateMessages.BeatWitnessIdsField),
          sceneLine: this.#validateSceneLine(beatUpdate.sceneLine, updateMessages.BeatSceneLineField),
        });
      }
      validatedUserTurnUpdate = {
        sceneNumber: userTurnUpdate.sceneNumber,
        witnessIds: updatedWitnessIds,
        beatUpdates: validatedBeatUpdates,
      };
    }
    const normalizedNextSceneState = this.#normalizeSceneState(nextSceneState, null);
    const normalizedSceneStateBefore = sceneStateBefore === null
      ? null
      : this.#normalizeSceneState(sceneStateBefore, null);
    const validSpendIds = this.#validateStringArray(spendIds, 'spendIds');
    const validatedNextNpcs = nextEncounterNpcs === null
      ? null
      : this.#validateEncounterNpcRows(nextEncounterNpcs, 'nextEncounterNpcs');
    const validatedBeforeHooks = hooksBefore === null
      ? null
      : this.#validateHookRows(hooksBefore, settings.HookFieldNames.HooksBefore);
    const validatedNextHooks = nextHooks === null
      ? null
      : this.#validateHookRows(nextHooks, settings.HookFieldNames.NextHooks);
    const validatedAssistant = this.#validateAssistantTurn(
      {
        ...assistantTurn,
        flashbackId: assistantTurn.flashbackId !== undefined ? assistantTurn.flashbackId : flashbackId,
        flashbackMode: assistantTurn.flashbackMode !== undefined ? assistantTurn.flashbackMode : flashbackMode,
      },
      assistantBeats,
      null,
      normalizedNextSceneState.sceneNumber,
    );

    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare(
        'SELECT scene_state_json FROM campaigns WHERE id = ?',
      ).get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`Campaign not found: ${campaignId}`);
      }
      const latestRow = this.#db.prepare(
        'SELECT * FROM turns WHERE campaign_id = ? ORDER BY seq DESC LIMIT 1',
      ).get(campaignId);
      if (latestRow === undefined || latestRow.id !== userTurnId || latestRow.role !== TurnRole.User) {
        throw new Error('The latest turn is not the given user turn.');
      }

      const nextSceneJson = JSON.stringify(normalizedNextSceneState);
      if (validatedUserTurnUpdate !== null) {
        const existingBeatRows = this.#db.prepare(
          'SELECT id FROM beats WHERE turn_id = ?',
        ).all(userTurnId);
        const existingBeatIds = new Set(existingBeatRows.map((row) => row.id));
        if (
          validatedUserTurnUpdate.beatUpdates.length !== existingBeatIds.size ||
          validatedUserTurnUpdate.beatUpdates.some((beatUpdate) => !existingBeatIds.has(beatUpdate.beatId))
        ) {
          throw new RangeError(settings.UserTurnUpdateMessages.CoverageMismatch);
        }

        const priorWitnessSet = new Set(JSON.parse(latestRow.witness_ids_json));
        this.#db.prepare(
          'UPDATE turns SET scene_number = ?, witness_ids_json = ?, scene_state_after_json = ? WHERE id = ? AND campaign_id = ?',
        ).run(
          validatedUserTurnUpdate.sceneNumber,
          JSON.stringify(validatedUserTurnUpdate.witnessIds),
          nextSceneJson,
          userTurnId,
          campaignId,
        );
        const updateBeatStmt = this.#db.prepare(
          'UPDATE beats SET witness_ids_json = ?, scene_line = ? WHERE id = ? AND turn_id = ?',
        );
        for (const beatUpdate of validatedUserTurnUpdate.beatUpdates) {
          updateBeatStmt.run(
            JSON.stringify(beatUpdate.witnessIds),
            beatUpdate.sceneLine ? settings.One : null,
            beatUpdate.beatId,
            userTurnId,
          );
        }

        const newlyAddedWitnessIds = validatedUserTurnUpdate.witnessIds.filter(
          (witnessId) => !priorWitnessSet.has(witnessId),
        );
        if (newlyAddedWitnessIds.length > settings.ZeroValue) {
          this.#rewindBrainReadsInTx(campaignId, Number(latestRow.seq), newlyAddedWitnessIds);
        }
      }

      const assistantTurnId = randomUUID();
      this.#storeAssistantTurn({
        campaignId,
        turnId: assistantTurnId,
        seq: Number(latestRow.seq) + 1,
        validated: validatedAssistant,
        sceneBeforeJson: normalizedSceneStateBefore === null
          ? campaignRow.scene_state_json
          : JSON.stringify(normalizedSceneStateBefore),
        sceneAfterJson: nextSceneJson,
        encounterNpcsBeforeJson: null,
        hooksBeforeJson: validatedBeforeHooks === null ? null : JSON.stringify(validatedBeforeHooks),
        spendIds: validSpendIds,
        now: new Date().toISOString(),
      });

      if (validatedNextNpcs !== null) {
        this.#replaceEncounterNpcsInTx(campaignId, validatedNextNpcs);
      }
      if (validatedNextHooks !== null) {
        this.#replaceCampaignHooksInTx(campaignId, validatedNextHooks);
      }

      this.#bumpChangeSeq();
      const insertedRow = this.#db.prepare('SELECT * FROM turns WHERE id = ?').get(assistantTurnId);
      return this.#mapTurn(insertedRow, this.#loadBeatsForTurnIds([assistantTurnId]).get(assistantTurnId));
    });
  }

  /**
   * @param {{campaignId: string, assistantTurn: Record<string, unknown>, assistantBeats: Array<Record<string, unknown>>, nextSceneState: Record<string, unknown>, spendIds?: Array<string>, sceneStateBefore: Record<string, unknown>, encounterNpcsBefore?: Array<Record<string, unknown>> | null, nextEncounterNpcs?: Array<Record<string, unknown>> | null, hooksBefore?: Array<Record<string, unknown>> | null, nextHooks?: Array<Record<string, unknown>> | null, flashbackId?: string | null, flashbackMode?: string | null}} payload
   * @returns {{userTurn: null, assistantTurn: object}}
   * @throws {Error}
   */
  commitStandaloneAssistantTurn({
    campaignId,
    assistantTurn,
    assistantBeats,
    nextSceneState,
    spendIds = [],
    sceneStateBefore,
    encounterNpcsBefore = null,
    nextEncounterNpcs = null,
    hooksBefore = null,
    nextHooks = null,
    flashbackId = null,
    flashbackMode = null,
  }) {
    const validated = this.#validateStandaloneCommitPayload({
      campaignId,
      assistantTurn: CharacterCard.isPlainObject(assistantTurn)
        ? {
            ...assistantTurn,
            flashbackId: assistantTurn.flashbackId !== undefined ? assistantTurn.flashbackId : flashbackId,
            flashbackMode: assistantTurn.flashbackMode !== undefined ? assistantTurn.flashbackMode : flashbackMode,
          }
        : assistantTurn,
      assistantBeats,
      nextSceneState,
      spendIds,
      sceneStateBefore,
      encounterNpcsBefore,
      nextEncounterNpcs,
      hooksBefore,
      nextHooks,
    });

    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare(
        'SELECT scene_state_json FROM campaigns WHERE id = ?',
      ).get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`Campaign not found: ${campaignId}`);
      }

      const maxRow = this.#db.prepare(
        'SELECT COALESCE(MAX(seq), 0) AS max_seq FROM turns WHERE campaign_id = ?',
      ).get(campaignId);
      const nextSeq = Number(maxRow.max_seq) + 1;
      const assistantTurnId = randomUUID();
      const now = new Date().toISOString();
      const beforeNpcsJson = validated.validatedBeforeNpcs === null
        ? null
        : JSON.stringify(validated.validatedBeforeNpcs);
      const beforeHooksJson = validated.validatedBeforeHooks === null
        ? null
        : JSON.stringify(validated.validatedBeforeHooks);

      this.#storeAssistantTurn({
        campaignId,
        turnId: assistantTurnId,
        seq: nextSeq,
        validated: validated.validatedAssistant,
        sceneBeforeJson: JSON.stringify(validated.normalizedSceneStateBefore),
        sceneAfterJson: JSON.stringify(validated.normalizedNextSceneState),
        encounterNpcsBeforeJson: beforeNpcsJson,
        hooksBeforeJson: beforeHooksJson,
        spendIds: validated.validSpendIds,
        now,
      });

      if (validated.validatedNextNpcs !== null) {
        this.#replaceEncounterNpcsInTx(campaignId, validated.validatedNextNpcs);
      }
      if (validated.validatedNextHooks !== null) {
        this.#replaceCampaignHooksInTx(campaignId, validated.validatedNextHooks);
      }

      this.#bumpChangeSeq();
      const insertedRow = this.#db.prepare('SELECT * FROM turns WHERE id = ?').get(assistantTurnId);
      const beatsByTurnId = this.#loadBeatsForTurnIds([assistantTurnId]);
      return {
        userTurn: null,
        assistantTurn: this.#mapTurn(insertedRow, beatsByTurnId.get(assistantTurnId)),
      };
    });
  }

  /**
   * @param {{campaignId: string, previousAssistantTurnId: string, assistantTurn: Record<string, unknown>, assistantBeats: Array<Record<string, unknown>>, nextSceneState: Record<string, unknown>, spendIds?: Array<string>, sceneStateBefore: Record<string, unknown>, encounterNpcsBefore?: Array<Record<string, unknown>> | null, nextEncounterNpcs?: Array<Record<string, unknown>> | null, hooksBefore?: Array<Record<string, unknown>> | null, nextHooks?: Array<Record<string, unknown>> | null, flashbackId?: string | null, flashbackMode?: string | null}} payload
   * @returns {{userTurn: null, assistantTurn: object}}
   * @throws {Error}
   */
  replaceStandaloneAssistantTurn({
    campaignId,
    previousAssistantTurnId,
    assistantTurn,
    assistantBeats,
    nextSceneState,
    spendIds = [],
    sceneStateBefore,
    encounterNpcsBefore = null,
    nextEncounterNpcs = null,
    hooksBefore = null,
    nextHooks = null,
    flashbackId = null,
    flashbackMode = null,
  }) {
    this.#validateNonEmptyString(previousAssistantTurnId, 'previousAssistantTurnId');
    const validated = this.#validateStandaloneCommitPayload({
      campaignId,
      assistantTurn: CharacterCard.isPlainObject(assistantTurn)
        ? {
            ...assistantTurn,
            flashbackId: assistantTurn.flashbackId !== undefined ? assistantTurn.flashbackId : flashbackId,
            flashbackMode: assistantTurn.flashbackMode !== undefined ? assistantTurn.flashbackMode : flashbackMode,
          }
        : assistantTurn,
      assistantBeats,
      nextSceneState,
      spendIds,
      sceneStateBefore,
      encounterNpcsBefore,
      nextEncounterNpcs,
      hooksBefore,
      nextHooks,
    });

    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare(
        'SELECT scene_state_json FROM campaigns WHERE id = ?',
      ).get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`Campaign not found: ${campaignId}`);
      }

      const rows = this.#db.prepare(
        'SELECT * FROM turns WHERE campaign_id = ? ORDER BY seq DESC LIMIT 2',
      ).all(campaignId);
      if (
        rows.length === 0 ||
        rows[0].id !== previousAssistantTurnId ||
        !this.#isStandaloneAssistantTail(rows)
      ) {
        throw new Error('The latest turn is not the given standalone encounter assistant turn.');
      }

      const targetSeq = Number(rows[0].seq);
      const previousWorldStateBeforeJson = rows[0].world_state_before_json;
      const assistantTurnId = randomUUID();
      const now = new Date().toISOString();
      const beforeNpcsJson = validated.validatedBeforeNpcs === null
        ? null
        : JSON.stringify(validated.validatedBeforeNpcs);
      const beforeHooksJson = validated.validatedBeforeHooks === null
        ? null
        : JSON.stringify(validated.validatedBeforeHooks);

      if (previousWorldStateBeforeJson !== null) {
        this.#worldState.restoreSnapshot(campaignId, JSON.parse(previousWorldStateBeforeJson));
      }
      this.#undoMergedWalkOnsInTx(campaignId, rows[0]);
      this.#db.prepare('DELETE FROM turns WHERE id = ?').run(previousAssistantTurnId);

      this.#storeAssistantTurn({
        campaignId,
        turnId: assistantTurnId,
        seq: targetSeq,
        validated: validated.validatedAssistant,
        sceneBeforeJson: JSON.stringify(validated.normalizedSceneStateBefore),
        sceneAfterJson: JSON.stringify(validated.normalizedNextSceneState),
        encounterNpcsBeforeJson: beforeNpcsJson,
        hooksBeforeJson: beforeHooksJson,
        spendIds: validated.validSpendIds,
        now,
      });

      if (validated.validatedNextNpcs !== null) {
        this.#replaceEncounterNpcsInTx(campaignId, validated.validatedNextNpcs);
      }
      if (validated.validatedNextHooks !== null) {
        this.#replaceCampaignHooksInTx(campaignId, validated.validatedNextHooks);
      }
      this.#clampScribeBookPassScene(campaignId, validated.normalizedSceneStateBefore.sceneNumber, now);
      this.#clampCampaignWorldStateLastTurnSeq(campaignId, targetSeq - SqliteStore.Settings.One, now);

      this.#bumpChangeSeq();
      const insertedRow = this.#db.prepare('SELECT * FROM turns WHERE id = ?').get(assistantTurnId);
      const beatsByTurnId = this.#loadBeatsForTurnIds([assistantTurnId]);
      return {
        userTurn: null,
        assistantTurn: this.#mapTurn(insertedRow, beatsByTurnId.get(assistantTurnId)),
      };
    });
  }

  /**
   * @param {Array<Record<string, unknown>>} rows
   * @returns {boolean}
   * @throws {SyntaxError}
   */
  #isStandaloneAssistantTail(rows) {
    const settings = SqliteStore.Settings;
    if (rows.length === settings.Zero) {
      return false;
    }
    const latestRow = rows[settings.Zero];
    if (
      latestRow.role !== TurnRole.Assistant ||
      latestRow.scene_state_before_json === null
    ) {
      return false;
    }
    if (rows.length > settings.One && rows[settings.One].role === TurnRole.User) {
      return false;
    }
    if (latestRow.mode === TurnMode.Encounter) {
      return true;
    }
    if (latestRow.mode === TurnMode.Normal && typeof latestRow.director_plan_json === settings.StringType) {
      const parsedPlan = JSON.parse(latestRow.director_plan_json);
      return (
        parsedPlan !== null &&
        typeof parsedPlan === settings.ObjectType &&
        !Array.isArray(parsedPlan) &&
        parsedPlan.continueScene === true
      );
    }
    if (latestRow.mode === TurnMode.Narrator && typeof latestRow.director_plan_json === settings.StringType) {
      const parsedPlan = JSON.parse(latestRow.director_plan_json);
      return (
        CharacterCard.isPlainObject(parsedPlan) &&
        CharacterCard.isPlainObject(parsedPlan.flashbackExit) &&
        this.#isNonBlankString(parsedPlan.flashbackExit.flashbackId)
      );
    }
    return false;
  }

  /**
   * @param {{campaignId: string, assistantTurn: Record<string, unknown>, assistantBeats: Array<Record<string, unknown>>, nextSceneState: Record<string, unknown>, spendIds: Array<string>, sceneStateBefore: Record<string, unknown>, encounterNpcsBefore: Array<Record<string, unknown>> | null, nextEncounterNpcs: Array<Record<string, unknown>> | null, hooksBefore: Array<Record<string, unknown>> | null, nextHooks: Array<Record<string, unknown>> | null}} payload
   * @returns {{normalizedNextSceneState: object, normalizedSceneStateBefore: object, validSpendIds: Array<string>, validatedBeforeNpcs: Array<object> | null, validatedNextNpcs: Array<object> | null, validatedBeforeHooks: Array<object> | null, validatedNextHooks: Array<object> | null, validatedAssistant: object}}
   * @throws {TypeError | RangeError}
   */
  #validateStandaloneCommitPayload({
    campaignId,
    assistantTurn,
    assistantBeats,
    nextSceneState,
    spendIds,
    sceneStateBefore,
    encounterNpcsBefore,
    nextEncounterNpcs,
    hooksBefore,
    nextHooks,
  }) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    if (assistantTurn === null || typeof assistantTurn !== 'object' || Array.isArray(assistantTurn)) {
      throw new TypeError('assistantTurn must be an object.');
    }
    if (!Array.isArray(assistantBeats) || assistantBeats.length === 0) {
      throw new RangeError('assistantBeats must be a non-empty array.');
    }
    if (sceneStateBefore === null || typeof sceneStateBefore !== 'object' || Array.isArray(sceneStateBefore)) {
      throw new TypeError('sceneStateBefore must be an object.');
    }
    const normalizedSceneStateBefore = this.#normalizeSceneState(sceneStateBefore, null);
    const normalizedNextSceneState = this.#normalizeSceneState(nextSceneState, null);
    const validSpendIds = this.#validateStringArray(spendIds, 'spendIds');
    const validatedBeforeNpcs = encounterNpcsBefore === null
      ? null
      : this.#validateEncounterNpcRows(encounterNpcsBefore, 'encounterNpcsBefore');
    const validatedNextNpcs = nextEncounterNpcs === null
      ? null
      : this.#validateEncounterNpcRows(nextEncounterNpcs, 'nextEncounterNpcs');
    const validatedBeforeHooks = hooksBefore === null
      ? null
      : this.#validateHookRows(hooksBefore, settings.HookFieldNames.HooksBefore);
    const validatedNextHooks = nextHooks === null
      ? null
      : this.#validateHookRows(nextHooks, settings.HookFieldNames.NextHooks);
    const validatedAssistant = this.#validateAssistantTurn(
      assistantTurn,
      assistantBeats,
      TurnMode.Encounter,
      normalizedNextSceneState.sceneNumber,
    );
    const isStandaloneContinue =
      validatedAssistant.mode === TurnMode.Normal &&
      validatedAssistant.directorPlan !== null &&
      typeof validatedAssistant.directorPlan === settings.ObjectType &&
      !Array.isArray(validatedAssistant.directorPlan) &&
      validatedAssistant.directorPlan.continueScene === true;
    if (validatedAssistant.mode !== TurnMode.Encounter && !isStandaloneContinue) {
      throw new RangeError(settings.StandaloneEncounterModeError);
    }
    return {
      normalizedNextSceneState,
      normalizedSceneStateBefore,
      validSpendIds,
      validatedBeforeNpcs,
      validatedNextNpcs,
      validatedBeforeHooks,
      validatedNextHooks,
      validatedAssistant,
    };
  }

  /**
   * @param {Record<string, unknown>} assistantTurn
   * @param {Array<Record<string, unknown>>} assistantBeats
   * @param {string | null} defaultMode
   * @param {number} defaultSceneNumber
   * @returns {{mode: string, rawText: string, oocNudge: string | null, flashbackId: string | null, flashbackMode: string | null, sceneNumber: number, witnessIds: Array<string>, directorPlan: unknown, truncated: boolean, beats: Array<object>}}
   * @throws {TypeError | RangeError}
   */
  #validateAssistantTurn(assistantTurn, assistantBeats, defaultMode, defaultSceneNumber) {
    const settings = SqliteStore.Settings;
    const mode = assistantTurn.mode === undefined ? defaultMode : assistantTurn.mode;
    TurnMode.label(mode);
    if (typeof assistantTurn.rawText !== 'string') {
      throw new TypeError('assistantTurn.rawText must be a string.');
    }
    const oocNudge = assistantTurn.oocNudge === undefined ? null : assistantTurn.oocNudge;
    if (oocNudge !== null && typeof oocNudge !== 'string') {
      throw new TypeError('assistantTurn.oocNudge must be a string or null.');
    }
    const flashback = this.#normalizeTurnFlashback(
      assistantTurn.flashbackId,
      assistantTurn.flashbackMode,
      settings.FlashbackFields.AssistantTurnPrefix,
    );
    const sceneNumber = assistantTurn.sceneNumber === undefined ? defaultSceneNumber : assistantTurn.sceneNumber;
    if (!Number.isInteger(sceneNumber) || sceneNumber < 1) {
      throw new RangeError('assistantTurn.sceneNumber must be a positive integer.');
    }
    const witnessIds = assistantTurn.witnessIds === undefined
      ? []
      : this.#validateStringArray(assistantTurn.witnessIds, 'assistantTurn.witnessIds');
    const truncated = assistantTurn.truncated === undefined ? false : assistantTurn.truncated;
    if (typeof truncated !== 'boolean') {
      throw new TypeError('assistantTurn.truncated must be a boolean.');
    }
    return {
      mode,
      rawText: assistantTurn.rawText,
      oocNudge,
      flashbackId: flashback.flashbackId,
      flashbackMode: flashback.flashbackMode,
      sceneNumber,
      witnessIds,
      directorPlan: assistantTurn.directorPlan === undefined ? null : assistantTurn.directorPlan,
      truncated,
      beats: assistantBeats.map((beat) => {
        return {
          ...this.#validateTurnBeat(beat, 'assistant', witnessIds),
          mindPacket: beat.mindPacket === undefined ? null : beat.mindPacket,
        };
      }),
    };
  }

  /**
   * @param {unknown} directorPlan
   * @returns {ReadonlyArray<{handle: string, characterId: string, witnessBeatIds: Array<string>}>}
   * @throws {TypeError}
   */
  #validateMergedWalkOns(directorPlan) {
    const settings = SqliteStore.Settings;
    const messages = settings.MergedWalkOnMessages;
    if (directorPlan === null || directorPlan.mergedWalkOns === undefined) {
      return settings.NoMergedWalkOns;
    }
    if (!Array.isArray(directorPlan.mergedWalkOns)) {
      throw new TypeError(messages.NotArray);
    }
    for (const merge of directorPlan.mergedWalkOns) {
      if (!CharacterCard.isPlainObject(merge)) {
        throw new TypeError(messages.EntryNotObject);
      }
      for (const key of Reflect.ownKeys(merge)) {
        if (!settings.MergedWalkOnKeys.includes(key)) {
          throw new TypeError(`${messages.UnknownKeyPrefix}${String(key)}`);
        }
      }
      if (!this.#isNonBlankString(merge.handle) || !this.#isNonBlankString(merge.characterId)) {
        throw new TypeError(messages.NameInvalid);
      }
      if (
        !Array.isArray(merge.witnessBeatIds)
        || !merge.witnessBeatIds.every((beatId) => this.#isNonBlankString(beatId))
      ) {
        throw new TypeError(messages.BeatIdsInvalid);
      }
    }
    return Object.freeze([...directorPlan.mergedWalkOns]);
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {ReadonlyArray<string>} beatIds
   * @param {boolean} isWitness
   * @returns {Array<number>}
   * @throws {TypeError | RangeError | SyntaxError | Error}
   */
  #setBeatWitnessInTx(campaignId, characterId, beatIds, isWitness) {
    const settings = SqliteStore.Settings;
    const messages = settings.MergedWalkOnMessages;
    const characterRow = this.#db.prepare(settings.BeatSegment.SelectCharacterCampaignSql).get(characterId);
    const isForeignCharacter = characterRow !== undefined && characterRow.campaign_id !== campaignId;
    if (isForeignCharacter || (isWitness && characterRow === undefined)) {
      throw new RangeError(`${settings.BeatSegment.CharacterWrongCampaignPrefix}${characterId}`);
    }
    const selectBeat = this.#db.prepare(settings.SelectBeatWitnessSql);
    const updateBeat = this.#db.prepare(settings.UpdateBeatWitnessSql);
    const changedSeqs = new Set();
    for (const beatId of beatIds) {
      const beatRow = selectBeat.get(beatId);
      const isForeignBeat = beatRow !== undefined && beatRow.campaign_id !== campaignId;
      if (isForeignBeat || (isWitness && beatRow === undefined)) {
        throw new RangeError(`${messages.ForeignBeatPrefix}${beatId}`);
      }
      if (beatRow === undefined) {
        continue;
      }
      const witnessIds = JSON.parse(beatRow.witness_ids_json);
      if (witnessIds.includes(characterId) === isWitness) {
        continue;
      }
      const nextWitnessIds = isWitness
        ? [...witnessIds, characterId]
        : witnessIds.filter((witnessId) => witnessId !== characterId);
      updateBeat.run(JSON.stringify(nextWitnessIds), beatId);
      changedSeqs.add(Number(beatRow.seq));
    }
    const turnSeqs = [...changedSeqs];
    if (turnSeqs.length > settings.Zero) {
      this.reportChangedTurns(campaignId, {
        turns: turnSeqs.map((seq) => ({ seq, witnessIds: [characterId] })),
        removed: false,
      });
    }
    return turnSeqs;
  }

  /**
   * @param {string} campaignId
   * @param {number} turnSeq
   * @param {ReadonlyArray<string>} characterIds
   * @returns {void}
   * @throws {Error}
   */
  #rewindBrainReadsInTx(campaignId, turnSeq, characterIds) {
    const settings = SqliteStore.Settings;
    this.#db.prepare(settings.RewindBrainReadsSql).run(
      turnSeq - settings.StepOne,
      campaignId,
      turnSeq,
      JSON.stringify(characterIds),
    );
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} assistantRow
   * @returns {void}
   * @throws {TypeError | RangeError | SyntaxError | Error}
   */
  #undoMergedWalkOnsInTx(campaignId, assistantRow) {
    if (typeof assistantRow.director_plan_json !== SqliteStore.Settings.StringType) {
      return;
    }
    for (const merge of this.#validateMergedWalkOns(JSON.parse(assistantRow.director_plan_json))) {
      this.#setBeatWitnessInTx(campaignId, merge.characterId, merge.witnessBeatIds, false);
    }
  }

  /**
   * @param {{campaignId: string, turnId: string, seq: number, validated: object, sceneBeforeJson: string, sceneAfterJson: string, encounterNpcsBeforeJson: string | null, hooksBeforeJson?: string | null, spendIds: Array<string>, now: string}} input
   * @returns {void}
   * @throws {TypeError | RangeError | SyntaxError | Error}
   */
  #storeAssistantTurn({
    campaignId,
    turnId,
    seq,
    validated,
    sceneBeforeJson,
    sceneAfterJson,
    encounterNpcsBeforeJson,
    hooksBeforeJson = null,
    spendIds,
    now,
  }) {
    const mergedWalkOns = this.#validateMergedWalkOns(validated.directorPlan);
    this.#db.prepare(
      `INSERT INTO turns (
        id, campaign_id, seq, role, mode, raw_text, ooc_nudge, flashback_id, flashback_mode, scene_number,
        witness_ids_json, scene_state_before_json, scene_state_after_json,
        encounter_npcs_before_json, hooks_before_json, director_plan_json, truncated, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      turnId,
      campaignId,
      seq,
      TurnRole.Assistant,
      validated.mode,
      validated.rawText,
      validated.oocNudge,
      validated.flashbackId ?? null,
      validated.flashbackMode ?? null,
      validated.sceneNumber,
      JSON.stringify(validated.witnessIds),
      sceneBeforeJson,
      sceneAfterJson,
      encounterNpcsBeforeJson,
      hooksBeforeJson,
      validated.directorPlan === null ? null : JSON.stringify(validated.directorPlan),
      validated.truncated ? 1 : 0,
      now,
    );

    const checkCharCampaignStmt = this.#db.prepare('SELECT campaign_id FROM characters WHERE id = ?');
    const insertBeatStmt = this.#db.prepare(SqliteStore.Settings.InsertBeatSql);
    for (let beatIndex = 0; beatIndex < validated.beats.length; beatIndex += 1) {
      const beat = validated.beats[beatIndex];
      if (beat.characterId !== null) {
        const beatCharRow = checkCharCampaignStmt.get(beat.characterId);
        if (beatCharRow !== undefined && beatCharRow.campaign_id !== campaignId) {
          throw new RangeError(`Character does not belong to campaign: ${beat.characterId}`);
        }
      }
      insertBeatStmt.run(
        randomUUID(),
        turnId,
        beatIndex + 1,
        beat.speakerType,
        beat.characterId,
        beat.speakerName,
        beat.text,
        JSON.stringify(beat.witnessIds),
        beat.mindPacket === null ? null : JSON.stringify(beat.mindPacket),
        beat.sceneLine ? SqliteStore.Settings.One : null,
      );
    }

    for (const merge of mergedWalkOns) {
      const changedSeqs = this.#setBeatWitnessInTx(campaignId, merge.characterId, merge.witnessBeatIds, true);
      if (changedSeqs.length > SqliteStore.Settings.Zero) {
        this.#rewindBrainReadsInTx(campaignId, Math.min(...changedSeqs), [merge.characterId]);
      }
    }

    this.#db.prepare(
      'UPDATE campaigns SET scene_state_json = ?, updated_at = ? WHERE id = ?',
    ).run(sceneAfterJson, now, campaignId);

    if (spendIds.length > 0) {
      const linkSpendStmt = this.#db.prepare(
        `UPDATE spend_log
         SET turn_id = ?, campaign_id = COALESCE(campaign_id, ?)
         WHERE id = ? AND turn_id IS NULL AND (campaign_id = ? OR campaign_id IS NULL)`,
      );
      for (const spendId of spendIds) {
        const linkResult = linkSpendStmt.run(turnId, campaignId, spendId, campaignId);
        if (Number(linkResult.changes) !== 1) {
          throw new RangeError(`Unable to link spend entry: ${spendId}`);
        }
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {Array<Record<string, unknown>>} turns
   * @returns {Array<{id: string, seq: number, role: string}>}
   * @throws {Error}
   */
  importTurns(campaignId, turns) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    if (!Array.isArray(turns)) {
      throw new TypeError('turns must be an array.');
    }
    if (turns.length === 0) {
      return [];
    }

    const validatedTurns = turns.map((turn) => {
      if (turn === null || typeof turn !== 'object' || Array.isArray(turn)) {
        throw new TypeError('Each imported turn must be an object.');
      }
      TurnRole.label(turn.role);
      const mode = turn.mode === undefined ? TurnMode.Normal : turn.mode;
      TurnMode.label(mode);
      if (typeof turn.rawText !== 'string') {
        throw new TypeError('Imported turn rawText must be a string.');
      }
      if (!Number.isInteger(turn.sceneNumber) || turn.sceneNumber < 1) {
        throw new RangeError('Imported turn sceneNumber must be a positive integer.');
      }
      const witnessIds = turn.witnessIds === undefined
        ? []
        : this.#validateStringArray(turn.witnessIds, 'turn.witnessIds');
      const sceneStateBefore = turn.sceneStateBefore === undefined || turn.sceneStateBefore === null
        ? null
        : this.#normalizeSceneState(turn.sceneStateBefore, null);
      const sceneStateAfter = turn.sceneStateAfter === undefined || turn.sceneStateAfter === null
        ? null
        : this.#normalizeSceneState(turn.sceneStateAfter, null);
      const createdAt = this.#isNonBlankString(turn.createdAt)
        ? turn.createdAt.trim()
        : null;
      const flashback = this.#normalizeTurnFlashback(
        turn.flashbackId,
        turn.flashbackMode,
        SqliteStore.Settings.FlashbackFields.ImportTurnPrefix,
      );
      if (!Array.isArray(turn.beats) || turn.beats.length === 0) {
        throw new RangeError('Each imported turn must contain a non-empty beats array.');
      }
      const validatedBeats = turn.beats.map((beat) => {
        if (beat === null || typeof beat !== 'object' || Array.isArray(beat)) {
          throw new TypeError('Each imported beat must be an object.');
        }
        SpeakerType.label(beat.speakerType);
        if (beat.characterId !== undefined && beat.characterId !== null) {
          this.#validateNonEmptyString(beat.characterId, 'beat.characterId');
        }
        this.#validateNonEmptyString(beat.speakerName, 'beat.speakerName');
        if (typeof beat.text !== 'string') {
          throw new TypeError('Imported beat text must be a string.');
        }
        const beatWitnessIds = beat.witnessIds === undefined
          ? witnessIds
          : this.#validateStringArray(beat.witnessIds, 'beat.witnessIds');
        return {
          speakerType: beat.speakerType,
          characterId: beat.characterId === undefined ? null : beat.characterId,
          speakerName: beat.speakerName.trim(),
          text: beat.text,
          witnessIds: beatWitnessIds,
        };
      });
      return {
        role: turn.role,
        mode,
        rawText: turn.rawText,
        flashbackId: flashback.flashbackId,
        flashbackMode: flashback.flashbackMode,
        sceneNumber: turn.sceneNumber,
        witnessIds,
        sceneStateBefore,
        sceneStateAfter,
        createdAt,
        beats: validatedBeats,
      };
    });

    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare(
        'SELECT id FROM campaigns WHERE id = ?',
      ).get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`Campaign not found: ${campaignId}`);
      }

      const maxRow = this.#db.prepare(
        'SELECT COALESCE(MAX(seq), 0) AS max_seq FROM turns WHERE campaign_id = ?',
      ).get(campaignId);
      let nextSeq = Number(maxRow.max_seq) + 1;
      const fallbackNow = new Date().toISOString();

      const insertTurnStmt = this.#db.prepare(
        `INSERT INTO turns (
          id, campaign_id, seq, role, mode, raw_text, ooc_nudge, flashback_id, flashback_mode, scene_number,
          witness_ids_json, scene_state_before_json, scene_state_after_json,
          director_plan_json, truncated, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      const insertBeatStmt = this.#db.prepare(
        `INSERT INTO beats (
          id, turn_id, seq, speaker_type, character_id, speaker_name,
          text, witness_ids_json, mind_packet_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      const checkCharCampaignStmt = this.#db.prepare(
        'SELECT campaign_id FROM characters WHERE id = ?',
      );

      const results = [];
      for (const turn of validatedTurns) {
        const turnId = randomUUID();
        const turnSeq = nextSeq;
        nextSeq += 1;
        insertTurnStmt.run(
          turnId,
          campaignId,
          turnSeq,
          turn.role,
          turn.mode,
          turn.rawText,
          null,
          turn.flashbackId,
          turn.flashbackMode,
          turn.sceneNumber,
          JSON.stringify(turn.witnessIds),
          turn.sceneStateBefore === null ? null : JSON.stringify(turn.sceneStateBefore),
          turn.sceneStateAfter === null ? null : JSON.stringify(turn.sceneStateAfter),
          null,
          0,
          turn.createdAt ?? fallbackNow,
        );

        for (let beatIndex = 0; beatIndex < turn.beats.length; beatIndex += 1) {
          const beat = turn.beats[beatIndex];
          if (beat.characterId !== null) {
            const beatCharRow = checkCharCampaignStmt.get(beat.characterId);
            if (beatCharRow !== undefined && beatCharRow.campaign_id !== campaignId) {
              throw new RangeError(`Character does not belong to campaign: ${beat.characterId}`);
            }
          }
          insertBeatStmt.run(
            randomUUID(),
            turnId,
            beatIndex + 1,
            beat.speakerType,
            beat.characterId,
            beat.speakerName,
            beat.text,
            JSON.stringify(beat.witnessIds),
            null,
          );
        }

        results.push({ id: turnId, seq: turnSeq, role: turn.role });
      }

      this.#bumpChangeSeq();
      return results;
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} beatId
   * @param {string} newText
   * @returns {object | null}
   * @throws {Error}
   */
  updateBeatText(campaignId, beatId, newText) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(beatId, 'beatId');
    if (typeof newText !== 'string') {
      throw new TypeError('newText must be a string.');
    }
    return this.#runTransaction(() => {
      const beatRow = this.#db.prepare(
        `SELECT beats.id, beats.turn_id
         FROM beats
         JOIN turns ON turns.id = beats.turn_id
         WHERE beats.id = ? AND turns.campaign_id = ?`,
      ).get(beatId, campaignId);
      if (beatRow === undefined) {
        return null;
      }
      this.#db.prepare('UPDATE beats SET text = ? WHERE id = ?').run(newText, beatId);

      const orderedBeats = this.#db.prepare(
        'SELECT text FROM beats WHERE turn_id = ? ORDER BY seq ASC',
      ).all(beatRow.turn_id);
      const recomputedRawText = orderedBeats.map((entry) => entry.text).join('\n\n');
      this.#db.prepare(
        'UPDATE turns SET raw_text = ? WHERE id = ? AND campaign_id = ?',
      ).run(recomputedRawText, beatRow.turn_id, campaignId);

      this.#bumpChangeSeq();
      const updatedTurnRow = this.#db.prepare(
        'SELECT * FROM turns WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, beatRow.turn_id);
      const beatsByTurnId = this.#loadBeatsForTurnIds([beatRow.turn_id]);
      const sceneImagesByTurnId = this.#loadSceneImagesForTurnIds(campaignId, [beatRow.turn_id]);
      return this.#mapTurn(updatedTurnRow, beatsByTurnId.get(beatRow.turn_id), sceneImagesByTurnId.get(beatRow.turn_id));
    });
  }

  /**
   * @param {{campaignId: string, turnId: string, replaceStartIndex: number, replaceCount: number, replacementBeats: ReadonlyArray<{speakerType: string, characterId?: string | null, speakerName: string, text: string, witnessIds?: ReadonlyArray<string>, mindPacket?: object | null}>, rawText: string, truncated: boolean, spendIds?: ReadonlyArray<string>}} [options]
   * @returns {object}
   * @throws {TypeError | RangeError | ConflictError}
   */
  replaceAssistantBeatSegment(options = {}) {
    const settings = SqliteStore.Settings;
    const beatSegment = settings.BeatSegment;
    PlainObjectCheck.assert(options, beatSegment.OptionsLabel, beatSegment.AllowedKeys);
    const {
      campaignId,
      turnId,
      replaceStartIndex,
      replaceCount,
      replacementBeats,
      rawText,
      truncated,
      spendIds = settings.EmptyBeats,
    } = options;

    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(turnId, beatSegment.TurnIdField);
    if (typeof replaceStartIndex !== beatSegment.NumberType) {
      throw new TypeError(beatSegment.NonNegativeIntError);
    }
    if (!Number.isInteger(replaceStartIndex) || replaceStartIndex < settings.Zero) {
      throw new RangeError(beatSegment.NonNegativeIntError);
    }
    if (typeof replaceCount !== beatSegment.NumberType) {
      throw new TypeError(beatSegment.PositiveIntError);
    }
    if (!Number.isInteger(replaceCount) || replaceCount < settings.One) {
      throw new RangeError(beatSegment.PositiveIntError);
    }
    if (!Array.isArray(replacementBeats)) {
      throw new TypeError(beatSegment.BeatsArrayError);
    }
    if (replacementBeats.length === settings.Zero) {
      throw new RangeError(beatSegment.BeatsArrayError);
    }
    if (typeof rawText !== settings.StringType) {
      throw new TypeError(beatSegment.RawTextTypeError);
    }
    if (typeof truncated !== settings.BooleanType) {
      throw new TypeError(beatSegment.TruncatedTypeError);
    }
    const validSpendIds = this.#validateStringArray(spendIds, settings.FlashbackFields.SpendIds);

    return this.#runTransaction(() => {
      const latestRegenerable = this.getLatestRegenerableTurn(campaignId);
      if (
        latestRegenerable === null ||
        latestRegenerable.assistantTurn === null ||
        latestRegenerable.assistantTurn.id !== turnId
      ) {
        throw new ConflictError(beatSegment.StaleTurnError);
      }

      const existingRows = this.#db.prepare(beatSegment.SelectBeatsSql).all(turnId);
      if (replaceStartIndex + replaceCount > existingRows.length) {
        throw new RangeError(beatSegment.RangeOutOfBoundsError);
      }

      const checkCharCampaignStmt = this.#db.prepare(beatSegment.SelectCharacterCampaignSql);
      const defaultWitnessIds = latestRegenerable.assistantTurn.witnessIds;
      const normalizedReplacements = replacementBeats.map((rawBeat) => {
        const validatedBeat = this.#validateTurnBeat(
          rawBeat,
          beatSegment.ReplacementOwner,
          defaultWitnessIds,
        );
        const mindPacket = rawBeat.mindPacket === undefined ? null : rawBeat.mindPacket;
        if (mindPacket !== null) {
          PlainObjectCheck.assert(mindPacket, beatSegment.MindPacketLabel);
        }
        if (validatedBeat.characterId !== null) {
          const charRow = checkCharCampaignStmt.get(validatedBeat.characterId);
          if (charRow !== undefined && charRow.campaign_id !== campaignId) {
            throw new RangeError(`${beatSegment.CharacterWrongCampaignPrefix}${validatedBeat.characterId}`);
          }
        }
        return {
          ...validatedBeat,
          mindPacketJson: mindPacket === null ? null : JSON.stringify(mindPacket),
        };
      });

      if (replaceCount === settings.One && normalizedReplacements.length === settings.One) {
        const existingRow = existingRows[replaceStartIndex];
        const nextBeat = normalizedReplacements[settings.Zero];
        this.#db.prepare(beatSegment.UpdateBeatInPlaceSql).run(
          nextBeat.speakerType,
          nextBeat.characterId,
          nextBeat.speakerName,
          nextBeat.text,
          nextBeat.mindPacketJson,
          existingRow.id,
          turnId,
        );
      } else {
        const replacedRows = existingRows.slice(replaceStartIndex, replaceStartIndex + replaceCount);
        const originalNarratorRow = replacedRows.find((row) => row.speaker_type === SpeakerType.Narrator);
        let reusableNarratorId = originalNarratorRow !== undefined ? originalNarratorRow.id : null;
        const finalCount = existingRows.length - replaceCount + normalizedReplacements.length;
        const remainingEntries = [];
        for (let prefixIndex = settings.Zero; prefixIndex < replaceStartIndex; prefixIndex += settings.One) {
          const prefixRow = existingRows[prefixIndex];
          remainingEntries.push({
            id: prefixRow.id,
            prevSeq: Number(prefixRow.seq),
            finalSeq: prefixIndex + settings.One,
          });
        }
        for (
          let suffixIndex = replaceStartIndex + replaceCount;
          suffixIndex < existingRows.length;
          suffixIndex += settings.One
        ) {
          const suffixRow = existingRows[suffixIndex];
          remainingEntries.push({
            id: suffixRow.id,
            prevSeq: Number(suffixRow.seq),
            finalSeq: suffixIndex - replaceCount + normalizedReplacements.length + settings.One,
          });
        }

        const deleteStmt = this.#db.prepare(beatSegment.DeleteBeatByIdSql);
        for (const replacedRow of replacedRows) {
          deleteStmt.run(turnId, replacedRow.id);
        }

        if (remainingEntries.length > settings.Zero) {
          const maxRemainingSeq = remainingEntries.reduce(
            (maxSeq, entry) => Math.max(maxSeq, entry.prevSeq),
            settings.Zero,
          );
          const tempOffset = Math.max(maxRemainingSeq, finalCount) + settings.One;
          const updateSeqStmt = this.#db.prepare(beatSegment.UpdateBeatSeqSql);
          for (const entry of remainingEntries) {
            updateSeqStmt.run(tempOffset + entry.finalSeq, turnId, entry.id);
          }
          for (const entry of remainingEntries) {
            updateSeqStmt.run(entry.finalSeq, turnId, entry.id);
          }
        }

        const insertBeatStmt = this.#db.prepare(settings.InsertBeatSql);
        for (let insertOffset = settings.Zero; insertOffset < normalizedReplacements.length; insertOffset += settings.One) {
          const nextBeat = normalizedReplacements[insertOffset];
          let beatId;
          if (reusableNarratorId !== null && nextBeat.speakerType === SpeakerType.Narrator) {
            beatId = reusableNarratorId;
            reusableNarratorId = null;
          } else {
            beatId = randomUUID();
          }
          insertBeatStmt.run(
            beatId,
            turnId,
            replaceStartIndex + insertOffset + settings.One,
            nextBeat.speakerType,
            nextBeat.characterId,
            nextBeat.speakerName,
            nextBeat.text,
            JSON.stringify(nextBeat.witnessIds),
            nextBeat.mindPacketJson,
            nextBeat.sceneLine ? settings.One : null,
          );
        }
      }

      this.#db.prepare(beatSegment.UpdateTurnSql).run(
        rawText,
        truncated ? settings.One : settings.Zero,
        turnId,
        campaignId,
      );
      const worldStateRow = this.#db.prepare(beatSegment.SelectTurnWorldStateBeforeSql).get(campaignId, turnId);
      if (worldStateRow !== undefined && worldStateRow.world_state_before_json !== null) {
        this.#worldState.restoreSnapshot(campaignId, JSON.parse(worldStateRow.world_state_before_json));
        this.#db.prepare(beatSegment.ClearTurnWorldStateBeforeSql).run(turnId, campaignId);
      }
      this.#clampCampaignWorldStateLastTurnSeq(
        campaignId,
        latestRegenerable.assistantTurn.seq - settings.One,
        new Date().toISOString(),
      );
      this.#db.prepare(beatSegment.DeleteFindingsSql).run(campaignId, turnId);

      if (validSpendIds.length > settings.Zero) {
        const linkSpendStmt = this.#db.prepare(beatSegment.LinkSpendSql);
        for (const spendId of validSpendIds) {
          const linkResult = linkSpendStmt.run(turnId, campaignId, spendId, campaignId);
          if (Number(linkResult.changes) !== settings.One) {
            throw new RangeError(`${beatSegment.UnableToLinkSpendPrefix}${spendId}`);
          }
        }
      }

      this.#bumpChangeSeq();
      return this.getTurn(campaignId, turnId);
    });
  }

  /**
   * @param {string} campaignId
   * @returns {{deletedTurnId: string, deletedSeq: number, restoredSceneState: object, restoredEncounterNpcs: Array<object> | null, restoredHooks: Array<object> | null, deletedFlashbackExitId: string | null} | null}
   * @throws {Error}
   */
  deleteLastAssistantTurn(campaignId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, 'campaignId');
    return this.#runTransaction(() => {
      const rows = this.#db.prepare(
        'SELECT * FROM turns WHERE campaign_id = ? ORDER BY seq DESC LIMIT 2',
      ).all(campaignId);
      if (rows.length === 0) {
        return null;
      }
      const latestRow = rows[0];
      if (latestRow.role !== TurnRole.Assistant) {
        throw new Error('Latest turn is not an assistant turn.');
      }
      const previousRow = rows[1];
      const restoreStateJson = latestRow.scene_state_before_json !== null
        ? latestRow.scene_state_before_json
        : previousRow !== undefined
          ? previousRow.scene_state_before_json
          : null;
      if (restoreStateJson === null) {
        throw new Error('Cannot restore scene state: scene_state_before_json is missing.');
      }
      const restoreNpcsJson = latestRow.encounter_npcs_before_json !== null
        ? latestRow.encounter_npcs_before_json
        : previousRow !== undefined
          ? previousRow.encounter_npcs_before_json
          : null;
      const restoreHooksJson = latestRow.hooks_before_json !== null
        ? latestRow.hooks_before_json
        : previousRow !== undefined
          ? previousRow.hooks_before_json
          : null;

      const now = new Date().toISOString();
      const restoredSceneState = this.#parseSceneState(restoreStateJson);
      let restoredEncounterNpcs = null;
      if (restoreNpcsJson !== null) {
        const parsedNpcs = JSON.parse(restoreNpcsJson);
        const validatedNpcs = this.#validateEncounterNpcRows(parsedNpcs, 'encounterNpcsBefore');
        this.#replaceEncounterNpcsInTx(campaignId, validatedNpcs);
        restoredEncounterNpcs = this.listAllEncounterNpcs(campaignId);
      }
      let restoredHooks = null;
      if (restoreHooksJson !== null) {
        const parsedHooks = JSON.parse(restoreHooksJson);
        const validatedHooks = this.#validateHookRows(parsedHooks, settings.HookFieldNames.HooksBefore);
        this.#replaceCampaignHooksInTx(campaignId, validatedHooks);
        restoredHooks = this.listCampaignHooks(campaignId);
      }
      if (latestRow.world_state_before_json !== null) {
        this.#worldState.restoreSnapshot(campaignId, JSON.parse(latestRow.world_state_before_json));
      }
      const deletedFlashbackExitId = this.#cleanupFlashbackExitOnDelete(campaignId, latestRow);
      this.#undoMergedWalkOnsInTx(campaignId, latestRow);
      this.#db.prepare('DELETE FROM turns WHERE id = ?').run(latestRow.id);
      this.#db.prepare(
        `UPDATE scribe_books
         SET last_turn_seq = MIN(
           last_turn_seq,
           COALESCE((SELECT MAX(seq) FROM turns WHERE campaign_id = ?), 0)
         ),
         updated_at = ?
         WHERE campaign_id = ?`,
      ).run(campaignId, now, campaignId);
      this.#clampScribeBookPassScene(campaignId, restoredSceneState.sceneNumber, now);
      this.#clampCampaignWorldStateLastTurnSeq(campaignId, this.getMaxTurnSeq(campaignId), now);
      this.#db.prepare(
        'UPDATE campaigns SET scene_state_json = ?, updated_at = ? WHERE id = ?',
      ).run(JSON.stringify(restoredSceneState), now, campaignId);
      this.#bumpChangeSeq();
      return {
        deletedTurnId: latestRow.id,
        deletedSeq: Number(latestRow.seq),
        restoredSceneState,
        restoredEncounterNpcs,
        restoredHooks,
        deletedFlashbackExitId,
      };
    });
  }

  /**
   * @param {string} campaignId
   * @returns {{deletedUserTurnId: string | null, deletedAssistantTurnId: string, deletedSeqs: Array<number>, restoredSceneState: object, restoredEncounterNpcs: Array<object> | null, restoredHooks: Array<object> | null, deletedFlashbackExitId: string | null} | null}
   * @throws {Error}
   */
  deleteLastTurnPair(campaignId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, 'campaignId');
    return this.#runTransaction(() => {
      const rows = this.#db.prepare(
        'SELECT * FROM turns WHERE campaign_id = ? ORDER BY seq DESC LIMIT 2',
      ).all(campaignId);
      if (rows.length === 0) {
        return null;
      }
      const isStandalone = this.#isStandaloneAssistantTail(rows);
      if (!isStandalone && (rows.length < 2 || rows[0].role !== TurnRole.Assistant || rows[1].role !== TurnRole.User)) {
        throw new Error('Latest turns do not form a complete user and assistant pair.');
      }
      const assistantRow = rows[0];
      const userRow = isStandalone ? null : rows[1];
      const restoreStateJson = userRow !== null && userRow.scene_state_before_json !== null
        ? userRow.scene_state_before_json
        : assistantRow.scene_state_before_json;
      if (restoreStateJson === null) {
        throw new Error('Cannot restore scene state: scene_state_before_json is missing.');
      }
      const restoreNpcsJson = userRow !== null && userRow.encounter_npcs_before_json !== null
        ? userRow.encounter_npcs_before_json
        : assistantRow.encounter_npcs_before_json;
      const restoreHooksJson = userRow !== null && userRow.hooks_before_json !== null
        ? userRow.hooks_before_json
        : assistantRow.hooks_before_json;
      const restoreWorldStateJson = userRow !== null && userRow.world_state_before_json !== null
        ? userRow.world_state_before_json
        : assistantRow.world_state_before_json;

      const now = new Date().toISOString();
      const restoredSceneState = this.#parseSceneState(restoreStateJson);
      let restoredEncounterNpcs = null;
      if (restoreNpcsJson !== null) {
        const parsedNpcs = JSON.parse(restoreNpcsJson);
        const validatedNpcs = this.#validateEncounterNpcRows(parsedNpcs, settings.EncounterNpcFieldNames.EncounterNpcsBefore);
        this.#replaceEncounterNpcsInTx(campaignId, validatedNpcs);
        restoredEncounterNpcs = this.listAllEncounterNpcs(campaignId);
      }
      let restoredHooks = null;
      if (restoreHooksJson !== null) {
        const parsedHooks = JSON.parse(restoreHooksJson);
        const validatedHooks = this.#validateHookRows(parsedHooks, settings.HookFieldNames.HooksBefore);
        this.#replaceCampaignHooksInTx(campaignId, validatedHooks);
        restoredHooks = this.listCampaignHooks(campaignId);
      }
      if (restoreWorldStateJson !== null) {
        this.#worldState.restoreSnapshot(campaignId, JSON.parse(restoreWorldStateJson));
      }
      const deletedFlashbackExitId = this.#cleanupFlashbackExitOnDelete(campaignId, assistantRow);
      this.#undoMergedWalkOnsInTx(campaignId, assistantRow);
      if (userRow === null) {
        this.#db.prepare('DELETE FROM turns WHERE id = ?').run(assistantRow.id);
      } else {
        this.#db.prepare('DELETE FROM turns WHERE id IN (?, ?)').run(assistantRow.id, userRow.id);
      }
      this.#db.prepare(
        `UPDATE scribe_books
         SET last_turn_seq = MIN(
           last_turn_seq,
           COALESCE((SELECT MAX(seq) FROM turns WHERE campaign_id = ?), 0)
         ),
         updated_at = ?
         WHERE campaign_id = ?`,
      ).run(campaignId, now, campaignId);
      this.#clampScribeBookPassScene(campaignId, restoredSceneState.sceneNumber, now);
      this.#clampCampaignWorldStateLastTurnSeq(campaignId, this.getMaxTurnSeq(campaignId), now);
      this.#db.prepare(
        'UPDATE campaigns SET scene_state_json = ?, updated_at = ? WHERE id = ?',
      ).run(JSON.stringify(restoredSceneState), now, campaignId);
      this.#bumpChangeSeq();
      return {
        deletedUserTurnId: userRow === null ? null : userRow.id,
        deletedAssistantTurnId: assistantRow.id,
        deletedSeqs: userRow === null
          ? [Number(assistantRow.seq)]
          : [Number(userRow.seq), Number(assistantRow.seq)],
        restoredSceneState,
        restoredEncounterNpcs,
        restoredHooks,
        deletedFlashbackExitId,
      };
    });
  }

  /**
   * @param {string} campaignId
   * @returns {{removedTurnCount: number, keptOpening: boolean, rewrittenRelationshipCharacters: string[]} | null}
   * @throws {TypeError | RangeError | SyntaxError | ConflictError | Error}
   */
  resetCampaignToTurnOne(campaignId) {
    const settings = SqliteStore.Settings;
    const sql = settings.ResetSql;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare(sql.SelectCampaign).get(campaignId);
      if (campaignRow === undefined) {
        return null;
      }
      const currentFlashback = this.#parseSceneState(campaignRow.scene_state_json).flashback;
      const firstRow = this.#db.prepare(sql.SelectFirstTurn).get(campaignId);
      const keptSeq = firstRow !== undefined && firstRow.role === TurnRole.Assistant
        ? Number(firstRow.seq)
        : settings.Zero;
      const keptOpening = keptSeq > settings.Zero;
      const removedRows = this.#db.prepare(sql.SelectRemovedTurns).all(campaignId, keptSeq);

      let restoredScene = null;
      let sourceFlashback = null;
      if (removedRows.length > settings.Zero) {
        const sourceJson = removedRows[settings.Zero].scene_state_before_json
          ?? (keptOpening ? firstRow.scene_state_after_json : null);
        if (sourceJson === null) {
          throw new ConflictError(settings.ResetMessages.NoSceneState);
        }
        const sourceScene = this.#parseSceneState(sourceJson);
        sourceFlashback = sourceScene.flashback;
        restoredScene = sourceFlashback === null
          ? sourceScene
          : this.#buildPresentSceneFromFlashback(sourceFlashback);
      } else if (currentFlashback !== null) {
        restoredScene = this.#buildPresentSceneFromFlashback(currentFlashback);
      }

      const now = new Date().toISOString();
      const walkOnRow = removedRows.find((row) => row.encounter_npcs_before_json !== null);
      let setAsideFlashback = sourceFlashback;
      let snapshotRows = null;
      if (sourceFlashback === null) {
        if (walkOnRow === undefined) {
          setAsideFlashback = currentFlashback;
        } else {
          setAsideFlashback = walkOnRow === removedRows[settings.Zero] || walkOnRow.scene_state_before_json === null
            ? null
            : this.#parseSceneState(walkOnRow.scene_state_before_json).flashback;
          snapshotRows = setAsideFlashback === null ? JSON.parse(walkOnRow.encounter_npcs_before_json) : null;
        }
      }
      const npcRows = setAsideFlashback === null ? snapshotRows : setAsideFlashback.suspendedEncounterNpcs;
      if (npcRows !== null) {
        const npcField = setAsideFlashback === null
          ? settings.EncounterNpcFieldNames.EncounterNpcsBefore
          : settings.FlashbackFields.SuspendedEncounterNpcs;
        this.#replaceEncounterNpcsInTx(campaignId, this.#validateEncounterNpcRows(npcRows, npcField));
      }

      this.#db.prepare(sql.ResetHooks).run(HookStatus.Unused, now, campaignId);

      const removedReplies = removedRows.filter((row) => row.role === TurnRole.Assistant);
      for (const reply of removedReplies) {
        this.#undoMergedWalkOnsInTx(campaignId, reply);
      }

      const playedRow = removedRows.find((row) => row.hooks_before_json !== null);
      if (playedRow !== undefined) {
        this.#worldState.removePlayMadeRows(campaignId, keptSeq, playedRow.created_at);
      }
      this.#worldState.clearTurnSnapshots(campaignId);
      const rewrittenRelationshipCharacters = this.#db.prepare(sql.SelectRewrittenRelationshipCharacters)
        .all(campaignId, campaignId)
        .map((row) => row.characterName);

      for (const reply of removedReplies) {
        this.#cleanupFlashbackExitOnDelete(campaignId, reply);
      }
      this.#db.prepare(sql.DeleteRemovedTurns).run(campaignId, keptSeq);

      const fieldProposalRows = this.#db.prepare(sql.SelectAcceptedFieldProposals)
        .all(campaignId, ProposalState.Accepted, ProposalAction.Field);
      for (const proposalRow of fieldProposalRows) {
        const character = this.getCharacter(campaignId, proposalRow.character_id);
        if (character.card[proposalRow.field] === proposalRow.text) {
          const card = CharacterCard.fromObject({
            ...character.card.toObject(),
            [proposalRow.field]: settings.EmptyText,
          });
          this.#writeCharacterCard(campaignId, proposalRow.character_id, card, now);
        }
      }

      const entryRows = this.#db.prepare(sql.SelectEntries).all(campaignId);
      const successorsById = new Map();
      for (const entryRow of entryRows) {
        if (entryRow.replaces_entry_id !== null) {
          const successors = successorsById.get(entryRow.replaces_entry_id) ?? [];
          successors.push(entryRow);
          successorsById.set(entryRow.replaces_entry_id, successors);
        }
      }
      const stopTimes = new Map(this.#db.prepare(sql.SelectEntryStopTimes)
        .all(campaignId, ProposalState.Accepted, ProposalAction.Retire, ProposalAction.Replace)
        .map((row) => [row.entry_id, row.stopped_at]));
      const candidates = entryRows.toSorted((left, right) => (stopTimes.get(right.id) ?? right.updated_at)
        .localeCompare(stopTimes.get(left.id) ?? left.updated_at));
      const restoreEntry = this.#db.prepare(sql.RestoreEntry);
      for (const candidate of candidates) {
        if (candidate.author !== EntryAuthor.Operator) {
          continue;
        }
        const retiredByRound = candidate.state === EntryState.Retired
          && candidate.retired_by_round_character_id !== null;
        let replacedByRounds = candidate.state === EntryState.Replaced && successorsById.has(candidate.id);
        if (replacedByRounds) {
          const reached = [...successorsById.get(candidate.id)];
          for (const successor of reached) {
            const retiredByHand = successor.state === EntryState.Retired
              && successor.retired_by_round_character_id === null;
            if (successor.author !== EntryAuthor.Round || retiredByHand) {
              replacedByRounds = false;
              break;
            }
            reached.push(...(successorsById.get(successor.id) ?? []));
          }
        }
        if (!retiredByRound && !replacedByRounds) {
          continue;
        }
        const slotTaken = CardEntryRules.Settings.SingleSlotKinds.includes(candidate.kind)
          && entryRows.some((entryRow) => entryRow.character_id === candidate.character_id
            && entryRow.kind === candidate.kind
            && entryRow.author === EntryAuthor.Operator
            && entryRow.state === EntryState.Current);
        if (!slotTaken) {
          restoreEntry.run(EntryState.Current, now, campaignId, candidate.id);
          candidate.state = EntryState.Current;
        }
      }
      this.#db.prepare(sql.DeleteRoundEntries).run(campaignId, EntryAuthor.Round);
      this.#db.prepare(sql.ClearEntryReview).run(campaignId);

      this.#db.prepare(sql.DeleteProposals).run(campaignId);
      this.#db.prepare(sql.DeleteReads).run(campaignId);
      this.#db.prepare(sql.DeleteSummaries).run(campaignId);
      this.#db.prepare(sql.DeleteRounds).run(campaignId);
      this.#db.prepare(sql.DeleteFindings).run(campaignId);

      if (removedRows.length > settings.Zero) {
        this.#clampCampaignWorldStateLastTurnSeq(campaignId, settings.Zero, now);
      }
      this.#db.prepare(sql.UpdateCampaign).run(
        restoredScene === null ? null : JSON.stringify(restoredScene),
        now,
        campaignId,
      );
      this.#bumpChangeSeq();
      return { removedTurnCount: removedRows.length, keptOpening, rewrittenRelationshipCharacters };
    });
  }

  /**
   * @param {{campaignId: string, flashbackId?: string, mode: string, povCharacterId?: string | null, povName: string, eraLabel?: string, location: string, castIds?: Array<string>, listenerIds?: Array<string>, initialNpcs?: Array<Record<string, unknown>>}} options
   * @returns {{campaign: object, encounterNpcs: Array<object>}}
   * @throws {TypeError | RangeError | ConflictError | Error}
   */
  startFlashback(options) {
    const settings = SqliteStore.Settings;
    const fields = settings.FlashbackFields;
    const messages = settings.FlashbackMessages;
    if (!CharacterCard.isPlainObject(options)) {
      throw new TypeError(messages.OptionsType);
    }
    const {
      campaignId,
      flashbackId = randomUUID(),
      mode,
      povCharacterId = null,
      povName,
      eraLabel = settings.EmptyText,
      location,
      castIds = [],
      listenerIds = [],
      initialNpcs = [],
    } = options;

    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(flashbackId, fields.FlashbackId);
    const resolvedFlashbackId = flashbackId.trim();
    if (typeof mode !== settings.StringType) {
      throw new TypeError(messages.InvalidModeType);
    }
    FlashbackMode.label(mode);

    let normalizedPovCharacterId = null;
    if (povCharacterId !== null) {
      this.#validateNonEmptyString(povCharacterId, fields.PovCharacterId);
      normalizedPovCharacterId = povCharacterId.trim();
    }
    const normalizedPovName = this.#validateGlossaryText(
      povName,
      fields.PovName,
      settings.FlashbackMaxNameLength,
    );
    const normalizedEraLabel = this.#validateNpcText(
      eraLabel,
      fields.EraLabel,
      settings.FlashbackMaxEraLength,
    );
    const normalizedLocation = this.#validateGlossaryText(
      location,
      fields.Location,
      settings.FlashbackMaxLocationLength,
    );
    const normalizedCastIds = this.#validateFlashbackIdList(castIds, fields.CastIds);
    const normalizedListenerIds = this.#validateFlashbackIdList(listenerIds, fields.ListenerIds);

    if (!Array.isArray(initialNpcs)) {
      throw new TypeError(messages.InvalidInitialNpcs);
    }
    const normalizedNpcDrafts = [];
    for (const rawNpc of initialNpcs) {
      this.#assertPlainObject(rawNpc, fields.InitialNpcEntry, settings.NpcCreateKeys);
      normalizedNpcDrafts.push(this.#normalizeNpcCreateDto(rawNpc));
    }

    return this.#runTransaction(() => {
      const existing = this.getCampaign(campaignId);
      if (existing === null) {
        throw new Error(`${messages.CampaignNotFoundPrefix}${campaignId}`);
      }
      if (existing.sceneState.flashback !== null) {
        throw new ConflictError(messages.AlreadyInFlashback);
      }
      if (existing.campaignType === CampaignType.Ensemble && normalizedPovCharacterId === null) {
        throw new RangeError(messages.PovRequiredForEnsemble);
      }

      const idsToVerify = [];
      const seenVerifyIds = new Set();
      for (const candidateId of [
        ...(normalizedPovCharacterId !== null ? [normalizedPovCharacterId] : []),
        ...normalizedCastIds,
        ...normalizedListenerIds,
      ]) {
        if (!seenVerifyIds.has(candidateId)) {
          seenVerifyIds.add(candidateId);
          idsToVerify.push(candidateId);
        }
      }
      if (idsToVerify.length > settings.ZeroValue) {
        const activeRows = this.#db
          .prepare(settings.SelectActiveCharactersInCampaignSql)
          .all(campaignId, JSON.stringify(idsToVerify));
        const activeIds = new Set(activeRows.map((characterRow) => characterRow.id));
        for (const candidateId of idsToVerify) {
          if (!activeIds.has(candidateId)) {
            throw new RangeError(`${messages.InvalidCharacterPrefix}${candidateId}`);
          }
        }
      }

      const maxTurnRow = this.#db.prepare(settings.SelectMaxTurnSeqSql).get(campaignId);
      const maxSeq = Number(maxTurnRow.max_seq);
      const flashbackSceneNumber = this.getMaxSceneNumber(campaignId) + settings.StepOne;
      const suspendedScene = this.#normalizeSceneState(
        { ...existing.sceneState, flashback: null },
        null,
        false,
      );
      const suspendedEncounterNpcs = this.listAllEncounterNpcs(campaignId);
      const now = new Date().toISOString();

      const nextSceneState = this.#normalizeSceneState(
        {
          sceneNumber: flashbackSceneNumber,
          day: existing.sceneState.day,
          timeLabel: existing.sceneState.timeLabel,
          slotMinutes: existing.sceneState.slotMinutes,
          dayOfWeek: existing.sceneState.dayOfWeek,
          location: normalizedLocation,
          sceneType: SceneType.Private,
          busyLevel: null,
          setting: null,
          facts: [],
          presentIds: normalizedCastIds,
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
          style: SceneStyle.None,
          pinnedStyle: null,
          flashback: {
            id: resolvedFlashbackId,
            mode,
            povCharacterId: normalizedPovCharacterId,
            povName: normalizedPovName,
            eraLabel: normalizedEraLabel,
            startedAfterSeq: maxSeq,
            listenerIds: normalizedListenerIds,
            suspendedScene,
            suspendedEncounterNpcs,
          },
        },
        null,
      );

      this.#db
        .prepare(settings.UpdateCampaignSceneStateSql)
        .run(JSON.stringify(nextSceneState), now, campaignId);

      const takenHandles = new Set();
      const flashbackNpcRows = normalizedNpcDrafts.map((npcDraft) => {
        const handle = this.#allocateNpcHandle(npcDraft.baseHandle, takenHandles);
        return {
          id: randomUUID(),
          handle,
          name: npcDraft.name,
          species: npcDraft.species,
          gender: npcDraft.gender,
          age: npcDraft.age,
          appearance: npcDraft.appearance,
          role: npcDraft.role,
          demeanor: npcDraft.demeanor,
          status: npcDraft.status,
          manner: npcDraft.manner,
          wants: npcDraft.wants,
          limit: npcDraft.limit,
          knowledgeDomains: npcDraft.knowledgeDomains,
          presence: EncounterNpcPresence.Active,
          active: true,
          introducedScene: flashbackSceneNumber,
          introducedTurnSeq: maxSeq,
          leftTurnSeq: null,
          mergedIntoCharacterId: null,
          createdAt: now,
          updatedAt: now,
        };
      });
      this.#replaceEncounterNpcsInTx(campaignId, flashbackNpcRows);
      this.#bumpChangeSeq();

      return {
        campaign: this.getCampaign(campaignId),
        encounterNpcs: this.listAllEncounterNpcs(campaignId),
      };
    });
  }

  /**
   * @param {string} campaignId
   * @returns {{campaign: object, encounterNpcs: Array<object>}}
   * @throws {RangeError | ConflictError | Error}
   */
  restoreSuspendedFlashback(campaignId) {
    const settings = SqliteStore.Settings;
    const fields = settings.FlashbackFields;
    const messages = settings.FlashbackMessages;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);

    return this.#runTransaction(() => {
      const existing = this.getCampaign(campaignId);
      if (existing === null) {
        throw new Error(`${messages.CampaignNotFoundPrefix}${campaignId}`);
      }
      const flashback = existing.sceneState.flashback;
      if (flashback === null) {
        throw new ConflictError(messages.NotInFlashback);
      }

      const restoredScene = this.#buildPresentSceneFromFlashback(flashback);
      const validatedNpcs = this.#validateEncounterNpcRows(
        flashback.suspendedEncounterNpcs,
        fields.SuspendedEncounterNpcs,
      );
      const now = new Date().toISOString();

      this.#db
        .prepare(settings.UpdateCampaignSceneStateSql)
        .run(JSON.stringify(restoredScene), now, campaignId);
      this.#replaceEncounterNpcsInTx(campaignId, validatedNpcs);
      this.#bumpChangeSeq();

      return {
        campaign: this.getCampaign(campaignId),
        encounterNpcs: this.listAllEncounterNpcs(campaignId),
      };
    });
  }

  /**
   * @param {{campaignId: string, bridgeText: string, knowledgeText: string, spendIds?: Array<string>, scribeBookUpdate?: {bookJson: string, lastTurnSeq: number, lastBookPassScene?: number, dirty: boolean} | null}} options
   * @returns {{campaign: object, encounterNpcs: Array<object>, exitTurn: object, knowledgeEntryIds: Array<string>}}
   * @throws {TypeError | RangeError | ConflictError | Error}
   */
  commitFlashbackExit(options) {
    const settings = SqliteStore.Settings;
    const fields = settings.FlashbackFields;
    const messages = settings.FlashbackMessages;
    if (!CharacterCard.isPlainObject(options)) {
      throw new TypeError(messages.OptionsType);
    }
    const {
      campaignId,
      bridgeText,
      knowledgeText,
      spendIds = [],
      scribeBookUpdate = null,
    } = options;

    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    if (typeof bridgeText !== settings.StringType) {
      throw new TypeError(messages.InvalidBridgeTextType);
    }
    const trimmedBridgeText = bridgeText.trim();
    if (trimmedBridgeText.length === settings.ZeroValue) {
      throw new RangeError(messages.EmptyBridgeText);
    }
    const validatedKnowledgeText = CardEntryRules.checkText(knowledgeText);
    const validSpendIds = this.#validateStringArray(spendIds, fields.SpendIds);

    let validatedBookUpdate = null;
    if (scribeBookUpdate !== null) {
      if (!CharacterCard.isPlainObject(scribeBookUpdate)) {
        throw new TypeError(messages.InvalidScribeBookUpdate);
      }
      if (Object.getOwnPropertySymbols(scribeBookUpdate).length > settings.ZeroValue) {
        throw new TypeError(messages.ScribeBookSymbolKeys);
      }
      const allowedBookKeys = new Set(settings.FlashbackScribeBookUpdateKeys);
      for (const bookKey of Object.keys(scribeBookUpdate)) {
        if (!allowedBookKeys.has(bookKey)) {
          throw new TypeError(`${messages.UnknownScribeBookKeyPrefix}${bookKey}`);
        }
      }
      if (typeof scribeBookUpdate.bookJson !== settings.StringType) {
        throw new TypeError(messages.InvalidScribeBookJson);
      }
      const parsedBook = JSON.parse(scribeBookUpdate.bookJson);
      if (!CharacterCard.isPlainObject(parsedBook)) {
        throw new TypeError(messages.InvalidScribeBookObject);
      }
      this.#validateNonNegativeInt(scribeBookUpdate.lastTurnSeq, fields.ScribeBookLastTurnSeq);
      const lastBookPassScene = scribeBookUpdate.lastBookPassScene === undefined
        ? settings.ZeroValue
        : scribeBookUpdate.lastBookPassScene;
      this.#validateNonNegativeInt(lastBookPassScene, fields.ScribeBookLastBookPassScene);
      if (typeof scribeBookUpdate.dirty !== settings.BooleanType) {
        throw new TypeError(messages.InvalidScribeBookDirty);
      }
      validatedBookUpdate = {
        bookJson: scribeBookUpdate.bookJson,
        lastTurnSeq: scribeBookUpdate.lastTurnSeq,
        lastBookPassScene,
        dirty: scribeBookUpdate.dirty,
      };
    }

    return this.#runTransaction(() => {
      const existing = this.getCampaign(campaignId);
      if (existing === null) {
        throw new Error(`${messages.CampaignNotFoundPrefix}${campaignId}`);
      }
      const flashback = existing.sceneState.flashback;
      if (flashback === null) {
        throw new ConflictError(messages.NotInFlashback);
      }
      if (flashback.mode !== FlashbackMode.Told) {
        throw new ConflictError(messages.ExitModeNotTold);
      }

      const now = new Date().toISOString();
      const currentFlashbackNpcs = this.listAllEncounterNpcs(campaignId);
      const restoredPresentScene = this.#buildPresentSceneFromFlashback(flashback);
      const validatedSuspendedNpcs = this.#validateEncounterNpcRows(
        flashback.suspendedEncounterNpcs,
        fields.SuspendedEncounterNpcs,
      );

      const knowledgeEntryIds = [];
      if (
        existing.campaignType === CampaignType.Ensemble &&
        flashback.listenerIds.length > settings.ZeroValue
      ) {
        const listenerRows = this.#db
          .prepare(settings.SelectActiveCharactersInCampaignSql)
          .all(campaignId, JSON.stringify(flashback.listenerIds));
        const listenerById = new Map(listenerRows.map((listenerRow) => [listenerRow.id, listenerRow]));
        const cappedAboutName = Array.from(flashback.povName.trim())
          .slice(settings.ZeroValue, CardEntryRules.Settings.MaxAboutLength)
          .join(settings.EmptyText)
          .trim();
        const hasValidAboutName =
          cappedAboutName.length > settings.ZeroValue &&
          CardEntryRules.findAboutProblem(cappedAboutName) === null;
        const validatedAboutName = hasValidAboutName
          ? CardEntryRules.checkAbout(EntryKind.Knowledge, cappedAboutName)
          : null;
        let validAboutCharacterId = null;
        if (hasValidAboutName && flashback.povCharacterId !== null) {
          const povRow = this.#db
            .prepare(settings.SelectCharacterExistsInCampaignSql)
            .get(campaignId, flashback.povCharacterId);
          if (povRow !== undefined) {
            validAboutCharacterId = povRow.id;
          }
        }

        for (const listenerId of flashback.listenerIds) {
          const listenerRow = listenerById.get(listenerId);
          if (
            listenerRow === undefined ||
            Number(listenerRow.is_player) === settings.One ||
            listenerId === flashback.povCharacterId
          ) {
            continue;
          }
          const entryId = this.#insertCardEntry({
            campaignId,
            characterId: listenerId,
            kind: EntryKind.Knowledge,
            aboutName: validatedAboutName,
            aboutCharacterId: validAboutCharacterId,
            text: validatedKnowledgeText,
            author: EntryAuthor.Operator,
            roundCharacterId: null,
            replacesEntryId: null,
            position: null,
            now,
          });
          knowledgeEntryIds.push(entryId);
        }
      }

      const exitWitnessIds = [];
      const seenWitnessIds = new Set();
      const candidateWitnessIds = [
        flashback.povCharacterId,
        ...flashback.listenerIds,
        ...(existing.campaignType === CampaignType.Solo ? [existing.playerCharacterId] : []),
      ];
      for (const witnessId of candidateWitnessIds) {
        if (
          this.#isNonBlankString(witnessId) &&
          !seenWitnessIds.has(witnessId)
        ) {
          seenWitnessIds.add(witnessId);
          exitWitnessIds.push(witnessId);
        }
      }

      const maxRow = this.#db.prepare(settings.SelectMaxTurnSeqSql).get(campaignId);
      const nextSeq = Number(maxRow.max_seq) + settings.StepOne;
      const exitTurnId = randomUUID();
      const directorPlan = {
        flashbackExit: {
          flashbackId: flashback.id,
          mode: FlashbackMode.Told,
          povCharacterId: flashback.povCharacterId,
          povName: flashback.povName,
          eraLabel: flashback.eraLabel,
          listenerIds: [...flashback.listenerIds],
          knowledgeEntryIds,
        },
      };

      this.#storeAssistantTurn({
        campaignId,
        turnId: exitTurnId,
        seq: nextSeq,
        validated: {
          mode: TurnMode.Narrator,
          rawText: trimmedBridgeText,
          oocNudge: null,
          flashbackId: null,
          flashbackMode: null,
          sceneNumber: restoredPresentScene.sceneNumber,
          witnessIds: exitWitnessIds,
          directorPlan,
          truncated: false,
          beats: [
            {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: settings.NarratorSpeakerName,
              text: trimmedBridgeText,
              witnessIds: exitWitnessIds,
              mindPacket: null,
            },
          ],
        },
        sceneBeforeJson: JSON.stringify(existing.sceneState),
        sceneAfterJson: JSON.stringify(restoredPresentScene),
        encounterNpcsBeforeJson: JSON.stringify(currentFlashbackNpcs),
        hooksBeforeJson: null,
        spendIds: validSpendIds,
        now,
      });

      this.#replaceEncounterNpcsInTx(campaignId, validatedSuspendedNpcs);

      if (validatedBookUpdate !== null) {
        this.#db
          .prepare(settings.UpsertScribeBookWithPassSceneSql)
          .run(
            campaignId,
            validatedBookUpdate.bookJson,
            validatedBookUpdate.lastTurnSeq,
            validatedBookUpdate.lastBookPassScene,
            validatedBookUpdate.dirty ? settings.One : settings.Zero,
            now,
          );
      }

      this.#bumpChangeSeq();

      const exitTurnRow = this.#db.prepare(settings.SelectTurnByIdSql).get(exitTurnId);
      const beatsByTurnId = this.#loadBeatsForTurnIds([exitTurnId]);
      const sceneImagesByTurnId = this.#loadSceneImagesForTurnIds(campaignId, [exitTurnId]);
      return {
        campaign: this.getCampaign(campaignId),
        encounterNpcs: this.listAllEncounterNpcs(campaignId),
        exitTurn: this.#mapTurn(exitTurnRow, beatsByTurnId.get(exitTurnId), sceneImagesByTurnId.get(exitTurnId)),
        knowledgeEntryIds,
      };
    });
  }

  /**
   * @param {string} campaignId
   * @returns {{campaignId: string, bookJson: string, lastTurnSeq: number, lastBookPassScene: number, dirty: boolean, updatedAt: string} | null}
   * @throws {RangeError}
   */
  getScribeBook(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const row = this.#db.prepare(
      'SELECT * FROM scribe_books WHERE campaign_id = ?',
    ).get(campaignId);
    if (row === undefined) {
      return null;
    }
    return {
      campaignId: row.campaign_id,
      bookJson: row.book_json,
      lastTurnSeq: Number(row.last_turn_seq),
      lastBookPassScene: Number(row.last_book_pass_scene),
      dirty: row.dirty === 1,
      updatedAt: row.updated_at,
    };
  }

  /**
   * @param {string} campaignId
   * @returns {boolean}
   * @throws {RangeError | Error}
   */
  deleteScribeBook(campaignId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    return this.#runTransaction(() => {
      const result = this.#db.prepare(settings.ResetSql.DeleteScribeBook).run(campaignId);
      if (Number(result.changes) > settings.NoRows) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {number} sceneNumber
   * @returns {boolean}
   * @throws {RangeError}
   */
  updateScribeBookPassScene(campaignId, sceneNumber) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    if (!Number.isSafeInteger(sceneNumber) || sceneNumber < settings.ZeroValue) {
      throw new RangeError(settings.SceneNumberError);
    }
    const now = new Date().toISOString();
    return this.#runTransaction(() => {
      const result = this.#db.prepare(settings.UpdateScribeBookPassSceneSql).run(sceneNumber, now, campaignId);
      if (Number(result.changes) > settings.NoRows) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {number} restoredSceneNumber
   * @param {string} now
   * @returns {void}
   */
  #clampScribeBookPassScene(campaignId, restoredSceneNumber, now) {
    const settings = SqliteStore.Settings;
    const maxCompletedScene = Math.max(settings.ZeroValue, restoredSceneNumber - settings.StepOne);
    this.#db.prepare(settings.ClampScribeBookPassSceneSql).run(maxCompletedScene, now, campaignId);
  }

  /**
   * @param {string} campaignId
   * @param {{bookJson: string, lastTurnSeq: number, dirty?: boolean}} payload
   * @returns {{campaignId: string, bookJson: string, lastTurnSeq: number, dirty: boolean, updatedAt: string}}
   * @throws {Error}
   */
  saveScribeBook(campaignId, { bookJson, lastTurnSeq, dirty = false }) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    if (typeof bookJson !== 'string') {
      throw new TypeError('bookJson must be a JSON string.');
    }
    const parsedBook = JSON.parse(bookJson);
    if (parsedBook === null || typeof parsedBook !== 'object' || Array.isArray(parsedBook)) {
      throw new TypeError('bookJson must serialize a JSON object.');
    }
    this.#validateNonNegativeInt(lastTurnSeq, 'lastTurnSeq');
    if (typeof dirty !== 'boolean') {
      throw new TypeError('dirty must be a boolean.');
    }

    const now = new Date().toISOString();
    return this.#runTransaction(() => {
      this.#db.prepare(
        `INSERT INTO scribe_books (campaign_id, book_json, last_turn_seq, dirty, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(campaign_id) DO UPDATE SET
           book_json = excluded.book_json,
           last_turn_seq = excluded.last_turn_seq,
           dirty = excluded.dirty,
           updated_at = excluded.updated_at`,
      ).run(campaignId, bookJson, lastTurnSeq, dirty ? 1 : 0, now);
      this.#bumpChangeSeq();
      return {
        campaignId,
        bookJson,
        lastTurnSeq,
        dirty,
        updatedAt: now,
      };
    });
  }

  /**
   * @param {string} campaignId
   * @returns {boolean}
   * @throws {RangeError}
   */
  markScribeDirty(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const now = new Date().toISOString();
    return this.#runTransaction(() => {
      const result = this.#db.prepare(
        'UPDATE scribe_books SET dirty = 1, updated_at = ? WHERE campaign_id = ?',
      ).run(now, campaignId);
      if (Number(result.changes) > 0) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {{status?: string | null, limit?: number, after?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {RangeError}
   */
  listFindings(campaignId, { status = null, limit = 25, after = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    if (status !== null) {
      FindingStatus.label(status);
    }
    const validLimit = this.#validateLimit(limit);

    const statusClause = status === null ? '' : ' AND status = ?';
    const baseParams = status === null ? [campaignId] : [campaignId, status];
    const totalRow = this.#db.prepare(
      `SELECT COUNT(*) AS total FROM findings WHERE campaign_id = ?${statusClause}`,
    ).get(...baseParams);

    let rows;
    if (after !== null) {
      const cursor = this.#decodeCursor(after, ['createdAt', 'id']);
      rows = this.#db.prepare(
        `SELECT * FROM findings
         WHERE campaign_id = ?${statusClause}
           AND (created_at < ? OR (created_at = ? AND id < ?))
         ORDER BY created_at DESC, id DESC
         LIMIT ?`,
      ).all(...baseParams, cursor.createdAt, cursor.createdAt, cursor.id, validLimit + 1);
    } else {
      rows = this.#db.prepare(
        `SELECT * FROM findings
         WHERE campaign_id = ?${statusClause}
         ORDER BY created_at DESC, id DESC
         LIMIT ?`,
      ).all(...baseParams, validLimit + 1);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(SqliteStore.Settings.Zero, validLimit) : rows;
    const mappedItems = pageRows.map((row) => this.#mapFinding(row));
    const turnIds = Array.from(
      new Set(
        mappedItems
          .map((item) => item.turnId)
          .filter((turnId) => this.#isNonBlankString(turnId)),
      ),
    );
    const turnsById = new Map();
    const beatsByTurnId = new Map();
    if (turnIds.length > SqliteStore.Settings.Zero) {
      const placeholders = turnIds
        .map(() => SqliteStore.Settings.SqlPlaceholder)
        .join(SqliteStore.Settings.SqlPlaceholderSeparator);
      const turnRows = this.#db.prepare(
        `SELECT id, seq, role, raw_text FROM turns WHERE campaign_id = ? AND id IN (${placeholders})`,
      ).all(campaignId, ...turnIds);
      for (const turnRow of turnRows) {
        turnsById.set(turnRow.id, turnRow);
      }
      const beatRows = this.#db.prepare(
        `SELECT id, turn_id, seq, speaker_type, character_id, speaker_name, text FROM beats WHERE turn_id IN (${placeholders}) ORDER BY turn_id ASC, seq ASC`,
      ).all(...turnIds);
      for (const beatRow of beatRows) {
        let turnBeats = beatsByTurnId.get(beatRow.turn_id);
        if (turnBeats === undefined) {
          turnBeats = [];
          beatsByTurnId.set(beatRow.turn_id, turnBeats);
        }
        turnBeats.push(beatRow);
      }
    }
    const items = mappedItems.map((item) => ({
      ...item,
      ...FindingExcerpt.build({
        kind: item.kind,
        quote: item.quote,
        speakerCharacterId: item.speakerCharacterId,
        turn: turnsById.get(item.turnId) ?? null,
        beats: beatsByTurnId.get(item.turnId) ?? SqliteStore.Settings.EmptyBeats,
      }),
    }));
    const nextCursor = hasMore
      ? this.#encodeCursor({
          createdAt: items[items.length - SqliteStore.Settings.One].createdAt,
          id: items[items.length - SqliteStore.Settings.One].id,
        })
      : null;
    return { items, total: Number(totalRow.total), nextCursor };
  }

  /**
   * @param {string} campaignId
   * @param {string} turnId
   * @returns {Array<object>}
   * @throws {RangeError}
   */
  listOpenFindingsForTurn(campaignId, turnId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(turnId, settings.BeatSegment.TurnIdField);
    return this.#db
      .prepare(settings.ListOpenFindingsForTurnSql)
      .all(campaignId, turnId, FindingStatus.Open)
      .map((row) => this.#mapFinding(row));
  }

  /**
   * @param {string} campaignId
   * @param {string} turnId
   * @param {Array<Record<string, unknown>>} items
   * @returns {Array<object>}
   * @throws {Error}
   */
  insertFindings(campaignId, turnId, items) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(turnId, 'turnId');
    if (!Array.isArray(items)) {
      throw new TypeError('Findings items must be an array.');
    }
    if (items.length === 0) {
      return [];
    }

    const validatedItems = items.map((item) => {
      if (item === null || typeof item !== 'object') {
        throw new TypeError('Each finding must be an object.');
      }
      FindingKind.label(item.kind);
      const status = item.status === undefined ? FindingStatus.Open : item.status;
      FindingStatus.label(status);
      this.#validateNonEmptyString(item.summary, 'summary');
      const subjectId = item.subjectId === undefined ? null : item.subjectId;
      if (subjectId !== null && typeof subjectId !== 'string') {
        throw new TypeError('subjectId must be a string or null.');
      }
      const subjectName = item.subjectName === undefined ? '' : item.subjectName;
      if (typeof subjectName !== 'string') {
        throw new TypeError('subjectName must be a string.');
      }
      const speakerCharacterId = item.speakerCharacterId === undefined ? null : item.speakerCharacterId;
      if (speakerCharacterId !== null) {
        this.#validateNonEmptyString(speakerCharacterId, 'speakerCharacterId');
      }
      const rawSpeakerKind = item.speakerKind === undefined ? null : item.speakerKind;
      let speakerKind = null;
      if (rawSpeakerKind !== null) {
        if (typeof rawSpeakerKind !== SqliteStore.Settings.StringType) {
          throw new TypeError(SqliteStore.Settings.FindingSpeakerKindTypeError);
        }
        EntityRefKind.label(rawSpeakerKind);
        speakerKind = rawSpeakerKind;
      }
      const rawSpeakerRef = item.speakerRef === undefined ? null : item.speakerRef;
      let speakerRef = null;
      if (rawSpeakerRef !== null) {
        this.#validateNonEmptyString(rawSpeakerRef, SqliteStore.Settings.FindingSpeakerRefField);
        speakerRef = rawSpeakerRef.trim();
      }
      const rawSpeakerLabel = item.speakerLabel === undefined ? null : item.speakerLabel;
      let speakerLabel = null;
      if (rawSpeakerLabel !== null) {
        this.#validateNonEmptyString(rawSpeakerLabel, SqliteStore.Settings.FindingSpeakerLabelField);
        speakerLabel = rawSpeakerLabel.trim();
      }
      const factId = item.factId === undefined ? null : item.factId;
      if (factId !== null && typeof factId !== 'string') {
        throw new TypeError('factId must be a string or null.');
      }
      const category = item.category === undefined ? null : item.category;
      if (category !== null && typeof category !== 'string') {
        throw new TypeError('category must be a string or null.');
      }
      const bookText = item.bookText === undefined ? '' : item.bookText;
      if (typeof bookText !== 'string') {
        throw new TypeError('bookText must be a string.');
      }
      const quote = item.quote === undefined ? '' : item.quote;
      if (typeof quote !== 'string') {
        throw new TypeError('quote must be a string.');
      }
      return {
        id: randomUUID(),
        kind: item.kind,
        subjectId,
        subjectName,
        speakerCharacterId,
        speakerKind,
        speakerRef,
        speakerLabel,
        factId,
        category,
        bookText,
        summary: item.summary.trim(),
        quote,
        status,
      };
    });

    const now = new Date().toISOString();
    return this.#runTransaction(() => {
      const turnRow = this.#db.prepare(
        'SELECT id FROM turns WHERE id = ? AND campaign_id = ?',
      ).get(turnId, campaignId);
      if (turnRow === undefined) {
        throw new RangeError(`Turn does not belong to campaign: ${turnId}`);
      }
      const checkSpeakerStmt = this.#db.prepare(
        'SELECT id FROM characters WHERE id = ? AND campaign_id = ?',
      );
      const insertStmt = this.#db.prepare(
        `INSERT INTO findings (
          id, campaign_id, turn_id, kind, subject_id, subject_name,
          speaker_character_id, speaker_kind, speaker_ref, speaker_label,
          fact_id, category, book_text, summary,
          quote, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      const inserted = [];
      for (const item of validatedItems) {
        if (item.speakerCharacterId !== null) {
          const speakerRow = checkSpeakerStmt.get(item.speakerCharacterId, campaignId);
          if (speakerRow === undefined) {
            throw new RangeError(`Speaker character does not belong to campaign: ${item.speakerCharacterId}`);
          }
        }
        insertStmt.run(
          item.id,
          campaignId,
          turnId,
          item.kind,
          item.subjectId,
          item.subjectName,
          item.speakerCharacterId,
          item.speakerKind,
          item.speakerRef,
          item.speakerLabel,
          item.factId,
          item.category,
          item.bookText,
          item.summary,
          item.quote,
          item.status,
          now,
        );
        const row = this.#db.prepare('SELECT * FROM findings WHERE id = ?').get(item.id);
        inserted.push(this.#mapFinding(row));
      }
      this.#bumpChangeSeq();
      return inserted;
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} findingId
   * @param {string} status
   * @returns {object | null}
   * @throws {RangeError}
   */
  resolveFinding(campaignId, findingId, status) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(findingId, 'findingId');
    FindingStatus.label(status);
    return this.#runTransaction(() => {
      const result = this.#db.prepare(
        'UPDATE findings SET status = ? WHERE campaign_id = ? AND id = ?',
      ).run(status, campaignId, findingId);
      if (Number(result.changes) === 0) {
        return null;
      }
      this.#bumpChangeSeq();
      const updatedRow = this.#db.prepare(
        'SELECT * FROM findings WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, findingId);
      return this.#mapFinding(updatedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @returns {{dismissed: number}}
   * @throws {RangeError}
   */
  dismissAllOpenFindings(campaignId) {
    this.#validateNonEmptyString(campaignId, SqliteStore.Settings.CampaignIdField);
    return this.#runTransaction(() => {
      const result = this.#db.prepare(
        SqliteStore.Settings.DismissAllOpenFindingsSql,
      ).run(FindingStatus.Dismissed, campaignId, FindingStatus.Open);
      const dismissed = Number(result.changes);
      if (dismissed > SqliteStore.Settings.NoRows) {
        this.#bumpChangeSeq();
      }
      return Object.freeze({ dismissed });
    });
  }

  /**
   * @param {{campaignId?: string | null, turnId?: string | null, stage: string, model: string, promptChars?: number | null, promptTokens?: number, completionTokens?: number, costUsd?: number | null, createdAt?: string}} dto
   * @returns {{id: string, campaignId: string | null, turnId: string | null, stage: string, model: string, promptChars: number | null, promptTokens: number, completionTokens: number, costUsd: number | null, createdAt: string}}
   * @throws {Error}
   */
  recordSpend(dto) {
    if (dto === null || typeof dto !== 'object' || Array.isArray(dto)) {
      throw new TypeError('Spend payload must be an object.');
    }
    const campaignId = dto.campaignId === undefined ? null : dto.campaignId;
    if (campaignId !== null) {
      this.#validateNonEmptyString(campaignId, 'campaignId');
    }
    const turnId = dto.turnId === undefined ? null : dto.turnId;
    if (turnId !== null) {
      this.#validateNonEmptyString(turnId, 'turnId');
    }
    SpendStage.label(dto.stage);
    this.#validateNonEmptyString(dto.model, 'model');
    const model = dto.model.trim();
    const promptChars = dto.promptChars === undefined ? null : dto.promptChars;
    if (promptChars !== null) {
      this.#validateNonNegativeInt(promptChars, 'promptChars');
    }
    const promptTokens = dto.promptTokens === undefined ? 0 : dto.promptTokens;
    this.#validateNonNegativeInt(promptTokens, 'promptTokens');
    const completionTokens = dto.completionTokens === undefined ? 0 : dto.completionTokens;
    this.#validateNonNegativeInt(completionTokens, 'completionTokens');

    const costUsd = dto.costUsd === undefined ? null : dto.costUsd;
    if (costUsd !== null && (typeof costUsd !== 'number' || !Number.isFinite(costUsd) || costUsd < 0)) {
      throw new RangeError('costUsd must be null or a non-negative finite number.');
    }

    let createdAt = new Date().toISOString();
    if (dto.createdAt !== undefined) {
      if (typeof dto.createdAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(dto.createdAt)) {
        throw new RangeError(`createdAt must be an ISO-8601 UTC timestamp: ${String(dto.createdAt)}`);
      }
      const parsedTimestamp = new Date(dto.createdAt);
      if (Number.isNaN(parsedTimestamp.getTime()) || parsedTimestamp.toISOString().slice(0, 19) !== dto.createdAt.slice(0, 19)) {
        throw new RangeError(`Invalid calendar timestamp for createdAt: ${dto.createdAt}`);
      }
      createdAt = parsedTimestamp.toISOString();
    }

    const spendId = randomUUID();
    return this.#runTransaction(() => {
      if (turnId !== null) {
        const turnRow = this.#db.prepare('SELECT campaign_id FROM turns WHERE id = ?').get(turnId);
        if (turnRow === undefined) {
          throw new RangeError(`Turn not found: ${turnId}`);
        }
        if (campaignId !== null && turnRow.campaign_id !== campaignId) {
          throw new RangeError(`Turn does not belong to campaign: ${turnId}`);
        }
      }
      this.#db.prepare(
        `INSERT INTO spend_log (
          id, campaign_id, turn_id, stage, model, prompt_chars, prompt_tokens,
          completion_tokens, cost_usd, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        spendId,
        campaignId,
        turnId,
        dto.stage,
        model,
        promptChars,
        promptTokens,
        completionTokens,
        costUsd,
        createdAt,
      );
      this.#bumpChangeSeq();
      return {
        id: spendId,
        campaignId,
        turnId,
        stage: dto.stage,
        model,
        promptChars,
        promptTokens,
        completionTokens,
        costUsd,
        createdAt,
      };
    });
  }

  /**
   * @param {string} model
   * @returns {number | null}
   * @throws {RangeError}
   */
  lowestCharsPerToken(model) {
    this.#validateNonEmptyString(model, 'model');
    const row = this.#db.prepare(
      `SELECT MIN(prompt_chars * 1.0 / prompt_tokens) AS ratio
       FROM spend_log
       WHERE model = ? AND prompt_chars > 0 AND prompt_tokens > 0`,
    ).get(model.trim());
    return row.ratio;
  }

  /**
   * @returns {number | null}
   */
  lowestCharsPerTokenOverall() {
    const row = this.#db.prepare(
      `SELECT MIN(prompt_chars * 1.0 / prompt_tokens) AS ratio
       FROM spend_log
       WHERE prompt_chars > 0 AND prompt_tokens > 0`,
    ).get();
    return row.ratio;
  }

  /**
   * @param {string} utcDateString
   * @returns {{totalUsd: number, unpricedCount: number, callCount: number}}
   * @throws {RangeError}
   */
  getDailySpend(utcDateString) {
    if (typeof utcDateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(utcDateString)) {
      throw new RangeError(`utcDateString must be YYYY-MM-DD: ${String(utcDateString)}`);
    }
    const [yearPart, monthPart, dayPart] = utcDateString.split('-').map((segment) => Number.parseInt(segment, 10));
    const dayStart = new Date(Date.UTC(yearPart, monthPart - 1, dayPart));
    if (
      dayStart.getUTCFullYear() !== yearPart ||
      dayStart.getUTCMonth() !== monthPart - 1 ||
      dayStart.getUTCDate() !== dayPart
    ) {
      throw new RangeError(`Invalid UTC calendar date: ${utcDateString}`);
    }

    const row = this.#db.prepare(
      `SELECT
         COALESCE(SUM(cost_usd), 0) AS total_usd,
         COALESCE(SUM(CASE WHEN cost_usd IS NULL THEN 1 ELSE 0 END), 0) AS unpriced_count,
         COUNT(*) AS call_count
       FROM spend_log
       WHERE created_at >= ? AND created_at <= ?`,
    ).get(`${utcDateString}T00:00:00`, `${utcDateString}T23:59:59Z`);

    return {
      totalUsd: Number(row.total_usd),
      unpricedCount: Number(row.unpriced_count),
      callCount: Number(row.call_count),
    };
  }

  /**
   * @param {string} campaignId
   * @returns {ReadonlyArray<CampaignRule>}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  listCampaignRules(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const rows = this.#db.prepare(SqliteStore.Settings.SelectCampaignRulesSql).all(campaignId);
    return Object.freeze(rows.map((row) => {
      const isTextCustomized = row.text_customized === CampaignProtocolCopy.Settings.EnabledFlag;
      const defaultRule = isTextCustomized ? null : this.#ruleDefaults.byId(row.rule_id);
      return new CampaignRule({
        ruleId: row.rule_id,
        title: row.title,
        stages: JSON.parse(row.stages_json),
        style: row.style,
        text: defaultRule === null ? row.text : defaultRule.text,
        enabled: row.enabled === CampaignProtocolCopy.Settings.EnabledFlag,
        position: row.position,
        textCustomized: isTextCustomized,
      });
    }));
  }

  /**
   * @param {string} campaignId
   * @returns {Readonly<Record<string, Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>>> | null}
   * @throws {TypeError | RangeError}
   */
  getCampaignSceneStyleProfiles(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const settings = SqliteStore.Settings;
    const rows = this.#db.prepare(settings.SelectCampaignStylesSql).all(campaignId);
    if (rows.length === settings.NoRows) {
      return null;
    }
    const profiles = {};
    for (const style of SceneStyle.EditableValues) {
      profiles[style] = SceneStyleProfile.defaultProfile(style);
    }
    for (const row of rows) {
      if (!Object.hasOwn(SceneStyle.Defaults, row.style)) {
        continue;
      }
      const isCustomized = Number(row.customized) === CampaignProtocolCopy.Settings.EnabledFlag;
      const resolvedText = !isCustomized ? SceneStyle.Defaults[row.style] : row.text;
      const proseDensity = ProseDensity.isValidOverride(row.prose_density)
        ? row.prose_density
        : ProseDensity.Inherit;
      const showTell = ShowTell.isValidOverride(row.show_tell)
        ? row.show_tell
        : ShowTell.Inherit;
      const proseSample = typeof row.prose_sample === settings.StringType
        ? row.prose_sample
        : settings.EmptyText;
      profiles[row.style] = Object.freeze({
        text: resolvedText,
        proseDensity,
        showTell,
        proseSample,
      });
    }
    return Object.freeze(profiles);
  }

  /**
   * @param {string} campaignId
   * @returns {Readonly<Record<string, string>> | null}
   * @throws {TypeError | RangeError}
   */
  getCampaignSceneStyles(campaignId) {
    const profiles = this.getCampaignSceneStyleProfiles(campaignId);
    if (profiles === null) {
      return null;
    }
    return Object.freeze(Object.fromEntries(
      Object.entries(profiles).map(([style, profile]) => [style, profile.text]),
    ));
  }

  /**
   * @param {string} campaignId
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  listCampaignCustomizedSceneStyles(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const rows = this.#db.prepare(SqliteStore.Settings.SelectCampaignStylesSql).all(campaignId);
    return Object.freeze(
      rows
        .filter((row) => SceneStyleProfile.isCustomizedRow(row))
        .map((row) => row.style),
    );
  }

  /**
   * @param {string} campaignId
   * @param {{query?: string | null, category?: string | null, limit?: number, after?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {TypeError | RangeError}
   */
  listGlossaryEntries(campaignId, { query = null, category = null, limit = 25, after = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const settings = SqliteStore.Settings;
    if (category !== null) {
      LoreCategory.label(category);
    }
    const validLimit = this.#validateLimit(limit);
    let normalizedQuery = null;
    if (query !== null) {
      if (typeof query !== 'string') {
        throw new TypeError('query must be null or a string.');
      }
      if (query.length > settings.MaxGlossaryQueryLength) {
        throw new RangeError(`query must be at most ${settings.MaxGlossaryQueryLength} characters.`);
      }
      if (settings.ControlCharPattern.test(query)) {
        throw new RangeError('query must not contain control characters.');
      }
      const trimmedQuery = query.trim();
      if (trimmedQuery.length > 0) {
        normalizedQuery = trimmedQuery;
      }
    }

    const escapeChar = settings.LikeEscapeChar;
    const categoryClause = category === null ? '' : ' AND category = ?';
    const filterParams = category === null ? [campaignId] : [campaignId, category];
    let queryClause = '';
    if (normalizedQuery !== null) {
      const foldedQuery = normalizedQuery.replace(
        settings.AsciiUpperPattern,
        (letter) => letter.toLowerCase(),
      );
      const escapedQuery = foldedQuery
        .replaceAll(escapeChar, `${escapeChar}${escapeChar}`)
        .replaceAll('%', `${escapeChar}%`)
        .replaceAll('_', `${escapeChar}_`);
      const likePattern = `%${escapedQuery}%`;
      queryClause = `
        AND (
          lower(term) LIKE ? ESCAPE '${escapeChar}'
          OR lower(definition) LIKE ? ESCAPE '${escapeChar}'
          OR lower(deep_notes) LIKE ? ESCAPE '${escapeChar}'
          OR lower(secret_notes) LIKE ? ESCAPE '${escapeChar}'
          OR EXISTS (
            SELECT 1
            FROM json_each(glossary_entries.aliases_json)
            WHERE lower(CAST(value AS TEXT)) LIKE ? ESCAPE '${escapeChar}'
          )
        )`;
      filterParams.push(likePattern, likePattern, likePattern, likePattern, likePattern);
    }

    const totalRow = this.#db.prepare(
      `SELECT COUNT(*) AS total FROM glossary_entries WHERE campaign_id = ?${categoryClause}${queryClause}`,
    ).get(...filterParams);

    let rows;
    if (after !== null) {
      const cursor = this.#decodeCursor(after, settings.GlossaryCursorKeys);
      if (
        !settings.BinaryFlagPattern.test(cursor.alwaysActive) ||
        !settings.DigitsPattern.test(cursor.position) ||
        cursor.id.length === 0
      ) {
        throw new RangeError(settings.EntryMessages.BadCursor);
      }
      const cursorAlways = Number(cursor.alwaysActive);
      const cursorPosition = Number(cursor.position);
      rows = this.#db.prepare(
        `SELECT * FROM glossary_entries
         WHERE campaign_id = ?${categoryClause}${queryClause}
           AND (
             always_active < ?
             OR (always_active = ? AND position > ?)
             OR (always_active = ? AND position = ? AND id > ?)
           )
         ORDER BY always_active DESC, position ASC, id ASC
         LIMIT ?`,
      ).all(
        ...filterParams,
        cursorAlways,
        cursorAlways,
        cursorPosition,
        cursorAlways,
        cursorPosition,
        cursor.id,
        validLimit + 1,
      );
    } else {
      rows = this.#db.prepare(
        `SELECT * FROM glossary_entries
         WHERE campaign_id = ?${categoryClause}${queryClause}
         ORDER BY always_active DESC, position ASC, id ASC
         LIMIT ?`,
      ).all(...filterParams, validLimit + 1);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(0, validLimit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor = hasMore
      ? this.#encodeCursor({
          alwaysActive: String(lastRow.always_active),
          position: String(lastRow.position),
          id: lastRow.id,
        })
      : null;
    return {
      items: this.#mapGlossaryEntries(pageRows),
      total: Number(totalRow.total),
      nextCursor,
    };
  }

  /**
   * @param {string} campaignId
   * @returns {Array<object>}
   * @throws {RangeError}
   */
  listAllGlossaryEntries(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const rows = this.#db.prepare(
      `SELECT * FROM glossary_entries
       WHERE campaign_id = ?
       ORDER BY always_active DESC, position ASC, id ASC`,
    ).all(campaignId);
    return this.#mapGlossaryEntries(rows);
  }

  /**
   * @param {string} campaignId
   * @param {string} entryId
   * @returns {object | null}
   * @throws {RangeError}
   */
  getGlossaryEntry(campaignId, entryId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(entryId, 'entryId');
    const row = this.#db.prepare(
      'SELECT * FROM glossary_entries WHERE campaign_id = ? AND id = ?',
    ).get(campaignId, entryId);
    return row === undefined ? null : this.#mapGlossaryEntry(row);
  }

  /**
   * @param {string} campaignId
   * @param {{term: string, aliases?: Array<string>, definition?: string, deepNotes?: string, knowledgeDomains?: ReadonlyArray<string>, knownBy?: ReadonlyArray<string>, category?: string, secretNotes?: string, alwaysActive?: boolean, worldDefaultHeading?: string | null}} payload
   * @returns {object}
   * @throws {Error}
   */
  createGlossaryEntry(campaignId, payload) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const settings = SqliteStore.Settings;
    this.#assertPlainObject(payload, 'Glossary payload', settings.GlossaryAllowedKeys);
    const term = this.#validateGlossaryText(payload.term, 'term', settings.MaxGlossaryTermLength);
    const aliases = payload.aliases === undefined
      ? []
      : this.#validateGlossaryAliases(payload.aliases, term);
    const definition = payload.definition === undefined
      ? settings.EmptyText
      : this.#validateMultilineText(
          payload.definition,
          settings.GlossaryFieldNames.Definition,
          settings.MaxGlossaryDefinitionLength,
          { allowEmpty: true },
        );
    const deepNotes = payload.deepNotes === undefined
      ? settings.EmptyText
      : this.#validateMultilineText(
          payload.deepNotes,
          settings.GlossaryFieldNames.DeepNotes,
          settings.MaxGlossaryDeepNotesLength,
          { allowEmpty: true },
        );
    const knowledgeDomains = payload.knowledgeDomains === undefined
      ? Object.freeze([])
      : this.#normalizeKnowledgeDomains(payload.knowledgeDomains);
    const knownBy = payload.knownBy === undefined
      ? Object.freeze([])
      : this.#normalizeKnownBy(payload.knownBy);
    const category = payload.category === undefined ? LoreCategory.Default : payload.category;
    LoreCategory.label(category);
    const secretNotes = payload.secretNotes === undefined
      ? settings.EmptyText
      : this.#validateMultilineText(
          payload.secretNotes,
          settings.GlossaryFieldNames.SecretNotes,
          settings.MaxGlossarySecretNotesLength,
          { allowEmpty: true },
        );
    if (
      definition.length === settings.ZeroValue &&
      deepNotes.length === settings.ZeroValue &&
      secretNotes.length === settings.ZeroValue
    ) {
      throw new RangeError(settings.GlossaryContentRequiredError);
    }
    const alwaysActive = payload.alwaysActive === undefined ? false : payload.alwaysActive;
    if (typeof alwaysActive !== 'boolean') {
      throw new TypeError('alwaysActive must be a boolean.');
    }
    const worldDefaultHeading = this.#worldDefaults.requireHeadingKey(payload.worldDefaultHeading ?? null);

    const entryId = randomUUID();
    const now = new Date().toISOString();

    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare('SELECT id FROM campaigns WHERE id = ?').get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`Campaign not found: ${campaignId}`);
      }
      this.#assertGlossaryTermUnique(campaignId, term, null);
      const posRow = this.#db.prepare(
        'SELECT COALESCE(MAX(position), 0) + 1 AS next_pos FROM glossary_entries WHERE campaign_id = ?',
      ).get(campaignId);
      const position = Number(posRow.next_pos);
      this.#db.prepare(
        `INSERT INTO glossary_entries (
          id, campaign_id, term, aliases_json, definition, deep_notes,
          knowledge_domains_json, category, secret_notes,
          always_active, position, world_default_heading, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        entryId,
        campaignId,
        term,
        JSON.stringify(aliases),
        definition,
        deepNotes,
        JSON.stringify(knowledgeDomains),
        category,
        secretNotes,
        alwaysActive ? 1 : 0,
        position,
        worldDefaultHeading,
        now,
        now,
      );
      if (knownBy.length > settings.ZeroValue) {
        this.#replaceGlossaryKnowers(campaignId, entryId, knownBy);
      }
      this.#bumpChangeSeq();
      const insertedRow = this.#db.prepare('SELECT * FROM glossary_entries WHERE id = ?').get(entryId);
      return this.#mapGlossaryEntry(insertedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} entryId
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {Error}
   */
  updateGlossaryEntry(campaignId, entryId, patch) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(entryId, 'entryId');
    const settings = SqliteStore.Settings;
    this.#assertPlainObject(patch, 'Glossary patch', settings.GlossaryAllowedKeys);

    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare(
        'SELECT * FROM glossary_entries WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, entryId);
      if (existingRow === undefined) {
        return null;
      }
      const existing = this.#mapGlossaryEntry(existingRow);

      let term = existing.term;
      if (patch.term !== undefined) {
        term = this.#validateGlossaryText(patch.term, 'term', settings.MaxGlossaryTermLength);
        this.#assertGlossaryTermUnique(campaignId, term, entryId);
      }

      let aliases = existing.aliases;
      if (patch.aliases !== undefined) {
        aliases = this.#validateGlossaryAliases(patch.aliases, term);
      } else if (patch.term !== undefined) {
        aliases = this.#validateGlossaryAliases(existing.aliases, term);
      }

      let definition = existing.definition;
      if (patch.definition !== undefined) {
        definition = this.#validateMultilineText(
          patch.definition,
          settings.GlossaryFieldNames.Definition,
          settings.MaxGlossaryDefinitionLength,
          { allowEmpty: true },
        );
      }

      let deepNotes = existing.deepNotes;
      if (patch.deepNotes !== undefined) {
        deepNotes = this.#validateMultilineText(
          patch.deepNotes,
          settings.GlossaryFieldNames.DeepNotes,
          settings.MaxGlossaryDeepNotesLength,
          { allowEmpty: true },
        );
      }

      let knowledgeDomains = existing.knowledgeDomains;
      if (patch.knowledgeDomains !== undefined) {
        knowledgeDomains = this.#normalizeKnowledgeDomains(patch.knowledgeDomains);
      }

      let knownBy = existing.knownBy;
      if (patch.knownBy !== undefined) {
        knownBy = this.#normalizeKnownBy(patch.knownBy);
      }

      let category = existing.category;
      if (patch.category !== undefined) {
        LoreCategory.label(patch.category);
        category = patch.category;
      }

      let secretNotes = existing.secretNotes;
      if (patch.secretNotes !== undefined) {
        secretNotes = this.#validateMultilineText(
          patch.secretNotes,
          settings.GlossaryFieldNames.SecretNotes,
          settings.MaxGlossarySecretNotesLength,
          { allowEmpty: true },
        );
      }

      if (
        definition.length === settings.ZeroValue &&
        deepNotes.length === settings.ZeroValue &&
        secretNotes.length === settings.ZeroValue
      ) {
        throw new RangeError(settings.GlossaryContentRequiredError);
      }

      let alwaysActive = existing.alwaysActive;
      if (patch.alwaysActive !== undefined) {
        if (typeof patch.alwaysActive !== 'boolean') {
          throw new TypeError('alwaysActive must be a boolean.');
        }
        alwaysActive = patch.alwaysActive;
      }

      let worldDefaultHeading = existing.worldDefaultHeading;
      if (patch.worldDefaultHeading !== undefined) {
        worldDefaultHeading = this.#worldDefaults.requireHeadingKey(patch.worldDefaultHeading);
      }

      const now = new Date().toISOString();
      this.#db.prepare(
        `UPDATE glossary_entries
         SET term = ?, aliases_json = ?, definition = ?, deep_notes = ?,
             knowledge_domains_json = ?, category = ?, secret_notes = ?,
             always_active = ?, world_default_heading = ?, updated_at = ?
         WHERE campaign_id = ? AND id = ?`,
      ).run(
        term,
        JSON.stringify(aliases),
        definition,
        deepNotes,
        JSON.stringify(knowledgeDomains),
        category,
        secretNotes,
        alwaysActive ? 1 : 0,
        worldDefaultHeading,
        now,
        campaignId,
        entryId,
      );
      if (patch.knownBy !== undefined) {
        this.#replaceGlossaryKnowers(campaignId, entryId, knownBy);
      }
      this.#bumpChangeSeq();
      const updatedRow = this.#db.prepare(
        'SELECT * FROM glossary_entries WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, entryId);
      return this.#mapGlossaryEntry(updatedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} entryId
   * @returns {boolean}
   * @throws {RangeError}
   */
  deleteGlossaryEntry(campaignId, entryId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(entryId, 'entryId');
    return this.#runTransaction(() => {
      const result = this.#db.prepare(
        'DELETE FROM glossary_entries WHERE campaign_id = ? AND id = ?',
      ).run(campaignId, entryId);
      if (Number(result.changes) > 0) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {{worldDefault?: string, worldDefaultExplicit?: boolean}} [options]
   * @returns {{copied: number, updated: number, skippedWorldDefaultHeadings: string[], poolsCopied: number, campaign: object} | null}
   * @throws {TypeError | RangeError | Error}
   */
  copyWorldDefaults(campaignId, options = {}) {
    const settings = SqliteStore.Settings;
    this.#assertOptionKeys(
      options,
      settings.CopyWorldDefaultsOptionKeys,
      settings.CopyWorldDefaultsOptionsMessage,
    );
    if (
      options.worldDefaultExplicit !== undefined &&
      typeof options.worldDefaultExplicit !== settings.BooleanType
    ) {
      throw new TypeError(settings.WorldDefaultExplicitTypeError);
    }
    const campaign = this.getCampaign(campaignId);
    if (campaign === null) {
      return null;
    }
    let setKey;
    if (options.worldDefault !== undefined) {
      if (typeof options.worldDefault !== settings.StringType) {
        throw new TypeError(settings.CopyWorldDefaultsKeyTypeMessage);
      }
      setKey = this.#worldDefaults.requireSetKey(options.worldDefault);
    } else {
      setKey = campaign.worldDefault;
      if (setKey === null) {
        throw new RangeError(settings.NoWorldDefaultMessage);
      }
    }
    const useExplicit = options.worldDefaultExplicit !== undefined
      ? options.worldDefaultExplicit
      : campaign.worldDefaultExplicit;
    return this.#runTransaction(() => {
      const now = new Date().toISOString();
      let didBumpChangeSeq = false;
      if (setKey !== campaign.worldDefault || useExplicit !== campaign.worldDefaultExplicit) {
        this.#db.prepare(settings.UpdateCampaignWorldDefaultSql).run(
          setKey,
          useExplicit ? settings.One : settings.Zero,
          now,
          campaignId,
        );
        this.#bumpChangeSeq();
        didBumpChangeSeq = true;
      }
      const { copied, updated, skippedWorldDefaultHeadings } = this.#copyWorldDefaultHeadings(
        campaignId,
        setKey,
        this.#worldDefaults.requireVariants(setKey, undefined),
        useExplicit,
        true,
      );
      if (copied > settings.ZeroValue) {
        didBumpChangeSeq = true;
      }
      let poolsCopied = settings.ZeroValue;
      const targetSet = this.#worldDefaults.setByKey(setKey);
      const targetPools = targetSet.poolsFor(useExplicit);
      if (
        targetPools.length > settings.ZeroValue &&
        this.#shouldReplaceStockPools(campaign.streetLifePools, targetPools)
      ) {
        const nextSceneState = this.#clearMismatchedCampaignSceneState(campaign.sceneState, targetPools, true);
        this.#db.prepare(settings.UpdateCampaignStreetLifePoolsSql).run(
          JSON.stringify(targetPools),
          JSON.stringify(nextSceneState),
          now,
          campaignId,
        );
        this.#bumpChangeSeq();
        didBumpChangeSeq = true;
        poolsCopied = targetPools.length;
      }
      if (updated > settings.ZeroValue && !didBumpChangeSeq) {
        this.#bumpChangeSeq();
      }
      return {
        copied,
        updated,
        skippedWorldDefaultHeadings,
        poolsCopied,
        campaign: this.getCampaign(campaignId),
      };
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} entryId
   * @param {{variantKey?: string | null}} [options]
   * @returns {object | null}
   * @throws {Error}
   */
  resetWorldDefaultEntry(campaignId, entryId, options = {}) {
    const settings = SqliteStore.Settings;
    this.#assertOptionKeys(options, settings.ResetWorldDefaultOptionKeys, settings.ResetWorldDefaultOptionsMessage);
    const { variantKey = null } = options;
    const campaign = this.getCampaign(campaignId);
    if (campaign === null) {
      return null;
    }
    const entry = this.getGlossaryEntry(campaignId, entryId);
    if (entry === null) {
      return null;
    }
    if (entry.worldDefaultHeading === null) {
      throw new RangeError(settings.NoWorldDefaultHeadingMessage);
    }
    const set = this.#worldDefaults.setByKey(campaign.worldDefault);
    const heading = set === null
      ? null
      : (set.headingByKey(entry.worldDefaultHeading, campaign.worldDefaultExplicit) ??
        set.headingByKey(entry.worldDefaultHeading, !campaign.worldDefaultExplicit));
    if (heading === null) {
      throw new RangeError(settings.UnknownCampaignHeadingMessage);
    }
    if (variantKey === null && heading.variants.length > settings.ZeroValue) {
      throw new RangeError(settings.VariantRequiredMessage);
    }
    return this.updateGlossaryEntry(campaignId, entryId, { definition: heading.textFor(variantKey) });
  }

  /**
   * @param {string} campaignId
   * @returns {Array<object>}
   * @throws {RangeError}
   */
  listCampaignHooks(campaignId) {
    this.#validateNonEmptyString(campaignId, SqliteStore.Settings.CampaignIdField);
    const rows = this.#db.prepare(
      `SELECT * FROM campaign_hooks
       WHERE campaign_id = ?
       ORDER BY position ASC, id ASC`,
    ).all(campaignId);
    return rows.map((row) => this.#mapCampaignHook(row));
  }

  /**
   * @param {string} campaignId
   * @param {string} hookId
   * @returns {object | null}
   * @throws {RangeError}
   */
  getCampaignHook(campaignId, hookId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(hookId, settings.HookIdField);
    const row = this.#db.prepare(
      'SELECT * FROM campaign_hooks WHERE campaign_id = ? AND id = ?',
    ).get(campaignId, hookId);
    return row === undefined ? null : this.#mapCampaignHook(row);
  }

  /**
   * @param {string} campaignId
   * @param {{text: string, status?: string, consequence?: string}} dto
   * @returns {object}
   * @throws {Error}
   */
  createCampaignHook(campaignId, dto) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#assertPlainObject(dto, 'Campaign hook payload', settings.HookCreateKeys);
    const text = this.#validateMultilineText(
      dto.text,
      settings.HookFieldNames.Text,
      settings.MaxHookTextLength,
      { allowEmpty: false },
    );
    const status = dto.status === undefined ? HookStatus.Unused : dto.status;
    HookStatus.label(status);
    const consequence = dto.consequence === undefined
      ? settings.EmptyText
      : this.#validateMultilineText(
          dto.consequence,
          settings.HookFieldNames.Consequence,
          settings.MaxHookConsequenceLength,
          { allowEmpty: true },
        );

    const hookId = randomUUID();
    const now = new Date().toISOString();

    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare('SELECT id FROM campaigns WHERE id = ?').get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`Campaign not found: ${campaignId}`);
      }
      const existingRows = this.#db.prepare(
        'SELECT code, position FROM campaign_hooks WHERE campaign_id = ?',
      ).all(campaignId);
      if (existingRows.length >= settings.MaxHooksPerCampaign) {
        throw new RangeError(settings.HookMessages.CapReached);
      }

      let maxCodeNumber = settings.ZeroValue;
      let maxPosition = settings.ZeroValue;
      for (const existingRow of existingRows) {
        const codeMatch = settings.HookCodePattern.exec(existingRow.code);
        if (codeMatch !== null) {
          maxCodeNumber = Math.max(maxCodeNumber, Number.parseInt(codeMatch[1], 10));
        }
        maxPosition = Math.max(maxPosition, Number(existingRow.position));
      }
      const code = `${settings.HookCodePrefix}${maxCodeNumber + settings.StepOne}`;
      const position = maxPosition + settings.StepOne;

      let startedTurnSeq = null;
      let resolvedTurnSeq = null;
      if (status !== HookStatus.Unused) {
        const maxTurnRow = this.#db.prepare(
          'SELECT COALESCE(MAX(seq), 0) AS max_seq FROM turns WHERE campaign_id = ?',
        ).get(campaignId);
        const maxTurnSeq = Number(maxTurnRow.max_seq);
        startedTurnSeq = maxTurnSeq;
        if (status === HookStatus.Resolved) {
          resolvedTurnSeq = maxTurnSeq;
        }
      }

      this.#db.prepare(
        `INSERT INTO campaign_hooks (
          id, campaign_id, code, text, status, consequence,
          started_turn_seq, resolved_turn_seq, position, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        hookId,
        campaignId,
        code,
        text,
        status,
        consequence,
        startedTurnSeq,
        resolvedTurnSeq,
        position,
        now,
        now,
      );
      this.#bumpChangeSeq();
      const insertedRow = this.#db.prepare('SELECT * FROM campaign_hooks WHERE id = ?').get(hookId);
      return this.#mapCampaignHook(insertedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} hookId
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {Error}
   */
  updateCampaignHook(campaignId, hookId, patch) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(hookId, settings.HookIdField);
    this.#assertPlainObject(patch, 'Campaign hook patch', settings.HookUpdateKeys);

    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare(
        'SELECT * FROM campaign_hooks WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, hookId);
      if (existingRow === undefined) {
        return null;
      }
      const existing = this.#mapCampaignHook(existingRow);

      let text = existing.text;
      if (patch.text !== undefined) {
        text = this.#validateMultilineText(
          patch.text,
          settings.HookFieldNames.Text,
          settings.MaxHookTextLength,
          { allowEmpty: false },
        );
      }

      let status = existing.status;
      if (patch.status !== undefined) {
        HookStatus.label(patch.status);
        status = patch.status;
      }

      let consequence = existing.consequence;
      if (patch.consequence !== undefined) {
        consequence = this.#validateMultilineText(
          patch.consequence,
          settings.HookFieldNames.Consequence,
          settings.MaxHookConsequenceLength,
          { allowEmpty: true },
        );
      }

      let startedTurnSeq = existing.startedTurnSeq;
      let resolvedTurnSeq = existing.resolvedTurnSeq;
      if (patch.status !== undefined) {
        if (status === HookStatus.Unused) {
          startedTurnSeq = null;
          resolvedTurnSeq = null;
          if (patch.consequence === undefined) {
            consequence = settings.EmptyText;
          }
        } else if (status === HookStatus.Active) {
          resolvedTurnSeq = null;
          if (startedTurnSeq === null) {
            const maxTurnRow = this.#db.prepare(
              'SELECT COALESCE(MAX(seq), 0) AS max_seq FROM turns WHERE campaign_id = ?',
            ).get(campaignId);
            startedTurnSeq = Number(maxTurnRow.max_seq);
          }
        } else if (status === HookStatus.Resolved && resolvedTurnSeq === null) {
          const maxTurnRow = this.#db.prepare(
            'SELECT COALESCE(MAX(seq), 0) AS max_seq FROM turns WHERE campaign_id = ?',
          ).get(campaignId);
          resolvedTurnSeq = Number(maxTurnRow.max_seq);
        }
      }

      const now = new Date().toISOString();
      this.#db.prepare(
        `UPDATE campaign_hooks
         SET text = ?, status = ?, consequence = ?, started_turn_seq = ?, resolved_turn_seq = ?, updated_at = ?
         WHERE campaign_id = ? AND id = ?`,
      ).run(
        text,
        status,
        consequence,
        startedTurnSeq,
        resolvedTurnSeq,
        now,
        campaignId,
        hookId,
      );
      this.#bumpChangeSeq();
      const updatedRow = this.#db.prepare(
        'SELECT * FROM campaign_hooks WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, hookId);
      return this.#mapCampaignHook(updatedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} hookId
   * @returns {boolean}
   * @throws {RangeError}
   */
  deleteCampaignHook(campaignId, hookId) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    this.#validateNonEmptyString(hookId, settings.HookIdField);
    return this.#runTransaction(() => {
      const result = this.#db.prepare(
        'DELETE FROM campaign_hooks WHERE campaign_id = ? AND id = ?',
      ).run(campaignId, hookId);
      if (Number(result.changes) > settings.NoRows) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {Array<Record<string, unknown>>} hookRows
   * @returns {Array<object>}
   * @throws {Error}
   */
  replaceCampaignHooks(campaignId, hookRows) {
    const settings = SqliteStore.Settings;
    this.#validateNonEmptyString(campaignId, settings.CampaignIdField);
    const validatedRows = this.#validateHookRows(hookRows, 'hookRows');
    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare('SELECT id FROM campaigns WHERE id = ?').get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`Campaign not found: ${campaignId}`);
      }
      this.#replaceCampaignHooksInTx(campaignId, validatedRows);
      this.#bumpChangeSeq();
      return this.listCampaignHooks(campaignId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {{active?: boolean | null, presence?: string | null, limit?: number, after?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {TypeError | RangeError}
   */
  listEncounterNpcs(campaignId, { active = null, presence = null, limit = 25, after = null } = {}) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const settings = SqliteStore.Settings;
    if (active !== null && typeof active !== settings.BooleanType) {
      throw new TypeError(settings.SoloMessages.NpcFilterActiveType);
    }
    if (presence !== null && !EncounterNpcPresence.isValid(presence)) {
      throw new RangeError(settings.SoloMessages.NpcFilterPresenceInvalid);
    }
    if (active !== null && presence !== null) {
      throw new RangeError(settings.SoloMessages.NpcFilterMutualExclusion);
    }
    const validLimit = this.#validateLimit(limit);
    let effectivePresence = presence;
    if (effectivePresence === null && active !== null) {
      effectivePresence = active ? EncounterNpcPresence.Active : EncounterNpcPresence.Departed;
    }
    const presenceClause = effectivePresence === null ? settings.EmptyText : ' AND presence = ?';
    const filterParams = effectivePresence === null ? [campaignId] : [campaignId, effectivePresence];
    const rankExpr = settings.EncounterNpcPresenceRankSql;

    const totalRow = this.#db.prepare(
      `SELECT COUNT(*) AS total FROM encounter_npcs WHERE campaign_id = ?${presenceClause}`,
    ).get(...filterParams);

    let rows;
    if (after !== null) {
      const cursor = this.#decodeCursor(after, settings.EncounterNpcCursorKeys);
      if (
        !settings.EncounterNpcPresenceRankPattern.test(cursor.presenceRank) ||
        !settings.DigitsPattern.test(cursor.introducedTurnSeq) ||
        cursor.id.length === settings.ZeroValue
      ) {
        throw new RangeError(settings.EntryMessages.BadCursor);
      }
      const cursorPresenceRank = Number(cursor.presenceRank);
      if (
        effectivePresence !== null &&
        cursorPresenceRank !== EncounterNpcPresence.OrderRank[effectivePresence]
      ) {
        throw new RangeError(settings.EntryMessages.BadCursor);
      }
      const cursorTurnSeq = Number(cursor.introducedTurnSeq);
      rows = this.#db.prepare(
        `SELECT * FROM encounter_npcs
         WHERE campaign_id = ?${presenceClause}
           AND (
             (${rankExpr}) < ?
             OR ((${rankExpr}) = ? AND introduced_turn_seq > ?)
             OR ((${rankExpr}) = ? AND introduced_turn_seq = ? AND id > ?)
           )
         ORDER BY (${rankExpr}) DESC, introduced_turn_seq ASC, id ASC
         LIMIT ?`,
      ).all(
        ...filterParams,
        cursorPresenceRank,
        cursorPresenceRank,
        cursorTurnSeq,
        cursorPresenceRank,
        cursorTurnSeq,
        cursor.id,
        validLimit + settings.StepOne,
      );
    } else {
      rows = this.#db.prepare(
        `SELECT * FROM encounter_npcs
         WHERE campaign_id = ?${presenceClause}
         ORDER BY (${rankExpr}) DESC, introduced_turn_seq ASC, id ASC
         LIMIT ?`,
      ).all(...filterParams, validLimit + settings.StepOne);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(settings.ZeroValue, validLimit) : rows;
    const lastRow = pageRows[pageRows.length - settings.StepOne];
    const nextCursor = hasMore
      ? this.#encodeCursor({
          presenceRank: String(EncounterNpcPresence.OrderRank[lastRow.presence]),
          introducedTurnSeq: String(lastRow.introduced_turn_seq),
          id: lastRow.id,
        })
      : null;
    return {
      items: pageRows.map((row) => this.#mapEncounterNpc(row)),
      total: Number(totalRow.total),
      nextCursor,
    };
  }

  /**
   * @param {string} campaignId
   * @returns {Array<object>}
   * @throws {RangeError}
   */
  listAllEncounterNpcs(campaignId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const rankExpr = SqliteStore.Settings.EncounterNpcPresenceRankSql;
    const rows = this.#db.prepare(
      `SELECT * FROM encounter_npcs
       WHERE campaign_id = ?
       ORDER BY (${rankExpr}) DESC, introduced_turn_seq ASC, id ASC`,
    ).all(campaignId);
    return rows.map((row) => this.#mapEncounterNpc(row));
  }

  /**
   * @param {string} campaignId
   * @param {string} npcId
   * @returns {object | null}
   * @throws {RangeError}
   */
  getEncounterNpc(campaignId, npcId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(npcId, 'npcId');
    const row = this.#db.prepare(
      'SELECT * FROM encounter_npcs WHERE campaign_id = ? AND id = ?',
    ).get(campaignId, npcId);
    return row === undefined ? null : this.#mapEncounterNpc(row);
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} dto
   * @returns {object}
   * @throws {Error}
   */
  createEncounterNpc(campaignId, dto) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const settings = SqliteStore.Settings;
    this.#assertPlainObject(dto, 'Encounter NPC payload', settings.NpcCreateKeys);
    const normalizedNpc = this.#normalizeNpcCreateDto(dto);

    const npcId = randomUUID();
    const now = new Date().toISOString();

    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare(
        'SELECT scene_state_json FROM campaigns WHERE id = ?',
      ).get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`Campaign not found: ${campaignId}`);
      }
      const sceneState = this.#parseSceneState(campaignRow.scene_state_json);
      const maxTurnRow = this.#db.prepare(
        'SELECT COALESCE(MAX(seq), 0) AS max_seq FROM turns WHERE campaign_id = ?',
      ).get(campaignId);
      const introducedTurnSeq = Number(maxTurnRow.max_seq);

      const takenHandles = new Set(
        this.#db.prepare('SELECT handle FROM encounter_npcs WHERE campaign_id = ?')
          .all(campaignId)
          .map((row) => row.handle),
      );
      const handle = this.#allocateNpcHandle(normalizedNpc.baseHandle, takenHandles);

      this.#insertEncounterNpcRow({
        id: npcId,
        campaignId,
        handle,
        ...normalizedNpc,
        introducedScene: sceneState.sceneNumber,
        introducedTurnSeq,
        now,
      });
      this.#bumpChangeSeq();
      const insertedRow = this.#db.prepare('SELECT * FROM encounter_npcs WHERE id = ?').get(npcId);
      return this.#mapEncounterNpc(insertedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} npcId
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {Error}
   */
  updateEncounterNpc(campaignId, npcId, patch) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(npcId, 'npcId');
    const settings = SqliteStore.Settings;
    this.#assertPlainObject(patch, 'Encounter NPC patch', settings.NpcUpdateKeys);

    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare(
        'SELECT * FROM encounter_npcs WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, npcId);
      if (existingRow === undefined) {
        return null;
      }
      const existing = this.#mapEncounterNpc(existingRow);

      const name = patch.name === undefined
        ? existing.name
        : this.#validateNpcText(patch.name, 'name', settings.MaxNpcNameLength);
      const species = patch.species === undefined
        ? existing.species
        : this.#validateNpcText(patch.species, 'species', settings.MaxNpcFieldLength);
      const gender = patch.gender === undefined
        ? existing.gender
        : this.#validateNpcText(patch.gender, 'gender', settings.MaxNpcFieldLength);
      const age = patch.age === undefined
        ? existing.age
        : this.#validateNpcText(patch.age, 'age', settings.MaxNpcFieldLength);
      const appearance = patch.appearance === undefined
        ? existing.appearance
        : this.#validateNpcText(patch.appearance, 'appearance', settings.MaxNpcAppearanceLength);
      const role = patch.role === undefined
        ? existing.role
        : this.#validateNpcText(patch.role, 'role', settings.MaxNpcFieldLength);
      const demeanor = patch.demeanor === undefined
        ? existing.demeanor
        : this.#validateNpcText(patch.demeanor, 'demeanor', settings.MaxNpcFieldLength);
      const status = patch.status === undefined
        ? existing.status
        : this.#validateNpcText(patch.status, 'status', settings.MaxNpcStatusLength);
      const manner = patch.manner === undefined
        ? existing.manner
        : this.#validateNpcText(patch.manner, 'manner', settings.MaxNpcAppearanceLength);
      const wants = patch.wants === undefined
        ? existing.wants
        : this.#validateNpcText(patch.wants, 'wants', settings.MaxNpcAppearanceLength);
      const limit = patch.limit === undefined
        ? existing.limit
        : this.#validateNpcText(patch.limit, 'limit', settings.MaxNpcAppearanceLength);
      const knowledgeDomains = patch.knowledgeDomains === undefined
        ? existing.knowledgeDomains
        : this.#normalizeKnowledgeDomains(patch.knowledgeDomains);

      if (name.length === 0 && species.length === 0 && appearance.length === 0) {
        throw new RangeError(settings.SoloMessages.NpcIdentityRequired);
      }

      const presence = this.#resolveNpcPresenceInput({
        presence: patch.presence,
        active: patch.active,
        defaultPresence: existing.presence,
      });
      const activeFlag = presence === EncounterNpcPresence.Active
        ? settings.NpcActiveFlag
        : settings.NpcInactiveFlag;
      let leftTurnSeq = existing.leftTurnSeq;
      if (patch.presence !== undefined || patch.active !== undefined) {
        if (presence === EncounterNpcPresence.Departed) {
          if (existing.presence !== EncounterNpcPresence.Departed || leftTurnSeq === null) {
            const maxTurnRow = this.#db.prepare(settings.SelectMaxTurnSeqSql).get(campaignId);
            leftTurnSeq = Number(maxTurnRow.max_seq);
          }
        } else {
          leftTurnSeq = null;
        }
      }

      const now = new Date().toISOString();
      this.#db.prepare(
        `UPDATE encounter_npcs
         SET name = ?, species = ?, gender = ?, age = ?, appearance = ?,
             role = ?, demeanor = ?, status = ?, manner = ?, wants = ?, npc_limit = ?,
             knowledge_domains_json = ?, active = ?, presence = ?, left_turn_seq = ?, updated_at = ?
         WHERE campaign_id = ? AND id = ?`,
      ).run(
        name,
        species,
        gender,
        age,
        appearance,
        role,
        demeanor,
        status,
        manner,
        wants,
        limit,
        JSON.stringify(knowledgeDomains),
        activeFlag,
        presence,
        leftTurnSeq,
        now,
        campaignId,
        npcId,
      );
      const nextNpcLabel = name.length > settings.Zero ? name : existing.handle;
      const previousNpcLabel = existing.name.length > settings.Zero ? existing.name : existing.handle;
      if (nextNpcLabel !== previousNpcLabel) {
        this.#worldState.syncEntityLabel(campaignId, EntityRefKind.Npc, existing.handle, nextNpcLabel);
      }
      this.#bumpChangeSeq();
      const updatedRow = this.#db.prepare(
        'SELECT * FROM encounter_npcs WHERE campaign_id = ? AND id = ?',
      ).get(campaignId, npcId);
      return this.#mapEncounterNpc(updatedRow);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} npcId
   * @returns {boolean}
   * @throws {RangeError}
   */
  deleteEncounterNpc(campaignId, npcId) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(npcId, 'npcId');
    return this.#runTransaction(() => {
      const result = this.#db.prepare(
        'DELETE FROM encounter_npcs WHERE campaign_id = ? AND id = ?',
      ).run(campaignId, npcId);
      if (Number(result.changes) > 0) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {Array<Record<string, unknown>>} npcRows
   * @returns {Array<object>}
   * @throws {Error}
   */
  replaceEncounterNpcs(campaignId, npcRows) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    const validatedRows = this.#validateEncounterNpcRows(npcRows, 'npcRows');
    return this.#runTransaction(() => {
      const campaignRow = this.#db.prepare('SELECT id FROM campaigns WHERE id = ?').get(campaignId);
      if (campaignRow === undefined) {
        throw new Error(`Campaign not found: ${campaignId}`);
      }
      this.#replaceEncounterNpcsInTx(campaignId, validatedRows);
      this.#bumpChangeSeq();
      return this.listAllEncounterNpcs(campaignId);
    });
  }

  /**
   * @param {Record<string, unknown>} payload
   * @returns {{campaign: object, characters: Array<object>, glossaryCount: number, hookCount: number, encounterNpcCount: number, openingTurnCount: number, hasOpeningTurn: boolean, skippedWorldDefaultHeadings: string[]}}
   * @throws {Error}
   */
  createCampaignFromWizard(payload) {
    const settings = SqliteStore.Settings;
    this.#assertPlainObject(payload, 'Wizard payload', settings.WizardAllowedKeys);
    const worldDefault = this.#worldDefaults.requireSetKey(payload.worldDefault ?? null);
    this.#resolveWorldDefaultExplicit(
      payload[settings.WorldDefaultExplicitKey],
      worldDefault,
      payload.contentCeiling ?? settings.ProseDefaults.contentCeiling,
    );
    const worldDefaultVariants = this.#worldDefaults.requireVariants(
      worldDefault,
      payload[settings.WorldDefaultVariantsKey],
    );

    const seenSlugs = new Set();
    let playerDraft = null;
    if (payload.player !== undefined && payload.player !== null) {
      playerDraft = this.#validateWizardCharacter(payload.player, seenSlugs, settings.WizardPlayerKeys);
    }

    const rawCast = payload.cast === undefined ? [] : payload.cast;
    if (!Array.isArray(rawCast)) {
      throw new TypeError('cast must be an array.');
    }
    const castDrafts = [];
    for (const castItem of rawCast) {
      const validatedMember = this.#validateWizardCharacter(castItem, seenSlugs, settings.WizardCastKeys);
      const present = castItem.present === undefined ? true : castItem.present;
      if (typeof present !== 'boolean') {
        throw new TypeError('cast member present must be a boolean.');
      }
      const rawLorebook = castItem.lorebookEntries === undefined ? [] : castItem.lorebookEntries;
      if (!Array.isArray(rawLorebook)) {
        throw new TypeError('cast member lorebookEntries must be an array.');
      }
      const rawPresets = castItem.presetRelationships === undefined ? [] : castItem.presetRelationships;
      let presetRelationships = [...CharacterTemplate.validatePresetRelationships(rawPresets)];
      let convertedLegacyRelationship = false;
      const lorebookEntries = [];
      for (const entry of rawLorebook) {
        this.#assertPlainObject(entry, 'Lorebook entry', settings.WizardLorebookEntryKeys);
        if (entry.kind === EntryKind.Relationship) {
          if (typeof entry.about !== settings.StringType) {
            throw new TypeError(CardEntryRules.Settings.Messages.notString(CardEntryRules.Settings.AboutField));
          }
          const aboutProblem = CardEntryRules.findAboutProblem(entry.about);
          if (aboutProblem !== null) {
            throw new RangeError(aboutProblem);
          }
          const bondText = CardEntryRules.checkText(entry.text);
          presetRelationships.push({
            toLabel: entry.about.trim(),
            bond: bondText,
            temperature: settings.EmptyText,
            visibility: WorldStateVisibility.Hidden,
            pinned: true,
            facets: [],
            milestones: [],
          });
          convertedLegacyRelationship = true;
        } else {
          lorebookEntries.push({
            kind: entry.kind,
            about: entry.about,
            text: entry.text,
          });
        }
      }
      if (convertedLegacyRelationship) {
        presetRelationships = [...CharacterTemplate.validatePresetRelationships(presetRelationships)];
      }
      castDrafts.push({
        characterDto: validatedMember,
        present,
        lorebookEntries,
        presetRelationships,
      });
    }

    const rawGlossary = payload.glossary === undefined ? [] : payload.glossary;
    if (!Array.isArray(rawGlossary)) {
      throw new TypeError('glossary must be an array.');
    }

    const rawHooks = payload.hooks === undefined ? [] : payload.hooks;
    if (!Array.isArray(rawHooks)) {
      throw new TypeError(settings.HookMessages.HooksArrayType);
    }
    const seenHookTexts = new Set();
    const hookDrafts = [];
    for (const rawHook of rawHooks) {
      let rawText;
      if (typeof rawHook === 'string') {
        rawText = rawHook;
      } else if (CharacterCard.isPlainObject(rawHook)) {
        this.#assertPlainObject(rawHook, 'Wizard hook', settings.WizardHookKeys);
        rawText = rawHook.text;
      } else {
        throw new TypeError(settings.HookMessages.HookItemType);
      }
      const cleanText = this.#validateMultilineText(
        rawText,
        settings.HookFieldNames.Text,
        settings.MaxHookTextLength,
        { allowEmpty: true },
      );
      if (cleanText.length === settings.ZeroValue) {
        continue;
      }
      const foldedHook = cleanText.toLowerCase();
      if (seenHookTexts.has(foldedHook)) {
        continue;
      }
      seenHookTexts.add(foldedHook);
      hookDrafts.push(cleanText);
    }
    if (hookDrafts.length > settings.MaxHooksPerCampaign) {
      throw new RangeError(settings.HookMessages.CapReached);
    }

    let trimmedOpening = '';
    if (payload.openingMessage !== undefined && payload.openingMessage !== null) {
      if (typeof payload.openingMessage !== 'string') {
        throw new TypeError('openingMessage must be a string or null.');
      }
      trimmedOpening = payload.openingMessage.trim();
    }

    const rawOpeningTurns = payload.openingTurns === undefined ? [] : payload.openingTurns;
    if (!Array.isArray(rawOpeningTurns)) {
      throw new TypeError('openingTurns must be an array.');
    }
    if (rawOpeningTurns.length > settings.MaxWizardOpeningTurns) {
      throw new RangeError(settings.SoloMessages.OpeningTurnsLimit);
    }
    const openingTurnDrafts = [];
    for (const turnItem of rawOpeningTurns) {
      this.#assertPlainObject(turnItem, 'Wizard opening turn', settings.WizardOpeningTurnKeys);
      TurnRole.label(turnItem.role);
      if (typeof turnItem.text !== 'string') {
        throw new TypeError('openingTurns text must be a string.');
      }
      openingTurnDrafts.push({
        role: turnItem.role,
        text: turnItem.text,
      });
    }

    if (trimmedOpening.length > 0 && openingTurnDrafts.length > 0) {
      throw new RangeError(settings.SoloMessages.OpeningExclusive);
    }

    const rawOpeningNpcs = payload.openingEncounterNpcs === undefined ? [] : payload.openingEncounterNpcs;
    if (!Array.isArray(rawOpeningNpcs)) {
      throw new TypeError('openingEncounterNpcs must be an array.');
    }
    if (rawOpeningNpcs.length > settings.MaxWizardOpeningNpcs) {
      throw new RangeError(settings.SoloMessages.OpeningNpcsLimit);
    }
    const effectiveCampaignType = payload.campaignType === undefined ? CampaignType.Ensemble : payload.campaignType;
    CampaignType.label(effectiveCampaignType);
    const openingNpcDrafts = [];
    for (const npcItem of rawOpeningNpcs) {
      this.#assertPlainObject(npcItem, 'Wizard opening encounter NPC', settings.WizardOpeningNpcKeys);
      openingNpcDrafts.push(this.#normalizeNpcCreateDto(npcItem));
    }

    let ruleSwitches = undefined;
    if (payload.ruleToggles !== undefined) {
      const validatedToggles = WorldTemplate.validateRuleToggles(payload.ruleToggles, {
        ruleDefaults: this.#ruleDefaults,
        fieldLabel: settings.WizardRuleTogglesField,
      });
      ruleSwitches = Object.fromEntries(
        validatedToggles.map((toggle) => [toggle.ruleId, toggle.enabled]),
      );
    }

    let draftId = null;
    if (payload.draftId !== undefined && payload.draftId !== null) {
      if (typeof payload.draftId !== settings.StringType) {
        throw new TypeError(settings.WizardDraftIdTypeError);
      }
      if (settings.WizardDraftIdControlPattern.test(payload.draftId)) {
        throw new RangeError(settings.WizardDraftIdControlError);
      }
      const trimmedDraftId = payload.draftId.trim();
      if (trimmedDraftId.length === settings.ZeroValue) {
        throw new RangeError(settings.WizardDraftIdEmptyError);
      }
      draftId = trimmedDraftId;
    }

    const campaignDto = { title: payload.title };
    for (const campaignField of settings.WizardCampaignFields) {
      if (payload[campaignField] !== undefined) {
        campaignDto[campaignField] = payload[campaignField];
      }
    }
    if (ruleSwitches !== undefined) {
      campaignDto.ruleSwitches = ruleSwitches;
    }

    return this.#runTransaction(() => {
      const createdCampaign = this.createCampaign(campaignDto, { copyWorldDefaults: false });
      if (
        createdCampaign.sceneState.presentIds.length > 0 ||
        createdCampaign.sceneState.remoteIds.length > 0
      ) {
        throw new RangeError(settings.SoloMessages.WizardSceneIdsNotAllowed);
      }
      const campaignId = createdCampaign.id;
      const characters = [];
      const deferredHiddenFeatureRefs = [];
      const presentSet = new Set(createdCampaign.sceneState.presentIds);
      let playerCharacterId = null;
      let createdPlayer = null;
      const createdCast = [];

      if (playerDraft !== null) {
        const strippedPlayer = this.#stripWizardHiddenFeatureRefs(playerDraft);
        createdPlayer = this.#copyTemplateAvatarIfPresent(
          campaignId,
          this.createCharacter(campaignId, {
            ...strippedPlayer.characterDto,
            isPlayer: true,
          }),
        );
        characters.push(createdPlayer);
        deferredHiddenFeatureRefs.push({
          character: createdPlayer,
          rawSubjectKnowers: strippedPlayer.rawSubjectKnowers,
          rawKnowerSubjects: strippedPlayer.rawKnowerSubjects,
        });
        playerCharacterId = createdPlayer.id;
        presentSet.add(createdPlayer.id);
      }

      const castRecords = [];
      for (const memberDraft of castDrafts) {
        this.assertUniqueCharacterName(campaignId, memberDraft.characterDto.name);
        const strippedMember = this.#stripWizardHiddenFeatureRefs(memberDraft.characterDto);
        const castCharacter = this.#copyTemplateAvatarIfPresent(
          campaignId,
          this.createCharacter(campaignId, {
            ...strippedMember.characterDto,
            isPlayer: false,
          }),
        );
        characters.push(castCharacter);
        createdCast.push(castCharacter);
        deferredHiddenFeatureRefs.push({
          character: castCharacter,
          rawSubjectKnowers: strippedMember.rawSubjectKnowers,
          rawKnowerSubjects: strippedMember.rawKnowerSubjects,
        });
        if (memberDraft.present) {
          presentSet.add(castCharacter.id);
        }
        castRecords.push({
          character: castCharacter,
          lorebookEntries: memberDraft.lorebookEntries,
          presetRelationships: memberDraft.presetRelationships,
        });
      }

      const characterLookup = new Map();
      for (const createdCharacter of characters) {
        characterLookup.set(createdCharacter.id, createdCharacter.id);
        characterLookup.set(createdCharacter.slug.trim().toLowerCase(), createdCharacter.id);
      }

      const insertIgnoreHiddenKnowerStmt = this.#db.prepare(settings.InsertIgnoreHiddenKnowerSql);
      for (const deferredRef of deferredHiddenFeatureRefs) {
        if (deferredRef.rawSubjectKnowers.length > settings.ZeroValue) {
          const resolvedKnowers = this.#resolveWizardCharacterIds(deferredRef.rawSubjectKnowers, characterLookup);
          for (const knowerId of resolvedKnowers) {
            if (knowerId !== deferredRef.character.id) {
              insertIgnoreHiddenKnowerStmt.run(deferredRef.character.id, knowerId);
            }
          }
        }
        if (deferredRef.rawKnowerSubjects.length > settings.ZeroValue) {
          const resolvedSubjects = this.#resolveWizardCharacterIds(deferredRef.rawKnowerSubjects, characterLookup);
          for (const subjectId of resolvedSubjects) {
            if (subjectId === deferredRef.character.id) {
              throw new RangeError(settings.RelationMessages.SelfHiddenFeatureKnower);
            }
            insertIgnoreHiddenKnowerStmt.run(subjectId, deferredRef.character.id);
          }
        }
      }

      const nextPresentIds = [...presentSet];
      const nextRemoteIds = createdCampaign.sceneState.remoteIds.filter((remoteId) => !presentSet.has(remoteId));
      const campaignPatch = {
        sceneState: {
          ...createdCampaign.sceneState,
          presentIds: nextPresentIds,
          remoteIds: nextRemoteIds,
        },
      };
      if (playerCharacterId !== null) {
        campaignPatch.playerCharacterId = playerCharacterId;
      }
      const updatedCampaign = this.updateCampaign(campaignId, campaignPatch);

      const presetEntityContext = {
        characters: characters.map((createdCharacter) => ({
          id: createdCharacter.id,
          name: createdCharacter.name,
          slug: createdCharacter.slug,
          aliases: createdCharacter.aliases,
        })),
        encounterNpcs: [],
        subjects: [],
      };
      for (const castRecord of castRecords) {
        for (const lorebookEntry of castRecord.lorebookEntries) {
          this.createCardEntry(campaignId, castRecord.character.id, lorebookEntry);
        }
        const fromKnower = Object.freeze({
          knowerKind: EntityRefKind.Character,
          knowerRef: castRecord.character.id,
          knowerLabel: castRecord.character.name,
        });
        const seenPairKeys = new Set();
        for (const preset of castRecord.presetRelationships) {
          const toEntity = WorldStateEntityResolver.resolveEntity(preset.toLabel, presetEntityContext);
          const pairKey = `${toEntity.kind}${WorldStateStore.Settings.Colon}${toEntity.ref}`;
          if (seenPairKeys.has(pairKey)) {
            throw new RangeError(settings.RelationMessages.DuplicatePresetTarget);
          }
          seenPairKeys.add(pairKey);
          const presetPinned = preset.pinned === undefined ? true : preset.pinned;
          const presetVisibility = preset.visibility ?? WorldStateVisibility.Hidden;
          const savedRoot = this.#worldState.upsertRelationship(campaignId, {
            fromKind: EntityRefKind.Character,
            fromRef: castRecord.character.id,
            fromLabel: castRecord.character.name,
            toKind: toEntity.kind,
            toRef: toEntity.ref,
            toLabel: toEntity.label,
            bond: preset.bond,
            temperature: preset.temperature ?? settings.EmptyText,
            visibility: presetVisibility,
            pinned: presetPinned,
            knowers: [fromKnower],
          });
          if (Array.isArray(preset.facets)) {
            for (const facet of preset.facets) {
              this.#worldState.createFacet(campaignId, savedRoot.id, {
                kind: facet.kind,
                text: facet.text,
                strength: facet.strength ?? RelationshipFacetStrength.Steady,
                visibility: facet.visibility ?? WorldStateVisibility.Hidden,
                pinned: facet.pinned === undefined ? presetPinned : facet.pinned,
                knowers: [fromKnower],
              });
            }
          }
          if (Array.isArray(preset.milestones)) {
            for (const milestone of preset.milestones) {
              this.#worldState.createMilestone(campaignId, savedRoot.id, {
                summary: milestone.summary,
                weight: milestone.weight ?? RelationshipMilestoneWeight.Core,
                day: milestone.day ?? null,
                sceneNumber: milestone.sceneNumber ?? null,
                turnSeq: milestone.turnSeq ?? null,
                visibility: milestone.visibility ?? WorldStateVisibility.Hidden,
                pinned: milestone.pinned === undefined ? presetPinned : milestone.pinned,
                knowers: [fromKnower],
              });
            }
          }
        }
      }

      for (const glossaryItem of rawGlossary) {
        if (CharacterCard.isPlainObject(glossaryItem) && glossaryItem.knownBy !== undefined) {
          const normalizedKnownBy = this.#normalizeKnownBy(glossaryItem.knownBy);
          const resolvedKnownBy = this.#resolveWizardCharacterIds(normalizedKnownBy, characterLookup);
          this.createGlossaryEntry(campaignId, {
            ...glossaryItem,
            knownBy: resolvedKnownBy,
          });
        } else {
          this.createGlossaryEntry(campaignId, glossaryItem);
        }
      }

      const skippedWorldDefaultHeadings = worldDefault === null
        ? []
        : this.#copyWorldDefaultHeadings(
          campaignId,
          worldDefault,
          worldDefaultVariants,
          createdCampaign.worldDefaultExplicit,
        ).skippedWorldDefaultHeadings;
      let wizardSceneState = updatedCampaign.sceneState;
      if (payload.streetLifePools === undefined && worldDefault !== null) {
        const defaultPools = this.#worldDefaults.setByKey(worldDefault).poolsFor(createdCampaign.worldDefaultExplicit);
        wizardSceneState = this.#clearMismatchedCampaignSceneState(wizardSceneState, defaultPools);
        this.#db.prepare(settings.UpdateCampaignStreetLifePoolsSql).run(
          JSON.stringify(defaultPools),
          JSON.stringify(wizardSceneState),
          new Date().toISOString(),
          campaignId,
        );
      }

      for (const hookText of hookDrafts) {
        this.createCampaignHook(campaignId, { text: hookText });
      }

      const openingTurnCount = openingTurnDrafts.length > 0
        ? openingTurnDrafts.length
        : (trimmedOpening.length > 0 ? 1 : 0);

      if (openingNpcDrafts.length > 0) {
        const npcTimestamp = new Date().toISOString();
        const introducedTurnSeq = openingTurnCount > 0 ? settings.FirstSeq : 0;
        const takenHandles = new Set();
        for (const npcDraft of openingNpcDrafts) {
          const handle = this.#allocateNpcHandle(npcDraft.baseHandle, takenHandles);
          this.#insertEncounterNpcRow({
            id: randomUUID(),
            campaignId,
            handle,
            ...npcDraft,
            introducedScene: wizardSceneState.sceneNumber,
            introducedTurnSeq,
            now: npcTimestamp,
          });
        }
      }
      const initialEncounterNpcs = openingNpcDrafts.length > 0 ? this.listAllEncounterNpcs(campaignId) : [];

      let finalCampaign = updatedCampaign;
      const isSolo = updatedCampaign.campaignType === CampaignType.Solo;
      const sceneJson = JSON.stringify(wizardSceneState);
      const witnessIds = wizardSceneState.presentIds;
      const witnessIdsJson = JSON.stringify(witnessIds);

      if (openingTurnDrafts.length > 0) {
        const insertTurnStmt = this.#db.prepare(
          `INSERT INTO turns (
            id, campaign_id, seq, role, mode, raw_text, ooc_nudge, scene_number,
            witness_ids_json, scene_state_before_json, scene_state_after_json,
            encounter_npcs_before_json, hooks_before_json, director_plan_json, truncated, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        const insertBeatStmt = this.#db.prepare(
          `INSERT INTO beats (
            id, turn_id, seq, speaker_type, character_id, speaker_name,
            text, witness_ids_json, mind_packet_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        const userNpcsBeforeJson = isSolo ? JSON.stringify(initialEncounterNpcs) : null;

        for (let turnIndex = 0; turnIndex < openingTurnDrafts.length; turnIndex += 1) {
          const turnDraft = openingTurnDrafts[turnIndex];
          const seq = turnIndex + 1;
          const parsedTurn = OpeningTurnParser.parse({
            role: turnDraft.role,
            text: turnDraft.text,
            player: createdPlayer,
            cast: createdCast,
            openingEncounterNpcs: initialEncounterNpcs,
            witnessIds,
          });
          const turnNow = new Date().toISOString();

          if (parsedTurn.role === TurnRole.Assistant) {
            const assistantNpcsBeforeJson = isSolo && seq === settings.FirstSeq
              ? settings.EmptyJsonArray
              : null;
            this.#storeAssistantTurn({
              campaignId,
              turnId: randomUUID(),
              seq,
              validated: {
                mode: parsedTurn.mode,
                rawText: parsedTurn.rawText,
                oocNudge: null,
                sceneNumber: updatedCampaign.sceneState.sceneNumber,
                witnessIds,
                directorPlan: null,
                truncated: false,
                beats: parsedTurn.beats,
              },
              sceneBeforeJson: sceneJson,
              sceneAfterJson: sceneJson,
              encounterNpcsBeforeJson: assistantNpcsBeforeJson,
              hooksBeforeJson: null,
              spendIds: [],
              now: turnNow,
            });
          } else {
            const userTurnId = randomUUID();
            insertTurnStmt.run(
              userTurnId,
              campaignId,
              seq,
              TurnRole.User,
              parsedTurn.mode,
              parsedTurn.rawText,
              null,
              updatedCampaign.sceneState.sceneNumber,
              witnessIdsJson,
              sceneJson,
              sceneJson,
              userNpcsBeforeJson,
              null,
              null,
              0,
              turnNow,
            );
            for (let beatIndex = 0; beatIndex < parsedTurn.beats.length; beatIndex += 1) {
              const beat = parsedTurn.beats[beatIndex];
              insertBeatStmt.run(
                randomUUID(),
                userTurnId,
                beatIndex + 1,
                beat.speakerType,
                beat.characterId,
                beat.speakerName,
                beat.text,
                JSON.stringify(beat.witnessIds),
                null,
              );
            }
          }
        }
        this.#bumpChangeSeq();
        finalCampaign = this.getCampaign(campaignId);
      } else if (trimmedOpening.length > 0) {
        const now = new Date().toISOString();
        const openingNpcsBeforeJson = isSolo ? settings.EmptyJsonArray : null;
        this.#storeAssistantTurn({
          campaignId,
          turnId: randomUUID(),
          seq: settings.FirstSeq,
          validated: {
            mode: TurnMode.Narrator,
            rawText: trimmedOpening,
            oocNudge: null,
            sceneNumber: updatedCampaign.sceneState.sceneNumber,
            witnessIds,
            directorPlan: null,
            truncated: false,
            beats: [
              {
                speakerType: SpeakerType.Narrator,
                characterId: null,
                speakerName: settings.NarratorSpeakerName,
                text: trimmedOpening,
                witnessIds,
                mindPacket: null,
              },
            ],
          },
          sceneBeforeJson: sceneJson,
          sceneAfterJson: sceneJson,
          encounterNpcsBeforeJson: openingNpcsBeforeJson,
          hooksBeforeJson: null,
          spendIds: [],
          now,
        });
        this.#bumpChangeSeq();
        finalCampaign = this.getCampaign(campaignId);
      } else if (openingNpcDrafts.length > 0) {
        this.#bumpChangeSeq();
      }

      if (draftId !== null) {
        this.#db.prepare(settings.DeleteBuilderDraftSql).run(draftId);
      }

      if (payload.streetLifePools === undefined && worldDefault !== null) {
        finalCampaign = this.getCampaign(campaignId);
      }

      const hydratedById = new Map(
        this.#mapCharacters(
          this.#db.prepare(`${settings.CharacterSelectFromSql} WHERE c.campaign_id = ?`).all(campaignId),
        ).map((character) => [character.id, character]),
      );
      const hydratedCharacters = characters.map((character) => hydratedById.get(character.id));

      return {
        campaign: finalCampaign,
        characters: hydratedCharacters,
        glossaryCount: rawGlossary.length,
        hookCount: hookDrafts.length,
        encounterNpcCount: initialEncounterNpcs.length,
        openingTurnCount,
        hasOpeningTurn: openingTurnCount > 0,
        skippedWorldDefaultHeadings,
      };
    });
  }

  /**
   * @param {{limit?: number, after?: string | null, q?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  listWorldTemplates(options = {}) {
    return this.#libraryStore.listWorldTemplates(options);
  }

  /**
   * @param {string} id
   * @returns {object | null}
   * @throws {RangeError | SyntaxError}
   */
  getWorldTemplate(id) {
    return this.#libraryStore.getWorldTemplate(id);
  }

  /**
   * @param {Record<string, unknown>} input
   * @returns {object}
   * @throws {TypeError | RangeError | ConflictError}
   */
  createWorldTemplate(input) {
    return this.#libraryStore.createWorldTemplate(input);
  }

  /**
   * @param {string} id
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  updateWorldTemplate(id, patch) {
    return this.#libraryStore.updateWorldTemplate(id, patch);
  }

  /**
   * @param {string} id
   * @returns {boolean}
   * @throws {RangeError}
   */
  deleteWorldTemplate(id) {
    return this.#libraryStore.deleteWorldTemplate(id);
  }

  /**
   * @param {string} id
   * @param {{name?: string}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  duplicateWorldTemplate(id, options = {}) {
    return this.#libraryStore.duplicateWorldTemplate(id, options);
  }

  /**
   * @param {{builtinKey?: string | null, overwriteExisting?: boolean}} [options]
   * @returns {{restoredIds: Array<string>, skippedKeys: Array<string>}}
   * @throws {TypeError | RangeError | Error}
   */
  restoreStarterWorldTemplates(options = {}) {
    return this.#libraryStore.restoreStarterWorldTemplates(options);
  }

  /**
   * @param {string} campaignId
   * @param {{name: string, description?: string, tags?: ReadonlyArray<string>, includeEncounters?: boolean, includeRules?: boolean}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  saveWorldTemplateFromCampaign(campaignId, options = {}) {
    return this.#libraryStore.saveWorldTemplateFromCampaign(campaignId, options);
  }

  /**
   * @param {{role?: string | null, limit?: number, after?: string | null, q?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  listCharacterTemplates(options = {}) {
    return this.#libraryStore.listCharacterTemplates(options);
  }

  /**
   * @param {string} id
   * @returns {object | null}
   * @throws {RangeError | SyntaxError}
   */
  getCharacterTemplate(id) {
    return this.#libraryStore.getCharacterTemplate(id);
  }

  /**
   * @param {Record<string, unknown>} input
   * @returns {object}
   * @throws {TypeError | RangeError}
   */
  createCharacterTemplate(input) {
    return this.#libraryStore.createCharacterTemplate(input);
  }

  /**
   * @param {string} id
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  updateCharacterTemplate(id, patch) {
    return this.#libraryStore.updateCharacterTemplate(id, patch);
  }

  /**
   * @param {string} id
   * @returns {boolean}
   * @throws {RangeError}
   */
  deleteCharacterTemplate(id) {
    return this.#libraryStore.deleteCharacterTemplate(id);
  }

  /**
   * @param {string} id
   * @param {{label?: string, role?: string}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  duplicateCharacterTemplate(id, options = {}) {
    return this.#libraryStore.duplicateCharacterTemplate(id, options);
  }

  /**
   * @param {string} templateId
   * @returns {{templateId: string, mimeType: string, imageBlob: Buffer, prompt: string, updatedAt: string} | null}
   * @throws {RangeError}
   */
  getCharacterTemplateAvatar(templateId) {
    return this.#libraryStore.getCharacterTemplateAvatar(templateId);
  }

  /**
   * @param {string} templateId
   * @param {{mimeType: string, imageBlob: Buffer | Uint8Array, prompt?: string}} payload
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  upsertCharacterTemplateAvatar(templateId, payload) {
    return this.#libraryStore.upsertCharacterTemplateAvatar(templateId, payload);
  }

  /**
   * @param {string} templateId
   * @returns {object | null}
   * @throws {RangeError}
   */
  deleteCharacterTemplateAvatar(templateId) {
    return this.#libraryStore.deleteCharacterTemplateAvatar(templateId);
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{label?: string, role?: string | null}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  saveCharacterTemplateFromCampaign(campaignId, characterId, options = {}) {
    return this.#libraryStore.saveCharacterTemplateFromCampaign(campaignId, characterId, options);
  }

  /**
   * @param {{limit?: number, after?: string | null, q?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  listBuilderDrafts(options = {}) {
    return this.#builderDraftStore.listBuilderDrafts(options);
  }

  /**
   * @param {string} id
   * @returns {object | null}
   * @throws {RangeError | SyntaxError}
   */
  getBuilderDraft(id) {
    return this.#builderDraftStore.getBuilderDraft(id);
  }

  /**
   * @param {Record<string, unknown>} [input]
   * @returns {object}
   * @throws {TypeError | RangeError}
   */
  createBuilderDraft(input = {}) {
    return this.#builderDraftStore.createBuilderDraft(input);
  }

  /**
   * @param {string} id
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  updateBuilderDraft(id, patch) {
    return this.#builderDraftStore.updateBuilderDraft(id, patch);
  }

  /**
   * @param {string} id
   * @param {{title?: string}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  duplicateBuilderDraft(id, options = {}) {
    return this.#builderDraftStore.duplicateBuilderDraft(id, options);
  }

  /**
   * @param {string} id
   * @returns {boolean}
   * @throws {RangeError}
   */
  deleteBuilderDraft(id) {
    return this.#builderDraftStore.deleteBuilderDraft(id);
  }

  /**
   * @template ResultType
   * @param {() => ResultType} operation
   * @returns {ResultType}
   * @throws {Error}
   */
  runTransaction(operation) {
    if (typeof operation !== 'function') {
      throw new TypeError('runTransaction operation must be a function.');
    }
    return this.#runTransaction(operation);
  }

  /**
   * @template ResultType
   * @param {() => ResultType} operation
   * @returns {ResultType}
   * @throws {Error}
   */
  #runTransaction(operation) {
    if (this.#transactionDepth === SqliteStore.Settings.Zero) {
      this.#db.exec(SqliteStore.Settings.BeginImmediateSql);
      this.#transactionDepth = SqliteStore.Settings.One;
      this.#txBumpStack.push(false);
      let committed = false;
      let bumped = false;
      let result;
      try {
        result = operation();
        if (
          result !== null &&
          (typeof result === SqliteStore.Settings.ObjectType || typeof result === SqliteStore.Settings.FunctionType) &&
          typeof result[SqliteStore.Settings.ThenMethod] === SqliteStore.Settings.FunctionType
        ) {
          throw new TypeError(SqliteStore.Settings.TransactionSyncError);
        }
        this.#db.exec(SqliteStore.Settings.CommitSql);
        committed = true;
      } catch (error) {
        if (this.#db.isTransaction) {
          this.#db.exec(SqliteStore.Settings.RollbackSql);
        }
        throw error;
      } finally {
        bumped = Boolean(this.#txBumpStack.pop());
        this.#transactionDepth = SqliteStore.Settings.Zero;
      }
      if (committed && bumped) {
        this.#notifyChange();
      }
      return result;
    }

    const savepointName = `${SqliteStore.Settings.SavepointPrefix}${this.#transactionDepth}`;
    this.#db.exec(`${SqliteStore.Settings.SavepointSqlPrefix}${savepointName}`);
    this.#transactionDepth += SqliteStore.Settings.One;
    this.#txBumpStack.push(false);
    let released = false;
    try {
      const result = operation();
      if (
        result !== null &&
        (typeof result === SqliteStore.Settings.ObjectType || typeof result === SqliteStore.Settings.FunctionType) &&
        typeof result[SqliteStore.Settings.ThenMethod] === SqliteStore.Settings.FunctionType
      ) {
        throw new TypeError(SqliteStore.Settings.TransactionSyncError);
      }
      this.#db.exec(`${SqliteStore.Settings.ReleaseSavepointPrefix}${savepointName}`);
      released = true;
      return result;
    } catch (error) {
      if (this.#db.isTransaction) {
        this.#db.exec(`${SqliteStore.Settings.RollbackToSavepointPrefix}${savepointName}`);
        this.#db.exec(`${SqliteStore.Settings.ReleaseSavepointPrefix}${savepointName}`);
      }
      throw error;
    } finally {
      const childBumped = Boolean(this.#txBumpStack.pop());
      this.#transactionDepth -= SqliteStore.Settings.One;
      if (released && childBumped && this.#txBumpStack.length > SqliteStore.Settings.Zero) {
        this.#txBumpStack[this.#txBumpStack.length - SqliteStore.Settings.One] = true;
      }
    }
  }

  /**
   * @returns {void}
   */
  #bumpChangeSeq() {
    this.#db.prepare(SqliteStore.Settings.BumpChangeSeqSql).run();
    if (this.#txBumpStack.length > SqliteStore.Settings.Zero) {
      this.#txBumpStack[this.#txBumpStack.length - SqliteStore.Settings.One] = true;
    } else {
      this.#notifyChange();
    }
  }

  /**
   * @returns {void}
   */
  #notifyChange() {
    if (this.#onChange !== null) {
      this.#onChange(this.getLocalChangeSeq());
    }
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  #isNonBlankString(value) {
    return typeof value === SqliteStore.Settings.StringType && value.trim().length > SqliteStore.Settings.Zero;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {void}
   * @throws {RangeError}
   */
  #validateNonEmptyString(value, fieldName) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new RangeError(`${fieldName} must be a non-empty string.`);
    }
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {void}
   * @throws {RangeError}
   */
  #validateNonNegativeInt(value, fieldName) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`${fieldName} must be a non-negative integer.`);
    }
  }

  /**
   * @param {string} campaignId
   * @param {string} name
   * @param {string | null} [excludeCharacterId]
   * @returns {void}
   * @throws {RangeError | ConflictError}
   */
  assertUniqueCharacterName(campaignId, name, excludeCharacterId = null) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(name, 'name');
    const trimmedName = name.trim();
    if (excludeCharacterId !== null) {
      this.#validateNonEmptyString(excludeCharacterId, 'excludeCharacterId');
    }
    const campaignRow = this.#db.prepare('SELECT title FROM campaigns WHERE id = ?').get(campaignId);
    if (campaignRow === undefined) {
      return;
    }
    const existingRow = excludeCharacterId === null
      ? this.#db.prepare(
          'SELECT 1 FROM characters WHERE campaign_id = ? AND trim(name) = ? LIMIT 1',
        ).get(campaignId, trimmedName)
      : this.#db.prepare(
          'SELECT 1 FROM characters WHERE campaign_id = ? AND id != ? AND trim(name) = ? LIMIT 1',
        ).get(campaignId, excludeCharacterId, trimmedName);
    if (existingRow !== undefined) {
      throw new ConflictError(`A character named ${trimmedName} already exists in ${campaignRow.title}.`);
    }
  }

  /**
   * @param {unknown} slug
   * @returns {void}
   * @throws {RangeError}
   */
  #validateSlug(slug) {
    if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,47}$/.test(slug)) {
      throw new RangeError(`Invalid character slug: ${String(slug)}`);
    }
  }

  /**
   * @param {unknown} beat
   * @param {string} owner
   * @param {Array<string>} defaultWitnessIds
   * @returns {{speakerType: string, characterId: string | null, speakerName: string, text: string, witnessIds: Array<string>, sceneLine: boolean}}
   * @throws {TypeError | RangeError}
   */
  #validateTurnBeat(beat, owner, defaultWitnessIds) {
    if (beat === null || typeof beat !== 'object') {
      throw new TypeError(`Each ${owner} beat must be an object.`);
    }
    SpeakerType.label(beat.speakerType);
    if (beat.characterId !== undefined && beat.characterId !== null) {
      this.#validateNonEmptyString(beat.characterId, 'beat.characterId');
    }
    this.#validateNonEmptyString(beat.speakerName, 'beat.speakerName');
    if (typeof beat.text !== 'string') {
      throw new TypeError('beat.text must be a string.');
    }
    return {
      speakerType: beat.speakerType,
      characterId: beat.characterId === undefined ? null : beat.characterId,
      speakerName: beat.speakerName.trim(),
      text: beat.text,
      witnessIds: beat.witnessIds === undefined
        ? defaultWitnessIds
        : this.#validateStringArray(beat.witnessIds, 'beat.witnessIds'),
      sceneLine: this.#validateSceneLine(beat.sceneLine, SqliteStore.Settings.SceneLineFields.Beat),
    };
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {boolean}
   * @throws {TypeError}
   */
  #validateSceneLine(value, fieldName) {
    const settings = SqliteStore.Settings;
    if (value === undefined) {
      return false;
    }
    if (typeof value !== settings.BooleanType) {
      throw new TypeError(`${fieldName}${settings.SceneLineTypeSuffix}`);
    }
    return value;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {Array<string>}
   * @throws {TypeError}
   */
  #validateStringArray(value, fieldName) {
    if (!Array.isArray(value)) {
      throw new TypeError(`${fieldName} must be an array of strings.`);
    }
    const result = [];
    for (const entry of value) {
      if (typeof entry !== 'string') {
        throw new TypeError(`${fieldName} must contain only strings.`);
      }
      result.push(entry);
    }
    return result;
  }

  /**
   * @param {unknown} limit
   * @returns {number}
   * @throws {RangeError}
   */
  #validateLimit(limit) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw new RangeError(`limit must be an integer between 1 and 50: ${String(limit)}`);
    }
    return limit;
  }

  /**
   * @param {Record<string, string>} payload
   * @returns {string}
   */
  #encodeCursor(payload) {
    return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  }

  /**
   * @param {string} cursor
   * @param {Array<string>} requiredKeys
   * @returns {Record<string, string>}
   * @throws {RangeError}
   */
  #decodeCursor(cursor, requiredKeys) {
    if (typeof cursor !== 'string' || cursor.length === 0) {
      throw new RangeError('Cursor must be a non-empty string.');
    }
    let decoded;
    try {
      decoded = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    } catch {
      throw new RangeError('Invalid pagination cursor.');
    }
    if (decoded === null || typeof decoded !== 'object' || Array.isArray(decoded)) {
      throw new RangeError('Invalid pagination cursor.');
    }
    for (const requiredKey of requiredKeys) {
      if (typeof decoded[requiredKey] !== 'string') {
        throw new RangeError(`Invalid pagination cursor field: ${requiredKey}`);
      }
    }
    return decoded;
  }

  /**
   * @param {unknown} input
   * @param {Record<string, unknown> | null} baseState
   * @param {boolean} [allowNestedFlashback]
   * @returns {{sceneNumber: number, day: number, timeLabel: string, slotMinutes: number, dayOfWeek: string | null, location: string, sceneType: string, busyLevel: string | null, setting: string | null, placeType: string | null, dealtStreetLife: ReadonlyArray<string>, ambienceDeck: ReadonlyArray<string>, lastTurnAmbience: ReadonlyArray<string>, facts: ReadonlyArray<{key: string, text: string}>, presentIds: Array<string>, remoteIds: Array<string>, offscreenNotes: Record<string, string>, activeWalkOns: Array<string>, style: string, pinnedStyle: string | null, flashback: object | null}}
   * @throws {Error}
   */
  #normalizeSceneState(input, baseState, allowNestedFlashback = true) {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
      throw new TypeError('sceneState must be a plain object.');
    }
    const merged = baseState === null ? input : { ...baseState, ...input };
    if (!Number.isInteger(merged.sceneNumber) || merged.sceneNumber < 1) {
      throw new RangeError('sceneState.sceneNumber must be a positive integer.');
    }
    if (!Number.isInteger(merged.day) || merged.day < 1) {
      throw new RangeError('sceneState.day must be a positive integer.');
    }
    if (typeof merged.timeLabel !== 'string') {
      throw new TypeError('sceneState.timeLabel must be a string.');
    }
    if (typeof merged.location !== 'string') {
      throw new TypeError('sceneState.location must be a string.');
    }
    SceneType.label(merged.sceneType);

    const normalizedTimeOfDay = TimeOfDay.fromText(merged.timeLabel);
    const normalizedTimeLabel = TimeOfDay.label(normalizedTimeOfDay);
    const slotDuration = Clock.slotDurationMinutes(normalizedTimeOfDay);
    const timeLabelEdited = baseState !== null &&
      input.timeLabel !== undefined &&
      input.slotMinutes === undefined &&
      TimeOfDay.fromText(input.timeLabel) !== TimeOfDay.fromText(baseState.timeLabel);
    let slotMinutes = SqliteStore.Settings.DefaultSlotMinutes;
    if (!timeLabelEdited && merged.slotMinutes !== undefined) {
      if (typeof merged.slotMinutes !== 'number') {
        throw new TypeError('sceneState.slotMinutes must be a number.');
      }
      if (
        !Number.isInteger(merged.slotMinutes) ||
        merged.slotMinutes < SqliteStore.Settings.DefaultSlotMinutes ||
        merged.slotMinutes >= slotDuration
      ) {
        throw new RangeError(
          `sceneState.slotMinutes must be an integer from ${SqliteStore.Settings.DefaultSlotMinutes} to ${slotDuration - SqliteStore.Settings.StepOne}.`,
        );
      }
      slotMinutes = merged.slotMinutes;
    }

    let dayOfWeek = null;
    if (merged.dayOfWeek !== undefined && merged.dayOfWeek !== null) {
      dayOfWeek = this.#validateGlossaryText(
        merged.dayOfWeek,
        'sceneState.dayOfWeek',
        SqliteStore.Settings.MaxSceneDayOfWeekLength,
      );
    }

    let busyLevel = null;
    if (merged.busyLevel !== undefined && merged.busyLevel !== null) {
      if (typeof merged.busyLevel !== 'string') {
        throw new TypeError('sceneState.busyLevel must be null or a string.');
      }
      BusyLevel.label(merged.busyLevel);
      busyLevel = merged.busyLevel;
    }

    let setting = null;
    if (merged.setting !== undefined && merged.setting !== null) {
      if (typeof merged.setting !== 'string') {
        throw new TypeError('sceneState.setting must be null or a string.');
      }
      SceneSetting.label(merged.setting);
      setting = merged.setting;
    }

    const poolSettings = WorldDefaults.Settings;
    let placeType = null;
    if (merged.placeType !== undefined && merged.placeType !== null) {
      if (typeof merged.placeType !== SqliteStore.Settings.StringType) {
        throw new TypeError(SqliteStore.Settings.PlaceTypeTypeError);
      }
      if (!merged.placeType.isWellFormed()) {
        throw new RangeError(SqliteStore.Settings.PlaceTypeWellFormedError);
      }
      if (poolSettings.LabelForbiddenPattern.test(merged.placeType)) {
        throw new RangeError(SqliteStore.Settings.PlaceTypeForbiddenError);
      }
      const trimmedPlaceType = merged.placeType.trim();
      if (trimmedPlaceType.length > SqliteStore.Settings.ZeroValue) {
        if (Array.from(trimmedPlaceType).length > poolSettings.MaxPoolLabelLength) {
          throw new RangeError(SqliteStore.Settings.PlaceTypeLengthError);
        }
        if (trimmedPlaceType.toLowerCase() === poolSettings.NoneLabel) {
          throw new RangeError(SqliteStore.Settings.PlaceTypeNoneError);
        }
        placeType = trimmedPlaceType;
      }
    }
    const basePlaceFolded =
      baseState !== null && typeof baseState.placeType === SqliteStore.Settings.StringType
        ? baseState.placeType.trim().toLowerCase()
        : SqliteStore.Settings.EmptyText;
    const placeTypeChanged =
      baseState !== null &&
      input.placeType !== undefined &&
      (placeType ?? SqliteStore.Settings.EmptyText).toLowerCase() !== basePlaceFolded;
    const rawDealt = placeTypeChanged && input.dealtStreetLife === undefined ? undefined : merged.dealtStreetLife;
    const rawDeck = placeTypeChanged && input.ambienceDeck === undefined ? undefined : merged.ambienceDeck;
    const rawLastTurn = placeTypeChanged && input.lastTurnAmbience === undefined ? undefined : merged.lastTurnAmbience;
    const validatedDealt = this.#normalizeSceneStrokeList(
      rawDealt,
      SqliteStore.Settings.SceneAmbienceFields.DealtStreetLife,
    );
    const validatedDeck = this.#normalizeSceneStrokeList(
      rawDeck,
      SqliteStore.Settings.SceneAmbienceFields.AmbienceDeck,
    );
    const validatedLastTurn = this.#normalizeSceneStrokeList(
      rawLastTurn,
      SqliteStore.Settings.SceneAmbienceFields.LastTurnAmbience,
    );
    const dealtStreetLife = placeType === null ? SqliteStore.Settings.EmptyFrozenArray : validatedDealt;
    const ambienceDeck = placeType === null ? SqliteStore.Settings.EmptyFrozenArray : validatedDeck;
    const lastTurnAmbience = placeType === null ? SqliteStore.Settings.EmptyFrozenArray : validatedLastTurn;

    const factsList = [];
    if (merged.facts !== undefined) {
      if (!Array.isArray(merged.facts)) {
        throw new TypeError('sceneState.facts must be an array.');
      }
      if (merged.facts.length > SqliteStore.Settings.MaxSceneFacts) {
        throw new RangeError(
          `sceneState.facts must contain at most ${SqliteStore.Settings.MaxSceneFacts} entries.`,
        );
      }
      const seenFactKeys = new Set();
      for (const factEntry of merged.facts) {
        this.#assertPlainObject(factEntry, 'sceneState.facts entry', SqliteStore.Settings.SceneFactKeys);
        if (typeof factEntry.key !== 'string') {
          throw new TypeError('sceneState.facts[].key must be a string.');
        }
        if (!factEntry.key.isWellFormed()) {
          throw new RangeError('sceneState.facts[].key must be well-formed text.');
        }
        if (SqliteStore.Settings.SceneFactKeyForbiddenPattern.test(factEntry.key)) {
          throw new RangeError('sceneState.facts[].key must not contain <, >, :, or control characters.');
        }
        const normalizedKey = factEntry.key.trim().toLowerCase();
        const keyLength = Array.from(normalizedKey).length;
        if (keyLength < SqliteStore.Settings.MinSceneFactKeyLength || keyLength > SqliteStore.Settings.MaxSceneFactKeyLength) {
          throw new RangeError(
            `sceneState.facts[].key must be ${SqliteStore.Settings.MinSceneFactKeyLength} to ${SqliteStore.Settings.MaxSceneFactKeyLength} characters.`,
          );
        }
        if (seenFactKeys.has(normalizedKey)) {
          throw new RangeError(`sceneState.facts contains duplicate key: ${normalizedKey}`);
        }
        seenFactKeys.add(normalizedKey);
        const cleanText = this.#validateGlossaryText(
          factEntry.text,
          'sceneState.facts[].text',
          SqliteStore.Settings.MaxSceneFactTextLength,
        );
        factsList.push(Object.freeze({ key: normalizedKey, text: cleanText }));
      }
    }
    const facts = Object.freeze(factsList);

    let style = SceneStyle.None;
    if (merged.style !== undefined) {
      if (typeof merged.style !== 'string') {
        throw new TypeError('sceneState.style must be a string.');
      }
      SceneStyle.label(merged.style);
      style = merged.style;
    }

    let pinnedStyle = null;
    if (merged.pinnedStyle !== undefined && merged.pinnedStyle !== null) {
      if (typeof merged.pinnedStyle !== 'string') {
        throw new TypeError('sceneState.pinnedStyle must be null or a string.');
      }
      SceneStyle.label(merged.pinnedStyle);
      pinnedStyle = merged.pinnedStyle;
    }

    const presentIds = this.#validateStringArray(merged.presentIds, 'sceneState.presentIds');
    const remoteIds = this.#validateStringArray(merged.remoteIds, 'sceneState.remoteIds');
    const activeWalkOns = merged.activeWalkOns === undefined
      ? []
      : this.#validateStringArray(merged.activeWalkOns, 'sceneState.activeWalkOns');

    const checkedLists = [
      ['sceneState.presentIds', presentIds],
      ['sceneState.remoteIds', remoteIds],
      ['sceneState.activeWalkOns', activeWalkOns],
    ];
    for (const [listName, listValues] of checkedLists) {
      const seenValues = new Set();
      for (const listItem of listValues) {
        if (listItem.trim().length === 0) {
          throw new RangeError(`${listName} must contain non-empty strings.`);
        }
        if (seenValues.has(listItem)) {
          throw new RangeError(`${listName} must not contain duplicate entry: ${listItem}`);
        }
        seenValues.add(listItem);
      }
    }

    const presentSet = new Set(presentIds);
    for (const remoteId of remoteIds) {
      if (presentSet.has(remoteId)) {
        throw new RangeError(`Character cannot be both present and remote: ${remoteId}`);
      }
    }

    if (merged.offscreenNotes === null || typeof merged.offscreenNotes !== 'object' || Array.isArray(merged.offscreenNotes)) {
      throw new TypeError('sceneState.offscreenNotes must be a plain object.');
    }
    const offscreenNotes = {};
    for (const [noteKey, noteValue] of Object.entries(merged.offscreenNotes)) {
      if (typeof noteValue !== 'string') {
        throw new TypeError(`sceneState.offscreenNotes.${noteKey} must be a string.`);
      }
      offscreenNotes[noteKey] = noteValue;
    }

    const settings = SqliteStore.Settings;
    const fields = settings.FlashbackFields;
    const messages = settings.FlashbackMessages;
    let flashback = null;
    if (merged.flashback !== undefined && merged.flashback !== null) {
      if (!allowNestedFlashback) {
        throw new RangeError(messages.NestedNotAllowed);
      }
      const rawFlashback = merged.flashback;
      if (!CharacterCard.isPlainObject(rawFlashback)) {
        throw new TypeError(messages.InvalidFrame);
      }
      if (Object.getOwnPropertySymbols(rawFlashback).length > settings.ZeroValue) {
        throw new TypeError(messages.FrameSymbolKeys);
      }
      const allowedFlashbackKeys = new Set(settings.FlashbackAllowedKeys);
      for (const flashbackKey of Object.keys(rawFlashback)) {
        if (!allowedFlashbackKeys.has(flashbackKey)) {
          throw new TypeError(`${messages.UnknownFrameKeyPrefix}${flashbackKey}`);
        }
      }
      this.#validateNonEmptyString(rawFlashback.id, fields.SceneFlashbackId);
      if (typeof rawFlashback.mode !== settings.StringType) {
        throw new TypeError(messages.InvalidModeType);
      }
      FlashbackMode.label(rawFlashback.mode);
      let povCharacterId = null;
      if (rawFlashback.povCharacterId !== undefined && rawFlashback.povCharacterId !== null) {
        this.#validateNonEmptyString(rawFlashback.povCharacterId, fields.SceneFlashbackPovCharacterId);
        povCharacterId = rawFlashback.povCharacterId.trim();
      }
      const povName = this.#validateGlossaryText(
        rawFlashback.povName,
        fields.SceneFlashbackPovName,
        settings.FlashbackMaxNameLength,
      );
      const eraLabel = this.#validateNpcText(
        rawFlashback.eraLabel === undefined ? settings.EmptyText : rawFlashback.eraLabel,
        fields.SceneFlashbackEraLabel,
        settings.FlashbackMaxEraLength,
      );
      this.#validateNonNegativeInt(rawFlashback.startedAfterSeq, fields.SceneFlashbackStartedAfterSeq);
      const listenerIds = this.#validateFlashbackIdList(
        rawFlashback.listenerIds,
        fields.SceneFlashbackListenerIds,
      );
      if (!CharacterCard.isPlainObject(rawFlashback.suspendedScene)) {
        throw new TypeError(messages.InvalidSuspendedScene);
      }
      if (Object.getOwnPropertySymbols(rawFlashback.suspendedScene).length > settings.ZeroValue) {
        throw new TypeError(messages.SuspendedSceneSymbolKeys);
      }
      const suspendedScene = this.#normalizeSceneState(rawFlashback.suspendedScene, null, false);
      const suspendedEncounterNpcs = this.#validateEncounterNpcRows(
        rawFlashback.suspendedEncounterNpcs,
        fields.SuspendedEncounterNpcs,
      );
      flashback = {
        id: rawFlashback.id.trim(),
        mode: rawFlashback.mode,
        povCharacterId,
        povName,
        eraLabel,
        startedAfterSeq: rawFlashback.startedAfterSeq,
        listenerIds,
        suspendedScene,
        suspendedEncounterNpcs,
      };
    }

    return {
      sceneNumber: merged.sceneNumber,
      day: merged.day,
      timeLabel: normalizedTimeLabel,
      slotMinutes,
      dayOfWeek,
      location: merged.location,
      sceneType: merged.sceneType,
      busyLevel,
      setting,
      placeType,
      dealtStreetLife,
      ambienceDeck,
      lastTurnAmbience,
      facts,
      presentIds,
      remoteIds,
      offscreenNotes,
      activeWalkOns,
      style,
      pinnedStyle,
      flashback,
    };
  }

  /**
   * @param {{suspendedScene: Record<string, unknown>}} flashback
   * @returns {Record<string, unknown>}
   * @throws {TypeError | RangeError}
   */
  #buildPresentSceneFromFlashback(flashback) {
    return this.#normalizeSceneState(
      { ...flashback.suspendedScene, flashback: null },
      null,
      false,
    );
  }

  /**
   * @param {string} rawJson
   * @returns {{sceneNumber: number, day: number, timeLabel: string, slotMinutes: number, dayOfWeek: string | null, location: string, sceneType: string, busyLevel: string | null, setting: string | null, placeType: string | null, dealtStreetLife: ReadonlyArray<string>, ambienceDeck: ReadonlyArray<string>, lastTurnAmbience: ReadonlyArray<string>, facts: ReadonlyArray<{key: string, text: string}>, presentIds: Array<string>, remoteIds: Array<string>, offscreenNotes: Record<string, string>, activeWalkOns: Array<string>, style: string, pinnedStyle: string | null, flashback: object | null}}
   * @throws {SyntaxError | TypeError | RangeError}
   */
  #parseSceneState(rawJson) {
    const parsed = JSON.parse(rawJson);
    const timeLabel = this.#stepLabel(parsed.timeLabel);
    const slotDuration = Clock.slotDurationMinutes(TimeOfDay.fromText(timeLabel));
    const slotMinutes = (
      Number.isInteger(parsed.slotMinutes) &&
      parsed.slotMinutes >= SqliteStore.Settings.DefaultSlotMinutes &&
      parsed.slotMinutes < slotDuration
    )
      ? parsed.slotMinutes
      : SqliteStore.Settings.DefaultSlotMinutes;
    const dayOfWeek = this.#isNonBlankString(parsed.dayOfWeek)
      ? parsed.dayOfWeek.trim()
      : null;
    const busyLevel = typeof parsed.busyLevel === 'string' && BusyLevel.AllValues.includes(parsed.busyLevel)
      ? parsed.busyLevel
      : null;
    const setting = typeof parsed.setting === 'string' && SceneSetting.AllValues.includes(parsed.setting)
      ? parsed.setting
      : null;
    const facts = Array.isArray(parsed.facts)
      ? Object.freeze(
          parsed.facts
            .filter(
              (entry) =>
                CharacterCard.isPlainObject(entry) &&
                typeof entry.key === 'string' &&
                typeof entry.text === 'string',
            )
            .map((entry) => Object.freeze({ key: entry.key, text: entry.text })),
        )
      : Object.freeze([]);
    const activeWalkOns = Array.isArray(parsed.activeWalkOns) ? parsed.activeWalkOns : [];
    const ambienceFields = this.#extractSceneAmbienceFields(parsed);
    let flashback = null;
    if (parsed.flashback !== undefined && parsed.flashback !== null) {
      if (
        CharacterCard.isPlainObject(parsed.flashback) &&
        CharacterCard.isPlainObject(parsed.flashback.suspendedScene)
      ) {
        flashback = {
          ...parsed.flashback,
          suspendedScene: {
            ...parsed.flashback.suspendedScene,
            ...this.#extractSceneAmbienceFields(parsed.flashback.suspendedScene),
          },
        };
      } else {
        flashback = parsed.flashback;
      }
    }
    return {
      ...parsed,
      timeLabel,
      slotMinutes,
      dayOfWeek,
      busyLevel,
      setting,
      ...ambienceFields,
      facts,
      activeWalkOns,
      style: parsed.style === undefined ? SceneStyle.None : parsed.style,
      pinnedStyle: parsed.pinnedStyle === undefined ? null : parsed.pinnedStyle,
      flashback,
    };
  }

  /**
   * @param {Record<string, unknown>} targetScene
   * @param {ReadonlyArray<WorldDefaultPool>} streetLifePools
   * @param {boolean} [clearAllDecks]
   * @returns {Record<string, unknown>}
   */
  #clearMismatchedSceneAmbience(targetScene, streetLifePools, clearAllDecks = false) {
    const emptyList = SqliteStore.Settings.EmptyFrozenArray;
    if (targetScene.placeType === null || typeof targetScene.placeType !== SqliteStore.Settings.StringType) {
      if (!clearAllDecks) {
        return targetScene;
      }
      return {
        ...targetScene,
        dealtStreetLife: emptyList,
        ambienceDeck: emptyList,
        lastTurnAmbience: emptyList,
      };
    }
    const foldedPlaceType = targetScene.placeType.trim().toLowerCase();
    const matchedPool = streetLifePools.find(
      (pool) => pool.label.trim().toLowerCase() === foldedPlaceType,
    ) ?? null;
    const settingConflicts =
      matchedPool !== null &&
      targetScene.setting !== null &&
      matchedPool.setting !== targetScene.setting;
    if (matchedPool !== null && !settingConflicts) {
      if (!clearAllDecks) {
        return targetScene;
      }
      return {
        ...targetScene,
        dealtStreetLife: emptyList,
        ambienceDeck: emptyList,
        lastTurnAmbience: emptyList,
      };
    }
    return {
      ...targetScene,
      placeType: null,
      dealtStreetLife: emptyList,
      ambienceDeck: emptyList,
      lastTurnAmbience: emptyList,
    };
  }

  /**
   * @param {Record<string, unknown>} sceneState
   * @param {ReadonlyArray<WorldDefaultPool>} streetLifePools
   * @param {boolean} [clearAllDecks]
   * @returns {Record<string, unknown>}
   */
  #clearMismatchedCampaignSceneState(sceneState, streetLifePools, clearAllDecks = false) {
    let nextSceneState = this.#clearMismatchedSceneAmbience(sceneState, streetLifePools, clearAllDecks);
    if (nextSceneState.flashback !== null && CharacterCard.isPlainObject(nextSceneState.flashback.suspendedScene)) {
      const nextSuspendedScene = this.#clearMismatchedSceneAmbience(
        nextSceneState.flashback.suspendedScene,
        streetLifePools,
        clearAllDecks,
      );
      if (nextSuspendedScene !== nextSceneState.flashback.suspendedScene) {
        nextSceneState = {
          ...nextSceneState,
          flashback: {
            ...nextSceneState.flashback,
            suspendedScene: nextSuspendedScene,
          },
        };
      }
    }
    return nextSceneState;
  }

  /**
   * @param {unknown} rawValue
   * @param {string} fieldName
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  #normalizeSceneStrokeList(rawValue, fieldName) {
    const settings = SqliteStore.Settings;
    const poolSettings = WorldDefaults.Settings;
    if (rawValue === undefined) {
      return settings.EmptyFrozenArray;
    }
    if (!Array.isArray(rawValue)) {
      throw new TypeError(`${fieldName}${settings.MustBeArraySuffix}`);
    }
    if (rawValue.length > poolSettings.MaxLinesPerPool) {
      throw new RangeError(`${fieldName}${settings.StrokeListMaxSuffix}`);
    }
    const items = [];
    for (const entry of rawValue) {
      if (typeof entry !== settings.StringType) {
        throw new TypeError(`${fieldName}${settings.MustContainStringsSuffix}`);
      }
      if (!entry.isWellFormed()) {
        throw new RangeError(`${fieldName}${settings.StrokeWellFormedSuffix}`);
      }
      if (poolSettings.LineForbiddenPattern.test(entry)) {
        throw new RangeError(`${fieldName}${settings.StrokeForbiddenSuffix}`);
      }
      const trimmed = entry.trim();
      if (Array.from(trimmed).length > poolSettings.MaxLineLength) {
        throw new RangeError(`${fieldName}${settings.StrokeLengthSuffix}`);
      }
      if (trimmed.length > settings.ZeroValue) {
        items.push(trimmed);
      }
    }
    return Object.freeze(items);
  }

  /**
   * @param {Record<string, unknown>} source
   * @returns {{placeType: string | null, dealtStreetLife: ReadonlyArray<string>, ambienceDeck: ReadonlyArray<string>, lastTurnAmbience: ReadonlyArray<string>}}
   */
  #extractSceneAmbienceFields(source) {
    const settings = SqliteStore.Settings;
    const placeType = this.#isNonBlankString(source.placeType)
      ? source.placeType.trim()
      : null;
    /**
     * @param {unknown} rawList
     * @returns {ReadonlyArray<string>}
     */
    const parseList = (rawList) => (
      Array.isArray(rawList)
        ? Object.freeze(
            rawList
              .filter((entry) => typeof entry === settings.StringType && entry.trim().length > settings.ZeroValue)
              .map((entry) => entry.trim()),
          )
        : settings.EmptyFrozenArray
    );
    return {
      placeType,
      dealtStreetLife: parseList(source.dealtStreetLife),
      ambienceDeck: parseList(source.ambienceDeck),
      lastTurnAmbience: parseList(source.lastTurnAmbience),
    };
  }

  /**
   * @param {unknown} rawValue
   * @param {string} fallback
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  #validateAmbienceCadence(rawValue, fallback) {
    const settings = SqliteStore.Settings;
    const value = rawValue === undefined ? fallback : rawValue;
    if (typeof value !== settings.StringType) {
      throw new TypeError(settings.AmbienceCadenceTypeError);
    }
    if (!AmbienceCadence.isValid(value)) {
      throw new RangeError(settings.AmbienceCadenceInvalidError);
    }
    return value;
  }

  /**
   * @param {Record<string, unknown>} input
   * @param {number} fallbackOdds
   * @returns {number}
   * @throws {TypeError | RangeError}
   */
  #resolveTimeRollOdds(input, fallbackOdds) {
    if (input.autoAdvanceClock !== undefined) {
      if (typeof input.autoAdvanceClock !== 'boolean') {
        throw new TypeError(SqliteStore.Settings.AutoAdvanceClockTypeError);
      }
      return input.autoAdvanceClock
        ? this.#ruleDefaults.timeRollOdds()
        : SqliteStore.Settings.ZeroValue;
    }
    if (input.timeRollOdds !== undefined) {
      this.#validateNonNegativeInt(input.timeRollOdds, SqliteStore.Settings.TimeRollOddsField);
      return input.timeRollOdds;
    }
    return fallbackOdds;
  }

  /**
   * @param {string} timeLabel
   * @returns {string}
   * @throws {TypeError}
   */
  #stepLabel(timeLabel) {
    return TimeOfDay.label(TimeOfDay.fromText(timeLabel));
  }

  /**
   * @param {Array<string>} turnIds
   * @returns {Map<string, Array<object>>}
   * @throws {SyntaxError}
   */
  #loadBeatsForTurnIds(turnIds) {
    const beatsByTurnId = new Map();
    if (turnIds.length === 0) {
      return beatsByTurnId;
    }
    for (const turnId of turnIds) {
      beatsByTurnId.set(turnId, []);
    }
    const placeholders = turnIds.map(() => '?').join(', ');
    const rows = this.#db.prepare(
      `SELECT * FROM beats WHERE turn_id IN (${placeholders}) ORDER BY turn_id ASC, seq ASC`,
    ).all(...turnIds);
    for (const row of rows) {
      const mappedBeat = {
        id: row.id,
        turnId: row.turn_id,
        seq: Number(row.seq),
        speakerType: row.speaker_type,
        characterId: row.character_id,
        speakerName: row.speaker_name,
        text: row.text,
        witnessIds: JSON.parse(row.witness_ids_json),
        mindPacket: row.mind_packet_json === null ? null : JSON.parse(row.mind_packet_json),
        sceneLine: row.scene_line === SqliteStore.Settings.One,
      };
      beatsByTurnId.get(row.turn_id).push(mappedBeat);
    }
    return beatsByTurnId;
  }

  /**
   * @param {ReadonlyArray<Record<string, unknown>>} turnRows
   * @returns {ReadonlyArray<Readonly<object>>}
   * @throws {SyntaxError}
   */
  #hydrateTranscriptTurns(turnRows) {
    const transcript = SqliteStore.Settings.Transcript;
    if (turnRows.length === transcript.Zero) {
      return Object.freeze([]);
    }
    const turnIds = turnRows.map((row) => row.id);
    const beatsByTurnId = new Map();
    for (const turnId of turnIds) {
      beatsByTurnId.set(turnId, []);
    }
    for (let offset = transcript.Zero; offset < turnIds.length; offset += transcript.BeatBatchSize) {
      const batchIds = turnIds.slice(offset, offset + transcript.BeatBatchSize);
      const placeholders = batchIds.map(() => transcript.Placeholder).join(transcript.PlaceholderJoin);
      const beatRows = this.#db
        .prepare(`${transcript.SelectBeatsPrefixSql}${placeholders}${transcript.SelectBeatsSuffixSql}`)
        .all(...batchIds);
      for (const beatRow of beatRows) {
        const parsedMindPacket = beatRow.mind_packet_json === null ? null : JSON.parse(beatRow.mind_packet_json);
        const hydratedBeat = Object.freeze({
          id: beatRow.id,
          turnId: beatRow.turn_id,
          seq: Number(beatRow.seq),
          speakerType: beatRow.speaker_type,
          characterId: beatRow.character_id,
          speakerName: beatRow.speaker_name,
          text: beatRow.text,
          witnessIds: Object.freeze(JSON.parse(beatRow.witness_ids_json)),
          thoughts: parsedMindPacket?.thoughts ?? null,
          sceneLine: beatRow.scene_line === transcript.One,
        });
        beatsByTurnId.get(beatRow.turn_id).push(hydratedBeat);
      }
    }
    const hydratedTurns = turnRows.map((turnRow) => {
      const sceneStateBefore = turnRow.role === TurnRole.User && turnRow.scene_state_before_json !== null
        ? JSON.parse(turnRow.scene_state_before_json)
        : null;
      return Object.freeze({
        id: turnRow.id,
        seq: Number(turnRow.seq),
        role: turnRow.role,
        mode: turnRow.mode,
        sceneNumber: Number(turnRow.scene_number),
        flashbackId: turnRow.flashback_id,
        rawText: turnRow.raw_text,
        witnessIds: Object.freeze(JSON.parse(turnRow.witness_ids_json)),
        sceneStateBefore,
        beats: Object.freeze(beatsByTurnId.get(turnRow.id)),
      });
    });
    return Object.freeze(hydratedTurns);
  }

  /**
   * @param {string} campaignId
   * @param {ReadonlyArray<string>} turnIds
   * @returns {Map<string, ReadonlyArray<object>>}
   * @throws {SyntaxError}
   */
  #loadSceneImagesForTurnIds(campaignId, turnIds) {
    const settings = SqliteStore.Settings;
    const imagesByTurnId = new Map();
    if (turnIds.length === settings.Zero) {
      return imagesByTurnId;
    }
    for (const turnId of turnIds) {
      imagesByTurnId.set(turnId, []);
    }
    const rows = this.#db
      .prepare(settings.SelectSceneImagesByTurnIdsSql)
      .all(campaignId, JSON.stringify(turnIds));
    for (const row of rows) {
      imagesByTurnId.get(row.turn_id).push(this.#mapSceneImageMeta(row));
    }
    for (const [turnId, imageList] of imagesByTurnId.entries()) {
      imagesByTurnId.set(turnId, imageList.length === settings.Zero ? settings.EmptySceneImages : Object.freeze(imageList));
    }
    return imagesByTurnId;
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {Readonly<Record<string, unknown>>}
   * @throws {SyntaxError}
   */
  #mapSceneImageMeta(row) {
    return Object.freeze({
      id: row.id,
      campaignId: row.campaign_id,
      turnId: row.turn_id,
      sceneNumber: Number(row.scene_number),
      mimeType: row.mime_type,
      byteLength: Number(row.byte_length),
      width: row.width === null ? null : Number(row.width),
      height: row.height === null ? null : Number(row.height),
      aspectRatio: row.aspect_ratio,
      userFocus: row.user_focus,
      prompt: row.prompt,
      stylePreset: row.style_preset,
      customStyle: row.custom_style,
      safeFraming: Number(row.safe_framing) === SqliteStore.Settings.One,
      model: row.model,
      promptModel: row.prompt_model,
      referenceCharacterIds: Object.freeze(JSON.parse(row.reference_character_ids_json)),
      usedPreviousSceneImageId: row.used_previous_scene_image_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

  /**
   * @param {unknown} value
   * @param {string} label
   * @param {ReadonlyArray<string>} allowedKeys
   * @returns {void}
   * @throws {TypeError}
   */
  #assertSceneImagePlainObject(value, label, allowedKeys) {
    const messages = SqliteStore.Settings.SceneImageMessages;
    PlainObjectCheck.assert(value, label);
    const allowedSet = new Set(allowedKeys);
    for (const key of Object.keys(value)) {
      if (!allowedSet.has(key)) {
        throw new TypeError(`${messages.UnknownKeyPrefix}${label}${messages.UnknownKeyJoin}${key}`);
      }
    }
  }

  /**
   * @param {unknown} payload
   * @param {{isUpdate: boolean}} options
   * @returns {{mimeType: string, imageBlob: Buffer, byteLength: number, width: number | null, height: number | null, aspectRatio: string, userFocus: string, prompt: string, stylePreset: string, customStyle: string, safeFraming: boolean, model: string, promptModel: string, referenceCharacterIds: Array<string>, usedPreviousSceneImageId: string | null, turnIdProvided: boolean, turnId: string | null, sceneNumber: number | null}}
   * @throws {TypeError | RangeError}
   */
  #validateSceneImagePayload(payload, { isUpdate }) {
    const settings = SqliteStore.Settings;
    const messages = settings.SceneImageMessages;
    const allowedKeys = isUpdate ? settings.SceneImageUpdateKeys : settings.SceneImageCreateKeys;
    const label = isUpdate ? settings.SceneImageLabels.UpdatePayload : settings.SceneImageLabels.CreatePayload;
    this.#assertSceneImagePlainObject(payload, label, allowedKeys);

    const decoded = AvatarImage.decodeAndValidate(payload.mimeType, payload.dataBase64, {
      maxBytes: AvatarImage.Settings.SceneImageMaxBytes,
    });
    const normalizedPrompt = AvatarImage.normalizePrompt(payload.prompt, {
      maxChars: AvatarImage.Settings.MaxScenePromptChars,
    });
    if (normalizedPrompt.length === settings.Zero) {
      const emptyPromptError = new RangeError(messages.EmptyPrompt);
      emptyPromptError.statusCode = AvatarImage.Settings.BadRequestStatus;
      throw emptyPromptError;
    }

    const rawUserFocus = payload.userFocus === undefined ? settings.EmptyText : payload.userFocus;
    if (typeof rawUserFocus !== settings.StringType) {
      throw new TypeError(messages.UserFocusType);
    }
    if (AvatarImage.Settings.NulBytePattern.test(rawUserFocus)) {
      throw new RangeError(messages.UserFocusNul);
    }
    const userFocus = rawUserFocus.trim();
    if (userFocus.length > settings.MaxSceneImageUserFocusChars) {
      throw new RangeError(messages.UserFocusLength);
    }

    const visualStyleInput = {};
    if (payload.stylePreset !== undefined) {
      visualStyleInput.stylePreset = payload.stylePreset;
    }
    if (payload.customStyle !== undefined) {
      visualStyleInput.customStyle = payload.customStyle;
    }
    if (payload.aspectRatio !== undefined) {
      visualStyleInput.aspectRatio = payload.aspectRatio;
    }
    const normalizedVisualStyle = CampaignVisualStyle.normalize(visualStyleInput);

    const safeFraming = payload.safeFraming === undefined ? true : payload.safeFraming;
    if (typeof safeFraming !== settings.BooleanType) {
      throw new TypeError(messages.SafeFramingType);
    }

    if (typeof payload.model !== settings.StringType) {
      throw new TypeError(messages.ModelType);
    }
    if (settings.AvatarImageModelControlPattern.test(payload.model)) {
      throw new RangeError(messages.ModelEmpty);
    }
    const model = payload.model.trim();
    if (model.length === settings.Zero) {
      throw new RangeError(messages.ModelEmpty);
    }

    const rawPromptModel = payload.promptModel === undefined ? settings.EmptyText : payload.promptModel;
    if (typeof rawPromptModel !== settings.StringType) {
      throw new TypeError(messages.PromptModelType);
    }
    if (settings.AvatarImageModelControlPattern.test(rawPromptModel)) {
      throw new RangeError(messages.PromptModelControl);
    }
    const promptModel = rawPromptModel.trim();

    let width = null;
    if (payload.width !== undefined && payload.width !== null) {
      if (!Number.isSafeInteger(payload.width) || payload.width <= settings.Zero) {
        throw new RangeError(`${settings.SceneImageDimensions.Width}${messages.DimensionInvalidSuffix}`);
      }
      width = payload.width;
    }

    let height = null;
    if (payload.height !== undefined && payload.height !== null) {
      if (!Number.isSafeInteger(payload.height) || payload.height <= settings.Zero) {
        throw new RangeError(`${settings.SceneImageDimensions.Height}${messages.DimensionInvalidSuffix}`);
      }
      height = payload.height;
    }

    const rawRefIds = payload.referenceCharacterIds === undefined ? [] : payload.referenceCharacterIds;
    if (!Array.isArray(rawRefIds)) {
      throw new TypeError(messages.ReferenceIdsType);
    }
    const uniqueRefIds = [];
    const seenRefIds = new Set();
    for (const rawRefId of rawRefIds) {
      if (typeof rawRefId !== settings.StringType) {
        throw new TypeError(messages.ReferenceIdItemType);
      }
      const trimmedRefId = rawRefId.trim();
      if (trimmedRefId.length === settings.Zero) {
        throw new RangeError(messages.ReferenceIdItemType);
      }
      if (!seenRefIds.has(trimmedRefId)) {
        seenRefIds.add(trimmedRefId);
        uniqueRefIds.push(trimmedRefId);
      }
    }
    if (uniqueRefIds.length > settings.MaxSceneImageReferenceCharacters) {
      throw new RangeError(messages.ReferenceIdsLimit);
    }

    let usedPreviousSceneImageId = null;
    if (payload.usedPreviousSceneImageId !== undefined && payload.usedPreviousSceneImageId !== null) {
      if (typeof payload.usedPreviousSceneImageId !== settings.StringType) {
        throw new TypeError(messages.PreviousImageIdType);
      }
      const trimmedPreviousId = payload.usedPreviousSceneImageId.trim();
      if (trimmedPreviousId.length === settings.Zero) {
        throw new RangeError(messages.PreviousImageIdType);
      }
      usedPreviousSceneImageId = trimmedPreviousId;
    }

    let turnIdProvided = false;
    let turnId = null;
    let sceneNumber = null;
    if (!isUpdate) {
      if (payload.turnId !== undefined) {
        turnIdProvided = true;
        if (payload.turnId !== null) {
          if (typeof payload.turnId !== settings.StringType) {
            throw new TypeError(messages.TurnIdType);
          }
          const trimmedTurnId = payload.turnId.trim();
          if (trimmedTurnId.length === settings.Zero) {
            throw new RangeError(messages.TurnIdType);
          }
          turnId = trimmedTurnId;
        }
      }
      if (payload.sceneNumber !== undefined && payload.sceneNumber !== null) {
        if (!Number.isInteger(payload.sceneNumber) || payload.sceneNumber < settings.One) {
          throw new RangeError(messages.SceneNumberInvalid);
        }
        sceneNumber = payload.sceneNumber;
      }
    }

    return {
      mimeType: decoded.mimeType,
      imageBlob: decoded.imageBlob,
      byteLength: decoded.byteLength,
      width,
      height,
      aspectRatio: normalizedVisualStyle.aspectRatio,
      userFocus,
      prompt: normalizedPrompt,
      stylePreset: normalizedVisualStyle.stylePreset,
      customStyle: normalizedVisualStyle.customStyle,
      safeFraming,
      model,
      promptModel,
      referenceCharacterIds: uniqueRefIds,
      usedPreviousSceneImageId,
      turnIdProvided,
      turnId,
      sceneNumber,
    };
  }

  /**
   * @param {ReadonlyArray<WorldDefaultPool>} existingPools
   * @param {ReadonlyArray<WorldDefaultPool>} targetPools
   * @returns {boolean}
   */
  #shouldReplaceStockPools(existingPools, targetPools) {
    const settings = SqliteStore.Settings;
    if (WorldDefaults.poolsEqual(existingPools, targetPools)) {
      return false;
    }
    if (existingPools.length === settings.ZeroValue) {
      return true;
    }
    return this.#worldDefaults.list().some(
      (candidateSet) =>
        WorldDefaults.poolsEqual(existingPools, candidateSet.poolsFor(false)) ||
        WorldDefaults.poolsEqual(existingPools, candidateSet.poolsFor(true)),
    );
  }

  /**
   * @param {unknown} value
   * @param {string} fallback
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  #validateWorldDirection(value, fallback) {
    const settings = SqliteStore.Settings;
    if (value === undefined) {
      return fallback;
    }
    if (typeof value !== settings.StringType) {
      throw new TypeError(settings.GuidanceMessages.WorldDirectionString);
    }
    if (settings.ProseSampleForbiddenPattern.test(value)) {
      throw new RangeError(settings.GuidanceMessages.WorldDirectionChars);
    }
    if (Array.from(value).length > settings.MaxWorldDirectionLength) {
      throw new RangeError(settings.GuidanceMessages.WorldDirectionLength);
    }
    return value;
  }

  /**
   * @param {unknown} value
   * @param {string | null} fallback
   * @param {string} defaultText
   * @param {string} fieldLabel
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  #validateContentGuidanceOverride(value, fallback, defaultText, fieldLabel) {
    const settings = SqliteStore.Settings;
    const messages = settings.GuidanceMessages;
    if (value === undefined) {
      if (fallback !== null && fallback.trim() === defaultText) {
        return null;
      }
      return fallback;
    }
    if (value === null) {
      return null;
    }
    if (typeof value !== settings.StringType) {
      throw new TypeError(`${fieldLabel}${messages.MustBeNullOrStringSuffix}`);
    }
    if (settings.ProseSampleForbiddenPattern.test(value)) {
      throw new RangeError(`${fieldLabel}${messages.ControlCharsSuffix}`);
    }
    if (Array.from(value).length > settings.MaxContentGuidanceLength) {
      throw new RangeError(
        `${fieldLabel}${messages.MaxLengthPrefix}${settings.MaxContentGuidanceLength}${messages.MaxLengthSuffix}`,
      );
    }
    const trimmed = value.trim();
    if (trimmed.length === settings.ZeroValue || trimmed === defaultText) {
      return null;
    }
    return trimmed;
  }

  /**
   * @param {Record<string, unknown>} input
   * @param {{replyLength: string, prosePov: string, proseTense: string, proseSample: string, styleAnchor: string, proseDensity: string, vocabularyRegister: string, showTell: string, povTightness: string, genreFlavor: string, avoidWords: string, sessionFocus: string, contentCeiling: string, refusalPolicy: string, directorInitiative: string}} fallback
   * @returns {{replyLength: string, prosePov: string, proseTense: string, proseSample: string, styleAnchor: string, proseDensity: string, vocabularyRegister: string, showTell: string, povTightness: string, genreFlavor: string, avoidWords: string, sessionFocus: string, contentCeiling: string, refusalPolicy: string, directorInitiative: string}}
   * @throws {TypeError | RangeError}
   */
  #validateProseSettings(input, fallback) {
    const settings = SqliteStore.Settings;
    const replyLength = input.replyLength === undefined ? fallback.replyLength : input.replyLength;
    ReplyLength.label(replyLength);
    const prosePov = input.prosePov === undefined ? fallback.prosePov : input.prosePov;
    ProsePov.label(prosePov);
    const proseTense = input.proseTense === undefined ? fallback.proseTense : input.proseTense;
    ProseTense.label(proseTense);
    const proseSample = input.proseSample === undefined ? fallback.proseSample : input.proseSample;
    if (typeof proseSample !== settings.StringType) {
      throw new TypeError(settings.ProseMessages.ProseSampleString);
    }
    if (!proseSample.isWellFormed()) {
      throw new RangeError(settings.ProseMessages.ProseSampleWellFormed);
    }
    if (settings.ProseSampleForbiddenPattern.test(proseSample)) {
      throw new RangeError(settings.ProseMessages.ProseSampleChars);
    }
    if (Array.from(proseSample).length > settings.MaxProseSampleLength) {
      throw new RangeError(settings.ProseMessages.ProseSampleLength);
    }
    const dialInput = {};
    for (const dialKey of ProseDials.Settings.DialKeys) {
      if (Object.hasOwn(input, dialKey) && input[dialKey] !== undefined) {
        dialInput[dialKey] = input[dialKey];
      }
    }
    const dials = ProseDials.validateCampaignDials(dialInput, fallback);
    const contentCeiling = input.contentCeiling === undefined ? fallback.contentCeiling : input.contentCeiling;
    if (!ContentCeiling.isValid(contentCeiling)) {
      throw new RangeError(settings.ProseMessages.ContentCeilingInvalid);
    }
    const refusalPolicy = input.refusalPolicy === undefined ? fallback.refusalPolicy : input.refusalPolicy;
    if (!RefusalPolicy.isValid(refusalPolicy)) {
      throw new RangeError(settings.ProseMessages.RefusalPolicyInvalid);
    }
    const directorInitiative = input.directorInitiative === undefined
      ? fallback.directorInitiative
      : input.directorInitiative;
    if (!DirectorInitiative.isValid(directorInitiative)) {
      throw new RangeError(settings.ProseMessages.DirectorInitiativeInvalid);
    }
    return {
      replyLength,
      prosePov,
      proseTense,
      proseSample,
      ...dials,
      contentCeiling,
      refusalPolicy,
      directorInitiative,
    };
  }

  /**
   * @param {Record<string, unknown>} row
   * @param {{models: Record<string, string>, sampling: Record<string, {temperature: number | null, minP: number | null}>}} defaultSettings
   * @returns {object}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  #mapCampaign(row, defaultSettings) {
    const settings = SqliteStore.Settings;
    const ambienceCadence = AmbienceCadence.isValid(row.ambience_cadence)
      ? row.ambience_cadence
      : AmbienceCadence.Default;
    let streetLifePools = settings.EmptyFrozenArray;
    if (typeof row.street_life_pools_json === settings.StringType) {
      const parsedPools = JSON.parse(row.street_life_pools_json);
      if (Array.isArray(parsedPools)) {
        streetLifePools = Object.freeze(
          parsedPools.map((pool) => new WorldDefaultPool({
            label: pool.label,
            setting: pool.setting,
            lines: pool.lines,
          })),
        );
      }
    }
    return {
      id: row.id,
      title: row.title,
      premise: row.premise,
      secretPremise: row.secret_premise,
      styleNotes: row.style_notes,
      worldDirection: row.world_direction,
      proseContentGuidance: row.prose_content_guidance,
      directorContentGuidance: row.director_content_guidance,
      replyLength: row.reply_length,
      prosePov: row.prose_pov,
      proseTense: row.prose_tense,
      proseSample: row.prose_sample,
      styleAnchor: row.style_anchor,
      proseDensity: row.prose_density,
      vocabularyRegister: row.vocabulary_register,
      showTell: row.show_tell,
      povTightness: row.pov_tightness,
      genreFlavor: row.genre_flavor,
      avoidWords: row.avoid_words,
      sessionFocus: row.session_focus,
      contentCeiling: row.content_ceiling,
      refusalPolicy: row.refusal_policy,
      directorInitiative: row.director_initiative,
      playerCharacterId: row.player_character_id,
      sceneState: this.#parseSceneState(row.scene_state_json),
      campaignType: row.campaign_type,
      encounterConfig: EncounterConfig.fromJson(row.encounter_config_json).toObject(),
      encounterPublicOdds: Number(row.encounter_public_odds),
      encounterPrivateOdds: Number(row.encounter_private_odds),
      scribeInterval: Number(row.scribe_interval),
      brainAutoApply: row.brain_auto_apply === null || row.brain_auto_apply === undefined
        ? null
        : Number(row.brain_auto_apply) === SqliteStore.Settings.One,
      timeRollOdds: Number(row.time_roll_odds),
      autoAdvanceClock: Number(row.time_roll_odds) > SqliteStore.Settings.ZeroValue,
      models: CampaignModelSettings.normalizeModels(JSON.parse(row.models_json), defaultSettings.models),
      sampling: CampaignModelSettings.normalizeSampling(JSON.parse(row.sampling_json), defaultSettings.sampling),
      visualStyle: CampaignVisualStyle.normalize(
        typeof row.visual_style_json === SqliteStore.Settings.StringType ? JSON.parse(row.visual_style_json) : null,
        { strict: false },
      ),
      worldStateMigratedAt: row.world_state_migrated_at ?? null,
      worldStateLastTurnSeq: Number(row.world_state_last_turn_seq ?? SqliteStore.Settings.Zero),
      relationshipsRestructuredAt: row.relationships_restructured_at ?? null,
      worldDefault: row.world_default,
      worldDefaultExplicit: Boolean(row.world_default_explicit),
      ambienceCadence,
      streetLifePools,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * @param {CharacterCard} card
   * @returns {string}
   */
  #serializeCardForStore(card) {
    const rawCard = card.toObject();
    delete rawCard[CharacterCard.SpecialField.HiddenFeaturesKnownBy];
    return JSON.stringify(rawCard);
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {CharacterCard} card
   * @param {string} now
   * @returns {void}
   * @throws {Error}
   */
  #writeCharacterCard(campaignId, characterId, card, now) {
    this.#db.prepare(SqliteStore.Settings.UpdateCharacterCardSql).run(
      this.#serializeCardForStore(card),
      now,
      campaignId,
      characterId,
    );
  }

  /**
   * @param {string} campaignId
   * @param {ReadonlyArray<string>} characterIds
   * @returns {void}
   * @throws {RangeError}
   */
  #assertCampaignCharactersExist(campaignId, characterIds) {
    const settings = SqliteStore.Settings;
    if (characterIds.length === settings.ZeroValue) {
      return;
    }
    const existingRows = this.#db.prepare(settings.SelectCharactersInCampaignSql).all(
      campaignId,
      JSON.stringify(characterIds),
    );
    const existingIds = new Set(existingRows.map((row) => row.id));
    for (const candidateId of characterIds) {
      if (!existingIds.has(candidateId)) {
        throw new RangeError(`${settings.RelationMessages.UnknownCharacterPrefix}${candidateId}`);
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {string} glossaryEntryId
   * @param {ReadonlyArray<string>} knowerIds
   * @returns {void}
   * @throws {RangeError}
   */
  #replaceGlossaryKnowers(campaignId, glossaryEntryId, knowerIds) {
    const settings = SqliteStore.Settings;
    const uniqueKnowers = [...new Set(knowerIds)];
    this.#assertCampaignCharactersExist(campaignId, uniqueKnowers);
    this.#db.prepare(settings.DeleteGlossaryKnowersByEntrySql).run(glossaryEntryId);
    if (uniqueKnowers.length === settings.ZeroValue) {
      return;
    }
    const insertStmt = this.#db.prepare(settings.InsertGlossaryKnowerSql);
    for (const knowerId of uniqueKnowers) {
      insertStmt.run(glossaryEntryId, knowerId);
    }
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {ReadonlyArray<string>} glossaryEntryIds
   * @returns {void}
   * @throws {RangeError}
   */
  #replaceCharacterKnownGlossary(campaignId, characterId, glossaryEntryIds) {
    const settings = SqliteStore.Settings;
    const uniqueEntryIds = [...new Set(glossaryEntryIds)];
    if (uniqueEntryIds.length > settings.ZeroValue) {
      const existingRows = this.#db.prepare(settings.SelectGlossaryEntriesInCampaignSql).all(
        campaignId,
        JSON.stringify(uniqueEntryIds),
      );
      const existingIds = new Set(existingRows.map((row) => row.id));
      for (const candidateId of uniqueEntryIds) {
        if (!existingIds.has(candidateId)) {
          throw new RangeError(`${settings.RelationMessages.UnknownGlossaryPrefix}${candidateId}`);
        }
      }
    }
    this.#db.prepare(settings.DeleteGlossaryKnowersByCharacterSql).run(characterId);
    if (uniqueEntryIds.length === settings.ZeroValue) {
      return;
    }
    const insertStmt = this.#db.prepare(settings.InsertGlossaryKnowerSql);
    for (const glossaryEntryId of uniqueEntryIds) {
      insertStmt.run(glossaryEntryId, characterId);
    }
  }

  /**
   * @param {string} campaignId
   * @param {string} subjectCharacterId
   * @param {ReadonlyArray<string>} knowerIds
   * @returns {void}
   * @throws {RangeError}
   */
  #replaceSubjectHiddenFeatureKnowers(campaignId, subjectCharacterId, knowerIds) {
    const settings = SqliteStore.Settings;
    const uniqueKnowers = [...new Set(knowerIds)].filter((knowerId) => knowerId !== subjectCharacterId);
    this.#assertCampaignCharactersExist(campaignId, uniqueKnowers);
    this.#db.prepare(settings.DeleteHiddenKnowersBySubjectSql).run(subjectCharacterId);
    if (uniqueKnowers.length === settings.ZeroValue) {
      return;
    }
    const insertStmt = this.#db.prepare(settings.InsertHiddenKnowerSql);
    for (const knowerId of uniqueKnowers) {
      insertStmt.run(subjectCharacterId, knowerId);
    }
  }

  /**
   * @param {string} campaignId
   * @param {string} knowerCharacterId
   * @param {ReadonlyArray<string>} subjectIds
   * @returns {void}
   * @throws {RangeError}
   */
  #replaceKnowerHiddenFeatureSubjects(campaignId, knowerCharacterId, subjectIds) {
    const settings = SqliteStore.Settings;
    const uniqueSubjects = [...new Set(subjectIds)];
    if (uniqueSubjects.includes(knowerCharacterId)) {
      throw new RangeError(settings.RelationMessages.SelfHiddenFeatureKnower);
    }
    this.#assertCampaignCharactersExist(campaignId, uniqueSubjects);
    this.#db.prepare(settings.DeleteHiddenKnowersByKnowerSql).run(knowerCharacterId);
    if (uniqueSubjects.length === settings.ZeroValue) {
      return;
    }
    const insertStmt = this.#db.prepare(settings.InsertHiddenKnowerSql);
    for (const subjectId of uniqueSubjects) {
      insertStmt.run(subjectId, knowerCharacterId);
    }
  }

  /**
   * @param {ReadonlyArray<Record<string, unknown>>} rows
   * @returns {Array<object>}
   * @throws {Error}
   */
  #mapCharacters(rows) {
    const settings = SqliteStore.Settings;
    if (rows.length === settings.ZeroValue) {
      return [];
    }
    const characterIdsJson = JSON.stringify(rows.map((row) => row.id));
    const hiddenKnowersBySubject = new Map();
    for (const relationRow of this.#db.prepare(settings.SelectHiddenKnowersBySubjectsSql).all(characterIdsJson)) {
      let knowerIds = hiddenKnowersBySubject.get(relationRow.subject_character_id);
      if (knowerIds === undefined) {
        knowerIds = [];
        hiddenKnowersBySubject.set(relationRow.subject_character_id, knowerIds);
      }
      knowerIds.push(relationRow.knower_character_id);
    }
    const hiddenSubjectsByKnower = new Map();
    for (const relationRow of this.#db.prepare(settings.SelectHiddenSubjectsByKnowersSql).all(characterIdsJson)) {
      let subjectIds = hiddenSubjectsByKnower.get(relationRow.knower_character_id);
      if (subjectIds === undefined) {
        subjectIds = [];
        hiddenSubjectsByKnower.set(relationRow.knower_character_id, subjectIds);
      }
      subjectIds.push(relationRow.subject_character_id);
    }
    const glossaryByCharacter = new Map();
    for (const relationRow of this.#db.prepare(settings.SelectGlossaryByCharactersSql).all(characterIdsJson)) {
      let glossaryIds = glossaryByCharacter.get(relationRow.character_id);
      if (glossaryIds === undefined) {
        glossaryIds = [];
        glossaryByCharacter.set(relationRow.character_id, glossaryIds);
      }
      glossaryIds.push(relationRow.glossary_entry_id);
    }

    return rows.map((row) => {
      const parsedCard = JSON.parse(row.card_json);
      const card = CharacterCard.fromObject({
        ...parsedCard,
        hiddenFeaturesKnownBy: hiddenKnowersBySubject.get(row.id) ?? [],
      });
      return {
        id: row.id,
        campaignId: row.campaign_id,
        slug: row.slug,
        scribeSubjectId: row.scribe_subject_id,
        sourceTemplateId: row.source_template_id ?? null,
        name: row.name,
        aliases: JSON.parse(row.aliases_json),
        isPlayer: row.is_player === settings.StepOne,
        tier: row.tier,
        modelOverride: row.model_override,
        card,
        knowledgeDomains: Object.freeze(JSON.parse(row.knowledge_domains_json)),
        knownGlossaryIds: Object.freeze(glossaryByCharacter.get(row.id) ?? []),
        knownHiddenFeatureCharacterIds: Object.freeze(hiddenSubjectsByKnower.get(row.id) ?? []),
        avatarToken: row.avatar_token,
        avatarInitials: row.avatar_initials,
        hasAvatar: row.avatar_updated_at !== null && row.avatar_updated_at !== undefined,
        avatarUpdatedAt: row.avatar_updated_at ?? null,
        avatarPrompt: typeof row.avatar_prompt === settings.StringType
          ? row.avatar_prompt
          : settings.EmptyText,
        archived: row.archived === settings.StepOne,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    });
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {object}
   * @throws {Error}
   */
  #mapCharacter(row) {
    return this.#mapCharacters([row])[SqliteStore.Settings.ZeroValue];
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {object}
   */
  #mapCardEntry(row) {
    return {
      id: row.id,
      campaignId: row.campaign_id,
      characterId: row.character_id,
      kind: row.kind,
      aboutName: row.about_name,
      aboutCharacterId: row.about_character_id,
      text: row.text,
      author: row.author,
      state: row.state,
      replacesEntryId: row.replaces_entry_id,
      roundCharacterId: row.round_character_id,
      retiredByRoundCharacterId: row.retired_by_round_character_id,
      needsReview: row.needs_review === 1,
      hasHistory: row.replaces_entry_id !== null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string} entryId
   * @returns {{character: object, row: Record<string, unknown>} | null}
   */
  #findCardEntry(campaignId, characterId, entryId) {
    const character = this.getCharacter(campaignId, characterId);
    if (character === null) {
      return null;
    }
    const row = this.#db.prepare(
      'SELECT * FROM card_entries WHERE campaign_id = ? AND character_id = ? AND id = ?',
    ).get(campaignId, characterId, entryId);
    return row === undefined ? null : { character, row };
  }

  /**
   * @param {{campaignId: string, characterId: string, kind: string, aboutName: string | null, aboutCharacterId: string | null, text: string, author: string, roundCharacterId: string | null, replacesEntryId: string | null, position: number | null, now: string}} fields
   * @returns {string}
   */
  #insertCardEntry(fields) {
    const entryId = randomUUID();
    this.#db.prepare(
      `INSERT INTO card_entries (
         id, campaign_id, character_id, kind, about_name, about_character_id, text, author,
         round_character_id, retired_by_round_character_id, state, replaces_entry_id, position, needs_review,
         created_at, updated_at
       ) VALUES (
         ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?,
         COALESCE(?, (SELECT COALESCE(MAX(position), 0) + 1 FROM card_entries WHERE character_id = ?)),
         0, ?, ?
       )`,
    ).run(
      entryId,
      fields.campaignId,
      fields.characterId,
      fields.kind,
      fields.aboutName,
      fields.aboutCharacterId,
      fields.text,
      fields.author,
      fields.roundCharacterId,
      EntryState.Current,
      fields.replacesEntryId,
      fields.position,
      fields.characterId,
      fields.now,
      fields.now,
    );
    return entryId;
  }

  /**
   * @param {{id: string, name: string}} character
   * @param {string} kind
   * @returns {string | null}
   * @throws {Error}
   */
  #slotTakenMessage(character, kind) {
    if (!CardEntryRules.Settings.SingleSlotKinds.includes(kind)) {
      return null;
    }
    const currentRows = this.#db.prepare(
      `SELECT id FROM card_entries
       WHERE character_id = ? AND kind = ? AND state = ?
       ORDER BY position ASC`,
    ).all(character.id, kind, EntryState.Current);
    if (kind === EntryKind.Status) {
      return currentRows.length > SqliteStore.Settings.Zero
        ? SqliteStore.Settings.EntryMessages.statusTaken(character.name)
        : null;
    }
    return null;
  }

  /**
   * @param {string} campaignId
   * @param {string} aboutName
   * @returns {string | null}
   * @throws {Error}
   */
  #findLinkedCharacterId(campaignId, aboutName) {
    const normalisedAbout = ScribeText.normaliseName(aboutName);
    const matches = this.#db.prepare(
      'SELECT id, name, slug, aliases_json FROM characters WHERE campaign_id = ? AND archived = 0',
    ).all(campaignId).filter((row) => CardEntryRules.linkedNames({
      name: row.name,
      slug: row.slug,
      aliases: JSON.parse(row.aliases_json),
    }).includes(normalisedAbout));
    return matches.length === 1 ? matches[0].id : null;
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {number} afterSeq
   * @param {number | null} upToSeq
   * @returns {Array<string | number | null>}
   * @throws {RangeError}
   */
  #witnessedTurnParams(campaignId, characterId, afterSeq, upToSeq) {
    this.#validateNonEmptyString(campaignId, 'campaignId');
    this.#validateNonEmptyString(characterId, 'characterId');
    this.#validateNonNegativeInt(afterSeq, 'afterSeq');
    if (upToSeq !== null) {
      this.#validateNonNegativeInt(upToSeq, 'upToSeq');
    }
    return [campaignId, afterSeq, upToSeq, characterId];
  }

  /**
   * @param {unknown} value
   * @returns {boolean | null}
   * @throws {TypeError}
   */
  #validateBrainAutoApply(value) {
    if (value === null || value === undefined) {
      return null;
    }
    if (typeof value !== SqliteStore.Settings.BooleanType) {
      throw new TypeError(SqliteStore.Settings.BrainAutoApplyTypeError);
    }
    return value;
  }

  /**
   * @param {unknown} sceneNumber
   * @returns {number | null}
   * @throws {RangeError}
   */
  #validateOptionalSceneNumber(sceneNumber) {
    if (sceneNumber === null || sceneNumber === undefined) {
      return null;
    }
    if (!Number.isInteger(sceneNumber) || sceneNumber < SqliteStore.Settings.One) {
      throw new RangeError(SqliteStore.Settings.BrainMessages.SummarySceneNumberInvalid);
    }
    return sceneNumber;
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {{character_id: string, campaign_id: string, name: string, tier: string, is_player: number, archived: number} | null}
   */
  #checkSummaryCharacter(campaignId, characterId) {
    const row = this.#db.prepare(SqliteStore.Settings.SelectSummaryCharacterSql).get(campaignId, characterId);
    if (
      row === undefined ||
      row.archived === SqliteStore.Settings.One ||
      row.is_player === SqliteStore.Settings.One ||
      (row.tier !== CharacterTier.Main && row.tier !== CharacterTier.Recurring)
    ) {
      return null;
    }
    return row;
  }

  /**
   * @param {string} rowId
   * @param {string} requiredState
   * @param {string | null} spendId
   * @param {string | null} [repairSpendId]
   * @returns {{character_id: string, to_seq: number, campaign_id: string, name: string, tier: string, is_player: number, archived: number} | null}
   */
  #checkRoundCharacter(rowId, requiredState, spendId, repairSpendId = null) {
    const row = this.#db.prepare(
      `SELECT brain_round_characters.character_id AS character_id, brain_round_characters.to_seq AS to_seq,
              brain_rounds.campaign_id AS campaign_id, characters.name AS name, characters.tier AS tier,
              characters.is_player AS is_player, characters.archived AS archived
       FROM brain_round_characters
       JOIN brain_rounds ON brain_rounds.id = brain_round_characters.round_id
       JOIN characters ON characters.id = brain_round_characters.character_id
       WHERE brain_round_characters.id = ? AND brain_round_characters.state = ?`,
    ).get(rowId, requiredState);
    if (row === undefined) {
      if (spendId !== null || repairSpendId !== null) {
        const attached = this.#db.prepare(SqliteStore.Settings.AttachSpendToFailedRowSql).run(
          spendId,
          repairSpendId,
          rowId,
          RoundCharacterState.Failed,
          spendId,
          repairSpendId,
        );
        if (Number(attached.changes) > SqliteStore.Settings.NoRows) {
          this.#bumpChangeSeq();
        }
      }
      return null;
    }
    if (row.archived === 1 || row.tier !== CharacterTier.Main || row.is_player === 1) {
      this.#db.prepare(SqliteStore.Settings.FailRoundCharacterSql).run(
        RoundCharacterState.Failed,
        SqliteStore.Settings.BrainMessages.noLongerMain(row.name),
        spendId,
        repairSpendId,
        new Date().toISOString(),
        rowId,
      );
      this.#bumpChangeSeq();
      return null;
    }
    return row;
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {{id: string, campaignId: string, state: string, model: string, toSeq: number, startedAt: string, finishedAt: string | null}}
   */
  #mapBrainRound(row) {
    return {
      id: row.id,
      campaignId: row.campaign_id,
      state: row.state,
      model: row.model,
      toSeq: Number(row.to_seq),
      startedAt: row.started_at,
      finishedAt: row.finished_at,
    };
  }

  /**
   * @param {string} campaignId
   * @returns {{id: string, campaignId: string, state: string, model: string, toSeq: number, startedAt: string, finishedAt: string | null} | null}
   */
  #findNewestBrainRound(campaignId) {
    const row = this.#db.prepare(
      'SELECT * FROM brain_rounds WHERE campaign_id = ? ORDER BY started_at DESC, rowid DESC LIMIT 1',
    ).get(campaignId);
    return row === undefined ? null : this.#mapBrainRound(row);
  }

  /**
   * @param {string} campaignId
   * @param {Array<Record<string, unknown>>} characterRows
   * @returns {Array<{characterId: string, name: string, slug: string, readSeq: number, firstRound: boolean, newTurns: number, storedSummaries: number, staleSummaries: number, summaryCount: number, pendingProposals: number, draft: boolean, covered: boolean, reason: string | null, lastRow: {id: string, roundId: string, state: string, message: string | null, proposals: number, readTurns: number, summarisedTurns: number, skippedTurns: number, droppedTags: number, truncated: boolean} | null}>}
   * @throws {Error}
   */
  #buildBrainCoverage(campaignId, characterRows) {
    const newestRound = this.#findNewestBrainRound(campaignId);
    const readStmt = this.#db.prepare('SELECT read_seq FROM brain_reads WHERE character_id = ?');
    const countsStmt = this.#db.prepare(
      `SELECT
         (SELECT COUNT(*) FROM brain_summaries WHERE character_id = ? AND from_seq > ?) AS stored_summaries,
         (SELECT COUNT(*) FROM brain_summaries WHERE character_id = ? AND stale = 1) AS stale_summaries,
         (SELECT COUNT(*) FROM brain_summaries WHERE character_id = ?) AS summary_count,
         (SELECT COUNT(*) FROM brain_proposals WHERE character_id = ? AND state = ?) AS pending_proposals,
         EXISTS (
           SELECT 1 FROM brain_round_characters WHERE character_id = ? AND state = ? AND draft = 1
         ) AS drafted`,
    );
    const lastRowStmt = this.#db.prepare(
      `SELECT id, round_id, state, message, read_turns, summarised_turns, skipped_turns, dropped_tags, truncated,
              (SELECT COUNT(*) FROM brain_proposals
               WHERE brain_proposals.round_character_id = brain_round_characters.id) AS proposals
       FROM brain_round_characters
       WHERE round_id = ? AND character_id = ?`,
    );
    const hydratedCharacters = this.#mapCharacters(characterRows);
    return hydratedCharacters.map((character) => {
      const readRow = readStmt.get(character.id);
      const readSeq = readRow === undefined ? 0 : Number(readRow.read_seq);
      const newTurns = this.countWitnessedTurns(campaignId, character.id, { afterSeq: readSeq });
      const counts = countsStmt.get(
        character.id,
        readSeq,
        character.id,
        character.id,
        character.id,
        ProposalState.Pending,
        character.id,
        RoundCharacterState.Done,
      );
      const staleSummaries = Number(counts.stale_summaries);
      const pendingProposals = Number(counts.pending_proposals);
      const cardEmpty = character.card.speechExamples.length === 0
        && CharacterCard.TextFields.every((field) => character.card[field].length === 0);
      const covered = pendingProposals === 0 && (newTurns > 0 || staleSummaries > 0);
      let reason = null;
      if (pendingProposals > 0) {
        reason = CoverageReason.ProposalsWaiting;
      } else if (!covered) {
        reason = CoverageReason.NothingNew;
      }
      let lastRow = null;
      if (newestRound !== null) {
        const newestRow = lastRowStmt.get(newestRound.id, character.id);
        if (newestRow !== undefined) {
          lastRow = {
            id: newestRow.id,
            roundId: newestRow.round_id,
            state: newestRow.state,
            message: newestRow.message,
            proposals: Number(newestRow.proposals),
            readTurns: Number(newestRow.read_turns),
            summarisedTurns: Number(newestRow.summarised_turns),
            skippedTurns: Number(newestRow.skipped_turns),
            droppedTags: Number(newestRow.dropped_tags),
            truncated: newestRow.truncated === 1,
          };
        }
      }
      return {
        characterId: character.id,
        name: character.name,
        slug: character.slug,
        readSeq,
        firstRound: readRow === undefined,
        newTurns,
        storedSummaries: Number(counts.stored_summaries),
        staleSummaries,
        summaryCount: Number(counts.summary_count),
        pendingProposals,
        draft: cardEmpty && Number(counts.drafted) === 0,
        covered,
        reason,
        lastRow,
      };
    });
  }

  /**
   * @param {string} action
   * @returns {boolean}
   */
  #isRelationshipProposalAction(action) {
    return SqliteStore.Settings.RelationshipProposalActions.includes(action);
  }

  /**
   * @param {unknown} rawPayload
   * @returns {Record<string, unknown> | null}
   * @throws {SyntaxError}
   */
  #parseProposalPayload(rawPayload) {
    if (typeof rawPayload !== SqliteStore.Settings.StringType) {
      return null;
    }
    const parsed = JSON.parse(rawPayload);
    return CharacterCard.isPlainObject(parsed) ? parsed : null;
  }

  /**
   * @param {Record<string, unknown>} row
   * @param {{allowPendingSiblingRoot?: boolean}} [options]
   * @returns {{refusal: string | null, character: object | null, aboutCharacterId: string | null, target: object | null, targetRelationship: object | null, targetFacet: object | null, payload: Record<string, unknown> | null}}
   * @throws {Error}
   */
  #readBrainProposalFit(row, options = {}) {
    const { allowPendingSiblingRoot = false } = options;
    const settings = SqliteStore.Settings;
    const messages = settings.BrainMessages;
    if (this.#isRelationshipProposalAction(row.action)) {
      const character = this.getCharacter(row.campaign_id, row.character_id);
      const payload = this.#parseProposalPayload(row.payload_json);
      if (character === null || payload === null) {
        return {
          refusal: messages.InvalidRelationshipPayload,
          character,
          aboutCharacterId: null,
          target: null,
          targetRelationship: null,
          targetFacet: null,
          payload,
        };
      }
      if (row.action === ProposalAction.RelFacetUpdate || row.action === ProposalAction.RelFacetFade) {
        const facetLookup = payload.facetId ?? payload.facetCode;
        const targetFacet = this.#isNonBlankString(facetLookup)
          ? this.#worldState.getFacet(row.campaign_id, facetLookup)
          : null;
        if (targetFacet === null) {
          return {
            refusal: messages.FacetMissing,
            character,
            aboutCharacterId: null,
            target: null,
            targetRelationship: null,
            targetFacet: null,
            payload,
          };
        }
        const parentRel = this.#worldState.getRelationship(row.campaign_id, targetFacet.relationshipId);
        if (
          parentRel === null ||
          parentRel.fromKind !== EntityRefKind.Character ||
          parentRel.fromRef !== character.id
        ) {
          return {
            refusal: messages.FacetMissing,
            character,
            aboutCharacterId: null,
            target: null,
            targetRelationship: null,
            targetFacet: null,
            payload,
          };
        }
        if (targetFacet.pinned) {
          return {
            refusal: messages.FacetPinned,
            character,
            aboutCharacterId: null,
            target: null,
            targetRelationship: parentRel,
            targetFacet,
            payload,
          };
        }
        if (targetFacet.status === RelationshipFacetStatus.Faded) {
          return {
            refusal: messages.FacetAlreadyFaded,
            character,
            aboutCharacterId: null,
            target: null,
            targetRelationship: parentRel,
            targetFacet,
            payload,
          };
        }
        return {
          refusal: null,
          character,
          aboutCharacterId: null,
          target: null,
          targetRelationship: parentRel,
          targetFacet,
          payload,
        };
      }

      let targetRelationship = null;
      if (this.#isNonBlankString(payload.relationshipId)) {
        targetRelationship = this.#worldState.getRelationship(row.campaign_id, payload.relationshipId);
      }
      if (
        targetRelationship === null &&
        typeof payload.toKind === SqliteStore.Settings.StringType &&
        this.#isNonBlankString(payload.toRef)
      ) {
        targetRelationship = this.#worldState.getRelationshipByPair(
          row.campaign_id,
          EntityRefKind.Character,
          character.id,
          payload.toKind,
          payload.toRef,
        );
      }
      if (
        targetRelationship !== null &&
        (targetRelationship.fromKind !== EntityRefKind.Character || targetRelationship.fromRef !== character.id)
      ) {
        targetRelationship = null;
      }

      if (row.action === ProposalAction.RelRoot) {
        if (targetRelationship !== null && targetRelationship.pinned) {
          return {
            refusal: messages.RelationshipPinned,
            character,
            aboutCharacterId: null,
            target: null,
            targetRelationship,
            targetFacet: null,
            payload,
          };
        }
        if (targetRelationship === null) {
          if (
            typeof payload.toKind !== SqliteStore.Settings.StringType ||
            typeof payload.toRef !== SqliteStore.Settings.StringType ||
            typeof payload.toLabel !== SqliteStore.Settings.StringType ||
            payload.toKind.trim().length === SqliteStore.Settings.Zero ||
            payload.toRef.trim().length === SqliteStore.Settings.Zero ||
            payload.toLabel.trim().length === SqliteStore.Settings.Zero
          ) {
            return {
              refusal: messages.InvalidRelationshipPayload,
              character,
              aboutCharacterId: null,
              target: null,
              targetRelationship: null,
              targetFacet: null,
              payload,
            };
          }
          const hasPayloadBond = this.#isNonBlankString(payload.bond);
          if (!hasPayloadBond) {
            const hasRelationshipId = this.#isNonBlankString(payload.relationshipId);
            return {
              refusal: hasRelationshipId ? messages.RelationshipMissing : messages.InvalidRelationshipPayload,
              character,
              aboutCharacterId: null,
              target: null,
              targetRelationship: null,
              targetFacet: null,
              payload,
            };
          }
        }
        return {
          refusal: null,
          character,
          aboutCharacterId: null,
          target: null,
          targetRelationship,
          targetFacet: null,
          payload,
        };
      }

      if (targetRelationship === null) {
        if (
          allowPendingSiblingRoot &&
          (row.action === ProposalAction.RelFacetAdd || row.action === ProposalAction.RelMilestone) &&
          this.#isNonBlankString(payload.toKind) &&
          this.#isNonBlankString(payload.toRef)
        ) {
          const siblingRoots = this.#db.prepare(settings.SelectPendingSiblingRootsSql).all(
            row.campaign_id,
            row.character_id,
            ProposalState.Pending,
            ProposalAction.RelRoot,
          );
          const hasMatchingSiblingRoot = siblingRoots.some((siblingRow) => {
            const siblingPayload = this.#parseProposalPayload(siblingRow.payload_json);
            return (
              siblingPayload !== null &&
              siblingPayload.toKind === payload.toKind &&
              siblingPayload.toRef === payload.toRef &&
              this.#isNonBlankString(siblingPayload.toLabel) &&
              this.#isNonBlankString(siblingPayload.bond)
            );
          });
          if (hasMatchingSiblingRoot) {
            return {
              refusal: null,
              character,
              aboutCharacterId: null,
              target: null,
              targetRelationship: null,
              targetFacet: null,
              payload,
            };
          }
        }
        return {
          refusal: messages.RelationshipMissing,
          character,
          aboutCharacterId: null,
          target: null,
          targetRelationship: null,
          targetFacet: null,
          payload,
        };
      }
      return {
        refusal: null,
        character,
        aboutCharacterId: null,
        target: null,
        targetRelationship,
        targetFacet: null,
        payload,
      };
    }

    if (row.action === ProposalAction.Add) {
      const character = this.getCharacter(row.campaign_id, row.character_id);
      const aboutCharacterId = row.about_name === null
        ? null
        : this.#findLinkedCharacterId(row.campaign_id, row.about_name);
      return {
        refusal: this.#slotTakenMessage(character, row.kind),
        character,
        aboutCharacterId,
        target: null,
        targetRelationship: null,
        targetFacet: null,
        payload: null,
      };
    }
    if (row.action === ProposalAction.Field) {
      const character = this.getCharacter(row.campaign_id, row.character_id);
      const fieldRefusal = row.field === CharacterCard.Field.HiddenFeatures
        ? messages.ProtectedField
        : character.card[row.field].length > SqliteStore.Settings.Zero
          ? messages.FieldFilled
          : null;
      return {
        refusal: fieldRefusal,
        character,
        aboutCharacterId: null,
        target: null,
        targetRelationship: null,
        targetFacet: null,
        payload: null,
      };
    }
    const target = this.#db.prepare(
      'SELECT * FROM card_entries WHERE id = ? AND character_id = ?',
    ).get(row.entry_id, row.character_id);
    return {
      refusal: target === undefined || target.state !== EntryState.Current
        ? messages.EntryChanged
        : null,
      character: null,
      aboutCharacterId: null,
      target: target ?? null,
      targetRelationship: null,
      targetFacet: null,
      payload: null,
    };
  }

  /**
   * @param {Record<string, unknown>} row
   * @param {string | null} text
   * @param {string} now
   * @param {{bond?: string | null, temperature?: string | null}} [rootEdits]
   * @returns {{refusal: string | null, entryId: string | null, relationshipId: string | null}}
   * @throws {Error}
   */
  #applyBrainProposal(row, text, now, { bond = null, temperature = null } = {}) {
    const {
      refusal,
      character,
      aboutCharacterId,
      target,
      targetRelationship,
      targetFacet,
      payload,
    } = this.#readBrainProposalFit(row);
    if (refusal !== null) {
      return { refusal, entryId: null, relationshipId: null };
    }
    let entryId = null;
    let relationshipId = null;
    if (this.#isRelationshipProposalAction(row.action)) {
      const fromKnower = Object.freeze({
        knowerKind: EntityRefKind.Character,
        knowerRef: character.id,
        knowerLabel: character.name,
      });
      if (row.action === ProposalAction.RelRoot) {
        const nextBond = bond !== null
          ? bond
          : (typeof payload.bond === SqliteStore.Settings.StringType
            ? payload.bond
            : (targetRelationship !== null ? targetRelationship.bond : text));
        const nextTemperature = temperature !== null
          ? temperature
          : (typeof payload.temperature === SqliteStore.Settings.StringType
            ? payload.temperature
            : (targetRelationship !== null ? targetRelationship.temperature : SqliteStore.Settings.EmptyText));
        const upsertInput = {
          fromKind: EntityRefKind.Character,
          fromRef: character.id,
          fromLabel: character.name,
          toKind: targetRelationship !== null ? targetRelationship.toKind : payload.toKind,
          toRef: targetRelationship !== null ? targetRelationship.toRef : payload.toRef,
          toLabel: targetRelationship !== null ? targetRelationship.toLabel : payload.toLabel,
          bond: nextBond,
          temperature: nextTemperature,
          visibility: targetRelationship !== null
            ? (payload.visibility ?? targetRelationship.visibility)
            : (payload.visibility ?? WorldStateVisibility.Hidden),
          needsReview: false,
          roundCharacterId: row.round_character_id,
          respectPinned: true,
        };
        if (targetRelationship === null) {
          upsertInput.knowers = [fromKnower];
        }
        const savedRel = this.#worldState.upsertRelationship(row.campaign_id, upsertInput);
        relationshipId = savedRel.id;
      } else if (row.action === ProposalAction.RelFacetAdd) {
        const facetText = text ?? payload.text;
        this.#worldState.createFacet(row.campaign_id, targetRelationship.id, {
          kind: payload.facetKind,
          text: facetText,
          strength: payload.strength ?? RelationshipFacetStrength.Steady,
          visibility: payload.visibility ?? WorldStateVisibility.Hidden,
          knowers: [fromKnower],
          needsReview: false,
          roundCharacterId: row.round_character_id,
        });
        relationshipId = targetRelationship.id;
      } else if (row.action === ProposalAction.RelFacetUpdate) {
        const facetPatch = {
          text: text ?? payload.text ?? targetFacet.text,
          needsReview: false,
          roundCharacterId: row.round_character_id,
          respectPinned: true,
        };
        if (payload.strength !== undefined) {
          facetPatch.strength = payload.strength;
        }
        if (payload.visibility !== undefined) {
          facetPatch.visibility = payload.visibility;
        }
        if (payload.kind !== undefined) {
          facetPatch.kind = payload.kind;
        }
        this.#worldState.updateFacet(row.campaign_id, targetFacet.id, facetPatch);
        relationshipId = targetFacet.relationshipId;
      } else if (row.action === ProposalAction.RelFacetFade) {
        this.#worldState.fadeFacet(row.campaign_id, targetFacet.id, {
          roundCharacterId: row.round_character_id,
          respectPinned: true,
          needsReview: false,
        });
        relationshipId = targetFacet.relationshipId;
      } else if (row.action === ProposalAction.RelMilestone) {
        let resolvedFacetId = null;
        const rawFacetLookup = payload.facetId ?? payload.facetCode;
        if (this.#isNonBlankString(rawFacetLookup)) {
          const foundFacet = this.#worldState.getFacet(row.campaign_id, rawFacetLookup);
          if (foundFacet !== null && foundFacet.relationshipId === targetRelationship.id) {
            resolvedFacetId = foundFacet.id;
          }
        }
        this.#worldState.createMilestone(row.campaign_id, targetRelationship.id, {
          summary: text ?? payload.summary,
          weight: payload.weight ?? RelationshipMilestoneWeight.Notable,
          facetId: resolvedFacetId,
          day: payload.day ?? null,
          sceneNumber: payload.sceneNumber ?? null,
          turnSeq: payload.turnSeq ?? null,
          visibility: payload.visibility ?? WorldStateVisibility.Hidden,
          knowers: [fromKnower],
          needsReview: false,
          roundCharacterId: row.round_character_id,
        });
        relationshipId = targetRelationship.id;
      }
    } else if (row.action === ProposalAction.Add) {
      const cleanText = CardEntryRules.checkText(text);
      const cleanAboutName = CardEntryRules.checkAbout(row.kind, row.about_name);
      const resolvedAboutCharacterId = cleanAboutName === null
        ? null
        : (cleanAboutName === row.about_name
          ? aboutCharacterId
          : this.#findLinkedCharacterId(row.campaign_id, cleanAboutName));
      entryId = this.#insertCardEntry({
        campaignId: row.campaign_id,
        characterId: row.character_id,
        kind: row.kind,
        aboutName: cleanAboutName,
        aboutCharacterId: resolvedAboutCharacterId,
        text: cleanText,
        author: EntryAuthor.Round,
        roundCharacterId: row.round_character_id,
        replacesEntryId: null,
        position: null,
        now,
      });
    } else if (row.action === ProposalAction.Field) {
      this.#validateNonEmptyString(text, 'text');
      const card = CharacterCard.fromObject({ ...character.card.toObject(), [row.field]: text });
      this.#writeCharacterCard(row.campaign_id, row.character_id, card, now);
    } else {
      if (row.action === ProposalAction.Replace) {
        const cleanText = CardEntryRules.checkText(text);
        entryId = this.#insertCardEntry({
          campaignId: row.campaign_id,
          characterId: row.character_id,
          kind: target.kind,
          aboutName: target.about_name,
          aboutCharacterId: target.about_character_id,
          text: cleanText,
          author: EntryAuthor.Round,
          roundCharacterId: row.round_character_id,
          replacesEntryId: target.id,
          position: target.position,
          now,
        });
        this.#db.prepare('UPDATE card_entries SET state = ?, needs_review = 0, updated_at = ? WHERE id = ?').run(
          EntryState.Replaced,
          now,
          target.id,
        );
      } else {
        this.#db.prepare(
          `UPDATE card_entries
           SET state = ?, needs_review = 0, retired_by_round_character_id = ?, updated_at = ?
           WHERE id = ?`,
        ).run(EntryState.Retired, row.round_character_id, now, target.id);
        entryId = target.id;
      }
    }
    this.#db.prepare('UPDATE brain_proposals SET state = ?, decided_at = ? WHERE id = ?').run(
      ProposalState.Accepted,
      now,
      row.id,
    );
    return { refusal: null, entryId, relationshipId };
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {{id: string, characterId: string, fromSeq: number, toSeq: number, turnCount: number, sceneNumber: number | null, text: string, stale: boolean, createdAt: string, updatedAt: string}}
   */
  #mapBrainSummary(row) {
    return {
      id: row.id,
      characterId: row.character_id,
      fromSeq: Number(row.from_seq),
      toSeq: Number(row.to_seq),
      turnCount: Number(row.turn_count),
      sceneNumber: row.scene_number === null || row.scene_number === undefined ? null : Number(row.scene_number),
      text: row.text,
      stale: row.stale === SqliteStore.Settings.One,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {{id: string, characterId: string, action: string, kind: string | null, aboutName: string | null, field: string | null, text: string | null, payload: Record<string, unknown> | null, entryId: string | null, state: string, decidedAt: string | null}}
   */
  #mapBrainProposal(row) {
    return {
      id: row.id,
      characterId: row.character_id,
      action: row.action,
      kind: row.kind,
      aboutName: row.about_name,
      field: row.field,
      text: row.text,
      payload: this.#parseProposalPayload(row.payload_json),
      entryId: row.entry_id,
      state: row.state,
      decidedAt: row.decided_at,
    };
  }

  /**
   * @param {Record<string, unknown>} row
   * @param {Array<object>} beats
   * @param {ReadonlyArray<object>} [sceneImages]
   * @returns {object}
   * @throws {SyntaxError | TypeError}
   */
  #mapTurn(row, beats, sceneImages = SqliteStore.Settings.EmptySceneImages) {
    return {
      id: row.id,
      campaignId: row.campaign_id,
      seq: Number(row.seq),
      role: row.role,
      mode: row.mode,
      rawText: row.raw_text,
      oocNudge: row.ooc_nudge,
      flashbackId: row.flashback_id ?? null,
      flashbackMode: row.flashback_mode ?? null,
      sceneNumber: Number(row.scene_number),
      witnessIds: JSON.parse(row.witness_ids_json),
      sceneStateBefore: row.scene_state_before_json === null ? null : this.#parseSceneState(row.scene_state_before_json),
      sceneStateAfter: row.scene_state_after_json === null ? null : this.#parseSceneState(row.scene_state_after_json),
      encounterNpcsBefore: row.encounter_npcs_before_json === null
        ? null
        : JSON.parse(row.encounter_npcs_before_json),
      hooksBefore: row.hooks_before_json === null
        ? null
        : JSON.parse(row.hooks_before_json),
      directorPlan: row.director_plan_json === null ? null : JSON.parse(row.director_plan_json),
      truncated: row.truncated === 1,
      createdAt: row.created_at,
      beats,
      sceneImages,
    };
  }

  /**
   * @param {unknown} rawFlashbackId
   * @param {unknown} rawFlashbackMode
   * @param {string} fieldPrefix
   * @returns {{flashbackId: string | null, flashbackMode: string | null}}
   * @throws {TypeError | RangeError}
   */
  #normalizeTurnFlashback(rawFlashbackId, rawFlashbackMode, fieldPrefix) {
    const settings = SqliteStore.Settings;
    const fields = settings.FlashbackFields;
    const messages = settings.FlashbackMessages;
    const normalizedId = rawFlashbackId === undefined ? null : rawFlashbackId;
    const normalizedMode = rawFlashbackMode === undefined ? null : rawFlashbackMode;
    if (normalizedId === null && normalizedMode === null) {
      return { flashbackId: null, flashbackMode: null };
    }
    if (normalizedId === null || normalizedMode === null) {
      throw new RangeError(messages.FlashbackPairMismatch);
    }
    this.#validateNonEmptyString(normalizedId, `${fieldPrefix}.${fields.FlashbackId}`);
    if (typeof normalizedMode !== settings.StringType) {
      throw new TypeError(messages.InvalidModeType);
    }
    FlashbackMode.label(normalizedMode);
    return {
      flashbackId: normalizedId.trim(),
      flashbackMode: normalizedMode,
    };
  }

  /**
   * @param {unknown} rawIds
   * @param {string} fieldName
   * @returns {Array<string>}
   * @throws {TypeError | RangeError}
   */
  #validateFlashbackIdList(rawIds, fieldName) {
    const settings = SqliteStore.Settings;
    const stringIds = this.#validateStringArray(rawIds, fieldName);
    const deduplicated = [];
    const seen = new Set();
    for (const rawItem of stringIds) {
      const trimmedItem = rawItem.trim();
      if (trimmedItem.length === settings.ZeroValue) {
        throw new RangeError(`${fieldName}${settings.FlashbackMessages.EmptyListItemSuffix}`);
      }
      if (!seen.has(trimmedItem)) {
        seen.add(trimmedItem);
        deduplicated.push(trimmedItem);
      }
    }
    return deduplicated;
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} assistantRow
   * @returns {string | null}
   * @throws {SyntaxError}
   */
  #cleanupFlashbackExitOnDelete(campaignId, assistantRow) {
    const settings = SqliteStore.Settings;
    if (typeof assistantRow.director_plan_json !== settings.StringType) {
      return null;
    }
    const parsedPlan = JSON.parse(assistantRow.director_plan_json);
    if (
      !CharacterCard.isPlainObject(parsedPlan) ||
      !CharacterCard.isPlainObject(parsedPlan.flashbackExit) ||
      typeof parsedPlan.flashbackExit.flashbackId !== settings.StringType
    ) {
      return null;
    }
    const trimmedFlashbackId = parsedPlan.flashbackExit.flashbackId.trim();
    if (trimmedFlashbackId.length === settings.ZeroValue) {
      return null;
    }
    const rawKnowledgeEntryIds = parsedPlan.flashbackExit.knowledgeEntryIds;
    if (Array.isArray(rawKnowledgeEntryIds)) {
      const entryIds = rawKnowledgeEntryIds.filter((entryId) => this.#isNonBlankString(entryId));
      if (entryIds.length > settings.ZeroValue) {
        this.#db.prepare(settings.DeleteCardEntriesByIdsSql).run(campaignId, JSON.stringify(entryIds));
      }
    }
    return trimmedFlashbackId;
  }

  /**
   * @param {unknown} value
   * @param {string} label
   * @param {readonly string[] | null} allowedKeys
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  #assertPlainObject(value, label, allowedKeys) {
    if (!CharacterCard.isPlainObject(value)) {
      throw new TypeError(`${label} must be a plain object.`);
    }
    if (Object.getOwnPropertySymbols(value).length > 0) {
      throw new TypeError(`${label} must not have symbol keys.`);
    }
    if (allowedKeys !== null) {
      const allowedSet = new Set(allowedKeys);
      for (const key of Object.keys(value)) {
        if (!allowedSet.has(key)) {
          throw new RangeError(`Unsupported ${label} field: ${key}`);
        }
      }
    }
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  #validateGlossaryText(value, fieldName, maxLength) {
    if (typeof value !== 'string') {
      throw new TypeError(`${fieldName} must be a string.`);
    }
    if (!value.isWellFormed()) {
      throw new RangeError(`${fieldName} must be well-formed text.`);
    }
    if (SqliteStore.Settings.GlossaryForbiddenPattern.test(value)) {
      throw new RangeError(`${fieldName} must not contain <, >, or control characters.`);
    }
    const trimmed = value.trim();
    const length = Array.from(trimmed).length;
    if (length < 1 || length > maxLength) {
      throw new RangeError(`${fieldName} must be 1 to ${maxLength} characters.`);
    }
    return trimmed;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @param {{allowEmpty?: boolean}} [options]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  #validateMultilineText(value, fieldName, maxLength, { allowEmpty = false } = {}) {
    const settings = SqliteStore.Settings;
    if (typeof value !== 'string') {
      throw new TypeError(`${fieldName} must be a string.`);
    }
    if (!value.isWellFormed()) {
      throw new RangeError(`${fieldName} must be well-formed text.`);
    }
    const normalized = value.replace(settings.CrLfPattern, settings.LineSeparator);
    if (settings.MultilineForbiddenPattern.test(normalized)) {
      throw new RangeError(`${fieldName} must not contain <, >, or forbidden control characters.`);
    }
    const trimmed = normalized.trim();
    const minLength = allowEmpty ? settings.ZeroValue : settings.StepOne;
    const codepointLength = Array.from(trimmed).length;
    if (codepointLength < minLength || codepointLength > maxLength) {
      throw new RangeError(`${fieldName} must be ${minLength} to ${maxLength} characters.`);
    }
    return trimmed;
  }

  /**
   * @param {unknown} aliases
   * @param {string} term
   * @returns {Array<string>}
   * @throws {TypeError | RangeError}
   */
  #validateGlossaryAliases(aliases, term) {
    const settings = SqliteStore.Settings;
    if (!Array.isArray(aliases)) {
      throw new TypeError('aliases must be an array.');
    }
    const aliasCopy = [...aliases];
    if (aliasCopy.length > settings.MaxGlossaryAliases) {
      throw new RangeError(`aliases must contain at most ${settings.MaxGlossaryAliases} items.`);
    }
    const foldedTerm = term.toLowerCase();
    const seenAliases = new Set();
    const normalized = [];
    for (const rawAlias of aliasCopy) {
      const cleanAlias = this.#validateGlossaryText(rawAlias, 'alias', settings.MaxGlossaryTermLength);
      const foldedAlias = cleanAlias.toLowerCase();
      if (foldedAlias === foldedTerm || seenAliases.has(foldedAlias)) {
        continue;
      }
      seenAliases.add(foldedAlias);
      normalized.push(cleanAlias);
    }
    return normalized;
  }

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} message
   * @returns {void}
   * @throws {TypeError}
   */
  #assertOptionKeys(options, allowedKeys, message) {
    if (!CharacterCard.isPlainObject(options) || !Reflect.ownKeys(options).every((key) => allowedKeys.includes(key))) {
      throw new TypeError(message);
    }
  }

  /**
   * @param {string} campaignId
   * @param {string} term
   * @param {string | null} excludeEntryId
   * @returns {void}
   * @throws {RangeError}
   */
  #assertGlossaryTermUnique(campaignId, term, excludeEntryId) {
    if (this.#glossaryTermExists(campaignId, term, excludeEntryId)) {
      throw new RangeError(SqliteStore.Settings.SoloMessages.GlossaryDuplicateTerm);
    }
  }

  /**
   * @param {string} campaignId
   * @param {string} term
   * @param {string | null} excludeEntryId
   * @returns {boolean}
   */
  #glossaryTermExists(campaignId, term, excludeEntryId) {
    const foldedTerm = term.toLowerCase();
    const rows = this.#db.prepare(SqliteStore.Settings.SelectGlossaryTermsSql).all(campaignId);
    return rows.some((row) => row.id !== excludeEntryId && row.term.toLowerCase() === foldedTerm);
  }

  /**
   * @param {unknown} rawValue
   * @param {string | null} worldDefault
   * @param {string} contentCeiling
   * @returns {boolean}
   * @throws {TypeError | RangeError}
   */
  #resolveWorldDefaultExplicit(rawValue, worldDefault, contentCeiling) {
    const settings = SqliteStore.Settings;
    if (rawValue !== undefined) {
      if (typeof rawValue !== settings.BooleanType) {
        throw new TypeError(settings.WorldDefaultExplicitTypeError);
      }
      if (rawValue && worldDefault === null) {
        throw new RangeError(settings.WorldDefaultExplicitRequiresSetError);
      }
      return rawValue;
    }
    return worldDefault !== null && ContentCeiling.usesExplicitWorldDefaults(contentCeiling);
  }

  /**
   * @param {string} campaignId
   * @param {string} setKey
   * @param {Readonly<Record<string, string>>} variants
   * @param {boolean} [useExplicit]
   * @param {boolean} [upgradeOppositeMode]
   * @returns {{copied: number, updated: number, skippedWorldDefaultHeadings: string[]}}
   * @throws {Error}
   */
  #copyWorldDefaultHeadings(campaignId, setKey, variants, useExplicit = false, upgradeOppositeMode = false) {
    const settings = SqliteStore.Settings;
    const set = this.#worldDefaults.setByKey(setKey);
    const targetHeadings = set.headingsFor(useExplicit);
    const existingRows = this.#db.prepare(settings.SelectWorldDefaultGlossaryRowsSql).all(campaignId);
    const existingByHeading = new Map();
    for (const row of existingRows) {
      if (!existingByHeading.has(row.world_default_heading)) {
        existingByHeading.set(row.world_default_heading, []);
      }
      existingByHeading.get(row.world_default_heading).push(row);
    }
    const skippedWorldDefaultHeadings = [];
    let copied = settings.ZeroValue;
    let updated = settings.ZeroValue;
    const updateDefinitionStmt = upgradeOppositeMode
      ? this.#db.prepare(settings.UpdateGlossaryDefinitionSql)
      : null;
    const allWorldDefaultSets = upgradeOppositeMode ? this.#worldDefaults.list() : settings.EmptyFrozenArray;
    const now = upgradeOppositeMode ? new Date().toISOString() : null;
    for (const heading of targetHeadings) {
      const rowsForHeading = existingByHeading.get(heading.key);
      if (rowsForHeading !== undefined) {
        if (upgradeOppositeMode && heading.variants.length === settings.ZeroValue) {
          const targetText = heading.textFor(variants[heading.key] ?? null);
          const stockDefinitions = new Set();
          for (const candidateSet of allWorldDefaultSets) {
            for (const candidateExplicit of [false, true]) {
              const candidateHeading = candidateSet.headingByKey(heading.key, candidateExplicit);
              if (
                candidateHeading !== null &&
                candidateHeading.variants.length === settings.ZeroValue &&
                candidateHeading.text !== targetText
              ) {
                stockDefinitions.add(candidateHeading.text);
              }
            }
          }
          if (stockDefinitions.size > settings.ZeroValue) {
            for (const existingRow of rowsForHeading) {
              if (stockDefinitions.has(existingRow.definition)) {
                updateDefinitionStmt.run(targetText, now, existingRow.id, campaignId);
                updated += settings.StepOne;
              }
            }
          }
        }
        continue;
      }
      const term = this.#worldDefaults.entryTerm(heading);
      if (this.#glossaryTermExists(campaignId, term, null)) {
        skippedWorldDefaultHeadings.push(heading.label);
        continue;
      }
      this.createGlossaryEntry(campaignId, {
        term,
        definition: heading.textFor(variants[heading.key] ?? null),
        category: LoreCategory.Lore,
        alwaysActive: true,
        worldDefaultHeading: heading.key,
      });
      copied += settings.StepOne;
    }
    return { copied, updated, skippedWorldDefaultHeadings };
  }

  /**
   * @param {unknown} rawDomains
   * @param {string} [fieldName]
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  #normalizeKnowledgeDomains(rawDomains, fieldName = SqliteStore.Settings.GlossaryFieldNames.KnowledgeDomains) {
    const settings = SqliteStore.Settings;
    if (!Array.isArray(rawDomains)) {
      throw new TypeError(`${fieldName} must be an array.`);
    }
    const seenDomains = new Set();
    const normalized = [];
    for (const rawDomain of rawDomains) {
      if (typeof rawDomain !== settings.StringType) {
        throw new TypeError(`${fieldName} entries must be strings.`);
      }
      if (!rawDomain.isWellFormed()) {
        throw new RangeError(`${fieldName} entries must be well-formed text.`);
      }
      if (settings.GlossaryForbiddenPattern.test(rawDomain)) {
        throw new RangeError(`${fieldName} entries must not contain <, >, or control characters.`);
      }
      const cleaned = rawDomain.trim().toLowerCase();
      if (cleaned.length === settings.ZeroValue) {
        continue;
      }
      if (Array.from(cleaned).length > settings.MaxKnowledgeDomainLength) {
        throw new RangeError(`${fieldName} entries must be at most ${settings.MaxKnowledgeDomainLength} characters.`);
      }
      if (seenDomains.has(cleaned)) {
        continue;
      }
      seenDomains.add(cleaned);
      normalized.push(cleaned);
    }
    if (normalized.length > settings.MaxKnowledgeDomains) {
      throw new RangeError(`${fieldName} must contain at most ${settings.MaxKnowledgeDomains} items.`);
    }
    return Object.freeze(normalized);
  }

  /**
   * @param {unknown} rawKnownBy
   * @param {string} [fieldName]
   * @param {number} [maxItems]
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  #normalizeKnownBy(
    rawKnownBy,
    fieldName = SqliteStore.Settings.GlossaryFieldNames.KnownBy,
    maxItems = SqliteStore.Settings.MaxGlossaryKnownBy,
  ) {
    const settings = SqliteStore.Settings;
    if (!Array.isArray(rawKnownBy)) {
      throw new TypeError(`${fieldName} must be an array.`);
    }
    const seenIds = new Set();
    const normalized = [];
    for (const rawId of rawKnownBy) {
      if (typeof rawId !== settings.StringType) {
        throw new TypeError(`${fieldName} entries must be strings.`);
      }
      if (!rawId.isWellFormed() || settings.GlossaryForbiddenPattern.test(rawId)) {
        throw new RangeError(`${fieldName} entries must not contain <, >, or control characters.`);
      }
      const trimmedId = rawId.trim();
      if (trimmedId.length === settings.ZeroValue) {
        throw new RangeError(`${fieldName} entries must be non-empty strings.`);
      }
      if (seenIds.has(trimmedId)) {
        continue;
      }
      seenIds.add(trimmedId);
      normalized.push(trimmedId);
    }
    if (normalized.length > maxItems) {
      throw new RangeError(`${fieldName} must contain at most ${maxItems} items.`);
    }
    return Object.freeze(normalized);
  }

  /**
   * @param {ReadonlyArray<Record<string, unknown>>} rows
   * @returns {Array<object>}
   * @throws {SyntaxError}
   */
  #mapGlossaryEntries(rows) {
    const settings = SqliteStore.Settings;
    if (rows.length === settings.ZeroValue) {
      return [];
    }
    const entryIdsJson = JSON.stringify(rows.map((row) => row.id));
    const knowersByEntryId = new Map();
    for (const relationRow of this.#db.prepare(settings.SelectKnowersByGlossaryEntriesSql).all(entryIdsJson)) {
      let knowerIds = knowersByEntryId.get(relationRow.glossary_entry_id);
      if (knowerIds === undefined) {
        knowerIds = [];
        knowersByEntryId.set(relationRow.glossary_entry_id, knowerIds);
      }
      knowerIds.push(relationRow.character_id);
    }
    return rows.map((row) => ({
      id: row.id,
      campaignId: row.campaign_id,
      term: row.term,
      aliases: JSON.parse(row.aliases_json),
      definition: row.definition,
      deepNotes: row.deep_notes,
      knowledgeDomains: Object.freeze(JSON.parse(row.knowledge_domains_json)),
      knownBy: Object.freeze(knowersByEntryId.get(row.id) ?? []),
      category: row.category,
      secretNotes: row.secret_notes,
      alwaysActive: row.always_active === settings.StepOne,
      position: Number(row.position),
      worldDefaultHeading: row.world_default_heading,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {object}
   * @throws {SyntaxError}
   */
  #mapGlossaryEntry(row) {
    return this.#mapGlossaryEntries([row])[SqliteStore.Settings.ZeroValue];
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {object}
   */
  #mapCampaignHook(row) {
    return {
      id: row.id,
      campaignId: row.campaign_id,
      code: row.code,
      text: row.text,
      status: row.status,
      consequence: row.consequence,
      startedTurnSeq: row.started_turn_seq === null ? null : Number(row.started_turn_seq),
      resolvedTurnSeq: row.resolved_turn_seq === null ? null : Number(row.resolved_turn_seq),
      position: Number(row.position),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * @param {unknown} hookRows
   * @param {string} fieldName
   * @returns {Array<object>}
   * @throws {TypeError | RangeError}
   */
  #validateHookRows(hookRows, fieldName) {
    const settings = SqliteStore.Settings;
    if (!Array.isArray(hookRows)) {
      throw new TypeError(`${fieldName} must be an array.`);
    }
    if (hookRows.length > settings.MaxHooksPerCampaign) {
      throw new RangeError(settings.HookMessages.CapReached);
    }
    const seenIds = new Set();
    const seenCodes = new Set();
    const validated = [];
    for (const rawHook of hookRows) {
      this.#assertPlainObject(rawHook, `${fieldName} entry`, null);
      this.#validateNonEmptyString(rawHook.id, `${fieldName}.id`);
      const hookId = rawHook.id.trim();
      if (seenIds.has(hookId)) {
        throw new RangeError(`Duplicate campaign hook id: ${hookId}`);
      }
      seenIds.add(hookId);

      this.#validateNonEmptyString(rawHook.code, `${fieldName}.code`);
      const code = rawHook.code.trim();
      const codeMatch = settings.HookCodePattern.exec(code);
      if (
        rawHook.code !== code ||
        codeMatch === null ||
        Number.parseInt(codeMatch[1], 10) < settings.StepOne
      ) {
        throw new RangeError(`${fieldName}.code must match H<positive-integer> format.`);
      }
      if (seenCodes.has(code)) {
        throw new RangeError(`Duplicate campaign hook code: ${code}`);
      }
      seenCodes.add(code);

      const text = this.#validateMultilineText(
        rawHook.text,
        `${fieldName}.${settings.HookFieldNames.Text}`,
        settings.MaxHookTextLength,
        { allowEmpty: false },
      );
      HookStatus.label(rawHook.status);
      const consequence = rawHook.consequence === undefined
        ? settings.EmptyText
        : this.#validateMultilineText(
            rawHook.consequence,
            `${fieldName}.${settings.HookFieldNames.Consequence}`,
            settings.MaxHookConsequenceLength,
            { allowEmpty: true },
          );
      const startedTurnSeq = rawHook.startedTurnSeq === undefined ? null : rawHook.startedTurnSeq;
      if (startedTurnSeq !== null) {
        this.#validateNonNegativeInt(startedTurnSeq, `${fieldName}.startedTurnSeq`);
      }
      const resolvedTurnSeq = rawHook.resolvedTurnSeq === undefined ? null : rawHook.resolvedTurnSeq;
      if (resolvedTurnSeq !== null) {
        this.#validateNonNegativeInt(resolvedTurnSeq, `${fieldName}.resolvedTurnSeq`);
      }
      if (!Number.isInteger(rawHook.position) || rawHook.position < settings.StepOne) {
        throw new RangeError(`${fieldName}.position must be a positive integer.`);
      }
      this.#validateNonEmptyString(rawHook.createdAt, `${fieldName}.createdAt`);
      this.#validateNonEmptyString(rawHook.updatedAt, `${fieldName}.updatedAt`);

      validated.push({
        id: hookId,
        code,
        text,
        status: rawHook.status,
        consequence,
        startedTurnSeq,
        resolvedTurnSeq,
        position: rawHook.position,
        createdAt: rawHook.createdAt.trim(),
        updatedAt: rawHook.updatedAt.trim(),
      });
    }
    return validated;
  }

  /**
   * @param {string} campaignId
   * @param {Array<object>} validatedRows
   * @returns {void}
   */
  #replaceCampaignHooksInTx(campaignId, validatedRows) {
    this.#db.prepare('DELETE FROM campaign_hooks WHERE campaign_id = ?').run(campaignId);
    const insertStmt = this.#db.prepare(
      `INSERT INTO campaign_hooks (
        id, campaign_id, code, text, status, consequence,
        started_turn_seq, resolved_turn_seq, position, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const hookRow of validatedRows) {
      insertStmt.run(
        hookRow.id,
        campaignId,
        hookRow.code,
        hookRow.text,
        hookRow.status,
        hookRow.consequence,
        hookRow.startedTurnSeq,
        hookRow.resolvedTurnSeq,
        hookRow.position,
        hookRow.createdAt,
        hookRow.updatedAt,
      );
    }
  }

  /**
   * @param {{presence: unknown, active: unknown, defaultPresence: string | null}} input
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  #resolveNpcPresenceInput({ presence, active, defaultPresence }) {
    const settings = SqliteStore.Settings;
    if (active !== undefined && typeof active !== settings.BooleanType) {
      throw new TypeError(settings.SoloMessages.NpcActiveTypeError);
    }
    if (presence !== undefined) {
      if (!EncounterNpcPresence.isValid(presence)) {
        throw new RangeError(settings.SoloMessages.NpcPresenceInvalid);
      }
      if (active !== undefined && active !== (presence === EncounterNpcPresence.Active)) {
        throw new RangeError(settings.SoloMessages.NpcPresenceActiveConflict);
      }
      return presence;
    }
    if (active !== undefined) {
      return active ? EncounterNpcPresence.Active : EncounterNpcPresence.Departed;
    }
    if (defaultPresence === null) {
      throw new TypeError(settings.SoloMessages.NpcActiveTypeError);
    }
    return defaultPresence;
  }

  /**
   * @param {Record<string, unknown>} dto
   * @returns {{baseHandle: string, name: string, species: string, gender: string, age: string, appearance: string, role: string, demeanor: string, status: string, manner: string, wants: string, limit: string, presence: string, active: boolean}}
   * @throws {TypeError | RangeError}
   */
  #normalizeNpcCreateDto(dto) {
    const settings = SqliteStore.Settings;
    let rawHandle = '';
    if (dto.handle !== undefined && dto.handle !== null) {
      rawHandle = this.#validateNpcText(dto.handle, 'handle', settings.MaxNpcFieldLength);
    }
    const name = dto.name === undefined ? '' : this.#validateNpcText(dto.name, 'name', settings.MaxNpcNameLength);
    const species = dto.species === undefined
      ? ''
      : this.#validateNpcText(dto.species, 'species', settings.MaxNpcFieldLength);
    const gender = dto.gender === undefined
      ? ''
      : this.#validateNpcText(dto.gender, 'gender', settings.MaxNpcFieldLength);
    const age = dto.age === undefined
      ? ''
      : this.#validateNpcText(dto.age, 'age', settings.MaxNpcFieldLength);
    const appearance = dto.appearance === undefined
      ? ''
      : this.#validateNpcText(dto.appearance, 'appearance', settings.MaxNpcAppearanceLength);
    const role = dto.role === undefined
      ? ''
      : this.#validateNpcText(dto.role, 'role', settings.MaxNpcFieldLength);
    const demeanor = dto.demeanor === undefined
      ? ''
      : this.#validateNpcText(dto.demeanor, 'demeanor', settings.MaxNpcFieldLength);
    const status = dto.status === undefined
      ? ''
      : this.#validateNpcText(dto.status, 'status', settings.MaxNpcStatusLength);
    const manner = dto.manner === undefined
      ? ''
      : this.#validateNpcText(dto.manner, 'manner', settings.MaxNpcAppearanceLength);
    const wants = dto.wants === undefined
      ? ''
      : this.#validateNpcText(dto.wants, 'wants', settings.MaxNpcAppearanceLength);
    const limit = dto.limit === undefined
      ? ''
      : this.#validateNpcText(dto.limit, 'limit', settings.MaxNpcAppearanceLength);
    const knowledgeDomains = dto.knowledgeDomains === undefined
      ? Object.freeze([])
      : this.#normalizeKnowledgeDomains(dto.knowledgeDomains);

    const presence = this.#resolveNpcPresenceInput({
      presence: dto.presence,
      active: dto.active,
      defaultPresence: EncounterNpcPresence.Active,
    });
    const active = presence === EncounterNpcPresence.Active;

    if (name.length === 0 && species.length === 0 && appearance.length === 0) {
      throw new RangeError(settings.SoloMessages.NpcIdentityRequired);
    }

    const handleSeed = rawHandle.length > 0 ? rawHandle : (name || species || appearance);
    const normalizedSeed = handleSeed
      .toLowerCase()
      .replace(settings.NpcHandleSlugStripPattern, '-')
      .replace(settings.NpcHandleTrimHyphenPattern, '')
      .slice(0, settings.MaxNpcHandleLength)
      .replace(settings.NpcHandleTrimHyphenPattern, '');
    const baseHandle = normalizedSeed.length > 0 ? normalizedSeed : settings.NpcHandleFallback;

    return {
      baseHandle,
      name,
      species,
      gender,
      age,
      appearance,
      role,
      demeanor,
      status,
      manner,
      wants,
      limit,
      knowledgeDomains,
      presence,
      active,
    };
  }

  /**
   * @param {string} baseHandle
   * @param {Set<string>} takenHandles
   * @returns {string}
   */
  #allocateNpcHandle(baseHandle, takenHandles) {
    const settings = SqliteStore.Settings;
    let handle = baseHandle;
    if (takenHandles.has(handle)) {
      let suffixNumber = 2;
      while (takenHandles.has(handle)) {
        const suffix = `-${suffixNumber}`;
        const maxBaseLength = settings.MaxNpcHandleLength - suffix.length;
        const truncatedBase = baseHandle
          .slice(0, maxBaseLength)
          .replace(settings.NpcHandleTrimHyphenPattern, '');
        const prefix = truncatedBase.length > 0 ? truncatedBase : settings.NpcHandleFallback;
        handle = `${prefix}${suffix}`;
        suffixNumber += 1;
      }
    }
    takenHandles.add(handle);
    return handle;
  }

  /**
   * @param {{id: string, campaignId: string, handle: string, name: string, species: string, gender: string, age: string, appearance: string, role: string, demeanor: string, status: string, manner: string, wants: string, limit: string, knowledgeDomains?: ReadonlyArray<string>, presence: string, active: boolean, introducedScene: number, introducedTurnSeq: number, now: string}} npcFields
   * @returns {void}
   */
  #insertEncounterNpcRow(npcFields) {
    const settings = SqliteStore.Settings;
    const isActive = npcFields.presence === EncounterNpcPresence.Active;
    const leftTurnSeq = npcFields.presence === EncounterNpcPresence.Departed
      ? npcFields.introducedTurnSeq
      : null;
    const knowledgeDomainsJson = JSON.stringify(
      Array.isArray(npcFields.knowledgeDomains) ? npcFields.knowledgeDomains : [],
    );
    this.#db.prepare(
      `INSERT INTO encounter_npcs (
        id, campaign_id, handle, name, species, gender, age, appearance,
        role, demeanor, status, manner, wants, npc_limit, knowledge_domains_json, active, presence,
        introduced_scene, introduced_turn_seq, left_turn_seq, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      npcFields.id,
      npcFields.campaignId,
      npcFields.handle,
      npcFields.name,
      npcFields.species,
      npcFields.gender,
      npcFields.age,
      npcFields.appearance,
      npcFields.role,
      npcFields.demeanor,
      npcFields.status,
      npcFields.manner,
      npcFields.wants,
      npcFields.limit,
      knowledgeDomainsJson,
      isActive ? settings.NpcActiveFlag : settings.NpcInactiveFlag,
      npcFields.presence,
      npcFields.introducedScene,
      npcFields.introducedTurnSeq,
      leftTurnSeq,
      npcFields.now,
      npcFields.now,
    );
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  #validateNpcText(value, fieldName, maxLength) {
    if (typeof value !== 'string') {
      throw new TypeError(`${fieldName} must be a string.`);
    }
    if (!value.isWellFormed()) {
      throw new RangeError(`${fieldName} must be well-formed text.`);
    }
    if (SqliteStore.Settings.GlossaryForbiddenPattern.test(value)) {
      throw new RangeError(`${fieldName} must not contain <, >, or control characters.`);
    }
    const trimmed = value.trim();
    if (Array.from(trimmed).length > maxLength) {
      throw new RangeError(`${fieldName} must be at most ${maxLength} characters.`);
    }
    return trimmed;
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {object}
   * @throws {SyntaxError}
   */
  #mapEncounterNpc(row) {
    return {
      id: row.id,
      campaignId: row.campaign_id,
      handle: row.handle,
      name: row.name,
      species: row.species,
      gender: row.gender,
      age: row.age,
      appearance: row.appearance,
      role: row.role,
      demeanor: row.demeanor,
      status: row.status,
      manner: row.manner,
      wants: row.wants,
      limit: row.npc_limit,
      knowledgeDomains: Object.freeze(JSON.parse(row.knowledge_domains_json)),
      presence: row.presence,
      active: row.presence === EncounterNpcPresence.Active,
      introducedScene: Number(row.introduced_scene),
      introducedTurnSeq: Number(row.introduced_turn_seq),
      leftTurnSeq: row.left_turn_seq === null ? null : Number(row.left_turn_seq),
      mergedIntoCharacterId: row.merged_into_character_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * @param {unknown} npcRows
   * @param {string} fieldName
   * @returns {Array<object>}
   * @throws {TypeError | RangeError}
   */
  #validateEncounterNpcRows(npcRows, fieldName) {
    const settings = SqliteStore.Settings;
    if (!Array.isArray(npcRows)) {
      throw new TypeError(`${fieldName} must be an array.`);
    }
    const seenIds = new Set();
    const seenHandles = new Set();
    const validated = [];
    for (const rawNpc of npcRows) {
      this.#assertPlainObject(rawNpc, `${fieldName} entry`, null);
      this.#validateNonEmptyString(rawNpc.id, `${fieldName}.id`);
      const npcId = rawNpc.id.trim();
      if (seenIds.has(npcId)) {
        throw new RangeError(`Duplicate encounter NPC id: ${npcId}`);
      }
      seenIds.add(npcId);

      const handle = this.#validateNpcText(rawNpc.handle, `${fieldName}.handle`, settings.MaxNpcHandleLength);
      if (handle.length === 0 || rawNpc.handle !== handle || !settings.NpcHandlePattern.test(handle)) {
        throw new RangeError(`${fieldName}.handle must match lowercase ASCII slug format.`);
      }
      if (seenHandles.has(handle)) {
        throw new RangeError(`Duplicate encounter NPC handle: ${handle}`);
      }
      seenHandles.add(handle);

      const name = rawNpc.name === undefined
        ? ''
        : this.#validateNpcText(rawNpc.name, `${fieldName}.name`, settings.MaxNpcNameLength);
      const species = rawNpc.species === undefined
        ? ''
        : this.#validateNpcText(rawNpc.species, `${fieldName}.species`, settings.MaxNpcFieldLength);
      const gender = rawNpc.gender === undefined
        ? ''
        : this.#validateNpcText(rawNpc.gender, `${fieldName}.gender`, settings.MaxNpcFieldLength);
      const age = rawNpc.age === undefined
        ? ''
        : this.#validateNpcText(rawNpc.age, `${fieldName}.age`, settings.MaxNpcFieldLength);
      const appearance = rawNpc.appearance === undefined
        ? ''
        : this.#validateNpcText(rawNpc.appearance, `${fieldName}.appearance`, settings.MaxNpcAppearanceLength);
      const role = rawNpc.role === undefined
        ? ''
        : this.#validateNpcText(rawNpc.role, `${fieldName}.role`, settings.MaxNpcFieldLength);
      const demeanor = rawNpc.demeanor === undefined
        ? ''
        : this.#validateNpcText(rawNpc.demeanor, `${fieldName}.demeanor`, settings.MaxNpcFieldLength);
      const status = rawNpc.status === undefined
        ? ''
        : this.#validateNpcText(rawNpc.status, `${fieldName}.status`, settings.MaxNpcStatusLength);
      const manner = rawNpc.manner === undefined
        ? ''
        : this.#validateNpcText(rawNpc.manner, `${fieldName}.manner`, settings.MaxNpcAppearanceLength);
      const wants = rawNpc.wants === undefined
        ? ''
        : this.#validateNpcText(rawNpc.wants, `${fieldName}.wants`, settings.MaxNpcAppearanceLength);
      const limit = rawNpc.limit === undefined
        ? ''
        : this.#validateNpcText(rawNpc.limit, `${fieldName}.limit`, settings.MaxNpcAppearanceLength);
      const knowledgeDomains = rawNpc.knowledgeDomains === undefined
        ? Object.freeze([])
        : this.#normalizeKnowledgeDomains(
            rawNpc.knowledgeDomains,
            `${fieldName}.${settings.GlossaryFieldNames.KnowledgeDomains}`,
          );

      const presence = this.#resolveNpcPresenceInput({
        presence: rawNpc.presence,
        active: rawNpc.active,
        defaultPresence: null,
      });
      if (!Number.isInteger(rawNpc.introducedScene) || rawNpc.introducedScene < 1) {
        throw new RangeError(`${fieldName}.introducedScene must be a positive integer.`);
      }
      this.#validateNonNegativeInt(rawNpc.introducedTurnSeq, `${fieldName}.introducedTurnSeq`);
      const leftTurnSeq = rawNpc.leftTurnSeq === undefined ? null : rawNpc.leftTurnSeq;
      if (leftTurnSeq !== null) {
        this.#validateNonNegativeInt(leftTurnSeq, `${fieldName}.leftTurnSeq`);
      }
      this.#validateNonEmptyString(rawNpc.createdAt, `${fieldName}.createdAt`);
      this.#validateNonEmptyString(rawNpc.updatedAt, `${fieldName}.updatedAt`);
      const mergedIntoCharacterId = rawNpc.mergedIntoCharacterId === undefined ? null : rawNpc.mergedIntoCharacterId;
      if (mergedIntoCharacterId !== null) {
        this.#validateNonEmptyString(mergedIntoCharacterId, `${fieldName}.mergedIntoCharacterId`);
      }

      validated.push({
        id: npcId,
        handle,
        name,
        species,
        gender,
        age,
        appearance,
        role,
        demeanor,
        status,
        manner,
        wants,
        limit,
        knowledgeDomains,
        presence,
        active: presence === EncounterNpcPresence.Active,
        introducedScene: rawNpc.introducedScene,
        introducedTurnSeq: rawNpc.introducedTurnSeq,
        leftTurnSeq,
        mergedIntoCharacterId,
        createdAt: rawNpc.createdAt.trim(),
        updatedAt: rawNpc.updatedAt.trim(),
      });
    }
    return validated;
  }

  /**
   * @param {string} campaignId
   * @param {Array<object>} validatedRows
   * @returns {void}
   * @throws {Error}
   */
  #replaceEncounterNpcsInTx(campaignId, validatedRows) {
    const settings = SqliteStore.Settings;
    this.#db.prepare('DELETE FROM encounter_npcs WHERE campaign_id = ?').run(campaignId);
    const insertStmt = this.#db.prepare(
      `INSERT INTO encounter_npcs (
        id, campaign_id, handle, name, species, gender, age, appearance,
        role, demeanor, status, manner, wants, npc_limit, knowledge_domains_json, active, presence,
        introduced_scene, introduced_turn_seq, left_turn_seq, created_at, updated_at, merged_into_character_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const npcRow of validatedRows) {
      insertStmt.run(
        npcRow.id,
        campaignId,
        npcRow.handle,
        npcRow.name,
        npcRow.species,
        npcRow.gender,
        npcRow.age,
        npcRow.appearance,
        npcRow.role,
        npcRow.demeanor,
        npcRow.status,
        npcRow.manner,
        npcRow.wants,
        npcRow.limit,
        JSON.stringify(npcRow.knowledgeDomains),
        npcRow.presence === EncounterNpcPresence.Active ? settings.NpcActiveFlag : settings.NpcInactiveFlag,
        npcRow.presence,
        npcRow.introducedScene,
        npcRow.introducedTurnSeq,
        npcRow.leftTurnSeq,
        npcRow.createdAt,
        npcRow.updatedAt,
        npcRow.mergedIntoCharacterId,
      );
    }
  }

  /**
   * @param {unknown} characterDraft
   * @param {Set<string>} seenSlugs
   * @param {ReadonlyArray<string>} allowedKeys
   * @returns {Record<string, unknown>}
   * @throws {TypeError | RangeError}
   */
  #validateWizardCharacter(characterDraft, seenSlugs, allowedKeys) {
    const settings = SqliteStore.Settings;
    this.#assertPlainObject(characterDraft, 'Wizard character', allowedKeys);
    this.#validateSlug(characterDraft.slug);
    if (characterDraft.slug === ScribeAnswer.Settings.NarratorName) {
      throw new RangeError(settings.SoloMessages.ReservedNarratorSlug);
    }
    if (seenSlugs.has(characterDraft.slug)) {
      throw new RangeError(`Duplicate character slug: ${characterDraft.slug}`);
    }
    seenSlugs.add(characterDraft.slug);

    this.#validateNonEmptyString(characterDraft.name, 'name');
    const trimmedName = characterDraft.name.trim();
    if (trimmedName.length > ScribeAnswer.Settings.MaxLabel) {
      throw new RangeError(`Character name exceeds maximum length (${ScribeAnswer.Settings.MaxLabel}).`);
    }
    if (ScribeText.normaliseName(trimmedName) === ScribeAnswer.Settings.NarratorName) {
      throw new RangeError(settings.SoloMessages.ReservedNarratorName);
    }

    if (characterDraft.card !== undefined) {
      if (!(characterDraft.card instanceof CharacterCard) && !CharacterCard.isPlainObject(characterDraft.card)) {
        throw new TypeError('card must be a plain object.');
      }
      if (
        (!(characterDraft.card instanceof CharacterCard) && Object.hasOwn(characterDraft.card, 'filedFactIds')) ||
        (characterDraft.card instanceof CharacterCard && Object.keys(characterDraft.card.filedFactIds).length > 0)
      ) {
        throw new RangeError(settings.SoloMessages.FiledFactIdsRejected);
      }
      CharacterCard.fromObject(characterDraft.card);
    }

    if (characterDraft.knownHiddenFeatureCharacterIds !== undefined) {
      this.#normalizeKnownBy(
        characterDraft.knownHiddenFeatureCharacterIds,
        settings.CharacterRelationFields.KnownHiddenFeatureCharacterIds,
        settings.MaxCharacterKnownHiddenFeatures,
      );
    }

    const dto = {
      slug: characterDraft.slug,
      name: trimmedName,
    };
    for (const optionalField of settings.WizardCharacterOptionalFields) {
      if (characterDraft[optionalField] !== undefined) {
        dto[optionalField] = characterDraft[optionalField];
      }
    }
    return dto;
  }

  /**
   * @param {Record<string, unknown>} characterDto
   * @returns {{characterDto: Record<string, unknown>, rawSubjectKnowers: ReadonlyArray<string>, rawKnowerSubjects: ReadonlyArray<string>}}
   * @throws {TypeError | RangeError}
   */
  #stripWizardHiddenFeatureRefs(characterDto) {
    const settings = SqliteStore.Settings;
    const strippedDto = { ...characterDto };
    let rawSubjectKnowers = Object.freeze([]);
    if (strippedDto.card !== undefined) {
      const normalizedCard = CharacterCard.fromObject(strippedDto.card);
      rawSubjectKnowers = normalizedCard.hiddenFeaturesKnownBy;
      const cardWithoutKnowers = normalizedCard.toObject();
      cardWithoutKnowers[CharacterCard.SpecialField.HiddenFeaturesKnownBy] = [];
      strippedDto.card = cardWithoutKnowers;
    }
    const rawKnowerSubjects = strippedDto.knownHiddenFeatureCharacterIds === undefined
      ? Object.freeze([])
      : this.#normalizeKnownBy(
          strippedDto.knownHiddenFeatureCharacterIds,
          settings.CharacterRelationFields.KnownHiddenFeatureCharacterIds,
          settings.MaxCharacterKnownHiddenFeatures,
        );
    delete strippedDto[settings.CharacterRelationFields.KnownHiddenFeatureCharacterIds];
    return {
      characterDto: strippedDto,
      rawSubjectKnowers,
      rawKnowerSubjects,
    };
  }

  /**
   * @param {ReadonlyArray<string>} rawRefs
   * @param {Map<string, string>} characterLookup
   * @returns {Array<string>}
   * @throws {RangeError}
   */
  #resolveWizardCharacterIds(rawRefs, characterLookup) {
    const settings = SqliteStore.Settings;
    const seenIds = new Set();
    const resolvedIds = [];
    for (const rawRef of rawRefs) {
      const trimmedRef = rawRef.trim();
      const resolvedId = characterLookup.get(trimmedRef) ?? characterLookup.get(trimmedRef.toLowerCase());
      if (resolvedId === undefined) {
        throw new RangeError(`${settings.RelationMessages.UnknownWizardCharacterPrefix}${trimmedRef}`);
      }
      if (!seenIds.has(resolvedId)) {
        seenIds.add(resolvedId);
        resolvedIds.push(resolvedId);
      }
    }
    return resolvedIds;
  }

  /**
   * @param {string} campaignId
   * @param {object} character
   * @returns {object}
   * @throws {TypeError | RangeError}
   */
  #copyTemplateAvatarIfPresent(campaignId, character) {
    if (character.sourceTemplateId === null) {
      return character;
    }
    const templateAvatar = this.getCharacterTemplateAvatar(character.sourceTemplateId);
    if (templateAvatar === null) {
      return character;
    }
    return this.upsertCharacterAvatar(campaignId, character.id, {
      mimeType: templateAvatar.mimeType,
      imageBlob: templateAvatar.imageBlob,
      prompt: templateAvatar.prompt,
    });
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {object}
   */
  #mapFinding(row) {
    return {
      id: row.id,
      campaignId: row.campaign_id,
      turnId: row.turn_id,
      kind: row.kind,
      subjectId: row.subject_id,
      subjectName: row.subject_name,
      speakerCharacterId: row.speaker_character_id,
      speakerKind: row.speaker_kind ?? null,
      speakerRef: row.speaker_ref ?? null,
      speakerLabel: row.speaker_label ?? null,
      factId: row.fact_id,
      category: row.category,
      bookText: row.book_text,
      summary: row.summary,
      quote: row.quote,
      status: row.status,
      createdAt: row.created_at,
    };
  }
}
