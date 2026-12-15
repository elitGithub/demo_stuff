import { BuilderDraftState } from './BuilderDraftState.mjs';
import { ErrorText } from './ErrorText.mjs';
import { TimeOfDayOptions } from './TimeOfDayOptions.mjs';

export class BuilderOpeningSection {
  static Settings = Object.freeze({
    Empty: '',
    Hyphen: '-',
    RequiredStar: '*',
    Zero: 0,
    One: 1,
    CompactRows: 2,
    TextareaRows: 3,
    OpeningRows: 6,
    TurnRows: 4,
    AbortErrorName: 'AbortError',
    NpcNameKey: 'name',
    ProseSampleForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/,
    SettingOptions: Object.freeze([
      Object.freeze({ value: '', label: '(Auto / unset)' }),
      Object.freeze({ value: BuilderDraftState.SceneSetting.Indoors, label: 'Indoors' }),
      Object.freeze({ value: BuilderDraftState.SceneSetting.Outdoors, label: 'Outdoors' }),
    ]),
    BusyLevelOptions: Object.freeze([
      Object.freeze({ value: '', label: '(Auto / unset)' }),
      ...BuilderDraftState.BusyLevels.map((level) => Object.freeze({ value: level.key, label: level.label })),
    ]),
    TimeOfDaySelectOptions: Object.freeze(
      TimeOfDayOptions.Labels.map((label) => Object.freeze({ value: label, label })),
    ),
    StatusLabels: Object.freeze({
      [BuilderDraftState.Status.Ready]: 'Ready',
      [BuilderDraftState.Status.Attention]: 'Needs attention',
      [BuilderDraftState.Status.Optional]: 'Optional',
    }),
    StatusDotPrefix: 'builder-status-dot is-',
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
    Variant: Object.freeze({
      Secondary: 'secondary',
      Danger: 'danger',
    }),
    Tag: Object.freeze({
      Div: 'div',
      Section: 'section',
      HeadingThree: 'h3',
      Paragraph: 'p',
      Span: 'span',
      Label: 'label',
      Input: 'input',
      Textarea: 'textarea',
      Select: 'select',
      Option: 'option',
      Button: 'button',
    }),
    InputType: Object.freeze({
      Text: 'text',
      Number: 'number',
      Button: 'button',
    }),
    Event: Object.freeze({
      Click: 'click',
      Input: 'input',
      Change: 'change',
    }),
    Attr: Object.freeze({
      For: 'for',
      AriaHidden: 'aria-hidden',
      AriaPressed: 'aria-pressed',
      AriaRequired: 'aria-required',
      True: 'true',
      False: 'false',
    }),
    Ids: Object.freeze({
      Location: 'builder-opening-location',
      Day: BuilderDraftState.FieldIds.OpeningDay,
      TimeLabel: 'builder-opening-time-label',
      SceneType: 'builder-opening-scene-type',
      Setting: 'builder-opening-setting',
      BusyLevel: 'builder-opening-busy-level',
      AddFactBtn: 'builder-opening-add-fact-btn',
      FactKeyPrefix: BuilderDraftState.FieldIds.OpeningFactKeyPrefix,
      FactTextPrefix: BuilderDraftState.FieldIds.OpeningFactTextPrefix,
      FactRemovePrefix: 'builder-opening-fact-remove-',
      ModePrefix: 'builder-opening-mode-',
      GenerateOpeningBtn: 'builder-generate-opening-btn',
      OpeningMessage: 'builder-opening-message',
      AssistedPrompt: 'builder-assisted-prompt',
      AssistedDraft: 'builder-assisted-draft',
      AssistedGenerateBtn: 'builder-assisted-generate-btn',
      TurnRolePrefix: 'builder-turn-role-',
      TurnTextPrefix: BuilderDraftState.FieldIds.TurnTextPrefix,
      TurnRemovePrefix: 'builder-turn-remove-',
      TurnAddBtn: 'builder-turn-add-btn',
      NpcsCard: 'builder-opening-npcs-section',
      AddNpcBtn: 'builder-opening-add-npc-btn',
      NpcCardPrefix: 'builder-opening-npc-card-',
      NpcFieldPrefix: BuilderDraftState.FieldIds.OpeningNpcFieldPrefix,
      NpcRemovePrefix: 'builder-opening-npc-remove-',
      LaunchSummary: 'builder-launch-summary',
      SummaryJumpPrefix: 'builder-summary-jump-',
    }),
    Css: Object.freeze({
      Stack: 'builder-section-stack',
      Card: 'builder-section-card',
      SectionHeader: 'section-header',
      SectionTitle: 'section-title',
      GridTwo: 'form-grid-two',
      FieldGroup: 'field-group',
      FieldLabel: 'field-label',
      FieldControl: 'field-control',
      RequiredMarker: 'required-marker',
      ActionsSplit: 'action-row-split',
      ActionsEnd: 'action-row-end',
      ModeBar: 'builder-mode-bar',
      PillBtn: 'btn btn-secondary btn-compact',
      PillBtnActive: 'btn btn-primary btn-compact',
      FactRow: 'scene-fact-row',
      CardList: 'card-list',
      TurnCard: 'builder-turn-card',
      NpcCard: 'builder-cast-card',
      SummaryStats: 'builder-summary-stats',
      SummaryStat: 'builder-summary-stat',
      SummaryStatLabel: 'item-meta',
      SummaryStatValue: 'item-title',
      SummaryJumpList: 'builder-summary-jumps',
      SummaryJumpBtn: 'builder-summary-jump-btn',
      ItemTitle: 'item-title',
      Meta: 'item-meta',
      TagPill: 'tag-pill',
      ButtonSecondary: 'btn btn-secondary',
      ButtonSecondaryLoading: 'btn btn-secondary is-loading',
      ButtonSecondaryCompact: 'btn btn-secondary btn-compact',
      ButtonDangerCompact: 'btn is-danger btn-compact',
    }),
    Text: Object.freeze({
      SceneHeading: 'Opening Scene',
      LocationLabel: 'Location',
      LocationPlaceholder: 'Starting location (e.g. Harbor Lantern Inn)',
      DayLabel: 'Day',
      TimeLabel: 'Time of day',
      SceneTypeLabel: 'Scene visibility',
      SettingLabel: 'Setting (optional)',
      BusyLevelLabel: 'Busy level (optional)',
      FactsHeading: 'Scene Facts',
      AddFact: '+ Add Fact',
      EmptyFacts: 'No opening scene facts yet. Add facts like weather, lighting, or atmosphere.',
      FactKeyPlaceholder: 'Key (e.g. weather)',
      FactTextPlaceholder: 'Detail (e.g. Heavy rain drumming on the slate roof)',
      OpeningProseHeading: 'Opening Prose & Turns',
      OpeningModeLabel: 'Opening style',
      GenerateOpening: 'AI Generate Opening',
      Generating: 'Generating...',
      OpeningMessageLabel: 'Opening message',
      OpeningMessagePlaceholder: 'Opening narration or scene setup (optional)',
      AssistedPromptLabel: 'Scene prompt (optional)',
      AssistedPromptPlaceholder: 'Describe what happens as the scene opens',
      AssistedDraftLabel: 'Rough draft (optional)',
      AssistedDraftPlaceholder: 'Paste a rough draft or beats for AI to expand',
      SuggestWithAi: 'Suggest with AI',
      TurnsEmpty: 'No opening turns added yet.',
      TurnRoleLabel: 'Speaker role',
      TurnTextLabel: 'Turn text',
      TurnTextPlaceholder: 'Write narration or dialogue (supports @speaker: markers)',
      AddTurn: '+ Add Turn',
      NpcsHeading: 'Opening Encounter NPCs',
      AddNpc: '+ Add NPC',
      EmptyNpcs: 'No opening encounter NPCs yet. Add NPCs present in the opening scene or generate an opening.',
      EnsembleNpcsHint: 'Opening encounter NPCs are only used in Solo campaigns.',
      NpcFallbackPrefix: 'NPC #',
      Remove: 'Remove',
      SummaryHeading: 'Launch Readiness Summary',
      SummaryTitleLabel: 'Title',
      SummaryTypeLabel: 'Campaign type',
      SummaryPlayerLabel: 'Player',
      SummaryCastLabel: 'Cast',
      SummaryLoreLabel: 'World lore',
      SummaryHooksLabel: 'Story hooks',
      SummaryRulesLabel: 'Rule overrides',
      UntitledDraft: 'Untitled draft',
      PlayerSkipped: 'Skipped (Narrator-only)',
      PlayerUnnamed: 'Included (unnamed)',
      GeneratedOpeningSuccess: 'Generated opening scene.',
    }),
    Errors: Object.freeze({
      Options: 'BuilderOpeningSection options must be a plain object.',
      Api: 'BuilderOpeningSection api instance is required.',
      ProseSampleLength: `Prose sample must be at most ${BuilderDraftState.Limits.MaxProseSampleLength} characters.`,
      ProseSampleChars: 'Prose sample must not contain <, >, NUL, or control characters.',
    }),
  });

  #documentRef;
  #api;
  #onDraftMutated;
  #onRerender;
  #onAlert;
  #onJumpToSection;
  #isOpenCheck;

  #destroyed = false;
  #generation = BuilderOpeningSection.Settings.Zero;
  #generating = false;
  #activeAbort = null;
  #openingSummaryDotEl = null;
  #openingSummaryBadgeEl = null;

  /**
   * @param {{documentRef?: Document | null, api: object, onDraftMutated?: (() => void) | null, onRerender?: ((focusId?: string) => void) | null, onAlert?: ((message: string, level?: string) => void) | null, onJumpToSection?: ((sectionId: string) => void) | null, isOpenCheck?: (() => boolean) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const cfg = BuilderOpeningSection.Settings;
    if (options === null || typeof options !== cfg.ValueType.Object || Array.isArray(options)) {
      throw new TypeError(cfg.Errors.Options);
    }
    const {
      documentRef = null,
      api,
      onDraftMutated = null,
      onRerender = null,
      onAlert = null,
      onJumpToSection = null,
      isOpenCheck = null,
    } = options;
    if (api === null || typeof api !== cfg.ValueType.Object) {
      throw new TypeError(cfg.Errors.Api);
    }
    this.#documentRef = documentRef ?? (typeof document !== cfg.ValueType.Undefined ? document : null);
    this.#api = api;
    this.#onDraftMutated = typeof onDraftMutated === cfg.ValueType.Function ? onDraftMutated : () => {};
    this.#onRerender = typeof onRerender === cfg.ValueType.Function ? onRerender : () => {};
    this.#onAlert = typeof onAlert === cfg.ValueType.Function ? onAlert : () => {};
    this.#onJumpToSection = typeof onJumpToSection === cfg.ValueType.Function ? onJumpToSection : () => {};
    this.#isOpenCheck = typeof isOpenCheck === cfg.ValueType.Function ? isOpenCheck : () => true;
  }

  /**
   * @returns {void}
   */
  resetDraftUiState() {
    this.close();
  }

  /**
   * @returns {void}
   */
  close() {
    this.#generation += BuilderOpeningSection.Settings.One;
    this.#generating = false;
    if (this.#activeAbort !== null && !this.#activeAbort.signal.aborted) {
      this.#activeAbort.abort();
    }
    this.#activeAbort = null;
  }

  /**
   * @returns {void}
   */
  destroy() {
    this.#destroyed = true;
    this.close();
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
    const cfg = BuilderOpeningSection.Settings;
    const limits = BuilderDraftState.Limits;
    const isBusy = disabled || this.#generating;
    const isSolo = draft.campaignType === BuilderDraftState.CampaignType.Solo;
    const opening = draft.opening;
    this.#openingSummaryDotEl = null;
    this.#openingSummaryBadgeEl = null;

    const stack = this.#documentRef.createElement(cfg.Tag.Div);
    stack.className = cfg.Css.Stack;

    const sceneCard = this.#documentRef.createElement(cfg.Tag.Section);
    sceneCard.className = cfg.Css.Card;
    const sceneHeading = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    sceneHeading.className = cfg.Css.SectionTitle;
    sceneHeading.textContent = cfg.Text.SceneHeading;
    sceneCard.append(sceneHeading);

    const sceneGrid = this.#documentRef.createElement(cfg.Tag.Div);
    sceneGrid.className = cfg.Css.GridTwo;
    sceneGrid.append(
      this.#createField(
        cfg.Text.LocationLabel,
        this.#createTextControl({
          id: cfg.Ids.Location,
          value: opening.location,
          disabled: isBusy,
          placeholder: cfg.Text.LocationPlaceholder,
          onInput: (nextVal) => {
            opening.location = nextVal;
            this.#notifyOpeningMutated(draft);
          },
        }),
      ),
      this.#createField(
        cfg.Text.DayLabel,
        this.#createTextControl({
          id: cfg.Ids.Day,
          value: String(opening.day),
          disabled: isBusy,
          required: true,
          type: cfg.InputType.Number,
          min: String(cfg.One),
          step: String(cfg.One),
          onInput: (nextVal) => {
            opening.day = nextVal;
            this.#notifyOpeningMutated(draft);
          },
        }),
        { required: true },
      ),
      this.#createField(
        cfg.Text.TimeLabel,
        this.#createSelect({
          id: cfg.Ids.TimeLabel,
          value: TimeOfDayOptions.labelOrDefault(opening.timeLabel),
          options: cfg.TimeOfDaySelectOptions,
          disabled: isBusy,
          onChange: (nextTime) => {
            opening.timeLabel = nextTime;
            this.#notifyOpeningMutated(draft);
          },
        }),
      ),
      this.#createField(
        cfg.Text.SceneTypeLabel,
        this.#createSelect({
          id: cfg.Ids.SceneType,
          value: opening.sceneType,
          options: BuilderDraftState.SceneTypeOptions,
          disabled: isBusy,
          onChange: (nextType) => {
            opening.sceneType = nextType;
            this.#notifyOpeningMutated(draft);
          },
        }),
      ),
      this.#createField(
        cfg.Text.SettingLabel,
        this.#createSelect({
          id: cfg.Ids.Setting,
          value: opening.setting,
          options: cfg.SettingOptions,
          disabled: isBusy,
          onChange: (nextSetting) => {
            opening.setting = nextSetting;
            this.#notifyOpeningMutated(draft);
          },
        }),
      ),
      this.#createField(
        cfg.Text.BusyLevelLabel,
        this.#createSelect({
          id: cfg.Ids.BusyLevel,
          value: opening.busyLevel,
          options: cfg.BusyLevelOptions,
          disabled: isBusy,
          onChange: (nextBusy) => {
            opening.busyLevel = nextBusy;
            this.#notifyOpeningMutated(draft);
          },
        }),
      ),
    );
    sceneCard.append(sceneGrid);

    const factsGroup = this.#documentRef.createElement(cfg.Tag.Div);
    factsGroup.className = cfg.Css.FieldGroup;
    const factsHeader = this.#documentRef.createElement(cfg.Tag.Div);
    factsHeader.className = cfg.Css.ActionsSplit;
    const factsLabel = this.#documentRef.createElement(cfg.Tag.Span);
    factsLabel.className = cfg.Css.FieldLabel;
    factsLabel.textContent = `${cfg.Text.FactsHeading} (${opening.facts.length})`;
    factsHeader.append(
      factsLabel,
      this.#createButton(cfg.Text.AddFact, {
        id: cfg.Ids.AddFactBtn,
        compact: true,
        disabled: isBusy || opening.facts.length >= limits.MaxSceneFacts,
        onClick: () => {
          if (opening.facts.length >= limits.MaxSceneFacts) {
            return;
          }
          opening.facts.push({ key: cfg.Empty, text: cfg.Empty });
          this.#onDraftMutated();
          this.#onRerender(`${cfg.Ids.FactKeyPrefix}${opening.facts.length - cfg.One}`);
        },
      }),
    );
    factsGroup.append(factsHeader);

    if (opening.facts.length === cfg.Zero) {
      const emptyFacts = this.#documentRef.createElement(cfg.Tag.Paragraph);
      emptyFacts.className = cfg.Css.Meta;
      emptyFacts.textContent = cfg.Text.EmptyFacts;
      factsGroup.append(emptyFacts);
    } else {
      for (let factIdx = cfg.Zero; factIdx < opening.facts.length; factIdx += cfg.One) {
        const factItem = opening.facts[factIdx];
        const factRow = this.#documentRef.createElement(cfg.Tag.Div);
        factRow.className = cfg.Css.FactRow;
        const keyInput = this.#createTextControl({
          id: `${cfg.Ids.FactKeyPrefix}${factIdx}`,
          value: factItem.key,
          disabled: isBusy,
          maxLength: limits.MaxSceneFactKeyLength,
          placeholder: cfg.Text.FactKeyPlaceholder,
          onInput: (nextKey) => {
            factItem.key = nextKey;
            this.#notifyOpeningMutated(draft);
          },
        });
        const textInput = this.#createTextControl({
          id: `${cfg.Ids.FactTextPrefix}${factIdx}`,
          value: factItem.text,
          disabled: isBusy,
          maxLength: limits.MaxSceneFactTextLength,
          placeholder: cfg.Text.FactTextPlaceholder,
          onInput: (nextText) => {
            factItem.text = nextText;
            this.#notifyOpeningMutated(draft);
          },
        });
        const removeFactBtn = this.#createButton(cfg.Text.Remove, {
          id: `${cfg.Ids.FactRemovePrefix}${factIdx}`,
          variant: cfg.Variant.Danger,
          disabled: isBusy,
          onClick: () => {
            opening.facts.splice(factIdx, cfg.One);
            this.#onDraftMutated();
            this.#onRerender();
          },
        });
        factRow.append(keyInput, textInput, removeFactBtn);
        factsGroup.append(factRow);
      }
    }
    sceneCard.append(factsGroup);
    stack.append(sceneCard);

    const proseCard = this.#documentRef.createElement(cfg.Tag.Section);
    proseCard.className = cfg.Css.Card;
    const proseHeading = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    proseHeading.className = cfg.Css.SectionTitle;
    proseHeading.textContent = cfg.Text.OpeningProseHeading;
    proseCard.append(proseHeading);

    const modeGroup = this.#documentRef.createElement(cfg.Tag.Div);
    modeGroup.className = cfg.Css.FieldGroup;
    const modeLabel = this.#documentRef.createElement(cfg.Tag.Span);
    modeLabel.className = cfg.Css.FieldLabel;
    modeLabel.textContent = cfg.Text.OpeningModeLabel;
    const modeBar = this.#documentRef.createElement(cfg.Tag.Div);
    modeBar.className = cfg.Css.ModeBar;
    for (const modeDef of BuilderDraftState.OpeningModeOptions) {
      const isSelected = opening.mode === modeDef.value;
      const modeBtn = this.#documentRef.createElement(cfg.Tag.Button);
      modeBtn.id = `${cfg.Ids.ModePrefix}${modeDef.value}`;
      modeBtn.type = cfg.InputType.Button;
      modeBtn.className = isSelected ? cfg.Css.PillBtnActive : cfg.Css.PillBtn;
      modeBtn.textContent = modeDef.label;
      modeBtn.disabled = isBusy;
      modeBtn.setAttribute(cfg.Attr.AriaPressed, isSelected ? cfg.Attr.True : cfg.Attr.False);
      modeBtn.addEventListener(cfg.Event.Click, () => {
        opening.mode = modeDef.value;
        this.#onDraftMutated();
        this.#onRerender(modeBtn.id);
      });
      modeBar.append(modeBtn);
    }
    modeGroup.append(modeLabel, modeBar);
    proseCard.append(modeGroup);

    if (opening.mode === BuilderDraftState.OpeningMode.Automatic) {
      const genRow = this.#documentRef.createElement(cfg.Tag.Div);
      genRow.className = cfg.Css.ActionsEnd;
      genRow.append(
        this.#createButton(cfg.Text.GenerateOpening, {
          id: cfg.Ids.GenerateOpeningBtn,
          disabled: isBusy,
          busy: this.#generating,
          busyLabel: cfg.Text.Generating,
          onClick: () => {
            void this.#runGenerateOpening(draft, { assisted: false });
          },
        }),
      );
      proseCard.append(
        genRow,
        this.#createField(
          cfg.Text.OpeningMessageLabel,
          this.#createTextControl({
            id: cfg.Ids.OpeningMessage,
            value: opening.automaticMessage,
            disabled: isBusy,
            multiline: true,
            rows: cfg.OpeningRows,
            placeholder: cfg.Text.OpeningMessagePlaceholder,
            onInput: (nextVal) => {
              opening.automaticMessage = nextVal;
              this.#notifyOpeningMutated(draft);
            },
          }),
        ),
      );
    } else if (opening.mode === BuilderDraftState.OpeningMode.Player) {
      this.#appendTurnComposer(proseCard, opening.playerTurns, draft, isBusy);
    } else {
      proseCard.append(
        this.#createField(
          cfg.Text.AssistedPromptLabel,
          this.#createTextControl({
            id: cfg.Ids.AssistedPrompt,
            value: opening.assistedPrompt,
            disabled: isBusy,
            multiline: true,
            rows: cfg.CompactRows,
            placeholder: cfg.Text.AssistedPromptPlaceholder,
            onInput: (nextVal) => {
              opening.assistedPrompt = nextVal;
              this.#notifyOpeningMutated(draft);
            },
          }),
        ),
        this.#createField(
          cfg.Text.AssistedDraftLabel,
          this.#createTextControl({
            id: cfg.Ids.AssistedDraft,
            value: opening.assistedDraft,
            disabled: isBusy,
            multiline: true,
            rows: cfg.TextareaRows,
            placeholder: cfg.Text.AssistedDraftPlaceholder,
            onInput: (nextVal) => {
              opening.assistedDraft = nextVal;
              this.#notifyOpeningMutated(draft);
            },
          }),
        ),
      );
      const assistRow = this.#documentRef.createElement(cfg.Tag.Div);
      assistRow.className = cfg.Css.ActionsEnd;
      assistRow.append(
        this.#createButton(cfg.Text.SuggestWithAi, {
          id: cfg.Ids.AssistedGenerateBtn,
          disabled: isBusy,
          busy: this.#generating,
          busyLabel: cfg.Text.Generating,
          onClick: () => {
            void this.#runGenerateOpening(draft, { assisted: true });
          },
        }),
      );
      proseCard.append(assistRow);
      this.#appendTurnComposer(proseCard, opening.assistedTurns, draft, isBusy);
    }
    stack.append(proseCard);

    const npcsCard = this.#documentRef.createElement(cfg.Tag.Section);
    npcsCard.id = cfg.Ids.NpcsCard;
    npcsCard.className = cfg.Css.Card;
    const npcsHeader = this.#documentRef.createElement(cfg.Tag.Div);
    npcsHeader.className = cfg.Css.SectionHeader;
    const npcsHeading = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    npcsHeading.className = cfg.Css.SectionTitle;
    npcsHeading.textContent = `${cfg.Text.NpcsHeading} (${opening.openingEncounterNpcs.length})`;
    npcsHeader.append(npcsHeading);
    if (isSolo) {
      npcsHeader.append(
        this.#createButton(cfg.Text.AddNpc, {
          id: cfg.Ids.AddNpcBtn,
          compact: true,
          disabled: isBusy || opening.openingEncounterNpcs.length >= limits.MaxOpeningNpcs,
          onClick: () => {
            if (opening.openingEncounterNpcs.length >= limits.MaxOpeningNpcs) {
              return;
            }
            opening.openingEncounterNpcs.push(BuilderDraftState.normalizeNpcDraft({}));
            this.#onDraftMutated();
            this.#onRerender(
              `${cfg.Ids.NpcFieldPrefix}${opening.openingEncounterNpcs.length - cfg.One}${cfg.Hyphen}${cfg.NpcNameKey}`,
            );
          },
        }),
      );
    }
    npcsCard.append(npcsHeader);

    if (!isSolo) {
      const ensembleHint = this.#documentRef.createElement(cfg.Tag.Paragraph);
      ensembleHint.className = cfg.Css.Meta;
      ensembleHint.textContent = cfg.Text.EnsembleNpcsHint;
      npcsCard.append(ensembleHint);
    } else if (opening.openingEncounterNpcs.length === cfg.Zero) {
      const emptyNpcs = this.#documentRef.createElement(cfg.Tag.Paragraph);
      emptyNpcs.className = cfg.Css.Meta;
      emptyNpcs.textContent = cfg.Text.EmptyNpcs;
      npcsCard.append(emptyNpcs);
    } else {
      const npcList = this.#documentRef.createElement(cfg.Tag.Div);
      npcList.className = cfg.Css.CardList;
      for (let npcIdx = cfg.Zero; npcIdx < opening.openingEncounterNpcs.length; npcIdx += cfg.One) {
        const npcItem = opening.openingEncounterNpcs[npcIdx];
        const npcBox = this.#documentRef.createElement(cfg.Tag.Div);
        npcBox.id = `${cfg.Ids.NpcCardPrefix}${npcIdx}`;
        npcBox.className = cfg.Css.NpcCard;

        const npcTop = this.#documentRef.createElement(cfg.Tag.Div);
        npcTop.className = cfg.Css.ActionsSplit;
        const npcLabel = this.#documentRef.createElement(cfg.Tag.Span);
        npcLabel.className = cfg.Css.ItemTitle;
        npcLabel.textContent =
          npcItem.name.trim() || npcItem.handle.trim() || `${cfg.Text.NpcFallbackPrefix}${npcIdx + cfg.One}`;
        npcTop.append(
          npcLabel,
          this.#createButton(cfg.Text.Remove, {
            id: `${cfg.Ids.NpcRemovePrefix}${npcIdx}`,
            variant: cfg.Variant.Danger,
            disabled: isBusy,
            onClick: () => {
              opening.openingEncounterNpcs.splice(npcIdx, cfg.One);
              this.#onDraftMutated();
              this.#onRerender();
            },
          }),
        );
        npcBox.append(npcTop);

        const npcGrid = this.#documentRef.createElement(cfg.Tag.Div);
        npcGrid.className = cfg.Css.GridTwo;
        let multilineField = null;
        for (const fieldDef of BuilderDraftState.NpcFieldDefs) {
          const control = this.#createTextControl({
            id: `${cfg.Ids.NpcFieldPrefix}${npcIdx}${cfg.Hyphen}${fieldDef.key}`,
            value: npcItem[fieldDef.key],
            disabled: isBusy,
            multiline: fieldDef.multiline,
            rows: cfg.CompactRows,
            placeholder: fieldDef.placeholder,
            onInput: (nextVal) => {
              npcItem[fieldDef.key] = nextVal;
              if (fieldDef.key === cfg.NpcNameKey || fieldDef.key === BuilderDraftState.NpcFieldDefs[cfg.Zero].key) {
                npcLabel.textContent =
                  npcItem.name.trim() || npcItem.handle.trim() || `${cfg.Text.NpcFallbackPrefix}${npcIdx + cfg.One}`;
              }
              this.#notifyOpeningMutated(draft);
            },
          });
          if (fieldDef.multiline) {
            multilineField = this.#createField(fieldDef.label, control);
          } else {
            npcGrid.append(this.#createField(fieldDef.label, control));
          }
        }
        npcBox.append(npcGrid);
        if (multilineField !== null) {
          npcBox.append(multilineField);
        }
        npcList.append(npcBox);
      }
      npcsCard.append(npcList);
    }
    stack.append(npcsCard);

    const summaryCard = this.#documentRef.createElement(cfg.Tag.Section);
    summaryCard.id = cfg.Ids.LaunchSummary;
    summaryCard.className = cfg.Css.Card;
    const summaryHeading = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    summaryHeading.className = cfg.Css.SectionTitle;
    summaryHeading.textContent = cfg.Text.SummaryHeading;
    summaryCard.append(summaryHeading);

    const typeOption = BuilderDraftState.CampaignTypeOptions.find((opt) => opt.value === draft.campaignType);
    const typeLabel = typeOption ? typeOption.label : draft.campaignType;
    const playerSummary = !draft.playerIncluded
      ? cfg.Text.PlayerSkipped
      : (draft.player.name.trim() || cfg.Text.PlayerUnnamed);
    const hooksCount = draft.scenario.hooks.filter((hookText) => hookText.trim().length > cfg.Zero).length;

    const statsGrid = this.#documentRef.createElement(cfg.Tag.Div);
    statsGrid.className = cfg.Css.SummaryStats;
    const statItems = [
      { label: cfg.Text.SummaryTitleLabel, value: draft.scenario.title.trim() || cfg.Text.UntitledDraft },
      { label: cfg.Text.SummaryTypeLabel, value: typeLabel },
      { label: cfg.Text.SummaryPlayerLabel, value: playerSummary },
      { label: cfg.Text.SummaryCastLabel, value: String(draft.cast.length) },
      { label: cfg.Text.SummaryLoreLabel, value: String(draft.world.glossary.length) },
      { label: cfg.Text.SummaryHooksLabel, value: String(hooksCount) },
      { label: cfg.Text.SummaryRulesLabel, value: String(draft.ruleToggles.length) },
    ];
    for (const statDef of statItems) {
      const statBox = this.#documentRef.createElement(cfg.Tag.Div);
      statBox.className = cfg.Css.SummaryStat;
      const statLabel = this.#documentRef.createElement(cfg.Tag.Span);
      statLabel.className = cfg.Css.SummaryStatLabel;
      statLabel.textContent = statDef.label;
      const statValue = this.#documentRef.createElement(cfg.Tag.Span);
      statValue.className = cfg.Css.SummaryStatValue;
      statValue.textContent = statDef.value;
      statBox.append(statLabel, statValue);
      statsGrid.append(statBox);
    }
    summaryCard.append(statsGrid);

    const statuses = BuilderDraftState.computeSectionStatuses(draft);
    const jumpList = this.#documentRef.createElement(cfg.Tag.Div);
    jumpList.className = cfg.Css.SummaryJumpList;
    for (const secDef of BuilderDraftState.SectionDefs) {
      const secStatus = statuses[secDef.id];
      const jumpBtn = this.#documentRef.createElement(cfg.Tag.Button);
      jumpBtn.id = `${cfg.Ids.SummaryJumpPrefix}${secDef.id}`;
      jumpBtn.type = cfg.InputType.Button;
      jumpBtn.className = cfg.Css.SummaryJumpBtn;
      jumpBtn.disabled = disabled;

      const leftGroup = this.#documentRef.createElement(cfg.Tag.Span);
      const dot = this.#documentRef.createElement(cfg.Tag.Span);
      dot.className = `${cfg.StatusDotPrefix}${secStatus}`;
      const labelText = this.#documentRef.createElement(cfg.Tag.Span);
      labelText.textContent = secDef.label;
      leftGroup.append(dot, labelText);

      const statusBadge = this.#documentRef.createElement(cfg.Tag.Span);
      statusBadge.className = cfg.Css.TagPill;
      statusBadge.textContent = cfg.StatusLabels[secStatus] ?? secStatus;

      if (secDef.id === BuilderDraftState.Section.Opening) {
        this.#openingSummaryDotEl = dot;
        this.#openingSummaryBadgeEl = statusBadge;
      }

      jumpBtn.append(leftGroup, statusBadge);
      jumpBtn.addEventListener(cfg.Event.Click, () => {
        this.#onJumpToSection(secDef.id);
      });
      jumpList.append(jumpBtn);
    }
    summaryCard.append(jumpList);
    stack.append(summaryCard);

    container.replaceChildren(stack);
  }

  /**
   * @param {Record<string, unknown>} draft
   * @returns {void}
   */
  #notifyOpeningMutated(draft) {
    const cfg = BuilderOpeningSection.Settings;
    if (this.#openingSummaryDotEl !== null || this.#openingSummaryBadgeEl !== null) {
      const nextStatus = BuilderDraftState.computeSectionStatuses(draft)[BuilderDraftState.Section.Opening];
      if (this.#openingSummaryDotEl !== null) {
        this.#openingSummaryDotEl.className = `${cfg.StatusDotPrefix}${nextStatus}`;
      }
      if (this.#openingSummaryBadgeEl !== null) {
        this.#openingSummaryBadgeEl.textContent = cfg.StatusLabels[nextStatus] ?? nextStatus;
      }
    }
    this.#onDraftMutated();
  }

  /**
   * @param {HTMLElement} parentEl
   * @param {Array<{role: string, text: string}>} turnsList
   * @param {Record<string, unknown>} draft
   * @param {boolean} isBusy
   * @returns {void}
   */
  #appendTurnComposer(parentEl, turnsList, draft, isBusy) {
    const cfg = BuilderOpeningSection.Settings;
    const limits = BuilderDraftState.Limits;
    if (turnsList.length === cfg.Zero) {
      const emptyP = this.#documentRef.createElement(cfg.Tag.Paragraph);
      emptyP.className = cfg.Css.Meta;
      emptyP.textContent = cfg.Text.TurnsEmpty;
      parentEl.append(emptyP);
    } else {
      const turnsBox = this.#documentRef.createElement(cfg.Tag.Div);
      turnsBox.className = cfg.Css.CardList;
      for (let turnIdx = cfg.Zero; turnIdx < turnsList.length; turnIdx += cfg.One) {
        const turnItem = turnsList[turnIdx];
        const turnCard = this.#documentRef.createElement(cfg.Tag.Div);
        turnCard.className = cfg.Css.TurnCard;

        const topRow = this.#documentRef.createElement(cfg.Tag.Div);
        topRow.className = cfg.Css.ActionsSplit;
        const roleSelect = this.#createSelect({
          id: `${cfg.Ids.TurnRolePrefix}${turnIdx}`,
          value: turnItem.role === BuilderDraftState.TurnRole.User
            ? BuilderDraftState.TurnRole.User
            : BuilderDraftState.TurnRole.Assistant,
          options: BuilderDraftState.TurnRoleOptions,
          disabled: isBusy,
          onChange: (nextRole) => {
            turnItem.role = nextRole;
            this.#notifyOpeningMutated(draft);
          },
        });
        topRow.append(
          this.#createField(cfg.Text.TurnRoleLabel, roleSelect),
          this.#createButton(cfg.Text.Remove, {
            id: `${cfg.Ids.TurnRemovePrefix}${turnIdx}`,
            variant: cfg.Variant.Danger,
            disabled: isBusy,
            onClick: () => {
              turnsList.splice(turnIdx, cfg.One);
              this.#onDraftMutated();
              this.#onRerender();
            },
          }),
        );

        const textControl = this.#createTextControl({
          id: `${cfg.Ids.TurnTextPrefix}${turnIdx}`,
          value: turnItem.text,
          disabled: isBusy,
          multiline: true,
          rows: cfg.TurnRows,
          placeholder: cfg.Text.TurnTextPlaceholder,
          onInput: (nextText) => {
            turnItem.text = nextText;
            this.#notifyOpeningMutated(draft);
          },
        });

        turnCard.append(topRow, this.#createField(cfg.Text.TurnTextLabel, textControl));
        turnsBox.append(turnCard);
      }
      parentEl.append(turnsBox);
    }

    const addRow = this.#documentRef.createElement(cfg.Tag.Div);
    addRow.className = cfg.Css.ActionsEnd;
    addRow.append(
      this.#createButton(cfg.Text.AddTurn, {
        id: cfg.Ids.TurnAddBtn,
        compact: true,
        disabled: isBusy || turnsList.length >= limits.MaxOpeningTurns,
        onClick: () => {
          if (turnsList.length >= limits.MaxOpeningTurns) {
            return;
          }
          turnsList.push({
            role: BuilderDraftState.TurnRole.Assistant,
            text: cfg.Empty,
          });
          this.#onDraftMutated();
          this.#onRerender(`${cfg.Ids.TurnTextPrefix}${turnsList.length - cfg.One}`);
        },
      }),
    );
    parentEl.append(addRow);
  }

  /**
   * @param {Record<string, unknown>} draft
   * @param {{assisted: boolean}} options
   * @returns {Promise<void>}
   */
  async #runGenerateOpening(draft, { assisted }) {
    const cfg = BuilderOpeningSection.Settings;
    const limits = BuilderDraftState.Limits;
    if (this.#generating) {
      return;
    }

    const proseSample = draft.scenario.proseSample;
    if (cfg.ProseSampleForbiddenPattern.test(proseSample)) {
      this.#onAlert(cfg.Errors.ProseSampleChars, cfg.BannerLevel.Danger);
      this.#onRerender();
      return;
    }
    if (Array.from(proseSample).length > limits.MaxProseSampleLength) {
      this.#onAlert(cfg.Errors.ProseSampleLength, cfg.BannerLevel.Danger);
      this.#onRerender();
      return;
    }

    const validation = BuilderDraftState.validateFullDraft(draft);
    const hasEncounterError = validation.errors.some((err) => (
      err.section === BuilderDraftState.Section.World &&
      !err.fieldId.startsWith(BuilderDraftState.FieldIds.GlossaryTermPrefix) &&
      !err.fieldId.startsWith(BuilderDraftState.FieldIds.GlossaryAliasesPrefix) &&
      !err.fieldId.startsWith(BuilderDraftState.FieldIds.GlossaryDefinitionPrefix) &&
      !err.fieldId.startsWith(BuilderDraftState.FieldIds.GlossarySecretPrefix)
    ));
    const wizardSnapshot = BuilderDraftState.toWizardPayload(draft);
    const modelOverride = draft.generatorModelOverride.trim();
    const requestPayload = {
      campaignType: draft.campaignType,
      scenario: BuilderDraftState.buildScenarioContext(draft, {
        includeSecretPremise: true,
        includeProseSettings: true,
      }),
      player: BuilderDraftState.buildPlayerContext(draft),
      cast: BuilderDraftState.buildCastContext(draft),
      encounterConfig: hasEncounterError ? null : wizardSnapshot.encounterConfig,
      glossary: wizardSnapshot.glossary,
      modelOverride: modelOverride.length > cfg.Zero ? modelOverride : null,
    };
    if (assisted) {
      requestPayload.scenePrompt = draft.opening.assistedPrompt;
      requestPayload.draftText = draft.opening.assistedDraft;
    }

    if (this.#activeAbort !== null && !this.#activeAbort.signal.aborted) {
      this.#activeAbort.abort();
    }
    const controller = new AbortController();
    this.#activeAbort = controller;
    const gen = ++this.#generation;
    this.#generating = true;
    const focusTarget = assisted ? cfg.Ids.AssistedGenerateBtn : cfg.Ids.GenerateOpeningBtn;
    this.#onRerender(focusTarget);

    try {
      const generated = await this.#api.generateOpening(requestPayload, { signal: controller.signal });
      if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
        return;
      }
      if (typeof generated?.location === cfg.ValueType.String && generated.location.trim().length > cfg.Zero) {
        draft.opening.location = generated.location.trim();
      }
      if (Number.isInteger(generated?.day) && generated.day >= cfg.One) {
        draft.opening.day = String(generated.day);
      }
      if (typeof generated?.timeLabel === cfg.ValueType.String && generated.timeLabel.trim().length > cfg.Zero) {
        draft.opening.timeLabel = TimeOfDayOptions.labelOrDefault(generated.timeLabel.trim());
      }
      if (
        generated?.sceneType === BuilderDraftState.SceneType.Public ||
        generated?.sceneType === BuilderDraftState.SceneType.Private
      ) {
        draft.opening.sceneType = generated.sceneType;
      }
      if (
        draft.campaignType === BuilderDraftState.CampaignType.Solo &&
        Array.isArray(generated?.openingEncounterNpcs)
      ) {
        draft.opening.openingEncounterNpcs = generated.openingEncounterNpcs.map((npc) =>
          BuilderDraftState.normalizeNpcDraft(npc),
        );
      }
      const messageText = typeof generated?.openingMessage === cfg.ValueType.String ? generated.openingMessage : cfg.Empty;
      if (assisted) {
        draft.opening.assistedTurns = messageText.trim().length > cfg.Zero
          ? [{ role: BuilderDraftState.TurnRole.Assistant, text: messageText }]
          : [];
      } else {
        draft.opening.automaticMessage = messageText;
      }
      this.#generating = false;
      this.#onDraftMutated();
      this.#onAlert(cfg.Text.GeneratedOpeningSuccess, cfg.BannerLevel.Success);
      this.#onRerender(assisted ? cfg.Ids.AssistedGenerateBtn : cfg.Ids.OpeningMessage);
    } catch (genError) {
      if (this.#destroyed || gen !== this.#generation || !this.#isOpenCheck()) {
        return;
      }
      this.#generating = false;
      if (!(genError instanceof Error && genError.name === cfg.AbortErrorName)) {
        this.#onAlert(ErrorText.of(genError), cfg.BannerLevel.Danger);
      }
      this.#onRerender(focusTarget);
    } finally {
      if (this.#activeAbort === controller) {
        this.#activeAbort = null;
      }
    }
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #createField(labelText, controlElement, { required = false } = {}) {
    const cfg = BuilderOpeningSection.Settings;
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
   * @param {{id: string, value: string, disabled: boolean, placeholder?: string, required?: boolean, type?: string, min?: string, step?: string, rows?: number, maxLength?: number | null, multiline?: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLInputElement | HTMLTextAreaElement}
   */
  #createTextControl({
    id,
    value,
    disabled,
    placeholder = BuilderOpeningSection.Settings.Empty,
    required = false,
    type = BuilderOpeningSection.Settings.InputType.Text,
    min = BuilderOpeningSection.Settings.Empty,
    step = BuilderOpeningSection.Settings.Empty,
    rows = BuilderOpeningSection.Settings.CompactRows,
    maxLength = null,
    multiline = false,
    onInput,
  }) {
    const cfg = BuilderOpeningSection.Settings;
    const control = this.#documentRef.createElement(multiline ? cfg.Tag.Textarea : cfg.Tag.Input);
    control.id = id;
    control.className = cfg.Css.FieldControl;
    control.value = value;
    control.disabled = disabled;
    if (placeholder.length > cfg.Zero) {
      control.placeholder = placeholder;
    }
    if (required) {
      control.setAttribute(cfg.Attr.AriaRequired, cfg.Attr.True);
    }
    if (typeof maxLength === cfg.ValueType.Number) {
      control.maxLength = maxLength;
    }
    if (multiline) {
      control.rows = rows;
    } else {
      control.type = type;
      if (min.length > cfg.Zero) {
        control.min = min;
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
   * @param {{id: string, value: string, options: ReadonlyArray<{value: string, label: string}>, disabled: boolean, onChange: (value: string) => void}} options
   * @returns {HTMLSelectElement}
   */
  #createSelect({ id, value, options, disabled, onChange }) {
    const cfg = BuilderOpeningSection.Settings;
    const select = this.#documentRef.createElement(cfg.Tag.Select);
    select.id = id;
    select.className = cfg.Css.FieldControl;
    select.disabled = disabled;
    for (const optionDef of options) {
      const opt = this.#documentRef.createElement(cfg.Tag.Option);
      opt.value = optionDef.value;
      opt.textContent = optionDef.label;
      select.append(opt);
    }
    select.value = value;
    select.addEventListener(cfg.Event.Change, () => {
      onChange(select.value);
    });
    return select;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, disabled?: boolean, busy?: boolean, busyLabel?: string, onClick?: (() => void) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #createButton(
    label,
    {
      id = BuilderOpeningSection.Settings.Empty,
      variant = BuilderOpeningSection.Settings.Variant.Secondary,
      compact = false,
      disabled = false,
      busy = false,
      busyLabel = label,
      onClick = null,
    } = {},
  ) {
    const cfg = BuilderOpeningSection.Settings;
    const btn = this.#documentRef.createElement(cfg.Tag.Button);
    btn.type = cfg.InputType.Button;
    if (id.length > cfg.Zero) {
      btn.id = id;
    }
    if (variant === cfg.Variant.Danger) {
      btn.className = cfg.Css.ButtonDangerCompact;
    } else if (compact) {
      btn.className = cfg.Css.ButtonSecondaryCompact;
    } else {
      btn.className = busy ? cfg.Css.ButtonSecondaryLoading : cfg.Css.ButtonSecondary;
    }
    btn.textContent = busy ? busyLabel : label;
    btn.disabled = disabled || busy;
    if (typeof onClick === cfg.ValueType.Function) {
      btn.addEventListener(cfg.Event.Click, onClick);
    }
    return btn;
  }
}
