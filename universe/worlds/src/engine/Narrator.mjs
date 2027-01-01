import { SceneStyleProfile } from '../store/SceneStyleProfile.mjs';
import { CampaignType } from '../store/enums/CampaignType.mjs';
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
import { SpeakerLabel } from './SpeakerLabel.mjs';
import { TagBlock } from './TagBlock.mjs';
import { ToneBlock } from './ToneBlock.mjs';

export class Narrator {
  static Settings = Object.freeze({
    Tag: Object.freeze({
      Campaign: 'campaign',
      SecretPremise: 'secret_premise',
      Rules: 'rules',
      CampaignRules: RuleLines.Settings.BlockTag,
      PlayerOverrules: PlayerOverrules.Settings.BlockTag,
      Player: 'player',
      PlayerVoice: 'player_voice',
      SceneState: 'scene_state',
      Glossary: 'glossary',
      ActiveEncounters: 'active_encounters',
      RemoteEncounters: 'remote_encounters',
      StoryState: 'story_state',
      Narration: 'narration',
    }),
    Field: Object.freeze({
      CampaignId: 'campaign.id',
      CampaignPremise: 'campaign.premise',
      CampaignSecretPremise: 'campaign.secretPremise',
      CampaignStyleNotes: 'campaign.styleNotes',
      CampaignWorldDirection: 'campaign.worldDirection',
      PlayerSummary: 'playerSummary',
      PlayerVoiceText: 'playerVoiceText',
      SceneStateText: 'sceneStateText',
      GlossaryText: 'glossaryText',
      ActiveEncountersText: 'activeEncountersText',
      RemoteEncountersText: 'remoteEncountersText',
      StoryState: 'storyState',
      ThisTurn: 'thisTurn',
      StyleText: 'styleText',
      SceneAnchor: 'sceneAnchor',
      Direction: 'direction',
      ForcedRelation: 'forcedRelation',
      StripText: 'text',
    }),
    RoleSystem: 'system',
    RoleUser: 'user',
    OpeningLeadIn: HistoryWindow.Settings.OpeningLeadIn,
    EmptyHistoryMessages: Object.freeze([]),
    EmptyCastNames: Object.freeze([]),
    LineSeparator: '\n',
    SectionSeparator: '\n\n',
    EmptyText: '',
    Zero: 0,
    StrayTagLinePattern: /^<[^<>]*>$/,
    ExcessBlankLinesPattern: /\n{3,}/g,
    CarriageReturnPattern: /\r\n?/g,
    SecondPersonAgencySentence:
      ' Address and refer to the player character as "you" without ever deciding what "you" say, choose, do, or think.',
    DefaultPlayerLabel: 'the player character',
    PlayerNameTypeError: 'playerName must be null or a string.',
    CastNamesTypeError: 'castNames must be an array of strings.',
    StageCastNamesTypeError: 'stageCastNames must be an array of strings.',
    SilentCastNamesTypeError: 'silentCastNames must be an array of strings.',
    OptionsError: 'Narrator options must be a plain object.',
    CampaignObjectError: 'campaign must be an object.',
    CastNameSeparator: ', ',
    StageNoteOpen: '[Stage note]',
    StageNoteClose: '[/Stage note]',
    IntentPrefix: 'Intent: ',
    EarlierNamesPrefix: 'Earlier names: ',
    EarlierNamesMiddle: ' was ',
    EarlierNamesSuffix: ' all along, a named cast member; never voice them.',
    EarlierNameCastKeys: Object.freeze(['name', 'labels']),
    EarlierNameCastTypeError: 'earlierNameCast must be an array of { name, labels } with non-empty strings.',
    EmptyEarlierNameCast: Object.freeze([]),
    StageCastPrefix: 'In-scene cast (they have their own turns—do not speak, answer direct questions, or act for them, even anonymously as "the woman"/"the stranger" or under @:): ',
    StageEpistemicCue: 'Epistemic boundary: Honor every player-stated blind spot, private thought, and unnoticed detail in this turn—never dramatize an unnoticed detail into an observable tell or let any NPC react to it.',
    SoloSecretRule: 'Secret boundaries: Treat <secret_premise> and private <player> details as GM-only knowledge—NPCs and walk-ons NEVER know, suspect, or reference them unless explicitly revealed in play.',
    EnsembleSecretRule: 'Secret boundaries: Treat <secret_premise> as GM-only knowledge—your narration is the shared sensory transcript read by every cast member, so NEVER reveal <secret_premise> or expose player-private observations as visible tells in prose, and walk-ons and non-cast NPCs NEVER know, suspect, or reference anything in <secret_premise> unless explicitly revealed in play.',
    RemoteEncountersRule: '<remote_encounters> are off-screen contacts communicating remotely (phone, text, radio, letter)—never describe them as physically present in the room, and honor their locked traits, manner, wants, and limit.',
    EpistemicRule: 'Information boundary: Treat shared world narration, established routines, and visible actions inside *asterisks* as canon relevant NPCs know or see; however, NPCs and walk-ons NEVER hear or read unspoken inner thoughts, silent memories, or secrets framed as unshared unless spoken aloud or revealed in play. When the player\'s narration states a detail is subtle, internal, or unnoticed by bystanders, NEVER amplify or dramatize it into loud observable tells (stumbles, sparks, obvious glitches, audible misfires) that expose it to others in the scene.',
    GlossaryKnowledgeDepthRule: 'Glossary knowledge depth: Only NPCs whose Knowledge domains match a Deep knowledge [domains: ...] entry know that specialist lore; ordinary walk-ons know common folklore only, and no NPC knows Secret notes.',
    PhysicalStateAndPropRule: 'Physical state & prop ownership: Ground sensory texture in the environment and established canon—never invent unestablished physical conditions, injuries, blood, stains, bindings, or carried items on the player or named cast members. Keep every prop and held object anchored strictly to the specific character holding or using it; never drift or copy one character\'s prop onto another.',
    HostileOutcomeRule: 'Canon defenses & hostile outcomes on the player: Obey established armor, barriers, durability, and power scale from canon and recent turns—mundane attacks never bypass established defenses for drama. When established canon logic clearly determines a harmless defensive result (such as an ordinary bolt stopping dead or glancing off impervious armor), you may narrate that canon-grounded effect without inventing wounds or controlling the player. Otherwise—whenever no established logic settles the outcome, or an attack would wound, grab, restrain, disarm, or damage the player—never auto-hit or pre-resolve the impact unless the player conceded it; narrate the attempt or incoming strike and pause for the player to react.',
    StringType: 'string',
    BooleanType: 'boolean',
    HasSceneFactsTypeError: 'hasSceneFacts must be a boolean.',
    HasCastRespondersTypeError: 'hasCastResponders must be a boolean.',
    ContinueSceneTypeError: 'continueScene must be a boolean.',
    IncludePlayerTypeError: 'includePlayer must be a boolean.',
    NonExplicitRetryTypeError: 'nonExplicitRetry must be a boolean.',
    IntentNamedTypeError: 'intentNamed must be a boolean.',
    ProseContentGuidanceTypeError: 'campaign.proseContentGuidance must be null or a string.',
    SceneFactsBindingRule: 'Scene facts are binding; a word\'s usual picture never beats what was written.',
    CastHandoffBoundaryRule: 'Cast handoff boundary: Named cast responders follow immediately—describe ONLY the physical environment, world effects, and walk-ons; NEVER narrate named cast members\' facial expressions, emotions, or reactions.',
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    return (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
    );
  }

  /**
   * @param {unknown} names
   * @param {string} errorMessage
   * @param {boolean} [dedupe]
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  static #normalizeNameList(names, errorMessage, dedupe = false) {
    const settings = Narrator.Settings;
    if (!Array.isArray(names) || names.some((entry) => typeof entry !== settings.StringType)) {
      throw new TypeError(errorMessage);
    }
    const normalized = [];
    const seenLower = new Set();
    for (const entry of names) {
      const trimmed = entry.trim();
      if (trimmed.length === settings.Zero) {
        continue;
      }
      if (dedupe) {
        const lower = trimmed.toLowerCase();
        if (seenLower.has(lower)) {
          continue;
        }
        seenLower.add(lower);
      }
      normalized.push(trimmed);
    }
    return Object.freeze(normalized);
  }

  /**
   * @param {string} text
   * @returns {string}
   * @throws {TypeError}
   */
  static stripStrayTagLines(text) {
    const settings = Narrator.Settings;
    const normalized = ArgumentCheck.requireString(text, settings.Field.StripText).replace(
      settings.CarriageReturnPattern,
      settings.LineSeparator,
    );
    const keptLines = normalized
      .split(settings.LineSeparator)
      .filter((line) => !settings.StrayTagLinePattern.test(line.trim()));
    return keptLines
      .join(settings.LineSeparator)
      .replace(settings.ExcessBlankLinesPattern, settings.SectionSeparator)
      .trim();
  }

  /**
   * @param {{campaign: {id?: string, premise?: string, secretPremise?: string, styleNotes?: string, worldDirection?: string, proseContentGuidance?: string | null, replyLength?: string, prosePov?: string, proseTense?: string, proseSample?: string, styleAnchor?: string, proseDensity?: string, vocabularyRegister?: string, showTell?: string, povTightness?: string, genreFlavor?: string, avoidWords?: string, sessionFocus?: string, contentCeiling?: string}, campaignType?: string, playerName?: string | null, playerSummary?: string, playerVoiceText?: string, sceneStateText?: string, glossaryText?: string, activeEncountersText?: string, remoteEncountersText?: string, storyState?: string, historyMessages?: readonly Readonly<{role: string, content: string}>[], thisTurn?: string, sceneStyle?: string, styleText?: string, sceneStyleProfile?: Readonly<{text?: string, proseDensity: string, showTell: string, proseSample?: string}>, sceneAnchor?: string, clockLine?: string, direction?: string, forcedRelation?: string, hasSceneFacts?: boolean, hasCastResponders?: boolean, continueScene?: boolean, includePlayer?: boolean, nonExplicitRetry?: boolean, flashbackFrame?: {mode: string, povName: string, eraLabel?: string, location: string} | null, ruleLines?: readonly string[], styleRuleLines?: readonly string[], overruleLines?: readonly string[], castNames?: readonly string[], stageCastNames?: readonly string[], silentCastNames?: readonly string[], earlierNameCast?: ReadonlyArray<{name: string, labels: string}>, turnSize?: string, intentNamed?: boolean}} [options]
   * @returns {readonly Readonly<{role: string, content: string, cacheable?: boolean, cacheBreakpoint?: number}>[]}
   * @throws {TypeError | RangeError}
   */
  static buildMessages(options = {}) {
    const settings = Narrator.Settings;
    if (!Narrator.#isPlainObject(options)) {
      throw new TypeError(settings.OptionsError);
    }

    const {
      campaign,
      campaignType = CampaignType.Ensemble,
      playerName = null,
      playerSummary = settings.EmptyText,
      playerVoiceText = settings.EmptyText,
      sceneStateText = settings.EmptyText,
      glossaryText = settings.EmptyText,
      activeEncountersText = settings.EmptyText,
      remoteEncountersText = settings.EmptyText,
      storyState = settings.EmptyText,
      historyMessages = settings.EmptyHistoryMessages,
      thisTurn = settings.EmptyText,
      sceneStyle = SceneStyle.None,
      styleText = settings.EmptyText,
      sceneStyleProfile,
      sceneAnchor = settings.EmptyText,
      clockLine = settings.EmptyText,
      direction = settings.EmptyText,
      forcedRelation = settings.EmptyText,
      hasSceneFacts = false,
      hasCastResponders = false,
      continueScene = false,
      includePlayer = false,
      nonExplicitRetry = false,
      flashbackFrame = null,
      ruleLines = TagBlock.Settings.NoLines,
      styleRuleLines = TagBlock.Settings.NoLines,
      overruleLines = TagBlock.Settings.NoLines,
      castNames = settings.EmptyCastNames,
      stageCastNames,
      silentCastNames = settings.EmptyCastNames,
      earlierNameCast = settings.EmptyEarlierNameCast,
      turnSize = TurnSize.Default,
      intentNamed,
    } = options;

    if (typeof hasSceneFacts !== settings.BooleanType) {
      throw new TypeError(settings.HasSceneFactsTypeError);
    }
    if (typeof hasCastResponders !== settings.BooleanType) {
      throw new TypeError(settings.HasCastRespondersTypeError);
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
    if (intentNamed !== undefined && typeof intentNamed !== settings.BooleanType) {
      throw new TypeError(settings.IntentNamedTypeError);
    }
    SceneStyle.label(sceneStyle);
    TurnSize.label(turnSize);
    const flashbackFrameBlock = FlashbackFrame.formatBlock(flashbackFrame);

    if (campaign === null || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError(settings.CampaignObjectError);
    }
    RuleLines.requireLines(ruleLines);
    RuleLines.requireLines(styleRuleLines);
    RuleLines.requireLines(overruleLines);
    const normalizedCastNames = Narrator.#normalizeNameList(castNames, settings.CastNamesTypeError, false);
    const normalizedStageCastNames = Narrator.#normalizeNameList(
      stageCastNames === undefined ? normalizedCastNames : stageCastNames,
      settings.StageCastNamesTypeError,
      true,
    );
    const normalizedSilentCastNames = Narrator.#normalizeNameList(
      silentCastNames,
      settings.SilentCastNamesTypeError,
      true,
    );
    const blockedStageCastNames = Narrator.#normalizeNameList(
      [...normalizedStageCastNames, ...normalizedSilentCastNames],
      settings.StageCastNamesTypeError,
      true,
    );
    if (
      !Array.isArray(earlierNameCast) ||
      !earlierNameCast.every((entry) => {
        return Narrator.#isPlainObject(entry) &&
          Object.keys(entry).every((key) => settings.EarlierNameCastKeys.includes(key)) &&
          settings.EarlierNameCastKeys.every(
            (key) => typeof entry[key] === settings.StringType && entry[key].trim().length > settings.Zero,
          );
      })
    ) {
      throw new TypeError(settings.EarlierNameCastTypeError);
    }
    CampaignType.label(campaignType);
    if (playerName !== null && typeof playerName !== 'string') {
      throw new TypeError(settings.PlayerNameTypeError);
    }
    if (campaign.premise !== undefined) {
      ArgumentCheck.requireString(campaign.premise, settings.Field.CampaignPremise);
    }
    let trimmedSecretPremise = settings.EmptyText;
    if (campaign.secretPremise !== undefined) {
      trimmedSecretPremise = ArgumentCheck.requireString(
        campaign.secretPremise,
        settings.Field.CampaignSecretPremise,
      ).trim();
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
    const narratorRuleVoice = ProseGuidance.narratorRuleVoice(prose.prosePov, prose.proseTense);
    const narratorStageVoice = ProseGuidance.narratorStageVoice(prose.prosePov, prose.proseTense);
    const soloRuleParagraphTarget = ProseGuidance.soloRuleParagraphTarget(prose.replyLength);
    const soloDialogueExample = ProseGuidance.soloDialogueExample(prose.proseTense);
    const ensembleRuleParagraphTarget = ProseGuidance.ensembleNarratorRuleParagraphTarget(
      prose.replyLength,
      hasCastResponders,
    );
    const secondPersonHint = prose.prosePov === ProsePov.SecondPerson
      ? settings.SecondPersonAgencySentence
      : settings.EmptyText;

    const trimmedPlayerName = playerName === null ? settings.EmptyText : playerName.trim();
    const playerRef = trimmedPlayerName.length > settings.Zero
      ? `${trimmedPlayerName} (${settings.DefaultPlayerLabel})`
      : settings.DefaultPlayerLabel;
    const playerShort = trimmedPlayerName.length > settings.Zero
      ? trimmedPlayerName
      : settings.DefaultPlayerLabel;
    const playerOwnershipRule = continueScene && includePlayer
      ? `Player agency (Include me opt-in for this turn): Advance the scene naturally from the previous beat and weave a brief, natural in-character reaction or short response (1–2 sentences) from ${playerShort} grounded in <player_voice> (when provided), without taking major plot decisions for ${playerShort}, and end on a clear opening for the player to act next.`
      : `Player agency: Write only the world, environment, and NPCs—leave ${playerShort}'s dialogue, choices, actions, and inner thoughts to the player. You may refer to ${playerShort} naturally when NPCs look at, address, or act toward ${playerShort}, and stop at a clear opening for the player to act next.`;

    const trimmedPlayerSummary = ArgumentCheck.requireString(playerSummary, settings.Field.PlayerSummary).trim();
    const trimmedPlayerVoice = ArgumentCheck.requireString(playerVoiceText, settings.Field.PlayerVoiceText).trim();
    const trimmedSceneStateText = ArgumentCheck.requireString(sceneStateText, settings.Field.SceneStateText).trim();
    const trimmedGlossaryText = ArgumentCheck.requireString(glossaryText, settings.Field.GlossaryText).trim();
    const trimmedActiveEncountersText = ArgumentCheck.requireString(
      activeEncountersText,
      settings.Field.ActiveEncountersText,
    ).trim();
    const trimmedRemoteEncountersText = ArgumentCheck.requireString(
      remoteEncountersText,
      settings.Field.RemoteEncountersText,
    ).trim();
    const trimmedStoryState = ArgumentCheck.requireString(storyState, settings.Field.StoryState).trim();
    const normalizedHistory = HistoryMessages.normalize(historyMessages, {
      openingLeadIn: settings.OpeningLeadIn,
      sectionSeparator: settings.SectionSeparator,
    });
    const trimmedThisTurn = ArgumentCheck.requireString(thisTurn, settings.Field.ThisTurn).trim();
    const trimmedStyleText = ArgumentCheck.requireString(styleText, settings.Field.StyleText).trim();
    const trimmedSceneAnchor = ArgumentCheck.requireString(sceneAnchor, settings.Field.SceneAnchor).trim();
    const trimmedClockLine = ArgumentCheck.requireString(clockLine, Clock.Settings.LineField).trim();
    const trimmedDirection = ArgumentCheck.requireString(direction, settings.Field.Direction).trim();
    const trimmedForcedRelation = ArgumentCheck.requireString(forcedRelation, settings.Field.ForcedRelation).trim();

    const isSolo = campaignType === CampaignType.Solo;
    const roleLine = isSolo
      ? 'You are the Game Master and voice of every non-player character in an ongoing solo adult fiction roleplay. Bring active NPCs to life through spoken dialogue, reactions, and actions woven with concrete scene prose; the player controls the player character.'
      : 'You are the Narrator and voice of walk-ons and non-cast NPCs in an ongoing adult fiction roleplay. Ground the scene in concrete prose and voice walk-ons or non-cast characters with active spoken dialogue and reactions while leaving named cast members to their own turns.';
    const zone1Sections = [[roleLine, RuleLines.Settings.AuthorityLine].join(settings.LineSeparator)];

    zone1Sections.push(...TagBlock.wrapIfAny(settings.Tag.Campaign, CampaignLines.premise(campaign)));
    zone1Sections.push(...TagBlock.wrapTextIfAny(settings.Tag.SecretPremise, trimmedSecretPremise));
    if (flashbackFrameBlock.length > settings.Zero) {
      zone1Sections.push(flashbackFrameBlock);
    }

    if (isSolo && trimmedPlayerSummary.length > settings.Zero) {
      const playerHeader = trimmedPlayerName.length > settings.Zero
        ? `Player character (${playerShort}, controlled by the player):`
        : 'Player character (controlled by the player):';
      zone1Sections.push(TagBlock.wrap(settings.Tag.Player, [playerHeader, trimmedPlayerSummary]));
    }
    if (continueScene && includePlayer && trimmedPlayerVoice.length > settings.Zero) {
      zone1Sections.push(...TagBlock.wrapTextIfAny(settings.Tag.PlayerVoice, trimmedPlayerVoice));
    }

    const ensembleCastBoundaryRule = normalizedCastNames.length > settings.Zero
      ? `2. Cast boundary: Never write dialogue, answers, choices, actions, or private thoughts for named cast members (${normalizedCastNames.join(settings.CastNameSeparator)})—they have their own turns right after yours. Never use @Name: for them, and never voice or answer for them anonymously (such as "the woman" or "the stranger") or inside @: narration.`
      : '2. Cast boundary: Never decide a named cast member\'s choices, dialogue, or private thoughts.';
    const rulesLines = isSolo
      ? [
          `1. Role & "Yes, and": You bring the world, active NPCs, and walk-ons to life while the player controls ${playerRef}. Embrace "yes, and"—accept what the player just introduced and take it forward. How far is set by this turn's size in [Stage note]: only a turn of size scene has room to expand with extra beats, props, and fresh hooks.`,
          `2. ${playerOwnershipRule}`,
          `3. Prose style & size: Write continuous ${narratorRuleVoice} book prose with double-quoted ("...") dialogue woven naturally into action (for example, ${soloDialogueExample}). Never prefix lines with Name: speaker labels and never wrap narration or actions in *asterisks*. ${ProseGuidance.ceilingSentence(ProseGuidance.Settings.CeilingSubject.Reply, soloRuleParagraphTarget)}${secondPersonHint}`,
          `4. Continuity & canon: Treat <glossary>, <scene_state>, and <active_encounters> as binding canon; never alter an active NPC's locked species, gender, age, appearance, or core manner, wants, and limit unless the player overrides them. Follow player-established facts, ${SpeakerLabel.PlayerNarratorName}: lines, walk-on lines, and OOC notes without contradiction. Never repeat or summarize what the player just wrote—pick up immediately with what happens next.`,
          '5. Stage note: The Intent in [Stage note] says what happens this turn and where to stop; the wording, gestures, and details are yours. Never echo it as prose.',
        ]
      : [
          `1. Role, "Yes, and" & walk-ons: Embrace "yes, and"—accept what the player just introduced and ground the room in sensory texture as far as this turn's size in [Stage note] allows. Voice walk-on or non-cast NPCs when they are already in the scene (listed in <active_encounters>), called or introduced by the player, or entering in [Stage note]—never invent uninvited visitors in a private or empty room. Drive active walk-on NPCs in <active_encounters> from their manner and wants within their limit while never voicing or using @Name: for named cast members. When a walk-on or unnamed NPC acts or speaks in a distinct beat (including recurring walk-ons like an innkeeper or slaver), start a new line with @Name: (such as @Slaver: or @Barkeep:) so both their action and double-quoted ("...") dialogue stay in their beat, woven in ${narratorRuleVoice} book prose; start a new line with @: to return to scene narration.`,
          ensembleCastBoundaryRule,
          `3. ${playerOwnershipRule}`,
          `4. Canon & stage note: Treat <glossary>, <story_state>, <active_encounters>, and any ${SpeakerLabel.PlayerNarratorName}: lines as binding canon; never alter an active walk-on's locked species, gender, age, appearance, or core manner/limit unless the player overrides them. The Intent in [Stage note] says what happens this turn and where to stop; never echo it as prose. Never repeat or summarize what the player just wrote.`,
          `5. Prose style & size: Write continuous ${narratorRuleVoice} book prose with double-quoted ("...") dialogue (no Name: speaker prefixes inside prose and no *asterisk* stage-direction blocks; use @Name: / @: on its own line only to switch between scene narration and walk-on beats).${secondPersonHint}`,
        ];
    if (trimmedForcedRelation.length > settings.Zero) {
      rulesLines.push(
        `Forced encounter disposition: Every newly arriving encounter NPC or walk-on starts with this attitude toward ${playerShort} unless the player explicitly overrides it: ${trimmedForcedRelation}.`,
      );
    }
    if (hasSceneFacts) {
      rulesLines.push(settings.SceneFactsBindingRule);
    }
    const contentGuidanceLines = ContentGuidance.proseLines(campaign.contentCeiling, {
      nonExplicitRetry,
      customText: campaign.proseContentGuidance ?? null,
    });
    if (isSolo) {
      rulesLines.push(
        settings.RemoteEncountersRule,
        settings.EpistemicRule,
        settings.GlossaryKnowledgeDepthRule,
        settings.PhysicalStateAndPropRule,
        settings.HostileOutcomeRule,
        ...contentGuidanceLines,
      );
      if (!(continueScene && includePlayer)) {
        rulesLines.push(
          `WRONG: As ${playerShort} stepped inside, ${playerShort}'s eyes scanned the booth. "Must be closing soon," ${playerShort} mused.`,
        );
      }
      rulesLines.push(
        'RIGHT: Rain ticked against the streaked glass as the back door swung shut. A server in a stained apron set two glasses down with a dull clink. "Kitchen\'s closing in ten, friend—unless you\'re just here to dry out," he said, nodding toward the corner booth.',
        settings.SoloSecretRule,
        '6. Output: Write ONLY the in-scene prose directly—no XML tags, no headings, and no commentary before or after.',
      );
    } else {
      rulesLines.push(
        settings.RemoteEncountersRule,
        settings.EpistemicRule,
        settings.GlossaryKnowledgeDepthRule,
        settings.PhysicalStateAndPropRule,
        settings.HostileOutcomeRule,
        ...contentGuidanceLines,
        settings.EnsembleSecretRule,
        '6. Output: Write ONLY the in-scene prose directly (using @Name: / @: lines for walk-on beats)—no XML tags, no headings, and no commentary before or after.',
      );
    }
    zone1Sections.push(...TagBlock.wrapIfAny(settings.Tag.CampaignRules, ruleLines));
    zone1Sections.push(...TagBlock.wrapIfAny(settings.Tag.PlayerOverrules, overruleLines));
    zone1Sections.push(TagBlock.wrap(settings.Tag.Rules, rulesLines));

    const zone2Sections = [];
    if (isSolo) {
      zone2Sections.push(...TagBlock.wrapTextIfAny(settings.Tag.SceneState, trimmedSceneStateText));
      if (trimmedActiveEncountersText.length > settings.Zero) {
        zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.ActiveEncounters, trimmedActiveEncountersText));
      }
      if (trimmedRemoteEncountersText.length > settings.Zero) {
        zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.RemoteEncounters, trimmedRemoteEncountersText));
      }
      if (trimmedGlossaryText.length > settings.Zero) {
        zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.Glossary, trimmedGlossaryText));
      }
    } else {
      zone2Sections.push(
        [
          ProseGuidance.ceilingSentence(ProseGuidance.Settings.CeilingSubject.Part, ensembleRuleParagraphTarget),
          ...(hasCastResponders ? [settings.CastHandoffBoundaryRule] : []),
        ].join(settings.LineSeparator),
      );
      if (trimmedActiveEncountersText.length > settings.Zero) {
        zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.ActiveEncounters, trimmedActiveEncountersText));
      }
      if (trimmedRemoteEncountersText.length > settings.Zero) {
        zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.RemoteEncounters, trimmedRemoteEncountersText));
      }
      if (trimmedGlossaryText.length > settings.Zero) {
        zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.Glossary, trimmedGlossaryText));
      }
      if (trimmedStoryState.length > settings.Zero) {
        zone2Sections.push(TagBlock.wrapIfNeeded(settings.Tag.StoryState, trimmedStoryState));
      }
    }

    const zone1Text = zone1Sections.join(settings.SectionSeparator);
    const zone2Text = zone2Sections.join(settings.SectionSeparator);
    const systemMessage = zone2Text.length > settings.Zero
      ? Object.freeze({
          role: settings.RoleSystem,
          content: `${zone1Text}${settings.SectionSeparator}${zone2Text}`,
          cacheBreakpoint: zone1Text.length,
        })
      : Object.freeze({
          role: settings.RoleSystem,
          content: zone1Text,
          cacheable: true,
        });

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
      stage: ProseDials.Settings.StageNarrator,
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
        proseSampleStage: ProseDials.Settings.StageNarrator,
        styleRuleLines,
      }),
    ];
    if (trimmedSceneAnchor.length > settings.Zero) {
      stageLines.push(trimmedSceneAnchor);
    }
    if (trimmedClockLine.length > settings.Zero) {
      stageLines.push(trimmedClockLine);
    }
    for (const earlier of earlierNameCast) {
      stageLines.push(
        `${settings.EarlierNamesPrefix}${earlier.labels}${settings.EarlierNamesMiddle}${earlier.name}${settings.EarlierNamesSuffix}`,
      );
    }
    if (trimmedDirection.length > settings.Zero) {
      stageLines.push(`${settings.IntentPrefix}${trimmedDirection}`);
    }
    if (!isSolo && blockedStageCastNames.length > settings.Zero) {
      stageLines.push(`${settings.StageCastPrefix}${blockedStageCastNames.join(settings.CastNameSeparator)}`);
    }
    stageLines.push(settings.StageEpistemicCue);
    const stageParagraphTarget = isSolo
      ? ProseGuidance.soloStageParagraphTarget(prose.replyLength)
      : ProseGuidance.ensembleNarratorStageParagraphTarget(prose.replyLength, hasCastResponders);
    const stageBeatSpan = isSolo
      ? ProseGuidance.soloBeatSpan(prose.replyLength)
      : ProseGuidance.ensembleNarratorBeatSpan(prose.replyLength, hasCastResponders);
    stageLines.push(ProseGuidance.narratorSizeLine({
      size: turnSize,
      isSolo,
      continueScene,
      includePlayer,
      hasIntent: intentNamed === undefined ? trimmedDirection.length > settings.Zero : intentNamed,
      voice: narratorStageVoice,
      beatSpan: stageBeatSpan,
      target: stageParagraphTarget,
      playerShort,
    }));
    const stageNoteBlock = [settings.StageNoteOpen, ...stageLines, settings.StageNoteClose].join(settings.LineSeparator);
    const rawFinalUser = trimmedThisTurn.length > settings.Zero
      ? `${stageNoteBlock}${settings.SectionSeparator}${trimmedThisTurn}`
      : stageNoteBlock;

    const { historyMessages: mergedHistory, finalUserContent: combinedFinalUser } = HistoryMessages.appendFinalUser(
      normalizedHistory,
      rawFinalUser,
      { sectionSeparator: settings.SectionSeparator },
    );

    return Object.freeze([
      systemMessage,
      ...mergedHistory,
      Object.freeze({ role: settings.RoleUser, content: combinedFinalUser }),
    ]);
  }

  /**
   * @param {{campaign: {id: string, premise?: string, secretPremise?: string, styleNotes?: string, worldDirection?: string, proseContentGuidance?: string | null, replyLength?: string, prosePov?: string, proseTense?: string, proseSample?: string, styleAnchor?: string, proseDensity?: string, vocabularyRegister?: string, showTell?: string, povTightness?: string, genreFlavor?: string, avoidWords?: string, sessionFocus?: string, contentCeiling?: string}, campaignType?: string, playerName?: string | null, playerSummary?: string, playerVoiceText?: string, sceneStateText?: string, glossaryText?: string, activeEncountersText?: string, remoteEncountersText?: string, storyState?: string, historyMessages?: readonly Readonly<{role: string, content: string}>[], thisTurn?: string, sceneStyle?: string, styleText?: string, sceneStyleProfile?: Readonly<{text?: string, proseDensity: string, showTell: string, proseSample?: string}>, sceneAnchor?: string, clockLine?: string, direction?: string, forcedRelation?: string, hasSceneFacts?: boolean, hasCastResponders?: boolean, continueScene?: boolean, includePlayer?: boolean, nonExplicitRetry?: boolean, flashbackFrame?: {mode: string, povName: string, eraLabel?: string, location: string} | null, ruleLines?: readonly string[], styleRuleLines?: readonly string[], overruleLines?: readonly string[], castNames?: readonly string[], stageCastNames?: readonly string[], silentCastNames?: readonly string[], earlierNameCast?: ReadonlyArray<{name: string, labels: string}>, turnSize?: string, intentNamed?: boolean, model: string, temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string | null, replyReserve: number, client: {stream: (requestOptions: object) => Promise<{text?: string, truncated?: boolean, spendId?: string | null, refused?: boolean, refusal?: string | null, finishReason?: string | null}>}, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null, signal?: AbortSignal | null, onDelta?: ((delta: string) => void | Promise<void>) | null}} [options]
   * @returns {Promise<Readonly<{narration: string, truncated: boolean, spendId: string | null, refused: boolean, refusal: string | null, finishReason: string | null, raw: string}>>}
   * @throws {TypeError | RangeError | Error}
   */
  static async narrate(options = {}) {
    const settings = Narrator.Settings;
    if (!Narrator.#isPlainObject(options)) {
      throw new TypeError(settings.OptionsError);
    }

    const {
      campaign,
      campaignType = CampaignType.Ensemble,
      playerName = null,
      playerSummary = settings.EmptyText,
      playerVoiceText = settings.EmptyText,
      sceneStateText = settings.EmptyText,
      glossaryText = settings.EmptyText,
      activeEncountersText = settings.EmptyText,
      remoteEncountersText = settings.EmptyText,
      storyState = settings.EmptyText,
      historyMessages = settings.EmptyHistoryMessages,
      thisTurn = settings.EmptyText,
      sceneStyle = SceneStyle.None,
      styleText = settings.EmptyText,
      sceneStyleProfile,
      sceneAnchor = settings.EmptyText,
      clockLine = settings.EmptyText,
      direction = settings.EmptyText,
      forcedRelation = settings.EmptyText,
      hasSceneFacts = false,
      hasCastResponders = false,
      continueScene = false,
      includePlayer = false,
      nonExplicitRetry = false,
      flashbackFrame = null,
      ruleLines = TagBlock.Settings.NoLines,
      styleRuleLines = TagBlock.Settings.NoLines,
      overruleLines = TagBlock.Settings.NoLines,
      castNames = settings.EmptyCastNames,
      stageCastNames,
      silentCastNames = settings.EmptyCastNames,
      earlierNameCast = settings.EmptyEarlierNameCast,
      turnSize = TurnSize.Default,
      intentNamed,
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
    const messages = Narrator.buildMessages({
      campaign,
      campaignType,
      playerName,
      playerSummary,
      playerVoiceText,
      sceneStateText,
      glossaryText,
      activeEncountersText,
      remoteEncountersText,
      storyState,
      historyMessages,
      thisTurn,
      sceneStyle,
      styleText,
      sceneStyleProfile,
      sceneAnchor,
      clockLine,
      direction,
      forcedRelation,
      hasSceneFacts,
      hasCastResponders,
      continueScene,
      includePlayer,
      nonExplicitRetry,
      flashbackFrame,
      ruleLines,
      styleRuleLines,
      overruleLines,
      castNames,
      stageCastNames,
      silentCastNames,
      earlierNameCast,
      turnSize,
      intentNamed,
    });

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
      stage: SpendStage.Composer,
      campaignId,
      logContext,
      splitterOptions: null,
      stripWrapperTag: settings.Tag.Narration,
    });

    const narration = Narrator.stripStrayTagLines(resolvedVisible);

    return Object.freeze({
      narration,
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
