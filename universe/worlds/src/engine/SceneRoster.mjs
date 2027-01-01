import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { TurnSize } from '../store/enums/TurnSize.mjs';
import { CastNameMatcher } from './CastNameMatcher.mjs';
import { EncounterNpcRoster } from './EncounterNpcRoster.mjs';
import { GlossaryMatcher } from './GlossaryMatcher.mjs';
import { PrivateThoughts } from './PrivateThoughts.mjs';
import { RequestBudget } from './RequestBudget.mjs';
import { SceneGate } from './SceneGate.mjs';
import { WorldStateSlice } from './WorldStateSlice.mjs';

export class SceneRoster {
  static #PacingModes = Object.freeze({
    IntimateDeep: 'intimate_deep',
    FocusedOne: 'focused_one',
    GroupBanter: 'group_banter',
    FullGroup: 'full_group',
    NarratorOnly: 'narrator_only',
  });

  static Kind = Object.freeze({
    Cast: 'cast',
    Npc: 'npc',
  });

  static Presence = Object.freeze({
    Present: 'present',
    Remote: 'remote',
    Absent: 'absent',
  });

  static RejectionKind = 'roster';

  static RejectionReason = Object.freeze({
    UnknownHandle: 'unknown_handle',
    AmbiguousHandle: 'ambiguous_handle',
    AbsentDirection: 'absent_direction',
    UnpromptedCastArrival: 'unprompted_cast_arrival',
    CastCollisionAdd: 'cast_collision_add',
    PlayerLeaveInScene: 'player_leave_in_scene',
    PlayerDirected: 'player_directed',
    NpcPersonalityBlocked: 'npc_personality_blocked',
    MergeUnknownWalkOn: 'merge_unknown_walk_on',
    MergeCastUnavailable: 'merge_cast_unavailable',
  });

  static ReplanReasons = Object.freeze(
    new Set([
      SceneRoster.RejectionReason.UnknownHandle,
      SceneRoster.RejectionReason.AmbiguousHandle,
      SceneRoster.RejectionReason.AbsentDirection,
      SceneRoster.RejectionReason.UnpromptedCastArrival,
      SceneRoster.RejectionReason.CastCollisionAdd,
      SceneRoster.RejectionReason.PlayerLeaveInScene,
      SceneRoster.RejectionReason.MergeUnknownWalkOn,
      SceneRoster.RejectionReason.MergeCastUnavailable,
    ]),
  );

  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    EmptyText: '',
    LineSeparator: '\n',
    CommaSeparator: ', ',
    NoneLabel: 'none',
    StringType: 'string',
    BooleanType: 'boolean',
    NumberType: 'number',
    ObjectType: 'object',
    MinMentionTokenLength: 3,
    ReactingPlayer: 'player',
    EmptyRefs: Object.freeze([]),
    OpenTag: '<scene_roster>',
    CloseTag: '</scene_roster>',
    PresentHeading: 'Present:',
    RemoteHeading: 'Remote:',
    NoneLine: '- (none)',
    CastPlayerPrefix: '- [cast, player | key: ',
    CastPrefix: '- [cast | key: ',
    NpcPrefix: '- [npc | handle: ',
    KeyCloseBracket: '] ',
    AllowedComputeQuietOptionKeys: Object.freeze(['preRoster', 'recentTurns']),
    AllowedFormatOptionKeys: Object.freeze(['budget', 'usedTokens', 'isSolo', 'castQuietTurnsById']),
    SpokeLastTurnSuffix: ' (spoke last turn)',
    QuietOneTurnSuffix: ' (quiet: 1 turn)',
    QuietTurnsPrefix: ' (quiet: ',
    QuietTurnsSuffix: ' turns)',
    InputKind: Object.freeze({
      PlayerInScene: 'player_in_scene',
      NarratorDirection: 'narrator_direction',
    }),
    Pacing: SceneRoster.#PacingModes,
    PacingCaps: Object.freeze({
      [SceneRoster.#PacingModes.IntimateDeep]: 2,
      [SceneRoster.#PacingModes.FocusedOne]: 1,
      [SceneRoster.#PacingModes.GroupBanter]: 3,
      [SceneRoster.#PacingModes.FullGroup]: Infinity,
      [SceneRoster.#PacingModes.NarratorOnly]: 0,
    }),
    ResolutionStatus: Object.freeze({
      Matched: 'matched',
      Ambiguous: 'ambiguous',
      Unknown: 'unknown',
    }),
    Ops: Object.freeze({
      NpcLeave: 'npc_leave',
      NpcReturn: 'npc_return',
      NpcRemote: 'npc_remote',
      NpcAdd: 'npc_add',
      NpcUpdate: 'npc_update',
      Direction: 'direction',
      NpcMerge: 'npc_merge',
    }),
    ForbiddenKeys: Object.freeze(['__proto__', 'constructor', 'prototype']),
    HonorificStopTokens: Object.freeze(
      new Set([
        ...CastNameMatcher.Settings.HonorificTokens,
        ...SceneGate.Settings.StopWords,
        'marshal',
        'chief',
        'mayor',
        'governor',
        'minister',
        'chancellor',
        'priest',
        'priestess',
        'knight',
        'constable',
        'sheriff',
        'inspector',
        'madam',
        'madame',
        'mister',
        'miss',
      ]),
    ),
    GateCorrection: Object.freeze({
      RejectedPrefix: 'Rejected roster actions: ',
      CurrentPrefix: 'Current <scene_roster> Present: [',
      RemoteInfix: ']; Remote: [',
      DepartedInfix: ']; Departed NPCs: [',
      CloseSuffix: '].',
      Period: '.',
      QuoteOpen: '("',
      QuoteClose: '")',
      ParenOpen: ' (',
      ParenClose: ')',
      Instruction: 'Use ONLY listed slugs/handles (or <npc_add> for brand-new non-cast walk-ons), use <npc_leave> only for someone leaving, and emit <direction> only for Present/Remote participants.',
      CastArrivalException: 'Exceptions to the listed handles: an absent Cast member the player described as there in the scene comes in with the player\'s exact describing words in seen="..." on <npc_return>; an absent Cast member the player wrote a line for this turn, when that line happens here, comes in with here="yes" on <npc_return>. If neither fits, use <npc_add> for a walk-on.',
      RefusedMerge: 'A merge needs a walk-on now in the scene and a non-player Cast member who is neither Present nor Remote.',
    }),
    HereYes: 'yes',
    Errors: Object.freeze({
      ConstructorOptions: 'SceneRoster constructor options must be a plain object.',
      FromStateOptions: 'SceneRoster.fromState options must be a plain object.',
      CharactersArray: 'characters must be an array.',
      PlayerCharacterIdType: 'playerCharacterId must be null or a non-empty string.',
      PreStateObject: 'preState must be a plain object.',
      PreStateIdsArrays: 'preState.presentIds and preState.remoteIds must be arrays.',
      PreStateIdString: 'Each id in preState.presentIds and preState.remoteIds must be a non-empty string.',
      PreEncounterNpcsArray: 'preEncounterNpcs must be an array.',
      IsSoloBoolean: 'isSolo must be a boolean.',
      CharacterObject: 'Each character entry must be a plain object.',
      CharacterId: 'Each character entry must have a non-empty string id.',
      CharacterSlug: 'Each character entry must have a non-empty string slug.',
      CharacterName: 'Each character entry must have a string name.',
      NpcObject: 'Each encounter NPC entry must be a plain object.',
      NpcId: 'Each encounter NPC entry must have a non-empty string id.',
      NpcHandle: 'Each encounter NPC entry must have a non-empty string handle.',
      ResolveIdentifierType: 'rawIdentifier must be a string, null, or undefined.',
      ResolveNameType: 'rawName must be a string, null, or undefined.',
      ResolveOptionsObject: 'resolve options must be a plain object.',
      AllowedKindsType: 'allowedKinds must be null, an Array, or a Set.',
      AllowedKindValue: 'Invalid allowed kind: ',
      PreferNonAbsentBoolean: 'preferNonAbsent must be a boolean.',
      FormatOptionsObject: 'formatForDirector options must be a plain object.',
      ComputeQuietOptionsObject: 'computeCastQuietTurns options must be a plain object.',
      UnknownComputeQuietOptionPrefix: 'Unsupported computeCastQuietTurns option: ',
      RecentTurnsArray: 'recentTurns must be an array.',
      UnknownFormatOptionPrefix: 'Unsupported formatForDirector option: ',
      CastQuietTurnsMap: 'castQuietTurnsById must be null or a Map of non-empty string ids to non-negative safe integers.',
      ApplyPlanOptionsObject: 'SceneRoster.applyPlan options must be a plain object.',
      PreRosterInstance: 'preRoster must be a SceneRoster instance.',
      PlanObject: 'plan must be a plain object.',
      SceneChangedBoolean: 'sceneChanged must be a boolean.',
      EncounterAcceptedBoolean: 'encounterAccepted must be a boolean.',
      PlayerTextString: 'playerText must be a string.',
      OocNudgeType: 'oocNudge must be null, undefined, or a string.',
      PlayerCharObject: 'playerChar must be null or a plain object with a non-empty string id.',
      UserInputKindInvalid: 'Invalid userInputKind: ',
      MaxRespondersType: 'maxResponders must be null or a non-negative integer.',
      PacingInvalid: 'Invalid pacing: ',
      SceneNumberInvalid: 'sceneNumber must be a positive integer.',
      TurnSeqInvalid: 'turnSeq must be a non-negative integer.',
      NowIsoInvalid: 'nowIso must be a non-empty string.',
      PlanArrayField: 'Plan delta array field must be an array: ',
      LeaveEntryType: 'Each entry in plan.npcLeaves must be a string or plain object.',
      ReturnEntryType: 'Each entry in plan.npcReturns must be a string or plain object.',
      RemoteEntryType: 'Each entry in plan.npcRemotes must be a string or plain object.',
      AddEntryType: 'Each entry in plan.npcAdds must be a plain object.',
      UpdateEntryType: 'Each entry in plan.npcUpdates must be a plain object.',
      DirectionEntryType: 'Each entry in plan.rawDirections must be a plain object.',
      OffscreenOptionsObject: 'resolveOffscreenNotes options must be a plain object.',
      PreOffscreenNotesObject: 'preOffscreenNotes must be a plain object.',
      RawOffscreenOpsArray: 'rawOffscreenOps must be an array.',
      RawOffscreenOpObject: 'Each entry in rawOffscreenOps must be a plain object.',
      NextPresentIdsArray: 'nextPresentIds must be an array.',
      NonArchivedCharsArray: 'nonArchivedChars must be an array.',
      GateCorrectionOptionsObject: 'formatGateCorrection options must be a plain object.',
      RosterRejectionsArray: 'rosterRejections must be an array.',
      FindAddressedOptionsObject: 'findAddressedCastIds options must be a plain object.',
      ParticipantIdsType: 'participantIds must be an Array or a Set.',
      ParticipantIdString: 'Each id in participantIds must be a non-empty string.',
      EncounterNpcsArray: 'encounterNpcs must be an array.',
      AddressedCastIdsArray: 'addressedCastIds must be an array of non-empty strings.',
      WrittenForCastIdsArray: 'writtenForCastIds must be an array of non-empty strings.',
      InFlashbackBoolean: 'inFlashback must be a boolean.',
      MergeEntryType: 'Each entry in plan.npcMerges must be a plain object.',
    }),
  });

  #entries;
  #presentEntries;
  #remoteEntries;
  #absentEntries;
  #presentCastIds;
  #remoteCastIds;
  #encounterNpcs;

  /**
   * @param {{entries: ReadonlyArray<object>, presentCastIds: ReadonlyArray<string>, remoteCastIds: ReadonlyArray<string>, encounterNpcs: ReadonlyArray<object>}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = SceneRoster.Settings;
    if (!SceneRoster.#isPlainObject(options)) {
      throw new TypeError(settings.Errors.ConstructorOptions);
    }
    const { entries, presentCastIds, remoteCastIds, encounterNpcs } = options;
    if (
      !Array.isArray(entries) ||
      !Array.isArray(presentCastIds) ||
      !Array.isArray(remoteCastIds) ||
      !Array.isArray(encounterNpcs)
    ) {
      throw new TypeError(settings.Errors.ConstructorOptions);
    }
    this.#entries = Object.freeze([...entries]);
    this.#presentEntries = Object.freeze(
      this.#entries.filter((entry) => entry.presence === SceneRoster.Presence.Present),
    );
    this.#remoteEntries = Object.freeze(
      this.#entries.filter((entry) => entry.presence === SceneRoster.Presence.Remote),
    );
    this.#absentEntries = Object.freeze(
      this.#entries.filter((entry) => entry.presence === SceneRoster.Presence.Absent),
    );
    this.#presentCastIds = Object.freeze([...presentCastIds]);
    this.#remoteCastIds = Object.freeze([...remoteCastIds]);
    this.#encounterNpcs = Object.freeze([...encounterNpcs]);
    Object.freeze(this);
  }

  /**
   * @returns {ReadonlyArray<Readonly<object>>}
   */
  get entries() {
    return this.#entries;
  }

  /**
   * @returns {ReadonlyArray<Readonly<object>>}
   */
  get presentEntries() {
    return this.#presentEntries;
  }

  /**
   * @returns {ReadonlyArray<Readonly<object>>}
   */
  get remoteEntries() {
    return this.#remoteEntries;
  }

  /**
   * @returns {ReadonlyArray<Readonly<object>>}
   */
  get absentEntries() {
    return this.#absentEntries;
  }

  /**
   * @returns {ReadonlyArray<string>}
   */
  get presentCastIds() {
    return this.#presentCastIds;
  }

  /**
   * @returns {ReadonlyArray<string>}
   */
  get remoteCastIds() {
    return this.#remoteCastIds;
  }

  /**
   * @returns {ReadonlyArray<Readonly<object>>}
   */
  get encounterNpcs() {
    return this.#encounterNpcs;
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== SceneRoster.Settings.ObjectType || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {object} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} errorPrefix
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertAllowedOptionKeys(options, allowedKeys, errorPrefix) {
    for (const optionKey of Reflect.ownKeys(options)) {
      if (typeof optionKey !== SceneRoster.Settings.StringType || !allowedKeys.includes(optionKey)) {
        throw new TypeError(`${errorPrefix}${String(optionKey)}`);
      }
    }
  }

  /**
   * @param {unknown} value
   * @param {string} errorMessage
   * @returns {void}
   * @throws {TypeError}
   */
  static assertCastIds(value, errorMessage) {
    const settings = SceneRoster.Settings;
    if (
      !Array.isArray(value) ||
      value.some((castId) => typeof castId !== settings.StringType || castId.trim().length === settings.Zero)
    ) {
      throw new TypeError(errorMessage);
    }
  }

  /**
   * @param {unknown} rawHandle
   * @param {unknown} rawName
   * @returns {string}
   */
  static #targetLabel(rawHandle, rawName) {
    const settings = SceneRoster.Settings;
    if (typeof rawHandle === settings.StringType && rawHandle.trim().length > settings.Zero) {
      return rawHandle.trim();
    }
    if (typeof rawName === settings.StringType && rawName.trim().length > settings.Zero) {
      return rawName.trim();
    }
    return settings.EmptyText;
  }

  /**
   * @param {{presence: string, active: boolean, leftTurnSeq: number | null, updatedAt: string}} npc
   * @param {number | undefined} turnSeq
   * @param {string | undefined} nowIso
   * @returns {void}
   */
  static #retireWalkOn(npc, turnSeq, nowIso) {
    npc.presence = EncounterNpcPresence.Departed;
    npc.active = false;
    npc.leftTurnSeq = turnSeq;
    npc.updatedAt = nowIso;
  }

  /**
   * @param {unknown} rawEntry
   * @param {string} errorMessage
   * @returns {object}
   * @throws {TypeError}
   */
  static #normalizeDeltaEntry(rawEntry, errorMessage) {
    if (typeof rawEntry === SceneRoster.Settings.StringType) {
      return { handle: rawEntry };
    }
    if (SceneRoster.#isPlainObject(rawEntry)) {
      return rawEntry;
    }
    throw new TypeError(errorMessage);
  }

  /**
   * @param {Readonly<{status: string}>} resolution
   * @param {string} targetLabel
   * @param {string} opDetail
   * @param {Array<Readonly<object>>} rosterRejections
   * @returns {boolean}
   */
  static #recordResolutionFailure(resolution, targetLabel, opDetail, rosterRejections) {
    const settings = SceneRoster.Settings;
    if (resolution.status === settings.ResolutionStatus.Unknown) {
      rosterRejections.push(
        Object.freeze({
          kind: SceneRoster.RejectionKind,
          reason: SceneRoster.RejectionReason.UnknownHandle,
          target: targetLabel,
          detail: opDetail,
        }),
      );
      return true;
    }
    if (resolution.status === settings.ResolutionStatus.Ambiguous) {
      rosterRejections.push(
        Object.freeze({
          kind: SceneRoster.RejectionKind,
          reason: SceneRoster.RejectionReason.AmbiguousHandle,
          target: targetLabel,
          detail: opDetail,
        }),
      );
      return true;
    }
    return false;
  }

  /**
   * @param {Readonly<{key: string, name: string, aliases: ReadonlyArray<string>, character: object}>} entry
   * @param {{encounterAccepted: boolean, mode: string, sceneChanged: boolean, trimmedOocNudge: string, playerText: string}} context
   * @param {boolean} isGrounded
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #isCastArrivalAllowed(entry, context, isGrounded) {
    const settings = SceneRoster.Settings;
    if (
      isGrounded ||
      context.encounterAccepted ||
      context.mode === TurnMode.Encounter ||
      context.sceneChanged ||
      context.trimmedOocNudge.length > settings.Zero
    ) {
      return true;
    }
    const playerText = context.playerText;
    if (playerText.trim().length === settings.Zero) {
      return false;
    }
    if (CastNameMatcher.isExplicitlyNamedInText(entry.character, null, playerText)) {
      return true;
    }
    const playerTokens = GlossaryMatcher.tokenize(playerText);
    if (playerTokens.length === settings.Zero) {
      return false;
    }
    const slugTokens = GlossaryMatcher.tokenize(entry.key);
    if (slugTokens.length > settings.Zero && GlossaryMatcher.containsTokenPhrase(playerTokens, slugTokens)) {
      return true;
    }
    const playerTokenSet = new Set(playerTokens);
    const labelSources = [entry.name, ...entry.aliases];
    for (const labelSource of labelSources) {
      if (typeof labelSource !== settings.StringType || labelSource.trim().length === settings.Zero) {
        continue;
      }
      for (const token of GlossaryMatcher.tokenize(labelSource)) {
        if (
          token.length >= settings.MinMentionTokenLength &&
          !settings.HonorificStopTokens.has(token) &&
          playerTokenSet.has(token)
        ) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * @param {{characters?: ReadonlyArray<object>, playerCharacterId?: string | null, preState: {presentIds: ReadonlyArray<string>, remoteIds: ReadonlyArray<string>}, preEncounterNpcs?: ReadonlyArray<object>, isSolo?: boolean}} [options]
   * @returns {SceneRoster}
   * @throws {TypeError | RangeError}
   */
  static fromState(options = {}) {
    const settings = SceneRoster.Settings;
    if (!SceneRoster.#isPlainObject(options)) {
      throw new TypeError(settings.Errors.FromStateOptions);
    }
    const {
      characters = [],
      playerCharacterId = null,
      preState,
      preEncounterNpcs = [],
      isSolo = false,
    } = options;

    if (!Array.isArray(characters)) {
      throw new TypeError(settings.Errors.CharactersArray);
    }
    if (playerCharacterId !== null) {
      if (typeof playerCharacterId !== settings.StringType) {
        throw new TypeError(settings.Errors.PlayerCharacterIdType);
      }
      if (playerCharacterId.trim().length === settings.Zero) {
        throw new RangeError(settings.Errors.PlayerCharacterIdType);
      }
    }
    if (!SceneRoster.#isPlainObject(preState)) {
      throw new TypeError(settings.Errors.PreStateObject);
    }
    if (!Array.isArray(preState.presentIds) || !Array.isArray(preState.remoteIds)) {
      throw new TypeError(settings.Errors.PreStateIdsArrays);
    }
    if (!Array.isArray(preEncounterNpcs)) {
      throw new TypeError(settings.Errors.PreEncounterNpcsArray);
    }
    if (typeof isSolo !== settings.BooleanType) {
      throw new TypeError(settings.Errors.IsSoloBoolean);
    }

    const rawPresentSet = new Set();
    const orderedRawPresentIds = [];
    for (const rawId of preState.presentIds) {
      if (typeof rawId !== settings.StringType || rawId.trim().length === settings.Zero) {
        throw new TypeError(settings.Errors.PreStateIdString);
      }
      if (!rawPresentSet.has(rawId)) {
        rawPresentSet.add(rawId);
        orderedRawPresentIds.push(rawId);
      }
    }

    const rawRemoteSet = new Set();
    const orderedRawRemoteIds = [];
    for (const rawId of preState.remoteIds) {
      if (typeof rawId !== settings.StringType || rawId.trim().length === settings.Zero) {
        throw new TypeError(settings.Errors.PreStateIdString);
      }
      if (!rawPresentSet.has(rawId) && !rawRemoteSet.has(rawId)) {
        rawRemoteSet.add(rawId);
        orderedRawRemoteIds.push(rawId);
      }
    }

    const entries = [];
    const includedCastIdSet = new Set();
    for (const character of characters) {
      if (!SceneRoster.#isPlainObject(character)) {
        throw new TypeError(settings.Errors.CharacterObject);
      }
      if (character.archived === true) {
        continue;
      }
      if (typeof character.id !== settings.StringType || character.id.trim().length === settings.Zero) {
        throw new RangeError(settings.Errors.CharacterId);
      }
      if (typeof character.slug !== settings.StringType || character.slug.trim().length === settings.Zero) {
        throw new RangeError(settings.Errors.CharacterSlug);
      }
      if (typeof character.name !== settings.StringType) {
        throw new TypeError(settings.Errors.CharacterName);
      }
      const isPlayer = (playerCharacterId !== null && character.id === playerCharacterId) ||
        character.isPlayer === true;
      if (isSolo && !isPlayer) {
        continue;
      }
      includedCastIdSet.add(character.id);
      const presence = rawPresentSet.has(character.id)
        ? SceneRoster.Presence.Present
        : (rawRemoteSet.has(character.id) ? SceneRoster.Presence.Remote : SceneRoster.Presence.Absent);
      const aliases = Array.isArray(character.aliases)
        ? Object.freeze(
            character.aliases
              .filter((alias) => typeof alias === settings.StringType && alias.trim().length > settings.Zero)
              .map((alias) => alias.trim()),
          )
        : Object.freeze([]);
      entries.push(
        Object.freeze({
          kind: SceneRoster.Kind.Cast,
          id: character.id,
          key: character.slug,
          name: character.name,
          aliases,
          isPlayer,
          tier: character.tier ?? null,
          presence,
          character,
        }),
      );
    }

    const presentCastIds = orderedRawPresentIds.filter((charId) => includedCastIdSet.has(charId));
    const remoteCastIds = orderedRawRemoteIds.filter((charId) => includedCastIdSet.has(charId));

    const encounterNpcs = [];
    for (const rawNpc of preEncounterNpcs) {
      if (!SceneRoster.#isPlainObject(rawNpc)) {
        throw new TypeError(settings.Errors.NpcObject);
      }
      if (typeof rawNpc.id !== settings.StringType || rawNpc.id.trim().length === settings.Zero) {
        throw new RangeError(settings.Errors.NpcId);
      }
      if (typeof rawNpc.handle !== settings.StringType || rawNpc.handle.trim().length === settings.Zero) {
        throw new RangeError(settings.Errors.NpcHandle);
      }
      const npcPresence = EncounterNpcRoster.presenceOf(rawNpc);
      const frozenNpc = Object.freeze({
        ...rawNpc,
        knowledgeDomains: EncounterNpcRoster.parseKnowledgeDomains(rawNpc.knowledgeDomains),
        presence: npcPresence,
        active: npcPresence === EncounterNpcPresence.Active,
      });
      encounterNpcs.push(frozenNpc);
      let rosterPresence;
      if (npcPresence === EncounterNpcPresence.Active) {
        rosterPresence = SceneRoster.Presence.Present;
      } else if (npcPresence === EncounterNpcPresence.Remote) {
        rosterPresence = SceneRoster.Presence.Remote;
      } else {
        rosterPresence = SceneRoster.Presence.Absent;
      }
      entries.push(
        Object.freeze({
          kind: SceneRoster.Kind.Npc,
          id: frozenNpc.id,
          key: frozenNpc.handle,
          name: typeof frozenNpc.name === settings.StringType ? frozenNpc.name : settings.EmptyText,
          aliases: Object.freeze([]),
          isPlayer: false,
          presence: rosterPresence,
          npc: frozenNpc,
        }),
      );
    }

    return new SceneRoster({
      entries,
      presentCastIds,
      remoteCastIds,
      encounterNpcs,
    });
  }

  /**
   * @param {string | null | undefined} rawIdentifier
   * @param {{rawName?: string | null, allowedKinds?: ReadonlyArray<string> | ReadonlySet<string> | null, preferNonAbsent?: boolean}} [options]
   * @returns {Readonly<{status: 'matched', entry: Readonly<object>} | {status: 'ambiguous', candidates: ReadonlyArray<Readonly<object>>} | {status: 'unknown'}>}
   * @throws {TypeError | RangeError}
   */
  resolve(rawIdentifier, options = {}) {
    const settings = SceneRoster.Settings;
    if (
      rawIdentifier !== null &&
      rawIdentifier !== undefined &&
      typeof rawIdentifier !== settings.StringType
    ) {
      throw new TypeError(settings.Errors.ResolveIdentifierType);
    }
    if (!SceneRoster.#isPlainObject(options)) {
      throw new TypeError(settings.Errors.ResolveOptionsObject);
    }
    const {
      rawName = settings.EmptyText,
      allowedKinds = null,
      preferNonAbsent = false,
    } = options;
    if (rawName !== null && rawName !== undefined && typeof rawName !== settings.StringType) {
      throw new TypeError(settings.Errors.ResolveNameType);
    }
    if (typeof preferNonAbsent !== settings.BooleanType) {
      throw new TypeError(settings.Errors.PreferNonAbsentBoolean);
    }

    let allowedKindSet = null;
    if (allowedKinds !== null) {
      const validKinds = Object.values(SceneRoster.Kind);
      let rawKindList;
      if (allowedKinds instanceof Set) {
        rawKindList = [...allowedKinds];
      } else if (Array.isArray(allowedKinds)) {
        rawKindList = allowedKinds;
      } else {
        throw new TypeError(settings.Errors.AllowedKindsType);
      }
      for (const kindValue of rawKindList) {
        if (typeof kindValue !== settings.StringType || !validKinds.includes(kindValue)) {
          throw new RangeError(`${settings.Errors.AllowedKindValue}${String(kindValue)}`);
        }
      }
      allowedKindSet = new Set(rawKindList);
    }

    /**
     * @param {Readonly<{kind: string}>} entry
     * @returns {boolean}
     */
    const isAllowedKind = (entry) => allowedKindSet === null || allowedKindSet.has(entry.kind);
    const mergedCastEntries = new Map();
    const candidateEntries = this.#entries.filter((entry) => {
      if (entry.kind !== SceneRoster.Kind.Npc || !EncounterNpcRoster.isMerged(entry.npc)) {
        return isAllowedKind(entry);
      }
      const castEntry = this.#entries.find(
        (other) => other.kind === SceneRoster.Kind.Cast && other.id === entry.npc.mergedIntoCharacterId,
      );
      if (castEntry === undefined || !isAllowedKind(castEntry)) {
        return false;
      }
      mergedCastEntries.set(entry, castEntry);
      return true;
    });

    const trimmedRaw = typeof rawIdentifier === settings.StringType
      ? rawIdentifier.trim()
      : settings.EmptyText;
    const trimmedName = typeof rawName === settings.StringType
      ? rawName.trim()
      : settings.EmptyText;
    const lowerRaw = trimmedRaw.toLowerCase();
    const slugRaw = trimmedRaw.length > settings.Zero
      ? EncounterNpcRoster.slugify(trimmedRaw)
      : settings.EmptyText;

    if (lowerRaw.length > settings.Zero || slugRaw.length > settings.Zero) {
      const castKeyMatch = candidateEntries.find((entry) => {
        if (entry.kind !== SceneRoster.Kind.Cast) {
          return false;
        }
        const entryKeyLower = entry.key.toLowerCase();
        return (
          entryKeyLower === lowerRaw ||
          (slugRaw.length > settings.Zero && EncounterNpcRoster.slugify(entry.key) === slugRaw)
        );
      });
      if (castKeyMatch !== undefined) {
        return Object.freeze({
          status: settings.ResolutionStatus.Matched,
          entry: castKeyMatch,
        });
      }

      if (slugRaw.length > settings.Zero) {
        const npcKeyMatch = candidateEntries.find((entry) => {
          return (
            entry.kind === SceneRoster.Kind.Npc &&
            (entry.key === slugRaw || EncounterNpcRoster.slugify(entry.key) === slugRaw)
          );
        });
        if (npcKeyMatch !== undefined) {
          return Object.freeze({
            status: settings.ResolutionStatus.Matched,
            entry: mergedCastEntries.get(npcKeyMatch) ?? npcKeyMatch,
          });
        }
      }
    }

    const castLookupCandidates = [];
    if (trimmedRaw.length > settings.Zero) {
      castLookupCandidates.push(trimmedRaw);
    }
    if (trimmedName.length > settings.Zero && trimmedName.toLowerCase() !== lowerRaw) {
      castLookupCandidates.push(trimmedName);
    }
    for (const castLookupText of castLookupCandidates) {
      const castLower = castLookupText.toLowerCase();
      const castSlug = EncounterNpcRoster.slugify(castLookupText);
      const castNameMatches = candidateEntries.filter((entry) => {
        if (entry.kind !== SceneRoster.Kind.Cast) {
          return false;
        }
        const labels = [entry.name, ...entry.aliases];
        return labels.some((label) => {
          const trimmedLabel = label.trim();
          if (trimmedLabel.length === settings.Zero) {
            return false;
          }
          return (
            trimmedLabel.toLowerCase() === castLower ||
            (castSlug.length > settings.Zero && EncounterNpcRoster.slugify(trimmedLabel) === castSlug)
          );
        });
      });
      if (castNameMatches.length === settings.One) {
        return Object.freeze({
          status: settings.ResolutionStatus.Matched,
          entry: castNameMatches[settings.Zero],
        });
      }
      if (castNameMatches.length > settings.One) {
        return Object.freeze({
          status: settings.ResolutionStatus.Ambiguous,
          candidates: Object.freeze([...castNameMatches]),
        });
      }
    }

    const npcLookupCandidates = [];
    if (trimmedName.length > settings.Zero) {
      npcLookupCandidates.push(trimmedName);
    }
    if (trimmedRaw.length > settings.Zero && lowerRaw !== trimmedName.toLowerCase()) {
      npcLookupCandidates.push(trimmedRaw);
    }
    for (const npcCandidateText of npcLookupCandidates) {
      const npcMatches = candidateEntries.filter((entry) => {
        return (
          entry.kind === SceneRoster.Kind.Npc &&
          EncounterNpcRoster.namesMatch(entry.name, npcCandidateText)
        );
      });
      if (preferNonAbsent && npcMatches.length > settings.One) {
        const nonAbsentMatches = npcMatches.filter((entry) => {
          return entry.presence !== SceneRoster.Presence.Absent;
        });
        if (nonAbsentMatches.length === settings.One) {
          return Object.freeze({
            status: settings.ResolutionStatus.Matched,
            entry: nonAbsentMatches[settings.Zero],
          });
        }
      }
      const matchedEntries = [...new Set(npcMatches.map((entry) => mergedCastEntries.get(entry) ?? entry))];
      if (matchedEntries.length === settings.One) {
        return Object.freeze({
          status: settings.ResolutionStatus.Matched,
          entry: matchedEntries[settings.Zero],
        });
      }
      if (matchedEntries.length > settings.One) {
        return Object.freeze({
          status: settings.ResolutionStatus.Ambiguous,
          candidates: Object.freeze(matchedEntries),
        });
      }
    }

    return Object.freeze({ status: settings.ResolutionStatus.Unknown });
  }

  /**
   * @param {{preRoster: SceneRoster, recentTurns?: ReadonlyArray<object>}} [options]
   * @returns {Map<string, number>}
   * @throws {TypeError}
   */
  static computeCastQuietTurns(options = {}) {
    const settings = SceneRoster.Settings;
    if (!SceneRoster.#isPlainObject(options)) {
      throw new TypeError(settings.Errors.ComputeQuietOptionsObject);
    }
    SceneRoster.#assertAllowedOptionKeys(
      options,
      settings.AllowedComputeQuietOptionKeys,
      settings.Errors.UnknownComputeQuietOptionPrefix,
    );
    const { preRoster, recentTurns = [] } = options;
    if (!(preRoster instanceof SceneRoster)) {
      throw new TypeError(settings.Errors.PreRosterInstance);
    }
    if (!Array.isArray(recentTurns)) {
      throw new TypeError(settings.Errors.RecentTurnsArray);
    }

    const assistantTurns = [];
    for (let index = recentTurns.length - settings.One; index >= settings.Zero; index -= settings.One) {
      const turn = recentTurns[index];
      if (turn !== null && typeof turn === settings.ObjectType && turn.role === TurnRole.Assistant) {
        assistantTurns.push(turn);
      }
    }

    const quietTurnsById = new Map();
    if (assistantTurns.length === settings.Zero) {
      return quietTurnsById;
    }

    const inSceneEntries = [...preRoster.presentEntries, ...preRoster.remoteEntries];
    for (const entry of inSceneEntries) {
      if (entry.kind !== SceneRoster.Kind.Cast || entry.isPlayer) {
        continue;
      }
      let quietCount = settings.Zero;
      let spokeOnNewestTurn = false;
      for (let turnIndex = settings.Zero; turnIndex < assistantTurns.length; turnIndex += settings.One) {
        const turn = assistantTurns[turnIndex];
        const spoke = Array.isArray(turn.beats) && turn.beats.some((beat) => {
          return (
            beat !== null &&
            typeof beat === settings.ObjectType &&
            beat.speakerType === SpeakerType.Character &&
            beat.characterId === entry.id
          );
        });
        if (spoke) {
          if (turnIndex === settings.Zero) {
            spokeOnNewestTurn = true;
          }
          break;
        }
        const hasSceneStateAfter =
          SceneRoster.#isPlainObject(turn.sceneStateAfter) &&
          (
            Array.isArray(turn.sceneStateAfter.presentIds) ||
            Array.isArray(turn.sceneStateAfter.remoteIds)
          );
        if (hasSceneStateAfter) {
          const wasPresent = Array.isArray(turn.sceneStateAfter.presentIds) &&
            turn.sceneStateAfter.presentIds.includes(entry.id);
          const wasRemote = Array.isArray(turn.sceneStateAfter.remoteIds) &&
            turn.sceneStateAfter.remoteIds.includes(entry.id);
          if (!wasPresent && !wasRemote) {
            break;
          }
        } else if (Array.isArray(turn.witnessIds) && turn.witnessIds.length > settings.Zero) {
          if (!turn.witnessIds.includes(entry.id)) {
            break;
          }
        }
        quietCount += settings.One;
      }
      if (spokeOnNewestTurn) {
        quietTurnsById.set(entry.id, settings.Zero);
      } else if (quietCount > settings.Zero) {
        quietTurnsById.set(entry.id, quietCount);
      }
    }

    return quietTurnsById;
  }

  /**
   * @param {{budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number, isSolo?: boolean, castQuietTurnsById?: ReadonlyMap<string, number> | null}} [options]
   * @returns {Readonly<{mandatoryText: string, text: string, tokens: number, includedNpcHandles: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  formatForDirector(options = {}) {
    const settings = SceneRoster.Settings;
    if (!SceneRoster.#isPlainObject(options)) {
      throw new TypeError(settings.Errors.FormatOptionsObject);
    }
    SceneRoster.#assertAllowedOptionKeys(
      options,
      settings.AllowedFormatOptionKeys,
      settings.Errors.UnknownFormatOptionPrefix,
    );
    const {
      budget,
      usedTokens = settings.Zero,
      isSolo = false,
      castQuietTurnsById = null,
    } = options;
    RequestBudget.validateUsage(budget, usedTokens);
    if (typeof isSolo !== settings.BooleanType) {
      throw new TypeError(settings.Errors.IsSoloBoolean);
    }
    if (castQuietTurnsById !== null) {
      if (!(castQuietTurnsById instanceof Map)) {
        throw new TypeError(settings.Errors.CastQuietTurnsMap);
      }
      for (const [castId, quietCount] of castQuietTurnsById.entries()) {
        if (typeof castId !== settings.StringType || castId.trim().length === settings.Zero) {
          throw new TypeError(settings.Errors.CastQuietTurnsMap);
        }
        if (typeof quietCount !== settings.NumberType) {
          throw new TypeError(settings.Errors.CastQuietTurnsMap);
        }
        if (!Number.isSafeInteger(quietCount) || quietCount < settings.Zero) {
          throw new RangeError(settings.Errors.CastQuietTurnsMap);
        }
      }
    }

    /**
     * @param {Readonly<object>} entry
     * @returns {string}
     */
    const formatCastLine = (entry) => {
      const prefix = entry.isPlayer ? settings.CastPlayerPrefix : settings.CastPrefix;
      let quietSuffix = settings.EmptyText;
      if (
        !isSolo &&
        entry.kind === SceneRoster.Kind.Cast &&
        !entry.isPlayer &&
        castQuietTurnsById !== null &&
        castQuietTurnsById.has(entry.id)
      ) {
        const quietCount = castQuietTurnsById.get(entry.id);
        if (quietCount === settings.Zero) {
          quietSuffix = settings.SpokeLastTurnSuffix;
        } else if (quietCount === settings.One) {
          quietSuffix = settings.QuietOneTurnSuffix;
        } else {
          quietSuffix = `${settings.QuietTurnsPrefix}${quietCount}${settings.QuietTurnsSuffix}`;
        }
      }
      return `${prefix}${entry.key}${settings.KeyCloseBracket}${entry.name}${quietSuffix}`;
    };

    const presentCastLines = this.#presentEntries
      .filter((entry) => entry.kind === SceneRoster.Kind.Cast && (!isSolo || entry.isPlayer))
      .map(formatCastLine);
    const remoteCastLines = this.#remoteEntries
      .filter((entry) => entry.kind === SceneRoster.Kind.Cast && (!isSolo || entry.isPlayer))
      .map(formatCastLine);

    /**
     * @param {ReadonlyArray<string>} presentNpcLines
     * @param {ReadonlyArray<string>} remoteNpcLines
     * @returns {string}
     */
    const renderBlock = (presentNpcLines, remoteNpcLines) => {
      const presentBody = presentCastLines.length > settings.Zero || presentNpcLines.length > settings.Zero
        ? [...presentCastLines, ...presentNpcLines]
        : [settings.NoneLine];
      const remoteBody = remoteCastLines.length > settings.Zero || remoteNpcLines.length > settings.Zero
        ? [...remoteCastLines, ...remoteNpcLines]
        : [settings.NoneLine];
      return [
        settings.OpenTag,
        settings.PresentHeading,
        ...presentBody,
        settings.RemoteHeading,
        ...remoteBody,
        settings.CloseTag,
      ].join(settings.LineSeparator);
    };

    /**
     * @param {ReadonlyArray<Readonly<object>>} sectionEntries
     * @returns {Array<{handle: string, introducedTurnSeq: number, inputIndex: number, orderIndex: number, line: string}>}
     */
    const prepareNpcItems = (sectionEntries) => {
      const rawItems = sectionEntries
        .filter((entry) => entry.kind === SceneRoster.Kind.Npc)
        .map((entry, inputIndex) => {
          const detailLine = EncounterNpcRoster.formatNpcDetailLine(entry.npc, {
            includePrivatePersonality: true,
          });
          return {
            handle: entry.key,
            introducedTurnSeq: Number.isInteger(entry.npc.introducedTurnSeq)
              ? entry.npc.introducedTurnSeq
              : settings.Zero,
            inputIndex,
            line: `${settings.NpcPrefix}${entry.key}${settings.KeyCloseBracket}${detailLine}`,
          };
        });
      rawItems.sort((leftItem, rightItem) => {
        if (leftItem.introducedTurnSeq !== rightItem.introducedTurnSeq) {
          return leftItem.introducedTurnSeq - rightItem.introducedTurnSeq;
        }
        return leftItem.inputIndex - rightItem.inputIndex;
      });
      return rawItems.map((item, orderIndex) => ({ ...item, orderIndex }));
    };

    const mandatoryText = renderBlock([], []);
    const presentNpcItems = prepareNpcItems(this.#presentEntries);
    const remoteNpcItems = prepareNpcItems(this.#remoteEntries);

    const acceptedPresent = [];
    for (const candidateItem of [...presentNpcItems].reverse()) {
      const orderedPresent = [...acceptedPresent, candidateItem].sort(
        (leftItem, rightItem) => leftItem.orderIndex - rightItem.orderIndex,
      );
      const candidateBlock = renderBlock(
        orderedPresent.map((item) => item.line),
        [],
      );
      if (budget.fits(usedTokens, candidateBlock)) {
        acceptedPresent.push(candidateItem);
      }
    }
    acceptedPresent.sort((leftItem, rightItem) => leftItem.orderIndex - rightItem.orderIndex);
    const acceptedPresentLines = acceptedPresent.map((item) => item.line);

    const acceptedRemote = [];
    for (const candidateItem of [...remoteNpcItems].reverse()) {
      const orderedRemote = [...acceptedRemote, candidateItem].sort(
        (leftItem, rightItem) => leftItem.orderIndex - rightItem.orderIndex,
      );
      const candidateBlock = renderBlock(
        acceptedPresentLines,
        orderedRemote.map((item) => item.line),
      );
      if (budget.fits(usedTokens, candidateBlock)) {
        acceptedRemote.push(candidateItem);
      }
    }
    acceptedRemote.sort((leftItem, rightItem) => leftItem.orderIndex - rightItem.orderIndex);
    const acceptedRemoteLines = acceptedRemote.map((item) => item.line);

    const text = renderBlock(acceptedPresentLines, acceptedRemoteLines);
    const includedNpcHandles = [
      ...acceptedPresent.map((item) => item.handle),
      ...acceptedRemote.map((item) => item.handle),
    ];

    return Object.freeze({
      mandatoryText,
      text,
      tokens: budget.estimate(text),
      includedNpcHandles: Object.freeze(includedNpcHandles),
    });
  }

  /**
   * @param {{npcReturns?: ReadonlyArray<string | object>, npcRemotes?: ReadonlyArray<string | object>, npcMerges?: ReadonlyArray<{into?: string}>}} [plan]
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  candidateParticipantIds(plan = {}) {
    const settings = SceneRoster.Settings;
    if (!SceneRoster.#isPlainObject(plan)) {
      throw new TypeError(settings.Errors.PlanObject);
    }
    const candidateIds = [...this.#presentCastIds, ...this.#remoteCastIds];
    const seenIds = new Set(candidateIds);
    const castOnlyOptions = { allowedKinds: [SceneRoster.Kind.Cast] };
    const mergeTargets = Array.isArray(plan.npcMerges) ? plan.npcMerges.map((merge) => merge?.into) : null;
    for (const rawList of [plan.npcReturns, plan.npcRemotes, mergeTargets]) {
      if (!Array.isArray(rawList)) {
        continue;
      }
      for (const rawEntry of rawList) {
        let rawHandle = settings.EmptyText;
        let rawName = settings.EmptyText;
        if (typeof rawEntry === settings.StringType) {
          rawHandle = rawEntry;
        } else if (SceneRoster.#isPlainObject(rawEntry)) {
          rawHandle = typeof rawEntry.handle === settings.StringType ? rawEntry.handle : settings.EmptyText;
          rawName = typeof rawEntry.name === settings.StringType ? rawEntry.name : settings.EmptyText;
        } else {
          continue;
        }
        const resolution = this.resolve(rawHandle, { ...castOnlyOptions, rawName });
        if (resolution.status === settings.ResolutionStatus.Matched && !seenIds.has(resolution.entry.id)) {
          seenIds.add(resolution.entry.id);
          candidateIds.push(resolution.entry.id);
        }
      }
    }
    return Object.freeze(candidateIds);
  }

  /**
   * @param {{playerText?: string, characters?: ReadonlyArray<object>, participantIds?: ReadonlyArray<string> | ReadonlySet<string>, playerCharacterId?: string | null, encounterNpcs?: ReadonlyArray<object>}} [options]
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  static findAddressedCastIds(options = {}) {
    const settings = SceneRoster.Settings;
    if (!SceneRoster.#isPlainObject(options)) {
      throw new TypeError(settings.Errors.FindAddressedOptionsObject);
    }
    const {
      playerText = settings.EmptyText,
      characters = [],
      participantIds = [],
      playerCharacterId = null,
      encounterNpcs = [],
    } = options;

    if (typeof playerText !== settings.StringType) {
      throw new TypeError(settings.Errors.PlayerTextString);
    }
    if (!Array.isArray(characters)) {
      throw new TypeError(settings.Errors.CharactersArray);
    }
    let participantIdList;
    if (participantIds instanceof Set) {
      participantIdList = [...participantIds];
    } else if (Array.isArray(participantIds)) {
      participantIdList = participantIds;
    } else {
      throw new TypeError(settings.Errors.ParticipantIdsType);
    }
    const participantIdSet = new Set();
    for (const participantId of participantIdList) {
      if (typeof participantId !== settings.StringType || participantId.trim().length === settings.Zero) {
        throw new TypeError(settings.Errors.ParticipantIdString);
      }
      participantIdSet.add(participantId);
    }
    if (playerCharacterId !== null) {
      if (typeof playerCharacterId !== settings.StringType) {
        throw new TypeError(settings.Errors.PlayerCharacterIdType);
      }
      if (playerCharacterId.trim().length === settings.Zero) {
        throw new RangeError(settings.Errors.PlayerCharacterIdType);
      }
    }
    if (!Array.isArray(encounterNpcs)) {
      throw new TypeError(settings.Errors.EncounterNpcsArray);
    }

    const strippedPlayerText = PrivateThoughts.strip(playerText);
    if (strippedPlayerText.length === settings.Zero || participantIdSet.size === settings.Zero) {
      return Object.freeze([]);
    }
    const playerTokens = GlossaryMatcher.tokenize(strippedPlayerText);
    if (playerTokens.length === settings.Zero) {
      return Object.freeze([]);
    }

    const eligibleCharacters = [];
    const seenCharIds = new Set();
    const firstNameTokenCounts = new Map();

    /**
     * @param {Set<string>} tokenSet
     * @returns {void}
     */
    const recordParticipantTokens = (tokenSet) => {
      for (const token of tokenSet) {
        firstNameTokenCounts.set(
          token,
          (firstNameTokenCounts.get(token) ?? settings.Zero) + settings.One,
        );
      }
    };

    for (const character of characters) {
      if (!SceneRoster.#isPlainObject(character)) {
        throw new TypeError(settings.Errors.CharacterObject);
      }
      if (character.archived === true) {
        continue;
      }
      if (typeof character.id !== settings.StringType || character.id.trim().length === settings.Zero) {
        throw new RangeError(settings.Errors.CharacterId);
      }
      if (typeof character.name !== settings.StringType) {
        throw new TypeError(settings.Errors.CharacterName);
      }
      if (seenCharIds.has(character.id) || !participantIdSet.has(character.id)) {
        continue;
      }
      seenCharIds.add(character.id);
      const isPlayer = character.isPlayer === true ||
        (playerCharacterId !== null && character.id === playerCharacterId);
      const trimmedName = character.name.trim();
      const aliases = Array.isArray(character.aliases) ? character.aliases : [];
      const participantSingleTokens = new Set();
      let safeFirstNameToken = null;
      if (trimmedName.length > settings.Zero) {
        const nameTokens = GlossaryMatcher.tokenize(trimmedName);
        if (nameTokens.length === settings.One) {
          participantSingleTokens.add(nameTokens[settings.Zero]);
        }
        const extractedFirstName = CastNameMatcher.extractFirstName(trimmedName);
        if (extractedFirstName !== null) {
          const firstNameTokens = GlossaryMatcher.tokenize(extractedFirstName);
          if (
            firstNameTokens.length === settings.One &&
            !settings.HonorificStopTokens.has(firstNameTokens[settings.Zero])
          ) {
            safeFirstNameToken = firstNameTokens[settings.Zero];
            participantSingleTokens.add(safeFirstNameToken);
          }
        }
      }
      for (const alias of aliases) {
        if (typeof alias !== settings.StringType) {
          continue;
        }
        const trimmedAlias = alias.trim();
        if (trimmedAlias.length === settings.Zero) {
          continue;
        }
        const aliasTokens = GlossaryMatcher.tokenize(trimmedAlias);
        if (aliasTokens.length === settings.One) {
          participantSingleTokens.add(aliasTokens[settings.Zero]);
        }
      }
      recordParticipantTokens(participantSingleTokens);

      if (!isPlayer) {
        eligibleCharacters.push({
          id: character.id,
          trimmedName,
          aliases,
          safeFirstNameToken,
        });
      }
    }

    for (const rawNpc of encounterNpcs) {
      if (!SceneRoster.#isPlainObject(rawNpc)) {
        throw new TypeError(settings.Errors.NpcObject);
      }
      if (EncounterNpcRoster.presenceOf(rawNpc) === EncounterNpcPresence.Departed) {
        continue;
      }
      const npcSingleTokens = new Set();
      if (typeof rawNpc.name === settings.StringType) {
        const trimmedNpcName = rawNpc.name.trim();
        if (trimmedNpcName.length > settings.Zero) {
          const npcNameTokens = GlossaryMatcher.tokenize(trimmedNpcName);
          if (npcNameTokens.length === settings.One) {
            npcSingleTokens.add(npcNameTokens[settings.Zero]);
          }
          const npcFirstName = CastNameMatcher.extractFirstName(trimmedNpcName);
          if (npcFirstName !== null) {
            const npcFirstTokens = GlossaryMatcher.tokenize(npcFirstName);
            if (npcFirstTokens.length === settings.One) {
              npcSingleTokens.add(npcFirstTokens[settings.Zero]);
            }
          }
        }
      }
      if (typeof rawNpc.handle === settings.StringType) {
        const trimmedHandle = rawNpc.handle.trim();
        if (trimmedHandle.length > settings.Zero) {
          const handleTokens = GlossaryMatcher.tokenize(trimmedHandle);
          if (handleTokens.length === settings.One) {
            npcSingleTokens.add(handleTokens[settings.Zero]);
          }
        }
      }
      recordParticipantTokens(npcSingleTokens);
    }

    const addressedIds = [];
    for (const candidate of eligibleCharacters) {
      const matchTokenPhrases = [];
      if (candidate.trimmedName.length > settings.Zero) {
        const nameTokens = GlossaryMatcher.tokenize(candidate.trimmedName);
        if (nameTokens.length > settings.Zero) {
          matchTokenPhrases.push(nameTokens);
        }
      }
      for (const alias of candidate.aliases) {
        if (typeof alias !== settings.StringType) {
          continue;
        }
        const trimmedAlias = alias.trim();
        if (trimmedAlias.length === settings.Zero) {
          continue;
        }
        const aliasTokens = GlossaryMatcher.tokenize(trimmedAlias);
        if (aliasTokens.length > settings.Zero) {
          matchTokenPhrases.push(aliasTokens);
        }
      }
      if (
        candidate.safeFirstNameToken !== null &&
        firstNameTokenCounts.get(candidate.safeFirstNameToken) === settings.One
      ) {
        matchTokenPhrases.push([candidate.safeFirstNameToken]);
      }

      const isAddressed = matchTokenPhrases.some((phraseTokens) => {
        return GlossaryMatcher.containsTokenPhrase(playerTokens, phraseTokens);
      });
      if (isAddressed) {
        addressedIds.push(candidate.id);
      }
    }

    return Object.freeze(addressedIds);
  }

  /**
   * @param {{preRoster: SceneRoster, plan: object, sceneChanged?: boolean, encounterAccepted?: boolean, playerText?: string, oocNudge?: string | null, mode: string, playerChar?: object | null, userInputKind?: string, isSolo?: boolean, addressedCastIds?: ReadonlyArray<string>, maxResponders?: number | null, pacing?: string, sceneNumber: number, turnSeq?: number, nowIso?: string, writtenForCastIds?: ReadonlyArray<string>, inFlashback?: boolean}} [options]
   * @returns {Readonly<{nextRoster: SceneRoster, nextPresentIds: ReadonlyArray<string>, nextRemoteIds: ReadonlyArray<string>, nextEncounterNpcs: ReadonlyArray<Readonly<object>>, arrivedCastIds: ReadonlyArray<string>, describedCastIds: ReadonlyArray<string>, writtenCastIds: ReadonlyArray<string>, mergedWalkOns: ReadonlyArray<Readonly<{handle: string, characterId: string}>>, remoteConnectedCastIds: ReadonlyArray<string>, leftCastIds: ReadonlyArray<string>, arrivedEncounterNpcs: ReadonlyArray<Readonly<object>>, remoteConnectedEncounterNpcs: ReadonlyArray<Readonly<object>>, leftEncounterNpcs: ReadonlyArray<Readonly<object>>, responders: ReadonlyArray<Readonly<object>>, walkOnDirections: ReadonlyArray<Readonly<object>>, effectiveResponderCap: number | null, rosterRejections: ReadonlyArray<Readonly<object>>, hasActionableRosterRejection: boolean}>}
   * @throws {TypeError | RangeError}
   */
  static applyPlan(options = {}) {
    const settings = SceneRoster.Settings;
    if (!SceneRoster.#isPlainObject(options)) {
      throw new TypeError(settings.Errors.ApplyPlanOptionsObject);
    }
    const {
      preRoster,
      plan,
      sceneChanged = false,
      encounterAccepted = false,
      playerText = settings.EmptyText,
      oocNudge = null,
      mode,
      playerChar = null,
      userInputKind = settings.InputKind.PlayerInScene,
      isSolo = false,
      addressedCastIds = [],
      maxResponders = null,
      pacing = settings.Pacing.FocusedOne,
      sceneNumber,
      turnSeq = settings.Zero,
      nowIso = new Date().toISOString(),
      writtenForCastIds = [],
      inFlashback = false,
    } = options;

    if (!(preRoster instanceof SceneRoster)) {
      throw new TypeError(settings.Errors.PreRosterInstance);
    }
    if (!SceneRoster.#isPlainObject(plan)) {
      throw new TypeError(settings.Errors.PlanObject);
    }
    if (typeof sceneChanged !== settings.BooleanType) {
      throw new TypeError(settings.Errors.SceneChangedBoolean);
    }
    if (typeof encounterAccepted !== settings.BooleanType) {
      throw new TypeError(settings.Errors.EncounterAcceptedBoolean);
    }
    if (typeof playerText !== settings.StringType) {
      throw new TypeError(settings.Errors.PlayerTextString);
    }
    if (oocNudge !== null && oocNudge !== undefined && typeof oocNudge !== settings.StringType) {
      throw new TypeError(settings.Errors.OocNudgeType);
    }
    TurnMode.label(mode);
    if (playerChar !== null) {
      if (
        !SceneRoster.#isPlainObject(playerChar) ||
        typeof playerChar.id !== settings.StringType ||
        playerChar.id.trim().length === settings.Zero
      ) {
        throw new TypeError(settings.Errors.PlayerCharObject);
      }
    }
    const validInputKinds = Object.values(settings.InputKind);
    if (typeof userInputKind !== settings.StringType || !validInputKinds.includes(userInputKind)) {
      throw new RangeError(`${settings.Errors.UserInputKindInvalid}${String(userInputKind)}`);
    }
    if (typeof isSolo !== settings.BooleanType) {
      throw new TypeError(settings.Errors.IsSoloBoolean);
    }
    SceneRoster.assertCastIds(addressedCastIds, settings.Errors.AddressedCastIdsArray);
    SceneRoster.assertCastIds(writtenForCastIds, settings.Errors.WrittenForCastIdsArray);
    if (typeof inFlashback !== settings.BooleanType) {
      throw new TypeError(settings.Errors.InFlashbackBoolean);
    }
    if (maxResponders !== null) {
      if (typeof maxResponders !== settings.NumberType) {
        throw new TypeError(settings.Errors.MaxRespondersType);
      }
      if (!Number.isInteger(maxResponders) || maxResponders < settings.Zero) {
        throw new RangeError(settings.Errors.MaxRespondersType);
      }
    }
    const validPacings = Object.values(settings.Pacing);
    if (typeof pacing !== settings.StringType || !validPacings.includes(pacing)) {
      throw new RangeError(`${settings.Errors.PacingInvalid}${String(pacing)}`);
    }
    if (typeof sceneNumber !== settings.NumberType) {
      throw new TypeError(settings.Errors.SceneNumberInvalid);
    }
    if (!Number.isInteger(sceneNumber) || sceneNumber < settings.One) {
      throw new RangeError(settings.Errors.SceneNumberInvalid);
    }
    if (typeof turnSeq !== settings.NumberType) {
      throw new TypeError(settings.Errors.TurnSeqInvalid);
    }
    if (!Number.isInteger(turnSeq) || turnSeq < settings.Zero) {
      throw new RangeError(settings.Errors.TurnSeqInvalid);
    }
    if (typeof nowIso !== settings.StringType || nowIso.trim().length === settings.Zero) {
      throw new RangeError(settings.Errors.NowIsoInvalid);
    }

    const npcLeaves = plan.npcLeaves === undefined ? [] : plan.npcLeaves;
    const npcReturns = plan.npcReturns === undefined ? [] : plan.npcReturns;
    const npcRemotes = plan.npcRemotes === undefined ? [] : plan.npcRemotes;
    const npcAdds = plan.npcAdds === undefined ? [] : plan.npcAdds;
    const npcUpdates = plan.npcUpdates === undefined ? [] : plan.npcUpdates;
    const rawDirections = plan.rawDirections === undefined ? [] : plan.rawDirections;
    const npcMerges = plan.npcMerges === undefined ? [] : plan.npcMerges;

    for (const [fieldName, fieldValue] of [
      [settings.Ops.NpcLeave, npcLeaves],
      [settings.Ops.NpcReturn, npcReturns],
      [settings.Ops.NpcRemote, npcRemotes],
      [settings.Ops.NpcAdd, npcAdds],
      [settings.Ops.NpcUpdate, npcUpdates],
      [settings.Ops.Direction, rawDirections],
      [settings.Ops.NpcMerge, npcMerges],
    ]) {
      if (!Array.isArray(fieldValue)) {
        throw new TypeError(`${settings.Errors.PlanArrayField}${fieldName}`);
      }
    }

    const preCastEntries = preRoster.entries.filter((entry) => entry.kind === SceneRoster.Kind.Cast);
    const preCastCharacters = preCastEntries.map((entry) => entry.character);
    const prePlayerEntry = preCastEntries.find((entry) => entry.isPlayer);
    const prePlayerId = prePlayerEntry !== undefined ? prePlayerEntry.id : null;

    const preCastPresenceById = new Map(
      preCastEntries.map((entry) => [entry.id, entry.presence]),
    );
    const preNpcPresenceById = new Map(
      preRoster.encounterNpcs.map((npc) => [npc.id, EncounterNpcRoster.presenceOf(npc)]),
    );

    let presentCastIds = [...preRoster.presentCastIds];
    let remoteCastIds = [...preRoster.remoteCastIds];
    const workingNpcs = preRoster.encounterNpcs.map((npc) => ({ ...npc }));
    const workingNpcById = new Map(workingNpcs.map((npc) => [npc.id, npc]));
    const allTakenHandles = new Set(workingNpcs.map((npc) => npc.handle));
    const createdThisTurnIds = new Set();

    const addArrivedIds = new Set();
    const addRemoteConnectedIds = new Set();
    const addLeftIds = new Set();

    const rosterRejections = [];
    const trimmedOocNudge = typeof oocNudge === settings.StringType
      ? oocNudge.trim()
      : settings.EmptyText;
    const arrivalContext = {
      encounterAccepted,
      mode,
      sceneChanged,
      trimmedOocNudge,
      playerText,
    };

    /**
     * @param {ReadonlyArray<{handle: string, field: string}>} personalityRejections
     * @returns {void}
     */
    const appendPersonalityRejections = (personalityRejections) => {
      for (const personalityRej of personalityRejections) {
        rosterRejections.push(
          Object.freeze({
            kind: SceneRoster.RejectionKind,
            reason: SceneRoster.RejectionReason.NpcPersonalityBlocked,
            target: personalityRej.handle,
            detail: personalityRej.field,
          }),
        );
      }
    };

    const acceptedMergeByNpcId = new Map();
    const mergedTargetIds = new Set();
    for (const rawMerge of npcMerges) {
      if (!SceneRoster.#isPlainObject(rawMerge)) {
        throw new TypeError(settings.Errors.MergeEntryType);
      }
      if (isSolo || inFlashback) {
        continue;
      }
      const walkOn = preRoster.resolve(rawMerge.handle, {
        allowedKinds: [SceneRoster.Kind.Npc],
        preferNonAbsent: true,
      });
      const target = preRoster.resolve(rawMerge.into, { allowedKinds: [SceneRoster.Kind.Cast] });
      const isWalkOnMatched = walkOn.status === settings.ResolutionStatus.Matched;
      const isTargetMatched = target.status === settings.ResolutionStatus.Matched;
      const earlierMerge = isWalkOnMatched ? acceptedMergeByNpcId.get(walkOn.entry.id) : undefined;
      if (earlierMerge !== undefined && isTargetMatched && earlierMerge.characterId === target.entry.id) {
        continue;
      }
      let refusal = null;
      if (!isWalkOnMatched || walkOn.entry.presence !== SceneRoster.Presence.Present || earlierMerge !== undefined) {
        refusal = { reason: SceneRoster.RejectionReason.MergeUnknownWalkOn, label: rawMerge.handle };
      } else if (
        !isTargetMatched ||
        target.entry.isPlayer ||
        target.entry.presence !== SceneRoster.Presence.Absent ||
        mergedTargetIds.has(target.entry.id)
      ) {
        refusal = { reason: SceneRoster.RejectionReason.MergeCastUnavailable, label: rawMerge.into };
      }
      if (refusal !== null) {
        rosterRejections.push(
          Object.freeze({
            kind: SceneRoster.RejectionKind,
            reason: refusal.reason,
            target: SceneRoster.#targetLabel(refusal.label, settings.EmptyText),
            detail: settings.Ops.NpcMerge,
          }),
        );
        continue;
      }
      acceptedMergeByNpcId.set(
        walkOn.entry.id,
        Object.freeze({ handle: walkOn.entry.key, characterId: target.entry.id }),
      );
      mergedTargetIds.add(target.entry.id);
    }

    for (const rawLeave of npcLeaves) {
      const leaveEntry = SceneRoster.#normalizeDeltaEntry(rawLeave, settings.Errors.LeaveEntryType);
      const leaveHandle = leaveEntry.handle;
      const leaveName = leaveEntry.name ?? settings.EmptyText;
      const targetLabel = SceneRoster.#targetLabel(leaveHandle, leaveName);
      const resolution = preRoster.resolve(leaveHandle, {
        rawName: leaveName,
        preferNonAbsent: true,
      });
      if (
        SceneRoster.#recordResolutionFailure(
          resolution,
          targetLabel,
          settings.Ops.NpcLeave,
          rosterRejections,
        )
      ) {
        continue;
      }
      const entry = resolution.entry;
      if (entry.kind === SceneRoster.Kind.Cast) {
        if (entry.isPlayer && userInputKind === settings.InputKind.PlayerInScene) {
          rosterRejections.push(
            Object.freeze({
              kind: SceneRoster.RejectionKind,
              reason: SceneRoster.RejectionReason.PlayerLeaveInScene,
              target: entry.key,
              detail: settings.Ops.NpcLeave,
            }),
          );
          continue;
        }
        presentCastIds = presentCastIds.filter((charId) => charId !== entry.id);
        remoteCastIds = remoteCastIds.filter((charId) => charId !== entry.id);
      } else {
        const targetNpc = workingNpcById.get(entry.id);
        if (targetNpc !== undefined && targetNpc.presence !== EncounterNpcPresence.Departed) {
          SceneRoster.#retireWalkOn(targetNpc, turnSeq, nowIso);
        }
      }
    }

    const playerTokenSet = new Set(GlossaryMatcher.tokenize(playerText));
    const describedCastIdSet = new Set();
    const writtenForSet = new Set(writtenForCastIds);
    const writtenHereIdSet = new Set();
    for (const rawReturn of npcReturns) {
      const returnEntry = SceneRoster.#normalizeDeltaEntry(rawReturn, settings.Errors.ReturnEntryType);
      const targetLabel = SceneRoster.#targetLabel(returnEntry.handle, returnEntry.name);
      const resolution = preRoster.resolve(returnEntry.handle, {
        rawName: returnEntry.name ?? settings.EmptyText,
      });
      if (
        SceneRoster.#recordResolutionFailure(
          resolution,
          targetLabel,
          settings.Ops.NpcReturn,
          rosterRejections,
        )
      ) {
        continue;
      }
      const entry = resolution.entry;
      if (entry.kind === SceneRoster.Kind.Cast) {
        if (mergedTargetIds.has(entry.id)) {
          continue;
        }
        const wasPreAbsent = preCastPresenceById.get(entry.id) === SceneRoster.Presence.Absent;
        if (wasPreAbsent && !entry.isPlayer) {
          const seenTokens = GlossaryMatcher.tokenize(
            typeof returnEntry.seen === settings.StringType ? returnEntry.seen : settings.EmptyText,
          );
          const isDescribed =
            seenTokens.length > settings.Zero && seenTokens.every((token) => playerTokenSet.has(token));
          const isWrittenHere = !inFlashback &&
            writtenForSet.has(entry.id) &&
            typeof returnEntry.here === settings.StringType &&
            returnEntry.here.trim().toLowerCase() === settings.HereYes;
          if (!SceneRoster.#isCastArrivalAllowed(entry, arrivalContext, isDescribed || isWrittenHere)) {
            rosterRejections.push(
              Object.freeze({
                kind: SceneRoster.RejectionKind,
                reason: SceneRoster.RejectionReason.UnpromptedCastArrival,
                target: entry.key,
                detail: settings.Ops.NpcReturn,
              }),
            );
            continue;
          }
          if (isDescribed) {
            describedCastIdSet.add(entry.id);
          }
          if (isWrittenHere) {
            writtenHereIdSet.add(entry.id);
          }
        }
        remoteCastIds = remoteCastIds.filter((charId) => charId !== entry.id);
        if (!presentCastIds.includes(entry.id)) {
          presentCastIds.push(entry.id);
        }
      } else {
        const targetNpc = workingNpcById.get(entry.id);
        if (targetNpc !== undefined) {
          const wasActive = targetNpc.presence === EncounterNpcPresence.Active;
          targetNpc.presence = EncounterNpcPresence.Active;
          targetNpc.active = true;
          targetNpc.leftTurnSeq = null;
          const stepPersonalityRejections = [];
          EncounterNpcRoster.applyMutableAndPersonality(
            targetNpc,
            {
              role: returnEntry.role,
              demeanor: returnEntry.demeanor,
              status: returnEntry.status,
              manner: returnEntry.manner,
              wants: returnEntry.wants,
              limit: returnEntry.limit,
              ...(returnEntry.knowledgeDomains !== undefined ? { knowledgeDomains: returnEntry.knowledgeDomains } : {}),
              ...(returnEntry.knowledge !== undefined ? { knowledge: returnEntry.knowledge } : {}),
            },
            {
              playerText,
              rejectedChanges: stepPersonalityRejections,
              nowIso,
              forceTimestamp: !wasActive,
            },
          );
          appendPersonalityRejections(stepPersonalityRejections);
        }
      }
    }

    for (const writtenId of writtenHereIdSet) {
      describedCastIdSet.delete(writtenId);
    }

    for (const rawRemote of npcRemotes) {
      const remoteEntry = SceneRoster.#normalizeDeltaEntry(rawRemote, settings.Errors.RemoteEntryType);
      const targetLabel = SceneRoster.#targetLabel(remoteEntry.handle, remoteEntry.name);
      const resolution = preRoster.resolve(remoteEntry.handle, {
        rawName: remoteEntry.name ?? settings.EmptyText,
      });
      if (
        SceneRoster.#recordResolutionFailure(
          resolution,
          targetLabel,
          settings.Ops.NpcRemote,
          rosterRejections,
        )
      ) {
        continue;
      }
      const entry = resolution.entry;
      if (entry.kind === SceneRoster.Kind.Cast) {
        const wasPreAbsent = preCastPresenceById.get(entry.id) === SceneRoster.Presence.Absent;
        if (wasPreAbsent && !entry.isPlayer && !SceneRoster.#isCastArrivalAllowed(entry, arrivalContext, false)) {
          rosterRejections.push(
            Object.freeze({
              kind: SceneRoster.RejectionKind,
              reason: SceneRoster.RejectionReason.UnpromptedCastArrival,
              target: entry.key,
              detail: settings.Ops.NpcRemote,
            }),
          );
          continue;
        }
        presentCastIds = presentCastIds.filter((charId) => charId !== entry.id);
        if (!remoteCastIds.includes(entry.id)) {
          remoteCastIds.push(entry.id);
        }
      } else {
        const targetNpc = workingNpcById.get(entry.id);
        if (targetNpc !== undefined) {
          const wasRemote = targetNpc.presence === EncounterNpcPresence.Remote;
          targetNpc.presence = EncounterNpcPresence.Remote;
          targetNpc.active = false;
          targetNpc.leftTurnSeq = null;
          const stepPersonalityRejections = [];
          EncounterNpcRoster.applyMutableAndPersonality(
            targetNpc,
            {
              role: remoteEntry.role,
              demeanor: remoteEntry.demeanor,
              status: remoteEntry.status,
              manner: remoteEntry.manner,
              wants: remoteEntry.wants,
              limit: remoteEntry.limit,
              ...(remoteEntry.knowledgeDomains !== undefined ? { knowledgeDomains: remoteEntry.knowledgeDomains } : {}),
              ...(remoteEntry.knowledge !== undefined ? { knowledge: remoteEntry.knowledge } : {}),
            },
            {
              playerText,
              rejectedChanges: stepPersonalityRejections,
              nowIso,
              forceTimestamp: !wasRemote,
            },
          );
          appendPersonalityRejections(stepPersonalityRejections);
        }
      }
    }

    for (const [npcId, { characterId }] of acceptedMergeByNpcId) {
      const targetNpc = workingNpcById.get(npcId);
      SceneRoster.#retireWalkOn(targetNpc, turnSeq, nowIso);
      targetNpc.mergedIntoCharacterId = characterId;
      remoteCastIds = remoteCastIds.filter((charId) => charId !== characterId);
      presentCastIds.push(characterId);
      writtenHereIdSet.add(characterId);
    }

    const collisionSources = preCastEntries.flatMap((castEntry) => {
      return [castEntry.key, castEntry.name, ...castEntry.aliases].map(
        (label) => ({ label, slug: castEntry.key, isMerged: false }),
      );
    });
    for (const mergedNpc of workingNpcs.filter((npc) => EncounterNpcRoster.isMerged(npc))) {
      const castEntry = preCastEntries.find((entry) => entry.id === mergedNpc.mergedIntoCharacterId);
      const slug = castEntry?.key ?? mergedNpc.handle;
      const isNameShared = workingNpcs.some(
        (npc) => !EncounterNpcRoster.isMerged(npc) && EncounterNpcRoster.namesMatch(npc.name, mergedNpc.name),
      );
      const mergedLabels = isNameShared ? [mergedNpc.handle] : [mergedNpc.handle, mergedNpc.name];
      collisionSources.push(...mergedLabels.map((label) => ({ label, slug, isMerged: true })));
    }
    const lowerLabelOwners = new Map();
    const slugLabelOwners = new Map();
    for (const { label, slug, isMerged } of collisionSources) {
      if (typeof label !== settings.StringType) {
        continue;
      }
      const trimmedLabel = label.trim();
      if (trimmedLabel.length === settings.Zero) {
        continue;
      }
      const owner = Object.freeze({ slug, isMerged });
      const lowerLabel = trimmedLabel.toLowerCase();
      if (!lowerLabelOwners.has(lowerLabel)) {
        lowerLabelOwners.set(lowerLabel, owner);
      }
      const slugLabel = EncounterNpcRoster.slugify(trimmedLabel);
      if (slugLabel.length > settings.Zero && !slugLabelOwners.has(slugLabel)) {
        slugLabelOwners.set(slugLabel, owner);
      }
    }

    for (const rawAdd of npcAdds) {
      if (!SceneRoster.#isPlainObject(rawAdd)) {
        throw new TypeError(settings.Errors.AddEntryType);
      }
      const addHandleText = typeof rawAdd.handle === settings.StringType
        ? rawAdd.handle.trim()
        : settings.EmptyText;
      const addNameText = typeof rawAdd.name === settings.StringType
        ? rawAdd.name.trim()
        : settings.EmptyText;
      const addHandleSlug = EncounterNpcRoster.slugify(addHandleText);
      const isMergedHandle = workingNpcs.some(
        (npc) => EncounterNpcRoster.isMerged(npc) && npc.handle === addHandleSlug,
      );
      const isForUnmergedWalkOn = !isMergedHandle && workingNpcs.some(
        (npc) => !EncounterNpcRoster.isMerged(npc) &&
          (npc.handle === addHandleSlug || EncounterNpcRoster.namesMatch(npc.name, addNameText)),
      );
      let collidedCastSlug = null;
      for (const candidateText of [addNameText, addHandleText]) {
        if (candidateText.length === settings.Zero) {
          continue;
        }
        const owner = [
          lowerLabelOwners.get(candidateText.toLowerCase()),
          slugLabelOwners.get(EncounterNpcRoster.slugify(candidateText)),
        ].find((candidate) => candidate !== undefined && !(candidate.isMerged && isForUnmergedWalkOn));
        if (owner !== undefined) {
          collidedCastSlug = owner.slug;
          break;
        }
      }
      if (collidedCastSlug !== null) {
        rosterRejections.push(
          Object.freeze({
            kind: SceneRoster.RejectionKind,
            reason: SceneRoster.RejectionReason.CastCollisionAdd,
            target: collidedCastSlug,
            detail: addHandleText.length > settings.Zero ? addHandleText : addNameText,
          }),
        );
        continue;
      }
      const stepPersonalityRejections = [];
      const appliedNpc = EncounterNpcRoster.applyAddEntry({
        workingNpcs,
        allTakenHandles,
        createdThisTurnIds,
        rawAdd,
        sceneNumber,
        turnSeq,
        playerText,
        rejectedChanges: stepPersonalityRejections,
        nowIso,
        arrivedIds: addArrivedIds,
        remoteConnectedIds: addRemoteConnectedIds,
        leftIds: addLeftIds,
      });
      workingNpcById.set(appliedNpc.id, appliedNpc);
      appendPersonalityRejections(stepPersonalityRejections);
    }

    if (npcUpdates.length > settings.Zero) {
      const updateRoster = SceneRoster.fromState({
        characters: preCastCharacters,
        playerCharacterId: prePlayerId,
        preState: { presentIds: presentCastIds, remoteIds: remoteCastIds },
        preEncounterNpcs: workingNpcs,
        isSolo,
      });
      for (const rawUpdate of npcUpdates) {
        if (!SceneRoster.#isPlainObject(rawUpdate)) {
          throw new TypeError(settings.Errors.UpdateEntryType);
        }
        const targetLabel = SceneRoster.#targetLabel(rawUpdate.handle, rawUpdate.name);
        const resolution = updateRoster.resolve(rawUpdate.handle, {
          rawName: rawUpdate.name ?? settings.EmptyText,
          preferNonAbsent: true,
        });
        if (
          SceneRoster.#recordResolutionFailure(
            resolution,
            targetLabel,
            settings.Ops.NpcUpdate,
            rosterRejections,
          )
        ) {
          continue;
        }
        const entry = resolution.entry;
        if (entry.kind === SceneRoster.Kind.Cast) {
          continue;
        }
        const targetNpc = workingNpcById.get(entry.id);
        if (targetNpc !== undefined && targetNpc.presence !== EncounterNpcPresence.Departed) {
          const stepPersonalityRejections = [];
          EncounterNpcRoster.applyMutableAndPersonality(
            targetNpc,
            {
              name: rawUpdate.name,
              role: rawUpdate.role,
              demeanor: rawUpdate.demeanor,
              status: rawUpdate.status,
              manner: rawUpdate.manner,
              wants: rawUpdate.wants,
              limit: rawUpdate.limit,
              ...(rawUpdate.knowledgeDomains !== undefined ? { knowledgeDomains: rawUpdate.knowledgeDomains } : {}),
              ...(rawUpdate.knowledge !== undefined ? { knowledge: rawUpdate.knowledge } : {}),
            },
            {
              playerText,
              rejectedChanges: stepPersonalityRejections,
              nowIso,
              forceTimestamp: false,
            },
          );
          appendPersonalityRejections(stepPersonalityRejections);
        }
      }
    }

    if (
      playerChar !== null &&
      userInputKind === settings.InputKind.PlayerInScene &&
      !presentCastIds.includes(playerChar.id) &&
      !remoteCastIds.includes(playerChar.id)
    ) {
      presentCastIds.push(playerChar.id);
    }

    const nextEncounterNpcs = Object.freeze(workingNpcs.map((npc) => Object.freeze({ ...npc })));
    const nextRoster = SceneRoster.fromState({
      characters: preCastCharacters,
      playerCharacterId: prePlayerId,
      preState: { presentIds: presentCastIds, remoteIds: remoteCastIds },
      preEncounterNpcs: nextEncounterNpcs,
      isSolo,
    });

    const candidateResponders = [];
    const walkOnDirections = [];
    const seenCastIds = new Set();
    if (!isSolo) {
      const seenNpcIds = new Set();
      for (const rawDirection of rawDirections) {
        if (!SceneRoster.#isPlainObject(rawDirection)) {
          throw new TypeError(settings.Errors.DirectionEntryType);
        }
        const rawTo = typeof rawDirection.to === settings.StringType
          ? rawDirection.to.trim()
          : settings.EmptyText;
        const rawReacting = typeof rawDirection.reacting === settings.StringType
          ? rawDirection.reacting.trim()
          : settings.EmptyText;
        const beatGoal = typeof rawDirection.beatGoal === settings.StringType
          ? rawDirection.beatGoal.trim()
          : settings.EmptyText;
        const refs =
          typeof rawDirection.refs === settings.StringType || Array.isArray(rawDirection.refs)
            ? WorldStateSlice.parseDirectionRefCodes(rawDirection.refs)
            : settings.EmptyRefs;
        const focus = WorldStateSlice.normalizeDirectionFocus(rawDirection.focus);
        const size = TurnSize.resolve(rawDirection.size);

        const resolution = nextRoster.resolve(rawTo);
        if (
          SceneRoster.#recordResolutionFailure(
            resolution,
            rawTo,
            settings.Ops.Direction,
            rosterRejections,
          )
        ) {
          continue;
        }
        const entry = resolution.entry;
        if (entry.isPlayer) {
          rosterRejections.push(
            Object.freeze({
              kind: SceneRoster.RejectionKind,
              reason: SceneRoster.RejectionReason.PlayerDirected,
              target: entry.key,
              detail: settings.Ops.Direction,
            }),
          );
          continue;
        }
        if (entry.presence === SceneRoster.Presence.Absent) {
          rosterRejections.push(
            Object.freeze({
              kind: SceneRoster.RejectionKind,
              reason: SceneRoster.RejectionReason.AbsentDirection,
              target: entry.key,
              detail: settings.Ops.Direction,
            }),
          );
          continue;
        }

        let reacting = settings.ReactingPlayer;
        if (
          rawReacting.length > settings.Zero &&
          rawReacting.toLowerCase() !== settings.ReactingPlayer
        ) {
          const reactingResolution = nextRoster.resolve(rawReacting);
          if (reactingResolution.status === settings.ResolutionStatus.Matched) {
            const reactingEntry = reactingResolution.entry;
            const isSelf = reactingEntry.kind === entry.kind && reactingEntry.id === entry.id;
            if (
              !reactingEntry.isPlayer &&
              reactingEntry.presence !== SceneRoster.Presence.Absent &&
              !isSelf
            ) {
              reacting = reactingEntry.key;
            }
          }
        }

        if (entry.kind === SceneRoster.Kind.Cast) {
          if (seenCastIds.has(entry.id)) {
            continue;
          }
          seenCastIds.add(entry.id);
          candidateResponders.push(
            Object.freeze({
              characterId: entry.id,
              slug: entry.key,
              name: entry.name,
              beatGoal,
              reacting,
              refs,
              focus,
              size,
            }),
          );
        } else {
          if (seenNpcIds.has(entry.id)) {
            continue;
          }
          seenNpcIds.add(entry.id);
          walkOnDirections.push(
            Object.freeze({
              npcId: entry.id,
              handle: entry.key,
              name: entry.name.length > settings.Zero ? entry.name : entry.key,
              beatGoal,
              reacting,
            }),
          );
        }
      }
    }

    const nextPresentIds = nextRoster.presentCastIds;
    const nextRemoteIds = nextRoster.remoteCastIds;
    const nextPresentIdSet = new Set(nextPresentIds);
    const nextRemoteIdSet = new Set(nextRemoteIds);
    const nextParticipantSet = new Set([...nextPresentIds, ...nextRemoteIds]);
    const resolvedPlayerId = playerChar !== null ? playerChar.id : prePlayerId;
    const playerInScene = resolvedPlayerId === null || nextParticipantSet.has(resolvedPlayerId);
    const nextCastEntryById = new Map(
      nextRoster.entries
        .filter((entry) => entry.kind === SceneRoster.Kind.Cast)
        .map((entry) => [entry.id, entry]),
    );

    const validAddressedIds = [];
    const seenAddressedIds = new Set();
    if (!isSolo && playerInScene) {
      const directedMergeIds = [...mergedTargetIds].filter((characterId) => seenCastIds.has(characterId));
      for (const addressedId of [...addressedCastIds, ...describedCastIdSet, ...directedMergeIds]) {
        if (seenAddressedIds.has(addressedId)) {
          continue;
        }
        const castEntry = nextCastEntryById.get(addressedId);
        if (castEntry === undefined || castEntry.isPlayer || !nextParticipantSet.has(addressedId)) {
          continue;
        }
        seenAddressedIds.add(addressedId);
        validAddressedIds.push(addressedId);
      }
    }

    let effectiveResponderCap;
    if (isSolo) {
      effectiveResponderCap = settings.Zero;
    } else if (pacing === settings.Pacing.NarratorOnly && validAddressedIds.length === settings.Zero) {
      effectiveResponderCap = settings.Zero;
    } else {
      const pacingCap = settings.PacingCaps[pacing];
      const rawCap = Math.max(pacingCap, validAddressedIds.length);
      effectiveResponderCap = maxResponders === null
        ? (Number.isFinite(rawCap) ? rawCap : null)
        : Math.min(maxResponders, rawCap);
    }

    let responders = [];
    if (!isSolo && effectiveResponderCap !== settings.Zero) {
      for (const addressedId of validAddressedIds) {
        if (seenCastIds.has(addressedId)) {
          continue;
        }
        seenCastIds.add(addressedId);
        const addressedEntry = nextCastEntryById.get(addressedId);
        candidateResponders.push(
          Object.freeze({
            characterId: addressedEntry.id,
            slug: addressedEntry.key,
            name: addressedEntry.name,
            beatGoal: settings.EmptyText,
            reacting: settings.ReactingPlayer,
            refs: settings.EmptyRefs,
            focus: settings.EmptyText,
            size: TurnSize.Default,
          }),
        );
      }

      if (effectiveResponderCap === null || candidateResponders.length <= effectiveResponderCap) {
        responders = candidateResponders;
      } else {
        const addressedResponders = candidateResponders.filter((responder) => {
          return seenAddressedIds.has(responder.characterId);
        });
        const unaddressedResponders = candidateResponders.filter((responder) => {
          return !seenAddressedIds.has(responder.characterId);
        });
        responders = [...addressedResponders, ...unaddressedResponders].slice(
          settings.Zero,
          effectiveResponderCap,
        );
      }
    }

    const arrivedCastIds = Object.freeze(
      nextPresentIds.filter((charId) => {
        return preCastPresenceById.get(charId) === SceneRoster.Presence.Absent;
      }),
    );
    const remoteConnectedCastIds = Object.freeze(
      nextRemoteIds.filter((charId) => {
        return preCastPresenceById.get(charId) === SceneRoster.Presence.Absent;
      }),
    );
    const leftCastIds = Object.freeze(
      preCastEntries
        .filter((entry) => {
          return (
            preCastPresenceById.get(entry.id) !== SceneRoster.Presence.Absent &&
            !nextPresentIdSet.has(entry.id) &&
            !nextRemoteIdSet.has(entry.id)
          );
        })
        .map((entry) => entry.id),
    );

    const arrivedEncounterNpcs = Object.freeze(
      nextEncounterNpcs.filter((npc) => {
        if (npc.presence !== EncounterNpcPresence.Active) {
          return false;
        }
        const prePresence = preNpcPresenceById.get(npc.id);
        return prePresence === undefined || prePresence !== EncounterNpcPresence.Active;
      }),
    );
    const remoteConnectedEncounterNpcs = Object.freeze(
      nextEncounterNpcs.filter((npc) => {
        if (npc.presence !== EncounterNpcPresence.Remote) {
          return false;
        }
        const prePresence = preNpcPresenceById.get(npc.id);
        return prePresence === undefined || prePresence !== EncounterNpcPresence.Remote;
      }),
    );
    const leftEncounterNpcs = Object.freeze(
      nextEncounterNpcs.filter((npc) => {
        if (npc.presence !== EncounterNpcPresence.Departed || EncounterNpcRoster.isMerged(npc)) {
          return false;
        }
        const prePresence = preNpcPresenceById.get(npc.id);
        return prePresence !== undefined && prePresence !== EncounterNpcPresence.Departed;
      }),
    );
    const hasActionableRosterRejection = rosterRejections.some((rejection) => {
      return SceneRoster.ReplanReasons.has(rejection.reason);
    });

    return Object.freeze({
      nextRoster,
      nextPresentIds,
      nextRemoteIds,
      nextEncounterNpcs,
      arrivedCastIds,
      describedCastIds: Object.freeze([...describedCastIdSet]),
      writtenCastIds: Object.freeze([...writtenHereIdSet].filter((characterId) => nextPresentIdSet.has(characterId))),
      mergedWalkOns: Object.freeze([...acceptedMergeByNpcId.values()]),
      remoteConnectedCastIds,
      leftCastIds,
      arrivedEncounterNpcs,
      remoteConnectedEncounterNpcs,
      leftEncounterNpcs,
      responders: Object.freeze(responders),
      walkOnDirections: Object.freeze(walkOnDirections),
      effectiveResponderCap,
      rosterRejections: Object.freeze(rosterRejections),
      hasActionableRosterRejection,
    });
  }

  /**
   * @param {{preOffscreenNotes?: Record<string, string>, rawOffscreenOps?: ReadonlyArray<{to?: unknown, body?: unknown}>, nextPresentIds?: ReadonlyArray<string>, nonArchivedChars?: ReadonlyArray<object>}} [options]
   * @returns {Record<string, string>}
   * @throws {TypeError}
   */
  static resolveOffscreenNotes(options = {}) {
    const settings = SceneRoster.Settings;
    if (!SceneRoster.#isPlainObject(options)) {
      throw new TypeError(settings.Errors.OffscreenOptionsObject);
    }
    const {
      preOffscreenNotes = {},
      rawOffscreenOps = [],
      nextPresentIds = [],
      nonArchivedChars = [],
    } = options;

    if (!SceneRoster.#isPlainObject(preOffscreenNotes)) {
      throw new TypeError(settings.Errors.PreOffscreenNotesObject);
    }
    if (!Array.isArray(rawOffscreenOps)) {
      throw new TypeError(settings.Errors.RawOffscreenOpsArray);
    }
    if (!Array.isArray(nextPresentIds)) {
      throw new TypeError(settings.Errors.NextPresentIdsArray);
    }
    if (!Array.isArray(nonArchivedChars)) {
      throw new TypeError(settings.Errors.NonArchivedCharsArray);
    }

    const forbiddenKeys = new Set(settings.ForbiddenKeys);
    const slugToChar = new Map();
    const presentIdSet = new Set(nextPresentIds);
    const presentSlugLowerSet = new Set();

    for (const character of nonArchivedChars) {
      if (!SceneRoster.#isPlainObject(character)) {
        throw new TypeError(settings.Errors.CharacterObject);
      }
      if (character.archived === true) {
        continue;
      }
      if (typeof character.slug === settings.StringType && character.slug.trim().length > settings.Zero) {
        const lowerSlug = character.slug.trim().toLowerCase();
        slugToChar.set(lowerSlug, character);
        if (presentIdSet.has(character.id)) {
          presentSlugLowerSet.add(lowerSlug);
        }
      }
    }

    const offscreenNotes = {};
    for (const [rawKey, rawNote] of Object.entries(preOffscreenNotes)) {
      if (typeof rawNote !== settings.StringType) {
        continue;
      }
      const trimmedNote = rawNote.trim();
      if (trimmedNote.length === settings.Zero) {
        continue;
      }
      const lowerKey = rawKey.trim().toLowerCase();
      if (lowerKey.length === settings.Zero || forbiddenKeys.has(lowerKey)) {
        continue;
      }
      const matchedChar = slugToChar.get(lowerKey);
      const canonicalKey = matchedChar !== undefined ? matchedChar.slug : rawKey.trim();
      if (
        canonicalKey.length === settings.Zero ||
        forbiddenKeys.has(canonicalKey.toLowerCase()) ||
        presentSlugLowerSet.has(canonicalKey.toLowerCase())
      ) {
        continue;
      }
      Object.defineProperty(offscreenNotes, canonicalKey, {
        value: trimmedNote,
        enumerable: true,
        configurable: true,
        writable: true,
      });
    }

    for (const rawOp of rawOffscreenOps) {
      if (!SceneRoster.#isPlainObject(rawOp)) {
        throw new TypeError(settings.Errors.RawOffscreenOpObject);
      }
      if (typeof rawOp.to !== settings.StringType) {
        continue;
      }
      const lowerKey = rawOp.to.trim().toLowerCase();
      if (lowerKey.length === settings.Zero || forbiddenKeys.has(lowerKey)) {
        continue;
      }
      const matchedChar = slugToChar.get(lowerKey);
      if (matchedChar === undefined || forbiddenKeys.has(matchedChar.slug.toLowerCase())) {
        continue;
      }
      if (presentSlugLowerSet.has(matchedChar.slug.toLowerCase())) {
        continue;
      }
      const trimmedBody = typeof rawOp.body === settings.StringType
        ? rawOp.body.trim()
        : settings.EmptyText;
      if (trimmedBody.length === settings.Zero) {
        delete offscreenNotes[matchedChar.slug];
      } else {
        Object.defineProperty(offscreenNotes, matchedChar.slug, {
          value: trimmedBody,
          enumerable: true,
          configurable: true,
          writable: true,
        });
      }
    }

    return offscreenNotes;
  }

  /**
   * @param {{preRoster: SceneRoster, rosterRejections?: ReadonlyArray<{reason?: string, target?: string}>}} [options]
   * @returns {string}
   * @throws {TypeError}
   */
  static formatGateCorrection(options = {}) {
    const settings = SceneRoster.Settings;
    if (!SceneRoster.#isPlainObject(options)) {
      throw new TypeError(settings.Errors.GateCorrectionOptionsObject);
    }
    const { preRoster, rosterRejections = [] } = options;
    if (!(preRoster instanceof SceneRoster)) {
      throw new TypeError(settings.Errors.PreRosterInstance);
    }
    if (!Array.isArray(rosterRejections)) {
      throw new TypeError(settings.Errors.RosterRejectionsArray);
    }

    const actionableRejections = rosterRejections.filter((rejection) => {
      return (
        rejection !== null &&
        typeof rejection === settings.ObjectType &&
        SceneRoster.ReplanReasons.has(rejection.reason)
      );
    });
    if (actionableRejections.length === settings.Zero) {
      return settings.EmptyText;
    }

    const gateStrings = settings.GateCorrection;
    const rejectionSummary = actionableRejections
      .map((rejection) => {
        const targetText = typeof rejection.target === settings.StringType
          ? rejection.target
          : settings.EmptyText;
        return `${rejection.reason}${gateStrings.QuoteOpen}${targetText}${gateStrings.QuoteClose}`;
      })
      .join(settings.CommaSeparator);

    const presentKeys = preRoster.presentEntries.map((entry) => entry.key);
    const remoteKeys = preRoster.remoteEntries.map((entry) => entry.key);
    const departedNpcLabels = preRoster.absentEntries
      .filter((entry) => entry.kind === SceneRoster.Kind.Npc && !EncounterNpcRoster.isMerged(entry.npc))
      .map((entry) => {
        return entry.name.length > settings.Zero
          ? `${entry.key}${gateStrings.ParenOpen}${entry.name}${gateStrings.ParenClose}`
          : entry.key;
      });

    const presentSummary = presentKeys.length > settings.Zero
      ? presentKeys.join(settings.CommaSeparator)
      : settings.NoneLabel;
    const remoteSummary = remoteKeys.length > settings.Zero
      ? remoteKeys.join(settings.CommaSeparator)
      : settings.NoneLabel;
    const departedSummary = departedNpcLabels.length > settings.Zero
      ? departedNpcLabels.join(settings.CommaSeparator)
      : settings.NoneLabel;

    const correctionLines = [
      `${gateStrings.RejectedPrefix}${rejectionSummary}${gateStrings.Period}`,
      `${gateStrings.CurrentPrefix}${presentSummary}${gateStrings.RemoteInfix}${remoteSummary}${gateStrings.DepartedInfix}${departedSummary}${gateStrings.CloseSuffix}`,
      gateStrings.Instruction,
    ];
    const absentCastKeys = new Set(
      preRoster.absentEntries
        .filter((entry) => entry.kind === SceneRoster.Kind.Cast)
        .map((entry) => entry.key),
    );
    if (
      actionableRejections.some(
        (rejection) => rejection.reason === SceneRoster.RejectionReason.UnpromptedCastArrival ||
          (rejection.reason === SceneRoster.RejectionReason.AbsentDirection && absentCastKeys.has(rejection.target)),
      )
    ) {
      correctionLines.push(gateStrings.CastArrivalException);
    }
    if (
      actionableRejections.some(
        (rejection) => rejection.reason === SceneRoster.RejectionReason.MergeUnknownWalkOn ||
          rejection.reason === SceneRoster.RejectionReason.MergeCastUnavailable,
      )
    ) {
      correctionLines.push(gateStrings.RefusedMerge);
    }
    return correctionLines.join(settings.LineSeparator);
  }

  static {
    Object.freeze(this);
  }
}
