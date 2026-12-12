import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { WorldsConfig } from '../config.mjs';
import { OpenRouterClient } from '../openrouter/OpenRouterClient.mjs';
import { ReplyLog } from '../openrouter/ReplyLog.mjs';
import { CardFiling } from '../scribe/CardFiling.mjs';
import { ScribeAnswer } from '../scribe/ScribeAnswer.mjs';
import { ScribeCategory } from '../scribe/ScribeCategory.mjs';
import { ScribeKnowledge } from '../scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../scribe/ScribeReplay.mjs';
import { ScribeService } from '../scribe/ScribeService.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { SqliteStore } from '../store/SqliteStore.mjs';
import { CampaignType } from '../store/enums/CampaignType.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { R2CliSync } from '../sync/R2CliSync.mjs';
import { SyncStatus } from '../sync/SyncStatus.mjs';
import { ZetaPlotReader } from './ZetaPlotReader.mjs';
import { ZetaPlotStructurer } from './ZetaPlotStructurer.mjs';

export class ZetaPlotImporter {
  static Settings = Object.freeze({
    EncodingUtf8: 'utf8',
    EmptyString: '',
    DoubleNewline: '\n\n',
    NulCharacter: '\0',
    MemoryDbPath: ':memory:',
    WalSuffix: '-wal',
    ShmSuffix: '-shm',
    ImmutableParam: 'immutable',
    ImmutableTrue: '1',
    RecommendedModelsRelativePath: '../openrouter/recommended-models.json',
    CampaignPageLimit: 50,
    OpeningSceneNumber: 1,
    InitialScribeLastTurnSeq: 0,
    MinPositiveInteger: 1,
    OptionNames: Object.freeze({
      WithHistory: 'withHistory',
      NoParse: 'noParse',
      Solo: 'solo',
      AllPresent: 'allPresent',
      DryRun: 'dryRun',
      Force: 'force',
      Sync: 'sync',
    }),
    Tables: Object.freeze({
      Settings: 'settings',
      Campaigns: 'campaigns',
    }),
    SettingsKeys: Object.freeze({
      Models: 'models',
      ReplyReserve: 'replyReserve',
    }),
    Sql: Object.freeze({
      ListPreflightTables: "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('settings', 'campaigns')",
      SelectSettings: "SELECT key, value_json FROM settings WHERE key IN ('models', 'replyReserve')",
      FindCampaignByTitle: 'SELECT 1 AS found FROM campaigns WHERE title = ? LIMIT 1',
    }),
    Messages: Object.freeze({
      DbPathInvalid: 'dbPath must be a non-empty valid path string.',
      TitleMustBeString: 'title must be a string.',
      RequireUniqueTitleMustBeBoolean: 'requireUniqueTitle must be a boolean.',
      OptionsMustBeObject: 'options must be a plain object.',
      ModelOverrideMustBeStringOrNull: 'modelOverride must be a string or null.',
      ModelMustBeStringOrNull: 'options.model must be a string or null.',
      DbPathOptionInvalid: 'options.dbPath must be a string or null.',
      BooleanOptionPrefix: 'options.',
      BooleanOptionSuffix: ' must be a boolean.',
      ClientInvalid: 'options.client must be null or provide a complete() function.',
      ConfigInvalid: 'options.config must be null or a plain config object.',
      FetchImplInvalid: 'options.fetchImpl must be null or a function.',
      SyncServiceInvalid: 'options.syncService must be null or provide pullOnStartup() and pushSnapshot() functions.',
      SyncWithDryRun: '--sync cannot be combined with --dry-run.',
      SyncWithDb: '--sync cannot be combined with --db; R2 sync targets the configured default database.',
      SyncPullOffline: 'R2 pull failed (offline); aborting import before writing locally.',
      SyncPullConflictPrefix: 'R2 pull backed up unpushed local changes to ',
      SyncPullConflictSuffix: '; aborting import before writing locally.',
      SyncPullConflictNoPath: 'R2 pull encountered a conflict backup; aborting import before writing locally.',
      SyncPushConflict: 'Import saved locally, but R2 push hit a remote conflict. Run node scripts/sync-r2.mjs pull to reconcile.',
      ParsedPlotInvalid: 'parsedPlot must be a plain object.',
      CampaignInvalid: 'campaign must be a plain object with a valid sceneState.',
      PlayerInvalid: 'player must be null or a plain object with id and name strings.',
      CastMustBeArray: 'cast must be an array.',
      DuplicateCampaignPrefix: 'Campaign "',
      DuplicateCampaignSuffix: '" already exists in database; pass --force to replace it or --title for a distinct name.',
      MissingRecommendedDirector: 'recommended-models.json is missing defaultSlots.director.',
      MissingApiKey: 'OpenRouter API key is not configured. Set OPENROUTER_API_KEY in .env or configure it in Settings.',
      HistoryWitnessIsolationWarning: 'Imported Zeta chat history assigns all non-archived campaign characters as witnesses on every imported turn because Zeta chat exports have no per-scene witness isolation.',
    }),
  });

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
   * @param {unknown} value
   * @param {string} optionName
   * @param {boolean} defaultValue
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #readBooleanOption(value, optionName, defaultValue) {
    const messages = ZetaPlotImporter.Settings.Messages;
    if (value === undefined) {
      return defaultValue;
    }
    if (typeof value !== 'boolean') {
      throw new TypeError(`${messages.BooleanOptionPrefix}${optionName}${messages.BooleanOptionSuffix}`);
    }
    return value;
  }

  /**
   * @param {string} dbPath
   * @param {string} title
   * @param {boolean} requireUniqueTitle
   * @returns {Readonly<{directorModel: string | null, replyReserve: number | null, duplicateExists: boolean}>}
   * @throws {TypeError | Error}
   */
  static readDbPreflight(dbPath, title, requireUniqueTitle) {
    const settings = ZetaPlotImporter.Settings;
    const messages = settings.Messages;
    if (typeof dbPath !== 'string' || dbPath.trim().length === 0 || dbPath.includes(settings.NulCharacter)) {
      throw new Error(messages.DbPathInvalid);
    }
    if (typeof title !== 'string') {
      throw new TypeError(messages.TitleMustBeString);
    }
    if (typeof requireUniqueTitle !== 'boolean') {
      throw new TypeError(messages.RequireUniqueTitleMustBeBoolean);
    }

    if (!fs.existsSync(dbPath)) {
      return Object.freeze({
        directorModel: null,
        replyReserve: null,
        duplicateExists: false,
      });
    }

    let database = null;
    try {
      const hasLiveWal = fs.existsSync(`${dbPath}${settings.WalSuffix}`)
        || fs.existsSync(`${dbPath}${settings.ShmSuffix}`);
      let readTarget = dbPath;
      if (!hasLiveWal) {
        const dbFileUrl = pathToFileURL(path.resolve(dbPath));
        dbFileUrl.searchParams.set(settings.ImmutableParam, settings.ImmutableTrue);
        readTarget = dbFileUrl.href;
      }
      database = new DatabaseSync(readTarget, { readOnly: true });
      const tableRows = database.prepare(settings.Sql.ListPreflightTables).all();
      const existingTables = new Set(tableRows.map((row) => row.name));

      let directorModel = null;
      let replyReserve = null;
      if (existingTables.has(settings.Tables.Settings)) {
        const settingRows = database.prepare(settings.Sql.SelectSettings).all();
        for (const row of settingRows) {
          const parsedValue = JSON.parse(row.value_json);
          if (row.key === settings.SettingsKeys.Models && ZetaPlotImporter.#isPlainObject(parsedValue)) {
            if (typeof parsedValue.director === 'string' && parsedValue.director.trim().length > 0) {
              directorModel = parsedValue.director.trim();
            }
          } else if (row.key === settings.SettingsKeys.ReplyReserve) {
            if (Number.isInteger(parsedValue) && parsedValue >= settings.MinPositiveInteger) {
              replyReserve = parsedValue;
            }
          }
        }
      }

      let duplicateExists = false;
      if (requireUniqueTitle && existingTables.has(settings.Tables.Campaigns)) {
        const duplicateRow = database.prepare(settings.Sql.FindCampaignByTitle).get(title);
        duplicateExists = duplicateRow !== undefined;
      }

      return Object.freeze({
        directorModel,
        replyReserve,
        duplicateExists,
      });
    } finally {
      if (database !== null) {
        database.close();
      }
    }
  }

  /**
   * @param {{dbPath: string, modelOverride?: string | null, title: string, requireUniqueTitle?: boolean}} options
   * @returns {Readonly<{model: string, replyReserve: number}>}
   * @throws {TypeError | Error}
   */
  static resolveModelAndReserve(options = {}) {
    const settings = ZetaPlotImporter.Settings;
    const messages = settings.Messages;
    if (!ZetaPlotImporter.#isPlainObject(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }
    const {
      dbPath,
      modelOverride = null,
      title,
      requireUniqueTitle = false,
    } = options;
    if (modelOverride !== null && modelOverride !== undefined && typeof modelOverride !== 'string') {
      throw new TypeError(messages.ModelOverrideMustBeStringOrNull);
    }

    const preflight = ZetaPlotImporter.readDbPreflight(dbPath, title, requireUniqueTitle);
    if (requireUniqueTitle && preflight.duplicateExists) {
      throw new Error(`${messages.DuplicateCampaignPrefix}${title}${messages.DuplicateCampaignSuffix}`);
    }

    const recommendedUrl = new URL(settings.RecommendedModelsRelativePath, import.meta.url);
    const recommendedRaw = fs.readFileSync(recommendedUrl, settings.EncodingUtf8);
    const recommendedJson = JSON.parse(recommendedRaw);
    const rawDefaultDirector = recommendedJson?.defaultSlots?.director;
    const recommendedDirector = typeof rawDefaultDirector === 'string' ? rawDefaultDirector.trim() : settings.EmptyString;
    if (recommendedDirector.length === 0) {
      throw new Error(messages.MissingRecommendedDirector);
    }

    const trimmedOverride = typeof modelOverride === 'string' ? modelOverride.trim() : settings.EmptyString;
    const model = trimmedOverride.length > 0
      ? trimmedOverride
      : (preflight.directorModel ?? recommendedDirector);
    const replyReserve = preflight.replyReserve ?? ZetaPlotStructurer.Settings.DefaultReplyReserve;

    return Object.freeze({
      model,
      replyReserve,
    });
  }

  /**
   * @param {{parsedPlot: object, withHistory: boolean, campaign: object, player: object | null, cast: readonly object[]}} options
   * @returns {Readonly<{turnPayloads: readonly object[], warnings: readonly string[]}>}
   * @throws {TypeError}
   */
  static mapTurnsForStore(options = {}) {
    const settings = ZetaPlotImporter.Settings;
    const messages = settings.Messages;
    if (!ZetaPlotImporter.#isPlainObject(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }
    const { parsedPlot, withHistory, campaign, player = null, cast } = options;
    if (!ZetaPlotImporter.#isPlainObject(parsedPlot)) {
      throw new TypeError(messages.ParsedPlotInvalid);
    }
    if (typeof withHistory !== 'boolean') {
      throw new TypeError(`${messages.BooleanOptionPrefix}${settings.OptionNames.WithHistory}${messages.BooleanOptionSuffix}`);
    }
    if (
      !ZetaPlotImporter.#isPlainObject(campaign)
      || !ZetaPlotImporter.#isPlainObject(campaign.sceneState)
      || !Array.isArray(campaign.sceneState.presentIds)
    ) {
      throw new TypeError(messages.CampaignInvalid);
    }
    if (
      player !== null
      && (!ZetaPlotImporter.#isPlainObject(player) || typeof player.id !== 'string' || typeof player.name !== 'string')
    ) {
      throw new TypeError(messages.PlayerInvalid);
    }
    if (!Array.isArray(cast)) {
      throw new TypeError(messages.CastMustBeArray);
    }

    const byNormalizedName = new Map();
    const byNormalizedAlias = new Map();
    const byLowerSlug = new Map();
    const roster = [...(player === null ? [] : [player]), ...cast];
    for (const character of roster) {
      const normalizedName = ScribeText.normaliseName(character.name);
      if (normalizedName.length > 0 && !byNormalizedName.has(normalizedName)) {
        byNormalizedName.set(normalizedName, character);
      }
      if (Array.isArray(character.aliases)) {
        for (const alias of character.aliases) {
          const normalizedAlias = typeof alias === 'string'
            ? ScribeText.normaliseName(alias)
            : settings.EmptyString;
          if (normalizedAlias.length > 0 && !byNormalizedAlias.has(normalizedAlias)) {
            byNormalizedAlias.set(normalizedAlias, character);
          }
        }
      }
      if (typeof character.slug === 'string' && character.slug.trim().length > 0) {
        const lowerSlug = character.slug.trim().toLowerCase();
        if (!byLowerSlug.has(lowerSlug)) {
          byLowerSlug.set(lowerSlug, character);
        }
      }
    }

    const sourceTurns = withHistory
      ? parsedPlot.historyTurns
      : (parsedPlot.openingBeats.length > 0
        ? [{ role: TurnRole.Assistant, createdAt: null, beats: parsedPlot.openingBeats }]
        : []);
    const turnMode = withHistory ? TurnMode.Normal : TurnMode.Narrator;
    const warnings = [];

    if (withHistory && sourceTurns.length > 0) {
      warnings.push(messages.HistoryWitnessIsolationWarning);
    }

    const allCharacterIds = Object.freeze([
      ...(player !== null && player.archived !== true ? [player.id] : []),
      ...cast.filter((member) => member.archived !== true).map((member) => member.id),
    ]);

    const turnPayloads = [];
    for (const sourceTurn of sourceTurns) {
      const turnRole = sourceTurn.role;
      const matchedCharacterIds = new Set(campaign.sceneState.presentIds);
      const mappedBeats = [];

      for (const beat of sourceTurn.beats) {
        const trimmedSpeaker = typeof beat.speakerName === 'string'
          ? beat.speakerName.trim()
          : settings.EmptyString;
        const normalizedSpeaker = ScribeText.normaliseName(trimmedSpeaker);
        const positionTag = typeof beat.positionTag === 'string'
          ? beat.positionTag.trim().toUpperCase()
          : settings.EmptyString;

        let speakerType;
        let characterId;
        let speakerName;
        if (
          positionTag === ZetaPlotReader.Settings.NarratorPosition
          || normalizedSpeaker === ScribeAnswer.Settings.NarratorName
        ) {
          speakerType = SpeakerType.Narrator;
          characterId = null;
          speakerName = ZetaPlotReader.Settings.NarratorSpeakerName;
        } else if (
          turnRole === TurnRole.User
          && positionTag === ZetaPlotReader.Settings.PlayerPosition
          && player !== null
        ) {
          speakerType = SpeakerType.Player;
          characterId = player.id;
          speakerName = player.name;
        } else if (trimmedSpeaker.length === 0) {
          speakerType = SpeakerType.Narrator;
          characterId = null;
          speakerName = ZetaPlotReader.Settings.NarratorSpeakerName;
        } else {
          const matched = byNormalizedName.get(normalizedSpeaker)
            ?? byNormalizedAlias.get(normalizedSpeaker)
            ?? byLowerSlug.get(trimmedSpeaker.toLowerCase())
            ?? null;
          if (matched !== null) {
            speakerType = matched.isPlayer ? SpeakerType.Player : SpeakerType.Character;
            characterId = matched.id;
            speakerName = matched.name;
          } else {
            speakerType = turnRole === TurnRole.User ? SpeakerType.Player : SpeakerType.Character;
            characterId = null;
            speakerName = trimmedSpeaker;
          }
        }

        if (!withHistory && characterId !== null) {
          matchedCharacterIds.add(characterId);
        }

        mappedBeats.push({
          speakerType,
          characterId,
          speakerName,
          text: beat.text,
        });
      }

      const witnessIds = withHistory ? allCharacterIds : Object.freeze([...matchedCharacterIds]);
      turnPayloads.push(Object.freeze({
        role: turnRole,
        mode: turnMode,
        rawText: sourceTurn.beats.map((beat) => beat.text).join(settings.DoubleNewline),
        sceneNumber: settings.OpeningSceneNumber,
        witnessIds,
        sceneStateBefore: campaign.sceneState,
        sceneStateAfter: campaign.sceneState,
        createdAt: sourceTurn.createdAt ?? null,
        beats: Object.freeze(mappedBeats.map((beat) => Object.freeze({
          ...beat,
          witnessIds,
        }))),
      }));
    }

    return Object.freeze({
      turnPayloads: Object.freeze(turnPayloads),
      warnings: Object.freeze(warnings),
    });
  }

  /**
   * @param {{exportPath: string, dbPath?: string | null, title?: string | null, playerName?: string | null, withHistory?: boolean, noParse?: boolean, solo?: boolean, allPresent?: boolean, model?: string | null, dryRun?: boolean, force?: boolean, sync?: boolean, allowedRoots?: readonly string[], client?: {complete: Function} | null, config?: object | null, fetchImpl?: typeof fetch | null, syncService?: {pullOnStartup: Function, pushSnapshot: Function} | null}} [options]
   * @returns {Promise<Readonly<object>>}
   * @throws {TypeError | RangeError | Error}
   */
  static async run(options = {}) {
    const settings = ZetaPlotImporter.Settings;
    const messages = settings.Messages;
    if (!ZetaPlotImporter.#isPlainObject(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }

    const {
      exportPath,
      dbPath = null,
      title = null,
      playerName = null,
      model = null,
      allowedRoots = [ZetaPlotReader.Settings.DefaultAllowedRoot],
      client = null,
      config = null,
      fetchImpl = null,
      syncService = null,
    } = options;

    const withHistory = ZetaPlotImporter.#readBooleanOption(options.withHistory, settings.OptionNames.WithHistory, false);
    const noParse = ZetaPlotImporter.#readBooleanOption(options.noParse, settings.OptionNames.NoParse, false);
    const solo = ZetaPlotImporter.#readBooleanOption(options.solo, settings.OptionNames.Solo, false);
    const allPresent = ZetaPlotImporter.#readBooleanOption(options.allPresent, settings.OptionNames.AllPresent, false);
    const dryRun = ZetaPlotImporter.#readBooleanOption(options.dryRun, settings.OptionNames.DryRun, false);
    const force = ZetaPlotImporter.#readBooleanOption(options.force, settings.OptionNames.Force, false);
    const sync = ZetaPlotImporter.#readBooleanOption(options.sync, settings.OptionNames.Sync, false);

    if (model !== null && model !== undefined && typeof model !== 'string') {
      throw new TypeError(messages.ModelMustBeStringOrNull);
    }
    if (dbPath !== null && dbPath !== undefined && typeof dbPath !== 'string') {
      throw new TypeError(messages.DbPathOptionInvalid);
    }
    if (typeof dbPath === 'string' && dbPath.includes(settings.NulCharacter)) {
      throw new Error(messages.DbPathInvalid);
    }
    if (client !== null && (typeof client !== 'object' || typeof client.complete !== 'function')) {
      throw new TypeError(messages.ClientInvalid);
    }
    if (config !== null && !ZetaPlotImporter.#isPlainObject(config)) {
      throw new TypeError(messages.ConfigInvalid);
    }
    if (fetchImpl !== null && typeof fetchImpl !== 'function') {
      throw new TypeError(messages.FetchImplInvalid);
    }
    if (
      syncService !== null
      && (
        typeof syncService !== 'object'
        || typeof syncService.pullOnStartup !== 'function'
        || typeof syncService.pushSnapshot !== 'function'
      )
    ) {
      throw new TypeError(messages.SyncServiceInvalid);
    }
    if (sync && dryRun) {
      throw new Error(messages.SyncWithDryRun);
    }
    if (sync && dbPath !== null) {
      throw new Error(messages.SyncWithDb);
    }

    const safeExportPath = ZetaPlotReader.resolveSafeExportPath(exportPath, allowedRoots);
    const rawJsonText = fs.readFileSync(safeExportPath, settings.EncodingUtf8);
    const parsedPlot = ZetaPlotReader.parse(rawJsonText, {
      titleOverride: title,
      playerNameOverride: playerName,
      withHistory,
    });

    const resolvedConfig = config ?? WorldsConfig.load();
    const trimmedDbPath = typeof dbPath === 'string' ? dbPath.trim() : settings.EmptyString;
    const resolvedDbPath = trimmedDbPath.length > 0
      ? (trimmedDbPath === settings.MemoryDbPath ? settings.MemoryDbPath : path.resolve(trimmedDbPath))
      : resolvedConfig.dbPath;
    if (resolvedDbPath.includes(settings.NulCharacter)) {
      throw new Error(messages.DbPathInvalid);
    }

    let activeSync = null;
    let pullResult = null;
    if (sync) {
      activeSync = syncService ?? R2CliSync.createSyncService({ config: resolvedConfig, fetchImpl });
      if (activeSync === null) {
        throw new Error(R2CliSync.Settings.Messages.NotConfigured);
      }
      pullResult = await R2CliSync.pull({
        config: resolvedConfig,
        syncService: activeSync,
      });
      if (pullResult.offline) {
        throw new Error(messages.SyncPullOffline);
      }
      if (pullResult.conflictBackupPath !== null || pullResult.status === SyncStatus.ConflictBackedUp) {
        const conflictMessage = pullResult.conflictBackupPath !== null
          ? `${messages.SyncPullConflictPrefix}${pullResult.conflictBackupPath}${messages.SyncPullConflictSuffix}`
          : messages.SyncPullConflictNoPath;
        throw new Error(conflictMessage);
      }
    }

    const campaignType = solo ? CampaignType.Solo : CampaignType.Ensemble;
    const { model: resolvedModel, replyReserve } = ZetaPlotImporter.resolveModelAndReserve({
      dbPath: resolvedDbPath,
      modelOverride: model,
      title: parsedPlot.title,
      requireUniqueTitle: !dryRun && !force,
    });

    const bufferedSpends = [];
    let structured;
    if (!noParse) {
      let activeClient = client;
      if (activeClient === null) {
        const resolvedApiKey = WorldsConfig.resolveApiKey(resolvedConfig).key;
        if (typeof resolvedApiKey !== 'string' || resolvedApiKey.trim().length === 0) {
          throw new Error(messages.MissingApiKey);
        }
        activeClient = new OpenRouterClient({
          apiKeyProvider: () => resolvedApiKey,
          onSpend: (spendDto) => {
            bufferedSpends.push(spendDto);
          },
          replyLog: resolvedConfig.logReplies ? new ReplyLog({ logDir: resolvedConfig.replyLogDir }) : null,
          logRequests: resolvedConfig.logRequests,
          ...(fetchImpl === null ? {} : { fetchImpl }),
        });
      }
      structured = await ZetaPlotStructurer.structure(parsedPlot, {
        campaignType,
        allPresent,
        model: resolvedModel,
        client: activeClient,
        replyReserve,
      });
    } else {
      structured = ZetaPlotStructurer.buildDeterministicPayload(parsedPlot, { campaignType, allPresent });
    }

    const warnings = [...parsedPlot.warnings, ...structured.warnings];
    const wizardPayload = structured.wizardPayload;
    const plannedTurnCount = withHistory
      ? parsedPlot.historyTurns.length
      : (parsedPlot.openingBeats.length > 0 ? 1 : 0);
    const lorebookEntryCount = wizardPayload.cast.reduce(
      (sum, member) => sum + member.lorebookEntries.length,
      0,
    );
    const openingNpcCount = Array.isArray(wizardPayload.openingEncounterNpcs)
      ? wizardPayload.openingEncounterNpcs.length
      : 0;
    const hookCount = Array.isArray(wizardPayload.hooks)
      ? wizardPayload.hooks.length
      : 0;

    const baseSummary = {
      exportPath: safeExportPath,
      title: wizardPayload.title,
      campaignType,
      player: wizardPayload.player ? wizardPayload.player.name : null,
      castCount: wizardPayload.cast.length,
      openingNpcCount,
      glossaryCount: wizardPayload.glossary.length,
      hookCount,
      lorebookEntryCount,
      turnsImported: plannedTurnCount,
      withHistory,
      parsedWithLlm: !noParse,
      model: noParse ? null : resolvedModel,
      dryRun,
    };

    if (dryRun) {
      return Object.freeze({
        ...baseSummary,
        warnings: Object.freeze(warnings),
        builderPayload: wizardPayload,
      });
    }

    if (resolvedDbPath !== settings.MemoryDbPath) {
      fs.mkdirSync(path.dirname(resolvedDbPath), { recursive: true });
    }

    let persisted;
    const store = new SqliteStore(resolvedDbPath);
    try {
      persisted = store.runTransaction(() => {
        let existingCampaign = null;
        let afterCursor = null;
        do {
          const campaignPage = store.listCampaigns({
            limit: settings.CampaignPageLimit,
            after: afterCursor,
          });
          const matchedCampaign = campaignPage.items.find((item) => item.title === wizardPayload.title);
          if (matchedCampaign !== undefined) {
            existingCampaign = matchedCampaign;
            break;
          }
          afterCursor = campaignPage.nextCursor;
        } while (afterCursor !== null);

        if (existingCampaign !== null) {
          if (!force) {
            throw new Error(
              `${messages.DuplicateCampaignPrefix}${wizardPayload.title}${messages.DuplicateCampaignSuffix}`,
            );
          }
          store.deleteCampaign(existingCampaign.id);
        }

        const created = store.createCampaignFromWizard(wizardPayload);
        const createdPlayer = created.characters.find((character) => character.isPlayer) ?? null;
        const createdCast = created.characters.filter((character) => !character.isPlayer);

        const mappedTurns = ZetaPlotImporter.mapTurnsForStore({
          parsedPlot,
          withHistory,
          campaign: created.campaign,
          player: createdPlayer,
          cast: createdCast,
        });
        warnings.push(...mappedTurns.warnings);

        const insertedTurns = mappedTurns.turnPayloads.length > 0
          ? store.importTurns(created.campaign.id, mappedTurns.turnPayloads)
          : [];

        if (campaignType === CampaignType.Ensemble) {
          const log = ScribeLogCore.create();
          let state = ScribeReplay.run(log, []);
          for (const character of created.characters) {
            const excludeSubjectIds = new Set();
            for (const otherCharacter of created.characters) {
              if (
                otherCharacter.id !== character.id
                && typeof otherCharacter.scribeSubjectId === 'string'
                && otherCharacter.scribeSubjectId.trim().length > 0
              ) {
                const trimmedSubjectId = otherCharacter.scribeSubjectId.trim();
                excludeSubjectIds.add(trimmedSubjectId);
                excludeSubjectIds.add(ScribeKnowledge.survivor(state, trimmedSubjectId));
              }
            }
            const synced = ScribeLogCore.syncCharacterSubject(log, state, {
              subjectId: character.scribeSubjectId,
              name: character.name,
              aliases: character.aliases,
              kind: ScribeCategory.SubjectKinds.Character,
              excludeSubjectIds,
            });
            if (synced.changed) {
              state = ScribeReplay.run(log, []);
            }
            character.scribeSubjectId = synced.subjectId;
            store.updateCharacter(created.campaign.id, character.id, {
              scribeSubjectId: synced.subjectId,
            });
          }

          store.saveScribeBook(created.campaign.id, {
            bookJson: JSON.stringify(log),
            lastTurnSeq: settings.InitialScribeLastTurnSeq,
            dirty: insertedTurns.length > 0,
          });

          const scribeService = new ScribeService({ store });
          const emptyCard = CharacterCard.empty();
          for (const character of created.characters) {
            if (CardFiling.changedFields(emptyCard, character.card).length > 0) {
              const filed = scribeService.fileCardAppearance({
                campaignId: created.campaign.id,
                subjectId: character.scribeSubjectId,
                before: emptyCard,
                after: character.card,
              });
              store.setCardFiledFactIds(created.campaign.id, character.id, filed.filedFactIds);
            }
          }
        }

        for (const spendDto of bufferedSpends) {
          store.recordSpend({
            ...spendDto,
            campaignId: created.campaign.id,
          });
        }

        return {
          campaignId: created.campaign.id,
          replacedExisting: existingCampaign !== null,
          turnsImported: insertedTurns.length,
        };
      });
    } finally {
      store.close();
    }

    let syncSummary = null;
    if (sync) {
      const pushResult = await R2CliSync.push({
        config: resolvedConfig,
        syncService: activeSync,
      });
      if (pushResult.conflict || pushResult.status === SyncStatus.Conflict) {
        throw new Error(messages.SyncPushConflict);
      }
      syncSummary = Object.freeze({
        pull: pullResult,
        push: pushResult,
      });
    }

    const finalSummary = {
      ...baseSummary,
      turnsImported: persisted.turnsImported,
      warnings: Object.freeze(warnings),
      dbPath: resolvedDbPath,
      campaignId: persisted.campaignId,
      replacedExisting: persisted.replacedExisting,
    };
    if (syncSummary !== null) {
      finalSummary.sync = syncSummary;
    }
    return Object.freeze(finalSummary);
  }

  static {
    Object.freeze(this);
  }
}
