import { AlertBanner } from './AlertBanner.mjs';
import { CharacterCardSchema } from './CharacterCardSchema.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { ModalLayer } from './ModalLayer.mjs';

export class CharacterModal {
  static #AllowedConstructorKeys = Object.freeze(new Set([
    'modalRoot',
    'documentRef',
    'api',
    'avatarUrlBuilder',
    'onChangeAvatar',
    'onSetPresence',
    'onOpenEditor',
  ]));

  static #AllowedOpenKeys = Object.freeze(new Set([
    'character',
    'campaignId',
    'presence',
    'showPresence',
    'triggerElement',
    'triggerId',
  ]));

  static #AllowedUpdateKeys = Object.freeze(new Set([
    'presence',
  ]));

  static #SectionKey = Object.freeze({
    Basics: 'basics',
    Lorebook: 'lorebook',
    Relationships: 'relationships',
  });

  static #HighlightKinds = Object.freeze(new Set([
    'status',
    'want',
  ]));

  static #PhysicalFields = Object.freeze([
    'age',
    'hair',
    'eyes',
    'height',
  ]);

  static #Ids = Object.freeze({
    Title: 'character-modal-title',
    Close: 'char-modal-close',
    ChangeAvatar: 'char-change-avatar-btn',
    JumpLorebook: 'char-jump-lorebook-btn',
    JumpRelationships: 'char-jump-relationships-btn',
    ViewEdit: 'char-view-edit-btn',
    PresencePrefix: 'char-presence-',
  });

  static #Css = Object.freeze({
    Backdrop: 'modal-backdrop',
    Card: 'modal-card character-modal-card',
    Header: 'modal-header sheet-modal-header',
    HeaderMain: 'sheet-header-main',
    PortraitFrame: 'sheet-portrait-frame',
    PreviewImgClass: 'char-avatar-preview-img',
    BadgePrefix: 'char-avatar-preview-badge avatar-',
    Identity: 'sheet-identity',
    Title: 'modal-title',
    Badges: 'pill-group',
    Meta: 'item-meta',
    Body: 'modal-body sheet-modal-body',
    ScrollSelector: '.modal-card',
    ActionBar: 'sheet-action-bar',
    ActionButtons: 'sheet-action-buttons',
    PresenceBar: 'pill-group sheet-presence-bar',
    PillBtn: 'pill-btn',
    Section: 'sheet-section',
    SectionTitle: 'section-title',
    FieldValue: 'sheet-field-value',
    LorebookList: 'card-list',
    LorebookCard: 'item-card',
    LorebookHead: 'item-card-row',
    LorebookText: 'item-copy',
    TagPill: 'tag-pill',
    TagWarning: 'is-warning',
    TagSuccess: 'is-success',
    AlertDanger: 'inline-alert is-danger',
    Button: 'btn',
    Primary: 'btn-primary',
    Secondary: 'btn-secondary',
    Ghost: 'btn-ghost',
    Compact: 'btn-compact',
    Active: 'is-active',
    Loading: 'is-loading',
    AvatarPlayerToken: 'player',
    AvatarSlateToken: 'slate',
  });

  static #Copy = Object.freeze({
    Empty: '',
    Space: ' ',
    MiddleDot: ' · ',
    DefaultName: 'Character',
    PortraitAltSuffix: ' portrait',
    AtPrefix: '@',
    PlayerBadge: 'Player',
    MainBadge: 'Main',
    RecurringBadge: 'Recurring',
    ArchivedBadge: 'Archived',
    AliasesPrefix: 'Aliases: ',
    AliasesSeparator: ', ',
    Close: 'Close',
    ChangeAvatar: 'Change avatar',
    Lorebook: 'Lorebook',
    Relationships: 'Relationships',
    EditCharacter: 'Edit character',
    PhysicalTitle: 'Appearance',
    PersonalityTitle: 'Personality',
    KnowledgeDomainsTitle: 'Knowledge domains',
    StatusAndWantsTitle: 'Status & Wants',
    CurrentEntryState: 'current',
    PersonalitySummaryField: 'personalitySummary',
  });

  static #Variant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
    Ghost: 'ghost',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    HeadingTwo: 'h2',
    HeadingThree: 'h3',
    Span: 'span',
    Paragraph: 'p',
    Button: 'button',
    Img: 'img',
    Section: 'section',
  });

  static #Attr = Object.freeze({
    Role: 'role',
    Dialog: 'dialog',
    AriaModal: 'aria-modal',
    AriaLabelledBy: 'aria-labelledby',
    AriaHidden: 'aria-hidden',
    True: 'true',
    ButtonType: 'button',
  });

  static #Event = Object.freeze({
    Click: 'click',
    Keydown: 'keydown',
    Error: 'error',
    Escape: 'Escape',
  });

  static #Type = Object.freeze({
    Object: 'object',
    Function: 'function',
    String: 'string',
    Undefined: 'undefined',
  });

  static #Numbers = Object.freeze({
    Zero: 0,
    One: 1,
    ViewLoreLimit: 50,
  });

  static #Error = Object.freeze({
    Options: 'CharacterModal options must be a plain object.',
    UnknownOptionPrefix: 'Unknown CharacterModal option: ',
    OpenOptions: 'CharacterModal.open options must be a plain object.',
    UnknownOpenOptionPrefix: 'Unknown CharacterModal.open option: ',
    UpdateOptions: 'CharacterModal.updateCharacter options must be a plain object.',
    UnknownUpdateOptionPrefix: 'Unknown CharacterModal.updateCharacter option: ',
    ModalRoot: 'modalRoot element is required.',
    Api: 'api client is required.',
    CharacterRequired: 'CharacterModal.open requires a character object.',
    AvatarUrlBuilder: 'avatarUrlBuilder must be a function or null.',
    OnChangeAvatar: 'onChangeAvatar must be a function or null.',
    OnSetPresence: 'onSetPresence must be a function or null.',
    OnOpenEditor: 'onOpenEditor must be a function or null.',
  });

  #modalRoot;
  #documentRef;
  #api;
  #avatarUrlBuilder;
  #onChangeAvatar;
  #onSetPresence;
  #onOpenEditor;
  #state = null;
  #keyHandler = null;
  #backdropElement = null;
  #viewLoreSeq = CharacterModal.#Numbers.Zero;

  /**
   * @param {{modalRoot: HTMLElement, documentRef?: Document | null, api: object, avatarUrlBuilder?: ((characterId: string, updatedAt: string | null) => string) | null, onChangeAvatar?: ((character: object, triggerElement: HTMLElement) => void) | null, onSetPresence?: ((characterId: string, mode: string) => Promise<void>) | null, onOpenEditor?: ((character: object, sectionKey: string) => void) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    CharacterModal.#assertPlainOptions(
      options,
      CharacterModal.#AllowedConstructorKeys,
      CharacterModal.#Error.Options,
      CharacterModal.#Error.UnknownOptionPrefix,
    );
    const {
      modalRoot,
      documentRef = null,
      api,
      avatarUrlBuilder = null,
      onChangeAvatar = null,
      onSetPresence = null,
      onOpenEditor = null,
    } = options;
    if (modalRoot === null || typeof modalRoot !== CharacterModal.#Type.Object) {
      throw new TypeError(CharacterModal.#Error.ModalRoot);
    }
    if (api === null || typeof api !== CharacterModal.#Type.Object) {
      throw new TypeError(CharacterModal.#Error.Api);
    }
    if (avatarUrlBuilder !== null && typeof avatarUrlBuilder !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.AvatarUrlBuilder);
    }
    if (onChangeAvatar !== null && typeof onChangeAvatar !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.OnChangeAvatar);
    }
    if (onSetPresence !== null && typeof onSetPresence !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.OnSetPresence);
    }
    if (onOpenEditor !== null && typeof onOpenEditor !== CharacterModal.#Type.Function) {
      throw new TypeError(CharacterModal.#Error.OnOpenEditor);
    }
    this.#modalRoot = modalRoot;
    this.#documentRef = documentRef ?? (typeof document !== CharacterModal.#Type.Undefined ? document : null);
    this.#api = api;
    this.#avatarUrlBuilder = avatarUrlBuilder;
    this.#onChangeAvatar = onChangeAvatar;
    this.#onSetPresence = onSetPresence;
    this.#onOpenEditor = onOpenEditor;
  }

  /**
   * @param {string} name
   * @returns {string}
   * @throws {RangeError}
   */
  static fieldLabel(name) {
    return CharacterCardSchema.fieldLabel(name);
  }

  /**
   * @param {unknown} options
   * @param {ReadonlySet<string>} allowedKeys
   * @param {string} invalidMessage
   * @param {string} unknownPrefix
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(options, allowedKeys, invalidMessage, unknownPrefix) {
    if (options === null || typeof options !== CharacterModal.#Type.Object || Array.isArray(options)) {
      throw new TypeError(invalidMessage);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (!allowedKeys.has(optionKey)) {
        throw new TypeError(`${unknownPrefix}${String(optionKey)}`);
      }
    }
  }

  /**
   * @param {string} rawPresence
   * @returns {string}
   */
  static #normalizePresence(rawPresence) {
    if (rawPresence === CharacterCardSchema.Presence.Present) {
      return CharacterCardSchema.Presence.Present;
    }
    if (rawPresence === CharacterCardSchema.Presence.Remote) {
      return CharacterCardSchema.Presence.Remote;
    }
    return CharacterCardSchema.Presence.Absent;
  }

  /**
   * @returns {boolean}
   */
  isOpen() {
    return this.#state !== null;
  }

  /**
   * @returns {string | null}
   */
  getOpenCharacterId() {
    return this.#state?.character?.id ?? null;
  }

  /**
   * @param {{character: object, campaignId?: string | null, presence?: string, showPresence?: boolean, triggerElement?: HTMLElement | null, triggerId?: string | null}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  open(options = {}) {
    CharacterModal.#assertPlainOptions(
      options,
      CharacterModal.#AllowedOpenKeys,
      CharacterModal.#Error.OpenOptions,
      CharacterModal.#Error.UnknownOpenOptionPrefix,
    );
    const {
      character,
      campaignId = null,
      presence = CharacterCardSchema.Presence.Absent,
      showPresence = false,
      triggerElement = null,
      triggerId = null,
    } = options;
    if (character === null || typeof character !== CharacterModal.#Type.Object || Array.isArray(character)) {
      throw new TypeError(CharacterModal.#Error.CharacterRequired);
    }
    this.close({ restoreFocus: false });

    const resolvedTriggerId = typeof triggerId === CharacterModal.#Type.String &&
      triggerId.trim().length > CharacterModal.#Numbers.Zero
      ? triggerId.trim()
      : (typeof triggerElement?.id === CharacterModal.#Type.String &&
        triggerElement.id.trim().length > CharacterModal.#Numbers.Zero
        ? triggerElement.id.trim()
        : null);

    this.#state = {
      character: { ...character },
      campaignId: typeof campaignId === CharacterModal.#Type.String &&
        campaignId.length > CharacterModal.#Numbers.Zero
        ? campaignId
        : null,
      presence: CharacterModal.#normalizePresence(presence),
      showPresence: Boolean(showPresence),
      triggerElement,
      triggerId: resolvedTriggerId,
      presenceBusy: false,
      presenceError: CharacterModal.#Copy.Empty,
      viewLoreEntries: [],
    };

    if (
      this.#documentRef !== null &&
      typeof this.#documentRef.addEventListener === CharacterModal.#Type.Function
    ) {
      this.#keyHandler = (event) => {
        if (event.key !== CharacterModal.#Event.Escape || event.defaultPrevented) {
          return;
        }
        if (this.#state !== null && !this.#state.presenceBusy) {
          event.preventDefault();
          this.close();
        }
      };
      this.#documentRef.addEventListener(CharacterModal.#Event.Keydown, this.#keyHandler);
    }

    this.#render({ focusInitial: true });

    if (
      this.#state.character.isPlayer !== true &&
      this.#state.campaignId !== null &&
      typeof this.#state.character.id === CharacterModal.#Type.String &&
      this.#state.character.id.length > CharacterModal.#Numbers.Zero &&
      typeof this.#api.listCardEntries === CharacterModal.#Type.Function
    ) {
      const targetState = this.#state;
      this.#viewLoreSeq += CharacterModal.#Numbers.One;
      const requestSeq = this.#viewLoreSeq;
      void this.#api
        .listCardEntries(targetState.campaignId, targetState.character.id, {
          state: CharacterModal.#Copy.CurrentEntryState,
          limit: CharacterModal.#Numbers.ViewLoreLimit,
        })
        .then((page) => {
          if (this.#state !== targetState || requestSeq !== this.#viewLoreSeq) {
            return;
          }
          const rawItems = Array.isArray(page?.items) ? page.items : [];
          targetState.viewLoreEntries = rawItems.filter(
            (entry) =>
              entry !== null &&
              typeof entry === CharacterModal.#Type.Object &&
              typeof entry.kind === CharacterModal.#Type.String &&
              CharacterModal.#HighlightKinds.has(entry.kind) &&
              typeof entry.text === CharacterModal.#Type.String &&
              entry.text.trim().length > CharacterModal.#Numbers.Zero,
          );
          this.#keepRender();
        })
        .catch(() => {
          if (this.#state !== targetState || requestSeq !== this.#viewLoreSeq) {
            return;
          }
          targetState.viewLoreEntries = [];
        });
    }
  }

  /**
   * @param {object} character
   * @param {{presence?: string}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  updateCharacter(character, options = {}) {
    CharacterModal.#assertPlainOptions(
      options,
      CharacterModal.#AllowedUpdateKeys,
      CharacterModal.#Error.UpdateOptions,
      CharacterModal.#Error.UnknownUpdateOptionPrefix,
    );
    if (
      this.#state === null ||
      character === null ||
      typeof character !== CharacterModal.#Type.Object ||
      character.id !== this.#state.character?.id
    ) {
      return;
    }
    this.#state.character = {
      ...this.#state.character,
      ...character,
      card: {
        ...(this.#state.character.card !== null && typeof this.#state.character.card === CharacterModal.#Type.Object
          ? this.#state.character.card
          : {}),
        ...(character.card !== null && typeof character.card === CharacterModal.#Type.Object ? character.card : {}),
      },
    };
    if (typeof options.presence === CharacterModal.#Type.String) {
      this.#state.presence = CharacterModal.#normalizePresence(options.presence);
    }
    this.#keepRender();
  }

  /**
   * @param {{restoreFocus?: boolean}} [options]
   * @returns {void}
   */
  close({ restoreFocus = true } = {}) {
    const previousState = this.#state;
    this.#state = null;
    this.#viewLoreSeq += CharacterModal.#Numbers.One;
    if (
      this.#keyHandler !== null &&
      this.#documentRef !== null &&
      typeof this.#documentRef.removeEventListener === CharacterModal.#Type.Function
    ) {
      this.#documentRef.removeEventListener(CharacterModal.#Event.Keydown, this.#keyHandler);
    }
    this.#keyHandler = null;
    ModalLayer.unmount(this.#modalRoot, this.#backdropElement);
    this.#backdropElement = null;

    if (restoreFocus && previousState !== null) {
      const triggerElement = previousState.triggerElement;
      if (
        triggerElement !== null &&
        typeof triggerElement.focus === CharacterModal.#Type.Function &&
        triggerElement.isConnected !== false
      ) {
        triggerElement.focus();
        return;
      }
      if (
        previousState.triggerId !== null &&
        this.#documentRef !== null &&
        typeof this.#documentRef.querySelector === CharacterModal.#Type.Function
      ) {
        const fallbackTarget = this.#documentRef.querySelector(`#${previousState.triggerId}`);
        if (fallbackTarget !== null && typeof fallbackTarget.focus === CharacterModal.#Type.Function) {
          fallbackTarget.focus();
        }
      }
    }
  }

  /**
   * @param {string} [returnFocusId]
   * @param {{takeFocus?: boolean}} [options]
   * @returns {void}
   */
  #keepRender(returnFocusId = CharacterModal.#Copy.Empty, { takeFocus = false } = {}) {
    if (this.#state === null || this.#documentRef === null) {
      return;
    }
    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#modalRoot,
      scrollSelector: CharacterModal.#Css.ScrollSelector,
      renderFn: () => {
        this.#render({ focusInitial: false });
      },
      returnFocusId,
    });
    if (
      returnFocusId.length > CharacterModal.#Numbers.Zero &&
      (takeFocus || this.#documentRef.activeElement === this.#documentRef.body)
    ) {
      const target = this.#modalRoot.querySelector(`#${returnFocusId}`);
      if (target !== null && typeof target.focus === CharacterModal.#Type.Function) {
        target.focus();
      }
    }
  }

  /**
   * @param {{focusInitial?: boolean}} [options]
   * @returns {void}
   */
  #render({ focusInitial = false } = {}) {
    const state = this.#state;
    const doc = this.#documentRef;
    if (state === null || doc === null) {
      return;
    }
    const character = state.character;
    const isPlayer = character.isPlayer === true;
    const displayName = typeof character.name === CharacterModal.#Type.String &&
      character.name.trim().length > CharacterModal.#Numbers.Zero
      ? character.name.trim()
      : CharacterModal.#Copy.DefaultName;

    const backdrop = doc.createElement(CharacterModal.#Tag.Div);
    backdrop.className = CharacterModal.#Css.Backdrop;
    ModalLayer.bindBackdropDismiss(backdrop, {
      shouldDismiss: () => !state.presenceBusy,
      onDismiss: () => {
        this.close();
      },
    });

    const card = doc.createElement(CharacterModal.#Tag.Div);
    card.className = CharacterModal.#Css.Card;
    card.setAttribute(CharacterModal.#Attr.Role, CharacterModal.#Attr.Dialog);
    card.setAttribute(CharacterModal.#Attr.AriaModal, CharacterModal.#Attr.True);
    card.setAttribute(CharacterModal.#Attr.AriaLabelledBy, CharacterModal.#Ids.Title);

    const header = doc.createElement(CharacterModal.#Tag.Div);
    header.className = CharacterModal.#Css.Header;

    const headerMain = doc.createElement(CharacterModal.#Tag.Div);
    headerMain.className = CharacterModal.#Css.HeaderMain;

    const portraitFrame = doc.createElement(CharacterModal.#Tag.Div);
    portraitFrame.className = CharacterModal.#Css.PortraitFrame;
    const rawToken = typeof character.avatarToken === CharacterModal.#Type.String
      ? character.avatarToken
      : CharacterModal.#Copy.Empty;
    const tokenClass = isPlayer
      ? CharacterModal.#Css.AvatarPlayerToken
      : (CharacterCardSchema.ValidAvatarTokenSet.has(rawToken)
        ? rawToken
        : CharacterModal.#Css.AvatarSlateToken);
    const initialsText = typeof character.avatarInitials === CharacterModal.#Type.String &&
      character.avatarInitials.trim().length > CharacterModal.#Numbers.Zero
      ? character.avatarInitials.trim()
      : CharacterCardSchema.deriveInitials(displayName);
    const fallbackBadge = doc.createElement(CharacterModal.#Tag.Span);
    fallbackBadge.className = `${CharacterModal.#Css.BadgePrefix}${tokenClass}`;
    fallbackBadge.setAttribute(CharacterModal.#Attr.AriaHidden, CharacterModal.#Attr.True);
    fallbackBadge.textContent = initialsText;

    if (character.hasAvatar === true && this.#avatarUrlBuilder !== null) {
      const portraitImg = doc.createElement(CharacterModal.#Tag.Img);
      portraitImg.className = CharacterModal.#Css.PreviewImgClass;
      portraitImg.src = this.#avatarUrlBuilder(character.id, character.avatarUpdatedAt ?? null);
      portraitImg.alt = `${displayName}${CharacterModal.#Copy.PortraitAltSuffix}`;
      portraitImg.addEventListener(CharacterModal.#Event.Error, () => {
        portraitFrame.replaceChildren(fallbackBadge);
      });
      portraitFrame.append(portraitImg);
    } else {
      portraitFrame.append(fallbackBadge);
    }

    const identity = doc.createElement(CharacterModal.#Tag.Div);
    identity.className = CharacterModal.#Css.Identity;

    const titleEl = doc.createElement(CharacterModal.#Tag.HeadingTwo);
    titleEl.id = CharacterModal.#Ids.Title;
    titleEl.className = CharacterModal.#Css.Title;
    titleEl.textContent = displayName;
    identity.append(titleEl);

    const badges = doc.createElement(CharacterModal.#Tag.Div);
    badges.className = CharacterModal.#Css.Badges;
    if (typeof character.slug === CharacterModal.#Type.String && character.slug.length > CharacterModal.#Numbers.Zero) {
      const slugMeta = doc.createElement(CharacterModal.#Tag.Span);
      slugMeta.className = CharacterModal.#Css.Meta;
      slugMeta.textContent = `${CharacterModal.#Copy.AtPrefix}${character.slug}`;
      badges.append(slugMeta);
    }
    if (isPlayer) {
      badges.append(this.#buildPill(CharacterModal.#Copy.PlayerBadge, CharacterModal.#Css.TagSuccess));
    } else {
      const tierLabel = character.tier === CharacterCardSchema.Tier.Recurring
        ? CharacterModal.#Copy.RecurringBadge
        : CharacterModal.#Copy.MainBadge;
      badges.append(this.#buildPill(tierLabel));
    }
    if (character.archived === true) {
      badges.append(this.#buildPill(CharacterModal.#Copy.ArchivedBadge, CharacterModal.#Css.TagWarning));
    }
    identity.append(badges);

    const aliases = Array.isArray(character.aliases)
      ? character.aliases.filter(
          (alias) => typeof alias === CharacterModal.#Type.String && alias.trim().length > CharacterModal.#Numbers.Zero,
        )
      : [];
    if (aliases.length > CharacterModal.#Numbers.Zero) {
      const aliasesLine = doc.createElement(CharacterModal.#Tag.Paragraph);
      aliasesLine.className = CharacterModal.#Css.Meta;
      aliasesLine.textContent = `${CharacterModal.#Copy.AliasesPrefix}${aliases.join(CharacterModal.#Copy.AliasesSeparator)}`;
      identity.append(aliasesLine);
    }

    headerMain.append(portraitFrame, identity);

    const closeButton = this.#buildButton(CharacterModal.#Copy.Close, {
      id: CharacterModal.#Ids.Close,
      variant: CharacterModal.#Variant.Ghost,
      compact: true,
      disabled: state.presenceBusy,
      onClick: () => {
        if (!state.presenceBusy) {
          this.close();
        }
      },
    });
    header.append(headerMain, closeButton);

    const body = doc.createElement(CharacterModal.#Tag.Div);
    body.className = CharacterModal.#Css.Body;

    const actionBar = doc.createElement(CharacterModal.#Tag.Div);
    actionBar.className = CharacterModal.#Css.ActionBar;

    if (state.showPresence && character.archived !== true && this.#onSetPresence !== null) {
      const presenceBar = doc.createElement(CharacterModal.#Tag.Div);
      presenceBar.className = CharacterModal.#Css.PresenceBar;
      for (const modeOption of CharacterCardSchema.PresenceOptions) {
        const isActive = state.presence === modeOption.value;
        const pillBtn = doc.createElement(CharacterModal.#Tag.Button);
        pillBtn.id = `${CharacterModal.#Ids.PresencePrefix}${modeOption.value}`;
        pillBtn.type = CharacterModal.#Attr.ButtonType;
        const classes = [CharacterModal.#Css.PillBtn];
        if (isActive) {
          classes.push(CharacterModal.#Css.Active);
        }
        if (state.presenceBusy) {
          classes.push(CharacterModal.#Css.Loading);
        }
        pillBtn.className = classes.join(CharacterModal.#Copy.Space);
        pillBtn.disabled = state.presenceBusy;
        pillBtn.textContent = modeOption.label;
        pillBtn.addEventListener(CharacterModal.#Event.Click, async () => {
          if (state.presenceBusy || state.presence === modeOption.value || this.#onSetPresence === null) {
            return;
          }
          state.presenceBusy = true;
          state.presenceError = CharacterModal.#Copy.Empty;
          this.#keepRender(pillBtn.id, { takeFocus: true });
          try {
            await this.#onSetPresence(character.id, modeOption.value);
            if (this.#state === state) {
              state.presence = modeOption.value;
            }
          } catch (presenceError) {
            if (this.#state === state) {
              state.presenceError = ErrorText.of(presenceError);
            }
          } finally {
            if (this.#state === state) {
              state.presenceBusy = false;
              this.#keepRender(pillBtn.id, { takeFocus: true });
            }
          }
        });
        presenceBar.append(pillBtn);
      }
      actionBar.append(presenceBar);
    }

    const actionButtons = doc.createElement(CharacterModal.#Tag.Div);
    actionButtons.className = CharacterModal.#Css.ActionButtons;

    const changeAvatarButton = this.#buildButton(CharacterModal.#Copy.ChangeAvatar, {
      id: CharacterModal.#Ids.ChangeAvatar,
      variant: CharacterModal.#Variant.Secondary,
      compact: true,
      disabled: state.presenceBusy || this.#onChangeAvatar === null,
      onClick: () => {
        if (!state.presenceBusy && this.#onChangeAvatar !== null) {
          this.#onChangeAvatar(state.character, changeAvatarButton);
        }
      },
    });
    actionButtons.append(changeAvatarButton);

    if (!isPlayer) {
      actionButtons.append(
        this.#buildButton(CharacterModal.#Copy.Lorebook, {
          id: CharacterModal.#Ids.JumpLorebook,
          variant: CharacterModal.#Variant.Secondary,
          compact: true,
          disabled: state.presenceBusy || this.#onOpenEditor === null,
          onClick: () => {
            if (!state.presenceBusy && this.#onOpenEditor !== null) {
              const targetCharacter = state.character;
              this.close({ restoreFocus: false });
              this.#onOpenEditor(targetCharacter, CharacterModal.#SectionKey.Lorebook);
            }
          },
        }),
        this.#buildButton(CharacterModal.#Copy.Relationships, {
          id: CharacterModal.#Ids.JumpRelationships,
          variant: CharacterModal.#Variant.Secondary,
          compact: true,
          disabled: state.presenceBusy || this.#onOpenEditor === null,
          onClick: () => {
            if (!state.presenceBusy && this.#onOpenEditor !== null) {
              const targetCharacter = state.character;
              this.close({ restoreFocus: false });
              this.#onOpenEditor(targetCharacter, CharacterModal.#SectionKey.Relationships);
            }
          },
        }),
      );
    }

    actionButtons.append(
      this.#buildButton(CharacterModal.#Copy.EditCharacter, {
        id: CharacterModal.#Ids.ViewEdit,
        variant: CharacterModal.#Variant.Primary,
        compact: true,
        disabled: state.presenceBusy || this.#onOpenEditor === null,
        onClick: () => {
          if (!state.presenceBusy && this.#onOpenEditor !== null) {
            const targetCharacter = state.character;
            this.close({ restoreFocus: false });
            this.#onOpenEditor(targetCharacter, CharacterModal.#SectionKey.Basics);
          }
        },
      }),
    );

    actionBar.append(actionButtons);
    body.append(actionBar);

    if (state.presenceError.length > CharacterModal.#Numbers.Zero) {
      body.append(
        AlertBanner.build({
          documentRef: doc,
          message: state.presenceError,
          className: CharacterModal.#Css.AlertDanger,
          isAlertRole: true,
          onDismiss: () => {
            state.presenceError = CharacterModal.#Copy.Empty;
            this.#keepRender();
          },
        }),
      );
    }

    const cardFields = character.card !== null && typeof character.card === CharacterModal.#Type.Object
      ? character.card
      : {};

    const physicalParts = [];
    for (const fieldName of CharacterModal.#PhysicalFields) {
      const rawValue = cardFields[fieldName];
      if (typeof rawValue === CharacterModal.#Type.String && rawValue.trim().length > CharacterModal.#Numbers.Zero) {
        physicalParts.push(rawValue.trim());
      }
    }
    if (physicalParts.length > CharacterModal.#Numbers.Zero) {
      const physicalSection = this.#buildSection(CharacterModal.#Copy.PhysicalTitle);
      const physicalLine = doc.createElement(CharacterModal.#Tag.Paragraph);
      physicalLine.className = CharacterModal.#Css.FieldValue;
      physicalLine.textContent = physicalParts.join(CharacterModal.#Copy.MiddleDot);
      physicalSection.append(physicalLine);
      body.append(physicalSection);
    }

    const personalityValue = cardFields[CharacterModal.#Copy.PersonalitySummaryField];
    if (
      typeof personalityValue === CharacterModal.#Type.String &&
      personalityValue.trim().length > CharacterModal.#Numbers.Zero
    ) {
      const personalitySection = this.#buildSection(CharacterModal.#Copy.PersonalityTitle);
      const personalityParagraph = doc.createElement(CharacterModal.#Tag.Paragraph);
      personalityParagraph.className = CharacterModal.#Css.FieldValue;
      personalityParagraph.textContent = personalityValue.trim();
      personalitySection.append(personalityParagraph);
      body.append(personalitySection);
    }

    const knowledgeDomains = Array.isArray(character.knowledgeDomains)
      ? character.knowledgeDomains.filter(
          (domain) => typeof domain === CharacterModal.#Type.String && domain.trim().length > CharacterModal.#Numbers.Zero,
        )
      : [];
    if (knowledgeDomains.length > CharacterModal.#Numbers.Zero) {
      const domainsSection = this.#buildSection(CharacterModal.#Copy.KnowledgeDomainsTitle);
      const domainPills = doc.createElement(CharacterModal.#Tag.Div);
      domainPills.className = CharacterModal.#Css.Badges;
      for (const domain of knowledgeDomains) {
        domainPills.append(this.#buildPill(domain.trim()));
      }
      domainsSection.append(domainPills);
      body.append(domainsSection);
    }

    if (!isPlayer && state.viewLoreEntries.length > CharacterModal.#Numbers.Zero) {
      const loreSection = this.#buildSection(CharacterModal.#Copy.StatusAndWantsTitle);
      const loreList = doc.createElement(CharacterModal.#Tag.Div);
      loreList.className = CharacterModal.#Css.LorebookList;
      for (const entry of state.viewLoreEntries) {
        const entryCard = doc.createElement(CharacterModal.#Tag.Div);
        entryCard.className = CharacterModal.#Css.LorebookCard;

        const entryHead = doc.createElement(CharacterModal.#Tag.Div);
        entryHead.className = CharacterModal.#Css.LorebookHead;
        const kindLabel = CharacterCardSchema.LorebookKindLabels[entry.kind] ?? entry.kind;
        entryHead.append(this.#buildPill(kindLabel));

        const entryText = doc.createElement(CharacterModal.#Tag.Paragraph);
        entryText.className = CharacterModal.#Css.LorebookText;
        entryText.textContent = entry.text.trim();

        entryCard.append(entryHead, entryText);
        loreList.append(entryCard);
      }
      loreSection.append(loreList);
      body.append(loreSection);
    }

    card.append(header, body);
    backdrop.append(card);
    this.#backdropElement = ModalLayer.mount(this.#modalRoot, this.#backdropElement, backdrop);

    if (focusInitial && !state.presenceBusy && typeof closeButton.focus === CharacterModal.#Type.Function) {
      closeButton.focus();
    }
  }

  /**
   * @param {string} titleText
   * @returns {HTMLElement}
   */
  #buildSection(titleText) {
    const sectionEl = this.#documentRef.createElement(CharacterModal.#Tag.Section);
    sectionEl.className = CharacterModal.#Css.Section;
    const heading = this.#documentRef.createElement(CharacterModal.#Tag.HeadingThree);
    heading.className = CharacterModal.#Css.SectionTitle;
    heading.textContent = titleText;
    sectionEl.append(heading);
    return sectionEl;
  }

  /**
   * @param {string} text
   * @param {string} [extraClass]
   * @returns {HTMLElement}
   */
  #buildPill(text, extraClass = CharacterModal.#Copy.Empty) {
    const pill = this.#documentRef.createElement(CharacterModal.#Tag.Span);
    pill.className = extraClass.length > CharacterModal.#Numbers.Zero
      ? `${CharacterModal.#Css.TagPill} ${extraClass}`
      : CharacterModal.#Css.TagPill;
    pill.textContent = text;
    return pill;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = CharacterModal.#Copy.Empty,
      variant = CharacterModal.#Variant.Secondary,
      compact = false,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const button = this.#documentRef.createElement(CharacterModal.#Tag.Button);
    if (id.length > CharacterModal.#Numbers.Zero) {
      button.id = id;
    }
    button.type = CharacterModal.#Attr.ButtonType;
    const classes = [CharacterModal.#Css.Button];
    if (variant === CharacterModal.#Variant.Primary) {
      classes.push(CharacterModal.#Css.Primary);
    } else if (variant === CharacterModal.#Variant.Ghost) {
      classes.push(CharacterModal.#Css.Ghost);
    } else {
      classes.push(CharacterModal.#Css.Secondary);
    }
    if (compact) {
      classes.push(CharacterModal.#Css.Compact);
    }
    button.className = classes.join(CharacterModal.#Copy.Space);
    button.disabled = disabled;
    button.textContent = label;
    if (typeof onClick === CharacterModal.#Type.Function) {
      button.addEventListener(CharacterModal.#Event.Click, onClick);
    }
    return button;
  }
}
