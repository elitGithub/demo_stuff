import { AlertBanner } from './AlertBanner.mjs';
import { AutoGrowTextarea } from './AutoGrowTextarea.mjs';
import { BeatTextFormatter } from './BeatTextFormatter.mjs';
import { ErrorText } from './ErrorText.mjs';

export class StoryReminderPanel {
  static #Tag = Object.freeze({
    Div: 'div',
    Heading: 'h2',
    Paragraph: 'p',
    Span: 'span',
    Label: 'label',
    Button: 'button',
  });

  static #Id = Object.freeze({
    ClearButton: 'story-reminder-clear-btn',
    CloseButton: 'story-reminder-close-btn',
    Input: 'story-reminder-input',
    CancelButton: 'story-reminder-cancel-btn',
    ExplainButton: 'story-reminder-explain-btn',
    AskButton: 'story-reminder-ask-btn',
    RemoveQuoteButton: 'story-reminder-remove-quote-btn',
    ExchangePrefix: 'story-reminder-ex-',
  });

  static #Class = Object.freeze({
    Panel: 'story-reminder-panel',
    PanelHidden: 'story-reminder-panel is-hidden',
    Header: 'story-reminder-header',
    Title: 'story-reminder-title',
    HeaderActions: 'story-reminder-header-actions',
    InlineAlert: 'inline-alert',
    Body: 'story-reminder-body',
    Empty: 'story-reminder-empty',
    Thread: 'story-reminder-thread',
    Exchange: 'story-reminder-exchange',
    QuoteCard: 'story-reminder-quote-card',
    QuoteMeta: 'story-reminder-quote-meta',
    QuoteText: 'story-reminder-quote-text',
    Question: 'story-reminder-question',
    Answer: 'story-reminder-answer',
    Citations: 'story-reminder-citations',
    CitationsLabel: 'story-reminder-citations-label',
    CitationButton: 'story-reminder-citation-btn',
    ExchangeActions: 'story-reminder-exchange-actions',
    SecretBlock: 'story-reminder-secret-block',
    SecretHeading: 'story-reminder-secret-heading',
    SecretAnswer: 'story-reminder-secret-answer',
    Footer: 'story-reminder-footer',
    PendingQuote: 'story-reminder-pending-quote',
    PendingQuoteHidden: 'story-reminder-pending-quote is-hidden',
    PendingQuoteBody: 'story-reminder-pending-quote-body',
    InputWrap: 'story-reminder-input-wrap',
    Input: 'story-reminder-input',
    FooterActions: 'story-reminder-footer-actions',
    SrOnly: 'sr-only',
    BtnGhostCompact: 'btn btn-ghost btn-compact',
    BtnSecondaryCompact: 'btn btn-secondary btn-compact',
    BtnSecondaryCompactLoading: 'btn btn-secondary btn-compact is-loading',
    BtnSecondaryCompactHidden: 'btn btn-secondary btn-compact is-hidden',
    BtnPrimaryCompact: 'btn btn-primary btn-compact',
    BtnPrimaryCompactLoading: 'btn btn-primary btn-compact is-loading',
    IsHidden: 'is-hidden',
  });

  static #Attr = Object.freeze({
    For: 'for',
    AriaLabel: 'aria-label',
  });

  static #ControlType = Object.freeze({
    Button: 'button',
  });

  static #Event = Object.freeze({
    Click: 'click',
    Input: 'input',
    Keydown: 'keydown',
  });

  static #Key = Object.freeze({
    Enter: 'Enter',
  });

  static #Source = Object.freeze({
    Explain: 'explain',
    Ask: 'ask',
    Elaborate: 'elaborate',
  });

  static #Label = Object.freeze({
    Title: 'Remind me',
    Clear: 'Clear',
    Close: 'Close',
    EmptyHint: 'Ask about any passage, character, item, or past event in this story.',
    QuestionLabel: 'Question',
    InputPlaceholder: 'Ask about this passage or anything in the story...',
    Cancel: 'Cancel',
    ExplainThis: 'Explain this',
    Ask: 'Ask',
    LookingUp: 'Looking up...',
    ElaborateWithSecrets: 'Elaborate with secrets',
    Elaborating: 'Elaborating...',
    WithSecrets: 'With secrets',
    Sources: 'Sources:',
    YouPrefix: 'You: ',
    QuoteLabel: 'Quote',
    AttachedLabel: 'Attached',
    TurnPrefix: 'Turn ',
    JumpToTurnPrefix: 'Jump to turn ',
    RemoveQuote: 'Remove',
    RemoveQuoteAria: 'Remove attached quote',
  });

  static #Text = Object.freeze({
    Empty: '',
    HashPrefix: '#',
    DotSeparator: ' · ',
    OpenQuote: '"',
    CloseQuote: '"',
    Ellipsis: '...',
  });

  static #Error = Object.freeze({
    OptionsType: 'StoryReminderPanel options must be a plain object.',
    UnknownOptionKeyPrefix: 'Unexpected option key for StoryReminderPanel: ',
    SymbolOptionKeyPrefix: 'Unexpected symbol option key for StoryReminderPanel: ',
    ContainerRequired: 'StoryReminderPanel container element is required.',
    DocumentInvalid: 'StoryReminderPanel documentRef must be null or a document object with createElement.',
    CallbacksRequired: 'StoryReminderPanel onAsk and onJumpToTurn callbacks are required.',
    OpenChangeType: 'StoryReminderPanel onOpenChange must be null or a function.',
    HistoryChangeType: 'StoryReminderPanel onHistoryChange must be null or a function.',
    EmptyAnswer: 'Could not get an answer.',
    AbortName: 'AbortError',
  });

  static #OptionValidation = Object.freeze({
    AllowedKeys: Object.freeze([
      'container',
      'documentRef',
      'onAsk',
      'onJumpToTurn',
      'onOpenChange',
      'onHistoryChange',
    ]),
    ObjectType: 'object',
    FunctionType: 'function',
    StringType: 'string',
  });

  static #Limit = Object.freeze({
    Zero: 0,
    One: 1,
    MaxQuoteLength: 12000,
    MaxSnippetLength: 160,
  });

  #container;
  #documentRef;
  #onAsk;
  #onJumpToTurn;
  #onOpenChange;
  #onHistoryChange;

  #stateByCampaign = new Map();
  #activeCampaignId = null;
  #open = false;
  #loading = false;
  #loadingSource = null;
  #abortController = null;
  #requestSeq = StoryReminderPanel.#Limit.Zero;
  #exchangeSeq = StoryReminderPanel.#Limit.Zero;
  #busyExternal = false;
  #errorMessage = StoryReminderPanel.#Text.Empty;
  #shouldScrollToLatest = false;

  #clearButton = null;
  #closeButton = null;
  #alertBox = null;
  #bodyEl = null;
  #emptyStateEl = null;
  #threadEl = null;
  #pendingQuoteEl = null;
  #inputWrap = null;
  #inputEl = null;
  #cancelButton = null;
  #explainButton = null;
  #askButton = null;
  #elaborateButtons = [];

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, onAsk: (payload: {question: string, quote: {text: string, turnId: string | null, beatId: string | null, speakerName: string | null} | null, includeSecrets: boolean, exchanges: Array<{question: string, quoteText: string | null, answer: string, includedSecrets: boolean}>, signal: AbortSignal}) => Promise<{answer: string, includedSecrets?: boolean, citations?: Array<{seq: number, turnId: string}>} | null>, onJumpToTurn: (target: {turnId: string, turnSeq: number | null, beatId: string | null}) => Promise<void> | void, onOpenChange?: ((open: boolean) => void) | null, onHistoryChange?: ((hasHistory: boolean) => void) | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const validation = StoryReminderPanel.#OptionValidation;
    const errors = StoryReminderPanel.#Error;
    if (options === null || typeof options !== validation.ObjectType || Array.isArray(options)) {
      throw new TypeError(errors.OptionsType);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(errors.OptionsType);
    }
    const symbolKeys = Object.getOwnPropertySymbols(options);
    if (symbolKeys.length > StoryReminderPanel.#Limit.Zero) {
      throw new TypeError(
        `${errors.SymbolOptionKeyPrefix}${String(symbolKeys[StoryReminderPanel.#Limit.Zero])}`,
      );
    }
    for (const optionKey of Object.keys(options)) {
      if (!validation.AllowedKeys.includes(optionKey)) {
        throw new TypeError(`${errors.UnknownOptionKeyPrefix}${optionKey}`);
      }
    }

    const {
      container,
      documentRef = null,
      onAsk,
      onJumpToTurn,
      onOpenChange = null,
      onHistoryChange = null,
    } = options;
    if (container === null || typeof container !== validation.ObjectType || Array.isArray(container)) {
      throw new TypeError(errors.ContainerRequired);
    }
    const resolvedDoc = documentRef ?? (typeof document !== 'undefined' ? document : null);
    if (
      resolvedDoc !== null &&
      (typeof resolvedDoc !== validation.ObjectType ||
        Array.isArray(resolvedDoc) ||
        typeof resolvedDoc.createElement !== validation.FunctionType)
    ) {
      throw new TypeError(errors.DocumentInvalid);
    }
    if (typeof onAsk !== validation.FunctionType || typeof onJumpToTurn !== validation.FunctionType) {
      throw new TypeError(errors.CallbacksRequired);
    }
    if (onOpenChange !== null && typeof onOpenChange !== validation.FunctionType) {
      throw new TypeError(errors.OpenChangeType);
    }
    if (onHistoryChange !== null && typeof onHistoryChange !== validation.FunctionType) {
      throw new TypeError(errors.HistoryChangeType);
    }

    this.#container = container;
    this.#documentRef = resolvedDoc;
    this.#onAsk = onAsk;
    this.#onJumpToTurn = onJumpToTurn;
    this.#onOpenChange = onOpenChange;
    this.#onHistoryChange = onHistoryChange;

    if (this.#documentRef !== null) {
      const tag = StoryReminderPanel.#Tag;
      const cls = StoryReminderPanel.#Class;
      const idMap = StoryReminderPanel.#Id;
      const label = StoryReminderPanel.#Label;

      const header = this.#documentRef.createElement(tag.Div);
      header.className = cls.Header;

      const title = this.#documentRef.createElement(tag.Heading);
      title.className = cls.Title;
      title.textContent = label.Title;

      const headerActions = this.#documentRef.createElement(tag.Div);
      headerActions.className = cls.HeaderActions;

      this.#clearButton = this.#documentRef.createElement(tag.Button);
      this.#clearButton.id = idMap.ClearButton;
      this.#clearButton.type = StoryReminderPanel.#ControlType.Button;
      this.#clearButton.className = cls.BtnGhostCompact;
      this.#clearButton.textContent = label.Clear;
      this.#clearButton.addEventListener(StoryReminderPanel.#Event.Click, () => {
        if (this.#loading || this.#activeCampaignId === null) {
          return;
        }
        this.clearCampaign(this.#activeCampaignId);
      });

      this.#closeButton = this.#documentRef.createElement(tag.Button);
      this.#closeButton.id = idMap.CloseButton;
      this.#closeButton.type = StoryReminderPanel.#ControlType.Button;
      this.#closeButton.className = cls.BtnGhostCompact;
      this.#closeButton.textContent = label.Close;
      this.#closeButton.addEventListener(StoryReminderPanel.#Event.Click, () => {
        this.setOpen(false);
      });

      headerActions.append(this.#clearButton, this.#closeButton);
      header.append(title, headerActions);

      this.#alertBox = this.#documentRef.createElement(tag.Div);
      AlertBanner.populate({
        documentRef: this.#documentRef,
        container: this.#alertBox,
        message: null,
        baseClassName: cls.InlineAlert,
      });

      this.#bodyEl = this.#documentRef.createElement(tag.Div);
      this.#bodyEl.className = cls.Body;

      this.#emptyStateEl = this.#documentRef.createElement(tag.Paragraph);
      this.#emptyStateEl.className = cls.Empty;
      this.#emptyStateEl.textContent = label.EmptyHint;

      this.#threadEl = this.#documentRef.createElement(tag.Div);
      this.#threadEl.className = cls.Thread;

      this.#bodyEl.append(this.#emptyStateEl, this.#threadEl);

      const footer = this.#documentRef.createElement(tag.Div);
      footer.className = cls.Footer;

      this.#pendingQuoteEl = this.#documentRef.createElement(tag.Div);
      this.#pendingQuoteEl.className = cls.PendingQuoteHidden;

      const inputLabel = this.#documentRef.createElement(tag.Label);
      inputLabel.className = cls.SrOnly;
      inputLabel.setAttribute(StoryReminderPanel.#Attr.For, idMap.Input);
      inputLabel.textContent = label.QuestionLabel;

      const builtInput = AutoGrowTextarea.build(this.#documentRef, {
        id: idMap.Input,
        placeholder: label.InputPlaceholder,
        wrapperClassName: cls.InputWrap,
        textareaClassName: cls.Input,
      });
      this.#inputWrap = builtInput.wrapper;
      this.#inputEl = builtInput.textarea;
      this.#inputEl.addEventListener(StoryReminderPanel.#Event.Input, () => {
        this.#syncControls();
      });
      this.#inputEl.addEventListener(StoryReminderPanel.#Event.Keydown, (event) => {
        if (event.key === StoryReminderPanel.#Key.Enter && !event.shiftKey) {
          event.preventDefault();
          void this.#submitQuestion(StoryReminderPanel.#Source.Ask);
        }
      });

      const footerActions = this.#documentRef.createElement(tag.Div);
      footerActions.className = cls.FooterActions;

      this.#cancelButton = this.#documentRef.createElement(tag.Button);
      this.#cancelButton.id = idMap.CancelButton;
      this.#cancelButton.type = StoryReminderPanel.#ControlType.Button;
      this.#cancelButton.className = cls.BtnSecondaryCompactHidden;
      this.#cancelButton.textContent = label.Cancel;
      this.#cancelButton.addEventListener(StoryReminderPanel.#Event.Click, () => {
        if (!this.#loading) {
          return;
        }
        this.#abortInFlight();
        this.#render();
      });

      this.#explainButton = this.#documentRef.createElement(tag.Button);
      this.#explainButton.id = idMap.ExplainButton;
      this.#explainButton.type = StoryReminderPanel.#ControlType.Button;
      this.#explainButton.className = cls.BtnSecondaryCompact;
      this.#explainButton.textContent = label.ExplainThis;
      this.#explainButton.addEventListener(StoryReminderPanel.#Event.Click, () => {
        void this.#submitQuestion(StoryReminderPanel.#Source.Explain);
      });

      this.#askButton = this.#documentRef.createElement(tag.Button);
      this.#askButton.id = idMap.AskButton;
      this.#askButton.type = StoryReminderPanel.#ControlType.Button;
      this.#askButton.className = cls.BtnPrimaryCompact;
      this.#askButton.textContent = label.Ask;
      this.#askButton.addEventListener(StoryReminderPanel.#Event.Click, () => {
        void this.#submitQuestion(StoryReminderPanel.#Source.Ask);
      });

      footerActions.append(this.#cancelButton, this.#explainButton, this.#askButton);
      footer.append(this.#pendingQuoteEl, inputLabel, this.#inputWrap, footerActions);

      this.#container.className = cls.PanelHidden;
      this.#container.replaceChildren(header, this.#alertBox, this.#bodyEl, footer);
      this.#render();
    }
  }

  /**
   * @returns {boolean}
   */
  isOpen() {
    return this.#open;
  }

  /**
   * @param {string | null} [campaignId]
   * @returns {boolean}
   */
  hasHistory(campaignId = this.#activeCampaignId) {
    if (
      typeof campaignId !== StoryReminderPanel.#OptionValidation.StringType ||
      campaignId.length === StoryReminderPanel.#Limit.Zero
    ) {
      return false;
    }
    const entry = this.#stateByCampaign.get(campaignId);
    return (
      entry !== undefined &&
      (entry.exchanges.length > StoryReminderPanel.#Limit.Zero || entry.pendingQuote !== null)
    );
  }

  /**
   * @param {boolean} open
   * @returns {void}
   */
  setOpen(open) {
    const nextOpen = Boolean(open);
    const wasOpen = this.#open;
    if (!nextOpen) {
      this.#abortInFlight();
    }
    this.#open = nextOpen;
    if (this.#container !== null) {
      this.#container.className = this.#open
        ? StoryReminderPanel.#Class.Panel
        : StoryReminderPanel.#Class.PanelHidden;
    }
    if (!nextOpen && wasOpen) {
      this.#render();
    }
    if (nextOpen !== wasOpen && this.#onOpenChange !== null) {
      this.#onOpenChange(this.#open);
    }
  }

  /**
   * @returns {void}
   */
  open() {
    this.setOpen(true);
    this.#render();
    this.#focusInput();
  }

  /**
   * @param {{text: string, turnId?: string | null, beatId?: string | null, turnSeq?: number | null, speakerName?: string | null}} quote
   * @returns {void}
   */
  openWithQuote(quote) {
    if (
      this.#activeCampaignId !== null &&
      quote !== null &&
      typeof quote === StoryReminderPanel.#OptionValidation.ObjectType &&
      typeof quote.text === StoryReminderPanel.#OptionValidation.StringType
    ) {
      const trimmedText = quote.text.trim();
      if (trimmedText.length > StoryReminderPanel.#Limit.Zero) {
        const state = this.#getOrCreateActiveState();
        state.pendingQuote = {
          text: trimmedText.slice(StoryReminderPanel.#Limit.Zero, StoryReminderPanel.#Limit.MaxQuoteLength),
          turnId:
            typeof quote.turnId === StoryReminderPanel.#OptionValidation.StringType &&
            quote.turnId.trim().length > StoryReminderPanel.#Limit.Zero
              ? quote.turnId.trim()
              : null,
          beatId:
            typeof quote.beatId === StoryReminderPanel.#OptionValidation.StringType &&
            quote.beatId.trim().length > StoryReminderPanel.#Limit.Zero
              ? quote.beatId.trim()
              : null,
          turnSeq:
            Number.isInteger(quote.turnSeq) && quote.turnSeq > StoryReminderPanel.#Limit.Zero
              ? quote.turnSeq
              : null,
          speakerName:
            typeof quote.speakerName === StoryReminderPanel.#OptionValidation.StringType &&
            quote.speakerName.trim().length > StoryReminderPanel.#Limit.Zero
              ? quote.speakerName.trim()
              : null,
        };
        this.#errorMessage = StoryReminderPanel.#Text.Empty;
        this.#notifyHistoryChange();
      }
    }
    this.setOpen(true);
    this.#render();
    this.#focusInput();
  }

  /**
   * @param {string | null} campaignId
   * @returns {void}
   */
  setCampaign(campaignId) {
    const nextId =
      typeof campaignId === StoryReminderPanel.#OptionValidation.StringType &&
      campaignId.trim().length > StoryReminderPanel.#Limit.Zero
        ? campaignId.trim()
        : null;
    this.#abortInFlight();
    this.#busyExternal = false;
    this.#errorMessage = StoryReminderPanel.#Text.Empty;
    this.#activeCampaignId = nextId;
    this.setOpen(false);
    if (this.#inputEl !== null && this.#inputWrap !== null) {
      this.#inputEl.value = StoryReminderPanel.#Text.Empty;
      AutoGrowTextarea.sync(this.#inputWrap, this.#inputEl);
    }
    this.#render();
    this.#notifyHistoryChange();
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   */
  clearCampaign(campaignId) {
    if (
      typeof campaignId !== StoryReminderPanel.#OptionValidation.StringType ||
      campaignId.length === StoryReminderPanel.#Limit.Zero
    ) {
      return;
    }
    if (campaignId === this.#activeCampaignId) {
      this.#abortInFlight();
      this.#errorMessage = StoryReminderPanel.#Text.Empty;
    }
    this.#stateByCampaign.delete(campaignId);
    if (campaignId === this.#activeCampaignId) {
      if (this.#inputEl !== null && this.#inputWrap !== null) {
        this.#inputEl.value = StoryReminderPanel.#Text.Empty;
        AutoGrowTextarea.sync(this.#inputWrap, this.#inputEl);
      }
      this.#render();
      this.#notifyHistoryChange();
    }
  }

  /**
   * @param {string} turnId
   * @returns {void}
   */
  invalidateTurnQuote(turnId) {
    if (
      typeof turnId !== StoryReminderPanel.#OptionValidation.StringType ||
      turnId.length === StoryReminderPanel.#Limit.Zero
    ) {
      return;
    }
    let activeChanged = false;
    for (const [campaignId, state] of this.#stateByCampaign.entries()) {
      if (state.pendingQuote !== null && state.pendingQuote.turnId === turnId) {
        state.pendingQuote = null;
        if (campaignId === this.#activeCampaignId) {
          activeChanged = true;
        }
      }
    }
    if (activeChanged) {
      this.#render();
      this.#notifyHistoryChange();
    }
  }

  /**
   * @param {boolean} busy
   * @returns {void}
   */
  setExternalBusy(busy) {
    const nextBusy = Boolean(busy);
    if (nextBusy === this.#busyExternal) {
      return;
    }
    this.#busyExternal = nextBusy;
    this.#syncControls();
  }

  /**
   * @returns {void}
   */
  destroy() {
    this.#abortInFlight();
    this.#elaborateButtons = [];
    const wasOpen = this.#open;
    this.#open = false;
    if (this.#container !== null) {
      this.#container.className = StoryReminderPanel.#Class.PanelHidden;
      if (typeof this.#container.replaceChildren === StoryReminderPanel.#OptionValidation.FunctionType) {
        this.#container.replaceChildren();
      }
    }
    if (wasOpen && this.#onOpenChange !== null) {
      this.#onOpenChange(false);
    }
  }

  /**
   * @returns {{pendingQuote: object | null, exchanges: Array<object>}}
   */
  #getOrCreateActiveState() {
    let state = this.#stateByCampaign.get(this.#activeCampaignId);
    if (state === undefined) {
      state = { pendingQuote: null, exchanges: [] };
      this.#stateByCampaign.set(this.#activeCampaignId, state);
    }
    return state;
  }

  /**
   * @returns {void}
   */
  #abortInFlight() {
    if (this.#abortController !== null) {
      this.#abortController.abort();
      this.#abortController = null;
    }
    this.#requestSeq += StoryReminderPanel.#Limit.One;
    this.#loading = false;
    this.#loadingSource = null;
    this.#shouldScrollToLatest = false;
    if (this.#activeCampaignId !== null) {
      const state = this.#stateByCampaign.get(this.#activeCampaignId);
      if (state !== undefined) {
        for (const exchange of state.exchanges) {
          exchange.elaborating = false;
        }
      }
    }
  }

  /**
   * @returns {void}
   */
  #notifyHistoryChange() {
    if (this.#onHistoryChange !== null) {
      this.#onHistoryChange(this.hasHistory(this.#activeCampaignId));
    }
  }

  /**
   * @returns {void}
   */
  #focusInput() {
    if (
      this.#open &&
      this.#inputEl !== null &&
      typeof this.#inputEl.focus === StoryReminderPanel.#OptionValidation.FunctionType
    ) {
      this.#inputEl.focus();
    }
  }

  /**
   * @param {{text: string, turnId: string | null, beatId: string | null, speakerName: string | null} | null} quote
   * @returns {{text: string, turnId: string | null, beatId: string | null, speakerName: string | null} | null}
   */
  static #projectQuoteForApi(quote) {
    if (quote === null) {
      return null;
    }
    return {
      text: quote.text.slice(StoryReminderPanel.#Limit.Zero, StoryReminderPanel.#Limit.MaxQuoteLength),
      turnId: quote.turnId,
      beatId: quote.beatId,
      speakerName: quote.speakerName,
    };
  }

  /**
   * @param {ReadonlyArray<{question: string, quote: {text: string} | null, answer: string, secretElaboration: {answer: string} | null}>} exchanges
   * @returns {Array<{question: string, quoteText: string | null, answer: string, includedSecrets: boolean}>}
   */
  static #serializeExchangesForApi(exchanges) {
    const serialized = [];
    for (const exchange of exchanges) {
      const quoteText = exchange.quote !== null ? exchange.quote.text : null;
      serialized.push({
        question: exchange.question,
        quoteText,
        answer: exchange.answer,
        includedSecrets: false,
      });
      if (exchange.secretElaboration !== null) {
        serialized.push({
          question: exchange.question,
          quoteText,
          answer: exchange.secretElaboration.answer,
          includedSecrets: true,
        });
      }
    }
    return serialized;
  }

  /**
   * @param {unknown} rawCitations
   * @returns {Array<{seq: number, turnId: string}>}
   */
  static #normalizeCitations(rawCitations) {
    if (!Array.isArray(rawCitations)) {
      return [];
    }
    const normalized = [];
    for (const entry of rawCitations) {
      if (
        entry !== null &&
        typeof entry === StoryReminderPanel.#OptionValidation.ObjectType &&
        Number.isInteger(entry.seq) &&
        entry.seq > StoryReminderPanel.#Limit.Zero &&
        typeof entry.turnId === StoryReminderPanel.#OptionValidation.StringType &&
        entry.turnId.length > StoryReminderPanel.#Limit.Zero
      ) {
        normalized.push({ seq: entry.seq, turnId: entry.turnId });
      }
    }
    return normalized;
  }

  /**
   * @param {{turnSeq: number | null, speakerName: string | null}} quote
   * @param {string} prefixLabel
   * @returns {string}
   */
  static #formatQuoteMeta(quote, prefixLabel) {
    const parts = [prefixLabel];
    if (Number.isInteger(quote.turnSeq) && quote.turnSeq > StoryReminderPanel.#Limit.Zero) {
      parts.push(`${StoryReminderPanel.#Label.TurnPrefix}${StoryReminderPanel.#Text.HashPrefix}${quote.turnSeq}`);
    }
    if (
      typeof quote.speakerName === StoryReminderPanel.#OptionValidation.StringType &&
      quote.speakerName.length > StoryReminderPanel.#Limit.Zero
    ) {
      parts.push(quote.speakerName);
    }
    return parts.join(StoryReminderPanel.#Text.DotSeparator);
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static #truncateSnippet(text) {
    const snippet = text.length > StoryReminderPanel.#Limit.MaxSnippetLength
      ? `${text.slice(StoryReminderPanel.#Limit.Zero, StoryReminderPanel.#Limit.MaxSnippetLength)}${StoryReminderPanel.#Text.Ellipsis}`
      : text;
    return `${StoryReminderPanel.#Text.OpenQuote}${snippet}${StoryReminderPanel.#Text.CloseQuote}`;
  }

  /**
   * @param {string} source
   * @returns {Promise<void>}
   */
  async #submitQuestion(source) {
    if (this.#activeCampaignId === null || this.#loading || this.#busyExternal || this.#inputEl === null) {
      return;
    }
    const state = this.#getOrCreateActiveState();
    const questionText = source === StoryReminderPanel.#Source.Explain
      ? StoryReminderPanel.#Text.Empty
      : this.#inputEl.value.trim();
    const quoteSnapshot = state.pendingQuote;
    if (source === StoryReminderPanel.#Source.Explain && quoteSnapshot === null) {
      return;
    }
    if (questionText.length === StoryReminderPanel.#Limit.Zero && quoteSnapshot === null) {
      return;
    }

    const targetCampaignId = this.#activeCampaignId;
    this.#loading = true;
    this.#loadingSource = source;
    this.#errorMessage = StoryReminderPanel.#Text.Empty;
    this.#requestSeq += StoryReminderPanel.#Limit.One;
    const seq = this.#requestSeq;
    const controller = new AbortController();
    this.#abortController = controller;
    this.#render();

    try {
      const response = await this.#onAsk({
        question: questionText,
        quote: StoryReminderPanel.#projectQuoteForApi(quoteSnapshot),
        includeSecrets: false,
        exchanges: StoryReminderPanel.#serializeExchangesForApi(state.exchanges),
        signal: controller.signal,
      });
      if (seq !== this.#requestSeq || controller.signal.aborted || this.#activeCampaignId !== targetCampaignId) {
        return;
      }
      if (
        response === null ||
        typeof response !== StoryReminderPanel.#OptionValidation.ObjectType ||
        typeof response.answer !== StoryReminderPanel.#OptionValidation.StringType ||
        response.answer.trim().length === StoryReminderPanel.#Limit.Zero
      ) {
        this.#errorMessage = StoryReminderPanel.#Error.EmptyAnswer;
        return;
      }
      this.#exchangeSeq += StoryReminderPanel.#Limit.One;
      state.exchanges.push({
        id: `${StoryReminderPanel.#Id.ExchangePrefix}${this.#exchangeSeq}`,
        question: questionText,
        quote: quoteSnapshot,
        answer: response.answer,
        includedSecrets: false,
        citations: StoryReminderPanel.#normalizeCitations(response.citations),
        secretElaboration: null,
        elaborating: false,
      });
      if (state.pendingQuote === quoteSnapshot) {
        state.pendingQuote = null;
      }
      if (source === StoryReminderPanel.#Source.Ask) {
        this.#inputEl.value = StoryReminderPanel.#Text.Empty;
        if (this.#inputWrap !== null) {
          AutoGrowTextarea.sync(this.#inputWrap, this.#inputEl);
        }
      }
      this.#shouldScrollToLatest = true;
      this.#notifyHistoryChange();
    } catch (askError) {
      if (
        seq !== this.#requestSeq ||
        controller.signal.aborted ||
        askError?.name === StoryReminderPanel.#Error.AbortName ||
        this.#activeCampaignId !== targetCampaignId
      ) {
        return;
      }
      this.#errorMessage = ErrorText.of(askError);
    } finally {
      if (seq === this.#requestSeq) {
        this.#loading = false;
        this.#loadingSource = null;
        if (this.#abortController === controller) {
          this.#abortController = null;
        }
        const shouldScroll = this.#shouldScrollToLatest;
        this.#shouldScrollToLatest = false;
        this.#render();
        if (shouldScroll && this.#bodyEl !== null) {
          this.#bodyEl.scrollTop = this.#bodyEl.scrollHeight;
          this.#focusInput();
        }
      }
    }
  }

  /**
   * @param {ReadonlyArray<{seq: number, turnId: string}>} citations
   * @returns {HTMLElement | null}
   */
  #buildCitationsRow(citations) {
    if (citations.length === StoryReminderPanel.#Limit.Zero) {
      return null;
    }
    const row = this.#documentRef.createElement(StoryReminderPanel.#Tag.Div);
    row.className = StoryReminderPanel.#Class.Citations;

    const labelEl = this.#documentRef.createElement(StoryReminderPanel.#Tag.Span);
    labelEl.className = StoryReminderPanel.#Class.CitationsLabel;
    labelEl.textContent = StoryReminderPanel.#Label.Sources;
    row.append(labelEl);

    for (const citation of citations) {
      const btn = this.#documentRef.createElement(StoryReminderPanel.#Tag.Button);
      btn.type = StoryReminderPanel.#ControlType.Button;
      btn.className = StoryReminderPanel.#Class.CitationButton;
      btn.textContent = `${StoryReminderPanel.#Text.HashPrefix}${citation.seq}`;
      btn.setAttribute(
        StoryReminderPanel.#Attr.AriaLabel,
        `${StoryReminderPanel.#Label.JumpToTurnPrefix}${citation.seq}`,
      );
      btn.addEventListener(StoryReminderPanel.#Event.Click, () => {
        void this.#onJumpToTurn({
          turnId: citation.turnId,
          turnSeq: citation.seq,
          beatId: null,
        });
      });
      row.append(btn);
    }
    return row;
  }

  /**
   * @returns {void}
   */
  #render() {
    if (this.#documentRef === null || this.#threadEl === null) {
      return;
    }

    this.#elaborateButtons = [];
    const cls = StoryReminderPanel.#Class;
    const tag = StoryReminderPanel.#Tag;
    const label = StoryReminderPanel.#Label;

    AlertBanner.populate({
      documentRef: this.#documentRef,
      container: this.#alertBox,
      message: this.#errorMessage.length > StoryReminderPanel.#Limit.Zero ? this.#errorMessage : null,
      baseClassName: cls.InlineAlert,
      levelClass: AlertBanner.Css.IsDanger,
      isAlertRole: true,
      onDismiss: () => {
        this.#errorMessage = StoryReminderPanel.#Text.Empty;
        this.#render();
      },
    });

    const activeState = this.#activeCampaignId !== null
      ? (this.#stateByCampaign.get(this.#activeCampaignId) ?? null)
      : null;
    const exchanges = activeState !== null ? activeState.exchanges : [];
    const pendingQuote = activeState !== null ? activeState.pendingQuote : null;

    if (exchanges.length === StoryReminderPanel.#Limit.Zero) {
      this.#emptyStateEl.className = cls.Empty;
      this.#threadEl.replaceChildren();
    } else {
      this.#emptyStateEl.className = `${cls.Empty} ${cls.IsHidden}`;
      const exchangeNodes = [];
      for (
        let exchangeIndex = StoryReminderPanel.#Limit.Zero;
        exchangeIndex < exchanges.length;
        exchangeIndex += StoryReminderPanel.#Limit.One
      ) {
        const exchange = exchanges[exchangeIndex];
        const card = this.#documentRef.createElement(tag.Div);
        card.className = cls.Exchange;

        if (exchange.quote !== null) {
          const quoteCard = this.#documentRef.createElement(tag.Div);
          quoteCard.className = cls.QuoteCard;

          const quoteMeta = this.#documentRef.createElement(tag.Span);
          quoteMeta.className = cls.QuoteMeta;
          quoteMeta.textContent = StoryReminderPanel.#formatQuoteMeta(exchange.quote, label.QuoteLabel);

          const quoteText = this.#documentRef.createElement(tag.Paragraph);
          quoteText.className = cls.QuoteText;
          quoteText.textContent = StoryReminderPanel.#truncateSnippet(exchange.quote.text);

          quoteCard.append(quoteMeta, quoteText);
          card.append(quoteCard);
        }

        if (exchange.question.length > StoryReminderPanel.#Limit.Zero) {
          const questionEl = this.#documentRef.createElement(tag.Paragraph);
          questionEl.className = cls.Question;
          questionEl.textContent = `${label.YouPrefix}${exchange.question}`;
          card.append(questionEl);
        }

        const answerEl = this.#documentRef.createElement(tag.Paragraph);
        answerEl.className = cls.Answer;
        BeatTextFormatter.renderRichInto(answerEl, exchange.answer, this.#documentRef);
        card.append(answerEl);

        const baseCitationsRow = this.#buildCitationsRow(exchange.citations);
        if (baseCitationsRow !== null) {
          card.append(baseCitationsRow);
        }

        if (exchange.secretElaboration === null) {
          const actionsRow = this.#documentRef.createElement(tag.Div);
          actionsRow.className = cls.ExchangeActions;

          const elaborateBtn = this.#documentRef.createElement(tag.Button);
          elaborateBtn.type = StoryReminderPanel.#ControlType.Button;
          elaborateBtn.className = exchange.elaborating
            ? cls.BtnSecondaryCompactLoading
            : cls.BtnSecondaryCompact;
          elaborateBtn.textContent = exchange.elaborating
            ? label.Elaborating
            : label.ElaborateWithSecrets;
          elaborateBtn.disabled = this.#loading || this.#busyExternal || this.#activeCampaignId === null;
          elaborateBtn.addEventListener(StoryReminderPanel.#Event.Click, async () => {
            if (
              this.#activeCampaignId === null ||
              this.#loading ||
              this.#busyExternal ||
              exchange.secretElaboration !== null
            ) {
              return;
            }
            const targetCampaignId = this.#activeCampaignId;
            exchange.elaborating = true;
            this.#loading = true;
            this.#loadingSource = StoryReminderPanel.#Source.Elaborate;
            this.#errorMessage = StoryReminderPanel.#Text.Empty;
            this.#requestSeq += StoryReminderPanel.#Limit.One;
            const seq = this.#requestSeq;
            const controller = new AbortController();
            this.#abortController = controller;
            this.#render();

            try {
              const response = await this.#onAsk({
                question: exchange.question,
                quote: StoryReminderPanel.#projectQuoteForApi(exchange.quote),
                includeSecrets: true,
                exchanges: StoryReminderPanel.#serializeExchangesForApi(
                  exchanges.slice(StoryReminderPanel.#Limit.Zero, exchangeIndex + StoryReminderPanel.#Limit.One),
                ),
                signal: controller.signal,
              });
              if (
                seq !== this.#requestSeq ||
                controller.signal.aborted ||
                this.#activeCampaignId !== targetCampaignId
              ) {
                return;
              }
              if (
                response === null ||
                typeof response !== StoryReminderPanel.#OptionValidation.ObjectType ||
                typeof response.answer !== StoryReminderPanel.#OptionValidation.StringType ||
                response.answer.trim().length === StoryReminderPanel.#Limit.Zero
              ) {
                this.#errorMessage = StoryReminderPanel.#Error.EmptyAnswer;
                return;
              }
              exchange.secretElaboration = {
                answer: response.answer,
                citations: StoryReminderPanel.#normalizeCitations(response.citations),
              };
            } catch (elabError) {
              if (
                seq !== this.#requestSeq ||
                controller.signal.aborted ||
                elabError?.name === StoryReminderPanel.#Error.AbortName ||
                this.#activeCampaignId !== targetCampaignId
              ) {
                return;
              }
              this.#errorMessage = ErrorText.of(elabError);
            } finally {
              exchange.elaborating = false;
              if (seq === this.#requestSeq) {
                this.#loading = false;
                this.#loadingSource = null;
                if (this.#abortController === controller) {
                  this.#abortController = null;
                }
                this.#render();
              }
            }
          });
          actionsRow.append(elaborateBtn);
          this.#elaborateButtons.push(elaborateBtn);
          card.append(actionsRow);
        } else {
          const secretBlock = this.#documentRef.createElement(tag.Div);
          secretBlock.className = cls.SecretBlock;

          const secretHeading = this.#documentRef.createElement(tag.Span);
          secretHeading.className = cls.SecretHeading;
          secretHeading.textContent = label.WithSecrets;

          const secretAnswer = this.#documentRef.createElement(tag.Paragraph);
          secretAnswer.className = cls.SecretAnswer;
          BeatTextFormatter.renderRichInto(secretAnswer, exchange.secretElaboration.answer, this.#documentRef);

          secretBlock.append(secretHeading, secretAnswer);
          const secretCitationsRow = this.#buildCitationsRow(exchange.secretElaboration.citations);
          if (secretCitationsRow !== null) {
            secretBlock.append(secretCitationsRow);
          }
          card.append(secretBlock);
        }

        exchangeNodes.push(card);
      }
      this.#threadEl.replaceChildren(...exchangeNodes);
    }

    if (pendingQuote === null) {
      this.#pendingQuoteEl.replaceChildren();
      this.#pendingQuoteEl.className = cls.PendingQuoteHidden;
    } else {
      const pendingBody = this.#documentRef.createElement(tag.Div);
      pendingBody.className = cls.PendingQuoteBody;

      const pendingMeta = this.#documentRef.createElement(tag.Span);
      pendingMeta.className = cls.QuoteMeta;
      pendingMeta.textContent = StoryReminderPanel.#formatQuoteMeta(pendingQuote, label.AttachedLabel);

      const pendingSnippet = this.#documentRef.createElement(tag.Paragraph);
      pendingSnippet.className = cls.QuoteText;
      pendingSnippet.textContent = StoryReminderPanel.#truncateSnippet(pendingQuote.text);

      pendingBody.append(pendingMeta, pendingSnippet);

      const removeBtn = this.#documentRef.createElement(tag.Button);
      removeBtn.id = StoryReminderPanel.#Id.RemoveQuoteButton;
      removeBtn.type = StoryReminderPanel.#ControlType.Button;
      removeBtn.className = cls.BtnGhostCompact;
      removeBtn.textContent = label.RemoveQuote;
      removeBtn.setAttribute(StoryReminderPanel.#Attr.AriaLabel, label.RemoveQuoteAria);
      removeBtn.disabled = this.#loading;
      removeBtn.addEventListener(StoryReminderPanel.#Event.Click, () => {
        if (this.#loading || activeState === null) {
          return;
        }
        activeState.pendingQuote = null;
        this.#render();
        this.#notifyHistoryChange();
      });

      this.#pendingQuoteEl.replaceChildren(pendingBody, removeBtn);
      this.#pendingQuoteEl.className = cls.PendingQuote;
    }

    this.#syncControls();
  }

  /**
   * @returns {void}
   */
  #syncControls() {
    if (this.#inputEl === null) {
      return;
    }
    const cls = StoryReminderPanel.#Class;
    const label = StoryReminderPanel.#Label;
    const activeState = this.#activeCampaignId !== null
      ? (this.#stateByCampaign.get(this.#activeCampaignId) ?? null)
      : null;
    const hasQuote = activeState !== null && activeState.pendingQuote !== null;
    const hasHistory = this.hasHistory(this.#activeCampaignId);
    const hasQuestion = this.#inputEl.value.trim().length > StoryReminderPanel.#Limit.Zero;
    const noCampaign = this.#activeCampaignId === null;
    const blocked = noCampaign || this.#loading || this.#busyExternal;

    this.#clearButton.disabled = this.#loading || !hasHistory;
    this.#inputEl.disabled = blocked;

    this.#cancelButton.className = this.#loading
      ? cls.BtnSecondaryCompact
      : cls.BtnSecondaryCompactHidden;
    this.#cancelButton.disabled = !this.#loading;

    const explainLoading = this.#loading && this.#loadingSource === StoryReminderPanel.#Source.Explain;
    this.#explainButton.disabled = blocked || !hasQuote;
    this.#explainButton.className = explainLoading
      ? cls.BtnSecondaryCompactLoading
      : cls.BtnSecondaryCompact;
    this.#explainButton.textContent = explainLoading ? label.LookingUp : label.ExplainThis;

    const askLoading = this.#loading && this.#loadingSource === StoryReminderPanel.#Source.Ask;
    this.#askButton.disabled = blocked || (!hasQuestion && !hasQuote);
    this.#askButton.className = askLoading
      ? cls.BtnPrimaryCompactLoading
      : cls.BtnPrimaryCompact;
    this.#askButton.textContent = askLoading ? label.LookingUp : label.Ask;

    for (const elaborateBtn of this.#elaborateButtons) {
      elaborateBtn.disabled = blocked;
    }
  }
}
