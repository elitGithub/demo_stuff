import { CardFiling } from '../../scribe/CardFiling.mjs';
import { CampaignModelSettings } from '../../store/CampaignModelSettings.mjs';
import { CardEntryRules } from '../../store/CardEntryRules.mjs';
import { CharacterCard } from '../../store/CharacterCard.mjs';
import { CharacterTemplate } from '../../store/CharacterTemplate.mjs';
import { LibraryStore } from '../../store/LibraryStore.mjs';
import { RuleGroups } from '../../store/RuleGroups.mjs';
import { SqliteStore } from '../../store/SqliteStore.mjs';
import { CampaignType } from '../../store/enums/CampaignType.mjs';
import { EntryKind } from '../../store/enums/EntryKind.mjs';
import { WorldStateVisibility } from '../../store/enums/WorldStateVisibility.mjs';
import { CampaignGate } from '../CampaignGate.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { Security } from '../Security.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';
import { BuilderDraftRoutes } from './BuilderDraftRoutes.mjs';

export class CampaignRoutes {
  static #CampaignTypeField = 'campaignType';

  static #EncounterConfigField = 'encounterConfig';

  static #TimeLabelField = 'timeLabel';

  static #Settings = Object.freeze({
    CampaignsPath: '/api/campaigns',
    FromWizardPath: '/api/campaigns/from-wizard',
    CampaignPath: '/api/campaigns/:campaignId',
    BookkeepingPath: '/api/campaigns/:campaignId/bookkeeping',
    ProtocolPath: '/api/campaigns/:campaignId/protocol',
    SaveAsWorldTemplatePath: '/api/campaigns/:campaignId/save-as-world-template',
    CampaignCreateKeys: Object.freeze([
      'title',
      'premise',
      'secretPremise',
      'styleNotes',
      'replyLength',
      'prosePov',
      'proseTense',
      'proseSample',
      SqliteStore.Settings.ProseKeys.ContentCeiling,
      SqliteStore.Settings.ProseKeys.RefusalPolicy,
      'encounterPublicOdds',
      'encounterPrivateOdds',
      'scribeInterval',
      SqliteStore.Settings.BrainAutoApplyField,
      'timeRollOdds',
      'autoAdvanceClock',
      'sceneState',
      CampaignRoutes.#CampaignTypeField,
      CampaignRoutes.#EncounterConfigField,
      'ruleSwitches',
      SqliteStore.Settings.VisualStyleKey,
      CampaignModelSettings.Settings.ModelsKey,
      CampaignModelSettings.Settings.SamplingKey,
    ]),
    Label: Object.freeze({
      Campaign: 'campaign',
      Wizard: 'wizard',
      WizardPlayer: 'wizardPlayer',
      WizardCast: 'wizardCast',
      WizardLorebookEntry: 'wizardLorebookEntry',
      SaveWorldTemplate: 'saveWorldTemplate',
    }),
    FlashbackField: 'flashback',
    ClockLockedFields: Object.freeze([
      'day',
      CampaignRoutes.#TimeLabelField,
      'slotMinutes',
      'dayOfWeek',
      'sceneNumber',
    ]),
    StringType: 'string',
    FunctionType: 'function',
    EmptyText: '',
    Zero: 0,
    One: 1,
    DefaultIdleStatus: Object.freeze({
      pending: false,
      lastCompletedSeq: 0,
      lastError: null,
    }),
    Messages: Object.freeze({
      WizardCastNotArray: 'cast must be an array.',
      WizardPlayerNotObject: 'player must be null or a plain object.',
      WizardCastItemNotObject: 'cast entries must be plain objects.',
      WizardLorebookNotArray: 'cast member lorebookEntries must be an array.',
      WizardLorebookItemNotObject: 'lorebookEntries items must be plain objects.',
      SceneCharacterIdsBeforeCreate: 'New campaign sceneState cannot reference characters before creation.',
      SceneCharacterIdInvalid: 'sceneState character IDs must be non-empty strings.',
      PlayerCharacterIdInvalid: 'playerCharacterId must be null or a non-empty string.',
      ArchivedPlayerCharacter: 'Cannot set archived character as playerCharacterId.',
      DirectFlashbackPatch: 'sceneState.flashback cannot be modified directly; use /flashback/start and /flashback/end.',
      ClockLockedDuringFlashback: 'Present-day clock and sceneNumber cannot be changed while a flashback is active.',
      /**
       * @param {string} characterId
       * @returns {string}
       */
      characterNotInCampaign(characterId) {
        return `Character does not belong to campaign: ${characterId}`;
      },
      /**
       * @param {string} campaignId
       * @returns {string}
       */
      operationActive(campaignId) {
        return `An LLM operation is currently active for campaign ${campaignId}.`;
      },
    }),
  });

  #store;
  #campaignGate;
  #streamRunner;
  #modelChecks;
  #scribeService;
  #bookSync;
  #turnEngine;
  #secretRedactor;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, CampaignRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
    this.#streamRunner = services.streamRunner;
    this.#modelChecks = services.modelChecks;
    this.#scribeService = services.scribeService;
    this.#bookSync = services.bookSync;
    this.#turnEngine = services.turnEngine;
    this.#secretRedactor = services.secretRedactor;
  }

  /**
   * @param {unknown} characterId
   * @returns {boolean}
   */
  static #isBlankId(characterId) {
    const settings = CampaignRoutes.#Settings;
    return typeof characterId !== settings.StringType || characterId.trim().length === settings.Zero;
  }

  /**
   * @param {object} payload
   * @param {string[] | null} warnings
   * @returns {object}
   */
  static #withWarnings(payload, warnings) {
    return warnings !== null ? { ...payload, warnings } : payload;
  }

  /**
   * @param {unknown} sceneState
   * @returns {void}
   * @throws {Error}
   */
  static #assertNewCampaignSceneState(sceneState) {
    const settings = CampaignRoutes.#Settings;
    RequestChecks.assertSceneStateObject(sceneState);
    if (
      (Array.isArray(sceneState.presentIds) && sceneState.presentIds.length > settings.Zero) ||
      (Array.isArray(sceneState.remoteIds) && sceneState.remoteIds.length > settings.Zero)
    ) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.SceneCharacterIdsBeforeCreate);
    }
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {object}
   * @throws {Error}
   */
  #requireCampaignCharacter(campaignId, characterId) {
    const character = this.#store.getCharacter(campaignId, characterId);
    if (character === null) {
      throw HttpError.create(
        HttpStatus.BadRequest,
        CampaignRoutes.#Settings.Messages.characterNotInCampaign(characterId),
      );
    }
    return character;
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {void}
   * @throws {Error}
   */
  #clearPlayerFlag(campaignId, characterId) {
    this.#store.updateCharacter(campaignId, characterId, { isPlayer: false });
  }

  /**
   * @param {string} campaignId
   * @param {number} allowedCount
   * @returns {void}
   * @throws {Error}
   */
  #assertOperationCountAtMost(campaignId, allowedCount) {
    if (this.#campaignGate.activeOperationCount(campaignId) > allowedCount) {
      throw HttpError.create(HttpStatus.Conflict, CampaignRoutes.#Settings.Messages.operationActive(campaignId));
    }
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = CampaignRoutes.#Settings;
    table.add(settings.CampaignsPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listCampaigns.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createCampaign.bind(this) },
    });
    table.add(settings.FromWizardPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createCampaignFromWizard.bind(this) },
    });
    table.add(settings.CampaignPath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.updateCampaign.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteCampaign.bind(this) },
    });
    table.add(settings.BookkeepingPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Exempt, handler: this.getBookkeepingStatus.bind(this) },
    });
    table.add(settings.ProtocolPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getProtocol.bind(this) },
    });
    table.add(settings.SaveAsWorldTemplatePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.saveAsWorldTemplate.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listCampaigns(request, reply) {
    const { searchParams } = request.worldsContext;
    const { limit, after } = RequestChecks.parseListQuery(searchParams);
    reply.code(HttpStatus.Ok).send(this.#store.listCampaigns({ limit, after }));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createCampaign(request, reply) {
    const settings = CampaignRoutes.#Settings;
    await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
      const body = await RequestChecks.readCheckedBody(
        request.raw,
        settings.CampaignCreateKeys,
        settings.Label.Campaign,
      );
      if (body.sceneState !== undefined) {
        CampaignRoutes.#assertNewCampaignSceneState(body.sceneState);
      }
      const warnings = await this.#modelChecks.checkOptionalSlotModels(body.models, { signal });
      const created = this.#store.createCampaign(body);
      reply.code(HttpStatus.Created).send(CampaignRoutes.#withWarnings(created, warnings));
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createCampaignFromWizard(request, reply) {
    const settings = CampaignRoutes.#Settings;
    await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
      const body = await RequestChecks.readCheckedBody(
        request.raw,
        SqliteStore.Settings.WizardAllowedKeys,
        settings.Label.Wizard,
        { maxBytes: BuilderDraftRoutes.MaxBodyBytes },
      );
      if (body.sceneState !== undefined) {
        CampaignRoutes.#assertNewCampaignSceneState(body.sceneState);
        RequestChecks.assertSceneStateStyles(body.sceneState);
      }
      if (body.player !== undefined && body.player !== null) {
        RequestChecks.assertPlainObject(body.player, settings.Messages.WizardPlayerNotObject);
        RequestChecks.assertAllowedKeys(body.player, SqliteStore.Settings.WizardPlayerKeys, settings.Label.WizardPlayer);
        RequestChecks.assertCharacterIdentity(body.player);
      }
      if (body.cast !== undefined) {
        if (!Array.isArray(body.cast)) {
          throw HttpError.create(HttpStatus.BadRequest, settings.Messages.WizardCastNotArray);
        }
        for (const castItem of body.cast) {
          RequestChecks.assertPlainObject(castItem, settings.Messages.WizardCastItemNotObject);
          RequestChecks.assertAllowedKeys(castItem, SqliteStore.Settings.WizardCastKeys, settings.Label.WizardCast);
          RequestChecks.assertCharacterIdentity(castItem);
          if (castItem.presetRelationships !== undefined) {
            try {
              CharacterTemplate.validatePresetRelationships(castItem.presetRelationships);
            } catch (validationError) {
              if (validationError instanceof TypeError || validationError instanceof RangeError) {
                throw HttpError.create(HttpStatus.BadRequest, validationError.message);
              }
              throw validationError;
            }
          }
          if (castItem.lorebookEntries !== undefined) {
            if (!Array.isArray(castItem.lorebookEntries)) {
              throw HttpError.create(HttpStatus.BadRequest, settings.Messages.WizardLorebookNotArray);
            }
            const remainingLorebook = [];
            const convertedPresets = Array.isArray(castItem.presetRelationships)
              ? [...castItem.presetRelationships]
              : [];
            let convertedLegacy = false;
            for (const lorebookEntry of castItem.lorebookEntries) {
              RequestChecks.assertPlainObject(lorebookEntry, settings.Messages.WizardLorebookItemNotObject);
              RequestChecks.assertAllowedKeys(
                lorebookEntry,
                SqliteStore.Settings.WizardLorebookEntryKeys,
                settings.Label.WizardLorebookEntry,
              );
              if (lorebookEntry.kind === EntryKind.Relationship) {
                const cleanText = CardEntryRules.checkText(lorebookEntry.text);
                if (typeof lorebookEntry.about !== settings.StringType) {
                  throw HttpError.create(
                    HttpStatus.BadRequest,
                    CardEntryRules.Settings.Messages.notString(CardEntryRules.Settings.AboutField),
                  );
                }
                const aboutProblem = CardEntryRules.findAboutProblem(lorebookEntry.about);
                if (aboutProblem !== null) {
                  throw HttpError.create(HttpStatus.BadRequest, aboutProblem);
                }
                convertedPresets.push({
                  toLabel: lorebookEntry.about.trim(),
                  bond: cleanText,
                  temperature: settings.EmptyText,
                  visibility: WorldStateVisibility.Hidden,
                  pinned: true,
                  facets: [],
                  milestones: [],
                });
                convertedLegacy = true;
                continue;
              }
              if (!SqliteStore.Settings.EntryListKindOrder.includes(lorebookEntry.kind)) {
                throw HttpError.create(HttpStatus.BadRequest, SqliteStore.Settings.EntryMessages.UnknownKind);
              }
              CardEntryRules.checkText(lorebookEntry.text);
              CardEntryRules.checkAbout(lorebookEntry.kind, lorebookEntry.about);
              remainingLorebook.push(lorebookEntry);
            }
            if (convertedLegacy) {
              castItem.lorebookEntries = remainingLorebook;
              castItem.presetRelationships = convertedPresets;
            }
          }
        }
      }
      const warnings = await this.#modelChecks.checkOptionalSlotModels(body.models, { signal });
      const created = this.#store.createCampaignFromWizard(body);
      let characters = created.characters;
      if (created.campaign.campaignType === CampaignType.Ensemble && characters.length > settings.Zero) {
        characters = this.#store.runTransaction(() => {
          const hasAppearanceToFile = created.characters.some(
            (character) =>
              !character.archived &&
              CardFiling.changedFields(CharacterCard.empty(), character.card).length > settings.Zero,
          );
          if (!hasAppearanceToFile && this.#store.getScribeBook(created.campaign.id) === null) {
            return created.characters;
          }
          const withSubjects = created.characters.map((character) => {
            if (character.archived && character.scribeSubjectId === null) {
              return character;
            }
            return this.#bookSync.syncCharacterSubjectInBook(created.campaign.id, character);
          });
          return withSubjects.map((character) => {
            return this.#bookSync.syncCharacterInBook(created.campaign.id, character, CharacterCard.empty());
          });
        });
      }
      reply.code(HttpStatus.Created).send(CampaignRoutes.#withWarnings({ ...created, characters }, warnings));
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateCampaign(request, reply) {
    const settings = CampaignRoutes.#Settings;
    const { campaignId } = request.params;
    await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
      const body = await Security.readJsonBody(request.raw);
      const existingCampaign = this.#campaignGate.requireCampaign(campaignId);
      if (Object.hasOwn(body, CampaignRoutes.#CampaignTypeField)) {
        throw HttpError.create(HttpStatus.BadRequest, SqliteStore.Settings.SoloMessages.CampaignTypeImmutable);
      }
      if (
        body.sceneState !== undefined ||
        body.playerCharacterId !== undefined ||
        body[CampaignRoutes.#EncounterConfigField] !== undefined ||
        body[SqliteStore.Settings.EncounterNpcPresenceField] !== undefined
      ) {
        this.#campaignGate.requireIdleCampaign(campaignId);
      }
      if (body.sceneState !== undefined) {
        RequestChecks.assertSceneStateStyles(body.sceneState);
        if (Object.hasOwn(body.sceneState, settings.FlashbackField)) {
          const incomingFlashback = body.sceneState.flashback;
          const existingFlashback = existingCampaign.sceneState.flashback ?? null;
          const flashbackChanged =
            incomingFlashback === undefined ||
            JSON.stringify(incomingFlashback) !== JSON.stringify(existingFlashback);
          if (flashbackChanged) {
            throw HttpError.create(HttpStatus.BadRequest, settings.Messages.DirectFlashbackPatch);
          }
        }
        if (existingCampaign.sceneState.flashback !== null) {
          for (const lockedField of settings.ClockLockedFields) {
            if (!Object.hasOwn(body.sceneState, lockedField) || body.sceneState[lockedField] === undefined) {
              continue;
            }
            const incomingValue = body.sceneState[lockedField] ?? null;
            const existingValue = existingCampaign.sceneState[lockedField] ?? null;
            const valuesDiffer =
              lockedField === CampaignRoutes.#TimeLabelField &&
              typeof incomingValue === settings.StringType &&
              typeof existingValue === settings.StringType
                ? incomingValue.trim().toLowerCase() !== existingValue.trim().toLowerCase()
                : incomingValue !== existingValue;
            if (valuesDiffer) {
              throw HttpError.create(HttpStatus.Conflict, settings.Messages.ClockLockedDuringFlashback);
            }
          }
        }
        const idsToCheck = [];
        if (Array.isArray(body.sceneState.presentIds)) {
          idsToCheck.push(...body.sceneState.presentIds);
        }
        if (Array.isArray(body.sceneState.remoteIds)) {
          idsToCheck.push(...body.sceneState.remoteIds);
        }
        for (const charId of idsToCheck) {
          if (CampaignRoutes.#isBlankId(charId)) {
            throw HttpError.create(HttpStatus.BadRequest, settings.Messages.SceneCharacterIdInvalid);
          }
          this.#requireCampaignCharacter(campaignId, charId);
        }
      }
      if (body.playerCharacterId !== undefined) {
        if (body.playerCharacterId !== null && CampaignRoutes.#isBlankId(body.playerCharacterId)) {
          throw HttpError.create(HttpStatus.BadRequest, settings.Messages.PlayerCharacterIdInvalid);
        }
      }
      const warnings = await this.#modelChecks.checkOptionalSlotModels(body.models, {
        signal,
        storedModels: existingCampaign.models,
      });
      const updated = body.playerCharacterId === undefined
        ? this.#store.updateCampaign(campaignId, body)
        : this.#store.runTransaction(() => {
            const allCharacters = this.#scribeService.listAllCharacters(campaignId);
            if (body.playerCharacterId !== null) {
              const targetCharacter = this.#requireCampaignCharacter(campaignId, body.playerCharacterId);
              if (targetCharacter.archived === true) {
                throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ArchivedPlayerCharacter);
              }
              for (const character of allCharacters) {
                if (character.isPlayer === true && character.id !== targetCharacter.id) {
                  this.#clearPlayerFlag(campaignId, character.id);
                }
              }
              if (!targetCharacter.isPlayer) {
                this.#store.updateCharacter(campaignId, targetCharacter.id, { isPlayer: true });
              }
            } else {
              for (const character of allCharacters) {
                if (character.isPlayer === true) {
                  this.#clearPlayerFlag(campaignId, character.id);
                }
              }
            }
            return this.#store.updateCampaign(campaignId, body);
          });
      RequestChecks.requireFound(updated, CampaignGate.campaignNotFoundMessage(campaignId));
      reply.code(HttpStatus.Ok).send(CampaignRoutes.#withWarnings(updated, warnings));
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteCampaign(request, reply) {
    const settings = CampaignRoutes.#Settings;
    const { campaignId } = request.params;
    this.#campaignGate.requireIdleExistingCampaign(campaignId);
    this.#assertOperationCountAtMost(campaignId, settings.Zero);
    const deleted = await this.#campaignGate.withCampaignLock(campaignId, { exclusive: true }, async () => {
      this.#assertOperationCountAtMost(campaignId, settings.One);
      this.#campaignGate.beginDelete(campaignId);
      try {
        await this.#campaignGate.abortCampaignBookkeeping(campaignId, { clearStatus: true });
        this.#assertOperationCountAtMost(campaignId, settings.One);
        return this.#store.deleteCampaign(campaignId);
      } finally {
        this.#campaignGate.endDelete(campaignId);
      }
    });
    RequestChecks.requireDeleted(deleted, CampaignGate.campaignNotFoundMessage(campaignId));
    reply.code(HttpStatus.Ok).send({ deleted: true });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getBookkeepingStatus(request, reply) {
    const settings = CampaignRoutes.#Settings;
    const { campaignId } = request.params;
    this.#campaignGate.requireCampaign(campaignId);
    const status = typeof this.#turnEngine.getBookkeepingStatus === settings.FunctionType
      ? this.#turnEngine.getBookkeepingStatus(campaignId)
      : settings.DefaultIdleStatus;
    const lastError = typeof status.lastError === settings.StringType
      ? this.#secretRedactor.redact(status.lastError)
      : null;
    reply.code(HttpStatus.Ok).send({
      pending: Boolean(status.pending),
      lastCompletedSeq: status.lastCompletedSeq,
      lastError,
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getProtocol(request, reply) {
    const { campaignId } = request.params;
    this.#campaignGate.requireCampaign(campaignId);
    reply.code(HttpStatus.Ok).send({
      groups: RuleGroups.group(this.#store.listCampaignRules(campaignId)),
      sceneStyles: this.#store.getCampaignSceneStyles(campaignId),
      customizedStyles: this.#store.listCampaignCustomizedSceneStyles(campaignId),
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async saveAsWorldTemplate(request, reply) {
    const { campaignId } = request.params;
    const body = await this.#campaignGate.readCampaignBody(
      campaignId,
      request.raw,
      LibraryStore.Settings.SaveWorldOptionsKeys,
      CampaignRoutes.#Settings.Label.SaveWorldTemplate,
    );
    const template = RequestChecks.requireFound(
      this.#store.saveWorldTemplateFromCampaign(campaignId, body),
      CampaignGate.campaignNotFoundMessage(campaignId),
    );
    reply.code(HttpStatus.Created).send({ template });
    return reply;
  }
}
