export class SceneRibbon {
  static #Copy = Object.freeze({
    Empty: '',
    DotSeparator: ' · ',
    UnspecifiedLocation: 'Unspecified location',
    DayPrefix: 'Day ',
    WeekdayOpen: ' (',
    WeekdayClose: ')',
    ShowSceneLabel: 'Show scene',
    EditSceneLabel: 'Edit scene',
    DetailsLabel: 'Details',
    HideLabel: 'Hide',
    FlashbackBadge: 'Flashback',
    FlashbackModeTold: 'told',
    FlashbackToldByPrefix: 'Told by ',
    FlashbackToldFallback: 'Told',
    FlashbackPrivatePrefix: 'Private memory · ',
    FlashbackPrivateFallback: 'Private memory',
    FlashbackEraFallback: 'Past',
    EndFlashbackLabel: 'End flashback',
    EndingFlashbackLabel: 'Ending flashback...',
    HereLabel: 'Here',
    RemoteLabel: 'Remote',
    NoOneHere: 'No one here yet',
    WalkOnPrefix: 'NPC: ',
    OpenSheetPrefix: 'Open ',
    OpenSheetSuffix: ' character sheet',
    OpenWalkOnPrefix: 'Open NPC ',
    DefaultInitials: 'CH',
    DefaultSpeakerName: 'Character',
    DefaultWalkOnName: 'NPC',
  });

  static #SceneTypeLabels = Object.freeze({
    public: 'Public',
    private: 'Private',
  });

  static #BusyLevelLabels = Object.freeze({
    empty: 'Empty',
    sparse: 'Sparse',
    busy: 'Busy',
    packed: 'Packed',
  });

  static #SettingLabels = Object.freeze({
    indoors: 'Indoors',
    outdoors: 'Outdoors',
  });

  static #Class = Object.freeze({
    Root: 'scene-ribbon',
    RootFlashback: 'scene-ribbon scene-ribbon-flashback',
    RootExpanded: 'is-mobile-expanded',
    RootHidden: 'scene-ribbon is-hidden',
    TopRow: 'scene-ribbon-top',
    Summary: 'scene-ribbon-summary',
    Headline: 'scene-ribbon-headline',
    FlashbackBadge: 'scene-ribbon-flashback-badge',
    Location: 'scene-ribbon-location',
    Time: 'scene-ribbon-time',
    Conditions: 'scene-ribbon-conditions',
    ConditionChip: 'scene-ribbon-chip',
    Actions: 'scene-ribbon-actions',
    SecondaryActions: 'scene-ribbon-secondary-actions',
    ShowSceneButton: 'btn btn-secondary btn-compact scene-ribbon-show-btn',
    EditButton: 'btn btn-secondary btn-compact scene-ribbon-edit-btn',
    EndFlashbackButton: 'btn btn-primary btn-compact scene-ribbon-end-flashback-btn',
    EndFlashbackButtonLoading: 'btn btn-primary btn-compact scene-ribbon-end-flashback-btn is-loading',
    ToggleButton: 'btn btn-ghost btn-compact scene-ribbon-toggle-btn',
    Details: 'scene-ribbon-details',
    PresenceRow: 'scene-ribbon-presence',
    Group: 'scene-ribbon-group',
    GroupRemote: 'scene-ribbon-group is-remote',
    Label: 'scene-ribbon-label',
    Chips: 'scene-ribbon-chips',
    EmptyText: 'scene-ribbon-empty',
    MemberCast: 'scene-ribbon-member-chip is-cast',
    MemberCastRemote: 'scene-ribbon-member-chip is-cast is-remote',
    MemberWalkOn: 'scene-ribbon-member-chip is-walkon',
    MemberWalkOnRemote: 'scene-ribbon-member-chip is-walkon is-remote',
    AvatarSlot: 'scene-ribbon-avatar',
    AvatarImg: 'scene-ribbon-avatar-img',
    AvatarBadgePrefix: 'scene-ribbon-avatar-badge avatar-',
    MemberName: 'scene-ribbon-member-name',
    AvatarPlayerToken: 'player',
    AvatarSlateToken: 'slate',
  });

  static #Id = Object.freeze({
    ShowSceneButton: 'scene-ribbon-show-scene-btn',
    EditButton: 'scene-ribbon-edit-btn',
    EndFlashbackButton: 'scene-ribbon-end-flashback-btn',
    ToggleButton: 'scene-ribbon-toggle-btn',
    Details: 'scene-ribbon-details',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    Span: 'span',
    Button: 'button',
    Img: 'img',
  });

  static #Attr = Object.freeze({
    AriaControls: 'aria-controls',
    AriaExpanded: 'aria-expanded',
    AriaLabel: 'aria-label',
    AriaHidden: 'aria-hidden',
    TrueValue: 'true',
    FalseValue: 'false',
  });

  static #Type = Object.freeze({
    Button: 'button',
    Object: 'object',
    Function: 'function',
    String: 'string',
    Symbol: 'symbol',
    Undefined: 'undefined',
  });

  static #Error = Object.freeze({
    OptionsObject: 'SceneRibbon options must be a plain object.',
    UnknownOptionKeyPrefix: 'Unexpected option key for SceneRibbon: ',
    SymbolOptionKeyPrefix: 'Unexpected symbol option key for SceneRibbon: ',
    ContainerRequired: 'SceneRibbon container element is required.',
    CallbackInvalid: 'SceneRibbon callbacks must be functions or null.',
  });

  static #AllowedOptionKeys = Object.freeze([
    'container',
    'documentRef',
    'avatarUrlBuilder',
    'onShowScene',
    'onEditScene',
    'onEndFlashback',
    'onOpenCharacterSheet',
    'onOpenWalkOns',
    'onMobileExpandedChange',
  ]);

  static #Event = Object.freeze({
    Click: 'click',
    Error: 'error',
  });

  static #Presence = Object.freeze({
    Active: 'active',
    Remote: 'remote',
  });

  static #Numbers = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
  });

  static #WhitespacePattern = /\s+/;
  static #ValidTokens = new Set(['sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral']);

  #container;
  #documentRef;
  #avatarUrlBuilder;
  #onShowScene;
  #onEditScene;
  #onEndFlashback;
  #onOpenCharacterSheet;
  #onOpenWalkOns;
  #onMobileExpandedChange;

  #campaign = null;
  #characters = [];
  #encounterNpcs = [];
  #endingFlashback = false;
  #busy = false;
  #mobileExpanded = false;
  #activeCampaignId = null;
  #lastRenderFingerprint = null;
  #toggleButton = null;

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, avatarUrlBuilder?: ((characterId: string, updatedAt: string | null) => string) | null, onShowScene?: ((triggerElement: HTMLElement) => void) | null, onEditScene?: (() => void) | null, onEndFlashback?: (() => void) | null, onOpenCharacterSheet?: ((characterId: string, triggerElement: HTMLElement) => void) | null, onOpenWalkOns?: (() => void) | null, onMobileExpandedChange?: ((expanded: boolean) => void) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== SceneRibbon.#Type.Object || Array.isArray(options)) {
      throw new TypeError(SceneRibbon.#Error.OptionsObject);
    }
    const optionPrototype = Object.getPrototypeOf(options);
    if (optionPrototype !== Object.prototype && optionPrototype !== null) {
      throw new TypeError(SceneRibbon.#Error.OptionsObject);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (typeof optionKey === SceneRibbon.#Type.Symbol) {
        throw new TypeError(`${SceneRibbon.#Error.SymbolOptionKeyPrefix}${String(optionKey)}`);
      }
      if (!SceneRibbon.#AllowedOptionKeys.includes(optionKey)) {
        throw new TypeError(`${SceneRibbon.#Error.UnknownOptionKeyPrefix}${optionKey}`);
      }
    }
    const {
      container,
      documentRef = null,
      avatarUrlBuilder = null,
      onShowScene = null,
      onEditScene = null,
      onEndFlashback = null,
      onOpenCharacterSheet = null,
      onOpenWalkOns = null,
      onMobileExpandedChange = null,
    } = options;
    if (container === null || typeof container !== SceneRibbon.#Type.Object) {
      throw new TypeError(SceneRibbon.#Error.ContainerRequired);
    }
    const optionalCallbacks = [
      avatarUrlBuilder,
      onShowScene,
      onEditScene,
      onEndFlashback,
      onOpenCharacterSheet,
      onOpenWalkOns,
      onMobileExpandedChange,
    ];
    for (const callback of optionalCallbacks) {
      if (callback !== null && typeof callback !== SceneRibbon.#Type.Function) {
        throw new TypeError(SceneRibbon.#Error.CallbackInvalid);
      }
    }
    this.#container = container;
    this.#documentRef = documentRef ?? (typeof document !== SceneRibbon.#Type.Undefined ? document : null);
    this.#avatarUrlBuilder = avatarUrlBuilder;
    this.#onShowScene = onShowScene;
    this.#onEditScene = onEditScene;
    this.#onEndFlashback = onEndFlashback;
    this.#onOpenCharacterSheet = onOpenCharacterSheet;
    this.#onOpenWalkOns = onOpenWalkOns;
    this.#onMobileExpandedChange = onMobileExpandedChange;
  }

  /**
   * @param {{campaign?: object | null, characters?: Array<object>, encounterNpcs?: Array<object>, endingFlashback?: boolean, busy?: boolean}} [state]
   * @returns {void}
   */
  setState(state = {}) {
    const safeState = state !== null && typeof state === SceneRibbon.#Type.Object ? state : {};
    const nextCampaign = safeState.campaign ?? null;
    const nextCampaignId =
      nextCampaign !== null &&
      typeof nextCampaign === SceneRibbon.#Type.Object &&
      typeof nextCampaign.id === SceneRibbon.#Type.String
        ? nextCampaign.id
        : null;
    if (nextCampaign === null || nextCampaignId !== this.#activeCampaignId) {
      this.#activeCampaignId = nextCampaignId;
      this.#mobileExpanded = false;
    }
    this.#campaign = nextCampaign;
    this.#characters = Array.isArray(safeState.characters) ? safeState.characters : [];
    this.#encounterNpcs = Array.isArray(safeState.encounterNpcs) ? safeState.encounterNpcs : [];
    this.#endingFlashback = safeState.endingFlashback === true;
    this.#busy = safeState.busy === true;

    const fingerprint = JSON.stringify({
      campaignId: nextCampaignId,
      sceneState:
        nextCampaign !== null &&
        typeof nextCampaign === SceneRibbon.#Type.Object &&
        nextCampaign.sceneState !== null &&
        typeof nextCampaign.sceneState === SceneRibbon.#Type.Object
          ? nextCampaign.sceneState
          : null,
      characters: this.#characters.map((character) => (
        character !== null && typeof character === SceneRibbon.#Type.Object
          ? {
              id: character.id ?? null,
              name: character.name ?? null,
              archived: character.archived === true,
              isPlayer: character.isPlayer === true,
              avatarToken: character.avatarToken ?? null,
              avatarInitials: character.avatarInitials ?? null,
              hasAvatar: character.hasAvatar === true,
              avatarUpdatedAt: character.avatarUpdatedAt ?? null,
            }
          : null
      )),
      encounterNpcs: this.#encounterNpcs.map((npc) => (
        npc !== null && typeof npc === SceneRibbon.#Type.Object
          ? {
              handle: npc.handle ?? null,
              name: npc.name ?? null,
              presence:
                npc.presence === SceneRibbon.#Presence.Active ||
                (npc.presence === undefined && npc.active === true)
                  ? SceneRibbon.#Presence.Active
                  : (npc.presence === SceneRibbon.#Presence.Remote ? SceneRibbon.#Presence.Remote : null),
            }
          : null
      )),
      endingFlashback: this.#endingFlashback,
      busy: this.#busy,
    });
    if (fingerprint === this.#lastRenderFingerprint) {
      return;
    }
    this.#lastRenderFingerprint = fingerprint;
    this.render();
  }

  /**
   * @param {boolean} expanded
   * @returns {void}
   */
  setMobileExpanded(expanded) {
    this.#mobileExpanded = Boolean(expanded);
    if (this.#container !== null && this.#container.classList !== undefined) {
      if (this.#mobileExpanded) {
        this.#container.classList.add(SceneRibbon.#Class.RootExpanded);
      } else {
        this.#container.classList.remove(SceneRibbon.#Class.RootExpanded);
      }
    }
    if (this.#toggleButton !== null) {
      this.#toggleButton.setAttribute(
        SceneRibbon.#Attr.AriaExpanded,
        this.#mobileExpanded ? SceneRibbon.#Attr.TrueValue : SceneRibbon.#Attr.FalseValue,
      );
      this.#toggleButton.textContent = this.#mobileExpanded
        ? SceneRibbon.#Copy.HideLabel
        : SceneRibbon.#Copy.DetailsLabel;
    }
  }

  /**
   * @returns {void}
   */
  render() {
    if (this.#documentRef === null) {
      return;
    }
    const scene = this.#campaign !== null &&
      typeof this.#campaign === SceneRibbon.#Type.Object &&
      this.#campaign.sceneState !== null &&
      typeof this.#campaign.sceneState === SceneRibbon.#Type.Object
      ? this.#campaign.sceneState
      : null;

    if (scene === null) {
      this.#toggleButton = null;
      this.#container.className = SceneRibbon.#Class.RootHidden;
      this.#container.replaceChildren();
      return;
    }

    const flashback = scene.flashback !== null && typeof scene.flashback === SceneRibbon.#Type.Object
      ? scene.flashback
      : null;

    const baseRootClass = flashback !== null
      ? SceneRibbon.#Class.RootFlashback
      : SceneRibbon.#Class.Root;
    this.#container.className = this.#mobileExpanded
      ? `${baseRootClass} ${SceneRibbon.#Class.RootExpanded}`
      : baseRootClass;

    const topRow = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
    topRow.className = SceneRibbon.#Class.TopRow;

    const summary = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
    summary.className = SceneRibbon.#Class.Summary;

    const headline = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
    headline.className = SceneRibbon.#Class.Headline;

    const conditions = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
    conditions.className = SceneRibbon.#Class.Conditions;

    if (flashback !== null) {
      const badgeEl = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
      badgeEl.className = SceneRibbon.#Class.FlashbackBadge;
      badgeEl.textContent = SceneRibbon.#Copy.FlashbackBadge;
      headline.append(badgeEl);

      const povName = typeof flashback.povName === SceneRibbon.#Type.String
        ? flashback.povName.trim()
        : SceneRibbon.#Copy.Empty;
      const modeChip = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
      modeChip.className = SceneRibbon.#Class.ConditionChip;
      if (flashback.mode === SceneRibbon.#Copy.FlashbackModeTold) {
        modeChip.textContent = povName.length > SceneRibbon.#Numbers.Zero
          ? `${SceneRibbon.#Copy.FlashbackToldByPrefix}${povName}`
          : SceneRibbon.#Copy.FlashbackToldFallback;
      } else {
        modeChip.textContent = povName.length > SceneRibbon.#Numbers.Zero
          ? `${SceneRibbon.#Copy.FlashbackPrivatePrefix}${povName}`
          : SceneRibbon.#Copy.FlashbackPrivateFallback;
      }
      conditions.append(modeChip);
    }

    const locationEl = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
    locationEl.className = SceneRibbon.#Class.Location;
    const rawLocation = typeof scene.location === SceneRibbon.#Type.String ? scene.location.trim() : SceneRibbon.#Copy.Empty;
    locationEl.textContent = rawLocation.length > SceneRibbon.#Numbers.Zero
      ? rawLocation
      : SceneRibbon.#Copy.UnspecifiedLocation;
    headline.append(locationEl);

    const timeEl = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
    timeEl.className = SceneRibbon.#Class.Time;
    if (flashback !== null) {
      const eraText = typeof flashback.eraLabel === SceneRibbon.#Type.String &&
        flashback.eraLabel.trim().length > SceneRibbon.#Numbers.Zero
        ? flashback.eraLabel.trim()
        : SceneRibbon.#Copy.FlashbackEraFallback;
      timeEl.textContent = eraText;
    } else {
      const dayNumber = Number.isInteger(scene.day) && scene.day >= SceneRibbon.#Numbers.One
        ? scene.day
        : SceneRibbon.#Numbers.One;
      const timeLabel = typeof scene.timeLabel === SceneRibbon.#Type.String && scene.timeLabel.trim().length > SceneRibbon.#Numbers.Zero
        ? scene.timeLabel.trim()
        : SceneRibbon.#Copy.Empty;
      const weekdayText = typeof scene.dayOfWeek === SceneRibbon.#Type.String && scene.dayOfWeek.trim().length > SceneRibbon.#Numbers.Zero
        ? `${SceneRibbon.#Copy.WeekdayOpen}${scene.dayOfWeek.trim()}${SceneRibbon.#Copy.WeekdayClose}`
        : SceneRibbon.#Copy.Empty;
      timeEl.textContent = timeLabel.length > SceneRibbon.#Numbers.Zero
        ? `${SceneRibbon.#Copy.DayPrefix}${dayNumber}${SceneRibbon.#Copy.DotSeparator}${timeLabel}${weekdayText}`
        : `${SceneRibbon.#Copy.DayPrefix}${dayNumber}${weekdayText}`;
    }
    headline.append(timeEl);

    const conditionLabels = [
      SceneRibbon.#SceneTypeLabels[scene.sceneType] ?? SceneRibbon.#SceneTypeLabels.public,
      SceneRibbon.#BusyLevelLabels[scene.busyLevel] ?? SceneRibbon.#Copy.Empty,
      SceneRibbon.#SettingLabels[scene.setting] ?? SceneRibbon.#Copy.Empty,
    ];
    for (const labelText of conditionLabels) {
      if (labelText.length === SceneRibbon.#Numbers.Zero) {
        continue;
      }
      const chip = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
      chip.className = SceneRibbon.#Class.ConditionChip;
      chip.textContent = labelText;
      conditions.append(chip);
    }
    summary.append(headline, conditions);

    const actionsRow = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
    actionsRow.className = SceneRibbon.#Class.Actions;

    const secondaryActions = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
    secondaryActions.className = SceneRibbon.#Class.SecondaryActions;

    if (this.#onShowScene !== null) {
      const showSceneBtn = this.#documentRef.createElement(SceneRibbon.#Tag.Button);
      showSceneBtn.id = SceneRibbon.#Id.ShowSceneButton;
      showSceneBtn.type = SceneRibbon.#Type.Button;
      showSceneBtn.className = SceneRibbon.#Class.ShowSceneButton;
      showSceneBtn.textContent = SceneRibbon.#Copy.ShowSceneLabel;
      showSceneBtn.setAttribute(SceneRibbon.#Attr.AriaLabel, SceneRibbon.#Copy.ShowSceneLabel);
      showSceneBtn.addEventListener(SceneRibbon.#Event.Click, () => {
        if (this.#onShowScene !== null) {
          this.#onShowScene(showSceneBtn);
        }
      });
      secondaryActions.append(showSceneBtn);
    }

    const editBtn = this.#documentRef.createElement(SceneRibbon.#Tag.Button);
    editBtn.id = SceneRibbon.#Id.EditButton;
    editBtn.type = SceneRibbon.#Type.Button;
    editBtn.className = SceneRibbon.#Class.EditButton;
    editBtn.textContent = SceneRibbon.#Copy.EditSceneLabel;
    editBtn.setAttribute(SceneRibbon.#Attr.AriaLabel, SceneRibbon.#Copy.EditSceneLabel);
    editBtn.addEventListener(SceneRibbon.#Event.Click, () => {
      if (this.#onEditScene !== null) {
        this.#onEditScene();
      }
    });
    secondaryActions.append(editBtn);
    actionsRow.append(secondaryActions);

    if (flashback !== null) {
      const endBtn = this.#documentRef.createElement(SceneRibbon.#Tag.Button);
      endBtn.id = SceneRibbon.#Id.EndFlashbackButton;
      endBtn.type = SceneRibbon.#Type.Button;
      endBtn.className = this.#endingFlashback
        ? SceneRibbon.#Class.EndFlashbackButtonLoading
        : SceneRibbon.#Class.EndFlashbackButton;
      endBtn.textContent = this.#endingFlashback
        ? SceneRibbon.#Copy.EndingFlashbackLabel
        : SceneRibbon.#Copy.EndFlashbackLabel;
      endBtn.disabled = this.#endingFlashback || this.#busy || this.#onEndFlashback === null;
      endBtn.setAttribute(SceneRibbon.#Attr.AriaLabel, SceneRibbon.#Copy.EndFlashbackLabel);
      endBtn.addEventListener(SceneRibbon.#Event.Click, () => {
        if (!this.#endingFlashback && !this.#busy && this.#onEndFlashback !== null) {
          this.#onEndFlashback();
        }
      });
      actionsRow.append(endBtn);
    }

    const toggleBtn = this.#documentRef.createElement(SceneRibbon.#Tag.Button);
    toggleBtn.id = SceneRibbon.#Id.ToggleButton;
    toggleBtn.type = SceneRibbon.#Type.Button;
    toggleBtn.className = SceneRibbon.#Class.ToggleButton;
    toggleBtn.setAttribute(SceneRibbon.#Attr.AriaControls, SceneRibbon.#Id.Details);
    toggleBtn.setAttribute(
      SceneRibbon.#Attr.AriaExpanded,
      this.#mobileExpanded ? SceneRibbon.#Attr.TrueValue : SceneRibbon.#Attr.FalseValue,
    );
    toggleBtn.textContent = this.#mobileExpanded
      ? SceneRibbon.#Copy.HideLabel
      : SceneRibbon.#Copy.DetailsLabel;
    toggleBtn.addEventListener(SceneRibbon.#Event.Click, () => {
      this.setMobileExpanded(!this.#mobileExpanded);
      if (this.#onMobileExpandedChange !== null) {
        this.#onMobileExpandedChange(this.#mobileExpanded);
      }
    });
    this.#toggleButton = toggleBtn;
    actionsRow.append(toggleBtn);

    topRow.append(summary, actionsRow);

    const charactersById = new Map();
    for (const character of this.#characters) {
      if (
        character !== null &&
        typeof character === SceneRibbon.#Type.Object &&
        typeof character.id === SceneRibbon.#Type.String &&
        character.archived !== true
      ) {
        charactersById.set(character.id, character);
      }
    }

    const seenCastIds = new Set();
    const presentCast = [];
    if (Array.isArray(scene.presentIds)) {
      for (const charId of scene.presentIds) {
        if (typeof charId !== SceneRibbon.#Type.String || seenCastIds.has(charId)) {
          continue;
        }
        const matched = charactersById.get(charId);
        if (matched !== undefined) {
          seenCastIds.add(charId);
          presentCast.push(matched);
        }
      }
    }

    const remoteCast = [];
    if (Array.isArray(scene.remoteIds)) {
      for (const charId of scene.remoteIds) {
        if (typeof charId !== SceneRibbon.#Type.String || seenCastIds.has(charId)) {
          continue;
        }
        const matched = charactersById.get(charId);
        if (matched !== undefined) {
          seenCastIds.add(charId);
          remoteCast.push(matched);
        }
      }
    }

    const presentWalkOns = [];
    const remoteWalkOns = [];
    for (const npc of this.#encounterNpcs) {
      if (npc === null || typeof npc !== SceneRibbon.#Type.Object) {
        continue;
      }
      if (npc.presence === SceneRibbon.#Presence.Active || (npc.presence === undefined && npc.active === true)) {
        presentWalkOns.push(npc);
      } else if (npc.presence === SceneRibbon.#Presence.Remote) {
        remoteWalkOns.push(npc);
      }
    }

    const presenceRow = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
    presenceRow.className = SceneRibbon.#Class.PresenceRow;

    const hereGroup = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
    hereGroup.className = SceneRibbon.#Class.Group;
    const hereLabel = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
    hereLabel.className = SceneRibbon.#Class.Label;
    hereLabel.textContent = SceneRibbon.#Copy.HereLabel;
    const hereChips = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
    hereChips.className = SceneRibbon.#Class.Chips;

    for (const character of presentCast) {
      hereChips.append(this.#createCastChip(character, false));
    }
    for (const npc of presentWalkOns) {
      hereChips.append(this.#createWalkOnChip(npc, false));
    }
    if (presentCast.length === SceneRibbon.#Numbers.Zero && presentWalkOns.length === SceneRibbon.#Numbers.Zero) {
      const emptyEl = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
      emptyEl.className = SceneRibbon.#Class.EmptyText;
      emptyEl.textContent = SceneRibbon.#Copy.NoOneHere;
      hereChips.append(emptyEl);
    }
    hereGroup.append(hereLabel, hereChips);
    presenceRow.append(hereGroup);

    if (remoteCast.length > SceneRibbon.#Numbers.Zero || remoteWalkOns.length > SceneRibbon.#Numbers.Zero) {
      const remoteGroup = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
      remoteGroup.className = SceneRibbon.#Class.GroupRemote;
      const remoteLabel = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
      remoteLabel.className = SceneRibbon.#Class.Label;
      remoteLabel.textContent = SceneRibbon.#Copy.RemoteLabel;
      const remoteChips = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
      remoteChips.className = SceneRibbon.#Class.Chips;

      for (const character of remoteCast) {
        remoteChips.append(this.#createCastChip(character, true));
      }
      for (const npc of remoteWalkOns) {
        remoteChips.append(this.#createWalkOnChip(npc, true));
      }
      remoteGroup.append(remoteLabel, remoteChips);
      presenceRow.append(remoteGroup);
    }

    const detailsEl = this.#documentRef.createElement(SceneRibbon.#Tag.Div);
    detailsEl.id = SceneRibbon.#Id.Details;
    detailsEl.className = SceneRibbon.#Class.Details;
    detailsEl.append(presenceRow);

    this.#container.replaceChildren(topRow, detailsEl);
  }

  /**
   * @param {object} character
   * @param {boolean} isRemote
   * @returns {HTMLElement}
   */
  #createCastChip(character, isRemote) {
    const displayName = typeof character.name === SceneRibbon.#Type.String && character.name.trim().length > SceneRibbon.#Numbers.Zero
      ? character.name.trim()
      : SceneRibbon.#Copy.DefaultSpeakerName;

    const token = SceneRibbon.#ValidTokens.has(character.avatarToken)
      ? character.avatarToken
      : character.isPlayer === true
        ? SceneRibbon.#Class.AvatarPlayerToken
        : SceneRibbon.#Class.AvatarSlateToken;

    let initials = typeof character.avatarInitials === SceneRibbon.#Type.String && character.avatarInitials.trim().length > SceneRibbon.#Numbers.Zero
      ? character.avatarInitials.trim()
      : SceneRibbon.#Copy.Empty;
    if (initials.length === SceneRibbon.#Numbers.Zero) {
      const parts = displayName.split(SceneRibbon.#WhitespacePattern);
      initials = parts.length >= SceneRibbon.#Numbers.Two
        ? `${parts[SceneRibbon.#Numbers.Zero][SceneRibbon.#Numbers.Zero]}${parts[SceneRibbon.#Numbers.One][SceneRibbon.#Numbers.Zero]}`.toUpperCase()
        : parts[SceneRibbon.#Numbers.Zero].slice(SceneRibbon.#Numbers.Zero, SceneRibbon.#Numbers.Two).toUpperCase() || SceneRibbon.#Copy.DefaultInitials;
    }

    const chipButton = this.#documentRef.createElement(SceneRibbon.#Tag.Button);
    chipButton.type = SceneRibbon.#Type.Button;
    chipButton.className = isRemote ? SceneRibbon.#Class.MemberCastRemote : SceneRibbon.#Class.MemberCast;
    chipButton.setAttribute(
      SceneRibbon.#Attr.AriaLabel,
      `${SceneRibbon.#Copy.OpenSheetPrefix}${displayName}${SceneRibbon.#Copy.OpenSheetSuffix}`,
    );

    const avatarSlot = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
    avatarSlot.className = SceneRibbon.#Class.AvatarSlot;
    avatarSlot.setAttribute(SceneRibbon.#Attr.AriaHidden, SceneRibbon.#Attr.TrueValue);

    const badge = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
    badge.className = `${SceneRibbon.#Class.AvatarBadgePrefix}${token}`;
    badge.setAttribute(SceneRibbon.#Attr.AriaHidden, SceneRibbon.#Attr.TrueValue);
    badge.textContent = initials;

    const avatarUrl = character.hasAvatar === true && this.#avatarUrlBuilder !== null
      ? this.#avatarUrlBuilder(character.id, character.avatarUpdatedAt ?? null)
      : SceneRibbon.#Copy.Empty;
    if (typeof avatarUrl === SceneRibbon.#Type.String && avatarUrl.length > SceneRibbon.#Numbers.Zero) {
      const img = this.#documentRef.createElement(SceneRibbon.#Tag.Img);
      img.className = SceneRibbon.#Class.AvatarImg;
      img.src = avatarUrl;
      img.alt = SceneRibbon.#Copy.Empty;
      img.setAttribute(SceneRibbon.#Attr.AriaHidden, SceneRibbon.#Attr.TrueValue);
      img.addEventListener(SceneRibbon.#Event.Error, () => {
        avatarSlot.replaceChildren(badge);
      });
      avatarSlot.append(img);
    } else {
      avatarSlot.append(badge);
    }

    const nameEl = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
    nameEl.className = SceneRibbon.#Class.MemberName;
    nameEl.textContent = displayName;

    chipButton.append(avatarSlot, nameEl);
    chipButton.addEventListener(SceneRibbon.#Event.Click, () => {
      if (this.#onOpenCharacterSheet !== null) {
        this.#onOpenCharacterSheet(character.id, chipButton);
      }
    });
    return chipButton;
  }

  /**
   * @param {object} npc
   * @param {boolean} isRemote
   * @returns {HTMLElement}
   */
  #createWalkOnChip(npc, isRemote) {
    const rawName = typeof npc.name === SceneRibbon.#Type.String && npc.name.trim().length > SceneRibbon.#Numbers.Zero
      ? npc.name.trim()
      : (typeof npc.handle === SceneRibbon.#Type.String && npc.handle.trim().length > SceneRibbon.#Numbers.Zero
          ? npc.handle.trim()
          : SceneRibbon.#Copy.DefaultWalkOnName);

    const chipButton = this.#documentRef.createElement(SceneRibbon.#Tag.Button);
    chipButton.type = SceneRibbon.#Type.Button;
    chipButton.className = isRemote ? SceneRibbon.#Class.MemberWalkOnRemote : SceneRibbon.#Class.MemberWalkOn;
    chipButton.setAttribute(SceneRibbon.#Attr.AriaLabel, `${SceneRibbon.#Copy.OpenWalkOnPrefix}${rawName}`);

    const nameEl = this.#documentRef.createElement(SceneRibbon.#Tag.Span);
    nameEl.className = SceneRibbon.#Class.MemberName;
    nameEl.textContent = `${SceneRibbon.#Copy.WalkOnPrefix}${rawName}`;

    chipButton.append(nameEl);
    chipButton.addEventListener(SceneRibbon.#Event.Click, () => {
      if (this.#onOpenWalkOns !== null) {
        this.#onOpenWalkOns();
      }
    });
    return chipButton;
  }
}
