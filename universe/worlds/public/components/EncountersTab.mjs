export class EncountersTab {
  static #Empty = '';
  static #Separator = ' | ';
  static #MaxWeightedEntries = 30;
  static #MaxLabelLength = 80;
  static #MinWeight = 1;
  static #MaxWeight = 10000;
  static #MinGroupSize = 1;
  static #MaxGroupSize = 12;
  static #DefaultGroupSizeMin = 1;
  static #DefaultGroupSizeMax = 3;
  static #DefaultPublicOdds = 8;
  static #DefaultPrivateOdds = 30;
  static #DefaultWeight = 10;
  static #MaxRegionNotesLength = 1000;
  static #MaxForcedRelationLength = 200;
  static #MaxNpcNameLength = 80;
  static #MaxNpcFieldLength = 120;
  static #MaxNpcAppearanceLength = 600;
  static #MaxNpcStatusLength = 300;
  static #RegionRows = 3;
  static #AppearanceRows = 2;
  static #DigitsPattern = /^\d+$/;
  static #ForbiddenPattern = /[\p{Cc}<>]/u;

  static #ForcedRelationPresets = Object.freeze([
    'Hostile',
    'Friendly',
    'Friendly + attracted to the player',
    'Wary / guarded',
  ]);

  static #WeightedGroups = Object.freeze([
    Object.freeze({ key: 'species', label: 'Species', addLabel: 'Add species' }),
    Object.freeze({ key: 'genders', label: 'Genders', addLabel: 'Add gender' }),
    Object.freeze({ key: 'ageBrackets', label: 'Age brackets', addLabel: 'Add age bracket' }),
    Object.freeze({ key: 'stances', label: 'Stances', addLabel: 'Add stance' }),
  ]);

  static #EmptyPage = Object.freeze({
    items: Object.freeze([]),
    total: 0,
    nextCursor: null,
    loaded: false,
    loading: false,
    loadingMore: false,
  });

  static #Ids = Object.freeze({
    ConfigForm: 'encounters-config-form',
    ForcedRelationInput: 'encounters-forced-relation',
    ForcedPresetPrefix: 'encounters-forced-preset-',
    ForcedClear: 'encounters-forced-clear',
    PublicOddsInput: 'encounters-public-odds',
    PrivateOddsInput: 'encounters-private-odds',
    GroupMinInput: 'encounters-group-min',
    GroupMaxInput: 'encounters-group-max',
    RegionNotesInput: 'encounters-region-notes',
    ConfigCancel: 'encounters-config-cancel',
    ConfigSave: 'encounters-config-save',
    AddRowPrefix: 'encounters-add-row-',
    RowLabelPrefix: 'encounters-row-label-',
    RowWeightPrefix: 'encounters-row-weight-',
    RowRemovePrefix: 'encounters-row-remove-',
    AddNpcToggle: 'encounters-add-npc-toggle',
    AddNpcForm: 'encounters-add-npc-form',
    AddNpcPrefix: 'encounters-add-npc-',
    EditNpcFormPrefix: 'encounter-npc-edit-form-',
    EditNpcPrefix: 'encounter-npc-edit-field-',
    ActiveCardPrefix: 'encounter-npc-card-',
    PastCardPrefix: 'encounter-npc-past-card-',
    EditNpcBtnPrefix: 'encounter-npc-edit-',
    LeaveNpcBtnPrefix: 'encounter-npc-leave-',
    ReenterNpcBtnPrefix: 'encounter-npc-reenter-',
    DeleteNpcBtnPrefix: 'encounter-npc-delete-',
    ActiveLoadMore: 'encounters-active-more',
    PastDetails: 'encounters-past-details',
    PastLoadMore: 'encounters-past-more',
  });

  static #Css = Object.freeze({
    Wrapper: 'encounters-tab',
    Section: 'inspector-section',
    Header: 'section-header',
    Title: 'section-title',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    GridTwo: 'form-grid-two',
    PresetRow: 'preset-chip-row',
    PresetChip: 'preset-chip',
    PresetChipActive: 'preset-chip is-active',
    WeightedGroup: 'weighted-group',
    WeightedRow: 'weighted-row',
    WeightInput: 'field-control weighted-weight-input',
    FormBox: 'lorebook-form',
    InlineEditor: 'inline-editor',
    List: 'card-list',
    Card: 'item-card',
    CardRow: 'item-card-row',
    CardTitle: 'item-title',
    Meta: 'item-meta',
    Hint: 'field-hint',
    Actions: 'action-row-end',
    Pager: 'pager-footer',
    AlertInfo: 'inline-alert',
    AlertDanger: 'inline-alert is-danger',
    AlertSuccess: 'inline-alert is-success',
    TagPill: 'tag-pill',
    TagWarning: 'tag-pill is-warning',
    NpcLockedBar: 'npc-locked-bar',
    NpcLockedAppearance: 'npc-locked-appearance',
    NpcMutableGrid: 'npc-mutable-grid',
    NpcMutableLine: 'npc-mutable-line',
    DetailsSection: 'card-section',
    DetailsSummary: 'card-section-title',
    DetailsBody: 'card-section-body',
    Button: 'btn',
    Primary: 'btn-primary',
    Secondary: 'btn-secondary',
    Ghost: 'btn-ghost',
    Danger: 'is-danger',
    Compact: 'btn-compact',
    Loading: 'is-loading',
  });

  static #Variant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
    Ghost: 'ghost',
    Danger: 'danger',
  });

  static #Callback = Object.freeze({
    SaveConfig: 'onSaveEncounterConfig',
    LoadMoreNpcs: 'onLoadMoreEncounterNpcs',
    CreateNpc: 'onCreateEncounterNpc',
    UpdateNpc: 'onUpdateEncounterNpc',
    RequestDeleteNpc: 'onRequestDeleteEncounterNpc',
  });

  static #Text = Object.freeze({
    ConfigTitle: 'Demographics, Forced Relation & Odds',
    ForcedRelationLabel: 'Forced encounter relation',
    ForcedRelationPlaceholder: 'Optional baseline attitude for new encounters',
    Clear: 'Clear',
    PublicOddsLabel: 'Public odds (1 in N, 0 = off)',
    PrivateOddsLabel: 'Private odds (1 in N, 0 = off)',
    GroupMinLabel: 'Group size min',
    GroupMaxLabel: 'Group size max',
    RowLabelPlaceholder: 'Label',
    RowWeightPlaceholder: 'Weight',
    Remove: 'Remove',
    RegionNotesLabel: 'Region notes',
    RegionNotesPlaceholder: 'Regional demographics, customs, or encounter notes',
    Cancel: 'Cancel',
    Save: 'Save',
    Saving: 'Saving...',
    ConfigSaved: 'Encounter config saved.',
    ActiveTitle: 'Active Encounter NPCs',
    AddNpc: 'Add NPC',
    NpcIdentityHint: 'At least one of Name, Species, or Appearance is required.',
    LoadingNpcs: 'Loading encounter NPCs...',
    EmptyActiveNpcs: 'No active encounter NPCs in this scene.',
    PastTitle: 'Past / Left NPCs',
    EmptyPastNpcs: 'No past encounter NPCs.',
    UnnamedNpc: '(Unnamed NPC)',
    LockedBadge: 'LOCKED',
    UnspecifiedTraits: 'Unspecified traits',
    AppearancePrefix: 'Appearance: ',
    RolePrefix: 'Role: ',
    DemeanorPrefix: 'Demeanor: ',
    StatusPrefix: 'Status: ',
    Edit: 'Edit',
    MarkLeft: 'Mark Left',
    ReenterScene: 'Re-enter Scene',
    Updating: 'Updating...',
    Delete: 'Delete',
    LoadMore: 'Load more',
    Loading: 'Loading...',
    HandleLabel: 'Handle (optional)',
    HandlePlaceholder: 'auto-generated if blank',
    NameLabel: 'Name',
    SpeciesLabel: 'Species',
    GenderLabel: 'Gender',
    AgeLabel: 'Age',
    AppearanceLabel: 'Appearance',
    RoleLabel: 'Role',
    DemeanorLabel: 'Demeanor',
    StatusLabel: 'Status',
  });

  static #Errors = Object.freeze({
    Options: 'EncountersTab options must be a plain object.',
    DocumentRef: 'documentRef must be an object or null.',
    Callbacks: 'callbacks must be an object.',
    RequestRender: 'requestRender must be a function.',
    PublicOddsInvalid: 'Public encounter odds must be a non-negative integer.',
    PrivateOddsInvalid: 'Private encounter odds must be a non-negative integer.',
    GroupMinInvalid: `Group size min must be an integer from ${EncountersTab.#MinGroupSize} to ${EncountersTab.#MaxGroupSize}.`,
    GroupMaxInvalid: `Group size max must be an integer from group size min to ${EncountersTab.#MaxGroupSize}.`,
    ForcedRelationLength: `Forced encounter relation must be at most ${EncountersTab.#MaxForcedRelationLength} characters.`,
    ForcedRelationForbidden: 'Forced encounter relation must not contain <, >, or control characters.',
    RegionNotesLength: `Region notes must be at most ${EncountersTab.#MaxRegionNotesLength} characters.`,
    RegionNotesForbidden: 'Region notes must not contain <, >, or control characters.',
    TooManyWeightedRows: `Each weighted table may contain at most ${EncountersTab.#MaxWeightedEntries} rows.`,
    RowLabelRequired: 'Every weighted row must have a non-empty label.',
    RowLabelTooLong: `Weighted row labels must be at most ${EncountersTab.#MaxLabelLength} characters.`,
    RowLabelForbidden: 'Weighted row labels must not contain <, >, or control characters.',
    RowWeightInvalid: `Weights must be integers from ${EncountersTab.#MinWeight} to ${EncountersTab.#MaxWeight}.`,
    DuplicateLabel: 'Duplicate label in weighted table: ',
    NpcIdentityRequired: 'At least one of Name, Species, or Appearance must be non-empty.',
    NpcForbiddenChars: 'NPC fields must not contain <, >, or control characters.',
    NpcFieldTooLong: 'One or more NPC fields exceed the maximum allowed length.',
  });

  static #Attribute = Object.freeze({
    Role: 'role',
    Alert: 'alert',
    For: 'for',
  });

  static #Event = Object.freeze({
    Input: 'input',
    Submit: 'submit',
    Click: 'click',
    Toggle: 'toggle',
  });

  static #FieldKey = Object.freeze({
    Handle: 'handle',
    Name: 'name',
    Species: 'species',
    Gender: 'gender',
    Age: 'age',
    Appearance: 'appearance',
    Role: 'role',
    Demeanor: 'demeanor',
    Status: 'status',
  });

  static #OptionalNpcFormFields = Object.freeze([
    Object.freeze([EncountersTab.#FieldKey.Species, EncountersTab.#Text.SpeciesLabel]),
    Object.freeze([EncountersTab.#FieldKey.Gender, EncountersTab.#Text.GenderLabel]),
    Object.freeze([EncountersTab.#FieldKey.Age, EncountersTab.#Text.AgeLabel]),
    Object.freeze([EncountersTab.#FieldKey.Role, EncountersTab.#Text.RoleLabel]),
    Object.freeze([EncountersTab.#FieldKey.Demeanor, EncountersTab.#Text.DemeanorLabel]),
  ]);

  static #NpcFieldLimits = Object.freeze([
    Object.freeze([EncountersTab.#FieldKey.Name, EncountersTab.#MaxNpcNameLength]),
    Object.freeze([EncountersTab.#FieldKey.Species, EncountersTab.#MaxNpcFieldLength]),
    Object.freeze([EncountersTab.#FieldKey.Gender, EncountersTab.#MaxNpcFieldLength]),
    Object.freeze([EncountersTab.#FieldKey.Age, EncountersTab.#MaxNpcFieldLength]),
    Object.freeze([EncountersTab.#FieldKey.Appearance, EncountersTab.#MaxNpcAppearanceLength]),
    Object.freeze([EncountersTab.#FieldKey.Role, EncountersTab.#MaxNpcFieldLength]),
    Object.freeze([EncountersTab.#FieldKey.Demeanor, EncountersTab.#MaxNpcFieldLength]),
    Object.freeze([EncountersTab.#FieldKey.Status, EncountersTab.#MaxNpcStatusLength]),
  ]);

  static #NpcHandleLimitEntry = Object.freeze([
    EncountersTab.#FieldKey.Handle,
    EncountersTab.#MaxNpcFieldLength,
  ]);

  static #Format = Object.freeze({
    /**
     * @param {string} titleText
     * @param {number} totalCount
     * @returns {string}
     */
    countedTitle: (titleText, totalCount) => `${titleText} (${totalCount})`,
    /**
     * @param {number} shownCount
     * @param {number} totalCount
     * @returns {string}
     */
    showing: (shownCount, totalCount) => `Showing ${shownCount} of ${totalCount}`,
  });

  #documentRef;
  #callbacks;
  #requestRender;
  #campaign = null;
  #campaignVersion = 0;
  #configDraft = EncountersTab.#draftFromCampaign(null);
  #configSaving = false;
  #configError = EncountersTab.#Empty;
  #configSuccess = EncountersTab.#Empty;
  #activeNpcs = { ...EncountersTab.#EmptyPage };
  #pastNpcs = { ...EncountersTab.#EmptyPage };
  #pastExpanded = false;
  #npcsError = EncountersTab.#Empty;
  #busyNpcId = null;
  #addOpen = false;
  #addDraft = EncountersTab.#emptyNpcDraft(true);
  #addSaving = false;
  #addError = EncountersTab.#Empty;
  #editingNpcId = null;
  #editDraft = EncountersTab.#emptyNpcDraft(false);
  #editSaving = false;
  #editError = EncountersTab.#Empty;

  /**
   * @param {object | null} campaign
   * @returns {{forcedRelation: string, publicOdds: string, privateOdds: string, groupSizeMin: string, groupSizeMax: string, regionNotes: string, species: Array<{label: string, weight: string}>, genders: Array<{label: string, weight: string}>, ageBrackets: Array<{label: string, weight: string}>, stances: Array<{label: string, weight: string}>}}
   */
  static #draftFromCampaign(campaign) {
    const config = campaign?.encounterConfig ?? null;
    const draft = {
      forcedRelation: typeof config?.forcedRelation === 'string' ? config.forcedRelation : EncountersTab.#Empty,
      publicOdds: String(campaign?.encounterPublicOdds ?? EncountersTab.#DefaultPublicOdds),
      privateOdds: String(campaign?.encounterPrivateOdds ?? EncountersTab.#DefaultPrivateOdds),
      groupSizeMin: String(config?.groupSizeMin ?? EncountersTab.#DefaultGroupSizeMin),
      groupSizeMax: String(config?.groupSizeMax ?? EncountersTab.#DefaultGroupSizeMax),
      regionNotes: typeof config?.regionNotes === 'string' ? config.regionNotes : EncountersTab.#Empty,
      species: [],
      genders: [],
      ageBrackets: [],
      stances: [],
    };
    for (const group of EncountersTab.#WeightedGroups) {
      const sourceList = Array.isArray(config?.[group.key]) ? config[group.key] : [];
      draft[group.key] = sourceList.map((entry) => ({
        label: String(entry.label ?? EncountersTab.#Empty),
        weight: String(entry.weight ?? EncountersTab.#DefaultWeight),
      }));
    }
    return draft;
  }

  /**
   * @param {boolean} includeHandle
   * @returns {Record<string, string>}
   */
  static #emptyNpcDraft(includeHandle) {
    const draft = {
      name: EncountersTab.#Empty,
      species: EncountersTab.#Empty,
      gender: EncountersTab.#Empty,
      age: EncountersTab.#Empty,
      appearance: EncountersTab.#Empty,
      role: EncountersTab.#Empty,
      demeanor: EncountersTab.#Empty,
      status: EncountersTab.#Empty,
    };
    if (includeHandle) {
      draft.handle = EncountersTab.#Empty;
    }
    return draft;
  }

  /**
   * @param {{documentRef: Document | null, callbacks: Record<string, Function>, requestRender: (focusId?: string) => void}} options
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(EncountersTab.#Errors.Options);
    }
    const { documentRef, callbacks, requestRender } = options;
    if (documentRef !== null && typeof documentRef !== 'object') {
      throw new TypeError(EncountersTab.#Errors.DocumentRef);
    }
    if (callbacks === null || typeof callbacks !== 'object') {
      throw new TypeError(EncountersTab.#Errors.Callbacks);
    }
    if (typeof requestRender !== 'function') {
      throw new TypeError(EncountersTab.#Errors.RequestRender);
    }
    this.#documentRef = documentRef;
    this.#callbacks = callbacks;
    this.#requestRender = requestRender;
  }

  /**
   * @param {object | null} campaign
   * @param {{resetDraft?: boolean}} [options]
   * @returns {void}
   */
  setCampaign(campaign, { resetDraft = true } = {}) {
    const previousId = this.#campaign?.id ?? null;
    const nextId = campaign?.id ?? null;
    this.#campaign = campaign;
    if (previousId !== nextId) {
      this.#campaignVersion += 1;
      this.#configSaving = false;
      this.#configError = EncountersTab.#Empty;
      this.#configSuccess = EncountersTab.#Empty;
      this.#activeNpcs = { ...EncountersTab.#EmptyPage };
      this.#pastNpcs = { ...EncountersTab.#EmptyPage };
      this.#pastExpanded = false;
      this.#npcsError = EncountersTab.#Empty;
      this.#busyNpcId = null;
      this.#addOpen = false;
      this.#addDraft = EncountersTab.#emptyNpcDraft(true);
      this.#addSaving = false;
      this.#addError = EncountersTab.#Empty;
      this.#editingNpcId = null;
      this.#editDraft = EncountersTab.#emptyNpcDraft(false);
      this.#editSaving = false;
      this.#editError = EncountersTab.#Empty;
    }
    if (resetDraft || previousId !== nextId) {
      this.#configDraft = EncountersTab.#draftFromCampaign(campaign);
      this.#configError = EncountersTab.#Empty;
      this.#configSuccess = EncountersTab.#Empty;
    }
    this.#requestRender();
  }

  /**
   * @param {{activePage?: {items: Array<object>, total: number, nextCursor: string | null} | null, pastPage?: {items: Array<object>, total: number, nextCursor: string | null} | null, appendActive?: boolean, appendPast?: boolean}} [options]
   * @returns {void}
   */
  setNpcsPages({ activePage = null, pastPage = null, appendActive = false, appendPast = false } = {}) {
    if (activePage !== null) {
      const incoming = Array.isArray(activePage.items) ? activePage.items : [];
      const items = appendActive ? [...this.#activeNpcs.items, ...incoming] : [...incoming];
      this.#activeNpcs = {
        items,
        total: Number.isInteger(activePage.total) ? activePage.total : items.length,
        nextCursor: activePage.nextCursor,
        loaded: true,
        loading: false,
        loadingMore: false,
      };
    }
    if (pastPage !== null) {
      const incoming = Array.isArray(pastPage.items) ? pastPage.items : [];
      const items = appendPast ? [...this.#pastNpcs.items, ...incoming] : [...incoming];
      this.#pastNpcs = {
        items,
        total: Number.isInteger(pastPage.total) ? pastPage.total : items.length,
        nextCursor: pastPage.nextCursor,
        loaded: true,
        loading: false,
        loadingMore: false,
      };
    }
    this.#npcsError = EncountersTab.#Empty;
    const stillVisible = this.#activeNpcs.items.some((npc) => npc.id === this.#editingNpcId);
    if (this.#editingNpcId !== null && !stillVisible) {
      this.#editingNpcId = null;
      this.#editError = EncountersTab.#Empty;
    }
    this.#requestRender();
  }

  /**
   * @param {Array<object>} npcs
   * @returns {void}
   */
  applyLiveNpcs(npcs) {
    if (!Array.isArray(npcs)) {
      return;
    }
    const activeItems = npcs.filter((npc) => npc.active === true);
    const pastItems = npcs.filter((npc) => npc.active === false);
    this.setNpcsPages({
      activePage: { items: activeItems, total: activeItems.length, nextCursor: null },
      pastPage: { items: pastItems, total: pastItems.length, nextCursor: null },
    });
  }

  /**
   * @param {{active?: boolean | null, past?: boolean | null}} [options]
   * @returns {void}
   */
  setLoading({ active = null, past = null } = {}) {
    if (typeof active === 'boolean') {
      this.#activeNpcs = { ...this.#activeNpcs, loading: active };
    }
    if (typeof past === 'boolean') {
      this.#pastNpcs = { ...this.#pastNpcs, loading: past };
    }
    if (active === true || past === true) {
      this.#npcsError = EncountersTab.#Empty;
    }
    this.#requestRender();
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setError(message) {
    this.#activeNpcs = { ...this.#activeNpcs, loading: false, loadingMore: false };
    this.#pastNpcs = { ...this.#pastNpcs, loading: false, loadingMore: false };
    this.#npcsError = typeof message === 'string' ? message : String(message ?? EncountersTab.#Empty);
    this.#requestRender();
  }

  /**
   * @returns {HTMLElement}
   */
  build() {
    const wrapper = this.#documentRef.createElement('div');
    wrapper.className = EncountersTab.#Css.Wrapper;

    const configForm = this.#documentRef.createElement('form');
    configForm.id = EncountersTab.#Ids.ConfigForm;
    configForm.className = EncountersTab.#Css.Section;
    configForm.noValidate = true;

    const configTitle = this.#documentRef.createElement('h3');
    configTitle.className = EncountersTab.#Css.Title;
    configTitle.textContent = EncountersTab.#Text.ConfigTitle;
    configForm.append(configTitle);

    const forcedInput = this.#documentRef.createElement('input');
    forcedInput.id = EncountersTab.#Ids.ForcedRelationInput;
    forcedInput.type = 'text';
    forcedInput.className = EncountersTab.#Css.FieldControl;
    forcedInput.maxLength = EncountersTab.#MaxForcedRelationLength;
    forcedInput.placeholder = EncountersTab.#Text.ForcedRelationPlaceholder;
    forcedInput.value = this.#configDraft.forcedRelation;
    forcedInput.disabled = this.#configSaving;
    forcedInput.addEventListener(EncountersTab.#Event.Input, () => {
      this.#configDraft.forcedRelation = forcedInput.value;
      this.#configSuccess = EncountersTab.#Empty;
    });
    const forcedField = this.#buildField(EncountersTab.#Text.ForcedRelationLabel, forcedInput);

    const presetRow = this.#documentRef.createElement('div');
    presetRow.className = EncountersTab.#Css.PresetRow;
    const trimmedForced = this.#configDraft.forcedRelation.trim();
    for (let presetIndex = 0; presetIndex < EncountersTab.#ForcedRelationPresets.length; presetIndex += 1) {
      const presetText = EncountersTab.#ForcedRelationPresets[presetIndex];
      const presetBtn = this.#documentRef.createElement('button');
      presetBtn.id = `${EncountersTab.#Ids.ForcedPresetPrefix}${presetIndex}`;
      presetBtn.type = 'button';
      presetBtn.className = trimmedForced === presetText
        ? EncountersTab.#Css.PresetChipActive
        : EncountersTab.#Css.PresetChip;
      presetBtn.textContent = presetText;
      presetBtn.disabled = this.#configSaving;
      presetBtn.addEventListener(EncountersTab.#Event.Click, () => {
        this.#configDraft.forcedRelation = presetText;
        this.#configSuccess = EncountersTab.#Empty;
        this.#requestRender(presetBtn.id);
      });
      presetRow.append(presetBtn);
    }
    const clearBtn = this.#documentRef.createElement('button');
    clearBtn.id = EncountersTab.#Ids.ForcedClear;
    clearBtn.type = 'button';
    clearBtn.className = EncountersTab.#Css.PresetChip;
    clearBtn.textContent = EncountersTab.#Text.Clear;
    clearBtn.disabled = this.#configSaving;
    clearBtn.addEventListener(EncountersTab.#Event.Click, () => {
      this.#configDraft.forcedRelation = EncountersTab.#Empty;
      this.#configSuccess = EncountersTab.#Empty;
      this.#requestRender(EncountersTab.#Ids.ForcedRelationInput);
    });
    presetRow.append(clearBtn);
    forcedField.append(presetRow);
    configForm.append(forcedField);

    const oddsGrid = this.#documentRef.createElement('div');
    oddsGrid.className = EncountersTab.#Css.GridTwo;
    oddsGrid.append(
      this.#buildField(
        EncountersTab.#Text.PublicOddsLabel,
        this.#buildNumberInput({
          id: EncountersTab.#Ids.PublicOddsInput,
          value: this.#configDraft.publicOdds,
          min: 0,
          disabled: this.#configSaving,
          onInput: (nextValue) => {
            this.#configDraft.publicOdds = nextValue;
            this.#configSuccess = EncountersTab.#Empty;
          },
        }),
      ),
      this.#buildField(
        EncountersTab.#Text.PrivateOddsLabel,
        this.#buildNumberInput({
          id: EncountersTab.#Ids.PrivateOddsInput,
          value: this.#configDraft.privateOdds,
          min: 0,
          disabled: this.#configSaving,
          onInput: (nextValue) => {
            this.#configDraft.privateOdds = nextValue;
            this.#configSuccess = EncountersTab.#Empty;
          },
        }),
      ),
      this.#buildField(
        EncountersTab.#Text.GroupMinLabel,
        this.#buildNumberInput({
          id: EncountersTab.#Ids.GroupMinInput,
          value: this.#configDraft.groupSizeMin,
          min: EncountersTab.#MinGroupSize,
          max: EncountersTab.#MaxGroupSize,
          disabled: this.#configSaving,
          onInput: (nextValue) => {
            this.#configDraft.groupSizeMin = nextValue;
            this.#configSuccess = EncountersTab.#Empty;
          },
        }),
      ),
      this.#buildField(
        EncountersTab.#Text.GroupMaxLabel,
        this.#buildNumberInput({
          id: EncountersTab.#Ids.GroupMaxInput,
          value: this.#configDraft.groupSizeMax,
          min: EncountersTab.#MinGroupSize,
          max: EncountersTab.#MaxGroupSize,
          disabled: this.#configSaving,
          onInput: (nextValue) => {
            this.#configDraft.groupSizeMax = nextValue;
            this.#configSuccess = EncountersTab.#Empty;
          },
        }),
      ),
    );
    configForm.append(oddsGrid);

    for (const group of EncountersTab.#WeightedGroups) {
      const groupBox = this.#documentRef.createElement('div');
      groupBox.className = EncountersTab.#Css.WeightedGroup;

      const groupHeader = this.#documentRef.createElement('div');
      groupHeader.className = EncountersTab.#Css.Header;
      const groupLabel = this.#documentRef.createElement('span');
      groupLabel.className = EncountersTab.#Css.FieldLabel;
      groupLabel.textContent = group.label;
      const addRowBtn = this.#buildButton(group.addLabel, {
        id: `${EncountersTab.#Ids.AddRowPrefix}${group.key}`,
        variant: EncountersTab.#Variant.Secondary,
        compact: true,
        disabled: this.#configSaving || this.#configDraft[group.key].length >= EncountersTab.#MaxWeightedEntries,
        onClick: () => {
          const nextIndex = this.#configDraft[group.key].length;
          this.#configDraft[group.key].push({
            label: EncountersTab.#Empty,
            weight: String(EncountersTab.#DefaultWeight),
          });
          this.#configSuccess = EncountersTab.#Empty;
          this.#requestRender(`${EncountersTab.#Ids.RowLabelPrefix}${group.key}-${nextIndex}`);
        },
      });
      groupHeader.append(groupLabel, addRowBtn);
      groupBox.append(groupHeader);

      const rows = this.#configDraft[group.key];
      for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
        const rowDraft = rows[rowIndex];
        const rowEl = this.#documentRef.createElement('div');
        rowEl.className = EncountersTab.#Css.WeightedRow;

        const labelInput = this.#documentRef.createElement('input');
        labelInput.id = `${EncountersTab.#Ids.RowLabelPrefix}${group.key}-${rowIndex}`;
        labelInput.type = 'text';
        labelInput.className = EncountersTab.#Css.FieldControl;
        labelInput.maxLength = EncountersTab.#MaxLabelLength;
        labelInput.placeholder = EncountersTab.#Text.RowLabelPlaceholder;
        labelInput.value = rowDraft.label;
        labelInput.disabled = this.#configSaving;
        labelInput.addEventListener(EncountersTab.#Event.Input, () => {
          rowDraft.label = labelInput.value;
          this.#configSuccess = EncountersTab.#Empty;
        });

        const weightInput = this.#documentRef.createElement('input');
        weightInput.id = `${EncountersTab.#Ids.RowWeightPrefix}${group.key}-${rowIndex}`;
        weightInput.type = 'number';
        weightInput.min = String(EncountersTab.#MinWeight);
        weightInput.max = String(EncountersTab.#MaxWeight);
        weightInput.step = '1';
        weightInput.className = EncountersTab.#Css.WeightInput;
        weightInput.placeholder = EncountersTab.#Text.RowWeightPlaceholder;
        weightInput.value = rowDraft.weight;
        weightInput.disabled = this.#configSaving;
        weightInput.addEventListener(EncountersTab.#Event.Input, () => {
          rowDraft.weight = weightInput.value;
          this.#configSuccess = EncountersTab.#Empty;
        });

        const removeBtn = this.#buildButton(EncountersTab.#Text.Remove, {
          id: `${EncountersTab.#Ids.RowRemovePrefix}${group.key}-${rowIndex}`,
          variant: EncountersTab.#Variant.Ghost,
          compact: true,
          disabled: this.#configSaving,
          onClick: () => {
            this.#configDraft[group.key].splice(rowIndex, 1);
            this.#configSuccess = EncountersTab.#Empty;
            this.#requestRender(`${EncountersTab.#Ids.AddRowPrefix}${group.key}`);
          },
        });

        rowEl.append(labelInput, weightInput, removeBtn);
        groupBox.append(rowEl);
      }

      configForm.append(groupBox);
    }

    const regionArea = this.#documentRef.createElement('textarea');
    regionArea.id = EncountersTab.#Ids.RegionNotesInput;
    regionArea.className = EncountersTab.#Css.FieldControl;
    regionArea.rows = EncountersTab.#RegionRows;
    regionArea.maxLength = EncountersTab.#MaxRegionNotesLength;
    regionArea.placeholder = EncountersTab.#Text.RegionNotesPlaceholder;
    regionArea.value = this.#configDraft.regionNotes;
    regionArea.disabled = this.#configSaving;
    regionArea.addEventListener(EncountersTab.#Event.Input, () => {
      this.#configDraft.regionNotes = regionArea.value;
      this.#configSuccess = EncountersTab.#Empty;
    });
    configForm.append(this.#buildField(EncountersTab.#Text.RegionNotesLabel, regionArea));

    if (this.#configError.length > 0) {
      configForm.append(this.#buildAlert(this.#configError, EncountersTab.#Css.AlertDanger, true));
    }
    if (this.#configSuccess.length > 0) {
      configForm.append(this.#buildAlert(this.#configSuccess, EncountersTab.#Css.AlertSuccess, false));
    }

    const configActions = this.#documentRef.createElement('div');
    configActions.className = EncountersTab.#Css.Actions;
    configActions.append(
      this.#buildButton(EncountersTab.#Text.Cancel, {
        id: EncountersTab.#Ids.ConfigCancel,
        variant: EncountersTab.#Variant.Secondary,
        compact: true,
        disabled: this.#configSaving,
        onClick: () => {
          this.#configDraft = EncountersTab.#draftFromCampaign(this.#campaign);
          this.#configError = EncountersTab.#Empty;
          this.#configSuccess = EncountersTab.#Empty;
          this.#requestRender();
        },
      }),
      this.#buildButton(EncountersTab.#Text.Save, {
        id: EncountersTab.#Ids.ConfigSave,
        variant: EncountersTab.#Variant.Primary,
        compact: true,
        type: 'submit',
        busy: this.#configSaving,
        busyLabel: EncountersTab.#Text.Saving,
      }),
    );
    configForm.append(configActions);

    configForm.addEventListener(EncountersTab.#Event.Submit, async (event) => {
      event.preventDefault();
      if (this.#configSaving) {
        return;
      }

      /**
       * @param {string} message
       * @returns {void}
       */
      const failConfig = (message) => {
        this.#configError = message;
        this.#configSuccess = EncountersTab.#Empty;
        this.#requestRender();
      };

      if (EncountersTab.#ForbiddenPattern.test(this.#configDraft.forcedRelation)) {
        failConfig(EncountersTab.#Errors.ForcedRelationForbidden);
        return;
      }
      const forcedRelation = this.#configDraft.forcedRelation.trim();
      if (Array.from(forcedRelation).length > EncountersTab.#MaxForcedRelationLength) {
        failConfig(EncountersTab.#Errors.ForcedRelationLength);
        return;
      }
      if (EncountersTab.#ForbiddenPattern.test(this.#configDraft.regionNotes)) {
        failConfig(EncountersTab.#Errors.RegionNotesForbidden);
        return;
      }
      const regionNotes = this.#configDraft.regionNotes.trim();
      if (Array.from(regionNotes).length > EncountersTab.#MaxRegionNotesLength) {
        failConfig(EncountersTab.#Errors.RegionNotesLength);
        return;
      }

      const publicOddsText = this.#configDraft.publicOdds.trim();
      const publicOdds = Number.parseInt(publicOddsText, 10);
      if (!EncountersTab.#DigitsPattern.test(publicOddsText) || !Number.isSafeInteger(publicOdds) || publicOdds < 0) {
        failConfig(EncountersTab.#Errors.PublicOddsInvalid);
        return;
      }

      const privateOddsText = this.#configDraft.privateOdds.trim();
      const privateOdds = Number.parseInt(privateOddsText, 10);
      if (!EncountersTab.#DigitsPattern.test(privateOddsText) || !Number.isSafeInteger(privateOdds) || privateOdds < 0) {
        failConfig(EncountersTab.#Errors.PrivateOddsInvalid);
        return;
      }

      const minText = this.#configDraft.groupSizeMin.trim();
      const groupSizeMin = Number.parseInt(minText, 10);
      if (
        !EncountersTab.#DigitsPattern.test(minText) ||
        !Number.isSafeInteger(groupSizeMin) ||
        groupSizeMin < EncountersTab.#MinGroupSize ||
        groupSizeMin > EncountersTab.#MaxGroupSize
      ) {
        failConfig(EncountersTab.#Errors.GroupMinInvalid);
        return;
      }

      const maxText = this.#configDraft.groupSizeMax.trim();
      const groupSizeMax = Number.parseInt(maxText, 10);
      if (
        !EncountersTab.#DigitsPattern.test(maxText) ||
        !Number.isSafeInteger(groupSizeMax) ||
        groupSizeMax < groupSizeMin ||
        groupSizeMax > EncountersTab.#MaxGroupSize
      ) {
        failConfig(EncountersTab.#Errors.GroupMaxInvalid);
        return;
      }

      const encounterConfig = {
        groupSizeMin,
        groupSizeMax,
        regionNotes,
        forcedRelation,
      };
      for (const group of EncountersTab.#WeightedGroups) {
        const draftRows = this.#configDraft[group.key];
        if (draftRows.length > EncountersTab.#MaxWeightedEntries) {
          failConfig(EncountersTab.#Errors.TooManyWeightedRows);
          return;
        }
        const seenLabels = new Set();
        const normalizedRows = [];
        for (const row of draftRows) {
          if (EncountersTab.#ForbiddenPattern.test(row.label)) {
            failConfig(EncountersTab.#Errors.RowLabelForbidden);
            return;
          }
          const label = row.label.trim();
          if (label.length === 0) {
            failConfig(EncountersTab.#Errors.RowLabelRequired);
            return;
          }
          if (Array.from(label).length > EncountersTab.#MaxLabelLength) {
            failConfig(EncountersTab.#Errors.RowLabelTooLong);
            return;
          }
          const folded = label.toLowerCase();
          if (seenLabels.has(folded)) {
            failConfig(`${EncountersTab.#Errors.DuplicateLabel}${label}`);
            return;
          }
          seenLabels.add(folded);

          const weightText = row.weight.trim();
          const weight = Number.parseInt(weightText, 10);
          if (
            !EncountersTab.#DigitsPattern.test(weightText) ||
            !Number.isSafeInteger(weight) ||
            weight < EncountersTab.#MinWeight ||
            weight > EncountersTab.#MaxWeight
          ) {
            failConfig(EncountersTab.#Errors.RowWeightInvalid);
            return;
          }
          normalizedRows.push({ label, weight });
        }
        encounterConfig[group.key] = normalizedRows;
      }

      const version = this.#campaignVersion;
      this.#configSaving = true;
      this.#configError = EncountersTab.#Empty;
      this.#configSuccess = EncountersTab.#Empty;
      this.#requestRender();
      try {
        await this.#callbacks[EncountersTab.#Callback.SaveConfig]({
          encounterPublicOdds: publicOdds,
          encounterPrivateOdds: privateOdds,
          encounterConfig,
        });
        if (version !== this.#campaignVersion) {
          return;
        }
        this.#configSuccess = EncountersTab.#Text.ConfigSaved;
      } catch (saveError) {
        if (version !== this.#campaignVersion) {
          return;
        }
        this.#configError = saveError instanceof Error ? saveError.message : String(saveError);
      } finally {
        if (version === this.#campaignVersion) {
          this.#configSaving = false;
          this.#requestRender();
        }
      }
    });
    wrapper.append(configForm);

    const activeSection = this.#documentRef.createElement('section');
    activeSection.className = EncountersTab.#Css.Section;

    const activeHeader = this.#documentRef.createElement('div');
    activeHeader.className = EncountersTab.#Css.Header;
    const activeTitle = this.#documentRef.createElement('h3');
    activeTitle.className = EncountersTab.#Css.Title;
    activeTitle.textContent = this.#activeNpcs.loaded
      ? EncountersTab.#Format.countedTitle(EncountersTab.#Text.ActiveTitle, this.#activeNpcs.total)
      : EncountersTab.#Text.ActiveTitle;
    activeHeader.append(activeTitle);
    if (!this.#addOpen) {
      activeHeader.append(
        this.#buildButton(EncountersTab.#Text.AddNpc, {
          id: EncountersTab.#Ids.AddNpcToggle,
          variant: EncountersTab.#Variant.Primary,
          compact: true,
          disabled: this.#busyNpcId !== null,
          onClick: () => {
            this.#addOpen = true;
            this.#addDraft = EncountersTab.#emptyNpcDraft(true);
            this.#addError = EncountersTab.#Empty;
            this.#editingNpcId = null;
            this.#requestRender(`${EncountersTab.#Ids.AddNpcPrefix}${EncountersTab.#FieldKey.Name}`);
          },
        }),
      );
    }
    activeSection.append(activeHeader);

    if (this.#npcsError.length > 0) {
      activeSection.append(this.#buildAlert(this.#npcsError, EncountersTab.#Css.AlertDanger, true));
    }

    if (this.#addOpen) {
      activeSection.append(
        this.#buildNpcForm({
          formId: EncountersTab.#Ids.AddNpcForm,
          formClass: EncountersTab.#Css.FormBox,
          fieldPrefix: EncountersTab.#Ids.AddNpcPrefix,
          includeHandle: true,
          draft: this.#addDraft,
          busy: this.#addSaving,
          error: this.#addError,
          onCancel: () => {
            this.#addOpen = false;
            this.#addDraft = EncountersTab.#emptyNpcDraft(true);
            this.#addError = EncountersTab.#Empty;
            this.#requestRender(EncountersTab.#Ids.AddNpcToggle);
          },
          onSubmit: async () => {
            if (this.#addSaving) {
              return;
            }
            const validated = this.#validateNpcDraft(this.#addDraft, { includeHandle: true });
            if (validated.error !== null) {
              this.#addError = validated.error;
              this.#requestRender(`${EncountersTab.#Ids.AddNpcPrefix}${EncountersTab.#FieldKey.Name}`);
              return;
            }
            const version = this.#campaignVersion;
            this.#addSaving = true;
            this.#addError = EncountersTab.#Empty;
            this.#requestRender(`${EncountersTab.#Ids.AddNpcPrefix}${EncountersTab.#FieldKey.Name}`);
            let returnFocusId = EncountersTab.#Empty;
            try {
              await this.#callbacks[EncountersTab.#Callback.CreateNpc](validated.payload);
              if (version !== this.#campaignVersion) {
                return;
              }
              this.#addOpen = false;
              this.#addDraft = EncountersTab.#emptyNpcDraft(true);
              returnFocusId = EncountersTab.#Ids.AddNpcToggle;
            } catch (createError) {
              if (version !== this.#campaignVersion) {
                return;
              }
              this.#addError = createError instanceof Error ? createError.message : String(createError);
              returnFocusId = `${EncountersTab.#Ids.AddNpcPrefix}${EncountersTab.#FieldKey.Name}`;
            } finally {
              if (version === this.#campaignVersion) {
                this.#addSaving = false;
                this.#requestRender(returnFocusId);
              }
            }
          },
        }),
      );
    }

    if (!this.#activeNpcs.loaded && this.#activeNpcs.loading) {
      activeSection.append(this.#buildMeta(EncountersTab.#Text.LoadingNpcs));
    } else if (this.#activeNpcs.items.length === 0) {
      activeSection.append(this.#buildAlert(EncountersTab.#Text.EmptyActiveNpcs, EncountersTab.#Css.AlertInfo, false));
    } else {
      const activeList = this.#documentRef.createElement('div');
      activeList.className = EncountersTab.#Css.List;
      for (const npc of this.#activeNpcs.items) {
        const card = this.#documentRef.createElement('div');
        card.id = `${EncountersTab.#Ids.ActiveCardPrefix}${npc.id}`;
        card.className = EncountersTab.#Css.Card;

        if (this.#editingNpcId === npc.id) {
          card.append(
            this.#buildNpcForm({
              formId: `${EncountersTab.#Ids.EditNpcFormPrefix}${npc.id}`,
              formClass: EncountersTab.#Css.InlineEditor,
              fieldPrefix: `${EncountersTab.#Ids.EditNpcPrefix}${npc.id}-`,
              includeHandle: false,
              draft: this.#editDraft,
              busy: this.#editSaving,
              error: this.#editError,
              onCancel: () => {
                this.#editingNpcId = null;
                this.#editError = EncountersTab.#Empty;
                this.#requestRender(`${EncountersTab.#Ids.EditNpcBtnPrefix}${npc.id}`);
              },
              onSubmit: async () => {
                if (this.#editSaving) {
                  return;
                }
                const validated = this.#validateNpcDraft(this.#editDraft, { includeHandle: false });
                if (validated.error !== null) {
                  this.#editError = validated.error;
                  this.#requestRender(`${EncountersTab.#Ids.EditNpcPrefix}${npc.id}-${EncountersTab.#FieldKey.Name}`);
                  return;
                }
                const version = this.#campaignVersion;
                this.#editSaving = true;
                this.#editError = EncountersTab.#Empty;
                this.#requestRender(`${EncountersTab.#Ids.EditNpcPrefix}${npc.id}-${EncountersTab.#FieldKey.Name}`);
                let returnFocusId = EncountersTab.#Empty;
                try {
                  await this.#callbacks[EncountersTab.#Callback.UpdateNpc](npc.id, validated.payload);
                  if (version !== this.#campaignVersion) {
                    return;
                  }
                  this.#editingNpcId = null;
                  returnFocusId = `${EncountersTab.#Ids.EditNpcBtnPrefix}${npc.id}`;
                } catch (updateError) {
                  if (version !== this.#campaignVersion) {
                    return;
                  }
                  this.#editError = updateError instanceof Error ? updateError.message : String(updateError);
                  returnFocusId = `${EncountersTab.#Ids.EditNpcPrefix}${npc.id}-${EncountersTab.#FieldKey.Name}`;
                } finally {
                  if (version === this.#campaignVersion) {
                    this.#editSaving = false;
                    this.#requestRender(returnFocusId);
                  }
                }
              },
            }),
          );
        } else {
          this.#populateNpcCardContent(card, npc);
          const isRowBusy = this.#busyNpcId === npc.id;
          const actions = this.#documentRef.createElement('div');
          actions.className = EncountersTab.#Css.Actions;
          actions.append(
            this.#buildButton(EncountersTab.#Text.Edit, {
              id: `${EncountersTab.#Ids.EditNpcBtnPrefix}${npc.id}`,
              variant: EncountersTab.#Variant.Secondary,
              compact: true,
              disabled: this.#busyNpcId !== null || this.#editSaving,
              onClick: () => {
                this.#editingNpcId = npc.id;
                this.#editDraft = {
                  name: npc.name,
                  species: npc.species,
                  gender: npc.gender,
                  age: npc.age,
                  appearance: npc.appearance,
                  role: npc.role,
                  demeanor: npc.demeanor,
                  status: npc.status,
                };
                this.#editError = EncountersTab.#Empty;
                this.#addOpen = false;
                this.#requestRender(`${EncountersTab.#Ids.EditNpcPrefix}${npc.id}-${EncountersTab.#FieldKey.Name}`);
              },
            }),
            this.#buildButton(EncountersTab.#Text.MarkLeft, {
              id: `${EncountersTab.#Ids.LeaveNpcBtnPrefix}${npc.id}`,
              variant: EncountersTab.#Variant.Secondary,
              compact: true,
              busy: isRowBusy,
              busyLabel: EncountersTab.#Text.Updating,
              disabled: this.#busyNpcId !== null && !isRowBusy,
              onClick: async () => {
                await this.#toggleNpcActive(npc, false, EncountersTab.#Ids.AddNpcToggle);
              },
            }),
            this.#buildButton(EncountersTab.#Text.Delete, {
              id: `${EncountersTab.#Ids.DeleteNpcBtnPrefix}${npc.id}`,
              variant: EncountersTab.#Variant.Danger,
              compact: true,
              disabled: this.#busyNpcId !== null,
              onClick: () => {
                this.#callbacks[EncountersTab.#Callback.RequestDeleteNpc](npc);
              },
            }),
          );
          card.append(actions);
        }

        activeList.append(card);
      }
      activeSection.append(activeList);
    }

    if (this.#activeNpcs.loaded) {
      activeSection.append(
        this.#buildNpcPager({
          page: this.#activeNpcs,
          buttonId: EncountersTab.#Ids.ActiveLoadMore,
          activeFlag: true,
        }),
      );
    }
    wrapper.append(activeSection);

    const pastDetails = this.#documentRef.createElement('details');
    pastDetails.id = EncountersTab.#Ids.PastDetails;
    pastDetails.className = EncountersTab.#Css.DetailsSection;
    pastDetails.open = this.#pastExpanded;
    pastDetails.addEventListener(EncountersTab.#Event.Toggle, () => {
      this.#pastExpanded = pastDetails.open;
    });

    const pastSummary = this.#documentRef.createElement('summary');
    pastSummary.className = EncountersTab.#Css.DetailsSummary;
    pastSummary.textContent = EncountersTab.#Format.countedTitle(EncountersTab.#Text.PastTitle, this.#pastNpcs.total);
    pastDetails.append(pastSummary);

    const pastBody = this.#documentRef.createElement('div');
    pastBody.className = EncountersTab.#Css.DetailsBody;

    if (!this.#pastNpcs.loaded && this.#pastNpcs.loading) {
      pastBody.append(this.#buildMeta(EncountersTab.#Text.LoadingNpcs));
    } else if (this.#pastNpcs.items.length === 0) {
      pastBody.append(this.#buildAlert(EncountersTab.#Text.EmptyPastNpcs, EncountersTab.#Css.AlertInfo, false));
    } else {
      const pastList = this.#documentRef.createElement('div');
      pastList.className = EncountersTab.#Css.List;
      for (const npc of this.#pastNpcs.items) {
        const card = this.#documentRef.createElement('div');
        card.id = `${EncountersTab.#Ids.PastCardPrefix}${npc.id}`;
        card.className = EncountersTab.#Css.Card;
        this.#populateNpcCardContent(card, npc);

        const isRowBusy = this.#busyNpcId === npc.id;
        const actions = this.#documentRef.createElement('div');
        actions.className = EncountersTab.#Css.Actions;
        actions.append(
          this.#buildButton(EncountersTab.#Text.ReenterScene, {
            id: `${EncountersTab.#Ids.ReenterNpcBtnPrefix}${npc.id}`,
            variant: EncountersTab.#Variant.Primary,
            compact: true,
            busy: isRowBusy,
            busyLabel: EncountersTab.#Text.Updating,
            disabled: this.#busyNpcId !== null && !isRowBusy,
            onClick: async () => {
              await this.#toggleNpcActive(npc, true, EncountersTab.#Ids.PastDetails);
            },
          }),
          this.#buildButton(EncountersTab.#Text.Delete, {
            id: `${EncountersTab.#Ids.DeleteNpcBtnPrefix}${npc.id}`,
            variant: EncountersTab.#Variant.Danger,
            compact: true,
            disabled: this.#busyNpcId !== null,
            onClick: () => {
              this.#callbacks[EncountersTab.#Callback.RequestDeleteNpc](npc);
            },
          }),
        );
        card.append(actions);
        pastList.append(card);
      }
      pastBody.append(pastList);
    }

    if (this.#pastNpcs.loaded) {
      pastBody.append(
        this.#buildNpcPager({
          page: this.#pastNpcs,
          buttonId: EncountersTab.#Ids.PastLoadMore,
          activeFlag: false,
        }),
      );
    }

    pastDetails.append(pastBody);
    wrapper.append(pastDetails);
    return wrapper;
  }

  /**
   * @param {object} npc
   * @param {boolean} nextActive
   * @param {string} returnFocusId
   * @returns {Promise<void>}
   */
  async #toggleNpcActive(npc, nextActive, returnFocusId) {
    if (this.#busyNpcId !== null) {
      return;
    }
    const version = this.#campaignVersion;
    this.#busyNpcId = npc.id;
    this.#npcsError = EncountersTab.#Empty;
    this.#requestRender();
    try {
      await this.#callbacks[EncountersTab.#Callback.UpdateNpc](npc.id, { active: nextActive });
      if (version !== this.#campaignVersion) {
        return;
      }
    } catch (toggleError) {
      if (version !== this.#campaignVersion) {
        return;
      }
      this.#npcsError = toggleError instanceof Error ? toggleError.message : String(toggleError);
    } finally {
      if (version === this.#campaignVersion) {
        this.#busyNpcId = null;
        this.#requestRender(returnFocusId);
      }
    }
  }

  /**
   * @param {HTMLElement} card
   * @param {object} npc
   * @returns {void}
   */
  #populateNpcCardContent(card, npc) {
    const headRow = this.#documentRef.createElement('div');
    headRow.className = EncountersTab.#Css.CardRow;
    const nameEl = this.#documentRef.createElement('span');
    nameEl.className = EncountersTab.#Css.CardTitle;
    nameEl.textContent = typeof npc.name === 'string' && npc.name.trim().length > 0
      ? npc.name.trim()
      : EncountersTab.#Text.UnnamedNpc;
    headRow.append(nameEl, this.#buildBadge(`@${npc.handle}`, EncountersTab.#Css.TagPill));
    card.append(headRow);

    const lockedBar = this.#documentRef.createElement('div');
    lockedBar.className = EncountersTab.#Css.NpcLockedBar;
    lockedBar.append(this.#buildBadge(EncountersTab.#Text.LockedBadge, EncountersTab.#Css.TagWarning));
    const fixedTraits = [npc.species, npc.gender, npc.age]
      .filter((trait) => typeof trait === 'string' && trait.trim().length > 0)
      .map((trait) => trait.trim());
    if (fixedTraits.length === 0) {
      lockedBar.append(this.#buildMeta(EncountersTab.#Text.UnspecifiedTraits));
    } else {
      for (const trait of fixedTraits) {
        lockedBar.append(this.#buildBadge(trait, EncountersTab.#Css.TagPill));
      }
    }
    card.append(lockedBar);

    if (typeof npc.appearance === 'string' && npc.appearance.trim().length > 0) {
      const appearanceEl = this.#documentRef.createElement('p');
      appearanceEl.className = EncountersTab.#Css.NpcLockedAppearance;
      appearanceEl.textContent = `${EncountersTab.#Text.AppearancePrefix}${npc.appearance.trim()}`;
      card.append(appearanceEl);
    }

    const mutableParts = [];
    if (typeof npc.role === 'string' && npc.role.trim().length > 0) {
      mutableParts.push(`${EncountersTab.#Text.RolePrefix}${npc.role.trim()}`);
    }
    if (typeof npc.demeanor === 'string' && npc.demeanor.trim().length > 0) {
      mutableParts.push(`${EncountersTab.#Text.DemeanorPrefix}${npc.demeanor.trim()}`);
    }
    if (typeof npc.status === 'string' && npc.status.trim().length > 0) {
      mutableParts.push(`${EncountersTab.#Text.StatusPrefix}${npc.status.trim()}`);
    }
    if (mutableParts.length > 0) {
      const mutableBox = this.#documentRef.createElement('div');
      mutableBox.className = EncountersTab.#Css.NpcMutableGrid;
      const mutableLine = this.#documentRef.createElement('div');
      mutableLine.className = EncountersTab.#Css.NpcMutableLine;
      mutableLine.textContent = mutableParts.join(EncountersTab.#Separator);
      mutableBox.append(mutableLine);
      card.append(mutableBox);
    }
  }

  /**
   * @param {{formId: string, formClass: string, fieldPrefix: string, includeHandle: boolean, draft: Record<string, string>, busy: boolean, error: string, onCancel: () => void, onSubmit: () => Promise<void>}} options
   * @returns {HTMLFormElement}
   */
  #buildNpcForm({ formId, formClass, fieldPrefix, includeHandle, draft, busy, error, onCancel, onSubmit }) {
    const form = this.#documentRef.createElement('form');
    form.id = formId;
    form.className = formClass;
    form.noValidate = true;

    const hint = this.#documentRef.createElement('p');
    hint.className = EncountersTab.#Css.Hint;
    hint.textContent = EncountersTab.#Text.NpcIdentityHint;
    form.append(hint);

    const fieldsGrid = this.#documentRef.createElement('div');
    fieldsGrid.className = EncountersTab.#Css.GridTwo;

    fieldsGrid.append(
      this.#buildField(
        EncountersTab.#Text.NameLabel,
        this.#buildTextInput({
          id: `${fieldPrefix}${EncountersTab.#FieldKey.Name}`,
          value: draft.name,
          maxLength: EncountersTab.#MaxNpcNameLength,
          disabled: busy,
          onInput: (nextValue) => {
            draft.name = nextValue;
          },
        }),
      ),
    );

    if (includeHandle) {
      fieldsGrid.append(
        this.#buildField(
          EncountersTab.#Text.HandleLabel,
          this.#buildTextInput({
            id: `${fieldPrefix}${EncountersTab.#FieldKey.Handle}`,
            value: draft.handle,
            maxLength: EncountersTab.#MaxNpcFieldLength,
            placeholder: EncountersTab.#Text.HandlePlaceholder,
            disabled: busy,
            onInput: (nextValue) => {
              draft.handle = nextValue;
            },
          }),
        ),
      );
    }

    for (const [key, label] of EncountersTab.#OptionalNpcFormFields) {
      fieldsGrid.append(
        this.#buildField(
          label,
          this.#buildTextInput({
            id: `${fieldPrefix}${key}`,
            value: draft[key],
            maxLength: EncountersTab.#MaxNpcFieldLength,
            disabled: busy,
            onInput: (nextValue) => {
              draft[key] = nextValue;
            },
          }),
        ),
      );
    }
    form.append(fieldsGrid);

    const appearanceArea = this.#documentRef.createElement('textarea');
    appearanceArea.id = `${fieldPrefix}${EncountersTab.#FieldKey.Appearance}`;
    appearanceArea.className = EncountersTab.#Css.FieldControl;
    appearanceArea.rows = EncountersTab.#AppearanceRows;
    appearanceArea.maxLength = EncountersTab.#MaxNpcAppearanceLength;
    appearanceArea.value = draft.appearance;
    appearanceArea.disabled = busy;
    appearanceArea.addEventListener(EncountersTab.#Event.Input, () => {
      draft.appearance = appearanceArea.value;
    });
    form.append(this.#buildField(EncountersTab.#Text.AppearanceLabel, appearanceArea));

    form.append(
      this.#buildField(
        EncountersTab.#Text.StatusLabel,
        this.#buildTextInput({
          id: `${fieldPrefix}${EncountersTab.#FieldKey.Status}`,
          value: draft.status,
          maxLength: EncountersTab.#MaxNpcStatusLength,
          disabled: busy,
          onInput: (nextValue) => {
            draft.status = nextValue;
          },
        }),
      ),
    );

    if (error.length > 0) {
      form.append(this.#buildAlert(error, EncountersTab.#Css.AlertDanger, true));
    }

    const actions = this.#documentRef.createElement('div');
    actions.className = EncountersTab.#Css.Actions;
    actions.append(
      this.#buildButton(EncountersTab.#Text.Cancel, {
        variant: EncountersTab.#Variant.Secondary,
        compact: true,
        disabled: busy,
        onClick: onCancel,
      }),
      this.#buildButton(EncountersTab.#Text.Save, {
        variant: EncountersTab.#Variant.Primary,
        compact: true,
        type: 'submit',
        busy,
        busyLabel: EncountersTab.#Text.Saving,
      }),
    );
    form.append(actions);

    form.addEventListener(EncountersTab.#Event.Submit, async (event) => {
      event.preventDefault();
      await onSubmit();
    });
    return form;
  }

  /**
   * @param {{page: {items: Array<object>, total: number, nextCursor: string | null, loadingMore: boolean}, buttonId: string, activeFlag: boolean}} options
   * @returns {HTMLElement}
   */
  #buildNpcPager({ page, buttonId, activeFlag }) {
    const pager = this.#documentRef.createElement('div');
    pager.className = EncountersTab.#Css.Pager;
    pager.append(this.#buildMeta(EncountersTab.#Format.showing(page.items.length, page.total)));
    if (page.nextCursor !== null) {
      pager.append(
        this.#buildButton(EncountersTab.#Text.LoadMore, {
          id: buttonId,
          variant: EncountersTab.#Variant.Secondary,
          compact: true,
          busy: page.loadingMore,
          busyLabel: EncountersTab.#Text.Loading,
          onClick: async () => {
            if (page.loadingMore || page.nextCursor === null) {
              return;
            }
            const version = this.#campaignVersion;
            if (activeFlag) {
              this.#activeNpcs = { ...this.#activeNpcs, loadingMore: true };
            } else {
              this.#pastNpcs = { ...this.#pastNpcs, loadingMore: true };
            }
            this.#npcsError = EncountersTab.#Empty;
            this.#requestRender(buttonId);
            try {
              await this.#callbacks[EncountersTab.#Callback.LoadMoreNpcs]({
                active: activeFlag,
                after: page.nextCursor,
              });
              if (version !== this.#campaignVersion) {
                return;
              }
            } catch (loadError) {
              if (version !== this.#campaignVersion) {
                return;
              }
              if (activeFlag) {
                this.#activeNpcs = { ...this.#activeNpcs, loadingMore: false };
              } else {
                this.#pastNpcs = { ...this.#pastNpcs, loadingMore: false };
              }
              this.#npcsError = loadError instanceof Error ? loadError.message : String(loadError);
              this.#requestRender();
            }
          },
        }),
      );
    }
    return pager;
  }

  /**
   * @param {Record<string, string>} draft
   * @param {{includeHandle: boolean}} options
   * @returns {{payload: Record<string, string> | null, error: string | null}}
   */
  #validateNpcDraft(draft, { includeHandle }) {
    const fieldLimits = includeHandle
      ? [...EncountersTab.#NpcFieldLimits, EncountersTab.#NpcHandleLimitEntry]
      : EncountersTab.#NpcFieldLimits;
    const payload = {};
    for (const [key, maxLength] of fieldLimits) {
      const rawValue = draft[key];
      if (EncountersTab.#ForbiddenPattern.test(rawValue)) {
        return { payload: null, error: EncountersTab.#Errors.NpcForbiddenChars };
      }
      const trimmed = rawValue.trim();
      if (Array.from(trimmed).length > maxLength) {
        return { payload: null, error: EncountersTab.#Errors.NpcFieldTooLong };
      }
      if (key === EncountersTab.#FieldKey.Handle) {
        if (trimmed.length > 0) {
          payload.handle = trimmed;
        }
      } else {
        payload[key] = trimmed;
      }
    }
    if (payload.name.length === 0 && payload.species.length === 0 && payload.appearance.length === 0) {
      return { payload: null, error: EncountersTab.#Errors.NpcIdentityRequired };
    }
    return { payload, error: null };
  }

  /**
   * @param {{id: string, value: string, maxLength: number, placeholder?: string, disabled: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLInputElement}
   */
  #buildTextInput({ id, value, maxLength, placeholder = EncountersTab.#Empty, disabled, onInput }) {
    const input = this.#documentRef.createElement('input');
    input.id = id;
    input.type = 'text';
    input.className = EncountersTab.#Css.FieldControl;
    input.maxLength = maxLength;
    if (placeholder.length > 0) {
      input.placeholder = placeholder;
    }
    input.value = value;
    input.disabled = disabled;
    input.addEventListener(EncountersTab.#Event.Input, () => {
      onInput(input.value);
    });
    return input;
  }

  /**
   * @param {{id: string, value: string, min: number, max?: number | null, disabled: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLInputElement}
   */
  #buildNumberInput({ id, value, min, max = null, disabled, onInput }) {
    const input = this.#documentRef.createElement('input');
    input.id = id;
    input.type = 'number';
    input.min = String(min);
    if (max !== null) {
      input.max = String(max);
    }
    input.step = '1';
    input.className = EncountersTab.#Css.FieldControl;
    input.value = value;
    input.disabled = disabled;
    input.addEventListener(EncountersTab.#Event.Input, () => {
      onInput(input.value);
    });
    return input;
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @returns {HTMLElement}
   */
  #buildField(labelText, controlElement) {
    const group = this.#documentRef.createElement('div');
    group.className = EncountersTab.#Css.FieldGroup;
    const label = this.#documentRef.createElement('label');
    label.className = EncountersTab.#Css.FieldLabel;
    if (typeof controlElement.id === 'string' && controlElement.id.length > 0) {
      label.setAttribute(EncountersTab.#Attribute.For, controlElement.id);
    }
    label.textContent = labelText;
    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {string} text
   * @returns {HTMLElement}
   */
  #buildMeta(text) {
    const meta = this.#documentRef.createElement('div');
    meta.className = EncountersTab.#Css.Meta;
    meta.textContent = text;
    return meta;
  }

  /**
   * @param {string} text
   * @param {string} className
   * @returns {HTMLElement}
   */
  #buildBadge(text, className) {
    const badge = this.#documentRef.createElement('span');
    badge.className = className;
    badge.textContent = text;
    return badge;
  }

  /**
   * @param {string} text
   * @param {string} className
   * @param {boolean} isAlertRole
   * @returns {HTMLElement}
   */
  #buildAlert(text, className, isAlertRole) {
    const box = this.#documentRef.createElement('div');
    box.className = className;
    if (isAlertRole) {
      box.setAttribute(EncountersTab.#Attribute.Role, EncountersTab.#Attribute.Alert);
    }
    box.textContent = text;
    return box;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, type?: 'button' | 'submit', busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = EncountersTab.#Empty,
      variant = EncountersTab.#Variant.Secondary,
      compact = false,
      type = 'button',
      busy = false,
      busyLabel = EncountersTab.#Text.Loading,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const button = this.#documentRef.createElement('button');
    if (id.length > 0) {
      button.id = id;
    }
    button.type = type;
    const classes = [EncountersTab.#Css.Button];
    if (variant === EncountersTab.#Variant.Danger) {
      classes.push(EncountersTab.#Css.Danger);
    } else if (variant === EncountersTab.#Variant.Primary) {
      classes.push(EncountersTab.#Css.Primary);
    } else if (variant === EncountersTab.#Variant.Ghost) {
      classes.push(EncountersTab.#Css.Ghost);
    } else {
      classes.push(EncountersTab.#Css.Secondary);
    }
    if (compact) {
      classes.push(EncountersTab.#Css.Compact);
    }
    if (busy) {
      classes.push(EncountersTab.#Css.Loading);
    }
    button.className = classes.join(' ');
    button.disabled = busy || disabled;
    button.textContent = busy ? busyLabel : label;
    if (typeof onClick === 'function') {
      button.addEventListener(EncountersTab.#Event.Click, onClick);
    }
    return button;
  }
}
