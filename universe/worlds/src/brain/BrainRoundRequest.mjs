import { CharacterBrain } from '../engine/CharacterBrain.mjs';
import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { EntryKind } from '../store/enums/EntryKind.mjs';
import { EntryState } from '../store/enums/EntryState.mjs';

export class BrainRoundRequest {
  static #Tag = Object.freeze({
    Campaign: CharacterBrain.Settings.Tag.Campaign,
    Identity: CharacterBrain.Settings.Tag.Identity,
    AuthorIntent: 'author_intent',
    Lorebook: CharacterBrain.Settings.Tag.Lorebook,
    Rules: CharacterBrain.Settings.Tag.Rules,
    StoryState: CharacterBrain.Settings.Tag.StoryState,
    Earlier: 'earlier',
    Witnessed: 'witnessed',
  });

  static #AnswerTag = Object.freeze({ Add: 'add', Replace: 'replace', Retire: 'retire', None: 'none', Field: 'field' });

  static #Attr = Object.freeze({ Kind: 'kind', About: 'about', Id: 'id', Name: 'name' });

  static #DraftFields = Object.freeze([
    'personalitySummary', 'traits', 'habits', 'behavior', 'likes', 'dislikes', 'sexualityOrientation',
    'sexualityKinks', 'sexualityLikes', 'sexualityDislikes', 'speakingStyle', 'speakingQuirks', 'scenario',
  ]);

  static #ChoiceSeparator = '|';

  static Settings = Object.freeze({
    Tag: BrainRoundRequest.#Tag,
    AnswerTag: BrainRoundRequest.#AnswerTag,
    Attr: BrainRoundRequest.#Attr,
    DraftFields: BrainRoundRequest.#DraftFields,
    ChoiceSeparator: BrainRoundRequest.#ChoiceSeparator,
    AliasPrefix: 'e',
    RoleSystem: 'system',
    RoleUser: 'user',
    LineSeparator: '\n',
    SectionSeparator: '\n\n',
    Space: ' ',
    BlockList: new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' }),
    Rule: Object.freeze({
      OnlyChanges: 'Propose only what changed. Most rounds change a few entries. No change is a valid answer.',
      NoRestate: `Never restate <${BrainRoundRequest.#Tag.Identity}>.`,
      NoCoreChange: 'Never propose a change to name, appearance or way of speaking.',
      NoCoreChangeDraft: 'Never propose a change to name or appearance.',
      AnswerShape: 'Answer only with these tags, attribute values in double quotes:',
      AddShape: `<${BrainRoundRequest.#AnswerTag.Add} ${BrainRoundRequest.#Attr.Kind}="${CardEntryRules.Settings.RoundKinds.join(BrainRoundRequest.#ChoiceSeparator)}" ${BrainRoundRequest.#Attr.About}="{person, for a relationship}">text</${BrainRoundRequest.#AnswerTag.Add}>`,
      ReplaceShape: `<${BrainRoundRequest.#AnswerTag.Replace} ${BrainRoundRequest.#Attr.Id}="e2">new text</${BrainRoundRequest.#AnswerTag.Replace}>`,
      RetireShape: `<${BrainRoundRequest.#AnswerTag.Retire} ${BrainRoundRequest.#Attr.Id}="e3"/>`,
      NoneShape: `<${BrainRoundRequest.#AnswerTag.None}/>`,
      FieldShape: `<${BrainRoundRequest.#AnswerTag.Field} ${BrainRoundRequest.#Attr.Name}="${BrainRoundRequest.#DraftFields.join(BrainRoundRequest.#ChoiceSeparator)}">text</${BrainRoundRequest.#AnswerTag.Field}>`,
      /**
       * @param {string} blocks
       * @returns {string}
       */
      sources(blocks) {
        return `Work only from ${blocks}. Never invent an event.`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      revised(name) {
        return `A summary marked Revised replaces what ${name} was told before about those turns. Reconsider what rests on it.`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      authorIntent(name) {
        return `<${BrainRoundRequest.#Tag.AuthorIntent}> is the author's plan for ${name}. Move toward it only as far as the witnessed events carry, and never propose anything it rules out. ${name} does not know it: never copy or restate it in anything you write.`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      smallSteps(name) {
        return `Change in small steps from where ${name} stands in <${BrainRoundRequest.#Tag.Lorebook}>. A feeling deepens, cools or shifts by one step; it never reverses unless the witnessed events plainly force it.`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      oneLine(name) {
        return `One entry is one short line of at most ${CardEntryRules.Settings.MaxTextLength} characters, written as ${name} sees it.`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      mayBeWrong(name) {
        return `${name} may be wrong: a belief is what ${name} thinks, not what is true.`;
      },
      /**
       * @param {string} name
       * @param {string} blocks
       * @returns {string}
       */
      draft(name, blocks) {
        return `${name}'s card is empty. Also draft it from ${blocks}:`;
      },
    }),
    /**
     * @param {string} name
     * @returns {string}
     */
    intro(name) {
      return `You keep the inner life of ${name}, a character in an ongoing adult fiction roleplay. You write no story text. From what ${name} lived through, you update what ${name} has come to feel, believe and want.`;
    },
    /**
     * @param {number} first
     * @param {number} last
     * @returns {string}
     */
    revisedPrefix(first, last) {
      return `Revised, turns ${first} to ${last}:`;
    },
    /**
     * @param {string} alias
     * @param {string} line
     * @returns {string}
     */
    aliasLine(alias, line) {
      return `[${alias}] ${line}`;
    },
  });

  /**
   * @param {string} tagName
   * @param {ReadonlyArray<string>} lines
   * @returns {string}
   */
  static #wrapTagBlock(tagName, lines) {
    const settings = BrainRoundRequest.Settings;
    return `<${tagName}>${settings.LineSeparator}${lines.join(settings.LineSeparator)}${settings.LineSeparator}</${tagName}>`;
  }

  /**
   * @param {{campaign: {premise: string, styleNotes: string}, character: {name: string}, card: import('../store/CharacterCard.mjs').CharacterCard, entries: ReadonlyArray<{id: string, kind: string, aboutName: string | null, text: string, state: string}>, draft: boolean, storyState: string, earlier: ReadonlyArray<{fromSeq: number, toSeq: number, text: string, revised: boolean}>, witnessed: string}} options
   * @returns {Readonly<{messages: readonly [Readonly<{role: string, content: string}>, Readonly<{role: string, content: string}>], aliases: Map<string, string>}>}
   * @throws {RangeError}
   */
  static buildMessages({ campaign, character, card, entries, draft, storyState, earlier, witnessed }) {
    const settings = BrainRoundRequest.Settings;
    const rule = settings.Rule;
    const name = character.name;

    const premise = campaign.premise.trim();
    const styleNotes = campaign.styleNotes.trim();
    const campaignLines = [];
    if (premise.length > 0) {
      campaignLines.push(`${CharacterBrain.Settings.Label.Premise}${CharacterBrain.Settings.ColonSeparator}${premise}`);
    }
    if (styleNotes.length > 0) {
      campaignLines.push(`${CharacterBrain.Settings.Label.Style}${CharacterBrain.Settings.ColonSeparator}${styleNotes}`);
    }

    const identityBlock = CharacterBrain.identityBlock(card);

    const intentLines = entries
      .filter((entry) => entry.kind === EntryKind.Direction && entry.state === EntryState.Current)
      .map((entry) => entry.text);

    const offered = CardEntryRules.requestEntries(entries);
    const aliases = new Map();
    const lorebookLines = [];
    for (const [index, entry] of offered.entries()) {
      const alias = `${settings.AliasPrefix}${index + 1}`;
      aliases.set(alias, entry.id);
      lorebookLines.push(settings.aliasLine(alias, CardEntryRules.requestLine(entry)));
    }

    const earlierParts = earlier.map((summary) => (summary.revised
      ? settings.revisedPrefix(summary.fromSeq, summary.toSeq) + settings.LineSeparator + summary.text
      : summary.text));
    const hasRevised = earlier.some((summary) => summary.revised);

    const userSections = [];
    const sourceTags = [];
    if (storyState.length > 0) {
      userSections.push(storyState);
      sourceTags.push(settings.Tag.StoryState);
    }
    if (earlier.length > 0) {
      userSections.push(BrainRoundRequest.#wrapTagBlock(settings.Tag.Earlier, [earlierParts.join(settings.SectionSeparator)]));
      sourceTags.push(settings.Tag.Earlier);
    }
    if (witnessed.length > 0) {
      userSections.push(BrainRoundRequest.#wrapTagBlock(settings.Tag.Witnessed, [witnessed]));
      sourceTags.push(settings.Tag.Witnessed);
    }
    const blocks = settings.BlockList.format(sourceTags.map((tag) => `<${tag}>`));

    const coreRule = draft ? rule.NoCoreChangeDraft : rule.NoCoreChange;
    const rulesLines = [
      rule.sources(blocks),
      ...(hasRevised ? [rule.revised(name)] : []),
      ...(intentLines.length > 0 ? [rule.authorIntent(name)] : []),
      ...(lorebookLines.length > 0 ? [rule.smallSteps(name)] : []),
      rule.OnlyChanges,
      identityBlock !== null ? `${rule.NoRestate}${settings.Space}${coreRule}` : coreRule,
      rule.oneLine(name),
      rule.mayBeWrong(name),
      rule.AnswerShape,
      rule.AddShape,
      ...(lorebookLines.length > 0 ? [rule.ReplaceShape, rule.RetireShape] : []),
      rule.NoneShape,
      ...(draft ? [rule.draft(name, blocks), rule.FieldShape] : []),
    ];

    const systemSections = [settings.intro(name)];
    if (campaignLines.length > 0) {
      systemSections.push(BrainRoundRequest.#wrapTagBlock(settings.Tag.Campaign, campaignLines));
    }
    if (identityBlock !== null) {
      systemSections.push(identityBlock);
    }
    if (intentLines.length > 0) {
      systemSections.push(BrainRoundRequest.#wrapTagBlock(settings.Tag.AuthorIntent, intentLines));
    }
    if (lorebookLines.length > 0) {
      systemSections.push(BrainRoundRequest.#wrapTagBlock(settings.Tag.Lorebook, lorebookLines));
    }
    systemSections.push(BrainRoundRequest.#wrapTagBlock(settings.Tag.Rules, rulesLines));

    return Object.freeze({
      messages: Object.freeze([
        Object.freeze({ role: settings.RoleSystem, content: systemSections.join(settings.SectionSeparator) }),
        Object.freeze({ role: settings.RoleUser, content: userSections.join(settings.SectionSeparator) }),
      ]),
      aliases,
    });
  }

  static {
    Object.freeze(this);
  }
}
