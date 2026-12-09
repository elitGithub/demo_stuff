import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { Clock } from '../src/engine/Clock.mjs';
import { PlayerSceneHeader } from '../src/engine/PlayerSceneHeader.mjs';
import { CampaignGeneratorService } from '../src/generator/CampaignGeneratorService.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { WorldsServer } from '../src/server.mjs';
import { EncounterConfig } from '../src/store/EncounterConfig.mjs';
import { RuleDefaults } from '../src/store/RuleDefaults.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { Daylight } from '../src/store/enums/Daylight.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TimeOfDay } from '../src/store/enums/TimeOfDay.mjs';
import { TurnDuration } from '../src/store/enums/TurnDuration.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const tempDirs = [];
const serverCleanups = [];

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Seven: 7,
  Ten: 10,
  Twenty: 20,
  Thirty: 30,
  Forty: 40,
  Fifty: 50,
  Sixty: 60,
  Ninety: 90,
  OneTwenty: 120,
  OneFifty: 150,
  TwoHundred: 200,
  TwoNinety: 290,
  ThreeHundred: 300,
  MinutesPerDay: 1440,
  BadStatus: 400,
  CreatedStatus: 201,
  OkStatus: 200,
  NonStringArg: 42,
  PrototypeKeys: Object.freeze(['toString', '__proto__', 'constructor', 'invalid-value']),
  BusyLabels: Object.freeze({
    empty: 'Empty',
    sparse: 'Sparse',
    busy: 'Busy',
    packed: 'Packed',
  }),
  SettingLabels: Object.freeze({
    indoors: 'Indoors',
    outdoors: 'Outdoors',
  }),
  DaylightLabels: Object.freeze({
    day: 'Day',
    night: 'Night',
  }),
  DurationMinutes: Object.freeze({
    moment: 2,
    short: 10,
    medium: 30,
    long: 60,
  }),
  DurationLabels: Object.freeze({
    moment: 'Moment',
    short: 'Short',
    medium: 'Medium',
    long: 'Long',
  }),
  SlotDurations: Object.freeze({
    dawn: 60,
    morning: 300,
    noon: 120,
    afternoon: 240,
    dusk: 60,
    evening: 180,
    night: 180,
    midnight: 300,
  }),
  DaylightByTime: Object.freeze({
    dawn: Daylight.Day,
    morning: Daylight.Day,
    noon: Daylight.Day,
    afternoon: Daylight.Day,
    dusk: Daylight.Day,
    evening: Daylight.Night,
    night: Daylight.Night,
    midnight: Daylight.Night,
  }),
  BadCounts: Object.freeze([-1, 1.5, Number.NaN, '10']),
  BadHours: Object.freeze([-1, 24, 12.5, Number.NaN]),
  BadMinutes: Object.freeze([-1, 60, 5.5, Number.NaN]),
  PaddedBusy: '  BUSY ',
  PaddedSetting: ' outdoors ',
  PaddedDaylight: ' NIGHT ',
  PaddedDuration: '  Long ',
  WeekdayMonday: 'Monday',
  WeekdayTuesday: 'Tuesday',
  WeekdayTuesdayLower: 'tuesday',
  WeekdayWednesday: 'Wednesday',
  WeekdayFriday: 'Friday',
  WeekdaySunday: 'Sunday',
  FantasyWeekday: 'Moonday',
  WallClockHours: Object.freeze({
    Midnight: 0,
    LateNight: 1,
    BeforeDawn: 4,
    Dawn: 5,
    Morning: 8,
    Noon: 11,
    Afternoon: 14,
    Dusk: 17,
    Evening: 19,
    Night: 22,
  }),
  ValidHeaders: Object.freeze([
    Object.freeze({
      raw: "*[09:15, Tuesday, Laura's Inn]*",
      expected: Object.freeze({
        hours: 9,
        minutes: 15,
        timeOfDay: null,
        explicitDay: null,
        dayOfWeek: 'Tuesday',
        location: "Laura's Inn",
        rawHeader: "*[09:15, Tuesday, Laura's Inn]*",
      }),
    }),
    Object.freeze({
      raw: '[14:30, Market Square]\nShe opens the shutter.',
      expected: Object.freeze({
        hours: 14,
        minutes: 30,
        timeOfDay: null,
        explicitDay: null,
        dayOfWeek: null,
        location: 'Market Square',
        rawHeader: '[14:30, Market Square]',
      }),
    }),
    Object.freeze({
      raw: '*[9:15 PM, Friday, Harbor Dock]*',
      expected: Object.freeze({
        hours: 21,
        minutes: 15,
        timeOfDay: null,
        explicitDay: null,
        dayOfWeek: 'Friday',
        location: 'Harbor Dock',
        rawHeader: '*[9:15 PM, Friday, Harbor Dock]*',
      }),
    }),
    Object.freeze({
      raw: '_[12:00 AM, Mon, Old Pier]_',
      expected: Object.freeze({
        hours: 0,
        minutes: 0,
        timeOfDay: null,
        explicitDay: null,
        dayOfWeek: 'Monday',
        location: 'Old Pier',
        rawHeader: '_[12:00 AM, Mon, Old Pier]_',
      }),
    }),
    Object.freeze({
      raw: '**[12:30 PM, Room 4, Laura\'s Inn]**',
      expected: Object.freeze({
        hours: 12,
        minutes: 30,
        timeOfDay: null,
        explicitDay: null,
        dayOfWeek: null,
        location: "Room 4, Laura's Inn",
        rawHeader: "**[12:30 PM, Room 4, Laura's Inn]**",
      }),
    }),
    Object.freeze({
      raw: '*[08:00]*',
      expected: Object.freeze({
        hours: 8,
        minutes: 0,
        timeOfDay: null,
        explicitDay: null,
        dayOfWeek: null,
        location: null,
        rawHeader: '*[08:00]*',
      }),
    }),
    Object.freeze({
      raw: '*[Day 3, Dawn, North Gate]*',
      expected: Object.freeze({
        hours: null,
        minutes: null,
        timeOfDay: TimeOfDay.Dawn,
        explicitDay: 3,
        dayOfWeek: null,
        location: 'North Gate',
        rawHeader: '*[Day 3, Dawn, North Gate]*',
      }),
    }),
    Object.freeze({
      raw: '*[09:15, Morning, Tuesday, Haifa University]*',
      expected: Object.freeze({
        hours: 9,
        minutes: 15,
        timeOfDay: TimeOfDay.Morning,
        explicitDay: null,
        dayOfWeek: 'Tuesday',
        location: 'Haifa University',
        rawHeader: '*[09:15, Morning, Tuesday, Haifa University]*',
      }),
    }),
    Object.freeze({
      raw: '*[Day 2, 09:15, Morning, Tuesday, Haifa University]*',
      expected: Object.freeze({
        hours: 9,
        minutes: 15,
        timeOfDay: TimeOfDay.Morning,
        explicitDay: 2,
        dayOfWeek: 'Tuesday',
        location: 'Haifa University',
        rawHeader: '*[Day 2, 09:15, Morning, Tuesday, Haifa University]*',
      }),
    }),
  ]),
  RejectedHeaders: Object.freeze([
    '',
    '   ',
    '[quietly]',
    '[OOC: pause]',
    'She smiled. *[09:15, Tavern]*',
    '[09:15] She walked in.',
    '*[09:15, Tavern]',
    '[09:15, , Tavern]',
    '[09:15, 10:30, Tavern]',
    '[Morning, Noon, Tavern]',
    '[09:15, Day 1, Day 2]',
    '[09:15, Day 0, Tavern]',
    '*[09:15, Day 9999999999999999999, Tavern]*',
    '[09:15, Day 9007199254740992, Tavern]',
    '[09:15, Mon, Tue]',
    '[13:00 PM, Tavern]',
    '[0:30 AM, Tavern]',
    '[24:00, Tavern]',
    '[12:60, Tavern]',
    '[9:5, Tavern]',
    '[09:15, <script>]',
    '[09:15, bad>tag]',
    '[09:15, bad\u0007bell]',
    `[09:15, Morning, Tuesday, Room 4, Ward, ${'A'.repeat(10)}]`,
    `[09:15, ${'L'.repeat(121)}]`,
  ]),
  ExpectedDefaultTable: Object.freeze({
    empty: Object.freeze({
      indoors: Object.freeze({ day: 30, night: 40 }),
      outdoors: Object.freeze({ day: 20, night: 30 }),
    }),
    sparse: Object.freeze({
      indoors: Object.freeze({ day: 15, night: 20 }),
      outdoors: Object.freeze({ day: 12, night: 15 }),
    }),
    busy: Object.freeze({
      indoors: Object.freeze({ day: 8, night: 12 }),
      outdoors: Object.freeze({ day: 6, night: 10 }),
    }),
    packed: Object.freeze({
      indoors: Object.freeze({ day: 5, night: 6 }),
      outdoors: Object.freeze({ day: 4, night: 5 }),
    }),
  }),
  CustomOddsValue: 77,
  NeverOddsValue: 0,
  MaxOddsValue: 10000,
  GeneratorConfigReply: '<forced_relation>Friendly</forced_relation><group_size min="1" max="2"/><region_notes>Keep</region_notes><species label="Human" weight="100"/>',
  DefaultModels: Object.freeze({
    director: 'openrouter/director',
    composer: 'openrouter/composer',
    main: 'openrouter/main',
    recurring: 'openrouter/recurring',
    scribe: 'openrouter/scribe',
    brainRound: 'openrouter/brain',
  }),
  ApiKey: 'sk-test-stage3-core-000',
  CampaignTitle: 'Stage 3 Core Campaign',
  LocationTavern: 'Rusty Anchor',
  LocationAlley: 'Muddy Alley',
  PlayerSlug: 'kestrel',
  PlayerName: 'Kestrel',
  UserTurnText: 'Order ale.',
  AssistantTurnText: 'The barkeep slides a mug over.',
  FactKeyWeather: '  Weather ',
  FactKeyWeatherNormalized: 'weather',
  FactTextStorm: '  Heavy rain drumming on the shutters.  ',
  FactTextStormNormalized: 'Heavy rain drumming on the shutters.',
  FactKeyLamp: 'oil-lamp',
  FactTextLamp: 'Flickering on the wall.',
  FactKeyColon: 'bad:key',
  FactKeyAngle: 'bad<key',
  LongTextChar: 'x',
  LegacyDbPrefix: 'worlds-stage3-core-',
  LegacyDbFile: 'legacy-scene.sqlite',
  TempHttpPrefix: 'worlds-stage3-http-',
  CampaignsRoute: '/api/campaigns',
  FromWizardRoute: '/api/campaigns/from-wizard',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  CustomTimeRollOdds: 7,
  BadBooleans: Object.freeze(['true', 1, null, {}]),
  MissingEnvField: 'missing',
  FinishReasonStop: 'stop',
  LocalDirName: 'local',
  PublicDirName: 'public',
  DbFileName: 'worlds.sqlite',
  SecretsFileName: 'secrets.json',
  SyncStateFileName: 'sync-state.json',
  ConflictsDirName: 'conflicts',
  UpdateSceneSql: 'UPDATE campaigns SET scene_state_json = ? WHERE id = ?',
});

/**
 * @returns {EncounterConfig}
 * @throws {TypeError | RangeError}
 */
function buildCustomTableConfig() {
  const customTable = EncounterConfig.defaultEncounterTable();
  customTable[BusyLevel.Empty][SceneSetting.Indoors][Daylight.Day] = Fixture.NeverOddsValue;
  customTable[BusyLevel.Packed][SceneSetting.Outdoors][Daylight.Night] = Fixture.CustomOddsValue;
  return EncounterConfig.fromObject({ encounterTable: customTable });
}

/**
 * @returns {Promise<{store: SqliteStore, server: WorldsServer, started: {url: string, csrfToken: string}, headers: Record<string, string>}>}
 * @throws {Error}
 */
async function startIsolatedHttpServer() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), Fixture.TempHttpPrefix));
  tempDirs.push(tempRoot);
  const localDir = path.join(tempRoot, Fixture.LocalDirName);
  const publicDir = path.join(tempRoot, Fixture.PublicDirName);
  fs.mkdirSync(localDir, { recursive: true });
  fs.mkdirSync(publicDir, { recursive: true });
  const serverConfig = {
    port: Fixture.Zero,
    rootDir: tempRoot,
    localDir,
    dbPath: path.join(localDir, Fixture.DbFileName),
    secretsPath: path.join(localDir, Fixture.SecretsFileName),
    syncStatePath: path.join(localDir, Fixture.SyncStateFileName),
    conflictsDir: path.join(localDir, Fixture.ConflictsDirName),
    envApiKey: Fixture.ApiKey,
    r2: null,
  };
  const store = new SqliteStore(Fixture.MemoryDb);
  store.updateSettings({ models: { ...Fixture.DefaultModels } });
  const client = new OpenRouterClient({
    apiKeyProvider: () => Fixture.ApiKey,
    fetchImpl: async () => new Response(Fixture.MissingEnvField, { status: Fixture.BadStatus }),
  });
  const fake = createFakeModelCatalog({
    modelIds: Object.values(Fixture.DefaultModels),
  });
  await fake.catalog.listModels();
  const server = await WorldsServer.create({
    config: Object.freeze(serverConfig),
    store,
    client,
    publicDir,
    modelCatalog: fake.catalog,
  });
  const started = await server.start();
  serverCleanups.push(async () => {
    await server.stop();
    store.close();
  });
  const headers = {
    [Fixture.OriginHeader]: started.url,
    [Fixture.CsrfHeader]: started.csrfToken,
    [Fixture.ContentTypeHeader]: Fixture.JsonMime,
  };
  return { store, server, started, headers };
}

/**
 * @param {{started: {url: string}, headers: Record<string, string>}} context
 * @param {string} method
 * @param {string} routePath
 * @param {unknown} payload
 * @returns {Promise<{status: number, json: any}>}
 * @throws {Error}
 */
async function sendJson(context, method, routePath, payload) {
  const response = await fetch(`${context.started.url}${routePath}`, {
    method,
    headers: context.headers,
    body: JSON.stringify(payload),
  });
  const json = await response.json();
  return { status: response.status, json };
}

after(async () => {
  for (const cleanup of serverCleanups) {
    await cleanup();
  }
  for (const tempDir of tempDirs) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('Stage 3 enums', () => {
  it('freezes BusyLevel, SceneSetting, Daylight, and TurnDuration and rejects invalid or prototype keys', () => {
    assert.equal(Object.isFrozen(BusyLevel), true);
    assert.equal(Object.isFrozen(BusyLevel.AllValues), true);
    assert.equal(Object.isFrozen(SceneSetting), true);
    assert.equal(Object.isFrozen(SceneSetting.AllValues), true);
    assert.equal(Object.isFrozen(Daylight), true);
    assert.equal(Object.isFrozen(Daylight.AllValues), true);
    assert.equal(Object.isFrozen(TurnDuration), true);
    assert.equal(Object.isFrozen(TurnDuration.AllValues), true);

    for (const value of BusyLevel.AllValues) {
      assert.equal(BusyLevel.label(value), Fixture.BusyLabels[value]);
      assert.equal(BusyLevel.fromName(Fixture.BusyLabels[value]), value);
    }
    assert.equal(BusyLevel.fromName(Fixture.PaddedBusy), BusyLevel.Busy);

    for (const value of SceneSetting.AllValues) {
      assert.equal(SceneSetting.label(value), Fixture.SettingLabels[value]);
      assert.equal(SceneSetting.fromName(Fixture.SettingLabels[value]), value);
    }
    assert.equal(SceneSetting.fromName(Fixture.PaddedSetting), SceneSetting.Outdoors);

    for (const value of Daylight.AllValues) {
      assert.equal(Daylight.label(value), Fixture.DaylightLabels[value]);
      assert.equal(Daylight.fromName(Fixture.DaylightLabels[value]), value);
    }
    assert.equal(Daylight.fromName(Fixture.PaddedDaylight), Daylight.Night);

    for (const timeValue of TimeOfDay.Order) {
      assert.equal(Daylight.fromTimeOfDay(timeValue), Fixture.DaylightByTime[timeValue]);
    }

    assert.equal(TurnDuration.Default, TurnDuration.Moment);
    assert.equal(TurnDuration.NarrationMinimum, TurnDuration.Short);
    for (const value of TurnDuration.AllValues) {
      assert.equal(TurnDuration.label(value), Fixture.DurationLabels[value]);
      assert.equal(TurnDuration.minutes(value), Fixture.DurationMinutes[value]);
      assert.equal(TurnDuration.fromName(Fixture.DurationLabels[value]), value);
    }
    assert.equal(TurnDuration.fromName(Fixture.PaddedDuration), TurnDuration.Long);

    const enumList = [BusyLevel, SceneSetting, Daylight, TurnDuration];
    for (const enumObj of enumList) {
      assert.throws(() => enumObj.fromName(Fixture.NonStringArg), TypeError);
      for (const badKey of Fixture.PrototypeKeys) {
        assert.throws(() => enumObj.label(badKey), RangeError);
        assert.equal(enumObj.fromName(badKey), null);
      }
      assert.throws(() => enumObj.label(null), RangeError);
    }
    for (const badKey of Fixture.PrototypeKeys) {
      assert.throws(() => Daylight.fromTimeOfDay(badKey), RangeError);
      assert.throws(() => TurnDuration.minutes(badKey), RangeError);
    }
  });
});

describe('Clock 24-hour schedule, addMinutes, fromWallClock, and advanceWeekday', () => {
  it('defines exact 1440-minute slot durations and validates slotMinutes in Clock.of and compare', () => {
    let totalMinutes = Fixture.Zero;
    for (const timeValue of TimeOfDay.Order) {
      const duration = Clock.slotDurationMinutes(timeValue);
      assert.equal(duration, Fixture.SlotDurations[timeValue]);
      totalMinutes += duration;
    }
    assert.equal(totalMinutes, Fixture.MinutesPerDay);
    for (const badKey of Fixture.PrototypeKeys) {
      assert.throws(() => Clock.slotDurationMinutes(badKey), RangeError);
    }

    const dawnStart = Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Dawn));
    const dawnLate = Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Dawn), Fixture.Fifty);
    assert.equal(dawnStart.slotMinutes, Fixture.Zero);
    assert.equal(dawnLate.slotMinutes, Fixture.Fifty);
    assert.ok(Clock.compare(dawnStart, dawnLate) < Fixture.Zero);
    assert.ok(Clock.compare(dawnLate, dawnStart) > Fixture.Zero);

    assert.throws(() => Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Dawn), Fixture.Sixty), RangeError);
    assert.throws(() => Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Dawn), -Fixture.One), RangeError);
    assert.throws(() => Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Dawn), Fixture.PaddedBusy), TypeError);

    const advanced = Clock.advance(dawnLate, Fixture.One);
    assert.deepEqual(advanced, Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Morning), Fixture.Zero));
  });

  it('adds minutes across slots, midnight boundaries, and full multi-day rollovers', () => {
    const dawnLate = Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Dawn), Fixture.Fifty);
    assert.deepEqual(
      Clock.addMinutes(dawnLate, Fixture.Twenty),
      Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Morning), Fixture.Ten),
    );
    assert.deepEqual(Clock.addMinutes(dawnLate, Fixture.Zero), dawnLate);

    const midnightLate = Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Midnight), Fixture.TwoNinety);
    assert.deepEqual(
      Clock.addMinutes(midnightLate, Fixture.Twenty),
      Clock.of(Fixture.Two, TimeOfDay.label(TimeOfDay.Dawn), Fixture.Ten),
    );

    const morningMid = Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Morning), Fixture.OneFifty);
    assert.deepEqual(
      Clock.addMinutes(morningMid, Fixture.MinutesPerDay * Fixture.Two),
      Clock.of(Fixture.Three, TimeOfDay.label(TimeOfDay.Morning), Fixture.OneFifty),
    );

    for (const badCount of Fixture.BadCounts) {
      assert.throws(() => Clock.addMinutes(morningMid, badCount), RangeError);
    }
  });

  it('maps wall clock times, rolls forward on wrap without explicitDay, and honors explicitDay verbatim', () => {
    const dayOneNight = Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Night));
    assert.deepEqual(
      Clock.fromWallClock({
        currentClock: dayOneNight,
        hours: Fixture.WallClockHours.Morning,
        minutes: Fixture.Thirty,
      }),
      Clock.of(Fixture.Two, TimeOfDay.label(TimeOfDay.Morning), Fixture.OneFifty),
    );

    assert.deepEqual(
      Clock.fromWallClock({
        currentClock: dayOneNight,
        hours: Fixture.WallClockHours.LateNight,
        minutes: Fixture.Thirty,
      }),
      Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Midnight), Fixture.Ninety),
    );

    const dayOneMidnightTwoAm = Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Midnight), Fixture.OneTwenty);
    assert.deepEqual(
      Clock.fromWallClock({
        currentClock: dayOneMidnightTwoAm,
        hours: Fixture.WallClockHours.LateNight,
        minutes: Fixture.Thirty,
      }),
      Clock.of(Fixture.Two, TimeOfDay.label(TimeOfDay.Midnight), Fixture.Ninety),
    );

    const dayThreeEvening = Clock.of(Fixture.Three, TimeOfDay.label(TimeOfDay.Evening));
    assert.deepEqual(
      Clock.fromWallClock({
        currentClock: dayThreeEvening,
        hours: Fixture.WallClockHours.Morning,
        minutes: Fixture.Zero,
        explicitDay: Fixture.One,
      }),
      Clock.of(Fixture.One, TimeOfDay.label(TimeOfDay.Morning), Fixture.OneTwenty),
    );

    assert.equal(
      Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.Midnight, minutes: Fixture.Zero }).timeOfDay,
      TimeOfDay.Midnight,
    );
    assert.equal(
      Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.BeforeDawn, minutes: Fixture.Fifty }).timeOfDay,
      TimeOfDay.Midnight,
    );
    assert.equal(
      Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.Dawn, minutes: Fixture.Zero }).timeOfDay,
      TimeOfDay.Dawn,
    );
    assert.equal(
      Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.Noon, minutes: Fixture.Zero }).timeOfDay,
      TimeOfDay.Noon,
    );
    assert.equal(
      Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.Afternoon, minutes: Fixture.Zero }).timeOfDay,
      TimeOfDay.Afternoon,
    );
    assert.equal(
      Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.Dusk, minutes: Fixture.Zero }).timeOfDay,
      TimeOfDay.Dusk,
    );
    assert.equal(
      Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.Evening, minutes: Fixture.Zero }).timeOfDay,
      TimeOfDay.Evening,
    );
    assert.equal(
      Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.Night, minutes: Fixture.Zero }).timeOfDay,
      TimeOfDay.Night,
    );

    for (const badHour of Fixture.BadHours) {
      assert.throws(
        () => Clock.fromWallClock({ currentClock: dayOneNight, hours: badHour, minutes: Fixture.Zero }),
        RangeError,
      );
    }
    for (const badMinute of Fixture.BadMinutes) {
      assert.throws(
        () => Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.Dawn, minutes: badMinute }),
        RangeError,
      );
    }
    assert.throws(
      () => Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.Dawn, minutes: Fixture.Zero, explicitDay: Fixture.Zero }),
      RangeError,
    );
    assert.throws(
      () => Clock.fromWallClock({ currentClock: dayOneNight, hours: Fixture.WallClockHours.Dawn, minutes: Fixture.Zero, explicitDay: Fixture.PaddedBusy }),
      TypeError,
    );
    assert.throws(() => Clock.fromWallClock(null), TypeError);
  });

  it('advances standard weekdays and leaves non-standard or zero-delta weekdays unchanged', () => {
    assert.equal(Clock.advanceWeekday(Fixture.WeekdayTuesdayLower, Fixture.One), Fixture.WeekdayWednesday);
    assert.equal(Clock.advanceWeekday(Fixture.WeekdaySunday, Fixture.One), Fixture.WeekdayMonday);
    assert.equal(Clock.advanceWeekday(Fixture.WeekdayFriday, Fixture.Seven), Fixture.WeekdayFriday);
    assert.equal(Clock.advanceWeekday(Fixture.WeekdayTuesday, Fixture.Zero), Fixture.WeekdayTuesday);
    assert.equal(Clock.advanceWeekday(Fixture.WeekdayTuesday, -Fixture.Two), Fixture.WeekdayTuesday);
    assert.equal(Clock.advanceWeekday(Fixture.FantasyWeekday, Fixture.Two), Fixture.FantasyWeekday);
    assert.equal(Clock.advanceWeekday(null, Fixture.Three), null);
    assert.throws(() => Clock.advanceWeekday(Fixture.WeekdayMonday, Fixture.PaddedBusy), TypeError);
    assert.throws(() => Clock.advanceWeekday(Fixture.WeekdayMonday, Number.NaN), RangeError);
  });
});

describe('PlayerSceneHeader.parse', () => {
  it('parses valid leading/standalone headers and rejects malformed or non-header brackets', () => {
    for (const validCase of Fixture.ValidHeaders) {
      const parsed = PlayerSceneHeader.parse(validCase.raw);
      assert.deepEqual(parsed, validCase.expected, validCase.raw);
      assert.equal(Object.isFrozen(parsed), true);
    }
    for (const invalidHeader of Fixture.RejectedHeaders) {
      assert.equal(PlayerSceneHeader.parse(invalidHeader), null, invalidHeader);
    }
    assert.throws(() => PlayerSceneHeader.parse(Fixture.NonStringArg), TypeError);
  });
});

describe('EncounterConfig 16-cell table and generator preservation', () => {
  it('hydrates default 16-cell table, evaluates oddsFor, and validates explicit tables strictly', () => {
    const defaults = EncounterConfig.defaultEncounterTable();
    assert.deepEqual(defaults, Fixture.ExpectedDefaultTable);
    defaults[BusyLevel.Empty][SceneSetting.Indoors][Daylight.Day] = Fixture.NeverOddsValue;
    assert.equal(
      EncounterConfig.defaultEncounterTable()[BusyLevel.Empty][SceneSetting.Indoors][Daylight.Day],
      Fixture.Thirty,
    );

    const legacyHydrated = EncounterConfig.fromJson('{}');
    assert.deepEqual(legacyHydrated.toObject().encounterTable, Fixture.ExpectedDefaultTable);
    assert.equal(
      legacyHydrated.oddsFor({
        busyLevel: BusyLevel.Busy,
        setting: SceneSetting.Outdoors,
        daylight: Daylight.Night,
      }),
      Fixture.Ten,
    );
    assert.equal(
      legacyHydrated.oddsFor({ busyLevel: null, setting: SceneSetting.Indoors, daylight: Daylight.Day }),
      null,
    );
    assert.equal(
      legacyHydrated.oddsFor({ busyLevel: BusyLevel.Empty, setting: null, daylight: Daylight.Day }),
      null,
    );

    const custom = buildCustomTableConfig();
    assert.equal(
      custom.oddsFor({
        busyLevel: BusyLevel.Empty,
        setting: SceneSetting.Indoors,
        daylight: Daylight.Day,
      }),
      Fixture.NeverOddsValue,
    );
    assert.equal(
      custom.oddsFor({
        busyLevel: BusyLevel.Packed,
        setting: SceneSetting.Outdoors,
        daylight: Daylight.Night,
      }),
      Fixture.CustomOddsValue,
    );

    assert.throws(() => EncounterConfig.fromObject({ encounterTable: null }), TypeError);
    assert.throws(() => EncounterConfig.fromObject({ encounterTable: {} }), RangeError);

    const missingSettingTable = EncounterConfig.defaultEncounterTable();
    delete missingSettingTable[BusyLevel.Empty][SceneSetting.Indoors];
    assert.throws(() => EncounterConfig.fromObject({ encounterTable: missingSettingTable }), RangeError);

    const extraKeyTable = EncounterConfig.defaultEncounterTable();
    extraKeyTable[BusyLevel.Empty][SceneSetting.Indoors][Fixture.MissingEnvField] = Fixture.One;
    assert.throws(() => EncounterConfig.fromObject({ encounterTable: extraKeyTable }), RangeError);

    const outOfRangeTable = EncounterConfig.defaultEncounterTable();
    outOfRangeTable[BusyLevel.Busy][SceneSetting.Outdoors][Daylight.Day] = Fixture.MaxOddsValue + Fixture.One;
    assert.throws(() => EncounterConfig.fromObject({ encounterTable: outOfRangeTable }), RangeError);

    const negativeTable = EncounterConfig.defaultEncounterTable();
    negativeTable[BusyLevel.Busy][SceneSetting.Outdoors][Daylight.Day] = -Fixture.One;
    assert.throws(() => EncounterConfig.fromObject({ encounterTable: negativeTable }), RangeError);

    for (const badKey of Fixture.PrototypeKeys) {
      assert.throws(
        () => custom.oddsFor({ busyLevel: badKey, setting: SceneSetting.Indoors, daylight: Daylight.Day }),
        RangeError,
      );
      assert.throws(
        () => custom.oddsFor({ busyLevel: BusyLevel.Empty, setting: badKey, daylight: Daylight.Day }),
        RangeError,
      );
      assert.throws(
        () => custom.oddsFor({ busyLevel: BusyLevel.Empty, setting: SceneSetting.Indoors, daylight: badKey }),
        RangeError,
      );
    }
  });

  it('preserves currentConfig.encounterTable in CampaignGeneratorService.generateEncounterConfig', async () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      store.updateSettings({ models: { ...Fixture.DefaultModels } });
      const client = new OpenRouterClient({
        apiKeyProvider: () => Fixture.ApiKey,
        fetchImpl: async () => new Response(
          JSON.stringify({
            choices: [{ message: { content: Fixture.GeneratorConfigReply }, finish_reason: Fixture.FinishReasonStop }],
            usage: { prompt_tokens: Fixture.Ten, completion_tokens: Fixture.Ten, cost: Fixture.Zero },
          }),
          { status: Fixture.OkStatus, headers: { [Fixture.ContentTypeHeader]: Fixture.JsonMime } },
        ),
      });
      const fake = createFakeModelCatalog({ modelIds: Object.values(Fixture.DefaultModels) });
      const service = new CampaignGeneratorService({ store, client, modelCatalog: fake.catalog });
      const customConfig = buildCustomTableConfig();

      const generated = await service.generateEncounterConfig({ currentConfig: customConfig });
      assert.deepEqual(generated.encounterTable, customConfig.toObject().encounterTable);
      assert.equal(Object.isFrozen(generated.encounterTable), true);
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore and HTTP API Stage 3 sceneState and autoAdvanceClock', () => {
  it('persists new sceneState fields, resets slotMinutes on manual timeLabel edit, clamps legacy overflow, and restores on turn delete', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Fixture.LegacyDbPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, Fixture.LegacyDbFile);

    const store = new SqliteStore(dbPath);
    let campaign;
    let player;
    try {
      campaign = store.createCampaign({
        title: Fixture.CampaignTitle,
        campaignType: CampaignType.Solo,
        sceneState: {
          sceneNumber: Fixture.One,
          day: Fixture.One,
          timeLabel: TimeOfDay.label(TimeOfDay.Morning),
          slotMinutes: Fixture.OneFifty,
          dayOfWeek: `  ${Fixture.WeekdayTuesday}  `,
          location: Fixture.LocationTavern,
          sceneType: SceneType.Public,
          busyLevel: BusyLevel.Busy,
          setting: SceneSetting.Indoors,
          facts: [
            { key: Fixture.FactKeyWeather, text: Fixture.FactTextStorm },
          ],
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      assert.equal(campaign.autoAdvanceClock, true);
      assert.equal(campaign.sceneState.slotMinutes, Fixture.OneFifty);
      assert.equal(campaign.sceneState.dayOfWeek, Fixture.WeekdayTuesday);
      assert.equal(campaign.sceneState.busyLevel, BusyLevel.Busy);
      assert.equal(campaign.sceneState.setting, SceneSetting.Indoors);
      assert.equal(Object.isFrozen(campaign.sceneState.facts), true);
      assert.deepEqual(campaign.sceneState.facts, [
        { key: Fixture.FactKeyWeatherNormalized, text: Fixture.FactTextStormNormalized },
      ]);

      const sameTimeUpdate = store.updateCampaign(campaign.id, {
        sceneState: { timeLabel: TimeOfDay.label(TimeOfDay.Morning) },
      });
      assert.equal(sameTimeUpdate.sceneState.slotMinutes, Fixture.OneFifty);

      const manualTimeEdit = store.updateCampaign(campaign.id, {
        sceneState: { timeLabel: TimeOfDay.label(TimeOfDay.Dawn) },
      });
      assert.equal(manualTimeEdit.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Dawn));
      assert.equal(manualTimeEdit.sceneState.slotMinutes, Fixture.Zero);

      player = store.createCharacter(campaign.id, {
        slug: Fixture.PlayerSlug,
        name: Fixture.PlayerName,
        isPlayer: true,
      });
      const updatedBeforeTurn = store.updateCampaign(campaign.id, {
        playerCharacterId: player.id,
        sceneState: {
          timeLabel: TimeOfDay.label(TimeOfDay.Morning),
          slotMinutes: Fixture.Ninety,
        },
      });
      const nextSceneState = {
        ...updatedBeforeTurn.sceneState,
        sceneNumber: Fixture.Two,
        location: Fixture.LocationAlley,
        timeLabel: TimeOfDay.label(TimeOfDay.Noon),
        slotMinutes: Fixture.Forty,
        dayOfWeek: Fixture.WeekdayWednesday,
        busyLevel: BusyLevel.Empty,
        setting: SceneSetting.Outdoors,
        facts: [{ key: Fixture.FactKeyLamp, text: Fixture.FactTextLamp }],
      };
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: Fixture.UserTurnText, witnessIds: [player.id] },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: Fixture.UserTurnText,
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: Fixture.AssistantTurnText, witnessIds: [player.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: TimeOfDay.label(TimeOfDay.Morning),
            text: Fixture.AssistantTurnText,
          },
        ],
        nextSceneState,
      });
      assert.equal(store.getCampaign(campaign.id).sceneState.slotMinutes, Fixture.Forty);
      assert.equal(store.getCampaign(campaign.id).sceneState.busyLevel, BusyLevel.Empty);
      assert.equal(store.getCampaign(campaign.id).sceneState.setting, SceneSetting.Outdoors);

      const deleted = store.deleteLastTurnPair(campaign.id);
      assert.deepEqual(deleted.restoredSceneState, updatedBeforeTurn.sceneState);
      assert.deepEqual(store.getCampaign(campaign.id).sceneState, updatedBeforeTurn.sceneState);

      assert.throws(
        () => store.updateCampaign(campaign.id, { sceneState: { slotMinutes: Fixture.ThreeHundred } }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaign.id, { sceneState: { dayOfWeek: Fixture.LongTextChar.repeat(Fixture.Forty) } }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaign.id, { sceneState: { busyLevel: Fixture.MissingEnvField } }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaign.id, { sceneState: { setting: Fixture.MissingEnvField } }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaign.id, { sceneState: { facts: [{ key: Fixture.FactKeyColon, text: Fixture.FactTextLamp }] } }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaign.id, { sceneState: { facts: [{ key: Fixture.FactKeyAngle, text: Fixture.FactTextLamp }] } }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaign.id, {
          sceneState: {
            facts: [
              { key: Fixture.FactKeyLamp, text: Fixture.FactTextLamp },
              { key: Fixture.FactKeyLamp.toUpperCase(), text: Fixture.FactTextStormNormalized },
            ],
          },
        }),
        RangeError,
      );
      const tooManyFacts = Array.from(
        { length: Fixture.Twenty + Fixture.One },
        (unusedItem, index) => ({ key: `fact-${index}`, text: Fixture.FactTextLamp }),
      );
      assert.throws(
        () => store.updateCampaign(campaign.id, { sceneState: { facts: tooManyFacts } }),
        RangeError,
      );
    } finally {
      store.close();
    }

    const overflowScene = {
      ...campaign.sceneState,
      timeLabel: TimeOfDay.label(TimeOfDay.Dawn),
      slotMinutes: Fixture.TwoHundred,
    };
    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.prepare(Fixture.UpdateSceneSql).run(JSON.stringify(overflowScene), campaign.id);
    } finally {
      rawDb.close();
    }

    const legacyStore = new SqliteStore(dbPath);
    try {
      const hydrated = legacyStore.getCampaign(campaign.id);
      assert.equal(hydrated.sceneState.slotMinutes, Fixture.Zero);
    } finally {
      legacyStore.close();
    }
  });

  it('maps autoAdvanceClock over timeRollOdds across store and HTTP create, wizard, and patch', async () => {
    const context = await startIsolatedHttpServer();
    const defaultOdds = new RuleDefaults().timeRollOdds();

    const createdOff = await sendJson(context, Fixture.MethodPost, Fixture.CampaignsRoute, {
      title: Fixture.CampaignTitle,
      autoAdvanceClock: false,
      timeRollOdds: Fixture.CustomTimeRollOdds,
    });
    assert.equal(createdOff.status, Fixture.CreatedStatus);
    assert.equal(createdOff.json.autoAdvanceClock, false);
    assert.equal(createdOff.json.timeRollOdds, Fixture.Zero);

    const createdOn = await sendJson(context, Fixture.MethodPost, Fixture.CampaignsRoute, {
      title: Fixture.CampaignTitle,
      autoAdvanceClock: true,
    });
    assert.equal(createdOn.status, Fixture.CreatedStatus);
    assert.equal(createdOn.json.autoAdvanceClock, true);
    assert.equal(createdOn.json.timeRollOdds, defaultOdds);

    const wizardOff = await sendJson(context, Fixture.MethodPost, Fixture.FromWizardRoute, {
      title: Fixture.CampaignTitle,
      campaignType: CampaignType.Solo,
      autoAdvanceClock: false,
      sceneState: {
        sceneNumber: Fixture.One,
        day: Fixture.One,
        timeLabel: TimeOfDay.label(TimeOfDay.Morning),
        dayOfWeek: Fixture.WeekdayFriday,
        location: Fixture.LocationTavern,
        sceneType: SceneType.Public,
        busyLevel: BusyLevel.Sparse,
        setting: SceneSetting.Indoors,
        facts: [{ key: Fixture.FactKeyLamp, text: Fixture.FactTextLamp }],
        presentIds: [],
        remoteIds: [],
        offscreenNotes: {},
        activeWalkOns: [],
      },
    });
    assert.equal(wizardOff.status, Fixture.CreatedStatus);
    assert.equal(wizardOff.json.campaign.autoAdvanceClock, false);
    assert.equal(wizardOff.json.campaign.timeRollOdds, Fixture.Zero);
    assert.equal(wizardOff.json.campaign.sceneState.busyLevel, BusyLevel.Sparse);
    assert.equal(wizardOff.json.campaign.sceneState.setting, SceneSetting.Indoors);
    assert.equal(wizardOff.json.campaign.sceneState.dayOfWeek, Fixture.WeekdayFriday);

    const patchedOn = await sendJson(
      context,
      Fixture.MethodPatch,
      `${Fixture.CampaignsRoute}/${wizardOff.json.campaign.id}`,
      {
        autoAdvanceClock: true,
        sceneState: {
          busyLevel: BusyLevel.Packed,
          setting: SceneSetting.Outdoors,
          dayOfWeek: null,
          facts: [],
        },
      },
    );
    assert.equal(patchedOn.status, Fixture.OkStatus);
    assert.equal(patchedOn.json.autoAdvanceClock, true);
    assert.equal(patchedOn.json.timeRollOdds, defaultOdds);
    assert.equal(patchedOn.json.sceneState.busyLevel, BusyLevel.Packed);
    assert.equal(patchedOn.json.sceneState.setting, SceneSetting.Outdoors);
    assert.equal(patchedOn.json.sceneState.dayOfWeek, null);
    assert.deepEqual(patchedOn.json.sceneState.facts, []);

    for (const badBool of Fixture.BadBooleans) {
      const badCreate = await sendJson(context, Fixture.MethodPost, Fixture.CampaignsRoute, {
        title: Fixture.CampaignTitle,
        autoAdvanceClock: badBool,
      });
      assert.equal(badCreate.status, Fixture.BadStatus);

      const badPatch = await sendJson(
        context,
        Fixture.MethodPatch,
        `${Fixture.CampaignsRoute}/${createdOn.json.id}`,
        { autoAdvanceClock: badBool },
      );
      assert.equal(badPatch.status, Fixture.BadStatus);
    }

    const badFactsPatch = await sendJson(
      context,
      Fixture.MethodPatch,
      `${Fixture.CampaignsRoute}/${createdOn.json.id}`,
      { sceneState: { facts: [{ key: Fixture.FactKeyColon, text: Fixture.FactTextLamp }] } },
    );
    assert.equal(badFactsPatch.status, Fixture.BadStatus);

    const badTablePatch = await sendJson(
      context,
      Fixture.MethodPatch,
      `${Fixture.CampaignsRoute}/${createdOn.json.id}`,
      { encounterConfig: { encounterTable: {} } },
    );
    assert.equal(badTablePatch.status, Fixture.BadStatus);
  });
});
