import { CampaignTypeProfile } from '../../engine/CampaignTypeProfile.mjs';
import { FlashbackDraft } from '../../engine/FlashbackDraft.mjs';
import { PlayerMessageReader } from '../../engine/PlayerMessageReader.mjs';
import { TurnEngine } from '../../engine/TurnEngine.mjs';
import { PlayerBeatKind } from '../../engine/enums/PlayerBeatKind.mjs';
import { CampaignModelSettings } from '../../store/CampaignModelSettings.mjs';
import { SqliteStore } from '../../store/SqliteStore.mjs';
import { StorePagination } from '../../store/StorePagination.mjs';
import { SpeakerType } from '../../store/enums/SpeakerType.mjs';
import { TurnMode } from '../../store/enums/TurnMode.mjs';
import { CampaignGate } from '../CampaignGate.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { Security } from '../Security.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class TurnRoutes {
  static #TextField = 'text';

  static #ModeField = 'mode';

  static #Settings = Object.freeze({
    TurnsPath: '/api/campaigns/:campaignId/turns',
    PreviewPath: '/api/campaigns/:campaignId/turns/preview',
    RegeneratePath: '/api/campaigns/:campaignId/turns/regenerate',
    BeatRegeneratePath: '/api/campaigns/:campaignId/turns/latest/beats/:beatId/regenerate',
    LastPath: '/api/campaigns/:campaignId/turns/last',
    TurnPath: '/api/campaigns/:campaignId/turns/:turnId',
    FlashbackStartPath: '/api/campaigns/:campaignId/flashback/start',
    FlashbackEndPath: '/api/campaigns/:campaignId/flashback/end',
    PreviewKeys: Object.freeze([TurnRoutes.#TextField, RequestChecks.Field.FlashbackDraft]),
    CreateKeys: Object.freeze([
      TurnRoutes.#TextField,
      TurnRoutes.#ModeField,
      'oocNudge',
      'continueScene',
      'includePlayer',
    ]),
    EditKeys: Object.freeze([TurnRoutes.#TextField, 'beatId']),
    StartKeys: Object.freeze([
      TurnRoutes.#ModeField,
      'povCharacterId',
      'eraLabel',
      'location',
      'castIds',
      'initialNpcs',
    ]),
    NarrationKey: 'narration',
    LimitRule: Object.freeze({
      name: RequestChecks.LimitParam,
      min: StorePagination.Settings.MinLimit,
      max: StorePagination.Settings.MaxLimit,
      defaultValue: StorePagination.Settings.MaxLimit,
    }),
    BeforeSeqRule: Object.freeze({
      name: 'beforeSeq',
      min: SqliteStore.Settings.One,
      max: Number.MAX_SAFE_INTEGER,
      defaultValue: null,
    }),
    Label: Object.freeze({
      Turn: 'turn',
      Preview: 'turn preview',
      Edit: 'editTurn',
      FlashbackStart: 'flashbackStart',
      FlashbackEnd: 'flashbackEnd',
    }),
    SlotLabelPrefix: 'the ',
    SlotLabelSuffix: ' slot',
    OverrideLabelSuffix: '\'s model override',
    Messages: Object.freeze({
      OocNudgeType: 'oocNudge must be null or a string.',
      NoLatestTurnRegenerate: 'No latest turn pair available to regenerate.',
      NoLatestTurnDelete: 'No latest turn pair available to delete.',
      EditText: 'text must be a non-empty string.',
      EditBeatId: 'beatId must be null or a non-empty string.',
      /**
       * @param {string} turnId
       * @returns {string}
       */
      turnNotFound(turnId) {
        return `Turn not found: ${turnId}`;
      },
    }),
  });

  #store;
  #campaignGate;
  #streamRunner;
  #modelChecks;
  #modelAvailability;
  #scribeService;
  #turnEngine;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, TurnRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
    this.#streamRunner = services.streamRunner;
    this.#modelChecks = services.modelChecks;
    this.#modelAvailability = services.modelAvailability;
    this.#scribeService = services.scribeService;
    this.#turnEngine = services.turnEngine;
  }

  /**
   * @param {object} campaign
   * @param {string} text
   * @param {string} mode
   * @param {{flashbackDraft?: unknown}} [options]
   * @returns {Readonly<{mode: string, beats: ReadonlyArray<Readonly<{kind: string, speakerType: string, characterId: string | null, speakerName: string, text: string, explicit: boolean}>>}>}
   * @throws {TypeError | RangeError | ConflictError}
   */
  #readCampaignPlayerMessage(campaign, text, mode, options = {}) {
    const { flashbackDraft = null } = options;
    const characters = this.#scribeService.listAllCharacters(campaign.id);
    const player = CampaignGate.findPlayer(campaign, characters);
    let resolvedDraft = null;
    let presentIds = campaign.sceneState.presentIds;
    let remoteIds = campaign.sceneState.remoteIds;
    let activeEncounterNpcs = [];
    if (flashbackDraft !== null) {
      resolvedDraft = FlashbackDraft.resolve({
        rawDraft: flashbackDraft,
        campaign,
        characters,
      });
      presentIds = resolvedDraft.castIds;
      remoteIds = [];
    } else if (CampaignTypeProfile.for(campaign.campaignType).usesEncounterNpcs) {
      activeEncounterNpcs = this.#campaignGate.listPresentEncounterNpcs(campaign.id);
    }
    const parsed = PlayerMessageReader.read({
      text,
      player,
      cast: characters,
      presentIds,
      remoteIds,
      activeEncounterNpcs,
      mode,
    });
    const inEffectiveFlashback = CampaignGate.hasActiveFlashback(campaign) || resolvedDraft !== null;
    if (!inEffectiveFlashback) {
      return parsed;
    }
    const effectiveParticipantIds = resolvedDraft !== null
      ? resolvedDraft.castIds
      : [...campaign.sceneState.presentIds, ...campaign.sceneState.remoteIds];
    if (
      player !== null &&
      !effectiveParticipantIds.includes(player.id) &&
      parsed.beats.some((beat) => !beat.explicit && beat.kind === PlayerBeatKind.Player)
    ) {
      throw new RangeError(TurnEngine.Settings.FlashbackPlayerAbsentBareInputError);
    }
    return Object.freeze({
      mode: parsed.mode,
      beats: Object.freeze(
        parsed.beats.map((beat) => {
          if (beat.kind === PlayerBeatKind.Absent) {
            return Object.freeze({ ...beat, kind: PlayerBeatKind.Character });
          }
          return beat;
        }),
      ),
    });
  }

  /**
   * @param {string} campaignId
   * @param {{campaignType: string}} campaign
   * @returns {void}
   * @throws {Error}
   */
  #assertTurnModelsAvailable(campaignId, campaign) {
    const profile = CampaignTypeProfile.for(campaign.campaignType);
    const slotSettings = CampaignModelSettings.Settings;
    const pedantSlot = slotSettings.SlotNames.Pedant;
    const storeSettings = this.#store.getSettings();
    const resolvedModels = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, storeSettings).models;
    const pedantModel = resolvedModels[pedantSlot];
    const slots = (
      profile.runsPedant &&
      storeSettings.pedantEnabled &&
      typeof pedantModel === slotSettings.TypeNames.String &&
      pedantModel.trim().length > slotSettings.Zero
    )
      ? [...profile.requiredModelSlots, pedantSlot]
      : profile.requiredModelSlots;
    this.#modelChecks.assertModelsAvailable(campaignId, {
      slots,
      includeOverrides: profile.usesCharacterBrains,
    });
  }

  /**
   * @param {string} campaignId
   * @param {import('node:http').IncomingMessage} rawRequest
   * @returns {Promise<{assistantTurn: {beats: object[], directorPlan?: object | null}}>}
   * @throws {Error}
   */
  async #readRegenerableTurn(campaignId, rawRequest) {
    await Security.readJsonBody(rawRequest, { allowEmpty: true });
    const latestRegenerable = RequestChecks.requireFound(
      this.#store.getLatestRegenerableTurn(campaignId),
      TurnRoutes.#Settings.Messages.NoLatestTurnRegenerate,
    );
    if (
      latestRegenerable.assistantTurn?.directorPlan !== null &&
      latestRegenerable.assistantTurn?.directorPlan !== undefined &&
      typeof latestRegenerable.assistantTurn.directorPlan === SqliteStore.Settings.ObjectType &&
      latestRegenerable.assistantTurn.directorPlan.flashbackExit !== null &&
      latestRegenerable.assistantTurn.directorPlan.flashbackExit !== undefined
    ) {
      throw HttpError.create(HttpStatus.Conflict, TurnEngine.Settings.FlashbackExitRegenerateError);
    }
    return latestRegenerable;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @param {(signal: AbortSignal, emit: (payload: {event: string, data: unknown}) => Promise<void>) => Promise<object>} executor
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #streamTurn(request, reply, executor) {
    const { campaignId } = request.params;
    await this.#campaignGate.withCampaignLock(campaignId, { exclusive: true }, async () => {
      reply.hijack();
      await this.#streamRunner.runSseStream(request.raw, reply.raw, executor, { sendTurnDone: true, campaignId });
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @param {(signal: AbortSignal) => Promise<object>} task
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #answerUnderExclusiveLock(request, reply, task) {
    const { campaignId } = request.params;
    const answered = await this.#campaignGate.withCampaignLock(campaignId, { exclusive: true }, async () => {
      return await this.#streamRunner.runWithAbortController(request.raw, reply.raw, task);
    });
    reply.code(HttpStatus.Ok).send(answered);
  }

  /**
   * @template ResultType
   * @param {string} campaignId
   * @param {() => ResultType} action
   * @returns {Promise<ResultType>}
   * @throws {Error}
   */
  async #withExclusiveLockAfterAbortingBookkeeping(campaignId, action) {
    return await this.#campaignGate.withCampaignLock(campaignId, { exclusive: true }, async () => {
      await this.#campaignGate.abortCampaignBookkeeping(campaignId);
      return action();
    });
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = TurnRoutes.#Settings;
    table.add(settings.TurnsPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listTurns.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.runTurn.bind(this) },
    });
    table.add(settings.PreviewPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.previewTurn.bind(this) },
    });
    table.add(settings.RegeneratePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.regenerateTurn.bind(this) },
    });
    table.add(settings.BeatRegeneratePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.regenerateBeat.bind(this) },
    });
    table.add(settings.LastPath, {
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteLastTurn.bind(this) },
    });
    table.add(settings.TurnPath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.editTurn.bind(this) },
    });
    table.add(settings.FlashbackStartPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.startFlashback.bind(this) },
    });
    table.add(settings.FlashbackEndPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.endFlashback.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listTurns(request, reply) {
    const settings = TurnRoutes.#Settings;
    const { campaignId } = request.params;
    const { searchParams } = request.worldsContext;
    this.#campaignGate.requireCampaign(campaignId);
    const limit = RequestChecks.parseIntParam(searchParams.get(settings.LimitRule.name), settings.LimitRule);
    const beforeSeq = RequestChecks.parseIntParam(
      searchParams.get(settings.BeforeSeqRule.name),
      settings.BeforeSeqRule,
    );
    reply.code(HttpStatus.Ok).send(this.#store.listTurns(campaignId, { limit, beforeSeq }));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async runTurn(request, reply) {
    const settings = TurnRoutes.#Settings;
    const engineSettings = TurnEngine.Settings;
    const { campaignId } = request.params;
    const campaign = this.#campaignGate.requireCampaign(campaignId);
    const body = await Security.readJsonBody(request.raw);
    if (Object.hasOwn(body, settings.NarrationKey)) {
      throw HttpError.create(HttpStatus.BadRequest, engineSettings.NarrationRemovedMessage);
    }
    RequestChecks.assertAllowedKeys(body, settings.CreateKeys, settings.Label.Turn);

    const continueScene = body.continueScene === undefined ? false : body.continueScene;
    if (typeof continueScene !== SqliteStore.Settings.BooleanType) {
      throw HttpError.create(HttpStatus.BadRequest, engineSettings.ContinueSceneTypeError);
    }
    const includePlayer = body.includePlayer === undefined ? false : body.includePlayer;
    if (typeof includePlayer !== SqliteStore.Settings.BooleanType) {
      throw HttpError.create(HttpStatus.BadRequest, engineSettings.IncludePlayerTypeError);
    }
    if (includePlayer && !continueScene) {
      throw HttpError.create(HttpStatus.BadRequest, engineSettings.IncludePlayerRequiresContinueError);
    }

    const mode = body.mode === undefined ? TurnMode.Normal : body.mode;
    TurnMode.label(mode);
    if (continueScene && mode !== TurnMode.Normal) {
      throw HttpError.create(HttpStatus.BadRequest, engineSettings.ContinueSceneModeError);
    }
    const rawText = body.text === undefined && (mode === TurnMode.Encounter || continueScene)
      ? SqliteStore.Settings.EmptyText
      : body.text;
    if (typeof rawText !== SqliteStore.Settings.StringType) {
      throw HttpError.create(HttpStatus.BadRequest, RequestChecks.TextTypeMessage);
    }
    if (continueScene && rawText.trim().length > SqliteStore.Settings.Zero) {
      throw HttpError.create(HttpStatus.BadRequest, engineSettings.ContinueSceneTextError);
    }
    const oocNudge = body.oocNudge === undefined ? null : body.oocNudge;
    if (oocNudge !== null && typeof oocNudge !== SqliteStore.Settings.StringType) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.OocNudgeType);
    }
    if (!continueScene && !(mode === TurnMode.Encounter && rawText.trim().length === SqliteStore.Settings.Zero)) {
      this.#readCampaignPlayerMessage(campaign, rawText, mode);
    }

    this.#assertTurnModelsAvailable(campaignId, campaign);

    await this.#streamTurn(request, reply, async (signal, emit) => {
      return await this.#turnEngine.runTurn({
        campaignId,
        text: rawText,
        mode,
        oocNudge,
        continueScene,
        includePlayer,
        signal,
        emit,
      });
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async previewTurn(request, reply) {
    const settings = TurnRoutes.#Settings;
    const campaign = this.#campaignGate.requireCampaign(request.params.campaignId);
    const body = await RequestChecks.readCheckedBody(request.raw, settings.PreviewKeys, settings.Label.Preview);
    if (typeof body.text !== SqliteStore.Settings.StringType) {
      throw HttpError.create(HttpStatus.BadRequest, RequestChecks.TextTypeMessage);
    }
    const flashbackDraft = body.flashbackDraft === undefined ? null : body.flashbackDraft;
    const preview = PlayerMessageReader.formatPreview(
      this.#readCampaignPlayerMessage(campaign, body.text, TurnMode.Normal, { flashbackDraft }),
    );
    reply.code(HttpStatus.Ok).send(preview);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async regenerateTurn(request, reply) {
    const { campaignId } = request.params;
    const campaign = this.#campaignGate.requireCampaign(campaignId);
    await this.#readRegenerableTurn(campaignId, request.raw);
    this.#assertTurnModelsAvailable(campaignId, campaign);

    await this.#streamTurn(request, reply, async (signal, emit) => {
      return await this.#turnEngine.regenerateLastTurn({
        campaignId,
        signal,
        emit,
      });
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async regenerateBeat(request, reply) {
    const settings = TurnRoutes.#Settings;
    const { campaignId, beatId } = request.params;
    this.#campaignGate.requireCampaign(campaignId);
    const latestRegenerable = await this.#readRegenerableTurn(campaignId, request.raw);

    const targetBeat = latestRegenerable.assistantTurn.beats.find((beat) => beat.id === beatId);
    if (targetBeat === undefined) {
      throw HttpError.create(HttpStatus.NotFound, `${TurnEngine.Settings.RegenerateBeatNotFoundPrefix}${beatId}`);
    }

    const isEligibleNarrator = targetBeat.speakerType === SpeakerType.Narrator;
    const isEligibleCast =
      targetBeat.speakerType === SpeakerType.Character &&
      typeof targetBeat.characterId === SqliteStore.Settings.StringType &&
      targetBeat.characterId.trim().length > SqliteStore.Settings.Zero;
    if (!isEligibleNarrator && !isEligibleCast) {
      throw HttpError.create(HttpStatus.Conflict, TurnEngine.Settings.RegenerateBeatIneligibleError);
    }

    const resolvedModels = CampaignModelSettings.resolveForCampaign(this.#store, campaignId).models;
    let targetModelId;
    let targetModelLabel;
    if (isEligibleNarrator) {
      const composerSlot = CampaignModelSettings.Settings.SlotNames.Composer;
      targetModelId = resolvedModels[composerSlot];
      targetModelLabel = `${settings.SlotLabelPrefix}${composerSlot}${settings.SlotLabelSuffix}`;
    } else {
      const targetCharacter = this.#store.getCharacter(campaignId, targetBeat.characterId);
      if (targetCharacter === null || targetCharacter.archived === true) {
        throw HttpError.create(
          HttpStatus.Conflict,
          `${TurnEngine.Settings.RegenerateBeatArchivedCharPrefix}${targetBeat.speakerName}`,
        );
      }
      const rawOverride = typeof targetCharacter.modelOverride === SqliteStore.Settings.StringType
        ? targetCharacter.modelOverride.trim()
        : SqliteStore.Settings.EmptyText;
      if (rawOverride.length > SqliteStore.Settings.Zero) {
        targetModelId = rawOverride;
        targetModelLabel = `${targetCharacter.name}${settings.OverrideLabelSuffix}`;
      } else {
        targetModelId = resolvedModels[targetCharacter.tier];
        targetModelLabel = `${settings.SlotLabelPrefix}${targetCharacter.tier}${settings.SlotLabelSuffix}`;
      }
    }

    const blockingMessage =
      typeof this.#modelAvailability.blockingMessageForModel === SqliteStore.Settings.FunctionType
        ? this.#modelAvailability.blockingMessageForModel({
            modelId: targetModelId,
            label: targetModelLabel,
          })
        : null;
    if (blockingMessage !== null) {
      throw HttpError.create(HttpStatus.Conflict, blockingMessage);
    }

    await this.#streamTurn(request, reply, async (signal, emit) => {
      return await this.#turnEngine.regenerateBeat({
        campaignId,
        beatId,
        signal,
        emit,
      });
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteLastTurn(request, reply) {
    const { campaignId } = request.params;
    this.#campaignGate.requireCampaign(campaignId);
    RequestChecks.requireFound(
      this.#store.getLatestRegenerableTurn(campaignId),
      TurnRoutes.#Settings.Messages.NoLatestTurnDelete,
    );
    const deleted = await this.#withExclusiveLockAfterAbortingBookkeeping(
      campaignId,
      () => this.#turnEngine.deleteLastTurnPair({ campaignId }),
    );
    reply.code(HttpStatus.Ok).send(deleted);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async editTurn(request, reply) {
    const settings = TurnRoutes.#Settings;
    const { campaignId, turnId } = request.params;
    this.#campaignGate.requireCampaign(campaignId);
    RequestChecks.requireFound(this.#store.getTurn(campaignId, turnId), settings.Messages.turnNotFound(turnId));
    const body = await RequestChecks.readCheckedBody(request.raw, settings.EditKeys, settings.Label.Edit);
    if (!RequestChecks.isNonBlankString(body.text)) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.EditText);
    }
    if (body.beatId !== undefined && body.beatId !== null && !RequestChecks.isNonBlankString(body.beatId)) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.EditBeatId);
    }
    const editResult = await this.#withExclusiveLockAfterAbortingBookkeeping(
      campaignId,
      () => this.#turnEngine.editTurn({
        campaignId,
        turnId,
        text: body.text,
        beatId: body.beatId ?? null,
      }),
    );
    reply.code(HttpStatus.Ok).send(editResult);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async startFlashback(request, reply) {
    const settings = TurnRoutes.#Settings;
    const { campaignId } = request.params;
    const body = await this.#campaignGate.readCampaignBody(
      campaignId,
      request.raw,
      settings.StartKeys,
      settings.Label.FlashbackStart,
    );
    await this.#answerUnderExclusiveLock(request, reply, async (signal) => {
      return await this.#turnEngine.startFlashback({
        campaignId,
        mode: body.mode,
        povCharacterId: body.povCharacterId,
        eraLabel: body.eraLabel,
        location: body.location,
        castIds: body.castIds,
        initialNpcs: body.initialNpcs,
        signal,
      });
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async endFlashback(request, reply) {
    const { campaignId } = request.params;
    this.#campaignGate.requireCampaign(campaignId);
    await RequestChecks.readCheckedBody(
      request.raw,
      RequestChecks.NoKeys,
      TurnRoutes.#Settings.Label.FlashbackEnd,
      { allowEmpty: true },
    );
    await this.#answerUnderExclusiveLock(request, reply, async (signal) => {
      return await this.#turnEngine.endFlashback({
        campaignId,
        signal,
      });
    });
    return reply;
  }
}
