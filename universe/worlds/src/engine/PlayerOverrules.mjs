import { ScribeCategory } from '../scribe/ScribeCategory.mjs';
import { ScribeKnowledge } from '../scribe/ScribeKnowledge.mjs';
import { ScribeReplay } from '../scribe/ScribeReplay.mjs';
import { RuleLines } from './RuleLines.mjs';
import { TagBlock } from './TagBlock.mjs';

export class PlayerOverrules {
  static Settings = Object.freeze({
    Prefix: 'Player overrule:',
    BlockTag: 'player_overrules',
  });

  static ScribeInstruction = `makes something true that contradicts the CAMPAIGN PREMISE, file it as a rule fact on the world subject, with a statement that starts "${PlayerOverrules.Settings.Prefix}" and says what is now true. A player correction of an earlier story fact is not an overrule.`;

  /**
   * @param {?object} state
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static lines(state) {
    if (state === null) {
      return TagBlock.Settings.NoLines;
    }
    const prefix = PlayerOverrules.Settings.Prefix.toLowerCase();
    const kinds = new Map(state.subjects.map((subject) => [subject.id, subject.kind]));
    const kept = state.facts.filter(
      (fact) =>
        fact.status === ScribeReplay.Status.InForce &&
        !fact.hidden &&
        fact.category === ScribeCategory.Names.Rule &&
        kinds.get(ScribeKnowledge.survivor(state, fact.subject)) === ScribeCategory.SubjectKinds.World &&
        fact.text.toLowerCase().startsWith(prefix),
    );

    return Object.freeze(
      kept.toSorted((first, second) => first.position - second.position).map((fact) => `${RuleLines.Settings.LinePrefix}${fact.text}`),
    );
  }

  static {
    Object.freeze(this);
  }
}
