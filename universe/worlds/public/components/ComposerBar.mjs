export class ComposerBar {
  static BeatKind = Object.freeze({
    Player: 'player',
    Narration: 'narration',
    Character: 'character',
    WalkOn: 'walkOn',
    Absent: 'absent',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    Button: 'button',
    Label: 'label',
    Input: 'input',
    Textarea: 'textarea',
    OrderedList: 'ol',
    ListItem: 'li',
    Span: 'span',
  });

  static #Id = Object.freeze({
    Suggestions: 'composer-suggestions',
    OocInput: 'composer-ooc-input',
    PreviewToggle: 'composer-preview-toggle',
    TextInput: 'composer-text-input',
    Preview: 'composer-preview',
  });

  static #Class = Object.freeze({
    PhaseBanner: 'phase-banner',
    InlineAlert: 'inline-alert',
    MetaRow: 'composer-meta-row',
    BtnGhostCompact: 'btn btn-ghost btn-compact',
    BtnSecondary: 'btn btn-secondary',
    BtnPrimary: 'btn btn-primary',
    BtnDanger: 'btn is-danger',
    FieldGroup: 'field-group',
    SrOnly: 'sr-only',
    FieldControl: 'field-control',
    ControlsRow: 'composer-controls-row',
    Textarea: 'field-control composer-textarea',
    ButtonRow: 'composer-button-row',
    Suggestions: 'composer-suggestions',
    SuggestionChip: 'composer-suggestion-chip',
    Preview: 'composer-preview',
    PreviewStatus: 'composer-preview-status',
    PreviewList: 'composer-preview-list',
    PreviewItem: 'composer-preview-item',
    PreviewSpeaker: 'composer-preview-speaker',
    PreviewText: 'composer-preview-text',
    IsHidden: 'is-hidden',
    IsLoading: 'is-loading',
    IsDanger: 'is-danger',
    IsWarning: 'is-warning',
    IsSuccess: 'is-success',
  });

  static #Label = Object.freeze({
    OocToggle: 'OOC Nudge',
    Preview: 'Preview',
    Message: 'Message',
    Encounter: 'Encounter',
    Send: 'Send',
    Stop: 'Stop',
    SuggestionsGroup: 'Insert speaker line',
    LoadingPreview: 'Previewing beats...',
    NarrationSpeaker: 'Narration',
    WalkOnPrefix: 'Walk-on: ',
    AwaySuffix: ' (away)',
    At: '@',
    Colon: ':',
    CarriageReturn: '\r',
    Newline: '\n',
    Empty: '',
  });

  static #Pattern = Object.freeze({
    ActiveAtLine: /^[ \t]*@([^:\r\n]*)$/,
    LeadingAtLabel: /^@:?\s*/,
  });

  static #Placeholder = Object.freeze({
    Ooc: 'Optional OOC direction for Director and Composer',
    Message: 'Write your message (start a line with @: for narration or @Name: for a character; Enter sends, Shift+Enter newline)',
  });

  static #Error = Object.freeze({
    OptionsType: 'ComposerBar options must be a plain object.',
    ContainerRequired: 'container element is required.',
    CallbacksRequired: 'onSend and onStop callbacks are required.',
    PreviewCallbackType: 'onPreview must be null or a function.',
    EmptyMessage: 'Write a message before sending, or click Encounter.',
    EmptyPreview: 'Write a message before previewing.',
    AbortName: 'AbortError',
  });

  static #Event = Object.freeze({
    Click: 'click',
    Input: 'input',
    Keydown: 'keydown',
    Keyup: 'keyup',
  });

  static #Key = Object.freeze({
    Enter: 'Enter',
  });

  static #Attr = Object.freeze({
    Role: 'role',
    Alert: 'alert',
    Group: 'group',
    AriaLive: 'aria-live',
    Polite: 'polite',
    AriaControls: 'aria-controls',
    AriaExpanded: 'aria-expanded',
    AriaLabel: 'aria-label',
    For: 'for',
    DataPrefix: 'data-prefix',
    True: 'true',
    False: 'false',
  });

  static #ControlType = Object.freeze({
    Button: 'button',
    Text: 'text',
  });

  static #Mode = Object.freeze({
    Normal: 'normal',
    Encounter: 'encounter',
  });

  static #AlertLevel = Object.freeze({
    Error: 'error',
    Warning: 'warning',
    Info: 'info',
    Success: 'success',
  });

  static #Numbers = Object.freeze({
    TextareaRows: 3,
    NotFound: -1,
    Zero: 0,
    One: 1,
  });

  #container;
  #documentRef;
  #onSend;
  #onStop;
  #onPreview;
  #campaignActive = false;
  #streaming = false;
  #oocExpanded = false;
  #suggestions = [];
  #suggestionButtons = [];
  #previewAbortController = null;
  #previewSeq = ComposerBar.#Numbers.Zero;
  #cachedPreview = null;

  #phaseBanner;
  #alertBox;
  #oocToggleButton;
  #previewButton;
  #oocWrapper;
  #oocInput;
  #suggestionsEl;
  #textarea;
  #encounterButton;
  #sendButton;
  #previewEl;

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, onSend: (payload: {text: string, mode: 'normal' | 'encounter', oocNudge: string | null}) => Promise<void> | void, onStop: () => void, onPreview?: ((text: string, options: {signal: AbortSignal}) => Promise<{mode?: string, beats: Array<object>} | null>) | null}} options
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(ComposerBar.#Error.OptionsType);
    }
    const {
      container,
      documentRef = null,
      onSend,
      onStop,
      onPreview = null,
    } = options;
    if (container === null || typeof container !== 'object') {
      throw new TypeError(ComposerBar.#Error.ContainerRequired);
    }
    if (typeof onSend !== 'function' || typeof onStop !== 'function') {
      throw new TypeError(ComposerBar.#Error.CallbacksRequired);
    }
    if (onPreview !== null && typeof onPreview !== 'function') {
      throw new TypeError(ComposerBar.#Error.PreviewCallbackType);
    }
    this.#container = container;
    this.#documentRef = documentRef ?? (typeof document !== 'undefined' ? document : null);
    this.#onSend = onSend;
    this.#onStop = onStop;
    this.#onPreview = onPreview;
    this.mount();
  }

  /**
   * @returns {void}
   */
  mount() {
    if (this.#documentRef === null) {
      return;
    }

    this.#phaseBanner = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#phaseBanner.className = `${ComposerBar.#Class.PhaseBanner} ${ComposerBar.#Class.IsHidden}`;
    this.#phaseBanner.setAttribute(ComposerBar.#Attr.AriaLive, ComposerBar.#Attr.Polite);

    this.#alertBox = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#alertBox.className = `${ComposerBar.#Class.InlineAlert} ${ComposerBar.#Class.IsHidden}`;
    this.#alertBox.setAttribute(ComposerBar.#Attr.Role, ComposerBar.#Attr.Alert);

    const metaRow = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    metaRow.className = ComposerBar.#Class.MetaRow;

    this.#oocToggleButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#oocToggleButton.type = ComposerBar.#ControlType.Button;
    this.#oocToggleButton.className = ComposerBar.#Class.BtnGhostCompact;
    this.#oocToggleButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
    this.#oocToggleButton.textContent = ComposerBar.#Label.OocToggle;
    this.#oocToggleButton.addEventListener(ComposerBar.#Event.Click, () => {
      this.#oocExpanded = !this.#oocExpanded;
      this.#oocWrapper.className = this.#oocExpanded
        ? ComposerBar.#Class.FieldGroup
        : `${ComposerBar.#Class.FieldGroup} ${ComposerBar.#Class.IsHidden}`;
      this.#oocToggleButton.setAttribute(
        ComposerBar.#Attr.AriaExpanded,
        this.#oocExpanded ? ComposerBar.#Attr.True : ComposerBar.#Attr.False,
      );
      if (this.#oocExpanded && typeof this.#oocInput.focus === 'function') {
        this.#oocInput.focus();
      }
    });

    this.#previewButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#previewButton.id = ComposerBar.#Id.PreviewToggle;
    this.#previewButton.type = ComposerBar.#ControlType.Button;
    this.#previewButton.className = ComposerBar.#Class.BtnGhostCompact;
    this.#previewButton.textContent = ComposerBar.#Label.Preview;
    this.#previewButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
    this.#previewButton.setAttribute(ComposerBar.#Attr.AriaControls, ComposerBar.#Id.Preview);
    this.#previewButton.addEventListener(ComposerBar.#Event.Click, async () => {
      if (!this.#campaignActive || this.#streaming || this.#onPreview === null) {
        return;
      }
      if (!this.#previewEl.classList.contains(ComposerBar.#Class.IsHidden)) {
        this.clearPreview();
        return;
      }
      const snapshotText = this.#textarea.value;
      if (snapshotText.trim().length === ComposerBar.#Numbers.Zero) {
        this.clearPreview();
        this.setAlert(ComposerBar.#Error.EmptyPreview, { level: ComposerBar.#AlertLevel.Warning });
        return;
      }

      this.setAlert(null);
      this.#cancelPendingPreview();
      const seq = this.#previewSeq;
      const controller = new AbortController();
      this.#previewAbortController = controller;

      const loadingStatus = this.#documentRef.createElement(ComposerBar.#Tag.Div);
      loadingStatus.className = ComposerBar.#Class.PreviewStatus;
      loadingStatus.textContent = ComposerBar.#Label.LoadingPreview;
      this.#previewEl.replaceChildren(loadingStatus);
      this.#previewEl.className = `${ComposerBar.#Class.Preview} ${ComposerBar.#Class.IsLoading}`;
      this.#previewButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.True);

      try {
        const result = await this.#onPreview(snapshotText, { signal: controller.signal });
        if (
          seq !== this.#previewSeq ||
          controller.signal.aborted ||
          !this.#campaignActive ||
          this.#streaming ||
          this.#textarea.value !== snapshotText
        ) {
          return;
        }
        if (
          result === null ||
          typeof result !== 'object' ||
          !Array.isArray(result.beats) ||
          result.beats.length === ComposerBar.#Numbers.Zero
        ) {
          this.clearPreview();
          return;
        }

        this.#cachedPreview = {
          text: snapshotText,
          mode: result.mode ?? null,
          beats: result.beats,
        };

        const listEl = this.#documentRef.createElement(ComposerBar.#Tag.OrderedList);
        listEl.className = ComposerBar.#Class.PreviewList;
        for (const beat of result.beats) {
          const itemEl = this.#documentRef.createElement(ComposerBar.#Tag.ListItem);
          itemEl.className = ComposerBar.#Class.PreviewItem;

          const speakerEl = this.#documentRef.createElement(ComposerBar.#Tag.Span);
          speakerEl.className = ComposerBar.#Class.PreviewSpeaker;
          if (beat.kind === ComposerBar.BeatKind.Narration) {
            speakerEl.textContent = ComposerBar.#Label.NarrationSpeaker;
          } else if (beat.kind === ComposerBar.BeatKind.WalkOn) {
            speakerEl.textContent = `${ComposerBar.#Label.WalkOnPrefix}${beat.speakerName}`;
          } else if (beat.kind === ComposerBar.BeatKind.Absent) {
            speakerEl.textContent = `${beat.speakerName}${ComposerBar.#Label.AwaySuffix}`;
          } else {
            speakerEl.textContent = `${beat.speakerName}`;
          }

          const textEl = this.#documentRef.createElement(ComposerBar.#Tag.Span);
          textEl.className = ComposerBar.#Class.PreviewText;
          textEl.textContent = beat.text;

          itemEl.append(speakerEl, textEl);
          listEl.append(itemEl);
        }

        this.#previewEl.replaceChildren(listEl);
        this.#previewEl.className = ComposerBar.#Class.Preview;
        this.#previewButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.True);
      } catch (previewError) {
        if (
          seq !== this.#previewSeq ||
          controller.signal.aborted ||
          !this.#campaignActive ||
          this.#streaming ||
          this.#textarea.value !== snapshotText ||
          previewError?.name === ComposerBar.#Error.AbortName
        ) {
          return;
        }
        this.#cachedPreview = null;
        const errorStatus = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        errorStatus.className = ComposerBar.#Class.PreviewStatus;
        errorStatus.textContent = previewError instanceof Error ? previewError.message : String(previewError);
        this.#previewEl.replaceChildren(errorStatus);
        this.#previewEl.className = `${ComposerBar.#Class.Preview} ${ComposerBar.#Class.IsDanger}`;
        this.#previewButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.True);
      } finally {
        if (this.#previewAbortController === controller) {
          this.#previewAbortController = null;
        }
      }
    });

    metaRow.append(this.#oocToggleButton, this.#previewButton);

    this.#oocWrapper = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#oocWrapper.className = `${ComposerBar.#Class.FieldGroup} ${ComposerBar.#Class.IsHidden}`;

    const oocLabel = this.#documentRef.createElement(ComposerBar.#Tag.Label);
    oocLabel.className = ComposerBar.#Class.SrOnly;
    oocLabel.setAttribute(ComposerBar.#Attr.For, ComposerBar.#Id.OocInput);
    oocLabel.textContent = ComposerBar.#Label.OocToggle;

    this.#oocInput = this.#documentRef.createElement(ComposerBar.#Tag.Input);
    this.#oocInput.id = ComposerBar.#Id.OocInput;
    this.#oocInput.type = ComposerBar.#ControlType.Text;
    this.#oocInput.className = ComposerBar.#Class.FieldControl;
    this.#oocInput.placeholder = ComposerBar.#Placeholder.Ooc;

    this.#oocWrapper.append(oocLabel, this.#oocInput);

    this.#suggestionsEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#suggestionsEl.id = ComposerBar.#Id.Suggestions;
    this.#suggestionsEl.className = `${ComposerBar.#Class.Suggestions} ${ComposerBar.#Class.IsHidden}`;
    this.#suggestionsEl.setAttribute(ComposerBar.#Attr.Role, ComposerBar.#Attr.Group);
    this.#suggestionsEl.setAttribute(ComposerBar.#Attr.AriaLabel, ComposerBar.#Label.SuggestionsGroup);

    const controlsRow = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    controlsRow.className = ComposerBar.#Class.ControlsRow;

    const textareaLabel = this.#documentRef.createElement(ComposerBar.#Tag.Label);
    textareaLabel.className = ComposerBar.#Class.SrOnly;
    textareaLabel.setAttribute(ComposerBar.#Attr.For, ComposerBar.#Id.TextInput);
    textareaLabel.textContent = ComposerBar.#Label.Message;

    this.#textarea = this.#documentRef.createElement(ComposerBar.#Tag.Textarea);
    this.#textarea.id = ComposerBar.#Id.TextInput;
    this.#textarea.rows = ComposerBar.#Numbers.TextareaRows;
    this.#textarea.className = ComposerBar.#Class.Textarea;
    this.#textarea.placeholder = ComposerBar.#Placeholder.Message;
    this.#textarea.addEventListener(ComposerBar.#Event.Input, () => {
      this.#syncSuggestions();
      this.clearPreview();
    });
    this.#textarea.addEventListener(ComposerBar.#Event.Keyup, () => {
      this.#syncSuggestions();
    });
    this.#textarea.addEventListener(ComposerBar.#Event.Click, () => {
      this.#syncSuggestions();
    });
    this.#textarea.addEventListener(ComposerBar.#Event.Keydown, (event) => {
      if (event.key === ComposerBar.#Key.Enter && !event.shiftKey) {
        event.preventDefault();
        if (!this.#streaming && this.#campaignActive) {
          this.#submitTurn(ComposerBar.#Mode.Normal);
        }
      }
    });

    const buttonRow = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    buttonRow.className = ComposerBar.#Class.ButtonRow;

    this.#encounterButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#encounterButton.type = ComposerBar.#ControlType.Button;
    this.#encounterButton.className = ComposerBar.#Class.BtnSecondary;
    this.#encounterButton.textContent = ComposerBar.#Label.Encounter;
    this.#encounterButton.addEventListener(ComposerBar.#Event.Click, () => {
      if (!this.#streaming && this.#campaignActive) {
        this.#submitTurn(ComposerBar.#Mode.Encounter);
      }
    });

    this.#sendButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#sendButton.type = ComposerBar.#ControlType.Button;
    this.#sendButton.className = ComposerBar.#Class.BtnPrimary;
    this.#sendButton.textContent = ComposerBar.#Label.Send;
    this.#sendButton.addEventListener(ComposerBar.#Event.Click, () => {
      if (this.#streaming) {
        this.#onStop();
        return;
      }
      if (this.#campaignActive) {
        this.#submitTurn(ComposerBar.#Mode.Normal);
      }
    });

    buttonRow.append(this.#encounterButton, this.#sendButton);
    controlsRow.append(textareaLabel, this.#textarea, buttonRow);

    this.#previewEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#previewEl.id = ComposerBar.#Id.Preview;
    this.#previewEl.className = `${ComposerBar.#Class.Preview} ${ComposerBar.#Class.IsHidden}`;
    this.#previewEl.setAttribute(ComposerBar.#Attr.AriaLive, ComposerBar.#Attr.Polite);

    this.#container.replaceChildren(
      this.#phaseBanner,
      this.#alertBox,
      metaRow,
      this.#oocWrapper,
      this.#suggestionsEl,
      controlsRow,
      this.#previewEl,
    );

    this.#updateControls();
  }

  /**
   * @param {boolean} active
   * @returns {void}
   */
  setCampaignActive(active) {
    this.#campaignActive = Boolean(active);
    if (!this.#campaignActive) {
      this.clearPreview();
    }
    this.#updateControls();
  }

  /**
   * @param {boolean} streaming
   * @returns {void}
   */
  setStreaming(streaming) {
    this.#streaming = Boolean(streaming);
    if (this.#streaming) {
      this.#cancelPendingPreview();
      if (this.#previewEl !== undefined && this.#previewEl.classList.contains(ComposerBar.#Class.IsLoading)) {
        this.#hidePreview();
      }
    }
    this.#updateControls();
  }

  /**
   * @param {Array<{label: string, prefix: string}>} entries
   * @returns {void}
   */
  setCastSuggestions(entries) {
    const validEntries = [];
    if (Array.isArray(entries)) {
      for (const entry of entries) {
        if (
          entry !== null &&
          typeof entry === 'object' &&
          typeof entry.label === 'string' &&
          entry.label.trim().length > ComposerBar.#Numbers.Zero &&
          typeof entry.prefix === 'string' &&
          entry.prefix.length > ComposerBar.#Numbers.Zero
        ) {
          validEntries.push({
            label: entry.label,
            prefix: entry.prefix,
            searchText: entry.label.replace(ComposerBar.#Pattern.LeadingAtLabel, ComposerBar.#Label.Empty).toLowerCase(),
          });
        }
      }
    }
    this.#suggestions = validEntries;
    if (this.#documentRef === null) {
      return;
    }
    this.#syncSuggestions();
  }

  /**
   * @param {string | null} phaseText
   * @returns {void}
   */
  setPhase(phaseText) {
    if (typeof phaseText === 'string' && phaseText.trim().length > ComposerBar.#Numbers.Zero) {
      this.#phaseBanner.textContent = phaseText;
      this.#phaseBanner.className = ComposerBar.#Class.PhaseBanner;
    } else {
      this.#phaseBanner.textContent = ComposerBar.#Label.Empty;
      this.#phaseBanner.className = `${ComposerBar.#Class.PhaseBanner} ${ComposerBar.#Class.IsHidden}`;
    }
  }

  /**
   * @param {string | null} message
   * @param {{level?: 'error' | 'warning' | 'info' | 'success'}} [options]
   * @returns {void}
   */
  setAlert(message, { level = ComposerBar.#AlertLevel.Error } = {}) {
    if (typeof message !== 'string' || message.trim().length === ComposerBar.#Numbers.Zero) {
      this.#alertBox.textContent = ComposerBar.#Label.Empty;
      this.#alertBox.className = `${ComposerBar.#Class.InlineAlert} ${ComposerBar.#Class.IsHidden}`;
      return;
    }
    let levelClass = ComposerBar.#Class.IsDanger;
    if (level === ComposerBar.#AlertLevel.Warning) {
      levelClass = ComposerBar.#Class.IsWarning;
    } else if (level === ComposerBar.#AlertLevel.Info) {
      levelClass = ComposerBar.#Label.Empty;
    } else if (level === ComposerBar.#AlertLevel.Success) {
      levelClass = ComposerBar.#Class.IsSuccess;
    }
    this.#alertBox.textContent = message;
    this.#alertBox.className = levelClass.length > ComposerBar.#Numbers.Zero
      ? `${ComposerBar.#Class.InlineAlert} ${levelClass}`
      : ComposerBar.#Class.InlineAlert;
  }

  /**
   * @param {string} text
   * @returns {void}
   */
  setDraftText(text) {
    const nextText = typeof text === 'string' ? text : ComposerBar.#Label.Empty;
    this.#textarea.value = nextText;
    this.#textarea.selectionStart = nextText.length;
    this.#textarea.selectionEnd = nextText.length;
    if (typeof this.#textarea.focus === 'function') {
      this.#textarea.focus();
    }
    this.#syncSuggestions();
    this.clearPreview();
  }

  /**
   * @param {string} text
   * @returns {Array<object> | null}
   */
  getPreviewForText(text) {
    if (
      typeof text !== 'string' ||
      this.#cachedPreview === null ||
      this.#cachedPreview.text !== text ||
      !Array.isArray(this.#cachedPreview.beats) ||
      this.#cachedPreview.beats.length === ComposerBar.#Numbers.Zero
    ) {
      return null;
    }
    return [...this.#cachedPreview.beats];
  }

  /**
   * @returns {void}
   */
  clearPreview() {
    this.#cancelPendingPreview();
    this.#cachedPreview = null;
    this.#hidePreview();
  }

  /**
   * @returns {void}
   */
  clearDraft() {
    this.#textarea.value = ComposerBar.#Label.Empty;
    this.#textarea.selectionStart = ComposerBar.#Numbers.Zero;
    this.#textarea.selectionEnd = ComposerBar.#Numbers.Zero;
    this.#oocInput.value = ComposerBar.#Label.Empty;
    this.clearPreview();
    this.#syncSuggestions();
  }

  /**
   * @returns {{atIndex: number, replaceEnd: number, query: string} | null}
   */
  #findActiveAtTrigger() {
    const value = this.#textarea.value;
    const rawStart = this.#textarea.selectionStart;
    const rawEnd = this.#textarea.selectionEnd;
    if (Number.isInteger(rawStart) && Number.isInteger(rawEnd) && rawStart !== rawEnd) {
      return null;
    }
    const caret = Number.isInteger(rawStart)
      ? Math.max(ComposerBar.#Numbers.Zero, Math.min(rawStart, value.length))
      : value.length;
    const lineStart = caret === ComposerBar.#Numbers.Zero
      ? ComposerBar.#Numbers.Zero
      : value.lastIndexOf(ComposerBar.#Label.Newline, caret - ComposerBar.#Numbers.One) + ComposerBar.#Numbers.One;
    const nextNewline = value.indexOf(ComposerBar.#Label.Newline, caret);
    const lineEnd = nextNewline === ComposerBar.#Numbers.NotFound ? value.length : nextNewline;
    const contentEnd = lineEnd > lineStart && value[lineEnd - ComposerBar.#Numbers.One] === ComposerBar.#Label.CarriageReturn
      ? lineEnd - ComposerBar.#Numbers.One
      : lineEnd;
    const currentLine = value.slice(lineStart, contentEnd);
    if (currentLine.includes(ComposerBar.#Label.Colon)) {
      return null;
    }
    const lineBeforeCaret = value.slice(lineStart, caret);
    const match = ComposerBar.#Pattern.ActiveAtLine.exec(lineBeforeCaret);
    if (match === null) {
      return null;
    }
    return {
      atIndex: lineStart + lineBeforeCaret.indexOf(ComposerBar.#Label.At),
      replaceEnd: contentEnd,
      query: match[ComposerBar.#Numbers.One].toLowerCase(),
    };
  }

  /**
   * @returns {void}
   */
  #syncSuggestions() {
    if (this.#documentRef === null) {
      return;
    }
    const trigger = this.#campaignActive && !this.#streaming && this.#suggestions.length > ComposerBar.#Numbers.Zero
      ? this.#findActiveAtTrigger()
      : null;
    const matchedEntries = trigger === null
      ? []
      : trigger.query.length === ComposerBar.#Numbers.Zero
        ? this.#suggestions
        : this.#suggestions.filter((entry) => entry.searchText.includes(trigger.query));
    if (matchedEntries.length === ComposerBar.#Numbers.Zero) {
      this.#suggestionButtons = [];
      this.#suggestionsEl.replaceChildren();
      this.#suggestionsEl.className = `${ComposerBar.#Class.Suggestions} ${ComposerBar.#Class.IsHidden}`;
      return;
    }

    const inputDisabled = !this.#campaignActive || this.#streaming;
    const buttons = [];
    for (const entry of matchedEntries) {
      const chipButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
      chipButton.type = ComposerBar.#ControlType.Button;
      chipButton.className = ComposerBar.#Class.SuggestionChip;
      chipButton.textContent = entry.label;
      chipButton.setAttribute(ComposerBar.#Attr.DataPrefix, entry.prefix);
      chipButton.disabled = inputDisabled;
      chipButton.addEventListener(ComposerBar.#Event.Click, () => {
        if (!this.#campaignActive || this.#streaming) {
          return;
        }
        const activeTrigger = this.#findActiveAtTrigger();
        if (activeTrigger === null) {
          return;
        }
        const value = this.#textarea.value;
        const nextValue = `${value.slice(ComposerBar.#Numbers.Zero, activeTrigger.atIndex)}${entry.prefix}${value.slice(activeTrigger.replaceEnd)}`;
        this.#textarea.value = nextValue;
        const caretAfter = activeTrigger.atIndex + entry.prefix.length;
        this.#textarea.selectionStart = caretAfter;
        this.#textarea.selectionEnd = caretAfter;
        if (typeof this.#textarea.focus === 'function') {
          this.#textarea.focus();
        }
        this.#syncSuggestions();
        this.clearPreview();
      });
      buttons.push(chipButton);
    }

    this.#suggestionButtons = buttons;
    this.#suggestionsEl.replaceChildren(...this.#suggestionButtons);
    this.#suggestionsEl.className = ComposerBar.#Class.Suggestions;
  }

  /**
   * @returns {void}
   */
  #hidePreview() {
    if (this.#previewEl !== undefined) {
      this.#previewEl.replaceChildren();
      this.#previewEl.className = `${ComposerBar.#Class.Preview} ${ComposerBar.#Class.IsHidden}`;
    }
    if (this.#previewButton !== undefined) {
      this.#previewButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
    }
  }

  /**
   * @returns {void}
   */
  #cancelPendingPreview() {
    if (this.#previewAbortController !== null) {
      this.#previewAbortController.abort();
      this.#previewAbortController = null;
    }
    this.#previewSeq += ComposerBar.#Numbers.One;
  }

  /**
   * @returns {void}
   */
  #updateControls() {
    const inputDisabled = !this.#campaignActive || this.#streaming;
    this.#textarea.disabled = inputDisabled;
    this.#oocInput.disabled = inputDisabled;
    this.#oocToggleButton.disabled = !this.#campaignActive;
    this.#previewButton.disabled = inputDisabled || this.#onPreview === null;
    this.#encounterButton.disabled = inputDisabled;

    this.#syncSuggestions();

    if (this.#streaming) {
      this.#sendButton.disabled = false;
      this.#sendButton.className = ComposerBar.#Class.BtnDanger;
      this.#sendButton.textContent = ComposerBar.#Label.Stop;
    } else {
      this.#sendButton.disabled = !this.#campaignActive;
      this.#sendButton.className = ComposerBar.#Class.BtnPrimary;
      this.#sendButton.textContent = ComposerBar.#Label.Send;
    }
  }

  /**
   * @param {'normal' | 'encounter'} requestedMode
   * @returns {void}
   */
  #submitTurn(requestedMode) {
    const rawText = this.#textarea.value;
    if (requestedMode !== ComposerBar.#Mode.Encounter && rawText.trim().length === ComposerBar.#Numbers.Zero) {
      this.setAlert(ComposerBar.#Error.EmptyMessage, { level: ComposerBar.#AlertLevel.Warning });
      return;
    }

    this.#cancelPendingPreview();
    if (this.getPreviewForText(rawText) === null) {
      this.#hidePreview();
    }

    this.setAlert(null);
    const trimmedOoc = this.#oocInput.value.trim();
    void this.#onSend({
      text: rawText,
      mode: requestedMode,
      oocNudge: trimmedOoc.length > ComposerBar.#Numbers.Zero ? trimmedOoc : null,
    });
  }
}
