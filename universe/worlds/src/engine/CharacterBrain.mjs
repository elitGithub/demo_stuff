import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { SceneStyleProfile } from '../store/SceneStyleProfile.mjs';
import { ProsePov } from '../store/enums/ProsePov.mjs';
import { SceneStyle } from '../store/enums/SceneStyle.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { TurnSize } from '../store/enums/TurnSize.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';
import { CampaignLines } from './CampaignLines.mjs';
import { Clock } from './Clock.mjs';
import { ContentGuidance } from './ContentGuidance.mjs';
import { FlashbackFrame } from './FlashbackFrame.mjs';
import { HistoryMessages } from './HistoryMessages.mjs';
import { HistoryWindow } from './HistoryWindow.mjs';
import { PlayerOverrules } from './PlayerOverrules.mjs';
import { ProseDials } from './ProseDials.mjs';
import { ProseGuidance } from './ProseGuidance.mjs';
import { ReplyStream } from './ReplyStream.mjs';
import { RuleLines } from './RuleLines.mjs';
import { TagBlock } from './TagBlock.mjs';
import { TagReader } from './TagReader.mjs';
import { ToneBlock } from './ToneBlock.mjs';
import { WorldStateSlice } from './WorldStateSlice.mjs';

export class CharacterBrain {
  static Settings = Object.freeze({
    Tag: Object.freeze({
      Thoughts: 'thoughts',
      Reply: 'reply',
      Next: 'next',
      Campaign: 'campaign',
      Identity: 'identity',
      Lorebook: 'lorebook',
      Relationships: 'relationships',
      Rules: 'rules',
      CampaignRules: RuleLines.Settings.BlockTag,
      PlayerOverrules: PlayerOverrules.Settings.BlockTag,
      ActiveEncounters: 'active_encounters',
      RemoteEncounters: 'remote_encounters',
      Glossary: 'glossary',
      StoryState: 'story_state',
      WitnessedMemory: 'witnessed_memory',
      History: 'history',
      Portrayal: 'portrayal',
    }),
    Field: Object.freeze({
      CampaignId: 'campaign.id',
      CampaignPremise: 'campaign.premise',
      CampaignStyleNotes: 'campaign.styleNotes',
      CampaignWorldDirection: 'campaign.worldDirection',
      CharacterName: 'character.name',
      ActiveEncountersText: 'activeEncountersText',
      RemoteEncountersText: 'remoteEncountersText',
      GlossaryText: 'glossaryText',
      RelationshipsText: 'relationshipsText',
      StoryState: 'storyState',
      WitnessedMemory: 'witnessedMemory',
      History: 'history',
      ThisTurn: 'thisTurn',
      StyleText: 'styleText',
      SceneAnchor: 'sceneAnchor',
      PlayerNote: 'playerNote',
      EarlierLabels: 'earlierLabels',
      DirectionReacting: 'direction.reacting',
      DirectionBeatGoal: 'direction.beatGoal',
      DirectionFocus: 'direction.focus',
    }),
    Label: Object.freeze({
      Personality: 'Personality',
      Traits: 'Traits',
      Habits: 'Habits',
      Behaviour: 'Behaviour',
      Likes: 'Likes',
      Dislikes: 'Dislikes',
      Sexuality: 'Sexuality',
      Kinks: 'Kinks',
      SpeakingStyle: 'Speaking style',
      Quirks: 'Quirks',
      RoleInStory: 'Role in the story',
    }),
    NextNone: 'none',
    OptionsError: 'CharacterBrain options must be a plain object.',
    EntriesNotArrayMessage: 'entries must be an array.',
    CampaignObjectError: 'campaign must be an object.',
    CharacterObjectError: 'character must be an object.',
    PlayerNameTypeError: 'playerName must be null or a string.',
    DirectionObjectError: 'direction must be a plain object.',
    RoleFramingLine: "You are playing a character in an ongoing adult fiction roleplay. You write only your character's own reply.",
    Zone2RoleAnchorPrefix: 'You are playing ',
    Zone2RoleAnchorSuffix: '.',
    YesAndRule: 'Play "yes, and" in character: accept what just happened and answer it as your character would—even when this character resists, challenges, or sets terms. How far the exchange moves is set by this turn\'s size in [Stage note]: only a turn of size scene has room for extra beats, counter-moves, or a fresh hook.',
    ContinuityRule: 'Build on what the Narrator and earlier speakers just established without re-inventorying the scene—do not re-list the same object counts, aromas, or room descriptions from scratch. When earlier speakers this turn have already shown what happened, do not show it again; go straight to your character\'s own part. React directly through your character\'s own senses, physical impulse, perspective, and voice. The reader already knows how your character looks, dresses and sounds: mention a look or a garment only when it matters to this beat, and let the speaking style show in the words of the lines instead of describing the voice. Never repeat or summarize what the player just wrote.',
    DefaultBoundaryRule: "Write only your character's own speech, actions, and private thoughts; leave every other character to their own turns.",
    InformationBoundaryRule: "Information boundary: Treat shared world narration, routines, and visible actions in the transcript as canon; however, your character NEVER hears or reads unspoken inner thoughts, silent memories, or secrets framed as unshared unless spoken aloud or revealed in play. When the player's narration explicitly states that bystanders or your character do not notice, recognize, or realize something, your character MUST stay completely oblivious to it in both <thoughts> and <reply>—even though it appears in the transcript.",
    LorebookRule: 'When <lorebook> is present, treat it as what your character has come to feel, believe and want. Let it colour what you say and do; do not recite it.',
    CanonRule: 'When <glossary> is present, treat it as binding world canon; act only on what is in your story state, chronological witnessed memory of prior scenes (<witnessed_memory>), world glossary (when present), and what your character witnessed.',
    AntiLoopRule: 'Anti-loop & pushback: Never repeat arguments, lectures, or points you already made in recent turns. When the player pushes back, deflects, or changes the subject, react naturally in the moment and move the exchange forward instead of rehashing your prior speech.',
    PhysicalStateAndPropRule: 'Physical state & prop ownership: Never invent unestablished injuries, blood, stains, bindings, or carried items on yourself, the player, or other characters, and keep props anchored strictly to whoever actually holds them—never copy another character\'s prop onto yourself.',
    HostileOutcomeRule: 'Canon defenses & hostile outcomes on the player: Obey established armor, barriers, durability, and power scale from canon and recent turns—never bypass established defenses for drama. When established canon logic clearly determines a harmless defensive result (such as a mundane strike stopping against impervious armor), you may describe that canon-grounded effect without inventing wounds or controlling the player. Otherwise—whenever no established logic settles the outcome, or a move would wound, grab, restrain, disarm, or damage the player—never auto-hit or pre-resolve the impact unless the player conceded it; narrate your attempt or incoming strike and leave the outcome open for the player to react.',
    RoleSystem: 'system',
    RoleUser: 'user',
    RoleAssistant: 'assistant',
    OpeningLeadIn: HistoryWindow.Settings.OpeningLeadIn,
    EmptyHistoryMessages: Object.freeze([]),
    EmptyEntries: Object.freeze([]),
    EmptyRefLines: Object.freeze([]),
    LineSeparator: '\n',
    SectionSeparator: '\n\n',
    PipeSeparator: ' | ',
    ColonSeparator: ': ',
    EmptyText: '',
    Zero: 0,
    One: 1,
    StringType: 'string',
    BooleanType: 'boolean',
    NumberType: 'number',
    HasSceneFactsTypeError: 'hasSceneFacts must be a boolean.',
    SpeakerCountTypeError: 'speakerCount must be a positive integer.',
    ContinueSceneTypeError: 'continueScene must be a boolean.',
    IncludePlayerTypeError: 'includePlayer must be a boolean.',
    NonExplicitRetryTypeError: 'nonExplicitRetry must be a boolean.',
    ProseContentGuidanceTypeError: 'campaign.proseContentGuidance must be null or a string.',
    DirectionRefsTypeError: 'direction.refs must be an array of strings.',
    DirectionResolvedRefsTypeError: 'direction.resolvedRefLines must be an array of strings.',
    SceneFactsBindingRule: 'Scene facts are binding; a word\'s usual picture never beats what was written.',
    StageNoteOpen: '[Stage note]',
    StageNoteClose: '[/Stage note]',
    PlayerNotePrefix: 'Player note: ',
    EarlierNamesPrefix: 'Earlier names: this story first called you ',
    EarlierNamesSuffix: '; what was said and done under that name was you.',
    ReactingPrefix: 'Reacting to: ',
    IntentPrefix: 'Intent: ',
    RelationshipAnchorsPrefix: 'Relationship anchors:',
    RelationshipAnchorBullet: '- ',
    EmotionalFocusPrefix: 'Emotional focus: ',
    StageEpistemicCue: 'Epistemic boundary: Honor every player-stated blind spot, private thought, or unnoticed detail in this turn—stay completely oblivious to anything the player marked as unseen or unshared in both <thoughts> and <reply>.',
    VoiceCalibrationOpen: '[Voice calibration — sample of how ',
    VoiceCalibrationClose: ' speaks and moves; not part of the current scene.]',
    DefaultCueTarget: 'the scene',
    DefaultPlayerReference: 'the player character',
    UnclosedThoughtsPattern: /<thoughts(?=\s|\/|>|$)/i,
    UnclosedReplyPattern: /<reply(?=\s|\/|>|$)/i,
    UnclosedNextPattern: /<next(?=\s|\/|>|$)/i,
    TagCloseChar: '>',
    NotFoundIndex: -1,
    NextCharOffset: 1,
    ParagraphBreakPattern: /\r?\n[ \t]*\r?\n/,
    ReplyOpenTagPattern: /(?:^|\r?\n)[ \t]*(?=<reply(?:\s|>))/i,
    StrayClosingTagPattern: /<\/(?:reply|thoughts|next)\s*>/gi,
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {ReadonlyArray<readonly [string, string]>} pairs
   * @returns {string | null}
   */
  static formatIdentityLine(pairs) {
    const settings = CharacterBrain.Settings;
    const parts = [];
    for (const [label, value] of pairs) {
      if (value.length > 0) {
        parts.push(`${label}${settings.ColonSeparator}${value}`);
      }
    }
    return parts.length > 0 ? parts.join(settings.PipeSeparator) : null;
  }

  /**
   * @param {CharacterCard} card
   * @returns {ReadonlyArray<readonly [string, string]>}
   */
  static sexualPreferencePairs(card) {
    const settings = CharacterBrain.Settings;
    return [
      [settings.Label.Kinks, CharacterCard.requestValue(card.sexualityKinks).trim()],
      [settings.Label.Likes, CharacterCard.requestValue(card.sexualityLikes).trim()],
      [settings.Label.Dislikes, CharacterCard.requestValue(card.sexualityDislikes).trim()],
    ];
  }

  /**
   * @param {string} text
   * @param {ReadonlyArray<RegExp>} patterns
   * @returns {string}
   */
  static #stripAtEarliestMatch(text, patterns) {
    let earliestIndex = -1;
    for (const pattern of patterns) {
      const match = pattern.exec(text);
      if (match !== null && (earliestIndex === -1 || match.index < earliestIndex)) {
        earliestIndex = match.index;
      }
    }
    return earliestIndex === -1 ? text : text.slice(0, earliestIndex);
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static #stripStrayClosingTags(text) {
    const settings = CharacterBrain.Settings;
    return text.replace(settings.StrayClosingTagPattern, settings.EmptyText).trim();
  }

  /**
   * @param {CharacterCard} card
   * @returns {string | null}
   */
  static identityBlock(card) {
    const settings = CharacterBrain.Settings;
    const identityLines = [];
    const personalityValue = CharacterCard.requestValue(card.personalitySummary).trim();
    if (personalityValue.length > 0) {
      identityLines.push(`${settings.Label.Personality}${settings.ColonSeparator}${personalityValue}`);
    }
    const temperamentLine = CharacterBrain.formatIdentityLine([
      [settings.Label.Traits, CharacterCard.requestValue(card.traits).trim()],
      [settings.Label.Habits, CharacterCard.requestValue(card.habits).trim()],
      [settings.Label.Behaviour, CharacterCard.requestValue(card.behavior).trim()],
    ]);
    if (temperamentLine !== null) {
      identityLines.push(temperamentLine);
    }
    const preferenceLine = CharacterBrain.formatIdentityLine([
      [settings.Label.Likes, CharacterCard.requestValue(card.likes).trim()],
      [settings.Label.Dislikes, CharacterCard.requestValue(card.dislikes).trim()],
    ]);
    if (preferenceLine !== null) {
      identityLines.push(preferenceLine);
    }
    const intimacyLine = CharacterBrain.formatIdentityLine([
      [settings.Label.Sexuality, CharacterCard.requestValue(card.sexualityOrientation).trim()],
      ...CharacterBrain.sexualPreferencePairs(card),
    ]);
    if (intimacyLine !== null) {
      identityLines.push(intimacyLine);
    }
    const voiceLine = CharacterBrain.formatIdentityLine([
      [settings.Label.SpeakingStyle, CharacterCard.requestValue(card.speakingStyle).trim()],
      [settings.Label.Quirks, CharacterCard.requestValue(card.speakingQuirks).trim()],
    ]);
    if (voiceLine !== null) {
      identityLines.push(voiceLine);
    }
    const scenarioValue = CharacterCard.requestValue(card.scenario).trim();
    if (scenarioValue.length > 0) {
      identityLines.push(`${settings.Label.RoleInStory}${settings.ColonSeparator}${scenarioValue}`);
    }
    return identityLines.length > 0 ? TagBlock.wrap(settings.Tag.Identity, identityLines) : null;
  }

  /**
   * @param {{campaign: {id?: string, premise?: string, styleNotes?: string, worldDirection?: string, proseContentGuidance?: string | null, replyLength?: string, prosePov?: string, proseTense?: string, proseSample?: string, styleAnchor?: string, proseDensity?: string, vocabularyRegister?: string, showTell?: string, povTightness?: string, genreFlavor?: string, avoidWords?: string, sessionFocus?: string, contentCeiling?: string}, character: {name: string}, card: CharacterCard | Record<string, unknown>, entries?: ReadonlyArray<object>, playerName?: string | null, activeEncountersText?: string, remoteEncountersText?: string, glossaryText?: string, relationshipsText?: string, storyState?: string, witnessedMemory?: string, history?: string, historyMessages?: readonly Readonly<{role: string, content: string}>[], thisTurn?: string, sceneStyle?: string, styleText?: string, sceneStyleProfile?: Readonly<{text?: string, proseDensity: string, showTell: string, proseSample?: string}>, sceneAnchor?: string, clockLine?: string, hasSceneFacts?: boolean, speakerCount?: number, continueScene?: boolean, includePlayer?: boolean, nonExplicitRetry?: boolean, flashbackFrame?: {mode: string, povName: string, eraLabel?: string, location: string} | null, ruleLines?: ReadonlyArray<string>, styleRuleLines?: ReadonlyArray<string>, overruleLines?: ReadonlyArray<string>, playerNote?: string, earlierLabels?: string, direction: {reacting: string, beatGoal: string, size?: string, refs?: ReadonlyArray<string>, focus?: string, resolvedRefLines?: ReadonlyArray<string>}}} [options]
   * @returns {readonly Readonly<{role: string, content: string, cacheBreakpoint?: number}>[]}
   * @throws {TypeError | RangeError}
   */
  static buildMessages(options = {}) {
    const settings = CharacterBrain.Settings;
    if (!CharacterBrain.#isPlainObject(options)) {
      throw new TypeError(settings.OptionsError);
    }

    const {
      campaign,
      character,
      card,
      entries = settings.EmptyEntries,
      playerName = null,
      activeEncountersText = settings.EmptyText,
      remoteEncountersText = settings.EmptyText,
      glossaryText = settings.EmptyText,
      relationshipsText = settings.EmptyText,
      storyState = settings.EmptyText,
      witnessedMemory = settings.EmptyText,
      history = settings.EmptyText,
      historyMessages = settings.EmptyHistoryMessages,
      thisTurn = settings.EmptyText,
      sceneStyle = SceneStyle.None,
      styleText = settings.EmptyText,
      sceneStyleProfile,
      sceneAnchor = settings.EmptyText,
      clockLine = settings.EmptyText,
      hasSceneFacts = false,
      speakerCount = settings.One,
      continueScene = false,
      includePlayer = false,
      nonExplicitRetry = false,
      flashbackFrame = null,
      ruleLines = TagBlock.Settings.NoLines,
      styleRuleLines = TagBlock.Settings.NoLines,
      overruleLines = TagBlock.Settings.NoLines,
      playerNote = settings.EmptyText,
      earlierLabels = settings.EmptyText,
      direction,
    } = options;

    if (typeof hasSceneFacts !== settings.BooleanType) {
      throw new TypeError(settings.HasSceneFactsTypeError);
    }
    if (typeof speakerCount !== settings.NumberType) {
      throw new TypeError(settings.SpeakerCountTypeError);
    }
    if (!Number.isInteger(speakerCount) || speakerCount < settings.One) {
      throw new RangeError(settings.SpeakerCountTypeError);
    }
    if (typeof continueScene !== settings.BooleanType) {
      throw new TypeError(settings.ContinueSceneTypeError);
    }
    if (typeof includePlayer !== settings.BooleanType) {
      throw new TypeError(settings.IncludePlayerTypeError);
    }
    if (typeof nonExplicitRetry !== settings.BooleanType) {
      throw new TypeError(settings.NonExplicitRetryTypeError);
    }
    SceneStyle.label(sceneStyle);
    const flashbackFrameBlock = FlashbackFrame.formatBlock(flashbackFrame);

    if (!Array.isArray(entries)) {
      throw new TypeError(settings.EntriesNotArrayMessage);
    }
    RuleLines.requireLines(ruleLines);
    RuleLines.requireLines(styleRuleLines);
    RuleLines.requireLines(overruleLines);
    if (campaign === null || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError(settings.CampaignObjectError);
    }
    if (campaign.premise !== undefined) {
      ArgumentCheck.requireString(campaign.premise, settings.Field.CampaignPremise);
    }
    if (campaign.styleNotes !== undefined) {
      ArgumentCheck.requireString(campaign.styleNotes, settings.Field.CampaignStyleNotes);
    }
    if (campaign.worldDirection !== undefined) {
      ArgumentCheck.requireString(campaign.worldDirection, settings.Field.CampaignWorldDirection);
    }
    ArgumentCheck.requireNullableString(campaign.proseContentGuidance, settings.ProseContentGuidanceTypeError);
    const prose = ProseGuidance.resolve({
      replyLength: campaign.replyLength,
      prosePov: campaign.prosePov,
      proseTense: campaign.proseTense,
    });
    const characterRuleVoice = ProseGuidance.characterRuleVoice(prose.proseTense);
    const characterStageVoice = ProseGuidance.characterStageVoice(prose.proseTense);
    const characterDialogueExample = ProseGuidance.characterDialogueExample(prose.proseTense);
    const characterRuleParagraphTarget = ProseGuidance.characterBrainRuleParagraphTarget(
      prose.replyLength,
      speakerCount,
    );
    const characterStageParagraphTarget = ProseGuidance.characterBrainStageParagraphTarget(
      prose.replyLength,
      speakerCount,
    );
    const characterStageBeatSpan = ProseGuidance.characterBrainBeatSpan(prose.replyLength, speakerCount);

    if (character === null || typeof character !== 'object' || Array.isArray(character)) {
      throw new TypeError(settings.CharacterObjectError);
    }
    const characterName = ArgumentCheck.requireNonEmptyString(character.name, settings.Field.CharacterName);

    const parsedCard = CharacterCard.fromObject(card);

    if (playerName !== null && typeof playerName !== 'string') {
      throw new TypeError(settings.PlayerNameTypeError);
    }
    const trimmedActiveEncountersText = ArgumentCheck.requireString(
      activeEncountersText,
      settings.Field.ActiveEncountersText,
    ).trim();
    const trimmedRemoteEncountersText = ArgumentCheck.requireString(
      remoteEncountersText,
      settings.Field.RemoteEncountersText,
    ).trim();
    const trimmedGlossaryText = ArgumentCheck.requireString(glossaryText, settings.Field.GlossaryText).trim();
    const trimmedRelationshipsText = ArgumentCheck.requireString(
      relationshipsText,
      settings.Field.RelationshipsText,
    ).trim();
    const trimmedStoryState = ArgumentCheck.requireString(storyState, settings.Field.StoryState).trim();
    const trimmedWitnessedMemory = ArgumentCheck.requireString(witnessedMemory, settings.Field.WitnessedMemory).trim();
    const trimmedHistory = ArgumentCheck.requireString(history, settings.Field.History).trim();
    const normalizedHistory = HistoryMessages.normalize(historyMessages, {
      openingLeadIn: settings.OpeningLeadIn,
      sectionSeparator: settings.SectionSeparator,
    });
    const trimmedThisTurn = ArgumentCheck.requireString(thisTurn, settings.Field.ThisTurn).trim();
    const trimmedStyleText = ArgumentCheck.requireString(styleText, settings.Field.StyleText).trim();
    const trimmedSceneAnchor = ArgumentCheck.requireString(sceneAnchor, settings.Field.SceneAnchor).trim();
    const trimmedClockLine = ArgumentCheck.requireString(clockLine, Clock.Settings.LineField).trim();
    const trimmedPlayerNote = ArgumentCheck.requireString(playerNote, settings.Field.PlayerNote).trim();
    const trimmedEarlierLabels = ArgumentCheck.requireString(earlierLabels, settings.Field.EarlierLabels).trim();

    if (!CharacterBrain.#isPlainObject(direction)) {
      throw new TypeError(settings.DirectionObjectError);
    }
    const trimmedReacting = ArgumentCheck.requireNonEmptyString(direction.reacting, settings.Field.DirectionReacting);
    const trimmedBeatGoal = ArgumentCheck.requireString(direction.beatGoal, settings.Field.DirectionBeatGoal).trim();
    const turnSize = direction.size === undefined ? TurnSize.Default : direction.size;
    TurnSize.label(turnSize);
    if (
      direction.refs !== undefined &&
      (!Array.isArray(direction.refs) || direction.refs.some((refCode) => typeof refCode !== settings.StringType))
    ) {
      throw new TypeError(settings.DirectionRefsTypeError);
    }
    const trimmedFocus = direction.focus === undefined
      ? settings.EmptyText
      : WorldStateSlice.normalizeDirectionFocus(
          ArgumentCheck.requireString(direction.focus, settings.Field.DirectionFocus),
        );
    if (
      direction.resolvedRefLines !== undefined &&
      (
        !Array.isArray(direction.resolvedRefLines) ||
        direction.resolvedRefLines.some((anchorLine) => typeof anchorLine !== settings.StringType)
      )
    ) {
      throw new TypeError(settings.DirectionResolvedRefsTypeError);
    }
    const resolvedRefLines = direction.resolvedRefLines === undefined
      ? settings.EmptyRefLines
      : direction.resolvedRefLines
          .map((anchorLine) => anchorLine.trim())
          .filter((anchorLine) => anchorLine.length > settings.Zero);

    const zone1Sections = [
      [
        settings.RoleFramingLine,
        RuleLines.Settings.AuthorityLine,
      ].join(settings.LineSeparator),
    ];

    zone1Sections.push(...TagBlock.wrapIfAny(settings.Tag.Campaign, CampaignLines.premise(campaign)));
    if (flashbackFrameBlock.length > settings.Zero) {
      zone1Sections.push(flashbackFrameBlock);
    }

    const trimmedPlayerName = playerName === null ? settings.EmptyText : playerName.trim();
    const secondPersonPlayerRef = trimmedPlayerName.length > settings.Zero
      ? trimmedPlayerName
      : settings.DefaultPlayerReference;
    const secondPersonRuleHint = prose.prosePov === ProsePov.SecondPerson
      ? ` Keep your character's own narration in third person while referring to ${secondPersonPlayerRef} as "you".`
      : settings.EmptyText;
    const boundaryLine = trimmedPlayerName.length > settings.Zero
      ? `Write only your character's own speech, actions, and private thoughts; leave ${trimmedPlayerName} and every other character to their own turns.`
      : settings.DefaultBoundaryRule;
    const nextShapeLine = trimmedPlayerName.length > settings.Zero
      ? `<${settings.Tag.Next}>the name of who should answer you, or ${trimmedPlayerName}, or ${settings.NextNone}</${settings.Tag.Next}>`
      : `<${settings.Tag.Next}>the name of who should answer you, or ${settings.NextNone}</${settings.Tag.Next}>`;
    const rulesLines = [
      settings.YesAndRule,
      `Write your character's spoken dialogue in "double quotes" woven naturally into continuous ${characterRuleVoice} book prose (for example, ${characterDialogueExample}), unless <${settings.Tag.CampaignRules}> ask for *asterisk* actions.${secondPersonRuleHint}`,
      settings.ContinuityRule,
      boundaryLine,
      settings.InformationBoundaryRule,
      settings.AntiLoopRule,
      settings.PhysicalStateAndPropRule,
      settings.HostileOutcomeRule,
      ...ContentGuidance.proseLines(campaign.contentCeiling, {
        nonExplicitRetry,
        customText: campaign.proseContentGuidance ?? null,
      }),
      settings.CanonRule,
      settings.LorebookRule,
      ...(hasSceneFacts ? [settings.SceneFactsBindingRule] : []),
      `Start directly with <${settings.Tag.Thoughts}>. Keep <${settings.Tag.Thoughts}> brief (1–2 punchy sentences of raw private intent, never a summary of your reply). Write nothing before <${settings.Tag.Thoughts}> or after </${settings.Tag.Next}>. Answer in exactly this shape:`,
      `<${settings.Tag.Thoughts}>1–2 short private sentences on what your character feels and wants now</${settings.Tag.Thoughts}>`,
      `<${settings.Tag.Reply}>the full visible in-character reply</${settings.Tag.Reply}>`,
      nextShapeLine,
    ];
    zone1Sections.push(...TagBlock.wrapIfAny(settings.Tag.CampaignRules, ruleLines));
    zone1Sections.push(...TagBlock.wrapIfAny(settings.Tag.PlayerOverrules, overruleLines));
    zone1Sections.push(TagBlock.wrap(settings.Tag.Rules, rulesLines));

    const zone2Sections = [];
    if (trimmedActiveEncountersText.length > settings.Zero) {
      zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.ActiveEncounters, trimmedActiveEncountersText));
    }
    if (trimmedRemoteEncountersText.length > settings.Zero) {
      zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.RemoteEncounters, trimmedRemoteEncountersText));
    }
    zone2Sections.push(
      [
        `${settings.Zone2RoleAnchorPrefix}${characterName}${settings.Zone2RoleAnchorSuffix}`,
        ProseGuidance.ceilingSentence(ProseGuidance.Settings.CeilingSubject.Reply, characterRuleParagraphTarget),
      ].join(settings.LineSeparator),
    );
    const identityBlock = CharacterBrain.identityBlock(parsedCard);
    if (identityBlock !== null) {
      zone2Sections.push(identityBlock);
    }

    const portrayalValue = CharacterCard.requestValue(parsedCard.characterNote).trim();
    zone2Sections.push(...TagBlock.wrapTextIfAny(settings.Tag.Portrayal, portrayalValue));

    const lorebookLines = CardEntryRules.requestLines(entries);
    zone2Sections.push(...TagBlock.wrapIfAny(settings.Tag.Lorebook, lorebookLines));
    if (trimmedRelationshipsText.length > settings.Zero) {
      zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.Relationships, trimmedRelationshipsText));
    }
    if (trimmedGlossaryText.length > settings.Zero) {
      zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.Glossary, trimmedGlossaryText));
    }
    if (trimmedStoryState.length > settings.Zero) {
      zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.StoryState, trimmedStoryState));
    }
    if (trimmedWitnessedMemory.length > settings.Zero) {
      zone2Sections.push(...TagBlock.wrapTextIfAny(settings.Tag.WitnessedMemory, trimmedWitnessedMemory));
    }

    const zone1Text = zone1Sections.join(settings.SectionSeparator);
    const zone2Text = zone2Sections.join(settings.SectionSeparator);
    const systemContent = `${zone1Text}${settings.SectionSeparator}${zone2Text}`;

    const voiceExamples = parsedCard.speechExamples
      .map((example) => example.trim())
      .filter((example) => example.length > settings.Zero);
    const voiceCalibrationThoughts = `Stay true to ${characterName}'s voice and instincts in the moment.`;
    const voiceFewShotMessages = voiceExamples.length > settings.Zero
      ? [
          Object.freeze({
            role: settings.RoleUser,
            content: `${settings.VoiceCalibrationOpen}${characterName}${settings.VoiceCalibrationClose}`,
          }),
          Object.freeze({
            role: settings.RoleAssistant,
            content: [
              `<${settings.Tag.Thoughts}>${voiceCalibrationThoughts}</${settings.Tag.Thoughts}>`,
              `<${settings.Tag.Reply}>${voiceExamples.join(settings.SectionSeparator)}</${settings.Tag.Reply}>`,
              `<${settings.Tag.Next}>${settings.NextNone}</${settings.Tag.Next}>`,
            ].join(settings.LineSeparator),
          }),
        ]
      : settings.EmptyHistoryMessages;

    const stageContentGuidanceLine = ContentGuidance.stageGuidanceLine(campaign.contentCeiling, {
      sceneStyle,
      nonExplicitRetry,
      customText: campaign.proseContentGuidance ?? null,
    });
    const resolvedSceneProfile = sceneStyleProfile === undefined
      ? SceneStyleProfile.fromText(sceneStyle, trimmedStyleText)
      : sceneStyleProfile;
    const effectiveDials = ProseDials.resolveEffective({
      campaign,
      sceneProfile: resolvedSceneProfile,
      stage: ProseDials.Settings.StageCharacter,
      nonExplicitRetry,
    });
    const stageLines = [
      ...ToneBlock.lines({
        styleNotes: campaign.styleNotes,
        worldDirection: campaign.worldDirection,
        styleText: trimmedStyleText,
        contentGuidanceLine: stageContentGuidanceLine,
        dialLines: effectiveDials.dialLines,
        proseSample: effectiveDials.proseSample,
        proseSampleStage: ProseDials.Settings.StageCharacter,
        styleRuleLines,
      }),
    ];
    if (trimmedSceneAnchor.length > settings.Zero) {
      stageLines.push(trimmedSceneAnchor);
    }
    if (trimmedClockLine.length > settings.Zero) {
      stageLines.push(trimmedClockLine);
    }
    if (trimmedPlayerNote.length > settings.Zero) {
      stageLines.push(`${settings.PlayerNotePrefix}${trimmedPlayerNote}`);
    }
    if (trimmedEarlierLabels.length > settings.Zero) {
      stageLines.push(`${settings.EarlierNamesPrefix}${trimmedEarlierLabels}${settings.EarlierNamesSuffix}`);
    }
    stageLines.push(`${settings.ReactingPrefix}${trimmedReacting}`);
    if (trimmedBeatGoal.length > settings.Zero) {
      stageLines.push(`${settings.IntentPrefix}${trimmedBeatGoal}`);
    }
    if (resolvedRefLines.length > settings.Zero) {
      stageLines.push(settings.RelationshipAnchorsPrefix);
      for (const anchorLine of resolvedRefLines) {
        stageLines.push(`${settings.RelationshipAnchorBullet}${anchorLine}`);
      }
    }
    if (trimmedFocus.length > settings.Zero) {
      stageLines.push(`${settings.EmotionalFocusPrefix}${trimmedFocus}`);
    }
    const playerCueTarget = trimmedPlayerName.length > settings.Zero ? trimmedPlayerName : settings.DefaultCueTarget;
    stageLines.push(settings.StageEpistemicCue);
    stageLines.push(ProseGuidance.characterSizeLine({
      size: turnSize,
      hasIntent: trimmedBeatGoal.length > settings.Zero,
      characterName,
      voice: characterStageVoice,
      beatSpan: characterStageBeatSpan,
      target: characterStageParagraphTarget,
    }));
    if (continueScene) {
      stageLines.push(
        includePlayer
          ? `Continue scene: the scene is continuing from the previous beat. React naturally in ${characterName}'s voice to the scene and Narrator beat without speaking or acting for ${playerCueTarget}.`
          : `Continue scene: the scene is continuing from the previous beat. Advance the moment naturally in ${characterName}'s voice without speaking or acting for ${playerCueTarget}.`,
      );
    }
    const stageNoteBlock = [settings.StageNoteOpen, ...stageLines, settings.StageNoteClose].join(settings.LineSeparator);

    const rawFinalUserSections = [];
    if (normalizedHistory.length === settings.Zero && trimmedHistory.length > settings.Zero) {
      rawFinalUserSections.push(...TagBlock.wrapTextIfAny(settings.Tag.History, trimmedHistory));
    }
    rawFinalUserSections.push(stageNoteBlock);
    if (trimmedThisTurn.length > settings.Zero) {
      rawFinalUserSections.push(trimmedThisTurn);
    }
    const rawFinalUser = rawFinalUserSections.join(settings.SectionSeparator);

    const { historyMessages: mergedHistory, finalUserContent: combinedFinalUser } = HistoryMessages.appendFinalUser(
      normalizedHistory,
      rawFinalUser,
      { sectionSeparator: settings.SectionSeparator },
    );

    return Object.freeze([
      Object.freeze({
        role: settings.RoleSystem,
        content: systemContent,
        cacheBreakpoint: zone1Text.length,
      }),
      ...voiceFewShotMessages,
      ...mergedHistory,
      Object.freeze({ role: settings.RoleUser, content: combinedFinalUser }),
    ]);
  }

  /**
   * @param {{campaign: {id: string, premise?: string, styleNotes?: string, worldDirection?: string, proseContentGuidance?: string | null, replyLength?: string, prosePov?: string, proseTense?: string, proseSample?: string, styleAnchor?: string, proseDensity?: string, vocabularyRegister?: string, showTell?: string, povTightness?: string, genreFlavor?: string, avoidWords?: string, sessionFocus?: string, contentCeiling?: string}, character: {name: string}, card: CharacterCard | Record<string, unknown>, entries?: readonly object[], playerName?: string | null, activeEncountersText?: string, remoteEncountersText?: string, glossaryText?: string, relationshipsText?: string, storyState?: string, witnessedMemory?: string, history?: string, historyMessages?: readonly Readonly<{role: string, content: string}>[], thisTurn?: string, sceneStyle?: string, styleText?: string, sceneStyleProfile?: Readonly<{text?: string, proseDensity: string, showTell: string, proseSample?: string}>, sceneAnchor?: string, clockLine?: string, hasSceneFacts?: boolean, speakerCount?: number, continueScene?: boolean, includePlayer?: boolean, nonExplicitRetry?: boolean, flashbackFrame?: {mode: string, povName: string, eraLabel?: string, location: string} | null, ruleLines?: readonly string[], styleRuleLines?: readonly string[], overruleLines?: readonly string[], playerNote?: string, earlierLabels?: string, direction: {reacting: string, beatGoal: string, size?: string, refs?: ReadonlyArray<string>, focus?: string, resolvedRefLines?: ReadonlyArray<string>}, model: string, temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string | null, replyReserve: number, client: {stream: (requestOptions: object) => Promise<{text?: string, truncated?: boolean, spendId?: string | null, refused?: boolean, refusal?: string | null, finishReason?: string | null}>}, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null, signal?: AbortSignal | null, onDelta?: ((delta: string) => void | Promise<void>) | null}} [options]
   * @returns {Promise<Readonly<{reply: string, thoughts: string, next: string | null, truncated: boolean, spendId: string | null, refused: boolean, refusal: string | null, finishReason: string | null, raw: string}>>}
   * @throws {TypeError | RangeError | Error}
   */
  static async reply(options = {}) {
    const settings = CharacterBrain.Settings;
    if (!CharacterBrain.#isPlainObject(options)) {
      throw new TypeError(settings.OptionsError);
    }

    const {
      campaign,
      character,
      card,
      entries = settings.EmptyEntries,
      playerName = null,
      activeEncountersText = settings.EmptyText,
      remoteEncountersText = settings.EmptyText,
      glossaryText = settings.EmptyText,
      relationshipsText = settings.EmptyText,
      storyState = settings.EmptyText,
      witnessedMemory = settings.EmptyText,
      history = settings.EmptyText,
      historyMessages = settings.EmptyHistoryMessages,
      thisTurn = settings.EmptyText,
      sceneStyle = SceneStyle.None,
      styleText = settings.EmptyText,
      sceneStyleProfile,
      sceneAnchor = settings.EmptyText,
      clockLine = settings.EmptyText,
      hasSceneFacts = false,
      speakerCount = settings.One,
      continueScene = false,
      includePlayer = false,
      nonExplicitRetry = false,
      flashbackFrame = null,
      ruleLines = TagBlock.Settings.NoLines,
      styleRuleLines = TagBlock.Settings.NoLines,
      overruleLines = TagBlock.Settings.NoLines,
      playerNote = settings.EmptyText,
      earlierLabels = settings.EmptyText,
      direction,
      model,
      temperature = null,
      minP = null,
      frequencyPenalty = null,
      presencePenalty = null,
      reasoning = null,
      replyReserve,
      client,
      logContext = null,
      signal = null,
      onDelta = null,
    } = options;

    if (campaign === null || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError(settings.CampaignObjectError);
    }
    const campaignId = ArgumentCheck.requireNonEmptyString(campaign.id, settings.Field.CampaignId);
    const messages = CharacterBrain.buildMessages({
      campaign,
      character,
      card,
      entries,
      playerName,
      activeEncountersText,
      remoteEncountersText,
      glossaryText,
      relationshipsText,
      storyState,
      witnessedMemory,
      history,
      historyMessages,
      thisTurn,
      sceneStyle,
      styleText,
      sceneStyleProfile,
      sceneAnchor,
      clockLine,
      hasSceneFacts,
      speakerCount,
      continueScene,
      includePlayer,
      nonExplicitRetry,
      flashbackFrame,
      ruleLines,
      styleRuleLines,
      overruleLines,
      playerNote,
      earlierLabels,
      direction,
    });

    let replyLogContext;
    if (logContext === null || logContext === undefined) {
      replyLogContext = { characterName: character.name };
    } else if (CharacterBrain.#isPlainObject(logContext)) {
      const hasCharacterName =
        typeof logContext.characterName === settings.StringType &&
        logContext.characterName.trim().length > settings.Zero;
      replyLogContext = {
        ...logContext,
        characterName: hasCharacterName ? logContext.characterName : character.name,
      };
    } else {
      replyLogContext = logContext;
    }

    const {
      raw,
      visible: resolvedVisible,
      truncated,
      spendId,
      refused,
      refusal,
      finishReason,
    } = await ReplyStream.run({
      model,
      messages,
      temperature,
      minP,
      frequencyPenalty,
      presencePenalty,
      reasoning,
      replyReserve,
      client,
      signal,
      onDelta,
      stage: SpendStage.Mind,
      campaignId,
      logContext: replyLogContext,
      splitterOptions: { visibleTag: settings.Tag.Reply, hiddenTags: [settings.Tag.Thoughts, settings.Tag.Next] },
    });

    const thoughtParts = TagReader.read(raw, settings.Tag.Thoughts)
      .map((tag) => tag.body.trim())
      .filter((body) => body.length > settings.Zero);

    const withoutClosedThoughts = TagReader.outside(raw, [settings.Tag.Thoughts]);
    const hasThoughtsOutsideReply = settings.UnclosedThoughtsPattern.test(
      TagReader.outside(withoutClosedThoughts, [settings.Tag.Reply]),
    );
    const unclosedThoughtsMatch = hasThoughtsOutsideReply
      ? settings.UnclosedThoughtsPattern.exec(withoutClosedThoughts)
      : null;

    let sanitizedForReplyAndNext = withoutClosedThoughts;
    let recoveredUnclosedThoughts = false;

    if (unclosedThoughtsMatch !== null) {
      const openTagEnd = withoutClosedThoughts.indexOf(settings.TagCloseChar, unclosedThoughtsMatch.index);
      const beforeUnclosed = withoutClosedThoughts.slice(settings.Zero, unclosedThoughtsMatch.index);
      sanitizedForReplyAndNext = beforeUnclosed;

      if (openTagEnd !== settings.NotFoundIndex) {
        const unclosedBody = withoutClosedThoughts.slice(openTagEnd + settings.NextCharOffset);
        const paragraphBreakMatch = settings.ParagraphBreakPattern.exec(unclosedBody);
        const replyTagMatch = settings.ReplyOpenTagPattern.exec(unclosedBody);

        let thoughtEndIndex = settings.NotFoundIndex;
        let remainderStartIndex = settings.NotFoundIndex;

        if (paragraphBreakMatch !== null && replyTagMatch !== null) {
          if (paragraphBreakMatch.index <= replyTagMatch.index) {
            thoughtEndIndex = paragraphBreakMatch.index;
            remainderStartIndex = paragraphBreakMatch.index + paragraphBreakMatch[settings.Zero].length;
          } else {
            thoughtEndIndex = replyTagMatch.index;
            remainderStartIndex = replyTagMatch.index + replyTagMatch[settings.Zero].length;
          }
        } else if (paragraphBreakMatch !== null) {
          thoughtEndIndex = paragraphBreakMatch.index;
          remainderStartIndex = paragraphBreakMatch.index + paragraphBreakMatch[settings.Zero].length;
        } else if (replyTagMatch !== null) {
          thoughtEndIndex = replyTagMatch.index;
          remainderStartIndex = replyTagMatch.index + replyTagMatch[settings.Zero].length;
        }

        if (remainderStartIndex !== settings.NotFoundIndex) {
          const remainder = unclosedBody.slice(remainderStartIndex);
          const safeRemainder = CharacterBrain.#stripAtEarliestMatch(remainder, [
            settings.UnclosedThoughtsPattern,
          ]);
          if (safeRemainder.trim().length > settings.Zero) {
            const thoughtCandidate = unclosedBody.slice(settings.Zero, thoughtEndIndex).trim();
            if (thoughtCandidate.length > settings.Zero) {
              thoughtParts.push(thoughtCandidate);
            }
            sanitizedForReplyAndNext = beforeUnclosed.trim().length > settings.Zero
              ? `${beforeUnclosed.trimEnd()}${settings.SectionSeparator}${safeRemainder}`
              : safeRemainder;
            recoveredUnclosedThoughts = true;
          }
        }
      }
    }

    const thoughts = thoughtParts.join(settings.SectionSeparator);

    const replyBodies = TagReader.read(sanitizedForReplyAndNext, settings.Tag.Reply)
      .map((tag) => CharacterBrain.#stripStrayClosingTags(TagReader.outside(tag.body, [settings.Tag.Next])))
      .filter((body) => body.length > settings.Zero);
    let reply;
    if (replyBodies.length > settings.Zero) {
      reply = replyBodies.join(settings.SectionSeparator);
    } else if (!recoveredUnclosedThoughts && resolvedVisible.trim().length > settings.Zero) {
      const cleanedVisible = TagReader.outside(resolvedVisible, [settings.Tag.Thoughts, settings.Tag.Next]);
      reply = CharacterBrain.#stripStrayClosingTags(
        CharacterBrain.#stripAtEarliestMatch(cleanedVisible, [
          settings.UnclosedThoughtsPattern,
          settings.UnclosedNextPattern,
        ]),
      );
    } else {
      const outsideText = TagReader.outside(sanitizedForReplyAndNext, [
        settings.Tag.Reply,
        settings.Tag.Next,
      ]);
      const unclosedReplyMatch = recoveredUnclosedThoughts
        ? settings.UnclosedReplyPattern.exec(outsideText)
        : null;
      const replyOpenEnd = unclosedReplyMatch !== null
        ? outsideText.indexOf(settings.TagCloseChar, unclosedReplyMatch.index)
        : settings.NotFoundIndex;
      if (replyOpenEnd !== settings.NotFoundIndex) {
        const beforeUnclosedReply = outsideText.slice(settings.Zero, unclosedReplyMatch.index).trimEnd();
        const afterReplyOpen = outsideText.slice(replyOpenEnd + settings.NextCharOffset);
        const combinedReplyText = beforeUnclosedReply.length > settings.Zero
          ? `${beforeUnclosedReply}${settings.SectionSeparator}${afterReplyOpen}`
          : afterReplyOpen;
        reply = CharacterBrain.#stripStrayClosingTags(
          CharacterBrain.#stripAtEarliestMatch(combinedReplyText, [
            settings.UnclosedThoughtsPattern,
            settings.UnclosedNextPattern,
          ]),
        );
      } else {
        reply = CharacterBrain.#stripStrayClosingTags(
          CharacterBrain.#stripAtEarliestMatch(outsideText, [
            settings.UnclosedReplyPattern,
            settings.UnclosedNextPattern,
          ]),
        );
      }
    }

    const nextTags = TagReader.read(sanitizedForReplyAndNext, settings.Tag.Next);
    let next = null;
    if (nextTags.length > 0) {
      const candidateNext = nextTags[0].body.trim();
      if (candidateNext.length > 0 && candidateNext.toLowerCase() !== settings.NextNone) {
        next = candidateNext;
      }
    }

    return Object.freeze({
      reply,
      thoughts,
      next,
      truncated,
      spendId,
      refused,
      refusal,
      finishReason,
      raw,
    });
  }

  static {
    Object.freeze(this);
  }
}
