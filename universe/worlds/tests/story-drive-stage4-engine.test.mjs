import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CampaignTypeProfile } from '../src/engine/CampaignTypeProfile.mjs';
import { CharacterBrain } from '../src/engine/CharacterBrain.mjs';
import { Director } from '../src/engine/Director.mjs';
import { EncounterNpcRoster } from '../src/engine/EncounterNpcRoster.mjs';
import { Narrator } from '../src/engine/Narrator.mjs';
import { RuleLines } from '../src/engine/RuleLines.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { CampaignGeneratorService } from '../src/generator/CampaignGeneratorService.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { RuleStage } from '../src/store/enums/RuleStage.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  SixHundredOne: 601,
  MaxPersonalityLength: 600,
  ContextLengthLarge: 32000,
  ReplyReserve: 200,
  ModelDirector: 'openai/gpt-4.1-mini',
  ModelComposer: 'openai/gpt-4.1',
  ModelMain: 'openai/gpt-4.1',
  ModelRecurring: 'openai/gpt-4.1-mini',
  ModelScribe: 'openai/gpt-4.1-mini',
  DrawHigh: 0.99,
  EmptyText: '',
  BlankSpaces: '   ',
  LineSeparator: '\n',
  FinishStop: 'stop',
  MethodComplete: 'complete',
  MethodStream: 'stream',
  LogScopeGate: 'scene.gate',
  LogLevelInfo: 'info',
  CampaignTitleEnsemble: 'Harbor Intrigue Stage 4',
  CampaignTitleSolo: 'Salt Road Solo Stage 4',
  Premise: 'A busy dockside guildhall under winter curfew.',
  LocationTavern: 'Lantern Tavern',
  LocationAlley: 'East Alley',
  TimeEvening: 'Evening',
  PlayerName: 'Frost',
  PlayerSlug: 'frost',
  CastNameLize: 'Lize',
  CastSlugLize: 'lize',
  CastAliasLize: 'Silver Fox',
  CastNameViola: 'Viola',
  CastSlugViola: 'viola',
  CastNameArchived: 'Retired Captain',
  CastSlugArchived: 'retired-captain',
  WalkOnHandleBroker: 'dock-broker',
  WalkOnNameBroker: 'Bram',
  WalkOnHandleGuard: 'gate-guard',
  WalkOnNameGuard: 'Corin',
  WalkOnSpecies: 'Human',
  WalkOnGender: 'Male',
  WalkOnAge: '30s',
  WalkOnRoleBroker: 'Harbor Broker',
  WalkOnDemeanorBroker: 'Guarded',
  WalkOnStatusBroker: 'Counting tallies',
  WalkOnAppearanceBroker: 'Wears an oiled wool coat and ink-stained gloves.',
  WalkOnMannerBroker: 'taps brass ring on ledger before answering',
  WalkOnWantsBroker: 'collect unpaid berth fees before closing',
  WalkOnLimitBroker: 'never breaks a stamped harbor writ',
  WalkOnUpdatedManner: 'drums impatiently on the rail',
  WalkOnUpdatedWants: 'extract double tariff immediately',
  WalkOnUpdatedLimit: 'refuses violence in view of wardens',
  RuleD10: 'D10',
  RuleN14: 'N14',
  RuleRoleplaySceneFragment: 'You are generating encounter NPC cards for a roleplay scene.',
  RuleLegacySoloSceneFragment: 'solo roleplay scene',
  RuleAvoidCastHeader: 'CAST MEMBERS TO AVOID COLLIDING WITH:',
  RuleBehaviouralFragment: 'describe manner by concrete observable behaviour',
  RulePlaceNativeFragment: 'when the player turns to someone',
  RuleSceneAwareStanceFragment: 'Scene-checked encounter stance:',
  RuleWalkOnIntentFragment: 'Walk-on macro intent:',
  RuleCastRosterNeverAddFragment: 'NEVER emit <npc_add> for named cast members listed in CAST ROSTER',
  RuleEnsembleNarratorDriveFragment: 'Drive active walk-on NPCs in <active_encounters> from their manner and wants within their limit',
  RuleEnsembleNarratorCanonFragment: '<active_encounters>',
  RuleSoloNarratorLimitFragment: 'core manner, wants, and limit unless the player overrides them',
  MannerLabel: 'Manner:',
  WantsLabel: 'Wants:',
  LimitLabel: 'Limit:',
  MannerTemplateAttr: 'manner="{behavioural manner}"',
  WantsTemplateAttr: 'wants="{scene goal}"',
  LimitTemplateAttr: 'limit="{line not crossed}"',
  MannerGenAttr: 'manner="..."',
  WalkOnsEnterField: 'walkOnsEnter',
  ClerkManner: 'wipes spectacles on sleeve',
  ClerkWants: 'deliver the harbor audit',
  ClerkLimit: 'never hands over sealed rolls',
  StepOutAlleyText: 'I step out into the alley.',
  GeneratorCustomPrompt: 'Add a shrewd harbor broker.',
  ExpectedSanitizedWants: 'secure gold',
  ExpectedSanitizedLimit: 'never strikes first',
  DummyCampaignId: 'c1',
  NonLatinCastAlias: '銀狐',
  NonLatinWalkOnHandle: 'guard-1',
  NonLatinWalkOnName: 'Страж',
  FallbackHandleNpc: 'npc',
  FallbackNpcAppearance: 'Nameless dockhand in an oilskin cloak.',
  NonLatinNpcAppearance: 'Watchman at the gate.',
  ImportedUserText: 'We step inside the tavern.',
  ImportedAssistantText: 'Rain patters on the slate roof.',
  DepartedOpenTag: '<departed_encounters>',
  ActiveOpenTag: '<active_encounters>',
  StageNoteOpen: '[Stage note]',
  StageNoteClose: '[/Stage note]',
  LegacyFallbackText: '*(Encounter)*',
  PrivateThoughtOnlyText: '((I suspect Bram is hiding the ledger.)) I adjust my cloak.',
  MentionedPlayerText: 'I look straight at Bram across the counter.',
  NonEmptyEncounterText: 'I kick the tavern door open.',
  OocNudgeOne: 'Keep the broker tense but polite.',
  DirectionBeatGoal: 'React to the harbor news.',
  NarratorDirectiveText: 'The broker eyes the door while Lize steps forward.',
  NarratorProseOne: '@Bram:\nBram tapped his brass ring against the ledger. "Berth fees first."\n@:\nLanterns swayed in the draft.',
  NarratorProseTwo: '@Bram:\nBram snapped his ledger shut and backed toward the stairs.',
  NarratorProseRegen: 'The dockside bell tolls twice through the fog.',
  OpeningProse: 'Rain taps the shuttered glass.',
  CharacterThoughts: 'Keep watch.',
  CharacterReplyOne: '"He is stalling for time," she said softly.',
  CharacterReplyTwo: '"Check the harbor manifest," she murmured.',
  ScribeFactOp: '=== FACTS\nLize | condition | noticed the ledger | #1',
  ScribeEmptyOp: '=== FACTS\n',
  AbortedMessage: 'Stream aborted mid-reply.',
  ForcedRelationWary: 'Wary',
  BadCastString: 'not-an-array',
  PersonalityRejectionKind: 'npc_personality',
  PersonalityRejectionReason: 'npc_personality_blocked',
  ActiveWalkOnsSectionHeader: 'ACTIVE WALK-ONS:',
  WalkOnsTagSnippet: '<walkons',
  LongPersonalityChar: 'p',
  LongPersonalityPrefix: 'leans <bold>\u0007 ',
  TestPromptText: 'Hello there.',
  DirectionStub: Object.freeze({ reacting: 'Frost', beatGoal: 'Answer cleanly.' }),
  EmptyEncounterRoll: Object.freeze({
    triggered: false,
    forced: false,
    plausibilityRequired: false,
    targetKind: null,
    stance: null,
  }),
  SoloEmptyEncounterRoll: Object.freeze({
    triggered: false,
    forced: false,
    plausibilityRequired: false,
    targetKind: null,
    stance: null,
    slots: Object.freeze([]),
  }),
  InvalidNonStrings: Object.freeze([null, 42, Object.freeze({})]),
});

/**
 * @param {string} [campaignType]
 * @param {{forcedRelation?: string, scribeInterval?: number, pedantEnabled?: boolean}} [options]
 * @returns {{store: SqliteStore, campaign: object, player: object, lize: object, viola: object, archivedChar: object}}
 * @throws {Error}
 */
function createWorldFixture(campaignType = CampaignType.Ensemble, options = {}) {
  const {
    forcedRelation = Fixture.EmptyText,
    scribeInterval = Fixture.One,
    pedantEnabled = false,
  } = options;
  const store = new SqliteStore(Fixture.MemoryDb);
  store.updateSettings({
    models: {
      director: Fixture.ModelDirector,
      composer: Fixture.ModelComposer,
      main: Fixture.ModelMain,
      recurring: Fixture.ModelRecurring,
      scribe: Fixture.ModelScribe,
    },
    replyReserve: Fixture.ReplyReserve,
    pedantEnabled,
  });
  const campaign = store.createCampaign({
    title: campaignType === CampaignType.Solo ? Fixture.CampaignTitleSolo : Fixture.CampaignTitleEnsemble,
    campaignType,
    premise: Fixture.Premise,
    scribeInterval,
    encounterConfig: { forcedRelation },
    sceneState: {
      sceneNumber: Fixture.One,
      day: Fixture.One,
      timeLabel: Fixture.TimeEvening,
      location: Fixture.LocationTavern,
      sceneType: SceneType.Public,
      busyLevel: BusyLevel.Busy,
      setting: SceneSetting.Indoors,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      style: SceneStyle.None,
    },
  });
  const player = store.createCharacter(campaign.id, {
    name: Fixture.PlayerName,
    slug: Fixture.PlayerSlug,
    isPlayer: true,
    card: { personalitySummary: 'Quiet investigator.' },
  });
  store.updateCampaign(campaign.id, { playerCharacterId: player.id });
  const lize = store.createCharacter(campaign.id, {
    name: Fixture.CastNameLize,
    slug: Fixture.CastSlugLize,
    aliases: [Fixture.CastAliasLize],
    card: { personalitySummary: 'Sharp-eyed courier.' },
  });
  const viola = store.createCharacter(campaign.id, {
    name: Fixture.CastNameViola,
    slug: Fixture.CastSlugViola,
    card: { personalitySummary: 'Harbor apothecary.' },
  });
  const createdArchivedChar = store.createCharacter(campaign.id, {
    name: Fixture.CastNameArchived,
    slug: Fixture.CastSlugArchived,
    card: { personalitySummary: 'Long retired.' },
  });
  const archivedChar = store.updateCharacter(campaign.id, createdArchivedChar.id, { archived: true });
  store.updateCampaign(campaign.id, {
    sceneState: {
      ...store.getCampaign(campaign.id).sceneState,
      presentIds: [player.id, lize.id],
    },
  });
  return {
    store,
    campaign: store.getCampaign(campaign.id),
    player,
    lize,
    viola,
    archivedChar,
  };
}

/**
 * @param {Array<object | ((context: {payload: object, callIndex: number}) => Promise<object> | object)>} entries
 * @returns {{client: {complete: (requestOptions: object) => Promise<object>, stream: (requestOptions: object) => Promise<object>}, calls: Array<{kind: string, payload: object}>}}
 * @throws {Error}
 */
function createScriptedClient(entries) {
  const calls = [];
  let nextIndex = Fixture.Zero;
  /**
   * @param {string} kind
   * @param {object} payload
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async function invokeNext(kind, payload) {
    const callIndex = nextIndex;
    nextIndex += Fixture.One;
    calls.push({ kind, payload });
    if (callIndex >= entries.length) {
      throw new Error(`Unexpected model call #${callIndex} (${kind})`);
    }
    const entry = entries[callIndex];
    const resolved = typeof entry === 'function' ? await entry({ payload, callIndex }) : entry;
    if (kind === Fixture.MethodStream && typeof payload.onDelta === 'function' && typeof resolved.text === 'string') {
      await payload.onDelta(resolved.text);
    }
    return {
      text: resolved.text ?? Fixture.EmptyText,
      truncated: resolved.truncated === true,
      spendId: null,
      finishReason: Fixture.FinishStop,
    };
  }
  return {
    calls,
    client: {
      complete: (requestOptions) => invokeNext(Fixture.MethodComplete, requestOptions),
      stream: (requestOptions) => invokeNext(Fixture.MethodStream, requestOptions),
    },
  };
}

/**
 * @param {object} campaign
 * @returns {string}
 */
function buildEnsembleSchemaText(campaign) {
  return [
    `<scene changed="no">${campaign.sceneState.location} | day 1 | ${Fixture.TimeEvening} | ${SceneType.Public}</scene>`,
    '<situation>Lanterns sway over the counter.</situation>',
    '<input>player</input>',
    `<present>${Fixture.PlayerSlug}, ${Fixture.CastSlugLize}</present>`,
    '<remote></remote>',
    '<encounter accepted="yes">A harbor broker steps forward.</encounter>',
    '<pacing>focused_one</pacing>',
    `<narrator>${Fixture.NarratorDirectiveText}</narrator>`,
    `<direction to="${Fixture.CastSlugLize}" reacting="${Fixture.PlayerSlug}">${Fixture.DirectionBeatGoal}</direction>`,
    `<style>${SceneStyle.None}</style>`,
  ].join(Fixture.LineSeparator);
}

describe('Stage 4 Task 2: Profile split, Director Ensemble NPCs, and RuleLines isolation', () => {
  it('splits usesEncounterNpcs and usesSoloEncounterSlots and isolates D10/N14 from Ensemble RuleLines', () => {
    const ensembleProfile = CampaignTypeProfile.for(CampaignType.Ensemble);
    const soloProfile = CampaignTypeProfile.for(CampaignType.Solo);
    assert.equal(ensembleProfile.usesEncounterNpcs, true);
    assert.equal(ensembleProfile.usesSoloEncounterSlots, false);
    assert.equal(soloProfile.usesEncounterNpcs, true);
    assert.equal(soloProfile.usesSoloEncounterSlots, true);

    const fixture = createWorldFixture(CampaignType.Ensemble);
    try {
      const rules = fixture.store.listCampaignRules(fixture.campaign.id);
      const d10Rule = rules.find((rule) => rule.ruleId === Fixture.RuleD10);
      const n14Rule = rules.find((rule) => rule.ruleId === Fixture.RuleN14);
      assert.ok(d10Rule);
      assert.ok(n14Rule);

      const ensembleDirectorLines = RuleLines.core(rules, RuleStage.Director, { campaignType: CampaignType.Ensemble });
      const ensembleNarratorLines = RuleLines.core(rules, RuleStage.Narrator, { campaignType: CampaignType.Ensemble });
      const soloDirectorLines = RuleLines.core(rules, RuleStage.Director, { campaignType: CampaignType.Solo });
      const soloNarratorLines = RuleLines.core(rules, RuleStage.Narrator, { campaignType: CampaignType.Solo });

      assert.equal(ensembleDirectorLines.some((line) => line.includes(d10Rule.text)), false);
      assert.equal(ensembleNarratorLines.some((line) => line.includes(n14Rule.text)), false);
      assert.equal(soloDirectorLines.some((line) => line.includes(d10Rule.text)), true);
      assert.equal(soloNarratorLines.some((line) => line.includes(n14Rule.text)), true);
    } finally {
      fixture.store.close();
    }
  });

  it('parses Ensemble <direction> + <npc_*> with personality, drops <walkons>, packs <active_encounters>/<departed_encounters>, and injects Stage 4 rules', async () => {
    const fixture = createWorldFixture(CampaignType.Ensemble);
    try {
      const { store, campaign, player, lize, viola } = fixture;
      const activeNpc = store.createEncounterNpc(campaign.id, {
        handle: Fixture.WalkOnHandleBroker,
        name: Fixture.WalkOnNameBroker,
        species: Fixture.WalkOnSpecies,
        gender: Fixture.WalkOnGender,
        age: Fixture.WalkOnAge,
        appearance: Fixture.WalkOnAppearanceBroker,
        role: Fixture.WalkOnRoleBroker,
        demeanor: Fixture.WalkOnDemeanorBroker,
        status: Fixture.WalkOnStatusBroker,
        manner: Fixture.WalkOnMannerBroker,
        wants: Fixture.WalkOnWantsBroker,
        limit: Fixture.WalkOnLimitBroker,
      });
      const createdDepartedNpc = store.createEncounterNpc(campaign.id, {
        handle: Fixture.WalkOnHandleGuard,
        name: Fixture.WalkOnNameGuard,
        species: Fixture.WalkOnSpecies,
      });
      const departedNpc = store.updateEncounterNpc(campaign.id, createdDepartedNpc.id, { active: false });

      const preStateWithoutWalkOns = {
        sceneNumber: Fixture.One,
        day: Fixture.One,
        timeLabel: Fixture.TimeEvening,
        location: Fixture.LocationTavern,
        sceneType: SceneType.Public,
        presentIds: [player.id, lize.id],
        remoteIds: [],
        offscreenNotes: {},
        style: SceneStyle.None,
      };

      const directorReply = [
        buildEnsembleSchemaText(campaign),
        `<npc_add handle="new-scribe" name="Ivo" species="Human" gender="Male" age="40s" role="Clerk" demeanor="Nervous" status="Arriving" manner="${Fixture.ClerkManner}" wants="${Fixture.ClerkWants}" limit="${Fixture.ClerkLimit}">Stooped clerk in damp wool.</npc_add>`,
        `<npc_update handle="${Fixture.WalkOnHandleBroker}" status="Suspicious" manner="${Fixture.WalkOnUpdatedManner}" wants="${Fixture.WalkOnUpdatedWants}" limit="${Fixture.WalkOnUpdatedLimit}"/>`,
        `<npc_leave handle="${Fixture.WalkOnHandleGuard}"/>`,
        `<npc_stay handle="${Fixture.WalkOnHandleBroker}"/>`,
        `<npc_return handle="${Fixture.WalkOnHandleGuard}" status="Returning"/>`,
        '<walkons enter="IgnoredWalkOn" leave="Bram"/>',
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedClient([{ text: directorReply }, { text: directorReply }]);

      const result = await Director.planTurn({
        campaign,
        characters: [player, lize, viola],
        preState: preStateWithoutWalkOns,
        turnInput: Fixture.MentionedPlayerText,
        mode: TurnMode.Normal,
        encounterRoll: Fixture.EmptyEncounterRoll,
        encounterNpcs: [activeNpc, departedNpc],
        model: Fixture.ModelDirector,
        client,
      });

      assert.equal(result.plan.responders.length, Fixture.One);
      assert.equal(result.plan.responders[Fixture.Zero].characterId, lize.id);
      assert.equal(result.plan.npcAdds.length, Fixture.One);
      assert.equal(result.plan.npcAdds[Fixture.Zero].manner, Fixture.ClerkManner);
      assert.equal(result.plan.npcAdds[Fixture.Zero].wants, Fixture.ClerkWants);
      assert.equal(result.plan.npcAdds[Fixture.Zero].limit, Fixture.ClerkLimit);
      assert.equal(result.plan.npcUpdates.length, Fixture.One);
      assert.equal(result.plan.npcUpdates[Fixture.Zero].manner, Fixture.WalkOnUpdatedManner);
      assert.equal(result.plan.npcUpdates[Fixture.Zero].wants, Fixture.WalkOnUpdatedWants);
      assert.equal(result.plan.npcUpdates[Fixture.Zero].limit, Fixture.WalkOnUpdatedLimit);
      assert.deepEqual(result.plan.npcLeaves, [{ handle: Fixture.WalkOnHandleGuard, name: Fixture.EmptyText }]);
      assert.deepEqual(result.plan.npcStayHandles, [Fixture.WalkOnHandleBroker]);
      assert.equal(result.plan.npcReturns.length, Fixture.One);
      assert.deepEqual(result.nextState.activeWalkOns, []);
      assert.equal(Object.hasOwn(result.plan, Fixture.WalkOnsEnterField), false);

      const systemPrompt = calls[Fixture.Zero].payload.messages[Fixture.Zero].content;
      const userPrompt = calls[Fixture.Zero].payload.messages[Fixture.One].content;
      assert.equal(systemPrompt.includes(Fixture.WalkOnsTagSnippet), false);
      assert.equal(userPrompt.includes(Fixture.ActiveWalkOnsSectionHeader), false);
      assert.equal(systemPrompt.includes(Fixture.RuleBehaviouralFragment), true);
      assert.equal(systemPrompt.includes(Fixture.RulePlaceNativeFragment), true);
      assert.equal(systemPrompt.includes(Fixture.RuleSceneAwareStanceFragment), true);
      assert.equal(systemPrompt.includes(Fixture.RuleWalkOnIntentFragment), true);
      assert.equal(systemPrompt.includes(Fixture.RuleCastRosterNeverAddFragment), true);
      assert.equal(userPrompt.includes(Fixture.ActiveOpenTag), true);
      assert.equal(userPrompt.includes(Fixture.WalkOnMannerBroker), true);
      assert.equal(userPrompt.includes(Fixture.WalkOnWantsBroker), true);
      assert.equal(userPrompt.includes(Fixture.WalkOnLimitBroker), true);
      assert.equal(userPrompt.includes(Fixture.DepartedOpenTag), true);
      assert.equal(userPrompt.includes(Fixture.WalkOnHandleGuard), true);

      const forcedCampaign = {
        ...campaign,
        encounterConfig: { forcedRelation: Fixture.ForcedRelationWary },
      };
      await Director.planTurn({
        campaign: forcedCampaign,
        characters: [player, lize, viola],
        preState: preStateWithoutWalkOns,
        turnInput: Fixture.EmptyText,
        mode: TurnMode.Encounter,
        encounterRoll: { ...Fixture.EmptyEncounterRoll, triggered: true, forced: true },
        encounterNpcs: [],
        model: Fixture.ModelDirector,
        client,
      });

      const forcedSystem = calls[Fixture.One].payload.messages[Fixture.Zero].content;
      const forcedUser = calls[Fixture.One].payload.messages[Fixture.One].content;
      assert.equal(forcedSystem.includes(Fixture.RuleSceneAwareStanceFragment), false);
      assert.equal(forcedUser.includes(Director.Settings.EmptyEncounterInputCue), true);
      assert.equal(forcedUser.includes(Fixture.LegacyFallbackText), false);
    } finally {
      fixture.store.close();
    }
  });

  it('includes Solo behavioural personality, place-native turn-to-someone, and scene-aware stance rules in Director.planTurn', async () => {
    const fixture = createWorldFixture(CampaignType.Solo);
    try {
      const { campaign, player } = fixture;
      const soloReply = [
        `<scene changed="no">${campaign.sceneState.location} | day 1 | ${Fixture.TimeEvening} | ${SceneType.Public}</scene>`,
        '<situation>Quiet room.</situation>',
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        '<pacing>narrator_only</pacing>',
        '<narrator>The counter sits ready.</narrator>',
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);
      const { client, calls } = createScriptedClient([{ text: soloReply }]);

      await Director.planTurn({
        campaign,
        characters: [player],
        preState: campaign.sceneState,
        turnInput: Fixture.MentionedPlayerText,
        mode: TurnMode.Normal,
        encounterRoll: Fixture.SoloEmptyEncounterRoll,
        model: Fixture.ModelDirector,
        client,
      });

      const soloSystem = calls[Fixture.Zero].payload.messages[Fixture.Zero].content;
      assert.equal(soloSystem.includes(Fixture.RuleBehaviouralFragment), true);
      assert.equal(soloSystem.includes(Fixture.RulePlaceNativeFragment), true);
      assert.equal(soloSystem.includes(Fixture.RuleSceneAwareStanceFragment), true);
      assert.equal(soloSystem.includes(Fixture.MannerTemplateAttr), true);
      assert.equal(soloSystem.includes(Fixture.WantsTemplateAttr), true);
      assert.equal(soloSystem.includes(Fixture.LimitTemplateAttr), true);
    } finally {
      fixture.store.close();
    }
  });
});

describe('Stage 4 Task 2: Ensemble TurnEngine cast guard, gate ordering, and CharacterBrain isolation', () => {
  it('validates CharacterBrain activeEncountersText and strips wants/limit while giving Ensemble Narrator full personality', async () => {
    for (const badValue of Fixture.InvalidNonStrings) {
      assert.throws(
        () => CharacterBrain.buildMessages({
          campaign: { id: Fixture.DummyCampaignId, premise: Fixture.Premise },
          character: { name: Fixture.CastNameLize },
          card: {},
          direction: Fixture.DirectionStub,
          activeEncountersText: badValue,
        }),
        TypeError,
      );
      await assert.rejects(
        () => CharacterBrain.reply({
          campaign: { id: Fixture.DummyCampaignId, premise: Fixture.Premise },
          character: { name: Fixture.CastNameLize },
          card: {},
          direction: Fixture.DirectionStub,
          activeEncountersText: badValue,
          model: Fixture.ModelMain,
          replyReserve: Fixture.ReplyReserve,
          client: { stream: async () => ({ text: Fixture.EmptyText }) },
        }),
        TypeError,
      );
    }

    const soloMessages = Narrator.buildMessages({
      campaign: { id: Fixture.DummyCampaignId, premise: Fixture.Premise },
      campaignType: CampaignType.Solo,
      playerName: Fixture.PlayerName,
      activeEncountersText: `${Fixture.ActiveOpenTag}\n- [handle: bram]\n${Narrator.Settings.Tag.ActiveEncounters}`,
      thisTurn: Fixture.TestPromptText,
    });
    assert.equal(soloMessages[Fixture.Zero].content.includes(Fixture.RuleSoloNarratorLimitFragment), true);

    const fixture = createWorldFixture(CampaignType.Ensemble, { scribeInterval: Fixture.Zero });
    try {
      const { store, campaign, lize } = fixture;
      store.createEncounterNpc(campaign.id, {
        handle: Fixture.WalkOnHandleBroker,
        name: Fixture.WalkOnNameBroker,
        species: Fixture.WalkOnSpecies,
        gender: Fixture.WalkOnGender,
        age: Fixture.WalkOnAge,
        appearance: Fixture.WalkOnAppearanceBroker,
        role: Fixture.WalkOnRoleBroker,
        demeanor: Fixture.WalkOnDemeanorBroker,
        status: Fixture.WalkOnStatusBroker,
        manner: Fixture.WalkOnMannerBroker,
        wants: Fixture.WalkOnWantsBroker,
        limit: Fixture.WalkOnLimitBroker,
      });

      const directorReply = [
        buildEnsembleSchemaText(campaign),
        `<npc_add handle="${Fixture.CastSlugLize}" name="Lize" species="Human">Dup by name</npc_add>`,
        `<npc_add handle="alias-dup" name="${Fixture.CastAliasLize.toUpperCase()}" species="Human">Dup by alias</npc_add>`,
        `<npc_add handle="${Fixture.CastSlugViola}" name="Stranger" species="Human">Dup by slug</npc_add>`,
        `<npc_add handle="${Fixture.WalkOnHandleGuard}" name="${Fixture.WalkOnNameGuard}" species="Human" gender="Male" age="20s" role="Guard" demeanor="Alert" status="On watch" manner="scans boots" wants="check papers" limit="stays at post">Tall guard.</npc_add>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedClient([
        { text: directorReply },
        { text: Fixture.NarratorProseOne },
        { text: `<thoughts>${Fixture.CharacterThoughts}</thoughts><reply>${Fixture.CharacterReplyOne}</reply><next>none</next>` },
      ]);

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.MentionedPlayerText,
      });

      assert.equal(result.plan.npcAdds.length, Fixture.One);
      assert.equal(result.plan.npcAdds[Fixture.Zero].handle, Fixture.WalkOnHandleGuard);
      const activeRows = store.listAllEncounterNpcs(campaign.id);
      assert.equal(activeRows.length, Fixture.Two);
      assert.equal(activeRows.some((npc) => npc.name === Fixture.CastNameLize || npc.name === Fixture.CastAliasLize), false);

      const narratorSystem = calls[Fixture.One].payload.messages[Fixture.Zero].content;
      assert.equal(narratorSystem.includes(Fixture.ActiveOpenTag), true);
      assert.equal(narratorSystem.includes(Fixture.RuleEnsembleNarratorDriveFragment), true);
      assert.equal(narratorSystem.includes(Fixture.RuleEnsembleNarratorCanonFragment), true);
      assert.equal(narratorSystem.includes(Fixture.MannerLabel), true);
      assert.equal(narratorSystem.includes(Fixture.WantsLabel), true);
      assert.equal(narratorSystem.includes(Fixture.LimitLabel), true);
      assert.equal(narratorSystem.includes(Fixture.WalkOnMannerBroker), true);
      assert.equal(narratorSystem.includes(Fixture.WalkOnWantsBroker), true);
      assert.equal(narratorSystem.includes(Fixture.WalkOnLimitBroker), true);

      const brainSystem = calls[Fixture.Two].payload.messages[Fixture.Zero].content;
      assert.equal(calls[Fixture.Two].payload.messages[Fixture.Zero].content.includes(lize.name), true);
      assert.equal(brainSystem.includes(Fixture.ActiveOpenTag), true);
      assert.equal(brainSystem.includes(Fixture.MannerLabel), true);
      assert.equal(brainSystem.includes(Fixture.WalkOnMannerBroker), true);
      assert.equal(brainSystem.includes(Fixture.WantsLabel), false);
      assert.equal(brainSystem.includes(Fixture.LimitLabel), false);
      assert.equal(brainSystem.includes(Fixture.WalkOnWantsBroker), false);
      assert.equal(brainSystem.includes(Fixture.WalkOnLimitBroker), false);
    } finally {
      fixture.store.close();
    }
  });

  it('merges personality gate rejections before DirectorDone, runs Narrator on NPC arrival/departure, preserves arrivingCastCount, and restores encounterNpcs on Regenerate/Delete', async () => {
    const fixture = createWorldFixture(CampaignType.Ensemble, { scribeInterval: Fixture.Zero });
    try {
      const { store, campaign, viola } = fixture;
      const seededBroker = store.createEncounterNpc(campaign.id, {
        handle: Fixture.WalkOnHandleBroker,
        name: Fixture.WalkOnNameBroker,
        species: Fixture.WalkOnSpecies,
        gender: Fixture.WalkOnGender,
        age: Fixture.WalkOnAge,
        appearance: Fixture.WalkOnAppearanceBroker,
        role: Fixture.WalkOnRoleBroker,
        demeanor: Fixture.WalkOnDemeanorBroker,
        status: Fixture.WalkOnStatusBroker,
        manner: Fixture.WalkOnMannerBroker,
        wants: Fixture.WalkOnWantsBroker,
        limit: Fixture.WalkOnLimitBroker,
      });

      const loggedGateEvents = [];
      const serverLog = {
        info: (scope, fields) => loggedGateEvents.push({ level: Fixture.LogLevelInfo, scope, fields }),
        warn: () => {},
        error: () => {},
      };

      const turn1DirectorReply = [
        `<scene changed="no">${Fixture.LocationTavern} | day 1 | ${Fixture.TimeEvening} | ${SceneType.Public}</scene>`,
        '<situation>Rain patters outside.</situation>',
        '<input>player</input>',
        `<present>${Fixture.PlayerSlug}, ${Fixture.CastSlugLize}</present>`,
        '<remote></remote>',
        '<encounter accepted="no"></encounter>',
        '<pacing>focused_one</pacing>',
        '<narrator></narrator>',
        `<npc_update handle="${Fixture.WalkOnHandleBroker}" manner="${Fixture.WalkOnUpdatedManner}" wants="${Fixture.WalkOnUpdatedWants}" limit="${Fixture.WalkOnUpdatedLimit}"/>`,
        `<npc_add handle="${Fixture.WalkOnHandleGuard}" name="${Fixture.WalkOnNameGuard}" species="Human" gender="Male" age="20s" role="Guard" demeanor="Sharp" status="Entering" manner="taps spear butt" wants="check permits" limit="never takes bribes">Lantern-jawed guard.</npc_add>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const turn2DirectorReply = [
        `<scene changed="yes">${Fixture.LocationAlley} | day 1 | ${Fixture.TimeEvening} | ${SceneType.Private}</scene>`,
        '<situation>Viola meets them in the alley.</situation>',
        '<input>player</input>',
        `<present>${Fixture.PlayerSlug}, ${Fixture.CastSlugLize}, ${Fixture.CastSlugViola}</present>`,
        '<remote></remote>',
        '<encounter accepted="no"></encounter>',
        '<pacing>focused_one</pacing>',
        '<narrator></narrator>',
        `<direction to="${Fixture.CastSlugViola}" reacting="${Fixture.PlayerSlug}">Greet quietly.</direction>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const regenDirectorReply = [
        `<scene changed="yes">${Fixture.LocationAlley} | day 1 | ${Fixture.TimeEvening} | ${SceneType.Private}</scene>`,
        '<situation>Viola watches from the shadows.</situation>',
        '<input>player</input>',
        `<present>${Fixture.PlayerSlug}, ${Fixture.CastSlugLize}, ${Fixture.CastSlugViola}</present>`,
        '<remote></remote>',
        '<encounter accepted="no"></encounter>',
        '<pacing>focused_one</pacing>',
        '<narrator></narrator>',
        `<direction to="${Fixture.CastSlugViola}" reacting="${Fixture.PlayerSlug}">Keep low.</direction>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const { client } = createScriptedClient([
        { text: turn1DirectorReply },
        { text: Fixture.NarratorProseOne },
        { text: turn2DirectorReply },
        { text: Fixture.NarratorProseRegen },
        { text: `<thoughts>${Fixture.CharacterThoughts}</thoughts><reply>${Fixture.CharacterReplyOne}</reply><next>none</next>` },
        { text: regenDirectorReply },
        { text: Fixture.NarratorProseRegen },
        { text: `<thoughts>${Fixture.CharacterThoughts}</thoughts><reply>${Fixture.CharacterReplyTwo}</reply><next>none</next>` },
      ]);

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
        serverLog,
      });

      const events = [];
      const turn1Result = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.PrivateThoughtOnlyText,
        emit: (payload) => {
          events.push(payload);
        },
      });

      const directorDoneEvent = events.find(
        (evt) => evt.event === TurnEngine.Settings.Event.Phase && evt.data.phase === TurnEngine.Settings.Phase.DirectorDone,
      );
      assert.ok(directorDoneEvent);
      assert.equal(directorDoneEvent.data.plan.gateRejections.length, Fixture.Three);
      assert.equal(
        directorDoneEvent.data.plan.gateRejections.every(
          (rej) =>
            rej.kind === Fixture.PersonalityRejectionKind &&
            rej.reason === Fixture.PersonalityRejectionReason &&
            rej.handle === Fixture.WalkOnHandleBroker,
        ),
        true,
      );
      assert.deepEqual(turn1Result.plan.gateRejections, directorDoneEvent.data.plan.gateRejections);
      assert.equal(loggedGateEvents.length, Fixture.One);
      assert.equal(loggedGateEvents[Fixture.Zero].scope, Fixture.LogScopeGate);
      assert.equal(loggedGateEvents[Fixture.Zero].fields.rejectedChanges.length, Fixture.Three);

      const brokerAfterTurn1 = store.listAllEncounterNpcs(campaign.id).find((npc) => npc.id === seededBroker.id);
      assert.equal(brokerAfterTurn1.manner, Fixture.WalkOnMannerBroker);
      assert.equal(brokerAfterTurn1.wants, Fixture.WalkOnWantsBroker);
      assert.equal(brokerAfterTurn1.limit, Fixture.WalkOnLimitBroker);

      assert.equal(
        events.some(
          (evt) => evt.event === TurnEngine.Settings.Event.Phase && evt.data.phase === TurnEngine.Settings.Phase.Narrating,
        ),
        true,
      );

      const turn2Result = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.StepOutAlleyText,
      });
      assert.equal(turn2Result.plan.sceneChanged, true);
      assert.equal(turn2Result.sceneState.location, Fixture.LocationAlley);
      assert.equal(turn2Result.sceneState.presentIds.includes(viola.id), true);
      assert.equal(store.listAllEncounterNpcs(campaign.id).filter((npc) => npc.active).length, Fixture.Zero);

      const regenTurn2 = await engine.regenerateLastTurn({ campaignId: campaign.id });
      assert.equal(regenTurn2.assistantTurn.beats[Fixture.One].text, Fixture.CharacterReplyTwo);
      assert.equal(store.listAllEncounterNpcs(campaign.id).filter((npc) => npc.active).length, Fixture.Zero);

      const deletedTurn2 = engine.deleteLastTurnPair({ campaignId: campaign.id });
      assert.equal(deletedTurn2.restoredEncounterNpcs.filter((npc) => npc.active).length, Fixture.Two);
      assert.equal(store.listAllEncounterNpcs(campaign.id).filter((npc) => npc.active).length, Fixture.Two);
    } finally {
      fixture.store.close();
    }
  });

  it('preserves existing encounter_npcs when regenerating an Ensemble pair whose encounterNpcsBefore is null', async () => {
    const fixture = createWorldFixture(CampaignType.Ensemble, { scribeInterval: Fixture.Zero });
    try {
      const { store, campaign, player, lize } = fixture;
      const seededBroker = store.createEncounterNpc(campaign.id, {
        handle: Fixture.WalkOnHandleBroker,
        name: Fixture.WalkOnNameBroker,
        species: Fixture.WalkOnSpecies,
        manner: Fixture.WalkOnMannerBroker,
      });

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Fixture.ImportedUserText,
          sceneNumber: Fixture.One,
          witnessIds: [player.id, lize.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: Fixture.ImportedUserText,
          witnessIds: [player.id, lize.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Fixture.ImportedAssistantText,
          sceneNumber: Fixture.One,
          witnessIds: [player.id, lize.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: Fixture.ImportedAssistantText,
            witnessIds: [player.id, lize.id],
          },
        ],
        nextSceneState: campaign.sceneState,
      });

      const regenPlan = [
        `<scene changed="no">${Fixture.LocationTavern} | day 1 | ${Fixture.TimeEvening} | ${SceneType.Public}</scene>`,
        '<situation>The broker eyes the door.</situation>',
        '<input>player</input>',
        `<present>${Fixture.PlayerSlug}, ${Fixture.CastSlugLize}</present>`,
        '<remote></remote>',
        '<encounter accepted="no"></encounter>',
        '<pacing>focused_one</pacing>',
        `<narrator>${Fixture.NarratorDirectiveText}</narrator>`,
        `<direction to="${Fixture.CastSlugLize}" reacting="${Fixture.PlayerSlug}">${Fixture.DirectionBeatGoal}</direction>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedClient([
        { text: regenPlan },
        { text: Fixture.NarratorProseRegen },
        { text: `<thoughts>${Fixture.CharacterThoughts}</thoughts><reply>${Fixture.CharacterReplyTwo}</reply><next>none</next>` },
      ]);

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
      });

      const regenResult = await engine.regenerateLastTurn({ campaignId: campaign.id });
      assert.equal(regenResult.encounterNpcs.length, Fixture.One);
      assert.equal(regenResult.encounterNpcs[Fixture.Zero].id, seededBroker.id);
      const storedNpcs = store.listAllEncounterNpcs(campaign.id);
      assert.equal(storedNpcs.length, Fixture.One);
      assert.equal(storedNpcs[Fixture.Zero].id, seededBroker.id);
      assert.equal(calls[Fixture.Zero].payload.messages[Fixture.One].content.includes(Fixture.WalkOnMannerBroker), true);
      assert.equal(calls[Fixture.One].payload.messages[Fixture.Zero].content.includes(Fixture.WalkOnMannerBroker), true);
    } finally {
      fixture.store.close();
    }
  });

  it('drops exact non-Latin cast alias collisions without poisoning HandleFallback npc or other non-Latin walk-ons', async () => {
    const fixture = createWorldFixture(CampaignType.Ensemble, { scribeInterval: Fixture.Zero });
    try {
      const { store, campaign, lize } = fixture;
      store.updateCharacter(campaign.id, lize.id, {
        aliases: [Fixture.CastAliasLize, Fixture.NonLatinCastAlias],
      });

      const directorReply = [
        buildEnsembleSchemaText(campaign),
        `<npc_add name="${Fixture.NonLatinCastAlias}" species="${Fixture.WalkOnSpecies}">Colliding alias</npc_add>`,
        `<npc_add handle="${Fixture.FallbackHandleNpc}" name="">${Fixture.FallbackNpcAppearance}</npc_add>`,
        `<npc_add handle="${Fixture.NonLatinWalkOnHandle}" name="${Fixture.NonLatinWalkOnName}">${Fixture.NonLatinNpcAppearance}</npc_add>`,
      ].join(Fixture.LineSeparator);

      const { client } = createScriptedClient([
        { text: directorReply },
        { text: Fixture.NarratorProseOne },
        { text: `<thoughts>${Fixture.CharacterThoughts}</thoughts><reply>${Fixture.CharacterReplyOne}</reply><next>none</next>` },
      ]);

      const engine = new TurnEngine({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.MentionedPlayerText,
      });

      assert.equal(result.plan.npcAdds.length, Fixture.Two);
      assert.deepEqual(
        result.plan.npcAdds.map((entry) => [entry.handle, entry.name]),
        [
          [Fixture.FallbackHandleNpc, Fixture.EmptyText],
          [Fixture.NonLatinWalkOnHandle, Fixture.NonLatinWalkOnName],
        ],
      );
      const savedNpcs = store.listAllEncounterNpcs(campaign.id);
      assert.equal(savedNpcs.length, Fixture.Two);
      assert.equal(savedNpcs.some((npc) => npc.name === Fixture.NonLatinCastAlias), false);
      assert.equal(savedNpcs.some((npc) => npc.handle === Fixture.FallbackHandleNpc), true);
      assert.equal(savedNpcs.some((npc) => npc.handle === Fixture.NonLatinWalkOnHandle && npc.name === Fixture.NonLatinWalkOnName), true);
    } finally {
      fixture.store.close();
    }
  });
});

describe('Stage 4 Task 2: Standalone empty forced Encounter lifecycle', () => {
  it('commits standalone assistant turn with oocNudge, logs Play/Regenerate, preserves on abort, deletes cleanly, and protects opening turn', async () => {
    const fixture = createWorldFixture(CampaignType.Ensemble, { scribeInterval: Fixture.One, pedantEnabled: false });
    try {
      const { store, campaign } = fixture;
      const openingTurn = store.importTurns(campaign.id, [
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Narrator,
          rawText: Fixture.OpeningProse,
          sceneNumber: Fixture.One,
          witnessIds: [fixture.player.id, fixture.lize.id],
          beats: [
            {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: SpeakerType.label(SpeakerType.Narrator),
              text: Fixture.OpeningProse,
            },
          ],
        },
      ])[Fixture.Zero];
      assert.equal(store.getLatestRegenerableTurn(campaign.id), null);

      const replyLogEntries = [];
      const replyLog = {
        appendTurn: (record) => replyLogEntries.push(record),
      };

      const seededBroker = store.createEncounterNpc(campaign.id, {
        handle: Fixture.WalkOnHandleBroker,
        name: Fixture.WalkOnNameBroker,
        species: Fixture.WalkOnSpecies,
      });

      const emptyEncounterPlan = [
        `<scene changed="no">${Fixture.LocationTavern} | day 1 | ${Fixture.TimeEvening} | ${SceneType.Public}</scene>`,
        '<situation>A harbor guard steps inside.</situation>',
        '<input>player</input>',
        `<present>${Fixture.PlayerSlug}, ${Fixture.CastSlugLize}</present>`,
        '<remote></remote>',
        '<encounter accepted="yes">A harbor guard arrives.</encounter>',
        '<pacing>focused_one</pacing>',
        `<narrator>${Fixture.NarratorDirectiveText}</narrator>`,
        `<npc_add handle="${Fixture.WalkOnHandleGuard}" name="${Fixture.WalkOnNameGuard}" species="Human" gender="Male" age="20s" role="Guard" demeanor="Strict" status="Arriving" manner="claps iron gauntlets" wants="inspect cargo papers" limit="never leaves his post">Guard in wet mail.</npc_add>`,
        `<direction to="${Fixture.CastSlugLize}" reacting="${Fixture.PlayerSlug}">${Fixture.DirectionBeatGoal}</direction>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const regenEmptyEncounterPlan = [
        `<scene changed="no">${Fixture.LocationTavern} | day 1 | ${Fixture.TimeEvening} | ${SceneType.Public}</scene>`,
        '<situation>The broker snaps his ledger shut.</situation>',
        '<input>player</input>',
        `<present>${Fixture.PlayerSlug}, ${Fixture.CastSlugLize}</present>`,
        '<remote></remote>',
        '<encounter accepted="yes">The broker forces the issue.</encounter>',
        '<pacing>narrator_only</pacing>',
        `<narrator>${Fixture.NarratorDirectiveText}</narrator>`,
        `<style>${SceneStyle.None}</style>`,
      ].join(Fixture.LineSeparator);

      const { client, calls } = createScriptedClient([
        { text: emptyEncounterPlan },
        { text: Fixture.NarratorProseOne },
        { text: `<thoughts>${Fixture.CharacterThoughts}</thoughts><reply>${Fixture.CharacterReplyOne}</reply><next>none</next>` },
        { text: Fixture.ScribeFactOp },
        { text: regenEmptyEncounterPlan },
        () => Promise.reject(new AbortError(Fixture.AbortedMessage)),
        { text: regenEmptyEncounterPlan },
        { text: Fixture.NarratorProseTwo },
        { text: Fixture.ScribeEmptyOp },
        { text: buildEnsembleSchemaText(campaign) },
        { text: Fixture.NarratorProseRegen },
        { text: `<thoughts>${Fixture.CharacterThoughts}</thoughts><reply>${Fixture.CharacterReplyTwo}</reply><next>none</next>` },
        { text: Fixture.ScribeEmptyOp },
      ]);

      const scribeService = new ScribeService({ store, client });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
        replyLog,
      });

      const sseEvents = [];
      const standaloneResult = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.BlankSpaces,
        mode: TurnMode.Encounter,
        oocNudge: Fixture.OocNudgeOne,
        emit: (payload) => {
          sseEvents.push(payload);
        },
      });
      await engine.awaitBookkeeping(campaign.id);

      assert.equal(standaloneResult.userTurn, null);
      assert.equal(standaloneResult.assistantTurn.seq, Fixture.Two);
      assert.equal(standaloneResult.assistantTurn.mode, TurnMode.Encounter);
      assert.equal(standaloneResult.assistantTurn.oocNudge, Fixture.OocNudgeOne);
      assert.equal(store.listTurns(campaign.id).total, Fixture.Two);
      assert.equal(store.listAllEncounterNpcs(campaign.id).filter((npc) => npc.active).length, Fixture.Two);

      const committedEvent = sseEvents.find((evt) => evt.event === TurnEngine.Settings.Event.Committed);
      assert.ok(committedEvent);
      assert.equal(committedEvent.data.userTurn, null);
      assert.equal(committedEvent.data.assistantTurn.id, standaloneResult.assistantTurn.id);

      for (const callIndex of [Fixture.Zero, Fixture.One, Fixture.Two]) {
        const promptSerialized = JSON.stringify(calls[callIndex].payload.messages);
        assert.equal(promptSerialized.includes(Fixture.LegacyFallbackText), false);
      }
      const narratorUserContent = calls[Fixture.One].payload.messages.at(-Fixture.One).content;
      assert.equal(narratorUserContent.includes(Fixture.StageNoteOpen), true);
      assert.equal(narratorUserContent.includes(Fixture.StageNoteClose), true);

      assert.equal(replyLogEntries.length, Fixture.One);
      assert.equal(replyLogEntries[Fixture.Zero].action, ReplyLogAction.Play);
      assert.equal(replyLogEntries[Fixture.Zero].userTurnId, null);
      assert.equal(replyLogEntries[Fixture.Zero].assistantTurnId, standaloneResult.assistantTurn.id);

      await assert.rejects(
        () => engine.regenerateLastTurn({ campaignId: campaign.id }),
        (error) => AbortError.is(error),
      );
      const turnsAfterAbort = store.listTurns(campaign.id).items;
      assert.equal(turnsAfterAbort.length, Fixture.Two);
      assert.equal(turnsAfterAbort[Fixture.Zero].id, standaloneResult.assistantTurn.id);
      assert.equal(store.listAllEncounterNpcs(campaign.id).filter((npc) => npc.active).length, Fixture.Two);

      const regenResult = await engine.regenerateLastTurn({ campaignId: campaign.id });
      await engine.awaitBookkeeping(campaign.id);

      assert.equal(regenResult.userTurn, null);
      assert.equal(regenResult.assistantTurn.seq, Fixture.Two);
      assert.equal(regenResult.assistantTurn.oocNudge, Fixture.OocNudgeOne);
      assert.notEqual(regenResult.assistantTurn.id, standaloneResult.assistantTurn.id);
      assert.equal(store.listAllEncounterNpcs(campaign.id).filter((npc) => npc.active).length, Fixture.One);
      assert.equal(replyLogEntries[Fixture.Two].action, ReplyLogAction.Regenerate);
      assert.equal(replyLogEntries[Fixture.Two].userTurnId, null);

      const deletedStandalone = engine.deleteLastTurnPair({ campaignId: campaign.id });
      assert.equal(deletedStandalone.deletedUserTurnId, null);
      assert.equal(deletedStandalone.deletedAssistantTurnId, regenResult.assistantTurn.id);
      assert.deepEqual(deletedStandalone.deletedSeqs, [Fixture.Two]);
      assert.equal(store.listTurns(campaign.id).total, Fixture.One);
      assert.equal(store.listTurns(campaign.id).items[Fixture.Zero].id, openingTurn.id);
      assert.equal(deletedStandalone.restoredEncounterNpcs.length, Fixture.One);
      assert.equal(deletedStandalone.restoredEncounterNpcs[Fixture.Zero].id, seededBroker.id);

      await assert.rejects(
        () => engine.regenerateLastTurn({ campaignId: campaign.id }),
        /regenerable/,
      );
      assert.throws(
        () => engine.deleteLastTurnPair({ campaignId: campaign.id }),
        /deletable/,
      );

      const nonEmptyEncounterResult = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.NonEmptyEncounterText,
        mode: TurnMode.Encounter,
      });
      await engine.awaitBookkeeping(campaign.id);
      assert.ok(nonEmptyEncounterResult.userTurn);
      assert.equal(nonEmptyEncounterResult.userTurn.mode, TurnMode.Encounter);
      assert.equal(nonEmptyEncounterResult.userTurn.rawText, Fixture.NonEmptyEncounterText);
      assert.equal(nonEmptyEncounterResult.assistantTurn.seq, Fixture.Three);
    } finally {
      fixture.store.close();
    }
  });
});

describe('Stage 4 Task 2: CampaignGeneratorService.generateEncounterNpcs cast isolation and personality fields', () => {
  it('validates cast array, sends roleplay-scene and cast-avoidance prompt, and parses sanitized manner/wants/limit', async () => {
    const fixture = createWorldFixture(CampaignType.Ensemble);
    try {
      const { store, campaign, lize, viola, archivedChar } = fixture;
      const longManner = `${Fixture.LongPersonalityPrefix}${Fixture.LongPersonalityChar.repeat(Fixture.SixHundredOne)}`;
      const npcReply = [
        `<npc_add handle="${Fixture.WalkOnHandleBroker}" name="${Fixture.WalkOnNameBroker}" species="${Fixture.WalkOnSpecies}" gender="${Fixture.WalkOnGender}" age="${Fixture.WalkOnAge}" role="${Fixture.WalkOnRoleBroker}" demeanor="${Fixture.WalkOnDemeanorBroker}" status="${Fixture.WalkOnStatusBroker}" manner="${longManner}" wants="secure <gold>\u0007" limit="never strikes first">${Fixture.WalkOnAppearanceBroker}</npc_add>`,
      ].join(Fixture.LineSeparator);
      const { client, calls } = createScriptedClient([{ text: npcReply }]);
      const service = new CampaignGeneratorService({
        store,
        client,
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
        random: () => Fixture.DrawHigh,
      });

      await assert.rejects(
        () => service.generateEncounterNpcs({ campaign, cast: Fixture.BadCastString }),
        TypeError,
      );

      const generated = await service.generateEncounterNpcs({
        campaign,
        cast: [lize, viola, archivedChar],
        customPrompt: Fixture.GeneratorCustomPrompt,
      });

      assert.equal(generated.length, Fixture.One);
      assert.equal(generated[Fixture.Zero].manner.length, Fixture.MaxPersonalityLength);
      assert.equal(generated[Fixture.Zero].manner.includes('<'), false);
      assert.equal(generated[Fixture.Zero].wants, Fixture.ExpectedSanitizedWants);
      assert.equal(generated[Fixture.Zero].limit, Fixture.ExpectedSanitizedLimit);

      const systemPrompt = calls[Fixture.Zero].payload.messages[Fixture.Zero].content;
      const userPrompt = calls[Fixture.Zero].payload.messages[Fixture.One].content;
      assert.equal(systemPrompt.includes(Fixture.RuleRoleplaySceneFragment), true);
      assert.equal(systemPrompt.includes(Fixture.RuleLegacySoloSceneFragment), false);
      assert.equal(systemPrompt.includes(Fixture.MannerGenAttr), true);
      assert.equal(userPrompt.includes(Fixture.RuleAvoidCastHeader), true);
      assert.equal(userPrompt.includes(lize.name), true);
      assert.equal(userPrompt.includes(viola.name), true);
      assert.equal(userPrompt.includes(archivedChar.name), false);
    } finally {
      fixture.store.close();
    }
  });
});
