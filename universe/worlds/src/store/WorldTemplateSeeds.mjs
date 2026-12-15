import fs from 'node:fs';
import path from 'node:path';
import { PlainObjectCheck } from './PlainObjectCheck.mjs';
import { RuleDefaults } from './RuleDefaults.mjs';
import { WorldTemplate } from './WorldTemplate.mjs';

export class WorldTemplateSeeds {
  static Settings = Object.freeze({
    DefaultFileName: 'world-template-seeds.json',
    Encoding: 'utf8',
    Zero: 0,
    StringType: 'string',
    AllowedOptionsKeys: Object.freeze(['ruleDefaults', 'seedsPath']),
    OptionsLabel: 'WorldTemplateSeeds.load options',
    Messages: Object.freeze({
      SeedsPathType: 'seedsPath must be a string.',
      SeedsPathEmpty: 'seedsPath must not be empty.',
      RootArray: 'World template seeds file must be a non-empty JSON array.',
      MissingBuiltinKey: 'Every starter world template must specify a non-empty builtinKey.',
      DuplicateBuiltinKey: 'World template seeds file repeats builtinKey: ',
      UnresolvedSeedPrefix: 'Starter world template failed resolution check (',
      UnresolvedSeedSuffix: ').',
    }),
  });

  /**
   * @param {{ruleDefaults?: RuleDefaults | null, seedsPath?: string}} [options]
   * @returns {ReadonlyArray<Readonly<Record<string, unknown>>>}
   * @throws {TypeError | RangeError | SyntaxError | Error}
   */
  static load(options = {}) {
    const settings = WorldTemplateSeeds.Settings;
    const messages = settings.Messages;

    PlainObjectCheck.assert(options, settings.OptionsLabel, settings.AllowedOptionsKeys);

    const {
      ruleDefaults = null,
      seedsPath = path.resolve(import.meta.dirname, settings.DefaultFileName),
    } = options;
    if (typeof seedsPath !== settings.StringType) {
      throw new TypeError(messages.SeedsPathType);
    }
    if (seedsPath.trim().length === settings.Zero) {
      throw new RangeError(messages.SeedsPathEmpty);
    }

    const parsed = JSON.parse(fs.readFileSync(seedsPath, settings.Encoding));
    if (!Array.isArray(parsed) || parsed.length === settings.Zero) {
      throw new RangeError(messages.RootArray);
    }

    const effectiveRuleDefaults = ruleDefaults ?? new RuleDefaults();
    const seenKeys = new Set();
    const validatedSeeds = [];

    for (const rawSeed of parsed) {
      const validated = WorldTemplate.validateInput(rawSeed, {
        ruleDefaults: effectiveRuleDefaults,
        partial: false,
      });
      if (validated.builtinKey === null) {
        throw new RangeError(messages.MissingBuiltinKey);
      }
      if (seenKeys.has(validated.builtinKey)) {
        throw new RangeError(`${messages.DuplicateBuiltinKey}${validated.builtinKey}`);
      }
      seenKeys.add(validated.builtinKey);

      const resolved = WorldTemplate.resolve(validated, {
        selectedEntryIds: validated.entries.map((entry) => entry.id),
      });
      if (resolved.warnings.length > settings.Zero || resolved.errors.length > settings.Zero) {
        throw new RangeError(
          `${messages.UnresolvedSeedPrefix}${validated.builtinKey}${messages.UnresolvedSeedSuffix}`,
        );
      }
      validatedSeeds.push(validated);
    }

    return Object.freeze(validatedSeeds);
  }
}
