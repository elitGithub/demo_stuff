import { ScribeAnswer } from '../scribe/ScribeAnswer.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { CardEntryRules } from './CardEntryRules.mjs';
import { CharacterCard } from './CharacterCard.mjs';
import { PlainObjectCheck } from './PlainObjectCheck.mjs';
import { WorldStateStore } from './WorldStateStore.mjs';
import { WorldTemplate } from './WorldTemplate.mjs';
import { AvatarToken } from './enums/AvatarToken.mjs';
import { CharacterTemplateRole } from './enums/CharacterTemplateRole.mjs';
import { CharacterTier } from './enums/CharacterTier.mjs';
import { EntryKind } from './enums/EntryKind.mjs';
import { RelationshipFacetKind } from './enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStrength } from './enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from './enums/RelationshipMilestoneWeight.mjs';
import { WorldStateVisibility } from './enums/WorldStateVisibility.mjs';

export class CharacterTemplate {
  static Settings = Object.freeze({
    MaxLabelLength: 120,
    MaxNameLength: ScribeAnswer.Settings.MaxLabel,
    SlugPattern: /^[a-z0-9][a-z0-9_-]{0,47}$/,
    MaxSlugLength: 48,
    MaxAliases: 20,
    MaxAliasLength: ScribeAnswer.Settings.MaxLabel,
    MaxLorebookEntries: 40,
    MaxAvatarInitialsLength: 4,
    DefaultInitialsLength: 2,
    Zero: 0,
    One: 1,
    Two: 2,
    HashMultiplier: 31,
    EmptyText: '',
    StringType: 'string',
    BooleanType: 'boolean',
    NumberType: 'number',
    NfkdForm: 'NFKD',
    CombiningMarksPattern: /[\u0300-\u036f]/g,
    SlugStripPattern: /[^a-z0-9]+/g,
    SlugTrimHyphenPattern: /^-+|-+$/g,
    SlugHyphen: '-',
    WhitespaceSplitPattern: /\s+/,
    FallbackPlayerSlug: 'player-character',
    FallbackCastSlug: 'character',
    NarratorSlug: ScribeAnswer.Settings.NarratorName,
    BareArticle: 'the',
    NameCharPattern: /[\p{L}\p{N}]/u,
    NonNameTokenPattern: /[^\p{L}\p{M}\p{N}]+/gu,
    GlossaryForbiddenPattern: WorldTemplate.Settings.GlossaryForbiddenPattern,
    RoundKindSet: new Set(CardEntryRules.Settings.RoundKinds),
    AvatarTokens: Object.freeze([
      AvatarToken.Sage,
      AvatarToken.Rose,
      AvatarToken.Amber,
      AvatarToken.Slate,
      AvatarToken.Plum,
      AvatarToken.Teal,
      AvatarToken.Indigo,
      AvatarToken.Coral,
    ]),
    RemovedLegacyKeys: Object.freeze(['persona', 'voiceNotes']),
    AllowedInputKeys: Object.freeze([
      'role',
      'label',
      'name',
      'slug',
      'aliases',
      'tier',
      'card',
      'knowledgeDomains',
      'lorebookEntries',
      'presetRelationships',
      'avatarToken',
      'avatarInitials',
    ]),
    AllowedLorebookEntryKeys: Object.freeze(['kind', 'about', 'text']),
    AllowedPresetRelationshipKeys: Object.freeze([
      'toLabel',
      'bond',
      'temperature',
      'visibility',
      'pinned',
      'facets',
      'milestones',
    ]),
    AllowedPresetFacetKeys: Object.freeze(['kind', 'text', 'strength', 'visibility', 'pinned']),
    AllowedPresetMilestoneKeys: Object.freeze([
      'summary',
      'weight',
      'day',
      'sceneNumber',
      'turnSeq',
      'visibility',
      'pinned',
    ]),
    AllowedValidateOptionsKeys: Object.freeze(['partial', 'existingRole']),
    Fields: Object.freeze({
      Template: 'characterTemplate',
      ValidateOptions: 'validateInput options',
      Label: 'label',
      Name: 'name',
      Alias: 'aliases[]',
      Card: 'card',
      KnowledgeDomains: 'knowledgeDomains',
      LorebookEntry: 'lorebookEntries[]',
      PresetRelationship: 'presetRelationships[]',
      PresetToLabel: 'presetRelationships[].toLabel',
      PresetBond: 'presetRelationships[].bond',
      PresetTemperature: 'presetRelationships[].temperature',
      PresetVisibility: 'presetRelationships[].visibility',
      PresetPinned: 'presetRelationships[].pinned',
      PresetFacets: 'presetRelationships[].facets',
      PresetFacet: 'presetRelationships[].facets[]',
      PresetFacetKind: 'presetRelationships[].facets[].kind',
      PresetFacetText: 'presetRelationships[].facets[].text',
      PresetFacetStrength: 'presetRelationships[].facets[].strength',
      PresetFacetVisibility: 'presetRelationships[].facets[].visibility',
      PresetFacetPinned: 'presetRelationships[].facets[].pinned',
      PresetMilestones: 'presetRelationships[].milestones',
      PresetMilestone: 'presetRelationships[].milestones[]',
      PresetMilestoneSummary: 'presetRelationships[].milestones[].summary',
      PresetMilestoneWeight: 'presetRelationships[].milestones[].weight',
      PresetMilestoneDay: 'presetRelationships[].milestones[].day',
      PresetMilestoneSceneNumber: 'presetRelationships[].milestones[].sceneNumber',
      PresetMilestoneTurnSeq: 'presetRelationships[].milestones[].turnSeq',
      PresetMilestoneVisibility: 'presetRelationships[].milestones[].visibility',
      PresetMilestonePinned: 'presetRelationships[].milestones[].pinned',
      AvatarInitials: 'avatarInitials',
    }),
    Messages: Object.freeze({
      RemovedLegacyPrefix: 'Unsupported character template field: ',
      PartialNotBoolean: 'partial must be a boolean.',
      MustBeString: ' must be a string.',
      MustBeBoolean: ' must be a boolean.',
      MustBeArray: ' must be an array.',
      MustBePlainObject: ' must be a plain object.',
      MustBeNumberOrNull: ' must be an integer or null.',
      MustBeIntegerAtLeastPrefix: ' must be an integer >= ',
      UnknownFieldPrefix: 'Unsupported ',
      UnknownFieldMid: ' field: ',
      MustBeWellFormed: ' must be well-formed text.',
      ForbiddenSingleLine: ' must not contain <, >, or control characters.',
      LengthRangePrefix: ' must be ',
      LengthRangeMid: ' to ',
      LengthRangeSuffix: ' characters.',
      ReservedNarratorName: 'Character name "Narrator" is reserved.',
      ReservedNarratorSlug: 'Character slug "narrator" is reserved.',
      InvalidSlugPrefix: 'Invalid character slug: ',
      AliasesArray: 'aliases must be an array.',
      AliasesMaxPrefix: 'aliases must contain at most ',
      ItemsSuffix: ' items.',
      LorebookArray: 'lorebookEntries must be an array.',
      LorebookMaxPrefix: 'lorebookEntries must contain at most ',
      LorebookUnknownKind: 'lorebookEntries[].kind is not a supported character entry kind.',
      PresetRelationshipsArray: 'presetRelationships must be an array.',
      PresetToLabelNeedsName: 'presetRelationships[].toLabel must contain at least one letter or number.',
      PresetDuplicateTarget: 'presetRelationships must not contain duplicate targets.',
      UnsupportedSymbolKeysSuffix: ' must not contain symbol keys.',
    }),
  });

  /**
   * @param {string} name
   * @param {string} [role]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static deriveSlug(name, role = CharacterTemplateRole.Cast) {
    const settings = CharacterTemplate.Settings;
    if (typeof name !== settings.StringType) {
      throw new TypeError(`${settings.Fields.Name}${settings.Messages.MustBeString}`);
    }
    CharacterTemplateRole.label(role);

    const candidate = name
      .normalize(settings.NfkdForm)
      .replace(settings.CombiningMarksPattern, settings.EmptyText)
      .toLowerCase()
      .replace(settings.SlugStripPattern, settings.SlugHyphen)
      .replace(settings.SlugTrimHyphenPattern, settings.EmptyText)
      .slice(settings.Zero, settings.MaxSlugLength)
      .replace(settings.SlugTrimHyphenPattern, settings.EmptyText);

    if (
      candidate.length === settings.Zero ||
      candidate === settings.NarratorSlug ||
      !settings.SlugPattern.test(candidate)
    ) {
      return role === CharacterTemplateRole.Player
        ? settings.FallbackPlayerSlug
        : settings.FallbackCastSlug;
    }
    return candidate;
  }

  /**
   * @param {string} name
   * @returns {string}
   * @throws {TypeError}
   */
  static deriveInitials(name) {
    const settings = CharacterTemplate.Settings;
    if (typeof name !== settings.StringType) {
      throw new TypeError(`${settings.Fields.Name}${settings.Messages.MustBeString}`);
    }
    const trimmed = name.trim();
    const parts = trimmed.split(settings.WhitespaceSplitPattern).filter((part) => part.length > settings.Zero);
    if (parts.length >= settings.Two) {
      const firstChar = Array.from(parts[settings.Zero])[settings.Zero] ?? settings.EmptyText;
      const secondChar = Array.from(parts[settings.One])[settings.Zero] ?? settings.EmptyText;
      return `${firstChar}${secondChar}`.toUpperCase();
    }
    const singlePart = parts[settings.Zero] ?? settings.EmptyText;
    return Array.from(singlePart)
      .slice(settings.Zero, settings.DefaultInitialsLength)
      .join(settings.EmptyText)
      .toUpperCase();
  }

  /**
   * @param {string} name
   * @returns {string}
   * @throws {TypeError}
   */
  static deriveAvatarToken(name) {
    const settings = CharacterTemplate.Settings;
    if (typeof name !== settings.StringType) {
      throw new TypeError(`${settings.Fields.Name}${settings.Messages.MustBeString}`);
    }
    let hash = settings.Zero;
    for (const character of name.trim().toLowerCase()) {
      hash = (hash * settings.HashMultiplier + character.codePointAt(settings.Zero)) >>> settings.Zero;
    }
    return settings.AvatarTokens[hash % settings.AvatarTokens.length];
  }

  /**
   * @param {unknown} raw
   * @param {{partial?: boolean, existingRole?: string | null}} [options]
   * @returns {Readonly<Record<string, unknown>>}
   * @throws {TypeError | RangeError}
   */
  static validateInput(raw, options = {}) {
    const settings = CharacterTemplate.Settings;
    const fields = settings.Fields;
    const messages = settings.Messages;

    PlainObjectCheck.assert(options, fields.ValidateOptions, settings.AllowedValidateOptionsKeys);
    const { partial = false, existingRole = null } = options;
    if (typeof partial !== settings.BooleanType) {
      throw new TypeError(messages.PartialNotBoolean);
    }
    if (existingRole !== null) {
      CharacterTemplateRole.label(existingRole);
    }

    PlainObjectCheck.assert(raw, fields.Template);
    for (const legacyKey of settings.RemovedLegacyKeys) {
      if (Object.hasOwn(raw, legacyKey)) {
        throw new TypeError(`${messages.RemovedLegacyPrefix}${legacyKey}`);
      }
    }
    PlainObjectCheck.assert(raw, fields.Template, settings.AllowedInputKeys);

    const result = {};

    let effectiveRole = existingRole;
    if (!partial || raw.role !== undefined) {
      CharacterTemplateRole.label(raw.role);
      result.role = raw.role;
      effectiveRole = raw.role;
    }

    if (!partial || raw.label !== undefined) {
      result.label = CharacterTemplate.#validateSingleLineText(
        raw.label,
        fields.Label,
        settings.MaxLabelLength,
      );
    }

    let validatedName = null;
    if (!partial || raw.name !== undefined) {
      validatedName = CharacterTemplate.#validateSingleLineText(
        raw.name,
        fields.Name,
        settings.MaxNameLength,
      );
      if (ScribeText.normaliseName(validatedName) === settings.NarratorSlug) {
        throw new RangeError(messages.ReservedNarratorName);
      }
      result.name = validatedName;
    }

    if (!partial) {
      if (
        raw.slug === undefined ||
        raw.slug === null ||
        (typeof raw.slug === settings.StringType && raw.slug.trim().length === settings.Zero)
      ) {
        result.slug = CharacterTemplate.deriveSlug(validatedName, effectiveRole);
      } else {
        result.slug = CharacterTemplate.#validateSlug(raw.slug);
      }
    } else if (raw.slug !== undefined) {
      result.slug = CharacterTemplate.#validateSlug(raw.slug);
    }

    if (!partial || raw.aliases !== undefined) {
      const rawAliases = raw.aliases === undefined ? [] : raw.aliases;
      if (!Array.isArray(rawAliases)) {
        throw new TypeError(messages.AliasesArray);
      }
      if (rawAliases.length > settings.MaxAliases) {
        throw new RangeError(`${messages.AliasesMaxPrefix}${settings.MaxAliases}${messages.ItemsSuffix}`);
      }
      const seenAliases = new Set();
      const normalizedAliases = [];
      for (const rawAlias of rawAliases) {
        const cleanAlias = CharacterTemplate.#validateSingleLineText(
          rawAlias,
          fields.Alias,
          settings.MaxAliasLength,
        );
        const foldedAlias = cleanAlias.toLowerCase();
        if (!seenAliases.has(foldedAlias)) {
          seenAliases.add(foldedAlias);
          normalizedAliases.push(cleanAlias);
        }
      }
      result.aliases = Object.freeze(normalizedAliases);
    }

    if (!partial || raw.tier !== undefined || raw.role === CharacterTemplateRole.Player) {
      if (raw.tier !== undefined) {
        CharacterTier.label(raw.tier);
      }
      if (effectiveRole === CharacterTemplateRole.Player) {
        result.tier = CharacterTier.Main;
      } else if (!partial) {
        result.tier = raw.tier === undefined ? CharacterTier.Main : raw.tier;
      } else if (raw.tier !== undefined) {
        result.tier = raw.tier;
      }
    }

    if (!partial || raw.card !== undefined) {
      const rawCard = raw.card === undefined ? {} : raw.card;
      if (!(rawCard instanceof CharacterCard)) {
        PlainObjectCheck.assert(rawCard, fields.Card);
      }
      const rawCardObject = rawCard instanceof CharacterCard ? rawCard.toObject() : rawCard;
      result.card = new CharacterCard({
        ...rawCardObject,
        hiddenFeaturesKnownBy: [],
        filedFactIds: {},
      });
    }

    if (!partial || raw.knowledgeDomains !== undefined) {
      result.knowledgeDomains = raw.knowledgeDomains === undefined
        ? Object.freeze([])
        : WorldTemplate.normalizeKnowledgeDomains(raw.knowledgeDomains, fields.KnowledgeDomains);
    }

    const convertedPresets = [];
    if (!partial || raw.lorebookEntries !== undefined) {
      const rawLorebook = raw.lorebookEntries === undefined ? [] : raw.lorebookEntries;
      if (!Array.isArray(rawLorebook)) {
        throw new TypeError(messages.LorebookArray);
      }
      if (rawLorebook.length > settings.MaxLorebookEntries) {
        throw new RangeError(
          `${messages.LorebookMaxPrefix}${settings.MaxLorebookEntries}${messages.ItemsSuffix}`,
        );
      }
      const normalizedLorebook = [];
      for (const rawEntry of rawLorebook) {
        PlainObjectCheck.assert(rawEntry, fields.LorebookEntry, settings.AllowedLorebookEntryKeys);
        if (rawEntry.kind === EntryKind.Relationship) {
          if (typeof rawEntry.about !== settings.StringType) {
            throw new TypeError(CardEntryRules.Settings.Messages.notString(CardEntryRules.Settings.AboutField));
          }
          const aboutProblem = CardEntryRules.findAboutProblem(rawEntry.about);
          if (aboutProblem !== null) {
            throw new RangeError(aboutProblem);
          }
          const bond = CardEntryRules.checkText(rawEntry.text);
          convertedPresets.push(Object.freeze({
            toLabel: rawEntry.about.trim(),
            bond,
            temperature: settings.EmptyText,
            visibility: WorldStateVisibility.Hidden,
            pinned: true,
            facets: Object.freeze([]),
            milestones: Object.freeze([]),
          }));
          continue;
        }
        if (!settings.RoundKindSet.has(rawEntry.kind)) {
          throw new RangeError(messages.LorebookUnknownKind);
        }
        const about = CardEntryRules.checkAbout(rawEntry.kind, rawEntry.about);
        const text = CardEntryRules.checkText(rawEntry.text);
        normalizedLorebook.push(Object.freeze({ kind: rawEntry.kind, about, text }));
      }
      result.lorebookEntries = Object.freeze(normalizedLorebook);
    }

    if (!partial || raw.presetRelationships !== undefined || convertedPresets.length > settings.Zero) {
      const rawPresets = raw.presetRelationships === undefined ? [] : raw.presetRelationships;
      const validatedPresets = CharacterTemplate.validatePresetRelationships(rawPresets);
      const combinedPresets = [...validatedPresets, ...convertedPresets];
      CharacterTemplate.#assertUniquePresetTargets(combinedPresets);
      result.presetRelationships = Object.freeze(combinedPresets);
    }

    if (!partial) {
      if (raw.avatarToken === undefined) {
        result.avatarToken = CharacterTemplate.deriveAvatarToken(validatedName);
      } else {
        AvatarToken.label(raw.avatarToken);
        result.avatarToken = raw.avatarToken;
      }
    } else if (raw.avatarToken !== undefined) {
      AvatarToken.label(raw.avatarToken);
      result.avatarToken = raw.avatarToken;
    }

    if (!partial) {
      if (raw.avatarInitials === undefined) {
        result.avatarInitials = CharacterTemplate.deriveInitials(validatedName);
      } else {
        result.avatarInitials = CharacterTemplate.#validateSingleLineText(
          raw.avatarInitials,
          fields.AvatarInitials,
          settings.MaxAvatarInitialsLength,
        );
      }
    } else if (raw.avatarInitials !== undefined) {
      result.avatarInitials = CharacterTemplate.#validateSingleLineText(
        raw.avatarInitials,
        fields.AvatarInitials,
        settings.MaxAvatarInitialsLength,
      );
    }

    return Object.freeze(result);
  }

  /**
   * @param {unknown} raw
   * @returns {ReadonlyArray<Readonly<{toLabel: string, bond: string, temperature: string, visibility: string, pinned: boolean, facets: ReadonlyArray<Readonly<{kind: string, text: string, strength: string, visibility: string, pinned: boolean}>>, milestones: ReadonlyArray<Readonly<{summary: string, weight: string, day: number | null, sceneNumber: number | null, turnSeq: number | null, visibility: string, pinned: boolean}>>}>>}
   * @throws {TypeError | RangeError}
   */
  static validatePresetRelationships(raw) {
    const settings = CharacterTemplate.Settings;
    const fields = settings.Fields;
    const messages = settings.Messages;
    const wsLimits = WorldStateStore.Settings;
    if (!Array.isArray(raw)) {
      throw new TypeError(messages.PresetRelationshipsArray);
    }

    const normalized = [];
    for (const rawPreset of raw) {
      CharacterTemplate.#assertPresetPlainObject(
        rawPreset,
        fields.PresetRelationship,
        settings.AllowedPresetRelationshipKeys,
      );
      const toLabel = CharacterTemplate.#validateSingleLineText(
        rawPreset.toLabel,
        fields.PresetToLabel,
        wsLimits.MaxLabelLength,
      );
      const bond = CharacterTemplate.#validateSingleLineText(
        rawPreset.bond,
        fields.PresetBond,
        wsLimits.MaxBondLength,
      );

      let temperature = settings.EmptyText;
      if (rawPreset.temperature !== undefined) {
        if (typeof rawPreset.temperature !== settings.StringType) {
          throw new TypeError(`${fields.PresetTemperature}${messages.MustBeString}`);
        }
        if (rawPreset.temperature.trim().length > settings.Zero) {
          temperature = CharacterTemplate.#validateSingleLineText(
            rawPreset.temperature,
            fields.PresetTemperature,
            wsLimits.MaxTemperatureLength,
          );
        }
      }

      const visibility = rawPreset.visibility === undefined ? WorldStateVisibility.Hidden : rawPreset.visibility;
      if (typeof visibility !== settings.StringType) {
        throw new TypeError(`${fields.PresetVisibility}${messages.MustBeString}`);
      }
      WorldStateVisibility.label(visibility);

      const pinned = rawPreset.pinned === undefined ? true : rawPreset.pinned;
      if (typeof pinned !== settings.BooleanType) {
        throw new TypeError(`${fields.PresetPinned}${messages.MustBeBoolean}`);
      }

      const rawFacets = rawPreset.facets === undefined ? [] : rawPreset.facets;
      if (!Array.isArray(rawFacets)) {
        throw new TypeError(`${fields.PresetFacets}${messages.MustBeArray}`);
      }
      const normalizedFacets = [];
      for (const rawFacet of rawFacets) {
        CharacterTemplate.#assertPresetPlainObject(
          rawFacet,
          fields.PresetFacet,
          settings.AllowedPresetFacetKeys,
        );
        if (typeof rawFacet.kind !== settings.StringType) {
          throw new TypeError(`${fields.PresetFacetKind}${messages.MustBeString}`);
        }
        RelationshipFacetKind.label(rawFacet.kind);
        const facetText = CharacterTemplate.#validateSingleLineText(
          rawFacet.text,
          fields.PresetFacetText,
          wsLimits.MaxFacetTextLength,
        );
        const facetStrength = rawFacet.strength === undefined ? RelationshipFacetStrength.Steady : rawFacet.strength;
        if (typeof facetStrength !== settings.StringType) {
          throw new TypeError(`${fields.PresetFacetStrength}${messages.MustBeString}`);
        }
        RelationshipFacetStrength.label(facetStrength);
        const facetVisibility = rawFacet.visibility === undefined ? WorldStateVisibility.Hidden : rawFacet.visibility;
        if (typeof facetVisibility !== settings.StringType) {
          throw new TypeError(`${fields.PresetFacetVisibility}${messages.MustBeString}`);
        }
        WorldStateVisibility.label(facetVisibility);
        const facetPinned = rawFacet.pinned === undefined ? pinned : rawFacet.pinned;
        if (typeof facetPinned !== settings.BooleanType) {
          throw new TypeError(`${fields.PresetFacetPinned}${messages.MustBeBoolean}`);
        }
        normalizedFacets.push(Object.freeze({
          kind: rawFacet.kind,
          text: facetText,
          strength: facetStrength,
          visibility: facetVisibility,
          pinned: facetPinned,
        }));
      }

      const rawMilestones = rawPreset.milestones === undefined ? [] : rawPreset.milestones;
      if (!Array.isArray(rawMilestones)) {
        throw new TypeError(`${fields.PresetMilestones}${messages.MustBeArray}`);
      }
      const normalizedMilestones = [];
      for (const rawMilestone of rawMilestones) {
        CharacterTemplate.#assertPresetPlainObject(
          rawMilestone,
          fields.PresetMilestone,
          settings.AllowedPresetMilestoneKeys,
        );
        const summary = CharacterTemplate.#validateSingleLineText(
          rawMilestone.summary,
          fields.PresetMilestoneSummary,
          wsLimits.MaxMilestoneSummaryLength,
        );
        const weight = rawMilestone.weight === undefined ? RelationshipMilestoneWeight.Core : rawMilestone.weight;
        if (typeof weight !== settings.StringType) {
          throw new TypeError(`${fields.PresetMilestoneWeight}${messages.MustBeString}`);
        }
        RelationshipMilestoneWeight.label(weight);
        const day = CharacterTemplate.#validatePresetOptionalInteger(
          rawMilestone.day,
          fields.PresetMilestoneDay,
          settings.One,
        );
        const sceneNumber = CharacterTemplate.#validatePresetOptionalInteger(
          rawMilestone.sceneNumber,
          fields.PresetMilestoneSceneNumber,
          settings.One,
        );
        const turnSeq = CharacterTemplate.#validatePresetOptionalInteger(
          rawMilestone.turnSeq,
          fields.PresetMilestoneTurnSeq,
          settings.Zero,
        );
        const milestoneVisibility = rawMilestone.visibility === undefined
          ? WorldStateVisibility.Hidden
          : rawMilestone.visibility;
        if (typeof milestoneVisibility !== settings.StringType) {
          throw new TypeError(`${fields.PresetMilestoneVisibility}${messages.MustBeString}`);
        }
        WorldStateVisibility.label(milestoneVisibility);
        const milestonePinned = rawMilestone.pinned === undefined ? pinned : rawMilestone.pinned;
        if (typeof milestonePinned !== settings.BooleanType) {
          throw new TypeError(`${fields.PresetMilestonePinned}${messages.MustBeBoolean}`);
        }
        normalizedMilestones.push(Object.freeze({
          summary,
          weight,
          day,
          sceneNumber,
          turnSeq,
          visibility: milestoneVisibility,
          pinned: milestonePinned,
        }));
      }

      normalized.push(Object.freeze({
        toLabel,
        bond,
        temperature,
        visibility,
        pinned,
        facets: Object.freeze(normalizedFacets),
        milestones: Object.freeze(normalizedMilestones),
      }));
    }
    CharacterTemplate.#assertUniquePresetTargets(normalized);
    return Object.freeze(normalized);
  }

  /**
   * @param {string} rawLabel
   * @returns {string | null}
   * @throws {TypeError}
   */
  static normalizePresetTarget(rawLabel) {
    const settings = CharacterTemplate.Settings;
    const normalized = ScribeText.normaliseName(rawLabel);
    const bareLetters = normalized.replace(settings.NonNameTokenPattern, settings.EmptyText);
    if (bareLetters === settings.BareArticle || !settings.NameCharPattern.test(normalized)) {
      return null;
    }
    return normalized;
  }

  /**
   * @param {ReadonlyArray<{toLabel: string}>} presets
   * @returns {void}
   * @throws {RangeError}
   */
  static #assertUniquePresetTargets(presets) {
    const settings = CharacterTemplate.Settings;
    const seenTargets = new Set();
    for (const preset of presets) {
      const normalizedTarget = CharacterTemplate.normalizePresetTarget(preset.toLabel);
      if (normalizedTarget === null) {
        throw new RangeError(settings.Messages.PresetToLabelNeedsName);
      }
      if (seenTargets.has(normalizedTarget)) {
        throw new RangeError(settings.Messages.PresetDuplicateTarget);
      }
      seenTargets.add(normalizedTarget);
    }
  }

  /**
   * @param {unknown} value
   * @param {string} label
   * @param {ReadonlyArray<string>} allowedKeys
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPresetPlainObject(value, label, allowedKeys) {
    const settings = CharacterTemplate.Settings;
    const messages = settings.Messages;
    if (!CharacterCard.isPlainObject(value)) {
      throw new TypeError(`${label}${messages.MustBePlainObject}`);
    }
    if (Object.getOwnPropertySymbols(value).length > settings.Zero) {
      throw new TypeError(`${label}${messages.UnsupportedSymbolKeysSuffix}`);
    }
    for (const key of Object.keys(value)) {
      if (!allowedKeys.includes(key)) {
        throw new TypeError(`${messages.UnknownFieldPrefix}${label}${messages.UnknownFieldMid}${key}`);
      }
    }
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} minValue
   * @returns {number | null}
   * @throws {TypeError | RangeError}
   */
  static #validatePresetOptionalInteger(value, fieldName, minValue) {
    const settings = CharacterTemplate.Settings;
    const messages = settings.Messages;
    if (value === undefined || value === null) {
      return null;
    }
    if (typeof value !== settings.NumberType) {
      throw new TypeError(`${fieldName}${messages.MustBeNumberOrNull}`);
    }
    if (!Number.isInteger(value) || value < minValue) {
      throw new RangeError(`${fieldName}${messages.MustBeIntegerAtLeastPrefix}${minValue}.`);
    }
    return value;
  }

  /**
   * @param {unknown} rawSlug
   * @returns {string}
   * @throws {RangeError}
   */
  static #validateSlug(rawSlug) {
    const settings = CharacterTemplate.Settings;
    if (typeof rawSlug !== settings.StringType || !settings.SlugPattern.test(rawSlug)) {
      throw new RangeError(`${settings.Messages.InvalidSlugPrefix}${String(rawSlug)}`);
    }
    if (rawSlug === settings.NarratorSlug) {
      throw new RangeError(settings.Messages.ReservedNarratorSlug);
    }
    return rawSlug;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #validateSingleLineText(value, fieldName, maxLength) {
    const settings = CharacterTemplate.Settings;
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
    const length = Array.from(trimmed).length;
    if (length < settings.One || length > maxLength) {
      throw new RangeError(
        `${fieldName}${messages.LengthRangePrefix}${settings.One}${messages.LengthRangeMid}${maxLength}${messages.LengthRangeSuffix}`,
      );
    }
    return trimmed;
  }
}
