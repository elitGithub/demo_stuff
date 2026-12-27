import { BusyLevel } from '../store/enums/BusyLevel.mjs';
import { SceneSetting } from '../store/enums/SceneSetting.mjs';
import { TimeCause } from '../store/enums/TimeCause.mjs';
import { TimeOfDay } from '../store/enums/TimeOfDay.mjs';
import { TurnDuration } from '../store/enums/TurnDuration.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';
import { Clock } from './Clock.mjs';
import { GlossaryMatcher } from './GlossaryMatcher.mjs';

export class SceneGate {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    MinContentWordLength: 3,
    MinFactKeyLength: 1,
    MaxFactKeyLength: 40,
    MaxFactTextLength: 200,
    MaxSceneFacts: 20,
    EmptyText: '',
    StringType: 'string',
    ObjectType: 'object',
    BooleanType: 'boolean',
    ClockLinePrefix: 'The clock moves to ',
    ClockLineDayInfix: ' of day ',
    ClockLineSuffix: ' this turn.',
    FactKeyForbiddenPattern: /[\p{Cc}<>:]/u,
    FactTextForbiddenPattern: /[\p{Cc}<>]/u,
    ExplicitTimeCuePattern: /(?:(?<!\bgood\s+)(?<![-\w])(?:dawn|morning|noon|afternoon|dusk|evening|night|midnight|sunrise|sunset|sundown|midday|twilight)(?![-\w])|\b\d{1,2}:\d{2}\b|\b\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)\b|\b(?:(?:next|following)\s+(?:day|morning|afternoon|evening|night|week)|(?:an?\s+hour|(?:two|three|four|five|six|seven|several|a\s+few|a\s+couple(?:\s+of)?|\d+)\s+(?:hours?|days?)|hours?)\s+later|hours\s+pass(?:ed)?|later\s+(?:that|in\s+the)|after\s+(?:breakfast|lunch|dinner|supper|dark)|at\s+sundown|by\s+nightfall|until\s+(?:dawn|morning|noon|afternoon|dusk|evening|night|nightfall|midnight|sunrise|sunset|sundown|dark|tomorrow|the\s+next)|sleep|slept|asleep|wake|woke|nap|rest\s+for\s+the\s+night|overnight)\b)/i,
    TravelCuePattern: /\b(?:walk(?:ed|ing)?\s+(?:to|into)|rid(?:e|ing)\s+(?:out\s+to|to|into)|rode\s+(?:out\s+to|to|into)|driv(?:e|ing)\s+(?:to|into)|drove\s+(?:to|into)|sail(?:ed|ing)?\s+(?:to|into)|head(?:ed|ing)?\s+(?:out\s+to|to|into)|travel(?:ed|led|ing|ling)?|arriv(?:e|ed|ing))\b/i,
    SleepOrLongSkipPattern: /\b(?:sleep|slept|overnight|next\s+day|next\s+morning|(?:hours?|days?)\s+later|long\s+wait|travel|journey)\b/i,
    StopWords: Object.freeze(new Set([
      'the',
      'and',
      'for',
      'with',
      'that',
      'this',
      'from',
      'have',
      'has',
      'had',
      'was',
      'were',
      'are',
      'not',
      'but',
      'you',
      'your',
      'his',
      'her',
      'its',
      'our',
      'their',
      'they',
      'them',
      'she',
      'him',
      'who',
      'what',
      'when',
      'where',
      'into',
      'onto',
      'about',
      'over',
      'under',
      'just',
      'then',
      'than',
      'only',
      'some',
      'very',
      'still',
      'here',
      'there',
    ])),
    RejectionKind: Object.freeze({
      Clock: 'clock',
      Location: 'location',
      Fact: 'fact',
      Busy: 'busy',
      Setting: 'setting',
      Place: 'place',
    }),
    RejectionReason: Object.freeze({
      PlayerHeaderBinding: 'player_header_binding',
      MissingPlayerTimeCue: 'missing_player_time_cue',
      StoryStepCapped: 'story_step_capped',
      MissingStoryTimeCause: 'missing_story_time_cause',
      InvalidKey: 'invalid_key',
      InvalidText: 'invalid_text',
      MaxFactsCap: 'max_facts_cap',
      FactUpdateBlocked: 'fact_update_blocked',
      FactDropBlocked: 'fact_drop_blocked',
      EnvironmentChangeBlocked: 'environment_change_blocked',
      InvalidPlaceType: 'invalid_place_type',
    }),
    AllowedOptionKeys: Object.freeze([
      'preState',
      'effectivePreState',
      'playerText',
      'mode',
      'playerHeader',
      'headerSceneChanged',
      'encounterArrived',
      'autoAdvanceClock',
      'plan',
      'inFlashback',
    ]),
    Errors: Object.freeze({
      OptionsType: 'SceneGate options must be a plain object.',
      UnknownOptionKeyPrefix: 'Unknown SceneGate option: ',
      PreStateType: 'preState must be an object.',
      EffectivePreStateType: 'effectivePreState must be an object.',
      PlanType: 'plan must be an object.',
      PlayerTextType: 'playerText must be a string.',
      PlayerHeaderType: 'playerHeader must be null or an object.',
      HeaderSceneChangedType: 'headerSceneChanged must be a boolean.',
      EncounterArrivedType: 'encounterArrived must be a boolean.',
      AutoAdvanceClockType: 'autoAdvanceClock must be a boolean.',
      InFlashbackType: 'inFlashback must be a boolean.',
    }),
  });

  /**
   * @param {unknown} value
   * @param {string} message
   * @returns {void}
   * @throws {TypeError}
   */
  static #requireObject(value, message) {
    if (value === null || typeof value !== SceneGate.Settings.ObjectType || Array.isArray(value)) {
      throw new TypeError(message);
    }
  }

  /**
   * @param {unknown} value
   * @param {string} message
   * @returns {void}
   * @throws {TypeError}
   */
  static #requireBoolean(value, message) {
    if (typeof value !== SceneGate.Settings.BooleanType) {
      throw new TypeError(message);
    }
  }

  /**
   * @param {string} text
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static #contentWords(text) {
    const settings = SceneGate.Settings;
    return GlossaryMatcher.tokenize(text).filter(
      (token) => token.length >= settings.MinContentWordLength && !settings.StopWords.has(token),
    );
  }

  /**
   * @param {ReadonlyArray<string>} texts
   * @param {ReadonlySet<string>} playerContentWords
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #sharesPlayerContentWord(texts, playerContentWords) {
    for (const text of texts) {
      for (const token of SceneGate.#contentWords(text)) {
        if (playerContentWords.has(token)) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * @param {{reportedValue: string | null | undefined, baseValue: string | null, environmentChangeAllowed: boolean, rejectionKind: string, rejectedChanges: Array<object>}} options
   * @returns {string | null}
   */
  static #gateEnvironmentField({
    reportedValue,
    baseValue,
    environmentChangeAllowed,
    rejectionKind,
    rejectedChanges,
  }) {
    if (reportedValue === null || reportedValue === undefined) {
      return baseValue;
    }
    if (baseValue === null || reportedValue === baseValue || environmentChangeAllowed) {
      return reportedValue;
    }
    rejectedChanges.push(
      Object.freeze({
        kind: rejectionKind,
        reason: SceneGate.Settings.RejectionReason.EnvironmentChangeBlocked,
      }),
    );
    return baseValue;
  }

  /**
   * @param {{preClock: Readonly<{day: number, timeOfDay: string, slotMinutes: number}>, reportedClock: Readonly<{day: number, timeOfDay: string, slotMinutes: number}>, playerText: string, effectiveSceneChanged: boolean, rejectedChanges: Array<object>}} options
   * @returns {Readonly<{day: number, timeOfDay: string, slotMinutes: number}> | null}
   * @throws {TypeError | RangeError}
   */
  static #gatePlayerClock({ preClock, reportedClock, playerText, effectiveSceneChanged, rejectedChanges }) {
    const settings = SceneGate.Settings;
    if (settings.ExplicitTimeCuePattern.test(playerText)) {
      return reportedClock;
    }
    if (effectiveSceneChanged && settings.TravelCuePattern.test(playerText)) {
      const oneStep = Clock.advance(preClock, settings.One);
      if (Clock.compare(reportedClock, oneStep) > Clock.Settings.EqualComparison) {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.RejectionKind.Clock,
            reason: settings.RejectionReason.StoryStepCapped,
          }),
        );
        return oneStep;
      }
      return reportedClock;
    }
    rejectedChanges.push(
      Object.freeze({
        kind: settings.RejectionKind.Clock,
        reason: settings.RejectionReason.MissingPlayerTimeCue,
      }),
    );
    return null;
  }

  /**
   * @param {{preState: object, effectivePreState: object, playerText: string, mode: string, playerHeader?: object | null, headerSceneChanged: boolean, encounterArrived: boolean, autoAdvanceClock: boolean, plan: object, inFlashback?: boolean}} [options]
   * @returns {Readonly<{nextClock: Readonly<{day: number, timeOfDay: string, slotMinutes: number}>, clockMoved: boolean, clockLine: string, nextDayOfWeek: string | null, nextLocation: string, sceneChanged: boolean, nextFacts: ReadonlyArray<Readonly<{key: string, text: string}>>, factPassedGate: boolean, nextBusyLevel: string | null, nextSetting: string | null, nextPlaceType: string | null, rejectedChanges: ReadonlyArray<Readonly<{kind: string, reason: string}>>}>}
   * @throws {TypeError | RangeError}
   */
  static evaluate(options = {}) {
    const settings = SceneGate.Settings;
    if (
      options === null ||
      typeof options !== settings.ObjectType ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError(settings.Errors.OptionsType);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (typeof optionKey !== settings.StringType || !settings.AllowedOptionKeys.includes(optionKey)) {
        throw new TypeError(`${settings.Errors.UnknownOptionKeyPrefix}${String(optionKey)}`);
      }
    }

    const {
      preState,
      effectivePreState,
      playerText,
      mode,
      playerHeader = null,
      headerSceneChanged,
      encounterArrived,
      autoAdvanceClock,
      plan,
      inFlashback = false,
    } = options;

    SceneGate.#requireObject(preState, settings.Errors.PreStateType);
    SceneGate.#requireObject(effectivePreState, settings.Errors.EffectivePreStateType);
    SceneGate.#requireObject(plan, settings.Errors.PlanType);
    if (typeof playerText !== settings.StringType) {
      throw new TypeError(settings.Errors.PlayerTextType);
    }
    TurnMode.label(mode);
    if (playerHeader !== null) {
      SceneGate.#requireObject(playerHeader, settings.Errors.PlayerHeaderType);
    }
    SceneGate.#requireBoolean(headerSceneChanged, settings.Errors.HeaderSceneChangedType);
    SceneGate.#requireBoolean(encounterArrived, settings.Errors.EncounterArrivedType);
    SceneGate.#requireBoolean(autoAdvanceClock, settings.Errors.AutoAdvanceClockType);
    SceneGate.#requireBoolean(inFlashback, settings.Errors.InFlashbackType);

    if (plan.busyLevel !== null && plan.busyLevel !== undefined) {
      BusyLevel.label(plan.busyLevel);
    }
    if (plan.setting !== null && plan.setting !== undefined) {
      SceneSetting.label(plan.setting);
    }

    const rejectedChanges = [];
    const effectiveSceneChanged = headerSceneChanged || Boolean(plan.sceneChanged);
    const preClock = Clock.of(preState.day, preState.timeLabel, preState.slotMinutes ?? settings.Zero);

    let nextClock;
    if (inFlashback) {
      nextClock = preClock;
    } else if (playerHeader !== null) {
      nextClock = Clock.of(
        effectivePreState.day,
        effectivePreState.timeLabel,
        effectivePreState.slotMinutes ?? settings.Zero,
      );
      const reportedHeaderClock = plan.clockReport ?? plan.sceneClock ?? null;
      if (reportedHeaderClock !== null) {
        if (reportedHeaderClock.day !== nextClock.day || reportedHeaderClock.timeOfDay !== nextClock.timeOfDay) {
          rejectedChanges.push(
            Object.freeze({
              kind: settings.RejectionKind.Clock,
              reason: settings.RejectionReason.PlayerHeaderBinding,
            }),
          );
        }
      }
    } else {
      let gatedDirectorClock = null;
      if (plan.clockReport !== null && plan.clockReport !== undefined) {
        const reportedClock = Clock.of(
          plan.clockReport.day,
          TimeOfDay.label(plan.clockReport.timeOfDay),
          settings.Zero,
        );
        if (Clock.compare(reportedClock, preClock) > Clock.Settings.EqualComparison) {
          if (plan.clockReport.cause === TimeCause.Player) {
            gatedDirectorClock = SceneGate.#gatePlayerClock({
              preClock,
              reportedClock,
              playerText,
              effectiveSceneChanged,
              rejectedChanges,
            });
          } else if (plan.clockReport.cause === TimeCause.Story) {
            const reportReason = typeof plan.clockReport.reason === settings.StringType
              ? plan.clockReport.reason
              : settings.EmptyText;
            const hasLongSkip =
              settings.SleepOrLongSkipPattern.test(playerText) ||
              settings.SleepOrLongSkipPattern.test(reportReason);
            if (hasLongSkip) {
              gatedDirectorClock = reportedClock;
            } else if (effectiveSceneChanged) {
              const oneStep = Clock.advance(preClock, settings.One);
              if (Clock.compare(reportedClock, oneStep) > Clock.Settings.EqualComparison) {
                gatedDirectorClock = oneStep;
                rejectedChanges.push(
                  Object.freeze({
                    kind: settings.RejectionKind.Clock,
                    reason: settings.RejectionReason.StoryStepCapped,
                  }),
                );
              } else {
                gatedDirectorClock = reportedClock;
              }
            } else {
              rejectedChanges.push(
                Object.freeze({
                  kind: settings.RejectionKind.Clock,
                  reason: settings.RejectionReason.MissingStoryTimeCause,
                }),
              );
            }
          }
        }
      } else if (plan.sceneClock !== null && plan.sceneClock !== undefined) {
        const reportedSceneClock = Clock.of(
          plan.sceneClock.day,
          TimeOfDay.label(plan.sceneClock.timeOfDay),
          settings.Zero,
        );
        if (Clock.compare(reportedSceneClock, preClock) > Clock.Settings.EqualComparison) {
          gatedDirectorClock = SceneGate.#gatePlayerClock({
            preClock,
            reportedClock: reportedSceneClock,
            playerText,
            effectiveSceneChanged,
            rejectedChanges,
          });
        }
      }

      if (autoAdvanceClock) {
        let turnMinutes = TurnDuration.minutes(plan.duration ?? TurnDuration.Default);
        if (mode === TurnMode.Narrator) {
          turnMinutes = Math.max(turnMinutes, TurnDuration.minutes(TurnDuration.NarrationMinimum));
        }
        const accumulatedClock = Clock.addMinutes(preClock, turnMinutes);
        nextClock = Clock.later(accumulatedClock, gatedDirectorClock ?? preClock);
      } else {
        nextClock = gatedDirectorClock ?? preClock;
      }
    }

    const clockMoved = inFlashback
      ? false
      : (nextClock.day !== preClock.day || nextClock.timeOfDay !== preClock.timeOfDay);
    const nextDayOfWeek = inFlashback
      ? (preState.dayOfWeek ?? null)
      : playerHeader !== null
        ? (effectivePreState.dayOfWeek ?? null)
        : Clock.advanceWeekday(preState.dayOfWeek ?? null, nextClock.day - preClock.day);
    const clockLine = clockMoved
      ? `${settings.ClockLinePrefix}${Clock.timeLabel(nextClock)}${settings.ClockLineDayInfix}${nextClock.day}${settings.ClockLineSuffix}`
      : settings.EmptyText;

    let nextLocation;
    if (playerHeader !== null && playerHeader.location !== null) {
      nextLocation = effectivePreState.location;
      if (
        typeof plan.location === settings.StringType &&
        plan.location.trim().toLowerCase() !== effectivePreState.location.trim().toLowerCase()
      ) {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.RejectionKind.Location,
            reason: settings.RejectionReason.PlayerHeaderBinding,
          }),
        );
      }
    } else {
      nextLocation = plan.location;
    }

    const playerContentWords = new Set(SceneGate.#contentWords(playerText));
    const preFactsByKey = new Map();
    if (Array.isArray(preState.facts)) {
      for (const rawFact of preState.facts) {
        if (
          rawFact !== null &&
          typeof rawFact === settings.ObjectType &&
          typeof rawFact.key === settings.StringType &&
          typeof rawFact.text === settings.StringType
        ) {
          const normalizedPreKey = rawFact.key.trim().toLowerCase();
          if (normalizedPreKey.length > settings.Zero) {
            preFactsByKey.set(
              normalizedPreKey,
              Object.freeze({ key: normalizedPreKey, text: rawFact.text.trim() }),
            );
          }
        }
      }
    }

    const factOps = Array.isArray(plan.factOps) ? plan.factOps : [];
    const factDrops = Array.isArray(plan.factDrops) ? plan.factDrops : [];
    const factMap = new Map();
    if (!effectiveSceneChanged) {
      for (const [factKey, factEntry] of preFactsByKey.entries()) {
        factMap.set(factKey, factEntry);
      }
    } else {
      for (const factOp of factOps) {
        if (factOp === null || typeof factOp !== settings.ObjectType || factOp.carry !== true) {
          continue;
        }
        const rawCarryKey = typeof factOp.key === settings.StringType ? factOp.key : settings.EmptyText;
        const carryKey = rawCarryKey.trim().toLowerCase();
        const carryKeyLength = Array.from(carryKey).length;
        if (
          rawCarryKey.isWellFormed() &&
          !settings.FactKeyForbiddenPattern.test(rawCarryKey) &&
          carryKeyLength >= settings.MinFactKeyLength &&
          carryKeyLength <= settings.MaxFactKeyLength &&
          preFactsByKey.has(carryKey) &&
          factMap.size < settings.MaxSceneFacts
        ) {
          factMap.set(carryKey, preFactsByKey.get(carryKey));
        }
      }
    }

    let factPassedGate = false;
    for (const factOp of factOps) {
      if (factOp === null || typeof factOp !== settings.ObjectType) {
        continue;
      }
      const rawKey = typeof factOp.key === settings.StringType ? factOp.key : settings.EmptyText;
      const key = rawKey.trim().toLowerCase();
      const keyLength = Array.from(key).length;
      if (
        !rawKey.isWellFormed() ||
        settings.FactKeyForbiddenPattern.test(rawKey) ||
        keyLength < settings.MinFactKeyLength ||
        keyLength > settings.MaxFactKeyLength
      ) {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.RejectionKind.Fact,
            reason: settings.RejectionReason.InvalidKey,
          }),
        );
        continue;
      }

      const rawText = typeof factOp.text === settings.StringType ? factOp.text : settings.EmptyText;
      const trimmedText = rawText.trim();
      if (trimmedText.length === settings.Zero) {
        continue;
      }
      if (
        !rawText.isWellFormed() ||
        settings.FactTextForbiddenPattern.test(rawText) ||
        Array.from(trimmedText).length > settings.MaxFactTextLength
      ) {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.RejectionKind.Fact,
            reason: settings.RejectionReason.InvalidText,
          }),
        );
        continue;
      }

      if (!factMap.has(key)) {
        if (factMap.size >= settings.MaxSceneFacts) {
          rejectedChanges.push(
            Object.freeze({
              kind: settings.RejectionKind.Fact,
              reason: settings.RejectionReason.MaxFactsCap,
            }),
          );
          continue;
        }
        factMap.set(key, Object.freeze({ key, text: trimmedText }));
        factPassedGate = true;
      } else {
        const existingFact = factMap.get(key);
        if (trimmedText !== existingFact.text) {
          const updateAllowed =
            effectiveSceneChanged ||
            clockMoved ||
            SceneGate.#sharesPlayerContentWord([trimmedText, key], playerContentWords);
          if (updateAllowed) {
            factMap.set(key, Object.freeze({ key, text: trimmedText }));
            factPassedGate = true;
          } else {
            rejectedChanges.push(
              Object.freeze({
                kind: settings.RejectionKind.Fact,
                reason: settings.RejectionReason.FactUpdateBlocked,
              }),
            );
          }
        }
      }
    }

    for (const rawDropKey of factDrops) {
      if (typeof rawDropKey !== settings.StringType) {
        continue;
      }
      const dropKey = rawDropKey.trim().toLowerCase();
      if (!factMap.has(dropKey)) {
        continue;
      }
      const existingFact = factMap.get(dropKey);
      const dropAllowed =
        effectiveSceneChanged ||
        clockMoved ||
        SceneGate.#sharesPlayerContentWord([existingFact.key, existingFact.text], playerContentWords);
      if (dropAllowed) {
        factMap.delete(dropKey);
        factPassedGate = true;
      } else {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.RejectionKind.Fact,
            reason: settings.RejectionReason.FactDropBlocked,
          }),
        );
      }
    }

    const nextFacts = Object.freeze([...factMap.values()]);
    const locationChanged = nextLocation.trim().toLowerCase() !== preState.location.trim().toLowerCase();
    const environmentChangeAllowed =
      effectiveSceneChanged || locationChanged || clockMoved || encounterArrived || factPassedGate;
    const baseBusy = effectiveSceneChanged ? null : (preState.busyLevel ?? null);
    const baseSetting = effectiveSceneChanged ? null : (preState.setting ?? null);

    const nextBusyLevel = SceneGate.#gateEnvironmentField({
      reportedValue: plan.busyLevel,
      baseValue: baseBusy,
      environmentChangeAllowed,
      rejectionKind: settings.RejectionKind.Busy,
      rejectedChanges,
    });
    const nextSetting = SceneGate.#gateEnvironmentField({
      reportedValue: plan.setting,
      baseValue: baseSetting,
      environmentChangeAllowed,
      rejectionKind: settings.RejectionKind.Setting,
      rejectedChanges,
    });

    const placeChangeAllowed = effectiveSceneChanged || locationChanged;
    const basePlaceType = placeChangeAllowed ? null : (effectivePreState.placeType ?? null);
    let nextPlaceType;
    if (plan.placeTypeInvalid === true) {
      rejectedChanges.push(
        Object.freeze({
          kind: settings.RejectionKind.Place,
          reason: settings.RejectionReason.InvalidPlaceType,
        }),
      );
      nextPlaceType = basePlaceType;
    } else if (plan.placeTypeExplicitNone === true) {
      if (placeChangeAllowed || basePlaceType === null) {
        nextPlaceType = null;
      } else {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.RejectionKind.Place,
            reason: settings.RejectionReason.EnvironmentChangeBlocked,
          }),
        );
        nextPlaceType = basePlaceType;
      }
    } else {
      nextPlaceType = SceneGate.#gateEnvironmentField({
        reportedValue: plan.placeType,
        baseValue: basePlaceType,
        environmentChangeAllowed: placeChangeAllowed,
        rejectionKind: settings.RejectionKind.Place,
        rejectedChanges,
      });
    }

    return Object.freeze({
      nextClock,
      clockMoved,
      clockLine,
      nextDayOfWeek,
      nextLocation,
      sceneChanged: effectiveSceneChanged,
      nextFacts,
      factPassedGate,
      nextBusyLevel,
      nextSetting,
      nextPlaceType,
      rejectedChanges: Object.freeze(rejectedChanges),
    });
  }

  static {
    Object.freeze(this);
  }
}
