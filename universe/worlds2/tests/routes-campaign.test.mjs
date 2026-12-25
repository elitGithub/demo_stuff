import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { HttpServices } from '../src/http/HttpServices.mjs';
import { RequestChecks } from '../src/http/RequestChecks.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { BuilderDraftRoutes } from '../src/http/routes/BuilderDraftRoutes.mjs';
import { CampaignRoutes } from '../src/http/routes/CampaignRoutes.mjs';
import { CardEntryRules } from '../src/store/CardEntryRules.mjs';
import { CharacterTemplate } from '../src/store/CharacterTemplate.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const CAMPAIGN_SUITE = Object.freeze({
  Segment: Object.freeze({
    FromWizard: 'from-wizard',
    Bookkeeping: 'bookkeeping',
    Protocol: 'protocol',
    SaveAsWorldTemplate: 'save-as-world-template',
  }),
  Title: 'Campaign routes campaign',
  SecondTitle: 'Campaign routes second campaign',
  RenamedTitle: 'Campaign routes renamed campaign',
  TemplateName: 'Saved campaign world',
  FlakyModels: Object.freeze({ main: 'flaky/model' }),
  FlakyWarnings: Object.freeze(['The main slot model flaky/model could not be checked: HTTP 500.']),
  NotObjectValue: 'text',
  PlayerSlug: 'ayla',
  PlayerName: 'Ayla',
  CastSlug: 'bram',
  CastName: 'Bram',
  ThirdSlug: 'cora',
  ThirdName: 'Cora',
  Hair: 'red',
  Eyes: 'grey',
  Trait: 'Patient.',
  Bond: 'Old rivals.',
  AboutWithTags: '<Ayla>',
  UnknownEntryKind: 'bogus',
  MissingCharacterId: 'missing-character-id',
  BlankId: '  ',
  NumberId: 5,
  FlashbackLocation: 'Old mill',
  Padding: '  ',
  LeakedError: 'Bookkeeping failed for ',
  CompletedSeq: 3,
  WarningsKey: 'warnings',
  Label: Object.freeze({
    Campaign: 'campaign',
    Wizard: 'wizard',
    WizardPlayer: 'wizardPlayer',
    WizardCast: 'wizardCast',
    WizardLorebookEntry: 'wizardLorebookEntry',
    SaveWorldTemplate: 'saveWorldTemplate',
  }),
  Messages: Object.freeze({
    SceneIdsBeforeCreate: 'New campaign sceneState cannot reference characters before creation.',
    PlayerNotObject: 'player must be null or a plain object.',
    CastNotArray: 'cast must be an array.',
    CastItemNotObject: 'cast entries must be plain objects.',
    LorebookNotArray: 'cast member lorebookEntries must be an array.',
    LorebookItemNotObject: 'lorebookEntries items must be plain objects.',
    DirectFlashbackPatch: 'sceneState.flashback cannot be modified directly; use /flashback/start and /flashback/end.',
    ClockLocked: 'Present-day clock and sceneNumber cannot be changed while a flashback is active.',
    SceneCharacterIdInvalid: 'sceneState character IDs must be non-empty strings.',
    CharacterNotInCampaignPrefix: 'Character does not belong to campaign: ',
    PlayerCharacterIdInvalid: 'playerCharacterId must be null or a non-empty string.',
    ArchivedPlayer: 'Cannot set archived character as playerCharacterId.',
    OperationActivePrefix: 'An LLM operation is currently active for campaign ',
    OperationActiveSuffix: '.',
  }),
  TempPrefix: 'worlds-routes-campaign-test-',
  EnvApiKey: 'sk-routes-campaign-env-secret',
});

const { CampaignsPath } = RouteTestServer;

const FROM_WIZARD_PATH = `${CampaignsPath}/${CAMPAIGN_SUITE.Segment.FromWizard}`;

const PLAYER = Object.freeze({ slug: CAMPAIGN_SUITE.PlayerSlug, name: CAMPAIGN_SUITE.PlayerName });

const CAST_MEMBER = Object.freeze({ slug: CAMPAIGN_SUITE.CastSlug, name: CAMPAIGN_SUITE.CastName });

const MISSING_CHARACTER_MESSAGE =
  `${CAMPAIGN_SUITE.Messages.CharacterNotInCampaignPrefix}${CAMPAIGN_SUITE.MissingCharacterId}`;

let shared = null;

/**
 * @param {object} [serverOptions]
 * @returns {{tempPrefix: string, envApiKey: string, serverOptions: object}}
 */
function startOptions(serverOptions = {}) {
  return { tempPrefix: CAMPAIGN_SUITE.TempPrefix, envApiKey: CAMPAIGN_SUITE.EnvApiKey, serverOptions };
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function campaignPath(campaignId) {
  return `${CampaignsPath}/${campaignId}`;
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function protocolPath(campaignId) {
  return RouteTestServer.collectionPath(campaignId, CAMPAIGN_SUITE.Segment.Protocol);
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function bookkeepingPath(campaignId) {
  return RouteTestServer.collectionPath(campaignId, CAMPAIGN_SUITE.Segment.Bookkeeping);
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function saveTemplatePath(campaignId) {
  return RouteTestServer.collectionPath(campaignId, CAMPAIGN_SUITE.Segment.SaveAsWorldTemplate);
}

/**
 * @param {object} [fields]
 * @returns {object}
 */
function wizardBody(fields = {}) {
  return { title: CAMPAIGN_SUITE.Title, ...fields };
}

/**
 * @param {...object} entries
 * @returns {object}
 */
function lorebookBody(...entries) {
  return wizardBody({ cast: [{ ...CAST_MEMBER, lorebookEntries: entries }] });
}

/**
 * @param {string} campaignId
 * @param {object} [fields]
 * @param {{slug: string, name: string}} [identity]
 * @returns {object}
 * @throws {Error}
 */
function createCharacter(campaignId, fields = {}, identity = CAST_MEMBER) {
  return shared.server.store.createCharacter(campaignId, { ...identity, ...fields });
}

/**
 * @param {string} campaignId
 * @param {Array<{id: string}>} characters
 * @returns {boolean[]}
 * @throws {Error}
 */
function playerFlags(campaignId, characters) {
  return characters.map((character) => shared.server.store.getCharacter(campaignId, character.id).isPlayer);
}

describe('Campaign routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start(startOptions());
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('lists and pages the campaigns of the store', async (testContext) => {
    const running = await RouteTestServer.startForTest(testContext, startOptions());
    const first = await running.createCampaignId(CAMPAIGN_SUITE.Title);
    const second = await running.createCampaignId(CAMPAIGN_SUITE.SecondTitle);

    const listed = await running.readOk(CampaignsPath);
    assert.deepEqual(listed, JSON.parse(JSON.stringify(running.server.store.listCampaigns())));
    const { ids, nextCursor } = await running.readTwoPageIds(CampaignsPath);
    assert.deepEqual(ids.sort(), [first, second].sort());
    assert.equal(nextCursor, null);
    await running.assertRejectsBadListQuery(CampaignsPath);
  });

  it('creates a campaign and refuses bad create fields', async () => {
    const created = await shared.createCampaign({ title: CAMPAIGN_SUITE.Title });
    assert.equal(created.title, CAMPAIGN_SUITE.Title);
    assert.equal(Object.hasOwn(created, CAMPAIGN_SUITE.WarningsKey), false);
    assert.notEqual(shared.server.store.getCampaign(created.id), null);

    const { Messages } = CAMPAIGN_SUITE;
    await shared.assertRejectsUnknownKey(HttpMethod.Post, CampaignsPath, CAMPAIGN_SUITE.Label.Campaign);
    await shared.assertRejectsFields(HttpMethod.Post, CampaignsPath, [
      [wizardBody({ sceneState: CAMPAIGN_SUITE.NotObjectValue }), RequestChecks.SceneStateNotObjectMessage],
      [wizardBody({ sceneState: { presentIds: [CAMPAIGN_SUITE.MissingCharacterId] } }), Messages.SceneIdsBeforeCreate],
      [wizardBody({ sceneState: { remoteIds: [CAMPAIGN_SUITE.MissingCharacterId] } }), Messages.SceneIdsBeforeCreate],
    ]);
  });

  it('carries the model warnings on create, wizard and patch', async (testContext) => {
    const { catalog } = createFakeModelCatalog({
      answerProvider: () => new Response(null, { status: HttpStatus.ServerError }),
    });
    const running = await RouteTestServer.startForTest(testContext, startOptions({ modelCatalog: catalog }));
    const fields = wizardBody({ models: CAMPAIGN_SUITE.FlakyModels });
    const warnings = [...CAMPAIGN_SUITE.FlakyWarnings];

    const created = await running.createCampaign(fields);
    assert.deepEqual(created.warnings, warnings);
    const fromWizard = await running.createItem(FROM_WIZARD_PATH, fields);
    assert.deepEqual(fromWizard.warnings, warnings);
    const plain = await running.createCampaign(wizardBody());
    const patched = await running.patchItem(campaignPath(plain.id), { models: CAMPAIGN_SUITE.FlakyModels });
    assert.deepEqual(patched.warnings, warnings);
  });

  it('creates a solo and an ensemble campaign from the wizard', async () => {
    const solo = await shared.createItem(
      FROM_WIZARD_PATH,
      wizardBody({ campaignType: CampaignType.Solo, player: { ...PLAYER, card: { hair: CAMPAIGN_SUITE.Hair } } }),
    );
    assert.equal(solo.campaign.campaignType, CampaignType.Solo);
    assert.deepEqual(solo.characters.map((character) => character.name), [CAMPAIGN_SUITE.PlayerName]);
    assert.deepEqual(solo.characters.map((character) => character.scribeSubjectId), [null]);
    assert.equal(Object.hasOwn(solo, CAMPAIGN_SUITE.WarningsKey), false);

    const ensemble = await shared.createItem(
      FROM_WIZARD_PATH,
      wizardBody({
        campaignType: CampaignType.Ensemble,
        player: PLAYER,
        cast: [{ ...CAST_MEMBER, card: { eyes: CAMPAIGN_SUITE.Eyes } }],
      }),
    );
    assert.equal(ensemble.campaign.campaignType, CampaignType.Ensemble);
    assert.deepEqual(
      ensemble.characters.map((character) => character.name).sort(),
      [CAMPAIGN_SUITE.PlayerName, CAMPAIGN_SUITE.CastName],
    );
    for (const character of ensemble.characters) {
      assert.notEqual(character.scribeSubjectId, null, character.name);
    }
  });

  it('refuses each bad wizard field with its message', async () => {
    const { Messages, Label } = CAMPAIGN_SUITE;
    const notObject = CAMPAIGN_SUITE.NotObjectValue;
    const unknownKey = { [RouteTestServer.Sample.UnknownKey]: true };
    const { unsupportedMessage } = RouteTestServer;
    const { PinnedStyle, SceneStyle } = RouteTestServer.Text;
    const { UnknownStyle } = RouteTestServer.Sample;
    const narrator = { slug: RouteTestServer.Sample.NarratorSlug, name: CAMPAIGN_SUITE.PlayerName };
    const reservedSlug = SqliteStore.Settings.SoloMessages.ReservedNarratorSlug;
    const trait = { kind: EntryKind.Trait, text: CAMPAIGN_SUITE.Trait };
    const relationship = { kind: EntryKind.Relationship, text: CAMPAIGN_SUITE.Bond };

    await shared.assertRejectsUnknownKey(HttpMethod.Post, FROM_WIZARD_PATH, Label.Wizard);
    await shared.assertRejectsFields(HttpMethod.Post, FROM_WIZARD_PATH, [
      [wizardBody({ sceneState: notObject }), RequestChecks.SceneStateNotObjectMessage],
      [wizardBody({ sceneState: { presentIds: [CAMPAIGN_SUITE.MissingCharacterId] } }), Messages.SceneIdsBeforeCreate],
      [wizardBody({ sceneState: { remoteIds: [CAMPAIGN_SUITE.MissingCharacterId] } }), Messages.SceneIdsBeforeCreate],
      [wizardBody({ sceneState: { pinnedStyle: UnknownStyle } }), PinnedStyle],
      [wizardBody({ sceneState: { style: UnknownStyle } }), SceneStyle],
      [wizardBody({ player: notObject }), Messages.PlayerNotObject],
      [wizardBody({ player: [] }), Messages.PlayerNotObject],
      [wizardBody({ player: unknownKey }), unsupportedMessage(Label.WizardPlayer)],
      [wizardBody({ player: narrator }), reservedSlug],
      [wizardBody({ cast: notObject }), Messages.CastNotArray],
      [wizardBody({ cast: [null] }), Messages.CastItemNotObject],
      [wizardBody({ cast: [unknownKey] }), unsupportedMessage(Label.WizardCast)],
      [wizardBody({ cast: [narrator] }), reservedSlug],
      [
        wizardBody({ cast: [{ ...CAST_MEMBER, presetRelationships: notObject }] }),
        CharacterTemplate.Settings.Messages.PresetRelationshipsArray,
      ],
      [wizardBody({ cast: [{ ...CAST_MEMBER, lorebookEntries: notObject }] }), Messages.LorebookNotArray],
      [lorebookBody(notObject), Messages.LorebookItemNotObject],
      [lorebookBody(unknownKey), unsupportedMessage(Label.WizardLorebookEntry)],
      [
        lorebookBody({ kind: EntryKind.Relationship }),
        CardEntryRules.Settings.Messages.notString(CardEntryRules.Settings.TextField),
      ],
      [
        lorebookBody(relationship),
        CardEntryRules.Settings.Messages.notString(CardEntryRules.Settings.AboutField),
      ],
      [
        lorebookBody({ ...relationship, about: CAMPAIGN_SUITE.AboutWithTags }),
        CardEntryRules.Settings.Messages.hasTagChars(CardEntryRules.Settings.AboutField),
      ],
      [
        lorebookBody({ ...trait, kind: CAMPAIGN_SUITE.UnknownEntryKind }),
        SqliteStore.Settings.EntryMessages.UnknownKind,
      ],
      [lorebookBody({ kind: EntryKind.Trait }), CardEntryRules.Settings.Messages.notString(CardEntryRules.Settings.TextField)],
      [
        lorebookBody({ ...trait, about: CAMPAIGN_SUITE.PlayerName }),
        CardEntryRules.Settings.Messages.AboutOnlyForKnowledge,
      ],
    ]);
  });

  it('turns a legacy relationship lorebook entry into a preset relationship', async (testContext) => {
    const { store } = shared.server;
    const spy = testContext.mock.method(store, store.createCampaignFromWizard.name);
    const preset = Object.freeze({ toLabel: CAMPAIGN_SUITE.ThirdName, bond: CAMPAIGN_SUITE.Bond });

    const created = await shared.createItem(
      FROM_WIZARD_PATH,
      wizardBody({
        player: PLAYER,
        cast: [
          {
            ...CAST_MEMBER,
            presetRelationships: [preset],
            lorebookEntries: [
              {
                kind: EntryKind.Relationship,
                about: `${CAMPAIGN_SUITE.Padding}${CAMPAIGN_SUITE.PlayerName}${CAMPAIGN_SUITE.Padding}`,
                text: CAMPAIGN_SUITE.Bond,
              },
              { kind: EntryKind.Trait, text: CAMPAIGN_SUITE.Trait },
            ],
          },
        ],
      }),
    );

    const [{ arguments: [stored] }] = spy.mock.calls;
    const [castMember] = stored.cast;
    assert.deepEqual(castMember.lorebookEntries, [{ kind: EntryKind.Trait, text: CAMPAIGN_SUITE.Trait }]);
    assert.deepEqual(castMember.presetRelationships, [preset, {
      toLabel: CAMPAIGN_SUITE.PlayerName,
      bond: CAMPAIGN_SUITE.Bond,
      temperature: SqliteStore.Settings.EmptyText,
      visibility: WorldStateVisibility.Hidden,
      pinned: true,
      facets: [],
      milestones: [],
    }]);
    const member = created.characters.find((character) => character.name === CAMPAIGN_SUITE.CastName);
    const entries = store.listCardEntries(created.campaign.id, member.id);
    assert.deepEqual(entries.items.map((entry) => entry.kind), [EntryKind.Trait]);
  });

  it('patches a campaign and refuses each bad field with its message', async () => {
    const campaignId = await shared.createCampaignId(CAMPAIGN_SUITE.Title);
    const requestPath = campaignPath(campaignId);
    const { Messages } = CAMPAIGN_SUITE;
    const archived = createCharacter(campaignId, { archived: true });

    const patched = await shared.patchItem(requestPath, { title: CAMPAIGN_SUITE.RenamedTitle });
    assert.equal(patched.title, CAMPAIGN_SUITE.RenamedTitle);
    assert.equal(Object.hasOwn(patched, CAMPAIGN_SUITE.WarningsKey), false);

    await shared.assertRejectsFields(HttpMethod.Patch, requestPath, [
      [{ campaignType: CampaignType.Solo }, SqliteStore.Settings.SoloMessages.CampaignTypeImmutable],
      [{ sceneState: CAMPAIGN_SUITE.NotObjectValue }, RequestChecks.SceneStateNotObjectMessage],
      [{ sceneState: { pinnedStyle: RouteTestServer.Sample.UnknownStyle } }, RouteTestServer.Text.PinnedStyle],
      [{ sceneState: { style: RouteTestServer.Sample.UnknownStyle } }, RouteTestServer.Text.SceneStyle],
      [{ sceneState: { presentIds: [CAMPAIGN_SUITE.BlankId] } }, Messages.SceneCharacterIdInvalid],
      [{ sceneState: { remoteIds: [CAMPAIGN_SUITE.NumberId] } }, Messages.SceneCharacterIdInvalid],
      [{ sceneState: { remoteIds: [CAMPAIGN_SUITE.MissingCharacterId] } }, MISSING_CHARACTER_MESSAGE],
      [{ playerCharacterId: CAMPAIGN_SUITE.BlankId }, Messages.PlayerCharacterIdInvalid],
      [{ playerCharacterId: CAMPAIGN_SUITE.NumberId }, Messages.PlayerCharacterIdInvalid],
      [{ models: CAMPAIGN_SUITE.NotObjectValue }, RouteTestServer.Text.ModelsNotObject],
      [{ playerCharacterId: CAMPAIGN_SUITE.MissingCharacterId }, MISSING_CHARACTER_MESSAGE],
      [{ playerCharacterId: archived.id }, Messages.ArchivedPlayer],
    ]);
  });

  it('refuses to patch the flashback or the present-day clock during a flashback', async () => {
    const { store } = shared.server;
    const campaignId = await shared.createCampaignId(CAMPAIGN_SUITE.Title);
    const povCharacter = createCharacter(campaignId);
    const { campaign } = store.startFlashback({
      campaignId,
      mode: FlashbackMode.Told,
      povCharacterId: povCharacter.id,
      povName: povCharacter.name,
      location: CAMPAIGN_SUITE.FlashbackLocation,
    });
    const requestPath = campaignPath(campaignId);

    await shared.assertRejectsFields(HttpMethod.Patch, requestPath, [
      [{ sceneState: { flashback: null } }, CAMPAIGN_SUITE.Messages.DirectFlashbackPatch],
    ]);
    await shared.assertErrorAnswer(
      {
        method: HttpMethod.Patch,
        path: requestPath,
        body: JSON.stringify({ sceneState: { day: campaign.sceneState.day + RouteTestServer.Sample.One } }),
      },
      HttpStatus.Conflict,
      CAMPAIGN_SUITE.Messages.ClockLocked,
    );

    const { flashback, timeLabel } = campaign.sceneState;
    const unchanged = await shared.patchItem(requestPath, { sceneState: { flashback } });
    assert.deepEqual(unchanged.sceneState.flashback, JSON.parse(JSON.stringify(flashback)));
    const relabelled = await shared.patchItem(requestPath, {
      sceneState: { timeLabel: `${CAMPAIGN_SUITE.Padding}${timeLabel.toUpperCase()}${CAMPAIGN_SUITE.Padding}` },
    });
    assert.equal(relabelled.sceneState.timeLabel, timeLabel);
  });

  it('moves the player flag with the player character and clears it', async () => {
    const campaignId = await shared.createCampaignId(CAMPAIGN_SUITE.Title);
    const requestPath = campaignPath(campaignId);
    const previous = createCharacter(campaignId, { isPlayer: true }, PLAYER);
    const next = createCharacter(campaignId);
    const third = createCharacter(
      campaignId,
      {},
      { slug: CAMPAIGN_SUITE.ThirdSlug, name: CAMPAIGN_SUITE.ThirdName },
    );

    const moved = await shared.patchItem(requestPath, { playerCharacterId: next.id });
    assert.equal(moved.playerCharacterId, next.id);
    assert.deepEqual(playerFlags(campaignId, [previous, next, third]), [false, true, false]);

    const cleared = await shared.patchItem(requestPath, { playerCharacterId: null });
    assert.equal(cleared.playerCharacterId, null);
    assert.deepEqual(playerFlags(campaignId, [previous, next, third]), [false, false, false]);
  });

  it('reads the patch body before it requires the campaign', async () => {
    const campaignId = RouteTestServer.Sample.BogusCampaignId;
    const requestPath = campaignPath(campaignId);

    await shared.assertErrorAnswer(
      { method: HttpMethod.Patch, path: requestPath, body: RouteTestServer.Sample.MalformedBody },
      HttpStatus.BadRequest,
      RouteTestServer.Text.Malformed,
    );
    await shared.assertCampaignNotFound(
      [{ method: HttpMethod.Patch, path: requestPath, body: RouteTestServer.Sample.EmptyObjectBody }],
      campaignId,
    );
  });

  it('deletes a campaign once', async () => {
    const campaignId = await shared.createCampaignId(CAMPAIGN_SUITE.Title);
    const request = { method: HttpMethod.Delete, path: campaignPath(campaignId) };

    assert.deepEqual(await shared.sendExpecting(request, HttpStatus.Ok), { deleted: true });

    assert.equal(shared.server.store.getCampaign(campaignId), null);
    await shared.assertCampaignNotFound([request], campaignId);
  });

  it('refuses to delete or move a campaign while a turn is in flight', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, startOptions());
    const campaignId = await running.createCampaignId(CAMPAIGN_SUITE.Title);
    const requestPath = campaignPath(campaignId);
    await running.holdTurn(campaignId);

    await running.assertBusy([
      { method: HttpMethod.Delete, path: requestPath },
      { method: HttpMethod.Patch, path: requestPath, body: JSON.stringify({ sceneState: {} }) },
      { method: HttpMethod.Patch, path: requestPath, body: JSON.stringify({ playerCharacterId: null }) },
      { method: HttpMethod.Patch, path: requestPath, body: JSON.stringify({ encounterConfig: {} }) },
      { method: HttpMethod.Patch, path: requestPath, body: JSON.stringify({ encounterNpcPresence: [] }) },
    ]);
    const renamed = await running.patchItem(requestPath, { title: CAMPAIGN_SUITE.RenamedTitle });
    assert.equal(renamed.title, CAMPAIGN_SUITE.RenamedTitle);
  });

  it('refuses to delete a campaign while another operation holds it', async (testContext) => {
    const { Messages } = CAMPAIGN_SUITE;
    const running = await RouteTestServer.startHeldForTest(testContext, startOptions());
    const campaignId = await running.createCampaignId(CAMPAIGN_SUITE.Title);
    const finishOperation = await running.holdSharedOperation(campaignId);

    await running.assertErrorAnswer(
      { method: HttpMethod.Delete, path: campaignPath(campaignId) },
      HttpStatus.Conflict,
      `${Messages.OperationActivePrefix}${campaignId}${Messages.OperationActiveSuffix}`,
    );
    await finishOperation();
    assert.notEqual(running.server.store.getCampaign(campaignId), null);
  });

  it('answers the bookkeeping status without a rate limit bucket', async () => {
    const campaignId = await shared.createCampaignId(CAMPAIGN_SUITE.Title);
    const { buckets } = shared.rateLimiter;
    const beforeStatus = buckets.length;

    const status = await shared.readOk(bookkeepingPath(campaignId));

    assert.deepEqual(status, { pending: false, lastCompletedSeq: RouteTestServer.Sample.Zero, lastError: null });
    assert.deepEqual(buckets.slice(beforeStatus), []);
    await shared.readOk(protocolPath(campaignId));
    assert.deepEqual(buckets.slice(beforeStatus), [RouteBucket.Api]);
  });

  it('redacts the last bookkeeping error', async (testContext) => {
    const campaignId = await shared.createCampaignId(CAMPAIGN_SUITE.Title);
    testContext.mock.method(TurnEngine.prototype, TurnEngine.prototype.getBookkeepingStatus.name, () => ({
      pending: RouteTestServer.Sample.One,
      lastCompletedSeq: CAMPAIGN_SUITE.CompletedSeq,
      lastError: `${CAMPAIGN_SUITE.LeakedError}${CAMPAIGN_SUITE.EnvApiKey}`,
    }));

    const status = await shared.readOk(bookkeepingPath(campaignId));

    assert.deepEqual(status, {
      pending: true,
      lastCompletedSeq: CAMPAIGN_SUITE.CompletedSeq,
      lastError: `${CAMPAIGN_SUITE.LeakedError}${RouteTestServer.Text.Redacted}`,
    });
  });

  it('answers the protocol of a campaign', async () => {
    const { store } = shared.server;
    const campaignId = await shared.createCampaignId(CAMPAIGN_SUITE.Title);

    const protocol = await shared.readOk(protocolPath(campaignId));

    assert.ok(protocol.groups.length > RouteTestServer.Sample.Zero);
    assert.deepEqual(protocol.sceneStyles, store.getCampaignSceneStyles(campaignId));
    assert.deepEqual(protocol.customizedStyles, store.listCampaignCustomizedSceneStyles(campaignId));
  });

  it('saves a campaign as a world template', async () => {
    const campaignId = await shared.createCampaignId(CAMPAIGN_SUITE.Title);
    const requestPath = saveTemplatePath(campaignId);

    const { template } = await shared.createItem(requestPath, { name: CAMPAIGN_SUITE.TemplateName });

    assert.equal(template.name, CAMPAIGN_SUITE.TemplateName);
    assert.notEqual(shared.server.store.getWorldTemplate(template.id), null);
    await shared.assertRejectsUnknownKey(HttpMethod.Post, requestPath, CAMPAIGN_SUITE.Label.SaveWorldTemplate);
  });

  it('requires the campaign on the four routes under it that read or save', async () => {
    const campaignId = RouteTestServer.Sample.BogusCampaignId;
    await shared.assertCampaignNotFound(
      [
        { method: HttpMethod.Delete, path: campaignPath(campaignId) },
        { method: HttpMethod.Get, path: bookkeepingPath(campaignId) },
        { method: HttpMethod.Get, path: protocolPath(campaignId) },
        { method: HttpMethod.Post, path: saveTemplatePath(campaignId), body: RouteTestServer.Sample.MalformedBody },
      ],
      campaignId,
    );
  });

  it('keeps the from-wizard path apart from a campaign id', async () => {
    const segment = CAMPAIGN_SUITE.Segment.FromWizard;
    const campaignId = await shared.createCampaignId(CAMPAIGN_SUITE.Title);

    await shared.assertMethodNotAllowed(
      HttpMethod.Patch,
      FROM_WIZARD_PATH,
      RouteTestServer.Sample.EmptyObjectBody,
    );
    await shared.assertMethodNotAllowed(HttpMethod.Get, campaignPath(campaignId));
    await shared.assertCampaignNotFound([{ method: HttpMethod.Get, path: protocolPath(segment) }], segment);
  });

  it('reads bodies whatever the content type and rejects bad ones', async () => {
    const campaignId = await shared.createCampaignId(CAMPAIGN_SUITE.Title);

    await shared.assertCreatesWithoutJsonType(CampaignsPath, JSON.stringify(wizardBody()));
    await shared.assertRejectsBadBodies(HttpMethod.Post, CampaignsPath);
    await shared.assertRejectsBadBodies(HttpMethod.Post, FROM_WIZARD_PATH);
    await shared.assertRejectsBadBodies(HttpMethod.Patch, campaignPath(campaignId));
    await shared.assertPastLimitCloses(HttpMethod.Post, CampaignsPath, Security.MaxBodyBytes);
    await shared.assertPastLimitCloses(HttpMethod.Post, FROM_WIZARD_PATH, BuilderDraftRoutes.MaxBodyBytes);
  });

  it('decodes encoded campaign ids', async () => {
    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      const body = RouteTestServer.Sample.EmptyObjectBody;
      await shared.assertCampaignNotFound(
        [
          { method: HttpMethod.Patch, path: campaignPath(encodedId), body },
          { method: HttpMethod.Get, path: protocolPath(encodedId) },
          { method: HttpMethod.Post, path: saveTemplatePath(encodedId), body },
        ],
        decodedId,
      );
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    await shared.assertRedactedListFailure(testContext, shared.server.store.listCampaigns.name, CampaignsPath);
  });

  it('answers 405 with the security headers to a wrong method on each path', async () => {
    const { BogusCampaignId } = RouteTestServer.Sample;
    const paths = [
      CampaignsPath,
      FROM_WIZARD_PATH,
      campaignPath(BogusCampaignId),
      bookkeepingPath(BogusCampaignId),
      protocolPath(BogusCampaignId),
      saveTemplatePath(BogusCampaignId),
    ];
    await shared.assertMethodNotAllowedOnEach(HttpMethod.Put, paths);
  });

  it('rejects bad constructor arguments', () => {
    const added = Object.freeze({
      scribeService: Object.freeze({}),
      bookSync: Object.freeze({}),
      turnEngine: Object.freeze({}),
      secretRedactor: Object.freeze({}),
    });
    OptionsContract.assertRejectsBadOptions((options) => new HttpServices(options), added);
    const services = new HttpServices(added);
    for (const [name, value] of Object.entries(added)) {
      assert.equal(services[name], value, name);
    }
    assert.doesNotThrow(() => new CampaignRoutes(services));
    RouteTestServer.assertRequiresServices((candidate) => new CampaignRoutes(candidate));
  });
});
