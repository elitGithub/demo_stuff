import { ContentGuidance } from './ContentGuidance.mjs';
import { PlayerMessageReader } from './PlayerMessageReader.mjs';
import { PrivateThoughts } from './PrivateThoughts.mjs';
import { RequestBudget } from './RequestBudget.mjs';
import { TagBlock } from './TagBlock.mjs';
import { TagReader } from './TagReader.mjs';
import { ContentRefusalError } from '../openrouter/ContentRefusalError.mjs';
import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { ImageProviderOptions } from '../openrouter/ImageProviderOptions.mjs';
import { ModelCatalog } from '../openrouter/ModelCatalog.mjs';
import { RefusalDetector } from '../openrouter/RefusalDetector.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { ScribeCategory } from '../scribe/ScribeCategory.mjs';
import { ScribeKnowledge } from '../scribe/ScribeKnowledge.mjs';
import { ScribeReplay } from '../scribe/ScribeReplay.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { AvatarImage } from '../store/AvatarImage.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CampaignVisualStyle } from '../store/CampaignVisualStyle.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { PlainObjectCheck } from '../store/PlainObjectCheck.mjs';
import { BusyLevel } from '../store/enums/BusyLevel.mjs';
import { CharacterTier } from '../store/enums/CharacterTier.mjs';
import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { SceneSetting } from '../store/enums/SceneSetting.mjs';
import { SceneType } from '../store/enums/SceneType.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';

export class SceneImageService {
  static Settings = Object.freeze({
    AllowedConstructorKeys: Object.freeze(['store', 'client', 'modelCatalog', 'scribeService']),
    AllowedDraftKeys: Object.freeze([
      'campaignId',
      'userFocus',
      'safeFraming',
      'stylePreset',
      'customStyle',
      'aspectRatio',
      'promptModelOverride',
      'signal',
    ]),
    AllowedRenderKeys: Object.freeze([
      'campaignId',
      'prompt',
      'stylePreset',
      'customStyle',
      'aspectRatio',
      'imageModel',
      'referenceCharacterIds',
      'previousSceneImageId',
      'signal',
    ]),
    MaxReferenceCharacters: 8,
    MaxReferenceAnchorChars: 110,
    MaxUserFocusChars: 500,
    MaxPremiseChars: 1200,
    MaxPreviousPromptChars: 800,
    MaxRecentTurns: 6,
    RecentTurnFetchLimit: 25,
    CharacterPageLimit: 50,
    MaxRecentTurnChars: 6000,
    DraftMaxTokens: 900,
    DraftMaxReasoningHeadroom: 1500,
    Zero: 0,
    One: 1,
    Two: 2,
    EmptyText: '',
    Space: ' ',
    LineSeparator: '\n',
    SectionSeparator: '\n\n',
    CommaSpace: ', ',
    ColonSpace: ': ',
    PipeSeparator: ' | ',
    BulletPrefix: '- ',
    OpenParen: ' (',
    CloseParen: ')',
    Period: '.',
    Ellipsis: '...',
    EncodingBase64: 'base64',
    RoleSystem: 'system',
    RoleUser: 'user',
    NoneToken: 'none',
    ParenNoneToken: '(none)',
    ReferencesSkippedModelTextOnly: 'model_text_only',
    Status: Object.freeze({
      BadRequest: 400,
      NotFound: 404,
      UnprocessableEntity: 422,
      BadGateway: 502,
    }),
    Types: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
      Boolean: 'boolean',
      Number: 'number',
    }),
    Tag: Object.freeze({
      Campaign: 'campaign',
      Scene: 'scene',
      Participants: 'participants',
      ScribeVisualFacts: 'scribe_visual_facts',
      RecentScene: 'recent_scene',
      PreviousSceneImage: 'previous_scene_image',
      UserFocus: 'user_focus',
      DepictedCharacters: 'depicted_characters',
      Camera: 'camera',
      Subjects: 'subjects',
      Setting: 'setting',
      Lighting: 'lighting',
    }),
    Labels: Object.freeze({
      ConstructorOptions: 'SceneImageService options',
      DraftOptions: 'draftPrompt options',
      RenderOptions: 'renderImage options',
      Title: 'Title',
      Premise: 'Premise',
      StyleNotes: 'Style notes',
      DayPrefix: 'Day ',
      FlashbackPrefix: 'Flashback (',
      FlashbackDefaultEra: 'Past',
      Location: 'Location',
      Setting: 'Setting',
      Busy: 'Busy',
      SceneType: 'Scene type',
      Situation: 'Situation',
      SceneFacts: 'Scene facts:',
      ActiveEncounters: 'Active encounter NPCs:',
      BackgroundCrowdPrefix: 'Background crowd / additional cast (depict as cohesive atmospheric background crowd or entourage, not individual detailed portraits): ',
      CrowdOtherSingular: 'other',
      CrowdOtherPlural: 'others',
      CurrentScene: 'Current scene',
      UnnamedNpc: 'Unnamed NPC',
      PlayerTag: 'player',
      HasAvatarTag: 'has saved avatar',
      AliasesOpen: ' (also: ',
      NarratorPrefix: '@: ',
      NpcSpecies: 'species',
      NpcGender: 'gender',
      NpcAge: 'age',
      NpcAppearance: 'appearance',
      NpcDemeanor: 'demeanor',
      NpcStatus: 'status',
      ReferencePrefix: 'Reference image ',
      ReferenceCharMatchSuffix: ' — match exact face, hair, and build.',
      ReferencePreviousShot:
        'Previous shot in this scene — preserve room architecture, lighting palette, and character outfits unless the scene description changes them.',
    }),
    VisibleCardFields: Object.freeze([
      Object.freeze({ key: CharacterCard.Field.Age, label: 'age' }),
      Object.freeze({ key: CharacterCard.Field.Height, label: 'height' }),
      Object.freeze({ key: CharacterCard.Field.Body, label: 'body' }),
      Object.freeze({ key: CharacterCard.Field.Hair, label: 'hair' }),
      Object.freeze({ key: CharacterCard.Field.Eyes, label: 'eyes' }),
      Object.freeze({ key: CharacterCard.Field.Face, label: 'face' }),
      Object.freeze({ key: CharacterCard.Field.Features, label: 'features' }),
    ]),
    ReferenceAnchorFields: Object.freeze([
      CharacterCard.Field.Hair,
      CharacterCard.Field.Eyes,
      CharacterCard.Field.Features,
    ]),
    VisualScribeCategories: new Set([
      ...ScribeCategory.Settings.Words.Fixed,
      'status',
      'appearance',
      'belonging',
      'feature',
      ...ScribeCategory.Settings.Words.Passing,
    ]),
    BaseSystemLines: Object.freeze([
      'You are a Visual Art Director translating the current roleplay moment into a single still-frame visual prompt for an image generator.',
      'Output ONLY the following 5 XML tags in exact order, with no commentary, markdown, or text outside them:',
      '<depicted_characters>Comma-separated canonical names of featured characters visibly in frame (prioritize up to 8 featured cast characters: Player and up to 7 main cast active in the latest beat or named in <user_focus>; write none for environment or prop-only shots).</depicted_characters>',
      '<camera>Shot type, angle, framing, and focal depth in one concise sentence.</camera>',
      '<subjects>Concrete visible physical appearance (hair, build, clothing, pose, expression, and left/center/right spatial placement) for every depicted character or focal object. Never rely on proper names alone.</subjects>',
      '<setting>Concrete environment, architecture, foreground and background props, and crowd density matching busyLevel and setting.</setting>',
      '<lighting>Time-of-day light sources, color temperature, weather, and atmosphere.</lighting>',
      'Rules:',
      '- Depict up to 8 featured cast characters individually with concrete visual traits; depict everyone else present (overflow cast, recurring background characters, extra NPCs, and ambient bystanders) as a cohesive background crowd or entourage without rendering individual detailed faces for them.',
      '- Never include art medium, brushwork, camera/lens brand, or negative prompts; the application appends the campaign visual style and guardrails verbatim.',
      '- Never include dialogue quotes, speech bubbles, internal thoughts, UI overlays, or readable text signs.',
      '- If <previous_scene_image> is present, keep room architecture, lighting palette, and character outfits consistent unless recent scene events changed them.',
    ]),
    SafeFramingLines: Object.freeze([
      'Safe cinematic framing (ENABLED):',
      '- Frame intimate, romantic, sensual, or violent beats cinematically so strict image-generation safety filters accept the render.',
      '- Use side angles, silhouettes, chiaroscuro shadows, partial framing, draped fabrics, splashes or mist, atmospheric close-ups, implied tension, and non-graphic combat stances.',
      '- Omit explicit nudity, anatomical detail, or graphic gore while preserving the emotional drama and visual atmosphere of the moment.',
    ]),
    DraftRepairLines: Object.freeze([
      'Your previous response did not contain valid <depicted_characters>, <camera>, <subjects>, <setting>, and <lighting> tags.',
      'Output ONLY those 5 XML tags in exact order with concrete visual descriptions and zero text outside the tags.',
    ]),
    DepictedSplitPattern: /[,;\n]+/,
    LeadingBulletPattern: /^(?:[-*\u2022]+|\d+[.)])\s*/,
    OuterQuotePattern: /^["'\u201c\u2018]+|["'\u201d\u2019]+$/g,
    TrailingParenPattern: /\s*\([^()]*\)$/,
    TrailingPunctuationPattern: /[.,;:]+$/,
    WhitespaceCharPattern: /\s/,
    TrailingWordBoundaryPattern: /\s+\S*$/,
    WhitespacePattern: /\s+/g,
    Messages: Object.freeze({
      UnknownKeyPrefix: 'Unsupported ',
      UnknownKeyJoin: ' key: ',
      InvalidStore: 'store must be a valid StoryStore instance.',
      InvalidClient: 'client must provide complete() and generateImage().',
      InvalidModelCatalog: 'modelCatalog must provide contextLength() and getModel().',
      InvalidScribeService: 'scribeService must be null or provide loadState().',
      InvalidCampaignId: 'campaignId must be a non-empty string.',
      CampaignNotFoundPrefix: 'Campaign not found: ',
      InvalidUserFocusType: 'userFocus must be null or a string.',
      InvalidUserFocusNul: 'userFocus must not contain NUL characters.',
      InvalidUserFocusLength: 'userFocus must be at most 500 characters.',
      InvalidSafeFraming: 'safeFraming must be a boolean.',
      InvalidPromptModelType: 'promptModelOverride must be null or a string.',
      InvalidPromptModelIdPrefix: 'promptModelOverride is not a valid OpenRouter model ID: ',
      ImageOnlyPromptModel: 'Prompt drafting model cannot be an image-only model.',
      PromptModelNotConfigured: 'Prompt drafting model is not configured.',
      BudgetExceededPrefix: 'Scene image prompt context exceeds budget for model ',
      InvalidDraftFormat: 'Visual director returned an invalid prompt format.',
      InvalidScenePromptEmpty: 'prompt must be a non-empty string.',
      InvalidImageModel: 'imageModel must be a non-empty OpenRouter model ID.',
      InvalidImageModelIdPrefix: 'imageModel is not a valid OpenRouter model ID: ',
      UnsupportedImageModel: 'Selected model does not support image generation.',
      InvalidReferenceIdsType: 'referenceCharacterIds must be an array of non-empty strings.',
      TooManyReferenceCharacters: 'referenceCharacterIds must contain at most 8 entries.',
      InvalidPreviousImageId: 'previousSceneImageId must be null or a non-empty string.',
      CharacterNotInCampaignPrefix: 'Character does not belong to campaign: ',
      CharacterMissingAvatarPrefix: 'Character does not have a saved avatar: ',
      PreviousImageNotInCampaignPrefix: 'Previous scene image does not belong to campaign: ',
      /**
       * @param {string} modelId
       * @param {number} limit
       * @returns {string}
       */
      exceedsModelReferenceLimit(modelId, limit) {
        return `Selected model (${modelId}) accepts at most ${limit} reference image(s). Uncheck some references and try again.`;
      },
    }),
  });

  #store;
  #client;
  #modelCatalog;
  #scribeService;

  /**
   * @param {{store: object, client: object, modelCatalog: object, scribeService?: object | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const settings = SceneImageService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    this.#assertAllowedPlainObject(options, settings.Labels.ConstructorOptions, settings.AllowedConstructorKeys);
    const {
      store,
      client,
      modelCatalog,
      scribeService = null,
    } = options;

    if (
      store === null ||
      typeof store !== types.Object ||
      Array.isArray(store) ||
      typeof store.getCampaign !== types.Function ||
      typeof store.listCharacters !== types.Function ||
      typeof store.getCharacter !== types.Function ||
      typeof store.getCharacterAvatar !== types.Function ||
      typeof store.listAllEncounterNpcs !== types.Function ||
      typeof store.listTurns !== types.Function ||
      typeof store.getLatestSceneImageForScene !== types.Function ||
      typeof store.getSceneImageFile !== types.Function ||
      typeof store.getScribeBook !== types.Function ||
      typeof store.getSettings !== types.Function
    ) {
      throw new TypeError(messages.InvalidStore);
    }
    if (
      client === null ||
      typeof client !== types.Object ||
      Array.isArray(client) ||
      typeof client.complete !== types.Function ||
      typeof client.generateImage !== types.Function
    ) {
      throw new TypeError(messages.InvalidClient);
    }
    if (
      modelCatalog === null ||
      typeof modelCatalog !== types.Object ||
      Array.isArray(modelCatalog) ||
      typeof modelCatalog.contextLength !== types.Function ||
      typeof modelCatalog.getModel !== types.Function
    ) {
      throw new TypeError(messages.InvalidModelCatalog);
    }
    if (
      scribeService !== null &&
      (
        typeof scribeService !== types.Object ||
        Array.isArray(scribeService) ||
        typeof scribeService.loadState !== types.Function
      )
    ) {
      throw new TypeError(messages.InvalidScribeService);
    }

    this.#store = store;
    this.#client = client;
    this.#modelCatalog = modelCatalog;
    this.#scribeService = scribeService;
  }

  /**
   * @param {unknown} rawText
   * @returns {Readonly<{depictedNames: ReadonlyArray<string>, camera: string, subjects: string, setting: string, lighting: string, scenePrompt: string}> | null}
   * @throws {TypeError | RangeError}
   */
  static parseDraftSections(rawText) {
    const settings = SceneImageService.Settings;
    if (typeof rawText !== settings.Types.String) {
      return null;
    }
    const tags = settings.Tag;
    const depictedTags = TagReader.read(rawText, tags.DepictedCharacters);
    const cameraTags = TagReader.read(rawText, tags.Camera);
    const subjectsTags = TagReader.read(rawText, tags.Subjects);
    const settingTags = TagReader.read(rawText, tags.Setting);
    const lightingTags = TagReader.read(rawText, tags.Lighting);

    if (
      depictedTags.length === settings.Zero ||
      cameraTags.length === settings.Zero ||
      subjectsTags.length === settings.Zero ||
      settingTags.length === settings.Zero ||
      lightingTags.length === settings.Zero
    ) {
      return null;
    }

    const rawDepicted = depictedTags[settings.Zero].body.trim();
    const camera = cameraTags[settings.Zero].body.replace(settings.WhitespacePattern, settings.Space).trim();
    const subjects = subjectsTags[settings.Zero].body.replace(settings.WhitespacePattern, settings.Space).trim();
    const setting = settingTags[settings.Zero].body.replace(settings.WhitespacePattern, settings.Space).trim();
    const lighting = lightingTags[settings.Zero].body.replace(settings.WhitespacePattern, settings.Space).trim();

    if (
      camera.length === settings.Zero ||
      setting.length === settings.Zero ||
      lighting.length === settings.Zero
    ) {
      return null;
    }

    const depictedNames = rawDepicted
      .split(settings.DepictedSplitPattern)
      .map((rawToken) => {
        let normalized = rawToken.trim();
        let previous = null;
        while (normalized !== previous) {
          previous = normalized;
          normalized = normalized
            .replace(settings.LeadingBulletPattern, settings.EmptyText)
            .replace(settings.OuterQuotePattern, settings.EmptyText)
            .trim()
            .replace(settings.TrailingPunctuationPattern, settings.EmptyText)
            .trim()
            .replace(settings.TrailingParenPattern, settings.EmptyText)
            .trim();
        }
        return normalized;
      })
      .filter((token) => {
        const lowerToken = token.toLowerCase();
        return (
          token.length > settings.Zero &&
          lowerToken !== settings.NoneToken &&
          lowerToken !== settings.ParenNoneToken
        );
      });

    if (subjects.length === settings.Zero && depictedNames.length > settings.Zero) {
      return null;
    }

    const promptSections = [camera, subjects, setting, lighting].filter(
      (sectionText) => sectionText.length > settings.Zero,
    );
    const rawScenePrompt = promptSections.join(settings.SectionSeparator);
    const scenePrompt = SceneImageService.#truncateAtWordBoundary(
      rawScenePrompt,
      AvatarImage.Settings.MaxScenePromptChars,
    );
    if (scenePrompt.length === settings.Zero) {
      return null;
    }

    return Object.freeze({
      depictedNames: Object.freeze(depictedNames),
      camera,
      subjects,
      setting,
      lighting,
      scenePrompt,
    });
  }

  /**
   * @param {{campaignId: string, userFocus?: string | null, safeFraming?: boolean, stylePreset?: string | null, customStyle?: string | null, aspectRatio?: string | null, promptModelOverride?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{scenePrompt: string, styleSuffix: string, suggestedReferenceCharacterIds: ReadonlyArray<string>, availableReferences: ReadonlyArray<Readonly<{id: string, name: string, avatarUpdatedAt: string | null}>>, previousSceneImage: object | null, promptModel: string, usage: Readonly<{promptTokens: number, completionTokens: number, costUsd: number | null}>}>>}
   * @throws {TypeError | RangeError | Error}
   */
  async draftPrompt(options = {}) {
    const settings = SceneImageService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    const labels = settings.Labels;
    const tags = settings.Tag;

    this.#assertAllowedPlainObject(options, settings.Labels.DraftOptions, settings.AllowedDraftKeys);
    const {
      campaignId,
      userFocus = settings.EmptyText,
      safeFraming = true,
      stylePreset = null,
      customStyle = null,
      aspectRatio = null,
      promptModelOverride = null,
      signal = null,
    } = options;

    if (typeof campaignId !== types.String || campaignId.trim().length === settings.Zero) {
      throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidCampaignId, RangeError);
    }
    let normalizedFocus = settings.EmptyText;
    if (userFocus !== null && userFocus !== undefined) {
      if (typeof userFocus !== types.String) {
        throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidUserFocusType, TypeError);
      }
      if (AvatarImage.Settings.NulBytePattern.test(userFocus)) {
        throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidUserFocusNul, RangeError);
      }
      normalizedFocus = userFocus.trim();
      if (normalizedFocus.length > settings.MaxUserFocusChars) {
        throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidUserFocusLength, RangeError);
      }
    }
    if (typeof safeFraming !== types.Boolean) {
      throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidSafeFraming, TypeError);
    }
    let normalizedModelOverride = null;
    if (promptModelOverride !== null && promptModelOverride !== undefined) {
      if (typeof promptModelOverride !== types.String) {
        throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidPromptModelType, TypeError);
      }
      const trimmedOverride = promptModelOverride.trim();
      if (trimmedOverride.length > settings.Zero) {
        if (!ModelCatalog.isValidModelId(trimmedOverride)) {
          throw this.#createStatusError(
            settings.Status.BadRequest,
            `${messages.InvalidPromptModelIdPrefix}${trimmedOverride}`,
            RangeError,
          );
        }
        const overrideEntry = this.#modelCatalog.getModel(trimmedOverride);
        if (overrideEntry !== null && overrideEntry.isImageOnly === true) {
          throw this.#createStatusError(settings.Status.BadRequest, messages.ImageOnlyPromptModel, RangeError);
        }
        normalizedModelOverride = trimmedOverride;
      }
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const trimmedCampaignId = campaignId.trim();
    const campaign = this.#requireCampaign(trimmedCampaignId);
    const effectiveVisualStyle = this.#resolveEffectiveVisualStyle(campaign, {
      stylePreset,
      customStyle,
      aspectRatio,
    });
    const styleSuffix = CampaignVisualStyle.resolveStyleSuffix(effectiveVisualStyle);

    const storeSettings = this.#store.getSettings();
    const resolvedModels = CampaignModelSettings.resolveForCampaign(this.#store, trimmedCampaignId, storeSettings);
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    const museSlot = slotNames.Muse;
    const rawPrimaryModel = normalizedModelOverride ?? resolvedModels.models[museSlot];
    if (typeof rawPrimaryModel !== types.String || rawPrimaryModel.trim().length === settings.Zero) {
      throw this.#createStatusError(settings.Status.BadRequest, messages.PromptModelNotConfigured, RangeError);
    }
    const primaryModel = rawPrimaryModel.trim();
    const primaryEntry = this.#modelCatalog.getModel(primaryModel);
    if (primaryEntry !== null && primaryEntry.isImageOnly === true) {
      throw this.#createStatusError(settings.Status.BadRequest, messages.ImageOnlyPromptModel, RangeError);
    }
    const primarySampling = resolvedModels.sampling[museSlot];
    const logicFallbackSlot = slotNames.LogicFallback;
    const rawFallbackModel = resolvedModels.models[logicFallbackSlot];
    const fallbackModel =
      typeof rawFallbackModel === types.String && rawFallbackModel.trim().length > settings.Zero
        ? rawFallbackModel.trim()
        : null;
    const fallbackSampling = resolvedModels.sampling[logicFallbackSlot] ??
      CampaignModelSettings.Settings.DefaultSampling[logicFallbackSlot];

    const nonArchivedCharacters = [];
    let afterCursor = null;
    while (true) {
      const page = this.#store.listCharacters(trimmedCampaignId, {
        includeArchived: false,
        limit: settings.CharacterPageLimit,
        after: afterCursor,
      });
      nonArchivedCharacters.push(...page.items);
      if (page.nextCursor === null) {
        break;
      }
      afterCursor = page.nextCursor;
    }
    const charactersById = new Map(nonArchivedCharacters.map((character) => [character.id, character]));

    const sceneState = campaign.sceneState !== null && typeof campaign.sceneState === types.Object
      ? campaign.sceneState
      : null;
    const activeFlashback = sceneState !== null &&
      sceneState.flashback !== null &&
      sceneState.flashback !== undefined &&
      typeof sceneState.flashback === types.Object
      ? sceneState.flashback
      : null;
    const activeFlashbackId = activeFlashback !== null &&
      typeof activeFlashback.id === types.String &&
      activeFlashback.id.trim().length > settings.Zero
      ? activeFlashback.id.trim()
      : null;
    const sceneNumber = sceneState !== null &&
      Number.isInteger(sceneState.sceneNumber) &&
      sceneState.sceneNumber >= settings.One
      ? sceneState.sceneNumber
      : settings.One;
    const remoteIdSet = new Set(Array.isArray(sceneState?.remoteIds) ? sceneState.remoteIds : []);

    const presentCharacters = [];
    const seenPresentIds = new Set();
    if (Array.isArray(sceneState?.presentIds)) {
      for (const characterId of sceneState.presentIds) {
        const character = charactersById.get(characterId);
        if (character !== undefined && !seenPresentIds.has(character.id)) {
          seenPresentIds.add(character.id);
          presentCharacters.push(character);
        }
      }
    }
    const playerCharacter = typeof campaign.playerCharacterId === types.String &&
      campaign.playerCharacterId.length > settings.Zero
      ? charactersById.get(campaign.playerCharacterId) ?? null
      : null;
    if (
      activeFlashback === null &&
      playerCharacter !== null &&
      !seenPresentIds.has(playerCharacter.id) &&
      !remoteIdSet.has(playerCharacter.id)
    ) {
      seenPresentIds.add(playerCharacter.id);
      presentCharacters.push(playerCharacter);
    }

    /**
     * @param {object} character
     * @returns {boolean}
     */
    const isPlayerCharacter = (character) =>
      character.id === campaign.playerCharacterId || character.isPlayer === true;
    const playerPresent = [];
    const mainPresent = [];
    const recurringPresent = [];
    for (const character of presentCharacters) {
      if (isPlayerCharacter(character)) {
        playerPresent.push(character);
      } else if (character.tier === CharacterTier.Recurring) {
        recurringPresent.push(character);
      } else {
        mainPresent.push(character);
      }
    }
    const orderedFeaturedCandidates = [...playerPresent, ...mainPresent, ...recurringPresent];
    const featuredCharacters = orderedFeaturedCandidates.slice(settings.Zero, settings.MaxReferenceCharacters);
    const crowdCharacters = orderedFeaturedCandidates.slice(settings.MaxReferenceCharacters);

    const activeNpcs = this.#store
      .listAllEncounterNpcs(trimmedCampaignId)
      .filter((npc) => npc !== null && typeof npc === types.Object && npc.presence === EncounterNpcPresence.Active);
    const remainingNpcSlots = Math.max(settings.Zero, settings.MaxReferenceCharacters - featuredCharacters.length);
    const featuredActiveNpcs = activeNpcs.slice(settings.Zero, remainingNpcSlots);
    const overflowActiveNpcs = activeNpcs.slice(remainingNpcSlots);

    const recentTurnsDesc = this.#store.listTurns(trimmedCampaignId, {
      limit: settings.RecentTurnFetchLimit,
    }).items;
    const timelineTurnsDesc = activeFlashbackId !== null
      ? recentTurnsDesc.filter((turn) => turn.flashbackId === activeFlashbackId)
      : recentTurnsDesc.filter((turn) => turn.flashbackId === null || turn.flashbackId === undefined);
    const latestTurnWithSituation = timelineTurnsDesc.find((turn) => {
      return (
        turn.sceneNumber === sceneNumber &&
        turn.directorPlan !== null &&
        typeof turn.directorPlan === types.Object &&
        typeof turn.directorPlan.situation === types.String &&
        turn.directorPlan.situation.trim().length > settings.Zero
      );
    }) ?? null;
    const latestSituation = latestTurnWithSituation !== null
      ? latestTurnWithSituation.directorPlan.situation.trim()
      : settings.EmptyText;

    const currentSceneTurns = timelineTurnsDesc
      .filter((turn) => turn.sceneNumber === sceneNumber)
      .slice(settings.Zero, settings.MaxRecentTurns)
      .reverse();

    const formattedTurnEntries = [];
    for (const turn of currentSceneTurns) {
      if (!Array.isArray(turn.beats)) {
        continue;
      }
      const beatLines = [];
      for (const beat of turn.beats) {
        if (PlayerMessageReader.isAwayStoredBeat(turn, beat)) {
          continue;
        }
        const visibleText = PrivateThoughts.forBeat(beat, turn.role).trim();
        if (visibleText.length === settings.Zero) {
          continue;
        }
        if (beat.speakerType === SpeakerType.Narrator) {
          beatLines.push(`${labels.NarratorPrefix}${visibleText}`);
        } else {
          const fallbackName = typeof beat.characterId === types.String
            ? charactersById.get(beat.characterId)?.name ?? settings.EmptyText
            : settings.EmptyText;
          const speakerName = typeof beat.speakerName === types.String && beat.speakerName.trim().length > settings.Zero
            ? beat.speakerName.trim()
            : fallbackName;
          const linePrefix = speakerName.length > settings.Zero
            ? `${speakerName}${settings.ColonSpace}`
            : settings.EmptyText;
          beatLines.push(`${linePrefix}${visibleText}`);
        }
      }
      if (beatLines.length > settings.Zero) {
        formattedTurnEntries.push(beatLines.join(settings.LineSeparator));
      }
    }

    const cappedTurnEntries = [];
    let usedTurnChars = settings.Zero;
    for (let turnIndex = formattedTurnEntries.length - settings.One; turnIndex >= settings.Zero; turnIndex -= settings.One) {
      const entryText = formattedTurnEntries[turnIndex];
      const separatorCost = cappedTurnEntries.length > settings.Zero ? settings.SectionSeparator.length : settings.Zero;
      if (usedTurnChars + separatorCost + entryText.length <= settings.MaxRecentTurnChars) {
        cappedTurnEntries.unshift(entryText);
        usedTurnChars += separatorCost + entryText.length;
      } else if (cappedTurnEntries.length === settings.Zero) {
        cappedTurnEntries.unshift(this.#truncateText(entryText, settings.MaxRecentTurnChars));
        break;
      } else {
        break;
      }
    }

    const scribeVisualLines = [];
    if (this.#scribeService !== null && this.#store.getScribeBook(trimmedCampaignId) !== null) {
      const loadedScribe = this.#scribeService.loadState(trimmedCampaignId);
      const scribeState = loadedScribe?.state ?? null;
      if (scribeState !== null && Array.isArray(scribeState.facts)) {
        const presentSubjectNames = new Map();
        for (const character of featuredCharacters) {
          if (typeof character.scribeSubjectId === types.String && character.scribeSubjectId.trim().length > settings.Zero) {
            const survivorId = ScribeKnowledge.survivor(scribeState, character.scribeSubjectId.trim());
            presentSubjectNames.set(survivorId, character.name);
          }
        }
        if (presentSubjectNames.size > settings.Zero) {
          for (const fact of scribeState.facts) {
            if (fact === null || typeof fact !== types.Object) {
              continue;
            }
            if (fact.status !== ScribeReplay.Status.InForce || fact.hidden === true) {
              continue;
            }
            if (!settings.VisualScribeCategories.has(fact.category)) {
              continue;
            }
            const factSubjectId = ScribeKnowledge.survivor(scribeState, fact.subject);
            const subjectDisplayName = presentSubjectNames.get(factSubjectId);
            if (subjectDisplayName === undefined) {
              continue;
            }
            if (ScribeKnowledge.audience(scribeState, fact) !== ScribeKnowledge.Everyone) {
              continue;
            }
            const displayText = ScribeCategory.displayValue(fact).trim();
            if (displayText.length > settings.Zero) {
              scribeVisualLines.push(
                `${settings.BulletPrefix}${subjectDisplayName}${settings.OpenParen}${fact.category}${settings.CloseParen}${settings.ColonSpace}${displayText}`,
              );
            }
          }
        }
      }
    }

    const previousSceneImage = this.#store.getLatestSceneImageForScene(trimmedCampaignId, sceneNumber);

    const campaignLines = [];
    if (typeof campaign.title === types.String && campaign.title.trim().length > settings.Zero) {
      campaignLines.push(`${labels.Title}${settings.ColonSpace}${campaign.title.trim()}`);
    }
    if (typeof campaign.premise === types.String && campaign.premise.trim().length > settings.Zero) {
      campaignLines.push(
        `${labels.Premise}${settings.ColonSpace}${this.#truncateText(campaign.premise.trim(), settings.MaxPremiseChars)}`,
      );
    }
    if (typeof campaign.styleNotes === types.String && campaign.styleNotes.trim().length > settings.Zero) {
      campaignLines.push(`${labels.StyleNotes}${settings.ColonSpace}${campaign.styleNotes.trim()}`);
    }

    const sceneLines = [];
    if (sceneState !== null) {
      if (activeFlashback !== null) {
        const rawEraLabel = typeof activeFlashback.eraLabel === types.String
          ? activeFlashback.eraLabel.trim()
          : settings.EmptyText;
        const eraLabel = rawEraLabel.length > settings.Zero ? rawEraLabel : labels.FlashbackDefaultEra;
        sceneLines.push(`${labels.FlashbackPrefix}${eraLabel}${settings.CloseParen}`);
      } else {
        const dayNumber = Number.isInteger(sceneState.day) && sceneState.day >= settings.One
          ? sceneState.day
          : settings.One;
        const dayOfWeekPart = typeof sceneState.dayOfWeek === types.String && sceneState.dayOfWeek.trim().length > settings.Zero
          ? `${settings.OpenParen}${sceneState.dayOfWeek.trim()}${settings.CloseParen}`
          : settings.EmptyText;
        const timeLabelPart = typeof sceneState.timeLabel === types.String && sceneState.timeLabel.trim().length > settings.Zero
          ? `${settings.CommaSpace}${sceneState.timeLabel.trim()}`
          : settings.EmptyText;
        sceneLines.push(`${labels.DayPrefix}${dayNumber}${dayOfWeekPart}${timeLabelPart}`);
      }

      const locationText = typeof sceneState.location === types.String && sceneState.location.trim().length > settings.Zero
        ? sceneState.location.trim()
        : labels.CurrentScene;
      sceneLines.push(`${labels.Location}${settings.ColonSpace}${locationText}`);

      if (typeof sceneState.setting === types.String && SceneSetting.AllValues.includes(sceneState.setting)) {
        sceneLines.push(`${labels.Setting}${settings.ColonSpace}${SceneSetting.label(sceneState.setting)}`);
      }
      if (typeof sceneState.busyLevel === types.String && BusyLevel.AllValues.includes(sceneState.busyLevel)) {
        sceneLines.push(`${labels.Busy}${settings.ColonSpace}${BusyLevel.label(sceneState.busyLevel)}`);
      }
      if (sceneState.sceneType === SceneType.Public || sceneState.sceneType === SceneType.Private) {
        sceneLines.push(`${labels.SceneType}${settings.ColonSpace}${SceneType.label(sceneState.sceneType)}`);
      }
      if (latestSituation.length > settings.Zero) {
        sceneLines.push(`${labels.Situation}${settings.ColonSpace}${latestSituation}`);
      }
      if (Array.isArray(sceneState.facts)) {
        const factLines = sceneState.facts
          .filter((fact) => {
            return (
              fact !== null &&
              typeof fact === types.Object &&
              typeof fact.key === types.String &&
              typeof fact.text === types.String &&
              fact.key.trim().length > settings.Zero &&
              fact.text.trim().length > settings.Zero
            );
          })
          .map((fact) => `${settings.BulletPrefix}${fact.key.trim()}${settings.ColonSpace}${fact.text.trim()}`);
        if (factLines.length > settings.Zero) {
          sceneLines.push(labels.SceneFacts, ...factLines);
        }
      }
    } else if (latestSituation.length > settings.Zero) {
      sceneLines.push(`${labels.Situation}${settings.ColonSpace}${latestSituation}`);
    }

    const participantLines = [];
    for (const character of featuredCharacters) {
      const aliases = Array.isArray(character.aliases)
        ? character.aliases
            .filter((alias) => typeof alias === types.String && alias.trim().length > settings.Zero)
            .map((alias) => alias.trim())
        : [];
      const aliasSuffix = aliases.length > settings.Zero
        ? `${labels.AliasesOpen}${aliases.join(settings.CommaSpace)}${settings.CloseParen}`
        : settings.EmptyText;
      const tagsList = [];
      if (isPlayerCharacter(character)) {
        tagsList.push(labels.PlayerTag);
      }
      if (character.hasAvatar === true) {
        tagsList.push(labels.HasAvatarTag);
      }
      const card = character.card !== null && typeof character.card === types.Object ? character.card : {};
      const detailParts = [...tagsList];
      for (const fieldDef of settings.VisibleCardFields) {
        const rawValue = card[fieldDef.key];
        if (this.#isNonEmptyVisibleField(rawValue)) {
          detailParts.push(`${fieldDef.label}${settings.ColonSpace}${rawValue.trim()}`);
        }
      }
      const header = `${settings.BulletPrefix}${character.name}${aliasSuffix}`;
      participantLines.push(
        detailParts.length > settings.Zero
          ? `${header}${settings.PipeSeparator}${detailParts.join(settings.PipeSeparator)}`
          : header,
      );
    }

    /**
     * @param {object} npc
     * @returns {string}
     */
    const resolveNpcDisplayName = (npc) => {
      if (typeof npc.name === types.String && npc.name.trim().length > settings.Zero) {
        return npc.name.trim();
      }
      if (typeof npc.handle === types.String && npc.handle.trim().length > settings.Zero) {
        return npc.handle.trim();
      }
      return labels.UnnamedNpc;
    };

    if (featuredActiveNpcs.length > settings.Zero) {
      const npcLines = featuredActiveNpcs.map((npc) => {
        const displayName = resolveNpcDisplayName(npc);
        const npcFields = [
          [labels.NpcSpecies, npc.species],
          [labels.NpcGender, npc.gender],
          [labels.NpcAge, npc.age],
          [labels.NpcAppearance, npc.appearance],
          [labels.NpcDemeanor, npc.demeanor],
          [labels.NpcStatus, npc.status],
        ];
        const details = npcFields
          .filter(([, fieldValue]) => typeof fieldValue === types.String && fieldValue.trim().length > settings.Zero)
          .map(([fieldLabel, fieldValue]) => `${fieldLabel}${settings.ColonSpace}${fieldValue.trim()}`);
        return details.length > settings.Zero
          ? `${settings.BulletPrefix}${displayName}${settings.PipeSeparator}${details.join(settings.PipeSeparator)}`
          : `${settings.BulletPrefix}${displayName}`;
      });
      participantLines.push(labels.ActiveEncounters, ...npcLines);
    }

    if (crowdCharacters.length > settings.Zero || overflowActiveNpcs.length > settings.Zero) {
      const crowdNames = [
        ...crowdCharacters.map((character) => character.name),
        ...overflowActiveNpcs.map((npc) => resolveNpcDisplayName(npc)),
      ];
      const crowdWord = crowdNames.length === settings.One
        ? labels.CrowdOtherSingular
        : labels.CrowdOtherPlural;
      participantLines.push(
        `${labels.BackgroundCrowdPrefix}${crowdNames.length}${settings.Space}${crowdWord}${settings.OpenParen}${crowdNames.join(settings.CommaSpace)}${settings.CloseParen}`,
      );
    }

    const previousPromptLines = previousSceneImage !== null &&
      typeof previousSceneImage.prompt === types.String &&
      previousSceneImage.prompt.trim().length > settings.Zero
      ? TagBlock.wrapTextIfAny(
          tags.PreviousSceneImage,
          this.#truncateText(previousSceneImage.prompt.trim(), settings.MaxPreviousPromptChars),
        )
      : [];

    /**
     * @param {ReadonlyArray<string>} recentSlice
     * @returns {string}
     */
    const buildUserPrompt = (recentSlice) => {
      const blocks = [
        ...TagBlock.wrapIfAny(tags.Campaign, campaignLines),
        ...TagBlock.wrapIfAny(tags.Scene, sceneLines),
        ...TagBlock.wrapIfAny(tags.Participants, participantLines),
        ...TagBlock.wrapIfAny(tags.ScribeVisualFacts, scribeVisualLines),
        ...TagBlock.wrapIfAny(tags.RecentScene, recentSlice),
        ...previousPromptLines,
        ...TagBlock.wrapTextIfAny(tags.UserFocus, normalizedFocus),
      ];
      return blocks.join(settings.SectionSeparator);
    };

    const baseSystemPrompt = [
      ...settings.BaseSystemLines,
      ...(safeFraming ? settings.SafeFramingLines : []),
      ...ContentGuidance.logicLines(),
    ].join(settings.LineSeparator);

    const refusalPolicy = RefusalPolicy.isValid(campaign.refusalPolicy)
      ? campaign.refusalPolicy
      : RefusalPolicy.Default;

    const routed = await RefusalRouter.run({
      policy: refusalPolicy,
      primaryModel,
      primarySampling,
      fallbackModel,
      fallbackSampling,
      expectXmlTags: true,
      stage: SpendStage.Muse,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const attemptSystemPrompt = ContentGuidance.withLogicRetry(baseSystemPrompt, nonExplicit);
        const contextLength = this.#modelCatalog.contextLength(attemptModel);
        const charsPerToken = RequestBudget.charsPerToken({ store: this.#store, model: attemptModel });
        const attemptBudget = RequestBudget.create({
          contextLength,
          replyReserve: settings.DraftMaxTokens,
          charsPerToken,
        });
        const systemTokens = attemptBudget.estimate(attemptSystemPrompt);
        const mandatoryPrompt = buildUserPrompt([]);
        if (!attemptBudget.fits(systemTokens, mandatoryPrompt)) {
          throw this.#createStatusError(
            settings.Status.BadRequest,
            `${messages.BudgetExceededPrefix}${attemptModel}${settings.Period}`,
            RangeError,
          );
        }
        const keptRecent = [];
        for (let entryIndex = cappedTurnEntries.length - settings.One; entryIndex >= settings.Zero; entryIndex -= settings.One) {
          const candidateSlice = [cappedTurnEntries[entryIndex], ...keptRecent];
          if (attemptBudget.fits(systemTokens, buildUserPrompt(candidateSlice))) {
            keptRecent.unshift(cappedTurnEntries[entryIndex]);
          } else {
            break;
          }
        }
        const attemptUserPrompt = buildUserPrompt(keptRecent);
        const attemptCompletion = await this.#client.complete({
          model: attemptModel,
          messages: [
            { role: settings.RoleSystem, content: attemptSystemPrompt },
            { role: settings.RoleUser, content: attemptUserPrompt },
          ],
          temperature: attemptSampling.temperature,
          minP: attemptSampling.minP,
          frequencyPenalty: attemptSampling.frequencyPenalty,
          presencePenalty: attemptSampling.presencePenalty,
          reasoning: attemptSampling.reasoning,
          maxTokens: settings.DraftMaxTokens,
          maxReasoningHeadroom: settings.DraftMaxReasoningHeadroom,
          stage: SpendStage.Muse,
          campaignId: trimmedCampaignId,
          logContext: Object.freeze({
            action: action ?? ReplyLogAction.DraftScenePrompt,
            campaignTitle: campaign.title,
          }),
          signal,
        });
        return {
          ...attemptCompletion,
          systemPrompt: attemptSystemPrompt,
          userPrompt: attemptUserPrompt,
          budget: attemptBudget,
        };
      },
    });

    let totalPromptTokens = routed.result.usage?.promptTokens ?? settings.Zero;
    let totalCompletionTokens = routed.result.usage?.completionTokens ?? settings.Zero;
    let totalCostUsd = typeof routed.result.usage?.costUsd === types.Number
      ? routed.result.usage.costUsd
      : null;

    let parsed = SceneImageService.parseDraftSections(routed.result.text);
    if (parsed === null) {
      const repairResult = await FormatRepair.run({
        client: this.#client,
        model: routed.finalModel,
        systemPrompt: routed.result.systemPrompt,
        originalUserPrompt: routed.result.userPrompt,
        invalidOutput: routed.result.text,
        repairInstructions: settings.DraftRepairLines,
        budget: routed.result.budget,
        sampling: routed.finalSampling,
        maxTokens: settings.DraftMaxTokens,
        maxReasoningHeadroom: settings.DraftMaxReasoningHeadroom,
        stage: SpendStage.Muse,
        campaignId: trimmedCampaignId,
        logContext: Object.freeze({
          action: ReplyLogAction.DraftScenePromptRepair,
          campaignTitle: campaign.title,
        }),
        signal,
      });
      if (repairResult.completion !== null) {
        totalPromptTokens += repairResult.completion.usage?.promptTokens ?? settings.Zero;
        totalCompletionTokens += repairResult.completion.usage?.completionTokens ?? settings.Zero;
        if (typeof repairResult.completion.usage?.costUsd === types.Number) {
          totalCostUsd = (totalCostUsd ?? settings.Zero) + repairResult.completion.usage.costUsd;
        }
        const repairDetection = RefusalDetector.detect({
          text: repairResult.completion.text,
          refusalText: repairResult.completion.refusal,
          finishReason: repairResult.completion.finishReason,
          expectXmlTags: true,
        });
        if (repairResult.completion.refused === true || repairDetection.refused) {
          const repairRefusalError = new ContentRefusalError({
            stage: SpendStage.Muse,
            reason: repairDetection.refused
              ? repairDetection.reason
              : RefusalDetector.Settings.Reason.ApiRefusalField,
            attemptedModels: [routed.finalModel],
            spendIds: typeof repairResult.completion.spendId === types.String
              ? [repairResult.completion.spendId]
              : [],
          });
          repairRefusalError.statusCode = settings.Status.UnprocessableEntity;
          throw repairRefusalError;
        }
        parsed = SceneImageService.parseDraftSections(repairResult.completion.text);
      }
    }

    if (parsed === null) {
      throw this.#createStatusError(settings.Status.BadGateway, messages.InvalidDraftFormat, Error);
    }

    const availableReferences = [...presentCharacters]
      .filter((character) => character.hasAvatar === true)
      .sort((firstCharacter, secondCharacter) => {
        const firstRank = isPlayerCharacter(firstCharacter)
          ? settings.Zero
          : (firstCharacter.tier === CharacterTier.Recurring ? settings.Two : settings.One);
        const secondRank = isPlayerCharacter(secondCharacter)
          ? settings.Zero
          : (secondCharacter.tier === CharacterTier.Recurring ? settings.Two : settings.One);
        if (firstRank !== secondRank) {
          return firstRank - secondRank;
        }
        return firstCharacter.name.localeCompare(secondCharacter.name);
      })
      .map((character) => Object.freeze({
        id: character.id,
        name: character.name,
        avatarUpdatedAt: character.avatarUpdatedAt ?? null,
      }));

    const suggestedReferenceCharacterIds = [];
    const seenSuggestedIds = new Set();
    for (const rawDepictedName of parsed.depictedNames) {
      if (suggestedReferenceCharacterIds.length >= settings.MaxReferenceCharacters) {
        break;
      }
      const lowerTarget = rawDepictedName.toLowerCase();
      let matchedCharacter = orderedFeaturedCandidates.find(
        (character) => character.name.trim().toLowerCase() === lowerTarget,
      ) ?? null;
      if (matchedCharacter === null) {
        matchedCharacter = orderedFeaturedCandidates.find((character) => {
          return Array.isArray(character.aliases) && character.aliases.some(
            (alias) => typeof alias === types.String && alias.trim().toLowerCase() === lowerTarget,
          );
        }) ?? null;
      }
      if (
        matchedCharacter !== null &&
        matchedCharacter.hasAvatar === true &&
        !seenSuggestedIds.has(matchedCharacter.id)
      ) {
        seenSuggestedIds.add(matchedCharacter.id);
        suggestedReferenceCharacterIds.push(matchedCharacter.id);
      }
    }

    return Object.freeze({
      scenePrompt: parsed.scenePrompt,
      styleSuffix,
      suggestedReferenceCharacterIds: Object.freeze(suggestedReferenceCharacterIds),
      availableReferences: Object.freeze(availableReferences),
      previousSceneImage,
      promptModel: routed.finalModel,
      usage: Object.freeze({
        promptTokens: totalPromptTokens,
        completionTokens: totalCompletionTokens,
        costUsd: totalCostUsd,
      }),
    });
  }

  /**
   * @param {{campaignId: string, prompt: string, stylePreset?: string | null, customStyle?: string | null, aspectRatio?: string | null, imageModel: string, referenceCharacterIds?: ReadonlyArray<string>, previousSceneImageId?: string | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{mimeType: string, dataBase64: string, byteLength: number, model: string, finalPrompt: string, appliedReferenceCharacterIds: ReadonlyArray<string>, usedPreviousSceneImageId: string | null, referencesSkippedReason: string | null, modelCapabilityUnknown: boolean, usage: Readonly<{promptTokens: number, completionTokens: number, costUsd: number | null}>}>>}
   * @throws {TypeError | RangeError | Error}
   */
  async renderImage(options = {}) {
    const settings = SceneImageService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    const labels = settings.Labels;

    this.#assertAllowedPlainObject(options, settings.Labels.RenderOptions, settings.AllowedRenderKeys);
    const {
      campaignId,
      prompt,
      stylePreset = null,
      customStyle = null,
      aspectRatio = null,
      imageModel,
      referenceCharacterIds = [],
      previousSceneImageId = null,
      signal = null,
    } = options;

    if (typeof campaignId !== types.String || campaignId.trim().length === settings.Zero) {
      throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidCampaignId, RangeError);
    }
    const normalizedPrompt = AvatarImage.normalizePrompt(prompt, {
      maxChars: AvatarImage.Settings.MaxScenePromptChars,
    });
    if (normalizedPrompt.length === settings.Zero) {
      throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidScenePromptEmpty, RangeError);
    }
    if (typeof imageModel !== types.String || imageModel.trim().length === settings.Zero) {
      throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidImageModel, RangeError);
    }
    const normalizedImageModel = imageModel.trim();
    if (!ModelCatalog.isValidModelId(normalizedImageModel)) {
      throw this.#createStatusError(
        settings.Status.BadRequest,
        `${messages.InvalidImageModelIdPrefix}${normalizedImageModel}`,
        RangeError,
      );
    }
    if (!Array.isArray(referenceCharacterIds)) {
      throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidReferenceIdsType, TypeError);
    }
    const uniqueRefIds = [];
    const seenRefIds = new Set();
    for (const rawCharId of referenceCharacterIds) {
      if (typeof rawCharId !== types.String || rawCharId.trim().length === settings.Zero) {
        throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidReferenceIdsType, RangeError);
      }
      const trimmedCharId = rawCharId.trim();
      if (!seenRefIds.has(trimmedCharId)) {
        seenRefIds.add(trimmedCharId);
        uniqueRefIds.push(trimmedCharId);
      }
    }
    if (uniqueRefIds.length > settings.MaxReferenceCharacters) {
      throw this.#createStatusError(settings.Status.BadRequest, messages.TooManyReferenceCharacters, RangeError);
    }
    let normalizedPreviousId = null;
    if (previousSceneImageId !== null && previousSceneImageId !== undefined) {
      if (typeof previousSceneImageId !== types.String) {
        throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidPreviousImageId, TypeError);
      }
      const trimmedPrevId = previousSceneImageId.trim();
      if (trimmedPrevId.length === settings.Zero) {
        throw this.#createStatusError(settings.Status.BadRequest, messages.InvalidPreviousImageId, RangeError);
      }
      normalizedPreviousId = trimmedPrevId;
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const trimmedCampaignId = campaignId.trim();
    const campaign = this.#requireCampaign(trimmedCampaignId);
    const effectiveVisualStyle = this.#resolveEffectiveVisualStyle(campaign, {
      stylePreset,
      customStyle,
      aspectRatio,
    });
    const styleSuffix = CampaignVisualStyle.resolveStyleSuffix(effectiveVisualStyle);

    const catalogEntry = this.#modelCatalog.getModel(normalizedImageModel);
    if (catalogEntry !== null && !catalogEntry.supportsImageOutput) {
      throw this.#createStatusError(settings.Status.BadRequest, messages.UnsupportedImageModel, RangeError);
    }

    const validatedCharacters = [];
    for (const refCharId of uniqueRefIds) {
      const character = this.#store.getCharacter(trimmedCampaignId, refCharId);
      if (character === null) {
        throw this.#createStatusError(
          settings.Status.BadRequest,
          `${messages.CharacterNotInCampaignPrefix}${refCharId}`,
          RangeError,
        );
      }
      const avatar = this.#store.getCharacterAvatar(trimmedCampaignId, refCharId);
      if (avatar === null) {
        throw this.#createStatusError(
          settings.Status.BadRequest,
          `${messages.CharacterMissingAvatarPrefix}${refCharId}`,
          RangeError,
        );
      }
      validatedCharacters.push({ character, avatar });
    }

    let previousSceneFile = null;
    if (normalizedPreviousId !== null) {
      previousSceneFile = this.#store.getSceneImageFile(trimmedCampaignId, normalizedPreviousId);
      if (previousSceneFile === null) {
        throw this.#createStatusError(
          settings.Status.BadRequest,
          `${messages.PreviousImageNotInCampaignPrefix}${normalizedPreviousId}`,
          RangeError,
        );
      }
    }

    const modelCapabilityUnknown = catalogEntry === null;
    const isTextOnlyInput = catalogEntry !== null && !catalogEntry.supportsImageInput;
    const modelMaxReferences = catalogEntry !== null && Number.isInteger(catalogEntry.maxReferenceImages)
      ? catalogEntry.maxReferenceImages
      : null;
    const totalRequestedReferences = validatedCharacters.length + (previousSceneFile !== null ? settings.One : settings.Zero);
    if (
      !isTextOnlyInput &&
      modelMaxReferences !== null &&
      modelMaxReferences > settings.Zero &&
      totalRequestedReferences > modelMaxReferences
    ) {
      throw this.#createStatusError(
        settings.Status.BadRequest,
        messages.exceedsModelReferenceLimit(normalizedImageModel, modelMaxReferences),
        RangeError,
      );
    }
    const hasRequestedReferences = validatedCharacters.length > settings.Zero || previousSceneFile !== null;
    const referencesSkippedReason = isTextOnlyInput && hasRequestedReferences
      ? settings.ReferencesSkippedModelTextOnly
      : null;

    const referenceImages = [];
    const legendLines = [];
    const appliedReferenceCharacterIds = [];
    let appliedPreviousSceneImageId = null;

    if (!isTextOnlyInput) {
      for (const entry of validatedCharacters) {
        const refNumber = referenceImages.length + settings.One;
        const card = entry.character.card !== null && typeof entry.character.card === types.Object
          ? entry.character.card
          : {};
        const anchorTraits = [];
        for (const fieldKey of settings.ReferenceAnchorFields) {
          const rawValue = card[fieldKey];
          if (this.#isNonEmptyVisibleField(rawValue)) {
            anchorTraits.push(rawValue.trim());
          }
        }
        const joinedAnchor = anchorTraits.join(settings.CommaSpace);
        const clampedAnchor = SceneImageService.#truncateAtWordBoundary(
          joinedAnchor,
          settings.MaxReferenceAnchorChars,
        ).replace(settings.TrailingPunctuationPattern, settings.EmptyText).trimEnd();
        const anchorSuffix = clampedAnchor.length > settings.Zero
          ? `${settings.OpenParen}${clampedAnchor}${settings.CloseParen}`
          : settings.EmptyText;
        legendLines.push(
          `${labels.ReferencePrefix}${refNumber}${settings.ColonSpace}${entry.character.name}${anchorSuffix}${labels.ReferenceCharMatchSuffix}`,
        );
        referenceImages.push({
          mimeType: entry.avatar.mimeType,
          dataBase64: entry.avatar.imageBlob.toString(settings.EncodingBase64),
        });
        appliedReferenceCharacterIds.push(entry.character.id);
      }

      if (previousSceneFile !== null) {
        const refNumber = referenceImages.length + settings.One;
        legendLines.push(`${labels.ReferencePrefix}${refNumber}${settings.ColonSpace}${labels.ReferencePreviousShot}`);
        referenceImages.push({
          mimeType: previousSceneFile.mimeType,
          dataBase64: previousSceneFile.imageBlob.toString(settings.EncodingBase64),
        });
        appliedPreviousSceneImageId = previousSceneFile.id;
      }
    }

    const referenceLegend = legendLines.join(settings.LineSeparator);
    const finalPrompt = CampaignVisualStyle.composeFinalPrompt({
      referenceLegend,
      scenePrompt: normalizedPrompt,
      styleSuffix,
      maxChars: AvatarImage.Settings.MaxScenePromptChars,
    });

    const providerOptions = ImageProviderOptions.resolve({
      settings: this.#store.getSettings(),
      catalogEntry,
    });
    const generated = await this.#client.generateImage({
      model: normalizedImageModel,
      prompt: finalPrompt,
      aspectRatio: effectiveVisualStyle.aspectRatio,
      referenceImages,
      providerOptions,
      maxPromptChars: AvatarImage.Settings.MaxScenePromptChars,
      campaignId: trimmedCampaignId,
      signal,
      logContext: Object.freeze({
        action: ReplyLogAction.GenerateSceneImage,
        campaignTitle: campaign.title,
      }),
    });

    return Object.freeze({
      mimeType: generated.mimeType,
      dataBase64: generated.dataBase64,
      byteLength: generated.byteLength,
      model: generated.model,
      finalPrompt,
      appliedReferenceCharacterIds: Object.freeze(appliedReferenceCharacterIds),
      usedPreviousSceneImageId: appliedPreviousSceneImageId,
      referencesSkippedReason,
      modelCapabilityUnknown,
      usage: generated.usage,
    });
  }

  /**
   * @param {unknown} value
   * @param {string} label
   * @param {ReadonlyArray<string>} allowedKeys
   * @returns {void}
   * @throws {TypeError}
   */
  #assertAllowedPlainObject(value, label, allowedKeys) {
    const messages = SceneImageService.Settings.Messages;
    PlainObjectCheck.assert(value, label);
    const allowedSet = new Set(allowedKeys);
    for (const key of Object.keys(value)) {
      if (!allowedSet.has(key)) {
        throw new TypeError(`${messages.UnknownKeyPrefix}${label}${messages.UnknownKeyJoin}${key}`);
      }
    }
  }

  /**
   * @param {string} campaignId
   * @returns {object}
   * @throws {Error}
   */
  #requireCampaign(campaignId) {
    const settings = SceneImageService.Settings;
    const campaign = this.#store.getCampaign(campaignId);
    if (campaign === null) {
      throw this.#createStatusError(
        settings.Status.NotFound,
        `${settings.Messages.CampaignNotFoundPrefix}${campaignId}`,
        Error,
      );
    }
    return campaign;
  }

  /**
   * @param {object} campaign
   * @param {{stylePreset: string | null | undefined, customStyle: string | null | undefined, aspectRatio: string | null | undefined}} overrides
   * @returns {Readonly<{stylePreset: string, customStyle: string, aspectRatio: string}>}
   * @throws {TypeError | RangeError}
   */
  #resolveEffectiveVisualStyle(campaign, { stylePreset, customStyle, aspectRatio }) {
    const baseStyle = CampaignVisualStyle.normalize(campaign.visualStyle);
    return CampaignVisualStyle.normalize({
      stylePreset: stylePreset !== null && stylePreset !== undefined ? stylePreset : baseStyle.stylePreset,
      customStyle: customStyle !== null && customStyle !== undefined ? customStyle : baseStyle.customStyle,
      aspectRatio: aspectRatio !== null && aspectRatio !== undefined ? aspectRatio : baseStyle.aspectRatio,
    });
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  #isNonEmptyVisibleField(value) {
    const settings = SceneImageService.Settings;
    if (typeof value !== settings.Types.String) {
      return false;
    }
    const trimmed = value.trim();
    return trimmed.length > settings.Zero && trimmed !== CharacterCard.Unknown;
  }

  /**
   * @param {string} text
   * @param {number} maxChars
   * @returns {string}
   */
  static #truncateAtWordBoundary(text, maxChars) {
    const settings = SceneImageService.Settings;
    if (text.length <= maxChars) {
      return text;
    }
    let candidate = text.slice(settings.Zero, maxChars);
    const nextChar = text.charAt(maxChars);
    if (nextChar.length > settings.Zero && !settings.WhitespaceCharPattern.test(nextChar)) {
      const boundaryIndex = candidate.search(settings.TrailingWordBoundaryPattern);
      if (boundaryIndex > settings.Zero) {
        candidate = candidate.slice(settings.Zero, boundaryIndex);
      }
    }
    return candidate.trimEnd();
  }

  /**
   * @param {string} text
   * @param {number} maxChars
   * @returns {string}
   */
  #truncateText(text, maxChars) {
    const settings = SceneImageService.Settings;
    if (text.length <= maxChars) {
      return text;
    }
    const cutoff = Math.max(settings.Zero, maxChars - settings.Ellipsis.length);
    return `${text.slice(settings.Zero, cutoff).trimEnd()}${settings.Ellipsis}`;
  }

  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {typeof Error} ErrorCtor
   * @returns {Error}
   */
  #createStatusError(statusCode, message, ErrorCtor) {
    const error = new ErrorCtor(message);
    error.statusCode = statusCode;
    return error;
  }
}
