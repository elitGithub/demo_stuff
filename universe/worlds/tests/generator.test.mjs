import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { CampaignGeneratorService } from '../src/generator/CampaignGeneratorService.mjs';
import { ProseGuidance } from '../src/engine/ProseGuidance.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { CardEntryRules } from '../src/store/CardEntryRules.mjs';
import { EncounterConfig } from '../src/store/EncounterConfig.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { ContentCeiling } from '../src/store/enums/ContentCeiling.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { ProsePov } from '../src/store/enums/ProsePov.mjs';
import { ProseTense } from '../src/store/enums/ProseTense.mjs';
import { ReasoningEffort } from '../src/store/enums/ReasoningEffort.mjs';
import { ReplyLength } from '../src/store/enums/ReplyLength.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TimeOfDay } from '../src/store/enums/TimeOfDay.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const GeneratorFixture = Object.freeze({
  MemoryDb: ':memory:',
  ApiKey: 'sk-generator-test-key',
  ModelDirector: 'test/director-model',
  ModelOverride: 'test/override-model',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  IsoDateLength: 10,
  WeightTen: 10,
  WeightTwenty: 20,
  WeightEighty: 80,
  WeightHundred: 100,
  MaxCharacterNameLength: ScribeAnswer.Settings.MaxLabel,
  DefaultRoll: 0.1,
  RoleUser: 'user',
  RoleSystem: 'system',
  FiledFactIdsKey: 'filedFactIds',
  SpeechExampleField: 'speechExample',
  UnknownField: 'nonExistentField',
  PlayerTraitDiver: 'Amphibious diver',
  PlayerHairCurls: 'Salt-damp dark curls',
  FallbackPlayerNameExpected: CampaignGeneratorService.Settings.FallbackPlayerName,
  NarratorNameLower: ScribeAnswer.Settings.NarratorName,
  NarratorHint: 'Narrator',
  TaggedNarratorHint: '  <<<Narrator>>>  ',
  TagsOnlyHint: '  <<<>>>  ',
  OverlengthHintChar: 'A',
  OverlengthHintCount: 75,
  OverlengthHintSuffix: '<tag>',
  BadRolledSlotsString: 'bad',
  BadRolledSlotsNullItem: Object.freeze([null]),
  BadRolledSlotsObject: Object.freeze({ slots: [] }),
  ValidRolledSlots: Object.freeze([
    Object.freeze({ index: 1, species: 'Merfolk', gender: 'Female', ageBracket: 'Adult' }),
  ]),
  PlotIdea: 'Smugglers trade star-iron beneath a flooded clockwork city.',
  NameHint: 'Corin',
  PlayerConcept: 'Diving bell salvager with debt to the guild.',
  CastConcept: 'Guild archivist who secretly maps sunken vaults.',
  Guidance: 'Focus on salvage laws and sea monsters.',
  RegionPrompt: 'Flooded lower wards where merfolk outnumber humans and distrust surface divers.',
  CustomNpcPrompt: 'Two dockside tax collectors demanding harbor fees.',
  ScenePrompt: 'Begin just as the tide bell tolls.',
  DraftText: 'Water laps at the brass rungs of Pier Nine.',
  OpeningStopRule: 'Stop the opening before the player character makes their first move.',
  OpeningOwnershipRule: 'The player alone controls the player character; only the player may write their words, actions, choices, reactions, or thoughts — never their speech, musing, gaze, or movement.',
  OpeningDraftRule: 'Keep any player-authored text verbatim and only add world/NPC narration around or after it.',
  BannedBreathingFragment: 'involuntary breathing-level',
  OpeningDraftLabel: 'PLAYER DRAFT TO KEEP AS WRITTEN:',
  ExistingTerm: 'Star-Iron',
  ExistingDef: 'Buoyant meteoric ore.',
  TitleExpected: 'Sunken Clockwork',
  PremiseExpected: 'Below the brass dikes, salvagers dredge star-iron from drowned districts.',
  PlayerNameExpected: 'Corin Vale',
  PlayerSlugExpected: 'corin-vale',
  PlayerAliasesExpected: Object.freeze(['Bell-Runner', 'The Diver']),
  CastNameExpected: 'Vespera Reed',
  CastSlugSecond: 'corin-vale-2',
  FieldHair: 'hair',
  FieldValueHair: 'Salt-crusted auburn braid',
  FieldValueSpeech: 'Check the pressure gauge before you talk.',
  ForcedRelationText: 'Wary / guarded',
  SpeciesElf: 'Merfolk',
  SpeciesHuman: 'Human',
  GenderFemale: 'Female',
  AgeAdult: 'Adult',
  StanceWary: 'wary',
  ExpectedRegionNotes: 'Surface divers are taxed twice at high tide.',
  ExpectedGlossaryTerm: 'Tide Bell',
  ExpectedGlossaryAlias: 'Brass Chime',
  ExpectedGlossaryDef: 'The harbor warning bell rung before storm surges.',
  ExpectedGlossaryAlwaysTerm: 'Diving Guild',
  ExpectedGlossaryAlwaysDef: 'Chartered salvagers controlling every bell dock.',
  ExpectedOpeningLocation: 'Pier Nine',
  ExpectedOpeningTime: 'Dusk',
  ExpectedOpeningText: 'Lantern light shimmers across the oil-dark canal as the tide bell tolls.',
  ExpectedNpcHandle: 'merfolk-guard',
  ExpectedNpcName: 'Sera',
  ExpectedNpcSpecies: 'Merfolk',
  ExpectedNpcGender: 'Female',
  ExpectedNpcAge: 'Adult',
  ExpectedNpcAppearance: 'Iridescent teal scales and a bronze harpoon.',
  ExpectedNpcRole: 'Harbor Sentry',
  ExpectedNpcDemeanor: 'Wary',
  ExpectedNpcStatus: 'Treading water beside the piling.',
  CustomNpcHandleOne: 'tax-clerk',
  CustomNpcHandleTwo: 'tax-clerk-2',
  AngleOpen: '<',
  AngleClose: '>',
  ScenarioXml: [
    '<title>Sunken Clockwork</title>',
    '<premise>Below the brass dikes, salvagers dredge star-iron from drowned districts.</premise>',
    '<style_notes>Atmospheric maritime noir with tense negotiation.</style_notes>',
    '<hook>A sealed vault rises during an unusually low tide.</hook>',
    '<hook>The Diving Guild accuses an innocent crew of smuggling.</hook>',
    '<hook>An ancient brass automaton awakens under Pier Nine.</hook>',
  ].join('\n'),
  PlayerXml: [
    '<name>Corin Vale</name>',
    '<slug>Corin Vale!!</slug>',
    '<aliases>Bell-Runner, Corin Vale, The Diver</aliases>',
    '<hair>Salt-damp dark curls</hair>',
    '<eyes>Grey</eyes>',
    '<personalitySummary>Cautious optimist who reads water currents.</personalitySummary>',
    '<speech_example>Hold the winch steady until the bubbles clear.</speech_example>',
  ].join('\n'),
  PlayerMissingNameXml: [
    '<name></name>',
    '<slug>fallback-hero</slug>',
    '<hair>Black</hair>',
  ].join('\n'),
  CharacterXml: [
    '<name>Vespera Reed</name>',
    '<slug>corin-vale</slug>',
    '<aliases>Vespera, The Archivist</aliases>',
    '<age>34</age>',
    '<personalitySummary>Precise, dry-humored, protective of old charts.</personalitySummary>',
    '<speech_example>Every missing page has a price in salt.</speech_example>',
    '<lorebook kind="status" about="Ignored Target">Cataloguing flooded ledgers in the lantern room.</lorebook>',
    '<lorebook kind="status">Second status must be dropped.</lorebook>',
    '<lorebook kind="relationship" about="Corin Vale">Owes Corin for recovering a brass astrolabe.</lorebook>',
    '<lorebook kind="relationship" about="corin vale">Duplicate relationship target must be dropped.</lorebook>',
    '<lorebook kind="want">Wants the master key to Vault Four.</lorebook>',
    '<lorebook kind="trait">Multi-line\ntrait <script>cleaned</script> neatly.</lorebook>',
    '<lorebook kind="invalid_kind">Should be dropped.</lorebook>',
  ].join('\n'),
  CharacterAliasRelXml: [
    '<name>Kestrel Vance</name>',
    '<slug>kestrel-vance</slug>',
    '<age>29</age>',
    '<lorebook kind="relationship" about="Corin Vale">Trusts Corin with the tide charts.</lorebook>',
    '<lorebook kind="relationship" about="The Diver">Same person under alias must be dropped.</lorebook>',
    '<lorebook kind="relationship" about="The Archivist">Links Vespera via alias.</lorebook>',
    '<lorebook kind="relationship" about="Vespera Reed">Same person under canonical name must be dropped.</lorebook>',
  ].join('\n'),
  FieldXml: '<value>Salt-crusted auburn braid</value>',
  SpeechFieldXml: '<value>Check the pressure gauge before you talk.</value>',
  EncounterConfigXml: [
    '<forced_relation>Wary / guarded</forced_relation>',
    '<group_size min="4" max="2"/>',
    '<region_notes>Surface divers are taxed twice at high tide.</region_notes>',
    '<species label="Merfolk" weight="80"/>',
    '<species label="merfolk" weight="10"/>',
    '<species label="Human" weight="20"/>',
    '<species label="ZeroWeight" weight="0"/>',
    '<species label="BadWeight" weight="abc"/>',
    '<gender label="Female" weight="65"/>',
    '<age_bracket label="Adult" weight="70"/>',
    '<stance label="wary" weight="90"/>',
  ].join('\n'),
  GlossaryXml: [
    '<entry term="Star-Iron" aliases="buoyant ore" always_active="no">Duplicate of existing entry must drop.</entry>',
    '<entry term="Bad<Tag>" aliases="" always_active="no">Contains angle bracket in term.</entry>',
    '<entry term="BadDef" aliases="" always_active="no">Contains <b>angle</b> bracket in definition.</entry>',
    '<entry term="Tide Bell" aliases="Brass Chime, tide bell" always_active="no">The harbor warning bell rung before storm surges.</entry>',
    '<entry term="Tide Bell" aliases="" always_active="yes">Batch duplicate must drop.</entry>',
    '<entry term="Diving Guild" aliases="The Guild" always_active="yes">Chartered salvagers controlling every bell dock.</entry>',
  ].join('\n'),
  OpeningXml: [
    '<scene location="Pier Nine" day="3" time_label="Dusk" scene_type="private"/>',
    '<opening>Lantern light shimmers across the oil-dark canal as the tide bell tolls.</opening>',
    '<npc_add handle="Merfolk Guard" name="Sera" species="Merfolk" gender="Female" age="Adult" role="Harbor Sentry" demeanor="Wary" status="Treading water beside the piling.">Iridescent teal scales and a bronze harpoon.</npc_add>',
  ].join('\n'),
  NegativeDayOpeningXml: [
    '<scene location="Pier Nine" day="-3" time_label="Dusk" scene_type="public"/>',
    '<opening>Tidewater rises against the mossy iron pilings.</opening>',
  ].join('\n'),
  FreeTimeOpeningXml: [
    '<scene location="Pier Nine" day="2" time_label="late evening" scene_type="public"/>',
    '<opening>The last ferry rounds the breakwater.</opening>',
  ].join(CampaignGeneratorService.Settings.Newline),
  UnknownTimeOpeningXml: [
    '<scene location="Pier Nine" day="2" time_label="3pm" scene_type="public"/>',
    '<opening>The last ferry rounds the breakwater.</opening>',
  ].join(CampaignGeneratorService.Settings.Newline),
  OpeningTimeRule: 'The time_label value is exactly one of these times of day: Dawn, Morning, Noon, Afternoon, Dusk, Evening, Night, Midnight.',
  RolledNpcsXml: [
    '<npc_add handle="Merfolk Guard" name="Sera" species="Merfolk" gender="Female" age="Adult" role="Harbor Sentry" demeanor="Wary" status="Treading water beside the piling.">Iridescent teal scales and a bronze harpoon.</npc_add>',
  ].join('\n'),
  CustomNpcsXml: [
    '<npc_add handle="tax-clerk" name="Bram" species="Human" gender="Male" age="Middle-aged" role="Tax Clerk" demeanor="Impatient" status="Holding a damp ledger.">Oilskin coat and brass spectacles.</npc_add>',
    '<npc_add handle="tax-clerk" name="Tavin" species="Human" gender="Male" age="Young adult" role="Escort" demeanor="Watchful" status="Standing by the gangplank.">Iron-shod quarterstaff.</npc_add>',
  ].join('\n'),
  EmptyReplyText: '   ',
  UnparseableReplyText: 'Here are some thoughts without any structured XML tags at all.',
  Usage: Object.freeze({
    prompt_tokens: 100,
    completion_tokens: 50,
    cost: 0.001,
  }),
  FinishReason: 'stop',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  MinPKey: 'min_p',
  FrequencyPenaltyKey: 'frequency_penalty',
  PresencePenaltyKey: 'presence_penalty',
  ReasoningKey: 'reasoning',
  SamplingFirst: Object.freeze({
    temperature: 0,
    minP: 0.05,
    frequencyPenalty: -0,
    presencePenalty: 0.2,
    reasoning: ReasoningEffort.Low,
  }),
  SamplingSecond: Object.freeze({
    temperature: 0.45,
    minP: null,
    frequencyPenalty: null,
    presencePenalty: null,
    reasoning: ReasoningEffort.Default,
  }),
  OkStatus: 200,
  PerCampaignSuite: Object.freeze({
    GlobalModel: 'gen/global-dir',
    CampaignAModel: 'gen/camp-a-dir',
    CampaignBModel: 'gen/camp-b-dir',
    GlobalSampling: Object.freeze({
      temperature: 0.3,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
    CampaignASampling: Object.freeze({
      temperature: 0.12,
      minP: 0.04,
      frequencyPenalty: 0.25,
      presencePenalty: -0.1,
      reasoning: ReasoningEffort.Medium,
    }),
    CampaignBSampling: Object.freeze({
      temperature: 0.95,
      minP: 0.14,
      frequencyPenalty: null,
      presencePenalty: 0.3,
      reasoning: ReasoningEffort.Default,
    }),
    CampaignATitle: 'Gen Campaign A',
    CampaignBTitle: 'Gen Campaign B',
    MockCampaignId: 'mock-gen-camp',
    Two: 2,
    Four: 4,
    Scenario: Object.freeze({
      title: 'Gen Campaign A',
      premise: 'Below the brass dikes, salvagers dredge star-iron.',
      styleNotes: 'Focus on salvage laws and sea monsters.',
    }),
  }),
  SecretPremiseSuite: Object.freeze({
    EmptyString: '',
    WhitespaceOnly: '   \n\t  ',
    NonStringNumber: 42,
    PublicPremiseGuide: '<premise>Public world setting, shared institutions, and open starting situation visible to cast characters (exclude private player/GM secrets)</premise>',
    SecretPremiseGuide: '<secret_premise>Optional hidden GM/player secrets, private motivations, secret tips, or unrevealed plot truths that NPCs do not know yet; leave blank if none</secret_premise>',
    MultilineSecret: 'Vault Four hides the sunken royal mint.\nThe guild master is actually a merfolk spy.',
    PaddedSecret: '  The guild master is actually a merfolk spy.\nLine two.  ',
    TrimmedSecret: 'The guild master is actually a merfolk spy.\nLine two.',
    SecretPremiseXml: [
      '<title>Sunken Clockwork</title>',
      '<premise>Below the brass dikes, salvagers dredge star-iron from drowned districts.</premise>',
      '<secret_premise>Vault Four hides the sunken royal mint.\nThe guild master is actually a merfolk spy.</secret_premise>',
      '<style_notes>Atmospheric maritime noir with tense negotiation.</style_notes>',
      '<hook>A sealed vault rises during an unusually low tide.</hook>',
    ].join(CampaignGeneratorService.Settings.Newline),
    Prefix: CampaignGeneratorService.Settings.SecretPremisePrefix,
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    Five: 5,
    Six: 6,
    Seven: 7,
    Eight: 8,
    Nine: 9,
    Ten: 10,
  }),
});

/**
 * @param {Array<string>} replies
 * @param {SqliteStore} store
 * @returns {{client: OpenRouterClient, calls: Array<object>, spendDtos: Array<object>}}
 * @throws {Error}
 */
function createScriptedGeneratorClient(replies, store) {
  const queue = [...replies];
  const calls = [];
  const spendDtos = [];
  const client = new OpenRouterClient({
    apiKeyProvider: () => GeneratorFixture.ApiKey,
    /**
     * @param {object} spendDto
     * @returns {object}
     */
    onSpend: (spendDto) => {
      spendDtos.push(spendDto);
      return store.recordSpend(spendDto);
    },
    /**
     * @param {string | URL | Request} url
     * @param {RequestInit} init
     * @returns {Promise<Response>}
     */
    fetchImpl: async (url, init) => {
      const wirePayload = JSON.parse(init.body);
      const payload = Array.isArray(wirePayload.messages)
        ? {
            ...wirePayload,
            messages: wirePayload.messages.map((messageEntry) => ({
              ...messageEntry,
              content: OpenRouterClient.flattenMessageContent(messageEntry.content),
            })),
          }
        : wirePayload;
      calls.push({ url, payload, wirePayload });
      const text = queue.shift();
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: text }, finish_reason: GeneratorFixture.FinishReason }],
          usage: GeneratorFixture.Usage,
        }),
        {
          status: GeneratorFixture.OkStatus,
          headers: { [GeneratorFixture.ContentTypeHeader]: GeneratorFixture.JsonMime },
        },
      );
    },
  });
  return { client, calls, spendDtos };
}

/**
 * @param {SqliteStore} store
 * @param {string} modelId
 * @returns {void}
 */
function configureDirectorModel(store, modelId) {
  const current = store.getSettings();
  store.updateSettings({
    models: {
      ...current.models,
      director: modelId,
    },
  });
}

describe('CampaignGeneratorService', () => {
  const storesToClose = [];

  after(() => {
    for (const store of storesToClose) {
      store.close();
    }
  });

  /**
   * @param {Array<string>} replies
   * @param {{random?: () => number, directorModel?: string}} [options]
   * @returns {{store: SqliteStore, calls: Array<object>, spendDtos: Array<object>, service: CampaignGeneratorService}}
   */
  function createHarness(replies, { random = () => GeneratorFixture.DefaultRoll, directorModel = GeneratorFixture.ModelDirector } = {}) {
    const store = new SqliteStore(GeneratorFixture.MemoryDb);
    storesToClose.push(store);
    configureDirectorModel(store, directorModel);
    const { client, calls, spendDtos } = createScriptedGeneratorClient(replies, store);
    const fakeCatalog = createFakeModelCatalog({ modelIds: [GeneratorFixture.ModelDirector, GeneratorFixture.ModelOverride] });
    const service = new CampaignGeneratorService({
      store,
      client,
      modelCatalog: fakeCatalog.catalog,
      random,
    });
    return { store, calls, spendDtos, service };
  }

  it('generates frozen DTOs for scenario, player, character, and field without writing DB rows and passes createCampaignFromWizard', async () => {
    const { store, calls, service } = createHarness([
      GeneratorFixture.ScenarioXml,
      GeneratorFixture.PlayerXml,
      GeneratorFixture.CharacterXml,
      GeneratorFixture.FieldXml,
      GeneratorFixture.SpeechFieldXml,
    ]);

    const scenario = await service.generateScenario({
      campaignType: CampaignType.Ensemble,
      plotIdea: GeneratorFixture.PlotIdea,
      hooksCount: GeneratorFixture.Three,
    });
    assert.equal(Object.isFrozen(scenario), true);
    assert.equal(Object.isFrozen(scenario.hooks), true);
    assert.equal(scenario.title, GeneratorFixture.TitleExpected);
    assert.equal(scenario.hooks.length, GeneratorFixture.Three);

    const player = await service.generatePlayer({
      scenario,
      nameHint: GeneratorFixture.NameHint,
      concept: GeneratorFixture.PlayerConcept,
    });
    assert.equal(Object.isFrozen(player), true);
    assert.equal(Object.isFrozen(player.card), true);
    assert.equal(Object.isFrozen(player.card.speechExamples), true);
    assert.equal(player.name, GeneratorFixture.PlayerNameExpected);
    assert.equal(player.slug, GeneratorFixture.PlayerSlugExpected);
    assert.equal(Object.hasOwn(player.card, GeneratorFixture.FiledFactIdsKey), false);
    assert.equal(player.aliases.includes(GeneratorFixture.PlayerNameExpected), false);

    const character = await service.generateCharacter({
      scenario,
      player,
      existingCast: [],
      concept: GeneratorFixture.CastConcept,
      tier: CharacterTier.Main,
    });
    assert.equal(Object.isFrozen(character), true);
    assert.equal(Object.isFrozen(character.card), true);
    assert.equal(Object.isFrozen(character.lorebookEntries), true);
    assert.equal(character.name, GeneratorFixture.CastNameExpected);
    assert.equal(character.slug, GeneratorFixture.CastSlugSecond);
    assert.equal(character.tier, CharacterTier.Main);
    assert.equal(Object.hasOwn(character.card, GeneratorFixture.FiledFactIdsKey), false);

    const statusEntries = character.lorebookEntries.filter((entry) => entry.kind === EntryKind.Status);
    assert.equal(statusEntries.length, GeneratorFixture.One);
    assert.equal(statusEntries[GeneratorFixture.Zero].about, null);
    assert.equal(character.presetRelationships.length, GeneratorFixture.One);
    assert.equal(character.lorebookEntries.length, GeneratorFixture.Three);
    for (const entry of character.lorebookEntries) {
      assert.equal(Object.isFrozen(entry), true);
      assert.doesNotThrow(() => CardEntryRules.checkText(entry.text));
      assert.doesNotThrow(() => CardEntryRules.checkAbout(entry.kind, entry.about));
    }

    const regenHair = await service.regenerateCharacterField({
      scenario,
      player,
      characterDraft: character,
      fieldName: GeneratorFixture.FieldHair,
    });
    assert.equal(Object.isFrozen(regenHair), true);
    assert.equal(regenHair.fieldName, GeneratorFixture.FieldHair);
    assert.equal(regenHair.value, GeneratorFixture.FieldValueHair);

    const regenSpeech = await service.regenerateCharacterField({
      scenario,
      player,
      characterDraft: character,
      fieldName: GeneratorFixture.SpeechExampleField,
      modelOverride: GeneratorFixture.ModelOverride,
    });
    assert.equal(regenSpeech.fieldName, GeneratorFixture.SpeechExampleField);
    assert.equal(regenSpeech.value, GeneratorFixture.FieldValueSpeech);
    assert.equal(calls[GeneratorFixture.Four].payload.model, GeneratorFixture.ModelOverride);

    assert.equal(store.listCampaigns().total, GeneratorFixture.Zero);
    const created = store.createCampaignFromWizard({
      campaignType: CampaignType.Ensemble,
      title: scenario.title,
      premise: scenario.premise,
      styleNotes: scenario.styleNotes,
      player,
      cast: [character],
    });
    assert.equal(created.characters.length, GeneratorFixture.Two);
  });

  it('rejects unknown character field with RangeError and throws on empty or unparseable replies', async () => {
    const { service } = createHarness([
      GeneratorFixture.EmptyReplyText,
      GeneratorFixture.UnparseableReplyText,
      GeneratorFixture.UnparseableReplyText,
    ]);

    await assert.rejects(
      () => service.regenerateCharacterField({
        scenario: { title: GeneratorFixture.TitleExpected },
        characterDraft: { name: GeneratorFixture.CastNameExpected },
        fieldName: GeneratorFixture.UnknownField,
      }),
      RangeError,
    );

    await assert.rejects(
      () => service.generateScenario({ plotIdea: GeneratorFixture.PlotIdea }),
      /empty reply/i,
    );
    await assert.rejects(
      () => service.generateScenario({ plotIdea: GeneratorFixture.PlotIdea }),
      /required <title> and <premise>/i,
    );
    await assert.rejects(
      () => service.generateEncounterConfig({ regionPrompt: GeneratorFixture.RegionPrompt }),
      /recognized encounter configuration tags/i,
    );
  });

  it('sanitizes encounter config weights/bounds and passes player traits + regionPrompt', async () => {
    const { store, calls, service } = createHarness([GeneratorFixture.EncounterConfigXml]);
    const player = {
      name: GeneratorFixture.PlayerNameExpected,
      aliases: [],
      card: {
        traits: GeneratorFixture.PlayerTraitDiver,
        hair: GeneratorFixture.PlayerHairCurls,
      },
    };

    const config = await service.generateEncounterConfig({
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PlotIdea },
      player,
      regionPrompt: GeneratorFixture.RegionPrompt,
    });

    assert.equal(Object.isFrozen(config), true);
    assert.equal(Object.isFrozen(config.species), true);
    assert.equal(config.forcedRelation, GeneratorFixture.ForcedRelationText);
    assert.equal(config.groupSizeMin, GeneratorFixture.Four);
    assert.equal(config.groupSizeMax, GeneratorFixture.Four);
    assert.equal(config.regionNotes, GeneratorFixture.ExpectedRegionNotes);
    assert.deepEqual(config.species, [
      { label: GeneratorFixture.SpeciesElf, weight: GeneratorFixture.WeightEighty },
      { label: GeneratorFixture.SpeciesHuman, weight: GeneratorFixture.WeightTwenty },
    ]);
    assert.doesNotThrow(() => EncounterConfig.fromObject(config));

    const userPrompt = calls[GeneratorFixture.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(userPrompt.includes(GeneratorFixture.PlayerTraitDiver), true);
    assert.equal(userPrompt.includes(GeneratorFixture.RegionPrompt), true);
    assert.equal(store.listCampaigns().total, GeneratorFixture.Zero);
  });

  it('preserves large generated group sizes without clamping to 12 and keeps defaults on blank attributes', async () => {
    const groupSuite = Object.freeze({
      LargeGroupXml: [
        '<forced_relation>Wary / guarded</forced_relation>',
        '<group_size min="20" max="50"/>',
        '<region_notes>Crowded frontier crossing.</region_notes>',
      ].join('\n'),
      BlankGroupXml: [
        '<forced_relation>Friendly</forced_relation>',
        '<group_size min="" max=""/>',
        '<region_notes>Quiet crossroads.</region_notes>',
      ].join('\n'),
      Twenty: 20,
      Fifty: 50,
    });
    const largeHarness = createHarness([groupSuite.LargeGroupXml]);
    const largeConfig = await largeHarness.service.generateEncounterConfig({
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PlotIdea },
    });
    assert.equal(largeConfig.groupSizeMin, groupSuite.Twenty);
    assert.equal(largeConfig.groupSizeMax, groupSuite.Fifty);
    assert.doesNotThrow(() => EncounterConfig.fromObject(largeConfig));

    const blankHarness = createHarness([groupSuite.BlankGroupXml]);
    const blankConfig = await blankHarness.service.generateEncounterConfig({
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PlotIdea },
    });
    assert.equal(blankConfig.groupSizeMin, EncounterConfig.Settings.DefaultGroupSizeMin);
    assert.equal(blankConfig.groupSizeMax, EncounterConfig.Settings.DefaultGroupSizeMax);
    assert.doesNotThrow(() => EncounterConfig.fromObject(blankConfig));
  });

  it('deduplicates glossary entries case-insensitively and drops entries containing < or >', async () => {
    const { store, service } = createHarness([GeneratorFixture.GlossaryXml]);

    const entries = await service.generateGlossary({
      scenario: { title: GeneratorFixture.TitleExpected },
      existingEntries: [{ term: GeneratorFixture.ExistingTerm, definition: GeneratorFixture.ExistingDef }],
      guidance: GeneratorFixture.Guidance,
      count: GeneratorFixture.Five,
    });

    assert.equal(Object.isFrozen(entries), true);
    assert.equal(entries.length, GeneratorFixture.Two);
    assert.equal(entries[GeneratorFixture.Zero].term, GeneratorFixture.ExpectedGlossaryTerm);
    assert.deepEqual(entries[GeneratorFixture.Zero].aliases, [GeneratorFixture.ExpectedGlossaryAlias]);
    assert.equal(entries[GeneratorFixture.Zero].definition, GeneratorFixture.ExpectedGlossaryDef);
    assert.equal(entries[GeneratorFixture.Zero].alwaysActive, false);
    assert.equal(entries[GeneratorFixture.One].term, GeneratorFixture.ExpectedGlossaryAlwaysTerm);
    assert.equal(entries[GeneratorFixture.One].alwaysActive, true);
    assert.equal(store.listCampaigns().total, GeneratorFixture.Zero);
  });

  it('generates solo opening with locked NPCs, returns empty NPCs on ensemble, and passes AI-assisted prompt/draft', async () => {
    const { calls, service } = createHarness([
      GeneratorFixture.OpeningXml,
      GeneratorFixture.OpeningXml,
      GeneratorFixture.NegativeDayOpeningXml,
    ]);

    const soloOpening = await service.generateOpening({
      campaignType: CampaignType.Solo,
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PlotIdea },
      scenePrompt: GeneratorFixture.ScenePrompt,
      draftText: GeneratorFixture.DraftText,
    });
    assert.equal(Object.isFrozen(soloOpening), true);
    assert.equal(Object.isFrozen(soloOpening.openingEncounterNpcs), true);
    assert.equal(soloOpening.location, GeneratorFixture.ExpectedOpeningLocation);
    assert.equal(soloOpening.day, GeneratorFixture.Three);
    assert.equal(soloOpening.timeLabel, GeneratorFixture.ExpectedOpeningTime);
    assert.equal(soloOpening.sceneType, SceneType.Private);
    assert.equal(soloOpening.openingMessage, GeneratorFixture.ExpectedOpeningText);
    assert.equal(soloOpening.openingEncounterNpcs.length, GeneratorFixture.One);
    assert.equal(soloOpening.openingEncounterNpcs[GeneratorFixture.Zero].handle, GeneratorFixture.ExpectedNpcHandle);
    assert.equal(soloOpening.openingEncounterNpcs[GeneratorFixture.Zero].appearance, GeneratorFixture.ExpectedNpcAppearance);

    const aiUserPrompt = calls[GeneratorFixture.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    const soloOpeningSystem = calls[GeneratorFixture.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleSystem,
    ).content;
    assert.equal(soloOpeningSystem.includes(GeneratorFixture.OpeningStopRule), true);
    assert.equal(soloOpeningSystem.includes(GeneratorFixture.OpeningOwnershipRule), true);
    assert.equal(soloOpeningSystem.includes(GeneratorFixture.OpeningDraftRule), true);
    assert.equal(soloOpeningSystem.includes(GeneratorFixture.BannedBreathingFragment), false);
    assert.equal(aiUserPrompt.includes(GeneratorFixture.ScenePrompt), true);
    assert.equal(aiUserPrompt.includes(GeneratorFixture.DraftText), true);
    assert.equal(aiUserPrompt.includes(GeneratorFixture.OpeningDraftLabel), true);

    const ensembleOpening = await service.generateOpening({
      campaignType: CampaignType.Ensemble,
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PlotIdea },
    });
    assert.deepEqual(ensembleOpening.openingEncounterNpcs, []);
    const ensembleOpeningSystem = calls[GeneratorFixture.One].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleSystem,
    ).content;
    assert.equal(ensembleOpeningSystem.includes(GeneratorFixture.OpeningStopRule), true);
    assert.equal(ensembleOpeningSystem.includes(GeneratorFixture.OpeningOwnershipRule), true);
    assert.equal(ensembleOpeningSystem.includes(GeneratorFixture.OpeningDraftRule), true);
    assert.equal(ensembleOpeningSystem.includes(GeneratorFixture.BannedBreathingFragment), false);

    const negativeDayOpening = await service.generateOpening({
      campaignType: CampaignType.Solo,
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PlotIdea },
    });
    assert.equal(negativeDayOpening.day, GeneratorFixture.One);
  });

  it('maps the opening time onto a step and names the eight steps once in the opening prompt', async () => {
    const { calls, service } = createHarness([
      GeneratorFixture.FreeTimeOpeningXml,
      GeneratorFixture.UnknownTimeOpeningXml,
    ]);
    const openingOptions = {
      campaignType: CampaignType.Ensemble,
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PlotIdea },
    };

    const freeTimeOpening = await service.generateOpening(openingOptions);
    assert.equal(freeTimeOpening.timeLabel, TimeOfDay.label(TimeOfDay.Evening));
    const unknownTimeOpening = await service.generateOpening(openingOptions);
    assert.equal(unknownTimeOpening.timeLabel, TimeOfDay.label(TimeOfDay.Default));

    assert.equal(CampaignGeneratorService.Settings.OpeningTimeRule, GeneratorFixture.OpeningTimeRule);
    const openingSystem = calls[GeneratorFixture.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleSystem,
    ).content;
    assert.equal(
      openingSystem
        .split(CampaignGeneratorService.Settings.Newline)
        .filter((line) => line === GeneratorFixture.OpeningTimeRule).length,
      GeneratorFixture.One,
    );
  });

  it('rolls encounter slots when customPrompt is blank, validates rolledSlots, honors customPrompt, and logs spend', async () => {
    const { store, calls, spendDtos, service } = createHarness([
      GeneratorFixture.ScenarioXml,
      GeneratorFixture.RolledNpcsXml,
      GeneratorFixture.CustomNpcsXml,
      GeneratorFixture.RolledNpcsXml,
    ]);

    await service.generateScenario({ plotIdea: GeneratorFixture.PlotIdea });
    const campaign = store.createCampaign({
      campaignType: CampaignType.Solo,
      title: GeneratorFixture.TitleExpected,
      premise: GeneratorFixture.PlotIdea,
      encounterConfig: {
        species: [{ label: GeneratorFixture.SpeciesElf, weight: GeneratorFixture.WeightHundred }],
        genders: [{ label: GeneratorFixture.GenderFemale, weight: GeneratorFixture.WeightHundred }],
        ageBrackets: [{ label: GeneratorFixture.AgeAdult, weight: GeneratorFixture.WeightHundred }],
        stances: [{ label: GeneratorFixture.StanceWary, weight: GeneratorFixture.WeightHundred }],
        forcedRelation: GeneratorFixture.ForcedRelationText,
        groupSizeMin: GeneratorFixture.One,
        groupSizeMax: GeneratorFixture.One,
      },
    });

    await assert.rejects(
      () => service.generateEncounterNpcs({
        campaign,
        rolledSlots: GeneratorFixture.BadRolledSlotsString,
      }),
      TypeError,
    );
    await assert.rejects(
      () => service.generateEncounterNpcs({
        campaign,
        rolledSlots: GeneratorFixture.BadRolledSlotsNullItem,
      }),
      TypeError,
    );
    await assert.rejects(
      () => service.generateEncounterNpcs({
        campaign,
        rolledSlots: GeneratorFixture.BadRolledSlotsObject,
      }),
      TypeError,
    );

    const rolledNpcs = await service.generateEncounterNpcs({
      campaign,
      encounterConfig: campaign.encounterConfig,
      activeNpcs: [],
    });
    assert.equal(Object.isFrozen(rolledNpcs), true);
    assert.equal(rolledNpcs.length, GeneratorFixture.One);
    assert.equal(rolledNpcs[GeneratorFixture.Zero].handle, GeneratorFixture.ExpectedNpcHandle);
    const rolledPrompt = calls[GeneratorFixture.One].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(rolledPrompt.includes(`group stance: ${GeneratorFixture.ForcedRelationText}`), true);
    assert.equal(
      rolledPrompt.includes(
        `species=${GeneratorFixture.SpeciesElf}, gender=${GeneratorFixture.GenderFemale}, ageBracket=${GeneratorFixture.AgeAdult}`,
      ),
      true,
    );

    const customNpcs = await service.generateEncounterNpcs({
      campaign,
      encounterConfig: campaign.encounterConfig,
      customPrompt: GeneratorFixture.CustomNpcPrompt,
      activeNpcs: [],
    });
    assert.equal(customNpcs.length, GeneratorFixture.Two);
    assert.equal(customNpcs[GeneratorFixture.Zero].handle, GeneratorFixture.CustomNpcHandleOne);
    assert.equal(customNpcs[GeneratorFixture.One].handle, GeneratorFixture.CustomNpcHandleTwo);
    const customPromptText = calls[GeneratorFixture.Two].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(customPromptText.includes(GeneratorFixture.CustomNpcPrompt), true);

    const providedSlotNpcs = await service.generateEncounterNpcs({
      campaign,
      encounterConfig: campaign.encounterConfig,
      rolledSlots: GeneratorFixture.ValidRolledSlots,
      activeNpcs: [],
    });
    assert.equal(providedSlotNpcs.length, GeneratorFixture.One);
    const providedPrompt = calls[GeneratorFixture.Three].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(
      providedPrompt.includes(
        `species=${GeneratorFixture.SpeciesElf}, gender=${GeneratorFixture.GenderFemale}, ageBracket=${GeneratorFixture.AgeAdult}`,
      ),
      true,
    );

    assert.equal(store.listAllEncounterNpcs(campaign.id).length, GeneratorFixture.Zero);

    assert.equal(spendDtos.length, GeneratorFixture.Four);
    assert.equal(spendDtos[GeneratorFixture.Zero].campaignId, null);
    assert.equal(spendDtos[GeneratorFixture.Zero].stage, SpendStage.Director);
    assert.equal(spendDtos[GeneratorFixture.One].campaignId, campaign.id);
    assert.equal(spendDtos[GeneratorFixture.One].stage, SpendStage.Director);
    assert.equal(spendDtos[GeneratorFixture.Two].campaignId, campaign.id);
    assert.equal(spendDtos[GeneratorFixture.Two].stage, SpendStage.Director);
    assert.equal(spendDtos[GeneratorFixture.Three].campaignId, campaign.id);
    assert.equal(spendDtos[GeneratorFixture.Three].stage, SpendStage.Director);
    const todayUtc = new Date().toISOString().slice(GeneratorFixture.Zero, GeneratorFixture.IsoDateLength);
    assert.equal(store.getDailySpend(todayUtc).callCount, GeneratorFixture.Four);
  });

  it('sanitizes reserved or over-length player nameHint values and keeps createCampaignFromWizard valid', async () => {
    const { store, service } = createHarness([
      GeneratorFixture.PlayerMissingNameXml,
      GeneratorFixture.PlayerMissingNameXml,
      GeneratorFixture.PlayerMissingNameXml,
      GeneratorFixture.PlayerMissingNameXml,
    ]);
    const scenario = { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PremiseExpected };

    const narratorHintPlayer = await service.generatePlayer({
      scenario,
      nameHint: GeneratorFixture.NarratorHint,
    });
    assert.equal(narratorHintPlayer.name, GeneratorFixture.FallbackPlayerNameExpected);

    const taggedNarratorPlayer = await service.generatePlayer({
      scenario,
      nameHint: GeneratorFixture.TaggedNarratorHint,
    });
    assert.equal(taggedNarratorPlayer.name, GeneratorFixture.FallbackPlayerNameExpected);

    const tagsOnlyPlayer = await service.generatePlayer({
      scenario,
      nameHint: GeneratorFixture.TagsOnlyHint,
    });
    assert.equal(tagsOnlyPlayer.name, GeneratorFixture.FallbackPlayerNameExpected);

    const longHint = `${GeneratorFixture.OverlengthHintChar.repeat(GeneratorFixture.OverlengthHintCount)}${GeneratorFixture.OverlengthHintSuffix}`;
    const longHintPlayer = await service.generatePlayer({
      scenario,
      nameHint: longHint,
    });
    assert.equal(Array.from(longHintPlayer.name).length, GeneratorFixture.MaxCharacterNameLength);
    assert.equal(longHintPlayer.name.includes(GeneratorFixture.AngleOpen), false);
    assert.equal(longHintPlayer.name.includes(GeneratorFixture.AngleClose), false);
    assert.notEqual(longHintPlayer.name.toLowerCase(), GeneratorFixture.NarratorNameLower);

    const created = store.createCampaignFromWizard({
      campaignType: CampaignType.Solo,
      title: GeneratorFixture.TitleExpected,
      premise: GeneratorFixture.PremiseExpected,
      player: longHintPlayer,
    });
    assert.equal(created.characters.length, GeneratorFixture.One);
  });

  it('deduplicates character relationship lorebook entries across player and cast aliases for createCampaignFromWizard', async () => {
    const { store, service } = createHarness([
      GeneratorFixture.PlayerXml,
      GeneratorFixture.CharacterXml,
      GeneratorFixture.CharacterAliasRelXml,
    ]);
    const scenario = { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PremiseExpected };

    const player = await service.generatePlayer({ scenario });
    const firstCast = await service.generateCharacter({
      scenario,
      player,
      existingCast: [],
      tier: CharacterTier.Main,
    });
    const secondCast = await service.generateCharacter({
      scenario,
      player,
      existingCast: [firstCast],
      tier: CharacterTier.Recurring,
    });

    assert.equal(secondCast.presetRelationships.length, GeneratorFixture.Two);

    const created = store.createCampaignFromWizard({
      campaignType: CampaignType.Ensemble,
      title: GeneratorFixture.TitleExpected,
      premise: GeneratorFixture.PremiseExpected,
      player,
      cast: [firstCast, secondCast],
    });
    assert.equal(created.characters.length, GeneratorFixture.Three);
  });

  it('forwards configured director sampling values including 0 and null to client.complete', async () => {
    const { store, calls, service } = createHarness([
      GeneratorFixture.ScenarioXml,
      GeneratorFixture.ScenarioXml,
    ]);

    store.updateSettings({ sampling: { director: GeneratorFixture.SamplingFirst } });
    await service.generateScenario({ plotIdea: GeneratorFixture.PlotIdea });
    assert.equal(calls.length, GeneratorFixture.One);
    assert.equal(calls[GeneratorFixture.Zero].payload.temperature, GeneratorFixture.Zero);
    assert.equal(calls[GeneratorFixture.Zero].payload.min_p, GeneratorFixture.SamplingFirst.minP);
    assert.equal(Object.is(calls[GeneratorFixture.Zero].payload.frequency_penalty, GeneratorFixture.Zero), true);
    assert.equal(calls[GeneratorFixture.Zero].payload.presence_penalty, GeneratorFixture.SamplingFirst.presencePenalty);
    assert.deepEqual(calls[GeneratorFixture.Zero].payload.reasoning, {
      effort: GeneratorFixture.SamplingFirst.reasoning,
      exclude: true,
    });

    store.updateSettings({ sampling: { director: GeneratorFixture.SamplingSecond } });
    await service.generateScenario({ plotIdea: GeneratorFixture.PlotIdea });
    assert.equal(calls.length, GeneratorFixture.Two);
    assert.equal(calls[GeneratorFixture.One].payload.temperature, GeneratorFixture.SamplingSecond.temperature);
    assert.equal(Object.hasOwn(calls[GeneratorFixture.One].payload, GeneratorFixture.MinPKey), false);
    assert.equal(Object.hasOwn(calls[GeneratorFixture.One].payload, GeneratorFixture.FrequencyPenaltyKey), false);
    assert.equal(Object.hasOwn(calls[GeneratorFixture.One].payload, GeneratorFixture.PresencePenaltyKey), false);
    assert.equal(Object.hasOwn(calls[GeneratorFixture.One].payload, GeneratorFixture.ReasoningKey), false);
  });

  it('uses global director settings when campaignId is null and isolated campaign settings per campaign', async () => {
    const perSuite = GeneratorFixture.PerCampaignSuite;
    const { store, calls, service } = createHarness([
      GeneratorFixture.ScenarioXml,
      GeneratorFixture.GlossaryXml,
      GeneratorFixture.GlossaryXml,
      GeneratorFixture.GlossaryXml,
    ]);

    store.updateSettings({
      models: { director: perSuite.GlobalModel },
      sampling: { director: perSuite.GlobalSampling },
    });
    const campA = store.createCampaign({
      title: perSuite.CampaignATitle,
      models: { director: perSuite.CampaignAModel },
      sampling: { director: perSuite.CampaignASampling },
    });
    const campB = store.createCampaign({
      title: perSuite.CampaignBTitle,
      models: { director: perSuite.CampaignBModel },
      sampling: { director: perSuite.CampaignBSampling },
    });

    await service.generateScenario({ plotIdea: GeneratorFixture.PlotIdea });
    assert.equal(calls[GeneratorFixture.Zero].payload.model, perSuite.GlobalModel);
    assert.equal(calls[GeneratorFixture.Zero].payload.temperature, perSuite.GlobalSampling.temperature);
    assert.equal(Object.hasOwn(calls[GeneratorFixture.Zero].payload, GeneratorFixture.FrequencyPenaltyKey), false);
    assert.equal(Object.hasOwn(calls[GeneratorFixture.Zero].payload, GeneratorFixture.PresencePenaltyKey), false);
    assert.deepEqual(calls[GeneratorFixture.Zero].payload.reasoning, {
      effort: perSuite.GlobalSampling.reasoning,
      exclude: true,
    });

    await service.generateGlossary({ campaignId: campA.id, scenario: perSuite.Scenario });
    assert.equal(calls[GeneratorFixture.One].payload.model, perSuite.CampaignAModel);
    assert.equal(calls[GeneratorFixture.One].payload.temperature, perSuite.CampaignASampling.temperature);
    assert.equal(calls[GeneratorFixture.One].payload.min_p, perSuite.CampaignASampling.minP);
    assert.equal(calls[GeneratorFixture.One].payload.frequency_penalty, perSuite.CampaignASampling.frequencyPenalty);
    assert.equal(calls[GeneratorFixture.One].payload.presence_penalty, perSuite.CampaignASampling.presencePenalty);
    assert.deepEqual(calls[GeneratorFixture.One].payload.reasoning, {
      effort: perSuite.CampaignASampling.reasoning,
      exclude: true,
    });

    await service.generateGlossary({ campaignId: campB.id, scenario: perSuite.Scenario });
    assert.equal(calls[perSuite.Two].payload.model, perSuite.CampaignBModel);
    assert.equal(calls[perSuite.Two].payload.temperature, perSuite.CampaignBSampling.temperature);
    assert.equal(calls[perSuite.Two].payload.min_p, perSuite.CampaignBSampling.minP);
    assert.equal(Object.hasOwn(calls[perSuite.Two].payload, GeneratorFixture.FrequencyPenaltyKey), false);
    assert.equal(calls[perSuite.Two].payload.presence_penalty, perSuite.CampaignBSampling.presencePenalty);
    assert.equal(Object.hasOwn(calls[perSuite.Two].payload, GeneratorFixture.ReasoningKey), false);

    const mockCalls = [];
    const mockStoreWithoutGetCampaign = {
      /**
       * @returns {{models: {director: string}, sampling: {director: {temperature: number, minP: null}}, replyReserve: number}}
       */
      getSettings() {
        return {
          models: { director: perSuite.GlobalModel },
          sampling: { director: perSuite.GlobalSampling },
          replyReserve: GeneratorFixture.Four * GeneratorFixture.WeightHundred,
        };
      },
      /**
       * @returns {number | null}
       */
      lowestCharsPerToken() {
        return null;
      },
    };
    const mockService = new CampaignGeneratorService({
      store: mockStoreWithoutGetCampaign,
      client: {
        /**
         * @param {object} options
         * @returns {Promise<{text: string}>}
         */
        async complete(options) {
          mockCalls.push(options);
          return { text: GeneratorFixture.GlossaryXml };
        },
      },
      modelCatalog: createFakeModelCatalog().catalog,
    });
    await mockService.generateGlossary({
      campaignId: perSuite.MockCampaignId,
      scenario: perSuite.Scenario,
    });
    assert.equal(mockCalls.length, GeneratorFixture.One);
    assert.equal(mockCalls[GeneratorFixture.Zero].model, perSuite.GlobalModel);
  });

  it('parses multiline secretPremise, defaults omitted tag to empty string, and isolates secretPremise across all 7 methods', async () => {
    const secretSuite = GeneratorFixture.SecretPremiseSuite;
    const { store, calls, service } = createHarness([
      secretSuite.SecretPremiseXml,
      GeneratorFixture.ScenarioXml,
      GeneratorFixture.PlayerXml,
      GeneratorFixture.OpeningXml,
      GeneratorFixture.CharacterXml,
      GeneratorFixture.FieldXml,
      GeneratorFixture.EncounterConfigXml,
      GeneratorFixture.GlossaryXml,
      GeneratorFixture.RolledNpcsXml,
      GeneratorFixture.PlayerXml,
      GeneratorFixture.PlayerXml,
      GeneratorFixture.OpeningXml,
      GeneratorFixture.OpeningXml,
    ]);

    const withSecret = await service.generateScenario({
      campaignType: CampaignType.Ensemble,
      plotIdea: GeneratorFixture.PlotIdea,
      hooksCount: GeneratorFixture.One,
    });
    assert.equal(withSecret.secretPremise, secretSuite.MultilineSecret);

    const scenarioSystemPrompt = calls[secretSuite.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleSystem,
    ).content;
    assert.equal(scenarioSystemPrompt.includes(secretSuite.PublicPremiseGuide), true);
    assert.equal(scenarioSystemPrompt.includes(secretSuite.SecretPremiseGuide), true);

    const withoutSecret = await service.generateScenario({
      campaignType: CampaignType.Ensemble,
      plotIdea: GeneratorFixture.PlotIdea,
      hooksCount: GeneratorFixture.Three,
    });
    assert.equal(withoutSecret.secretPremise, secretSuite.EmptyString);

    const secretScenario = Object.freeze({
      title: GeneratorFixture.TitleExpected,
      premise: GeneratorFixture.PremiseExpected,
      secretPremise: secretSuite.PaddedSecret,
    });
    const secretPlayer = await service.generatePlayer({ scenario: secretScenario });
    const playerUserPrompt = calls[secretSuite.Two].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(playerUserPrompt.includes(secretSuite.Prefix), true);
    assert.equal(playerUserPrompt.includes(secretSuite.TrimmedSecret), true);

    await service.generateOpening({
      campaignType: CampaignType.Solo,
      scenario: secretScenario,
      player: secretPlayer,
    });
    const openingUserPrompt = calls[secretSuite.Three].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(openingUserPrompt.includes(secretSuite.Prefix), true);
    assert.equal(openingUserPrompt.includes(secretSuite.TrimmedSecret), true);

    const generatedCharacter = await service.generateCharacter({
      scenario: secretScenario,
      player: secretPlayer,
      existingCast: [],
    });
    await service.regenerateCharacterField({
      scenario: secretScenario,
      player: secretPlayer,
      characterDraft: generatedCharacter,
      fieldName: GeneratorFixture.FieldHair,
    });
    await service.generateEncounterConfig({
      scenario: secretScenario,
      player: secretPlayer,
      regionPrompt: GeneratorFixture.RegionPrompt,
    });
    await service.generateGlossary({
      scenario: secretScenario,
      player: secretPlayer,
    });
    const persistedSecretCampaign = store.createCampaign({
      campaignType: CampaignType.Solo,
      title: GeneratorFixture.TitleExpected,
      premise: GeneratorFixture.PremiseExpected,
      secretPremise: secretSuite.TrimmedSecret,
      encounterConfig: EncounterConfig.fromObject({}).toObject(),
    });
    await service.generateEncounterNpcs({
      campaign: persistedSecretCampaign,
      activeNpcs: [],
    });

    for (const isolatedIndex of [
      secretSuite.Four,
      secretSuite.Five,
      secretSuite.Six,
      secretSuite.Seven,
      secretSuite.Eight,
    ]) {
      const isolatedUserPrompt = calls[isolatedIndex].payload.messages.find(
        (msg) => msg.role === GeneratorFixture.RoleUser,
      ).content;
      assert.equal(isolatedUserPrompt.includes(secretSuite.Prefix), false);
      assert.equal(isolatedUserPrompt.includes(secretSuite.TrimmedSecret), false);
    }

    await service.generatePlayer({
      scenario: {
        title: GeneratorFixture.TitleExpected,
        premise: GeneratorFixture.PremiseExpected,
        secretPremise: secretSuite.WhitespaceOnly,
      },
    });
    await service.generatePlayer({
      scenario: {
        title: GeneratorFixture.TitleExpected,
        premise: GeneratorFixture.PremiseExpected,
        secretPremise: secretSuite.NonStringNumber,
      },
    });
    await service.generateOpening({
      campaignType: CampaignType.Ensemble,
      scenario: {
        title: GeneratorFixture.TitleExpected,
        premise: GeneratorFixture.PremiseExpected,
        secretPremise: secretSuite.WhitespaceOnly,
      },
    });
    await service.generateOpening({
      campaignType: CampaignType.Ensemble,
      scenario: {
        title: GeneratorFixture.TitleExpected,
        premise: GeneratorFixture.PremiseExpected,
        secretPremise: secretSuite.NonStringNumber,
      },
    });

    for (const blankIndex of [
      secretSuite.Nine,
      secretSuite.Ten,
      secretSuite.Ten + secretSuite.One,
      secretSuite.Ten + secretSuite.Two,
    ]) {
      const blankUserPrompt = calls[blankIndex].payload.messages.find(
        (msg) => msg.role === GeneratorFixture.RoleUser,
      ).content;
      assert.equal(blankUserPrompt.includes(secretSuite.Prefix), false);
    }
  });

  it('Wave 4 Task 3: includes PROSE TARGET and PROSE STYLE SAMPLE in generateOpening, omits when absent/blank, validates strictly, and isolates proseSample from other methods', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      Six: 6,
      Seven: 7,
      Eight: 8,
      Nine: 9,
      MaxSampleCodepoints: SqliteStore.Settings.MaxProseSampleLength,
      AstralChar: '\u{20000}',
      NewlineChar: '\n',
      TabChar: '\t',
      AngleText: 'I <3 the tide.',
      ControlCharSample: 'Bad\u0000control',
      ControlCharBellSample: 'Bad\u0007bell',
      SampleToken: 'GENERATOR_PROSE_CADENCE_88',
      SamplePadded: '  GENERATOR_PROSE_CADENCE_88.\n\nLantern oil hissed on the wet iron.  ',
      SampleTrimmed: 'GENERATOR_PROSE_CADENCE_88.\n\nLantern oil hissed on the wet iron.',
      BlankSamples: Object.freeze(['', '   ', '\n\t']),
      InvalidEnums: Object.freeze(['bad', null, 42, 'toString']),
      NonStringSamples: Object.freeze([null, 42, Object.freeze([]), Object.freeze({})]),
    });
    const { store, calls, service } = createHarness([
      GeneratorFixture.OpeningXml,
      GeneratorFixture.OpeningXml,
      GeneratorFixture.OpeningXml,
      GeneratorFixture.OpeningXml,
      GeneratorFixture.OpeningXml,
      GeneratorFixture.OpeningXml,
      GeneratorFixture.PlayerXml,
      GeneratorFixture.CharacterXml,
      GeneratorFixture.FieldXml,
      GeneratorFixture.EncounterConfigXml,
      GeneratorFixture.GlossaryXml,
      GeneratorFixture.RolledNpcsXml,
    ]);

    const soloScenario = Object.freeze({
      title: GeneratorFixture.TitleExpected,
      premise: GeneratorFixture.PremiseExpected,
      replyLength: ReplyLength.Novelistic,
      prosePov: ProsePov.SecondPerson,
      proseTense: ProseTense.Present,
      proseSample: suite.SamplePadded,
    });
    await service.generateOpening({
      campaignType: CampaignType.Solo,
      scenario: soloScenario,
    });
    const soloUser = calls[suite.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    const expectedSoloTarget = `${CampaignGeneratorService.Settings.ProseTargetPrefix}${ProseGuidance.narratorRuleVoice(ProsePov.SecondPerson, ProseTense.Present)} book prose (${ProseGuidance.soloStageParagraphTarget(ReplyLength.Novelistic)}).`;
    assert.equal(soloUser.includes(expectedSoloTarget), true);
    assert.equal(soloUser.includes(CampaignGeneratorService.Settings.ProseSampleHeader), true);
    assert.equal(soloUser.includes(suite.SampleTrimmed), true);

    await service.generateOpening({
      campaignType: CampaignType.Ensemble,
      scenario: {
        title: GeneratorFixture.TitleExpected,
        premise: GeneratorFixture.PremiseExpected,
        replyLength: ReplyLength.Compact,
      },
    });
    const ensembleUser = calls[suite.One].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    const expectedEnsembleTarget = `${CampaignGeneratorService.Settings.ProseTargetPrefix}${ProseGuidance.narratorRuleVoice(ProsePov.Default, ProseTense.Default)} book prose (${ProseGuidance.ensembleStageParagraphTarget(ReplyLength.Compact)}).`;
    assert.equal(ensembleUser.includes(expectedEnsembleTarget), true);
    assert.equal(ensembleUser.includes(CampaignGeneratorService.Settings.ProseSampleHeader), false);

    const exactMaxSample = `${suite.AstralChar.repeat(suite.MaxSampleCodepoints - suite.AngleText.length - suite.Two)}${suite.NewlineChar}${suite.TabChar}${suite.AngleText}`;
    await service.generateOpening({
      campaignType: CampaignType.Solo,
      scenario: {
        title: GeneratorFixture.TitleExpected,
        premise: GeneratorFixture.PremiseExpected,
        proseSample: exactMaxSample,
      },
    });
    const maxSampleUser = calls[suite.Two].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(maxSampleUser.includes(CampaignGeneratorService.Settings.ProseSampleHeader), true);
    assert.equal(maxSampleUser.includes(CampaignGeneratorService.Settings.ProseTargetPrefix), false);

    for (const [offset, blankSample] of suite.BlankSamples.entries()) {
      await service.generateOpening({
        campaignType: CampaignType.Solo,
        scenario: {
          title: GeneratorFixture.TitleExpected,
          premise: GeneratorFixture.PremiseExpected,
          proseSample: blankSample,
        },
      });
      const blankUser = calls[suite.Three + offset].payload.messages.find(
        (msg) => msg.role === GeneratorFixture.RoleUser,
      ).content;
      assert.equal(blankUser.includes(CampaignGeneratorService.Settings.ProseTargetPrefix), false);
      assert.equal(blankUser.includes(CampaignGeneratorService.Settings.ProseSampleHeader), false);
    }

    const genPlayer = await service.generatePlayer({ scenario: soloScenario });
    const genChar = await service.generateCharacter({
      scenario: soloScenario,
      player: genPlayer,
      existingCast: [],
    });
    await service.regenerateCharacterField({
      scenario: soloScenario,
      player: genPlayer,
      characterDraft: genChar,
      fieldName: GeneratorFixture.FieldHair,
    });
    await service.generateEncounterConfig({
      scenario: soloScenario,
      player: genPlayer,
      regionPrompt: GeneratorFixture.RegionPrompt,
    });
    await service.generateGlossary({
      scenario: soloScenario,
      player: genPlayer,
    });
    const persistedCampaign = store.createCampaign({
      campaignType: CampaignType.Solo,
      title: GeneratorFixture.TitleExpected,
      premise: GeneratorFixture.PremiseExpected,
      replyLength: ReplyLength.Novelistic,
      prosePov: ProsePov.SecondPerson,
      proseTense: ProseTense.Present,
      proseSample: suite.SampleTrimmed,
      encounterConfig: EncounterConfig.fromObject({}).toObject(),
    });
    await service.generateEncounterNpcs({
      campaign: persistedCampaign,
      activeNpcs: [],
    });

    for (const isolatedIndex of [
      suite.Six,
      suite.Seven,
      suite.Eight,
      suite.Nine,
      suite.Nine + suite.One,
      suite.Nine + suite.Two,
    ]) {
      const isolatedUser = calls[isolatedIndex].payload.messages.find(
        (msg) => msg.role === GeneratorFixture.RoleUser,
      ).content;
      assert.equal(isolatedUser.includes(suite.SampleToken), false);
      assert.equal(isolatedUser.includes(CampaignGeneratorService.Settings.ProseSampleHeader), false);
      assert.equal(isolatedUser.includes(CampaignGeneratorService.Settings.ProseTargetPrefix), false);
    }

    for (const badValue of suite.InvalidEnums) {
      await assert.rejects(
        () => service.generateOpening({
          scenario: { title: GeneratorFixture.TitleExpected, replyLength: badValue },
        }),
        RangeError,
      );
      await assert.rejects(
        () => service.generateOpening({
          scenario: { title: GeneratorFixture.TitleExpected, prosePov: badValue },
        }),
        RangeError,
      );
      await assert.rejects(
        () => service.generateOpening({
          scenario: { title: GeneratorFixture.TitleExpected, proseTense: badValue },
        }),
        RangeError,
      );
    }

    for (const nonString of suite.NonStringSamples) {
      await assert.rejects(
        () => service.generateOpening({
          scenario: { title: GeneratorFixture.TitleExpected, proseSample: nonString },
        }),
        TypeError,
      );
    }

    await assert.rejects(
      () => service.generateOpening({
        scenario: { title: GeneratorFixture.TitleExpected, proseSample: suite.ControlCharSample },
      }),
      RangeError,
    );
    await assert.rejects(
      () => service.generateOpening({
        scenario: { title: GeneratorFixture.TitleExpected, proseSample: suite.ControlCharBellSample },
      }),
      RangeError,
    );
    await assert.rejects(
      () => service.generateOpening({
        scenario: {
          title: GeneratorFixture.TitleExpected,
          proseSample: suite.AstralChar.repeat(suite.MaxSampleCodepoints + suite.One),
        },
      }),
      RangeError,
    );
  });

  it('Task C2: parses deepNotes and knowledgeDomains in generateGlossary/generateCharacter/generatePlayer, formats them in glossary context, and defaults cleanly when omitted', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      Four: 4,
      EmptyText: '',
      ExistingTerm: 'Old Compact',
      ExistingDef: 'Signed after the flood.',
      ExistingDeep: 'Includes a secret succession clause.',
      ExistingDomains: Object.freeze(['nobility', 'law']),
      GlossaryReplyWithDepth: [
        '<entry term="Ley Conduit" category="lore" aliases="Conduit" domains="Arcane, ruins, arcane, None" always_active="no">',
        '<content>Stone channels beneath the citadel.</content>',
        '<deep>Reversing the keystone polarity drains nearby wards.</deep>',
        '<secret>The central conduit is cracked.</secret>',
        '</entry>',
        '<entry term="Silent Cipher" category="rule" domains="Underworld" always_active="no">',
        '<content></content>',
        '<deep>Chalk marks on lintels mark safe houses.</deep>',
        '</entry>',
        '<entry term="Plain Landmark" category="location" always_active="yes">',
        '<content>An old brass bell at the harbor gate.</content>',
        '</entry>',
        '<entry term="Empty Entry" category="other"><content></content><deep></deep><secret></secret></entry>',
      ].join('\n'),
      CharacterWithDomainsXml: [
        '<name>Taryn Vance</name>',
        '<slug>taryn-vance</slug>',
        '<knowledge_domains>Arcane, Ruins, arcane, N/A</knowledge_domains>',
        '<personalitySummary>Focused arcanist.</personalitySummary>',
      ].join('\n'),
      CharacterWithoutDomainsXml: [
        '<name>Bran Miller</name>',
        '<slug>bran-miller</slug>',
        '<personalitySummary>Plainspoken carpenter.</personalitySummary>',
      ].join('\n'),
      PlayerWithDomainsXml: [
        '<name>Kestrel Vale</name>',
        '<slug>kestrel-vale</slug>',
        '<knowledge_domains>Military, Tactics</knowledge_domains>',
        '<personalitySummary>Retired scout captain.</personalitySummary>',
      ].join('\n'),
      ExpectedTermLey: 'Ley Conduit',
      ExpectedDeepLey: 'Reversing the keystone polarity drains nearby wards.',
      ExpectedSecretLey: 'The central conduit is cracked.',
      ExpectedDomainsLey: Object.freeze(['arcane', 'ruins']),
      ExpectedTermCipher: 'Silent Cipher',
      ExpectedDeepCipher: 'Chalk marks on lintels mark safe houses.',
      ExpectedDomainsCipher: Object.freeze(['underworld']),
      ExpectedTermPlain: 'Plain Landmark',
      ExpectedDomainsPlayer: Object.freeze(['military', 'tactics']),
      ExpectedContextSnippet: 'Deep knowledge [nobility, law]: Includes a secret succession clause.',
      ExpectedSystemTagToken: '<deep>',
      ExpectedDomainsAttrToken: 'domains=',
    });
    const { calls, service } = createHarness([
      suite.GlossaryReplyWithDepth,
      suite.CharacterWithDomainsXml,
      suite.CharacterWithoutDomainsXml,
      suite.PlayerWithDomainsXml,
    ]);

    const entries = await service.generateGlossary({
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PremiseExpected },
      existingEntries: [
        {
          term: suite.ExistingTerm,
          definition: suite.ExistingDef,
          deepNotes: suite.ExistingDeep,
          knowledgeDomains: suite.ExistingDomains,
        },
      ],
      count: suite.Four,
    });
    assert.equal(entries.length, suite.Three);

    const glossarySystemPrompt = calls[suite.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleSystem,
    ).content;
    const glossaryUserPrompt = calls[suite.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(glossarySystemPrompt.includes(suite.ExpectedSystemTagToken), true);
    assert.equal(glossarySystemPrompt.includes(suite.ExpectedDomainsAttrToken), true);
    assert.equal(glossaryUserPrompt.includes(suite.ExpectedContextSnippet), true);

    assert.equal(entries[suite.Zero].term, suite.ExpectedTermLey);
    assert.equal(entries[suite.Zero].deepNotes, suite.ExpectedDeepLey);
    assert.equal(entries[suite.Zero].secretNotes, suite.ExpectedSecretLey);
    assert.deepEqual(entries[suite.Zero].knowledgeDomains, [...suite.ExpectedDomainsLey]);
    assert.deepEqual(entries[suite.Zero].knownBy, []);

    assert.equal(entries[suite.One].term, suite.ExpectedTermCipher);
    assert.equal(entries[suite.One].definition, suite.EmptyText);
    assert.equal(entries[suite.One].deepNotes, suite.ExpectedDeepCipher);
    assert.deepEqual(entries[suite.One].knowledgeDomains, [...suite.ExpectedDomainsCipher]);

    assert.equal(entries[suite.Two].term, suite.ExpectedTermPlain);
    assert.equal(entries[suite.Two].deepNotes, suite.EmptyText);
    assert.deepEqual(entries[suite.Two].knowledgeDomains, []);
    assert.deepEqual(entries[suite.Two].knownBy, []);

    const charWithDomains = await service.generateCharacter({
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PremiseExpected },
    });
    assert.deepEqual(charWithDomains.knowledgeDomains, [...suite.ExpectedDomainsLey]);

    const charWithoutDomains = await service.generateCharacter({
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PremiseExpected },
    });
    assert.deepEqual(charWithoutDomains.knowledgeDomains, []);

    const playerWithDomains = await service.generatePlayer({
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PremiseExpected },
    });
    assert.deepEqual(playerWithDomains.knowledgeDomains, [...suite.ExpectedDomainsPlayer]);
  });

  it('Task 2: emits <relationship> presetRelationships, updates prompt guidance, and deduplicates cross-tag targets', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      Four: 4,
      Five: 5,
      EmptyText: '',
      LegacyKindPromptToken: 'kind="relationship"',
      NewRelPromptToken: '<relationship to="Target Name"',
      TargetCorin: 'Corin Vale',
      TargetAliasDiver: 'The Diver',
      TargetSera: 'Sera Quill',
      TargetJeanLuc: 'Jean-Luc',
      TargetKoreanOne: '서준',
      TargetKoreanTwo: '민호',
      BondCorin: 'Trusted deckmate who pulled her from the surge.',
      TempCorin: 'Terse after the missed signal flare.',
      BondSera: 'Old debts from the harbor guild.',
      BondJeanLuc: 'Shared watch duty on the outer pier.',
      BondKoreanOne: 'Old trading contact from the eastern port.',
      BondKoreanTwo: 'Rival helmsman from the autumn regatta.',
      ReplyWithRelationshipTags: [
        '<name>Vespera Reed</name>',
        '<slug>vespera-reed</slug>',
        '<personalitySummary>Sharp-eyed navigator.</personalitySummary>',
        '<relationship to="Corin Vale" temperature="Terse after the missed signal flare." visibility="public">Trusted deckmate who pulled her from the surge.</relationship>',
        '<relationship to="@Corin Vale">Duplicate via at-prefix must be dropped.</relationship>',
        '<lorebook kind="relationship" about="The Diver">Legacy duplicate for Corin via alias must lose to relationship tag.</lorebook>',
        '<relationship to="Sera Quill" visibility="not-a-vis">Old debts from the harbor guild.</relationship>',
        '<relationship to="Jean-Luc">Shared watch duty on the outer pier.</relationship>',
        '<relationship to="Jean Luc">Duplicate slug-equivalent target must be dropped.</relationship>',
        '<relationship to="서준">Old trading contact from the eastern port.</relationship>',
        '<relationship to="민호">Rival helmsman from the autumn regatta.</relationship>',
        '<relationship to="   ">Missing target must be dropped.</relationship>',
        '<relationship to="---">Punctuation-only target must be dropped.</relationship>',
        '<relationship to="???-san">Honorific-only punctuation target must be dropped.</relationship>',
        '<relationship to="The ...-san">Bare article plus punctuation target must be dropped.</relationship>',
        '<relationship to="-san">Bare honorific target must be dropped.</relationship>',
        '<lorebook kind="relationship" about="???">Punctuation-only legacy target must be dropped.</lorebook>',
      ].join('\n'),
    });

    const { calls, service } = createHarness([suite.ReplyWithRelationshipTags]);
    const generated = await service.generateCharacter({
      scenario: { title: GeneratorFixture.TitleExpected, premise: GeneratorFixture.PremiseExpected },
      player: {
        name: suite.TargetCorin,
        slug: GeneratorFixture.PlayerSlugExpected,
        aliases: [suite.TargetAliasDiver],
      },
      existingCast: [],
      tier: CharacterTier.Main,
    });

    const systemPrompt = calls[suite.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleSystem,
    ).content;
    assert.equal(systemPrompt.includes(suite.LegacyKindPromptToken), false);
    assert.equal(systemPrompt.includes(suite.NewRelPromptToken), true);

    assert.equal(generated.lorebookEntries.length, suite.Zero);
    assert.equal(generated.presetRelationships.length, suite.Five);
    assert.equal(generated.presetRelationships[suite.Zero].toLabel, suite.TargetCorin);
    assert.equal(generated.presetRelationships[suite.Zero].bond, suite.BondCorin);
    assert.equal(generated.presetRelationships[suite.Zero].temperature, suite.TempCorin);
    assert.equal(generated.presetRelationships[suite.Zero].visibility, WorldStateVisibility.Public);
    assert.equal(generated.presetRelationships[suite.Zero].pinned, true);
    assert.deepEqual(generated.presetRelationships[suite.Zero].facets, []);
    assert.deepEqual(generated.presetRelationships[suite.Zero].milestones, []);

    assert.equal(generated.presetRelationships[suite.One].toLabel, suite.TargetSera);
    assert.equal(generated.presetRelationships[suite.One].bond, suite.BondSera);
    assert.equal(generated.presetRelationships[suite.One].temperature, suite.EmptyText);
    assert.equal(generated.presetRelationships[suite.One].visibility, WorldStateVisibility.Hidden);
    assert.equal(generated.presetRelationships[suite.One].pinned, true);

    assert.equal(generated.presetRelationships[suite.Two].toLabel, suite.TargetJeanLuc);
    assert.equal(generated.presetRelationships[suite.Two].bond, suite.BondJeanLuc);
    assert.equal(generated.presetRelationships[suite.Three].toLabel, suite.TargetKoreanOne);
    assert.equal(generated.presetRelationships[suite.Three].bond, suite.BondKoreanOne);
    assert.equal(generated.presetRelationships[suite.Four].toLabel, suite.TargetKoreanTwo);
    assert.equal(generated.presetRelationships[suite.Four].bond, suite.BondKoreanTwo);
  });

  it('sends ceiling-aware CONTENT CEILING and boundary-free <style_notes> guidance in generateScenario and validates options strictly', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      DefaultCeilingLine: 'CONTENT CEILING: Sensual (non-graphic) (sensual)',
      ExplicitOpenCeilingLine: 'CONTENT CEILING: Explicit (world-driven) (explicit_open)',
      ExpectedStyleNotesGuide: '<style_notes>Tone, prose style, narrative voice, and pacing only—fit the premise mood and NEVER write content-boundary or explicitness-limit rules (explicitness is governed separately by CONTENT CEILING)</style_notes>',
      LegacyBoundariesFragment: 'and boundaries',
      UnknownKeyValue: 'unexpected',
      SymbolDescription: 'scenarioOptSym',
      NumericCeiling: 42,
      InvalidCeilingValue: 'invalid_ceiling',
    });

    const { calls, service } = createHarness([
      GeneratorFixture.ScenarioXml,
      GeneratorFixture.ScenarioXml,
    ]);

    await service.generateScenario({
      plotIdea: GeneratorFixture.PlotIdea,
    });
    const defaultSystem = calls[suite.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleSystem,
    ).content;
    const defaultUser = calls[suite.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(defaultUser.includes(suite.DefaultCeilingLine), true);
    assert.equal(defaultSystem.includes(suite.ExpectedStyleNotesGuide), true);
    assert.equal(defaultSystem.includes(suite.LegacyBoundariesFragment), false);

    await service.generateScenario({
      plotIdea: GeneratorFixture.PlotIdea,
      contentCeiling: ContentCeiling.ExplicitOpen,
    });
    const explicitUser = calls[suite.One].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(explicitUser.includes(suite.ExplicitOpenCeilingLine), true);

    await assert.rejects(
      () => service.generateScenario({
        plotIdea: GeneratorFixture.PlotIdea,
        extraKey: suite.UnknownKeyValue,
      }),
      TypeError,
    );
    await assert.rejects(
      () => service.generateScenario({
        plotIdea: GeneratorFixture.PlotIdea,
        [Symbol(suite.SymbolDescription)]: suite.UnknownKeyValue,
      }),
      TypeError,
    );
    await assert.rejects(
      () => service.generateScenario({
        plotIdea: GeneratorFixture.PlotIdea,
        contentCeiling: suite.NumericCeiling,
      }),
      TypeError,
    );
    await assert.rejects(
      () => service.generateScenario({
        plotIdea: GeneratorFixture.PlotIdea,
        contentCeiling: null,
      }),
      TypeError,
    );
    await assert.rejects(
      () => service.generateScenario({
        plotIdea: GeneratorFixture.PlotIdea,
        contentCeiling: suite.InvalidCeilingValue,
      }),
      RangeError,
    );
  });

  it('appends active Explicit / NSFW <style_notes> guidance with consenting-adults guardrail only for explicit_nsfw', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      ExplicitNsfwCeilingLine: 'CONTENT CEILING: Explicit / NSFW (explicit_nsfw)',
      ExplicitOpenCeilingLine: 'CONTENT CEILING: Explicit (world-driven) (explicit_open)',
      SensualCeilingLine: 'CONTENT CEILING: Sensual (non-graphic) (sensual)',
      ExpectedNsfwCue: 'When CONTENT CEILING is Explicit / NSFW',
      ExpectedUnEuphemisticCue: 'un-euphemistic adult-fiction prose voice',
      ExpectedConsentingAdultsCue: 'strictly consenting adults',
    });

    const { calls, service } = createHarness([
      GeneratorFixture.ScenarioXml,
      GeneratorFixture.ScenarioXml,
      GeneratorFixture.ScenarioXml,
    ]);

    await service.generateScenario({
      plotIdea: GeneratorFixture.PlotIdea,
      contentCeiling: ContentCeiling.ExplicitNsfw,
    });
    const nsfwSystem = calls[suite.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleSystem,
    ).content;
    const nsfwUser = calls[suite.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(nsfwUser.includes(suite.ExplicitNsfwCeilingLine), true);
    assert.equal(nsfwSystem.includes(suite.ExpectedNsfwCue), true);
    assert.equal(nsfwSystem.includes(suite.ExpectedUnEuphemisticCue), true);
    assert.equal(nsfwSystem.includes(suite.ExpectedConsentingAdultsCue), true);

    await service.generateScenario({
      plotIdea: GeneratorFixture.PlotIdea,
      contentCeiling: ContentCeiling.ExplicitOpen,
    });
    const openSystem = calls[suite.One].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleSystem,
    ).content;
    const openUser = calls[suite.One].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(openUser.includes(suite.ExplicitOpenCeilingLine), true);
    assert.equal(openSystem.includes(suite.ExpectedNsfwCue), false);
    assert.equal(openSystem.includes(suite.ExpectedUnEuphemisticCue), false);

    await service.generateScenario({
      plotIdea: GeneratorFixture.PlotIdea,
      contentCeiling: ContentCeiling.Sensual,
    });
    const sensualSystem = calls[suite.Two].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleSystem,
    ).content;
    const sensualUser = calls[suite.Two].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(sensualUser.includes(suite.SensualCeilingLine), true);
    assert.equal(sensualSystem.includes(suite.ExpectedNsfwCue), false);
    assert.equal(sensualSystem.includes(suite.ExpectedUnEuphemisticCue), false);
  });

  it('includes World direction right after Style notes in generator scenario context (including generateEncounterNpcs) when provided and omits when empty', async () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      StyleNotes: 'Dry coastal realism.',
      PaddedWorldDirection: '  Beastkin nobles are haughty; keep small talk clipped.  ',
      BlankWorldDirection: '   ',
      ExpectedStyleLine: 'Style notes: Dry coastal realism.',
      ExpectedWorldDirectionLine: 'World direction: Beastkin nobles are haughty; keep small talk clipped.',
      WorldDirectionPrefix: 'World direction:',
      EncounterNpcXml:
        '<npc_add handle="dock-clerk" name="Maren" species="Human" gender="Female" age="Adult" role="Clerk" demeanor="brisk" status="tallying crates" manner="taps her ledger impatiently" wants="clear the quay" limit="refuses bribes">Short dark hair and ink-stained sleeves.</npc_add>',
    });

    const { calls, service, store } = createHarness([
      GeneratorFixture.PlayerXml,
      GeneratorFixture.PlayerXml,
      suite.EncounterNpcXml,
      suite.EncounterNpcXml,
    ]);

    await service.generatePlayer({
      scenario: {
        title: GeneratorFixture.TitleExpected,
        premise: GeneratorFixture.PremiseExpected,
        styleNotes: suite.StyleNotes,
        worldDirection: suite.PaddedWorldDirection,
      },
    });
    const withDirUser = calls[suite.Zero].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    const styleIdx = withDirUser.indexOf(suite.ExpectedStyleLine);
    const worldDirIdx = withDirUser.indexOf(suite.ExpectedWorldDirectionLine);
    assert.equal(styleIdx >= suite.Zero && worldDirIdx > styleIdx, true);

    await service.generatePlayer({
      scenario: {
        title: GeneratorFixture.TitleExpected,
        premise: GeneratorFixture.PremiseExpected,
        styleNotes: suite.StyleNotes,
        worldDirection: suite.BlankWorldDirection,
      },
    });
    const withoutDirUser = calls[suite.One].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(withoutDirUser.includes(suite.WorldDirectionPrefix), false);

    const persistedCampaign = store.createCampaign({
      campaignType: CampaignType.Solo,
      title: GeneratorFixture.TitleExpected,
      premise: GeneratorFixture.PremiseExpected,
      styleNotes: suite.StyleNotes,
      encounterConfig: EncounterConfig.fromObject({}).toObject(),
    });
    await service.generateEncounterNpcs({
      campaign: {
        ...persistedCampaign,
        worldDirection: suite.PaddedWorldDirection,
      },
      activeNpcs: [],
    });
    const npcWithDirUser = calls[suite.Two].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    const npcStyleIdx = npcWithDirUser.indexOf(suite.ExpectedStyleLine);
    const npcWorldDirIdx = npcWithDirUser.indexOf(suite.ExpectedWorldDirectionLine);
    assert.equal(npcStyleIdx >= suite.Zero && npcWorldDirIdx > npcStyleIdx, true);

    await service.generateEncounterNpcs({
      campaign: {
        ...persistedCampaign,
        worldDirection: suite.BlankWorldDirection,
      },
      activeNpcs: [],
    });
    const npcWithoutDirUser = calls[suite.Three].payload.messages.find(
      (msg) => msg.role === GeneratorFixture.RoleUser,
    ).content;
    assert.equal(npcWithoutDirUser.includes(suite.WorldDirectionPrefix), false);
  });
});
