import { BuilderDraftState } from './BuilderDraftState.mjs';
import { CharacterCardSchema } from './CharacterCardSchema.mjs';
import { ErrorText } from './ErrorText.mjs';

export class BuilderCharactersSection {
  static Settings = Object.freeze({
    Empty: '',
    Space: ' ',
    Hyphen: '-',
    CommaSpace: ', ',
    DotSep: ' · ',
    AtPrefix: '@',
    Ellipsis: '...',
    Zero: 0,
    One: 1,
    SnippetMaxChars: 72,
    PageLimit: 25,
    DefaultSearchDebounceMs: 250,
    CompactRows: 2,
    AbortErrorName: 'AbortError',
    RolePlayer: 'player',
    RoleCast: 'cast',
    DefaultAvatarToken: 'slate',
    PlayerBadgeToken: 'player',
    AvatarClassPrefix: 'avatar-',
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
      AriaExpanded: 'aria-expanded',
      True: 'true',
      False: 'false',
    }),
    Ids: Object.freeze({
      PlayerIncluded: 'builder-player-included-checkbox',
      PlayerSkipBtn: 'builder-player-skip-btn',
      PlayerLibraryToggle: 'builder-player-library-toggle',
      PlayerAiToggle: 'builder-player-ai-toggle',
      PlayerNameHint: 'builder-player-name-hint',
      PlayerConcept: 'builder-player-concept',
      GeneratePlayerBtn: 'builder-generate-player-btn',
      PlayerCard: 'builder-player-card',
      PlayerEditBtn: BuilderDraftState.FieldIds.PlayerEditBtn,
      CastLibraryToggle: 'builder-cast-library-toggle',
      CastAiToggle: 'builder-cast-ai-toggle',
      CastAddBlankBtn: 'builder-cast-add-blank-btn',
      CastConcept: 'builder-cast-concept',
      CastGenerateTier: 'builder-cast-generate-tier',
      GenerateCastBtn: 'builder-generate-cast-btn',
      CastList: 'builder-cast-list',
      CastCardPrefix: BuilderDraftState.FieldIds.CastCardPrefix,
      CastEditPrefix: BuilderDraftState.FieldIds.CastEditPrefix,
      CastRemovePrefix: 'builder-cast-remove-',
      PickerPanelPrefix: 'builder-library-picker-',
      PickerSearchPrefix: 'builder-library-search-',
      PickerCrossRolePrefix: 'builder-library-cross-role-',
      PickerLoadMorePrefix: 'builder-library-load-more-',
      PickerPickPrefix: 'builder-library-pick-',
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
      CheckboxRow: 'checkbox-row',
      HeaderActions: 'header-actions',
      ActionsEnd: 'action-row-end',
      ActionsSplit: 'action-row-split',
      CardList: 'card-list',
      CastCard: 'builder-cast-card',
      CharHeader: 'builder-character-header',
      CharIdentity: 'builder-character-identity',
      CharDetails: 'builder-character-details',
      CharSummary: 'builder-character-summary',
      CharActions: 'builder-character-actions',
      AvatarWrap: 'cast-avatar',
      AvatarImg: 'cast-avatar-img',
      AvatarBadge: 'cast-avatar-badge',
      PickerPanel: 'builder-picker-panel',
      PickerList: 'builder-picker-list',
      PickerItem: 'builder-picker-item',
      AlertInfo: 'inline-alert',
      Meta: 'item-meta',
      ItemTitle: 'item-title',
      TagPill: 'tag-pill',
      TagPillDanger: 'tag-pill is-danger builder-summary-error-pill',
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
      PlayerTag: 'Player',
      AiGeneratePlayer: 'AI Generate Player',
      AiGenerateCast: 'AI Generate Cast Member',
      Generating: 'Generating...',
      PlayerNameHintLabel: 'Name hint (optional)',
      PlayerNameHintPlaceholder: 'Optional name idea',
      PlayerConceptLabel: 'Concept (optional)',
      PlayerConceptPlaceholder: 'Role, background, personality, or traits',
      GeneratePlayer: 'Generate Player',
      TierLabel: 'Tier',
      TierMainLabel: 'Main',
      TierRecurringLabel: 'Recurring',
      PortraitAltSuffix: ' portrait',
      LinkedTemplateHint: 'Portrait linked from Library template (copied automatically on campaign launch).',
      CastHeading: 'Cast Members',
      SoloCastNotice: 'Solo campaigns are Narrator-led and do not run Character Brains. You can leave cast empty or add optional characters below.',
      AddBlankCastMember: '+ Add Blank Cast Member',
      CastConceptLabel: 'Character concept (optional)',
      CastConceptPlaceholder: 'Archetype, role, relationships, and voice',
      GenerateCast: 'Generate Cast Member',
      EmptyCast: 'No cast members added yet.',
      UnnamedCharacter: 'Unnamed character',
      PresentTag: 'Present',
      OffstageTag: 'Offstage',
      LoreCountSuffix: ' lore',
      RelsCountSuffix: ' rels',
      IssueSingularSuffix: ' issue',
      IssuePluralSuffix: ' issues',
      Edit: 'Edit',
      Remove: 'Remove',
      LoadedPlayerSuccess: 'Loaded player persona from Library.',
      AddedCastSuccess: 'Added character from Library to cast.',
      GeneratedPlayerSuccess: 'Generated player character.',
      GeneratedCastSuccess: 'Generated cast member.',
    }),
    Errors: Object.freeze({
      Options: 'BuilderCharactersSection options must be a plain object.',
      UnknownOptionPrefix: 'Unknown BuilderCharactersSection option: ',
      CallbackInvalidPrefix: 'BuilderCharactersSection callback must be a function or null: ',
      Api: 'BuilderCharactersSection api instance is required.',
    }),
  });

  static #AllowedOptionKeys = Object.freeze(new Set([
    'documentRef',
    'api',
    'searchDebounceMs',
    'onDraftMutated',
    'onRerender',
    'onAlert',
    'onEditCharacter',
    'isOpenCheck',
  ]));

  #documentRef;
  #api;
  #searchDebounceMs;
  #onDraftMutated;
  #onRerender;
  #onAlert;
  #onEditCharacter;
  #isOpenCheck;

  #generation = BuilderCharactersSection.Settings.Zero;
  #playerAiOpen = false;
  #castAiOpen = false;
  #castConcept = BuilderCharactersSection.Settings.Empty;
  #castGenerateTier = BuilderDraftState.Tier.Main;

  #busyActionKey = null;
  #aiAbort = null;
  #pickAbort = null;

  #pickers;

  /**
   * @param {{documentRef?: Document | null, api: object, searchDebounceMs?: number, onDraftMutated?: (() => void) | null, onRerender?: ((focusId?: string) => void) | null, onAlert?: ((message: string, level?: string) => void) | null, onEditCharacter?: ((payload: {kind: string, index: number | null, isNew: boolean, characterDraft: Record<string, unknown>}) => void) | null, isOpenCheck?: (() => boolean) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const cfg = BuilderCharactersSection.Settings;
    if (options === null || typeof options !== cfg.ValueType.Object || Array.isArray(options)) {
      throw new TypeError(cfg.Errors.Options);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(cfg.Errors.Options);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (!BuilderCharactersSection.#AllowedOptionKeys.has(optionKey)) {
        throw new TypeError(`${cfg.Errors.UnknownOptionPrefix}${String(optionKey)}`);
      }
    }
    const {
      documentRef = null,
      api,
      searchDebounceMs = cfg.DefaultSearchDebounceMs,
      onDraftMutated = null,
      onRerender = null,
      onAlert = null,
      onEditCharacter = null,
      isOpenCheck = null,
    } = options;
    if (api === null || typeof api !== cfg.ValueType.Object) {
      throw new TypeError(cfg.Errors.Api);
    }
    for (const [callbackName, callbackValue] of Object.entries({
      onDraftMutated,
      onRerender,
      onAlert,
      onEditCharacter,
      isOpenCheck,
    })) {
      if (callbackValue !== null && typeof callbackValue !== cfg.ValueType.Function) {
        throw new TypeError(`${cfg.Errors.CallbackInvalidPrefix}${callbackName}`);
      }
    }
    this.#documentRef = documentRef ?? (typeof document !== cfg.ValueType.Undefined ? document : null);
    this.#api = api;
    this.#searchDebounceMs = typeof searchDebounceMs === cfg.ValueType.Number && searchDebounceMs >= cfg.Zero
      ? searchDebounceMs
      : cfg.DefaultSearchDebounceMs;
    this.#onDraftMutated = onDraftMutated ?? (() => {});
    this.#onRerender = onRerender ?? (() => {});
    this.#onAlert = onAlert ?? (() => {});
    this.#onEditCharacter = onEditCharacter ?? (() => {});
    this.#isOpenCheck = isOpenCheck ?? (() => true);

    this.#pickers = {
      [cfg.RolePlayer]: BuilderCharactersSection.#createPickerState(),
      [cfg.RoleCast]: BuilderCharactersSection.#createPickerState(),
    };
  }

  /**
   * @param {unknown} rawList
   * @returns {string}
   */
  static #joinNonEmptyStrings(rawList) {
    const cfg = BuilderCharactersSection.Settings;
    if (!Array.isArray(rawList)) {
      return cfg.Empty;
    }
    return rawList
      .filter((entry) => typeof entry === cfg.ValueType.String)
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > cfg.Zero)
      .join(cfg.CommaSpace);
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
   * @returns {void}
   */
  close() {
    const cfg = BuilderCharactersSection.Settings;
    this.#generation += cfg.One;
    this.#busyActionKey = null;
    this.#abortController(this.#aiAbort);
    this.#aiAbort = null;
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
    const isBusy = disabled || this.#busyActionKey !== null;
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
        this.#pickers[cfg.RolePlayer].open = false;
        this.#onDraftMutated();
        this.#onAlert(cfg.Text.LoadedPlayerSuccess, cfg.BannerLevel.Success);
        this.#onRerender(cfg.Ids.PlayerEditBtn);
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
              nextPlayer.knowledgeDomainsText = BuilderCharactersSection.#joinNonEmptyStrings(
                generated?.knowledgeDomains,
              );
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
              this.#busyActionKey = null;
              this.#onDraftMutated();
              this.#onAlert(cfg.Text.GeneratedPlayerSuccess, cfg.BannerLevel.Success);
              this.#onRerender(cfg.Ids.PlayerEditBtn);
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

    if (!draft.playerIncluded) {
      const skippedNotice = this.#documentRef.createElement(cfg.Tag.Paragraph);
      skippedNotice.className = cfg.Css.AlertInfo;
      skippedNotice.textContent = cfg.Text.PlayerSkippedNotice;
      card.append(skippedNotice);
      stack.append(card);
      container.replaceChildren(stack);
      return;
    }

    const validation = BuilderDraftState.validateFullDraft(draft);
    const playerErrors = validation.errors.filter((err) => err.summaryFieldId === cfg.Ids.PlayerEditBtn);

    const summaryCard = this.#documentRef.createElement(cfg.Tag.Div);
    summaryCard.id = cfg.Ids.PlayerCard;
    summaryCard.className = cfg.Css.CastCard;

    const cardHeader = this.#documentRef.createElement(cfg.Tag.Div);
    cardHeader.className = cfg.Css.CharHeader;

    const identity = this.#documentRef.createElement(cfg.Tag.Div);
    identity.className = cfg.Css.CharIdentity;
    identity.append(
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

    const detailsCol = this.#documentRef.createElement(cfg.Tag.Div);
    detailsCol.className = cfg.Css.CharDetails;

    const titleEl = this.#documentRef.createElement(cfg.Tag.Span);
    titleEl.className = cfg.Css.ItemTitle;
    const displayName = player.name.trim() || cfg.Text.UnnamedCharacter;
    titleEl.textContent = player.slug.trim().length > cfg.Zero
      ? `${displayName} (${cfg.AtPrefix}${player.slug.trim()})`
      : displayName;

    const badgesRow = this.#documentRef.createElement(cfg.Tag.Div);
    badgesRow.className = cfg.Css.HeaderActions;
    const playerTag = this.#documentRef.createElement(cfg.Tag.Span);
    playerTag.className = cfg.Css.TagPill;
    playerTag.textContent = cfg.Text.PlayerTag;
    badgesRow.append(playerTag);

    const validationBadge = this.#buildValidationBadge(playerErrors);
    if (validationBadge !== null) {
      badgesRow.append(validationBadge);
    }

    detailsCol.append(titleEl, badgesRow);

    const summaryLineText = this.#buildSummaryLine(player, { isPlayer: true });
    if (summaryLineText.length > cfg.Zero) {
      const summaryEl = this.#documentRef.createElement(cfg.Tag.Paragraph);
      summaryEl.className = cfg.Css.CharSummary;
      summaryEl.textContent = summaryLineText;
      detailsCol.append(summaryEl);
    }

    if (player.hasAvatar === true && player.sourceTemplateId !== null) {
      const linkedNote = this.#documentRef.createElement(cfg.Tag.Span);
      linkedNote.className = cfg.Css.Meta;
      linkedNote.textContent = cfg.Text.LinkedTemplateHint;
      detailsCol.append(linkedNote);
    }

    identity.append(detailsCol);

    const actions = this.#documentRef.createElement(cfg.Tag.Div);
    actions.className = cfg.Css.CharActions;
    actions.append(
      this.#createButton(cfg.Text.Edit, {
        id: cfg.Ids.PlayerEditBtn,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          this.#onEditCharacter({
            kind: cfg.RolePlayer,
            index: null,
            isNew: false,
            characterDraft: player,
          });
        },
      }),
    );

    cardHeader.append(identity, actions);
    summaryCard.append(cardHeader);
    card.append(summaryCard);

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
    const isBusy = disabled || this.#busyActionKey !== null;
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

    const addBlankBtn = this.#createButton(cfg.Text.AddBlankCastMember, {
      id: cfg.Ids.CastAddBlankBtn,
      compact: true,
      disabled: isBusy,
      onClick: () => {
        this.#onEditCharacter({
          kind: cfg.RoleCast,
          index: null,
          isNew: true,
          characterDraft: BuilderDraftState.createEmptyCharacter({ isPlayer: false }),
        });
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
        const takenSlugs = this.#collectTakenSlugs(draft);
        const cloned = BuilderCharactersSection.#characterFromTemplate(templateData, {
          isPlayer: false,
          takenSlugs,
        });
        draft.cast.push(cloned);
        const newIndex = draft.cast.length - cfg.One;
        this.#onDraftMutated();
        this.#onAlert(cfg.Text.AddedCastSuccess, cfg.BannerLevel.Success);
        this.#onRerender(`${cfg.Ids.CastEditPrefix}${newIndex}`);
      },
    });

    if (this.#castAiOpen) {
      const aiPanel = this.#documentRef.createElement(cfg.Tag.Div);
      aiPanel.className = cfg.Css.PickerPanel;
      const aiGrid = this.#documentRef.createElement(cfg.Tag.Div);
      aiGrid.className = cfg.Css.GridTwo;

      const tierSelect = this.#documentRef.createElement(cfg.Tag.Select);
      tierSelect.id = cfg.Ids.CastGenerateTier;
      tierSelect.className = cfg.Css.FieldControl;
      tierSelect.disabled = isBusy;
      for (const optionDef of BuilderDraftState.TierOptions) {
        const opt = this.#documentRef.createElement(cfg.Tag.Option);
        opt.value = optionDef.value;
        opt.textContent = optionDef.label;
        tierSelect.append(opt);
      }
      tierSelect.value = this.#castGenerateTier;
      tierSelect.addEventListener(cfg.Event.Change, () => {
        this.#castGenerateTier = tierSelect.value;
      });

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
        this.#createField(cfg.Text.TierLabel, tierSelect),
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
              const takenSlugs = this.#collectTakenSlugs(draft);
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
              member.knowledgeDomainsText = BuilderCharactersSection.#joinNonEmptyStrings(
                generated?.knowledgeDomains,
              );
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
              this.#busyActionKey = null;
              this.#onDraftMutated();
              this.#onAlert(cfg.Text.GeneratedCastSuccess, cfg.BannerLevel.Success);
              this.#onRerender(`${cfg.Ids.CastEditPrefix}${newIndex}`);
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
      const validation = BuilderDraftState.validateFullDraft(draft);
      const castList = this.#documentRef.createElement(cfg.Tag.Div);
      castList.id = cfg.Ids.CastList;
      castList.className = cfg.Css.CardList;

      for (let castIndex = cfg.Zero; castIndex < draft.cast.length; castIndex += cfg.One) {
        const member = draft.cast[castIndex];
        const editBtnId = `${cfg.Ids.CastEditPrefix}${castIndex}`;
        const memberErrors = validation.errors.filter((err) => err.summaryFieldId === editBtnId);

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

        const detailsCol = this.#documentRef.createElement(cfg.Tag.Div);
        detailsCol.className = cfg.Css.CharDetails;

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
        tierBadge.textContent = member.tier === BuilderDraftState.Tier.Recurring
          ? cfg.Text.TierRecurringLabel
          : cfg.Text.TierMainLabel;
        const presentBadge = this.#documentRef.createElement(cfg.Tag.Span);
        presentBadge.className = cfg.Css.TagPill;
        presentBadge.textContent = member.present !== false ? cfg.Text.PresentTag : cfg.Text.OffstageTag;
        badgesRow.append(tierBadge, presentBadge);

        const validationBadge = this.#buildValidationBadge(memberErrors);
        if (validationBadge !== null) {
          badgesRow.append(validationBadge);
        }

        detailsCol.append(titleEl, badgesRow);

        const summaryLineText = this.#buildSummaryLine(member, { isPlayer: false });
        if (summaryLineText.length > cfg.Zero) {
          const summaryEl = this.#documentRef.createElement(cfg.Tag.Paragraph);
          summaryEl.className = cfg.Css.CharSummary;
          summaryEl.textContent = summaryLineText;
          detailsCol.append(summaryEl);
        }

        identity.append(detailsCol);

        const actions = this.#documentRef.createElement(cfg.Tag.Div);
        actions.className = cfg.Css.CharActions;
        actions.append(
          this.#createButton(cfg.Text.Edit, {
            id: editBtnId,
            compact: true,
            disabled: isBusy,
            onClick: () => {
              this.#onEditCharacter({
                kind: cfg.RoleCast,
                index: castIndex,
                isNew: false,
                characterDraft: member,
              });
            },
          }),
          this.#createButton(cfg.Text.Remove, {
            id: `${cfg.Ids.CastRemovePrefix}${castIndex}`,
            variant: cfg.Variant.Danger,
            disabled: isBusy,
            onClick: () => {
              draft.cast.splice(castIndex, cfg.One);
              this.#onDraftMutated();
              this.#onRerender();
            },
          }),
        );
        cardHeader.append(identity, actions);
        memberCard.append(cardHeader);
        castList.append(memberCard);
      }
      topCard.append(castList);
    }

    stack.append(topCard);
    container.replaceChildren(stack);
  }

  /**
   * @param {Record<string, unknown>} character
   * @param {{isPlayer: boolean}} options
   * @returns {string}
   */
  #buildSummaryLine(character, { isPlayer }) {
    const cfg = BuilderCharactersSection.Settings;
    const parts = [];
    const card = character.card !== null && typeof character.card === cfg.ValueType.Object
      ? character.card
      : {};
    const ageText = typeof card.age === cfg.ValueType.String ? card.age.trim() : cfg.Empty;
    if (ageText.length > cfg.Zero) {
      parts.push(ageText);
    }
    const rawTraits = typeof card.traits === cfg.ValueType.String ? card.traits.trim() : cfg.Empty;
    const rawPersonality = typeof card.personalitySummary === cfg.ValueType.String
      ? card.personalitySummary.trim()
      : cfg.Empty;
    const snippetSource = rawTraits.length > cfg.Zero ? rawTraits : rawPersonality;
    if (snippetSource.length > cfg.Zero) {
      const chars = Array.from(snippetSource);
      const snippet = chars.length > cfg.SnippetMaxChars
        ? `${chars.slice(cfg.Zero, cfg.SnippetMaxChars).join(cfg.Empty).trim()}${cfg.Ellipsis}`
        : snippetSource;
      parts.push(snippet);
    }
    if (!isPlayer) {
      const loreCount = Array.isArray(character.lorebookEntries) ? character.lorebookEntries.length : cfg.Zero;
      const relCount = Array.isArray(character.presetRelationships) ? character.presetRelationships.length : cfg.Zero;
      parts.push(`${loreCount}${cfg.Text.LoreCountSuffix}`);
      parts.push(`${relCount}${cfg.Text.RelsCountSuffix}`);
    }
    return parts.join(cfg.DotSep);
  }

  /**
   * @param {ReadonlyArray<{message: string}>} cardErrors
   * @returns {HTMLElement | null}
   */
  #buildValidationBadge(cardErrors) {
    const cfg = BuilderCharactersSection.Settings;
    if (cardErrors.length === cfg.Zero) {
      return null;
    }
    const badge = this.#documentRef.createElement(cfg.Tag.Span);
    badge.className = cfg.Css.TagPillDanger;
    badge.textContent = cardErrors.length === cfg.One
      ? `${cardErrors.length}${cfg.Text.IssueSingularSuffix}`
      : `${cardErrors.length}${cfg.Text.IssuePluralSuffix}`;
    badge.title = cardErrors[cfg.Zero].message;
    return badge;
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
    base.knowledgeDomainsText = Array.isArray(templateData?.knowledgeDomains)
      ? templateData.knowledgeDomains.filter((domainVal) => typeof domainVal === cfg.ValueType.String).join(cfg.CommaSpace)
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
      : CharacterCardSchema.deriveInitials(name);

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
   * @param {Record<string, unknown>} draft
   * @returns {Set<string>}
   */
  #collectTakenSlugs(draft) {
    const cfg = BuilderCharactersSection.Settings;
    const taken = new Set();
    if (draft.playerIncluded && draft.player.slug.trim().length > cfg.Zero) {
      taken.add(draft.player.slug.trim());
    }
    for (let idx = cfg.Zero; idx < draft.cast.length; idx += cfg.One) {
      if (draft.cast[idx].slug.trim().length > cfg.Zero) {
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
   * @param {string} labelText
   * @param {HTMLElement} controlEl
   * @returns {HTMLElement}
   */
  #createField(labelText, controlEl) {
    const cfg = BuilderCharactersSection.Settings;
    const group = this.#documentRef.createElement(cfg.Tag.Div);
    group.className = cfg.Css.FieldGroup;
    const label = this.#documentRef.createElement(cfg.Tag.Label);
    label.className = cfg.Css.FieldLabel;
    if (typeof controlEl.id === cfg.ValueType.String && controlEl.id.length > cfg.Zero) {
      label.setAttribute(cfg.Attr.For, controlEl.id);
    }
    label.textContent = labelText;
    group.append(label, controlEl);
    return group;
  }

  /**
   * @param {{id: string, value: string, disabled?: boolean, type?: string, multiline?: boolean, rows?: number, placeholder?: string, onInput: (value: string) => void}} config
   * @returns {HTMLInputElement | HTMLTextAreaElement}
   */
  #createTextControl({
    id,
    value,
    disabled = false,
    type = BuilderCharactersSection.Settings.InputType.Text,
    multiline = false,
    rows = BuilderCharactersSection.Settings.CompactRows,
    placeholder = BuilderCharactersSection.Settings.Empty,
    onInput,
  }) {
    const cfg = BuilderCharactersSection.Settings;
    const el = this.#documentRef.createElement(multiline ? cfg.Tag.Textarea : cfg.Tag.Input);
    el.id = id;
    el.className = cfg.Css.FieldControl;
    if (!multiline) {
      el.type = type;
    } else {
      el.rows = rows;
    }
    if (placeholder.length > cfg.Zero) {
      el.placeholder = placeholder;
    }
    el.value = value ?? cfg.Empty;
    el.disabled = disabled;
    el.addEventListener(cfg.Event.Input, () => {
      onInput(el.value);
    });
    return el;
  }

  /**
   * @param {{id: string, label: string, checked: boolean, disabled?: boolean, onChange: (checked: boolean) => void}} config
   * @returns {HTMLElement}
   */
  #createCheckboxRow({ id, label, checked, disabled = false, onChange }) {
    const cfg = BuilderCharactersSection.Settings;
    const row = this.#documentRef.createElement(cfg.Tag.Label);
    row.className = cfg.Css.CheckboxRow;
    const input = this.#documentRef.createElement(cfg.Tag.Input);
    input.id = id;
    input.type = cfg.InputType.Checkbox;
    input.checked = Boolean(checked);
    input.disabled = disabled;
    input.addEventListener(cfg.Event.Change, () => {
      onChange(input.checked);
    });
    const text = this.#documentRef.createElement(cfg.Tag.Span);
    text.textContent = label;
    row.append(input, text);
    return row;
  }
}
