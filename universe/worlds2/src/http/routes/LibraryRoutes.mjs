import { CharacterTemplate } from '../../store/CharacterTemplate.mjs';
import { LibraryStore } from '../../store/LibraryStore.mjs';
import { WorldTemplate } from '../../store/WorldTemplate.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { Security } from '../Security.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class LibraryRoutes {
  static #Settings = Object.freeze({
    WorldTemplatesPath: '/api/library/world-templates',
    RestoreStartersPath: '/api/library/world-templates/restore-starters',
    WorldTemplatePath: '/api/library/world-templates/:templateId',
    WorldTemplateDuplicatePath: '/api/library/world-templates/:templateId/duplicate',
    WorldTemplatePreviewPath: '/api/library/world-templates/:templateId/preview',
    CharacterTemplatesPath: '/api/library/characters',
    CharacterTemplatePath: '/api/library/characters/:templateId',
    CharacterTemplateDuplicatePath: '/api/library/characters/:templateId/duplicate',
    AvatarPath: '/api/library/characters/:templateId/avatar',
    AvatarGeneratePath: '/api/library/characters/:templateId/avatar/generate',
    NotServicesMessage: 'LibraryRoutes services must be an HttpServices.',
    WorldTemplateMaxBodyBytes: 768 * 1024,
    RoleParam: 'role',
    StringType: 'string',
    EmptyText: '',
    Zero: 0,
    Label: Object.freeze({
      WorldTemplate: 'worldTemplate',
      WorldTemplateDuplicate: 'worldTemplateDuplicate',
      WorldTemplatePreview: 'worldTemplatePreview',
      WorldTemplateRestore: 'worldTemplateRestore',
      CharacterTemplate: 'characterTemplate',
      CharacterTemplateDuplicate: 'characterTemplateDuplicate',
    }),
    WorldTemplateNotFoundPrefix: 'World template not found: ',
    CharacterTemplateNotFoundPrefix: 'Character template not found: ',
    AvatarNotFoundPrefix: 'Avatar not found for character template: ',
  });

  #store;
  #avatarResponder;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    if (!(services instanceof HttpServices)) {
      throw new TypeError(LibraryRoutes.#Settings.NotServicesMessage);
    }
    this.#store = services.store;
    this.#avatarResponder = services.avatarResponder;
  }

  /**
   * @param {string} templateId
   * @returns {Error}
   */
  static #worldTemplateNotFound(templateId) {
    return HttpError.create(
      HttpStatus.NotFound,
      `${LibraryRoutes.#Settings.WorldTemplateNotFoundPrefix}${templateId}`,
    );
  }

  /**
   * @param {object | null} template
   * @param {string} templateId
   * @returns {object}
   * @throws {Error}
   */
  static #requireWorldTemplate(template, templateId) {
    if (template === null) {
      throw LibraryRoutes.#worldTemplateNotFound(templateId);
    }
    return template;
  }

  /**
   * @param {string} templateId
   * @returns {Error}
   */
  static #characterTemplateNotFound(templateId) {
    return HttpError.create(
      HttpStatus.NotFound,
      `${LibraryRoutes.#Settings.CharacterTemplateNotFoundPrefix}${templateId}`,
    );
  }

  /**
   * @param {object | null} characterTemplate
   * @param {string} templateId
   * @returns {object}
   * @throws {Error}
   */
  static #requireCharacterTemplate(characterTemplate, templateId) {
    if (characterTemplate === null) {
      throw LibraryRoutes.#characterTemplateNotFound(templateId);
    }
    return characterTemplate;
  }

  /**
   * @param {import('fastify').FastifyReply} reply
   * @param {number} statusCode
   * @param {object} template
   * @returns {void}
   */
  static #sendTemplate(reply, statusCode, template) {
    reply.code(statusCode).send({ template });
  }

  /**
   * @param {import('fastify').FastifyReply} reply
   * @param {number} statusCode
   * @param {object} characterTemplate
   * @returns {void}
   */
  static #sendCharacterTemplate(reply, statusCode, characterTemplate) {
    reply.code(statusCode).send({ characterTemplate });
  }

  /**
   * @param {import('fastify').FastifyReply} reply
   * @param {string} templateId
   * @returns {void}
   */
  static #sendDeleted(reply, templateId) {
    reply.code(HttpStatus.Ok).send({ deleted: true, id: templateId.trim() });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {readonly string[]} allowedKeys
   * @param {string} label
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  static async #readOptionalBody(request, allowedKeys, label) {
    const body = await Security.readJsonBody(request.raw, { allowEmpty: true });
    RequestChecks.assertAllowedKeys(body, allowedKeys, label);
    return body;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {readonly string[]} allowedKeys
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  static async #readWorldTemplateBody(request, allowedKeys) {
    const settings = LibraryRoutes.#Settings;
    const body = await Security.readJsonBody(request.raw, { maxBytes: settings.WorldTemplateMaxBodyBytes });
    RequestChecks.assertAllowedKeys(body, allowedKeys, settings.Label.WorldTemplate);
    return body;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  static async #readCharacterTemplateBody(request) {
    const body = await Security.readJsonBody(request.raw);
    RequestChecks.assertAllowedKeys(
      body,
      CharacterTemplate.Settings.AllowedInputKeys,
      LibraryRoutes.#Settings.Label.CharacterTemplate,
    );
    return body;
  }

  /**
   * @param {string} templateId
   * @returns {object}
   * @throws {Error}
   */
  #findWorldTemplate(templateId) {
    return LibraryRoutes.#requireWorldTemplate(this.#store.getWorldTemplate(templateId), templateId);
  }

  /**
   * @param {string} templateId
   * @returns {object}
   * @throws {Error}
   */
  #findCharacterTemplate(templateId) {
    return LibraryRoutes.#requireCharacterTemplate(this.#store.getCharacterTemplate(templateId), templateId);
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = LibraryRoutes.#Settings;
    table.add(settings.WorldTemplatesPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listWorldTemplates.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createWorldTemplate.bind(this) },
    });
    table.add(settings.RestoreStartersPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.restoreStarterWorldTemplates.bind(this) },
    });
    table.add(settings.WorldTemplatePath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getWorldTemplate.bind(this) },
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.updateWorldTemplate.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteWorldTemplate.bind(this) },
    });
    table.add(settings.WorldTemplateDuplicatePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.duplicateWorldTemplate.bind(this) },
    });
    table.add(settings.WorldTemplatePreviewPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.previewWorldTemplate.bind(this) },
    });
    table.add(settings.CharacterTemplatesPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listCharacterTemplates.bind(this) },
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.createCharacterTemplate.bind(this) },
    });
    table.add(settings.CharacterTemplatePath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getCharacterTemplate.bind(this) },
      [HttpMethod.Patch]: { bucket: RouteBucket.Api, handler: this.updateCharacterTemplate.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteCharacterTemplate.bind(this) },
    });
    table.add(settings.CharacterTemplateDuplicatePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.duplicateCharacterTemplate.bind(this) },
    });
    table.add(settings.AvatarPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getCharacterTemplateAvatar.bind(this) },
      [HttpMethod.Put]: { bucket: RouteBucket.Api, handler: this.putCharacterTemplateAvatar.bind(this) },
      [HttpMethod.Delete]: { bucket: RouteBucket.Api, handler: this.deleteCharacterTemplateAvatar.bind(this) },
    });
    table.add(settings.AvatarGeneratePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.generateCharacterTemplateAvatar.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listWorldTemplates(request, reply) {
    const { searchParams } = request.worldsContext;
    const listQuery = RequestChecks.parseListQuery(searchParams);
    reply.code(HttpStatus.Ok).send(this.#store.listWorldTemplates(listQuery));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createWorldTemplate(request, reply) {
    const body = await LibraryRoutes.#readWorldTemplateBody(request, WorldTemplate.Settings.AllowedInputKeys);
    const template = this.#store.createWorldTemplate(body);
    LibraryRoutes.#sendTemplate(reply, HttpStatus.Created, template);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async restoreStarterWorldTemplates(request, reply) {
    const body = await LibraryRoutes.#readOptionalBody(
      request,
      LibraryStore.Settings.RestoreStarterOptionsKeys,
      LibraryRoutes.#Settings.Label.WorldTemplateRestore,
    );
    const restored = this.#store.restoreStarterWorldTemplates(body);
    reply.code(HttpStatus.Ok).send(restored);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getWorldTemplate(request, reply) {
    const { templateId } = request.params;
    const template = this.#findWorldTemplate(templateId);
    LibraryRoutes.#sendTemplate(reply, HttpStatus.Ok, template);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateWorldTemplate(request, reply) {
    const { templateId } = request.params;
    const body = await LibraryRoutes.#readWorldTemplateBody(request, WorldTemplate.Settings.AllowedPatchKeys);
    const template = LibraryRoutes.#requireWorldTemplate(
      this.#store.updateWorldTemplate(templateId, body),
      templateId,
    );
    LibraryRoutes.#sendTemplate(reply, HttpStatus.Ok, template);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteWorldTemplate(request, reply) {
    const { templateId } = request.params;
    const deleted = this.#store.deleteWorldTemplate(templateId);
    if (!deleted) {
      throw LibraryRoutes.#worldTemplateNotFound(templateId);
    }
    LibraryRoutes.#sendDeleted(reply, templateId);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async duplicateWorldTemplate(request, reply) {
    const { templateId } = request.params;
    const body = await LibraryRoutes.#readOptionalBody(
      request,
      LibraryStore.Settings.DuplicateWorldOptionsKeys,
      LibraryRoutes.#Settings.Label.WorldTemplateDuplicate,
    );
    const template = LibraryRoutes.#requireWorldTemplate(
      this.#store.duplicateWorldTemplate(templateId, body),
      templateId,
    );
    LibraryRoutes.#sendTemplate(reply, HttpStatus.Created, template);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async previewWorldTemplate(request, reply) {
    const { templateId } = request.params;
    const body = await LibraryRoutes.#readOptionalBody(
      request,
      WorldTemplate.Settings.AllowedResolveOptionsKeys,
      LibraryRoutes.#Settings.Label.WorldTemplatePreview,
    );
    const template = this.#findWorldTemplate(templateId);
    const resolved = WorldTemplate.resolve(template, body);
    reply.code(HttpStatus.Ok).send({ resolved });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listCharacterTemplates(request, reply) {
    const settings = LibraryRoutes.#Settings;
    const { searchParams } = request.worldsContext;
    const listQuery = RequestChecks.parseListQuery(searchParams);
    const rawRole = searchParams.get(settings.RoleParam);
    const trimmedRole = typeof rawRole === settings.StringType
      ? rawRole.trim()
      : settings.EmptyText;
    const role = trimmedRole.length > settings.Zero ? trimmedRole : null;
    reply.code(HttpStatus.Ok).send(this.#store.listCharacterTemplates({ role, ...listQuery }));
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async createCharacterTemplate(request, reply) {
    const body = await LibraryRoutes.#readCharacterTemplateBody(request);
    const characterTemplate = this.#store.createCharacterTemplate(body);
    LibraryRoutes.#sendCharacterTemplate(reply, HttpStatus.Created, characterTemplate);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getCharacterTemplate(request, reply) {
    const { templateId } = request.params;
    const characterTemplate = this.#findCharacterTemplate(templateId);
    LibraryRoutes.#sendCharacterTemplate(reply, HttpStatus.Ok, characterTemplate);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateCharacterTemplate(request, reply) {
    const { templateId } = request.params;
    const body = await LibraryRoutes.#readCharacterTemplateBody(request);
    const characterTemplate = LibraryRoutes.#requireCharacterTemplate(
      this.#store.updateCharacterTemplate(templateId, body),
      templateId,
    );
    LibraryRoutes.#sendCharacterTemplate(reply, HttpStatus.Ok, characterTemplate);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteCharacterTemplate(request, reply) {
    const { templateId } = request.params;
    const deleted = this.#store.deleteCharacterTemplate(templateId);
    if (!deleted) {
      throw LibraryRoutes.#characterTemplateNotFound(templateId);
    }
    LibraryRoutes.#sendDeleted(reply, templateId);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async duplicateCharacterTemplate(request, reply) {
    const { templateId } = request.params;
    const body = await LibraryRoutes.#readOptionalBody(
      request,
      LibraryStore.Settings.DuplicateCharacterOptionsKeys,
      LibraryRoutes.#Settings.Label.CharacterTemplateDuplicate,
    );
    const characterTemplate = LibraryRoutes.#requireCharacterTemplate(
      this.#store.duplicateCharacterTemplate(templateId, body),
      templateId,
    );
    LibraryRoutes.#sendCharacterTemplate(reply, HttpStatus.Created, characterTemplate);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getCharacterTemplateAvatar(request, reply) {
    const { templateId } = request.params;
    const template = this.#findCharacterTemplate(templateId);
    const avatar = this.#store.getCharacterTemplateAvatar(templateId);
    if (avatar === null) {
      throw HttpError.create(
        HttpStatus.NotFound,
        `${LibraryRoutes.#Settings.AvatarNotFoundPrefix}${templateId}`,
      );
    }
    this.#avatarResponder.sendAvatarBlob(request.raw, reply.raw, {
      entityId: template.id,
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
  async putCharacterTemplateAvatar(request, reply) {
    const { templateId } = request.params;
    this.#findCharacterTemplate(templateId);
    const upload = await this.#avatarResponder.readValidatedAvatarUpload(request.raw);
    const characterTemplate = LibraryRoutes.#requireCharacterTemplate(
      this.#store.upsertCharacterTemplateAvatar(templateId, upload),
      templateId,
    );
    LibraryRoutes.#sendCharacterTemplate(reply, HttpStatus.Ok, characterTemplate);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async deleteCharacterTemplateAvatar(request, reply) {
    const { templateId } = request.params;
    const characterTemplate = LibraryRoutes.#requireCharacterTemplate(
      this.#store.deleteCharacterTemplateAvatar(templateId),
      templateId,
    );
    LibraryRoutes.#sendCharacterTemplate(reply, HttpStatus.Ok, characterTemplate);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async generateCharacterTemplateAvatar(request, reply) {
    const { templateId } = request.params;
    const template = this.#findCharacterTemplate(templateId);
    const generated = await this.#avatarResponder.generateAvatarImage(request.raw, reply.raw, {
      campaignId: null,
      campaignTitle: null,
      characterName: template.name,
    });
    reply.code(HttpStatus.Ok).send(generated);
    return reply;
  }
}
