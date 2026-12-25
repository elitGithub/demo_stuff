import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { HttpServices } from '../src/http/HttpServices.mjs';
import { RequestChecks } from '../src/http/RequestChecks.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { LoreRoutes } from '../src/http/routes/LoreRoutes.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const LORE_SUITE = Object.freeze({
  Segment: Object.freeze({
    Glossary: 'glossary',
    Hooks: 'hooks',
    EncounterNpcs: 'encounter-npcs',
  }),
  CampaignTitle: 'Lore routes campaign',
  BogusId: 'missing-lore-id',
  Term: 'Amber Court',
  OtherTerm: 'Salt Harbour',
  Definition: 'A quiet council of merchants.',
  RevisedDefinition: 'A loud council of merchants.',
  HookText: 'The ferry never arrived.',
  RevisedHookText: 'The ferry arrived empty.',
  NpcName: 'Mara',
  DepartedNpcName: 'Oren',
  NpcRole: 'Ferry keeper',
  QueryFiller: 'a',
  ControlQuery: '?q=%01',
  ZeroLimitAndSuffix: '?limit=0&q=',
  CategoryQueryPrefix: '?category=',
  CategoryPadding: '%20',
  CreateOnlyNpcKey: 'handle',
  BlankCategory: '%20%20',
  UnknownCategory: 'bogus',
  ActiveQueryPrefix: '?active=',
  PresenceQueryPrefix: '?presence=',
  ActiveValues: Object.freeze(['1', 'true']),
  InactiveValues: Object.freeze(['0', 'false']),
  InvalidActive: 'yes',
  InvalidPresence: 'gone',
  ConflictQuery: '?active=1&presence=active',
  InvalidActiveAndLimitQuery: '?active=yes&limit=0',
  InvalidActiveMessage: 'active must be 1, 0, true, or false.',
  InvalidPresenceMessage: 'presence must be active, remote, or departed.',
  ConflictMessage: 'Cannot filter encounter NPCs by both active and presence.',
  Label: Object.freeze({
    GlossaryEntry: 'glossaryEntry',
    Hook: 'hook',
    EncounterNpc: 'encounterNpc',
  }),
  TempPrefix: 'worlds-routes-lore-test-',
  EnvApiKey: 'sk-routes-lore-env-secret',
});

const { collectionPath, itemPath, listedIds } = RouteTestServer;

const START_OPTIONS = Object.freeze({ tempPrefix: LORE_SUITE.TempPrefix, envApiKey: LORE_SUITE.EnvApiKey });

let shared = null;

/**
 * @param {string} requestPath
 * @param {string} itemId
 * @param {object} fields
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertDeletedThenMissing(requestPath, itemId, fields) {
  await shared.assertDeleted(requestPath, itemId);
  const missing = [
    { method: HttpMethod.Patch, path: requestPath, body: JSON.stringify(fields) },
    { method: HttpMethod.Delete, path: requestPath },
  ];
  for (const request of missing) {
    await shared.assertErrorAnswer(request, HttpStatus.NotFound, RequestChecks.NotFoundMessage);
  }
}

describe('Lore routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start(START_OPTIONS);
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('creates, lists, patches and deletes a glossary entry', async () => {
    const campaignId = await shared.createCampaignId(LORE_SUITE.CampaignTitle);
    const listPath = collectionPath(campaignId, LORE_SUITE.Segment.Glossary);

    const entry = await shared.createItem(listPath, { term: LORE_SUITE.Term, definition: LORE_SUITE.Definition });
    assert.equal(entry.term, LORE_SUITE.Term);
    assert.deepEqual(listedIds(await shared.readOk(listPath)), [entry.id]);

    const entryPath = itemPath(campaignId, LORE_SUITE.Segment.Glossary, entry.id);
    const patch = { definition: LORE_SUITE.RevisedDefinition };
    const patched = await shared.patchItem(entryPath, patch);
    assert.equal(patched.id, entry.id);
    assert.equal(patched.definition, LORE_SUITE.RevisedDefinition);

    await assertDeletedThenMissing(entryPath, entry.id, patch);
  });

  it('validates the glossary list query and filters by category', async () => {
    const campaignId = await shared.createCampaignId(LORE_SUITE.CampaignTitle);
    const listPath = collectionPath(campaignId, LORE_SUITE.Segment.Glossary);
    const maxLength = SqliteStore.Settings.MaxGlossaryQueryLength;
    const longQuery = LORE_SUITE.QueryFiller.repeat(maxLength + RouteTestServer.Sample.One);

    await shared.assertRejectsBadListQuery(listPath);
    await shared.readOk(`${listPath}${RouteTestServer.Sample.QueryPrefix}${LORE_SUITE.QueryFiller.repeat(maxLength)}`);
    const rejectedQueries = [`${RouteTestServer.Sample.QueryPrefix}${longQuery}`, LORE_SUITE.ControlQuery];
    await shared.assertRejectsQueries(
      listPath,
      rejectedQueries.map((query) => [query, RequestChecks.queryTooLongMessage(maxLength)]),
    );
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: `${listPath}${LORE_SUITE.ZeroLimitAndSuffix}${longQuery}` },
      HttpStatus.BadRequest,
      RouteTestServer.Text.Limit,
    );

    const faction = await shared.createItem(listPath, {
      term: LORE_SUITE.Term,
      definition: LORE_SUITE.Definition,
      category: LoreCategory.Faction,
    });
    const location = await shared.createItem(listPath, {
      term: LORE_SUITE.OtherTerm,
      definition: LORE_SUITE.Definition,
      category: LoreCategory.Location,
    });
    const categoryPath = `${listPath}${LORE_SUITE.CategoryQueryPrefix}`;
    const paddedFaction = `${LORE_SUITE.CategoryPadding}${LoreCategory.Faction}${LORE_SUITE.CategoryPadding}`;
    for (const category of [LoreCategory.Faction, paddedFaction]) {
      assert.deepEqual(listedIds(await shared.readOk(`${categoryPath}${category}`)), [faction.id], category);
    }
    assert.deepEqual(
      listedIds(await shared.readOk(`${categoryPath}${LORE_SUITE.BlankCategory}`)).sort(),
      [faction.id, location.id].sort(),
    );
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: `${categoryPath}${LORE_SUITE.UnknownCategory}` },
      HttpStatus.BadRequest,
      `${LoreCategory.Settings.UnknownMessage}${LORE_SUITE.UnknownCategory}`,
    );
  });

  it('lists, creates, patches and deletes a plot hook', async () => {
    const campaignId = await shared.createCampaignId(LORE_SUITE.CampaignTitle);
    const listPath = collectionPath(campaignId, LORE_SUITE.Segment.Hooks);
    assert.deepEqual(await shared.readOk(listPath), { items: [] });

    const hook = await shared.createItem(listPath, { text: LORE_SUITE.HookText });
    assert.deepEqual(listedIds(await shared.readOk(listPath)), [hook.id]);

    const hookPath = itemPath(campaignId, LORE_SUITE.Segment.Hooks, hook.id);
    const patch = { text: LORE_SUITE.RevisedHookText };
    const patched = await shared.patchItem(hookPath, patch);
    assert.equal(patched.text, LORE_SUITE.RevisedHookText);

    await assertDeletedThenMissing(hookPath, hook.id, patch);
  });

  it('creates, lists, patches and deletes an encounter NPC', async () => {
    const campaignId = await shared.createCampaignId(LORE_SUITE.CampaignTitle);
    const listPath = collectionPath(campaignId, LORE_SUITE.Segment.EncounterNpcs);

    const npc = await shared.createItem(listPath, { name: LORE_SUITE.NpcName });
    assert.deepEqual(listedIds(await shared.readOk(listPath)), [npc.id]);

    const npcPath = itemPath(campaignId, LORE_SUITE.Segment.EncounterNpcs, npc.id);
    const patch = { role: LORE_SUITE.NpcRole };
    const patched = await shared.patchItem(npcPath, patch);
    assert.equal(patched.role, LORE_SUITE.NpcRole);
    await shared.assertRejectsUnknownKey(
      HttpMethod.Patch,
      npcPath,
      LORE_SUITE.Label.EncounterNpc,
      LORE_SUITE.CreateOnlyNpcKey,
    );

    await assertDeletedThenMissing(npcPath, npc.id, patch);
  });

  it('filters and validates the encounter NPC list query', async () => {
    const campaignId = await shared.createCampaignId(LORE_SUITE.CampaignTitle);
    const listPath = collectionPath(campaignId, LORE_SUITE.Segment.EncounterNpcs);
    const active = await shared.createItem(listPath, { name: LORE_SUITE.NpcName });
    const departed = await shared.createItem(listPath, {
      name: LORE_SUITE.DepartedNpcName,
      presence: EncounterNpcPresence.Departed,
    });
    const activePath = `${listPath}${LORE_SUITE.ActiveQueryPrefix}`;
    const presencePath = `${listPath}${LORE_SUITE.PresenceQueryPrefix}`;

    const filtered = [
      ...LORE_SUITE.ActiveValues.map((value) => [`${activePath}${value}`, [active.id]]),
      ...LORE_SUITE.InactiveValues.map((value) => [`${activePath}${value}`, [departed.id]]),
      [`${presencePath}${EncounterNpcPresence.Departed}`, [departed.id]],
      [`${presencePath}${EncounterNpcPresence.Remote}`, []],
    ];
    for (const [requestPath, ids] of filtered) {
      assert.deepEqual(listedIds(await shared.readOk(requestPath)), ids, requestPath);
    }

    const { ids: pagedIds } = await shared.readTwoPageIds(listPath);
    assert.deepEqual(pagedIds, [active.id, departed.id]);

    await shared.assertRejectsBadListQuery(listPath);
    const rejected = [
      [`${activePath}${LORE_SUITE.InvalidActive}`, LORE_SUITE.InvalidActiveMessage],
      [`${presencePath}${LORE_SUITE.InvalidPresence}`, LORE_SUITE.InvalidPresenceMessage],
      [`${listPath}${LORE_SUITE.ConflictQuery}`, LORE_SUITE.ConflictMessage],
      [`${listPath}${LORE_SUITE.InvalidActiveAndLimitQuery}`, LORE_SUITE.InvalidActiveMessage],
    ];
    for (const [requestPath, message] of rejected) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Get, path: requestPath },
        HttpStatus.BadRequest,
        message,
      );
    }
  });

  it('refuses the hook and encounter NPC writes while a turn is in flight', async (testContext) => {
    const { Segment, Label } = LORE_SUITE;
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const campaignId = await running.createCampaignId(LORE_SUITE.CampaignTitle);
    const hooksPath = collectionPath(campaignId, Segment.Hooks);
    const npcsPath = collectionPath(campaignId, Segment.EncounterNpcs);
    const glossaryPath = collectionPath(campaignId, Segment.Glossary);
    const hook = await running.createItem(hooksPath, { text: LORE_SUITE.HookText });
    const npc = await running.createItem(npcsPath, { name: LORE_SUITE.NpcName });
    const hookPath = itemPath(campaignId, Segment.Hooks, hook.id);
    const npcPath = itemPath(campaignId, Segment.EncounterNpcs, npc.id);
    await running.holdTurn(campaignId);

    await running.assertBusy([
      { method: HttpMethod.Post, path: hooksPath, body: JSON.stringify({ text: LORE_SUITE.RevisedHookText }) },
      { method: HttpMethod.Patch, path: hookPath, body: JSON.stringify({ text: LORE_SUITE.RevisedHookText }) },
      { method: HttpMethod.Delete, path: hookPath },
      { method: HttpMethod.Post, path: npcsPath, body: JSON.stringify({ name: LORE_SUITE.DepartedNpcName }) },
      { method: HttpMethod.Patch, path: npcPath, body: JSON.stringify({ role: LORE_SUITE.NpcRole }) },
      { method: HttpMethod.Delete, path: npcPath },
    ]);
    assert.deepEqual(listedIds(await running.readOk(hooksPath)), [hook.id]);
    assert.deepEqual(listedIds(await running.readOk(npcsPath)), [npc.id]);
    assert.deepEqual(listedIds(await running.readOk(glossaryPath)), []);
    await running.createItem(glossaryPath, { term: LORE_SUITE.Term, definition: LORE_SUITE.Definition });
    await running.assertRejectsUnknownKey(HttpMethod.Post, hooksPath, Label.Hook);
    await running.assertRejectsUnknownKey(HttpMethod.Post, npcsPath, Label.EncounterNpc);
  });

  it('requires the campaign before anything else on all twelve routes', async () => {
    const campaignId = RouteTestServer.Sample.BogusCampaignId;
    const requests = Object.values(LORE_SUITE.Segment).flatMap((segment) => {
      const listPath = collectionPath(campaignId, segment);
      const entryPath = itemPath(campaignId, segment, LORE_SUITE.BogusId);
      return [
        { method: HttpMethod.Get, path: listPath },
        { method: HttpMethod.Post, path: listPath, body: RouteTestServer.Sample.MalformedBody },
        { method: HttpMethod.Patch, path: entryPath, body: RouteTestServer.Sample.MalformedBody },
        { method: HttpMethod.Delete, path: entryPath },
      ];
    });
    await shared.assertCampaignNotFound(requests, campaignId);
  });

  it('reads glossary create bodies whatever the content type and rejects bad ones', async () => {
    const campaignId = await shared.createCampaignId(LORE_SUITE.CampaignTitle);
    const listPath = collectionPath(campaignId, LORE_SUITE.Segment.Glossary);
    const terms = [LORE_SUITE.Term, LORE_SUITE.OtherTerm];
    for (const [index, contentType] of RouteTestServer.Sample.ContentTypesWithoutJson.entries()) {
      await shared.sendExpecting(
        {
          method: HttpMethod.Post,
          path: listPath,
          body: JSON.stringify({ term: terms[index], definition: LORE_SUITE.Definition }),
          contentType,
        },
        HttpStatus.Created,
      );
    }
    await shared.assertRejectsBadBodies(HttpMethod.Post, listPath);
    await shared.assertPastLimitCloses(HttpMethod.Post, listPath, Security.MaxBodyBytes);
  });

  it('rejects unknown body keys on every route that reads a body', async () => {
    const campaignId = await shared.createCampaignId(LORE_SUITE.CampaignTitle);
    const { Segment, Label, BogusId } = LORE_SUITE;
    const resources = [
      [Segment.Glossary, Label.GlossaryEntry],
      [Segment.Hooks, Label.Hook],
      [Segment.EncounterNpcs, Label.EncounterNpc],
    ];
    for (const [segment, label] of resources) {
      const requests = [
        [HttpMethod.Post, collectionPath(campaignId, segment)],
        [HttpMethod.Patch, itemPath(campaignId, segment, BogusId)],
      ];
      for (const [method, requestPath] of requests) {
        await shared.assertRejectsUnknownKey(method, requestPath, label);
      }
    }
  });

  it('decodes encoded campaign ids', async () => {
    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      const requests = Object.values(LORE_SUITE.Segment).map((segment) => {
        return { method: HttpMethod.Get, path: collectionPath(encodedId, segment) };
      });
      await shared.assertCampaignNotFound(requests, decodedId);
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const campaignId = await shared.createCampaignId(LORE_SUITE.CampaignTitle);
    await shared.assertRedactedListFailure(
      testContext,
      shared.server.store.listGlossaryEntries.name,
      collectionPath(campaignId, LORE_SUITE.Segment.Glossary),
    );
  });

  it('answers 405 with the security headers to a wrong method on each path', async () => {
    const { Segment, BogusId } = LORE_SUITE;
    const { BogusCampaignId } = RouteTestServer.Sample;
    const segments = Object.values(Segment);
    await shared.assertMethodNotAllowedOnEach(
      HttpMethod.Put,
      segments.map((segment) => collectionPath(BogusCampaignId, segment)),
    );
    await shared.assertMethodNotAllowedOnEach(
      HttpMethod.Get,
      segments.map((segment) => itemPath(BogusCampaignId, segment, BogusId)),
    );
  });

  it('rejects bad constructor arguments', () => {
    const campaignGate = Object.freeze({});
    OptionsContract.assertRejectsBadOptions((options) => new HttpServices(options), { campaignGate });
    assert.equal(new HttpServices({ campaignGate }).campaignGate, campaignGate);
    assert.doesNotThrow(() => new LoreRoutes(new HttpServices({ campaignGate })));
    RouteTestServer.assertRequiresServices((services) => new LoreRoutes(services));
  });
});
