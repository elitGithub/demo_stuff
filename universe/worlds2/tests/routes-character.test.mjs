import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { HttpServices } from '../src/http/HttpServices.mjs';
import { ModelChecks } from '../src/http/ModelChecks.mjs';
import { RequestChecks } from '../src/http/RequestChecks.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { CharacterRoutes } from '../src/http/routes/CharacterRoutes.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { EntryState } from '../src/store/enums/EntryState.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const CHARACTER_SUITE = Object.freeze({
  Segment: Object.freeze({
    Characters: 'characters',
    Entries: 'entries',
    History: 'history',
    Retire: 'retire',
    Restore: 'restore',
    Keep: 'keep',
    SaveToLibrary: 'save-to-library',
    Unknown: 'unknown',
  }),
  CampaignTitle: 'Character routes campaign',
  DuplicateNamePrefix: 'A character named ',
  DuplicateNameJoin: ' already exists in ',
  DuplicateNameSuffix: '.',
  OtherCampaignTitle: 'Character routes other campaign',
  Name: 'Vessa',
  Slug: 'vessa',
  OtherName: 'Orlen',
  OtherSlug: 'orlen',
  ThirdName: 'Maren',
  ThirdSlug: 'maren',
  RevisedName: 'Vessa Revised',
  BogusId: 'missing-character-id',
  BogusEntryId: 'missing-entry-id',
  HiddenFeature: 'A scar below the collar.',
  EntryText: 'Wants the harbour back.',
  RevisedEntryText: 'Wants the harbour burned.',
  RetiredQuery: '?state=retired',
  IncludeQueryPrefix: '?includeArchived=',
  InvalidInclude: 'maybe',
  InvalidIncludeAndLimitQuery: '?includeArchived=maybe&limit=0',
  ZeroLimitAndSuffix: '?limit=0&q=',
  QueryFiller: 'a',
  ControlQuery: '?q=%01',
  InvalidModel: "bad id'/x",
  TemplateLabel: 'Saved from the campaign',
  NotBoolean: 'yes',
  NotString: 5,
  Label: Object.freeze({
    Character: 'character',
    Entry: 'entry',
    SaveCharacterTemplate: 'saveCharacterTemplate',
  }),
  CreateOnlyKey: 'sourceTemplateId',
  NotFoundPrefix: 'Character not found: ',
  AvatarNotFoundPrefix: 'Avatar not found for character: ',
  IncludeMessage: 'includeArchived must be true or false.',
  ArchivedPlayerMessage: 'Archived character cannot be marked as active player.',
  IsPlayerMessage: 'isPlayer must be a boolean.',
  ArchivedMessage: 'archived must be a boolean.',
  RefusalPrefix: 'Not saved: ',
  RefusalMiddle: "'s model override '",
  RefusalSuffix: "' is not a valid OpenRouter model ID.",
  NewCharacterName: 'The new character',
  WarningMiddle: "'s model override ",
  TempPrefix: 'worlds-routes-character-test-',
  EnvApiKey: 'sk-routes-character-env-secret',
});

const { collectionPath, itemPath, listedIds } = RouteTestServer;

let shared = null;

/**
 * @param {object} [serverOptions]
 * @returns {{tempPrefix: string, envApiKey: string, serverOptions: object}}
 */
function startOptions(serverOptions = {}) {
  return { tempPrefix: CHARACTER_SUITE.TempPrefix, envApiKey: CHARACTER_SUITE.EnvApiKey, serverOptions };
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function charactersPath(campaignId) {
  return collectionPath(campaignId, CHARACTER_SUITE.Segment.Characters);
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {string}
 */
function characterPath(campaignId, characterId) {
  return itemPath(campaignId, CHARACTER_SUITE.Segment.Characters, characterId);
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {string}
 */
function entriesPath(campaignId, characterId) {
  return `${characterPath(campaignId, characterId)}/${CHARACTER_SUITE.Segment.Entries}`;
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @param {string} entryId
 * @returns {string}
 */
function entryPath(campaignId, characterId, entryId) {
  return `${entriesPath(campaignId, characterId)}/${entryId}`;
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @param {string} entryId
 * @returns {string}
 */
function historyPath(campaignId, characterId, entryId) {
  return `${entryPath(campaignId, characterId, entryId)}/${CHARACTER_SUITE.Segment.History}`;
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @param {string} entryId
 * @returns {string[]}
 */
function decisionPaths(campaignId, characterId, entryId) {
  const { Retire, Restore, Keep } = CHARACTER_SUITE.Segment;
  return [Retire, Restore, Keep].map((decision) => `${entryPath(campaignId, characterId, entryId)}/${decision}`);
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {string}
 */
function avatarPath(campaignId, characterId) {
  return `${characterPath(campaignId, characterId)}${RouteTestServer.Sample.AvatarSuffix}`;
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {string}
 */
function generatePath(campaignId, characterId) {
  return `${avatarPath(campaignId, characterId)}${RouteTestServer.Sample.GenerateSuffix}`;
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {string}
 */
function saveToLibraryPath(campaignId, characterId) {
  return `${characterPath(campaignId, characterId)}/${CHARACTER_SUITE.Segment.SaveToLibrary}`;
}

/**
 * @param {string} campaignId
 * @param {object} [fields]
 * @param {RouteTestServer} [target]
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createCharacter(campaignId, fields = {}, target = shared) {
  return await target.createItem(charactersPath(campaignId), {
    slug: CHARACTER_SUITE.Slug,
    name: CHARACTER_SUITE.Name,
    ...fields,
  });
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @param {RouteTestServer} [target]
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createEntry(campaignId, characterId, target = shared) {
  return await target.createItem(entriesPath(campaignId, characterId), {
    kind: EntryKind.Want,
    text: CHARACTER_SUITE.EntryText,
  });
}

/**
 * @param {object} card
 * @returns {Promise<{campaignId: string, knownHiddenFeatureCharacterIds: string[]}>}
 * @throws {Error}
 */
async function plantSubject(card) {
  const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
  const subject = shared.server.store.createCharacter(campaignId, {
    slug: CHARACTER_SUITE.Slug,
    name: CHARACTER_SUITE.Name,
    card,
  });
  return { campaignId, knownHiddenFeatureCharacterIds: [subject.id] };
}

/**
 * @returns {Promise<{campaignId: string, id: string, entry: object}>}
 * @throws {Error}
 */
async function createCharacterWithEntry() {
  const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
  const { id } = await createCharacter(campaignId);
  const entry = await createEntry(campaignId, id);
  return { campaignId, id, entry };
}

/**
 * @param {string} requestPath
 * @param {string} characterId
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertAvatarMissing(requestPath, characterId) {
  await shared.assertErrorAnswer(
    { method: HttpMethod.Get, path: requestPath },
    HttpStatus.NotFound,
    `${CHARACTER_SUITE.AvatarNotFoundPrefix}${characterId}`,
  );
}

/**
 * @param {string} characterId
 * @returns {string}
 */
function notFoundMessage(characterId) {
  return `${CHARACTER_SUITE.NotFoundPrefix}${characterId}`;
}

/**
 * @param {string} name
 * @returns {string}
 */
function refusalMessage(name) {
  const suite = CHARACTER_SUITE;
  return `${suite.RefusalPrefix}${name}${suite.RefusalMiddle}${suite.InvalidModel}${suite.RefusalSuffix}`;
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function characterRequests(campaignId, characterId) {
  const body = RouteTestServer.Sample.MalformedBody;
  return [
    { method: HttpMethod.Get, path: characterPath(campaignId, characterId) },
    { method: HttpMethod.Patch, path: characterPath(campaignId, characterId), body },
    { method: HttpMethod.Delete, path: characterPath(campaignId, characterId) },
    { method: HttpMethod.Get, path: avatarPath(campaignId, characterId) },
    { method: HttpMethod.Put, path: avatarPath(campaignId, characterId), body },
    { method: HttpMethod.Delete, path: avatarPath(campaignId, characterId) },
    { method: HttpMethod.Post, path: generatePath(campaignId, characterId), body },
    { method: HttpMethod.Post, path: saveToLibraryPath(campaignId, characterId), body },
  ];
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @param {string} entryId
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function entryItemRequests(campaignId, characterId, entryId) {
  const body = RouteTestServer.Sample.MalformedBody;
  return [
    { method: HttpMethod.Patch, path: entryPath(campaignId, characterId, entryId), body },
    { method: HttpMethod.Get, path: historyPath(campaignId, characterId, entryId) },
    ...decisionPaths(campaignId, characterId, entryId).map((path) => ({ method: HttpMethod.Post, path, body })),
  ];
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @param {string} entryId
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function entryRequests(campaignId, characterId, entryId) {
  return [
    { method: HttpMethod.Get, path: entriesPath(campaignId, characterId) },
    { method: HttpMethod.Post, path: entriesPath(campaignId, characterId), body: RouteTestServer.Sample.MalformedBody },
    ...entryItemRequests(campaignId, characterId, entryId),
  ];
}

describe('Character routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start(startOptions());
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('creates, lists, reads, patches and deletes a character', async () => {
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);

    const created = await createCharacter(campaignId);
    assert.equal(created.name, CHARACTER_SUITE.Name);
    assert.deepEqual(created.bookHints, {});
    assert.deepEqual(created.warnings, []);
    assert.deepEqual(listedIds(await shared.readOk(charactersPath(campaignId))), [created.id]);
    const requestPath = characterPath(campaignId, created.id);
    const read = await shared.readOk(requestPath);
    assert.equal(read.id, created.id);
    assert.deepEqual(read.bookHints, {});

    const patched = await shared.patchItem(requestPath, { name: CHARACTER_SUITE.RevisedName });
    assert.equal(patched.name, CHARACTER_SUITE.RevisedName);
    assert.deepEqual(patched.warnings, []);

    const deleted = await shared.sendExpecting({ method: HttpMethod.Delete, path: requestPath }, HttpStatus.Ok);
    assert.deepEqual(deleted, { deleted: true });
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: requestPath },
      HttpStatus.NotFound,
      notFoundMessage(created.id),
    );
  });

  it('filters, validates and pages the character list', async () => {
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const listPath = charactersPath(campaignId);
    const first = await createCharacter(campaignId);
    const second = await createCharacter(campaignId, {
      slug: CHARACTER_SUITE.OtherSlug,
      name: CHARACTER_SUITE.OtherName,
    });
    const archived = await createCharacter(campaignId, {
      slug: CHARACTER_SUITE.ThirdSlug,
      name: CHARACTER_SUITE.ThirdName,
      archived: true,
    });
    const includePath = `${listPath}${CHARACTER_SUITE.IncludeQueryPrefix}`;
    const liveIds = [first.id, second.id].sort();

    for (const requestPath of [listPath, `${includePath}${RequestChecks.FalseText}`]) {
      assert.deepEqual(listedIds(await shared.readOk(requestPath)).sort(), liveIds, requestPath);
    }
    assert.deepEqual(
      listedIds(await shared.readOk(`${includePath}${RequestChecks.TrueText}`)).sort(),
      [first.id, second.id, archived.id].sort(),
    );
    const { ids: pagedIds } = await shared.readTwoPageIds(listPath);
    assert.deepEqual(pagedIds.sort(), liveIds);

    const maxLength = SqliteStore.Settings.MaxCharacterQueryLength;
    const longQuery = CHARACTER_SUITE.QueryFiller.repeat(maxLength + RouteTestServer.Sample.One);
    await shared.assertRejectsBadListQuery(listPath);
    await shared.readOk(
      `${listPath}${RouteTestServer.Sample.QueryPrefix}${CHARACTER_SUITE.QueryFiller.repeat(maxLength)}`,
    );
    await shared.assertRejectsQueries(listPath, [
      [`${CHARACTER_SUITE.IncludeQueryPrefix}${CHARACTER_SUITE.InvalidInclude}`, CHARACTER_SUITE.IncludeMessage],
      [CHARACTER_SUITE.InvalidIncludeAndLimitQuery, CHARACTER_SUITE.IncludeMessage],
      [`${RouteTestServer.Sample.QueryPrefix}${longQuery}`, RequestChecks.queryTooLongMessage(maxLength)],
      [CHARACTER_SUITE.ControlQuery, RequestChecks.queryTooLongMessage(maxLength)],
      [`${CHARACTER_SUITE.ZeroLimitAndSuffix}${longQuery}`, RouteTestServer.Text.Limit],
    ]);
  });

  it('refuses each bad create field in the order the checks run', async () => {
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const listPath = charactersPath(campaignId);
    const identity = { slug: CHARACTER_SUITE.Slug, name: CHARACTER_SUITE.Name };
    const reservedSlug = SqliteStore.Settings.SoloMessages.ReservedNarratorSlug;
    const archivedPlayer = { isPlayer: true, archived: true };

    await shared.assertRejectsUnknownKey(HttpMethod.Post, listPath, CHARACTER_SUITE.Label.Character);
    await shared.assertRejectsFields(HttpMethod.Post, listPath, [
      [{ ...identity, ...archivedPlayer, slug: RouteTestServer.Sample.NarratorSlug }, reservedSlug],
      [
        { ...identity, ...archivedPlayer, modelOverride: CHARACTER_SUITE.NotString },
        CHARACTER_SUITE.ArchivedPlayerMessage,
      ],
      [{ ...identity, modelOverride: CHARACTER_SUITE.NotString }, ModelChecks.InvalidOverrideMessage],
      [{ ...identity, modelOverride: CHARACTER_SUITE.InvalidModel }, refusalMessage(CHARACTER_SUITE.Name)],
      [{ modelOverride: CHARACTER_SUITE.InvalidModel }, refusalMessage(CHARACTER_SUITE.NewCharacterName)],
    ]);
    assert.deepEqual(listedIds(await shared.readOk(listPath)), []);

    const { id } = await createCharacter(campaignId);
    const { DuplicateNamePrefix, DuplicateNameJoin, DuplicateNameSuffix } = CHARACTER_SUITE;
    await shared.assertErrorAnswer(
      {
        method: HttpMethod.Post,
        path: listPath,
        body: JSON.stringify({ slug: CHARACTER_SUITE.OtherSlug, name: CHARACTER_SUITE.Name }),
      },
      HttpStatus.Conflict,
      `${DuplicateNamePrefix}${CHARACTER_SUITE.Name}${DuplicateNameJoin}${CHARACTER_SUITE.CampaignTitle}${DuplicateNameSuffix}`,
    );
    assert.deepEqual(listedIds(await shared.readOk(listPath)), [id]);
  });

  it('refuses each bad patch field in the order the checks run', async () => {
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const { id } = await createCharacter(campaignId);
    const requestPath = characterPath(campaignId, id);
    const archived = await createCharacter(campaignId, {
      slug: CHARACTER_SUITE.OtherSlug,
      name: CHARACTER_SUITE.OtherName,
      archived: true,
    });
    const reservedSlug = SqliteStore.Settings.SoloMessages.ReservedNarratorSlug;

    await shared.assertRejectsUnknownKey(HttpMethod.Patch, requestPath, CHARACTER_SUITE.Label.Character);
    await shared.assertRejectsUnknownKey(
      HttpMethod.Patch,
      requestPath,
      CHARACTER_SUITE.Label.Character,
      CHARACTER_SUITE.CreateOnlyKey,
    );
    await shared.assertRejectsFields(HttpMethod.Patch, requestPath, [
      [{ slug: RouteTestServer.Sample.NarratorSlug, isPlayer: CHARACTER_SUITE.NotBoolean }, reservedSlug],
      [
        { isPlayer: CHARACTER_SUITE.NotBoolean, archived: CHARACTER_SUITE.NotBoolean },
        CHARACTER_SUITE.IsPlayerMessage,
      ],
      [
        { archived: CHARACTER_SUITE.NotBoolean, modelOverride: CHARACTER_SUITE.NotString },
        CHARACTER_SUITE.ArchivedMessage,
      ],
      [{ modelOverride: CHARACTER_SUITE.NotString }, ModelChecks.InvalidOverrideMessage],
      [{ modelOverride: CHARACTER_SUITE.InvalidModel }, refusalMessage(CHARACTER_SUITE.Name)],
      [{ isPlayer: true, archived: true }, CHARACTER_SUITE.ArchivedPlayerMessage],
    ]);
    await shared.assertRejectsFields(HttpMethod.Patch, characterPath(campaignId, archived.id), [
      [{ isPlayer: true }, CHARACTER_SUITE.ArchivedPlayerMessage],
    ]);
  });

  it('carries the model warnings on create and patch', async (testContext) => {
    const running = await RouteTestServer.startFlakyCatalogForTest(testContext, startOptions());
    const campaignId = await running.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const { FlakyModel, FlakyWarningSuffix } = RouteTestServer.Sample;
    const warnings = [`${CHARACTER_SUITE.Name}${CHARACTER_SUITE.WarningMiddle}${FlakyModel}${FlakyWarningSuffix}`];

    const created = await createCharacter(campaignId, { modelOverride: FlakyModel }, running);
    assert.deepEqual(created.warnings, warnings);
    const requestPath = characterPath(campaignId, created.id);
    await running.patchItem(requestPath, { modelOverride: null });
    const patched = await running.patchItem(requestPath, { modelOverride: FlakyModel });
    assert.deepEqual(patched.warnings, warnings);
  });

  it('moves and clears the player flag', async () => {
    const { store } = shared.server;
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const first = await createCharacter(campaignId, { isPlayer: true });
    assert.equal(store.getCampaign(campaignId).playerCharacterId, first.id);

    const second = await createCharacter(campaignId, {
      slug: CHARACTER_SUITE.OtherSlug,
      name: CHARACTER_SUITE.OtherName,
      isPlayer: true,
    });
    assert.equal(store.getCampaign(campaignId).playerCharacterId, second.id);
    assert.deepEqual(shared.playerFlags(campaignId, [first, second]), [false, true]);

    await shared.patchItem(characterPath(campaignId, first.id), { isPlayer: true });
    assert.equal(store.getCampaign(campaignId).playerCharacterId, first.id);
    assert.deepEqual(shared.playerFlags(campaignId, [first, second]), [true, false]);

    await shared.patchItem(characterPath(campaignId, first.id), { isPlayer: false });
    assert.equal(store.getCampaign(campaignId).playerCharacterId, null);
    assert.deepEqual(shared.playerFlags(campaignId, [first, second]), [false, false]);

    await shared.patchItem(characterPath(campaignId, second.id), { isPlayer: true });
    const archived = await shared.patchItem(characterPath(campaignId, second.id), { archived: true });
    assert.equal(archived.isPlayer, false);
    assert.equal(store.getCampaign(campaignId).playerCharacterId, null);
  });

  it('files a subject for a new knower of a hidden feature only', async () => {
    const { store } = shared.server;
    const knowerIdentity = { slug: CHARACTER_SUITE.OtherSlug, name: CHARACTER_SUITE.OtherName };
    const cases = [
      [{ hiddenFeatures: CHARACTER_SUITE.HiddenFeature }, true],
      [{}, false],
    ];
    for (const [card, isFiled] of cases) {
      const createdIn = await plantSubject(card);
      const created = await createCharacter(createdIn.campaignId, {
        ...knowerIdentity,
        knownHiddenFeatureCharacterIds: createdIn.knownHiddenFeatureCharacterIds,
      });
      assert.equal(created.scribeSubjectId !== null, isFiled);

      const patchedIn = await plantSubject(card);
      const knower = store.createCharacter(patchedIn.campaignId, knowerIdentity);
      const patched = await shared.patchItem(characterPath(patchedIn.campaignId, knower.id), {
        knownHiddenFeatureCharacterIds: patchedIn.knownHiddenFeatureCharacterIds,
      });
      assert.equal(patched.scribeSubjectId !== null, isFiled);
    }
  });

  it('creates, lists, edits, retires, restores and keeps an entry', async () => {
    const { campaignId, id, entry } = await createCharacterWithEntry();

    assert.deepEqual(listedIds(await shared.readOk(entriesPath(campaignId, id))), [entry.id]);
    const edited = await shared.patchItem(entryPath(campaignId, id, entry.id), {
      text: CHARACTER_SUITE.RevisedEntryText,
    });
    assert.equal(edited.text, CHARACTER_SUITE.RevisedEntryText);
    assert.deepEqual(listedIds(await shared.readOk(historyPath(campaignId, id, edited.id))), [entry.id]);
    await shared.assertRejectsBadListQuery(entriesPath(campaignId, id));
    await shared.assertRejectsBadListQuery(historyPath(campaignId, id, edited.id));

    const [retirePath, restorePath, keepPath] = decisionPaths(campaignId, id, edited.id);
    const decisions = [
      [retirePath, EntryState.Retired],
      [restorePath, EntryState.Current],
      [keepPath, EntryState.Current],
    ];
    for (const [requestPath, state] of decisions) {
      const decided = await shared.sendExpecting(
        { method: HttpMethod.Post, path: requestPath, body: RouteTestServer.Sample.EmptyBody },
        HttpStatus.Ok,
      );
      assert.equal(decided.id, edited.id, requestPath);
      assert.equal(decided.state, state, requestPath);
      if (state === EntryState.Retired) {
        const retired = await shared.readOk(`${entriesPath(campaignId, id)}${CHARACTER_SUITE.RetiredQuery}`);
        assert.ok(listedIds(retired).includes(edited.id));
      }
    }
  });

  it('answers not found for an unknown or foreign character and entry', async () => {
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const otherCampaignId = await shared.createCampaignId(CHARACTER_SUITE.OtherCampaignTitle);
    const { id } = await createCharacter(campaignId);
    const { id: otherId } = await createCharacter(otherCampaignId);
    const entry = await createEntry(campaignId, id);
    const { BogusId, BogusEntryId } = CHARACTER_SUITE;

    for (const characterId of [BogusId, otherId]) {
      for (const request of characterRequests(campaignId, characterId)) {
        await shared.assertErrorAnswer(request, HttpStatus.NotFound, notFoundMessage(characterId));
      }
      for (const request of entryRequests(campaignId, characterId, entry.id)) {
        await shared.assertErrorAnswer(request, HttpStatus.NotFound, RequestChecks.NotFoundMessage);
      }
    }
    const foreignEntryRequests = [
      ...entryItemRequests(campaignId, id, BogusEntryId),
      ...entryItemRequests(otherCampaignId, otherId, entry.id),
    ];
    for (const request of foreignEntryRequests) {
      await shared.assertErrorAnswer(request, HttpStatus.NotFound, RequestChecks.NotFoundMessage);
    }
    await assertAvatarMissing(avatarPath(campaignId, id), id);
  });

  it('requires the campaign before anything else on every route', async () => {
    const campaignId = RouteTestServer.Sample.BogusCampaignId;
    const { BogusId, BogusEntryId } = CHARACTER_SUITE;
    await shared.assertCampaignNotFound(
      [
        { method: HttpMethod.Get, path: charactersPath(campaignId) },
        { method: HttpMethod.Post, path: charactersPath(campaignId), body: RouteTestServer.Sample.MalformedBody },
        ...characterRequests(campaignId, BogusId),
        ...entryRequests(campaignId, BogusId, BogusEntryId),
      ],
      campaignId,
    );
  });

  it('uploads, serves, revalidates and deletes an avatar', async () => {
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const { id } = await createCharacter(campaignId);
    const requestPath = avatarPath(campaignId, id);
    const { AvatarBodyLimitBytes } = RouteTestServer.Sample;

    const uploaded = await shared.sendExpecting(
      {
        method: HttpMethod.Put,
        path: requestPath,
        body: RouteTestServer.paddedBody(AvatarBodyLimitBytes, RouteTestServer.avatarUploadBody()),
      },
      HttpStatus.Ok,
    );
    assert.equal(uploaded.character.id, id);
    await shared.assertServesAvatar(requestPath, uploaded.character.avatarUpdatedAt);
    await shared.assertPastLimitCloses(HttpMethod.Put, requestPath, AvatarBodyLimitBytes);

    const removed = await shared.sendExpecting({ method: HttpMethod.Delete, path: requestPath }, HttpStatus.Ok);
    assert.equal(removed.character.id, id);
    await assertAvatarMissing(requestPath, id);
  });

  it('generates an avatar in the llm bucket for the campaign', async (testContext) => {
    const recordedOptions = [];
    const running = await RouteTestServer.startForTest(
      testContext,
      startOptions({ client: RouteTestServer.imageClient(recordedOptions) }),
    );
    const campaignId = await running.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const { id } = await createCharacter(campaignId, {}, running);

    const options = await running.assertGeneratesAvatar(generatePath(campaignId, id), recordedOptions);

    assert.equal(options.campaignId, campaignId);
    assert.equal(options.logContext.characterName, CHARACTER_SUITE.Name);
    assert.equal(options.logContext.campaignTitle, CHARACTER_SUITE.CampaignTitle);
  });

  it('saves a character to the library', async () => {
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const { id } = await createCharacter(campaignId);
    const requestPath = saveToLibraryPath(campaignId, id);

    const { characterTemplate } = await shared.createItem(requestPath, { label: CHARACTER_SUITE.TemplateLabel });
    assert.equal(characterTemplate.label, CHARACTER_SUITE.TemplateLabel);
    assert.equal(characterTemplate.name, CHARACTER_SUITE.Name);
    await shared.sendExpecting(
      { method: HttpMethod.Post, path: requestPath, body: RouteTestServer.Sample.EmptyBody },
      HttpStatus.Created,
    );
    await shared.assertRejectsUnknownKey(HttpMethod.Post, requestPath, CHARACTER_SUITE.Label.SaveCharacterTemplate);
  });

  it('refuses the character and entry writes while a turn is in flight', async (testContext) => {
    const { Label } = CHARACTER_SUITE;
    const running = await RouteTestServer.startHeldForTest(testContext, startOptions());
    const campaignId = await running.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const { id } = await createCharacter(campaignId, {}, running);
    const entry = await createEntry(campaignId, id, running);
    const listPath = charactersPath(campaignId);
    const requestPath = characterPath(campaignId, id);
    await running.holdTurn(campaignId);

    await running.assertBusy([
      {
        method: HttpMethod.Post,
        path: listPath,
        body: JSON.stringify({ slug: CHARACTER_SUITE.OtherSlug, name: CHARACTER_SUITE.OtherName }),
      },
      { method: HttpMethod.Patch, path: requestPath, body: JSON.stringify({ name: CHARACTER_SUITE.RevisedName }) },
      { method: HttpMethod.Delete, path: requestPath },
      {
        method: HttpMethod.Post,
        path: entriesPath(campaignId, id),
        body: JSON.stringify({ kind: EntryKind.Trait, text: CHARACTER_SUITE.EntryText }),
      },
      {
        method: HttpMethod.Patch,
        path: entryPath(campaignId, id, entry.id),
        body: JSON.stringify({ text: CHARACTER_SUITE.RevisedEntryText }),
      },
      ...decisionPaths(campaignId, id, entry.id).map((path) => ({
        method: HttpMethod.Post,
        path,
        body: RouteTestServer.Sample.EmptyBody,
      })),
    ]);
    await running.assertRejectsFields(HttpMethod.Patch, requestPath, [
      [{ modelOverride: CHARACTER_SUITE.InvalidModel }, refusalMessage(CHARACTER_SUITE.Name)],
    ]);
    await running.assertRejectsFields(HttpMethod.Post, listPath, [
      [
        {
          slug: CHARACTER_SUITE.OtherSlug,
          name: CHARACTER_SUITE.OtherName,
          modelOverride: CHARACTER_SUITE.InvalidModel,
        },
        refusalMessage(CHARACTER_SUITE.OtherName),
      ],
    ]);
    await running.assertRejectsUnknownKey(HttpMethod.Post, listPath, Label.Character);
    await running.assertRejectsUnknownKey(HttpMethod.Patch, requestPath, Label.Character);
    await running.assertRejectsUnknownKey(HttpMethod.Post, entriesPath(campaignId, id), Label.Entry);

    assert.deepEqual(listedIds(await running.readOk(listPath)), [id]);
    assert.deepEqual(listedIds(await running.readOk(entriesPath(campaignId, id))), [entry.id]);
    await running.sendExpecting(
      { method: HttpMethod.Put, path: avatarPath(campaignId, id), body: RouteTestServer.avatarUploadBody() },
      HttpStatus.Ok,
    );
    await running.sendExpecting({ method: HttpMethod.Delete, path: avatarPath(campaignId, id) }, HttpStatus.Ok);
    await running.assertRejectsUnknownKey(
      HttpMethod.Post,
      generatePath(campaignId, id),
      RouteTestServer.Sample.AvatarLabel,
    );
    await running.createItem(saveToLibraryPath(campaignId, id), {});
  });

  it('reads create bodies whatever the content type and rejects bad ones', async () => {
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    const listPath = charactersPath(campaignId);

    await shared.assertCreatesWithoutJsonType(
      listPath,
      JSON.stringify({ slug: CHARACTER_SUITE.Slug, name: CHARACTER_SUITE.Name }),
      JSON.stringify({ slug: CHARACTER_SUITE.OtherSlug, name: CHARACTER_SUITE.OtherName }),
    );
    await shared.assertRejectsBadAndOversizedBodies(HttpMethod.Post, listPath);
  });

  it('rejects unknown body keys on the entry and avatar routes', async () => {
    const { campaignId, id, entry } = await createCharacterWithEntry();
    const { Entry } = CHARACTER_SUITE.Label;
    const { AvatarLabel } = RouteTestServer.Sample;
    const rejected = [
      [HttpMethod.Post, entriesPath(campaignId, id), Entry],
      [HttpMethod.Patch, entryPath(campaignId, id, entry.id), Entry],
      ...decisionPaths(campaignId, id, entry.id).map((requestPath) => [HttpMethod.Post, requestPath, Entry]),
      [HttpMethod.Put, avatarPath(campaignId, id), AvatarLabel],
      [HttpMethod.Post, generatePath(campaignId, id), AvatarLabel],
    ];
    await shared.assertRejectsUnknownKeys(rejected);
  });

  it('keeps fixed words apart from ids', async () => {
    const { campaignId, id, entry } = await createCharacterWithEntry();
    const { SaveToLibrary, Entries, Unknown } = CHARACTER_SUITE.Segment;

    for (const word of [SaveToLibrary, Entries]) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Get, path: characterPath(campaignId, word) },
        HttpStatus.NotFound,
        notFoundMessage(word),
      );
    }
    const unknownPaths = [
      `${characterPath(campaignId, id)}/${Unknown}`,
      `${entryPath(campaignId, id, entry.id)}/${Unknown}`,
    ];
    for (const requestPath of unknownPaths) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path: requestPath },
        HttpStatus.NotFound,
        RequestChecks.NotFoundMessage,
      );
    }
  });

  it('decodes encoded campaign and character ids', async () => {
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      await shared.assertCampaignNotFound(
        [{ method: HttpMethod.Get, path: charactersPath(encodedId) }],
        decodedId,
      );
      await shared.assertErrorAnswer(
        { method: HttpMethod.Get, path: characterPath(campaignId, encodedId) },
        HttpStatus.NotFound,
        notFoundMessage(decodedId),
      );
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const campaignId = await shared.createCampaignId(CHARACTER_SUITE.CampaignTitle);
    await shared.assertRedactedListFailure(
      testContext,
      shared.server.store.listCharacters.name,
      charactersPath(campaignId),
    );
  });

  it('answers 405 with the security headers to a wrong method on each path', async () => {
    const { BogusCampaignId } = RouteTestServer.Sample;
    const { BogusId, BogusEntryId } = CHARACTER_SUITE;
    const decisions = decisionPaths(BogusCampaignId, BogusId, BogusEntryId);
    await shared.assertMethodNotAllowedOnEach(HttpMethod.Put, [
      charactersPath(BogusCampaignId),
      characterPath(BogusCampaignId, BogusId),
      entriesPath(BogusCampaignId, BogusId),
      entryPath(BogusCampaignId, BogusId, BogusEntryId),
      historyPath(BogusCampaignId, BogusId, BogusEntryId),
      generatePath(BogusCampaignId, BogusId),
      saveToLibraryPath(BogusCampaignId, BogusId),
      ...decisions,
    ]);
    await shared.assertMethodNotAllowedOnEach(HttpMethod.Get, [
      entryPath(BogusCampaignId, BogusId, BogusEntryId),
      generatePath(BogusCampaignId, BogusId),
      saveToLibraryPath(BogusCampaignId, BogusId),
      ...decisions,
    ]);
    await shared.assertMethodNotAllowedOnEach(HttpMethod.Patch, [avatarPath(BogusCampaignId, BogusId)]);
  });

  it('rejects bad constructor arguments', () => {
    const modelAvailability = Object.freeze({});
    OptionsContract.assertRejectsBadOptions((options) => new HttpServices(options), { modelAvailability });
    assert.equal(new HttpServices({ modelAvailability }).modelAvailability, modelAvailability);
    assert.doesNotThrow(() => new CharacterRoutes(new HttpServices({ modelAvailability })));
    RouteTestServer.assertRequiresServices((services) => new CharacterRoutes(services));
  });
});
