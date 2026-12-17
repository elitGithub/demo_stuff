import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { RateLimiter } from '../src/http/RateLimiter.mjs';
import { Router } from '../src/http/Router.mjs';
import { PedantService } from '../src/scribe/PedantService.mjs';
import { ScribeKnowledge } from '../src/scribe/ScribeKnowledge.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { PlayerBeatKind } from '../src/engine/enums/PlayerBeatKind.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const Suite = Object.freeze({
  InMemoryDb: ':memory:',
  TempPrefix: 'worlds-flashback-http-',
  SecretsFileName: 'secrets.json',
  SyncStateFileName: 'sync-state.json',
  LoopbackHost: '127.0.0.1',
  EphemeralPort: 0,
  CsrfToken: 'flashback-http-csrf-token',
  RateLimitMax: 500,
  FunctionType: 'function',
  FlashbackTranscriptTag: '<flashback_transcript>',
  ScribeSubjectsHeader: '=== SUBJECTS',
  ScribeFactsHeader: '=== FACTS',
  ScribeKindCharacter: 'character',
  ScribeCategoryBackground: 'background',
  ScribeSeqMatchPattern: /#(\d+)/g,
  HashPrefix: '#',
  DirectorBodyLines: Object.freeze([
    '<duration>short</duration>',
    '<busy>sparse</busy>',
    '<setting>outdoors</setting>',
    '<situation>Frost and Yeralina argue by the obelisk.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>Describe the confrontation.</narrator>',
    '<style>none</style>',
  ]),
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  ThirtyMinutes: 30,
  NoOdds: 0,
  ScribeIntervalTen: 10,
  ModelDirector: 'openrouter/director-http',
  ModelComposer: 'openrouter/composer-http',
  ModelMain: 'openrouter/main-http',
  ModelRecurring: 'openrouter/recurring-http',
  ModelScribe: 'openrouter/scribe-http',
  ModelPedant: 'openrouter/pedant-http',
  ModelMuse: 'openrouter/muse-http',
  ModelBrain: 'openrouter/brain-http',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  MethodDelete: 'DELETE',
  HeaderOrigin: 'Origin',
  HeaderCsrf: 'X-Worlds-Csrf',
  HeaderContentType: 'Content-Type',
  JsonMime: 'application/json',
  OriginPrefix: 'http://127.0.0.1:',
  ApiCampaignsPrefix: '/api/campaigns/',
  PathFlashbackStart: '/flashback/start',
  PathFlashbackEnd: '/flashback/end',
  PathTurnsPreview: '/turns/preview',
  PathTurnsRegenerate: '/turns/regenerate',
  PathTurnsLast: '/turns/last',
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusConflict: 409,
  CampaignTitle: 'Flashback HTTP Chronicles',
  Premise: 'An ancient seal cracks under the citadel.',
  PresentLocation: 'The Glass-Fissure Vault',
  FlashbackLocation: 'Citadel Courtyard',
  EditedFlashbackLocation: 'Sunken Cloister',
  EraLabel: 'Year 3465 — Before the Schism',
  DayMonday: 'Monday',
  DayTuesday: 'Tuesday',
  TimeAfternoon: 'Afternoon',
  TimeNight: 'Night',
  FrostSlug: 'frost',
  FrostName: 'Frost Stormcrown',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra',
  TarynSlug: 'taryn',
  TarynName: 'Taryn',
  YeralinaName: 'Yeralina',
  TurnTextFlashback: 'Frost confronts Yeralina beside the cracked obelisk.',
  NarratorText: 'Snow swirls around the cracked obelisk as Yeralina speaks.',
  ScribeFactText: 'Frost saw Yeralina crack the runic seal in the Citadel Courtyard.',
  ScribePrivateFactText: 'Frost remembered a hidden rune carved under the courtyard arch.',
  TurnTextPrivateFlashback: 'Frost recalls a private courtyard omen alone.',
  PreviewAbsentCastInput: '@Taryn: Hold the gate!',
  SummarizerResponse:
    '<bridge>Frost finishes his story, and silence returns to The Glass-Fissure Vault.</bridge>\n<knowledge>Frost told Lysandra and Taryn that Yeralina cracked the runic seal in the Citadel Courtyard.</knowledge>',
  LineSeparator: '\n',
  FinishStop: 'stop',
  UnknownValue: 'forbidden',
});

/**
 * @param {object} request
 * @returns {string}
 */
function flattenMessages(request) {
  return request.messages.map((message) => message.content).join(Suite.LineSeparator);
}

/**
 * @returns {Promise<{server: http.Server, port: number, store: SqliteStore, scribeService: ScribeService, turnEngine: TurnEngine, tempDir: string, client: {completeCalls: Array<object>, streamCalls: Array<object>}}>}
 * @throws {Error}
 */
async function createHttpHarness() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
  const store = new SqliteStore(Suite.InMemoryDb);
  store.updateSettings({
    models: {
      director: Suite.ModelDirector,
      composer: Suite.ModelComposer,
      main: Suite.ModelMain,
      recurring: Suite.ModelRecurring,
      scribe: Suite.ModelScribe,
      pedant: Suite.ModelPedant,
      muse: Suite.ModelMuse,
      brainRound: Suite.ModelBrain,
    },
    pedantEnabled: false,
    scribeInterval: Suite.ScribeIntervalTen,
  });

  const completeCalls = [];
  const streamCalls = [];
  const client = {
    completeCalls,
    streamCalls,
    async complete(request) {
      completeCalls.push(request);
      let text = Suite.SummarizerResponse;
      if (request.stage === SpendStage.Director) {
        text = [
          `<scene changed="no">${Suite.FlashbackLocation} | day ${Suite.One} | ${Suite.TimeAfternoon} | private</scene>`,
          ...Suite.DirectorBodyLines,
        ].join(Suite.LineSeparator);
      } else if (request.stage === SpendStage.Scribe) {
        const promptText = flattenMessages(request);
        if (!promptText.includes(Suite.FlashbackTranscriptTag)) {
          const seqMatches = [...promptText.matchAll(Suite.ScribeSeqMatchPattern)];
          const latestSeq = seqMatches.length > Suite.Zero
            ? seqMatches[seqMatches.length - Suite.One][Suite.One]
            : String(Suite.Two);
          const factText = promptText.includes(Suite.TurnTextPrivateFlashback)
            ? Suite.ScribePrivateFactText
            : Suite.ScribeFactText;
          text = [
            Suite.ScribeSubjectsHeader,
            `${Suite.YeralinaName} | ${Suite.ScribeKindCharacter}`,
            Suite.ScribeFactsHeader,
            `${Suite.YeralinaName} | ${Suite.ScribeCategoryBackground} | ${factText} | ${Suite.HashPrefix}${latestSeq}`,
          ].join(Suite.LineSeparator);
        }
      }
      return {
        text,
        truncated: false,
        spendId: null,
        refused: false,
        refusal: null,
        finishReason: Suite.FinishStop,
      };
    },
    async stream(request) {
      streamCalls.push(request);
      if (typeof request.onDelta === Suite.FunctionType) {
        await request.onDelta(Suite.NarratorText);
      }
      return {
        text: Suite.NarratorText,
        truncated: false,
        spendId: null,
        refused: false,
        refusal: null,
        finishReason: Suite.FinishStop,
      };
    },
  };

  const catalog = createFakeModelCatalog().catalog;
  const modelAvailability = {
    checkSlotChanges: async () => ({ refusals: [], warnings: [] }),
    checkOverrideChange: async () => ({ refusals: [], warnings: [] }),
    blockingMessage: () => null,
  };
  const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
  const pedantService = new PedantService({ store, client, scribeService, modelCatalog: catalog });
  const brainRoundService = new BrainRoundService({
    store,
    client,
    scribeService,
    modelCatalog: catalog,
    modelAvailability,
  });
  const turnEngine = new TurnEngine({
    store,
    client,
    scribeService,
    pedantService,
    brainRoundService,
    modelCatalog: catalog,
  });
  const museService = {
    suggestDevelopment: async () => Suite.NarratorText,
    suggestPlayerReplies: async () => ({ suggestions: [] }),
  };
  const router = new Router({
    config: {
      secretsPath: path.join(tempDir, Suite.SecretsFileName),
      syncStatePath: path.join(tempDir, Suite.SyncStateFileName),
      envApiKey: null,
      r2: null,
    },
    store,
    client,
    scribeService,
    pedantService,
    museService,
    brainRoundService,
    turnEngine,
    publicDir: tempDir,
    csrfToken: Suite.CsrfToken,
    port: Suite.EphemeralPort,
    rateLimiter: new RateLimiter({ apiMax: Suite.RateLimitMax, llmMax: Suite.RateLimitMax }),
    modelCatalog: catalog,
    modelAvailability,
  });

  const server = http.createServer((request, response) => {
    router.handle(request, response);
  });
  await new Promise((resolve) => server.listen(Suite.EphemeralPort, Suite.LoopbackHost, resolve));
  const { port } = server.address();
  router.setPort(port);

  return { server, port, store, scribeService, turnEngine, tempDir, client };
}

/**
 * @param {number} port
 * @param {string} method
 * @param {string} urlPath
 * @param {object | null} [body]
 * @returns {Promise<{status: number, body: object}>}
 * @throws {Error}
 */
async function sendApiRequest(port, method, urlPath, body = null) {
  const headers = {
    [Suite.HeaderOrigin]: `${Suite.OriginPrefix}${port}`,
    [Suite.HeaderCsrf]: Suite.CsrfToken,
  };
  let encodedBody = undefined;
  if (body !== null) {
    headers[Suite.HeaderContentType] = Suite.JsonMime;
    encodedBody = JSON.stringify(body);
  }
  const response = await fetch(`${Suite.OriginPrefix}${port}${urlPath}`, {
    method,
    headers,
    body: encodedBody,
  });
  const parsedBody = await response.json();
  return { status: response.status, body: parsedBody };
}

/**
 * @param {SqliteStore} store
 * @returns {{campaign: object, frost: object, lysandra: object, taryn: object}}
 */
function seedCampaign(store) {
  const campaign = store.createCampaign({
    title: Suite.CampaignTitle,
    premise: Suite.Premise,
    campaignType: CampaignType.Ensemble,
    encounterPublicOdds: Suite.NoOdds,
    encounterPrivateOdds: Suite.NoOdds,
    scribeInterval: Suite.ScribeIntervalTen,
    timeRollOdds: Suite.NoOdds,
    autoAdvanceClock: false,
  });
  const frost = store.createCharacter(campaign.id, {
    slug: Suite.FrostSlug,
    name: Suite.FrostName,
    isPlayer: true,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Sun,
  });
  const lysandra = store.createCharacter(campaign.id, {
    slug: Suite.LysandraSlug,
    name: Suite.LysandraName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Moon,
  });
  const taryn = store.createCharacter(campaign.id, {
    slug: Suite.TarynSlug,
    name: Suite.TarynName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Leaf,
  });
  const updated = store.updateCampaign(campaign.id, {
    playerCharacterId: frost.id,
    sceneState: {
      sceneNumber: Suite.Three,
      day: Suite.One,
      timeLabel: Suite.TimeAfternoon,
      slotMinutes: Suite.ThirtyMinutes,
      dayOfWeek: Suite.DayMonday,
      location: Suite.PresentLocation,
      sceneType: SceneType.Private,
      busyLevel: BusyLevel.Empty,
      setting: SceneSetting.Indoors,
      presentIds: [frost.id, lysandra.id, taryn.id],
      remoteIds: [],
    },
  });
  return { campaign: updated, frost, lysandra, taryn };
}

describe('Flashback Mode — HTTP API', () => {
  const harnesses = [];

  after(async () => {
    for (const harness of harnesses) {
      await new Promise((resolve) => harness.server.close(resolve));
      harness.store.close();
      fs.rmSync(harness.tempDir, { recursive: true, force: true });
    }
  });

  it('validates /flashback/start allowlist, nested flashback 409, idle guard 409, and 0-turn /flashback/end cancel', async () => {
    const harness = await createHttpHarness();
    harnesses.push(harness);
    const { campaign, frost } = seedCampaign(harness.store);
    const startPath = `${Suite.ApiCampaignsPrefix}${campaign.id}${Suite.PathFlashbackStart}`;
    const endPath = `${Suite.ApiCampaignsPrefix}${campaign.id}${Suite.PathFlashbackEnd}`;

    const badStart = await sendApiRequest(harness.port, Suite.MethodPost, startPath, {
      mode: FlashbackMode.Told,
      povCharacterId: frost.id,
      location: Suite.FlashbackLocation,
      unexpectedKey: Suite.UnknownValue,
    });
    assert.equal(badStart.status, Suite.StatusBadRequest);

    const originalIsInFlight = harness.turnEngine.isInFlight.bind(harness.turnEngine);
    harness.turnEngine.isInFlight = () => true;
    const busyStart = await sendApiRequest(harness.port, Suite.MethodPost, startPath, {
      mode: FlashbackMode.Told,
      povCharacterId: frost.id,
      location: Suite.FlashbackLocation,
    });
    assert.equal(busyStart.status, Suite.StatusConflict);
    harness.turnEngine.isInFlight = originalIsInFlight;

    const okStart = await sendApiRequest(harness.port, Suite.MethodPost, startPath, {
      mode: FlashbackMode.Told,
      povCharacterId: frost.id,
      eraLabel: Suite.EraLabel,
      location: Suite.FlashbackLocation,
    });
    assert.equal(okStart.status, Suite.StatusOk);
    assert.equal(okStart.body.campaign.sceneState.sceneNumber, Suite.Four);
    assert.equal(okStart.body.campaign.sceneState.flashback.mode, FlashbackMode.Told);

    const nestedStart = await sendApiRequest(harness.port, Suite.MethodPost, startPath, {
      mode: FlashbackMode.Private,
      povCharacterId: frost.id,
      location: Suite.EditedFlashbackLocation,
    });
    assert.equal(nestedStart.status, Suite.StatusConflict);

    const badEnd = await sendApiRequest(harness.port, Suite.MethodPost, endPath, {
      unexpectedKey: Suite.UnknownValue,
    });
    assert.equal(badEnd.status, Suite.StatusBadRequest);

    const callsBeforeCancel = harness.client.completeCalls.length;
    const cancelEnd = await sendApiRequest(harness.port, Suite.MethodPost, endPath);
    assert.equal(cancelEnd.status, Suite.StatusOk);
    assert.equal(cancelEnd.body.exitTurn, null);
    assert.deepEqual(cancelEnd.body.knowledgeEntryIds, []);
    assert.equal(cancelEnd.body.widenedFactCount, Suite.Zero);
    assert.equal(cancelEnd.body.campaign.sceneState.flashback, null);
    assert.equal(cancelEnd.body.campaign.sceneState.sceneNumber, Suite.Three);
    assert.equal(harness.client.completeCalls.length, callsBeforeCancel);
  });

  it('guards PATCH /api/campaigns/:id against direct flashback writes and clock changes during flashback while permitting location edits', async () => {
    const harness = await createHttpHarness();
    harnesses.push(harness);
    const { campaign, frost } = seedCampaign(harness.store);
    const campaignPath = `${Suite.ApiCampaignsPrefix}${campaign.id}`;
    const startPath = `${campaignPath}${Suite.PathFlashbackStart}`;

    const directEnterFlashbackPatch = await sendApiRequest(harness.port, Suite.MethodPatch, campaignPath, {
      sceneState: { flashback: { mode: FlashbackMode.Private } },
    });
    assert.equal(directEnterFlashbackPatch.status, Suite.StatusBadRequest);

    const startedRes = await sendApiRequest(harness.port, Suite.MethodPost, startPath, {
      mode: FlashbackMode.Private,
      povCharacterId: frost.id,
      eraLabel: Suite.EraLabel,
      location: Suite.FlashbackLocation,
    });
    assert.equal(startedRes.status, Suite.StatusOk);

    const directClearFlashbackPatch = await sendApiRequest(harness.port, Suite.MethodPatch, campaignPath, {
      sceneState: { flashback: null },
    });
    assert.equal(directClearFlashbackPatch.status, Suite.StatusBadRequest);

    const directMutateFlashbackPatch = await sendApiRequest(harness.port, Suite.MethodPatch, campaignPath, {
      sceneState: {
        flashback: {
          ...startedRes.body.campaign.sceneState.flashback,
          eraLabel: Suite.EditedFlashbackLocation,
        },
      },
    });
    assert.equal(directMutateFlashbackPatch.status, Suite.StatusBadRequest);

    const changedDayPatch = await sendApiRequest(harness.port, Suite.MethodPatch, campaignPath, {
      sceneState: { day: Suite.Two },
    });
    assert.equal(changedDayPatch.status, Suite.StatusConflict);

    const changedTimePatch = await sendApiRequest(harness.port, Suite.MethodPatch, campaignPath, {
      sceneState: { timeLabel: Suite.TimeNight },
    });
    assert.equal(changedTimePatch.status, Suite.StatusConflict);

    const changedWeekdayPatch = await sendApiRequest(harness.port, Suite.MethodPatch, campaignPath, {
      sceneState: { dayOfWeek: Suite.DayTuesday },
    });
    assert.equal(changedWeekdayPatch.status, Suite.StatusConflict);

    const changedSceneNumberPatch = await sendApiRequest(harness.port, Suite.MethodPatch, campaignPath, {
      sceneState: { sceneNumber: Suite.Three },
    });
    assert.equal(changedSceneNumberPatch.status, Suite.StatusConflict);

    const unchangedClockLocationPatch = await sendApiRequest(harness.port, Suite.MethodPatch, campaignPath, {
      sceneState: {
        day: Suite.One,
        timeLabel: Suite.TimeAfternoon,
        slotMinutes: Suite.ThirtyMinutes,
        dayOfWeek: Suite.DayMonday,
        sceneNumber: Suite.Four,
        location: Suite.EditedFlashbackLocation,
      },
    });
    assert.equal(unchangedClockLocationPatch.status, Suite.StatusOk);
    assert.equal(unchangedClockLocationPatch.body.sceneState.location, Suite.EditedFlashbackLocation);
    assert.ok(unchangedClockLocationPatch.body.sceneState.flashback !== null);
  });

  it('handles Private and Told /flashback/end, blocks 409 regenerate on exit tail, and cleanly rewinds on DELETE /turns/last', async () => {
    const harness = await createHttpHarness();
    harnesses.push(harness);
    const { campaign, frost, lysandra, taryn } = seedCampaign(harness.store);
    const campaignPath = `${Suite.ApiCampaignsPrefix}${campaign.id}`;
    const startPath = `${campaignPath}${Suite.PathFlashbackStart}`;
    const endPath = `${campaignPath}${Suite.PathFlashbackEnd}`;
    const regenPath = `${campaignPath}${Suite.PathTurnsRegenerate}`;
    const deleteLastPath = `${campaignPath}${Suite.PathTurnsLast}`;

    await sendApiRequest(harness.port, Suite.MethodPost, startPath, {
      mode: FlashbackMode.Private,
      povCharacterId: frost.id,
      eraLabel: Suite.EraLabel,
      location: Suite.FlashbackLocation,
    });
    await harness.turnEngine.runTurn({
      campaignId: campaign.id,
      text: Suite.TurnTextPrivateFlashback,
    });
    await harness.turnEngine.awaitBookkeeping(campaign.id);

    const privateEnd = await sendApiRequest(harness.port, Suite.MethodPost, endPath);
    assert.equal(privateEnd.status, Suite.StatusOk);
    assert.equal(privateEnd.body.exitTurn, null);
    assert.equal(privateEnd.body.campaign.sceneState.flashback, null);

    await sendApiRequest(harness.port, Suite.MethodPost, startPath, {
      mode: FlashbackMode.Told,
      povCharacterId: frost.id,
      eraLabel: Suite.EraLabel,
      location: Suite.FlashbackLocation,
    });
    await harness.turnEngine.runTurn({
      campaignId: campaign.id,
      text: Suite.TurnTextFlashback,
    });
    await harness.turnEngine.awaitBookkeeping(campaign.id);

    const toldEnd = await sendApiRequest(harness.port, Suite.MethodPost, endPath);
    assert.equal(toldEnd.status, Suite.StatusOk);
    assert.ok(toldEnd.body.exitTurn !== null);
    assert.equal(toldEnd.body.knowledgeEntryIds.length, Suite.Two);
    assert.equal(toldEnd.body.widenedFactCount, Suite.One);
    assert.equal(toldEnd.body.campaign.sceneState.flashback, null);

    const regenExit = await sendApiRequest(harness.port, Suite.MethodPost, regenPath);
    assert.equal(regenExit.status, Suite.StatusConflict);

    const lysandraBeforeDelete = harness.store.getCharacter(campaign.id, lysandra.id);
    const stateBeforeDelete = harness.scribeService.loadState(campaign.id).state;
    const factBeforeDelete = stateBeforeDelete.facts.find((fact) => fact.text === Suite.ScribeFactText);
    assert.ok(factBeforeDelete !== undefined);
    assert.equal(
      ScribeKnowledge.knows(stateBeforeDelete, lysandraBeforeDelete.scribeSubjectId, factBeforeDelete),
      true,
    );

    const deleteResponse = await sendApiRequest(harness.port, Suite.MethodDelete, deleteLastPath);
    assert.equal(deleteResponse.status, Suite.StatusOk);
    assert.ok(deleteResponse.body.restoredSceneState.flashback !== null);
    assert.equal(deleteResponse.body.restoredSceneState.flashback.mode, FlashbackMode.Told);

    for (const listener of [lysandra, taryn]) {
      const entriesAfterDelete = harness.store
        .loadCurrentCardEntries(campaign.id, [listener.id])
        .get(listener.id)
        .filter((entry) => entry.kind === EntryKind.Knowledge);
      assert.equal(entriesAfterDelete.length, Suite.Zero);
    }

    const stateAfterDelete = harness.scribeService.loadState(campaign.id).state;
    const factAfterDelete = stateAfterDelete.facts.find((fact) => fact.text === Suite.ScribeFactText);
    assert.ok(factAfterDelete !== undefined);
    assert.equal(
      ScribeKnowledge.knows(stateAfterDelete, lysandraBeforeDelete.scribeSubjectId, factAfterDelete),
      false,
    );
  });

  it('previews @CastName: as character instead of absent during an active flashback', async () => {
    const harness = await createHttpHarness();
    harnesses.push(harness);
    const { campaign, frost, taryn } = seedCampaign(harness.store);
    const campaignPath = `${Suite.ApiCampaignsPrefix}${campaign.id}`;
    const startPath = `${campaignPath}${Suite.PathFlashbackStart}`;
    const previewPath = `${campaignPath}${Suite.PathTurnsPreview}`;

    const started = await sendApiRequest(harness.port, Suite.MethodPost, startPath, {
      mode: FlashbackMode.Told,
      povCharacterId: frost.id,
      eraLabel: Suite.EraLabel,
      location: Suite.FlashbackLocation,
      castIds: [frost.id],
    });
    assert.equal(started.status, Suite.StatusOk);

    const previewResponse = await sendApiRequest(harness.port, Suite.MethodPost, previewPath, {
      text: Suite.PreviewAbsentCastInput,
    });
    assert.equal(previewResponse.status, Suite.StatusOk);
    assert.equal(previewResponse.body.beats.length, Suite.One);
    assert.equal(previewResponse.body.beats[Suite.Zero].kind, PlayerBeatKind.Character);
    assert.equal(previewResponse.body.beats[Suite.Zero].characterId, taryn.id);
    assert.equal(previewResponse.body.beats[Suite.Zero].speakerName, Suite.TarynName);
  });
});
