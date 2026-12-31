import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { EncounterNpcRoster } from '../engine/EncounterNpcRoster.mjs';
import { RequestBudget } from '../engine/RequestBudget.mjs';
import { StorySlice } from '../engine/StorySlice.mjs';
import { WorldStateSlice } from '../engine/WorldStateSlice.mjs';
import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { OpenRouterClient } from '../openrouter/OpenRouterClient.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLog } from '../openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { FindingKind } from '../store/enums/FindingKind.mjs';
import { FindingStatus } from '../store/enums/FindingStatus.mjs';
import { ItemHolderKind } from '../store/enums/ItemHolderKind.mjs';
import { ReasoningEffort } from '../store/enums/ReasoningEffort.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { RelationshipFacetStatus } from '../store/enums/RelationshipFacetStatus.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';
import { ScribeAnalyzer } from './ScribeAnalyzer.mjs';
import { ScribeAnswer } from './ScribeAnswer.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeIntakeAdapter } from './ScribeIntakeAdapter.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeLogCore } from './ScribeLogCore.mjs';
import { ScribeReplay } from './ScribeReplay.mjs';
import { ScribeText } from './ScribeText.mjs';

export class PedantService {
  static #PromptFormatLine = 'Answer with these three blocks, each starting with its === line. Leave a block out if it has nothing. Write nothing else.';

  static #ScratchpadFormatLine = 'First write a <check>...</check> block (at most 5 short lines). On each line, verify the candidate has the same subject and states a mutually exclusive impossibility (or an unshared leak / true misspelling), and end the line with KEEP or DROP. Then emit ONLY rows marked KEEP using these three blocks, each starting with its === line, or reply (none) if every line is DROP or nothing applies. Leave empty blocks out. Write nothing else outside <check> and the === blocks.';

  static Prompt = Object.freeze([
    'You are the Pedant: a proofreader for an ongoing adult fiction roleplay between consenting adult characters. You never write story.',
    'You receive PLAYER CHARACTER, a LEDGER of facts with their IDs, what speakers DO NOT KNOW, RECENT MESSAGES, messages SINCE THE BOOK WAS LAST READ, the storyteller’s REPLY, and the book’s subject roster with IDs, kinds and aliases.',
    'Find contradictions, leaks and misspelled names in the REPLY.',
    '',
    PedantService.#PromptFormatLine,
    '',
    '=== CONTRADICTIONS',
    'F12 | Label | category | the words of the reply that say otherwise',
    '=== LEAKS',
    'F7 | Label of the speaker | the words of theirs that show they know it',
    '=== MISSPELLINGS',
    'spelling used in the reply | intended subject ID',
    '',
    'Rules.',
    "1. A contradiction is a mutually exclusive factual impossibility in the REPLY, about the LEDGER fact's own subject, that cannot be true together with that fact: another age, species, number, colour, name, impossible place, or mutually exclusive description. Give the fact's id, its subject's label and its category exactly as the LEDGER shows them, and copy ONLY exact contiguous words directly from the REPLY that state the opposing value. Never write \"X\" vs \"Y\" comparisons, never copy placeholder text, never quote the player's message, and never echo the LEDGER text back as a quote. Never report a restricted ((hidden), (scene-only), or (domain: ...)) fact or a passing condition as contradicted.",
    '2. Echoing or restating the LEDGER fact is not a contradiction. More detail about the same thing is not a contradiction. Less detail is not a contradiction. The same thing in other words is not a contradiction. Normal scene progression or something the story has plainly changed (unshackling, standing up, moving, changing posture or mood, a promotion, a wound), in the REPLY or in the messages since the book was last read, is not a contradiction.',
    'Contradiction examples (NOT contradictions — leave out):',
    '- Added detail or hyperbole: LEDGER "Alden | belonging | a broadsword in a worn scabbard" vs REPLY "forty pounds of broadsword leans on it" -> NOT a contradiction.',
    '- Restatement or spelling variant: LEDGER "Mirelle | hair | collar-length dark ash-blonde hair" vs REPLY "ash-blond sellsword" -> NOT a contradiction.',
    '- Different subject or pronoun: LEDGER "Mirelle | belonging | a broadsword in a worn scabbard" vs REPLY "empty scabbard slapping against his wet knee" (another person) -> NOT a contradiction.',
    '- Generic, hypothetical, or rhetorical line: LEDGER "The Marsh Hound | status | dead" vs REPLY "impale a charging rift-beast", or LEDGER "Alden | background | an instructor gave up on him" vs REPLY "who spent ten winters teaching you" -> NOT a contradiction.',
    '- Unrelated action vs behavioral habit: LEDGER "Isolde | trait | refuses to sleep inside stone walls" vs REPLY "walked to the hearth and crouched by the stone coping" -> NOT a contradiction.',
    'True contradiction (report):',
    '- LEDGER "F12 | Alden | eyes | dark brown eyes" vs REPLY "his pale green eyes narrowed" -> F12 | Alden | eyes | pale green eyes',
    "3. A leak is a line spoken by a speaker that states or uses a fact listed for that speaker under DOES NOT KNOW. Copy the few words of that speaker's own line that show it, exactly as the REPLY has them. What the narrator says, or what another character says or thinks, is not that speaker's leak.",
    '4. It is not a leak if the speaker was told or shown the fact earlier in the REPLY, or anywhere in the messages since the book was last read.',
    '5. Report only what the REPLY itself shows. Never guess. When in doubt, leave it out.',
    '6. Judge from context whether a name in the REPLY is a misspelling of a known subject. The written spelling must appear verbatim in the REPLY, must NOT already appear as any subject name or alias in SUBJECT ROSTER or as an established name in SCENE ENCOUNTER NPCS, and must map to the roster ID of the subject whose name was actually misspelled—never the speaker addressing them. Give the written name and intended roster ID, one pair per line.',
    ...ContentGuidance.logicLines(),
  ]).join('\n');

  static PromptWithScratchpad = PedantService.Prompt.replace(
    PedantService.#PromptFormatLine,
    PedantService.#ScratchpadFormatLine,
  );

  static Settings = Object.freeze({
    MaxRecentMessages: 20,
    MinRecentMessages: 2,
    RecentMessagesMaxChars: 8000,
    FallbackSinceChars: 20000,
    MaxOutputTokens: 1500,
    MaxReasoningHeadroom: 4000,
    ScratchpadReasoningEfforts: ReasoningEffort.AllValues,
    MentionWindowPrecedingMessages: 3,
    MentionMinPhraseLength: 2,
    MentionMinTokenLength: 4,
    FuzzyMentionMinLength: 5,
    FuzzyMentionMaxDistance: 1,
    AlwaysIncludedPublicCategories: Object.freeze(new Set([
      'kind',
      'age',
      'eyes',
      'hair',
      'build',
      'skin',
      'status',
      'location',
      'role',
      'appearance',
      'aka',
      'title',
      'rule',
      'belonging',
      'relation',
    ])),
    ExcludedPublicContradictionCategories: Object.freeze(new Set(['trait'])),
    CapitalizedTokenPattern: /\p{Lu}[\p{L}\p{N}'’-]*/gu,
    MentionStopTokens: Object.freeze([
      'lord', 'lady', 'captain', 'master', 'mistress', 'high', 'archmage', 'marshal',
      'warden', 'knight', 'princess', 'prince', 'king', 'queen', 'duke', 'duchess',
      'baron', 'sir', 'dame', 'elder', 'steward', 'factor', 'house', 'order', 'guild',
      'clan', 'from', 'with', 'that', 'this', 'into', 'over', 'under', 'near', 'back',
      'here', 'there', 'sergeant', 'corporal', 'lieutenant', 'general', 'guard', 'guards',
      'watchman', 'officer', 'chief', 'doctor', 'brother', 'sister', 'father', 'mother',
      'old', 'young',
    ]),
    MisspellingMinLength: 3,
    KnownNameMaxTokenCount: 4,
    MisspellingMaxDistanceCap: 3,
    MisspellingDistanceRatio: 0.3,
    OuterQuotePairs: Object.freeze([
      Object.freeze(['"', '"']),
      Object.freeze(["'", "'"]),
      Object.freeze(['\u201c', '\u201d']),
      Object.freeze(['\u2018', '\u2019']),
    ]),
    EmptyText: '',
    Space: ' ',
    Zero: 0,
    One: 1,
    MinQuoteWrapLength: 2,
    PossessiveSuffixPattern: /'s$/u,
    TrailingPluralPossessivePattern: /s'$/u,
    TokenSplitPattern: /[\s-]+/u,
    NegationWords: Object.freeze(['not', 'never', 'no', 'without']),
    SingleCloseQuotes: Object.freeze(["'", '\u2019']),
    InWordApostrophePattern: /(?<=[\p{L}\p{N}])['\u2019](?=[\p{L}\p{N}])/gu,
    ReplyApostrophePattern: /[’‘ʼ]/gu,
    RegexEscapePattern: /[.*+?^${}()|[\]\\]/gu,
    RegexEscapeReplacement: '\\$&',
    WordBoundaryPrefix: '(?<![\\p{L}\\p{M}\\p{N}])',
    WordBoundarySuffix: '(?![\\p{L}\\p{M}\\p{N}])',
    WordBoundaryFlags: 'u',
    Heading: Object.freeze({
      Player: 'PLAYER CHARACTER:',
      Roster: 'SUBJECT ROSTER:',
      SceneEncounterNpcs: 'SCENE ENCOUNTER NPCS:',
      Ledger: 'LEDGER:',
      Unknown: 'DOES NOT KNOW:',
      Recent: 'RECENT MESSAGES:',
      Since: 'SINCE THE BOOK WAS LAST READ:',
      ReplyOpen: 'REPLY (#',
      ReplyClose: '):',
    }),
    RepairLines: Object.freeze([
      'Your previous response did not follow the required pipe-delimited block format.',
      'Re-output strictly using === CONTRADICTIONS, === LEAKS, and === MISSPELLINGS blocks with pipe-separated rows.',
      'If there are no findings, reply with (none) only. Do not include prose explanations.',
    ]),
  });

  static #Parse = Object.freeze({
    StringType: 'string',
    EmptyText: '',
    NowJoiner: ' | now: ',
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    Pipe: '|',
    PipeJoin: ' | ',
    BlockContradictions: 'CONTRADICTIONS',
    BlockLeaks: 'LEAKS',
    BlockMisspellings: 'MISSPELLINGS',
    FindingBlocks: Object.freeze(['CONTRADICTIONS', 'LEAKS', 'MISSPELLINGS']),
    IgnoredBlocks: Object.freeze(['SITUATION', 'NOW']),
    BlockAliases: Object.freeze({ MISSPELLING: 'MISSPELLINGS' }),
    FormatControlPattern: /\p{Cf}/gu,
    NonLetterPattern: /[^\p{L}]/gu,
    EdgePipePattern: /^\|\s*|\s*\|$/gu,
    FactIdDecorPattern: /[`\[\]*_]|:+(?=[`\[\]*_]*$)/gu,
    OuterMarkdownPattern: /^(\*\*|\*|_|`)([\s\S]*)\1$/u,
    BoldReplacement: '$1',
    MarkdownInnerReplacement: '$2',
    ExplicitNonePattern: /^(?:none|\(none\)|<none\s*\/>|no\s+(?:findings|issues(?:\s+found)?|contradictions|leaks|misspellings|errors|problems)(?:\s+found)?|nothing\s+to\s+report)\.?$/iu,
    FactNumberPattern: /^(RF|RM|F|I|R|P)0*(\d+)$/iu,
    CandidateNumberPattern: /^N\s*0*([1-9]\d*)$/iu,
    CheckBlockPattern: /<check\b[^>]*>[\s\S]*?<\/check>/giu,
    InvalidTextMessage: 'text must be a string.',
  });

  #store;
  #client;
  #scribeService;
  #modelProvider;
  #modelCatalog;

  static #Messages = Object.freeze({
    InvalidCampaignId: 'campaignId must be a non-empty string.',
    ToldKindError: 'Told resolution is only valid for secret leak findings.',
    CombineTwoFactsFragment: 'combine two facts',
    MissingRelationTargetError: 'Cannot file relation ruling without a target subject.',
    MissingPinEntryPrefix: 'Cannot locate Pin entry for fact ',
    WorldStateStoreRequired: 'WorldStateStore is required to resolve structured world-state findings.',
    StructuredSpeakerRequired: 'Cannot apply Told resolution without finding speaker identity.',
    StructuredTargetNotFoundPrefix: 'World state record not found: ',
    TurnNotFoundPrefix: 'Turn not found: ',
  });

  static #Defaults = Object.freeze({
    RoleSystem: 'system',
    RoleUser: 'user',
    StringType: 'string',
    ObjectType: 'object',
    FunctionType: 'function',
    Two: 2,
    HiddenSuffix: ' (hidden)',
    SceneSuffix: ' (scene-only)',
    DomainSuffixPrefix: ' (domain: ',
    DomainSuffixClose: ')',
    CommaSpace: ', ',
    Colon: ':',
    ColonSpace: ': ',
    SemicolonSpace: '; ',
    Pipe: '|',
    HolderPrefix: 'holder: ',
    PlaceHolderTag: ' (place)',
    StorageHolderTag: ' (storage)',
    RelationArrow: ' -> ',
    PactArrow: ' <-> ',
    ItemCategory: 'item',
    RelationshipCategory: 'relationship',
    RelationshipFacetCategory: 'relationship_facet',
    RelationshipMilestoneCategory: 'relationship_milestone',
    PactCategory: 'pact',
    OpenParen: ' (',
    CloseParen: ')',
    FacetDash: ' — ',
    MilestoneTurnPrefix: ', Turn #',
    RetiredItemPrefix: '(NO LONGER PRESENT — ',
    RetiredPactPrefix: '(NO LONGER ACTIVE — ',
    RetiredClose: ')',
  });

  /**
   * @param {object} fact
   * @returns {Readonly<{hidden: boolean, scope: string, domains?: string[]}>}
   */
  static #factScopeFields(fact) {
    const scope = fact.scope ?? (fact.hidden ? ScribeAnswer.Scope.Hidden : ScribeAnswer.Scope.Public);
    const domains =
      scope === ScribeAnswer.Scope.Domain && Array.isArray(fact.domains) ? [...fact.domains] : [];
    return Object.freeze({
      hidden: Boolean(fact.hidden),
      scope,
      ...(domains.length > PedantService.Settings.Zero ? { domains } : {}),
    });
  }

  /**
   * @param {{nonExplicit?: boolean, includeScratchpad?: boolean}} [options]
   * @returns {string}
   * @throws {TypeError}
   */
  static buildSystemPrompt({ nonExplicit = false, includeScratchpad = false } = {}) {
    return ContentGuidance.withLogicRetry(
      includeScratchpad ? PedantService.PromptWithScratchpad : PedantService.Prompt,
      nonExplicit,
    );
  }

  /**
   * @param {{store: object, client?: object | null, scribeService: object, modelProvider?: ((context: {stage: string, campaignId: string}) => string | Promise<string>) | null, modelCatalog?: {contextLength: (modelId: string) => number | null} | null}} options
   * @throws {TypeError}
   */
  constructor({ store, client = null, scribeService, modelProvider = null, modelCatalog = null } = {}) {
    if (store === null || typeof store !== 'object') {
      throw new TypeError('store must be a valid StoryStore instance.');
    }
    if (client !== null && (typeof client !== 'object' || typeof client.complete !== 'function')) {
      throw new TypeError('client must be null or an OpenRouterClient with complete().');
    }
    if (scribeService === null || typeof scribeService !== 'object' || typeof scribeService.loadState !== 'function') {
      throw new TypeError('scribeService must be a valid ScribeService instance.');
    }
    if (modelProvider !== null && typeof modelProvider !== 'function') {
      throw new TypeError('modelProvider must be null or a function.');
    }
    if (modelCatalog !== null && (typeof modelCatalog !== 'object' || typeof modelCatalog.contextLength !== 'function')) {
      throw new TypeError('modelCatalog must be null or an object with contextLength().');
    }
    this.#store = store;
    this.#client = client;
    this.#scribeService = scribeService;
    this.#modelProvider = modelProvider;
    this.#modelCatalog = modelCatalog;
  }

  /**
   * @param {string} haystackWords
   * @param {string} needleWords
   * @returns {boolean}
   */
  static #containsWordSequence(haystackWords, needleWords) {
    const settings = PedantService.Settings;
    return (
      needleWords.length > settings.Zero &&
      `${settings.Space}${haystackWords}${settings.Space}`.includes(
        `${settings.Space}${needleWords}${settings.Space}`,
      )
    );
  }

  /**
   * @param {object} fact
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #isPassingFact(fact) {
    const parsed = ScribeCategory.parse(fact.category);
    return parsed !== null && parsed.kind === ScribeCategory.Kind.Passing;
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static #stripOuterQuotes(text) {
    const settings = PedantService.Settings;
    let current = text.trim();
    while (current.length >= settings.MinQuoteWrapLength) {
      let unwrapped = false;
      for (const [openQuote, closeQuote] of settings.OuterQuotePairs) {
        if (current.startsWith(openQuote) && current.endsWith(closeQuote)) {
          const inner = current.slice(settings.One, -settings.One);
          const checkTarget = settings.SingleCloseQuotes.includes(closeQuote)
            ? inner.replace(settings.InWordApostrophePattern, settings.EmptyText)
            : inner;
          if (!checkTarget.includes(closeQuote)) {
            current = inner.trim();
            unwrapped = true;
            break;
          }
        }
      }
      if (!unwrapped) {
        break;
      }
    }
    return current;
  }

  /**
   * @param {Set<string>} knownNames
   * @param {unknown} rawName
   * @param {ReadonlySet<string>} stopTokenSet
   * @param {boolean} includeTokens
   * @returns {void}
   */
  static #addKnownName(knownNames, rawName, stopTokenSet, includeTokens) {
    const settings = PedantService.Settings;
    const defaults = PedantService.#Defaults;
    if (typeof rawName !== defaults.StringType) {
      return;
    }
    const normalized = ScribeText.normaliseName(rawName);
    if (normalized.length === settings.Zero) {
      return;
    }
    knownNames.add(normalized);
    if (includeTokens) {
      const stripped = ScribeText.normaliseName(ScribeLogCore.name(rawName));
      const tokens = stripped
        .split(settings.TokenSplitPattern)
        .filter((token) => token.length > settings.Zero);
      if (tokens.length > settings.Zero && tokens.length <= settings.KnownNameMaxTokenCount) {
        for (const token of tokens) {
          if (token.length >= settings.MisspellingMinLength && !stopTokenSet.has(token)) {
            knownNames.add(token);
          }
        }
      }
    }
  }

  /**
   * @param {object} turn
   * @param {string | null} playerCharacterId
   * @param {string | null} playerName
   * @returns {object}
   * @throws {Error}
   */
  static #messageForTurn(turn, playerCharacterId, playerName) {
    return ScribeIntakeAdapter.fromTurns([turn], { playerCharacterId, playerName })
      .messages[PedantService.Settings.Zero];
  }

  /**
   * @param {object} message
   * @param {string} text
   * @param {{wordsOnly?: boolean}} [options]
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #appearsInReply(message, text, { wordsOnly = false } = {}) {
    const settings = PedantService.Settings;
    if (text.length === settings.Zero) {
      return false;
    }
    if (wordsOnly) {
      const [normalizedTarget, ...normalizedBlocks] = [text, ...message.blocks.map((block) => block.text)].map(
        (segment) => {
          return segment
            .normalize(ScribeText.Settings.NormalForm)
            .replace(settings.ReplyApostrophePattern, ScribeText.Settings.PlainApostrophe)
            .replace(ScribeText.Settings.Whitespace, settings.Space)
            .trim()
            .toLowerCase();
        },
      );
      if (normalizedTarget.length === settings.Zero) {
        return false;
      }
      const escapedTarget = normalizedTarget.replace(settings.RegexEscapePattern, settings.RegexEscapeReplacement);
      const wordBoundaryRegex = new RegExp(
        `${settings.WordBoundaryPrefix}${escapedTarget}${settings.WordBoundarySuffix}`,
        settings.WordBoundaryFlags,
      );
      return normalizedBlocks.some((blockText) => wordBoundaryRegex.test(blockText));
    }
    const targetWords = ScribeText.words(text).join(settings.Space);
    for (const block of message.blocks) {
      const blockWords = ScribeText.words(block.text).join(settings.Space);
      if (PedantService.#containsWordSequence(blockWords, targetWords)) {
        return true;
      }
    }
    return false;
  }

  /**
   * @param {string} cleanedSaid
   * @param {string} quoteWords
   * @param {ReadonlyArray<unknown>} candidateTexts
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #isBookEcho(cleanedSaid, quoteWords, candidateTexts) {
    const settings = PedantService.Settings;
    const defaults = PedantService.#Defaults;
    for (const candidate of candidateTexts) {
      if (typeof candidate !== defaults.StringType || candidate.trim().length === settings.Zero) {
        continue;
      }
      if (ScribeCategory.same(cleanedSaid, candidate)) {
        return true;
      }
      const bookWords = ScribeText.words(candidate).join(settings.Space);
      const bookHasNegation = settings.NegationWords.some((negation) => {
        return PedantService.#containsWordSequence(bookWords, negation);
      });
      if (!bookHasNegation && PedantService.#containsWordSequence(bookWords, quoteWords)) {
        return true;
      }
    }
    return false;
  }

  /**
   * @param {object} message
   * @param {object} speakerEntry
   * @param {string} claimWords
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #speakerBeatMatchesLeak(message, speakerEntry, claimWords) {
    const settings = PedantService.Settings;
    const defaults = PedantService.#Defaults;
    const claimWordsNormalized = ScribeText.words(claimWords).join(settings.Space);
    const speakerNames = [
      speakerEntry.speakerLabel,
      speakerEntry.speakerRef,
      speakerEntry.subject?.label,
      speakerEntry.subject?.name,
      ...(Array.isArray(speakerEntry.subject?.aka) ? speakerEntry.subject.aka : []),
      speakerEntry.npc?.name,
      speakerEntry.npc?.handle,
      speakerEntry.character?.name,
      ...(Array.isArray(speakerEntry.character?.aliases) ? speakerEntry.character.aliases : []),
    ].filter((name) => typeof name === defaults.StringType && name.trim().length > settings.Zero);

    return message.blocks.some((block) => {
      if (block.role !== ScribeIntakeAdapter.Role.Character) {
        return false;
      }
      const belongsToSpeaker =
        speakerEntry.character !== null && block.characterId !== null
          ? block.characterId === speakerEntry.character.id
          : speakerNames.some(
              (name) => ScribeText.normaliseName(name) === ScribeText.normaliseName(block.speaker),
            );
      if (!belongsToSpeaker) {
        return false;
      }
      if (block.text.includes(claimWords)) {
        return true;
      }
      const blockWordsNormalized = ScribeText.words(block.text).join(settings.Space);
      return PedantService.#containsWordSequence(blockWordsNormalized, claimWordsNormalized);
    });
  }

  /**
   * @param {string} text
   * @returns {Readonly<{contradictions: readonly object[], leaks: readonly object[], misspellings: readonly object[], hasValidBlock: boolean, isExplicitNone: boolean, unrecognizedContentLines: number}>}
   * @throws {TypeError}
   */
  static parseReply(text) {
    const parse = PedantService.#Parse;
    if (typeof text !== parse.StringType) {
      throw new TypeError(parse.InvalidTextMessage);
    }
    const parsedContradictions = [];
    const parsedLeaks = [];
    const parsedMisspellings = [];
    const strippedText = text.replace(parse.CheckBlockPattern, parse.EmptyText);
    const hadScratchpad = strippedText !== text;
    let activeBlock = null;
    let hasValidBlock = false;
    let unrecognizedContentLines = parse.Zero;
    let explicitNoneLines = parse.Zero;
    let sawIgnoredBlock = false;

    for (const rawLine of strippedText.split(ScribeAnswer.Settings.LineBreak)) {
      const cleanedLine = rawLine
        .replace(parse.FormatControlPattern, parse.EmptyText)
        .trim()
        .replace(ScribeAnswer.Settings.ListMarkers, parse.EmptyText)
        .replace(ScribeAnswer.Settings.Bold, parse.BoldReplacement)
        .replace(ScribeAnswer.Settings.ListMarkers, parse.EmptyText)
        .trim();
      if (cleanedLine === parse.EmptyText || ScribeAnswer.Settings.Fence.test(cleanedLine)) {
        continue;
      }
      const letters = cleanedLine.replace(parse.NonLetterPattern, parse.EmptyText).toUpperCase();
      const heading = parse.BlockAliases[letters] ?? letters;
      if (parse.FindingBlocks.includes(heading)) {
        activeBlock = heading;
        hasValidBlock = true;
        continue;
      }
      if (parse.IgnoredBlocks.includes(heading)) {
        activeBlock = heading;
        sawIgnoredBlock = true;
        continue;
      }

      let strippedLine = cleanedLine;
      while (parse.OuterMarkdownPattern.test(strippedLine)) {
        strippedLine = strippedLine.replace(parse.OuterMarkdownPattern, parse.MarkdownInnerReplacement).trim();
      }
      const unedged = cleanedLine.replace(parse.EdgePipePattern, parse.EmptyText);
      const isNoneLine = parse.ExplicitNonePattern.test(unedged)
        || parse.ExplicitNonePattern.test(cleanedLine)
        || parse.ExplicitNonePattern.test(strippedLine);

      if (activeBlock === null) {
        if (isNoneLine) {
          explicitNoneLines += parse.One;
        } else {
          unrecognizedContentLines += parse.One;
        }
        continue;
      }
      if (parse.IgnoredBlocks.includes(activeBlock)) {
        continue;
      }
      if (isNoneLine) {
        continue;
      }
      if (activeBlock === parse.BlockMisspellings) {
        const names = unedged.split(parse.Pipe).map((field) => field.trim());
        if (
          names.length === parse.Two &&
          names.every(Boolean) &&
          !names.every((field) => parse.CandidateNumberPattern.test(field))
        ) {
          parsedMisspellings.push(Object.freeze({ written: names[parse.Zero], intended: names[parse.One] }));
        } else {
          unrecognizedContentLines += parse.One;
        }
        continue;
      }
      const fields = unedged.split(parse.Pipe).map((field) => field.trim());
      const factIdToken = fields[parse.Zero].replace(parse.FactIdDecorPattern, parse.EmptyText).trim();
      const factMatch = factIdToken.match(parse.FactNumberPattern);
      if (factMatch === null) {
        unrecognizedContentLines += parse.One;
        continue;
      }
      const factId = `${factMatch[parse.One].toUpperCase()}${factMatch[parse.Two]}`;
      if (activeBlock === parse.BlockContradictions && fields.length >= parse.Four) {
        const said = fields.slice(parse.Three).join(parse.PipeJoin).trim();
        if (said.length === parse.Zero) {
          unrecognizedContentLines += parse.One;
          continue;
        }
        parsedContradictions.push(Object.freeze({
          fact: factId,
          label: fields[parse.One],
          category: fields[parse.Two],
          said,
        }));
      } else if (activeBlock === parse.BlockLeaks && fields.length >= parse.Three) {
        const words = fields.slice(parse.Two).join(parse.PipeJoin).trim();
        if (words.length === parse.Zero) {
          unrecognizedContentLines += parse.One;
          continue;
        }
        parsedLeaks.push(Object.freeze({
          fact: factId,
          speaker: fields[parse.One],
          words,
        }));
      } else {
        unrecognizedContentLines += parse.One;
      }
    }

    const hasScratchpadOnly = hadScratchpad && strippedText.trim().length === parse.Zero;
    if (hasScratchpadOnly) {
      unrecognizedContentLines = Math.max(unrecognizedContentLines, parse.One);
    }
    const isExplicitNone = hasScratchpadOnly
      ? false
      : ((!hadScratchpad && text.trim().length === parse.Zero)
        || (!hasValidBlock && !sawIgnoredBlock && explicitNoneLines > parse.Zero && unrecognizedContentLines === parse.Zero));

    return Object.freeze({
      contradictions: Object.freeze(parsedContradictions),
      leaks: Object.freeze(parsedLeaks),
      misspellings: Object.freeze(parsedMisspellings),
      hasValidBlock,
      isExplicitNone,
      unrecognizedContentLines,
    });
  }

  /**
   * @returns {boolean}
   */
  usesCustomModelProvider() {
    return this.#modelProvider !== null;
  }

  /**
   * @param {object} state
   * @param {object} fact
   * @returns {boolean}
   */
  isRestricted(state, fact) {
    return ScribeKnowledge.audience(state, fact) !== ScribeKnowledge.Everyone;
  }

  /**
   * @param {{campaignId: string, turn: object, beats?: ReadonlyArray<object> | null, signal?: AbortSignal | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null}} [options]
   * @returns {Promise<Array<object>>}
   * @throws {TypeError | RangeError | Error}
   */
  async checkTurn({ campaignId, turn, beats = null, signal = null, logContext = null } = {}) {
    if (typeof campaignId !== 'string' || campaignId.trim().length === 0) {
      throw new RangeError('campaignId must be a non-empty string.');
    }
    if (turn === null || typeof turn !== 'object' || typeof turn.id !== 'string') {
      throw new TypeError('turn must be a valid turn object.');
    }
    if (beats !== null && !Array.isArray(beats)) {
      throw new TypeError('beats must be null or an array.');
    }
    AbortError.requireSignal(signal);
    const resolvedLogContext = ReplyLog.mergeContext(logContext, ReplyLogAction.PedantCheck);

    const turnWithBeats = beats !== null ? { ...turn, beats } : turn;
    if (
      turnWithBeats.role === TurnRole.User ||
      (
        typeof turnWithBeats.flashbackId === PedantService.#Defaults.StringType &&
        turnWithBeats.flashbackId.trim().length > PedantService.Settings.Zero
      )
    ) {
      return [];
    }

    const loaded = this.#scribeService.loadState(campaignId);
    const { log, state, turns, messages, player } = loaded;
    const defaults = PedantService.#Defaults;
    const hasWorldState =
      this.#store.worldState !== null &&
      this.#store.worldState !== undefined &&
      typeof this.#store.worldState === defaults.ObjectType &&
      typeof this.#store.worldState.hasAnyRecords === defaults.FunctionType &&
      this.#store.worldState.hasAnyRecords(campaignId);
    if (state.subjects.length === 0 && state.facts.length === 0 && !hasWorldState) {
      return [];
    }

    if (this.#client === null) {
      throw new Error('OpenRouterClient is required for PedantService.checkTurn().');
    }
    const pedantSlot = CampaignModelSettings.Settings.SlotNames.Pedant;
    const rawModel = this.#modelProvider !== null
      ? await this.#modelProvider({ stage: SpendStage.Pedant, campaignId })
      : CampaignModelSettings.resolveForCampaign(this.#store, campaignId).models[pedantSlot];
    if (typeof rawModel !== 'string' || rawModel.trim().length === 0) {
      throw new Error('Pedant model is not configured.');
    }
    const model = rawModel.trim();

    const settings = PedantService.Settings;
    const campaign = this.#store.getCampaign(campaignId);
    const allCharacters = this.#scribeService.listAllCharacters(campaignId);
    const charactersById = new Map(allCharacters.map((character) => [character.id, character]));
    const allEncounterNpcs = typeof this.#store.listAllEncounterNpcs === defaults.FunctionType
      ? this.#store.listAllEncounterNpcs(campaignId)
      : [];
    const storedMessage = messages.find((item) => item.id === turnWithBeats.id) ?? null;

    let message;
    if (beats !== null) {
      const hydratedTurn = {
        ...turnWithBeats,
        ...(
          (turnWithBeats.sceneNumber === undefined || turnWithBeats.sceneNumber === null) &&
          storedMessage !== null &&
          Number.isInteger(storedMessage.sceneNumber)
            ? { sceneNumber: storedMessage.sceneNumber }
            : {}
        ),
        ...(
          (turnWithBeats.sceneStateAfter === undefined || turnWithBeats.sceneStateAfter === null) &&
          storedMessage !== null
            ? { sceneStateAfter: storedMessage.sceneStateAfter ?? null }
            : {}
        ),
      };
      message = PedantService.#messageForTurn(hydratedTurn, campaign?.playerCharacterId ?? null, player);
    } else {
      message = storedMessage;
      if (message === null) {
        message = PedantService.#messageForTurn(turnWithBeats, campaign?.playerCharacterId ?? null, player);
      }
    }

    const speakers = [];
    const seenSpeakerKeys = new Set();
    const seenSpeakerSubjects = new Set();
    for (const block of message.blocks) {
      if (block.role !== ScribeIntakeAdapter.Role.Character) {
        continue;
      }
      if (campaign?.playerCharacterId && block.characterId === campaign.playerCharacterId) {
        continue;
      }
      const speakerNorm = ScribeText.normaliseName(block.speaker);
      let character = block.characterId ? charactersById.get(block.characterId) ?? null : null;
      if (character === null) {
        character = allCharacters.find((candidate) => {
          if (candidate.isPlayer) {
            return false;
          }
          const names = [candidate.name, ...(candidate.aliases ?? [])];
          return names.some((name) => ScribeText.normaliseName(name) === speakerNorm);
        }) ?? null;
      }
      let matchedNpc = null;
      if (character === null) {
        matchedNpc = allEncounterNpcs.find((candidateNpc) => {
          if (candidateNpc === null || typeof candidateNpc !== defaults.ObjectType) {
            return false;
          }
          const handle = typeof candidateNpc.handle === defaults.StringType ? candidateNpc.handle.trim() : settings.EmptyText;
          const npcName = typeof candidateNpc.name === defaults.StringType ? candidateNpc.name.trim() : settings.EmptyText;
          return (
            (handle.length > settings.Zero && ScribeText.normaliseName(handle) === speakerNorm) ||
            (npcName.length > settings.Zero && ScribeText.normaliseName(npcName) === speakerNorm)
          );
        }) ?? null;
      }

      let subject = null;
      let hasRealSubject = false;
      if (character !== null && typeof character.scribeSubjectId === defaults.StringType && character.scribeSubjectId.trim().length > settings.Zero) {
        const survivorId = ScribeKnowledge.survivor(state, character.scribeSubjectId.trim());
        const existingSubject = state.subjects.find((item) => item.id === survivorId && item.mergedInto === null);
        hasRealSubject = existingSubject !== undefined;
        subject = existingSubject ?? {
          id: survivorId,
          label: character.name,
          name: character.name,
          kind: ScribeCategory.SubjectKinds.Character,
          aka: character.aliases ?? [],
          mergedInto: null,
        };
      }
      if (subject === null) {
        const foundSubject = this.#findSubject(state, block.speaker)
          ?? (matchedNpc !== null && typeof matchedNpc.name === defaults.StringType ? this.#findSubject(state, matchedNpc.name) : null);
        if (foundSubject !== null) {
          subject = foundSubject;
          hasRealSubject = true;
        }
      }
      if (subject === null && character !== null) {
        subject = {
          id: character.id,
          label: character.name,
          name: character.name,
          kind: ScribeCategory.SubjectKinds.Character,
          aka: character.aliases ?? [],
          mergedInto: null,
        };
      }
      if (subject === null && matchedNpc !== null) {
        const npcLabel = typeof matchedNpc.name === defaults.StringType && matchedNpc.name.trim().length > settings.Zero
          ? matchedNpc.name.trim()
          : matchedNpc.handle.trim();
        subject = {
          id: matchedNpc.handle.trim(),
          label: npcLabel,
          name: npcLabel,
          kind: ScribeCategory.SubjectKinds.Character,
          aka: [matchedNpc.handle.trim()],
          mergedInto: null,
        };
      }
      if (subject === null) {
        continue;
      }
      const speakerKind = character !== null
        ? EntityRefKind.Character
        : matchedNpc !== null
          ? EntityRefKind.Npc
          : EntityRefKind.Subject;
      const speakerRef = character !== null
        ? character.id
        : matchedNpc !== null
          ? matchedNpc.handle.trim()
          : subject.id;
      const speakerLabel = character !== null
        ? character.name
        : matchedNpc !== null
          ? (typeof matchedNpc.name === defaults.StringType && matchedNpc.name.trim().length > settings.Zero
              ? matchedNpc.name.trim()
              : matchedNpc.handle.trim())
          : subject.label;
      const speakerKey = `${speakerKind}${defaults.Colon}${speakerRef}`;
      if (!seenSpeakerKeys.has(speakerKey) && (!hasRealSubject || !seenSpeakerSubjects.has(subject.id))) {
        seenSpeakerKeys.add(speakerKey);
        if (hasRealSubject) {
          seenSpeakerSubjects.add(subject.id);
        }
        speakers.push({
          character,
          npc: matchedNpc,
          subject,
          hasRealSubject,
          speakerKind,
          speakerRef,
          speakerLabel,
        });
      }
    }

    const contestedIds = new Set();
    for (const conflict of state.conflicts) {
      for (const id of [conflict.established, ...conflict.others]) {
        contestedIds.add(id);
      }
    }

    const activeFacts = state.facts.filter((fact) => {
      return fact.status === ScribeReplay.Status.InForce && !contestedIds.has(fact.id);
    });
    const publicFacts = activeFacts.filter(
      (fact) => !this.isRestricted(state, fact) && !PedantService.#isPassingFact(fact),
    );

    const presentMessages = messages.filter(
      (item) => item.flashbackId === null || item.flashbackId === undefined,
    );
    const earlierUnread = presentMessages
      .filter((item) => !Object.hasOwn(log.read, item.id) && item.position < message.position)
      .sort((left, right) => left.position - right.position);

    const activeEncounterNpcs = allEncounterNpcs.filter(
      (npc) => npc.presence === EncounterNpcPresence.Active || npc.presence === EncounterNpcPresence.Remote,
    );
    const encounterHandleSet = new Set();
    for (const npc of allEncounterNpcs) {
      if (typeof npc.handle === defaults.StringType) {
        const trimmedHandle = npc.handle.trim();
        if (trimmedHandle.length > settings.Zero) {
          encounterHandleSet.add(trimmedHandle.toLowerCase());
        }
      }
    }
    const relevantSubjectIds = new Set();

    /**
     * @param {string | null | undefined} rawId
     * @returns {void}
     */
    const addSubjectId = (rawId) => {
      if (typeof rawId === defaults.StringType && rawId.trim().length > settings.Zero) {
        relevantSubjectIds.add(ScribeKnowledge.survivor(state, rawId.trim()));
      }
    };

    /**
     * @param {object | null | undefined} character
     * @returns {void}
     */
    const addCharacterSubject = (character) => {
      if (character === null || character === undefined) {
        return;
      }
      if (typeof character.scribeSubjectId === defaults.StringType && character.scribeSubjectId.trim().length > settings.Zero) {
        addSubjectId(character.scribeSubjectId);
      } else {
        const matchedSubject = this.#findSubject(state, character.name);
        if (matchedSubject !== null) {
          addSubjectId(matchedSubject.id);
        }
      }
    };

    const playerCharacter = (
      typeof campaign?.playerCharacterId === defaults.StringType &&
      campaign.playerCharacterId.length > settings.Zero
        ? charactersById.get(campaign.playerCharacterId) ?? null
        : null
    ) ?? allCharacters.find((character) => character.isPlayer) ?? null;
    addCharacterSubject(playerCharacter);
    const playerSubject = this.#findSubject(state, playerCharacter?.name ?? player);
    if (playerSubject !== null) {
      addSubjectId(playerSubject.id);
    }

    for (const speakerEntry of speakers) {
      addSubjectId(speakerEntry.subject.id);
    }

    const sceneState = message.sceneStateAfter ?? campaign?.sceneState ?? null;
    for (const castId of [...(sceneState?.presentIds ?? []), ...(sceneState?.remoteIds ?? [])]) {
      addCharacterSubject(charactersById.get(castId) ?? null);
    }

    for (const walkOnEntry of sceneState?.activeWalkOns ?? []) {
      const directWalkOn = this.#findSubject(state, walkOnEntry);
      if (directWalkOn !== null) {
        addSubjectId(directWalkOn.id);
      }
      const matchedNpc = activeEncounterNpcs.find((npc) => npc.handle === walkOnEntry);
      if (matchedNpc !== undefined) {
        const npcSubject = this.#findSubject(state, matchedNpc.name);
        if (npcSubject !== null) {
          addSubjectId(npcSubject.id);
        }
      }
    }
    for (const npc of activeEncounterNpcs) {
      const npcSubject = this.#findSubject(state, npc.name);
      if (npcSubject !== null) {
        addSubjectId(npcSubject.id);
      }
    }

    const scanWindow = [
      ...presentMessages.filter((item) => item.position < message.position).slice(-settings.MentionWindowPrecedingMessages),
      message,
    ];
    const scanWords = [];
    const capitalizedSources = [];
    for (const windowMessage of scanWindow) {
      for (const block of windowMessage.blocks) {
        scanWords.push(...ScribeText.words(block.speaker), ...ScribeText.words(block.text));
        capitalizedSources.push(block.speaker, block.text);
      }
    }
    const locationText = typeof sceneState?.location === defaults.StringType
      ? sceneState.location
      : settings.EmptyText;
    if (locationText.trim().length > settings.Zero) {
      scanWords.push(...ScribeText.words(locationText));
      capitalizedSources.push(locationText);
    }
    const scanWordsJoined = scanWords.join(settings.Space);
    const scanTokenSet = new Set(scanWords);
    const stopTokenSet = new Set(settings.MentionStopTokens);
    const fuzzyScanTokenSet = new Set();
    for (const rawSource of capitalizedSources) {
      if (typeof rawSource === defaults.StringType && rawSource.length > settings.Zero) {
        for (const match of rawSource.matchAll(settings.CapitalizedTokenPattern)) {
          for (const token of ScribeText.words(match[settings.Zero])) {
            if (token.length >= settings.FuzzyMentionMinLength && !stopTokenSet.has(token)) {
              fuzzyScanTokenSet.add(token);
            }
          }
        }
      }
    }
    const fuzzyScanTokens = [...fuzzyScanTokenSet];

    for (const subject of state.subjects) {
      if (subject.mergedInto !== null || relevantSubjectIds.has(subject.id)) {
        continue;
      }
      const baseNames = [ScribeLogCore.name(subject.label), subject.name, ...(subject.aka ?? [])];
      const candidatePhrases = new Set();
      for (const rawName of [subject.label, ...baseNames]) {
        if (typeof rawName !== defaults.StringType) {
          continue;
        }
        const phrase = ScribeText.words(rawName).join(settings.Space);
        if (phrase.length >= settings.MentionMinPhraseLength) {
          candidatePhrases.add(phrase);
        }
      }
      let isMentioned = false;
      for (const phrase of candidatePhrases) {
        if (PedantService.#containsWordSequence(scanWordsJoined, phrase)) {
          isMentioned = true;
          break;
        }
      }
      if (!isMentioned) {
        const candidateTokens = new Set();
        for (const rawName of baseNames) {
          if (typeof rawName !== defaults.StringType) {
            continue;
          }
          for (const token of ScribeText.words(rawName)) {
            if (token.length >= settings.MentionMinTokenLength && !stopTokenSet.has(token)) {
              candidateTokens.add(token);
            }
          }
        }
        for (const candidateToken of candidateTokens) {
          if (scanTokenSet.has(candidateToken)) {
            isMentioned = true;
            break;
          }
          if (candidateToken.length < settings.FuzzyMentionMinLength) {
            continue;
          }
          const fuzzyMatched = fuzzyScanTokens.some((scanToken) => {
            return (
              Math.abs(scanToken.length - candidateToken.length) <= settings.FuzzyMentionMaxDistance &&
              ScribeText.distance(scanToken, candidateToken) <= settings.FuzzyMentionMaxDistance
            );
          });
          if (fuzzyMatched) {
            isMentioned = true;
            break;
          }
        }
      }
      if (isMentioned) {
        addSubjectId(subject.id);
      }
    }

    const unknownPairs = [];
    for (const speakerEntry of speakers) {
      for (const fact of activeFacts) {
        if (
          relevantSubjectIds.has(ScribeKnowledge.survivor(state, fact.subject)) &&
          !ScribeKnowledge.knows(state, speakerEntry.subject.id, fact)
        ) {
          unknownPairs.push({ speaker: speakerEntry.subject, fact });
        }
      }
    }

    const scopedPublicFacts = new Set(
      publicFacts.filter((fact) => {
        const subjectRelevant =
          relevantSubjectIds.has(ScribeKnowledge.survivor(state, fact.subject)) ||
          (fact.target !== null && relevantSubjectIds.has(ScribeKnowledge.survivor(state, fact.target)));
        if (!subjectRelevant) {
          return false;
        }
        if (StorySlice.isRulingFact(state, fact)) {
          return true;
        }
        const normalizedCategory = typeof fact.category === defaults.StringType
          ? fact.category.trim().toLowerCase()
          : settings.EmptyText;
        if (settings.AlwaysIncludedPublicCategories.has(normalizedCategory)) {
          return true;
        }
        if (settings.ExcludedPublicContradictionCategories.has(normalizedCategory)) {
          return false;
        }
        return StorySlice.hasKeywordOverlap(fact.text, scanTokenSet);
      }),
    );
    const unknownFactSet = new Set(unknownPairs.map((pair) => pair.fact));
    const ledgerFacts = activeFacts.filter((fact) => scopedPublicFacts.has(fact) || unknownFactSet.has(fact));

    const seenEarlierIds = new Set(earlierUnread.map((item) => item.id));
    const candidateRecentMessages = presentMessages
      .filter((item) => item.position < message.position && !seenEarlierIds.has(item.id))
      .slice(-settings.MaxRecentMessages);

    const labels = ScribeAnalyzer.labels(state);
    const ledgerLines = ledgerFacts.map((fact) => {
      const category = fact.category === ScribeCategory.Settings.RelationCategory
        ? `relation to ${fact.target === null ? fact.targetText : labels.get(fact.target)}`
        : fact.category;
      const base = [fact.id, labels.get(fact.subject), category, CharacterCard.requestValue(fact.text)].join(PedantService.#Parse.PipeJoin);
      if (!this.isRestricted(state, fact)) {
        return base;
      }
      if (
        fact.scope === ScribeAnswer.Scope.Domain &&
        Array.isArray(fact.domains) &&
        fact.domains.length > settings.Zero
      ) {
        return `${base}${defaults.DomainSuffixPrefix}${fact.domains.join(defaults.CommaSpace)}${defaults.DomainSuffixClose}`;
      }
      if (fact.scope === ScribeAnswer.Scope.Scene) {
        return `${base}${defaults.SceneSuffix}`;
      }
      return `${base}${defaults.HiddenSuffix}`;
    });
    const unknownLines = unknownPairs.map((pair) => `${pair.speaker.label} does not know ${pair.fact.id}`);

    const structuredByCode = new Map();
    const structuredUnknownKeySet = new Set();
    if (hasWorldState) {
      const worldStateSubjectRefs = [];
      const seenWorldRefs = new Set();
      const presentRelationshipRefs = [];
      const seenPresentRefs = new Set();
      const mentionedPlaceSlugs = [];

      /**
       * @param {Array<{kind: string, ref: string}>} targetRefs
       * @param {Set<string>} targetSeenKeys
       * @param {string} kind
       * @param {string} ref
       * @returns {void}
       */
      const addScopedWorldRef = (targetRefs, targetSeenKeys, kind, ref) => {
        if (typeof ref !== defaults.StringType) {
          return;
        }
        const trimmedRef = ref.trim();
        if (trimmedRef.length === settings.Zero) {
          return;
        }
        const refKey = `${kind}${defaults.Colon}${trimmedRef}`;
        if (!targetSeenKeys.has(refKey)) {
          targetSeenKeys.add(refKey);
          targetRefs.push({ kind, ref: trimmedRef });
        }
      };

      /**
       * @param {string} kind
       * @param {string} ref
       * @returns {void}
       */
      const addWorldRef = (kind, ref) => {
        addScopedWorldRef(worldStateSubjectRefs, seenWorldRefs, kind, ref);
      };

      /**
       * @param {string} kind
       * @param {string} ref
       * @returns {void}
       */
      const addPresentRef = (kind, ref) => {
        addScopedWorldRef(presentRelationshipRefs, seenPresentRefs, kind, ref);
      };

      for (const subjectId of relevantSubjectIds) {
        addWorldRef(EntityRefKind.Subject, subjectId);
      }
      for (const subjectEntry of state.subjects) {
        if (
          subjectEntry.mergedInto === null &&
          relevantSubjectIds.has(subjectEntry.id) &&
          typeof subjectEntry.kind === defaults.StringType &&
          subjectEntry.kind.trim().toLowerCase() === ScribeCategory.SubjectKinds.Place
        ) {
          for (const placeName of [subjectEntry.label, subjectEntry.name, ...(subjectEntry.aka ?? [])]) {
            if (typeof placeName === defaults.StringType && placeName.trim().length > settings.Zero) {
              mentionedPlaceSlugs.push(placeName);
            }
          }
        }
      }
      const scenePresentOrRemoteIds = [...(sceneState?.presentIds ?? []), ...(sceneState?.remoteIds ?? [])];
      const scenePresentOrRemoteSet = new Set(
        scenePresentOrRemoteIds
          .filter((castId) => typeof castId === defaults.StringType && castId.trim().length > settings.Zero)
          .map((castId) => castId.trim()),
      );
      if (playerCharacter !== null) {
        addWorldRef(EntityRefKind.Character, playerCharacter.id);
        const playerInPresentScene =
          scenePresentOrRemoteSet.has(playerCharacter.id) ||
          speakers.some(
            (speakerEntry) =>
              speakerEntry.speakerKind === EntityRefKind.Character && speakerEntry.speakerRef === playerCharacter.id,
          );
        if (playerInPresentScene) {
          addPresentRef(EntityRefKind.Character, playerCharacter.id);
          if (
            typeof playerCharacter.scribeSubjectId === defaults.StringType &&
            playerCharacter.scribeSubjectId.trim().length > settings.Zero
          ) {
            addPresentRef(EntityRefKind.Subject, ScribeKnowledge.survivor(state, playerCharacter.scribeSubjectId.trim()));
          }
        }
      }
      for (const speakerEntry of speakers) {
        addWorldRef(speakerEntry.speakerKind, speakerEntry.speakerRef);
        addPresentRef(speakerEntry.speakerKind, speakerEntry.speakerRef);
        if (
          speakerEntry.character !== null &&
          typeof speakerEntry.character.scribeSubjectId === defaults.StringType &&
          speakerEntry.character.scribeSubjectId.trim().length > settings.Zero
        ) {
          addPresentRef(
            EntityRefKind.Subject,
            ScribeKnowledge.survivor(state, speakerEntry.character.scribeSubjectId.trim()),
          );
        }
      }
      for (const castId of scenePresentOrRemoteIds) {
        if (typeof castId === defaults.StringType && castId.trim().length > settings.Zero) {
          addWorldRef(EntityRefKind.Character, castId);
          addPresentRef(EntityRefKind.Character, castId);
          const castCharacter = charactersById.get(castId.trim()) ?? null;
          if (
            castCharacter !== null &&
            typeof castCharacter.scribeSubjectId === defaults.StringType &&
            castCharacter.scribeSubjectId.trim().length > settings.Zero
          ) {
            addPresentRef(EntityRefKind.Subject, ScribeKnowledge.survivor(state, castCharacter.scribeSubjectId.trim()));
          }
        }
      }
      for (const character of allCharacters) {
        const linkedRelevant =
          typeof character.scribeSubjectId === defaults.StringType &&
          relevantSubjectIds.has(ScribeKnowledge.survivor(state, character.scribeSubjectId.trim()));
        const mentionedInScan = [character.name, ...(character.aliases ?? [])].some((rawName) => {
          if (typeof rawName !== defaults.StringType) {
            return false;
          }
          const phrase = ScribeText.words(rawName).join(settings.Space);
          return phrase.length >= settings.MentionMinPhraseLength && PedantService.#containsWordSequence(scanWordsJoined, phrase);
        });
        if (linkedRelevant || mentionedInScan) {
          addWorldRef(EntityRefKind.Character, character.id);
        }
      }
      const pedantPresentNpcs = [];
      const seenPedantNpcHandles = new Set();
      for (const npc of activeEncounterNpcs) {
        if (typeof npc.handle === defaults.StringType && npc.handle.trim().length > settings.Zero) {
          addWorldRef(EntityRefKind.Npc, npc.handle);
          addPresentRef(EntityRefKind.Npc, npc.handle);
          const trimmedHandle = npc.handle.trim();
          if (!seenPedantNpcHandles.has(trimmedHandle)) {
            seenPedantNpcHandles.add(trimmedHandle);
            pedantPresentNpcs.push(npc);
          }
        }
      }
      for (const speakerEntry of speakers) {
        if (
          speakerEntry.npc !== null &&
          typeof speakerEntry.npc.handle === defaults.StringType &&
          speakerEntry.npc.handle.trim().length > settings.Zero
        ) {
          const trimmedHandle = speakerEntry.npc.handle.trim();
          if (!seenPedantNpcHandles.has(trimmedHandle)) {
            seenPedantNpcHandles.add(trimmedHandle);
            pedantPresentNpcs.push(speakerEntry.npc);
          }
        }
      }
      if (pedantPresentNpcs.length > settings.Zero) {
        for (const subjectRef of WorldStateSlice.resolveActiveNpcSubjectRefs({
          characters: allCharacters,
          scribeState: state,
          activeNpcs: pedantPresentNpcs,
        })) {
          addPresentRef(EntityRefKind.Subject, subjectRef);
        }
      }
      for (const npc of allEncounterNpcs) {
        if (typeof npc.handle !== defaults.StringType || npc.handle.trim().length === settings.Zero) {
          continue;
        }
        if (
          EncounterNpcRoster.isMerged(npc) &&
          seenPresentRefs.has(`${EntityRefKind.Character}${defaults.Colon}${npc.mergedIntoCharacterId}`)
        ) {
          addPresentRef(EntityRefKind.Npc, npc.handle);
        }
        const mentionedInScan = [npc.name, npc.handle].some((rawName) => {
          if (typeof rawName !== defaults.StringType) {
            return false;
          }
          const phrase = ScribeText.words(rawName).join(settings.Space);
          return phrase.length >= settings.MentionMinPhraseLength && PedantService.#containsWordSequence(scanWordsJoined, phrase);
        });
        if (mentionedInScan) {
          addWorldRef(EntityRefKind.Npc, npc.handle);
        }
      }

      const currentSceneTurnIdSet = new Set([turnWithBeats.id]);
      if (Number.isInteger(message.sceneNumber) && Array.isArray(turns)) {
        for (const sceneTurn of turns) {
          if (sceneTurn.sceneNumber === message.sceneNumber) {
            currentSceneTurnIdSet.add(sceneTurn.id);
          }
        }
      } else {
        for (const windowMessage of scanWindow) {
          if (typeof windowMessage.id === defaults.StringType && windowMessage.id.trim().length > settings.Zero) {
            currentSceneTurnIdSet.add(windowMessage.id);
          }
        }
      }
      const includeRetiredForTurnIds = [...currentSceneTurnIdSet];

      const structuredUnknownCodes = new Set();
      for (const speakerEntry of speakers) {
        const speakerWorldSelection = WorldStateSlice.select({
          store: this.#store,
          campaignId,
          subjectRefs: worldStateSubjectRefs,
          relationshipScopeRefs: presentRelationshipRefs,
          maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship,
          sceneLocation: locationText,
          mentionedPlaceSlugs,
          viewerRef: { kind: speakerEntry.speakerKind, ref: speakerEntry.speakerRef },
        });
        const hiddenRecords = [
          ...speakerWorldSelection.hiddenForViewer.items,
          ...speakerWorldSelection.hiddenForViewer.relationships,
          ...speakerWorldSelection.hiddenForViewer.pacts,
        ];
        for (const hiddenRecord of hiddenRecords) {
          unknownLines.push(`${speakerEntry.speakerLabel} does not know ${hiddenRecord.code}`);
          structuredUnknownKeySet.add(
            `${speakerEntry.speakerKind}${defaults.Colon}${speakerEntry.speakerRef}${defaults.Pipe}${hiddenRecord.code}`,
          );
          structuredUnknownCodes.add(hiddenRecord.code);
        }
      }

      const worldSelection = WorldStateSlice.select({
        store: this.#store,
        campaignId,
        subjectRefs: worldStateSubjectRefs,
        relationshipScopeRefs: presentRelationshipRefs,
        maxFacetsPerRelationship: null,
        sceneLocation: locationText,
        mentionedPlaceSlugs,
        viewerRef: null,
        includeRetiredForTurnIds,
      });

      for (const item of worldSelection.items) {
        const isHidden = item.visibility === WorldStateVisibility.Hidden;
        if (isHidden && !structuredUnknownCodes.has(item.code)) {
          continue;
        }
        const holderSuffix = item.holderKind === ItemHolderKind.Place
          ? defaults.PlaceHolderTag
          : item.holderKind === ItemHolderKind.Storage
            ? defaults.StorageHolderTag
            : settings.EmptyText;
        const details = [item.quantityText, item.description]
          .filter((part) => typeof part === defaults.StringType && part.trim().length > settings.Zero)
          .join(defaults.CommaSpace);
        const bookText = `${defaults.HolderPrefix}${item.holderLabel}${holderSuffix}${details.length > settings.Zero ? `${defaults.SemicolonSpace}${details}` : settings.EmptyText}`;
        const baseLine = [item.code, item.name, defaults.ItemCategory, bookText].join(PedantService.#Parse.PipeJoin);
        ledgerLines.push(isHidden ? `${baseLine}${defaults.HiddenSuffix}` : baseLine);
        structuredByCode.set(item.code, {
          code: item.code,
          subjectId: item.holderRef,
          subjectName: item.name,
          category: defaults.ItemCategory,
          bookText,
          restricted: isHidden,
        });
      }

      for (const retiredItem of worldSelection.retiredItems) {
        if (retiredItem.visibility === WorldStateVisibility.Hidden) {
          continue;
        }
        const reasonPart = typeof retiredItem.endReason === defaults.StringType && retiredItem.endReason.trim().length > settings.Zero
          ? `${defaults.ColonSpace}${retiredItem.endReason.trim()}`
          : settings.EmptyText;
        const bookText = `${defaults.RetiredItemPrefix}${retiredItem.status}${reasonPart}${defaults.RetiredClose}`;
        ledgerLines.push(
          [retiredItem.code, retiredItem.name, defaults.ItemCategory, bookText].join(PedantService.#Parse.PipeJoin),
        );
        structuredByCode.set(retiredItem.code, {
          code: retiredItem.code,
          subjectId: retiredItem.holderRef,
          subjectName: retiredItem.name,
          category: defaults.ItemCategory,
          bookText,
          restricted: false,
        });
      }

      for (const relationship of worldSelection.relationships) {
        const pairLabel = `${relationship.fromLabel}${defaults.RelationArrow}${relationship.toLabel}`;
        const rootIsHidden = relationship.visibility === WorldStateVisibility.Hidden;
        if (!rootIsHidden || structuredUnknownCodes.has(relationship.code)) {
          const temperatureSuffix =
            typeof relationship.temperature === PedantService.#Parse.StringType &&
            relationship.temperature.trim().length > settings.Zero
              ? `${PedantService.#Parse.NowJoiner}${relationship.temperature.trim()}`
              : settings.EmptyText;
          const bookText = `${relationship.bond}${temperatureSuffix}`;
          const baseLine = [relationship.code, pairLabel, defaults.RelationshipCategory, bookText].join(
            PedantService.#Parse.PipeJoin,
          );
          ledgerLines.push(rootIsHidden ? `${baseLine}${defaults.HiddenSuffix}` : baseLine);
          structuredByCode.set(relationship.code, {
            code: relationship.code,
            subjectId: relationship.fromRef,
            subjectName: pairLabel,
            category: defaults.RelationshipCategory,
            bookText,
            restricted: rootIsHidden,
          });
        }

        const activeFacets = Array.isArray(relationship.facets)
          ? relationship.facets.filter((facet) => facet.status === RelationshipFacetStatus.Active)
          : [];
        const publicFacets = [];
        const hiddenFacets = [];
        for (const facet of activeFacets) {
          if (!rootIsHidden && facet.visibility === WorldStateVisibility.Public) {
            publicFacets.push(facet);
          } else if (structuredUnknownCodes.has(facet.code)) {
            hiddenFacets.push(facet);
          }
        }
        const cappedPublicFacets = WorldStateSlice.capFacets(
          publicFacets,
          WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship,
        );
        for (const facet of [...cappedPublicFacets, ...hiddenFacets]) {
          const facetIsHidden = rootIsHidden || facet.visibility === WorldStateVisibility.Hidden;
          const facetBookText = `${facet.kind}${defaults.OpenParen}${facet.strength}${defaults.CloseParen}${defaults.FacetDash}${facet.text}`;
          const facetBaseLine = [facet.code, pairLabel, defaults.RelationshipFacetCategory, facetBookText].join(
            PedantService.#Parse.PipeJoin,
          );
          ledgerLines.push(facetIsHidden ? `${facetBaseLine}${defaults.HiddenSuffix}` : facetBaseLine);
          structuredByCode.set(facet.code, {
            code: facet.code,
            subjectId: relationship.fromRef,
            subjectName: pairLabel,
            category: defaults.RelationshipFacetCategory,
            bookText: facetBookText,
            restricted: facetIsHidden,
          });
        }

        const rawMilestones = Array.isArray(relationship.milestones) ? relationship.milestones : [];
        for (const milestone of rawMilestones) {
          const milestoneIsHidden = rootIsHidden || milestone.visibility === WorldStateVisibility.Hidden;
          if (milestoneIsHidden && !structuredUnknownCodes.has(milestone.code)) {
            continue;
          }
          const turnSuffix = Number.isInteger(milestone.turnSeq)
            ? `${defaults.MilestoneTurnPrefix}${milestone.turnSeq}`
            : settings.EmptyText;
          const milestoneBookText = `${milestone.summary}${defaults.OpenParen}${milestone.weight}${turnSuffix}${defaults.CloseParen}`;
          const milestoneBaseLine = [
            milestone.code,
            pairLabel,
            defaults.RelationshipMilestoneCategory,
            milestoneBookText,
          ].join(PedantService.#Parse.PipeJoin);
          ledgerLines.push(milestoneIsHidden ? `${milestoneBaseLine}${defaults.HiddenSuffix}` : milestoneBaseLine);
          structuredByCode.set(milestone.code, {
            code: milestone.code,
            subjectId: relationship.fromRef,
            subjectName: pairLabel,
            category: defaults.RelationshipMilestoneCategory,
            bookText: milestoneBookText,
            restricted: milestoneIsHidden,
          });
        }
      }

      for (const pact of worldSelection.pacts) {
        const isHidden = pact.visibility === WorldStateVisibility.Hidden;
        if (isHidden && !structuredUnknownCodes.has(pact.code)) {
          continue;
        }
        const pairLabel = `${pact.fromLabel}${defaults.PactArrow}${pact.toLabel}`;
        const bookText = pact.summary;
        const baseLine = [pact.code, pairLabel, defaults.PactCategory, bookText].join(PedantService.#Parse.PipeJoin);
        ledgerLines.push(isHidden ? `${baseLine}${defaults.HiddenSuffix}` : baseLine);
        structuredByCode.set(pact.code, {
          code: pact.code,
          subjectId: pact.fromRef,
          subjectName: pairLabel,
          category: defaults.PactCategory,
          bookText,
          restricted: isHidden,
        });
      }

      for (const retiredPact of worldSelection.retiredPacts) {
        if (retiredPact.visibility === WorldStateVisibility.Hidden) {
          continue;
        }
        const pairLabel = `${retiredPact.fromLabel}${defaults.PactArrow}${retiredPact.toLabel}`;
        const reasonPart = typeof retiredPact.endReason === defaults.StringType && retiredPact.endReason.trim().length > settings.Zero
          ? `${defaults.ColonSpace}${retiredPact.endReason.trim()}`
          : settings.EmptyText;
        const bookText = `${defaults.RetiredPactPrefix}${retiredPact.status}${reasonPart}${defaults.RetiredClose}`;
        ledgerLines.push(
          [retiredPact.code, pairLabel, defaults.PactCategory, bookText].join(PedantService.#Parse.PipeJoin),
        );
        structuredByCode.set(retiredPact.code, {
          code: retiredPact.code,
          subjectId: retiredPact.fromRef,
          subjectName: pairLabel,
          category: defaults.PactCategory,
          bookText,
          restricted: false,
        });
      }
    }
    const rosterLines = state.subjects
      .filter((subject) => subject.mergedInto === null && relevantSubjectIds.has(subject.id))
      .map((subject) => [subject.id, subject.label, subject.kind, ...subject.aka].join(PedantService.#Parse.PipeJoin));
    const sceneEncounterNpcLines = [];
    const seenEncounterNames = new Set();
    for (const npc of activeEncounterNpcs) {
      if (typeof npc.name !== defaults.StringType) {
        continue;
      }
      const trimmedName = npc.name.trim();
      if (trimmedName.length === settings.Zero || this.#findSubject(state, trimmedName) !== null) {
        continue;
      }
      const normalizedName = ScribeText.normaliseName(trimmedName);
      if (normalizedName.length === settings.Zero || seenEncounterNames.has(normalizedName)) {
        continue;
      }
      seenEncounterNames.add(normalizedName);
      const hasRole = typeof npc.role === defaults.StringType && npc.role.trim().length > settings.Zero;
      sceneEncounterNpcLines.push(
        hasRole ? `${trimmedName}${PedantService.#Parse.PipeJoin}${npc.role.trim()}` : trimmedName,
      );
    }
    for (const walkOnEntry of sceneState?.activeWalkOns ?? []) {
      if (typeof walkOnEntry !== defaults.StringType) {
        continue;
      }
      const trimmedWalkOn = walkOnEntry.trim();
      if (
        trimmedWalkOn.length === settings.Zero ||
        encounterHandleSet.has(trimmedWalkOn.toLowerCase()) ||
        this.#findSubject(state, trimmedWalkOn) !== null
      ) {
        continue;
      }
      const normalizedWalkOn = ScribeText.normaliseName(trimmedWalkOn);
      if (normalizedWalkOn.length === settings.Zero || seenEncounterNames.has(normalizedWalkOn)) {
        continue;
      }
      seenEncounterNames.add(normalizedWalkOn);
      sceneEncounterNpcLines.push(trimmedWalkOn);
    }

    /**
     * @param {ReadonlyArray<object>} recentSlice
     * @param {ReadonlyArray<object>} sinceSlice
     * @returns {string}
     * @throws {TypeError}
     */
    const buildUserPrompt = (recentSlice, sinceSlice) => {
      const heading = PedantService.Settings.Heading;
      const analyzerSettings = ScribeAnalyzer.Settings;
      const recentTranscript = ScribeIntakeAdapter.transcript(recentSlice);
      const sinceTranscript = ScribeIntakeAdapter.transcript(sinceSlice);
      const sections = [
        ScribeAnalyzer.section(heading.Player, [player]),
        ScribeAnalyzer.section(heading.Roster, rosterLines),
      ];
      if (sceneEncounterNpcLines.length > settings.Zero) {
        sections.push(ScribeAnalyzer.section(heading.SceneEncounterNpcs, sceneEncounterNpcLines));
      }
      sections.push(
        ScribeAnalyzer.section(heading.Ledger, ledgerLines),
        ScribeAnalyzer.section(heading.Unknown, unknownLines),
      );
      if (recentTranscript !== analyzerSettings.Nothing) {
        sections.push(ScribeAnalyzer.section(heading.Recent, [recentTranscript]));
      }
      sections.push(
        ScribeAnalyzer.section(heading.Since, sinceTranscript === analyzerSettings.Nothing ? [] : [sinceTranscript]),
        ScribeAnalyzer.section(
          `${heading.ReplyOpen}${message.position}${heading.ReplyClose}`,
          [ScribeIntakeAdapter.transcript([message])],
        ),
      );
      return sections.join(analyzerSettings.BlankLine);
    };

    const storeSettings = this.#store.getSettings();
    const replyReserve = storeSettings.replyReserve;
    const pedantMaxTokens = Math.min(replyReserve, settings.MaxOutputTokens);
    const resolvedSettings = CampaignModelSettings.resolveForCampaign(
      this.#store,
      campaignId,
      storeSettings,
    );
    const pedantSampling = resolvedSettings.sampling[pedantSlot];
    const logicFallbackSlot = CampaignModelSettings.Settings.SlotNames.LogicFallback;
    const rawLogicFallback = resolvedSettings.models[logicFallbackSlot];
    const logicFallbackModel =
      typeof rawLogicFallback === defaults.StringType && rawLogicFallback.trim().length > settings.Zero
        ? rawLogicFallback.trim()
        : null;
    const logicFallbackSampling = resolvedSettings.sampling[logicFallbackSlot]
      ?? CampaignModelSettings.Settings.DefaultSampling[logicFallbackSlot];
    const refusalPolicy = RefusalPolicy.isValid(campaign?.refusalPolicy)
      ? campaign.refusalPolicy
      : RefusalPolicy.Default;

    /**
     * @param {object | null | undefined} attemptSampling
     * @returns {number}
     */
    const effectiveAttemptReserve = (attemptSampling) => {
      if (
        typeof attemptSampling?.reasoning === defaults.StringType &&
        attemptSampling.reasoning !== ReasoningEffort.None &&
        Object.hasOwn(OpenRouterClient.Settings.ReasoningMaxTokensHeadroom, attemptSampling.reasoning)
      ) {
        return pedantMaxTokens + Math.min(
          OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[attemptSampling.reasoning],
          settings.MaxReasoningHeadroom,
        );
      }
      return pedantMaxTokens;
    };

    /**
     * @param {string} attemptModel
     * @param {string} attemptSystemPrompt
     * @param {object | null | undefined} attemptSampling
     * @returns {{budget: ReturnType<typeof RequestBudget.create>, userPrompt: string}}
     * @throws {RangeError | TypeError | Error}
     */
    const fitPromptForAttempt = (attemptModel, attemptSystemPrompt, attemptSampling) => {
      const contextLength = this.#modelCatalog === null ? null : this.#modelCatalog.contextLength(attemptModel);
      const charsPerToken = RequestBudget.charsPerToken({ store: this.#store, model: attemptModel });
      const attemptBudget = RequestBudget.create({
        contextLength,
        replyReserve: effectiveAttemptReserve(attemptSampling),
        charsPerToken,
      });
      const systemTokens = attemptBudget.estimate(attemptSystemPrompt);
      const mandatoryPrompt = buildUserPrompt([], []);
      if (!attemptBudget.fits(systemTokens, mandatoryPrompt)) {
        const mandatoryTokens = systemTokens + attemptBudget.estimate(mandatoryPrompt);
        throw new RangeError(
          `Pedant mandatory prompt exceeds ${attemptModel} context limit (${mandatoryTokens} estimated tokens > ${attemptBudget.limitTokens} input budget).`,
        );
      }

      let sinceLow = settings.Zero;
      let sinceHigh = earlierUnread.length;
      while (sinceLow < sinceHigh) {
        const sinceMiddle = Math.ceil((sinceLow + sinceHigh) / defaults.Two);
        const candidateSince = earlierUnread.slice(earlierUnread.length - sinceMiddle);
        const sinceFits = attemptBudget.limitTokens === null
          ? ScribeIntakeAdapter.transcript(candidateSince).length <= settings.FallbackSinceChars
          : attemptBudget.fits(systemTokens, buildUserPrompt([], candidateSince));
        if (sinceFits) {
          sinceLow = sinceMiddle;
        } else {
          sinceHigh = sinceMiddle - settings.One;
        }
      }
      const selectedSince = earlierUnread.slice(earlierUnread.length - sinceLow);

      const currentSceneNumber = Number.isInteger(message.sceneNumber) ? message.sceneNumber : null;
      let selectedRecent = [];
      for (let recentIndex = candidateRecentMessages.length - settings.One; recentIndex >= settings.Zero; recentIndex -= settings.One) {
        const candidateMessage = candidateRecentMessages[recentIndex];
        const candidateRecent = [candidateMessage, ...selectedRecent];
        const withinFloor = selectedRecent.length < settings.MinRecentMessages;
        const transcriptChars = ScribeIntakeAdapter.transcript(candidateRecent).length;
        if (!withinFloor) {
          if (
            currentSceneNumber !== null &&
            Number.isInteger(candidateMessage.sceneNumber) &&
            candidateMessage.sceneNumber !== currentSceneNumber
          ) {
            break;
          }
          if (transcriptChars > settings.RecentMessagesMaxChars) {
            break;
          }
        }
        if (attemptBudget.limitTokens !== null) {
          if (!attemptBudget.fits(systemTokens, buildUserPrompt(candidateRecent, selectedSince))) {
            break;
          }
        } else if (selectedRecent.length > settings.Zero && transcriptChars > settings.RecentMessagesMaxChars) {
          break;
        }
        selectedRecent = candidateRecent;
      }

      return {
        budget: attemptBudget,
        userPrompt: buildUserPrompt(selectedRecent, selectedSince),
      };
    };

    const routed = await RefusalRouter.run({
      policy: refusalPolicy,
      primaryModel: model,
      primarySampling: pedantSampling,
      fallbackModel: logicFallbackModel,
      fallbackSampling: logicFallbackSampling,
      expectXmlTags: false,
      stage: SpendStage.Pedant,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const includeScratchpad = settings.ScratchpadReasoningEfforts.includes(attemptSampling.reasoning);
        const attemptSystemPrompt = PedantService.buildSystemPrompt({ nonExplicit, includeScratchpad });
        const fitted = fitPromptForAttempt(attemptModel, attemptSystemPrompt, attemptSampling);
        const attemptLogContext = action !== null
          ? ReplyLog.mergeContext(resolvedLogContext, action, { overrideAction: true })
          : resolvedLogContext;
        const attemptCompletion = await this.#client.complete({
          model: attemptModel,
          messages: [
            { role: defaults.RoleSystem, content: attemptSystemPrompt, cacheable: true },
            { role: defaults.RoleUser, content: fitted.userPrompt },
          ],
          temperature: attemptSampling.temperature,
          minP: attemptSampling.minP,
          frequencyPenalty: attemptSampling.frequencyPenalty,
          presencePenalty: attemptSampling.presencePenalty,
          reasoning: attemptSampling.reasoning,
          maxTokens: pedantMaxTokens,
          maxReasoningHeadroom: settings.MaxReasoningHeadroom,
          captureReasoning: true,
          stage: SpendStage.Pedant,
          campaignId,
          logContext: attemptLogContext,
          signal,
        });
        return {
          ...attemptCompletion,
          systemPrompt: attemptSystemPrompt,
          userPrompt: fitted.userPrompt,
          budget: fitted.budget,
        };
      },
    });

    const completion = routed.result;
    const finalModel = routed.finalModel;
    const finalSampling = routed.finalSampling;
    let parsed = PedantService.parseReply(completion.text);
    const totalValidRows = parsed.contradictions.length + parsed.leaks.length + parsed.misspellings.length;
    if (
      completion.truncated !== true &&
      completion.text.trim().length > settings.Zero &&
      !parsed.isExplicitNone &&
      totalValidRows === settings.Zero &&
      (!parsed.hasValidBlock || parsed.unrecognizedContentLines > settings.Zero)
    ) {
      const repairResult = await FormatRepair.run({
        client: this.#client,
        model: finalModel,
        systemPrompt: completion.systemPrompt,
        systemCacheable: true,
        originalUserPrompt: completion.userPrompt,
        invalidOutput: completion.text,
        repairInstructions: settings.RepairLines,
        budget: completion.budget,
        sampling: finalSampling,
        maxTokens: pedantMaxTokens,
        maxReasoningHeadroom: settings.MaxReasoningHeadroom,
        stage: SpendStage.Pedant,
        campaignId,
        logContext: ReplyLog.mergeContext(logContext, ReplyLogAction.PedantRepair, { overrideAction: true }),
        signal,
      });
      if (!repairResult.skippedBudget && repairResult.completion !== null && repairResult.completion.truncated !== true) {
        parsed = PedantService.parseReply(repairResult.completion.text);
      }
    }

    const parsedContradictions = parsed.contradictions;
    const parsedLeaks = parsed.leaks;
    const parsedMisspellings = parsed.misspellings;
    const toInsert = [];
    const dedupeKeys = new Set();

    for (const claim of parsedContradictions) {
      const cleanedSaid = PedantService.#stripOuterQuotes(claim.said);
      if (cleanedSaid.length === settings.Zero) {
        continue;
      }
      if (!PedantService.#appearsInReply(message, cleanedSaid)) {
        continue;
      }
      const quoteWords = ScribeText.words(cleanedSaid).join(settings.Space);
      if (quoteWords.length === settings.Zero) {
        continue;
      }

      const structuredTarget = structuredByCode.get(claim.fact);
      if (structuredTarget !== undefined) {
        if (structuredTarget.restricted) {
          continue;
        }
        if (PedantService.#isBookEcho(cleanedSaid, quoteWords, [structuredTarget.bookText])) {
          continue;
        }
        const speakerCharacterId = this.#findSpeakerCharacterIdForQuote(
          message,
          cleanedSaid,
          allCharacters,
          structuredTarget.subjectName,
        );
        const speakerCharacter = speakerCharacterId !== null ? charactersById.get(speakerCharacterId) ?? null : null;
        const item = {
          kind: FindingKind.Contradiction,
          subjectId: structuredTarget.subjectId,
          subjectName: structuredTarget.subjectName,
          speakerCharacterId,
          speakerKind: speakerCharacter !== null ? EntityRefKind.Character : null,
          speakerRef: speakerCharacter !== null ? speakerCharacter.id : null,
          speakerLabel: speakerCharacter !== null ? speakerCharacter.name : null,
          factId: structuredTarget.code,
          category: structuredTarget.category,
          bookText: structuredTarget.bookText,
          summary: `Contradicts ${structuredTarget.subjectName} (${structuredTarget.category})`,
          quote: cleanedSaid,
        };
        const dedupeKey = JSON.stringify([
          item.kind,
          item.subjectId,
          item.speakerCharacterId,
          item.speakerKind,
          item.speakerRef,
          item.factId,
          item.quote,
        ]);
        if (!dedupeKeys.has(dedupeKey)) {
          dedupeKeys.add(dedupeKey);
          toInsert.push(item);
        }
        continue;
      }

      const fact = ScribeLogCore.lookup(state.facts, claim.fact);
      const owner = fact === undefined ? undefined : ScribeLogCore.lookup(state.subjects, fact.subject);
      if (
        fact === undefined ||
        fact.status !== ScribeReplay.Status.InForce ||
        owner === undefined ||
        this.isRestricted(state, fact) ||
        PedantService.#isPassingFact(fact)
      ) {
        continue;
      }
      if (
        PedantService.#isBookEcho(cleanedSaid, quoteWords, [
          fact.text,
          CharacterCard.requestValue(fact.text),
          ScribeCategory.displayValue(fact),
        ])
      ) {
        continue;
      }
      const speakerCharacterId = this.#findSpeakerCharacterIdForQuote(message, cleanedSaid, allCharacters, owner.label);
      const speakerCharacter = speakerCharacterId !== null ? charactersById.get(speakerCharacterId) ?? null : null;
      const item = {
        kind: FindingKind.Contradiction,
        subjectId: owner.id,
        subjectName: owner.label,
        speakerCharacterId,
        speakerKind: speakerCharacter !== null ? EntityRefKind.Character : null,
        speakerRef: speakerCharacter !== null ? speakerCharacter.id : null,
        speakerLabel: speakerCharacter !== null ? speakerCharacter.name : null,
        factId: fact.id,
        category: fact.category,
        bookText: fact.text,
        summary: `Contradicts ${owner.label} (${fact.category})`,
        quote: cleanedSaid,
      };
      const dedupeKey = JSON.stringify([
        item.kind,
        item.subjectId,
        item.speakerCharacterId,
        item.speakerKind,
        item.speakerRef,
        item.factId,
        item.quote,
      ]);
      if (!dedupeKeys.has(dedupeKey)) {
        dedupeKeys.add(dedupeKey);
        toInsert.push(item);
      }
    }

    for (const claim of parsedLeaks) {
      const normalizedClaimSpeaker = ScribeText.normaliseName(claim.speaker);
      let speakerEntry = speakers.find((entry) => {
        return (
          entry.speakerRef === claim.speaker ||
          entry.speakerLabel === claim.speaker ||
          ScribeText.normaliseName(entry.speakerLabel) === normalizedClaimSpeaker ||
          ScribeText.normaliseName(entry.speakerRef) === normalizedClaimSpeaker ||
          entry.subject.id === claim.speaker ||
          entry.subject.label === claim.speaker ||
          ScribeText.normaliseName(entry.subject.label) === normalizedClaimSpeaker ||
          ScribeText.normaliseName(entry.subject.name) === normalizedClaimSpeaker ||
          entry.subject.aka.some((alias) => ScribeText.normaliseName(alias) === normalizedClaimSpeaker)
        );
      }) ?? null;
      if (speakerEntry === null) {
        const matchedSubject = this.#findSubject(state, claim.speaker);
        if (matchedSubject !== null) {
          speakerEntry = speakers.find((entry) => entry.subject.id === matchedSubject.id) ?? null;
        }
      }
      if (speakerEntry === null) {
        continue;
      }

      const structuredTarget = structuredByCode.get(claim.fact);
      if (structuredTarget !== undefined) {
        const unknownLookupKey = `${speakerEntry.speakerKind}${defaults.Colon}${speakerEntry.speakerRef}${defaults.Pipe}${structuredTarget.code}`;
        if (!structuredUnknownKeySet.has(unknownLookupKey)) {
          continue;
        }
        if (!PedantService.#speakerBeatMatchesLeak(message, speakerEntry, claim.words)) {
          continue;
        }
        const speakerCharacter =
          speakerEntry.character ??
          (speakerEntry.hasRealSubject
            ? allCharacters.find((candidate) => candidate.scribeSubjectId === speakerEntry.subject.id) ?? null
            : null);
        const item = {
          kind: FindingKind.SecretLeak,
          subjectId: structuredTarget.subjectId,
          subjectName: structuredTarget.subjectName,
          speakerCharacterId: speakerCharacter?.id ?? null,
          speakerKind: speakerEntry.speakerKind,
          speakerRef: speakerEntry.speakerRef,
          speakerLabel: speakerEntry.speakerLabel,
          factId: structuredTarget.code,
          category: structuredTarget.category,
          bookText: structuredTarget.bookText,
          summary: `${speakerEntry.speakerLabel} may have leaked ${structuredTarget.subjectName} (${structuredTarget.category})`,
          quote: claim.words,
        };
        const dedupeKey = JSON.stringify([
          item.kind,
          item.subjectId,
          item.speakerCharacterId,
          item.speakerKind,
          item.speakerRef,
          item.factId,
          item.quote,
        ]);
        if (!dedupeKeys.has(dedupeKey)) {
          dedupeKeys.add(dedupeKey);
          toInsert.push(item);
        }
        continue;
      }

      const fact = ScribeLogCore.lookup(state.facts, claim.fact);
      const owner = fact === undefined ? undefined : ScribeLogCore.lookup(state.subjects, fact.subject);
      if (
        fact === undefined ||
        fact.status !== ScribeReplay.Status.InForce ||
        owner === undefined
      ) {
        continue;
      }
      const speakerSubject = speakerEntry.subject;
      if (ScribeKnowledge.knows(state, speakerSubject.id, fact)) {
        continue;
      }
      if (!PedantService.#speakerBeatMatchesLeak(message, speakerEntry, claim.words)) {
        continue;
      }
      const speakerCharacter =
        speakerEntry.character ??
        allCharacters.find((candidate) => candidate.scribeSubjectId === speakerSubject.id) ??
        null;
      const item = {
        kind: FindingKind.SecretLeak,
        subjectId: owner.id,
        subjectName: owner.label,
        speakerCharacterId: speakerCharacter?.id ?? null,
        speakerKind: speakerEntry.speakerKind,
        speakerRef: speakerEntry.speakerRef,
        speakerLabel: speakerEntry.speakerLabel,
        factId: fact.id,
        category: fact.category,
        bookText: fact.text,
        summary: `${speakerSubject.label} may have leaked ${owner.label} (${fact.category})`,
        quote: claim.words,
      };
      const dedupeKey = JSON.stringify([
        item.kind,
        item.subjectId,
        item.speakerCharacterId,
        item.speakerKind,
        item.speakerRef,
        item.factId,
        item.quote,
      ]);
      if (!dedupeKeys.has(dedupeKey)) {
        dedupeKeys.add(dedupeKey);
        toInsert.push(item);
      }
    }

    const knownNames = new Set();
    for (const subjectEntry of state.subjects) {
      if (subjectEntry.mergedInto !== null) {
        continue;
      }
      const includeTokens = subjectEntry.kind === ScribeCategory.SubjectKinds.Character;
      PedantService.#addKnownName(knownNames, subjectEntry.label, stopTokenSet, includeTokens);
      PedantService.#addKnownName(knownNames, subjectEntry.name, stopTokenSet, includeTokens);
      for (const alias of subjectEntry.aka ?? []) {
        PedantService.#addKnownName(knownNames, alias, stopTokenSet, includeTokens);
      }
    }
    for (const character of allCharacters) {
      PedantService.#addKnownName(knownNames, character.name, stopTokenSet, true);
      for (const alias of character.aliases ?? []) {
        PedantService.#addKnownName(knownNames, alias, stopTokenSet, true);
      }
    }
    for (const npc of allEncounterNpcs) {
      PedantService.#addKnownName(knownNames, npc.name, stopTokenSet, true);
    }
    for (const walkOnEntry of sceneState?.activeWalkOns ?? []) {
      if (typeof walkOnEntry !== defaults.StringType) {
        continue;
      }
      const trimmedWalkOn = walkOnEntry.trim();
      if (trimmedWalkOn.length > settings.Zero && !encounterHandleSet.has(trimmedWalkOn.toLowerCase())) {
        PedantService.#addKnownName(knownNames, trimmedWalkOn, stopTokenSet, true);
      }
    }

    for (const row of parsedMisspellings) {
      const subject =
        state.subjects.find((item) => item.id === row.intended && item.mergedInto === null) ??
        this.#findSubject(state, row.intended);
      if (subject === null || subject === undefined || !relevantSubjectIds.has(subject.id)) {
        continue;
      }
      const cleanedWritten = PedantService.#stripOuterQuotes(row.written);
      if (cleanedWritten.length === settings.Zero) {
        continue;
      }
      const normWritten = ScribeText.normaliseName(cleanedWritten);
      const possessiveBase = settings.PossessiveSuffixPattern.test(normWritten)
        ? normWritten.replace(settings.PossessiveSuffixPattern, settings.EmptyText)
        : settings.TrailingPluralPossessivePattern.test(normWritten)
          ? normWritten.slice(settings.Zero, -settings.One)
          : null;
      if (knownNames.has(normWritten) || (possessiveBase !== null && knownNames.has(possessiveBase))) {
        continue;
      }
      if (!PedantService.#appearsInReply(message, cleanedWritten, { wordsOnly: true })) {
        continue;
      }
      if (normWritten.length < settings.MisspellingMinLength) {
        continue;
      }
      const candidateTargets = new Set();
      if (typeof subject.label === 'string') {
        const normalizedLabel = ScribeText.normaliseName(subject.label);
        if (normalizedLabel.length > settings.Zero) {
          candidateTargets.add(normalizedLabel);
        }
      }
      const isSingleToken = !settings.TokenSplitPattern.test(normWritten);
      for (const rawName of [subject.name, ...(subject.aka ?? [])]) {
        if (typeof rawName !== 'string') {
          continue;
        }
        const normName = ScribeText.normaliseName(rawName);
        if (normName.length === settings.Zero) {
          continue;
        }
        candidateTargets.add(normName);
        if (isSingleToken) {
          for (const token of normName.split(settings.TokenSplitPattern)) {
            if (token.length > settings.Zero) {
              candidateTargets.add(token);
            }
          }
        }
      }
      if (candidateTargets.has(normWritten) || (possessiveBase !== null && candidateTargets.has(possessiveBase))) {
        continue;
      }
      let matchesTarget = false;
      for (const target of candidateTargets) {
        if (target.length < settings.MisspellingMinLength) {
          continue;
        }
        const distance = ScribeText.distance(normWritten, target);
        const maxLength = Math.max(normWritten.length, target.length);
        const maxAllowed = Math.max(
          settings.One,
          Math.min(settings.MisspellingMaxDistanceCap, Math.floor(maxLength * settings.MisspellingDistanceRatio)),
        );
        if (distance > settings.Zero && distance <= maxAllowed) {
          matchesTarget = true;
          break;
        }
      }
      if (!matchesTarget) {
        continue;
      }
      const speakerCharacterId = this.#findSpeakerCharacterIdForQuote(
        message,
        cleanedWritten,
        allCharacters,
        subject.label,
      );
      const item = {
        kind: FindingKind.NameMismatch,
        subjectId: subject.id,
        subjectName: subject.label,
        speakerCharacterId,
        factId: null,
        category: 'aka',
        bookText: subject.label,
        summary: `"${cleanedWritten}" may be a misspelling of ${subject.label}`,
        quote: cleanedWritten,
      };
      const dedupeKey = JSON.stringify([item.kind, item.subjectId, item.speakerCharacterId, item.factId, item.quote]);
      if (!dedupeKeys.has(dedupeKey)) {
        dedupeKeys.add(dedupeKey);
        toInsert.push(item);
      }
    }

    if (toInsert.length === 0) {
      return [];
    }
    return this.#store.insertFindings(campaignId, turnWithBeats.id, toInsert);
  }

  /**
   * @param {{campaignId: string, findingId: string, action: string, replacementText?: string | null}} [options]
   * @returns {object}
   * @throws {Error}
   */
  resolveFinding({ campaignId, findingId, action, replacementText = null } = {}) {
    const validatedCampaignId = this.#assertCampaignId(campaignId);
    if (typeof findingId !== 'string' || findingId.trim().length === 0) {
      throw new RangeError('findingId must be a non-empty string.');
    }
    if (
      action !== FindingStatus.Ruled &&
      action !== FindingStatus.Told &&
      action !== FindingStatus.Dismissed
    ) {
      throw new RangeError(`Invalid finding resolution action: ${String(action)}`);
    }
    if (replacementText !== null && replacementText !== undefined && typeof replacementText !== 'string') {
      throw new TypeError('replacementText must be null or a string.');
    }

    let finding = null;
    let after = null;
    while (finding === null) {
      const page = this.#store.listFindings(validatedCampaignId, { limit: 50, after });
      finding = page.items.find((item) => item.id === findingId) ?? null;
      if (finding !== null || page.nextCursor === null) {
        break;
      }
      after = page.nextCursor;
    }
    if (finding === null) {
      throw new RangeError(`Finding not found: ${findingId}`);
    }
    if (finding.status !== FindingStatus.Open) {
      throw new Error(`Finding is already resolved (${finding.status}): ${findingId}`);
    }

    if (action === FindingStatus.Dismissed) {
      return this.#store.resolveFinding(validatedCampaignId, findingId, FindingStatus.Dismissed);
    }

    const defaults = PedantService.#Defaults;
    const settings = PedantService.Settings;
    const cleanFactId = typeof finding.factId === defaults.StringType ? finding.factId.trim() : settings.EmptyText;
    const codePatterns = WorldStateStore.Settings.CodePatterns;
    let structuredKind = null;
    if (codePatterns.item.test(cleanFactId)) {
      structuredKind = defaults.ItemCategory;
    } else if (codePatterns.relationship_facet.test(cleanFactId)) {
      structuredKind = defaults.RelationshipFacetCategory;
    } else if (codePatterns.relationship_milestone.test(cleanFactId)) {
      structuredKind = defaults.RelationshipMilestoneCategory;
    } else if (codePatterns.relationship.test(cleanFactId)) {
      structuredKind = defaults.RelationshipCategory;
    } else if (codePatterns.pact.test(cleanFactId)) {
      structuredKind = defaults.PactCategory;
    }
    if (structuredKind !== null) {
      const worldState = this.#store.worldState;
      if (worldState === null || worldState === undefined || typeof worldState !== defaults.ObjectType) {
        throw new Error(PedantService.#Messages.WorldStateStoreRequired);
      }
      const cleanCode = cleanFactId;
      const executeStructured = (operation) => {
        if (typeof this.#store.runTransaction === defaults.FunctionType) {
          return this.#store.runTransaction(operation);
        }
        return operation();
      };

      if (action === FindingStatus.Told) {
        if (finding.kind !== FindingKind.SecretLeak) {
          throw new RangeError(PedantService.#Messages.ToldKindError);
        }
        let speakerKnower = null;
        if (
          typeof finding.speakerKind === defaults.StringType &&
          finding.speakerKind.trim().length > settings.Zero &&
          typeof finding.speakerRef === defaults.StringType &&
          finding.speakerRef.trim().length > settings.Zero
        ) {
          const cleanSpeakerRef = finding.speakerRef.trim();
          let resolvedLabel = typeof finding.speakerLabel === defaults.StringType && finding.speakerLabel.trim().length > settings.Zero
            ? finding.speakerLabel.trim()
            : settings.EmptyText;
          if (resolvedLabel.length === settings.Zero && finding.speakerKind === EntityRefKind.Character) {
            const linkedCharacter = this.#store.getCharacter(validatedCampaignId, cleanSpeakerRef);
            if (linkedCharacter !== null) {
              resolvedLabel = linkedCharacter.name;
            }
          }
          speakerKnower = {
            knowerKind: finding.speakerKind,
            knowerRef: cleanSpeakerRef,
            knowerLabel: resolvedLabel.length > settings.Zero ? resolvedLabel : cleanSpeakerRef,
          };
        } else if (
          typeof finding.speakerCharacterId === defaults.StringType &&
          finding.speakerCharacterId.trim().length > settings.Zero
        ) {
          const speakerCharacter = this.#store.getCharacter(validatedCampaignId, finding.speakerCharacterId.trim());
          if (speakerCharacter === null) {
            throw new Error(`Speaker character not found: ${finding.speakerCharacterId}`);
          }
          speakerKnower = {
            knowerKind: EntityRefKind.Character,
            knowerRef: speakerCharacter.id,
            knowerLabel: speakerCharacter.name,
          };
        }
        if (speakerKnower === null) {
          throw new Error(PedantService.#Messages.StructuredSpeakerRequired);
        }
        return executeStructured(() => {
          const added = worldState.addKnower(validatedCampaignId, cleanCode, speakerKnower);
          if (!added) {
            throw new RangeError(`${PedantService.#Messages.StructuredTargetNotFoundPrefix}${cleanCode}`);
          }
          worldState.clearTurnSnapshots(validatedCampaignId);
          return this.#store.resolveFinding(validatedCampaignId, findingId, FindingStatus.Told);
        });
      }

      const trimmedStructuredReplacement =
        typeof replacementText === defaults.StringType && replacementText.trim().length > settings.Zero
          ? replacementText.trim()
          : null;
      return executeStructured(() => {
        if (structuredKind === defaults.ItemCategory) {
          const existingItem = worldState.getItem(validatedCampaignId, cleanCode);
          if (existingItem === null) {
            throw new RangeError(`${PedantService.#Messages.StructuredTargetNotFoundPrefix}${cleanCode}`);
          }
          if (trimmedStructuredReplacement === null) {
            worldState.deleteItem(validatedCampaignId, existingItem.id);
          } else {
            worldState.updateItem(validatedCampaignId, existingItem.id, {
              description: trimmedStructuredReplacement,
              pinned: true,
            });
          }
        } else if (structuredKind === defaults.RelationshipCategory) {
          const existingRelationship = worldState.getRelationship(validatedCampaignId, cleanCode);
          if (existingRelationship === null) {
            throw new RangeError(`${PedantService.#Messages.StructuredTargetNotFoundPrefix}${cleanCode}`);
          }
          if (trimmedStructuredReplacement === null) {
            worldState.deleteRelationship(validatedCampaignId, existingRelationship.id);
          } else {
            worldState.upsertRelationship(validatedCampaignId, {
              fromKind: existingRelationship.fromKind,
              fromRef: existingRelationship.fromRef,
              fromLabel: existingRelationship.fromLabel,
              toKind: existingRelationship.toKind,
              toRef: existingRelationship.toRef,
              toLabel: existingRelationship.toLabel,
              bond: trimmedStructuredReplacement,
              temperature: existingRelationship.temperature,
              visibility: existingRelationship.visibility,
              knowers: existingRelationship.knowers,
              pinned: true,
            });
          }
          worldState.clearTurnSnapshots(validatedCampaignId);
        } else if (structuredKind === defaults.RelationshipFacetCategory) {
          const existingFacet = worldState.getFacet(validatedCampaignId, cleanCode);
          if (existingFacet === null) {
            throw new RangeError(`${PedantService.#Messages.StructuredTargetNotFoundPrefix}${cleanCode}`);
          }
          if (trimmedStructuredReplacement === null) {
            worldState.deleteFacet(validatedCampaignId, existingFacet.id);
          } else {
            worldState.updateFacet(validatedCampaignId, existingFacet.id, {
              text: trimmedStructuredReplacement,
              pinned: true,
            });
          }
          worldState.clearTurnSnapshots(validatedCampaignId);
        } else if (structuredKind === defaults.RelationshipMilestoneCategory) {
          const existingMilestone = worldState.getMilestone(validatedCampaignId, cleanCode);
          if (existingMilestone === null) {
            throw new RangeError(`${PedantService.#Messages.StructuredTargetNotFoundPrefix}${cleanCode}`);
          }
          if (trimmedStructuredReplacement === null) {
            worldState.deleteMilestone(validatedCampaignId, existingMilestone.id);
          } else {
            worldState.updateMilestone(validatedCampaignId, existingMilestone.id, {
              summary: trimmedStructuredReplacement,
              pinned: true,
            });
          }
          worldState.clearTurnSnapshots(validatedCampaignId);
        } else {
          const existingPact = worldState.getPact(validatedCampaignId, cleanCode);
          if (existingPact === null) {
            throw new RangeError(`${PedantService.#Messages.StructuredTargetNotFoundPrefix}${cleanCode}`);
          }
          if (trimmedStructuredReplacement === null) {
            worldState.deletePact(validatedCampaignId, existingPact.id);
          } else {
            worldState.updatePact(validatedCampaignId, existingPact.id, {
              summary: trimmedStructuredReplacement,
              pinned: true,
            });
          }
        }
        return this.#store.resolveFinding(validatedCampaignId, findingId, FindingStatus.Ruled);
      });
    }

    const loaded = this.#scribeService.loadState(validatedCampaignId);
    const { log, turns, messages, lastTurnSeq, dirty } = loaded;
    let state = loaded.state;
    const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const fingerprints = new Map(messages.map((message) => [message.id, message.fingerprint]));
    const domainSources = {
      characters:
        typeof this.#scribeService.listAllCharacters === PedantService.#Defaults.FunctionType
          ? this.#scribeService.listAllCharacters(validatedCampaignId)
          : [],
      encounterNpcs:
        typeof this.#store.listAllEncounterNpcs === PedantService.#Defaults.FunctionType
          ? this.#store.listAllEncounterNpcs(validatedCampaignId)
          : [],
    };

    if (action === FindingStatus.Told) {
      if (finding.kind !== FindingKind.SecretLeak) {
        throw new RangeError(PedantService.#Messages.ToldKindError);
      }
      if (typeof finding.factId !== 'string' || finding.factId.trim().length === 0) {
        throw new Error('Cannot apply Told resolution without finding.factId.');
      }
      if (typeof finding.speakerCharacterId !== 'string' || finding.speakerCharacterId.trim().length === 0) {
        throw new Error('Cannot apply Told resolution without finding.speakerCharacterId.');
      }
      const speakerCharacter = this.#store.getCharacter(validatedCampaignId, finding.speakerCharacterId);
      if (speakerCharacter === null) {
        throw new Error(`Speaker character not found: ${finding.speakerCharacterId}`);
      }
      let speakerSubjectId = typeof speakerCharacter.scribeSubjectId === 'string' && speakerCharacter.scribeSubjectId.trim().length > 0
        ? speakerCharacter.scribeSubjectId.trim()
        : null;
      const subjectExists = speakerSubjectId !== null && state.subjects.some((subject) => {
        return subject.id === speakerSubjectId && subject.mergedInto === null;
      });
      if (speakerSubjectId === null || !subjectExists) {
        const excludeSubjectIds = new Set();
        for (const otherCharacter of this.#scribeService.listAllCharacters(validatedCampaignId)) {
          if (
            otherCharacter.id !== speakerCharacter.id &&
            typeof otherCharacter.scribeSubjectId === 'string' &&
            otherCharacter.scribeSubjectId.trim().length > 0
          ) {
            const trimmedId = otherCharacter.scribeSubjectId.trim();
            excludeSubjectIds.add(trimmedId);
            excludeSubjectIds.add(ScribeKnowledge.survivor(state, trimmedId));
          }
        }
        const synced = ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: speakerSubjectId,
          name: speakerCharacter.name,
          aliases: speakerCharacter.aliases,
          kind: ScribeCategory.SubjectKinds.Character,
          excludeSubjectIds,
        });
        speakerSubjectId = synced.subjectId;
        if (synced.changed) {
          state = ScribeReplay.run(log, order, null, fingerprints, null, null, messages, domainSources);
        }
      }
      ScribeLogCore.tell(log, state, {
        factId: finding.factId,
        speakerSubjectId,
      });
      this.#store.saveScribeBook(validatedCampaignId, {
        bookJson: JSON.stringify(log),
        lastTurnSeq,
        dirty,
      });
      if (speakerCharacter.scribeSubjectId !== speakerSubjectId) {
        this.#store.updateCharacter(validatedCampaignId, speakerCharacter.id, { scribeSubjectId: speakerSubjectId });
      }
      return this.#store.resolveFinding(validatedCampaignId, findingId, FindingStatus.Told);
    }

    const trimmedReplacement = typeof replacementText === 'string' && replacementText.trim().length > 0
      ? replacementText.trim()
      : null;

    if (trimmedReplacement !== null) {
      const existingFact = typeof finding.factId === 'string' && finding.factId.length > 0
        ? ScribeLogCore.lookup(state.facts, finding.factId)
        : undefined;
      if (
        existingFact !== undefined &&
        [ScribeReplay.Status.InForce, ScribeReplay.Status.Disputed, ScribeReplay.Status.Reported].includes(existingFact.status)
      ) {
        const preEditScope = ScribeCategory.scope(existingFact);
        const preEditForm = ScribeReplay.decisionForm(state, existingFact);
        const reported = existingFact.status === ScribeReplay.Status.Reported;
        const derivedBuildForm = existingFact.category === ScribeCategory.Names.Build
          ? ScribeCategory.derive({ category: existingFact.category, text: trimmedReplacement }).form
          : null;
        const switchesBuildForm = derivedBuildForm !== null && derivedBuildForm !== (preEditScope.form ?? preEditForm);
        let removedBeforePin = false;
        if (existingFact.text !== trimmedReplacement && !reported) {
          if (switchesBuildForm) {
            removedBeforePin = this.#removeFactForReplacement(log, state, existingFact);
          } else {
            try {
              ScribeLogCore.rule(log, state, {
                type: ScribeLogCore.Ruling.EditFact,
                fact: existingFact.id,
                expected: ScribeLogCore.editExpected(existingFact, state),
                text: trimmedReplacement,
              });
            } catch (editError) {
              if (
                editError.message.includes(PedantService.#Messages.CombineTwoFactsFragment) &&
                this.#removeFactForReplacement(log, state, existingFact)
              ) {
                removedBeforePin = true;
              } else {
                throw editError;
              }
            }
          }
          state = ScribeReplay.run(log, order, null, fingerprints, null, null, messages, domainSources);
        }
        const isFixed = ScribeLogCore.categoryKind(existingFact.category) === ScribeCategory.Kind.Fixed;
        const refreshedFact = ScribeLogCore.lookup(state.facts, existingFact.id);
        if (isFixed) {
          if (refreshedFact !== undefined && refreshedFact.status !== ScribeReplay.Status.Removed) {
            const baseScope = ScribeCategory.scope(refreshedFact);
            const preserveInheritedForm =
              (reported && existingFact.text !== trimmedReplacement) || baseScope.form === null;
            const pinScope = this.#buildPinScope(
              refreshedFact.category,
              baseScope,
              ScribeReplay.decisionForm(state, refreshedFact),
              trimmedReplacement,
              preserveInheritedForm,
            );
            ScribeLogCore.rule(log, state, {
              type: ScribeLogCore.Ruling.Pin,
              subject: refreshedFact.subject,
              category: refreshedFact.category,
              ...pinScope,
              target: null,
              text: trimmedReplacement,
              ...PedantService.#factScopeFields(refreshedFact),
            });
          } else if (removedBeforePin) {
            const pinScope = this.#buildPinScope(
              existingFact.category,
              preEditScope,
              preEditForm,
              trimmedReplacement,
              true,
            );
            ScribeLogCore.rule(log, state, {
              type: ScribeLogCore.Ruling.Pin,
              subject: ScribeKnowledge.survivor(state, existingFact.subject),
              category: existingFact.category,
              ...pinScope,
              target: null,
              text: trimmedReplacement,
              ...PedantService.#factScopeFields(existingFact),
            });
          }
        } else if (reported || removedBeforePin) {
          const resolvedSubjectId = ScribeKnowledge.survivor(state, existingFact.subject);
          const relationTarget = existingFact.category === ScribeCategory.Settings.RelationCategory
            ? this.#resolveRelationTarget(state, existingFact)
            : null;
          const alreadyInForce = state.facts.some((fact) => {
            return (
              fact.subject === resolvedSubjectId &&
              fact.status === ScribeReplay.Status.InForce &&
              fact.category === existingFact.category &&
              ScribeCategory.sameScope(fact, existingFact) &&
              fact.target === relationTarget &&
              ScribeCategory.same(fact.text, trimmedReplacement)
            );
          });
          if (!alreadyInForce) {
            ScribeLogCore.rule(log, state, {
              type: ScribeLogCore.Ruling.AddFact,
              subject: resolvedSubjectId,
              category: existingFact.category,
              target: relationTarget,
              text: trimmedReplacement,
              ...PedantService.#factScopeFields(existingFact),
              cite: null,
              position: PedantService.Settings.Zero,
            });
          }
        }
      } else {
        if (typeof finding.subjectId !== 'string' || finding.subjectId.trim().length === 0) {
          throw new Error('Cannot apply Ruled replacement without subjectId or live factId.');
        }
        const resolvedSubjectId = ScribeKnowledge.survivor(state, finding.subjectId.trim());
        const category = typeof finding.category === 'string' && finding.category.trim().length > 0
          ? finding.category.trim()
          : 'trait';
        const relationTarget = category === ScribeCategory.Settings.RelationCategory
          ? this.#resolveRelationTarget(state, existingFact)
          : null;
        if (ScribeLogCore.categoryKind(category) === ScribeCategory.Kind.Fixed) {
          ScribeLogCore.rule(log, state, {
            type: ScribeLogCore.Ruling.Pin,
            subject: resolvedSubjectId,
            category,
            target: null,
            text: trimmedReplacement,
            hidden: false,
          });
        } else {
          ScribeLogCore.rule(log, state, {
            type: ScribeLogCore.Ruling.AddFact,
            subject: resolvedSubjectId,
            category,
            target: relationTarget,
            text: trimmedReplacement,
            hidden: false,
            cite: null,
            position: 0,
          });
        }
      }
    } else if (typeof finding.factId === 'string' && finding.factId.trim().length > 0) {
      const targetFact = ScribeLogCore.lookup(state.facts, finding.factId.trim());
      if (targetFact === undefined) {
        throw new RangeError(`Fact not found: ${finding.factId}`);
      }
      if (targetFact.made) {
        this.#revokePinEntry(log, targetFact.id);
      } else {
        ScribeLogCore.rule(log, state, {
          type: ScribeLogCore.Ruling.RemoveFact,
          fact: targetFact.id,
        });
      }
    } else if (
      finding.kind === FindingKind.NameMismatch &&
      typeof finding.subjectId === 'string' &&
      finding.subjectId.trim().length > 0 &&
      finding.quote.trim().length > 0
    ) {
      const resolvedSubjectId = ScribeKnowledge.survivor(state, finding.subjectId.trim());
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: resolvedSubjectId,
        category: ScribeLogCore.Settings.AkaCategory,
        target: null,
        text: finding.quote.trim(),
        hidden: false,
        cite: null,
        position: 0,
      });
    } else {
      throw new Error('Cannot resolve finding as Ruled without factId or replacementText.');
    }

    this.#store.saveScribeBook(validatedCampaignId, {
      bookJson: JSON.stringify(log),
      lastTurnSeq,
      dirty,
    });
    return this.#store.resolveFinding(validatedCampaignId, findingId, FindingStatus.Ruled);
  }

  /**
   * @param {string} category
   * @param {object} baseScope
   * @param {string | null} inheritedForm
   * @param {string} trimmedReplacement
   * @param {boolean} preserveInheritedForm
   * @returns {object}
   */
  #buildPinScope(category, baseScope, inheritedForm, trimmedReplacement, preserveInheritedForm) {
    if (category !== ScribeCategory.Names.Build) {
      return baseScope;
    }
    const derivedReplacement = ScribeCategory.derive({
      category,
      text: trimmedReplacement,
    });
    if (derivedReplacement.form !== null) {
      return { form: derivedReplacement.form, dimension: derivedReplacement.dimension };
    }
    const pinScope = { ...baseScope };
    if (preserveInheritedForm && pinScope.form == null && inheritedForm !== null) {
      pinScope.form = inheritedForm;
    }
    if (derivedReplacement.dimension !== null) {
      pinScope.dimension = derivedReplacement.dimension;
    }
    return pinScope;
  }

  /**
   * @param {object} log
   * @param {object} state
   * @param {object} existingFact
   * @returns {boolean}
   * @throws {Error}
   */
  #removeFactForReplacement(log, state, existingFact) {
    if (!ScribeLogCore.unnamed(existingFact)) {
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.RemoveFact,
        fact: existingFact.id,
      });
      return true;
    }
    if (existingFact.made) {
      this.#revokePinEntry(log, existingFact.id);
      return true;
    }
    return false;
  }

  /**
   * @param {object} state
   * @param {object | undefined} existingFact
   * @returns {string}
   * @throws {Error}
   */
  #resolveRelationTarget(state, existingFact) {
    const stringType = PedantService.#Defaults.StringType;
    const zero = PedantService.Settings.Zero;
    let relationTarget = null;
    if (typeof existingFact?.target === stringType && existingFact.target.trim().length > zero) {
      relationTarget = ScribeKnowledge.survivor(state, existingFact.target.trim());
    } else if (typeof existingFact?.targetText === stringType && existingFact.targetText.trim().length > zero) {
      relationTarget = this.#findSubject(state, existingFact.targetText)?.id ?? null;
    }
    if (relationTarget === null) {
      throw new Error(PedantService.#Messages.MissingRelationTargetError);
    }
    return relationTarget;
  }

  /**
   * @param {object} log
   * @param {string} factId
   * @returns {void}
   * @throws {Error}
   */
  #revokePinEntry(log, factId) {
    const pinEntry = log.entries.find((entry) => {
      return (
        entry.kind === ScribeLogCore.Kind.Operator &&
        !entry.withdrawn &&
        entry.operations.some((operation) => operation.type === ScribeLogCore.Ruling.Pin && operation.fact === factId)
      );
    });
    if (pinEntry === undefined) {
      throw new Error(`${PedantService.#Messages.MissingPinEntryPrefix}${factId}.`);
    }
    ScribeLogCore.revoke(log, pinEntry.sequence);
  }

  /**
   * @param {string} campaignId
   * @returns {{dismissed: number}}
   * @throws {RangeError}
   */
  dismissAllOpenFindings(campaignId) {
    const validatedCampaignId = this.#assertCampaignId(campaignId);
    return this.#store.dismissAllOpenFindings(validatedCampaignId);
  }

  /**
   * @param {string} campaignId
   * @param {string} turnId
   * @returns {ReadonlyArray<object>}
   * @throws {Error}
   */
  reassessTurnFindings(campaignId, turnId) {
    const validatedCampaignId = this.#assertCampaignId(campaignId);
    const turn = this.#store.getTurn(validatedCampaignId, turnId);
    if (turn === null) {
      throw new RangeError(`${PedantService.#Messages.TurnNotFoundPrefix}${turnId}`);
    }
    const openFindings = this.#store.listOpenFindingsForTurn(validatedCampaignId, turnId);
    if (openFindings.length === PedantService.Settings.Zero) {
      return Object.freeze([]);
    }
    const message = PedantService.#messageForTurn(turn, null, null);
    const fixedFindings = [];
    for (const finding of openFindings) {
      if (finding.quote.length === PedantService.Settings.Zero) {
        continue;
      }
      let stillThere;
      if (finding.kind === FindingKind.NameMismatch) {
        stillThere = PedantService.#appearsInReply(message, finding.quote, { wordsOnly: true });
      } else {
        stillThere = PedantService.#appearsInReply(message, finding.quote) || (
          finding.kind === FindingKind.SecretLeak &&
          message.blocks.some((block) => block.text.includes(finding.quote))
        );
      }
      if (!stillThere) {
        fixedFindings.push(
          this.#store.resolveFinding(validatedCampaignId, finding.id, FindingStatus.FixedByHand),
        );
      }
    }
    return Object.freeze(fixedFindings);
  }

  /**
   * @param {string} campaignId
   * @returns {string}
   * @throws {RangeError}
   */
  #assertCampaignId(campaignId) {
    if (typeof campaignId !== 'string' || campaignId.trim().length <= PedantService.Settings.Zero) {
      throw new RangeError(PedantService.#Messages.InvalidCampaignId);
    }
    return campaignId.trim();
  }

  /**
   * @param {object} state
   * @param {string} written
   * @returns {object | null}
   */
  #findSubject(state, written) {
    const active = state.subjects.filter((subject) => subject.mergedInto === null);
    const direct = active.filter((subject) => subject.id === written || subject.label === written);
    if (direct.length === 1) {
      return direct[0];
    }
    let undressed = written.replace(/\p{Cf}/gu, '').replace(/\t/gu, ' ').replace(/[\s\p{Cc}]+/gu, ' ').trim();
    for (let pass = 0; pass < 4; pass += 1) {
      const next = undressed
        .replace(/^(\*\*|\*|_|`)([\s\S]*)\1$/u, '$2')
        .trim()
        .replace(/^["'“‘]([\s\S]*)["'”’]$/u, '$1')
        .trim()
        .replace(/^(?:\.\.\.|…)/u, '')
        .trim()
        .replace(/(?:\.\.\.|…)$/u, '')
        .trim();
      if (next === undressed) {
        break;
      }
      undressed = next;
    }
    const named = active.filter((subject) => subject.id === undressed || subject.label === undressed);
    if (named.length === 1) {
      return named[0];
    }
    const matches = active.filter((subject) => {
      return subject.name === undressed || subject.aka.includes(undressed);
    });
    return matches.length === 1 ? matches[0] : null;
  }

  /**
   * @param {object} message
   * @param {string} quote
   * @param {ReadonlyArray<object>} allCharacters
   * @param {string} [subjectName]
   * @returns {string | null}
   */
  #findSpeakerCharacterIdForQuote(message, quote, allCharacters, subjectName = '') {
    if (typeof quote !== 'string' || quote.trim().length === 0) {
      return null;
    }
    const settings = PedantService.Settings;
    const quoteWords = ScribeText.words(quote).join(settings.Space);
    const subjectTokens = typeof subjectName === 'string' && subjectName.trim().length > 0
      ? ScribeText.words(subjectName)
      : [];
    const characterBlocks = message.blocks.filter((block) => block.role === ScribeIntakeAdapter.Role.Character);

    let bestCharacterId = null;
    let bestScore = -1;

    for (const block of characterBlocks) {
      const matchesSubstring = block.text.includes(quote);
      const blockWords = ScribeText.words(block.text).join(settings.Space);
      const matchesWords = PedantService.#containsWordSequence(blockWords, quoteWords);
      if (!matchesSubstring && !matchesWords) {
        continue;
      }

      let candidateId = null;
      if (typeof block.characterId === 'string' && block.characterId.length > 0) {
        candidateId = block.characterId;
      } else {
        const blockNorm = ScribeText.normaliseName(block.speaker);
        const matchedChar = allCharacters.find((character) => {
          return [character.name, ...(character.aliases ?? [])].some(
            (alias) => ScribeText.normaliseName(alias) === blockNorm,
          );
        });
        if (matchedChar !== undefined) {
          candidateId = matchedChar.id;
        }
      }
      if (candidateId === null) {
        continue;
      }

      let score = matchesSubstring ? 4 : 2;
      if (subjectTokens.length > 0) {
        const mentionsSubject = subjectTokens.some((token) => PedantService.#containsWordSequence(blockWords, token));
        if (mentionsSubject) {
          score += 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestCharacterId = candidateId;
      }
    }

    return bestCharacterId;
  }
}
