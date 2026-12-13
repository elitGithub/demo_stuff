import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { LorebookSection } from './LorebookSection.mjs';
import { ModelCatalogView } from './ModelCatalogView.mjs';

export class CharacterModal {
  static #AvatarTokens = Object.freeze([
    { value: 'sage', label: 'Sage' },
    { value: 'rose', label: 'Rose' },
    { value: 'amber', label: 'Amber' },
    { value: 'slate', label: 'Slate' },
    { value: 'plum', label: 'Plum' },
    { value: 'teal', label: 'Teal' },
    { value: 'indigo', label: 'Indigo' },
    { value: 'coral', label: 'Coral' },
  ]);

  static #BasicsSectionKey = 'basics';
  static #HintPrefix = 'In the book now: ';
  static #ExampleAddButtonId = 'char-example-add';
  static #ExampleInputIdPrefix = 'char-example-';
  static #ExampleRemoveIdPrefix = 'char-example-remove-';
  static #CardFieldIdPrefix = 'char-card-';
  static #CardHintIdPrefix = 'char-card-hint-';
  static #SectionIdPrefix = 'char-section-';
  static #LorebookSectionKey = 'lorebook';

  static #CardSections = Object.freeze([
    Object.freeze({
      key: 'appearance',
      title: 'Appearance',
      hasExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'age', label: 'Age', single: true, book: 'age' }),
        Object.freeze({ name: 'hair', label: 'Hair', single: true, book: 'hair' }),
        Object.freeze({ name: 'eyes', label: 'Eyes', single: true, book: 'eyes' }),
        Object.freeze({ name: 'height', label: 'Height', single: true, book: null }),
        Object.freeze({ name: 'body', label: 'Body', single: false, book: 'build' }),
        Object.freeze({ name: 'face', label: 'Face', single: false, book: 'face' }),
        Object.freeze({ name: 'features', label: 'Distinguishing features', single: false, book: 'features' }),
      ]),
    }),
    Object.freeze({
      key: 'personality',
      title: 'Personality',
      hasExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'personalitySummary', label: 'Personality summary', single: false, book: null }),
        Object.freeze({ name: 'traits', label: 'Traits', single: false, book: null }),
        Object.freeze({ name: 'habits', label: 'Habits', single: false, book: null }),
        Object.freeze({ name: 'behavior', label: 'Behavior', single: false, book: null }),
        Object.freeze({ name: 'likes', label: 'Likes', single: false, book: null }),
        Object.freeze({ name: 'dislikes', label: 'Dislikes', single: false, book: null }),
      ]),
    }),
    Object.freeze({
      key: 'intimacy',
      title: 'Intimacy',
      hasExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'sexualityOrientation', label: 'Orientation', single: false, book: null }),
        Object.freeze({ name: 'sexualityKinks', label: 'Kinks', single: false, book: null }),
        Object.freeze({ name: 'sexualityLikes', label: 'Sexual likes', single: false, book: null }),
        Object.freeze({ name: 'sexualityDislikes', label: 'Sexual dislikes', single: false, book: null }),
      ]),
    }),
    Object.freeze({
      key: 'voice',
      title: 'Voice',
      hasExamples: true,
      fields: Object.freeze([
        Object.freeze({ name: 'speakingStyle', label: 'Speaking style', single: false, book: null }),
        Object.freeze({ name: 'speakingQuirks', label: 'Speech quirks', single: false, book: null }),
      ]),
    }),
    Object.freeze({
      key: 'role',
      title: 'Role and portrayal',
      hasExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'scenario', label: 'Scenario', single: false, book: null }),
        Object.freeze({ name: 'characterNote', label: 'Character note', single: false, book: null }),
      ]),
    }),
  ]);

  static #TextFieldNames = Object.freeze(
    CharacterModal.#CardSections.flatMap((section) => section.fields.map((field) => field.name)),
  );

  static #TierDefaultPlaceholder = 'Use tier default (no override)';
  static #RefreshButtonId = 'char-refresh-models';
  static #CloseButtonId = 'char-modal-close';
  static #CancelButtonId = 'char-modal-cancel';
  static #SaveButtonId = 'char-modal-save';
  static #AvatarButtonIdPrefix = 'char-avatar-';
  static #ChangeAvatarButtonId = 'char-change-avatar-btn';
  static #ChangeAvatarLabel = 'Change avatar';
  static #UnsavedAvatarHint = 'Save character first to add or generate an avatar.';
  static #ValidAvatarTokens = new Set(CharacterModal.#AvatarTokens.map((entry) => entry.value));
  static #ScrollSelector = '.modal-card';
  static #AvatarUi = Object.freeze({
    LabelText: 'Portrait avatar',
    FieldGroupClass: 'field-group',
    FieldLabelClass: 'field-label',
    RowClass: 'char-avatar-row',
    PreviewClass: 'char-avatar-preview',
    BadgePrefix: 'char-avatar-preview-badge avatar-',
    PreviewImgClass: 'char-avatar-preview-img',
    HelperHintClass: 'item-meta',
    ButtonClass: 'btn btn-secondary btn-compact',
    ButtonType: 'button',
    DivTag: 'div',
    SpanTag: 'span',
    ImgTag: 'img',
    ButtonTag: 'button',
    ParagraphTag: 'p',
    AriaHiddenAttr: 'aria-hidden',
    TrueText: 'true',
    DefaultToken: 'slate',
    DefaultInitials: 'CH',
    DefaultName: 'Character',
    PortraitAltSuffix: ' portrait',
    EmptyText: '',
    ErrorEvent: 'error',
    ClickEvent: 'click',
    Zero: 0,
    InitialsLength: 2,
  });

  #modalRoot;
  #documentRef;
  #onSave;
  #api;
  #onEntriesChanged;
  #avatarUrlBuilder;
  #onChangeAvatar;
  #lorebook = null;
  #state = null;
  #keyHandler = null;
  #firstWarningElement = null;

  /**
   * @param {{modalRoot: HTMLElement, documentRef?: Document | null, onSave: (payload: Record<string, unknown>, existingCharacter: object | null) => Promise<object | void>, api: object, onEntriesChanged?: (() => void) | null, avatarUrlBuilder?: ((characterId: string, updatedAt: string | null) => string) | null, onChangeAvatar?: ((character: object, triggerElement: HTMLElement) => void) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('CharacterModal options must be a plain object.');
    }
    const {
      modalRoot,
      documentRef = null,
      onSave,
      api,
      onEntriesChanged = null,
      avatarUrlBuilder = null,
      onChangeAvatar = null,
    } = options;
    if (modalRoot === null || typeof modalRoot !== 'object') {
      throw new TypeError('modalRoot element is required.');
    }
    if (typeof onSave !== 'function') {
      throw new TypeError('onSave callback is required.');
    }
    if (api === null || typeof api !== 'object') {
      throw new TypeError('api client is required.');
    }
    if (avatarUrlBuilder !== null && typeof avatarUrlBuilder !== 'function') {
      throw new TypeError('avatarUrlBuilder must be a function or null.');
    }
    if (onChangeAvatar !== null && typeof onChangeAvatar !== 'function') {
      throw new TypeError('onChangeAvatar must be a function or null.');
    }
    this.#modalRoot = modalRoot;
    this.#documentRef = documentRef ?? (typeof document !== 'undefined' ? document : null);
    this.#onSave = onSave;
    this.#api = api;
    this.#onEntriesChanged = onEntriesChanged;
    this.#avatarUrlBuilder = avatarUrlBuilder;
    this.#onChangeAvatar = onChangeAvatar;
  }

  /**
   * @param {string} name
   * @returns {string}
   */
  static fieldLabel(name) {
    return CharacterModal.#CardSections
      .flatMap((section) => section.fields)
      .find((field) => field.name === name).label;
  }

  /**
   * @param {{character?: object | null, campaignId?: string | null, modelCatalog?: object | null, modelCatalogLoading?: boolean, modelCatalogError?: string, onRefreshModels?: (() => Promise<void>) | null}} [options]
   * @returns {void}
   */
  open({
    character = null,
    campaignId = null,
    modelCatalog = null,
    modelCatalogLoading = false,
    modelCatalogError = '',
    onRefreshModels = null,
  } = {}) {
    this.close();
    const isEdit = character !== null && typeof character === 'object';
    this.#state = {
      character: isEdit ? character : null,
      campaignId,
      modelCatalog,
      onRefreshModels,
      catalogLoading: Boolean(modelCatalogLoading),
      catalogError: modelCatalogError,
      refreshFocusPending: false,
      modelFilter: '',
      slugManuallyEdited: isEdit,
      openSections: new Set([CharacterModal.#BasicsSectionKey]),
      values: CharacterModal.#buildValues(isEdit ? character : null),
      busy: false,
      errorMessage: '',
      warnings: [],
    };
    this.#lorebook = this.#createLorebook(this.#state.character, { isOpen: false });

    if (this.#documentRef !== null && typeof this.#documentRef.addEventListener === 'function') {
      this.#keyHandler = (event) => {
        if (event.key === 'Escape' && this.#state !== null && !this.#state.busy) {
          event.preventDefault();
          this.close();
        }
      };
      this.#documentRef.addEventListener('keydown', this.#keyHandler);
    }

    this.#render({ focusName: true });
  }

  /**
   * @param {object | null} modelCatalog
   * @returns {void}
   */
  setModelCatalog(modelCatalog) {
    if (this.#state === null) {
      return;
    }
    this.#state.modelCatalog = modelCatalog;
    this.#state.catalogLoading = false;
    this.#state.catalogError = '';
    this.#renderCatalogUpdate();
  }

  /**
   * @param {boolean} isLoading
   * @returns {void}
   */
  setModelCatalogLoading(isLoading) {
    if (this.#state === null) {
      return;
    }
    this.#state.catalogLoading = Boolean(isLoading);
    if (this.#state.catalogLoading) {
      this.#state.catalogError = '';
    }
    this.#renderCatalogUpdate();
  }

  /**
   * @param {unknown} errorMessage
   * @returns {void}
   */
  setModelCatalogError(errorMessage) {
    if (this.#state === null) {
      return;
    }
    this.#state.catalogLoading = false;
    this.#state.catalogError = typeof errorMessage === 'string' ? errorMessage : String(errorMessage ?? '');
    this.#renderCatalogUpdate();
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
    this.#lorebook = null;
    this.#modalRoot.replaceChildren();
  }

  /**
   * @returns {void}
   */
  #renderCatalogUpdate() {
    const refreshReturn = FocusKeeper.takeRefreshReturn({
      isLoading: this.#state.catalogLoading,
      isPending: this.#state.refreshFocusPending,
      refreshButtonId: CharacterModal.#RefreshButtonId,
    });
    this.#state.refreshFocusPending = refreshReturn.isPending;
    this.#keepRender(refreshReturn.returnFocusId);
  }

  /**
   * @param {{name?: string, slug?: string, aliases?: Array<string>, tier?: string, isPlayer?: boolean, modelOverride?: string | null, card: Record<string, string | Array<string>>, bookHints: Record<string, string>, avatarToken?: string, avatarInitials?: string} | null} character
   * @returns {{name: string, slug: string, aliasesText: string, tier: string, isPlayer: boolean, modelOverride: string, card: Record<string, string>, speechExamples: Array<string>, bookHints: Record<string, string>, avatarToken: string, avatarInitials: string}}
   * @throws {TypeError}
   */
  static #buildValues(character) {
    const isEdit = character !== null;
    return {
      name: isEdit ? String(character.name ?? '') : '',
      slug: isEdit ? String(character.slug ?? '') : '',
      aliasesText: isEdit && Array.isArray(character.aliases) ? character.aliases.join(', ') : '',
      tier: isEdit && character.tier === 'recurring' ? 'recurring' : 'main',
      isPlayer: isEdit ? Boolean(character.isPlayer) : false,
      modelOverride: isEdit && typeof character.modelOverride === 'string' ? character.modelOverride : '',
      card: Object.fromEntries(
        CharacterModal.#TextFieldNames.map((fieldName) => [fieldName, isEdit ? character.card[fieldName] : '']),
      ),
      speechExamples: isEdit ? [...character.card.speechExamples] : [],
      bookHints: isEdit ? character.bookHints : {},
      avatarToken: isEdit && typeof character.avatarToken === 'string' ? character.avatarToken : 'slate',
      avatarInitials: isEdit && typeof character.avatarInitials === 'string' ? character.avatarInitials : '',
    };
  }

  /**
   * @param {{focusName?: boolean}} [options]
   * @returns {void}
   */
  #render({ focusName = true } = {}) {
    if (this.#state === null || this.#documentRef === null) {
      return;
    }

    const state = this.#state;
    const isEdit = state.character !== null;

    for (const sectionKey of [CharacterModal.#BasicsSectionKey, ...CharacterModal.#CardSections.map((section) => section.key)]) {
      const shownSection = this.#modalRoot.querySelector(`#${CharacterModal.#SectionIdPrefix}${sectionKey}`);
      if (shownSection !== null) {
        if (shownSection.open) {
          state.openSections.add(sectionKey);
        } else {
          state.openSections.delete(sectionKey);
        }
      }
    }

    const backdrop = this.#documentRef.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop && !state.busy) {
        this.close();
      }
    });

    const card = this.#documentRef.createElement('form');
    card.className = 'modal-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'character-modal-title');
    card.noValidate = true;

    const header = this.#documentRef.createElement('div');
    header.className = 'modal-header';

    const titleHeading = this.#documentRef.createElement('h2');
    titleHeading.id = 'character-modal-title';
    titleHeading.className = 'modal-title';
    titleHeading.textContent = isEdit ? 'Edit Character' : 'Add Character';

    const closeButton = this.#documentRef.createElement('button');
    closeButton.id = CharacterModal.#CloseButtonId;
    closeButton.type = 'button';
    closeButton.className = 'btn btn-ghost btn-compact';
    closeButton.textContent = 'Close';
    closeButton.disabled = state.busy;
    closeButton.addEventListener('click', () => {
      if (!state.busy) {
        this.close();
      }
    });
    header.append(titleHeading, closeButton);

    const body = this.#documentRef.createElement('div');
    body.className = 'modal-body';
    const basics = CollapsibleSection.build({
      documentRef: this.#documentRef,
      id: `${CharacterModal.#SectionIdPrefix}${CharacterModal.#BasicsSectionKey}`,
      key: CharacterModal.#BasicsSectionKey,
      title: 'Basics',
      openKeys: state.openSections,
    });
    body.append(basics.details);

    const identityRow = this.#documentRef.createElement('div');
    identityRow.className = 'form-grid-two';

    const nameInput = this.#documentRef.createElement('input');
    nameInput.id = 'char-name-input';
    nameInput.type = 'text';
    nameInput.maxLength = 60;
    nameInput.required = true;
    nameInput.setAttribute('aria-required', 'true');
    nameInput.className = 'field-control';
    nameInput.value = state.values.name;
    nameInput.disabled = state.busy;
    nameInput.placeholder = 'Character name';

    const slugInput = this.#documentRef.createElement('input');
    slugInput.id = 'char-slug-input';
    slugInput.type = 'text';
    slugInput.maxLength = 48;
    slugInput.required = true;
    slugInput.setAttribute('aria-required', 'true');
    slugInput.pattern = '^[a-z0-9][a-z0-9_-]{0,47}$';
    slugInput.className = 'field-control';
    slugInput.value = state.values.slug;
    slugInput.disabled = state.busy;
    slugInput.placeholder = 'lowercase_slug';

    nameInput.addEventListener('input', () => {
      state.values.name = nameInput.value;
      if (!state.slugManuallyEdited) {
        const autoSlug = nameInput.value
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, '_')
          .replace(/^[_-]+|[_-]+$/g, '')
          .slice(0, 48);
        state.values.slug = autoSlug;
        slugInput.value = autoSlug;
      }
    });

    slugInput.addEventListener('input', () => {
      state.slugManuallyEdited = true;
      state.values.slug = slugInput.value;
    });

    identityRow.append(
      this.#createField('Name (max 60)', nameInput, { required: true }),
      this.#createField('Slug', slugInput, { required: true }),
    );
    basics.content.append(identityRow);

    const aliasesInput = this.#documentRef.createElement('input');
    aliasesInput.id = 'char-aliases-input';
    aliasesInput.type = 'text';
    aliasesInput.className = 'field-control';
    aliasesInput.value = state.values.aliasesText;
    aliasesInput.disabled = state.busy;
    aliasesInput.placeholder = 'Comma-separated aliases (optional)';
    aliasesInput.addEventListener('input', () => {
      state.values.aliasesText = aliasesInput.value;
    });
    basics.content.append(this.#createField('Aliases', aliasesInput));

    const tierRow = this.#documentRef.createElement('div');
    tierRow.className = 'form-grid-two';

    const tierSelect = this.#documentRef.createElement('select');
    tierSelect.id = 'char-tier-select';
    tierSelect.className = 'field-control';
    tierSelect.disabled = state.busy;

    const mainOption = this.#documentRef.createElement('option');
    mainOption.value = 'main';
    mainOption.textContent = 'Main';
    const recurringOption = this.#documentRef.createElement('option');
    recurringOption.value = 'recurring';
    recurringOption.textContent = 'Recurring';
    tierSelect.append(mainOption, recurringOption);
    tierSelect.value = state.values.tier;
    tierSelect.addEventListener('change', () => {
      state.values.tier = tierSelect.value;
    });

    const initialsInput = this.#documentRef.createElement('input');
    initialsInput.id = 'char-initials-input';
    initialsInput.type = 'text';
    initialsInput.maxLength = 4;
    initialsInput.className = 'field-control';
    initialsInput.value = state.values.avatarInitials;
    initialsInput.disabled = state.busy;
    initialsInput.placeholder = 'Auto';
    initialsInput.addEventListener('input', () => {
      state.values.avatarInitials = initialsInput.value;
    });

    tierRow.append(
      this.#createField('Tier', tierSelect),
      this.#createField('Avatar initials', initialsInput),
    );
    basics.content.append(tierRow);

    const playerLabel = this.#documentRef.createElement('label');
    playerLabel.className = 'checkbox-row';
    const playerCheckbox = this.#documentRef.createElement('input');
    playerCheckbox.id = 'char-player-checkbox';
    playerCheckbox.type = 'checkbox';
    playerCheckbox.checked = state.values.isPlayer;
    playerCheckbox.disabled = state.busy;
    playerCheckbox.addEventListener('change', () => {
      state.values.isPlayer = playerCheckbox.checked;
    });
    const playerText = this.#documentRef.createElement('span');
    playerText.textContent = 'Player character (POV protagonist)';
    playerLabel.append(playerCheckbox, playerText);
    basics.content.append(playerLabel);

    const modelGroup = this.#documentRef.createElement('div');
    modelGroup.className = 'model-slot-group';

    const modelInput = this.#documentRef.createElement('input');
    modelInput.id = 'char-model-input';
    modelInput.type = 'text';
    modelInput.className = 'field-control';
    modelInput.value = state.values.modelOverride;
    modelInput.disabled = state.busy;
    modelInput.placeholder = 'Optional OpenRouter model override';
    modelGroup.append(this.#createField('Model override', modelInput));

    if (state.modelCatalog !== null || typeof state.onRefreshModels === 'function') {
      const pickerToolbar = this.#documentRef.createElement('div');
      pickerToolbar.className = 'action-row-split';

      const filterInput = this.#documentRef.createElement('input');
      filterInput.id = 'char-model-filter';
      filterInput.type = 'search';
      filterInput.className = 'field-control';
      filterInput.placeholder = 'Filter models...';
      filterInput.value = state.modelFilter;
      filterInput.disabled = state.busy;

      const modelSelect = this.#documentRef.createElement('select');
      modelSelect.id = 'char-model-picker';
      modelSelect.className = 'field-control model-picker-select';
      modelSelect.setAttribute('aria-label', 'Model override quick pick');
      modelSelect.disabled = state.busy;
      this.#populateOverrideSelect(modelSelect, state.values.modelOverride, state.modelFilter);

      if (typeof state.onRefreshModels === 'function') {
        const refreshBtn = this.#documentRef.createElement('button');
        refreshBtn.id = CharacterModal.#RefreshButtonId;
        refreshBtn.type = 'button';
        refreshBtn.className = state.catalogLoading
          ? 'btn btn-secondary btn-compact is-loading'
          : 'btn btn-secondary btn-compact';
        refreshBtn.disabled = state.busy || state.catalogLoading;
        refreshBtn.textContent = state.catalogLoading
          ? ModelCatalogView.RefreshBusyLabel
          : ModelCatalogView.RefreshLabel;
        refreshBtn.addEventListener('click', () => {
          state.refreshFocusPending = true;
          return state.onRefreshModels();
        });
        pickerToolbar.append(filterInput, refreshBtn);
      } else {
        pickerToolbar.append(filterInput);
      }

      filterInput.addEventListener('input', () => {
        state.modelFilter = filterInput.value;
        this.#populateOverrideSelect(modelSelect, state.values.modelOverride, state.modelFilter);
      });

      modelInput.addEventListener('input', () => {
        state.values.modelOverride = modelInput.value;
        this.#populateOverrideSelect(modelSelect, state.values.modelOverride, state.modelFilter);
      });

      modelSelect.addEventListener('change', () => {
        state.values.modelOverride = modelSelect.value;
        modelInput.value = modelSelect.value;
      });

      modelGroup.append(pickerToolbar, modelSelect);

      const catalogStatusText = ModelCatalogView.statusText(state.modelCatalog, state.catalogLoading);
      if (catalogStatusText.length > 0) {
        const catalogStatus = this.#documentRef.createElement('div');
        catalogStatus.className = 'item-meta';
        catalogStatus.textContent = catalogStatusText;
        modelGroup.append(catalogStatus);
      }
      if (state.catalogError.length > 0) {
        const catalogAlert = this.#documentRef.createElement('div');
        catalogAlert.className = 'inline-alert is-danger';
        catalogAlert.setAttribute('role', 'alert');
        catalogAlert.textContent = state.catalogError;
        modelGroup.append(catalogAlert);
      }
      if (typeof state.modelCatalog?.warning === 'string' && state.modelCatalog.warning.length > 0) {
        const warningAlert = this.#documentRef.createElement('div');
        warningAlert.className = 'inline-alert is-warning';
        warningAlert.textContent = state.modelCatalog.warning;
        modelGroup.append(warningAlert);
      }
    } else {
      modelInput.addEventListener('input', () => {
        state.values.modelOverride = modelInput.value;
      });
    }

    basics.content.append(modelGroup);

    const tokenGroup = this.#documentRef.createElement('div');
    tokenGroup.className = 'field-group';
    const tokenLabel = this.#documentRef.createElement('span');
    tokenLabel.className = 'field-label';
    tokenLabel.textContent = 'Avatar color token';
    const tokenPicker = this.#documentRef.createElement('div');
    tokenPicker.className = 'token-picker';
    tokenPicker.setAttribute('role', 'radiogroup');
    tokenPicker.setAttribute('aria-label', 'Avatar color token');

    for (const tokenEntry of CharacterModal.#AvatarTokens) {
      const isSelected = state.values.avatarToken === tokenEntry.value;
      const optionButton = this.#documentRef.createElement('button');
      optionButton.id = `${CharacterModal.#AvatarButtonIdPrefix}${tokenEntry.value}`;
      optionButton.type = 'button';
      optionButton.className = isSelected ? 'token-option is-active' : 'token-option';
      optionButton.setAttribute('role', 'radio');
      optionButton.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      optionButton.disabled = state.busy;
      optionButton.addEventListener('click', () => {
        if (!state.busy) {
          state.values.avatarToken = tokenEntry.value;
          this.#render();
        }
      });

      const swatch = this.#documentRef.createElement('span');
      swatch.className = `avatar-swatch avatar-${tokenEntry.value}`;
      swatch.setAttribute('aria-hidden', 'true');

      const labelSpan = this.#documentRef.createElement('span');
      labelSpan.textContent = tokenEntry.label;

      optionButton.append(swatch, labelSpan);
      tokenPicker.append(optionButton);
    }
    tokenGroup.append(tokenLabel, tokenPicker);
    basics.content.append(tokenGroup);

    const avatarRow = this.#documentRef.createElement(CharacterModal.#AvatarUi.DivTag);
    avatarRow.className = CharacterModal.#AvatarUi.FieldGroupClass;
    const avatarLabel = this.#documentRef.createElement(CharacterModal.#AvatarUi.SpanTag);
    avatarLabel.className = CharacterModal.#AvatarUi.FieldLabelClass;
    avatarLabel.textContent = CharacterModal.#AvatarUi.LabelText;
    const avatarControls = this.#documentRef.createElement(CharacterModal.#AvatarUi.DivTag);
    avatarControls.className = CharacterModal.#AvatarUi.RowClass;

    if (isEdit) {
      const previewFrame = this.#documentRef.createElement(CharacterModal.#AvatarUi.SpanTag);
      previewFrame.className = CharacterModal.#AvatarUi.PreviewClass;
      const tokenClass = CharacterModal.#ValidAvatarTokens.has(state.values.avatarToken)
        ? state.values.avatarToken
        : CharacterModal.#AvatarUi.DefaultToken;
      const fallbackBadge = this.#documentRef.createElement(CharacterModal.#AvatarUi.SpanTag);
      fallbackBadge.className = `${CharacterModal.#AvatarUi.BadgePrefix}${tokenClass}`;
      fallbackBadge.setAttribute(CharacterModal.#AvatarUi.AriaHiddenAttr, CharacterModal.#AvatarUi.TrueText);
      const trimmedName = state.values.name.trim();
      const trimmedInitials = state.values.avatarInitials.trim();
      fallbackBadge.textContent = trimmedInitials.length > CharacterModal.#AvatarUi.Zero
        ? trimmedInitials
        : (trimmedName.slice(CharacterModal.#AvatarUi.Zero, CharacterModal.#AvatarUi.InitialsLength).toUpperCase() ||
          CharacterModal.#AvatarUi.DefaultInitials);

      const avatarUrl = state.character.hasAvatar === true && this.#avatarUrlBuilder !== null
        ? this.#avatarUrlBuilder(state.character.id, state.character.avatarUpdatedAt ?? null)
        : CharacterModal.#AvatarUi.EmptyText;
      if (typeof avatarUrl === typeof CharacterModal.#AvatarUi.EmptyText && avatarUrl.length > CharacterModal.#AvatarUi.Zero) {
        const previewImg = this.#documentRef.createElement(CharacterModal.#AvatarUi.ImgTag);
        previewImg.className = CharacterModal.#AvatarUi.PreviewImgClass;
        previewImg.src = avatarUrl;
        previewImg.alt = `${trimmedName || CharacterModal.#AvatarUi.DefaultName}${CharacterModal.#AvatarUi.PortraitAltSuffix}`;
        previewImg.addEventListener(CharacterModal.#AvatarUi.ErrorEvent, () => {
          previewFrame.replaceChildren(fallbackBadge);
        });
        previewFrame.append(previewImg);
      } else {
        previewFrame.append(fallbackBadge);
      }

      const changeAvatarBtn = this.#documentRef.createElement(CharacterModal.#AvatarUi.ButtonTag);
      changeAvatarBtn.id = CharacterModal.#ChangeAvatarButtonId;
      changeAvatarBtn.type = CharacterModal.#AvatarUi.ButtonType;
      changeAvatarBtn.className = CharacterModal.#AvatarUi.ButtonClass;
      changeAvatarBtn.textContent = CharacterModal.#ChangeAvatarLabel;
      changeAvatarBtn.disabled = state.busy || this.#onChangeAvatar === null;
      changeAvatarBtn.addEventListener(CharacterModal.#AvatarUi.ClickEvent, () => {
        if (!state.busy && this.#onChangeAvatar !== null) {
          this.#onChangeAvatar(state.character, changeAvatarBtn);
        }
      });
      avatarControls.append(previewFrame, changeAvatarBtn);
    } else {
      const changeAvatarBtn = this.#documentRef.createElement(CharacterModal.#AvatarUi.ButtonTag);
      changeAvatarBtn.id = CharacterModal.#ChangeAvatarButtonId;
      changeAvatarBtn.type = CharacterModal.#AvatarUi.ButtonType;
      changeAvatarBtn.className = CharacterModal.#AvatarUi.ButtonClass;
      changeAvatarBtn.textContent = CharacterModal.#ChangeAvatarLabel;
      changeAvatarBtn.disabled = true;

      const helperHint = this.#documentRef.createElement(CharacterModal.#AvatarUi.ParagraphTag);
      helperHint.className = CharacterModal.#AvatarUi.HelperHintClass;
      helperHint.textContent = CharacterModal.#UnsavedAvatarHint;
      avatarControls.append(changeAvatarBtn, helperHint);
    }
    avatarRow.append(avatarLabel, avatarControls);
    basics.content.append(avatarRow);

    for (const section of CharacterModal.#CardSections) {
      const cardSection = CollapsibleSection.build({
        documentRef: this.#documentRef,
        id: `${CharacterModal.#SectionIdPrefix}${section.key}`,
        key: section.key,
        title: section.title,
        openKeys: state.openSections,
      });
      for (const field of section.fields) {
        const control = this.#documentRef.createElement(field.single ? 'input' : 'textarea');
        control.id = `${CharacterModal.#CardFieldIdPrefix}${field.name}`;
        control.className = 'field-control';
        control.value = state.values.card[field.name];
        control.disabled = state.busy;
        if (field.single) {
          control.type = 'text';
        } else {
          control.rows = 3;
        }
        control.addEventListener('input', () => {
          state.values.card[field.name] = control.value;
        });
        const group = this.#createField(field.label, control);
        if (field.book !== null) {
          const bookText = state.values.bookHints[field.book];
          const hint = this.#documentRef.createElement('p');
          hint.id = `${CharacterModal.#CardHintIdPrefix}${field.book}`;
          hint.className = bookText === undefined ? 'field-hint is-hidden' : 'field-hint';
          hint.textContent = bookText === undefined ? '' : `${CharacterModal.#HintPrefix}${bookText}`;
          group.append(hint);
        }
        cardSection.content.append(group);
      }
      if (section.hasExamples) {
        const examplesGroup = this.#documentRef.createElement('div');
        examplesGroup.className = 'field-group';
        const examplesLabel = this.#documentRef.createElement('span');
        examplesLabel.className = 'field-label';
        examplesLabel.textContent = 'Speech examples';
        examplesGroup.append(examplesLabel);
        for (const [index, example] of state.values.speechExamples.entries()) {
          const exampleRow = this.#documentRef.createElement('div');
          exampleRow.className = 'example-row';
          const exampleInput = this.#documentRef.createElement('input');
          exampleInput.id = `${CharacterModal.#ExampleInputIdPrefix}${index}`;
          exampleInput.type = 'text';
          exampleInput.className = 'field-control';
          exampleInput.value = example;
          exampleInput.disabled = state.busy;
          exampleInput.setAttribute('aria-label', `Speech example ${index + 1}`);
          exampleInput.addEventListener('input', () => {
            state.values.speechExamples[index] = exampleInput.value;
          });
          const removeButton = this.#documentRef.createElement('button');
          removeButton.id = `${CharacterModal.#ExampleRemoveIdPrefix}${index}`;
          removeButton.type = 'button';
          removeButton.className = 'btn btn-secondary btn-compact';
          removeButton.textContent = 'Remove';
          removeButton.disabled = state.busy;
          removeButton.addEventListener('click', () => {
            state.values.speechExamples.splice(index, 1);
            this.#keepRender();
            const nextFocusId = index > 0
              ? `${CharacterModal.#ExampleRemoveIdPrefix}${index - 1}`
              : CharacterModal.#ExampleAddButtonId;
            this.#modalRoot.querySelector(`#${nextFocusId}`).focus();
          });
          exampleRow.append(exampleInput, removeButton);
          examplesGroup.append(exampleRow);
        }
        const addExampleButton = this.#documentRef.createElement('button');
        addExampleButton.id = CharacterModal.#ExampleAddButtonId;
        addExampleButton.type = 'button';
        addExampleButton.className = 'btn btn-secondary btn-compact';
        addExampleButton.textContent = 'Add example';
        addExampleButton.disabled = state.busy;
        addExampleButton.addEventListener('click', () => {
          state.values.speechExamples.push('');
          this.#keepRender();
          this.#modalRoot
            .querySelector(`#${CharacterModal.#ExampleInputIdPrefix}${state.values.speechExamples.length - 1}`)
            .focus();
        });
        examplesGroup.append(addExampleButton);
        cardSection.content.append(examplesGroup);
      }
      body.append(cardSection.details);
    }
    if (this.#lorebook !== null) {
      body.append(this.#lorebook.build());
    }

    if (state.errorMessage.length > 0) {
      const errorBox = this.#documentRef.createElement('div');
      errorBox.className = 'inline-alert is-danger';
      errorBox.setAttribute('role', 'alert');
      errorBox.textContent = state.errorMessage;
      body.append(errorBox);
    }
    this.#firstWarningElement = null;
    for (const saveWarning of state.warnings) {
      const warningBox = this.#documentRef.createElement('div');
      warningBox.className = 'inline-alert is-warning';
      warningBox.textContent = saveWarning;
      body.append(warningBox);
      if (this.#firstWarningElement === null) {
        this.#firstWarningElement = warningBox;
      }
    }

    const footer = this.#documentRef.createElement('div');
    footer.className = 'modal-footer';

    const actions = this.#documentRef.createElement('div');
    actions.className = 'modal-footer-actions';

    const cancelButton = this.#documentRef.createElement('button');
    cancelButton.id = CharacterModal.#CancelButtonId;
    cancelButton.type = 'button';
    cancelButton.className = 'btn btn-secondary';
    cancelButton.textContent = 'Cancel';
    cancelButton.disabled = state.busy;
    cancelButton.addEventListener('click', () => {
      if (!state.busy) {
        this.close();
      }
    });

    const saveButton = this.#documentRef.createElement('button');
    saveButton.id = CharacterModal.#SaveButtonId;
    saveButton.type = 'submit';
    saveButton.className = state.busy ? 'btn btn-primary is-loading' : 'btn btn-primary';
    saveButton.textContent = state.busy ? 'Saving...' : 'Save';
    saveButton.disabled = state.busy;

    actions.append(cancelButton, saveButton);
    footer.append(actions);

    card.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (state.busy) {
        return;
      }

      const trimmedName = state.values.name.trim();
      const normalizedSlug = state.values.slug.trim().toLowerCase();
      if (trimmedName.length === 0) {
        state.errorMessage = 'Name is required.';
        this.#render();
        return;
      }
      if (trimmedName.length > 60) {
        state.errorMessage = 'Name must be 60 characters or fewer.';
        this.#render();
        return;
      }
      if (trimmedName.toLowerCase() === 'narrator') {
        state.errorMessage = 'Name "Narrator" is reserved.';
        this.#render();
        return;
      }
      if (!/^[a-z0-9][a-z0-9_-]{0,47}$/.test(normalizedSlug)) {
        state.errorMessage = 'Slug must start with a-z or 0-9 and contain only a-z, 0-9, _, or - (max 48 chars).';
        this.#render();
        return;
      }
      if (normalizedSlug === 'narrator') {
        state.errorMessage = 'Slug "narrator" is reserved.';
        this.#render();
        return;
      }

      const aliases = state.values.aliasesText
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);
      const trimmedOverride = state.values.modelOverride.trim();
      const trimmedInitials = state.values.avatarInitials.trim();

      const payload = {
        name: trimmedName,
        slug: normalizedSlug,
        aliases,
        tier: state.values.tier,
        isPlayer: state.values.isPlayer,
        modelOverride: trimmedOverride.length > 0 ? trimmedOverride : null,
        card: {
          ...Object.fromEntries(
            CharacterModal.#TextFieldNames.map((fieldName) => [fieldName, state.values.card[fieldName].trim()]),
          ),
          speechExamples: state.values.speechExamples
            .map((example) => example.trim())
            .filter((example) => example.length > 0),
        },
        avatarToken: state.values.avatarToken,
      };
      if (trimmedInitials.length > 0) {
        payload.avatarInitials = trimmedInitials.slice(0, 4);
      }

      state.busy = true;
      state.errorMessage = '';
      state.warnings = [];
      this.#render();
      try {
        const savedCharacter = await this.#onSave(payload, state.character);
        const saveWarnings = Array.isArray(savedCharacter?.warnings) ? savedCharacter.warnings : [];
        if (saveWarnings.length === 0) {
          this.close();
        } else if (this.#state === state) {
          const lorebookElement = this.#modalRoot.querySelector(
            `#${CharacterModal.#SectionIdPrefix}${CharacterModal.#LorebookSectionKey}`,
          );
          const wasLorebookOpen = lorebookElement !== null && lorebookElement.open === true;
          const keepsLorebook = this.#lorebook !== null
            && state.character !== null
            && state.character.id === savedCharacter.id
            && savedCharacter.isPlayer !== true;
          state.character = savedCharacter;
          state.values = CharacterModal.#buildValues(savedCharacter);
          state.slugManuallyEdited = true;
          state.warnings = saveWarnings;
          state.busy = false;
          if (!keepsLorebook) {
            this.#lorebook = this.#createLorebook(savedCharacter, { isOpen: wasLorebookOpen });
          }
          this.#render({ focusName: false });
          FocusKeeper.reveal(this.#firstWarningElement);
          if (wasLorebookOpen && this.#lorebook !== null) {
            this.#lorebook.load();
          }
        }
      } catch (saveError) {
        if (this.#state === state) {
          state.busy = false;
          state.errorMessage = ErrorText.of(saveError);
          this.#render();
        }
      }
    });

    card.append(header, body, footer);
    backdrop.append(card);
    this.#modalRoot.replaceChildren(backdrop);

    if (focusName && !state.busy && typeof nameInput.focus === 'function') {
      nameInput.focus();
    }
  }

  /**
   * @param {string} [returnFocusId]
   * @param {{takeFocus?: boolean}} [options]
   * @returns {void}
   */
  #keepRender(returnFocusId = '', { takeFocus = false } = {}) {
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#modalRoot,
      scrollSelector: CharacterModal.#ScrollSelector,
      renderFn: () => {
        this.#render({ focusName: false });
      },
      returnFocusId,
    });
    if (
      returnFocusId.length > 0
      && this.#documentRef !== null
      && (takeFocus || this.#documentRef.activeElement === this.#documentRef.body)
    ) {
      const target = this.#modalRoot.querySelector(`#${returnFocusId}`);
      if (target !== null) {
        target.focus();
      }
    }
  }

  /**
   * @param {{id: string, isPlayer?: boolean} | null} character
   * @param {{isOpen: boolean}} options
   * @returns {LorebookSection | null}
   */
  #createLorebook(character, { isOpen }) {
    if (character !== null && character.isPlayer === true) {
      return null;
    }
    const section = new LorebookSection({
      documentRef: this.#documentRef,
      api: this.#api,
      campaignId: this.#state.campaignId,
      character,
      sectionId: `${CharacterModal.#SectionIdPrefix}${CharacterModal.#LorebookSectionKey}`,
      isOpen,
      requestRender: (returnFocusId, options) => {
        if (this.#lorebook === section) {
          this.#keepRender(returnFocusId, options);
        }
      },
      onChanged: () => {
        if (typeof this.#onEntriesChanged === 'function') {
          this.#onEntriesChanged();
        }
      },
      isCurrent: () => this.#lorebook === section,
    });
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
    group.className = 'field-group';

    const label = this.#documentRef.createElement('label');
    label.className = 'field-label';
    if (typeof controlElement.id === 'string' && controlElement.id.length > 0) {
      label.setAttribute('for', controlElement.id);
    }
    label.textContent = labelText;

    if (required) {
      const marker = this.#documentRef.createElement('span');
      marker.className = 'required-marker';
      marker.setAttribute('aria-hidden', 'true');
      marker.textContent = '*';
      label.append(marker);
    }

    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {HTMLSelectElement} selectElement
   * @param {string} currentValue
   * @param {string} filterQuery
   * @returns {void}
   */
  #populateOverrideSelect(selectElement, currentValue, filterQuery) {
    ModelCatalogView.populateSelect({
      documentRef: this.#documentRef,
      selectElement,
      catalog: this.#state.modelCatalog,
      currentValue,
      filterQuery,
      emptyOptionText: CharacterModal.#TierDefaultPlaceholder,
      hiddenOptionText: ModelCatalogView.SelectPlaceholder,
    });
  }
}
