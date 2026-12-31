import { BuilderDraftState } from './BuilderDraftState.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { ModelCatalogView } from './ModelCatalogView.mjs';
import { ProseDialOptions } from './ProseDialOptions.mjs';
import { WorldDefaultChoices } from './WorldDefaultChoices.mjs';

export class BuilderScenarioSection {
  static Settings = Object.freeze({
    Empty: '',
    Zero: 0,
    One: 1,
    DecimalRadix: 10,
    CompactRows: 2,
    TextareaRows: 3,
    ProseRows: 4,
    AbortErrorName: 'AbortError',
    RequiredStar: '*',
    SlashSep: ' / ',
    CounterSlash: '/',
    DigitsPattern: /^\d+$/,
    AiPanelKey: 'scenario_ai',
    ProseDialsKey: 'prose_dials',
    ModelsCadenceKey: 'models_cadence',
    ValueType: Object.freeze({
      Object: 'object',
      String: 'string',
      Number: 'number',
      Function: 'function',
      Undefined: 'undefined',
    }),
    BannerLevel: Object.freeze({
      Success: 'success',
      Danger: 'danger',
    }),
    Tag: Object.freeze({
      Div: 'div',
      Section: 'section',
      HeadingThree: 'h3',
      Span: 'span',
      Paragraph: 'p',
      Label: 'label',
      Input: 'input',
      Textarea: 'textarea',
      Select: 'select',
      Option: 'option',
      Button: 'button',
      Datalist: 'datalist',
    }),
    InputType: Object.freeze({
      Text: 'text',
      Number: 'number',
      Button: 'button',
      Checkbox: 'checkbox',
    }),
    Event: Object.freeze({
      Input: 'input',
      Change: 'change',
      Click: 'click',
    }),
    Attr: Object.freeze({
      For: 'for',
      List: 'list',
      AriaHidden: 'aria-hidden',
      AriaRequired: 'aria-required',
      True: 'true',
    }),
    Ids: Object.freeze({
      CampaignType: BuilderDraftState.FieldIds.CampaignType,
      Title: BuilderDraftState.FieldIds.ScenarioTitle,
      Premise: 'builder-scenario-premise',
      SecretPremise: 'builder-scenario-secret-premise',
      StyleNotes: 'builder-scenario-style',
      WorldDirection: BuilderDraftState.FieldIds.ScenarioWorldDirection,
      WorldDirectionCounter: 'builder-world-direction-counter',
      VisualStylePreset: BuilderDraftState.FieldIds.VisualStylePreset,
      VisualStyleAspect: BuilderDraftState.FieldIds.VisualStyleAspect,
      VisualStyleCustom: BuilderDraftState.FieldIds.VisualStyleCustom,
      ReplyLength: 'builder-scenario-reply-length',
      ProsePov: 'builder-scenario-prose-pov',
      ProseTense: 'builder-scenario-prose-tense',
      ContentCeiling: 'builder-scenario-content-ceiling',
      RefusalPolicy: 'builder-scenario-refusal-policy',
      DirectorInitiative: 'builder-scenario-director-initiative',
      ProseSample: BuilderDraftState.FieldIds.ScenarioProseSample,
      ProseCounter: 'builder-prose-sample-counter',
      ProseDialsSection: BuilderDraftState.FieldIds.ProseDialsSection,
      ProseDialsBadge: 'builder-prose-dials-badge',
      ProsePresetPrefix: 'builder-prose-preset-',
      ProseResetDialsBtn: 'builder-prose-reset-dials-btn',
      StyleAnchor: BuilderDraftState.FieldIds.ScenarioStyleAnchor,
      ProseDensity: BuilderDraftState.FieldIds.ScenarioProseDensity,
      VocabularyRegister: BuilderDraftState.FieldIds.ScenarioVocabularyRegister,
      ShowTell: BuilderDraftState.FieldIds.ScenarioShowTell,
      PovTightness: BuilderDraftState.FieldIds.ScenarioPovTightness,
      GenreFlavor: BuilderDraftState.FieldIds.ScenarioGenreFlavor,
      AvoidWords: BuilderDraftState.FieldIds.ScenarioAvoidWords,
      SessionFocus: BuilderDraftState.FieldIds.ScenarioSessionFocus,
      AiSection: 'builder-scenario-ai-section',
      PlotIdea: 'builder-plot-idea',
      HooksCount: 'builder-hooks-count',
      ModelOverride: 'builder-model-override',
      ModelOptions: 'builder-model-options',
      GenerateScenarioBtn: 'builder-generate-scenario-btn',
      HookInputPrefix: BuilderDraftState.FieldIds.HookInputPrefix,
      HookRemovePrefix: 'builder-hook-remove-',
      AddHookBtn: 'builder-add-hook-btn',
      ModelsCadenceSection: 'builder-models-cadence-section',
      CadencePrefix: BuilderDraftState.FieldIds.CadencePrefix,
      ModelSlotPrefix: 'builder-model-slot-',
      WorldDefault: 'builder-world-default',
      WorldDefaultExplicit: 'builder-world-default-explicit',
      WorldVariantPrefix: 'builder-world-variant-',
      AmbienceCadence: 'builder-scenario-ambience-cadence',
    }),
    CadenceFields: Object.freeze([
      Object.freeze({ key: 'scribeInterval', label: 'Scribe interval (turns, 0 = off)', placeholder: 'Default from settings' }),
      Object.freeze({ key: 'timeRollOdds', label: 'Time roll odds (0 = manual)', placeholder: 'Default from protocol' }),
      Object.freeze({ key: 'encounterPublicOdds', label: 'Public encounter odds (1 in N)', placeholder: 'Default from settings' }),
      Object.freeze({ key: 'encounterPrivateOdds', label: 'Private encounter odds (1 in N)', placeholder: 'Default from settings' }),
    ]),
    Css: Object.freeze({
      Stack: 'builder-section-stack',
      Card: 'builder-section-card',
      SectionTitle: 'section-title',
      GridTwo: 'form-grid-two',
      FieldGroup: 'field-group',
      FieldLabelRow: 'template-field-label-row',
      FieldLabel: 'field-label',
      FieldControl: 'field-control',
      CheckboxRow: 'checkbox-row',
      RequiredMarker: 'required-marker',
      Counter: 'template-char-counter builder-prose-counter',
      HookRow: 'builder-hook-row',
      ActionsEnd: 'action-row-end',
      Hint: 'field-hint',
      Meta: 'item-meta',
      ButtonSecondary: 'btn btn-secondary',
      ButtonSecondaryLoading: 'btn btn-secondary is-loading',
      ButtonSecondaryCompact: 'btn btn-secondary btn-compact',
      ButtonDangerCompact: 'btn is-danger btn-compact',
      ProseDialsSummary: 'card-section-title builder-prose-dials-summary',
      ProseDialsBadge: 'prose-dials-badge',
      ProseDialsBadgeActive: 'prose-dials-badge is-active',
      ProseDialsGrid: 'prose-dials-grid',
      PresetPillBar: 'preset-pill-bar',
      StylePillBase: 'style-pill',
      StylePillTokenPrefix: 'style-pill--',
    }),
    Text: Object.freeze({
      CoreHeading: 'Scenario & Premise',
      CampaignTypeLabel: 'Campaign type',
      TitleLabel: 'Title',
      TitlePlaceholder: 'Campaign title',
      PremiseLabel: 'Public premise',
      PremisePlaceholder: 'Setting, core stakes, and starting situation visible to cast',
      SecretPremiseLabel: 'Secret premise (hidden from cast)',
      SecretPremisePlaceholder: 'Private setup, hidden backstory, or GM secrets NPCs do not know yet',
      StyleNotesLabel: 'Style notes',
      StyleNotesPlaceholder: 'Tone, prose pacing, and style instructions',
      WorldDirectionLabel: 'World direction (optional)',
      WorldDirectionPlaceholder: 'Standing world-building norms for the AI, e.g. "Everyone initiates casually; keep everyday conversation natural during intimacy; beastkin speak haughtily"',
      VisualStyleHeading: 'Visual Style (Scenes & Avatars)',
      VisualStylePresetLabel: 'Style preset',
      VisualStyleAspectLabel: 'Default aspect ratio',
      VisualStyleCustomLabel: 'Custom visual style notes',
      VisualStyleCustomPlaceholder: 'Optional recurring art notes for scene images and portraits (max 500 chars)',
      ProseHeading: 'Prose Controls & Policy',
      ReplyLengthLabel: 'Reply length',
      ReplyLengthHint: 'The most a turn may run. The Director decides each turn how much the moment needs.',
      ProsePovLabel: 'POV',
      ProseTenseLabel: 'Tense',
      ContentCeilingLabel: 'Content ceiling',
      RefusalPolicyLabel: 'Refusal policy',
      DirectorInitiativeLabel: 'Director initiative',
      DirectorInitiativeHint: 'How proactively the Director drives NPCs, active opposition, and scene transitions. Lower it as the player character takes the lead.',
      ProseSampleLabel: 'Prose sample (optional)',
      ProseSamplePlaceholder: 'Optional 1-2 paragraph example of narrative style and cadence (max 2,000 chars)',
      ProseDialsTitle: 'Prose dials (optional)',
      ResetDials: 'Reset dials',
      ProseDensityLabel: 'Prose density',
      VocabularyRegisterLabel: 'Vocabulary register',
      ShowTellLabel: 'Show / tell',
      PovTightnessLabel: 'POV tightness',
      StyleAnchorLabel: 'Style anchor',
      StyleAnchorPlaceholder: 'Optional author, voice, or cadence touchstone (max 200 chars)',
      GenreFlavorLabel: 'Genre flavor',
      GenreFlavorPlaceholder: 'Optional genre notes & tone cues (max 300 chars)',
      SessionFocusLabel: 'Session focus',
      SessionFocusPlaceholder: 'Optional arc focus for the opening session (max 300 chars)',
      AvoidWordsLabel: 'Avoid words',
      AvoidWordsPlaceholder: 'Comma-separated stale words to avoid (up to 20 terms)',
      HooksHeading: 'Story Hooks',
      AiSectionTitle: 'AI Generate Scenario & Hooks',
      PlotIdeaLabel: 'Plot idea',
      PlotIdeaPlaceholder: 'Describe your core premise, genre, conflict, and tone...',
      HooksCountLabel: 'Hooks to generate (1-10)',
      ModelOverrideLabel: 'Generator model override (optional)',
      ModelOverridePlaceholder: 'Director slot (default)',
      GenerateScenario: 'Generate Scenario & Hooks',
      Generating: 'Generating...',
      HookPlaceholder: 'Story hook',
      AddHook: '+ Add Hook',
      Remove: 'Remove',
      EmptyHooks: 'No story hooks yet. Add hooks manually or generate them with AI.',
      ModelsCadenceTitle: 'Models & Cadence (optional)',
      ModelsHint: 'Leave a slot blank to inherit global settings. Image-only models are hidden.',
      ModelDefaultOption: 'Inherit global default',
      ModelHiddenOption: 'Current model (filtered)',
      SoloScribeHint: 'Solo campaigns do not run the Scribe (always 0).',
      ScenarioGeneratedSuccess: 'Generated scenario and story hooks.',
      WorldDefaultLabel: 'World default',
      WorldDefaultExplicitLabel: 'Include explicit world defaults (consenting adults only)',
      LoadingWorldDefaults: 'Loading world defaults...',
      AmbienceCadenceLabel: 'Ambience',
      AmbienceCadenceHint: 'Steady keeps background life moving on every beat/scene turn.',
    }),
    Errors: Object.freeze({
      Options: 'BuilderScenarioSection options must be a plain object.',
      Api: 'BuilderScenarioSection api instance is required.',
      PlotIdeaRequired: 'Plot idea is required to generate a scenario.',
      HooksCountInvalid: `Hooks count must be an integer between ${BuilderDraftState.Limits.MinHooksGenerate} and ${BuilderDraftState.Limits.MaxHooksGenerate}.`,
    }),
  });

  #documentRef;
  #api;
  #getCatalog;
  #onDraftMutated;
  #onRerender;
  #onAlert;
  #isOpenCheck;

  #openKeys = new Set();
  #generation = BuilderScenarioSection.Settings.Zero;
  #activeAbort = null;
  #generating = false;
  #worldSets = null;
  #worldSetsLoading = false;
  #worldSetsFailed = false;
  #worldSetsAbort = null;
  #worldSetsGeneration = BuilderScenarioSection.Settings.Zero;
  #worldDefaultExplicitManual = false;
  #lastDraft = null;

  /**
   * @param {{documentRef?: Document | null, api: object, getCatalog?: (() => object | null) | null, onDraftMutated?: (() => void) | null, onRerender?: ((focusId?: string) => void) | null, onAlert?: ((message: string, level?: string) => void) | null, isOpenCheck?: (() => boolean) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const cfg = BuilderScenarioSection.Settings;
    if (options === null || typeof options !== cfg.ValueType.Object || Array.isArray(options)) {
      throw new TypeError(cfg.Errors.Options);
    }
    const {
      documentRef = null,
      api,
      getCatalog = null,
      onDraftMutated = null,
      onRerender = null,
      onAlert = null,
      isOpenCheck = null,
    } = options;
    if (api === null || typeof api !== cfg.ValueType.Object) {
      throw new TypeError(cfg.Errors.Api);
    }
    this.#documentRef = documentRef ?? (typeof document !== cfg.ValueType.Undefined ? document : null);
    this.#api = api;
    this.#getCatalog = typeof getCatalog === cfg.ValueType.Function ? getCatalog : () => null;
    this.#onDraftMutated = typeof onDraftMutated === cfg.ValueType.Function ? onDraftMutated : () => {};
    this.#onRerender = typeof onRerender === cfg.ValueType.Function ? onRerender : () => {};
    this.#onAlert = typeof onAlert === cfg.ValueType.Function ? onAlert : () => {};
    this.#isOpenCheck = typeof isOpenCheck === cfg.ValueType.Function ? isOpenCheck : () => true;
  }

  /**
   * @returns {void}
   */
  expandModelsCadence() {
    this.#openKeys.add(BuilderScenarioSection.Settings.ModelsCadenceKey);
  }

  /**
   * @returns {void}
   */
  expandProseDials() {
    this.#openKeys.add(BuilderScenarioSection.Settings.ProseDialsKey);
  }

  /**
   * @returns {void}
   */
  close() {
    this.#generation += BuilderScenarioSection.Settings.One;
    this.#generating = false;
    if (this.#activeAbort !== null && !this.#activeAbort.signal.aborted) {
      this.#activeAbort.abort();
    }
    this.#activeAbort = null;
    this.#worldSetsGeneration += BuilderScenarioSection.Settings.One;
    this.#worldSetsLoading = false;
    this.#worldSetsFailed = false;
    this.#worldSetsAbort?.abort();
    this.#worldSetsAbort = null;
    this.#worldDefaultExplicitManual = false;
    this.#lastDraft = null;
  }

  /**
   * @returns {void}
   */
  destroy() {
    this.close();
    this.#openKeys.clear();
  }

  /**
   * @param {HTMLElement} container
   * @param {Record<string, unknown>} draft
   * @param {{disabled?: boolean}} [options]
   * @returns {void}
   */
  render(container, draft, { disabled = false } = {}) {
    if (this.#documentRef === null || container === null) {
      return;
    }
    if (this.#lastDraft !== draft) {
      this.#lastDraft = draft;
      this.#worldDefaultExplicitManual = false;
    }
    const cfg = BuilderScenarioSection.Settings;
    const limits = BuilderDraftState.Limits;
    const isBusy = disabled || this.#generating;
    const catalog = this.#getCatalog();
    const eligibleModels = ModelCatalogView.matchingModels(catalog, cfg.Empty, {
      excludeImageOnly: true,
      imageCapableOnly: false,
    });

    const stack = this.#documentRef.createElement(cfg.Tag.Div);
    stack.className = cfg.Css.Stack;

    const coreCard = this.#documentRef.createElement(cfg.Tag.Section);
    coreCard.className = cfg.Css.Card;
    const coreTitle = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    coreTitle.className = cfg.Css.SectionTitle;
    coreTitle.textContent = cfg.Text.CoreHeading;
    coreCard.append(coreTitle);

    const coreTopGrid = this.#documentRef.createElement(cfg.Tag.Div);
    coreTopGrid.className = cfg.Css.GridTwo;

    const typeSelect = this.#createSelect({
      id: cfg.Ids.CampaignType,
      value: draft.campaignType,
      options: BuilderDraftState.CampaignTypeOptions,
      disabled: isBusy,
      onChange: (nextType) => {
        draft.campaignType = nextType;
        this.#onDraftMutated();
        this.#onRerender(cfg.Ids.CampaignType);
      },
    });
    const titleInput = this.#createTextControl({
      id: cfg.Ids.Title,
      value: draft.scenario.title,
      disabled: isBusy,
      required: true,
      maxLength: limits.MaxTitleLength,
      placeholder: cfg.Text.TitlePlaceholder,
      onInput: (nextVal) => {
        draft.scenario.title = nextVal;
        this.#onDraftMutated();
      },
    });
    coreTopGrid.append(
      this.#createField(cfg.Text.CampaignTypeLabel, typeSelect),
      this.#createField(cfg.Text.TitleLabel, titleInput, { required: true }),
    );
    coreCard.append(coreTopGrid);

    const worldGrid = this.#documentRef.createElement(cfg.Tag.Div);
    worldGrid.className = cfg.Css.GridTwo;

    if (typeof this.#api.getWorldDefaultSets === cfg.ValueType.Function) {
      if (this.#worldSets === null && !this.#worldSetsLoading && !this.#worldSetsFailed) {
        const controller = new AbortController();
        const generation = this.#worldSetsGeneration;
        this.#worldSetsAbort = controller;
        this.#worldSetsLoading = true;
        /**
         * @returns {Promise<void>}
         */
        void (async () => {
          try {
            const response = await this.#api.getWorldDefaultSets({ signal: controller.signal });
            if (this.#isStaleWorldSetsAnswer(generation)) {
              return;
            }
            this.#worldSets = Array.isArray(response.sets) ? response.sets : WorldDefaultChoices.Settings.NoSets;
          } catch (loadError) {
            if (this.#isStaleWorldSetsAnswer(generation)) {
              return;
            }
            this.#worldSetsFailed = true;
            this.#onAlert(ErrorText.of(loadError), cfg.BannerLevel.Danger);
          } finally {
            if (generation === this.#worldSetsGeneration) {
              this.#worldSetsAbort = null;
              this.#worldSetsLoading = false;
              if (this.#isOpenCheck()) {
                this.#onRerender();
              }
            }
          }
        })();
      }

      if (this.#worldSetsLoading) {
        worldGrid.append(
          this.#createField(cfg.Text.WorldDefaultLabel, this.#createHint(cfg.Text.LoadingWorldDefaults)),
        );
      } else {
        const setOptions = WorldDefaultChoices.setOptions(this.#worldSets);
        if (draft.worldDefault !== cfg.Empty && !setOptions.some((option) => option.value === draft.worldDefault)) {
          setOptions.push({ value: draft.worldDefault, label: draft.worldDefault });
        }
        const setSelect = this.#createSelect({
          id: cfg.Ids.WorldDefault,
          value: draft.worldDefault,
          options: setOptions,
          disabled: isBusy,
          onChange: (nextSet) => {
            draft.worldDefault = nextSet;
            draft.worldDefaultVariants = {};
            if (nextSet === cfg.Empty) {
              draft.worldDefaultExplicit = false;
              this.#worldDefaultExplicitManual = false;
            } else if (!this.#worldDefaultExplicitManual) {
              draft.worldDefaultExplicit = BuilderDraftState.usesExplicitWorldDefaults(
                draft.scenario.contentCeiling,
              );
            }
            this.#onDraftMutated();
            this.#onRerender(cfg.Ids.WorldDefault);
          },
        });
        const worldDefaultField = this.#createField(cfg.Text.WorldDefaultLabel, setSelect);
        if (draft.worldDefault !== cfg.Empty) {
          const explicitRow = this.#documentRef.createElement(cfg.Tag.Label);
          explicitRow.className = cfg.Css.CheckboxRow;
          const explicitCheckbox = this.#documentRef.createElement(cfg.Tag.Input);
          explicitCheckbox.id = cfg.Ids.WorldDefaultExplicit;
          explicitCheckbox.type = cfg.InputType.Checkbox;
          explicitCheckbox.checked = Boolean(draft.worldDefaultExplicit);
          explicitCheckbox.disabled = isBusy;
          explicitCheckbox.addEventListener(cfg.Event.Change, () => {
            draft.worldDefaultExplicit = explicitCheckbox.checked;
            this.#worldDefaultExplicitManual = true;
            this.#onDraftMutated();
          });
          const explicitLabel = this.#documentRef.createElement(cfg.Tag.Span);
          explicitLabel.textContent = cfg.Text.WorldDefaultExplicitLabel;
          explicitRow.append(explicitCheckbox, explicitLabel);
          worldDefaultField.append(explicitRow);
        }
        worldGrid.append(worldDefaultField);
        for (const heading of WorldDefaultChoices.variantHeadings(this.#worldSets, draft.worldDefault)) {
          const variantSelect = this.#createSelect({
            id: `${cfg.Ids.WorldVariantPrefix}${heading.key}`,
            value: draft.worldDefaultVariants[heading.key] ?? heading.variants[cfg.Zero].key,
            options: WorldDefaultChoices.variantOptions(heading),
            disabled: isBusy,
            onChange: (nextVariant) => {
              draft.worldDefaultVariants[heading.key] = nextVariant;
              this.#onDraftMutated();
            },
          });
          worldGrid.append(this.#createField(heading.label, variantSelect));
        }
      }
    }

    const ambienceCadenceField = this.#createField(
      cfg.Text.AmbienceCadenceLabel,
      this.#createSelect({
        id: cfg.Ids.AmbienceCadence,
        value: draft.scenario.ambienceCadence ?? BuilderDraftState.AmbienceCadence.Occasional,
        options: BuilderDraftState.AmbienceCadenceOptions,
        disabled: isBusy,
        /**
         * @param {string} nextVal
         * @returns {void}
         */
        onChange: (nextVal) => {
          draft.scenario.ambienceCadence = nextVal;
          this.#onDraftMutated();
        },
      }),
    );
    ambienceCadenceField.append(this.#createHint(cfg.Text.AmbienceCadenceHint));
    worldGrid.append(ambienceCadenceField);
    coreCard.append(worldGrid);

    const premiseInput = this.#createTextControl({
      id: cfg.Ids.Premise,
      value: draft.scenario.premise,
      disabled: isBusy,
      multiline: true,
      rows: cfg.TextareaRows,
      placeholder: cfg.Text.PremisePlaceholder,
      onInput: (nextVal) => {
        draft.scenario.premise = nextVal;
        this.#onDraftMutated();
      },
    });
    const secretInput = this.#createTextControl({
      id: cfg.Ids.SecretPremise,
      value: draft.scenario.secretPremise,
      disabled: isBusy,
      multiline: true,
      rows: cfg.TextareaRows,
      placeholder: cfg.Text.SecretPremisePlaceholder,
      onInput: (nextVal) => {
        draft.scenario.secretPremise = nextVal;
        this.#onDraftMutated();
      },
    });
    const styleInput = this.#createTextControl({
      id: cfg.Ids.StyleNotes,
      value: draft.scenario.styleNotes,
      disabled: isBusy,
      multiline: true,
      rows: cfg.CompactRows,
      placeholder: cfg.Text.StyleNotesPlaceholder,
      onInput: (nextVal) => {
        draft.scenario.styleNotes = nextVal;
        this.#onDraftMutated();
      },
    });
    const initialWorldDirection = typeof draft.scenario.worldDirection === cfg.ValueType.String
      ? draft.scenario.worldDirection
      : cfg.Empty;
    const worldDirectionGroup = this.#createCountedTextareaField({
      inputId: cfg.Ids.WorldDirection,
      counterId: cfg.Ids.WorldDirectionCounter,
      labelText: cfg.Text.WorldDirectionLabel,
      value: initialWorldDirection,
      disabled: isBusy,
      rows: cfg.TextareaRows,
      maxLength: limits.MaxWorldDirectionLength,
      placeholder: cfg.Text.WorldDirectionPlaceholder,
      counterSeparator: cfg.CounterSlash,
      /**
       * @param {string} nextVal
       * @returns {void}
       */
      onInput: (nextVal) => {
        draft.scenario.worldDirection = nextVal;
        this.#onDraftMutated();
      },
    });

    coreCard.append(
      this.#createField(cfg.Text.PremiseLabel, premiseInput),
      this.#createField(cfg.Text.SecretPremiseLabel, secretInput),
      this.#createField(cfg.Text.StyleNotesLabel, styleInput),
      worldDirectionGroup,
    );
    stack.append(coreCard);

    if (
      draft.scenario.visualStyle === null ||
      draft.scenario.visualStyle === undefined ||
      typeof draft.scenario.visualStyle !== cfg.ValueType.Object
    ) {
      draft.scenario.visualStyle = {
        stylePreset: BuilderDraftState.VisualStylePresetOptions[cfg.Zero].value,
        customStyle: cfg.Empty,
        aspectRatio: BuilderDraftState.VisualStyleAspectOptions[cfg.Zero].value,
      };
    }
    const visualCard = this.#documentRef.createElement(cfg.Tag.Section);
    visualCard.className = cfg.Css.Card;
    const visualHeading = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    visualHeading.className = cfg.Css.SectionTitle;
    visualHeading.textContent = cfg.Text.VisualStyleHeading;
    visualCard.append(visualHeading);

    const visualGrid = this.#documentRef.createElement(cfg.Tag.Div);
    visualGrid.className = cfg.Css.GridTwo;
    visualGrid.append(
      this.#createField(
        cfg.Text.VisualStylePresetLabel,
        this.#createSelect({
          id: cfg.Ids.VisualStylePreset,
          value: draft.scenario.visualStyle.stylePreset,
          options: BuilderDraftState.VisualStylePresetOptions,
          disabled: isBusy,
          onChange: (nextVal) => {
            draft.scenario.visualStyle.stylePreset = nextVal;
            this.#onDraftMutated();
          },
        }),
      ),
      this.#createField(
        cfg.Text.VisualStyleAspectLabel,
        this.#createSelect({
          id: cfg.Ids.VisualStyleAspect,
          value: draft.scenario.visualStyle.aspectRatio,
          options: BuilderDraftState.VisualStyleAspectOptions,
          disabled: isBusy,
          onChange: (nextVal) => {
            draft.scenario.visualStyle.aspectRatio = nextVal;
            this.#onDraftMutated();
          },
        }),
      ),
    );
    const visualCustomInput = this.#createTextControl({
      id: cfg.Ids.VisualStyleCustom,
      value: draft.scenario.visualStyle.customStyle,
      disabled: isBusy,
      maxLength: limits.MaxCustomStyleLength,
      placeholder: cfg.Text.VisualStyleCustomPlaceholder,
      onInput: (nextVal) => {
        draft.scenario.visualStyle.customStyle = nextVal;
        this.#onDraftMutated();
      },
    });
    visualCard.append(
      visualGrid,
      this.#createField(cfg.Text.VisualStyleCustomLabel, visualCustomInput),
    );
    stack.append(visualCard);

    const proseCard = this.#documentRef.createElement(cfg.Tag.Section);
    proseCard.className = cfg.Css.Card;
    const proseHeading = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    proseHeading.className = cfg.Css.SectionTitle;
    proseHeading.textContent = cfg.Text.ProseHeading;
    proseCard.append(proseHeading);

    const proseGrid = this.#documentRef.createElement(cfg.Tag.Div);
    proseGrid.className = cfg.Css.GridTwo;
    const replyLengthField = this.#createField(
      cfg.Text.ReplyLengthLabel,
      this.#createSelect({
        id: cfg.Ids.ReplyLength,
        value: draft.scenario.replyLength,
        options: BuilderDraftState.ReplyLengthOptions,
        disabled: isBusy,
        onChange: (nextVal) => {
          draft.scenario.replyLength = nextVal;
          this.#onDraftMutated();
        },
      }),
    );
    replyLengthField.append(this.#createHint(cfg.Text.ReplyLengthHint));
    proseGrid.append(
      replyLengthField,
      this.#createField(
        cfg.Text.ProsePovLabel,
        this.#createSelect({
          id: cfg.Ids.ProsePov,
          value: draft.scenario.prosePov,
          options: BuilderDraftState.ProsePovOptions,
          disabled: isBusy,
          onChange: (nextVal) => {
            draft.scenario.prosePov = nextVal;
            this.#onDraftMutated();
          },
        }),
      ),
      this.#createField(
        cfg.Text.ProseTenseLabel,
        this.#createSelect({
          id: cfg.Ids.ProseTense,
          value: draft.scenario.proseTense,
          options: BuilderDraftState.ProseTenseOptions,
          disabled: isBusy,
          onChange: (nextVal) => {
            draft.scenario.proseTense = nextVal;
            this.#onDraftMutated();
          },
        }),
      ),
      this.#createField(
        cfg.Text.ContentCeilingLabel,
        this.#createSelect({
          id: cfg.Ids.ContentCeiling,
          value: draft.scenario.contentCeiling,
          options: BuilderDraftState.ContentCeilingOptions,
          disabled: isBusy,
          onChange: (nextVal) => {
            draft.scenario.contentCeiling = nextVal;
            let shouldRerender = false;
            if (!this.#worldDefaultExplicitManual && draft.worldDefault !== cfg.Empty) {
              const nextExplicit = BuilderDraftState.usesExplicitWorldDefaults(nextVal);
              if (Boolean(draft.worldDefaultExplicit) !== nextExplicit) {
                draft.worldDefaultExplicit = nextExplicit;
                shouldRerender = true;
              }
            }
            this.#onDraftMutated();
            if (shouldRerender) {
              this.#onRerender(cfg.Ids.ContentCeiling);
            }
          },
        }),
      ),
      this.#createField(
        cfg.Text.RefusalPolicyLabel,
        this.#createSelect({
          id: cfg.Ids.RefusalPolicy,
          value: draft.scenario.refusalPolicy,
          options: BuilderDraftState.RefusalPolicyOptions,
          disabled: isBusy,
          onChange: (nextVal) => {
            draft.scenario.refusalPolicy = nextVal;
            this.#onDraftMutated();
          },
        }),
      ),
    );
    const directorInitiativeField = this.#createField(
      cfg.Text.DirectorInitiativeLabel,
      this.#createSelect({
        id: cfg.Ids.DirectorInitiative,
        value: draft.scenario.directorInitiative,
        options: BuilderDraftState.DirectorInitiativeOptions,
        disabled: isBusy,
        /**
         * @param {string} nextVal
         * @returns {void}
         */
        onChange: (nextVal) => {
          draft.scenario.directorInitiative = nextVal;
          this.#onDraftMutated();
        },
      }),
    );
    directorInitiativeField.append(this.#createHint(cfg.Text.DirectorInitiativeHint));
    proseGrid.append(directorInitiativeField);
    proseCard.append(proseGrid);

    const proseGroup = this.#createCountedTextareaField({
      inputId: cfg.Ids.ProseSample,
      counterId: cfg.Ids.ProseCounter,
      labelText: cfg.Text.ProseSampleLabel,
      value: draft.scenario.proseSample,
      disabled: isBusy,
      rows: cfg.ProseRows,
      maxLength: limits.MaxProseSampleLength,
      placeholder: cfg.Text.ProseSamplePlaceholder,
      counterSeparator: cfg.SlashSep,
      /**
       * @param {string} nextVal
       * @returns {void}
       */
      onInput: (nextVal) => {
        draft.scenario.proseSample = nextVal;
        this.#onDraftMutated();
      },
    });
    proseCard.append(proseGroup);
    stack.append(proseCard);

    const normalizedScenarioDials = ProseDialOptions.normalizeDialValues(draft.scenario);
    for (const dialKey of ProseDialOptions.DialKeys) {
      if (draft.scenario[dialKey] === undefined) {
        draft.scenario[dialKey] = normalizedScenarioDials[dialKey];
      }
    }

    const proseDialsPanel = CollapsibleSection.build({
      documentRef: this.#documentRef,
      id: cfg.Ids.ProseDialsSection,
      key: cfg.ProseDialsKey,
      title: cfg.Text.ProseDialsTitle,
      openKeys: this.#openKeys,
    });
    const proseDialsSummary = proseDialsPanel.details.querySelector(
      `#${cfg.Ids.ProseDialsSection}${CollapsibleSection.Settings.SummaryIdSuffix}`,
    );
    const proseDialsBadge = this.#documentRef.createElement(cfg.Tag.Span);
    proseDialsBadge.id = cfg.Ids.ProseDialsBadge;
    /**
     * @returns {void}
     */
    const syncProseDialsBadge = () => {
      const activeCount = ProseDialOptions.countActiveDials(draft.scenario);
      proseDialsBadge.className = activeCount > cfg.Zero
        ? cfg.Css.ProseDialsBadgeActive
        : cfg.Css.ProseDialsBadge;
      proseDialsBadge.textContent = ProseDialOptions.formatActiveBadge(activeCount);
    };
    syncProseDialsBadge();
    if (proseDialsSummary !== null) {
      proseDialsSummary.className = cfg.Css.ProseDialsSummary;
      const summaryLabelSpan = this.#documentRef.createElement(cfg.Tag.Span);
      summaryLabelSpan.textContent = cfg.Text.ProseDialsTitle;
      proseDialsSummary.replaceChildren(summaryLabelSpan, proseDialsBadge);
    }

    const presetBar = this.#documentRef.createElement(cfg.Tag.Div);
    presetBar.className = cfg.Css.PresetPillBar;
    for (const presetDef of ProseDialOptions.StarterPresets) {
      const presetBtn = this.#documentRef.createElement(cfg.Tag.Button);
      presetBtn.id = `${cfg.Ids.ProsePresetPrefix}${presetDef.id}`;
      presetBtn.type = cfg.InputType.Button;
      presetBtn.className = `${cfg.Css.StylePillBase} ${cfg.Css.StylePillTokenPrefix}${presetDef.token}`;
      presetBtn.textContent = presetDef.label;
      presetBtn.disabled = isBusy;
      presetBtn.addEventListener(cfg.Event.Click, () => {
        Object.assign(draft.scenario, presetDef.dials);
        this.#onDraftMutated();
        this.#onRerender(presetBtn.id);
      });
      presetBar.append(presetBtn);
    }
    const resetDialsBtn = this.#documentRef.createElement(cfg.Tag.Button);
    resetDialsBtn.id = cfg.Ids.ProseResetDialsBtn;
    resetDialsBtn.type = cfg.InputType.Button;
    resetDialsBtn.className = cfg.Css.ButtonSecondaryCompact;
    resetDialsBtn.textContent = cfg.Text.ResetDials;
    resetDialsBtn.disabled = isBusy;
    resetDialsBtn.addEventListener(cfg.Event.Click, () => {
      Object.assign(draft.scenario, ProseDialOptions.defaultDialValues());
      this.#onDraftMutated();
      this.#onRerender(cfg.Ids.ProseResetDialsBtn);
    });
    presetBar.append(resetDialsBtn);
    proseDialsPanel.content.append(presetBar);

    const dialsSelectGrid = this.#documentRef.createElement(cfg.Tag.Div);
    dialsSelectGrid.className = cfg.Css.ProseDialsGrid;
    dialsSelectGrid.append(
      this.#createField(
        cfg.Text.ProseDensityLabel,
        this.#createSelect({
          id: cfg.Ids.ProseDensity,
          value: draft.scenario.proseDensity,
          options: ProseDialOptions.DensityOptions,
          disabled: isBusy,
          /**
           * @param {string} nextVal
           * @returns {void}
           */
          onChange: (nextVal) => {
            draft.scenario.proseDensity = nextVal;
            syncProseDialsBadge();
            this.#onDraftMutated();
          },
        }),
      ),
      this.#createField(
        cfg.Text.VocabularyRegisterLabel,
        this.#createSelect({
          id: cfg.Ids.VocabularyRegister,
          value: draft.scenario.vocabularyRegister,
          options: ProseDialOptions.RegisterOptions,
          disabled: isBusy,
          /**
           * @param {string} nextVal
           * @returns {void}
           */
          onChange: (nextVal) => {
            draft.scenario.vocabularyRegister = nextVal;
            syncProseDialsBadge();
            this.#onDraftMutated();
          },
        }),
      ),
      this.#createField(
        cfg.Text.ShowTellLabel,
        this.#createSelect({
          id: cfg.Ids.ShowTell,
          value: draft.scenario.showTell,
          options: ProseDialOptions.ShowTellOptions,
          disabled: isBusy,
          /**
           * @param {string} nextVal
           * @returns {void}
           */
          onChange: (nextVal) => {
            draft.scenario.showTell = nextVal;
            syncProseDialsBadge();
            this.#onDraftMutated();
          },
        }),
      ),
      this.#createField(
        cfg.Text.PovTightnessLabel,
        this.#createSelect({
          id: cfg.Ids.PovTightness,
          value: draft.scenario.povTightness,
          options: ProseDialOptions.PovTightnessOptions,
          disabled: isBusy,
          /**
           * @param {string} nextVal
           * @returns {void}
           */
          onChange: (nextVal) => {
            draft.scenario.povTightness = nextVal;
            syncProseDialsBadge();
            this.#onDraftMutated();
          },
        }),
      ),
    );
    proseDialsPanel.content.append(dialsSelectGrid);

    const dialsTextRowOne = this.#documentRef.createElement(cfg.Tag.Div);
    dialsTextRowOne.className = cfg.Css.ProseDialsGrid;
    dialsTextRowOne.append(
      this.#createField(
        cfg.Text.StyleAnchorLabel,
        this.#createTextControl({
          id: cfg.Ids.StyleAnchor,
          value: draft.scenario.styleAnchor,
          disabled: isBusy,
          maxLength: ProseDialOptions.Limits.MaxStyleAnchorLength,
          placeholder: cfg.Text.StyleAnchorPlaceholder,
          /**
           * @param {string} nextVal
           * @returns {void}
           */
          onInput: (nextVal) => {
            draft.scenario.styleAnchor = nextVal;
            syncProseDialsBadge();
            this.#onDraftMutated();
          },
        }),
      ),
      this.#createField(
        cfg.Text.GenreFlavorLabel,
        this.#createTextControl({
          id: cfg.Ids.GenreFlavor,
          value: draft.scenario.genreFlavor,
          disabled: isBusy,
          maxLength: ProseDialOptions.Limits.MaxGenreFlavorLength,
          placeholder: cfg.Text.GenreFlavorPlaceholder,
          /**
           * @param {string} nextVal
           * @returns {void}
           */
          onInput: (nextVal) => {
            draft.scenario.genreFlavor = nextVal;
            syncProseDialsBadge();
            this.#onDraftMutated();
          },
        }),
      ),
    );
    proseDialsPanel.content.append(dialsTextRowOne);

    const dialsTextRowTwo = this.#documentRef.createElement(cfg.Tag.Div);
    dialsTextRowTwo.className = cfg.Css.ProseDialsGrid;
    dialsTextRowTwo.append(
      this.#createField(
        cfg.Text.SessionFocusLabel,
        this.#createTextControl({
          id: cfg.Ids.SessionFocus,
          value: draft.scenario.sessionFocus,
          disabled: isBusy,
          maxLength: ProseDialOptions.Limits.MaxSessionFocusLength,
          placeholder: cfg.Text.SessionFocusPlaceholder,
          /**
           * @param {string} nextVal
           * @returns {void}
           */
          onInput: (nextVal) => {
            draft.scenario.sessionFocus = nextVal;
            syncProseDialsBadge();
            this.#onDraftMutated();
          },
        }),
      ),
      this.#createField(
        cfg.Text.AvoidWordsLabel,
        this.#createTextControl({
          id: cfg.Ids.AvoidWords,
          value: draft.scenario.avoidWords,
          disabled: isBusy,
          maxLength: ProseDialOptions.Limits.MaxAvoidWordsLength,
          placeholder: cfg.Text.AvoidWordsPlaceholder,
          /**
           * @param {string} nextVal
           * @returns {void}
           */
          onInput: (nextVal) => {
            draft.scenario.avoidWords = nextVal;
            syncProseDialsBadge();
            this.#onDraftMutated();
          },
        }),
      ),
    );
    proseDialsPanel.content.append(dialsTextRowTwo);
    stack.append(proseDialsPanel.details);

    const hooksCard = this.#documentRef.createElement(cfg.Tag.Section);
    hooksCard.className = cfg.Css.Card;
    const hooksHeading = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    hooksHeading.className = cfg.Css.SectionTitle;
    hooksHeading.textContent = `${cfg.Text.HooksHeading} (${draft.scenario.hooks.length})`;
    hooksCard.append(hooksHeading);

    const aiPanel = CollapsibleSection.build({
      documentRef: this.#documentRef,
      id: cfg.Ids.AiSection,
      key: cfg.AiPanelKey,
      title: cfg.Text.AiSectionTitle,
      openKeys: this.#openKeys,
    });

    const plotIdeaInput = this.#createTextControl({
      id: cfg.Ids.PlotIdea,
      value: draft.scenario.plotIdea,
      disabled: isBusy,
      multiline: true,
      rows: cfg.TextareaRows,
      placeholder: cfg.Text.PlotIdeaPlaceholder,
      onInput: (nextVal) => {
        draft.scenario.plotIdea = nextVal;
        this.#onDraftMutated();
      },
    });

    const aiOptionsGrid = this.#documentRef.createElement(cfg.Tag.Div);
    aiOptionsGrid.className = cfg.Css.GridTwo;

    const hooksCountInput = this.#createTextControl({
      id: cfg.Ids.HooksCount,
      value: draft.scenario.hooksCount,
      disabled: isBusy,
      type: cfg.InputType.Number,
      min: String(limits.MinHooksGenerate),
      max: String(limits.MaxHooksGenerate),
      step: String(cfg.One),
      onInput: (nextVal) => {
        draft.scenario.hooksCount = nextVal;
        this.#onDraftMutated();
      },
    });

    const modelOverrideInput = this.#createTextControl({
      id: cfg.Ids.ModelOverride,
      value: draft.generatorModelOverride,
      disabled: isBusy,
      placeholder: cfg.Text.ModelOverridePlaceholder,
      onInput: (nextVal) => {
        draft.generatorModelOverride = nextVal;
        this.#onDraftMutated();
      },
    });
    modelOverrideInput.setAttribute(cfg.Attr.List, cfg.Ids.ModelOptions);

    const modelDatalist = this.#documentRef.createElement(cfg.Tag.Datalist);
    modelDatalist.id = cfg.Ids.ModelOptions;
    for (const modelEntry of eligibleModels) {
      const optionEl = this.#documentRef.createElement(cfg.Tag.Option);
      optionEl.value = modelEntry.id;
      modelDatalist.append(optionEl);
    }

    const modelOverrideField = this.#createField(cfg.Text.ModelOverrideLabel, modelOverrideInput);
    modelOverrideField.append(modelDatalist);
    aiOptionsGrid.append(
      this.#createField(cfg.Text.HooksCountLabel, hooksCountInput),
      modelOverrideField,
    );

    const aiActionRow = this.#documentRef.createElement(cfg.Tag.Div);
    aiActionRow.className = cfg.Css.ActionsEnd;
    const generateBtn = this.#documentRef.createElement(cfg.Tag.Button);
    generateBtn.id = cfg.Ids.GenerateScenarioBtn;
    generateBtn.type = cfg.InputType.Button;
    generateBtn.className = this.#generating ? cfg.Css.ButtonSecondaryLoading : cfg.Css.ButtonSecondary;
    generateBtn.textContent = this.#generating ? cfg.Text.Generating : cfg.Text.GenerateScenario;
    generateBtn.disabled = isBusy;
    generateBtn.addEventListener(cfg.Event.Click, async () => {
      if (this.#generating) {
        return;
      }
      const trimmedPlot = draft.scenario.plotIdea.trim();
      if (trimmedPlot.length === cfg.Zero) {
        this.#onAlert(cfg.Errors.PlotIdeaRequired, cfg.BannerLevel.Danger);
        this.#onRerender(cfg.Ids.PlotIdea);
        return;
      }
      const hooksCountText = String(draft.scenario.hooksCount ?? cfg.Empty).trim();
      const hooksCount = Number.parseInt(hooksCountText, cfg.DecimalRadix);
      if (
        !cfg.DigitsPattern.test(hooksCountText) ||
        !Number.isSafeInteger(hooksCount) ||
        hooksCount < limits.MinHooksGenerate ||
        hooksCount > limits.MaxHooksGenerate
      ) {
        this.#onAlert(cfg.Errors.HooksCountInvalid, cfg.BannerLevel.Danger);
        this.#onRerender(cfg.Ids.HooksCount);
        return;
      }

      const gen = ++this.#generation;
      const controller = new AbortController();
      this.#activeAbort = controller;
      this.#generating = true;
      this.#onRerender(cfg.Ids.GenerateScenarioBtn);

      try {
        const modelOverride = draft.generatorModelOverride.trim();
        const generated = await this.#api.generateScenario(
          {
            campaignType: draft.campaignType,
            plotIdea: trimmedPlot,
            hooksCount,
            contentCeiling: draft.scenario.contentCeiling,
            modelOverride: modelOverride.length > cfg.Zero ? modelOverride : null,
          },
          { signal: controller.signal },
        );
        if (gen !== this.#generation || !this.#isOpenCheck()) {
          return;
        }
        draft.scenario.title = typeof generated?.title === cfg.ValueType.String ? generated.title : cfg.Empty;
        draft.scenario.premise = typeof generated?.premise === cfg.ValueType.String ? generated.premise : cfg.Empty;
        draft.scenario.secretPremise = typeof generated?.secretPremise === cfg.ValueType.String ? generated.secretPremise : cfg.Empty;
        draft.scenario.styleNotes = typeof generated?.styleNotes === cfg.ValueType.String ? generated.styleNotes : cfg.Empty;
        draft.scenario.hooks = Array.isArray(generated?.hooks)
          ? generated.hooks.filter((hookItem) => typeof hookItem === cfg.ValueType.String)
          : [];
        this.#generating = false;
        this.#onDraftMutated();
        this.#onAlert(cfg.Text.ScenarioGeneratedSuccess, cfg.BannerLevel.Success);
        this.#onRerender(cfg.Ids.Title);
      } catch (genError) {
        if (gen !== this.#generation || !this.#isOpenCheck()) {
          return;
        }
        this.#generating = false;
        if (genError instanceof Error && genError.name === cfg.AbortErrorName) {
          return;
        }
        this.#onAlert(ErrorText.of(genError), cfg.BannerLevel.Danger);
        this.#onRerender(cfg.Ids.GenerateScenarioBtn);
      } finally {
        if (this.#activeAbort === controller) {
          this.#activeAbort = null;
        }
      }
    });
    aiActionRow.append(generateBtn);
    aiPanel.content.append(
      this.#createField(cfg.Text.PlotIdeaLabel, plotIdeaInput),
      aiOptionsGrid,
      aiActionRow,
    );
    hooksCard.append(aiPanel.details);

    if (draft.scenario.hooks.length === cfg.Zero) {
      const emptyHooks = this.#documentRef.createElement(cfg.Tag.Paragraph);
      emptyHooks.className = cfg.Css.Meta;
      emptyHooks.textContent = cfg.Text.EmptyHooks;
      hooksCard.append(emptyHooks);
    } else {
      for (let hookIndex = cfg.Zero; hookIndex < draft.scenario.hooks.length; hookIndex += cfg.One) {
        const hookRow = this.#documentRef.createElement(cfg.Tag.Div);
        hookRow.className = cfg.Css.HookRow;
        const hookInput = this.#createTextControl({
          id: `${cfg.Ids.HookInputPrefix}${hookIndex}`,
          value: draft.scenario.hooks[hookIndex],
          disabled: isBusy,
          maxLength: limits.MaxHookTextLength,
          placeholder: cfg.Text.HookPlaceholder,
          onInput: (nextVal) => {
            draft.scenario.hooks[hookIndex] = nextVal;
            this.#onDraftMutated();
          },
        });
        const removeBtn = this.#documentRef.createElement(cfg.Tag.Button);
        removeBtn.id = `${cfg.Ids.HookRemovePrefix}${hookIndex}`;
        removeBtn.type = cfg.InputType.Button;
        removeBtn.className = cfg.Css.ButtonDangerCompact;
        removeBtn.textContent = cfg.Text.Remove;
        removeBtn.disabled = isBusy;
        removeBtn.addEventListener(cfg.Event.Click, () => {
          draft.scenario.hooks.splice(hookIndex, cfg.One);
          this.#onDraftMutated();
          this.#onRerender();
        });
        hookRow.append(hookInput, removeBtn);
        hooksCard.append(hookRow);
      }
    }

    const addHookBtn = this.#documentRef.createElement(cfg.Tag.Button);
    addHookBtn.id = cfg.Ids.AddHookBtn;
    addHookBtn.type = cfg.InputType.Button;
    addHookBtn.className = cfg.Css.ButtonSecondaryCompact;
    addHookBtn.textContent = cfg.Text.AddHook;
    addHookBtn.disabled = isBusy || draft.scenario.hooks.length >= limits.MaxHooksPerCampaign;
    addHookBtn.addEventListener(cfg.Event.Click, () => {
      if (draft.scenario.hooks.length >= limits.MaxHooksPerCampaign) {
        return;
      }
      draft.scenario.hooks.push(cfg.Empty);
      this.#onDraftMutated();
      this.#onRerender(`${cfg.Ids.HookInputPrefix}${draft.scenario.hooks.length - cfg.One}`);
    });
    hooksCard.append(addHookBtn);
    stack.append(hooksCard);

    const modelsPanel = CollapsibleSection.build({
      documentRef: this.#documentRef,
      id: cfg.Ids.ModelsCadenceSection,
      key: cfg.ModelsCadenceKey,
      title: cfg.Text.ModelsCadenceTitle,
      openKeys: this.#openKeys,
    });

    const cadenceGrid = this.#documentRef.createElement(cfg.Tag.Div);
    cadenceGrid.className = cfg.Css.GridTwo;
    const isSolo = draft.campaignType === BuilderDraftState.CampaignType.Solo;
    for (const cadenceDef of cfg.CadenceFields) {
      const isScribeField = cadenceDef.key === BuilderDraftState.CadenceKeys[cfg.Zero];
      const cadenceInput = this.#createTextControl({
        id: `${cfg.Ids.CadencePrefix}${cadenceDef.key}`,
        value: isSolo && isScribeField ? String(limits.SoloScribeInterval) : String(draft.cadence[cadenceDef.key] ?? cfg.Empty),
        disabled: isBusy || (isSolo && isScribeField),
        type: cfg.InputType.Number,
        min: String(cfg.Zero),
        step: String(cfg.One),
        placeholder: cadenceDef.placeholder,
        onInput: (nextVal) => {
          draft.cadence[cadenceDef.key] = nextVal;
          this.#onDraftMutated();
        },
      });
      cadenceGrid.append(this.#createField(cadenceDef.label, cadenceInput));
    }
    modelsPanel.content.append(cadenceGrid);

    if (isSolo) {
      modelsPanel.content.append(this.#createHint(cfg.Text.SoloScribeHint));
    }

    modelsPanel.content.append(this.#createHint(cfg.Text.ModelsHint));

    const slotsGrid = this.#documentRef.createElement(cfg.Tag.Div);
    slotsGrid.className = cfg.Css.GridTwo;
    for (const slotDef of BuilderDraftState.ModelSlots) {
      const slotSelect = this.#documentRef.createElement(cfg.Tag.Select);
      slotSelect.id = `${cfg.Ids.ModelSlotPrefix}${slotDef.key}`;
      slotSelect.className = cfg.Css.FieldControl;
      slotSelect.disabled = isBusy;
      const savedValue = typeof draft.models[slotDef.key] === cfg.ValueType.String
        ? draft.models[slotDef.key].trim()
        : cfg.Empty;

      ModelCatalogView.populateSelect({
        documentRef: this.#documentRef,
        selectElement: slotSelect,
        catalog,
        currentValue: savedValue,
        filterQuery: cfg.Empty,
        emptyOptionText: cfg.Text.ModelDefaultOption,
        hiddenOptionText: cfg.Text.ModelHiddenOption,
        excludeImageOnly: true,
        imageCapableOnly: false,
      });

      if (savedValue.length > cfg.Zero && slotSelect.value !== savedValue) {
        const customOption = this.#documentRef.createElement(cfg.Tag.Option);
        customOption.value = savedValue;
        customOption.textContent = savedValue;
        slotSelect.append(customOption);
        slotSelect.value = savedValue;
      }

      slotSelect.addEventListener(cfg.Event.Change, () => {
        if (slotSelect.value.length > cfg.Zero) {
          draft.models[slotDef.key] = slotSelect.value;
        } else {
          delete draft.models[slotDef.key];
        }
        this.#onDraftMutated();
      });
      slotsGrid.append(this.#createField(slotDef.label, slotSelect));
    }
    modelsPanel.content.append(slotsGrid);
    stack.append(modelsPanel.details);

    container.replaceChildren(stack);
  }

  /**
   * @param {number} generation
   * @returns {boolean}
   */
  #isStaleWorldSetsAnswer(generation) {
    return generation !== this.#worldSetsGeneration || !this.#isOpenCheck();
  }

  /**
   * @param {string} text
   * @returns {HTMLElement}
   */
  #createHint(text) {
    const cfg = BuilderScenarioSection.Settings;
    const hint = this.#documentRef.createElement(cfg.Tag.Paragraph);
    hint.className = cfg.Css.Hint;
    hint.textContent = text;
    return hint;
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #createField(labelText, controlElement, { required = false } = {}) {
    const cfg = BuilderScenarioSection.Settings;
    const group = this.#documentRef.createElement(cfg.Tag.Div);
    group.className = cfg.Css.FieldGroup;
    const label = this.#documentRef.createElement(cfg.Tag.Label);
    label.className = cfg.Css.FieldLabel;
    if (typeof controlElement.id === cfg.ValueType.String && controlElement.id.length > cfg.Zero) {
      label.setAttribute(cfg.Attr.For, controlElement.id);
    }
    label.textContent = labelText;
    if (required) {
      const marker = this.#documentRef.createElement(cfg.Tag.Span);
      marker.className = cfg.Css.RequiredMarker;
      marker.setAttribute(cfg.Attr.AriaHidden, cfg.Attr.True);
      marker.textContent = cfg.RequiredStar;
      label.append(marker);
    }
    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {{id: string, value: string, disabled: boolean, placeholder?: string, required?: boolean, type?: string, min?: string, max?: string, step?: string, rows?: number, maxLength?: number | null, multiline?: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLInputElement | HTMLTextAreaElement}
   */
  #createTextControl({
    id,
    value,
    disabled,
    placeholder = BuilderScenarioSection.Settings.Empty,
    required = false,
    type = BuilderScenarioSection.Settings.InputType.Text,
    min = BuilderScenarioSection.Settings.Empty,
    max = BuilderScenarioSection.Settings.Empty,
    step = BuilderScenarioSection.Settings.Empty,
    rows = BuilderScenarioSection.Settings.CompactRows,
    maxLength = null,
    multiline = false,
    onInput,
  }) {
    const cfg = BuilderScenarioSection.Settings;
    const control = this.#documentRef.createElement(multiline ? cfg.Tag.Textarea : cfg.Tag.Input);
    control.id = id;
    control.className = cfg.Css.FieldControl;
    control.value = value;
    control.disabled = disabled;
    if (placeholder.length > cfg.Zero) {
      control.placeholder = placeholder;
    }
    if (typeof maxLength === cfg.ValueType.Number && maxLength > cfg.Zero) {
      control.maxLength = maxLength;
    }
    if (required) {
      control.required = true;
      control.setAttribute(cfg.Attr.AriaRequired, cfg.Attr.True);
    }
    if (multiline) {
      control.rows = rows;
    } else {
      control.type = type;
      if (min.length > cfg.Zero) {
        control.min = min;
      }
      if (max.length > cfg.Zero) {
        control.max = max;
      }
      if (step.length > cfg.Zero) {
        control.step = step;
      }
    }
    control.addEventListener(cfg.Event.Input, () => {
      onInput(control.value);
    });
    return control;
  }

  /**
   * @param {{inputId: string, counterId: string, labelText: string, value: string, disabled: boolean, rows: number, maxLength: number, placeholder: string, counterSeparator: string, onInput: (value: string) => void}} options
   * @returns {HTMLDivElement}
   */
  #createCountedTextareaField({
    inputId,
    counterId,
    labelText,
    value,
    disabled,
    rows,
    maxLength,
    placeholder,
    counterSeparator,
    onInput,
  }) {
    const cfg = BuilderScenarioSection.Settings;
    const group = this.#documentRef.createElement(cfg.Tag.Div);
    group.className = cfg.Css.FieldGroup;
    const labelRow = this.#documentRef.createElement(cfg.Tag.Div);
    labelRow.className = cfg.Css.FieldLabelRow;
    const label = this.#documentRef.createElement(cfg.Tag.Label);
    label.className = cfg.Css.FieldLabel;
    label.setAttribute(cfg.Attr.For, inputId);
    label.textContent = labelText;
    const counter = this.#documentRef.createElement(cfg.Tag.Span);
    counter.id = counterId;
    counter.className = cfg.Css.Counter;
    counter.textContent = `${Array.from(value).length}${counterSeparator}${maxLength}`;
    labelRow.append(label, counter);

    const textarea = this.#createTextControl({
      id: inputId,
      value,
      disabled,
      multiline: true,
      rows,
      maxLength,
      placeholder,
      /**
       * @param {string} nextVal
       * @returns {void}
       */
      onInput: (nextVal) => {
        counter.textContent = `${Array.from(nextVal).length}${counterSeparator}${maxLength}`;
        onInput(nextVal);
      },
    });
    group.append(labelRow, textarea);
    return group;
  }

  /**
   * @param {{id: string, value: string, options: ReadonlyArray<{value: string, label: string}>, disabled: boolean, onChange: (value: string) => void}} config
   * @returns {HTMLSelectElement}
   */
  #createSelect({ id, value, options, disabled, onChange }) {
    const cfg = BuilderScenarioSection.Settings;
    const select = this.#documentRef.createElement(cfg.Tag.Select);
    select.id = id;
    select.className = cfg.Css.FieldControl;
    select.disabled = disabled;
    for (const optionDef of options) {
      const optionEl = this.#documentRef.createElement(cfg.Tag.Option);
      optionEl.value = optionDef.value;
      optionEl.textContent = optionDef.label;
      select.append(optionEl);
    }
    select.value = value;
    select.addEventListener(cfg.Event.Change, () => {
      onChange(select.value);
    });
    return select;
  }
}
