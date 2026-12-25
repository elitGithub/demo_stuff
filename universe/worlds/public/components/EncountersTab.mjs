import { AlertBanner } from './AlertBanner.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';

export class EncountersTab {
  static Presence = Object.freeze({
    Active: 'active',
    Remote: 'remote',
    Departed: 'departed',
  });

  static #Empty = '';
  static #SoloCampaignType = 'solo';
  static #Separator = ' | ';
  static #CommaSpace = ', ';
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
  static #MinOdds = 0;
  static #MaxTableOdds = 10000;
  static #DecimalRadix = 10;
  static #DefaultWeight = 10;
  static #MaxRegionNotesLength = 1000;
  static #MaxForcedRelationLength = 200;
  static #MaxNpcNameLength = 80;
  static #MaxNpcFieldLength = 120;
  static #MaxNpcAppearanceLength = 600;
  static #MaxNpcPersonalityLength = 600;
  static #MaxNpcStatusLength = 300;
  static #RegionRows = 3;
  static #AppearanceRows = 2;
  static #PromptRows = 2;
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

  static #BusyLevels = Object.freeze([
    Object.freeze({ key: 'empty', label: 'Empty' }),
    Object.freeze({ key: 'sparse', label: 'Sparse' }),
    Object.freeze({ key: 'busy', label: 'Busy' }),
    Object.freeze({ key: 'packed', label: 'Packed' }),
  ]);

  static #SettingKey = Object.freeze({
    Indoors: 'indoors',
    Outdoors: 'outdoors',
  });

  static #DaylightKey = Object.freeze({
    Day: 'day',
    Night: 'night',
  });

  static #TableCells = Object.freeze([
    Object.freeze({ settingKey: EncountersTab.#SettingKey.Indoors, daylightKey: EncountersTab.#DaylightKey.Day, label: 'Indoors day' }),
    Object.freeze({ settingKey: EncountersTab.#SettingKey.Indoors, daylightKey: EncountersTab.#DaylightKey.Night, label: 'Indoors night' }),
    Object.freeze({ settingKey: EncountersTab.#SettingKey.Outdoors, daylightKey: EncountersTab.#DaylightKey.Day, label: 'Outdoors day' }),
    Object.freeze({ settingKey: EncountersTab.#SettingKey.Outdoors, daylightKey: EncountersTab.#DaylightKey.Night, label: 'Outdoors night' }),
  ]);

  static #DefaultEncounterTable = Object.freeze({
    empty: Object.freeze({
      indoors: Object.freeze({ day: 30, night: 40 }),
      outdoors: Object.freeze({ day: 20, night: 30 }),
    }),
    sparse: Object.freeze({
      indoors: Object.freeze({ day: 15, night: 20 }),
      outdoors: Object.freeze({ day: 12, night: 15 }),
    }),
    busy: Object.freeze({
      indoors: Object.freeze({ day: 8, night: 12 }),
      outdoors: Object.freeze({ day: 6, night: 10 }),
    }),
    packed: Object.freeze({
      indoors: Object.freeze({ day: 5, night: 6 }),
      outdoors: Object.freeze({ day: 4, night: 5 }),
    }),
  });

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
    DeriveToggle: 'encounters-derive-toggle',
    DeriveForm: 'encounters-derive-form',
    DerivePrompt: 'encounters-derive-prompt',
    DeriveModel: 'encounters-derive-model',
    DeriveCancel: 'encounters-derive-cancel',
    DeriveSubmit: 'encounters-derive-submit',
    DerivePreview: 'encounters-derive-preview',
    DerivePreviewCancel: 'encounters-derive-preview-cancel',
    DerivePreviewApply: 'encounters-derive-preview-apply',
    ForcedRelationInput: 'encounters-forced-relation',
    ForcedPresetPrefix: 'encounters-forced-preset-',
    ForcedClear: 'encounters-forced-clear',
    PublicOddsInput: 'encounters-public-odds',
    PrivateOddsInput: 'encounters-private-odds',
    AutoAdvanceClockInput: 'encounters-auto-advance-clock',
    TableSection: 'encounters-table-section',
    TableSectionKey: 'encounter-table',
    TableCellPrefix: 'encounters-table-',
    TableReset: 'encounters-table-reset',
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
    GenerateNpcsToggle: 'encounters-generate-npcs-toggle',
    GenerateNpcsForm: 'encounters-generate-npcs-form',
    GenerateNpcsPrompt: 'encounters-generate-npcs-prompt',
    GenerateNpcsModel: 'encounters-generate-npcs-model',
    GenerateNpcsCancel: 'encounters-generate-npcs-cancel',
    GenerateNpcsSubmit: 'encounters-generate-npcs-submit',
    PreviewNpcCardPrefix: 'encounters-preview-npc-',
    PreviewNpcFieldPrefix: 'encounters-preview-npc-field-',
    PreviewNpcDiscardPrefix: 'encounters-preview-npc-discard-',
    PreviewNpcsCancel: 'encounters-preview-npcs-cancel',
    PreviewNpcsAdd: 'encounters-preview-npcs-add',
    EditNpcFormPrefix: 'encounter-npc-edit-form-',
    EditNpcPrefix: 'encounter-npc-edit-field-',
    ActiveCardPrefix: 'encounter-npc-card-',
    RemoteCardPrefix: 'encounter-npc-remote-card-',
    PastCardPrefix: 'encounter-npc-past-card-',
    EditNpcBtnPrefix: 'encounter-npc-edit-',
    MoveRemoteNpcBtnPrefix: 'encounter-npc-remote-',
    EnterSceneNpcBtnPrefix: 'encounter-npc-enter-',
    ConnectRemoteNpcBtnPrefix: 'encounter-npc-connect-remote-',
    LeaveNpcBtnPrefix: 'encounter-npc-leave-',
    ReenterNpcBtnPrefix: 'encounter-npc-reenter-',
    DeleteNpcBtnPrefix: 'encounter-npc-delete-',
    ActiveLoadMore: 'encounters-active-more',
    RemoteLoadMore: 'encounters-remote-more',
    PastDetails: 'encounters-past-details',
    PastLoadMore: 'encounters-past-more',
  });

  static #Css = Object.freeze({
    Wrapper: 'encounters-tab',
    Section: 'inspector-section',
    Header: 'section-header',
    HeaderActions: 'header-actions',
    Title: 'section-title',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    CheckboxRow: 'checkbox-row',
    GridTwo: 'form-grid-two',
    PresetRow: 'preset-chip-row',
    PresetChip: 'preset-chip',
    PresetChipActive: 'preset-chip is-active',
    WeightedGroup: 'weighted-group',
    WeightedRow: 'weighted-row',
    WeightInput: 'field-control weighted-weight-input',
    FormBox: 'lorebook-form',
    GeneratorPanel: 'generator-panel',
    PreviewList: 'generator-preview-list',
    PreviewCard: 'generator-preview-card',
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
    DeriveConfig: 'onDeriveConfig',
    GenerateNpcs: 'onGenerateNpcs',
  });

  static #Text = Object.freeze({
    ConfigTitle: 'Demographics, Forced Relation & Odds',
    FlashbackPausedHint: 'Present-day encounter odds and rolls are paused during a flashback and resume when it ends.',
    DeriveFromRegion: 'Derive from Region Prompt',
    RegionPromptLabel: 'Region prompt',
    RegionPromptPlaceholder: 'Describe demographics, customs, hostility/warmth, and group sizes',
    ModelOverrideLabel: 'Model override (optional)',
    ModelOverridePlaceholder: 'Default: Director model',
    Derive: 'Derive',
    Deriving: 'Deriving...',
    DerivePreviewTitle: 'Derived Encounter Config Preview',
    Apply: 'Apply',
    Applying: 'Applying...',
    RollGenerateNpcs: 'Roll & Generate NPC(s)',
    CustomPromptLabel: 'Custom prompt (optional)',
    CustomPromptPlaceholder: 'Leave blank to roll from Demographics & Odds weights',
    RollAndGenerate: 'Roll & Generate',
    Generating: 'Generating...',
    NpcPreviewTitle: 'Generated Encounter NPC Preview',
    Discard: 'Discard',
    AddToScene: 'Add to Scene',
    Adding: 'Adding...',
    GroupSizePrefix: 'Group size: ',
    ForcedRelationPrefix: 'Forced relation: ',
    RegionNotesPrefix: 'Region notes: ',
    NoneLabel: '(none)',
    ForcedRelationLabel: 'Forced encounter relation',
    ForcedRelationPlaceholder: 'Optional baseline attitude for new encounters',
    Clear: 'Clear',
    PublicOddsLabel: 'Public odds (1 in N, 0 = off)',
    PrivateOddsLabel: 'Private odds (1 in N, 0 = off)',
    AutoAdvanceClockLabel: 'Auto-advance clock',
    TableSectionTitle: 'Encounter odds table (16 cells)',
    TableHint: '0 = never (1 in N chance when busy level & setting are set)',
    ResetTableToDefaults: 'Reset table to defaults',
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
    RemoteTitle: 'Remote Encounter NPCs',
    EmptyRemoteNpcs: 'No remote encounter NPCs connected.',
    PastTitle: 'Past / Left NPCs',
    EmptyPastNpcs: 'No past encounter NPCs.',
    UnnamedNpc: '(Unnamed NPC)',
    MergedIntoPrefix: 'Merged into ',
    LockedBadge: 'LOCKED',
    UnspecifiedTraits: 'Unspecified traits',
    AppearancePrefix: 'Appearance: ',
    RolePrefix: 'Role: ',
    DemeanorPrefix: 'Demeanor: ',
    StatusPrefix: 'Status: ',
    MannerPrefix: 'Manner: ',
    WantsPrefix: 'Wants: ',
    LimitPrefix: 'Limit: ',
    Edit: 'Edit',
    MoveToRemote: 'Move to Remote',
    EnterScene: 'Enter Scene',
    ConnectRemote: 'Connect Remote',
    MarkLeft: 'Mark Left',
    ReenterScene: 'Re-enter Scene',
    Updating: 'Updating...',
    Delete: 'Delete',
    LoadMore: 'Load more',
    Loading: 'Loading...',
    HandleLabel: 'Handle (optional)',
    HandlePlaceholder: 'auto-generated if blank',
    PresenceLabel: 'Presence',
    NameLabel: 'Name',
    SpeciesLabel: 'Species',
    GenderLabel: 'Gender',
    AgeLabel: 'Age',
    AppearanceLabel: 'Appearance',
    RoleLabel: 'Role',
    DemeanorLabel: 'Demeanor',
    StatusLabel: 'Status',
    MannerLabel: 'Manner',
    WantsLabel: 'Wants',
    LimitLabel: 'Limit',
  });

  static #Errors = Object.freeze({
    Options: 'EncountersTab options must be a plain object.',
    DocumentRef: 'documentRef must be an object or null.',
    Callbacks: 'callbacks must be an object.',
    RequestRender: 'requestRender must be a function.',
    PublicOddsInvalid: 'Public encounter odds must be a non-negative integer.',
    PrivateOddsInvalid: 'Private encounter odds must be a non-negative integer.',
    EncounterTableInvalid: `Encounter odds table cells must be integers from ${EncountersTab.#MinOdds} to ${EncountersTab.#MaxTableOdds}.`,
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
    For: 'for',
  });

  static #Event = Object.freeze({
    Input: 'input',
    Change: 'change',
    Submit: 'submit',
    Click: 'click',
    Toggle: 'toggle',
  });

  static #DomTag = Object.freeze({
    Div: 'div',
    Section: 'section',
    HeadingThree: 'h3',
    Label: 'label',
    Input: 'input',
    Select: 'select',
    Option: 'option',
    Span: 'span',
    Paragraph: 'p',
    Checkbox: 'checkbox',
    Hyphen: '-',
  });

  static #PresenceOptions = Object.freeze([
    Object.freeze({ value: EncountersTab.Presence.Active, label: 'In scene' }),
    Object.freeze({ value: EncountersTab.Presence.Remote, label: 'Remote' }),
  ]);

  static #FieldKey = Object.freeze({
    Handle: 'handle',
    Presence: 'presence',
    Name: 'name',
    Species: 'species',
    Gender: 'gender',
    Age: 'age',
    Appearance: 'appearance',
    Role: 'role',
    Demeanor: 'demeanor',
    Status: 'status',
    Manner: 'manner',
    Wants: 'wants',
    Limit: 'limit',
  });

  static #OptionalNpcFormFields = Object.freeze([
    Object.freeze([EncountersTab.#FieldKey.Species, EncountersTab.#Text.SpeciesLabel]),
    Object.freeze([EncountersTab.#FieldKey.Gender, EncountersTab.#Text.GenderLabel]),
    Object.freeze([EncountersTab.#FieldKey.Age, EncountersTab.#Text.AgeLabel]),
    Object.freeze([EncountersTab.#FieldKey.Role, EncountersTab.#Text.RoleLabel]),
    Object.freeze([EncountersTab.#FieldKey.Demeanor, EncountersTab.#Text.DemeanorLabel]),
  ]);

  static #PersonalityFormFields = Object.freeze([
    Object.freeze([EncountersTab.#FieldKey.Manner, EncountersTab.#Text.MannerLabel]),
    Object.freeze([EncountersTab.#FieldKey.Wants, EncountersTab.#Text.WantsLabel]),
    Object.freeze([EncountersTab.#FieldKey.Limit, EncountersTab.#Text.LimitLabel]),
  ]);

  static #PersonalityDisplayFields = Object.freeze([
    Object.freeze([EncountersTab.#FieldKey.Manner, EncountersTab.#Text.MannerPrefix]),
    Object.freeze([EncountersTab.#FieldKey.Wants, EncountersTab.#Text.WantsPrefix]),
    Object.freeze([EncountersTab.#FieldKey.Limit, EncountersTab.#Text.LimitPrefix]),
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
    Object.freeze([EncountersTab.#FieldKey.Manner, EncountersTab.#MaxNpcPersonalityLength]),
    Object.freeze([EncountersTab.#FieldKey.Wants, EncountersTab.#MaxNpcPersonalityLength]),
    Object.freeze([EncountersTab.#FieldKey.Limit, EncountersTab.#MaxNpcPersonalityLength]),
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
  #successAutoDismissMs;
  #configSuccessCancel = null;
  #campaign = null;
  #campaignVersion = 0;
  #openKeys = new Set();
  #configDraft = EncountersTab.#draftFromCampaign(null);
  #configSaving = false;
  #configError = EncountersTab.#Empty;
  #configSuccess = EncountersTab.#Empty;
  #activeNpcs = { ...EncountersTab.#EmptyPage };
  #remoteNpcs = { ...EncountersTab.#EmptyPage };
  #pastNpcs = { ...EncountersTab.#EmptyPage };
  #pastExpanded = false;
  #npcsError = EncountersTab.#Empty;
  #busyNpcId = null;
  #busyTargetPresence = null;
  #addOpen = false;
  #addDraft = EncountersTab.#emptyNpcDraft(true);
  #addSaving = false;
  #addError = EncountersTab.#Empty;
  #editingNpcId = null;
  #editDraft = EncountersTab.#emptyNpcDraft(false);
  #editSaving = false;
  #editError = EncountersTab.#Empty;
  #deriveOpen = false;
  #deriveDraft = EncountersTab.#emptyPromptDraft();
  #deriving = false;
  #deriveApplying = false;
  #deriveError = EncountersTab.#Empty;
  #derivedPreview = null;
  #npcGenOpen = false;
  #npcGenDraft = EncountersTab.#emptyPromptDraft();
  #npcGenerating = false;
  #npcPreviewSaving = false;
  #npcGenError = EncountersTab.#Empty;
  #npcPreviewList = [];
  #characters = [];

  /**
   * @param {{mergedIntoCharacterId?: string | null}} npc
   * @returns {boolean}
   */
  static isMerged(npc) {
    return typeof npc.mergedIntoCharacterId === typeof EncountersTab.#Empty &&
      npc.mergedIntoCharacterId !== EncountersTab.#Empty;
  }

  /**
   * @param {{mergedIntoCharacterId?: string | null}} npc
   * @param {ReadonlyArray<{id: string, name: string}>} characters
   * @returns {string | null}
   */
  static mergedLabel(npc, characters) {
    if (!EncountersTab.isMerged(npc)) {
      return null;
    }
    const character = characters.find((candidate) => candidate.id === npc.mergedIntoCharacterId);
    return character === undefined ? null : `${EncountersTab.#Text.MergedIntoPrefix}${character.name}`;
  }

  /**
   * @returns {{prompt: string, modelOverride: string}}
   */
  static #emptyPromptDraft() {
    return {
      prompt: EncountersTab.#Empty,
      modelOverride: EncountersTab.#Empty,
    };
  }

  /**
   * @param {object | null} [rawTable]
   * @returns {Record<string, Record<string, Record<string, string>>>}
   */
  static #tableDraftFromSource(rawTable = null) {
    const result = {};
    for (const busyDef of EncountersTab.#BusyLevels) {
      result[busyDef.key] = {
        [EncountersTab.#SettingKey.Indoors]: {},
        [EncountersTab.#SettingKey.Outdoors]: {},
      };
      for (const cellDef of EncountersTab.#TableCells) {
        const rawCell = rawTable?.[busyDef.key]?.[cellDef.settingKey]?.[cellDef.daylightKey];
        const fallbackValue = EncountersTab.#DefaultEncounterTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey];
        let textValue = String(fallbackValue);
        if (typeof rawCell === 'string') {
          textValue = rawCell;
        } else if (typeof rawCell === 'number' && Number.isInteger(rawCell)) {
          textValue = String(rawCell);
        }
        result[busyDef.key][cellDef.settingKey][cellDef.daylightKey] = textValue;
      }
    }
    return result;
  }

  /**
   * @param {object | null} rawTable
   * @returns {{ok: boolean, table?: Record<string, Record<string, Record<string, number>>>}}
   */
  static #parseEncounterTable(rawTable) {
    if (rawTable === null || typeof rawTable !== 'object' || Array.isArray(rawTable)) {
      return { ok: false };
    }
    const parsedTable = {};
    for (const busyDef of EncountersTab.#BusyLevels) {
      const busySource = rawTable[busyDef.key];
      if (busySource === null || typeof busySource !== 'object' || Array.isArray(busySource)) {
        return { ok: false };
      }
      parsedTable[busyDef.key] = {
        [EncountersTab.#SettingKey.Indoors]: {},
        [EncountersTab.#SettingKey.Outdoors]: {},
      };
      for (const cellDef of EncountersTab.#TableCells) {
        const rawCell = busySource[cellDef.settingKey]?.[cellDef.daylightKey];
        let parsedCell = null;
        if (typeof rawCell === 'number') {
          parsedCell = rawCell;
        } else if (typeof rawCell === 'string') {
          const trimmedCell = rawCell.trim();
          if (EncountersTab.#DigitsPattern.test(trimmedCell)) {
            parsedCell = Number.parseInt(trimmedCell, EncountersTab.#DecimalRadix);
          }
        }
        if (
          parsedCell === null ||
          !Number.isInteger(parsedCell) ||
          parsedCell < EncountersTab.#MinOdds ||
          parsedCell > EncountersTab.#MaxTableOdds
        ) {
          return { ok: false };
        }
        parsedTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey] = parsedCell;
      }
    }
    return { ok: true, table: parsedTable };
  }

  /**
   * @param {object | null} config
   * @param {string} publicOdds
   * @param {string} privateOdds
   * @param {boolean} autoAdvanceClock
   * @returns {{forcedRelation: string, publicOdds: string, privateOdds: string, autoAdvanceClock: boolean, groupSizeMin: string, groupSizeMax: string, regionNotes: string, encounterTable: Record<string, Record<string, Record<string, string>>>, species: Array<{label: string, weight: string}>, genders: Array<{label: string, weight: string}>, ageBrackets: Array<{label: string, weight: string}>, stances: Array<{label: string, weight: string}>}}
   */
  static #draftFromConfig(config, publicOdds, privateOdds, autoAdvanceClock) {
    const draft = {
      forcedRelation: typeof config?.forcedRelation === 'string' ? config.forcedRelation : EncountersTab.#Empty,
      publicOdds,
      privateOdds,
      autoAdvanceClock,
      groupSizeMin: String(config?.groupSizeMin ?? EncountersTab.#DefaultGroupSizeMin),
      groupSizeMax: String(config?.groupSizeMax ?? EncountersTab.#DefaultGroupSizeMax),
      regionNotes: typeof config?.regionNotes === 'string' ? config.regionNotes : EncountersTab.#Empty,
      encounterTable: EncountersTab.#tableDraftFromSource(config?.encounterTable ?? null),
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
   * @param {object | null} campaign
   * @returns {{forcedRelation: string, publicOdds: string, privateOdds: string, autoAdvanceClock: boolean, groupSizeMin: string, groupSizeMax: string, regionNotes: string, encounterTable: Record<string, Record<string, Record<string, string>>>, species: Array<{label: string, weight: string}>, genders: Array<{label: string, weight: string}>, ageBrackets: Array<{label: string, weight: string}>, stances: Array<{label: string, weight: string}>}}
   */
  static #draftFromCampaign(campaign) {
    const autoAdvanceClock = campaign === null
      ? true
      : (typeof campaign.autoAdvanceClock === 'boolean'
          ? campaign.autoAdvanceClock
          : campaign.timeRollOdds !== EncountersTab.#MinOdds);
    return EncountersTab.#draftFromConfig(
      campaign?.encounterConfig ?? null,
      String(campaign?.encounterPublicOdds ?? EncountersTab.#DefaultPublicOdds),
      String(campaign?.encounterPrivateOdds ?? EncountersTab.#DefaultPrivateOdds),
      autoAdvanceClock,
    );
  }

  /**
   * @param {object} npc
   * @returns {string}
   */
  static presenceOf(npc) {
    if (
      npc.presence === EncountersTab.Presence.Active ||
      npc.presence === EncountersTab.Presence.Remote ||
      npc.presence === EncountersTab.Presence.Departed
    ) {
      return npc.presence;
    }
    return npc.active === true ? EncountersTab.Presence.Active : EncountersTab.Presence.Departed;
  }

  /**
   * @param {{items: Array<object>}} currentPage
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} incomingPage
   * @param {boolean} append
   * @returns {{items: Array<object>, total: number, nextCursor: string | null, loaded: boolean, loading: boolean, loadingMore: boolean}}
   */
  static #mergeNpcPage(currentPage, incomingPage, append) {
    const incoming = Array.isArray(incomingPage.items) ? incomingPage.items : [];
    const items = append ? [...currentPage.items, ...incoming] : [...incoming];
    return {
      items,
      total: Number.isInteger(incomingPage.total) ? incomingPage.total : items.length,
      nextCursor: incomingPage.nextCursor,
      loaded: true,
      loading: false,
      loadingMore: false,
    };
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
      manner: EncountersTab.#Empty,
      wants: EncountersTab.#Empty,
      limit: EncountersTab.#Empty,
    };
    if (includeHandle) {
      draft.handle = EncountersTab.#Empty;
      draft.presence = EncountersTab.Presence.Active;
    }
    return draft;
  }

  /**
   * @param {{documentRef: Document | null, callbacks: Record<string, Function>, requestRender: (focusId?: string) => void, successAutoDismissMs?: number}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(EncountersTab.#Errors.Options);
    }
    const {
      documentRef,
      callbacks,
      requestRender,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
    } = options;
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
    this.#successAutoDismissMs = successAutoDismissMs;
  }

  /**
   * @returns {void}
   */
  destroy() {
    if (this.#configSuccessCancel !== null) {
      this.#configSuccessCancel();
      this.#configSuccessCancel = null;
    }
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
      this.#openKeys.clear();
      this.#configSaving = false;
      this.#configError = EncountersTab.#Empty;
      this.#setConfigSuccess(EncountersTab.#Empty);
      this.#activeNpcs = { ...EncountersTab.#EmptyPage };
      this.#remoteNpcs = { ...EncountersTab.#EmptyPage };
      this.#pastNpcs = { ...EncountersTab.#EmptyPage };
      this.#pastExpanded = false;
      this.#npcsError = EncountersTab.#Empty;
      this.#busyNpcId = null;
      this.#busyTargetPresence = null;
      this.#addOpen = false;
      this.#addDraft = EncountersTab.#emptyNpcDraft(true);
      this.#addSaving = false;
      this.#addError = EncountersTab.#Empty;
      this.#editingNpcId = null;
      this.#editDraft = EncountersTab.#emptyNpcDraft(false);
      this.#editSaving = false;
      this.#editError = EncountersTab.#Empty;
      this.#deriveOpen = false;
      this.#deriveDraft = EncountersTab.#emptyPromptDraft();
      this.#deriving = false;
      this.#deriveApplying = false;
      this.#deriveError = EncountersTab.#Empty;
      this.#derivedPreview = null;
      this.#npcGenOpen = false;
      this.#npcGenDraft = EncountersTab.#emptyPromptDraft();
      this.#npcGenerating = false;
      this.#npcPreviewSaving = false;
      this.#npcGenError = EncountersTab.#Empty;
      this.#npcPreviewList = [];
    }
    if (resetDraft || previousId !== nextId) {
      this.#configDraft = EncountersTab.#draftFromCampaign(campaign);
      this.#configError = EncountersTab.#Empty;
      this.#setConfigSuccess(EncountersTab.#Empty);
    }
    if (campaign?.sceneState?.flashback !== null && campaign?.sceneState?.flashback !== undefined) {
      this.#deriveOpen = false;
      this.#derivedPreview = null;
      this.#deriveError = EncountersTab.#Empty;
    }
    this.#requestRender();
  }

  /**
   * @param {ReadonlyArray<{id: string, name: string}>} characters
   * @returns {void}
   */
  setCharacters(characters) {
    this.#characters = characters;
  }

  /**
   * @param {{activePage?: {items: Array<object>, total: number, nextCursor: string | null} | null, remotePage?: {items: Array<object>, total: number, nextCursor: string | null} | null, pastPage?: {items: Array<object>, total: number, nextCursor: string | null} | null, appendActive?: boolean, appendRemote?: boolean, appendPast?: boolean}} [options]
   * @returns {void}
   */
  setNpcsPages({
    activePage = null,
    remotePage = null,
    pastPage = null,
    appendActive = false,
    appendRemote = false,
    appendPast = false,
  } = {}) {
    if (activePage !== null) {
      this.#activeNpcs = EncountersTab.#mergeNpcPage(this.#activeNpcs, activePage, appendActive);
    }
    if (remotePage !== null) {
      this.#remoteNpcs = EncountersTab.#mergeNpcPage(this.#remoteNpcs, remotePage, appendRemote);
    }
    if (pastPage !== null) {
      this.#pastNpcs = EncountersTab.#mergeNpcPage(this.#pastNpcs, pastPage, appendPast);
    }
    this.#npcsError = EncountersTab.#Empty;
    const stillVisible =
      this.#activeNpcs.items.some((npc) => npc.id === this.#editingNpcId) ||
      this.#remoteNpcs.items.some((npc) => npc.id === this.#editingNpcId);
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
    const activeItems = [];
    const remoteItems = [];
    const pastItems = [];
    for (const npc of npcs) {
      if (npc === null || typeof npc !== 'object') {
        continue;
      }
      const npcPresence = EncountersTab.presenceOf(npc);
      if (npcPresence === EncountersTab.Presence.Active) {
        activeItems.push(npc);
      } else if (npcPresence === EncountersTab.Presence.Remote) {
        remoteItems.push(npc);
      } else {
        pastItems.push(npc);
      }
    }
    this.setNpcsPages({
      activePage: { items: activeItems, total: activeItems.length, nextCursor: null },
      remotePage: { items: remoteItems, total: remoteItems.length, nextCursor: null },
      pastPage: { items: pastItems, total: pastItems.length, nextCursor: null },
    });
  }

  /**
   * @param {{active?: boolean | null, remote?: boolean | null, past?: boolean | null}} [options]
   * @returns {void}
   */
  setLoading({ active = null, remote = null, past = null } = {}) {
    if (typeof active === 'boolean') {
      this.#activeNpcs = { ...this.#activeNpcs, loading: active };
    }
    if (typeof remote === 'boolean') {
      this.#remoteNpcs = { ...this.#remoteNpcs, loading: remote };
    }
    if (typeof past === 'boolean') {
      this.#pastNpcs = { ...this.#pastNpcs, loading: past };
    }
    if (active === true || remote === true || past === true) {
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
    this.#remoteNpcs = { ...this.#remoteNpcs, loading: false, loadingMore: false };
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

    const configSection = this.#documentRef.createElement('section');
    configSection.className = EncountersTab.#Css.Section;

    const configHeader = this.#documentRef.createElement('div');
    configHeader.className = EncountersTab.#Css.Header;
    const configTitle = this.#documentRef.createElement('h3');
    configTitle.className = EncountersTab.#Css.Title;
    configTitle.textContent = EncountersTab.#Text.ConfigTitle;
    configHeader.append(configTitle);
    const isSoloCampaign = this.#campaign?.campaignType === EncountersTab.#SoloCampaignType;
    const inFlashback = this.#campaign?.sceneState?.flashback !== null &&
      this.#campaign?.sceneState?.flashback !== undefined;
    const configDisabled = this.#configSaving || inFlashback;
    const canDerive = isSoloCampaign && typeof this.#callbacks[EncountersTab.#Callback.DeriveConfig] === 'function';
    if (canDerive && !this.#deriveOpen) {
      configHeader.append(
        this.#buildButton(EncountersTab.#Text.DeriveFromRegion, {
          id: EncountersTab.#Ids.DeriveToggle,
          variant: EncountersTab.#Variant.Secondary,
          compact: true,
          disabled: this.#deriving || this.#deriveApplying || configDisabled,
          onClick: () => {
            if (inFlashback) {
              return;
            }
            this.#deriveOpen = true;
            this.#deriveError = EncountersTab.#Empty;
            this.#requestRender(EncountersTab.#Ids.DerivePrompt);
          },
        }),
      );
    }
    configSection.append(configHeader);
    if (inFlashback) {
      configSection.append(this.#buildMeta(EncountersTab.#Text.FlashbackPausedHint));
    }

    if (!inFlashback && canDerive && (this.#deriveOpen || this.#derivedPreview !== null)) {
      const panel = this.#documentRef.createElement('div');
      panel.className = EncountersTab.#Css.GeneratorPanel;
      const isBusy = this.#deriving || this.#deriveApplying;

      if (this.#deriveOpen) {
        panel.append(
          this.#buildGeneratorPromptForm({
            formId: EncountersTab.#Ids.DeriveForm,
            promptId: EncountersTab.#Ids.DerivePrompt,
            promptLabel: EncountersTab.#Text.RegionPromptLabel,
            promptPlaceholder: EncountersTab.#Text.RegionPromptPlaceholder,
            modelId: EncountersTab.#Ids.DeriveModel,
            draft: this.#deriveDraft,
            busy: isBusy,
            generating: this.#deriving,
            error: this.#deriveError,
            onDismissError: () => {
              this.#deriveError = EncountersTab.#Empty;
              this.#requestRender();
            },
            cancelId: EncountersTab.#Ids.DeriveCancel,
            submitId: EncountersTab.#Ids.DeriveSubmit,
            submitLabel: EncountersTab.#Text.Derive,
            busyLabel: EncountersTab.#Text.Deriving,
            onCancel: () => {
              this.#deriveOpen = false;
              this.#deriveError = EncountersTab.#Empty;
              this.#requestRender(EncountersTab.#Ids.DeriveToggle);
            },
            onSubmit: async () => {
              if (isBusy) {
                return;
              }
              const version = this.#campaignVersion;
              this.#deriving = true;
              this.#deriveError = EncountersTab.#Empty;
              this.#requestRender(EncountersTab.#Ids.DeriveSubmit);
              try {
                const trimmedModel = this.#deriveDraft.modelOverride.trim();
                const derived = await this.#callbacks[EncountersTab.#Callback.DeriveConfig]({
                  regionPrompt: this.#deriveDraft.prompt.trim(),
                  modelOverride: trimmedModel.length > 0 ? trimmedModel : null,
                });
                if (version !== this.#campaignVersion) {
                  return;
                }
                this.#derivedPreview = derived;
              } catch (deriveError) {
                if (version !== this.#campaignVersion) {
                  return;
                }
                this.#deriveError = ErrorText.of(deriveError);
              } finally {
                if (version === this.#campaignVersion) {
                  this.#deriving = false;
                  this.#requestRender();
                }
              }
            },
          }),
        );
      }

      if (this.#derivedPreview !== null) {
        if (!this.#deriveOpen && this.#deriveError.length > EncountersTab.#MinOdds) {
          panel.append(
            this.#buildAlert(this.#deriveError, EncountersTab.#Css.AlertDanger, true, () => {
              this.#deriveError = EncountersTab.#Empty;
              this.#requestRender();
            }),
          );
        }
        const previewCard = this.#documentRef.createElement('div');
        previewCard.id = EncountersTab.#Ids.DerivePreview;
        previewCard.className = EncountersTab.#Css.PreviewCard;

        const previewTitle = this.#documentRef.createElement('div');
        previewTitle.className = EncountersTab.#Css.CardTitle;
        previewTitle.textContent = EncountersTab.#Text.DerivePreviewTitle;
        previewCard.append(previewTitle);

        const forcedText = typeof this.#derivedPreview.forcedRelation === 'string' && this.#derivedPreview.forcedRelation.length > 0
          ? this.#derivedPreview.forcedRelation
          : EncountersTab.#Text.NoneLabel;
        previewCard.append(this.#buildMeta(`${EncountersTab.#Text.ForcedRelationPrefix}${forcedText}`));
        previewCard.append(
          this.#buildMeta(
            `${EncountersTab.#Text.GroupSizePrefix}${this.#derivedPreview.groupSizeMin}-${this.#derivedPreview.groupSizeMax}`,
          ),
        );

        for (const group of EncountersTab.#WeightedGroups) {
          const rows = Array.isArray(this.#derivedPreview[group.key]) ? this.#derivedPreview[group.key] : [];
          const formatted = rows.length > 0
            ? rows.map((row) => `${row.label} (${row.weight})`).join(EncountersTab.#CommaSpace)
            : EncountersTab.#Text.NoneLabel;
          previewCard.append(this.#buildMeta(`${group.label}: ${formatted}`));
        }

        if (typeof this.#derivedPreview.regionNotes === 'string' && this.#derivedPreview.regionNotes.length > 0) {
          previewCard.append(this.#buildMeta(`${EncountersTab.#Text.RegionNotesPrefix}${this.#derivedPreview.regionNotes}`));
        }

        const previewActions = this.#documentRef.createElement('div');
        previewActions.className = EncountersTab.#Css.Actions;
        previewActions.append(
          this.#buildButton(EncountersTab.#Text.Cancel, {
            id: EncountersTab.#Ids.DerivePreviewCancel,
            variant: EncountersTab.#Variant.Secondary,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              this.#derivedPreview = null;
              this.#deriveError = EncountersTab.#Empty;
              this.#requestRender();
            },
          }),
          this.#buildButton(EncountersTab.#Text.Apply, {
            id: EncountersTab.#Ids.DerivePreviewApply,
            variant: EncountersTab.#Variant.Primary,
            compact: true,
            busy: this.#deriveApplying,
            busyLabel: EncountersTab.#Text.Applying,
            disabled: isBusy && !this.#deriveApplying,
            onClick: async () => {
              if (isBusy || this.#derivedPreview === null) {
                return;
              }
              const publicOdds = this.#parseValidOdds(
                this.#configDraft.publicOdds,
                this.#campaign?.encounterPublicOdds ?? EncountersTab.#DefaultPublicOdds,
              );
              const privateOdds = this.#parseValidOdds(
                this.#configDraft.privateOdds,
                this.#campaign?.encounterPrivateOdds ?? EncountersTab.#DefaultPrivateOdds,
              );
              const autoAdvanceClock = this.#configDraft.autoAdvanceClock;
              const derivedTableCheck = EncountersTab.#parseEncounterTable(this.#derivedPreview.encounterTable);
              const draftTableCheck = EncountersTab.#parseEncounterTable(this.#configDraft.encounterTable);
              const preservedTable = derivedTableCheck.ok
                ? derivedTableCheck.table
                : (draftTableCheck.ok
                    ? draftTableCheck.table
                    : EncountersTab.#parseEncounterTable(EncountersTab.#DefaultEncounterTable).table);

              const appliedConfig = {
                ...this.#derivedPreview,
                encounterTable: preservedTable,
              };
              const version = this.#campaignVersion;
              this.#deriveApplying = true;
              this.#deriveError = EncountersTab.#Empty;
              this.#requestRender(EncountersTab.#Ids.DerivePreviewApply);
              try {
                await this.#callbacks[EncountersTab.#Callback.SaveConfig]({
                  encounterPublicOdds: publicOdds,
                  encounterPrivateOdds: privateOdds,
                  autoAdvanceClock,
                  encounterConfig: appliedConfig,
                });
                if (version !== this.#campaignVersion) {
                  return;
                }
                this.#configDraft = EncountersTab.#draftFromConfig(
                  appliedConfig,
                  String(publicOdds),
                  String(privateOdds),
                  autoAdvanceClock,
                );
                this.#derivedPreview = null;
                this.#deriveOpen = false;
                this.#setConfigSuccess(EncountersTab.#Text.ConfigSaved);
              } catch (applyError) {
                if (version !== this.#campaignVersion) {
                  return;
                }
                this.#deriveError = ErrorText.of(applyError);
              } finally {
                if (version === this.#campaignVersion) {
                  this.#deriveApplying = false;
                  this.#requestRender();
                }
              }
            },
          }),
        );
        previewCard.append(previewActions);
        panel.append(previewCard);
      }

      configSection.append(panel);
    }

    const configForm = this.#documentRef.createElement('form');
    configForm.id = EncountersTab.#Ids.ConfigForm;
    configForm.className = EncountersTab.#Css.WeightedGroup;
    configForm.noValidate = true;

    const forcedInput = this.#documentRef.createElement('input');
    forcedInput.id = EncountersTab.#Ids.ForcedRelationInput;
    forcedInput.type = 'text';
    forcedInput.className = EncountersTab.#Css.FieldControl;
    forcedInput.maxLength = EncountersTab.#MaxForcedRelationLength;
    forcedInput.placeholder = EncountersTab.#Text.ForcedRelationPlaceholder;
    forcedInput.value = this.#configDraft.forcedRelation;
    forcedInput.disabled = configDisabled;
    forcedInput.addEventListener(EncountersTab.#Event.Input, () => {
      this.#configDraft.forcedRelation = forcedInput.value;
      this.#setConfigSuccess(EncountersTab.#Empty);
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
      presetBtn.disabled = configDisabled;
      presetBtn.addEventListener(EncountersTab.#Event.Click, () => {
        this.#configDraft.forcedRelation = presetText;
        this.#setConfigSuccess(EncountersTab.#Empty);
        this.#requestRender(presetBtn.id);
      });
      presetRow.append(presetBtn);
    }
    const clearBtn = this.#documentRef.createElement('button');
    clearBtn.id = EncountersTab.#Ids.ForcedClear;
    clearBtn.type = 'button';
    clearBtn.className = EncountersTab.#Css.PresetChip;
    clearBtn.textContent = EncountersTab.#Text.Clear;
    clearBtn.disabled = configDisabled;
    clearBtn.addEventListener(EncountersTab.#Event.Click, () => {
      this.#configDraft.forcedRelation = EncountersTab.#Empty;
      this.#setConfigSuccess(EncountersTab.#Empty);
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
          min: EncountersTab.#MinOdds,
          disabled: configDisabled,
          onInput: (nextValue) => {
            this.#configDraft.publicOdds = nextValue;
            this.#setConfigSuccess(EncountersTab.#Empty);
          },
        }),
      ),
      this.#buildField(
        EncountersTab.#Text.PrivateOddsLabel,
        this.#buildNumberInput({
          id: EncountersTab.#Ids.PrivateOddsInput,
          value: this.#configDraft.privateOdds,
          min: EncountersTab.#MinOdds,
          disabled: configDisabled,
          onInput: (nextValue) => {
            this.#configDraft.privateOdds = nextValue;
            this.#setConfigSuccess(EncountersTab.#Empty);
          },
        }),
      ),
    );
    if (isSoloCampaign) {
      oddsGrid.append(
        this.#buildField(
          EncountersTab.#Text.GroupMinLabel,
          this.#buildNumberInput({
            id: EncountersTab.#Ids.GroupMinInput,
            value: this.#configDraft.groupSizeMin,
            min: EncountersTab.#MinGroupSize,
            max: EncountersTab.#MaxGroupSize,
            disabled: configDisabled,
            onInput: (nextValue) => {
              this.#configDraft.groupSizeMin = nextValue;
              this.#setConfigSuccess(EncountersTab.#Empty);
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
            disabled: configDisabled,
            onInput: (nextValue) => {
              this.#configDraft.groupSizeMax = nextValue;
              this.#setConfigSuccess(EncountersTab.#Empty);
            },
          }),
        ),
      );
    }
    configForm.append(oddsGrid);

    const autoAdvanceRow = this.#documentRef.createElement(EncountersTab.#DomTag.Label);
    autoAdvanceRow.className = EncountersTab.#Css.CheckboxRow;
    const autoAdvanceBox = this.#documentRef.createElement(EncountersTab.#DomTag.Input);
    autoAdvanceBox.id = EncountersTab.#Ids.AutoAdvanceClockInput;
    autoAdvanceBox.type = EncountersTab.#DomTag.Checkbox;
    autoAdvanceBox.checked = this.#configDraft.autoAdvanceClock;
    autoAdvanceBox.disabled = configDisabled;
    autoAdvanceBox.addEventListener(EncountersTab.#Event.Change, () => {
      this.#configDraft.autoAdvanceClock = autoAdvanceBox.checked;
      this.#setConfigSuccess(EncountersTab.#Empty);
    });
    const autoAdvanceText = this.#documentRef.createElement(EncountersTab.#DomTag.Span);
    autoAdvanceText.textContent = EncountersTab.#Text.AutoAdvanceClockLabel;
    autoAdvanceRow.append(autoAdvanceBox, autoAdvanceText);
    configForm.append(autoAdvanceRow);

    const tableSection = CollapsibleSection.build({
      documentRef: this.#documentRef,
      id: EncountersTab.#Ids.TableSection,
      key: EncountersTab.#Ids.TableSectionKey,
      title: EncountersTab.#Text.TableSectionTitle,
      openKeys: this.#openKeys,
    });
    const tableHint = this.#documentRef.createElement(EncountersTab.#DomTag.Paragraph);
    tableHint.className = EncountersTab.#Css.Hint;
    tableHint.textContent = EncountersTab.#Text.TableHint;
    tableSection.content.append(tableHint);

    for (const busyDef of EncountersTab.#BusyLevels) {
      const busyGroup = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
      busyGroup.className = EncountersTab.#Css.WeightedGroup;
      const busyHeading = this.#documentRef.createElement(EncountersTab.#DomTag.Span);
      busyHeading.className = EncountersTab.#Css.FieldLabel;
      busyHeading.textContent = busyDef.label;
      busyGroup.append(busyHeading);

      const cellGrid = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
      cellGrid.className = EncountersTab.#Css.GridTwo;
      for (const cellDef of EncountersTab.#TableCells) {
        cellGrid.append(
          this.#buildField(
            cellDef.label,
            this.#buildNumberInput({
              id: `${EncountersTab.#Ids.TableCellPrefix}${busyDef.key}${EncountersTab.#DomTag.Hyphen}${cellDef.settingKey}${EncountersTab.#DomTag.Hyphen}${cellDef.daylightKey}`,
              value: this.#configDraft.encounterTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey],
              min: EncountersTab.#MinOdds,
              max: EncountersTab.#MaxTableOdds,
              disabled: configDisabled,
              onInput: (nextValue) => {
                this.#configDraft.encounterTable[busyDef.key][cellDef.settingKey][cellDef.daylightKey] = nextValue;
                this.#setConfigSuccess(EncountersTab.#Empty);
              },
            }),
          ),
        );
      }
      busyGroup.append(cellGrid);
      tableSection.content.append(busyGroup);
    }

    const tableActions = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
    tableActions.className = EncountersTab.#Css.Actions;
    tableActions.append(
      this.#buildButton(EncountersTab.#Text.ResetTableToDefaults, {
        id: EncountersTab.#Ids.TableReset,
        variant: EncountersTab.#Variant.Secondary,
        compact: true,
        disabled: configDisabled,
        onClick: () => {
          this.#configDraft.encounterTable = EncountersTab.#tableDraftFromSource(null);
          this.#configError = EncountersTab.#Empty;
          this.#setConfigSuccess(EncountersTab.#Empty);
          this.#requestRender(EncountersTab.#Ids.TableReset);
        },
      }),
    );
    tableSection.content.append(tableActions);
    configForm.append(tableSection.details);

    if (isSoloCampaign) {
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
          disabled: configDisabled || this.#configDraft[group.key].length >= EncountersTab.#MaxWeightedEntries,
          onClick: () => {
            const nextIndex = this.#configDraft[group.key].length;
            this.#configDraft[group.key].push({
              label: EncountersTab.#Empty,
              weight: String(EncountersTab.#DefaultWeight),
            });
            this.#setConfigSuccess(EncountersTab.#Empty);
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
          labelInput.disabled = configDisabled;
          labelInput.addEventListener(EncountersTab.#Event.Input, () => {
            rowDraft.label = labelInput.value;
            this.#setConfigSuccess(EncountersTab.#Empty);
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
          weightInput.disabled = configDisabled;
          weightInput.addEventListener(EncountersTab.#Event.Input, () => {
            rowDraft.weight = weightInput.value;
            this.#setConfigSuccess(EncountersTab.#Empty);
          });

          const removeBtn = this.#buildButton(EncountersTab.#Text.Remove, {
            id: `${EncountersTab.#Ids.RowRemovePrefix}${group.key}-${rowIndex}`,
            variant: EncountersTab.#Variant.Ghost,
            compact: true,
            disabled: configDisabled,
            onClick: () => {
              this.#configDraft[group.key].splice(rowIndex, 1);
              this.#setConfigSuccess(EncountersTab.#Empty);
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
      regionArea.disabled = configDisabled;
      regionArea.addEventListener(EncountersTab.#Event.Input, () => {
        this.#configDraft.regionNotes = regionArea.value;
        this.#setConfigSuccess(EncountersTab.#Empty);
      });
      configForm.append(this.#buildField(EncountersTab.#Text.RegionNotesLabel, regionArea));
    }

    if (this.#configError.length > EncountersTab.#MinOdds) {
      configForm.append(
        this.#buildAlert(this.#configError, EncountersTab.#Css.AlertDanger, true, () => {
          this.#configError = EncountersTab.#Empty;
          this.#requestRender();
        }),
      );
    }
    if (this.#configSuccess.length > EncountersTab.#MinOdds) {
      configForm.append(
        this.#buildAlert(this.#configSuccess, EncountersTab.#Css.AlertSuccess, false, () => {
          this.#setConfigSuccess(EncountersTab.#Empty);
          this.#requestRender();
        }),
      );
    }

    const configActions = this.#documentRef.createElement('div');
    configActions.className = EncountersTab.#Css.Actions;
    configActions.append(
      this.#buildButton(EncountersTab.#Text.Cancel, {
        id: EncountersTab.#Ids.ConfigCancel,
        variant: EncountersTab.#Variant.Secondary,
        compact: true,
        disabled: configDisabled,
        onClick: () => {
          this.#configDraft = EncountersTab.#draftFromCampaign(this.#campaign);
          this.#configError = EncountersTab.#Empty;
          this.#setConfigSuccess(EncountersTab.#Empty);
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
        disabled: inFlashback,
      }),
    );
    configForm.append(configActions);

    configForm.addEventListener(EncountersTab.#Event.Submit, async (event) => {
      event.preventDefault();
      if (this.#configSaving || inFlashback) {
        return;
      }

      /**
       * @param {string} message
       * @returns {void}
       */
      const failConfig = (message) => {
        this.#configError = message;
        this.#setConfigSuccess(EncountersTab.#Empty);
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

      const publicOddsText = this.#configDraft.publicOdds.trim();
      const publicOdds = Number.parseInt(publicOddsText, 10);
      if (!EncountersTab.#DigitsPattern.test(publicOddsText) || !Number.isSafeInteger(publicOdds) || publicOdds < 0) {
        failConfig(EncountersTab.#Errors.PublicOddsInvalid);
        return;
      }

      const privateOddsText = this.#configDraft.privateOdds.trim();
      const privateOdds = Number.parseInt(privateOddsText, EncountersTab.#DecimalRadix);
      if (!EncountersTab.#DigitsPattern.test(privateOddsText) || !Number.isSafeInteger(privateOdds) || privateOdds < EncountersTab.#MinOdds) {
        failConfig(EncountersTab.#Errors.PrivateOddsInvalid);
        return;
      }

      const tableCheck = EncountersTab.#parseEncounterTable(this.#configDraft.encounterTable);
      if (!tableCheck.ok) {
        this.#openKeys.add(EncountersTab.#Ids.TableSectionKey);
        failConfig(EncountersTab.#Errors.EncounterTableInvalid);
        return;
      }

      const existingConfig = this.#campaign?.encounterConfig;
      let groupSizeMin = Number.isInteger(existingConfig?.groupSizeMin)
        ? existingConfig.groupSizeMin
        : EncountersTab.#DefaultGroupSizeMin;
      let groupSizeMax = Number.isInteger(existingConfig?.groupSizeMax)
        ? existingConfig.groupSizeMax
        : EncountersTab.#DefaultGroupSizeMax;
      let regionNotes = typeof existingConfig?.regionNotes === 'string'
        ? existingConfig.regionNotes
        : EncountersTab.#Empty;

      if (isSoloCampaign) {
        if (EncountersTab.#ForbiddenPattern.test(this.#configDraft.regionNotes)) {
          failConfig(EncountersTab.#Errors.RegionNotesForbidden);
          return;
        }
        regionNotes = this.#configDraft.regionNotes.trim();
        if (Array.from(regionNotes).length > EncountersTab.#MaxRegionNotesLength) {
          failConfig(EncountersTab.#Errors.RegionNotesLength);
          return;
        }

        const minText = this.#configDraft.groupSizeMin.trim();
        groupSizeMin = Number.parseInt(minText, 10);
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
        groupSizeMax = Number.parseInt(maxText, 10);
        if (
          !EncountersTab.#DigitsPattern.test(maxText) ||
          !Number.isSafeInteger(groupSizeMax) ||
          groupSizeMax < groupSizeMin ||
          groupSizeMax > EncountersTab.#MaxGroupSize
        ) {
          failConfig(EncountersTab.#Errors.GroupMaxInvalid);
          return;
        }
      }

      const encounterConfig = {
        groupSizeMin,
        groupSizeMax,
        regionNotes,
        forcedRelation,
        encounterTable: tableCheck.table,
      };
      for (const group of EncountersTab.#WeightedGroups) {
        if (!isSoloCampaign) {
          const existingGroup = Array.isArray(existingConfig?.[group.key]) ? existingConfig[group.key] : [];
          encounterConfig[group.key] = existingGroup.map((entry) => ({
            label: entry.label,
            weight: entry.weight,
          }));
          continue;
        }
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
      this.#setConfigSuccess(EncountersTab.#Empty);
      this.#requestRender();
      try {
        await this.#callbacks[EncountersTab.#Callback.SaveConfig]({
          encounterPublicOdds: publicOdds,
          encounterPrivateOdds: privateOdds,
          autoAdvanceClock: this.#configDraft.autoAdvanceClock,
          encounterConfig,
        });
        if (version !== this.#campaignVersion) {
          return;
        }
        this.#setConfigSuccess(EncountersTab.#Text.ConfigSaved);
      } catch (saveError) {
        if (version !== this.#campaignVersion) {
          return;
        }
        this.#configError = ErrorText.of(saveError);
      } finally {
        if (version === this.#campaignVersion) {
          this.#configSaving = false;
          this.#requestRender();
        }
      }
    });
    configSection.append(configForm);
    wrapper.append(configSection);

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
    const activeHeaderActions = this.#documentRef.createElement('div');
    activeHeaderActions.className = EncountersTab.#Css.HeaderActions;
    const canGenerateNpcs = typeof this.#callbacks[EncountersTab.#Callback.GenerateNpcs] === 'function';
    if (canGenerateNpcs && !this.#npcGenOpen) {
      activeHeaderActions.append(
        this.#buildButton(EncountersTab.#Text.RollGenerateNpcs, {
          id: EncountersTab.#Ids.GenerateNpcsToggle,
          variant: EncountersTab.#Variant.Secondary,
          compact: true,
          disabled: this.#busyNpcId !== null || this.#npcGenerating || this.#npcPreviewSaving,
          onClick: () => {
            this.#npcGenOpen = true;
            this.#npcGenError = EncountersTab.#Empty;
            this.#addOpen = false;
            this.#editingNpcId = null;
            this.#requestRender(EncountersTab.#Ids.GenerateNpcsPrompt);
          },
        }),
      );
    }
    if (!this.#addOpen) {
      activeHeaderActions.append(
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
            this.#npcGenOpen = false;
            this.#requestRender(`${EncountersTab.#Ids.AddNpcPrefix}${EncountersTab.#FieldKey.Name}`);
          },
        }),
      );
    }
    if (activeHeaderActions.children.length > 0) {
      activeHeader.append(activeHeaderActions);
    }
    activeSection.append(activeHeader);

    if (this.#npcsError.length > EncountersTab.#MinOdds) {
      activeSection.append(
        this.#buildAlert(this.#npcsError, EncountersTab.#Css.AlertDanger, true, () => {
          this.#npcsError = EncountersTab.#Empty;
          this.#requestRender();
        }),
      );
    }

    if (canGenerateNpcs && (this.#npcGenOpen || this.#npcPreviewList.length > 0)) {
      const panel = this.#documentRef.createElement('div');
      panel.className = EncountersTab.#Css.GeneratorPanel;
      const isBusy = this.#npcGenerating || this.#npcPreviewSaving;

      if (this.#npcGenOpen) {
        panel.append(
          this.#buildGeneratorPromptForm({
            formId: EncountersTab.#Ids.GenerateNpcsForm,
            promptId: EncountersTab.#Ids.GenerateNpcsPrompt,
            promptLabel: EncountersTab.#Text.CustomPromptLabel,
            promptPlaceholder: EncountersTab.#Text.CustomPromptPlaceholder,
            modelId: EncountersTab.#Ids.GenerateNpcsModel,
            draft: this.#npcGenDraft,
            busy: isBusy,
            generating: this.#npcGenerating,
            error: this.#npcGenError,
            onDismissError: () => {
              this.#npcGenError = EncountersTab.#Empty;
              this.#requestRender();
            },
            cancelId: EncountersTab.#Ids.GenerateNpcsCancel,
            submitId: EncountersTab.#Ids.GenerateNpcsSubmit,
            submitLabel: EncountersTab.#Text.RollAndGenerate,
            busyLabel: EncountersTab.#Text.Generating,
            onCancel: () => {
              this.#npcGenOpen = false;
              this.#npcGenError = EncountersTab.#Empty;
              this.#requestRender(EncountersTab.#Ids.GenerateNpcsToggle);
            },
            onSubmit: async () => {
              if (isBusy) {
                return;
              }
              const version = this.#campaignVersion;
              this.#npcGenerating = true;
              this.#npcGenError = EncountersTab.#Empty;
              this.#requestRender(EncountersTab.#Ids.GenerateNpcsSubmit);
              try {
                const trimmedModel = this.#npcGenDraft.modelOverride.trim();
                const generatedNpcs = await this.#callbacks[EncountersTab.#Callback.GenerateNpcs]({
                  customPrompt: this.#npcGenDraft.prompt.trim(),
                  modelOverride: trimmedModel.length > 0 ? trimmedModel : null,
                });
                if (version !== this.#campaignVersion) {
                  return;
                }
                this.#npcPreviewList = Array.isArray(generatedNpcs)
                  ? generatedNpcs.map((npc) => ({
                      handle: typeof npc.handle === 'string' ? npc.handle : EncountersTab.#Empty,
                      name: typeof npc.name === 'string' ? npc.name : EncountersTab.#Empty,
                      species: typeof npc.species === 'string' ? npc.species : EncountersTab.#Empty,
                      gender: typeof npc.gender === 'string' ? npc.gender : EncountersTab.#Empty,
                      age: typeof npc.age === 'string' ? npc.age : EncountersTab.#Empty,
                      appearance: typeof npc.appearance === 'string' ? npc.appearance : EncountersTab.#Empty,
                      role: typeof npc.role === 'string' ? npc.role : EncountersTab.#Empty,
                      demeanor: typeof npc.demeanor === 'string' ? npc.demeanor : EncountersTab.#Empty,
                      status: typeof npc.status === 'string' ? npc.status : EncountersTab.#Empty,
                      manner: typeof npc.manner === 'string' ? npc.manner : EncountersTab.#Empty,
                      wants: typeof npc.wants === 'string' ? npc.wants : EncountersTab.#Empty,
                      limit: typeof npc.limit === 'string' ? npc.limit : EncountersTab.#Empty,
                    }))
                  : [];
              } catch (genError) {
                if (version !== this.#campaignVersion) {
                  return;
                }
                this.#npcGenError = ErrorText.of(genError);
              } finally {
                if (version === this.#campaignVersion) {
                  this.#npcGenerating = false;
                  this.#requestRender();
                }
              }
            },
          }),
        );
      }

      if (this.#npcPreviewList.length > EncountersTab.#MinOdds) {
        if (!this.#npcGenOpen && this.#npcGenError.length > EncountersTab.#MinOdds) {
          panel.append(
            this.#buildAlert(this.#npcGenError, EncountersTab.#Css.AlertDanger, true, () => {
              this.#npcGenError = EncountersTab.#Empty;
              this.#requestRender();
            }),
          );
        }

        const previewHeader = this.#documentRef.createElement('div');
        previewHeader.className = EncountersTab.#Css.Header;
        const previewTitle = this.#documentRef.createElement('span');
        previewTitle.className = EncountersTab.#Css.FieldLabel;
        previewTitle.textContent = EncountersTab.#Format.countedTitle(
          EncountersTab.#Text.NpcPreviewTitle,
          this.#npcPreviewList.length,
        );
        previewHeader.append(previewTitle);
        panel.append(previewHeader);

        const previewList = this.#documentRef.createElement('div');
        previewList.className = EncountersTab.#Css.PreviewList;

        for (let npcIndex = 0; npcIndex < this.#npcPreviewList.length; npcIndex += 1) {
          const draft = this.#npcPreviewList[npcIndex];
          const card = this.#documentRef.createElement('div');
          card.id = `${EncountersTab.#Ids.PreviewNpcCardPrefix}${npcIndex}`;
          card.className = EncountersTab.#Css.PreviewCard;

          const cardHead = this.#documentRef.createElement('div');
          cardHead.className = EncountersTab.#Css.CardRow;
          cardHead.append(
            this.#buildBadge(
              draft.handle.length > 0 ? `@${draft.handle}` : EncountersTab.#Text.UnnamedNpc,
              EncountersTab.#Css.TagPill,
            ),
            this.#buildButton(EncountersTab.#Text.Discard, {
              id: `${EncountersTab.#Ids.PreviewNpcDiscardPrefix}${npcIndex}`,
              variant: EncountersTab.#Variant.Ghost,
              compact: true,
              disabled: isBusy,
              onClick: () => {
                this.#npcPreviewList.splice(npcIndex, 1);
                this.#npcGenError = EncountersTab.#Empty;
                this.#requestRender();
              },
            }),
          );
          card.append(cardHead);

          const fieldPrefix = `${EncountersTab.#Ids.PreviewNpcFieldPrefix}${npcIndex}-`;
          this.#appendNpcDraftFields(card, {
            fieldPrefix,
            includeHandle: false,
            draft,
            busy: isBusy,
          });

          previewList.append(card);
        }

        panel.append(previewList);

        const previewActions = this.#documentRef.createElement('div');
        previewActions.className = EncountersTab.#Css.Actions;
        previewActions.append(
          this.#buildButton(EncountersTab.#Text.Cancel, {
            id: EncountersTab.#Ids.PreviewNpcsCancel,
            variant: EncountersTab.#Variant.Secondary,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              this.#npcPreviewList = [];
              this.#npcGenError = EncountersTab.#Empty;
              this.#requestRender();
            },
          }),
          this.#buildButton(EncountersTab.#Text.AddToScene, {
            id: EncountersTab.#Ids.PreviewNpcsAdd,
            variant: EncountersTab.#Variant.Primary,
            compact: true,
            busy: this.#npcPreviewSaving,
            busyLabel: EncountersTab.#Text.Adding,
            disabled: isBusy && !this.#npcPreviewSaving,
            onClick: async () => {
              if (isBusy) {
                return;
              }
              const payloads = [];
              for (const draft of this.#npcPreviewList) {
                const validated = this.#validateNpcDraft(draft, { includeHandle: true });
                if (validated.error !== null) {
                  this.#npcGenError = validated.error;
                  this.#requestRender();
                  return;
                }
                payloads.push(validated.payload);
              }
              const version = this.#campaignVersion;
              this.#npcPreviewSaving = true;
              this.#npcGenError = EncountersTab.#Empty;
              this.#requestRender(EncountersTab.#Ids.PreviewNpcsAdd);
              try {
                for (const payload of payloads) {
                  await this.#callbacks[EncountersTab.#Callback.CreateNpc](payload);
                  if (version !== this.#campaignVersion) {
                    return;
                  }
                  this.#npcPreviewList.shift();
                }
                this.#npcGenOpen = false;
              } catch (createError) {
                if (version !== this.#campaignVersion) {
                  return;
                }
                this.#npcGenError = ErrorText.of(createError);
              } finally {
                if (version === this.#campaignVersion) {
                  this.#npcPreviewSaving = false;
                  this.#requestRender();
                }
              }
            },
          }),
        );
        panel.append(previewActions);
      }

      activeSection.append(panel);
    }

    if (this.#addOpen) {
      activeSection.append(
        this.#buildNpcForm({
          formId: EncountersTab.#Ids.AddNpcForm,
          formClass: EncountersTab.#Css.FormBox,
          fieldPrefix: EncountersTab.#Ids.AddNpcPrefix,
          includeHandle: true,
          includePresence: true,
          draft: this.#addDraft,
          busy: this.#addSaving,
          error: this.#addError,
          onDismissError: () => {
            this.#addError = EncountersTab.#Empty;
            this.#requestRender();
          },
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
            const validated = this.#validateNpcDraft(this.#addDraft, { includeHandle: true, includePresence: true });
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
              this.#addError = ErrorText.of(createError);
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
      const activeList = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
      activeList.className = EncountersTab.#Css.List;
      for (const npc of this.#activeNpcs.items) {
        activeList.append(this.#buildEditableNpcCard(npc, { isRemote: false }));
      }
      activeSection.append(activeList);
    }

    if (this.#activeNpcs.loaded) {
      activeSection.append(
        this.#buildNpcPager({
          page: this.#activeNpcs,
          buttonId: EncountersTab.#Ids.ActiveLoadMore,
          presence: EncountersTab.Presence.Active,
        }),
      );
    }
    wrapper.append(activeSection);

    const remoteSection = this.#documentRef.createElement(EncountersTab.#DomTag.Section);
    remoteSection.className = EncountersTab.#Css.Section;

    const remoteHeader = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
    remoteHeader.className = EncountersTab.#Css.Header;
    const remoteTitle = this.#documentRef.createElement(EncountersTab.#DomTag.HeadingThree);
    remoteTitle.className = EncountersTab.#Css.Title;
    remoteTitle.textContent = this.#remoteNpcs.loaded
      ? EncountersTab.#Format.countedTitle(EncountersTab.#Text.RemoteTitle, this.#remoteNpcs.total)
      : EncountersTab.#Text.RemoteTitle;
    remoteHeader.append(remoteTitle);
    remoteSection.append(remoteHeader);

    if (!this.#remoteNpcs.loaded && this.#remoteNpcs.loading) {
      remoteSection.append(this.#buildMeta(EncountersTab.#Text.LoadingNpcs));
    } else if (this.#remoteNpcs.items.length === 0) {
      remoteSection.append(this.#buildAlert(EncountersTab.#Text.EmptyRemoteNpcs, EncountersTab.#Css.AlertInfo, false));
    } else {
      const remoteList = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
      remoteList.className = EncountersTab.#Css.List;
      for (const npc of this.#remoteNpcs.items) {
        remoteList.append(this.#buildEditableNpcCard(npc, { isRemote: true }));
      }
      remoteSection.append(remoteList);
    }

    if (this.#remoteNpcs.loaded) {
      remoteSection.append(
        this.#buildNpcPager({
          page: this.#remoteNpcs,
          buttonId: EncountersTab.#Ids.RemoteLoadMore,
          presence: EncountersTab.Presence.Remote,
        }),
      );
    }
    wrapper.append(remoteSection);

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

    const pastBody = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
    pastBody.className = EncountersTab.#Css.DetailsBody;

    if (!this.#pastNpcs.loaded && this.#pastNpcs.loading) {
      pastBody.append(this.#buildMeta(EncountersTab.#Text.LoadingNpcs));
    } else if (this.#pastNpcs.items.length === 0) {
      pastBody.append(this.#buildAlert(EncountersTab.#Text.EmptyPastNpcs, EncountersTab.#Css.AlertInfo, false));
    } else {
      const pastList = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
      pastList.className = EncountersTab.#Css.List;
      for (const npc of this.#pastNpcs.items) {
        const card = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
        card.id = `${EncountersTab.#Ids.PastCardPrefix}${npc.id}`;
        card.className = EncountersTab.#Css.Card;
        this.#populateNpcCardContent(card, npc);

        const actions = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
        actions.className = EncountersTab.#Css.Actions;
        if (EncountersTab.isMerged(npc)) {
          const mergedLabel = EncountersTab.mergedLabel(npc, this.#characters);
          if (mergedLabel !== null) {
            actions.append(this.#buildMeta(mergedLabel));
          }
        } else {
          const isReenterBusy =
            this.#busyNpcId === npc.id && this.#busyTargetPresence === EncountersTab.Presence.Active;
          const isConnectRemoteBusy =
            this.#busyNpcId === npc.id && this.#busyTargetPresence === EncountersTab.Presence.Remote;
          actions.append(
            this.#buildButton(EncountersTab.#Text.ReenterScene, {
              id: `${EncountersTab.#Ids.ReenterNpcBtnPrefix}${npc.id}`,
              variant: EncountersTab.#Variant.Primary,
              compact: true,
              busy: isReenterBusy,
              busyLabel: EncountersTab.#Text.Updating,
              disabled: this.#busyNpcId !== null && !isReenterBusy,
              onClick: async () => {
                await this.#updateNpcPresence(npc, EncountersTab.Presence.Active, EncountersTab.#Ids.PastDetails);
              },
            }),
            this.#buildButton(EncountersTab.#Text.ConnectRemote, {
              id: `${EncountersTab.#Ids.ConnectRemoteNpcBtnPrefix}${npc.id}`,
              variant: EncountersTab.#Variant.Secondary,
              compact: true,
              busy: isConnectRemoteBusy,
              busyLabel: EncountersTab.#Text.Updating,
              disabled: this.#busyNpcId !== null && !isConnectRemoteBusy,
              onClick: async () => {
                await this.#updateNpcPresence(npc, EncountersTab.Presence.Remote, EncountersTab.#Ids.PastDetails);
              },
            }),
          );
        }
        actions.append(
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
          presence: EncountersTab.Presence.Departed,
        }),
      );
    }

    pastDetails.append(pastBody);
    wrapper.append(pastDetails);
    return wrapper;
  }

  /**
   * @param {object} npc
   * @param {{isRemote: boolean}} options
   * @returns {HTMLElement}
   */
  #buildEditableNpcCard(npc, { isRemote }) {
    const card = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
    const cardPrefix = isRemote ? EncountersTab.#Ids.RemoteCardPrefix : EncountersTab.#Ids.ActiveCardPrefix;
    card.id = `${cardPrefix}${npc.id}`;
    card.className = EncountersTab.#Css.Card;

    if (this.#editingNpcId === npc.id) {
      card.append(
        this.#buildNpcForm({
          formId: `${EncountersTab.#Ids.EditNpcFormPrefix}${npc.id}`,
          formClass: EncountersTab.#Css.InlineEditor,
          fieldPrefix: `${EncountersTab.#Ids.EditNpcPrefix}${npc.id}${EncountersTab.#DomTag.Hyphen}`,
          includeHandle: false,
          draft: this.#editDraft,
          busy: this.#editSaving,
          error: this.#editError,
          onDismissError: () => {
            this.#editError = EncountersTab.#Empty;
            this.#requestRender();
          },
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
              this.#requestRender(
                `${EncountersTab.#Ids.EditNpcPrefix}${npc.id}${EncountersTab.#DomTag.Hyphen}${EncountersTab.#FieldKey.Name}`,
              );
              return;
            }
            const version = this.#campaignVersion;
            this.#editSaving = true;
            this.#editError = EncountersTab.#Empty;
            this.#requestRender(
              `${EncountersTab.#Ids.EditNpcPrefix}${npc.id}${EncountersTab.#DomTag.Hyphen}${EncountersTab.#FieldKey.Name}`,
            );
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
              this.#editError = ErrorText.of(updateError);
              returnFocusId = `${EncountersTab.#Ids.EditNpcPrefix}${npc.id}${EncountersTab.#DomTag.Hyphen}${EncountersTab.#FieldKey.Name}`;
            } finally {
              if (version === this.#campaignVersion) {
                this.#editSaving = false;
                this.#requestRender(returnFocusId);
              }
            }
          },
        }),
      );
      return card;
    }

    this.#populateNpcCardContent(card, npc);
    const switchTargetPresence = isRemote ? EncountersTab.Presence.Active : EncountersTab.Presence.Remote;
    const switchLabel = isRemote ? EncountersTab.#Text.EnterScene : EncountersTab.#Text.MoveToRemote;
    const switchBtnPrefix = isRemote
      ? EncountersTab.#Ids.EnterSceneNpcBtnPrefix
      : EncountersTab.#Ids.MoveRemoteNpcBtnPrefix;
    const isSwitchBusy = this.#busyNpcId === npc.id && this.#busyTargetPresence === switchTargetPresence;
    const isLeaveBusy = this.#busyNpcId === npc.id && this.#busyTargetPresence === EncountersTab.Presence.Departed;

    const actions = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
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
            role: typeof npc.role === 'string' ? npc.role : EncountersTab.#Empty,
            demeanor: typeof npc.demeanor === 'string' ? npc.demeanor : EncountersTab.#Empty,
            status: typeof npc.status === 'string' ? npc.status : EncountersTab.#Empty,
            manner: typeof npc.manner === 'string' ? npc.manner : EncountersTab.#Empty,
            wants: typeof npc.wants === 'string' ? npc.wants : EncountersTab.#Empty,
            limit: typeof npc.limit === 'string' ? npc.limit : EncountersTab.#Empty,
          };
          this.#editError = EncountersTab.#Empty;
          this.#addOpen = false;
          this.#requestRender(
            `${EncountersTab.#Ids.EditNpcPrefix}${npc.id}${EncountersTab.#DomTag.Hyphen}${EncountersTab.#FieldKey.Name}`,
          );
        },
      }),
      this.#buildButton(switchLabel, {
        id: `${switchBtnPrefix}${npc.id}`,
        variant: EncountersTab.#Variant.Secondary,
        compact: true,
        busy: isSwitchBusy,
        busyLabel: EncountersTab.#Text.Updating,
        disabled: this.#busyNpcId !== null && !isSwitchBusy,
        onClick: async () => {
          await this.#updateNpcPresence(npc, switchTargetPresence, EncountersTab.#Ids.AddNpcToggle);
        },
      }),
      this.#buildButton(EncountersTab.#Text.MarkLeft, {
        id: `${EncountersTab.#Ids.LeaveNpcBtnPrefix}${npc.id}`,
        variant: EncountersTab.#Variant.Secondary,
        compact: true,
        busy: isLeaveBusy,
        busyLabel: EncountersTab.#Text.Updating,
        disabled: this.#busyNpcId !== null && !isLeaveBusy,
        onClick: async () => {
          await this.#updateNpcPresence(npc, EncountersTab.Presence.Departed, EncountersTab.#Ids.AddNpcToggle);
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
    return card;
  }

  /**
   * @param {object} npc
   * @param {string} nextPresence
   * @param {string} returnFocusId
   * @returns {Promise<void>}
   */
  async #updateNpcPresence(npc, nextPresence, returnFocusId) {
    if (this.#busyNpcId !== null) {
      return;
    }
    const version = this.#campaignVersion;
    this.#busyNpcId = npc.id;
    this.#busyTargetPresence = nextPresence;
    this.#npcsError = EncountersTab.#Empty;
    this.#requestRender();
    try {
      await this.#callbacks[EncountersTab.#Callback.UpdateNpc](npc.id, { presence: nextPresence });
      if (version !== this.#campaignVersion) {
        return;
      }
    } catch (updateError) {
      if (version !== this.#campaignVersion) {
        return;
      }
      this.#npcsError = ErrorText.of(updateError);
    } finally {
      if (version === this.#campaignVersion) {
        this.#busyNpcId = null;
        this.#busyTargetPresence = null;
        this.#requestRender(returnFocusId);
      }
    }
  }

  /**
   * @param {string} presence
   * @param {boolean} loadingMore
   * @returns {void}
   */
  #setBucketLoadingMore(presence, loadingMore) {
    if (presence === EncountersTab.Presence.Active) {
      this.#activeNpcs = { ...this.#activeNpcs, loadingMore };
    } else if (presence === EncountersTab.Presence.Remote) {
      this.#remoteNpcs = { ...this.#remoteNpcs, loadingMore };
    } else {
      this.#pastNpcs = { ...this.#pastNpcs, loadingMore };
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
    const personalityLines = [];
    for (const [fieldKey, prefix] of EncountersTab.#PersonalityDisplayFields) {
      const rawVal = npc[fieldKey];
      if (typeof rawVal === 'string' && rawVal.trim().length > 0) {
        personalityLines.push(`${prefix}${rawVal.trim()}`);
      }
    }
    if (mutableParts.length > 0 || personalityLines.length > 0) {
      const mutableBox = this.#documentRef.createElement('div');
      mutableBox.className = EncountersTab.#Css.NpcMutableGrid;
      if (mutableParts.length > 0) {
        const mutableLine = this.#documentRef.createElement('div');
        mutableLine.className = EncountersTab.#Css.NpcMutableLine;
        mutableLine.textContent = mutableParts.join(EncountersTab.#Separator);
        mutableBox.append(mutableLine);
      }
      for (const personalityLineText of personalityLines) {
        const personalityLine = this.#documentRef.createElement('div');
        personalityLine.className = EncountersTab.#Css.NpcMutableLine;
        personalityLine.textContent = personalityLineText;
        mutableBox.append(personalityLine);
      }
      card.append(mutableBox);
    }
  }

  /**
   * @param {{formId: string, formClass: string, fieldPrefix: string, includeHandle: boolean, includePresence?: boolean, draft: Record<string, string>, busy: boolean, error: string, onDismissError?: (() => void) | null, onCancel: () => void, onSubmit: () => Promise<void>}} options
   * @returns {HTMLFormElement}
   */
  #buildNpcForm({
    formId,
    formClass,
    fieldPrefix,
    includeHandle,
    includePresence = false,
    draft,
    busy,
    error,
    onDismissError = null,
    onCancel,
    onSubmit,
  }) {
    const form = this.#documentRef.createElement('form');
    form.id = formId;
    form.className = formClass;
    form.noValidate = true;

    const hint = this.#documentRef.createElement('p');
    hint.className = EncountersTab.#Css.Hint;
    hint.textContent = EncountersTab.#Text.NpcIdentityHint;
    form.append(hint);

    this.#appendNpcDraftFields(form, {
      fieldPrefix,
      includeHandle,
      includePresence,
      draft,
      busy,
    });

    if (error.length > EncountersTab.#MinOdds) {
      form.append(this.#buildAlert(error, EncountersTab.#Css.AlertDanger, true, onDismissError));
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
   * @param {{page: {items: Array<object>, total: number, nextCursor: string | null, loadingMore: boolean}, buttonId: string, presence: string}} options
   * @returns {HTMLElement}
   */
  #buildNpcPager({ page, buttonId, presence }) {
    const pager = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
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
            this.#setBucketLoadingMore(presence, true);
            this.#npcsError = EncountersTab.#Empty;
            this.#requestRender(buttonId);
            try {
              await this.#callbacks[EncountersTab.#Callback.LoadMoreNpcs]({
                presence,
                after: page.nextCursor,
              });
              if (version !== this.#campaignVersion) {
                return;
              }
            } catch (loadError) {
              if (version !== this.#campaignVersion) {
                return;
              }
              this.#setBucketLoadingMore(presence, false);
              this.#npcsError = ErrorText.of(loadError);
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
   * @param {{includeHandle: boolean, includePresence?: boolean}} options
   * @returns {{payload: Record<string, string> | null, error: string | null}}
   */
  #validateNpcDraft(draft, { includeHandle, includePresence = false }) {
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
    if (includePresence) {
      payload.presence =
        draft.presence === EncountersTab.Presence.Remote
          ? EncountersTab.Presence.Remote
          : EncountersTab.Presence.Active;
    }
    if (payload.name.length === 0 && payload.species.length === 0 && payload.appearance.length === 0) {
      return { payload: null, error: EncountersTab.#Errors.NpcIdentityRequired };
    }
    return { payload, error: null };
  }

  /**
   * @param {string} rawText
   * @param {number} fallbackValue
   * @returns {number}
   */
  #parseValidOdds(rawText, fallbackValue) {
    const trimmed = rawText.trim();
    const parsed = Number.parseInt(trimmed, 10);
    if (EncountersTab.#DigitsPattern.test(trimmed) && Number.isSafeInteger(parsed) && parsed >= 0) {
      return parsed;
    }
    return fallbackValue;
  }

  /**
   * @param {HTMLElement} container
   * @param {{fieldPrefix: string, includeHandle: boolean, includePresence?: boolean, draft: Record<string, string>, busy: boolean}} options
   * @returns {void}
   */
  #appendNpcDraftFields(container, { fieldPrefix, includeHandle, includePresence = false, draft, busy }) {
    const fieldsGrid = this.#documentRef.createElement(EncountersTab.#DomTag.Div);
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

    if (includePresence) {
      const presenceSelect = this.#documentRef.createElement(EncountersTab.#DomTag.Select);
      presenceSelect.id = `${fieldPrefix}${EncountersTab.#FieldKey.Presence}`;
      presenceSelect.className = EncountersTab.#Css.FieldControl;
      presenceSelect.disabled = busy;
      for (const optionDef of EncountersTab.#PresenceOptions) {
        const optionEl = this.#documentRef.createElement(EncountersTab.#DomTag.Option);
        optionEl.value = optionDef.value;
        optionEl.textContent = optionDef.label;
        presenceSelect.append(optionEl);
      }
      presenceSelect.value =
        draft.presence === EncountersTab.Presence.Remote
          ? EncountersTab.Presence.Remote
          : EncountersTab.Presence.Active;
      presenceSelect.addEventListener(EncountersTab.#Event.Change, () => {
        draft.presence = presenceSelect.value;
      });
      fieldsGrid.append(this.#buildField(EncountersTab.#Text.PresenceLabel, presenceSelect));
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
    container.append(fieldsGrid);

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
    container.append(this.#buildField(EncountersTab.#Text.AppearanceLabel, appearanceArea));

    container.append(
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

    for (const [key, label] of EncountersTab.#PersonalityFormFields) {
      container.append(
        this.#buildField(
          label,
          this.#buildTextInput({
            id: `${fieldPrefix}${key}`,
            value: draft[key],
            maxLength: EncountersTab.#MaxNpcPersonalityLength,
            disabled: busy,
            onInput: (nextValue) => {
              draft[key] = nextValue;
            },
          }),
        ),
      );
    }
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
   * @returns {HTMLElement}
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
   * @param {string} message
   * @returns {void}
   */
  #setConfigSuccess(message) {
    if (this.#configSuccessCancel !== null) {
      this.#configSuccessCancel();
      this.#configSuccessCancel = null;
    }
    this.#configSuccess = message;
    if (message.length > EncountersTab.#MinOdds) {
      this.#configSuccessCancel = AlertBanner.scheduleAutoDismiss(() => {
        this.#configSuccessCancel = null;
        this.#configSuccess = EncountersTab.#Empty;
        this.#requestRender();
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @param {string} text
   * @param {string} className
   * @param {boolean} isAlertRole
   * @param {(() => void) | null} [onDismiss]
   * @returns {HTMLElement}
   */
  #buildAlert(text, className, isAlertRole, onDismiss = null) {
    return AlertBanner.build({
      documentRef: this.#documentRef,
      message: text,
      className,
      isAlertRole,
      onDismiss,
    });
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

  /**
   * @param {{formId: string, promptId: string, promptLabel: string, promptPlaceholder: string, modelId: string, draft: {prompt: string, modelOverride: string}, busy: boolean, generating: boolean, error: string, onDismissError?: (() => void) | null, cancelId: string, submitId: string, submitLabel: string, busyLabel: string, onCancel: () => void, onSubmit: () => Promise<void>}} options
   * @returns {HTMLFormElement}
   */
  #buildGeneratorPromptForm({
    formId,
    promptId,
    promptLabel,
    promptPlaceholder,
    modelId,
    draft,
    busy,
    generating,
    error,
    onDismissError = null,
    cancelId,
    submitId,
    submitLabel,
    busyLabel,
    onCancel,
    onSubmit,
  }) {
    const form = this.#documentRef.createElement('form');
    form.id = formId;
    form.className = EncountersTab.#Css.FormBox;
    form.noValidate = true;

    const promptArea = this.#documentRef.createElement('textarea');
    promptArea.id = promptId;
    promptArea.className = EncountersTab.#Css.FieldControl;
    promptArea.rows = EncountersTab.#PromptRows;
    promptArea.placeholder = promptPlaceholder;
    promptArea.value = draft.prompt;
    promptArea.disabled = busy;
    promptArea.addEventListener(EncountersTab.#Event.Input, () => {
      draft.prompt = promptArea.value;
    });
    form.append(this.#buildField(promptLabel, promptArea));

    form.append(
      this.#buildField(
        EncountersTab.#Text.ModelOverrideLabel,
        this.#buildTextInput({
          id: modelId,
          value: draft.modelOverride,
          maxLength: EncountersTab.#MaxForcedRelationLength,
          placeholder: EncountersTab.#Text.ModelOverridePlaceholder,
          disabled: busy,
          onInput: (nextValue) => {
            draft.modelOverride = nextValue;
          },
        }),
      ),
    );

    if (error.length > EncountersTab.#MinOdds) {
      form.append(this.#buildAlert(error, EncountersTab.#Css.AlertDanger, true, onDismissError));
    }

    const actions = this.#documentRef.createElement('div');
    actions.className = EncountersTab.#Css.Actions;
    actions.append(
      this.#buildButton(EncountersTab.#Text.Cancel, {
        id: cancelId,
        variant: EncountersTab.#Variant.Secondary,
        compact: true,
        disabled: busy,
        onClick: onCancel,
      }),
      this.#buildButton(submitLabel, {
        id: submitId,
        variant: EncountersTab.#Variant.Primary,
        compact: true,
        type: 'submit',
        busy: generating,
        busyLabel,
        disabled: busy && !generating,
      }),
    );
    form.append(actions);

    form.addEventListener(EncountersTab.#Event.Submit, async (event) => {
      event.preventDefault();
      await onSubmit();
    });
    return form;
  }
}
