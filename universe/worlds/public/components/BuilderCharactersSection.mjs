import { BuilderDraftState } from './BuilderDraftState.mjs';
import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';

export class BuilderCharactersSection {
  static Settings = Object.freeze({
    Empty: '',
    Space: ' ',
    Hyphen: '-',
    CommaSpace: ', ',
    ColonSpace: ': ',
    DotSep: ' · ',
    BracketOpen: '[',
    BracketCloseSpace: '] ',
    AtPrefix: '@',
    RequiredStar: '*',
    Zero: 0,
    One: 1,
    Two: 2,
    PageLimit: 25,
    DefaultSearchDebounceMs: 250,
    CompactRows: 2,
    AbortErrorName: 'AbortError',
    RolePlayer: 'player',
    RoleCast: 'cast',
    DefaultAvatarToken: 'slate',
    PlayerBadgeToken: 'player',
    DefaultInitials: 'CH',
    SpeechExampleField: 'speechExample',
    AvatarClassPrefix: 'avatar-',
    LorebookPatternSingleLine: /[\p{Cc}\p{Zl}\p{Zp}<>]/u,
    NameCharPattern: /[\p{L}\p{N}]/u,
    WhitespaceSplitPattern: /\s+/,
    CastGroupKeyPattern: /^builder-cast-group-(\d+)-(.+)$/,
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
      Primary: 'primary',
      Secondary: 'secondary',
      Danger: 'danger',
    }),
    Tag: Object.freeze({
      Div: 'div',
      Section: 'section',
      HeadingThree: 'h3',
      Paragraph: 'p',
      Span: 'span',
      Img: 'img',
      Label: 'label',
      Input: 'input',
      Textarea: 'textarea',
      Select: 'select',
      Option: 'option',
      Button: 'button',
    }),
    InputType: Object.freeze({
      Text: 'text',
      Search: 'search',
      Checkbox: 'checkbox',
      Button: 'button',
    }),
    Event: Object.freeze({
      Click: 'click',
      Input: 'input',
      Change: 'change',
      Error: 'error',
    }),
    Attr: Object.freeze({
      For: 'for',
      Alt: 'alt',
      AriaHidden: 'aria-hidden',
      AriaRequired: 'aria-required',
      AriaExpanded: 'aria-expanded',
      True: 'true',
      False: 'false',
    }),
    Ids: Object.freeze({
      PlayerIncluded: 'builder-player-included-checkbox',
      PlayerSkipBtn: 'builder-player-skip-btn',
      PlayerLibraryToggle: 'builder-player-library-toggle',
      PlayerAiToggle: 'builder-player-ai-toggle',
      PlayerSaveLibraryToggle: 'builder-player-save-library-toggle',
      PlayerNameHint: 'builder-player-name-hint',
      PlayerConcept: 'builder-player-concept',
      GeneratePlayerBtn: 'builder-generate-player-btn',
      PlayerName: BuilderDraftState.FieldIds.PlayerName,
      PlayerSlug: BuilderDraftState.FieldIds.PlayerSlug,
      PlayerAliases: BuilderDraftState.FieldIds.PlayerAliases,
      PlayerAvatarToken: 'builder-player-avatar-token',
      PlayerAvatarInitials: 'builder-player-avatar-initials',
      PlayerCardFieldPrefix: 'builder-player-card-',
      PlayerRegenPrefix: 'builder-player-regen-',
      PlayerGroupPrefix: 'builder-player-group-',
      CastLibraryToggle: 'builder-cast-library-toggle',
      CastAiToggle: 'builder-cast-ai-toggle',
      CastAddBlankBtn: 'builder-cast-add-blank-btn',
      CastConcept: 'builder-cast-concept',
      CastGenerateTier: 'builder-cast-generate-tier',
      GenerateCastBtn: 'builder-generate-cast-btn',
      CastList: 'builder-cast-list',
      CastCardPrefix: BuilderDraftState.FieldIds.CastCardPrefix,
      CastEditPrefix: 'builder-cast-edit-',
      CastRemovePrefix: 'builder-cast-remove-',
      CastSaveLibraryTogglePrefix: 'builder-cast-save-library-toggle-',
      CastNamePrefix: BuilderDraftState.FieldIds.CastNamePrefix,
      CastSlugPrefix: BuilderDraftState.FieldIds.CastSlugPrefix,
      CastAliasesPrefix: BuilderDraftState.FieldIds.CastAliasesPrefix,
      CastTierPrefix: 'builder-cast-tier-',
      CastPresentPrefix: 'builder-cast-present-',
      CastAvatarTokenPrefix: 'builder-cast-avatar-token-',
      CastAvatarInitialsPrefix: 'builder-cast-avatar-initials-',
      CastCardFieldPrefix: 'builder-cast-card-field-',
      CastRegenPrefix: 'builder-cast-regen-',
      CastGroupPrefix: 'builder-cast-group-',
      CastExampleInputPrefix: 'builder-cast-example-',
      CastExampleRemovePrefix: 'builder-cast-example-remove-',
      CastExampleAddPrefix: 'builder-cast-example-add-',
      CastRegenExamplePrefix: 'builder-cast-regen-speechExample-',
      CastLoreListPrefix: 'builder-cast-lore-list-',
      CastLoreKindPrefix: 'builder-cast-lore-kind-',
      CastLoreAboutPrefix: 'builder-cast-lore-about-',
      CastLoreTextPrefix: 'builder-cast-lore-text-',
      CastLoreAddPrefix: 'builder-cast-lore-add-',
      CastLoreRemovePrefix: 'builder-cast-lore-remove-',
      PickerPanelPrefix: 'builder-library-picker-',
      PickerSearchPrefix: 'builder-library-search-',
      PickerCrossRolePrefix: 'builder-library-cross-role-',
      PickerLoadMorePrefix: 'builder-library-load-more-',
      PickerPickPrefix: 'builder-library-pick-',
      SaveLibLabelPrefix: 'builder-save-lib-label-',
      SaveLibSubmitPrefix: 'builder-save-lib-submit-',
      SaveLibCancelPrefix: 'builder-save-lib-cancel-',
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
      FieldRow: 'builder-field-row',
      HookRow: 'builder-hook-row',
      RequiredMarker: 'required-marker',
      CheckboxRow: 'checkbox-row',
      HeaderActions: 'header-actions',
      ActionsEnd: 'action-row-end',
      ActionsSplit: 'action-row-split',
      CardList: 'card-list',
      CastCard: 'builder-cast-card',
      CharHeader: 'builder-character-header',
      CharIdentity: 'builder-character-identity',
      PortraitPreview: 'builder-portrait-preview',
      AvatarWrap: 'cast-avatar',
      AvatarImg: 'cast-avatar-img',
      AvatarBadge: 'cast-avatar-badge',
      PickerPanel: 'builder-picker-panel',
      PickerList: 'builder-picker-list',
      PickerItem: 'builder-picker-item',
      SaveForm: 'builder-picker-panel char-save-library-form',
      CardGroups: 'builder-card-groups',
      AlertInfo: 'inline-alert',
      Meta: 'item-meta',
      ItemTitle: 'item-title',
      Copy: 'item-copy',
      TagPill: 'tag-pill',
      ButtonPrimary: 'btn btn-primary',
      ButtonPrimaryLoading: 'btn btn-primary is-loading',
      ButtonSecondary: 'btn btn-secondary',
      ButtonSecondaryLoading: 'btn btn-secondary is-loading',
      ButtonSecondaryCompact: 'btn btn-secondary btn-compact',
      ButtonSecondaryCompactLoading: 'btn btn-secondary btn-compact is-loading',
      ButtonDangerCompact: 'btn is-danger btn-compact',
    }),
    Text: Object.freeze({
      PlayerHeading: 'Player Character (Optional)',
      IncludePlayerLabel: 'Include player character',
      SkipPlayer: 'Skip Player',
      PlayerSkippedNotice: 'Player character is skipped (Narrator-only mode). Toggle above, load a persona from Library, or generate one with AI.',
      LoadFromLibrary: 'Load from Library',
      AddFromLibrary: 'Add from Library',
      IncludeCastCards: 'Include Cast Cards',
      IncludePlayerPersonas: 'Include Player Personas',
      PickerSearchPlaceholder: 'Search character library...',
      LoadingLibrary: 'Loading library...',
      EmptyLibrary: 'No matching character templates found.',
      LoadTemplate: 'Load',
      AddTemplate: 'Add',
      Loading: 'Loading...',
      LoadMore: 'Load more',
      RolePlayerBadge: 'Player Persona',
      RoleCastBadge: 'Cast Card',
      AiGeneratePlayer: 'AI Generate Player',
      AiGenerateCast: 'AI Generate Cast Member',
      Generating: 'Generating...',
      PlayerNameHintLabel: 'Name hint (optional)',
      PlayerNameHintPlaceholder: 'Optional name idea',
      PlayerConceptLabel: 'Concept (optional)',
      PlayerConceptPlaceholder: 'Role, background, personality, or traits',
      GeneratePlayer: 'Generate Player',
      SavePlayerToLibrary: 'Save Player to Library',
      SaveToLibrary: 'Save to Library',
      LibraryLabelField: 'Library label',
      LibraryLabelPlaceholder: 'Display label in Library',
      Save: 'Save',
      Saving: 'Saving...',
      Cancel: 'Cancel',
      NameLabel: 'Name',
      NamePlaceholder: 'Character name',
      SlugLabel: 'Slug',
      SlugPlaceholder: 'lowercase_slug',
      AliasesLabel: 'Aliases (comma-separated)',
      AliasesPlaceholder: 'Optional comma-separated aliases',
      TierLabel: 'Tier',
      AvatarTokenLabel: 'Badge color',
      AvatarInitialsLabel: 'Initials (optional)',
      AvatarInitialsPlaceholder: 'Auto',
      PortraitAltSuffix: ' portrait',
      LinkedTemplateHint: 'Portrait linked from Library template (copied automatically on campaign launch).',
      Regen: 'Regen',
      Regenerating: 'Regenerating...',
      CastHeading: 'Cast Members',
      SoloCastNotice: 'Solo campaigns are Narrator-led and do not run Character Brains. You can leave cast empty or add optional characters below.',
      NewCastMember: '+ New Cast Member',
      CastConceptLabel: 'Character concept (optional)',
      CastConceptPlaceholder: 'Archetype, role, relationships, and voice',
      GenerateCast: 'Generate Cast Member',
      EmptyCast: 'No cast members added yet.',
      UnnamedCharacter: 'Unnamed character',
      PresentTag: 'Present',
      OffstageTag: 'Offstage',
      PresentLabel: 'Present in opening scene',
      Edit: 'Edit',
      Collapse: 'Collapse',
      Remove: 'Remove',
      SpeechExamplesLabel: 'Speech examples',
      SpeechExamplePlaceholder: 'Example line of dialogue',
      AddExample: '+ Add Example',
      LorebookLabel: 'Lorebook entries',
      LorebookKindLabel: 'Kind',
      LorebookAboutLabel: 'About character',
      LorebookAboutPlaceholder: 'Name of related character',
      LorebookTopicLabel: 'Topic or person (optional)',
      LorebookTopicPlaceholder: 'Optional person, faction, or topic',
      LorebookKnowledgePrefix: 'Knows about ',
      LorebookKnowledgeLabel: 'Knowledge',
      LorebookTextPlaceholder: 'Single-line lorebook fact (<= 500 chars)',
      AddLorebookEntry: 'Add entry',
      LoadedPlayerSuccess: 'Loaded player persona from Library.',
      AddedCastSuccess: 'Added character from Library to cast.',
      GeneratedPlayerSuccess: 'Generated player character.',
      GeneratedCastSuccess: 'Generated cast member.',
      SavedToLibrarySuccess: 'Saved character template to Library.',
    }),
    Errors: Object.freeze({
      Options: 'BuilderCharactersSection options must be a plain object.',
      Api: 'BuilderCharactersSection api instance is required.',
      SaveLabelRequired: 'Library label is required.',
      SaveNameRequired: 'Character name is required before saving to Library.',
      LorebookTextRequired: 'Lorebook entry text is required.',
      LorebookTextInvalid: 'Lorebook entry text must be a single line (<= 500 chars) without < or >.',
      LorebookAboutRequired: 'About character is required for relationship lorebook entries.',
      LorebookAboutInvalid: 'About character must be <= 60 chars without <, >, or control characters.',
      LorebookAboutNeedsName: 'About character must contain at least one letter or number.',
      LorebookDuplicateRelationship: 'Only one relationship lorebook entry per target is allowed.',
      LorebookDuplicateStatus: 'Only one status lorebook entry is allowed per character.',
    }),
  });

  #documentRef;
  #api;
  #searchDebounceMs;
  #onDraftMutated;
  #onRerender;
  #onAlert;
  #isOpenCheck;

  #generation = BuilderCharactersSection.Settings.Zero;
  #openKeys = new Set();
  #initializedGroupKeys = new Set();
  #expandedCastIndices = new Set();
  #playerSlugManual = false;
  #castSlugManual = new Set();

  #playerAiOpen = false;
  #castAiOpen = false;
  #castConcept = BuilderCharactersSection.Settings.Empty;
  #castGenerateTier = BuilderDraftState.Tier.Main;
  #castLoreDrafts = new Map();

  #saveLibTargetKey = null;
  #saveLibLabel = BuilderCharactersSection.Settings.Empty;
  #savingLib = false;

  #busyActionKey = null;
  #aiAbort = null;
  #saveLibAbort = null;
  #pickAbort = null;

  #pickers;

  /**
   * @param {{documentRef?: Document | null, api: object, searchDebounceMs?: number, onDraftMutated?: (() => void) | null, onRerender?: ((focusId?: string) => void) | null, onAlert?: ((message: string, level?: string) => void) | null, isOpenCheck?: (() => boolean) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const cfg = BuilderCharactersSection.Settings;
    if (options === null || typeof options !== cfg.ValueType.Object || Array.isArray(options)) {
      throw new TypeError(cfg.Errors.Options);
    }
    const {
      documentRef = null,
      api,
      searchDebounceMs = cfg.DefaultSearchDebounceMs,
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
    this.#searchDebounceMs = typeof searchDebounceMs === cfg.ValueType.Number && searchDebounceMs >= cfg.Zero
      ? searchDebounceMs
      : cfg.DefaultSearchDebounceMs;
    this.#onDraftMutated = typeof onDraftMutated === cfg.ValueType.Function ? onDraftMutated : () => {};
    this.#onRerender = typeof onRerender === cfg.ValueType.Function ? onRerender : () => {};
    this.#onAlert = typeof onAlert === cfg.ValueType.Function ? onAlert : () => {};
    this.#isOpenCheck = typeof isOpenCheck === cfg.ValueType.Function ? isOpenCheck : () => true;

    this.#pickers = {
      [cfg.RolePlayer]: BuilderCharactersSection.#createPickerState(),
      [cfg.RoleCast]: BuilderCharactersSection.#createPickerState(),
    };
  }

  /**
   * @returns {Record<string, unknown>}
   */
  static #createPickerState() {
    const cfg = BuilderCharactersSection.Settings;
    return {
      open: false,
      includeCrossRole: false,
      query: cfg.Empty,
      items: [],
      total: cfg.Zero,
      nextCursor: null,
      loading: false,
      loadingMore: false,
      pickingId: null,
      abort: null,
      timer: null,
      seq: cfg.Zero,
    };
  }

  /**
   * @returns {void}
   */
  resetDraftUiState() {
    const cfg = BuilderCharactersSection.Settings;
    this.#openKeys.clear();
    this.#initializedGroupKeys.clear();
    this.#expandedCastIndices.clear();
    this.#playerSlugManual = false;
    this.#castSlugManual.clear();
    this.#castLoreDrafts.clear();
    this.#saveLibTargetKey = null;
    this.#saveLibLabel = cfg.Empty;
    this.#playerAiOpen = false;
    this.#castAiOpen = false;
    for (const mode of [cfg.RolePlayer, cfg.RoleCast]) {
      const picker = this.#pickers[mode];
      this.#clearPickerTimer(mode);
      this.#abortController(picker.abort);
      this.#pickers[mode] = BuilderCharactersSection.#createPickerState();
    }
  }

  /**
   * @param {number} castIndex
   * @returns {void}
   */
  expandCastIndex(castIndex) {
    if (Number.isInteger(castIndex) && castIndex >= BuilderCharactersSection.Settings.Zero) {
      this.#expandedCastIndices.add(castIndex);
    }
  }

  /**
   * @returns {void}
   */
  close() {
    const cfg = BuilderCharactersSection.Settings;
    this.#generation += cfg.One;
    this.#busyActionKey = null;
    this.#savingLib = false;
    this.#abortController(this.#aiAbort);
    this.#aiAbort = null;
    this.#abortController(this.#saveLibAbort);
    this.#saveLibAbort = null;
    this.#abortController(this.#pickAbort);
    this.#pickAbort = null;
    for (const mode of [cfg.RolePlayer, cfg.RoleCast]) {
      const picker = this.#pickers[mode];
      this.#clearPickerTimer(mode);
      this.#abortController(picker.abort);
      picker.abort = null;
      picker.loading = false;
      picker.loadingMore = false;
      picker.pickingId = null;
      picker.seq += cfg.One;
    }
  }

  /**
   * @returns {void}
   */
  destroy() {
    this.close();
    this.resetDraftUiState();
    this.#openKeys.clear();
  }

  /**
   * @param {HTMLElement} container
   * @param {Record<string, unknown>} draft
   * @param {{disabled?: boolean}} [options]
   * @returns {void}
   */
  renderPlayer(container, draft, { disabled = false } = {}) {
    if (this.#documentRef === null || container === null) {
      return;
    }
    const cfg = BuilderCharactersSection.Settings;
    const limits = BuilderDraftState.Limits;
    const isBusy = disabled || this.#busyActionKey !== null || this.#savingLib;
    const player = draft.player;

    const stack = this.#documentRef.createElement(cfg.Tag.Div);
    stack.className = cfg.Css.Stack;

    const card = this.#documentRef.createElement(cfg.Tag.Section);
    card.className = cfg.Css.Card;

    const header = this.#documentRef.createElement(cfg.Tag.Div);
    header.className = cfg.Css.SectionHeader;
    const heading = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    heading.className = cfg.Css.SectionTitle;
    heading.textContent = cfg.Text.PlayerHeading;

    const headerActions = this.#documentRef.createElement(cfg.Tag.Div);
    headerActions.className = cfg.Css.HeaderActions;

    const libToggleBtn = this.#createButton(cfg.Text.LoadFromLibrary, {
      id: cfg.Ids.PlayerLibraryToggle,
      compact: true,
      disabled: isBusy,
      onClick: () => {
        const picker = this.#pickers[cfg.RolePlayer];
        picker.open = !picker.open;
        this.#onRerender(cfg.Ids.PlayerLibraryToggle);
        if (picker.open) {
          void this.#loadPickerPage(cfg.RolePlayer, draft, { append: false });
        }
      },
    });
    libToggleBtn.setAttribute(
      cfg.Attr.AriaExpanded,
      this.#pickers[cfg.RolePlayer].open ? cfg.Attr.True : cfg.Attr.False,
    );

    const aiToggleBtn = this.#createButton(cfg.Text.AiGeneratePlayer, {
      id: cfg.Ids.PlayerAiToggle,
      compact: true,
      disabled: isBusy,
      onClick: () => {
        this.#playerAiOpen = !this.#playerAiOpen;
        this.#onRerender(cfg.Ids.PlayerAiToggle);
      },
    });
    aiToggleBtn.setAttribute(cfg.Attr.AriaExpanded, this.#playerAiOpen ? cfg.Attr.True : cfg.Attr.False);

    headerActions.append(libToggleBtn, aiToggleBtn);
    if (draft.playerIncluded) {
      const saveLibToggle = this.#createButton(cfg.Text.SavePlayerToLibrary, {
        id: cfg.Ids.PlayerSaveLibraryToggle,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          if (this.#saveLibTargetKey === cfg.RolePlayer) {
            this.#saveLibTargetKey = null;
          } else {
            this.#saveLibTargetKey = cfg.RolePlayer;
            this.#saveLibLabel = player.name.trim();
          }
          this.#onRerender(cfg.Ids.PlayerSaveLibraryToggle);
        },
      });
      headerActions.append(saveLibToggle);
    }

    header.append(heading, headerActions);
    card.append(header);

    const includeBar = this.#documentRef.createElement(cfg.Tag.Div);
    includeBar.className = cfg.Css.ActionsSplit;
    includeBar.append(
      this.#createCheckboxRow({
        id: cfg.Ids.PlayerIncluded,
        label: cfg.Text.IncludePlayerLabel,
        checked: draft.playerIncluded,
        disabled: isBusy,
        onChange: (checked) => {
          draft.playerIncluded = checked;
          this.#onDraftMutated();
          this.#onRerender(cfg.Ids.PlayerIncluded);
        },
      }),
    );
    if (draft.playerIncluded) {
      includeBar.append(
        this.#createButton(cfg.Text.SkipPlayer, {
          id: cfg.Ids.PlayerSkipBtn,
          compact: true,
          disabled: isBusy,
          onClick: () => {
            draft.playerIncluded = false;
            this.#saveLibTargetKey = null;
            this.#onDraftMutated();
            this.#onRerender(cfg.Ids.PlayerIncluded);
          },
        }),
      );
    }
    card.append(includeBar);

    this.#renderLibraryPicker(card, {
      mode: cfg.RolePlayer,
      draft,
      disabled: isBusy,
      crossRoleLabel: cfg.Text.IncludeCastCards,
      actionLabel: cfg.Text.LoadTemplate,
      onPick: (templateData) => {
        const cloned = BuilderCharactersSection.#characterFromTemplate(templateData, {
          isPlayer: true,
          takenSlugs: new Set(),
        });
        draft.player = cloned;
        draft.playerIncluded = true;
        this.#playerSlugManual = cloned.slug.length > cfg.Zero;
        this.#pickers[cfg.RolePlayer].open = false;
        this.#onDraftMutated();
        this.#onAlert(cfg.Text.LoadedPlayerSuccess, cfg.BannerLevel.Success);
        this.#onRerender(cfg.Ids.PlayerName);
      },
    });

    if (this.#playerAiOpen) {
      const aiPanel = this.#documentRef.createElement(cfg.Tag.Div);
      aiPanel.className = cfg.Css.PickerPanel;
      const aiGrid = this.#documentRef.createElement(cfg.Tag.Div);
      aiGrid.className = cfg.Css.GridTwo;
      aiGrid.append(
        this.#createField(
          cfg.Text.PlayerNameHintLabel,
          this.#createTextControl({
            id: cfg.Ids.PlayerNameHint,
            value: draft.playerNameHint,
            disabled: isBusy,
            placeholder: cfg.Text.PlayerNameHintPlaceholder,
            onInput: (nextVal) => {
              draft.playerNameHint = nextVal;
              this.#onDraftMutated();
            },
          }),
        ),
        this.#createField(
          cfg.Text.PlayerConceptLabel,
          this.#createTextControl({
            id: cfg.Ids.PlayerConcept,
            value: draft.playerConcept,
            disabled: isBusy,
            multiline: true,
            rows: cfg.CompactRows,
            placeholder: cfg.Text.PlayerConceptPlaceholder,
            onInput: (nextVal) => {
              draft.playerConcept = nextVal;
              this.#onDraftMutated();
            },
          }),
        ),
      );
      const aiActions = this.#documentRef.createElement(cfg.Tag.Div);
      aiActions.className = cfg.Css.ActionsEnd;
      aiActions.append(
        this.#createButton(cfg.Text.GeneratePlayer, {
          id: cfg.Ids.GeneratePlayerBtn,
          variant: cfg.Variant.Primary,
          disabled: isBusy,
          busy: this.#busyActionKey === cfg.RolePlayer,
          busyLabel: cfg.Text.Generating,
          onClick: async () => {
            if (this.#busyActionKey !== null) {
              return;
            }
            const gen = ++this.#generation;
            this.#abortController(this.#aiAbort);
            const controller = new AbortController();
            this.#aiAbort = controller;
            this.#busyActionKey = cfg.RolePlayer;
            this.#onRerender(cfg.Ids.GeneratePlayerBtn);
            try {
              const modelOverride = draft.generatorModelOverride.trim();
              const generated = await this.#api.generatePlayer(
                {
                  scenario: BuilderDraftState.buildScenarioContext(draft, {
                    includeSecretPremise: true,
                    includeProseSettings: false,
                  }),
                  nameHint: draft.playerNameHint.trim(),
                  concept: draft.playerConcept.trim(),
                  modelOverride: modelOverride.length > cfg.Zero ? modelOverride : null,
                },
                { signal: controller.signal },
              );
              if (gen !== this.#generation || !this.#isOpenCheck()) {
                return;
              }
              const nextPlayer = BuilderDraftState.createEmptyCharacter({ isPlayer: true });
              nextPlayer.name = typeof generated?.name === cfg.ValueType.String ? generated.name : cfg.Empty;
              nextPlayer.slug = typeof generated?.slug === cfg.ValueType.String
                ? generated.slug
                : BuilderDraftState.normalizeSlug(nextPlayer.name);
              nextPlayer.aliasesText = Array.isArray(generated?.aliases)
                ? generated.aliases.filter((aliasVal) => typeof aliasVal === cfg.ValueType.String).join(cfg.CommaSpace)
                : cfg.Empty;
              if (generated?.card !== null && typeof generated?.card === cfg.ValueType.Object) {
                for (const fieldDef of BuilderDraftState.CardFieldDefs) {
                  if (typeof generated.card[fieldDef.name] === cfg.ValueType.String) {
                    nextPlayer.card[fieldDef.name] = generated.card[fieldDef.name];
                  }
                }
                if (Array.isArray(generated.card.speechExamples)) {
                  nextPlayer.speechExamples = generated.card.speechExamples.filter(
                    (exampleVal) => typeof exampleVal === cfg.ValueType.String,
                  );
                }
              }
              draft.player = nextPlayer;
              draft.playerIncluded = true;
              this.#playerSlugManual = nextPlayer.slug.length > cfg.Zero;
              this.#busyActionKey = null;
              this.#onDraftMutated();
              this.#onAlert(cfg.Text.GeneratedPlayerSuccess, cfg.BannerLevel.Success);
              this.#onRerender(cfg.Ids.PlayerName);
            } catch (genError) {
              if (gen !== this.#generation || !this.#isOpenCheck()) {
                return;
              }
              this.#busyActionKey = null;
              if (genError instanceof Error && genError.name === cfg.AbortErrorName) {
                return;
              }
              this.#onAlert(ErrorText.of(genError), cfg.BannerLevel.Danger);
              this.#onRerender(cfg.Ids.GeneratePlayerBtn);
            } finally {
              if (this.#aiAbort === controller) {
                this.#aiAbort = null;
              }
            }
          },
        }),
      );
      aiPanel.append(aiGrid, aiActions);
      card.append(aiPanel);
    }

    if (draft.playerIncluded && this.#saveLibTargetKey === cfg.RolePlayer) {
      this.#renderSaveToLibraryForm(card, {
        targetKey: cfg.RolePlayer,
        role: cfg.RolePlayer,
        character: player,
        disabled: isBusy,
      });
    }

    if (!draft.playerIncluded) {
      const skippedNotice = this.#documentRef.createElement(cfg.Tag.Paragraph);
      skippedNotice.className = cfg.Css.AlertInfo;
      skippedNotice.textContent = cfg.Text.PlayerSkippedNotice;
      card.append(skippedNotice);
      stack.append(card);
      container.replaceChildren(stack);
      return;
    }

    const portraitRow = this.#documentRef.createElement(cfg.Tag.Div);
    portraitRow.className = cfg.Css.PortraitPreview;
    portraitRow.append(
      this.#buildPortraitElement({
        name: player.name,
        avatarToken: player.avatarToken,
        avatarInitials: player.avatarInitials,
        hasAvatar: player.hasAvatar === true,
        templateId: player.sourceTemplateId,
        avatarUpdatedAt: player.avatarUpdatedAt,
        isPlayer: true,
      }),
    );
    if (player.hasAvatar === true && player.sourceTemplateId !== null) {
      const linkedNote = this.#documentRef.createElement(cfg.Tag.Span);
      linkedNote.className = cfg.Css.Meta;
      linkedNote.textContent = cfg.Text.LinkedTemplateHint;
      portraitRow.append(linkedNote);
    }
    card.append(portraitRow);

    const identityGrid = this.#documentRef.createElement(cfg.Tag.Div);
    identityGrid.className = cfg.Css.GridTwo;

    const slugInput = this.#createTextControl({
      id: cfg.Ids.PlayerSlug,
      value: player.slug,
      disabled: isBusy,
      required: true,
      maxLength: limits.MaxSlugLength,
      placeholder: cfg.Text.SlugPlaceholder,
      onInput: (nextSlug) => {
        this.#playerSlugManual = true;
        player.slug = nextSlug;
        this.#onDraftMutated();
      },
    });
    const nameInput = this.#createTextControl({
      id: cfg.Ids.PlayerName,
      value: player.name,
      disabled: isBusy,
      required: true,
      maxLength: limits.MaxNameLength,
      placeholder: cfg.Text.NamePlaceholder,
      onInput: (nextName) => {
        player.name = nextName;
        if (!this.#playerSlugManual) {
          player.slug = BuilderDraftState.normalizeSlug(nextName, cfg.Empty);
          slugInput.value = player.slug;
        }
        this.#onDraftMutated();
      },
    });
    identityGrid.append(
      this.#createField(cfg.Text.NameLabel, nameInput, { required: true }),
      this.#createField(cfg.Text.SlugLabel, slugInput, { required: true }),
    );
    card.append(identityGrid);

    const metaGrid = this.#documentRef.createElement(cfg.Tag.Div);
    metaGrid.className = cfg.Css.GridTwo;
    metaGrid.append(
      this.#createField(
        cfg.Text.AliasesLabel,
        this.#createTextControl({
          id: cfg.Ids.PlayerAliases,
          value: player.aliasesText,
          disabled: isBusy,
          placeholder: cfg.Text.AliasesPlaceholder,
          onInput: (nextVal) => {
            player.aliasesText = nextVal;
            this.#onDraftMutated();
          },
        }),
      ),
      this.#createField(
        cfg.Text.AvatarTokenLabel,
        this.#createSelect({
          id: cfg.Ids.PlayerAvatarToken,
          value: BuilderDraftState.ValidAvatarTokens.has(player.avatarToken)
            ? player.avatarToken
            : cfg.DefaultAvatarToken,
          options: BuilderDraftState.AvatarTokens,
          disabled: isBusy,
          onChange: (nextToken) => {
            player.avatarToken = nextToken;
            this.#onDraftMutated();
            this.#onRerender(cfg.Ids.PlayerAvatarToken);
          },
        }),
      ),
      this.#createField(
        cfg.Text.AvatarInitialsLabel,
        this.#createTextControl({
          id: cfg.Ids.PlayerAvatarInitials,
          value: player.avatarInitials,
          disabled: isBusy,
          maxLength: limits.MaxInitialsLength,
          placeholder: cfg.Text.AvatarInitialsPlaceholder,
          onInput: (nextInitials) => {
            player.avatarInitials = nextInitials;
            this.#onDraftMutated();
          },
        }),
      ),
    );
    card.append(metaGrid);

    this.#renderCardGroups(card, {
      draft,
      character: player,
      isPlayer: true,
      idPrefix: cfg.Ids.PlayerCardFieldPrefix,
      regenPrefix: cfg.Ids.PlayerRegenPrefix,
      groupPrefix: cfg.Ids.PlayerGroupPrefix,
      actionScope: cfg.RolePlayer,
      disabled: isBusy,
    });

    stack.append(card);
    container.replaceChildren(stack);
  }

  /**
   * @param {HTMLElement} container
   * @param {Record<string, unknown>} draft
   * @param {{disabled?: boolean}} [options]
   * @returns {void}
   */
  renderCast(container, draft, { disabled = false } = {}) {
    if (this.#documentRef === null || container === null) {
      return;
    }
    const cfg = BuilderCharactersSection.Settings;
    const limits = BuilderDraftState.Limits;
    const isBusy = disabled || this.#busyActionKey !== null || this.#savingLib;
    const isSolo = draft.campaignType === BuilderDraftState.CampaignType.Solo;

    const stack = this.#documentRef.createElement(cfg.Tag.Div);
    stack.className = cfg.Css.Stack;

    const topCard = this.#documentRef.createElement(cfg.Tag.Section);
    topCard.className = cfg.Css.Card;

    const header = this.#documentRef.createElement(cfg.Tag.Div);
    header.className = cfg.Css.SectionHeader;
    const heading = this.#documentRef.createElement(cfg.Tag.HeadingThree);
    heading.className = cfg.Css.SectionTitle;
    heading.textContent = `${cfg.Text.CastHeading} (${draft.cast.length})`;

    const headerActions = this.#documentRef.createElement(cfg.Tag.Div);
    headerActions.className = cfg.Css.HeaderActions;

    const libToggleBtn = this.#createButton(cfg.Text.AddFromLibrary, {
      id: cfg.Ids.CastLibraryToggle,
      compact: true,
      disabled: isBusy,
      onClick: () => {
        const picker = this.#pickers[cfg.RoleCast];
        picker.open = !picker.open;
        this.#onRerender(cfg.Ids.CastLibraryToggle);
        if (picker.open) {
          void this.#loadPickerPage(cfg.RoleCast, draft, { append: false });
        }
      },
    });
    libToggleBtn.setAttribute(
      cfg.Attr.AriaExpanded,
      this.#pickers[cfg.RoleCast].open ? cfg.Attr.True : cfg.Attr.False,
    );

    const aiToggleBtn = this.#createButton(cfg.Text.AiGenerateCast, {
      id: cfg.Ids.CastAiToggle,
      compact: true,
      disabled: isBusy,
      onClick: () => {
        this.#castAiOpen = !this.#castAiOpen;
        this.#onRerender(cfg.Ids.CastAiToggle);
      },
    });
    aiToggleBtn.setAttribute(cfg.Attr.AriaExpanded, this.#castAiOpen ? cfg.Attr.True : cfg.Attr.False);

    const addBlankBtn = this.#createButton(cfg.Text.NewCastMember, {
      id: cfg.Ids.CastAddBlankBtn,
      compact: true,
      disabled: isBusy,
      onClick: () => {
        const blank = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
        const takenSlugs = this.#collectTakenSlugs(draft, null);
        blank.slug = BuilderDraftState.deduplicateSlug(cfg.Empty, takenSlugs);
        draft.cast.push(blank);
        const newIndex = draft.cast.length - cfg.One;
        this.#expandedCastIndices.add(newIndex);
        this.#onDraftMutated();
        this.#onRerender(`${cfg.Ids.CastNamePrefix}${newIndex}`);
      },
    });

    headerActions.append(libToggleBtn, aiToggleBtn, addBlankBtn);
    header.append(heading, headerActions);
    topCard.append(header);

    if (isSolo) {
      const soloNotice = this.#documentRef.createElement(cfg.Tag.Paragraph);
      soloNotice.className = cfg.Css.AlertInfo;
      soloNotice.textContent = cfg.Text.SoloCastNotice;
      topCard.append(soloNotice);
    }

    this.#renderLibraryPicker(topCard, {
      mode: cfg.RoleCast,
      draft,
      disabled: isBusy,
      crossRoleLabel: cfg.Text.IncludePlayerPersonas,
      actionLabel: cfg.Text.AddTemplate,
      onPick: (templateData) => {
        const takenSlugs = this.#collectTakenSlugs(draft, null);
        const cloned = BuilderCharactersSection.#characterFromTemplate(templateData, {
          isPlayer: false,
          takenSlugs,
        });
        draft.cast.push(cloned);
        const newIndex = draft.cast.length - cfg.One;
        this.#expandedCastIndices.add(newIndex);
        this.#castSlugManual.add(newIndex);
        this.#onDraftMutated();
        this.#onAlert(cfg.Text.AddedCastSuccess, cfg.BannerLevel.Success);
        this.#onRerender(`${cfg.Ids.CastCardPrefix}${newIndex}`);
      },
    });

    if (this.#castAiOpen) {
      const aiPanel = this.#documentRef.createElement(cfg.Tag.Div);
      aiPanel.className = cfg.Css.PickerPanel;
      const aiGrid = this.#documentRef.createElement(cfg.Tag.Div);
      aiGrid.className = cfg.Css.GridTwo;
      aiGrid.append(
        this.#createField(
          cfg.Text.CastConceptLabel,
          this.#createTextControl({
            id: cfg.Ids.CastConcept,
            value: this.#castConcept,
            disabled: isBusy,
            multiline: true,
            rows: cfg.CompactRows,
            placeholder: cfg.Text.CastConceptPlaceholder,
            onInput: (nextVal) => {
              this.#castConcept = nextVal;
            },
          }),
        ),
        this.#createField(
          cfg.Text.TierLabel,
          this.#createSelect({
            id: cfg.Ids.CastGenerateTier,
            value: this.#castGenerateTier,
            options: BuilderDraftState.TierOptions,
            disabled: isBusy,
            onChange: (nextTier) => {
              this.#castGenerateTier = nextTier;
            },
          }),
        ),
      );
      const aiActions = this.#documentRef.createElement(cfg.Tag.Div);
      aiActions.className = cfg.Css.ActionsEnd;
      aiActions.append(
        this.#createButton(cfg.Text.GenerateCast, {
          id: cfg.Ids.GenerateCastBtn,
          variant: cfg.Variant.Primary,
          disabled: isBusy,
          busy: this.#busyActionKey === cfg.RoleCast,
          busyLabel: cfg.Text.Generating,
          onClick: async () => {
            if (this.#busyActionKey !== null) {
              return;
            }
            const gen = ++this.#generation;
            this.#abortController(this.#aiAbort);
            const controller = new AbortController();
            this.#aiAbort = controller;
            this.#busyActionKey = cfg.RoleCast;
            this.#onRerender(cfg.Ids.GenerateCastBtn);
            try {
              const modelOverride = draft.generatorModelOverride.trim();
              const generated = await this.#api.generateCharacter(
                {
                  scenario: BuilderDraftState.buildScenarioContext(draft, {
                    includeSecretPremise: false,
                    includeProseSettings: false,
                  }),
                  player: BuilderDraftState.buildPlayerContext(draft),
                  existingCast: BuilderDraftState.buildCastContext(draft),
                  concept: this.#castConcept.trim(),
                  tier: this.#castGenerateTier,
                  modelOverride: modelOverride.length > cfg.Zero ? modelOverride : null,
                },
                { signal: controller.signal },
              );
              if (gen !== this.#generation || !this.#isOpenCheck()) {
                return;
              }
              const takenSlugs = this.#collectTakenSlugs(draft, null);
              const member = BuilderDraftState.createEmptyCharacter({
                isPlayer: false,
                tier: generated?.tier === BuilderDraftState.Tier.Recurring
                  ? BuilderDraftState.Tier.Recurring
                  : BuilderDraftState.Tier.Main,
              });
              member.name = typeof generated?.name === cfg.ValueType.String ? generated.name : cfg.Empty;
              const rawSlug = typeof generated?.slug === cfg.ValueType.String && generated.slug.trim().length > cfg.Zero
                ? generated.slug
                : member.name;
              member.slug = BuilderDraftState.deduplicateSlug(rawSlug, takenSlugs);
              member.aliasesText = Array.isArray(generated?.aliases)
                ? generated.aliases.filter((aliasVal) => typeof aliasVal === cfg.ValueType.String).join(cfg.CommaSpace)
                : cfg.Empty;
              if (generated?.card !== null && typeof generated?.card === cfg.ValueType.Object) {
                for (const fieldDef of BuilderDraftState.CardFieldDefs) {
                  if (typeof generated.card[fieldDef.name] === cfg.ValueType.String) {
                    member.card[fieldDef.name] = generated.card[fieldDef.name];
                  }
                }
                if (Array.isArray(generated.card.speechExamples)) {
                  member.speechExamples = generated.card.speechExamples.filter(
                    (exampleVal) => typeof exampleVal === cfg.ValueType.String,
                  );
                }
              }
              if (Array.isArray(generated?.lorebookEntries)) {
                member.lorebookEntries = generated.lorebookEntries
                  .filter((entry) => entry !== null && typeof entry === cfg.ValueType.Object)
                  .map((entry) => ({
                    kind: typeof entry.kind === cfg.ValueType.String ? entry.kind : BuilderDraftState.LorebookKind.Status,
                    about: typeof entry.about === cfg.ValueType.String ? entry.about : null,
                    text: typeof entry.text === cfg.ValueType.String ? entry.text : cfg.Empty,
                  }));
              }
              if (Array.isArray(generated?.presetRelationships)) {
                member.presetRelationships = BuilderDraftState.normalizePresetRelationships(
                  generated.presetRelationships,
                );
              }
              draft.cast.push(member);
              const newIndex = draft.cast.length - cfg.One;
              this.#expandedCastIndices.add(newIndex);
              this.#castSlugManual.add(newIndex);
              this.#busyActionKey = null;
              this.#onDraftMutated();
              this.#onAlert(cfg.Text.GeneratedCastSuccess, cfg.BannerLevel.Success);
              this.#onRerender(`${cfg.Ids.CastNamePrefix}${newIndex}`);
            } catch (genError) {
              if (gen !== this.#generation || !this.#isOpenCheck()) {
                return;
              }
              this.#busyActionKey = null;
              if (genError instanceof Error && genError.name === cfg.AbortErrorName) {
                return;
              }
              this.#onAlert(ErrorText.of(genError), cfg.BannerLevel.Danger);
              this.#onRerender(cfg.Ids.GenerateCastBtn);
            } finally {
              if (this.#aiAbort === controller) {
                this.#aiAbort = null;
              }
            }
          },
        }),
      );
      aiPanel.append(aiGrid, aiActions);
      topCard.append(aiPanel);
    }

    if (draft.cast.length === cfg.Zero) {
      const emptyNote = this.#documentRef.createElement(cfg.Tag.Paragraph);
      emptyNote.className = cfg.Css.Meta;
      emptyNote.textContent = cfg.Text.EmptyCast;
      topCard.append(emptyNote);
    } else {
      const castList = this.#documentRef.createElement(cfg.Tag.Div);
      castList.id = cfg.Ids.CastList;
      castList.className = cfg.Css.CardList;

      for (let castIndex = cfg.Zero; castIndex < draft.cast.length; castIndex += cfg.One) {
        const member = draft.cast[castIndex];
        const isExpanded = this.#expandedCastIndices.has(castIndex);
        const saveKey = `${cfg.RoleCast}${cfg.Hyphen}${castIndex}`;

        const memberCard = this.#documentRef.createElement(cfg.Tag.Div);
        memberCard.id = `${cfg.Ids.CastCardPrefix}${castIndex}`;
        memberCard.className = cfg.Css.CastCard;

        const cardHeader = this.#documentRef.createElement(cfg.Tag.Div);
        cardHeader.className = cfg.Css.CharHeader;

        const identity = this.#documentRef.createElement(cfg.Tag.Div);
        identity.className = cfg.Css.CharIdentity;
        identity.append(
          this.#buildPortraitElement({
            name: member.name,
            avatarToken: member.avatarToken,
            avatarInitials: member.avatarInitials,
            hasAvatar: member.hasAvatar === true,
            templateId: member.sourceTemplateId,
            avatarUpdatedAt: member.avatarUpdatedAt,
            isPlayer: false,
          }),
        );

        const titleCol = this.#documentRef.createElement(cfg.Tag.Div);
        const titleEl = this.#documentRef.createElement(cfg.Tag.Span);
        titleEl.className = cfg.Css.ItemTitle;
        const displayName = member.name.trim() || cfg.Text.UnnamedCharacter;
        titleEl.textContent = member.slug.trim().length > cfg.Zero
          ? `${displayName} (${cfg.AtPrefix}${member.slug.trim()})`
          : displayName;
        const badgesRow = this.#documentRef.createElement(cfg.Tag.Div);
        badgesRow.className = cfg.Css.HeaderActions;
        const tierBadge = this.#documentRef.createElement(cfg.Tag.Span);
        tierBadge.className = cfg.Css.TagPill;
        tierBadge.textContent = member.tier;
        const presentBadge = this.#documentRef.createElement(cfg.Tag.Span);
        presentBadge.className = cfg.Css.TagPill;
        presentBadge.textContent = member.present ? cfg.Text.PresentTag : cfg.Text.OffstageTag;
        badgesRow.append(tierBadge, presentBadge);
        titleCol.append(titleEl, badgesRow);
        identity.append(titleCol);

        const actions = this.#documentRef.createElement(cfg.Tag.Div);
        actions.className = cfg.Css.HeaderActions;
        actions.append(
          this.#createButton(isExpanded ? cfg.Text.Collapse : cfg.Text.Edit, {
            id: `${cfg.Ids.CastEditPrefix}${castIndex}`,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              if (this.#expandedCastIndices.has(castIndex)) {
                this.#expandedCastIndices.delete(castIndex);
              } else {
                this.#expandedCastIndices.add(castIndex);
              }
              this.#onRerender(`${cfg.Ids.CastEditPrefix}${castIndex}`);
            },
          }),
          this.#createButton(cfg.Text.SaveToLibrary, {
            id: `${cfg.Ids.CastSaveLibraryTogglePrefix}${castIndex}`,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              if (this.#saveLibTargetKey === saveKey) {
                this.#saveLibTargetKey = null;
              } else {
                this.#saveLibTargetKey = saveKey;
                this.#saveLibLabel = member.name.trim();
              }
              this.#onRerender(`${cfg.Ids.CastSaveLibraryTogglePrefix}${castIndex}`);
            },
          }),
          this.#createButton(cfg.Text.Remove, {
            id: `${cfg.Ids.CastRemovePrefix}${castIndex}`,
            variant: cfg.Variant.Danger,
            disabled: isBusy,
            onClick: () => {
              draft.cast.splice(castIndex, cfg.One);
              const nextExpanded = new Set();
              for (const existingIdx of this.#expandedCastIndices) {
                if (existingIdx < castIndex) {
                  nextExpanded.add(existingIdx);
                } else if (existingIdx > castIndex) {
                  nextExpanded.add(existingIdx - cfg.One);
                }
              }
              this.#expandedCastIndices = nextExpanded;
              const nextManual = new Set();
              for (const existingIdx of this.#castSlugManual) {
                if (existingIdx < castIndex) {
                  nextManual.add(existingIdx);
                } else if (existingIdx > castIndex) {
                  nextManual.add(existingIdx - cfg.One);
                }
              }
              this.#castSlugManual = nextManual;
              const nextLoreDrafts = new Map();
              for (const [entryIdx, entryDraft] of this.#castLoreDrafts.entries()) {
                if (entryIdx < castIndex) {
                  nextLoreDrafts.set(entryIdx, entryDraft);
                } else if (entryIdx > castIndex) {
                  nextLoreDrafts.set(entryIdx - cfg.One, entryDraft);
                }
              }
              this.#castLoreDrafts = nextLoreDrafts;
              const castSavePrefix = `${cfg.RoleCast}${cfg.Hyphen}`;
              if (this.#saveLibTargetKey === saveKey) {
                this.#saveLibTargetKey = null;
              } else if (
                typeof this.#saveLibTargetKey === cfg.ValueType.String &&
                this.#saveLibTargetKey.startsWith(castSavePrefix)
              ) {
                const targetIdx = Number.parseInt(
                  this.#saveLibTargetKey.slice(castSavePrefix.length),
                  limits.DecimalRadix,
                );
                if (Number.isInteger(targetIdx) && targetIdx > castIndex) {
                  this.#saveLibTargetKey = `${castSavePrefix}${targetIdx - cfg.One}`;
                }
              }
              this.#openKeys = this.#reindexGroupKeySet(this.#openKeys, castIndex);
              this.#initializedGroupKeys = this.#reindexGroupKeySet(this.#initializedGroupKeys, castIndex);
              this.#onDraftMutated();
              this.#onRerender();
            },
          }),
        );
        cardHeader.append(identity, actions);
        memberCard.append(cardHeader);

        if (this.#saveLibTargetKey === saveKey) {
          this.#renderSaveToLibraryForm(memberCard, {
            targetKey: saveKey,
            role: cfg.RoleCast,
            character: member,
            disabled: isBusy,
          });
        }

        if (isExpanded) {
          const idGrid = this.#documentRef.createElement(cfg.Tag.Div);
          idGrid.className = cfg.Css.GridTwo;

          /**
           * @returns {void}
           */
          const syncCardTitle = () => {
            const nextDisplayName = member.name.trim() || cfg.Text.UnnamedCharacter;
            const nextSlugText = member.slug.trim();
            titleEl.textContent = nextSlugText.length > cfg.Zero
              ? `${nextDisplayName} (${cfg.AtPrefix}${nextSlugText})`
              : nextDisplayName;
          };

          const slugInput = this.#createTextControl({
            id: `${cfg.Ids.CastSlugPrefix}${castIndex}`,
            value: member.slug,
            disabled: isBusy,
            required: true,
            maxLength: limits.MaxSlugLength,
            placeholder: cfg.Text.SlugPlaceholder,
            onInput: (nextSlug) => {
              this.#castSlugManual.add(castIndex);
              member.slug = nextSlug;
              syncCardTitle();
              this.#onDraftMutated();
            },
          });
          const nameInput = this.#createTextControl({
            id: `${cfg.Ids.CastNamePrefix}${castIndex}`,
            value: member.name,
            disabled: isBusy,
            required: true,
            maxLength: limits.MaxNameLength,
            placeholder: cfg.Text.NamePlaceholder,
            onInput: (nextName) => {
              member.name = nextName;
              if (!this.#castSlugManual.has(castIndex)) {
                const takenSlugs = this.#collectTakenSlugs(draft, castIndex);
                member.slug = BuilderDraftState.deduplicateSlug(nextName, takenSlugs);
                slugInput.value = member.slug;
              }
              syncCardTitle();
              this.#onDraftMutated();
            },
          });
          idGrid.append(
            this.#createField(cfg.Text.NameLabel, nameInput, { required: true }),
            this.#createField(cfg.Text.SlugLabel, slugInput, { required: true }),
          );
          memberCard.append(idGrid);

          const metaGrid = this.#documentRef.createElement(cfg.Tag.Div);
          metaGrid.className = cfg.Css.GridTwo;
          metaGrid.append(
            this.#createField(
              cfg.Text.AliasesLabel,
              this.#createTextControl({
                id: `${cfg.Ids.CastAliasesPrefix}${castIndex}`,
                value: member.aliasesText,
                disabled: isBusy,
                placeholder: cfg.Text.AliasesPlaceholder,
                onInput: (nextVal) => {
                  member.aliasesText = nextVal;
                  this.#onDraftMutated();
                },
              }),
            ),
            this.#createField(
              cfg.Text.TierLabel,
              this.#createSelect({
                id: `${cfg.Ids.CastTierPrefix}${castIndex}`,
                value: member.tier,
                options: BuilderDraftState.TierOptions,
                disabled: isBusy,
                onChange: (nextTier) => {
                  member.tier = nextTier;
                  tierBadge.textContent = nextTier;
                  this.#onDraftMutated();
                },
              }),
            ),
            this.#createField(
              cfg.Text.AvatarTokenLabel,
              this.#createSelect({
                id: `${cfg.Ids.CastAvatarTokenPrefix}${castIndex}`,
                value: BuilderDraftState.ValidAvatarTokens.has(member.avatarToken)
                  ? member.avatarToken
                  : cfg.DefaultAvatarToken,
                options: BuilderDraftState.AvatarTokens,
                disabled: isBusy,
                onChange: (nextToken) => {
                  member.avatarToken = nextToken;
                  this.#onDraftMutated();
                  this.#onRerender(`${cfg.Ids.CastAvatarTokenPrefix}${castIndex}`);
                },
              }),
            ),
            this.#createField(
              cfg.Text.AvatarInitialsLabel,
              this.#createTextControl({
                id: `${cfg.Ids.CastAvatarInitialsPrefix}${castIndex}`,
                value: member.avatarInitials,
                disabled: isBusy,
                maxLength: limits.MaxInitialsLength,
                placeholder: cfg.Text.AvatarInitialsPlaceholder,
                onInput: (nextInitials) => {
                  member.avatarInitials = nextInitials;
                  this.#onDraftMutated();
                },
              }),
            ),
          );
          memberCard.append(
            metaGrid,
            this.#createCheckboxRow({
              id: `${cfg.Ids.CastPresentPrefix}${castIndex}`,
              label: cfg.Text.PresentLabel,
              checked: member.present !== false,
              disabled: isBusy,
              onChange: (checked) => {
                member.present = checked;
                presentBadge.textContent = checked ? cfg.Text.PresentTag : cfg.Text.OffstageTag;
                this.#onDraftMutated();
              },
            }),
          );

          this.#renderCardGroups(memberCard, {
            draft,
            character: member,
            isPlayer: false,
            idPrefix: `${cfg.Ids.CastCardFieldPrefix}${castIndex}${cfg.Hyphen}`,
            regenPrefix: `${cfg.Ids.CastRegenPrefix}${castIndex}${cfg.Hyphen}`,
            groupPrefix: `${cfg.Ids.CastGroupPrefix}${castIndex}${cfg.Hyphen}`,
            actionScope: `${cfg.RoleCast}${cfg.Hyphen}${castIndex}`,
            disabled: isBusy,
          });

          const examplesGroup = this.#documentRef.createElement(cfg.Tag.Div);
          examplesGroup.className = cfg.Css.FieldGroup;
          const examplesHead = this.#documentRef.createElement(cfg.Tag.Div);
          examplesHead.className = cfg.Css.ActionsSplit;
          const examplesLabel = this.#documentRef.createElement(cfg.Tag.Span);
          examplesLabel.className = cfg.Css.FieldLabel;
          examplesLabel.textContent = cfg.Text.SpeechExamplesLabel;
          const speechActionKey = `${cfg.RoleCast}${cfg.Hyphen}${castIndex}${cfg.Hyphen}${cfg.SpeechExampleField}`;
          examplesHead.append(
            examplesLabel,
            this.#createButton(cfg.Text.Regen, {
              id: `${cfg.Ids.CastRegenExamplePrefix}${castIndex}`,
              compact: true,
              disabled: isBusy,
              busy: this.#busyActionKey === speechActionKey,
              busyLabel: cfg.Text.Regenerating,
              onClick: () => {
                void this.#regenerateField(draft, member, {
                  isPlayer: false,
                  fieldName: cfg.SpeechExampleField,
                  actionKey: speechActionKey,
                  focusId: `${cfg.Ids.CastRegenExamplePrefix}${castIndex}`,
                });
              },
            }),
          );
          examplesGroup.append(examplesHead);

          for (let exIdx = cfg.Zero; exIdx < member.speechExamples.length; exIdx += cfg.One) {
            const exRow = this.#documentRef.createElement(cfg.Tag.Div);
            exRow.className = cfg.Css.HookRow;
            exRow.append(
              this.#createTextControl({
                id: `${cfg.Ids.CastExampleInputPrefix}${castIndex}${cfg.Hyphen}${exIdx}`,
                value: member.speechExamples[exIdx],
                disabled: isBusy,
                placeholder: cfg.Text.SpeechExamplePlaceholder,
                onInput: (nextVal) => {
                  member.speechExamples[exIdx] = nextVal;
                  this.#onDraftMutated();
                },
              }),
              this.#createButton(cfg.Text.Remove, {
                id: `${cfg.Ids.CastExampleRemovePrefix}${castIndex}${cfg.Hyphen}${exIdx}`,
                variant: cfg.Variant.Danger,
                disabled: isBusy,
                onClick: () => {
                  member.speechExamples.splice(exIdx, cfg.One);
                  this.#onDraftMutated();
                  this.#onRerender();
                },
              }),
            );
            examplesGroup.append(exRow);
          }
          examplesGroup.append(
            this.#createButton(cfg.Text.AddExample, {
              id: `${cfg.Ids.CastExampleAddPrefix}${castIndex}`,
              compact: true,
              disabled: isBusy,
              onClick: () => {
                member.speechExamples.push(cfg.Empty);
                this.#onDraftMutated();
                this.#onRerender(
                  `${cfg.Ids.CastExampleInputPrefix}${castIndex}${cfg.Hyphen}${member.speechExamples.length - cfg.One}`,
                );
              },
            }),
          );
          memberCard.append(examplesGroup);

          const loreGroup = this.#documentRef.createElement(cfg.Tag.Div);
          loreGroup.className = cfg.Css.FieldGroup;
          const loreTitle = this.#documentRef.createElement(cfg.Tag.Span);
          loreTitle.className = cfg.Css.FieldLabel;
          loreTitle.textContent = `${cfg.Text.LorebookLabel} (${member.lorebookEntries.length})`;
          loreGroup.append(loreTitle);

          if (member.lorebookEntries.length > cfg.Zero) {
            const loreList = this.#documentRef.createElement(cfg.Tag.Div);
            loreList.id = `${cfg.Ids.CastLoreListPrefix}${castIndex}`;
            loreList.className = cfg.Css.CardList;
            for (let loreIdx = cfg.Zero; loreIdx < member.lorebookEntries.length; loreIdx += cfg.One) {
              const loreItem = member.lorebookEntries[loreIdx];
              const loreRow = this.#documentRef.createElement(cfg.Tag.Div);
              loreRow.className = cfg.Css.HookRow;
              const loreCopy = this.#documentRef.createElement(cfg.Tag.Span);
              loreCopy.className = cfg.Css.Copy;
              if (loreItem.kind === BuilderDraftState.LorebookKind.Knowledge) {
                const trimmedTopic = typeof loreItem.about === cfg.ValueType.String ? loreItem.about.trim() : cfg.Empty;
                loreCopy.textContent = trimmedTopic.length > cfg.Zero
                  ? `${cfg.Text.LorebookKnowledgePrefix}${trimmedTopic}${cfg.ColonSpace}${loreItem.text}`
                  : `${cfg.Text.LorebookKnowledgeLabel}${cfg.ColonSpace}${loreItem.text}`;
              } else {
                const prefix = loreItem.kind === BuilderDraftState.LorebookKind.Relationship && loreItem.about
                  ? `${cfg.BracketOpen}${loreItem.kind}${cfg.ColonSpace}${loreItem.about}${cfg.BracketCloseSpace}`
                  : `${cfg.BracketOpen}${loreItem.kind}${cfg.BracketCloseSpace}`;
                loreCopy.textContent = `${prefix}${loreItem.text}`;
              }
              const removeLoreBtn = this.#createButton(cfg.Text.Remove, {
                id: `${cfg.Ids.CastLoreRemovePrefix}${castIndex}${cfg.Hyphen}${loreIdx}`,
                variant: cfg.Variant.Danger,
                disabled: isBusy,
                onClick: () => {
                  member.lorebookEntries.splice(loreIdx, cfg.One);
                  this.#onDraftMutated();
                  this.#onRerender();
                },
              });
              loreRow.append(loreCopy, removeLoreBtn);
              loreList.append(loreRow);
            }
            loreGroup.append(loreList);
          }

          if (!this.#castLoreDrafts.has(castIndex)) {
            this.#castLoreDrafts.set(castIndex, {
              kind: BuilderDraftState.LorebookKind.Status,
              about: cfg.Empty,
              text: cfg.Empty,
            });
          }
          const loreDraft = this.#castLoreDrafts.get(castIndex);

          const loreGrid = this.#documentRef.createElement(cfg.Tag.Div);
          loreGrid.className = cfg.Css.GridTwo;
          loreGrid.append(
            this.#createField(
              cfg.Text.LorebookKindLabel,
              this.#createSelect({
                id: `${cfg.Ids.CastLoreKindPrefix}${castIndex}`,
                value: loreDraft.kind,
                options: BuilderDraftState.LorebookKinds,
                disabled: isBusy,
                onChange: (nextKind) => {
                  loreDraft.kind = nextKind;
                  if (
                    nextKind !== BuilderDraftState.LorebookKind.Relationship &&
                    nextKind !== BuilderDraftState.LorebookKind.Knowledge
                  ) {
                    loreDraft.about = cfg.Empty;
                  }
                  this.#onRerender(`${cfg.Ids.CastLoreKindPrefix}${castIndex}`);
                },
              }),
            ),
          );
          const isRelationshipDraft = loreDraft.kind === BuilderDraftState.LorebookKind.Relationship;
          const isKnowledgeDraft = loreDraft.kind === BuilderDraftState.LorebookKind.Knowledge;
          if (isRelationshipDraft || isKnowledgeDraft) {
            loreGrid.append(
              this.#createField(
                isRelationshipDraft ? cfg.Text.LorebookAboutLabel : cfg.Text.LorebookTopicLabel,
                this.#createTextControl({
                  id: `${cfg.Ids.CastLoreAboutPrefix}${castIndex}`,
                  value: loreDraft.about,
                  disabled: isBusy,
                  required: isRelationshipDraft,
                  maxLength: limits.MaxLorebookAboutLength,
                  placeholder: isRelationshipDraft
                    ? cfg.Text.LorebookAboutPlaceholder
                    : cfg.Text.LorebookTopicPlaceholder,
                  onInput: (nextAbout) => {
                    loreDraft.about = nextAbout;
                  },
                }),
                { required: isRelationshipDraft },
              ),
            );
          }
          loreGroup.append(loreGrid);

          const loreAddRow = this.#documentRef.createElement(cfg.Tag.Div);
          loreAddRow.className = cfg.Css.HookRow;
          loreAddRow.append(
            this.#createTextControl({
              id: `${cfg.Ids.CastLoreTextPrefix}${castIndex}`,
              value: loreDraft.text,
              disabled: isBusy,
              placeholder: cfg.Text.LorebookTextPlaceholder,
              onInput: (nextText) => {
                loreDraft.text = nextText;
              },
            }),
            this.#createButton(cfg.Text.AddLorebookEntry, {
              id: `${cfg.Ids.CastLoreAddPrefix}${castIndex}`,
              compact: true,
              disabled: isBusy,
              onClick: () => {
                const cleanText = loreDraft.text.trim();
                if (cleanText.length === cfg.Zero) {
                  this.#onAlert(cfg.Errors.LorebookTextRequired, cfg.BannerLevel.Danger);
                  this.#onRerender(`${cfg.Ids.CastLoreTextPrefix}${castIndex}`);
                  return;
                }
                if (
                  Array.from(cleanText).length > limits.MaxLorebookTextLength ||
                  cfg.LorebookPatternSingleLine.test(cleanText)
                ) {
                  this.#onAlert(cfg.Errors.LorebookTextInvalid, cfg.BannerLevel.Danger);
                  this.#onRerender(`${cfg.Ids.CastLoreTextPrefix}${castIndex}`);
                  return;
                }
                let cleanAbout = null;
                if (loreDraft.kind === BuilderDraftState.LorebookKind.Relationship) {
                  cleanAbout = loreDraft.about.trim();
                  if (cleanAbout.length === cfg.Zero) {
                    this.#onAlert(cfg.Errors.LorebookAboutRequired, cfg.BannerLevel.Danger);
                    this.#onRerender(`${cfg.Ids.CastLoreAboutPrefix}${castIndex}`);
                    return;
                  }
                  if (
                    Array.from(cleanAbout).length > limits.MaxLorebookAboutLength ||
                    cfg.LorebookPatternSingleLine.test(cleanAbout)
                  ) {
                    this.#onAlert(cfg.Errors.LorebookAboutInvalid, cfg.BannerLevel.Danger);
                    this.#onRerender(`${cfg.Ids.CastLoreAboutPrefix}${castIndex}`);
                    return;
                  }
                  if (!cfg.NameCharPattern.test(cleanAbout)) {
                    this.#onAlert(cfg.Errors.LorebookAboutNeedsName, cfg.BannerLevel.Danger);
                    this.#onRerender(`${cfg.Ids.CastLoreAboutPrefix}${castIndex}`);
                    return;
                  }
                  const foldedAbout = cleanAbout.toLowerCase();
                  if (
                    member.lorebookEntries.some(
                      (entry) =>
                        entry.kind === BuilderDraftState.LorebookKind.Relationship &&
                        typeof entry.about === cfg.ValueType.String &&
                        entry.about.trim().toLowerCase() === foldedAbout,
                    )
                  ) {
                    this.#onAlert(cfg.Errors.LorebookDuplicateRelationship, cfg.BannerLevel.Danger);
                    this.#onRerender(`${cfg.Ids.CastLoreAboutPrefix}${castIndex}`);
                    return;
                  }
                } else if (loreDraft.kind === BuilderDraftState.LorebookKind.Knowledge) {
                  const trimmedAbout = loreDraft.about.trim();
                  if (trimmedAbout.length > cfg.Zero) {
                    if (
                      Array.from(trimmedAbout).length > limits.MaxLorebookAboutLength ||
                      cfg.LorebookPatternSingleLine.test(trimmedAbout)
                    ) {
                      this.#onAlert(cfg.Errors.LorebookAboutInvalid, cfg.BannerLevel.Danger);
                      this.#onRerender(`${cfg.Ids.CastLoreAboutPrefix}${castIndex}`);
                      return;
                    }
                    if (!cfg.NameCharPattern.test(trimmedAbout)) {
                      this.#onAlert(cfg.Errors.LorebookAboutNeedsName, cfg.BannerLevel.Danger);
                      this.#onRerender(`${cfg.Ids.CastLoreAboutPrefix}${castIndex}`);
                      return;
                    }
                    cleanAbout = trimmedAbout;
                  }
                } else if (
                  loreDraft.kind === BuilderDraftState.LorebookKind.Status &&
                  member.lorebookEntries.some((entry) => entry.kind === BuilderDraftState.LorebookKind.Status)
                ) {
                  this.#onAlert(cfg.Errors.LorebookDuplicateStatus, cfg.BannerLevel.Danger);
                  this.#onRerender(`${cfg.Ids.CastLoreKindPrefix}${castIndex}`);
                  return;
                }
                member.lorebookEntries.push({
                  kind: loreDraft.kind,
                  about: cleanAbout,
                  text: cleanText,
                });
                loreDraft.about = cfg.Empty;
                loreDraft.text = cfg.Empty;
                this.#onDraftMutated();
                this.#onRerender(`${cfg.Ids.CastLoreTextPrefix}${castIndex}`);
              },
            }),
          );
          loreGroup.append(loreAddRow);
          memberCard.append(loreGroup);
        }

        castList.append(memberCard);
      }
      topCard.append(castList);
    }

    stack.append(topCard);
    container.replaceChildren(stack);
  }

  /**
   * @param {Record<string, unknown>} templateData
   * @param {{isPlayer: boolean, takenSlugs: Set<string>}} options
   * @returns {Record<string, unknown>}
   */
  static #characterFromTemplate(templateData, { isPlayer, takenSlugs }) {
    const cfg = BuilderCharactersSection.Settings;
    const limits = BuilderDraftState.Limits;
    const base = BuilderDraftState.createEmptyCharacter({
      isPlayer,
      tier: templateData?.tier === BuilderDraftState.Tier.Recurring
        ? BuilderDraftState.Tier.Recurring
        : BuilderDraftState.Tier.Main,
    });
    base.name = typeof templateData?.name === cfg.ValueType.String ? templateData.name : cfg.Empty;
    const rawSlug = typeof templateData?.slug === cfg.ValueType.String && templateData.slug.trim().length > cfg.Zero
      ? templateData.slug.trim()
      : base.name;
    base.slug = isPlayer
      ? BuilderDraftState.normalizeSlug(rawSlug, BuilderDraftState.normalizeSlug(base.name))
      : BuilderDraftState.deduplicateSlug(rawSlug, takenSlugs);
    base.aliasesText = Array.isArray(templateData?.aliases)
      ? templateData.aliases.filter((aliasVal) => typeof aliasVal === cfg.ValueType.String).join(cfg.CommaSpace)
      : cfg.Empty;
    if (BuilderDraftState.ValidAvatarTokens.has(templateData?.avatarToken)) {
      base.avatarToken = templateData.avatarToken;
    }
    if (typeof templateData?.avatarInitials === cfg.ValueType.String) {
      base.avatarInitials = templateData.avatarInitials.slice(cfg.Zero, limits.MaxInitialsLength);
    }
    if (typeof templateData?.id === cfg.ValueType.String && templateData.id.trim().length > cfg.Zero) {
      base.sourceTemplateId = templateData.id.trim();
    }
    base.hasAvatar = templateData?.hasAvatar === true && base.sourceTemplateId !== null;
    base.avatarUpdatedAt = typeof templateData?.avatarUpdatedAt === cfg.ValueType.String
      ? templateData.avatarUpdatedAt
      : null;

    const rawCard = templateData?.card !== null && typeof templateData?.card === cfg.ValueType.Object
      ? templateData.card
      : {};
    for (const fieldDef of BuilderDraftState.CardFieldDefs) {
      base.card[fieldDef.name] = typeof rawCard[fieldDef.name] === cfg.ValueType.String
        ? rawCard[fieldDef.name]
        : cfg.Empty;
    }
    if (Array.isArray(rawCard.speechExamples)) {
      base.speechExamples = rawCard.speechExamples.filter((exampleVal) => typeof exampleVal === cfg.ValueType.String);
    }
    if (!isPlayer) {
      base.present = true;
      base.lorebookEntries = Array.isArray(templateData?.lorebookEntries)
        ? templateData.lorebookEntries
          .filter((entry) => entry !== null && typeof entry === cfg.ValueType.Object)
          .map((entry) => ({
            kind: typeof entry.kind === cfg.ValueType.String ? entry.kind : BuilderDraftState.LorebookKind.Status,
            about: typeof entry.about === cfg.ValueType.String ? entry.about : null,
            text: typeof entry.text === cfg.ValueType.String ? entry.text : cfg.Empty,
          }))
        : [];
      base.presetRelationships = BuilderDraftState.normalizePresetRelationships(
        templateData?.presetRelationships,
      );
    }
    return base;
  }

  /**
   * @param {HTMLElement} parent
   * @param {{mode: string, draft: Record<string, unknown>, disabled: boolean, crossRoleLabel: string, actionLabel: string, onPick: (templateData: object) => void}} config
   * @returns {void}
   */
  #renderLibraryPicker(parent, { mode, draft, disabled, crossRoleLabel, actionLabel, onPick }) {
    const cfg = BuilderCharactersSection.Settings;
    const picker = this.#pickers[mode];
    if (!picker.open) {
      return;
    }

    const panel = this.#documentRef.createElement(cfg.Tag.Div);
    panel.id = `${cfg.Ids.PickerPanelPrefix}${mode}`;
    panel.className = cfg.Css.PickerPanel;

    const controlsRow = this.#documentRef.createElement(cfg.Tag.Div);
    controlsRow.className = cfg.Css.ActionsSplit;

    const searchInput = this.#createTextControl({
      id: `${cfg.Ids.PickerSearchPrefix}${mode}`,
      value: picker.query,
      disabled,
      type: cfg.InputType.Search,
      placeholder: cfg.Text.PickerSearchPlaceholder,
      onInput: (nextQuery) => {
        picker.query = nextQuery;
        this.#clearPickerTimer(mode);
        picker.timer = setTimeout(() => {
          picker.timer = null;
          void this.#loadPickerPage(mode, draft, { append: false });
        }, this.#searchDebounceMs);
      },
    });
    const crossRoleCheck = this.#createCheckboxRow({
      id: `${cfg.Ids.PickerCrossRolePrefix}${mode}`,
      label: crossRoleLabel,
      checked: picker.includeCrossRole,
      disabled,
      onChange: (checked) => {
        picker.includeCrossRole = checked;
        void this.#loadPickerPage(mode, draft, { append: false });
      },
    });
    controlsRow.append(searchInput, crossRoleCheck);
    panel.append(controlsRow);

    if (picker.loading && picker.items.length === cfg.Zero) {
      const loadingNote = this.#documentRef.createElement(cfg.Tag.Paragraph);
      loadingNote.className = cfg.Css.Meta;
      loadingNote.textContent = cfg.Text.LoadingLibrary;
      panel.append(loadingNote);
    } else if (picker.items.length === cfg.Zero) {
      const emptyNote = this.#documentRef.createElement(cfg.Tag.Paragraph);
      emptyNote.className = cfg.Css.Meta;
      emptyNote.textContent = cfg.Text.EmptyLibrary;
      panel.append(emptyNote);
    } else {
      const list = this.#documentRef.createElement(cfg.Tag.Div);
      list.className = cfg.Css.PickerList;
      for (const item of picker.items) {
        const row = this.#documentRef.createElement(cfg.Tag.Div);
        row.className = cfg.Css.PickerItem;

        const identity = this.#documentRef.createElement(cfg.Tag.Div);
        identity.className = cfg.Css.CharIdentity;
        identity.append(
          this.#buildPortraitElement({
            name: item.name ?? item.label ?? cfg.Empty,
            avatarToken: item.avatarToken,
            avatarInitials: item.avatarInitials,
            hasAvatar: item.hasAvatar === true,
            templateId: item.id,
            avatarUpdatedAt: item.avatarUpdatedAt ?? null,
            isPlayer: item.role === cfg.RolePlayer,
          }),
        );
        const info = this.#documentRef.createElement(cfg.Tag.Div);
        const titleSpan = this.#documentRef.createElement(cfg.Tag.Span);
        titleSpan.className = cfg.Css.ItemTitle;
        titleSpan.textContent = item.label || item.name || cfg.Text.UnnamedCharacter;
        const metaSpan = this.#documentRef.createElement(cfg.Tag.Span);
        metaSpan.className = cfg.Css.Meta;
        const roleLabel = item.role === cfg.RolePlayer ? cfg.Text.RolePlayerBadge : cfg.Text.RoleCastBadge;
        metaSpan.textContent = item.name && item.name !== item.label
          ? `${item.name}${cfg.DotSep}${roleLabel}`
          : roleLabel;
        info.append(titleSpan, metaSpan);
        identity.append(info);

        const isPickingThis = picker.pickingId === item.id;
        const pickBtn = this.#createButton(actionLabel, {
          id: `${cfg.Ids.PickerPickPrefix}${mode}${cfg.Hyphen}${item.id}`,
          compact: true,
          disabled: disabled || picker.pickingId !== null,
          busy: isPickingThis,
          busyLabel: cfg.Text.Loading,
          onClick: async () => {
            if (picker.pickingId !== null) {
              return;
            }
            const gen = ++this.#generation;
            this.#abortController(this.#pickAbort);
            const controller = new AbortController();
            this.#pickAbort = controller;
            picker.pickingId = item.id;
            this.#onRerender();
            try {
              const response = await this.#api.getCharacterTemplate(item.id, { signal: controller.signal });
              if (gen !== this.#generation || !this.#isOpenCheck()) {
                return;
              }
              const fullTemplate = response?.characterTemplate ?? response ?? item;
              picker.pickingId = null;
              onPick(fullTemplate);
            } catch (pickError) {
              if (gen !== this.#generation || !this.#isOpenCheck()) {
                return;
              }
              picker.pickingId = null;
              if (pickError instanceof Error && pickError.name === cfg.AbortErrorName) {
                return;
              }
              this.#onAlert(ErrorText.of(pickError), cfg.BannerLevel.Danger);
              this.#onRerender();
            } finally {
              if (this.#pickAbort === controller) {
                this.#pickAbort = null;
              }
            }
          },
        });
        row.append(identity, pickBtn);
        list.append(row);
      }
      panel.append(list);

      if (picker.nextCursor !== null) {
        const footer = this.#documentRef.createElement(cfg.Tag.Div);
        footer.className = cfg.Css.ActionsEnd;
        footer.append(
          this.#createButton(cfg.Text.LoadMore, {
            id: `${cfg.Ids.PickerLoadMorePrefix}${mode}`,
            compact: true,
            disabled: disabled || picker.loadingMore,
            busy: picker.loadingMore,
            busyLabel: cfg.Text.Loading,
            onClick: () => {
              void this.#loadPickerPage(mode, draft, { append: true });
            },
          }),
        );
        panel.append(footer);
      }
    }

    parent.append(panel);
  }

  /**
   * @param {string} mode
   * @param {Record<string, unknown>} draft
   * @param {{append?: boolean}} [options]
   * @returns {Promise<void>}
   */
  async #loadPickerPage(mode, draft, { append = false } = {}) {
    const cfg = BuilderCharactersSection.Settings;
    const picker = this.#pickers[mode];
    if (!picker.open) {
      return;
    }
    const afterCursor = append ? picker.nextCursor : null;
    if (append && afterCursor === null) {
      return;
    }
    this.#abortController(picker.abort);
    const controller = new AbortController();
    picker.abort = controller;
    const seq = ++picker.seq;
    const gen = this.#generation;

    if (append) {
      picker.loadingMore = true;
    } else {
      picker.loading = true;
    }
    this.#onRerender();

    try {
      const roleFilter = picker.includeCrossRole ? null : mode;
      const queryTrimmed = picker.query.trim();
      const response = await this.#api.listCharacterTemplates({
        role: roleFilter,
        limit: cfg.PageLimit,
        after: afterCursor,
        q: queryTrimmed.length > cfg.Zero ? queryTrimmed : null,
        signal: controller.signal,
      });
      if (gen !== this.#generation || seq !== picker.seq || !this.#isOpenCheck() || !picker.open) {
        return;
      }
      const incoming = Array.isArray(response?.items) ? response.items : [];
      picker.items = append ? [...picker.items, ...incoming] : [...incoming];
      picker.total = Number.isInteger(response?.total) ? response.total : picker.items.length;
      picker.nextCursor = response?.nextCursor ?? null;
    } catch (listError) {
      if (gen !== this.#generation || seq !== picker.seq || !this.#isOpenCheck()) {
        return;
      }
      if (listError instanceof Error && listError.name === cfg.AbortErrorName) {
        return;
      }
      this.#onAlert(ErrorText.of(listError), cfg.BannerLevel.Danger);
    } finally {
      if (picker.abort === controller) {
        picker.abort = null;
      }
      if (gen === this.#generation && seq === picker.seq && this.#isOpenCheck()) {
        picker.loading = false;
        picker.loadingMore = false;
        this.#onRerender();
      }
    }
  }

  /**
   * @param {HTMLElement} parent
   * @param {{targetKey: string, role: string, character: Record<string, unknown>, disabled: boolean}} config
   * @returns {void}
   */
  #renderSaveToLibraryForm(parent, { targetKey, role, character, disabled }) {
    const cfg = BuilderCharactersSection.Settings;
    const formBox = this.#documentRef.createElement(cfg.Tag.Div);
    formBox.className = cfg.Css.SaveForm;

    const labelInput = this.#createTextControl({
      id: `${cfg.Ids.SaveLibLabelPrefix}${targetKey}`,
      value: this.#saveLibLabel,
      disabled,
      required: true,
      placeholder: cfg.Text.LibraryLabelPlaceholder,
      onInput: (nextVal) => {
        this.#saveLibLabel = nextVal;
      },
    });
    formBox.append(this.#createField(cfg.Text.LibraryLabelField, labelInput, { required: true }));

    const actionRow = this.#documentRef.createElement(cfg.Tag.Div);
    actionRow.className = cfg.Css.ActionsEnd;
    actionRow.append(
      this.#createButton(cfg.Text.Cancel, {
        id: `${cfg.Ids.SaveLibCancelPrefix}${targetKey}`,
        compact: true,
        disabled,
        onClick: () => {
          this.#saveLibTargetKey = null;
          this.#onRerender();
        },
      }),
      this.#createButton(cfg.Text.Save, {
        id: `${cfg.Ids.SaveLibSubmitPrefix}${targetKey}`,
        variant: cfg.Variant.Primary,
        compact: true,
        disabled,
        busy: this.#savingLib,
        busyLabel: cfg.Text.Saving,
        onClick: async () => {
          if (this.#savingLib) {
            return;
          }
          const cleanLabel = this.#saveLibLabel.trim();
          if (cleanLabel.length === cfg.Zero) {
            this.#onAlert(cfg.Errors.SaveLabelRequired, cfg.BannerLevel.Danger);
            this.#onRerender(`${cfg.Ids.SaveLibLabelPrefix}${targetKey}`);
            return;
          }
          const cleanName = character.name.trim();
          if (cleanName.length === cfg.Zero) {
            this.#onAlert(cfg.Errors.SaveNameRequired, cfg.BannerLevel.Danger);
            return;
          }
          const gen = ++this.#generation;
          this.#abortController(this.#saveLibAbort);
          const controller = new AbortController();
          this.#saveLibAbort = controller;
          this.#savingLib = true;
          this.#onRerender();

          try {
            const payload = {
              role,
              label: cleanLabel,
              name: cleanName,
              slug: character.slug.trim().length > cfg.Zero
                ? character.slug.trim()
                : BuilderDraftState.normalizeSlug(cleanName),
              aliases: BuilderDraftState.parseAliases(character.aliasesText),
              tier: role === cfg.RolePlayer
                ? BuilderDraftState.Tier.Main
                : (character.tier === BuilderDraftState.Tier.Recurring
                  ? BuilderDraftState.Tier.Recurring
                  : BuilderDraftState.Tier.Main),
              card: BuilderDraftState.buildCardPayload(character.card, character.speechExamples),
            };
            if (BuilderDraftState.ValidAvatarTokens.has(character.avatarToken)) {
              payload.avatarToken = character.avatarToken;
            }
            const cleanInitials = typeof character.avatarInitials === cfg.ValueType.String
              ? character.avatarInitials.trim()
              : cfg.Empty;
            if (cleanInitials.length > cfg.Zero) {
              payload.avatarInitials = cleanInitials;
            }
            if (role === cfg.RoleCast && Array.isArray(character.lorebookEntries)) {
              payload.lorebookEntries = BuilderDraftState.mapLorebookEntries(character.lorebookEntries);
            }
            if (role === cfg.RoleCast && Array.isArray(character.presetRelationships)) {
              payload.presetRelationships = BuilderDraftState.mapPresetRelationships(
                character.presetRelationships,
              );
            }
            await this.#api.createCharacterTemplate(payload, { signal: controller.signal });
            if (gen !== this.#generation || !this.#isOpenCheck()) {
              return;
            }
            this.#savingLib = false;
            this.#saveLibTargetKey = null;
            this.#onAlert(cfg.Text.SavedToLibrarySuccess, cfg.BannerLevel.Success);
            this.#onRerender();
          } catch (saveError) {
            if (gen !== this.#generation || !this.#isOpenCheck()) {
              return;
            }
            this.#savingLib = false;
            if (saveError instanceof Error && saveError.name === cfg.AbortErrorName) {
              return;
            }
            this.#onAlert(ErrorText.of(saveError), cfg.BannerLevel.Danger);
            this.#onRerender();
          } finally {
            if (this.#saveLibAbort === controller) {
              this.#saveLibAbort = null;
            }
          }
        },
      }),
    );
    formBox.append(actionRow);
    parent.append(formBox);
  }

  /**
   * @param {HTMLElement} parent
   * @param {{draft: Record<string, unknown>, character: Record<string, unknown>, isPlayer: boolean, idPrefix: string, regenPrefix: string, groupPrefix: string, actionScope: string, disabled: boolean}} config
   * @returns {void}
   */
  #renderCardGroups(
    parent,
    { draft, character, isPlayer, idPrefix, regenPrefix, groupPrefix, actionScope, disabled },
  ) {
    const cfg = BuilderCharactersSection.Settings;
    const groupsWrap = this.#documentRef.createElement(cfg.Tag.Div);
    groupsWrap.className = cfg.Css.CardGroups;

    for (const groupDef of BuilderDraftState.CardGroups) {
      const visibleFields = isPlayer
        ? groupDef.fields.filter((fieldDef) => fieldDef.inPlayer)
        : groupDef.fields;
      if (visibleFields.length === cfg.Zero) {
        continue;
      }
      const sectionKey = `${groupPrefix}${groupDef.key}`;
      if (
        groupDef.key === BuilderDraftState.CardGroups[cfg.Zero].key &&
        !this.#initializedGroupKeys.has(sectionKey)
      ) {
        this.#initializedGroupKeys.add(sectionKey);
        this.#openKeys.add(sectionKey);
      }
      const collapsible = CollapsibleSection.build({
        documentRef: this.#documentRef,
        id: sectionKey,
        key: sectionKey,
        title: groupDef.title,
        openKeys: this.#openKeys,
      });

      for (const fieldDef of visibleFields) {
        const control = this.#createTextControl({
          id: `${idPrefix}${fieldDef.name}`,
          value: character.card[fieldDef.name] ?? cfg.Empty,
          disabled,
          multiline: !fieldDef.single,
          rows: cfg.CompactRows,
          onInput: (nextVal) => {
            character.card[fieldDef.name] = nextVal;
            this.#onDraftMutated();
          },
        });
        const fieldRow = this.#documentRef.createElement(cfg.Tag.Div);
        fieldRow.className = cfg.Css.FieldRow;
        const actionKey = `${actionScope}${cfg.Hyphen}${fieldDef.name}`;
        const regenBtn = this.#createButton(cfg.Text.Regen, {
          id: `${regenPrefix}${fieldDef.name}`,
          compact: true,
          disabled,
          busy: this.#busyActionKey === actionKey,
          busyLabel: cfg.Text.Regenerating,
          onClick: () => {
            void this.#regenerateField(draft, character, {
              isPlayer,
              fieldName: fieldDef.name,
              actionKey,
              focusId: `${idPrefix}${fieldDef.name}`,
            });
          },
        });
        fieldRow.append(control, regenBtn);
        const fieldGroup = this.#createField(fieldDef.label, fieldRow);
        const labelEl = fieldGroup.querySelector(cfg.Tag.Label);
        if (labelEl !== null) {
          labelEl.setAttribute(cfg.Attr.For, control.id);
        }
        collapsible.content.append(fieldGroup);
      }

      groupsWrap.append(collapsible.details);
    }

    parent.append(groupsWrap);
  }

  /**
   * @param {Record<string, unknown>} draft
   * @param {Record<string, unknown>} targetCharacter
   * @param {{isPlayer: boolean, fieldName: string, actionKey: string, focusId: string}} options
   * @returns {Promise<void>}
   */
  async #regenerateField(draft, targetCharacter, { isPlayer, fieldName, actionKey, focusId }) {
    const cfg = BuilderCharactersSection.Settings;
    if (this.#busyActionKey !== null) {
      return;
    }
    const gen = ++this.#generation;
    this.#abortController(this.#aiAbort);
    const controller = new AbortController();
    this.#aiAbort = controller;
    this.#busyActionKey = actionKey;
    this.#onRerender(focusId);

    try {
      const modelOverride = draft.generatorModelOverride.trim();
      const characterDraft = {
        name: targetCharacter.name.trim(),
        slug: targetCharacter.slug.trim(),
        aliases: BuilderDraftState.parseAliases(targetCharacter.aliasesText),
        tier: targetCharacter.tier,
        card: BuilderDraftState.buildCardPayload(targetCharacter.card, targetCharacter.speechExamples),
      };
      const regenerated = await this.#api.regenerateCharacterField(
        {
          scenario: BuilderDraftState.buildScenarioContext(draft, {
            includeSecretPremise: isPlayer,
            includeProseSettings: false,
          }),
          player: isPlayer ? null : BuilderDraftState.buildPlayerContext(draft),
          characterDraft,
          fieldName,
          guidance: cfg.Empty,
          modelOverride: modelOverride.length > cfg.Zero ? modelOverride : null,
        },
        { signal: controller.signal },
      );
      if (gen !== this.#generation || !this.#isOpenCheck()) {
        return;
      }
      const nextValue = typeof regenerated?.value === cfg.ValueType.String ? regenerated.value : cfg.Empty;
      if (fieldName === cfg.SpeechExampleField) {
        if (nextValue.length > cfg.Zero) {
          if (targetCharacter.speechExamples.length === cfg.Zero) {
            targetCharacter.speechExamples.push(nextValue);
          } else {
            targetCharacter.speechExamples[cfg.Zero] = nextValue;
          }
        }
      } else {
        targetCharacter.card[fieldName] = nextValue;
      }
      this.#busyActionKey = null;
      this.#onDraftMutated();
      this.#onRerender(focusId);
    } catch (regenError) {
      if (gen !== this.#generation || !this.#isOpenCheck()) {
        return;
      }
      this.#busyActionKey = null;
      if (regenError instanceof Error && regenError.name === cfg.AbortErrorName) {
        return;
      }
      this.#onAlert(ErrorText.of(regenError), cfg.BannerLevel.Danger);
      this.#onRerender(focusId);
    } finally {
      if (this.#aiAbort === controller) {
        this.#aiAbort = null;
      }
    }
  }

  /**
   * @param {{name: string, avatarToken?: string, avatarInitials?: string, hasAvatar: boolean, templateId: string | null, avatarUpdatedAt: string | null, isPlayer: boolean}} config
   * @returns {HTMLElement}
   */
  #buildPortraitElement({ name, avatarToken, avatarInitials, hasAvatar, templateId, avatarUpdatedAt, isPlayer }) {
    const cfg = BuilderCharactersSection.Settings;
    const wrap = this.#documentRef.createElement(cfg.Tag.Span);
    wrap.className = cfg.Css.AvatarWrap;

    const badgeToken = BuilderDraftState.ValidAvatarTokens.has(avatarToken)
      ? avatarToken
      : (isPlayer ? cfg.PlayerBadgeToken : cfg.DefaultAvatarToken);
    const trimmedInitials = typeof avatarInitials === cfg.ValueType.String ? avatarInitials.trim() : cfg.Empty;
    const derivedInitials = trimmedInitials.length > cfg.Zero
      ? trimmedInitials.toUpperCase()
      : (
          typeof name === cfg.ValueType.String && name.trim().length > cfg.Zero
            ? name
              .trim()
              .split(cfg.WhitespaceSplitPattern)
              .slice(cfg.Zero, cfg.Two)
              .map((part) => part[cfg.Zero])
              .join(cfg.Empty)
              .toUpperCase()
            : cfg.DefaultInitials
        );

    /**
     * @returns {HTMLElement}
     */
    const createBadge = () => {
      const badge = this.#documentRef.createElement(cfg.Tag.Span);
      badge.className = `${cfg.Css.AvatarBadge}${cfg.Space}${cfg.AvatarClassPrefix}${badgeToken}`;
      badge.textContent = derivedInitials;
      return badge;
    };

    if (
      hasAvatar === true &&
      typeof templateId === cfg.ValueType.String &&
      templateId.trim().length > cfg.Zero &&
      typeof this.#api.characterTemplateAvatarUrl === cfg.ValueType.Function
    ) {
      const img = this.#documentRef.createElement(cfg.Tag.Img);
      img.className = cfg.Css.AvatarImg;
      img.src = this.#api.characterTemplateAvatarUrl(templateId.trim(), avatarUpdatedAt);
      img.setAttribute(cfg.Attr.Alt, `${(name || cfg.Text.UnnamedCharacter).trim()}${cfg.Text.PortraitAltSuffix}`);
      img.addEventListener(cfg.Event.Error, () => {
        wrap.replaceChildren(createBadge());
      });
      wrap.append(img);
    } else {
      wrap.append(createBadge());
    }
    return wrap;
  }

  /**
   * @param {Set<string>} keySet
   * @param {number} removedIndex
   * @returns {Set<string>}
   */
  #reindexGroupKeySet(keySet, removedIndex) {
    const cfg = BuilderCharactersSection.Settings;
    const limits = BuilderDraftState.Limits;
    const nextSet = new Set();
    for (const key of keySet) {
      const match = cfg.CastGroupKeyPattern.exec(key);
      if (match === null) {
        nextSet.add(key);
        continue;
      }
      const keyIdx = Number.parseInt(match[cfg.One], limits.DecimalRadix);
      if (keyIdx < removedIndex) {
        nextSet.add(key);
      } else if (keyIdx > removedIndex) {
        nextSet.add(`${cfg.Ids.CastGroupPrefix}${keyIdx - cfg.One}${cfg.Hyphen}${match[cfg.Two]}`);
      }
    }
    return nextSet;
  }

  /**
   * @param {Record<string, unknown>} draft
   * @param {number | null} excludeCastIndex
   * @returns {Set<string>}
   */
  #collectTakenSlugs(draft, excludeCastIndex) {
    const cfg = BuilderCharactersSection.Settings;
    const taken = new Set();
    if (draft.playerIncluded && draft.player.slug.trim().length > cfg.Zero) {
      taken.add(draft.player.slug.trim());
    }
    for (let idx = cfg.Zero; idx < draft.cast.length; idx += cfg.One) {
      if (idx !== excludeCastIndex && draft.cast[idx].slug.trim().length > cfg.Zero) {
        taken.add(draft.cast[idx].slug.trim());
      }
    }
    return taken;
  }

  /**
   * @param {string} mode
   * @returns {void}
   */
  #clearPickerTimer(mode) {
    const picker = this.#pickers[mode];
    if (picker.timer !== null) {
      clearTimeout(picker.timer);
      picker.timer = null;
    }
  }

  /**
   * @param {AbortController | null} controller
   * @returns {void}
   */
  #abortController(controller) {
    if (controller !== null && !controller.signal.aborted) {
      controller.abort();
    }
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, disabled?: boolean, busy?: boolean, busyLabel?: string, onClick?: (() => void) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #createButton(
    label,
    {
      id = BuilderCharactersSection.Settings.Empty,
      variant = BuilderCharactersSection.Settings.Variant.Secondary,
      compact = false,
      disabled = false,
      busy = false,
      busyLabel = label,
      onClick = null,
    } = {},
  ) {
    const cfg = BuilderCharactersSection.Settings;
    const btn = this.#documentRef.createElement(cfg.Tag.Button);
    btn.type = cfg.InputType.Button;
    if (id.length > cfg.Zero) {
      btn.id = id;
    }
    if (variant === cfg.Variant.Primary) {
      btn.className = busy ? cfg.Css.ButtonPrimaryLoading : cfg.Css.ButtonPrimary;
    } else if (variant === cfg.Variant.Danger) {
      btn.className = cfg.Css.ButtonDangerCompact;
    } else if (compact) {
      btn.className = busy ? cfg.Css.ButtonSecondaryCompactLoading : cfg.Css.ButtonSecondaryCompact;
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

  /**
   * @param {{id: string, label: string, checked: boolean, disabled: boolean, onChange: (checked: boolean) => void}} config
   * @returns {HTMLLabelElement}
   */
  #createCheckboxRow({ id, label, checked, disabled, onChange }) {
    const cfg = BuilderCharactersSection.Settings;
    const row = this.#documentRef.createElement(cfg.Tag.Label);
    row.className = cfg.Css.CheckboxRow;
    const checkbox = this.#documentRef.createElement(cfg.Tag.Input);
    checkbox.id = id;
    checkbox.type = cfg.InputType.Checkbox;
    checkbox.checked = checked;
    checkbox.disabled = disabled;
    checkbox.addEventListener(cfg.Event.Change, () => {
      onChange(checkbox.checked);
    });
    const textSpan = this.#documentRef.createElement(cfg.Tag.Span);
    textSpan.textContent = label;
    row.append(checkbox, textSpan);
    return row;
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #createField(labelText, controlElement, { required = false } = {}) {
    const cfg = BuilderCharactersSection.Settings;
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
   * @param {{id: string, value: string, disabled: boolean, placeholder?: string, required?: boolean, type?: string, rows?: number, maxLength?: number | null, multiline?: boolean, onInput: (value: string) => void}} options
   * @returns {HTMLInputElement | HTMLTextAreaElement}
   */
  #createTextControl({
    id,
    value,
    disabled,
    placeholder = BuilderCharactersSection.Settings.Empty,
    required = false,
    type = BuilderCharactersSection.Settings.InputType.Text,
    rows = BuilderCharactersSection.Settings.CompactRows,
    maxLength = null,
    multiline = false,
    onInput,
  }) {
    const cfg = BuilderCharactersSection.Settings;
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
    }
    control.addEventListener(cfg.Event.Input, () => {
      onInput(control.value);
    });
    return control;
  }

  /**
   * @param {{id: string, value: string, options: ReadonlyArray<{value: string, label: string}>, disabled: boolean, onChange: (value: string) => void}} config
   * @returns {HTMLSelectElement}
   */
  #createSelect({ id, value, options, disabled, onChange }) {
    const cfg = BuilderCharactersSection.Settings;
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
