import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { BusyLevel } from '../store/enums/BusyLevel.mjs';
import { Daylight } from '../store/enums/Daylight.mjs';
import { SceneSetting } from '../store/enums/SceneSetting.mjs';
import { SceneType } from '../store/enums/SceneType.mjs';
import { TimeOfDay } from '../store/enums/TimeOfDay.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';

export const EncounterRoller = Object.freeze({
  Settings: Object.freeze({
    TargetKindCast: 'cast',
    TargetKindStranger: 'stranger',
    StanceEnemy: 'enemy',
    StanceFriendly: 'friendly',
    StanceChatter: 'chatter',
    DefaultStances: Object.freeze([
      Object.freeze({ label: 'enemy', weight: 1 }),
      Object.freeze({ label: 'friendly', weight: 1 }),
      Object.freeze({ label: 'chatter', weight: 1 }),
    ]),
    PrivateEnemyWeightFactor: 0.25,
    HostileStancePattern: /\b(?:enemy|enemies|hostile|ambush|attacker|bandit|raider|assassin)\b/i,
    PrivateEnsembleStances: Object.freeze([
      Object.freeze({ label: 'enemy', weight: 0.25 }),
      Object.freeze({ label: 'friendly', weight: 1 }),
      Object.freeze({ label: 'chatter', weight: 1 }),
    ]),
    Zero: 0,
    One: 1,
    MaxProfiledSlots: 12,
    ResolveOptionsError: 'resolveOdds options must be a plain object.',
  }),

  /**
   * @param {string} sceneType
   * @param {number} publicOdds
   * @param {number} privateOdds
   * @returns {void}
   * @throws {RangeError}
   */
  validateBaseOdds(sceneType, publicOdds, privateOdds) {
    SceneType.label(sceneType);
    if (!Number.isInteger(publicOdds) || publicOdds < EncounterRoller.Settings.Zero) {
      throw new RangeError(`publicOdds must be a non-negative integer: ${String(publicOdds)}`);
    }
    if (!Number.isInteger(privateOdds) || privateOdds < EncounterRoller.Settings.Zero) {
      throw new RangeError(`privateOdds must be a non-negative integer: ${String(privateOdds)}`);
    }
  },

  /**
   * @param {{sceneType: string, publicOdds: number, privateOdds: number, encounterConfig?: EncounterConfig | Record<string, unknown> | null, busyLevel?: string | null, setting?: string | null, timeLabel?: string | null}} [options]
   * @returns {number}
   * @throws {TypeError | RangeError}
   */
  resolveOdds(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(EncounterRoller.Settings.ResolveOptionsError);
    }
    const {
      sceneType,
      publicOdds,
      privateOdds,
      encounterConfig = null,
      busyLevel = null,
      setting = null,
      timeLabel = null,
    } = options;

    EncounterRoller.validateBaseOdds(sceneType, publicOdds, privateOdds);
    if (busyLevel !== null && busyLevel !== undefined) {
      BusyLevel.label(busyLevel);
    }
    if (setting !== null && setting !== undefined) {
      SceneSetting.label(setting);
    }
    const daylight = timeLabel !== null && timeLabel !== undefined
      ? Daylight.fromTimeOfDay(TimeOfDay.fromText(timeLabel))
      : Daylight.Day;
    const normalizedConfig = encounterConfig !== null
      ? EncounterConfig.fromObject(encounterConfig)
      : EncounterConfig.empty();
    const tableOdds = normalizedConfig.oddsFor({
      busyLevel: busyLevel ?? null,
      setting: setting ?? null,
      daylight,
    });
    if (tableOdds !== null) {
      return tableOdds;
    }
    return sceneType === SceneType.Private ? privateOdds : publicOdds;
  },

  /**
   * @param {() => number} random
   * @returns {number}
   * @throws {RangeError}
   */
  rollUnit(random) {
    const value = random();
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value >= 1) {
      throw new RangeError(`random() must return a finite number in [0, 1): ${String(value)}`);
    }
    return value;
  },

  /**
   * @param {number} odds
   * @param {() => number} random
   * @returns {boolean}
   * @throws {RangeError}
   */
  rollsOneIn(odds, random) {
    if (odds <= 0) {
      return false;
    }
    return EncounterRoller.rollUnit(random) < 1 / odds;
  },

  /**
   * @param {ReadonlyArray<{label: string, weight: number}>} entries
   * @param {() => number} [random]
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  pickWeighted(entries, random = Math.random) {
    if (!Array.isArray(entries)) {
      throw new TypeError('entries must be an array.');
    }
    if (typeof random !== 'function') {
      throw new TypeError('random must be a function.');
    }
    if (entries.length === 0) {
      return null;
    }

    let totalWeight = 0;
    for (const entry of entries) {
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
        throw new TypeError('Each weighted entry must be an object.');
      }
      if (typeof entry.label !== 'string') {
        throw new TypeError('Each weighted entry must have a string label.');
      }
      if (typeof entry.weight !== 'number' || !Number.isFinite(entry.weight) || entry.weight <= 0) {
        throw new RangeError(`Weighted entry weight must be a positive finite number: ${String(entry.weight)}`);
      }
      totalWeight += entry.weight;
    }

    const draw = EncounterRoller.rollUnit(random);
    const targetWeight = draw * totalWeight;
    let cumulativeWeight = 0;
    for (const entry of entries) {
      cumulativeWeight += entry.weight;
      if (targetWeight < cumulativeWeight) {
        return entry.label;
      }
    }
    return entries[entries.length - 1].label;
  },

  /**
   * @param {{mode: string, sceneType: string, publicOdds: number, privateOdds: number, absentCast?: ReadonlyArray<unknown>, encounterConfig?: EncounterConfig | Record<string, unknown> | null, busyLevel?: string | null, setting?: string | null, timeLabel?: string | null, random?: () => number}} [options]
   * @returns {Readonly<{triggered: boolean, forced: boolean, plausibilityRequired: boolean, targetKind: 'cast' | 'stranger' | null, stance: string | null}>}
   * @throws {TypeError | RangeError}
   */
  rollEncounter(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('Encounter options must be a plain object.');
    }

    const {
      mode,
      sceneType,
      publicOdds,
      privateOdds,
      absentCast = [],
      encounterConfig = null,
      busyLevel = null,
      setting = null,
      timeLabel = null,
      random = Math.random,
    } = options;

    TurnMode.label(mode);
    if (!Array.isArray(absentCast)) {
      throw new TypeError('absentCast must be an array.');
    }
    if (typeof random !== 'function') {
      throw new TypeError('random must be a function.');
    }

    const normalizedConfig = encounterConfig !== null
      ? EncounterConfig.fromObject(encounterConfig)
      : EncounterConfig.empty();
    const odds = EncounterRoller.resolveOdds({
      sceneType,
      publicOdds,
      privateOdds,
      encounterConfig: normalizedConfig,
      busyLevel,
      setting,
      timeLabel,
    });

    if (mode === TurnMode.Narrator) {
      return Object.freeze({
        triggered: false,
        forced: false,
        plausibilityRequired: false,
        targetKind: null,
        stance: null,
      });
    }

    if (mode === TurnMode.Normal) {
      if (!EncounterRoller.rollsOneIn(odds, random)) {
        return Object.freeze({
          triggered: false,
          forced: false,
          plausibilityRequired: false,
          targetKind: null,
          stance: null,
        });
      }
    }

    const rollTarget = EncounterRoller.rollUnit(random);
    const targetKind = absentCast.length > 0 && rollTarget < 1 / 3
      ? EncounterRoller.Settings.TargetKindCast
      : EncounterRoller.Settings.TargetKindStranger;
    let stance;
    if (normalizedConfig.forcedRelation.length > 0) {
      stance = normalizedConfig.forcedRelation;
    } else if (sceneType === SceneType.Private) {
      stance = EncounterRoller.pickWeighted(EncounterRoller.Settings.PrivateEnsembleStances, random);
    } else {
      const rollStance = EncounterRoller.rollUnit(random);
      stance = EncounterRoller.Settings.StanceChatter;
      if (rollStance < 1 / 3) {
        stance = EncounterRoller.Settings.StanceEnemy;
      } else if (rollStance < 2 / 3) {
        stance = EncounterRoller.Settings.StanceFriendly;
      }
    }

    return Object.freeze({
      triggered: true,
      forced: mode === TurnMode.Encounter,
      plausibilityRequired: mode === TurnMode.Normal,
      targetKind,
      stance,
    });
  },

  /**
   * @param {{mode: string, sceneType: string, publicOdds: number, privateOdds: number, encounterConfig?: EncounterConfig | Record<string, unknown>, busyLevel?: string | null, setting?: string | null, timeLabel?: string | null, random?: () => number}} [options]
   * @returns {Readonly<{triggered: boolean, forced: boolean, plausibilityRequired: boolean, targetKind: 'stranger' | null, stance: string | null, slots: ReadonlyArray<Readonly<{index: number, species: string | null, gender: string | null, ageBracket: string | null}>>, groupCount: number, additionalCount: number}>}
   * @throws {TypeError | RangeError}
   */
  rollSoloEncounter(options = {}) {
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError('Solo encounter options must be a plain object.');
    }

    const {
      mode,
      sceneType,
      publicOdds,
      privateOdds,
      encounterConfig,
      busyLevel = null,
      setting = null,
      timeLabel = null,
      random = Math.random,
    } = options;

    TurnMode.label(mode);
    EncounterRoller.validateBaseOdds(sceneType, publicOdds, privateOdds);
    if (typeof random !== 'function') {
      throw new TypeError('random must be a function.');
    }

    const normalizedConfig = EncounterConfig.fromObject(encounterConfig);
    const odds = EncounterRoller.resolveOdds({
      sceneType,
      publicOdds,
      privateOdds,
      encounterConfig: normalizedConfig,
      busyLevel,
      setting,
      timeLabel,
    });

    if (mode === TurnMode.Narrator) {
      return Object.freeze({
        triggered: false,
        forced: false,
        plausibilityRequired: false,
        targetKind: null,
        stance: null,
        slots: Object.freeze([]),
        groupCount: EncounterRoller.Settings.Zero,
        additionalCount: EncounterRoller.Settings.Zero,
      });
    }

    if (mode === TurnMode.Normal) {
      if (!EncounterRoller.rollsOneIn(odds, random)) {
        return Object.freeze({
          triggered: false,
          forced: false,
          plausibilityRequired: false,
          targetKind: null,
          stance: null,
          slots: Object.freeze([]),
          groupCount: EncounterRoller.Settings.Zero,
          additionalCount: EncounterRoller.Settings.Zero,
        });
      }
    }

    const groupSpan = normalizedConfig.groupSizeMax - normalizedConfig.groupSizeMin + EncounterRoller.Settings.One;
    const groupCount = Math.min(
      normalizedConfig.groupSizeMax,
      normalizedConfig.groupSizeMin + Math.floor(EncounterRoller.rollUnit(random) * groupSpan),
    );
    const profiledCount = Math.min(groupCount, EncounterRoller.Settings.MaxProfiledSlots);
    const additionalCount = groupCount - profiledCount;
    let stance;
    if (normalizedConfig.forcedRelation.length > 0) {
      stance = normalizedConfig.forcedRelation;
    } else {
      const configuredStances = normalizedConfig.stances.length > 0
        ? normalizedConfig.stances
        : EncounterRoller.Settings.DefaultStances;
      const weightedStances = sceneType === SceneType.Private
        ? configuredStances.map((entry) => ({
            label: entry.label,
            weight: EncounterRoller.Settings.HostileStancePattern.test(entry.label)
              ? entry.weight * EncounterRoller.Settings.PrivateEnemyWeightFactor
              : entry.weight,
          }))
        : configuredStances;
      stance = EncounterRoller.pickWeighted(weightedStances, random);
    }

    const slots = [];
    for (
      let slotIndex = EncounterRoller.Settings.One;
      slotIndex <= profiledCount;
      slotIndex += EncounterRoller.Settings.One
    ) {
      const species = EncounterRoller.pickWeighted(normalizedConfig.species, random);
      const gender = EncounterRoller.pickWeighted(normalizedConfig.genders, random);
      const ageBracket = EncounterRoller.pickWeighted(normalizedConfig.ageBrackets, random);
      slots.push(
        Object.freeze({
          index: slotIndex,
          species,
          gender,
          ageBracket,
        }),
      );
    }

    return Object.freeze({
      triggered: true,
      forced: mode === TurnMode.Encounter,
      plausibilityRequired: mode === TurnMode.Normal,
      targetKind: EncounterRoller.Settings.TargetKindStranger,
      stance,
      slots: Object.freeze(slots),
      groupCount,
      additionalCount,
    });
  },
});
