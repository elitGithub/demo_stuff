import { TagReader } from '../engine/TagReader.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { EntryKind } from '../store/enums/EntryKind.mjs';
import { EntryState } from '../store/enums/EntryState.mjs';
import { ProposalAction } from '../store/enums/ProposalAction.mjs';
import { BrainRoundRequest } from './BrainRoundRequest.mjs';

export class BrainRoundAnswer {
  static #EmptyText = '';

  /**
   * @param {string} first
   * @param {string} second
   * @returns {boolean}
   */
  static #sameText(first, second) {
    return first.trim().toLowerCase() === second.trim().toLowerCase();
  }

  /**
   * @param {string | null} first
   * @param {string | null} second
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #sameAbout(first, second) {
    const firstNormalised = first === null ? null : ScribeText.normaliseName(first);
    const secondNormalised = second === null ? null : ScribeText.normaliseName(second);
    return firstNormalised === secondNormalised;
  }

  /**
   * @param {string} action
   * @param {{id: string, kind: string, aboutName: string | null}} target
   * @param {string | null} text
   * @returns {Readonly<{action: string, entryId: string, kind: string, aboutName: string | null, field: null, text: string | null}>}
   */
  static #targetProposal(action, target, text) {
    return Object.freeze({
      action,
      entryId: target.id,
      kind: target.kind,
      aboutName: target.aboutName,
      field: null,
      text,
    });
  }

  /**
   * @param {{text: string, aliases: Map<string, string>, entries: ReadonlyArray<{id: string, kind: string, aboutName: string | null, aboutCharacterId: string | null, text: string, state: string}>, draft: boolean, cast: ReadonlyArray<{id: string, name: string, slug: string, aliases: ReadonlyArray<string>, archived: boolean}>}} options
   * @returns {Readonly<{proposals: ReadonlyArray<Readonly<{action: string, entryId: string | null, kind: string | null, aboutName: string | null, field: string | null, text: string | null}>>, droppedTags: number, none: boolean}>}
   * @throws {TypeError | RangeError}
   */
  static read({ text, aliases, entries, draft, cast }) {
    const request = BrainRoundRequest.Settings;
    const rules = CardEntryRules.Settings;
    let droppedTags = 0;
    const current = entries.filter((entry) => entry.state === EntryState.Current);
    const entryById = new Map(current.map((entry) => [entry.id, entry]));
    const linkable = cast.filter((member) => !member.archived);

    const retires = new Map();
    for (const tag of TagReader.read(text, request.AnswerTag.Retire)) {
      const target = entryById.get(aliases.get(tag.attributes[request.Attr.Id]));
      if (target !== undefined && !retires.has(target.id)) {
        retires.set(target.id, BrainRoundAnswer.#targetProposal(ProposalAction.Retire, target, null));
      } else {
        droppedTags += 1;
      }
    }

    const replaces = new Map();
    for (const tag of TagReader.read(text, request.AnswerTag.Replace)) {
      const target = entryById.get(aliases.get(tag.attributes[request.Attr.Id]));
      if (
        target !== undefined
        && !retires.has(target.id)
        && !replaces.has(target.id)
        && CardEntryRules.findLineProblem(tag.body, rules.TextField, rules.MaxTextLength) === null
        && !BrainRoundAnswer.#sameText(tag.body, target.text)
      ) {
        replaces.set(target.id, BrainRoundAnswer.#targetProposal(ProposalAction.Replace, target, tag.body.trim()));
      } else {
        droppedTags += 1;
      }
    }

    const adds = [];
    const changes = new Map();
    const keptSlots = [];
    for (const tag of TagReader.read(text, request.AnswerTag.Add)) {
      const kind = tag.attributes[request.Attr.Kind];
      const about = tag.attributes[request.Attr.About];
      const isRelationship = kind === EntryKind.Relationship;
      const isKnowledge = kind === EntryKind.Knowledge;
      const trimmedKnowledgeAbout = isKnowledge && typeof about === rules.StringType
        ? about.trim()
        : BrainRoundAnswer.#EmptyText;
      const knowledgeAboutValid = !isKnowledge
        || about === undefined
        || trimmedKnowledgeAbout.length === rules.ZeroLength
        || CardEntryRules.findAboutProblem(about) === null;
      const isReadable = rules.RoundKinds.includes(kind)
        && CardEntryRules.findLineProblem(tag.body, rules.TextField, rules.MaxTextLength) === null
        && (!isRelationship || (about !== undefined && CardEntryRules.findAboutProblem(about) === null))
        && knowledgeAboutValid;
      if (!isReadable) {
        droppedTags += 1;
        continue;
      }
      const addText = tag.body.trim();
      let person = null;
      let aboutName = null;
      if (isRelationship) {
        aboutName = about.trim();
        const linked = CardEntryRules.findLinked(linkable, aboutName);
        person = { aboutName, aboutCharacterId: linked === null ? null : linked.id, linked };
      } else if (isKnowledge && trimmedKnowledgeAbout.length > rules.ZeroLength) {
        aboutName = trimmedKnowledgeAbout;
      }
      const target = current.find((entry) => entry.kind === kind && (kind === EntryKind.Status
        || (isRelationship && CardEntryRules.samePerson(person, {
          aboutName: entry.aboutName,
          aboutCharacterId: entry.aboutCharacterId,
          linked: cast.find((member) => member.id === entry.aboutCharacterId) ?? null,
        }))));
      if (target !== undefined) {
        if (
          !retires.has(target.id)
          && !replaces.has(target.id)
          && !changes.has(target.id)
          && !BrainRoundAnswer.#sameText(addText, target.text)
        ) {
          changes.set(target.id, BrainRoundAnswer.#targetProposal(ProposalAction.Replace, target, addText));
        } else {
          droppedTags += 1;
        }
        continue;
      }
      const slotTaken = rules.SingleSlotKinds.includes(kind) && keptSlots.some((slot) => slot.kind === kind
        && (person === null || CardEntryRules.samePerson(person, slot.person)));
      const isRepeat = !isRelationship
        && (
          current.some((entry) => entry.kind === kind
            && BrainRoundAnswer.#sameAbout(entry.aboutName, aboutName)
            && BrainRoundAnswer.#sameText(entry.text, addText))
          || adds.some((added) => added.kind === kind
            && BrainRoundAnswer.#sameAbout(added.aboutName, aboutName)
            && BrainRoundAnswer.#sameText(added.text, addText))
        );
      if (slotTaken || isRepeat) {
        droppedTags += 1;
        continue;
      }
      keptSlots.push({ kind, person });
      adds.push(Object.freeze({
        action: ProposalAction.Add,
        entryId: null,
        kind,
        aboutName,
        field: null,
        text: addText,
      }));
    }

    const fields = new Map();
    if (draft) {
      for (const tag of TagReader.read(text, request.AnswerTag.Field)) {
        const fieldName = tag.attributes[request.Attr.Name];
        const fieldText = tag.body.trim();
        if (request.DraftFields.includes(fieldName) && !fields.has(fieldName) && fieldText.length > 0) {
          fields.set(fieldName, Object.freeze({
            action: ProposalAction.Field,
            entryId: null,
            kind: null,
            aboutName: null,
            field: fieldName,
            text: fieldText,
          }));
        } else {
          droppedTags += 1;
        }
      }
    }

    const none = TagReader.read(text, request.AnswerTag.None).length > 0;
    return Object.freeze({
      proposals: Object.freeze([
        ...adds,
        ...replaces.values(),
        ...changes.values(),
        ...retires.values(),
        ...fields.values(),
      ]),
      droppedTags,
      none,
    });
  }

  static {
    Object.freeze(this);
  }
}
