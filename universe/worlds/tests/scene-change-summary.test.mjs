import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SceneChangeSummary } from '../public/components/SceneChangeSummary.mjs';

const SummarySuite = Object.freeze({
  EmptyText: '',
  ThereAllAlongKeys: Object.freeze(['describedCastIds', 'writtenCastIds']),
  Number: Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
  }),
  Role: Object.freeze({
    User: 'user',
    Assistant: 'assistant',
  }),
  Visibility: Object.freeze({
    Public: 'public',
    Private: 'private',
  }),
  Busy: Object.freeze({
    Sparse: 'sparse',
    Busy: 'busy',
  }),
  Setting: Object.freeze({
    Indoors: 'indoors',
    Outdoors: 'outdoors',
  }),
  Presence: Object.freeze({
    Active: 'active',
    Remote: 'remote',
    Departed: 'departed',
  }),
  Time: Object.freeze({
    Dawn: 'Dawn',
    Evening: 'Evening',
    LateNight: 'Late Night',
  }),
  Location: Object.freeze({
    Loft: 'The Broken Ward — Loft',
    Alley: 'Back Alley',
    Harbor: 'Harbor Pier',
  }),
  Id: Object.freeze({
    TurnOne: 'turn-1',
    TurnTwo: 'turn-2',
    TurnThree: 'turn-3',
    TurnFour: 'turn-4',
    Lyra: 'char-lyra',
    Sera: 'char-sera',
    Unknown: 'char-missing',
    Guard: 'npc-guard',
    Courier: 'npc-courier',
  }),
  Name: Object.freeze({
    Lyra: 'Lyra',
    Sera: 'Sera',
    Guard: 'Dock Guard',
    Courier: 'Night Courier',
    BrokerHandle: 'shadow-broker',
    BrokerName: 'Shadow Broker',
    GuardHandle: 'dock-guard',
  }),
  Expected: Object.freeze({
    FullDivider: 'Scene 2 · The Broken Ward — Loft · Day 1, Evening · Private · Sparse · Indoors',
    PartialDivider: 'Scene 3 · Harbor Pier · Day 2 · Public',
    NullDivider: 'Scene 4',
    DayJump: 'Day 1 -> Day 2, Dawn',
    TimeShift: 'Evening -> Late Night',
    MovedAlley: 'Moved to Back Alley',
    VisibilityShift: 'Private -> Public',
    BusyShift: 'Sparse -> Busy',
    SettingShift: 'Indoors -> Outdoors',
    LyraArrived: 'Lyra arrived',
    LyraLeft: 'Lyra left',
    SeraArrived: 'Sera arrived',
    SeraJoinedRemote: 'Sera joined remotely',
    SeraLeftComms: 'Sera left comms',
    GuardAppeared: 'Dock Guard appeared',
    GuardLeft: 'Dock Guard left',
    CourierJoinedRemote: 'Night Courier joined remotely',
    BrokerAppeared: 'Shadow Broker appeared',
    GuardIsLyra: 'Dock Guard is Lyra',
    HandleIsLyra: 'dock-guard is Lyra',
  }),
});

/**
 * @param {Partial<Record<string, unknown>>} [overrides]
 * @returns {object}
 */
function buildSceneState(overrides = {}) {
  return {
    sceneNumber: SummarySuite.Number.One,
    day: SummarySuite.Number.One,
    timeLabel: SummarySuite.Time.Evening,
    location: SummarySuite.Location.Loft,
    sceneType: SummarySuite.Visibility.Private,
    busyLevel: SummarySuite.Busy.Sparse,
    setting: SummarySuite.Setting.Indoors,
    presentIds: [],
    remoteIds: [],
    ...overrides,
  };
}

/**
 * @returns {Map<string, {id: string, name: string}>}
 */
function buildArrivalCharacters() {
  return new Map([
    [SummarySuite.Id.Lyra, { id: SummarySuite.Id.Lyra, name: SummarySuite.Name.Lyra }],
    [SummarySuite.Id.Sera, { id: SummarySuite.Id.Sera, name: SummarySuite.Name.Sera }],
  ]);
}

/**
 * @param {{presentIds?: string[], directorPlan?: object | null}} [options]
 * @returns {object}
 */
function buildArrivalTurn({ presentIds = [SummarySuite.Id.Lyra], directorPlan } = {}) {
  return {
    id: SummarySuite.Id.TurnTwo,
    role: SummarySuite.Role.Assistant,
    sceneStateBefore: buildSceneState(),
    sceneStateAfter: buildSceneState({ presentIds }),
    directorPlan,
  };
}

describe('SceneChangeSummary', () => {
  it('formats scene divider labels and gracefully omits null or missing fields', () => {
    const fullLabel = SceneChangeSummary.formatSceneDividerLabel(
      SummarySuite.Number.Two,
      buildSceneState({ sceneNumber: SummarySuite.Number.Two }),
    );
    assert.equal(fullLabel, SummarySuite.Expected.FullDivider);

    const partialLabel = SceneChangeSummary.formatSceneDividerLabel(
      SummarySuite.Number.Three,
      buildSceneState({
        sceneNumber: SummarySuite.Number.Three,
        day: SummarySuite.Number.Two,
        timeLabel: null,
        location: SummarySuite.Location.Harbor,
        sceneType: SummarySuite.Visibility.Public,
        busyLevel: null,
        setting: null,
      }),
    );
    assert.equal(partialLabel, SummarySuite.Expected.PartialDivider);

    assert.equal(
      SceneChangeSummary.formatSceneDividerLabel(SummarySuite.Number.Four, null),
      SummarySuite.Expected.NullDivider,
    );
    assert.equal(
      SceneChangeSummary.formatSceneDividerLabel(
        null,
        buildSceneState({ sceneNumber: SummarySuite.Number.Two }),
      ),
      SummarySuite.Expected.FullDivider,
    );
  });

  it('summarizes mid-scene clock, location, condition, cast, and walk-on deltas while skipping scene changes and unknown IDs', () => {
    const charactersById = new Map([
      [SummarySuite.Id.Lyra, { id: SummarySuite.Id.Lyra, name: SummarySuite.Name.Lyra }],
      [SummarySuite.Id.Sera, { id: SummarySuite.Id.Sera, name: SummarySuite.Name.Sera }],
    ]);

    const userTurn = {
      id: SummarySuite.Id.TurnOne,
      role: SummarySuite.Role.User,
      sceneNumber: SummarySuite.Number.One,
      sceneStateBefore: buildSceneState(),
      sceneStateAfter: buildSceneState({ location: SummarySuite.Location.Alley }),
      encounterNpcsBefore: [
        { id: SummarySuite.Id.Guard, handle: 'dock-guard', name: SummarySuite.Name.Guard, presence: SummarySuite.Presence.Active },
      ],
    };

    assert.deepEqual(
      SceneChangeSummary.summarizeMidSceneChanges({ turn: userTurn, charactersById }),
      [],
    );

    const sceneJumpAssistant = {
      id: SummarySuite.Id.TurnTwo,
      role: SummarySuite.Role.Assistant,
      sceneNumber: SummarySuite.Number.Two,
      sceneStateBefore: buildSceneState({ sceneNumber: SummarySuite.Number.One }),
      sceneStateAfter: buildSceneState({ sceneNumber: SummarySuite.Number.Two, location: SummarySuite.Location.Harbor }),
    };
    assert.deepEqual(
      SceneChangeSummary.summarizeMidSceneChanges({ turn: sceneJumpAssistant, charactersById }),
      [],
    );

    assert.deepEqual(
      SceneChangeSummary.summarizeMidSceneChanges({
        turn: { id: SummarySuite.Id.TurnTwo, role: SummarySuite.Role.Assistant, sceneStateBefore: null, sceneStateAfter: null },
        charactersById,
      }),
      [],
    );

    const midSceneAssistant = {
      id: SummarySuite.Id.TurnTwo,
      role: SummarySuite.Role.Assistant,
      sceneNumber: SummarySuite.Number.One,
      sceneStateBefore: buildSceneState({
        day: SummarySuite.Number.One,
        timeLabel: SummarySuite.Time.Evening,
        location: SummarySuite.Location.Loft,
        sceneType: SummarySuite.Visibility.Private,
        busyLevel: SummarySuite.Busy.Sparse,
        setting: SummarySuite.Setting.Indoors,
        presentIds: [SummarySuite.Id.Sera],
        remoteIds: [],
      }),
      sceneStateAfter: buildSceneState({
        day: SummarySuite.Number.Two,
        timeLabel: SummarySuite.Time.Dawn,
        location: SummarySuite.Location.Alley,
        sceneType: SummarySuite.Visibility.Public,
        busyLevel: SummarySuite.Busy.Busy,
        setting: SummarySuite.Setting.Outdoors,
        presentIds: [SummarySuite.Id.Lyra, SummarySuite.Id.Unknown],
        remoteIds: [SummarySuite.Id.Sera],
      }),
      encounterNpcsBefore: null,
    };

    const nextLiveNpcs = [
      { id: SummarySuite.Id.Guard, handle: 'dock-guard', name: SummarySuite.Name.Guard, presence: SummarySuite.Presence.Departed },
      { id: SummarySuite.Id.Courier, handle: 'night-courier', name: SummarySuite.Name.Courier, presence: SummarySuite.Presence.Remote },
    ];

    const items = SceneChangeSummary.summarizeMidSceneChanges({
      turn: midSceneAssistant,
      pairedUserTurn: userTurn,
      nextTurn: null,
      liveEncounterNpcs: nextLiveNpcs,
      charactersById,
    });

    assert.equal(Object.isFrozen(items), true);
    assert.deepEqual(items, [
      SummarySuite.Expected.DayJump,
      SummarySuite.Expected.MovedAlley,
      SummarySuite.Expected.VisibilityShift,
      SummarySuite.Expected.BusyShift,
      SummarySuite.Expected.SettingShift,
      SummarySuite.Expected.LyraArrived,
      SummarySuite.Expected.SeraJoinedRemote,
      SummarySuite.Expected.GuardLeft,
      SummarySuite.Expected.CourierJoinedRemote,
    ]);

    const departureTurn = {
      id: SummarySuite.Id.TurnThree,
      role: SummarySuite.Role.Assistant,
      sceneNumber: SummarySuite.Number.One,
      sceneStateBefore: buildSceneState({
        timeLabel: SummarySuite.Time.Evening,
        presentIds: [SummarySuite.Id.Lyra],
        remoteIds: [SummarySuite.Id.Sera],
      }),
      sceneStateAfter: buildSceneState({
        timeLabel: SummarySuite.Time.LateNight,
        presentIds: [],
        remoteIds: [],
      }),
      encounterNpcsBefore: [
        { handle: SummarySuite.Name.BrokerHandle, name: SummarySuite.Name.BrokerName, presence: SummarySuite.Presence.Departed },
      ],
    };

    const departureItems = SceneChangeSummary.summarizeMidSceneChanges({
      turn: departureTurn,
      liveEncounterNpcs: [
        { handle: SummarySuite.Name.BrokerHandle, name: SummarySuite.Name.BrokerName, presence: SummarySuite.Presence.Active },
        { id: SummarySuite.Id.Guard, handle: 'dock-guard', name: SummarySuite.Name.Guard, presence: SummarySuite.Presence.Active },
      ],
      charactersById,
    });
    assert.deepEqual(departureItems, [
      SummarySuite.Expected.TimeShift,
      SummarySuite.Expected.LyraLeft,
      SummarySuite.Expected.SeraLeftComms,
      SummarySuite.Expected.BrokerAppeared,
      SummarySuite.Expected.GuardAppeared,
    ]);
  });

  it('does not report a cast member who was there all along as arrived', () => {
    for (const planKey of SummarySuite.ThereAllAlongKeys) {
      const turn = buildArrivalTurn({ directorPlan: { [planKey]: [SummarySuite.Id.Lyra] } });

      assert.deepEqual(
        SceneChangeSummary.summarizeMidSceneChanges({ turn, charactersById: buildArrivalCharacters() }),
        [],
        planKey,
      );
    }
  });

  it('still reports other arrivals in the same turn', () => {
    for (const planKey of SummarySuite.ThereAllAlongKeys) {
      const turn = buildArrivalTurn({
        presentIds: [SummarySuite.Id.Lyra, SummarySuite.Id.Sera],
        directorPlan: { [planKey]: [SummarySuite.Id.Lyra] },
      });

      assert.deepEqual(
        SceneChangeSummary.summarizeMidSceneChanges({ turn, charactersById: buildArrivalCharacters() }),
        [SummarySuite.Expected.SeraArrived],
        planKey,
      );
    }
  });

  it('ignores a missing or malformed there-all-along list', () => {
    const directorPlans = [
      undefined,
      null,
      {},
      ...SummarySuite.ThereAllAlongKeys.flatMap((planKey) => [
        { [planKey]: null },
        { [planKey]: SummarySuite.Id.Lyra },
      ]),
    ];

    for (const directorPlan of directorPlans) {
      assert.deepEqual(
        SceneChangeSummary.summarizeMidSceneChanges({
          turn: buildArrivalTurn({ directorPlan }),
          charactersById: buildArrivalCharacters(),
        }),
        [SummarySuite.Expected.LyraArrived],
      );
    }
  });

  it('says who a merged walk-on is', () => {
    /**
     * @param {{name?: string, characterId?: string, remoteIds?: string[]}} [options]
     * @returns {ReadonlyArray<string>}
     */
    const summarize = ({
      name = SummarySuite.Name.Guard,
      characterId = SummarySuite.Id.Lyra,
      remoteIds = [],
    } = {}) => {
      const walkOn = {
        id: SummarySuite.Id.Guard,
        handle: SummarySuite.Name.GuardHandle,
        name,
        presence: SummarySuite.Presence.Active,
      };
      const turn = buildArrivalTurn({
        presentIds: remoteIds.length > SummarySuite.Number.Zero ? [] : [SummarySuite.Id.Lyra],
        directorPlan: { mergedWalkOns: [{ handle: SummarySuite.Name.GuardHandle, characterId }] },
      });
      return SceneChangeSummary.summarizeMidSceneChanges({
        turn: {
          ...turn,
          sceneStateAfter: { ...turn.sceneStateAfter, remoteIds },
          encounterNpcsBefore: [walkOn],
        },
        liveEncounterNpcs: [
          { ...walkOn, presence: SummarySuite.Presence.Departed, mergedIntoCharacterId: characterId },
        ],
        charactersById: buildArrivalCharacters(),
      });
    };

    assert.deepEqual(summarize(), [SummarySuite.Expected.GuardIsLyra]);
    assert.deepEqual(summarize({ remoteIds: [SummarySuite.Id.Lyra] }), [SummarySuite.Expected.GuardIsLyra]);
    assert.deepEqual(summarize({ name: SummarySuite.EmptyText }), [SummarySuite.Expected.HandleIsLyra]);
    assert.deepEqual(
      summarize({ characterId: SummarySuite.Id.Unknown }),
      [SummarySuite.Expected.LyraArrived, SummarySuite.Expected.GuardLeft],
    );
  });

  it('builds timeline annotations with non-duplicated scene dividers, snapshot fallbacks, and historical vs live walk-on boundaries', () => {
    const charactersById = new Map([
      [SummarySuite.Id.Lyra, { id: SummarySuite.Id.Lyra, name: SummarySuite.Name.Lyra }],
    ]);

    const turnOne = {
      id: SummarySuite.Id.TurnOne,
      role: SummarySuite.Role.User,
      sceneNumber: SummarySuite.Number.One,
      sceneStateBefore: buildSceneState({ sceneNumber: SummarySuite.Number.One, presentIds: [] }),
      sceneStateAfter: buildSceneState({ sceneNumber: SummarySuite.Number.One, presentIds: [] }),
      encounterNpcsBefore: [],
    };
    const turnTwo = {
      id: SummarySuite.Id.TurnTwo,
      role: SummarySuite.Role.Assistant,
      sceneNumber: SummarySuite.Number.One,
      sceneStateBefore: buildSceneState({ sceneNumber: SummarySuite.Number.One, presentIds: [] }),
      sceneStateAfter: buildSceneState({ sceneNumber: SummarySuite.Number.One, presentIds: [SummarySuite.Id.Lyra] }),
      encounterNpcsBefore: null,
    };
    const turnThree = {
      id: SummarySuite.Id.TurnThree,
      role: SummarySuite.Role.User,
      sceneNumber: SummarySuite.Number.Two,
      sceneStateBefore: buildSceneState({ sceneNumber: SummarySuite.Number.One, presentIds: [SummarySuite.Id.Lyra] }),
      sceneStateAfter: null,
      encounterNpcsBefore: [
        { id: SummarySuite.Id.Guard, handle: 'dock-guard', name: SummarySuite.Name.Guard, presence: SummarySuite.Presence.Active },
      ],
    };
    const turnFour = {
      id: SummarySuite.Id.TurnFour,
      role: SummarySuite.Role.Assistant,
      sceneNumber: SummarySuite.Number.Two,
      sceneStateBefore: buildSceneState({ sceneNumber: SummarySuite.Number.Two, location: SummarySuite.Location.Harbor }),
      sceneStateAfter: buildSceneState({ sceneNumber: SummarySuite.Number.Two, location: SummarySuite.Location.Harbor }),
      encounterNpcsBefore: null,
    };

    const currentSceneState = buildSceneState({
      sceneNumber: SummarySuite.Number.Two,
      location: SummarySuite.Location.Harbor,
      busyLevel: null,
      setting: null,
    });

    const annotations = SceneChangeSummary.buildTimelineAnnotations(
      [turnOne, turnTwo, turnThree, turnFour],
      {
        currentSceneState,
        liveEncounterNpcs: [
          { id: SummarySuite.Id.Courier, handle: 'night-courier', name: SummarySuite.Name.Courier, presence: SummarySuite.Presence.Remote },
          { id: SummarySuite.Id.Guard, handle: 'dock-guard', name: SummarySuite.Name.Guard, presence: SummarySuite.Presence.Active },
        ],
        charactersById,
      },
    );

    assert.equal(annotations.size, SummarySuite.Number.Four);
    assert.equal(
      annotations.get(SummarySuite.Id.TurnOne).sceneDivider,
      SceneChangeSummary.formatSceneDividerLabel(SummarySuite.Number.One, turnOne.sceneStateAfter),
    );
    assert.deepEqual(annotations.get(SummarySuite.Id.TurnOne).changeItems, []);

    assert.equal(annotations.get(SummarySuite.Id.TurnTwo).sceneDivider, null);
    assert.deepEqual(annotations.get(SummarySuite.Id.TurnTwo).changeItems, [
      SummarySuite.Expected.LyraArrived,
      SummarySuite.Expected.GuardAppeared,
    ]);

    assert.equal(
      annotations.get(SummarySuite.Id.TurnThree).sceneDivider,
      SceneChangeSummary.formatSceneDividerLabel(SummarySuite.Number.Two, currentSceneState),
    );
    assert.deepEqual(annotations.get(SummarySuite.Id.TurnThree).changeItems, []);

    assert.equal(annotations.get(SummarySuite.Id.TurnFour).sceneDivider, null);
    assert.deepEqual(annotations.get(SummarySuite.Id.TurnFour).changeItems, [
      SummarySuite.Expected.CourierJoinedRemote,
    ]);

    const fallbackOnlyTurn = {
      id: SummarySuite.Id.TurnOne,
      role: SummarySuite.Role.Assistant,
      sceneNumber: SummarySuite.Number.Four,
      sceneStateBefore: null,
      sceneStateAfter: null,
    };
    const fallbackMap = SceneChangeSummary.buildTimelineAnnotations([fallbackOnlyTurn], {
      currentSceneState: buildSceneState({ sceneNumber: SummarySuite.Number.One }),
      charactersById,
    });
    assert.equal(fallbackMap.get(SummarySuite.Id.TurnOne).sceneDivider, SummarySuite.Expected.NullDivider);
    assert.deepEqual(fallbackMap.get(SummarySuite.Id.TurnOne).changeItems, []);
  });
});
