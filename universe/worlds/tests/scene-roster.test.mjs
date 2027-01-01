import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EncounterNpcRoster } from '../src/engine/EncounterNpcRoster.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { SceneRoster } from '../src/engine/SceneRoster.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { TurnSize } from '../src/store/enums/TurnSize.mjs';

const Fixtures = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Nine: 9,
  SizeKey: 'size',
  TurnSeq: 31,
  PriorTurnSeq: 12,
  SceneNumber: 4,
  NowIso: '2026-12-13T15:30:00.000Z',
  PriorIso: '2026-12-13T14:00:00.000Z',
  EmptyText: '',
  CharsPerToken: 3,
  ReplyReserve: 100,
  GenerousContext: 4000,
  TightContext: 285,
  NewestFirstContext: 205,
  VeryTightContext: 110,
  Described: Object.freeze({
    PlayerText: 'I notice a man with cropped salt-white hair and a split lip, standing by the hearth.',
    Seen: '\u201cCropped   SALT-white hair\u201d and a \u201csplit LIP\u201d',
    RefusedSeen: Object.freeze(['cropped salt-white beard', 'ear', '', '...']),
  }),
  Written: Object.freeze({
    PaddedYes: ' YES ',
    No: 'no',
    BadOptions: Object.freeze([
      Object.freeze({ writtenForCastIds: 'char-dorn' }),
      Object.freeze({ writtenForCastIds: Object.freeze(['']) }),
      Object.freeze({ inFlashback: 'yes' }),
    ]),
  }),
  Merge: Object.freeze({
    Correction: 'A merge needs a walk-on now in the scene and a non-player Cast member who is neither Present nor Remote.',
    SecondWalkOnId: 'npc-second',
    SecondWalkOnHandle: 'second-watchman',
    SecondWalkOnName: 'Night Watchman',
    HandleSlugName: 'Alric',
  }),
  CastIds: Object.freeze({
    Frost: 'char-frost',
    Seraphina: 'char-seraphina',
    Bram: 'char-bram',
    Dorn: 'char-dorn',
    Archived: 'char-archived',
  }),
  CastSlugs: Object.freeze({
    Frost: 'frost',
    Seraphina: 'seraphina-valecrest',
    Bram: 'bram-oakhart',
    Dorn: 'garrick-dorn',
    Archived: 'old-ghost',
  }),
  CastNames: Object.freeze({
    Frost: 'Frost',
    Seraphina: 'Seraphina Valecrest',
    Bram: 'Bram Oakhart',
    Dorn: 'Lord-Marshal Garrick Dorn',
    Archived: 'Old Ghost',
  }),
  CastAliases: Object.freeze({
    BramShort: 'Bram',
    DornTitle: 'The Iron Marshal',
    SeraphinaShort: 'Sera',
  }),
  Tiers: Object.freeze({
    Main: 'main',
    Supporting: 'supporting',
  }),
  NpcIds: Object.freeze({
    Alric: 'npc-alric',
    Tobin: 'npc-tobin',
    Scout: 'npc-scout',
    TwinOne: 'npc-twin-1',
    TwinTwo: 'npc-twin-2',
    OldGuard: 'npc-old-guard',
    MidGuard: 'npc-mid-guard',
    NewGuard: 'npc-new-guard',
  }),
  NpcHandles: Object.freeze({
    Alric: 'alric',
    Runner: 'runner',
    Scout: 'scout',
    TwinOne: 'guard-north',
    TwinTwo: 'guard-south',
    OldGuard: 'old-npc',
    MidGuard: 'mid-npc',
    NewGuard: 'new-npc',
    TobinQuery: 'tobin',
    UnknownHandle: 'ghost-handle',
    NewClerk: 'clerk',
  }),
  NpcNames: Object.freeze({
    Alric: 'Captain Alric',
    Tobin: 'Tobin',
    TobinExpanded: 'Tobin the Scout',
    Scout: 'Ridge Scout',
    SharedGuard: 'Gate Guard',
    OldGuard: 'Old Guard',
    MidGuard: 'Mid Guard',
    NewGuard: 'New Guard',
    NewClerk: 'Harbor Clerk',
  }),
  NpcDetails: Object.freeze({
    SpeciesHuman: 'human',
    GenderMale: 'male',
    AgeForties: 'late forties',
    AppearanceAlric: 'Weathered watch cloak and dented pauldrons',
    RoleAlric: 'Column captain',
    StatusAlric: 'Leading the file out of the gate',
    MannerAlric: 'Clipped military cadence',
    WantsAlric: 'Keep the column alive through the pass',
    LimitAlric: 'Refuses to abandon wounded',
    StatusTobinReturned: 'Holding the lantern at the rear',
    StatusUpdated: 'Adjusting his sword belt',
    StatusClerkUpdated: 'Checking cargo manifests at the pier',
    StatusOldGuard: 'Standing watch by the eastern post',
    StatusMidGuard: 'Standing watch by the western post',
    StatusNewGuard: 'Standing watch by the central post',
    MannerBlocked: 'Suddenly jolly and careless',
    RoleScout: 'Signal runner on the ridge',
    StatusScout: 'Flashing lantern signals from the ridge',
  }),
  PlayerTexts: Object.freeze({
    QuietWalk: 'I check the saddle straps and look down the road.',
    CheckPack: 'I check my pack.',
    HonorificOnly: 'I ask the lord and the marshal at the gate for news.',
    MentionSurname: 'Where is Dorn right now?',
    MentionSlug: 'Send word to garrick-dorn at once.',
    MentionFirstName: 'Did Garrick leave orders for us?',
  }),
  OocNudge: 'Bring Lord-Marshal Dorn into the courtyard.',
  BeatGoals: Object.freeze({
    AlricBeat: 'Reads the ground ahead and sets the marching interval.',
    SeraphinaBeat: 'Checks on Frost after leaving the inn.',
    BramBeat: 'Waves from the tavern porch.',
    DornBeat: 'Orders the gates barred.',
    FrostBeat: 'Player beat should be rejected.',
    ClerkBeat: 'Calls out the dock toll for the column.',
  }),
  OffscreenNotes: Object.freeze({
    DornPrior: 'Reviewing garrison ledgers in the keep.',
    BramPrior: 'Locking up the Broken Ward taproom.',
    BramUpdated: 'Wiping down the counter alone.',
    FrostCutaway: 'Sleeping in the upstairs loft.',
    PollutedValue: 'polluted',
    ProtoKey: '__proto__',
    ConstructorKey: 'constructor',
    PrototypeKey: 'prototype',
  }),
  InvalidValues: Object.freeze({
    Mode: 'invalid_mode',
    InputKind: 'invalid_input',
    Pacing: 'invalid_pacing',
    PresenceFilter: 'invalid_filter',
    AllowedKind: 'invalid_kind',
    NegativeInt: -1,
    NotAnObject: 'not-an-object',
  }),
});

/**
 * @returns {ReadonlyArray<object>}
 */
function buildCastCharacters() {
  return [
    {
      id: Fixtures.CastIds.Frost,
      slug: Fixtures.CastSlugs.Frost,
      name: Fixtures.CastNames.Frost,
      aliases: [],
      isPlayer: true,
      tier: Fixtures.Tiers.Main,
      archived: false,
    },
    {
      id: Fixtures.CastIds.Seraphina,
      slug: Fixtures.CastSlugs.Seraphina,
      name: Fixtures.CastNames.Seraphina,
      aliases: [Fixtures.CastAliases.SeraphinaShort],
      isPlayer: false,
      tier: Fixtures.Tiers.Main,
      archived: false,
    },
    {
      id: Fixtures.CastIds.Bram,
      slug: Fixtures.CastSlugs.Bram,
      name: Fixtures.CastNames.Bram,
      aliases: [Fixtures.CastAliases.BramShort],
      isPlayer: false,
      tier: Fixtures.Tiers.Supporting,
      archived: false,
    },
    {
      id: Fixtures.CastIds.Dorn,
      slug: Fixtures.CastSlugs.Dorn,
      name: Fixtures.CastNames.Dorn,
      aliases: [Fixtures.CastAliases.DornTitle],
      isPlayer: false,
      tier: Fixtures.Tiers.Supporting,
      archived: false,
    },
    {
      id: Fixtures.CastIds.Archived,
      slug: Fixtures.CastSlugs.Archived,
      name: Fixtures.CastNames.Archived,
      aliases: [],
      isPlayer: false,
      tier: Fixtures.Tiers.Supporting,
      archived: true,
    },
  ];
}

/**
 * @returns {ReadonlyArray<object>}
 */
function buildEncounterNpcs() {
  return [
    {
      id: Fixtures.NpcIds.Alric,
      handle: Fixtures.NpcHandles.Alric,
      name: Fixtures.NpcNames.Alric,
      species: Fixtures.NpcDetails.SpeciesHuman,
      gender: Fixtures.NpcDetails.GenderMale,
      age: Fixtures.NpcDetails.AgeForties,
      appearance: Fixtures.NpcDetails.AppearanceAlric,
      role: Fixtures.NpcDetails.RoleAlric,
      demeanor: Fixtures.EmptyText,
      status: Fixtures.NpcDetails.StatusAlric,
      manner: Fixtures.NpcDetails.MannerAlric,
      wants: Fixtures.NpcDetails.WantsAlric,
      limit: Fixtures.NpcDetails.LimitAlric,
      presence: EncounterNpcPresence.Active,
      active: true,
      introducedScene: Fixtures.One,
      introducedTurnSeq: Fixtures.Two,
      leftTurnSeq: null,
      createdAt: Fixtures.PriorIso,
      updatedAt: Fixtures.PriorIso,
    },
    {
      id: Fixtures.NpcIds.Tobin,
      handle: Fixtures.NpcHandles.Runner,
      name: Fixtures.NpcNames.Tobin,
      species: Fixtures.NpcDetails.SpeciesHuman,
      gender: Fixtures.NpcDetails.GenderMale,
      age: Fixtures.EmptyText,
      appearance: Fixtures.EmptyText,
      role: Fixtures.EmptyText,
      demeanor: Fixtures.EmptyText,
      status: Fixtures.EmptyText,
      manner: Fixtures.EmptyText,
      wants: Fixtures.EmptyText,
      limit: Fixtures.EmptyText,
      presence: EncounterNpcPresence.Departed,
      active: false,
      introducedScene: Fixtures.One,
      introducedTurnSeq: Fixtures.Three,
      leftTurnSeq: Fixtures.PriorTurnSeq,
      createdAt: Fixtures.PriorIso,
      updatedAt: Fixtures.PriorIso,
    },
    {
      id: Fixtures.NpcIds.Scout,
      handle: Fixtures.NpcHandles.Scout,
      name: Fixtures.NpcNames.Scout,
      species: Fixtures.NpcDetails.SpeciesHuman,
      gender: Fixtures.EmptyText,
      age: Fixtures.EmptyText,
      appearance: Fixtures.EmptyText,
      role: Fixtures.NpcDetails.RoleScout,
      demeanor: Fixtures.EmptyText,
      status: Fixtures.NpcDetails.StatusScout,
      manner: Fixtures.EmptyText,
      wants: Fixtures.EmptyText,
      limit: Fixtures.EmptyText,
      presence: EncounterNpcPresence.Remote,
      active: false,
      introducedScene: Fixtures.Two,
      introducedTurnSeq: Fixtures.Five,
      leftTurnSeq: null,
      createdAt: Fixtures.PriorIso,
      updatedAt: Fixtures.PriorIso,
    },
  ];
}

/**
 * @param {{presentIds?: ReadonlyArray<string>, remoteIds?: ReadonlyArray<string>, preEncounterNpcs?: ReadonlyArray<object>, isSolo?: boolean}} [overrides]
 * @returns {SceneRoster}
 * @throws {TypeError | RangeError}
 */
function buildBaseRoster(overrides = {}) {
  const {
    presentIds = [Fixtures.CastIds.Frost, Fixtures.CastIds.Seraphina, Fixtures.CastIds.Bram],
    remoteIds = [],
    preEncounterNpcs = buildEncounterNpcs(),
    isSolo = false,
  } = overrides;
  return SceneRoster.fromState({
    characters: buildCastCharacters(),
    playerCharacterId: Fixtures.CastIds.Frost,
    preState: { presentIds, remoteIds },
    preEncounterNpcs,
    isSolo,
  });
}

/**
 * @param {{plan: object, playerText?: string, pacing?: string, presentIds?: ReadonlyArray<string>, writtenForCastIds?: ReadonlyArray<string>, inFlashback?: boolean, isSolo?: boolean, preRoster?: SceneRoster}} options
 * @returns {Readonly<object>}
 * @throws {TypeError | RangeError}
 */
function applyDescribedPlan({
  plan,
  playerText = Fixtures.Described.PlayerText,
  pacing = SceneRoster.Settings.Pacing.FocusedOne,
  presentIds,
  writtenForCastIds = [],
  inFlashback = false,
  isSolo = false,
  preRoster = buildBaseRoster({ presentIds, isSolo }),
}) {
  return SceneRoster.applyPlan({
    preRoster,
    plan,
    writtenForCastIds,
    inFlashback,
    isSolo,
    playerText,
    pacing,
    mode: TurnMode.Normal,
    playerChar: buildCastCharacters()[Fixtures.Zero],
    sceneNumber: Fixtures.SceneNumber,
    turnSeq: Fixtures.TurnSeq,
    nowIso: Fixtures.NowIso,
  });
}

/**
 * @param {string} characterId
 * @returns {ReadonlyArray<object>}
 */
function buildMergedNpcs(characterId) {
  return buildEncounterNpcs().map((npc) => (npc.id === Fixtures.NpcIds.Alric
    ? {
        ...npc,
        presence: EncounterNpcPresence.Departed,
        active: false,
        leftTurnSeq: Fixtures.PriorTurnSeq,
        mergedIntoCharacterId: characterId,
      }
    : npc));
}

/**
 * @param {string} name
 * @returns {ReadonlyArray<object>}
 */
function buildNpcsWithSecondWalkOn(name) {
  const npcs = buildEncounterNpcs();
  return [
    ...npcs,
    {
      ...npcs[Fixtures.Zero],
      id: Fixtures.Merge.SecondWalkOnId,
      handle: Fixtures.Merge.SecondWalkOnHandle,
      name,
    },
  ];
}

/**
 * @param {Readonly<{nextEncounterNpcs: ReadonlyArray<{id: string}>}>} result
 * @returns {object}
 */
function alricAfter(result) {
  return result.nextEncounterNpcs.find((npc) => npc.id === Fixtures.NpcIds.Alric);
}

/**
 * @param {Readonly<{rosterRejections: ReadonlyArray<{reason: string, target: string}>}>} result
 * @returns {Array<Array<string>>}
 */
function rejectionPairs(result) {
  return result.rosterRejections.map((rejection) => [rejection.reason, rejection.target]);
}

describe('SceneRoster construction and deterministic resolution', () => {
  it('builds Ensemble roster excluding archived Cast and mapping NPC presences', () => {
    const roster = buildBaseRoster();

    assert.equal(Object.isFrozen(roster), true);
    assert.deepEqual(roster.presentCastIds, [
      Fixtures.CastIds.Frost,
      Fixtures.CastIds.Seraphina,
      Fixtures.CastIds.Bram,
    ]);
    assert.deepEqual(roster.remoteCastIds, []);
    assert.equal(
      roster.entries.some((entry) => entry.id === Fixtures.CastIds.Archived),
      false,
    );

    const presentKeys = roster.presentEntries.map((entry) => entry.key);
    assert.deepEqual(presentKeys, [
      Fixtures.CastSlugs.Frost,
      Fixtures.CastSlugs.Seraphina,
      Fixtures.CastSlugs.Bram,
      Fixtures.NpcHandles.Alric,
    ]);

    const remoteKeys = roster.remoteEntries.map((entry) => entry.key);
    assert.deepEqual(remoteKeys, [Fixtures.NpcHandles.Scout]);

    const absentKeys = roster.absentEntries.map((entry) => entry.key);
    assert.deepEqual(absentKeys, [Fixtures.CastSlugs.Dorn, Fixtures.NpcHandles.Runner]);
  });

  it('builds Solo roster with only player Cast and all Encounter NPCs', () => {
    const roster = buildBaseRoster({ isSolo: true });
    const castEntries = roster.entries.filter((entry) => entry.kind === SceneRoster.Kind.Cast);

    assert.equal(castEntries.length, Fixtures.One);
    assert.equal(castEntries[Fixtures.Zero].id, Fixtures.CastIds.Frost);
    assert.deepEqual(roster.presentCastIds, [Fixtures.CastIds.Frost]);
    assert.equal(roster.encounterNpcs.length, Fixtures.Three);
  });

  it('resolves canonical keys, Cast aliases, unique NPC names, and ambiguity deterministically', () => {
    const twinNpcs = [
      {
        id: Fixtures.NpcIds.TwinOne,
        handle: Fixtures.NpcHandles.TwinOne,
        name: Fixtures.NpcNames.SharedGuard,
        presence: EncounterNpcPresence.Active,
        active: true,
      },
      {
        id: Fixtures.NpcIds.TwinTwo,
        handle: Fixtures.NpcHandles.TwinTwo,
        name: Fixtures.NpcNames.SharedGuard,
        presence: EncounterNpcPresence.Departed,
        active: false,
      },
    ];
    const roster = buildBaseRoster({
      preEncounterNpcs: [...buildEncounterNpcs(), ...twinNpcs],
    });

    const byAlias = roster.resolve(Fixtures.CastAliases.BramShort);
    assert.equal(byAlias.status, SceneRoster.Settings.ResolutionStatus.Matched);
    assert.equal(byAlias.entry.id, Fixtures.CastIds.Bram);

    const byNpcName = roster.resolve(Fixtures.NpcHandles.TobinQuery);
    assert.equal(byNpcName.status, SceneRoster.Settings.ResolutionStatus.Matched);
    assert.equal(byNpcName.entry.key, Fixtures.NpcHandles.Runner);

    const ambiguousGuard = roster.resolve(Fixtures.NpcNames.SharedGuard);
    assert.equal(ambiguousGuard.status, SceneRoster.Settings.ResolutionStatus.Ambiguous);
    assert.equal(ambiguousGuard.candidates.length, Fixtures.Two);

    const preferActiveGuard = roster.resolve(Fixtures.NpcNames.SharedGuard, {
      preferNonAbsent: true,
    });
    assert.equal(preferActiveGuard.status, SceneRoster.Settings.ResolutionStatus.Matched);
    assert.equal(preferActiveGuard.entry.id, Fixtures.NpcIds.TwinOne);

    const castOnly = roster.resolve(Fixtures.NpcHandles.Alric, {
      allowedKinds: [SceneRoster.Kind.Cast],
    });
    assert.equal(castOnly.status, SceneRoster.Settings.ResolutionStatus.Unknown);

    const collidingNpc = {
      id: Fixtures.NpcIds.TwinOne,
      handle: Fixtures.CastSlugs.Bram,
      name: Fixtures.NpcNames.SharedGuard,
      presence: EncounterNpcPresence.Active,
      active: true,
    };
    const collisionRoster = buildBaseRoster({
      preEncounterNpcs: [collidingNpc],
    });
    const castWins = collisionRoster.resolve(Fixtures.CastSlugs.Bram);
    assert.equal(castWins.status, SceneRoster.Settings.ResolutionStatus.Matched);
    assert.equal(castWins.entry.kind, SceneRoster.Kind.Cast);
    assert.equal(castWins.entry.id, Fixtures.CastIds.Bram);
  });
});

describe('SceneRoster.applyPlan presence persistence and explicit deltas', () => {
  it('keeps all Present/Remote Cast and Active/Remote Walk-ons when sceneChanged is true with no npcLeaves', () => {
    const preRoster = buildBaseRoster({
      presentIds: [Fixtures.CastIds.Frost, Fixtures.CastIds.Seraphina],
      remoteIds: [Fixtures.CastIds.Bram],
    });
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const result = SceneRoster.applyPlan({
      preRoster,
      plan: {},
      sceneChanged: true,
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.deepEqual(result.nextPresentIds, [Fixtures.CastIds.Frost, Fixtures.CastIds.Seraphina]);
    assert.deepEqual(result.nextRemoteIds, [Fixtures.CastIds.Bram]);
    assert.equal(result.leftCastIds.length, Fixtures.Zero);
    assert.equal(result.leftEncounterNpcs.length, Fixtures.Zero);

    const nextAlric = result.nextEncounterNpcs.find((npc) => npc.id === Fixtures.NpcIds.Alric);
    const nextScout = result.nextEncounterNpcs.find((npc) => npc.id === Fixtures.NpcIds.Scout);
    assert.equal(nextAlric.presence, EncounterNpcPresence.Active);
    assert.equal(nextScout.presence, EncounterNpcPresence.Remote);
    assert.equal(result.hasActionableRosterRejection, false);
  });

  it('applies explicit npcLeaves for Cast slug, Cast alias, and Walk-on handle', () => {
    const preRoster = buildBaseRoster();
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const result = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcLeaves: [
          { handle: Fixtures.CastAliases.BramShort },
          { handle: Fixtures.NpcHandles.Alric },
        ],
      },
      sceneChanged: true,
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.deepEqual(result.nextPresentIds, [Fixtures.CastIds.Frost, Fixtures.CastIds.Seraphina]);
    assert.deepEqual(result.leftCastIds, [Fixtures.CastIds.Bram]);
    assert.equal(result.leftEncounterNpcs.length, Fixtures.One);
    assert.equal(result.leftEncounterNpcs[Fixtures.Zero].handle, Fixtures.NpcHandles.Alric);
    assert.equal(result.leftEncounterNpcs[Fixtures.Zero].presence, EncounterNpcPresence.Departed);
    assert.equal(result.leftEncounterNpcs[Fixtures.Zero].leftTurnSeq, Fixtures.TurnSeq);
  });

  it('matches handle-vs-name mismatch (tobin -> runner) in both SceneRoster and EncounterNpcRoster', () => {
    const preRoster = buildBaseRoster();
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const rosterResult = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcReturns: [
          {
            handle: Fixtures.NpcHandles.TobinQuery,
            status: Fixtures.NpcDetails.StatusTobinReturned,
          },
        ],
      },
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.equal(rosterResult.hasActionableRosterRejection, false);
    assert.equal(rosterResult.arrivedEncounterNpcs.length, Fixtures.One);
    assert.equal(rosterResult.arrivedEncounterNpcs[Fixtures.Zero].handle, Fixtures.NpcHandles.Runner);
    assert.equal(rosterResult.arrivedEncounterNpcs[Fixtures.Zero].presence, EncounterNpcPresence.Active);
    assert.equal(rosterResult.arrivedEncounterNpcs[Fixtures.Zero].leftTurnSeq, null);
    assert.equal(
      rosterResult.arrivedEncounterNpcs[Fixtures.Zero].status,
      Fixtures.NpcDetails.StatusTobinReturned,
    );

    const directResult = EncounterNpcRoster.applyPlan({
      preNpcs: buildEncounterNpcs(),
      plan: {
        sceneChanged: false,
        npcReturns: [
          {
            handle: Fixtures.NpcHandles.TobinQuery,
            status: Fixtures.NpcDetails.StatusTobinReturned,
          },
        ],
      },
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.equal(directResult.arrivedNpcs.length, Fixtures.One);
    assert.equal(directResult.arrivedNpcs[Fixtures.Zero].handle, Fixtures.NpcHandles.Runner);
    assert.equal(directResult.arrivedNpcs[Fixtures.Zero].presence, EncounterNpcPresence.Active);
    assert.equal(
      directResult.arrivedNpcs[Fixtures.Zero].status,
      Fixtures.NpcDetails.StatusTobinReturned,
    );
  });

  it('rejects ambiguous name across two departed NPCs without mutating either', () => {
    const departedTwins = [
      {
        id: Fixtures.NpcIds.TwinOne,
        handle: Fixtures.NpcHandles.TwinOne,
        name: Fixtures.NpcNames.SharedGuard,
        presence: EncounterNpcPresence.Departed,
        active: false,
        leftTurnSeq: Fixtures.PriorTurnSeq,
      },
      {
        id: Fixtures.NpcIds.TwinTwo,
        handle: Fixtures.NpcHandles.TwinTwo,
        name: Fixtures.NpcNames.SharedGuard,
        presence: EncounterNpcPresence.Departed,
        active: false,
        leftTurnSeq: Fixtures.PriorTurnSeq,
      },
    ];
    const preRoster = buildBaseRoster({ preEncounterNpcs: departedTwins });
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const result = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcReturns: [{ handle: Fixtures.NpcNames.SharedGuard }],
      },
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.equal(result.hasActionableRosterRejection, true);
    assert.equal(result.rosterRejections.length, Fixtures.One);
    assert.equal(
      result.rosterRejections[Fixtures.Zero].reason,
      SceneRoster.RejectionReason.AmbiguousHandle,
    );
    assert.equal(result.arrivedEncounterNpcs.length, Fixtures.Zero);
    for (const npc of result.nextEncounterNpcs) {
      assert.equal(npc.presence, EncounterNpcPresence.Departed);
      assert.equal(npc.leftTurnSeq, Fixtures.PriorTurnSeq);
    }
  });

  it('emits unknown_handle on every delta tag without mutating roster', () => {
    const preRoster = buildBaseRoster();
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const result = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcLeaves: [{ handle: Fixtures.NpcHandles.UnknownHandle }],
        npcReturns: [{ handle: Fixtures.NpcHandles.UnknownHandle }],
        npcRemotes: [{ handle: Fixtures.NpcHandles.UnknownHandle }],
        npcUpdates: [{ handle: Fixtures.NpcHandles.UnknownHandle, status: Fixtures.NpcDetails.StatusUpdated }],
        rawDirections: [{ to: Fixtures.NpcHandles.UnknownHandle, beatGoal: Fixtures.BeatGoals.AlricBeat }],
      },
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.equal(result.hasActionableRosterRejection, true);
    assert.equal(result.rosterRejections.length, Fixtures.Five);
    for (const rejection of result.rosterRejections) {
      assert.equal(rejection.reason, SceneRoster.RejectionReason.UnknownHandle);
      assert.equal(rejection.target, Fixtures.NpcHandles.UnknownHandle);
    }
    assert.deepEqual(result.nextPresentIds, preRoster.presentCastIds);
    assert.deepEqual(result.nextRemoteIds, preRoster.remoteCastIds);
    assert.equal(result.nextEncounterNpcs.length, preRoster.encounterNpcs.length);
  });

  it('rejects npc_add colliding with Cast by name, alias, or slug and still allows valid walk-on add', () => {
    const preRoster = buildBaseRoster();
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const result = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcAdds: [
          { handle: Fixtures.NpcHandles.NewClerk, name: Fixtures.CastNames.Seraphina },
          { handle: Fixtures.NpcHandles.NewClerk, name: Fixtures.CastAliases.BramShort },
          { handle: Fixtures.CastSlugs.Dorn, name: Fixtures.NpcNames.NewClerk },
          { handle: Fixtures.NpcHandles.NewClerk, name: Fixtures.NpcNames.NewClerk },
        ],
        npcUpdates: [
          {
            handle: Fixtures.NpcHandles.Alric,
            status: Fixtures.NpcDetails.StatusUpdated,
            manner: Fixtures.NpcDetails.MannerBlocked,
          },
        ],
      },
      playerText: Fixtures.PlayerTexts.QuietWalk,
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    const collisionRejections = result.rosterRejections.filter(
      (rejection) => rejection.reason === SceneRoster.RejectionReason.CastCollisionAdd,
    );
    assert.equal(collisionRejections.length, Fixtures.Three);
    assert.equal(result.hasActionableRosterRejection, true);

    const addedClerk = result.nextEncounterNpcs.find(
      (npc) => npc.handle === Fixtures.NpcHandles.NewClerk,
    );
    assert.ok(addedClerk !== undefined);
    assert.equal(addedClerk.name, Fixtures.NpcNames.NewClerk);
    assert.equal(result.nextEncounterNpcs.length, Fixtures.Four);

    const personalityRejections = result.rosterRejections.filter(
      (rejection) => rejection.reason === SceneRoster.RejectionReason.NpcPersonalityBlocked,
    );
    assert.equal(personalityRejections.length, Fixtures.One);
    assert.equal(personalityRejections[Fixtures.Zero].target, Fixtures.NpcHandles.Alric);
  });

  it('falls back from rawName to rawHandle when resolving NPCs in SceneRoster and EncounterNpcRoster', () => {
    const preRoster = buildBaseRoster();
    const preNpcs = buildEncounterNpcs();
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const resolvedRoster = preRoster.resolve(Fixtures.NpcHandles.TobinQuery, {
      rawName: Fixtures.NpcNames.TobinExpanded,
    });
    assert.equal(resolvedRoster.status, SceneRoster.Settings.ResolutionStatus.Matched);
    assert.equal(resolvedRoster.entry.key, Fixtures.NpcHandles.Runner);

    const resolvedDirect = EncounterNpcRoster.findByHandleOrName(
      preNpcs,
      Fixtures.NpcHandles.TobinQuery,
      Fixtures.NpcNames.TobinExpanded,
      { presenceFilter: EncounterNpcRoster.Settings.PresenceFilter.NonActive },
    );
    assert.equal(resolvedDirect.status, EncounterNpcRoster.Settings.ResolutionStatus.Matched);
    assert.equal(resolvedDirect.npc.handle, Fixtures.NpcHandles.Runner);

    const rosterResult = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcReturns: [
          {
            handle: Fixtures.NpcHandles.TobinQuery,
            name: Fixtures.NpcNames.TobinExpanded,
            status: Fixtures.NpcDetails.StatusTobinReturned,
          },
        ],
      },
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.equal(rosterResult.hasActionableRosterRejection, false);
    assert.equal(rosterResult.arrivedEncounterNpcs.length, Fixtures.One);
    assert.equal(rosterResult.arrivedEncounterNpcs[Fixtures.Zero].handle, Fixtures.NpcHandles.Runner);

    const directResult = EncounterNpcRoster.applyPlan({
      preNpcs,
      plan: {
        sceneChanged: false,
        npcReturns: [
          {
            handle: Fixtures.NpcHandles.TobinQuery,
            name: Fixtures.NpcNames.TobinExpanded,
            status: Fixtures.NpcDetails.StatusTobinReturned,
          },
        ],
      },
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.equal(directResult.arrivedNpcs.length, Fixtures.One);
    assert.equal(directResult.arrivedNpcs[Fixtures.Zero].handle, Fixtures.NpcHandles.Runner);
  });

  it('derives arrival eligibility and final transitions from prePresence -> nextPresence across multi-tag turns', () => {
    const preRoster = buildBaseRoster();
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const returnThenRemote = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcReturns: [{ handle: Fixtures.CastSlugs.Dorn }],
        npcRemotes: [{ handle: Fixtures.CastSlugs.Dorn }],
      },
      sceneChanged: true,
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.equal(returnThenRemote.hasActionableRosterRejection, false);
    assert.equal(returnThenRemote.nextPresentIds.includes(Fixtures.CastIds.Dorn), false);
    assert.equal(returnThenRemote.nextRemoteIds.includes(Fixtures.CastIds.Dorn), true);
    assert.deepEqual(returnThenRemote.arrivedCastIds, []);
    assert.deepEqual(returnThenRemote.remoteConnectedCastIds, [Fixtures.CastIds.Dorn]);

    const leaveThenReturn = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcLeaves: [
          { handle: Fixtures.CastSlugs.Seraphina },
          { handle: Fixtures.NpcHandles.Alric },
        ],
        npcReturns: [
          { handle: Fixtures.CastSlugs.Seraphina },
          { handle: Fixtures.NpcHandles.Alric },
        ],
      },
      playerText: Fixtures.PlayerTexts.CheckPack,
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.equal(leaveThenReturn.hasActionableRosterRejection, false);
    assert.deepEqual(leaveThenReturn.rosterRejections, []);
    assert.equal(leaveThenReturn.nextPresentIds.includes(Fixtures.CastIds.Seraphina), true);
    const alricAfterReturn = leaveThenReturn.nextEncounterNpcs.find(
      (npc) => npc.id === Fixtures.NpcIds.Alric,
    );
    assert.equal(alricAfterReturn.presence, EncounterNpcPresence.Active);
    assert.deepEqual(leaveThenReturn.arrivedCastIds, []);
    assert.deepEqual(leaveThenReturn.arrivedEncounterNpcs, []);
    assert.deepEqual(leaveThenReturn.leftCastIds, []);
    assert.deepEqual(leaveThenReturn.leftEncounterNpcs, []);

    const leaveThenReadd = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcLeaves: [{ handle: Fixtures.NpcHandles.Alric }],
        npcAdds: [
          {
            handle: Fixtures.NpcHandles.Alric,
            name: Fixtures.NpcNames.Alric,
            status: Fixtures.NpcDetails.StatusUpdated,
          },
        ],
      },
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.equal(leaveThenReadd.hasActionableRosterRejection, false);
    const alricAfterReadd = leaveThenReadd.nextEncounterNpcs.find(
      (npc) => npc.id === Fixtures.NpcIds.Alric,
    );
    assert.equal(alricAfterReadd.presence, EncounterNpcPresence.Active);
    assert.deepEqual(leaveThenReadd.arrivedEncounterNpcs, []);
    assert.deepEqual(leaveThenReadd.leftEncounterNpcs, []);
  });

  it('supports same-turn add + update + direction, ignores Cast/departed updates, and keeps inputs immutable', () => {
    const rawPreNpcs = buildEncounterNpcs();
    const alricOriginalStatus = rawPreNpcs[Fixtures.Zero].status;
    const preRoster = buildBaseRoster({ preEncounterNpcs: rawPreNpcs });
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const result = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcAdds: [
          {
            handle: Fixtures.NpcHandles.NewClerk,
            name: Fixtures.NpcNames.NewClerk,
          },
        ],
        npcUpdates: [
          {
            handle: Fixtures.NpcHandles.NewClerk,
            status: Fixtures.NpcDetails.StatusClerkUpdated,
          },
          {
            handle: Fixtures.CastSlugs.Seraphina,
            status: Fixtures.NpcDetails.StatusUpdated,
          },
          {
            handle: Fixtures.NpcHandles.Runner,
            status: Fixtures.NpcDetails.StatusUpdated,
          },
        ],
        rawDirections: [
          {
            to: Fixtures.NpcHandles.NewClerk,
            beatGoal: Fixtures.BeatGoals.ClerkBeat,
          },
        ],
      },
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.equal(result.hasActionableRosterRejection, false);
    assert.deepEqual(result.rosterRejections, []);
    const addedClerk = result.nextEncounterNpcs.find(
      (npc) => npc.handle === Fixtures.NpcHandles.NewClerk,
    );
    assert.equal(addedClerk.status, Fixtures.NpcDetails.StatusClerkUpdated);
    assert.equal(result.arrivedEncounterNpcs.length, Fixtures.One);
    assert.equal(result.walkOnDirections.length, Fixtures.One);
    assert.equal(result.walkOnDirections[Fixtures.Zero].handle, Fixtures.NpcHandles.NewClerk);
    assert.equal(result.walkOnDirections[Fixtures.Zero].beatGoal, Fixtures.BeatGoals.ClerkBeat);

    const departedTobin = result.nextEncounterNpcs.find((npc) => npc.id === Fixtures.NpcIds.Tobin);
    assert.equal(departedTobin.presence, EncounterNpcPresence.Departed);
    assert.equal(departedTobin.status, Fixtures.EmptyText);
    assert.equal(preRoster.encounterNpcs.length, Fixtures.Three);
    assert.equal(rawPreNpcs[Fixtures.Zero].status, alricOriginalStatus);
  });
});

describe('SceneRoster.applyPlan arrival guard, player leave invariant, and directions', () => {
  it('blocks unprompted absent Cast arrival on return and remote, and rejects honorific-only mention', () => {
    const preRoster = buildBaseRoster();
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const unpromptedReturn = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcReturns: [{ handle: Fixtures.CastSlugs.Dorn }],
        npcRemotes: [{ handle: Fixtures.CastSlugs.Dorn }],
      },
      playerText: Fixtures.PlayerTexts.HonorificOnly,
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.equal(unpromptedReturn.hasActionableRosterRejection, true);
    assert.equal(unpromptedReturn.rosterRejections.length, Fixtures.Two);
    assert.equal(
      unpromptedReturn.rosterRejections[Fixtures.Zero].reason,
      SceneRoster.RejectionReason.UnpromptedCastArrival,
    );
    assert.equal(
      unpromptedReturn.rosterRejections[Fixtures.One].reason,
      SceneRoster.RejectionReason.UnpromptedCastArrival,
    );
    assert.equal(unpromptedReturn.nextPresentIds.includes(Fixtures.CastIds.Dorn), false);
    assert.equal(unpromptedReturn.nextRemoteIds.includes(Fixtures.CastIds.Dorn), false);
  });

  it('admits an absent cast member on the player\'s own words', () => {
    const admitted = applyDescribedPlan({
      plan: { npcReturns: [{ handle: Fixtures.CastSlugs.Dorn, seen: Fixtures.Described.Seen }] },
    });
    assert.equal(admitted.hasActionableRosterRejection, false);
    assert.equal(admitted.nextPresentIds.includes(Fixtures.CastIds.Dorn), true);
    assert.deepEqual(admitted.describedCastIds, [Fixtures.CastIds.Dorn]);

    const refusals = [
      ...Fixtures.Described.RefusedSeen.map((seen) => ({
        plan: { npcReturns: [{ handle: Fixtures.CastSlugs.Dorn, seen }] },
      })),
      {
        plan: { npcReturns: [{ handle: Fixtures.CastSlugs.Dorn, seen: Fixtures.Described.Seen }] },
        playerText: Fixtures.EmptyText,
      },
      { plan: { npcRemotes: [{ handle: Fixtures.CastSlugs.Dorn, seen: Fixtures.Described.Seen }] } },
      { plan: { npcReturns: [{ handle: Fixtures.CastSlugs.Dorn, seen: Fixtures.One }] } },
    ];
    for (const refusal of refusals) {
      const refused = applyDescribedPlan(refusal);
      assert.equal(
        refused.rosterRejections[Fixtures.Zero].reason,
        SceneRoster.RejectionReason.UnpromptedCastArrival,
        JSON.stringify(refusal),
      );
      assert.equal(refused.nextPresentIds.includes(Fixtures.CastIds.Dorn), false);
      assert.equal(refused.nextRemoteIds.includes(Fixtures.CastIds.Dorn), false);
      assert.deepEqual(refused.describedCastIds, []);
    }
  });

  it('keeps a described arrival under the pacing cap', () => {
    for (const pacing of [SceneRoster.Settings.Pacing.FocusedOne, SceneRoster.Settings.Pacing.NarratorOnly]) {
      const result = applyDescribedPlan({
        plan: {
          npcReturns: [{ handle: Fixtures.CastSlugs.Dorn, seen: Fixtures.Described.Seen }],
          rawDirections: [{ to: Fixtures.CastSlugs.Bram, beatGoal: Fixtures.BeatGoals.BramBeat }],
        },
        pacing,
      });
      assert.deepEqual(
        result.responders.map((responder) => responder.characterId),
        [Fixtures.CastIds.Dorn],
      );
      assert.equal(result.responders[Fixtures.Zero].size, TurnSize.Default);
    }
  });

  it('says how to admit her in the correction', () => {
    const preRoster = buildBaseRoster();
    /**
     * @param {string} reason
     * @param {string} target
     * @returns {string}
     * @throws {TypeError}
     */
    const formatFor = (reason, target) => SceneRoster.formatGateCorrection({
      preRoster,
      rosterRejections: [{ reason, target }],
    });
    const exception = SceneRoster.Settings.GateCorrection.CastArrivalException;
    const { RejectionReason } = SceneRoster;
    assert.equal(formatFor(RejectionReason.UnpromptedCastArrival, Fixtures.CastSlugs.Dorn).endsWith(exception), true);
    assert.equal(formatFor(RejectionReason.AbsentDirection, Fixtures.CastSlugs.Dorn).endsWith(exception), true);
    assert.equal(formatFor(RejectionReason.AbsentDirection, Fixtures.NpcHandles.Runner).includes(exception), false);
    assert.equal(formatFor(RejectionReason.UnknownHandle, Fixtures.CastSlugs.Dorn).includes(exception), false);
  });

  it('admits an absent cast member whose line happens here', () => {
    const writtenDorn = [Fixtures.CastIds.Dorn];
    const herePlan = {
      npcReturns: [{ handle: Fixtures.CastSlugs.Dorn, here: Fixtures.Written.PaddedYes }],
    };
    const admitted = applyDescribedPlan({ plan: herePlan, writtenForCastIds: writtenDorn });
    assert.equal(admitted.hasActionableRosterRejection, false);
    assert.equal(admitted.nextPresentIds.includes(Fixtures.CastIds.Dorn), true);
    assert.deepEqual(admitted.writtenCastIds, writtenDorn);
    assert.deepEqual(admitted.responders, []);

    const alsoSeen = applyDescribedPlan({
      plan: { npcReturns: [{ ...herePlan.npcReturns[Fixtures.Zero], seen: Fixtures.Described.Seen }] },
      writtenForCastIds: writtenDorn,
    });
    assert.deepEqual(alsoSeen.writtenCastIds, writtenDorn);
    assert.deepEqual(alsoSeen.describedCastIds, []);
    assert.deepEqual(alsoSeen.responders, []);

    const refusals = [
      { plan: { npcReturns: [{ handle: Fixtures.CastSlugs.Dorn }] }, writtenForCastIds: writtenDorn },
      {
        plan: { npcReturns: [{ handle: Fixtures.CastSlugs.Dorn, here: Fixtures.Written.No }] },
        writtenForCastIds: writtenDorn,
      },
      { plan: herePlan },
      { plan: herePlan, writtenForCastIds: writtenDorn, inFlashback: true },
      {
        plan: { npcReturns: [{ handle: Fixtures.CastSlugs.Frost, here: Fixtures.Written.PaddedYes }] },
        presentIds: [Fixtures.CastIds.Seraphina, Fixtures.CastIds.Bram],
        writtenForCastIds: [Fixtures.CastIds.Frost],
      },
      {
        plan: { npcReturns: [{ handle: Fixtures.CastSlugs.Seraphina, here: Fixtures.Written.PaddedYes }] },
        writtenForCastIds: [Fixtures.CastIds.Seraphina],
      },
      {
        plan: { ...herePlan, npcRemotes: [{ handle: Fixtures.CastSlugs.Dorn }] },
        playerText: Fixtures.PlayerTexts.MentionSurname,
        writtenForCastIds: writtenDorn,
      },
    ];
    for (const refusal of refusals) {
      assert.deepEqual(applyDescribedPlan(refusal).writtenCastIds, [], JSON.stringify(refusal));
    }

    const oneOfTwo = applyDescribedPlan({
      plan: herePlan,
      presentIds: [Fixtures.CastIds.Frost, Fixtures.CastIds.Bram],
      writtenForCastIds: [Fixtures.CastIds.Dorn, Fixtures.CastIds.Seraphina],
    });
    assert.deepEqual(oneOfTwo.writtenCastIds, writtenDorn);

    const directed = applyDescribedPlan({
      plan: {
        ...herePlan,
        rawDirections: [{ to: Fixtures.CastSlugs.Dorn, beatGoal: Fixtures.BeatGoals.DornBeat }],
      },
      writtenForCastIds: writtenDorn,
    });
    assert.deepEqual(directed.responders.map((responder) => responder.characterId), writtenDorn);

    for (const badOptions of Fixtures.Written.BadOptions) {
      assert.throws(() => applyDescribedPlan({ plan: herePlan, ...badOptions }), TypeError, JSON.stringify(badOptions));
    }
  });

  it('merges a walk-on into an absent cast member', () => {
    const plan = {
      npcMerges: [{ handle: Fixtures.NpcHandles.Alric, into: Fixtures.CastSlugs.Dorn }],
      npcReturns: [
        { handle: Fixtures.CastSlugs.Dorn, here: Fixtures.Written.PaddedYes, seen: Fixtures.Described.Seen },
      ],
      npcLeaves: [{ handle: Fixtures.NpcHandles.Alric }],
    };
    const merged = applyDescribedPlan({ plan, writtenForCastIds: [Fixtures.CastIds.Dorn] });
    const entry = alricAfter(merged);

    assert.deepEqual(rejectionPairs(merged), []);
    assert.deepEqual(
      [entry.presence, entry.active, entry.leftTurnSeq, entry.updatedAt, entry.mergedIntoCharacterId],
      [EncounterNpcPresence.Departed, false, Fixtures.TurnSeq, Fixtures.NowIso, Fixtures.CastIds.Dorn],
    );
    assert.deepEqual(merged.mergedWalkOns, [
      { handle: Fixtures.NpcHandles.Alric, characterId: Fixtures.CastIds.Dorn },
    ]);
    assert.equal(merged.nextPresentIds.includes(Fixtures.CastIds.Dorn), true);
    assert.deepEqual(merged.writtenCastIds, [Fixtures.CastIds.Dorn]);
    assert.deepEqual(merged.describedCastIds, []);
    assert.deepEqual(merged.leftEncounterNpcs, []);
    assert.deepEqual(merged.responders, []);

    const directed = applyDescribedPlan({
      plan: { ...plan, rawDirections: [{ to: Fixtures.NpcHandles.Alric, beatGoal: Fixtures.BeatGoals.DornBeat }] },
    });
    assert.deepEqual(directed.responders.map((responder) => responder.characterId), [Fixtures.CastIds.Dorn]);
  });

  it('resolves a merged handle to the cast member', () => {
    const preEncounterNpcs = buildMergedNpcs(Fixtures.CastIds.Dorn);
    const withDorn = buildBaseRoster({
      presentIds: [Fixtures.CastIds.Frost, Fixtures.CastIds.Bram, Fixtures.CastIds.Dorn],
      preEncounterNpcs,
    });
    const withoutDorn = buildBaseRoster({ preEncounterNpcs });

    for (const to of [Fixtures.NpcHandles.Alric, Fixtures.NpcNames.Alric]) {
      const directed = applyDescribedPlan({
        preRoster: withDorn,
        plan: {
          rawDirections: [
            { to, beatGoal: Fixtures.BeatGoals.DornBeat },
            { to: Fixtures.CastSlugs.Bram, reacting: to, beatGoal: Fixtures.BeatGoals.BramBeat },
          ],
        },
        pacing: SceneRoster.Settings.Pacing.GroupBanter,
      });
      assert.deepEqual(rejectionPairs(directed), [], to);
      assert.deepEqual(
        directed.responders.map((responder) => [responder.characterId, responder.reacting]),
        [
          [Fixtures.CastIds.Dorn, SceneRoster.Settings.ReactingPlayer],
          [Fixtures.CastIds.Bram, Fixtures.CastSlugs.Dorn],
        ],
      );
      assert.deepEqual(directed.walkOnDirections, []);
    }

    const updated = applyDescribedPlan({
      preRoster: withDorn,
      plan: { npcUpdates: [{ handle: Fixtures.NpcHandles.Alric, status: Fixtures.NpcDetails.StatusUpdated }] },
    });
    assert.deepEqual(rejectionPairs(updated), []);
    assert.equal(alricAfter(updated).status, Fixtures.NpcDetails.StatusAlric);

    const left = applyDescribedPlan({
      preRoster: withDorn,
      plan: { npcLeaves: [{ handle: Fixtures.NpcHandles.Alric }] },
    });
    assert.deepEqual(left.leftCastIds, [Fixtures.CastIds.Dorn]);
    assert.deepEqual(left.leftEncounterNpcs, []);

    const remote = applyDescribedPlan({
      preRoster: withDorn,
      plan: { npcRemotes: [{ handle: Fixtures.NpcHandles.Alric }] },
    });
    assert.equal(remote.nextRemoteIds.includes(Fixtures.CastIds.Dorn), true);

    const returned = applyDescribedPlan({
      preRoster: withoutDorn,
      plan: { npcReturns: [{ handle: Fixtures.NpcHandles.Alric, here: Fixtures.Written.PaddedYes }] },
      writtenForCastIds: [Fixtures.CastIds.Dorn],
    });
    assert.deepEqual(returned.writtenCastIds, [Fixtures.CastIds.Dorn]);
    assert.equal(alricAfter(returned).presence, EncounterNpcPresence.Departed);

    const archived = applyDescribedPlan({
      preRoster: buildBaseRoster({ preEncounterNpcs: buildMergedNpcs(Fixtures.CastIds.Archived) }),
      plan: { rawDirections: [{ to: Fixtures.NpcHandles.Alric, beatGoal: Fixtures.BeatGoals.AlricBeat }] },
    });
    assert.deepEqual(rejectionPairs(archived), [
      [SceneRoster.RejectionReason.UnknownHandle, Fixtures.NpcHandles.Alric],
    ]);
  });

  it('refuses a bad merge', () => {
    const { RejectionReason } = SceneRoster;
    const alric = Fixtures.NpcHandles.Alric;
    const intoDorn = { handle: alric, into: Fixtures.CastSlugs.Dorn };
    const refusals = [
      {
        options: { plan: { npcMerges: [{ handle: alric, into: Fixtures.CastSlugs.Bram }] } },
        expected: [[RejectionReason.MergeCastUnavailable, Fixtures.CastSlugs.Bram]],
      },
      {
        options: {
          preRoster: buildBaseRoster({ remoteIds: [Fixtures.CastIds.Dorn] }),
          plan: { npcMerges: [intoDorn] },
        },
        expected: [[RejectionReason.MergeCastUnavailable, Fixtures.CastSlugs.Dorn]],
      },
      {
        options: {
          presentIds: [Fixtures.CastIds.Bram],
          plan: { npcMerges: [{ handle: alric, into: Fixtures.CastSlugs.Frost }] },
        },
        expected: [[RejectionReason.MergeCastUnavailable, Fixtures.CastSlugs.Frost]],
      },
      {
        options: {
          preRoster: buildBaseRoster({
            preEncounterNpcs: buildNpcsWithSecondWalkOn(Fixtures.Merge.SecondWalkOnName),
          }),
          plan: { npcMerges: [intoDorn, { ...intoDorn, handle: Fixtures.Merge.SecondWalkOnHandle }] },
        },
        expected: [[RejectionReason.MergeCastUnavailable, Fixtures.CastSlugs.Dorn]],
      },
      ...[Fixtures.NpcHandles.Scout, Fixtures.NpcHandles.Runner, Fixtures.NpcHandles.UnknownHandle].map((handle) => ({
        options: { plan: { npcMerges: [{ ...intoDorn, handle }] } },
        expected: [[RejectionReason.MergeUnknownWalkOn, handle]],
      })),
    ];
    for (const { options, expected } of refusals) {
      const refused = applyDescribedPlan(options);
      assert.deepEqual(rejectionPairs(refused), expected);
      assert.equal(refused.hasActionableRosterRejection, true);
      const correction = SceneRoster.formatGateCorrection({
        preRoster: buildBaseRoster(),
        rosterRejections: refused.rosterRejections,
      });
      assert.equal(correction.includes(Fixtures.Merge.Correction), true);
    }

    const repeated = applyDescribedPlan({ plan: { npcMerges: [intoDorn, intoDorn] } });
    assert.deepEqual(rejectionPairs(repeated), []);
    assert.equal(repeated.mergedWalkOns.length, Fixtures.One);

    const two = applyDescribedPlan({
      preRoster: buildBaseRoster({
        presentIds: [Fixtures.CastIds.Frost],
        preEncounterNpcs: buildNpcsWithSecondWalkOn(Fixtures.Merge.SecondWalkOnName),
      }),
      plan: {
        npcMerges: [intoDorn, { handle: Fixtures.Merge.SecondWalkOnHandle, into: Fixtures.CastSlugs.Bram }],
      },
    });
    assert.deepEqual(rejectionPairs(two), []);
    assert.deepEqual(two.writtenCastIds, [Fixtures.CastIds.Dorn, Fixtures.CastIds.Bram]);
    assert.deepEqual(
      two.mergedWalkOns.map((merge) => merge.handle),
      [Fixtures.NpcHandles.Alric, Fixtures.Merge.SecondWalkOnHandle],
    );
  });

  it('never adds a merged walk-on again', () => {
    const npcAdds = [{ handle: Fixtures.NpcHandles.Alric }, { name: Fixtures.NpcNames.Alric }];
    const merging = applyDescribedPlan({
      plan: { npcMerges: [{ handle: Fixtures.NpcHandles.Alric, into: Fixtures.CastSlugs.Dorn }], npcAdds },
    });
    const later = applyDescribedPlan({
      preRoster: buildBaseRoster({
        presentIds: merging.nextPresentIds,
        preEncounterNpcs: merging.nextEncounterNpcs,
      }),
      plan: { npcAdds },
    });
    for (const result of [merging, later]) {
      assert.deepEqual(rejectionPairs(result), npcAdds.map(
        () => [SceneRoster.RejectionReason.CastCollisionAdd, Fixtures.CastSlugs.Dorn],
      ));
      assert.equal(result.nextEncounterNpcs.length, buildEncounterNpcs().length);
    }

    const sparedAdds = [
      { walkOnName: Fixtures.NpcNames.Alric, npcAdd: { name: Fixtures.NpcNames.Alric } },
      {
        walkOnName: Fixtures.Merge.SecondWalkOnName,
        npcAdd: { handle: Fixtures.Merge.SecondWalkOnHandle, name: Fixtures.NpcNames.Alric },
      },
    ];
    for (const { walkOnName, npcAdd } of sparedAdds) {
      const spared = applyDescribedPlan({
        preRoster: buildBaseRoster({ preEncounterNpcs: buildNpcsWithSecondWalkOn(walkOnName) }),
        plan: {
          npcMerges: [{ handle: Fixtures.NpcHandles.Alric, into: Fixtures.CastSlugs.Dorn }],
          npcAdds: [npcAdd],
        },
      });
      assert.equal(spared.hasActionableRosterRejection, false, walkOnName);
      assert.equal(spared.nextEncounterNpcs.length, buildEncounterNpcs().length + Fixtures.One, walkOnName);
    }

    const sharedName = Fixtures.Merge.HandleSlugName;
    const sharedNameNpcs = buildNpcsWithSecondWalkOn(sharedName).map(
      (npc) => (npc.id === Fixtures.NpcIds.Alric ? { ...npc, name: sharedName } : npc),
    );
    /**
     * @param {object} npcAdd
     * @returns {ReturnType<typeof applyDescribedPlan>}
     * @throws {TypeError | RangeError}
     */
    const mergeAndAdd = (npcAdd) => applyDescribedPlan({
      preRoster: buildBaseRoster({ preEncounterNpcs: sharedNameNpcs }),
      plan: {
        npcMerges: [{ handle: Fixtures.NpcHandles.Alric, into: Fixtures.CastSlugs.Dorn }],
        npcAdds: [npcAdd],
      },
    });
    for (const npcAdd of [{ name: sharedName }, { handle: Fixtures.NpcHandles.UnknownHandle, name: sharedName }]) {
      const joined = mergeAndAdd(npcAdd);
      const merged = alricAfter(joined);
      assert.deepEqual(rejectionPairs(joined), []);
      assert.equal(joined.nextEncounterNpcs.length, sharedNameNpcs.length);
      assert.deepEqual(
        [merged.presence, merged.active, merged.mergedIntoCharacterId],
        [EncounterNpcPresence.Departed, false, Fixtures.CastIds.Dorn],
      );
    }
    for (const npcAdd of [{ handle: Fixtures.NpcHandles.Alric }, { handle: Fixtures.NpcHandles.Alric, name: sharedName }]) {
      assert.deepEqual(rejectionPairs(mergeAndAdd(npcAdd)), [
        [SceneRoster.RejectionReason.CastCollisionAdd, Fixtures.CastSlugs.Dorn],
      ]);
    }
  });

  it('ignores a merge in Solo and in a flashback', () => {
    for (const options of [{ isSolo: true }, { inFlashback: true }]) {
      const ignored = applyDescribedPlan({
        plan: { npcMerges: [{ handle: Fixtures.NpcHandles.Alric, into: Fixtures.CastSlugs.Dorn }] },
        ...options,
      });
      assert.deepEqual(ignored.mergedWalkOns, []);
      assert.deepEqual(rejectionPairs(ignored), []);
      assert.equal(alricAfter(ignored).presence, EncounterNpcPresence.Active);
    }
  });

  it('allows absent Cast arrival when prompted by mention, OOC nudge, sceneChanged, encounterAccepted, or Encounter mode', () => {
    const preRoster = buildBaseRoster();
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const unlockingCases = [
      { playerText: Fixtures.PlayerTexts.MentionSurname, mode: TurnMode.Normal },
      { playerText: Fixtures.PlayerTexts.MentionSlug, mode: TurnMode.Normal },
      { playerText: Fixtures.PlayerTexts.MentionFirstName, mode: TurnMode.Normal },
      { oocNudge: Fixtures.OocNudge, mode: TurnMode.Normal },
      { sceneChanged: true, mode: TurnMode.Normal },
      { encounterAccepted: true, mode: TurnMode.Normal },
      { mode: TurnMode.Encounter },
    ];

    for (const unlockOptions of unlockingCases) {
      const returnResult = SceneRoster.applyPlan({
        preRoster,
        plan: { npcReturns: [{ handle: Fixtures.CastSlugs.Dorn }] },
        playerChar,
        sceneNumber: Fixtures.SceneNumber,
        turnSeq: Fixtures.TurnSeq,
        nowIso: Fixtures.NowIso,
        ...unlockOptions,
      });
      assert.equal(returnResult.hasActionableRosterRejection, false);
      assert.equal(returnResult.nextPresentIds.includes(Fixtures.CastIds.Dorn), true);
      assert.deepEqual(returnResult.arrivedCastIds, [Fixtures.CastIds.Dorn]);

      const remoteResult = SceneRoster.applyPlan({
        preRoster,
        plan: { npcRemotes: [{ handle: Fixtures.CastSlugs.Dorn }] },
        playerChar,
        sceneNumber: Fixtures.SceneNumber,
        turnSeq: Fixtures.TurnSeq,
        nowIso: Fixtures.NowIso,
        ...unlockOptions,
      });
      assert.equal(remoteResult.hasActionableRosterRejection, false);
      assert.equal(remoteResult.nextRemoteIds.includes(Fixtures.CastIds.Dorn), true);
      assert.deepEqual(remoteResult.remoteConnectedCastIds, [Fixtures.CastIds.Dorn]);
    }
  });

  it('keeps a direction\'s size and defaults a made-up one', () => {
    const rosterResult = SceneRoster.applyPlan({
      preRoster: buildBaseRoster(),
      plan: {
        rawDirections: [
          {
            to: Fixtures.CastSlugs.Seraphina,
            beatGoal: Fixtures.BeatGoals.SeraphinaBeat,
            size: TurnSize.Answer,
          },
          {
            to: Fixtures.NpcHandles.Alric,
            beatGoal: Fixtures.BeatGoals.AlricBeat,
            size: TurnSize.Scene,
          },
        ],
      },
      mode: TurnMode.Normal,
      playerChar: buildCastCharacters()[Fixtures.Zero],
      addressedCastIds: [Fixtures.CastIds.Bram],
      pacing: SceneRoster.Settings.Pacing.GroupBanter,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.deepEqual(
      rosterResult.responders.map((responder) => [responder.characterId, responder.size]),
      [
        [Fixtures.CastIds.Seraphina, TurnSize.Answer],
        [Fixtures.CastIds.Bram, TurnSize.Default],
      ],
    );
    assert.equal(rosterResult.walkOnDirections.length, Fixtures.One);
    assert.equal(Object.hasOwn(rosterResult.walkOnDirections[Fixtures.Zero], Fixtures.SizeKey), false);
  });

  it('rejects player leave during PlayerInScene and allows it during NarratorDirection cut-away', () => {
    const preRoster = buildBaseRoster();
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const blockedLeave = SceneRoster.applyPlan({
      preRoster,
      plan: { npcLeaves: [{ handle: Fixtures.CastSlugs.Frost }] },
      mode: TurnMode.Normal,
      playerChar,
      userInputKind: SceneRoster.Settings.InputKind.PlayerInScene,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.equal(blockedLeave.hasActionableRosterRejection, true);
    assert.equal(
      blockedLeave.rosterRejections[Fixtures.Zero].reason,
      SceneRoster.RejectionReason.PlayerLeaveInScene,
    );
    assert.equal(blockedLeave.nextPresentIds.includes(Fixtures.CastIds.Frost), true);

    const allowedCutaway = SceneRoster.applyPlan({
      preRoster,
      plan: { npcLeaves: [{ handle: Fixtures.CastSlugs.Frost }] },
      mode: TurnMode.Narrator,
      playerChar,
      userInputKind: SceneRoster.Settings.InputKind.NarratorDirection,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.equal(allowedCutaway.hasActionableRosterRejection, false);
    assert.equal(allowedCutaway.nextPresentIds.includes(Fixtures.CastIds.Frost), false);
    assert.deepEqual(allowedCutaway.leftCastIds, [Fixtures.CastIds.Frost]);

    const frostAbsentRoster = buildBaseRoster({
      presentIds: [Fixtures.CastIds.Seraphina, Fixtures.CastIds.Bram],
    });
    const restoredPlayer = SceneRoster.applyPlan({
      preRoster: frostAbsentRoster,
      plan: {},
      mode: TurnMode.Normal,
      playerChar,
      userInputKind: SceneRoster.Settings.InputKind.PlayerInScene,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.equal(restoredPlayer.hasActionableRosterRejection, false);
    assert.deepEqual(restoredPlayer.nextPresentIds, [
      Fixtures.CastIds.Seraphina,
      Fixtures.CastIds.Bram,
      Fixtures.CastIds.Frost,
    ]);
    assert.deepEqual(restoredPlayer.arrivedCastIds, [Fixtures.CastIds.Frost]);
  });

  it('routes Cast and Walk-on directions, enforces maxResponders on Cast only, and sanitizes reacting', () => {
    const preRoster = buildBaseRoster();
    const playerChar = buildCastCharacters()[Fixtures.Zero];

    const result = SceneRoster.applyPlan({
      preRoster,
      plan: {
        rawDirections: [
          {
            to: Fixtures.CastSlugs.Seraphina,
            beatGoal: Fixtures.BeatGoals.SeraphinaBeat,
            reacting: Fixtures.NpcHandles.Alric,
          },
          {
            to: Fixtures.CastSlugs.Bram,
            beatGoal: Fixtures.BeatGoals.BramBeat,
            reacting: Fixtures.CastSlugs.Bram,
          },
          {
            to: Fixtures.NpcHandles.Alric,
            beatGoal: Fixtures.BeatGoals.AlricBeat,
            reacting: Fixtures.CastSlugs.Dorn,
          },
          {
            to: Fixtures.NpcHandles.Scout,
            beatGoal: Fixtures.BeatGoals.AlricBeat,
            reacting: Fixtures.CastSlugs.Frost,
          },
          {
            to: Fixtures.CastSlugs.Dorn,
            beatGoal: Fixtures.BeatGoals.DornBeat,
            reacting: Fixtures.NpcHandles.UnknownHandle,
          },
          {
            to: Fixtures.CastSlugs.Frost,
            beatGoal: Fixtures.BeatGoals.FrostBeat,
            reacting: SceneRoster.Settings.ReactingPlayer,
          },
        ],
      },
      mode: TurnMode.Normal,
      playerChar,
      maxResponders: Fixtures.One,
      pacing: SceneRoster.Settings.Pacing.GroupBanter,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });

    assert.equal(result.responders.length, Fixtures.One);
    assert.equal(result.responders[Fixtures.Zero].slug, Fixtures.CastSlugs.Seraphina);
    assert.equal(result.responders[Fixtures.Zero].reacting, Fixtures.NpcHandles.Alric);

    assert.equal(result.walkOnDirections.length, Fixtures.Two);
    assert.equal(result.walkOnDirections[Fixtures.Zero].handle, Fixtures.NpcHandles.Alric);
    assert.equal(
      result.walkOnDirections[Fixtures.Zero].reacting,
      SceneRoster.Settings.ReactingPlayer,
    );
    assert.equal(result.walkOnDirections[Fixtures.One].handle, Fixtures.NpcHandles.Scout);
    assert.equal(
      result.walkOnDirections[Fixtures.One].reacting,
      SceneRoster.Settings.ReactingPlayer,
    );

    const reasons = result.rosterRejections.map((rejection) => rejection.reason);
    assert.deepEqual(reasons, [
      SceneRoster.RejectionReason.AbsentDirection,
      SceneRoster.RejectionReason.PlayerDirected,
    ]);
    assert.equal(result.hasActionableRosterRejection, true);

    const playerOnlyDirection = SceneRoster.applyPlan({
      preRoster,
      plan: {
        rawDirections: [
          {
            to: Fixtures.CastSlugs.Frost,
            beatGoal: Fixtures.BeatGoals.FrostBeat,
          },
        ],
      },
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.equal(playerOnlyDirection.rosterRejections.length, Fixtures.One);
    assert.equal(
      playerOnlyDirection.rosterRejections[Fixtures.Zero].reason,
      SceneRoster.RejectionReason.PlayerDirected,
    );
    assert.equal(playerOnlyDirection.hasActionableRosterRejection, false);

    const narratorOnlyResult = SceneRoster.applyPlan({
      preRoster,
      plan: {
        rawDirections: [
          {
            to: Fixtures.CastSlugs.Seraphina,
            beatGoal: Fixtures.BeatGoals.SeraphinaBeat,
          },
          {
            to: Fixtures.NpcHandles.Alric,
            beatGoal: Fixtures.BeatGoals.AlricBeat,
          },
          {
            to: Fixtures.NpcHandles.UnknownHandle,
            beatGoal: Fixtures.BeatGoals.AlricBeat,
          },
        ],
      },
      mode: TurnMode.Narrator,
      playerChar,
      pacing: SceneRoster.Settings.Pacing.NarratorOnly,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.deepEqual(narratorOnlyResult.responders, []);
    assert.equal(narratorOnlyResult.walkOnDirections.length, Fixtures.One);
    assert.equal(narratorOnlyResult.walkOnDirections[Fixtures.Zero].handle, Fixtures.NpcHandles.Alric);
    assert.equal(narratorOnlyResult.effectiveResponderCap, Fixtures.Zero);
    assert.equal(narratorOnlyResult.rosterRejections.length, Fixtures.One);
    assert.equal(
      narratorOnlyResult.rosterRejections[Fixtures.Zero].reason,
      SceneRoster.RejectionReason.UnknownHandle,
    );

    const soloRoster = buildBaseRoster({ isSolo: true });
    const soloResult = SceneRoster.applyPlan({
      preRoster: soloRoster,
      plan: {
        rawDirections: [
          {
            to: Fixtures.NpcHandles.Alric,
            beatGoal: Fixtures.BeatGoals.AlricBeat,
          },
          {
            to: Fixtures.NpcHandles.UnknownHandle,
            beatGoal: Fixtures.BeatGoals.AlricBeat,
          },
        ],
      },
      mode: TurnMode.Normal,
      playerChar,
      isSolo: true,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.deepEqual(soloResult.responders, []);
    assert.deepEqual(soloResult.walkOnDirections, []);
    assert.deepEqual(soloResult.rosterRejections, []);

    const dedupeResult = SceneRoster.applyPlan({
      preRoster,
      plan: {
        rawDirections: [
          { to: Fixtures.CastSlugs.Seraphina, beatGoal: Fixtures.BeatGoals.SeraphinaBeat },
          { to: Fixtures.CastAliases.SeraphinaShort, beatGoal: Fixtures.BeatGoals.BramBeat },
          { to: Fixtures.NpcHandles.Alric, beatGoal: Fixtures.BeatGoals.AlricBeat },
          { to: Fixtures.NpcNames.Alric, beatGoal: Fixtures.BeatGoals.ClerkBeat },
        ],
      },
      mode: TurnMode.Normal,
      playerChar,
      sceneNumber: Fixtures.SceneNumber,
      turnSeq: Fixtures.TurnSeq,
      nowIso: Fixtures.NowIso,
    });
    assert.equal(dedupeResult.responders.length, Fixtures.One);
    assert.equal(dedupeResult.responders[Fixtures.Zero].beatGoal, Fixtures.BeatGoals.SeraphinaBeat);
    assert.equal(dedupeResult.walkOnDirections.length, Fixtures.One);
    assert.equal(dedupeResult.walkOnDirections[Fixtures.Zero].beatGoal, Fixtures.BeatGoals.AlricBeat);
  });
});

describe('SceneRoster.resolveOffscreenNotes, formatForDirector, formatGateCorrection, and validation', () => {
  it('preserves notes for absent Cast, clears for present Cast, and blocks prototype keys', () => {
    const characters = buildCastCharacters();
    const poisonedPreNotes = JSON.parse(
      `{"${Fixtures.CastSlugs.Dorn}":"${Fixtures.OffscreenNotes.DornPrior}","${Fixtures.CastSlugs.Bram}":"${Fixtures.OffscreenNotes.BramPrior}","${Fixtures.OffscreenNotes.ProtoKey}":"${Fixtures.OffscreenNotes.PollutedValue}","${Fixtures.OffscreenNotes.ConstructorKey}":"${Fixtures.OffscreenNotes.PollutedValue}","${Fixtures.OffscreenNotes.PrototypeKey}":"${Fixtures.OffscreenNotes.PollutedValue}"}`,
    );

    const resolved = SceneRoster.resolveOffscreenNotes({
      preOffscreenNotes: poisonedPreNotes,
      rawOffscreenOps: [
        { to: Fixtures.CastSlugs.Bram, body: Fixtures.OffscreenNotes.BramUpdated },
        { to: Fixtures.CastSlugs.Frost, body: Fixtures.OffscreenNotes.FrostCutaway },
        { to: Fixtures.OffscreenNotes.ProtoKey, body: Fixtures.OffscreenNotes.PollutedValue },
        { to: Fixtures.OffscreenNotes.ConstructorKey, body: Fixtures.OffscreenNotes.PollutedValue },
      ],
      nextPresentIds: [Fixtures.CastIds.Frost, Fixtures.CastIds.Seraphina],
      nonArchivedChars: characters,
    });

    assert.equal(resolved[Fixtures.CastSlugs.Dorn], Fixtures.OffscreenNotes.DornPrior);
    assert.equal(resolved[Fixtures.CastSlugs.Bram], Fixtures.OffscreenNotes.BramUpdated);
    assert.equal(resolved[Fixtures.CastSlugs.Frost], undefined);
    assert.equal(
      Object.prototype.hasOwnProperty.call(resolved, Fixtures.OffscreenNotes.ProtoKey),
      false,
    );
    assert.equal(
      Object.prototype.hasOwnProperty.call(resolved, Fixtures.OffscreenNotes.ConstructorKey),
      false,
    );
    assert.equal(
      Object.prototype.hasOwnProperty.call(resolved, Fixtures.OffscreenNotes.PrototypeKey),
      false,
    );
    assert.equal(resolved.constructor, Object);

    const deleted = SceneRoster.resolveOffscreenNotes({
      preOffscreenNotes: resolved,
      rawOffscreenOps: [
        { to: Fixtures.CastSlugs.Dorn, body: Fixtures.EmptyText },
      ],
      nextPresentIds: [Fixtures.CastIds.Frost],
      nonArchivedChars: characters,
    });
    assert.equal(deleted[Fixtures.CastSlugs.Dorn], undefined);
    assert.equal(deleted[Fixtures.CastSlugs.Bram], Fixtures.OffscreenNotes.BramUpdated);
  });

  it('formats <scene_roster> with Present before Remote, handles empty Solo, and respects tight RequestBudget', () => {
    const roster = buildBaseRoster();
    const generousBudget = RequestBudget.create({
      contextLength: Fixtures.GenerousContext,
      replyReserve: Fixtures.ReplyReserve,
      charsPerToken: Fixtures.CharsPerToken,
    });

    const fullFormatted = roster.formatForDirector({
      budget: generousBudget,
      usedTokens: Fixtures.Zero,
      isSolo: false,
    });
    assert.equal(fullFormatted.text.includes(SceneRoster.Settings.OpenTag), true);
    assert.equal(fullFormatted.text.includes(SceneRoster.Settings.CloseTag), true);
    assert.deepEqual(fullFormatted.includedNpcHandles, [
      Fixtures.NpcHandles.Alric,
      Fixtures.NpcHandles.Scout,
    ]);
    assert.equal(
      fullFormatted.text.indexOf(Fixtures.NpcHandles.Alric) <
        fullFormatted.text.indexOf(SceneRoster.Settings.RemoteHeading),
      true,
    );
    assert.equal(
      fullFormatted.text.includes(Fixtures.NpcDetails.WantsAlric),
      true,
    );
    assert.equal(
      fullFormatted.text.includes(Fixtures.NpcDetails.LimitAlric),
      true,
    );

    const expectedAlricDetail = EncounterNpcRoster.formatNpcDetailLine(
      buildEncounterNpcs()[Fixtures.Zero],
      { includePrivatePersonality: true },
    );
    assert.equal(
      fullFormatted.text.includes(
        `${SceneRoster.Settings.NpcPrefix}${Fixtures.NpcHandles.Alric}${SceneRoster.Settings.KeyCloseBracket}${expectedAlricDetail}`,
      ),
      true,
    );

    const tightBudget = RequestBudget.create({
      contextLength: Fixtures.TightContext,
      replyReserve: Fixtures.ReplyReserve,
      charsPerToken: Fixtures.CharsPerToken,
    });
    const tightFormatted = roster.formatForDirector({
      budget: tightBudget,
      usedTokens: Fixtures.Zero,
      isSolo: false,
    });
    assert.equal(tightFormatted.tokens <= tightBudget.limitTokens, true);
    assert.deepEqual(tightFormatted.includedNpcHandles, [Fixtures.NpcHandles.Alric]);

    const veryTightBudget = RequestBudget.create({
      contextLength: Fixtures.VeryTightContext,
      replyReserve: Fixtures.ReplyReserve,
      charsPerToken: Fixtures.CharsPerToken,
    });
    const shellOnly = roster.formatForDirector({
      budget: veryTightBudget,
      usedTokens: Fixtures.Zero,
      isSolo: false,
    });
    assert.equal(shellOnly.text, shellOnly.mandatoryText);
    assert.deepEqual(shellOnly.includedNpcHandles, []);

    const emptySoloRoster = SceneRoster.fromState({
      characters: [],
      playerCharacterId: null,
      preState: { presentIds: [], remoteIds: [] },
      preEncounterNpcs: [],
      isSolo: true,
    });
    const soloFormatted = emptySoloRoster.formatForDirector({
      budget: generousBudget,
      usedTokens: Fixtures.Zero,
      isSolo: true,
    });
    assert.equal(
      soloFormatted.text,
      [
        SceneRoster.Settings.OpenTag,
        SceneRoster.Settings.PresentHeading,
        SceneRoster.Settings.NoneLine,
        SceneRoster.Settings.RemoteHeading,
        SceneRoster.Settings.NoneLine,
        SceneRoster.Settings.CloseTag,
      ].join(SceneRoster.Settings.LineSeparator),
    );

    const threeActiveNpcs = [
      {
        id: Fixtures.NpcIds.OldGuard,
        handle: Fixtures.NpcHandles.OldGuard,
        name: Fixtures.NpcNames.OldGuard,
        status: Fixtures.NpcDetails.StatusOldGuard,
        presence: EncounterNpcPresence.Active,
        active: true,
        introducedTurnSeq: Fixtures.One,
      },
      {
        id: Fixtures.NpcIds.MidGuard,
        handle: Fixtures.NpcHandles.MidGuard,
        name: Fixtures.NpcNames.MidGuard,
        status: Fixtures.NpcDetails.StatusMidGuard,
        presence: EncounterNpcPresence.Active,
        active: true,
        introducedTurnSeq: Fixtures.Four,
      },
      {
        id: Fixtures.NpcIds.NewGuard,
        handle: Fixtures.NpcHandles.NewGuard,
        name: Fixtures.NpcNames.NewGuard,
        status: Fixtures.NpcDetails.StatusNewGuard,
        presence: EncounterNpcPresence.Active,
        active: true,
        introducedTurnSeq: Fixtures.Nine,
      },
    ];
    const newestFirstRoster = SceneRoster.fromState({
      characters: [],
      playerCharacterId: null,
      preState: { presentIds: [], remoteIds: [] },
      preEncounterNpcs: threeActiveNpcs,
      isSolo: true,
    });
    const newestFirstBudget = RequestBudget.create({
      contextLength: Fixtures.NewestFirstContext,
      replyReserve: Fixtures.ReplyReserve,
      charsPerToken: Fixtures.CharsPerToken,
    });
    const newestFirstFormatted = newestFirstRoster.formatForDirector({
      budget: newestFirstBudget,
      usedTokens: Fixtures.Zero,
      isSolo: true,
    });
    assert.equal(newestFirstFormatted.tokens <= newestFirstBudget.limitTokens, true);
    assert.deepEqual(newestFirstFormatted.includedNpcHandles, [
      Fixtures.NpcHandles.MidGuard,
      Fixtures.NpcHandles.NewGuard,
    ]);
  });

  it('formats deterministic gate correction listing actionable rejections and authoritative roster keys', () => {
    const preRoster = buildBaseRoster();
    const correction = SceneRoster.formatGateCorrection({
      preRoster,
      rosterRejections: [
        {
          kind: SceneRoster.RejectionKind,
          reason: SceneRoster.RejectionReason.UnknownHandle,
          target: Fixtures.NpcHandles.TobinQuery,
        },
        {
          kind: SceneRoster.RejectionKind,
          reason: SceneRoster.RejectionReason.AbsentDirection,
          target: Fixtures.CastSlugs.Dorn,
        },
        {
          kind: SceneRoster.RejectionKind,
          reason: SceneRoster.RejectionReason.PlayerDirected,
          target: Fixtures.CastSlugs.Frost,
        },
      ],
    });

    assert.equal(correction.includes(SceneRoster.RejectionReason.UnknownHandle), true);
    assert.equal(correction.includes(SceneRoster.RejectionReason.AbsentDirection), true);
    assert.equal(correction.includes(SceneRoster.RejectionReason.PlayerDirected), false);
    assert.equal(correction.includes(Fixtures.NpcHandles.Runner), true);
    assert.equal(correction.includes(Fixtures.NpcNames.Tobin), true);

    const noActionable = SceneRoster.formatGateCorrection({
      preRoster,
      rosterRejections: [
        {
          kind: SceneRoster.RejectionKind,
          reason: SceneRoster.RejectionReason.PlayerDirected,
          target: Fixtures.CastSlugs.Frost,
        },
      ],
    });
    assert.equal(noActionable, Fixtures.EmptyText);
  });

  it('throws TypeError or RangeError on invalid inputs across public entry points', () => {
    const preRoster = buildBaseRoster();

    assert.throws(() => SceneRoster.fromState(Fixtures.InvalidValues.NotAnObject), TypeError);
    assert.throws(
      () => SceneRoster.fromState({ preState: Fixtures.InvalidValues.NotAnObject }),
      TypeError,
    );
    assert.throws(
      () => preRoster.resolve(Fixtures.CastSlugs.Frost, {
        allowedKinds: [Fixtures.InvalidValues.AllowedKind],
      }),
      RangeError,
    );
    assert.throws(
      () => SceneRoster.applyPlan({
        preRoster: Fixtures.InvalidValues.NotAnObject,
        plan: {},
        mode: TurnMode.Normal,
        sceneNumber: Fixtures.One,
      }),
      TypeError,
    );
    assert.throws(
      () => SceneRoster.applyPlan({
        preRoster,
        plan: Fixtures.InvalidValues.NotAnObject,
        mode: TurnMode.Normal,
        sceneNumber: Fixtures.One,
      }),
      TypeError,
    );
    assert.throws(
      () => SceneRoster.applyPlan({
        preRoster,
        plan: {},
        mode: Fixtures.InvalidValues.Mode,
        sceneNumber: Fixtures.One,
      }),
      RangeError,
    );
    assert.throws(
      () => SceneRoster.applyPlan({
        preRoster,
        plan: {},
        mode: TurnMode.Normal,
        userInputKind: Fixtures.InvalidValues.InputKind,
        sceneNumber: Fixtures.One,
      }),
      RangeError,
    );
    assert.throws(
      () => SceneRoster.applyPlan({
        preRoster,
        plan: {},
        mode: TurnMode.Normal,
        pacing: Fixtures.InvalidValues.Pacing,
        sceneNumber: Fixtures.One,
      }),
      RangeError,
    );
    assert.throws(
      () => SceneRoster.applyPlan({
        preRoster,
        plan: {},
        mode: TurnMode.Normal,
        sceneNumber: Fixtures.Zero,
      }),
      RangeError,
    );
    assert.throws(
      () => SceneRoster.applyPlan({
        preRoster,
        plan: {},
        mode: TurnMode.Normal,
        sceneNumber: Fixtures.One,
        turnSeq: Fixtures.InvalidValues.NegativeInt,
      }),
      RangeError,
    );
    assert.throws(
      () => preRoster.formatForDirector({ budget: Fixtures.InvalidValues.NotAnObject }),
      TypeError,
    );
    assert.throws(
      () => EncounterNpcRoster.findByHandleOrName([], Fixtures.NpcHandles.Alric, Fixtures.EmptyText, {
        presenceFilter: Fixtures.InvalidValues.PresenceFilter,
      }),
      RangeError,
    );
  });
});

describe('SceneRoster Task A2: findAddressedCastIds, pacing ceilings, and player-addressed protection', () => {
  const A2_ROSTER_SUITE = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    SceneNumber: 2,
    TurnSeq: 7,
    NowIso: '2026-12-16T12:00:00.000Z',
    EmptyText: '',
    BlankText: '   ',
    InvalidNotArray: 'not-an-array',
    InvalidNumber: 42,
    CharacterIds: Object.freeze({
      Frost: 'char-frost',
      Taryn: 'char-taryn',
      Lysandra: 'char-lysandra',
      Morwen: 'char-morwen',
      Sylphira: 'char-sylphira',
      ElenaVance: 'char-elena-vance',
      ElenaGrey: 'char-elena-grey',
      ElenaSingle: 'char-elena-single',
      AlexPlayer: 'char-alex-player',
      AlexVance: 'char-alex-vance',
      GraceMiller: 'char-grace-miller',
      KiraAliasBram: 'char-kira-bram',
      BramOakhart: 'char-bram-oakhart',
      AbsentArch: 'char-absent-arch',
    }),
    Slugs: Object.freeze({
      Frost: 'frost',
      Taryn: 'taryn',
      Lysandra: 'lysandra',
      Morwen: 'morwen',
      Sylphira: 'sylphira',
      ElenaVance: 'elena_vance',
      ElenaGrey: 'elena_grey',
      ElenaSingle: 'elena',
      AlexPlayer: 'alex_frost',
      AlexVance: 'alex_vance',
      GraceMiller: 'grace_miller',
      KiraAliasBram: 'kira',
      BramOakhart: 'bram_oakhart',
      AbsentArch: 'absent_arch',
    }),
    Names: Object.freeze({
      Frost: 'Frost Vance',
      Taryn: 'Taryn Velis',
      Lysandra: 'Lady Lysandra Mirelen',
      Morwen: 'Captain Morwen Thorne',
      Sylphira: 'Sylphira Ashwind',
      ElenaVance: 'Elena Vance',
      ElenaGrey: 'Elena Grey',
      ElenaSingle: 'Elena',
      AlexPlayer: 'Alex Frost',
      AlexVance: 'Alex Vance',
      GraceMiller: 'Grace Miller',
      KiraAliasBram: 'Kira Thorne',
      BramOakhart: 'Bram Oakhart',
      AbsentArch: 'Archon Malrik',
    }),
    Aliases: Object.freeze({
      Taryn: Object.freeze(['Archivist']),
      Lysandra: Object.freeze(['Lady Mirelen']),
      Morwen: Object.freeze(['Shieldmaiden']),
      Sylphira: Object.freeze(['Syl']),
      KiraBram: Object.freeze(['Bram']),
      TarynSelfAlias: Object.freeze(['Taryn']),
      Empty: Object.freeze([]),
    }),
    NpcIds: Object.freeze({
      Barkeep: 'npc-barkeep',
      GraceWalkOn: 'npc-grace',
    }),
    NpcHandles: Object.freeze({
      Barkeep: 'barkeep',
      GraceWalkOn: 'grace',
    }),
    NpcNames: Object.freeze({
      Barkeep: 'Old Garran',
      GraceWalkOn: 'Grace',
    }),
    BeatGoals: Object.freeze({
      Taryn: 'Check the seal',
      Lysandra: 'Smooth over the room',
      Morwen: 'Test the blade',
      Sylphira: 'Snatch the bread',
      Barkeep: 'Pour ale',
    }),
    Texts: Object.freeze({
      DirectTwoAndThought: '"Taryn, check the wards. Syl, watch the door." ((I wonder if Morwen noticed.))',
      HonorificAndAlias: 'Lady Mirelen, did the Archivist send word to Frost and Archon Malrik?',
      AmbiguousFirstName: 'Elena, hand me the map.',
      ExplicitFullName: 'Elena Vance, hand me the map.',
      PlayerFirstNameAction: 'Alex stepped forward and checked the lock.',
      ExplicitAlexVance: 'Alex Vance, check the lock.',
      GraceWalkOnCall: 'Grace, pour another ale.',
      GraceFullNameCall: 'Grace Miller, check the ledger.',
      BramAliasCall: 'Bram, listen to this.',
      TarynSelfCall: 'Taryn, check the wards.',
      GenericRoomAction: 'I set the lantern on the oak table.',
    }),
  });

  /**
   * @returns {ReadonlyArray<object>}
   */
  function buildFourCastParty() {
    const suite = A2_ROSTER_SUITE;
    return Object.freeze([
      Object.freeze({
        id: suite.CharacterIds.Frost,
        slug: suite.Slugs.Frost,
        name: suite.Names.Frost,
        aliases: suite.Aliases.Empty,
        isPlayer: true,
        archived: false,
      }),
      Object.freeze({
        id: suite.CharacterIds.Taryn,
        slug: suite.Slugs.Taryn,
        name: suite.Names.Taryn,
        aliases: suite.Aliases.Taryn,
        isPlayer: false,
        archived: false,
      }),
      Object.freeze({
        id: suite.CharacterIds.Lysandra,
        slug: suite.Slugs.Lysandra,
        name: suite.Names.Lysandra,
        aliases: suite.Aliases.Lysandra,
        isPlayer: false,
        archived: false,
      }),
      Object.freeze({
        id: suite.CharacterIds.Morwen,
        slug: suite.Slugs.Morwen,
        name: suite.Names.Morwen,
        aliases: suite.Aliases.Morwen,
        isPlayer: false,
        archived: false,
      }),
      Object.freeze({
        id: suite.CharacterIds.Sylphira,
        slug: suite.Slugs.Sylphira,
        name: suite.Names.Sylphira,
        aliases: suite.Aliases.Sylphira,
        isPlayer: false,
        archived: false,
      }),
      Object.freeze({
        id: suite.CharacterIds.AbsentArch,
        slug: suite.Slugs.AbsentArch,
        name: suite.Names.AbsentArch,
        aliases: suite.Aliases.Empty,
        isPlayer: false,
        archived: false,
      }),
    ]);
  }

  /**
   * @returns {SceneRoster}
   * @throws {TypeError | RangeError}
   */
  function buildFourCastRoster() {
    const suite = A2_ROSTER_SUITE;
    return SceneRoster.fromState({
      characters: buildFourCastParty(),
      playerCharacterId: suite.CharacterIds.Frost,
      preState: {
        presentIds: [
          suite.CharacterIds.Frost,
          suite.CharacterIds.Taryn,
          suite.CharacterIds.Lysandra,
          suite.CharacterIds.Morwen,
        ],
        remoteIds: [suite.CharacterIds.Sylphira],
      },
      preEncounterNpcs: [
        {
          id: suite.NpcIds.Barkeep,
          handle: suite.NpcHandles.Barkeep,
          name: suite.NpcNames.Barkeep,
          presence: EncounterNpcPresence.Active,
          active: true,
        },
      ],
    });
  }

  it('matches present/remote names, aliases, and unique first names while stripping private thoughts and avoiding collisions', () => {
    const suite = A2_ROSTER_SUITE;
    const party = buildFourCastParty();
    const activeParticipants = [
      suite.CharacterIds.Frost,
      suite.CharacterIds.Taryn,
      suite.CharacterIds.Lysandra,
      suite.CharacterIds.Morwen,
      suite.CharacterIds.Sylphira,
    ];

    const directMatches = SceneRoster.findAddressedCastIds({
      playerText: suite.Texts.DirectTwoAndThought,
      characters: party,
      participantIds: activeParticipants,
      playerCharacterId: suite.CharacterIds.Frost,
    });
    assert.deepEqual(directMatches, [suite.CharacterIds.Taryn, suite.CharacterIds.Sylphira]);

    const aliasMatches = SceneRoster.findAddressedCastIds({
      playerText: suite.Texts.HonorificAndAlias,
      characters: party,
      participantIds: new Set(activeParticipants),
      playerCharacterId: suite.CharacterIds.Frost,
    });
    assert.deepEqual(aliasMatches, [suite.CharacterIds.Taryn, suite.CharacterIds.Lysandra]);

    const collisionChars = [
      {
        id: suite.CharacterIds.ElenaVance,
        slug: suite.Slugs.ElenaVance,
        name: suite.Names.ElenaVance,
        aliases: suite.Aliases.Empty,
        isPlayer: false,
        archived: false,
      },
      {
        id: suite.CharacterIds.ElenaGrey,
        slug: suite.Slugs.ElenaGrey,
        name: suite.Names.ElenaGrey,
        aliases: suite.Aliases.Empty,
        isPlayer: false,
        archived: false,
      },
    ];
    const collisionParticipants = [suite.CharacterIds.ElenaVance, suite.CharacterIds.ElenaGrey];
    assert.deepEqual(
      SceneRoster.findAddressedCastIds({
        playerText: suite.Texts.AmbiguousFirstName,
        characters: collisionChars,
        participantIds: collisionParticipants,
      }),
      [],
    );
    assert.deepEqual(
      SceneRoster.findAddressedCastIds({
        playerText: suite.Texts.ExplicitFullName,
        characters: collisionChars,
        participantIds: collisionParticipants,
      }),
      [suite.CharacterIds.ElenaVance],
    );

    assert.throws(() => SceneRoster.findAddressedCastIds(null), TypeError);
    assert.throws(
      () => SceneRoster.findAddressedCastIds({ playerText: suite.InvalidNumber, characters: party, participantIds: activeParticipants }),
      TypeError,
    );
    assert.throws(
      () => SceneRoster.findAddressedCastIds({ playerText: suite.Texts.GenericRoomAction, characters: suite.InvalidNotArray, participantIds: activeParticipants }),
      TypeError,
    );
    assert.throws(
      () => SceneRoster.findAddressedCastIds({ playerText: suite.Texts.GenericRoomAction, characters: party, participantIds: suite.InvalidNotArray }),
      TypeError,
    );
    assert.throws(
      () => SceneRoster.findAddressedCastIds({ playerText: suite.Texts.GenericRoomAction, characters: party, participantIds: activeParticipants, playerCharacterId: suite.BlankText }),
      RangeError,
    );
    assert.throws(
      () => SceneRoster.findAddressedCastIds({ playerText: suite.Texts.GenericRoomAction, characters: party, participantIds: activeParticipants, encounterNpcs: suite.InvalidNotArray }),
      TypeError,
    );
  });

  it('blocks first-name false matches across player name, single-word cast, cast alias, and active walk-on NPC collisions without self-colliding', () => {
    const suite = A2_ROSTER_SUITE;

    const playerCollisionChars = [
      {
        id: suite.CharacterIds.AlexPlayer,
        slug: suite.Slugs.AlexPlayer,
        name: suite.Names.AlexPlayer,
        aliases: suite.Aliases.Empty,
        isPlayer: true,
        archived: false,
      },
      {
        id: suite.CharacterIds.AlexVance,
        slug: suite.Slugs.AlexVance,
        name: suite.Names.AlexVance,
        aliases: suite.Aliases.Empty,
        isPlayer: false,
        archived: false,
      },
    ];
    const alexParticipants = [suite.CharacterIds.AlexPlayer, suite.CharacterIds.AlexVance];
    assert.deepEqual(
      SceneRoster.findAddressedCastIds({
        playerText: suite.Texts.PlayerFirstNameAction,
        characters: playerCollisionChars,
        participantIds: alexParticipants,
        playerCharacterId: suite.CharacterIds.AlexPlayer,
      }),
      [],
    );
    assert.deepEqual(
      SceneRoster.findAddressedCastIds({
        playerText: suite.Texts.ExplicitAlexVance,
        characters: playerCollisionChars,
        participantIds: alexParticipants,
        playerCharacterId: suite.CharacterIds.AlexPlayer,
      }),
      [suite.CharacterIds.AlexVance],
    );

    const singleVsMultiChars = [
      {
        id: suite.CharacterIds.ElenaSingle,
        slug: suite.Slugs.ElenaSingle,
        name: suite.Names.ElenaSingle,
        aliases: suite.Aliases.Empty,
        isPlayer: false,
        archived: false,
      },
      {
        id: suite.CharacterIds.ElenaVance,
        slug: suite.Slugs.ElenaVance,
        name: suite.Names.ElenaVance,
        aliases: suite.Aliases.Empty,
        isPlayer: false,
        archived: false,
      },
    ];
    assert.deepEqual(
      SceneRoster.findAddressedCastIds({
        playerText: suite.Texts.AmbiguousFirstName,
        characters: singleVsMultiChars,
        participantIds: [suite.CharacterIds.ElenaSingle, suite.CharacterIds.ElenaVance],
      }),
      [suite.CharacterIds.ElenaSingle],
    );

    const aliasCollisionChars = [
      {
        id: suite.CharacterIds.KiraAliasBram,
        slug: suite.Slugs.KiraAliasBram,
        name: suite.Names.KiraAliasBram,
        aliases: suite.Aliases.KiraBram,
        isPlayer: false,
        archived: false,
      },
      {
        id: suite.CharacterIds.BramOakhart,
        slug: suite.Slugs.BramOakhart,
        name: suite.Names.BramOakhart,
        aliases: suite.Aliases.Empty,
        isPlayer: false,
        archived: false,
      },
    ];
    assert.deepEqual(
      SceneRoster.findAddressedCastIds({
        playerText: suite.Texts.BramAliasCall,
        characters: aliasCollisionChars,
        participantIds: [suite.CharacterIds.KiraAliasBram, suite.CharacterIds.BramOakhart],
      }),
      [suite.CharacterIds.KiraAliasBram],
    );

    const selfAliasChars = [
      {
        id: suite.CharacterIds.Taryn,
        slug: suite.Slugs.Taryn,
        name: suite.Names.Taryn,
        aliases: suite.Aliases.TarynSelfAlias,
        isPlayer: false,
        archived: false,
      },
    ];
    assert.deepEqual(
      SceneRoster.findAddressedCastIds({
        playerText: suite.Texts.TarynSelfCall,
        characters: selfAliasChars,
        participantIds: [suite.CharacterIds.Taryn],
      }),
      [suite.CharacterIds.Taryn],
    );

    const walkOnCollisionChars = [
      {
        id: suite.CharacterIds.GraceMiller,
        slug: suite.Slugs.GraceMiller,
        name: suite.Names.GraceMiller,
        aliases: suite.Aliases.Empty,
        isPlayer: false,
        archived: false,
      },
    ];
    const activeWalkOn = [
      {
        id: suite.NpcIds.GraceWalkOn,
        handle: suite.NpcHandles.GraceWalkOn,
        name: suite.NpcNames.GraceWalkOn,
        presence: EncounterNpcPresence.Active,
        active: true,
      },
    ];
    const departedWalkOn = [
      {
        id: suite.NpcIds.GraceWalkOn,
        handle: suite.NpcHandles.GraceWalkOn,
        name: suite.NpcNames.GraceWalkOn,
        presence: EncounterNpcPresence.Departed,
        active: false,
      },
    ];
    assert.deepEqual(
      SceneRoster.findAddressedCastIds({
        playerText: suite.Texts.GraceWalkOnCall,
        characters: walkOnCollisionChars,
        participantIds: [suite.CharacterIds.GraceMiller],
        encounterNpcs: activeWalkOn,
      }),
      [],
    );
    assert.deepEqual(
      SceneRoster.findAddressedCastIds({
        playerText: suite.Texts.GraceFullNameCall,
        characters: walkOnCollisionChars,
        participantIds: [suite.CharacterIds.GraceMiller],
        encounterNpcs: activeWalkOn,
      }),
      [suite.CharacterIds.GraceMiller],
    );
    assert.deepEqual(
      SceneRoster.findAddressedCastIds({
        playerText: suite.Texts.GraceWalkOnCall,
        characters: walkOnCollisionChars,
        participantIds: [suite.CharacterIds.GraceMiller],
        encounterNpcs: departedWalkOn,
      }),
      [suite.CharacterIds.GraceMiller],
    );
  });

  it('enforces pacing ceilings across focused_one, intimate_deep, group_banter, full_group, and protects/synthesizes addressed cast', () => {
    const suite = A2_ROSTER_SUITE;
    const preRoster = buildFourCastRoster();
    const playerChar = buildFourCastParty()[suite.Zero];
    const fourDirections = [
      { to: suite.Slugs.Taryn, beatGoal: suite.BeatGoals.Taryn },
      { to: suite.Slugs.Lysandra, beatGoal: suite.BeatGoals.Lysandra },
      { to: suite.Slugs.Morwen, beatGoal: suite.BeatGoals.Morwen },
      { to: suite.Slugs.Sylphira, beatGoal: suite.BeatGoals.Sylphira },
    ];

    const focusedClamped = SceneRoster.applyPlan({
      preRoster,
      plan: { rawDirections: fourDirections },
      mode: TurnMode.Normal,
      playerChar,
      pacing: SceneRoster.Settings.Pacing.FocusedOne,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      nowIso: suite.NowIso,
    });
    assert.equal(focusedClamped.effectiveResponderCap, suite.One);
    assert.deepEqual(
      focusedClamped.responders.map((entry) => entry.slug),
      [suite.Slugs.Taryn],
    );

    const focusedAddressedTwo = SceneRoster.applyPlan({
      preRoster,
      plan: { rawDirections: fourDirections },
      mode: TurnMode.Normal,
      playerChar,
      addressedCastIds: [suite.CharacterIds.Morwen, suite.CharacterIds.Sylphira],
      pacing: SceneRoster.Settings.Pacing.FocusedOne,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      nowIso: suite.NowIso,
    });
    assert.equal(focusedAddressedTwo.effectiveResponderCap, suite.Two);
    assert.deepEqual(
      focusedAddressedTwo.responders.map((entry) => entry.slug),
      [suite.Slugs.Morwen, suite.Slugs.Sylphira],
    );

    const synthesizedOmitted = SceneRoster.applyPlan({
      preRoster,
      plan: {
        rawDirections: [{ to: suite.Slugs.Taryn, beatGoal: suite.BeatGoals.Taryn }],
      },
      mode: TurnMode.Normal,
      playerChar,
      addressedCastIds: [suite.CharacterIds.Morwen, suite.CharacterIds.Morwen],
      pacing: SceneRoster.Settings.Pacing.FocusedOne,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      nowIso: suite.NowIso,
    });
    assert.equal(synthesizedOmitted.effectiveResponderCap, suite.One);
    assert.equal(synthesizedOmitted.responders.length, suite.One);
    assert.equal(synthesizedOmitted.responders[suite.Zero].characterId, suite.CharacterIds.Morwen);
    assert.equal(synthesizedOmitted.responders[suite.Zero].slug, suite.Slugs.Morwen);
    assert.equal(synthesizedOmitted.responders[suite.Zero].name, suite.Names.Morwen);
    assert.equal(synthesizedOmitted.responders[suite.Zero].reacting, SceneRoster.Settings.ReactingPlayer);
    assert.equal(synthesizedOmitted.responders[suite.Zero].beatGoal, suite.EmptyText);

    const intimateResult = SceneRoster.applyPlan({
      preRoster,
      plan: { rawDirections: fourDirections },
      mode: TurnMode.Normal,
      playerChar,
      pacing: SceneRoster.Settings.Pacing.IntimateDeep,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      nowIso: suite.NowIso,
    });
    assert.equal(intimateResult.effectiveResponderCap, suite.Two);
    assert.deepEqual(
      intimateResult.responders.map((entry) => entry.slug),
      [suite.Slugs.Taryn, suite.Slugs.Lysandra],
    );

    const groupBanterResult = SceneRoster.applyPlan({
      preRoster,
      plan: { rawDirections: fourDirections },
      mode: TurnMode.Normal,
      playerChar,
      pacing: SceneRoster.Settings.Pacing.GroupBanter,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      nowIso: suite.NowIso,
    });
    assert.equal(groupBanterResult.effectiveResponderCap, suite.Three);
    assert.deepEqual(
      groupBanterResult.responders.map((entry) => entry.slug),
      [suite.Slugs.Taryn, suite.Slugs.Lysandra, suite.Slugs.Morwen],
    );

    const fullGroupResult = SceneRoster.applyPlan({
      preRoster,
      plan: { rawDirections: fourDirections },
      mode: TurnMode.Normal,
      playerChar,
      pacing: SceneRoster.Settings.Pacing.FullGroup,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      nowIso: suite.NowIso,
    });
    assert.equal(fullGroupResult.effectiveResponderCap, null);
    assert.equal(fullGroupResult.responders.length, suite.Four);

    const hardMaxCapped = SceneRoster.applyPlan({
      preRoster,
      plan: { rawDirections: fourDirections },
      mode: TurnMode.Normal,
      playerChar,
      addressedCastIds: [suite.CharacterIds.Morwen, suite.CharacterIds.Sylphira],
      maxResponders: suite.One,
      pacing: SceneRoster.Settings.Pacing.FullGroup,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      nowIso: suite.NowIso,
    });
    assert.equal(hardMaxCapped.effectiveResponderCap, suite.One);
    assert.deepEqual(
      hardMaxCapped.responders.map((entry) => entry.slug),
      [suite.Slugs.Morwen],
    );

    assert.throws(
      () => SceneRoster.applyPlan({
        preRoster,
        plan: { rawDirections: [] },
        mode: TurnMode.Normal,
        addressedCastIds: suite.InvalidNotArray,
        sceneNumber: suite.SceneNumber,
      }),
      TypeError,
    );
  });

  it('handles narrator_only walk-on preservation, cutaway player-absent drop, and in-scene addressed preservation', () => {
    const suite = A2_ROSTER_SUITE;
    const preRoster = buildFourCastRoster();
    const playerChar = buildFourCastParty()[suite.Zero];

    const cutawayResult = SceneRoster.applyPlan({
      preRoster,
      plan: {
        npcLeaves: [suite.Slugs.Frost],
        rawDirections: [
          { to: suite.Slugs.Taryn, beatGoal: suite.BeatGoals.Taryn },
          { to: suite.NpcHandles.Barkeep, beatGoal: suite.BeatGoals.Barkeep },
        ],
      },
      mode: TurnMode.Narrator,
      playerChar,
      userInputKind: SceneRoster.Settings.InputKind.NarratorDirection,
      addressedCastIds: [suite.CharacterIds.Taryn],
      pacing: SceneRoster.Settings.Pacing.NarratorOnly,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      nowIso: suite.NowIso,
    });
    assert.equal(cutawayResult.effectiveResponderCap, suite.Zero);
    assert.deepEqual(cutawayResult.responders, []);
    assert.equal(cutawayResult.walkOnDirections.length, suite.One);
    assert.equal(cutawayResult.walkOnDirections[suite.Zero].handle, suite.NpcHandles.Barkeep);

    const inSceneAddressedNarratorOnly = SceneRoster.applyPlan({
      preRoster,
      plan: {
        rawDirections: [
          { to: suite.Slugs.Lysandra, beatGoal: suite.BeatGoals.Lysandra },
          { to: suite.NpcHandles.Barkeep, beatGoal: suite.BeatGoals.Barkeep },
        ],
      },
      mode: TurnMode.Normal,
      playerChar,
      addressedCastIds: [suite.CharacterIds.Taryn],
      pacing: SceneRoster.Settings.Pacing.NarratorOnly,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      nowIso: suite.NowIso,
    });
    assert.equal(inSceneAddressedNarratorOnly.effectiveResponderCap, suite.One);
    assert.deepEqual(
      inSceneAddressedNarratorOnly.responders.map((entry) => entry.slug),
      [suite.Slugs.Taryn],
    );
    assert.equal(inSceneAddressedNarratorOnly.walkOnDirections.length, suite.One);
  });
});

const RP41_TASK4_ROSTER_SUITE = Object.freeze({
  SuiteTitle: 'RP #41 Task 4: SceneRoster direction refs and focus forwarding',
  TestForwardAndSynthesize: 'normalizes and forwards refs and focus on directed Cast and initializes empty defaults on addressed-cast synthesis',
  One: 1,
  Two: 2,
  SceneNumber: 4,
  TurnSeq: 12,
  NowIso: '2026-12-21T10:00:00.000Z',
  CharacterIds: Object.freeze({
    Frost: 'char-rp41-frost',
    Taryn: 'char-rp41-taryn',
    Lysandra: 'char-rp41-lysandra',
    Morwen: 'char-rp41-morwen',
  }),
  Slugs: Object.freeze({
    Frost: 'frost',
    Taryn: 'taryn',
    Lysandra: 'lysandra',
    Morwen: 'morwen',
  }),
  Names: Object.freeze({
    Frost: 'Frost',
    Taryn: 'Taryn',
    Lysandra: 'Lysandra',
    Morwen: 'Morwen',
  }),
  BeatGoals: Object.freeze({
    Taryn: 'Hold the archway and weigh Frosts words.',
    Lysandra: 'Issue harvest tallies with firelight warmth underneath.',
  }),
  RawRefsString: ' rf1 , rm2 , RF1 ',
  RawRefsArray: Object.freeze(['rm3', ' rf4, RM3 ']),
  ExpectedTarynRefs: Object.freeze(['RF1', 'RM2']),
  ExpectedLysandraRefs: Object.freeze(['RM3', 'RF4']),
  EmptyRefs: Object.freeze([]),
  EmptyAliases: Object.freeze([]),
  EmptyNpcs: Object.freeze([]),
  RawTarynFocus: '  guarded warmth beneath brisk orders  ',
  ExpectedTarynFocus: 'guarded warmth beneath brisk orders',
  RawLysandraFocus: '  steady firelight fondness  ',
  ExpectedLysandraFocus: 'steady firelight fondness',
  EmptyText: '',
});

describe(RP41_TASK4_ROSTER_SUITE.SuiteTitle, () => {
  it(RP41_TASK4_ROSTER_SUITE.TestForwardAndSynthesize, () => {
    const suite = RP41_TASK4_ROSTER_SUITE;
    const playerChar = Object.freeze({
      id: suite.CharacterIds.Frost,
      slug: suite.Slugs.Frost,
      name: suite.Names.Frost,
      aliases: suite.EmptyAliases,
      isPlayer: true,
      archived: false,
    });
    const characters = [
      playerChar,
      Object.freeze({
        id: suite.CharacterIds.Taryn,
        slug: suite.Slugs.Taryn,
        name: suite.Names.Taryn,
        aliases: suite.EmptyAliases,
        isPlayer: false,
        archived: false,
      }),
      Object.freeze({
        id: suite.CharacterIds.Lysandra,
        slug: suite.Slugs.Lysandra,
        name: suite.Names.Lysandra,
        aliases: suite.EmptyAliases,
        isPlayer: false,
        archived: false,
      }),
      Object.freeze({
        id: suite.CharacterIds.Morwen,
        slug: suite.Slugs.Morwen,
        name: suite.Names.Morwen,
        aliases: suite.EmptyAliases,
        isPlayer: false,
        archived: false,
      }),
    ];
    const preRoster = SceneRoster.fromState({
      characters,
      playerCharacterId: suite.CharacterIds.Frost,
      preState: {
        presentIds: [
          suite.CharacterIds.Frost,
          suite.CharacterIds.Taryn,
          suite.CharacterIds.Lysandra,
          suite.CharacterIds.Morwen,
        ],
        remoteIds: suite.EmptyRefs,
      },
      preEncounterNpcs: suite.EmptyNpcs,
    });

    const result = SceneRoster.applyPlan({
      preRoster,
      plan: {
        rawDirections: [
          {
            to: suite.Slugs.Taryn,
            beatGoal: suite.BeatGoals.Taryn,
            refs: suite.RawRefsString,
            focus: suite.RawTarynFocus,
          },
          {
            to: suite.Slugs.Lysandra,
            beatGoal: suite.BeatGoals.Lysandra,
            refs: suite.RawRefsArray,
            focus: suite.RawLysandraFocus,
          },
        ],
      },
      mode: TurnMode.Normal,
      playerChar,
      addressedCastIds: [suite.CharacterIds.Morwen],
      pacing: SceneRoster.Settings.Pacing.GroupBanter,
      sceneNumber: suite.SceneNumber,
      turnSeq: suite.TurnSeq,
      nowIso: suite.NowIso,
    });

    assert.equal(result.responders.length, suite.Two + suite.One);
    const tarynResponder = result.responders.find((entry) => entry.slug === suite.Slugs.Taryn);
    const lysandraResponder = result.responders.find((entry) => entry.slug === suite.Slugs.Lysandra);
    const morwenResponder = result.responders.find((entry) => entry.slug === suite.Slugs.Morwen);

    assert.deepEqual(tarynResponder.refs, suite.ExpectedTarynRefs);
    assert.equal(tarynResponder.focus, suite.ExpectedTarynFocus);
    assert.equal(Object.isFrozen(tarynResponder.refs), true);

    assert.deepEqual(lysandraResponder.refs, suite.ExpectedLysandraRefs);
    assert.equal(lysandraResponder.focus, suite.ExpectedLysandraFocus);

    assert.deepEqual(morwenResponder.refs, suite.EmptyRefs);
    assert.equal(morwenResponder.focus, suite.EmptyText);
  });
});

const RP45_TASK1_QUIET_SUITE = Object.freeze({
  SuiteTitle: 'RP #45 Task 1: SceneRoster quiet-turn tracking and <scene_roster> recency tags',
  TestComputeQuietTurns: 'computes spoke-last-turn, multi-turn quiet counts, arrival cutoffs, witnessIds fallback, newly-arrived omission, and strict option validation',
  TestFormatForDirectorQuietTags: 'appends quiet-turn suffixes on Ensemble non-player cast lines only, keeps Solo and player unchanged, and rejects invalid option keys or maps',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  NegativeOne: -1,
  FractionalCount: 1.5,
  GenerousContext: 4000,
  ReplyReserve: 100,
  CharsPerToken: 3,
  EmptyText: '',
  BlankText: '   ',
  NonStringValue: 'two',
  NotAnArray: 'not-an-array',
  NotAMap: Object.freeze({}),
  UnknownKeyName: 'unknownExtraOption',
  SymbolKeyDescription: 'unexpectedRosterSymbol',
  SpokeText: 'I check the seal.',
  UserText: 'What do you all think?',
  PlayerId: 'char-rp45-player',
  PlayerSlug: 'frost',
  PlayerName: 'Frost',
  SeraphinaId: 'char-rp45-seraphina',
  SeraphinaSlug: 'seraphina',
  SeraphinaName: 'Seraphina',
  FayeId: 'char-rp45-faye',
  FayeSlug: 'faye',
  FayeName: 'Faye',
  LizeId: 'char-rp45-lize',
  LizeSlug: 'lize',
  LizeName: 'Lize',
  ViolaId: 'char-rp45-viola',
  ViolaSlug: 'viola',
  ViolaName: 'Viola',
  NewcomerId: 'char-rp45-newcomer',
  NewcomerSlug: 'dorn',
  NewcomerName: 'Dorn',
  RemoteId: 'char-rp45-remote',
  RemoteSlug: 'mira',
  RemoteName: 'Mira',
  NpcId: 'npc-rp45-guard',
  NpcHandle: 'gate_guard',
  NpcName: 'Gate Guard',
  NpcStatus: 'watching the gate',
  ExpectedSeraphinaLine: '- [cast | key: seraphina] Seraphina (spoke last turn)',
  ExpectedLizeLine: '- [cast | key: lize] Lize (quiet: 1 turn)',
  ExpectedFayeLine: '- [cast | key: faye] Faye (quiet: 3 turns)',
  ExpectedNewcomerLine: '- [cast | key: dorn] Dorn',
  ExpectedRemoteLine: '- [cast | key: mira] Mira (quiet: 2 turns)',
  ExpectedPlayerLine: '- [cast, player | key: frost] Frost',
  SpokeSuffixFragment: ' (spoke last turn)',
  QuietPrefixFragment: ' (quiet:',
  EmptyArray: Object.freeze([]),
});

describe(RP45_TASK1_QUIET_SUITE.SuiteTitle, () => {
  it(RP45_TASK1_QUIET_SUITE.TestComputeQuietTurns, () => {
    const suite = RP45_TASK1_QUIET_SUITE;
    const characters = [
      { id: suite.PlayerId, slug: suite.PlayerSlug, name: suite.PlayerName, aliases: suite.EmptyArray, isPlayer: true, archived: false },
      { id: suite.SeraphinaId, slug: suite.SeraphinaSlug, name: suite.SeraphinaName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
      { id: suite.FayeId, slug: suite.FayeSlug, name: suite.FayeName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
      { id: suite.LizeId, slug: suite.LizeSlug, name: suite.LizeName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
      { id: suite.ViolaId, slug: suite.ViolaSlug, name: suite.ViolaName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
      { id: suite.NewcomerId, slug: suite.NewcomerSlug, name: suite.NewcomerName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
      { id: suite.RemoteId, slug: suite.RemoteSlug, name: suite.RemoteName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
    ];
    const preRoster = SceneRoster.fromState({
      characters,
      playerCharacterId: suite.PlayerId,
      preState: {
        presentIds: [suite.PlayerId, suite.SeraphinaId, suite.FayeId, suite.LizeId, suite.ViolaId, suite.NewcomerId],
        remoteIds: [suite.RemoteId],
      },
      preEncounterNpcs: [
        {
          id: suite.NpcId,
          handle: suite.NpcHandle,
          name: suite.NpcName,
          status: suite.NpcStatus,
          presence: EncounterNpcPresence.Active,
          active: true,
          introducedTurnSeq: suite.One,
        },
      ],
      isSolo: false,
    });

    const turnOneEmpty = SceneRoster.computeCastQuietTurns({ preRoster, recentTurns: suite.EmptyArray });
    assert.equal(turnOneEmpty.size, suite.Zero);

    const userOnlyTurns = SceneRoster.computeCastQuietTurns({
      preRoster,
      recentTurns: [{ role: TurnRole.User, text: suite.UserText }],
    });
    assert.equal(userOnlyTurns.size, suite.Zero);

    const recentTurns = [
      null,
      { text: suite.UserText },
      {
        role: TurnRole.Assistant,
        beats: [{ speakerType: SpeakerType.Character, characterId: suite.FayeId, text: suite.SpokeText }],
        sceneStateAfter: {
          presentIds: [suite.PlayerId, suite.SeraphinaId, suite.FayeId, suite.LizeId],
          remoteIds: [suite.RemoteId],
        },
      },
      {
        role: TurnRole.User,
        beats: [{ speakerType: SpeakerType.Player, characterId: suite.PlayerId, text: suite.UserText }],
      },
      {
        role: TurnRole.Assistant,
        witnessIds: [suite.PlayerId, suite.SeraphinaId, suite.FayeId, suite.LizeId, suite.RemoteId],
        beats: [{ speakerType: SpeakerType.Narrator, characterId: null, text: suite.SpokeText }],
      },
      {
        role: TurnRole.Assistant,
        beats: [
          null,
          { speakerType: SpeakerType.Character, characterId: suite.LizeId, text: suite.SpokeText },
        ],
        sceneStateAfter: {
          presentIds: [suite.PlayerId, suite.SeraphinaId, suite.FayeId, suite.LizeId, suite.ViolaId],
          remoteIds: [suite.RemoteId],
        },
      },
      {
        role: TurnRole.Assistant,
        beats: [
          { speakerType: SpeakerType.Character, characterId: suite.SeraphinaId, text: suite.SpokeText },
          { speakerType: SpeakerType.Character, characterId: null, text: suite.SpokeText },
        ],
        sceneStateAfter: {
          presentIds: [suite.PlayerId, suite.SeraphinaId, suite.FayeId, suite.LizeId, suite.ViolaId],
          remoteIds: [suite.RemoteId],
        },
      },
    ];

    const quietMap = SceneRoster.computeCastQuietTurns({ preRoster, recentTurns });
    assert.equal(quietMap.get(suite.SeraphinaId), suite.Zero);
    assert.equal(quietMap.get(suite.LizeId), suite.One);
    assert.equal(quietMap.get(suite.ViolaId), suite.Two);
    assert.equal(quietMap.get(suite.FayeId), suite.Three);
    assert.equal(quietMap.get(suite.RemoteId), suite.Three + suite.One);
    assert.equal(quietMap.has(suite.NewcomerId), false);
    assert.equal(quietMap.has(suite.PlayerId), false);
    assert.equal(quietMap.has(suite.NpcId), false);

    const syntheticTurnQuiet = SceneRoster.computeCastQuietTurns({
      preRoster,
      recentTurns: [{ role: TurnRole.Assistant }],
    });
    assert.equal(syntheticTurnQuiet.get(suite.SeraphinaId), suite.One);
    assert.equal(syntheticTurnQuiet.get(suite.NewcomerId), suite.One);

    const unexpectedSymbol = Symbol(suite.SymbolKeyDescription);
    assert.throws(() => SceneRoster.computeCastQuietTurns(null), TypeError);
    assert.throws(
      () => SceneRoster.computeCastQuietTurns({ preRoster, [suite.UnknownKeyName]: true }),
      TypeError,
    );
    assert.throws(
      () => SceneRoster.computeCastQuietTurns({ preRoster, [unexpectedSymbol]: true }),
      TypeError,
    );
    assert.throws(() => SceneRoster.computeCastQuietTurns({ preRoster: suite.NotAMap }), TypeError);
    assert.throws(
      () => SceneRoster.computeCastQuietTurns({ preRoster, recentTurns: suite.NotAnArray }),
      TypeError,
    );
  });

  it(RP45_TASK1_QUIET_SUITE.TestFormatForDirectorQuietTags, () => {
    const suite = RP45_TASK1_QUIET_SUITE;
    const budget = RequestBudget.create({
      contextLength: suite.GenerousContext,
      replyReserve: suite.ReplyReserve,
      charsPerToken: suite.CharsPerToken,
    });
    const characters = [
      { id: suite.PlayerId, slug: suite.PlayerSlug, name: suite.PlayerName, aliases: suite.EmptyArray, isPlayer: true, archived: false },
      { id: suite.SeraphinaId, slug: suite.SeraphinaSlug, name: suite.SeraphinaName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
      { id: suite.LizeId, slug: suite.LizeSlug, name: suite.LizeName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
      { id: suite.FayeId, slug: suite.FayeSlug, name: suite.FayeName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
      { id: suite.NewcomerId, slug: suite.NewcomerSlug, name: suite.NewcomerName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
      { id: suite.RemoteId, slug: suite.RemoteSlug, name: suite.RemoteName, aliases: suite.EmptyArray, isPlayer: false, archived: false },
    ];
    const roster = SceneRoster.fromState({
      characters,
      playerCharacterId: suite.PlayerId,
      preState: {
        presentIds: [suite.PlayerId, suite.SeraphinaId, suite.LizeId, suite.FayeId, suite.NewcomerId],
        remoteIds: [suite.RemoteId],
      },
      preEncounterNpcs: [
        {
          id: suite.NpcId,
          handle: suite.NpcHandle,
          name: suite.NpcName,
          status: suite.NpcStatus,
          presence: EncounterNpcPresence.Active,
          active: true,
          introducedTurnSeq: suite.One,
        },
      ],
      isSolo: false,
    });
    const quietMap = new Map([
      [suite.PlayerId, suite.Two],
      [suite.SeraphinaId, suite.Zero],
      [suite.LizeId, suite.One],
      [suite.FayeId, suite.Three],
      [suite.RemoteId, suite.Two],
      [suite.NpcId, suite.Three],
    ]);

    const ensembleFormatted = roster.formatForDirector({
      budget,
      usedTokens: suite.Zero,
      isSolo: false,
      castQuietTurnsById: quietMap,
    });
    const ensembleLines = ensembleFormatted.text.split(SceneRoster.Settings.LineSeparator);
    assert.equal(ensembleLines.includes(suite.ExpectedPlayerLine), true);
    assert.equal(ensembleLines.includes(suite.ExpectedSeraphinaLine), true);
    assert.equal(ensembleLines.includes(suite.ExpectedLizeLine), true);
    assert.equal(ensembleLines.includes(suite.ExpectedFayeLine), true);
    assert.equal(ensembleLines.includes(suite.ExpectedNewcomerLine), true);
    assert.equal(ensembleLines.includes(suite.ExpectedRemoteLine), true);
    const npcLine = ensembleLines.find((line) => line.includes(suite.NpcHandle));
    assert.equal(npcLine.includes(suite.QuietPrefixFragment), false);
    assert.equal(npcLine.includes(suite.SpokeSuffixFragment), false);

    const soloWithoutMap = roster.formatForDirector({
      budget,
      usedTokens: suite.Zero,
      isSolo: true,
      castQuietTurnsById: null,
    });
    const soloWithMap = roster.formatForDirector({
      budget,
      usedTokens: suite.Zero,
      isSolo: true,
      castQuietTurnsById: quietMap,
    });
    assert.equal(soloWithMap.text, soloWithoutMap.text);
    assert.equal(soloWithMap.text.includes(suite.SpokeSuffixFragment), false);
    assert.equal(soloWithMap.text.includes(suite.QuietPrefixFragment), false);

    const unexpectedSymbol = Symbol(suite.SymbolKeyDescription);
    assert.throws(
      () => roster.formatForDirector({ budget, [suite.UnknownKeyName]: true }),
      TypeError,
    );
    assert.throws(
      () => roster.formatForDirector({ budget, [unexpectedSymbol]: true }),
      TypeError,
    );
    assert.throws(
      () => roster.formatForDirector({ budget, castQuietTurnsById: suite.NotAMap }),
      TypeError,
    );
    assert.throws(
      () => roster.formatForDirector({ budget, castQuietTurnsById: new Map([[suite.EmptyText, suite.One]]) }),
      TypeError,
    );
    assert.throws(
      () => roster.formatForDirector({ budget, castQuietTurnsById: new Map([[suite.BlankText, suite.One]]) }),
      TypeError,
    );
    assert.throws(
      () => roster.formatForDirector({ budget, castQuietTurnsById: new Map([[suite.SeraphinaId, suite.NonStringValue]]) }),
      TypeError,
    );
    assert.throws(
      () => roster.formatForDirector({ budget, castQuietTurnsById: new Map([[suite.SeraphinaId, suite.NegativeOne]]) }),
      RangeError,
    );
    assert.throws(
      () => roster.formatForDirector({ budget, castQuietTurnsById: new Map([[suite.SeraphinaId, suite.FractionalCount]]) }),
      RangeError,
    );
  });
});
