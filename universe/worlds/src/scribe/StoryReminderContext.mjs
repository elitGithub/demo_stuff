import { CampaignTypeProfile } from '../engine/CampaignTypeProfile.mjs';
import { GlossaryMatcher } from '../engine/GlossaryMatcher.mjs';
import { PlayerMessageReader } from '../engine/PlayerMessageReader.mjs';
import { PlayerOverrules } from '../engine/PlayerOverrules.mjs';
import { SpeakerLabel } from '../engine/SpeakerLabel.mjs';
import { TagBlock } from '../engine/TagBlock.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { CharacterTier } from '../store/enums/CharacterTier.mjs';
import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { HookStatus } from '../store/enums/HookStatus.mjs';
import { ItemHolderKind } from '../store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../store/enums/ItemStatus.mjs';
import { LoreCategory } from '../store/enums/LoreCategory.mjs';
import { PactStatus } from '../store/enums/PactStatus.mjs';
import { RelationshipFacetStatus } from '../store/enums/RelationshipFacetStatus.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';
import { ScribeAnswer } from './ScribeAnswer.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeLogCore } from './ScribeLogCore.mjs';
import { ScribeReplay } from './ScribeReplay.mjs';
import { ScribeText } from './ScribeText.mjs';

export class StoryReminderContext {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    ContextRadius: 2,
    CharacterPageSize: 50,
    MaxCatalogSummaryLength: 100,
    MaxMatchedTurns: 12,
    MaxSearchNeedles: 16,
    MinFallbackTokenLength: 4,
    MaxTurnSnippetLength: 1600,
    SnippetHalfWindow: 750,
    SnippetSearchSlack: 40,
    ScorePhrase: 3,
    ScoreSearchTerm: 2,
    ScoreFallbackToken: 1,
    EmptyText: '',
    Space: ' ',
    LineSeparator: '\n',
    CommaSpace: ', ',
    ColonSpace: ': ',
    PipeSeparator: ' | ',
    BulletPrefix: '- ',
    ChildBulletPrefix: '  - ',
    Ellipsis: '...',
    OpenParen: ' (',
    CloseParen: ')',
    OpenBracket: '[',
    CloseBracket: ']',
    TurnPrefix: '#',
    TurnHeaderOpen: '[#',
    TurnHeaderClose: '] ',
    RelationArrow: ' -> ',
    PactArrow: ' <-> ',
    BelongingCategory: 'belonging',
    CatalogTag: 'catalog',
    CatalogNone: '(none)',
    Prefix: Object.freeze({
      Glossary: 'G:',
      Character: 'C:',
      Npc: 'N:',
      Subject: 'S:',
      Item: 'I:',
      Pact: 'P:',
      Thread: 'T:',
      Hook: 'H:',
    }),
    Priority: Object.freeze({
      Core: 1,
      Historical: 2,
    }),
    CatalogGroup: Object.freeze({
      Glossary: 'Glossary:',
      Cast: 'Cast:',
      Npcs: 'NPCs:',
      Subjects: 'Book subjects:',
      WorldState: 'World state:',
      Threads: 'Threads:',
      Hooks: 'Hooks:',
    }),
    LoreHeading: Object.freeze({
      Glossary: '### Glossary',
      Overrules: '### Established Player Overrules & Notes',
      Cast: '### Cast',
      Npcs: '### Encounter NPCs',
      Subjects: '### Story Book Subjects',
      WorldStateItems: '### World State Items',
      WorldStateRelationships: '### World State Relationships',
      WorldStatePacts: '### World State Pacts',
      Threads: '### Story Threads',
      Hooks: '### Campaign Hooks (GM Secret)',
      HistoricalSubjects: '### Historical Book Facts',
      HistoricalWorldState: '### Historical World State',
      HistoricalThreads: '### Closed Story Threads',
      NightsAndScenes: '### Scenes & Nights',
    }),
    Labels: Object.freeze({
      AliasesOpen: ' (also: ',
      AkaOpen: ' (aka: ',
      PlayerRole: 'player',
      ArchivedTag: 'archived',
      OpenTag: 'open',
      ClosedTag: 'closed',
      HiddenTag: ' (hidden)',
      UnverifiedTag: ' (unverified)',
      FadedTag: ' (faded)',
      RetiredTag: 'retired',
      EndedTag: 'ended',
      DeepKnowledgePrefix: 'Deep knowledge: ',
      GmSecretPrefix: 'GM Secret: ',
      HiddenFeaturesLabel: 'Hidden features',
      CardEntriesLabel: 'Card notes',
      BrainSummariesLabel: 'Private memory summaries',
      PrivateThoughtPrefix: '[Private thought: ',
      PrivateThoughtSuffix: ']',
      NarratorFallback: 'Narrator',
      PlayerFallback: 'Player',
      UnnamedNpc: 'Unnamed NPC',
      FlashbackPrefix: '[Flashback] ',
      HolderPrefix: 'holder: ',
      PlaceSuffix: ' (place)',
      StorageSuffix: ' (storage)',
      BondLabel: 'bond: ',
      NowLabel: 'now: ',
      StatusLabel: 'status: ',
      EndedReasonPrefix: ' — ended: ',
      ClosedHowPrefix: ' — resolved: ',
      ConsequencePrefix: ' | Consequence: ',
      DayPrefix: 'Day ',
      SceneWithPrefix: ' (with ',
      NightPrefix: 'Night: ',
      NpcRole: 'role',
      NpcSpecies: 'species',
      NpcGender: 'gender',
      NpcAge: 'age',
      NpcAppearance: 'appearance',
      NpcDemeanor: 'demeanor',
      NpcStatus: 'status',
      NpcManner: 'manner',
      NpcPresence: 'presence',
      NpcWants: 'wants (GM)',
      NpcLimit: 'limit (GM)',
      NpcDomains: 'domains (GM)',
      SubjectLinkPrefix: ' (S:',
      TurnsRangePrefix: 'Turns #',
      TurnsRangeDash: '-#',
    }),
    ObservableCardFields: Object.freeze([
      Object.freeze({ key: 'age', label: 'Age' }),
      Object.freeze({ key: 'hair', label: 'Hair' }),
      Object.freeze({ key: 'eyes', label: 'Eyes' }),
      Object.freeze({ key: 'height', label: 'Height' }),
      Object.freeze({ key: 'body', label: 'Body' }),
      Object.freeze({ key: 'face', label: 'Face' }),
      Object.freeze({ key: 'features', label: 'Features' }),
    ]),
    SpeakingCardFields: Object.freeze([
      Object.freeze({ key: 'speakingStyle', label: 'Speaking style' }),
      Object.freeze({ key: 'speakingQuirks', label: 'Speaking quirks' }),
    ]),
    PlayerCardFields: Object.freeze([
      Object.freeze({ key: 'age', label: 'Age' }),
      Object.freeze({ key: 'hair', label: 'Hair' }),
      Object.freeze({ key: 'eyes', label: 'Eyes' }),
      Object.freeze({ key: 'height', label: 'Height' }),
      Object.freeze({ key: 'body', label: 'Body' }),
      Object.freeze({ key: 'face', label: 'Face' }),
      Object.freeze({ key: 'features', label: 'Features' }),
      Object.freeze({ key: 'personalitySummary', label: 'Personality' }),
      Object.freeze({ key: 'traits', label: 'Traits' }),
      Object.freeze({ key: 'habits', label: 'Habits' }),
      Object.freeze({ key: 'behavior', label: 'Behaviour' }),
      Object.freeze({ key: 'likes', label: 'Likes' }),
      Object.freeze({ key: 'dislikes', label: 'Dislikes' }),
      Object.freeze({ key: 'speakingStyle', label: 'Speaking style' }),
      Object.freeze({ key: 'speakingQuirks', label: 'Speaking quirks' }),
      Object.freeze({ key: 'scenario', label: 'Background' }),
      Object.freeze({ key: 'characterNote', label: 'Notes' }),
    ]),
    WorldStateListKeys: Object.freeze({
      Items: 'items',
      Relationships: 'relationships',
      Pacts: 'pacts',
    }),
    StopWords: Object.freeze(
      new Set([
        'about',
        'after',
        'again',
        'against',
        'also',
        'because',
        'been',
        'before',
        'being',
        'between',
        'both',
        'could',
        'does',
        'doing',
        'down',
        'during',
        'each',
        'explain',
        'from',
        'fuck',
        'have',
        'having',
        'here',
        'hers',
        'herself',
        'himself',
        'into',
        'just',
        'know',
        'like',
        'mean',
        'means',
        'more',
        'most',
        'myself',
        'only',
        'other',
        'ours',
        'over',
        'passage',
        'quote',
        'remind',
        'said',
        'same',
        'says',
        'should',
        'some',
        'such',
        'talking',
        'tell',
        'than',
        'that',
        'their',
        'theirs',
        'them',
        'themselves',
        'then',
        'there',
        'these',
        'they',
        'thing',
        'this',
        'those',
        'through',
        'under',
        'until',
        'very',
        'what',
        'when',
        'where',
        'which',
        'while',
        'whom',
        'will',
        'with',
        'would',
        'your',
        'yours',
      ]),
    ),
    AllowedLoadKeys: Object.freeze(['store', 'scribeService', 'campaign', 'quote', 'includeSecrets']),
    AllowedCatalogKeys: Object.freeze(['budget', 'fixedTokens']),
    AllowedEvidenceKeys: Object.freeze(['plan', 'quote', 'question']),
    OptionContext: Object.freeze({
      LoadSnapshot: 'StoryReminderContext.loadSnapshot',
      BuildCatalog: 'StoryReminderContext.buildCatalog',
      BuildEvidence: 'StoryReminderContext.buildEvidence',
    }),
    Types: Object.freeze({
      String: 'string',
      Boolean: 'boolean',
      Number: 'number',
      Object: 'object',
      Function: 'function',
    }),
    Messages: Object.freeze({
      OptionsObjectPrefix: 'Options must be a plain object for ',
      OptionsSymbolPrefix: 'Options must not contain symbol keys for ',
      UnknownOptionKeyPrefix: 'Unexpected option key for ',
      InvalidStore: 'store must be a valid StoryStore instance.',
      InvalidScribeService: 'scribeService must be a valid ScribeService instance.',
      InvalidCampaign: 'campaign must be a valid campaign object.',
      InvalidIncludeSecrets: 'includeSecrets must be a boolean.',
      InvalidQuote: 'quote must be null or a plain object.',
      InvalidSnapshot: 'snapshot must be a valid StoryReminderContext snapshot.',
      InvalidFixedTokens: 'fixedTokens must be a non-negative integer.',
      InvalidQuestion: 'question must be null or a string.',
      Period: '.',
    }),
    /**
     * @returns {RegExp}
     */
    get WhitespacePattern() {
      return /\s+/g;
    },
    /**
     * @returns {RegExp}
     */
    get WordTokenPattern() {
      return /[\p{L}\p{N}]+/gu;
    },
  });

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} contextLabel
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(options, allowedKeys, contextLabel) {
    const settings = StoryReminderContext.Settings;
    const messages = settings.Messages;
    if (!CharacterCard.isPlainObject(options)) {
      throw new TypeError(`${messages.OptionsObjectPrefix}${contextLabel}${messages.Period}`);
    }
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(`${messages.OptionsSymbolPrefix}${contextLabel}${messages.Period}`);
    }
    for (const optionKey of Object.keys(options)) {
      if (!allowedKeys.includes(optionKey)) {
        throw new TypeError(`${messages.UnknownOptionKeyPrefix}${contextLabel}${settings.ColonSpace}${optionKey}`);
      }
    }
  }

  /**
   * @param {unknown} rawValue
   * @returns {string}
   */
  static #cleanText(rawValue) {
    const settings = StoryReminderContext.Settings;
    if (typeof rawValue !== settings.Types.String) {
      return settings.EmptyText;
    }
    return rawValue.replace(settings.WhitespacePattern, settings.Space).trim();
  }

  /**
   * @param {string} text
   * @param {number} maxLength
   * @returns {string}
   */
  static #truncateText(text, maxLength) {
    const settings = StoryReminderContext.Settings;
    if (text.length <= maxLength) {
      return text;
    }
    return `${text.slice(settings.Zero, maxLength - settings.Ellipsis.length).trimEnd()}${settings.Ellipsis}`;
  }

  /**
   * @param {(page: number, pageSize: number) => {total: number, items?: Array<object>, relationships?: Array<object>, pacts?: Array<object>}} fetchPage
   * @param {string} listKey
   * @returns {Array<object>}
   */
  static #collectWorldStatePages(fetchPage, listKey) {
    const settings = StoryReminderContext.Settings;
    const collected = [];
    let page = settings.One;
    while (true) {
      const response = fetchPage(page, WorldStateStore.Settings.MaxPageSize);
      const batch = Array.isArray(response?.[listKey]) ? response[listKey] : [];
      collected.push(...batch);
      if (collected.length >= (response?.total ?? settings.Zero) || batch.length === settings.Zero) {
        break;
      }
      page += settings.One;
    }
    return collected;
  }

  /**
   * @param {ReadonlyArray<Readonly<{kind: string, ref: string}>>} knowerRefs
   * @param {string} kind
   * @param {string} ref
   * @returns {boolean}
   */
  static #matchesAnyRef(knowerRefs, kind, ref) {
    return knowerRefs.some((candidate) => candidate.kind === kind && candidate.ref === ref);
  }

  /**
   * @param {{knowers?: ReadonlyArray<{knowerKind: string, knowerRef: string}>}} entry
   * @param {ReadonlyArray<Readonly<{kind: string, ref: string}>>} knowerRefs
   * @returns {boolean}
   */
  static #hasMatchingKnower(entry, knowerRefs) {
    const settings = StoryReminderContext.Settings;
    if (knowerRefs.length === settings.Zero || !Array.isArray(entry.knowers)) {
      return false;
    }
    return entry.knowers.some((knower) =>
      StoryReminderContext.#matchesAnyRef(knowerRefs, knower.knowerKind, knower.knowerRef),
    );
  }

  /**
   * @param {object} turn
   * @param {object} beat
   * @param {{includeSecrets: boolean, isEnsemble: boolean, playerCharacter: object | null}} visibility
   * @returns {boolean}
   */
  static #isBeatVisible(turn, beat, { includeSecrets, isEnsemble, playerCharacter }) {
    const settings = StoryReminderContext.Settings;
    if (includeSecrets) {
      return true;
    }
    if (PlayerMessageReader.isAwayStoredBeat(turn, beat)) {
      return false;
    }
    if (playerCharacter === null) {
      return true;
    }
    if (isEnsemble) {
      return Array.isArray(beat.witnessIds) && beat.witnessIds.includes(playerCharacter.id);
    }
    return (
      !Array.isArray(beat.witnessIds) ||
      beat.witnessIds.length === settings.Zero ||
      beat.witnessIds.includes(playerCharacter.id)
    );
  }

  /**
   * @param {object} turn
   * @param {{includeSecrets: boolean, isEnsemble: boolean, playerCharacter: object | null}} visibility
   * @returns {boolean}
   */
  static #isRawTurnVisible(turn, { includeSecrets, isEnsemble, playerCharacter }) {
    const settings = StoryReminderContext.Settings;
    if (includeSecrets || playerCharacter === null) {
      return true;
    }
    if (isEnsemble) {
      return Array.isArray(turn.witnessIds) && turn.witnessIds.includes(playerCharacter.id);
    }
    return (
      !Array.isArray(turn.witnessIds) ||
      turn.witnessIds.length === settings.Zero ||
      turn.witnessIds.includes(playerCharacter.id)
    );
  }

  /**
   * @param {object} turn
   * @param {{includeSecrets: boolean, isEnsemble: boolean, playerCharacter: object | null, exemptBeatId?: string | null, exemptAllNonAway?: boolean}} options
   * @returns {ReadonlyArray<string>}
   */
  static #formatTurnLines(turn, {
    includeSecrets,
    isEnsemble,
    playerCharacter,
    exemptBeatId = null,
    exemptAllNonAway = false,
  }) {
    const settings = StoryReminderContext.Settings;
    const labels = settings.Labels;
    const types = settings.Types;
    const visibility = { includeSecrets, isEnsemble, playerCharacter };
    const lines = [];

    if (Array.isArray(turn.beats) && turn.beats.length > settings.Zero) {
      for (const beat of turn.beats) {
        if (beat === null || typeof beat !== types.Object) {
          continue;
        }
        const normallyVisible = StoryReminderContext.#isBeatVisible(turn, beat, visibility);
        let exemptVisible = false;
        if (!normallyVisible && !includeSecrets && !PlayerMessageReader.isAwayStoredBeat(turn, beat)) {
          if (exemptBeatId !== null) {
            exemptVisible = beat.id === exemptBeatId;
          } else if (exemptAllNonAway) {
            exemptVisible = true;
          }
        }
        if (!normallyVisible && !exemptVisible) {
          continue;
        }
        const rawBeatText = typeof beat.text === types.String ? beat.text.trim() : settings.EmptyText;
        if (rawBeatText.length === settings.Zero) {
          continue;
        }
        const speakerName = typeof beat.speakerName === types.String && beat.speakerName.trim().length > settings.Zero
          ? beat.speakerName.trim()
          : labels.NarratorFallback;
        const speakerLabel = SpeakerLabel.of(
          { speakerType: beat.speakerType ?? SpeakerType.Narrator, speakerName },
          turn.role,
        );
        lines.push(`${speakerLabel}${settings.ColonSpace}${rawBeatText}`);
        if (includeSecrets && typeof beat.thoughts === types.String && beat.thoughts.trim().length > settings.Zero) {
          lines.push(`${labels.PrivateThoughtPrefix}${beat.thoughts.trim()}${labels.PrivateThoughtSuffix}`);
        }
      }
    } else if (
      typeof turn.rawText === types.String &&
      turn.rawText.trim().length > settings.Zero &&
      (StoryReminderContext.#isRawTurnVisible(turn, visibility) || exemptAllNonAway)
    ) {
      const fallbackSpeaker = turn.role === TurnRole.User
        ? (playerCharacter?.name ?? labels.PlayerFallback)
        : labels.NarratorFallback;
      lines.push(`${fallbackSpeaker}${settings.ColonSpace}${turn.rawText.trim()}`);
    }

    return Object.freeze(lines);
  }

  /**
   * @param {string | null | undefined} cite
   * @param {number | null | undefined} position
   * @param {{includeSecrets: boolean, turnsById: Map<string, object>, isEnsemble: boolean, playerCharacter: object | null, scribeState: object | null, playerSubjectId: string | null}} context
   * @returns {boolean}
   */
  static #isPositionVisible(cite, position, context) {
    const settings = StoryReminderContext.Settings;
    const types = settings.Types;
    if (context.includeSecrets) {
      return true;
    }
    const visibility = {
      includeSecrets: false,
      isEnsemble: context.isEnsemble,
      playerCharacter: context.playerCharacter,
    };
    if (typeof cite === types.String && cite.length > settings.Zero && context.turnsById.has(cite)) {
      const turn = context.turnsById.get(cite);
      if (Array.isArray(turn.beats) && turn.beats.length > settings.Zero) {
        return turn.beats.some((beat) => StoryReminderContext.#isBeatVisible(turn, beat, visibility));
      }
      return StoryReminderContext.#isRawTurnVisible(turn, visibility);
    }
    if (context.scribeState === null || !Number.isInteger(position)) {
      return true;
    }
    if (position === settings.Zero) {
      return true;
    }
    const { closed } = ScribeKnowledge.covering(context.scribeState, position);
    if (closed.length === settings.Zero) {
      return true;
    }
    if (context.playerSubjectId === null) {
      return false;
    }
    return closed.every((coveringScene) =>
      coveringScene.present.some((entry) =>
        ScribeKnowledge.survivor(context.scribeState, entry.subject) === context.playerSubjectId &&
        ScribeKnowledge.within(entry, position),
      ),
    );
  }

  /**
   * @param {string} rawCode
   * @param {string} prefix
   * @returns {string}
   */
  static #stripTypedPrefix(rawCode, prefix) {
    const settings = StoryReminderContext.Settings;
    const upper = rawCode.trim().toUpperCase();
    const upperPrefix = prefix.toUpperCase();
    if (upper.startsWith(upperPrefix)) {
      return rawCode.trim().slice(prefix.length).trim();
    }
    return settings.EmptyText;
  }

  /**
   * @param {{store: object, scribeService: object, campaign: object, quote?: object | null, includeSecrets?: boolean}} [options]
   * @returns {Readonly<object>}
   * @throws {TypeError | RangeError | SyntaxError}
   */
  static loadSnapshot(options = {}) {
    const settings = StoryReminderContext.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    StoryReminderContext.#assertPlainOptions(
      options,
      settings.AllowedLoadKeys,
      settings.OptionContext.LoadSnapshot,
    );

    const { store, scribeService, campaign, quote = null, includeSecrets = false } = options;
    if (store === null || typeof store !== types.Object || typeof store.listTranscriptTurns !== types.Function) {
      throw new TypeError(messages.InvalidStore);
    }
    if (
      scribeService === null ||
      typeof scribeService !== types.Object ||
      typeof scribeService.loadState !== types.Function
    ) {
      throw new TypeError(messages.InvalidScribeService);
    }
    if (campaign === null || typeof campaign !== types.Object || typeof campaign.id !== types.String) {
      throw new TypeError(messages.InvalidCampaign);
    }
    if (typeof includeSecrets !== types.Boolean) {
      throw new TypeError(messages.InvalidIncludeSecrets);
    }
    if (quote !== null && !CharacterCard.isPlainObject(quote)) {
      throw new TypeError(messages.InvalidQuote);
    }

    const isEnsemble = CampaignTypeProfile.for(campaign.campaignType).runsScribe === true;

    let allCharacters;
    if (typeof scribeService.listAllCharacters === types.Function) {
      allCharacters = scribeService.listAllCharacters(campaign.id);
    } else {
      allCharacters = [];
      let after = null;
      while (true) {
        const page = store.listCharacters(campaign.id, {
          includeArchived: true,
          limit: settings.CharacterPageSize,
          after,
        });
        const items = Array.isArray(page?.items) ? page.items : [];
        allCharacters.push(...items);
        if (page?.nextCursor === null || page?.nextCursor === undefined) {
          break;
        }
        after = page.nextCursor;
      }
    }

    const rawPlayer = typeof campaign.playerCharacterId === types.String && campaign.playerCharacterId.length > settings.Zero
      ? (allCharacters.find((character) => character.id === campaign.playerCharacterId) ?? null)
      : null;
    const playerCharacter = rawPlayer !== null && rawPlayer.archived !== true ? rawPlayer : null;

    const playerDomains = new Set();
    if (playerCharacter !== null && Array.isArray(playerCharacter.knowledgeDomains)) {
      for (const rawDomain of playerCharacter.knowledgeDomains) {
        if (typeof rawDomain === types.String && rawDomain.trim().length > settings.Zero) {
          playerDomains.add(rawDomain.trim().toLowerCase());
        }
      }
    }

    let scribeState = null;
    let scribeLog = null;
    if (isEnsemble) {
      const loaded = scribeService.loadState(campaign.id);
      scribeState = loaded.state;
      scribeLog = loaded.log ?? null;
    }

    const survivingSubjects = scribeState !== null && Array.isArray(scribeState.subjects)
      ? scribeState.subjects.filter((subject) => subject.mergedInto === null)
      : [];
    const survivingSubjectById = new Map(survivingSubjects.map((subject) => [subject.id, subject]));

    const explicitLinkedSubjectIds = new Set();
    const characterSubjectLinkById = new Map();
    for (const character of allCharacters) {
      if (
        scribeState !== null &&
        typeof character.scribeSubjectId === types.String &&
        character.scribeSubjectId.trim().length > settings.Zero
      ) {
        const survivorId = ScribeKnowledge.survivor(scribeState, character.scribeSubjectId.trim());
        if (survivingSubjectById.has(survivorId)) {
          explicitLinkedSubjectIds.add(survivorId);
          characterSubjectLinkById.set(character.id, survivorId);
        }
      }
    }

    const characterSubjectsByNormName = new Map();
    for (const subject of survivingSubjects) {
      if (subject.kind !== ScribeCategory.SubjectKinds.Character) {
        continue;
      }
      for (const rawName of [subject.label, subject.name]) {
        if (typeof rawName !== types.String) {
          continue;
        }
        const normalized = ScribeText.normaliseName(rawName);
        if (normalized.length === settings.Zero) {
          continue;
        }
        const candidates = characterSubjectsByNormName.get(normalized) ?? new Set();
        candidates.add(subject.id);
        characterSubjectsByNormName.set(normalized, candidates);
      }
    }

    for (const character of allCharacters) {
      if (scribeState === null || characterSubjectLinkById.has(character.id)) {
        continue;
      }
      const normalizedName = typeof character.name === types.String
        ? ScribeText.normaliseName(character.name)
        : settings.EmptyText;
      if (normalizedName.length === settings.Zero) {
        continue;
      }
      const matches = [...(characterSubjectsByNormName.get(normalizedName) ?? [])].filter(
        (candidateId) => !explicitLinkedSubjectIds.has(candidateId),
      );
      if (matches.length === settings.One) {
        characterSubjectLinkById.set(character.id, matches[settings.Zero]);
      }
    }

    const playerSubjectId = playerCharacter !== null
      ? (characterSubjectLinkById.get(playerCharacter.id) ?? null)
      : null;

    const playerKnowerRefsList = [];
    if (playerCharacter !== null) {
      playerKnowerRefsList.push(Object.freeze({ kind: EntityRefKind.Character, ref: playerCharacter.id }));
      if (playerSubjectId !== null) {
        playerKnowerRefsList.push(Object.freeze({ kind: EntityRefKind.Subject, ref: playerSubjectId }));
      }
    }
    const playerKnowerRefs = Object.freeze(playerKnowerRefsList);
    const playerStoragePrefixes = Object.freeze(
      playerKnowerRefs.map((knowerRef) => WorldStateEntityResolver.ownerPrefixForEntity(knowerRef.kind, knowerRef.ref)),
    );

    const allTranscriptTurns = store.listTranscriptTurns(campaign.id);
    const turnsById = new Map();
    const turnsBySeq = new Map();
    for (const turn of allTranscriptTurns) {
      turnsById.set(turn.id, turn);
      turnsBySeq.set(turn.seq, turn);
    }

    const quotedTurnId = quote !== null && typeof quote.turnId === types.String && quote.turnId.trim().length > settings.Zero
      ? quote.turnId.trim()
      : null;
    const quotedBeatId = quote !== null && typeof quote.beatId === types.String && quote.beatId.trim().length > settings.Zero
      ? quote.beatId.trim()
      : null;
    const contextWindow = quotedTurnId !== null
      ? store.getTurnContextWindow(campaign.id, quotedTurnId, settings.ContextRadius)
      : null;

    const visibilityFlags = { includeSecrets, isEnsemble, playerCharacter };
    const visibleTurnIdBySeq = new Map();
    const baseWitnessedSeqs = new Set();
    for (const turn of allTranscriptTurns) {
      let turnVisible;
      if (includeSecrets) {
        turnVisible = true;
      } else if (Array.isArray(turn.beats) && turn.beats.length > settings.Zero) {
        turnVisible = turn.beats.some((beat) => StoryReminderContext.#isBeatVisible(turn, beat, visibilityFlags));
      } else {
        turnVisible = StoryReminderContext.#isRawTurnVisible(turn, visibilityFlags);
      }
      if (turnVisible) {
        visibleTurnIdBySeq.set(turn.seq, turn.id);
        baseWitnessedSeqs.add(turn.seq);
      }
    }

    const localContextLinesList = [];
    const localContextTurnIds = new Set();
    if (contextWindow !== null) {
      for (const windowTurn of contextWindow.turns) {
        localContextTurnIds.add(windowTurn.id);
        const isTarget = contextWindow.targetTurn !== null && windowTurn.id === contextWindow.targetTurn.id;
        const lines = StoryReminderContext.#formatTurnLines(windowTurn, {
          ...visibilityFlags,
          exemptBeatId: isTarget ? quotedBeatId : null,
          exemptAllNonAway: isTarget && quotedBeatId === null,
        });
        if (lines.length === settings.Zero) {
          continue;
        }
        if (isTarget) {
          visibleTurnIdBySeq.set(windowTurn.seq, windowTurn.id);
        }
        const flashbackPrefix = typeof windowTurn.flashbackId === types.String && windowTurn.flashbackId.length > settings.Zero
          ? settings.Labels.FlashbackPrefix
          : settings.EmptyText;
        localContextLinesList.push(
          `${settings.TurnHeaderOpen}${windowTurn.seq}${settings.TurnHeaderClose}${flashbackPrefix}${lines.join(settings.LineSeparator)}`,
        );
      }
    }

    const positionContext = {
      includeSecrets,
      turnsById,
      isEnsemble,
      playerCharacter,
      scribeState,
      playerSubjectId,
    };

    const rawGlossaryEntries = typeof store.listAllGlossaryEntries === types.Function
      ? store.listAllGlossaryEntries(campaign.id)
      : [];
    const glossaryEntries = [];
    for (const entry of rawGlossaryEntries) {
      const definition = typeof entry.definition === types.String ? entry.definition.trim() : settings.EmptyText;
      const deepNotes = typeof entry.deepNotes === types.String ? entry.deepNotes.trim() : settings.EmptyText;
      const secretNotes = typeof entry.secretNotes === types.String ? entry.secretNotes.trim() : settings.EmptyText;
      if (includeSecrets) {
        if (
          definition.length === settings.Zero &&
          deepNotes.length === settings.Zero &&
          secretNotes.length === settings.Zero
        ) {
          continue;
        }
        glossaryEntries.push(
          Object.freeze({
            entry,
            visibleDefinition: definition,
            visibleDeepNotes: deepNotes,
            visibleSecretNotes: secretNotes,
          }),
        );
      } else {
        const hasDeepAccess =
          deepNotes.length > settings.Zero &&
          (
            (playerCharacter !== null && Array.isArray(entry.knownBy) && entry.knownBy.includes(playerCharacter.id)) ||
            (
              Array.isArray(entry.knowledgeDomains) &&
              entry.knowledgeDomains.some(
                (domain) => typeof domain === types.String && playerDomains.has(domain.trim().toLowerCase()),
              )
            )
          );
        if (definition.length === settings.Zero && !hasDeepAccess) {
          continue;
        }
        glossaryEntries.push(
          Object.freeze({
            entry,
            visibleDefinition: definition,
            visibleDeepNotes: hasDeepAccess ? deepNotes : settings.EmptyText,
            visibleSecretNotes: settings.EmptyText,
          }),
        );
      }
    }

    const isMigrated =
      typeof campaign.worldStateMigratedAt === types.String &&
      campaign.worldStateMigratedAt.trim().length > settings.Zero;
    const visibleFactsBySubjectId = new Map();
    const invisibleAliasNamesBySubjectId = new Map();
    const visibleAliasesBySubjectId = new Map();
    const introducedSubjectIds = new Set();
    const visibleThreads = [];
    const visibleScenes = [];
    const visibleNights = [];
    let overruleLines = Object.freeze([]);
    let operatorStatements = Object.freeze([]);

    if (scribeState !== null) {
      const factsById = new Map(scribeState.facts.map((fact) => [fact.id, fact]));

      const hiddenMergedSubjectIds = new Set();
      if (!includeSecrets && scribeLog !== null && Array.isArray(scribeLog.entries)) {
        for (const logEntry of scribeLog.entries) {
          if (logEntry === null || typeof logEntry !== types.Object || logEntry.withdrawn === true || !Array.isArray(logEntry.operations)) {
            continue;
          }
          for (const operation of logEntry.operations) {
            if (operation === null || typeof operation !== types.Object || typeof operation.other !== types.String) {
              continue;
            }
            if (operation.type === ScribeAnswer.Type.Alias) {
              const mergeVisible = StoryReminderContext.#isPositionVisible(
                operation.cite,
                operation.position,
                positionContext,
              );
              if (!mergeVisible) {
                hiddenMergedSubjectIds.add(operation.other);
              }
            } else if (operation.type === ScribeAnswer.Type.Fact && typeof operation.fact === types.String) {
              const mergeFact = factsById.get(operation.fact);
              if (mergeFact === undefined || !ScribeKnowledge.knows(scribeState, playerSubjectId, mergeFact)) {
                hiddenMergedSubjectIds.add(operation.other);
              }
            }
          }
        }
      }

      const mergedSubjectsBySurvivor = new Map();
      for (const subject of scribeState.subjects) {
        if (subject.mergedInto !== null && typeof subject.label === types.String && subject.label.length > settings.Zero) {
          const survivorId = ScribeKnowledge.survivor(scribeState, subject.mergedInto);
          if (!includeSecrets && hiddenMergedSubjectIds.has(subject.id)) {
            const hiddenSet = invisibleAliasNamesBySubjectId.get(survivorId) ?? new Set();
            for (const rawHiddenName of [subject.label, subject.name]) {
              if (typeof rawHiddenName === types.String) {
                const normHidden = ScribeText.normaliseName(rawHiddenName);
                if (normHidden.length > settings.Zero) {
                  hiddenSet.add(normHidden);
                }
              }
            }
            invisibleAliasNamesBySubjectId.set(survivorId, hiddenSet);
            continue;
          }
          const bucket = mergedSubjectsBySurvivor.get(survivorId) ?? [];
          bucket.push(subject.label);
          mergedSubjectsBySurvivor.set(survivorId, bucket);
        }
      }

      const visibleStateAliasesBySurvivor = new Map();
      if (Array.isArray(scribeState.aliases)) {
        for (const aliasEntry of scribeState.aliases) {
          if (
            aliasEntry === null ||
            typeof aliasEntry !== types.Object ||
            typeof aliasEntry.subject !== types.String ||
            typeof aliasEntry.name !== types.String
          ) {
            continue;
          }
          const survivorId = ScribeKnowledge.survivor(scribeState, aliasEntry.subject);
          const aliasVisible = includeSecrets || StoryReminderContext.#isPositionVisible(
            aliasEntry.cite,
            aliasEntry.position,
            positionContext,
          );
          if (aliasVisible) {
            const bucket = visibleStateAliasesBySurvivor.get(survivorId) ?? [];
            bucket.push(aliasEntry.name);
            visibleStateAliasesBySurvivor.set(survivorId, bucket);
          } else {
            const normalized = ScribeText.normaliseName(aliasEntry.name);
            if (normalized.length > settings.Zero) {
              const hiddenSet = invisibleAliasNamesBySubjectId.get(survivorId) ?? new Set();
              hiddenSet.add(normalized);
              invisibleAliasNamesBySubjectId.set(survivorId, hiddenSet);
            }
          }
        }
      }

      const akaFactsBySurvivor = new Map();
      for (const fact of scribeState.facts) {
        if (fact.status === ScribeReplay.Status.Removed) {
          continue;
        }
        if (fact.ended?.reason === ScribeReplay.Settings.MigratedRetireReason) {
          continue;
        }
        if (
          isMigrated &&
          (fact.category === settings.BelongingCategory || fact.category === ScribeCategory.Settings.RelationCategory)
        ) {
          continue;
        }
        const survivorId = ScribeKnowledge.survivor(scribeState, fact.subject);
        if (
          fact.category === ScribeLogCore.Settings.AkaCategory &&
          (fact.status === ScribeReplay.Status.InForce || fact.status === ScribeReplay.Status.Replaced)
        ) {
          const akaBucket = akaFactsBySurvivor.get(survivorId) ?? [];
          akaBucket.push(fact);
          akaFactsBySurvivor.set(survivorId, akaBucket);
        }

        const isAllowedSpoilerFreeStatus =
          fact.status === ScribeReplay.Status.InForce ||
          fact.status === ScribeReplay.Status.Replaced ||
          fact.status === ScribeReplay.Status.Ended ||
          fact.status === ScribeReplay.Status.Expired;

        if (!includeSecrets) {
          if (!isAllowedSpoilerFreeStatus) {
            continue;
          }
          if (!ScribeKnowledge.knows(scribeState, playerSubjectId, fact)) {
            continue;
          }
          let effectiveStatus = fact.status;
          let visibleEndedReason = null;
          let isHistorical = false;
          if (fact.status !== ScribeReplay.Status.InForce) {
            let endingVisible = false;
            if (fact.status === ScribeReplay.Status.Replaced && typeof fact.replacedBy === types.String) {
              const replacer = factsById.get(fact.replacedBy);
              endingVisible = replacer !== undefined && ScribeKnowledge.knows(scribeState, playerSubjectId, replacer);
              if (!endingVisible && fact.ended !== null && fact.ended !== undefined) {
                endingVisible = StoryReminderContext.#isPositionVisible(
                  fact.ended.cite,
                  fact.ended.position,
                  positionContext,
                );
              }
            } else if (fact.ended !== null && fact.ended !== undefined) {
              endingVisible = StoryReminderContext.#isPositionVisible(
                fact.ended.cite,
                fact.ended.position,
                positionContext,
              );
            } else if (fact.status === ScribeReplay.Status.Expired) {
              endingVisible = true;
            }
            if (endingVisible) {
              isHistorical = true;
              visibleEndedReason = typeof fact.ended?.reason === types.String ? fact.ended.reason : null;
            } else {
              effectiveStatus = ScribeReplay.Status.InForce;
            }
          }
          const bucket = visibleFactsBySubjectId.get(survivorId) ?? [];
          bucket.push(
            Object.freeze({
              fact,
              effectiveStatus,
              visibleEndedReason,
              isHistorical,
              isHiddenTag: false,
              isUnverifiedTag: false,
            }),
          );
          visibleFactsBySubjectId.set(survivorId, bucket);
          introducedSubjectIds.add(survivorId);
          if (typeof fact.target === types.String && fact.target.length > settings.Zero) {
            introducedSubjectIds.add(ScribeKnowledge.survivor(scribeState, fact.target));
          }
        } else {
          const knownByPlayer = playerSubjectId !== null
            ? ScribeKnowledge.knows(scribeState, playerSubjectId, fact)
            : (fact.hidden !== true && fact.scope !== ScribeAnswer.Scope.Hidden);
          const isHiddenTag = !knownByPlayer || fact.hidden === true;
          const isUnverifiedTag =
            fact.status === ScribeReplay.Status.Reported || fact.status === ScribeReplay.Status.Disputed;
          const isHistorical =
            fact.status === ScribeReplay.Status.Replaced ||
            fact.status === ScribeReplay.Status.Ended ||
            fact.status === ScribeReplay.Status.Expired;
          const bucket = visibleFactsBySubjectId.get(survivorId) ?? [];
          bucket.push(
            Object.freeze({
              fact,
              effectiveStatus: fact.status,
              visibleEndedReason: typeof fact.ended?.reason === types.String ? fact.ended.reason : null,
              isHistorical,
              isHiddenTag,
              isUnverifiedTag,
            }),
          );
          visibleFactsBySubjectId.set(survivorId, bucket);
          introducedSubjectIds.add(survivorId);
          if (typeof fact.target === types.String && fact.target.length > settings.Zero) {
            introducedSubjectIds.add(ScribeKnowledge.survivor(scribeState, fact.target));
          }
        }
      }

      for (const subject of survivingSubjects) {
        const seenAliases = new Set();
        const canonicalNorms = new Set();
        for (const baseName of [subject.label, subject.name]) {
          if (typeof baseName === types.String && baseName.trim().length > settings.Zero) {
            canonicalNorms.add(ScribeText.normaliseName(baseName));
          }
        }
        const aliases = [];
        const visibleAkaNorms = new Set();
        const invisibleAkaNorms = new Set();
        const visibleStateAliasNorms = new Set();

        for (const akaFact of akaFactsBySurvivor.get(subject.id) ?? []) {
          const visible = includeSecrets || ScribeKnowledge.knows(scribeState, playerSubjectId, akaFact);
          const rawText = typeof akaFact.text === types.String ? akaFact.text.trim() : settings.EmptyText;
          const norm = ScribeText.normaliseName(rawText);
          if (akaFact.status === ScribeReplay.Status.InForce && visible) {
            if (norm.length > settings.Zero) {
              visibleAkaNorms.add(norm);
            }
            if (rawText.length > settings.Zero && !canonicalNorms.has(norm) && !seenAliases.has(norm)) {
              seenAliases.add(norm);
              aliases.push(rawText);
            }
          } else if (!visible && norm.length > settings.Zero) {
            invisibleAkaNorms.add(norm);
            const hiddenSet = invisibleAliasNamesBySubjectId.get(subject.id) ?? new Set();
            hiddenSet.add(norm);
            invisibleAliasNamesBySubjectId.set(subject.id, hiddenSet);
          }
        }

        for (const rawName of visibleStateAliasesBySurvivor.get(subject.id) ?? []) {
          const trimmed = rawName.trim();
          const norm = ScribeText.normaliseName(trimmed);
          if (norm.length > settings.Zero) {
            visibleStateAliasNorms.add(norm);
          }
          if (trimmed.length > settings.Zero && !canonicalNorms.has(norm) && !seenAliases.has(norm)) {
            seenAliases.add(norm);
            aliases.push(trimmed);
          }
        }

        const hiddenAliasNorms = invisibleAliasNamesBySubjectId.get(subject.id);
        for (const rawName of mergedSubjectsBySurvivor.get(subject.id) ?? []) {
          const trimmed = rawName.trim();
          const norm = ScribeText.normaliseName(trimmed);
          if (!includeSecrets) {
            const isHidden =
              invisibleAkaNorms.has(norm) ||
              (hiddenAliasNorms !== undefined && hiddenAliasNorms.has(norm));
            if (isHidden && !visibleAkaNorms.has(norm) && !visibleStateAliasNorms.has(norm)) {
              continue;
            }
          }
          if (trimmed.length > settings.Zero && !canonicalNorms.has(norm) && !seenAliases.has(norm)) {
            seenAliases.add(norm);
            aliases.push(trimmed);
          }
        }

        if (Array.isArray(subject.aka)) {
          for (const rawAka of subject.aka) {
            if (typeof rawAka !== types.String || rawAka.trim().length === settings.Zero) {
              continue;
            }
            const trimmed = rawAka.trim();
            const norm = ScribeText.normaliseName(trimmed);
            if (!includeSecrets) {
              const hiddenByAlias = hiddenAliasNorms !== undefined && hiddenAliasNorms.has(norm);
              if (
                (invisibleAkaNorms.has(norm) || hiddenByAlias) &&
                !visibleAkaNorms.has(norm) &&
                !visibleStateAliasNorms.has(norm) &&
                !canonicalNorms.has(norm)
              ) {
                continue;
              }
            }
            if (!canonicalNorms.has(norm) && !seenAliases.has(norm)) {
              seenAliases.add(norm);
              aliases.push(trimmed);
            }
          }
        }
        visibleAliasesBySubjectId.set(subject.id, Object.freeze(aliases));
      }

      for (const scene of scribeState.scenes ?? []) {
        const scenePresent = Array.isArray(scene.present) ? scene.present : [];
        if (includeSecrets) {
          visibleScenes.push(Object.freeze({ scene, sanitizedSummary: null }));
          for (const entry of scenePresent) {
            if (typeof entry.subject === types.String && entry.subject.length > settings.Zero) {
              introducedSubjectIds.add(ScribeKnowledge.survivor(scribeState, entry.subject));
            }
          }
          continue;
        }
        if (playerCharacter === null) {
          if (!ScribeKnowledge.open(scene)) {
            continue;
          }
          visibleScenes.push(Object.freeze({ scene, sanitizedSummary: null }));
          for (const entry of scenePresent) {
            if (typeof entry.subject === types.String && entry.subject.length > settings.Zero) {
              introducedSubjectIds.add(ScribeKnowledge.survivor(scribeState, entry.subject));
            }
          }
          continue;
        }

        const playerSpans = [];
        if (playerSubjectId !== null) {
          for (const entry of scenePresent) {
            if (
              typeof entry.subject === types.String &&
              ScribeKnowledge.survivor(scribeState, entry.subject) === playerSubjectId
            ) {
              playerSpans.push({
                from: Number.isInteger(entry.from) ? entry.from : scene.firstPosition,
                until: Number.isInteger(entry.until) ? entry.until : scene.lastPosition,
              });
            }
          }
        }
        const witnessedSeqsInScene = [];
        for (const witnessedSeq of baseWitnessedSeqs) {
          if (witnessedSeq >= scene.firstPosition && witnessedSeq <= scene.lastPosition) {
            witnessedSeqsInScene.push(witnessedSeq);
          }
        }
        if (playerSpans.length === settings.Zero && witnessedSeqsInScene.length === settings.Zero) {
          continue;
        }

        const overlappingSubjectIds = [];
        const seenOverlapping = new Set();
        let hasExcludedPresent = false;
        for (const entry of scenePresent) {
          if (typeof entry.subject !== types.String || entry.subject.length === settings.Zero) {
            continue;
          }
          const survivorId = ScribeKnowledge.survivor(scribeState, entry.subject);
          const entryFrom = Number.isInteger(entry.from) ? entry.from : scene.firstPosition;
          const entryUntil = Number.isInteger(entry.until) ? entry.until : scene.lastPosition;
          const overlapsSpan = playerSpans.some((span) => entryFrom <= span.until && entryUntil >= span.from);
          const overlapsWitnessedTurn = witnessedSeqsInScene.some((seq) => seq >= entryFrom && seq <= entryUntil);
          if (overlapsSpan || overlapsWitnessedTurn) {
            introducedSubjectIds.add(survivorId);
            if (!seenOverlapping.has(survivorId)) {
              seenOverlapping.add(survivorId);
              overlappingSubjectIds.push(survivorId);
            }
          } else {
            hasExcludedPresent = true;
          }
        }

        let sanitizedSummary = null;
        if (hasExcludedPresent) {
          const cleanPlace = StoryReminderContext.#cleanText(scene.place);
          const coPresentLabels = overlappingSubjectIds
            .map((subjectId) => survivingSubjectById.get(subjectId)?.label ?? settings.EmptyText)
            .filter((label) => label.length > settings.Zero);
          if (cleanPlace.length > settings.Zero && coPresentLabels.length > settings.Zero) {
            sanitizedSummary = `${cleanPlace}${settings.Labels.SceneWithPrefix}${coPresentLabels.join(settings.CommaSpace)}${settings.CloseParen}`;
          } else if (cleanPlace.length > settings.Zero) {
            sanitizedSummary = cleanPlace;
          } else {
            sanitizedSummary = coPresentLabels.join(settings.CommaSpace);
          }
        }
        visibleScenes.push(Object.freeze({ scene, sanitizedSummary }));
      }

      for (const night of scribeState.nights ?? []) {
        if (includeSecrets || StoryReminderContext.#isPositionVisible(night.cite, night.position, positionContext)) {
          visibleNights.push(night);
        }
      }

      for (const thread of scribeState.threads ?? []) {
        const openVisible =
          includeSecrets ||
          thread.position === settings.Zero ||
          thread.origin === ScribeLogCore.Origin.Operator ||
          thread.origin === ScribeLogCore.Origin.Notes ||
          StoryReminderContext.#isPositionVisible(thread.cite, thread.position, positionContext);
        if (!openVisible) {
          continue;
        }
        let effectiveClosed = thread.closed;
        if (!includeSecrets && thread.closed !== null) {
          const closeVisible = StoryReminderContext.#isPositionVisible(
            thread.closed.cite,
            thread.closed.position,
            positionContext,
          );
          if (!closeVisible) {
            effectiveClosed = null;
          }
        }
        visibleThreads.push(Object.freeze({ thread, effectiveClosed }));
      }

      overruleLines = PlayerOverrules.lines(scribeState);
      operatorStatements = Object.freeze(
        Array.isArray(scribeState.operatorStatements)
          ? scribeState.operatorStatements
              .filter((statement) => typeof statement === types.String && statement.trim().length > settings.Zero)
              .map((statement) => statement.trim())
          : [],
      );
    }

    const visibleItems = [];
    const visibleRelationships = [];
    const visiblePacts = [];
    const introducedCharacterIds = new Set();
    const spokenCharacterIds = new Set();
    const introducedNpcHandles = new Set();

    if (playerCharacter !== null) {
      introducedCharacterIds.add(playerCharacter.id);
    }

    const worldState = isEnsemble ? store.worldState : null;
    if (
      worldState !== null &&
      worldState !== undefined &&
      typeof worldState.listItems === types.Function &&
      typeof worldState.listRelationships === types.Function &&
      typeof worldState.listPacts === types.Function &&
      (typeof worldState.hasAnyRecords !== types.Function || worldState.hasAnyRecords(campaign.id))
    ) {
      const allItems = StoryReminderContext.#collectWorldStatePages(
        (page, pageSize) =>
          worldState.listItems(campaign.id, {
            status: WorldStateStore.Settings.AllStatusFilter,
            page,
            pageSize,
          }),
        settings.WorldStateListKeys.Items,
      );
      const allRelationships = StoryReminderContext.#collectWorldStatePages(
        (page, pageSize) =>
          worldState.listRelationships(campaign.id, {
            includeFaded: true,
            page,
            pageSize,
          }),
        settings.WorldStateListKeys.Relationships,
      );
      const allPacts = StoryReminderContext.#collectWorldStatePages(
        (page, pageSize) =>
          worldState.listPacts(campaign.id, {
            status: WorldStateStore.Settings.AllStatusFilter,
            page,
            pageSize,
          }),
        settings.WorldStateListKeys.Pacts,
      );

      for (const item of allItems) {
        const itemVisible =
          includeSecrets ||
          item.visibility === WorldStateVisibility.Public ||
          StoryReminderContext.#matchesAnyRef(playerKnowerRefs, item.holderKind, item.holderRef) ||
          (
            item.holderKind === ItemHolderKind.Storage &&
            playerStoragePrefixes.some((prefix) => item.holderRef.startsWith(prefix))
          ) ||
          StoryReminderContext.#hasMatchingKnower(item, playerKnowerRefs);
        if (!itemVisible) {
          continue;
        }
        visibleItems.push(item);
        if (item.holderKind === EntityRefKind.Character) {
          introducedCharacterIds.add(item.holderRef);
        } else if (item.holderKind === EntityRefKind.Npc) {
          introducedNpcHandles.add(item.holderRef);
        } else if (item.holderKind === EntityRefKind.Subject && scribeState !== null) {
          introducedSubjectIds.add(ScribeKnowledge.survivor(scribeState, item.holderRef));
        }
      }

      for (const relationship of allRelationships) {
        const isFromOwner = StoryReminderContext.#matchesAnyRef(
          playerKnowerRefs,
          relationship.fromKind,
          relationship.fromRef,
        );
        const rootVisible =
          includeSecrets ||
          relationship.visibility === WorldStateVisibility.Public ||
          isFromOwner ||
          StoryReminderContext.#hasMatchingKnower(relationship, playerKnowerRefs);
        if (!rootVisible) {
          continue;
        }
        const rawFacets = Array.isArray(relationship.facets) ? relationship.facets : [];
        const rawMilestones = Array.isArray(relationship.milestones) ? relationship.milestones : [];
        const filteredFacets = includeSecrets
          ? rawFacets
          : rawFacets.filter(
              (facet) =>
                facet.visibility === WorldStateVisibility.Public ||
                isFromOwner ||
                StoryReminderContext.#hasMatchingKnower(facet, playerKnowerRefs),
            );
        const filteredMilestones = includeSecrets
          ? rawMilestones
          : rawMilestones.filter(
              (milestone) =>
                milestone.visibility === WorldStateVisibility.Public ||
                isFromOwner ||
                StoryReminderContext.#hasMatchingKnower(milestone, playerKnowerRefs),
            );
        visibleRelationships.push(
          Object.freeze({
            ...relationship,
            facets: Object.freeze(filteredFacets),
            milestones: Object.freeze(filteredMilestones),
          }),
        );
        for (const [refKind, refValue] of [
          [relationship.fromKind, relationship.fromRef],
          [relationship.toKind, relationship.toRef],
        ]) {
          if (refKind === EntityRefKind.Character) {
            introducedCharacterIds.add(refValue);
          } else if (refKind === EntityRefKind.Npc) {
            introducedNpcHandles.add(refValue);
          } else if (refKind === EntityRefKind.Subject && scribeState !== null) {
            introducedSubjectIds.add(ScribeKnowledge.survivor(scribeState, refValue));
          }
        }
      }

      for (const pact of allPacts) {
        const pactVisible =
          includeSecrets ||
          pact.visibility === WorldStateVisibility.Public ||
          StoryReminderContext.#matchesAnyRef(playerKnowerRefs, pact.fromKind, pact.fromRef) ||
          StoryReminderContext.#matchesAnyRef(playerKnowerRefs, pact.toKind, pact.toRef) ||
          StoryReminderContext.#hasMatchingKnower(pact, playerKnowerRefs);
        if (!pactVisible) {
          continue;
        }
        visiblePacts.push(pact);
        for (const [refKind, refValue] of [
          [pact.fromKind, pact.fromRef],
          [pact.toKind, pact.toRef],
        ]) {
          if (refKind === EntityRefKind.Character) {
            introducedCharacterIds.add(refValue);
          } else if (refKind === EntityRefKind.Npc) {
            introducedNpcHandles.add(refValue);
          } else if (refKind === EntityRefKind.Subject && scribeState !== null) {
            introducedSubjectIds.add(ScribeKnowledge.survivor(scribeState, refValue));
          }
        }
      }
    }

    const liveNpcs = typeof store.listAllEncounterNpcs === types.Function
      ? store.listAllEncounterNpcs(campaign.id)
      : [];
    const suspendedNpcs = Array.isArray(campaign.sceneState?.flashback?.suspendedEncounterNpcs)
      ? campaign.sceneState.flashback.suspendedEncounterNpcs
      : [];
    const seenNpcHandles = new Set();
    const rawNpcs = [];
    for (const npc of [...liveNpcs, ...suspendedNpcs]) {
      if (npc === null || typeof npc !== types.Object || typeof npc.handle !== types.String) {
        continue;
      }
      if (seenNpcHandles.has(npc.handle)) {
        continue;
      }
      seenNpcHandles.add(npc.handle);
      rawNpcs.push(npc);
    }
    const nonMergedNpcs = rawNpcs.filter(
      (npc) => npc.mergedIntoCharacterId === null || npc.mergedIntoCharacterId === undefined,
    );

    const charactersByNormName = new Map();
    for (const character of allCharacters) {
      if (typeof character.name === types.String && character.name.trim().length > settings.Zero) {
        charactersByNormName.set(ScribeText.normaliseName(character.name), character.id);
      }
    }
    const npcsByNormName = new Map();
    /**
     * @param {string} rawKey
     * @param {object} npc
     * @returns {void}
     */
    const registerNpcName = (rawKey, npc) => {
      const normalized = ScribeText.normaliseName(rawKey);
      if (normalized.length === settings.Zero) {
        return;
      }
      const bucket = npcsByNormName.get(normalized) ?? [];
      if (!bucket.includes(npc)) {
        bucket.push(npc);
        npcsByNormName.set(normalized, bucket);
      }
    };
    for (const npc of nonMergedNpcs) {
      if (typeof npc.name === types.String && npc.name.trim().length > settings.Zero) {
        registerNpcName(npc.name, npc);
      }
      if (typeof npc.handle === types.String && npc.handle.trim().length > settings.Zero) {
        registerNpcName(npc.handle, npc);
      }
    }

    /**
     * @param {object} npc
     * @param {number} turnSeq
     * @returns {boolean}
     */
    const npcCoversSeq = (npc, turnSeq) => {
      const minSeq = Number.isInteger(npc.introducedTurnSeq) ? npc.introducedTurnSeq : settings.Zero;
      const maxSeq = Number.isInteger(npc.leftTurnSeq) ? npc.leftTurnSeq : Number.POSITIVE_INFINITY;
      return turnSeq >= minSeq && turnSeq <= maxSeq;
    };

    for (const turn of allTranscriptTurns) {
      if (!Array.isArray(turn.beats)) {
        continue;
      }
      const isTarget = contextWindow?.targetTurn !== null && contextWindow?.targetTurn !== undefined && turn.id === contextWindow.targetTurn.id;
      for (const beat of turn.beats) {
        if (beat === null || typeof beat !== types.Object) {
          continue;
        }
        const normallyVisible = StoryReminderContext.#isBeatVisible(turn, beat, visibilityFlags);
        const exemptVisible =
          isTarget &&
          !includeSecrets &&
          !PlayerMessageReader.isAwayStoredBeat(turn, beat) &&
          (quotedBeatId !== null ? beat.id === quotedBeatId : true);
        if (!normallyVisible && !exemptVisible) {
          continue;
        }
        if (normallyVisible && Array.isArray(beat.witnessIds)) {
          for (const witnessId of beat.witnessIds) {
            if (typeof witnessId === types.String && witnessId.length > settings.Zero) {
              introducedCharacterIds.add(witnessId);
            }
          }
        }
        if (typeof beat.characterId === types.String && beat.characterId.length > settings.Zero) {
          introducedCharacterIds.add(beat.characterId);
          if (beat.speakerType !== SpeakerType.Narrator) {
            spokenCharacterIds.add(beat.characterId);
          }
        }
        if (typeof beat.speakerName === types.String && beat.speakerName.trim().length > settings.Zero) {
          const normSpeaker = ScribeText.normaliseName(beat.speakerName);
          const matchedCharId = charactersByNormName.get(normSpeaker);
          if (matchedCharId !== undefined) {
            introducedCharacterIds.add(matchedCharId);
            if (beat.speakerType !== SpeakerType.Narrator) {
              spokenCharacterIds.add(matchedCharId);
            }
          }
          const npcCandidates = npcsByNormName.get(normSpeaker) ?? [];
          const eligibleCandidates = npcCandidates.filter((candidate) => {
            if (Number.isInteger(candidate.introducedTurnSeq) && candidate.introducedTurnSeq > turn.seq) {
              return false;
            }
            if (
              !includeSecrets &&
              isEnsemble &&
              playerCharacter !== null &&
              Number.isInteger(candidate.introducedTurnSeq) &&
              candidate.introducedTurnSeq > settings.Zero
            ) {
              return baseWitnessedSeqs.has(candidate.introducedTurnSeq) || (exemptVisible && npcCoversSeq(candidate, turn.seq));
            }
            return true;
          });
          const rangeMatches = eligibleCandidates.filter((candidate) => npcCoversSeq(candidate, turn.seq));
          if (rangeMatches.length > settings.Zero) {
            for (const matchedNpc of rangeMatches) {
              introducedNpcHandles.add(matchedNpc.handle);
            }
          } else if (eligibleCandidates.length === settings.One) {
            introducedNpcHandles.add(eligibleCandidates[settings.Zero].handle);
          }
        }
      }
    }

    for (const npc of nonMergedNpcs) {
      if (
        Number.isInteger(npc.introducedTurnSeq) &&
        npc.introducedTurnSeq > settings.Zero &&
        baseWitnessedSeqs.has(npc.introducedTurnSeq)
      ) {
        introducedNpcHandles.add(npc.handle);
      }
    }

    const sceneState = campaign.sceneState ?? null;
    const presentIds = Array.isArray(sceneState?.presentIds) ? sceneState.presentIds : [];
    const remoteIds = Array.isArray(sceneState?.remoteIds) ? sceneState.remoteIds : [];
    const isCurrentSceneVisible =
      includeSecrets ||
      !isEnsemble ||
      playerCharacter === null ||
      presentIds.includes(playerCharacter.id) ||
      remoteIds.includes(playerCharacter.id);

    if (isCurrentSceneVisible) {
      for (const characterId of [...presentIds, ...remoteIds]) {
        introducedCharacterIds.add(characterId);
      }
      for (const npc of liveNpcs) {
        if (
          npc !== null &&
          typeof npc === types.Object &&
          (npc.mergedIntoCharacterId === null || npc.mergedIntoCharacterId === undefined) &&
          (npc.presence === EncounterNpcPresence.Active || npc.presence === EncounterNpcPresence.Remote)
        ) {
          introducedNpcHandles.add(npc.handle);
        }
      }
    }

    const suspendedScene = sceneState?.flashback?.suspendedScene ?? null;
    if (suspendedScene !== null && typeof suspendedScene === types.Object) {
      const suspendedPresentIds = Array.isArray(suspendedScene.presentIds) ? suspendedScene.presentIds : [];
      const suspendedRemoteIds = Array.isArray(suspendedScene.remoteIds) ? suspendedScene.remoteIds : [];
      const isSuspendedSceneVisible =
        includeSecrets ||
        !isEnsemble ||
        playerCharacter === null ||
        suspendedPresentIds.includes(playerCharacter.id) ||
        suspendedRemoteIds.includes(playerCharacter.id);
      if (isSuspendedSceneVisible) {
        for (const characterId of [...suspendedPresentIds, ...suspendedRemoteIds]) {
          introducedCharacterIds.add(characterId);
        }
        for (const npc of suspendedNpcs) {
          if (
            npc !== null &&
            typeof npc === types.Object &&
            (npc.mergedIntoCharacterId === null || npc.mergedIntoCharacterId === undefined) &&
            (npc.presence === EncounterNpcPresence.Active || npc.presence === EncounterNpcPresence.Remote)
          ) {
            introducedNpcHandles.add(npc.handle);
          }
        }
      }
    }

    for (const character of allCharacters) {
      const linkedSubjectId = characterSubjectLinkById.get(character.id) ?? null;
      if (linkedSubjectId !== null && introducedSubjectIds.has(linkedSubjectId)) {
        introducedCharacterIds.add(character.id);
      }
    }
    for (const subjectId of introducedSubjectIds) {
      const subject = survivingSubjectById.get(subjectId);
      if (subject === undefined) {
        continue;
      }
      for (const rawName of [subject.label, subject.name]) {
        if (typeof rawName !== types.String) {
          continue;
        }
        const npcCandidates = npcsByNormName.get(ScribeText.normaliseName(rawName)) ?? [];
        const eligibleCandidates = npcCandidates.filter(
          (candidate) =>
            !isEnsemble ||
            includeSecrets ||
            playerCharacter === null ||
            !Number.isInteger(candidate.introducedTurnSeq) ||
            candidate.introducedTurnSeq === settings.Zero ||
            baseWitnessedSeqs.has(candidate.introducedTurnSeq),
        );
        if (eligibleCandidates.length === settings.One) {
          introducedNpcHandles.add(eligibleCandidates[settings.Zero].handle);
        } else if (eligibleCandidates.length > settings.One) {
          for (const candidate of eligibleCandidates) {
            const overlapsWitnessed = [...baseWitnessedSeqs].some((seq) => npcCoversSeq(candidate, seq));
            if (overlapsWitnessed) {
              introducedNpcHandles.add(candidate.handle);
            }
          }
        }
      }
    }

    const visibleCharacters = [];
    const charactersById = new Map();
    const characterBySubjectId = new Map();
    const visibleCharacterSubjectIds = new Set();

    for (const character of allCharacters) {
      const isPlayer = playerCharacter !== null && character.id === playerCharacter.id;
      if (!includeSecrets && !isPlayer && !introducedCharacterIds.has(character.id)) {
        continue;
      }
      const linkedSubjectId = characterSubjectLinkById.get(character.id) ?? null;
      const hiddenAliasSet = !includeSecrets && linkedSubjectId !== null
        ? (invisibleAliasNamesBySubjectId.get(linkedSubjectId) ?? null)
        : null;
      const rawAliases = Array.isArray(character.aliases) ? character.aliases : [];
      const visibleAliases = [];
      const seenAliasNorms = new Set();
      for (const rawAlias of rawAliases) {
        if (typeof rawAlias !== types.String || rawAlias.trim().length === settings.Zero) {
          continue;
        }
        const trimmed = rawAlias.trim();
        const norm = ScribeText.normaliseName(trimmed);
        if (hiddenAliasSet !== null && hiddenAliasSet.has(norm)) {
          continue;
        }
        if (!seenAliasNorms.has(norm)) {
          seenAliasNorms.add(norm);
          visibleAliases.push(trimmed);
        }
      }
      if (linkedSubjectId !== null) {
        for (const subjectAlias of visibleAliasesBySubjectId.get(linkedSubjectId) ?? []) {
          const norm = ScribeText.normaliseName(subjectAlias);
          if (!seenAliasNorms.has(norm) && norm !== ScribeText.normaliseName(character.name ?? settings.EmptyText)) {
            seenAliasNorms.add(norm);
            visibleAliases.push(subjectAlias);
          }
        }
      }
      const record = Object.freeze({
        character,
        linkedSubjectId,
        isPlayer,
        hasSpoken: spokenCharacterIds.has(character.id),
        visibleAliases: Object.freeze(visibleAliases),
      });
      visibleCharacters.push(record);
      charactersById.set(character.id, record);
      if (linkedSubjectId !== null) {
        characterBySubjectId.set(linkedSubjectId, record);
        visibleCharacterSubjectIds.add(linkedSubjectId);
      }
    }

    const visibleNpcs = includeSecrets
      ? nonMergedNpcs
      : nonMergedNpcs.filter((npc) => introducedNpcHandles.has(npc.handle));
    const npcsByHandle = new Map(visibleNpcs.map((npc) => [npc.handle, npc]));
    const visibleNpcNormNames = new Set(
      visibleNpcs
        .map((npc) => (typeof npc.name === types.String ? ScribeText.normaliseName(npc.name) : settings.EmptyText))
        .filter((norm) => norm.length > settings.Zero),
    );

    const visibleSubjects = [];
    const subjectsById = new Map();
    for (const subject of survivingSubjects) {
      const subjectFacts = visibleFactsBySubjectId.get(subject.id) ?? [];
      const isLinkedToCast = visibleCharacterSubjectIds.has(subject.id);
      const isLinkedToNpc =
        typeof subject.label === types.String && visibleNpcNormNames.has(ScribeText.normaliseName(subject.label));
      if (!includeSecrets && subjectFacts.length === settings.Zero && !isLinkedToCast && !isLinkedToNpc) {
        continue;
      }
      const record = Object.freeze({
        subject,
        visibleAliases: visibleAliasesBySubjectId.get(subject.id),
        visibleFacts: Object.freeze(subjectFacts),
        isLinkedToCast,
      });
      visibleSubjects.push(record);
      subjectsById.set(subject.id, record);
    }

    const hooks = includeSecrets && typeof store.listCampaignHooks === types.Function
      ? Object.freeze(store.listCampaignHooks(campaign.id))
      : Object.freeze([]);

    return Object.freeze({
      store,
      campaign,
      includeSecrets,
      isEnsemble,
      playerCharacter,
      playerSubjectId,
      playerDomains,
      playerKnowerRefs,
      scribeState,
      allTranscriptTurns,
      turnsById,
      turnsBySeq,
      contextWindow,
      visibleTurnIdBySeq,
      localContextLines: Object.freeze(localContextLinesList),
      localContextTurnIds,
      glossaryEntries: Object.freeze(glossaryEntries),
      characters: Object.freeze(visibleCharacters),
      charactersById,
      characterBySubjectId,
      npcs: Object.freeze(visibleNpcs),
      npcsByHandle,
      subjects: Object.freeze(visibleSubjects),
      subjectsById,
      items: Object.freeze(visibleItems),
      relationships: Object.freeze(visibleRelationships),
      pacts: Object.freeze(visiblePacts),
      threads: Object.freeze(visibleThreads),
      scenes: Object.freeze(visibleScenes),
      nights: Object.freeze(visibleNights),
      overruleLines,
      operatorStatements,
      hooks,
    });
  }

  /**
   * @param {object} snapshot
   * @param {{budget?: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean} | null, fixedTokens?: number}} [options]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static buildCatalog(snapshot, options = {}) {
    const settings = StoryReminderContext.Settings;
    const labels = settings.Labels;
    const prefix = settings.Prefix;
    const groups = settings.CatalogGroup;
    const types = settings.Types;
    if (snapshot === null || typeof snapshot !== types.Object || !Array.isArray(snapshot.glossaryEntries)) {
      throw new TypeError(settings.Messages.InvalidSnapshot);
    }
    StoryReminderContext.#assertPlainOptions(
      options,
      settings.AllowedCatalogKeys,
      settings.OptionContext.BuildCatalog,
    );
    const { budget = null, fixedTokens = settings.Zero } = options;
    if (!Number.isInteger(fixedTokens) || fixedTokens < settings.Zero) {
      throw new RangeError(settings.Messages.InvalidFixedTokens);
    }

    const candidates = [];

    for (const item of snapshot.glossaryEntries) {
      const entry = item.entry;
      const aliases = Array.isArray(entry.aliases)
        ? entry.aliases.filter((alias) => typeof alias === types.String && alias.trim().length > settings.Zero)
        : [];
      const aliasSuffix = aliases.length > settings.Zero
        ? `${labels.AliasesOpen}${aliases.join(settings.CommaSpace)}${settings.CloseParen}`
        : settings.EmptyText;
      const categoryLabel = LoreCategory.label(entry.category ?? LoreCategory.Default);
      candidates.push({
        group: groups.Glossary,
        line: `${prefix.Glossary}${entry.id}${settings.PipeSeparator}${entry.term}${aliasSuffix}${settings.Space}${settings.OpenBracket}${categoryLabel}${settings.CloseBracket}`,
      });
    }

    for (const castRecord of snapshot.characters) {
      const character = castRecord.character;
      const aliasSuffix = castRecord.visibleAliases.length > settings.Zero
        ? `${labels.AliasesOpen}${castRecord.visibleAliases.join(settings.CommaSpace)}${settings.CloseParen}`
        : settings.EmptyText;
      const linkSuffix = castRecord.linkedSubjectId !== null
        ? `${labels.SubjectLinkPrefix}${castRecord.linkedSubjectId}${settings.CloseParen}`
        : settings.EmptyText;
      const tags = [];
      if (castRecord.isPlayer) {
        tags.push(labels.PlayerRole);
      } else if (character.tier === CharacterTier.Main || character.tier === CharacterTier.Recurring) {
        tags.push(CharacterTier.label(character.tier).toLowerCase());
      }
      if (character.archived === true) {
        tags.push(labels.ArchivedTag);
      }
      const badge = tags.length > settings.Zero
        ? `${settings.Space}${settings.OpenBracket}${tags.join(settings.CommaSpace)}${settings.CloseBracket}`
        : settings.EmptyText;
      candidates.push({
        group: groups.Cast,
        line: `${prefix.Character}${character.id}${linkSuffix}${settings.PipeSeparator}${character.name}${aliasSuffix}${badge}`,
      });
    }

    for (const npc of snapshot.npcs) {
      const displayName = StoryReminderContext.#cleanText(npc.name) || npc.handle || labels.UnnamedNpc;
      const meta = [];
      const role = StoryReminderContext.#cleanText(npc.role);
      if (role.length > settings.Zero) {
        meta.push(role);
      }
      if (EncounterNpcPresence.isValid(npc.presence)) {
        meta.push(EncounterNpcPresence.label(npc.presence).toLowerCase());
      }
      const badge = meta.length > settings.Zero
        ? `${settings.Space}${settings.OpenBracket}${meta.join(settings.CommaSpace)}${settings.CloseBracket}`
        : settings.EmptyText;
      candidates.push({
        group: groups.Npcs,
        line: `${prefix.Npc}${npc.handle}${settings.PipeSeparator}${displayName}${badge}`,
      });
    }

    const activeUnlinkedSubjects = [];
    const olderUnlinkedSubjects = [];
    for (const subjectRecord of snapshot.subjects) {
      if (subjectRecord.isLinkedToCast) {
        continue;
      }
      const hasActiveFact = subjectRecord.visibleFacts.some((factWrap) => !factWrap.isHistorical);
      if (hasActiveFact) {
        activeUnlinkedSubjects.push(subjectRecord);
      } else {
        olderUnlinkedSubjects.push(subjectRecord);
      }
    }
    for (const subjectRecord of [...activeUnlinkedSubjects, ...olderUnlinkedSubjects]) {
      const subject = subjectRecord.subject;
      const akaSuffix = subjectRecord.visibleAliases.length > settings.Zero
        ? `${labels.AkaOpen}${subjectRecord.visibleAliases.join(settings.CommaSpace)}${settings.CloseParen}`
        : settings.EmptyText;
      const kindBadge = typeof subject.kind === types.String && subject.kind.length > settings.Zero
        ? `${settings.Space}${settings.OpenBracket}${subject.kind}${settings.CloseBracket}`
        : settings.EmptyText;
      candidates.push({
        group: groups.Subjects,
        line: `${prefix.Subject}${subject.id}${settings.PipeSeparator}${subject.label}${akaSuffix}${kindBadge}`,
      });
    }

    const activeItems = snapshot.items.filter((item) => item.status === ItemStatus.Active);
    const retiredItems = snapshot.items.filter((item) => item.status !== ItemStatus.Active);
    const activePacts = snapshot.pacts.filter((pact) => pact.status === PactStatus.Active);
    const endedPacts = snapshot.pacts.filter((pact) => pact.status !== PactStatus.Active);

    for (const item of activeItems) {
      candidates.push({
        group: groups.WorldState,
        line: `${prefix.Item}${item.code}${settings.PipeSeparator}${item.name}${settings.OpenParen}${item.holderLabel}${settings.CloseParen}`,
      });
    }
    for (const pact of activePacts) {
      const summary = StoryReminderContext.#truncateText(
        StoryReminderContext.#cleanText(pact.summary),
        settings.MaxCatalogSummaryLength,
      );
      candidates.push({
        group: groups.WorldState,
        line: `${prefix.Pact}${pact.code}${settings.PipeSeparator}${summary}`,
      });
    }

    const openThreads = snapshot.threads.filter((entry) => entry.effectiveClosed === null);
    const closedThreads = snapshot.threads.filter((entry) => entry.effectiveClosed !== null);
    for (const threadEntry of openThreads) {
      const summary = StoryReminderContext.#truncateText(
        StoryReminderContext.#cleanText(threadEntry.thread.text),
        settings.MaxCatalogSummaryLength,
      );
      candidates.push({
        group: groups.Threads,
        line: `${prefix.Thread}${threadEntry.thread.id}${settings.PipeSeparator}${summary}${settings.OpenParen}${labels.OpenTag}${settings.CloseParen}`,
      });
    }

    const openHooks = snapshot.hooks.filter(
      (hook) => hook.status === HookStatus.Active || hook.status === HookStatus.Unused,
    );
    const closedHooks = snapshot.hooks.filter(
      (hook) => hook.status !== HookStatus.Active && hook.status !== HookStatus.Unused,
    );
    for (const hook of openHooks) {
      const summary = StoryReminderContext.#truncateText(
        StoryReminderContext.#cleanText(hook.text),
        settings.MaxCatalogSummaryLength,
      );
      candidates.push({
        group: groups.Hooks,
        line: `${prefix.Hook}${hook.code}${settings.PipeSeparator}${summary}${settings.OpenParen}${HookStatus.label(hook.status).toLowerCase()}${settings.CloseParen}`,
      });
    }

    for (const item of retiredItems) {
      candidates.push({
        group: groups.WorldState,
        line: `${prefix.Item}${item.code}${settings.PipeSeparator}${item.name}${settings.OpenParen}${item.holderLabel}${settings.CommaSpace}${labels.RetiredTag}${settings.CloseParen}`,
      });
    }
    for (const pact of endedPacts) {
      const summary = StoryReminderContext.#truncateText(
        StoryReminderContext.#cleanText(pact.summary),
        settings.MaxCatalogSummaryLength,
      );
      candidates.push({
        group: groups.WorldState,
        line: `${prefix.Pact}${pact.code}${settings.PipeSeparator}${summary}${settings.OpenParen}${labels.EndedTag}${settings.CloseParen}`,
      });
    }
    for (const threadEntry of closedThreads) {
      const summary = StoryReminderContext.#truncateText(
        StoryReminderContext.#cleanText(threadEntry.thread.text),
        settings.MaxCatalogSummaryLength,
      );
      candidates.push({
        group: groups.Threads,
        line: `${prefix.Thread}${threadEntry.thread.id}${settings.PipeSeparator}${summary}${settings.OpenParen}${labels.ClosedTag}${settings.CloseParen}`,
      });
    }
    for (const hook of closedHooks) {
      const summary = StoryReminderContext.#truncateText(
        StoryReminderContext.#cleanText(hook.text),
        settings.MaxCatalogSummaryLength,
      );
      candidates.push({
        group: groups.Hooks,
        line: `${prefix.Hook}${hook.code}${settings.PipeSeparator}${summary}${settings.OpenParen}${HookStatus.label(hook.status).toLowerCase()}${settings.CloseParen}`,
      });
    }

    const groupOrder = [
      groups.Glossary,
      groups.Cast,
      groups.Npcs,
      groups.Subjects,
      groups.WorldState,
      groups.Threads,
      groups.Hooks,
    ];

    /**
     * @param {ReadonlyArray<{group: string, line: string}>} selectedItems
     * @returns {string}
     * @throws {TypeError}
     */
    const renderCatalog = (selectedItems) => {
      if (selectedItems.length === settings.Zero) {
        return TagBlock.wrap(settings.CatalogTag, [settings.CatalogNone]);
      }
      const byGroup = new Map();
      for (const item of selectedItems) {
        const bucket = byGroup.get(item.group) ?? [];
        bucket.push(item.line);
        byGroup.set(item.group, bucket);
      }
      const lines = [];
      for (const groupHeading of groupOrder) {
        const groupLines = byGroup.get(groupHeading);
        if (groupLines === undefined || groupLines.length === settings.Zero) {
          continue;
        }
        lines.push(groupHeading);
        for (const groupLine of groupLines) {
          lines.push(`${settings.BulletPrefix}${groupLine}`);
        }
      }
      return TagBlock.wrap(settings.CatalogTag, lines);
    };

    if (budget === null || budget.limitTokens === null) {
      return renderCatalog(candidates);
    }

    const accepted = [];
    for (const candidate of candidates) {
      const candidateBlock = renderCatalog([...accepted, candidate]);
      if (budget.fits(fixedTokens, candidateBlock)) {
        accepted.push(candidate);
      }
    }
    return renderCatalog(accepted);
  }

  /**
   * @param {object} snapshot
   * @param {{plan?: {glossary?: ReadonlyArray<string>, subjects?: ReadonlyArray<string>, worldState?: ReadonlyArray<string>, threads?: ReadonlyArray<string>, hooks?: ReadonlyArray<string>, searchTerms?: ReadonlyArray<string>} | null, quote?: {text?: string | null, speakerName?: string | null} | null, question?: string | null}} [options]
   * @returns {Readonly<{localContextLines: ReadonlyArray<string>, retrievedLoreBlocks: ReadonlyArray<Readonly<{text: string, priority: number}>>, matchedTurnEntries: ReadonlyArray<Readonly<{seq: number, turnId: string, score: number, text: string}>>}>}
   * @throws {TypeError | RangeError}
   */
  static buildEvidence(snapshot, options = {}) {
    const settings = StoryReminderContext.Settings;
    const labels = settings.Labels;
    const headings = settings.LoreHeading;
    const prefix = settings.Prefix;
    const types = settings.Types;
    if (snapshot === null || typeof snapshot !== types.Object || !Array.isArray(snapshot.glossaryEntries)) {
      throw new TypeError(settings.Messages.InvalidSnapshot);
    }
    StoryReminderContext.#assertPlainOptions(
      options,
      settings.AllowedEvidenceKeys,
      settings.OptionContext.BuildEvidence,
    );
    const { plan = null, quote = null, question = null } = options;
    if (question !== null && typeof question !== types.String) {
      throw new TypeError(settings.Messages.InvalidQuestion);
    }
    if (quote !== null && !CharacterCard.isPlainObject(quote)) {
      throw new TypeError(settings.Messages.InvalidQuote);
    }

    const haystackParts = [];
    if (quote !== null && typeof quote.speakerName === types.String && quote.speakerName.trim().length > settings.Zero) {
      haystackParts.push(quote.speakerName.trim());
    }
    if (quote !== null && typeof quote.text === types.String && quote.text.trim().length > settings.Zero) {
      haystackParts.push(quote.text.trim());
    }
    if (typeof question === types.String && question.trim().length > settings.Zero) {
      haystackParts.push(question.trim());
    }
    const haystackText = haystackParts.join(settings.Space);
    const haystackTokens = GlossaryMatcher.tokenize(haystackText);
    const quotedSpeakerNorm =
      quote !== null && typeof quote.speakerName === types.String && quote.speakerName.trim().length > settings.Zero
        ? ScribeText.normaliseName(quote.speakerName)
        : settings.EmptyText;

    const pickedGlossaryIds = new Set();
    const pickedCharacterIds = new Set();
    const pickedNpcHandles = new Set();
    const pickedSubjectIds = new Set();
    const pickedItemCodes = new Set();
    const pickedPactCodes = new Set();
    const pickedThreadIds = new Set();
    const pickedHookCodes = new Set();

    const planGlossary = Array.isArray(plan?.glossary) ? plan.glossary : [];
    const planSubjects = Array.isArray(plan?.subjects) ? plan.subjects : [];
    const planWorldState = Array.isArray(plan?.worldState) ? plan.worldState : [];
    const planThreads = Array.isArray(plan?.threads) ? plan.threads : [];
    const planHooks = Array.isArray(plan?.hooks) ? plan.hooks : [];
    const planSearchTerms = Array.isArray(plan?.searchTerms) ? plan.searchTerms : [];

    for (const item of snapshot.glossaryEntries) {
      const entry = item.entry;
      const entryTokensMatched = GlossaryMatcher.matchesEntry(haystackTokens, entry);
      if (entryTokensMatched) {
        pickedGlossaryIds.add(entry.id);
        continue;
      }
      const termNorm = ScribeText.normaliseName(entry.term);
      const aliasNorms = Array.isArray(entry.aliases)
        ? entry.aliases.map((alias) => ScribeText.normaliseName(alias))
        : [];
      for (const pick of planGlossary) {
        const stripped = StoryReminderContext.#stripTypedPrefix(pick, prefix.Glossary);
        if (stripped.length > settings.Zero && stripped === entry.id) {
          pickedGlossaryIds.add(entry.id);
          break;
        }
        const pickNorm = ScribeText.normaliseName(pick);
        if (pickNorm.length > settings.Zero && (pickNorm === termNorm || aliasNorms.includes(pickNorm))) {
          pickedGlossaryIds.add(entry.id);
          break;
        }
      }
    }

    for (const castRecord of snapshot.characters) {
      const character = castRecord.character;
      const allNames = [character.name, ...castRecord.visibleAliases].filter(
        (name) => typeof name === types.String && name.trim().length > settings.Zero,
      );
      const normNames = allNames.map((name) => ScribeText.normaliseName(name));
      let matched =
        (quotedSpeakerNorm.length > settings.Zero && normNames.includes(quotedSpeakerNorm)) ||
        allNames.some((name) => GlossaryMatcher.containsTokenPhrase(haystackTokens, GlossaryMatcher.tokenize(name)));
      if (!matched) {
        for (const pick of planSubjects) {
          const strippedChar = StoryReminderContext.#stripTypedPrefix(pick, prefix.Character);
          if (strippedChar.length > settings.Zero && strippedChar === character.id) {
            matched = true;
            break;
          }
          const strippedSubj = StoryReminderContext.#stripTypedPrefix(pick, prefix.Subject);
          if (strippedSubj.length > settings.Zero && castRecord.linkedSubjectId === strippedSubj) {
            matched = true;
            break;
          }
          const pickNorm = ScribeText.normaliseName(pick);
          if (pickNorm.length > settings.Zero && normNames.includes(pickNorm)) {
            matched = true;
            break;
          }
        }
      }
      if (matched) {
        pickedCharacterIds.add(character.id);
        if (castRecord.linkedSubjectId !== null) {
          pickedSubjectIds.add(castRecord.linkedSubjectId);
        }
      }
    }

    for (const npc of snapshot.npcs) {
      const allNames = [npc.name, npc.handle].filter(
        (name) => typeof name === types.String && name.trim().length > settings.Zero,
      );
      const normNames = allNames.map((name) => ScribeText.normaliseName(name));
      let matched =
        (quotedSpeakerNorm.length > settings.Zero && normNames.includes(quotedSpeakerNorm)) ||
        allNames.some((name) => GlossaryMatcher.containsTokenPhrase(haystackTokens, GlossaryMatcher.tokenize(name)));
      if (!matched) {
        for (const pick of planSubjects) {
          const strippedNpc = StoryReminderContext.#stripTypedPrefix(pick, prefix.Npc);
          if (strippedNpc.length > settings.Zero && strippedNpc.toLowerCase() === npc.handle.toLowerCase()) {
            matched = true;
            break;
          }
          const pickNorm = ScribeText.normaliseName(pick);
          if (pickNorm.length > settings.Zero && normNames.includes(pickNorm)) {
            matched = true;
            break;
          }
        }
      }
      if (matched) {
        pickedNpcHandles.add(npc.handle);
      }
    }

    for (const subjectRecord of snapshot.subjects) {
      const subject = subjectRecord.subject;
      const allNames = [subject.label, subject.name, ...subjectRecord.visibleAliases].filter(
        (name) => typeof name === types.String && name.trim().length > settings.Zero,
      );
      const normNames = allNames.map((name) => ScribeText.normaliseName(name));
      let matched =
        pickedSubjectIds.has(subject.id) ||
        (quotedSpeakerNorm.length > settings.Zero && normNames.includes(quotedSpeakerNorm)) ||
        allNames.some((name) => GlossaryMatcher.containsTokenPhrase(haystackTokens, GlossaryMatcher.tokenize(name)));
      if (!matched) {
        for (const pick of planSubjects) {
          const strippedSubj = StoryReminderContext.#stripTypedPrefix(pick, prefix.Subject);
          if (strippedSubj.length > settings.Zero && strippedSubj === subject.id) {
            matched = true;
            break;
          }
          const pickNorm = ScribeText.normaliseName(pick);
          if (pickNorm.length > settings.Zero && normNames.includes(pickNorm)) {
            matched = true;
            break;
          }
        }
      }
      if (matched) {
        pickedSubjectIds.add(subject.id);
        const linkedCast = snapshot.characterBySubjectId.get(subject.id);
        if (linkedCast !== undefined) {
          pickedCharacterIds.add(linkedCast.character.id);
        }
      }
    }

    /**
     * @param {string} refKind
     * @param {string} refValue
     * @returns {boolean}
     */
    const isPickedEntityRef = (refKind, refValue) => {
      if (refKind === EntityRefKind.Character) {
        return pickedCharacterIds.has(refValue);
      }
      if (refKind === EntityRefKind.Npc) {
        return pickedNpcHandles.has(refValue);
      }
      if (refKind === EntityRefKind.Subject) {
        return pickedSubjectIds.has(refValue);
      }
      return false;
    };

    const pickedEntityStoragePrefixes = [
      ...[...pickedCharacterIds].map((id) => WorldStateEntityResolver.ownerPrefixForEntity(EntityRefKind.Character, id)),
      ...[...pickedNpcHandles].map((handle) => WorldStateEntityResolver.ownerPrefixForEntity(EntityRefKind.Npc, handle)),
      ...[...pickedSubjectIds].map((id) => WorldStateEntityResolver.ownerPrefixForEntity(EntityRefKind.Subject, id)),
    ];

    for (const item of snapshot.items) {
      const codeUpper = item.code.toUpperCase();
      const nameTokens = GlossaryMatcher.tokenize(item.name);
      let matched =
        GlossaryMatcher.containsTokenPhrase(haystackTokens, nameTokens) ||
        isPickedEntityRef(item.holderKind, item.holderRef) ||
        (
          item.holderKind === ItemHolderKind.Storage &&
          pickedEntityStoragePrefixes.some((storagePrefix) => item.holderRef.startsWith(storagePrefix))
        );
      if (!matched) {
        const itemNameNorm = ScribeText.normaliseName(item.name);
        for (const pick of planWorldState) {
          const stripped = StoryReminderContext.#stripTypedPrefix(pick, prefix.Item);
          const pickUpper = pick.trim().toUpperCase();
          if (
            (stripped.length > settings.Zero && stripped.toUpperCase() === codeUpper) ||
            pickUpper === codeUpper ||
            ScribeText.normaliseName(pick) === itemNameNorm
          ) {
            matched = true;
            break;
          }
        }
      }
      if (matched) {
        pickedItemCodes.add(item.code);
      }
    }

    const pickedRelationships = [];
    for (const relationship of snapshot.relationships) {
      const fromPicked = isPickedEntityRef(relationship.fromKind, relationship.fromRef);
      const toPicked = isPickedEntityRef(relationship.toKind, relationship.toRef);
      if (fromPicked || toPicked) {
        pickedRelationships.push(relationship);
      }
    }

    for (const pact of snapshot.pacts) {
      const codeUpper = pact.code.toUpperCase();
      let matched =
        isPickedEntityRef(pact.fromKind, pact.fromRef) ||
        isPickedEntityRef(pact.toKind, pact.toRef);
      if (!matched) {
        for (const pick of planWorldState) {
          const stripped = StoryReminderContext.#stripTypedPrefix(pick, prefix.Pact);
          const pickUpper = pick.trim().toUpperCase();
          if ((stripped.length > settings.Zero && stripped.toUpperCase() === codeUpper) || pickUpper === codeUpper) {
            matched = true;
            break;
          }
        }
      }
      if (matched) {
        pickedPactCodes.add(pact.code);
      }
    }

    for (const threadEntry of snapshot.threads) {
      const thread = threadEntry.thread;
      const threadIdUpper = thread.id.toUpperCase();
      let matched =
        typeof thread.subject === types.String &&
        snapshot.scribeState !== null &&
        pickedSubjectIds.has(ScribeKnowledge.survivor(snapshot.scribeState, thread.subject));
      if (!matched) {
        for (const pick of planThreads) {
          const stripped = StoryReminderContext.#stripTypedPrefix(pick, prefix.Thread);
          const pickUpper = pick.trim().toUpperCase();
          if ((stripped.length > settings.Zero && stripped.toUpperCase() === threadIdUpper) || pickUpper === threadIdUpper) {
            matched = true;
            break;
          }
        }
      }
      if (matched) {
        pickedThreadIds.add(thread.id);
      }
    }

    if (snapshot.includeSecrets) {
      for (const hook of snapshot.hooks) {
        const codeUpper = hook.code.toUpperCase();
        let matched = plan === null && (hook.status === HookStatus.Active || hook.status === HookStatus.Unused);
        if (!matched) {
          for (const pick of planHooks) {
            const stripped = StoryReminderContext.#stripTypedPrefix(pick, prefix.Hook);
            const pickUpper = pick.trim().toUpperCase();
            if ((stripped.length > settings.Zero && stripped.toUpperCase() === codeUpper) || pickUpper === codeUpper) {
              matched = true;
              break;
            }
          }
        }
        if (matched) {
          pickedHookCodes.add(hook.code);
        }
      }
    }

    const coreBlocks = [];
    const historicalBlocks = [];

    if (snapshot.overruleLines.length > settings.Zero || snapshot.operatorStatements.length > settings.Zero) {
      const lines = [
        headings.Overrules,
        ...snapshot.overruleLines,
        ...snapshot.operatorStatements.map((statement) => `${settings.BulletPrefix}${statement}`),
      ];
      coreBlocks.push(Object.freeze({ text: lines.join(settings.LineSeparator), priority: settings.Priority.Core }));
    }

    if (pickedGlossaryIds.size > settings.Zero) {
      const lines = [headings.Glossary];
      for (const item of snapshot.glossaryEntries) {
        if (!pickedGlossaryIds.has(item.entry.id)) {
          continue;
        }
        const entry = item.entry;
        const aliases = Array.isArray(entry.aliases)
          ? entry.aliases.filter((alias) => typeof alias === types.String && alias.trim().length > settings.Zero)
          : [];
        const aliasSuffix = aliases.length > settings.Zero
          ? `${labels.AliasesOpen}${aliases.join(settings.CommaSpace)}${settings.CloseParen}`
          : settings.EmptyText;
        const categoryLabel = LoreCategory.label(entry.category ?? LoreCategory.Default);
        const detailParts = [];
        if (item.visibleDefinition.length > settings.Zero) {
          detailParts.push(item.visibleDefinition);
        }
        if (item.visibleDeepNotes.length > settings.Zero) {
          detailParts.push(`${labels.DeepKnowledgePrefix}${item.visibleDeepNotes}`);
        }
        if (item.visibleSecretNotes.length > settings.Zero) {
          detailParts.push(`${labels.GmSecretPrefix}${item.visibleSecretNotes}`);
        }
        lines.push(
          `${settings.BulletPrefix}${settings.OpenBracket}${categoryLabel}${settings.CloseBracket}${settings.Space}${entry.term}${aliasSuffix}${settings.ColonSpace}${detailParts.join(settings.PipeSeparator)}`,
        );
      }
      coreBlocks.push(Object.freeze({ text: lines.join(settings.LineSeparator), priority: settings.Priority.Core }));
    }

    if (pickedCharacterIds.size > settings.Zero) {
      const matchedCastIds = [...pickedCharacterIds];
      let cardEntriesByCharId = new Map();
      if (snapshot.includeSecrets && typeof snapshot.store.loadCurrentCardEntries === types.Function) {
        cardEntriesByCharId = snapshot.store.loadCurrentCardEntries(snapshot.campaign.id, matchedCastIds);
      } else if (
        !snapshot.includeSecrets &&
        snapshot.playerCharacter !== null &&
        pickedCharacterIds.has(snapshot.playerCharacter.id) &&
        typeof snapshot.store.loadCurrentCardEntries === types.Function
      ) {
        cardEntriesByCharId = snapshot.store.loadCurrentCardEntries(snapshot.campaign.id, [snapshot.playerCharacter.id]);
      }

      const lines = [headings.Cast];
      for (const characterId of matchedCastIds) {
        const castRecord = snapshot.charactersById.get(characterId);
        if (castRecord === undefined) {
          continue;
        }
        const character = castRecord.character;
        const aliasSuffix = castRecord.visibleAliases.length > settings.Zero
          ? `${labels.AliasesOpen}${castRecord.visibleAliases.join(settings.CommaSpace)}${settings.CloseParen}`
          : settings.EmptyText;
        lines.push(`${settings.BulletPrefix}${character.name}${aliasSuffix}`);
        const card = character.card !== null && typeof character.card === types.Object ? character.card : null;
        if (card !== null) {
          let fieldSpecs;
          if (snapshot.includeSecrets || castRecord.isPlayer) {
            fieldSpecs = settings.PlayerCardFields;
          } else if (castRecord.hasSpoken) {
            fieldSpecs = [...settings.ObservableCardFields, ...settings.SpeakingCardFields];
          } else {
            fieldSpecs = settings.ObservableCardFields;
          }
          for (const fieldSpec of fieldSpecs) {
            const rawValue = card[fieldSpec.key];
            if (typeof rawValue !== types.String) {
              continue;
            }
            const cleaned = StoryReminderContext.#cleanText(CharacterCard.requestValue(rawValue));
            if (cleaned.length > settings.Zero) {
              lines.push(`${settings.ChildBulletPrefix}${fieldSpec.label}${settings.ColonSpace}${cleaned}`);
            }
          }
          const rawHiddenFeatures = typeof card.hiddenFeatures === types.String
            ? StoryReminderContext.#cleanText(CharacterCard.requestValue(card.hiddenFeatures))
            : settings.EmptyText;
          if (rawHiddenFeatures.length > settings.Zero) {
            const playerKnowsHidden =
              snapshot.playerCharacter !== null &&
              Array.isArray(card.hiddenFeaturesKnownBy) &&
              card.hiddenFeaturesKnownBy.includes(snapshot.playerCharacter.id);
            if (snapshot.includeSecrets) {
              lines.push(
                `${settings.ChildBulletPrefix}${labels.HiddenFeaturesLabel}${labels.HiddenTag}${settings.ColonSpace}${rawHiddenFeatures}`,
              );
            } else if (castRecord.isPlayer || playerKnowsHidden) {
              lines.push(
                `${settings.ChildBulletPrefix}${labels.HiddenFeaturesLabel}${settings.ColonSpace}${rawHiddenFeatures}`,
              );
            }
          }
        }

        const currentEntries = cardEntriesByCharId.get(character.id) ?? [];
        if (currentEntries.length > settings.Zero) {
          const entryTexts = currentEntries
            .map((entry) => StoryReminderContext.#cleanText(entry.text))
            .filter((text) => text.length > settings.Zero);
          if (entryTexts.length > settings.Zero) {
            lines.push(
              `${settings.ChildBulletPrefix}${labels.CardEntriesLabel}${settings.ColonSpace}${entryTexts.join(settings.PipeSeparator)}`,
            );
          }
        }

        if (snapshot.includeSecrets && typeof snapshot.store.loadBrainSummaries === types.Function) {
          const summaries = snapshot.store.loadBrainSummaries(character.id);
          if (Array.isArray(summaries) && summaries.length > settings.Zero) {
            const summaryTexts = summaries
              .map((summary) => {
                const text = StoryReminderContext.#cleanText(summary.text);
                if (text.length === settings.Zero) {
                  return settings.EmptyText;
                }
                return `${labels.TurnsRangePrefix}${summary.fromSeq}${labels.TurnsRangeDash}${summary.toSeq}${settings.ColonSpace}${text}`;
              })
              .filter((text) => text.length > settings.Zero);
            if (summaryTexts.length > settings.Zero) {
              lines.push(
                `${settings.ChildBulletPrefix}${labels.BrainSummariesLabel}${settings.ColonSpace}${summaryTexts.join(settings.PipeSeparator)}`,
              );
            }
          }
        }
      }
      coreBlocks.push(Object.freeze({ text: lines.join(settings.LineSeparator), priority: settings.Priority.Core }));
    }

    if (pickedNpcHandles.size > settings.Zero) {
      const lines = [headings.Npcs];
      for (const npcHandle of pickedNpcHandles) {
        const npc = snapshot.npcsByHandle.get(npcHandle);
        if (npc === undefined) {
          continue;
        }
        const displayName = StoryReminderContext.#cleanText(npc.name) || npc.handle || labels.UnnamedNpc;
        const observablePairs = [
          [labels.NpcRole, npc.role],
          [labels.NpcSpecies, npc.species],
          [labels.NpcGender, npc.gender],
          [labels.NpcAge, npc.age],
          [labels.NpcAppearance, npc.appearance],
          [labels.NpcDemeanor, npc.demeanor],
          [labels.NpcStatus, npc.status],
          [labels.NpcManner, npc.manner],
          [labels.NpcPresence, EncounterNpcPresence.isValid(npc.presence) ? EncounterNpcPresence.label(npc.presence) : settings.EmptyText],
        ];
        const secretPairs = snapshot.includeSecrets
          ? [
              [labels.NpcWants, npc.wants],
              [labels.NpcLimit, npc.limit],
              [
                labels.NpcDomains,
                Array.isArray(npc.knowledgeDomains) && npc.knowledgeDomains.length > settings.Zero
                  ? npc.knowledgeDomains.join(settings.CommaSpace)
                  : settings.EmptyText,
              ],
            ]
          : [];
        const details = [...observablePairs, ...secretPairs]
          .map(([fieldLabel, rawValue]) => [fieldLabel, StoryReminderContext.#cleanText(rawValue)])
          .filter(([, cleaned]) => cleaned.length > settings.Zero)
          .map(([fieldLabel, cleaned]) => `${fieldLabel}${settings.ColonSpace}${cleaned}`);
        lines.push(
          details.length > settings.Zero
            ? `${settings.BulletPrefix}${displayName}${settings.PipeSeparator}${details.join(settings.PipeSeparator)}`
            : `${settings.BulletPrefix}${displayName}`,
        );
      }
      coreBlocks.push(Object.freeze({ text: lines.join(settings.LineSeparator), priority: settings.Priority.Core }));
    }

    if (pickedSubjectIds.size > settings.Zero) {
      const activeSubjectLines = [];
      const historicalSubjectLines = [];
      /**
       * @param {object} fact
       * @returns {string}
       */
      const formatFactCategoryLabel = (fact) => {
        if (fact.category !== ScribeCategory.Settings.RelationCategory) {
          return fact.category;
        }
        let targetLabel = settings.EmptyText;
        if (typeof fact.target === types.String && fact.target.length > settings.Zero) {
          const targetSurvivorId = snapshot.scribeState !== null
            ? ScribeKnowledge.survivor(snapshot.scribeState, fact.target)
            : fact.target;
          const visibleTarget = snapshot.subjectsById.get(targetSurvivorId);
          if (visibleTarget !== undefined) {
            targetLabel = visibleTarget.subject.label;
          } else {
            const stateTarget = snapshot.scribeState?.subjects?.find((candidate) => candidate.id === targetSurvivorId);
            targetLabel = typeof stateTarget?.label === types.String ? stateTarget.label : targetSurvivorId;
          }
        } else {
          targetLabel = StoryReminderContext.#cleanText(fact.targetText);
        }
        return targetLabel.length > settings.Zero
          ? `${fact.category}${settings.RelationArrow}${targetLabel}`
          : fact.category;
      };
      for (const subjectId of pickedSubjectIds) {
        const subjectRecord = snapshot.subjectsById.get(subjectId);
        if (subjectRecord === undefined) {
          continue;
        }
        const subject = subjectRecord.subject;
        const akaSuffix = subjectRecord.visibleAliases.length > settings.Zero
          ? `${labels.AkaOpen}${subjectRecord.visibleAliases.join(settings.CommaSpace)}${settings.CloseParen}`
          : settings.EmptyText;
        const subjectActiveFacts = subjectRecord.visibleFacts.filter((wrap) => !wrap.isHistorical);
        const subjectHistoricalFacts = subjectRecord.visibleFacts.filter((wrap) => wrap.isHistorical);

        if (subjectActiveFacts.length > settings.Zero) {
          activeSubjectLines.push(`${settings.BulletPrefix}${subject.label}${akaSuffix}`);
          for (const factWrap of subjectActiveFacts) {
            const fact = factWrap.fact;
            const display = StoryReminderContext.#cleanText(CharacterCard.requestValue(ScribeCategory.displayValue(fact)));
            const citeTurn = typeof fact.cite === types.String ? snapshot.turnsById.get(fact.cite) : undefined;
            const citeTag = citeTurn !== undefined && snapshot.visibleTurnIdBySeq.has(citeTurn.seq)
              ? `${settings.Space}${settings.OpenParen}${settings.TurnPrefix}${citeTurn.seq}${settings.CloseParen}`
              : settings.EmptyText;
            const hiddenSuffix = factWrap.isHiddenTag ? labels.HiddenTag : settings.EmptyText;
            const unverifiedSuffix = factWrap.isUnverifiedTag ? labels.UnverifiedTag : settings.EmptyText;
            activeSubjectLines.push(
              `${settings.ChildBulletPrefix}${formatFactCategoryLabel(fact)}${settings.ColonSpace}${display}${citeTag}${hiddenSuffix}${unverifiedSuffix}`,
            );
          }
        }
        if (subjectHistoricalFacts.length > settings.Zero) {
          historicalSubjectLines.push(`${settings.BulletPrefix}${subject.label}`);
          for (const factWrap of subjectHistoricalFacts) {
            const fact = factWrap.fact;
            const display = StoryReminderContext.#cleanText(CharacterCard.requestValue(ScribeCategory.displayValue(fact)));
            const reasonSuffix =
              typeof factWrap.visibleEndedReason === types.String && factWrap.visibleEndedReason.trim().length > settings.Zero
                ? `${labels.EndedReasonPrefix}${factWrap.visibleEndedReason.trim()}`
                : settings.EmptyText;
            const hiddenSuffix = factWrap.isHiddenTag ? labels.HiddenTag : settings.EmptyText;
            historicalSubjectLines.push(
              `${settings.ChildBulletPrefix}${formatFactCategoryLabel(fact)}${settings.ColonSpace}${display}${settings.Space}${settings.OpenBracket}${factWrap.effectiveStatus}${settings.CloseBracket}${reasonSuffix}${hiddenSuffix}`,
            );
          }
        }
      }
      if (activeSubjectLines.length > settings.Zero) {
        coreBlocks.push(
          Object.freeze({
            text: [headings.Subjects, ...activeSubjectLines].join(settings.LineSeparator),
            priority: settings.Priority.Core,
          }),
        );
      }
      if (historicalSubjectLines.length > settings.Zero) {
        historicalBlocks.push(
          Object.freeze({
            text: [headings.HistoricalSubjects, ...historicalSubjectLines].join(settings.LineSeparator),
            priority: settings.Priority.Historical,
          }),
        );
      }
    }

    const activeItemLines = [];
    const retiredItemLines = [];
    for (const item of snapshot.items) {
      if (!pickedItemCodes.has(item.code)) {
        continue;
      }
      const holderSuffix = item.holderKind === ItemHolderKind.Place
        ? labels.PlaceSuffix
        : item.holderKind === ItemHolderKind.Storage
          ? labels.StorageSuffix
          : settings.EmptyText;
      const details = [item.quantityText, item.description]
        .map((part) => StoryReminderContext.#cleanText(part))
        .filter((part) => part.length > settings.Zero)
        .join(settings.CommaSpace);
      const hiddenSuffix = snapshot.includeSecrets && item.visibility === WorldStateVisibility.Hidden
        ? labels.HiddenTag
        : settings.EmptyText;
      const detailSegment = details.length > settings.Zero ? `${settings.PipeSeparator}${details}` : settings.EmptyText;
      const line = `${settings.BulletPrefix}${item.code}${settings.PipeSeparator}${item.name}${settings.PipeSeparator}${labels.HolderPrefix}${item.holderLabel}${holderSuffix}${detailSegment}${hiddenSuffix}`;
      if (item.status === ItemStatus.Active) {
        activeItemLines.push(line);
      } else {
        const endReason = StoryReminderContext.#cleanText(item.endReason);
        const endSuffix = endReason.length > settings.Zero ? `${labels.EndedReasonPrefix}${endReason}` : settings.EmptyText;
        retiredItemLines.push(`${line}${settings.OpenParen}${labels.RetiredTag}${settings.CloseParen}${endSuffix}`);
      }
    }
    if (activeItemLines.length > settings.Zero) {
      coreBlocks.push(
        Object.freeze({
          text: [headings.WorldStateItems, ...activeItemLines].join(settings.LineSeparator),
          priority: settings.Priority.Core,
        }),
      );
    }

    if (pickedRelationships.length > settings.Zero) {
      const relationLines = [headings.WorldStateRelationships];
      for (const relationship of pickedRelationships) {
        const hiddenRoot = snapshot.includeSecrets && relationship.visibility === WorldStateVisibility.Hidden
          ? labels.HiddenTag
          : settings.EmptyText;
        const tempText = StoryReminderContext.#cleanText(relationship.temperature);
        const tempSuffix = tempText.length > settings.Zero ? `${settings.PipeSeparator}${labels.NowLabel}${tempText}` : settings.EmptyText;
        relationLines.push(
          `${settings.BulletPrefix}${relationship.code}${settings.PipeSeparator}${relationship.fromLabel}${settings.RelationArrow}${relationship.toLabel}${settings.PipeSeparator}${labels.BondLabel}${relationship.bond}${tempSuffix}${hiddenRoot}`,
        );
        for (const facet of relationship.facets) {
          const fadedSuffix = facet.status !== RelationshipFacetStatus.Active ? labels.FadedTag : settings.EmptyText;
          const hiddenFacet = snapshot.includeSecrets && facet.visibility === WorldStateVisibility.Hidden
            ? labels.HiddenTag
            : settings.EmptyText;
          relationLines.push(
            `${settings.ChildBulletPrefix}${facet.code}${settings.PipeSeparator}${facet.kind}${settings.OpenParen}${facet.strength}${settings.CloseParen}${settings.PipeSeparator}${facet.text}${fadedSuffix}${hiddenFacet}`,
          );
        }
        for (const milestone of relationship.milestones) {
          const turnTag = Number.isInteger(milestone.turnSeq) && snapshot.visibleTurnIdBySeq.has(milestone.turnSeq)
            ? `${settings.Space}${settings.OpenParen}${settings.TurnPrefix}${milestone.turnSeq}${settings.CloseParen}`
            : settings.EmptyText;
          const hiddenMilestone = snapshot.includeSecrets && milestone.visibility === WorldStateVisibility.Hidden
            ? labels.HiddenTag
            : settings.EmptyText;
          relationLines.push(
            `${settings.ChildBulletPrefix}${milestone.code}${settings.PipeSeparator}${milestone.weight}${settings.PipeSeparator}${milestone.summary}${turnTag}${hiddenMilestone}`,
          );
        }
      }
      coreBlocks.push(Object.freeze({ text: relationLines.join(settings.LineSeparator), priority: settings.Priority.Core }));
    }

    const activePactLines = [];
    const endedPactLines = [];
    for (const pact of snapshot.pacts) {
      if (!pickedPactCodes.has(pact.code)) {
        continue;
      }
      const hiddenSuffix = snapshot.includeSecrets && pact.visibility === WorldStateVisibility.Hidden
        ? labels.HiddenTag
        : settings.EmptyText;
      const line = `${settings.BulletPrefix}${pact.code}${settings.PipeSeparator}${pact.fromLabel}${settings.PactArrow}${pact.toLabel}${settings.PipeSeparator}${pact.summary}${hiddenSuffix}`;
      if (pact.status === PactStatus.Active) {
        activePactLines.push(line);
      } else {
        const endReason = StoryReminderContext.#cleanText(pact.endReason);
        const endSuffix = endReason.length > settings.Zero ? `${labels.EndedReasonPrefix}${endReason}` : settings.EmptyText;
        endedPactLines.push(`${line}${settings.OpenParen}${labels.EndedTag}${settings.CloseParen}${endSuffix}`);
      }
    }
    if (activePactLines.length > settings.Zero) {
      coreBlocks.push(
        Object.freeze({
          text: [headings.WorldStatePacts, ...activePactLines].join(settings.LineSeparator),
          priority: settings.Priority.Core,
        }),
      );
    }
    if (retiredItemLines.length > settings.Zero || endedPactLines.length > settings.Zero) {
      historicalBlocks.push(
        Object.freeze({
          text: [headings.HistoricalWorldState, ...retiredItemLines, ...endedPactLines].join(settings.LineSeparator),
          priority: settings.Priority.Historical,
        }),
      );
    }

    const openThreadLines = [];
    const closedThreadLines = [];
    for (const threadEntry of snapshot.threads) {
      if (!pickedThreadIds.has(threadEntry.thread.id)) {
        continue;
      }
      const thread = threadEntry.thread;
      const cleanText = StoryReminderContext.#cleanText(CharacterCard.requestValue(thread.text));
      if (threadEntry.effectiveClosed === null) {
        openThreadLines.push(
          `${settings.BulletPrefix}${thread.id}${settings.PipeSeparator}${cleanText}${settings.OpenParen}${labels.OpenTag}${settings.CloseParen}`,
        );
      } else {
        const howText = StoryReminderContext.#cleanText(threadEntry.effectiveClosed.how);
        const howSuffix = howText.length > settings.Zero ? `${labels.ClosedHowPrefix}${howText}` : settings.EmptyText;
        closedThreadLines.push(
          `${settings.BulletPrefix}${thread.id}${settings.PipeSeparator}${cleanText}${settings.OpenParen}${labels.ClosedTag}${settings.CloseParen}${howSuffix}`,
        );
      }
    }
    if (openThreadLines.length > settings.Zero) {
      coreBlocks.push(
        Object.freeze({
          text: [headings.Threads, ...openThreadLines].join(settings.LineSeparator),
          priority: settings.Priority.Core,
        }),
      );
    }
    if (closedThreadLines.length > settings.Zero) {
      historicalBlocks.push(
        Object.freeze({
          text: [headings.HistoricalThreads, ...closedThreadLines].join(settings.LineSeparator),
          priority: settings.Priority.Historical,
        }),
      );
    }

    if (snapshot.includeSecrets && pickedHookCodes.size > settings.Zero) {
      const hookLines = [headings.Hooks];
      for (const hook of snapshot.hooks) {
        if (!pickedHookCodes.has(hook.code)) {
          continue;
        }
        const consequence = StoryReminderContext.#cleanText(hook.consequence);
        const consequenceSuffix = consequence.length > settings.Zero
          ? `${labels.ConsequencePrefix}${consequence}`
          : settings.EmptyText;
        hookLines.push(
          `${settings.BulletPrefix}${hook.code}${settings.PipeSeparator}${labels.StatusLabel}${HookStatus.label(hook.status)}${settings.PipeSeparator}${hook.text}${consequenceSuffix}`,
        );
      }
      coreBlocks.push(Object.freeze({ text: hookLines.join(settings.LineSeparator), priority: settings.Priority.Core }));
    }

    if (snapshot.scenes.length > settings.Zero || snapshot.nights.length > settings.Zero) {
      const timelineLines = [];
      for (const sceneRecord of snapshot.scenes) {
        const scene = sceneRecord.scene;
        const summary = sceneRecord.sanitizedSummary !== null
          ? sceneRecord.sanitizedSummary
          : StoryReminderContext.#cleanText(scene.summary);
        if (summary.length === settings.Zero) {
          continue;
        }
        const turnsLabel = `${labels.TurnsRangePrefix}${scene.firstPosition}${labels.TurnsRangeDash}${scene.lastPosition}`;
        const sceneHeading = Number.isInteger(scene.day)
          ? `${labels.DayPrefix}${scene.day}${settings.OpenParen}${turnsLabel}${settings.CloseParen}`
          : turnsLabel;
        timelineLines.push(
          `${settings.BulletPrefix}${sceneHeading}${settings.ColonSpace}${summary}`,
        );
      }
      for (const night of snapshot.nights) {
        const marker = StoryReminderContext.#cleanText(night.marker);
        if (marker.length === settings.Zero) {
          continue;
        }
        timelineLines.push(`${settings.BulletPrefix}${labels.NightPrefix}${marker}`);
      }
      if (timelineLines.length > settings.Zero) {
        historicalBlocks.push(
          Object.freeze({
            text: [headings.NightsAndScenes, ...timelineLines].join(settings.LineSeparator),
            priority: settings.Priority.Historical,
          }),
        );
      }
    }

    const searchNeedles = [];
    const seenNeedleKeys = new Set();

    /**
     * @param {string} rawPhrase
     * @param {boolean} isPrimary
     * @returns {void}
     * @throws {TypeError}
     */
    const addSearchNeedle = (rawPhrase, isPrimary) => {
      if (searchNeedles.length >= settings.MaxSearchNeedles) {
        return;
      }
      const tokens = GlossaryMatcher.tokenize(rawPhrase);
      if (tokens.length === settings.Zero) {
        return;
      }
      if (tokens.length === settings.One) {
        const single = tokens[settings.Zero];
        if (!isPrimary && (single.length < settings.MinFallbackTokenLength || settings.StopWords.has(single))) {
          return;
        }
        if (isPrimary && single.length < settings.Two) {
          return;
        }
      }
      const key = tokens.join(settings.Space);
      if (seenNeedleKeys.has(key)) {
        return;
      }
      seenNeedleKeys.add(key);
      const weight = tokens.length > settings.One
        ? settings.ScorePhrase
        : (isPrimary ? settings.ScoreSearchTerm : settings.ScoreFallbackToken);
      searchNeedles.push(Object.freeze({ tokens, weight }));
    };

    for (const term of planSearchTerms) {
      addSearchNeedle(term, true);
    }
    for (const glossaryId of pickedGlossaryIds) {
      const item = snapshot.glossaryEntries.find((candidate) => candidate.entry.id === glossaryId);
      if (item !== undefined) {
        addSearchNeedle(item.entry.term, true);
      }
    }
    for (const characterId of pickedCharacterIds) {
      const castRecord = snapshot.charactersById.get(characterId);
      if (castRecord !== undefined) {
        addSearchNeedle(castRecord.character.name, true);
        for (const alias of castRecord.visibleAliases) {
          addSearchNeedle(alias, true);
        }
      }
    }
    for (const npcHandle of pickedNpcHandles) {
      const npc = snapshot.npcsByHandle.get(npcHandle);
      if (npc !== undefined && typeof npc.name === types.String) {
        addSearchNeedle(npc.name, true);
      }
    }
    for (const subjectId of pickedSubjectIds) {
      const subjectRecord = snapshot.subjectsById.get(subjectId);
      if (subjectRecord !== undefined) {
        addSearchNeedle(subjectRecord.subject.label, true);
      }
    }
    for (const itemCode of pickedItemCodes) {
      const item = snapshot.items.find((candidate) => candidate.code === itemCode);
      if (item !== undefined) {
        addSearchNeedle(item.name, true);
      }
    }
    for (const token of haystackTokens) {
      addSearchNeedle(token, false);
    }

    const visibilityFlags = {
      includeSecrets: snapshot.includeSecrets,
      isEnsemble: snapshot.isEnsemble,
      playerCharacter: snapshot.playerCharacter,
    };
    const scoredTurns = [];
    if (searchNeedles.length > settings.Zero) {
      for (const turn of snapshot.allTranscriptTurns) {
        if (snapshot.localContextTurnIds.has(turn.id)) {
          continue;
        }
        const lines = StoryReminderContext.#formatTurnLines(turn, visibilityFlags);
        if (lines.length === settings.Zero) {
          continue;
        }
        const fullBody = lines.join(settings.LineSeparator);
        const turnTokens = GlossaryMatcher.tokenize(fullBody);
        let score = settings.Zero;
        let bestNeedleTokens = null;
        let bestNeedleWeight = settings.Zero;
        for (const needle of searchNeedles) {
          if (GlossaryMatcher.containsTokenPhrase(turnTokens, needle.tokens)) {
            score += needle.weight;
            if (needle.weight > bestNeedleWeight) {
              bestNeedleWeight = needle.weight;
              bestNeedleTokens = needle.tokens;
            }
          }
        }
        if (score === settings.Zero) {
          continue;
        }
        let bodySnippet = fullBody;
        if (fullBody.length > settings.MaxTurnSnippetLength) {
          let anchor = settings.Zero;
          if (bestNeedleTokens !== null && bestNeedleTokens.length > settings.Zero) {
            const bodyTokenSpans = [];
            for (const match of fullBody.matchAll(settings.WordTokenPattern)) {
              bodyTokenSpans.push({
                token: match[settings.Zero].toLowerCase(),
                start: match.index,
              });
            }
            const maxSpanStart = bodyTokenSpans.length - bestNeedleTokens.length;
            for (let spanIndex = settings.Zero; spanIndex <= maxSpanStart; spanIndex += settings.One) {
              let phraseMatched = true;
              for (let offset = settings.Zero; offset < bestNeedleTokens.length; offset += settings.One) {
                if (bodyTokenSpans[spanIndex + offset].token !== bestNeedleTokens[offset]) {
                  phraseMatched = false;
                  break;
                }
              }
              if (phraseMatched) {
                anchor = bodyTokenSpans[spanIndex].start;
                break;
              }
            }
          }
          let start = Math.max(settings.Zero, anchor - settings.SnippetHalfWindow);
          let end = Math.min(fullBody.length, start + settings.MaxTurnSnippetLength);
          if (end - start < settings.MaxTurnSnippetLength && start > settings.Zero) {
            start = Math.max(settings.Zero, end - settings.MaxTurnSnippetLength);
          }
          if (start > settings.Zero) {
            const nextSpace = fullBody.indexOf(settings.Space, start);
            if (nextSpace > start && nextSpace - start <= settings.SnippetSearchSlack) {
              start = nextSpace + settings.One;
            }
          }
          if (end < fullBody.length) {
            const prevSpace = fullBody.lastIndexOf(settings.Space, end);
            if (prevSpace > start && end - prevSpace <= settings.SnippetSearchSlack) {
              end = prevSpace;
            }
          }
          const prefixEllipsis = start > settings.Zero ? settings.Ellipsis : settings.EmptyText;
          const suffixEllipsis = end < fullBody.length ? settings.Ellipsis : settings.EmptyText;
          bodySnippet = `${prefixEllipsis}${fullBody.slice(start, end).trim()}${suffixEllipsis}`;
        }
        const flashbackPrefix = typeof turn.flashbackId === types.String && turn.flashbackId.length > settings.Zero
          ? labels.FlashbackPrefix
          : settings.EmptyText;
        scoredTurns.push(
          Object.freeze({
            seq: turn.seq,
            turnId: turn.id,
            score,
            text: `${settings.TurnHeaderOpen}${turn.seq}${settings.TurnHeaderClose}${flashbackPrefix}${bodySnippet}`,
          }),
        );
      }
    }

    scoredTurns.sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }
      return right.seq - left.seq;
    });
    const topTurns = scoredTurns
      .slice(settings.Zero, settings.MaxMatchedTurns)
      .sort((left, right) => left.seq - right.seq);

    return Object.freeze({
      localContextLines: snapshot.localContextLines,
      retrievedLoreBlocks: Object.freeze([...coreBlocks, ...historicalBlocks]),
      matchedTurnEntries: Object.freeze(topTurns),
    });
  }

  static {
    Object.freeze(this);
  }
}
