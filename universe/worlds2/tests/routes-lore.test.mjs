import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { CampaignGate } from '../src/http/CampaignGate.mjs';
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
  BogusCampaignId: 'missing-campaign-id',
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

let shared = null;

/**
 * @param {string} campaignId
 * @param {string} segment
 * @returns {string}
 */
function collectionPath(campaignId, segment) {
  return `${RouteTestServer.CampaignsPath}/${campaignId}/${segment}`;
}

/**
 * @param {string} campaignId
 * @param {string} segment
 * @param {string} itemId
 * @returns {string}
 */
function itemPath(campaignId, segment, itemId) {
  return `${collectionPath(campaignId, segment)}/${itemId}`;
}

/**
 * @returns {Promise<string>}
 * @throws {Error}
 */
async function createCampaignId() {
  const campaign = await shared.createCampaign({ title: LORE_SUITE.CampaignTitle });
  return campaign.id;
}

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

/**
 * @param {{items: Array<{id: string}>}} listed
 * @returns {string[]}
 */
function listedIds(listed) {
  return listed.items.map((item) => item.id);
}

describe('Lore routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start({ tempPrefix: LORE_SUITE.TempPrefix, envApiKey: LORE_SUITE.EnvApiKey });
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('creates, lists, patches and deletes a glossary entry', async () => {
    const campaignId = await createCampaignId();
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
    const campaignId = await createCampaignId();
    const listPath = collectionPath(campaignId, LORE_SUITE.Segment.Glossary);
    const maxLength = SqliteStore.Settings.MaxGlossaryQueryLength;
    const longQuery = LORE_SUITE.QueryFiller.repeat(maxLength + RouteTestServer.Sample.One);

    await shared.assertRejectsBadListQuery(listPath);
    await shared.readOk(`${listPath}${RouteTestServer.Sample.QueryPrefix}${LORE_SUITE.QueryFiller.repeat(maxLength)}`);
    const rejectedQueries = [`${RouteTestServer.Sample.QueryPrefix}${longQuery}`, LORE_SUITE.ControlQuery];
    for (const query of rejectedQueries) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Get, path: `${listPath}${query}` },
        HttpStatus.BadRequest,
        RequestChecks.queryTooLongMessage(maxLength),
      );
    }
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
    const campaignId = await createCampaignId();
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
    const campaignId = await createCampaignId();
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
    const campaignId = await createCampaignId();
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

    const { firstPage, secondPage } = await shared.readTwoPages(listPath);
    assert.deepEqual(listedIds(firstPage), [active.id]);
    assert.deepEqual(listedIds(secondPage), [departed.id]);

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

  it('requires the campaign before anything else on all twelve routes', async () => {
    const campaignId = LORE_SUITE.BogusCampaignId;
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
    for (const request of requests) {
      await shared.assertErrorAnswer(request, HttpStatus.NotFound, CampaignGate.campaignNotFoundMessage(campaignId));
    }
  });

  it('reads glossary create bodies whatever the content type and rejects bad ones', async () => {
    const campaignId = await createCampaignId();
    const listPath = collectionPath(campaignId, LORE_SUITE.Segment.Glossary);
    const accepted = [
      [undefined, LORE_SUITE.Term],
      [RouteTestServer.Sample.TextMime, LORE_SUITE.OtherTerm],
    ];
    for (const [contentType, term] of accepted) {
      await shared.sendExpecting(
        {
          method: HttpMethod.Post,
          path: listPath,
          body: JSON.stringify({ term, definition: LORE_SUITE.Definition }),
          contentType,
        },
        HttpStatus.Created,
      );
    }
    await shared.assertRejectsBadBodies(HttpMethod.Post, listPath);
    await shared.assertPastLimitCloses(HttpMethod.Post, listPath, Security.MaxBodyBytes);
  });

  it('rejects unknown body keys on every route that reads a body', async () => {
    const campaignId = await createCampaignId();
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
      for (const segment of Object.values(LORE_SUITE.Segment)) {
        await shared.assertErrorAnswer(
          { method: HttpMethod.Get, path: collectionPath(encodedId, segment) },
          HttpStatus.NotFound,
          CampaignGate.campaignNotFoundMessage(decodedId),
        );
      }
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const campaignId = await createCampaignId();
    await shared.assertRedactedListFailure(
      testContext,
      shared.server.store.listGlossaryEntries.name,
      collectionPath(campaignId, LORE_SUITE.Segment.Glossary),
    );
  });

  it('answers 405 with the security headers to a wrong method on each path', async () => {
    const { Segment, BogusId, BogusCampaignId } = LORE_SUITE;
    for (const segment of Object.values(Segment)) {
      await shared.assertMethodNotAllowed(HttpMethod.Put, collectionPath(BogusCampaignId, segment));
      await shared.assertMethodNotAllowed(HttpMethod.Get, itemPath(BogusCampaignId, segment, BogusId));
    }
  });

  it('rejects bad constructor arguments', () => {
    const campaignGate = Object.freeze({});
    OptionsContract.assertRejectsBadOptions((options) => new HttpServices(options), { campaignGate });
    assert.equal(new HttpServices({ campaignGate }).campaignGate, campaignGate);
    assert.doesNotThrow(() => new LoreRoutes(new HttpServices({ campaignGate })));
    RouteTestServer.assertRequiresServices((services) => new LoreRoutes(services));
  });
});
