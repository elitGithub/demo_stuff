import { FlashbackDraft } from '../../engine/FlashbackDraft.mjs';
import { BookPassService } from '../../scribe/BookPassService.mjs';
import { MuseService } from '../../scribe/MuseService.mjs';
import { ScribeAnalyzer } from '../../scribe/ScribeAnalyzer.mjs';
import { ScribeAnswer } from '../../scribe/ScribeAnswer.mjs';
import { ScribeCategory } from '../../scribe/ScribeCategory.mjs';
import { ScribeKnowledge } from '../../scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../../scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../../scribe/ScribeReplay.mjs';
import { WorldStateMigrationService } from '../../scribe/WorldStateMigrationService.mjs';
import { AbortError } from '../../store/AbortError.mjs';
import { CampaignModelSettings } from '../../store/CampaignModelSettings.mjs';
import { ConflictError } from '../../store/ConflictError.mjs';
import { SqliteStore } from '../../store/SqliteStore.mjs';
import { StorePagination } from '../../store/StorePagination.mjs';
import { CampaignType } from '../../store/enums/CampaignType.mjs';
import { CampaignGate } from '../CampaignGate.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { Security } from '../Security.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class MemoryRoutes {
  static #Section = Object.freeze({
    Subjects: 'subjects',
    Facts: 'facts',
    Relations: 'relations',
    Threads: 'threads',
    Rulings: 'rulings',
  });

  static #Action = Object.freeze({
    Preview: 'preview',
    Commit: 'commit',
  });

  static #InstructionField = 'instruction';

  static #OperationsField = 'operations';

  static #Settings = Object.freeze({
    ReadPath: '/api/campaigns/:campaignId/memory',
    UpdatePath: '/api/campaigns/:campaignId/memory/update',
    BookPassPath: '/api/campaigns/:campaignId/memory/book-pass',
    TellPath: '/api/campaigns/:campaignId/memory/tell',
    SuggestPath: '/api/campaigns/:campaignId/memory/muse',
    ConcealPath: '/api/campaigns/:campaignId/book/conceal',
    RepliesPath: '/api/campaigns/:campaignId/muse/replies',
    SectionParam: 'section',
    QueryParam: 'query',
    SectionSet: new Set(Object.values(MemoryRoutes.#Section)),
    OffsetRule: Object.freeze({
      name: RequestChecks.CursorParam,
      min: SqliteStore.Settings.Zero,
      max: Number.MAX_SAFE_INTEGER,
      defaultValue: SqliteStore.Settings.Zero,
    }),
    BookPassKeys: Object.freeze([RequestChecks.Field.SceneNumber]),
    TellPreviewKeys: Object.freeze([RequestChecks.Field.Action, MemoryRoutes.#InstructionField]),
    TellCommitKeys: Object.freeze([RequestChecks.Field.Action, MemoryRoutes.#OperationsField]),
    ConcealKeys: Object.freeze(['factId', 'knowerSubjectIds']),
    SuggestKeys: Object.freeze(['excludeThreadIds']),
    RepliesKeys: Object.freeze([RequestChecks.Field.FlashbackDraft]),
    Label: Object.freeze({
      BookPass: 'bookPass',
      TellPreview: 'tellPreview',
      TellCommit: 'tellCommit',
      Conceal: 'bookConceal',
      Suggest: 'muse',
      Replies: 'museReplies',
    }),
    MuseAvailabilityOptions: Object.freeze({
      slots: Object.freeze([CampaignModelSettings.Settings.SlotNames.Muse]),
      includeOverrides: false,
    }),
    ExtractorWarnScope: Object.freeze({
      MemoryUpdate: 'world_state.memory_update',
      BookPassExtract: 'world_state.book_pass_extract',
      BookPassAudit: 'world_state.book_pass_audit',
    }),
    TellRefusedPrefix: 'Tell operation refused',
    CombineFactsFragment: 'combine two facts',
    Messages: Object.freeze({
      InvalidSectionPrefix: 'Invalid memory section: ',
      BookPassUnavailable: 'Book pass service is not available.',
      TellAction: 'tell action must be "preview" or "commit".',
      TellInstruction: 'instruction must be a non-empty string.',
      InvalidFactId: 'factId must be a non-empty string.',
      InvalidKnowers: 'knowerSubjectIds must be a non-empty array of non-empty strings.',
      ExcludeThreadIdsEntries: 'excludeThreadIds must contain non-empty strings.',
    }),
  });

  #store;
  #campaignGate;
  #streamRunner;
  #modelChecks;
  #scribeService;
  #turnEngine;
  #secretRedactor;
  #serverLog;
  #bookPassService;
  #museService;
  #worldStateExtractorService;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, MemoryRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
    this.#streamRunner = services.streamRunner;
    this.#modelChecks = services.modelChecks;
    this.#scribeService = services.scribeService;
    this.#turnEngine = services.turnEngine;
    this.#secretRedactor = services.secretRedactor;
    this.#serverLog = services.serverLog;
    this.#bookPassService = services.bookPassService;
    this.#museService = services.museService;
    this.#worldStateExtractorService = services.worldStateExtractorService;
  }

  /**
   * @param {object | null | undefined} campaign
   * @returns {boolean}
   */
  static #isWorldStateMigrated(campaign) {
    return (
      campaign !== null &&
      campaign !== undefined &&
      typeof campaign.worldStateMigratedAt === SqliteStore.Settings.StringType &&
      campaign.worldStateMigratedAt.trim().length > SqliteStore.Settings.Zero
    );
  }

  /**
   * @param {object | null | undefined} extractorResult
   * @param {Array<string>} targetWarnings
   * @returns {void}
   */
  static #collectExtractorWarnings(extractorResult, targetWarnings) {
    if (
      extractorResult === null ||
      extractorResult === undefined ||
      typeof extractorResult !== SqliteStore.Settings.ObjectType ||
      !Array.isArray(extractorResult.warnings)
    ) {
      return;
    }
    for (const warningText of extractorResult.warnings) {
      if (
        typeof warningText === SqliteStore.Settings.StringType &&
        warningText.trim().length > SqliteStore.Settings.Zero
      ) {
        targetWarnings.push(warningText);
      }
    }
  }

  /**
   * @param {object | null} extractorResult
   * @param {Array<string>} targetWarnings
   * @returns {number}
   */
  static #readAppliedCount(extractorResult, targetWarnings) {
    let appliedCount = SqliteStore.Settings.Zero;
    if (extractorResult !== null && typeof extractorResult === SqliteStore.Settings.ObjectType) {
      if (
        Number.isInteger(extractorResult.appliedCount) &&
        extractorResult.appliedCount > SqliteStore.Settings.Zero
      ) {
        appliedCount = extractorResult.appliedCount;
      }
      MemoryRoutes.#collectExtractorWarnings(extractorResult, targetWarnings);
    }
    return appliedCount;
  }

  /**
   * @param {unknown} scribeError
   * @param {((message: string) => boolean) | null} [isOwnRefusal]
   * @returns {never}
   * @throws {Error}
   */
  static #throwScribeRefusal(scribeError, isOwnRefusal = null) {
    if (scribeError instanceof Error) {
      if (
        scribeError.message === ScribeLogCore.Settings.StaleState ||
        scribeError.message.includes(ScribeLogCore.Settings.StaleState)
      ) {
        throw HttpError.create(HttpStatus.Conflict, scribeError.message);
      }
      if (
        scribeError instanceof TypeError ||
        scribeError instanceof RangeError ||
        Object.values(ScribeLogCore.Reason).includes(scribeError.message) ||
        (isOwnRefusal !== null && isOwnRefusal(scribeError.message))
      ) {
        throw HttpError.create(HttpStatus.BadRequest, scribeError.message);
      }
    }
    throw scribeError;
  }

  /**
   * @param {unknown} extractError
   * @param {{signal: AbortSignal, warnings: string[], scope: string, logFields: Record<string, unknown>}} options
   * @returns {void}
   * @throws {Error}
   */
  #recordExtractorFailure(extractError, { signal, warnings, scope, logFields }) {
    if (AbortError.is(extractError) || signal.aborted) {
      throw extractError;
    }
    const message = this.#secretRedactor.redactError(extractError);
    warnings.push(message);
    this.#serverLog?.warn(scope, {
      ...logFields,
      error: message,
    });
  }

  /**
   * @param {object} campaign
   * @param {boolean} isMigrated
   * @param {number} sceneMaxSeq
   * @returns {boolean}
   */
  #needsWorldStateCatchUp(campaign, isMigrated, sceneMaxSeq) {
    return (
      this.#worldStateExtractorService !== null &&
      isMigrated &&
      sceneMaxSeq > SqliteStore.Settings.Zero &&
      Number(campaign.worldStateLastTurnSeq ?? SqliteStore.Settings.Zero) < sceneMaxSeq
    );
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   * @throws {Error}
   */
  #assertNoRunningBrainRound(campaignId) {
    if (
      typeof this.#store.getRunningBrainRound === SqliteStore.Settings.FunctionType &&
      this.#store.getRunningBrainRound(campaignId) !== null
    ) {
      throw HttpError.create(HttpStatus.Conflict, CampaignGate.BusyMessage);
    }
  }

  /**
   * @template ResultType
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @param {boolean} waitsForBookkeeping
   * @param {(signal: AbortSignal) => Promise<ResultType>} task
   * @returns {Promise<ResultType>}
   * @throws {Error}
   */
  async #runAbortableAfterBookkeeping(request, reply, waitsForBookkeeping, task) {
    const { campaignId } = request.params;
    return await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
      if (waitsForBookkeeping) {
        await this.#campaignGate.awaitCampaignBookkeeping(campaignId, { signal });
      }
      return await task(signal);
    });
  }

  /**
   * @template ResultType
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @param {{exclusive: boolean, waitsForBookkeeping: boolean}} options
   * @param {(signal: AbortSignal) => Promise<ResultType>} task
   * @returns {Promise<ResultType>}
   * @throws {Error}
   */
  async #runUnderCampaignLock(request, reply, { exclusive, waitsForBookkeeping }, task) {
    return await this.#campaignGate.withCampaignLock(request.params.campaignId, { exclusive }, async () => {
      return await this.#runAbortableAfterBookkeeping(request, reply, waitsForBookkeeping, task);
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {readonly string[]} allowedKeys
   * @param {string} label
   * @returns {Promise<{campaign: object, body: Record<string, unknown>}>}
   * @throws {Error}
   */
  async #readMuseRequest(request, allowedKeys, label) {
    const campaign = this.#campaignGate.requireCampaign(request.params.campaignId);
    const body = await RequestChecks.readCheckedBody(request.raw, allowedKeys, label, { allowEmpty: true });
    return { campaign, body };
  }

  /**
   * @template ResultType
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @param {{campaignType: string}} campaign
   * @param {(signal: AbortSignal) => Promise<ResultType>} task
   * @returns {Promise<ResultType>}
   * @throws {Error}
   */
  async #runMuse(request, reply, campaign, task) {
    this.#modelChecks.assertModelsAvailable(
      request.params.campaignId,
      MemoryRoutes.#Settings.MuseAvailabilityOptions,
    );
    return await this.#runUnderCampaignLock(
      request,
      reply,
      { exclusive: false, waitsForBookkeeping: campaign.campaignType !== CampaignType.Solo },
      task,
    );
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = MemoryRoutes.#Settings;
    table.add(settings.ReadPath, {
      [HttpMethod.Get]: { bucket: RouteBucket.Api, handler: this.readMemory.bind(this) },
    });
    table.add(settings.UpdatePath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.updateMemory.bind(this) },
    });
    table.add(settings.BookPassPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.runBookPass.bind(this) },
    });
    table.add(settings.TellPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.tell.bind(this) },
    });
    table.add(settings.SuggestPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.suggestDevelopment.bind(this) },
    });
    table.add(settings.ConcealPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Api, handler: this.concealFact.bind(this) },
    });
    table.add(settings.RepliesPath, {
      [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler: this.suggestReplies.bind(this) },
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async readMemory(request, reply) {
    const settings = MemoryRoutes.#Settings;
    const sectionNames = MemoryRoutes.#Section;
    const { campaignId } = request.params;
    const { searchParams } = request.worldsContext;
    const campaign = this.#campaignGate.requireEnsembleCampaign(campaignId);
    let section = sectionNames.Subjects;
    if (searchParams.has(settings.SectionParam)) {
      const requestedSection = searchParams.get(settings.SectionParam);
      if (!settings.SectionSet.has(requestedSection)) {
        throw HttpError.create(
          HttpStatus.BadRequest,
          `${settings.Messages.InvalidSectionPrefix}${String(requestedSection)}`,
        );
      }
      section = requestedSection;
    }
    const limit = RequestChecks.parseListLimit(searchParams);
    const afterOffset = RequestChecks.parseIntParam(
      searchParams.get(settings.OffsetRule.name),
      settings.OffsetRule,
    );
    const rawQuery = searchParams.get(settings.QueryParam) ?? SqliteStore.Settings.EmptyText;
    const normalizedQuery = rawQuery.trim().toLowerCase();

    const loaded = this.#scribeService.loadState(campaignId);
    const state = loaded.state;
    const subjectLabels = ScribeAnalyzer.labels(state);

    const allSubjects = state.subjects
      .filter((subject) => subject.mergedInto === null)
      .map((subject) => ({
        id: subject.id,
        label: subject.label,
        name: subject.name,
        kind: subject.kind,
        aka: subject.aka,
      }));

    const inForceFacts = state.facts.filter((fact) => fact.status === ScribeReplay.Status.InForce);

    /**
     * @param {object} fact
     * @returns {object}
     */
    const enrichFact = (fact) => {
      const audience = ScribeKnowledge.audience(state, fact);
      const knownBy = audience === ScribeKnowledge.Everyone ? ScribeKnowledge.Everyone : [...audience];
      const knownByLabels = audience === ScribeKnowledge.Everyone
        ? ScribeKnowledge.Everyone
        : audience.map((subjectId) => subjectLabels.get(subjectId) ?? subjectId);
      const targetLabel = fact.target !== null
        ? (subjectLabels.get(fact.target) ?? fact.target)
        : (fact.targetText ?? null);
      const scope = fact.scope ?? (fact.hidden ? ScribeAnswer.Scope.Hidden : ScribeAnswer.Scope.Public);
      const domains = Object.freeze([...(fact.domains ?? [])]);
      return {
        id: fact.id,
        subjectId: fact.subject,
        subjectLabel: subjectLabels.get(fact.subject) ?? fact.subject,
        category: fact.category,
        text: fact.text,
        targetId: fact.target,
        targetLabel,
        status: fact.status,
        hidden: Boolean(fact.hidden),
        scope,
        domains,
        pinned: Boolean(fact.pinned || fact.made),
        origin: fact.origin,
        position: fact.position,
        knownBy,
        knownByLabels,
      };
    };

    const allFacts = [];
    const allRelations = [];
    const allRulings = [];
    for (const fact of inForceFacts) {
      const enriched = enrichFact(fact);
      if (fact.category === ScribeCategory.Settings.RelationCategory) {
        allRelations.push(enriched);
      } else {
        allFacts.push(enriched);
      }
      if (
        fact.pinned === true ||
        fact.made === true ||
        fact.origin === ScribeLogCore.Origin.Operator ||
        fact.origin === ScribeLogCore.Origin.Notes ||
        Boolean(state.editOrigins?.[fact.id])
      ) {
        allRulings.push(enriched);
      }
    }

    const allThreads = state.threads.map((threadEntry) => ({
      id: threadEntry.id,
      text: threadEntry.text,
      subjectId: threadEntry.subject ?? null,
      subjectLabel: threadEntry.subject ? (subjectLabels.get(threadEntry.subject) ?? threadEntry.subject) : null,
      position: threadEntry.position,
      origin: threadEntry.origin,
      closed: threadEntry.closed,
    }));

    const sectionMap = {
      [sectionNames.Subjects]: allSubjects,
      [sectionNames.Facts]: allFacts,
      [sectionNames.Relations]: allRelations,
      [sectionNames.Threads]: allThreads,
      [sectionNames.Rulings]: allRulings,
    };

    const fullItems = sectionMap[section];
    const filteredItems = normalizedQuery.length === SqliteStore.Settings.Zero
      ? fullItems
      : fullItems.filter((item) => {
          if (section === sectionNames.Subjects) {
            return [item.label, item.name, item.kind, ...item.aka].some((field) => {
              return field.toLowerCase().includes(normalizedQuery);
            });
          }
          if (section === sectionNames.Threads) {
            return [
              item.text,
              item.subjectLabel ?? SqliteStore.Settings.EmptyText,
              item.closed?.how ?? SqliteStore.Settings.EmptyText,
            ].some((field) => {
              return field.toLowerCase().includes(normalizedQuery);
            });
          }
          const knownText = Array.isArray(item.knownByLabels)
            ? item.knownByLabels.join(ScribeAnalyzer.Settings.Space)
            : item.knownByLabels;
          const domainsText = Array.isArray(item.domains)
            ? item.domains.join(ScribeAnalyzer.Settings.Space)
            : ScribeAnalyzer.Settings.Nothing;
          const scopeText = item.scope ?? ScribeAnalyzer.Settings.Nothing;
          return [
            item.subjectLabel,
            item.category,
            item.text,
            item.targetLabel ?? ScribeAnalyzer.Settings.Nothing,
            knownText,
            domainsText,
            scopeText,
          ].some((field) => {
            return field.toLowerCase().includes(normalizedQuery);
          });
        });

    const pageItems = filteredItems.slice(afterOffset, afterOffset + limit);
    const nextCursor = afterOffset + pageItems.length < filteredItems.length
      ? String(afterOffset + pageItems.length)
      : null;

    let belongingCount = SqliteStore.Settings.Zero;
    let relationCount = SqliteStore.Settings.Zero;
    for (const factEntry of state.facts) {
      if (
        factEntry.status !== ScribeReplay.Status.InForce &&
        factEntry.status !== ScribeReplay.Status.Disputed
      ) {
        continue;
      }
      if (factEntry.category === WorldStateMigrationService.Settings.BelongingCategory) {
        belongingCount += SqliteStore.Settings.One;
      } else if (factEntry.category === ScribeCategory.Settings.RelationCategory) {
        relationCount += SqliteStore.Settings.One;
      }
    }
    const legacyWorldStateCounts = {
      belongingCount,
      relationCount,
      total: belongingCount + relationCount,
    };

    reply.code(HttpStatus.Ok).send({
      section,
      items: pageItems,
      total: filteredItems.length,
      nextCursor,
      dirty: loaded.dirty,
      lastTurnSeq: loaded.lastTurnSeq,
      turnsSinceScribe: this.#store.countTurnsSinceScribe(campaignId),
      worldStateMigratedAt: campaign.worldStateMigratedAt ?? null,
      relationshipsRestructuredAt: campaign.relationshipsRestructuredAt ?? null,
      legacyWorldStateCount: legacyWorldStateCounts.total,
      legacyWorldStateCounts,
      counts: {
        subjects: allSubjects.length,
        facts: allFacts.length,
        relations: allRelations.length,
        threads: allThreads.length,
        rulings: allRulings.length,
      },
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async updateMemory(request, reply) {
    const { campaignId } = request.params;
    this.#campaignGate.requireEnsembleCampaign(campaignId);
    await Security.readJsonBody(request.raw, { allowEmpty: true });
    this.#modelChecks.assertModelsAvailable(campaignId);

    const memoryResult = await this.#runUnderCampaignLock(
      request,
      reply,
      { exclusive: true, waitsForBookkeeping: true },
      async (signal) => {
        const scribeResult = await this.#scribeService.updateMemory({ campaignId, signal });
        let worldStateApplied = SqliteStore.Settings.Zero;
        const warnings = [];
        const refreshedCampaign = this.#store.getCampaign(campaignId);
        if (
          this.#worldStateExtractorService !== null &&
          MemoryRoutes.#isWorldStateMigrated(refreshedCampaign)
        ) {
          try {
            const extractResult = await this.#worldStateExtractorService.extractPendingTurns({
              campaignId,
              signal,
            });
            worldStateApplied = MemoryRoutes.#readAppliedCount(extractResult, warnings);
          } catch (extractError) {
            this.#recordExtractorFailure(extractError, {
              signal,
              warnings,
              scope: MemoryRoutes.#Settings.ExtractorWarnScope.MemoryUpdate,
              logFields: { campaignId },
            });
          }
        }
        return { scribeResult, worldStateApplied, warnings };
      },
    );

    reply.code(HttpStatus.Ok).send({
      updated: memoryResult.scribeResult.updated,
      lastTurnSeq: memoryResult.scribeResult.lastTurnSeq,
      scenesAdded: memoryResult.scribeResult.scenesAdded,
      operationsAdded: memoryResult.scribeResult.operationsAdded,
      dirty: false,
      worldStateApplied: memoryResult.worldStateApplied,
      warnings: memoryResult.warnings,
    });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async runBookPass(request, reply) {
    const settings = MemoryRoutes.#Settings;
    const { campaignId } = request.params;
    const campaign = this.#campaignGate.requireEnsembleCampaign(campaignId);
    const body = await RequestChecks.readCheckedBody(
      request.raw,
      settings.BookPassKeys,
      settings.Label.BookPass,
      { allowEmpty: true },
    );
    if (
      body.sceneNumber !== undefined &&
      (!Number.isSafeInteger(body.sceneNumber) || body.sceneNumber < SqliteStore.Settings.One)
    ) {
      throw HttpError.create(HttpStatus.BadRequest, BookPassService.Settings.Messages.InvalidSceneNumber);
    }
    RequestChecks.requireService(this.#bookPassService, settings.Messages.BookPassUnavailable);
    this.#campaignGate.requireIdleCampaign(campaignId);
    this.#assertNoRunningBrainRound(campaignId);

    const collectedTurns = [];
    let beforeSeq = null;
    while (true) {
      const turnPage = this.#store.listTurns(campaignId, {
        limit: StorePagination.Settings.MaxLimit,
        beforeSeq,
      });
      collectedTurns.push(...turnPage.items);
      if (turnPage.nextCursor === null) {
        break;
      }
      beforeSeq = turnPage.nextCursor;
    }
    const allTurns = collectedTurns.sort((leftTurn, rightTurn) => leftTurn.seq - rightTurn.seq);

    let targetSceneNumber;
    if (body.sceneNumber !== undefined) {
      targetSceneNumber = body.sceneNumber;
    } else {
      const currentSceneNumber =
        Number.isSafeInteger(campaign.sceneState?.sceneNumber) &&
        campaign.sceneState.sceneNumber >= SqliteStore.Settings.One
          ? campaign.sceneState.sceneNumber
          : SqliteStore.Settings.One;
      const priorSceneTurns = allTurns.filter((turn) => turn.sceneNumber < currentSceneNumber);
      if (priorSceneTurns.length > SqliteStore.Settings.Zero) {
        targetSceneNumber = priorSceneTurns.reduce(
          (maxScene, turn) => Math.max(maxScene, turn.sceneNumber),
          SqliteStore.Settings.Zero,
        );
      } else if (allTurns.some((turn) => turn.sceneNumber === currentSceneNumber)) {
        targetSceneNumber = currentSceneNumber;
      } else {
        reply.code(HttpStatus.Ok).send({
          ran: false,
          sceneNumber: null,
          operationsAdded: SqliteStore.Settings.Zero,
          threadsClosed: SqliteStore.Settings.Zero,
          threadsOpened: SqliteStore.Settings.Zero,
          factsEnded: SqliteStore.Settings.Zero,
          skippedReason: BookPassService.Settings.SkippedReason.NoSceneTurns,
          worldStateAuditApplied: SqliteStore.Settings.Zero,
          warnings: [],
        });
        return reply;
      }
    }

    const sceneMaxSeq = allTurns
      .filter((turn) => turn.sceneNumber === targetSceneNumber)
      .reduce((maxSeq, turn) => Math.max(maxSeq, turn.seq), SqliteStore.Settings.Zero);

    /**
     * @returns {boolean}
     * @throws {SyntaxError}
     */
    const hasUnreadUpToScene = () => {
      if (sceneMaxSeq === SqliteStore.Settings.Zero) {
        return false;
      }
      const bookRow = this.#store.getScribeBook(campaignId);
      if (bookRow === null) {
        return allTurns.some((turn) => turn.seq <= sceneMaxSeq);
      }
      const parsedLog = JSON.parse(bookRow.bookJson);
      const readMap =
        parsedLog !== null &&
        typeof parsedLog === SqliteStore.Settings.ObjectType &&
        parsedLog.read !== null &&
        typeof parsedLog.read === SqliteStore.Settings.ObjectType
          ? parsedLog.read
          : null;
      return allTurns.some((turn) => {
        return turn.seq <= sceneMaxSeq && (readMap === null || !Object.hasOwn(readMap, turn.id));
      });
    };

    const slotNames = CampaignModelSettings.Settings.SlotNames;
    const hasCustomBookPassModel =
      typeof this.#bookPassService.usesCustomModelProvider === SqliteStore.Settings.FunctionType &&
      this.#bookPassService.usesCustomModelProvider() === true;
    const resolvedBookPassModel =
      CampaignModelSettings.resolveForCampaign(this.#store, campaignId).models[slotNames.BookPass];
    if (!hasCustomBookPassModel && !RequestChecks.isNonBlankString(resolvedBookPassModel)) {
      throw HttpError.create(HttpStatus.BadRequest, BookPassService.Settings.Messages.ModelNotConfigured);
    }

    const isMigrated = MemoryRoutes.#isWorldStateMigrated(campaign);
    const needsWorldStateCatchUp = this.#needsWorldStateCatchUp(campaign, isMigrated, sceneMaxSeq);
    const requiredSlots = hasUnreadUpToScene() || needsWorldStateCatchUp
      ? [slotNames.BookPass, slotNames.Scribe]
      : [slotNames.BookPass];
    this.#modelChecks.assertModelsAvailable(campaignId, { slots: requiredSlots, includeOverrides: false });

    const summary = await this.#campaignGate.withCampaignLock(campaignId, { exclusive: true }, async () => {
      this.#assertNoRunningBrainRound(campaignId);
      return await this.#runAbortableAfterBookkeeping(request, reply, true, async (signal) => {
        if (hasUnreadUpToScene()) {
          await this.#scribeService.updateMemory({ campaignId, upToSeq: sceneMaxSeq, signal });
        }
        const refreshedCampaign = this.#store.getCampaign(campaignId);
        const currentlyMigrated = MemoryRoutes.#isWorldStateMigrated(refreshedCampaign);
        const currentlyNeedsWorldStateCatchUp = this.#needsWorldStateCatchUp(
          refreshedCampaign,
          currentlyMigrated,
          sceneMaxSeq,
        );
        let extractFailed = false;
        let worldStateAuditApplied = SqliteStore.Settings.Zero;
        const warnings = [];
        if (currentlyNeedsWorldStateCatchUp) {
          try {
            const extractResult = await this.#worldStateExtractorService.extractPendingTurns({
              campaignId,
              upToSeq: sceneMaxSeq,
              signal,
            });
            MemoryRoutes.#collectExtractorWarnings(extractResult, warnings);
          } catch (extractError) {
            extractFailed = true;
            this.#recordExtractorFailure(extractError, {
              signal,
              warnings,
              scope: settings.ExtractorWarnScope.BookPassExtract,
              logFields: { campaignId, sceneNumber: targetSceneNumber },
            });
          }
        }
        const bookPassSummary = await this.#bookPassService.runForScene({
          campaignId,
          sceneNumber: targetSceneNumber,
          force: true,
          signal,
        });
        if (
          this.#worldStateExtractorService !== null &&
          currentlyMigrated &&
          !extractFailed &&
          bookPassSummary?.ran === true
        ) {
          try {
            const auditResult = await this.#worldStateExtractorService.auditScene({
              campaignId,
              sceneNumber: targetSceneNumber,
              force: true,
              signal,
            });
            worldStateAuditApplied = MemoryRoutes.#readAppliedCount(auditResult, warnings);
          } catch (auditError) {
            this.#recordExtractorFailure(auditError, {
              signal,
              warnings,
              scope: settings.ExtractorWarnScope.BookPassAudit,
              logFields: { campaignId, sceneNumber: targetSceneNumber },
            });
          }
        }
        return {
          ...bookPassSummary,
          worldStateAuditApplied,
          warnings,
        };
      });
    });
    reply.code(HttpStatus.Ok).send(summary);
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async tell(request, reply) {
    const settings = MemoryRoutes.#Settings;
    const actions = MemoryRoutes.#Action;
    const { campaignId } = request.params;
    this.#campaignGate.requireEnsembleCampaign(campaignId);
    const body = await Security.readJsonBody(request.raw);
    if (body.action !== actions.Preview && body.action !== actions.Commit) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.TellAction);
    }
    if (body.action === actions.Preview) {
      RequestChecks.assertAllowedKeys(body, settings.TellPreviewKeys, settings.Label.TellPreview);
      if (!RequestChecks.isNonBlankString(body.instruction)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.TellInstruction);
      }
    } else {
      RequestChecks.assertAllowedKeys(body, settings.TellCommitKeys, settings.Label.TellCommit);
      if (!Array.isArray(body.operations)) {
        throw HttpError.create(HttpStatus.BadRequest, ScribeLogCore.Settings.BatchMessages.OperationsType);
      }
    }
    this.#modelChecks.assertModelsAvailable(campaignId);
    this.#campaignGate.requireIdleCampaign(campaignId);

    if (body.action === actions.Preview) {
      const preview = await this.#runUnderCampaignLock(
        request,
        reply,
        { exclusive: true, waitsForBookkeeping: true },
        async (signal) => {
          return await this.#scribeService.tellPreview({
            campaignId,
            instruction: body.instruction,
            signal,
          });
        },
      );
      reply.code(HttpStatus.Ok).send(preview);
      return reply;
    }

    /**
     * @param {string} message
     * @returns {boolean}
     */
    const isTellRefusal = (message) => (
      message.startsWith(settings.TellRefusedPrefix) ||
      message.includes(ScribeLogCore.Settings.InvalidOperation) ||
      message.includes(ScribeLogCore.Settings.UnknownOperation) ||
      message.includes(settings.CombineFactsFragment)
    );

    try {
      const committed = await this.#campaignGate.withExclusiveLockAfterBookkeeping(
        campaignId,
        () => this.#scribeService.tellCommit({
          campaignId,
          operations: body.operations,
        }),
      );
      reply.code(HttpStatus.Ok).send(committed);
    } catch (tellError) {
      MemoryRoutes.#throwScribeRefusal(tellError, isTellRefusal);
    }
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async concealFact(request, reply) {
    const settings = MemoryRoutes.#Settings;
    const { campaignId } = request.params;
    const body = await this.#campaignGate.readEnsembleCampaignBody(
      campaignId,
      request.raw,
      settings.ConcealKeys,
      settings.Label.Conceal,
    );
    if (!RequestChecks.isNonBlankString(body.factId)) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidFactId);
    }
    if (
      !Array.isArray(body.knowerSubjectIds) ||
      body.knowerSubjectIds.length === SqliteStore.Settings.Zero ||
      body.knowerSubjectIds.some((knowerId) => !RequestChecks.isNonBlankString(knowerId))
    ) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidKnowers);
    }
    this.#campaignGate.requireIdleCampaign(campaignId);
    if (
      typeof this.#turnEngine.getBookkeepingStatus === SqliteStore.Settings.FunctionType &&
      this.#turnEngine.getBookkeepingStatus(campaignId)?.pending === true
    ) {
      throw HttpError.create(HttpStatus.Conflict, CampaignGate.BusyMessage);
    }
    const trimmedFactId = body.factId.trim();
    const trimmedKnowers = body.knowerSubjectIds.map((knowerId) => knowerId.trim());
    try {
      const concealed = await this.#campaignGate.withExclusiveLockAfterBookkeeping(
        campaignId,
        () => this.#scribeService.concealFact({
          campaignId,
          factId: trimmedFactId,
          knowerSubjectIds: trimmedKnowers,
        }),
      );
      const subjectLabels = ScribeAnalyzer.labels(concealed.state);
      const knownByLabels = concealed.knowers.map((subjectId) => subjectLabels.get(subjectId) ?? subjectId);
      reply.code(HttpStatus.Ok).send({
        ok: true,
        factId: concealed.factId,
        knowers: concealed.knowers,
        book: {
          revision: concealed.log.revision,
          factId: concealed.factId,
          knowers: concealed.knowers,
          knownByLabels,
        },
      });
    } catch (concealError) {
      MemoryRoutes.#throwScribeRefusal(concealError);
    }
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async suggestDevelopment(request, reply) {
    const settings = MemoryRoutes.#Settings;
    const { campaignId } = request.params;
    const { campaign, body } = await this.#readMuseRequest(request, settings.SuggestKeys, settings.Label.Suggest);
    const excludeThreadIds = body.excludeThreadIds === undefined ? [] : body.excludeThreadIds;
    if (!Array.isArray(excludeThreadIds)) {
      throw HttpError.create(HttpStatus.BadRequest, MuseService.Settings.Messages.InvalidExcludeThreadIds);
    }
    for (const threadId of excludeThreadIds) {
      if (!RequestChecks.isNonBlankString(threadId)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ExcludeThreadIdsEntries);
      }
    }
    if (CampaignGate.hasActiveFlashback(campaign)) {
      throw new ConflictError(MuseService.Settings.Messages.FlashbackSuggestEventDisabled);
    }

    const suggestion = await this.#runMuse(request, reply, campaign, async (signal) => {
      return await this.#museService.suggestDevelopment({
        campaignId,
        excludeThreadIds,
        signal,
      });
    });
    reply.code(HttpStatus.Ok).send({ suggestion });
    return reply;
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async suggestReplies(request, reply) {
    const settings = MemoryRoutes.#Settings;
    const { campaignId } = request.params;
    const { campaign, body } = await this.#readMuseRequest(request, settings.RepliesKeys, settings.Label.Replies);
    const flashbackDraft = body.flashbackDraft === undefined ? null : body.flashbackDraft;
    if (
      flashbackDraft !== null ||
      (CampaignGate.hasActiveFlashback(campaign) && campaign.campaignType !== CampaignType.Solo)
    ) {
      const characters = this.#scribeService.listAllCharacters(campaignId);
      const player = CampaignGate.findPlayer(campaign, characters);
      if (flashbackDraft !== null) {
        const resolvedDraft = FlashbackDraft.resolve({
          rawDraft: flashbackDraft,
          campaign,
          characters,
        });
        if (
          campaign.campaignType !== CampaignType.Solo &&
          player !== null &&
          !resolvedDraft.castIds.includes(player.id)
        ) {
          throw new ConflictError(MuseService.Settings.Messages.FlashbackPlayerAbsentRepliesDisabled);
        }
      } else if (player !== null) {
        const activePresentIds = Array.isArray(campaign.sceneState.presentIds) ? campaign.sceneState.presentIds : [];
        const activeRemoteIds = Array.isArray(campaign.sceneState.remoteIds) ? campaign.sceneState.remoteIds : [];
        if (!activePresentIds.includes(player.id) && !activeRemoteIds.includes(player.id)) {
          throw new ConflictError(MuseService.Settings.Messages.FlashbackPlayerAbsentRepliesDisabled);
        }
      }
    }

    const result = await this.#runMuse(request, reply, campaign, async (signal) => {
      return await this.#museService.suggestPlayerReplies({
        campaignId,
        flashbackDraft,
        signal,
      });
    });
    reply.code(HttpStatus.Ok).send(result);
    return reply;
  }
}
