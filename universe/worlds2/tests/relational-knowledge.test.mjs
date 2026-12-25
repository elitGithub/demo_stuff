import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { BrainRoundAnswer } from '../src/brain/BrainRoundAnswer.mjs';
import { BrainRoundRequest } from '../src/brain/BrainRoundRequest.mjs';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { WorldsConfig } from '../src/config.mjs';
import { GlossaryMatcher } from '../src/engine/GlossaryMatcher.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { StorySlice } from '../src/engine/StorySlice.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { CampaignGeneratorService } from '../src/generator/CampaignGeneratorService.mjs';
import { Router } from '../src/http/Router.mjs';
import { ZetaPlotStructurer } from '../src/import/ZetaPlotStructurer.mjs';
import { MuseService } from '../src/scribe/MuseService.mjs';
import { PedantService } from '../src/scribe/PedantService.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeKnowledge } from '../src/scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { CardEntryRules } from '../src/store/CardEntryRules.mjs';
import { CharacterCard } from '../src/store/CharacterCard.mjs';
import { CharacterTemplate } from '../src/store/CharacterTemplate.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTemplateRole } from '../src/store/enums/CharacterTemplateRole.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { ProposalAction } from '../src/store/enums/ProposalAction.mjs';
import { ProposalState } from '../src/store/enums/ProposalState.mjs';
import { RoundState } from '../src/store/enums/RoundState.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';

const Suite = Object.freeze({
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-relational-knowledge-',
  MigrationDbName: 'v20-to-v21.sqlite',
  SeedImportDbName: 'finally-unsealed-seed.sqlite',
  Utf8Encoding: 'utf8',
  ParentSegment: '..',
  SeedPlotsDir: 'seed-plots',
  SeedPlotFilename: 'finally-unsealed-expanded.json',
  MissingSeedPlotReason: 'Optional local seed plot finally-unsealed-expanded.json is absent.',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Fifteen: 15,
  StatusOk: 200,
  StatusCreated: 201,
  StatusBadRequest: 400,
  ExpectedLatestVersion: 27,
  InvalidAboutNumber: 123,
  OverlongAboutLength: 61,
  FillerChar: 'a',
  Space: ' ',
  EmptyText: '',
  BlankSpaces: '   ',
  CsrfToken: 'relational-knowledge-csrf',
  CsrfHeader: 'x-worlds-csrf',
  OriginHeader: 'origin',
  ContentTypeHeader: 'content-type',
  JsonContentType: 'application/json',
  HostLocal: '127.0.0.1',
  PortZero: 0,
  TestModel: 'openai/gpt-4.1-mini',
  LargeContext: 64000,
  PromptTokens: 120,
  CompletionTokens: 40,
  CostUsd: 0.001,
  DefaultReplyReserve: 1200,
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  MethodDelete: 'DELETE',
  CampaignTitleA: 'Finally Unsealed Test',
  CampaignTitleB: 'Other Realm',
  Premise: 'A sealed prince returns to Eldoria.',
  Location: 'Bellford Courtyard',
  TimeLabel: 'Morning',
  FrostSlug: 'frost-stormcrown',
  FrostSlugUpperPadded: '  FROST-STORMCROWN  ',
  FrostName: 'Frost Stormcrown',
  TralliskaSlug: 'tralliska-the-gray',
  TralliskaSlugUpperPadded: '  TRALLISKA-THE-GRAY ',
  TralliskaName: 'Tralliska the Gray',
  MorwenSlug: 'morwen-vance',
  MorwenName: 'Morwen Vance',
  EvanderSlug: 'evander-belmere',
  EvanderName: 'Lord Evander Belmere',
  OutsiderSlug: 'outsider-mage',
  OutsiderName: 'Outsider Mage',
  UnknownSlug: 'nonexistent-character',
  StaleCharacterId: 'char-stale-orphan',
  HiddenFeatureFrost: 'True age is several centuries old behind youthful looks',
  HiddenFeatureEvander: 'Wears a hidden Cabal signet inside his coat lining',
  HiddenFeatureMorwen: 'Carries an unmarked wax seal in her boot heel',
  GlossaryTermOne: 'Cabal of the Returning Crown',
  GlossaryDefOne: 'A rumored society of disgraced nobles.',
  GlossaryDeepOne: 'They fund sabotage along the Bellford river road.',
  GlossaryTermTwo: 'Pre-Schism Wards',
  GlossaryDeepTwo: 'Anchored by resonant silver inlays beneath old keeps.',
  TopicVault: 'Amber Vault',
  TopicTower: 'Watchtower',
  InvalidTagAbout: '<script>',
  KnowledgeFactOne: 'The vault opens only at dusk with a silver key.',
  KnowledgeFactTwo: 'Two guards rotate at the eastern gate.',
  KnowledgeFactGeneral: 'The northern pass freezes before mid-autumn.',
  KnowledgeAboutTralliska: 'She secretly keeps a ledger of pre-Schism seals.',
  RelationshipText: 'Wary of his motives since the ambush.',
  EditedRelationshipText: 'Cautiously respects his restraint.',
  TralliskaSecretBookText: 'Keeps a crystal key hidden in her satchel.',
  TurnUserText: 'They pause near the stone archway.',
  TurnAssistantText: 'Morwen watches the road ahead.',
  TemplateLabel: 'Frost Library Copy',
  MalformedJson: '{broken-json',
  Timestamp: '2026-12-16T12:00:00.000Z',
  BadArrayValue: 'not-an-array',
  TableInfoGlossarySql: 'PRAGMA table_info(glossary_entries)',
  IndexListGlossarySql: 'PRAGMA index_list(glossary_entries)',
  IndexListCardEntriesSql: 'PRAGMA index_list(card_entries)',
  IndexListBrainProposalsSql: 'PRAGMA index_list(brain_proposals)',
  PragmaForeignKeyCheckSql: 'PRAGMA foreign_key_check',
  PragmaUserVersionSql: 'PRAGMA user_version',
  KnownByColumn: 'known_by_json',
  GlossaryIndexName: 'idx_glossary_campaign_pos',
  CardEntriesIndexName: 'idx_card_entries_character_state',
  BrainProposalsIndexName: 'idx_brain_proposals_campaign_state',
  SelectRawCardJsonSql: 'SELECT id, card_json FROM characters',
  SelectGlossaryKnowersSql: 'SELECT glossary_entry_id, character_id FROM glossary_entry_knowers ORDER BY glossary_entry_id ASC, character_id ASC',
  SelectHiddenKnowersSql: 'SELECT subject_character_id, knower_character_id FROM character_hidden_feature_knowers ORDER BY subject_character_id ASC, knower_character_id ASC',
  SelectCardEntriesSql: 'SELECT id, kind, about_name, about_character_id, replaces_entry_id FROM card_entries ORDER BY position ASC',
  SelectBrainProposalsSql: 'SELECT id, entry_id, kind, about_name, text FROM brain_proposals',
  UpdateCardJsonSql: 'UPDATE characters SET card_json = ? WHERE id = ?',
  DowngradeToV20Sql: `
    PRAGMA foreign_keys = OFF;
    DROP TABLE IF EXISTS glossary_entry_knowers;
    DROP TABLE IF EXISTS character_hidden_feature_knowers;
    CREATE TABLE glossary_entries_v20 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      term TEXT NOT NULL CHECK (length(trim(term)) > 0),
      aliases_json TEXT NOT NULL DEFAULT '[]',
      definition TEXT NOT NULL DEFAULT '',
      deep_notes TEXT NOT NULL DEFAULT '',
      knowledge_domains_json TEXT NOT NULL DEFAULT '[]',
      known_by_json TEXT NOT NULL DEFAULT '[]',
      category TEXT NOT NULL DEFAULT 'lore' CHECK (category IN ('faction', 'location', 'lore', 'rule', 'item', 'other')),
      secret_notes TEXT NOT NULL DEFAULT '',
      always_active INTEGER NOT NULL DEFAULT 0 CHECK (always_active IN (0, 1)),
      position INTEGER NOT NULL CHECK (position >= 1),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      CHECK (length(trim(definition)) > 0 OR length(trim(deep_notes)) > 0 OR length(trim(secret_notes)) > 0)
    );
    INSERT INTO glossary_entries_v20 (
      id, campaign_id, term, aliases_json, definition, deep_notes,
      knowledge_domains_json, known_by_json, category, secret_notes,
      always_active, position, created_at, updated_at
    )
    SELECT
      id, campaign_id, term, aliases_json, definition, deep_notes,
      knowledge_domains_json, '[]', category, secret_notes,
      always_active, position, created_at, updated_at
    FROM glossary_entries;
    DROP TABLE glossary_entries;
    ALTER TABLE glossary_entries_v20 RENAME TO glossary_entries;
    CREATE INDEX idx_glossary_campaign_pos
      ON glossary_entries (campaign_id, always_active DESC, position ASC, id ASC);

    CREATE TABLE card_entries_v20 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('direction', 'status', 'relationship', 'want', 'belief', 'like', 'dislike',
        'sexual_preference', 'trait', 'habit', 'ability', 'other')),
      about_name TEXT,
      about_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
      text TEXT NOT NULL CHECK (length(trim(text)) > 0),
      author TEXT NOT NULL CHECK (author IN ('operator', 'round')),
      round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
      retired_by_round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
      state TEXT NOT NULL CHECK (state IN ('current', 'replaced', 'retired')),
      replaces_entry_id TEXT REFERENCES card_entries(id) ON DELETE SET NULL,
      position INTEGER NOT NULL CHECK (position >= 1),
      needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      CHECK (
        (kind = 'relationship' AND about_name IS NOT NULL AND length(trim(about_name)) > 0)
        OR (kind <> 'relationship' AND about_name IS NULL AND about_character_id IS NULL)
      )
    );
    INSERT INTO card_entries_v20 SELECT * FROM card_entries;
    DROP TABLE card_entries;
    ALTER TABLE card_entries_v20 RENAME TO card_entries;
    CREATE INDEX idx_card_entries_character_state ON card_entries(character_id, state, kind, position);

    CREATE TABLE brain_proposals_v20 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      round_character_id TEXT NOT NULL REFERENCES brain_round_characters(id) ON DELETE CASCADE,
      character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
      action TEXT NOT NULL CHECK (action IN ('add', 'replace', 'retire', 'field')),
      entry_id TEXT REFERENCES card_entries(id) ON DELETE CASCADE,
      kind TEXT CHECK (kind IS NULL OR kind IN ('direction', 'status', 'relationship', 'want', 'belief', 'like',
        'dislike', 'sexual_preference', 'trait', 'habit', 'ability', 'other')),
      about_name TEXT,
      field TEXT,
      text TEXT,
      state TEXT NOT NULL CHECK (state IN ('pending', 'accepted', 'dropped')),
      created_at TEXT NOT NULL,
      decided_at TEXT
    );
    INSERT INTO brain_proposals_v20 (
      id, campaign_id, round_character_id, character_id, action, entry_id, kind,
      about_name, field, text, state, created_at, decided_at
    )
    SELECT
      id, campaign_id, round_character_id, character_id, action, entry_id, kind,
      about_name, field, text, state, created_at, decided_at
    FROM brain_proposals;
    DROP TABLE brain_proposals;
    ALTER TABLE brain_proposals_v20 RENAME TO brain_proposals;
    CREATE INDEX idx_brain_proposals_campaign_state ON brain_proposals(campaign_id, state);
    PRAGMA user_version = 20;
    PRAGMA foreign_keys = ON;
  `,
  UpdateGlossaryKnownBySql: 'UPDATE glossary_entries SET known_by_json = ? WHERE id = ?',
  InsertBrainRoundSql: `INSERT INTO brain_rounds (id, campaign_id, state, model, to_seq, started_at, finished_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)`,
  InsertBrainRoundCharSql: `INSERT INTO brain_round_characters (
      id, round_id, character_id, state, from_seq, to_seq, started_at, finished_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  InsertBrainProposalSql: `INSERT INTO brain_proposals (
      id, campaign_id, round_character_id, character_id, action, entry_id, kind, about_name, field, text, state, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
  RoundId: 'round-v20-migration',
  RoundCharId: 'round-char-v20-migration',
  ProposalId: 'proposal-v20-replace',
  RoundCharDoneState: 'done',
  BrainXmlKnowledgeMulti: `<add kind="knowledge" about="Amber Vault">The vault opens only at dusk with a silver key.</add>
<add kind="knowledge" about="Watchtower">The vault opens only at dusk with a silver key.</add>
<add kind="knowledge" about="  amber vault  ">The vault opens only at dusk with a silver key.</add>
<add kind="knowledge" about="">The northern pass freezes before mid-autumn.</add>
<add kind="knowledge">Two guards rotate at the eastern gate.</add>
<add kind="knowledge" about="<script>">Invalid topic tag.</add>`,
  GeneratorCharacterXml: `<name>Astorion</name>
<slug>astorion</slug>
<personality_summary>Calculating rival mage.</personality_summary>
<lorebook kind="knowledge" about="Amber Vault">Knows the vault seal weakens during eclipses.</lorebook>
<lorebook kind="knowledge" about="">Knows the old road through the marsh.</lorebook>
<lorebook kind="knowledge">Knows the Cabal courier cipher.</lorebook>
<lorebook kind="knowledge" about="***">Should be dropped.</lorebook>`,
  StructurerCharacterXml: `<personality_summary>Seasoned archivist.</personality_summary>
<lorebook kind="knowledge" about="Amber Vault">Knows the vault seal weakens during eclipses.</lorebook>
<lorebook kind="knowledge" about="">Knows the old road through the marsh.</lorebook>
<lorebook kind="knowledge">Knows the Cabal courier cipher.</lorebook>`,
  StructurerPlotXml: '<premise>A sealed prince returns to Eldoria.</premise>',
  StructurerTitle: 'Vault Chronicles',
  ExpectedKnowledgeLineWithAbout: 'Knows about Amber Vault: The vault opens only at dusk with a silver key.',
  ExpectedKnowledgeLineGeneral: 'Knowledge: The northern pass freezes before mid-autumn.',
  KnowledgePromptHint: 'optional topic or person for knowledge',
  KnowledgeLabel: 'Knowledge',
  KnowledgeProposalXml: '<add kind="knowledge" about="Tralliska the Gray">She secretly keeps a ledger of pre-Schism seals.</add>',
  KnowledgeNewProposalXml: '<add kind="knowledge" about="Tralliska the Gray">She forged the western seal during the winter thaw.</add>',
  KnowledgeNewFactText: 'She forged the western seal during the winter thaw.',
  PedantNoneText: 'NONE',
  PedantTurnId: 'turn-pedant-probe',
  PedantBeatId: 'beat-pedant-probe',
  PedantTurnIdSecond: 'turn-pedant-probe-second',
  PedantBeatIdSecond: 'beat-pedant-probe-second',
  PersonalityOnly: 'Quiet observer who keeps to the shadows.',
  DoesNotKnowPhrase: ' does not know ',
  PublicDirName: 'public',
  SampleFiledFactId: 'fact-1',
  GlossaryPromptSnippet: 'We heard rumors about the Cabal of the Returning Crown.',
  PathCampaigns: '/api/campaigns',
  PathFromWizard: '/api/campaigns/from-wizard',
  PathCampaignsPrefix: '/api/campaigns/',
  SegmentCharacters: '/characters',
  SegmentGlossary: '/glossary',
  SeedMorwenSlug: 'morwen-halgrave',
  SeedTarynSlug: 'taryn-greymark',
  SeedLysandraSlug: 'lysandra-mirelen',
  SeedSylphiraSlug: 'sylphira-redbrook',
  SeedBastianSlug: 'bastian-hale',
  SeedAstorionSlug: 'astorion',
  SeedClaraSlug: 'clara-veren',
  SeedEdricSlug: 'edric-halloway',
  SeedMagicTerm: 'Magic, Barrier Rune Circles & Forbidden Sorcery',
  SeedGlossaryHaystack: 'They studied Rune Circles and whispered of the Cabal of the Returning Crown.',
  SeedForbiddenMorwenSecrets: Object.freeze([
    "demon's skin",
    'Silver-Skin',
    'artificial body',
    'artificial bodies',
    'varies by vessel',
    'traveling shell',
    'incarnation',
    'mana-burn',
    'Solene',
    'concealed sleeve stiletto',
  ]),
  SeedTralliskaHiddenSnippet: 'artificial bodies',
  SeedFrostHiddenSnippet: 'Silver-Skin',
});

/**
 * @param {string} baseUrl
 * @param {string} method
 * @param {string} routePath
 * @param {object | null} [body]
 * @returns {Promise<{status: number, body: object}>}
 * @throws {Error}
 */
async function sendJson(baseUrl, method, routePath, body = null) {
  const headers = {
    [Suite.CsrfHeader]: Suite.CsrfToken,
    [Suite.OriginHeader]: baseUrl,
  };
  if (body !== null) {
    headers[Suite.ContentTypeHeader] = Suite.JsonContentType;
  }
  const response = await fetch(`${baseUrl}${routePath}`, {
    method,
    headers,
    ...(body !== null ? { body: JSON.stringify(body) } : {}),
  });
  const parsed = await response.json();
  return { status: response.status, body: parsed };
}

/**
 * @returns {Promise<{router: Router, store: SqliteStore, scribeService: ScribeService, baseUrl: string, close: () => Promise<void>}>}
 * @throws {Error}
 */
async function startTestServer() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
  const publicDir = path.join(tempDir, Suite.PublicDirName);
  fs.mkdirSync(publicDir, { recursive: true });
  const store = new SqliteStore(Suite.MemoryDb);
  const config = WorldsConfig.load({ rootDir: tempDir, env: {} });
  const stubClient = {
    /**
     * @returns {Promise<{text: string}>}
     */
    async complete() {
      return { text: Suite.EmptyText };
    },
    /**
     * @returns {AsyncGenerator<string, void, unknown>}
     */
    async *stream() {
      yield Suite.EmptyText;
    },
  };
  const modelCatalog = {
    /**
     * @returns {Promise<Array<object>>}
     */
    async listModels() {
      return [];
    },
    /**
     * @returns {number}
     */
    contextLength() {
      return Suite.LargeContext;
    },
  };
  const modelAvailability = {
    /**
     * @returns {Promise<Array<object>>}
     */
    async checkSlotChanges() {
      return [];
    },
    /**
     * @returns {Promise<Array<object>>}
     */
    async checkOverrideChange() {
      return [];
    },
    /**
     * @returns {null}
     */
    blockingMessage() {
      return null;
    },
  };
  const scribeService = new ScribeService({ store });
  const pedantService = new PedantService({ store, client: stubClient, scribeService });
  const museService = new MuseService({ store, client: stubClient, scribeService });
  const brainRoundService = new BrainRoundService({
    store,
    client: stubClient,
    scribeService,
    modelCatalog,
    modelAvailability,
  });
  const turnEngine = new TurnEngine({
    store,
    client: stubClient,
    scribeService,
    pedantService,
    modelCatalog,
  });
  const router = new Router({
    config,
    store,
    scribeService,
    pedantService,
    museService,
    brainRoundService,
    turnEngine,
    publicDir,
    csrfToken: Suite.CsrfToken,
    port: Suite.PortZero,
    rateLimiter: {
      /**
       * @returns {{allowed: boolean}}
       */
      consume() {
        return { allowed: true };
      },
    },
    activeControllers: new Set(),
    modelCatalog,
    modelAvailability,
  });
  const server = http.createServer((request, response) => {
    router.handle(request, response);
  });
  await new Promise((resolve) => server.listen(Suite.PortZero, Suite.HostLocal, resolve));
  const { port } = server.address();
  router.setPort(port);
  const baseUrl = `http://${Suite.HostLocal}:${port}`;
  return {
    router,
    store,
    scribeService,
    baseUrl,
    /**
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async close() {
      await new Promise((resolve) => server.close(resolve));
      store.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    },
  };
}

describe('Relational Character Knowledge & EntryKind.Knowledge (Schema v21)', () => {
  it('upgrades a v20 database to v21 without FK cascade data loss, strips legacy JSON fields, and restores PRAGMA foreign_keys = 1', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
    const dbPath = path.join(tempDir, Suite.MigrationDbName);
    try {
      const seedStore = new SqliteStore(dbPath);
      const campaignA = seedStore.createCampaign({ title: Suite.CampaignTitleA });
      const campaignB = seedStore.createCampaign({ title: Suite.CampaignTitleB });
      const frost = seedStore.createCharacter(campaignA.id, {
        slug: Suite.FrostSlug,
        name: Suite.FrostName,
        isPlayer: true,
        card: { hiddenFeatures: Suite.HiddenFeatureFrost },
      });
      const tralliska = seedStore.createCharacter(campaignA.id, {
        slug: Suite.TralliskaSlug,
        name: Suite.TralliskaName,
      });
      const morwen = seedStore.createCharacter(campaignA.id, {
        slug: Suite.MorwenSlug,
        name: Suite.MorwenName,
      });
      const outsider = seedStore.createCharacter(campaignB.id, {
        slug: Suite.OutsiderSlug,
        name: Suite.OutsiderName,
      });

      const glossaryOne = seedStore.createGlossaryEntry(campaignA.id, {
        term: Suite.GlossaryTermOne,
        definition: Suite.GlossaryDefOne,
        deepNotes: Suite.GlossaryDeepOne,
      });
      const glossaryTwo = seedStore.createGlossaryEntry(campaignA.id, {
        term: Suite.GlossaryTermTwo,
        deepNotes: Suite.GlossaryDeepTwo,
      });

      const statusEntryFirst = seedStore.createCardEntry(campaignA.id, tralliska.id, {
        kind: EntryKind.Status,
        text: Suite.RelationshipText,
      });
      const statusEntrySecond = seedStore.editCardEntry(campaignA.id, tralliska.id, statusEntryFirst.id, {
        text: Suite.EditedRelationshipText,
      });
      const seqBeforeUpgrade = seedStore.getLocalChangeSeq();
      seedStore.close();

      const v20Db = new DatabaseSync(dbPath);
      try {
        v20Db.exec(Suite.DowngradeToV20Sql);
        v20Db.prepare(Suite.UpdateGlossaryKnownBySql).run(
          JSON.stringify([
            `${Suite.Space}${tralliska.id}${Suite.Space}`,
            tralliska.id,
            Suite.StaleCharacterId,
            outsider.id,
          ]),
          glossaryOne.id,
        );
        v20Db.prepare(Suite.UpdateGlossaryKnownBySql).run(Suite.MalformedJson, glossaryTwo.id);

        const frostCardWithLegacy = {
          ...CharacterCard.fromObject({ hiddenFeatures: Suite.HiddenFeatureFrost }).toObject(),
          hiddenFeaturesKnownBy: [
            `${Suite.Space}${tralliska.id}${Suite.Space}`,
            frost.id,
            Suite.StaleCharacterId,
            outsider.id,
          ],
        };
        v20Db.prepare(Suite.UpdateCardJsonSql).run(JSON.stringify(frostCardWithLegacy), frost.id);

        v20Db.prepare(Suite.InsertBrainRoundSql).run(
          Suite.RoundId,
          campaignA.id,
          RoundState.Done,
          Suite.TestModel,
          Suite.Zero,
          Suite.Timestamp,
          Suite.Timestamp,
        );
        v20Db.prepare(Suite.InsertBrainRoundCharSql).run(
          Suite.RoundCharId,
          Suite.RoundId,
          tralliska.id,
          Suite.RoundCharDoneState,
          Suite.Zero,
          Suite.Zero,
          Suite.Timestamp,
          Suite.Timestamp,
        );
        v20Db.prepare(Suite.InsertBrainProposalSql).run(
          Suite.ProposalId,
          campaignA.id,
          Suite.RoundCharId,
          tralliska.id,
          ProposalAction.Replace,
          statusEntrySecond.id,
          EntryKind.Status,
          null,
          Suite.EditedRelationshipText,
          ProposalState.Pending,
          Suite.Timestamp,
        );
      } finally {
        v20Db.close();
      }

      const upgraded = new SqliteStore(dbPath);
      try {
        assert.equal(SchemaUpgrades.Latest, Suite.ExpectedLatestVersion);
        assert.equal(upgraded.getLocalChangeSeq(), seqBeforeUpgrade);

        const reloadedGlossaryOne = upgraded.getGlossaryEntry(campaignA.id, glossaryOne.id);
        const reloadedGlossaryTwo = upgraded.getGlossaryEntry(campaignA.id, glossaryTwo.id);
        assert.deepEqual(reloadedGlossaryOne.knownBy, [tralliska.id]);
        assert.deepEqual(reloadedGlossaryTwo.knownBy, []);

        const reloadedFrost = upgraded.getCharacter(campaignA.id, frost.id);
        const reloadedTralliska = upgraded.getCharacter(campaignA.id, tralliska.id);
        assert.deepEqual(reloadedFrost.card.hiddenFeaturesKnownBy, [tralliska.id]);
        assert.deepEqual(reloadedTralliska.knownHiddenFeatureCharacterIds, [frost.id]);
        assert.deepEqual(reloadedTralliska.knownGlossaryIds, [glossaryOne.id]);

        const knowledgeEntry = upgraded.createCardEntry(campaignA.id, tralliska.id, {
          kind: EntryKind.Knowledge,
          about: Suite.TopicVault,
          text: Suite.KnowledgeFactOne,
        });
        assert.equal(knowledgeEntry.kind, EntryKind.Knowledge);
        assert.equal(knowledgeEntry.aboutName, Suite.TopicVault);
        assert.equal(knowledgeEntry.aboutCharacterId, null);

        const generalKnowledgeEntry = upgraded.createCardEntry(campaignA.id, tralliska.id, {
          kind: EntryKind.Knowledge,
          text: Suite.KnowledgeFactGeneral,
        });
        assert.equal(generalKnowledgeEntry.aboutName, null);
        assert.equal(generalKnowledgeEntry.aboutCharacterId, null);

        const inspectDb = new DatabaseSync(dbPath);
        try {
          assert.equal(Number(inspectDb.prepare(Suite.PragmaUserVersionSql).get().user_version), Suite.ExpectedLatestVersion);
          assert.deepEqual(inspectDb.prepare(Suite.PragmaForeignKeyCheckSql).all(), []);

          const glossaryCols = inspectDb.prepare(Suite.TableInfoGlossarySql).all().map((column) => column.name);
          assert.equal(glossaryCols.includes(Suite.KnownByColumn), false);
          assert.equal(
            inspectDb.prepare(Suite.IndexListGlossarySql).all().some((row) => row.name === Suite.GlossaryIndexName),
            true,
          );
          assert.equal(
            inspectDb.prepare(Suite.IndexListCardEntriesSql).all().some((row) => row.name === Suite.CardEntriesIndexName),
            true,
          );
          assert.equal(
            inspectDb.prepare(Suite.IndexListBrainProposalsSql).all().some((row) => row.name === Suite.BrainProposalsIndexName),
            true,
          );

          for (const charRow of inspectDb.prepare(Suite.SelectRawCardJsonSql).all()) {
            const parsedCard = JSON.parse(charRow.card_json);
            assert.equal(Object.hasOwn(parsedCard, CharacterCard.SpecialField.HiddenFeaturesKnownBy), false);
          }

          const glossaryKnowers = inspectDb.prepare(Suite.SelectGlossaryKnowersSql).all();
          assert.equal(glossaryKnowers.length, Suite.One);
          assert.equal(glossaryKnowers[Suite.Zero].glossary_entry_id, glossaryOne.id);
          assert.equal(glossaryKnowers[Suite.Zero].character_id, tralliska.id);

          const hiddenKnowers = inspectDb.prepare(Suite.SelectHiddenKnowersSql).all();
          assert.equal(hiddenKnowers.length, Suite.One);
          assert.equal(hiddenKnowers[Suite.Zero].subject_character_id, frost.id);
          assert.equal(hiddenKnowers[Suite.Zero].knower_character_id, tralliska.id);

          const entries = inspectDb.prepare(Suite.SelectCardEntriesSql).all();
          const preservedSecond = entries.find((entry) => entry.id === statusEntrySecond.id);
          assert.equal(preservedSecond.replaces_entry_id, statusEntryFirst.id);

          const proposals = inspectDb.prepare(Suite.SelectBrainProposalsSql).all();
          assert.equal(proposals.length, Suite.One);
          assert.equal(proposals[Suite.Zero].id, Suite.ProposalId);
          assert.equal(proposals[Suite.Zero].entry_id, statusEntrySecond.id);
        } finally {
          inspectDb.close();
        }

        assert.equal(upgraded.deleteGlossaryEntry(campaignA.id, glossaryOne.id), true);
        assert.deepEqual(upgraded.getCharacter(campaignA.id, tralliska.id).knownGlossaryIds, []);

        assert.equal(upgraded.deleteCharacter(campaignA.id, tralliska.id), true);
        assert.deepEqual(upgraded.getCharacter(campaignA.id, frost.id).card.hiddenFeaturesKnownBy, []);
        assert.equal(upgraded.getCharacter(campaignA.id, morwen.id).name, Suite.MorwenName);
      } finally {
        upgraded.close();
      }

      const verifyCascadeDb = new DatabaseSync(dbPath);
      try {
        assert.deepEqual(verifyCascadeDb.prepare(Suite.SelectGlossaryKnowersSql).all(), []);
        assert.deepEqual(verifyCascadeDb.prepare(Suite.SelectHiddenKnowersSql).all(), []);
        assert.deepEqual(verifyCascadeDb.prepare(Suite.PragmaForeignKeyCheckSql).all(), []);
      } finally {
        verifyCascadeDb.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('enforces relational validation, simultaneous subject+knower updates, card_json omission, and cascades in SqliteStore', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
    const dbPath = path.join(tempDir, Suite.MigrationDbName);
    try {
      const store = new SqliteStore(dbPath);
      let campaignA;
      let frost;
      let tralliska;
      let morwen;
      let glossaryOne;
      try {
        campaignA = store.createCampaign({ title: Suite.CampaignTitleA });
        const campaignB = store.createCampaign({ title: Suite.CampaignTitleB });
        frost = store.createCharacter(campaignA.id, {
          slug: Suite.FrostSlug,
          name: Suite.FrostName,
          isPlayer: true,
          card: { hiddenFeatures: Suite.HiddenFeatureFrost },
        });
        tralliska = store.createCharacter(campaignA.id, {
          slug: Suite.TralliskaSlug,
          name: Suite.TralliskaName,
          card: { hiddenFeatures: Suite.HiddenFeatureEvander },
        });
        morwen = store.createCharacter(campaignA.id, {
          slug: Suite.MorwenSlug,
          name: Suite.MorwenName,
          card: { hiddenFeatures: Suite.HiddenFeatureMorwen },
        });
        const outsider = store.createCharacter(campaignB.id, {
          slug: Suite.OutsiderSlug,
          name: Suite.OutsiderName,
        });
        glossaryOne = store.createGlossaryEntry(campaignA.id, {
          term: Suite.GlossaryTermOne,
          definition: Suite.GlossaryDefOne,
          deepNotes: Suite.GlossaryDeepOne,
        });
        const outsiderGlossary = store.createGlossaryEntry(campaignB.id, {
          term: Suite.GlossaryTermTwo,
          deepNotes: Suite.GlossaryDeepTwo,
        });

        assert.throws(
          () => store.updateGlossaryEntry(campaignA.id, glossaryOne.id, { knownBy: [outsider.id] }),
          RangeError,
        );
        assert.throws(
          () => store.updateCharacter(campaignA.id, tralliska.id, { knownGlossaryIds: [outsiderGlossary.id] }),
          RangeError,
        );
        assert.throws(
          () => store.updateCharacter(campaignA.id, tralliska.id, { knownHiddenFeatureCharacterIds: [outsider.id] }),
          RangeError,
        );
        assert.throws(
          () => store.updateCharacter(campaignA.id, tralliska.id, { knownHiddenFeatureCharacterIds: [tralliska.id] }),
          RangeError,
        );
        assert.throws(
          () => store.updateCharacter(campaignA.id, tralliska.id, { card: { hiddenFeaturesKnownBy: [outsider.id] } }),
          RangeError,
        );

        const patchedTralliska = store.updateCharacter(campaignA.id, tralliska.id, {
          card: { hiddenFeaturesKnownBy: [tralliska.id, morwen.id] },
          knownHiddenFeatureCharacterIds: [frost.id],
          knownGlossaryIds: [glossaryOne.id],
        });
        assert.deepEqual(patchedTralliska.card.hiddenFeaturesKnownBy, [morwen.id]);
        assert.deepEqual(patchedTralliska.knownHiddenFeatureCharacterIds, [frost.id]);
        assert.deepEqual(patchedTralliska.knownGlossaryIds, [glossaryOne.id]);

        const listedChars = store.listCharacters(campaignA.id).items;
        const listedFrost = listedChars.find((member) => member.id === frost.id);
        const listedMorwen = listedChars.find((member) => member.id === morwen.id);
        assert.deepEqual(listedFrost.card.hiddenFeaturesKnownBy, [tralliska.id]);
        assert.deepEqual(listedMorwen.knownHiddenFeatureCharacterIds, [tralliska.id]);

        const listedGlossary = store.listGlossaryEntries(campaignA.id).items;
        assert.deepEqual(listedGlossary[Suite.Zero].knownBy, [tralliska.id]);

        const glossaryBudget = RequestBudget.create({
          contextLength: null,
          replyReserve: Suite.DefaultReplyReserve,
          charsPerToken: Suite.Four,
        });
        const tralliskaGlossarySelection = GlossaryMatcher.selectForCharacter({
          entries: listedGlossary,
          haystackText: Suite.GlossaryPromptSnippet,
          characterId: patchedTralliska.id,
          characterDomains: patchedTralliska.knowledgeDomains,
          budget: glossaryBudget,
          usedTokens: Suite.Zero,
        });
        const morwenGlossarySelection = GlossaryMatcher.selectForCharacter({
          entries: listedGlossary,
          haystackText: Suite.GlossaryPromptSnippet,
          characterId: listedMorwen.id,
          characterDomains: listedMorwen.knowledgeDomains,
          budget: glossaryBudget,
          usedTokens: Suite.Zero,
        });
        assert.equal(tralliskaGlossarySelection.text.includes(Suite.GlossaryDeepOne), true);
        assert.equal(morwenGlossarySelection.text.includes(Suite.GlossaryDeepOne), false);

        store.setCardFiledFactIds(campaignA.id, tralliska.id, {
          [CharacterCard.Field.HiddenFeatures]: Suite.SampleFiledFactId,
        });
      } finally {
        store.close();
      }

      const rawDb = new DatabaseSync(dbPath);
      try {
        for (const row of rawDb.prepare(Suite.SelectRawCardJsonSql).all()) {
          const parsedCard = JSON.parse(row.card_json);
          assert.equal(Object.hasOwn(parsedCard, CharacterCard.SpecialField.HiddenFeaturesKnownBy), false);
        }
      } finally {
        rawDb.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('resolves slugs across forward references in createCampaignFromWizard and rejects unknown or self knower refs', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const created = store.createCampaignFromWizard({
        title: Suite.CampaignTitleA,
        premise: Suite.Premise,
        player: {
          slug: Suite.FrostSlug,
          name: Suite.FrostName,
          card: {
            hiddenFeatures: Suite.HiddenFeatureFrost,
            hiddenFeaturesKnownBy: [Suite.TralliskaSlugUpperPadded, Suite.TralliskaSlug, Suite.FrostSlug],
          },
        },
        cast: [
          {
            slug: Suite.TralliskaSlug,
            name: Suite.TralliskaName,
            knownHiddenFeatureCharacterIds: [Suite.EvanderSlug],
          },
          {
            slug: Suite.EvanderSlug,
            name: Suite.EvanderName,
            card: { hiddenFeatures: Suite.HiddenFeatureEvander },
          },
        ],
        glossary: [
          {
            term: Suite.GlossaryTermOne,
            definition: Suite.GlossaryDefOne,
            deepNotes: Suite.GlossaryDeepOne,
            knownBy: [Suite.FrostSlugUpperPadded, Suite.TralliskaSlug, Suite.FrostSlug],
          },
        ],
      });

      const frost = created.characters.find((member) => member.slug === Suite.FrostSlug);
      const tralliska = created.characters.find((member) => member.slug === Suite.TralliskaSlug);
      const evander = created.characters.find((member) => member.slug === Suite.EvanderSlug);
      const [glossaryEntry] = store.listAllGlossaryEntries(created.campaign.id);

      assert.deepEqual(frost.card.hiddenFeaturesKnownBy, [tralliska.id]);
      assert.deepEqual(evander.card.hiddenFeaturesKnownBy, [tralliska.id]);
      assert.deepEqual(tralliska.knownHiddenFeatureCharacterIds, [frost.id, evander.id].sort());
      assert.deepEqual(glossaryEntry.knownBy, [frost.id, tralliska.id].sort());
      assert.deepEqual(frost.knownGlossaryIds, [glossaryEntry.id]);
      assert.deepEqual(tralliska.knownGlossaryIds, [glossaryEntry.id]);

      assert.throws(
        () => store.createCampaignFromWizard({
          title: Suite.CampaignTitleB,
          player: {
            slug: Suite.FrostSlug,
            name: Suite.FrostName,
            knownHiddenFeatureCharacterIds: [Suite.FrostSlug],
          },
        }),
        RangeError,
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Suite.CampaignTitleB,
          player: {
            slug: Suite.FrostSlug,
            name: Suite.FrostName,
            card: { hiddenFeaturesKnownBy: [Suite.UnknownSlug] },
          },
        }),
        RangeError,
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Suite.CampaignTitleB,
          player: { slug: Suite.FrostSlug, name: Suite.FrostName },
          glossary: [{
            term: Suite.GlossaryTermOne,
            definition: Suite.GlossaryDefOne,
            knownBy: [Suite.UnknownSlug],
          }],
        }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it('syncs Scribe Book hiddenFeatures audience across from-wizard forward refs and POST/PATCH/DELETE knower routes', async () => {
    const server = await startTestServer();
    try {
      const wizardResponse = await sendJson(server.baseUrl, Suite.MethodPost, Suite.PathFromWizard, {
        title: Suite.CampaignTitleA,
        campaignType: CampaignType.Ensemble,
        premise: Suite.Premise,
        player: {
          slug: Suite.FrostSlug,
          name: Suite.FrostName,
          card: {
            hiddenFeatures: Suite.HiddenFeatureFrost,
            hiddenFeaturesKnownBy: [Suite.TralliskaSlug],
          },
        },
        cast: [
          {
            slug: Suite.TralliskaSlug,
            name: Suite.TralliskaName,
            present: false,
          },
        ],
        glossary: [
          {
            term: Suite.GlossaryTermOne,
            definition: Suite.GlossaryDefOne,
            deepNotes: Suite.GlossaryDeepOne,
            knownBy: [Suite.TralliskaSlug],
          },
        ],
      });
      assert.equal(wizardResponse.status, Suite.StatusCreated);
      const campaignId = wizardResponse.body.campaign.id;
      const frost = wizardResponse.body.characters.find((member) => member.slug === Suite.FrostSlug);
      const tralliska = wizardResponse.body.characters.find((member) => member.slug === Suite.TralliskaSlug);
      assert.notEqual(frost.scribeSubjectId, null);
      assert.notEqual(tralliska.scribeSubjectId, null);

      /**
       * @returns {object}
       * @throws {Error}
       */
      const loadFrostHiddenFact = () => {
        const loaded = server.scribeService.loadState(campaignId);
        const hiddenFact = loaded.state.facts.find(
          (fact) =>
            fact.subject === frost.scribeSubjectId &&
            fact.category === ScribeCategory.Names.Feature &&
            fact.hidden === true &&
            ScribeReplay.live(fact),
        );
        return { state: loaded.state, hiddenFact };
      };

      const initialBook = loadFrostHiddenFact();
      assert.notEqual(initialBook.hiddenFact, undefined);
      assert.equal(ScribeKnowledge.knows(initialBook.state, tralliska.scribeSubjectId, initialBook.hiddenFact), true);

      const postMorwen = await sendJson(
        server.baseUrl,
        Suite.MethodPost,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentCharacters}`,
        {
          slug: Suite.MorwenSlug,
          name: Suite.MorwenName,
          knownHiddenFeatureCharacterIds: [frost.id],
        },
      );
      assert.equal(postMorwen.status, Suite.StatusCreated);
      const morwen = postMorwen.body;
      assert.notEqual(morwen.scribeSubjectId, null);
      assert.deepEqual(morwen.knownHiddenFeatureCharacterIds, [frost.id]);

      const afterPostBook = loadFrostHiddenFact();
      assert.equal(ScribeKnowledge.knows(afterPostBook.state, morwen.scribeSubjectId, afterPostBook.hiddenFact), true);
      assert.equal(ScribeKnowledge.knows(afterPostBook.state, tralliska.scribeSubjectId, afterPostBook.hiddenFact), true);

      const sliceBudget = RequestBudget.create({
        contextLength: null,
        replyReserve: Suite.DefaultReplyReserve,
        charsPerToken: Suite.Four,
      });
      const morwenSliceWithAccess = StorySlice.build({
        state: afterPostBook.state,
        viewer: { subjectId: morwen.scribeSubjectId, omniscient: false, characterId: morwen.id },
        scene: null,
        presentSubjectIds: [frost.scribeSubjectId],
        remoteSubjectIds: [],
        namedText: Suite.EmptyText,
        playerName: frost.name,
        budget: sliceBudget,
        usedTokens: Suite.Zero,
        turnsById: new Map(),
      });
      assert.equal(morwenSliceWithAccess.text.includes(Suite.HiddenFeatureFrost), true);

      const patchRemoveMorwen = await sendJson(
        server.baseUrl,
        Suite.MethodPatch,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentCharacters}/${morwen.id}`,
        {
          knownHiddenFeatureCharacterIds: [],
        },
      );
      assert.equal(patchRemoveMorwen.status, Suite.StatusOk);
      assert.deepEqual(patchRemoveMorwen.body.knownHiddenFeatureCharacterIds, []);

      const afterRemoveBook = loadFrostHiddenFact();
      assert.equal(ScribeKnowledge.knows(afterRemoveBook.state, morwen.scribeSubjectId, afterRemoveBook.hiddenFact), false);
      assert.equal(ScribeKnowledge.knows(afterRemoveBook.state, tralliska.scribeSubjectId, afterRemoveBook.hiddenFact), true);

      const morwenSliceRevoked = StorySlice.build({
        state: afterRemoveBook.state,
        viewer: { subjectId: morwen.scribeSubjectId, omniscient: false, characterId: morwen.id },
        scene: null,
        presentSubjectIds: [frost.scribeSubjectId],
        remoteSubjectIds: [],
        namedText: Suite.EmptyText,
        playerName: frost.name,
        budget: sliceBudget,
        usedTokens: Suite.Zero,
        turnsById: new Map(),
      });
      assert.equal(morwenSliceRevoked.text.includes(Suite.HiddenFeatureFrost), false);

      server.store.updateCampaign(campaignId, {
        models: { pedant: Suite.TestModel },
      });
      const pedantPrompts = [];
      const checkingPedant = new PedantService({
        store: server.store,
        scribeService: server.scribeService,
        client: {
          /**
           * @param {{messages: Array<{content: string}>}} request
           * @returns {Promise<{text: string, spendId: null}>}
           */
          async complete(request) {
            pedantPrompts.push(request.messages[Suite.One].content);
            return { text: Suite.PedantNoneText, spendId: null };
          },
        },
      });
      const pedantTurn = {
        id: Suite.PedantTurnId,
        seq: Suite.One,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: Suite.TurnAssistantText,
        sceneNumber: Suite.One,
        witnessIds: [frost.id, morwen.id],
        beats: [{
          id: Suite.PedantBeatId,
          seq: Suite.One,
          speakerType: SpeakerType.Character,
          characterId: morwen.id,
          speakerName: morwen.name,
          text: Suite.TurnAssistantText,
          witnessIds: [frost.id, morwen.id],
        }],
      };
      await checkingPedant.checkTurn({ campaignId, turn: pedantTurn });
      assert.equal(pedantPrompts.length, Suite.One);
      assert.equal(
        pedantPrompts[Suite.Zero].includes(`${morwen.name}${Suite.DoesNotKnowPhrase}${afterRemoveBook.hiddenFact.id}`),
        true,
      );

      const deleteTralliska = await sendJson(
        server.baseUrl,
        Suite.MethodDelete,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentCharacters}/${tralliska.id}`,
      );
      assert.equal(deleteTralliska.status, Suite.StatusOk);
      const afterDeleteBook = loadFrostHiddenFact();
      assert.equal(ScribeKnowledge.knows(afterDeleteBook.state, tralliska.scribeSubjectId, afterDeleteBook.hiddenFact), false);
      assert.deepEqual(server.store.getCharacter(campaignId, frost.id).card.hiddenFeaturesKnownBy, []);

      const otherCampaign = server.store.createCampaign({ title: Suite.CampaignTitleB });
      const outsider = server.store.createCharacter(otherCampaign.id, {
        slug: Suite.OutsiderSlug,
        name: Suite.OutsiderName,
      });
      const badSelfLink = await sendJson(
        server.baseUrl,
        Suite.MethodPatch,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentCharacters}/${morwen.id}`,
        { knownHiddenFeatureCharacterIds: [morwen.id] },
      );
      assert.equal(badSelfLink.status, Suite.StatusBadRequest);

      const badCrossCampaign = await sendJson(
        server.baseUrl,
        Suite.MethodPatch,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentCharacters}/${morwen.id}`,
        { knownHiddenFeatureCharacterIds: [outsider.id] },
      );
      assert.equal(badCrossCampaign.status, Suite.StatusBadRequest);

      const badShape = await sendJson(
        server.baseUrl,
        Suite.MethodPatch,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentCharacters}/${morwen.id}`,
        { knownGlossaryIds: Suite.BadArrayValue },
      );
      assert.equal(badShape.status, Suite.StatusBadRequest);

      const badGlossaryKnower = await sendJson(
        server.baseUrl,
        Suite.MethodPost,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentGlossary}`,
        {
          term: Suite.GlossaryTermTwo,
          deepNotes: Suite.GlossaryDeepTwo,
          knownBy: [outsider.id],
        },
      );
      assert.equal(badGlossaryKnower.status, Suite.StatusBadRequest);
    } finally {
      await server.close();
    }
  });

  it('syncs knower subjects on subject-side POST/PATCH hiddenFeaturesKnownBy and re-syncs subjects when unarchiving a linked knower', async () => {
    const server = await startTestServer();
    try {
      const createdCampaign = await sendJson(server.baseUrl, Suite.MethodPost, Suite.PathCampaigns, {
        title: Suite.CampaignTitleA,
        premise: Suite.Premise,
      });
      assert.equal(createdCampaign.status, Suite.StatusCreated);
      const campaignId = createdCampaign.body.id;

      const postKnowerFirst = await sendJson(
        server.baseUrl,
        Suite.MethodPost,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentCharacters}`,
        {
          slug: Suite.TralliskaSlug,
          name: Suite.TralliskaName,
          card: { personalitySummary: Suite.PersonalityOnly },
        },
      );
      assert.equal(postKnowerFirst.status, Suite.StatusCreated);
      assert.equal(postKnowerFirst.body.scribeSubjectId, null);

      const postSubject = await sendJson(
        server.baseUrl,
        Suite.MethodPost,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentCharacters}`,
        {
          slug: Suite.FrostSlug,
          name: Suite.FrostName,
          isPlayer: true,
          card: {
            hiddenFeatures: Suite.HiddenFeatureFrost,
            hiddenFeaturesKnownBy: [postKnowerFirst.body.id],
          },
        },
      );
      assert.equal(postSubject.status, Suite.StatusCreated);
      const frost = postSubject.body;
      const tralliskaAfterPost = server.store.getCharacter(campaignId, postKnowerFirst.body.id);
      assert.notEqual(tralliskaAfterPost.scribeSubjectId, null);

      const loadedAfterPost = server.scribeService.loadState(campaignId);
      const frostHiddenAfterPost = loadedAfterPost.state.facts.find(
        (fact) =>
          fact.subject === frost.scribeSubjectId &&
          fact.category === ScribeCategory.Names.Feature &&
          fact.hidden === true &&
          ScribeReplay.live(fact),
      );
      assert.notEqual(frostHiddenAfterPost, undefined);
      assert.equal(
        ScribeKnowledge.knows(loadedAfterPost.state, tralliskaAfterPost.scribeSubjectId, frostHiddenAfterPost),
        true,
      );

      server.store.updateCampaign(campaignId, { models: { pedant: Suite.TestModel } });
      const pedantPrompts = [];
      const pedant = new PedantService({
        store: server.store,
        scribeService: server.scribeService,
        client: {
          /**
           * @param {{messages: Array<{content: string}>}} request
           * @returns {Promise<{text: string, spendId: null}>}
           */
          async complete(request) {
            pedantPrompts.push(request.messages[Suite.One].content);
            return { text: Suite.PedantNoneText, spendId: null };
          },
        },
      });
      await pedant.checkTurn({
        campaignId,
        turn: {
          id: Suite.PedantTurnIdSecond,
          seq: Suite.One,
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: Suite.TurnAssistantText,
          sceneNumber: Suite.One,
          witnessIds: [frost.id, tralliskaAfterPost.id],
          beats: [{
            id: Suite.PedantBeatIdSecond,
            seq: Suite.One,
            speakerType: SpeakerType.Character,
            characterId: tralliskaAfterPost.id,
            speakerName: tralliskaAfterPost.name,
            text: Suite.TurnAssistantText,
            witnessIds: [frost.id, tralliskaAfterPost.id],
          }],
        },
      });
      assert.equal(pedantPrompts.length, Suite.One);
      assert.equal(
        pedantPrompts[Suite.Zero].includes(`${tralliskaAfterPost.name}${Suite.DoesNotKnowPhrase}${frostHiddenAfterPost.id}`),
        false,
      );

      const secondCampaign = await sendJson(server.baseUrl, Suite.MethodPost, Suite.PathCampaigns, {
        title: Suite.CampaignTitleB,
        premise: Suite.Premise,
      });
      assert.equal(secondCampaign.status, Suite.StatusCreated);
      const secondCampaignId = secondCampaign.body.id;

      const patchKnower = await sendJson(
        server.baseUrl,
        Suite.MethodPost,
        `${Suite.PathCampaignsPrefix}${secondCampaignId}${Suite.SegmentCharacters}`,
        {
          slug: Suite.MorwenSlug,
          name: Suite.MorwenName,
          card: { personalitySummary: Suite.PersonalityOnly },
        },
      );
      assert.equal(patchKnower.status, Suite.StatusCreated);
      assert.equal(patchKnower.body.scribeSubjectId, null);

      const patchSubjectCreate = await sendJson(
        server.baseUrl,
        Suite.MethodPost,
        `${Suite.PathCampaignsPrefix}${secondCampaignId}${Suite.SegmentCharacters}`,
        {
          slug: Suite.EvanderSlug,
          name: Suite.EvanderName,
          card: { personalitySummary: Suite.PersonalityOnly },
        },
      );
      assert.equal(patchSubjectCreate.status, Suite.StatusCreated);

      const patchSubjectUpdate = await sendJson(
        server.baseUrl,
        Suite.MethodPatch,
        `${Suite.PathCampaignsPrefix}${secondCampaignId}${Suite.SegmentCharacters}/${patchSubjectCreate.body.id}`,
        {
          card: {
            hiddenFeatures: Suite.HiddenFeatureEvander,
            hiddenFeaturesKnownBy: [patchKnower.body.id],
          },
        },
      );
      assert.equal(patchSubjectUpdate.status, Suite.StatusOk);
      const morwenAfterPatch = server.store.getCharacter(secondCampaignId, patchKnower.body.id);
      assert.notEqual(morwenAfterPatch.scribeSubjectId, null);
      const loadedAfterPatch = server.scribeService.loadState(secondCampaignId);
      const evanderHidden = loadedAfterPatch.state.facts.find(
        (fact) =>
          fact.subject === patchSubjectUpdate.body.scribeSubjectId &&
          fact.category === ScribeCategory.Names.Feature &&
          fact.hidden === true &&
          ScribeReplay.live(fact),
      );
      assert.notEqual(evanderHidden, undefined);
      assert.equal(ScribeKnowledge.knows(loadedAfterPatch.state, morwenAfterPatch.scribeSubjectId, evanderHidden), true);

      const postArchivedKnower = await sendJson(
        server.baseUrl,
        Suite.MethodPost,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentCharacters}`,
        {
          slug: Suite.MorwenSlug,
          name: Suite.MorwenName,
          archived: true,
          knownHiddenFeatureCharacterIds: [frost.id],
        },
      );
      assert.equal(postArchivedKnower.status, Suite.StatusCreated);
      assert.equal(postArchivedKnower.body.scribeSubjectId, null);
      assert.deepEqual(postArchivedKnower.body.knownHiddenFeatureCharacterIds, [frost.id]);

      const unarchiveKnower = await sendJson(
        server.baseUrl,
        Suite.MethodPatch,
        `${Suite.PathCampaignsPrefix}${campaignId}${Suite.SegmentCharacters}/${postArchivedKnower.body.id}`,
        { archived: false },
      );
      assert.equal(unarchiveKnower.status, Suite.StatusOk);
      assert.notEqual(unarchiveKnower.body.scribeSubjectId, null);

      const loadedAfterUnarchive = server.scribeService.loadState(campaignId);
      const frostHiddenAfterUnarchive = loadedAfterUnarchive.state.facts.find(
        (fact) =>
          fact.subject === frost.scribeSubjectId &&
          fact.category === ScribeCategory.Names.Feature &&
          fact.hidden === true &&
          ScribeReplay.live(fact),
      );
      assert.notEqual(frostHiddenAfterUnarchive, undefined);
      assert.equal(
        ScribeKnowledge.knows(loadedAfterUnarchive.state, unarchiveKnower.body.scribeSubjectId, frostHiddenAfterUnarchive),
        true,
      );
      assert.equal(
        ScribeKnowledge.knows(loadedAfterUnarchive.state, tralliskaAfterPost.scribeSubjectId, frostHiddenAfterUnarchive),
        true,
      );
    } finally {
      await server.close();
    }
  });

  it('supports EntryKind.Knowledge across rules, store, templates, BrainRound, StorySlice, structurer, and generator', async () => {
    assert.equal(EntryKind.label(EntryKind.Knowledge), Suite.KnowledgeLabel);
    assert.equal(
      EntryKind.AllValues.indexOf(EntryKind.Knowledge),
      EntryKind.AllValues.indexOf(EntryKind.Relationship) + Suite.One,
    );
    assert.equal(
      CardEntryRules.Settings.RoundKinds.indexOf(EntryKind.Knowledge),
      CardEntryRules.Settings.RoundKinds.indexOf(EntryKind.Status) + Suite.One,
    );
    assert.equal(CardEntryRules.Settings.SingleSlotKinds.includes(EntryKind.Knowledge), false);

    assert.equal(CardEntryRules.checkAbout(EntryKind.Knowledge, undefined), null);
    assert.equal(CardEntryRules.checkAbout(EntryKind.Knowledge, null), null);
    assert.equal(CardEntryRules.checkAbout(EntryKind.Knowledge, Suite.EmptyText), null);
    assert.equal(CardEntryRules.checkAbout(EntryKind.Knowledge, Suite.BlankSpaces), null);
    assert.equal(
      CardEntryRules.checkAbout(EntryKind.Knowledge, `${Suite.Space}${Suite.TopicVault}${Suite.Space}`),
      Suite.TopicVault,
    );
    assert.throws(() => CardEntryRules.checkAbout(EntryKind.Knowledge, Suite.InvalidAboutNumber), TypeError);
    assert.throws(
      () => CardEntryRules.checkAbout(EntryKind.Knowledge, Suite.FillerChar.repeat(Suite.OverlongAboutLength)),
      RangeError,
    );
    assert.throws(() => CardEntryRules.checkAbout(EntryKind.Knowledge, Suite.InvalidTagAbout), RangeError);

    assert.equal(
      CardEntryRules.requestLine({
        kind: EntryKind.Knowledge,
        aboutName: Suite.TopicVault,
        text: Suite.KnowledgeFactOne,
      }),
      Suite.ExpectedKnowledgeLineWithAbout,
    );
    assert.equal(
      CardEntryRules.requestLine({
        kind: EntryKind.Knowledge,
        aboutName: null,
        text: Suite.KnowledgeFactGeneral,
      }),
      Suite.ExpectedKnowledgeLineGeneral,
    );

    const requestPrompt = BrainRoundRequest.buildMessages({
      campaign: { premise: Suite.Premise, styleNotes: Suite.EmptyText },
      character: { name: Suite.MorwenName },
      card: CharacterCard.empty(),
      entries: [],
      draft: false,
      storyState: Suite.EmptyText,
      earlier: [],
      witnessed: Suite.TurnAssistantText,
    });
    assert.equal(requestPrompt.messages[Suite.Zero].content.includes(Suite.KnowledgePromptHint), true);

    const parsedAnswer = BrainRoundAnswer.read({
      text: Suite.BrainXmlKnowledgeMulti,
      aliases: new Map(),
      entries: [],
      draft: false,
      cast: [],
    });
    assert.equal(parsedAnswer.droppedTags, Suite.Two);
    assert.equal(parsedAnswer.proposals.length, Suite.Four);
    assert.equal(parsedAnswer.proposals[Suite.Zero].aboutName, Suite.TopicVault);
    assert.equal(parsedAnswer.proposals[Suite.One].aboutName, Suite.TopicTower);
    assert.equal(parsedAnswer.proposals[Suite.Two].aboutName, null);
    assert.equal(parsedAnswer.proposals[Suite.Three].aboutName, null);

    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const campaign = store.createCampaign({
        title: Suite.CampaignTitleA,
        premise: Suite.Premise,
        sceneState: {
          sceneNumber: Suite.One,
          day: Suite.One,
          timeLabel: Suite.TimeLabel,
          location: Suite.Location,
          sceneType: SceneType.Public,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
        },
      });
      const frost = store.createCharacter(campaign.id, {
        slug: Suite.FrostSlug,
        name: Suite.FrostName,
        isPlayer: true,
        avatarToken: AvatarToken.Slate,
      });
      const tralliska = store.createCharacter(campaign.id, {
        slug: Suite.TralliskaSlug,
        name: Suite.TralliskaName,
        avatarToken: AvatarToken.Sage,
      });
      const morwen = store.createCharacter(campaign.id, {
        slug: Suite.MorwenSlug,
        name: Suite.MorwenName,
        avatarToken: AvatarToken.Rose,
        card: {
          hiddenFeatures: Suite.HiddenFeatureMorwen,
          hiddenFeaturesKnownBy: [frost.id],
        },
      });
      store.updateCampaign(campaign.id, {
        playerCharacterId: frost.id,
        models: { brainRound: Suite.TestModel, scribe: Suite.TestModel },
        sceneState: { ...campaign.sceneState, presentIds: [frost.id, morwen.id] },
      });

      const linkedKnowledge = store.createCardEntry(campaign.id, morwen.id, {
        kind: EntryKind.Knowledge,
        about: Suite.TralliskaName,
        text: Suite.KnowledgeAboutTralliska,
      });
      assert.equal(linkedKnowledge.aboutCharacterId, tralliska.id);
      assert.equal(linkedKnowledge.aboutName, Suite.TralliskaName);

      const vaultFactOne = store.createCardEntry(campaign.id, morwen.id, {
        kind: EntryKind.Knowledge,
        about: Suite.TopicVault,
        text: Suite.KnowledgeFactOne,
      });
      const vaultFactTwo = store.createCardEntry(campaign.id, morwen.id, {
        kind: EntryKind.Knowledge,
        about: Suite.TopicVault,
        text: Suite.KnowledgeFactTwo,
      });
      const emptyAboutFact = store.createCardEntry(campaign.id, morwen.id, {
        kind: EntryKind.Knowledge,
        about: Suite.EmptyText,
        text: Suite.KnowledgeFactGeneral,
      });
      assert.equal(vaultFactOne.aboutCharacterId, null);
      assert.equal(vaultFactTwo.aboutName, Suite.TopicVault);
      assert.equal(emptyAboutFact.aboutName, null);

      const savedTemplate = store.saveCharacterTemplateFromCampaign(campaign.id, morwen.id, {
        label: Suite.TemplateLabel,
      });
      assert.deepEqual(savedTemplate.card.hiddenFeaturesKnownBy, []);
      assert.equal(
        savedTemplate.lorebookEntries.some(
          (entry) => entry.kind === EntryKind.Knowledge && entry.about === Suite.TopicVault,
        ),
        true,
      );
      assert.equal(
        savedTemplate.lorebookEntries.some(
          (entry) => entry.kind === EntryKind.Knowledge && entry.about === null,
        ),
        true,
      );

      const validatedTemplate = CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: Suite.TemplateLabel,
        name: Suite.MorwenName,
        card: { hiddenFeaturesKnownBy: [frost.id] },
        lorebookEntries: [
          { kind: EntryKind.Knowledge, about: Suite.TopicVault, text: Suite.KnowledgeFactOne },
          { kind: EntryKind.Knowledge, about: Suite.EmptyText, text: Suite.KnowledgeFactGeneral },
        ],
      });
      assert.deepEqual(validatedTemplate.card.hiddenFeaturesKnownBy, []);
      assert.equal(validatedTemplate.lorebookEntries[Suite.Zero].about, Suite.TopicVault);
      assert.equal(validatedTemplate.lorebookEntries[Suite.One].about, null);

      const scribeService = new ScribeService({ store });
      const bookLog = ScribeLogCore.create();
      let bookState = ScribeReplay.run(bookLog, []);
      const syncedTralliska = ScribeLogCore.syncCharacterSubject(bookLog, bookState, {
        subjectId: null,
        name: tralliska.name,
        aliases: tralliska.aliases,
        kind: ScribeCategory.SubjectKinds.Character,
        excludeSubjectIds: new Set(),
      });
      bookState = ScribeReplay.run(bookLog, []);
      const syncedMorwen = ScribeLogCore.syncCharacterSubject(bookLog, bookState, {
        subjectId: null,
        name: morwen.name,
        aliases: morwen.aliases,
        kind: ScribeCategory.SubjectKinds.Character,
        excludeSubjectIds: new Set([syncedTralliska.subjectId]),
      });
      bookState = ScribeReplay.run(bookLog, []);
      ScribeLogCore.rule(bookLog, bookState, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: syncedTralliska.subjectId,
        category: ScribeCategory.Names.Feature,
        target: null,
        text: Suite.TralliskaSecretBookText,
        hidden: false,
        cite: null,
        position: Suite.Zero,
      });
      store.updateCharacter(campaign.id, tralliska.id, { scribeSubjectId: syncedTralliska.subjectId });
      store.updateCharacter(campaign.id, morwen.id, { scribeSubjectId: syncedMorwen.subjectId });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(bookLog),
        lastTurnSeq: Suite.Zero,
        dirty: false,
      });

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.TurnUserText,
          witnessIds: [frost.id, morwen.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: Suite.TurnUserText,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.TurnAssistantText,
          witnessIds: [frost.id, morwen.id],
        },
        assistantBeats: [{
          speakerType: SpeakerType.Character,
          characterId: morwen.id,
          speakerName: morwen.name,
          text: Suite.TurnAssistantText,
        }],
        nextSceneState: { ...campaign.sceneState, presentIds: [frost.id, morwen.id] },
      });

      const capturedRequests = [];
      const brainService = new BrainRoundService({
        store,
        scribeService,
        client: {
          /**
           * @param {{messages: Array<{content: string}>}} request
           * @returns {Promise<{text: string, spendId: null, truncated: boolean}>}
           */
          async complete(request) {
            capturedRequests.push(request);
            return {
              text: `${Suite.KnowledgeProposalXml}\n${Suite.KnowledgeNewProposalXml}`,
              spendId: null,
              truncated: false,
            };
          },
        },
        modelCatalog: {
          /**
           * @returns {number}
           */
          contextLength() {
            return Suite.LargeContext;
          },
        },
        modelAvailability: {
          /**
           * @returns {null}
           */
          blockingMessage() {
            return null;
          },
        },
      });

      const roundOutcome = await brainService.run({
        campaignId: campaign.id,
        characterIds: [morwen.id],
      });
      assert.equal(roundOutcome.state, RoundState.Done);
      assert.equal(capturedRequests.length, Suite.One);
      assert.equal(
        capturedRequests[Suite.Zero].messages[Suite.One].content.includes(Suite.TralliskaSecretBookText),
        true,
      );

      const pendingProposals = store.listPendingBrainProposals(campaign.id).items;
      assert.equal(pendingProposals.length, Suite.One);
      assert.equal(pendingProposals[Suite.Zero].kind, EntryKind.Knowledge);
      assert.equal(pendingProposals[Suite.Zero].aboutName, Suite.TralliskaName);
      assert.equal(pendingProposals[Suite.Zero].text, Suite.KnowledgeNewFactText);

      const accepted = store.acceptBrainProposal(campaign.id, pendingProposals[Suite.Zero].id);
      assert.equal(accepted.entry.kind, EntryKind.Knowledge);
      assert.equal(accepted.entry.aboutName, Suite.TralliskaName);
      assert.equal(accepted.entry.aboutCharacterId, tralliska.id);
      assert.equal(accepted.entry.text, Suite.KnowledgeNewFactText);

      const generatorService = new CampaignGeneratorService({
        store,
        modelCatalog: {
          /**
           * @returns {number}
           */
          contextLength() {
            return Suite.LargeContext;
          },
        },
        client: {
          /**
           * @param {{messages: Array<{content: string}>}} request
           * @returns {Promise<{text: string, promptTokens: number, completionTokens: number, costUsd: number}>}
           */
          async complete(request) {
            assert.equal(request.messages[Suite.Zero].content.includes(EntryKind.Knowledge), true);
            return {
              text: Suite.GeneratorCharacterXml,
              promptTokens: Suite.PromptTokens,
              completionTokens: Suite.CompletionTokens,
              costUsd: Suite.CostUsd,
            };
          },
        },
      });
      const generatedChar = await generatorService.generateCharacter({
        scenario: { title: Suite.CampaignTitleA, premise: Suite.Premise },
        tier: CharacterTier.Main,
        modelOverride: Suite.TestModel,
      });
      assert.equal(generatedChar.lorebookEntries.length, Suite.Three);
      assert.equal(generatedChar.lorebookEntries[Suite.Zero].kind, EntryKind.Knowledge);
      assert.equal(generatedChar.lorebookEntries[Suite.Zero].about, Suite.TopicVault);
      assert.equal(generatedChar.lorebookEntries[Suite.One].about, null);
      assert.equal(generatedChar.lorebookEntries[Suite.Two].about, null);

      let structurerCallCount = Suite.Zero;
      const structured = await ZetaPlotStructurer.structure(
        {
          title: Suite.StructurerTitle,
          shortDescription: Suite.Premise,
          longDescription: Suite.EmptyText,
          deterministicPremise: Suite.Premise,
          notes: [],
          openingBeats: [],
          historyTurns: [],
          player: null,
          cast: [{ slug: Suite.TralliskaSlug, name: Suite.TralliskaName, description: Suite.Premise }],
        },
        {
          campaignType: CampaignType.Ensemble,
          allPresent: true,
          model: Suite.TestModel,
          replyReserve: Suite.DefaultReplyReserve,
          client: {
            /**
             * @returns {Promise<{text: string}>}
             */
            async complete() {
              structurerCallCount += Suite.One;
              return {
                text: structurerCallCount === Suite.One ? Suite.StructurerPlotXml : Suite.StructurerCharacterXml,
              };
            },
          },
        },
      );
      const structuredLorebook = structured.wizardPayload.cast[Suite.Zero].lorebookEntries;
      assert.equal(structuredLorebook.length, Suite.Three);
      assert.equal(structuredLorebook[Suite.Zero].kind, EntryKind.Knowledge);
      assert.equal(structuredLorebook[Suite.Zero].about, Suite.TopicVault);
      assert.equal(structuredLorebook[Suite.One].about, null);
      assert.equal(structuredLorebook[Suite.Two].about, null);
    } finally {
      store.close();
    }
  });

  it('imports finally-unsealed-expanded.json cleanly into temp SQLite with hidden feature gating, glossary domains, and cast knowledge entries', (testContext) => {
    const seedPath = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      Suite.ParentSegment,
      Suite.ParentSegment,
      Suite.SeedPlotsDir,
      Suite.SeedPlotFilename,
    );
    if (!fs.existsSync(seedPath)) {
      testContext.skip(Suite.MissingSeedPlotReason);
      return;
    }
    const seedPayload = JSON.parse(fs.readFileSync(seedPath, Suite.Utf8Encoding));
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
    const dbPath = path.join(tempDir, Suite.SeedImportDbName);
    let store = null;
    try {
      store = new SqliteStore(dbPath);
      const created = store.createCampaignFromWizard(seedPayload);
      const campaignId = created.campaign.id;
      assert.equal(created.characters.length, Suite.Fifteen);
      assert.equal(created.glossaryCount, Suite.Fifteen);

      const allGlossary = store.listAllGlossaryEntries(campaignId);
      assert.equal(allGlossary.length, Suite.Fifteen);

      const scribeService = new ScribeService({ store });
      const syncedCharacters = [];
      for (const character of created.characters) {
        const loaded = scribeService.loadState(campaignId);
        const excludeSubjectIds = new Set();
        for (const otherCharacter of scribeService.listAllCharacters(campaignId)) {
          if (otherCharacter.id !== character.id && otherCharacter.scribeSubjectId !== null) {
            excludeSubjectIds.add(otherCharacter.scribeSubjectId);
            excludeSubjectIds.add(ScribeKnowledge.survivor(loaded.state, otherCharacter.scribeSubjectId));
          }
        }
        const synced = ScribeLogCore.syncCharacterSubject(loaded.log, loaded.state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
          kind: ScribeCategory.SubjectKinds.Character,
          excludeSubjectIds,
        });
        if (synced.changed) {
          store.saveScribeBook(campaignId, {
            bookJson: JSON.stringify(loaded.log),
            lastTurnSeq: loaded.lastTurnSeq,
            dirty: loaded.dirty,
          });
        }
        const updatedCharacter = store.updateCharacter(campaignId, character.id, {
          scribeSubjectId: synced.subjectId,
        });
        syncedCharacters.push(updatedCharacter);
      }

      const filedCharacters = [];
      for (const character of syncedCharacters) {
        const filedCard = scribeService.fileCardAppearance({
          campaignId,
          subjectId: character.scribeSubjectId,
          before: CharacterCard.empty(),
          after: character.card,
        });
        filedCharacters.push(store.setCardFiledFactIds(campaignId, character.id, filedCard.filedFactIds));
      }

      const charactersBySlug = new Map(filedCharacters.map((member) => [member.slug, member]));
      const frost = charactersBySlug.get(Suite.FrostSlug);
      const tralliska = charactersBySlug.get(Suite.TralliskaSlug);
      const morwen = charactersBySlug.get(Suite.SeedMorwenSlug);
      const taryn = charactersBySlug.get(Suite.SeedTarynSlug);
      const lysandra = charactersBySlug.get(Suite.SeedLysandraSlug);
      const sylphira = charactersBySlug.get(Suite.SeedSylphiraSlug);
      const bastian = charactersBySlug.get(Suite.SeedBastianSlug);
      const astorion = charactersBySlug.get(Suite.SeedAstorionSlug);
      const evander = charactersBySlug.get(Suite.EvanderSlug);
      const clara = charactersBySlug.get(Suite.SeedClaraSlug);
      const edric = charactersBySlug.get(Suite.SeedEdricSlug);

      const loadedBook = scribeService.loadState(campaignId);
      const frostHiddenFact = loadedBook.state.facts.find(
        (fact) =>
          fact.subject === frost.scribeSubjectId &&
          fact.category === ScribeCategory.Names.Feature &&
          fact.hidden === true &&
          ScribeReplay.live(fact),
      );
      const tralliskaHiddenFact = loadedBook.state.facts.find(
        (fact) =>
          fact.subject === tralliska.scribeSubjectId &&
          fact.category === ScribeCategory.Names.Feature &&
          fact.hidden === true &&
          ScribeReplay.live(fact),
      );
      assert.notEqual(frostHiddenFact, undefined);
      assert.notEqual(tralliskaHiddenFact, undefined);

      assert.equal(ScribeKnowledge.knows(loadedBook.state, frost.scribeSubjectId, frostHiddenFact), true);
      assert.equal(ScribeKnowledge.knows(loadedBook.state, tralliska.scribeSubjectId, frostHiddenFact), true);
      assert.equal(ScribeKnowledge.knows(loadedBook.state, morwen.scribeSubjectId, frostHiddenFact), false);
      assert.equal(ScribeKnowledge.knows(loadedBook.state, taryn.scribeSubjectId, frostHiddenFact), false);
      assert.equal(ScribeKnowledge.knows(loadedBook.state, lysandra.scribeSubjectId, frostHiddenFact), false);
      assert.equal(ScribeKnowledge.knows(loadedBook.state, sylphira.scribeSubjectId, frostHiddenFact), false);

      assert.equal(ScribeKnowledge.knows(loadedBook.state, tralliska.scribeSubjectId, tralliskaHiddenFact), true);
      assert.equal(ScribeKnowledge.knows(loadedBook.state, frost.scribeSubjectId, tralliskaHiddenFact), true);
      assert.equal(ScribeKnowledge.knows(loadedBook.state, morwen.scribeSubjectId, tralliskaHiddenFact), false);

      const sliceBudget = RequestBudget.create({
        contextLength: null,
        replyReserve: Suite.DefaultReplyReserve,
        charsPerToken: Suite.Four,
      });
      const secretHoldersSubjectIds = [
        frost.scribeSubjectId,
        tralliska.scribeSubjectId,
        evander.scribeSubjectId,
        astorion.scribeSubjectId,
        bastian.scribeSubjectId,
      ];

      /**
       * @param {object} viewerMember
       * @returns {string}
       * @throws {TypeError | RangeError | Error}
       */
      const buildViewerSlice = (viewerMember) => {
        return StorySlice.build({
          state: loadedBook.state,
          viewer: {
            subjectId: viewerMember.scribeSubjectId,
            omniscient: false,
            characterId: viewerMember.id,
          },
          scene: null,
          presentSubjectIds: secretHoldersSubjectIds,
          remoteSubjectIds: [],
          namedText: Suite.EmptyText,
          playerName: frost.name,
          budget: sliceBudget,
          usedTokens: Suite.Zero,
          turnsById: new Map(),
        }).text;
      };

      const morwenSliceText = buildViewerSlice(morwen);
      for (const presentMember of [frost, tralliska, evander, astorion, bastian]) {
        assert.equal(morwenSliceText.includes(presentMember.name), true);
      }
      for (const forbiddenSecret of Suite.SeedForbiddenMorwenSecrets) {
        assert.equal(morwenSliceText.includes(forbiddenSecret), false);
      }

      const frostSliceText = buildViewerSlice(frost);
      assert.equal(frostSliceText.includes(Suite.SeedTralliskaHiddenSnippet), true);
      assert.equal(frostSliceText.includes(tralliska.card.hiddenFeatures), true);

      const tralliskaSliceText = buildViewerSlice(tralliska);
      assert.equal(tralliskaSliceText.includes(Suite.SeedFrostHiddenSnippet), true);
      assert.equal(tralliskaSliceText.includes(frost.card.hiddenFeatures), true);

      const magicEntry = allGlossary.find((entry) => entry.term === Suite.SeedMagicTerm);
      const cabalEntry = allGlossary.find((entry) => entry.term === Suite.GlossaryTermOne);
      assert.notEqual(magicEntry, undefined);
      assert.notEqual(cabalEntry, undefined);

      const glossaryBudget = RequestBudget.create({
        contextLength: null,
        replyReserve: Suite.DefaultReplyReserve,
        charsPerToken: Suite.Four,
      });

      /**
       * @param {object} member
       * @returns {string}
       * @throws {TypeError | RangeError}
       */
      const selectGlossaryText = (member) => {
        return GlossaryMatcher.selectForCharacter({
          entries: allGlossary,
          haystackText: Suite.SeedGlossaryHaystack,
          characterId: member.id,
          characterDomains: member.knowledgeDomains,
          budget: glossaryBudget,
          usedTokens: Suite.Zero,
        }).text;
      };

      const morwenGlossary = selectGlossaryText(morwen);
      const morwenMagicBlock = morwenGlossary
        .split(GlossaryMatcher.Settings.HeadingPrefix)
        .find((section) => section.includes(Suite.SeedMagicTerm));
      assert.notEqual(morwenMagicBlock, undefined);
      assert.equal(morwenMagicBlock.includes(GlossaryMatcher.Settings.DeepKnowledgePrefix), false);
      assert.equal(morwenMagicBlock.includes(magicEntry.deepNotes), false);
      assert.equal(morwenGlossary.includes(Suite.GlossaryTermOne), false);

      const tarynGlossary = selectGlossaryText(taryn);
      const tarynMagicBlock = tarynGlossary
        .split(GlossaryMatcher.Settings.HeadingPrefix)
        .find((section) => section.includes(Suite.SeedMagicTerm));
      assert.notEqual(tarynMagicBlock, undefined);
      assert.equal(tarynMagicBlock.includes(GlossaryMatcher.Settings.DeepKnowledgePrefix), true);
      assert.equal(tarynMagicBlock.includes(magicEntry.deepNotes), true);
      assert.equal(tarynGlossary.includes(Suite.GlossaryTermOne), true);
      assert.equal(
        tarynGlossary.includes(`${GlossaryMatcher.Settings.DeepKnowledgePrefix}${cabalEntry.deepNotes}`),
        true,
      );

      for (const cabalKnower of [bastian, astorion, evander]) {
        const knowerGlossary = selectGlossaryText(cabalKnower);
        assert.equal(knowerGlossary.includes(Suite.GlossaryTermOne), true);
        assert.equal(
          knowerGlossary.includes(`${GlossaryMatcher.Settings.DeepKnowledgePrefix}${cabalEntry.deepNotes}`),
          true,
        );
      }

      const bookRow = store.getScribeBook(campaignId);
      assert.notEqual(bookRow, null);
      assert.equal(store.listCardEntries(campaignId, frost.id).items.length, Suite.Zero);
      const expectedKnowledgeCounts = [
        { character: astorion, count: Suite.Two },
        { character: evander, count: Suite.Two },
        { character: bastian, count: Suite.Two },
        { character: tralliska, count: Suite.Two },
        { character: clara, count: Suite.One },
        { character: edric, count: Suite.One },
      ];
      for (const { character: intelHolder, count: expectedCount } of expectedKnowledgeCounts) {
        const knowledgeEntries = store
          .listCardEntries(campaignId, intelHolder.id)
          .items.filter((entry) => entry.kind === EntryKind.Knowledge);
        assert.equal(knowledgeEntries.length, expectedCount);
        for (const knowledgeEntry of knowledgeEntries) {
          const formatted = CardEntryRules.requestLine(knowledgeEntry);
          assert.equal(formatted.startsWith(CardEntryRules.Settings.KnowledgePrefix), true);
          assert.equal(
            formatted,
            `${CardEntryRules.Settings.KnowledgePrefix}${knowledgeEntry.aboutName}${CardEntryRules.Settings.LineSeparator}${knowledgeEntry.text}`,
          );
          assert.equal(bookRow.bookJson.includes(knowledgeEntry.text), false);
        }
      }
    } finally {
      if (store !== null) {
        store.close();
      }
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
