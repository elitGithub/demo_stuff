import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SceneImageService } from '../src/engine/SceneImageService.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { AvatarImage } from '../src/store/AvatarImage.mjs';
import { CampaignVisualStyle } from '../src/store/CampaignVisualStyle.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { ImageAspectRatio } from '../src/store/enums/ImageAspectRatio.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { VisualStylePreset } from '../src/store/enums/VisualStylePreset.mjs';

const ServiceSuite = Object.freeze({
  MemoryDb: ':memory:',
  ApiKey: 'sk-test-scene-image-service',
  Base64: 'base64',
  EmptyText: '',
  Space: ' ',
  Newline: '\n',
  FillerChar: 'x',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Six: 6,
  Eight: 8,
  Nine: 9,
  Ten: 10,
  Eleven: 11,
  HttpOk: 200,
  StatusBadRequest: 400,
  StatusNotFound: 404,
  StatusUnprocessable: 422,
  StatusBadGateway: 502,
  ContentTypeHeader: 'content-type',
  JsonContentType: 'application/json',
  StringType: 'string',
  FinishStop: 'stop',
  RoleSystem: 'system',
  RoleUser: 'user',
  PartTypeImageUrl: 'image_url',
  ImagesPathSuffix: '/images',
  ModalitiesKey: 'modalities',
  CountKey: 'n',
  CreatedTimestamp: 1748372400,
  MimeWebp: 'image/webp',
  MimePng: 'image/png',
  WebpHeaderBytes: Object.freeze([
    0x52, 0x49, 0x46, 0x46,
    0x24, 0x00, 0x00, 0x00,
    0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x20,
  ]),
  PngHeaderBytes: Object.freeze([
    0x89, 0x50, 0x4e, 0x47,
    0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d,
  ]),
  PromptTokens: 120,
  CompletionTokens: 60,
  CostUsd: 0.0015,
  ContextLength: 16384,
  LongPromptChars: 3950,
  LongPrevPromptChars: 950,
  LongFeatureRepeatCount: 25,
  VerboseSectionRepeatCount: 40,
  MuseModel: 'google/gemini-2.5-flash',
  FallbackModel: 'anthropic/claude-haiku-4',
  OverrideTextModel: 'openai/gpt-4.1-mini',
  ImageOnlyModel: 'black-forest-labs/flux-schnell',
  MultimodalImageModel: 'google/gemini-2.5-flash-image-preview',
  CappedThreeImageModel: 'google/gemini-2.5-flash-image',
  TextOnlyImageModel: 'provider/text-only-image',
  UnknownImageModel: 'custom-vendor/unknown-image-model',
  TextOnlyNoImageOutModel: 'provider/pure-text',
  InvalidModelId: 'bad model id',
  CampaignTitle: 'Glass Harbor',
  SecondCampaignTitle: 'Iron Spire',
  PublicPremise: 'A mist-wrapped port of glass blowers and night ferries.',
  StyleNotes: 'Rich atmospheric lantern glow.',
  CustomVisualStyle: 'muted slate and brass reflections',
  Location: 'South Pier Customs House',
  DayOfWeek: 'Thursday',
  TimeLabel: 'Evening',
  SceneFactKey: 'rain',
  SceneFactText: 'Cold drizzle streaks the arched glass windows.',
  DirectorSituation: 'Lucia confronts Tomas beside the damp ledger table.',
  SecretPremiseSentinel: 'SENTINEL_SECRET_PREMISE_ALPHA',
  GlossarySecretSentinel: 'SENTINEL_GLOSSARY_SECRET_BETA',
  HiddenFeaturesSentinel: 'SENTINEL_HIDDEN_FEATURES_GAMMA',
  HiddenScribeSentinel: 'SENTINEL_HIDDEN_SCRIBE_DELTA',
  PrivateScribeSentinel: 'SENTINEL_PRIVATE_SCRIBE_EPSILON',
  AwayBeatSentinel: 'SENTINEL_AWAY_BEAT_ZETA',
  PlayerThoughtSentinel: 'SENTINEL_PLAYER_THOUGHT_ETA',
  MindPacketSentinel: 'SENTINEL_MIND_PACKET_THETA',
  RemoteNpcSentinel: 'SENTINEL_REMOTE_NPC_IOTA',
  DepartedNpcSentinel: 'SENTINEL_DEPARTED_NPC_KAPPA',
  OldSceneImageSentinel: 'SENTINEL_OLD_SCENE_IMAGE_LAMBDA',
  VisibleFeatureText: 'silver compass pendant at her collar',
  PublicScribeCondition: 'soaked dark wool cloak dripping onto the floorboards',
  PublicScribeAppearance: 'mud-spattered leather boots',
  ActiveNpcHandle: 'dockmaster',
  ActiveNpcName: 'Bram',
  ActiveNpcAppearance: 'weathered oilskin slicker and brass lantern',
  RemoteNpcHandle: 'runner',
  DepartedNpcHandle: 'courier',
  GlossaryTerm: 'Glass Quay',
  GlossaryDefinition: 'Old customs dock built on black basalt.',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan',
  PlayerHair: 'tousled chestnut hair',
  PlayerEyes: 'gray eyes',
  LuciaSlug: 'lucia',
  LuciaName: 'Lucia Vance',
  LuciaAlias: 'Red Finch',
  LuciaHair: 'short black hair',
  LuciaEyes: 'dark eyes',
  TomasSlug: 'tomas',
  TomasName: 'Tomas Hale',
  TomasAlias: 'Toby',
  NadiaSlug: 'nadia',
  NadiaName: 'Nadia Sol',
  DevonSlug: 'devon',
  DevonName: 'Devon Cross',
  MirekSlug: 'mirek',
  MirekName: 'Mirek Vale',
  TessaSlug: 'tessa',
  TessaName: 'Tessa Moore',
  CorinSlug: 'corin',
  CorinName: 'Corin Bell',
  SeraSlug: 'sera',
  SeraName: 'Sera Lind',
  GarrickSlug: 'garrick',
  GarrickName: 'Garrick Moss',
  ElenaSlug: 'elena',
  ElenaName: 'Elena Frost',
  OverflowMainFeatureSentinel: 'SENTINEL_OVERFLOW_MAIN_TRAIT',
  RecurringFeatureSentinel: 'SENTINEL_RECURRING_TRAIT',
  BackgroundCrowdMarker: 'Background crowd / additional cast',
  CrowdRuleMarker: 'cohesive background crowd or entourage',
  ExpectedTooManyRefsError: 'referenceCharacterIds must contain at most 8 entries.',
  AwayCharSlug: 'cora',
  AwayCharName: 'Cora',
  NoAvatarSlug: 'orin',
  NoAvatarName: 'Orin',
  PlayerVisibleAction: 'Rowan sets the brass key down on the wet oak table.',
  LuciaVisibleLine: '"You kept the second manifest," Lucia says quietly.',
  UserFocusText: 'Close-up on Lucia and Rowan facing each other across the ledger table.',
  PreviousScenePromptPrefix: 'Wide harbor customs hall with arched wet windows and green glass lamps. ',
  SafeFramingMarker: 'Safe cinematic framing (ENABLED):',
  PreviousShotMarker: 'Previous shot in this scene',
  ReferenceLegendMarker: 'Reference image',
  LongFeatureChunk: 'embroidered silver cufflinks and weathered leather cloak clasp ',
  UniqueScenePromptMarker: 'UNIQUE_SCENE_ANCHOR_LANTERN_BRIDGE_404',
  VerboseSectionChunk: 'wet cobblestones gleaming under amber harbor lanterns ',
  XmlNoneDepictedTag: '<depicted_characters>none.</depicted_characters>',
  XmlCameraOpen: '<camera>',
  XmlCameraClose: '</camera>',
  XmlSubjectsOpen: '<subjects>',
  XmlSubjectsClose: '</subjects>',
  XmlSettingOpen: '<setting>',
  XmlSettingClose: '</setting>',
  XmlLightingOpen: '<lighting>',
  XmlLightingClose: '</lighting>',
  RefusalText: 'I cannot assist with that request.',
  MalformedDraftReply: 'A dramatic moody scene in a harbor tavern with no XML tags at all.',
  ValidDraftXml: [
    '<depicted_characters>Red Finch, Rowan</depicted_characters>',
    '<camera>Medium two-shot at eye level with shallow depth of field across the wet oak table.</camera>',
    '<subjects>On the left, a woman with short black hair and dark eyes in a soaked dark wool cloak leans forward; on the right, a man with tousled chestnut hair rests one hand beside a brass key.</subjects>',
    '<setting>A stone customs hall with arched rain-streaked windows, stacked wooden manifests, and hanging green glass lanterns.</setting>',
    '<lighting>Warm amber lamp pools contrasting with cool slate-blue twilight drizzle outside.</lighting>',
  ].join('\n'),
  SixCharacterDraftXml: [
    '<depicted_characters>Red Finch, Orin, Rowan, Toby, Nadia Sol, Devon Cross, Mirek Vale</depicted_characters>',
    '<camera>Wide ensemble shot across the customs floor.</camera>',
    '<subjects>Six travelers gathered around the oak ledger table.</subjects>',
    '<setting>Rain-streaked customs hall with stacked crates.</setting>',
    '<lighting>Warm lantern glow against late evening mist.</lighting>',
  ].join('\n'),
  ElevenCharacterDraftXml: [
    '<depicted_characters>Rowan, Lucia Vance, Tomas Hale, Nadia Sol, Devon Cross, Mirek Vale, Tessa Moore, Corin Bell, Sera Lind, Garrick Moss, Elena Frost</depicted_characters>',
    '<camera>Wide hall shot across the lantern-lit guild chamber.</camera>',
    '<subjects>Rowan and seven main companions stand around the central map table with a background crowd behind them.</subjects>',
    '<setting>Vaulted harbor guild hall lined with banners and shadowed alcoves.</setting>',
    '<lighting>Warm chandelier light against blue rain outside tall arched windows.</lighting>',
  ].join('\n'),
  CrowdFocusDraftXml: [
    '<depicted_characters>Garrick Moss, Sera Lind, Rowan</depicted_characters>',
    '<camera>Medium three-shot near the vaulted doorway.</camera>',
    '<subjects>Garrick Moss speaks with Sera Lind while Rowan listens nearby.</subjects>',
    '<setting>Vaulted harbor guild hall lined with banners and shadowed alcoves.</setting>',
    '<lighting>Warm chandelier light against blue rain outside tall arched windows.</lighting>',
  ].join('\n'),
  SmallRoomRecurringDraftXml: [
    '<depicted_characters>Rowan, Garrick Moss</depicted_characters>',
    '<camera>Medium two-shot beside the harbor stove.</camera>',
    '<subjects>Rowan stands across from Garrick Moss in a quiet watch room.</subjects>',
    '<setting>Timber customs office with rain-streaked glass panes.</setting>',
    '<lighting>Warm oil lamp light in evening drizzle.</lighting>',
  ].join('\n'),
  CrowdFocusPromptText: 'Show me Garrick Moss and Sera Lind speaking with Rowan',
  SoloDraftXml: [
    '<depicted_characters>Rowan</depicted_characters>',
    '<camera>Medium close-up from the doorway.</camera>',
    '<subjects>A lone traveler with tousled chestnut hair studying a brass compass.</subjects>',
    '<setting>Quiet wooden pier house overlooking dark harbor water.</setting>',
    '<lighting>Single oil lamp casting amber highlights in evening fog.</lighting>',
  ].join('\n'),
  NoneWithEmptySubjectsDraftXml: [
    '<depicted_characters>none.</depicted_characters>',
    '<camera>Wide establishing shot across the silent stone pier.</camera>',
    '<subjects></subjects>',
    '<setting>Empty basalt quay lined with wet wooden crates and swaying lanterns.</setting>',
    '<lighting>Cold harbor twilight mist broken by amber lamp reflections.</lighting>',
  ].join('\n'),
  FormattedDepictedDraftXml: [
    '<depicted_characters>- Lucia Vance (also: Red Finch)\n- Rowan (player).</depicted_characters>',
    '<camera>Medium two-shot across the customs counter.</camera>',
    '<subjects>Lucia faces Rowan across the rain-dampened ledger table.</subjects>',
    '<setting>Stone harbor customs house with stacked manifests.</setting>',
    '<lighting>Warm lamp pools against cool evening drizzle.</lighting>',
  ].join('\n'),
  RenderScenePrompt: 'Lucia stands by the rain-streaked customs window holding a brass lantern.',
  BogusId: 'nonexistent-id',
  UnknownKeyValue: 'unexpected',
  FactCategoryCondition: 'condition',
  FactCategoryAppearance: 'appearance',
  FactIdPublicOne: 'F1',
  FactIdPublicTwo: 'F2',
  FactIdHidden: 'F3',
  FactIdPrivate: 'F4',
  ExpectedSkippedReason: 'model_text_only',
  ModalityText: 'text',
  ModalityImage: 'image',
});

/**
 * @param {ReadonlyArray<number>} bytes
 * @returns {Buffer}
 */
function buildImageBuffer(bytes) {
  return Buffer.from(bytes);
}

/**
 * @param {ReadonlyArray<number>} bytes
 * @returns {string}
 */
function buildImageBase64(bytes) {
  return buildImageBuffer(bytes).toString(ServiceSuite.Base64);
}

/**
 * @returns {{contextLength: (modelId: string) => number | null, getModel: (modelId: string) => object | null}}
 */
function createMockCatalog() {
  const models = new Map([
    [
      ServiceSuite.MuseModel,
      Object.freeze({
        id: ServiceSuite.MuseModel,
        contextLength: ServiceSuite.ContextLength,
        outputModalities: Object.freeze([ServiceSuite.ModalityText]),
        inputModalities: Object.freeze([ServiceSuite.ModalityText]),
        supportsImageOutput: false,
        supportsImageInput: false,
        isImageOnly: false,
      }),
    ],
    [
      ServiceSuite.FallbackModel,
      Object.freeze({
        id: ServiceSuite.FallbackModel,
        contextLength: ServiceSuite.ContextLength,
        outputModalities: Object.freeze([ServiceSuite.ModalityText]),
        inputModalities: Object.freeze([ServiceSuite.ModalityText]),
        supportsImageOutput: false,
        supportsImageInput: false,
        isImageOnly: false,
      }),
    ],
    [
      ServiceSuite.OverrideTextModel,
      Object.freeze({
        id: ServiceSuite.OverrideTextModel,
        contextLength: ServiceSuite.ContextLength,
        outputModalities: Object.freeze([ServiceSuite.ModalityText]),
        inputModalities: Object.freeze([ServiceSuite.ModalityText]),
        supportsImageOutput: false,
        supportsImageInput: false,
        isImageOnly: false,
      }),
    ],
    [
      ServiceSuite.ImageOnlyModel,
      Object.freeze({
        id: ServiceSuite.ImageOnlyModel,
        contextLength: ServiceSuite.ContextLength,
        outputModalities: Object.freeze([ServiceSuite.ModalityImage]),
        inputModalities: Object.freeze([ServiceSuite.ModalityText]),
        supportsImageOutput: true,
        supportsImageInput: false,
        isImageOnly: true,
      }),
    ],
    [
      ServiceSuite.TextOnlyImageModel,
      Object.freeze({
        id: ServiceSuite.TextOnlyImageModel,
        contextLength: ServiceSuite.ContextLength,
        outputModalities: Object.freeze([ServiceSuite.ModalityImage, ServiceSuite.ModalityText]),
        inputModalities: Object.freeze([ServiceSuite.ModalityText]),
        supportsImageOutput: true,
        supportsImageInput: false,
        isImageOnly: false,
        maxReferenceImages: ServiceSuite.Zero,
      }),
    ],
    [
      ServiceSuite.MultimodalImageModel,
      Object.freeze({
        id: ServiceSuite.MultimodalImageModel,
        contextLength: ServiceSuite.ContextLength,
        outputModalities: Object.freeze([ServiceSuite.ModalityImage, ServiceSuite.ModalityText]),
        inputModalities: Object.freeze([ServiceSuite.ModalityText, ServiceSuite.ModalityImage]),
        supportsImageOutput: true,
        supportsImageInput: true,
        isImageOnly: false,
        maxReferenceImages: ServiceSuite.Ten,
      }),
    ],
    [
      ServiceSuite.CappedThreeImageModel,
      Object.freeze({
        id: ServiceSuite.CappedThreeImageModel,
        contextLength: ServiceSuite.ContextLength,
        outputModalities: Object.freeze([ServiceSuite.ModalityImage, ServiceSuite.ModalityText]),
        inputModalities: Object.freeze([ServiceSuite.ModalityText, ServiceSuite.ModalityImage]),
        supportsImageOutput: true,
        supportsImageInput: true,
        isImageOnly: false,
        maxReferenceImages: ServiceSuite.Three,
      }),
    ],
    [
      ServiceSuite.TextOnlyNoImageOutModel,
      Object.freeze({
        id: ServiceSuite.TextOnlyNoImageOutModel,
        contextLength: ServiceSuite.ContextLength,
        outputModalities: Object.freeze([ServiceSuite.ModalityText]),
        inputModalities: Object.freeze([ServiceSuite.ModalityText]),
        supportsImageOutput: false,
        supportsImageInput: false,
        isImageOnly: false,
      }),
    ],
  ]);

  return Object.freeze({
    /**
     * @param {string} modelId
     * @returns {number | null}
     */
    contextLength(modelId) {
      return models.get(modelId)?.contextLength ?? null;
    },
    /**
     * @param {string} modelId
     * @returns {object | null}
     */
    getModel(modelId) {
      return models.get(modelId) ?? null;
    },
  });
}

/**
 * @param {{store: SqliteStore, responses: Array<object>}} options
 * @returns {{client: OpenRouterClient, calls: Array<{body: object, logContext: object | null}>}}
 * @throws {TypeError | RangeError | Error}
 */
function createMockClient({ store, responses }) {
  const queue = [...responses];
  const calls = [];
  const logContexts = [];
  const client = new OpenRouterClient({
    apiKeyProvider: () => ServiceSuite.ApiKey,
    onSpend: (spendDto) => {
      store.recordSpend(spendDto);
    },
    /**
     * @param {string} requestUrl
     * @param {{body: string}} init
     * @returns {Promise<Response>}
     * @throws {Error}
     */
    fetchImpl: async (requestUrl, init) => {
      const parsedBody = JSON.parse(init.body);
      const nextIndex = calls.length;
      calls.push({ url: requestUrl, body: parsedBody, logContext: logContexts[nextIndex] ?? null });
      const nextResponse = queue.shift();
      if (nextResponse === undefined) {
        throw new Error(`Unexpected OpenRouter request to ${requestUrl}`);
      }
      return new Response(JSON.stringify(nextResponse), {
        status: ServiceSuite.HttpOk,
        headers: { [ServiceSuite.ContentTypeHeader]: ServiceSuite.JsonContentType },
      });
    },
  });

  const originalComplete = client.complete.bind(client);
  /**
   * @param {object} requestOptions
   * @returns {Promise<object>}
   * @throws {Error}
   */
  client.complete = async (requestOptions) => {
    logContexts.push(requestOptions.logContext ?? null);
    return await originalComplete(requestOptions);
  };

  const originalGenerateImage = client.generateImage.bind(client);
  /**
   * @param {object} requestOptions
   * @returns {Promise<object>}
   * @throws {Error}
   */
  client.generateImage = async (requestOptions) => {
    logContexts.push(requestOptions.logContext ?? null);
    return await originalGenerateImage(requestOptions);
  };

  return { client, calls };
}

/**
 * @param {string} text
 * @param {{refusal?: string | null}} [options]
 * @returns {object}
 */
function makeTextCompletionBody(text, { refusal = null } = {}) {
  const message = refusal === null ? { content: text } : { content: text, refusal };
  return {
    choices: [{ message, finish_reason: ServiceSuite.FinishStop }],
    usage: {
      prompt_tokens: ServiceSuite.PromptTokens,
      completion_tokens: ServiceSuite.CompletionTokens,
      cost: ServiceSuite.CostUsd,
    },
  };
}

/**
 * @param {string} mimeType
 * @param {ReadonlyArray<number>} bytes
 * @returns {object}
 */
function makeImageCompletionBody(mimeType, bytes) {
  return {
    created: ServiceSuite.CreatedTimestamp,
    data: [
      {
        b64_json: buildImageBase64(bytes),
        media_type: mimeType,
      },
    ],
    usage: {
      prompt_tokens: ServiceSuite.PromptTokens,
      completion_tokens: ServiceSuite.CompletionTokens,
      cost: ServiceSuite.CostUsd,
    },
  };
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} characterId
 * @param {ReadonlyArray<number>} [bytes]
 * @returns {object}
 * @throws {Error}
 */
function attachAvatar(store, campaignId, characterId, bytes = ServiceSuite.WebpHeaderBytes) {
  return store.upsertCharacterAvatar(campaignId, characterId, {
    mimeType: ServiceSuite.MimeWebp,
    imageBlob: buildImageBuffer(bytes),
  });
}

describe('SceneImageService constructor validation', () => {
  it('rejects unknown constructor keys and invalid dependencies', () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      const modelCatalog = createMockCatalog();
      const { client } = createMockClient({ store, responses: [] });
      assert.throws(
        () => new SceneImageService({ store, client, modelCatalog, extraKey: ServiceSuite.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(() => new SceneImageService({ store: null, client, modelCatalog }), TypeError);
      assert.throws(() => new SceneImageService({ store, client: {}, modelCatalog }), TypeError);
      assert.throws(() => new SceneImageService({ store, client, modelCatalog: {} }), TypeError);
      assert.throws(() => new SceneImageService({ store, client, modelCatalog, scribeService: {} }), TypeError);
    } finally {
      store.close();
    }
  });
});

describe('SceneImageService.draftPrompt', () => {
  it('enforces zero-spoiler isolation while including visible traits, public Scribe facts, active NPCs, situation, and same-scene continuity', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      store.updateSettings({
        models: {
          muse: ServiceSuite.MuseModel,
          logicFallback: ServiceSuite.FallbackModel,
        },
      });
      const campaign = store.createCampaign({
        title: ServiceSuite.CampaignTitle,
        premise: ServiceSuite.PublicPremise,
        secretPremise: ServiceSuite.SecretPremiseSentinel,
        styleNotes: ServiceSuite.StyleNotes,
        visualStyle: {
          stylePreset: VisualStylePreset.DarkOil,
          customStyle: ServiceSuite.CustomVisualStyle,
          aspectRatio: ImageAspectRatio.Wide16x9,
        },
        sceneState: {
          sceneNumber: ServiceSuite.Two,
          day: ServiceSuite.Two,
          dayOfWeek: ServiceSuite.DayOfWeek,
          timeLabel: ServiceSuite.TimeLabel,
          location: ServiceSuite.Location,
          setting: SceneSetting.Indoors,
          busyLevel: BusyLevel.Quiet,
          sceneType: SceneType.Public,
          facts: [{ key: ServiceSuite.SceneFactKey, text: ServiceSuite.SceneFactText }],
        },
      });

      const player = store.createCharacter(campaign.id, {
        slug: ServiceSuite.PlayerSlug,
        name: ServiceSuite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
        card: {
          hair: ServiceSuite.PlayerHair,
          eyes: ServiceSuite.PlayerEyes,
        },
      });
      const lucia = store.createCharacter(campaign.id, {
        slug: ServiceSuite.LuciaSlug,
        name: ServiceSuite.LuciaName,
        aliases: [ServiceSuite.LuciaAlias],
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
        card: {
          hair: ServiceSuite.LuciaHair,
          eyes: ServiceSuite.LuciaEyes,
          features: ServiceSuite.VisibleFeatureText,
          hiddenFeatures: ServiceSuite.HiddenFeaturesSentinel,
        },
      });
      const awayChar = store.createCharacter(campaign.id, {
        slug: ServiceSuite.AwayCharSlug,
        name: ServiceSuite.AwayCharName,
        isPlayer: false,
        tier: CharacterTier.Supporting,
        avatarToken: AvatarToken.Amber,
      });

      attachAvatar(store, campaign.id, player.id);
      attachAvatar(store, campaign.id, lucia.id);

      store.updateCampaign(campaign.id, {
        playerCharacterId: player.id,
        sceneState: {
          ...campaign.sceneState,
          presentIds: [player.id, lucia.id],
        },
      });

      store.createGlossaryEntry(campaign.id, {
        term: ServiceSuite.GlossaryTerm,
        category: LoreCategory.Place,
        definition: ServiceSuite.GlossaryDefinition,
        secretNotes: ServiceSuite.GlossarySecretSentinel,
      });

      store.createEncounterNpc(campaign.id, {
        handle: ServiceSuite.ActiveNpcHandle,
        name: ServiceSuite.ActiveNpcName,
        appearance: ServiceSuite.ActiveNpcAppearance,
        presence: EncounterNpcPresence.Active,
      });
      store.createEncounterNpc(campaign.id, {
        handle: ServiceSuite.RemoteNpcHandle,
        name: ServiceSuite.RemoteNpcSentinel,
        presence: EncounterNpcPresence.Remote,
      });
      store.createEncounterNpc(campaign.id, {
        handle: ServiceSuite.DepartedNpcHandle,
        name: ServiceSuite.DepartedNpcSentinel,
        presence: EncounterNpcPresence.Departed,
      });

      const log = ScribeLogCore.create();
      let scribeState = ScribeReplay.run(log, []);
      const syncedLucia = ScribeLogCore.syncCharacterSubject(log, scribeState, {
        subjectId: lucia.scribeSubjectId,
        name: lucia.name,
        aliases: lucia.aliases,
      });
      store.updateCharacter(campaign.id, lucia.id, { scribeSubjectId: syncedLucia.subjectId });
      log.entries.push({
        sequence: log.nextSequence,
        kind: ScribeLogCore.Kind.Operator,
        origin: ScribeLogCore.Origin.Operator,
        messageIds: [],
        operations: [
          {
            type: ScribeAnswer.Type.Fact,
            id: ServiceSuite.FactIdPublicOne,
            subject: syncedLucia.subjectId,
            category: ServiceSuite.FactCategoryCondition,
            text: ServiceSuite.PublicScribeCondition,
            hidden: false,
            cite: null,
            position: ServiceSuite.Zero,
          },
          {
            type: ScribeAnswer.Type.Fact,
            id: ServiceSuite.FactIdPublicTwo,
            subject: syncedLucia.subjectId,
            category: ServiceSuite.FactCategoryAppearance,
            text: ServiceSuite.PublicScribeAppearance,
            hidden: false,
            cite: null,
            position: ServiceSuite.Zero,
          },
          {
            type: ScribeAnswer.Type.Fact,
            id: ServiceSuite.FactIdHidden,
            subject: syncedLucia.subjectId,
            category: ServiceSuite.FactCategoryCondition,
            text: ServiceSuite.HiddenScribeSentinel,
            hidden: true,
            cite: null,
            position: ServiceSuite.Zero,
          },
          {
            type: ScribeAnswer.Type.Fact,
            id: ServiceSuite.FactIdPrivate,
            subject: syncedLucia.subjectId,
            category: ServiceSuite.FactCategoryAppearance,
            text: ServiceSuite.PrivateScribeSentinel,
            hidden: false,
            audience: [syncedLucia.subjectId],
            cite: null,
            position: ServiceSuite.Zero,
          },
        ],
      });
      log.nextSequence += ServiceSuite.One;
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: ServiceSuite.Zero,
        dirty: false,
      });

      const updatedCampaign = store.getCampaign(campaign.id);
      store.createSceneImage(campaign.id, {
        mimeType: ServiceSuite.MimeWebp,
        dataBase64: buildImageBase64(ServiceSuite.WebpHeaderBytes),
        prompt: ServiceSuite.OldSceneImageSentinel,
        model: ServiceSuite.MultimodalImageModel,
        sceneNumber: ServiceSuite.One,
      });

      const longPreviousPrompt =
        ServiceSuite.PreviousScenePromptPrefix +
        ServiceSuite.FillerChar.repeat(ServiceSuite.LongPrevPromptChars);
      const currentScenePrevImage = store.createSceneImage(campaign.id, {
        mimeType: ServiceSuite.MimeWebp,
        dataBase64: buildImageBase64(ServiceSuite.WebpHeaderBytes),
        prompt: longPreviousPrompt,
        model: ServiceSuite.MultimodalImageModel,
        sceneNumber: ServiceSuite.Two,
      });

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: ServiceSuite.PlayerVisibleAction,
          sceneNumber: ServiceSuite.Two,
          sceneStateBefore: updatedCampaign.sceneState,
          witnessIds: [player.id, lucia.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: `${ServiceSuite.PlayerVisibleAction} ((${ServiceSuite.PlayerThoughtSentinel}))`,
        },
        userExtraBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: awayChar.id,
            speakerName: awayChar.name,
            text: ServiceSuite.AwayBeatSentinel,
          },
        ],
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: ServiceSuite.LuciaVisibleLine,
          sceneNumber: ServiceSuite.Two,
          directorPlan: { situation: ServiceSuite.DirectorSituation },
          witnessIds: [player.id, lucia.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: lucia.id,
            speakerName: lucia.name,
            text: ServiceSuite.LuciaVisibleLine,
            mindPacket: ServiceSuite.MindPacketSentinel,
          },
        ],
        nextSceneState: updatedCampaign.sceneState,
      });

      const modelCatalog = createMockCatalog();
      const { client, calls } = createMockClient({
        store,
        responses: [makeTextCompletionBody(ServiceSuite.ValidDraftXml)],
      });
      const scribeService = new ScribeService({ store, client, modelCatalog });
      const service = new SceneImageService({ store, client, modelCatalog, scribeService });

      const draft = await service.draftPrompt({
        campaignId: campaign.id,
        userFocus: ServiceSuite.UserFocusText,
      });

      assert.equal(calls.length, ServiceSuite.One);
      assert.equal(calls[ServiceSuite.Zero].logContext.action, ReplyLogAction.DraftScenePrompt);
      const sentMessages = calls[ServiceSuite.Zero].body.messages;
      const systemPrompt = sentMessages.find((msg) => msg.role === ServiceSuite.RoleSystem).content;
      const userPrompt = sentMessages.find((msg) => msg.role === ServiceSuite.RoleUser).content;

      assert.ok(systemPrompt.includes(ServiceSuite.SafeFramingMarker));
      assert.ok(userPrompt.includes(ServiceSuite.DayOfWeek));
      assert.ok(userPrompt.includes(ServiceSuite.TimeLabel));
      assert.ok(userPrompt.includes(ServiceSuite.SceneFactText));
      assert.ok(userPrompt.includes(ServiceSuite.DirectorSituation));
      assert.ok(userPrompt.includes(ServiceSuite.VisibleFeatureText));
      assert.ok(userPrompt.includes(ServiceSuite.PublicScribeCondition));
      assert.ok(userPrompt.includes(ServiceSuite.PublicScribeAppearance));
      assert.ok(userPrompt.includes(ServiceSuite.ActiveNpcName));
      assert.ok(userPrompt.includes(ServiceSuite.ActiveNpcAppearance));
      assert.ok(userPrompt.includes(ServiceSuite.PlayerVisibleAction));
      assert.ok(userPrompt.includes(ServiceSuite.LuciaVisibleLine));
      assert.ok(userPrompt.includes(ServiceSuite.PreviousScenePromptPrefix.trim()));
      assert.ok(userPrompt.includes(ServiceSuite.UserFocusText));

      const forbiddenSentinels = [
        ServiceSuite.SecretPremiseSentinel,
        ServiceSuite.GlossarySecretSentinel,
        ServiceSuite.HiddenFeaturesSentinel,
        ServiceSuite.HiddenScribeSentinel,
        ServiceSuite.PrivateScribeSentinel,
        ServiceSuite.AwayBeatSentinel,
        ServiceSuite.PlayerThoughtSentinel,
        ServiceSuite.MindPacketSentinel,
        ServiceSuite.RemoteNpcSentinel,
        ServiceSuite.DepartedNpcSentinel,
        ServiceSuite.OldSceneImageSentinel,
      ];
      for (const sentinel of forbiddenSentinels) {
        assert.equal(userPrompt.includes(sentinel), false, `Must not leak ${sentinel}`);
        assert.equal(systemPrompt.includes(sentinel), false, `Must not leak ${sentinel}`);
      }

      assert.equal(draft.promptModel, ServiceSuite.MuseModel);
      assert.equal(draft.previousSceneImage.id, currentScenePrevImage.id);
      assert.deepEqual(draft.suggestedReferenceCharacterIds, [lucia.id, player.id]);
      assert.equal(draft.availableReferences.length, ServiceSuite.Two);
      assert.equal(
        draft.styleSuffix,
        CampaignVisualStyle.resolveStyleSuffix(updatedCampaign.visualStyle),
      );
      assert.equal(draft.usage.promptTokens, ServiceSuite.PromptTokens);
      assert.equal(draft.usage.completionTokens, ServiceSuite.CompletionTokens);
    } finally {
      store.close();
    }
  });

  it('omits safe-framing instructions when safeFraming is false and supports promptModelOverride validation', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      store.updateSettings({ models: { muse: ServiceSuite.MuseModel } });
      const campaign = store.createCampaign({ title: ServiceSuite.CampaignTitle });
      const modelCatalog = createMockCatalog();
      const { client, calls } = createMockClient({
        store,
        responses: [makeTextCompletionBody(ServiceSuite.SoloDraftXml)],
      });
      const service = new SceneImageService({ store, client, modelCatalog });

      await assert.rejects(
        () => service.draftPrompt({ campaignId: campaign.id, promptModelOverride: ServiceSuite.ImageOnlyModel }),
        (error) => error.statusCode === ServiceSuite.StatusBadRequest,
      );
      await assert.rejects(
        () => service.draftPrompt({ campaignId: campaign.id, promptModelOverride: ServiceSuite.InvalidModelId }),
        (error) => error.statusCode === ServiceSuite.StatusBadRequest,
      );

      const draft = await service.draftPrompt({
        campaignId: campaign.id,
        safeFraming: false,
        promptModelOverride: ServiceSuite.OverrideTextModel,
      });

      assert.equal(calls.length, ServiceSuite.One);
      assert.equal(calls[ServiceSuite.Zero].body.model, ServiceSuite.OverrideTextModel);
      assert.equal(draft.promptModel, ServiceSuite.OverrideTextModel);
      const systemPrompt = calls[ServiceSuite.Zero].body.messages[ServiceSuite.Zero].content;
      assert.equal(systemPrompt.includes(ServiceSuite.SafeFramingMarker), false);
    } finally {
      store.close();
    }
  });

  it('runs FormatRepair on malformed XML and routes refusals via RefusalRouter', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      store.updateSettings({
        models: {
          muse: ServiceSuite.MuseModel,
          logicFallback: ServiceSuite.FallbackModel,
        },
      });
      const campaign = store.createCampaign({
        title: ServiceSuite.CampaignTitle,
        refusalPolicy: RefusalPolicy.FallbackOnly,
      });
      const modelCatalog = createMockCatalog();
      const { client, calls } = createMockClient({
        store,
        responses: [
          makeTextCompletionBody(ServiceSuite.EmptyText, { refusal: ServiceSuite.RefusalText }),
          makeTextCompletionBody(ServiceSuite.MalformedDraftReply),
          makeTextCompletionBody(ServiceSuite.ValidDraftXml),
        ],
      });
      const service = new SceneImageService({ store, client, modelCatalog });

      const draft = await service.draftPrompt({ campaignId: campaign.id });

      assert.equal(calls.length, ServiceSuite.Three);
      assert.equal(calls[ServiceSuite.Zero].body.model, ServiceSuite.MuseModel);
      assert.equal(calls[ServiceSuite.One].body.model, ServiceSuite.FallbackModel);
      assert.equal(calls[ServiceSuite.Two].body.model, ServiceSuite.FallbackModel);
      assert.equal(calls[ServiceSuite.Two].logContext.action, ReplyLogAction.DraftScenePromptRepair);
      assert.equal(draft.promptModel, ServiceSuite.FallbackModel);
      assert.equal(draft.usage.promptTokens, ServiceSuite.PromptTokens * ServiceSuite.Two);
      assert.equal(draft.usage.completionTokens, ServiceSuite.CompletionTokens * ServiceSuite.Two);
    } finally {
      store.close();
    }
  });

  it('throws 502 when FormatRepair still yields invalid draft output and 422 ContentRefusalError when FormatRepair refuses', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      store.updateSettings({ models: { muse: ServiceSuite.MuseModel } });
      const campaign = store.createCampaign({ title: ServiceSuite.CampaignTitle });
      const modelCatalog = createMockCatalog();
      const { client } = createMockClient({
        store,
        responses: [
          makeTextCompletionBody(ServiceSuite.MalformedDraftReply),
          makeTextCompletionBody(ServiceSuite.MalformedDraftReply),
          makeTextCompletionBody(ServiceSuite.MalformedDraftReply),
          makeTextCompletionBody(ServiceSuite.EmptyText, { refusal: ServiceSuite.RefusalText }),
        ],
      });
      const service = new SceneImageService({ store, client, modelCatalog });

      await assert.rejects(
        () => service.draftPrompt({ campaignId: campaign.id }),
        (error) => error.statusCode === ServiceSuite.StatusBadGateway,
      );

      await assert.rejects(
        () => service.draftPrompt({ campaignId: campaign.id }),
        (error) => error.isContentRefusal === true && error.statusCode === ServiceSuite.StatusUnprocessable,
      );
    } finally {
      store.close();
    }
  });

  it('normalizes bulleted/parenthetical/punctuated depicted_characters and clamps verbose XML drafts to 4000 chars for renderImage', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      store.updateSettings({ models: { muse: ServiceSuite.MuseModel } });
      const campaign = store.createCampaign({ title: ServiceSuite.CampaignTitle });
      const rowan = store.createCharacter(campaign.id, {
        slug: ServiceSuite.PlayerSlug,
        name: ServiceSuite.PlayerName,
        isPlayer: true,
      });
      const lucia = store.createCharacter(campaign.id, {
        slug: ServiceSuite.LuciaSlug,
        name: ServiceSuite.LuciaName,
        aliases: [ServiceSuite.LuciaAlias],
      });
      attachAvatar(store, campaign.id, rowan.id);
      attachAvatar(store, campaign.id, lucia.id);
      store.updateCampaign(campaign.id, {
        playerCharacterId: rowan.id,
        sceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, lucia.id],
        },
      });

      const verboseSection = ServiceSuite.VerboseSectionChunk.repeat(ServiceSuite.VerboseSectionRepeatCount);
      const verboseDraftXml = [
        ServiceSuite.XmlNoneDepictedTag,
        `${ServiceSuite.XmlCameraOpen}${verboseSection}${ServiceSuite.XmlCameraClose}`,
        `${ServiceSuite.XmlSubjectsOpen}${verboseSection}${ServiceSuite.XmlSubjectsClose}`,
        `${ServiceSuite.XmlSettingOpen}${verboseSection}${ServiceSuite.XmlSettingClose}`,
        `${ServiceSuite.XmlLightingOpen}${verboseSection}${ServiceSuite.XmlLightingClose}`,
      ].join(ServiceSuite.Newline);

      const modelCatalog = createMockCatalog();
      const { client } = createMockClient({
        store,
        responses: [
          makeTextCompletionBody(ServiceSuite.NoneWithEmptySubjectsDraftXml),
          makeTextCompletionBody(ServiceSuite.FormattedDepictedDraftXml),
          makeTextCompletionBody(verboseDraftXml),
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
        ],
      });
      const service = new SceneImageService({ store, client, modelCatalog });

      const envOnlyDraft = await service.draftPrompt({ campaignId: campaign.id });
      assert.deepEqual(envOnlyDraft.suggestedReferenceCharacterIds, []);
      assert.ok(envOnlyDraft.scenePrompt.length > ServiceSuite.Zero);

      const formattedDraft = await service.draftPrompt({ campaignId: campaign.id });
      assert.deepEqual(formattedDraft.suggestedReferenceCharacterIds, [lucia.id, rowan.id]);

      const verboseDraft = await service.draftPrompt({ campaignId: campaign.id });
      assert.ok(verboseDraft.scenePrompt.length <= AvatarImage.Settings.MaxScenePromptChars);
      assert.ok(verboseDraft.scenePrompt.length > ServiceSuite.Zero);

      const renderedFromVerbose = await service.renderImage({
        campaignId: campaign.id,
        prompt: verboseDraft.scenePrompt,
        imageModel: ServiceSuite.MultimodalImageModel,
      });
      assert.equal(renderedFromVerbose.mimeType, ServiceSuite.MimeWebp);
    } finally {
      store.close();
    }
  });

  it('matches all 6 avatar-bearing featured characters under the 8-ref cap, matches aliases, and works in Solo campaigns', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      store.updateSettings({ models: { muse: ServiceSuite.MuseModel } });
      const ensemble = store.createCampaign({ title: ServiceSuite.CampaignTitle });
      const lucia = store.createCharacter(ensemble.id, {
        slug: ServiceSuite.LuciaSlug,
        name: ServiceSuite.LuciaName,
        aliases: [ServiceSuite.LuciaAlias],
      });
      const orinNoAvatar = store.createCharacter(ensemble.id, {
        slug: ServiceSuite.NoAvatarSlug,
        name: ServiceSuite.NoAvatarName,
      });
      const rowan = store.createCharacter(ensemble.id, {
        slug: ServiceSuite.PlayerSlug,
        name: ServiceSuite.PlayerName,
        isPlayer: true,
      });
      const tomas = store.createCharacter(ensemble.id, {
        slug: ServiceSuite.TomasSlug,
        name: ServiceSuite.TomasName,
        aliases: [ServiceSuite.TomasAlias],
      });
      const nadia = store.createCharacter(ensemble.id, {
        slug: ServiceSuite.NadiaSlug,
        name: ServiceSuite.NadiaName,
      });
      const devon = store.createCharacter(ensemble.id, {
        slug: ServiceSuite.DevonSlug,
        name: ServiceSuite.DevonName,
      });
      const mirek = store.createCharacter(ensemble.id, {
        slug: ServiceSuite.MirekSlug,
        name: ServiceSuite.MirekName,
      });

      for (const character of [lucia, rowan, tomas, nadia, devon, mirek]) {
        attachAvatar(store, ensemble.id, character.id);
      }

      store.updateCampaign(ensemble.id, {
        playerCharacterId: rowan.id,
        sceneState: {
          ...ensemble.sceneState,
          presentIds: [lucia.id, orinNoAvatar.id, rowan.id, tomas.id, nadia.id, devon.id, mirek.id],
        },
      });

      const solo = store.createCampaign({
        title: ServiceSuite.SecondCampaignTitle,
        campaignType: CampaignType.Solo,
      });
      const soloPlayer = store.createCharacter(solo.id, {
        slug: ServiceSuite.PlayerSlug,
        name: ServiceSuite.PlayerName,
        isPlayer: true,
        card: { hair: ServiceSuite.PlayerHair, eyes: ServiceSuite.PlayerEyes },
      });
      attachAvatar(store, solo.id, soloPlayer.id);
      store.updateCampaign(solo.id, { playerCharacterId: soloPlayer.id });

      const modelCatalog = createMockCatalog();
      const { client } = createMockClient({
        store,
        responses: [
          makeTextCompletionBody(ServiceSuite.SixCharacterDraftXml),
          makeTextCompletionBody(ServiceSuite.SoloDraftXml),
        ],
      });
      const service = new SceneImageService({ store, client, modelCatalog });

      const ensembleDraft = await service.draftPrompt({ campaignId: ensemble.id });
      assert.deepEqual(ensembleDraft.suggestedReferenceCharacterIds, [
        lucia.id,
        rowan.id,
        tomas.id,
        nadia.id,
        devon.id,
        mirek.id,
      ]);
      assert.equal(ensembleDraft.suggestedReferenceCharacterIds.length, ServiceSuite.Six);
      assert.equal(
        ensembleDraft.availableReferences.some((entry) => entry.id === orinNoAvatar.id),
        false,
      );

      const soloDraft = await service.draftPrompt({ campaignId: solo.id });
      assert.deepEqual(soloDraft.suggestedReferenceCharacterIds, [soloPlayer.id]);
      assert.equal(soloDraft.availableReferences.length, ServiceSuite.One);
      assert.equal(soloDraft.availableReferences[ServiceSuite.Zero].id, soloPlayer.id);
    } finally {
      store.close();
    }
  });

  it('partitions Player + 7 Main featured cast vs overflow Main and Recurring crowd, sorts availableReferences Player -> Main -> Recurring, and caps suggestions at 8 featured refs', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      store.updateSettings({ models: { muse: ServiceSuite.MuseModel } });
      const campaign = store.createCampaign({ title: ServiceSuite.CampaignTitle });

      const rowan = store.createCharacter(campaign.id, {
        slug: ServiceSuite.PlayerSlug,
        name: ServiceSuite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        card: { hair: ServiceSuite.PlayerHair, eyes: ServiceSuite.PlayerEyes },
      });
      const lucia = store.createCharacter(campaign.id, {
        slug: ServiceSuite.LuciaSlug,
        name: ServiceSuite.LuciaName,
        tier: CharacterTier.Main,
        card: { hair: ServiceSuite.LuciaHair, features: ServiceSuite.VisibleFeatureText },
      });
      const tomas = store.createCharacter(campaign.id, {
        slug: ServiceSuite.TomasSlug,
        name: ServiceSuite.TomasName,
        tier: CharacterTier.Main,
      });
      const nadia = store.createCharacter(campaign.id, {
        slug: ServiceSuite.NadiaSlug,
        name: ServiceSuite.NadiaName,
        tier: CharacterTier.Main,
      });
      const devon = store.createCharacter(campaign.id, {
        slug: ServiceSuite.DevonSlug,
        name: ServiceSuite.DevonName,
        tier: CharacterTier.Main,
      });
      const mirek = store.createCharacter(campaign.id, {
        slug: ServiceSuite.MirekSlug,
        name: ServiceSuite.MirekName,
        tier: CharacterTier.Main,
      });
      const tessa = store.createCharacter(campaign.id, {
        slug: ServiceSuite.TessaSlug,
        name: ServiceSuite.TessaName,
        tier: CharacterTier.Main,
      });
      const corin = store.createCharacter(campaign.id, {
        slug: ServiceSuite.CorinSlug,
        name: ServiceSuite.CorinName,
        tier: CharacterTier.Main,
      });
      const seraOverflow = store.createCharacter(campaign.id, {
        slug: ServiceSuite.SeraSlug,
        name: ServiceSuite.SeraName,
        tier: CharacterTier.Main,
        card: { features: ServiceSuite.OverflowMainFeatureSentinel },
      });
      const garrickRecurring = store.createCharacter(campaign.id, {
        slug: ServiceSuite.GarrickSlug,
        name: ServiceSuite.GarrickName,
        tier: CharacterTier.Recurring,
        card: { features: ServiceSuite.RecurringFeatureSentinel },
      });
      const elenaRecurring = store.createCharacter(campaign.id, {
        slug: ServiceSuite.ElenaSlug,
        name: ServiceSuite.ElenaName,
        tier: CharacterTier.Recurring,
      });

      const allPresentChars = [
        garrickRecurring,
        lucia,
        tomas,
        nadia,
        devon,
        mirek,
        tessa,
        corin,
        seraOverflow,
        elenaRecurring,
        rowan,
      ];
      for (const character of allPresentChars) {
        attachAvatar(store, campaign.id, character.id);
      }

      store.createEncounterNpc(campaign.id, {
        handle: ServiceSuite.ActiveNpcHandle,
        name: ServiceSuite.ActiveNpcName,
        appearance: ServiceSuite.ActiveNpcAppearance,
        presence: EncounterNpcPresence.Active,
      });

      store.updateCampaign(campaign.id, {
        playerCharacterId: rowan.id,
        sceneState: {
          ...campaign.sceneState,
          presentIds: allPresentChars.map((character) => character.id),
        },
      });

      const modelCatalog = createMockCatalog();
      const { client, calls } = createMockClient({
        store,
        responses: [
          makeTextCompletionBody(ServiceSuite.ElevenCharacterDraftXml),
          makeTextCompletionBody(ServiceSuite.CrowdFocusDraftXml),
        ],
      });
      const service = new SceneImageService({ store, client, modelCatalog });

      const draft = await service.draftPrompt({ campaignId: campaign.id });
      const sentMessages = calls[ServiceSuite.Zero].body.messages;
      const systemPrompt = sentMessages.find((msg) => msg.role === ServiceSuite.RoleSystem).content;
      const userPrompt = sentMessages.find((msg) => msg.role === ServiceSuite.RoleUser).content;

      assert.ok(systemPrompt.includes(ServiceSuite.CrowdRuleMarker));
      assert.ok(userPrompt.includes(ServiceSuite.VisibleFeatureText));
      assert.ok(userPrompt.includes(ServiceSuite.BackgroundCrowdMarker));
      assert.ok(userPrompt.includes(ServiceSuite.SeraName));
      assert.ok(userPrompt.includes(ServiceSuite.GarrickName));
      assert.ok(userPrompt.includes(ServiceSuite.ElenaName));
      assert.ok(userPrompt.includes(ServiceSuite.ActiveNpcName));
      assert.equal(userPrompt.includes(ServiceSuite.OverflowMainFeatureSentinel), false);
      assert.equal(userPrompt.includes(ServiceSuite.RecurringFeatureSentinel), false);

      assert.equal(draft.suggestedReferenceCharacterIds.length, ServiceSuite.Eight);
      assert.deepEqual(draft.suggestedReferenceCharacterIds, [
        rowan.id,
        lucia.id,
        tomas.id,
        nadia.id,
        devon.id,
        mirek.id,
        tessa.id,
        corin.id,
      ]);
      assert.equal(draft.suggestedReferenceCharacterIds.includes(seraOverflow.id), false);
      assert.equal(draft.suggestedReferenceCharacterIds.includes(garrickRecurring.id), false);
      assert.equal(draft.suggestedReferenceCharacterIds.includes(elenaRecurring.id), false);

      const focusedDraft = await service.draftPrompt({
        campaignId: campaign.id,
        userFocus: ServiceSuite.CrowdFocusPromptText,
      });
      assert.deepEqual(focusedDraft.suggestedReferenceCharacterIds, [
        garrickRecurring.id,
        seraOverflow.id,
        rowan.id,
      ]);

      assert.equal(draft.availableReferences.length, ServiceSuite.Eleven);
      assert.deepEqual(
        draft.availableReferences.map((entry) => entry.id),
        [
          rowan.id,
          corin.id,
          devon.id,
          lucia.id,
          mirek.id,
          nadia.id,
          seraOverflow.id,
          tessa.id,
          tomas.id,
          elenaRecurring.id,
          garrickRecurring.id,
        ],
      );
    } finally {
      store.close();
    }
  });

  it('keeps Recurring cast featured ahead of walk-on encounter NPCs in small rooms with full traits, Scribe facts, and auto-suggested avatar refs', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      store.updateSettings({ models: { muse: ServiceSuite.MuseModel } });
      const campaign = store.createCampaign({ title: ServiceSuite.CampaignTitle });

      const rowan = store.createCharacter(campaign.id, {
        slug: ServiceSuite.PlayerSlug,
        name: ServiceSuite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        card: { hair: ServiceSuite.PlayerHair, eyes: ServiceSuite.PlayerEyes },
      });
      const garrickRecurring = store.createCharacter(campaign.id, {
        slug: ServiceSuite.GarrickSlug,
        name: ServiceSuite.GarrickName,
        tier: CharacterTier.Recurring,
        card: { features: ServiceSuite.RecurringFeatureSentinel },
      });

      attachAvatar(store, campaign.id, rowan.id);
      attachAvatar(store, campaign.id, garrickRecurring.id);

      store.createEncounterNpc(campaign.id, {
        handle: ServiceSuite.ActiveNpcHandle,
        name: ServiceSuite.ActiveNpcName,
        appearance: ServiceSuite.ActiveNpcAppearance,
        presence: EncounterNpcPresence.Active,
      });

      const log = ScribeLogCore.create();
      const scribeState = ScribeReplay.run(log, []);
      const syncedGarrick = ScribeLogCore.syncCharacterSubject(log, scribeState, {
        subjectId: garrickRecurring.scribeSubjectId,
        name: garrickRecurring.name,
        aliases: garrickRecurring.aliases,
      });
      store.updateCharacter(campaign.id, garrickRecurring.id, { scribeSubjectId: syncedGarrick.subjectId });
      log.entries.push({
        sequence: log.nextSequence,
        kind: ScribeLogCore.Kind.Operator,
        origin: ScribeLogCore.Origin.Operator,
        messageIds: [],
        operations: [
          {
            type: ScribeAnswer.Type.Fact,
            id: ServiceSuite.FactIdPublicTwo,
            subject: syncedGarrick.subjectId,
            category: ServiceSuite.FactCategoryAppearance,
            text: ServiceSuite.PublicScribeAppearance,
            hidden: false,
            cite: null,
            position: ServiceSuite.Zero,
          },
        ],
      });
      log.nextSequence += ServiceSuite.One;
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: ServiceSuite.Zero,
        dirty: false,
      });

      store.updateCampaign(campaign.id, {
        playerCharacterId: rowan.id,
        sceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, garrickRecurring.id],
        },
      });

      const modelCatalog = createMockCatalog();
      const { client, calls } = createMockClient({
        store,
        responses: [makeTextCompletionBody(ServiceSuite.SmallRoomRecurringDraftXml)],
      });
      const scribeService = new ScribeService({ store, client, modelCatalog });
      const service = new SceneImageService({ store, client, modelCatalog, scribeService });

      const draft = await service.draftPrompt({ campaignId: campaign.id });
      const userPrompt = calls[ServiceSuite.Zero].body.messages
        .find((msg) => msg.role === ServiceSuite.RoleUser).content;

      assert.ok(userPrompt.includes(ServiceSuite.RecurringFeatureSentinel));
      assert.ok(userPrompt.includes(ServiceSuite.PublicScribeAppearance));
      assert.ok(userPrompt.includes(ServiceSuite.ActiveNpcAppearance));
      assert.equal(userPrompt.includes(ServiceSuite.BackgroundCrowdMarker), false);
      assert.deepEqual(draft.suggestedReferenceCharacterIds, [rowan.id, garrickRecurring.id]);
    } finally {
      store.close();
    }
  });
});

describe('SceneImageService.renderImage', () => {
  it('gates reference images by model capability, builds numbered visible legend, and preserves locked styleSuffix under 4000 chars', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      const campaign = store.createCampaign({
        title: ServiceSuite.CampaignTitle,
        visualStyle: {
          stylePreset: VisualStylePreset.CinematicPortrait,
          customStyle: ServiceSuite.CustomVisualStyle,
          aspectRatio: ImageAspectRatio.Wide16x9,
        },
      });
      const lucia = store.createCharacter(campaign.id, {
        slug: ServiceSuite.LuciaSlug,
        name: ServiceSuite.LuciaName,
        card: {
          hair: ServiceSuite.LuciaHair,
          eyes: ServiceSuite.LuciaEyes,
          features: ServiceSuite.VisibleFeatureText,
          hiddenFeatures: ServiceSuite.HiddenFeaturesSentinel,
        },
      });
      attachAvatar(store, campaign.id, lucia.id, ServiceSuite.WebpHeaderBytes);
      const prevImage = store.createSceneImage(campaign.id, {
        mimeType: ServiceSuite.MimePng,
        dataBase64: buildImageBase64(ServiceSuite.PngHeaderBytes),
        prompt: ServiceSuite.RenderScenePrompt,
        model: ServiceSuite.MultimodalImageModel,
      });

      const modelCatalog = createMockCatalog();
      const { client, calls } = createMockClient({
        store,
        responses: [
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
        ],
      });
      const service = new SceneImageService({ store, client, modelCatalog });

      const textOnlyResult = await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: ServiceSuite.TextOnlyImageModel,
        referenceCharacterIds: [lucia.id],
        previousSceneImageId: prevImage.id,
      });

      assert.equal(textOnlyResult.referencesSkippedReason, ServiceSuite.ExpectedSkippedReason);
      assert.equal(textOnlyResult.modelCapabilityUnknown, false);
      assert.deepEqual(textOnlyResult.appliedReferenceCharacterIds, []);
      assert.equal(textOnlyResult.usedPreviousSceneImageId, null);
      assert.equal(textOnlyResult.finalPrompt.includes(ServiceSuite.ReferenceLegendMarker), false);
      assert.equal(calls[ServiceSuite.Zero].url.endsWith(ServiceSuite.ImagesPathSuffix), true);
      assert.equal(typeof calls[ServiceSuite.Zero].body.prompt, ServiceSuite.StringType);
      assert.equal(calls[ServiceSuite.Zero].body.input_references, undefined);
      assert.equal(Object.hasOwn(calls[ServiceSuite.Zero].body, ServiceSuite.ModalitiesKey), false);
      assert.equal(Object.hasOwn(calls[ServiceSuite.Zero].body, ServiceSuite.CountKey), false);

      const textOnlyNoRefsResult = await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: ServiceSuite.TextOnlyImageModel,
        referenceCharacterIds: [],
        previousSceneImageId: null,
      });
      assert.equal(textOnlyNoRefsResult.referencesSkippedReason, null);
      assert.equal(textOnlyNoRefsResult.modelCapabilityUnknown, false);
      assert.equal(textOnlyNoRefsResult.finalPrompt.includes(ServiceSuite.ReferenceLegendMarker), false);

      const longScenePrompt = `${ServiceSuite.RenderScenePrompt}${ServiceSuite.Space}`.repeat(
        Math.ceil(ServiceSuite.LongPromptChars / (ServiceSuite.RenderScenePrompt.length + ServiceSuite.One)),
      ).slice(ServiceSuite.Zero, ServiceSuite.LongPromptChars);

      const multimodalResult = await service.renderImage({
        campaignId: campaign.id,
        prompt: longScenePrompt,
        imageModel: ServiceSuite.MultimodalImageModel,
        referenceCharacterIds: [lucia.id],
        previousSceneImageId: prevImage.id,
      });

      const expectedStyleSuffix = CampaignVisualStyle.resolveStyleSuffix(campaign.visualStyle);
      assert.equal(multimodalResult.referencesSkippedReason, null);
      assert.equal(multimodalResult.modelCapabilityUnknown, false);
      assert.deepEqual(multimodalResult.appliedReferenceCharacterIds, [lucia.id]);
      assert.equal(multimodalResult.usedPreviousSceneImageId, prevImage.id);
      assert.ok(multimodalResult.finalPrompt.length <= AvatarImage.Settings.MaxScenePromptChars);
      assert.ok(multimodalResult.finalPrompt.endsWith(expectedStyleSuffix));
      assert.ok(multimodalResult.finalPrompt.includes(ServiceSuite.LuciaHair));
      assert.ok(multimodalResult.finalPrompt.includes(ServiceSuite.LuciaEyes));
      assert.ok(multimodalResult.finalPrompt.includes(ServiceSuite.VisibleFeatureText));
      assert.ok(multimodalResult.finalPrompt.includes(ServiceSuite.PreviousShotMarker));
      assert.equal(multimodalResult.finalPrompt.includes(ServiceSuite.HiddenFeaturesSentinel), false);
      assert.equal(calls[ServiceSuite.Two].logContext.action, ReplyLogAction.GenerateSceneImage);

      assert.equal(calls[ServiceSuite.Two].url.endsWith(ServiceSuite.ImagesPathSuffix), true);
      assert.equal(typeof calls[ServiceSuite.Two].body.prompt, ServiceSuite.StringType);
      assert.equal(calls[ServiceSuite.Two].body.aspect_ratio, ImageAspectRatio.Wide16x9);
      assert.equal(Object.hasOwn(calls[ServiceSuite.Two].body, ServiceSuite.ModalitiesKey), false);
      const inputReferences = calls[ServiceSuite.Two].body.input_references;
      assert.ok(Array.isArray(inputReferences));
      assert.equal(inputReferences.length, ServiceSuite.Two);
      assert.equal(inputReferences[ServiceSuite.Zero].type, ServiceSuite.PartTypeImageUrl);
      assert.equal(inputReferences[ServiceSuite.One].type, ServiceSuite.PartTypeImageUrl);

      const unknownCapResult = await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: ServiceSuite.UnknownImageModel,
        referenceCharacterIds: [lucia.id],
      });
      assert.equal(unknownCapResult.modelCapabilityUnknown, true);
      assert.equal(unknownCapResult.referencesSkippedReason, null);
      assert.deepEqual(unknownCapResult.appliedReferenceCharacterIds, [lucia.id]);
    } finally {
      store.close();
    }
  });

  it('accepts 8 verbose character cards plus 1 previous-scene image (9 refs total) without crowding out scenePrompt or styleSuffix', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      const campaign = store.createCampaign({
        title: ServiceSuite.CampaignTitle,
        visualStyle: {
          stylePreset: VisualStylePreset.DarkOil,
          customStyle: ServiceSuite.CustomVisualStyle,
          aspectRatio: ImageAspectRatio.Wide16x9,
        },
      });
      const verboseFeatures = ServiceSuite.LongFeatureChunk.repeat(ServiceSuite.LongFeatureRepeatCount).trim();
      const eightRefIds = [];
      for (const [slug, name] of [
        [ServiceSuite.PlayerSlug, ServiceSuite.PlayerName],
        [ServiceSuite.LuciaSlug, ServiceSuite.LuciaName],
        [ServiceSuite.TomasSlug, ServiceSuite.TomasName],
        [ServiceSuite.NadiaSlug, ServiceSuite.NadiaName],
        [ServiceSuite.DevonSlug, ServiceSuite.DevonName],
        [ServiceSuite.MirekSlug, ServiceSuite.MirekName],
        [ServiceSuite.TessaSlug, ServiceSuite.TessaName],
        [ServiceSuite.CorinSlug, ServiceSuite.CorinName],
      ]) {
        const created = store.createCharacter(campaign.id, {
          slug,
          name,
          card: {
            hair: ServiceSuite.LuciaHair,
            eyes: ServiceSuite.LuciaEyes,
            features: verboseFeatures,
          },
        });
        attachAvatar(store, campaign.id, created.id);
        eightRefIds.push(created.id);
      }

      const prevImage = store.createSceneImage(campaign.id, {
        mimeType: ServiceSuite.MimePng,
        dataBase64: buildImageBase64(ServiceSuite.PngHeaderBytes),
        prompt: ServiceSuite.RenderScenePrompt,
        model: ServiceSuite.MultimodalImageModel,
      });

      const modelCatalog = createMockCatalog();
      const { client, calls } = createMockClient({
        store,
        responses: [makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes)],
      });
      const service = new SceneImageService({ store, client, modelCatalog });

      const result = await service.renderImage({
        campaignId: campaign.id,
        prompt: `${ServiceSuite.RenderScenePrompt}${ServiceSuite.Space}${ServiceSuite.UniqueScenePromptMarker}`,
        imageModel: ServiceSuite.MultimodalImageModel,
        referenceCharacterIds: eightRefIds,
        previousSceneImageId: prevImage.id,
      });

      const expectedStyleSuffix = CampaignVisualStyle.resolveStyleSuffix(campaign.visualStyle);
      assert.equal(result.appliedReferenceCharacterIds.length, ServiceSuite.Eight);
      assert.equal(result.usedPreviousSceneImageId, prevImage.id);
      assert.equal(calls[ServiceSuite.Zero].url.endsWith(ServiceSuite.ImagesPathSuffix), true);
      assert.equal(calls[ServiceSuite.Zero].body.aspect_ratio, ImageAspectRatio.Wide16x9);
      assert.equal(calls[ServiceSuite.Zero].body.input_references.length, ServiceSuite.Nine);
      assert.ok(result.finalPrompt.length <= AvatarImage.Settings.MaxScenePromptChars);
      assert.ok(result.finalPrompt.includes(ServiceSuite.UniqueScenePromptMarker));
      assert.ok(result.finalPrompt.includes(ServiceSuite.PreviousShotMarker));
      assert.ok(result.finalPrompt.endsWith(expectedStyleSuffix));
    } finally {
      store.close();
    }
  });

  it('rejects non-image models, cross-campaign IDs, avatar-less characters, > 8 refs, and unknown keys', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      const campaignA = store.createCampaign({ title: ServiceSuite.CampaignTitle });
      const campaignB = store.createCampaign({ title: ServiceSuite.SecondCampaignTitle });

      const noAvatarChar = store.createCharacter(campaignA.id, {
        slug: ServiceSuite.NoAvatarSlug,
        name: ServiceSuite.NoAvatarName,
      });
      const foreignChar = store.createCharacter(campaignB.id, {
        slug: ServiceSuite.LuciaSlug,
        name: ServiceSuite.LuciaName,
      });
      attachAvatar(store, campaignB.id, foreignChar.id);
      const foreignPrevImage = store.createSceneImage(campaignB.id, {
        mimeType: ServiceSuite.MimeWebp,
        dataBase64: buildImageBase64(ServiceSuite.WebpHeaderBytes),
        prompt: ServiceSuite.RenderScenePrompt,
        model: ServiceSuite.MultimodalImageModel,
      });

      const nineLocalIds = [];
      for (const [slug, name] of [
        [ServiceSuite.PlayerSlug, ServiceSuite.PlayerName],
        [ServiceSuite.LuciaSlug, ServiceSuite.LuciaName],
        [ServiceSuite.TomasSlug, ServiceSuite.TomasName],
        [ServiceSuite.NadiaSlug, ServiceSuite.NadiaName],
        [ServiceSuite.DevonSlug, ServiceSuite.DevonName],
        [ServiceSuite.MirekSlug, ServiceSuite.MirekName],
        [ServiceSuite.TessaSlug, ServiceSuite.TessaName],
        [ServiceSuite.CorinSlug, ServiceSuite.CorinName],
        [ServiceSuite.SeraSlug, ServiceSuite.SeraName],
      ]) {
        const created = store.createCharacter(campaignA.id, { slug, name });
        attachAvatar(store, campaignA.id, created.id);
        nineLocalIds.push(created.id);
      }

      const modelCatalog = createMockCatalog();
      const { client } = createMockClient({ store, responses: [] });
      const service = new SceneImageService({ store, client, modelCatalog });

      await assert.rejects(
        () => service.renderImage({
          campaignId: campaignA.id,
          prompt: ServiceSuite.RenderScenePrompt,
          imageModel: ServiceSuite.TextOnlyNoImageOutModel,
        }),
        (error) => error.statusCode === ServiceSuite.StatusBadRequest,
      );
      await assert.rejects(
        () => service.renderImage({
          campaignId: campaignA.id,
          prompt: ServiceSuite.RenderScenePrompt,
          imageModel: ServiceSuite.MultimodalImageModel,
          referenceCharacterIds: [foreignChar.id],
        }),
        (error) => error.statusCode === ServiceSuite.StatusBadRequest,
      );
      await assert.rejects(
        () => service.renderImage({
          campaignId: campaignA.id,
          prompt: ServiceSuite.RenderScenePrompt,
          imageModel: ServiceSuite.MultimodalImageModel,
          referenceCharacterIds: [noAvatarChar.id],
        }),
        (error) => error.statusCode === ServiceSuite.StatusBadRequest,
      );
      await assert.rejects(
        () => service.renderImage({
          campaignId: campaignA.id,
          prompt: ServiceSuite.RenderScenePrompt,
          imageModel: ServiceSuite.MultimodalImageModel,
          previousSceneImageId: foreignPrevImage.id,
        }),
        (error) => error.statusCode === ServiceSuite.StatusBadRequest,
      );
      await assert.rejects(
        () => service.renderImage({
          campaignId: campaignA.id,
          prompt: ServiceSuite.RenderScenePrompt,
          imageModel: ServiceSuite.MultimodalImageModel,
          referenceCharacterIds: nineLocalIds,
        }),
        (error) => error.statusCode === ServiceSuite.StatusBadRequest && error.message === ServiceSuite.ExpectedTooManyRefsError,
      );
      await assert.rejects(
        () => service.renderImage({
          campaignId: ServiceSuite.BogusId,
          prompt: ServiceSuite.RenderScenePrompt,
          imageModel: ServiceSuite.MultimodalImageModel,
        }),
        (error) => error.statusCode === ServiceSuite.StatusNotFound,
      );
      await assert.rejects(
        () => service.renderImage({
          campaignId: campaignA.id,
          prompt: ServiceSuite.RenderScenePrompt,
          imageModel: ServiceSuite.MultimodalImageModel,
          extraField: ServiceSuite.UnknownKeyValue,
        }),
        TypeError,
      );
    } finally {
      store.close();
    }
  });

  it('enforces per-model maxReferenceImages with 400 (cast alone and cast + previous), skips refs on 0, and keeps 8+1 cap for unknown models', async () => {
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: ServiceSuite.CampaignTitle });
      const eightRefIds = [];
      for (const [slug, name] of [
        [ServiceSuite.PlayerSlug, ServiceSuite.PlayerName],
        [ServiceSuite.LuciaSlug, ServiceSuite.LuciaName],
        [ServiceSuite.TomasSlug, ServiceSuite.TomasName],
        [ServiceSuite.NadiaSlug, ServiceSuite.NadiaName],
        [ServiceSuite.DevonSlug, ServiceSuite.DevonName],
        [ServiceSuite.MirekSlug, ServiceSuite.MirekName],
        [ServiceSuite.TessaSlug, ServiceSuite.TessaName],
        [ServiceSuite.CorinSlug, ServiceSuite.CorinName],
      ]) {
        const created = store.createCharacter(campaign.id, { slug, name });
        attachAvatar(store, campaign.id, created.id);
        eightRefIds.push(created.id);
      }

      const prevImage = store.createSceneImage(campaign.id, {
        mimeType: ServiceSuite.MimePng,
        dataBase64: buildImageBase64(ServiceSuite.PngHeaderBytes),
        prompt: ServiceSuite.RenderScenePrompt,
        model: ServiceSuite.CappedThreeImageModel,
      });

      const modelCatalog = createMockCatalog();
      const { client, calls } = createMockClient({
        store,
        responses: [
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
        ],
      });
      const service = new SceneImageService({ store, client, modelCatalog });

      const expectedLimitMessage = SceneImageService.Settings.Messages.exceedsModelReferenceLimit(
        ServiceSuite.CappedThreeImageModel,
        ServiceSuite.Three,
      );

      await assert.rejects(
        () => service.renderImage({
          campaignId: campaign.id,
          prompt: ServiceSuite.RenderScenePrompt,
          imageModel: ServiceSuite.CappedThreeImageModel,
          referenceCharacterIds: eightRefIds.slice(ServiceSuite.Zero, ServiceSuite.Four),
        }),
        (error) => error instanceof RangeError &&
          error.statusCode === ServiceSuite.StatusBadRequest &&
          error.message === expectedLimitMessage,
      );

      await assert.rejects(
        () => service.renderImage({
          campaignId: campaign.id,
          prompt: ServiceSuite.RenderScenePrompt,
          imageModel: ServiceSuite.CappedThreeImageModel,
          referenceCharacterIds: eightRefIds.slice(ServiceSuite.Zero, ServiceSuite.Three),
          previousSceneImageId: prevImage.id,
        }),
        (error) => error instanceof RangeError &&
          error.statusCode === ServiceSuite.StatusBadRequest &&
          error.message === expectedLimitMessage,
      );

      assert.equal(calls.length, ServiceSuite.Zero);

      const threeCastOk = await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: ServiceSuite.CappedThreeImageModel,
        referenceCharacterIds: eightRefIds.slice(ServiceSuite.Zero, ServiceSuite.Three),
      });
      assert.equal(threeCastOk.appliedReferenceCharacterIds.length, ServiceSuite.Three);
      assert.equal(threeCastOk.usedPreviousSceneImageId, null);

      const twoCastPlusPrevOk = await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: ServiceSuite.CappedThreeImageModel,
        referenceCharacterIds: eightRefIds.slice(ServiceSuite.Zero, ServiceSuite.Two),
        previousSceneImageId: prevImage.id,
      });
      assert.equal(twoCastPlusPrevOk.appliedReferenceCharacterIds.length, ServiceSuite.Two);
      assert.equal(twoCastPlusPrevOk.usedPreviousSceneImageId, prevImage.id);

      const textOnlySkip = await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: ServiceSuite.TextOnlyImageModel,
        referenceCharacterIds: eightRefIds.slice(ServiceSuite.Zero, ServiceSuite.Four),
        previousSceneImageId: prevImage.id,
      });
      assert.equal(textOnlySkip.referencesSkippedReason, SceneImageService.Settings.ReferencesSkippedModelTextOnly);
      assert.deepEqual(textOnlySkip.appliedReferenceCharacterIds, []);
      assert.equal(textOnlySkip.usedPreviousSceneImageId, null);

      const unknownEightPlusPrevOk = await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: ServiceSuite.UnknownImageModel,
        referenceCharacterIds: eightRefIds,
        previousSceneImageId: prevImage.id,
      });
      assert.equal(unknownEightPlusPrevOk.modelCapabilityUnknown, true);
      assert.equal(unknownEightPlusPrevOk.appliedReferenceCharacterIds.length, ServiceSuite.Eight);
      assert.equal(unknownEightPlusPrevOk.usedPreviousSceneImageId, prevImage.id);
      assert.equal(calls[ServiceSuite.Three].body.input_references.length, ServiceSuite.Nine);
    } finally {
      store.close();
    }
  });

  it('forwards resolved providerOptions to generateImage for OpenAI and BFL models and omits provider for Meta and unknown models', async () => {
    const waveThree = Object.freeze({
      OpenAiModel: 'openai/gpt-image-2',
      BflModel: 'black-forest-labs/flux.2-pro',
      MuseModel: 'meta/muse-image-2',
      SlugOpenAi: 'openai',
      SlugBfl: 'black-forest-labs',
      KeyModeration: 'moderation',
      KeySafetyTolerance: 'safety_tolerance',
      ModerationLow: 'low',
      ToleranceFive: 5,
      ProviderKey: 'provider',
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      MaxSixteen: 16,
      MaxEight: 8,
      MaxTen: 10,
    });
    const store = new SqliteStore(ServiceSuite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: ServiceSuite.CampaignTitle });
      store.updateSettings({
        imageModeration: waveThree.ModerationLow,
        imageSafetyTolerance: waveThree.ToleranceFive,
      });
      const catalogEntries = new Map([
        [waveThree.OpenAiModel, Object.freeze({
          id: waveThree.OpenAiModel,
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: true,
          maxReferenceImages: waveThree.MaxSixteen,
          imageProviderOptions: Object.freeze([
            Object.freeze({ providerSlug: waveThree.SlugOpenAi, optionKeys: Object.freeze([waveThree.KeyModeration]) }),
          ]),
        })],
        [waveThree.BflModel, Object.freeze({
          id: waveThree.BflModel,
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: true,
          maxReferenceImages: waveThree.MaxEight,
          imageProviderOptions: Object.freeze([
            Object.freeze({ providerSlug: waveThree.SlugBfl, optionKeys: Object.freeze([waveThree.KeySafetyTolerance]) }),
          ]),
        })],
        [waveThree.MuseModel, Object.freeze({
          id: waveThree.MuseModel,
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: true,
          maxReferenceImages: waveThree.MaxTen,
          imageProviderOptions: Object.freeze([]),
        })],
      ]);
      const modelCatalog = Object.freeze({
        /**
         * @param {string} modelId
         * @returns {number | null}
         */
        contextLength(modelId) {
          return catalogEntries.get(modelId)?.contextLength ?? null;
        },
        /**
         * @param {string} modelId
         * @returns {object | null}
         */
        getModel(modelId) {
          return catalogEntries.get(modelId) ?? null;
        },
      });
      const { client, calls } = createMockClient({
        store,
        responses: [
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
          makeImageCompletionBody(ServiceSuite.MimeWebp, ServiceSuite.WebpHeaderBytes),
        ],
      });
      const service = new SceneImageService({ store, client, modelCatalog });

      await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: waveThree.OpenAiModel,
      });
      await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: waveThree.BflModel,
      });
      await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: waveThree.MuseModel,
      });
      await service.renderImage({
        campaignId: campaign.id,
        prompt: ServiceSuite.RenderScenePrompt,
        imageModel: ServiceSuite.UnknownImageModel,
      });

      assert.deepEqual(calls[waveThree.Zero].body.provider, {
        options: { [waveThree.SlugOpenAi]: { [waveThree.KeyModeration]: waveThree.ModerationLow } },
      });
      assert.deepEqual(calls[waveThree.One].body.provider, {
        options: { [waveThree.SlugBfl]: { [waveThree.KeySafetyTolerance]: waveThree.ToleranceFive } },
      });
      assert.equal(Object.hasOwn(calls[waveThree.Two].body, waveThree.ProviderKey), false);
      assert.equal(Object.hasOwn(calls[waveThree.Three].body, waveThree.ProviderKey), false);
    } finally {
      store.close();
    }
  });
});
