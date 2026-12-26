import { CampaignModelSettings } from '../../store/CampaignModelSettings.mjs';
import { SqliteStore } from '../../store/SqliteStore.mjs';
import { HttpError } from '../HttpError.mjs';
import { HttpServices } from '../HttpServices.mjs';
import { ModelChecks } from '../ModelChecks.mjs';
import { RequestChecks } from '../RequestChecks.mjs';
import { HttpMethod } from '../enums/HttpMethod.mjs';
import { HttpStatus } from '../enums/HttpStatus.mjs';
import { RouteBucket } from '../enums/RouteBucket.mjs';

export class GeneratorRoutes {
  static #Name = Object.freeze({
    Scenario: 'scenario',
    Player: 'player',
    Character: 'character',
    CharacterField: 'character-field',
    EncounterConfig: 'encounter-config',
    Glossary: 'glossary',
    Opening: 'opening',
    EncounterNpcs: 'encounter-npcs',
  });

  static #Field = Object.freeze({
    Scenario: GeneratorRoutes.#Name.Scenario,
    Player: GeneratorRoutes.#Name.Player,
    Glossary: GeneratorRoutes.#Name.Glossary,
    Cast: 'cast',
    Concept: 'concept',
    Guidance: 'guidance',
    Count: 'count',
    RegionPrompt: 'regionPrompt',
  });

  static #Settings = Object.freeze({
    GlobalPrefix: '/api/generator',
    CampaignPrefix: '/api/campaigns/:campaignId/generator',
    Messages: Object.freeze({
      Unavailable: 'Generator service is not available.',
    }),
  });

  static #GlobalGenerators = Object.freeze({
    [GeneratorRoutes.#Name.Scenario]: Object.freeze({
      keys: Object.freeze([
        RequestChecks.Field.CampaignType,
        'plotIdea',
        'hooksCount',
        RequestChecks.Field.ModelOverride,
      ]),
      label: 'generatorScenario',
      /**
       * @param {GeneratorRoutes} routes
       * @param {{body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      execute: (routes, { body, modelOverride, signal }) => routes.#campaignGeneratorService.generateScenario({
        campaignType: body.campaignType,
        plotIdea: body.plotIdea,
        hooksCount: body.hooksCount,
        modelOverride,
        signal,
      }),
    }),
    [GeneratorRoutes.#Name.Player]: Object.freeze({
      keys: Object.freeze([
        GeneratorRoutes.#Field.Scenario,
        'nameHint',
        GeneratorRoutes.#Field.Concept,
        RequestChecks.Field.ModelOverride,
      ]),
      label: 'generatorPlayer',
      /**
       * @param {GeneratorRoutes} routes
       * @param {{body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      execute: (routes, { body, modelOverride, signal }) => routes.#campaignGeneratorService.generatePlayer({
        scenario: body.scenario,
        nameHint: body.nameHint,
        concept: body.concept,
        modelOverride,
        signal,
      }),
    }),
    [GeneratorRoutes.#Name.Character]: Object.freeze({
      keys: Object.freeze([
        GeneratorRoutes.#Field.Scenario,
        GeneratorRoutes.#Field.Player,
        'existingCast',
        GeneratorRoutes.#Field.Concept,
        RequestChecks.Field.Tier,
        RequestChecks.Field.ModelOverride,
      ]),
      label: 'generatorCharacter',
      /**
       * @param {GeneratorRoutes} routes
       * @param {{body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      execute: (routes, { body, modelOverride, signal }) => routes.#campaignGeneratorService.generateCharacter({
        scenario: body.scenario,
        player: body.player,
        existingCast: body.existingCast,
        concept: body.concept,
        tier: body.tier,
        modelOverride,
        signal,
      }),
    }),
    [GeneratorRoutes.#Name.CharacterField]: Object.freeze({
      keys: Object.freeze([
        GeneratorRoutes.#Field.Scenario,
        GeneratorRoutes.#Field.Player,
        'characterDraft',
        'fieldName',
        GeneratorRoutes.#Field.Guidance,
        RequestChecks.Field.ModelOverride,
      ]),
      label: 'generatorCharacterField',
      /**
       * @param {GeneratorRoutes} routes
       * @param {{body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      execute: (routes, { body, modelOverride, signal }) => routes.#campaignGeneratorService.regenerateCharacterField({
        scenario: body.scenario,
        player: body.player,
        characterDraft: body.characterDraft,
        fieldName: body.fieldName,
        guidance: body.guidance,
        modelOverride,
        signal,
      }),
    }),
    [GeneratorRoutes.#Name.EncounterConfig]: Object.freeze({
      keys: Object.freeze([
        GeneratorRoutes.#Field.Scenario,
        GeneratorRoutes.#Field.Player,
        GeneratorRoutes.#Field.Cast,
        GeneratorRoutes.#Field.RegionPrompt,
        'currentConfig',
        RequestChecks.Field.ModelOverride,
      ]),
      label: 'generatorEncounterConfig',
      /**
       * @param {GeneratorRoutes} routes
       * @param {{body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      execute: (routes, { body, modelOverride, signal }) => routes.#campaignGeneratorService.generateEncounterConfig({
        scenario: body.scenario,
        player: body.player,
        cast: body.cast,
        regionPrompt: body.regionPrompt,
        currentConfig: body.currentConfig,
        campaignId: null,
        modelOverride,
        signal,
      }),
    }),
    [GeneratorRoutes.#Name.Glossary]: Object.freeze({
      keys: Object.freeze([
        GeneratorRoutes.#Field.Scenario,
        GeneratorRoutes.#Field.Player,
        GeneratorRoutes.#Field.Cast,
        'existingEntries',
        GeneratorRoutes.#Field.Guidance,
        GeneratorRoutes.#Field.Count,
        RequestChecks.Field.ModelOverride,
      ]),
      label: 'generatorGlossary',
      /**
       * @param {GeneratorRoutes} routes
       * @param {{body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      execute: (routes, { body, modelOverride, signal }) => routes.#campaignGeneratorService.generateGlossary({
        scenario: body.scenario,
        player: body.player,
        cast: body.cast,
        existingEntries: body.existingEntries,
        guidance: body.guidance,
        count: body.count,
        campaignId: null,
        modelOverride,
        signal,
      }),
    }),
    [GeneratorRoutes.#Name.Opening]: Object.freeze({
      keys: Object.freeze([
        RequestChecks.Field.CampaignType,
        GeneratorRoutes.#Field.Scenario,
        GeneratorRoutes.#Field.Player,
        GeneratorRoutes.#Field.Cast,
        RequestChecks.Field.EncounterConfig,
        GeneratorRoutes.#Field.Glossary,
        'scenePrompt',
        'draftText',
        RequestChecks.Field.ModelOverride,
      ]),
      label: 'generatorOpening',
      /**
       * @param {GeneratorRoutes} routes
       * @param {{body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      execute: (routes, { body, modelOverride, signal }) => routes.#campaignGeneratorService.generateOpening({
        campaignType: body.campaignType,
        scenario: body.scenario,
        player: body.player,
        cast: body.cast,
        encounterConfig: body.encounterConfig,
        glossary: body.glossary,
        scenePrompt: body.scenePrompt,
        draftText: body.draftText,
        modelOverride,
        signal,
      }),
    }),
  });

  static #CampaignGenerators = Object.freeze({
    [GeneratorRoutes.#Name.EncounterConfig]: Object.freeze({
      keys: Object.freeze([GeneratorRoutes.#Field.RegionPrompt, RequestChecks.Field.ModelOverride]),
      label: 'campaignGeneratorEncounterConfig',
      /**
       * @param {GeneratorRoutes} routes
       * @param {{campaignId: string, campaign: object, body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      execute: (routes, { campaign, body, modelOverride, signal }) => {
        const { scenario, player, cast } = routes.#loadCampaignGeneratorContext(campaign);
        return routes.#campaignGeneratorService.generateEncounterConfig({
          scenario,
          player,
          cast,
          regionPrompt: body.regionPrompt,
          currentConfig: campaign.encounterConfig,
          campaignId: campaign.id,
          modelOverride,
          signal,
        });
      },
    }),
    [GeneratorRoutes.#Name.EncounterNpcs]: Object.freeze({
      keys: Object.freeze(['customPrompt', 'rolledSlots', RequestChecks.Field.ModelOverride]),
      label: 'campaignGeneratorEncounterNpcs',
      /**
       * @param {GeneratorRoutes} routes
       * @param {{campaignId: string, campaign: object, body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      execute: (routes, { campaignId, campaign, body, modelOverride, signal }) => {
        const { cast } = routes.#loadCampaignGeneratorContext(campaign);
        const activeNpcs = routes.#campaignGate.listPresentEncounterNpcs(campaignId);
        const glossary = routes.#store.listAllGlossaryEntries(campaignId);
        return routes.#campaignGeneratorService.generateEncounterNpcs({
          campaign,
          encounterConfig: campaign.encounterConfig,
          rolledSlots: body.rolledSlots,
          customPrompt: body.customPrompt,
          activeNpcs,
          cast,
          glossary,
          modelOverride,
          signal,
        });
      },
    }),
    [GeneratorRoutes.#Name.Glossary]: Object.freeze({
      keys: Object.freeze([
        GeneratorRoutes.#Field.Guidance,
        GeneratorRoutes.#Field.Count,
        RequestChecks.Field.ModelOverride,
      ]),
      label: 'campaignGeneratorGlossary',
      /**
       * @param {GeneratorRoutes} routes
       * @param {{campaignId: string, campaign: object, body: Record<string, unknown>, modelOverride: string | null, signal: AbortSignal}} options
       * @returns {Promise<object>}
       * @throws {Error}
       */
      execute: (routes, { campaignId, campaign, body, modelOverride, signal }) => {
        const { scenario, player, cast } = routes.#loadCampaignGeneratorContext(campaign);
        const existingEntries = routes.#store.listAllGlossaryEntries(campaignId);
        return routes.#campaignGeneratorService.generateGlossary({
          scenario,
          player,
          cast,
          existingEntries,
          guidance: body.guidance,
          count: body.count,
          campaignId: campaign.id,
          modelOverride,
          signal,
        });
      },
    }),
  });

  #store;
  #campaignGate;
  #streamRunner;
  #modelAvailability;
  #scribeService;
  #campaignGeneratorService;

  /**
   * @param {HttpServices} services
   * @throws {TypeError}
   */
  constructor(services) {
    HttpServices.assertInstance(services, GeneratorRoutes.name);
    this.#store = services.store;
    this.#campaignGate = services.campaignGate;
    this.#streamRunner = services.streamRunner;
    this.#modelAvailability = services.modelAvailability;
    this.#scribeService = services.scribeService;
    this.#campaignGeneratorService = services.campaignGeneratorService;
  }

  /**
   * @param {object} campaign
   * @returns {{scenario: {title: string, premise: string, styleNotes: string}, player: object | null, cast: Array<object>}}
   * @throws {Error}
   */
  #loadCampaignGeneratorContext(campaign) {
    const activeCharacters = this.#scribeService
      .listAllCharacters(campaign.id)
      .filter((character) => character.archived !== true);
    let player = null;
    const cast = [];
    for (const character of activeCharacters) {
      if (player === null && (character.id === campaign.playerCharacterId || character.isPlayer === true)) {
        player = character;
      } else {
        cast.push(character);
      }
    }
    return {
      scenario: {
        title: campaign.title,
        premise: campaign.premise,
        styleNotes: campaign.styleNotes,
      },
      player,
      cast,
    };
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @param {{generator: {keys: readonly string[], label: string, execute: Function}, campaignId: string | null, allowEmpty: boolean}} options
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async #answerGeneration(request, reply, { generator, campaignId, allowEmpty }) {
    const generated = await this.#streamRunner.runWithAbortController(request.raw, reply.raw, async (signal) => {
      const campaign = campaignId !== null ? this.#campaignGate.requireCampaign(campaignId) : null;
      const body = await RequestChecks.readCheckedBody(request.raw, generator.keys, generator.label, { allowEmpty });
      RequestChecks.requireService(this.#campaignGeneratorService, GeneratorRoutes.#Settings.Messages.Unavailable);
      ModelChecks.assertOverrideType(body.modelOverride);
      const trimmedOverride = typeof body.modelOverride === SqliteStore.Settings.StringType
        ? body.modelOverride.trim()
        : SqliteStore.Settings.EmptyText;
      const isOverride = trimmedOverride.length > SqliteStore.Settings.Zero;
      const defaultDirectorModel = (
        campaign !== null &&
        campaign.models !== undefined &&
        typeof campaign.models.director === CampaignModelSettings.Settings.TypeNames.String
      )
        ? campaign.models.director
        : this.#store.getSettings().models.director;
      const modelId = isOverride ? trimmedOverride : defaultDirectorModel;
      const availability = await this.#modelAvailability.checkResolvedModel(modelId, { isOverride, signal });
      if (!availability.ok) {
        throw HttpError.create(availability.statusCode, availability.message);
      }
      const modelOverride = isOverride ? trimmedOverride : null;
      return await generator.execute(this, { campaignId, campaign, body, modelOverride, signal });
    });
    reply.code(HttpStatus.Ok).send(generated);
    return reply;
  }

  /**
   * @param {import('../RouteTable.mjs').RouteTable} table
   * @returns {void}
   * @throws {TypeError}
   */
  register(table) {
    const settings = GeneratorRoutes.#Settings;
    const groups = [
      [settings.GlobalPrefix, GeneratorRoutes.#GlobalGenerators, this.generate.bind(this)],
      [settings.CampaignPrefix, GeneratorRoutes.#CampaignGenerators, this.generateForCampaign.bind(this)],
    ];
    for (const [prefix, generators, handler] of groups) {
      for (const name of Object.keys(generators)) {
        table.add(`${prefix}/${name}`, {
          [HttpMethod.Post]: { bucket: RouteBucket.Llm, handler, value: name },
        });
      }
    }
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async generate(request, reply) {
    return await this.#answerGeneration(request, reply, {
      generator: GeneratorRoutes.#GlobalGenerators[request.routeOptions.config.value],
      campaignId: null,
      allowEmpty: false,
    });
  }

  /**
   * @param {import('fastify').FastifyRequest} request
   * @param {import('fastify').FastifyReply} reply
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  async generateForCampaign(request, reply) {
    return await this.#answerGeneration(request, reply, {
      generator: GeneratorRoutes.#CampaignGenerators[request.routeOptions.config.value],
      campaignId: request.params.campaignId,
      allowEmpty: true,
    });
  }
}
