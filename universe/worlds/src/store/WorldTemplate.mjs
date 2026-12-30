import { randomUUID } from 'node:crypto';
import { EncounterConfig } from './EncounterConfig.mjs';
import { PlainObjectCheck } from './PlainObjectCheck.mjs';
import { RuleDefaults } from './RuleDefaults.mjs';
import { LoreCategory } from './enums/LoreCategory.mjs';
import { TemplateVariableType } from './enums/TemplateVariableType.mjs';

export class WorldTemplate {
  static Settings = Object.freeze({
    GlossaryForbiddenPattern: /[\p{Cc}\u2028\u2029<>]/u,
    GlossaryForbiddenGlobalPattern: /[\p{Cc}\u2028\u2029<>]/gu,
    MultilineForbiddenPattern: /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029<>]/u,
    CrLfPattern: /\r\n?/g,
    LineSeparator: '\n',
    EmptyText: '',
    Zero: 0,
    One: 1,
    MaxNameLength: 120,
    MaxDescriptionLength: 1000,
    MaxTags: 12,
    MaxTagLength: 40,
    MaxVariables: 30,
    MaxVariableLabelLength: 80,
    MaxVariableDefaultLength: 400,
    MaxVariableOptions: 20,
    MinSelectOptions: 2,
    MaxVariableOptionLength: 120,
    MaxVariableHelpLength: 200,
    VariableKeyPattern: /^[a-z][a-z0-9_]{0,39}$/,
    PlaceholderPattern: /\[\[([a-z][a-z0-9_]{0,39})\]\]/g,
    BuiltinKeyPattern: /^[a-z0-9][a-z0-9_-]{0,79}$/,
    MaxEntries: 80,
    MaxEntryIdLength: 80,
    MaxEntryTermLength: 120,
    MaxEntryAliases: 20,
    MaxEntryDefinitionLength: 4000,
    MaxEntryDeepNotesLength: 4000,
    MaxEntrySecretNotesLength: 2000,
    MaxKnowledgeDomains: 20,
    MaxKnowledgeDomainLength: 60,
    MaxEntryKnownBy: 50,
    MaxRuleToggles: 120,
    MaxWeightedEntries: EncounterConfig.Settings.MaxWeightedEntries,
    MaxEncounterLabelLength: EncounterConfig.Settings.MaxLabelLength,
    MinWeight: EncounterConfig.Settings.MinWeight,
    MaxWeight: EncounterConfig.Settings.MaxWeight,
    MaxRegionNotesLength: EncounterConfig.Settings.MaxRegionNotesLength,
    RegionNotesKey: 'regionNotes',
    StringType: 'string',
    BooleanType: 'boolean',
    AllowedInputKeys: Object.freeze([
      'builtinKey',
      'name',
      'description',
      'tags',
      'variables',
      'entries',
      'defaults',
    ]),
    AllowedPatchKeys: Object.freeze([
      'name',
      'description',
      'tags',
      'variables',
      'entries',
      'defaults',
    ]),
    AllowedVariableKeys: Object.freeze([
      'key',
      'label',
      'type',
      'defaultValue',
      'options',
      'helpText',
    ]),
    AllowedEntryKeys: Object.freeze([
      'id',
      'term',
      'aliases',
      'category',
      'definition',
      'deepNotes',
      'knowledgeDomains',
      'knownBy',
      'secretNotes',
      'alwaysActive',
      'defaultIncluded',
    ]),
    AllowedDefaultKeys: Object.freeze(['encounterDefaults', 'ruleToggles']),
    AllowedEncounterDefaultKeys: Object.freeze([
      'species',
      'genders',
      'ageBrackets',
      'stances',
      'regionNotes',
    ]),
    AllowedRuleToggleKeys: Object.freeze(['ruleId', 'enabled']),
    AllowedRuleTogglesOptionsKeys: Object.freeze(['ruleDefaults', 'fieldLabel']),
    AllowedValidateOptionsKeys: Object.freeze(['ruleDefaults', 'partial']),
    AllowedResolveOptionsKeys: Object.freeze(['variableValues', 'selectedEntryIds']),
    ArrayItemSuffix: '[]',
    ColonSpace: ': ',
    Fields: Object.freeze({
      Template: 'worldTemplate',
      ValidateOptions: 'validateInput options',
      RuleTogglesOptions: 'validateRuleToggles options',
      ResolveOptions: 'resolve options',
      VariableValues: 'variableValues',
      BuiltinKey: 'builtinKey',
      Name: 'name',
      Description: 'description',
      Tags: 'tags',
      Tag: 'tags[]',
      Variables: 'variables',
      Variable: 'variables[]',
      VariableKey: 'variables[].key',
      VariableLabel: 'variables[].label',
      VariableDefault: 'variables[].defaultValue',
      VariableOptions: 'variables[].options',
      VariableOption: 'variables[].options[]',
      VariableHelp: 'variables[].helpText',
      Entries: 'entries',
      Entry: 'entries[]',
      EntryId: 'entries[].id',
      EntryTerm: 'entries[].term',
      EntryAliases: 'entries[].aliases',
      EntryAlias: 'entries[].aliases[]',
      EntryDefinition: 'entries[].definition',
      EntryDeepNotes: 'entries[].deepNotes',
      EntryKnowledgeDomains: 'entries[].knowledgeDomains',
      EntryKnownBy: 'entries[].knownBy',
      EntrySecretNotes: 'entries[].secretNotes',
      Defaults: 'defaults',
      EncounterDefaults: 'defaults.encounterDefaults',
      RuleToggles: 'defaults.ruleToggles',
      Term: 'term',
      Aliases: 'aliases',
      Definition: 'definition',
      DeepNotes: 'deepNotes',
      SecretNotes: 'secretNotes',
      SelectedEntryIds: 'selectedEntryIds',
    }),
    Messages: Object.freeze({
      PartialNotBoolean: 'partial must be a boolean.',
      BuiltinKeyInvalid: 'builtinKey must be null or a valid lowercase identifier.',
      MustBeString: ' must be a string.',
      MustBeWellFormed: ' must be well-formed text.',
      ForbiddenSingleLine: ' must not contain <, >, or control characters.',
      ForbiddenMultiline: ' must not contain <, >, or forbidden control characters.',
      LengthRangePrefix: ' must be ',
      LengthRangeMid: ' to ',
      LengthRangeSuffix: ' characters.',
      TagsArray: 'tags must be an array.',
      TagsMaxPrefix: 'tags must contain at most ',
      ItemsSuffix: ' items.',
      VariablesArray: 'variables must be an array.',
      VariablesMaxPrefix: 'variables must contain at most ',
      VariableKeyInvalid: 'variables[].key must match /^[a-z][a-z0-9_]{0,39}$/.',
      VariableKeyDuplicate: 'Duplicate template variable key: ',
      VariableOptionsArray: 'variables[].options must be an array.',
      VariableOptionsMaxPrefix: 'variables[].options must contain at most ',
      VariableOptionsDisallowed: 'variables[].options is only allowed when type is select.',
      VariableOptionsMinPrefix: 'select variable must provide at least ',
      VariableOptionsMinSuffix: ' unique options.',
      VariableOptionDuplicate: 'Duplicate select option: ',
      VariableDefaultNotOption: ' must be empty or match one of the select options.',
      EntriesArray: 'entries must be an array.',
      EntriesMaxPrefix: 'entries must contain at most ',
      EntryIdDuplicate: 'Duplicate world template entry id: ',
      EntryTermDuplicate: 'Duplicate world template entry term: ',
      EntryAliasesArray: 'entries[].aliases must be an array.',
      EntryAliasesMaxPrefix: 'entries[].aliases must contain at most ',
      EntryContentRequired: 'At least one of definition, deepNotes, or secretNotes must be non-empty.',
      ListEntryStringSuffix: ' entries must be strings.',
      ListEntryWellFormedSuffix: ' entries must be well-formed text.',
      ListEntryForbiddenSuffix: ' entries must not contain <, >, or control characters.',
      ListEntryMaxLengthMid: ' entries must be at most ',
      ListEntryNonEmptySuffix: ' entries must be non-empty strings.',
      AlwaysActiveBoolean: 'entries[].alwaysActive must be a boolean.',
      DefaultIncludedBoolean: 'entries[].defaultIncluded must be a boolean.',
      FieldLabelString: 'fieldLabel must be a non-empty string.',
      MustBeArraySuffix: ' must be an array.',
      MaxItemsMid: ' must contain at most ',
      RuleToggleIdSuffix: '.ruleId must be a non-empty string.',
      RuleToggleUnknownPrefix: 'Unknown ruleId in ',
      RuleToggleDuplicatePrefix: 'Duplicate ruleId in ',
      RuleToggleEnabledSuffix: '.enabled must be a boolean.',
      TemplateInvalid: 'template must be a plain object with variables and entries arrays.',
      UnknownVariableOverride: 'Unknown template variable value key: ',
      SelectedEntryIdsArray: 'selectedEntryIds must be null or an array of non-empty strings.',
      UnknownPlaceholderPrefix: 'Unknown template variable placeholder: ',
      ResolvedDuplicateTermPrefix: 'Resolved entry term duplicates another entry: ',
      ResolvedTermForbidden: 'Resolved entry term must not contain <, >, or control characters.',
      ResolvedTermLengthPrefix: 'Resolved entry term must be 1 to ',
      ResolvedAliasForbidden: 'Resolved entry alias must not contain <, >, or control characters.',
      ResolvedAliasLengthPrefix: 'Resolved entry alias must be 1 to ',
      ResolvedAliasesMaxPrefix: 'Resolved entry aliases must contain at most ',
      ResolvedDefinitionForbidden: 'Resolved entry definition must not contain <, >, or forbidden control characters.',
      ResolvedDefinitionLengthPrefix: 'Resolved entry definition must be at most ',
      ResolvedDeepNotesForbidden: 'Resolved entry deepNotes must not contain <, >, or forbidden control characters.',
      ResolvedDeepNotesLengthPrefix: 'Resolved entry deepNotes must be at most ',
      ResolvedContentRequired: 'At least one of resolved definition, deepNotes, or secretNotes must be non-empty.',
      ResolvedSecretForbidden: 'Resolved entry secretNotes must not contain <, >, or forbidden control characters.',
      ResolvedSecretLengthPrefix: 'Resolved entry secretNotes must be at most ',
    }),
  });

  /**
   * @param {unknown} raw
   * @param {{ruleDefaults?: RuleDefaults | null, partial?: boolean}} [options]
   * @returns {Readonly<Record<string, unknown>>}
   * @throws {TypeError | RangeError}
   */
  static validateInput(raw, options = {}) {
    const settings = WorldTemplate.Settings;
    const fields = settings.Fields;
    const messages = settings.Messages;

    PlainObjectCheck.assert(options, fields.ValidateOptions, settings.AllowedValidateOptionsKeys);
    const { ruleDefaults = null, partial = false } = options;
    if (typeof partial !== settings.BooleanType) {
      throw new TypeError(messages.PartialNotBoolean);
    }

    const allowedKeys = partial ? settings.AllowedPatchKeys : settings.AllowedInputKeys;
    PlainObjectCheck.assert(raw, fields.Template, allowedKeys);

    const result = {};

    if (!partial) {
      if (raw.builtinKey === undefined || raw.builtinKey === null) {
        result.builtinKey = null;
      } else if (
        typeof raw.builtinKey !== settings.StringType ||
        !settings.BuiltinKeyPattern.test(raw.builtinKey)
      ) {
        throw new RangeError(messages.BuiltinKeyInvalid);
      } else {
        result.builtinKey = raw.builtinKey;
      }
    }

    if (!partial || raw.name !== undefined) {
      result.name = WorldTemplate.#validateSingleLineText(
        raw.name,
        fields.Name,
        settings.MaxNameLength,
        { allowEmpty: false },
      );
    }

    if (!partial || raw.description !== undefined) {
      const rawDescription = raw.description === undefined ? settings.EmptyText : raw.description;
      result.description = WorldTemplate.#validateMultilineText(
        rawDescription,
        fields.Description,
        settings.MaxDescriptionLength,
        { allowEmpty: true },
      );
    }

    if (!partial || raw.tags !== undefined) {
      const rawTags = raw.tags === undefined ? [] : raw.tags;
      if (!Array.isArray(rawTags)) {
        throw new TypeError(messages.TagsArray);
      }
      if (rawTags.length > settings.MaxTags) {
        throw new RangeError(`${messages.TagsMaxPrefix}${settings.MaxTags}${messages.ItemsSuffix}`);
      }
      const seenTags = new Set();
      const normalizedTags = [];
      for (const rawTag of rawTags) {
        const cleanTag = WorldTemplate.#validateSingleLineText(
          rawTag,
          fields.Tag,
          settings.MaxTagLength,
          { allowEmpty: false },
        );
        const foldedTag = cleanTag.toLowerCase();
        if (!seenTags.has(foldedTag)) {
          seenTags.add(foldedTag);
          normalizedTags.push(cleanTag);
        }
      }
      result.tags = Object.freeze(normalizedTags);
    }

    if (!partial || raw.variables !== undefined) {
      const rawVariables = raw.variables === undefined ? [] : raw.variables;
      if (!Array.isArray(rawVariables)) {
        throw new TypeError(messages.VariablesArray);
      }
      if (rawVariables.length > settings.MaxVariables) {
        throw new RangeError(`${messages.VariablesMaxPrefix}${settings.MaxVariables}${messages.ItemsSuffix}`);
      }
      const seenVariableKeys = new Set();
      const normalizedVariables = [];
      for (const rawVariable of rawVariables) {
        PlainObjectCheck.assert(rawVariable, fields.Variable, settings.AllowedVariableKeys);
        if (
          typeof rawVariable.key !== settings.StringType ||
          !settings.VariableKeyPattern.test(rawVariable.key)
        ) {
          throw new RangeError(messages.VariableKeyInvalid);
        }
        if (seenVariableKeys.has(rawVariable.key)) {
          throw new RangeError(`${messages.VariableKeyDuplicate}${rawVariable.key}`);
        }
        seenVariableKeys.add(rawVariable.key);

        const variableLabel = WorldTemplate.#validateSingleLineText(
          rawVariable.label,
          fields.VariableLabel,
          settings.MaxVariableLabelLength,
          { allowEmpty: false },
        );
        TemplateVariableType.label(rawVariable.type);

        const rawOptions = rawVariable.options === undefined ? [] : rawVariable.options;
        if (!Array.isArray(rawOptions)) {
          throw new TypeError(messages.VariableOptionsArray);
        }
        if (rawOptions.length > settings.MaxVariableOptions) {
          throw new RangeError(
            `${messages.VariableOptionsMaxPrefix}${settings.MaxVariableOptions}${messages.ItemsSuffix}`,
          );
        }
        const normalizedOptions = [];
        if (rawVariable.type === TemplateVariableType.Select) {
          const seenOptions = new Set();
          for (const rawOption of rawOptions) {
            const cleanOption = WorldTemplate.#validateSingleLineText(
              rawOption,
              fields.VariableOption,
              settings.MaxVariableOptionLength,
              { allowEmpty: false },
            );
            if (seenOptions.has(cleanOption)) {
              throw new RangeError(`${messages.VariableOptionDuplicate}${cleanOption}`);
            }
            seenOptions.add(cleanOption);
            normalizedOptions.push(cleanOption);
          }
          if (normalizedOptions.length < settings.MinSelectOptions) {
            throw new RangeError(
              `${messages.VariableOptionsMinPrefix}${settings.MinSelectOptions}${messages.VariableOptionsMinSuffix}`,
            );
          }
        } else if (rawOptions.length > settings.Zero) {
          throw new RangeError(messages.VariableOptionsDisallowed);
        }

        const frozenOptions = Object.freeze(normalizedOptions);
        const variableSpec = {
          type: rawVariable.type,
          options: frozenOptions,
        };
        const rawDefaultValue = rawVariable.defaultValue === undefined ? settings.EmptyText : rawVariable.defaultValue;
        const defaultValue = WorldTemplate.#validateVariableValue(
          variableSpec,
          rawDefaultValue,
          fields.VariableDefault,
        );
        const rawHelpText = rawVariable.helpText === undefined ? settings.EmptyText : rawVariable.helpText;
        const helpText = WorldTemplate.#validateSingleLineText(
          rawHelpText,
          fields.VariableHelp,
          settings.MaxVariableHelpLength,
          { allowEmpty: true },
        );

        normalizedVariables.push(
          Object.freeze({
            key: rawVariable.key,
            label: variableLabel,
            type: rawVariable.type,
            defaultValue,
            options: frozenOptions,
            helpText,
          }),
        );
      }
      result.variables = Object.freeze(normalizedVariables);
    }

    if (!partial || raw.entries !== undefined) {
      const rawEntries = raw.entries === undefined ? [] : raw.entries;
      if (!Array.isArray(rawEntries)) {
        throw new TypeError(messages.EntriesArray);
      }
      if (rawEntries.length > settings.MaxEntries) {
        throw new RangeError(`${messages.EntriesMaxPrefix}${settings.MaxEntries}${messages.ItemsSuffix}`);
      }
      const seenEntryIds = new Set();
      const seenTerms = new Set();
      const normalizedEntries = [];
      for (const rawEntry of rawEntries) {
        PlainObjectCheck.assert(rawEntry, fields.Entry, settings.AllowedEntryKeys);
        const entryId = rawEntry.id === undefined
          ? randomUUID()
          : WorldTemplate.#validateSingleLineText(
              rawEntry.id,
              fields.EntryId,
              settings.MaxEntryIdLength,
              { allowEmpty: false },
            );
        if (seenEntryIds.has(entryId)) {
          throw new RangeError(`${messages.EntryIdDuplicate}${entryId}`);
        }
        seenEntryIds.add(entryId);

        const term = WorldTemplate.#validateSingleLineText(
          rawEntry.term,
          fields.EntryTerm,
          settings.MaxEntryTermLength,
          { allowEmpty: false },
        );
        const foldedTerm = term.toLowerCase();
        if (seenTerms.has(foldedTerm)) {
          throw new RangeError(`${messages.EntryTermDuplicate}${term}`);
        }
        seenTerms.add(foldedTerm);

        const rawAliases = rawEntry.aliases === undefined ? [] : rawEntry.aliases;
        if (!Array.isArray(rawAliases)) {
          throw new TypeError(messages.EntryAliasesArray);
        }
        if (rawAliases.length > settings.MaxEntryAliases) {
          throw new RangeError(
            `${messages.EntryAliasesMaxPrefix}${settings.MaxEntryAliases}${messages.ItemsSuffix}`,
          );
        }
        const seenAliases = new Set();
        const normalizedAliases = [];
        for (const rawAlias of rawAliases) {
          const cleanAlias = WorldTemplate.#validateSingleLineText(
            rawAlias,
            fields.EntryAlias,
            settings.MaxEntryTermLength,
            { allowEmpty: false },
          );
          const foldedAlias = cleanAlias.toLowerCase();
          if (foldedAlias === foldedTerm || seenAliases.has(foldedAlias)) {
            continue;
          }
          seenAliases.add(foldedAlias);
          normalizedAliases.push(cleanAlias);
        }

        const category = rawEntry.category === undefined ? LoreCategory.Default : rawEntry.category;
        LoreCategory.label(category);

        const rawDefinition = rawEntry.definition === undefined ? settings.EmptyText : rawEntry.definition;
        const definition = WorldTemplate.#validateMultilineText(
          rawDefinition,
          fields.EntryDefinition,
          settings.MaxEntryDefinitionLength,
          { allowEmpty: true },
        );
        const rawDeepNotes = rawEntry.deepNotes === undefined ? settings.EmptyText : rawEntry.deepNotes;
        const deepNotes = WorldTemplate.#validateMultilineText(
          rawDeepNotes,
          fields.EntryDeepNotes,
          settings.MaxEntryDeepNotesLength,
          { allowEmpty: true },
        );
        const rawSecretNotes = rawEntry.secretNotes === undefined ? settings.EmptyText : rawEntry.secretNotes;
        const secretNotes = WorldTemplate.#validateMultilineText(
          rawSecretNotes,
          fields.EntrySecretNotes,
          settings.MaxEntrySecretNotesLength,
          { allowEmpty: true },
        );
        if (
          definition.length === settings.Zero &&
          deepNotes.length === settings.Zero &&
          secretNotes.length === settings.Zero
        ) {
          throw new RangeError(messages.EntryContentRequired);
        }
        const knowledgeDomains = rawEntry.knowledgeDomains === undefined
          ? Object.freeze([])
          : WorldTemplate.normalizeKnowledgeDomains(rawEntry.knowledgeDomains, fields.EntryKnowledgeDomains);
        let knownBy = Object.freeze([]);
        if (rawEntry.knownBy !== undefined) {
          if (!Array.isArray(rawEntry.knownBy)) {
            throw new TypeError(`${fields.EntryKnownBy}${messages.MustBeArraySuffix}`);
          }
          const seenKnownBy = new Set();
          const normalizedKnownBy = [];
          for (const rawKnower of rawEntry.knownBy) {
            if (typeof rawKnower !== settings.StringType) {
              throw new TypeError(`${fields.EntryKnownBy}${messages.ListEntryStringSuffix}`);
            }
            if (!rawKnower.isWellFormed() || settings.GlossaryForbiddenPattern.test(rawKnower)) {
              throw new RangeError(`${fields.EntryKnownBy}${messages.ListEntryForbiddenSuffix}`);
            }
            const trimmedKnower = rawKnower.trim();
            if (trimmedKnower.length === settings.Zero) {
              throw new RangeError(`${fields.EntryKnownBy}${messages.ListEntryNonEmptySuffix}`);
            }
            if (!seenKnownBy.has(trimmedKnower)) {
              seenKnownBy.add(trimmedKnower);
              normalizedKnownBy.push(trimmedKnower);
            }
          }
          if (normalizedKnownBy.length > settings.MaxEntryKnownBy) {
            throw new RangeError(
              `${fields.EntryKnownBy}${messages.MaxItemsMid}${settings.MaxEntryKnownBy}${messages.ItemsSuffix}`,
            );
          }
          knownBy = Object.freeze(normalizedKnownBy);
        }
        const alwaysActive = rawEntry.alwaysActive === undefined ? false : rawEntry.alwaysActive;
        if (typeof alwaysActive !== settings.BooleanType) {
          throw new TypeError(messages.AlwaysActiveBoolean);
        }
        const defaultIncluded = rawEntry.defaultIncluded === undefined ? true : rawEntry.defaultIncluded;
        if (typeof defaultIncluded !== settings.BooleanType) {
          throw new TypeError(messages.DefaultIncludedBoolean);
        }

        normalizedEntries.push(
          Object.freeze({
            id: entryId,
            term,
            aliases: Object.freeze(normalizedAliases),
            category,
            definition,
            deepNotes,
            knowledgeDomains,
            knownBy,
            secretNotes,
            alwaysActive,
            defaultIncluded,
          }),
        );
      }
      result.entries = Object.freeze(normalizedEntries);
    }

    if (!partial || raw.defaults !== undefined) {
      const rawDefaults = raw.defaults === undefined ? {} : raw.defaults;
      PlainObjectCheck.assert(rawDefaults, fields.Defaults, settings.AllowedDefaultKeys);
      const normalizedDefaults = {};

      if (EncounterConfig.isPlainObject(rawDefaults.encounterDefaults)) {
        PlainObjectCheck.assert(
          rawDefaults.encounterDefaults,
          fields.EncounterDefaults,
          settings.AllowedEncounterDefaultKeys,
        );
        const validatedConfig = new EncounterConfig(rawDefaults.encounterDefaults);
        const encounterDefaults = {};
        for (const weightedField of EncounterConfig.Settings.WeightedFields) {
          if (
            Object.hasOwn(rawDefaults.encounterDefaults, weightedField) &&
            rawDefaults.encounterDefaults[weightedField] !== undefined
          ) {
            encounterDefaults[weightedField] = validatedConfig[weightedField];
          }
        }
        if (
          Object.hasOwn(rawDefaults.encounterDefaults, settings.RegionNotesKey) &&
          rawDefaults.encounterDefaults[settings.RegionNotesKey] !== undefined
        ) {
          encounterDefaults[settings.RegionNotesKey] = validatedConfig.regionNotes;
        }
        normalizedDefaults.encounterDefaults = Object.freeze(encounterDefaults);
      }

      if (rawDefaults.ruleToggles !== undefined) {
        normalizedDefaults.ruleToggles = WorldTemplate.validateRuleToggles(rawDefaults.ruleToggles, {
          ruleDefaults,
          fieldLabel: fields.RuleToggles,
        });
      }

      result.defaults = Object.freeze(normalizedDefaults);
    }

    return Object.freeze(result);
  }

  /**
   * @param {unknown} rawDomains
   * @param {string} fieldName
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  static normalizeKnowledgeDomains(rawDomains, fieldName) {
    const settings = WorldTemplate.Settings;
    const messages = settings.Messages;
    if (!Array.isArray(rawDomains)) {
      throw new TypeError(`${fieldName}${messages.MustBeArraySuffix}`);
    }
    const seenDomains = new Set();
    const normalized = [];
    for (const rawDomain of rawDomains) {
      if (typeof rawDomain !== settings.StringType) {
        throw new TypeError(`${fieldName}${messages.ListEntryStringSuffix}`);
      }
      if (!rawDomain.isWellFormed()) {
        throw new RangeError(`${fieldName}${messages.ListEntryWellFormedSuffix}`);
      }
      if (settings.GlossaryForbiddenPattern.test(rawDomain)) {
        throw new RangeError(`${fieldName}${messages.ListEntryForbiddenSuffix}`);
      }
      const cleaned = rawDomain.trim().toLowerCase();
      if (cleaned.length === settings.Zero) {
        continue;
      }
      if (Array.from(cleaned).length > settings.MaxKnowledgeDomainLength) {
        throw new RangeError(
          `${fieldName}${messages.ListEntryMaxLengthMid}${settings.MaxKnowledgeDomainLength}${messages.LengthRangeSuffix}`,
        );
      }
      if (!seenDomains.has(cleaned)) {
        seenDomains.add(cleaned);
        normalized.push(cleaned);
      }
    }
    if (normalized.length > settings.MaxKnowledgeDomains) {
      throw new RangeError(
        `${fieldName}${messages.MaxItemsMid}${settings.MaxKnowledgeDomains}${messages.ItemsSuffix}`,
      );
    }
    return Object.freeze(normalized);
  }

  /**
   * @param {unknown} raw
   * @param {{ruleDefaults?: RuleDefaults | null, fieldLabel?: string}} [options]
   * @returns {ReadonlyArray<Readonly<{ruleId: string, enabled: boolean}>>}
   * @throws {TypeError | RangeError}
   */
  static validateRuleToggles(raw, options = {}) {
    const settings = WorldTemplate.Settings;
    const fields = settings.Fields;
    const messages = settings.Messages;

    PlainObjectCheck.assert(options, fields.RuleTogglesOptions, settings.AllowedRuleTogglesOptionsKeys);
    const {
      ruleDefaults = null,
      fieldLabel = fields.RuleToggles,
    } = options;
    if (typeof fieldLabel !== settings.StringType || fieldLabel.trim().length === settings.Zero) {
      throw new TypeError(messages.FieldLabelString);
    }
    const label = fieldLabel.trim();
    const itemLabel = `${label}${settings.ArrayItemSuffix}`;

    if (!Array.isArray(raw)) {
      throw new TypeError(`${label}${messages.MustBeArraySuffix}`);
    }
    if (raw.length > settings.MaxRuleToggles) {
      throw new RangeError(
        `${label}${messages.MaxItemsMid}${settings.MaxRuleToggles}${messages.ItemsSuffix}`,
      );
    }
    const effectiveRuleDefaults = ruleDefaults ?? new RuleDefaults();
    const validRuleIds = new Set(effectiveRuleDefaults.list().map((rule) => rule.ruleId));
    const seenRuleIds = new Set();
    const normalizedToggles = [];
    for (const rawToggle of raw) {
      PlainObjectCheck.assert(rawToggle, itemLabel, settings.AllowedRuleToggleKeys);
      if (typeof rawToggle.ruleId !== settings.StringType || rawToggle.ruleId.trim().length === settings.Zero) {
        throw new RangeError(`${itemLabel}${messages.RuleToggleIdSuffix}`);
      }
      const ruleId = rawToggle.ruleId.trim();
      if (!validRuleIds.has(ruleId)) {
        throw new RangeError(`${messages.RuleToggleUnknownPrefix}${label}${settings.ColonSpace}${ruleId}`);
      }
      if (seenRuleIds.has(ruleId)) {
        throw new RangeError(`${messages.RuleToggleDuplicatePrefix}${label}${settings.ColonSpace}${ruleId}`);
      }
      seenRuleIds.add(ruleId);
      if (typeof rawToggle.enabled !== settings.BooleanType) {
        throw new TypeError(`${itemLabel}${messages.RuleToggleEnabledSuffix}`);
      }
      normalizedToggles.push(Object.freeze({ ruleId, enabled: rawToggle.enabled }));
    }
    return Object.freeze(normalizedToggles);
  }

  /**
   * @param {{variables: ReadonlyArray<Record<string, unknown>>, entries: ReadonlyArray<Record<string, unknown>>, defaults?: Record<string, unknown>}} template
   * @param {{variableValues?: Record<string, unknown>, selectedEntryIds?: ReadonlyArray<string> | null}} [options]
   * @returns {Readonly<{entries: ReadonlyArray<Readonly<Record<string, unknown>>>, defaults: Readonly<Record<string, unknown>>, resolvedVariables: Readonly<Record<string, string>>, warnings: ReadonlyArray<Readonly<{entryId: string, field: string, variableKey: string, message: string}>>, errors: ReadonlyArray<Readonly<{entryId: string, field: string, message: string}>>}>}
   * @throws {TypeError | RangeError}
   */
  static resolve(template, options = {}) {
    const settings = WorldTemplate.Settings;
    const fields = settings.Fields;
    const messages = settings.Messages;

    if (
      !EncounterConfig.isPlainObject(template) ||
      !Array.isArray(template.variables) ||
      !Array.isArray(template.entries)
    ) {
      throw new TypeError(messages.TemplateInvalid);
    }

    PlainObjectCheck.assert(options, fields.ResolveOptions, settings.AllowedResolveOptionsKeys);
    const { variableValues = {}, selectedEntryIds = null } = options;

    PlainObjectCheck.assert(variableValues, fields.VariableValues);

    const variableMap = new Map();
    for (const variable of template.variables) {
      variableMap.set(variable.key, variable);
    }

    for (const overrideKey of Object.keys(variableValues)) {
      if (!variableMap.has(overrideKey)) {
        throw new RangeError(`${messages.UnknownVariableOverride}${overrideKey}`);
      }
    }

    const resolvedVariablesMap = new Map();
    for (const variable of template.variables) {
      const hasOverride =
        Object.hasOwn(variableValues, variable.key) && variableValues[variable.key] !== undefined;
      if (hasOverride) {
        const validatedValue = WorldTemplate.#validateVariableValue(
          variable,
          variableValues[variable.key],
          `${fields.VariableValues}.${variable.key}`,
        );
        resolvedVariablesMap.set(variable.key, validatedValue);
      } else {
        resolvedVariablesMap.set(variable.key, variable.defaultValue ?? settings.EmptyText);
      }
    }

    let selectedIdSet = null;
    if (selectedEntryIds !== null && selectedEntryIds !== undefined) {
      if (!Array.isArray(selectedEntryIds)) {
        throw new TypeError(messages.SelectedEntryIdsArray);
      }
      selectedIdSet = new Set();
      for (const selectedId of selectedEntryIds) {
        if (typeof selectedId !== settings.StringType || selectedId.trim().length === settings.Zero) {
          throw new RangeError(messages.SelectedEntryIdsArray);
        }
        selectedIdSet.add(selectedId);
      }
    }

    const warnings = [];
    const errors = [];
    const resolvedEntries = [];
    const seenResolvedTerms = new Set();

    for (const entry of template.entries) {
      const isIncluded = selectedIdSet === null
        ? entry.defaultIncluded !== false
        : selectedIdSet.has(entry.id);
      if (!isIncluded) {
        continue;
      }

      const rawResolvedTerm = WorldTemplate.#substitutePlaceholders(
        entry.term,
        resolvedVariablesMap,
        warnings,
        entry.id,
        fields.Term,
      );
      if (settings.GlossaryForbiddenPattern.test(rawResolvedTerm)) {
        errors.push(
          Object.freeze({
            entryId: entry.id,
            field: fields.Term,
            message: messages.ResolvedTermForbidden,
          }),
        );
      }
      const resolvedTerm = rawResolvedTerm.trim();
      const termLength = Array.from(resolvedTerm).length;
      if (termLength < settings.One || termLength > settings.MaxEntryTermLength) {
        errors.push(
          Object.freeze({
            entryId: entry.id,
            field: fields.Term,
            message: `${messages.ResolvedTermLengthPrefix}${settings.MaxEntryTermLength}${messages.LengthRangeSuffix}`,
          }),
        );
      }
      const foldedTerm = resolvedTerm.toLowerCase();
      if (termLength >= settings.One) {
        if (seenResolvedTerms.has(foldedTerm)) {
          errors.push(
            Object.freeze({
              entryId: entry.id,
              field: fields.Term,
              message: `${messages.ResolvedDuplicateTermPrefix}${resolvedTerm}`,
            }),
          );
        } else {
          seenResolvedTerms.add(foldedTerm);
        }
      }

      const seenAliases = new Set();
      const resolvedAliases = [];
      for (const rawAlias of entry.aliases ?? []) {
        const substitutedAlias = WorldTemplate.#substitutePlaceholders(
          rawAlias,
          resolvedVariablesMap,
          warnings,
          entry.id,
          fields.Aliases,
        );
        if (settings.GlossaryForbiddenPattern.test(substitutedAlias)) {
          errors.push(
            Object.freeze({
              entryId: entry.id,
              field: fields.Aliases,
              message: messages.ResolvedAliasForbidden,
            }),
          );
          continue;
        }
        const trimmedAlias = substitutedAlias.trim();
        const aliasLength = Array.from(trimmedAlias).length;
        if (aliasLength < settings.One || aliasLength > settings.MaxEntryTermLength) {
          errors.push(
            Object.freeze({
              entryId: entry.id,
              field: fields.Aliases,
              message: `${messages.ResolvedAliasLengthPrefix}${settings.MaxEntryTermLength}${messages.LengthRangeSuffix}`,
            }),
          );
          continue;
        }
        const foldedAlias = trimmedAlias.toLowerCase();
        if (foldedAlias === foldedTerm || seenAliases.has(foldedAlias)) {
          continue;
        }
        seenAliases.add(foldedAlias);
        resolvedAliases.push(trimmedAlias);
      }
      if (resolvedAliases.length > settings.MaxEntryAliases) {
        errors.push(
          Object.freeze({
            entryId: entry.id,
            field: fields.Aliases,
            message: `${messages.ResolvedAliasesMaxPrefix}${settings.MaxEntryAliases}${messages.ItemsSuffix}`,
          }),
        );
      }

      const rawResolvedDef = WorldTemplate.#substitutePlaceholders(
        entry.definition ?? settings.EmptyText,
        resolvedVariablesMap,
        warnings,
        entry.id,
        fields.Definition,
      ).replace(settings.CrLfPattern, settings.LineSeparator);
      if (settings.MultilineForbiddenPattern.test(rawResolvedDef)) {
        errors.push(
          Object.freeze({
            entryId: entry.id,
            field: fields.Definition,
            message: messages.ResolvedDefinitionForbidden,
          }),
        );
      }
      const resolvedDefinition = rawResolvedDef.trim();
      const definitionLength = Array.from(resolvedDefinition).length;
      if (definitionLength > settings.MaxEntryDefinitionLength) {
        errors.push(
          Object.freeze({
            entryId: entry.id,
            field: fields.Definition,
            message: `${messages.ResolvedDefinitionLengthPrefix}${settings.MaxEntryDefinitionLength}${messages.LengthRangeSuffix}`,
          }),
        );
      }

      const rawResolvedDeep = WorldTemplate.#substitutePlaceholders(
        entry.deepNotes ?? settings.EmptyText,
        resolvedVariablesMap,
        warnings,
        entry.id,
        fields.DeepNotes,
      ).replace(settings.CrLfPattern, settings.LineSeparator);
      if (settings.MultilineForbiddenPattern.test(rawResolvedDeep)) {
        errors.push(
          Object.freeze({
            entryId: entry.id,
            field: fields.DeepNotes,
            message: messages.ResolvedDeepNotesForbidden,
          }),
        );
      }
      const resolvedDeepNotes = rawResolvedDeep.trim();
      if (Array.from(resolvedDeepNotes).length > settings.MaxEntryDeepNotesLength) {
        errors.push(
          Object.freeze({
            entryId: entry.id,
            field: fields.DeepNotes,
            message: `${messages.ResolvedDeepNotesLengthPrefix}${settings.MaxEntryDeepNotesLength}${messages.LengthRangeSuffix}`,
          }),
        );
      }

      const rawResolvedSecret = WorldTemplate.#substitutePlaceholders(
        entry.secretNotes ?? settings.EmptyText,
        resolvedVariablesMap,
        warnings,
        entry.id,
        fields.SecretNotes,
      ).replace(settings.CrLfPattern, settings.LineSeparator);
      if (settings.MultilineForbiddenPattern.test(rawResolvedSecret)) {
        errors.push(
          Object.freeze({
            entryId: entry.id,
            field: fields.SecretNotes,
            message: messages.ResolvedSecretForbidden,
          }),
        );
      }
      const resolvedSecretNotes = rawResolvedSecret.trim();
      if (Array.from(resolvedSecretNotes).length > settings.MaxEntrySecretNotesLength) {
        errors.push(
          Object.freeze({
            entryId: entry.id,
            field: fields.SecretNotes,
            message: `${messages.ResolvedSecretLengthPrefix}${settings.MaxEntrySecretNotesLength}${messages.LengthRangeSuffix}`,
          }),
        );
      }

      if (
        resolvedDefinition.length === settings.Zero &&
        resolvedDeepNotes.length === settings.Zero &&
        resolvedSecretNotes.length === settings.Zero
      ) {
        errors.push(
          Object.freeze({
            entryId: entry.id,
            field: fields.Definition,
            message: messages.ResolvedContentRequired,
          }),
        );
      }

      const resolvedKnowledgeDomains = Array.isArray(entry.knowledgeDomains)
        ? Object.freeze([...entry.knowledgeDomains])
        : Object.freeze([]);
      const resolvedKnownBy = Array.isArray(entry.knownBy)
        ? Object.freeze([...entry.knownBy])
        : Object.freeze([]);

      resolvedEntries.push(
        Object.freeze({
          id: entry.id,
          term: resolvedTerm,
          aliases: Object.freeze(resolvedAliases),
          category: entry.category ?? LoreCategory.Default,
          definition: resolvedDefinition,
          deepNotes: resolvedDeepNotes,
          knowledgeDomains: resolvedKnowledgeDomains,
          knownBy: resolvedKnownBy,
          secretNotes: resolvedSecretNotes,
          alwaysActive: Boolean(entry.alwaysActive),
        }),
      );
    }

    const rawDefaults = EncounterConfig.isPlainObject(template.defaults) ? template.defaults : {};
    const frozenDefaults = {};
    if (EncounterConfig.isPlainObject(rawDefaults.encounterDefaults)) {
      const clonedEncounter = {};
      for (const weightedField of EncounterConfig.Settings.WeightedFields) {
        if (Array.isArray(rawDefaults.encounterDefaults[weightedField])) {
          clonedEncounter[weightedField] = Object.freeze(
            rawDefaults.encounterDefaults[weightedField].map((item) =>
              Object.freeze({ label: item.label, weight: item.weight }),
            ),
          );
        }
      }
      if (typeof rawDefaults.encounterDefaults[settings.RegionNotesKey] === settings.StringType) {
        clonedEncounter[settings.RegionNotesKey] = rawDefaults.encounterDefaults[settings.RegionNotesKey];
      }
      frozenDefaults.encounterDefaults = Object.freeze(clonedEncounter);
    }
    if (Array.isArray(rawDefaults.ruleToggles)) {
      frozenDefaults.ruleToggles = Object.freeze(
        rawDefaults.ruleToggles.map((toggle) =>
          Object.freeze({ ruleId: toggle.ruleId, enabled: Boolean(toggle.enabled) }),
        ),
      );
    }

    return Object.freeze({
      entries: Object.freeze(resolvedEntries),
      defaults: Object.freeze(frozenDefaults),
      resolvedVariables: Object.freeze(Object.fromEntries(resolvedVariablesMap)),
      warnings: Object.freeze(warnings),
      errors: Object.freeze(errors),
    });
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @param {{allowEmpty?: boolean}} [options]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #validateSingleLineText(value, fieldName, maxLength, { allowEmpty = false } = {}) {
    const settings = WorldTemplate.Settings;
    const messages = settings.Messages;
    if (typeof value !== settings.StringType) {
      throw new TypeError(`${fieldName}${messages.MustBeString}`);
    }
    if (!value.isWellFormed()) {
      throw new RangeError(`${fieldName}${messages.MustBeWellFormed}`);
    }
    if (settings.GlossaryForbiddenPattern.test(value)) {
      throw new RangeError(`${fieldName}${messages.ForbiddenSingleLine}`);
    }
    const trimmed = value.trim();
    const minLength = allowEmpty ? settings.Zero : settings.One;
    const length = Array.from(trimmed).length;
    if (length < minLength || length > maxLength) {
      throw new RangeError(
        `${fieldName}${messages.LengthRangePrefix}${minLength}${messages.LengthRangeMid}${maxLength}${messages.LengthRangeSuffix}`,
      );
    }
    return trimmed;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @param {{allowEmpty?: boolean}} [options]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #validateMultilineText(value, fieldName, maxLength, { allowEmpty = false } = {}) {
    const settings = WorldTemplate.Settings;
    const messages = settings.Messages;
    if (typeof value !== settings.StringType) {
      throw new TypeError(`${fieldName}${messages.MustBeString}`);
    }
    if (!value.isWellFormed()) {
      throw new RangeError(`${fieldName}${messages.MustBeWellFormed}`);
    }
    const normalized = value.replace(settings.CrLfPattern, settings.LineSeparator);
    if (settings.MultilineForbiddenPattern.test(normalized)) {
      throw new RangeError(`${fieldName}${messages.ForbiddenMultiline}`);
    }
    const trimmed = normalized.trim();
    const minLength = allowEmpty ? settings.Zero : settings.One;
    const length = Array.from(trimmed).length;
    if (length < minLength || length > maxLength) {
      throw new RangeError(
        `${fieldName}${messages.LengthRangePrefix}${minLength}${messages.LengthRangeMid}${maxLength}${messages.LengthRangeSuffix}`,
      );
    }
    return trimmed;
  }

  /**
   * @param {{type: string, options?: ReadonlyArray<string>}} variable
   * @param {unknown} rawValue
   * @param {string} fieldName
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #validateVariableValue(variable, rawValue, fieldName) {
    const settings = WorldTemplate.Settings;
    const normalized = variable.type === TemplateVariableType.Multiline
      ? WorldTemplate.#validateMultilineText(rawValue, fieldName, settings.MaxVariableDefaultLength, {
          allowEmpty: true,
        })
      : WorldTemplate.#validateSingleLineText(rawValue, fieldName, settings.MaxVariableDefaultLength, {
          allowEmpty: true,
        });
    if (
      variable.type === TemplateVariableType.Select &&
      normalized.length > settings.Zero &&
      !(variable.options ?? []).includes(normalized)
    ) {
      throw new RangeError(`${fieldName}${settings.Messages.VariableDefaultNotOption}`);
    }
    return normalized;
  }

  /**
   * @param {string} text
   * @param {Map<string, string>} resolvedVariablesMap
   * @param {Array<Readonly<{entryId: string, field: string, variableKey: string, message: string}>>} warnings
   * @param {string} entryId
   * @param {string} fieldName
   * @returns {string}
   */
  static #substitutePlaceholders(text, resolvedVariablesMap, warnings, entryId, fieldName) {
    const settings = WorldTemplate.Settings;
    return text.replace(settings.PlaceholderPattern, (fullMatch, variableKey) => {
      if (!resolvedVariablesMap.has(variableKey)) {
        warnings.push(
          Object.freeze({
            entryId,
            field: fieldName,
            variableKey,
            message: `${settings.Messages.UnknownPlaceholderPrefix}${fullMatch}`,
          }),
        );
        return fullMatch;
      }
      return resolvedVariablesMap.get(variableKey);
    });
  }
}
