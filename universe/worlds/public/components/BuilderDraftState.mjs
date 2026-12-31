import { CharacterCardSchema } from './CharacterCardSchema.mjs';
import { GlossaryTab } from './GlossaryTab.mjs';
import { ProseDialOptions } from './ProseDialOptions.mjs';
import { TimeOfDayOptions } from './TimeOfDayOptions.mjs';
import { VisualStylePresets } from './VisualStylePresets.mjs';

export class BuilderDraftState {
  static LegacyStorageKey = 'worlds_campaign_builder_draft_v1';

  static Section = Object.freeze({
    Scenario: 'scenario',
    Player: 'player',
    Cast: 'cast',
    World: 'world',
    Opening: 'opening',
  });

  static SectionOrder = Object.freeze([
    BuilderDraftState.Section.Scenario,
    BuilderDraftState.Section.Player,
    BuilderDraftState.Section.Cast,
    BuilderDraftState.Section.World,
    BuilderDraftState.Section.Opening,
  ]);

  static SectionDefs = Object.freeze([
    Object.freeze({ id: BuilderDraftState.Section.Scenario, label: '1. Scenario & Hooks' }),
    Object.freeze({ id: BuilderDraftState.Section.Player, label: '2. Player' }),
    Object.freeze({ id: BuilderDraftState.Section.Cast, label: '3. Cast' }),
    Object.freeze({ id: BuilderDraftState.Section.World, label: '4. World & Encounters' }),
    Object.freeze({ id: BuilderDraftState.Section.Opening, label: '5. Opening & Launch' }),
  ]);

  static Status = Object.freeze({
    Ready: 'ready',
    Attention: 'attention',
    Optional: 'optional',
  });

  static CampaignType = Object.freeze({
    Ensemble: 'ensemble',
    Solo: 'solo',
  });

  static CampaignTypeOptions = Object.freeze([
    Object.freeze({ value: BuilderDraftState.CampaignType.Ensemble, label: 'Ensemble' }),
    Object.freeze({ value: BuilderDraftState.CampaignType.Solo, label: 'Solo (Narrator-led)' }),
  ]);

  static ReplyLength = Object.freeze({
    Compact: 'compact',
    Standard: 'standard',
    Detailed: 'detailed',
    Novelistic: 'novelistic',
  });

  static ReplyLengthOptions = Object.freeze([
    Object.freeze({ value: BuilderDraftState.ReplyLength.Compact, label: 'Compact' }),
    Object.freeze({ value: BuilderDraftState.ReplyLength.Standard, label: 'Standard' }),
    Object.freeze({ value: BuilderDraftState.ReplyLength.Detailed, label: 'Detailed' }),
    Object.freeze({ value: BuilderDraftState.ReplyLength.Novelistic, label: 'Novelistic' }),
  ]);

  static ProsePov = Object.freeze({
    ThirdPerson: 'third_person',
    SecondPerson: 'second_person',
  });

  static ProsePovOptions = Object.freeze([
    Object.freeze({ value: BuilderDraftState.ProsePov.ThirdPerson, label: 'Third person' }),
    Object.freeze({ value: BuilderDraftState.ProsePov.SecondPerson, label: 'Second person' }),
  ]);

  static ProseTense = Object.freeze({
    Past: 'past',
    Present: 'present',
  });

  static ProseTenseOptions = Object.freeze([
    Object.freeze({ value: BuilderDraftState.ProseTense.Past, label: 'Past' }),
    Object.freeze({ value: BuilderDraftState.ProseTense.Present, label: 'Present' }),
  ]);

  static ContentCeiling = Object.freeze({
    FadeToBlack: 'fade_to_black',
    Sensual: 'sensual',
    Explicit: 'explicit',
    ExplicitOpen: 'explicit_open',
    ExplicitNsfw: 'explicit_nsfw',
  });

  static ContentCeilingOptions = Object.freeze([
    Object.freeze({ value: BuilderDraftState.ContentCeiling.FadeToBlack, label: 'Fade to black' }),
    Object.freeze({ value: BuilderDraftState.ContentCeiling.Sensual, label: 'Sensual (non-graphic)' }),
    Object.freeze({ value: BuilderDraftState.ContentCeiling.Explicit, label: 'Explicit (player-led)' }),
    Object.freeze({ value: BuilderDraftState.ContentCeiling.ExplicitOpen, label: 'Explicit (world-driven)' }),
    Object.freeze({ value: BuilderDraftState.ContentCeiling.ExplicitNsfw, label: 'Explicit / NSFW' }),
  ]);

  static AmbienceCadence = Object.freeze({
    Off: 'off',
    Occasional: 'occasional',
    Steady: 'steady',
  });

  static AmbienceCadenceOptions = Object.freeze([
    Object.freeze({ value: BuilderDraftState.AmbienceCadence.Off, label: 'Off' }),
    Object.freeze({ value: BuilderDraftState.AmbienceCadence.Occasional, label: 'Occasional' }),
    Object.freeze({ value: BuilderDraftState.AmbienceCadence.Steady, label: 'Steady' }),
  ]);

  static RefusalPolicy = Object.freeze({
    NonExplicitThenFallback: 'non_explicit_then_fallback',
    FallbackThenNonExplicit: 'fallback_then_non_explicit',
    NonExplicitOnly: 'non_explicit_only',
    FallbackOnly: 'fallback_only',
  });

  static RefusalPolicyOptions = Object.freeze([
    Object.freeze({
      value: BuilderDraftState.RefusalPolicy.NonExplicitThenFallback,
      label: 'Non-explicit retry, then fallback',
    }),
    Object.freeze({
      value: BuilderDraftState.RefusalPolicy.FallbackThenNonExplicit,
      label: 'Fallback model, then non-explicit',
    }),
    Object.freeze({
      value: BuilderDraftState.RefusalPolicy.NonExplicitOnly,
      label: 'Non-explicit retry only',
    }),
    Object.freeze({
      value: BuilderDraftState.RefusalPolicy.FallbackOnly,
      label: 'Fallback model only',
    }),
  ]);

  static DirectorInitiative = Object.freeze({
    WaitForPlayer: 'wait_for_player',
    Balanced: 'balanced',
    PullThePlot: 'pull_the_plot',
  });

  static DirectorInitiativeOptions = Object.freeze([
    Object.freeze({
      value: BuilderDraftState.DirectorInitiative.WaitForPlayer,
      label: 'Wait for player',
    }),
    Object.freeze({
      value: BuilderDraftState.DirectorInitiative.Balanced,
      label: 'Balanced',
    }),
    Object.freeze({
      value: BuilderDraftState.DirectorInitiative.PullThePlot,
      label: 'Pull the plot',
    }),
  ]);

  static OpeningMode = Object.freeze({
    Automatic: 'automatic',
    Player: 'player',
    Assisted: 'assisted',
  });

  static OpeningModeOptions = Object.freeze([
    Object.freeze({ value: BuilderDraftState.OpeningMode.Automatic, label: 'Automatic' }),
    Object.freeze({ value: BuilderDraftState.OpeningMode.Player, label: 'Player written' }),
    Object.freeze({ value: BuilderDraftState.OpeningMode.Assisted, label: 'Player written with AI help' }),
  ]);

  static TurnRole = Object.freeze({
    Assistant: 'assistant',
    User: 'user',
  });

  static TurnRoleOptions = Object.freeze([
    Object.freeze({ value: BuilderDraftState.TurnRole.Assistant, label: 'Narrator' }),
    Object.freeze({ value: BuilderDraftState.TurnRole.User, label: 'Player' }),
  ]);

  static Tier = Object.freeze({
    Main: 'main',
    Recurring: 'recurring',
  });

  static TierOptions = Object.freeze([
    Object.freeze({ value: BuilderDraftState.Tier.Main, label: 'Main' }),
    Object.freeze({ value: BuilderDraftState.Tier.Recurring, label: 'Recurring' }),
  ]);

  static SceneType = Object.freeze({
    Public: 'public',
    Private: 'private',
  });

  static SceneTypeOptions = Object.freeze([
    Object.freeze({ value: BuilderDraftState.SceneType.Public, label: 'Public' }),
    Object.freeze({ value: BuilderDraftState.SceneType.Private, label: 'Private' }),
  ]);

  static SceneSetting = Object.freeze({
    Indoors: 'indoors',
    Outdoors: 'outdoors',
  });

  static BusyLevels = Object.freeze([
    Object.freeze({ key: 'empty', label: 'Empty' }),
    Object.freeze({ key: 'sparse', label: 'Sparse' }),
    Object.freeze({ key: 'busy', label: 'Busy' }),
    Object.freeze({ key: 'packed', label: 'Packed' }),
  ]);

  static DaylightKey = Object.freeze({
    Day: 'day',
    Night: 'night',
  });

  static TableCells = Object.freeze([
    Object.freeze({ settingKey: BuilderDraftState.SceneSetting.Indoors, daylightKey: BuilderDraftState.DaylightKey.Day, label: 'Indoors day' }),
    Object.freeze({ settingKey: BuilderDraftState.SceneSetting.Indoors, daylightKey: BuilderDraftState.DaylightKey.Night, label: 'Indoors night' }),
    Object.freeze({ settingKey: BuilderDraftState.SceneSetting.Outdoors, daylightKey: BuilderDraftState.DaylightKey.Day, label: 'Outdoors day' }),
    Object.freeze({ settingKey: BuilderDraftState.SceneSetting.Outdoors, daylightKey: BuilderDraftState.DaylightKey.Night, label: 'Outdoors night' }),
  ]);

  static DefaultEncounterTable = Object.freeze({
    empty: Object.freeze({
      indoors: Object.freeze({ day: 30, night: 40 }),
      outdoors: Object.freeze({ day: 20, night: 30 }),
    }),
    sparse: Object.freeze({
      indoors: Object.freeze({ day: 15, night: 20 }),
      outdoors: Object.freeze({ day: 12, night: 15 }),
    }),
    busy: Object.freeze({
      indoors: Object.freeze({ day: 8, night: 12 }),
      outdoors: Object.freeze({ day: 6, night: 10 }),
    }),
    packed: Object.freeze({
      indoors: Object.freeze({ day: 5, night: 6 }),
      outdoors: Object.freeze({ day: 4, night: 5 }),
    }),
  });

  static WeightedGroups = Object.freeze([
    Object.freeze({ key: 'species', label: 'Species', addLabel: 'Add species' }),
    Object.freeze({ key: 'genders', label: 'Genders', addLabel: 'Add gender' }),
    Object.freeze({ key: 'ageBrackets', label: 'Age brackets', addLabel: 'Add age bracket' }),
    Object.freeze({ key: 'stances', label: 'Stances', addLabel: 'Add stance' }),
  ]);

  static ModelSlots = Object.freeze([
    Object.freeze({ key: 'director', label: 'Director' }),
    Object.freeze({ key: 'composer', label: 'Composer / Narrator' }),
    Object.freeze({ key: 'main', label: 'Main cast' }),
    Object.freeze({ key: 'recurring', label: 'Recurring cast' }),
    Object.freeze({ key: 'scribe', label: 'Scribe' }),
    Object.freeze({ key: 'pedant', label: 'Pedant' }),
    Object.freeze({ key: 'muse', label: 'Muse' }),
    Object.freeze({ key: 'bookPass', label: 'Book pass' }),
    Object.freeze({ key: 'brainRound', label: 'Brain round' }),
    Object.freeze({ key: 'proseFallback', label: 'Prose fallback' }),
    Object.freeze({ key: 'logicFallback', label: 'Logic fallback' }),
  ]);

  static AvatarTokens = CharacterCardSchema.AvatarTokens;

  static ValidAvatarTokens = CharacterCardSchema.ValidAvatarTokenSet;

  static LorebookKind = Object.freeze({
    Status: 'status',
    Knowledge: 'knowledge',
  });

  static LorebookKinds = CharacterCardSchema.LorebookKinds;

  static RelationshipFacetKind = Object.freeze({
    Likes: 'likes',
    Loves: 'loves',
    Desires: 'desires',
    Trusts: 'trusts',
    Respects: 'respects',
    Protects: 'protects',
    Distrusts: 'distrusts',
    Resents: 'resents',
    Hates: 'hates',
    Fears: 'fears',
  });

  static RelationshipFacetKinds = Object.freeze([
    Object.freeze({ value: BuilderDraftState.RelationshipFacetKind.Likes, label: 'Likes' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetKind.Loves, label: 'Loves' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetKind.Desires, label: 'Desires' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetKind.Trusts, label: 'Trusts' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetKind.Respects, label: 'Respects' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetKind.Protects, label: 'Protects' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetKind.Distrusts, label: 'Distrusts' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetKind.Resents, label: 'Resents' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetKind.Hates, label: 'Hates' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetKind.Fears, label: 'Fears' }),
  ]);

  static RelationshipFacetStrength = Object.freeze({
    Faint: 'faint',
    Steady: 'steady',
    Deep: 'deep',
  });

  static RelationshipFacetStrengths = Object.freeze([
    Object.freeze({ value: BuilderDraftState.RelationshipFacetStrength.Faint, label: 'Faint' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetStrength.Steady, label: 'Steady' }),
    Object.freeze({ value: BuilderDraftState.RelationshipFacetStrength.Deep, label: 'Deep' }),
  ]);

  static RelationshipMilestoneWeight = Object.freeze({
    Core: 'core',
    Notable: 'notable',
  });

  static RelationshipMilestoneWeights = Object.freeze([
    Object.freeze({ value: BuilderDraftState.RelationshipMilestoneWeight.Core, label: 'Core' }),
    Object.freeze({ value: BuilderDraftState.RelationshipMilestoneWeight.Notable, label: 'Notable' }),
  ]);

  static RelationshipVisibility = Object.freeze({
    Hidden: 'hidden',
    Public: 'public',
  });

  static RelationshipVisibilities = Object.freeze([
    Object.freeze({ value: BuilderDraftState.RelationshipVisibility.Hidden, label: 'Hidden' }),
    Object.freeze({ value: BuilderDraftState.RelationshipVisibility.Public, label: 'Public' }),
  ]);

  static CardGroups = Object.freeze([
    Object.freeze({
      key: 'appearance',
      title: 'Appearance',
      fields: Object.freeze([
        Object.freeze({ name: 'age', label: 'Age', single: true, inPlayer: true }),
        Object.freeze({ name: 'hair', label: 'Hair', single: true, inPlayer: true }),
        Object.freeze({ name: 'eyes', label: 'Eyes', single: true, inPlayer: true }),
        Object.freeze({ name: 'height', label: 'Height', single: true, inPlayer: true }),
        Object.freeze({ name: 'body', label: 'Body', single: false, inPlayer: true }),
        Object.freeze({ name: 'face', label: 'Face', single: false, inPlayer: true }),
        Object.freeze({ name: 'features', label: 'Distinguishing features', single: false, inPlayer: true }),
      ]),
    }),
    Object.freeze({
      key: 'personality',
      title: 'Personality & Preferences',
      fields: Object.freeze([
        Object.freeze({ name: 'personalitySummary', label: 'Personality summary', single: false, inPlayer: true }),
        Object.freeze({ name: 'traits', label: 'Traits', single: false, inPlayer: true }),
        Object.freeze({ name: 'habits', label: 'Habits', single: false, inPlayer: false }),
        Object.freeze({ name: 'behavior', label: 'Behavior', single: false, inPlayer: false }),
        Object.freeze({ name: 'likes', label: 'Likes', single: false, inPlayer: false }),
        Object.freeze({ name: 'dislikes', label: 'Dislikes', single: false, inPlayer: false }),
      ]),
    }),
    Object.freeze({
      key: 'sexuality',
      title: 'Sexuality & Boundaries',
      fields: Object.freeze([
        Object.freeze({ name: 'sexualityOrientation', label: 'Orientation', single: false, inPlayer: false }),
        Object.freeze({ name: 'sexualityKinks', label: 'Kinks', single: false, inPlayer: false }),
        Object.freeze({ name: 'sexualityLikes', label: 'Sexual likes', single: false, inPlayer: false }),
        Object.freeze({ name: 'sexualityDislikes', label: 'Sexual dislikes', single: false, inPlayer: false }),
      ]),
    }),
    Object.freeze({
      key: 'voice',
      title: 'Voice & Speech',
      fields: Object.freeze([
        Object.freeze({ name: 'speakingStyle', label: 'Speaking style', single: false, inPlayer: false }),
        Object.freeze({ name: 'speakingQuirks', label: 'Speech quirks', single: false, inPlayer: false }),
      ]),
    }),
    Object.freeze({
      key: 'scenario',
      title: 'Scenario & Notes',
      fields: Object.freeze([
        Object.freeze({ name: 'scenario', label: 'Scenario', single: false, inPlayer: true }),
        Object.freeze({ name: 'characterNote', label: 'Character note', single: false, inPlayer: true }),
      ]),
    }),
  ]);

  static CardFieldDefs = Object.freeze(
    BuilderDraftState.CardGroups.flatMap((group) => group.fields),
  );

  static NpcFieldDefs = Object.freeze([
    Object.freeze({ key: 'handle', label: 'Handle', placeholder: 'auto-generated if blank', multiline: false }),
    Object.freeze({ key: 'name', label: 'Name', placeholder: 'NPC name', multiline: false }),
    Object.freeze({ key: 'species', label: 'Species', placeholder: 'Species', multiline: false }),
    Object.freeze({ key: 'gender', label: 'Gender', placeholder: 'Gender', multiline: false }),
    Object.freeze({ key: 'age', label: 'Age', placeholder: 'Age', multiline: false }),
    Object.freeze({ key: 'role', label: 'Role', placeholder: 'Role', multiline: false }),
    Object.freeze({ key: 'demeanor', label: 'Demeanor', placeholder: 'Demeanor', multiline: false }),
    Object.freeze({ key: 'status', label: 'Status', placeholder: 'Current status', multiline: false }),
    Object.freeze({ key: 'appearance', label: 'Appearance', placeholder: 'Physical appearance (locked)', multiline: true }),
  ]);

  static CadenceKeys = Object.freeze([
    'scribeInterval',
    'timeRollOdds',
    'encounterPublicOdds',
    'encounterPrivateOdds',
  ]);

  static VisualStylePresetOptions = Object.freeze(
    VisualStylePresets.Presets.map((preset) => Object.freeze({ value: preset.id, label: preset.label })),
  );

  static VisualStyleAspectOptions = VisualStylePresets.AspectRatios;

  static FieldIds = Object.freeze({
    CampaignType: 'builder-campaign-type',
    ScenarioTitle: 'builder-scenario-title',
    ScenarioWorldDirection: 'builder-scenario-world-direction',
    ScenarioProseSample: 'builder-scenario-prose-sample',
    ProseDialsSection: 'builder-prose-dials-section',
    ScenarioStyleAnchor: 'builder-scenario-style-anchor',
    ScenarioProseDensity: 'builder-scenario-prose-density',
    ScenarioVocabularyRegister: 'builder-scenario-vocabulary-register',
    ScenarioShowTell: 'builder-scenario-show-tell',
    ScenarioPovTightness: 'builder-scenario-pov-tightness',
    ScenarioGenreFlavor: 'builder-scenario-genre-flavor',
    ScenarioAvoidWords: 'builder-scenario-avoid-words',
    ScenarioSessionFocus: 'builder-scenario-session-focus',
    VisualStylePreset: 'builder-visual-style-preset',
    VisualStyleAspect: 'builder-visual-aspect-ratio',
    VisualStyleCustom: 'builder-visual-custom-style',
    HookInputPrefix: 'builder-hook-input-',
    CadencePrefix: 'builder-cadence-',
    PlayerName: 'builder-player-name',
    PlayerSlug: 'builder-player-slug',
    PlayerAliases: 'builder-player-aliases',
    PlayerKnowledgeDomains: 'builder-player-knowledge-domains',
    PlayerEditBtn: 'builder-player-edit-btn',
    CastNamePrefix: 'builder-cast-name-',
    CastSlugPrefix: 'builder-cast-slug-',
    CastAliasesPrefix: 'builder-cast-aliases-',
    CastKnowledgeDomainsPrefix: 'builder-cast-knowledge-domains-',
    CastCardPrefix: 'builder-cast-card-',
    CastEditPrefix: 'builder-cast-edit-',
    GroupMin: 'builder-group-min',
    GroupMax: 'builder-group-max',
    ForcedRelation: 'builder-forced-relation',
    RegionNotes: 'builder-region-notes',
    TableCellPrefix: 'builder-table-',
    WeightedLabelPrefix: 'builder-weighted-label-',
    WeightedWeightPrefix: 'builder-weighted-weight-',
    GlossaryTermPrefix: 'builder-glossary-term-',
    GlossaryAliasesPrefix: 'builder-glossary-aliases-',
    GlossaryDefinitionPrefix: 'builder-glossary-definition-',
    GlossarySecretPrefix: 'builder-glossary-secret-',
    OpeningDay: 'builder-opening-day',
    OpeningFactKeyPrefix: 'builder-opening-fact-key-',
    OpeningFactTextPrefix: 'builder-opening-fact-text-',
    TurnTextPrefix: 'builder-turn-text-',
    OpeningNpcFieldPrefix: 'builder-opening-npc-field-',
  });

  static Limits = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    DecimalRadix: 10,
    MaxTitleLength: 120,
    MaxWorldDirectionLength: 2000,
    MaxProseSampleLength: 2000,
    MaxCustomStyleLength: VisualStylePresets.MaxCustomStyleChars,
    MaxHooksPerCampaign: 50,
    MaxHookTextLength: GlossaryTab.Limits.MaxHookTextLength,
    MinHooksGenerate: 1,
    MaxHooksGenerate: 10,
    DefaultHooksCount: 4,
    MaxNameLength: 60,
    MaxSlugLength: 48,
    MaxAliases: 20,
    MaxAliasLength: 60,
    MaxInitialsLength: 4,
    MaxLorebookEntries: 40,
    MaxLorebookTextLength: 500,
    MaxLorebookAboutLength: 60,
    MaxPresetToLabelLength: 200,
    MaxPresetBondLength: 600,
    MaxPresetTemperatureLength: 600,
    MaxPresetFacetTextLength: 400,
    MaxPresetMilestoneSummaryLength: 600,
    MaxGlossaryTermLength: 120,
    MaxGlossaryAliases: 20,
    MaxGlossaryDefinitionLength: GlossaryTab.Limits.MaxDefinitionLength,
    MaxGlossarySecretNotesLength: GlossaryTab.Limits.MaxSecretNotesLength,
    DefaultGroupSizeMin: 1,
    DefaultGroupSizeMax: 3,
    MinGroupSize: 1,
    MinWeight: 1,
    MaxWeight: 10000,
    DefaultWeight: 10,
    MinTableOdds: 0,
    MaxTableOdds: 10000,
    MaxWeightedEntries: 30,
    MaxWeightedLabelLength: 80,
    MaxForcedRelationLength: 200,
    MaxRegionNotesLength: 1000,
    MaxOpeningTurns: 50,
    MaxOpeningNpcs: 30,
    MaxSceneFacts: 20,
    MaxSceneFactKeyLength: 40,
    MaxSceneFactTextLength: 200,
    SoloScribeInterval: 0,
    DefaultDay: 1,
  });

  static #Sets = Object.freeze({
    CampaignType: new Set(Object.values(BuilderDraftState.CampaignType)),
    Section: new Set(BuilderDraftState.SectionOrder),
    ReplyLength: new Set(Object.values(BuilderDraftState.ReplyLength)),
    ProsePov: new Set(Object.values(BuilderDraftState.ProsePov)),
    ProseTense: new Set(Object.values(BuilderDraftState.ProseTense)),
    ContentCeiling: new Set(Object.values(BuilderDraftState.ContentCeiling)),
    AmbienceCadence: new Set(Object.values(BuilderDraftState.AmbienceCadence)),
    RefusalPolicy: new Set(Object.values(BuilderDraftState.RefusalPolicy)),
    DirectorInitiative: new Set(Object.values(BuilderDraftState.DirectorInitiative)),
    OpeningMode: new Set(Object.values(BuilderDraftState.OpeningMode)),
    SceneType: new Set(Object.values(BuilderDraftState.SceneType)),
    SceneSetting: new Set(Object.values(BuilderDraftState.SceneSetting)),
    BusyLevel: new Set(BuilderDraftState.BusyLevels.map((level) => level.key)),
    LorebookKind: new Set(BuilderDraftState.LorebookKinds.map((entry) => entry.value)),
    RelationshipFacetKind: new Set(BuilderDraftState.RelationshipFacetKinds.map((entry) => entry.value)),
    RelationshipFacetStrength: new Set(BuilderDraftState.RelationshipFacetStrengths.map((entry) => entry.value)),
    RelationshipMilestoneWeight: new Set(BuilderDraftState.RelationshipMilestoneWeights.map((entry) => entry.value)),
    RelationshipVisibility: new Set(BuilderDraftState.RelationshipVisibilities.map((entry) => entry.value)),
    AllowedPresetKeys: new Set(['toLabel', 'bond', 'temperature', 'visibility', 'pinned', 'facets', 'milestones']),
    AllowedPresetFacetKeys: new Set(['kind', 'text', 'strength', 'visibility', 'pinned']),
    AllowedPresetMilestoneKeys: new Set([
      'summary',
      'weight',
      'day',
      'sceneNumber',
      'turnSeq',
      'visibility',
      'pinned',
    ]),
    ModelSlot: new Set(BuilderDraftState.ModelSlots.map((slot) => slot.key)),
  });

  static #LegacyStepToSection = Object.freeze({
    1: BuilderDraftState.Section.Scenario,
    2: BuilderDraftState.Section.Player,
    3: BuilderDraftState.Section.Cast,
    4: BuilderDraftState.Section.World,
    5: BuilderDraftState.Section.Opening,
  });

  static #Settings = Object.freeze({
    Empty: '',
    Space: ' ',
    Hyphen: '-',
    Comma: ',',
    CommaSpace: ', ',
    NormalForm: 'NFC',
    PlainApostrophe: "'",
    FirstCapture: '$1',
    BareArticle: 'the',
    DefaultAvatarToken: 'slate',
    DefaultPlayerSlug: 'player-character',
    DefaultCastSlug: 'character',
    NarratorReserved: 'narrator',
    LegacyRelationshipKind: 'relationship',
    NpcNameKey: 'name',
    ValueType: Object.freeze({
      String: 'string',
      Number: 'number',
      Boolean: 'boolean',
      Object: 'object',
    }),
    Patterns: Object.freeze({
      Digits: /^\d+$/,
      Slug: /^[a-z0-9][a-z0-9_-]{0,47}$/,
      SlugStrip: /[^a-z0-9_-]+/g,
      SlugEdge: /^[_-]+|[_-]+$/g,
      SingleLineForbidden: CharacterCardSchema.LorebookSingleLinePattern,
      SingleLineForbiddenGlobal: /[\p{Cc}\p{Zl}\p{Zp}<>]+/gu,
      ForbiddenText: /[\p{Cc}<>]/u,
      ProseSampleForbidden: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/,
      WorldDirectionForbidden: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/,
      NulChar: /\0/,
      SceneFactKeyForbidden: /[\p{Cc}<>:]/u,
      NameChar: CharacterCardSchema.AboutNameCharPattern,
      NonNameToken: /[^\p{L}\p{M}\p{N}]+/gu,
      StrippedMarks: /[“”"*`#]/g,
      HonorificSuffix: /[-‐‑‒–—−－](?:san|kun|chan|sama)(?![\p{L}\p{N}])/gu,
      Apostrophes: /[’‘´ʼ]/g,
      FullStops: /\./g,
      Whitespace: /\s+/g,
      WrappingQuotes: /^'\s*(.*?)\s*'$/,
      LeadingThe: /^the /,
      LineBreak: /\r?\n/,
      SpeakerMarkerLine: /^[ \t]*@([^:\r\n]*):(.*)$/,
    }),
    Errors: Object.freeze({
      CampaignTypeInvalid: 'Campaign type must be Ensemble or Solo.',
      TitleRequired: 'Title is required.',
      TitleInvalid: `Title must be at most ${BuilderDraftState.Limits.MaxTitleLength} characters without <, >, or control characters.`,
      ProseSampleLength: `Prose sample must be at most ${BuilderDraftState.Limits.MaxProseSampleLength} characters.`,
      ProseSampleChars: 'Prose sample must not contain <, >, NUL, or control characters.',
      WorldDirectionLength: `World direction must be at most ${BuilderDraftState.Limits.MaxWorldDirectionLength} characters.`,
      WorldDirectionChars: 'World direction must not contain NUL or control characters.',
      VisualStylePresetInvalid: 'Visual style preset is invalid.',
      VisualStyleAspectInvalid: 'Default scene aspect ratio is invalid.',
      VisualStyleCustomLength: `Custom visual style notes must be at most ${VisualStylePresets.MaxCustomStyleChars} characters.`,
      VisualStyleCustomNul: 'Custom visual style notes must not contain NUL characters.',
      HookTextTooLong: `Story hooks must be at most ${BuilderDraftState.Limits.MaxHookTextLength} characters.`,
      HookTextForbidden: 'Story hooks must not contain <, >, or unsupported control characters.',
      TooManyHooks: `At most ${BuilderDraftState.Limits.MaxHooksPerCampaign} story hooks are allowed.`,
      CadenceInvalid: 'Cadence settings must be non-negative integers.',
      NameRequired: 'Character name is required.',
      NameTooLong: `Character name must be at most ${BuilderDraftState.Limits.MaxNameLength} characters.`,
      NameInvalid: 'Character name must not contain <, >, or control characters.',
      NameReserved: 'Character name "Narrator" is reserved.',
      NameDuplicate: 'Character names must be unique across player and cast.',
      SlugRequired: 'Character slug is required.',
      SlugInvalid: 'Slug must be lowercase letters, numbers, underscores, or hyphens starting with a letter or digit.',
      SlugReserved: 'Character slug "narrator" is reserved.',
      SlugDuplicate: 'Character slug must be unique across player and cast.',
      TooManyAliases: `At most ${BuilderDraftState.Limits.MaxAliases} aliases are allowed.`,
      AliasInvalid: `Aliases must be at most ${BuilderDraftState.Limits.MaxAliasLength} characters without <, >, or control characters.`,
      TooManyLorebook: `At most ${BuilderDraftState.Limits.MaxLorebookEntries} lorebook entries are allowed per character.`,
      LorebookKindInvalid: 'Lorebook entry kind is invalid.',
      LorebookTextRequired: 'Lorebook entry text is required.',
      LorebookTextInvalid: `Lorebook entry text must be a single line (<= ${BuilderDraftState.Limits.MaxLorebookTextLength} chars) without <, >, or control characters.`,
      LorebookAboutInvalid: `About character must be <= ${BuilderDraftState.Limits.MaxLorebookAboutLength} chars without <, >, or control characters.`,
      LorebookAboutNeedsName: 'About character must contain at least one letter or number.',
      LorebookDuplicateStatus: 'Only one status lorebook entry is allowed per character.',
      PresetMemberInvalid: 'Cast member must be a plain object.',
      PresetRelationshipsInvalid: 'Preset relationships must be an array.',
      PresetInvalid: 'Preset relationship must be a plain object.',
      PresetFacetInvalid: 'Preset relationship facet must be a plain object.',
      PresetMilestoneInvalid: 'Preset relationship milestone must be a plain object.',
      PresetSymbolsInvalid: 'Preset relationship objects must not contain symbol keys.',
      PresetUnknownKeyPrefix: 'Unsupported preset relationship field: ',
      PresetIndexType: 'Preset relationship index must be an integer.',
      PresetIndexRange: 'Preset relationship index is out of bounds.',
      PresetToLabelRequired: 'Preset relationship target is required.',
      PresetToLabelInvalid: `Preset relationship target must be a single line (<= ${BuilderDraftState.Limits.MaxPresetToLabelLength} chars) without <, >, or control characters.`,
      PresetToLabelNeedsName: 'Preset relationship target must contain at least one letter or number.',
      PresetDuplicateTarget: 'Only one preset relationship per target is allowed per character.',
      PresetPinnedInvalid: 'Preset relationship pinned flag must be a boolean.',
      PresetBondRequired: 'Preset relationship bond is required.',
      PresetBondInvalid: `Preset relationship bond must be a single line (<= ${BuilderDraftState.Limits.MaxPresetBondLength} chars) without <, >, or control characters.`,
      PresetTemperatureInvalid: `Preset relationship temperature must be a single line (<= ${BuilderDraftState.Limits.MaxPresetTemperatureLength} chars) without <, >, or control characters.`,
      PresetVisibilityInvalid: 'Preset relationship visibility must be hidden or public.',
      PresetFacetsInvalid: 'Preset relationship facets must be an array.',
      PresetFacetKindInvalid: 'Preset relationship facet kind is invalid.',
      PresetFacetTextRequired: 'Preset relationship facet text is required.',
      PresetFacetTextInvalid: `Preset relationship facet text must be a single line (<= ${BuilderDraftState.Limits.MaxPresetFacetTextLength} chars) without <, >, or control characters.`,
      PresetFacetStrengthInvalid: 'Preset relationship facet strength is invalid.',
      PresetFacetVisibilityInvalid: 'Preset relationship facet visibility must be hidden or public.',
      PresetMilestonesInvalid: 'Preset relationship milestones must be an array.',
      PresetMilestoneSummaryRequired: 'Preset relationship milestone summary is required.',
      PresetMilestoneSummaryInvalid: `Preset relationship milestone summary must be a single line (<= ${BuilderDraftState.Limits.MaxPresetMilestoneSummaryLength} chars) without <, >, or control characters.`,
      PresetMilestoneWeightInvalid: 'Preset relationship milestone weight must be core or notable.',
      PresetMilestoneVisibilityInvalid: 'Preset relationship milestone visibility must be hidden or public.',
      PresetMilestoneDayInvalid: 'Preset relationship milestone day must be an integer >= 1.',
      PresetMilestoneSceneInvalid: 'Preset relationship milestone scene number must be an integer >= 1.',
      PresetMilestoneTurnInvalid: 'Preset relationship milestone turn number must be an integer >= 0.',
      GroupMinInvalid: `Group size min must be a whole integer of at least ${BuilderDraftState.Limits.MinGroupSize}.`,
      GroupMaxInvalid: 'Group size max must be a whole integer of at least group size min.',
      ForcedRelationInvalid: `Forced relation must be <= ${BuilderDraftState.Limits.MaxForcedRelationLength} chars without <, >, or control characters.`,
      RegionNotesInvalid: `Region notes must be <= ${BuilderDraftState.Limits.MaxRegionNotesLength} chars without <, >, or control characters.`,
      EncounterTableInvalid: `Encounter odds table cells must be integers from ${BuilderDraftState.Limits.MinTableOdds} to ${BuilderDraftState.Limits.MaxTableOdds}.`,
      TooManyWeightedRows: `Each weighted table may contain at most ${BuilderDraftState.Limits.MaxWeightedEntries} rows.`,
      RowLabelRequired: 'Every weighted row must have a non-empty label.',
      RowLabelInvalid: 'Weighted row labels must be <= 80 chars without <, >, or control characters.',
      RowWeightInvalid: `Weights must be integers from ${BuilderDraftState.Limits.MinWeight} to ${BuilderDraftState.Limits.MaxWeight}.`,
      RowDuplicateLabel: 'Duplicate label in weighted table: ',
      GlossaryTermRequired: 'Glossary term is required.',
      GlossaryTermInvalid: `Glossary term must be <= ${BuilderDraftState.Limits.MaxGlossaryTermLength} characters without <, >, or control characters.`,
      GlossaryTermDuplicate: 'Glossary term already exists.',
      GlossaryAliasInvalid: 'Glossary aliases must be <= 120 characters without <, >, or control characters.',
      GlossaryTooManyAliases: `At most ${BuilderDraftState.Limits.MaxGlossaryAliases} aliases are allowed.`,
      GlossaryDefRequired: 'At least one of world lore content, deep notes, or secret notes is required.',
      GlossaryDefInvalid: `World lore content must be <= ${BuilderDraftState.Limits.MaxGlossaryDefinitionLength} characters without <, >, or unsupported control characters.`,
      GlossaryDeepInvalid: `Deep / Specialist notes must be <= ${GlossaryTab.Limits.MaxDeepNotesLength} characters without <, >, or unsupported control characters.`,
      GlossarySecretInvalid: `Secret notes must be <= ${BuilderDraftState.Limits.MaxGlossarySecretNotesLength} characters without <, >, or unsupported control characters.`,
      DayInvalid: 'Day must be a positive integer.',
      TooManyFacts: `At most ${BuilderDraftState.Limits.MaxSceneFacts} opening scene facts are allowed.`,
      FactKeyRequired: 'Opening scene fact key is required.',
      FactKeyInvalid: `Scene fact key must be <= ${BuilderDraftState.Limits.MaxSceneFactKeyLength} chars without <, >, :, or control characters.`,
      FactKeyDuplicate: 'Duplicate opening scene fact key.',
      FactTextRequired: 'Opening scene fact text is required.',
      FactTextInvalid: `Scene fact text must be <= ${BuilderDraftState.Limits.MaxSceneFactTextLength} chars without <, >, or control characters.`,
      TooManyOpeningTurns: `At most ${BuilderDraftState.Limits.MaxOpeningTurns} opening turns are allowed.`,
      OpeningTurnEmptyBeat: 'Each opening turn must contain at least one non-empty beat after @speaker: markers.',
      TooManyOpeningNpcs: `At most ${BuilderDraftState.Limits.MaxOpeningNpcs} opening encounter NPCs are allowed.`,
      NpcIdentityRequired: 'Each opening NPC requires at least one of Name, Species, or Appearance.',
      NpcForbiddenChars: 'Opening NPC fields must not contain <, >, or control characters.',
    }),
  });

  /**
   * @param {unknown} ceiling
   * @returns {boolean}
   */
  static usesExplicitWorldDefaults(ceiling) {
    return (
      ceiling === BuilderDraftState.ContentCeiling.ExplicitOpen ||
      ceiling === BuilderDraftState.ContentCeiling.ExplicitNsfw
    );
  }

  /**
   * @param {{campaignType?: string, settings?: object | null}} [options]
   * @returns {Record<string, unknown>}
   */
  static createEmptyDraft({ campaignType = BuilderDraftState.CampaignType.Ensemble, settings = null } = {}) {
    const sets = BuilderDraftState.#Sets;
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    const resolvedType = sets.CampaignType.has(campaignType)
      ? campaignType
      : BuilderDraftState.CampaignType.Ensemble;
    return {
      campaignType: resolvedType,
      generatorModelOverride: cfg.Empty,
      scenario: {
        title: cfg.Empty,
        plotIdea: cfg.Empty,
        premise: cfg.Empty,
        secretPremise: cfg.Empty,
        styleNotes: cfg.Empty,
        worldDirection: cfg.Empty,
        visualStyle: {
          stylePreset: VisualStylePresets.DefaultStylePreset,
          customStyle: cfg.Empty,
          aspectRatio: VisualStylePresets.DefaultAspectRatio,
        },
        replyLength: BuilderDraftState.ReplyLength.Detailed,
        prosePov: BuilderDraftState.ProsePov.ThirdPerson,
        proseTense: BuilderDraftState.ProseTense.Past,
        proseSample: cfg.Empty,
        ...ProseDialOptions.defaultDialValues(),
        contentCeiling: BuilderDraftState.ContentCeiling.Sensual,
        ambienceCadence: BuilderDraftState.AmbienceCadence.Occasional,
        refusalPolicy: BuilderDraftState.RefusalPolicy.NonExplicitThenFallback,
        directorInitiative: BuilderDraftState.DirectorInitiative.Balanced,
        hooks: [],
        hooksCount: String(limits.DefaultHooksCount),
      },
      playerIncluded: false,
      playerNameHint: cfg.Empty,
      playerConcept: cfg.Empty,
      player: BuilderDraftState.createEmptyCharacter({ isPlayer: true }),
      cast: [],
      world: {
        encounterRegionPrompt: cfg.Empty,
        encounterConfig: BuilderDraftState.createEmptyEncounterConfig(),
        glossary: [],
      },
      opening: {
        location: cfg.Empty,
        day: String(limits.DefaultDay),
        timeLabel: TimeOfDayOptions.Default,
        sceneType: BuilderDraftState.SceneType.Public,
        setting: cfg.Empty,
        busyLevel: cfg.Empty,
        facts: [],
        mode: BuilderDraftState.OpeningMode.Automatic,
        automaticMessage: cfg.Empty,
        playerTurns: [],
        assistedPrompt: cfg.Empty,
        assistedDraft: cfg.Empty,
        assistedTurns: [],
        openingEncounterNpcs: [],
      },
      cadence: {
        scribeInterval: Number.isInteger(settings?.scribeInterval) ? String(settings.scribeInterval) : cfg.Empty,
        timeRollOdds: cfg.Empty,
        encounterPublicOdds: Number.isInteger(settings?.publicOdds) ? String(settings.publicOdds) : cfg.Empty,
        encounterPrivateOdds: Number.isInteger(settings?.privateOdds) ? String(settings.privateOdds) : cfg.Empty,
      },
      models: {},
      ruleToggles: [],
      worldDefault: cfg.Empty,
      worldDefaultExplicit: false,
      worldDefaultVariants: {},
    };
  }

  /**
   * @param {{isPlayer?: boolean, tier?: string}} [options]
   * @returns {Record<string, unknown>}
   */
  static createEmptyCharacter({ isPlayer = false, tier = BuilderDraftState.Tier.Main } = {}) {
    const cfg = BuilderDraftState.#Settings;
    const card = {};
    for (const fieldDef of BuilderDraftState.CardFieldDefs) {
      card[fieldDef.name] = cfg.Empty;
    }
    const base = {
      name: cfg.Empty,
      slug: cfg.Empty,
      aliasesText: cfg.Empty,
      knowledgeDomainsText: cfg.Empty,
      tier: tier === BuilderDraftState.Tier.Recurring ? BuilderDraftState.Tier.Recurring : BuilderDraftState.Tier.Main,
      avatarToken: cfg.DefaultAvatarToken,
      avatarInitials: cfg.Empty,
      sourceTemplateId: null,
      hasAvatar: false,
      avatarUpdatedAt: null,
      card,
      speechExamples: [],
    };
    if (!isPlayer) {
      base.present = true;
      base.lorebookEntries = [];
      base.presetRelationships = [];
    }
    return base;
  }

  /**
   * @param {object | null} [rawTable]
   * @returns {Record<string, Record<string, Record<string, string>>>}
   */
  static createEncounterTableDraft(rawTable = null) {
    const cfg = BuilderDraftState.#Settings;
    const result = {};
    for (const busyDef of BuilderDraftState.BusyLevels) {
      result[busyDef.key] = {
        [BuilderDraftState.SceneSetting.Indoors]: {},
        [BuilderDraftState.SceneSetting.Outdoors]: {},
      };
      for (const cellDef of BuilderDraftState.TableCells) {
        const rawCell = rawTable?.[busyDef.key]?.[cellDef.settingKey]?.[cellDef.daylightKey];
        const fallbackValue = BuilderDraftState.DefaultEncounterTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey];
        let textValue = String(fallbackValue);
        if (typeof rawCell === cfg.ValueType.String) {
          textValue = rawCell;
        } else if (typeof rawCell === cfg.ValueType.Number && Number.isInteger(rawCell)) {
          textValue = String(rawCell);
        }
        result[busyDef.key][cellDef.settingKey][cellDef.daylightKey] = textValue;
      }
    }
    return result;
  }

  /**
   * @returns {Record<string, unknown>}
   */
  static createEmptyEncounterConfig() {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    return {
      species: [],
      genders: [],
      ageBrackets: [],
      stances: [],
      forcedRelation: cfg.Empty,
      groupSizeMin: String(limits.DefaultGroupSizeMin),
      groupSizeMax: String(limits.DefaultGroupSizeMax),
      regionNotes: cfg.Empty,
      encounterTable: BuilderDraftState.createEncounterTableDraft(null),
    };
  }

  /**
   * @param {unknown} raw
   * @param {{settings?: object | null}} [options]
   * @returns {Record<string, unknown>}
   */
  static normalizeDraft(raw, { settings = null } = {}) {
    const cfg = BuilderDraftState.#Settings;
    const sets = BuilderDraftState.#Sets;
    const limits = BuilderDraftState.Limits;
    const base = BuilderDraftState.createEmptyDraft({ settings });
    if (raw === null || typeof raw !== cfg.ValueType.Object || Array.isArray(raw)) {
      return base;
    }

    if (sets.CampaignType.has(raw.campaignType)) {
      base.campaignType = raw.campaignType;
    }
    if (typeof raw.generatorModelOverride === cfg.ValueType.String) {
      base.generatorModelOverride = raw.generatorModelOverride;
    }

    if (raw.scenario !== null && typeof raw.scenario === cfg.ValueType.Object && !Array.isArray(raw.scenario)) {
      const src = raw.scenario;
      base.scenario = {
        title: typeof src.title === cfg.ValueType.String ? src.title : cfg.Empty,
        plotIdea: typeof src.plotIdea === cfg.ValueType.String ? src.plotIdea : cfg.Empty,
        premise: typeof src.premise === cfg.ValueType.String ? src.premise : cfg.Empty,
        secretPremise: typeof src.secretPremise === cfg.ValueType.String ? src.secretPremise : cfg.Empty,
        styleNotes: typeof src.styleNotes === cfg.ValueType.String ? src.styleNotes : cfg.Empty,
        worldDirection: typeof src.worldDirection === cfg.ValueType.String ? src.worldDirection : cfg.Empty,
        visualStyle: { ...VisualStylePresets.normalizeVisualStyle(src.visualStyle) },
        replyLength: sets.ReplyLength.has(src.replyLength) ? src.replyLength : BuilderDraftState.ReplyLength.Detailed,
        prosePov: sets.ProsePov.has(src.prosePov) ? src.prosePov : BuilderDraftState.ProsePov.ThirdPerson,
        proseTense: sets.ProseTense.has(src.proseTense) ? src.proseTense : BuilderDraftState.ProseTense.Past,
        proseSample: typeof src.proseSample === cfg.ValueType.String ? src.proseSample : cfg.Empty,
        ...ProseDialOptions.normalizeDialValues(src),
        contentCeiling: sets.ContentCeiling.has(src.contentCeiling)
          ? src.contentCeiling
          : BuilderDraftState.ContentCeiling.Sensual,
        ambienceCadence: sets.AmbienceCadence.has(src.ambienceCadence)
          ? src.ambienceCadence
          : BuilderDraftState.AmbienceCadence.Occasional,
        refusalPolicy: sets.RefusalPolicy.has(src.refusalPolicy)
          ? src.refusalPolicy
          : BuilderDraftState.RefusalPolicy.NonExplicitThenFallback,
        directorInitiative: sets.DirectorInitiative.has(src.directorInitiative)
          ? src.directorInitiative
          : BuilderDraftState.DirectorInitiative.Balanced,
        hooks: Array.isArray(src.hooks)
          ? src.hooks.filter((hookItem) => typeof hookItem === cfg.ValueType.String)
          : [],
        hooksCount: typeof src.hooksCount === cfg.ValueType.String
          ? src.hooksCount
          : (Number.isInteger(src.hooksCount) ? String(src.hooksCount) : String(limits.DefaultHooksCount)),
      };
    }

    base.playerIncluded = Boolean(raw.playerIncluded);
    if (typeof raw.playerNameHint === cfg.ValueType.String) {
      base.playerNameHint = raw.playerNameHint;
    }
    if (typeof raw.playerConcept === cfg.ValueType.String) {
      base.playerConcept = raw.playerConcept;
    }
    if (raw.player !== null && typeof raw.player === cfg.ValueType.Object && !Array.isArray(raw.player)) {
      base.player = BuilderDraftState.#normalizeCharacter(raw.player, { isPlayer: true });
    }

    if (Array.isArray(raw.cast)) {
      base.cast = raw.cast
        .filter((member) => member !== null && typeof member === cfg.ValueType.Object && !Array.isArray(member))
        .map((member) => BuilderDraftState.#normalizeCharacter(member, { isPlayer: false }));
    }

    const rawWorld = raw.world !== null && typeof raw.world === cfg.ValueType.Object && !Array.isArray(raw.world)
      ? raw.world
      : {};
    const rawEncConfig = rawWorld.encounterConfig;
    let normalizedEncounterConfig = BuilderDraftState.createEmptyEncounterConfig();
    if (rawEncConfig !== null && typeof rawEncConfig === cfg.ValueType.Object && !Array.isArray(rawEncConfig)) {
      /**
       * @param {unknown} rows
       * @returns {Array<{label: string, weight: string}>}
       */
      const mapWeightedRows = (rows) => {
        if (!Array.isArray(rows)) {
          return [];
        }
        return rows
          .filter((row) => row !== null && typeof row === cfg.ValueType.Object)
          .map((row) => ({
            label: typeof row.label === cfg.ValueType.String ? row.label : cfg.Empty,
            weight: row.weight === undefined || row.weight === null
              ? String(limits.DefaultWeight)
              : String(row.weight),
          }));
      };
      normalizedEncounterConfig = {
        species: mapWeightedRows(rawEncConfig.species),
        genders: mapWeightedRows(rawEncConfig.genders),
        ageBrackets: mapWeightedRows(rawEncConfig.ageBrackets),
        stances: mapWeightedRows(rawEncConfig.stances),
        forcedRelation: typeof rawEncConfig.forcedRelation === cfg.ValueType.String ? rawEncConfig.forcedRelation : cfg.Empty,
        groupSizeMin: rawEncConfig.groupSizeMin === undefined || rawEncConfig.groupSizeMin === null
          ? String(limits.DefaultGroupSizeMin)
          : String(rawEncConfig.groupSizeMin),
        groupSizeMax: rawEncConfig.groupSizeMax === undefined || rawEncConfig.groupSizeMax === null
          ? String(limits.DefaultGroupSizeMax)
          : String(rawEncConfig.groupSizeMax),
        regionNotes: typeof rawEncConfig.regionNotes === cfg.ValueType.String ? rawEncConfig.regionNotes : cfg.Empty,
        encounterTable: BuilderDraftState.createEncounterTableDraft(rawEncConfig.encounterTable ?? null),
      };
    }
    const normalizedGlossary = Array.isArray(rawWorld.glossary)
      ? rawWorld.glossary
        .filter((entry) => entry !== null && typeof entry === cfg.ValueType.Object && !Array.isArray(entry))
        .map((entry) => ({
          term: typeof entry.term === cfg.ValueType.String ? entry.term : cfg.Empty,
          category: GlossaryTab.normalizeCategory(entry.category),
          aliases: BuilderDraftState.parseAliases(entry.aliases ?? entry.aliasesText),
          definition: typeof entry.definition === cfg.ValueType.String ? entry.definition : cfg.Empty,
          deepNotes: typeof entry.deepNotes === cfg.ValueType.String ? entry.deepNotes : cfg.Empty,
          knowledgeDomains: GlossaryTab.parseKnowledgeDomains(entry.knowledgeDomains ?? entry.knowledgeDomainsText).domains,
          knownBy: Array.isArray(entry.knownBy)
            ? entry.knownBy.filter((knowerId) => typeof knowerId === cfg.ValueType.String && knowerId.trim().length > limits.Zero)
            : [],
          secretNotes: typeof entry.secretNotes === cfg.ValueType.String ? entry.secretNotes : cfg.Empty,
          alwaysActive: Boolean(entry.alwaysActive),
        }))
      : [];
    base.world = {
      encounterRegionPrompt: typeof rawWorld.encounterRegionPrompt === cfg.ValueType.String
        ? rawWorld.encounterRegionPrompt
        : cfg.Empty,
      encounterConfig: normalizedEncounterConfig,
      glossary: normalizedGlossary,
    };

    if (raw.opening !== null && typeof raw.opening === cfg.ValueType.Object && !Array.isArray(raw.opening)) {
      const srcOpening = raw.opening;
      base.opening = {
        location: typeof srcOpening.location === cfg.ValueType.String ? srcOpening.location : cfg.Empty,
        day: typeof srcOpening.day === cfg.ValueType.String || Number.isInteger(srcOpening.day)
          ? String(srcOpening.day)
          : String(limits.DefaultDay),
        timeLabel: TimeOfDayOptions.labelOrDefault(srcOpening.timeLabel),
        sceneType: sets.SceneType.has(srcOpening.sceneType)
          ? srcOpening.sceneType
          : BuilderDraftState.SceneType.Public,
        setting: sets.SceneSetting.has(srcOpening.setting) ? srcOpening.setting : cfg.Empty,
        busyLevel: sets.BusyLevel.has(srcOpening.busyLevel) ? srcOpening.busyLevel : cfg.Empty,
        facts: Array.isArray(srcOpening.facts)
          ? srcOpening.facts
            .filter((factItem) => factItem !== null && typeof factItem === cfg.ValueType.Object && !Array.isArray(factItem))
            .map((factItem) => ({
              key: typeof factItem.key === cfg.ValueType.String ? factItem.key : cfg.Empty,
              text: typeof factItem.text === cfg.ValueType.String ? factItem.text : cfg.Empty,
            }))
          : [],
        mode: sets.OpeningMode.has(srcOpening.mode) ? srcOpening.mode : BuilderDraftState.OpeningMode.Automatic,
        automaticMessage: typeof srcOpening.automaticMessage === cfg.ValueType.String
          ? srcOpening.automaticMessage
          : cfg.Empty,
        playerTurns: BuilderDraftState.#normalizeTurns(srcOpening.playerTurns),
        assistedPrompt: typeof srcOpening.assistedPrompt === cfg.ValueType.String
          ? srcOpening.assistedPrompt
          : cfg.Empty,
        assistedDraft: typeof srcOpening.assistedDraft === cfg.ValueType.String
          ? srcOpening.assistedDraft
          : cfg.Empty,
        assistedTurns: BuilderDraftState.#normalizeTurns(srcOpening.assistedTurns),
        openingEncounterNpcs: Array.isArray(srcOpening.openingEncounterNpcs)
          ? srcOpening.openingEncounterNpcs
            .filter((npc) => npc !== null && typeof npc === cfg.ValueType.Object && !Array.isArray(npc))
            .map((npc) => BuilderDraftState.normalizeNpcDraft(npc))
          : [],
      };
    }

    if (raw.cadence !== null && typeof raw.cadence === cfg.ValueType.Object && !Array.isArray(raw.cadence)) {
      for (const cadenceKey of BuilderDraftState.CadenceKeys) {
        const rawCadence = raw.cadence[cadenceKey];
        if (typeof rawCadence === cfg.ValueType.String) {
          base.cadence[cadenceKey] = rawCadence;
        } else if (typeof rawCadence === cfg.ValueType.Number && Number.isInteger(rawCadence)) {
          base.cadence[cadenceKey] = String(rawCadence);
        }
      }
    }

    if (raw.models !== null && typeof raw.models === cfg.ValueType.Object && !Array.isArray(raw.models)) {
      const normalizedModels = {};
      for (const [slotKey, slotVal] of Object.entries(raw.models)) {
        if (sets.ModelSlot.has(slotKey) && typeof slotVal === cfg.ValueType.String) {
          normalizedModels[slotKey] = slotVal;
        }
      }
      base.models = normalizedModels;
    }

    if (Array.isArray(raw.ruleToggles)) {
      base.ruleToggles = raw.ruleToggles
        .filter((toggle) => (
          toggle !== null &&
          typeof toggle === cfg.ValueType.Object &&
          typeof toggle.ruleId === cfg.ValueType.String &&
          toggle.ruleId.trim().length > limits.Zero &&
          typeof toggle.enabled === cfg.ValueType.Boolean
        ))
        .map((toggle) => ({
          ruleId: toggle.ruleId.trim(),
          enabled: toggle.enabled,
        }));
    }

    if (typeof raw.worldDefault === cfg.ValueType.String) {
      base.worldDefault = raw.worldDefault;
    }
    if (typeof raw.worldDefaultExplicit === cfg.ValueType.Boolean) {
      base.worldDefaultExplicit = base.worldDefault !== cfg.Empty && raw.worldDefaultExplicit;
    } else if (raw.worldDefaultExplicit === undefined) {
      base.worldDefaultExplicit = (
        base.worldDefault !== cfg.Empty &&
        BuilderDraftState.usesExplicitWorldDefaults(base.scenario.contentCeiling)
      );
    }
    if (
      raw.worldDefaultVariants !== null &&
      typeof raw.worldDefaultVariants === cfg.ValueType.Object &&
      !Array.isArray(raw.worldDefaultVariants)
    ) {
      base.worldDefaultVariants = Object.fromEntries(
        Object.entries(raw.worldDefaultVariants)
          .filter(([, variantKey]) => typeof variantKey === cfg.ValueType.String),
      );
    }

    return base;
  }

  /**
   * @param {unknown} raw
   * @param {{settings?: object | null}} [options]
   * @returns {{activeSection: string, campaignType: string, title: string, draft: Record<string, unknown>}}
   */
  static fromLegacyDraft(raw, { settings = null } = {}) {
    const cfg = BuilderDraftState.#Settings;
    const sets = BuilderDraftState.#Sets;
    if (raw === null || typeof raw !== cfg.ValueType.Object || Array.isArray(raw)) {
      const empty = BuilderDraftState.createEmptyDraft({ settings });
      return {
        activeSection: BuilderDraftState.Section.Scenario,
        campaignType: empty.campaignType,
        title: cfg.Empty,
        draft: empty,
      };
    }

    const numericStep = Number(raw.step);
    let activeSection = BuilderDraftState.Section.Scenario;
    if (sets.Section.has(raw.activeSection)) {
      activeSection = raw.activeSection;
    } else if (Number.isInteger(numericStep) && BuilderDraftState.#LegacyStepToSection[numericStep] !== undefined) {
      activeSection = BuilderDraftState.#LegacyStepToSection[numericStep];
    }

    const mergedWorld = {
      ...(raw.world !== null && typeof raw.world === cfg.ValueType.Object && !Array.isArray(raw.world) ? raw.world : {}),
    };
    if (mergedWorld.encounterRegionPrompt === undefined && typeof raw.encounterRegionPrompt === cfg.ValueType.String) {
      mergedWorld.encounterRegionPrompt = raw.encounterRegionPrompt;
    }
    if (mergedWorld.encounterConfig === undefined && raw.encounterConfig !== undefined) {
      mergedWorld.encounterConfig = raw.encounterConfig;
    }
    if (mergedWorld.glossary === undefined && raw.glossary !== undefined) {
      mergedWorld.glossary = raw.glossary;
    }

    const generatorModelOverride = typeof raw.generatorModelOverride === cfg.ValueType.String
      ? raw.generatorModelOverride
      : (typeof raw.modelOverride === cfg.ValueType.String ? raw.modelOverride : cfg.Empty);

    const draft = BuilderDraftState.normalizeDraft(
      {
        campaignType: raw.campaignType,
        generatorModelOverride,
        scenario: raw.scenario,
        playerIncluded: raw.playerIncluded,
        playerNameHint: raw.playerNameHint,
        playerConcept: raw.playerConcept,
        player: raw.player,
        cast: raw.cast,
        world: mergedWorld,
        opening: raw.opening,
        cadence: raw.cadence,
        models: raw.models,
        ruleToggles: raw.ruleToggles,
        worldDefault: raw.worldDefault,
        worldDefaultExplicit: raw.worldDefaultExplicit,
        worldDefaultVariants: raw.worldDefaultVariants,
      },
      { settings },
    );

    const title = BuilderDraftState.sanitizeTitle(draft.scenario.title);
    return {
      activeSection,
      campaignType: draft.campaignType,
      title,
      draft,
    };
  }

  /**
   * @param {unknown} rawTitle
   * @returns {string}
   */
  static sanitizeTitle(rawTitle) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    if (typeof rawTitle !== cfg.ValueType.String) {
      return cfg.Empty;
    }
    const cleaned = rawTitle
      .replace(cfg.Patterns.SingleLineForbiddenGlobal, cfg.Space)
      .trim();
    return Array.from(cleaned)
      .slice(limits.Zero, limits.MaxTitleLength)
      .join(cfg.Empty)
      .trim();
  }

  /**
   * @param {string} rawText
   * @param {string} [fallbackText]
   * @returns {string}
   */
  static normalizeSlug(rawText, fallbackText = BuilderDraftState.#Settings.Empty) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    /**
     * @param {unknown} sourceText
     * @returns {string}
     */
    const slugify = (sourceText) => {
      return (typeof sourceText === cfg.ValueType.String ? sourceText : cfg.Empty)
        .toLowerCase()
        .replace(cfg.Patterns.SlugStrip, cfg.Hyphen)
        .replace(cfg.Patterns.SlugEdge, cfg.Empty)
        .slice(limits.Zero, limits.MaxSlugLength)
        .replace(cfg.Patterns.SlugEdge, cfg.Empty);
    };
    const primary = slugify(rawText);
    return primary.length > limits.Zero ? primary : slugify(fallbackText);
  }

  /**
   * @param {string} baseSlug
   * @param {Set<string>} takenSlugs
   * @returns {string}
   */
  static deduplicateSlug(baseSlug, takenSlugs) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    const cleaned = BuilderDraftState.normalizeSlug(baseSlug, cfg.DefaultCastSlug);
    const safeBase = cleaned === cfg.NarratorReserved || cleaned.length === limits.Zero
      ? cfg.DefaultCastSlug
      : cleaned;
    if (!takenSlugs.has(safeBase)) {
      return safeBase;
    }
    let counter = limits.Two;
    while (true) {
      const suffix = `${cfg.Hyphen}${counter}`;
      const maxBaseLength = Math.max(limits.One, limits.MaxSlugLength - suffix.length);
      const trimmedBase = safeBase.slice(limits.Zero, maxBaseLength).replace(cfg.Patterns.SlugEdge, cfg.Empty);
      const candidate = `${trimmedBase || cfg.DefaultCastSlug}${suffix}`;
      if (!takenSlugs.has(candidate) && candidate !== cfg.NarratorReserved) {
        return candidate;
      }
      counter += limits.One;
    }
  }

  /**
   * @param {unknown} rawAliases
   * @returns {Array<string>}
   */
  static parseAliases(rawAliases) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    if (Array.isArray(rawAliases)) {
      return rawAliases
        .filter((entry) => typeof entry === cfg.ValueType.String)
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > limits.Zero);
    }
    if (typeof rawAliases !== cfg.ValueType.String) {
      return [];
    }
    return rawAliases
      .split(cfg.Comma)
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > limits.Zero);
  }

  /**
   * @param {Record<string, unknown>} draft
   * @param {{includeSecretPremise?: boolean, includeProseSettings?: boolean}} [options]
   * @returns {Record<string, unknown>}
   */
  static buildScenarioContext(draft, { includeSecretPremise = false, includeProseSettings = false } = {}) {
    const scenario = draft.scenario;
    const limits = BuilderDraftState.Limits;
    const context = {
      title: scenario.title.trim(),
      premise: scenario.premise,
      styleNotes: scenario.styleNotes,
      worldDirection: scenario.worldDirection,
      hooks: scenario.hooks.map((hookItem) => hookItem.trim()).filter((hookItem) => hookItem.length > limits.Zero),
    };
    if (includeSecretPremise === true) {
      context.secretPremise = scenario.secretPremise;
    }
    if (includeProseSettings === true) {
      context.replyLength = scenario.replyLength;
      context.prosePov = scenario.prosePov;
      context.proseTense = scenario.proseTense;
      context.proseSample = scenario.proseSample;
    }
    return context;
  }

  /**
   * @param {Record<string, unknown>} draft
   * @returns {Record<string, unknown> | null}
   */
  static buildPlayerContext(draft) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    if (!draft.playerIncluded || draft.player.name.trim().length === limits.Zero) {
      return null;
    }
    const slug = draft.player.slug.trim().length > limits.Zero
      ? draft.player.slug.trim()
      : BuilderDraftState.normalizeSlug(draft.player.name, cfg.DefaultPlayerSlug);
    return {
      slug,
      name: draft.player.name.trim(),
      aliases: BuilderDraftState.parseAliases(draft.player.aliasesText),
      card: BuilderDraftState.buildCardPayload(draft.player.card, draft.player.speechExamples),
    };
  }

  /**
   * @param {Record<string, unknown>} draft
   * @param {number | null} [excludeIndex]
   * @returns {Array<Record<string, unknown>>}
   */
  static buildCastContext(draft, excludeIndex = null) {
    const limits = BuilderDraftState.Limits;
    return draft.cast
      .filter((member, index) => index !== excludeIndex && member.name.trim().length > limits.Zero)
      .map((member) => ({
        slug: member.slug.trim(),
        name: member.name.trim(),
        aliases: BuilderDraftState.parseAliases(member.aliasesText),
        tier: member.tier,
        present: Boolean(member.present),
        card: BuilderDraftState.buildCardPayload(member.card, member.speechExamples),
        lorebookEntries: BuilderDraftState.mapLorebookEntries(member.lorebookEntries),
        presetRelationships: BuilderDraftState.mapPresetRelationships(member.presetRelationships),
      }));
  }

  /**
   * @param {Record<string, string>} cardValues
   * @param {Array<string>} [speechExamples]
   * @returns {Record<string, unknown>}
   */
  static buildCardPayload(cardValues, speechExamples = []) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    const payload = {};
    for (const fieldDef of BuilderDraftState.CardFieldDefs) {
      const value = cardValues?.[fieldDef.name];
      payload[fieldDef.name] = typeof value === cfg.ValueType.String ? value : cfg.Empty;
    }
    payload.speechExamples = Array.isArray(speechExamples)
      ? speechExamples
        .filter((entry) => typeof entry === cfg.ValueType.String)
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > limits.Zero)
      : [];
    return payload;
  }

  /**
   * @param {object} rawNpc
   * @returns {Record<string, string>}
   */
  static normalizeNpcDraft(rawNpc) {
    const cfg = BuilderDraftState.#Settings;
    const normalized = {};
    for (const fieldDef of BuilderDraftState.NpcFieldDefs) {
      const value = rawNpc?.[fieldDef.key];
      normalized[fieldDef.key] = typeof value === cfg.ValueType.String ? value : cfg.Empty;
    }
    return normalized;
  }

  /**
   * @param {Record<string, unknown>} draft
   * @returns {Record<string, string>}
   */
  static computeSectionStatuses(draft) {
    const limits = BuilderDraftState.Limits;
    const sec = BuilderDraftState.Section;
    const status = BuilderDraftState.Status;
    const validation = BuilderDraftState.validateFullDraft(draft);
    const errorSections = new Set(validation.errors.map((err) => err.section));

    const worldConfig = draft.world.encounterConfig;
    const hasWorldContent =
      draft.world.glossary.length > limits.Zero ||
      draft.ruleToggles.length > limits.Zero ||
      worldConfig.species.length > limits.Zero ||
      worldConfig.genders.length > limits.Zero ||
      worldConfig.ageBrackets.length > limits.Zero ||
      worldConfig.stances.length > limits.Zero ||
      worldConfig.forcedRelation.trim().length > limits.Zero ||
      worldConfig.regionNotes.trim().length > limits.Zero;

    const hasOpeningContent =
      draft.opening.location.trim().length > limits.Zero ||
      draft.opening.automaticMessage.trim().length > limits.Zero ||
      draft.opening.playerTurns.some((turn) => turn.text.trim().length > limits.Zero) ||
      draft.opening.assistedTurns.some((turn) => turn.text.trim().length > limits.Zero) ||
      draft.opening.facts.length > limits.Zero ||
      draft.opening.openingEncounterNpcs.length > limits.Zero;

    return {
      [sec.Scenario]: errorSections.has(sec.Scenario) ? status.Attention : status.Ready,
      [sec.Player]: !draft.playerIncluded
        ? status.Optional
        : (errorSections.has(sec.Player) ? status.Attention : status.Ready),
      [sec.Cast]: errorSections.has(sec.Cast)
        ? status.Attention
        : (draft.cast.length > limits.Zero ? status.Ready : status.Optional),
      [sec.World]: errorSections.has(sec.World)
        ? status.Attention
        : (hasWorldContent ? status.Ready : status.Optional),
      [sec.Opening]: errorSections.has(sec.Opening)
        ? status.Attention
        : (hasOpeningContent ? status.Ready : status.Optional),
    };
  }

  /**
   * @param {Record<string, unknown>} draft
   * @returns {{valid: boolean, errors: Array<{section: string, fieldId: string, message: string, expandTableSection?: boolean, expandCadenceSection?: boolean, expandProseDialsSection?: boolean}>}}
   */
  static validateFullDraft(draft) {
    const cfg = BuilderDraftState.#Settings;
    const sets = BuilderDraftState.#Sets;
    const limits = BuilderDraftState.Limits;
    const sec = BuilderDraftState.Section;
    const ids = BuilderDraftState.FieldIds;
    const errors = [];

    if (!sets.CampaignType.has(draft.campaignType)) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.CampaignType,
        message: cfg.Errors.CampaignTypeInvalid,
      });
    }

    const trimmedTitle = draft.scenario.title.trim();
    if (trimmedTitle.length === limits.Zero) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.ScenarioTitle,
        message: cfg.Errors.TitleRequired,
      });
    } else if (
      Array.from(trimmedTitle).length > limits.MaxTitleLength ||
      cfg.Patterns.SingleLineForbidden.test(trimmedTitle)
    ) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.ScenarioTitle,
        message: cfg.Errors.TitleInvalid,
      });
    }

    const rawVisual = draft.scenario.visualStyle;
    const rawVisualPreset = typeof rawVisual?.stylePreset === cfg.ValueType.String
      ? rawVisual.stylePreset
      : VisualStylePresets.DefaultStylePreset;
    const rawVisualAspect = typeof rawVisual?.aspectRatio === cfg.ValueType.String
      ? rawVisual.aspectRatio
      : VisualStylePresets.DefaultAspectRatio;
    const rawVisualCustom = typeof rawVisual?.customStyle === cfg.ValueType.String
      ? rawVisual.customStyle
      : cfg.Empty;
    if (!VisualStylePresets.isValidStylePreset(rawVisualPreset)) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.VisualStylePreset,
        message: cfg.Errors.VisualStylePresetInvalid,
      });
    }
    if (!VisualStylePresets.isValidAspectRatio(rawVisualAspect)) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.VisualStyleAspect,
        message: cfg.Errors.VisualStyleAspectInvalid,
      });
    }
    if (cfg.Patterns.NulChar.test(rawVisualCustom)) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.VisualStyleCustom,
        message: cfg.Errors.VisualStyleCustomNul,
      });
    } else if (rawVisualCustom.trim().length > limits.MaxCustomStyleLength) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.VisualStyleCustom,
        message: cfg.Errors.VisualStyleCustomLength,
      });
    }

    if (cfg.Patterns.WorldDirectionForbidden.test(draft.scenario.worldDirection)) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.ScenarioWorldDirection,
        message: cfg.Errors.WorldDirectionChars,
      });
    } else if (Array.from(draft.scenario.worldDirection).length > limits.MaxWorldDirectionLength) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.ScenarioWorldDirection,
        message: cfg.Errors.WorldDirectionLength,
      });
    }

    if (cfg.Patterns.ProseSampleForbidden.test(draft.scenario.proseSample)) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.ScenarioProseSample,
        message: cfg.Errors.ProseSampleChars,
      });
    } else if (Array.from(draft.scenario.proseSample).length > limits.MaxProseSampleLength) {
      errors.push({
        section: sec.Scenario,
        fieldId: ids.ScenarioProseSample,
        message: cfg.Errors.ProseSampleLength,
      });
    }

    const proseDialsError = ProseDialOptions.validateProseDials(draft.scenario);
    if (proseDialsError !== null) {
      const dialFieldIds = {
        [ProseDialOptions.DialField.StyleAnchor]: ids.ScenarioStyleAnchor,
        [ProseDialOptions.DialField.ProseDensity]: ids.ScenarioProseDensity,
        [ProseDialOptions.DialField.VocabularyRegister]: ids.ScenarioVocabularyRegister,
        [ProseDialOptions.DialField.ShowTell]: ids.ScenarioShowTell,
        [ProseDialOptions.DialField.PovTightness]: ids.ScenarioPovTightness,
        [ProseDialOptions.DialField.GenreFlavor]: ids.ScenarioGenreFlavor,
        [ProseDialOptions.DialField.AvoidWords]: ids.ScenarioAvoidWords,
        [ProseDialOptions.DialField.SessionFocus]: ids.ScenarioSessionFocus,
      };
      errors.push({
        section: sec.Scenario,
        fieldId: dialFieldIds[proseDialsError.field] ?? ids.ScenarioProseDensity,
        message: proseDialsError.message,
        expandProseDialsSection: true,
      });
    }

    const seenHooks = new Set();
    let validHookCount = limits.Zero;
    for (let hookIdx = limits.Zero; hookIdx < draft.scenario.hooks.length; hookIdx += limits.One) {
      const hookCheck = GlossaryTab.validateMultilineText(draft.scenario.hooks[hookIdx], {
        required: false,
        maxLength: limits.MaxHookTextLength,
        requiredError: cfg.Empty,
        tooLongError: cfg.Errors.HookTextTooLong,
        forbiddenError: cfg.Errors.HookTextForbidden,
      });
      if (hookCheck.error !== null) {
        errors.push({
          section: sec.Scenario,
          fieldId: `${ids.HookInputPrefix}${hookIdx}`,
          message: hookCheck.error,
        });
      } else if (hookCheck.value.length > limits.Zero) {
        const foldedHook = hookCheck.value.toLowerCase();
        if (!seenHooks.has(foldedHook)) {
          seenHooks.add(foldedHook);
          validHookCount += limits.One;
        }
      }
    }
    if (validHookCount > limits.MaxHooksPerCampaign) {
      errors.push({
        section: sec.Scenario,
        fieldId: `${ids.HookInputPrefix}${limits.Zero}`,
        message: cfg.Errors.TooManyHooks,
      });
    }

    const isSoloCampaign = draft.campaignType === BuilderDraftState.CampaignType.Solo;
    const scribeCadenceKey = BuilderDraftState.CadenceKeys[limits.Zero];
    for (const cadenceKey of BuilderDraftState.CadenceKeys) {
      if (isSoloCampaign && cadenceKey === scribeCadenceKey) {
        continue;
      }
      const rawCadence = String(draft.cadence?.[cadenceKey] ?? cfg.Empty).trim();
      if (rawCadence.length > limits.Zero) {
        const parsedCadence = Number.parseInt(rawCadence, limits.DecimalRadix);
        if (!cfg.Patterns.Digits.test(rawCadence) || !Number.isSafeInteger(parsedCadence) || parsedCadence < limits.Zero) {
          errors.push({
            section: sec.Scenario,
            fieldId: `${ids.CadencePrefix}${cadenceKey}`,
            message: cfg.Errors.CadenceInvalid,
            expandCadenceSection: true,
          });
        }
      }
    }

    const takenSlugs = new Set();
    const takenNames = new Set();
    if (draft.playerIncluded) {
      BuilderDraftState.#validateCharacter(draft.player, {
        section: sec.Player,
        nameFieldId: ids.PlayerName,
        slugFieldId: ids.PlayerSlug,
        aliasesFieldId: ids.PlayerAliases,
        knowledgeDomainsFieldId: ids.PlayerKnowledgeDomains,
        loreFieldId: ids.PlayerName,
        summaryFieldId: ids.PlayerEditBtn,
        isPlayer: true,
        takenSlugs,
        takenNames,
        errors,
      });
    }

    for (let castIdx = limits.Zero; castIdx < draft.cast.length; castIdx += limits.One) {
      BuilderDraftState.#validateCharacter(draft.cast[castIdx], {
        section: sec.Cast,
        nameFieldId: `${ids.CastNamePrefix}${castIdx}`,
        slugFieldId: `${ids.CastSlugPrefix}${castIdx}`,
        aliasesFieldId: `${ids.CastAliasesPrefix}${castIdx}`,
        knowledgeDomainsFieldId: `${ids.CastKnowledgeDomainsPrefix}${castIdx}`,
        loreFieldId: `${ids.CastCardPrefix}${castIdx}`,
        summaryFieldId: `${ids.CastEditPrefix}${castIdx}`,
        isPlayer: false,
        takenSlugs,
        takenNames,
        errors,
      });
    }

    const encounterConfig = draft.world.encounterConfig;
    const minText = String(encounterConfig.groupSizeMin).trim();
    const minVal = Number.parseInt(minText, limits.DecimalRadix);
    const minValid = cfg.Patterns.Digits.test(minText) &&
      Number.isSafeInteger(minVal) &&
      minVal >= limits.MinGroupSize;
    if (!minValid) {
      errors.push({ section: sec.World, fieldId: ids.GroupMin, message: cfg.Errors.GroupMinInvalid });
    }

    const maxText = String(encounterConfig.groupSizeMax).trim();
    const maxVal = Number.parseInt(maxText, limits.DecimalRadix);
    const minBound = minValid ? minVal : limits.MinGroupSize;
    if (
      !cfg.Patterns.Digits.test(maxText) ||
      !Number.isSafeInteger(maxVal) ||
      maxVal < minBound
    ) {
      errors.push({ section: sec.World, fieldId: ids.GroupMax, message: cfg.Errors.GroupMaxInvalid });
    }

    const forcedRelation = encounterConfig.forcedRelation.trim();
    if (
      Array.from(forcedRelation).length > limits.MaxForcedRelationLength ||
      cfg.Patterns.ForbiddenText.test(forcedRelation)
    ) {
      errors.push({ section: sec.World, fieldId: ids.ForcedRelation, message: cfg.Errors.ForcedRelationInvalid });
    }

    const regionNotes = encounterConfig.regionNotes.trim();
    if (
      Array.from(regionNotes).length > limits.MaxRegionNotesLength ||
      cfg.Patterns.ForbiddenText.test(regionNotes)
    ) {
      errors.push({ section: sec.World, fieldId: ids.RegionNotes, message: cfg.Errors.RegionNotesInvalid });
    }

    for (const groupDef of BuilderDraftState.WeightedGroups) {
      const rows = Array.isArray(encounterConfig[groupDef.key]) ? encounterConfig[groupDef.key] : [];
      if (rows.length > limits.MaxWeightedEntries) {
        errors.push({
          section: sec.World,
          fieldId: `${ids.WeightedLabelPrefix}${groupDef.key}${cfg.Hyphen}${limits.Zero}`,
          message: cfg.Errors.TooManyWeightedRows,
        });
      }
      const seenLabels = new Set();
      for (let rowIdx = limits.Zero; rowIdx < rows.length; rowIdx += limits.One) {
        const row = rows[rowIdx];
        const cleanLabel = String(row.label ?? cfg.Empty).trim();
        const labelId = `${ids.WeightedLabelPrefix}${groupDef.key}${cfg.Hyphen}${rowIdx}`;
        const weightId = `${ids.WeightedWeightPrefix}${groupDef.key}${cfg.Hyphen}${rowIdx}`;
        if (cleanLabel.length === limits.Zero) {
          errors.push({ section: sec.World, fieldId: labelId, message: cfg.Errors.RowLabelRequired });
        } else if (
          Array.from(cleanLabel).length > limits.MaxWeightedLabelLength ||
          cfg.Patterns.ForbiddenText.test(cleanLabel)
        ) {
          errors.push({ section: sec.World, fieldId: labelId, message: cfg.Errors.RowLabelInvalid });
        } else {
          const folded = cleanLabel.toLowerCase();
          if (seenLabels.has(folded)) {
            errors.push({ section: sec.World, fieldId: labelId, message: `${cfg.Errors.RowDuplicateLabel}${cleanLabel}` });
          } else {
            seenLabels.add(folded);
          }
        }
        const weightText = String(row.weight ?? cfg.Empty).trim();
        const weightNum = Number.parseInt(weightText, limits.DecimalRadix);
        if (
          !cfg.Patterns.Digits.test(weightText) ||
          !Number.isSafeInteger(weightNum) ||
          weightNum < limits.MinWeight ||
          weightNum > limits.MaxWeight
        ) {
          errors.push({ section: sec.World, fieldId: weightId, message: cfg.Errors.RowWeightInvalid });
        }
      }
    }

    for (const busyDef of BuilderDraftState.BusyLevels) {
      for (const cellDef of BuilderDraftState.TableCells) {
        const rawCell = encounterConfig.encounterTable?.[busyDef.key]?.[cellDef.settingKey]?.[cellDef.daylightKey];
        const cellText = typeof rawCell === cfg.ValueType.Number ? String(rawCell) : String(rawCell ?? cfg.Empty).trim();
        const parsedCell = Number.parseInt(cellText, limits.DecimalRadix);
        if (
          !cfg.Patterns.Digits.test(cellText) ||
          !Number.isSafeInteger(parsedCell) ||
          parsedCell < limits.MinTableOdds ||
          parsedCell > limits.MaxTableOdds
        ) {
          errors.push({
            section: sec.World,
            fieldId: `${ids.TableCellPrefix}${busyDef.key}${cfg.Hyphen}${cellDef.settingKey}${cfg.Hyphen}${cellDef.daylightKey}`,
            message: cfg.Errors.EncounterTableInvalid,
            expandTableSection: true,
          });
        }
      }
    }

    const seenTerms = new Set();
    for (let glossIdx = limits.Zero; glossIdx < draft.world.glossary.length; glossIdx += limits.One) {
      const entry = draft.world.glossary[glossIdx];
      const cleanTerm = String(entry.term ?? cfg.Empty).trim();
      const termFieldId = `${ids.GlossaryTermPrefix}${glossIdx}`;
      if (cleanTerm.length === limits.Zero) {
        errors.push({ section: sec.World, fieldId: termFieldId, message: cfg.Errors.GlossaryTermRequired });
      } else if (
        Array.from(cleanTerm).length > limits.MaxGlossaryTermLength ||
        cfg.Patterns.ForbiddenText.test(cleanTerm)
      ) {
        errors.push({ section: sec.World, fieldId: termFieldId, message: cfg.Errors.GlossaryTermInvalid });
      } else {
        const foldedTerm = cleanTerm.toLowerCase();
        if (seenTerms.has(foldedTerm)) {
          errors.push({ section: sec.World, fieldId: termFieldId, message: cfg.Errors.GlossaryTermDuplicate });
        } else {
          seenTerms.add(foldedTerm);
        }
      }

      const rawAliases = BuilderDraftState.parseAliases(entry.aliases);
      if (rawAliases.length > limits.MaxGlossaryAliases) {
        errors.push({
          section: sec.World,
          fieldId: `${ids.GlossaryAliasesPrefix}${glossIdx}`,
          message: cfg.Errors.GlossaryTooManyAliases,
        });
      } else {
        for (const aliasItem of rawAliases) {
          if (
            Array.from(aliasItem).length > limits.MaxGlossaryTermLength ||
            cfg.Patterns.ForbiddenText.test(aliasItem)
          ) {
            errors.push({
              section: sec.World,
              fieldId: `${ids.GlossaryAliasesPrefix}${glossIdx}`,
              message: cfg.Errors.GlossaryAliasInvalid,
            });
            break;
          }
        }
      }

      const defCheck = GlossaryTab.validateMultilineText(entry.definition, {
        required: false,
        maxLength: limits.MaxGlossaryDefinitionLength,
        requiredError: cfg.Empty,
        tooLongError: cfg.Errors.GlossaryDefInvalid,
        forbiddenError: cfg.Errors.GlossaryDefInvalid,
      });
      if (defCheck.error !== null) {
        errors.push({
          section: sec.World,
          fieldId: `${ids.GlossaryDefinitionPrefix}${glossIdx}`,
          message: defCheck.error,
        });
      }

      const deepCheck = GlossaryTab.validateMultilineText(entry.deepNotes, {
        required: false,
        maxLength: GlossaryTab.Limits.MaxDeepNotesLength,
        requiredError: cfg.Empty,
        tooLongError: cfg.Errors.GlossaryDeepInvalid,
        forbiddenError: cfg.Errors.GlossaryDeepInvalid,
      });
      if (deepCheck.error !== null) {
        errors.push({
          section: sec.World,
          fieldId: `${ids.GlossaryDefinitionPrefix}${glossIdx}`,
          message: deepCheck.error,
        });
      }

      const secretCheck = GlossaryTab.validateMultilineText(entry.secretNotes, {
        required: false,
        maxLength: limits.MaxGlossarySecretNotesLength,
        requiredError: cfg.Empty,
        tooLongError: cfg.Errors.GlossarySecretInvalid,
        forbiddenError: cfg.Errors.GlossarySecretInvalid,
      });
      if (secretCheck.error !== null) {
        errors.push({
          section: sec.World,
          fieldId: `${ids.GlossarySecretPrefix}${glossIdx}`,
          message: secretCheck.error,
        });
      }

      if (
        defCheck.error === null &&
        deepCheck.error === null &&
        secretCheck.error === null &&
        defCheck.value.length === limits.Zero &&
        deepCheck.value.length === limits.Zero &&
        secretCheck.value.length === limits.Zero
      ) {
        errors.push({
          section: sec.World,
          fieldId: `${ids.GlossaryDefinitionPrefix}${glossIdx}`,
          message: cfg.Errors.GlossaryDefRequired,
        });
      }

      const domainsCheck = GlossaryTab.parseKnowledgeDomains(entry.knowledgeDomains ?? entry.knowledgeDomainsText);
      if (domainsCheck.error !== null) {
        errors.push({
          section: sec.World,
          fieldId: `${ids.GlossaryDefinitionPrefix}${glossIdx}`,
          message: domainsCheck.error,
        });
      }

      const knownByCheck = GlossaryTab.validateKnownBy(entry.knownBy);
      if (knownByCheck.error !== null) {
        errors.push({
          section: sec.World,
          fieldId: `${ids.GlossaryDefinitionPrefix}${glossIdx}`,
          message: knownByCheck.error,
        });
      }
    }

    const opening = draft.opening;
    const dayText = String(opening.day ?? cfg.Empty).trim();
    const dayNum = Number.parseInt(dayText, limits.DecimalRadix);
    if (!cfg.Patterns.Digits.test(dayText) || !Number.isSafeInteger(dayNum) || dayNum < limits.One) {
      errors.push({ section: sec.Opening, fieldId: ids.OpeningDay, message: cfg.Errors.DayInvalid });
    }

    const facts = Array.isArray(opening.facts) ? opening.facts : [];
    if (facts.length > limits.MaxSceneFacts) {
      errors.push({
        section: sec.Opening,
        fieldId: `${ids.OpeningFactKeyPrefix}${limits.Zero}`,
        message: cfg.Errors.TooManyFacts,
      });
    }
    const seenFactKeys = new Set();
    for (let factIdx = limits.Zero; factIdx < facts.length; factIdx += limits.One) {
      const factItem = facts[factIdx];
      const cleanKey = String(factItem.key ?? cfg.Empty).trim();
      const cleanText = String(factItem.text ?? cfg.Empty).trim();
      if (cleanKey.length === limits.Zero && cleanText.length === limits.Zero) {
        continue;
      }
      if (cleanKey.length === limits.Zero) {
        errors.push({
          section: sec.Opening,
          fieldId: `${ids.OpeningFactKeyPrefix}${factIdx}`,
          message: cfg.Errors.FactKeyRequired,
        });
      } else if (
        Array.from(cleanKey).length > limits.MaxSceneFactKeyLength ||
        cfg.Patterns.SceneFactKeyForbidden.test(cleanKey)
      ) {
        errors.push({
          section: sec.Opening,
          fieldId: `${ids.OpeningFactKeyPrefix}${factIdx}`,
          message: cfg.Errors.FactKeyInvalid,
        });
      } else {
        const foldedKey = cleanKey.toLowerCase();
        if (seenFactKeys.has(foldedKey)) {
          errors.push({
            section: sec.Opening,
            fieldId: `${ids.OpeningFactKeyPrefix}${factIdx}`,
            message: cfg.Errors.FactKeyDuplicate,
          });
        } else {
          seenFactKeys.add(foldedKey);
        }
      }
      if (cleanText.length === limits.Zero) {
        errors.push({
          section: sec.Opening,
          fieldId: `${ids.OpeningFactTextPrefix}${factIdx}`,
          message: cfg.Errors.FactTextRequired,
        });
      } else if (
        Array.from(cleanText).length > limits.MaxSceneFactTextLength ||
        cfg.Patterns.ForbiddenText.test(cleanText)
      ) {
        errors.push({
          section: sec.Opening,
          fieldId: `${ids.OpeningFactTextPrefix}${factIdx}`,
          message: cfg.Errors.FactTextInvalid,
        });
      }
    }

    if (opening.mode !== BuilderDraftState.OpeningMode.Automatic) {
      const rawTurns = opening.mode === BuilderDraftState.OpeningMode.Player
        ? opening.playerTurns
        : opening.assistedTurns;
      const nonEmptyTurns = rawTurns.filter((turnItem) => turnItem.text.trim().length > limits.Zero);
      if (nonEmptyTurns.length > limits.MaxOpeningTurns) {
        errors.push({
          section: sec.Opening,
          fieldId: `${ids.TurnTextPrefix}${limits.Zero}`,
          message: cfg.Errors.TooManyOpeningTurns,
        });
      }
      for (let turnIdx = limits.Zero; turnIdx < rawTurns.length; turnIdx += limits.One) {
        const turnItem = rawTurns[turnIdx];
        if (turnItem.text.trim().length === limits.Zero) {
          continue;
        }
        const hasBeatBody = turnItem.text
          .split(cfg.Patterns.LineBreak)
          .some((rawLine) => {
            const markerMatch = cfg.Patterns.SpeakerMarkerLine.exec(rawLine);
            const bodyPart = markerMatch !== null ? markerMatch[limits.Two] : rawLine;
            return bodyPart.trim().length > limits.Zero;
          });
        if (!hasBeatBody) {
          errors.push({
            section: sec.Opening,
            fieldId: `${ids.TurnTextPrefix}${turnIdx}`,
            message: cfg.Errors.OpeningTurnEmptyBeat,
          });
        }
      }
    }

    if (draft.campaignType === BuilderDraftState.CampaignType.Solo) {
      const npcs = Array.isArray(opening.openingEncounterNpcs) ? opening.openingEncounterNpcs : [];
      if (npcs.length > limits.MaxOpeningNpcs) {
        errors.push({
          section: sec.Opening,
          fieldId: `${ids.OpeningNpcFieldPrefix}${limits.Zero}${cfg.Hyphen}${cfg.NpcNameKey}`,
          message: cfg.Errors.TooManyOpeningNpcs,
        });
      }
      for (let npcIdx = limits.Zero; npcIdx < npcs.length; npcIdx += limits.One) {
        const trimmedNpc = BuilderDraftState.normalizeNpcDraft(npcs[npcIdx]);
        let hasForbidden = false;
        for (const fieldDef of BuilderDraftState.NpcFieldDefs) {
          trimmedNpc[fieldDef.key] = trimmedNpc[fieldDef.key].trim();
          if (cfg.Patterns.ForbiddenText.test(trimmedNpc[fieldDef.key])) {
            hasForbidden = true;
          }
        }
        const npcFieldId = `${ids.OpeningNpcFieldPrefix}${npcIdx}${cfg.Hyphen}${cfg.NpcNameKey}`;
        if (hasForbidden) {
          errors.push({ section: sec.Opening, fieldId: npcFieldId, message: cfg.Errors.NpcForbiddenChars });
        } else if (
          trimmedNpc.name.length === limits.Zero &&
          trimmedNpc.species.length === limits.Zero &&
          trimmedNpc.appearance.length === limits.Zero
        ) {
          errors.push({ section: sec.Opening, fieldId: npcFieldId, message: cfg.Errors.NpcIdentityRequired });
        }
      }
    }

    return {
      valid: errors.length === limits.Zero,
      errors,
    };
  }

  /**
   * @param {Record<string, unknown>} draft
   * @param {{draftId?: string | null, settings?: object | null}} [options]
   * @returns {Record<string, unknown>}
   */
  static toWizardPayload(draft, { draftId = null, settings = null } = {}) {
    const cfg = BuilderDraftState.#Settings;
    const sets = BuilderDraftState.#Sets;
    const limits = BuilderDraftState.Limits;
    const isSolo = draft.campaignType === BuilderDraftState.CampaignType.Solo;

    const encounterConfig = draft.world.encounterConfig;
    const parsedTable = {};
    for (const busyDef of BuilderDraftState.BusyLevels) {
      parsedTable[busyDef.key] = {
        [BuilderDraftState.SceneSetting.Indoors]: {},
        [BuilderDraftState.SceneSetting.Outdoors]: {},
      };
      for (const cellDef of BuilderDraftState.TableCells) {
        const rawCell = encounterConfig.encounterTable?.[busyDef.key]?.[cellDef.settingKey]?.[cellDef.daylightKey];
        const fallback = BuilderDraftState.DefaultEncounterTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey];
        const parsed = Number.parseInt(String(rawCell ?? fallback).trim(), limits.DecimalRadix);
        parsedTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey] = Number.isInteger(parsed) ? parsed : fallback;
      }
    }
    const encounterPayload = {
      forcedRelation: encounterConfig.forcedRelation.trim(),
      groupSizeMin: Number.parseInt(String(encounterConfig.groupSizeMin).trim(), limits.DecimalRadix) || limits.DefaultGroupSizeMin,
      groupSizeMax: Number.parseInt(String(encounterConfig.groupSizeMax).trim(), limits.DecimalRadix) || limits.DefaultGroupSizeMax,
      regionNotes: encounterConfig.regionNotes.trim(),
      encounterTable: parsedTable,
    };
    for (const groupDef of BuilderDraftState.WeightedGroups) {
      const rows = Array.isArray(encounterConfig[groupDef.key]) ? encounterConfig[groupDef.key] : [];
      encounterPayload[groupDef.key] = rows.map((row) => ({
        label: String(row.label).trim(),
        weight: Number.parseInt(String(row.weight).trim(), limits.DecimalRadix) || limits.DefaultWeight,
      }));
    }

    const opening = draft.opening;
    const dayNum = Number.parseInt(String(opening.day).trim(), limits.DecimalRadix) || limits.DefaultDay;
    const sceneStatePayload = {
      location: opening.location.trim(),
      day: dayNum,
      timeLabel: TimeOfDayOptions.labelOrDefault(opening.timeLabel),
      sceneType: sets.SceneType.has(opening.sceneType)
        ? opening.sceneType
        : BuilderDraftState.SceneType.Public,
    };
    if (sets.SceneSetting.has(opening.setting)) {
      sceneStatePayload.setting = opening.setting;
    }
    if (sets.BusyLevel.has(opening.busyLevel)) {
      sceneStatePayload.busyLevel = opening.busyLevel;
    }
    const cleanFacts = (Array.isArray(opening.facts) ? opening.facts : [])
      .map((factItem) => ({
        key: String(factItem.key ?? cfg.Empty).trim(),
        text: String(factItem.text ?? cfg.Empty).trim(),
      }))
      .filter((factItem) => factItem.key.length > limits.Zero);
    if (cleanFacts.length > limits.Zero) {
      sceneStatePayload.facts = cleanFacts;
    }

    const glossaryPayload = draft.world.glossary.map((entry) => {
      const cleanTerm = String(entry.term ?? cfg.Empty).trim();
      const foldedTerm = cleanTerm.toLowerCase();
      const seenAliases = new Set();
      const aliases = [];
      for (const aliasItem of BuilderDraftState.parseAliases(entry.aliases)) {
        const foldedAlias = aliasItem.toLowerCase();
        if (foldedAlias !== foldedTerm && !seenAliases.has(foldedAlias)) {
          seenAliases.add(foldedAlias);
          aliases.push(aliasItem);
        }
      }
      return {
        term: cleanTerm,
        category: GlossaryTab.normalizeCategory(entry.category),
        aliases,
        definition: String(entry.definition ?? cfg.Empty).trim(),
        deepNotes: String(entry.deepNotes ?? cfg.Empty).trim(),
        knowledgeDomains: GlossaryTab.parseKnowledgeDomains(entry.knowledgeDomains ?? entry.knowledgeDomainsText).domains,
        knownBy: Array.isArray(entry.knownBy)
          ? [...new Set(
              entry.knownBy
                .filter((knowerId) => typeof knowerId === cfg.ValueType.String)
                .map((knowerId) => knowerId.trim())
                .filter((knowerId) => knowerId.length > limits.Zero),
            )]
          : [],
        secretNotes: String(entry.secretNotes ?? cfg.Empty).trim(),
        alwaysActive: Boolean(entry.alwaysActive),
      };
    });

    const seenHooks = new Set();
    const hooksPayload = [];
    for (const rawHook of draft.scenario.hooks) {
      const cleanHook = String(rawHook).trim();
      if (cleanHook.length === limits.Zero) {
        continue;
      }
      const foldedHook = cleanHook.toLowerCase();
      if (!seenHooks.has(foldedHook)) {
        seenHooks.add(foldedHook);
        hooksPayload.push(cleanHook);
      }
    }

    const normalizedVisualStyle = VisualStylePresets.normalizeVisualStyle(draft.scenario.visualStyle);
    const normalizedDials = ProseDialOptions.normalizeDialValues(draft.scenario);

    const payload = {
      campaignType: draft.campaignType,
      title: draft.scenario.title.trim(),
      premise: draft.scenario.premise,
      secretPremise: draft.scenario.secretPremise,
      styleNotes: draft.scenario.styleNotes,
      worldDirection: draft.scenario.worldDirection,
      visualStyle: {
        stylePreset: normalizedVisualStyle.stylePreset,
        customStyle: normalizedVisualStyle.customStyle,
        aspectRatio: normalizedVisualStyle.aspectRatio,
      },
      replyLength: draft.scenario.replyLength,
      prosePov: draft.scenario.prosePov,
      proseTense: draft.scenario.proseTense,
      proseSample: draft.scenario.proseSample,
      styleAnchor: normalizedDials.styleAnchor,
      proseDensity: normalizedDials.proseDensity,
      vocabularyRegister: normalizedDials.vocabularyRegister,
      showTell: normalizedDials.showTell,
      povTightness: normalizedDials.povTightness,
      genreFlavor: normalizedDials.genreFlavor,
      avoidWords: normalizedDials.avoidWords,
      sessionFocus: normalizedDials.sessionFocus,
      contentCeiling: draft.scenario.contentCeiling,
      ambienceCadence: sets.AmbienceCadence.has(draft.scenario.ambienceCadence)
        ? draft.scenario.ambienceCadence
        : BuilderDraftState.AmbienceCadence.Occasional,
      refusalPolicy: draft.scenario.refusalPolicy,
      directorInitiative: draft.scenario.directorInitiative,
      encounterConfig: encounterPayload,
      sceneState: sceneStatePayload,
      cast: draft.cast.map((member) => BuilderDraftState.#buildWizardCharacter(member, { isPlayer: false })),
      glossary: glossaryPayload,
      hooks: hooksPayload,
    };

    const publicOdds = BuilderDraftState.#parseOptionalNonNegInt(
      draft.cadence?.encounterPublicOdds,
      settings?.publicOdds,
    );
    if (publicOdds !== null) {
      payload.encounterPublicOdds = publicOdds;
    }

    const privateOdds = BuilderDraftState.#parseOptionalNonNegInt(
      draft.cadence?.encounterPrivateOdds,
      settings?.privateOdds,
    );
    if (privateOdds !== null) {
      payload.encounterPrivateOdds = privateOdds;
    }

    if (isSolo) {
      payload.scribeInterval = limits.SoloScribeInterval;
    } else {
      const scribeInterval = BuilderDraftState.#parseOptionalNonNegInt(
        draft.cadence?.scribeInterval,
        settings?.scribeInterval,
      );
      if (scribeInterval !== null) {
        payload.scribeInterval = scribeInterval;
      }
    }

    const timeRollOdds = BuilderDraftState.#parseOptionalNonNegInt(draft.cadence?.timeRollOdds, null);
    if (timeRollOdds !== null) {
      payload.timeRollOdds = timeRollOdds;
    }

    const modelOverrides = {};
    let hasModelOverrides = false;
    if (draft.models !== null && typeof draft.models === cfg.ValueType.Object) {
      for (const [slotKey, slotVal] of Object.entries(draft.models)) {
        if (sets.ModelSlot.has(slotKey) && typeof slotVal === cfg.ValueType.String && slotVal.trim().length > limits.Zero) {
          modelOverrides[slotKey] = slotVal.trim();
          hasModelOverrides = true;
        }
      }
    }
    if (hasModelOverrides) {
      payload.models = modelOverrides;
    }

    if (draft.playerIncluded && draft.player.name.trim().length > limits.Zero) {
      payload.player = BuilderDraftState.#buildWizardCharacter(draft.player, { isPlayer: true });
    }

    if (draft.opening.mode === BuilderDraftState.OpeningMode.Automatic) {
      const trimmedOpening = draft.opening.automaticMessage.trim();
      if (trimmedOpening.length > limits.Zero) {
        payload.openingMessage = trimmedOpening;
      }
    } else {
      const sourceTurns = draft.opening.mode === BuilderDraftState.OpeningMode.Player
        ? draft.opening.playerTurns
        : draft.opening.assistedTurns;
      const filteredTurns = sourceTurns
        .filter((turnItem) => turnItem.text.trim().length > limits.Zero)
        .map((turnItem) => ({
          role: turnItem.role === BuilderDraftState.TurnRole.User
            ? BuilderDraftState.TurnRole.User
            : BuilderDraftState.TurnRole.Assistant,
          text: turnItem.text,
        }));
      if (filteredTurns.length > limits.Zero) {
        payload.openingTurns = filteredTurns;
      }
    }

    if (isSolo && Array.isArray(draft.opening.openingEncounterNpcs) && draft.opening.openingEncounterNpcs.length > limits.Zero) {
      payload.openingEncounterNpcs = draft.opening.openingEncounterNpcs.map((npcItem) => {
        const trimmedNpc = BuilderDraftState.normalizeNpcDraft(npcItem);
        for (const fieldDef of BuilderDraftState.NpcFieldDefs) {
          trimmedNpc[fieldDef.key] = trimmedNpc[fieldDef.key].trim();
        }
        return trimmedNpc;
      });
    }

    if (Array.isArray(draft.ruleToggles) && draft.ruleToggles.length > limits.Zero) {
      payload.ruleToggles = draft.ruleToggles.map((toggle) => ({
        ruleId: toggle.ruleId,
        enabled: Boolean(toggle.enabled),
      }));
    }

    if (draft.worldDefault !== cfg.Empty) {
      payload.worldDefault = draft.worldDefault;
      payload.worldDefaultExplicit = Boolean(draft.worldDefaultExplicit);
      if (Object.keys(draft.worldDefaultVariants).length > limits.Zero) {
        payload.worldDefaultVariants = { ...draft.worldDefaultVariants };
      }
    }

    if (typeof draftId === cfg.ValueType.String && draftId.trim().length > limits.Zero) {
      payload.draftId = draftId.trim();
    }

    return payload;
  }

  /**
   * @param {Record<string, unknown>} rawCharacter
   * @param {{isPlayer: boolean}} options
   * @returns {Record<string, unknown>}
   */
  static #normalizeCharacter(rawCharacter, { isPlayer }) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    const base = BuilderDraftState.createEmptyCharacter({
      isPlayer,
      tier: rawCharacter.tier,
    });
    base.name = typeof rawCharacter.name === cfg.ValueType.String ? rawCharacter.name : cfg.Empty;
    base.slug = typeof rawCharacter.slug === cfg.ValueType.String ? rawCharacter.slug : cfg.Empty;
    if (typeof rawCharacter.aliasesText === cfg.ValueType.String) {
      base.aliasesText = rawCharacter.aliasesText;
    } else if (Array.isArray(rawCharacter.aliases)) {
      base.aliasesText = rawCharacter.aliases
        .filter((aliasVal) => typeof aliasVal === cfg.ValueType.String)
        .join(cfg.CommaSpace);
    }
    if (typeof rawCharacter.knowledgeDomainsText === cfg.ValueType.String) {
      base.knowledgeDomainsText = rawCharacter.knowledgeDomainsText;
    } else if (Array.isArray(rawCharacter.knowledgeDomains)) {
      base.knowledgeDomainsText = rawCharacter.knowledgeDomains
        .filter((domainVal) => typeof domainVal === cfg.ValueType.String)
        .join(cfg.CommaSpace);
    }
    if (BuilderDraftState.ValidAvatarTokens.has(rawCharacter.avatarToken)) {
      base.avatarToken = rawCharacter.avatarToken;
    }
    if (typeof rawCharacter.avatarInitials === cfg.ValueType.String) {
      base.avatarInitials = rawCharacter.avatarInitials.slice(limits.Zero, limits.MaxInitialsLength);
    }
    if (typeof rawCharacter.sourceTemplateId === cfg.ValueType.String && rawCharacter.sourceTemplateId.trim().length > limits.Zero) {
      base.sourceTemplateId = rawCharacter.sourceTemplateId.trim();
    }
    base.hasAvatar = rawCharacter.hasAvatar === true && base.sourceTemplateId !== null;
    base.avatarUpdatedAt = typeof rawCharacter.avatarUpdatedAt === cfg.ValueType.String
      ? rawCharacter.avatarUpdatedAt
      : null;

    const rawCard = rawCharacter.card !== null && typeof rawCharacter.card === cfg.ValueType.Object
      ? rawCharacter.card
      : {};
    for (const fieldDef of BuilderDraftState.CardFieldDefs) {
      base.card[fieldDef.name] = typeof rawCard[fieldDef.name] === cfg.ValueType.String
        ? rawCard[fieldDef.name]
        : cfg.Empty;
    }
    const rawExamples = Array.isArray(rawCharacter.speechExamples)
      ? rawCharacter.speechExamples
      : (Array.isArray(rawCard.speechExamples) ? rawCard.speechExamples : []);
    base.speechExamples = rawExamples.filter((example) => typeof example === cfg.ValueType.String);

    if (!isPlayer) {
      base.present = rawCharacter.present !== false;
      const convertedPresets = [];
      const keptLorebook = [];
      if (Array.isArray(rawCharacter.lorebookEntries)) {
        for (const entry of rawCharacter.lorebookEntries) {
          if (entry === null || typeof entry !== cfg.ValueType.Object || Array.isArray(entry)) {
            continue;
          }
          const entryKind = typeof entry.kind === cfg.ValueType.String
            ? entry.kind
            : BuilderDraftState.LorebookKind.Status;
          if (entryKind === cfg.LegacyRelationshipKind) {
            const rawAbout = typeof entry.about === cfg.ValueType.String ? entry.about.trim() : cfg.Empty;
            const rawBond = typeof entry.text === cfg.ValueType.String ? entry.text.trim() : cfg.Empty;
            if (rawAbout.length > limits.Zero && rawBond.length > limits.Zero) {
              convertedPresets.push({
                toLabel: rawAbout,
                bond: rawBond,
                temperature: cfg.Empty,
                visibility: BuilderDraftState.RelationshipVisibility.Hidden,
                pinned: true,
                facets: [],
                milestones: [],
              });
            }
            continue;
          }
          keptLorebook.push({
            kind: entryKind,
            about: typeof entry.about === cfg.ValueType.String ? entry.about : null,
            text: typeof entry.text === cfg.ValueType.String ? entry.text : cfg.Empty,
          });
        }
      }
      base.lorebookEntries = keptLorebook;
      const existingPresets = BuilderDraftState.normalizePresetRelationships(rawCharacter.presetRelationships);
      base.presetRelationships = BuilderDraftState.mergePresetRelationships(existingPresets, convertedPresets);
    }
    return base;
  }

  /**
   * @param {unknown} rawTurns
   * @returns {Array<{role: string, text: string}>}
   */
  static #normalizeTurns(rawTurns) {
    const cfg = BuilderDraftState.#Settings;
    if (!Array.isArray(rawTurns)) {
      return [];
    }
    return rawTurns
      .filter((turnItem) => turnItem !== null && typeof turnItem === cfg.ValueType.Object && !Array.isArray(turnItem))
      .map((turnItem) => ({
        role: turnItem.role === BuilderDraftState.TurnRole.User
          ? BuilderDraftState.TurnRole.User
          : BuilderDraftState.TurnRole.Assistant,
        text: typeof turnItem.text === cfg.ValueType.String ? turnItem.text : cfg.Empty,
      }));
  }

  /**
   * @param {Array<{kind: string, about: string | null, text: string}>} entries
   * @returns {Array<{kind: string, about: string | null, text: string}>}
   */
  static mapLorebookEntries(entries) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    if (!Array.isArray(entries)) {
      return [];
    }
    return entries.map((entry) => {
      let mappedAbout = null;
      if (entry.kind === BuilderDraftState.LorebookKind.Knowledge) {
        const trimmedAbout = typeof entry.about === cfg.ValueType.String ? entry.about.trim() : cfg.Empty;
        mappedAbout = trimmedAbout.length > limits.Zero ? trimmedAbout : null;
      }
      return {
        kind: entry.kind,
        about: mappedAbout,
        text: entry.text,
      };
    });
  }

  /**
   * @param {unknown} rawList
   * @returns {Array<Record<string, unknown>>}
   */
  static normalizePresetRelationships(rawList) {
    return BuilderDraftState.#mapPresetList(rawList, false);
  }

  /**
   * @param {unknown} presets
   * @returns {Array<Record<string, unknown>>}
   */
  static mapPresetRelationships(presets) {
    return BuilderDraftState.#mapPresetList(presets, true);
  }

  /**
   * @param {Record<string, unknown>} member
   * @param {Record<string, unknown>} [preset]
   * @returns {Record<string, unknown>}
   * @throws {TypeError}
   */
  static addPresetRelationship(member, preset = {}) {
    const list = BuilderDraftState.#assertPresetMember(member);
    BuilderDraftState.#assertPresetPatch(preset);
    const normalized = BuilderDraftState.#normalizeSinglePresetRelationship(preset);
    list.push(normalized);
    return normalized;
  }

  /**
   * @param {Record<string, unknown>} member
   * @param {number} index
   * @param {Record<string, unknown>} patch
   * @returns {Record<string, unknown>}
   * @throws {TypeError | RangeError}
   */
  static updatePresetRelationship(member, index, patch) {
    const list = BuilderDraftState.#assertPresetMember(member);
    BuilderDraftState.#assertPresetIndex(list, index);
    BuilderDraftState.#assertPresetPatch(patch);
    const updated = BuilderDraftState.#normalizeSinglePresetRelationship({
      ...list[index],
      ...patch,
    });
    list[index] = updated;
    return updated;
  }

  /**
   * @param {Record<string, unknown>} member
   * @param {number} index
   * @returns {Record<string, unknown>}
   * @throws {TypeError | RangeError}
   */
  static removePresetRelationship(member, index) {
    const limits = BuilderDraftState.Limits;
    const list = BuilderDraftState.#assertPresetMember(member);
    BuilderDraftState.#assertPresetIndex(list, index);
    const [removed] = list.splice(index, limits.One);
    return removed;
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isRecord(value) {
    if (value === null || typeof value !== BuilderDraftState.#Settings.ValueType.Object || Array.isArray(value)) {
      return false;
    }
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
  }

  /**
   * @param {unknown} value
   * @param {Set<string>} allowedSet
   * @param {string} invalidMessage
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainAllowedObject(value, allowedSet, invalidMessage) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    if (!BuilderDraftState.#isRecord(value)) {
      throw new TypeError(invalidMessage);
    }
    if (Object.getOwnPropertySymbols(value).length > limits.Zero) {
      throw new TypeError(cfg.Errors.PresetSymbolsInvalid);
    }
    for (const key of Object.keys(value)) {
      if (!allowedSet.has(key)) {
        throw new TypeError(`${cfg.Errors.PresetUnknownKeyPrefix}${key}`);
      }
    }
    if (value.pinned !== undefined && typeof value.pinned !== cfg.ValueType.Boolean) {
      throw new TypeError(cfg.Errors.PresetPinnedInvalid);
    }
  }

  /**
   * @param {unknown} rawPreset
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPresetPatch(rawPreset) {
    const cfg = BuilderDraftState.#Settings;
    const sets = BuilderDraftState.#Sets;
    BuilderDraftState.#assertPlainAllowedObject(rawPreset, sets.AllowedPresetKeys, cfg.Errors.PresetInvalid);
    if (rawPreset.facets !== undefined) {
      if (!Array.isArray(rawPreset.facets)) {
        throw new TypeError(cfg.Errors.PresetFacetsInvalid);
      }
      for (const facet of rawPreset.facets) {
        BuilderDraftState.#assertPlainAllowedObject(facet, sets.AllowedPresetFacetKeys, cfg.Errors.PresetFacetInvalid);
      }
    }
    if (rawPreset.milestones !== undefined) {
      if (!Array.isArray(rawPreset.milestones)) {
        throw new TypeError(cfg.Errors.PresetMilestonesInvalid);
      }
      for (const milestone of rawPreset.milestones) {
        BuilderDraftState.#assertPlainAllowedObject(
          milestone,
          sets.AllowedPresetMilestoneKeys,
          cfg.Errors.PresetMilestoneInvalid,
        );
      }
    }
  }

  /**
   * @param {unknown} member
   * @returns {Array<Record<string, unknown>>}
   * @throws {TypeError}
   */
  static #assertPresetMember(member) {
    if (!BuilderDraftState.#isRecord(member)) {
      throw new TypeError(BuilderDraftState.#Settings.Errors.PresetMemberInvalid);
    }
    if (!Array.isArray(member.presetRelationships)) {
      member.presetRelationships = [];
    }
    return member.presetRelationships;
  }

  /**
   * @param {Array<Record<string, unknown>>} list
   * @param {unknown} index
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #assertPresetIndex(list, index) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    if (typeof index !== cfg.ValueType.Number || !Number.isInteger(index)) {
      throw new TypeError(cfg.Errors.PresetIndexType);
    }
    if (index < limits.Zero || index >= list.length) {
      throw new RangeError(cfg.Errors.PresetIndexRange);
    }
  }

  /**
   * @param {unknown} rawList
   * @param {boolean} trim
   * @returns {Array<Record<string, unknown>>}
   */
  static #mapPresetList(rawList, trim) {
    if (!Array.isArray(rawList)) {
      return [];
    }
    return rawList
      .filter((entry) => BuilderDraftState.#isRecord(entry))
      .map((entry) => BuilderDraftState.#normalizeSinglePresetRelationship(entry, { trim }));
  }

  /**
   * @param {unknown} rawPreset
   * @param {{trim?: boolean}} [options]
   * @returns {Record<string, unknown>}
   */
  static #normalizeSinglePresetRelationship(rawPreset, { trim = false } = {}) {
    const cfg = BuilderDraftState.#Settings;
    const sets = BuilderDraftState.#Sets;
    const limits = BuilderDraftState.Limits;
    const presetObj = BuilderDraftState.#isRecord(rawPreset) ? rawPreset : {};
    /**
     * @param {unknown} rawValue
     * @returns {string}
     */
    const readText = (rawValue) => {
      if (typeof rawValue !== cfg.ValueType.String) {
        return cfg.Empty;
      }
      return trim ? rawValue.trim() : rawValue;
    };
    const pinned = typeof presetObj.pinned === cfg.ValueType.Boolean ? presetObj.pinned : true;
    const visibility = sets.RelationshipVisibility.has(presetObj.visibility)
      ? presetObj.visibility
      : BuilderDraftState.RelationshipVisibility.Hidden;
    const rawFacets = Array.isArray(presetObj.facets) ? presetObj.facets : [];
    const facets = rawFacets
      .filter((facet) => BuilderDraftState.#isRecord(facet))
      .map((facet) => ({
        kind: sets.RelationshipFacetKind.has(facet.kind)
          ? facet.kind
          : BuilderDraftState.RelationshipFacetKind.Likes,
        text: readText(facet.text),
        strength: sets.RelationshipFacetStrength.has(facet.strength)
          ? facet.strength
          : BuilderDraftState.RelationshipFacetStrength.Steady,
        visibility: sets.RelationshipVisibility.has(facet.visibility)
          ? facet.visibility
          : BuilderDraftState.RelationshipVisibility.Hidden,
        pinned: typeof facet.pinned === cfg.ValueType.Boolean ? facet.pinned : pinned,
      }));
    const rawMilestones = Array.isArray(presetObj.milestones) ? presetObj.milestones : [];
    const milestones = rawMilestones
      .filter((milestone) => BuilderDraftState.#isRecord(milestone))
      .map((milestone) => ({
        summary: readText(milestone.summary),
        weight: sets.RelationshipMilestoneWeight.has(milestone.weight)
          ? milestone.weight
          : BuilderDraftState.RelationshipMilestoneWeight.Core,
        day: Number.isInteger(milestone.day) && milestone.day >= limits.One ? milestone.day : null,
        sceneNumber: Number.isInteger(milestone.sceneNumber) && milestone.sceneNumber >= limits.One
          ? milestone.sceneNumber
          : null,
        turnSeq: Number.isInteger(milestone.turnSeq) && milestone.turnSeq >= limits.Zero ? milestone.turnSeq : null,
        visibility: sets.RelationshipVisibility.has(milestone.visibility)
          ? milestone.visibility
          : BuilderDraftState.RelationshipVisibility.Hidden,
        pinned: typeof milestone.pinned === cfg.ValueType.Boolean ? milestone.pinned : pinned,
      }));
    return {
      toLabel: readText(presetObj.toLabel),
      bond: readText(presetObj.bond),
      temperature: readText(presetObj.temperature),
      visibility,
      pinned,
      facets,
      milestones,
    };
  }

  /**
   * @param {unknown} rawValue
   * @param {{required: boolean, maxLength: number, requiredMessage?: string, invalidMessage: string}} rules
   * @returns {string | null}
   */
  static #findSingleLineError(rawValue, { required, maxLength, requiredMessage = BuilderDraftState.#Settings.Empty, invalidMessage }) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    if (!required && (rawValue === undefined || rawValue === null)) {
      return null;
    }
    if (typeof rawValue !== cfg.ValueType.String) {
      return required ? requiredMessage : invalidMessage;
    }
    if (!rawValue.isWellFormed()) {
      return invalidMessage;
    }
    const trimmed = rawValue.trim();
    if (trimmed.length === limits.Zero) {
      return required ? requiredMessage : null;
    }
    if (Array.from(trimmed).length > maxLength || cfg.Patterns.SingleLineForbidden.test(trimmed)) {
      return invalidMessage;
    }
    return null;
  }

  /**
   * @param {string} rawName
   * @returns {string}
   */
  static normalizePresetTarget(rawName) {
    const cfg = BuilderDraftState.#Settings;
    if (typeof rawName !== cfg.ValueType.String) {
      return cfg.Empty;
    }
    const normalized = rawName
      .normalize(cfg.NormalForm)
      .replace(cfg.Patterns.StrippedMarks, cfg.Empty)
      .toLowerCase()
      .replace(cfg.Patterns.HonorificSuffix, cfg.Empty)
      .replace(cfg.Patterns.Apostrophes, cfg.PlainApostrophe)
      .replace(cfg.Patterns.FullStops, cfg.Space)
      .replace(cfg.Patterns.Whitespace, cfg.Space)
      .trim()
      .replace(cfg.Patterns.WrappingQuotes, cfg.FirstCapture)
      .replace(cfg.Patterns.LeadingThe, cfg.Empty);
    const bareLetters = normalized.replace(cfg.Patterns.NonNameToken, cfg.Empty);
    return bareLetters === cfg.BareArticle ? cfg.Empty : normalized;
  }

  /**
   * @param {ReadonlyArray<Record<string, unknown>>} basePresets
   * @param {ReadonlyArray<Record<string, unknown>>} convertedPresets
   * @returns {Array<Record<string, unknown>>}
   */
  static mergePresetRelationships(basePresets, convertedPresets) {
    const limits = BuilderDraftState.Limits;
    const merged = Array.isArray(basePresets) ? [...basePresets] : [];
    if (!Array.isArray(convertedPresets) || convertedPresets.length === limits.Zero) {
      return merged;
    }
    const seenTargets = new Set(
      merged
        .map((preset) => BuilderDraftState.normalizePresetTarget(preset.toLabel))
        .filter((target) => target.length > limits.Zero),
    );
    for (const converted of convertedPresets) {
      const normalizedTarget = BuilderDraftState.normalizePresetTarget(converted.toLabel);
      if (normalizedTarget.length > limits.Zero) {
        if (seenTargets.has(normalizedTarget)) {
          continue;
        }
        seenTargets.add(normalizedTarget);
      }
      merged.push(converted);
    }
    return merged;
  }

  /**
   * @param {unknown} preset
   * @param {{existingTargets?: Set<string> | null}} [options]
   * @returns {string | null}
   */
  static validatePresetRoot(preset, { existingTargets = null } = {}) {
    const cfg = BuilderDraftState.#Settings;
    const sets = BuilderDraftState.#Sets;
    const limits = BuilderDraftState.Limits;
    if (!BuilderDraftState.#isRecord(preset)) {
      return cfg.Errors.PresetInvalid;
    }
    const textError =
      BuilderDraftState.#findSingleLineError(preset.toLabel, {
        required: true,
        maxLength: limits.MaxPresetToLabelLength,
        requiredMessage: cfg.Errors.PresetToLabelRequired,
        invalidMessage: cfg.Errors.PresetToLabelInvalid,
      }) ??
      BuilderDraftState.#findSingleLineError(preset.bond, {
        required: true,
        maxLength: limits.MaxPresetBondLength,
        requiredMessage: cfg.Errors.PresetBondRequired,
        invalidMessage: cfg.Errors.PresetBondInvalid,
      }) ??
      BuilderDraftState.#findSingleLineError(preset.temperature, {
        required: false,
        maxLength: limits.MaxPresetTemperatureLength,
        invalidMessage: cfg.Errors.PresetTemperatureInvalid,
      });
    if (textError !== null) {
      return textError;
    }
    const normalizedTarget = BuilderDraftState.normalizePresetTarget(preset.toLabel.trim());
    if (!cfg.Patterns.NameChar.test(normalizedTarget)) {
      return cfg.Errors.PresetToLabelNeedsName;
    }
    if (existingTargets !== null && existingTargets.has(normalizedTarget)) {
      return cfg.Errors.PresetDuplicateTarget;
    }
    if (preset.visibility !== undefined && !sets.RelationshipVisibility.has(preset.visibility)) {
      return cfg.Errors.PresetVisibilityInvalid;
    }
    if (preset.pinned !== undefined && typeof preset.pinned !== cfg.ValueType.Boolean) {
      return cfg.Errors.PresetPinnedInvalid;
    }
    return null;
  }

  /**
   * @param {unknown} facet
   * @returns {string | null}
   */
  static validatePresetFacet(facet) {
    const cfg = BuilderDraftState.#Settings;
    const sets = BuilderDraftState.#Sets;
    const limits = BuilderDraftState.Limits;
    if (!BuilderDraftState.#isRecord(facet) || !sets.RelationshipFacetKind.has(facet.kind)) {
      return cfg.Errors.PresetFacetKindInvalid;
    }
    const facetTextError = BuilderDraftState.#findSingleLineError(facet.text, {
      required: true,
      maxLength: limits.MaxPresetFacetTextLength,
      requiredMessage: cfg.Errors.PresetFacetTextRequired,
      invalidMessage: cfg.Errors.PresetFacetTextInvalid,
    });
    if (facetTextError !== null) {
      return facetTextError;
    }
    if (facet.strength !== undefined && !sets.RelationshipFacetStrength.has(facet.strength)) {
      return cfg.Errors.PresetFacetStrengthInvalid;
    }
    if (facet.visibility !== undefined && !sets.RelationshipVisibility.has(facet.visibility)) {
      return cfg.Errors.PresetFacetVisibilityInvalid;
    }
    if (facet.pinned !== undefined && typeof facet.pinned !== cfg.ValueType.Boolean) {
      return cfg.Errors.PresetPinnedInvalid;
    }
    return null;
  }

  /**
   * @param {unknown} milestone
   * @returns {string | null}
   */
  static validatePresetMilestone(milestone) {
    const cfg = BuilderDraftState.#Settings;
    const sets = BuilderDraftState.#Sets;
    const limits = BuilderDraftState.Limits;
    if (!BuilderDraftState.#isRecord(milestone)) {
      return cfg.Errors.PresetMilestoneSummaryRequired;
    }
    const summaryError = BuilderDraftState.#findSingleLineError(milestone.summary, {
      required: true,
      maxLength: limits.MaxPresetMilestoneSummaryLength,
      requiredMessage: cfg.Errors.PresetMilestoneSummaryRequired,
      invalidMessage: cfg.Errors.PresetMilestoneSummaryInvalid,
    });
    if (summaryError !== null) {
      return summaryError;
    }
    if (milestone.weight !== undefined && !sets.RelationshipMilestoneWeight.has(milestone.weight)) {
      return cfg.Errors.PresetMilestoneWeightInvalid;
    }
    if (milestone.visibility !== undefined && !sets.RelationshipVisibility.has(milestone.visibility)) {
      return cfg.Errors.PresetMilestoneVisibilityInvalid;
    }
    if (milestone.pinned !== undefined && typeof milestone.pinned !== cfg.ValueType.Boolean) {
      return cfg.Errors.PresetPinnedInvalid;
    }
    if (
      milestone.day !== undefined &&
      milestone.day !== null &&
      (!Number.isInteger(milestone.day) || milestone.day < limits.One)
    ) {
      return cfg.Errors.PresetMilestoneDayInvalid;
    }
    if (
      milestone.sceneNumber !== undefined &&
      milestone.sceneNumber !== null &&
      (!Number.isInteger(milestone.sceneNumber) || milestone.sceneNumber < limits.One)
    ) {
      return cfg.Errors.PresetMilestoneSceneInvalid;
    }
    if (
      milestone.turnSeq !== undefined &&
      milestone.turnSeq !== null &&
      (!Number.isInteger(milestone.turnSeq) || milestone.turnSeq < limits.Zero)
    ) {
      return cfg.Errors.PresetMilestoneTurnInvalid;
    }
    return null;
  }

  /**
   * @param {Record<string, unknown>} character
   * @param {{section: string, nameFieldId: string, slugFieldId: string, aliasesFieldId: string, knowledgeDomainsFieldId: string, loreFieldId: string, summaryFieldId: string, isPlayer: boolean, takenSlugs: Set<string>, takenNames: Set<string>, errors: Array<object>}} context
   * @returns {void}
   */
  static #validateCharacter(character, context) {
    const cfg = BuilderDraftState.#Settings;
    const sets = BuilderDraftState.#Sets;
    const limits = BuilderDraftState.Limits;
    const {
      section,
      nameFieldId,
      slugFieldId,
      aliasesFieldId,
      knowledgeDomainsFieldId,
      loreFieldId,
      summaryFieldId,
      isPlayer,
      takenSlugs,
      takenNames,
      errors,
    } = context;

    const trimmedName = character.name.trim();
    if (trimmedName.length === limits.Zero) {
      errors.push({ section, fieldId: nameFieldId, summaryFieldId, message: cfg.Errors.NameRequired });
    } else if (Array.from(trimmedName).length > limits.MaxNameLength) {
      errors.push({ section, fieldId: nameFieldId, summaryFieldId, message: cfg.Errors.NameTooLong });
    } else if (cfg.Patterns.SingleLineForbidden.test(trimmedName)) {
      errors.push({ section, fieldId: nameFieldId, summaryFieldId, message: cfg.Errors.NameInvalid });
    } else {
      const foldedName = trimmedName.toLowerCase();
      if (foldedName === cfg.NarratorReserved) {
        errors.push({ section, fieldId: nameFieldId, summaryFieldId, message: cfg.Errors.NameReserved });
      } else if (takenNames.has(foldedName)) {
        errors.push({ section, fieldId: nameFieldId, summaryFieldId, message: cfg.Errors.NameDuplicate });
      } else {
        takenNames.add(foldedName);
      }
    }

    const slug = character.slug.trim();
    if (slug.length === limits.Zero) {
      errors.push({ section, fieldId: slugFieldId, summaryFieldId, message: cfg.Errors.SlugRequired });
    } else if (!cfg.Patterns.Slug.test(slug)) {
      errors.push({ section, fieldId: slugFieldId, summaryFieldId, message: cfg.Errors.SlugInvalid });
    } else if (slug === cfg.NarratorReserved) {
      errors.push({ section, fieldId: slugFieldId, summaryFieldId, message: cfg.Errors.SlugReserved });
    } else if (takenSlugs.has(slug)) {
      errors.push({ section, fieldId: slugFieldId, summaryFieldId, message: cfg.Errors.SlugDuplicate });
    } else {
      takenSlugs.add(slug);
    }

    const aliases = BuilderDraftState.parseAliases(character.aliasesText);
    if (aliases.length > limits.MaxAliases) {
      errors.push({ section, fieldId: aliasesFieldId, summaryFieldId, message: cfg.Errors.TooManyAliases });
    } else {
      for (const aliasItem of aliases) {
        if (
          Array.from(aliasItem).length > limits.MaxAliasLength ||
          cfg.Patterns.SingleLineForbidden.test(aliasItem)
        ) {
          errors.push({ section, fieldId: aliasesFieldId, summaryFieldId, message: cfg.Errors.AliasInvalid });
          break;
        }
      }
    }

    const knowledgeDomainsCheck = GlossaryTab.parseKnowledgeDomains(
      character.knowledgeDomainsText ?? character.knowledgeDomains,
    );
    if (knowledgeDomainsCheck.error !== null) {
      errors.push({ section, fieldId: knowledgeDomainsFieldId, summaryFieldId, message: knowledgeDomainsCheck.error });
    }

    const seenRelationshipTargets = new Set();
    if (!isPlayer && Array.isArray(character.lorebookEntries)) {
      if (character.lorebookEntries.length > limits.MaxLorebookEntries) {
        errors.push({ section, fieldId: loreFieldId, summaryFieldId, message: cfg.Errors.TooManyLorebook });
      }
      let hasStatus = false;
      for (const entry of character.lorebookEntries) {
        if (!sets.LorebookKind.has(entry.kind)) {
          errors.push({ section, fieldId: loreFieldId, summaryFieldId, message: cfg.Errors.LorebookKindInvalid });
          break;
        }
        const cleanText = typeof entry.text === cfg.ValueType.String ? entry.text.trim() : cfg.Empty;
        if (cleanText.length === limits.Zero) {
          errors.push({ section, fieldId: loreFieldId, summaryFieldId, message: cfg.Errors.LorebookTextRequired });
          break;
        }
        if (
          Array.from(cleanText).length > limits.MaxLorebookTextLength ||
          cfg.Patterns.SingleLineForbidden.test(cleanText)
        ) {
          errors.push({ section, fieldId: loreFieldId, summaryFieldId, message: cfg.Errors.LorebookTextInvalid });
          break;
        }
        if (entry.kind === BuilderDraftState.LorebookKind.Knowledge) {
          const cleanAbout = typeof entry.about === cfg.ValueType.String ? entry.about.trim() : cfg.Empty;
          if (cleanAbout.length > limits.Zero) {
            if (
              Array.from(cleanAbout).length > limits.MaxLorebookAboutLength ||
              cfg.Patterns.SingleLineForbidden.test(cleanAbout)
            ) {
              errors.push({ section, fieldId: loreFieldId, summaryFieldId, message: cfg.Errors.LorebookAboutInvalid });
              break;
            }
            if (!cfg.Patterns.NameChar.test(cleanAbout)) {
              errors.push({ section, fieldId: loreFieldId, summaryFieldId, message: cfg.Errors.LorebookAboutNeedsName });
              break;
            }
          }
        } else if (entry.kind === BuilderDraftState.LorebookKind.Status) {
          if (hasStatus) {
            errors.push({ section, fieldId: loreFieldId, summaryFieldId, message: cfg.Errors.LorebookDuplicateStatus });
            break;
          }
          hasStatus = true;
        }
      }
    }

    if (!isPlayer && character.presetRelationships !== undefined) {
      if (!Array.isArray(character.presetRelationships)) {
        errors.push({ section, fieldId: loreFieldId, summaryFieldId, message: cfg.Errors.PresetRelationshipsInvalid });
      } else {
        let presetError = null;
        for (const preset of character.presetRelationships) {
          presetError = BuilderDraftState.validatePresetRoot(preset, {
            existingTargets: seenRelationshipTargets,
          });
          if (presetError !== null) {
            break;
          }
          seenRelationshipTargets.add(BuilderDraftState.normalizePresetTarget(preset.toLabel.trim()));
          if (preset.facets !== undefined) {
            if (!Array.isArray(preset.facets)) {
              presetError = cfg.Errors.PresetFacetsInvalid;
              break;
            }
            for (const facet of preset.facets) {
              presetError = BuilderDraftState.validatePresetFacet(facet);
              if (presetError !== null) {
                break;
              }
            }
            if (presetError !== null) {
              break;
            }
          }
          if (preset.milestones !== undefined) {
            if (!Array.isArray(preset.milestones)) {
              presetError = cfg.Errors.PresetMilestonesInvalid;
              break;
            }
            for (const milestone of preset.milestones) {
              presetError = BuilderDraftState.validatePresetMilestone(milestone);
              if (presetError !== null) {
                break;
              }
            }
            if (presetError !== null) {
              break;
            }
          }
        }
        if (presetError !== null) {
          errors.push({ section, fieldId: loreFieldId, summaryFieldId, message: presetError });
        }
      }
    }
  }

  /**
   * @param {Record<string, unknown>} character
   * @param {{isPlayer: boolean}} options
   * @returns {Record<string, unknown>}
   */
  static #buildWizardCharacter(character, { isPlayer }) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    const dto = {
      slug: character.slug.trim(),
      name: character.name.trim(),
      aliases: BuilderDraftState.parseAliases(character.aliasesText),
      knowledgeDomains: GlossaryTab.parseKnowledgeDomains(
        character.knowledgeDomainsText ?? character.knowledgeDomains,
      ).domains,
      card: BuilderDraftState.buildCardPayload(character.card, character.speechExamples),
    };
    if (BuilderDraftState.ValidAvatarTokens.has(character.avatarToken)) {
      dto.avatarToken = character.avatarToken;
    }
    const cleanInitials = typeof character.avatarInitials === cfg.ValueType.String
      ? character.avatarInitials.trim()
      : cfg.Empty;
    if (cleanInitials.length > limits.Zero && Array.from(cleanInitials).length <= limits.MaxInitialsLength) {
      dto.avatarInitials = cleanInitials;
    }
    if (
      typeof character.sourceTemplateId === cfg.ValueType.String &&
      character.sourceTemplateId.trim().length > limits.Zero
    ) {
      dto.sourceTemplateId = character.sourceTemplateId.trim();
    }
    if (!isPlayer) {
      dto.tier = character.tier === BuilderDraftState.Tier.Recurring
        ? BuilderDraftState.Tier.Recurring
        : BuilderDraftState.Tier.Main;
      dto.present = Boolean(character.present);
      dto.lorebookEntries = BuilderDraftState.mapLorebookEntries(character.lorebookEntries);
      dto.presetRelationships = BuilderDraftState.mapPresetRelationships(character.presetRelationships);
    }
    return dto;
  }

  /**
   * @param {unknown} rawValue
   * @param {unknown} fallbackValue
   * @returns {number | null}
   */
  static #parseOptionalNonNegInt(rawValue, fallbackValue) {
    const cfg = BuilderDraftState.#Settings;
    const limits = BuilderDraftState.Limits;
    const text = String(rawValue ?? cfg.Empty).trim();
    if (text.length > limits.Zero && cfg.Patterns.Digits.test(text)) {
      const parsed = Number.parseInt(text, limits.DecimalRadix);
      if (Number.isSafeInteger(parsed) && parsed >= limits.Zero) {
        return parsed;
      }
    }
    if (typeof fallbackValue === cfg.ValueType.Number && Number.isSafeInteger(fallbackValue) && fallbackValue >= limits.Zero) {
      return fallbackValue;
    }
    return null;
  }
}
