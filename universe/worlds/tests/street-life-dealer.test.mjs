import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { StreetLifeDealer } from '../src/engine/StreetLifeDealer.mjs';
import { WorldDefaultPool } from '../src/store/WorldDefaultPool.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';

const DEALER_SUITE = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Six: 6,
  Nine: 9,
  NegativeOne: -1,
  NonIntegerCount: 2.5,
  BadStringCount: '5',
  OfficeLabel: 'Office',
  OfficeLowerPadded: '  office  ',
  SuburbLabel: 'Suburb',
  CafeLabel: 'Cafe / Bar',
  UnknownPlaceLabel: 'Spaceport',
  BlankPlaceLabel: '   ',
  InvalidSetting: 'underground',
  InvalidBusyLevel: 'chaotic',
  SymbolDescription: 'unexpected',
  DeletedStroke: 'removed stroke no longer in pool',
  OfficeLines: Object.freeze([
    'Keyboards clack across the open-plan floor.',
    'The espresso machine hisses near the break counter.',
    'A copier hums through a thick stack.',
    'Rolling chairs and low chatter drift behind glass partitions.',
    'Coworkers stroll past with laptops and mugs.',
    'A desk phone rings twice before someone grabs it.',
    'A huddle breaks up by a whiteboard.',
    'Elevator doors chime down the hall.',
    'A courier drops parcels at reception.',
  ]),
  SmallCafeLines: Object.freeze([
    'Milk steams loud behind the counter.',
    'Ceramic mugs clink on trays.',
    'A door chime rings as a regular slips in.',
  ]),
  EightLinePool: Object.freeze([
    'Stroke one.',
    'Stroke two.',
    'Stroke three.',
    'Stroke four.',
    'Stroke five.',
    'Stroke six.',
    'Stroke seven.',
    'Stroke eight.',
  ]),
  DuplicateLinesPool: Object.freeze([
    'Keyboards clack across the floor.',
    '  keyboards clack across the floor.  ',
    'An espresso machine hisses.',
    'AN ESPRESSO MACHINE HISSES.',
    'Elevator doors chime down the hall.',
  ]),
  RandomFixedLow: 0.1,
  RandomSequence: Object.freeze([0.17, 0.83, 0.41, 0.05, 0.62, 0.91, 0.28, 0.54, 0.76]),
});

/**
 * @param {ReadonlyArray<number>} sequence
 * @returns {() => number}
 */
function createSeededRandom(sequence) {
  let cursor = DEALER_SUITE.Zero;
  return () => {
    const value = sequence[cursor % sequence.length];
    cursor += DEALER_SUITE.One;
    return value;
  };
}

/**
 * @returns {{officePool: WorldDefaultPool, suburbPool: WorldDefaultPool, cafePool: WorldDefaultPool, eightPool: WorldDefaultPool}}
 */
function createSamplePools() {
  const officePool = new WorldDefaultPool({
    label: DEALER_SUITE.OfficeLabel,
    setting: SceneSetting.Indoors,
    lines: DEALER_SUITE.OfficeLines,
  });
  const suburbPool = new WorldDefaultPool({
    label: DEALER_SUITE.SuburbLabel,
    setting: SceneSetting.Outdoors,
    lines: DEALER_SUITE.SmallCafeLines,
  });
  const cafePool = new WorldDefaultPool({
    label: DEALER_SUITE.CafeLabel,
    setting: SceneSetting.Indoors,
    lines: DEALER_SUITE.SmallCafeLines,
  });
  const eightPool = new WorldDefaultPool({
    label: DEALER_SUITE.OfficeLabel,
    setting: SceneSetting.Indoors,
    lines: DEALER_SUITE.EightLinePool,
  });
  return { officePool, suburbPool, cafePool, eightPool };
}

describe('StreetLifeDealer', () => {
  it('matches pools case-insensitively with trimming and validates input types', () => {
    const { officePool, suburbPool } = createSamplePools();
    const pools = [officePool, suburbPool];

    assert.equal(StreetLifeDealer.matchPool(pools, DEALER_SUITE.OfficeLowerPadded), officePool);
    assert.equal(StreetLifeDealer.matchPool(pools, DEALER_SUITE.SuburbLabel), suburbPool);
    assert.equal(StreetLifeDealer.matchPool(pools, DEALER_SUITE.UnknownPlaceLabel), null);
    assert.equal(StreetLifeDealer.matchPool(pools, DEALER_SUITE.BlankPlaceLabel), null);
    assert.equal(StreetLifeDealer.matchPool(pools, null), null);
    assert.equal(StreetLifeDealer.matchPool(pools, undefined), null);

    assert.throws(() => StreetLifeDealer.matchPool(null, DEALER_SUITE.OfficeLabel), TypeError);
    assert.throws(() => StreetLifeDealer.matchPool(pools, DEALER_SUITE.Five), TypeError);
  });

  it('evaluates guards accurately including null setting passthrough and strict option validation', () => {
    const { officePool, suburbPool } = createSamplePools();

    assert.equal(
      StreetLifeDealer.evaluateGuard({
        pool: null,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Sparse,
      }),
      StreetLifeDealer.GuardReason.NoPool,
    );
    assert.equal(
      StreetLifeDealer.evaluateGuard({
        pool: officePool,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Empty,
      }),
      StreetLifeDealer.GuardReason.EmptyScene,
    );
    assert.equal(
      StreetLifeDealer.evaluateGuard({
        pool: suburbPool,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Sparse,
      }),
      StreetLifeDealer.GuardReason.SettingMismatch,
    );
    assert.equal(
      StreetLifeDealer.evaluateGuard({
        pool: suburbPool,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Empty,
      }),
      StreetLifeDealer.GuardReason.SettingMismatch,
    );
    assert.equal(
      StreetLifeDealer.evaluateGuard({
        pool: officePool,
        setting: null,
        busyLevel: BusyLevel.Sparse,
      }),
      StreetLifeDealer.GuardReason.Ok,
    );
    assert.equal(
      StreetLifeDealer.evaluateGuard({
        pool: officePool,
        setting: SceneSetting.Indoors,
        busyLevel: null,
      }),
      StreetLifeDealer.GuardReason.Ok,
    );

    const symbolKey = Symbol(DEALER_SUITE.SymbolDescription);
    assert.throws(() => StreetLifeDealer.evaluateGuard(null), TypeError);
    assert.throws(() => StreetLifeDealer.evaluateGuard(new Date()), TypeError);
    assert.throws(
      () => StreetLifeDealer.evaluateGuard({ pool: officePool, extraKey: true }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.evaluateGuard({ pool: officePool, [symbolKey]: true }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.evaluateGuard({ pool: officePool, setting: DEALER_SUITE.InvalidSetting }),
      RangeError,
    );
    assert.throws(
      () => StreetLifeDealer.evaluateGuard({ pool: officePool, busyLevel: DEALER_SUITE.InvalidBusyLevel }),
      RangeError,
    );
  });

  it('deals deterministic non-repeating opening strokes and handles short pools and blocked guards', () => {
    const { officePool, suburbPool, cafePool } = createSamplePools();

    const firstOpening = StreetLifeDealer.dealOpening({
      pool: officePool,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Sparse,
      count: DEALER_SUITE.Five,
      random: createSeededRandom(DEALER_SUITE.RandomSequence),
    });
    const secondOpening = StreetLifeDealer.dealOpening({
      pool: officePool,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Sparse,
      count: DEALER_SUITE.Five,
      random: createSeededRandom(DEALER_SUITE.RandomSequence),
    });

    assert.equal(firstOpening.guardReason, StreetLifeDealer.GuardReason.Ok);
    assert.equal(firstOpening.dealt.length, DEALER_SUITE.Five);
    assert.equal(firstOpening.remainingDeck.length, DEALER_SUITE.Four);
    assert.deepEqual(firstOpening.dealt, secondOpening.dealt);
    assert.deepEqual(firstOpening.remainingDeck, secondOpening.remainingDeck);
    assert.equal(new Set([...firstOpening.dealt, ...firstOpening.remainingDeck]).size, DEALER_SUITE.Nine);
    assert.equal(Object.isFrozen(firstOpening), true);
    assert.equal(Object.isFrozen(firstOpening.dealt), true);
    assert.equal(Object.isFrozen(firstOpening.remainingDeck), true);

    const shortOpening = StreetLifeDealer.dealOpening({
      pool: cafePool,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Busy,
      count: DEALER_SUITE.Five,
      random: () => DEALER_SUITE.RandomFixedLow,
    });
    assert.equal(shortOpening.guardReason, StreetLifeDealer.GuardReason.Ok);
    assert.equal(shortOpening.dealt.length, DEALER_SUITE.Three);
    assert.equal(shortOpening.remainingDeck.length, DEALER_SUITE.Zero);

    const blockedOpening = StreetLifeDealer.dealOpening({
      pool: suburbPool,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Sparse,
      count: DEALER_SUITE.Five,
      random: () => DEALER_SUITE.RandomFixedLow,
    });
    assert.equal(blockedOpening.guardReason, StreetLifeDealer.GuardReason.SettingMismatch);
    assert.equal(blockedOpening.dealt.length, DEALER_SUITE.Zero);
    assert.equal(blockedOpening.remainingDeck.length, DEALER_SUITE.Zero);

    const symbolKey = Symbol(DEALER_SUITE.SymbolDescription);
    assert.throws(
      () => StreetLifeDealer.dealOpening({
        pool: officePool,
        count: DEALER_SUITE.Five,
        extraKey: true,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealOpening({
        pool: officePool,
        count: DEALER_SUITE.Five,
        [symbolKey]: true,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealOpening({
        pool: officePool,
        count: DEALER_SUITE.BadStringCount,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealOpening({
        pool: officePool,
        count: DEALER_SUITE.Zero,
      }),
      RangeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealOpening({
        pool: officePool,
        count: DEALER_SUITE.NonIntegerCount,
      }),
      RangeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealOpening({
        pool: officePool,
        count: DEALER_SUITE.Five,
        random: DEALER_SUITE.Five,
      }),
      TypeError,
    );
  });

  it('rotates unseen strokes across reshuffles with zero consecutive repeats, prunes removed strokes, and preserves deck when guarded', () => {
    const { officePool, eightPool } = createSamplePools();
    const random = createSeededRandom(DEALER_SUITE.RandomSequence);

    const opening = StreetLifeDealer.dealOpening({
      pool: officePool,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Sparse,
      count: DEALER_SUITE.Five,
      random,
    });
    let remainingDeck = opening.remainingDeck;
    let lastTurnStrokes = opening.dealt;

    for (let turnIndex = DEALER_SUITE.Zero; turnIndex < DEALER_SUITE.Six; turnIndex += DEALER_SUITE.One) {
      const turnDeal = StreetLifeDealer.dealTurn({
        pool: officePool,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Sparse,
        remainingDeck,
        lastTurnStrokes,
        count: DEALER_SUITE.Two,
        random,
      });
      assert.equal(turnDeal.guardReason, StreetLifeDealer.GuardReason.Ok);
      assert.equal(turnDeal.dealt.length, DEALER_SUITE.Two);
      assert.equal(new Set(turnDeal.dealt).size, DEALER_SUITE.Two);
      const previousSet = new Set(lastTurnStrokes);
      for (const stroke of turnDeal.dealt) {
        assert.equal(previousSet.has(stroke), false);
      }
      remainingDeck = turnDeal.remainingDeck;
      lastTurnStrokes = turnDeal.dealt;
    }

    const oddOpening = StreetLifeDealer.dealOpening({
      pool: eightPool,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Busy,
      count: DEALER_SUITE.Five,
      random: createSeededRandom(DEALER_SUITE.RandomSequence),
    });
    let oddDeck = oddOpening.remainingDeck;
    let oddLast = oddOpening.dealt;
    for (let turnIndex = DEALER_SUITE.Zero; turnIndex < DEALER_SUITE.Six; turnIndex += DEALER_SUITE.One) {
      const oddTurn = StreetLifeDealer.dealTurn({
        pool: eightPool,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Busy,
        remainingDeck: oddDeck,
        lastTurnStrokes: oddLast,
        count: DEALER_SUITE.Two,
        random: createSeededRandom(DEALER_SUITE.RandomSequence),
      });
      assert.equal(oddTurn.dealt.length, DEALER_SUITE.Two);
      assert.equal(new Set(oddTurn.dealt).size, DEALER_SUITE.Two);
      const oddPrevious = new Set(oddLast);
      for (const stroke of oddTurn.dealt) {
        assert.equal(oddPrevious.has(stroke), false);
      }
      oddDeck = oddTurn.remainingDeck;
      oddLast = oddTurn.dealt;
    }

    const prunedTurn = StreetLifeDealer.dealTurn({
      pool: officePool,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Sparse,
      remainingDeck: [DEALER_SUITE.DeletedStroke, DEALER_SUITE.OfficeLines[DEALER_SUITE.Zero]],
      lastTurnStrokes: [DEALER_SUITE.OfficeLines[DEALER_SUITE.One]],
      count: DEALER_SUITE.Two,
      random: () => DEALER_SUITE.RandomFixedLow,
    });
    assert.equal(prunedTurn.dealt.includes(DEALER_SUITE.DeletedStroke), false);
    assert.equal(prunedTurn.dealt[DEALER_SUITE.Zero], DEALER_SUITE.OfficeLines[DEALER_SUITE.Zero]);
    assert.equal(prunedTurn.dealt.length, DEALER_SUITE.Two);
    assert.equal(prunedTurn.dealt.includes(DEALER_SUITE.OfficeLines[DEALER_SUITE.One]), false);

    const emptySceneTurn = StreetLifeDealer.dealTurn({
      pool: officePool,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Empty,
      remainingDeck: [DEALER_SUITE.OfficeLines[DEALER_SUITE.Two], DEALER_SUITE.OfficeLines[DEALER_SUITE.Three]],
      lastTurnStrokes: [DEALER_SUITE.OfficeLines[DEALER_SUITE.Zero]],
      count: DEALER_SUITE.Two,
      random: () => DEALER_SUITE.RandomFixedLow,
    });
    assert.equal(emptySceneTurn.guardReason, StreetLifeDealer.GuardReason.EmptyScene);
    assert.deepEqual(emptySceneTurn.dealt, []);
    assert.deepEqual(emptySceneTurn.remainingDeck, [
      DEALER_SUITE.OfficeLines[DEALER_SUITE.Two],
      DEALER_SUITE.OfficeLines[DEALER_SUITE.Three],
    ]);

    const symbolKey = Symbol(DEALER_SUITE.SymbolDescription);
    assert.throws(
      () => StreetLifeDealer.dealTurn({
        pool: officePool,
        count: DEALER_SUITE.Two,
        extraKey: true,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealTurn({
        pool: officePool,
        count: DEALER_SUITE.Two,
        [symbolKey]: true,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealTurn({
        pool: officePool,
        count: DEALER_SUITE.Two,
        remainingDeck: [DEALER_SUITE.One],
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealTurn({
        pool: officePool,
        count: DEALER_SUITE.Two,
        lastTurnStrokes: DEALER_SUITE.OfficeLabel,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealTurn({
        pool: officePool,
        count: DEALER_SUITE.NegativeOne,
      }),
      RangeError,
    );
  });

  it('rejects sparse arrays with holes and deduplicates raw pool lines in dealOpening and dealTurn', () => {
    const { officePool } = createSamplePools();
    const sparseArray = new Array(DEALER_SUITE.Two);
    const sparsePool = {
      label: DEALER_SUITE.OfficeLabel,
      setting: SceneSetting.Indoors,
      lines: sparseArray,
    };

    assert.throws(
      () => StreetLifeDealer.dealOpening({
        pool: sparsePool,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Sparse,
        count: DEALER_SUITE.Two,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealTurn({
        pool: sparsePool,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Sparse,
        count: DEALER_SUITE.Two,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealTurn({
        pool: officePool,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Sparse,
        remainingDeck: sparseArray,
        count: DEALER_SUITE.Two,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.dealTurn({
        pool: officePool,
        setting: SceneSetting.Indoors,
        busyLevel: BusyLevel.Sparse,
        lastTurnStrokes: sparseArray,
        count: DEALER_SUITE.Two,
      }),
      TypeError,
    );

    const dupPool = {
      label: DEALER_SUITE.OfficeLabel,
      setting: SceneSetting.Indoors,
      lines: DEALER_SUITE.DuplicateLinesPool,
    };
    const opening = StreetLifeDealer.dealOpening({
      pool: dupPool,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Sparse,
      count: DEALER_SUITE.Five,
      random: () => DEALER_SUITE.RandomFixedLow,
    });
    assert.equal(opening.dealt.length, DEALER_SUITE.Three);
    assert.equal(new Set(opening.dealt.map((line) => line.toLowerCase())).size, DEALER_SUITE.Three);
    assert.equal(opening.remainingDeck.length, DEALER_SUITE.Zero);

    const turnDeal = StreetLifeDealer.dealTurn({
      pool: dupPool,
      setting: SceneSetting.Indoors,
      busyLevel: BusyLevel.Sparse,
      remainingDeck: [],
      lastTurnStrokes: [opening.dealt[DEALER_SUITE.Zero]],
      count: DEALER_SUITE.Three,
      random: () => DEALER_SUITE.RandomFixedLow,
    });
    assert.equal(turnDeal.dealt.length, DEALER_SUITE.Three);
    assert.equal(new Set(turnDeal.dealt.map((line) => line.toLowerCase())).size, DEALER_SUITE.Three);
  });

  it('infers matching pools deterministically with diacritics, plurals, stop-word/setting filtering, rightmost tie-breaking, zero blind fallback, and strict validation', () => {
    const inferSuite = Object.freeze({
      CityLabel: 'City',
      OfficeLabel: 'Office',
      CafeBarLabel: 'Cafe / Bar',
      ShopMallLabel: 'Shop / Mall',
      ChurchLabel: 'Church',
      VillageLabel: 'Village',
      RoadLabel: 'Road',
      TheDocksLabel: 'The Docks',
      MallIndoorsLabel: 'Mall (indoors)',
      OutdoorMarketLabel: 'Outdoor Market',
      IndoorMallLabel: 'Indoor Mall',
      CityCenterLabel: 'City Center',
      CityMarketLabel: 'City Market',
      ColonyLabel: 'Colony',
      LocationCityStreet: 'City street',
      LocationOffice: "Softward Inc., Frost's office",
      LocationCornerCafe: 'Corner Café',
      LocationExecutiveOffices: 'Executive Offices',
      LocationDowntownShops: 'Downtown Shops',
      LocationOuterCities: 'Outer Cities',
      LocationOldChurches: 'Old Churches',
      LocationTheHarbor: 'The Harbor',
      LocationQuietRoomIndoors: 'Quiet Room (indoors)',
      LocationOutdoorFiringRange: 'Outdoor Firing Range',
      LocationQuietClearingOutdoors: 'Quiet Clearing Outdoors',
      LocationIndoorPoolhouse: 'Indoor Poolhouse',
      LocationVillageRoad: 'Village Road',
      LocationMallCafe: 'Mall Cafe',
      LocationCityPlaza: 'City Plaza',
      LocationIceMoon: 'Uncharted Ice Moon',
      BlankLocation: '   ',
      SymbolName: 'badInferOption',
      SampleLine: 'Ambient stroke.',
    });

    const cityPool = { label: inferSuite.CityLabel, setting: SceneSetting.Outdoors, lines: [inferSuite.SampleLine] };
    const officePool = { label: inferSuite.OfficeLabel, setting: SceneSetting.Indoors, lines: [inferSuite.SampleLine] };
    const cafePool = { label: inferSuite.CafeBarLabel, setting: SceneSetting.Indoors, lines: [inferSuite.SampleLine] };
    const shopPool = { label: inferSuite.ShopMallLabel, setting: SceneSetting.Indoors, lines: [inferSuite.SampleLine] };
    const churchPool = { label: inferSuite.ChurchLabel, setting: SceneSetting.Indoors, lines: [inferSuite.SampleLine] };
    const villagePool = { label: inferSuite.VillageLabel, setting: SceneSetting.Outdoors, lines: [inferSuite.SampleLine] };
    const roadPool = { label: inferSuite.RoadLabel, setting: SceneSetting.Outdoors, lines: [inferSuite.SampleLine] };
    const standardPools = [cityPool, officePool, cafePool, shopPool, churchPool, villagePool, roadPool];

    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationCityStreet,
        setting: SceneSetting.Outdoors,
      }),
      cityPool,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationOffice,
        setting: SceneSetting.Indoors,
      }),
      officePool,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationCornerCafe,
        setting: SceneSetting.Indoors,
      }),
      cafePool,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationExecutiveOffices,
        setting: SceneSetting.Indoors,
      }),
      officePool,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationDowntownShops,
        setting: SceneSetting.Indoors,
      }),
      shopPool,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationOuterCities,
        setting: SceneSetting.Outdoors,
      }),
      cityPool,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationOldChurches,
        setting: SceneSetting.Indoors,
      }),
      churchPool,
    );

    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationVillageRoad,
        setting: SceneSetting.Outdoors,
      }),
      roadPool,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationMallCafe,
        setting: SceneSetting.Indoors,
      }),
      cafePool,
    );

    assert.equal(
      StreetLifeDealer.inferPool({
        pools: [{ label: inferSuite.TheDocksLabel, setting: SceneSetting.Outdoors, lines: [inferSuite.SampleLine] }],
        location: inferSuite.LocationTheHarbor,
        setting: SceneSetting.Outdoors,
      }),
      null,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: [{ label: inferSuite.MallIndoorsLabel, setting: SceneSetting.Indoors, lines: [inferSuite.SampleLine] }],
        location: inferSuite.LocationQuietRoomIndoors,
        setting: SceneSetting.Indoors,
      }),
      null,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: [{ label: inferSuite.OutdoorMarketLabel, setting: SceneSetting.Outdoors, lines: [inferSuite.SampleLine] }],
        location: inferSuite.LocationOutdoorFiringRange,
        setting: SceneSetting.Outdoors,
      }),
      null,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: [{ label: inferSuite.OutdoorMarketLabel, setting: SceneSetting.Outdoors, lines: [inferSuite.SampleLine] }],
        location: inferSuite.LocationQuietClearingOutdoors,
        setting: SceneSetting.Outdoors,
      }),
      null,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: [{ label: inferSuite.IndoorMallLabel, setting: SceneSetting.Indoors, lines: [inferSuite.SampleLine] }],
        location: inferSuite.LocationIndoorPoolhouse,
        setting: SceneSetting.Indoors,
      }),
      null,
    );

    assert.equal(
      StreetLifeDealer.inferPool({
        pools: [
          { label: inferSuite.CityCenterLabel, setting: SceneSetting.Outdoors, lines: [inferSuite.SampleLine] },
          { label: inferSuite.CityMarketLabel, setting: SceneSetting.Outdoors, lines: [inferSuite.SampleLine] },
        ],
        location: inferSuite.LocationCityPlaza,
        setting: SceneSetting.Outdoors,
      }),
      null,
    );

    assert.equal(
      StreetLifeDealer.inferPool({
        pools: [{ label: inferSuite.ColonyLabel, setting: SceneSetting.Outdoors, lines: [inferSuite.SampleLine] }],
        location: inferSuite.LocationIceMoon,
        setting: SceneSetting.Outdoors,
      }),
      null,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationCityStreet,
        setting: null,
      }),
      null,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: [],
        location: inferSuite.LocationCityStreet,
        setting: SceneSetting.Outdoors,
      }),
      null,
    );
    assert.equal(
      StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.BlankLocation,
        setting: SceneSetting.Outdoors,
      }),
      null,
    );

    const symbolKey = Symbol(inferSuite.SymbolName);
    const sparsePools = new Array(DEALER_SUITE.Two);
    sparsePools[DEALER_SUITE.Zero] = cityPool;
    assert.throws(() => StreetLifeDealer.inferPool(null), TypeError);
    assert.throws(() => StreetLifeDealer.inferPool(new Date()), TypeError);
    assert.throws(
      () => StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationCityStreet,
        setting: SceneSetting.Outdoors,
        extraKey: true,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationCityStreet,
        setting: SceneSetting.Outdoors,
        [symbolKey]: true,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.inferPool({
        pools: inferSuite.CityLabel,
        location: inferSuite.LocationCityStreet,
        setting: SceneSetting.Outdoors,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.inferPool({
        pools: sparsePools,
        location: inferSuite.LocationCityStreet,
        setting: SceneSetting.Outdoors,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.inferPool({
        pools: [null],
        location: inferSuite.LocationCityStreet,
        setting: SceneSetting.Outdoors,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.inferPool({
        pools: [{ label: DEALER_SUITE.One, setting: SceneSetting.Outdoors }],
        location: inferSuite.LocationCityStreet,
        setting: SceneSetting.Outdoors,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.inferPool({
        pools: standardPools,
        location: DEALER_SUITE.Five,
        setting: SceneSetting.Outdoors,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationCityStreet,
        setting: DEALER_SUITE.One,
      }),
      TypeError,
    );
    assert.throws(
      () => StreetLifeDealer.inferPool({
        pools: standardPools,
        location: inferSuite.LocationCityStreet,
        setting: DEALER_SUITE.InvalidSetting,
      }),
      RangeError,
    );
  });
});
