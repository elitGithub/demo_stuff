import { Director } from '../engine/Director.mjs';
import { EncounterNpcRoster } from '../engine/EncounterNpcRoster.mjs';
import { EncounterRoller } from '../engine/EncounterRoller.mjs';
import { ProseGuidance } from '../engine/ProseGuidance.mjs';
import { TagReader } from '../engine/TagReader.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { ScribeAnswer } from '../scribe/ScribeAnswer.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { CharacterTemplate } from '../store/CharacterTemplate.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { SqliteStore } from '../store/SqliteStore.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { CampaignType } from '../store/enums/CampaignType.mjs';
import { CharacterTier } from '../store/enums/CharacterTier.mjs';
import { ContentCeiling } from '../store/enums/ContentCeiling.mjs';
import { EntryKind } from '../store/enums/EntryKind.mjs';
import { LoreCategory } from '../store/enums/LoreCategory.mjs';
import { SceneType } from '../store/enums/SceneType.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { TimeOfDay } from '../store/enums/TimeOfDay.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';

export class CampaignGeneratorService {
  static Settings = Object.freeze({
    EmptyText: '',
    Zero: 0,
    Space: ' ',
    Newline: '\n',
    SectionSeparator: '\n\n',
    CommaSeparator: ',',
    CommaSpace: ', ',
    Hyphen: '-',
    RoleSystem: 'system',
    RoleUser: 'user',
    DefaultHooksCount: 4,
    MinHooksCount: 1,
    MaxHooksCount: 10,
    DefaultGlossaryCount: 5,
    MinGlossaryCount: 1,
    MaxGlossaryCount: 15,
    MaxSlugLength: 48,
    MaxAliasesCount: 20,
    MaxSpeechExamplesCount: 5,
    DefaultDay: 1,
    FallbackPlayerName: 'Protagonist',
    FallbackPlayerSlug: 'player-character',
    FallbackCharacterName: 'Companion',
    FallbackCharacterSlug: 'companion',
    SpeechExampleField: 'speechExample',
    SlugStripPattern: /[^a-z0-9]+/g,
    SlugTrimPattern: /^-+|-+$/g,
    ControlCharPattern: /[\p{Cc}\p{Zl}\p{Zp}]+/gu,
    AngleBracketPattern: /[<>]/g,
    WhitespaceCollapsePattern: /\s+/g,
    CrLfPattern: /\r\n?/g,
    MultilineForbiddenGlobalPattern: new RegExp(SqliteStore.Settings.MultilineForbiddenPattern.source, 'gu'),
    UnclosedSecretPattern: /<(?:deep|secret)(?:\s[^>]*)?>[\s\S]*$/i,
    LeftoverGlossaryTagPattern: /<\/?(?:content|deep|secret)(?:\s[^>]*)?>/gi,
    DeepKnowledgePrefix: ' | Deep knowledge',
    DomainsOpen: ' [',
    DomainsClose: ']',
    DomainsLabelPrefix: ' [domains: ',
    ColonSpace: ': ',
    StringType: 'string',
    SymbolType: 'symbol',
    GenerateScenarioOptionKeys: Object.freeze([
      'campaignType',
      'plotIdea',
      'hooksCount',
      'contentCeiling',
      'modelOverride',
      'signal',
    ]),
    PlaceholderAliases: Object.freeze(new Set(['none', 'n/a', 'na', 'null', 'nil', 'unknown', '-', '—', '–'])),
    DayExtractPattern: /^(?:day\s+)?(\d+)$/i,
    AnySlotValue: 'any',
    KnownCastIdPrefix: 'known-',
    NormalizedNameKeyPrefix: 'name:',
    BoolYes: 'yes',
    BoolTrue: 'true',
    SecretPremisePrefix: 'Secret premise (GM / player-only — do NOT reveal through NPCs unless revealed in play): ',
    WorldDirectionPrefix: 'World direction: ',
    ProseTargetPrefix: 'PROSE TARGET: ',
    ProseSampleHeader: 'PROSE STYLE SAMPLE (match this narrative voice, cadence, and diction — do not copy its events or characters):',
    ExplicitNsfwStyleNotesGuidance:
      'When CONTENT CEILING is Explicit / NSFW, describe a candid, concrete, un-euphemistic adult-fiction prose voice in <style_notes> (no softening words like "sensuality" or fade-past cues) while keeping all characters strictly consenting adults.',
    Tag: Object.freeze({
      Title: 'title',
      Premise: 'premise',
      SecretPremise: 'secret_premise',
      StyleNotes: 'style_notes',
      Hook: 'hook',
      Name: 'name',
      Slug: 'slug',
      Aliases: 'aliases',
      KnowledgeDomains: 'knowledge_domains',
      SpeechExample: 'speech_example',
      Lorebook: 'lorebook',
      Relationship: 'relationship',
      Value: 'value',
      ForcedRelation: 'forced_relation',
      GroupSize: 'group_size',
      RegionNotes: 'region_notes',
      Species: 'species',
      Gender: 'gender',
      AgeBracket: 'age_bracket',
      Stance: 'stance',
      Entry: 'entry',
      Content: 'content',
      Deep: 'deep',
      Secret: 'secret',
      Scene: 'scene',
      Location: 'location',
      Day: 'day',
      TimeLabel: 'time_label',
      SceneType: 'scene_type',
      Opening: 'opening',
      NpcAdd: 'npc_add',
    }),
    Attr: Object.freeze({
      Kind: 'kind',
      About: 'about',
      To: 'to',
      Temperature: 'temperature',
      Visibility: 'visibility',
      Label: 'label',
      Weight: 'weight',
      Min: 'min',
      Max: 'max',
      Term: 'term',
      Category: 'category',
      Aliases: 'aliases',
      Domains: 'domains',
      AlwaysActive: 'always_active',
      Location: 'location',
      Day: 'day',
      TimeLabel: 'time_label',
      SceneType: 'scene_type',
      Handle: 'handle',
      Name: 'name',
      Species: 'species',
      Gender: 'gender',
      Age: 'age',
      Appearance: 'appearance',
      Role: 'role',
      Demeanor: 'demeanor',
      Status: 'status',
      Manner: 'manner',
      Wants: 'wants',
      Limit: 'limit',
      Knowledge: 'knowledge',
    }),
    EncounterConfigTags: Object.freeze([
      'forced_relation',
      'group_size',
      'region_notes',
      'species',
      'gender',
      'age_bracket',
      'stance',
    ]),
    WeightedTagMap: Object.freeze([
      Object.freeze({ tagName: 'species', configKey: 'species' }),
      Object.freeze({ tagName: 'gender', configKey: 'genders' }),
      Object.freeze({ tagName: 'age_bracket', configKey: 'ageBrackets' }),
      Object.freeze({ tagName: 'stance', configKey: 'stances' }),
    ]),
    /**
     * @returns {string}
     */
    get OpeningTimeRule() {
      const steps = TimeOfDay.labels().join(CampaignGeneratorService.Settings.CommaSpace);
      return `The time_label value is exactly one of these times of day: ${steps}.`;
    },
    Messages: Object.freeze({
      OptionsNotObject: 'CampaignGeneratorService options must be a plain object.',
      InvalidStore: 'store must provide getSettings().',
      InvalidClient: 'client must provide complete().',
      InvalidModelCatalog: 'modelCatalog must provide contextLength().',
      InvalidRandom: 'random must be a function.',
      InvalidOptionsObject: 'Generator options must be a plain object.',
      UnknownOptionPrefix: 'Unknown CampaignGeneratorService option: ',
      InvalidContentCeilingType: 'contentCeiling must be a string.',
      MissingDirectorModel: 'Director model is not configured.',
      EmptyReply: 'Generator model returned an empty reply.',
      InvalidPlotIdea: 'plotIdea must be a non-empty string.',
      InvalidHooksCount: 'hooksCount must be an integer between 1 and 10.',
      InvalidScenario: 'scenario must be a plain object.',
      InvalidCharacterDraft: 'characterDraft must be a plain object.',
      InvalidExistingCast: 'existingCast must be an array.',
      InvalidCast: 'cast must be an array.',
      InvalidExistingEntries: 'existingEntries must be an array.',
      InvalidGlossary: 'glossary must be an array.',
      InvalidActiveNpcs: 'activeNpcs must be an array.',
      InvalidGlossaryCount: 'count must be an integer between 1 and 15.',
      InvalidCampaign: 'campaign must be a plain object with a non-empty string id.',
      InvalidModelOverride: 'modelOverride must be null or a string.',
      InvalidSignal: AbortError.Settings.InvalidSignalMessage,
      InvalidStringArg: 'Optional string generator argument must be a string.',
      InvalidCampaignId: 'campaignId must be null or a non-empty string.',
      InvalidRolledSlots: 'rolledSlots must be null or an array of plain objects.',
      InvalidRolledSlotItem: 'Each rolledSlots entry must be a plain object.',
      MissingScenarioTags: 'Generator reply did not include required <title> and <premise> tags.',
      MissingPlayerTags: 'Generator reply did not include player character details.',
      MissingCharacterTags: 'Generator reply did not include character details.',
      MissingFieldValue: 'Generator reply did not include a non-empty <value> tag.',
      MissingEncounterConfigTags: 'Generator reply did not include any recognized encounter configuration tags.',
      MissingGlossaryTags: 'Generator reply did not include any <entry> tags.',
      NoValidGlossaryEntries: 'Generator reply contained no valid new glossary entries.',
      MissingOpeningText: 'Generator reply did not include a non-empty <opening> tag.',
      MissingEncounterNpcs: 'Generator reply did not include any valid <npc_add> entries.',
      /**
       * @param {unknown} fieldName
       * @returns {string}
       */
      unsupportedField(fieldName) {
        return `Unsupported character field: ${String(fieldName)}`;
      },
    }),
  });

  static #CardTagGuide = CharacterCard.TextFields.map((fieldName) => `<${fieldName}>...</${fieldName}>`).join(
    CampaignGeneratorService.Settings.Newline,
  );

  #store;
  #client;
  #modelCatalog;
  #random;

  /**
   * @param {{store: object, client: object, modelCatalog: object, random?: () => number}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const settings = CampaignGeneratorService.Settings;
    if (!this.#isPlainObject(options)) {
      throw new TypeError(settings.Messages.OptionsNotObject);
    }
    const { store, client, modelCatalog, random = Math.random } = options;
    if (store === null || typeof store !== 'object' || typeof store.getSettings !== 'function') {
      throw new TypeError(settings.Messages.InvalidStore);
    }
    if (client === null || typeof client !== 'object' || typeof client.complete !== 'function') {
      throw new TypeError(settings.Messages.InvalidClient);
    }
    if (
      modelCatalog === null ||
      typeof modelCatalog !== 'object' ||
      typeof modelCatalog.contextLength !== 'function'
    ) {
      throw new TypeError(settings.Messages.InvalidModelCatalog);
    }
    if (typeof random !== 'function') {
      throw new TypeError(settings.Messages.InvalidRandom);
    }
    this.#store = store;
    this.#client = client;
    this.#modelCatalog = modelCatalog;
    this.#random = random;
  }

  /**
   * @param {{campaignType?: string, plotIdea: string, hooksCount?: number, contentCeiling?: string, modelOverride?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{title: string, premise: string, secretPremise: string, styleNotes: string, hooks: ReadonlyArray<string>}>>}
   * @throws {TypeError | RangeError | Error}
   */
  async generateScenario(options = {}) {
    const settings = CampaignGeneratorService.Settings;
    this.#assertPlainOptions(options, settings.GenerateScenarioOptionKeys);
    const {
      campaignType = CampaignType.Solo,
      plotIdea,
      hooksCount = settings.DefaultHooksCount,
      contentCeiling = ContentCeiling.Default,
      modelOverride = null,
      signal = null,
    } = options;

    CampaignType.label(campaignType);
    if (typeof plotIdea !== settings.StringType || plotIdea.trim().length === settings.Zero) {
      throw new RangeError(settings.Messages.InvalidPlotIdea);
    }
    if (!Number.isInteger(hooksCount) || hooksCount < settings.MinHooksCount || hooksCount > settings.MaxHooksCount) {
      throw new RangeError(settings.Messages.InvalidHooksCount);
    }
    if (typeof contentCeiling !== settings.StringType) {
      throw new TypeError(settings.Messages.InvalidContentCeilingType);
    }
    const ceilingLabel = ContentCeiling.label(contentCeiling);

    let systemPrompt = [
      'You are designing an interactive roleplay campaign premise.',
      'Return ONLY structured XML tags without extra commentary:',
      '<title>Concise campaign title</title>',
      '<premise>Public world setting, shared institutions, and open starting situation visible to cast characters (exclude private player/GM secrets)</premise>',
      '<secret_premise>Optional hidden GM/player secrets, private motivations, secret tips, or unrevealed plot truths that NPCs do not know yet; leave blank if none</secret_premise>',
      '<style_notes>Tone, prose style, narrative voice, and pacing only—fit the premise mood and NEVER write content-boundary or explicitness-limit rules (explicitness is governed separately by CONTENT CEILING)</style_notes>',
      `Emit ${hooksCount} <hook>...</hook> tags with distinct plot hooks.`,
    ].join(settings.Newline);
    if (contentCeiling === ContentCeiling.ExplicitNsfw) {
      systemPrompt = `${systemPrompt}${settings.Newline}${settings.ExplicitNsfwStyleNotesGuidance}`;
    }

    const userSections = [
      `CAMPAIGN TYPE: ${CampaignType.label(campaignType)} (${campaignType})`,
      `CONTENT CEILING: ${ceilingLabel} (${contentCeiling})`,
      `HOOKS COUNT: ${hooksCount}`,
      `PLOT IDEA:\n${plotIdea.trim()}`,
    ];

    const rawReply = await this.#callModel({
      systemPrompt,
      userSections,
      campaignId: null,
      modelOverride,
      signal,
      action: ReplyLogAction.GenerateScenario,
    });

    const title = this.#sanitizeText(
      this.#readFirstTagBody(rawReply, settings.Tag.Title),
      ScribeAnswer.Settings.MaxLabel * 2,
    );
    const premise = this.#readFirstTagBody(rawReply, settings.Tag.Premise);
    const secretPremise = this.#readFirstTagBody(rawReply, settings.Tag.SecretPremise);
    const styleNotes = this.#readFirstTagBody(rawReply, settings.Tag.StyleNotes);

    if (title.length === 0 || premise.length === 0) {
      throw new Error(settings.Messages.MissingScenarioTags);
    }

    const hooks = [];
    for (const hookTag of TagReader.read(rawReply, settings.Tag.Hook)) {
      const cleanedHook = hookTag.body.trim();
      if (cleanedHook.length > 0) {
        hooks.push(cleanedHook);
      }
      if (hooks.length >= hooksCount) {
        break;
      }
    }

    return Object.freeze({
      title,
      premise,
      secretPremise,
      styleNotes,
      hooks: Object.freeze(hooks),
    });
  }

  /**
   * @param {{scenario: object, nameHint?: string, concept?: string, modelOverride?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{name: string, slug: string, aliases: ReadonlyArray<string>, knowledgeDomains: ReadonlyArray<string>, card: Readonly<object>}>>}
   * @throws {TypeError | RangeError | Error}
   */
  async generatePlayer(options = {}) {
    const settings = CampaignGeneratorService.Settings;
    this.#assertPlainOptions(options);
    const {
      scenario,
      nameHint = settings.EmptyText,
      concept = settings.EmptyText,
      modelOverride = null,
      signal = null,
    } = options;

    if (!this.#isPlainObject(scenario)) {
      throw new TypeError(settings.Messages.InvalidScenario);
    }
    this.#assertOptionalString(nameHint);
    this.#assertOptionalString(concept);

    const cleanHint = this.#sanitizeText(nameHint, ScribeAnswer.Settings.MaxLabel);
    const usableHint =
      cleanHint.length > 0 && ScribeText.normaliseName(cleanHint) !== ScribeAnswer.Settings.NarratorName
        ? cleanHint
        : settings.EmptyText;

    const systemPrompt = [
      'You are creating the player character profile for a roleplay campaign.',
      'Return ONLY structured XML tags:',
      '<name>Character name (max 60 chars, never "Narrator")</name>',
      '<slug>lowercase-ascii-slug</slug>',
      '<aliases>comma-separated optional aliases</aliases>',
      '<knowledge_domains>optional comma-separated lowercase specialist domains (e.g. arcane, nobility, military)</knowledge_domains>',
      '<speech_example>Optional example line of dialogue</speech_example>',
      CampaignGeneratorService.#CardTagGuide,
    ].join(settings.Newline);

    const userSections = this.#buildContextSections({ scenario, includeSecretPremise: true });
    if (usableHint.length > 0) {
      userSections.push(`NAME HINT: ${usableHint}`);
    }
    if (concept.trim().length > 0) {
      userSections.push(`PLAYER CONCEPT: ${concept.trim()}`);
    }

    const rawReply = await this.#callModel({
      systemPrompt,
      userSections,
      campaignId: null,
      modelOverride,
      signal,
      action: ReplyLogAction.GeneratePlayer,
    });

    const parsed = this.#parseCharacterProfile({
      rawReply,
      fallbackName: usableHint.length > 0 ? usableHint : settings.FallbackPlayerName,
      defaultName: settings.FallbackPlayerName,
      fallbackSlug: settings.FallbackPlayerSlug,
      takenSlugs: new Set([ScribeAnswer.Settings.NarratorName]),
      allowLorebook: false,
      knownCast: [],
    });
    if (parsed === null) {
      throw new Error(settings.Messages.MissingPlayerTags);
    }

    return Object.freeze({
      name: parsed.name,
      slug: parsed.slug,
      aliases: parsed.aliases,
      knowledgeDomains: parsed.knowledgeDomains,
      card: parsed.card,
    });
  }

  /**
   * @param {{scenario: object, player?: object | null, existingCast?: ReadonlyArray<object>, concept?: string, tier?: string, modelOverride?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{name: string, slug: string, aliases: ReadonlyArray<string>, knowledgeDomains: ReadonlyArray<string>, tier: string, card: Readonly<object>, lorebookEntries: ReadonlyArray<Readonly<{kind: string, about: string | null, text: string}>>, presetRelationships: ReadonlyArray<Readonly<object>>}>>}
   * @throws {TypeError | RangeError | Error}
   */
  async generateCharacter(options = {}) {
    const settings = CampaignGeneratorService.Settings;
    this.#assertPlainOptions(options);
    const {
      scenario,
      player = null,
      existingCast = [],
      concept = settings.EmptyText,
      tier = CharacterTier.Main,
      modelOverride = null,
      signal = null,
    } = options;

    if (!this.#isPlainObject(scenario)) {
      throw new TypeError(settings.Messages.InvalidScenario);
    }
    if (!Array.isArray(existingCast)) {
      throw new TypeError(settings.Messages.InvalidExistingCast);
    }
    this.#assertOptionalString(concept);
    CharacterTier.label(tier);

    const allowedLoreKinds = CardEntryRules.Settings.RoundKinds.join(settings.CommaSpace);
    const systemPrompt = [
      'You are creating an NPC cast member for a roleplay campaign.',
      'Return ONLY structured XML tags:',
      '<name>Character name (max 60 chars, never "Narrator")</name>',
      '<slug>lowercase-ascii-slug</slug>',
      '<aliases>comma-separated optional aliases</aliases>',
      '<knowledge_domains>optional comma-separated lowercase specialist domains (e.g. arcane, nobility, military)</knowledge_domains>',
      '<speech_example>Optional example line of dialogue</speech_example>',
      CampaignGeneratorService.#CardTagGuide,
      `Emit optional <lorebook kind="..." about="...">single-line fact <= 500 chars</lorebook> tags. Valid kinds: ${allowedLoreKinds}. Optionally include about="..." when kind="knowledge"; omit about for all other kinds.`,
      `<relationship to="Target Name" temperature="optional present tension" visibility="hidden|public">durable bond summary <= ${WorldStateStore.Settings.MaxBondLength} chars</relationship>`,
    ].join(settings.Newline);

    const userSections = this.#buildContextSections({ scenario, player, cast: existingCast });
    userSections.push(`CHARACTER TIER: ${CharacterTier.label(tier)} (${tier})`);
    if (concept.trim().length > 0) {
      userSections.push(`CHARACTER CONCEPT: ${concept.trim()}`);
    }

    const rawReply = await this.#callModel({
      systemPrompt,
      userSections,
      campaignId: null,
      modelOverride,
      signal,
      action: ReplyLogAction.GenerateCharacter,
    });

    const takenSlugs = new Set([ScribeAnswer.Settings.NarratorName]);
    const knownCast = [];
    for (const member of [player, ...existingCast]) {
      if (member === null || typeof member !== 'object') {
        continue;
      }
      if (typeof member.slug === 'string' && member.slug.trim().length > 0) {
        const defaultSlug = member === player ? settings.FallbackPlayerSlug : settings.FallbackCharacterSlug;
        takenSlugs.add(this.#normalizeSlug(member.slug, defaultSlug, defaultSlug));
      }
      if (typeof member.name === 'string' && member.name.trim().length > 0) {
        const memberSlug = typeof member.slug === 'string' && member.slug.trim().length > 0
          ? member.slug.trim()
          : this.#normalizeSlug(settings.EmptyText, member.name, settings.FallbackCharacterSlug);
        const memberAliases = Array.isArray(member.aliases)
          ? member.aliases.filter((aliasItem) => typeof aliasItem === 'string')
          : [];
        knownCast.push({
          id: `${settings.KnownCastIdPrefix}${knownCast.length}`,
          name: member.name,
          slug: memberSlug,
          aliases: memberAliases,
        });
      }
    }

    const parsed = this.#parseCharacterProfile({
      rawReply,
      fallbackName: settings.FallbackCharacterName,
      defaultName: settings.FallbackCharacterName,
      fallbackSlug: settings.FallbackCharacterSlug,
      takenSlugs,
      allowLorebook: true,
      knownCast,
    });
    if (parsed === null) {
      throw new Error(settings.Messages.MissingCharacterTags);
    }

    return Object.freeze({
      name: parsed.name,
      slug: parsed.slug,
      aliases: parsed.aliases,
      knowledgeDomains: parsed.knowledgeDomains,
      tier,
      card: parsed.card,
      lorebookEntries: parsed.lorebookEntries,
      presetRelationships: parsed.presetRelationships,
    });
  }

  /**
   * @param {{scenario: object, player?: object | null, characterDraft: object, fieldName: string, guidance?: string, modelOverride?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{fieldName: string, value: string}>>}
   * @throws {TypeError | RangeError | Error}
   */
  async regenerateCharacterField(options = {}) {
    const settings = CampaignGeneratorService.Settings;
    this.#assertPlainOptions(options);
    const {
      scenario,
      player = null,
      characterDraft,
      fieldName,
      guidance = settings.EmptyText,
      modelOverride = null,
      signal = null,
    } = options;

    if (!this.#isPlainObject(scenario)) {
      throw new TypeError(settings.Messages.InvalidScenario);
    }
    if (!this.#isPlainObject(characterDraft)) {
      throw new TypeError(settings.Messages.InvalidCharacterDraft);
    }
    const validFields = new Set([...CharacterCard.TextFields, settings.SpeechExampleField]);
    if (typeof fieldName !== 'string' || !validFields.has(fieldName)) {
      throw new RangeError(settings.Messages.unsupportedField(fieldName));
    }
    this.#assertOptionalString(guidance);

    const systemPrompt = [
      'You are regenerating a single field on a roleplay character sheet.',
      'Return ONLY <value>...</value> containing the updated field text.',
    ].join(settings.Newline);

    const draftLines = [];
    if (typeof characterDraft.name === 'string' && characterDraft.name.trim().length > 0) {
      draftLines.push(`Name: ${characterDraft.name.trim()}`);
    }
    if (this.#isPlainObject(characterDraft.card)) {
      for (const key of CharacterCard.TextFields) {
        const val = characterDraft.card[key];
        if (typeof val === 'string' && val.trim().length > 0) {
          draftLines.push(`${key}: ${val.trim()}`);
        }
      }
    }

    const userSections = this.#buildContextSections({ scenario, player });
    userSections.push(`TARGET FIELD: ${fieldName}`);
    if (draftLines.length > 0) {
      userSections.push(`CHARACTER DRAFT:\n${draftLines.join(settings.Newline)}`);
    }
    if (guidance.trim().length > 0) {
      userSections.push(`GUIDANCE: ${guidance.trim()}`);
    }

    const rawReply = await this.#callModel({
      systemPrompt,
      userSections,
      campaignId: null,
      modelOverride,
      signal,
      action: ReplyLogAction.RegenerateCharacterField,
    });

    const value = this.#readFirstTagBody(rawReply, settings.Tag.Value);
    if (value.length === 0) {
      throw new Error(settings.Messages.MissingFieldValue);
    }

    return Object.freeze({
      fieldName,
      value,
    });
  }

  /**
   * @param {{scenario?: object | null, player?: object | null, cast?: ReadonlyArray<object>, regionPrompt?: string, currentConfig?: EncounterConfig | Record<string, unknown> | null, campaignId?: string | null, modelOverride?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<object>>}
   * @throws {TypeError | RangeError | Error}
   */
  async generateEncounterConfig(options = {}) {
    const settings = CampaignGeneratorService.Settings;
    this.#assertPlainOptions(options);
    const {
      scenario = null,
      player = null,
      cast = [],
      regionPrompt = settings.EmptyText,
      currentConfig = null,
      campaignId = null,
      modelOverride = null,
      signal = null,
    } = options;

    if (scenario !== null && !this.#isPlainObject(scenario)) {
      throw new TypeError(settings.Messages.InvalidScenario);
    }
    if (!Array.isArray(cast)) {
      throw new TypeError(settings.Messages.InvalidCast);
    }
    this.#assertOptionalString(regionPrompt);
    this.#assertOptionalCampaignId(campaignId);
    const normalizedCurrent = currentConfig !== null ? EncounterConfig.fromObject(currentConfig) : null;

    const systemPrompt = [
      'You translate world/region demographics, attitude premises, and player-relative traits into an EncounterConfig table with integer weights.',
      'Return ONLY structured XML tags:',
      '<forced_relation>Optional baseline relation for all new encounters (<= 200 chars, omit or leave empty if stances should roll)</forced_relation>',
      '<group_size min="1" max="3"/>',
      '<region_notes>Concise regional encounter rules and customs (<= 1000 chars)</region_notes>',
      '<species label="Human" weight="60"/>',
      '<gender label="Female" weight="50"/>',
      '<age_bracket label="Adult" weight="50"/>',
      '<stance label="friendly" weight="50"/>',
    ].join(settings.Newline);

    const userSections = this.#buildContextSections({ scenario, player, cast });
    if (regionPrompt.trim().length > 0) {
      userSections.push(`REGION PROMPT:\n${regionPrompt.trim()}`);
    }
    if (normalizedCurrent !== null) {
      userSections.push(`CURRENT ENCOUNTER CONFIG:\n${normalizedCurrent.toJson()}`);
    }

    const rawReply = await this.#callModel({
      systemPrompt,
      userSections,
      campaignId,
      modelOverride,
      signal,
      action: ReplyLogAction.GenerateEncounterConfig,
    });

    let matchedTagCount = 0;
    for (const tagName of settings.EncounterConfigTags) {
      matchedTagCount += TagReader.read(rawReply, tagName).length;
    }
    if (matchedTagCount === 0) {
      throw new Error(settings.Messages.MissingEncounterConfigTags);
    }

    const configSettings = EncounterConfig.Settings;
    const rawConfig = {
      forcedRelation: this.#sanitizeText(
        this.#readFirstTagBody(rawReply, settings.Tag.ForcedRelation),
        configSettings.MaxForcedRelationLength,
      ),
      regionNotes: this.#sanitizeText(
        this.#readFirstTagBody(rawReply, settings.Tag.RegionNotes),
        configSettings.MaxRegionNotesLength,
      ),
      groupSizeMin: configSettings.DefaultGroupSizeMin,
      groupSizeMax: configSettings.DefaultGroupSizeMax,
    };
    if (normalizedCurrent !== null) {
      rawConfig.encounterTable = normalizedCurrent.toObject().encounterTable;
    }

    const groupTags = TagReader.read(rawReply, settings.Tag.GroupSize);
    if (groupTags.length > settings.Zero) {
      const groupAttrs = groupTags[settings.Zero].attributes;
      const rawMin = groupAttrs[settings.Attr.Min];
      const rawMax = groupAttrs[settings.Attr.Max];
      if (typeof rawMin === settings.StringType && rawMin.trim().length > settings.Zero) {
        const parsedMin = Number(rawMin);
        if (Number.isFinite(parsedMin)) {
          rawConfig.groupSizeMin = Math.min(
            Number.MAX_SAFE_INTEGER,
            Math.max(configSettings.MinGroupSize, Math.round(parsedMin)),
          );
        }
      }
      if (typeof rawMax === settings.StringType && rawMax.trim().length > settings.Zero) {
        const parsedMax = Number(rawMax);
        if (Number.isFinite(parsedMax)) {
          rawConfig.groupSizeMax = Math.min(
            Number.MAX_SAFE_INTEGER,
            Math.max(configSettings.MinGroupSize, Math.round(parsedMax)),
          );
        }
      }
      rawConfig.groupSizeMax = Math.max(rawConfig.groupSizeMin, rawConfig.groupSizeMax);
    }

    for (const mapping of settings.WeightedTagMap) {
      const seenLabels = new Set();
      const entries = [];
      for (const itemTag of TagReader.read(rawReply, mapping.tagName)) {
        const rawLabel = typeof itemTag.attributes[settings.Attr.Label] === 'string'
          ? itemTag.attributes[settings.Attr.Label]
          : itemTag.body;
        const cleanLabel = this.#sanitizeText(rawLabel, configSettings.MaxLabelLength);
        if (cleanLabel.length === 0) {
          continue;
        }
        const foldedLabel = cleanLabel.toLowerCase();
        if (seenLabels.has(foldedLabel)) {
          continue;
        }
        const parsedWeight = Number(itemTag.attributes[settings.Attr.Weight]);
        if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
          continue;
        }
        const roundedWeight = Math.round(parsedWeight);
        if (roundedWeight <= 0) {
          continue;
        }
        const clampedWeight = Math.min(configSettings.MaxWeight, Math.max(configSettings.MinWeight, roundedWeight));
        seenLabels.add(foldedLabel);
        entries.push({ label: cleanLabel, weight: clampedWeight });
        if (entries.length >= configSettings.MaxWeightedEntries) {
          break;
        }
      }
      rawConfig[mapping.configKey] = entries;
    }

    const validatedConfig = EncounterConfig.fromObject(rawConfig);
    const validatedObj = validatedConfig.toObject();
    const frozenObj = {
      groupSizeMin: validatedObj.groupSizeMin,
      groupSizeMax: validatedObj.groupSizeMax,
      regionNotes: validatedObj.regionNotes,
      forcedRelation: validatedObj.forcedRelation,
      encounterTable: validatedConfig.encounterTable,
    };
    for (const field of configSettings.WeightedFields) {
      frozenObj[field] = Object.freeze(validatedObj[field].map((entry) => Object.freeze({ ...entry })));
    }
    return Object.freeze(frozenObj);
  }

  /**
   * @param {unknown} rawValue
   * @param {number} maxLength
   * @returns {string}
   */
  static sanitizeMultilineText(rawValue, maxLength) {
    const settings = CampaignGeneratorService.Settings;
    if (typeof rawValue !== 'string') {
      return settings.EmptyText;
    }
    const cleaned = rawValue
      .toWellFormed()
      .replace(settings.CrLfPattern, settings.Newline)
      .replace(settings.MultilineForbiddenGlobalPattern, settings.EmptyText)
      .trim();
    if (cleaned.length === settings.Zero) {
      return settings.EmptyText;
    }
    return Array.from(cleaned).slice(settings.Zero, maxLength).join(settings.EmptyText).trim();
  }

  /**
   * @param {string} rawBody
   * @returns {Readonly<{rawContent: string, rawDeep: string, rawSecret: string}>}
   * @throws {TypeError | RangeError}
   */
  static parseGlossaryEntryBody(rawBody) {
    const settings = CampaignGeneratorService.Settings;
    const contentTags = TagReader.read(rawBody, settings.Tag.Content);
    const deepTags = TagReader.read(rawBody, settings.Tag.Deep);
    const secretTags = TagReader.read(rawBody, settings.Tag.Secret);
    const rawDeep = deepTags
      .map((tag) => tag.body.trim())
      .filter((text) => text.length > settings.Zero)
      .join(settings.SectionSeparator);
    const rawSecret = secretTags
      .map((tag) => tag.body.trim())
      .filter((text) => text.length > settings.Zero)
      .join(settings.SectionSeparator);
    let rawContent;
    if (contentTags.length > settings.Zero) {
      rawContent = contentTags
        .map((tag) => tag.body.trim())
        .filter((text) => text.length > settings.Zero)
        .join(settings.SectionSeparator);
    } else {
      rawContent = TagReader.outside(rawBody, [settings.Tag.Deep, settings.Tag.Secret])
        .replace(settings.UnclosedSecretPattern, settings.EmptyText)
        .replace(settings.LeftoverGlossaryTagPattern, settings.EmptyText);
    }
    return Object.freeze({
      rawContent,
      rawDeep,
      rawSecret,
    });
  }

  /**
   * @param {{scenario?: object | null, player?: object | null, cast?: ReadonlyArray<object>, existingEntries?: ReadonlyArray<object>, guidance?: string, count?: number, campaignId?: string | null, modelOverride?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<ReadonlyArray<Readonly<{term: string, category: string, aliases: ReadonlyArray<string>, definition: string, deepNotes: string, knowledgeDomains: ReadonlyArray<string>, knownBy: ReadonlyArray<string>, secretNotes: string, alwaysActive: boolean}>>>}
   * @throws {TypeError | RangeError | Error}
   */
  async generateGlossary(options = {}) {
    const settings = CampaignGeneratorService.Settings;
    this.#assertPlainOptions(options);
    const {
      scenario = null,
      player = null,
      cast = [],
      existingEntries = [],
      guidance = settings.EmptyText,
      count = settings.DefaultGlossaryCount,
      campaignId = null,
      modelOverride = null,
      signal = null,
    } = options;

    if (scenario !== null && !this.#isPlainObject(scenario)) {
      throw new TypeError(settings.Messages.InvalidScenario);
    }
    if (!Array.isArray(cast)) {
      throw new TypeError(settings.Messages.InvalidCast);
    }
    if (!Array.isArray(existingEntries)) {
      throw new TypeError(settings.Messages.InvalidExistingEntries);
    }
    this.#assertOptionalString(guidance);
    if (!Number.isInteger(count) || count < settings.MinGlossaryCount || count > settings.MaxGlossaryCount) {
      throw new RangeError(settings.Messages.InvalidGlossaryCount);
    }
    this.#assertOptionalCampaignId(campaignId);

    const excludedDisplayNames = [];
    const seenExcludedDisplay = new Set();
    const excludedTermSet = new Set();
    for (const member of [player, ...cast]) {
      if (member === null || typeof member !== 'object' || member.archived === true) {
        continue;
      }
      const memberCandidates = [];
      if (typeof member.name === 'string') {
        memberCandidates.push(member.name);
      }
      if (Array.isArray(member.aliases)) {
        for (const memberAlias of member.aliases) {
          if (typeof memberAlias === 'string') {
            memberCandidates.push(memberAlias);
          }
        }
      }
      for (const candidateName of memberCandidates) {
        const trimmedName = candidateName.trim();
        if (trimmedName.length === settings.Zero) {
          continue;
        }
        const foldedName = trimmedName.toLowerCase();
        excludedTermSet.add(foldedName);
        if (!seenExcludedDisplay.has(foldedName)) {
          seenExcludedDisplay.add(foldedName);
          excludedDisplayNames.push(trimmedName);
        }
      }
    }

    const systemLines = [
      'You are generating canonical world lorebook entries for a roleplay campaign.',
      `Emit up to ${count} <entry term="..." category="faction|location|lore|rule|item|other" aliases="..." domains="optional,comma,domains" always_active="yes|no"><content>common public world canon (1–3 paragraphs; may be empty if strictly specialist-only)</content><deep>optional specialist lore unlocked by matching knowledge domains (leave empty if none)</deep><secret>optional GM/Narrator-only hidden facts (leave empty if none)</secret></entry> tags.`,
      'Leave aliases="" and domains="" empty when none apply—never write "None" or "N/A".',
      'Do NOT repeat any existing glossary terms. Do NOT include < or > inside term, aliases, domains, content, deep, or secret.',
    ];
    if (excludedDisplayNames.length > settings.Zero) {
      systemLines.push(
        `NEVER generate entries for the player character or cast members (they already have character cards): ${excludedDisplayNames.join(settings.CommaSpace)}.`,
      );
    }
    const systemPrompt = systemLines.join(settings.Newline);

    const userSections = this.#buildContextSections({ scenario, player, cast });
    const existingContext = this.#formatGlossaryContext(existingEntries);
    if (existingContext.length > 0) {
      userSections.push(`EXISTING GLOSSARY TERMS (DO NOT DUPLICATE):\n${existingContext}`);
    }
    if (guidance.trim().length > 0) {
      userSections.push(`GUIDANCE: ${guidance.trim()}`);
    }

    const rawReply = await this.#callModel({
      systemPrompt,
      userSections,
      campaignId,
      modelOverride,
      signal,
      action: ReplyLogAction.GenerateGlossary,
    });

    const entryTags = TagReader.read(rawReply, settings.Tag.Entry);
    if (entryTags.length === 0) {
      throw new Error(settings.Messages.MissingGlossaryTags);
    }

    const storeSettings = SqliteStore.Settings;
    const seenTerms = new Set();
    for (const existing of existingEntries) {
      if (existing !== null && typeof existing === 'object' && typeof existing.term === 'string') {
        const folded = existing.term.trim().toLowerCase();
        if (folded.length > 0) {
          seenTerms.add(folded);
        }
      }
    }

    const entries = [];
    for (const entryTag of entryTags) {
      const rawTerm = typeof entryTag.attributes[settings.Attr.Term] === settings.StringType
        ? entryTag.attributes[settings.Attr.Term].trim()
        : settings.EmptyText;
      const { rawContent, rawDeep, rawSecret } = CampaignGeneratorService.parseGlossaryEntryBody(entryTag.body);

      if (rawTerm.length === settings.Zero) {
        continue;
      }
      if (
        storeSettings.GlossaryForbiddenPattern.test(rawTerm) ||
        settings.AngleBracketPattern.test(rawContent)
      ) {
        continue;
      }
      if (Array.from(rawTerm).length > storeSettings.MaxGlossaryTermLength) {
        continue;
      }
      const cleanDefinition = CampaignGeneratorService.sanitizeMultilineText(
        rawContent,
        storeSettings.MaxGlossaryDefinitionLength,
      );
      const cleanDeepNotes = CampaignGeneratorService.sanitizeMultilineText(
        rawDeep,
        storeSettings.MaxGlossaryDeepNotesLength,
      );
      const cleanSecretNotes = CampaignGeneratorService.sanitizeMultilineText(
        rawSecret,
        storeSettings.MaxGlossarySecretNotesLength,
      );
      if (
        cleanDefinition.length === settings.Zero &&
        cleanDeepNotes.length === settings.Zero &&
        cleanSecretNotes.length === settings.Zero
      ) {
        continue;
      }

      const foldedTerm = rawTerm.toLowerCase();
      if (seenTerms.has(foldedTerm) || excludedTermSet.has(foldedTerm)) {
        continue;
      }
      seenTerms.add(foldedTerm);

      const rawCategory = typeof entryTag.attributes[settings.Attr.Category] === settings.StringType
        ? entryTag.attributes[settings.Attr.Category]
        : settings.EmptyText;
      const category = LoreCategory.fromName(rawCategory) ?? LoreCategory.Default;
      const knowledgeDomains = this.#parseKnowledgeDomains(entryTag.attributes[settings.Attr.Domains]);

      const rawAliasesText = typeof entryTag.attributes[settings.Attr.Aliases] === 'string'
        ? entryTag.attributes[settings.Attr.Aliases]
        : settings.EmptyText;
      const seenAliases = new Set();
      const aliases = [];
      for (const aliasPart of rawAliasesText.split(settings.CommaSeparator)) {
        const cleanAlias = aliasPart.trim();
        if (cleanAlias.length === 0) {
          continue;
        }
        if (
          storeSettings.GlossaryForbiddenPattern.test(cleanAlias) ||
          Array.from(cleanAlias).length > storeSettings.MaxGlossaryTermLength
        ) {
          continue;
        }
        const foldedAlias = cleanAlias.toLowerCase();
        if (
          foldedAlias === foldedTerm ||
          seenAliases.has(foldedAlias) ||
          settings.PlaceholderAliases.has(foldedAlias)
        ) {
          continue;
        }
        seenAliases.add(foldedAlias);
        aliases.push(cleanAlias);
        if (aliases.length >= storeSettings.MaxGlossaryAliases) {
          break;
        }
      }

      const rawAlways = typeof entryTag.attributes[settings.Attr.AlwaysActive] === 'string'
        ? entryTag.attributes[settings.Attr.AlwaysActive].trim().toLowerCase()
        : settings.EmptyText;
      const alwaysActive = rawAlways === settings.BoolYes || rawAlways === settings.BoolTrue;

      entries.push(
        Object.freeze({
          term: rawTerm,
          category,
          aliases: Object.freeze(aliases),
          definition: cleanDefinition,
          deepNotes: cleanDeepNotes,
          knowledgeDomains,
          knownBy: Object.freeze([]),
          secretNotes: cleanSecretNotes,
          alwaysActive,
        }),
      );
      if (entries.length >= count) {
        break;
      }
    }

    if (entries.length === 0) {
      throw new Error(settings.Messages.NoValidGlossaryEntries);
    }

    return Object.freeze(entries);
  }

  /**
   * @param {{campaignType?: string, scenario: object, player?: object | null, cast?: ReadonlyArray<object>, encounterConfig?: EncounterConfig | Record<string, unknown> | null, glossary?: ReadonlyArray<object>, scenePrompt?: string, draftText?: string, modelOverride?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{location: string, day: number, timeLabel: string, sceneType: string, openingMessage: string, openingEncounterNpcs: ReadonlyArray<Readonly<object>>}>>}
   * @throws {TypeError | RangeError | Error}
   */
  async generateOpening(options = {}) {
    const settings = CampaignGeneratorService.Settings;
    this.#assertPlainOptions(options);
    const {
      campaignType = CampaignType.Solo,
      scenario,
      player = null,
      cast = [],
      encounterConfig = null,
      glossary = [],
      scenePrompt = settings.EmptyText,
      draftText = settings.EmptyText,
      modelOverride = null,
      signal = null,
    } = options;

    CampaignType.label(campaignType);
    if (!this.#isPlainObject(scenario)) {
      throw new TypeError(settings.Messages.InvalidScenario);
    }
    if (!Array.isArray(cast)) {
      throw new TypeError(settings.Messages.InvalidCast);
    }
    if (!Array.isArray(glossary)) {
      throw new TypeError(settings.Messages.InvalidGlossary);
    }
    this.#assertOptionalString(scenePrompt);
    this.#assertOptionalString(draftText);

    const normalizedConfig = encounterConfig !== null ? EncounterConfig.fromObject(encounterConfig) : null;
    const isSolo = campaignType === CampaignType.Solo;
    const storeSettings = SqliteStore.Settings;
    const prose = ProseGuidance.resolve({
      replyLength: scenario.replyLength,
      prosePov: scenario.prosePov,
      proseTense: scenario.proseTense,
      proseSample: scenario.proseSample,
    });
    if (storeSettings.ProseSampleForbiddenPattern.test(prose.proseSample)) {
      throw new RangeError(storeSettings.ProseMessages.ProseSampleChars);
    }
    if (Array.from(prose.proseSample).length > storeSettings.MaxProseSampleLength) {
      throw new RangeError(storeSettings.ProseMessages.ProseSampleLength);
    }

    const systemLines = [
      'You are writing the opening scene narration for a roleplay campaign.',
      'Stop the opening before the player character makes their first move.',
      'The player alone controls the player character; only the player may write their words, actions, choices, reactions, or thoughts — never their speech, musing, gaze, or movement.',
      'Keep any player-authored text verbatim and only add world/NPC narration around or after it.',
      'Return structured XML tags:',
      '<scene location="..." day="1" time_label="Morning" scene_type="public"/>',
      settings.OpeningTimeRule,
      '<opening>Evocative opening scene narration establishing place, mood, and immediate hook.</opening>',
    ];
    if (isSolo) {
      systemLines.push(
        'If any encounter NPCs are immediately present in the opening scene, emit one <npc_add handle="slug" name="..." species="..." gender="..." age="..." role="..." demeanor="..." status="...">appearance description</npc_add> per NPC.',
      );
    }

    const userSections = [
      `CAMPAIGN TYPE: ${CampaignType.label(campaignType)} (${campaignType})`,
      ...this.#buildContextSections({ scenario, player, cast, includeSecretPremise: true }),
    ];
    if (normalizedConfig !== null) {
      userSections.push(`ENCOUNTER CONFIG:\n${normalizedConfig.toJson()}`);
    }
    const glossaryContext = this.#formatGlossaryContext(glossary);
    if (glossaryContext.length > 0) {
      userSections.push(`GLOSSARY:\n${glossaryContext}`);
    }
    if (scenePrompt.trim().length > 0) {
      userSections.push(`SCENE PROMPT:\n${scenePrompt.trim()}`);
    }
    if (draftText.trim().length > 0) {
      userSections.push(`PLAYER DRAFT TO KEEP AS WRITTEN:\n${draftText.trim()}`);
    }
    if (
      scenario.replyLength !== undefined ||
      scenario.prosePov !== undefined ||
      scenario.proseTense !== undefined
    ) {
      const proseVoice = ProseGuidance.narratorRuleVoice(prose.prosePov, prose.proseTense);
      const paragraphTarget = isSolo
        ? ProseGuidance.soloStageParagraphTarget(prose.replyLength)
        : ProseGuidance.ensembleStageParagraphTarget(prose.replyLength);
      userSections.push(`${settings.ProseTargetPrefix}${proseVoice} book prose (${paragraphTarget}).`);
    }
    if (prose.trimmedProseSample.length > settings.Zero) {
      userSections.push(`${settings.ProseSampleHeader}${settings.Newline}${prose.trimmedProseSample}`);
    }

    const rawReply = await this.#callModel({
      systemPrompt: systemLines.join(settings.Newline),
      userSections,
      campaignId: null,
      modelOverride,
      signal,
      action: ReplyLogAction.GenerateOpening,
    });

    const sceneTags = TagReader.read(rawReply, settings.Tag.Scene);
    const sceneAttrs = sceneTags.length > 0 ? sceneTags[0].attributes : {};
    const rawLocation = this.#readSceneAttributeOrTag(sceneAttrs, rawReply, settings.Tag.Location);
    const location = this.#sanitizeText(rawLocation, EncounterNpcRoster.Settings.MaxFieldLength);

    const rawDayText = this.#readSceneAttributeOrTag(sceneAttrs, rawReply, settings.Tag.Day);
    const dayMatch = settings.DayExtractPattern.exec(rawDayText.trim());
    const parsedDay = dayMatch !== null ? Number.parseInt(dayMatch[1], 10) : settings.DefaultDay;
    const day = Number.isSafeInteger(parsedDay) && parsedDay >= 1 ? parsedDay : settings.DefaultDay;

    const rawTimeLabel = this.#readSceneAttributeOrTag(sceneAttrs, rawReply, settings.Tag.TimeLabel);
    const timeLabel = TimeOfDay.label(TimeOfDay.fromText(rawTimeLabel));

    const rawSceneType = this.#readSceneAttributeOrTag(sceneAttrs, rawReply, settings.Tag.SceneType);
    const sceneType = rawSceneType.trim().toLowerCase() === SceneType.Private
      ? SceneType.Private
      : SceneType.Public;

    const openingMessage = this.#readFirstTagBody(rawReply, settings.Tag.Opening);
    if (openingMessage.length === 0) {
      throw new Error(settings.Messages.MissingOpeningText);
    }

    const openingEncounterNpcs = isSolo
      ? this.#parseNpcAddTags(rawReply, new Set())
      : Object.freeze([]);

    return Object.freeze({
      location,
      day,
      timeLabel,
      sceneType,
      openingMessage,
      openingEncounterNpcs,
    });
  }

  /**
   * @param {{campaign: object, encounterConfig?: EncounterConfig | Record<string, unknown> | null, rolledSlots?: ReadonlyArray<object> | null, customPrompt?: string, activeNpcs?: ReadonlyArray<object>, cast?: ReadonlyArray<object>, glossary?: ReadonlyArray<object>, modelOverride?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<ReadonlyArray<Readonly<{handle: string, name: string, species: string, gender: string, age: string, appearance: string, role: string, demeanor: string, status: string, manner: string, wants: string, limit: string}>>>}
   * @throws {TypeError | RangeError | Error}
   */
  async generateEncounterNpcs(options = {}) {
    const settings = CampaignGeneratorService.Settings;
    this.#assertPlainOptions(options);
    const {
      campaign,
      encounterConfig = null,
      rolledSlots = null,
      customPrompt = settings.EmptyText,
      activeNpcs = [],
      cast = [],
      glossary = [],
      modelOverride = null,
      signal = null,
    } = options;

    if (!this.#isPlainObject(campaign) || typeof campaign.id !== 'string' || campaign.id.trim().length === 0) {
      throw new TypeError(settings.Messages.InvalidCampaign);
    }
    if (rolledSlots !== null && rolledSlots !== undefined) {
      if (!Array.isArray(rolledSlots)) {
        throw new TypeError(settings.Messages.InvalidRolledSlots);
      }
      for (const slot of rolledSlots) {
        if (!this.#isPlainObject(slot)) {
          throw new TypeError(settings.Messages.InvalidRolledSlotItem);
        }
      }
    }
    if (!Array.isArray(activeNpcs)) {
      throw new TypeError(settings.Messages.InvalidActiveNpcs);
    }
    if (!Array.isArray(cast)) {
      throw new TypeError(settings.Messages.InvalidCast);
    }
    if (!Array.isArray(glossary)) {
      throw new TypeError(settings.Messages.InvalidGlossary);
    }
    this.#assertOptionalString(customPrompt);

    const normalizedConfig = EncounterConfig.fromObject(
      encounterConfig !== null ? encounterConfig : (campaign.encounterConfig ?? {}),
    );
    const trimmedCustomPrompt = customPrompt.trim();

    let effectiveRoll = null;
    if (trimmedCustomPrompt.length === 0) {
      if (rolledSlots !== null && rolledSlots !== undefined) {
        effectiveRoll = {
          stance: normalizedConfig.forcedRelation.length > 0 ? normalizedConfig.forcedRelation : null,
          slots: rolledSlots,
        };
      } else {
        effectiveRoll = EncounterRoller.rollSoloEncounter({
          mode: TurnMode.Encounter,
          sceneType: campaign.sceneState?.sceneType ?? SceneType.Public,
          publicOdds: 0,
          privateOdds: 0,
          encounterConfig: normalizedConfig,
          random: this.#random,
        });
      }
    }

    const systemPrompt = [
      'You are generating encounter NPC cards for a roleplay scene.',
      'Emit one <npc_add handle="slug" name="..." species="..." gender="..." age="..." role="..." demeanor="..." status="..." manner="..." wants="..." limit="...">appearance description</npc_add> per NPC.',
      'Describe manner through concrete observable behaviour (never bare adjectives like "sleazy"), wants as what the NPC is after in this scene, and limit as a line they will not cross.',
      'Every NPC MUST have at least one of name, species, or appearance non-empty.',
    ].join(settings.Newline);

    const userSections = this.#buildContextSections({
      scenario: {
        title: campaign.title,
        premise: campaign.premise,
        styleNotes: campaign.styleNotes,
        worldDirection: campaign.worldDirection,
      },
    });
    if (this.#isPlainObject(campaign.sceneState)) {
      const sceneParts = [];
      if (typeof campaign.sceneState.location === 'string' && campaign.sceneState.location.trim().length > 0) {
        sceneParts.push(`Location: ${campaign.sceneState.location.trim()}`);
      }
      if (Number.isInteger(campaign.sceneState.day)) {
        sceneParts.push(`Day: ${campaign.sceneState.day}`);
      }
      if (typeof campaign.sceneState.timeLabel === 'string' && campaign.sceneState.timeLabel.trim().length > 0) {
        sceneParts.push(`Time: ${campaign.sceneState.timeLabel.trim()}`);
      }
      if (typeof campaign.sceneState.sceneType === 'string') {
        sceneParts.push(`Visibility: ${campaign.sceneState.sceneType}`);
      }
      if (sceneParts.length > 0) {
        userSections.push(`SCENE STATE:\n${sceneParts.join(settings.CommaSpace)}`);
      }
    }
    userSections.push(`ENCOUNTER CONFIG:\n${normalizedConfig.toJson()}`);

    if (effectiveRoll !== null) {
      const slotLines = effectiveRoll.slots.map((slot, slotIndex) => {
        const slotNumber = Number.isInteger(slot.index) ? slot.index : slotIndex + 1;
        const speciesText = typeof slot.species === 'string' && slot.species.length > 0
          ? slot.species
          : settings.AnySlotValue;
        const genderText = typeof slot.gender === 'string' && slot.gender.length > 0
          ? slot.gender
          : settings.AnySlotValue;
        const ageText = typeof slot.ageBracket === 'string' && slot.ageBracket.length > 0
          ? slot.ageBracket
          : settings.AnySlotValue;
        return `Slot ${slotNumber}: species=${speciesText}, gender=${genderText}, ageBracket=${ageText}`;
      });
      const rollHeader = effectiveRoll.stance !== null && effectiveRoll.stance !== undefined
        ? `ROLLED ENCOUNTER CONSTRAINTS (group stance: ${effectiveRoll.stance}):`
        : 'ROLLED ENCOUNTER CONSTRAINTS:';
      userSections.push(`${rollHeader}\n${slotLines.join(settings.Newline)}`);
    } else {
      const customLines = [`CUSTOM ENCOUNTER REQUEST:\n${trimmedCustomPrompt}`];
      if (normalizedConfig.forcedRelation.length > 0) {
        customLines.push(`FORCED RELATION (honor unless overridden above): ${normalizedConfig.forcedRelation}`);
      }
      userSections.push(customLines.join(settings.Newline));
    }

    const activeHandles = activeNpcs
      .filter((npc) => npc !== null && typeof npc === 'object' && typeof npc.handle === 'string')
      .map((npc) => npc.handle.trim())
      .filter((handle) => handle.length > 0);
    if (activeHandles.length > 0) {
      userSections.push(`ACTIVE HANDLES TO AVOID COLLIDING WITH: ${activeHandles.join(settings.CommaSpace)}`);
    }

    const castNames = [];
    const seenCastNames = new Set();
    for (const member of cast) {
      if (member === null || typeof member !== 'object' || member.archived === true) {
        continue;
      }
      const memberName = typeof member.name === 'string' ? member.name.trim() : settings.EmptyText;
      if (memberName.length > settings.Zero && !seenCastNames.has(memberName.toLowerCase())) {
        seenCastNames.add(memberName.toLowerCase());
        castNames.push(memberName);
      }
    }
    if (castNames.length > settings.Zero) {
      userSections.push(`CAST MEMBERS TO AVOID COLLIDING WITH: ${castNames.join(settings.CommaSpace)}`);
    }

    const glossaryContext = this.#formatGlossaryContext(glossary);
    if (glossaryContext.length > 0) {
      userSections.push(`GLOSSARY:\n${glossaryContext}`);
    }

    const rawReply = await this.#callModel({
      systemPrompt,
      userSections,
      campaignId: campaign.id,
      modelOverride,
      signal,
      action: ReplyLogAction.GenerateEncounterNpcs,
    });

    const takenHandles = new Set(activeHandles.map((handle) => EncounterNpcRoster.normalizeHandle(handle)));
    const parsedNpcs = this.#parseNpcAddTags(rawReply, takenHandles);
    if (parsedNpcs.length === 0) {
      throw new Error(settings.Messages.MissingEncounterNpcs);
    }

    return parsedNpcs;
  }

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string> | null} [allowedKeys]
   * @returns {void}
   * @throws {TypeError}
   */
  #assertPlainOptions(options, allowedKeys = null) {
    const settings = CampaignGeneratorService.Settings;
    if (!this.#isPlainObject(options)) {
      throw new TypeError(settings.Messages.InvalidOptionsObject);
    }
    if (allowedKeys !== null) {
      for (const key of Reflect.ownKeys(options)) {
        if (typeof key === settings.SymbolType || !allowedKeys.includes(key)) {
          throw new TypeError(`${settings.Messages.UnknownOptionPrefix}${String(key)}`);
        }
      }
    }
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  #isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {unknown} value
   * @returns {void}
   * @throws {TypeError}
   */
  #assertOptionalString(value) {
    if (typeof value !== 'string') {
      throw new TypeError(CampaignGeneratorService.Settings.Messages.InvalidStringArg);
    }
  }

  /**
   * @param {unknown} campaignId
   * @returns {void}
   * @throws {RangeError}
   */
  #assertOptionalCampaignId(campaignId) {
    if (campaignId !== null && (typeof campaignId !== 'string' || campaignId.trim().length === 0)) {
      throw new RangeError(CampaignGeneratorService.Settings.Messages.InvalidCampaignId);
    }
  }

  /**
   * @param {{systemPrompt: string, userSections: ReadonlyArray<string>, campaignId: string | null, modelOverride: string | null, signal: AbortSignal | null, action: string}} options
   * @returns {Promise<string>}
   * @throws {TypeError | Error}
   */
  async #callModel({ systemPrompt, userSections, campaignId, modelOverride, signal, action }) {
    const settings = CampaignGeneratorService.Settings;
    if (modelOverride !== null && modelOverride !== undefined && typeof modelOverride !== 'string') {
      throw new TypeError(settings.Messages.InvalidModelOverride);
    }
    if (signal !== null && signal !== undefined && (typeof signal !== 'object' || typeof signal.aborted !== 'boolean')) {
      throw new TypeError(settings.Messages.InvalidSignal);
    }

    const storeSettings = this.#store.getSettings();
    const resolvedSettings = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, storeSettings);
    const trimmedOverride = typeof modelOverride === 'string' ? modelOverride.trim() : settings.EmptyText;
    const directorSlot = typeof resolvedSettings.models?.director === 'string'
      ? resolvedSettings.models.director.trim()
      : settings.EmptyText;
    const resolvedModel = trimmedOverride.length > CampaignModelSettings.Settings.Zero ? trimmedOverride : directorSlot;
    if (resolvedModel.length === CampaignModelSettings.Settings.Zero) {
      throw new Error(settings.Messages.MissingDirectorModel);
    }

    const directorSampling = resolvedSettings.sampling.director;
    this.#modelCatalog.contextLength(resolvedModel);
    const completion = await this.#client.complete({
      model: resolvedModel,
      messages: [
        { role: settings.RoleSystem, content: systemPrompt },
        { role: settings.RoleUser, content: userSections.join(settings.SectionSeparator) },
      ],
      temperature: directorSampling.temperature,
      minP: directorSampling.minP,
      frequencyPenalty: directorSampling.frequencyPenalty,
      presencePenalty: directorSampling.presencePenalty,
      reasoning: directorSampling.reasoning,
      maxTokens: storeSettings.replyReserve,
      stage: SpendStage.Director,
      campaignId,
      logContext: Object.freeze({ action }),
      signal,
    });

    const rawReply = typeof completion?.text === 'string' ? completion.text.trim() : settings.EmptyText;
    if (rawReply.length === 0) {
      throw new Error(settings.Messages.EmptyReply);
    }
    return rawReply;
  }

  /**
   * @param {unknown} rawValue
   * @param {number} maxLength
   * @returns {string}
   */
  #sanitizeText(rawValue, maxLength) {
    const settings = CampaignGeneratorService.Settings;
    if (typeof rawValue !== 'string') {
      return settings.EmptyText;
    }
    const cleaned = rawValue
      .toWellFormed()
      .replace(settings.ControlCharPattern, settings.Space)
      .replace(settings.AngleBracketPattern, settings.EmptyText)
      .replace(settings.WhitespaceCollapsePattern, settings.Space)
      .trim();
    if (cleaned.length === 0) {
      return settings.EmptyText;
    }
    return Array.from(cleaned).slice(0, maxLength).join(settings.EmptyText).trim();
  }

  /**
   * @param {string} rawReply
   * @param {string} tagName
   * @returns {string}
   */
  #readFirstTagBody(rawReply, tagName) {
    const matches = TagReader.read(rawReply, tagName);
    if (matches.length === 0) {
      return CampaignGeneratorService.Settings.EmptyText;
    }
    return matches[0].body.trim();
  }

  /**
   * @param {Record<string, string>} sceneAttrs
   * @param {string} rawReply
   * @param {string} key
   * @returns {string}
   */
  #readSceneAttributeOrTag(sceneAttrs, rawReply, key) {
    if (typeof sceneAttrs[key] === 'string') {
      return sceneAttrs[key];
    }
    return this.#readFirstTagBody(rawReply, key);
  }

  /**
   * @param {string} rawSlug
   * @param {string} fallbackText
   * @param {string} defaultSlug
   * @returns {string}
   */
  #normalizeSlug(rawSlug, fallbackText, defaultSlug) {
    const settings = CampaignGeneratorService.Settings;
    const candidate = typeof rawSlug === 'string' && rawSlug.trim().length > 0 ? rawSlug : fallbackText;
    const normalized = candidate
      .toLowerCase()
      .replace(settings.SlugStripPattern, settings.Hyphen)
      .replace(settings.SlugTrimPattern, settings.EmptyText)
      .slice(0, settings.MaxSlugLength)
      .replace(settings.SlugTrimPattern, settings.EmptyText);
    return normalized.length > 0 ? normalized : defaultSlug;
  }

  /**
   * @param {{rawReply: string, fallbackName: string, defaultName: string, fallbackSlug: string, takenSlugs: Set<string>, allowLorebook: boolean, knownCast: ReadonlyArray<{id: string, name: string, slug: string, aliases: ReadonlyArray<string>}>}} options
   * @returns {Readonly<{name: string, slug: string, aliases: ReadonlyArray<string>, knowledgeDomains: ReadonlyArray<string>, card: Readonly<object>, lorebookEntries: ReadonlyArray<Readonly<{kind: string, about: string | null, text: string}>>, presetRelationships: ReadonlyArray<Readonly<object>>}> | null}
   */
  #parseCharacterProfile({
    rawReply,
    fallbackName,
    defaultName,
    fallbackSlug,
    takenSlugs,
    allowLorebook,
    knownCast,
  }) {
    const settings = CampaignGeneratorService.Settings;
    const rawName = this.#sanitizeText(
      this.#readFirstTagBody(rawReply, settings.Tag.Name),
      ScribeAnswer.Settings.MaxLabel,
    );
    const rawSlug = this.#readFirstTagBody(rawReply, settings.Tag.Slug);

    let cardTagCount = 0;
    const cardInput = {};
    for (const fieldName of CharacterCard.TextFields) {
      const matched = TagReader.read(rawReply, fieldName);
      if (matched.length > 0) {
        cardTagCount += 1;
        cardInput[fieldName] = matched[0].body.trim();
      } else {
        cardInput[fieldName] = settings.EmptyText;
      }
    }

    const speechExamples = [];
    for (const speechTag of TagReader.read(rawReply, settings.Tag.SpeechExample)) {
      const exampleText = speechTag.body.trim();
      if (exampleText.length > 0) {
        speechExamples.push(exampleText);
      }
      if (speechExamples.length >= settings.MaxSpeechExamplesCount) {
        break;
      }
    }
    cardInput.speechExamples = speechExamples;

    if (rawName.length === 0 && rawSlug.length === 0 && cardTagCount === 0 && speechExamples.length === 0) {
      return null;
    }

    const cleanFallback = this.#sanitizeText(fallbackName, ScribeAnswer.Settings.MaxLabel);
    const safeFallback =
      cleanFallback.length > 0 && ScribeText.normaliseName(cleanFallback) !== ScribeAnswer.Settings.NarratorName
        ? cleanFallback
        : defaultName;
    const baseName = rawName.length > 0 ? rawName : safeFallback;
    const safeName = ScribeText.normaliseName(baseName) === ScribeAnswer.Settings.NarratorName
      ? safeFallback
      : baseName;

    let candidateSlug = this.#normalizeSlug(rawSlug, safeName, fallbackSlug);
    if (takenSlugs.has(candidateSlug)) {
      let suffixIndex = 2;
      while (true) {
        const suffix = `${settings.Hyphen}${suffixIndex}`;
        const prefixBudget = settings.MaxSlugLength - suffix.length;
        const trimmedPrefix = candidateSlug
          .slice(0, prefixBudget)
          .replace(settings.SlugTrimPattern, settings.EmptyText);
        const safePrefix = trimmedPrefix.length > 0 ? trimmedPrefix : fallbackSlug.slice(0, Math.max(1, prefixBudget));
        const nextCandidate = `${safePrefix}${suffix}`;
        if (!takenSlugs.has(nextCandidate)) {
          candidateSlug = nextCandidate;
          break;
        }
        suffixIndex += 1;
      }
    }
    takenSlugs.add(candidateSlug);

    const rawAliases = this.#readFirstTagBody(rawReply, settings.Tag.Aliases);
    const foldedName = safeName.toLowerCase();
    const seenAliases = new Set();
    const aliases = [];
    for (const aliasPart of rawAliases.split(settings.CommaSeparator)) {
      const cleanAlias = this.#sanitizeText(aliasPart, ScribeAnswer.Settings.MaxLabel);
      if (cleanAlias.length === 0) {
        continue;
      }
      const foldedAlias = cleanAlias.toLowerCase();
      if (foldedAlias === foldedName || seenAliases.has(foldedAlias)) {
        continue;
      }
      seenAliases.add(foldedAlias);
      aliases.push(cleanAlias);
      if (aliases.length >= settings.MaxAliasesCount) {
        break;
      }
    }

    const knowledgeDomains = this.#parseKnowledgeDomains(
      this.#readFirstTagBody(rawReply, settings.Tag.KnowledgeDomains),
    );

    const normalizedCard = CharacterCard.fromObject(cardInput);
    const cardWithoutFiled = {};
    for (const fieldName of CharacterCard.TextFields) {
      cardWithoutFiled[fieldName] = normalizedCard[fieldName];
    }
    cardWithoutFiled.speechExamples = normalizedCard.speechExamples;
    Object.freeze(cardWithoutFiled);

    const lorebookEntries = [];
    const presetRelationships = [];
    if (allowLorebook) {
      const ruleSettings = CardEntryRules.Settings;
      const wsSettings = WorldStateStore.Settings;
      const validKinds = new Set(ruleSettings.RoundKinds);
      let hasStatus = false;
      const seenRelKeys = new Set();
      const seenEntryKeys = new Set();

      for (const relTag of TagReader.read(rawReply, settings.Tag.Relationship)) {
        const cleanTo = this.#sanitizeText(relTag.attributes[settings.Attr.To], wsSettings.MaxLabelLength);
        const normalizedTarget = CharacterTemplate.normalizePresetTarget(cleanTo);
        if (cleanTo.length === settings.Zero || normalizedTarget === null) {
          continue;
        }
        const cleanBond = this.#sanitizeText(relTag.body, wsSettings.MaxBondLength);
        if (cleanBond.length === settings.Zero) {
          continue;
        }
        const cleanTemperature = this.#sanitizeText(
          relTag.attributes[settings.Attr.Temperature],
          wsSettings.MaxTemperatureLength,
        );
        const rawVisibility = typeof relTag.attributes[settings.Attr.Visibility] === settings.StringType
          ? relTag.attributes[settings.Attr.Visibility].trim().toLowerCase()
          : settings.EmptyText;
        const visibility = WorldStateVisibility.isValid(rawVisibility)
          ? rawVisibility
          : WorldStateVisibility.Hidden;
        this.#tryAppendPresetRelationship({
          toLabel: cleanTo,
          normalizedTarget,
          bond: cleanBond,
          temperature: cleanTemperature,
          visibility,
          knownCast,
          seenRelKeys,
          presetRelationships,
        });
      }

      for (const loreTag of TagReader.read(rawReply, settings.Tag.Lorebook)) {
        const rawKind = typeof loreTag.attributes[settings.Attr.Kind] === settings.StringType
          ? loreTag.attributes[settings.Attr.Kind].trim().toLowerCase()
          : settings.EmptyText;
        const isLegacyRelationship = rawKind === EntryKind.Relationship;
        if (!isLegacyRelationship && !validKinds.has(rawKind)) {
          continue;
        }
        const cleanText = this.#sanitizeText(loreTag.body, ruleSettings.MaxTextLength);
        if (cleanText.length === settings.Zero) {
          continue;
        }
        if (CardEntryRules.findLineProblem(cleanText, ruleSettings.TextField, ruleSettings.MaxTextLength) !== null) {
          continue;
        }

        let cleanAbout = null;
        if (isLegacyRelationship) {
          const rawAbout = typeof loreTag.attributes[settings.Attr.About] === settings.StringType
            ? loreTag.attributes[settings.Attr.About]
            : settings.EmptyText;
          cleanAbout = this.#sanitizeText(rawAbout, ruleSettings.MaxAboutLength);
          const normalizedAbout = CharacterTemplate.normalizePresetTarget(cleanAbout);
          if (
            cleanAbout.length === settings.Zero ||
            normalizedAbout === null ||
            CardEntryRules.findAboutProblem(cleanAbout) !== null
          ) {
            continue;
          }
          this.#tryAppendPresetRelationship({
            toLabel: cleanAbout,
            normalizedTarget: normalizedAbout,
            bond: cleanText,
            temperature: settings.EmptyText,
            visibility: WorldStateVisibility.Hidden,
            knownCast,
            seenRelKeys,
            presetRelationships,
          });
          continue;
        } else if (rawKind === EntryKind.Knowledge) {
          const rawAbout = typeof loreTag.attributes[settings.Attr.About] === settings.StringType
            ? loreTag.attributes[settings.Attr.About]
            : settings.EmptyText;
          if (rawAbout.trim().length > settings.Zero) {
            const sanitizedAbout = this.#sanitizeText(rawAbout, ruleSettings.MaxAboutLength);
            if (sanitizedAbout.length === settings.Zero || CardEntryRules.findAboutProblem(sanitizedAbout) !== null) {
              continue;
            }
            cleanAbout = sanitizedAbout;
          }
        } else if (rawKind === EntryKind.Status) {
          if (hasStatus) {
            continue;
          }
          hasStatus = true;
        }

        const dedupeKey = `${rawKind}|${cleanAbout === null ? settings.EmptyText : ScribeText.normaliseName(cleanAbout)}|${cleanText.toLowerCase()}`;
        if (seenEntryKeys.has(dedupeKey)) {
          continue;
        }
        seenEntryKeys.add(dedupeKey);
        lorebookEntries.push(
          Object.freeze({
            kind: rawKind,
            about: cleanAbout,
            text: cleanText,
          }),
        );
      }
    }

    return Object.freeze({
      name: safeName,
      slug: candidateSlug,
      aliases: Object.freeze(aliases),
      knowledgeDomains,
      card: cardWithoutFiled,
      lorebookEntries: Object.freeze(lorebookEntries),
      presetRelationships: Object.freeze(presetRelationships),
    });
  }

  /**
   * @param {{toLabel: string, normalizedTarget: string, bond: string, temperature: string, visibility: string, knownCast: ReadonlyArray<object>, seenRelKeys: Set<string>, presetRelationships: Array<object>}} params
   * @returns {boolean}
   */
  #tryAppendPresetRelationship({
    toLabel,
    normalizedTarget,
    bond,
    temperature,
    visibility,
    knownCast,
    seenRelKeys,
    presetRelationships,
  }) {
    const settings = CampaignGeneratorService.Settings;
    const entity = WorldStateEntityResolver.resolveEntity(toLabel, { characters: knownCast });
    const pairKey = `${entity.kind}${WorldStateStore.Settings.Colon}${entity.ref}`;
    const nameKey = `${settings.NormalizedNameKeyPrefix}${normalizedTarget}`;
    if (seenRelKeys.has(pairKey) || seenRelKeys.has(nameKey)) {
      return false;
    }
    seenRelKeys.add(pairKey);
    seenRelKeys.add(nameKey);
    presetRelationships.push(Object.freeze({
      toLabel,
      bond,
      temperature,
      visibility,
      pinned: true,
      facets: Object.freeze([]),
      milestones: Object.freeze([]),
    }));
    return true;
  }

  /**
   * @param {unknown} rawText
   * @returns {ReadonlyArray<string>}
   */
  #parseKnowledgeDomains(rawText) {
    const settings = CampaignGeneratorService.Settings;
    if (typeof rawText !== settings.StringType) {
      return Object.freeze([]);
    }
    const storeSettings = SqliteStore.Settings;
    const seenDomains = new Set();
    const domains = [];
    for (const domainPart of rawText.split(settings.CommaSeparator)) {
      const cleanDomain = this.#sanitizeText(domainPart, storeSettings.MaxKnowledgeDomainLength).toLowerCase();
      if (cleanDomain.length === settings.Zero || settings.PlaceholderAliases.has(cleanDomain)) {
        continue;
      }
      if (storeSettings.GlossaryForbiddenPattern.test(cleanDomain) || seenDomains.has(cleanDomain)) {
        continue;
      }
      seenDomains.add(cleanDomain);
      domains.push(cleanDomain);
      if (domains.length >= storeSettings.MaxKnowledgeDomains) {
        break;
      }
    }
    return Object.freeze(domains);
  }

  /**
   * @param {string} rawReply
   * @param {Set<string>} takenHandles
   * @returns {ReadonlyArray<Readonly<{handle: string, name: string, species: string, gender: string, age: string, appearance: string, role: string, demeanor: string, status: string, manner: string, wants: string, limit: string, knowledgeDomains: ReadonlyArray<string>}>>}
   */
  #parseNpcAddTags(rawReply, takenHandles) {
    const settings = CampaignGeneratorService.Settings;
    const rosterSettings = EncounterNpcRoster.Settings;
    const workingTaken = new Set(takenHandles);
    const npcs = [];

    for (const addTag of TagReader.read(rawReply, settings.Tag.NpcAdd)) {
      const attrs = addTag.attributes;
      const name = this.#sanitizeText(attrs[settings.Attr.Name], rosterSettings.MaxNameLength);
      const species = this.#sanitizeText(attrs[settings.Attr.Species], rosterSettings.MaxFieldLength);
      const gender = this.#sanitizeText(attrs[settings.Attr.Gender], rosterSettings.MaxFieldLength);
      const age = this.#sanitizeText(attrs[settings.Attr.Age], rosterSettings.MaxFieldLength);
      const attrAppearance = this.#sanitizeText(attrs[settings.Attr.Appearance], rosterSettings.MaxAppearanceLength);
      const bodyAppearance = this.#sanitizeText(addTag.body, rosterSettings.MaxAppearanceLength);
      const appearance = bodyAppearance.length > 0 ? bodyAppearance : attrAppearance;
      const role = this.#sanitizeText(attrs[settings.Attr.Role], rosterSettings.MaxFieldLength);
      const demeanor = this.#sanitizeText(attrs[settings.Attr.Demeanor], rosterSettings.MaxFieldLength);
      const status = this.#sanitizeText(attrs[settings.Attr.Status], rosterSettings.MaxStatusLength);
      const manner = this.#sanitizeText(attrs[settings.Attr.Manner], rosterSettings.MaxPersonalityLength);
      const wants = this.#sanitizeText(attrs[settings.Attr.Wants], rosterSettings.MaxPersonalityLength);
      const limit = this.#sanitizeText(attrs[settings.Attr.Limit], rosterSettings.MaxPersonalityLength);
      const knowledgeDomains = this.#parseKnowledgeDomains(attrs[settings.Attr.Knowledge]);

      if (name.length === 0 && species.length === 0 && appearance.length === 0) {
        continue;
      }

      const rawHandle = this.#sanitizeText(attrs[settings.Attr.Handle], rosterSettings.MaxFieldLength);
      const fallbackSeed = name.length > 0 ? name : (species.length > 0 ? species : appearance);
      const baseHandle = EncounterNpcRoster.normalizeHandle(rawHandle, fallbackSeed);
      const uniqueHandle = EncounterNpcRoster.disambiguateHandle(baseHandle, workingTaken);
      workingTaken.add(uniqueHandle);

      npcs.push(
        Object.freeze({
          handle: uniqueHandle,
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
        }),
      );
    }

    return Object.freeze(npcs);
  }

  /**
   * @param {{scenario?: object | null, player?: object | null, cast?: ReadonlyArray<object>, includeSecretPremise?: boolean}} [options]
   * @returns {Array<string>}
   */
  #buildContextSections({ scenario = null, player = null, cast = [], includeSecretPremise = false } = {}) {
    const settings = CampaignGeneratorService.Settings;
    const sections = [];

    if (scenario !== null && scenario !== undefined) {
      const scenarioLines = [];
      if (typeof scenario.title === 'string' && scenario.title.trim().length > 0) {
        scenarioLines.push(`Title: ${scenario.title.trim()}`);
      }
      if (typeof scenario.premise === 'string' && scenario.premise.trim().length > 0) {
        scenarioLines.push(`Premise: ${scenario.premise.trim()}`);
      }
      if (
        includeSecretPremise === true
        && typeof scenario.secretPremise === 'string'
        && scenario.secretPremise.trim().length > 0
      ) {
        scenarioLines.push(`${settings.SecretPremisePrefix}${scenario.secretPremise.trim()}`);
      }
      if (typeof scenario.styleNotes === 'string' && scenario.styleNotes.trim().length > 0) {
        scenarioLines.push(`Style notes: ${scenario.styleNotes.trim()}`);
      }
      if (typeof scenario.worldDirection === settings.StringType && scenario.worldDirection.trim().length > settings.Zero) {
        scenarioLines.push(`${settings.WorldDirectionPrefix}${scenario.worldDirection.trim()}`);
      }
      if (scenarioLines.length > 0) {
        sections.push(`SCENARIO:\n${scenarioLines.join(settings.Newline)}`);
      }
    }

    if (player !== null && player !== undefined) {
      const playerSummary = Director.formatPlayerSummary(player);
      if (playerSummary.length > 0) {
        sections.push(`PLAYER CHARACTER:\n${playerSummary}`);
      }
    }

    const castLines = [];
    for (const member of cast) {
      if (member === null || typeof member !== 'object') {
        continue;
      }
      const nameText = typeof member.name === 'string' ? member.name.trim() : settings.EmptyText;
      const slugText = typeof member.slug === 'string' ? member.slug.trim() : settings.EmptyText;
      const summaryText = typeof member.card?.personalitySummary === 'string'
        ? member.card.personalitySummary.trim()
        : settings.EmptyText;
      if (nameText.length === 0 && slugText.length === 0) {
        continue;
      }
      const slugPart = slugText.length > 0 ? ` (${slugText})` : settings.EmptyText;
      const summaryPart = summaryText.length > 0 ? `: ${summaryText}` : settings.EmptyText;
      castLines.push(`- ${nameText}${slugPart}${summaryPart}`);
    }
    if (castLines.length > 0) {
      sections.push(`EXISTING CAST:\n${castLines.join(settings.Newline)}`);
    }

    return sections;
  }

  /**
   * @param {ReadonlyArray<object>} glossary
   * @returns {string}
   */
  #formatGlossaryContext(glossary) {
    const settings = CampaignGeneratorService.Settings;
    const lines = [];
    for (const entry of glossary) {
      if (entry === null || typeof entry !== 'object' || typeof entry.term !== 'string') {
        continue;
      }
      const termText = entry.term.trim();
      if (termText.length === 0) {
        continue;
      }
      const defText = typeof entry.definition === settings.StringType
        ? entry.definition.trim()
        : settings.EmptyText;
      const deepText = typeof entry.deepNotes === settings.StringType
        ? entry.deepNotes.trim()
        : settings.EmptyText;
      const domains = Array.isArray(entry.knowledgeDomains)
        ? entry.knowledgeDomains
            .filter((domainItem) => typeof domainItem === settings.StringType && domainItem.trim().length > settings.Zero)
            .map((domainItem) => domainItem.trim().toLowerCase())
        : [];
      let formattedLine = defText.length > settings.Zero ? `- ${termText}: ${defText}` : `- ${termText}`;
      if (deepText.length > settings.Zero) {
        const domainSuffix = domains.length > settings.Zero
          ? `${settings.DomainsOpen}${domains.join(settings.CommaSpace)}${settings.DomainsClose}`
          : settings.EmptyText;
        formattedLine = `${formattedLine}${settings.DeepKnowledgePrefix}${domainSuffix}${settings.ColonSpace}${deepText}`;
      } else if (domains.length > settings.Zero) {
        formattedLine = `${formattedLine}${settings.DomainsLabelPrefix}${domains.join(settings.CommaSpace)}${settings.DomainsClose}`;
      }
      lines.push(formattedLine);
    }
    return lines.join(settings.Newline);
  }
}
