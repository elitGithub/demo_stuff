import { randomUUID } from 'node:crypto';
import { HistoryWindow } from '../engine/HistoryWindow.mjs';
import { RequestBudget } from '../engine/RequestBudget.mjs';
import { SpeakerLabel } from '../engine/SpeakerLabel.mjs';
import { StorySlice } from '../engine/StorySlice.mjs';
import { WitnessFilter } from '../engine/WitnessFilter.mjs';
import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { ConflictError } from '../store/ConflictError.mjs';
import { CharacterTier } from '../store/enums/CharacterTier.mjs';
import { CoverageReason } from '../store/enums/CoverageReason.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { EntryKind } from '../store/enums/EntryKind.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { RoundState } from '../store/enums/RoundState.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { SqliteStore } from '../store/SqliteStore.mjs';
import { BrainRoundAnswer } from './BrainRoundAnswer.mjs';
import { BrainRoundEvent } from './BrainRoundEvent.mjs';
import { BrainRoundRequest } from './BrainRoundRequest.mjs';
import { BrainStretches } from './BrainStretches.mjs';
import { BrainSummaryRequest } from './BrainSummaryRequest.mjs';

export class BrainRoundService {
  static Settings = Object.freeze({
    NotFoundStatus: 404,
    NewestTurnLimit: 1,
    MaxOutputTokens: 2500,
    MaxReasoningHeadroom: 2000,
    EmptySeq: 0,
    EmptyText: '',
    MeasureText: '.',
    Space: ' ',
    StringType: 'string',
    BooleanType: 'boolean',
    FunctionType: 'function',
    TurnSeqOpen: '[#',
    TurnSeqClose: '] ',
    ThoughtPrefix: ' [private thought: ',
    ThoughtSuffix: ']',
    WhitespaceCollapsePattern: /\s+/g,
    MainRoundTurnsTextOptions: Object.freeze({ includeTurnSeq: true, includeOwnThoughts: true }),
    FlashbackTurnPrefix: '[Past flashback — do not overwrite present-day status/wants]\n',
    SkippedReason: Object.freeze({
      ModelUnconfigured: 'model_unconfigured',
      RoundRunning: 'round_running',
      NoSceneTurns: 'no_scene_turns',
      NoParticipants: 'no_participants',
      ProposalsWaiting: 'proposals_waiting',
      NothingToUpdate: 'nothing_to_update',
    }),
    Slot: Object.freeze({
      BrainRound: 'brainRound',
      Scribe: 'scribe',
      LogicFallback: CampaignModelSettings.Settings.SlotNames.LogicFallback,
    }),
    Count: Object.freeze({ None: 0, Unit: 1 }),
    Index: Object.freeze({ First: 0, Last: -1 }),
    RepairLines: Object.freeze([
      'Your previous response did not contain any usable XML tags.',
      'Re-output strictly using <add>, <replace>, <retire>, <rel_root>, <rel_facet>, <rel_facet_update>, <rel_facet_fade>, <rel_milestone>, or <none/> tags with double-quoted attributes matching the rules.',
      'If nothing changed, reply with <none/> only. Do not include prose explanations.',
    ]),
    DraftRepairLines: Object.freeze([
      'Your previous response did not contain any usable XML tags.',
      'Re-output strictly using <add>, <replace>, <retire>, <field>, <rel_root>, <rel_facet>, <rel_facet_update>, <rel_facet_fade>, <rel_milestone>, or <none/> tags with double-quoted attributes matching the rules.',
      'If nothing changed, reply with <none/> only. Do not include prose explanations.',
    ]),
    Messages: Object.freeze({
      BadStore: 'store must provide loadBrainCoverage().',
      BadClient: 'client must provide complete().',
      BadScribeService: 'scribeService must provide loadState() and listAllCharacters().',
      BadCatalog: 'modelCatalog must provide contextLength().',
      BadAvailability: 'modelAvailability must provide blockingMessage().',
      NotFound: 'Not found.',
      NobodyCovered: 'Nothing new for any main character since the last round.',
      BrainModelMissing: 'Brain round model is not configured.',
      ScribeModelMissing: 'Scribe model is not configured.',
      BadSceneNumber: 'sceneNumber must be a positive integer.',
      BadAutoApply: 'autoApply must be null or a boolean.',
      BadAutoApplyRun: 'autoApply must be a boolean.',
      BadCharacterIds: 'characterIds must be null or an array of non-empty strings.',
      BadUpToSeq: 'upToSeq must be null or a positive integer.',
      /**
       * @param {string} name
       * @returns {string}
       */
      notMain(name) {
        return `${name} is not a main character in play.`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      proposalsWaiting(name) {
        return `${name} has proposals waiting. Decide them first.`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      nothingNew(name) {
        return `Nothing new for ${name} since her last round.`;
      },
      /**
       * @param {number} seq
       * @returns {string}
       */
      tooLong(seq) {
        return `Turn ${seq} is too long for the Scribe model to summarise.`;
      },
      /**
       * @param {{name: string, firstSeq: number, lastSeq: number, neededTokens: number, availableTokens: number | null, model: string, contextLength: number | null}} options
       * @returns {string}
       */
      summaryNoLongerFits({ name, firstSeq, lastSeq, neededTokens, availableTokens, model, contextLength }) {
        return `${name}'s summary of turns ${firstSeq} to ${lastSeq} no longer fits the Scribe model: it needs about ${neededTokens} tokens, ${availableTokens} are available (${model}, context ${contextLength}).`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      olderTurnsFailed(name) {
        return `${name}'s older turns could not be summarised.`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      nothingUsable(name) {
        return `${name}'s round returned nothing usable.`;
      },
      /**
       * @param {{name: string, seq: number, turnTokens: number, leftTokens: number, model: string, contextLength: number | null}} options
       * @returns {string}
       */
      newestTurnTooBig({ name, seq, turnTokens, leftTokens, model, contextLength }) {
        return `${name}'s newest turn does not fit the Brain round model: turn ${seq} needs about ${turnTokens} tokens, ${leftTokens} are left beside her card and rules (${model}, context ${contextLength}).`;
      },
      /**
       * @param {{name: string, model: string, mandatoryTokens: number, limitTokens: number, contextLength: number | null}} options
       * @returns {string}
       */
      mandatoryTooBig({ name, model, mandatoryTokens, limitTokens, contextLength }) {
        return `Mandatory prompt exceeds context budget for ${name} on model ${model}: it needs about ${mandatoryTokens} tokens, ${limitTokens} are available (context ${contextLength}).`;
      },
    }),
  });

  /**
   * @returns {Error & {statusCode: number}}
   */
  static #notFoundError() {
    const settings = BrainRoundService.Settings;
    const error = new Error(settings.Messages.NotFound);
    error.statusCode = settings.NotFoundStatus;
    return error;
  }

  /**
   * @param {object | null | undefined} turn
   * @returns {boolean}
   */
  static #isFlashbackTurn(turn) {
    const settings = BrainRoundService.Settings;
    return (
      turn !== null &&
      turn !== undefined &&
      typeof turn.flashbackId === settings.StringType &&
      turn.flashbackId.trim().length > settings.Count.None
    );
  }

  #store;
  #client;
  #scribeService;
  #modelCatalog;
  #modelAvailability;

  /**
   * @param {{store: SqliteStore, client: {complete: Function}, scribeService: {loadState: Function, listAllCharacters: Function}, modelCatalog: {contextLength: (modelId: string) => number | null}, modelAvailability: {blockingMessage: (campaignId: string, options: {slots: ReadonlyArray<string>, includeOverrides: boolean}) => string | null}}} options
   * @throws {TypeError}
   */
  constructor({ store, client, scribeService, modelCatalog, modelAvailability }) {
    const messages = BrainRoundService.Settings.Messages;
    if (store === null || typeof store !== 'object' || typeof store.loadBrainCoverage !== 'function') {
      throw new TypeError(messages.BadStore);
    }
    if (client === null || typeof client !== 'object' || typeof client.complete !== 'function') {
      throw new TypeError(messages.BadClient);
    }
    if (
      scribeService === null
      || typeof scribeService !== 'object'
      || typeof scribeService.loadState !== 'function'
      || typeof scribeService.listAllCharacters !== 'function'
    ) {
      throw new TypeError(messages.BadScribeService);
    }
    if (modelCatalog === null || typeof modelCatalog !== 'object' || typeof modelCatalog.contextLength !== 'function') {
      throw new TypeError(messages.BadCatalog);
    }
    if (
      modelAvailability === null
      || typeof modelAvailability !== 'object'
      || typeof modelAvailability.blockingMessage !== 'function'
    ) {
      throw new TypeError(messages.BadAvailability);
    }
    this.#store = store;
    this.#client = client;
    this.#scribeService = scribeService;
    this.#modelCatalog = modelCatalog;
    this.#modelAvailability = modelAvailability;
  }

  /**
   * @param {{campaignId: string, characterIds?: readonly string[] | null, upToSeq?: number | null}} options
   * @returns {Readonly<{model: string, scribeModel: string, maxTurns: number, replyReserve: number, roundSampling: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>, summarySampling: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>, toSeq: number, characters: readonly Readonly<{characterId: string, name: string, fromSeq: number, firstRound: boolean, newTurns: number, draft: boolean}>[], needsScribe: boolean}>}
   * @throws {Error}
   */
  plan({ campaignId, characterIds = null, upToSeq = null }) {
    const settings = BrainRoundService.Settings;
    const messages = settings.Messages;
    if (upToSeq !== null && (!Number.isInteger(upToSeq) || upToSeq < settings.Count.Unit)) {
      throw new RangeError(messages.BadUpToSeq);
    }
    if (this.#store.getCampaign(campaignId) === null) {
      throw BrainRoundService.#notFoundError();
    }
    const newest = this.#store.listTurns(campaignId, { limit: settings.NewestTurnLimit }).items;
    const latestSeq = newest.length === settings.Count.None ? settings.EmptySeq : newest[settings.Index.First].seq;
    const effectiveToSeq = upToSeq === null ? latestSeq : Math.min(latestSeq, upToSeq);
    const rawCoverage = this.#store.loadBrainCoverage(campaignId);
    const coverage = upToSeq === null
      ? rawCoverage
      : rawCoverage.map((item) => {
          const scopedNewTurns = this.#store.countWitnessedTurns(campaignId, item.characterId, {
            afterSeq: item.readSeq,
            upToSeq: effectiveToSeq,
          });
          const scopedCovered = item.pendingProposals === settings.Count.None
            && (scopedNewTurns > settings.Count.None || item.staleSummaries > settings.Count.None);
          let scopedReason = null;
          if (item.pendingProposals > settings.Count.None) {
            scopedReason = CoverageReason.ProposalsWaiting;
          } else if (!scopedCovered) {
            scopedReason = CoverageReason.NothingNew;
          }
          return {
            ...item,
            newTurns: scopedNewTurns,
            covered: scopedCovered,
            reason: scopedReason,
          };
        });
    let chosen = coverage.filter((item) => item.covered);
    if (characterIds !== null) {
      const listed = characterIds.map((characterId) => this.#store.getCharacter(campaignId, characterId));
      if (listed.includes(null)) {
        throw BrainRoundService.#notFoundError();
      }
      for (const character of listed) {
        const item = coverage.find((candidate) => candidate.characterId === character.id);
        if (item === undefined) {
          throw new ConflictError(messages.notMain(character.name));
        }
        if (item.reason === CoverageReason.ProposalsWaiting) {
          throw new ConflictError(messages.proposalsWaiting(character.name));
        }
        if (!item.covered) {
          throw new ConflictError(messages.nothingNew(character.name));
        }
      }
      chosen = coverage.filter((item) => characterIds.includes(item.characterId));
    }
    if (chosen.length === settings.Count.None) {
      throw new ConflictError(messages.NobodyCovered);
    }
    const appSettings = this.#store.getSettings();
    const resolvedSettings = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, appSettings);
    const model = this.#requireModel(campaignId, resolvedSettings.models, settings.Slot.BrainRound, messages.BrainModelMissing);
    const maxTurns = appSettings.brainRoundTurns;
    const needsScribe = chosen.some((item) => !item.firstRound);
    const scribeModel = needsScribe
      ? this.#requireModel(campaignId, resolvedSettings.models, settings.Slot.Scribe, messages.ScribeModelMissing)
      : resolvedSettings.models[settings.Slot.Scribe].trim();
    if (this.#store.getRunningBrainRound(campaignId) !== null) {
      throw new ConflictError(SqliteStore.Settings.BrainMessages.RoundRunning);
    }
    const roundSampling = resolvedSettings.sampling[settings.Slot.BrainRound];
    const summarySampling = resolvedSettings.sampling[settings.Slot.Scribe];
    return Object.freeze({
      model,
      scribeModel,
      maxTurns,
      replyReserve: appSettings.replyReserve,
      roundSampling: Object.freeze({
        temperature: roundSampling.temperature,
        minP: roundSampling.minP,
        frequencyPenalty: roundSampling.frequencyPenalty,
        presencePenalty: roundSampling.presencePenalty,
        reasoning: roundSampling.reasoning,
      }),
      summarySampling: Object.freeze({
        temperature: summarySampling.temperature,
        minP: summarySampling.minP,
        frequencyPenalty: summarySampling.frequencyPenalty,
        presencePenalty: summarySampling.presencePenalty,
        reasoning: summarySampling.reasoning,
      }),
      toSeq: effectiveToSeq,
      characters: Object.freeze(chosen.map((item) => Object.freeze({
        characterId: item.characterId,
        name: item.name,
        fromSeq: item.readSeq,
        firstRound: item.firstRound,
        newTurns: item.newTurns,
        draft: item.draft,
      }))),
      needsScribe,
    });
  }

  /**
   * @param {string} campaignId
   * @returns {Readonly<{covered: number, pending: number, needsReview: number, running: boolean, modelConfigured: boolean, lastRound: object | null}>}
   * @throws {Error}
   */
  status(campaignId) {
    const settings = BrainRoundService.Settings;
    const campaign = this.#store.getCampaign(campaignId);
    if (campaign === null) {
      throw BrainRoundService.#notFoundError();
    }
    const resolvedModels = campaign.models !== undefined ? campaign.models : this.#store.getSettings().models;
    const { pending, needsReview } = this.#store.countBrainWaiting(campaignId);
    return Object.freeze({
      covered: this.#store.loadBrainCoverage(campaignId).filter((item) => item.covered).length,
      pending,
      needsReview,
      running: this.#store.getRunningBrainRound(campaignId) !== null,
      modelConfigured: resolvedModels[settings.Slot.BrainRound].trim().length > settings.Count.None,
      lastRound: this.#store.getLastBrainRound(campaignId),
    });
  }

  /**
   * @param {{campaignId: string, characterIds?: ReadonlyArray<string> | null, autoApply?: boolean, upToSeq?: number | null, signal?: AbortSignal | null, emit?: ((eventName: string, payload: object) => void | Promise<void>) | null}} options
   * @returns {Promise<Readonly<{roundId: string, state: string, pending: number, needsReview: number}>>}
   * @throws {Error}
   */
  async run({ campaignId, characterIds = null, autoApply = false, upToSeq = null, signal = null, emit = null }) {
    const settings = BrainRoundService.Settings;
    const messages = settings.Messages;
    if (typeof autoApply !== settings.BooleanType) {
      throw new TypeError(messages.BadAutoApplyRun);
    }
    const store = this.#store;
    const planned = this.plan({ campaignId, characterIds, upToSeq });
    const { round, rows } = store.createBrainRound(campaignId, {
      model: planned.model,
      toSeq: planned.toSeq,
      characters: planned.characters.map(({ characterId, fromSeq, draft }) => ({ characterId, fromSeq, draft })),
    });
    let endState = RoundState.Interrupted;
    try {
      const loaded = this.#scribeService.loadState(campaignId);
      const turns = loaded.turns.filter((turn) => turn.seq <= planned.toSeq);
      const allCharacters = this.#scribeService.listAllCharacters(campaignId);
      const campaign = store.getCampaign(campaignId);
      const resolvedRunSettings = CampaignModelSettings.resolveForCampaign(store, campaignId);
      const refusalConfig = this.#buildRefusalConfig(campaign, resolvedRunSettings);
      const player = allCharacters.find((candidate) => candidate.id === campaign.playerCharacterId);
      const playerName = player === undefined ? null : player.name;
      const turnsById = new Map(turns.map((turn) => [turn.id, turn]));
      const members = allCharacters.filter((candidate) => !candidate.archived);
      const memberById = new Map(members.map((member) => [member.id, member]));
      const cast = members.map(({ id, name, slug, aliases, archived }) => ({ id, name, slug, aliases, archived }));
      const encounterNpcs = typeof store.listAllEncounterNpcs === settings.FunctionType
        ? store.listAllEncounterNpcs(campaignId)
        : [];
      const entityContext = Object.freeze({
        characters: allCharacters,
        encounterNpcs,
        subjects: loaded.state.subjects,
      });
      const roundMaxTokens = Math.min(planned.replyReserve, settings.MaxOutputTokens);
      const roundBudget = this.#createBudget(planned.model, roundMaxTokens);
      const scribeBudget = planned.scribeModel.length === settings.Count.None
        ? null
        : this.#createBudget(planned.scribeModel, roundMaxTokens);
      await this.#emit(emit, BrainRoundEvent.RoundStarted, {
        roundId: round.id,
        characters: planned.characters.map(({ characterId, name, newTurns }) => ({ characterId, name, newTurns })),
      });
      characterLoop: for (const [rowIndex, plannedCharacter] of planned.characters.entries()) {
        const { characterId, name } = plannedCharacter;
        const row = rows[rowIndex];
        const character = allCharacters.find((candidate) => candidate.id === characterId);
        AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
        if (!store.startBrainRoundCharacter(row.id)) {
          await this.#emitSilentEnd({ emit, rowId: row.id, characterId, name });
          continue;
        }
        await this.#emit(emit, BrainRoundEvent.CharacterStarted, { characterId });
        let written = settings.Count.None;
        let unstoredSpendId = null;
        let unstoredRepairSpendId = null;
        try {
          const entries = store.loadCurrentCardEntries(campaignId, [characterId]).get(characterId);
          const relationships = store.worldState.listAllOutgoingRelationships(campaignId, characterId, {
            includeFaded: true,
          });
          const base = { campaign, character, entries, relationships, draft: row.draft };
          const contextLength = this.#modelCatalog.contextLength(planned.model);
          const mandatoryTokens = this.#tokensOf(
            this.#roundMessages({ base, storyState: settings.EmptyText, earlier: [], witnessed: settings.EmptyText }).messages,
            roundBudget,
          );
          if (roundBudget.limitTokens !== null && mandatoryTokens > roundBudget.limitTokens) {
            throw new Error(messages.mandatoryTooBig({
              name,
              model: planned.model,
              mandatoryTokens,
              limitTokens: roundBudget.limitTokens,
              contextLength,
            }));
          }
          const witnessedUsedTokens = this.#tokensOf(
            this.#roundMessages({ base, storyState: settings.EmptyText, earlier: [], witnessed: settings.MeasureText }).messages,
            roundBudget,
          );
          const windowTurns = this.#turnsBetween(turns, row.fromSeq + settings.Count.Unit, row.toSeq);
          const witnessedAll = this.#witnessedTurns(windowTurns, characterId, { includeOwnMindPacket: true });
          let chosen = [];
          if (witnessedAll.length > settings.Count.None) {
            const recentCandidates = witnessedAll.slice(-planned.maxTurns);
            for (const candidateTurn of recentCandidates.toReversed()) {
              const attempt = [candidateTurn, ...chosen];
              const attemptText = this.#turnsText(attempt, settings.MainRoundTurnsTextOptions);
              if (!roundBudget.fits(witnessedUsedTokens, attemptText)) {
                break;
              }
              chosen = attempt;
            }
            if (chosen.length === settings.Count.None) {
              const newestTurn = witnessedAll.at(settings.Index.Last);
              throw new Error(messages.newestTurnTooBig({
                name,
                seq: newestTurn.seq,
                turnTokens: roundBudget.estimate(this.#turnsText([newestTurn], settings.MainRoundTurnsTextOptions)),
                leftTokens: Math.max(settings.Count.None, roundBudget.limitTokens - witnessedUsedTokens),
                model: planned.model,
                contextLength,
              }));
            }
          }
          if (chosen.length > settings.Count.None) {
            const overlapping = store.loadBrainSummaries(characterId).filter((stored) => stored.fromSeq > row.fromSeq
              && chosen.some((turn) => stored.fromSeq <= turn.seq && turn.seq <= stored.toSeq));
            if (overlapping.length > settings.Count.None) {
              const overlapEnd = Math.max(...overlapping.map((stored) => stored.toSeq));
              chosen = chosen.filter((turn) => turn.seq > overlapEnd);
            }
          }
          const older = witnessedAll.slice(settings.Index.First, witnessedAll.length - chosen.length);

          for (const summary of store.loadBrainSummaries(characterId).filter((stored) => stored.stale)) {
            const rangeTurns = this.#witnessedTurns(
              this.#turnsBetween(turns, summary.fromSeq, summary.toSeq).filter(
                (turn) => !BrainRoundService.#isFlashbackTurn(turn),
              ),
              characterId,
            );
            if (rangeTurns.length === settings.Count.None) {
              store.deleteBrainSummary(summary.id);
              await this.#emit(emit, BrainRoundEvent.SummaryDone, { characterId, written });
              continue;
            }
            const rewriteMessages = this.#summaryMessages(name, rangeTurns);
            if (!this.#fits(rewriteMessages, scribeBudget)) {
              throw new Error(messages.summaryNoLongerFits({
                name,
                firstSeq: summary.fromSeq,
                lastSeq: summary.toSeq,
                neededTokens: this.#tokensOf(rewriteMessages, scribeBudget),
                availableTokens: scribeBudget.limitTokens,
                model: planned.scribeModel,
                contextLength: this.#modelCatalog.contextLength(planned.scribeModel),
              }));
            }
            const rewritten = await this.#summarise({
              planned,
              refusalConfig,
              campaignId,
              roundId: round.id,
              name,
              turns: rangeTurns,
              signal,
            });
            unstoredSpendId = rewritten.spendId;
            if (rewritten.lines.length === settings.Count.None) {
              throw new Error(messages.olderTurnsFailed(name));
            }
            if (!store.rewriteBrainSummary(row.id, summary.id, {
              turnCount: rangeTurns.length,
              text: rewritten.lines.join(BrainSummaryRequest.Settings.LineSeparator),
              spendId: rewritten.spendId,
            })) {
              await this.#emitSilentEnd({ emit, rowId: row.id, characterId, name });
              continue characterLoop;
            }
            unstoredSpendId = null;
            written += settings.Count.Unit;
            await this.#emit(emit, BrainRoundEvent.SummaryDone, { characterId, written });
          }

          if (!plannedCharacter.firstRound) {
            const olderForSummaries = older.filter((turn) => !BrainRoundService.#isFlashbackTurn(turn));
            const olderBySeq = new Map(olderForSummaries.map((turn) => [turn.seq, turn]));
            const stretches = BrainStretches.cut({
              olderSeqs: olderForSummaries.map((turn) => turn.seq),
              storedSummaries: store.loadBrainSummaries(characterId),
              maxTurns: planned.maxTurns,
            });
            for (const stretch of stretches) {
              const stretchTurns = stretch.seqs.map((seq) => olderBySeq.get(seq));
              let cursor = settings.Index.First;
              while (cursor < stretchTurns.length) {
                const batch = [];
                while (
                  cursor < stretchTurns.length
                  && this.#fits(this.#summaryMessages(name, [...batch, stretchTurns[cursor]]), scribeBudget)
                ) {
                  batch.push(stretchTurns[cursor]);
                  cursor += settings.Count.Unit;
                }
                if (batch.length === settings.Count.None) {
                  throw new Error(messages.tooLong(stretchTurns[cursor].seq));
                }
                const batchSummary = await this.#summarise({
                  planned,
                  refusalConfig,
                  campaignId,
                  roundId: round.id,
                  name,
                  turns: batch,
                  signal,
                });
                unstoredSpendId = batchSummary.spendId;
                if (batchSummary.lines.length === settings.Count.None) {
                  throw new Error(messages.olderTurnsFailed(name));
                }
                if (!store.saveBrainSummary(row.id, {
                  fromSeq: batch[settings.Index.First].seq,
                  toSeq: batch.at(settings.Index.Last).seq,
                  turnCount: batch.length,
                  text: batchSummary.lines.join(BrainSummaryRequest.Settings.LineSeparator),
                  spendId: batchSummary.spendId,
                })) {
                  await this.#emitSilentEnd({ emit, rowId: row.id, characterId, name });
                  continue characterLoop;
                }
                unstoredSpendId = null;
                written += settings.Count.Unit;
                await this.#emit(emit, BrainRoundEvent.SummaryDone, { characterId, written });
              }
            }
          }

          const undeliveredIds = new Set(store.listUndeliveredBrainSummaryIds(characterId));
          const summaries = store.loadBrainSummaries(characterId);
          const turnCountByFromSeq = new Map(summaries.map((summary) => [summary.fromSeq, summary.turnCount]));
          const firstChosenSeq = chosen.length === settings.Count.None
            ? row.toSeq + settings.Count.Unit
            : chosen[settings.Index.First].seq;
          const candidates = summaries
            .filter((summary) => (summary.fromSeq > row.fromSeq && summary.toSeq < firstChosenSeq)
              || (undeliveredIds.has(summary.id) && summary.toSeq <= row.fromSeq))
            .map((summary) => ({
              fromSeq: summary.fromSeq,
              toSeq: summary.toSeq,
              text: summary.text,
              revised: summary.toSeq <= row.fromSeq,
            }))
            .sort((left, right) => right.fromSeq - left.fromSeq);
          /**
           * @param {ReturnType<typeof RequestBudget.create>} targetBudget
           * @param {boolean} nonExplicitRetry
           * @param {string} targetModel
           * @returns {{earlier: Array<object>, sent: Array<object>, readFromSeq: number | null, readToSeq: number | null, request: ReturnType<typeof BrainRoundRequest.buildMessages>}}
           * @throws {Error}
           */
          const packRoundForBudget = (targetBudget, nonExplicitRetry, targetModel) => {
            const targetContextLength = this.#modelCatalog.contextLength(targetModel);
            const attemptMandatoryTokens = this.#tokensOf(
              this.#roundMessages({
                base,
                storyState: settings.EmptyText,
                earlier: [],
                witnessed: settings.EmptyText,
                nonExplicitRetry,
              }).messages,
              targetBudget,
            );
            if (targetBudget.limitTokens !== null && attemptMandatoryTokens > targetBudget.limitTokens) {
              throw new Error(messages.mandatoryTooBig({
                name,
                model: targetModel,
                mandatoryTokens: attemptMandatoryTokens,
                limitTokens: targetBudget.limitTokens,
                contextLength: targetContextLength,
              }));
            }
            let packedEarlier = [];
            for (const candidate of candidates) {
              const attempt = [candidate, ...packedEarlier];
              const attemptMessages = this.#roundMessages({
                base,
                storyState: settings.EmptyText,
                earlier: attempt,
                witnessed: settings.EmptyText,
                nonExplicitRetry,
              }).messages;
              if (!this.#fits(attemptMessages, targetBudget)) {
                break;
              }
              packedEarlier = attempt;
            }
            let packedSent = [];
            for (const turn of chosen.toReversed()) {
              const attempt = [turn, ...packedSent];
              const attemptMessages = this.#roundMessages({
                base,
                storyState: settings.EmptyText,
                earlier: packedEarlier,
                witnessed: this.#turnsText(attempt, settings.MainRoundTurnsTextOptions),
                nonExplicitRetry,
              }).messages;
              if (!this.#fits(attemptMessages, targetBudget)) {
                break;
              }
              packedSent = attempt;
            }
            if (chosen.length > settings.Count.None && packedSent.length === settings.Count.None) {
              const newestTurn = chosen.at(settings.Index.Last);
              const attemptWitnessedUsedTokens = this.#tokensOf(
                this.#roundMessages({
                  base,
                  storyState: settings.EmptyText,
                  earlier: packedEarlier,
                  witnessed: settings.MeasureText,
                  nonExplicitRetry,
                }).messages,
                targetBudget,
              );
              throw new Error(messages.newestTurnTooBig({
                name,
                seq: newestTurn.seq,
                turnTokens: targetBudget.estimate(this.#turnsText([newestTurn], settings.MainRoundTurnsTextOptions)),
                leftTokens: Math.max(settings.Count.None, targetBudget.limitTokens - attemptWitnessedUsedTokens),
                model: targetModel,
                contextLength: targetContextLength,
              }));
            }
            const packedWitnessedText = this.#turnsText(packedSent, settings.MainRoundTurnsTextOptions);
            const packedReadFromSeq = packedSent.length === settings.Count.None
              ? null
              : packedSent[settings.Index.First].seq;
            const packedReadToSeq = packedSent.length === settings.Count.None
              ? null
              : packedSent.at(settings.Index.Last).seq;

            const involvedIds = new Set(packedSent.flatMap((item) => turnsById.get(item.turnId).beats.flatMap(
              (beat) => [beat.characterId, ...beat.witnessIds],
            )));
            const aboutIds = new Set();
            const unlinkedNames = [];
            for (const entry of entries.filter((candidate) => (
              candidate.kind === EntryKind.Knowledge && candidate.aboutName !== null
            ))) {
              const linked = entry.aboutCharacterId === null ? CardEntryRules.findLinked(cast, entry.aboutName) : null;
              const aboutId = linked === null ? entry.aboutCharacterId : linked.id;
              if (aboutId === null || !memberById.has(aboutId)) {
                unlinkedNames.push(entry.aboutName);
              } else {
                aboutIds.add(aboutId);
              }
            }
            for (const relationship of relationships) {
              if (relationship.toKind === EntityRefKind.Character && memberById.has(relationship.toRef)) {
                aboutIds.add(relationship.toRef);
              } else {
                unlinkedNames.push(relationship.toLabel);
              }
            }
            const presentSubjectIds = members
              .filter((member) => member.id !== characterId && (involvedIds.has(member.id) || aboutIds.has(member.id)))
              .map((member) => this.#subjectIdOf(member))
              .filter((subjectId) => subjectId !== null);
            const packedSlice = StorySlice.build({
              state: loaded.state,
              viewer: { subjectId: this.#subjectIdOf(character), omniscient: false, characterId },
              scene: null,
              presentSubjectIds,
              remoteSubjectIds: [],
              namedText: [packedWitnessedText, ...packedEarlier.map((item) => item.text), ...unlinkedNames]
                .join(HistoryWindow.Settings.LineSeparator),
              playerName,
              budget: targetBudget,
              usedTokens: this.#tokensOf(
                this.#roundMessages({
                  base,
                  storyState: settings.MeasureText,
                  earlier: packedEarlier,
                  witnessed: packedWitnessedText,
                  nonExplicitRetry,
                }).messages,
                targetBudget,
              ),
              turnsById,
            });
            const packedRequest = this.#roundMessages({
              base,
              storyState: packedSlice.text,
              earlier: packedEarlier,
              witnessed: packedWitnessedText,
              nonExplicitRetry,
            });
            return {
              earlier: packedEarlier,
              sent: packedSent,
              readFromSeq: packedReadFromSeq,
              readToSeq: packedReadToSeq,
              request: packedRequest,
            };
          };

          const routedRound = await RefusalRouter.run({
            policy: refusalConfig.refusalPolicy,
            primaryModel: planned.model,
            primarySampling: planned.roundSampling,
            fallbackModel: refusalConfig.logicFallbackModel,
            fallbackSampling: refusalConfig.logicFallbackSampling,
            expectXmlTags: true,
            stage: SpendStage.Mind,
            signal,
            executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
              const attemptBudget = attemptModel === planned.model
                ? roundBudget
                : this.#createBudget(attemptModel, roundMaxTokens);
              const packed = packRoundForBudget(attemptBudget, nonExplicit, attemptModel);
              const attemptCompletion = await this.#client.complete({
                model: attemptModel,
                messages: [...packed.request.messages],
                temperature: attemptSampling.temperature,
                minP: attemptSampling.minP,
                frequencyPenalty: attemptSampling.frequencyPenalty,
                presencePenalty: attemptSampling.presencePenalty,
                reasoning: attemptSampling.reasoning,
                maxTokens: roundMaxTokens,
                maxReasoningHeadroom: settings.MaxReasoningHeadroom,
                stage: SpendStage.Mind,
                campaignId,
                logContext: Object.freeze({
                  runId: round.id,
                  action: action ?? ReplyLogAction.BrainRound,
                  characterName: name,
                }),
                signal,
              });
              return {
                ...attemptCompletion,
                packed,
                budget: attemptBudget,
              };
            },
          });
          const result = routedRound.result;
          const finalModel = routedRound.finalModel;
          const finalSampling = routedRound.finalSampling;
          const finalBudget = result.budget;
          const { earlier, sent, readFromSeq, readToSeq, request } = result.packed;
          unstoredSpendId = result.spendId;
          let effectiveTruncated = result.truncated === true;
          const allWitnessedUpToRow = this.#witnessedTurns(
            turns.filter((turn) => turn.seq <= row.toSeq),
            characterId,
          );
          const turnMetaBySeq = new Map(
            allWitnessedUpToRow.map((turn) => {
              const sourceTurn = turnsById.get(turn.turnId);
              return [
                turn.seq,
                Object.freeze({
                  day: sourceTurn?.sceneStateAfter?.day ?? null,
                  sceneNumber: sourceTurn?.sceneStateAfter?.sceneNumber ?? sourceTurn?.sceneNumber ?? turn.sceneNumber ?? null,
                  turnSeq: turn.seq,
                }),
              ];
            }),
          );
          const latestSentTurn = sent.at(settings.Index.Last);
          const latestWitnessedTurn = allWitnessedUpToRow.at(settings.Index.Last);
          const defaultTurnMeta = latestSentTurn !== undefined
            ? (turnMetaBySeq.get(latestSentTurn.seq) ?? Object.freeze({ day: null, sceneNumber: null, turnSeq: null }))
            : (latestWitnessedTurn !== undefined
              ? (turnMetaBySeq.get(latestWitnessedTurn.seq) ?? Object.freeze({ day: null, sceneNumber: null, turnSeq: null }))
              : Object.freeze({ day: null, sceneNumber: null, turnSeq: null }));
          let answer = BrainRoundAnswer.read({
            text: result.text,
            aliases: request.aliases,
            entries,
            draft: row.draft,
            cast,
            characterId,
            relationshipTrees: relationships,
            entityContext,
            scribeState: loaded.state,
            turnMetaBySeq,
            defaultTurnMeta,
          });
          if (
            answer.proposals.length === settings.Count.None
            && !answer.none
            && result.truncated !== true
            && result.text.trim().length > settings.Count.None
          ) {
            const repairResult = await FormatRepair.run({
              client: this.#client,
              model: finalModel,
              systemPrompt: request.messages[settings.Index.First].content,
              originalUserPrompt: request.messages[settings.Count.Unit].content,
              invalidOutput: result.text,
              repairInstructions: row.draft ? settings.DraftRepairLines : settings.RepairLines,
              budget: finalBudget,
              sampling: finalSampling,
              maxTokens: roundMaxTokens,
              maxReasoningHeadroom: settings.MaxReasoningHeadroom,
              stage: SpendStage.Mind,
              campaignId,
              logContext: Object.freeze({
                runId: round.id,
                action: ReplyLogAction.BrainRoundRepair,
                characterName: name,
              }),
              signal,
            });
            if (!repairResult.skippedBudget && repairResult.completion !== null) {
              unstoredRepairSpendId = repairResult.completion.spendId ?? null;
              effectiveTruncated = repairResult.completion.truncated === true;
              answer = BrainRoundAnswer.read({
                text: repairResult.completion.text,
                aliases: request.aliases,
                entries,
                draft: row.draft,
                cast,
                characterId,
                relationshipTrees: relationships,
                entityContext,
                scribeState: loaded.state,
                turnMetaBySeq,
                defaultTurnMeta,
              });
            }
          }
          if (answer.proposals.length === settings.Count.None && !answer.none) {
            throw new Error(messages.nothingUsable(name));
          }
          const readTurns = sent.length;
          const summarisedTurns = earlier
            .filter((item) => !item.revised)
            .reduce((total, item) => total + turnCountByFromSeq.get(item.fromSeq), settings.Count.None);
          const sentSeqs = new Set(sent.map((turn) => turn.seq));
          const skippedTurns = witnessedAll.filter((turn) => !sentSeqs.has(turn.seq)
            && !earlier.some((item) => !item.revised && item.fromSeq <= turn.seq && turn.seq <= item.toSeq)).length;
          if (!store.finishBrainRoundCharacter(row.id, {
            proposals: answer.proposals,
            readFromSeq,
            readToSeq,
            readTurns,
            summarisedTurns,
            skippedTurns,
            droppedTags: answer.droppedTags,
            truncated: effectiveTruncated,
            spendId: result.spendId,
            repairSpendId: unstoredRepairSpendId,
            autoApply,
          })) {
            await this.#emitSilentEnd({ emit, rowId: row.id, characterId, name });
          } else {
            unstoredSpendId = null;
            unstoredRepairSpendId = null;
            await this.#emit(emit, BrainRoundEvent.CharacterDone, {
              characterId,
              proposals: answer.proposals.length,
              readTurns,
              summarisedTurns,
              skippedTurns,
              droppedTags: answer.droppedTags,
              truncated: effectiveTruncated,
            });
          }
        } catch (error) {
          if (signal?.aborted) {
            throw error;
          }
          if (store.failBrainRoundCharacter(row.id, error.message, unstoredSpendId, unstoredRepairSpendId)) {
            await this.#emit(emit, BrainRoundEvent.CharacterFailed, { characterId, message: error.message });
          } else {
            await this.#emitSilentEnd({ emit, rowId: row.id, characterId, name });
          }
        }
      }
      endState = RoundState.Done;
    } catch (error) {
      if (!signal?.aborted) {
        throw error;
      }
    } finally {
      store.endBrainRound(round.id, endState);
    }
    const { pending, needsReview } = store.countBrainWaiting(campaignId);
    if (endState === RoundState.Done) {
      await this.#emit(emit, BrainRoundEvent.Done, { roundId: round.id, state: endState, pending, needsReview });
    }
    return Object.freeze({ roundId: round.id, state: endState, pending, needsReview });
  }

  /**
   * @param {{campaignId: string, sceneNumber: number, characterIds?: ReadonlyArray<string> | null, autoApply?: boolean | null, signal?: AbortSignal | null, emit?: ((eventName: string, payload: object) => void | Promise<void>) | null}} options
   * @returns {Promise<Readonly<{ran: boolean, sceneNumber: number, summariesWritten: number, mainUpdated: number, autoApplied: boolean, skippedReason: string | null, errors: readonly string[]}>>}
   * @throws {TypeError | RangeError | Error}
   */
  async runForScene({ campaignId, sceneNumber, characterIds = null, autoApply = null, signal = null, emit = null }) {
    const settings = BrainRoundService.Settings;
    const messages = settings.Messages;
    if (!Number.isInteger(sceneNumber) || sceneNumber < settings.Count.Unit) {
      throw new RangeError(messages.BadSceneNumber);
    }
    if (autoApply !== null && typeof autoApply !== settings.BooleanType) {
      throw new TypeError(messages.BadAutoApply);
    }
    if (characterIds !== null) {
      if (
        !Array.isArray(characterIds) ||
        characterIds.some((characterId) => typeof characterId !== settings.StringType || characterId.trim().length === settings.Count.None)
      ) {
        throw new TypeError(messages.BadCharacterIds);
      }
    }
    const campaign = this.#store.getCampaign(campaignId);
    if (campaign === null) {
      throw BrainRoundService.#notFoundError();
    }
    const appSettings = this.#store.getSettings();
    const effectiveAutoApply = autoApply !== null
      ? autoApply
      : (campaign.brainAutoApply ?? appSettings.brainRoundAutoApply);
    if (this.#store.getRunningBrainRound(campaignId) !== null) {
      return Object.freeze({
        ran: false,
        sceneNumber,
        summariesWritten: settings.Count.None,
        mainUpdated: settings.Count.None,
        autoApplied: effectiveAutoApply,
        skippedReason: settings.SkippedReason.RoundRunning,
        errors: Object.freeze([]),
      });
    }
    const resolvedSettings = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, appSettings);
    const rawBrainModel = resolvedSettings.models[settings.Slot.BrainRound].trim();
    const brainModelReady = rawBrainModel.length > settings.Count.None
      && this.#modelAvailability.blockingMessage(campaignId, {
        slots: [settings.Slot.BrainRound],
        includeOverrides: false,
      }) === null;
    const rawScribeModel = resolvedSettings.models[settings.Slot.Scribe].trim();
    const scribeModelReady = rawScribeModel.length > settings.Count.None
      && this.#modelAvailability.blockingMessage(campaignId, {
        slots: [settings.Slot.Scribe],
        includeOverrides: false,
      }) === null;
    if (!brainModelReady && !scribeModelReady) {
      return Object.freeze({
        ran: false,
        sceneNumber,
        summariesWritten: settings.Count.None,
        mainUpdated: settings.Count.None,
        autoApplied: effectiveAutoApply,
        skippedReason: settings.SkippedReason.ModelUnconfigured,
        errors: Object.freeze([]),
      });
    }

    const loaded = this.#scribeService.loadState(campaignId);
    const sceneTurns = loaded.turns.filter(
      (turn) => turn.sceneNumber === sceneNumber && !BrainRoundService.#isFlashbackTurn(turn),
    );
    if (sceneTurns.length === settings.Count.None) {
      return Object.freeze({
        ran: false,
        sceneNumber,
        summariesWritten: settings.Count.None,
        mainUpdated: settings.Count.None,
        autoApplied: effectiveAutoApply,
        skippedReason: settings.SkippedReason.NoSceneTurns,
        errors: Object.freeze([]),
      });
    }
    const maxSceneSeq = sceneTurns.reduce(
      (highestSeq, turn) => Math.max(highestSeq, turn.seq),
      settings.EmptySeq,
    );
    const allCharacters = this.#scribeService.listAllCharacters(campaignId);
    const filterSet = characterIds === null ? null : new Set(characterIds);
    const participants = [];
    for (const character of allCharacters) {
      if (
        character.archived ||
        character.isPlayer ||
        (character.tier !== CharacterTier.Main && character.tier !== CharacterTier.Recurring) ||
        (filterSet !== null && !filterSet.has(character.id))
      ) {
        continue;
      }
      const witnessed = this.#witnessedTurns(sceneTurns, character.id);
      if (witnessed.length > settings.Count.None) {
        participants.push({ character, witnessed });
      }
    }
    if (participants.length === settings.Count.None) {
      return Object.freeze({
        ran: false,
        sceneNumber,
        summariesWritten: settings.Count.None,
        mainUpdated: settings.Count.None,
        autoApplied: effectiveAutoApply,
        skippedReason: settings.SkippedReason.NoParticipants,
        errors: Object.freeze([]),
      });
    }

    let summariesWritten = settings.Count.None;
    let mainUpdated = settings.Count.None;
    let skippedReason = null;
    const errors = [];

    const mainParticipants = participants.filter((entry) => entry.character.tier === CharacterTier.Main);
    if (mainParticipants.length > settings.Count.None) {
      if (!brainModelReady) {
        skippedReason = settings.SkippedReason.ModelUnconfigured;
      } else {
        const coverage = this.#store.loadBrainCoverage(campaignId);
        const runnableMainIds = [];
        let hadProposalsWaiting = false;
        let blockedByMissingScribe = false;
        for (const entry of mainParticipants) {
          const item = coverage.find((candidate) => candidate.characterId === entry.character.id);
          if (item === undefined) {
            continue;
          }
          if (item.pendingProposals > settings.Count.None) {
            hadProposalsWaiting = true;
            continue;
          }
          const scopedNewTurns = this.#store.countWitnessedTurns(campaignId, item.characterId, {
            afterSeq: item.readSeq,
            upToSeq: maxSceneSeq,
          });
          if (scopedNewTurns === settings.Count.None && item.staleSummaries === settings.Count.None) {
            continue;
          }
          if (!item.firstRound && !scribeModelReady) {
            blockedByMissingScribe = true;
            continue;
          }
          runnableMainIds.push(item.characterId);
        }
        if (runnableMainIds.length > settings.Count.None) {
          AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
          await this.run({
            campaignId,
            characterIds: runnableMainIds,
            autoApply: effectiveAutoApply,
            upToSeq: maxSceneSeq,
            signal,
            emit: async (eventName, payload) => {
              if (eventName === BrainRoundEvent.CharacterDone) {
                mainUpdated += settings.Count.Unit;
              } else if (
                eventName === BrainRoundEvent.CharacterFailed &&
                typeof payload.message === settings.StringType &&
                payload.message.trim().length > settings.Count.None
              ) {
                errors.push(payload.message);
              }
              await this.#emit(emit, eventName, payload);
            },
          });
          AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
        } else if (hadProposalsWaiting) {
          skippedReason = settings.SkippedReason.ProposalsWaiting;
        } else if (blockedByMissingScribe) {
          skippedReason = settings.SkippedReason.ModelUnconfigured;
        }
      }
    }

    if (scribeModelReady) {
      const refusalConfig = this.#buildRefusalConfig(campaign, resolvedSettings);
      const rawSummarySampling = resolvedSettings.sampling[settings.Slot.Scribe];
      const sceneSummaryMaxTokens = Math.min(appSettings.replyReserve, settings.MaxOutputTokens);
      const scenePlanned = Object.freeze({
        scribeModel: rawScribeModel,
        replyReserve: sceneSummaryMaxTokens,
        summarySampling: Object.freeze({
          temperature: rawSummarySampling.temperature,
          minP: rawSummarySampling.minP,
          frequencyPenalty: rawSummarySampling.frequencyPenalty,
          presencePenalty: rawSummarySampling.presencePenalty,
          reasoning: rawSummarySampling.reasoning,
        }),
      });
      const scribeBudget = this.#createBudget(rawScribeModel, sceneSummaryMaxTokens);
      const sceneRunId = randomUUID();
      for (const { character, witnessed } of participants) {
        AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
        const freshSummaries = this.#store.loadBrainSummaries(character.id).filter((stored) => !stored.stale);
        const alreadyFresh = witnessed.every((turn) => (
          freshSummaries.some((stored) => stored.fromSeq <= turn.seq && turn.seq <= stored.toSeq)
        ));
        if (alreadyFresh) {
          continue;
        }
        try {
          let cursor = settings.Index.First;
          while (cursor < witnessed.length) {
            const batch = [];
            while (
              cursor < witnessed.length
              && this.#fits(this.#summaryMessages(character.name, [...batch, witnessed[cursor]]), scribeBudget)
            ) {
              batch.push(witnessed[cursor]);
              cursor += settings.Count.Unit;
            }
            if (batch.length === settings.Count.None) {
              throw new Error(messages.tooLong(witnessed[cursor].seq));
            }
            const batchSummary = await this.#summarise({
              planned: scenePlanned,
              refusalConfig,
              campaignId,
              roundId: sceneRunId,
              name: character.name,
              turns: batch,
              signal,
            });
            if (batchSummary.lines.length === settings.Count.None) {
              throw new Error(messages.olderTurnsFailed(character.name));
            }
            const saved = this.#store.saveBrainSummary(null, {
              campaignId,
              characterId: character.id,
              fromSeq: batch[settings.Index.First].seq,
              toSeq: batch.at(settings.Index.Last).seq,
              turnCount: batch.length,
              sceneNumber,
              text: batchSummary.lines.join(BrainSummaryRequest.Settings.LineSeparator),
              spendId: batchSummary.spendId,
            });
            if (saved) {
              summariesWritten += settings.Count.Unit;
            }
          }
        } catch (summaryError) {
          if (signal?.aborted || AbortError.is(summaryError)) {
            throw summaryError;
          }
          errors.push(summaryError instanceof Error ? summaryError.message : String(summaryError));
        }
      }
    }

    const ran = summariesWritten > settings.Count.None || mainUpdated > settings.Count.None;
    if (ran) {
      skippedReason = null;
    } else if (skippedReason === null && errors.length === settings.Count.None) {
      skippedReason = settings.SkippedReason.NothingToUpdate;
    }
    return Object.freeze({
      ran,
      sceneNumber,
      summariesWritten,
      mainUpdated,
      autoApplied: effectiveAutoApply,
      skippedReason,
      errors: Object.freeze(errors),
    });
  }

  /**
   * @param {{refusalPolicy?: string}} campaign
   * @param {{models: Record<string, string>, sampling: Record<string, {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>}} resolvedRunSettings
   * @returns {Readonly<{refusalPolicy: string, logicFallbackModel: string | null, logicFallbackSampling: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>}>}
   */
  #buildRefusalConfig(campaign, resolvedRunSettings) {
    const settings = BrainRoundService.Settings;
    const rawLogicFallback = resolvedRunSettings.models[settings.Slot.LogicFallback];
    const logicFallbackModel =
      typeof rawLogicFallback === settings.StringType && rawLogicFallback.trim().length > settings.Count.None
        ? rawLogicFallback.trim()
        : null;
    const rawFallbackSampling = resolvedRunSettings.sampling[settings.Slot.LogicFallback]
      ?? CampaignModelSettings.Settings.DefaultSampling[settings.Slot.LogicFallback];
    const logicFallbackSampling = Object.freeze({
      temperature: rawFallbackSampling.temperature,
      minP: rawFallbackSampling.minP,
      frequencyPenalty: rawFallbackSampling.frequencyPenalty,
      presencePenalty: rawFallbackSampling.presencePenalty,
      reasoning: rawFallbackSampling.reasoning,
    });
    const refusalPolicy = RefusalPolicy.isValid(campaign.refusalPolicy)
      ? campaign.refusalPolicy
      : RefusalPolicy.Default;
    return Object.freeze({
      refusalPolicy,
      logicFallbackModel,
      logicFallbackSampling,
    });
  }

  /**
   * @param {string} model
   * @param {number} replyReserve
   * @returns {ReturnType<typeof RequestBudget.create>}
   * @throws {TypeError | RangeError | Error}
   */
  #createBudget(model, replyReserve) {
    return RequestBudget.create({
      contextLength: this.#modelCatalog.contextLength(model),
      replyReserve,
      charsPerToken: RequestBudget.charsPerToken({ store: this.#store, model }),
    });
  }

  /**
   * @param {ReadonlyArray<{content: string}>} messages
   * @param {{estimate: (text: string) => number}} budget
   * @returns {number}
   * @throws {TypeError}
   */
  #tokensOf(messages, budget) {
    return messages.reduce(
      (total, message) => total + budget.estimate(message.content),
      BrainRoundService.Settings.Count.None,
    );
  }

  /**
   * @param {ReadonlyArray<{content: string}>} messages
   * @param {{limitTokens: number | null, estimate: (text: string) => number}} budget
   * @returns {boolean}
   * @throws {TypeError}
   */
  #fits(messages, budget) {
    return budget.limitTokens === null || this.#tokensOf(messages, budget) <= budget.limitTokens;
  }

  /**
   * @param {ReadonlyArray<{seq: number}>} turns
   * @param {number} firstSeq
   * @param {number} lastSeq
   * @returns {Array<{seq: number}>}
   */
  #turnsBetween(turns, firstSeq, lastSeq) {
    return turns.filter((turn) => firstSeq <= turn.seq && turn.seq <= lastSeq);
  }

  /**
   * @param {ReadonlyArray<object>} turns
   * @param {string} characterId
   * @param {{includeOwnMindPacket?: boolean}} [options]
   * @returns {ReadonlyArray<{turnId: string, seq: number, beats: ReadonlyArray<{speakerName: string, text: string}>}>}
   * @throws {TypeError | RangeError}
   */
  #witnessedTurns(turns, characterId, { includeOwnMindPacket = false } = {}) {
    if (turns.length === BrainRoundService.Settings.Count.None) {
      return [];
    }
    return WitnessFilter.selectWitnessedBeats({ turns, characterId, maxTurns: turns.length, includeOwnMindPacket });
  }

  /**
   * @param {ReadonlyArray<{seq: number, role: string, beats: ReadonlyArray<{speakerType: string, speakerName: string, text: string, mindPacket?: {thoughts?: string} | null}>}>} witnessedTurns
   * @param {{includeTurnSeq?: boolean, includeOwnThoughts?: boolean}} [options]
   * @returns {string}
   * @throws {TypeError}
   */
  #turnsText(witnessedTurns, { includeTurnSeq = false, includeOwnThoughts = false } = {}) {
    const historySettings = HistoryWindow.Settings;
    const settings = BrainRoundService.Settings;
    return witnessedTurns
      .map((turn) => {
        const body = turn.beats
          .map((beat) => {
            let line = SpeakerLabel.line(beat, turn.role, false);
            if (
              includeOwnThoughts &&
              beat.mindPacket !== null &&
              beat.mindPacket !== undefined &&
              typeof beat.mindPacket.thoughts === settings.StringType
            ) {
              const singleLineThoughts = beat.mindPacket.thoughts
                .replace(settings.WhitespaceCollapsePattern, settings.Space)
                .trim();
              if (singleLineThoughts.length > settings.Count.None) {
                line = `${line}${settings.ThoughtPrefix}${singleLineThoughts}${settings.ThoughtSuffix}`;
              }
            }
            if (includeTurnSeq) {
              line = `${settings.TurnSeqOpen}${turn.seq}${settings.TurnSeqClose}${line}`;
            }
            return line;
          })
          .join(historySettings.LineSeparator);
        if (BrainRoundService.#isFlashbackTurn(turn)) {
          return `${settings.FlashbackTurnPrefix}${body}`;
        }
        return body;
      })
      .join(historySettings.LineSeparator);
  }

  /**
   * @param {string} name
   * @param {ReadonlyArray<{beats: ReadonlyArray<{speakerName: string, text: string}>}>} witnessedTurns
   * @param {boolean} [nonExplicitRetry]
   * @returns {ReturnType<typeof BrainSummaryRequest.buildMessages>}
   * @throws {TypeError}
   */
  #summaryMessages(name, witnessedTurns, nonExplicitRetry = false) {
    return BrainSummaryRequest.buildMessages({ name, turnsText: this.#turnsText(witnessedTurns), nonExplicitRetry });
  }

  /**
   * @param {{planned: {scribeModel: string, replyReserve: number, summarySampling: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>}, refusalConfig: Readonly<{refusalPolicy: string, logicFallbackModel: string | null, logicFallbackSampling: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>}>, campaignId: string, roundId: string, name: string, turns: readonly object[], signal: AbortSignal | null}} options
   * @returns {Promise<{lines: readonly string[], spendId: string | null}>}
   * @throws {Error}
   */
  async #summarise({ planned, refusalConfig, campaignId, roundId, name, turns, signal }) {
    const settings = BrainRoundService.Settings;
    const summaryMaxTokens = Math.min(planned.replyReserve, settings.MaxOutputTokens);
    const routed = await RefusalRouter.run({
      policy: refusalConfig.refusalPolicy,
      primaryModel: planned.scribeModel,
      primarySampling: planned.summarySampling,
      fallbackModel: refusalConfig.logicFallbackModel,
      fallbackSampling: refusalConfig.logicFallbackSampling,
      expectXmlTags: true,
      stage: SpendStage.Scribe,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const summaryMessages = this.#summaryMessages(name, turns, nonExplicit);
        if (attemptModel !== planned.scribeModel) {
          const fallbackBudget = this.#createBudget(attemptModel, summaryMaxTokens);
          if (!this.#fits(summaryMessages, fallbackBudget)) {
            throw new Error(settings.Messages.olderTurnsFailed(name));
          }
        }
        return await this.#client.complete({
          model: attemptModel,
          messages: [...summaryMessages],
          temperature: attemptSampling.temperature,
          minP: attemptSampling.minP,
          frequencyPenalty: attemptSampling.frequencyPenalty,
          presencePenalty: attemptSampling.presencePenalty,
          reasoning: attemptSampling.reasoning,
          maxTokens: summaryMaxTokens,
          maxReasoningHeadroom: settings.MaxReasoningHeadroom,
          stage: SpendStage.Scribe,
          campaignId,
          logContext: Object.freeze({
            runId: roundId,
            action: action ?? ReplyLogAction.BrainSummary,
            characterName: name,
          }),
          signal,
        });
      },
    });
    return { lines: BrainSummaryRequest.read(routed.result.text), spendId: routed.result.spendId };
  }

  /**
   * @param {{base: {campaign: object, character: object, entries: ReadonlyArray<object>, relationships: ReadonlyArray<object>, draft: boolean}, storyState: string, earlier: ReadonlyArray<{fromSeq: number, toSeq: number, text: string, revised: boolean}>, witnessed: string, nonExplicitRetry?: boolean}} options
   * @returns {ReturnType<typeof BrainRoundRequest.buildMessages>}
   * @throws {TypeError | RangeError}
   */
  #roundMessages({ base, storyState, earlier, witnessed, nonExplicitRetry = false }) {
    return BrainRoundRequest.buildMessages({
      campaign: base.campaign,
      character: base.character,
      card: base.character.card,
      entries: base.entries,
      relationships: base.relationships,
      draft: base.draft,
      storyState,
      earlier,
      witnessed,
      nonExplicitRetry,
    });
  }

  /**
   * @param {{scribeSubjectId?: string | null}} character
   * @returns {string | null}
   */
  #subjectIdOf(character) {
    const trimmed = typeof character.scribeSubjectId === 'string' ? character.scribeSubjectId.trim() : null;
    return trimmed === null || trimmed.length === BrainRoundService.Settings.Count.None ? null : trimmed;
  }

  /**
   * @param {((eventName: string, payload: object) => void | Promise<void>) | null} emit
   * @param {string} eventName
   * @param {object} payload
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async #emit(emit, eventName, payload) {
    if (emit !== null) {
      await emit(eventName, payload);
    }
  }

  /**
   * @param {{emit: ((eventName: string, payload: object) => void | Promise<void>) | null, rowId: string, characterId: string, name: string}} options
   * @returns {Promise<void>}
   * @throws {RangeError | Error}
   */
  async #emitSilentEnd({ emit, rowId, characterId, name }) {
    const stored = this.#store.getBrainRoundCharacter(rowId);
    await this.#emit(emit, BrainRoundEvent.CharacterFailed, {
      characterId,
      message: stored === null ? SqliteStore.Settings.BrainMessages.noLongerMain(name) : stored.message,
    });
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, string>} models
   * @param {string} slotName
   * @param {string} missingMessage
   * @returns {string}
   * @throws {ConflictError}
   */
  #requireModel(campaignId, models, slotName, missingMessage) {
    const model = models[slotName].trim();
    if (model.length === BrainRoundService.Settings.Count.None) {
      throw new ConflictError(missingMessage);
    }
    const blocking = this.#modelAvailability.blockingMessage(campaignId, { slots: [slotName], includeOverrides: false });
    if (blocking !== null) {
      throw new ConflictError(blocking);
    }
    return model;
  }
}
