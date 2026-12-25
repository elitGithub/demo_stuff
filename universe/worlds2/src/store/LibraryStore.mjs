import { randomUUID } from 'node:crypto';
import { AvatarImage } from './AvatarImage.mjs';
import { CharacterCard } from './CharacterCard.mjs';
import { CharacterTemplate } from './CharacterTemplate.mjs';
import { ConflictError } from './ConflictError.mjs';
import { EncounterConfig } from './EncounterConfig.mjs';
import { PlainObjectCheck } from './PlainObjectCheck.mjs';
import { StorePagination } from './StorePagination.mjs';
import { WorldStateStore } from './WorldStateStore.mjs';
import { WorldTemplate } from './WorldTemplate.mjs';
import { WorldTemplateSeeds } from './WorldTemplateSeeds.mjs';
import { CharacterTemplateRole } from './enums/CharacterTemplateRole.mjs';
import { CharacterTier } from './enums/CharacterTier.mjs';

export class LibraryStore {
  static Settings = Object.freeze({
    DefaultLimit: StorePagination.Settings.DefaultLimit,
    MinLimit: StorePagination.Settings.MinLimit,
    MaxLimit: StorePagination.Settings.MaxLimit,
    Zero: 0,
    One: 1,
    EmptyText: '',
    Space: ' ',
    ForbiddenSingleLinePattern: /[\p{Cc}\p{Zl}\p{Zp}<>]+/gu,
    WhitespaceCollapsePattern: /\s+/g,
    StringType: 'string',
    BooleanType: 'boolean',
    FunctionType: 'function',
    ObjectType: 'object',
    DefaultLabelOpen: ' (',
    DefaultLabelClose: ')',
    SeedMarkerKey: 'worldTemplatesSeeded',
    SeedMarkerValueJson: 'true',
    RequiredFunctionDependencies: Object.freeze([
      'runTransaction',
      'bumpChangeSeq',
      'clock',
      'getCampaign',
      'listAllGlossaryEntries',
      'getCharacter',
      'getCharacterAvatar',
      'loadCurrentCardEntries',
      'loadOutgoingRelationships',
      'listCampaignRules',
    ]),
    RequiredObjectDependencies: Object.freeze(['db', 'ruleDefaults']),
    ListWorldOptionsKeys: Object.freeze(['limit', 'after', 'q']),
    DuplicateWorldOptionsKeys: Object.freeze(['name']),
    RestoreStarterOptionsKeys: Object.freeze(['builtinKey', 'overwriteExisting']),
    SaveWorldOptionsKeys: Object.freeze(['name', 'description', 'tags', 'includeEncounters', 'includeRules']),
    ListCharacterOptionsKeys: Object.freeze(['role', 'limit', 'after', 'q']),
    DuplicateCharacterOptionsKeys: Object.freeze(['label', 'role']),
    SaveCharacterOptionsKeys: Object.freeze(['label', 'role']),
    UpsertAvatarPayloadKeys: Object.freeze(['mimeType', 'imageBlob', 'prompt']),
    Fields: Object.freeze({
      Id: 'id',
      TemplateId: 'templateId',
      CampaignId: 'campaignId',
      CharacterId: 'characterId',
      BuiltinKey: 'builtinKey',
      ListWorldOptions: 'listWorldTemplates options',
      DuplicateWorldOptions: 'duplicateWorldTemplate options',
      RestoreStarterOptions: 'restoreStarterWorldTemplates options',
      SaveWorldOptions: 'saveWorldTemplateFromCampaign options',
      ListCharacterOptions: 'listCharacterTemplates options',
      DuplicateCharacterOptions: 'duplicateCharacterTemplate options',
      SaveCharacterOptions: 'saveCharacterTemplateFromCampaign options',
      AvatarPayload: 'Avatar payload',
    }),
    Sql: Object.freeze({
      WherePrefix: 'WHERE ',
      AndPrefix: ' AND ',
      CharacterRoleWhereClause: 'ct.role = ?',
      WorldTemplateSearchClause: `(
        lower(name) LIKE ? ESCAPE '\\'
        OR lower(description) LIKE ? ESCAPE '\\'
        OR EXISTS (
          SELECT 1
          FROM json_each(world_templates.tags_json)
          WHERE lower(CAST(value AS TEXT)) LIKE ? ESCAPE '\\'
        )
      )`,
      CountWorldTemplatesPrefix: 'SELECT COUNT(*) AS total FROM world_templates ',
      WorldTemplateCursorClause: '(updated_at < ? OR (updated_at = ? AND id < ?))',
      SelectWorldTemplatesPrefix: 'SELECT * FROM world_templates ',
      WorldTemplateOrderLimitSuffix: ' ORDER BY updated_at DESC, id DESC LIMIT ?',
      CharacterTemplateSearchClause: `(
        lower(ct.label) LIKE ? ESCAPE '\\'
        OR lower(ct.name) LIKE ? ESCAPE '\\'
        OR EXISTS (
          SELECT 1
          FROM json_each(ct.aliases_json)
          WHERE lower(CAST(value AS TEXT)) LIKE ? ESCAPE '\\'
        )
      )`,
      CountCharacterTemplatesPrefix: 'SELECT COUNT(*) AS total FROM character_templates ct ',
      CharacterTemplateCursorClause: '(ct.updated_at < ? OR (ct.updated_at = ? AND ct.id < ?))',
      CharacterTemplateOrderLimitSuffix: ' ORDER BY ct.updated_at DESC, ct.id DESC LIMIT ?',
      SelectSeedMarker: 'SELECT value_json FROM settings WHERE key = ?',
      UpsertSeedMarker: 'INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)',
      SelectExistingBuiltinKeys: 'SELECT builtin_key FROM world_templates WHERE builtin_key IS NOT NULL',
      SelectWorldTemplateById: 'SELECT * FROM world_templates WHERE id = ?',
      SelectWorldTemplateIdByBuiltinKey: 'SELECT id FROM world_templates WHERE builtin_key = ?',
      InsertWorldTemplate: `INSERT INTO world_templates (
        id, builtin_key, name, description, tags_json, variables_json, entries_json,
        defaults_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      UpdateWorldTemplate: `UPDATE world_templates
        SET name = ?, description = ?, tags_json = ?, variables_json = ?, entries_json = ?,
            defaults_json = ?, updated_at = ?
        WHERE id = ?`,
      DeleteWorldTemplate: 'DELETE FROM world_templates WHERE id = ?',
      CharacterTemplateSelectFrom: `SELECT ct.*, cta.updated_at AS avatar_updated_at, cta.prompt AS avatar_prompt
        FROM character_templates ct
        LEFT JOIN character_template_avatars cta ON cta.template_id = ct.id`,
      SelectCharacterTemplateById: `SELECT ct.*, cta.updated_at AS avatar_updated_at, cta.prompt AS avatar_prompt
        FROM character_templates ct
        LEFT JOIN character_template_avatars cta ON cta.template_id = ct.id
        WHERE ct.id = ?`,
      SelectCharacterTemplateId: 'SELECT id FROM character_templates WHERE id = ?',
      InsertCharacterTemplate: `INSERT INTO character_templates (
        id, role, label, name, slug, aliases_json, tier, card_json, knowledge_domains_json,
        lorebook_entries_json, preset_relationships_json, avatar_token, avatar_initials, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      UpdateCharacterTemplate: `UPDATE character_templates
        SET role = ?, label = ?, name = ?, slug = ?, aliases_json = ?, tier = ?, card_json = ?,
            knowledge_domains_json = ?, lorebook_entries_json = ?, preset_relationships_json = ?, avatar_token = ?,
            avatar_initials = ?, updated_at = ?
        WHERE id = ?`,
      DeleteCharacterTemplate: 'DELETE FROM character_templates WHERE id = ?',
      SelectCharacterTemplateAvatar: `SELECT template_id, mime_type, image_blob, prompt, updated_at
        FROM character_template_avatars
        WHERE template_id = ?`,
      UpsertCharacterTemplateAvatar: `INSERT INTO character_template_avatars (
        template_id, mime_type, image_blob, prompt, updated_at
      ) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(template_id) DO UPDATE SET
        mime_type = excluded.mime_type,
        image_blob = excluded.image_blob,
        prompt = excluded.prompt,
        updated_at = excluded.updated_at`,
      DeleteCharacterTemplateAvatar: 'DELETE FROM character_template_avatars WHERE template_id = ?',
    }),
    Messages: Object.freeze({
      DepsNotPlainObject: 'LibraryStore dependencies must be a plain object.',
      MissingDependencyPrefix: 'LibraryStore missing required dependency: ',
      LabelType: 'label must be a string.',
      LabelForbidden: 'label must not contain <, >, or control characters.',
      DuplicateBuiltinKeyPrefix: 'A world template with builtinKey already exists: ',
      OverwriteBoolean: 'overwriteExisting must be a boolean.',
      UnknownStarterKeyPrefix: 'Unknown starter template key: ',
      IncludeEncountersBoolean: 'includeEncounters must be a boolean.',
      IncludeRulesBoolean: 'includeRules must be a boolean.',
      CampaignGlossaryTooLargePrefix: 'Campaign has too many glossary entries to save as a world template (maximum ',
      CampaignGlossaryTooLargeSuffix: ').',
      CharacterEntriesTooLargePrefix: 'Character has too many current card entries to save as a character template (maximum ',
      CharacterEntriesTooLargeSuffix: ').',
      AvatarMimeError: 'Avatar image must be WebP, JPEG, or PNG.',
      AvatarBlobTypeError: 'imageBlob must be a Buffer or Uint8Array.',
      AvatarBlobEmptyError: 'Avatar image must not be empty.',
      AvatarBlobSizeError: 'Avatar image exceeds maximum allowed byte size.',
      AvatarBlobMagicError: 'Avatar image binary header does not match declared MIME type.',
    }),
  });

  #db;
  #runTransaction;
  #bumpChangeSeq;
  #ruleDefaults;
  #clock;
  #getCampaign;
  #listAllGlossaryEntries;
  #getCharacter;
  #getCharacterAvatar;
  #loadCurrentCardEntries;
  #loadOutgoingRelationships;
  #listCampaignRules;

  /**
   * @param {{db: import('node:sqlite').DatabaseSync, runTransaction: (operation: () => unknown) => unknown, bumpChangeSeq: () => void, ruleDefaults: import('./RuleDefaults.mjs').RuleDefaults, clock: () => string, getCampaign: (campaignId: string) => object | null, listAllGlossaryEntries: (campaignId: string) => Array<object>, getCharacter: (campaignId: string, characterId: string) => object | null, getCharacterAvatar: (campaignId: string, characterId: string) => object | null, loadCurrentCardEntries: (campaignId: string, characterIds: ReadonlyArray<string>) => Map<string, ReadonlyArray<object>>, loadOutgoingRelationships: (campaignId: string, characterId: string) => ReadonlyArray<object>, listCampaignRules: (campaignId: string) => ReadonlyArray<object>}} dependencies
   * @throws {TypeError}
   */
  constructor(dependencies) {
    const settings = LibraryStore.Settings;
    if (!EncounterConfig.isPlainObject(dependencies)) {
      throw new TypeError(settings.Messages.DepsNotPlainObject);
    }
    for (const depName of settings.RequiredFunctionDependencies) {
      if (typeof dependencies[depName] !== settings.FunctionType) {
        throw new TypeError(`${settings.Messages.MissingDependencyPrefix}${depName}`);
      }
    }
    for (const objectDepName of settings.RequiredObjectDependencies) {
      if (dependencies[objectDepName] === null || typeof dependencies[objectDepName] !== settings.ObjectType) {
        throw new TypeError(`${settings.Messages.MissingDependencyPrefix}${objectDepName}`);
      }
    }

    this.#db = dependencies.db;
    this.#runTransaction = dependencies.runTransaction;
    this.#bumpChangeSeq = dependencies.bumpChangeSeq;
    this.#ruleDefaults = dependencies.ruleDefaults;
    this.#clock = dependencies.clock;
    this.#getCampaign = dependencies.getCampaign;
    this.#listAllGlossaryEntries = dependencies.listAllGlossaryEntries;
    this.#getCharacter = dependencies.getCharacter;
    this.#getCharacterAvatar = dependencies.getCharacterAvatar;
    this.#loadCurrentCardEntries = dependencies.loadCurrentCardEntries;
    this.#loadOutgoingRelationships = dependencies.loadOutgoingRelationships;
    this.#listCampaignRules = dependencies.listCampaignRules;
  }

  /**
   * @returns {{seededCount: number}}
   * @throws {Error}
   */
  seedStarterWorldTemplatesIfNeeded() {
    const settings = LibraryStore.Settings;
    return this.#runTransaction(() => {
      const markerRow = this.#db.prepare(settings.Sql.SelectSeedMarker).get(settings.SeedMarkerKey);
      if (markerRow !== undefined) {
        return { seededCount: settings.Zero };
      }

      const seeds = WorldTemplateSeeds.load({ ruleDefaults: this.#ruleDefaults });
      const existingRows = this.#db.prepare(settings.Sql.SelectExistingBuiltinKeys).all();
      const existingKeys = new Set(existingRows.map((row) => row.builtin_key));
      const now = this.#clock();
      let seededCount = settings.Zero;

      for (const seed of seeds) {
        if (existingKeys.has(seed.builtinKey)) {
          continue;
        }
        this.#insertWorldTemplateRow(seed, randomUUID(), now);
        seededCount += settings.One;
      }

      this.#db.prepare(settings.Sql.UpsertSeedMarker).run(
        settings.SeedMarkerKey,
        settings.SeedMarkerValueJson,
      );
      return { seededCount };
    });
  }

  /**
   * @param {{limit?: number, after?: string | null, q?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  listWorldTemplates(options = {}) {
    const settings = LibraryStore.Settings;
    PlainObjectCheck.assert(options, settings.Fields.ListWorldOptions, settings.ListWorldOptionsKeys);
    const {
      limit = settings.DefaultLimit,
      after = null,
      q = settings.EmptyText,
    } = options;
    const validLimit = StorePagination.validateLimit(limit);
    const normalizedQuery = StorePagination.normalizeSearchQuery(q);

    const whereClauses = [];
    const filterParams = [];
    if (normalizedQuery !== null) {
      const likePattern = StorePagination.buildLikePattern(normalizedQuery);
      whereClauses.push(settings.Sql.WorldTemplateSearchClause);
      filterParams.push(likePattern, likePattern, likePattern);
    }

    const baseWhereSql = whereClauses.length > settings.Zero
      ? `${settings.Sql.WherePrefix}${whereClauses.join(settings.Sql.AndPrefix)}`
      : settings.EmptyText;
    const totalRow = this.#db.prepare(
      `${settings.Sql.CountWorldTemplatesPrefix}${baseWhereSql}`,
    ).get(...filterParams);

    let rows;
    if (after !== null) {
      const cursor = StorePagination.decodeCursor(after);
      const cursorWhere = whereClauses.length > settings.Zero
        ? `${baseWhereSql}${settings.Sql.AndPrefix}${settings.Sql.WorldTemplateCursorClause}`
        : `${settings.Sql.WherePrefix}${settings.Sql.WorldTemplateCursorClause}`;
      rows = this.#db.prepare(
        `${settings.Sql.SelectWorldTemplatesPrefix}${cursorWhere}${settings.Sql.WorldTemplateOrderLimitSuffix}`,
      ).all(...filterParams, cursor.updatedAt, cursor.updatedAt, cursor.id, validLimit + settings.One);
    } else {
      rows = this.#db.prepare(
        `${settings.Sql.SelectWorldTemplatesPrefix}${baseWhereSql}${settings.Sql.WorldTemplateOrderLimitSuffix}`,
      ).all(...filterParams, validLimit + settings.One);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(settings.Zero, validLimit) : rows;
    const items = pageRows.map((row) => {
      const tags = JSON.parse(row.tags_json);
      const variables = JSON.parse(row.variables_json);
      const entries = JSON.parse(row.entries_json);
      const defaults = JSON.parse(row.defaults_json);
      const encounterDefaults = defaults.encounterDefaults;
      const hasEncounterDefaults =
        EncounterConfig.isPlainObject(encounterDefaults) &&
        (EncounterConfig.Settings.WeightedFields.some(
          (field) => Array.isArray(encounterDefaults[field]) && encounterDefaults[field].length > settings.Zero,
        ) ||
          (typeof encounterDefaults[WorldTemplate.Settings.RegionNotesKey] === settings.StringType &&
            encounterDefaults[WorldTemplate.Settings.RegionNotesKey].length > settings.Zero));
      const hasRuleDefaults =
        Array.isArray(defaults.ruleToggles) && defaults.ruleToggles.length > settings.Zero;

      return {
        id: row.id,
        builtinKey: row.builtin_key,
        name: row.name,
        description: row.description,
        tags,
        variableCount: variables.length,
        entryCount: entries.length,
        hasEncounterDefaults,
        hasRuleDefaults,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    });

    const lastItem = items[items.length - settings.One];
    const nextCursor = hasMore
      ? StorePagination.encodeCursor({ updatedAt: lastItem.updatedAt, id: lastItem.id })
      : null;
    return { items, total: Number(totalRow.total), nextCursor };
  }

  /**
   * @param {string} id
   * @returns {object | null}
   * @throws {RangeError | SyntaxError}
   */
  getWorldTemplate(id) {
    StorePagination.validateNonEmptyString(id, LibraryStore.Settings.Fields.Id);
    const row = this.#db.prepare(LibraryStore.Settings.Sql.SelectWorldTemplateById).get(id.trim());
    if (row === undefined) {
      return null;
    }
    const settings = LibraryStore.Settings;
    const rawEntries = JSON.parse(row.entries_json);
    const normalizedEntries = Array.isArray(rawEntries)
      ? rawEntries.map((entry) => ({
          ...entry,
          deepNotes: typeof entry?.deepNotes === settings.StringType ? entry.deepNotes : settings.EmptyText,
          knowledgeDomains: Array.isArray(entry?.knowledgeDomains) ? entry.knowledgeDomains : [],
          knownBy: Array.isArray(entry?.knownBy) ? entry.knownBy : [],
        }))
      : [];
    return {
      id: row.id,
      builtinKey: row.builtin_key,
      name: row.name,
      description: row.description,
      tags: JSON.parse(row.tags_json),
      variables: JSON.parse(row.variables_json),
      entries: normalizedEntries,
      defaults: JSON.parse(row.defaults_json),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * @param {Record<string, unknown>} input
   * @returns {object}
   * @throws {TypeError | RangeError | ConflictError}
   */
  createWorldTemplate(input) {
    const settings = LibraryStore.Settings;
    const validated = WorldTemplate.validateInput(input, {
      ruleDefaults: this.#ruleDefaults,
      partial: false,
    });

    return this.#runTransaction(() => {
      if (validated.builtinKey !== null) {
        const existingRow = this.#db.prepare(settings.Sql.SelectWorldTemplateIdByBuiltinKey).get(
          validated.builtinKey,
        );
        if (existingRow !== undefined) {
          throw new ConflictError(`${settings.Messages.DuplicateBuiltinKeyPrefix}${validated.builtinKey}`);
        }
      }
      const templateId = randomUUID();
      const now = this.#clock();
      this.#insertWorldTemplateRow(validated, templateId, now);
      this.#bumpChangeSeq();
      return this.getWorldTemplate(templateId);
    });
  }

  /**
   * @param {string} id
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  updateWorldTemplate(id, patch) {
    const settings = LibraryStore.Settings;
    StorePagination.validateNonEmptyString(id, settings.Fields.Id);
    const trimmedId = id.trim();
    const validatedPatch = WorldTemplate.validateInput(patch, {
      ruleDefaults: this.#ruleDefaults,
      partial: true,
    });

    return this.#runTransaction(() => {
      const existing = this.getWorldTemplate(trimmedId);
      if (existing === null) {
        return null;
      }
      const nextName = validatedPatch.name ?? existing.name;
      const nextDescription = validatedPatch.description ?? existing.description;
      const nextTags = validatedPatch.tags ?? existing.tags;
      const nextVariables = validatedPatch.variables ?? existing.variables;
      const nextEntries = validatedPatch.entries ?? existing.entries;
      const nextDefaults = validatedPatch.defaults ?? existing.defaults;
      const now = this.#clock();

      this.#db.prepare(settings.Sql.UpdateWorldTemplate).run(
        nextName,
        nextDescription,
        JSON.stringify(nextTags),
        JSON.stringify(nextVariables),
        JSON.stringify(nextEntries),
        JSON.stringify(nextDefaults),
        now,
        trimmedId,
      );
      this.#bumpChangeSeq();
      return this.getWorldTemplate(trimmedId);
    });
  }

  /**
   * @param {string} id
   * @returns {boolean}
   * @throws {RangeError}
   */
  deleteWorldTemplate(id) {
    const settings = LibraryStore.Settings;
    StorePagination.validateNonEmptyString(id, settings.Fields.Id);
    const trimmedId = id.trim();

    return this.#runTransaction(() => {
      const result = this.#db.prepare(settings.Sql.DeleteWorldTemplate).run(trimmedId);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} id
   * @param {{name?: string}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  duplicateWorldTemplate(id, options = {}) {
    const settings = LibraryStore.Settings;
    StorePagination.validateNonEmptyString(id, settings.Fields.Id);
    PlainObjectCheck.assert(options, settings.Fields.DuplicateWorldOptions, settings.DuplicateWorldOptionsKeys);
    const trimmedId = id.trim();

    return this.#runTransaction(() => {
      const existing = this.getWorldTemplate(trimmedId);
      if (existing === null) {
        return null;
      }
      const copyName = options.name !== undefined
        ? options.name
        : StorePagination.clampCopyLabel(
            existing.name,
            StorePagination.Settings.CopySuffix,
            WorldTemplate.Settings.MaxNameLength,
          );
      const clonedEntries = existing.entries.map((entry) => ({
        ...entry,
        id: randomUUID(),
      }));
      const validated = WorldTemplate.validateInput(
        {
          builtinKey: null,
          name: copyName,
          description: existing.description,
          tags: existing.tags,
          variables: existing.variables,
          entries: clonedEntries,
          defaults: existing.defaults,
        },
        { ruleDefaults: this.#ruleDefaults, partial: false },
      );

      const newId = randomUUID();
      const now = this.#clock();
      this.#insertWorldTemplateRow(validated, newId, now);
      this.#bumpChangeSeq();
      return this.getWorldTemplate(newId);
    });
  }

  /**
   * @param {{builtinKey?: string | null, overwriteExisting?: boolean}} [options]
   * @returns {{restoredIds: Array<string>, skippedKeys: Array<string>}}
   * @throws {TypeError | RangeError | Error}
   */
  restoreStarterWorldTemplates(options = {}) {
    const settings = LibraryStore.Settings;
    PlainObjectCheck.assert(options, settings.Fields.RestoreStarterOptions, settings.RestoreStarterOptionsKeys);
    const { builtinKey = null, overwriteExisting = false } = options;
    if (typeof overwriteExisting !== settings.BooleanType) {
      throw new TypeError(settings.Messages.OverwriteBoolean);
    }
    if (builtinKey !== null) {
      StorePagination.validateNonEmptyString(builtinKey, settings.Fields.BuiltinKey);
    }

    const seeds = WorldTemplateSeeds.load({ ruleDefaults: this.#ruleDefaults });
    const targetKey = builtinKey === null ? null : builtinKey.trim();
    let targets = seeds;
    if (targetKey !== null) {
      const matched = seeds.find((seed) => seed.builtinKey === targetKey);
      if (matched === undefined) {
        throw new RangeError(`${settings.Messages.UnknownStarterKeyPrefix}${targetKey}`);
      }
      targets = [matched];
    }

    return this.#runTransaction(() => {
      const now = this.#clock();
      const restoredIds = [];
      const skippedKeys = [];

      for (const seed of targets) {
        const existingRow = this.#db.prepare(settings.Sql.SelectWorldTemplateIdByBuiltinKey).get(
          seed.builtinKey,
        );
        if (existingRow === undefined) {
          const newId = randomUUID();
          this.#insertWorldTemplateRow(seed, newId, now);
          restoredIds.push(newId);
        } else if (targetKey !== null || overwriteExisting) {
          this.#db.prepare(settings.Sql.UpdateWorldTemplate).run(
            seed.name,
            seed.description,
            JSON.stringify(seed.tags),
            JSON.stringify(seed.variables),
            JSON.stringify(seed.entries),
            JSON.stringify(seed.defaults),
            now,
            existingRow.id,
          );
          restoredIds.push(existingRow.id);
        } else {
          skippedKeys.push(seed.builtinKey);
        }
      }

      this.#db.prepare(settings.Sql.UpsertSeedMarker).run(
        settings.SeedMarkerKey,
        settings.SeedMarkerValueJson,
      );
      if (restoredIds.length > settings.Zero) {
        this.#bumpChangeSeq();
      }
      return { restoredIds, skippedKeys };
    });
  }

  /**
   * @param {string} campaignId
   * @param {{name: string, description?: string, tags?: ReadonlyArray<string>, includeEncounters?: boolean, includeRules?: boolean}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  saveWorldTemplateFromCampaign(campaignId, options = {}) {
    const settings = LibraryStore.Settings;
    StorePagination.validateNonEmptyString(campaignId, settings.Fields.CampaignId);
    PlainObjectCheck.assert(options, settings.Fields.SaveWorldOptions, settings.SaveWorldOptionsKeys);
    const {
      name,
      description = settings.EmptyText,
      tags = [],
      includeEncounters = false,
      includeRules = false,
    } = options;
    if (typeof includeEncounters !== settings.BooleanType) {
      throw new TypeError(settings.Messages.IncludeEncountersBoolean);
    }
    if (typeof includeRules !== settings.BooleanType) {
      throw new TypeError(settings.Messages.IncludeRulesBoolean);
    }

    const trimmedCampaignId = campaignId.trim();
    return this.#runTransaction(() => {
      const campaign = this.#getCampaign(trimmedCampaignId);
      if (campaign === null) {
        return null;
      }
      const glossaryEntries = this.#listAllGlossaryEntries(trimmedCampaignId);
      if (glossaryEntries.length > WorldTemplate.Settings.MaxEntries) {
        throw new RangeError(
          `${settings.Messages.CampaignGlossaryTooLargePrefix}${WorldTemplate.Settings.MaxEntries}${settings.Messages.CampaignGlossaryTooLargeSuffix}`,
        );
      }

      const entries = glossaryEntries.map((entry) => ({
        id: randomUUID(),
        term: entry.term,
        aliases: entry.aliases,
        category: entry.category,
        definition: entry.definition,
        deepNotes: entry.deepNotes,
        knowledgeDomains: entry.knowledgeDomains,
        knownBy: [],
        secretNotes: entry.secretNotes,
        alwaysActive: entry.alwaysActive,
        defaultIncluded: true,
      }));

      const defaults = {};
      if (includeEncounters && EncounterConfig.isPlainObject(campaign.encounterConfig)) {
        const encounterDefaults = {};
        for (const weightedField of EncounterConfig.Settings.WeightedFields) {
          if (Array.isArray(campaign.encounterConfig[weightedField])) {
            encounterDefaults[weightedField] = campaign.encounterConfig[weightedField].map((item) => ({
              label: item.label,
              weight: item.weight,
            }));
          }
        }
        if (typeof campaign.encounterConfig[WorldTemplate.Settings.RegionNotesKey] === settings.StringType) {
          encounterDefaults[WorldTemplate.Settings.RegionNotesKey] =
            campaign.encounterConfig[WorldTemplate.Settings.RegionNotesKey];
        }
        defaults.encounterDefaults = encounterDefaults;
      }

      if (includeRules) {
        const defaultEnabledByRuleId = new Map(
          this.#ruleDefaults.list().map((rule) => [rule.ruleId, rule.enabled]),
        );
        const ruleToggles = [];
        for (const campaignRule of this.#listCampaignRules(trimmedCampaignId)) {
          if (
            defaultEnabledByRuleId.has(campaignRule.ruleId) &&
            defaultEnabledByRuleId.get(campaignRule.ruleId) !== campaignRule.enabled
          ) {
            ruleToggles.push({ ruleId: campaignRule.ruleId, enabled: campaignRule.enabled });
          }
        }
        if (ruleToggles.length > settings.Zero) {
          defaults.ruleToggles = ruleToggles;
        }
      }

      const validated = WorldTemplate.validateInput(
        {
          builtinKey: null,
          name,
          description,
          tags,
          variables: [],
          entries,
          defaults,
        },
        { ruleDefaults: this.#ruleDefaults, partial: false },
      );

      const newId = randomUUID();
      const now = this.#clock();
      this.#insertWorldTemplateRow(validated, newId, now);
      this.#bumpChangeSeq();
      return this.getWorldTemplate(newId);
    });
  }

  /**
   * @param {{role?: string | null, limit?: number, after?: string | null, q?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  listCharacterTemplates(options = {}) {
    const settings = LibraryStore.Settings;
    PlainObjectCheck.assert(options, settings.Fields.ListCharacterOptions, settings.ListCharacterOptionsKeys);
    const {
      role = null,
      limit = settings.DefaultLimit,
      after = null,
      q = settings.EmptyText,
    } = options;
    if (role !== null) {
      CharacterTemplateRole.label(role);
    }
    const validLimit = StorePagination.validateLimit(limit);
    const normalizedQuery = StorePagination.normalizeSearchQuery(q);

    const whereClauses = [];
    const filterParams = [];
    if (role !== null) {
      whereClauses.push(settings.Sql.CharacterRoleWhereClause);
      filterParams.push(role);
    }
    if (normalizedQuery !== null) {
      const likePattern = StorePagination.buildLikePattern(normalizedQuery);
      whereClauses.push(settings.Sql.CharacterTemplateSearchClause);
      filterParams.push(likePattern, likePattern, likePattern);
    }

    const baseWhereSql = whereClauses.length > settings.Zero
      ? `${settings.Sql.WherePrefix}${whereClauses.join(settings.Sql.AndPrefix)}`
      : settings.EmptyText;
    const totalRow = this.#db.prepare(
      `${settings.Sql.CountCharacterTemplatesPrefix}${baseWhereSql}`,
    ).get(...filterParams);

    let rows;
    if (after !== null) {
      const cursor = StorePagination.decodeCursor(after);
      const cursorWhere = whereClauses.length > settings.Zero
        ? `${baseWhereSql}${settings.Sql.AndPrefix}${settings.Sql.CharacterTemplateCursorClause}`
        : `${settings.Sql.WherePrefix}${settings.Sql.CharacterTemplateCursorClause}`;
      rows = this.#db.prepare(
        `${settings.Sql.CharacterTemplateSelectFrom} ${cursorWhere}${settings.Sql.CharacterTemplateOrderLimitSuffix}`,
      ).all(...filterParams, cursor.updatedAt, cursor.updatedAt, cursor.id, validLimit + settings.One);
    } else {
      rows = this.#db.prepare(
        `${settings.Sql.CharacterTemplateSelectFrom} ${baseWhereSql}${settings.Sql.CharacterTemplateOrderLimitSuffix}`,
      ).all(...filterParams, validLimit + settings.One);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(settings.Zero, validLimit) : rows;
    const items = pageRows.map((row) => this.#mapCharacterTemplate(row));
    const lastItem = items[items.length - settings.One];
    const nextCursor = hasMore
      ? StorePagination.encodeCursor({ updatedAt: lastItem.updatedAt, id: lastItem.id })
      : null;
    return { items, total: Number(totalRow.total), nextCursor };
  }

  /**
   * @param {string} id
   * @returns {object | null}
   * @throws {RangeError | SyntaxError}
   */
  getCharacterTemplate(id) {
    StorePagination.validateNonEmptyString(id, LibraryStore.Settings.Fields.Id);
    const row = this.#db.prepare(LibraryStore.Settings.Sql.SelectCharacterTemplateById).get(id.trim());
    if (row === undefined) {
      return null;
    }
    return this.#mapCharacterTemplate(row);
  }

  /**
   * @param {Record<string, unknown>} input
   * @returns {object}
   * @throws {TypeError | RangeError}
   */
  createCharacterTemplate(input) {
    const validated = CharacterTemplate.validateInput(input, { partial: false });
    return this.#runTransaction(() => {
      const templateId = randomUUID();
      const now = this.#clock();
      this.#insertCharacterTemplateRow(validated, templateId, now);
      this.#bumpChangeSeq();
      return this.getCharacterTemplate(templateId);
    });
  }

  /**
   * @param {string} id
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  updateCharacterTemplate(id, patch) {
    const settings = LibraryStore.Settings;
    StorePagination.validateNonEmptyString(id, settings.Fields.Id);
    const trimmedId = id.trim();

    return this.#runTransaction(() => {
      const existing = this.getCharacterTemplate(trimmedId);
      if (existing === null) {
        return null;
      }
      const validatedPatch = CharacterTemplate.validateInput(patch, {
        partial: true,
        existingRole: existing.role,
      });

      const nextRole = validatedPatch.role ?? existing.role;
      const nextLabel = validatedPatch.label ?? existing.label;
      const nextName = validatedPatch.name ?? existing.name;
      const nextSlug = validatedPatch.slug ?? existing.slug;
      const nextAliases = validatedPatch.aliases ?? existing.aliases;
      const nextTier = nextRole === CharacterTemplateRole.Player
        ? CharacterTier.Main
        : (validatedPatch.tier ?? existing.tier);
      const nextCard = validatedPatch.card ?? existing.card;
      const nextKnowledgeDomains = validatedPatch.knowledgeDomains ?? existing.knowledgeDomains;
      const nextLorebook = validatedPatch.lorebookEntries ?? existing.lorebookEntries;
      let nextPresetRelationships = existing.presetRelationships;
      if (patch.presetRelationships !== undefined) {
        nextPresetRelationships = validatedPatch.presetRelationships;
      } else if (validatedPatch.presetRelationships !== undefined) {
        const existingTargets = new Set(
          existing.presetRelationships.map((entry) => CharacterTemplate.normalizePresetTarget(entry.toLabel)),
        );
        const appended = validatedPatch.presetRelationships.filter(
          (entry) => !existingTargets.has(CharacterTemplate.normalizePresetTarget(entry.toLabel)),
        );
        nextPresetRelationships = [...existing.presetRelationships, ...appended];
      }
      const nextAvatarToken = validatedPatch.avatarToken ?? existing.avatarToken;
      const nextAvatarInitials = validatedPatch.avatarInitials ?? existing.avatarInitials;
      const now = this.#clock();

      this.#db.prepare(settings.Sql.UpdateCharacterTemplate).run(
        nextRole,
        nextLabel,
        nextName,
        nextSlug,
        JSON.stringify(nextAliases),
        nextTier,
        JSON.stringify(nextCard.toObject()),
        JSON.stringify(nextKnowledgeDomains),
        JSON.stringify(nextLorebook),
        JSON.stringify(nextPresetRelationships),
        nextAvatarToken,
        nextAvatarInitials,
        now,
        trimmedId,
      );
      this.#bumpChangeSeq();
      return this.getCharacterTemplate(trimmedId);
    });
  }

  /**
   * @param {string} id
   * @returns {boolean}
   * @throws {RangeError}
   */
  deleteCharacterTemplate(id) {
    const settings = LibraryStore.Settings;
    StorePagination.validateNonEmptyString(id, settings.Fields.Id);
    const trimmedId = id.trim();

    return this.#runTransaction(() => {
      const result = this.#db.prepare(settings.Sql.DeleteCharacterTemplate).run(trimmedId);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} id
   * @param {{label?: string, role?: string}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  duplicateCharacterTemplate(id, options = {}) {
    const settings = LibraryStore.Settings;
    StorePagination.validateNonEmptyString(id, settings.Fields.Id);
    PlainObjectCheck.assert(
      options,
      settings.Fields.DuplicateCharacterOptions,
      settings.DuplicateCharacterOptionsKeys,
    );
    const trimmedId = id.trim();

    return this.#runTransaction(() => {
      const existing = this.getCharacterTemplate(trimmedId);
      if (existing === null) {
        return null;
      }
      const nextRole = options.role !== undefined ? options.role : existing.role;
      const nextLabel = options.label !== undefined
        ? options.label
        : StorePagination.clampCopyLabel(
            existing.label,
            StorePagination.Settings.CopySuffix,
            CharacterTemplate.Settings.MaxLabelLength,
          );
      const nextTier = nextRole === CharacterTemplateRole.Player ? CharacterTier.Main : existing.tier;

      const validated = CharacterTemplate.validateInput(
        {
          role: nextRole,
          label: nextLabel,
          name: existing.name,
          slug: existing.slug,
          aliases: existing.aliases,
          tier: nextTier,
          card: existing.card.toObject(),
          knowledgeDomains: existing.knowledgeDomains,
          lorebookEntries: existing.lorebookEntries,
          presetRelationships: existing.presetRelationships,
          avatarToken: existing.avatarToken,
          avatarInitials: existing.avatarInitials,
        },
        { partial: false },
      );

      const newId = randomUUID();
      const now = this.#clock();
      this.#insertCharacterTemplateRow(validated, newId, now);

      const existingAvatar = this.getCharacterTemplateAvatar(trimmedId);
      if (existingAvatar !== null) {
        this.#db.prepare(settings.Sql.UpsertCharacterTemplateAvatar).run(
          newId,
          existingAvatar.mimeType,
          existingAvatar.imageBlob,
          existingAvatar.prompt,
          now,
        );
      }

      this.#bumpChangeSeq();
      return this.getCharacterTemplate(newId);
    });
  }

  /**
   * @param {string} templateId
   * @returns {{templateId: string, mimeType: string, imageBlob: Buffer, prompt: string, updatedAt: string} | null}
   * @throws {RangeError}
   */
  getCharacterTemplateAvatar(templateId) {
    StorePagination.validateNonEmptyString(templateId, LibraryStore.Settings.Fields.TemplateId);
    const row = this.#db.prepare(LibraryStore.Settings.Sql.SelectCharacterTemplateAvatar).get(
      templateId.trim(),
    );
    if (row === undefined) {
      return null;
    }
    const imageBlob = Buffer.isBuffer(row.image_blob) ? row.image_blob : Buffer.from(row.image_blob);
    return {
      templateId: row.template_id,
      mimeType: row.mime_type,
      imageBlob,
      prompt: row.prompt,
      updatedAt: row.updated_at,
    };
  }

  /**
   * @param {string} templateId
   * @param {{mimeType: string, imageBlob: Buffer | Uint8Array, prompt?: string}} payload
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  upsertCharacterTemplateAvatar(templateId, payload) {
    const settings = LibraryStore.Settings;
    StorePagination.validateNonEmptyString(templateId, settings.Fields.TemplateId);
    PlainObjectCheck.assert(payload, settings.Fields.AvatarPayload, settings.UpsertAvatarPayloadKeys);

    const { mimeType, imageBlob, prompt = settings.EmptyText } = payload;
    if (!AvatarImage.isAllowedMimeType(mimeType)) {
      const mimeError = new RangeError(settings.Messages.AvatarMimeError);
      mimeError.statusCode = AvatarImage.Settings.BadRequestStatus;
      throw mimeError;
    }
    const normalizedMime = mimeType.trim().toLowerCase();
    if (!(Buffer.isBuffer(imageBlob) || imageBlob instanceof Uint8Array)) {
      throw new TypeError(settings.Messages.AvatarBlobTypeError);
    }
    const blobBuffer = Buffer.isBuffer(imageBlob) ? imageBlob : Buffer.from(imageBlob);
    if (blobBuffer.length === settings.Zero) {
      const emptyError = new RangeError(settings.Messages.AvatarBlobEmptyError);
      emptyError.statusCode = AvatarImage.Settings.BadRequestStatus;
      throw emptyError;
    }
    if (blobBuffer.length > AvatarImage.Settings.MaxBytes) {
      const sizeError = new RangeError(settings.Messages.AvatarBlobSizeError);
      sizeError.statusCode = AvatarImage.Settings.PayloadTooLargeStatus;
      throw sizeError;
    }
    if (!AvatarImage.matchesMagicBytes(normalizedMime, blobBuffer)) {
      const magicError = new RangeError(settings.Messages.AvatarBlobMagicError);
      magicError.statusCode = AvatarImage.Settings.BadRequestStatus;
      throw magicError;
    }
    const normalizedPrompt = AvatarImage.normalizePrompt(prompt);
    const trimmedId = templateId.trim();

    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare(settings.Sql.SelectCharacterTemplateId).get(trimmedId);
      if (existingRow === undefined) {
        return null;
      }
      const now = this.#clock();
      this.#db.prepare(settings.Sql.UpsertCharacterTemplateAvatar).run(
        trimmedId,
        normalizedMime,
        blobBuffer,
        normalizedPrompt,
        now,
      );
      this.#bumpChangeSeq();
      return this.getCharacterTemplate(trimmedId);
    });
  }

  /**
   * @param {string} templateId
   * @returns {object | null}
   * @throws {RangeError}
   */
  deleteCharacterTemplateAvatar(templateId) {
    const settings = LibraryStore.Settings;
    StorePagination.validateNonEmptyString(templateId, settings.Fields.TemplateId);
    const trimmedId = templateId.trim();

    return this.#runTransaction(() => {
      const existingRow = this.#db.prepare(settings.Sql.SelectCharacterTemplateId).get(trimmedId);
      if (existingRow === undefined) {
        return null;
      }
      const result = this.#db.prepare(settings.Sql.DeleteCharacterTemplateAvatar).run(trimmedId);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
      }
      return this.getCharacterTemplate(trimmedId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {{label?: string, role?: string | null}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  saveCharacterTemplateFromCampaign(campaignId, characterId, options = {}) {
    const settings = LibraryStore.Settings;
    StorePagination.validateNonEmptyString(campaignId, settings.Fields.CampaignId);
    StorePagination.validateNonEmptyString(characterId, settings.Fields.CharacterId);
    PlainObjectCheck.assert(
      options,
      settings.Fields.SaveCharacterOptions,
      settings.SaveCharacterOptionsKeys,
    );
    const { label = undefined, role = null } = options;
    if (label !== undefined) {
      if (typeof label !== settings.StringType) {
        throw new TypeError(settings.Messages.LabelType);
      }
      if (!label.isWellFormed() || WorldTemplate.Settings.GlossaryForbiddenPattern.test(label)) {
        throw new RangeError(settings.Messages.LabelForbidden);
      }
    }
    if (role !== null) {
      CharacterTemplateRole.label(role);
    }

    const trimmedCampaignId = campaignId.trim();
    const trimmedCharacterId = characterId.trim();

    return this.#runTransaction(() => {
      const campaign = this.#getCampaign(trimmedCampaignId);
      if (campaign === null) {
        return null;
      }
      const character = this.#getCharacter(trimmedCampaignId, trimmedCharacterId);
      if (character === null) {
        return null;
      }

      const rawEntriesMap = this.#loadCurrentCardEntries(trimmedCampaignId, [trimmedCharacterId]);
      const copyableEntries = (rawEntriesMap.get(trimmedCharacterId) ?? []).filter(
        (entry) => CharacterTemplate.Settings.RoundKindSet.has(entry.kind),
      );
      if (copyableEntries.length > CharacterTemplate.Settings.MaxLorebookEntries) {
        throw new RangeError(
          `${settings.Messages.CharacterEntriesTooLargePrefix}${CharacterTemplate.Settings.MaxLorebookEntries}${settings.Messages.CharacterEntriesTooLargeSuffix}`,
        );
      }
      const lorebookEntries = copyableEntries.map((entry) => ({
        kind: entry.kind,
        about: entry.aboutName,
        text: entry.text,
      }));
      const outgoingRelationships = this.#loadOutgoingRelationships(trimmedCampaignId, trimmedCharacterId);
      const wsLimits = WorldStateStore.Settings;
      const seenTargets = new Set();
      const presetRelationships = [];
      for (const relationship of outgoingRelationships) {
        const toLabel = LibraryStore.#sanitizePresetSingleLine(relationship.toLabel, wsLimits.MaxLabelLength);
        const normalizedTarget = CharacterTemplate.normalizePresetTarget(toLabel);
        const bond = LibraryStore.#sanitizePresetSingleLine(relationship.bond, wsLimits.MaxBondLength);
        if (
          toLabel.length === settings.Zero ||
          normalizedTarget === null ||
          bond.length === settings.Zero ||
          seenTargets.has(normalizedTarget)
        ) {
          continue;
        }
        seenTargets.add(normalizedTarget);
        const temperature = LibraryStore.#sanitizePresetSingleLine(
          relationship.temperature,
          wsLimits.MaxTemperatureLength,
        );
        const facets = [];
        for (const facet of relationship.facets) {
          const text = LibraryStore.#sanitizePresetSingleLine(facet.text, wsLimits.MaxFacetTextLength);
          if (text.length === settings.Zero) {
            continue;
          }
          facets.push({
            kind: facet.kind,
            text,
            strength: facet.strength,
            visibility: facet.visibility,
            pinned: facet.pinned,
          });
        }
        const milestones = [];
        for (const milestone of relationship.milestones) {
          const summary = LibraryStore.#sanitizePresetSingleLine(
            milestone.summary,
            wsLimits.MaxMilestoneSummaryLength,
          );
          if (summary.length === settings.Zero) {
            continue;
          }
          milestones.push({
            summary,
            weight: milestone.weight,
            day: milestone.day,
            sceneNumber: milestone.sceneNumber,
            turnSeq: milestone.turnSeq,
            visibility: milestone.visibility,
            pinned: milestone.pinned,
          });
        }
        presetRelationships.push({
          toLabel,
          bond,
          temperature,
          visibility: relationship.visibility,
          pinned: relationship.pinned,
          facets,
          milestones,
        });
      }

      const resolvedRole = role ?? (character.isPlayer ? CharacterTemplateRole.Player : CharacterTemplateRole.Cast);
      let resolvedLabel;
      if (label !== undefined && label.trim().length > settings.Zero) {
        resolvedLabel = label;
      } else {
        const cleanTitle = campaign.title
          .replace(WorldTemplate.Settings.GlossaryForbiddenGlobalPattern, settings.Space)
          .trim();
        const combined = cleanTitle.length > settings.Zero
          ? `${character.name}${settings.DefaultLabelOpen}${cleanTitle}${settings.DefaultLabelClose}`
          : character.name;
        resolvedLabel = Array.from(combined)
          .slice(settings.Zero, CharacterTemplate.Settings.MaxLabelLength)
          .join(settings.EmptyText)
          .trim();
      }

      const validated = CharacterTemplate.validateInput(
        {
          role: resolvedRole,
          label: resolvedLabel,
          name: character.name,
          slug: character.slug,
          aliases: character.aliases,
          tier: resolvedRole === CharacterTemplateRole.Player ? CharacterTier.Main : character.tier,
          card: character.card.toObject(),
          knowledgeDomains: character.knowledgeDomains,
          lorebookEntries,
          presetRelationships,
          avatarToken: character.avatarToken,
          avatarInitials: character.avatarInitials,
        },
        { partial: false },
      );

      const newId = randomUUID();
      const now = this.#clock();
      this.#insertCharacterTemplateRow(validated, newId, now);

      const existingAvatar = this.#getCharacterAvatar(trimmedCampaignId, trimmedCharacterId);
      if (existingAvatar !== null) {
        this.#db.prepare(settings.Sql.UpsertCharacterTemplateAvatar).run(
          newId,
          existingAvatar.mimeType,
          existingAvatar.imageBlob,
          existingAvatar.prompt,
          now,
        );
      }

      this.#bumpChangeSeq();
      return this.getCharacterTemplate(newId);
    });
  }

  /**
   * @param {unknown} rawValue
   * @param {number} maxLength
   * @returns {string}
   */
  static #sanitizePresetSingleLine(rawValue, maxLength) {
    const settings = LibraryStore.Settings;
    if (typeof rawValue !== settings.StringType) {
      return settings.EmptyText;
    }
    const cleaned = rawValue
      .toWellFormed()
      .replace(settings.ForbiddenSingleLinePattern, settings.Space)
      .replace(settings.WhitespaceCollapsePattern, settings.Space)
      .trim();
    if (cleaned.length === settings.Zero) {
      return settings.EmptyText;
    }
    return Array.from(cleaned).slice(settings.Zero, maxLength).join(settings.EmptyText).trim();
  }

  /**
   * @param {Readonly<Record<string, unknown>>} validated
   * @param {string} id
   * @param {string} timestamp
   * @returns {void}
   */
  #insertWorldTemplateRow(validated, id, timestamp) {
    this.#db.prepare(LibraryStore.Settings.Sql.InsertWorldTemplate).run(
      id,
      validated.builtinKey,
      validated.name,
      validated.description,
      JSON.stringify(validated.tags),
      JSON.stringify(validated.variables),
      JSON.stringify(validated.entries),
      JSON.stringify(validated.defaults),
      timestamp,
      timestamp,
    );
  }

  /**
   * @param {Readonly<Record<string, unknown>>} validated
   * @param {string} id
   * @param {string} timestamp
   * @returns {void}
   */
  #insertCharacterTemplateRow(validated, id, timestamp) {
    this.#db.prepare(LibraryStore.Settings.Sql.InsertCharacterTemplate).run(
      id,
      validated.role,
      validated.label,
      validated.name,
      validated.slug,
      JSON.stringify(validated.aliases),
      validated.tier,
      JSON.stringify(validated.card.toObject()),
      JSON.stringify(validated.knowledgeDomains),
      JSON.stringify(validated.lorebookEntries),
      JSON.stringify(validated.presetRelationships ?? []),
      validated.avatarToken,
      validated.avatarInitials,
      timestamp,
      timestamp,
    );
  }

  /**
   * @param {Record<string, unknown>} row
   * @returns {object}
   * @throws {SyntaxError | TypeError}
   */
  #mapCharacterTemplate(row) {
    const settings = LibraryStore.Settings;
    return {
      id: row.id,
      role: row.role,
      label: row.label,
      name: row.name,
      slug: row.slug,
      aliases: JSON.parse(row.aliases_json),
      tier: row.tier,
      card: CharacterCard.fromObject(JSON.parse(row.card_json)),
      knowledgeDomains: typeof row.knowledge_domains_json === settings.StringType
        ? JSON.parse(row.knowledge_domains_json)
        : [],
      lorebookEntries: JSON.parse(row.lorebook_entries_json),
      presetRelationships: typeof row.preset_relationships_json === settings.StringType
        ? JSON.parse(row.preset_relationships_json)
        : [],
      avatarToken: row.avatar_token,
      avatarInitials: row.avatar_initials,
      hasAvatar: row.avatar_updated_at !== null && row.avatar_updated_at !== undefined,
      avatarUpdatedAt: row.avatar_updated_at ?? null,
      avatarPrompt: typeof row.avatar_prompt === settings.StringType
        ? row.avatar_prompt
        : settings.EmptyText,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
