import { ProseDials } from '../engine/ProseDials.mjs';
import { CampaignVisualStyle } from './CampaignVisualStyle.mjs';
import { EncounterConfig } from './EncounterConfig.mjs';
import { PlainObjectCheck } from './PlainObjectCheck.mjs';
import { WorldTemplate } from './WorldTemplate.mjs';
import { BuilderSection } from './enums/BuilderSection.mjs';
import { AmbienceCadence } from './enums/AmbienceCadence.mjs';
import { CampaignType } from './enums/CampaignType.mjs';

export class BuilderDraft {
  static Settings = Object.freeze({
    MaxTitleLength: 120,
    MaxWorldDirectionLength: 2000,
    MaxDraftJsonBytes: 900 * 1024,
    Zero: 0,
    EmptyText: '',
    Space: ' ',
    Dot: '.',
    StringType: 'string',
    BooleanType: 'boolean',
    Utf8Encoding: 'utf8',
    SingleLineForbiddenPattern: WorldTemplate.Settings.GlossaryForbiddenPattern,
    SingleLineForbiddenGlobalPattern: WorldTemplate.Settings.GlossaryForbiddenGlobalPattern,
    MultilineControlForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/,
    AllowedCreatePatchKeys: Object.freeze(['title', 'campaignType', 'activeSection', 'draft']),
    AllowedDuplicateKeys: Object.freeze(['title']),
    AllowedValidateOptionsKeys: Object.freeze(['partial']),
    AllowedDraftKeys: Object.freeze([
      'campaignType',
      'generatorModelOverride',
      'scenario',
      'playerIncluded',
      'playerNameHint',
      'playerConcept',
      'player',
      'cast',
      'world',
      'opening',
      'cadence',
      'models',
      'ruleToggles',
      'worldDefault',
      'worldDefaultExplicit',
      'worldDefaultVariants',
    ]),
    PlainObjectDraftKeys: Object.freeze([
      'scenario',
      'player',
      'world',
      'opening',
      'cadence',
      'models',
      'worldDefaultVariants',
    ]),
    ArrayDraftKeys: Object.freeze(['cast', 'ruleToggles']),
    StringDraftKeys: Object.freeze(['generatorModelOverride', 'playerNameHint', 'playerConcept', 'worldDefault']),
    BooleanDraftKeys: Object.freeze(['playerIncluded', 'worldDefaultExplicit']),
    Fields: Object.freeze({
      DraftPayload: 'builderDraft',
      ValidateOptions: 'validateInput options',
      Title: 'title',
      CampaignType: 'campaignType',
      ActiveSection: 'activeSection',
      Draft: 'draft',
      Scenario: 'scenario',
      AmbienceCadence: 'ambienceCadence',
      WorldDirection: 'worldDirection',
    }),
    Messages: Object.freeze({
      PartialNotBoolean: 'partial must be a boolean.',
      MustBeString: ' must be a string.',
      MustBeWellFormed: ' must be well-formed text.',
      MustBeBoolean: ' must be a boolean.',
      MustBeArray: ' must be an array.',
      ForbiddenSingleLine: ' must not contain <, >, or control characters.',
      ForbiddenMultilineControl: ' must not contain NUL or control characters.',
      MaxLengthPrefix: ' must be at most ',
      MaxLengthSuffix: ' characters.',
      MaxDraftBytesPrefix: 'draft JSON exceeds maximum size of ',
      MaxDraftBytesSuffix: ' bytes.',
    }),
  });

  /**
   * @returns {Record<string, unknown>}
   */
  static emptyDraft() {
    const settings = BuilderDraft.Settings;
    return {
      campaignType: CampaignType.Ensemble,
      generatorModelOverride: settings.EmptyText,
      scenario: {},
      playerIncluded: false,
      playerNameHint: settings.EmptyText,
      playerConcept: settings.EmptyText,
      player: {},
      cast: [],
      world: {},
      opening: {},
      cadence: {},
      models: {},
      ruleToggles: [],
      worldDefault: settings.EmptyText,
      worldDefaultExplicit: false,
      worldDefaultVariants: {},
    };
  }

  /**
   * @param {unknown} rawTitle
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static validateTitle(rawTitle) {
    const settings = BuilderDraft.Settings;
    const fields = settings.Fields;
    const messages = settings.Messages;

    if (typeof rawTitle !== settings.StringType) {
      throw new TypeError(`${fields.Title}${messages.MustBeString}`);
    }
    if (!rawTitle.isWellFormed()) {
      throw new RangeError(`${fields.Title}${messages.MustBeWellFormed}`);
    }
    if (settings.SingleLineForbiddenPattern.test(rawTitle)) {
      throw new RangeError(`${fields.Title}${messages.ForbiddenSingleLine}`);
    }
    const trimmed = rawTitle.trim();
    if (Array.from(trimmed).length > settings.MaxTitleLength) {
      throw new RangeError(
        `${fields.Title}${messages.MaxLengthPrefix}${settings.MaxTitleLength}${messages.MaxLengthSuffix}`,
      );
    }
    return trimmed;
  }

  /**
   * @param {Record<string, unknown>} draft
   * @returns {string | null}
   */
  static deriveTitleFromDraft(draft) {
    const settings = BuilderDraft.Settings;
    if (
      !EncounterConfig.isPlainObject(draft) ||
      !EncounterConfig.isPlainObject(draft.scenario) ||
      typeof draft.scenario.title !== settings.StringType
    ) {
      return null;
    }
    const sanitized = draft.scenario.title
      .toWellFormed()
      .replace(settings.SingleLineForbiddenGlobalPattern, settings.Space)
      .trim();
    return Array.from(sanitized)
      .slice(settings.Zero, settings.MaxTitleLength)
      .join(settings.EmptyText)
      .trim();
  }

  /**
   * @param {unknown} raw
   * @param {{partial?: boolean}} [options]
   * @returns {Readonly<Record<string, unknown>>}
   * @throws {TypeError | RangeError}
   */
  static validateInput(raw, options = {}) {
    const settings = BuilderDraft.Settings;
    const fields = settings.Fields;
    const messages = settings.Messages;

    PlainObjectCheck.assert(options, fields.ValidateOptions, settings.AllowedValidateOptionsKeys);
    const { partial = false } = options;
    if (typeof partial !== settings.BooleanType) {
      throw new TypeError(messages.PartialNotBoolean);
    }

    PlainObjectCheck.assert(raw, fields.DraftPayload, settings.AllowedCreatePatchKeys);
    const result = {};

    if (raw.title !== undefined) {
      result.title = BuilderDraft.validateTitle(raw.title);
    }

    if (raw.campaignType !== undefined) {
      if (typeof raw.campaignType !== settings.StringType) {
        throw new TypeError(`${fields.CampaignType}${messages.MustBeString}`);
      }
      CampaignType.label(raw.campaignType);
      result.campaignType = raw.campaignType;
    }

    if (raw.activeSection !== undefined) {
      if (typeof raw.activeSection !== settings.StringType) {
        throw new TypeError(`${fields.ActiveSection}${messages.MustBeString}`);
      }
      BuilderSection.label(raw.activeSection);
      result.activeSection = raw.activeSection;
    }

    if (raw.draft !== undefined) {
      PlainObjectCheck.assert(raw.draft, fields.Draft, settings.AllowedDraftKeys);

      if (raw.draft.campaignType !== undefined) {
        const draftCampaignTypeField = `${fields.Draft}${settings.Dot}${fields.CampaignType}`;
        if (typeof raw.draft.campaignType !== settings.StringType) {
          throw new TypeError(`${draftCampaignTypeField}${messages.MustBeString}`);
        }
        CampaignType.label(raw.draft.campaignType);
      }

      for (const objectKey of settings.PlainObjectDraftKeys) {
        if (raw.draft[objectKey] !== undefined) {
          PlainObjectCheck.assert(raw.draft[objectKey], `${fields.Draft}${settings.Dot}${objectKey}`);
        }
      }

      let normalizedVisualStyle = null;
      if (
        raw.draft.scenario !== undefined &&
        raw.draft.scenario.visualStyle !== undefined
      ) {
        normalizedVisualStyle = CampaignVisualStyle.normalize(raw.draft.scenario.visualStyle);
      }

      if (
        raw.draft.scenario !== undefined &&
        raw.draft.scenario.ambienceCadence !== undefined
      ) {
        const ambienceField = `${fields.Draft}${settings.Dot}${fields.Scenario}${settings.Dot}${fields.AmbienceCadence}`;
        if (typeof raw.draft.scenario.ambienceCadence !== settings.StringType) {
          throw new TypeError(`${ambienceField}${messages.MustBeString}`);
        }
        AmbienceCadence.label(raw.draft.scenario.ambienceCadence);
      }

      if (
        raw.draft.scenario !== undefined &&
        raw.draft.scenario.worldDirection !== undefined
      ) {
        const worldDirectionField = `${fields.Draft}${settings.Dot}${fields.Scenario}${settings.Dot}${fields.WorldDirection}`;
        const rawWorldDirection = raw.draft.scenario.worldDirection;
        if (typeof rawWorldDirection !== settings.StringType) {
          throw new TypeError(`${worldDirectionField}${messages.MustBeString}`);
        }
        if (!rawWorldDirection.isWellFormed()) {
          throw new RangeError(`${worldDirectionField}${messages.MustBeWellFormed}`);
        }
        if (settings.MultilineControlForbiddenPattern.test(rawWorldDirection)) {
          throw new RangeError(`${worldDirectionField}${messages.ForbiddenMultilineControl}`);
        }
        if (Array.from(rawWorldDirection).length > settings.MaxWorldDirectionLength) {
          throw new RangeError(
            `${worldDirectionField}${messages.MaxLengthPrefix}${settings.MaxWorldDirectionLength}${messages.MaxLengthSuffix}`,
          );
        }
      }

      let normalizedProseDials = null;
      const presentDialKeys = [];
      if (raw.draft.scenario !== undefined) {
        const dialPatch = {};
        for (const dialKey of ProseDials.Settings.DialKeys) {
          if (Object.hasOwn(raw.draft.scenario, dialKey) && raw.draft.scenario[dialKey] !== undefined) {
            dialPatch[dialKey] = raw.draft.scenario[dialKey];
            presentDialKeys.push(dialKey);
          }
        }
        if (presentDialKeys.length > settings.Zero) {
          normalizedProseDials = ProseDials.validateCampaignDials(dialPatch);
        }
      }

      for (const arrayKey of settings.ArrayDraftKeys) {
        if (raw.draft[arrayKey] !== undefined && !Array.isArray(raw.draft[arrayKey])) {
          throw new TypeError(`${fields.Draft}${settings.Dot}${arrayKey}${messages.MustBeArray}`);
        }
      }

      for (const stringKey of settings.StringDraftKeys) {
        if (raw.draft[stringKey] !== undefined && typeof raw.draft[stringKey] !== settings.StringType) {
          throw new TypeError(`${fields.Draft}${settings.Dot}${stringKey}${messages.MustBeString}`);
        }
      }

      for (const booleanKey of settings.BooleanDraftKeys) {
        if (raw.draft[booleanKey] !== undefined && typeof raw.draft[booleanKey] !== settings.BooleanType) {
          throw new TypeError(`${fields.Draft}${settings.Dot}${booleanKey}${messages.MustBeBoolean}`);
        }
      }

      const serializedDraft = JSON.stringify(raw.draft);
      if (Buffer.byteLength(serializedDraft, settings.Utf8Encoding) > settings.MaxDraftJsonBytes) {
        throw new RangeError(
          `${messages.MaxDraftBytesPrefix}${settings.MaxDraftJsonBytes}${messages.MaxDraftBytesSuffix}`,
        );
      }
      result.draft = JSON.parse(serializedDraft);
      if (normalizedVisualStyle !== null && result.draft.scenario !== undefined) {
        result.draft.scenario.visualStyle = { ...normalizedVisualStyle };
      }
      if (normalizedProseDials !== null && result.draft.scenario !== undefined) {
        for (const dialKey of presentDialKeys) {
          result.draft.scenario[dialKey] = normalizedProseDials[dialKey];
        }
      }
    }

    if (!partial) {
      const draftWasOmitted = result.draft === undefined;
      if (draftWasOmitted) {
        result.draft = BuilderDraft.emptyDraft();
      }
      if (result.activeSection === undefined) {
        result.activeSection = BuilderSection.Scenario;
      }
      if (result.campaignType === undefined) {
        result.campaignType = typeof result.draft.campaignType === settings.StringType
          ? result.draft.campaignType
          : CampaignType.Ensemble;
      }
      if (result.title === undefined) {
        result.title = BuilderDraft.deriveTitleFromDraft(result.draft) ?? settings.EmptyText;
      }
      if (draftWasOmitted) {
        result.draft.campaignType = result.campaignType;
        if (result.title.length > settings.Zero) {
          result.draft.scenario.title = result.title;
        }
      }
    }

    return Object.freeze(result);
  }
}
