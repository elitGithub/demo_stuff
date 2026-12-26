import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { CampaignGeneratorService } from '../src/generator/CampaignGeneratorService.mjs';
import { CampaignGate } from '../src/http/CampaignGate.mjs';
import { ModelChecks } from '../src/http/ModelChecks.mjs';
import { RequestChecks } from '../src/http/RequestChecks.mjs';
import { SecretRedactor } from '../src/http/SecretRedactor.mjs';
import { Security } from '../src/http/Security.mjs';
import { StreamRunner } from '../src/http/StreamRunner.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { GeneratorRoutes } from '../src/http/routes/GeneratorRoutes.mjs';
import { ModelAvailabilityService } from '../src/openrouter/ModelAvailabilityService.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const GENERATOR_SUITE = Object.freeze({
  GlobalPrefix: '/api/generator',
  Segment: 'generator',
  Unknown: 'unknown',
  CampaignTitle: 'Generator routes campaign',
  Premise: 'A harbour town under curfew.',
  StyleNotes: 'Low fog.',
  PlayerName: RouteTestServer.Sample.PlayerName,
  PlayerSlug: 'gamel',
  CastName: RouteTestServer.Sample.OtherName,
  CastSlug: 'lize',
  ArchivedName: 'Oren',
  ArchivedSlug: 'oren',
  NpcName: 'Mara',
  DepartedNpcName: 'Tavin',
  Term: 'Amber Court',
  Definition: 'A quiet council of merchants.',
  SettingsDirector: 'fake/settings-director',
  CampaignDirector: 'fake/campaign-director',
  Override: 'fake/override',
  PaddedOverride: '  fake/override  ',
  BlankOverride: '   ',
  WrongType: 5,
  RefusalMessage: 'The availability stand-in refused.',
  FailurePrefix: 'Generator failed for ',
  PlotIdea: 'Smugglers.',
  Concept: 'Runner.',
  FieldName: 'hair',
  Guidance: 'Factions.',
  RegionPrompt: 'Patrols.',
  CustomPrompt: 'Dock hands.',
  ScenePrompt: 'A pier.',
  DraftText: 'Fog.',
  Count: 2,
  Unavailable: 'Generator service is not available.',
  Name: Object.freeze({
    Scenario: 'scenario',
    Player: 'player',
    Character: 'character',
    CharacterField: 'character-field',
    EncounterConfig: 'encounter-config',
    Glossary: 'glossary',
    Opening: 'opening',
    EncounterNpcs: 'encounter-npcs',
  }),
  TempPrefix: 'worlds-routes-generator-test-',
  EnvApiKey: 'sk-routes-generator-env-secret',
});

const { prototype } = CampaignGeneratorService;

const { One, Zero, BogusCampaignId, EmptyObjectBody } = RouteTestServer.Sample;

const START_OPTIONS = Object.freeze({ tempPrefix: GENERATOR_SUITE.TempPrefix, envApiKey: GENERATOR_SUITE.EnvApiKey });

const SCENARIO = Object.freeze({ title: 'Ash Harbor' });

const PLAYER = Object.freeze({ name: 'Corin' });

const CAST = Object.freeze([Object.freeze({ name: 'Vespera' })]);

const CONFIG = Object.freeze({ groupSize: 2 });

const GLOBAL_CASES = Object.freeze([
  Object.freeze({
    name: GENERATOR_SUITE.Name.Scenario,
    method: prototype.generateScenario.name,
    label: 'generatorScenario',
    fields: Object.freeze({
      campaignType: CampaignType.Ensemble,
      plotIdea: GENERATOR_SUITE.PlotIdea,
      hooksCount: GENERATOR_SUITE.Count,
    }),
    extra: Object.freeze({}),
  }),
  Object.freeze({
    name: GENERATOR_SUITE.Name.Player,
    method: prototype.generatePlayer.name,
    label: 'generatorPlayer',
    fields: Object.freeze({ scenario: SCENARIO, nameHint: PLAYER.name, concept: GENERATOR_SUITE.Concept }),
    extra: Object.freeze({}),
  }),
  Object.freeze({
    name: GENERATOR_SUITE.Name.Character,
    method: prototype.generateCharacter.name,
    label: 'generatorCharacter',
    fields: Object.freeze({
      scenario: SCENARIO,
      player: PLAYER,
      existingCast: CAST,
      concept: GENERATOR_SUITE.Concept,
      tier: CharacterTier.Main,
    }),
    extra: Object.freeze({}),
  }),
  Object.freeze({
    name: GENERATOR_SUITE.Name.CharacterField,
    method: prototype.regenerateCharacterField.name,
    label: 'generatorCharacterField',
    fields: Object.freeze({
      scenario: SCENARIO,
      player: PLAYER,
      characterDraft: PLAYER,
      fieldName: GENERATOR_SUITE.FieldName,
      guidance: GENERATOR_SUITE.Guidance,
    }),
    extra: Object.freeze({}),
  }),
  Object.freeze({
    name: GENERATOR_SUITE.Name.EncounterConfig,
    method: prototype.generateEncounterConfig.name,
    label: 'generatorEncounterConfig',
    fields: Object.freeze({
      scenario: SCENARIO,
      player: PLAYER,
      cast: CAST,
      regionPrompt: GENERATOR_SUITE.RegionPrompt,
      currentConfig: CONFIG,
    }),
    extra: Object.freeze({ campaignId: null }),
  }),
  Object.freeze({
    name: GENERATOR_SUITE.Name.Glossary,
    method: prototype.generateGlossary.name,
    label: 'generatorGlossary',
    fields: Object.freeze({
      scenario: SCENARIO,
      player: PLAYER,
      cast: CAST,
      existingEntries: CAST,
      guidance: GENERATOR_SUITE.Guidance,
      count: GENERATOR_SUITE.Count,
    }),
    extra: Object.freeze({ campaignId: null }),
  }),
  Object.freeze({
    name: GENERATOR_SUITE.Name.Opening,
    method: prototype.generateOpening.name,
    label: 'generatorOpening',
    fields: Object.freeze({
      campaignType: CampaignType.Solo,
      scenario: SCENARIO,
      player: PLAYER,
      cast: CAST,
      encounterConfig: CONFIG,
      glossary: CAST,
      scenePrompt: GENERATOR_SUITE.ScenePrompt,
      draftText: GENERATOR_SUITE.DraftText,
    }),
    extra: Object.freeze({}),
  }),
]);

const CAMPAIGN_CASES = Object.freeze([
  Object.freeze({
    name: GENERATOR_SUITE.Name.EncounterConfig,
    method: prototype.generateEncounterConfig.name,
    label: 'campaignGeneratorEncounterConfig',
    fields: Object.freeze({ regionPrompt: GENERATOR_SUITE.RegionPrompt }),
  }),
  Object.freeze({
    name: GENERATOR_SUITE.Name.EncounterNpcs,
    method: prototype.generateEncounterNpcs.name,
    label: 'campaignGeneratorEncounterNpcs',
    fields: Object.freeze({ customPrompt: GENERATOR_SUITE.CustomPrompt, rolledSlots: Object.freeze([]) }),
  }),
  Object.freeze({
    name: GENERATOR_SUITE.Name.Glossary,
    method: prototype.generateGlossary.name,
    label: 'campaignGeneratorGlossary',
    fields: Object.freeze({ guidance: GENERATOR_SUITE.Guidance, count: GENERATOR_SUITE.Count }),
  }),
]);

const AVAILABLE = Object.freeze({ ok: true, statusCode: null, message: null });

let shared = null;

/**
 * @param {string} name
 * @returns {string}
 */
function globalPath(name) {
  return `${GENERATOR_SUITE.GlobalPrefix}/${name}`;
}

/**
 * @param {string} campaignId
 * @param {string} name
 * @returns {string}
 */
function campaignPath(campaignId, name) {
  return RouteTestServer.itemPath(campaignId, GENERATOR_SUITE.Segment, name);
}

/**
 * @param {string} campaignId
 * @returns {Array<[string, {name: string, method: string, label: string, fields: object}]>}
 */
function routeCases(campaignId) {
  return [
    ...GLOBAL_CASES.map((generatorCase) => [globalPath(generatorCase.name), generatorCase]),
    ...CAMPAIGN_CASES.map((generatorCase) => [campaignPath(campaignId, generatorCase.name), generatorCase]),
  ];
}

/**
 * @param {string} campaignId
 * @param {string} body
 * @returns {Array<{method: string, path: string, body: string}>}
 */
function campaignRequests(campaignId, body) {
  return CAMPAIGN_CASES.map(
    (generatorCase) => ({ method: HttpMethod.Post, path: campaignPath(campaignId, generatorCase.name), body }),
  );
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {string} methodName
 * @returns {import('node:test').Mock<Function>}
 */
function answerWithName(testContext, methodName) {
  return testContext.mock.method(prototype, methodName, async () => ({ generated: methodName }));
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {{ok: boolean, statusCode: number | null, message: string | null}} verdict
 * @returns {import('node:test').Mock<Function>}
 */
function standInAvailability(testContext, verdict) {
  return testContext.mock.method(
    ModelAvailabilityService.prototype,
    ModelAvailabilityService.prototype.checkResolvedModel.name,
    async () => verdict,
  );
}

/**
 * @param {string} requestPath
 * @param {object} fields
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function generate(requestPath, fields) {
  return await shared.sendExpecting(
    { method: HttpMethod.Post, path: requestPath, body: JSON.stringify(fields) },
    HttpStatus.Ok,
  );
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {{method: string, requestPath: string, fields: object, expected: object}} handOver
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertHandsOver(testContext, { method, requestPath, fields, expected }) {
  const generating = answerWithName(testContext, method);
  const { buckets } = shared.rateLimiter;
  const beforeRequest = buckets.length;

  const generated = await generate(requestPath, fields);

  assert.deepEqual(generated, { generated: method }, requestPath);
  assert.deepEqual(buckets.slice(beforeRequest), [RouteBucket.Llm], requestPath);
  assert.equal(generating.mock.callCount(), One, requestPath);
  assert.deepEqual(
    RouteTestServer.asJson(RouteTestServer.lastReceived(generating)),
    RouteTestServer.asJson({ ...expected, modelOverride: null }),
    requestPath,
  );
  generating.mock.restore();
}

/**
 * @returns {Promise<string>}
 * @throws {Error}
 */
async function createCampaignId() {
  return await shared.createCampaignId(GENERATOR_SUITE.CampaignTitle);
}

describe('Generator routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start(START_OPTIONS);
    const { store } = shared.server;
    store.updateSettings({
      models: { ...store.getSettings().models, director: GENERATOR_SUITE.SettingsDirector },
    });
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('hands each global generator its body fields in the llm bucket', async (testContext) => {
    for (const { name, method, fields, extra } of GLOBAL_CASES) {
      await assertHandsOver(testContext, {
        method,
        requestPath: globalPath(name),
        fields,
        expected: { ...fields, ...extra },
      });
    }
  });

  it('hands each campaign generator the campaign context in the llm bucket', async (testContext) => {
    const { store } = shared.server;
    const campaign = await shared.createCampaign({
      title: GENERATOR_SUITE.CampaignTitle,
      premise: GENERATOR_SUITE.Premise,
      styleNotes: GENERATOR_SUITE.StyleNotes,
    });
    const campaignId = campaign.id;
    const player = store.createCharacter(campaignId, {
      slug: GENERATOR_SUITE.PlayerSlug,
      name: GENERATOR_SUITE.PlayerName,
      isPlayer: true,
    });
    const member = store.createCharacter(campaignId, {
      slug: GENERATOR_SUITE.CastSlug,
      name: GENERATOR_SUITE.CastName,
    });
    store.createCharacter(campaignId, {
      slug: GENERATOR_SUITE.ArchivedSlug,
      name: GENERATOR_SUITE.ArchivedName,
      archived: true,
    });
    const present = store.createEncounterNpc(campaignId, { name: GENERATOR_SUITE.NpcName });
    store.createEncounterNpc(campaignId, {
      name: GENERATOR_SUITE.DepartedNpcName,
      presence: EncounterNpcPresence.Departed,
    });
    store.createGlossaryEntry(campaignId, { term: GENERATOR_SUITE.Term, definition: GENERATOR_SUITE.Definition });

    const stored = store.getCampaign(campaignId);
    const context = {
      scenario: {
        title: GENERATOR_SUITE.CampaignTitle,
        premise: GENERATOR_SUITE.Premise,
        styleNotes: GENERATOR_SUITE.StyleNotes,
      },
      player: store.getCharacter(campaignId, player.id),
      cast: [store.getCharacter(campaignId, member.id)],
    };
    const glossary = store.listAllGlossaryEntries(campaignId);
    const [configCase, npcCase, glossaryCase] = CAMPAIGN_CASES;
    const expectations = [
      [configCase, { ...context, ...configCase.fields, currentConfig: stored.encounterConfig, campaignId }],
      [npcCase, {
        ...npcCase.fields,
        campaign: stored,
        encounterConfig: stored.encounterConfig,
        activeNpcs: [store.getEncounterNpc(campaignId, present.id)],
        cast: context.cast,
        glossary,
      }],
      [glossaryCase, { ...context, ...glossaryCase.fields, existingEntries: glossary, campaignId }],
    ];
    for (const [{ name, method, fields }, expected] of expectations) {
      await assertHandsOver(testContext, {
        method,
        requestPath: campaignPath(campaignId, name),
        fields,
        expected,
      });
    }
  });

  it('resolves the model from the override, else the campaign director, else the settings one', async (testContext) => {
    const { store } = shared.server;
    const campaignId = await createCampaignId();
    store.updateCampaign(campaignId, { models: { director: GENERATOR_SUITE.CampaignDirector } });
    const checking = standInAvailability(testContext, AVAILABLE);
    const generating = answerWithName(testContext, prototype.generateGlossary.name);
    const { Glossary } = GENERATOR_SUITE.Name;
    const targets = [
      [globalPath(Glossary), GENERATOR_SUITE.SettingsDirector],
      [campaignPath(campaignId, Glossary), GENERATOR_SUITE.CampaignDirector],
    ];
    const overrides = [
      [{}, null],
      [{ modelOverride: null }, null],
      [{ modelOverride: GENERATOR_SUITE.BlankOverride }, null],
      [{ modelOverride: GENERATOR_SUITE.PaddedOverride }, GENERATOR_SUITE.Override],
    ];

    for (const [requestPath, directorModel] of targets) {
      for (const [fields, override] of overrides) {
        await generate(requestPath, fields);

        const [modelId, { isOverride, signal }] = checking.mock.calls.at(-One).arguments;
        assert.ok(signal instanceof AbortSignal, requestPath);
        assert.deepEqual([modelId, isOverride], [override ?? directorModel, override !== null], requestPath);
        assert.equal(RouteTestServer.lastReceived(generating).modelOverride, override, requestPath);
      }
    }
  });

  it('falls back to the settings director for a campaign without one', async (testContext) => {
    const { store } = shared.server;
    const campaignId = await createCampaignId();
    const campaign = store.getCampaign(campaignId);
    testContext.mock.method(store, store.getCampaign.name, () => ({ ...campaign, models: {} }));
    const checking = standInAvailability(testContext, AVAILABLE);
    answerWithName(testContext, prototype.generateEncounterConfig.name);

    await generate(campaignPath(campaignId, GENERATOR_SUITE.Name.EncounterConfig), {});

    const [modelId] = checking.mock.calls.at(-One).arguments;
    assert.equal(modelId, GENERATOR_SUITE.SettingsDirector);
  });

  it('refuses a model override that is not a string on every route', async () => {
    const campaignId = await createCampaignId();

    for (const [requestPath] of routeCases(campaignId)) {
      await shared.assertRejectsFields(HttpMethod.Post, requestPath, [
        [{ modelOverride: GENERATOR_SUITE.WrongType }, ModelChecks.InvalidOverrideMessage],
      ]);
    }
  });

  it('answers an unavailable model with its own status and message without generating', async (testContext) => {
    const campaignId = await createCampaignId();
    standInAvailability(testContext, {
      ok: false,
      statusCode: HttpStatus.Conflict,
      message: GENERATOR_SUITE.RefusalMessage,
    });

    for (const [requestPath, { method }] of routeCases(campaignId)) {
      const generating = answerWithName(testContext, method);
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path: requestPath, body: EmptyObjectBody },
        HttpStatus.Conflict,
        GENERATOR_SUITE.RefusalMessage,
      );
      assert.equal(generating.mock.callCount(), Zero, requestPath);
      generating.mock.restore();
    }
  });

  it('answers 503 without a service only after the body and its keys were checked', async (testContext) => {
    const { store } = shared.server;
    const campaignId = await createCampaignId();
    const redactor = new SecretRedactor({ config: shared.config });
    const url = await shared.serveRouteClass(testContext, GeneratorRoutes, {
      campaignGate: new CampaignGate({ store, turnEngine: Object.freeze({}) }),
      streamRunner: new StreamRunner({ activeControllers: new Set(), redactor, serverLog: null }),
      campaignGeneratorService: null,
    });
    const unknownKeyBody = JSON.stringify({ [RouteTestServer.Sample.UnknownKey]: true });
    const wrongOverrideBody = JSON.stringify({ modelOverride: GENERATOR_SUITE.WrongType });

    for (const [path, { label }] of routeCases(campaignId)) {
      await RouteTestServer.assertServedErrorAnswer(
        url,
        { method: HttpMethod.Post, path, body: wrongOverrideBody },
        HttpStatus.ServiceUnavailable,
        GENERATOR_SUITE.Unavailable,
      );
      await RouteTestServer.assertServedErrorAnswer(
        url,
        { method: HttpMethod.Post, path, body: EmptyObjectBody },
        HttpStatus.ServiceUnavailable,
        GENERATOR_SUITE.Unavailable,
      );
      await RouteTestServer.assertServedErrorAnswer(
        url,
        { method: HttpMethod.Post, path, body: unknownKeyBody },
        HttpStatus.BadRequest,
        RouteTestServer.unsupportedMessage(label),
      );
    }
  });

  it('rejects unknown keys and bad and oversized bodies', async () => {
    const campaignId = await createCampaignId();
    const [globalCase] = GLOBAL_CASES;
    const [campaignCase] = CAMPAIGN_CASES;
    const requestPaths = [globalPath(globalCase.name), campaignPath(campaignId, campaignCase.name)];

    await shared.assertRejectsUnknownKeys(
      routeCases(campaignId).map(([requestPath, { label }]) => [HttpMethod.Post, requestPath, label]),
    );
    for (const { name } of GLOBAL_CASES) {
      await shared.assertRejectsEmptyBody(HttpMethod.Post, globalPath(name));
    }
    for (const requestPath of requestPaths) {
      await shared.assertRejectsUnparsedBodies(HttpMethod.Post, requestPath);
      await shared.assertPastLimitCloses(HttpMethod.Post, requestPath, Security.MaxBodyBytes);
    }
  });

  it('accepts an empty campaign body and reads bodies whatever the content type', async (testContext) => {
    const campaignId = await createCampaignId();
    for (const { method } of CAMPAIGN_CASES) {
      answerWithName(testContext, method);
    }
    answerWithName(testContext, prototype.generatePlayer.name);
    const playerPath = globalPath(GENERATOR_SUITE.Name.Player);

    for (const request of campaignRequests(campaignId, RouteTestServer.Sample.EmptyBody)) {
      await shared.sendExpecting(request, HttpStatus.Ok);
    }
    await shared.assertAcceptsWithoutJsonType([playerPath, playerPath], EmptyObjectBody);
  });

  it('requires the campaign before the body is read', async () => {
    await shared.assertCampaignNotFound(
      campaignRequests(BogusCampaignId, RouteTestServer.Sample.MalformedBody),
      BogusCampaignId,
    );
  });

  it('decodes encoded campaign ids', async () => {
    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      await shared.assertCampaignNotFound(campaignRequests(encodedId, EmptyObjectBody), decodedId);
    }
  });

  it('answers not found to a name the path does not offer', async () => {
    const campaignId = await createCampaignId();
    const unknownPaths = [
      globalPath(GENERATOR_SUITE.Unknown),
      globalPath(GENERATOR_SUITE.Name.EncounterNpcs),
      campaignPath(campaignId, GENERATOR_SUITE.Unknown),
      campaignPath(campaignId, GENERATOR_SUITE.Name.Scenario),
    ];

    for (const path of unknownPaths) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path, body: EmptyObjectBody },
        HttpStatus.NotFound,
        RequestChecks.NotFoundMessage,
      );
    }
  });

  it('answers a failing service call through the error handler', async (testContext) => {
    const [, playerCase] = GLOBAL_CASES;
    const requestPath = globalPath(playerCase.name);
    const request = { method: HttpMethod.Post, path: requestPath, body: EmptyObjectBody };
    const message = `${GENERATOR_SUITE.FailurePrefix}${GENERATOR_SUITE.EnvApiKey}`;
    const redacted = `${GENERATOR_SUITE.FailurePrefix}${RouteTestServer.Text.Redacted}`;

    const refusing = testContext.mock.method(prototype, playerCase.method, async () => {
      throw Object.assign(new Error(message), { statusCode: HttpStatus.UnprocessableEntity });
    });
    shared.clearLog();
    await shared.assertErrorAnswer(request, HttpStatus.UnprocessableEntity, redacted);
    assert.deepEqual(shared.callsFor(RouteTestServer.Level.Error, RouteTestServer.ErrorScope), []);
    refusing.mock.restore();

    testContext.mock.method(prototype, playerCase.method, async () => {
      throw new Error(message);
    });
    await shared.assertLoggedServerError(request, redacted);
  });

  it('aborts the signal the service received when the client disconnects', async (testContext) => {
    const [scenarioCase] = GLOBAL_CASES;
    const entered = Promise.withResolvers();
    const held = Promise.withResolvers();
    testContext.after(() => {
      held.resolve({});
    });
    testContext.mock.method(prototype, scenarioCase.method, async ({ signal }) => {
      entered.resolve(signal);
      return await held.promise;
    });

    await shared.assertAbortsOnDisconnect(
      testContext,
      { method: HttpMethod.Post, path: globalPath(scenarioCase.name), body: EmptyObjectBody },
      entered.promise,
    );
  });

  it('answers 405 with the security headers to a wrong method on each path', async () => {
    const requestPaths = routeCases(BogusCampaignId).map(([requestPath]) => requestPath);

    await shared.assertMethodNotAllowedOnEach(HttpMethod.Get, requestPaths);
    await shared.assertMethodNotAllowedOnEach(HttpMethod.Put, requestPaths);
  });

  it('rejects bad constructor arguments', () => {
    RouteTestServer.assertRouteConstructor(GeneratorRoutes, { campaignGeneratorService: Object.freeze({}) });
  });
});
