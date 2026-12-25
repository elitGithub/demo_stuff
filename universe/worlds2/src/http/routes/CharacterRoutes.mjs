import { CharacterCard } from '../../store/CharacterCard.mjs';
import { LibraryStore } from '../../store/LibraryStore.mjs';
import { SqliteStore } from '../../store/SqliteStore.mjs';
import { EntryState } from '../../store/enums/EntryState.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { ModelChecks } from '../ModelChecks.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class CharacterRoutes {
  static #PatchKeys = Object.freeze([
    'slug',
    'name',
    'aliases',
    'isPlayer',
    'tier',
    'modelOverride',
    'card',
    SqliteStore.Settings.GlossaryFieldNames.KnowledgeDomains,
    SqliteStore.Settings.CharacterRelationFields.KnownGlossaryIds,
    SqliteStore.Settings.CharacterRelationFields.KnownHiddenFeatureCharacterIds,
    'avatarToken',
    'avatarInitials',
    'archived',
  ]);

  static #Settings = Object.freeze({
    CharactersPath: '/api/campaigns/:campaignId/characters',
    CharacterPath: '/api/campaigns/:campaignId/characters/:characterId',
    EntriesPath: '/api/campaigns/:campaignId/characters/:characterId/entries',
    EntryPath: '/api/campaigns/:campaignId/characters/:characterId/entries/:entryId',
    EntryHistoryPath: '/api/campaigns/:campaignId/characters/:characterId/entries/:entryId/history',
    AvatarPath: '/api/campaigns/:campaignId/characters/:characterId/avatar',
    AvatarGeneratePath: '/api/campaigns/:campaignId/characters/:characterId/avatar/generate',
    SaveToLibraryPath: '/api/campaigns/:campaignId/characters/:characterId/save-to-library',
    CreateKeys: Object.freeze([...CharacterRoutes.#PatchKeys, SqliteStore.Settings.SourceTemplateIdField]),
    EntryCreateKeys: Object.freeze(['kind', 'about', 'text']),
    EntryEditKeys: Object.freeze(['text']),
    NoKeys: Object.freeze([]),
    Decision: Object.freeze({
      Retire: 'retire',
      Restore: 'restore',
      Keep: 'keep',
    }),
    IncludeArchivedParam: 'includeArchived',
    StateParam: 'state',
    NewCharacterName: 'The new character',
    Zero: 0,
    Label: Object.freeze({
      Character: 'character',
      Entry: 'entry',
      SaveCharacterTemplate: 'saveCharacterTemplate',
    }),
    CharacterNotFoundPrefix: 'Character not found: ',
    AvatarNotFoundPrefix: 'Avatar not found for character: ',
    Messages: Object.freeze({
      InvalidIncludeArchived: 'includeArchived must be true or false.',
      ArchivedPlayer: 'Archived character cannot be marked as active player.',
      IsPlayerType: 'isPlayer must be a boolean.',
      ArchivedType: 'archived must be a boolean.',
    }),
  });

  #store;
  #campaignGate;
  #streamRunner;
  #avatarResponder;
  #modelAvailability;
  #scribeService;
  #bookSync;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, CharacterRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
    this.#streamRunner = services.streamRunner;
    this.#avatarResponder = services.avatarResponder;
    this.#modelAvailability = services.modelAvailability;
    this.#scribeService = services.scribeService;
    this.#bookSync = services.bookSync;
  }

  /**
   * @param {string} characterId
   * @returns {string}
   */
  static #characterNotFoundMessage(characterId) {
    return `${CharacterRoutes.#Settings.CharacterNotFoundPrefix}${characterId}`;
  }

  /**
   * @param {object | null} character
   * @param {string} characterId
   * @returns {object}
   * @throws {Error}
   */
  static #requireFoundCharacter(character, characterId) {
    return RequestChecks.requireFound(character, CharacterRoutes.#characterNotFoundMessage(characterId));
  }

  /**
   * @param {unknown} name
   * @returns {boolean}
   */
  static #hasName(name) {
    return typeof name === SqliteStore.Settings.StringType && name.trim().length > CharacterRoutes.#Settings.Zero;
  }

  /**
   * @param {unknown} name
   * @param {string} fallbackName
   * @returns {string}
   */
  static #chooseName(name, fallbackName) {
    return CharacterRoutes.#hasName(name) ? name.trim() : fallbackName;
  }

  /**
   * @param {unknown} isPlayer
   * @param {unknown} isArchived
   * @returns {void}
   * @throws {Error}
   */
  static #assertNotArchivedPlayer(isPlayer, isArchived) {
    if (isPlayer === true && isArchived === true) {
      throw HttpError.create(HttpStatus.BadRequest, CharacterRoutes.#Settings.Messages.ArchivedPlayer);
    }
  }

  /**
   * @param {import('fastify').FastifyReply} reply
   * @param {object | null} character
   * @param {string} characterId
   * @returns {void}
   * @throws {Error}
   */
  static #sendCharacter(reply, character, characterId) {
    reply.code(HttpStatus.Ok).send({ character: CharacterRoutes.#requireFoundCharacter(character, characterId) });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {object}
   * @throws {Error}
   */
  #findCharacter(campaignId, characterId) {
    return CharacterRoutes.#requireFoundCharacter(this.#store.getCharacter(campaignId, characterId), characterId);
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {{campaign: object, character: object}}
   * @throws {Error}
   */
  #requireScopedCharacter(campaignId, characterId) {
    const campaign = this.#campaignGate.requireCampaign(campaignId);
    const character = this.#findCharacter(campaignId, characterId);
    return { campaign, character };
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {string | null} entryId
   * @returns {void}
   * @throws {Error}
   */
  #requireEntryScope(campaignId, characterId, entryId) {
    this.#campaignGate.requireCampaign(campaignId);
    RequestChecks.requireFound(this.#store.getCharacter(campaignId, characterId));
    if (entryId !== null && !this.#store.hasCardEntry(campaignId, characterId, entryId)) {
      throw HttpError.create(HttpStatus.NotFound, RequestChecks.NotFoundMessage);
    }
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {readonly string[]} allowedKeys
   * @param {{allowEmpty?: boolean}} [readOptions]
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  async #readIdleEntryBody(request, allowedKeys, readOptions = {}) {
    const { campaignId, characterId, entryId = null } = request.params;
    this.#requireEntryScope(campaignId, characterId, entryId);
    const body = await RequestChecks.readCheckedBody(
      request.raw,
      allowedKeys,
      CharacterRoutes.#Settings.Label.Entry,
      readOptions,
    );
    this.#campaignGate.requireIdleCampaign(campaignId);
    return body;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @param {{characterName: string, storedOverride: string | null, body: Record<string, unknown>}} options
   * @returns {Promise<string[]>}
   * @throws {Error}
   */
  async #checkModelOverride(request, reply, { characterName, storedOverride, body }) {
    if (body.modelOverride === undefined) {
      return [];
    }
    if (body.modelOverride !== null && typeof body.modelOverride !== SqliteStore.Settings.StringType) {
      throw HttpError.create(HttpStatus.BadRequest, ModelChecks.InvalidOverrideMessage);
    }
    const overrideChecks = await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
      return await this.#modelAvailability.checkOverrideChange(
        characterName,
        storedOverride,
        body.modelOverride,
        { signal },
      );
    });
    return ModelChecks.requireAccepted(overrideChecks);
  }

  /**
   * @param {string} campaignId
   * @param {unknown} rawSubjectIds
   * @returns {Array<{id: string, beforeCard: CharacterCard}>}
   * @throws {RangeError}
   */
  #snapshotHiddenFeatureSubjects(campaignId, rawSubjectIds) {
    const settings = CharacterRoutes.#Settings;
    if (!Array.isArray(rawSubjectIds) || rawSubjectIds.length === settings.Zero) {
      return [];
    }
    const seenIds = new Set();
    const snapshots = [];
    for (const candidateId of rawSubjectIds) {
      if (typeof candidateId !== SqliteStore.Settings.StringType) {
        continue;
      }
      const trimmedId = candidateId.trim();
      if (trimmedId.length === settings.Zero || seenIds.has(trimmedId)) {
        continue;
      }
      seenIds.add(trimmedId);
      const subject = this.#store.getCharacter(campaignId, trimmedId);
      if (subject !== null) {
        snapshots.push({ id: subject.id, beforeCard: subject.card });
      }
    }
    return snapshots;
  }

  /**
   * @param {string} campaignId
   * @param {ReadonlyArray<{id: string, beforeCard: CharacterCard}>} subjectSnapshots
   * @returns {void}
   * @throws {Error}
   */
  #resyncHiddenFeatureSubjects(campaignId, subjectSnapshots) {
    for (const snapshot of subjectSnapshots) {
      const updatedSubject = this.#store.getCharacter(campaignId, snapshot.id);
      if (updatedSubject !== null) {
        this.#bookSync.syncCharacterInBook(campaignId, updatedSubject, snapshot.beforeCard);
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {object} character
   * @returns {Readonly<Record<string, string>>}
   * @throws {Error}
   */
  #bookHints(campaignId, character) {
    if (character.scribeSubjectId === null || this.#store.getScribeBook(campaignId) === null) {
      return Object.freeze({});
    }
    const { state } = this.#scribeService.loadState(campaignId);
    return this.#scribeService.bookHints({ state, subjectId: character.scribeSubjectId, card: character.card });
  }

  /**
   * @param {string} campaignId
   * @param {{playerCharacterId: string | null}} latestCampaign
   * @param {string} characterId
   * @returns {void}
   * @throws {Error}
   */
  #clearFormerPlayer(campaignId, latestCampaign, characterId) {
    if (latestCampaign.playerCharacterId !== null && latestCampaign.playerCharacterId !== characterId) {
      this.#store.updateCharacter(campaignId, latestCampaign.playerCharacterId, { isPlayer: false });
    }
  }

  /**
   * @param {string} campaignId
   * @param {object} character
   * @param {CharacterCard} beforeCard
   * @param {ReadonlyArray<{id: string, beforeCard: CharacterCard}>} subjectSnapshots
   * @returns {object}
   * @throws {Error}
   */
  #fileSavedCharacter(campaignId, character, beforeCard, subjectSnapshots) {
    const settings = CharacterRoutes.#Settings;
    let filed = this.#bookSync.syncCharacterInBook(campaignId, character, beforeCard);
    if (
      subjectSnapshots.length > settings.Zero &&
      filed.scribeSubjectId === null &&
      !filed.archived &&
      subjectSnapshots.some((snapshot) => snapshot.beforeCard.hiddenFeatures.trim().length > settings.Zero)
    ) {
      filed = this.#bookSync.syncCharacterSubjectInBook(campaignId, filed);
    }
    this.#resyncHiddenFeatureSubjects(campaignId, subjectSnapshots);
    return { ...filed, bookHints: this.#bookHints(campaignId, filed) };
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = CharacterRoutes.#Settings;
    table.add(settings.CharactersPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listCharacters.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createCharacter.bind(this) },
    });
    table.add(settings.CharacterPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getCharacter.bind(this) },
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.updateCharacter.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteCharacter.bind(this) },
    });
    table.add(settings.EntriesPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listEntries.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createEntry.bind(this) },
    });
    table.add(settings.EntryPath, {
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.updateEntry.bind(this) },
    });
    table.add(settings.EntryHistoryPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listEntryHistory.bind(this) },
    });
    for (const decision of Object.values(settings.Decision)) {
      table.add(`${settings.EntryPath}/${decision}`, {
        [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.decideEntry.bind(this), value: decision },
      });
    }
    table.add(settings.AvatarPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getAvatar.bind(this) },
      [HttpMethod.Put]: { bucket: RouteBucket.Api, handler: this.putAvatar.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteAvatar.bind(this) },
    });
    table.add(settings.AvatarGeneratePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.generateAvatar.bind(this) },
    });
    table.add(settings.SaveToLibraryPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.saveToLibrary.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listCharacters(request, reply) {
    const settings = CharacterRoutes.#Settings;
    const { campaignId } = request.params;
    const { searchParams } = request.worldsContext;
    this.#campaignGate.requireCampaign(campaignId);
    let includeArchived = false;
    if (searchParams.has(settings.IncludeArchivedParam)) {
      const rawInclude = searchParams.get(settings.IncludeArchivedParam);
      if (rawInclude === RequestChecks.TrueText) {
        includeArchived = true;
      } else if (rawInclude === RequestChecks.FalseText) {
        includeArchived = false;
      } else {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidIncludeArchived);
      }
    }
    const { limit, after, q: rawQuery } = RequestChecks.parseListQuery(searchParams);
    RequestChecks.assertQueryWithinLimit(rawQuery, SqliteStore.Settings.MaxCharacterQueryLength);
    reply.code(HttpStatus.Ok).send(
      this.#store.listCharacters(campaignId, { includeArchived, limit, after, query: rawQuery }),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createCharacter(request, reply) {
    const settings = CharacterRoutes.#Settings;
    const { campaignId } = request.params;
    const body = await this.#campaignGate.readCampaignBody(
      campaignId,
      request.raw,
      settings.CreateKeys,
      settings.Label.Character,
    );
    RequestChecks.assertCharacterIdentity(body);
    CharacterRoutes.#assertNotArchivedPlayer(body.isPlayer, body.archived);
    const createWarnings = await this.#checkModelOverride(request, reply, {
      characterName: CharacterRoutes.#chooseName(body.name, settings.NewCharacterName),
      storedOverride: null,
      body,
    });
    this.#campaignGate.requireIdleCampaign(campaignId);

    const created = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      return this.#store.runTransaction(() => {
        if (CharacterRoutes.#hasName(body.name)) {
          this.#store.assertUniqueCharacterName(campaignId, body.name);
        }
        const affectedSubjects = this.#snapshotHiddenFeatureSubjects(
          campaignId,
          body.knownHiddenFeatureCharacterIds,
        );
        const character = this.#store.createCharacter(campaignId, body);
        const latestCampaign = this.#store.getCampaign(campaignId);
        if (character.isPlayer && latestCampaign !== null) {
          this.#clearFormerPlayer(campaignId, latestCampaign, character.id);
          this.#store.updateCampaign(campaignId, { playerCharacterId: character.id });
        }
        return this.#fileSavedCharacter(campaignId, character, CharacterCard.empty(), affectedSubjects);
      });
    });

    reply.code(HttpStatus.Created).send({ ...created, warnings: createWarnings });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getCharacter(request, reply) {
    const { campaignId, characterId } = request.params;
    const { character } = this.#requireScopedCharacter(campaignId, characterId);
    reply.code(HttpStatus.Ok).send({ ...character, bookHints: this.#bookHints(campaignId, character) });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateCharacter(request, reply) {
    const settings = CharacterRoutes.#Settings;
    const { campaignId, characterId } = request.params;
    const { character: existingCharacter } = this.#requireScopedCharacter(campaignId, characterId);
    const body = await RequestChecks.readCheckedBody(request.raw, CharacterRoutes.#PatchKeys, settings.Label.Character);
    RequestChecks.assertCharacterIdentity(body);
    if (body.isPlayer !== undefined && typeof body.isPlayer !== SqliteStore.Settings.BooleanType) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.IsPlayerType);
    }
    if (body.archived !== undefined && typeof body.archived !== SqliteStore.Settings.BooleanType) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ArchivedType);
    }
    const updateWarnings = await this.#checkModelOverride(request, reply, {
      characterName: CharacterRoutes.#chooseName(body.name, existingCharacter.name),
      storedOverride: existingCharacter.modelOverride,
      body,
    });
    this.#campaignGate.requireIdleCampaign(campaignId);

    const updated = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      return this.#store.runTransaction(() => {
        const freshExisting = this.#findCharacter(campaignId, characterId);
        const willBeArchived =
          body.archived === true || (freshExisting.archived === true && body.archived !== false);
        CharacterRoutes.#assertNotArchivedPlayer(body.isPlayer, willBeArchived);
        const effectivePatch = body.archived === true && freshExisting.isPlayer === true
          ? { ...body, isPlayer: false }
          : body;

        let affectedSubjects = [];
        if (Array.isArray(body.knownHiddenFeatureCharacterIds)) {
          const previousSubjectIds = new Set(freshExisting.knownHiddenFeatureCharacterIds);
          const nextSubjectIds = new Set();
          for (const candidateId of body.knownHiddenFeatureCharacterIds) {
            if (
              typeof candidateId === SqliteStore.Settings.StringType &&
              candidateId.trim().length > settings.Zero
            ) {
              nextSubjectIds.add(candidateId.trim());
            }
          }
          const changedSubjectIds = [];
          for (const previousId of previousSubjectIds) {
            if (!nextSubjectIds.has(previousId)) {
              changedSubjectIds.push(previousId);
            }
          }
          for (const nextId of nextSubjectIds) {
            if (!previousSubjectIds.has(nextId)) {
              changedSubjectIds.push(nextId);
            }
          }
          affectedSubjects = this.#snapshotHiddenFeatureSubjects(campaignId, changedSubjectIds);
        }

        const character = CharacterRoutes.#requireFoundCharacter(
          this.#store.updateCharacter(campaignId, characterId, effectivePatch),
          characterId,
        );
        const latestCampaign = this.#store.getCampaign(campaignId);
        if (character.isPlayer && latestCampaign !== null) {
          this.#clearFormerPlayer(campaignId, latestCampaign, character.id);
          if (latestCampaign.playerCharacterId !== character.id) {
            this.#store.updateCampaign(campaignId, { playerCharacterId: character.id });
          }
        } else if (!character.isPlayer && latestCampaign !== null && latestCampaign.playerCharacterId === character.id) {
          this.#store.updateCampaign(campaignId, { playerCharacterId: null });
        }
        const isUnarchiving = freshExisting.archived === true && body.archived === false;
        if (isUnarchiving && character.knownHiddenFeatureCharacterIds.length > settings.Zero) {
          const alreadyAffectedIds = new Set(affectedSubjects.map((snapshot) => snapshot.id));
          for (const linkedSubjectId of character.knownHiddenFeatureCharacterIds) {
            if (alreadyAffectedIds.has(linkedSubjectId)) {
              continue;
            }
            const linkedSubject = this.#store.getCharacter(campaignId, linkedSubjectId);
            if (linkedSubject !== null) {
              const priorKnowers = linkedSubject.card.hiddenFeaturesKnownBy.filter(
                (knowerId) => knowerId !== character.id,
              );
              affectedSubjects.push({
                id: linkedSubject.id,
                beforeCard: new CharacterCard({
                  ...linkedSubject.card.toObject(),
                  hiddenFeaturesKnownBy: priorKnowers,
                }),
              });
              alreadyAffectedIds.add(linkedSubject.id);
            }
          }
        }
        return this.#fileSavedCharacter(campaignId, character, freshExisting.card, affectedSubjects);
      });
    });

    reply.code(HttpStatus.Ok).send({ ...updated, warnings: updateWarnings });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteCharacter(request, reply) {
    const { campaignId, characterId } = request.params;
    this.#requireScopedCharacter(campaignId, characterId);
    this.#campaignGate.requireIdleCampaign(campaignId);
    const deleted = await this.#campaignGate.withExclusiveLockAfterBookkeeping(campaignId, () => {
      return this.#store.runTransaction(() => {
        const freshExisting = this.#store.getCharacter(campaignId, characterId);
        if (freshExisting === null) {
          return false;
        }
        const affectedSubjects = this.#snapshotHiddenFeatureSubjects(
          campaignId,
          freshExisting.knownHiddenFeatureCharacterIds,
        );
        const wasDeleted = this.#store.deleteCharacter(campaignId, characterId);
        if (!wasDeleted) {
          return false;
        }
        this.#resyncHiddenFeatureSubjects(campaignId, affectedSubjects);
        return true;
      });
    });
    RequestChecks.requireDeleted(deleted, CharacterRoutes.#characterNotFoundMessage(characterId));
    reply.code(HttpStatus.Ok).send({ deleted: true });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listEntries(request, reply) {
    const settings = CharacterRoutes.#Settings;
    const { campaignId, characterId } = request.params;
    const { searchParams } = request.worldsContext;
    this.#requireEntryScope(campaignId, characterId, null);
    const { limit, after } = RequestChecks.parseListQuery(searchParams);
    const state = searchParams.has(settings.StateParam) ? searchParams.get(settings.StateParam) : EntryState.Current;
    reply.code(HttpStatus.Ok).send(
      RequestChecks.requireFound(this.#store.listCardEntries(campaignId, characterId, { state, limit, after })),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createEntry(request, reply) {
    const { campaignId, characterId } = request.params;
    const body = await this.#readIdleEntryBody(request, CharacterRoutes.#Settings.EntryCreateKeys);
    reply.code(HttpStatus.Created).send(
      RequestChecks.requireFound(this.#store.createCardEntry(campaignId, characterId, body)),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateEntry(request, reply) {
    const { campaignId, characterId, entryId } = request.params;
    const body = await this.#readIdleEntryBody(request, CharacterRoutes.#Settings.EntryEditKeys);
    reply.code(HttpStatus.Ok).send(
      RequestChecks.requireFound(this.#store.editCardEntry(campaignId, characterId, entryId, body)),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listEntryHistory(request, reply) {
    const { campaignId, characterId, entryId } = request.params;
    this.#requireEntryScope(campaignId, characterId, entryId);
    const { limit, after } = RequestChecks.parseListQuery(request.worldsContext.searchParams);
    reply.code(HttpStatus.Ok).send(
      RequestChecks.requireFound(
        this.#store.listCardEntryHistory(campaignId, characterId, entryId, { limit, after }),
      ),
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async decideEntry(request, reply) {
    const settings = CharacterRoutes.#Settings;
    const { campaignId, characterId, entryId } = request.params;
    const decision = request.routeOptions.config.value;
    await this.#readIdleEntryBody(request, settings.NoKeys, { allowEmpty: true });
    let entry;
    if (decision === settings.Decision.Retire) {
      entry = this.#store.retireCardEntry(campaignId, characterId, entryId);
    } else if (decision === settings.Decision.Restore) {
      entry = this.#store.restoreCardEntry(campaignId, characterId, entryId);
    } else {
      entry = this.#store.keepCardEntry(campaignId, characterId, entryId);
    }
    reply.code(HttpStatus.Ok).send(RequestChecks.requireFound(entry));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getAvatar(request, reply) {
    const { campaignId, characterId } = request.params;
    const { character } = this.#requireScopedCharacter(campaignId, characterId);
    const avatar = this.#store.getCharacterAvatar(campaignId, characterId);
    RequestChecks.requireFound(avatar, `${CharacterRoutes.#Settings.AvatarNotFoundPrefix}${characterId}`);
    this.#avatarResponder.sendAvatarBlob(request.raw, reply.raw, {
      entityId: character.id,
      avatar,
      searchParams: request.worldsContext.searchParams,
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async putAvatar(request, reply) {
    const { campaignId, characterId } = request.params;
    this.#requireScopedCharacter(campaignId, characterId);
    const upload = await this.#avatarResponder.readValidatedAvatarUpload(request.raw);
    CharacterRoutes.#sendCharacter(
      reply,
      this.#store.upsertCharacterAvatar(campaignId, characterId, upload),
      characterId,
    );
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteAvatar(request, reply) {
    const { campaignId, characterId } = request.params;
    this.#campaignGate.requireCampaign(campaignId);
    CharacterRoutes.#sendCharacter(reply, this.#store.deleteCharacterAvatar(campaignId, characterId), characterId);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async generateAvatar(request, reply) {
    const { campaignId, characterId } = request.params;
    const { campaign, character } = this.#requireScopedCharacter(campaignId, characterId);
    const generated = await this.#avatarResponder.generateAvatarImage(request.raw, reply.raw, {
      campaignId,
      campaignTitle: campaign.title,
      characterName: character.name,
    });
    reply.code(HttpStatus.Ok).send(generated);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async saveToLibrary(request, reply) {
    const { campaignId, characterId } = request.params;
    this.#requireScopedCharacter(campaignId, characterId);
    const body = await RequestChecks.readCheckedBody(
      request.raw,
      LibraryStore.Settings.SaveCharacterOptionsKeys,
      CharacterRoutes.#Settings.Label.SaveCharacterTemplate,
      { allowEmpty: true },
    );
    const characterTemplate = CharacterRoutes.#requireFoundCharacter(
      this.#store.saveCharacterTemplateFromCampaign(campaignId, characterId, body),
      characterId,
    );
    reply.code(HttpStatus.Created).send({ characterTemplate });
    return reply;
  }
}
