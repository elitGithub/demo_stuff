import { CollapsibleSection } from './CollapsibleSection.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';

export class CharacterSheetModal {
  static #Copy = Object.freeze({
    Empty: '',
    Space: ' ',
    Close: 'Close',
    EditCharacter: 'Edit character',
    Opening: 'Opening...',
    ChangeAvatar: 'Change avatar',
    PlayerBadge: 'Player',
    MainBadge: 'Main',
    RecurringBadge: 'Recurring',
    ArchivedBadge: 'Archived',
    AliasesPrefix: 'Aliases: ',
    AliasesSeparator: ', ',
    AtPrefix: '@',
    PortraitSuffix: ' portrait',
    DefaultName: 'Character',
    DefaultInitials: 'CH',
    AppearanceTitle: 'Appearance',
    PersonalityTitle: 'Personality & Behavior',
    VoiceTitle: 'Voice & Speech',
    SpeechExamplesTitle: 'Speech examples',
    ContextTitle: 'Context & Notes',
    IntimateTitle: 'Intimate Preferences',
    LorebookTitle: 'Character Lorebook',
    LorebookLoading: 'Loading lorebook...',
    LorebookEmpty: 'No current lorebook entries yet.',
    RelationshipPrefix: 'Relationship with ',
    MissingAboutName: 'someone',
  });

  static #Presence = Object.freeze({
    Present: 'present',
    Remote: 'remote',
    Absent: 'absent',
  });

  static #PresenceLabels = Object.freeze({
    present: 'Present',
    remote: 'Remote',
    absent: 'Absent',
  });

  static #PresenceModes = Object.freeze([
    Object.freeze({ value: CharacterSheetModal.#Presence.Present, label: 'Present' }),
    Object.freeze({ value: CharacterSheetModal.#Presence.Remote, label: 'Remote' }),
    Object.freeze({ value: CharacterSheetModal.#Presence.Absent, label: 'Absent' }),
  ]);

  static #ValidTokens = new Set(['sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral']);

  static #LorebookKindLabels = Object.freeze({
    direction: 'Direction',
    status: 'Status',
    relationship: 'Relationship',
    want: 'Want',
    belief: 'Belief',
    like: 'Like',
    dislike: 'Dislike',
    sexual_preference: 'Sexual preference',
    trait: 'Trait',
    habit: 'Habit',
    ability: 'Ability',
    other: 'Other',
  });

  static #FieldGroups = Object.freeze({
    Appearance: Object.freeze([
      Object.freeze({ key: 'age', label: 'Age' }),
      Object.freeze({ key: 'height', label: 'Height' }),
      Object.freeze({ key: 'body', label: 'Body' }),
      Object.freeze({ key: 'hair', label: 'Hair' }),
      Object.freeze({ key: 'eyes', label: 'Eyes' }),
      Object.freeze({ key: 'face', label: 'Face' }),
      Object.freeze({ key: 'features', label: 'Distinguishing features' }),
    ]),
    Personality: Object.freeze([
      Object.freeze({ key: 'personalitySummary', label: 'Personality summary' }),
      Object.freeze({ key: 'traits', label: 'Traits' }),
      Object.freeze({ key: 'habits', label: 'Habits' }),
      Object.freeze({ key: 'behavior', label: 'Behavior' }),
      Object.freeze({ key: 'likes', label: 'Likes' }),
      Object.freeze({ key: 'dislikes', label: 'Dislikes' }),
    ]),
    Voice: Object.freeze([
      Object.freeze({ key: 'speakingStyle', label: 'Speaking style' }),
      Object.freeze({ key: 'speakingQuirks', label: 'Speech quirks' }),
    ]),
    Context: Object.freeze([
      Object.freeze({ key: 'scenario', label: 'Scenario' }),
      Object.freeze({ key: 'characterNote', label: 'Character note' }),
    ]),
    Intimate: Object.freeze([
      Object.freeze({ key: 'sexualityOrientation', label: 'Orientation' }),
      Object.freeze({ key: 'sexualityLikes', label: 'Sexual likes' }),
      Object.freeze({ key: 'sexualityDislikes', label: 'Sexual dislikes' }),
      Object.freeze({ key: 'sexualityKinks', label: 'Kinks' }),
    ]),
  });

  static #Ids = Object.freeze({
    Title: 'character-sheet-title',
    Close: 'character-sheet-close',
    Edit: 'character-sheet-edit-btn',
    ChangeAvatar: 'character-sheet-avatar-btn',
    PresencePrefix: 'character-sheet-presence-',
    IntimateSection: 'character-sheet-intimate-section',
    IntimateKey: 'intimate',
  });

  static #Css = Object.freeze({
    Backdrop: 'modal-backdrop',
    Card: 'modal-card sheet-modal-card',
    Header: 'modal-header sheet-modal-header',
    HeaderMain: 'sheet-header-main',
    PortraitFrame: 'sheet-portrait-frame',
    PortraitImg: 'sheet-portrait-img',
    PortraitBadgePrefix: 'sheet-portrait-badge avatar-',
    Identity: 'sheet-identity',
    Title: 'modal-title',
    Badges: 'pill-group',
    Meta: 'item-meta',
    Body: 'modal-body sheet-modal-body',
    ScrollSelector: '.modal-card',
    ActionBar: 'sheet-action-bar',
    ActionRow: 'sheet-action-buttons',
    PresenceBar: 'pill-group sheet-presence-bar',
    PillBtn: 'pill-btn',
    Section: 'sheet-section',
    SectionTitle: 'section-title',
    FieldGrid: 'sheet-field-list',
    FieldRow: 'sheet-field-row',
    FieldLabel: 'sheet-field-label',
    FieldValue: 'sheet-field-value',
    SpeechList: 'sheet-speech-list',
    SpeechItem: 'sheet-speech-item',
    LorebookList: 'card-list',
    LorebookCard: 'item-card',
    LorebookHead: 'item-card-row',
    LorebookText: 'item-copy',
    TagPill: 'tag-pill',
    TagWarning: 'is-warning',
    TagSuccess: 'is-success',
    TagDanger: 'is-danger',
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

  static #Tier = Object.freeze({
    Recurring: 'recurring',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    HeadingTwo: 'h2',
    HeadingThree: 'h3',
    Span: 'span',
    Paragraph: 'p',
    Button: 'button',
    Img: 'img',
    Ul: 'ul',
    Li: 'li',
    Section: 'section',
  });

  static #Attr = Object.freeze({
    Role: 'role',
    Dialog: 'dialog',
    Alert: 'alert',
    AriaModal: 'aria-modal',
    AriaLabelledBy: 'aria-labelledby',
    AriaHidden: 'aria-hidden',
    True: 'true',
  });

  static #Type = Object.freeze({
    Object: 'object',
    Function: 'function',
    String: 'string',
    Button: 'button',
    Undefined: 'undefined',
  });

  static #Event = Object.freeze({
    Click: 'click',
    Keydown: 'keydown',
    Error: 'error',
    Escape: 'Escape',
  });

  static #Variant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
    Ghost: 'ghost',
  });

  static #Numbers = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
  });

  static #CampaignTypeSolo = 'solo';
  static #RelationshipKind = 'relationship';
  static #WhitespacePattern = /\s+/;

  static #Error = Object.freeze({
    Options: 'CharacterSheetModal options must be a plain object.',
    ModalRoot: 'modalRoot element is required.',
    EditCallback: 'onEditCharacter callback is required.',
    OptionalCallback: 'Optional CharacterSheetModal callbacks must be functions or null.',
    OpenOptions: 'CharacterSheetModal.open requires campaign and character objects.',
  });

  #modalRoot;
  #documentRef;
  #avatarUrlBuilder;
  #onEditCharacter;
  #onChangeAvatar;
  #onSetPresence;
  #onLoadLorebook;

  #state = null;
  #keyHandler = null;
  #requestSeq = 0;

  /**
   * @param {{modalRoot: HTMLElement, documentRef?: Document | null, avatarUrlBuilder?: ((characterId: string, updatedAt: string | null) => string) | null, onEditCharacter: (character: object) => Promise<void> | void, onChangeAvatar?: ((character: object, triggerElement: HTMLElement) => void) | null, onSetPresence?: ((characterId: string, mode: string) => Promise<void>) | null, onLoadLorebook?: ((campaignId: string, characterId: string) => Promise<Array<object> | {items: Array<object>}>) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== CharacterSheetModal.#Type.Object || Array.isArray(options)) {
      throw new TypeError(CharacterSheetModal.#Error.Options);
    }
    const {
      modalRoot,
      documentRef = null,
      avatarUrlBuilder = null,
      onEditCharacter,
      onChangeAvatar = null,
      onSetPresence = null,
      onLoadLorebook = null,
    } = options;
    if (modalRoot === null || typeof modalRoot !== CharacterSheetModal.#Type.Object) {
      throw new TypeError(CharacterSheetModal.#Error.ModalRoot);
    }
    if (typeof onEditCharacter !== CharacterSheetModal.#Type.Function) {
      throw new TypeError(CharacterSheetModal.#Error.EditCallback);
    }
    for (const optionalCb of [avatarUrlBuilder, onChangeAvatar, onSetPresence, onLoadLorebook]) {
      if (optionalCb !== null && typeof optionalCb !== CharacterSheetModal.#Type.Function) {
        throw new TypeError(CharacterSheetModal.#Error.OptionalCallback);
      }
    }
    this.#modalRoot = modalRoot;
    this.#documentRef = documentRef ?? (typeof document !== CharacterSheetModal.#Type.Undefined ? document : null);
    this.#avatarUrlBuilder = avatarUrlBuilder;
    this.#onEditCharacter = onEditCharacter;
    this.#onChangeAvatar = onChangeAvatar;
    this.#onSetPresence = onSetPresence;
    this.#onLoadLorebook = onLoadLorebook;
  }

  /**
   * @returns {boolean}
   */
  isOpen() {
    return this.#state !== null;
  }

  /**
   * @param {{campaign: object, character: object, presence?: string, triggerElement?: HTMLElement | null}} options
   * @returns {Promise<void>}
   * @throws {TypeError}
   */
  async open(options = {}) {
    if (
      options === null ||
      typeof options !== CharacterSheetModal.#Type.Object ||
      options.campaign === null ||
      typeof options.campaign !== CharacterSheetModal.#Type.Object ||
      options.character === null ||
      typeof options.character !== CharacterSheetModal.#Type.Object
    ) {
      throw new TypeError(CharacterSheetModal.#Error.OpenOptions);
    }
    const {
      campaign,
      character,
      presence = CharacterSheetModal.#Presence.Absent,
      triggerElement = null,
    } = options;

    this.close({ restoreFocus: false });
    this.#requestSeq += CharacterSheetModal.#Numbers.One;
    const requestSeq = this.#requestSeq;
    const hasLoreLoader = this.#onLoadLorebook !== null &&
      typeof campaign.id === CharacterSheetModal.#Type.String &&
      typeof character.id === CharacterSheetModal.#Type.String;

    this.#state = {
      campaign,
      character,
      presence: CharacterSheetModal.#normalizePresence(presence),
      triggerElement,
      openSections: new Set(),
      lorebookLoading: hasLoreLoader,
      lorebookEntries: [],
      lorebookError: CharacterSheetModal.#Copy.Empty,
      presenceBusy: false,
      editBusy: false,
      errorMessage: CharacterSheetModal.#Copy.Empty,
    };

    if (this.#documentRef !== null && typeof this.#documentRef.addEventListener === CharacterSheetModal.#Type.Function) {
      this.#keyHandler = (event) => {
        if (event.key === CharacterSheetModal.#Event.Escape && this.#state !== null && !this.#isBusy()) {
          event.preventDefault();
          this.close();
        }
      };
      this.#documentRef.addEventListener(CharacterSheetModal.#Event.Keydown, this.#keyHandler);
    }

    this.#render({ focusClose: true });

    if (!hasLoreLoader) {
      return;
    }

    try {
      const response = await this.#onLoadLorebook(campaign.id, character.id);
      if (
        requestSeq !== this.#requestSeq ||
        this.#state === null ||
        this.#state.character.id !== character.id
      ) {
        return;
      }
      const entries = Array.isArray(response)
        ? response
        : (Array.isArray(response?.items) ? response.items : []);
      this.#state.lorebookEntries = entries;
      this.#state.lorebookLoading = false;
      this.#render({ focusClose: false });
    } catch (loadError) {
      if (
        requestSeq !== this.#requestSeq ||
        this.#state === null ||
        this.#state.character.id !== character.id
      ) {
        return;
      }
      this.#state.lorebookLoading = false;
      this.#state.lorebookError = ErrorText.of(loadError);
      this.#render({ focusClose: false });
    }
  }

  /**
   * @param {object} character
   * @param {{presence?: string}} [options]
   * @returns {void}
   */
  updateCharacter(character, { presence } = {}) {
    if (
      this.#state === null ||
      character === null ||
      typeof character !== CharacterSheetModal.#Type.Object ||
      character.id !== this.#state.character.id
    ) {
      return;
    }
    this.#state.character = character;
    if (typeof presence === CharacterSheetModal.#Type.String) {
      this.#state.presence = CharacterSheetModal.#normalizePresence(presence);
    }
    this.#render({ focusClose: false });
  }

  /**
   * @param {{restoreFocus?: boolean}} [options]
   * @returns {void}
   */
  close({ restoreFocus = true } = {}) {
    const previousTrigger = this.#state?.triggerElement ?? null;
    this.#requestSeq += CharacterSheetModal.#Numbers.One;
    if (
      this.#keyHandler !== null &&
      this.#documentRef !== null &&
      typeof this.#documentRef.removeEventListener === CharacterSheetModal.#Type.Function
    ) {
      this.#documentRef.removeEventListener(CharacterSheetModal.#Event.Keydown, this.#keyHandler);
    }
    this.#keyHandler = null;
    this.#state = null;
    this.#modalRoot.replaceChildren();
    if (restoreFocus && previousTrigger !== null && typeof previousTrigger.focus === CharacterSheetModal.#Type.Function) {
      previousTrigger.focus();
    }
  }

  /**
   * @param {unknown} rawPresence
   * @returns {string}
   */
  static #normalizePresence(rawPresence) {
    if (rawPresence === CharacterSheetModal.#Presence.Present) {
      return CharacterSheetModal.#Presence.Present;
    }
    if (rawPresence === CharacterSheetModal.#Presence.Remote) {
      return CharacterSheetModal.#Presence.Remote;
    }
    return CharacterSheetModal.#Presence.Absent;
  }

  /**
   * @returns {boolean}
   */
  #isBusy() {
    return this.#state !== null && (this.#state.presenceBusy || this.#state.editBusy);
  }

  /**
   * @param {{focusClose?: boolean, returnFocusId?: string}} [options]
   * @returns {void}
   */
  #render({ focusClose = false, returnFocusId = CharacterSheetModal.#Copy.Empty } = {}) {
    if (this.#state === null || this.#documentRef === null) {
      return;
    }
    const state = this.#state;
    const character = state.character;
    const cardFields = character.card !== null && typeof character.card === CharacterSheetModal.#Type.Object
      ? character.card
      : {};
    const displayName = typeof character.name === CharacterSheetModal.#Type.String &&
      character.name.trim().length > CharacterSheetModal.#Numbers.Zero
      ? character.name.trim()
      : CharacterSheetModal.#Copy.DefaultName;

    const backdrop = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    backdrop.className = CharacterSheetModal.#Css.Backdrop;
    backdrop.addEventListener(CharacterSheetModal.#Event.Click, (event) => {
      if (event.target === backdrop && !this.#isBusy()) {
        this.close();
      }
    });

    const card = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    card.className = CharacterSheetModal.#Css.Card;
    card.setAttribute(CharacterSheetModal.#Attr.Role, CharacterSheetModal.#Attr.Dialog);
    card.setAttribute(CharacterSheetModal.#Attr.AriaModal, CharacterSheetModal.#Attr.True);
    card.setAttribute(CharacterSheetModal.#Attr.AriaLabelledBy, CharacterSheetModal.#Ids.Title);

    const header = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    header.className = CharacterSheetModal.#Css.Header;

    const headerMain = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    headerMain.className = CharacterSheetModal.#Css.HeaderMain;

    const token = CharacterSheetModal.#ValidTokens.has(character.avatarToken)
      ? character.avatarToken
      : character.isPlayer === true
        ? CharacterSheetModal.#Css.AvatarPlayerToken
        : CharacterSheetModal.#Css.AvatarSlateToken;
    let initials = typeof character.avatarInitials === CharacterSheetModal.#Type.String &&
      character.avatarInitials.trim().length > CharacterSheetModal.#Numbers.Zero
      ? character.avatarInitials.trim()
      : CharacterSheetModal.#Copy.Empty;
    if (initials.length === CharacterSheetModal.#Numbers.Zero) {
      const words = displayName.split(CharacterSheetModal.#WhitespacePattern);
      initials = words.length >= CharacterSheetModal.#Numbers.Two
        ? `${words[CharacterSheetModal.#Numbers.Zero][CharacterSheetModal.#Numbers.Zero]}${words[CharacterSheetModal.#Numbers.One][CharacterSheetModal.#Numbers.Zero]}`.toUpperCase()
        : words[CharacterSheetModal.#Numbers.Zero].slice(CharacterSheetModal.#Numbers.Zero, CharacterSheetModal.#Numbers.Two).toUpperCase() || CharacterSheetModal.#Copy.DefaultInitials;
    }

    const portraitFrame = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    portraitFrame.className = CharacterSheetModal.#Css.PortraitFrame;
    const portraitBadge = this.#documentRef.createElement(CharacterSheetModal.#Tag.Span);
    portraitBadge.className = `${CharacterSheetModal.#Css.PortraitBadgePrefix}${token}`;
    portraitBadge.setAttribute(CharacterSheetModal.#Attr.AriaHidden, CharacterSheetModal.#Attr.True);
    portraitBadge.textContent = initials;

    const avatarUrl = character.hasAvatar === true && this.#avatarUrlBuilder !== null
      ? this.#avatarUrlBuilder(character.id, character.avatarUpdatedAt ?? null)
      : CharacterSheetModal.#Copy.Empty;
    if (typeof avatarUrl === CharacterSheetModal.#Type.String && avatarUrl.length > CharacterSheetModal.#Numbers.Zero) {
      const portraitImg = this.#documentRef.createElement(CharacterSheetModal.#Tag.Img);
      portraitImg.className = CharacterSheetModal.#Css.PortraitImg;
      portraitImg.src = avatarUrl;
      portraitImg.alt = `${displayName}${CharacterSheetModal.#Copy.PortraitSuffix}`;
      portraitImg.addEventListener(CharacterSheetModal.#Event.Error, () => {
        portraitFrame.replaceChildren(portraitBadge);
      });
      portraitFrame.append(portraitImg);
    } else {
      portraitFrame.append(portraitBadge);
    }

    const identity = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    identity.className = CharacterSheetModal.#Css.Identity;

    const titleEl = this.#documentRef.createElement(CharacterSheetModal.#Tag.HeadingTwo);
    titleEl.id = CharacterSheetModal.#Ids.Title;
    titleEl.className = CharacterSheetModal.#Css.Title;
    titleEl.textContent = displayName;
    identity.append(titleEl);

    const badges = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    badges.className = CharacterSheetModal.#Css.Badges;
    if (typeof character.slug === CharacterSheetModal.#Type.String && character.slug.length > CharacterSheetModal.#Numbers.Zero) {
      badges.append(this.#buildPill(`${CharacterSheetModal.#Copy.AtPrefix}${character.slug}`));
    }
    if (character.isPlayer === true) {
      badges.append(this.#buildPill(CharacterSheetModal.#Copy.PlayerBadge, CharacterSheetModal.#Css.TagWarning));
    }
    badges.append(
      this.#buildPill(
        character.tier === CharacterSheetModal.#Tier.Recurring
          ? CharacterSheetModal.#Copy.RecurringBadge
          : CharacterSheetModal.#Copy.MainBadge,
      ),
    );
    const presenceClass = state.presence === CharacterSheetModal.#Presence.Present
      ? CharacterSheetModal.#Css.TagSuccess
      : state.presence === CharacterSheetModal.#Presence.Remote
        ? CharacterSheetModal.#Css.TagWarning
        : CharacterSheetModal.#Copy.Empty;
    badges.append(this.#buildPill(CharacterSheetModal.#PresenceLabels[state.presence], presenceClass));
    if (character.archived === true) {
      badges.append(this.#buildPill(CharacterSheetModal.#Copy.ArchivedBadge, CharacterSheetModal.#Css.TagDanger));
    }
    identity.append(badges);

    if (Array.isArray(character.aliases) && character.aliases.length > CharacterSheetModal.#Numbers.Zero) {
      const aliasesMeta = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
      aliasesMeta.className = CharacterSheetModal.#Css.Meta;
      aliasesMeta.textContent = `${CharacterSheetModal.#Copy.AliasesPrefix}${character.aliases.join(CharacterSheetModal.#Copy.AliasesSeparator)}`;
      identity.append(aliasesMeta);
    }

    headerMain.append(portraitFrame, identity);

    const closeBtn = this.#buildButton(CharacterSheetModal.#Copy.Close, {
      id: CharacterSheetModal.#Ids.Close,
      variant: CharacterSheetModal.#Variant.Ghost,
      compact: true,
      disabled: this.#isBusy(),
      onClick: () => {
        if (!this.#isBusy()) {
          this.close();
        }
      },
    });
    header.append(headerMain, closeBtn);

    const body = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    body.className = CharacterSheetModal.#Css.Body;

    const actionBar = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    actionBar.className = CharacterSheetModal.#Css.ActionBar;

    const actionButtons = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    actionButtons.className = CharacterSheetModal.#Css.ActionRow;

    const editBtn = this.#buildButton(CharacterSheetModal.#Copy.EditCharacter, {
      id: CharacterSheetModal.#Ids.Edit,
      variant: CharacterSheetModal.#Variant.Primary,
      compact: true,
      busy: state.editBusy,
      busyLabel: CharacterSheetModal.#Copy.Opening,
      disabled: state.presenceBusy,
      onClick: async () => {
        if (this.#isBusy()) {
          return;
        }
        state.editBusy = true;
        state.errorMessage = CharacterSheetModal.#Copy.Empty;
        this.#render({ focusClose: false });
        try {
          await this.#onEditCharacter(state.character);
        } catch (editError) {
          if (this.#state === state) {
            state.errorMessage = ErrorText.of(editError);
          }
        } finally {
          if (this.#state === state) {
            state.editBusy = false;
            this.#render({ focusClose: false });
          }
        }
      },
    });

    const avatarBtn = this.#buildButton(CharacterSheetModal.#Copy.ChangeAvatar, {
      id: CharacterSheetModal.#Ids.ChangeAvatar,
      variant: CharacterSheetModal.#Variant.Secondary,
      compact: true,
      disabled: this.#isBusy() || this.#onChangeAvatar === null,
      onClick: () => {
        if (!this.#isBusy() && this.#onChangeAvatar !== null) {
          this.#onChangeAvatar(state.character, avatarBtn);
        }
      },
    });
    actionButtons.append(editBtn, avatarBtn);
    actionBar.append(actionButtons);

    if (
      state.campaign.campaignType !== CharacterSheetModal.#CampaignTypeSolo &&
      character.archived !== true &&
      this.#onSetPresence !== null
    ) {
      const presenceBar = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
      presenceBar.className = CharacterSheetModal.#Css.PresenceBar;
      for (const modeOption of CharacterSheetModal.#PresenceModes) {
        const isActive = state.presence === modeOption.value;
        const pillBtn = this.#documentRef.createElement(CharacterSheetModal.#Tag.Button);
        pillBtn.id = `${CharacterSheetModal.#Ids.PresencePrefix}${modeOption.value}`;
        pillBtn.type = CharacterSheetModal.#Type.Button;
        const classes = [CharacterSheetModal.#Css.PillBtn];
        if (isActive) {
          classes.push(CharacterSheetModal.#Css.Active);
        }
        if (state.presenceBusy) {
          classes.push(CharacterSheetModal.#Css.Loading);
        }
        pillBtn.className = classes.join(CharacterSheetModal.#Copy.Space);
        pillBtn.disabled = state.presenceBusy || state.editBusy;
        pillBtn.textContent = modeOption.label;
        pillBtn.addEventListener(CharacterSheetModal.#Event.Click, async () => {
          if (this.#isBusy() || state.presence === modeOption.value) {
            return;
          }
          state.presenceBusy = true;
          state.errorMessage = CharacterSheetModal.#Copy.Empty;
          this.#render({ focusClose: false });
          try {
            await this.#onSetPresence(character.id, modeOption.value);
            if (this.#state === state) {
              state.presence = modeOption.value;
            }
          } catch (presenceError) {
            if (this.#state === state) {
              state.errorMessage = ErrorText.of(presenceError);
            }
          } finally {
            if (this.#state === state) {
              state.presenceBusy = false;
              this.#render({ focusClose: false, returnFocusId: pillBtn.id });
            }
          }
        });
        presenceBar.append(pillBtn);
      }
      actionBar.append(presenceBar);
    }
    body.append(actionBar);

    if (state.errorMessage.length > CharacterSheetModal.#Numbers.Zero) {
      const errorBox = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
      errorBox.className = CharacterSheetModal.#Css.AlertDanger;
      errorBox.setAttribute(CharacterSheetModal.#Attr.Role, CharacterSheetModal.#Attr.Alert);
      errorBox.textContent = state.errorMessage;
      body.append(errorBox);
    }

    const appearanceList = this.#renderFieldRows(cardFields, CharacterSheetModal.#FieldGroups.Appearance);
    if (appearanceList !== null) {
      const sectionEl = this.#buildSection(CharacterSheetModal.#Copy.AppearanceTitle);
      sectionEl.append(appearanceList);
      body.append(sectionEl);
    }

    const personalityList = this.#renderFieldRows(cardFields, CharacterSheetModal.#FieldGroups.Personality);
    if (personalityList !== null) {
      const sectionEl = this.#buildSection(CharacterSheetModal.#Copy.PersonalityTitle);
      sectionEl.append(personalityList);
      body.append(sectionEl);
    }

    const voiceList = this.#renderFieldRows(cardFields, CharacterSheetModal.#FieldGroups.Voice);
    const speechExamples = Array.isArray(cardFields.speechExamples)
      ? cardFields.speechExamples.filter((example) => {
          return typeof example === CharacterSheetModal.#Type.String &&
            example.trim().length > CharacterSheetModal.#Numbers.Zero;
        })
      : [];
    if (voiceList !== null || speechExamples.length > CharacterSheetModal.#Numbers.Zero) {
      const voiceSection = this.#buildSection(CharacterSheetModal.#Copy.VoiceTitle);
      if (voiceList !== null) {
        voiceSection.append(voiceList);
      }
      if (speechExamples.length > CharacterSheetModal.#Numbers.Zero) {
        const examplesLabel = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
        examplesLabel.className = CharacterSheetModal.#Css.FieldLabel;
        examplesLabel.textContent = CharacterSheetModal.#Copy.SpeechExamplesTitle;
        const speechList = this.#documentRef.createElement(CharacterSheetModal.#Tag.Ul);
        speechList.className = CharacterSheetModal.#Css.SpeechList;
        for (const exampleText of speechExamples) {
          const itemEl = this.#documentRef.createElement(CharacterSheetModal.#Tag.Li);
          itemEl.className = CharacterSheetModal.#Css.SpeechItem;
          itemEl.textContent = exampleText;
          speechList.append(itemEl);
        }
        voiceSection.append(examplesLabel, speechList);
      }
      body.append(voiceSection);
    }

    const contextList = this.#renderFieldRows(cardFields, CharacterSheetModal.#FieldGroups.Context);
    if (contextList !== null) {
      const sectionEl = this.#buildSection(CharacterSheetModal.#Copy.ContextTitle);
      sectionEl.append(contextList);
      body.append(sectionEl);
    }

    const intimateList = this.#renderFieldRows(cardFields, CharacterSheetModal.#FieldGroups.Intimate);
    if (intimateList !== null) {
      const intimateCollapsible = CollapsibleSection.build({
        documentRef: this.#documentRef,
        id: CharacterSheetModal.#Ids.IntimateSection,
        key: CharacterSheetModal.#Ids.IntimateKey,
        title: CharacterSheetModal.#Copy.IntimateTitle,
        openKeys: state.openSections,
      });
      intimateCollapsible.content.append(intimateList);
      body.append(intimateCollapsible.details);
    }

    const lorebookSection = this.#buildSection(CharacterSheetModal.#Copy.LorebookTitle);
    if (state.lorebookLoading) {
      const loadingMeta = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
      loadingMeta.className = CharacterSheetModal.#Css.Meta;
      loadingMeta.textContent = CharacterSheetModal.#Copy.LorebookLoading;
      lorebookSection.append(loadingMeta);
    } else if (state.lorebookError.length > CharacterSheetModal.#Numbers.Zero) {
      const loreAlert = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
      loreAlert.className = CharacterSheetModal.#Css.AlertDanger;
      loreAlert.setAttribute(CharacterSheetModal.#Attr.Role, CharacterSheetModal.#Attr.Alert);
      loreAlert.textContent = state.lorebookError;
      lorebookSection.append(loreAlert);
    } else if (state.lorebookEntries.length === CharacterSheetModal.#Numbers.Zero) {
      const emptyMeta = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
      emptyMeta.className = CharacterSheetModal.#Css.Meta;
      emptyMeta.textContent = CharacterSheetModal.#Copy.LorebookEmpty;
      lorebookSection.append(emptyMeta);
    } else {
      const entriesList = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
      entriesList.className = CharacterSheetModal.#Css.LorebookList;
      for (const entry of state.lorebookEntries) {
        const entryCard = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
        entryCard.className = CharacterSheetModal.#Css.LorebookCard;

        const entryHead = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
        entryHead.className = CharacterSheetModal.#Css.LorebookHead;
        const rawKind = typeof entry?.kind === CharacterSheetModal.#Type.String
          ? entry.kind
          : CharacterSheetModal.#Copy.Empty;
        const kindLabel = rawKind === CharacterSheetModal.#RelationshipKind
          ? `${CharacterSheetModal.#Copy.RelationshipPrefix}${
              typeof entry?.aboutName === CharacterSheetModal.#Type.String &&
                entry.aboutName.trim().length > CharacterSheetModal.#Numbers.Zero
                ? entry.aboutName.trim()
                : CharacterSheetModal.#Copy.MissingAboutName
            }`
          : (CharacterSheetModal.#LorebookKindLabels[rawKind] ?? rawKind);
        entryHead.append(this.#buildPill(kindLabel));

        const entryText = this.#documentRef.createElement(CharacterSheetModal.#Tag.Paragraph);
        entryText.className = CharacterSheetModal.#Css.LorebookText;
        entryText.textContent = typeof entry?.text === CharacterSheetModal.#Type.String
          ? entry.text
          : CharacterSheetModal.#Copy.Empty;

        entryCard.append(entryHead, entryText);
        entriesList.append(entryCard);
      }
      lorebookSection.append(entriesList);
    }
    body.append(lorebookSection);

    card.append(header, body);
    backdrop.append(card);
    if (focusClose) {
      this.#modalRoot.replaceChildren(backdrop);
      if (!this.#isBusy() && typeof closeBtn.focus === CharacterSheetModal.#Type.Function) {
        closeBtn.focus();
      }
      return;
    }

    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#modalRoot,
      scrollSelector: CharacterSheetModal.#Css.ScrollSelector,
      renderFn: () => {
        this.#modalRoot.replaceChildren(backdrop);
      },
      returnFocusId,
    });
  }

  /**
   * @param {string} titleText
   * @returns {HTMLElement}
   */
  #buildSection(titleText) {
    const sectionEl = this.#documentRef.createElement(CharacterSheetModal.#Tag.Section);
    sectionEl.className = CharacterSheetModal.#Css.Section;
    const heading = this.#documentRef.createElement(CharacterSheetModal.#Tag.HeadingThree);
    heading.className = CharacterSheetModal.#Css.SectionTitle;
    heading.textContent = titleText;
    sectionEl.append(heading);
    return sectionEl;
  }

  /**
   * @param {object} cardFields
   * @param {ReadonlyArray<{key: string, label: string}>} fieldSpecs
   * @returns {HTMLElement | null}
   */
  #renderFieldRows(cardFields, fieldSpecs) {
    const rows = [];
    for (const spec of fieldSpecs) {
      const rawValue = cardFields[spec.key];
      if (typeof rawValue !== CharacterSheetModal.#Type.String) {
        continue;
      }
      const trimmed = rawValue.trim();
      if (trimmed.length === CharacterSheetModal.#Numbers.Zero) {
        continue;
      }
      const row = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
      row.className = CharacterSheetModal.#Css.FieldRow;
      const labelEl = this.#documentRef.createElement(CharacterSheetModal.#Tag.Span);
      labelEl.className = CharacterSheetModal.#Css.FieldLabel;
      labelEl.textContent = spec.label;
      const valueEl = this.#documentRef.createElement(CharacterSheetModal.#Tag.Paragraph);
      valueEl.className = CharacterSheetModal.#Css.FieldValue;
      valueEl.textContent = trimmed;
      row.append(labelEl, valueEl);
      rows.push(row);
    }
    if (rows.length === CharacterSheetModal.#Numbers.Zero) {
      return null;
    }
    const listEl = this.#documentRef.createElement(CharacterSheetModal.#Tag.Div);
    listEl.className = CharacterSheetModal.#Css.FieldGrid;
    listEl.append(...rows);
    return listEl;
  }

  /**
   * @param {string} text
   * @param {string} [extraClass]
   * @returns {HTMLElement}
   */
  #buildPill(text, extraClass = CharacterSheetModal.#Copy.Empty) {
    const pill = this.#documentRef.createElement(CharacterSheetModal.#Tag.Span);
    pill.className = extraClass.length > CharacterSheetModal.#Numbers.Zero
      ? `${CharacterSheetModal.#Css.TagPill} ${extraClass}`
      : CharacterSheetModal.#Css.TagPill;
    pill.textContent = text;
    return pill;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = CharacterSheetModal.#Copy.Empty,
      variant = CharacterSheetModal.#Variant.Secondary,
      compact = false,
      busy = false,
      busyLabel = CharacterSheetModal.#Copy.Empty,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const button = this.#documentRef.createElement(CharacterSheetModal.#Tag.Button);
    if (id.length > CharacterSheetModal.#Numbers.Zero) {
      button.id = id;
    }
    button.type = CharacterSheetModal.#Type.Button;
    const classes = [CharacterSheetModal.#Css.Button];
    if (variant === CharacterSheetModal.#Variant.Primary) {
      classes.push(CharacterSheetModal.#Css.Primary);
    } else if (variant === CharacterSheetModal.#Variant.Ghost) {
      classes.push(CharacterSheetModal.#Css.Ghost);
    } else {
      classes.push(CharacterSheetModal.#Css.Secondary);
    }
    if (compact) {
      classes.push(CharacterSheetModal.#Css.Compact);
    }
    if (busy) {
      classes.push(CharacterSheetModal.#Css.Loading);
    }
    button.className = classes.join(CharacterSheetModal.#Copy.Space);
    button.disabled = busy || disabled;
    button.textContent = busy && busyLabel.length > CharacterSheetModal.#Numbers.Zero ? busyLabel : label;
    if (typeof onClick === CharacterSheetModal.#Type.Function) {
      button.addEventListener(CharacterSheetModal.#Event.Click, onClick);
    }
    return button;
  }
}
