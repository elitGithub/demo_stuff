import { CampaignGeneratorService } from '../generator/CampaignGeneratorService.mjs';
import { TagReader } from '../engine/TagReader.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { ScribeAnswer } from '../scribe/ScribeAnswer.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { CharacterTemplate } from '../store/CharacterTemplate.mjs';
import { SqliteStore } from '../store/SqliteStore.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { AvatarToken } from '../store/enums/AvatarToken.mjs';
import { CampaignType } from '../store/enums/CampaignType.mjs';
import { CharacterTier } from '../store/enums/CharacterTier.mjs';
import { EntryKind } from '../store/enums/EntryKind.mjs';
import { LoreCategory } from '../store/enums/LoreCategory.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';
import { SceneType } from '../store/enums/SceneType.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { TimeOfDay } from '../store/enums/TimeOfDay.mjs';
import { ZetaPlotReader } from './ZetaPlotReader.mjs';

export class ZetaPlotStructurer {
  static Settings = Object.freeze({
    DefaultLocation: 'Opening Scene',
    DefaultTimeLabel: TimeOfDay.label(TimeOfDay.Morning),
    DefaultSceneType: SceneType.Public,
    DefaultReplyReserve: 3000,
    MaxSpeechExamples: 5,
    OpeningPreviewLimit: 6,
    InitialSceneNumber: 1,
    InitialDay: 1,
    MinPositiveInteger: 1,
    MinDuplicateSuffix: 2,
    MaxGlossaryTermLength: SqliteStore.Settings.MaxGlossaryTermLength,
    MaxGlossaryAliases: SqliteStore.Settings.MaxGlossaryAliases,
    MaxGlossaryDefinitionLength: SqliteStore.Settings.MaxGlossaryDefinitionLength,
    MaxGlossarySecretNotesLength: SqliteStore.Settings.MaxGlossarySecretNotesLength,
    MaxHookTextLength: SqliteStore.Settings.MaxHookTextLength,
    MaxHooksPerCampaign: SqliteStore.Settings.MaxHooksPerCampaign,
    MaxNpcHandleLength: SqliteStore.Settings.MaxNpcHandleLength,
    MaxNpcNameLength: SqliteStore.Settings.MaxNpcNameLength,
    MaxNpcFieldLength: SqliteStore.Settings.MaxNpcFieldLength,
    MaxNpcAppearanceLength: SqliteStore.Settings.MaxNpcAppearanceLength,
    MaxNpcStatusLength: SqliteStore.Settings.MaxNpcStatusLength,
    MaxAliasLength: ScribeAnswer.Settings.MaxLabel,
    EmptyString: '',
    Space: ' ',
    Comma: ',',
    CommaSpace: ', ',
    Newline: '\n',
    DoubleNewline: '\n\n',
    Hyphen: '-',
    ColonSpace: ': ',
    NormalizedNameKeyPrefix: 'name:',
    NoneLabel: '(none)',
    RoleSystem: 'system',
    RoleUser: 'user',
    BoolYes: 'yes',
    BoolTrue: 'true',
    PlotScopeLabel: 'plot',
    PlayerRoleLabel: 'Player',
    CastRoleLabel: 'Cast character',
    AllPresentOptionName: 'allPresent',
    AllPresentTypeError: 'allPresent must be a boolean.',
    MinFirstNameMatchLength: 3,
    RegexEscapePattern: /[.*+?^${}()|[\]\\]/g,
    RegexEscapeReplacement: '\\$&',
    WhitespaceSplitPattern: /\s+/,
    WordBoundaryPrefix: '(?<![\\p{L}\\p{N}_])',
    WordBoundarySuffix: '(?![\\p{L}\\p{N}_])',
    RegexFlags: 'iu',
    BooleanType: 'boolean',
    StringType: 'string',
    Zero: 0,
    One: 1,
    Tag: Object.freeze({
      Premise: 'premise',
      SecretPremise: 'secret_premise',
      StyleNotes: 'style_notes',
      Scene: 'scene',
      GlossaryEntry: 'glossary_entry',
      Hook: 'hook',
      Flag: 'flag',
      Unmapped: 'unmapped',
      Alias: 'alias',
      Lorebook: 'lorebook',
      Relationship: 'relationship',
      NpcAdd: 'npc_add',
      SpeechExample: 'speech_example',
    }),
    Attr: Object.freeze({
      Location: 'location',
      Time: 'time',
      Type: 'type',
      Present: 'present',
      Term: 'term',
      Category: 'category',
      Aliases: 'aliases',
      Always: 'always',
      Kind: 'kind',
      About: 'about',
      To: 'to',
      Temperature: 'temperature',
      Visibility: 'visibility',
      Handle: 'handle',
      Name: 'name',
      Species: 'species',
      Gender: 'gender',
      Age: 'age',
      Appearance: 'appearance',
      Role: 'role',
      Demeanor: 'demeanor',
      Status: 'status',
    }),
    CardTagToField: Object.freeze([
      Object.freeze(['age', 'age']),
      Object.freeze(['hair', 'hair']),
      Object.freeze(['eyes', 'eyes']),
      Object.freeze(['height', 'height']),
      Object.freeze(['body_build', 'body']),
      Object.freeze(['face', 'face']),
      Object.freeze(['features', 'features']),
      Object.freeze(['traits', 'traits']),
      Object.freeze(['habits', 'habits']),
      Object.freeze(['behavior', 'behavior']),
      Object.freeze(['likes', 'likes']),
      Object.freeze(['dislikes', 'dislikes']),
      Object.freeze(['sexuality_orientation', 'sexualityOrientation']),
      Object.freeze(['sexuality_kinks', 'sexualityKinks']),
      Object.freeze(['sexuality_likes', 'sexualityLikes']),
      Object.freeze(['sexuality_dislikes', 'sexualityDislikes']),
      Object.freeze(['speaking_style', 'speakingStyle']),
      Object.freeze(['speaking_quirks', 'speakingQuirks']),
      Object.freeze(['personality_summary', 'personalitySummary']),
      Object.freeze(['scenario', 'scenario']),
      Object.freeze(['character_note', 'characterNote']),
    ]),
    Prompts: Object.freeze({
      PlotSystemHeader: 'You are structuring a Zeta roleplay plot into clean campaign setup XML tags.',
      DoubleQuoteInstruction: 'Always use double quotes on every XML tag attribute (never single quotes).',
      PlotSystemTags: Object.freeze([
        '<premise>Public world setting, shared institutions/rules of the world, and open starting situation visible to cast characters (exclude private player/GM secrets).</premise>',
        '<secret_premise>Private player/GM secrets, hidden backstory, secret tips, or plot twists that NPCs and cast members do not know at the start; leave blank if none.</secret_premise>',
        '<style_notes>Tone, genre, prose style, or pacing notes if stated; leave blank if none.</style_notes>',
        '<scene location="Opening location" time="TimeOfDay" type="public|private" present="slug1, slug2"/>',
        '<glossary_entry term="Term" category="faction|location|lore|rule|item|other" aliases="alias1, alias2" always="yes|no"><content>Public world canon (1–3 paragraphs).</content><secret>Optional GM/Narrator-only hidden facts (leave empty if none).</secret></glossary_entry>',
        '<hook>Optional distinct story hook or unresolved plot thread to surface during play (max 600 chars).</hook>',
        '<flag>Any contradictory, incomplete, meta-instructional, or unmappable premise note.</flag>',
      ]),
      ValidTimePrefix: 'Valid scene time values (exact spelling): ',
      ValidSceneTypePrefix: 'Valid scene type values: ',
      CharacterSystemHeader: 'You are structuring a Zeta character profile into XML character card tags using only facts stated in the input.',
      CharacterSystemRules: Object.freeze([
        'Do not invent new facts. Put any source facts that do not fit the card tags into <unmapped>...</unmapped>.',
        'Emit up to 5 <speech_example>...</speech_example> tags for verbatim or representative lines.',
        'Emit <alias>...</alias> tags for alternate names or titles.',
        'Emit <flag>...</flag> for contradictions or unusable instructions.',
      ]),
      LorebookGuidePrefix: 'For this non-player character, you may also emit <lorebook kind="..." about="...">single-line fact</lorebook> using kinds: ',
      LorebookAboutRule: 'Optionally set about="Topic or Person" when kind="knowledge"; omit about for all other kinds.',
      RelationshipGuide: `<relationship to="Target Name" temperature="optional present tension" visibility="hidden|public">single-line durable bond summary (at most ${WorldStateStore.Settings.MaxBondLength} chars)</relationship>`,
      SoloNpcSystemHeader: 'You are extracting a Solo campaign opening encounter NPC from a Zeta character profile.',
      SoloNpcSystemTags: Object.freeze([
        '<npc_add handle="slug" name="Name" species="Species" gender="Gender" age="Age" role="Role" demeanor="Demeanor" status="Current status">Concise appearance summary (at most 600 chars)</npc_add>',
        '<flag>Any unmappable or contradictory character detail.</flag>',
      ]),
      SoloNpcSystemRule: 'Use only facts present in the source description. Leave unknown attributes empty ("").',
      TitleLabel: 'TITLE: ',
      ShortDescriptionLabel: 'SHORT DESCRIPTION:\n',
      LongDescriptionLabel: 'LONG DESCRIPTION:\n',
      AboutLabel: 'ABOUT:\n',
      NotesLabel: 'NOTES:\n',
      PremiseLabel: 'PREMISE:\n',
      PlayerLabel: 'PLAYER: ',
      CastRosterLabel: 'CAST ROSTER:\n',
      OpeningPreviewLabel: 'OPENING BEATS PREVIEW:\n',
      RoleLabel: 'ROLE: ',
      NameLabel: 'NAME: ',
      SlugLabel: 'SLUG: ',
      KnownPeopleLabel: 'KNOWN PEOPLE:\n',
      DescriptionLabel: 'RAW DESCRIPTION:\n',
    }),
    Fields: Object.freeze({
      RelationshipTo: 'relationship target',
      RelationshipBond: 'relationship bond',
      RelationshipTemperature: 'relationship temperature',
    }),
    Messages: Object.freeze({
      ParsedPlotMustBeObject: 'parsedPlot must be a plain object.',
      ParsedPlotTitleRequired: 'parsedPlot.title must be a non-empty string.',
      ParsedPlotPremiseRequired: 'parsedPlot.deterministicPremise must be a string.',
      ParsedPlotCastRequired: 'parsedPlot.cast must be an array.',
      ParsedPlotPlayerInvalid: 'parsedPlot.player must be null or a plain object.',
      ParsedPlotPlayerIdentityRequired: 'parsedPlot.player must have non-empty slug and name strings and a string description.',
      ParsedPlotCastItemInvalid: 'Each parsedPlot.cast item must be a plain object with non-empty slug and name strings and a string description.',
      OptionsMustBeObject: 'options must be a plain object.',
      ModelRequired: 'options.model must be a non-empty string.',
      ClientRequired: 'options.client must provide a complete() function.',
      ReplyReserveInvalid: 'options.replyReserve must be a positive integer.',
      EmptyPlotReply: 'LLM plot structuring returned an empty reply; kept deterministic premise and scene.',
      MissingPremiseFallback: 'LLM plot structuring omitted <premise>; kept deterministic premise.',
      InvalidSceneTimePrefix: 'Ignored invalid scene time "',
      InvalidSceneTimeSuffix: '"; kept Morning.',
      InvalidSceneTypePrefix: 'Ignored invalid scene type "',
      InvalidSceneTypeSuffix: '"; kept public.',
      UnknownPresentSlugPrefix: 'Ignored unknown scene present slug: ',
      DroppedGlossaryMissingFields: 'Dropped glossary entry with empty term or definition.',
      DroppedGlossaryDuplicatePrefix: 'Dropped duplicate glossary entry for term "',
      EmptyCharacterReplyPrefix: 'LLM structuring returned an empty reply for ',
      EmptyCharacterReplySuffix: '; kept raw description in personalitySummary.',
      EmptyCardFallbackPrefix: 'LLM structuring produced no card fields for ',
      EmptyCardFallbackSuffix: '; kept raw description in personalitySummary.',
      UnmappedPreservedPrefix: 'Preserved unmapped notes in characterNote for ',
      InvalidLorebookKindPrefix: 'Dropped lorebook entry for ',
      InvalidLorebookKindMiddle: ' with unsupported kind "',
      InvalidLorebookEntryPrefix: 'Dropped invalid lorebook entry for ',
      InvalidRelationshipEntryPrefix: 'Dropped invalid relationship entry for ',
      InvalidRelationshipVisibilityPrefix: 'Ignored invalid relationship visibility "',
      InvalidRelationshipVisibilityMiddle: '" for ',
      InvalidRelationshipVisibilitySuffix: '; kept hidden.',
      DuplicateStatusEntryPrefix: 'Dropped extra status lorebook entry for ',
      DuplicateRelationshipPrefix: 'Dropped duplicate relationship lorebook entry for ',
      DuplicatePresetRelationshipPrefix: 'Dropped duplicate relationship entry for ',
      DuplicateRelationshipMiddle: ' about "',
      MissingNpcTagPrefix: 'LLM solo NPC structuring returned no valid <npc_add> for ',
      MissingNpcTagSuffix: '; kept deterministic NPC entry.',
      TruncatedNpcAppearancePrefix: 'Truncated solo NPC appearance for "',
      TruncatedNpcAppearanceSuffix: '" to 600 characters.',
      FlagPrefix: 'Flagged in ',
      ClosingQuote: '"',
      Period: '.',
    }),
  });

  static #CharacterTagGuide = ZetaPlotStructurer.Settings.CardTagToField
    .map(([tagName]) => `<${tagName}>...</${tagName}>`)
    .join(ZetaPlotStructurer.Settings.Newline);

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {Record<string, string>} fieldValues
   * @param {readonly string[]} speechExamples
   * @returns {Readonly<Record<string, string | readonly string[]>>}
   * @throws {TypeError}
   */
  static #buildCardObject(fieldValues, speechExamples) {
    const candidateInput = {};
    for (const fieldName of CharacterCard.TextFields) {
      candidateInput[fieldName] = typeof fieldValues[fieldName] === 'string'
        ? fieldValues[fieldName]
        : ZetaPlotStructurer.Settings.EmptyString;
    }
    candidateInput.speechExamples = [...speechExamples];
    const normalizedCard = CharacterCard.fromObject(candidateInput);
    const cleanCard = {};
    for (const fieldName of CharacterCard.TextFields) {
      cleanCard[fieldName] = normalizedCard[fieldName];
    }
    cleanCard.speechExamples = Object.freeze([...normalizedCard.speechExamples]);
    return Object.freeze(cleanCard);
  }

  /**
   * @param {{rawHandle?: string, rawName?: string, rawSpecies?: string, rawGender?: string, rawAge?: string, rawAppearance?: string, rawRole?: string, rawDemeanor?: string, rawStatus?: string}} rawFields
   * @param {Set<string>} takenHandles
   * @param {string} fallbackSlug
   * @param {string} fallbackName
   * @param {string[] | null} warnings
   * @param {boolean} allowEmptyIdentityFallback
   * @param {boolean} [active]
   * @returns {Readonly<{handle: string, name: string, species: string, gender: string, age: string, appearance: string, role: string, demeanor: string, status: string, knowledgeDomains: readonly string[], active: boolean}> | null}
   * @throws {TypeError | RangeError}
   */
  static #sanitizeNpcRecord(
    rawFields,
    takenHandles,
    fallbackSlug,
    fallbackName,
    warnings,
    allowEmptyIdentityFallback,
    active = true,
  ) {
    const settings = ZetaPlotStructurer.Settings;
    const storeSettings = SqliteStore.Settings;
    const messages = settings.Messages;

    let name = ZetaPlotReader.sanitizeStoreText(rawFields.rawName ?? settings.EmptyString, settings.MaxNpcNameLength);
    const species = ZetaPlotReader.sanitizeStoreText(rawFields.rawSpecies ?? settings.EmptyString, settings.MaxNpcFieldLength);
    const gender = ZetaPlotReader.sanitizeStoreText(rawFields.rawGender ?? settings.EmptyString, settings.MaxNpcFieldLength);
    const age = ZetaPlotReader.sanitizeStoreText(rawFields.rawAge ?? settings.EmptyString, settings.MaxNpcFieldLength);
    const role = ZetaPlotReader.sanitizeStoreText(rawFields.rawRole ?? settings.EmptyString, settings.MaxNpcFieldLength);
    const demeanor = ZetaPlotReader.sanitizeStoreText(rawFields.rawDemeanor ?? settings.EmptyString, settings.MaxNpcFieldLength);
    const status = ZetaPlotReader.sanitizeStoreText(rawFields.rawStatus ?? settings.EmptyString, settings.MaxNpcStatusLength);

    const rawAppearanceText = rawFields.rawAppearance ?? settings.EmptyString;
    const fullAppearance = ZetaPlotReader.sanitizeStoreText(
      rawAppearanceText,
      Math.max(settings.MaxNpcAppearanceLength + 1, rawAppearanceText.length),
    );
    const appearance = ZetaPlotReader.clampText(fullAppearance, settings.MaxNpcAppearanceLength);
    if (warnings !== null && fullAppearance.length > settings.MaxNpcAppearanceLength) {
      const label = name.length > 0 ? name : fallbackName;
      warnings.push(`${messages.TruncatedNpcAppearancePrefix}${label}${messages.TruncatedNpcAppearanceSuffix}`);
    }

    if (name.length === 0 && species.length === 0 && appearance.length === 0) {
      if (!allowEmptyIdentityFallback) {
        return null;
      }
      const sanitizedFallbackName = ZetaPlotReader.sanitizeStoreText(fallbackName, settings.MaxNpcNameLength);
      name = sanitizedFallbackName.length > 0 ? sanitizedFallbackName : storeSettings.NpcHandleFallback;
    }

    const sanitizedRawHandle = ZetaPlotReader.sanitizeStoreText(
      rawFields.rawHandle ?? settings.EmptyString,
      settings.MaxNpcFieldLength,
    );
    const handleSeed = sanitizedRawHandle.length > 0
      ? sanitizedRawHandle
      : (fallbackSlug || name || species || appearance);
    let baseHandle = handleSeed
      .toLowerCase()
      .replace(storeSettings.NpcHandleSlugStripPattern, settings.Hyphen)
      .replace(storeSettings.NpcHandleTrimHyphenPattern, settings.EmptyString)
      .slice(0, settings.MaxNpcHandleLength)
      .replace(storeSettings.NpcHandleTrimHyphenPattern, settings.EmptyString);
    if (baseHandle.length === 0) {
      baseHandle = storeSettings.NpcHandleFallback;
    }

    let uniqueHandle = baseHandle;
    let suffixNumber = settings.MinDuplicateSuffix;
    while (takenHandles.has(uniqueHandle)) {
      const suffix = `${settings.Hyphen}${suffixNumber}`;
      const prefixBudget = settings.MaxNpcHandleLength - suffix.length;
      const trimmedPrefix = baseHandle
        .slice(0, prefixBudget)
        .replace(storeSettings.NpcHandleTrimHyphenPattern, settings.EmptyString);
      const safePrefix = trimmedPrefix.length > 0 ? trimmedPrefix : storeSettings.NpcHandleFallback;
      uniqueHandle = `${safePrefix}${suffix}`;
      suffixNumber += 1;
    }
    takenHandles.add(uniqueHandle);

    return Object.freeze({
      handle: uniqueHandle,
      name,
      species,
      gender,
      age,
      appearance,
      role,
      demeanor,
      status,
      knowledgeDomains: Object.freeze([]),
      active: Boolean(active),
    });
  }

  /**
   * @param {{cast: readonly {slug: string, name: string}[], openingBeats?: readonly {speakerName?: string, text?: string}[], historyTurns?: readonly object[]}} parsedPlot
   * @returns {Set<string>}
   */
  static #inferOpeningPresence(parsedPlot) {
    const settings = ZetaPlotStructurer.Settings;
    let sourceBeats = null;
    if (Array.isArray(parsedPlot.openingBeats) && parsedPlot.openingBeats.length > settings.Zero) {
      sourceBeats = parsedPlot.openingBeats;
    } else if (Array.isArray(parsedPlot.historyTurns) && parsedPlot.historyTurns.length > settings.Zero) {
      const lastTurn = parsedPlot.historyTurns[parsedPlot.historyTurns.length - settings.One];
      if (lastTurn !== undefined && lastTurn !== null) {
        if (Array.isArray(lastTurn.beats) && lastTurn.beats.length > settings.Zero) {
          sourceBeats = lastTurn.beats;
        } else if (
          typeof lastTurn.rawText === settings.StringType
          && lastTurn.rawText.trim().length > settings.Zero
        ) {
          sourceBeats = [
            {
              speakerName: typeof lastTurn.speakerName === settings.StringType
                ? lastTurn.speakerName
                : settings.EmptyString,
              text: lastTurn.rawText,
            },
          ];
        }
      }
    }

    if (sourceBeats === null) {
      return new Set();
    }

    const speakerSet = new Set();
    const textParts = [];
    for (const beat of sourceBeats) {
      if (beat === undefined || beat === null) {
        continue;
      }
      if (typeof beat.speakerName === settings.StringType) {
        const normalizedSpeaker = beat.speakerName.trim().toLowerCase();
        if (normalizedSpeaker.length > settings.Zero) {
          speakerSet.add(normalizedSpeaker);
        }
      }
      if (typeof beat.text === settings.StringType && beat.text.length > settings.Zero) {
        textParts.push(beat.text);
      }
    }

    const haystack = textParts.join(settings.Newline);
    const presentSlugs = new Set();
    for (const member of parsedPlot.cast) {
      const slugLower = member.slug.trim().toLowerCase();
      const nameTrimmed = member.name.trim();
      const nameLower = nameTrimmed.toLowerCase();
      const firstName = nameTrimmed.split(settings.WhitespaceSplitPattern)[settings.Zero] ?? settings.EmptyString;
      const firstNameLower = firstName.toLowerCase();

      const matchedSpeaker = speakerSet.has(slugLower)
        || (nameLower.length > settings.Zero && speakerSet.has(nameLower))
        || (firstNameLower.length >= settings.MinFirstNameMatchLength && speakerSet.has(firstNameLower));
      if (matchedSpeaker) {
        presentSlugs.add(slugLower);
        continue;
      }

      if (haystack.length === settings.Zero) {
        continue;
      }

      if (nameTrimmed.length > settings.Zero) {
        const escapedFullName = nameTrimmed.replace(settings.RegexEscapePattern, settings.RegexEscapeReplacement);
        const fullNamePattern = new RegExp(
          `${settings.WordBoundaryPrefix}${escapedFullName}${settings.WordBoundarySuffix}`,
          settings.RegexFlags,
        );
        if (fullNamePattern.test(haystack)) {
          presentSlugs.add(slugLower);
          continue;
        }
      }

      if (firstName.length >= settings.MinFirstNameMatchLength) {
        const escapedFirstName = firstName.replace(settings.RegexEscapePattern, settings.RegexEscapeReplacement);
        const firstNamePattern = new RegExp(
          `${settings.WordBoundaryPrefix}${escapedFirstName}${settings.WordBoundarySuffix}`,
          settings.RegexFlags,
        );
        if (firstNamePattern.test(haystack)) {
          presentSlugs.add(slugLower);
        }
      }
    }

    return presentSlugs;
  }

  /**
   * @param {string} rawReply
   * @param {string} tagName
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #readFirstTagBody(rawReply, tagName) {
    const matches = TagReader.read(rawReply, tagName);
    if (matches.length === 0) {
      return ZetaPlotStructurer.Settings.EmptyString;
    }
    return matches[0].body.trim();
  }

  /**
   * @param {string} rawReply
   * @param {string} contextLabel
   * @param {string[]} warnings
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #collectFlagWarnings(rawReply, contextLabel, warnings) {
    const settings = ZetaPlotStructurer.Settings;
    for (const flagTag of TagReader.read(rawReply, settings.Tag.Flag)) {
      const flagText = flagTag.body.trim();
      if (flagText.length > 0) {
        warnings.push(`${settings.Messages.FlagPrefix}${contextLabel}${settings.ColonSpace}${flagText}`);
      }
    }
  }

  /**
   * @param {{client: {complete: Function}, model: string, replyReserve: number, signal: AbortSignal | null, systemPrompt: string, userPrompt: string}} request
   * @returns {Promise<string>}
   * @throws {Error}
   */
  static async #callModel({ client, model, replyReserve, signal, systemPrompt, userPrompt }) {
    const settings = ZetaPlotStructurer.Settings;
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
    const completion = await client.complete({
      model,
      messages: [
        { role: settings.RoleSystem, content: systemPrompt },
        { role: settings.RoleUser, content: userPrompt },
      ],
      maxTokens: replyReserve,
      stage: SpendStage.Director,
      campaignId: null,
      logContext: Object.freeze({ action: ReplyLogAction.ZetaImport }),
      signal,
    });
    return typeof completion?.text === 'string' ? completion.text.trim() : settings.EmptyString;
  }

  /**
   * @param {{client: {complete: Function}, model: string, replyReserve: number, signal: AbortSignal | null, subject: Readonly<{slug: string, name: string, description: string, avatarToken?: string, tier?: string, present?: boolean}>, premiseContext: string, roleLabel: string, allowLorebook: boolean, knownPeopleRosterText: string, warnings: string[]}} options
   * @returns {Promise<{rawReply: string, aliases: readonly string[], card: Readonly<Record<string, string | readonly string[]>>}>}
   * @throws {Error}
   */
  static async #structureCharacterCard({
    client,
    model,
    replyReserve,
    signal,
    subject,
    premiseContext,
    roleLabel,
    allowLorebook,
    knownPeopleRosterText,
    warnings,
  }) {
    const settings = ZetaPlotStructurer.Settings;
    const prompts = settings.Prompts;
    const messages = settings.Messages;

    const systemLines = [
      prompts.CharacterSystemHeader,
      prompts.DoubleQuoteInstruction,
      ZetaPlotStructurer.#CharacterTagGuide,
      ...prompts.CharacterSystemRules,
    ];
    if (allowLorebook) {
      systemLines.push(`${prompts.LorebookGuidePrefix}${CardEntryRules.Settings.RoundKinds.join(settings.CommaSpace)}`);
      systemLines.push(prompts.LorebookAboutRule);
      systemLines.push(prompts.RelationshipGuide);
    }

    const userSections = [
      `${prompts.RoleLabel}${roleLabel}`,
      `${prompts.NameLabel}${subject.name}`,
      `${prompts.SlugLabel}${subject.slug}`,
      `${prompts.PremiseLabel}${premiseContext.length > 0 ? premiseContext : settings.NoneLabel}`,
    ];
    if (allowLorebook && knownPeopleRosterText.length > 0) {
      userSections.push(`${prompts.KnownPeopleLabel}${knownPeopleRosterText}`);
    }
    userSections.push(
      `${prompts.DescriptionLabel}${subject.description.length > 0 ? subject.description : settings.NoneLabel}`,
    );

    const rawReply = await ZetaPlotStructurer.#callModel({
      client,
      model,
      replyReserve,
      signal,
      systemPrompt: systemLines.join(settings.Newline),
      userPrompt: userSections.join(settings.DoubleNewline),
    });

    if (rawReply.length === 0) {
      warnings.push(`${messages.EmptyCharacterReplyPrefix}${subject.name}${messages.EmptyCharacterReplySuffix}`);
      return {
        rawReply,
        aliases: Object.freeze([]),
        card: ZetaPlotStructurer.#buildCardObject({ personalitySummary: subject.description }, []),
      };
    }

    ZetaPlotStructurer.#collectFlagWarnings(rawReply, subject.name, warnings);

    const cardInput = {};
    let hasAnyField = false;
    for (const [tagName, cardKey] of settings.CardTagToField) {
      const value = ZetaPlotStructurer.#readFirstTagBody(rawReply, tagName);
      cardInput[cardKey] = value;
      if (value.length > 0) {
        hasAnyField = true;
      }
    }

    const speechExamples = [];
    for (const speechTag of TagReader.read(rawReply, settings.Tag.SpeechExample)) {
      const exampleText = speechTag.body.trim();
      if (exampleText.length > 0) {
        speechExamples.push(exampleText);
      }
      if (speechExamples.length >= settings.MaxSpeechExamples) {
        break;
      }
    }
    if (speechExamples.length > 0) {
      hasAnyField = true;
    }

    const unmappedParts = [];
    for (const unmappedTag of TagReader.read(rawReply, settings.Tag.Unmapped)) {
      const unmappedText = unmappedTag.body.trim();
      if (unmappedText.length > 0) {
        unmappedParts.push(unmappedText);
      }
    }

    if (!hasAnyField) {
      cardInput.personalitySummary = subject.description;
      warnings.push(`${messages.EmptyCardFallbackPrefix}${subject.name}${messages.EmptyCardFallbackSuffix}`);
    } else if (unmappedParts.length > 0) {
      const joinedUnmapped = unmappedParts.join(settings.DoubleNewline);
      cardInput.characterNote = cardInput.characterNote.length > 0
        ? `${cardInput.characterNote}${settings.DoubleNewline}${joinedUnmapped}`
        : joinedUnmapped;
      warnings.push(`${messages.UnmappedPreservedPrefix}${subject.name}${messages.Period}`);
    }

    const foldedOwnName = subject.name.toLowerCase();
    const seenAliases = new Set();
    const aliases = [];
    for (const aliasTag of TagReader.read(rawReply, settings.Tag.Alias)) {
      const cleanAlias = ZetaPlotReader.sanitizeStoreText(aliasTag.body, settings.MaxAliasLength);
      if (cleanAlias.length === 0) {
        continue;
      }
      const foldedAlias = cleanAlias.toLowerCase();
      if (foldedAlias === foldedOwnName || seenAliases.has(foldedAlias)) {
        continue;
      }
      seenAliases.add(foldedAlias);
      aliases.push(cleanAlias);
    }

    return {
      rawReply,
      aliases: Object.freeze(aliases),
      card: ZetaPlotStructurer.#buildCardObject(cardInput, speechExamples),
    };
  }

  /**
   * @param {object} parsedPlot
   * @param {{campaignType?: string, allPresent?: boolean}} [options]
   * @returns {Readonly<{wizardPayload: object, warnings: readonly string[]}>}
   * @throws {TypeError | RangeError}
   */
  static buildDeterministicPayload(parsedPlot, options = {}) {
    const settings = ZetaPlotStructurer.Settings;
    const messages = settings.Messages;

    if (!ZetaPlotStructurer.#isPlainObject(parsedPlot)) {
      throw new TypeError(messages.ParsedPlotMustBeObject);
    }
    if (typeof parsedPlot.title !== 'string' || parsedPlot.title.trim().length === 0) {
      throw new RangeError(messages.ParsedPlotTitleRequired);
    }
    if (typeof parsedPlot.deterministicPremise !== 'string') {
      throw new TypeError(messages.ParsedPlotPremiseRequired);
    }
    if (!Array.isArray(parsedPlot.cast)) {
      throw new TypeError(messages.ParsedPlotCastRequired);
    }
    if (
      parsedPlot.player !== undefined
      && parsedPlot.player !== null
      && !ZetaPlotStructurer.#isPlainObject(parsedPlot.player)
    ) {
      throw new TypeError(messages.ParsedPlotPlayerInvalid);
    }
    if (parsedPlot.player !== undefined && parsedPlot.player !== null) {
      if (
        typeof parsedPlot.player.slug !== 'string'
        || parsedPlot.player.slug.trim().length === 0
        || typeof parsedPlot.player.name !== 'string'
        || parsedPlot.player.name.trim().length === 0
        || typeof parsedPlot.player.description !== 'string'
      ) {
        throw new TypeError(messages.ParsedPlotPlayerIdentityRequired);
      }
    }
    for (const member of parsedPlot.cast) {
      if (
        !ZetaPlotStructurer.#isPlainObject(member)
        || typeof member.slug !== 'string'
        || member.slug.trim().length === 0
        || typeof member.name !== 'string'
        || member.name.trim().length === 0
        || typeof member.description !== 'string'
      ) {
        throw new TypeError(messages.ParsedPlotCastItemInvalid);
      }
    }

    if (!ZetaPlotStructurer.#isPlainObject(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }
    const campaignType = options.campaignType === undefined ? CampaignType.Ensemble : options.campaignType;
    CampaignType.label(campaignType);
    const rawAllPresent = options[settings.AllPresentOptionName];
    const allPresent = rawAllPresent === undefined ? false : rawAllPresent;
    if (typeof allPresent !== settings.BooleanType) {
      throw new TypeError(settings.AllPresentTypeError);
    }
    const openingPresentSlugs = allPresent ? null : ZetaPlotStructurer.#inferOpeningPresence(parsedPlot);

    const warnings = [];
    const sceneState = Object.freeze({
      sceneNumber: settings.InitialSceneNumber,
      day: settings.InitialDay,
      timeLabel: settings.DefaultTimeLabel,
      location: settings.DefaultLocation,
      sceneType: settings.DefaultSceneType,
      presentIds: Object.freeze([]),
      remoteIds: Object.freeze([]),
      activeWalkOns: Object.freeze([]),
      offscreenNotes: Object.freeze({}),
    });

    const wizardPayload = {
      campaignType,
      title: parsedPlot.title.trim(),
      premise: parsedPlot.deterministicPremise,
      secretPremise: settings.EmptyString,
      styleNotes: settings.EmptyString,
      hooks: Object.freeze([]),
      sceneState,
    };

    if (parsedPlot.player !== undefined && parsedPlot.player !== null) {
      wizardPayload.player = Object.freeze({
        slug: parsedPlot.player.slug.trim(),
        name: parsedPlot.player.name.trim(),
        aliases: Object.freeze([]),
        tier: CharacterTier.Main,
        avatarToken: parsedPlot.player.avatarToken ?? AvatarToken.Sage,
        knowledgeDomains: Object.freeze([]),
        card: ZetaPlotStructurer.#buildCardObject({ personalitySummary: parsedPlot.player.description }, []),
      });
    }

    if (campaignType === CampaignType.Ensemble) {
      wizardPayload.cast = Object.freeze(parsedPlot.cast.map((member) => Object.freeze({
        slug: member.slug.trim(),
        name: member.name.trim(),
        aliases: Object.freeze([]),
        tier: member.tier ?? CharacterTier.Main,
        avatarToken: member.avatarToken ?? AvatarToken.Slate,
        knowledgeDomains: Object.freeze([]),
        card: ZetaPlotStructurer.#buildCardObject({ personalitySummary: member.description }, []),
        present: allPresent ? true : openingPresentSlugs.has(member.slug.trim().toLowerCase()),
        lorebookEntries: Object.freeze([]),
        presetRelationships: Object.freeze([]),
      })));
      wizardPayload.glossary = Object.freeze([]);
    } else {
      const takenHandles = new Set();
      wizardPayload.cast = Object.freeze([]);
      wizardPayload.glossary = Object.freeze([]);
      wizardPayload.openingEncounterNpcs = Object.freeze(parsedPlot.cast.map((member) => (
        ZetaPlotStructurer.#sanitizeNpcRecord(
          {
            rawHandle: member.slug,
            rawName: member.name,
            rawAppearance: member.description,
          },
          takenHandles,
          member.slug,
          member.name,
          warnings,
          true,
          allPresent ? true : openingPresentSlugs.has(member.slug.trim().toLowerCase()),
        )
      )));
    }

    return Object.freeze({
      wizardPayload: Object.freeze(wizardPayload),
      warnings: Object.freeze(warnings),
    });
  }

  /**
   * @param {object} parsedPlot
   * @param {{campaignType?: string, allPresent?: boolean, model: string, client: {complete: Function}, replyReserve?: number, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{wizardPayload: object, warnings: readonly string[]}>>}
   * @throws {TypeError | RangeError | Error}
   */
  static async structure(parsedPlot, options = {}) {
    const settings = ZetaPlotStructurer.Settings;
    const prompts = settings.Prompts;
    const messages = settings.Messages;

    if (!ZetaPlotStructurer.#isPlainObject(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }
    const campaignType = options.campaignType === undefined ? CampaignType.Ensemble : options.campaignType;
    const rawAllPresent = options[settings.AllPresentOptionName];
    const allPresent = rawAllPresent === undefined ? false : rawAllPresent;
    if (typeof allPresent !== settings.BooleanType) {
      throw new TypeError(settings.AllPresentTypeError);
    }
    const baseline = ZetaPlotStructurer.buildDeterministicPayload(parsedPlot, { campaignType, allPresent });

    if (typeof options.model !== 'string' || options.model.trim().length === 0) {
      throw new TypeError(messages.ModelRequired);
    }
    const normalizedModel = options.model.trim();

    if (
      options.client === null
      || typeof options.client !== 'object'
      || typeof options.client.complete !== 'function'
    ) {
      throw new TypeError(messages.ClientRequired);
    }
    const client = options.client;

    const replyReserve = options.replyReserve === undefined ? settings.DefaultReplyReserve : options.replyReserve;
    if (!Number.isInteger(replyReserve) || replyReserve < settings.MinPositiveInteger) {
      throw new RangeError(messages.ReplyReserveInvalid);
    }

    const signal = options.signal === undefined ? null : options.signal;
    AbortError.requireSignal(signal);

    const warnings = [];
    const basePayload = baseline.wizardPayload;
    let premise = basePayload.premise;
    let secretPremise = basePayload.secretPremise;
    let styleNotes = basePayload.styleNotes;
    let sceneLocation = basePayload.sceneState.location;
    let sceneTimeLabel = basePayload.sceneState.timeLabel;
    let sceneType = basePayload.sceneState.sceneType;
    const openingPresentSlugs = allPresent ? null : ZetaPlotStructurer.#inferOpeningPresence(parsedPlot);
    const castPresenceBySlug = new Map(
      parsedPlot.cast.map((member) => {
        const slugLower = member.slug.trim().toLowerCase();
        return [slugLower, allPresent ? true : openingPresentSlugs.has(slugLower)];
      }),
    );
    const glossary = [];
    const hooks = [];

    const validTimeLabels = TimeOfDay.labels();
    const plotSystemPrompt = [
      prompts.PlotSystemHeader,
      prompts.DoubleQuoteInstruction,
      ...prompts.PlotSystemTags,
      `${prompts.ValidTimePrefix}${validTimeLabels.join(settings.CommaSpace)}`,
      `${prompts.ValidSceneTypePrefix}${SceneType.Public}${settings.CommaSpace}${SceneType.Private}`,
    ].join(settings.Newline);

    const plotUserSections = [`${prompts.TitleLabel}${basePayload.title}`];
    const individualFields = [
      [prompts.ShortDescriptionLabel, parsedPlot.shortDescription],
      [prompts.LongDescriptionLabel, parsedPlot.longDescription],
      [prompts.AboutLabel, parsedPlot.about],
      [prompts.NotesLabel, parsedPlot.notes],
    ];
    let hasIndividualSection = false;
    for (const [label, sectionText] of individualFields) {
      if (typeof sectionText === 'string' && sectionText.trim().length > 0) {
        plotUserSections.push(`${label}${sectionText.trim()}`);
        hasIndividualSection = true;
      }
    }
    if (!hasIndividualSection && basePayload.premise.trim().length > 0) {
      plotUserSections.push(`${prompts.PremiseLabel}${basePayload.premise.trim()}`);
    }
    if (parsedPlot.player !== undefined && parsedPlot.player !== null) {
      plotUserSections.push(`${prompts.PlayerLabel}${parsedPlot.player.slug}${settings.ColonSpace}${parsedPlot.player.name}`);
    }
    if (parsedPlot.cast.length > 0) {
      const rosterLines = parsedPlot.cast.map((member) => `${member.slug}${settings.ColonSpace}${member.name}`);
      plotUserSections.push(`${prompts.CastRosterLabel}${rosterLines.join(settings.Newline)}`);
    }
    if (Array.isArray(parsedPlot.openingBeats) && parsedPlot.openingBeats.length > 0) {
      const previewLines = parsedPlot.openingBeats
        .slice(0, settings.OpeningPreviewLimit)
        .map((beat) => (
          typeof beat.speakerName === 'string' && beat.speakerName.trim().length > 0
            ? `${beat.speakerName.trim()}${settings.ColonSpace}${beat.text}`
            : beat.text
        ));
      plotUserSections.push(`${prompts.OpeningPreviewLabel}${previewLines.join(settings.Newline)}`);
    }

    const plotRawReply = await ZetaPlotStructurer.#callModel({
      client,
      model: normalizedModel,
      replyReserve,
      signal,
      systemPrompt: plotSystemPrompt,
      userPrompt: plotUserSections.join(settings.DoubleNewline),
    });

    if (plotRawReply.length === 0) {
      warnings.push(messages.EmptyPlotReply);
    } else {
      const parsedPremise = ZetaPlotStructurer.#readFirstTagBody(plotRawReply, settings.Tag.Premise);
      if (parsedPremise.length === 0) {
        warnings.push(messages.MissingPremiseFallback);
      } else {
        premise = parsedPremise;
      }

      secretPremise = ZetaPlotStructurer.#readFirstTagBody(plotRawReply, settings.Tag.SecretPremise);
      styleNotes = ZetaPlotStructurer.#readFirstTagBody(plotRawReply, settings.Tag.StyleNotes);

      const sceneTags = TagReader.read(plotRawReply, settings.Tag.Scene);
      if (sceneTags.length > 0) {
        const sceneAttrs = sceneTags[0].attributes;
        if (typeof sceneAttrs[settings.Attr.Location] === 'string') {
          const cleanLocation = ZetaPlotReader.sanitizeStoreText(
            sceneAttrs[settings.Attr.Location],
            sceneAttrs[settings.Attr.Location].length,
          );
          if (cleanLocation.length > 0) {
            sceneLocation = cleanLocation;
          }
        }

        const rawTime = typeof sceneAttrs[settings.Attr.Time] === 'string'
          ? sceneAttrs[settings.Attr.Time].trim()
          : settings.EmptyString;
        if (rawTime.length > 0) {
          const matchedTime = TimeOfDay.fromName(rawTime);
          if (matchedTime === null) {
            warnings.push(`${messages.InvalidSceneTimePrefix}${rawTime}${messages.InvalidSceneTimeSuffix}`);
          } else {
            sceneTimeLabel = TimeOfDay.label(matchedTime);
          }
        }

        const rawSceneType = typeof sceneAttrs[settings.Attr.Type] === 'string'
          ? sceneAttrs[settings.Attr.Type].trim()
          : settings.EmptyString;
        if (rawSceneType.length > 0) {
          const loweredType = rawSceneType.toLowerCase();
          if (loweredType === SceneType.Public || loweredType === SceneType.Private) {
            sceneType = loweredType;
          } else {
            warnings.push(`${messages.InvalidSceneTypePrefix}${rawSceneType}${messages.InvalidSceneTypeSuffix}`);
          }
        }

        const rawPresent = typeof sceneAttrs[settings.Attr.Present] === settings.StringType
          ? sceneAttrs[settings.Attr.Present].trim()
          : settings.EmptyString;
        if (!allPresent && Object.hasOwn(sceneAttrs, settings.Attr.Present)) {
          const playerLowerSlug = parsedPlot.player !== undefined && parsedPlot.player !== null
            ? parsedPlot.player.slug.trim().toLowerCase()
            : null;
          const matchedCastSlugs = new Set();
          if (rawPresent.length > settings.Zero) {
            for (const rawSlugPart of rawPresent.split(settings.Comma)) {
              const candidateSlug = rawSlugPart.trim();
              if (candidateSlug.length === settings.Zero) {
                continue;
              }
              const lowerCandidate = candidateSlug.toLowerCase();
              if (playerLowerSlug !== null && lowerCandidate === playerLowerSlug) {
                continue;
              }
              if (castPresenceBySlug.has(lowerCandidate)) {
                matchedCastSlugs.add(lowerCandidate);
              } else {
                warnings.push(`${messages.UnknownPresentSlugPrefix}${candidateSlug}`);
              }
            }
          }
          for (const slugKey of castPresenceBySlug.keys()) {
            castPresenceBySlug.set(slugKey, matchedCastSlugs.has(slugKey));
          }
        }
      }

      const seenGlossaryTerms = new Set();
      for (const glossaryTag of TagReader.read(plotRawReply, settings.Tag.GlossaryEntry)) {
        const rawTerm = typeof glossaryTag.attributes[settings.Attr.Term] === 'string'
          ? glossaryTag.attributes[settings.Attr.Term]
          : settings.EmptyString;
        const term = ZetaPlotReader.sanitizeStoreText(rawTerm, settings.MaxGlossaryTermLength);
        const { rawContent, rawSecret } = CampaignGeneratorService.parseGlossaryEntryBody(glossaryTag.body);
        const definition = CampaignGeneratorService.sanitizeMultilineText(
          rawContent,
          settings.MaxGlossaryDefinitionLength,
        );
        if (term.length === 0 || definition.length === 0) {
          warnings.push(messages.DroppedGlossaryMissingFields);
          continue;
        }
        const foldedTerm = term.toLowerCase();
        if (seenGlossaryTerms.has(foldedTerm)) {
          warnings.push(`${messages.DroppedGlossaryDuplicatePrefix}${term}${messages.ClosingQuote}`);
          continue;
        }
        seenGlossaryTerms.add(foldedTerm);

        const rawCategory = typeof glossaryTag.attributes[settings.Attr.Category] === 'string'
          ? glossaryTag.attributes[settings.Attr.Category]
          : settings.EmptyString;
        const category = LoreCategory.fromName(rawCategory) ?? LoreCategory.Default;
        const secretNotes = CampaignGeneratorService.sanitizeMultilineText(
          rawSecret,
          settings.MaxGlossarySecretNotesLength,
        );

        const rawAliases = typeof glossaryTag.attributes[settings.Attr.Aliases] === 'string'
          ? glossaryTag.attributes[settings.Attr.Aliases]
          : settings.EmptyString;
        const seenAliases = new Set();
        const aliases = [];
        for (const rawAliasPart of rawAliases.split(settings.Comma)) {
          const cleanAlias = ZetaPlotReader.sanitizeStoreText(rawAliasPart, settings.MaxGlossaryTermLength);
          if (cleanAlias.length === 0) {
            continue;
          }
          const foldedAlias = cleanAlias.toLowerCase();
          if (
            foldedAlias === foldedTerm ||
            seenAliases.has(foldedAlias) ||
            CampaignGeneratorService.Settings.PlaceholderAliases.has(foldedAlias)
          ) {
            continue;
          }
          seenAliases.add(foldedAlias);
          aliases.push(cleanAlias);
          if (aliases.length >= settings.MaxGlossaryAliases) {
            break;
          }
        }

        const rawAlways = typeof glossaryTag.attributes[settings.Attr.Always] === 'string'
          ? glossaryTag.attributes[settings.Attr.Always].trim().toLowerCase()
          : settings.EmptyString;
        const alwaysActive = rawAlways === settings.BoolYes || rawAlways === settings.BoolTrue;

        glossary.push(Object.freeze({
          term,
          category,
          aliases: Object.freeze(aliases),
          definition,
          deepNotes: settings.EmptyString,
          knowledgeDomains: Object.freeze([]),
          knownBy: Object.freeze([]),
          secretNotes,
          alwaysActive,
        }));
      }

      const seenHooks = new Set();
      for (const hookTag of TagReader.read(plotRawReply, settings.Tag.Hook)) {
        if (hooks.length >= settings.MaxHooksPerCampaign) {
          break;
        }
        const cleanHook = CampaignGeneratorService.sanitizeMultilineText(
          hookTag.body,
          settings.MaxHookTextLength,
        );
        if (cleanHook.length === settings.Zero) {
          continue;
        }
        const foldedHook = cleanHook.toLowerCase();
        if (seenHooks.has(foldedHook)) {
          continue;
        }
        seenHooks.add(foldedHook);
        hooks.push(cleanHook);
      }

      ZetaPlotStructurer.#collectFlagWarnings(plotRawReply, settings.PlotScopeLabel, warnings);
    }

    const knownPeople = [];
    let structuredPlayer = basePayload.player ?? null;
    if (parsedPlot.player !== undefined && parsedPlot.player !== null) {
      let playerAliases = Object.freeze([]);
      if (parsedPlot.player.description.trim().length > 0) {
        const playerResult = await ZetaPlotStructurer.#structureCharacterCard({
          client,
          model: normalizedModel,
          replyReserve,
          signal,
          subject: parsedPlot.player,
          premiseContext: premise,
          roleLabel: prompts.PlayerRoleLabel,
          allowLorebook: false,
          knownPeopleRosterText: settings.EmptyString,
          warnings,
        });
        playerAliases = playerResult.aliases;
        structuredPlayer = Object.freeze({
          ...basePayload.player,
          aliases: playerAliases,
          card: playerResult.card,
        });
      }
      knownPeople.push({
        id: structuredPlayer.slug,
        name: structuredPlayer.name,
        slug: structuredPlayer.slug,
        aliases: [...playerAliases],
      });
    }

    const structuredSceneState = Object.freeze({
      ...basePayload.sceneState,
      location: sceneLocation,
      timeLabel: sceneTimeLabel,
      sceneType,
    });

    const nextPayload = {
      campaignType,
      title: basePayload.title,
      premise,
      secretPremise,
      styleNotes,
      hooks: Object.freeze(hooks),
      sceneState: structuredSceneState,
    };
    if (structuredPlayer !== null) {
      nextPayload.player = structuredPlayer;
    }

    if (campaignType === CampaignType.Ensemble) {
      for (const member of parsedPlot.cast) {
        knownPeople.push({
          id: member.slug.trim(),
          name: member.name.trim(),
          slug: member.slug.trim(),
          aliases: [],
        });
      }
      const knownPeopleRosterText = knownPeople
        .map((person) => `${person.name} (${person.slug})`)
        .join(settings.Newline);

      const castDrafts = [];
      for (let index = 0; index < parsedPlot.cast.length; index += 1) {
        const member = parsedPlot.cast[index];
        const cardResult = await ZetaPlotStructurer.#structureCharacterCard({
          client,
          model: normalizedModel,
          replyReserve,
          signal,
          subject: member,
          premiseContext: premise,
          roleLabel: prompts.CastRoleLabel,
          allowLorebook: true,
          knownPeopleRosterText,
          warnings,
        });
        const personEntry = knownPeople.find((person) => person.id === member.slug.trim());
        if (personEntry !== undefined) {
          personEntry.aliases = [...cardResult.aliases];
        }
        castDrafts.push({
          member,
          baseMember: basePayload.cast[index],
          aliases: cardResult.aliases,
          card: cardResult.card,
          rawReply: cardResult.rawReply,
        });
      }

      const validRoundKinds = new Set(CardEntryRules.Settings.RoundKinds);
      const wsSettings = WorldStateStore.Settings;
      const cast = [];
      for (const draft of castDrafts) {
        const lorebookEntries = [];
        const presetRelationships = [];
        if (draft.rawReply.length > settings.Zero) {
          let hasStatus = false;
          const seenRelKeys = new Set();
          for (const relTag of TagReader.read(draft.rawReply, settings.Tag.Relationship)) {
            const rawTo = typeof relTag.attributes[settings.Attr.To] === settings.StringType
              ? relTag.attributes[settings.Attr.To]
              : settings.EmptyString;
            const rawTemp = typeof relTag.attributes[settings.Attr.Temperature] === settings.StringType
              ? relTag.attributes[settings.Attr.Temperature]
              : settings.EmptyString;
            let cleanTo;
            let normalizedTarget;
            let cleanBond;
            let cleanTemperature = settings.EmptyString;
            try {
              cleanTo = CardEntryRules.checkLine(rawTo, settings.Fields.RelationshipTo, wsSettings.MaxLabelLength);
              normalizedTarget = CharacterTemplate.normalizePresetTarget(cleanTo);
              if (normalizedTarget === null) {
                throw new RangeError(CardEntryRules.Settings.Messages.AboutNeedsName);
              }
              cleanBond = CardEntryRules.checkLine(
                relTag.body,
                settings.Fields.RelationshipBond,
                wsSettings.MaxBondLength,
              );
              if (rawTemp.trim().length > settings.Zero) {
                cleanTemperature = CardEntryRules.checkLine(
                  rawTemp,
                  settings.Fields.RelationshipTemperature,
                  wsSettings.MaxTemperatureLength,
                );
              }
            } catch (error) {
              warnings.push(
                `${messages.InvalidRelationshipEntryPrefix}${draft.member.name}${settings.ColonSpace}${error.message}`,
              );
              continue;
            }
            const rawVisibility = typeof relTag.attributes[settings.Attr.Visibility] === settings.StringType
              ? relTag.attributes[settings.Attr.Visibility].trim().toLowerCase()
              : settings.EmptyString;
            let visibility = WorldStateVisibility.Hidden;
            if (rawVisibility.length > settings.Zero) {
              if (WorldStateVisibility.isValid(rawVisibility)) {
                visibility = rawVisibility;
              } else {
                warnings.push(
                  `${messages.InvalidRelationshipVisibilityPrefix}${rawVisibility}${messages.InvalidRelationshipVisibilityMiddle}${draft.member.name}${messages.InvalidRelationshipVisibilitySuffix}`,
                );
              }
            }
            ZetaPlotStructurer.#tryAppendPresetRelationship({
              memberName: draft.member.name,
              toLabel: cleanTo,
              normalizedTarget,
              bond: cleanBond,
              temperature: cleanTemperature,
              visibility,
              duplicatePrefix: messages.DuplicatePresetRelationshipPrefix,
              knownPeople,
              seenRelKeys,
              presetRelationships,
              warnings,
            });
          }
          for (const loreTag of TagReader.read(draft.rawReply, settings.Tag.Lorebook)) {
            const rawKind = typeof loreTag.attributes[settings.Attr.Kind] === settings.StringType
              ? loreTag.attributes[settings.Attr.Kind].trim().toLowerCase()
              : settings.EmptyString;
            const isLegacyRelationship = rawKind === EntryKind.Relationship;
            if (!isLegacyRelationship && !validRoundKinds.has(rawKind)) {
              warnings.push(
                `${messages.InvalidLorebookKindPrefix}${draft.member.name}${messages.InvalidLorebookKindMiddle}${rawKind}${messages.ClosingQuote}`,
              );
              continue;
            }
            const rawAbout = (isLegacyRelationship || rawKind === EntryKind.Knowledge)
              ? (typeof loreTag.attributes[settings.Attr.About] === settings.StringType
                ? loreTag.attributes[settings.Attr.About]
                : null)
              : null;

            let cleanText;
            let cleanAbout;
            let normalizedLegacyTarget = null;
            try {
              cleanText = CardEntryRules.checkText(loreTag.body);
              if (isLegacyRelationship) {
                if (rawAbout === null) {
                  throw new RangeError(CardEntryRules.Settings.Messages.AboutNeedsName);
                }
                const aboutProblem = CardEntryRules.findAboutProblem(rawAbout);
                if (aboutProblem !== null) {
                  throw new RangeError(aboutProblem);
                }
                cleanAbout = rawAbout.trim();
                normalizedLegacyTarget = CharacterTemplate.normalizePresetTarget(cleanAbout);
                if (normalizedLegacyTarget === null) {
                  throw new RangeError(CardEntryRules.Settings.Messages.AboutNeedsName);
                }
              } else {
                cleanAbout = CardEntryRules.checkAbout(rawKind, rawAbout);
              }
            } catch (error) {
              warnings.push(
                `${messages.InvalidLorebookEntryPrefix}${draft.member.name}${settings.ColonSpace}${error.message}`,
              );
              continue;
            }

            if (rawKind === EntryKind.Status) {
              if (hasStatus) {
                warnings.push(`${messages.DuplicateStatusEntryPrefix}${draft.member.name}${messages.Period}`);
                continue;
              }
              hasStatus = true;
            }

            if (isLegacyRelationship) {
              ZetaPlotStructurer.#tryAppendPresetRelationship({
                memberName: draft.member.name,
                toLabel: cleanAbout,
                normalizedTarget: normalizedLegacyTarget,
                bond: cleanText,
                temperature: settings.EmptyString,
                visibility: WorldStateVisibility.Hidden,
                duplicatePrefix: messages.DuplicateRelationshipPrefix,
                knownPeople,
                seenRelKeys,
                presetRelationships,
                warnings,
              });
              continue;
            }

            lorebookEntries.push(Object.freeze({
              kind: rawKind,
              about: cleanAbout,
              text: cleanText,
            }));
          }
        }

        const memberPresent = allPresent
          ? true
          : (castPresenceBySlug.get(draft.member.slug.trim().toLowerCase()) ?? false);
        cast.push(Object.freeze({
          ...draft.baseMember,
          aliases: draft.aliases,
          card: draft.card,
          present: memberPresent,
          lorebookEntries: Object.freeze(lorebookEntries),
          presetRelationships: Object.freeze(presetRelationships),
        }));
      }

      nextPayload.cast = Object.freeze(cast);
      nextPayload.glossary = Object.freeze(glossary);
    } else {
      const soloSystemPrompt = [
        prompts.SoloNpcSystemHeader,
        prompts.DoubleQuoteInstruction,
        ...prompts.SoloNpcSystemTags,
        prompts.SoloNpcSystemRule,
      ].join(settings.Newline);

      const takenHandles = new Set();
      const openingEncounterNpcs = [];
      for (const member of parsedPlot.cast) {
        const memberActive = allPresent
          ? true
          : (castPresenceBySlug.get(member.slug.trim().toLowerCase()) ?? false);
        const userSections = [
          `${prompts.NameLabel}${member.name}`,
          `${prompts.SlugLabel}${member.slug}`,
          `${prompts.PremiseLabel}${premise.length > 0 ? premise : settings.NoneLabel}`,
          `${prompts.DescriptionLabel}${member.description.length > 0 ? member.description : settings.NoneLabel}`,
        ];
        const npcRawReply = await ZetaPlotStructurer.#callModel({
          client,
          model: normalizedModel,
          replyReserve,
          signal,
          systemPrompt: soloSystemPrompt,
          userPrompt: userSections.join(settings.DoubleNewline),
        });

        let parsedNpc = null;
        if (npcRawReply.length > 0) {
          ZetaPlotStructurer.#collectFlagWarnings(npcRawReply, member.name, warnings);
          const npcTags = TagReader.read(npcRawReply, settings.Tag.NpcAdd);
          if (npcTags.length > 0) {
            const npcTag = npcTags[0];
            const attrs = npcTag.attributes;
            const bodyAppearance = npcTag.body.trim();
            const attrAppearance = typeof attrs[settings.Attr.Appearance] === 'string'
              ? attrs[settings.Attr.Appearance]
              : settings.EmptyString;
            parsedNpc = ZetaPlotStructurer.#sanitizeNpcRecord(
              {
                rawHandle: typeof attrs[settings.Attr.Handle] === 'string'
                  ? attrs[settings.Attr.Handle]
                  : settings.EmptyString,
                rawName: typeof attrs[settings.Attr.Name] === 'string'
                  ? attrs[settings.Attr.Name]
                  : settings.EmptyString,
                rawSpecies: typeof attrs[settings.Attr.Species] === 'string'
                  ? attrs[settings.Attr.Species]
                  : settings.EmptyString,
                rawGender: typeof attrs[settings.Attr.Gender] === 'string'
                  ? attrs[settings.Attr.Gender]
                  : settings.EmptyString,
                rawAge: typeof attrs[settings.Attr.Age] === 'string'
                  ? attrs[settings.Attr.Age]
                  : settings.EmptyString,
                rawAppearance: bodyAppearance.length > 0 ? bodyAppearance : attrAppearance,
                rawRole: typeof attrs[settings.Attr.Role] === 'string'
                  ? attrs[settings.Attr.Role]
                  : settings.EmptyString,
                rawDemeanor: typeof attrs[settings.Attr.Demeanor] === 'string'
                  ? attrs[settings.Attr.Demeanor]
                  : settings.EmptyString,
                rawStatus: typeof attrs[settings.Attr.Status] === 'string'
                  ? attrs[settings.Attr.Status]
                  : settings.EmptyString,
              },
              takenHandles,
              member.slug,
              member.name,
              warnings,
              false,
              memberActive,
            );
          }
        }

        if (parsedNpc === null) {
          warnings.push(`${messages.MissingNpcTagPrefix}${member.name}${messages.MissingNpcTagSuffix}`);
          parsedNpc = ZetaPlotStructurer.#sanitizeNpcRecord(
            {
              rawHandle: member.slug,
              rawName: member.name,
              rawAppearance: member.description,
            },
            takenHandles,
            member.slug,
            member.name,
            warnings,
            true,
            memberActive,
          );
        }
        openingEncounterNpcs.push(parsedNpc);
      }

      nextPayload.cast = Object.freeze([]);
      nextPayload.glossary = Object.freeze(glossary);
      nextPayload.openingEncounterNpcs = Object.freeze(openingEncounterNpcs);
    }

    return Object.freeze({
      wizardPayload: Object.freeze(nextPayload),
      warnings: Object.freeze(warnings),
    });
  }

  /**
   * @param {{memberName: string, toLabel: string, normalizedTarget: string, bond: string, temperature: string, visibility: string, duplicatePrefix: string, knownPeople: ReadonlyArray<object>, seenRelKeys: Set<string>, presetRelationships: Array<object>, warnings: Array<string>}} params
   * @returns {boolean}
   */
  static #tryAppendPresetRelationship({
    memberName,
    toLabel,
    normalizedTarget,
    bond,
    temperature,
    visibility,
    duplicatePrefix,
    knownPeople,
    seenRelKeys,
    presetRelationships,
    warnings,
  }) {
    const settings = ZetaPlotStructurer.Settings;
    const messages = settings.Messages;
    const entity = WorldStateEntityResolver.resolveEntity(toLabel, { characters: knownPeople });
    const pairKey = `${entity.kind}${WorldStateStore.Settings.Colon}${entity.ref}`;
    const nameKey = `${settings.NormalizedNameKeyPrefix}${normalizedTarget}`;
    if (seenRelKeys.has(pairKey) || seenRelKeys.has(nameKey)) {
      warnings.push(
        `${duplicatePrefix}${memberName}${messages.DuplicateRelationshipMiddle}${toLabel}${messages.ClosingQuote}`,
      );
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

  static {
    Object.freeze(this);
  }
}
