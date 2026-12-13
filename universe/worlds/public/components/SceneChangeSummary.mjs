export class SceneChangeSummary {
  static #Role = Object.freeze({
    User: 'user',
    Assistant: 'assistant',
  });

  static #Presence = Object.freeze({
    Present: 'present',
    Remote: 'remote',
    Absent: 'absent',
    Active: 'active',
    Departed: 'departed',
  });

  static #SceneTypeLabels = Object.freeze({
    public: 'Public',
    private: 'Private',
  });

  static #BusyLevelLabels = Object.freeze({
    empty: 'Empty',
    sparse: 'Sparse',
    busy: 'Busy',
    packed: 'Packed',
  });

  static #SettingLabels = Object.freeze({
    indoors: 'Indoors',
    outdoors: 'Outdoors',
  });

  static #Copy = Object.freeze({
    Empty: '',
    ScenePrefix: 'Scene ',
    DayPrefix: 'Day ',
    CommaSpace: ', ',
    DotSeparator: ' · ',
    Arrow: ' -> ',
    MovedToPrefix: 'Moved to ',
    ArrivedSuffix: ' arrived',
    LeftSuffix: ' left',
    JoinedRemotelySuffix: ' joined remotely',
    LeftCommsSuffix: ' left comms',
    AppearedSuffix: ' appeared',
  });

  static #Keys = Object.freeze({
    IdPrefix: 'id:',
    HandlePrefix: 'handle:',
    NamePrefix: 'name:',
  });

  static #Numbers = Object.freeze({
    Zero: 0,
    One: 1,
  });

  static #Type = Object.freeze({
    Object: 'object',
    String: 'string',
  });

  static #EmptyChanges = Object.freeze([]);

  /**
   * @param {number | null | undefined} sceneNumber
   * @param {object | null | undefined} sceneState
   * @returns {string}
   */
  static formatSceneDividerLabel(sceneNumber, sceneState) {
    const validState = sceneState !== null && typeof sceneState === SceneChangeSummary.#Type.Object ? sceneState : null;
    const resolvedNumber = Number.isInteger(sceneNumber) && sceneNumber >= SceneChangeSummary.#Numbers.One
      ? sceneNumber
      : (validState !== null && Number.isInteger(validState.sceneNumber) && validState.sceneNumber >= SceneChangeSummary.#Numbers.One
          ? validState.sceneNumber
          : SceneChangeSummary.#Numbers.One);
    const parts = [`${SceneChangeSummary.#Copy.ScenePrefix}${resolvedNumber}`];
    if (validState === null) {
      return parts[SceneChangeSummary.#Numbers.Zero];
    }

    const locationText = SceneChangeSummary.#normalizeText(validState.location);
    if (locationText.length > SceneChangeSummary.#Numbers.Zero) {
      parts.push(locationText);
    }

    const hasDay = Number.isInteger(validState.day) && validState.day >= SceneChangeSummary.#Numbers.One;
    const timeText = SceneChangeSummary.#normalizeText(validState.timeLabel);
    if (hasDay && timeText.length > SceneChangeSummary.#Numbers.Zero) {
      parts.push(`${SceneChangeSummary.#Copy.DayPrefix}${validState.day}${SceneChangeSummary.#Copy.CommaSpace}${timeText}`);
    } else if (hasDay) {
      parts.push(`${SceneChangeSummary.#Copy.DayPrefix}${validState.day}`);
    } else if (timeText.length > SceneChangeSummary.#Numbers.Zero) {
      parts.push(timeText);
    }

    const visibilityLabel = SceneChangeSummary.#formatOptionLabel(
      validState.sceneType,
      SceneChangeSummary.#SceneTypeLabels,
    );
    if (visibilityLabel.length > SceneChangeSummary.#Numbers.Zero) {
      parts.push(visibilityLabel);
    }

    const busyLabel = SceneChangeSummary.#formatOptionLabel(
      validState.busyLevel,
      SceneChangeSummary.#BusyLevelLabels,
    );
    if (busyLabel.length > SceneChangeSummary.#Numbers.Zero) {
      parts.push(busyLabel);
    }

    const settingLabel = SceneChangeSummary.#formatOptionLabel(
      validState.setting,
      SceneChangeSummary.#SettingLabels,
    );
    if (settingLabel.length > SceneChangeSummary.#Numbers.Zero) {
      parts.push(settingLabel);
    }

    return parts.join(SceneChangeSummary.#Copy.DotSeparator);
  }

  /**
   * @param {{turn?: object | null, pairedUserTurn?: object | null, nextTurn?: object | null, liveEncounterNpcs?: Array<object> | null, charactersById?: Map<string, object> | null}} [options]
   * @returns {ReadonlyArray<string>}
   */
  static summarizeMidSceneChanges(options = {}) {
    if (options === null || typeof options !== SceneChangeSummary.#Type.Object) {
      return SceneChangeSummary.#EmptyChanges;
    }
    const {
      turn = null,
      pairedUserTurn = null,
      nextTurn = null,
      liveEncounterNpcs = null,
      charactersById = null,
    } = options;

    if (
      turn === null ||
      typeof turn !== SceneChangeSummary.#Type.Object ||
      turn.role !== SceneChangeSummary.#Role.Assistant ||
      turn.sceneStateBefore === null ||
      typeof turn.sceneStateBefore !== SceneChangeSummary.#Type.Object ||
      turn.sceneStateAfter === null ||
      typeof turn.sceneStateAfter !== SceneChangeSummary.#Type.Object
    ) {
      return SceneChangeSummary.#EmptyChanges;
    }

    const before = turn.sceneStateBefore;
    const after = turn.sceneStateAfter;
    if (before.sceneNumber !== after.sceneNumber) {
      return SceneChangeSummary.#EmptyChanges;
    }

    const changes = [];

    const beforeDay = Number.isInteger(before.day) ? before.day : null;
    const afterDay = Number.isInteger(after.day) ? after.day : null;
    const beforeTime = SceneChangeSummary.#normalizeText(before.timeLabel);
    const afterTime = SceneChangeSummary.#normalizeText(after.timeLabel);

    if (beforeDay !== null && afterDay !== null && beforeDay !== afterDay) {
      const timeSuffix = afterTime.length > SceneChangeSummary.#Numbers.Zero
        ? `${SceneChangeSummary.#Copy.CommaSpace}${afterTime}`
        : SceneChangeSummary.#Copy.Empty;
      changes.push(
        `${SceneChangeSummary.#Copy.DayPrefix}${beforeDay}${SceneChangeSummary.#Copy.Arrow}${SceneChangeSummary.#Copy.DayPrefix}${afterDay}${timeSuffix}`,
      );
    } else if (beforeTime !== afterTime && afterTime.length > SceneChangeSummary.#Numbers.Zero) {
      changes.push(
        beforeTime.length > SceneChangeSummary.#Numbers.Zero
          ? `${beforeTime}${SceneChangeSummary.#Copy.Arrow}${afterTime}`
          : afterTime,
      );
    }

    const beforeLocation = SceneChangeSummary.#normalizeText(before.location);
    const afterLocation = SceneChangeSummary.#normalizeText(after.location);
    if (beforeLocation !== afterLocation && afterLocation.length > SceneChangeSummary.#Numbers.Zero) {
      changes.push(`${SceneChangeSummary.#Copy.MovedToPrefix}${afterLocation}`);
    }

    const conditionPairs = [
      [before.sceneType, after.sceneType, SceneChangeSummary.#SceneTypeLabels],
      [before.busyLevel, after.busyLevel, SceneChangeSummary.#BusyLevelLabels],
      [before.setting, after.setting, SceneChangeSummary.#SettingLabels],
    ];
    for (const [beforeRaw, afterRaw, labelMap] of conditionPairs) {
      const beforeCondition = SceneChangeSummary.#formatOptionLabel(beforeRaw, labelMap);
      const afterCondition = SceneChangeSummary.#formatOptionLabel(afterRaw, labelMap);
      if (beforeCondition !== afterCondition && afterCondition.length > SceneChangeSummary.#Numbers.Zero) {
        changes.push(
          beforeCondition.length > SceneChangeSummary.#Numbers.Zero
            ? `${beforeCondition}${SceneChangeSummary.#Copy.Arrow}${afterCondition}`
            : afterCondition,
        );
      }
    }

    const beforeCast = SceneChangeSummary.#collectCastPresence(before);
    const afterCast = SceneChangeSummary.#collectCastPresence(after);
    const orderedCastIds = new Set([
      ...afterCast.keys(),
      ...beforeCast.keys(),
    ]);
    for (const characterId of orderedCastIds) {
      const prevPresence = beforeCast.get(characterId) ?? SceneChangeSummary.#Presence.Absent;
      const nextPresence = afterCast.get(characterId) ?? SceneChangeSummary.#Presence.Absent;
      if (prevPresence === nextPresence) {
        continue;
      }
      const character = charactersById instanceof Map ? (charactersById.get(characterId) ?? null) : null;
      const characterName = SceneChangeSummary.#normalizeText(character?.name);
      if (characterName.length === SceneChangeSummary.#Numbers.Zero) {
        continue;
      }
      if (nextPresence === SceneChangeSummary.#Presence.Present) {
        changes.push(`${characterName}${SceneChangeSummary.#Copy.ArrivedSuffix}`);
      } else if (nextPresence === SceneChangeSummary.#Presence.Remote) {
        changes.push(`${characterName}${SceneChangeSummary.#Copy.JoinedRemotelySuffix}`);
      } else if (prevPresence === SceneChangeSummary.#Presence.Present) {
        changes.push(`${characterName}${SceneChangeSummary.#Copy.LeftSuffix}`);
      } else if (prevPresence === SceneChangeSummary.#Presence.Remote) {
        changes.push(`${characterName}${SceneChangeSummary.#Copy.LeftCommsSuffix}`);
      }
    }

    const beforeNpcs = Array.isArray(turn.encounterNpcsBefore)
      ? turn.encounterNpcsBefore
      : (Array.isArray(pairedUserTurn?.encounterNpcsBefore) ? pairedUserTurn.encounterNpcsBefore : null);
    const afterNpcs = Array.isArray(nextTurn?.encounterNpcsBefore)
      ? nextTurn.encounterNpcsBefore
      : (Array.isArray(liveEncounterNpcs) ? liveEncounterNpcs : null);

    if (beforeNpcs !== null && afterNpcs !== null) {
      const beforeWalkOns = SceneChangeSummary.#indexWalkOns(beforeNpcs);
      const afterWalkOns = SceneChangeSummary.#indexWalkOns(afterNpcs);
      const orderedKeys = new Set([
        ...afterWalkOns.keys(),
        ...beforeWalkOns.keys(),
      ]);
      for (const npcKey of orderedKeys) {
        const prevNpc = beforeWalkOns.get(npcKey) ?? null;
        const nextNpc = afterWalkOns.get(npcKey) ?? null;
        const prevPresence = prevNpc?.presence ?? SceneChangeSummary.#Presence.Departed;
        const nextPresence = nextNpc?.presence ?? SceneChangeSummary.#Presence.Departed;
        if (prevPresence === nextPresence) {
          continue;
        }
        const npcName = nextNpc?.name || prevNpc?.name || SceneChangeSummary.#Copy.Empty;
        if (npcName.length === SceneChangeSummary.#Numbers.Zero) {
          continue;
        }
        if (nextPresence === SceneChangeSummary.#Presence.Active) {
          changes.push(`${npcName}${SceneChangeSummary.#Copy.AppearedSuffix}`);
        } else if (nextPresence === SceneChangeSummary.#Presence.Remote) {
          changes.push(`${npcName}${SceneChangeSummary.#Copy.JoinedRemotelySuffix}`);
        } else if (
          (prevPresence === SceneChangeSummary.#Presence.Active ||
            prevPresence === SceneChangeSummary.#Presence.Remote) &&
          nextPresence === SceneChangeSummary.#Presence.Departed
        ) {
          changes.push(`${npcName}${SceneChangeSummary.#Copy.LeftSuffix}`);
        }
      }
    }

    return Object.freeze(changes);
  }

  /**
   * @param {Array<object>} turns
   * @param {{currentSceneState?: object | null, liveEncounterNpcs?: Array<object> | null, charactersById?: Map<string, object> | null}} [options]
   * @returns {Map<string, Readonly<{sceneDivider: string | null, changeItems: ReadonlyArray<string>}>>}
   */
  static buildTimelineAnnotations(turns, options = {}) {
    const annotations = new Map();
    if (!Array.isArray(turns) || turns.length === SceneChangeSummary.#Numbers.Zero) {
      return annotations;
    }
    const {
      currentSceneState = null,
      liveEncounterNpcs = null,
      charactersById = null,
    } = options ?? {};

    let lastAssistantIndex = -SceneChangeSummary.#Numbers.One;
    for (let turnIdx = turns.length - SceneChangeSummary.#Numbers.One; turnIdx >= SceneChangeSummary.#Numbers.Zero; turnIdx -= SceneChangeSummary.#Numbers.One) {
      if (turns[turnIdx]?.role === SceneChangeSummary.#Role.Assistant) {
        lastAssistantIndex = turnIdx;
        break;
      }
    }

    let prevSceneNumber = null;
    for (let turnIdx = SceneChangeSummary.#Numbers.Zero; turnIdx < turns.length; turnIdx += SceneChangeSummary.#Numbers.One) {
      const turn = turns[turnIdx];
      if (turn === null || typeof turn !== SceneChangeSummary.#Type.Object) {
        continue;
      }
      const turnSceneNumber = Number.isInteger(turn.sceneNumber) ? turn.sceneNumber : null;
      let sceneDivider = null;
      if (turnIdx === SceneChangeSummary.#Numbers.Zero || turnSceneNumber !== prevSceneNumber) {
        let dividerState = null;
        if (turn.sceneStateAfter !== null && typeof turn.sceneStateAfter === SceneChangeSummary.#Type.Object) {
          dividerState = turn.sceneStateAfter;
        } else if (
          currentSceneState !== null &&
          typeof currentSceneState === SceneChangeSummary.#Type.Object &&
          currentSceneState.sceneNumber === turnSceneNumber
        ) {
          dividerState = currentSceneState;
        } else if (
          turn.sceneStateBefore !== null &&
          typeof turn.sceneStateBefore === SceneChangeSummary.#Type.Object &&
          (turn.sceneStateBefore.sceneNumber === undefined || turn.sceneStateBefore.sceneNumber === turnSceneNumber)
        ) {
          dividerState = turn.sceneStateBefore;
        }
        sceneDivider = SceneChangeSummary.formatSceneDividerLabel(turnSceneNumber, dividerState);
      }
      prevSceneNumber = turnSceneNumber;

      let changeItems = SceneChangeSummary.#EmptyChanges;
      if (turn.role === SceneChangeSummary.#Role.Assistant) {
        const previousTurn = turnIdx > SceneChangeSummary.#Numbers.Zero
          ? turns[turnIdx - SceneChangeSummary.#Numbers.One]
          : null;
        const pairedUserTurn = previousTurn !== null && previousTurn?.role === SceneChangeSummary.#Role.User
          ? previousTurn
          : null;
        const nextTurn = turnIdx + SceneChangeSummary.#Numbers.One < turns.length
          ? turns[turnIdx + SceneChangeSummary.#Numbers.One]
          : null;
        changeItems = SceneChangeSummary.summarizeMidSceneChanges({
          turn,
          pairedUserTurn,
          nextTurn,
          liveEncounterNpcs: turnIdx === lastAssistantIndex ? liveEncounterNpcs : null,
          charactersById,
        });
      }

      annotations.set(String(turn.id), Object.freeze({ sceneDivider, changeItems }));
    }

    return annotations;
  }

  /**
   * @param {unknown} rawValue
   * @returns {string}
   */
  static #normalizeText(rawValue) {
    return typeof rawValue === SceneChangeSummary.#Type.String ? rawValue.trim() : SceneChangeSummary.#Copy.Empty;
  }

  /**
   * @param {unknown} rawValue
   * @param {Record<string, string>} labelMap
   * @returns {string}
   */
  static #formatOptionLabel(rawValue, labelMap) {
    const normalized = SceneChangeSummary.#normalizeText(rawValue).toLowerCase();
    if (normalized.length === SceneChangeSummary.#Numbers.Zero) {
      return SceneChangeSummary.#Copy.Empty;
    }
    return labelMap[normalized] ?? SceneChangeSummary.#Copy.Empty;
  }

  /**
   * @param {object} sceneState
   * @returns {Map<string, string>}
   */
  static #collectCastPresence(sceneState) {
    const stateMap = new Map();
    if (Array.isArray(sceneState.presentIds)) {
      for (const presentId of sceneState.presentIds) {
        if (typeof presentId === SceneChangeSummary.#Type.String && presentId.trim().length > SceneChangeSummary.#Numbers.Zero) {
          stateMap.set(presentId.trim(), SceneChangeSummary.#Presence.Present);
        }
      }
    }
    if (Array.isArray(sceneState.remoteIds)) {
      for (const remoteId of sceneState.remoteIds) {
        if (typeof remoteId === SceneChangeSummary.#Type.String && remoteId.trim().length > SceneChangeSummary.#Numbers.Zero) {
          const trimmed = remoteId.trim();
          if (!stateMap.has(trimmed)) {
            stateMap.set(trimmed, SceneChangeSummary.#Presence.Remote);
          }
        }
      }
    }
    return stateMap;
  }

  /**
   * @param {Array<object>} npcList
   * @returns {Map<string, {name: string, presence: string}>}
   */
  static #indexWalkOns(npcList) {
    const indexed = new Map();
    for (const npc of npcList) {
      if (npc === null || typeof npc !== SceneChangeSummary.#Type.Object) {
        continue;
      }
      const idText = SceneChangeSummary.#normalizeText(npc.id);
      const handleText = SceneChangeSummary.#normalizeText(npc.handle).toLowerCase();
      const nameText = SceneChangeSummary.#normalizeText(npc.name);
      const displayName = nameText.length > SceneChangeSummary.#Numbers.Zero
        ? nameText
        : SceneChangeSummary.#normalizeText(npc.handle);
      let key = SceneChangeSummary.#Copy.Empty;
      if (idText.length > SceneChangeSummary.#Numbers.Zero) {
        key = `${SceneChangeSummary.#Keys.IdPrefix}${idText}`;
      } else if (handleText.length > SceneChangeSummary.#Numbers.Zero) {
        key = `${SceneChangeSummary.#Keys.HandlePrefix}${handleText}`;
      } else if (nameText.length > SceneChangeSummary.#Numbers.Zero) {
        key = `${SceneChangeSummary.#Keys.NamePrefix}${nameText.toLowerCase()}`;
      }
      if (key.length === SceneChangeSummary.#Numbers.Zero) {
        continue;
      }
      let presence = SceneChangeSummary.#Presence.Departed;
      if (npc.presence === SceneChangeSummary.#Presence.Active) {
        presence = SceneChangeSummary.#Presence.Active;
      } else if (npc.presence === SceneChangeSummary.#Presence.Remote) {
        presence = SceneChangeSummary.#Presence.Remote;
      } else if (npc.presence === SceneChangeSummary.#Presence.Departed) {
        presence = SceneChangeSummary.#Presence.Departed;
      } else if (npc.active === true) {
        presence = SceneChangeSummary.#Presence.Active;
      }
      indexed.set(key, { name: displayName, presence });
    }
    return indexed;
  }
}
