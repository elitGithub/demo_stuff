import { CampaignLines } from '../engine/CampaignLines.mjs';
import { CharacterBrain } from '../engine/CharacterBrain.mjs';
import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { TagBlock } from '../engine/TagBlock.mjs';
import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { EntryKind } from '../store/enums/EntryKind.mjs';
import { EntryState } from '../store/enums/EntryState.mjs';
import { RelationshipFacetKind } from '../store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from '../store/enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from '../store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../store/enums/RelationshipMilestoneWeight.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';

export class BrainRoundRequest {
  static #Tag = Object.freeze({
    Campaign: CharacterBrain.Settings.Tag.Campaign,
    Identity: CharacterBrain.Settings.Tag.Identity,
    AuthorIntent: 'author_intent',
    Lorebook: CharacterBrain.Settings.Tag.Lorebook,
    Relationships: 'relationships',
    Rules: CharacterBrain.Settings.Tag.Rules,
    StoryState: CharacterBrain.Settings.Tag.StoryState,
    Earlier: 'earlier',
    Witnessed: 'witnessed',
  });

  static #AnswerTag = Object.freeze({
    Add: 'add',
    Replace: 'replace',
    Retire: 'retire',
    None: 'none',
    Field: 'field',
    RelRoot: 'rel_root',
    RelFacet: 'rel_facet',
    RelFacetUpdate: 'rel_facet_update',
    RelFacetFade: 'rel_facet_fade',
    RelMilestone: 'rel_milestone',
  });

  static #Attr = Object.freeze({
    Kind: 'kind',
    About: 'about',
    Id: 'id',
    Name: 'name',
    To: 'to',
    Temperature: 'temperature',
    Visibility: 'visibility',
    Strength: 'strength',
    Weight: 'weight',
    Facet: 'facet',
    Turn: 'turn',
  });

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
    Zero: 0,
    One: 1,
    MaxNotableMilestonesPerPair: 5,
    StringType: 'string',
    EmptyText: '',
    NoneText: '(none)',
    ChildIndent: '  ',
    RelationArrow: ' -> ',
    BondJoiner: ' | bond: ',
    NowJoiner: ' | now: ',
    BracketOpen: ' [',
    BracketClose: ']',
    ColonSpace: ': ',
    CommaSpace: ', ',
    PinnedTag: 'pinned',
    TurnPrefix: 'turn #',
    FacetPrefix: 'facet ',
    AliasPrefix: 'e',
    RoleSystem: 'system',
    RoleUser: 'user',
    LineSeparator: '\n',
    SectionSeparator: '\n\n',
    Space: ' ',
    BlockList: new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' }),
    Messages: Object.freeze({
      RelationshipsArray: 'relationships must be an array.',
    }),
    Rule: Object.freeze({
      NonObservationBoundary:
        'Never record beliefs, knowledge, or relationship shifts from events framed as unseen, silent, private, or unshared unless plainly witnessed or told in <witnessed>.',
      AntiStaleWant:
        'Confirm any want has not been completed or superseded in <story_state> or <witnessed>; retire completed or superseded wants instead of repeating them.',
      RelationshipContinuity:
        'Track interpersonal feelings in <relationships> using <rel_root>, <rel_facet>, <rel_facet_update>, <rel_facet_fade>, and <rel_milestone>. Never modify [pinned] roots or [pinned] facets. Never overwrite bond with one scene\'s mood; put short-term scene carryover in temperature (bond may be omitted when updating temperature or visibility on an existing root). Evolve facets in small steps; default visibility="hidden" for private feelings unless openly expressed or shared. Prefer <rel_facet_update> or <rel_facet_fade> over adding a new <rel_facet> whenever an existing facet already covers the same feeling or tension; aim to keep at most 4 active facets per relationship by updating or fading older facets rather than stacking near-duplicates.',
      OnlyChanges: 'Propose only what changed. Most rounds change a few entries. No change is a valid answer.',
      NoRestate: `Never restate <${BrainRoundRequest.#Tag.Identity}>.`,
      NoCoreChange: 'Never propose a change to name, appearance or way of speaking.',
      NoCoreChangeDraft: 'Never propose a change to name or appearance.',
      AnswerShape: 'Answer only with these tags, attribute values in double quotes:',
      AddShape: `<${BrainRoundRequest.#AnswerTag.Add} ${BrainRoundRequest.#Attr.Kind}="${CardEntryRules.Settings.RoundKinds.join(BrainRoundRequest.#ChoiceSeparator)}" ${BrainRoundRequest.#Attr.About}="{optional topic or person for knowledge; omit it for trait and want}">text</${BrainRoundRequest.#AnswerTag.Add}>`,
      ReplaceShape: `<${BrainRoundRequest.#AnswerTag.Replace} ${BrainRoundRequest.#Attr.Id}="e2">new text</${BrainRoundRequest.#AnswerTag.Replace}>`,
      RetireShape: `<${BrainRoundRequest.#AnswerTag.Retire} ${BrainRoundRequest.#Attr.Id}="e3"/>`,
      RelRootShape: `<${BrainRoundRequest.#AnswerTag.RelRoot} ${BrainRoundRequest.#Attr.To}="Name" ${BrainRoundRequest.#Attr.Temperature}="..." ${BrainRoundRequest.#Attr.Visibility}="${WorldStateVisibility.AllValues.join(BrainRoundRequest.#ChoiceSeparator)}">bond</${BrainRoundRequest.#AnswerTag.RelRoot}>`,
      RelFacetShape: `<${BrainRoundRequest.#AnswerTag.RelFacet} ${BrainRoundRequest.#Attr.To}="Name" ${BrainRoundRequest.#Attr.Kind}="${RelationshipFacetKind.AllValues.join(BrainRoundRequest.#ChoiceSeparator)}" ${BrainRoundRequest.#Attr.Strength}="${RelationshipFacetStrength.AllValues.join(BrainRoundRequest.#ChoiceSeparator)}" ${BrainRoundRequest.#Attr.Visibility}="${WorldStateVisibility.AllValues.join(BrainRoundRequest.#ChoiceSeparator)}">text</${BrainRoundRequest.#AnswerTag.RelFacet}>`,
      RelFacetUpdateShape: `<${BrainRoundRequest.#AnswerTag.RelFacetUpdate} ${BrainRoundRequest.#Attr.Id}="RF1" ${BrainRoundRequest.#Attr.Strength}="${RelationshipFacetStrength.AllValues.join(BrainRoundRequest.#ChoiceSeparator)}" ${BrainRoundRequest.#Attr.Visibility}="${WorldStateVisibility.AllValues.join(BrainRoundRequest.#ChoiceSeparator)}" ${BrainRoundRequest.#Attr.Kind}="${RelationshipFacetKind.AllValues.join(BrainRoundRequest.#ChoiceSeparator)}">text</${BrainRoundRequest.#AnswerTag.RelFacetUpdate}>`,
      RelFacetFadeShape: `<${BrainRoundRequest.#AnswerTag.RelFacetFade} ${BrainRoundRequest.#Attr.Id}="RF1"/>`,
      RelMilestoneShape: `<${BrainRoundRequest.#AnswerTag.RelMilestone} ${BrainRoundRequest.#Attr.To}="Name" ${BrainRoundRequest.#Attr.Weight}="${RelationshipMilestoneWeight.AllValues.join(BrainRoundRequest.#ChoiceSeparator)}" ${BrainRoundRequest.#Attr.Facet}="RF1" ${BrainRoundRequest.#Attr.Turn}="12" ${BrainRoundRequest.#Attr.Visibility}="${WorldStateVisibility.AllValues.join(BrainRoundRequest.#ChoiceSeparator)}">summary</${BrainRoundRequest.#AnswerTag.RelMilestone}>`,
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
   * @param {{campaign: {premise: string, styleNotes: string}, character: {name: string}, card: import('../store/CharacterCard.mjs').CharacterCard, entries: ReadonlyArray<{id: string, kind: string, aboutName: string | null, text: string, state: string}>, relationships?: ReadonlyArray<object>, draft: boolean, storyState: string, earlier: ReadonlyArray<{fromSeq: number, toSeq: number, text: string, revised: boolean}>, witnessed: string, nonExplicitRetry?: boolean}} options
   * @returns {Readonly<{messages: readonly [Readonly<{role: string, content: string}>, Readonly<{role: string, content: string}>], aliases: Map<string, string>}>}
   * @throws {TypeError | RangeError}
   */
  static buildMessages({
    campaign,
    character,
    card,
    entries,
    relationships = [],
    draft,
    storyState,
    earlier,
    witnessed,
    nonExplicitRetry = false,
  }) {
    const settings = BrainRoundRequest.Settings;
    const rule = settings.Rule;
    if (!Array.isArray(relationships)) {
      throw new TypeError(settings.Messages.RelationshipsArray);
    }
    const name = character.name;

    const campaignLines = CampaignLines.of(campaign);

    const identityBlock = CharacterBrain.identityBlock(card);

    const intentLines = entries
      .filter((entry) => entry.kind === EntryKind.Direction && entry.state === EntryState.Current)
      .map((entry) => entry.text);

    const offered = CardEntryRules.requestEntries(entries);
    const aliases = new Map();
    const lorebookLines = [];
    for (const [index, entry] of offered.entries()) {
      const alias = `${settings.AliasPrefix}${index + settings.One}`;
      aliases.set(alias, entry.id);
      lorebookLines.push(settings.aliasLine(alias, CardEntryRules.requestLine(entry)));
    }

    const relationshipLines = [];
    if (relationships.length === settings.Zero) {
      relationshipLines.push(settings.NoneText);
    } else {
      for (const relationship of relationships) {
        const trimmedTemp = typeof relationship.temperature === settings.StringType
          ? relationship.temperature.trim()
          : settings.EmptyText;
        const tempSegment = trimmedTemp.length > settings.Zero
          ? `${settings.NowJoiner}${trimmedTemp}`
          : settings.EmptyText;
        const pinnedSegment = relationship.pinned === true
          ? `${settings.BracketOpen}${settings.PinnedTag}${settings.BracketClose}`
          : settings.EmptyText;
        relationshipLines.push(
          `${relationship.code}${settings.RelationArrow}${relationship.toLabel}${settings.BondJoiner}${relationship.bond}${tempSegment}${settings.BracketOpen}${relationship.visibility}${settings.BracketClose}${pinnedSegment}`,
        );
        const rawFacets = Array.isArray(relationship.facets) ? relationship.facets : [];
        const facetCodeById = new Map();
        for (const facet of rawFacets) {
          if (typeof facet.id === settings.StringType && typeof facet.code === settings.StringType) {
            facetCodeById.set(facet.id, facet.code);
          }
          if (facet.status !== RelationshipFacetStatus.Active) {
            continue;
          }
          const facetMeta = [facet.kind, facet.strength, facet.visibility];
          if (facet.pinned === true) {
            facetMeta.push(settings.PinnedTag);
          }
          relationshipLines.push(
            `${settings.ChildIndent}${facet.code}${settings.BracketOpen}${facetMeta.join(settings.CommaSpace)}${settings.BracketClose}${settings.ColonSpace}${facet.text}`,
          );
        }
        const rawMilestones = Array.isArray(relationship.milestones) ? relationship.milestones : [];
        const selectedMilestones = WorldStateEntityResolver.selectMilestonesForPrompt(
          rawMilestones,
          settings.MaxNotableMilestonesPerPair,
        );
        for (const milestone of selectedMilestones) {
          const milestoneMeta = [milestone.weight];
          if (Number.isInteger(milestone.turnSeq)) {
            milestoneMeta.push(`${settings.TurnPrefix}${milestone.turnSeq}`);
          }
          const linkedFacetCode = typeof milestone.facetId === settings.StringType
            ? facetCodeById.get(milestone.facetId)
            : undefined;
          if (linkedFacetCode !== undefined) {
            milestoneMeta.push(`${settings.FacetPrefix}${linkedFacetCode}`);
          }
          milestoneMeta.push(milestone.visibility);
          if (milestone.pinned === true) {
            milestoneMeta.push(settings.PinnedTag);
          }
          relationshipLines.push(
            `${settings.ChildIndent}${milestone.code}${settings.BracketOpen}${milestoneMeta.join(settings.CommaSpace)}${settings.BracketClose}${settings.ColonSpace}${milestone.summary}`,
          );
        }
      }
    }

    const earlierParts = earlier.map((summary) => (summary.revised
      ? settings.revisedPrefix(summary.fromSeq, summary.toSeq) + settings.LineSeparator + summary.text
      : summary.text));
    const hasRevised = earlier.some((summary) => summary.revised);

    const userSections = [];
    const sourceTags = [];
    if (storyState.length > settings.Zero) {
      userSections.push(storyState);
      sourceTags.push(settings.Tag.StoryState);
    }
    if (earlier.length > settings.Zero) {
      userSections.push(TagBlock.wrap(settings.Tag.Earlier, [earlierParts.join(settings.SectionSeparator)]));
      sourceTags.push(settings.Tag.Earlier);
    }
    if (witnessed.length > settings.Zero) {
      userSections.push(TagBlock.wrap(settings.Tag.Witnessed, [witnessed]));
      sourceTags.push(settings.Tag.Witnessed);
    }
    const blocks = settings.BlockList.format(sourceTags.map((tag) => `<${tag}>`));

    const coreRule = draft ? rule.NoCoreChangeDraft : rule.NoCoreChange;
    const rulesLines = [
      rule.sources(blocks),
      ...(hasRevised ? [rule.revised(name)] : []),
      ...(intentLines.length > settings.Zero ? [rule.authorIntent(name)] : []),
      ...(lorebookLines.length > settings.Zero ? [rule.smallSteps(name)] : []),
      rule.NonObservationBoundary,
      rule.AntiStaleWant,
      rule.RelationshipContinuity,
      rule.OnlyChanges,
      identityBlock !== null ? `${rule.NoRestate}${settings.Space}${coreRule}` : coreRule,
      rule.oneLine(name),
      rule.mayBeWrong(name),
      rule.AnswerShape,
      rule.AddShape,
      ...(lorebookLines.length > settings.Zero ? [rule.ReplaceShape, rule.RetireShape] : []),
      rule.RelRootShape,
      rule.RelFacetShape,
      rule.RelFacetUpdateShape,
      rule.RelFacetFadeShape,
      rule.RelMilestoneShape,
      rule.NoneShape,
      ...(draft ? [rule.draft(name, blocks), rule.FieldShape] : []),
      ...ContentGuidance.logicLines({ nonExplicitRetry }),
    ];

    const systemSections = [settings.intro(name)];
    systemSections.push(...TagBlock.wrapIfAny(settings.Tag.Campaign, campaignLines));
    if (identityBlock !== null) {
      systemSections.push(identityBlock);
    }
    if (intentLines.length > settings.Zero) {
      systemSections.push(TagBlock.wrap(settings.Tag.AuthorIntent, intentLines));
    }
    systemSections.push(...TagBlock.wrapIfAny(settings.Tag.Lorebook, lorebookLines));
    systemSections.push(TagBlock.wrap(settings.Tag.Relationships, relationshipLines));
    systemSections.push(TagBlock.wrap(settings.Tag.Rules, rulesLines));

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
