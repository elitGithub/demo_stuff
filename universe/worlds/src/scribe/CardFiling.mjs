import { CharacterCard } from '../store/CharacterCard.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeLogCore } from './ScribeLogCore.mjs';
import { ScribeReplay } from './ScribeReplay.mjs';

export class CardFiling {
  static Separator = '; ';
  static CardPosition = 0;

  static Slots = Object.freeze([
    Object.freeze({
      key: CharacterCard.Field.Age,
      category: ScribeCategory.Names.Age,
      kind: ScribeCategory.Kind.Fixed,
      hidden: false,
      fields: Object.freeze([CharacterCard.Field.Age]),
    }),
    Object.freeze({
      key: CharacterCard.Field.Hair,
      category: ScribeCategory.Names.Hair,
      kind: ScribeCategory.Kind.Fixed,
      hidden: false,
      fields: Object.freeze([CharacterCard.Field.Hair]),
    }),
    Object.freeze({
      key: CharacterCard.Field.Eyes,
      category: ScribeCategory.Names.Eyes,
      kind: ScribeCategory.Kind.Fixed,
      hidden: false,
      fields: Object.freeze([CharacterCard.Field.Eyes]),
    }),
    Object.freeze({
      key: ScribeCategory.Names.Build,
      category: ScribeCategory.Names.Build,
      kind: ScribeCategory.Kind.Fixed,
      hidden: false,
      fields: Object.freeze([CharacterCard.Field.Height, CharacterCard.Field.Body]),
    }),
    Object.freeze({
      key: CharacterCard.Field.Face,
      category: ScribeCategory.Names.Appearance,
      kind: ScribeCategory.Kind.List,
      hidden: false,
      fields: Object.freeze([CharacterCard.Field.Face]),
    }),
    Object.freeze({
      key: CharacterCard.Field.Features,
      category: ScribeCategory.Names.Feature,
      kind: ScribeCategory.Kind.List,
      hidden: false,
      fields: Object.freeze([CharacterCard.Field.Features]),
    }),
    Object.freeze({
      key: CharacterCard.Field.HiddenFeatures,
      category: ScribeCategory.Names.Feature,
      kind: ScribeCategory.Kind.List,
      hidden: true,
      fields: Object.freeze([CharacterCard.Field.HiddenFeatures]),
    }),
  ]);

  static ListFields = Object.freeze(
    CardFiling.Slots.filter((slot) => slot.kind === ScribeCategory.Kind.List).map((slot) => slot.key),
  );

  /**
   * @param {readonly string[]} first
   * @param {readonly string[]} second
   * @returns {boolean}
   */
  static sameStringList(first, second) {
    return first.length === second.length && first.every((entry) => second.includes(entry));
  }

  /**
   * @param {CharacterCard} before
   * @param {CharacterCard} after
   * @returns {readonly string[]}
   */
  static changedFields(before, after) {
    return Object.freeze(
      CharacterCard.AppearanceFields.filter((field) => {
        if (before[field].trim() !== after[field].trim()) {
          return true;
        }
        if (field === CharacterCard.Field.HiddenFeatures && after[field].trim().length > 0) {
          return !CardFiling.sameStringList(before.hiddenFeaturesKnownBy, after.hiddenFeaturesKnownBy);
        }
        return false;
      }),
    );
  }

  /**
   * @param {Readonly<{fields: readonly string[]}>} slot
   * @param {CharacterCard} card
   * @returns {string}
   */
  static text(slot, card) {
    const parts = slot.fields.map((field) => card[field].trim()).filter((part) => part.length > 0);
    const worded = parts.filter((part) => part !== CharacterCard.Unknown);
    return parts.length > 0 && worded.length === 0 ? CharacterCard.Unknown : worded.join(CardFiling.Separator);
  }

  /**
   * @param {{state: object, subjectId: string, before: CharacterCard, after: CharacterCard, hiddenFeaturesAudience?: readonly string[] | null}} options
   * @returns {readonly Readonly<{field: string, operation: Readonly<{type: string, fact?: string, exact?: boolean, subject?: string, category?: string, target?: null, text?: string, hidden?: boolean, audience?: readonly string[], cite?: null, position?: number, decided?: boolean}>}>[]}
   * @throws {TypeError}
   */
  static operations({ state, subjectId, before, after, hiddenFeaturesAudience = null }) {
    const changed = CardFiling.changedFields(before, after);
    const owner = ScribeKnowledge.survivor(state, subjectId);
    const resolvedHiddenAudience = [];
    if (Array.isArray(hiddenFeaturesAudience) && hiddenFeaturesAudience.length > 0) {
      for (const candidateId of hiddenFeaturesAudience) {
        if (typeof candidateId === 'string' && candidateId.trim().length > 0) {
          const survivorId = ScribeKnowledge.survivor(state, candidateId.trim());
          if (!resolvedHiddenAudience.includes(survivorId)) {
            resolvedHiddenAudience.push(survivorId);
          }
        }
      }
    }
    const steps = [];
    for (const slot of CardFiling.Slots) {
      if (!slot.fields.some((field) => changed.includes(field))) {
        continue;
      }
      const text = CardFiling.text(slot, after);
      const replaced = new Set();
      if (slot.kind === ScribeCategory.Kind.List) {
        const chain = [];
        let link = state.facts.find((fact) => fact.id === before.filedFactIds[slot.key]);
        while (link !== undefined) {
          chain.push(link);
          const successor = link.replacedBy;
          link = state.facts.find((fact) => fact.id === successor);
        }
        const removable =
          chain.length > 0 &&
          ScribeReplay.live(chain.at(-1)) &&
          chain.every((fact) => fact.subject === owner && fact.category === slot.category);
        if (removable) {
          for (const fact of chain) {
            replaced.add(fact.id);
            if (fact.status !== ScribeReplay.Status.Removed) {
              steps.push(
                Object.freeze({
                  field: slot.key,
                  operation: Object.freeze({
                    type: ScribeLogCore.Ruling.RemoveFact,
                    fact: fact.id,
                    exact: true,
                  }),
                }),
              );
            }
          }
        }
        const duplicated = state.facts.some((fact) => {
          const sameVisibility =
            slot.category !== ScribeCategory.Names.Feature ||
            (fact.hidden && fact.widened !== ScribeLogCore.Settings.Everyone) === slot.hidden;
          return (
            fact.subject === owner &&
            fact.category === slot.category &&
            sameVisibility &&
            ScribeReplay.live(fact) &&
            !replaced.has(fact.id) &&
            ScribeCategory.value(fact) === ScribeCategory.value({ text })
          );
        });
        if (duplicated) {
          continue;
        }
      }
      if (text.length === 0) {
        continue;
      }
      const audience =
        slot.key === CharacterCard.Field.HiddenFeatures && resolvedHiddenAudience.length > 0
          ? Object.freeze([...new Set([owner, ...resolvedHiddenAudience])])
          : null;
      steps.push(
        Object.freeze({
          field: slot.key,
          operation: Object.freeze({
            type: ScribeLogCore.Ruling.AddFact,
            subject: subjectId,
            category: slot.category,
            target: null,
            text,
            hidden: slot.hidden,
            cite: null,
            position: CardFiling.CardPosition,
            ...(audience !== null ? { audience } : {}),
            ...(slot.kind === ScribeCategory.Kind.Fixed ? { decided: true } : {}),
          }),
        }),
      );
    }
    return Object.freeze(steps);
  }
}
