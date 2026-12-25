import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { CampaignHookRoster } from '../src/engine/CampaignHookRoster.mjs';
import { GlossaryMatcher } from '../src/engine/GlossaryMatcher.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { HookStatus } from '../src/store/enums/HookStatus.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';

const tempDirs = [];

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-stage5-core-',
  UpgradeDbName: 'v9-upgrade.sqlite',
  ExpectedLatestVersion: 27,
  SetVersionNineSql: 'PRAGMA user_version = 9',
  ReadUserVersionSql: 'PRAGMA user_version',
  TableInfoHooksSql: 'PRAGMA table_info(campaign_hooks)',
  TableInfoTurnsSql: 'PRAGMA table_info(turns)',
  DropV10ColumnsSql: `
    CREATE TABLE glossary_entries_v9 (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      term TEXT NOT NULL CHECK (length(trim(term)) > 0),
      aliases_json TEXT NOT NULL DEFAULT '[]',
      definition TEXT NOT NULL CHECK (length(trim(definition)) > 0),
      always_active INTEGER NOT NULL DEFAULT 0 CHECK (always_active IN (0, 1)),
      position INTEGER NOT NULL CHECK (position >= 1),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    INSERT INTO glossary_entries_v9 (
      id, campaign_id, term, aliases_json, definition, always_active, position, created_at, updated_at
    )
    SELECT id, campaign_id, term, aliases_json, definition, always_active, position, created_at, updated_at
    FROM glossary_entries;
    DROP TABLE glossary_entries;
    ALTER TABLE glossary_entries_v9 RENAME TO glossary_entries;
    CREATE INDEX idx_glossary_campaign_pos
      ON glossary_entries (campaign_id, always_active DESC, position ASC, id ASC);
    ALTER TABLE turns DROP COLUMN hooks_before_json;
    DROP TABLE campaign_hooks;
  `,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Six: 6,
  Twenty: 20,
  Fifty: 50,
  FiftyOne: 51,
  MaxDefLen: 4000,
  OverDefLen: 4001,
  MaxSecretLen: 2000,
  OverSecretLen: 2001,
  MaxHookLen: 600,
  OverHookLen: 601,
  BudgetReserve: 100,
  BudgetTightHooksLimit: 240,
  BudgetTightLoreLimit: 600,
  UsedTokensZero: 0,
  UsedTokensHundred: 100,
  CharWidthOne: 1,
  EmptyText: '',
  BlankSpaces: '   \n  ',
  CharA: 'a',
  AstralChar: '\u{1D49C}',
  CampaignTitle: 'Echoes of Eldoria',
  WizardTitle: 'Eldoria Wizard',
  WizardOpenTitle: 'Eldoria Opening',
  PlayerSlug: 'kael',
  PlayerName: 'Kael',
  NarratorName: 'Narrator',
  TimestampOne: '2026-12-10T10:00:00.000Z',
  TimestampTwo: '2026-12-10T10:05:00.000Z',
  TimestampThree: '2026-12-10T10:10:00.000Z',
  LegacyTerm: 'Kingdom of Frosthold',
  LegacyDef: 'Northern realm forged around frozen aqueducts.',
  TurnRawUser: 'We inspect the rift gate.',
  TurnRawAssistant: 'Blue frost crackles along the brass arches.',
  OpeningPrompt: 'Lanterns sway over the Obsidian Keep.',
  OpeningReply: 'A courier approaches with a sealed dispatch.',
  StandaloneProse: 'An Ironledger envoy steps from the fog.',
  StandaloneReplacement: 'Two Ironledger scouts block the bridge.',
  MultilineRaw: 'Paragraph one.\r\n\r\nParagraph two.\rLine three.',
  MultilineNormalized: 'Paragraph one.\n\nParagraph two.\nLine three.',
  BadInputsNonString: Object.freeze([null, 42, true, Object.freeze({}), Object.freeze([])]),
  InvalidEnumValues: Object.freeze(['invalid', 'toString', '__proto__', null, 42, '']),
  ForbiddenMultilineInputs: Object.freeze([
    'Bad <tag> text',
    'Bad > arrow',
    'Bell \u0007 char',
    'Nul \u0000 char',
    'Esc \u001b char',
    'Del \u007f char',
    'LineSep \u2028 char',
    'ParaSep \u2029 char',
    'Lone surrogate \ud800 end',
  ]),
  SingleLineNewlineTerm: 'Line\nBreak',
  SingleLineNewlineAlias: 'Alias\nBreak',
  SingleLineNewlineDay: 'Mon\nday',
  SingleLineNewlineFact: 'Fact\ntext',
  FactKeyWeather: 'weather',
  CategoryBadgeFaction: '[Faction] ',
  CategoryBadgeLocation: '[Location] ',
  HeadingPrefix: '### ',
  AliasesPrefix: ' (also: ',
  AliasesSuffix: ')',
  CommaSeparator: ', ',
  SecretPrefix: 'Secret: ',
  LoreEntries: Object.freeze({
    Regency: Object.freeze({
      id: 'lore-1',
      term: 'The Calderon Regency',
      aliases: Object.freeze(['The Regency']),
      category: LoreCategory.Faction,
      definition: 'Expansionist military council.\n\nMaintains border patrols.',
      secretNotes: 'Secretly cracking Covenant Seals.',
      alwaysActive: false,
      position: 1,
    }),
    Kethari: Object.freeze({
      id: 'lore-2',
      term: 'The Kethari',
      aliases: Object.freeze([]),
      category: LoreCategory.Faction,
      definition: 'Nomadic desert mystics.',
      secretNotes: 'Guarding the buried observatory.',
      alwaysActive: false,
      position: 2,
    }),
    Frosthold: Object.freeze({
      id: 'lore-3',
      term: 'Kingdom of Frosthold',
      aliases: Object.freeze(['Frosthold']),
      category: LoreCategory.Location,
      definition: 'Citadel carved into glacial cliffs.',
      secretNotes: '',
      alwaysActive: false,
      position: 3,
    }),
    CovenantRule: Object.freeze({
      id: 'lore-4',
      term: 'Covenant Law',
      aliases: Object.freeze([]),
      category: LoreCategory.Rule,
      definition: 'Arcane duels inside the keep are punishable by exile.',
      secretNotes: 'High Magistrates ignore the law for Regency agents.',
      alwaysActive: true,
      position: 4,
    }),
  }),
  SearchSecretQuery: 'OBSERVATORY',
  SearchWildcardSecret: '50% rift_seal\\alpha',
  SearchWildcardTerm: 'Wildcard Vault',
  SearchWildcardDef: 'Vault beneath the keep.',
  HaystackRegency: 'Word reached us about The Regency along the wall.',
  HookTexts: Object.freeze([
    'Rift tremor shakes the Obsidian Keep.\r\nGuards brace at the gate.',
    'Ironledger envoy demands customs tribute.',
    'Courier carries a stolen Covenant sigil.',
    'Frosthold watchtower misses its beacon.',
  ]),
  HookOneNormalizedText: 'Rift tremor shakes the Obsidian Keep.\nGuards brace at the gate.',
  HookEditedText: 'Updated hook text\nwith two lines.',
  HookConsequence: 'Ironledger seized the northern tollhouse.',
  HookRetainedConsequence: 'Kept manually on reset.',
  HookDirtyConsequence: '  Ironledger <script>seized</script>\r\n\u0007the rift.\ud800  ',
  HookCleanConsequence: 'Ironledger scriptseized/script\nthe rift.\ufffd',
  HookCodeOne: 'H1',
  HookCodeTwo: 'H2',
  HookCodeThree: 'H3',
  HookCodeFour: 'H4',
  HookCodeLowerOne: 'h1',
  HookCodeUnknown: 'H99',
  WizardHooksInput: Object.freeze([
    '  Rift tremor shakes the Obsidian Keep.  ',
    { text: 'rift tremor shakes the obsidian keep.' },
    '   ',
    { text: '  Ironledger envoy demands customs tribute.  ' },
    { text: 'Line 1\r\nLine 2' },
  ]),
  WizardHooksExpected: Object.freeze([
    'Rift tremor shakes the Obsidian Keep.',
    'Ironledger envoy demands customs tribute.',
    'Line 1\nLine 2',
  ]),
  BadHookObjectKey: Object.freeze({ text: 'Valid', extra: 'nope' }),
  BadHookType: 123,
  UnsupportedField: 'unsupportedKey',
  HookNumberPrefix: 'Hook number ',
  LoreNumberPrefix: 'Lore entry ',
  HookBulletOne: '- [H1] ',
  LoreCategoryLabels: Object.freeze({
    [LoreCategory.Faction]: 'Faction',
    [LoreCategory.Location]: 'Location',
    [LoreCategory.Lore]: 'Lore',
    [LoreCategory.Rule]: 'Rule',
    [LoreCategory.Item]: 'Item',
    [LoreCategory.Other]: 'Other',
  }),
  HookStatusLabels: Object.freeze({
    [HookStatus.Unused]: 'Unused',
    [HookStatus.Active]: 'Active',
    [HookStatus.Resolved]: 'Resolved',
  }),
});

after(() => {
  for (const dirPath of tempDirs) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
});

/**
 * @param {number | null} limitTokens
 * @returns {Readonly<{limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}>}
 * @throws {TypeError | RangeError}
 */
function createBudget(limitTokens) {
  return RequestBudget.create({
    contextLength: limitTokens === null ? null : limitTokens + Fixture.BudgetReserve,
    replyReserve: Fixture.BudgetReserve,
    charsPerToken: Fixture.CharWidthOne,
  });
}

/**
 * @param {string} dbPath
 * @returns {number}
 */
function readUserVersion(dbPath) {
  const db = new DatabaseSync(dbPath);
  try {
    return Number(db.prepare(Fixture.ReadUserVersionSql).get().user_version);
  } finally {
    db.close();
  }
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} rawText
 * @param {string} replyText
 * @param {Array<object> | null} hooksBefore
 * @param {Array<object> | null} nextHooks
 * @returns {{userTurn: object, assistantTurn: object}}
 * @throws {Error}
 */
function commitSamplePair(store, campaignId, rawText, replyText, hooksBefore, nextHooks) {
  const campaign = store.getCampaign(campaignId);
  return store.commitTurnPair({
    campaignId,
    userTurn: {
      mode: TurnMode.Normal,
      rawText,
      sceneNumber: campaign.sceneState.sceneNumber,
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      speakerName: Fixture.PlayerName,
      text: rawText,
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: replyText,
      sceneNumber: campaign.sceneState.sceneNumber,
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Narrator,
        speakerName: Fixture.NarratorName,
        text: replyText,
      },
    ],
    nextSceneState: campaign.sceneState,
    hooksBefore,
    nextHooks,
  });
}

describe('Stage 5 Enums (LoreCategory & HookStatus)', () => {
  it('freezes LoreCategory and HookStatus with exact labels, fromName, and RangeError/TypeError guards', () => {
    const specs = [
      {
        enumObj: LoreCategory,
        labels: Fixture.LoreCategoryLabels,
        defaultValue: LoreCategory.Lore,
      },
      {
        enumObj: HookStatus,
        labels: Fixture.HookStatusLabels,
        defaultValue: null,
      },
    ];

    for (const spec of specs) {
      assert.equal(Object.isFrozen(spec.enumObj), true);
      assert.equal(Object.isFrozen(spec.enumObj.AllValues), true);
      assert.deepEqual(spec.enumObj.AllValues, Object.keys(spec.labels));
      if (spec.defaultValue !== null) {
        assert.equal(spec.enumObj.Default, spec.defaultValue);
      }
      for (const value of spec.enumObj.AllValues) {
        const expectedLabel = spec.labels[value];
        assert.equal(spec.enumObj.label(value), expectedLabel);
        assert.equal(spec.enumObj.fromName(`  ${expectedLabel.toLowerCase()}  `), value);
        assert.equal(spec.enumObj.fromName(expectedLabel.toUpperCase()), value);
      }
      assert.equal(spec.enumObj.fromName('nonexistent'), null);
      assert.throws(() => spec.enumObj.fromName(null), TypeError);
      for (const badValue of Fixture.InvalidEnumValues) {
        assert.throws(() => spec.enumObj.label(badValue), RangeError);
      }
    }
  });
});

describe('Schema v9 -> v10 migration', () => {
  it('upgrades v9 database to v10 preserving existing lorebook entries, adding turns.hooks_before_json and campaign_hooks without bumping changeSeq', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Fixture.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, Fixture.UpgradeDbName);

    const seedStore = new SqliteStore(dbPath);
    let campaignId;
    let legacyEntryId;
    let seqBefore;
    try {
      const campaign = seedStore.createCampaign({
        title: Fixture.CampaignTitle,
        campaignType: CampaignType.Solo,
      });
      campaignId = campaign.id;
      const entry = seedStore.createGlossaryEntry(campaignId, {
        term: Fixture.LegacyTerm,
        definition: Fixture.LegacyDef,
      });
      legacyEntryId = entry.id;
      commitSamplePair(seedStore, campaignId, Fixture.TurnRawUser, Fixture.TurnRawAssistant, null, null);
      seqBefore = seedStore.getLocalChangeSeq();
    } finally {
      seedStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(Fixture.DropV10ColumnsSql);
      rawDb.exec(Fixture.SetVersionNineSql);
    } finally {
      rawDb.close();
    }

    const upgradedStore = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), Fixture.ExpectedLatestVersion);
      assert.equal(SchemaUpgrades.Latest, Fixture.ExpectedLatestVersion);
      assert.equal(upgradedStore.getLocalChangeSeq(), seqBefore);

      const preserved = upgradedStore.getGlossaryEntry(campaignId, legacyEntryId);
      assert.equal(preserved.term, Fixture.LegacyTerm);
      assert.equal(preserved.definition, Fixture.LegacyDef);
      assert.equal(preserved.category, LoreCategory.Default);
      assert.equal(preserved.secretNotes, Fixture.EmptyText);

      const turns = upgradedStore.listTurns(campaignId).items;
      assert.equal(turns.length, Fixture.Two);
      assert.equal(turns[Fixture.Zero].hooksBefore, null);
      assert.equal(turns[Fixture.One].hooksBefore, null);

      const hook = upgradedStore.createCampaignHook(campaignId, {
        text: Fixture.HookTexts[Fixture.Zero],
      });
      assert.equal(hook.code, Fixture.HookCodeOne);
      assert.equal(hook.status, HookStatus.Unused);
    } finally {
      upgradedStore.close();
    }

    const verifyDb = new DatabaseSync(dbPath);
    try {
      const hookColumns = verifyDb.prepare(Fixture.TableInfoHooksSql).all().map((column) => column.name);
      assert.equal(hookColumns.includes('consequence'), true);
      const turnColumns = verifyDb.prepare(Fixture.TableInfoTurnsSql).all().map((column) => column.name);
      assert.equal(turnColumns.includes('hooks_before_json'), true);
    } finally {
      verifyDb.close();
    }
  });
});

describe('Multiline validation & World Lorebook CRUD/Search', () => {
  it('validates multiline paragraph fields up to exact codepoint bounds and keeps single-line checks strict', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: Fixture.CampaignTitle });
      const exactDef = Fixture.AstralChar.repeat(Fixture.MaxDefLen);
      const overDef = Fixture.AstralChar.repeat(Fixture.OverDefLen);
      const exactSecret = Fixture.CharA.repeat(Fixture.MaxSecretLen);
      const overSecret = Fixture.CharA.repeat(Fixture.OverSecretLen);
      const exactHook = Fixture.AstralChar.repeat(Fixture.MaxHookLen);
      const overHook = Fixture.AstralChar.repeat(Fixture.OverHookLen);

      const created = store.createGlossaryEntry(campaign.id, {
        term: Fixture.LoreEntries.Regency.term,
        aliases: [...Fixture.LoreEntries.Regency.aliases],
        definition: Fixture.MultilineRaw,
        category: LoreCategory.Faction,
        secretNotes: `  ${Fixture.MultilineRaw}  `,
      });
      assert.equal(created.definition, Fixture.MultilineNormalized);
      assert.equal(created.secretNotes, Fixture.MultilineNormalized);
      assert.equal(created.category, LoreCategory.Faction);

      const boundaryEntry = store.createGlossaryEntry(campaign.id, {
        term: Fixture.LoreEntries.Kethari.term,
        definition: exactDef,
        secretNotes: exactSecret,
      });
      assert.equal(Array.from(boundaryEntry.definition).length, Fixture.MaxDefLen);
      assert.equal(Array.from(boundaryEntry.secretNotes).length, Fixture.MaxSecretLen);
      assert.equal(boundaryEntry.category, LoreCategory.Default);

      const blankSecretEntry = store.updateGlossaryEntry(campaign.id, boundaryEntry.id, {
        secretNotes: Fixture.BlankSpaces,
      });
      assert.equal(blankSecretEntry.secretNotes, Fixture.EmptyText);

      assert.throws(
        () => store.createGlossaryEntry(campaign.id, { term: Fixture.LegacyTerm, definition: overDef }),
        RangeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: Fixture.LegacyTerm,
          definition: Fixture.LegacyDef,
          secretNotes: overSecret,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: Fixture.LegacyTerm,
          definition: Fixture.BlankSpaces,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: Fixture.LegacyTerm,
          definition: Fixture.LegacyDef,
          category: Fixture.UnsupportedField,
        }),
        RangeError,
      );

      for (const badInput of Fixture.ForbiddenMultilineInputs) {
        assert.throws(
          () => store.createGlossaryEntry(campaign.id, { term: Fixture.LegacyTerm, definition: badInput }),
          RangeError,
        );
        assert.throws(
          () => store.createGlossaryEntry(campaign.id, {
            term: Fixture.LegacyTerm,
            definition: Fixture.LegacyDef,
            secretNotes: badInput,
          }),
          RangeError,
        );
        assert.throws(
          () => store.createCampaignHook(campaign.id, { text: badInput }),
          RangeError,
        );
      }

      for (const badType of Fixture.BadInputsNonString) {
        assert.throws(
          () => store.createGlossaryEntry(campaign.id, { term: Fixture.LegacyTerm, definition: badType }),
          TypeError,
        );
        assert.throws(
          () => store.createGlossaryEntry(campaign.id, {
            term: Fixture.LegacyTerm,
            definition: Fixture.LegacyDef,
            secretNotes: badType,
          }),
          TypeError,
        );
      }

      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: Fixture.SingleLineNewlineTerm,
          definition: Fixture.LegacyDef,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: Fixture.LegacyTerm,
          aliases: [Fixture.SingleLineNewlineAlias],
          definition: Fixture.LegacyDef,
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaign.id, {
          sceneState: { ...campaign.sceneState, dayOfWeek: Fixture.SingleLineNewlineDay },
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaign.id, {
          sceneState: {
            ...campaign.sceneState,
            facts: [{ key: Fixture.FactKeyWeather, text: Fixture.SingleLineNewlineFact }],
          },
        }),
        RangeError,
      );

      const boundaryHook = store.createCampaignHook(campaign.id, {
        text: exactHook,
        status: HookStatus.Resolved,
        consequence: exactHook,
      });
      assert.equal(Array.from(boundaryHook.text).length, Fixture.MaxHookLen);
      assert.equal(Array.from(boundaryHook.consequence).length, Fixture.MaxHookLen);
      assert.throws(() => store.createCampaignHook(campaign.id, { text: overHook }), RangeError);
      assert.throws(
        () => store.createCampaignHook(campaign.id, {
          text: Fixture.HookTexts[Fixture.Zero],
          consequence: overHook,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createCampaignHook(campaign.id, { text: Fixture.BlankSpaces }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it('filters listGlossaryEntries by category with keyset pagination intact and searches secret_notes safely', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: Fixture.CampaignTitle });
      const regency = store.createGlossaryEntry(campaign.id, {
        term: Fixture.LoreEntries.Regency.term,
        aliases: [...Fixture.LoreEntries.Regency.aliases],
        definition: Fixture.LoreEntries.Regency.definition,
        category: LoreCategory.Faction,
        secretNotes: Fixture.LoreEntries.Regency.secretNotes,
        alwaysActive: false,
      });
      const kethari = store.createGlossaryEntry(campaign.id, {
        term: Fixture.LoreEntries.Kethari.term,
        definition: Fixture.LoreEntries.Kethari.definition,
        category: LoreCategory.Faction,
        secretNotes: Fixture.LoreEntries.Kethari.secretNotes,
        alwaysActive: true,
      });
      const vault = store.createGlossaryEntry(campaign.id, {
        term: Fixture.SearchWildcardTerm,
        definition: Fixture.SearchWildcardDef,
        category: LoreCategory.Faction,
        secretNotes: Fixture.SearchWildcardSecret,
        alwaysActive: false,
      });
      store.createGlossaryEntry(campaign.id, {
        term: Fixture.LoreEntries.Frosthold.term,
        definition: Fixture.LoreEntries.Frosthold.definition,
        category: LoreCategory.Location,
      });

      const pageOne = store.listGlossaryEntries(campaign.id, {
        category: LoreCategory.Faction,
        limit: Fixture.Two,
      });
      assert.equal(pageOne.total, Fixture.Three);
      assert.deepEqual(
        pageOne.items.map((item) => item.id),
        [kethari.id, regency.id],
      );
      assert.notEqual(pageOne.nextCursor, null);

      const pageTwo = store.listGlossaryEntries(campaign.id, {
        category: LoreCategory.Faction,
        limit: Fixture.Two,
        after: pageOne.nextCursor,
      });
      assert.equal(pageTwo.total, Fixture.Three);
      assert.deepEqual(
        pageTwo.items.map((item) => item.id),
        [vault.id],
      );
      assert.equal(pageTwo.nextCursor, null);

      const secretMatch = store.listGlossaryEntries(campaign.id, { query: Fixture.SearchSecretQuery });
      assert.equal(secretMatch.total, Fixture.One);
      assert.equal(secretMatch.items[Fixture.Zero].id, kethari.id);

      const wildcardMatch = store.listGlossaryEntries(campaign.id, { query: Fixture.SearchWildcardSecret });
      assert.equal(wildcardMatch.total, Fixture.One);
      assert.equal(wildcardMatch.items[Fixture.Zero].id, vault.id);

      assert.throws(
        () => store.listGlossaryEntries(campaign.id, { category: Fixture.UnsupportedField }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });
});

describe('Campaign Hooks CRUD, Rollback & Wizard Persistence', () => {
  it('allocates monotonic H<N> codes, enforces 50-hook cap, and resets seqs & consequence cleanly', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: Fixture.CampaignTitle });
      const seqBefore = store.getLocalChangeSeq();

      const hookOne = store.createCampaignHook(campaign.id, { text: Fixture.HookTexts[Fixture.Zero] });
      const hookTwo = store.createCampaignHook(campaign.id, { text: Fixture.HookTexts[Fixture.One] });
      assert.equal(hookOne.code, Fixture.HookCodeOne);
      assert.equal(hookOne.text, Fixture.HookOneNormalizedText);
      assert.equal(hookOne.status, HookStatus.Unused);
      assert.equal(hookOne.startedTurnSeq, null);
      assert.equal(hookOne.resolvedTurnSeq, null);
      assert.equal(hookTwo.code, Fixture.HookCodeTwo);
      assert.equal(store.getLocalChangeSeq(), seqBefore + Fixture.Two);

      assert.equal(store.deleteCampaignHook(campaign.id, hookOne.id), true);
      assert.equal(store.deleteCampaignHook(campaign.id, hookOne.id), false);

      const hookThree = store.createCampaignHook(campaign.id, { text: Fixture.HookTexts[Fixture.Two] });
      assert.equal(hookThree.code, Fixture.HookCodeThree);

      commitSamplePair(store, campaign.id, Fixture.TurnRawUser, Fixture.TurnRawAssistant, null, null);

      const activeOnCreate = store.createCampaignHook(campaign.id, {
        text: Fixture.HookTexts[Fixture.Three],
        status: HookStatus.Active,
      });
      assert.equal(activeOnCreate.code, Fixture.HookCodeFour);
      assert.equal(activeOnCreate.startedTurnSeq, Fixture.Two);
      assert.equal(activeOnCreate.resolvedTurnSeq, null);

      const resolvedHook = store.updateCampaignHook(campaign.id, activeOnCreate.id, {
        text: Fixture.HookEditedText,
        status: HookStatus.Resolved,
        consequence: Fixture.HookConsequence,
      });
      assert.equal(resolvedHook.text, Fixture.HookEditedText);
      assert.equal(resolvedHook.status, HookStatus.Resolved);
      assert.equal(resolvedHook.startedTurnSeq, Fixture.Two);
      assert.equal(resolvedHook.resolvedTurnSeq, Fixture.Two);
      assert.equal(resolvedHook.consequence, Fixture.HookConsequence);

      const reopened = store.updateCampaignHook(campaign.id, activeOnCreate.id, {
        status: HookStatus.Active,
      });
      assert.equal(reopened.status, HookStatus.Active);
      assert.equal(reopened.startedTurnSeq, Fixture.Two);
      assert.equal(reopened.resolvedTurnSeq, null);
      assert.equal(reopened.consequence, Fixture.HookConsequence);

      const resetDefault = store.updateCampaignHook(campaign.id, activeOnCreate.id, {
        status: HookStatus.Unused,
      });
      assert.equal(resetDefault.status, HookStatus.Unused);
      assert.equal(resetDefault.startedTurnSeq, null);
      assert.equal(resetDefault.resolvedTurnSeq, null);
      assert.equal(resetDefault.consequence, Fixture.EmptyText);

      const resolvedAgain = store.updateCampaignHook(campaign.id, activeOnCreate.id, {
        status: HookStatus.Resolved,
        consequence: Fixture.HookConsequence,
      });
      assert.equal(resolvedAgain.startedTurnSeq, null);
      assert.equal(resolvedAgain.resolvedTurnSeq, Fixture.Two);

      const resetWithExplicitConsequence = store.updateCampaignHook(campaign.id, activeOnCreate.id, {
        status: HookStatus.Unused,
        consequence: Fixture.HookRetainedConsequence,
      });
      assert.equal(resetWithExplicitConsequence.startedTurnSeq, null);
      assert.equal(resetWithExplicitConsequence.resolvedTurnSeq, null);
      assert.equal(resetWithExplicitConsequence.consequence, Fixture.HookRetainedConsequence);

      assert.throws(
        () => store.createCampaignHook(campaign.id, {
          text: Fixture.HookEditedText,
          [Fixture.UnsupportedField]: Fixture.EmptyText,
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaignHook(campaign.id, activeOnCreate.id, {
          [Fixture.UnsupportedField]: Fixture.EmptyText,
        }),
        RangeError,
      );
      assert.equal(
        store.updateCampaignHook(campaign.id, hookOne.id, { text: Fixture.HookEditedText }),
        null,
      );

      const existingCount = store.listCampaignHooks(campaign.id).length;
      for (let index = existingCount + Fixture.One; index <= Fixture.Fifty; index += Fixture.One) {
        store.createCampaignHook(campaign.id, { text: `${Fixture.HookNumberPrefix}${index}` });
      }
      assert.equal(store.listCampaignHooks(campaign.id).length, Fixture.Fifty);
      assert.throws(
        () => store.createCampaignHook(campaign.id, { text: `${Fixture.HookNumberPrefix}${Fixture.FiftyOne}` }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it('persists hooksBefore snapshots across all turn commit paths and restores them atomically on delete/regenerate', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const campaign = store.createCampaign({
        title: Fixture.CampaignTitle,
        campaignType: CampaignType.Solo,
      });
      const initialHook = store.createCampaignHook(campaign.id, { text: Fixture.HookTexts[Fixture.Zero] });
      const secondHook = store.createCampaignHook(campaign.id, { text: Fixture.HookTexts[Fixture.One] });

      const preHooks = store.listCampaignHooks(campaign.id);
      const firstApply = CampaignHookRoster.applyPlan({
        preHooks,
        plan: { hookStarts: [Fixture.HookCodeOne] },
        turnSeq: Fixture.Two,
        nowIso: Fixture.TimestampOne,
      });

      const pair = commitSamplePair(
        store,
        campaign.id,
        Fixture.TurnRawUser,
        Fixture.TurnRawAssistant,
        preHooks,
        firstApply.nextHooks,
      );
      assert.equal(pair.userTurn.hooksBefore.length, Fixture.Two);
      assert.equal(pair.userTurn.hooksBefore[Fixture.Zero].status, HookStatus.Unused);
      assert.equal(pair.assistantTurn.hooksBefore, null);
      assert.equal(store.getCampaignHook(campaign.id, initialHook.id).status, HookStatus.Active);

      const deletedPair = store.deleteLastTurnPair(campaign.id);
      assert.equal(deletedPair.restoredHooks.length, Fixture.Two);
      assert.equal(deletedPair.restoredHooks[Fixture.Zero].status, HookStatus.Unused);
      assert.equal(store.getCampaignHook(campaign.id, initialHook.id).status, HookStatus.Unused);

      const legacyPair = commitSamplePair(
        store,
        campaign.id,
        Fixture.TurnRawUser,
        Fixture.TurnRawAssistant,
        null,
        null,
      );
      assert.equal(legacyPair.userTurn.hooksBefore, null);

      const deletedLegacyAssistant = store.deleteLastAssistantTurn(campaign.id);
      assert.equal(deletedLegacyAssistant.restoredHooks, null);
      assert.equal(store.getCampaignHook(campaign.id, initialHook.id).status, HookStatus.Unused);

      const regenHooks = store.listCampaignHooks(campaign.id);
      const regenApply = CampaignHookRoster.applyPlan({
        preHooks: regenHooks,
        plan: { hookStarts: [Fixture.HookCodeTwo] },
        turnSeq: Fixture.Two,
        nowIso: Fixture.TimestampTwo,
      });
      const regeneratedAssistant = store.commitAssistantTurn({
        campaignId: campaign.id,
        userTurnId: legacyPair.userTurn.id,
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Fixture.OpeningReply,
          sceneNumber: Fixture.One,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Fixture.NarratorName,
            text: Fixture.OpeningReply,
          },
        ],
        nextSceneState: store.getCampaign(campaign.id).sceneState,
        spendIds: [],
        hooksBefore: regenHooks,
        nextHooks: regenApply.nextHooks,
      });
      assert.equal(regeneratedAssistant.hooksBefore.length, Fixture.Two);
      assert.equal(regeneratedAssistant.hooksBefore[Fixture.One].status, HookStatus.Unused);
      assert.equal(store.getCampaignHook(campaign.id, secondHook.id).status, HookStatus.Active);

      const deletedAfterRegen = store.deleteLastAssistantTurn(campaign.id);
      assert.equal(deletedAfterRegen.restoredHooks.length, Fixture.Two);
      assert.equal(store.getCampaignHook(campaign.id, secondHook.id).status, HookStatus.Unused);

      const standaloneCampaign = store.createCampaign({
        title: Fixture.WizardOpenTitle,
        campaignType: CampaignType.Solo,
      });
      const standaloneHookOne = store.createCampaignHook(standaloneCampaign.id, { text: Fixture.HookTexts[Fixture.Zero] });
      const standaloneHookTwo = store.createCampaignHook(standaloneCampaign.id, { text: Fixture.HookTexts[Fixture.One] });
      const standalonePreHooks = store.listCampaignHooks(standaloneCampaign.id);
      const standaloneApply = CampaignHookRoster.applyPlan({
        preHooks: standalonePreHooks,
        plan: { hookStarts: [Fixture.HookCodeOne] },
        turnSeq: Fixture.One,
        nowIso: Fixture.TimestampTwo,
      });
      const standalone = store.commitStandaloneAssistantTurn({
        campaignId: standaloneCampaign.id,
        assistantTurn: {
          mode: TurnMode.Encounter,
          rawText: Fixture.StandaloneProse,
          sceneNumber: Fixture.One,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Fixture.NarratorName,
            text: Fixture.StandaloneProse,
          },
        ],
        nextSceneState: standaloneCampaign.sceneState,
        sceneStateBefore: standaloneCampaign.sceneState,
        hooksBefore: standalonePreHooks,
        nextHooks: standaloneApply.nextHooks,
      });
      assert.equal(standalone.assistantTurn.hooksBefore.length, Fixture.Two);
      assert.equal(store.getCampaignHook(standaloneCampaign.id, standaloneHookOne.id).status, HookStatus.Active);

      const replaceApply = CampaignHookRoster.applyPlan({
        preHooks: standalonePreHooks,
        plan: { hookStarts: [Fixture.HookCodeTwo] },
        turnSeq: Fixture.One,
        nowIso: Fixture.TimestampThree,
      });
      const replaced = store.replaceStandaloneAssistantTurn({
        campaignId: standaloneCampaign.id,
        previousAssistantTurnId: standalone.assistantTurn.id,
        assistantTurn: {
          mode: TurnMode.Encounter,
          rawText: Fixture.StandaloneReplacement,
          sceneNumber: Fixture.One,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Fixture.NarratorName,
            text: Fixture.StandaloneReplacement,
          },
        ],
        nextSceneState: standaloneCampaign.sceneState,
        sceneStateBefore: standaloneCampaign.sceneState,
        hooksBefore: standalonePreHooks,
        nextHooks: replaceApply.nextHooks,
      });
      assert.equal(replaced.assistantTurn.hooksBefore.length, Fixture.Two);
      assert.equal(store.getCampaignHook(standaloneCampaign.id, standaloneHookOne.id).status, HookStatus.Unused);
      assert.equal(store.getCampaignHook(standaloneCampaign.id, standaloneHookTwo.id).status, HookStatus.Active);

      const deletedStandalone = store.deleteLastTurnPair(standaloneCampaign.id);
      assert.equal(deletedStandalone.restoredHooks.length, Fixture.Two);
      assert.equal(store.getCampaignHook(standaloneCampaign.id, standaloneHookTwo.id).status, HookStatus.Unused);
    } finally {
      store.close();
    }
  });

  it('persists deduplicated wizard hooks and typed lorebook entries while keeping opening turn hooks_before_json null', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const wizardResult = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: Fixture.WizardTitle,
        player: {
          slug: Fixture.PlayerSlug,
          name: Fixture.PlayerName,
        },
        glossary: [
          {
            term: Fixture.LoreEntries.Regency.term,
            aliases: [...Fixture.LoreEntries.Regency.aliases],
            definition: Fixture.LoreEntries.Regency.definition,
            category: LoreCategory.Faction,
            secretNotes: Fixture.LoreEntries.Regency.secretNotes,
            alwaysActive: false,
          },
        ],
        hooks: Fixture.WizardHooksInput,
        openingTurns: [
          { role: TurnRole.Assistant, text: Fixture.OpeningPrompt },
          { role: TurnRole.User, text: Fixture.TurnRawUser },
        ],
      });

      assert.equal(wizardResult.hookCount, Fixture.WizardHooksExpected.length);
      assert.equal(wizardResult.glossaryCount, Fixture.One);

      const hooks = store.listCampaignHooks(wizardResult.campaign.id);
      assert.deepEqual(
        hooks.map((hook) => hook.text),
        Fixture.WizardHooksExpected,
      );
      assert.deepEqual(
        hooks.map((hook) => hook.code),
        [Fixture.HookCodeOne, Fixture.HookCodeTwo, Fixture.HookCodeThree],
      );

      const glossary = store.listAllGlossaryEntries(wizardResult.campaign.id);
      assert.equal(glossary[Fixture.Zero].category, LoreCategory.Faction);
      assert.equal(glossary[Fixture.Zero].secretNotes, Fixture.LoreEntries.Regency.secretNotes);

      const turns = store.listTurns(wizardResult.campaign.id).items;
      assert.equal(turns.length, Fixture.Two);
      assert.equal(turns[Fixture.Zero].hooksBefore, null);
      assert.equal(turns[Fixture.One].hooksBefore, null);

      const openingMessageResult = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: Fixture.WizardOpenTitle,
        hooks: [Fixture.HookTexts[Fixture.Zero]],
        openingMessage: Fixture.OpeningPrompt,
      });
      const openingMessageTurns = store.listTurns(openingMessageResult.campaign.id).items;
      assert.equal(openingMessageTurns[Fixture.Zero].hooksBefore, null);

      const tooManyHooks = Array.from(
        { length: Fixture.FiftyOne },
        (unusedItem, index) => `${Fixture.HookNumberPrefix}${index + Fixture.One}`,
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.WizardTitle,
          hooks: tooManyHooks,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.WizardTitle,
          hooks: [Fixture.BadHookObjectKey],
        }),
        RangeError,
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.WizardTitle,
          hooks: [Fixture.BadHookType],
        }),
        TypeError,
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.WizardTitle,
          hooks: [Fixture.ForbiddenMultilineInputs[Fixture.Zero]],
        }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });
});

describe('GlossaryMatcher structured blocks & secret isolation', () => {
  it('renders categorized multi-paragraph blocks, includes secrets for Director/Narrator only, and isolates CharacterBrain', () => {
    const entries = [
      Fixture.LoreEntries.Regency,
      Fixture.LoreEntries.Kethari,
      Fixture.LoreEntries.Frosthold,
      Fixture.LoreEntries.CovenantRule,
    ];
    const unlimitedBudget = createBudget(null);

    const directorSelection = GlossaryMatcher.selectForDirector({
      entries,
      haystackText: Fixture.HaystackRegency,
      budget: unlimitedBudget,
      usedTokens: Fixture.UsedTokensZero,
    });
    assert.deepEqual(directorSelection.alwaysIds, [Fixture.LoreEntries.CovenantRule.id]);
    assert.deepEqual(directorSelection.matchedIds, [Fixture.LoreEntries.Regency.id]);
    assert.deepEqual(directorSelection.indexedTerms, [
      Fixture.LoreEntries.Kethari.term,
      Fixture.LoreEntries.Frosthold.term,
    ]);

    const expectedRegencyHeader = [
      Fixture.HeadingPrefix,
      Fixture.CategoryBadgeFaction,
      Fixture.LoreEntries.Regency.term,
      Fixture.AliasesPrefix,
      Fixture.LoreEntries.Regency.aliases[Fixture.Zero],
      Fixture.AliasesSuffix,
    ].join(Fixture.EmptyText);
    assert.equal(directorSelection.text.includes(expectedRegencyHeader), true);
    assert.equal(directorSelection.text.includes(Fixture.LoreEntries.Regency.definition), true);
    assert.equal(
      directorSelection.text.includes(`${Fixture.SecretPrefix}${Fixture.LoreEntries.Regency.secretNotes}`),
      true,
    );
    assert.equal(
      directorSelection.text.includes(`${Fixture.SecretPrefix}${Fixture.LoreEntries.CovenantRule.secretNotes}`),
      true,
    );

    const expectedIndexLine = `${GlossaryMatcher.Settings.IndexPrefix}${Fixture.CategoryBadgeFaction}${Fixture.LoreEntries.Kethari.term}${Fixture.CommaSeparator}${Fixture.CategoryBadgeLocation}${Fixture.LoreEntries.Frosthold.term}`;
    assert.equal(directorSelection.text.includes(expectedIndexLine), true);

    const narratorSelection = GlossaryMatcher.selectForNarrator({
      entries,
      haystackText: Fixture.HaystackRegency,
      budget: unlimitedBudget,
      usedTokens: Fixture.UsedTokensZero,
    });
    assert.equal(
      narratorSelection.text.includes(`${Fixture.SecretPrefix}${Fixture.LoreEntries.Regency.secretNotes}`),
      true,
    );
    assert.equal(narratorSelection.text.includes(GlossaryMatcher.Settings.IndexPrefix), false);

    const characterSelection = GlossaryMatcher.selectForCharacter({
      entries,
      haystackText: Fixture.HaystackRegency,
      budget: unlimitedBudget,
      usedTokens: Fixture.UsedTokensZero,
    });
    assert.deepEqual(characterSelection.alwaysIds, [Fixture.LoreEntries.CovenantRule.id]);
    assert.deepEqual(characterSelection.matchedIds, [Fixture.LoreEntries.Regency.id]);
    assert.equal(characterSelection.text.includes(Fixture.LoreEntries.Regency.definition), true);
    assert.equal(characterSelection.text.includes(Fixture.SecretPrefix), false);
    assert.equal(characterSelection.text.includes(Fixture.LoreEntries.Regency.secretNotes), false);
    assert.equal(characterSelection.text.includes(Fixture.LoreEntries.CovenantRule.secretNotes), false);

    const frostholdOnlyBudget = createBudget(null);
    const noSecretSelection = GlossaryMatcher.selectForNarrator({
      entries: [Fixture.LoreEntries.Frosthold],
      haystackText: Fixture.LoreEntries.Frosthold.term,
      budget: frostholdOnlyBudget,
      usedTokens: Fixture.UsedTokensZero,
    });
    assert.equal(noSecretSelection.text.includes(Fixture.SecretPrefix), false);

    const noAliasSelection = GlossaryMatcher.selectForNarrator({
      entries: [Fixture.LoreEntries.Kethari],
      haystackText: Fixture.LoreEntries.Kethari.term,
      budget: frostholdOnlyBudget,
      usedTokens: Fixture.UsedTokensZero,
    });
    assert.equal(noAliasSelection.text.includes(Fixture.AliasesPrefix), false);

    const cappedBudget = createBudget(Fixture.BudgetTightLoreLimit);
    const cappedDirector = GlossaryMatcher.selectForDirector({
      entries,
      haystackText: Fixture.HaystackRegency,
      budget: cappedBudget,
      usedTokens: Fixture.UsedTokensHundred,
    });
    const maxCapTokens = Math.floor(
      (Fixture.BudgetTightLoreLimit - Fixture.UsedTokensHundred) * GlossaryMatcher.Settings.BudgetCapFraction,
    );
    assert.equal(cappedDirector.tokens <= maxCapTokens, true);
  });
});

describe('CampaignHookRoster state machine & Director blocks', () => {
  it('formats active (max 5) and unused (max 15) blocks under budget while omitting resolved hooks and empty blocks', () => {
    const unlimitedBudget = createBudget(null);
    const emptyResult = CampaignHookRoster.formatDirectorBlocks({
      hooks: [
        {
          id: 'id-resolved',
          code: Fixture.HookCodeOne,
          text: Fixture.HookTexts[Fixture.Zero],
          status: HookStatus.Resolved,
          position: Fixture.One,
        },
      ],
      budget: unlimitedBudget,
    });
    assert.equal(emptyResult.text, Fixture.EmptyText);
    assert.equal(emptyResult.tokens, Fixture.Zero);
    assert.deepEqual(emptyResult.unusedCodes, []);
    assert.deepEqual(emptyResult.activeCodes, []);

    const manyHooks = [];
    for (let index = Fixture.One; index <= Fixture.Twenty; index += Fixture.One) {
      manyHooks.push({
        id: `unused-${index}`,
        code: `${SqliteStore.Settings.HookCodePrefix}${index}`,
        text: `${Fixture.HookNumberPrefix}${index}`,
        status: HookStatus.Unused,
        position: index,
      });
    }
    for (let index = Fixture.One; index <= Fixture.Six; index += Fixture.One) {
      manyHooks.push({
        id: `active-${index}`,
        code: `${SqliteStore.Settings.HookCodePrefix}${Fixture.Twenty + index}`,
        text: `${Fixture.LoreNumberPrefix}${index}`,
        status: HookStatus.Active,
        position: Fixture.Twenty + index,
      });
    }

    const cappedCounts = CampaignHookRoster.formatDirectorBlocks({
      hooks: manyHooks,
      budget: unlimitedBudget,
    });
    assert.equal(cappedCounts.unusedCodes.length, CampaignHookRoster.Settings.MaxUnusedHooksInPrompt);
    assert.equal(cappedCounts.activeCodes.length, CampaignHookRoster.Settings.MaxActiveHooksInPrompt);
    assert.equal(cappedCounts.text.includes(CampaignHookRoster.Settings.UnusedOpenTag), true);
    assert.equal(cappedCounts.text.includes(CampaignHookRoster.Settings.ActiveOpenTag), true);
    assert.equal(cappedCounts.text.includes(`${Fixture.HookBulletOne}${Fixture.HookNumberPrefix}${Fixture.One}`), true);

    const tightBudget = createBudget(Fixture.BudgetTightHooksLimit);
    const truncatedResult = CampaignHookRoster.formatDirectorBlocks({
      hooks: manyHooks,
      budget: tightBudget,
      usedTokens: Fixture.UsedTokensHundred,
    });
    assert.equal(tightBudget.fits(Fixture.UsedTokensHundred, truncatedResult.text), true);
    assert.equal(
      truncatedResult.unusedCodes.length + truncatedResult.activeCodes.length <
        CampaignHookRoster.Settings.MaxUnusedHooksInPrompt + CampaignHookRoster.Settings.MaxActiveHooksInPrompt,
      true,
    );
  });

  it('applies valid case-insensitive transitions, sanitizes consequences, and records rejections without mutating inputs', () => {
    const preHooks = Object.freeze([
      Object.freeze({
        id: 'hook-1',
        campaignId: 'camp-1',
        code: Fixture.HookCodeOne,
        text: Fixture.HookTexts[Fixture.Zero],
        status: HookStatus.Unused,
        consequence: Fixture.EmptyText,
        startedTurnSeq: null,
        resolvedTurnSeq: null,
        position: Fixture.One,
        createdAt: Fixture.TimestampOne,
        updatedAt: Fixture.TimestampOne,
      }),
      Object.freeze({
        id: 'hook-2',
        campaignId: 'camp-1',
        code: Fixture.HookCodeTwo,
        text: Fixture.HookTexts[Fixture.One],
        status: HookStatus.Active,
        consequence: Fixture.EmptyText,
        startedTurnSeq: Fixture.Two,
        resolvedTurnSeq: null,
        position: Fixture.Two,
        createdAt: Fixture.TimestampOne,
        updatedAt: Fixture.TimestampOne,
      }),
      Object.freeze({
        id: 'hook-3',
        campaignId: 'camp-1',
        code: Fixture.HookCodeThree,
        text: Fixture.HookTexts[Fixture.Two],
        status: HookStatus.Resolved,
        consequence: Fixture.HookConsequence,
        startedTurnSeq: Fixture.One,
        resolvedTurnSeq: Fixture.Three,
        position: Fixture.Three,
        createdAt: Fixture.TimestampOne,
        updatedAt: Fixture.TimestampOne,
      }),
    ]);

    const outcome = CampaignHookRoster.applyPlan({
      preHooks,
      plan: {
        hookStarts: [
          Fixture.HookCodeLowerOne,
          Fixture.HookCodeTwo,
          Fixture.HookCodeThree,
          Fixture.HookCodeUnknown,
        ],
        hookResolves: [
          { code: Fixture.HookCodeTwo.toLowerCase(), consequence: Fixture.HookDirtyConsequence },
          { code: Fixture.HookCodeThree, consequence: Fixture.HookConsequence },
          { code: Fixture.HookCodeUnknown, consequence: Fixture.HookConsequence },
        ],
      },
      turnSeq: Fixture.Four,
      nowIso: Fixture.TimestampTwo,
    });

    assert.equal(preHooks[Fixture.Zero].status, HookStatus.Unused);
    assert.equal(outcome.startedHooks.length, Fixture.One);
    assert.equal(outcome.startedHooks[Fixture.Zero].code, Fixture.HookCodeOne);
    assert.equal(outcome.startedHooks[Fixture.Zero].status, HookStatus.Active);
    assert.equal(outcome.startedHooks[Fixture.Zero].startedTurnSeq, Fixture.Four);

    assert.equal(outcome.resolvedHooks.length, Fixture.One);
    assert.equal(outcome.resolvedHooks[Fixture.Zero].code, Fixture.HookCodeTwo);
    assert.equal(outcome.resolvedHooks[Fixture.Zero].status, HookStatus.Resolved);
    assert.equal(outcome.resolvedHooks[Fixture.Zero].resolvedTurnSeq, Fixture.Four);
    assert.equal(outcome.resolvedHooks[Fixture.Zero].consequence, Fixture.HookCleanConsequence);

    assert.deepEqual(outcome.rejectedChanges, [
      {
        kind: CampaignHookRoster.Settings.HookRejectionKind,
        reason: CampaignHookRoster.Settings.HookRejectionReason.InvalidTransition,
        code: Fixture.HookCodeTwo,
      },
      {
        kind: CampaignHookRoster.Settings.HookRejectionKind,
        reason: CampaignHookRoster.Settings.HookRejectionReason.InvalidTransition,
        code: Fixture.HookCodeThree,
      },
      {
        kind: CampaignHookRoster.Settings.HookRejectionKind,
        reason: CampaignHookRoster.Settings.HookRejectionReason.UnknownCode,
        code: Fixture.HookCodeUnknown,
      },
      {
        kind: CampaignHookRoster.Settings.HookRejectionKind,
        reason: CampaignHookRoster.Settings.HookRejectionReason.InvalidTransition,
        code: Fixture.HookCodeThree,
      },
      {
        kind: CampaignHookRoster.Settings.HookRejectionKind,
        reason: CampaignHookRoster.Settings.HookRejectionReason.UnknownCode,
        code: Fixture.HookCodeUnknown,
      },
    ]);

    const resolveUnusedOutcome = CampaignHookRoster.applyPlan({
      preHooks,
      plan: {
        hookResolves: [{ code: Fixture.HookCodeOne, consequence: Fixture.HookConsequence }],
      },
      turnSeq: Fixture.Five,
      nowIso: Fixture.TimestampThree,
    });
    assert.equal(resolveUnusedOutcome.resolvedHooks.length, Fixture.Zero);
    assert.deepEqual(resolveUnusedOutcome.rejectedChanges, [
      {
        kind: CampaignHookRoster.Settings.HookRejectionKind,
        reason: CampaignHookRoster.Settings.HookRejectionReason.InvalidTransition,
        code: Fixture.HookCodeOne,
      },
    ]);

    const overlongConsequence = Fixture.AstralChar.repeat(Fixture.OverHookLen);
    const clampedOutcome = CampaignHookRoster.applyPlan({
      preHooks,
      plan: {
        hookResolves: [{ code: Fixture.HookCodeTwo, consequence: overlongConsequence }],
      },
      turnSeq: Fixture.Five,
      nowIso: Fixture.TimestampThree,
    });
    assert.equal(
      Array.from(clampedOutcome.resolvedHooks[Fixture.Zero].consequence).length,
      CampaignHookRoster.Settings.MaxConsequenceLength,
    );
  });
});

describe('Task C1: GlossaryMatcher 3-tier knowledge depth gating', () => {
  const depthFixture = Object.freeze({
    TarynId: 'char-taryn',
    MorwenId: 'char-morwen',
    DomainArcaneMixed: '  Arcane ',
    DomainMilitary: 'military',
    SpecialistEntry: Object.freeze({
      id: 'lore-specialist',
      term: 'Pre-Schism Runes',
      aliases: Object.freeze(['Schism Runes']),
      category: LoreCategory.Lore,
      definition: '',
      deepNotes: 'Pre-Schism rune geometry anchors planar wards.',
      knowledgeDomains: Object.freeze(['arcane']),
      knownBy: Object.freeze([]),
      secretNotes: 'The seventh glyph is inverted on purpose.',
      alwaysActive: false,
      position: 1,
    }),
    TwoTierEntry: Object.freeze({
      id: 'lore-two-tier',
      term: 'Covenant Seals',
      aliases: Object.freeze([]),
      category: LoreCategory.Lore,
      definition: 'Ancient wax-and-iron wards marking royal treaties.',
      deepNotes: 'True Covenant Seals bind bloodline oaths across generations.',
      knowledgeDomains: Object.freeze(['arcane']),
      knownBy: Object.freeze([]),
      secretNotes: 'Calderon mages forged three counter-seals.',
      alwaysActive: false,
      position: 2,
    }),
    KnownBySpecialistEntry: Object.freeze({
      id: 'lore-known-by',
      term: 'Sunken Cipher',
      aliases: Object.freeze([]),
      category: LoreCategory.Rule,
      definition: '',
      deepNotes: 'Reads bottom-to-top using watch-tower bell intervals.',
      knowledgeDomains: Object.freeze(['arcane']),
      knownBy: Object.freeze(['char-morwen']),
      secretNotes: '',
      alwaysActive: false,
      position: 3,
    }),
    EmptyAllThreeEntry: Object.freeze({
      id: 'lore-empty',
      term: 'Empty Entry',
      aliases: Object.freeze([]),
      category: LoreCategory.Lore,
      definition: '   ',
      deepNotes: '',
      secretNotes: '',
      alwaysActive: false,
      position: 4,
    }),
    HaystackAll: 'We study the Pre-Schism Runes, Covenant Seals, and Sunken Cipher.',
    ExpectedDeepCharacterLine: 'Deep knowledge: Pre-Schism rune geometry anchors planar wards.',
    ExpectedTwoTierDeepCharacterLine: 'Deep knowledge: True Covenant Seals bind bloodline oaths across generations.',
    ExpectedNarratorDeepLine: 'Deep knowledge [domains: arcane]: True Covenant Seals bind bloodline oaths across generations.',
    ExpectedKnownByDeepLine: 'Deep knowledge: Reads bottom-to-top using watch-tower bell intervals.',
    BadCharacterId: 99,
    BadDomainsString: 'arcane',
    BadDomainItem: 7,
  });

  it('gates specialist-only and two-tier deepNotes by domain and explicit knownBy while emitting labeled tiers for Narrator and Director', () => {
    const budget = createBudget(null);
    const entries = [
      depthFixture.SpecialistEntry,
      depthFixture.TwoTierEntry,
      depthFixture.KnownBySpecialistEntry,
    ];

    const tarynSelection = GlossaryMatcher.selectForCharacter({
      entries,
      haystackText: depthFixture.HaystackAll,
      characterId: depthFixture.TarynId,
      characterDomains: [depthFixture.DomainArcaneMixed],
      budget,
      usedTokens: Fixture.UsedTokensZero,
    });
    assert.deepEqual(tarynSelection.matchedIds, [
      depthFixture.SpecialistEntry.id,
      depthFixture.TwoTierEntry.id,
      depthFixture.KnownBySpecialistEntry.id,
    ]);
    assert.equal(tarynSelection.text.includes(depthFixture.ExpectedDeepCharacterLine), true);
    assert.equal(tarynSelection.text.includes(depthFixture.TwoTierEntry.definition), true);
    assert.equal(tarynSelection.text.includes(depthFixture.ExpectedTwoTierDeepCharacterLine), true);
    assert.equal(tarynSelection.text.includes(Fixture.SecretPrefix), false);
    assert.equal(tarynSelection.text.includes(depthFixture.SpecialistEntry.secretNotes), false);
    assert.equal(tarynSelection.text.includes(depthFixture.TwoTierEntry.secretNotes), false);

    const morwenSelection = GlossaryMatcher.selectForCharacter({
      entries,
      haystackText: depthFixture.HaystackAll,
      characterId: depthFixture.MorwenId,
      characterDomains: [depthFixture.DomainMilitary],
      budget,
      usedTokens: Fixture.UsedTokensZero,
    });
    assert.deepEqual(morwenSelection.matchedIds, [
      depthFixture.TwoTierEntry.id,
      depthFixture.KnownBySpecialistEntry.id,
    ]);
    assert.equal(morwenSelection.text.includes(depthFixture.SpecialistEntry.term), false);
    assert.equal(morwenSelection.text.includes(depthFixture.SpecialistEntry.deepNotes), false);
    assert.equal(morwenSelection.text.includes(depthFixture.TwoTierEntry.definition), true);
    assert.equal(morwenSelection.text.includes(depthFixture.TwoTierEntry.deepNotes), false);
    assert.equal(morwenSelection.text.includes(depthFixture.ExpectedKnownByDeepLine), true);
    assert.equal(morwenSelection.text.includes(Fixture.SecretPrefix), false);

    const narratorSelection = GlossaryMatcher.selectForNarrator({
      entries,
      haystackText: depthFixture.HaystackAll,
      budget,
      usedTokens: Fixture.UsedTokensZero,
    });
    assert.equal(narratorSelection.text.includes(depthFixture.ExpectedNarratorDeepLine), true);
    assert.equal(
      narratorSelection.text.includes(`${Fixture.SecretPrefix}${depthFixture.TwoTierEntry.secretNotes}`),
      true,
    );
    assert.equal(
      narratorSelection.text.includes(`${Fixture.SecretPrefix}${depthFixture.SpecialistEntry.secretNotes}`),
      true,
    );

    const directorSelection = GlossaryMatcher.selectForDirector({
      entries,
      haystackText: depthFixture.HaystackAll,
      budget,
      usedTokens: Fixture.UsedTokensZero,
    });
    assert.equal(directorSelection.text.includes(depthFixture.ExpectedNarratorDeepLine), true);
    assert.equal(
      directorSelection.text.includes(`${Fixture.SecretPrefix}${depthFixture.TwoTierEntry.secretNotes}`),
      true,
    );

    assert.throws(
      () => GlossaryMatcher.selectForCharacter({
        entries: [depthFixture.EmptyAllThreeEntry],
        haystackText: depthFixture.EmptyAllThreeEntry.term,
        budget,
      }),
      RangeError,
    );
    assert.throws(
      () => GlossaryMatcher.selectForCharacter({
        entries,
        haystackText: depthFixture.HaystackAll,
        characterId: depthFixture.BadCharacterId,
        budget,
      }),
      TypeError,
    );
    assert.throws(
      () => GlossaryMatcher.selectForCharacter({
        entries,
        haystackText: depthFixture.HaystackAll,
        characterDomains: depthFixture.BadDomainsString,
        budget,
      }),
      TypeError,
    );
    assert.throws(
      () => GlossaryMatcher.selectForCharacter({
        entries,
        haystackText: depthFixture.HaystackAll,
        characterDomains: [depthFixture.BadDomainItem],
        budget,
      }),
      TypeError,
    );
  });
});
