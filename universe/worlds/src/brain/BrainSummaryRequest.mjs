import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { TagReader } from '../engine/TagReader.mjs';
import { CardEntryRules } from '../store/CardEntryRules.mjs';

export const BrainSummaryRequest = Object.freeze({
  Settings: Object.freeze({
    Count: Object.freeze({ None: 0 }),
    Index: Object.freeze({ First: 0 }),
    SentenceSegmenter: new Intl.Segmenter('en', { granularity: 'sentence' }),
    Tag: Object.freeze({ Summary: 'summary', Turns: 'turns' }),
    AnswerRule: 'Answer only with: <summary>one line per sentence</summary>',
    RoleSystem: 'system',
    RoleUser: 'user',
    LineSeparator: '\n',
    LineBreakPattern: /\r?\n/u,
    /**
     * @param {string} name
     * @returns {string}
     */
    instruction(name) {
      return `You are a scribe. Write what happened in these turns as ${name} witnessed them, in at most five lines of one sentence each: what was done, said, decided, promised or changed between people. Past tense, facts only, no interpretation, nothing that is not in the turns.`;
    },
  }),

  /**
   * @param {{name: string, turnsText: string, nonExplicitRetry?: boolean}} options
   * @returns {readonly [Readonly<{role: string, content: string}>, Readonly<{role: string, content: string}>]}
   * @throws {TypeError}
   */
  buildMessages({ name, turnsText, nonExplicitRetry = false }) {
    const settings = BrainSummaryRequest.Settings;
    const turnsTag = settings.Tag.Turns;
    return Object.freeze([
      Object.freeze({
        role: settings.RoleSystem,
        content: [
          settings.instruction(name),
          ...ContentGuidance.logicLines({ nonExplicitRetry }),
          settings.AnswerRule,
        ].join(settings.LineSeparator),
      }),
      Object.freeze({
        role: settings.RoleUser,
        content: `<${turnsTag}>` + settings.LineSeparator + turnsText + settings.LineSeparator + `</${turnsTag}>`,
      }),
    ]);
  },

  /**
   * @param {string} text
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  read(text) {
    const settings = BrainSummaryRequest.Settings;
    const tags = TagReader.read(text, settings.Tag.Summary);
    const source = tags.length > settings.Count.None ? tags[settings.Index.First].body : text;
    const trimmedSource = source.trim();
    if (trimmedSource.length === settings.Count.None) {
      return Object.freeze([]);
    }
    const rawLines = settings.LineBreakPattern.test(trimmedSource)
      ? trimmedSource.split(settings.LineBreakPattern)
      : Array.from(settings.SentenceSegmenter.segment(trimmedSource), (part) => part.segment);
    const lines = rawLines
      .map((line) => line.trim())
      .filter((line) => line.length > settings.Count.None)
      .filter((line) => CardEntryRules.findLineProblem(line, CardEntryRules.Settings.TextField) === null);
    return Object.freeze(lines);
  },
});
