import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { PlayerOverrules } from '../engine/PlayerOverrules.mjs';
import { SpeakerLabel } from '../engine/SpeakerLabel.mjs';
import { TagBlock } from '../engine/TagBlock.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { ScribeAnswer } from './ScribeAnswer.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeIntakeAdapter } from './ScribeIntakeAdapter.mjs';
import { ScribeLogCore } from './ScribeLogCore.mjs';
import { ScribeReplay } from './ScribeReplay.mjs';
import { ScribeText } from './ScribeText.mjs';

export const ScribeAnalyzer = Object.freeze({
  Settings: Object.freeze({
    Newline: '\n',
    BlankLine: '\n\n',
    Nothing: '',
    Space: ' ',
    None: '(none)',
    NoFacts: '(no facts yet)',
    Nobody: 'nobody',
    BlockOpen: '[block ',
    BlockClose: '] ',
    Headings: Object.freeze({
      Player: 'PLAYER CHARACTER:',
      Profile: 'PLAYER CHARACTER PROFILE:',
      Premise: 'CAMPAIGN PREMISE:',
      SecretPremise: 'SECRET PREMISE (GM / player-only — mark any facts derived from here hidden unless revealed in-scene):',
      KnowledgeDomains: 'KNOWLEDGE DOMAINS:',
      Subjects: 'SUBJECTS:',
      Ledger: 'LEDGER:',
      Scenes: 'LAST SCENES:',
      Nights: 'NIGHTS:',
      Threads: 'OPEN THREADS:',
      Ended: 'ENDED FACTS:',
      Closed: 'CLOSED THREADS:',
      Notes: 'PLAYER NOTES:',
      Flashback: 'FLASHBACK FRAMING:',
    }),
    FlashbackMessagePrefix: '[FLASHBACK — past event] ',
    FlashbackInstruction: '[FLASHBACK — past event] One or more messages in NEW MESSAGES take place inside a past flashback. Record historical facts in past tense, and NEVER end, replace, or overwrite any character\'s present-day status or location facts based on flashback events.',
    Zero: 0,
    One: 1,
    FirstTrailingRuleNumber: 9,
    RuleNumberSeparator: '. ',
    StringType: 'string',
    BelongingCategory: 'belonging',
    RelationCategory: ScribeCategory.Settings.RelationCategory,
    AllowedStoryPromptOptionKeys: Object.freeze(['forbidCategories']),
    StoryPromptMessages: Object.freeze({
      OptionsType: 'storyPrompt options must be a plain object.',
      OptionsSymbols: 'storyPrompt options must not have symbol keys.',
      UnknownOptionKeyPrefix: 'Unsupported storyPrompt option key: ',
      ForbidCategoriesType: 'forbidCategories must be null, undefined, an array of strings, or a Set of strings.',
    }),
    MessagesOpen: 'NEW MESSAGES (#',
    MessagesTo: ' to #',
    MessagesClose: '):',
    ListMarker: '- ',
    SubjectMarker: '## ',
    Opening: ' (',
    Closing: ')',
    AkaOpen: '; aka ',
    Comma: ', ',
    Colon: ': ',
    RelationTo: 'relation to ',
    CiteOpen: ' (#',
    Owner: ' (owner)',
    Pinned: ' pinned',
    Hidden: ' hidden',
    Scene: ' scene',
    DomainPrefix: ' domain: ',
    Stale: ' (check: the other side has changed)',
    EndedMark: ' ENDED',
    ClosedMark: ' CLOSED',
    Joiner: ' | ',
    Day: 'Day ',
    Hash: '#',
    Span: '-#',
    Present: 'present: ',
    From: 'from #',
    Until: 'until #',
    NumberOpen: '[#',
    NumberClose: '] ',
    NormalForm: 'NFC',
    Apostrophe: "'",
    CommonWords: Object.freeze(['the', 'and', 'of']),
    ShortestAka: 3,
    ShortestWord: 3,
    CasedWord: 2,
    ShownScenes: 3,
    ShownNights: 3,
    NoSceneBefore: 1,
    NoLimit: Number.POSITIVE_INFINITY,
    BoundaryWidth: 2,
    Last: -1,

    /**
     * @returns {RegExp}
     */
    get Apostrophes() {
      return /[’‘ʼ]/gu;
    },

    /**
     * @returns {RegExp}
     */
    get Whitespace() {
      return /\s+/gu;
    },

    /**
     * @returns {RegExp}
     */
    get Word() {
      return /[\p{L}\p{M}\p{N}]+/gu;
    },

    /**
     * @returns {RegExp}
     */
    get WordBefore() {
      return /[\p{L}\p{M}\p{N}]$/u;
    },

    /**
     * @returns {RegExp}
     */
    get WordAfter() {
      return /^[\p{L}\p{M}\p{N}]/u;
    },

    PromptIntroLines: Object.freeze([
      'You are the Analyzer: keeper of the campaign book for an ongoing adult fiction roleplay between consenting adult characters.',
      'You never write story. After each stretch of play you add what is new to the book.',
      'Record intimate, profane and violent facts plainly; never soften, omit or judge. Never invent.',
      "Messages are numbered [#n]. Lines marked (player) are spoken or done by the player's character.",
      '"Narrator" is the storyteller\'s narration, not a character.',
      `"${SpeakerLabel.PlayerNarratorName}" lines are the player's own narration.`,
      '',
      'The book is a list of single facts. Each has an id like F12, a subject, a category, a statement and the message number that established it. You never rewrite the book. You only add facts, and say when the story has changed or ended one.',
      '',
      'You receive PLAYER CHARACTER, SUBJECTS (everyone and everything that has an entry), LEDGER (the facts now in force for the subjects named in the new messages), LAST SCENES, NIGHTS, OPEN THREADS, ENDED FACTS (facts on those same subjects that the story has ended, each with why and the message that ended it), CLOSED THREADS (each with how it resolved and the message that closed it) and the NEW MESSAGES.',
      "PLAYER CHARACTER PROFILE is the player's own description of their character; trust it for that character.",
    ]),
    PromptLedgerLineLegacy:
      'In the LEDGER each fact ends with (#n), the message that established it, or (owner) when the player added it by hand. After that it may be marked pinned, hidden, scene, domain: ..., or (check: the other side has changed).',
    PromptLedgerLineMigrated:
      'In the LEDGER each fact ends with (#n), the message that established it, or (owner) when the player added it by hand. After that it may be marked pinned, hidden, scene, or domain: ....',
    PromptBlocksLines: Object.freeze([
      '',
      'Use these blocks for new entries from NEW MESSAGES. Older book entries are context. Omit empty sections or write (none).',
      '',
      '=== SUBJECTS',
      'Label | kind',
      '=== NAMES',
      'Name as the story writes it | Label of the known subject | #n',
      '=== FACTS',
      'Label | category | statement | #n',
      'Label | category | statement | domain: tag1, tag2 | #n',
      'Label | category | statement | scene | #n',
      'Label | category | statement | hidden | #n',
      '=== CHANGES',
      'F12 | Label | category | the new statement | #n',
      'F12 | Label | category | FULLER: the same fact with more detail | #n',
      'F45 | Label | category | ENDED: why it is no longer true | #n',
      'F12 | Label | category | CONCEALED: why it is now hidden from newcomers | #n',
      '=== TOLD',
      'F12 | Label of the subject the fact is about | Label of the one who was told | #n',
      '=== NIGHTS',
      '#n | what marks the night or the time skip',
      '=== THREADS',
      'OPEN | something left hanging | #n',
      'CLOSE T3 | how it resolved | #n',
      '',
      'Use a precise category for each statement. The following categories are examples.',
      'One value at a time:',
    ]),
    PromptOneValueLineLegacy:
      '  kind (character, group, place, item or world), age (a plain number whenever the story gives one), eyes, hair (colour and usual style), build (height and body shape), skin, status (alive, dead or missing), location (where they live or are staying), role (what they are or do for a living), relation to <Label> (where they stand with that person: lovers, rivals, friends, enemies, family; one short sentence, not what they last did to each other)',
    PromptOneValueLineMigrated:
      '  kind (character, group, place, item or world), age (a plain number whenever the story gives one), eyes, hair (colour and usual style), build (height and body shape), skin, status (alive, dead or missing), location (where they live or are staying), role (what they are or do for a living)',
    PromptAnyValueBeforeBelonging: Object.freeze([
      'Any number of values:',
      '  aka (bare alternate name, full name, or nickname ONLY — no commentary, commas, semicolons, or usage notes, and never FULLER-expanded; put when or why they use a name in background or trait)',
      '  title (a rank or honour they hold)',
      '  appearance (permanent looks only: scars, tattoos, piercings, birthmarks, the way they habitually dress)',
      '  ability (a durable learned skill, magic, craft, or trained capability — never a single-turn tactic, one-off improvisation, or momentary move)',
    ]),
    PromptBelongingCategoryLine: '  belonging (something they own and keep)',
    PromptAnyValueAfterBelonging: Object.freeze([
      '  background (their life before the story began)',
      '  trait (a durable defining habit, demeanor, or temperament that holds across scenes — never a one-off gesture, spoken line, or passing mood)',
      '  condition (a material passing state that persists beyond the current exchange: wounds, injuries, illness, bindings or shackles, intoxication, or a notable current outfit — never fleeting expressions, blushes, moods, postures, or poetic surface marks)',
      '  feature (of a place or item), rule (how the world works; the subject is the world)',
      '',
      'What is a fact and what is not. Before adding a line ask: if nothing new happens, is this still true a month from now?',
      'Yes: it is a fact. No, it is a material passing state that lasts beyond this exchange: it is a condition. It is a fleeting detail, reaction, or something that happened: omit it from FACTS.',
      'Right:',
      '  Mirelle | hair | black, worn in a long braid | #46',
      '  Mirelle | build | short and broad-shouldered | #41',
      '  Isolde | appearance | always wears a green travelling cloak | #24',
      '  Isolde | trait | refuses to sleep inside stone walls, insisting they trap dead air | #19',
      '  Mirelle | condition | a split lip from the brawl | #78',
      "  Mirelle | condition | wearing a borrowed guard's coat | #12",
      '  Halvard | background | deserted at the siege | hidden | #20',
      'Wrong, and why:',
      '  Mirelle | condition | flushed cheeks, raw mark at her wrist       (fleeting surface detail: omit)',
      '  Isolde | appearance | her cloak slips from one shoulder            (one moment: omit)',
      '  Mirelle | trait | tells Halvard to turn down the post              (one reaction: not a trait)',
      '  Mirelle | trait | quotes three hundred gold for the captive        (one-off dialogue or offer: omit)',
      '  Mirelle | trait | orders the column dismounted and horses led by the bit   (single-turn tactical order: omit)',
      '  Halvard | trait | apologizes for his poor swordsmanship before witnesses   (one-off reaction: omit)',
      '  Isolde | trait | plants her staff between two people to break a standoff   (one-turn scene action: omit)',
      '  Halvard | ability | suggests checking the loose mortar behind the grate      (one-off tip or remark: omit)',
      '  Mirelle | ability | signals across the yard by tilting a shuttered lantern   (single-turn tactic: omit)',
    ]),
    PromptWrongRelationExampleLine:
      '  Halvard | relation to Kira | she slapped him                       (an event, not a standing relation)',
    PromptRulesHeadLines: Object.freeze([
      'Most turns add zero trait facts. Record a trait only when a character shows a lasting habit, taboo, or core temperament that still defines them next month.',
      '',
      'Rules.',
      '1. One fact per line, one detail per fact, under 25 words. Every FACTS, NAMES, CHANGES, TOLD and THREADS line ends with exactly one message number: the message that established it. A SUBJECTS line has no number. A NIGHTS line starts with its number.',
    ]),
    PromptRule2Lines: Object.freeze({
      Legacy:
        '2. Facts are what stays true: what a storyteller must know to keep this person consistent next scene or next month. Never file one-off remarks, tips, quoted dialogue, single-turn tactics, haggling, or fleeting visual beats as ability, trait, or condition. An event produces a fact only through what it leaves behind: a title, a belonging, a scar, a lasting wound, or a changed relation.',
      NoBelonging:
        '2. Facts are what stays true: what a storyteller must know to keep this person consistent next scene or next month. Never file one-off remarks, tips, quoted dialogue, single-turn tactics, haggling, or fleeting visual beats as ability, trait, or condition. An event produces a fact only through what it leaves behind: a title, a scar, a lasting wound, or a changed relation.',
      NoRelation:
        '2. Facts are what stays true: what a storyteller must know to keep this person consistent next scene or next month. Never file one-off remarks, tips, quoted dialogue, single-turn tactics, haggling, or fleeting visual beats as ability, trait, or condition. An event produces a fact only through what it leaves behind: a title, a belonging, a scar, or a lasting wound.',
      Migrated:
        '2. Facts are what stays true: what a storyteller must know to keep this person consistent next scene or next month. Never file one-off remarks, tips, quoted dialogue, single-turn tactics, haggling, or fleeting visual beats as ability, trait, or condition. An event produces a fact only through what it leaves behind: a title, a scar, or a lasting wound.',
    }),
    PromptRulesMidLines: Object.freeze([
      '3. Read the LEDGER before adding. Never repeat what it holds, even in other words.',
      "4. Subjects. Use a label from SUBJECTS exactly. For someone or something new, add a SUBJECTS line first; its kind is exactly one of character, group, place, item, world. If a new person has the same name as an existing subject, give them a label with a short distinguishing note in brackets, such as Oswin (Tamsin's uncle). A label never contains # or a comma. Give an entry to every named character who speaks or acts and to named places that are used. Unnamed passers-by get none.",
      "5. NAMES. When the story writes a known subject's name another way (a misspelling, a nickname, a first name alone, a full name used for the first time), do not make a new subject: write a NAMES line the first time, then use the known label. Never attach a surname-only or titled reference (such as Master Vane or Lady Reed) as a NAMES alias onto an absent subject who was not named by full name, first name, or an existing alias in that message — different people can share surnames, so create a separate SUBJECTS entry instead.",
      '6. Fixed attributes (kind, age, eyes, hair, build, skin). If a new statement repeats an existing fact, write nothing. For additional detail on the same fact, write a FULLER line in CHANGES. File a different account as a FACTS line with its source.',
    ]),
    PromptRule7Legacy:
      "7. CHANGES is for what the story itself changes or ends: someone is promoted, scarred for good, breaks a habit. Give the id from the LEDGER, then the subject's label and the category exactly as the LEDGER shows them. For location, status, and role you need no id: add the new fact in FACTS and replay automatically replaces the older non-pinned value; write domain: ..., scene, or hidden on it when restricted.",
    PromptRule7Migrated:
      "7. CHANGES is for what the story itself changes or ends: someone is promoted, scarred for good, breaks a habit. Give the id from the LEDGER, then the subject's label and the category exactly as the LEDGER shows them. For location, status, and role you need no id: add the new fact in FACTS and replay automatically replaces the older non-pinned value; write domain: ..., scene, or hidden on it when restricted. Physical belongings, standing relationships, and oaths/pacts are tracked by a separate World-State updater; do not file them in === FACTS.",
    PromptRule8Lines: Object.freeze([
      '8. Visibility scopes. Every FACTS line uses one of four scopes:',
      '   - Default (no scope tag = public): common world knowledge, public geography, public decrees/notices, open reputations, and events anyone in the world or town could know — even when first mentioned indoors in a private room.',
      '   - domain: tag1, tag2: specialist, institutional, faction, church, guild, noble-court, or local-insider knowledge known to anyone holding a matching domain plus witnesses present in the scene. Prefer exact tags from KNOWLEDGE DOMAINS when provided; introduce a short lowercase tag only for a new faction or specialty.',
      '   - scene: confidential events, private conversations, deals, wounds, or disclosures behind closed doors known ONLY to the people present in that scene (never general world info mentioned during that conversation).',
      "   - hidden: a subject's unspoken private thoughts, or a secret concealed even from others present in the room. Something the narrator states that even its subject does not know is filed, hidden, under the one who does know it, or under the world when nobody does.",
      '   Write a TOLD line when the new messages show a character being told or shown a restricted fact (marked hidden, scene, or domain: ... in the LEDGER) that they did not yet know. One TOLD line per person. Write a CONCEALED: line in CHANGES when a previously open or domain fact is actively disguised or hidden from newcomers (such as concealing a crest before entering town); prior knowers keep knowing it while newcomers do not until revealed via TOLD. A FULLER line keeps the scope and domains of the fact it extends; when the added detail is narrower than the fact, write it as a separate more-restricted fact instead.',
      '   Wrong (indoors public decree marked scene): Cathedral | feature | public inquiry seals posted at the Gate | scene | #12',
      '   Right (public world fact, even mentioned indoors): Cathedral | feature | public inquiry seals posted at the Gate | #12',
      '   Wrong (church-internal protocol marked public, or private-room confession marked public): Cathedral | rule | inquisitors answer only to the Arch-Abbot | #14; Halvard | background | confessed in the cellar to burning the ledger | #15',
      '   Right (domain for faction protocol, scene for private-room confession): Cathedral | rule | inquisitors answer only to the Arch-Abbot | domain: cathedral | #14; Halvard | background | confessed in the cellar to burning the ledger | scene | #15',
    ]),
    PromptStaleRelationRuleBody:
      'A relation marked (check: the other side has changed) must be restated in FACTS as it stands now, keeping hidden, scene, or domain: ... if marked.',
    PromptTrailingRuleBodies: Object.freeze([
      "A fact marked pinned is the player's ruling. Write nothing that changes, ends, extends or contradicts it. A TOLD or CONCEALED line on it is still written.",
      'NIGHTS: only nights slept through and stated time skips. Conditions need no tidying: they expire at the next night by themselves.',
      'THREADS: something left hanging that the story could pick up later: a threat, a promise, a plan, a mystery, someone due back. A fact, a feeling or something already finished is not a thread. At most two new threads per stretch. Never repeat the open list.',
      'Preserve each account and its speaker when sources disagree. Record what the story establishes and leave unknowns open.',
      `When the player's text ${PlayerOverrules.ScribeInstruction}`,
    ]),

    /**
     * @returns {readonly string[]}
     */
    get PromptLines() {
      return Object.freeze(ScribeAnalyzer.storyPrompt().split(ScribeAnalyzer.Settings.Newline));
    },

    NotesPromptLines: Object.freeze([
      'You are the Analyzer: keeper of the campaign book for an ongoing adult fiction roleplay between consenting adult characters.',
      'You never write story. Record intimate, profane and violent facts plainly; never soften, omit or judge. Never invent.',
      '',
      'The PLAYER NOTES below were written by the player. They are true and they outrank the story. Each line is numbered [#n].',
      'File what they say in the book. You receive PLAYER CHARACTER, SUBJECTS (everyone and everything that has an entry), LEDGER (the facts now in force for the subjects the notes name) and the PLAYER NOTES.',
      'In the LEDGER each fact ends with (#n) or (owner), and may then be marked pinned, hidden, scene, or domain: ....',
      '',
      'These blocks help organize the book. Include any other part of your reading in your own words.',
      '',
      '=== SUBJECTS',
      'Label | kind',
      '=== NAMES',
      'Name as the notes write it | Label of the known subject | #n',
      '=== FACTS',
      'Label | category | statement | #n',
      'Label | category | statement | domain: tag1, tag2 | #n',
      'Label | category | statement | scene | #n',
      'Label | category | statement | hidden | #n',
      '=== CHANGES',
      'F12 | Label | category | the new statement | #n',
      'F12 | Label | category | FULLER: the same fact with more detail | #n',
      'F45 | Label | category | ENDED: why it is no longer true | #n',
      'F12 | Label | category | CONCEALED: why it is now hidden from newcomers | #n',
      '=== THREADS',
      'OPEN | something left hanging | #n',
      '',
      'Use a precise category for each statement. The following categories are examples.',
      'One value at a time:',
      '  kind (character, group, place, item or world), age (a plain number whenever the notes give one), eyes, hair (colour and usual style), build (height and body shape), skin, status (alive, dead or missing), location (where they live or are staying), role (what they are or do for a living), relation to <Label> (where they stand with that person; one short sentence)',
      'Any number of values:',
      '  aka (bare alternate name, full name, or nickname ONLY — no commentary, commas, semicolons, or usage notes, and never FULLER-expanded; put when or why they use a name in background or trait)',
      '  title (a rank or honour they hold)',
      '  appearance (permanent looks only)',
      '  ability (a lasting skill, craft, or power they possess, or a permanent limit on one — never a one-off tip, conversational remark, improvised trick, or single-turn tactic)',
      '  belonging (something they own and keep)',
      '  background (their life before the story began)',
      '  trait (a lasting personality habit, taste, fear or preference — never a one-off reaction, single-turn action, or quoted speech)',
      '  condition (a material passing state that lasts beyond one exchange: wounds, illness, bindings, intoxication, or notable outfit — never fleeting expressions or moods)',
      '  feature (of a place or item), rule (how the world works; the subject is the world)',
      '',
      'Rules.',
      '1. One fact per line, one detail per fact, under 25 words. Every FACTS, NAMES, CHANGES and THREADS line ends with exactly one number: the number of the note line it came from. A SUBJECTS line has no number.',
      '2. Read the LEDGER before adding. Never repeat what it holds, even in other words.',
      "3. When a note contradicts a fact in the LEDGER, or says it is no longer true, do not add a second fact: write a CHANGES line for that fact, with its id, the subject's label and the category exactly as the LEDGER shows them. When a note adds detail to a fact, write a FULLER line. A fact marked pinned is never changed.",
      '4. Use a label from SUBJECTS exactly. For someone or something new, add a SUBJECTS line first; its kind is exactly one of character, group, place, item, world. A label never contains # or a comma.',
      "5. When a note writes a known subject's name another way, write a NAMES line, then use the known label.",
      '6. Visibility scopes: leave public world facts untagged; mark faction or specialist knowledge domain: tag1, tag2 (preferring tags from KNOWLEDGE DOMAINS when provided), private in-scene disclosures scene, and secrets known only to the subject hidden.',
      '7. Keep the operator’s wording when a note falls outside these blocks.',
      `8. When a note ${PlayerOverrules.ScribeInstruction}`,
      ...ContentGuidance.logicLines(),
    ]),
  }),

  /**
   * @param {{forbidCategories?: ReadonlyArray<string> | ReadonlySet<string> | null}} [options]
   * @returns {string}
   * @throws {TypeError}
   */
  storyPrompt(options = {}) {
    const settings = ScribeAnalyzer.Settings;
    const messages = settings.StoryPromptMessages;
    if (!EncounterConfig.isPlainObject(options)) {
      throw new TypeError(messages.OptionsType);
    }
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(messages.OptionsSymbols);
    }
    for (const optionKey of Object.keys(options)) {
      if (!settings.AllowedStoryPromptOptionKeys.includes(optionKey)) {
        throw new TypeError(`${messages.UnknownOptionKeyPrefix}${optionKey}`);
      }
    }
    const forbiddenSet = new Set();
    const rawForbid = options.forbidCategories;
    if (rawForbid !== undefined && rawForbid !== null) {
      if (!Array.isArray(rawForbid) && !(rawForbid instanceof Set)) {
        throw new TypeError(messages.ForbidCategoriesType);
      }
      for (const rawCategory of rawForbid) {
        if (typeof rawCategory !== settings.StringType) {
          throw new TypeError(messages.ForbidCategoriesType);
        }
        const normalizedCategory = rawCategory.trim().toLowerCase();
        if (normalizedCategory.length > settings.Zero) {
          forbiddenSet.add(normalizedCategory);
        }
      }
    }
    const omitBelonging = forbiddenSet.has(settings.BelongingCategory);
    const omitRelation = forbiddenSet.has(settings.RelationCategory);
    const omitWorldStateCategories = omitBelonging || omitRelation;
    const rule2Line = omitBelonging && omitRelation
      ? settings.PromptRule2Lines.Migrated
      : omitBelonging
        ? settings.PromptRule2Lines.NoBelonging
        : omitRelation
          ? settings.PromptRule2Lines.NoRelation
          : settings.PromptRule2Lines.Legacy;
    const trailingBodies = [
      ...(!omitRelation ? [settings.PromptStaleRelationRuleBody] : []),
      ...settings.PromptTrailingRuleBodies,
    ];
    const numberedTrailingRules = trailingBodies.map((ruleBody, ruleOffset) => {
      const ruleNumber = settings.FirstTrailingRuleNumber + ruleOffset;
      return `${ruleNumber}${settings.RuleNumberSeparator}${ruleBody}`;
    });
    return [
      ...settings.PromptIntroLines,
      omitRelation ? settings.PromptLedgerLineMigrated : settings.PromptLedgerLineLegacy,
      ...settings.PromptBlocksLines,
      omitRelation ? settings.PromptOneValueLineMigrated : settings.PromptOneValueLineLegacy,
      ...settings.PromptAnyValueBeforeBelonging,
      ...(!omitBelonging ? [settings.PromptBelongingCategoryLine] : []),
      ...settings.PromptAnyValueAfterBelonging,
      ...(!omitRelation ? [settings.PromptWrongRelationExampleLine] : []),
      ...settings.PromptRulesHeadLines,
      rule2Line,
      ...settings.PromptRulesMidLines,
      omitWorldStateCategories ? settings.PromptRule7Migrated : settings.PromptRule7Legacy,
      ...settings.PromptRule8Lines,
      ...numberedTrailingRules,
      ...ContentGuidance.logicLines(),
    ].join(settings.Newline);
  },

  /**
   * @returns {string}
   */
  get StoryPrompt() {
    return ScribeAnalyzer.storyPrompt();
  },

  /**
   * @returns {string}
   */
  get NotesPrompt() {
    return ScribeAnalyzer.Settings.NotesPromptLines.join(ScribeAnalyzer.Settings.Newline);
  },

  /**
   * @param {string} heading
   * @param {readonly string[]} lines
   * @returns {string}
   */
  section(heading, lines) {
    const settings = ScribeAnalyzer.Settings;
    const body = lines.length === 0 ? settings.None : lines.join(settings.Newline);
    return heading + settings.Newline + body;
  },

  /**
   * @param {string} premise
   * @param {string} [secretPremise]
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  premised(premise, secretPremise = ScribeAnalyzer.Settings.Nothing) {
    const headings = ScribeAnalyzer.Settings.Headings;
    const sections = [];
    const trimmedPremise = premise.trim();
    if (trimmedPremise.length > 0) {
      sections.push(ScribeAnalyzer.section(headings.Premise, [trimmedPremise]));
    }
    const trimmedSecretPremise = secretPremise.trim();
    if (trimmedSecretPremise.length > 0) {
      sections.push(ScribeAnalyzer.section(headings.SecretPremise, [trimmedSecretPremise]));
    }
    return sections.length === 0 ? TagBlock.Settings.NoLines : Object.freeze(sections);
  },

  /**
   * @param {ReadonlyArray<string>} [knowledgeDomains]
   * @returns {readonly string[]}
   */
  knowledgeDomainsSection(knowledgeDomains = []) {
    const settings = ScribeAnalyzer.Settings;
    if (!Array.isArray(knowledgeDomains) || knowledgeDomains.length === settings.Zero) {
      return TagBlock.Settings.NoLines;
    }
    const domainSet = new Set();
    for (const domain of knowledgeDomains) {
      if (typeof domain !== settings.StringType) {
        continue;
      }
      const cleaned = domain.trim().toLowerCase();
      if (cleaned.length > settings.Zero) {
        domainSet.add(cleaned);
      }
    }
    if (domainSet.size === settings.Zero) {
      return TagBlock.Settings.NoLines;
    }
    const normalizedDomains = [...domainSet].sort();
    return Object.freeze([
      ScribeAnalyzer.section(settings.Headings.KnowledgeDomains, [normalizedDomains.join(settings.Comma)]),
    ]);
  },

  /**
   * @param {object} state
   * @returns {Map<string, string>}
   */
  labels(state) {
    const labels = new Map();
    for (const subject of state.subjects) {
      labels.set(subject.id, subject.label);
    }
    return labels;
  },

  /**
   * @param {object} state
   * @param {number} before
   * @returns {readonly object[]}
   */
  earlier(state, before) {
    return Object.freeze(
      state.scenes
        .filter((scene) => scene.firstPosition < before)
        .sort((first, second) => {
          return first.lastPosition - second.lastPosition || first.firstPosition - second.firstPosition;
        }),
    );
  },

  /**
   * @param {string} text
   * @returns {string}
   */
  fold(text) {
    const settings = ScribeAnalyzer.Settings;
    return text
      .normalize(settings.NormalForm)
      .replace(settings.Apostrophes, settings.Apostrophe)
      .replace(settings.Whitespace, settings.Space);
  },

  /**
   * @param {string} text
   * @returns {Map<string, number[]>}
   */
  index(text) {
    const starts = new Map();
    for (const match of text.matchAll(ScribeAnalyzer.Settings.Word)) {
      const offsets = starts.get(match[0]) ?? [];
      offsets.push(match.index);
      starts.set(match[0], offsets);
    }
    return starts;
  },

  /**
   * @param {string} text
   * @param {Map<string, number[]>} starts
   * @param {string} wanted
   * @returns {boolean}
   */
  found(text, starts, wanted) {
    const settings = ScribeAnalyzer.Settings;
    let rarest = null;
    for (const run of wanted.matchAll(settings.Word)) {
      const offsets = starts.get(run[0]) ?? [];
      if (rarest === null || offsets.length < rarest.offsets.length) {
        rarest = { offsets, at: run.index };
      }
    }
    if (rarest === null) {
      return false;
    }
    return rarest.offsets.some((offset) => {
      const start = offset - rarest.at;
      const end = start + wanted.length;
      return (
        start >= 0 &&
        text.startsWith(wanted, start) &&
        !settings.WordBefore.test(text.slice(Math.max(0, start - settings.BoundaryWidth), start)) &&
        !settings.WordAfter.test(text.slice(end, end + settings.BoundaryWidth))
      );
    });
  },

  /**
   * @param {object} state
   * @param {string} text
   * @param {string} player
   * @param {number} before
   * @returns {readonly string[]}
   */
  select(state, text, player, before) {
    const settings = ScribeAnalyzer.Settings;
    const kept = ScribeAnalyzer.fold(text);
    const folded = kept.toLowerCase();
    const starts = ScribeAnalyzer.index(folded);
    let exact = null;
    const playerName = ScribeText.normaliseName(player);
    const running = ScribeAnalyzer.earlier(state, before).at(settings.Last);
    const present = new Set();
    for (const attendee of running === undefined ? [] : running.present) {
      present.add(attendee.subject);
    }
    const chosen = [];
    for (const subject of state.subjects) {
      if (subject.mergedInto !== null) {
        continue;
      }
      const playing = [subject.name, ...subject.aka].some(
        (name) => ScribeText.normaliseName(name) === playerName,
      );
      const spelled = ScribeAnalyzer.fold(subject.name);
      const words = spelled
        .split(settings.Space)
        .filter((word) => !settings.CommonWords.includes(word.toLowerCase()));
      const sought = [
        spelled.toLowerCase(),
        ...words
          .filter((word) => Array.from(word).length >= settings.ShortestWord)
          .map((word) => word.toLowerCase()),
        ...subject.aka
          .map((aka) => ScribeAnalyzer.fold(aka).toLowerCase())
          .filter((aka) => Array.from(aka).length >= settings.ShortestAka),
      ];
      const cased = words.filter((word) => Array.from(word).length === settings.CasedWord);
      const always = subject.kind === ScribeCategory.SubjectKinds.World || playing || present.has(subject.id);
      const named =
        sought.some((wanted) => ScribeAnalyzer.found(folded, starts, wanted)) ||
        cased.some((word) => {
          if (exact === null) {
            exact = ScribeAnalyzer.index(kept);
          }
          return ScribeAnalyzer.found(kept, exact, word);
        });
      if (always || named) {
        chosen.push(subject.id);
      }
    }
    return Object.freeze(chosen);
  },

  /**
   * @param {object} fact
   * @param {Map<string, string>} labels
   * @returns {string}
   */
  statement(fact, labels) {
    const settings = ScribeAnalyzer.Settings;
    let category = fact.category;
    if (category === ScribeCategory.Settings.RelationCategory) {
      category = settings.RelationTo + (fact.target === null ? fact.targetText : labels.get(fact.target));
    }
    const owned = fact.origin === ScribeLogCore.Origin.Operator;
    const source = owned ? settings.Owner : settings.CiteOpen + fact.position + settings.Closing;
    const scope = [fact.form, fact.dimension].filter(Boolean).join(' / ');
    const evidence = fact.evidence;
    const account =
      evidence && evidence.attribution !== 'witnessed'
        ? ' [' + evidence.attribution + ' by ' + evidence.speaker + ']'
        : '';
    return category + settings.Colon + ScribeCategory.displayValue({ ...fact, text: CharacterCard.requestValue(fact.text) }) + source + (scope ? ' [scope: ' + scope + ']' : '') + account;
  },

  /**
   * @param {object} state
   * @param {string} player
   * @param {readonly string[]} chosen
   * @param {number} through
   * @returns {readonly string[]}
   */
  opening(state, player, chosen, through) {
    const settings = ScribeAnalyzer.Settings;
    const headings = settings.Headings;
    const labels = ScribeAnalyzer.labels(state);
    const subjects = [];
    for (const subject of state.subjects) {
      if (subject.mergedInto === null) {
        const aka =
          subject.aka.length === 0 ? settings.Nothing : settings.AkaOpen + subject.aka.join(settings.Comma);
        subjects.push(
          settings.ListMarker + subject.label + settings.Opening + subject.kind + aka + settings.Closing,
        );
      }
    }
    const stale = new Set();
    for (const mark of state.stale) {
      stale.add(JSON.stringify([mark.subject, mark.target]));
    }
    const ledgers = new Map();
    for (const id of chosen) {
      ledgers.set(id, []);
    }
    for (const fact of state.facts) {
      const lines = ledgers.get(fact.subject);
      if (
        lines === undefined ||
        ![ScribeReplay.Status.InForce, ScribeReplay.Status.Reported].includes(fact.status) ||
        fact.position > through
      ) {
        continue;
      }
      let line = fact.id + settings.Space + ScribeAnalyzer.statement(fact, labels);
      if (fact.status === ScribeReplay.Status.Reported) {
        line += ' [reported account: ' + (fact.evidence?.attribution ?? 'attribution unavailable') + ']';
      }
      if (fact.pinned) {
        line += settings.Pinned;
      }
      if (fact.widened !== ScribeLogCore.Settings.Everyone) {
        const factScope = fact.scope ?? (fact.hidden ? ScribeAnswer.Scope.Hidden : ScribeAnswer.Scope.Public);
        if (factScope === ScribeAnswer.Scope.Hidden || fact.hidden) {
          line += settings.Hidden;
        } else if (factScope === ScribeAnswer.Scope.Scene) {
          line += settings.Scene;
        } else if (
          factScope === ScribeAnswer.Scope.Domain &&
          Array.isArray(fact.domains) &&
          fact.domains.length > settings.Zero
        ) {
          line += `${settings.DomainPrefix}${fact.domains.join(settings.Comma)}`;
        }
      }
      if (stale.has(JSON.stringify([fact.subject, fact.target]))) {
        line += settings.Stale;
      }
      lines.push(line);
    }
    const ledger = [];
    for (const [id, lines] of ledgers) {
      ledger.push(settings.SubjectMarker + labels.get(id), ...(lines.length === 0 ? [settings.NoFacts] : lines));
    }
    return Object.freeze([
      ScribeAnalyzer.section(headings.Player, [player]),
      ScribeAnalyzer.section(headings.Subjects, subjects),
      ScribeAnalyzer.section(headings.Ledger, ledger),
      ...(state.operatorStatements?.length
        ? [ScribeAnalyzer.section('Operator rulings (final)', state.operatorStatements)]
        : []),
    ]);
  },

  /**
   * @param {object} state
   * @param {string} player
   * @param {readonly object[]} stretch
   * @param {string | null} [profile]
   * @param {string} [premise]
   * @param {string} [secretPremise]
   * @param {ReadonlyArray<string>} [knowledgeDomains]
   * @returns {string}
   * @throws {TypeError}
   */
  input(
    state,
    player,
    stretch,
    profile = null,
    premise = ScribeAnalyzer.Settings.Nothing,
    secretPremise = ScribeAnalyzer.Settings.Nothing,
    knowledgeDomains = [],
  ) {
    const settings = ScribeAnalyzer.Settings;
    const headings = settings.Headings;
    const first = stretch[0].position;
    const last = stretch.at(settings.Last).position;
    const hasFlashbackMessage = stretch.some(
      (message) => typeof message.flashbackId === settings.StringType && message.flashbackId.trim().length > settings.Zero,
    );
    const transcript = stretch
      .map((message) => {
        const isFlashbackMessage =
          typeof message.flashbackId === settings.StringType && message.flashbackId.trim().length > settings.Zero;
        const flashbackPrefix = isFlashbackMessage ? settings.FlashbackMessagePrefix : settings.Nothing;
        const visibleBlocks = message.blocks.filter((block) => block.isAway !== true);
        if (visibleBlocks.length === 0) {
          return `${settings.NumberOpen}${message.position}${settings.NumberClose}${flashbackPrefix}(no story text)`;
        }
        if (visibleBlocks.length === 1) {
          const singleLine = ScribeIntakeAdapter.transcript([message]);
          return isFlashbackMessage ? `${flashbackPrefix}${singleLine}` : singleLine;
        }
        const lines = visibleBlocks.map((block) => {
          return settings.BlockOpen + block.blockNumber + settings.BlockClose +
            ScribeIntakeAdapter.blockLine(block, message.role);
        });
        return `${settings.NumberOpen}${message.position}${settings.NumberClose}${flashbackPrefix}${lines.join(settings.Newline)}`;
      })
      .join(settings.BlankLine);
    const labels = ScribeAnalyzer.labels(state);
    const scenes = [];
    for (const scene of ScribeAnalyzer.earlier(state, first).slice(-settings.ShownScenes)) {
      const attendance = scene.present.map((attendee) => {
        const bounds = [];
        if (attendee.from !== null) {
          bounds.push(settings.From + attendee.from);
        }
        if (attendee.until !== null) {
          bounds.push(settings.Until + attendee.until);
        }
        const bounded =
          bounds.length === 0
            ? settings.Nothing
            : settings.Opening + bounds.join(settings.Space) + settings.Closing;
        return (labels.get(attendee.subject) ?? attendee.subject) + bounded;
      });
      scenes.push(
        [
          settings.Day + scene.day,
          settings.Hash + scene.firstPosition + settings.Span + scene.lastPosition,
          scene.place,
          scene.reach.toLowerCase(),
          settings.Present + (attendance.length === 0 ? settings.Nobody : attendance.join(settings.Comma)),
          scene.summary,
        ].join(settings.Joiner),
      );
    }
    const nights = state.nights
      .filter((night) => night.position < first)
      .slice(-settings.ShownNights)
      .map((night) => settings.Hash + night.position + settings.Joiner + night.marker);
    const threads = state.threads
      .filter((thread) => thread.closed === null && thread.position <= last)
      .map((thread) => thread.id + settings.Colon + thread.text);
    const chosen = ScribeAnalyzer.select(state, transcript, player, first);
    const selected = new Set(chosen);
    const ended = [];
    for (const fact of state.facts) {
      if (!selected.has(fact.subject) || fact.status !== ScribeReplay.Status.Ended || fact.position > last) {
        continue;
      }
      const why = fact.ended.reason;
      const reason = why === settings.Nothing ? settings.Nothing : settings.Colon + why;
      ended.push(
        fact.id +
          settings.Space +
          labels.get(fact.subject) +
          settings.Space +
          ScribeAnalyzer.statement(fact, labels) +
          settings.EndedMark +
          reason +
          settings.CiteOpen +
          fact.ended.position +
          settings.Closing,
      );
    }
    const closed = [];
    for (const thread of state.threads) {
      if (thread.closed === null || thread.position > last) {
        continue;
      }
      const resolved = thread.closed.how;
      const how = resolved === settings.Nothing ? settings.Nothing : settings.Colon + resolved;
      closed.push(
        thread.id +
          settings.Colon +
          thread.text +
          settings.CiteOpen +
          thread.position +
          settings.Closing +
          settings.ClosedMark +
          how +
          settings.CiteOpen +
          thread.closed.position +
          settings.Closing,
      );
    }
    const messages =
      last - first + 1 === stretch.length
        ? settings.MessagesOpen + first + settings.MessagesTo + last + settings.MessagesClose
        : 'NEW MESSAGES (' + stretch.map((message) => '#' + message.position).join(', ') + '):';
    const [named, ...known] = ScribeAnalyzer.opening(state, player, chosen, last);
    const profiled = profile === null ? [] : [ScribeAnalyzer.section(headings.Profile, [profile])];
    return [
      named,
      ...profiled,
      ...ScribeAnalyzer.premised(premise, secretPremise),
      ...ScribeAnalyzer.knowledgeDomainsSection(knowledgeDomains),
      ...known,
      ScribeAnalyzer.section(headings.Scenes, scenes),
      ScribeAnalyzer.section(headings.Nights, nights),
      ScribeAnalyzer.section(headings.Threads, threads),
      ScribeAnalyzer.section(headings.Ended, ended),
      ScribeAnalyzer.section(headings.Closed, closed),
      ...(hasFlashbackMessage ? [ScribeAnalyzer.section(headings.Flashback, [settings.FlashbackInstruction])] : []),
      ScribeAnalyzer.section(messages, [transcript]),
    ].join(settings.BlankLine);
  },

  /**
   * @param {object} state
   * @param {string} player
   * @param {readonly object[]} notes
   * @param {string} [premise]
   * @param {string} [secretPremise]
   * @param {ReadonlyArray<string>} [knowledgeDomains]
   * @returns {string}
   * @throws {TypeError}
   */
  notesInput(
    state,
    player,
    notes,
    premise = ScribeAnalyzer.Settings.Nothing,
    secretPremise = ScribeAnalyzer.Settings.Nothing,
    knowledgeDomains = [],
  ) {
    const settings = ScribeAnalyzer.Settings;
    const text = notes.map((note) => note.text).join(settings.Newline);
    const lines = notes.map((note) => settings.NumberOpen + note.position + settings.NumberClose + note.text);
    const chosen = ScribeAnalyzer.select(state, text, player, settings.NoSceneBefore);
    const [named, ...known] = ScribeAnalyzer.opening(state, player, chosen, settings.NoLimit);
    return [
      named,
      ...ScribeAnalyzer.premised(premise, secretPremise),
      ...ScribeAnalyzer.knowledgeDomainsSection(knowledgeDomains),
      ...known,
      ScribeAnalyzer.section(settings.Headings.Notes, lines),
    ].join(settings.BlankLine);
  },
});
