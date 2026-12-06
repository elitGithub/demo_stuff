import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { SceneStyleOptions } from './SceneStyleOptions.mjs';

export class CampaignModal {
  static #ProtocolPhase = Object.freeze({
    Loading: 'loading',
    Loaded: 'loaded',
    Failed: 'failed',
  });

  static #CampaignType = Object.freeze({
    Ensemble: 'ensemble',
    Solo: 'solo',
  });

  static #CampaignTypeLabels = Object.freeze({
    ensemble: 'Ensemble',
    solo: 'Solo',
  });

  static #CampaignTypeOptions = Object.freeze([
    Object.freeze({ value: CampaignModal.#CampaignType.Ensemble, label: 'Ensemble' }),
    Object.freeze({ value: CampaignModal.#CampaignType.Solo, label: 'Solo' }),
  ]);

  static #ForcedRelationPresets = Object.freeze([
    'Hostile',
    'Friendly',
    'Friendly + attracted to the player',
    'Wary / guarded',
  ]);

  static #Defaults = Object.freeze({
    PublicOdds: 8,
    PrivateOdds: 30,
    ScribeInterval: 10,
    SoloScribeInterval: 0,
    MaxForcedRelationLength: 200,
    TitleRows: 3,
    StyleRows: 2,
    RuleTextRows: 4,
    SceneStyleRows: 3,
  });

  static #Ids = Object.freeze({
    ModalTitle: 'campaign-modal-title',
    TitleInput: 'campaign-title-input',
    TypeSelect: 'campaign-type-select',
    TypeBadge: 'campaign-type-badge',
    PremiseInput: 'campaign-premise-input',
    StyleInput: 'campaign-style-input',
    ForcedRelationInput: 'campaign-forced-relation-input',
    ForcedPresetPrefix: 'campaign-forced-preset-',
    ForcedClearButton: 'campaign-forced-clear',
    PublicOddsInput: 'campaign-public-odds-input',
    PrivateOddsInput: 'campaign-private-odds-input',
    TimeRollOddsInput: 'campaign-time-roll-odds-input',
    ScribeIntervalInput: 'campaign-scribe-interval-input',
    PlayerSelect: 'campaign-player-select',
    BuilderButton: 'campaign-open-builder-btn',
    RuleGroupPrefix: 'campaign-rule-group-',
    RuleEnabledPrefix: 'campaign-rule-enabled-',
    RuleTextPrefix: 'campaign-rule-text-',
    RuleErrorPrefix: 'campaign-rule-error-',
    SceneStylePrefix: 'campaign-scene-style-',
  });

  static #Aria = Object.freeze({
    Label: 'aria-label',
    Invalid: 'aria-invalid',
    Required: 'aria-required',
    True: 'true',
    DescribedBy: 'aria-describedby',
  });

  static #Css = Object.freeze({
    Backdrop: 'modal-backdrop',
    Card: 'modal-card',
    Header: 'modal-header',
    Title: 'modal-title',
    Body: 'modal-body',
    Footer: 'modal-footer',
    FooterActions: 'modal-footer-actions',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    FieldControlLoading: 'field-control is-loading',
    RequiredMarker: 'required-marker',
    GridTwo: 'form-grid-two',
    AlertDanger: 'inline-alert is-danger',
    FieldHint: 'field-hint',
    SectionTitle: 'section-title',
    ProtocolSection: 'protocol-section',
    CheckboxRow: 'checkbox-row',
    TagPill: 'tag-pill',
    PresetRow: 'preset-chip-row',
    PresetChip: 'preset-chip',
    PresetChipActive: 'preset-chip is-active',
    ButtonPrimary: 'btn btn-primary',
    ButtonPrimaryLoading: 'btn btn-primary is-loading',
    ButtonSecondary: 'btn btn-secondary',
    ButtonSecondaryCompact: 'btn btn-secondary btn-compact',
    ButtonGhostCompact: 'btn btn-ghost btn-compact',
    ButtonDanger: 'btn is-danger',
  });

  static #Text = Object.freeze({
    NewTitle: 'New Campaign',
    EditTitle: 'Edit Campaign',
    OpenBuilder: 'Open Builder',
    Close: 'Close',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    Delete: 'Delete',
    Clear: 'Clear',
    TitleLabel: 'Title',
    TitlePlaceholder: 'Campaign title',
    TypeLabel: 'Campaign type',
    PremiseLabel: 'Premise',
    PremisePlaceholder: 'Setting, stakes, and starting situation',
    StyleLabel: 'Style notes',
    StylePlaceholder: 'Tone, prose pacing, and style instructions',
    ForcedRelationLabel: 'Forced encounter relation',
    ForcedRelationPlaceholder: 'Optional baseline attitude for new encounters',
    PublicOddsLabel: 'Public odds (1/N, 0=off)',
    PrivateOddsLabel: 'Private odds (1/N, 0=off)',
    TimeRollOddsLabel: 'Time roll (1/N, 0=off)',
    ScribeIntervalLabel: 'Scribe interval (0=manual)',
    PlayerLabel: 'Player character',
    PlayerNoneOption: '(None - Ensemble / Spectator)',
    RulesHeading: 'Rules',
    RulesLoading: 'Loading rules...',
    RulesLoadFailed: 'Rules could not be loaded: ',
    RuleTextLabel: 'Rule text',
    RuleTextAriaPrefix: 'Rule text: ',
    SceneStylesHeading: 'Scene styles',
    SceneStylesLoading: 'Loading scene styles...',
    SceneStylesLoadFailed: 'Scene styles could not be loaded: ',
  });

  static #Errors = Object.freeze({
    Options: 'CampaignModal options must be a plain object.',
    ModalRoot: 'modalRoot element is required.',
    Callbacks: 'onSave and onRequestDelete callbacks are required.',
    OpenBuilder: 'onOpenBuilder must be null or a function.',
    LoadProtocol: 'loadProtocol must be a function.',
    RuleTextEmpty: 'Rule text cannot be empty. Switch the rule off instead.',
    TitleRequired: 'Title is required.',
    PublicOddsInvalid: 'Public encounter odds must be a non-negative integer.',
    PrivateOddsInvalid: 'Private encounter odds must be a non-negative integer.',
    TimeRollOddsInvalid: 'Time roll odds must be a non-negative integer.',
    ScribeIntervalInvalid: 'Scribe interval must be a non-negative integer.',
    ForcedRelationLength: `Forced encounter relation must be at most ${CampaignModal.#Defaults.MaxForcedRelationLength} characters.`,
    ForcedRelationChars: 'Forced encounter relation must not contain <, >, or control characters.',
  });

  static #DigitsPattern = /^\d+$/;
  static #ForbiddenPattern = /[\p{Cc}<>]/u;
  static #ScrollSelector = '.modal-card';
  static #Empty = '';
  static #MinOdds = 0;
  static #DecimalRadix = 10;
  static #NumberInput = Object.freeze({
    Tag: 'input',
    Type: 'number',
    Min: '0',
    Step: '1',
    Event: 'input',
  });

  #modalRoot;
  #documentRef;
  #onSave;
  #onRequestDelete;
  #onOpenBuilder;
  #state = null;
  #keyHandler = null;

  /**
   * @param {{modalRoot: HTMLElement, documentRef?: Document | null, onSave: (payload: Record<string, unknown>, existingCampaign: object | null) => Promise<void>, onRequestDelete: (campaign: object) => void, onOpenBuilder?: (() => void) | null}} options
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(CampaignModal.#Errors.Options);
    }
    const { modalRoot, documentRef = null, onSave, onRequestDelete, onOpenBuilder = null } = options;
    if (modalRoot === null || typeof modalRoot !== 'object') {
      throw new TypeError(CampaignModal.#Errors.ModalRoot);
    }
    if (typeof onSave !== 'function' || typeof onRequestDelete !== 'function') {
      throw new TypeError(CampaignModal.#Errors.Callbacks);
    }
    if (onOpenBuilder !== null && typeof onOpenBuilder !== 'function') {
      throw new TypeError(CampaignModal.#Errors.OpenBuilder);
    }
    this.#modalRoot = modalRoot;
    this.#documentRef = documentRef ?? (typeof document !== 'undefined' ? document : null);
    this.#onSave = onSave;
    this.#onRequestDelete = onRequestDelete;
    this.#onOpenBuilder = onOpenBuilder;
  }

  /**
   * @param {{campaign?: object | null, settings?: object | null, characters?: Array<object>, loadProtocol: () => Promise<{groups: Array<object>, sceneStyles: Record<string, string>, timeRollOdds?: number}>}} options
   * @returns {void}
   * @throws {TypeError}
   */
  open({ campaign = null, settings = null, characters = [], loadProtocol } = {}) {
    if (typeof loadProtocol !== 'function') {
      throw new TypeError(CampaignModal.#Errors.LoadProtocol);
    }
    this.close();
    const isEdit = campaign !== null && typeof campaign === 'object';
    const campaignType = isEdit && campaign.campaignType === CampaignModal.#CampaignType.Solo
      ? CampaignModal.#CampaignType.Solo
      : CampaignModal.#CampaignType.Ensemble;
    const defaultScribeInterval = String(settings?.scribeInterval ?? CampaignModal.#Defaults.ScribeInterval);
    const initialScribeInterval = isEdit
      ? String(campaign.scribeInterval ?? CampaignModal.#Defaults.ScribeInterval)
      : (campaignType === CampaignModal.#CampaignType.Solo
          ? String(CampaignModal.#Defaults.SoloScribeInterval)
          : defaultScribeInterval);
    const initialForcedRelation = isEdit && typeof campaign.encounterConfig?.forcedRelation === 'string'
      ? campaign.encounterConfig.forcedRelation
      : '';

    this.#state = {
      campaign: isEdit ? campaign : null,
      characters: Array.isArray(characters) ? characters.filter((entry) => !entry.archived) : [],
      defaultScribeInterval,
      originalForcedRelation: initialForcedRelation.trim(),
      values: {
        campaignType,
        title: isEdit ? String(campaign.title ?? '') : '',
        premise: isEdit ? String(campaign.premise ?? '') : '',
        styleNotes: isEdit ? String(campaign.styleNotes ?? '') : '',
        forcedRelation: initialForcedRelation,
        encounterPublicOdds: isEdit
          ? String(campaign.encounterPublicOdds ?? CampaignModal.#Defaults.PublicOdds)
          : String(settings?.publicOdds ?? CampaignModal.#Defaults.PublicOdds),
        encounterPrivateOdds: isEdit
          ? String(campaign.encounterPrivateOdds ?? CampaignModal.#Defaults.PrivateOdds)
          : String(settings?.privateOdds ?? CampaignModal.#Defaults.PrivateOdds),
        timeRollOdds: isEdit ? String(campaign.timeRollOdds) : CampaignModal.#Empty,
        scribeInterval: initialScribeInterval,
        playerCharacterId: isEdit && typeof campaign.playerCharacterId === 'string'
          ? campaign.playerCharacterId
          : '',
      },
      protocolPhase: CampaignModal.#ProtocolPhase.Loading,
      protocolError: '',
      groups: [],
      styleEntries: [],
      openGroups: new Set(),
      ruleErrors: new Set(),
      busy: false,
      errorMessage: '',
    };
    const state = this.#state;

    if (this.#documentRef !== null && typeof this.#documentRef.addEventListener === 'function') {
      this.#keyHandler = (event) => {
        if (event.key === 'Escape' && this.#state !== null && !this.#state.busy) {
          event.preventDefault();
          this.close();
        }
      };
      this.#documentRef.addEventListener('keydown', this.#keyHandler);
    }

    this.#render({ initialFocus: true });

    new Promise((resolve) => {
      resolve(loadProtocol());
    }).then(
      (protocol) => {
        if (this.#state !== state) {
          return;
        }
        state.groups = protocol.groups.map((group) => ({
          key: group.key,
          label: group.label,
          entries: group.rules.map((rule) => ({ rule, enabled: rule.enabled, text: rule.text })),
        }));
        state.styleEntries = SceneStyleOptions.map((option) => ({
          option,
          loaded: protocol.sceneStyles[option.value],
          text: protocol.sceneStyles[option.value],
        }));
        if (state.campaign === null) {
          state.values.timeRollOdds = String(protocol.timeRollOdds);
        }
        state.protocolPhase = CampaignModal.#ProtocolPhase.Loaded;
        this.#renderKeepingFocus();
      },
      (loadError) => {
        if (this.#state !== state) {
          return;
        }
        state.protocolError = ErrorText.of(loadError);
        state.protocolPhase = CampaignModal.#ProtocolPhase.Failed;
        this.#renderKeepingFocus();
      },
    );
  }

  /**
   * @returns {void}
   */
  close() {
    if (this.#keyHandler !== null && this.#documentRef !== null && typeof this.#documentRef.removeEventListener === 'function') {
      this.#documentRef.removeEventListener('keydown', this.#keyHandler);
    }
    this.#keyHandler = null;
    this.#state = null;
    this.#modalRoot.replaceChildren();
  }

  /**
   * @param {{initialFocus?: boolean, returnFocusId?: string}} [options]
   * @returns {void}
   */
  #renderKeepingFocus({ initialFocus = false, returnFocusId = '' } = {}) {
    if (this.#documentRef === null) {
      return;
    }
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#modalRoot,
      scrollSelector: CampaignModal.#ScrollSelector,
      renderFn: () => {
        this.#render({ initialFocus });
      },
      returnFocusId,
    });
  }

  /**
   * @param {{initialFocus?: boolean}} [options]
   * @returns {void}
   */
  #render({ initialFocus = false } = {}) {
    if (this.#state === null || this.#documentRef === null) {
      return;
    }

    const state = this.#state;
    const isEdit = state.campaign !== null;
    const isSolo = state.values.campaignType === CampaignModal.#CampaignType.Solo;
    const timeRollReady = isEdit || state.protocolPhase === CampaignModal.#ProtocolPhase.Loaded;
    const timeRollLoading = !isEdit && state.protocolPhase === CampaignModal.#ProtocolPhase.Loading;

    const backdrop = this.#documentRef.createElement('div');
    backdrop.className = CampaignModal.#Css.Backdrop;
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop && !state.busy) {
        this.close();
      }
    });

    const card = this.#documentRef.createElement('form');
    card.className = CampaignModal.#Css.Card;
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', CampaignModal.#Ids.ModalTitle);
    card.noValidate = true;

    const header = this.#documentRef.createElement('div');
    header.className = CampaignModal.#Css.Header;

    const titleHeading = this.#documentRef.createElement('h2');
    titleHeading.id = CampaignModal.#Ids.ModalTitle;
    titleHeading.className = CampaignModal.#Css.Title;
    titleHeading.textContent = isEdit ? CampaignModal.#Text.EditTitle : CampaignModal.#Text.NewTitle;

    const headerActions = this.#documentRef.createElement('div');
    headerActions.className = CampaignModal.#Css.FooterActions;

    if (!isEdit && typeof this.#onOpenBuilder === 'function') {
      const builderButton = this.#documentRef.createElement('button');
      builderButton.id = CampaignModal.#Ids.BuilderButton;
      builderButton.type = 'button';
      builderButton.className = CampaignModal.#Css.ButtonSecondaryCompact;
      builderButton.textContent = CampaignModal.#Text.OpenBuilder;
      builderButton.disabled = state.busy;
      builderButton.addEventListener('click', () => {
        if (!state.busy) {
          this.close();
          this.#onOpenBuilder();
        }
      });
      headerActions.append(builderButton);
    }

    const closeButton = this.#documentRef.createElement('button');
    closeButton.type = 'button';
    closeButton.className = CampaignModal.#Css.ButtonGhostCompact;
    closeButton.textContent = CampaignModal.#Text.Close;
    closeButton.disabled = state.busy;
    closeButton.addEventListener('click', () => {
      if (!state.busy) {
        this.close();
      }
    });
    headerActions.append(closeButton);
    header.append(titleHeading, headerActions);

    const body = this.#documentRef.createElement('div');
    body.className = CampaignModal.#Css.Body;

    if (isEdit) {
      const typeGroup = this.#documentRef.createElement('div');
      typeGroup.className = CampaignModal.#Css.FieldGroup;
      const typeLabel = this.#documentRef.createElement('span');
      typeLabel.className = CampaignModal.#Css.FieldLabel;
      typeLabel.textContent = CampaignModal.#Text.TypeLabel;
      const typeBadgeRow = this.#documentRef.createElement('div');
      const typeBadge = this.#documentRef.createElement('span');
      typeBadge.id = CampaignModal.#Ids.TypeBadge;
      typeBadge.className = CampaignModal.#Css.TagPill;
      typeBadge.textContent = CampaignModal.#CampaignTypeLabels[state.values.campaignType];
      typeBadgeRow.append(typeBadge);
      typeGroup.append(typeLabel, typeBadgeRow);
      body.append(typeGroup);
    } else {
      const typeSelect = this.#documentRef.createElement('select');
      typeSelect.id = CampaignModal.#Ids.TypeSelect;
      typeSelect.className = CampaignModal.#Css.FieldControl;
      typeSelect.disabled = state.busy;
      for (const optionDef of CampaignModal.#CampaignTypeOptions) {
        const optionEl = this.#documentRef.createElement('option');
        optionEl.value = optionDef.value;
        optionEl.textContent = optionDef.label;
        typeSelect.append(optionEl);
      }
      typeSelect.value = state.values.campaignType;
      typeSelect.addEventListener('change', () => {
        state.values.campaignType = typeSelect.value;
        state.values.scribeInterval = state.values.campaignType === CampaignModal.#CampaignType.Solo
          ? String(CampaignModal.#Defaults.SoloScribeInterval)
          : state.defaultScribeInterval;
        this.#renderKeepingFocus({ returnFocusId: CampaignModal.#Ids.TypeSelect });
      });
      body.append(this.#createField(CampaignModal.#Text.TypeLabel, typeSelect));
    }

    const titleInput = this.#documentRef.createElement('input');
    titleInput.id = CampaignModal.#Ids.TitleInput;
    titleInput.type = 'text';
    titleInput.className = CampaignModal.#Css.FieldControl;
    titleInput.required = true;
    titleInput.setAttribute('aria-required', 'true');
    titleInput.value = state.values.title;
    titleInput.disabled = state.busy;
    titleInput.placeholder = CampaignModal.#Text.TitlePlaceholder;
    titleInput.addEventListener('input', () => {
      state.values.title = titleInput.value;
    });
    body.append(this.#createField(CampaignModal.#Text.TitleLabel, titleInput, { required: true }));

    const premiseInput = this.#documentRef.createElement('textarea');
    premiseInput.id = CampaignModal.#Ids.PremiseInput;
    premiseInput.className = CampaignModal.#Css.FieldControl;
    premiseInput.rows = CampaignModal.#Defaults.TitleRows;
    premiseInput.value = state.values.premise;
    premiseInput.disabled = state.busy;
    premiseInput.placeholder = CampaignModal.#Text.PremisePlaceholder;
    premiseInput.addEventListener('input', () => {
      state.values.premise = premiseInput.value;
    });
    body.append(this.#createField(CampaignModal.#Text.PremiseLabel, premiseInput));

    const styleInput = this.#documentRef.createElement('textarea');
    styleInput.id = CampaignModal.#Ids.StyleInput;
    styleInput.className = CampaignModal.#Css.FieldControl;
    styleInput.rows = CampaignModal.#Defaults.StyleRows;
    styleInput.value = state.values.styleNotes;
    styleInput.disabled = state.busy;
    styleInput.placeholder = CampaignModal.#Text.StylePlaceholder;
    styleInput.addEventListener('input', () => {
      state.values.styleNotes = styleInput.value;
    });
    body.append(this.#createField(CampaignModal.#Text.StyleLabel, styleInput));

    const forcedInput = this.#documentRef.createElement('input');
    forcedInput.id = CampaignModal.#Ids.ForcedRelationInput;
    forcedInput.type = 'text';
    forcedInput.className = CampaignModal.#Css.FieldControl;
    forcedInput.maxLength = CampaignModal.#Defaults.MaxForcedRelationLength;
    forcedInput.value = state.values.forcedRelation;
    forcedInput.disabled = state.busy;
    forcedInput.placeholder = CampaignModal.#Text.ForcedRelationPlaceholder;
    forcedInput.addEventListener('input', () => {
      state.values.forcedRelation = forcedInput.value;
    });
    const forcedField = this.#createField(CampaignModal.#Text.ForcedRelationLabel, forcedInput);

    const presetRow = this.#documentRef.createElement('div');
    presetRow.className = CampaignModal.#Css.PresetRow;
    const trimmedCurrentPreset = state.values.forcedRelation.trim();
    for (let presetIndex = 0; presetIndex < CampaignModal.#ForcedRelationPresets.length; presetIndex += 1) {
      const presetText = CampaignModal.#ForcedRelationPresets[presetIndex];
      const presetBtn = this.#documentRef.createElement('button');
      presetBtn.id = `${CampaignModal.#Ids.ForcedPresetPrefix}${presetIndex}`;
      presetBtn.type = 'button';
      presetBtn.className = trimmedCurrentPreset === presetText
        ? CampaignModal.#Css.PresetChipActive
        : CampaignModal.#Css.PresetChip;
      presetBtn.textContent = presetText;
      presetBtn.disabled = state.busy;
      presetBtn.addEventListener('click', () => {
        state.values.forcedRelation = presetText;
        this.#renderKeepingFocus({ returnFocusId: presetBtn.id });
      });
      presetRow.append(presetBtn);
    }
    const clearPresetBtn = this.#documentRef.createElement('button');
    clearPresetBtn.id = CampaignModal.#Ids.ForcedClearButton;
    clearPresetBtn.type = 'button';
    clearPresetBtn.className = CampaignModal.#Css.PresetChip;
    clearPresetBtn.textContent = CampaignModal.#Text.Clear;
    clearPresetBtn.disabled = state.busy;
    clearPresetBtn.addEventListener('click', () => {
      state.values.forcedRelation = '';
      this.#renderKeepingFocus({ returnFocusId: CampaignModal.#Ids.ForcedRelationInput });
    });
    presetRow.append(clearPresetBtn);
    forcedField.append(presetRow);
    body.append(forcedField);

    const oddsRow = this.#documentRef.createElement('div');
    oddsRow.className = CampaignModal.#Css.GridTwo;

    oddsRow.append(this.#createField(
      CampaignModal.#Text.PublicOddsLabel,
      this.#createNumberInput({
        id: CampaignModal.#Ids.PublicOddsInput,
        value: state.values.encounterPublicOdds,
        disabled: state.busy,
        onInput: (nextValue) => {
          state.values.encounterPublicOdds = nextValue;
        },
      }),
    ));

    oddsRow.append(this.#createField(
      CampaignModal.#Text.PrivateOddsLabel,
      this.#createNumberInput({
        id: CampaignModal.#Ids.PrivateOddsInput,
        value: state.values.encounterPrivateOdds,
        disabled: state.busy,
        onInput: (nextValue) => {
          state.values.encounterPrivateOdds = nextValue;
        },
      }),
    ));

    const timeRollOddsInput = this.#createNumberInput({
      id: CampaignModal.#Ids.TimeRollOddsInput,
      value: state.values.timeRollOdds,
      disabled: state.busy || !timeRollReady,
      onInput: (nextValue) => {
        state.values.timeRollOdds = nextValue;
      },
    });
    if (timeRollLoading) {
      timeRollOddsInput.className = CampaignModal.#Css.FieldControlLoading;
    }
    oddsRow.append(this.#createField(CampaignModal.#Text.TimeRollOddsLabel, timeRollOddsInput));

    if (!isSolo) {
      oddsRow.append(this.#createField(
        CampaignModal.#Text.ScribeIntervalLabel,
        this.#createNumberInput({
          id: CampaignModal.#Ids.ScribeIntervalInput,
          value: state.values.scribeInterval,
          disabled: state.busy,
          onInput: (nextValue) => {
            state.values.scribeInterval = nextValue;
          },
        }),
      ));
    }

    body.append(oddsRow);

    if (isEdit) {
      const playerSelect = this.#documentRef.createElement('select');
      playerSelect.id = CampaignModal.#Ids.PlayerSelect;
      playerSelect.className = CampaignModal.#Css.FieldControl;
      playerSelect.disabled = state.busy;

      const noneOption = this.#documentRef.createElement('option');
      noneOption.value = '';
      noneOption.textContent = CampaignModal.#Text.PlayerNoneOption;
      playerSelect.append(noneOption);

      for (const character of state.characters) {
        const option = this.#documentRef.createElement('option');
        option.value = character.id;
        option.textContent = `${character.name} (@${character.slug})`;
        playerSelect.append(option);
      }
      playerSelect.value = state.values.playerCharacterId;
      playerSelect.addEventListener('change', () => {
        state.values.playerCharacterId = playerSelect.value;
      });
      body.append(this.#createField(CampaignModal.#Text.PlayerLabel, playerSelect));
    }

    body.append(this.#createProtocolSection(state, {
      headingText: CampaignModal.#Text.RulesHeading,
      loadingText: CampaignModal.#Text.RulesLoading,
      failedText: CampaignModal.#Text.RulesLoadFailed,
      appendLoaded: (section) => {
        for (const [groupIndex, group] of state.groups.entries()) {
          const groupSection = CollapsibleSection.build({
            documentRef: this.#documentRef,
            id: `${CampaignModal.#Ids.RuleGroupPrefix}${groupIndex}`,
            key: group.key,
            title: group.label,
            openKeys: state.openGroups,
          });
          for (const entry of group.entries) {
            const ruleId = entry.rule.ruleId;
            const ruleBlock = this.#documentRef.createElement('div');
            ruleBlock.className = CampaignModal.#Css.FieldGroup;

            const enabledLabel = this.#documentRef.createElement('label');
            enabledLabel.className = CampaignModal.#Css.CheckboxRow;
            const enabledBox = this.#documentRef.createElement('input');
            enabledBox.id = `${CampaignModal.#Ids.RuleEnabledPrefix}${ruleId}`;
            enabledBox.type = 'checkbox';
            enabledBox.checked = entry.enabled;
            enabledBox.disabled = state.busy;
            enabledBox.addEventListener('change', () => {
              entry.enabled = enabledBox.checked;
            });
            const enabledText = this.#documentRef.createElement('span');
            enabledText.textContent = entry.rule.title;
            enabledLabel.append(enabledBox, enabledText);
            ruleBlock.append(enabledLabel);

            if (isEdit) {
              const textInput = this.#documentRef.createElement('textarea');
              textInput.id = `${CampaignModal.#Ids.RuleTextPrefix}${ruleId}`;
              textInput.className = CampaignModal.#Css.FieldControl;
              textInput.rows = CampaignModal.#Defaults.RuleTextRows;
              textInput.value = entry.text;
              textInput.disabled = state.busy;
              textInput.required = true;
              textInput.setAttribute(CampaignModal.#Aria.Required, CampaignModal.#Aria.True);
              textInput.setAttribute(CampaignModal.#Aria.Label, `${CampaignModal.#Text.RuleTextAriaPrefix}${entry.rule.title}`);
              textInput.addEventListener('input', () => {
                entry.text = textInput.value;
              });
              ruleBlock.append(this.#createField(CampaignModal.#Text.RuleTextLabel, textInput, { required: true }));
              if (state.ruleErrors.has(ruleId)) {
                const errorLine = this.#documentRef.createElement('div');
                errorLine.id = `${CampaignModal.#Ids.RuleErrorPrefix}${ruleId}`;
                errorLine.className = CampaignModal.#Css.AlertDanger;
                errorLine.textContent = CampaignModal.#Errors.RuleTextEmpty;
                textInput.setAttribute(CampaignModal.#Aria.Invalid, CampaignModal.#Aria.True);
                textInput.setAttribute(CampaignModal.#Aria.DescribedBy, errorLine.id);
                ruleBlock.append(errorLine);
              }
            }
            groupSection.content.append(ruleBlock);
          }
          section.append(groupSection.details);
        }
      },
    }));

    if (isEdit) {
      body.append(this.#createProtocolSection(state, {
        headingText: CampaignModal.#Text.SceneStylesHeading,
        loadingText: CampaignModal.#Text.SceneStylesLoading,
        failedText: CampaignModal.#Text.SceneStylesLoadFailed,
        appendLoaded: (section) => {
          for (const styleEntry of state.styleEntries) {
            const styleTextarea = this.#documentRef.createElement('textarea');
            styleTextarea.id = `${CampaignModal.#Ids.SceneStylePrefix}${styleEntry.option.value}`;
            styleTextarea.className = CampaignModal.#Css.FieldControl;
            styleTextarea.rows = CampaignModal.#Defaults.SceneStyleRows;
            styleTextarea.value = styleEntry.text;
            styleTextarea.disabled = state.busy;
            styleTextarea.addEventListener('input', () => {
              styleEntry.text = styleTextarea.value;
            });
            section.append(this.#createField(styleEntry.option.label, styleTextarea));
          }
        },
      }));
    }

    if (state.errorMessage.length > 0) {
      const errorBox = this.#documentRef.createElement('div');
      errorBox.className = CampaignModal.#Css.AlertDanger;
      errorBox.setAttribute('role', 'alert');
      errorBox.textContent = state.errorMessage;
      body.append(errorBox);
    }

    const footer = this.#documentRef.createElement('div');
    footer.className = CampaignModal.#Css.Footer;

    if (isEdit) {
      const deleteButton = this.#documentRef.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = CampaignModal.#Css.ButtonDanger;
      deleteButton.textContent = CampaignModal.#Text.Delete;
      deleteButton.disabled = state.busy;
      deleteButton.addEventListener('click', () => {
        if (!state.busy && state.campaign !== null) {
          const targetCampaign = state.campaign;
          this.close();
          this.#onRequestDelete(targetCampaign);
        }
      });
      footer.append(deleteButton);
    }

    const rightActions = this.#documentRef.createElement('div');
    rightActions.className = CampaignModal.#Css.FooterActions;

    const cancelButton = this.#documentRef.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = CampaignModal.#Css.ButtonSecondary;
    cancelButton.textContent = CampaignModal.#Text.Cancel;
    cancelButton.disabled = state.busy;
    cancelButton.addEventListener('click', () => {
      if (!state.busy) {
        this.close();
      }
    });

    const saveButton = this.#documentRef.createElement('button');
    saveButton.type = 'submit';
    saveButton.className = state.busy ? CampaignModal.#Css.ButtonPrimaryLoading : CampaignModal.#Css.ButtonPrimary;
    saveButton.textContent = state.busy ? CampaignModal.#Text.Saving : CampaignModal.#Text.Save;
    saveButton.disabled = state.busy;

    rightActions.append(cancelButton, saveButton);
    footer.append(rightActions);

    card.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (state.busy) {
        return;
      }

      const trimmedTitle = state.values.title.trim();
      if (trimmedTitle.length === 0) {
        state.errorMessage = CampaignModal.#Errors.TitleRequired;
        this.#renderKeepingFocus();
        return;
      }

      state.ruleErrors = new Set();
      if (isEdit) {
        for (const group of state.groups) {
          for (const entry of group.entries) {
            if (entry.text.trim().length === 0) {
              state.ruleErrors.add(entry.rule.ruleId);
              state.openGroups.add(group.key);
            }
          }
        }
      }
      if (state.ruleErrors.size > 0) {
        state.errorMessage = CampaignModal.#Errors.RuleTextEmpty;
        this.#renderKeepingFocus();
        return;
      }

      if (CampaignModal.#ForbiddenPattern.test(state.values.forcedRelation)) {
        state.errorMessage = CampaignModal.#Errors.ForcedRelationChars;
        this.#renderKeepingFocus();
        return;
      }
      const trimmedForcedRelation = state.values.forcedRelation.trim();
      if (Array.from(trimmedForcedRelation).length > CampaignModal.#Defaults.MaxForcedRelationLength) {
        state.errorMessage = CampaignModal.#Errors.ForcedRelationLength;
        this.#renderKeepingFocus();
        return;
      }

      const publicOdds = Number.parseInt(state.values.encounterPublicOdds, 10);
      const privateOdds = Number.parseInt(state.values.encounterPrivateOdds, 10);
      if (
        !CampaignModal.#DigitsPattern.test(state.values.encounterPublicOdds.trim()) ||
        !Number.isSafeInteger(publicOdds) ||
        publicOdds < 0
      ) {
        state.errorMessage = CampaignModal.#Errors.PublicOddsInvalid;
        this.#renderKeepingFocus();
        return;
      }
      if (
        !CampaignModal.#DigitsPattern.test(state.values.encounterPrivateOdds.trim()) ||
        !Number.isSafeInteger(privateOdds) ||
        privateOdds < 0
      ) {
        state.errorMessage = CampaignModal.#Errors.PrivateOddsInvalid;
        this.#renderKeepingFocus();
        return;
      }

      const timeRollOdds = Number.parseInt(state.values.timeRollOdds, CampaignModal.#DecimalRadix);
      if (
        timeRollReady && (
          !CampaignModal.#DigitsPattern.test(state.values.timeRollOdds.trim()) ||
          !Number.isSafeInteger(timeRollOdds) ||
          timeRollOdds < CampaignModal.#MinOdds
        )
      ) {
        state.errorMessage = CampaignModal.#Errors.TimeRollOddsInvalid;
        this.#renderKeepingFocus();
        return;
      }

      let scribeInterval = CampaignModal.#Defaults.SoloScribeInterval;
      if (isSolo) {
        scribeInterval = isEdit
          ? Number(state.values.scribeInterval)
          : CampaignModal.#Defaults.SoloScribeInterval;
      } else {
        scribeInterval = Number.parseInt(state.values.scribeInterval, 10);
        if (
          !CampaignModal.#DigitsPattern.test(state.values.scribeInterval.trim()) ||
          !Number.isSafeInteger(scribeInterval) ||
          scribeInterval < 0
        ) {
          state.errorMessage = CampaignModal.#Errors.ScribeIntervalInvalid;
          this.#renderKeepingFocus();
          return;
        }
      }

      const payload = {
        title: trimmedTitle,
        premise: state.values.premise,
        styleNotes: state.values.styleNotes,
        encounterPublicOdds: publicOdds,
        encounterPrivateOdds: privateOdds,
        scribeInterval,
      };
      if (timeRollReady) {
        payload.timeRollOdds = timeRollOdds;
      }
      if (!isEdit) {
        payload.campaignType = state.values.campaignType;
        if (trimmedForcedRelation.length > 0) {
          payload.encounterConfig = { forcedRelation: trimmedForcedRelation };
        }
      } else {
        payload.playerCharacterId = state.values.playerCharacterId.length > 0 ? state.values.playerCharacterId : null;
        if (trimmedForcedRelation !== state.originalForcedRelation) {
          const existingConfig = state.campaign.encounterConfig;
          payload.encounterConfig = existingConfig !== null && typeof existingConfig === 'object'
            ? { ...existingConfig, forcedRelation: trimmedForcedRelation }
            : { forcedRelation: trimmedForcedRelation };
        }
      }

      if (state.protocolPhase === CampaignModal.#ProtocolPhase.Loaded) {
        if (!isEdit) {
          payload.ruleSwitches = Object.fromEntries(
            state.groups.flatMap((group) => group.entries.map((entry) => [entry.rule.ruleId, entry.enabled])),
          );
        } else {
          const changedRules = [];
          for (const group of state.groups) {
            for (const entry of group.entries) {
              const trimmedText = entry.text.trim();
              const enabledChanged = entry.enabled !== entry.rule.enabled;
              const textChanged = trimmedText !== entry.rule.text;
              if (enabledChanged || textChanged) {
                changedRules.push({
                  ruleId: entry.rule.ruleId,
                  ...(enabledChanged ? { enabled: entry.enabled } : {}),
                  ...(textChanged ? { text: trimmedText } : {}),
                });
              }
            }
          }
          if (changedRules.length > 0) {
            payload.rules = changedRules;
          }
          const changedStyles = state.styleEntries
            .filter((styleEntry) => styleEntry.text !== styleEntry.loaded)
            .map((styleEntry) => [styleEntry.option.value, styleEntry.text]);
          if (changedStyles.length > 0) {
            payload.sceneStyles = Object.fromEntries(changedStyles);
          }
        }
      }

      state.busy = true;
      state.errorMessage = '';
      this.#renderKeepingFocus();
      try {
        await this.#onSave(payload, state.campaign);
        this.close();
      } catch (saveError) {
        if (this.#state === state) {
          state.busy = false;
          state.errorMessage = ErrorText.of(saveError);
          this.#renderKeepingFocus();
        }
      }
    });

    card.append(header, body, footer);
    backdrop.append(card);
    this.#modalRoot.replaceChildren(backdrop);

    if (initialFocus && !state.busy && typeof titleInput.focus === 'function') {
      titleInput.focus();
    }
  }

  /**
   * @param {object} state
   * @param {{headingText: string, loadingText: string, failedText: string, appendLoaded: (section: HTMLElement) => void}} options
   * @returns {HTMLElement}
   */
  #createProtocolSection(state, { headingText, loadingText, failedText, appendLoaded }) {
    const section = this.#documentRef.createElement('div');
    section.className = CampaignModal.#Css.ProtocolSection;

    const heading = this.#documentRef.createElement('h3');
    heading.className = CampaignModal.#Css.SectionTitle;
    heading.textContent = headingText;
    section.append(heading);

    if (state.protocolPhase === CampaignModal.#ProtocolPhase.Loaded) {
      appendLoaded(section);
      return section;
    }

    const statusLine = this.#documentRef.createElement('div');
    if (state.protocolPhase === CampaignModal.#ProtocolPhase.Failed) {
      statusLine.className = CampaignModal.#Css.AlertDanger;
      statusLine.textContent = `${failedText}${state.protocolError}`;
    } else {
      statusLine.className = CampaignModal.#Css.FieldHint;
      statusLine.textContent = loadingText;
    }
    section.append(statusLine);
    return section;
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #createField(labelText, controlElement, { required = false } = {}) {
    const group = this.#documentRef.createElement('div');
    group.className = CampaignModal.#Css.FieldGroup;

    const label = this.#documentRef.createElement('label');
    label.className = CampaignModal.#Css.FieldLabel;
    if (typeof controlElement.id === 'string' && controlElement.id.length > 0) {
      label.setAttribute('for', controlElement.id);
    }
    label.textContent = labelText;

    if (required) {
      const marker = this.#documentRef.createElement('span');
      marker.className = CampaignModal.#Css.RequiredMarker;
      marker.setAttribute('aria-hidden', 'true');
      marker.textContent = '*';
      label.append(marker);
    }

    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {{id: string, value: string, disabled: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLElement}
   */
  #createNumberInput({ id, value, disabled, onInput }) {
    const input = this.#documentRef.createElement(CampaignModal.#NumberInput.Tag);
    input.id = id;
    input.type = CampaignModal.#NumberInput.Type;
    input.min = CampaignModal.#NumberInput.Min;
    input.step = CampaignModal.#NumberInput.Step;
    input.className = CampaignModal.#Css.FieldControl;
    input.value = value;
    input.disabled = disabled;
    input.addEventListener(CampaignModal.#NumberInput.Event, () => {
      onInput(input.value);
    });
    return input;
  }
}
