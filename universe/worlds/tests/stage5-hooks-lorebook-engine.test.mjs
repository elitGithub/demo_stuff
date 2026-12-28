import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { Director } from '../src/engine/Director.mjs';
import { GlossaryMatcher } from '../src/engine/GlossaryMatcher.mjs';
import { Narrator } from '../src/engine/Narrator.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { SceneGate } from '../src/engine/SceneGate.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { CampaignGeneratorService } from '../src/generator/CampaignGeneratorService.mjs';
import { ZetaPlotImporter } from '../src/import/ZetaPlotImporter.mjs';
import { ZetaPlotReader } from '../src/import/ZetaPlotReader.mjs';
import { ZetaPlotStructurer } from '../src/import/ZetaPlotStructurer.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { HookStatus } from '../src/store/enums/HookStatus.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';

const tempDirs = [];

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  WorldDefaultFantasyKey: 'fantasy',
  TempPrefix: 'worlds-stage5-engine-',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Ten: 10,
  Fifty: 50,
  BudgetContext: 24000,
  BudgetReserve: 1500,
  MaxHookLen: 600,
  OverHookLen: 650,
  LineSeparator: '\n',
  EmptyText: '',
  CharH: 'h',
  ModelDirector: 'test/director-model',
  ModelComposer: 'test/composer-model',
  ModelMain: 'test/main-model',
  ModelRecurring: 'test/recurring-model',
  ModelScribe: 'test/scribe-model',
  CampaignTitle: 'Echoes of Eldoria',
  SoloTitle: 'Eldoria Solo',
  Premise: 'A fragile truce holds over the Obsidian Keep.',
  SecretPremise: 'The Keep bell sits above a sealed rift.',
  StyleNotes: 'Grounded dark fantasy.',
  PlayerSlug: 'frost',
  PlayerName: 'Frost',
  PlayerAliases: Object.freeze(['White Wolf']),
  CastSlug: 'mirra',
  CastName: 'Mirra',
  CastAliases: Object.freeze(['Lina Mercer']),
  ArchivedCastName: 'Old Gareth',
  ArchivedCastAliases: Object.freeze(['Grey Warden']),
  LocationKeep: 'Obsidian Keep Courtyard',
  TimeMorning: 'Morning',
  PlayerWaitAction: 'I warm my hands by the brazier and watch the gate.',
  PlayerFollowUpAction: 'I step toward the archway to listen.',
  NarrationKeepOne: 'Lanterns sway above the cold cobbles.',
  NarrationKeepTwo: 'Frost settles across the iron railing.',
  MirraReply: 'Keep your cloak tight; patrols pass here.',
  TurnInputEnsemble: 'I speak softly with Mirra by the fountain.',
  LegacyUserText: 'We examine the northern arch.',
  LegacyAssistantText: 'Cold wind whistles under the gate.',
  HookOneCode: 'H1',
  HookTwoCode: 'H2',
  HookUnknownCode: 'H99',
  HookOneText: 'An envoy from The Calderon Regency arrives at the gate.',
  HookTwoText: 'Covenant scouts spotted smoke near the ridge.',
  HookThreeText: 'Ironledger toll collectors vanished overnight.',
  HookConsequenceText: 'Ironledger seized the rift tollhouse off-screen.',
  RegencyTerm: 'The Calderon Regency',
  RegencyAliases: Object.freeze(['The Regency']),
  RegencyDef: 'Expansionist military council governing the eastern marches.\n\nMaintains armed border pickets.',
  RegencySecret: 'Retains Shadow Veil to crack Covenant Seals.',
  CovenantTerm: 'Covenant Law',
  CovenantDef: 'Spells cast inside court walls bring exile.',
  CovenantSecret: 'Magistrates ignore Regency violations.',
  UnusedOpenTag: '<unused_hooks>',
  ActiveOpenTag: '<active_hooks>',
  SecretPrefix: 'Secret: ',
  SoloOldRulePhrase: 'Glossary canon:',
  SoloNewRulePhrase: 'World lore canon:',
  SoloOldIndexPhrase: 'Available glossary terms',
  SoloNewIndexPhrase: 'Available world lore entries',
  HookStartFormatHint: '<hook_start id="{H1}"/>',
  HookResolveFormatHint: '<hook_resolve id="{H1}">',
  HookRejectionKind: 'hook',
  UnknownHookReason: 'unknown_hook_code',
  EnvBlockedReason: 'environment_change_blocked',
  EventCommitted: 'committed',
  DirectorMissedText: 'Plain unformatted narrative text without XML tags.',
  DirectorInvalidHookReply: [
    '<scene changed="no">Obsidian Keep Courtyard | day 1 | Morning | public</scene>',
    '<situation>Mist drifts over the stone arches.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>The brazier crackles in the quiet yard.</narrator>',
    '<style>none</style>',
    '<busy>packed</busy>',
    '<setting>indoors</setting>',
    '<hook_start id="H99"/>',
  ].join('\n'),
  DirectorValidHookSoloReply: [
    '<scene changed="no">Obsidian Keep Courtyard | day 1 | Morning | public</scene>',
    '<situation>An armed banner approaches the iron gate.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>The approaching banner pauses outside the archway.</narrator>',
    '<style>tension</style>',
    '<busy>packed</busy>',
    '<setting>indoors</setting>',
    '<hook_start id="h1"/>',
  ].join('\n'),
  DirectorResolveHookReply: [
    '<scene changed="no">Obsidian Keep Courtyard | day 1 | Morning | public</scene>',
    '<situation>Word of the tollhouse reaches the gate.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>A breathless messenger crosses the threshold.</narrator>',
    '<style>tension</style>',
    '<hook_resolve id="H1">Ironledger seized the rift tollhouse off-screen.</hook_resolve>',
  ].join('\n'),
  DirectorEnsembleHookReply: [
    '<scene changed="no">Obsidian Keep Courtyard | day 1 | Morning | public</scene>',
    '<situation>A rider dismounts beside the courtyard fountain.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>focused_one</pacing>',
    '<narrator>A sealed dispatch arrives at the gate.</narrator>',
    '<direction to="mirra" reacting="player">React to the rider at the gate.</direction>',
    '<style>tension</style>',
    '<hook_start id="h1"/>',
    '<hook_start id="H1"/>',
    '<hook_resolve id="h2">Covenant scouts returned empty-handed.</hook_resolve>',
    '<hook_resolve id="">Should be skipped.</hook_resolve>',
  ].join('\n'),
  GeneratorExcludedAndTypedXml: [
    '<entry term="Frost" category="lore" aliases="White Wolf" always_active="no"><content>Should drop player name.</content></entry>',
    '<entry term="White Wolf" category="lore" aliases="" always_active="no"><content>Should drop player alias.</content></entry>',
    '<entry term="Lina Mercer" category="lore" aliases="" always_active="no"><content>Should drop cast alias.</content></entry>',
    '<entry term="Old Gareth" category="lore" aliases="None, N/A, NA, null, nil, unknown, -, —, –, The Ranger" always_active="yes"><content>Retired ranger remembered in tavern songs.\n\nKept watch at the pass.</content><secret>Left a map beneath the hearth.</secret></entry>',
    '<entry term="Elder Spire" category="location" aliases="None, -"><content>Tower paragraph one.\n\nTower paragraph two.</content><secret>Unclosed secret',
    '</entry>',
    '<entry term="Covenant Seal" category="rule" aliases="N/A">Public seal canon.<secret>Unclosed hidden truth</entry>',
    '<entry term="Vault Key" category="item">Iron key forged in cold salt.</content></entry>',
    '<entry term="Bad Angle" category="lore">Contains <b>bold</b> tag.</entry>',
  ].join('\n'),
  ExpectedRangerTerm: 'Old Gareth',
  ExpectedRangerAlias: 'The Ranger',
  ExpectedRangerDef: 'Retired ranger remembered in tavern songs.\n\nKept watch at the pass.',
  ExpectedRangerSecret: 'Left a map beneath the hearth.',
  ExpectedSpireTerm: 'Elder Spire',
  ExpectedSpireDef: 'Tower paragraph one.\n\nTower paragraph two.',
  ExpectedSealTerm: 'Covenant Seal',
  ExpectedSealDef: 'Public seal canon.',
  ExpectedVaultTerm: 'Vault Key',
  ExpectedVaultDef: 'Iron key forged in cold salt.',
  ZetaExportFile: 'eldoria-export.json',
  ZetaTitle: 'Eldoria Zeta Import',
  ZetaPremise: 'Border tensions flare around Obsidian Keep.',
  ZetaCall1Xml: [
    '<premise>Expanded border truce around Obsidian Keep.</premise>',
    '<secret_premise>Regency agents control the gate.</secret_premise>',
    '<style_notes>Atmospheric fantasy.</style_notes>',
    '<scene location="Obsidian Keep" time="Dusk" type="private" present="mirra"/>',
    '<glossary_entry term="The Calderon Regency" category="faction" aliases="None, N/A, The Regency, -" always="yes"><content>Military council of the east.\n\nCommands three legions.</content><secret>Cracking Covenant Seals.</secret></glossary_entry>',
    '<glossary_entry term="Fallback Term" category="unknown_cat" aliases="-">Plain canon.\n\nSecond paragraph.</content></glossary_entry>',
    '<hook>Regency envoys demand entry at dusk.</hook>',
    '<hook>regency envoys demand entry at dusk.</hook>',
    '<hook>   </hook>',
    '<hook>Rift tremors rattle the foundations.</hook>',
  ].join('\n'),
  ZetaPlayerReply: '<name>Frost</name><personality_summary>Quiet sentinel.</personality_summary>',
  ZetaMirraReply: '<name>Mirra</name><personality_summary>Seasoned warden.</personality_summary>',
  ZetaHookOne: 'Regency envoys demand entry at dusk.',
  ZetaHookTwo: 'Rift tremors rattle the foundations.',
  ZetaLoreDefOne: 'Military council of the east.\n\nCommands three legions.',
  ZetaLoreSecretOne: 'Cracking Covenant Seals.',
  ZetaLoreDefTwo: 'Plain canon.\n\nSecond paragraph.',
});

after(() => {
  for (const dirPath of tempDirs) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
});

/**
 * @returns {{contextLength: (modelId: string) => number}}
 */
function createCatalogStub() {
  return {
    contextLength() {
      return Fixture.BudgetContext;
    },
  };
}

/**
 * @param {Array<{text?: string, chunks?: readonly string[]}>} scriptedResponses
 * @param {SqliteStore} store
 * @returns {{client: {complete: Function, stream: Function}, calls: Array<object>}}
 * @throws {Error}
 */
function createScriptedClient(scriptedResponses, store) {
  let callIndex = Fixture.Zero;
  const calls = [];

  /**
   * @param {object} payload
   * @param {boolean} isStream
   * @returns {object}
   * @throws {Error}
   */
  const nextResponse = (payload, isStream) => {
    if (callIndex >= scriptedResponses.length) {
      throw new Error(`Unexpected LLM call #${callIndex + Fixture.One} (${payload.stage}).`);
    }
    const entry = scriptedResponses[callIndex];
    callIndex += Fixture.One;
    calls.push({ payload, isStream });
    const spend = store.recordSpend({
      campaignId: payload.campaignId,
      stage: payload.stage,
      model: payload.model,
      promptTokens: Fixture.Ten,
      completionTokens: Fixture.Ten,
    });
    return { entry, spendId: spend.id };
  };

  const client = {
    async complete(payload) {
      const { entry, spendId } = nextResponse(payload, false);
      return {
        text: entry.text ?? Fixture.EmptyText,
        spendId,
        truncated: false,
      };
    },
    async stream(payload) {
      const { entry, spendId } = nextResponse(payload, true);
      const chunks = entry.chunks ?? [entry.text ?? Fixture.EmptyText];
      if (typeof payload.onDelta === 'function') {
        for (const chunk of chunks) {
          await payload.onDelta(chunk);
        }
      }
      return {
        text: chunks.join(Fixture.EmptyText),
        spendId,
        truncated: false,
      };
    },
  };

  return { client, calls };
}

/**
 * @param {string} campaignType
 * @returns {{store: SqliteStore, campaign: object, player: object, mirra: object | null}}
 * @throws {Error}
 */
function setupCampaignStore(campaignType) {
  const store = new SqliteStore(Fixture.MemoryDb);
  store.updateSettings({
    pedantEnabled: false,
    models: {
      director: Fixture.ModelDirector,
      composer: Fixture.ModelComposer,
      main: Fixture.ModelMain,
      recurring: Fixture.ModelRecurring,
      scribe: Fixture.ModelScribe,
    },
  });

  const campaign = store.createCampaign({
    title: campaignType === CampaignType.Solo ? Fixture.SoloTitle : Fixture.CampaignTitle,
    campaignType,
    premise: Fixture.Premise,
    secretPremise: Fixture.SecretPremise,
    styleNotes: Fixture.StyleNotes,
    scribeInterval: Fixture.Zero,
    encounterPublicOdds: Fixture.Zero,
    encounterPrivateOdds: Fixture.Zero,
    timeRollOdds: Fixture.Zero,
    sceneState: {
      sceneNumber: Fixture.One,
      day: Fixture.One,
      timeLabel: Fixture.TimeMorning,
      location: Fixture.LocationKeep,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });

  const player = store.createCharacter(campaign.id, {
    slug: Fixture.PlayerSlug,
    name: Fixture.PlayerName,
    aliases: [...Fixture.PlayerAliases],
    isPlayer: true,
    tier: 'main',
  });

  let mirra = null;
  if (campaignType === CampaignType.Ensemble) {
    mirra = store.createCharacter(campaign.id, {
      slug: Fixture.CastSlug,
      name: Fixture.CastName,
      aliases: [...Fixture.CastAliases],
      isPlayer: false,
      tier: 'main',
    });
    store.updateCampaign(campaign.id, {
      playerCharacterId: player.id,
      sceneState: {
        ...store.getCampaign(campaign.id).sceneState,
        presentIds: [player.id, mirra.id],
      },
    });
  } else {
    store.updateCampaign(campaign.id, {
      playerCharacterId: player.id,
      sceneState: {
        ...store.getCampaign(campaign.id).sceneState,
        presentIds: [player.id],
      },
    });
  }

  return {
    store,
    campaign: store.getCampaign(campaign.id),
    player,
    mirra,
  };
}

/**
 * @returns {object}
 */
function createIdleEncounterRoll() {
  return {
    triggered: false,
    forced: false,
    plausibilityRequired: false,
    targetKind: null,
    stance: null,
    slots: [],
    groupCount: Fixture.Zero,
    additionalCount: Fixture.Zero,
  };
}

/**
 * @param {SqliteStore} store
 * @param {{complete: Function, stream: Function}} client
 * @returns {TurnEngine}
 * @throws {TypeError}
 */
function createEnsembleEngine(store, client) {
  return new TurnEngine({
    store,
    client,
    scribeService: {
      loadState: () => ({
        log: ScribeLogCore.create(),
        state: { facts: [], subjects: [], threads: [], scenes: [], overrules: [] },
      }),
      updateMemory: async () => ({ updated: false }),
      synthesizeSceneOperations: () => [],
    },
    pedantService: null,
    modelCatalog: createCatalogStub(),
  });
}

describe('Stage 5 Director & TurnEngine hooks and World Lorebook integration', () => {
  it('an Ensemble turn hands the world defaults to the Director, the Narrator and the cast', async () => {
    const { store, campaign } = setupCampaignStore(CampaignType.Ensemble);
    try {
      store.updateCampaign(campaign.id, { worldDefault: Fixture.WorldDefaultFantasyKey });
      store.copyWorldDefaults(campaign.id);
      const turnReplies = [
        { text: Fixture.DirectorEnsembleHookReply },
        { chunks: [Fixture.NarrationKeepOne] },
        { chunks: [Fixture.MirraReply] },
      ];
      const { client, calls } = createScriptedClient([...turnReplies, ...turnReplies], store);
      const engine = createEnsembleEngine(store, client);

      await engine.runTurn({ campaignId: campaign.id, text: Fixture.TurnInputEnsemble });
      await engine.regenerateLastTurn({ campaignId: campaign.id });

      const [directorPrompt, narratorPrompt, castPrompt, , regeneratedNarratorPrompt] = calls.map(
        (call) => call.payload.messages.map((message) => message.content).join(Fixture.LineSeparator),
      );
      const line = GlossaryMatcher.Settings.WorldDefaultsLine;
      for (const prompt of [directorPrompt, narratorPrompt, castPrompt, regeneratedNarratorPrompt]) {
        assert.equal(prompt.split(line).length, Fixture.Two);
      }
    } finally {
      store.close();
    }
  });

  it('validates campaignHooks, packs hooks in Solo & Ensemble prompts, updates Solo rule 4, and parses hook tags', async () => {
    const { store, campaign, player, mirra } = setupCampaignStore(CampaignType.Ensemble);
    try {
      const characters = [player, mirra];
      await assert.rejects(
        () => Director.planTurn({
          campaign,
          characters,
          preState: campaign.sceneState,
          turnInput: Fixture.TurnInputEnsemble,
          mode: TurnMode.Normal,
          encounterRoll: createIdleEncounterRoll(),
          campaignHooks: Fixture.HookOneCode,
          model: Fixture.ModelDirector,
          client: { complete: async () => ({ text: Fixture.EmptyText }) },
        }),
        TypeError,
      );

      const hookOne = store.createCampaignHook(campaign.id, { text: Fixture.HookOneText });
      const hookTwo = store.createCampaignHook(campaign.id, {
        text: Fixture.HookTwoText,
        status: HookStatus.Active,
      });
      store.createCampaignHook(campaign.id, {
        text: Fixture.HookThreeText,
        status: HookStatus.Resolved,
        consequence: Fixture.HookConsequenceText,
      });
      const hooks = store.listCampaignHooks(campaign.id);

      const { client: ensembleClient, calls: ensembleCalls } = createScriptedClient(
        [{ text: Fixture.DirectorEnsembleHookReply }],
        store,
      );
      const ensembleResult = await Director.planTurn({
        campaign,
        characters,
        preState: campaign.sceneState,
        turnInput: Fixture.TurnInputEnsemble,
        mode: TurnMode.Normal,
        encounterRoll: createIdleEncounterRoll(),
        campaignHooks: hooks,
        model: Fixture.ModelDirector,
        client: ensembleClient,
        budget: RequestBudget.create({
          contextLength: Fixture.BudgetContext,
          replyReserve: Fixture.BudgetReserve,
          charsPerToken: Fixture.Four,
        }),
      });

      const ensembleSys = ensembleCalls[Fixture.Zero].payload.messages[Fixture.Zero].content;
      const ensembleUser = ensembleCalls[Fixture.Zero].payload.messages[Fixture.One].content;
      assert.equal(ensembleSys.includes(Director.Settings.CampaignHooksRule), true);
      assert.equal(ensembleSys.includes(Fixture.HookStartFormatHint), true);
      assert.equal(ensembleSys.includes(Fixture.HookResolveFormatHint), true);
      assert.equal(ensembleUser.includes(Fixture.UnusedOpenTag), true);
      assert.equal(ensembleUser.includes(Fixture.ActiveOpenTag), true);
      assert.equal(ensembleUser.includes(hookOne.code), true);
      assert.equal(ensembleUser.includes(hookTwo.code), true);
      assert.equal(ensembleUser.includes(Fixture.HookThreeText), false);
      assert.deepEqual(ensembleResult.plan.hookStarts, [Fixture.HookOneCode]);
      assert.deepEqual(ensembleResult.plan.hookResolves, [
        { code: Fixture.HookTwoCode, consequence: 'Covenant scouts returned empty-handed.' },
      ]);

      const { store: soloStore, campaign: soloCampaign, player: soloPlayer } = setupCampaignStore(CampaignType.Solo);
      try {
        soloStore.createCampaignHook(soloCampaign.id, { text: Fixture.HookOneText });
        const soloHooks = soloStore.listCampaignHooks(soloCampaign.id);
        const { client: soloClient, calls: soloCalls } = createScriptedClient(
          [
            { text: Fixture.DirectorValidHookSoloReply },
            { text: Fixture.DirectorMissedText },
            { text: Fixture.DirectorMissedText },
          ],
          soloStore,
        );

        const soloResult = await Director.planTurn({
          campaign: soloCampaign,
          characters: [soloPlayer],
          preState: soloCampaign.sceneState,
          turnInput: Fixture.PlayerWaitAction,
          mode: TurnMode.Normal,
          encounterRoll: createIdleEncounterRoll(),
          campaignHooks: soloHooks,
          model: Fixture.ModelDirector,
          client: soloClient,
        });

        const soloSys = soloCalls[Fixture.Zero].payload.messages[Fixture.Zero].content;
        const soloUser = soloCalls[Fixture.Zero].payload.messages[Fixture.One].content;
        assert.equal(soloSys.includes(Fixture.SoloNewRulePhrase), true);
        assert.equal(soloSys.includes(Fixture.SoloOldRulePhrase), false);
        assert.equal(soloSys.includes(Fixture.SoloOldIndexPhrase), false);
        assert.equal(soloSys.includes(Director.Settings.CampaignHooksRule), true);
        assert.equal(soloSys.includes(Fixture.HookStartFormatHint), true);
        assert.equal(soloUser.includes(Fixture.UnusedOpenTag), true);
        assert.deepEqual(soloResult.plan.hookStarts, [Fixture.HookOneCode]);
        assert.deepEqual(soloResult.plan.hookResolves, []);

        const missedResult = await Director.planTurn({
          campaign: soloCampaign,
          characters: [soloPlayer],
          preState: soloCampaign.sceneState,
          turnInput: Fixture.PlayerWaitAction,
          mode: TurnMode.Normal,
          encounterRoll: createIdleEncounterRoll(),
          campaignHooks: soloHooks,
          model: Fixture.ModelDirector,
          client: soloClient,
        });
        assert.equal(missedResult.plan.directorMissed, true);
        assert.deepEqual(missedResult.plan.hookStarts, []);
        assert.deepEqual(missedResult.plan.hookResolves, []);
      } finally {
        soloStore.close();
      }
    } finally {
      store.close();
    }
  });

  it('isolates World Lorebook secrets and campaign hooks from CharacterBrain while handing started-hook lore to Narrator', async () => {
    const { store, campaign } = setupCampaignStore(CampaignType.Ensemble);
    try {
      store.createGlossaryEntry(campaign.id, {
        term: Fixture.RegencyTerm,
        category: LoreCategory.Faction,
        aliases: [...Fixture.RegencyAliases],
        definition: Fixture.RegencyDef,
        secretNotes: Fixture.RegencySecret,
        alwaysActive: false,
      });
      store.createGlossaryEntry(campaign.id, {
        term: Fixture.CovenantTerm,
        category: LoreCategory.Rule,
        aliases: [],
        definition: Fixture.CovenantDef,
        secretNotes: Fixture.CovenantSecret,
        alwaysActive: true,
      });
      store.createCampaignHook(campaign.id, { text: Fixture.HookOneText });
      store.createCampaignHook(campaign.id, {
        text: Fixture.HookTwoText,
        status: HookStatus.Active,
      });

      const { client, calls } = createScriptedClient(
        [
          { text: Fixture.DirectorEnsembleHookReply },
          { chunks: [Fixture.NarrationKeepOne] },
          { chunks: [Fixture.MirraReply] },
        ],
        store,
      );

      const engine = createEnsembleEngine(store, client);

      const emittedEvents = [];
      const turnResult = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.TurnInputEnsemble,
        emit: (packet) => {
          emittedEvents.push(packet);
        },
      });

      assert.equal(calls.length, Fixture.Three);
      const directorUser = calls[Fixture.Zero].payload.messages[Fixture.One].content;
      assert.equal(directorUser.includes(Fixture.UnusedOpenTag), true);
      assert.equal(directorUser.includes(Fixture.ActiveOpenTag), true);
      assert.equal(directorUser.includes(Fixture.CovenantSecret), true);
      assert.equal(directorUser.includes(Fixture.SoloNewIndexPhrase), true);

      const narratorMessages = calls[Fixture.One].payload.messages.map((msg) => msg.content).join('\n');
      assert.equal(narratorMessages.includes(Fixture.UnusedOpenTag), false);
      assert.equal(narratorMessages.includes(Fixture.ActiveOpenTag), false);
      assert.equal(narratorMessages.includes(Fixture.HookTwoText), false);
      assert.equal(narratorMessages.includes(Fixture.RegencyDef), true);
      assert.equal(narratorMessages.includes(Fixture.RegencySecret), true);
      assert.equal(narratorMessages.includes(Fixture.CovenantSecret), true);

      const brainMessages = calls[Fixture.Two].payload.messages.map((msg) => msg.content).join('\n');
      assert.equal(brainMessages.includes(Fixture.UnusedOpenTag), false);
      assert.equal(brainMessages.includes(Fixture.ActiveOpenTag), false);
      assert.equal(brainMessages.includes(Fixture.HookTwoText), false);
      assert.equal(brainMessages.includes(Fixture.CovenantDef), true);
      assert.equal(brainMessages.includes(Fixture.CovenantSecret), false);
      assert.equal(brainMessages.includes(Fixture.RegencySecret), false);
      assert.equal(brainMessages.includes(GlossaryMatcher.Settings.SecretPrefix), false);

      assert.equal(turnResult.hooks.length, Fixture.Two);
      assert.equal(turnResult.hooks[Fixture.Zero].status, HookStatus.Active);
      assert.equal(turnResult.hooks[Fixture.One].status, HookStatus.Resolved);

      const committedEvent = emittedEvents.find((event) => event.event === Fixture.EventCommitted);
      assert.notEqual(committedEvent, undefined);
      assert.equal(committedEvent.data.hooks.length, Fixture.Two);
      assert.equal(committedEvent.data.hooks[Fixture.Zero].status, HookStatus.Active);
    } finally {
      store.close();
    }
  });

  it('orders hook application before SceneGate so invalid H99 never unlocks encounterArrived while valid H1 does and rolls back', async () => {
    const { store, campaign } = setupCampaignStore(CampaignType.Solo);
    try {
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          busyLevel: BusyLevel.Sparse,
          setting: SceneSetting.Outdoors,
        },
      });
      store.createGlossaryEntry(campaign.id, {
        term: Fixture.RegencyTerm,
        category: LoreCategory.Faction,
        aliases: [...Fixture.RegencyAliases],
        definition: Fixture.RegencyDef,
        secretNotes: Fixture.RegencySecret,
        alwaysActive: false,
      });
      store.createCampaignHook(campaign.id, { text: Fixture.HookOneText });

      const { client, calls } = createScriptedClient(
        [
          { text: Fixture.DirectorInvalidHookReply },
          { chunks: [Fixture.NarrationKeepOne] },
          { text: Fixture.DirectorValidHookSoloReply },
          { chunks: [Fixture.NarrationKeepTwo] },
          { text: Fixture.DirectorResolveHookReply },
          { chunks: [Fixture.NarrationKeepOne] },
          { text: Fixture.DirectorMissedText },
          { text: Fixture.DirectorMissedText },
          { chunks: [Fixture.NarrationKeepTwo] },
        ],
        store,
      );

      const engine = new TurnEngine({
        store,
        client,
        scribeService: {
          loadState: () => ({
            log: { read: {}, revision: Fixture.Zero },
            state: { subjects: [], facts: [], threads: [], scenes: [] },
          }),
          updateMemory: async () => ({ updated: false }),
        },
        pedantService: null,
        modelCatalog: createCatalogStub(),
      });

      const invalidTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PlayerWaitAction,
      });
      assert.equal(invalidTurn.sceneState.busyLevel, BusyLevel.Sparse);
      assert.equal(invalidTurn.sceneState.setting, SceneSetting.Outdoors);
      assert.equal(invalidTurn.hooks[Fixture.Zero].status, HookStatus.Unused);
      assert.equal(
        invalidTurn.plan.gateRejections.some(
          (item) => item.kind === Fixture.HookRejectionKind && item.reason === Fixture.UnknownHookReason && item.code === Fixture.HookUnknownCode,
        ),
        true,
      );
      assert.equal(
        invalidTurn.plan.gateRejections.some(
          (item) => item.kind === SceneGate.Settings.RejectionKind.Busy && item.reason === Fixture.EnvBlockedReason,
        ),
        true,
      );

      const validTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PlayerFollowUpAction,
      });
      assert.equal(validTurn.sceneState.busyLevel, BusyLevel.Packed);
      assert.equal(validTurn.sceneState.setting, SceneSetting.Indoors);
      assert.equal(validTurn.hooks[Fixture.Zero].status, HookStatus.Active);
      assert.equal(validTurn.hooks[Fixture.Zero].startedTurnSeq, validTurn.assistantTurn.seq);

      const validNarratorSystem = calls[Fixture.Three].payload.messages[Fixture.Zero].content;
      assert.equal(validNarratorSystem.includes(Fixture.RegencyDef), true);
      assert.equal(validNarratorSystem.includes(Fixture.RegencySecret), true);

      const resolvedTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PlayerFollowUpAction,
      });
      assert.equal(resolvedTurn.hooks[Fixture.Zero].status, HookStatus.Resolved);
      assert.equal(resolvedTurn.hooks[Fixture.Zero].consequence, Fixture.HookConsequenceText);

      const regenMissed = await engine.regenerateLastTurn({ campaignId: campaign.id });
      assert.equal(regenMissed.plan.directorMissed, true);
      assert.equal(regenMissed.hooks[Fixture.Zero].status, HookStatus.Active);
      assert.equal(regenMissed.hooks[Fixture.Zero].consequence, Fixture.EmptyText);

      const deletedResolved = engine.deleteLastTurnPair({ campaignId: campaign.id });
      assert.equal(deletedResolved.restoredHooks.length, Fixture.One);
      assert.equal(deletedResolved.restoredHooks[Fixture.Zero].status, HookStatus.Active);

      const deletedStarted = engine.deleteLastTurnPair({ campaignId: campaign.id });
      assert.equal(deletedStarted.restoredHooks[Fixture.Zero].status, HookStatus.Unused);
      assert.equal(deletedStarted.restoredHooks[Fixture.Zero].startedTurnSeq, null);
    } finally {
      store.close();
    }
  });

  it('preserves existing hooks when regenerating a pre-Stage-5 pair and rolls back standalone encounter hooks', async () => {
    const { store, campaign, player } = setupCampaignStore(CampaignType.Solo);
    try {
      const legacyPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Fixture.LegacyUserText,
          sceneNumber: Fixture.One,
          witnessIds: [player.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: Fixture.LegacyUserText,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Fixture.LegacyAssistantText,
          sceneNumber: Fixture.One,
          witnessIds: [player.id],
          directorPlan: null,
          truncated: false,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: 'Narrator',
            text: Fixture.LegacyAssistantText,
          },
        ],
        nextSceneState: campaign.sceneState,
      });
      assert.equal(legacyPair.userTurn.hooksBefore, null);
      assert.equal(legacyPair.assistantTurn.hooksBefore, null);

      store.createCampaignHook(campaign.id, { text: Fixture.HookOneText });

      const { client } = createScriptedClient(
        [
          { text: Fixture.DirectorValidHookSoloReply },
          { chunks: [Fixture.NarrationKeepOne] },
          { text: Fixture.DirectorValidHookSoloReply },
          { chunks: [Fixture.NarrationKeepTwo] },
          { text: Fixture.DirectorResolveHookReply },
          { chunks: [Fixture.NarrationKeepOne] },
        ],
        store,
      );

      const engine = new TurnEngine({
        store,
        client,
        scribeService: {
          loadState: () => ({
            log: { read: {}, revision: Fixture.Zero },
            state: { subjects: [], facts: [], threads: [], scenes: [] },
          }),
          updateMemory: async () => ({ updated: false }),
        },
        pedantService: null,
        modelCatalog: createCatalogStub(),
      });

      const regeneratedLegacy = await engine.regenerateLastTurn({ campaignId: campaign.id });
      assert.equal(regeneratedLegacy.hooks.length, Fixture.One);
      assert.equal(regeneratedLegacy.hooks[Fixture.Zero].status, HookStatus.Active);
      assert.equal(Array.isArray(regeneratedLegacy.assistantTurn.hooksBefore), true);
      assert.equal(regeneratedLegacy.assistantTurn.hooksBefore[Fixture.Zero].status, HookStatus.Unused);

      const deletedLegacy = engine.deleteLastTurnPair({ campaignId: campaign.id });
      assert.equal(deletedLegacy.restoredHooks[Fixture.Zero].status, HookStatus.Unused);

      const standaloneTurn = engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.EmptyText,
        mode: TurnMode.Encounter,
      });
      const standaloneCommitted = await standaloneTurn;
      assert.equal(standaloneCommitted.userTurn, null);
      assert.equal(standaloneCommitted.hooks[Fixture.Zero].status, HookStatus.Active);

      const standaloneRegen = await engine.regenerateLastTurn({ campaignId: campaign.id });
      assert.equal(standaloneRegen.hooks[Fixture.Zero].status, HookStatus.Unused);

      const standaloneDeleted = engine.deleteLastTurnPair({ campaignId: campaign.id });
      assert.equal(standaloneDeleted.restoredHooks[Fixture.Zero].status, HookStatus.Unused);
    } finally {
      store.close();
    }
  });
});

describe('Stage 5 CampaignGeneratorService.generateGlossary fixes & ZetaPlotStructurer/Importer', () => {
  it('excludes player/cast names & aliases, strips placeholder aliases, and parses typed multiline lore & malformed nested tags', async () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      store.updateSettings({
        models: { director: Fixture.ModelDirector },
      });
      const { client, calls } = createScriptedClient(
        [{ text: Fixture.GeneratorExcludedAndTypedXml }],
        store,
      );
      const service = new CampaignGeneratorService({
        store,
        client,
        modelCatalog: createCatalogStub(),
      });

      const entries = await service.generateGlossary({
        scenario: { title: Fixture.CampaignTitle, premise: Fixture.Premise },
        player: { name: Fixture.PlayerName, aliases: [...Fixture.PlayerAliases] },
        cast: [
          { name: Fixture.CastName, aliases: [...Fixture.CastAliases], archived: false },
          { name: Fixture.ArchivedCastName, aliases: [...Fixture.ArchivedCastAliases], archived: true },
        ],
        count: Fixture.Ten,
      });

      const systemPrompt = calls[Fixture.Zero].payload.messages[Fixture.Zero].content;
      assert.equal(systemPrompt.includes(Fixture.PlayerName), true);
      assert.equal(systemPrompt.includes(Fixture.CastAliases[Fixture.Zero]), true);
      assert.equal(systemPrompt.includes(Fixture.ArchivedCastName), false);
      assert.equal(systemPrompt.includes('never write "None" or "N/A"'), true);

      assert.equal(entries.length, Fixture.Four);
      assert.equal(entries[Fixture.Zero].term, Fixture.ExpectedRangerTerm);
      assert.equal(entries[Fixture.Zero].category, LoreCategory.Lore);
      assert.deepEqual(entries[Fixture.Zero].aliases, [Fixture.ExpectedRangerAlias]);
      assert.equal(entries[Fixture.Zero].definition, Fixture.ExpectedRangerDef);
      assert.equal(entries[Fixture.Zero].secretNotes, Fixture.ExpectedRangerSecret);
      assert.equal(entries[Fixture.Zero].alwaysActive, true);

      assert.equal(entries[Fixture.One].term, Fixture.ExpectedSpireTerm);
      assert.equal(entries[Fixture.One].category, LoreCategory.Location);
      assert.deepEqual(entries[Fixture.One].aliases, []);
      assert.equal(entries[Fixture.One].definition, Fixture.ExpectedSpireDef);
      assert.equal(entries[Fixture.One].secretNotes, Fixture.EmptyText);

      assert.equal(entries[Fixture.Two].term, Fixture.ExpectedSealTerm);
      assert.equal(entries[Fixture.Two].category, LoreCategory.Rule);
      assert.deepEqual(entries[Fixture.Two].aliases, []);
      assert.equal(entries[Fixture.Two].definition, Fixture.ExpectedSealDef);
      assert.equal(entries[Fixture.Two].secretNotes, Fixture.EmptyText);

      assert.equal(entries[Fixture.Three].term, Fixture.ExpectedVaultTerm);
      assert.equal(entries[Fixture.Three].category, LoreCategory.Item);
      assert.equal(entries[Fixture.Three].definition, Fixture.ExpectedVaultDef);
    } finally {
      store.close();
    }
  });

  it('structures and imports campaign hooks and typed multiline World Lorebook entries through ZetaPlotImporter', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Fixture.TempPrefix));
    tempDirs.push(tempDir);

    const overlongHook = Fixture.CharH.repeat(Fixture.OverHookLen);
    const call1WithOverlongHook = [
      Fixture.ZetaCall1Xml,
      `<hook>${overlongHook}</hook>`,
    ].join(Fixture.LineSeparator);

    const exportPath = path.join(tempDir, Fixture.ZetaExportFile);
    fs.writeFileSync(
      exportPath,
      JSON.stringify({
        format: ZetaPlotReader.Settings.ExpectedFormat,
        version: ZetaPlotReader.Settings.ExpectedVersion,
        plot: {
          name: Fixture.ZetaTitle,
          shortDescription: Fixture.ZetaPremise,
          characters: [{ name: Fixture.CastName, description: Fixture.MirraReply }],
          opening: [{ speaker: 'Narrator', text: Fixture.NarrationKeepOne }],
        },
        profile: {
          name: Fixture.PlayerName,
          description: Fixture.Premise,
        },
      }),
    );

    const parsedPlot = ZetaPlotReader.parse(fs.readFileSync(exportPath, 'utf8'));
    const deterministic = ZetaPlotStructurer.buildDeterministicPayload(parsedPlot);
    assert.deepEqual(deterministic.wizardPayload.hooks, []);

    const dbPath = path.join(tempDir, 'worlds.sqlite');
    const setupStore = new SqliteStore(dbPath);
    setupStore.updateSettings({ models: { director: Fixture.ModelDirector } });
    setupStore.close();

    const dummyStore = new SqliteStore(Fixture.MemoryDb);
    try {
      const { client: dryClient } = createScriptedClient(
        [
          { text: call1WithOverlongHook },
          { text: Fixture.ZetaPlayerReply },
          { text: Fixture.ZetaMirraReply },
        ],
        dummyStore,
      );
      const drySummary = await ZetaPlotImporter.run({
        exportPath,
        dbPath,
        dryRun: true,
        allowedRoots: [tempDir],
        client: dryClient,
      });
      assert.equal(drySummary.glossaryCount, Fixture.Two);
      assert.equal(drySummary.hookCount, Fixture.Three);
      assert.equal(drySummary.builderPayload.hooks[Fixture.Two].length, Fixture.MaxHookLen);

      const { client: importClient } = createScriptedClient(
        [
          { text: call1WithOverlongHook },
          { text: Fixture.ZetaPlayerReply },
          { text: Fixture.ZetaMirraReply },
        ],
        dummyStore,
      );
      const importSummary = await ZetaPlotImporter.run({
        exportPath,
        dbPath,
        allowedRoots: [tempDir],
        client: importClient,
      });
      assert.equal(importSummary.glossaryCount, Fixture.Two);
      assert.equal(importSummary.hookCount, Fixture.Three);

      const verifyStore = new SqliteStore(dbPath);
      try {
        const persistedHooks = verifyStore.listCampaignHooks(importSummary.campaignId);
        assert.equal(persistedHooks.length, Fixture.Three);
        assert.equal(persistedHooks[Fixture.Zero].code, Fixture.HookOneCode);
        assert.equal(persistedHooks[Fixture.Zero].text, Fixture.ZetaHookOne);
        assert.equal(persistedHooks[Fixture.Zero].status, HookStatus.Unused);
        assert.equal(persistedHooks[Fixture.One].code, Fixture.HookTwoCode);
        assert.equal(persistedHooks[Fixture.One].text, Fixture.ZetaHookTwo);

        const persistedGlossary = verifyStore.listGlossaryEntries(importSummary.campaignId, {
          limit: Fixture.Fifty,
        }).items;
        assert.equal(persistedGlossary.length, Fixture.Two);
        const regencyEntry = persistedGlossary.find((entry) => entry.term === Fixture.RegencyTerm);
        assert.notEqual(regencyEntry, undefined);
        assert.equal(regencyEntry.category, LoreCategory.Faction);
        assert.deepEqual(regencyEntry.aliases, [...Fixture.RegencyAliases]);
        assert.equal(regencyEntry.definition, Fixture.ZetaLoreDefOne);
        assert.equal(regencyEntry.secretNotes, Fixture.ZetaLoreSecretOne);

        const fallbackEntry = persistedGlossary.find((entry) => entry.term === 'Fallback Term');
        assert.notEqual(fallbackEntry, undefined);
        assert.equal(fallbackEntry.category, LoreCategory.Lore);
        assert.equal(fallbackEntry.definition, Fixture.ZetaLoreDefTwo);
        assert.equal(fallbackEntry.secretNotes, Fixture.EmptyText);
      } finally {
        verifyStore.close();
      }
    } finally {
      dummyStore.close();
    }
  });
});

describe('Task C1: End-to-end 3-tier glossary RAG & Director NPC knowledge domains', () => {
  const depthSuite = Object.freeze({
    TarynSlug: 'taryn',
    TarynName: 'Taryn',
    MorwenSlug: 'morwen',
    MorwenName: 'Morwen',
    MainTier: 'main',
    DomainArcane: 'arcane',
    DomainNobility: 'nobility',
    DomainMilitary: 'military',
    SpecialistTerm: 'Pre-Schism Runes',
    SpecialistDeep: 'Pre-Schism rune geometry anchors planar wards along ley lines.',
    TwoTierTerm: 'Covenant Seals',
    TwoTierCommon: 'Ancient wax-and-iron wards marking royal treaties.',
    TwoTierDeep: 'True Covenant Seals bind bloodline oaths across generations.',
    TwoTierSecret: 'Calderon mages forged three counter-seals.',
    TurnInput: 'We examine the Pre-Schism Runes beside the Covenant Seals while Archivist Renn approaches.',
    DirectorReply: [
      '<scene changed="no">Obsidian Keep | day 1 | Morning | public</scene>',
      '<duration>short</duration>',
      '<busy>sparse</busy>',
      '<setting>indoors</setting>',
      '<situation>Archivist Renn approaches the rune dais alongside Taryn and Morwen.</situation>',
      '<input>player</input>',
      '<encounter accepted="no"></encounter>',
      '<pacing>intimate_deep</pacing>',
      '<narrator>Archivist Renn steps beside the dais holding a brass caliper.</narrator>',
      '<npc_add handle="archivist-renn" name="Archivist Renn" presence="active" species="Human" gender="Male" age="Middle-aged" role="Archivist" demeanor="Measured" status="Inspecting runes" manner="Adjusts brass spectacles before speaking" wants="Catalog the seal markings" limit="Never alters a charter record" knowledge="Arcane, Nobility">Ink-stained sleeves and a waxed ledger</npc_add>',
      '<direction to="taryn" reacting="player">Examine the rune geometry.</direction>',
      '<direction to="morwen" reacting="player">Keep watch on the corridor.</direction>',
      '<style>investigation</style>',
    ].join('\n'),
    NarratorProse: 'Archivist Renn lowers his lantern over the carved rim.',
    TarynReply: '<thoughts>The seventh arc bends inward.</thoughts><reply>"Those angles are Pre-Schism," Taryn says.</reply><next>none</next>',
    MorwenReply: '<thoughts>Keep the flank clear.</thoughts><reply>"Looks like old treaty wax to me," Morwen murmurs.</reply><next>none</next>',
    ExpectedDirectorDomainsText: 'Active campaign knowledge domains: arcane, military.',
    ExpectedNpcKnowledgeLine: 'Knowledge: arcane, nobility',
    ExpectedNarratorDeepLine: 'Deep knowledge [domains: arcane]: True Covenant Seals bind bloodline oaths across generations.',
    ExpectedCharacterDeepLine: 'Deep knowledge: True Covenant Seals bind bloodline oaths across generations.',
    ExpectedSpecialistDeepLine: 'Deep knowledge: Pre-Schism rune geometry anchors planar wards along ley lines.',
    ArchivistHandle: 'archivist-renn',
    ExpectedCallCount: 4,
    NarratorCallIndex: 1,
    TarynCallIndex: 2,
    MorwenCallIndex: 3,
  });

  it('propagates glossary domains to Director, persists NPC knowledge to SQLite, renders Knowledge in Narrator, and gates deepNotes per character', async () => {
    const { store, campaign, player } = setupCampaignStore(CampaignType.Ensemble);
    try {
      const taryn = store.createCharacter(campaign.id, {
        slug: depthSuite.TarynSlug,
        name: depthSuite.TarynName,
        isPlayer: false,
        tier: depthSuite.MainTier,
        knowledgeDomains: [depthSuite.DomainArcane],
      });
      const morwen = store.createCharacter(campaign.id, {
        slug: depthSuite.MorwenSlug,
        name: depthSuite.MorwenName,
        isPlayer: false,
        tier: depthSuite.MainTier,
        knowledgeDomains: [depthSuite.DomainMilitary],
      });
      store.updateCampaign(campaign.id, {
        sceneState: {
          ...store.getCampaign(campaign.id).sceneState,
          presentIds: [player.id, taryn.id, morwen.id],
        },
      });
      store.createGlossaryEntry(campaign.id, {
        term: depthSuite.SpecialistTerm,
        definition: Fixture.EmptyText,
        deepNotes: depthSuite.SpecialistDeep,
        knowledgeDomains: [depthSuite.DomainArcane],
      });
      store.createGlossaryEntry(campaign.id, {
        term: depthSuite.TwoTierTerm,
        definition: depthSuite.TwoTierCommon,
        deepNotes: depthSuite.TwoTierDeep,
        knowledgeDomains: [depthSuite.DomainArcane],
        secretNotes: depthSuite.TwoTierSecret,
      });

      const { client, calls } = createScriptedClient(
        [
          { text: depthSuite.DirectorReply },
          { chunks: [depthSuite.NarratorProse] },
          { chunks: [depthSuite.TarynReply] },
          { chunks: [depthSuite.MorwenReply] },
        ],
        store,
      );

      const engine = new TurnEngine({
        store,
        client,
        scribeService: {
          loadState: () => ({
            log: { read: {}, revision: Fixture.Zero },
            state: { subjects: [], facts: [], threads: [], scenes: [] },
          }),
          updateMemory: async () => ({ updated: false }),
        },
        pedantService: null,
        modelCatalog: createCatalogStub(),
      });

      await engine.runTurn({
        campaignId: campaign.id,
        text: depthSuite.TurnInput,
      });

      assert.equal(calls.length, depthSuite.ExpectedCallCount);

      const directorSystem = calls[Fixture.Zero].payload.messages[Fixture.Zero].content;
      assert.equal(directorSystem.includes(depthSuite.ExpectedDirectorDomainsText), true);

      const savedNpcs = store.listAllEncounterNpcs(campaign.id);
      const archivist = savedNpcs.find((npc) => npc.handle === depthSuite.ArchivistHandle);
      assert.notEqual(archivist, undefined);
      assert.deepEqual(archivist.knowledgeDomains, [depthSuite.DomainArcane, depthSuite.DomainNobility]);

      const narratorSystem = calls[depthSuite.NarratorCallIndex].payload.messages[Fixture.Zero].content;
      assert.equal(narratorSystem.includes(depthSuite.ExpectedNpcKnowledgeLine), true);
      assert.equal(narratorSystem.includes(depthSuite.ExpectedNarratorDeepLine), true);
      assert.equal(narratorSystem.includes(depthSuite.TwoTierSecret), true);
      assert.equal(narratorSystem.includes(Narrator.Settings.GlossaryKnowledgeDepthRule), true);

      const tarynSystem = calls[depthSuite.TarynCallIndex].payload.messages[Fixture.Zero].content;
      assert.equal(tarynSystem.includes(depthSuite.SpecialistTerm), true);
      assert.equal(tarynSystem.includes(depthSuite.ExpectedSpecialistDeepLine), true);
      assert.equal(tarynSystem.includes(depthSuite.TwoTierCommon), true);
      assert.equal(tarynSystem.includes(depthSuite.ExpectedCharacterDeepLine), true);
      assert.equal(tarynSystem.includes(depthSuite.TwoTierSecret), false);
      assert.equal(tarynSystem.includes(GlossaryMatcher.Settings.SecretPrefix), false);

      const morwenSystem = calls[depthSuite.MorwenCallIndex].payload.messages[Fixture.Zero].content;
      assert.equal(morwenSystem.includes(depthSuite.SpecialistTerm), false);
      assert.equal(morwenSystem.includes(depthSuite.SpecialistDeep), false);
      assert.equal(morwenSystem.includes(depthSuite.TwoTierCommon), true);
      assert.equal(morwenSystem.includes(depthSuite.TwoTierDeep), false);
      assert.equal(morwenSystem.includes(depthSuite.TwoTierSecret), false);
      assert.equal(morwenSystem.includes(GlossaryMatcher.Settings.SecretPrefix), false);
    } finally {
      store.close();
    }
  });
});
