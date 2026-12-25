import { WorldsConfig } from '../../config.mjs';
import { ModelCatalog } from '../../openrouter/ModelCatalog.mjs';
import { AbortError } from '../../store/AbortError.mjs';
import { RuleGroups } from '../../store/RuleGroups.mjs';
import { SqliteStore } from '../../store/SqliteStore.mjs';
import { ImageModeration } from '../../store/enums/ImageModeration.mjs';
import { ImageSafetyTolerance } from '../../store/enums/ImageSafetyTolerance.mjs';
import { SceneStyle } from '../../store/enums/SceneStyle.mjs';
import { SyncPushReason } from '../../sync/SyncPushReason.mjs';
import { SyncStatus } from '../../sync/SyncStatus.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { Security } from '../Security.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class CoreRoutes {
  static #ApiKeyField = 'openRouterApiKey';

  static #Settings = Object.freeze({
    HealthPath: '/api/health',
    SettingsPath: '/api/settings',
    ProtocolDefaultsPath: '/api/protocol/defaults',
    WorldDefaultsPath: '/api/protocol/world-defaults',
    ModelsPath: '/api/models',
    ModelsRefreshPath: '/api/models/refresh',
    SyncSavePath: '/api/sync/save',
    NotServicesMessage: 'CoreRoutes services must be an HttpServices.',
    SettingsAllowedKeys: Object.freeze([
      'models',
      'sampling',
      'sceneStyles',
      'publicOdds',
      'privateOdds',
      'scribeInterval',
      'pedantEnabled',
      'dailyWarnUsd',
      'maxRepliesPerCharacter',
      'replyReserve',
      'brainRoundTurns',
      SqliteStore.Settings.BrainRoundAutoApplyKey,
      SqliteStore.Settings.SoloDirectorHistoryTurnsKey,
      SqliteStore.Settings.BookPassIntervalKey,
      SqliteStore.Settings.AvatarImageModelKey,
      SqliteStore.Settings.SceneImageModelKey,
      SqliteStore.Settings.ImageModerationKey,
      SqliteStore.Settings.ImageSafetyToleranceKey,
      CoreRoutes.#ApiKeyField,
    ]),
    SettingsContextLabel: 'settings',
    HealthStatus: 'ok',
    IsoDateStart: 0,
    IsoDateLength: 10,
    Zero: 0,
    ModeConfigured: 'configured',
    SyncLogScope: 'sync.manual',
    LocalOnlyMessage: 'Cloud sync is not configured.',
    ConflictMessage: 'The other PC saved newer changes.',
    TypeNames: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
      Boolean: 'boolean',
      Number: 'number',
    }),
    ApiKeyForbiddenPattern: /[\u0000-\u001f\u007f]|[^\u0000-\u00ff]/,
    WhitespacePattern: /\s/,
    ModelControlPattern: /[\r\n\0]/,
    Messages: Object.freeze({
      ApiKeyType: 'openRouterApiKey must be a string or null.',
      ApiKeyCharacters: 'openRouterApiKey contains invalid control or non-ByteString characters.',
      ApiKeyWhitespace: 'openRouterApiKey must not contain whitespace.',
      SceneStylesType: 'sceneStyles must be an object.',
      /**
       * @param {string} styleKey
       * @returns {string}
       */
      sceneStyleNotEditable(styleKey) {
        return `sceneStyles.${styleKey} is not an editable scene style.`;
      },
      /**
       * @param {string} styleKey
       * @returns {string}
       */
      sceneStyleNotString(styleKey) {
        return `sceneStyles.${styleKey} must be a string.`;
      },
      /**
       * @param {string} fieldName
       * @returns {string}
       */
      imageModelSettingType(fieldName) {
        return `${fieldName} must be a string.`;
      },
      /**
       * @param {string} fieldName
       * @returns {string}
       */
      imageModelSettingChars(fieldName) {
        return `${fieldName} must not contain CR, LF, or NUL characters.`;
      },
      /**
       * @param {string} fieldName
       * @param {string} modelId
       * @returns {string}
       */
      invalidImageModelSettingId(fieldName, modelId) {
        return `${fieldName} is not a valid OpenRouter model ID: ${modelId}`;
      },
    }),
  });

  #store;
  #config;
  #serverLog;
  #syncService;
  #autoSync;
  #getSyncStatus;
  #modelCatalog;
  #ruleDefaults;
  #worldDefaults;
  #streamRunner;
  #modelChecks;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    if (!(services instanceof HttpServices)) {
      throw new TypeError(CoreRoutes.#Settings.NotServicesMessage);
    }
    this.#store = services.store;
    this.#config = services.config;
    this.#serverLog = services.serverLog;
    this.#syncService = services.syncService;
    this.#autoSync = services.autoSync;
    this.#getSyncStatus = services.getSyncStatus;
    this.#modelCatalog = services.modelCatalog;
    this.#ruleDefaults = services.ruleDefaults;
    this.#worldDefaults = services.worldDefaults;
    this.#streamRunner = services.streamRunner;
    this.#modelChecks = services.modelChecks;
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = CoreRoutes.#Settings;
    table.add(settings.HealthPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getHealth.bind(this) },
    });
    table.add(settings.SettingsPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getSettings.bind(this) },
      [HttpMethod.Put]: { bucket: RouteBucket.Api, handler: this.updateSettings.bind(this) },
    });
    table.add(settings.ProtocolDefaultsPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getProtocolDefaults.bind(this) },
    });
    table.add(settings.WorldDefaultsPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.getWorldDefaults.bind(this) },
    });
    table.add(settings.ModelsPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.listModels.bind(this) },
    });
    table.add(settings.ModelsRefreshPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.refreshModels.bind(this) },
    });
    table.add(settings.SyncSavePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.saveSync.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getHealth(request, reply) {
    const settings = CoreRoutes.#Settings;
    const todayUtc = new Date().toISOString().slice(settings.IsoDateStart, settings.IsoDateLength);
    const sync = this.#getSyncStatus !== null
      ? this.#getSyncStatus()
      : this.#autoSync !== null && typeof this.#autoSync.getStatus === settings.TypeNames.Function
        ? this.#autoSync.getStatus()
        : this.#syncService !== null && typeof this.#syncService.getStatus === settings.TypeNames.Function
          ? this.#syncService.getStatus()
          : {
              mode: this.#config.r2 ? settings.ModeConfigured : SyncStatus.LocalOnly,
              status: SyncStatus.LocalOnly,
            };
    reply.code(HttpStatus.Ok).send({
      status: settings.HealthStatus,
      sync,
      dailySpend: this.#store.getDailySpend(todayUtc),
    });
    return reply;
  }

  /**
   * @returns {{configured: boolean, source: string}}
   * @throws {Error}
   */
  #apiKeySummary() {
    const resolved = WorldsConfig.resolveApiKey(this.#config);
    return {
      configured: resolved.key !== null,
      source: resolved.source,
    };
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getSettings(request, reply) {
    const settings = this.#store.getSettings();
    reply.code(HttpStatus.Ok).send({
      ...settings,
      apiKey: this.#apiKeySummary(),
    });
    return reply;
  }

  /**
   * @param {unknown} rawValue
   * @param {string} fieldName
   * @returns {void}
   * @throws {Error}
   */
  #validateOptionalImageModelSetting(rawValue, fieldName) {
    const settings = CoreRoutes.#Settings;
    if (typeof rawValue !== settings.TypeNames.String) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.imageModelSettingType(fieldName));
    }
    if (settings.ModelControlPattern.test(rawValue)) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.imageModelSettingChars(fieldName));
    }
    const trimmedModel = rawValue.trim();
    if (trimmedModel.length > settings.Zero && !ModelCatalog.isValidModelId(trimmedModel)) {
      throw HttpError.create(
        HttpStatus.BadRequest,
        settings.Messages.invalidImageModelSettingId(fieldName, trimmedModel),
      );
    }
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateSettings(request, reply) {
    const settings = CoreRoutes.#Settings;
    await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
      const body = await Security.readJsonBody(request.raw);
      RequestChecks.assertAllowedKeys(
        body,
        settings.SettingsAllowedKeys,
        settings.SettingsContextLabel,
      );

      const hasApiKeyField = Object.hasOwn(body, CoreRoutes.#ApiKeyField);
      if (hasApiKeyField) {
        const candidateKey = body.openRouterApiKey;
        if (candidateKey !== null && typeof candidateKey !== settings.TypeNames.String) {
          throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ApiKeyType);
        }
        if (typeof candidateKey === settings.TypeNames.String) {
          request.worldsContext.extraSecrets.push(candidateKey);
          if (settings.ApiKeyForbiddenPattern.test(candidateKey)) {
            throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ApiKeyCharacters);
          }
          const trimmedKey = candidateKey.trim();
          if (trimmedKey.length > settings.Zero && settings.WhitespacePattern.test(trimmedKey)) {
            throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ApiKeyWhitespace);
          }
        }
      }

      if (body.sceneStyles !== undefined) {
        if (
          body.sceneStyles === null ||
          typeof body.sceneStyles !== settings.TypeNames.Object ||
          Array.isArray(body.sceneStyles)
        ) {
          throw HttpError.create(HttpStatus.BadRequest, settings.Messages.SceneStylesType);
        }
        const editableStyles = new Set(SceneStyle.EditableValues);
        for (const [styleKey, styleText] of Object.entries(body.sceneStyles)) {
          if (!editableStyles.has(styleKey)) {
            throw HttpError.create(HttpStatus.BadRequest, settings.Messages.sceneStyleNotEditable(styleKey));
          }
          if (typeof styleText !== settings.TypeNames.String) {
            throw HttpError.create(HttpStatus.BadRequest, settings.Messages.sceneStyleNotString(styleKey));
          }
        }
      }

      if (body.avatarImageModel !== undefined) {
        this.#validateOptionalImageModelSetting(
          body.avatarImageModel,
          SqliteStore.Settings.AvatarImageModelKey,
        );
      }

      if (body.sceneImageModel !== undefined) {
        this.#validateOptionalImageModelSetting(
          body.sceneImageModel,
          SqliteStore.Settings.SceneImageModelKey,
        );
      }

      if (body.imageModeration !== undefined && body.imageModeration !== null) {
        if (typeof body.imageModeration !== settings.TypeNames.String) {
          throw HttpError.create(HttpStatus.BadRequest, SqliteStore.Settings.ImageModerationTypeError);
        }
        if (!ImageModeration.AllValues.includes(body.imageModeration)) {
          throw HttpError.create(HttpStatus.BadRequest, SqliteStore.Settings.ImageModerationRangeError);
        }
      }

      if (body.imageSafetyTolerance !== undefined && body.imageSafetyTolerance !== null) {
        if (typeof body.imageSafetyTolerance !== settings.TypeNames.Number) {
          throw HttpError.create(HttpStatus.BadRequest, SqliteStore.Settings.ImageSafetyToleranceTypeError);
        }
        if (
          !Number.isInteger(body.imageSafetyTolerance) ||
          body.imageSafetyTolerance < ImageSafetyTolerance.Min ||
          body.imageSafetyTolerance > ImageSafetyTolerance.Max
        ) {
          throw HttpError.create(HttpStatus.BadRequest, SqliteStore.Settings.ImageSafetyToleranceRangeError);
        }
      }

      const warnings = body.models !== undefined
        ? await this.#modelChecks.validateAndCheckSlotModels(body.models, { signal })
        : [];

      const settingsPatch = {};
      for (const [patchKey, patchValue] of Object.entries(body)) {
        if (patchKey !== CoreRoutes.#ApiKeyField) {
          settingsPatch[patchKey] = patchValue;
        }
      }

      const updatedSettings = this.#store.runTransaction(() => {
        const nextSettings = this.#store.updateSettings(settingsPatch);
        if (hasApiKeyField) {
          WorldsConfig.writeSecrets(this.#config.secretsPath, {
            openRouterApiKey: body.openRouterApiKey,
          });
        }
        return nextSettings;
      });

      reply.code(HttpStatus.Ok).send({
        ...updatedSettings,
        apiKey: this.#apiKeySummary(),
        warnings,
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
  async getProtocolDefaults(request, reply) {
    reply.code(HttpStatus.Ok).send({
      groups: RuleGroups.group(this.#ruleDefaults.list()),
      sceneStyles: this.#store.getSettings().sceneStyles,
      timeRollOdds: this.#ruleDefaults.timeRollOdds(),
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async getWorldDefaults(request, reply) {
    reply.code(HttpStatus.Ok).send({
      sets: this.#worldDefaults.list(),
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @param {boolean} refresh
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #sendCatalog(request, reply, refresh) {
    const catalogResult = await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
      return await this.#modelCatalog.listModels({ refresh, signal });
    });
    reply.code(HttpStatus.Ok).send(catalogResult);
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async listModels(request, reply) {
    await this.#sendCatalog(request, reply, false);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async refreshModels(request, reply) {
    await Security.readJsonBody(request.raw, { allowEmpty: true });
    await this.#sendCatalog(request, reply, true);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async saveSync(request, reply) {
    const settings = CoreRoutes.#Settings;
    await Security.readJsonBody(request.raw, { allowEmpty: true });
    if (this.#syncService === null && this.#autoSync === null) {
      this.#serverLog?.info(settings.SyncLogScope, {
        status: SyncStatus.LocalOnly,
        saved: false,
      });
      reply.code(HttpStatus.Ok).send({
        status: SyncStatus.LocalOnly,
        saved: false,
        message: settings.LocalOnlyMessage,
      });
      return reply;
    }

    let syncResult;
    try {
      syncResult = await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
        if (this.#autoSync !== null) {
          return await this.#autoSync.runManualPush({ signal });
        }
        return await this.#syncService.pushSnapshot({
          store: this.#store,
          syncStatePath: this.#config.syncStatePath,
          signal,
          reason: SyncPushReason.Manual,
        });
      });
    } catch (syncError) {
      if (!AbortError.is(syncError)) {
        const { method, pathname } = request.worldsContext;
        this.#serverLog?.error(
          settings.SyncLogScope,
          { method, path: pathname },
          syncError,
        );
        request.worldsContext.markSyncErrorLogged();
      }
      throw syncError;
    }

    if (syncResult?.status === SyncStatus.Conflict) {
      this.#serverLog?.warn(settings.SyncLogScope, {
        status: SyncStatus.Conflict,
        saved: false,
        head: syncResult.head ?? null,
        message: syncResult.message ?? null,
      });
      reply.code(HttpStatus.Conflict).send({
        status: SyncStatus.Conflict,
        saved: false,
        error: syncResult.message ?? settings.ConflictMessage,
        ...syncResult,
      });
      return reply;
    }

    const savedFlag = typeof syncResult?.saved === settings.TypeNames.Boolean
      ? syncResult.saved
      : syncResult?.status !== SyncStatus.Unchanged;
    this.#serverLog?.info(settings.SyncLogScope, {
      status: syncResult?.status ?? SyncStatus.Saved,
      saved: savedFlag,
      head: syncResult?.head ?? null,
    });
    reply.code(HttpStatus.Ok).send({
      saved: savedFlag,
      ...syncResult,
    });
    return reply;
  }
}
