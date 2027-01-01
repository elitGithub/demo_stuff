import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLog } from '../openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { BusyLevel } from '../store/enums/BusyLevel.mjs';
import { AmbienceCadence } from '../store/enums/AmbienceCadence.mjs';
import { ContentCeiling } from '../store/enums/ContentCeiling.mjs';
import { DirectorInitiative } from '../store/enums/DirectorInitiative.mjs';
import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { SceneSetting } from '../store/enums/SceneSetting.mjs';
import { SceneStyle } from '../store/enums/SceneStyle.mjs';
import { SceneType } from '../store/enums/SceneType.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { TimeCause } from '../store/enums/TimeCause.mjs';
import { TimeOfDay } from '../store/enums/TimeOfDay.mjs';
import { TurnDuration } from '../store/enums/TurnDuration.mjs';
import { TurnMode } from '../store/enums/TurnMode.mjs';
import { TurnSize } from '../store/enums/TurnSize.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';
import { CampaignTypeProfile } from './CampaignTypeProfile.mjs';
import { CampaignHookRoster } from './CampaignHookRoster.mjs';
import { Clock } from './Clock.mjs';
import { ContentGuidance } from './ContentGuidance.mjs';
import { DirectorInitiativeGuidance } from './DirectorInitiativeGuidance.mjs';
import { EncounterNpcRoster } from './EncounterNpcRoster.mjs';
import { EncounterRoller } from './EncounterRoller.mjs';
import { FlashbackFrame } from './FlashbackFrame.mjs';
import { GlossaryMatcher } from './GlossaryMatcher.mjs';
import { HistoryWindow } from './HistoryWindow.mjs';
import { PlayerMessageReader } from './PlayerMessageReader.mjs';
import { PrivateThoughts } from './PrivateThoughts.mjs';
import { RequestBudget } from './RequestBudget.mjs';
import { RuleLines } from './RuleLines.mjs';
import { SceneRoster } from './SceneRoster.mjs';
import { SpeakerLabel } from './SpeakerLabel.mjs';
import { StreetLifeDealer } from './StreetLifeDealer.mjs';
import { TagBlock } from './TagBlock.mjs';
import { TagReader } from './TagReader.mjs';
import { WorldStateSlice } from './WorldStateSlice.mjs';

export class Director {
  static #TagNames = Object.freeze({
    Scene: 'scene',
    Situation: 'situation',
    Input: 'input',
    Offscreen: 'offscreen',
    Encounter: 'encounter',
    Pacing: 'pacing',
    Narrator: 'narrator',
    Direction: 'direction',
    Style: 'style',
    NpcAdd: 'npc_add',
    NpcRemote: 'npc_remote',
    NpcUpdate: 'npc_update',
    NpcLeave: 'npc_leave',
    NpcReturn: 'npc_return',
    NpcMerge: 'npc_merge',
    HookStart: 'hook_start',
    HookResolve: 'hook_resolve',
    Time: 'time',
    Duration: 'duration',
    Busy: 'busy',
    Setting: 'setting',
    Place: 'place',
    Fact: 'fact',
    FactDrop: 'fact_drop',
    Relationships: 'relationships',
  });

  static #AttrNames = Object.freeze({
    Changed: 'changed',
    To: 'to',
    Accepted: 'accepted',
    Reacting: 'reacting',
    Refs: 'refs',
    Focus: 'focus',
    Handle: 'handle',
    Name: 'name',
    Presence: 'presence',
    Species: 'species',
    Gender: 'gender',
    Age: 'age',
    Appearance: 'appearance',
    Role: 'role',
    Demeanor: 'demeanor',
    Status: 'status',
    Manner: 'manner',
    Wants: 'wants',
    Limit: 'limit',
    Knowledge: 'knowledge',
    Cause: 'cause',
    Key: 'key',
    Carry: 'carry',
    Id: 'id',
    Size: 'size',
    Seen: 'seen',
    Here: 'here',
    Into: 'into',
  });

  static #PacingModes = Object.freeze({
    IntimateDeep: 'intimate_deep',
    FocusedOne: 'focused_one',
    GroupBanter: 'group_banter',
    FullGroup: 'full_group',
    NarratorOnly: 'narrator_only',
  });

  static #InputKinds = Object.freeze({
    PlayerInScene: 'player_in_scene',
    NarratorDirection: 'narrator_direction',
    PlayerTag: 'player',
    NarratorTag: 'narrator',
  });

  static Settings = Object.freeze({
    Tag: Director.#TagNames,
    RecognisedTags: Object.freeze([
      Director.#TagNames.Scene,
      Director.#TagNames.Situation,
      Director.#TagNames.Input,
      Director.#TagNames.Offscreen,
      Director.#TagNames.Encounter,
      Director.#TagNames.Pacing,
      Director.#TagNames.Narrator,
      Director.#TagNames.Direction,
      Director.#TagNames.Style,
      Director.#TagNames.NpcAdd,
      Director.#TagNames.NpcRemote,
      Director.#TagNames.NpcUpdate,
      Director.#TagNames.NpcLeave,
      Director.#TagNames.NpcReturn,
      Director.#TagNames.NpcMerge,
      Director.#TagNames.HookStart,
      Director.#TagNames.HookResolve,
      Director.#TagNames.Time,
      Director.#TagNames.Duration,
      Director.#TagNames.Busy,
      Director.#TagNames.Setting,
      Director.#TagNames.Place,
      Director.#TagNames.Fact,
      Director.#TagNames.FactDrop,
    ]),
    SoloRecognisedTags: Object.freeze([
      Director.#TagNames.Scene,
      Director.#TagNames.Situation,
      Director.#TagNames.Input,
      Director.#TagNames.Encounter,
      Director.#TagNames.Pacing,
      Director.#TagNames.Narrator,
      Director.#TagNames.Style,
      Director.#TagNames.NpcAdd,
      Director.#TagNames.NpcRemote,
      Director.#TagNames.NpcUpdate,
      Director.#TagNames.NpcLeave,
      Director.#TagNames.NpcReturn,
      Director.#TagNames.HookStart,
      Director.#TagNames.HookResolve,
      Director.#TagNames.Time,
      Director.#TagNames.Duration,
      Director.#TagNames.Busy,
      Director.#TagNames.Setting,
      Director.#TagNames.Place,
      Director.#TagNames.Fact,
      Director.#TagNames.FactDrop,
    ]),
    Attr: Director.#AttrNames,
    Pacing: Object.freeze({
      ...Director.#PacingModes,
      ValidValues: Object.freeze([
        Director.#PacingModes.IntimateDeep,
        Director.#PacingModes.FocusedOne,
        Director.#PacingModes.GroupBanter,
        Director.#PacingModes.FullGroup,
        Director.#PacingModes.NarratorOnly,
      ]),
    }),
    InputKind: Director.#InputKinds,
    Bool: Object.freeze({
      Yes: 'yes',
      No: 'no',
    }),
    Presence: Object.freeze({
      Present: 'present',
      Remote: 'remote',
      Absent: 'absent',
    }),
    ReactingPlayer: 'player',
    ClockFormatLines: Object.freeze([
      '<scene changed="yes|no">{place} | day {n} | {time of day} | public|private</scene>',
      '<duration>moment|short|medium|long</duration>',
      '<busy>empty|sparse|busy|packed</busy>',
      '<setting>indoors|outdoors</setting>',
      '<time cause="player|story">{short reason — OPTIONAL: omit unless time jumped by hours via sleep, long travel, or explicit player time-skip}</time>',
      '<fact key="{short-key}">{short public scene fact visible to all cast—never private thoughts, <secret_premise>, or details the player marked unnoticed by bystanders; optional carry="yes" on scene change}</fact>',
      '<fact_drop key="{short-key}"/>',
    ]),
    SettingFormatLine: '<setting>indoors|outdoors</setting>',
    NonePlaceValue: 'none',
    PlaceSettingSuffixPattern: /\s*\((?:indoors|outdoors)\)\s*$/i,
    PlaceTagPrefix: '<place>{',
    PlaceTagPipeSeparator: ' | ',
    PlaceTagSuffix: ' | none — OPTIONAL: set when a scene opens, moves, or has no place type yet; omit otherwise}</place>',
    PlaceOptionOpenParen: ' (',
    PlaceOptionCloseParen: ')',
    PlaceTypeLabelPrefix: 'Place type: ',
    AmbienceHeaderOccasional: 'Ambient background strokes (optional—weave one into <narrator> when a turn has room, and never repeat an earlier turn\'s background vignette verbatim):',
    AmbienceHeaderSteadySolo: 'Ambient background strokes (steady ambience—weave one fresh stroke into your <narrator> brief on every beat or scene turn, or move an earlier background moment forward so the world stays alive; keep answer turns tight without forced ambience; never repeat a prior turn\'s background vignette verbatim):',
    AmbienceHeaderSteadyEnsemble: 'Ambient background strokes (steady ambience—whenever <narrator> is writing a beat or scene turn, or <pacing> is narrator_only, weave one fresh stroke into <narrator> or move an earlier background moment forward so the world stays alive; never fill an otherwise empty <narrator/> solely for ambience on pure cast dialogue turns; keep answer turns tight; never repeat a prior turn\'s background vignette verbatim):',
    StreetLifePoolsTypeError: 'streetLifePools must be an array.',
    AmbienceCadenceTypeError: 'ambienceCadence must be a string.',
    TurnAmbienceStrokesTypeError: 'turnAmbienceStrokes must be an array of strings.',
    NpcFormatLines: Object.freeze([
      '<npc_add handle="{slug}" name="{optional}" presence="active|remote" species="{species}" gender="{gender}" age="{age}" role="{role}" demeanor="{demeanor}" status="{status}" manner="{behavioural manner}" wants="{scene goal}" limit="{line not crossed}" knowledge="{comma-separated domains or blank}">{appearance}</npc_add>',
      '<npc_remote handle="{slug-or-handle}" role="{optional}" demeanor="{optional}" status="{optional}" manner="{optional}" wants="{optional}" limit="{optional}"/>',
      '<npc_update handle="{slug}" name="{optional}" role="{optional}" demeanor="{optional}" status="{optional}" manner="{optional}" wants="{optional}" limit="{optional}" knowledge="{optional}"/>',
      '<npc_leave handle="{slug-or-handle}"/>',
      '<npc_return handle="{slug-or-handle}" seen="{only for an absent Cast member the player described: the player\'s exact describing words}" here="{yes, only for an absent Cast member the player wrote a line for this turn, when that line happens in this scene}" role="{optional}" demeanor="{optional}" status="{optional}" manner="{optional}" wants="{optional}" limit="{optional}"/>',
    ]),
    NpcMergeFormatLine: '<npc_merge handle="{walk-on handle}" into="{Cast slug}"/>',
    MergedWalkOnsRule: 'Merged walk-ons: when a walk-on in the scene is clearly one specific Cast member who is not in the scene (the walk-on\'s looks fit exactly one Cast member listed with looks:, or the player\'s line or narration says who they are), merge them—emit <npc_merge handle="{handle}" into="{slug}"/> in place of <npc_return> for that Cast member, and from this turn on direct the Cast member, not the walk-on. NEVER merge on a guess, NEVER into a Cast member who is already Present or Remote, and NEVER <npc_add> that walk-on again.',
    HookFormatLines: Object.freeze([
      '<hook_start id="{H1}"/>',
      '<hook_resolve id="{H1}">{optional brief outcome or off-screen consequence}</hook_resolve>',
    ]),
    SoloRepairLines: Object.freeze([
      'Your previous response did not contain the required XML tags.',
      'Re-output strictly using the required XML tags (<scene>, <duration>, <busy>, <setting>, <situation>, <input>, <encounter>, <pacing>, <narrator>, <style>, and any applicable <npc_add>, <npc_remote>, <npc_update>, <npc_leave>, <npc_return>, <hook_*>, <fact>, <time> tags) with double-quoted attributes.',
      'Do not include prose explanations outside the tags.',
      'Keep size="answer|beat|scene" on <narrator>.',
    ]),
    EnsembleRepairLines: Object.freeze([
      'Your previous response did not contain the required XML tags.',
      'Re-output strictly using the required XML tags (<scene>, <duration>, <busy>, <setting>, <situation>, <input>, <offscreen>, <encounter>, <pacing>, <narrator>, <direction>, <style>, and any applicable <npc_add>, <npc_remote>, <npc_update>, <npc_leave>, <npc_return>, <npc_merge>, <hook_*>, <fact>, <time> tags) with double-quoted attributes.',
      'Do not include prose explanations outside the tags.',
      'Keep size="answer|beat|scene" on <narrator> and on each named-Cast <direction>.',
    ]),
    TurnSizeRuleSoloOpening: 'Turn size: every <narrator> carries size="answer|beat|scene", which says how much the reply holds.',
    TurnSizeRuleEnsembleOpening: 'Turn size: every <narrator> and every named-Cast <direction> carries size="answer|beat|scene", which says how much that reply holds.',
    TurnSizeRuleEnsembleSharing: 'When several named Cast answer in one turn they share it: at most one of them gets beat or scene, the others get answer.',
    TurnSizeRuleBody: 'answer = only the direct answer or reaction to what the player just did (use answer when several characters comment on the same event). beat = that answer or reaction plus the world moving once (one stroke of the place, or one other person doing something); this is the ordinary turn. scene = a full passage (the place in detail, or an active exchange played out with real flow), for when the player arrives somewhere, a scene opens or changes, time passes, something breaks out, the player looks around or asks an open question about the place, OR when an active exchange calls for full immersion and flow—such as an unfolding explicit intimate sequence, a substantive debate or negotiation, a heavy clash, or a deep emotional turn. Never pick smaller than the moment: someone walking into a place gets the place, and a rich active exchange gets room to breathe. The size is yours to set each turn: it bounds how much prose and staging a reply holds, and it outranks any campaign rule that leaves reply length or pacing to the writer. A short reply can still move the scene forward with a decisive NPC action, consequence, or shift.',
    BriefRule: 'Brief: the text inside <narrator> and <direction> says, in one or two sentences, the one thing each person it covers does or says next, what in the place moves this turn if anything, and where the reply stops—after the character\'s move or world event lands, leaving a live outcome for the player to react to (a shift, a silence, a discovery, or something already in motion; never a character pausing mid-action to ask permission for something they would do on their own under your Director initiative setting). On answer and beat turns, one thing is one: an answer, one act, or one point made—do not string several turns together. On a size="scene" turn, you may sketch a flowing, layered beat (concrete sensory immersion, playful give-and-take, and one notch of escalation) that lands on a live opening for the player—always expand an active scene across multiple turns by lingering inside the current phase with character-specific detail rather than rushing straight to climax, resolution, or aftermath in one reply or padding with generic clichés. Naming where the reply stops is part of the brief, whatever a campaign rule says about leaving pacing to the writer. A brief gives what a person does, says, shows or notices. What it adds up to is the player\'s to work out: when the player is searching, questioning or working something out, hand over what is there to be found a piece at a time, and let nobody put the pieces together or name the answer unless the player asks that person what they make of it. A campaign rule that asks for a reveal is met by something found or shown, not by a person explaining it. A person tells what they know when asked, or when they have their own reason to say it now, and then that part only. NEVER restate what the player just wrote; the writer already has the player\'s line.',
    ResponderReasonSentence: 'Outside full_group, give a <direction> only to someone with a reason to act this turn—spoken to, acted upon, or with something of their own to do now; being present is not a reason.',
    CampaignHooksRule: 'Campaign hooks (unused & active): Bring an unused hook from <unused_hooks> into the scene via <hook_start id="H1"/> when the story needs conflict or a hook fits where the scene is, leaving the player free to answer. For active hooks in <active_hooks>, NEVER nag, repeat, or force an ignored hook onto the player—if the player walks away or ignores it, either let one natural off-screen consequence surface later when that faction or place becomes relevant, or close it cleanly with <hook_resolve id="H1">brief consequence</hook_resolve>.',
    DoorwaySceneRule: 'Scene transitions & bridge beats (Doorway rule): Transition cleanly to a new location or time when the player explicitly moves, travels, sleeps, writes @: narration, sets a *[Day/Time]* header, or gives an OOC nudge. When the player stays in place (such as sitting back or drinking), stay in the current location and time; never invent an overnight jump or relocate the player past an explicit refusal. Follow your Director initiative setting below for dialogue-only departure cues (such as "Lead the way" or "Let\'s go"); when transitioning on a dialogue cue or companion-led move without an explicit player time-skip, keep the same day and time of day in <scene changed="yes"> (letting <duration> advance minutes) or emit <time cause="story">{travel reason}</time> for at most one time-of-day step—never <time cause="player"> or an untagged clock jump.',
    AntiLoopRule: 'Anti-loop & player pushback: Review recent turns before directing any character or walk-on. Never re-assign an argument, lecture, warning, or topic that already played out—especially when the player pushed back, brushed it off, or redirected the conversation. Pivot to a concrete reaction, concession, quiet beat, or fresh development instead of repeating the same speech.',
    HostileOutcomeRule: 'Canon defenses & hostile outcomes on the player: Obey established armor, barriers, durability, regenerative traits, and power scale from canon and recent turns—mundane attacks never bypass established defenses for drama. When established canon logic clearly determines a harmless defensive result (such as an ordinary bolt stopping dead or glancing off impervious armor), you may direct that canon-grounded defensive effect without inventing wounds or overriding the player\'s choices. Whenever no established logic settles the outcome—or whenever an attack would wound, grab, restrain, disarm, or inflict forced damage on the player—NEVER pre-resolve the hit or bodily reaction in <fact>, <narrator>, or <direction> unless the player explicitly conceded it; direct the attempt or strike in flight so the player decides how to answer.',
    HostileOutcomeWrongExample: 'WRONG <narrator> / <fact>: The captain puts a crossbow bolt through the player\'s armored arm, opens a bleeding gash, and watches the wound close.',
    HostileOutcomeRightExample: 'RIGHT <narrator size="beat">: The captain looses a bolt at the player\'s chest—stopping harmlessly against established impervious armor (only if canon confirms that defense), or pausing with the shot in flight so the player answers.',
    EnsembleHostileOutcomeWrongExample: 'WRONG <direction to="guard" reacting="player"> / <fact>: Put a crossbow bolt through his armored arm, open a bleeding gash, and watch the wound close.',
    EnsembleHostileOutcomeRightExample: 'RIGHT <direction to="guard" reacting="player">: Loose a bolt at his chest—stopping harmlessly against his established impervious armor (only if canon confirms that defense), or pausing with the shot in flight so the player answers.',
    WorldDirectionRule: 'World direction: When WORLD DIRECTION is present, follow its world-building norms, NPC attitudes, initiation habits, and ambient style when staging <situation>, <narrator>, <direction>, and new NPCs—below player input and player overrules.',
    WorldDirectionHeader: 'WORLD DIRECTION:\n',
    CampaignWorldDirectionField: 'campaign.worldDirection',
    SessionFocusRule: 'Session focus: When SESSION FOCUS is present, steer pacing, beat selection, and openings toward that arc focus while honoring player input and overrules.',
    SessionFocusHeader: 'SESSION FOCUS:\n',
    CampaignSessionFocusField: 'campaign.sessionFocus',
    DirectorContentGuidanceTypeError: 'campaign.directorContentGuidance must be null or a string.',
    GateCorrectionTag: 'gate_correction',
    GateCorrectionTypeError: 'gateCorrection must be null or a string.',
    AddressedPlayerTextTypeError: 'addressedPlayerText must be null or a string.',
    SpeakerPrefixPattern: /^([^:\r\n]+):[ \t]*(.*)$/,
    EmptyEncounterInputCue: '[Forced encounter trigger — no player message; introduce the rolled encounter naturally into the current scene]',
    BehaviouralPersonalityRule: 'NPC personality (manner, wants, limit): When adding an NPC via <npc_add>, describe manner by concrete observable behaviour (never bare adjectives like "sleazy"), wants as what they are after in this scene, and limit as a concrete line they will not cross (e.g. manner="oily flattery, upsells everything" wants="push the price up before handing over the key" limit="keeps a deal once coin is paid"). Update an existing active or remote NPC\'s wants via <npc_update wants="..."/> whenever their current scene goal completes or shifts; manner and limit stay locked once set (for existing active or remote NPCs in <scene_roster> with blank manner, wants, or limit, fill them via <npc_update>).',
    NpcKnowledgeBaseRule: 'NPC knowledge domains (knowledge): When adding a non-major NPC via <npc_add>, ALWAYS assign comma-separated knowledge domains matching their status, faction, church/order, guild, office, profession, or background (for example, a lay-brother or priest of a church gets that church/religion domain, a guild factor gets trade/guild, a city watchman gets law/guard; leave blank ONLY for ordinary civilians with no faction, institutional, or specialist standing). For existing active or remote NPCs in <scene_roster> whose role or affiliation implies domains while knowledge is blank, backfill them via <npc_update>.',
    NpcKnowledgeDomainsSuffixPrefix: ' Active campaign knowledge domains: ',
    NpcKnowledgeDomainsSuffixEnd: '.',
    GlossaryDomainsTypeError: 'glossaryDomains must be an array of strings.',
    SceneAwareStanceRule: 'Scene-checked encounter stance: When no forcedRelation is set, treat encounterRoll.stance as a scene-checked baseline, not a rigid mandate—weigh current location, scene visibility (public/private), busy level, and story context. In safe or controlled spaces (such as the player\'s own room in their castle, a friendly home, or a guarded ally hub), downgrade an enemy or hostile roll to a neutral, curious, or friendly arrival unless active story threats (ongoing siege, active bounty/assassin plot, enemy territory) make hostility plausible.',
    SoloEncounterRule: '2. Player-authored vs rolled encounters: emit <npc_add> for scene participants who approach, address, join, or interact with the player, whom the player approaches, addresses, or names as active participants, OR a specific person the player spotlights in narration to seed an encounter—matching the player\'s exact count, species, gender, age, and appearance, using ENCOUNTER CONFIG only for unspecified traits. NEVER emit <npc_add> for passing ambient crowd, background couples, or scenery vignettes the player walks past without pausing or singling them out; keep them as background color in <situation> and <narrator>, and promote one to <npc_add> only if the player engages them on a later turn. Otherwise, if encounterRoll.triggered is true: when encounterRoll.plausibilityRequired is true, accept (<encounter accepted="yes">) only if plausible in the current scene (emitting <npc_add> only for the profiled slots as leaders or acting representatives and, when encounterRoll.additionalCount > 0, representing the remaining additionalCount people collectively as crowd, entourage, or formation in <situation> and <narrator> rather than emitting extra <npc_add> rows), else emit <encounter accepted="no"></encounter>; when encounterRoll.plausibilityRequired is false, accept unconditionally and emit one <npc_add> only for each profiled slot (leaders or acting representatives) and, when encounterRoll.additionalCount > 0, represent the remaining additionalCount people collectively as crowd, entourage, or formation in <situation> and <narrator> rather than emitting extra <npc_add> rows. Whenever accepting a rolled encounter, emit one <npc_add> per rolled slot in ENCOUNTER ROLL matching the exact rolled species, gender, and ageBracket, using group stance as a scene-checked baseline (or forcedRelation when set). When a scene starts or changes, you may also emit <npc_add> for people who naturally belong to the current place (such as a slaver in a slaver\'s hall, a barkeep in a tavern, or a merchant in a shop) without needing encounterRoll.triggered, and likewise when the player turns to someone—only as many as the current busyLevel fits. Otherwise, do not invent out-of-nowhere external arrivals; active NPCs already in the scene, ticking clocks, and people or consequences already on their way in RECENT TURNS or active hooks still advance on their own schedule as your Director initiative setting directs. <npc_add> is ONLY for people physically present in or entering the current location—never emit <npc_add> for people communicating remotely (phone calls, texts, group chats, letters, radio) or merely mentioned in conversation; for a new non-cast NPC actively communicating remotely (never merely mentioned), emit <npc_add presence="remote" ...>.',
    EnsembleWalkOnIntentRule: 'Walk-on direction & intent: Emit <direction to="{handle}"> for active or remote walk-ons in <scene_roster> who should take a beat this turn; use <narrator> ONLY for room ambience, transitions, arrivals, and unscripted background crowd—never cue a cast member\'s reaction, dialogue, or reply inside <narrator>, even under an anonymous label like "the stranger" or "the woman".',
    EnsemblePacingRule: 'Pacing & responder routing: Match <pacing> to the actual scope of the beat rather than defaulting to group_banter. Default to focused_one (1 cast responder) for direct 1-on-1 exchanges, brief player moves, or single-character actions, and intimate_deep (1–2 cast responders) for close personal, emotional, or paired tactical beats; use group_banter (2–3 cast responders) only when multiple characters genuinely have distinct stakes or conflicting impulses in this beat, narrator_only (0 cast responders) for pure world/walk-on beats, and full_group only for whole-party shocks, reveals, or group-wide actions. Check each cast member\'s (spoke last turn) / (quiet: N turns) tag in <scene_roster> so you rotate who steps in instead of repeating the same speakers every turn while leaving quiet present characters forgotten. Player-addressed rule: Every present or remote cast member the player directly names or addresses MUST receive a <direction> tag.',
    RelationshipContinuityRule: 'Relationship continuity: Check <relationships> before writing <direction>. When a bond, active facet (RF#), or milestone (RM#) bears on how a speaker feels or reacts right now (even during practical/tactical scenes), set focus="..." so their true dynamic shapes their tone, and cite the facets and milestones that bear on it in refs="RF#,RM#". Only RF# and RM# codes can be cited; the R# at the start of a pair line cannot. Never copy another character\'s private facet into <situation>, <narrator>, or a different character\'s <direction>.',
    RelationshipsTextTypeError: 'relationshipsText must be a string.',
    EmptyRefs: Object.freeze([]),
    EncounterTableKey: 'encounterTable',
    UnsetLabel: '(unset)',
    CurrentSceneStateHeader: 'CURRENT SCENE STATE (preState):\n',
    SceneFactsHeader: 'Scene facts:',
    PlayerSceneHeaderPrefix: 'PLAYER SCENE HEADER (already applied — keep this time/location): ',
    PlayerHeaderTypeError: 'playerHeader must be null or an object with a rawHeader string.',
    FactBulletPrefix: '- ',
    FactColonSeparator: ': ',
    StringType: 'string',
    ObjectType: 'object',
    BooleanType: 'boolean',
    FunctionType: 'function',
    ContinueSceneTypeError: 'continueScene must be a boolean.',
    IncludePlayerTypeError: 'includePlayer must be a boolean.',
    RefusalPolicyRangeError: 'Unknown RefusalPolicy: ',
    FallbackModelTypeError: 'fallbackModel must be null or a string.',
    FallbackSamplingTypeError: 'fallbackSampling must be null or a plain object.',
    ModelCatalogTypeError: 'modelCatalog must be null or provide contextLength().',
    StoreTypeError: 'store must be null or an object.',
    Zero: 0,
    One: 1,
    Two: 2,
    Radix: 10,
    HistoryMaxTurns: 8,
    SoloHistoryMaxTurns: 24,
    SoloHistoryMinTurns: 2,
    SoloHistoryMaxTurnsCap: 100,
    SoloHistoryTypeError: 'soloHistoryMaxTurns must be null or an integer.',
    SoloHistoryRangeError: 'soloHistoryMaxTurns must be an integer from 2 to 100.',
    NextUniqueSceneTypeError: 'nextUniqueSceneNumber must be null or a positive integer.',
    NumberType: 'number',
    GlossaryHaystackTurns: 4,
    DefaultReplyReserve: 3000,
    SummaryMaxLength: 220,
    SummaryEllipsisLength: 217,
    Ellipsis: '...',
    CastLookFields: Object.freeze([
      CharacterCard.Field.Age,
      CharacterCard.Field.Hair,
      CharacterCard.Field.Eyes,
      CharacterCard.Field.Height,
      CharacterCard.Field.Body,
      CharacterCard.Field.Face,
      CharacterCard.Field.Features,
    ]),
    LooksPrefix: ' | looks: ',
    EarlierCalledPrefix: ' | earlier called: ',
    LooksSeparator: '; ',
    EmptyText: '',
    Space: ' ',
    NoneLabel: '(none)',
    CampaignRulesHeader: 'Campaign rules:',
    SectionSeparator: '\n\n',
    LineSeparator: '\n',
    PipeSeparator: '|',
    CommaSpaceSeparator: ', ',
    RoleSystem: 'system',
    RoleUser: 'user',
    RecentTurnsHeader: 'RECENT TURNS:\n',
    WantsHeader: 'CHARACTER WANTS:\n',
    PreferencesHeader: 'INTIMATE PREFERENCES:\n',
    CampaignPremiseHeader: 'CAMPAIGN PREMISE:\n',
    StyleNotesHeader: 'STYLE NOTES:\n',
    PlayerCharacterHeader: 'PLAYER CHARACTER:\n',
    PlayerOverrulesHeader: 'PLAYER OVERRULES:\n',
    SceneWantRules: Object.freeze([
      'CHARACTER WANTS lists what characters in the scene privately want. Move the scene with them according to your Director initiative setting: direct a want\'s owner to act on it, or direct another character in the scene to notice it and bring it up or call it out. Vary which want drives a beat rather than repeating the same one turn after turn.',
      'A want is private. Put it into a <direction> as something a character does, shows or notices. Never state it as a fact everyone knows, and never copy a want or a preference into <situation> or <narrator>.',
      'INTIMATE PREFERENCES are for explicit scenes. Use them the same way.',
    ]),
    DefaultStance: 'unplanned',
    DefaultTargetKind: 'stranger',
    DefaultPlayerLabel: 'the player character',
    PlayerVisibleFields: Object.freeze([
      Object.freeze({ key: 'age', label: 'Age' }),
      Object.freeze({ key: 'hair', label: 'Hair' }),
      Object.freeze({ key: 'eyes', label: 'Eyes' }),
      Object.freeze({ key: 'height', label: 'Height' }),
      Object.freeze({ key: 'body', label: 'Body' }),
      Object.freeze({ key: 'face', label: 'Face' }),
    ]),
    PlayerPrivateFields: Object.freeze([
      Object.freeze({ key: 'features', label: 'Features' }),
      Object.freeze({ key: 'personalitySummary', label: 'Personality' }),
      Object.freeze({ key: 'traits', label: 'Traits' }),
      Object.freeze({ key: 'scenario', label: 'Background' }),
      Object.freeze({ key: 'characterNote', label: 'Notes' }),
    ]),
    PlayerPrivateHeading: 'Private player details (hidden from NPCs unless revealed in play):',
    SecretPremiseHeading: 'SECRET PREMISE (GM / player-only — do NOT reveal to NPCs or cast unless revealed in play):',
    EpistemicRule: 'Information boundary (no mind-reading or bystander omniscience): Treat shared world narration, established routines, and visible actions inside *asterisks* as true canon that relevant NPCs know or see. However, NPCs and cast members NEVER hear or read unspoken inner thoughts, silent memories ("I recall...", "I think to myself..."), or secrets framed as unshared unless spoken aloud or revealed in play (unless telepathy is canon). When the player\'s narration states that bystanders or cast members do not notice, recognize, or realize something (such as a subtle slip, hidden flaw, or private observation), honor that blind spot strictly: NEVER upgrade it into a "visibly..." tell or put it into <fact> (which is public canon injected into every cast member), <situation>, <narrator>, or any <direction> as something an NPC noticed, suspects, or weighs.',
    EpistemicWrongExample: 'WRONG <narrator>: Elara asks Frost about the door at his work that he remembered.',
    EpistemicRightExample: 'RIGHT <narrator size="beat">: Elara notices Frost\'s shock and dead phone and presses him on how he ended up in the clearing.',
    EnsembleEpistemicWrongExample: 'WRONG <direction to="elara" reacting="player">: Ask Frost about the door at his work that he remembered.',
    EnsembleEpistemicRightExample: 'RIGHT <direction to="elara" reacting="player" size="beat">: Notice Frost\'s shock and dead phone and press him on how he ended up in the clearing.',
    BlindSpotWrongExample: 'WRONG <fact> / <narrator>: The player writes that their ward slipped slightly and only they noticed, so you emit <fact>the mage\'s ward visibly faltered</fact> or have the guard remark on the misfire.',
    BlindSpotRightExample: 'RIGHT <fact> / <narrator size="beat">: Keep <fact> strictly to what bystanders actually saw (the ward snapped up in time), and direct the guard to react only to what the player said or visibly showed.',
    EnsembleBlindSpotWrongExample: 'WRONG <fact> / <direction to="scout" reacting="player">: The player writes that their ward slipped slightly and only they noticed, so you emit <fact>the mage\'s ward visibly faltered</fact> or direct the scout to weigh the flawed spell.',
    EnsembleBlindSpotRightExample: 'RIGHT <fact> / <direction to="scout" reacting="player">: Keep <fact> strictly to what bystanders actually saw (the ward snapped up in time), and direct the scout to react only to the player\'s spoken words and visible stance.',
    StyleDescriptions: Object.freeze({
      [SceneStyle.Explicit]: 'sex is happening in the scene now — stage concrete physical acts and playful escalation one notch at a time across turns rather than rushing to finish',
      [SceneStyle.Combat]: 'people are fighting — stage one crisp exchange, positional shift, or tactical opening with real physical cost, pausing before player-contested hits resolve',
      [SceneStyle.Tension]: 'something is at stake and could go wrong: a standoff, argument, sneaking, or threat — stage concrete pressure, leverage, or a move that tightens the room',
      [SceneStyle.Emotional]: 'what matters this turn is how these people feel about each other — stage grounded vulnerability, silence, or a truthful behavioral beat without forcing melodrama',
      [SceneStyle.Banter]: 'people are trading lines for the fun of it — stage a snappy conversational riff, tease, or callback off the last line without inventing plot drama',
      [SceneStyle.Travel]: 'the group is on the move between places — keep routine stretches brisk and stage one concrete roadside detail, weather shift, or traveller with business of their own',
      [SceneStyle.Investigation]: 'someone is looking for answers: searching, questioning, working something out — hand over one concrete clue or honest partial answer at a time and leave conclusions to the player',
      [SceneStyle.None]: 'plain conversation or everyday business; none of the others fits — stage a grounded, proportional beat matching what the player actually did',
    }),
    ExplicitOpenStyleDescription:
      'sex is happening in the scene now, or an active NPC or cast member is initiating or escalating into it — stage concrete physical acts and playful escalation one notch at a time across turns rather than rushing to finish',
    ExplicitNsfwStyleDescription:
      'active default when sexual activity is happening, an active NPC or cast member initiates or escalates into it, or explicit consenting-adult background ambience is part of the scene — stage concrete physical acts, positions, and playful escalation one notch at a time across turns rather than rushing to finish',
    ContinueInitiativeSuffix: Object.freeze({
      [DirectorInitiative.PullThePlot]:
        ' Do NOT stall, idle, or repeat the previous beat—push the scene forward decisively: have an active NPC or cast member act on their wants, initiate or escalate, surface an active hook/thread or concrete complication, or pull the player across the threshold into what comes next (use size="beat" or size="scene" as needed).',
      [DirectorInitiative.Balanced]:
        ' Do NOT idle or repeat the previous beat—advance with a concrete NPC or cast move, fresh turn in conversation, or grounded world shift.',
      [DirectorInitiative.WaitForPlayer]: '',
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
    get DayValuePattern() {
      return /^(?:day\s+)?(\d+)(?:\s*(?:\([^)]*\)|,\s*[^|]+))?$/i;
    },

    SoloEncounterSlotsTypeError: 'Solo encounterRoll must include a slots array.',
    SoloEncounterGroupCountTypeError: 'Solo encounterRoll.groupCount must be a non-negative safe integer.',
    SoloEncounterAdditionalCountTypeError: 'Solo encounterRoll.additionalCount must be a non-negative safe integer.',
    SoloEncounterSlotsLimitError: `Solo encounterRoll.slots must contain at most ${EncounterRoller.Settings.MaxProfiledSlots} entries.`,
    SoloEncounterCountMismatchError: 'Solo encounterRoll.groupCount must equal slots.length + additionalCount.',
    SoloEncounterIdleCountError: 'Untriggered solo encounterRoll must have zero groupCount, additionalCount, and slots.',

    /**
     * @returns {RegExp}
     */
    get TimeWordPattern() {
      return /\b(?:dawn|morning|noon|afternoon|dusk|evening|night|midnight)\b/gi;
    },

    /**
     * @returns {RegExp}
     */
    get NextDayHintPattern() {
      return /\b(?:next\s+day|next\s+morning|tomorrow|overnight)\b/i;
    },

    /**
     * @returns {string}
     */
    get TimeRule() {
      const steps = TimeOfDay.labels().join(Director.Settings.CommaSpaceSeparator);
      return `Time: the clock in CURRENT SCENE STATE moves only forward. Always emit <duration> with one of moment, short, medium, or long for elapsed beat time (moment ~2m brief talk/glance, short ~10m fuller chat/walk, medium ~30m meal/skirmish/errand, long ~60m extended search/trek). The <time> tag is OPTIONAL — omit <time> on ordinary conversation or short actions where day and time of day stay the same. When you change day or time of day in <scene> (for explicit player time cues like 'later that morning', sleep, or long travel), also emit <time cause="player|story">{short reason}</time>. Times of day, in order: ${steps}. After Midnight comes Dawn of the next day.`;
    },
  });

  /**
   * @param {ReadonlyArray<{label: string, setting: string}>} streetLifePools
   * @param {string} ambienceCadence
   * @param {boolean} inFlashback
   * @returns {ReadonlyArray<string>}
   */
  static #buildClockFormatLines(streetLifePools, ambienceCadence, inFlashback) {
    const settings = Director.Settings;
    if (
      inFlashback ||
      ambienceCadence === AmbienceCadence.Off ||
      streetLifePools.length === settings.Zero
    ) {
      return settings.ClockFormatLines;
    }
    const poolOptions = streetLifePools
      .map((pool) => `${pool.label}${settings.PlaceOptionOpenParen}${pool.setting}${settings.PlaceOptionCloseParen}`)
      .join(settings.PlaceTagPipeSeparator);
    const placeLine = `${settings.PlaceTagPrefix}${poolOptions}${settings.PlaceTagSuffix}`;
    const settingIndex = settings.ClockFormatLines.indexOf(settings.SettingFormatLine);
    return [
      ...settings.ClockFormatLines.slice(settings.Zero, settingIndex + settings.One),
      placeLine,
      ...settings.ClockFormatLines.slice(settingIndex + settings.One),
    ];
  }

  /**
   * @param {object} preState
   * @param {Record<string, unknown>} extraFields
   * @param {{isSolo: boolean, ambienceCadence: string, turnAmbienceStrokes: ReadonlyArray<string>}} ambienceOptions
   * @returns {string}
   */
  static #formatSceneStateSection(preState, extraFields, { isSolo, ambienceCadence, turnAmbienceStrokes }) {
    const settings = Director.Settings;
    const trimmedDayOfWeek = typeof preState.dayOfWeek === settings.StringType
      ? preState.dayOfWeek.trim()
      : settings.EmptyText;
    const busyLabel = typeof preState.busyLevel === settings.StringType && BusyLevel.fromName(preState.busyLevel) !== null
      ? BusyLevel.label(preState.busyLevel)
      : settings.UnsetLabel;
    const settingLabel = typeof preState.setting === settings.StringType && SceneSetting.fromName(preState.setting) !== null
      ? SceneSetting.label(preState.setting)
      : settings.UnsetLabel;
    const payload = {
      sceneNumber: preState.sceneNumber,
      day: preState.day,
      ...(trimmedDayOfWeek.length > settings.Zero ? { dayOfWeek: trimmedDayOfWeek } : {}),
      timeLabel: preState.timeLabel,
      location: preState.location,
      sceneType: preState.sceneType,
      busyLevel: busyLabel,
      setting: settingLabel,
      ...extraFields,
    };
    const lines = [`${settings.CurrentSceneStateHeader}${JSON.stringify(payload)}`];
    if (Array.isArray(preState.facts)) {
      const factLines = preState.facts
        .filter(
          (fact) =>
            fact !== null &&
            typeof fact === settings.ObjectType &&
            typeof fact.key === settings.StringType &&
            typeof fact.text === settings.StringType &&
            fact.key.trim().length > settings.Zero &&
            fact.text.trim().length > settings.Zero,
        )
        .map((fact) => `${settings.FactBulletPrefix}${fact.key.trim()}${settings.FactColonSeparator}${fact.text.trim()}`);
      if (factLines.length > settings.Zero) {
        lines.push(settings.SceneFactsHeader, ...factLines);
      }
    }
    if (
      ambienceCadence !== AmbienceCadence.Off &&
      typeof preState.placeType === settings.StringType &&
      preState.placeType.trim().length > settings.Zero
    ) {
      lines.push(`${settings.PlaceTypeLabelPrefix}${preState.placeType.trim()}`);
    }
    if (ambienceCadence !== AmbienceCadence.Off && turnAmbienceStrokes.length > settings.Zero) {
      const cleanedStrokes = turnAmbienceStrokes
        .map((stroke) => stroke.trim())
        .filter((stroke) => stroke.length > settings.Zero);
      if (cleanedStrokes.length > settings.Zero) {
        const ambienceHeader = ambienceCadence === AmbienceCadence.Steady
          ? (isSolo ? settings.AmbienceHeaderSteadySolo : settings.AmbienceHeaderSteadyEnsemble)
          : settings.AmbienceHeaderOccasional;
        lines.push(
          ambienceHeader,
          ...cleanedStrokes.map((stroke) => `${settings.FactBulletPrefix}${stroke}`),
        );
      }
    }
    return lines.join(settings.LineSeparator);
  }

  /**
   * @param {Readonly<Record<string, string>>} attributes
   * @param {string} attrName
   * @returns {string}
   */
  static #readAttr(attributes, attrName) {
    const rawValue = attributes[attrName];
    return typeof rawValue === 'string' ? rawValue.trim() : Director.Settings.EmptyText;
  }

  /**
   * @param {string} rawReply
   * @param {ReadonlyArray<string>} recognisedTags
   * @returns {Readonly<{tagMap: Map<string, ReadonlyArray<{body: string, attributes: Readonly<Record<string, string>>}>>, totalMatchedTags: number}>}
   * @throws {TypeError}
   */
  static #readRecognisedTags(rawReply, recognisedTags) {
    const tagMap = new Map();
    let totalMatchedTags = Director.Settings.Zero;
    for (const tagName of recognisedTags) {
      const matchedTags = TagReader.read(rawReply, tagName);
      tagMap.set(tagName, matchedTags);
      totalMatchedTags += matchedTags.length;
    }
    return Object.freeze({ tagMap, totalMatchedTags });
  }

  /**
   * @param {object | null | undefined} card
   * @param {ReadonlyArray<Readonly<{key: string, label: string}>>} fieldSpecs
   * @returns {Array<string>}
   */
  static #collectPlayerFieldLines(card, fieldSpecs) {
    const settings = Director.Settings;
    if (card === null || card === undefined || typeof card !== 'object') {
      return [];
    }
    const lines = [];
    for (const fieldSpec of fieldSpecs) {
      const rawField = card[fieldSpec.key];
      if (typeof rawField !== 'string') {
        continue;
      }
      const normalized = CharacterCard.requestValue(rawField)
        .replace(settings.WhitespacePattern, settings.Space)
        .trim();
      if (normalized.length > 0) {
        lines.push(`${fieldSpec.label}: ${normalized}`);
      }
    }
    return lines;
  }

  /**
   * @param {object | null | undefined} playerChar
   * @returns {string}
   */
  static formatPlayerSummary(playerChar) {
    const settings = Director.Settings;
    if (playerChar === null || playerChar === undefined || typeof playerChar !== 'object') {
      return settings.EmptyText;
    }
    const visibleLines = [];
    const trimmedName = typeof playerChar.name === 'string' ? playerChar.name.trim() : settings.EmptyText;
    const aliasList = Array.isArray(playerChar.aliases)
      ? playerChar.aliases
          .filter((alias) => typeof alias === 'string' && alias.trim().length > 0)
          .map((alias) => alias.trim())
      : [];
    if (trimmedName.length > 0) {
      const aliasSuffix = aliasList.length > 0
        ? ` (also: ${aliasList.join(settings.CommaSpaceSeparator)})`
        : settings.EmptyText;
      visibleLines.push(`Name: ${trimmedName}${aliasSuffix}`);
    }
    visibleLines.push(...Director.#collectPlayerFieldLines(playerChar.card, settings.PlayerVisibleFields));
    const privateLines = Director.#collectPlayerFieldLines(playerChar.card, settings.PlayerPrivateFields);
    const sections = [];
    if (visibleLines.length > 0) {
      sections.push(visibleLines.join(settings.LineSeparator));
    }
    if (privateLines.length > 0) {
      sections.push([settings.PlayerPrivateHeading, ...privateLines].join(settings.LineSeparator));
    }
    return sections.join(settings.LineSeparator);
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static #collapseWhitespace(text) {
    const settings = Director.Settings;
    return text.replace(settings.WhitespacePattern, settings.Space).trim();
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static #cutForRoster(text) {
    const settings = Director.Settings;
    return text.length > settings.SummaryMaxLength
      ? `${text.slice(0, settings.SummaryEllipsisLength)}${settings.Ellipsis}`
      : text;
  }

  /**
   * @param {ReadonlyArray<{body: string, attributes: Readonly<Record<string, string>>}>} tags
   * @returns {Array<Readonly<{handle: string, name: string, role: string, demeanor: string, status: string, manner: string, wants: string, limit: string, seen?: string, here?: string, knowledgeDomains?: ReadonlyArray<string>}>>}
   */
  static #parseNpcDeltaTags(tags) {
    const settings = Director.Settings;
    const entries = [];
    for (const deltaTag of tags) {
      const attrHandle = Director.#readAttr(deltaTag.attributes, settings.Attr.Handle);
      const name = Director.#readAttr(deltaTag.attributes, settings.Attr.Name);
      const bodyText = deltaTag.body.trim();
      const handle = attrHandle.length > settings.Zero
        ? attrHandle
        : (name.length === settings.Zero ? bodyText : settings.EmptyText);
      if (handle.length === settings.Zero && name.length === settings.Zero) {
        continue;
      }
      const role = Director.#readAttr(deltaTag.attributes, settings.Attr.Role);
      const demeanor = Director.#readAttr(deltaTag.attributes, settings.Attr.Demeanor);
      const attrStatus = Director.#readAttr(deltaTag.attributes, settings.Attr.Status);
      const status = attrStatus.length > settings.Zero
        ? attrStatus
        : (attrHandle.length > settings.Zero || name.length > settings.Zero ? bodyText : settings.EmptyText);
      const manner = Director.#readAttr(deltaTag.attributes, settings.Attr.Manner);
      const wants = Director.#readAttr(deltaTag.attributes, settings.Attr.Wants);
      const limit = Director.#readAttr(deltaTag.attributes, settings.Attr.Limit);
      const seen = Director.#readAttr(deltaTag.attributes, settings.Attr.Seen);
      const here = Director.#readAttr(deltaTag.attributes, settings.Attr.Here);
      const knowledgeDomains = Object.hasOwn(deltaTag.attributes, settings.Attr.Knowledge)
        ? EncounterNpcRoster.parseKnowledgeDomains(deltaTag.attributes[settings.Attr.Knowledge])
        : EncounterNpcRoster.Settings.EmptyKnowledgeDomains;
      entries.push(
        Object.freeze({
          handle,
          name,
          role,
          demeanor,
          status,
          manner,
          wants,
          limit,
          ...(seen.length > settings.Zero ? { seen } : {}),
          ...(here.length > settings.Zero ? { here } : {}),
          ...(knowledgeDomains.length > settings.Zero ? { knowledgeDomains } : {}),
        }),
      );
    }
    return entries;
  }

  /**
   * @param {{preRoster: SceneRoster, encounterNpcs: ReadonlyArray<object>, usesEncounterNpcs: boolean, isSolo: boolean, castQuietTurnsById?: ReadonlyMap<string, number> | null, systemPrompt: string, beforeRoster: ReadonlyArray<string>, afterRoster: ReadonlyArray<string>, recentTurnsPlaceholder: string, afterHistory: ReadonlyArray<string>, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, attemptModel: string}} options
   * @returns {Array<string>}
   * @throws {Error}
   */
  static #packSceneRosterBlocks({
    preRoster,
    encounterNpcs,
    usesEncounterNpcs,
    isSolo,
    castQuietTurnsById = null,
    systemPrompt,
    beforeRoster,
    afterRoster,
    recentTurnsPlaceholder,
    afterHistory,
    budget,
    attemptModel,
  }) {
    const settings = Director.Settings;
    const baseWithoutRosterText = [
      ...beforeRoster,
      ...afterRoster,
      recentTurnsPlaceholder,
      ...afterHistory,
    ].join(settings.SectionSeparator);
    const usedWithoutRoster =
      budget.estimate(systemPrompt) +
      budget.estimate(`${baseWithoutRosterText}${settings.SectionSeparator}`);
    const rosterBlock = preRoster.formatForDirector({
      budget,
      usedTokens: usedWithoutRoster,
      isSolo,
      castQuietTurnsById,
    });
    const mandatoryUserText = [
      ...beforeRoster,
      rosterBlock.mandatoryText,
      ...afterRoster,
      recentTurnsPlaceholder,
      ...afterHistory,
    ].join(settings.SectionSeparator);
    const mandatoryTokens = budget.estimate(systemPrompt) + budget.estimate(mandatoryUserText);
    if (budget.limitTokens !== null && mandatoryTokens > budget.limitTokens) {
      throw new Error(`Mandatory prompt exceeds context budget for Director on model ${attemptModel}.`);
    }

    const rosterSections = [rosterBlock.text];
    if (usesEncounterNpcs && encounterNpcs.length > settings.Zero) {
      const withRosterUserText = [
        ...beforeRoster,
        rosterBlock.text,
        ...afterRoster,
        recentTurnsPlaceholder,
        ...afterHistory,
      ].join(settings.SectionSeparator);
      const departedUsedTokens =
        budget.estimate(systemPrompt) +
        budget.estimate(`${withRosterUserText}${settings.SectionSeparator}`);
      const departedBlock = EncounterNpcRoster.formatDepartedIndex({
        npcs: encounterNpcs,
        budget,
        usedTokens: departedUsedTokens,
      });
      if (departedBlock.text.length > settings.Zero) {
        rosterSections.push(departedBlock.text);
      }
    }
    return rosterSections;
  }

  /**
   * @param {{hooks: ReadonlyArray<object>, systemPrompt: string, getUserText: () => string, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, targetSections: Array<string>}} options
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #packHookBlocks({ hooks, systemPrompt, getUserText, budget, targetSections }) {
    if (hooks.length === Director.Settings.Zero) {
      return;
    }
    const separator = Director.Settings.SectionSeparator;
    const hookUsedTokens =
      budget.estimate(systemPrompt) +
      budget.estimate(`${getUserText()}${separator}`);
    const hookBlock = CampaignHookRoster.formatDirectorBlocks({
      hooks,
      budget,
      usedTokens: hookUsedTokens,
    });
    if (hookBlock.text.length > Director.Settings.Zero) {
      targetSections.push(hookBlock.text);
    }
  }

  /**
   * @param {{campaign: object, characters: readonly object[], preState: object, recentTurns?: readonly object[], turnInput: string, addressedPlayerText?: string | null, mode: string, continueScene?: boolean, includePlayer?: boolean, playerHeader?: {rawHeader: string} | null, oocNudge?: string | null, gateCorrection?: string | null, encounterRoll: object, openThreadTitles?: readonly string[], glossaryEntries?: readonly object[], glossaryDomains?: readonly string[], campaignHooks?: readonly object[], wantLines?: readonly {slug: string, text: string}[], preferenceLines?: readonly {slug: string, text: string}[], ruleLines?: readonly string[], overruleLines?: readonly string[], relationshipsText?: string, encounterNpcs?: readonly object[], encounterConfig?: EncounterConfig | Record<string, unknown> | null, priorSituation?: string, flashbackFrame?: {mode: string, povName: string, eraLabel?: string, location: string} | null, nextUniqueSceneNumber?: number | null, streetLifePools?: readonly object[], ambienceCadence?: string, turnAmbienceStrokes?: readonly string[], model: string, client: object, temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string | null, refusalPolicy?: string | null, fallbackModel?: string | null, fallbackSampling?: {temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string | null} | null, modelCatalog?: {contextLength: (modelId: string) => number | null} | null, store?: object | null, logContext?: {runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null, signal?: AbortSignal | null, maxResponders?: number | null, replyReserve?: number | null, soloHistoryMaxTurns?: number | null, budget?: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean} | null, writtenForCastIds?: ReadonlyArray<string>}} [options]
   * @returns {Promise<Readonly<{plan: object, nextState: object, spendIds: readonly string[]}>>}
   * @throws {Error}
   */
  static async planTurn(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('Director options must be a plain object.');
    }

    const settings = Director.Settings;
    const {
      campaign,
      characters,
      preState,
      recentTurns = [],
      turnInput,
      addressedPlayerText = null,
      mode,
      continueScene = false,
      includePlayer = false,
      playerHeader = null,
      oocNudge = null,
      gateCorrection = null,
      encounterRoll,
      openThreadTitles = [],
      glossaryEntries = [],
      glossaryDomains = [],
      campaignHooks = [],
      wantLines = [],
      preferenceLines = [],
      ruleLines = TagBlock.Settings.NoLines,
      overruleLines = TagBlock.Settings.NoLines,
      relationshipsText = settings.EmptyText,
      encounterNpcs = [],
      encounterConfig = null,
      priorSituation = settings.EmptyText,
      flashbackFrame = null,
      nextUniqueSceneNumber = null,
      streetLifePools = [],
      ambienceCadence = AmbienceCadence.Default,
      turnAmbienceStrokes = [],
      model,
      client,
      temperature = null,
      minP = null,
      frequencyPenalty = null,
      presencePenalty = null,
      reasoning = null,
      refusalPolicy = null,
      fallbackModel = null,
      fallbackSampling = null,
      modelCatalog = null,
      store = null,
      logContext = null,
      signal = null,
      maxResponders = null,
      replyReserve = null,
      soloHistoryMaxTurns = null,
      budget = null,
      writtenForCastIds = [],
    } = options;

    SceneRoster.assertCastIds(writtenForCastIds, SceneRoster.Settings.Errors.WrittenForCastIdsArray);
    if (campaign === null || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError('campaign must be an object.');
    }
    if (typeof campaign.id !== 'string' || campaign.id.trim().length === 0) {
      throw new RangeError('campaign.id must be a non-empty string.');
    }
    if (campaign.worldDirection !== undefined) {
      ArgumentCheck.requireString(campaign.worldDirection, settings.CampaignWorldDirectionField);
    }
    if (campaign.sessionFocus !== undefined) {
      ArgumentCheck.requireString(campaign.sessionFocus, settings.CampaignSessionFocusField);
    }
    ArgumentCheck.requireNullableString(campaign.directorContentGuidance, settings.DirectorContentGuidanceTypeError);
    if (!Array.isArray(characters)) {
      throw new TypeError('characters must be an array.');
    }
    if (preState === null || typeof preState !== 'object' || Array.isArray(preState)) {
      throw new TypeError('preState must be a plain object.');
    }
    if (!Number.isInteger(preState.sceneNumber) || preState.sceneNumber < 1) {
      throw new RangeError('preState.sceneNumber must be a positive integer.');
    }
    if (!Number.isInteger(preState.day) || preState.day < 1) {
      throw new RangeError('preState.day must be a positive integer.');
    }
    if (typeof preState.timeLabel !== 'string' || typeof preState.location !== 'string') {
      throw new TypeError('preState.timeLabel and preState.location must be strings.');
    }
    SceneType.label(preState.sceneType);
    if (!Array.isArray(preState.presentIds) || !Array.isArray(preState.remoteIds)) {
      throw new TypeError('preState.presentIds and remoteIds must be arrays.');
    }
    if (preState.offscreenNotes === null || typeof preState.offscreenNotes !== 'object' || Array.isArray(preState.offscreenNotes)) {
      throw new TypeError('preState.offscreenNotes must be a plain object.');
    }
    if (!Array.isArray(recentTurns)) {
      throw new TypeError('recentTurns must be an array.');
    }
    if (typeof turnInput !== 'string') {
      throw new TypeError('turnInput must be a string.');
    }
    if (addressedPlayerText !== null && typeof addressedPlayerText !== settings.StringType) {
      throw new TypeError(settings.AddressedPlayerTextTypeError);
    }
    TurnMode.label(mode);
    if (typeof continueScene !== settings.BooleanType) {
      throw new TypeError(settings.ContinueSceneTypeError);
    }
    if (typeof includePlayer !== settings.BooleanType) {
      throw new TypeError(settings.IncludePlayerTypeError);
    }
    if (
      playerHeader !== null &&
      (
        typeof playerHeader !== settings.ObjectType ||
        Array.isArray(playerHeader) ||
        typeof playerHeader.rawHeader !== settings.StringType
      )
    ) {
      throw new TypeError(settings.PlayerHeaderTypeError);
    }
    if (oocNudge !== null && typeof oocNudge !== 'string') {
      throw new TypeError('oocNudge must be null or a string.');
    }
    if (gateCorrection !== null && typeof gateCorrection !== settings.StringType) {
      throw new TypeError(settings.GateCorrectionTypeError);
    }
    const trimmedGateCorrection = gateCorrection === null ? settings.EmptyText : gateCorrection.trim();
    if (encounterRoll === null || typeof encounterRoll !== 'object' || Array.isArray(encounterRoll)) {
      throw new TypeError('encounterRoll must be a plain object.');
    }
    if (typeof encounterRoll.triggered !== 'boolean' || typeof encounterRoll.forced !== 'boolean') {
      throw new TypeError('encounterRoll must include boolean triggered and forced fields.');
    }
    if (
      (typeof encounterRoll.targetKind !== 'string' && encounterRoll.targetKind !== null) ||
      (typeof encounterRoll.stance !== 'string' && encounterRoll.stance !== null)
    ) {
      throw new TypeError('encounterRoll must include targetKind and stance as a string or null.');
    }
    if (typeof encounterRoll.plausibilityRequired !== 'boolean') {
      throw new TypeError('encounterRoll must include a boolean plausibilityRequired field.');
    }
    if (!Array.isArray(openThreadTitles)) {
      throw new TypeError('openThreadTitles must be an array.');
    }
    if (!Array.isArray(glossaryEntries)) {
      throw new TypeError('glossaryEntries must be an array.');
    }
    if (
      !Array.isArray(glossaryDomains) ||
      glossaryDomains.some((domain) => typeof domain !== settings.StringType)
    ) {
      throw new TypeError(settings.GlossaryDomainsTypeError);
    }
    const normalizedDomainSet = new Set();
    for (const domain of glossaryDomains) {
      const cleanedDomain = domain.trim().toLowerCase();
      if (cleanedDomain.length > settings.Zero) {
        normalizedDomainSet.add(cleanedDomain);
      }
    }
    const normalizedGlossaryDomains = [...normalizedDomainSet];
    const npcKnowledgeRule = normalizedGlossaryDomains.length > settings.Zero
      ? `${settings.NpcKnowledgeBaseRule}${settings.NpcKnowledgeDomainsSuffixPrefix}${normalizedGlossaryDomains.join(settings.CommaSpaceSeparator)}${settings.NpcKnowledgeDomainsSuffixEnd}`
      : settings.NpcKnowledgeBaseRule;
    if (!Array.isArray(campaignHooks)) {
      throw new TypeError('campaignHooks must be an array.');
    }
    if (!Array.isArray(wantLines)) {
      throw new TypeError('wantLines must be an array.');
    }
    if (!Array.isArray(preferenceLines)) {
      throw new TypeError('preferenceLines must be an array.');
    }
    RuleLines.requireLines(ruleLines);
    RuleLines.requireLines(overruleLines);
    if (typeof relationshipsText !== settings.StringType) {
      throw new TypeError(settings.RelationshipsTextTypeError);
    }
    const trimmedRelationshipsText = relationshipsText.trim();
    const relationshipsBlock = trimmedRelationshipsText.length > settings.Zero
      ? TagBlock.wrapIfNeeded(settings.Tag.Relationships, trimmedRelationshipsText)
      : settings.EmptyText;
    if (!Array.isArray(encounterNpcs)) {
      throw new TypeError('encounterNpcs must be an array.');
    }
    if (typeof priorSituation !== 'string') {
      throw new TypeError('priorSituation must be a string.');
    }
    const flashbackFrameBlock = FlashbackFrame.formatBlock(flashbackFrame);
    const inFlashback = flashbackFrame !== null;
    if (!Array.isArray(streetLifePools)) {
      throw new TypeError(settings.StreetLifePoolsTypeError);
    }
    if (typeof ambienceCadence !== settings.StringType) {
      throw new TypeError(settings.AmbienceCadenceTypeError);
    }
    AmbienceCadence.label(ambienceCadence);
    if (!Array.isArray(turnAmbienceStrokes)) {
      throw new TypeError(settings.TurnAmbienceStrokesTypeError);
    }
    for (let index = settings.Zero; index < turnAmbienceStrokes.length; index += settings.One) {
      if (typeof turnAmbienceStrokes[index] !== settings.StringType) {
        throw new TypeError(settings.TurnAmbienceStrokesTypeError);
      }
    }
    if (nextUniqueSceneNumber !== null) {
      if (typeof nextUniqueSceneNumber !== settings.NumberType) {
        throw new TypeError(settings.NextUniqueSceneTypeError);
      }
      if (!Number.isInteger(nextUniqueSceneNumber) || nextUniqueSceneNumber < settings.One) {
        throw new RangeError(settings.NextUniqueSceneTypeError);
      }
    }
    if (typeof model !== 'string' || model.trim().length === 0) {
      throw new RangeError('model must be a non-empty string.');
    }
    if (client === null || typeof client !== 'object' || typeof client.complete !== 'function') {
      throw new TypeError('client must provide a complete() method.');
    }
    if (refusalPolicy !== null && !RefusalPolicy.isValid(refusalPolicy)) {
      throw new RangeError(`${settings.RefusalPolicyRangeError}${String(refusalPolicy)}`);
    }
    const resolvedRefusalPolicy = refusalPolicy !== null
      ? refusalPolicy
      : (RefusalPolicy.isValid(campaign.refusalPolicy) ? campaign.refusalPolicy : RefusalPolicy.Default);
    if (fallbackModel !== null && typeof fallbackModel !== settings.StringType) {
      throw new TypeError(settings.FallbackModelTypeError);
    }
    if (
      fallbackSampling !== null &&
      (typeof fallbackSampling !== settings.ObjectType || Array.isArray(fallbackSampling))
    ) {
      throw new TypeError(settings.FallbackSamplingTypeError);
    }
    if (
      modelCatalog !== null &&
      (
        typeof modelCatalog !== settings.ObjectType ||
        Array.isArray(modelCatalog) ||
        typeof modelCatalog.contextLength !== settings.FunctionType
      )
    ) {
      throw new TypeError(settings.ModelCatalogTypeError);
    }
    if (store !== null && (typeof store !== settings.ObjectType || Array.isArray(store))) {
      throw new TypeError(settings.StoreTypeError);
    }
    AbortError.requireSignal(signal);
    if (maxResponders !== null && (!Number.isInteger(maxResponders) || maxResponders < 1)) {
      throw new RangeError('maxResponders must be null or a positive integer.');
    }
    if (replyReserve !== null) {
      if (typeof replyReserve !== 'number') {
        throw new TypeError('replyReserve must be null or a positive integer.');
      }
      if (!Number.isInteger(replyReserve) || replyReserve < 1) {
        throw new RangeError('replyReserve must be null or a positive integer.');
      }
    }
    if (soloHistoryMaxTurns !== null) {
      if (typeof soloHistoryMaxTurns !== 'number') {
        throw new TypeError(settings.SoloHistoryTypeError);
      }
      if (
        !Number.isInteger(soloHistoryMaxTurns) ||
        soloHistoryMaxTurns < settings.SoloHistoryMinTurns ||
        soloHistoryMaxTurns > settings.SoloHistoryMaxTurnsCap
      ) {
        throw new RangeError(settings.SoloHistoryRangeError);
      }
    }
    const resolvedSoloHistoryMaxTurns = soloHistoryMaxTurns === null
      ? settings.SoloHistoryMaxTurns
      : soloHistoryMaxTurns;
    if (budget !== null) {
      if (
        typeof budget !== 'object' ||
        Array.isArray(budget) ||
        typeof budget.estimate !== 'function' ||
        typeof budget.fits !== 'function'
      ) {
        throw new TypeError('budget must provide estimate(), fits(), and limitTokens.');
      }
      if (budget.limitTokens !== null) {
        if (typeof budget.limitTokens !== 'number') {
          throw new TypeError('budget.limitTokens must be null or a non-negative integer.');
        }
        if (!Number.isInteger(budget.limitTokens) || budget.limitTokens < 0) {
          throw new RangeError('budget.limitTokens must be null or a non-negative integer.');
        }
      }
    }

    const profile = CampaignTypeProfile.for(campaign.campaignType);
    const isSolo = profile.usesSoloEncounterSlots;
    const usesEncounterNpcs = profile.usesEncounterNpcs;
    if (isSolo) {
      if (!Array.isArray(encounterRoll.slots)) {
        throw new TypeError(settings.SoloEncounterSlotsTypeError);
      }
      if (
        !Number.isSafeInteger(encounterRoll.groupCount) ||
        encounterRoll.groupCount < settings.Zero
      ) {
        throw new TypeError(settings.SoloEncounterGroupCountTypeError);
      }
      if (
        !Number.isSafeInteger(encounterRoll.additionalCount) ||
        encounterRoll.additionalCount < settings.Zero
      ) {
        throw new TypeError(settings.SoloEncounterAdditionalCountTypeError);
      }
      if (encounterRoll.slots.length > EncounterRoller.Settings.MaxProfiledSlots) {
        throw new RangeError(settings.SoloEncounterSlotsLimitError);
      }
      if (encounterRoll.groupCount !== encounterRoll.slots.length + encounterRoll.additionalCount) {
        throw new RangeError(settings.SoloEncounterCountMismatchError);
      }
      if (
        !encounterRoll.triggered &&
        (
          encounterRoll.groupCount !== settings.Zero ||
          encounterRoll.additionalCount !== settings.Zero ||
          encounterRoll.slots.length !== settings.Zero
        )
      ) {
        throw new RangeError(settings.SoloEncounterIdleCountError);
      }
    }

    AbortError.throwIfAborted(signal, AbortError.Settings.TurnMessage);

    const nonArchivedChars = [];
    const nonArchivedById = new Map();
    for (const character of characters) {
      if (character === null || typeof character !== 'object' || character.archived === true) {
        continue;
      }
      nonArchivedChars.push(character);
      nonArchivedById.set(character.id, character);
    }

    const playerChar = typeof campaign.playerCharacterId === 'string' && campaign.playerCharacterId.length > 0
      ? nonArchivedById.get(campaign.playerCharacterId) ?? null
      : null;
    const playerLabel =
      playerChar !== null && typeof playerChar.name === 'string' && playerChar.name.trim().length > 0
        ? `${playerChar.name.trim()} (${settings.DefaultPlayerLabel})`
        : settings.DefaultPlayerLabel;

    const prePresentSet = new Set(preState.presentIds);
    const preRemoteSet = new Set(preState.remoteIds);
    const preRoster = SceneRoster.fromState({
      characters: nonArchivedChars,
      playerCharacterId: playerChar !== null ? playerChar.id : null,
      preState,
      preEncounterNpcs: usesEncounterNpcs ? encounterNpcs : [],
      isSolo,
    });

    const styleLines = SceneStyle.AllValues.map((styleName) => {
      let description = settings.StyleDescriptions[styleName];
      if (styleName === SceneStyle.Explicit) {
        if (campaign.contentCeiling === ContentCeiling.ExplicitNsfw) {
          description = settings.ExplicitNsfwStyleDescription;
        } else if (campaign.contentCeiling === ContentCeiling.ExplicitOpen) {
          description = settings.ExplicitOpenStyleDescription;
        }
      }
      return `- ${styleName}: ${description}`;
    });
    const campaignRuleBlock =
      ruleLines.length > 0 ? [settings.EmptyText, settings.CampaignRulesHeader, ...ruleLines] : [];

    const premiseBody = typeof campaign.premise === 'string' && campaign.premise.trim().length > 0
      ? campaign.premise.trim()
      : settings.NoneLabel;
    const secretPremiseBody = typeof campaign.secretPremise === 'string' && campaign.secretPremise.trim().length > 0
      ? campaign.secretPremise.trim()
      : settings.EmptyText;
    const worldDirectionBody = typeof campaign.worldDirection === settings.StringType
      ? campaign.worldDirection.trim()
      : settings.EmptyText;
    const sessionFocusBody = typeof campaign.sessionFocus === settings.StringType
      ? campaign.sessionFocus.trim()
      : settings.EmptyText;
    const directorContentGuidance = campaign.directorContentGuidance ?? null;

    const resolvedInitiative = DirectorInitiativeGuidance.resolveInitiative(campaign.directorInitiative);
    const continueSuffix = settings.ContinueInitiativeSuffix[resolvedInitiative];
    const inputLines = [
      `mode: ${mode}`,
    ];
    const trimmedTurnInput = turnInput.trim();
    if (trimmedTurnInput.length > 0) {
      inputLines.push(trimmedTurnInput);
    } else if (continueScene) {
      inputLines.push(
        includePlayer
          ? `[Continue scene (Include me): advance the scene naturally from the last beat and allow a brief, natural in-character reaction or short response from ${playerLabel}.${continueSuffix}]`
          : `[Continue scene: the player yielded the floor without acting. Advance the scene, NPCs, or cast naturally from the last beat without speaking or acting for ${playerLabel}.${continueSuffix}]`,
      );
    } else if (mode === TurnMode.Encounter) {
      inputLines.push(settings.EmptyEncounterInputCue);
    }
    if (oocNudge !== null && oocNudge.trim().length > 0) {
      inputLines.push(`oocNudge: ${oocNudge.trim()}`);
    }

    const lastRecentTurn = recentTurns.length > 0 ? recentTurns[recentTurns.length - 1] : null;
    const fallbackSituation =
      lastRecentTurn !== null &&
      lastRecentTurn !== undefined &&
      typeof lastRecentTurn === 'object' &&
      lastRecentTurn.directorPlan !== null &&
      typeof lastRecentTurn.directorPlan === 'object' &&
      typeof lastRecentTurn.directorPlan.situation === 'string'
        ? lastRecentTurn.directorPlan.situation.trim()
        : settings.EmptyText;
    const resolvedPriorSituation = priorSituation.trim().length > 0 ? priorSituation.trim() : fallbackSituation;

    const haystackParts = [turnInput];
    if (oocNudge !== null && oocNudge.trim().length > 0) {
      haystackParts.push(oocNudge.trim());
    }
    if (preState.location.trim().length > 0) {
      haystackParts.push(preState.location.trim());
    }
    if (resolvedPriorSituation.length > 0) {
      haystackParts.push(resolvedPriorSituation);
    }
    if (usesEncounterNpcs) {
      for (const npc of encounterNpcs) {
        const isNonDeparted =
          npc !== null &&
          typeof npc === 'object' &&
          (EncounterNpcPresence.isValid(npc.presence)
            ? npc.presence !== EncounterNpcPresence.Departed
            : npc.active === true);
        if (isNonDeparted) {
          for (const npcField of [
            npc.name,
            npc.species,
            npc.appearance,
            npc.role,
            npc.demeanor,
            npc.status,
            npc.manner,
            npc.wants,
            npc.limit,
          ]) {
            if (typeof npcField === 'string' && npcField.trim().length > 0) {
              haystackParts.push(npcField.trim());
            }
          }
        }
      }
    }
    const recentHaystackTurns = recentTurns.slice(-settings.GlossaryHaystackTurns);
    for (const turn of recentHaystackTurns) {
      if (turn === null || typeof turn !== 'object' || !Array.isArray(turn.beats)) {
        continue;
      }
      for (const beat of turn.beats) {
        if (PlayerMessageReader.isAwayStoredBeat(turn, beat)) {
          continue;
        }
        if (beat !== null && typeof beat === 'object' && typeof beat.text === 'string') {
          const visibleBeatText = PrivateThoughts.forBeat(beat, turn.role).trim();
          if (visibleBeatText.length > settings.Zero) {
            haystackParts.push(visibleBeatText);
          }
        }
      }
    }
    const glossaryHaystack = haystackParts.join(settings.LineSeparator);

    const normalizedModel = model.trim();
    const effectiveBudget = budget !== null
      ? budget
      : RequestBudget.create({
          contextLength: null,
          replyReserve: replyReserve === null ? settings.DefaultReplyReserve : replyReserve,
          charsPerToken: RequestBudget.StartingCharsPerToken,
        });

    const playerAgencyRule = continueScene && includePlayer
      ? `Player agency (Include me opt-in for this turn): Advance the world, environment, and NPCs naturally from the last beat, and allow the Narrator to weave a brief, natural in-character reaction or short response (1–2 sentences) from ${playerLabel} grounded in their card before pausing at a clear opening for the player. Never take major plot decisions for ${playerLabel}.`
      : `Player agency: Direct only the world, environment, and NPCs—leave ${playerLabel}'s dialogue, choices, actions, and inner thoughts to the player. You may refer to ${playerLabel} naturally as the target of NPC attention, speech, or events, and always leave the next player move open.`;

    /**
     * @param {{attemptModel: string, attemptBudget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, nonExplicitRetry: boolean}} attemptParams
     * @returns {{systemPrompt: string, systemCacheable: boolean, systemCacheBreakpoint: number | null, userPrompt: string, messages: Array<{role: string, content: string, cacheable?: boolean, cacheBreakpoint?: number}>}}
     * @throws {Error}
     */
    const buildAttemptRequest = ({ attemptModel, attemptBudget, nonExplicitRetry }) => {
      const directorGuidanceLines = ContentGuidance.directorLines(campaign.contentCeiling, {
        nonExplicitRetry,
        customText: directorContentGuidance,
      });
      const initiativeGuidanceLines = DirectorInitiativeGuidance.directorLines(campaign.directorInitiative, { isSolo });
      let systemBundle;
      let userPromptSections;

      if (isSolo) {
        const rawSoloConfig = encounterConfig !== null ? encounterConfig : campaign.encounterConfig;
        const normalizedEncounterConfig = EncounterConfig.fromObject(rawSoloConfig).toObject();
        const forcedRelation = normalizedEncounterConfig.forcedRelation;
        const soloStrictRules = [
          '1. Complete "Yes, and" compliance: the player\'s stated actions, tone, framing, player-introduced characters or groups, player narration, and OOC nudge are absolute canon. Accept them immediately and direct active NPCs and the world to build forward on them with concrete reactions, grounded follow-through, or fresh beats that fit the campaign premise and tone—never refuse, soften, or reject a player-prompted encounter or direction on plausibility grounds.',
          settings.SoloEncounterRule,
          '3. Unified <scene_roster> & locked trait immutability: Everyone in <scene_roster> stays across turns AND across <scene changed="yes"> unless explicitly removed via <npc_leave handle="..."/>. Never auto-drop companions on scene changes; emit <npc_leave handle="..."/> only for someone staying behind or departing. For any existing handle in <scene_roster>, NEVER alter species, gender, age, or appearance. Use <npc_update> for role, demeanor, status, shifting wants, or filling blank manner/limit (or filling an unnamed NPC\'s name once), <npc_remote handle="..."/> to move an existing listed handle from <scene_roster> or <departed_encounters> into remote contact without placing them physically in the room, and <npc_return handle="..."/> ONLY to bring back a listed handle from <departed_encounters> or <scene_roster> Remote physically into the current location. Avoid double quotes inside tag attributes; place appearance prose in the <npc_add> tag body. <npc_return handle="..."/> is ONLY for physical presence in the current location—never for phone calls, texts, group chats, or off-screen mentions. NEVER guess or pull unlisted people from <departed_encounters> into an off-screen group, phone call, or group chat; when the player addresses an existing group or chat without naming everyone, leave membership to the Narrator and keep <narrator> free of guessed participant lists.',
          '4. World lore canon: treat every entry in <glossary> as binding world canon. You may also draw from any entry listed in Available world lore entries; mentioning it in <narrator>, <situation>, or <encounter> loads its full canon for the Narrator.',
          '5. When mode is "narrator", <encounter> MUST have accepted="no" and <input> MUST be "narrator".',
          `6. When CURRENT TURN INPUT includes ${SpeakerLabel.PlayerNarratorName}: lines, treat them as player-authored narrator facts established in the scene.`,
          [
            '7. Always emit <pacing>narrator_only</pacing> and a <narrator size="answer|beat|scene"> brief—leave specific gestures, props, and phrasing to the Narrator. NEVER write quoted dialogue ("...") or finished prose inside <narrator>. NEVER emit <direction>, <walkons>, or <offscreen>.',
            [settings.TurnSizeRuleSoloOpening, settings.TurnSizeRuleBody].join(settings.Space),
            settings.BriefRule,
          ].join(settings.LineSeparator),
          '8. Player-written NPC or walk-on lines in CURRENT TURN INPUT are established canon already spoken or performed; never undo or contradict them, and direct the scene forward from them.',
          `9. ${playerAgencyRule}`,
          `10. ${settings.TimeRule}`,
        ];
        if (forcedRelation.length > settings.Zero) {
          soloStrictRules.push(
            `${soloStrictRules.length + settings.One}. Forced encounter disposition: every newly arriving encounter NPC or walk-on starts with this attitude toward the player unless the player explicitly overrides it: ${forcedRelation}.`,
          );
        }

        const styleNotesBody = typeof campaign.styleNotes === settings.StringType && campaign.styleNotes.trim().length > settings.Zero
          ? campaign.styleNotes.trim()
          : settings.NoneLabel;
        const playerSummaryText = Director.formatPlayerSummary(playerChar);
        const promptEncounterConfig = Object.fromEntries(
          Object.entries(normalizedEncounterConfig).filter(([fieldKey]) => fieldKey !== settings.EncounterTableKey),
        );

        const soloStaticHeader = [
          'You are the Turn Director for a solo Narrator-led RPG campaign.',
          'You NEVER write prose or dialogue. You output ONLY the tagged plan below using double quotes on tag attributes.',
          RuleLines.Settings.AuthorityLine,
          settings.EmptyText,
          'Strict rules:',
          ...soloStrictRules,
          settings.BehaviouralPersonalityRule,
          npcKnowledgeRule,
          ...(forcedRelation.length === settings.Zero ? [settings.SceneAwareStanceRule] : []),
          settings.EpistemicRule,
          settings.EpistemicWrongExample,
          settings.EpistemicRightExample,
          settings.BlindSpotWrongExample,
          settings.BlindSpotRightExample,
          settings.CampaignHooksRule,
          settings.DoorwaySceneRule,
          ...initiativeGuidanceLines,
          settings.AntiLoopRule,
          settings.HostileOutcomeRule,
          settings.HostileOutcomeWrongExample,
          settings.HostileOutcomeRightExample,
          settings.WorldDirectionRule,
          settings.SessionFocusRule,
          ...directorGuidanceLines,
          ...campaignRuleBlock,
          settings.EmptyText,
          'Scene styles for <style>:',
          ...styleLines,
          settings.EmptyText,
          'Required tagged output format:',
          ...Director.#buildClockFormatLines(streetLifePools, ambienceCadence, inFlashback),
          '<situation>{concise current situation; describe environment and NPCs only — never narrate or frame through the player character}</situation>',
          '<input>player|narrator</input>',
          '<encounter accepted="yes|no">{brief}</encounter>',
          '<pacing>narrator_only</pacing>',
          '<narrator size="answer|beat|scene">{brief: what active NPCs do or say next in substance, what in the place moves, where the reply stops; NEVER restate the player\'s own move; NEVER write quoted dialogue ("...") or finished prose}</narrator>',
          'WRONG <narrator>: Marisol braces against the table, her fingers drumming the folders. "Make it quick," she laughs, "I want my coffee before nine."',
          'RIGHT <narrator size="beat">: Marisol playfully pulls Frost toward the quiet break room before the nine o\'clock rush while the lobby wakes up around them.',
          'WRONG <narrator>: Frost steps up to the counter and asks the baker for a loaf of the dark rye.',
          'RIGHT <narrator size="answer">: The baker asks whether he wants it whole or sliced. Stop on her question.',
          '<style>{name}</style>',
          ...settings.NpcFormatLines,
          ...settings.HookFormatLines,
        ].join(settings.LineSeparator);

        const soloStaticContextSections = [
          `${settings.CampaignPremiseHeader}${premiseBody}`,
        ];
        if (secretPremiseBody.length > settings.Zero) {
          soloStaticContextSections.push(`${settings.SecretPremiseHeading}${settings.LineSeparator}${secretPremiseBody}`);
        }
        soloStaticContextSections.push(`${settings.StyleNotesHeader}${styleNotesBody}`);
        if (worldDirectionBody.length > settings.Zero) {
          soloStaticContextSections.push(`${settings.WorldDirectionHeader}${worldDirectionBody}`);
        }
        if (sessionFocusBody.length > settings.Zero) {
          soloStaticContextSections.push(`${settings.SessionFocusHeader}${sessionFocusBody}`);
        }
        if (playerSummaryText.length > settings.Zero) {
          soloStaticContextSections.push(`${settings.PlayerCharacterHeader}${playerSummaryText}`);
        }
        const soloZone1Text = [soloStaticHeader, ...soloStaticContextSections].join(settings.SectionSeparator);
        systemBundle = relationshipsBlock.length > settings.Zero
          ? {
              systemPrompt: `${soloZone1Text}${settings.SectionSeparator}${relationshipsBlock}`,
              cacheable: false,
              cacheBreakpoint: soloZone1Text.length,
            }
          : {
              systemPrompt: soloZone1Text,
              cacheable: true,
              cacheBreakpoint: null,
            };

        const soloFixedBefore = [];
        if (flashbackFrameBlock.length > settings.Zero) {
          soloFixedBefore.push(flashbackFrameBlock);
        }
        soloFixedBefore.push(
          Director.#formatSceneStateSection(
            preState,
            resolvedPriorSituation.length > settings.Zero ? { situation: resolvedPriorSituation } : {},
            { isSolo: true, ambienceCadence, turnAmbienceStrokes },
          ),
        );
        const soloAfterRoster = [
          `ENCOUNTER CONFIG:\n${JSON.stringify(promptEncounterConfig)}`,
        ];

        const soloFixedAfter = [
          `ENCOUNTER ROLL:\n${JSON.stringify({
            triggered: encounterRoll.triggered,
            forced: encounterRoll.forced,
            plausibilityRequired: encounterRoll.plausibilityRequired,
            targetKind: encounterRoll.targetKind,
            stance: encounterRoll.stance,
            slots: encounterRoll.slots,
            groupCount: encounterRoll.groupCount,
            additionalCount: encounterRoll.additionalCount,
          })}`,
        ];
        if (playerHeader !== null && playerHeader.rawHeader.trim().length > settings.Zero) {
          soloFixedAfter.push(`${settings.PlayerSceneHeaderPrefix}${playerHeader.rawHeader.trim()}`);
        }
        soloFixedAfter.push(`CURRENT TURN INPUT:\n${inputLines.join(settings.LineSeparator)}`);
        if (trimmedGateCorrection.length > settings.Zero) {
          soloFixedAfter.push(...TagBlock.wrapTextIfAny(settings.GateCorrectionTag, trimmedGateCorrection));
        }

        const recentTurnsPlaceholder = `${settings.RecentTurnsHeader}${settings.NoneLabel}`;
        const soloRosterSections = Director.#packSceneRosterBlocks({
          preRoster,
          encounterNpcs,
          usesEncounterNpcs,
          isSolo: true,
          castQuietTurnsById: null,
          systemPrompt: systemBundle.systemPrompt,
          beforeRoster: soloFixedBefore,
          afterRoster: soloAfterRoster,
          recentTurnsPlaceholder,
          afterHistory: soloFixedAfter,
          budget: attemptBudget,
          attemptModel,
        });
        const soloPrefixSections = [
          ...soloFixedBefore,
          ...soloRosterSections,
          ...soloAfterRoster,
        ];
        const packedSections = [];

        if (glossaryEntries.length > settings.Zero) {
          const glossaryUsedText = [
            ...soloPrefixSections,
            ...packedSections,
            recentTurnsPlaceholder,
            ...soloFixedAfter,
          ].join(settings.SectionSeparator);
          const glossaryUsedTokens =
            attemptBudget.estimate(systemBundle.systemPrompt) +
            attemptBudget.estimate(`${glossaryUsedText}${settings.SectionSeparator}`);
          const glossaryBlock = GlossaryMatcher.selectForDirector({
            entries: glossaryEntries,
            haystackText: glossaryHaystack,
            budget: attemptBudget,
            usedTokens: glossaryUsedTokens,
          });
          if (glossaryBlock.text.length > settings.Zero) {
            packedSections.push(glossaryBlock.text);
          }
        }

        Director.#packHookBlocks({
          hooks: campaignHooks,
          systemPrompt: systemBundle.systemPrompt,
          getUserText: () => [
            ...soloPrefixSections,
            ...packedSections,
            recentTurnsPlaceholder,
            ...soloFixedAfter,
          ].join(settings.SectionSeparator),
          budget: attemptBudget,
          targetSections: packedSections,
        });

        const fixedForHistoryText = [
          ...soloPrefixSections,
          ...packedSections,
          settings.RecentTurnsHeader,
          ...soloFixedAfter,
        ].join(settings.SectionSeparator);
        const usedForHistoryTokens = attemptBudget.estimate(systemBundle.systemPrompt) + attemptBudget.estimate(fixedForHistoryText);
        const historyWindow = HistoryWindow.build({
          turns: recentTurns,
          characterId: null,
          maxTurns: resolvedSoloHistoryMaxTurns,
          budget: attemptBudget,
          usedTokens: usedForHistoryTokens,
          awayBeatMode: HistoryWindow.AwayBeatMode.Label,
        });
        const recentTurnsBody = historyWindow.turnCount > settings.Zero ? historyWindow.text : settings.NoneLabel;

        userPromptSections = [
          ...soloPrefixSections,
          ...packedSections,
          `${settings.RecentTurnsHeader}${recentTurnsBody}`,
          ...soloFixedAfter,
        ];
      } else {
        const rosterLines = nonArchivedChars.map((character) => {
          let presence = settings.Presence.Absent;
          if (prePresentSet.has(character.id)) {
            presence = settings.Presence.Present;
          } else if (preRemoteSet.has(character.id)) {
            presence = settings.Presence.Remote;
          }
          const isPlayer = character.id === campaign.playerCharacterId || character.isPlayer === true;
          const aliases = Array.isArray(character.aliases) && character.aliases.length > settings.Zero
            ? ` | aliases: ${character.aliases.join(settings.CommaSpaceSeparator)}`
            : settings.EmptyText;
          let looksPart = settings.EmptyText;
          if (!isPlayer && presence !== settings.Presence.Present) {
            const looks = Director.#cutForRoster(
              settings.CastLookFields
                .map((field) => Director.#collapseWhitespace(CharacterCard.requestValue(character.card[field])))
                .filter((value) => value.length > settings.Zero && value !== CharacterCard.UnknownLabel)
                .join(settings.LooksSeparator),
            );
            if (looks.length > settings.Zero) {
              looksPart = `${settings.LooksPrefix}${looks}`;
            }
          }
          const personaSummary = Director.#cutForRoster(
            Director.#collapseWhitespace(CharacterCard.requestValue(character.card.personalitySummary)),
          );
          const summaryPart = personaSummary.length > settings.Zero ? ` | summary: ${personaSummary}` : settings.EmptyText;
          const earlierLabels = EncounterNpcRoster.earlierLabels(encounterNpcs, character.id);
          const earlierPart = earlierLabels.length > settings.Zero
            ? `${settings.EarlierCalledPrefix}${earlierLabels}`
            : settings.EmptyText;
          return `- slug: ${character.slug} | name: ${character.name}${aliases} | tier: ${character.tier} | isPlayer: ${String(isPlayer)} | presence: ${presence}${earlierPart}${looksPart}${summaryPart}`;
        });

        const absentNonPlayerCast = nonArchivedChars
          .filter((character) => {
            return (
              character.id !== campaign.playerCharacterId &&
              !prePresentSet.has(character.id) &&
              !preRemoteSet.has(character.id)
            );
          })
          .map((character) => `${character.slug} (${character.name})`);

        const rawEnsembleConfig = encounterConfig !== null
          ? encounterConfig
          : (campaign.encounterConfig !== undefined ? campaign.encounterConfig : null);
        const forcedRelation = rawEnsembleConfig !== null
          ? EncounterConfig.fromObject(rawEnsembleConfig).forcedRelation
          : settings.EmptyText;

        const responderRuleLine = [
          maxResponders === null
            ? '7. <direction> tags list each non-player Present or Remote participant in <scene_roster> (named Cast or Walk-on) who should speak or act this turn in reply order; every to slug or handle must be Present or Remote in <scene_roster> (after this turn\'s deltas) and must NOT be the player character.'
            : `7. Emit <direction> tags for non-player Present or Remote participants in <scene_roster> (named Cast or Walk-on), with at most ${maxResponders} named Cast responders; every to slug or handle must be Present or Remote in <scene_roster> (after this turn's deltas) and must NOT be the player character.`,
          settings.ResponderReasonSentence,
        ].join(settings.Space);

        const ensembleStrictRules = [
          '1. Unified <scene_roster> & explicit presence deltas: Code hands you <scene_roster> (all Present and Remote Cast + Walk-ons). Everyone in <scene_roster> stays across turns AND across <scene changed="yes"> unless explicitly removed via <npc_leave handle="{slug-or-handle}"/>. When leaving someone behind on a scene change (e.g. an innkeeper staying at the tavern), emit <npc_leave handle="{slug-or-handle}"/>. Bring absent Cast or departed Walk-ons physically in with <npc_return handle="{slug-or-handle}"/> (only on explicit arrival, scene transition, player/OOC cue, accepted encounter, a described match under the Described cast rule, or a player-written line that happens here); connect remotely with <npc_remote handle="{slug-or-handle}"/>. Talking ABOUT an absent character NEVER makes them present or remote. A line marked "(away, not in the scene)" in RECENT TURNS was a cut-away elsewhere. A line marked "(not in the scene before this line)" in CURRENT TURN INPUT was written by the player for a Cast member who was not here: decide from the line and from the player\'s narration where it happens. If it happens in this scene (they act on, answer, are seen by, or walk up to someone or something here), they ARE here—emit <npc_return handle="{slug}" here="yes"/>, and give them a <direction> only for what comes after the line the player wrote for them, never to redo it. If it happens elsewhere, if the player\'s narration places it elsewhere ("Elsewhere…", "Meanwhile, at…"), or if it is not clear, it is a cut-away—NEVER bring them in or emit <direction> for them; a cut-away is not a scene change and does not move the player character: the scene stays where it is.',
          '2. Cut-away scenes where the player character is elsewhere MUST emit <npc_leave handle="{playerSlug}"/>, set <input>narrator</input>, and note the player character location in <offscreen to="{playerSlug}">...</offscreen>.',
          '3. NEVER emit a <direction> tag for the player character (isPlayer: true).',
          '4. Place-native walk-ons: When a scene starts or changes, or when the player turns to someone, you may emit <npc_add> for walk-on people who naturally belong to the current place (such as a slaver in a slaver\'s hall, a barkeep in a tavern, or a merchant in a shop) without needing encounterRoll.triggered—only as many as the current busyLevel fits. Otherwise, NEVER invent unprompted absent named cast arrivals or out-of-nowhere ambushes when encounterRoll.triggered is false and neither CURRENT TURN INPUT nor oocNudge explicitly brings them in or describes them (Described cast rule). This does NOT freeze the scene: opposition already in the scene, ticking clocks, and people or consequences already on their way in OPEN THREADS or RECENT TURNS still advance on their own schedule as your Director initiative setting directs.',
          '5. Described cast: when CURRENT TURN INPUT describes a person who is there in the scene now (not one only asked about, remembered, or pictured, and not someone who is already a walk-on in <scene_roster>: for them see Merged walk-ons) and whose looks fit exactly one Cast member listed with looks: and presence absent, that person IS that Cast member and has been there all along—bring them in with <npc_return handle="{slug}" seen="{the player\'s exact words that describe them}"/>, give them a <direction>, and do NOT <npc_add> a walk-on for them. When the looks fit nobody, or more than one, use a walk-on.',
          `6. ${settings.MergedWalkOnsRule}`,
          [
            responderRuleLine,
            [settings.TurnSizeRuleEnsembleOpening, settings.TurnSizeRuleBody, settings.TurnSizeRuleEnsembleSharing].join(settings.Space),
            settings.BriefRule,
          ].join(settings.LineSeparator),
          '8. When mode is "narrator", <encounter> MUST have accepted="no" and <input> MUST be "narrator".',
          '9. When encounterRoll.forced is true (mode is "encounter"), <encounter> MUST have accepted="yes" with a concrete encounter brief.',
          '10. When encounterRoll.triggered is true and encounterRoll.plausibilityRequired is true, accept the encounter ONLY if plausible in the current scene (accepted="yes"); otherwise use <encounter accepted="no"></encounter>.',
          '11. Walk-on NPCs & locked trait immutability: <npc_add> (without presence="remote") is ONLY for brand-new non-cast walk-ons and strangers physically present in or entering the current location; <npc_add presence="remote" ...> is ONLY for a brand-new non-cast NPC actively communicating remotely (never merely mentioned). Rule 5 (Described cast) always applies via <npc_return> when a described person matches an absent Cast member, and you may <npc_add> a specific new stranger the player spotlights to seed an encounter; NEVER emit <npc_add> for passing ambient crowd, background couples, or scenery vignettes the player walks past without pausing or engaging—keep them as background color in <situation> and <narrator>, and promote one to <npc_add> only if someone engages them. NEVER emit <npc_add> for named cast members listed in CAST ROSTER—use <npc_return handle="{slug}"/> or <npc_remote handle="{slug}"/> with their cast slug instead. For any existing walk-on handle in <scene_roster>, NEVER alter species, gender, age, or appearance; use <npc_update> for role, demeanor, status, shifting wants, or filling blank manner/limit (or naming an unnamed NPC once), <npc_leave handle="{slug-or-handle}"/> when any Cast member or walk-on departs, <npc_remote handle="{slug-or-handle}"/> for remote contact, and <npc_return handle="{slug-or-handle}"/> ONLY to bring an absent Cast member or a listed handle from <departed_encounters> or Remote physically into the current location.',
          `12. When CURRENT TURN INPUT includes ${SpeakerLabel.PlayerNarratorName}: lines, treat them as player-authored narrator facts established in the scene.`,
          `13. ${settings.TimeRule}`,
        ];
        const ensembleStaticContextSections = [`${settings.CampaignPremiseHeader}${premiseBody}`];
        if (secretPremiseBody.length > settings.Zero) {
          ensembleStaticContextSections.push(`${settings.SecretPremiseHeading}${settings.LineSeparator}${secretPremiseBody}`);
        }
        if (worldDirectionBody.length > settings.Zero) {
          ensembleStaticContextSections.push(`${settings.WorldDirectionHeader}${worldDirectionBody}`);
        }
        if (sessionFocusBody.length > settings.Zero) {
          ensembleStaticContextSections.push(`${settings.SessionFocusHeader}${sessionFocusBody}`);
        }
        if (overruleLines.length > settings.Zero) {
          ensembleStaticContextSections.push(`${settings.PlayerOverrulesHeader}${overruleLines.join(settings.LineSeparator)}`);
        }
        /**
         * @param {boolean} withSceneWantRules
         * @returns {{systemPrompt: string, cacheable: boolean, cacheBreakpoint: number | null}}
         */
        const buildEnsemblePrompt = (withSceneWantRules) => {
          const numberedRules = [...ensembleStrictRules];
          if (withSceneWantRules) {
            for (const ruleText of settings.SceneWantRules) {
              numberedRules.push(`${numberedRules.length + settings.One}. ${ruleText}`);
            }
          }
          numberedRules.push(`${numberedRules.length + settings.One}. ${playerAgencyRule}`);
          numberedRules.push(
            `${numberedRules.length + settings.One}. Collaborative "Yes, and": Accept the player's stated actions, tone, framing, and player narration immediately as established canon, and direct present cast, walk-ons, and the environment to build forward with concrete reactions, grounded follow-through, or fresh beats that fit the campaign premise and tone.`,
          );
          if (forcedRelation.length > settings.Zero) {
            numberedRules.push(
              `${numberedRules.length + settings.One}. Forced encounter disposition: every newly arriving encounter NPC or walk-on starts with this attitude toward the player unless the player explicitly overrides it: ${forcedRelation}.`,
            );
          }
          const ensembleStaticHeader = [
            'You are the Turn Director for an ongoing multi-character narrative campaign.',
            'You NEVER write prose or dialogue. You output ONLY the tagged plan below using double quotes on tag attributes.',
            RuleLines.Settings.AuthorityLine,
            settings.EmptyText,
            'Strict rules:',
            ...numberedRules,
            settings.BehaviouralPersonalityRule,
            npcKnowledgeRule,
            settings.EnsembleWalkOnIntentRule,
            settings.EnsemblePacingRule,
            settings.RelationshipContinuityRule,
            ...(forcedRelation.length === settings.Zero ? [settings.SceneAwareStanceRule] : []),
            settings.EpistemicRule,
            settings.EnsembleEpistemicWrongExample,
            settings.EnsembleEpistemicRightExample,
            settings.EnsembleBlindSpotWrongExample,
            settings.EnsembleBlindSpotRightExample,
            settings.CampaignHooksRule,
            settings.DoorwaySceneRule,
            ...initiativeGuidanceLines,
            settings.AntiLoopRule,
            settings.HostileOutcomeRule,
            settings.EnsembleHostileOutcomeWrongExample,
            settings.EnsembleHostileOutcomeRightExample,
            settings.WorldDirectionRule,
            settings.SessionFocusRule,
            ...directorGuidanceLines,
            ...campaignRuleBlock,
            settings.EmptyText,
            'Scene styles for <style>:',
            ...styleLines,
            settings.EmptyText,
            'Required tagged output format:',
            ...Director.#buildClockFormatLines(streetLifePools, ambienceCadence, inFlashback),
            '<situation>{concise current situation; describe environment and NPCs only — never narrate or frame through the player character}</situation>',
            '<input>player|narrator</input>',
            '<offscreen to="{slug}">{note}</offscreen>',
            '<encounter accepted="yes|no">{brief}</encounter>',
            '<pacing>intimate_deep|focused_one|group_banter|full_group|narrator_only</pacing>',
            '<narrator size="answer|beat|scene">{brief, OPTIONAL text: fill ONLY when location or time changed, a physical world event or magic effect occurred, walk-ons act/arrive/depart, or <pacing> is narrator_only; leave the text empty on pure cast-to-player dialogue or banter in an established room with no walk-ons or environmental shifts, but ALWAYS give the size (<narrator size="beat"/>); direct specific active or remote walk-ons via <direction to="{handle}"> instead; leave specific gestures and phrasing to the Narrator; NEVER restate the player\'s own move; NEVER put cast reactions, dialogue, or replies here—even under an anonymous label like "the stranger" or "the woman"—and NEVER write quoted dialogue ("...") or finished prose}</narrator>',
            'WRONG <narrator>: "Nine gold, take it or leave it," the slaver snaps, tapping his thumb against the wax tablet while Mirra glares from the post.',
            'RIGHT <narrator size="beat">: The slaver presses his price and house rules for the sale while the noisy hall carries on around them.',
            '<direction to="{slug-or-handle}" reacting="{slug-or-handle or player}" size="{answer|beat|scene; named Cast only}" refs="{optional comma-separated RF#,RM# codes}" focus="{optional short relational/emotional tone cue}">{brief: what this person does or says next in substance and where their beat stops; NEVER restate the player\'s own move; leave phrasing and gestures to the character or Narrator}</direction>',
            '<style>{name}</style>',
            ...settings.NpcFormatLines,
            settings.NpcMergeFormatLine,
            ...settings.HookFormatLines,
          ].join(settings.LineSeparator);
          const ensembleZone1Text = [ensembleStaticHeader, ...ensembleStaticContextSections].join(settings.SectionSeparator);
          if (relationshipsBlock.length > settings.Zero) {
            return {
              systemPrompt: `${ensembleZone1Text}${settings.SectionSeparator}${relationshipsBlock}`,
              cacheable: false,
              cacheBreakpoint: ensembleZone1Text.length,
            };
          }
          return {
            systemPrompt: ensembleZone1Text,
            cacheable: true,
            cacheBreakpoint: null,
          };
        };
        systemBundle = buildEnsemblePrompt(false);

        const fixedBeforeHistory = [];
        if (flashbackFrameBlock.length > settings.Zero) {
          fixedBeforeHistory.push(flashbackFrameBlock);
        }
        fixedBeforeHistory.push(
          Director.#formatSceneStateSection(
            preState,
            { offscreenNotes: preState.offscreenNotes },
            { isSolo: false, ambienceCadence, turnAmbienceStrokes },
          ),
        );
        const ensembleAfterRoster = [
          `CAST ROSTER:\n${rosterLines.length > settings.Zero ? rosterLines.join(settings.LineSeparator) : settings.NoneLabel}`,
          `OPEN THREADS:\n${openThreadTitles.length > settings.Zero ? openThreadTitles.map((title) => `- ${title}`).join(settings.LineSeparator) : settings.NoneLabel}`,
        ];

        const fixedAfterHistory = [
          `ENCOUNTER ROLL CANDIDATE:\n${JSON.stringify({
            triggered: encounterRoll.triggered,
            forced: encounterRoll.forced,
            plausibilityRequired: encounterRoll.plausibilityRequired,
            targetKind: encounterRoll.targetKind,
            stance: encounterRoll.stance,
            absentCastCandidates: absentNonPlayerCast,
          })}`,
        ];
        if (playerHeader !== null && playerHeader.rawHeader.trim().length > settings.Zero) {
          fixedAfterHistory.push(`${settings.PlayerSceneHeaderPrefix}${playerHeader.rawHeader.trim()}`);
        }
        fixedAfterHistory.push(`CURRENT TURN INPUT:\n${inputLines.join(settings.LineSeparator)}`);
        if (trimmedGateCorrection.length > settings.Zero) {
          fixedAfterHistory.push(...TagBlock.wrapTextIfAny(settings.GateCorrectionTag, trimmedGateCorrection));
        }

        const recentTurnsPlaceholder = `${settings.RecentTurnsHeader}${settings.NoneLabel}`;
        const ensembleCastQuietTurns = SceneRoster.computeCastQuietTurns({ preRoster, recentTurns });
        const ensembleRosterSections = Director.#packSceneRosterBlocks({
          preRoster,
          encounterNpcs,
          usesEncounterNpcs,
          isSolo: false,
          castQuietTurnsById: ensembleCastQuietTurns,
          systemPrompt: systemBundle.systemPrompt,
          beforeRoster: fixedBeforeHistory,
          afterRoster: ensembleAfterRoster,
          recentTurnsPlaceholder,
          afterHistory: fixedAfterHistory,
          budget: attemptBudget,
          attemptModel,
        });
        const beforeHistorySections = [
          ...fixedBeforeHistory,
          ...ensembleRosterSections,
          ...ensembleAfterRoster,
        ];

        /**
         * @param {string} recentTurnsSection
         * @returns {Array<string>}
         */
        const userSectionsWith = (recentTurnsSection) => {
          return [...beforeHistorySections, recentTurnsSection, ...fixedAfterHistory];
        };

        if (glossaryEntries.length > settings.Zero) {
          const glossaryUsedText = userSectionsWith(recentTurnsPlaceholder).join(
            settings.SectionSeparator,
          );
          const glossaryUsedTokens =
            attemptBudget.estimate(systemBundle.systemPrompt) +
            attemptBudget.estimate(`${glossaryUsedText}${settings.SectionSeparator}`);
          const glossarySelection = GlossaryMatcher.selectForDirector({
            entries: glossaryEntries,
            haystackText: glossaryHaystack,
            budget: attemptBudget,
            usedTokens: glossaryUsedTokens,
          });
          if (glossarySelection.text.length > settings.Zero) {
            beforeHistorySections.push(glossarySelection.text);
          }
        }

        Director.#packHookBlocks({
          hooks: campaignHooks,
          systemPrompt: systemBundle.systemPrompt,
          getUserText: () => userSectionsWith(recentTurnsPlaceholder).join(
            settings.SectionSeparator,
          ),
          budget: attemptBudget,
          targetSections: beforeHistorySections,
        });

        /**
         * @param {ReadonlyArray<{slug: string, text: string}>} blockWantLines
         * @param {ReadonlyArray<{slug: string, text: string}>} blockPreferenceLines
         * @returns {Array<string>}
         */
        const renderSceneBlocks = (blockWantLines, blockPreferenceLines) => {
          return [
            [settings.WantsHeader, blockWantLines],
            [settings.PreferencesHeader, blockPreferenceLines],
          ]
            .filter(([, blockLines]) => blockLines.length > settings.Zero)
            .map(([header, blockLines]) => {
              return `${header}${blockLines.map((line) => `- ${line.slug}: ${line.text.replace(settings.WhitespacePattern, settings.Space)}`).join(settings.LineSeparator)}`;
            });
        };
        const takenWantLines = [];
        const takenPreferenceLines = [];
        const sceneLineCandidates = [
          ...wantLines.map((line) => ({ line, takenLines: takenWantLines })),
          ...preferenceLines.map((line) => ({ line, takenLines: takenPreferenceLines })),
        ];
        const promptWithSceneRulesBundle = buildEnsemblePrompt(true);
        const sceneUsedTokens =
          attemptBudget.estimate(promptWithSceneRulesBundle.systemPrompt) +
          attemptBudget.estimate(
            userSectionsWith(`${settings.RecentTurnsHeader}${settings.NoneLabel}`).join(settings.SectionSeparator),
          );
        for (const { line, takenLines } of sceneLineCandidates) {
          takenLines.push(line);
          const candidateText = `${renderSceneBlocks(takenWantLines, takenPreferenceLines).join(settings.SectionSeparator)}${settings.SectionSeparator}`;
          if (!attemptBudget.fits(sceneUsedTokens, candidateText)) {
            takenLines.pop();
            break;
          }
        }
        const sceneBlocks = renderSceneBlocks(takenWantLines, takenPreferenceLines);
        if (sceneBlocks.length > settings.Zero) {
          beforeHistorySections.push(...sceneBlocks);
          systemBundle = promptWithSceneRulesBundle;
        }

        const fixedUserText = userSectionsWith(settings.RecentTurnsHeader).join(settings.SectionSeparator);
        const usedTokens = attemptBudget.estimate(systemBundle.systemPrompt) + attemptBudget.estimate(fixedUserText);
        const historyWindow = HistoryWindow.build({
          turns: recentTurns,
          characterId: null,
          maxTurns: settings.HistoryMaxTurns,
          budget: attemptBudget,
          usedTokens,
          awayBeatMode: HistoryWindow.AwayBeatMode.Label,
        });
        const recentTurnsBody = historyWindow.turnCount > settings.Zero ? historyWindow.text : settings.NoneLabel;

        userPromptSections = userSectionsWith(`${settings.RecentTurnsHeader}${recentTurnsBody}`);
      }

      const systemMessage = {
        role: settings.RoleSystem,
        content: systemBundle.systemPrompt,
      };
      if (systemBundle.cacheable) {
        systemMessage.cacheable = true;
      } else if (systemBundle.cacheBreakpoint !== null) {
        systemMessage.cacheBreakpoint = systemBundle.cacheBreakpoint;
      }
      const userPrompt = userPromptSections.join(settings.SectionSeparator);
      const messages = [
        systemMessage,
        { role: settings.RoleUser, content: userPrompt },
      ];
      return {
        systemPrompt: systemBundle.systemPrompt,
        systemCacheable: systemBundle.cacheable,
        systemCacheBreakpoint: systemBundle.cacheBreakpoint,
        userPrompt,
        messages,
      };
    };

    const primarySampling = Object.freeze({
      temperature,
      minP,
      frequencyPenalty,
      presencePenalty,
      reasoning,
    });
    const routed = await RefusalRouter.run({
      policy: resolvedRefusalPolicy,
      primaryModel: normalizedModel,
      primarySampling,
      fallbackModel,
      fallbackSampling,
      expectXmlTags: true,
      stage: SpendStage.Director,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const attemptBudget = attemptModel === normalizedModel || modelCatalog === null
          ? effectiveBudget
          : RequestBudget.create({
              contextLength: modelCatalog.contextLength(attemptModel),
              replyReserve: replyReserve === null ? settings.DefaultReplyReserve : replyReserve,
              charsPerToken: store !== null
                ? RequestBudget.charsPerToken({ store, model: attemptModel })
                : RequestBudget.StartingCharsPerToken,
            });
        const attemptRequest = buildAttemptRequest({
          attemptModel,
          attemptBudget,
          nonExplicitRetry: nonExplicit,
        });
        const activeSampling = attemptSampling !== null ? attemptSampling : primarySampling;
        const attemptLogContext = action !== null
          ? ReplyLog.mergeContext(logContext, action, { overrideAction: true })
          : logContext;
        const attemptCompletion = await client.complete({
          model: attemptModel,
          messages: attemptRequest.messages,
          temperature: activeSampling.temperature ?? null,
          minP: activeSampling.minP ?? null,
          frequencyPenalty: activeSampling.frequencyPenalty ?? null,
          presencePenalty: activeSampling.presencePenalty ?? null,
          reasoning: activeSampling.reasoning ?? null,
          maxTokens: replyReserve,
          stage: SpendStage.Director,
          campaignId: campaign.id,
          logContext: attemptLogContext,
          signal,
        });
        return {
          ...attemptCompletion,
          systemPrompt: attemptRequest.systemPrompt,
          systemCacheable: attemptRequest.systemCacheable,
          systemCacheBreakpoint: attemptRequest.systemCacheBreakpoint,
          userPrompt: attemptRequest.userPrompt,
          budget: attemptBudget,
        };
      },
    });

    const spendIds = [...routed.spendIds];
    const completion = routed.result;
    const finalModel = routed.finalModel;
    const finalSampling = routed.finalSampling !== null ? routed.finalSampling : primarySampling;
    const finalSystemPrompt = completion.systemPrompt;
    const finalSystemCacheable = completion.systemCacheable;
    const finalSystemCacheBreakpoint = completion.systemCacheBreakpoint;
    const finalUserPrompt = completion.userPrompt;
    const finalBudget = completion.budget;

    const rawReply = typeof completion.text === settings.StringType ? completion.text : settings.EmptyText;
    const recognisedTags = isSolo ? settings.SoloRecognisedTags : settings.RecognisedTags;
    const primaryTags = Director.#readRecognisedTags(rawReply, recognisedTags);
    let tagMap = primaryTags.tagMap;
    let directorMissed = primaryTags.totalMatchedTags === settings.Zero;

    if (directorMissed && completion.truncated !== true && rawReply.trim().length > settings.Zero) {
      const repairResult = await FormatRepair.run({
        client,
        model: finalModel,
        systemPrompt: finalSystemPrompt,
        systemCacheable: finalSystemCacheable,
        systemCacheBreakpoint: finalSystemCacheBreakpoint,
        originalUserPrompt: finalUserPrompt,
        invalidOutput: rawReply,
        repairInstructions: isSolo ? settings.SoloRepairLines : settings.EnsembleRepairLines,
        budget: finalBudget,
        sampling: finalSampling,
        maxTokens: replyReserve,
        stage: SpendStage.Director,
        campaignId: campaign.id,
        logContext: ReplyLog.mergeContext(logContext, ReplyLogAction.DirectorRepair, { overrideAction: true }),
        signal,
      });
      if (!repairResult.skippedBudget && repairResult.completion !== null) {
        if (
          typeof repairResult.completion.spendId === settings.StringType &&
          repairResult.completion.spendId.length > settings.Zero
        ) {
          spendIds.push(repairResult.completion.spendId);
        }
        if (repairResult.completion.truncated !== true) {
          const repairedReply = typeof repairResult.completion.text === settings.StringType
            ? repairResult.completion.text
            : settings.EmptyText;
          const repaired = Director.#readRecognisedTags(repairedReply, recognisedTags);
          if (repaired.totalMatchedTags > settings.Zero) {
            tagMap = repaired.tagMap;
            directorMissed = false;
          }
        }
      }
    }

    let sceneChanged = false;
    let sceneNumber = preState.sceneNumber;
    let location = preState.location;
    let sceneType = preState.sceneType;
    let situation = settings.EmptyText;
    let userInputKind = mode === TurnMode.Narrator
      ? settings.InputKind.NarratorDirection
      : settings.InputKind.PlayerInScene;
    let presentIds = [];
    let remoteIds = [];
    let parsedAccepted = false;
    let rawEncounterBrief = settings.EmptyText;
    let pacing = isSolo ? settings.Pacing.NarratorOnly : settings.Pacing.FocusedOne;
    let narratorDirective = settings.EmptyText;
    let narratorSize = TurnSize.Default;
    let responders = [];
    let walkOnDirections = [];
    let style = SceneStyle.None;
    const rawDirections = [];
    const rawOffscreenOps = [];
    const npcAdds = [];
    const npcRemotes = [];
    const npcUpdates = [];
    const npcLeaves = [];
    const npcReturns = [];
    const npcMerges = [];
    const hookStarts = [];
    const hookResolves = [];
    let clockReport = null;
    let sceneClock = null;
    let duration = TurnDuration.Default;
    let busyLevel = null;
    let setting = null;
    let placeType = null;
    let placeTypeExplicitNone = false;
    let placeTypeInvalid = false;
    const factOps = [];
    const factDrops = [];

    if (directorMissed) {
      presentIds = [...preState.presentIds];
      remoteIds = [...preState.remoteIds];
      style = typeof preState.style === 'string' && SceneStyle.AllValues.includes(preState.style)
        ? preState.style
        : SceneStyle.None;
      if (isSolo) {
        if (playerChar !== null && !presentIds.includes(playerChar.id)) {
          presentIds.push(playerChar.id);
        }
        pacing = settings.Pacing.NarratorOnly;
        responders = [];
      } else {
        for (const character of nonArchivedChars) {
          if (maxResponders !== null && responders.length >= maxResponders) {
            break;
          }
          if (
            prePresentSet.has(character.id) &&
            character.id !== campaign.playerCharacterId &&
            character.isPlayer !== true
          ) {
            responders.push(
              Object.freeze({
                characterId: character.id,
                slug: character.slug,
                name: character.name,
                beatGoal: settings.EmptyText,
                reacting: settings.ReactingPlayer,
                refs: settings.EmptyRefs,
                focus: settings.EmptyText,
                size: TurnSize.Default,
              }),
            );
          }
        }
      }
    } else {
      let reportedDay = preState.day;
      let reportedTime = null;
      const sceneTags = tagMap.get(settings.Tag.Scene);
      if (sceneTags.length > 0) {
        const sceneTag = sceneTags[0];
        const rawChanged = sceneTag.attributes[settings.Attr.Changed];
        sceneChanged = typeof rawChanged === 'string' && rawChanged.trim().toLowerCase() === settings.Bool.Yes;
        const nextSceneOnChange = nextUniqueSceneNumber !== null
          ? nextUniqueSceneNumber
          : preState.sceneNumber + settings.One;
        sceneNumber = sceneChanged ? nextSceneOnChange : preState.sceneNumber;

        const sceneParts = sceneTag.body.split(settings.PipeSeparator).map((part) => part.trim());
        if (sceneParts.length > 0 && sceneParts[0].length > 0) {
          location = sceneParts[0];
        }
        if (sceneParts.length > 1) {
          const dayMatch = settings.DayValuePattern.exec(sceneParts[1]);
          if (dayMatch !== null) {
            const parsedDay = Number.parseInt(dayMatch[1], settings.Radix);
            if (Number.isSafeInteger(parsedDay) && parsedDay >= Clock.Settings.MinimumDay) {
              reportedDay = parsedDay;
            }
          }
        }
        if (sceneParts.length > 2) {
          reportedTime = TimeOfDay.fromName(sceneParts[2]);
        }
        if (sceneParts.length > 3) {
          const lowerSceneType = sceneParts[3].toLowerCase();
          if (lowerSceneType === SceneType.Public || lowerSceneType === SceneType.Private) {
            sceneType = lowerSceneType;
          }
        }
      }

      const preClock = Clock.of(
        preState.day,
        preState.timeLabel,
        preState.slotMinutes ?? Clock.Settings.DefaultSlotMinutes,
      );
      let reportedClock = null;
      if (reportedTime !== null) {
        const candidateSceneClock = Clock.of(reportedDay, TimeOfDay.label(reportedTime), Clock.Settings.DefaultSlotMinutes);
        if (Clock.compare(candidateSceneClock, preClock) > Clock.Settings.EqualComparison) {
          reportedClock = candidateSceneClock;
        }
        if (candidateSceneClock.day !== preClock.day || candidateSceneClock.timeOfDay !== preClock.timeOfDay) {
          sceneClock = Object.freeze({
            day: candidateSceneClock.day,
            timeOfDay: candidateSceneClock.timeOfDay,
          });
        }
      }

      const [timeTag] = tagMap.get(settings.Tag.Time);
      if (timeTag !== undefined) {
        const cause = TimeCause.fromName(Director.#readAttr(timeTag.attributes, settings.Attr.Cause));
        if (cause !== null && reportedClock !== null) {
          clockReport = Object.freeze({
            day: reportedClock.day,
            timeOfDay: reportedClock.timeOfDay,
            cause,
            reason: timeTag.body.trim(),
          });
        } else if (
          cause !== null &&
          reportedClock === null &&
          reportedDay === preClock.day &&
          reportedTime === preClock.timeOfDay
        ) {
          const reasonBody = timeTag.body.trim();
          const timeMatches = reasonBody.match(settings.TimeWordPattern);
          if (timeMatches !== null && timeMatches.length > settings.Zero) {
            const inferredTimeOfDay = TimeOfDay.fromName(timeMatches[timeMatches.length - settings.One]);
            if (inferredTimeOfDay !== null) {
              const targetDay = settings.NextDayHintPattern.test(reasonBody)
                ? preClock.day + settings.One
                : preClock.day;
              const inferredClock = Clock.of(
                targetDay,
                TimeOfDay.label(inferredTimeOfDay),
                Clock.Settings.DefaultSlotMinutes,
              );
              if (Clock.compare(inferredClock, preClock) > Clock.Settings.EqualComparison) {
                clockReport = Object.freeze({
                  day: inferredClock.day,
                  timeOfDay: inferredClock.timeOfDay,
                  cause,
                  reason: reasonBody,
                });
              }
            }
          }
        }
      }

      const [durationTag] = tagMap.get(settings.Tag.Duration);
      if (durationTag !== undefined) {
        const parsedDuration = TurnDuration.fromName(durationTag.body);
        if (parsedDuration !== null) {
          duration = parsedDuration;
        }
      }

      const [busyTag] = tagMap.get(settings.Tag.Busy);
      if (busyTag !== undefined) {
        const parsedBusy = BusyLevel.fromName(busyTag.body);
        if (parsedBusy !== null) {
          busyLevel = parsedBusy;
        }
      }

      const [settingTag] = tagMap.get(settings.Tag.Setting);
      if (settingTag !== undefined) {
        const parsedSetting = SceneSetting.fromName(settingTag.body);
        if (parsedSetting !== null) {
          setting = parsedSetting;
        }
      }

      const [placeTag] = tagMap.get(settings.Tag.Place);
      if (placeTag !== undefined) {
        const rawPlaceBody = placeTag.body.trim();
        if (rawPlaceBody.length > settings.Zero) {
          if (rawPlaceBody.toLowerCase() === settings.NonePlaceValue) {
            placeTypeExplicitNone = true;
          } else {
            const directMatch = StreetLifeDealer.matchPool(streetLifePools, rawPlaceBody);
            if (directMatch !== null) {
              placeType = directMatch.label;
            } else {
              const strippedPlaceBody = rawPlaceBody
                .replace(settings.PlaceSettingSuffixPattern, settings.EmptyText)
                .trim();
              const strippedMatch =
                strippedPlaceBody.length > settings.Zero && strippedPlaceBody !== rawPlaceBody
                  ? StreetLifeDealer.matchPool(streetLifePools, strippedPlaceBody)
                  : null;
              if (strippedMatch !== null) {
                placeType = strippedMatch.label;
              } else {
                placeTypeInvalid = true;
              }
            }
          }
        }
      }

      for (const factTag of tagMap.get(settings.Tag.Fact)) {
        const key = Director.#readAttr(factTag.attributes, settings.Attr.Key);
        const carry = Director.#readAttr(factTag.attributes, settings.Attr.Carry).toLowerCase() === settings.Bool.Yes;
        factOps.push(Object.freeze({ key, text: factTag.body.trim(), carry }));
      }

      for (const dropTag of tagMap.get(settings.Tag.FactDrop)) {
        const attrKey = Director.#readAttr(dropTag.attributes, settings.Attr.Key);
        const dropKey = attrKey.length > settings.Zero ? attrKey : dropTag.body.trim();
        if (dropKey.length > settings.Zero) {
          factDrops.push(dropKey);
        }
      }

      const situationTags = tagMap.get(settings.Tag.Situation);
      if (situationTags.length > 0) {
        situation = situationTags[0].body.trim();
      }

      const inputTags = tagMap.get(settings.Tag.Input);
      if (mode !== TurnMode.Narrator && inputTags.length > 0) {
        const inputValue = inputTags[0].body.trim().toLowerCase();
        if (
          inputValue === settings.InputKind.NarratorTag ||
          inputValue === settings.InputKind.NarratorDirection
        ) {
          userInputKind = settings.InputKind.NarratorDirection;
        }
      }

      const encounterTags = tagMap.get(settings.Tag.Encounter);
      if (encounterTags.length > 0) {
        const encounterTag = encounterTags[0];
        const rawAccepted = encounterTag.attributes[settings.Attr.Accepted];
        parsedAccepted = typeof rawAccepted === 'string' && rawAccepted.trim().toLowerCase() === settings.Bool.Yes;
        rawEncounterBrief = encounterTag.body.trim();
      }

      if (isSolo) {
        pacing = settings.Pacing.NarratorOnly;
      } else {
        const pacingTags = tagMap.get(settings.Tag.Pacing);
        if (pacingTags.length > 0) {
          const candidatePacing = pacingTags[0].body.trim().toLowerCase();
          if (settings.Pacing.ValidValues.includes(candidatePacing)) {
            pacing = candidatePacing;
          }
        }
      }

      const narratorTags = tagMap.get(settings.Tag.Narrator);
      if (narratorTags.length > 0) {
        narratorDirective = narratorTags[0].body.trim();
        narratorSize = TurnSize.resolve(narratorTags[0].attributes[settings.Attr.Size]);
      }

      npcRemotes.push(...Director.#parseNpcDeltaTags(tagMap.get(settings.Tag.NpcRemote)));
      npcReturns.push(...Director.#parseNpcDeltaTags(tagMap.get(settings.Tag.NpcReturn)));

      for (const leaveTag of tagMap.get(settings.Tag.NpcLeave)) {
        const attrHandle = Director.#readAttr(leaveTag.attributes, settings.Attr.Handle);
        const handle = attrHandle.length > settings.Zero ? attrHandle : leaveTag.body.trim();
        const name = Director.#readAttr(leaveTag.attributes, settings.Attr.Name);
        if (handle.length === settings.Zero && name.length === settings.Zero) {
          continue;
        }
        npcLeaves.push(Object.freeze({ handle, name }));
      }

      if (usesEncounterNpcs) {
        for (const addTag of tagMap.get(settings.Tag.NpcAdd)) {
          const handle = Director.#readAttr(addTag.attributes, settings.Attr.Handle);
          const name = Director.#readAttr(addTag.attributes, settings.Attr.Name);
          const rawPresence = Director.#readAttr(addTag.attributes, settings.Attr.Presence).toLowerCase();
          const presence = rawPresence === EncounterNpcPresence.Remote
            ? EncounterNpcPresence.Remote
            : EncounterNpcPresence.Active;
          const species = Director.#readAttr(addTag.attributes, settings.Attr.Species);
          const gender = Director.#readAttr(addTag.attributes, settings.Attr.Gender);
          const age = Director.#readAttr(addTag.attributes, settings.Attr.Age);
          const bodyAppearance = addTag.body.trim();
          const appearance = bodyAppearance.length > settings.Zero
            ? bodyAppearance
            : Director.#readAttr(addTag.attributes, settings.Attr.Appearance);
          const role = Director.#readAttr(addTag.attributes, settings.Attr.Role);
          const demeanor = Director.#readAttr(addTag.attributes, settings.Attr.Demeanor);
          const status = Director.#readAttr(addTag.attributes, settings.Attr.Status);
          const manner = Director.#readAttr(addTag.attributes, settings.Attr.Manner);
          const wants = Director.#readAttr(addTag.attributes, settings.Attr.Wants);
          const limit = Director.#readAttr(addTag.attributes, settings.Attr.Limit);
          const knowledgeDomains = EncounterNpcRoster.parseKnowledgeDomains(
            Director.#readAttr(addTag.attributes, settings.Attr.Knowledge),
          );
          if (
            handle.length === settings.Zero &&
            name.length === settings.Zero &&
            species.length === settings.Zero &&
            gender.length === settings.Zero &&
            age.length === settings.Zero &&
            appearance.length === settings.Zero &&
            role.length === settings.Zero &&
            demeanor.length === settings.Zero &&
            status.length === settings.Zero &&
            manner.length === settings.Zero &&
            wants.length === settings.Zero &&
            limit.length === settings.Zero &&
            knowledgeDomains.length === settings.Zero
          ) {
            continue;
          }
          npcAdds.push(
            Object.freeze({
              handle,
              name,
              presence,
              species,
              gender,
              age,
              appearance,
              role,
              demeanor,
              status,
              manner,
              wants,
              limit,
              knowledgeDomains,
            }),
          );
        }

        for (const updateTag of tagMap.get(settings.Tag.NpcUpdate)) {
          const handle = Director.#readAttr(updateTag.attributes, settings.Attr.Handle);
          const name = Director.#readAttr(updateTag.attributes, settings.Attr.Name);
          if (handle.length === settings.Zero && name.length === settings.Zero) {
            continue;
          }
          const role = Director.#readAttr(updateTag.attributes, settings.Attr.Role);
          const demeanor = Director.#readAttr(updateTag.attributes, settings.Attr.Demeanor);
          const attrStatus = Director.#readAttr(updateTag.attributes, settings.Attr.Status);
          const status = attrStatus.length > settings.Zero ? attrStatus : updateTag.body.trim();
          const manner = Director.#readAttr(updateTag.attributes, settings.Attr.Manner);
          const wants = Director.#readAttr(updateTag.attributes, settings.Attr.Wants);
          const limit = Director.#readAttr(updateTag.attributes, settings.Attr.Limit);
          const knowledgeDomains = Object.hasOwn(updateTag.attributes, settings.Attr.Knowledge)
            ? EncounterNpcRoster.parseKnowledgeDomains(updateTag.attributes[settings.Attr.Knowledge])
            : EncounterNpcRoster.Settings.EmptyKnowledgeDomains;
          npcUpdates.push(
            Object.freeze({
              handle,
              name,
              role,
              demeanor,
              status,
              manner,
              wants,
              limit,
              ...(knowledgeDomains.length > settings.Zero ? { knowledgeDomains } : {}),
            }),
          );
        }
      }

      if (!isSolo) {
        for (const mergeTag of tagMap.get(settings.Tag.NpcMerge)) {
          const handle = Director.#readAttr(mergeTag.attributes, settings.Attr.Handle);
          const into = Director.#readAttr(mergeTag.attributes, settings.Attr.Into);
          if (handle.length === settings.Zero && into.length === settings.Zero) {
            continue;
          }
          npcMerges.push(Object.freeze({ handle, into }));
        }

        for (const directionTag of tagMap.get(settings.Tag.Direction)) {
          const to = Director.#readAttr(directionTag.attributes, settings.Attr.To);
          if (to.length === settings.Zero) {
            continue;
          }
          const reacting = Director.#readAttr(directionTag.attributes, settings.Attr.Reacting);
          const refs = WorldStateSlice.parseDirectionRefCodes(
            Director.#readAttr(directionTag.attributes, settings.Attr.Refs),
          );
          const focus = WorldStateSlice.normalizeDirectionFocus(
            Director.#readAttr(directionTag.attributes, settings.Attr.Focus),
          );
          rawDirections.push(
            Object.freeze({
              to,
              reacting,
              beatGoal: directionTag.body.trim(),
              refs,
              focus,
              size: TurnSize.resolve(directionTag.attributes[settings.Attr.Size]),
            }),
          );
        }

        for (const offscreenTag of tagMap.get(settings.Tag.Offscreen)) {
          const to = Director.#readAttr(offscreenTag.attributes, settings.Attr.To);
          if (to.length === settings.Zero) {
            continue;
          }
          rawOffscreenOps.push(
            Object.freeze({
              to,
              body: offscreenTag.body.trim(),
            }),
          );
        }
      }

      const styleTags = tagMap.get(settings.Tag.Style);
      if (styleTags.length > 0) {
        const candidateStyle = styleTags[0].body.trim().toLowerCase();
        if (SceneStyle.AllValues.includes(candidateStyle)) {
          style = candidateStyle;
        }
      }

      const seenHookStarts = new Set();
      for (const startTag of tagMap.get(settings.Tag.HookStart)) {
        const rawCode = Director.#readAttr(startTag.attributes, settings.Attr.Id);
        const candidateCode = (rawCode.length > settings.Zero ? rawCode : startTag.body.trim()).toUpperCase();
        if (candidateCode.length === settings.Zero || seenHookStarts.has(candidateCode)) {
          continue;
        }
        seenHookStarts.add(candidateCode);
        hookStarts.push(candidateCode);
      }

      const seenHookResolves = new Set();
      for (const resolveTag of tagMap.get(settings.Tag.HookResolve)) {
        const code = Director.#readAttr(resolveTag.attributes, settings.Attr.Id).toUpperCase();
        if (code.length === settings.Zero || seenHookResolves.has(code)) {
          continue;
        }
        seenHookResolves.add(code);
        hookResolves.push(
          Object.freeze({
            code,
            consequence: resolveTag.body.trim(),
          }),
        );
      }
    }

    let encounterAccepted = false;
    let encounterBrief = settings.EmptyText;
    const stanceLabel = typeof encounterRoll.stance === 'string' && encounterRoll.stance.length > 0
      ? encounterRoll.stance
      : settings.DefaultStance;
    const targetKindLabel = typeof encounterRoll.targetKind === 'string' && encounterRoll.targetKind.length > 0
      ? encounterRoll.targetKind
      : settings.DefaultTargetKind;
    const defaultEncounterBrief = `An unexpected ${stanceLabel} ${targetKindLabel} encounter interrupts the scene.`;

    if (mode === TurnMode.Narrator) {
      encounterAccepted = false;
      encounterBrief = settings.EmptyText;
    } else if (mode === TurnMode.Encounter) {
      encounterAccepted = true;
      encounterBrief = rawEncounterBrief.length > 0 ? rawEncounterBrief : defaultEncounterBrief;
    } else if (!encounterRoll.triggered) {
      encounterAccepted = false;
      encounterBrief = settings.EmptyText;
    } else if (encounterRoll.plausibilityRequired) {
      encounterAccepted = parsedAccepted;
      encounterBrief = encounterAccepted
        ? (rawEncounterBrief.length > 0 ? rawEncounterBrief : defaultEncounterBrief)
        : settings.EmptyText;
    } else {
      encounterAccepted = true;
      encounterBrief = rawEncounterBrief.length > 0 ? rawEncounterBrief : defaultEncounterBrief;
    }

    if (!directorMissed) {
      let inSceneTurnInput;
      if (addressedPlayerText !== null) {
        inSceneTurnInput = addressedPlayerText;
      } else {
        const awayMarker = PlayerMessageReader.Settings.NotInSceneDirectorSuffix.trim();
        const knownSpeakerLabels = new Set([
          SpeakerLabel.PlayerNarratorName.toLowerCase(),
          PlayerMessageReader.Settings.NarratorLower,
        ]);
        for (const character of nonArchivedChars) {
          for (const rawLabel of [character.name, character.slug, ...(Array.isArray(character.aliases) ? character.aliases : [])]) {
            if (typeof rawLabel === settings.StringType && rawLabel.trim().length > settings.Zero) {
              knownSpeakerLabels.add(rawLabel.trim().toLowerCase());
            }
          }
        }
        for (const npc of preRoster.encounterNpcs) {
          for (const rawNpcLabel of [npc.name, npc.handle]) {
            if (typeof rawNpcLabel === settings.StringType && rawNpcLabel.trim().length > settings.Zero) {
              knownSpeakerLabels.add(rawNpcLabel.trim().toLowerCase());
            }
          }
        }
        const keptLines = [];
        let insideAwayBlock = false;
        for (const rawLine of turnInput.split(PlayerMessageReader.Settings.LineSplitPattern)) {
          if (rawLine.includes(awayMarker)) {
            insideAwayBlock = true;
            continue;
          }
          const prefixMatch = settings.SpeakerPrefixPattern.exec(rawLine);
          if (prefixMatch !== null && knownSpeakerLabels.has(prefixMatch[settings.One].trim().toLowerCase())) {
            insideAwayBlock = false;
            keptLines.push(prefixMatch[settings.Two]);
            continue;
          }
          if (!insideAwayBlock) {
            keptLines.push(rawLine);
          }
        }
        inSceneTurnInput = keptLines.join(settings.LineSeparator);
      }
      const turnSeq =
        logContext !== null &&
        typeof logContext === settings.ObjectType &&
        Number.isInteger(logContext.turnSeq) &&
        logContext.turnSeq >= settings.Zero
          ? logContext.turnSeq
          : settings.Zero;
      const rawPlanDelta = {
        npcLeaves,
        npcReturns,
        npcRemotes,
        npcAdds,
        npcUpdates,
        npcMerges,
        rawDirections,
      };
      const addressedCastIds = isSolo
        ? []
        : SceneRoster.findAddressedCastIds({
            playerText: inSceneTurnInput,
            characters: nonArchivedChars,
            participantIds: preRoster.candidateParticipantIds(rawPlanDelta),
            playerCharacterId: playerChar !== null ? playerChar.id : null,
            encounterNpcs: preRoster.encounterNpcs,
          });
      const rosterResult = SceneRoster.applyPlan({
        preRoster,
        plan: rawPlanDelta,
        sceneChanged,
        encounterAccepted,
        playerText: inSceneTurnInput,
        oocNudge,
        mode,
        playerChar,
        userInputKind,
        isSolo,
        addressedCastIds,
        maxResponders,
        pacing,
        sceneNumber,
        turnSeq,
        writtenForCastIds,
        inFlashback,
      });
      presentIds = [...rosterResult.nextPresentIds];
      remoteIds = [...rosterResult.nextRemoteIds];
      responders = [...rosterResult.responders];
      walkOnDirections = [...rosterResult.walkOnDirections];
    }

    const offscreenNotes = SceneRoster.resolveOffscreenNotes({
      preOffscreenNotes: preState.offscreenNotes,
      rawOffscreenOps,
      nextPresentIds: presentIds,
      nonArchivedChars,
    });

    const presentSlugs = [];
    for (const characterId of presentIds) {
      const matchedChar = nonArchivedById.get(characterId);
      if (matchedChar !== undefined && typeof matchedChar.slug === 'string') {
        presentSlugs.push(matchedChar.slug);
      }
    }
    const remoteSlugs = [];
    for (const characterId of remoteIds) {
      const matchedChar = nonArchivedById.get(characterId);
      if (matchedChar !== undefined && typeof matchedChar.slug === 'string') {
        remoteSlugs.push(matchedChar.slug);
      }
    }

    const frozenOffscreenNotes = Object.freeze({ ...offscreenNotes });

    const plan = Object.freeze({
      sceneChanged,
      location,
      sceneType,
      userInputKind,
      presentIds: Object.freeze([...presentIds]),
      presentSlugs: Object.freeze(presentSlugs),
      remoteIds: Object.freeze([...remoteIds]),
      remoteSlugs: Object.freeze(remoteSlugs),
      offscreenNotes: frozenOffscreenNotes,
      rawDirections: Object.freeze(rawDirections),
      rawOffscreenOps: Object.freeze(rawOffscreenOps),
      encounterAccepted,
      encounterBrief,
      pacing,
      situation,
      responders: Object.freeze(responders),
      walkOnDirections: Object.freeze(walkOnDirections),
      narratorDirective,
      narratorSize,
      directorMissed,
      clockReport,
      sceneClock,
      duration,
      busyLevel,
      setting,
      placeType,
      placeTypeExplicitNone,
      placeTypeInvalid,
      factOps: Object.freeze(factOps),
      factDrops: Object.freeze(factDrops),
      style,
      npcAdds: Object.freeze(npcAdds),
      npcRemotes: Object.freeze(npcRemotes),
      npcUpdates: Object.freeze(npcUpdates),
      npcLeaves: Object.freeze(npcLeaves),
      npcReturns: Object.freeze(npcReturns),
      npcMerges: Object.freeze(npcMerges),
      hookStarts: Object.freeze(hookStarts),
      hookResolves: Object.freeze(hookResolves),
    });

    const nextState = Object.freeze({
      sceneNumber,
      day: preState.day,
      timeLabel: preState.timeLabel,
      location,
      sceneType,
      presentIds: Object.freeze([...presentIds]),
      remoteIds: Object.freeze([...remoteIds]),
      offscreenNotes: frozenOffscreenNotes,
      activeWalkOns: Object.freeze([]),
    });

    return Object.freeze({
      plan,
      nextState,
      spendIds: Object.freeze([...spendIds]),
    });
  }

  static {
    Object.freeze(this);
  }
}
