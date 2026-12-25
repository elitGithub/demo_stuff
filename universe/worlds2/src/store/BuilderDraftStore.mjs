import { randomUUID } from 'node:crypto';
import { BuilderDraft } from './BuilderDraft.mjs';
import { EncounterConfig } from './EncounterConfig.mjs';
import { PlainObjectCheck } from './PlainObjectCheck.mjs';
import { StorePagination } from './StorePagination.mjs';

export class BuilderDraftStore {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    EmptyText: '',
    StringType: 'string',
    FunctionType: 'function',
    ObjectType: 'object',
    UntitledCopyBase: 'Untitled draft',
    RequiredFunctionDependencies: Object.freeze(['runTransaction', 'bumpChangeSeq', 'clock']),
    RequiredObjectDependencies: Object.freeze(['db']),
    ListOptionsKeys: Object.freeze(['limit', 'after', 'q']),
    Fields: Object.freeze({
      Id: 'id',
      ListOptions: 'listBuilderDrafts options',
      DuplicateOptions: 'duplicateBuilderDraft options',
    }),
    Sql: Object.freeze({
      WherePrefix: 'WHERE ',
      AndPrefix: ' AND ',
      SearchClause: "lower(title) LIKE ? ESCAPE '\\'",
      CountPrefix: 'SELECT COUNT(*) AS total FROM campaign_builder_drafts ',
      CursorClause: '(updated_at < ? OR (updated_at = ? AND id < ?))',
      SelectPrefix: 'SELECT * FROM campaign_builder_drafts ',
      OrderLimitSuffix: ' ORDER BY updated_at DESC, id DESC LIMIT ?',
      SelectById: 'SELECT * FROM campaign_builder_drafts WHERE id = ?',
      InsertDraft: `INSERT INTO campaign_builder_drafts (
        id, title, campaign_type, active_section, draft_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      UpdateDraft: `UPDATE campaign_builder_drafts
        SET title = ?, campaign_type = ?, active_section = ?, draft_json = ?, updated_at = ?
        WHERE id = ?`,
      DeleteDraft: 'DELETE FROM campaign_builder_drafts WHERE id = ?',
    }),
    Messages: Object.freeze({
      DepsNotPlainObject: 'BuilderDraftStore dependencies must be a plain object.',
      MissingDependencyPrefix: 'BuilderDraftStore missing required dependency: ',
    }),
  });

  #db;
  #runTransaction;
  #bumpChangeSeq;
  #clock;

  /**
   * @param {{db: import('node:sqlite').DatabaseSync, runTransaction: (operation: () => unknown) => unknown, bumpChangeSeq: () => void, clock: () => string}} dependencies
   * @throws {TypeError}
   */
  constructor(dependencies) {
    const settings = BuilderDraftStore.Settings;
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
    this.#clock = dependencies.clock;
  }

  /**
   * @param {{limit?: number, after?: string | null, q?: string | null}} [options]
   * @returns {{items: Array<object>, total: number, nextCursor: string | null}}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  listBuilderDrafts(options = {}) {
    const settings = BuilderDraftStore.Settings;
    PlainObjectCheck.assert(options, settings.Fields.ListOptions, settings.ListOptionsKeys);
    const {
      limit = StorePagination.Settings.DefaultLimit,
      after = null,
      q = settings.EmptyText,
    } = options;
    const validLimit = StorePagination.validateLimit(limit);
    const normalizedQuery = StorePagination.normalizeSearchQuery(q);

    const whereClauses = [];
    const filterParams = [];
    if (normalizedQuery !== null) {
      whereClauses.push(settings.Sql.SearchClause);
      filterParams.push(StorePagination.buildLikePattern(normalizedQuery));
    }

    const baseWhereSql = whereClauses.length > settings.Zero
      ? `${settings.Sql.WherePrefix}${whereClauses.join(settings.Sql.AndPrefix)}`
      : settings.EmptyText;
    const totalRow = this.#db.prepare(
      `${settings.Sql.CountPrefix}${baseWhereSql}`,
    ).get(...filterParams);

    let rows;
    if (after !== null) {
      const cursor = StorePagination.decodeCursor(after);
      const cursorWhere = whereClauses.length > settings.Zero
        ? `${baseWhereSql}${settings.Sql.AndPrefix}${settings.Sql.CursorClause}`
        : `${settings.Sql.WherePrefix}${settings.Sql.CursorClause}`;
      rows = this.#db.prepare(
        `${settings.Sql.SelectPrefix}${cursorWhere}${settings.Sql.OrderLimitSuffix}`,
      ).all(...filterParams, cursor.updatedAt, cursor.updatedAt, cursor.id, validLimit + settings.One);
    } else {
      rows = this.#db.prepare(
        `${settings.Sql.SelectPrefix}${baseWhereSql}${settings.Sql.OrderLimitSuffix}`,
      ).all(...filterParams, validLimit + settings.One);
    }

    const hasMore = rows.length > validLimit;
    const pageRows = hasMore ? rows.slice(settings.Zero, validLimit) : rows;
    const items = pageRows.map((row) => {
      const parsedDraft = JSON.parse(row.draft_json);
      const castCount = Array.isArray(parsedDraft.cast) ? parsedDraft.cast.length : settings.Zero;
      const glossaryCount = EncounterConfig.isPlainObject(parsedDraft.world) &&
        Array.isArray(parsedDraft.world.glossary)
        ? parsedDraft.world.glossary.length
        : settings.Zero;
      const hookCount = EncounterConfig.isPlainObject(parsedDraft.scenario) &&
        Array.isArray(parsedDraft.scenario.hooks)
        ? parsedDraft.scenario.hooks.length
        : settings.Zero;

      return {
        id: row.id,
        title: row.title,
        campaignType: row.campaign_type,
        activeSection: row.active_section,
        castCount,
        glossaryCount,
        hookCount,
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
  getBuilderDraft(id) {
    const settings = BuilderDraftStore.Settings;
    StorePagination.validateNonEmptyString(id, settings.Fields.Id);
    const row = this.#db.prepare(settings.Sql.SelectById).get(id.trim());
    if (row === undefined) {
      return null;
    }
    return {
      id: row.id,
      title: row.title,
      campaignType: row.campaign_type,
      activeSection: row.active_section,
      draft: JSON.parse(row.draft_json),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * @param {Record<string, unknown>} [input]
   * @returns {object}
   * @throws {TypeError | RangeError}
   */
  createBuilderDraft(input = {}) {
    const validated = BuilderDraft.validateInput(input, { partial: false });
    return this.#runTransaction(() => {
      const draftId = randomUUID();
      const now = this.#clock();
      this.#insertDraftRow(validated, draftId, now);
      this.#bumpChangeSeq();
      return this.getBuilderDraft(draftId);
    });
  }

  /**
   * @param {string} id
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  updateBuilderDraft(id, patch) {
    const settings = BuilderDraftStore.Settings;
    StorePagination.validateNonEmptyString(id, settings.Fields.Id);
    const trimmedId = id.trim();
    const validatedPatch = BuilderDraft.validateInput(patch, { partial: true });

    return this.#runTransaction(() => {
      const existing = this.getBuilderDraft(trimmedId);
      if (existing === null) {
        return null;
      }

      const nextDraft = validatedPatch.draft !== undefined ? validatedPatch.draft : existing.draft;
      let nextTitle = existing.title;
      if (validatedPatch.title !== undefined) {
        nextTitle = validatedPatch.title;
      } else if (validatedPatch.draft !== undefined) {
        const derivedTitle = BuilderDraft.deriveTitleFromDraft(validatedPatch.draft);
        if (derivedTitle !== null) {
          nextTitle = derivedTitle;
        }
      }

      let nextCampaignType = existing.campaignType;
      if (validatedPatch.campaignType !== undefined) {
        nextCampaignType = validatedPatch.campaignType;
      } else if (
        validatedPatch.draft !== undefined &&
        typeof validatedPatch.draft.campaignType === settings.StringType
      ) {
        nextCampaignType = validatedPatch.draft.campaignType;
      }

      const nextActiveSection = validatedPatch.activeSection ?? existing.activeSection;
      const now = this.#clock();

      this.#db.prepare(settings.Sql.UpdateDraft).run(
        nextTitle,
        nextCampaignType,
        nextActiveSection,
        JSON.stringify(nextDraft),
        now,
        trimmedId,
      );
      this.#bumpChangeSeq();
      return this.getBuilderDraft(trimmedId);
    });
  }

  /**
   * @param {string} id
   * @param {{title?: string}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  duplicateBuilderDraft(id, options = {}) {
    const settings = BuilderDraftStore.Settings;
    StorePagination.validateNonEmptyString(id, settings.Fields.Id);
    PlainObjectCheck.assert(options, settings.Fields.DuplicateOptions, BuilderDraft.Settings.AllowedDuplicateKeys);
    const trimmedId = id.trim();

    return this.#runTransaction(() => {
      const existing = this.getBuilderDraft(trimmedId);
      if (existing === null) {
        return null;
      }
      const baseTitle = existing.title.length > settings.Zero ? existing.title : settings.UntitledCopyBase;
      const copyTitle = options.title !== undefined
        ? BuilderDraft.validateTitle(options.title)
        : StorePagination.clampCopyLabel(
            baseTitle,
            StorePagination.Settings.CopySuffix,
            BuilderDraft.Settings.MaxTitleLength,
          );
      const nextDraft = {
        ...existing.draft,
        campaignType: existing.campaignType,
        scenario: EncounterConfig.isPlainObject(existing.draft.scenario)
          ? { ...existing.draft.scenario, title: copyTitle }
          : { title: copyTitle },
      };
      const validated = BuilderDraft.validateInput(
        {
          title: copyTitle,
          campaignType: existing.campaignType,
          activeSection: existing.activeSection,
          draft: nextDraft,
        },
        { partial: false },
      );

      const newId = randomUUID();
      const now = this.#clock();
      this.#insertDraftRow(validated, newId, now);
      this.#bumpChangeSeq();
      return this.getBuilderDraft(newId);
    });
  }

  /**
   * @param {string} id
   * @returns {boolean}
   * @throws {RangeError}
   */
  deleteBuilderDraft(id) {
    const settings = BuilderDraftStore.Settings;
    StorePagination.validateNonEmptyString(id, settings.Fields.Id);
    const trimmedId = id.trim();

    return this.#runTransaction(() => {
      const result = this.#db.prepare(settings.Sql.DeleteDraft).run(trimmedId);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {Readonly<Record<string, unknown>>} validated
   * @param {string} id
   * @param {string} timestamp
   * @returns {void}
   */
  #insertDraftRow(validated, id, timestamp) {
    this.#db.prepare(BuilderDraftStore.Settings.Sql.InsertDraft).run(
      id,
      validated.title,
      validated.campaignType,
      validated.activeSection,
      JSON.stringify(validated.draft),
      timestamp,
      timestamp,
    );
  }
}
