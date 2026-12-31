import { AlertBanner } from './AlertBanner.mjs';
import { AutoGrowTextarea } from './AutoGrowTextarea.mjs';
import { BeatTextFormatter } from './BeatTextFormatter.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';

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
    Select: 'select',
    Option: 'option',
    Form: 'form',
    Fieldset: 'fieldset',
    Legend: 'legend',
    OrderedList: 'ol',
    ListItem: 'li',
    Span: 'span',
    Paragraph: 'p',
  });

  static #Id = Object.freeze({
    MetaRow: 'composer-meta-row',
    ToolsButton: 'composer-tools-btn',
    ToolsBadge: 'composer-tools-badge',
    Suggestions: 'composer-suggestions',
    OocInput: 'composer-ooc-input',
    FlashbackToggle: 'composer-flashback-toggle',
    FlashbackPanel: 'composer-flashback-panel',
    FlashbackModeTold: 'composer-flashback-mode-told',
    FlashbackModePrivate: 'composer-flashback-mode-private',
    FlashbackPov: 'composer-flashback-pov',
    FlashbackEra: 'composer-flashback-era',
    FlashbackLocation: 'composer-flashback-location',
    FlashbackCastPrefix: 'composer-flashback-cast-',
    FlashbackCancel: 'composer-flashback-cancel',
    FlashbackSubmit: 'composer-flashback-submit',
    FlashbackCue: 'composer-flashback-cue',
    PreviewToggle: 'composer-preview-toggle',
    ContinueButton: 'composer-continue-btn',
    IncludeMe: 'composer-include-me',
    SuggestRepliesButton: 'composer-suggest-replies-btn',
    ReplyOptions: 'composer-reply-options',
    ReplyOptionsRefresh: 'composer-reply-options-refresh',
    ReplyOptionsDismiss: 'composer-reply-options-dismiss',
    ReplyOptionUsePrefix: 'composer-reply-option-use-',
    SuggestEventButton: 'composer-suggest-event-btn',
    EventSuggestion: 'composer-event-suggestion',
    EventAnotherButton: 'composer-event-another-btn',
    EventDismissButton: 'composer-event-dismiss-btn',
    EventUseButton: 'composer-event-use-btn',
    DiscussButton: 'composer-discuss-btn',
    RemindButton: 'composer-remind-btn',
    DiscussPanel: 'composer-discuss',
    DiscussInput: 'composer-discuss-input',
    DiscussMoveButton: 'composer-discuss-move-btn',
    DiscussAskButton: 'composer-discuss-ask-btn',
    DiscussDismissButton: 'composer-discuss-dismiss-btn',
    DiscussUsePrefix: 'composer-discuss-use-',
    TextInput: 'composer-text-input',
    Preview: 'composer-preview',
  });

  static #Class = Object.freeze({
    ScrollBody: 'composer-bar-scroll',
    PhaseBanner: 'phase-banner',
    InlineAlert: 'inline-alert',
    MetaRow: 'composer-meta-row',
    MobileToolsOpen: 'is-mobile-tools-open',
    ToolsButton: 'btn btn-secondary btn-compact composer-tools-btn',
    ToolsButtonActive: 'btn btn-secondary btn-compact composer-tools-btn is-active',
    ToolsBadge: 'composer-tools-badge',
    ToolsBadgeHidden: 'composer-tools-badge is-hidden',
    BtnGhostCompact: 'btn btn-ghost btn-compact',
    BtnSecondary: 'btn btn-secondary',
    BtnSecondaryCompact: 'btn btn-secondary btn-compact',
    BtnSecondaryCompactLoading: 'btn btn-secondary btn-compact is-loading',
    RemindButton: 'btn btn-secondary btn-compact composer-remind-btn',
    RemindButtonActive: 'btn btn-secondary btn-compact composer-remind-btn is-active',
    BtnPrimary: 'btn btn-primary',
    BtnPrimaryLoading: 'btn btn-primary is-loading',
    BtnPrimaryCompact: 'btn btn-primary btn-compact',
    BtnPrimaryCompactLoading: 'btn btn-primary btn-compact is-loading',
    BtnDanger: 'btn is-danger',
    IncludeMeToggle: 'composer-include-me-toggle',
    FlashbackPanel: 'composer-flashback-panel',
    FlashbackModeGroup: 'composer-flashback-mode-group',
    FlashbackModeOption: 'composer-flashback-mode-option',
    FlashbackModeOptionActive: 'composer-flashback-mode-option is-active',
    FlashbackListeners: 'composer-flashback-listeners',
    FlashbackGrid: 'form-grid-two',
    FlashbackCastGrid: 'composer-flashback-cast-grid',
    FlashbackCheckboxRow: 'checkbox-row',
    FlashbackHint: 'composer-flashback-hint',
    FlashbackActions: 'action-row-end composer-flashback-actions',
    FlashbackCue: 'composer-flashback-cue',
    FieldLabel: 'field-label',
    RequiredMarker: 'required-marker',
    FieldControlInvalid: 'field-control is-invalid',
    InlineAlertDanger: 'inline-alert is-danger',
    ReplyOptionsTray: 'composer-reply-options',
    ReplyOptionsTrayLoading: 'composer-reply-options is-loading',
    ReplyOptionsHeader: 'composer-reply-options-header',
    ReplyOptionsTitle: 'composer-reply-options-title',
    ReplyOptionsActions: 'composer-reply-options-actions',
    ReplyOptionsList: 'composer-reply-options-list',
    ReplyOptionCard: 'composer-reply-option-card',
    ReplyOptionLabel: 'composer-reply-option-label',
    ReplyOptionText: 'composer-reply-option-text',
    ReplyOptionFooter: 'composer-reply-option-footer',
    DiscussList: 'composer-discuss-list',
    DiscussExchange: 'composer-discuss-exchange',
    DiscussSpeaker: 'composer-discuss-speaker',
    DiscussText: 'composer-discuss-text',
    DiscussInputRow: 'composer-discuss-input-row',
    DiscussInputWrap: 'composer-discuss-input-wrap',
    DiscussInputField: 'composer-discuss-input',
    DiscussActions: 'composer-discuss-actions',
    FieldGroup: 'field-group',
    SrOnly: 'sr-only',
    FieldControl: 'field-control',
    ControlsRow: 'composer-controls-row',
    TextareaWrap: 'composer-textarea-wrap',
    Textarea: 'composer-textarea',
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
    FlashbackToggle: 'Flashback',
    FlashbackModeHeading: 'Flashback mode',
    FlashbackModeTold: 'Told to present company',
    FlashbackModePrivate: 'Private memory / dream',
    FlashbackListenersPrefix: 'Listening: ',
    FlashbackNoListeners: 'No listeners in the present scene',
    FlashbackSoloListenersPrefix: 'Active NPCs: ',
    FlashbackSoloNoListeners: 'No active encounter NPCs',
    FlashbackPovLabel: 'Teller / Viewer',
    FlashbackEraLabel: 'Era / Time',
    FlashbackLocationLabel: 'Location',
    FlashbackRequiredMarker: ' *',
    FlashbackCastHeading: 'Cast in flashback',
    FlashbackCastHint: 'Mention @Name: in any message to bring a character or new flashback NPC straight into the scene.',
    FlashbackCancel: 'Cancel',
    FlashbackStart: 'Start flashback',
    FlashbackStartAndSend: 'Start & Send',
    FlashbackStarting: 'Starting flashback...',
    FlashbackNpcOnlySuffix: ' is not in this flashback — use @: narration, @Name: lines, or Go on..., or click End flashback to comment in the present.',
    FlashbackDraftNpcOnlySuffix: ' is not selected in Cast in flashback — use @: narration, @Name: lines, or Go on..., or check them above / click Cancel.',
    FlashbackPlayerFallback: 'Your character',
    CommaSpace: ', ',
    Preview: 'Preview',
    ContinueScene: 'Go on...',
    IncludeMe: 'Include me',
    SuggestReplies: 'Suggest my reply',
    SuggestRepliesBusy: 'Drafting...',
    ReplyOptionsHeading: 'My reply ideas',
    ReplyOptionFallbackPrefix: 'Option ',
    SuggestEvent: 'Suggest event',
    SuggestEventBusy: 'Thinking...',
    EventSuggestionHeading: 'Story event',
    Another: 'Another',
    SourceKindHook: 'hook',
    HookPrefix: 'Hook: ',
    ThreadPrefix: 'Thread: ',
    EventEmptyInitial: 'No open hooks or story threads to suggest yet.',
    EventEmptyExhausted: 'No more open hooks or story threads to suggest.',
    Discuss: 'Talk it over',
    Remind: 'Remind me',
    DiscussMoveAlong: 'Move this along',
    DiscussAsk: 'Ask',
    DiscussPlaceholder: 'Ask about the scene, or leave empty',
    DiscussYou: 'You',
    DiscussMuse: 'Muse',
    Use: 'Use',
    Refresh: 'Refresh',
    Dismiss: 'Dismiss',
    Message: 'Message',
    Tools: 'Tools',
    ToolsActiveAria: 'Tools (active options)',
    Encounter: 'Encounter',
    Send: 'Send',
    Stop: 'Stop',
    SuggestionsGroup: 'Insert speaker line',
    LoadingPreview: 'Previewing beats...',
    NarrationSpeaker: 'Narration',
    WalkOnPrefix: 'NPC: ',
    AwaySuffix: ' (not in scene)',
    At: '@',
    Colon: ':',
    CarriageReturn: '\r',
    Newline: '\n',
    Empty: '',
  });

  static #Pattern = Object.freeze({
    ActiveAtLine: /^[ \t]*@([^:\r\n]*)$/,
    LeadingAtLabel: /^@:?\s*/,
    LineSplit: /\r?\n/,
    SpeakerLine: /^[ \t]*@[^:\r\n]*:/,
  });

  static #Selector = Object.freeze({
    IdPrefix: '#',
    FlashbackPanel: '#composer-flashback-panel',
  });

  static #Placeholder = Object.freeze({
    Ooc: 'Optional OOC direction for Director and Composer',
    Message: 'Write your message (start a line with @: for narration or @Name: for a character; Enter sends, Shift+Enter newline)',
    FlashbackEra: 'Year 3465 — Before the Schism',
    FlashbackLocation: 'Where this flashback takes place',
  });

  static #Error = Object.freeze({
    OptionsType: 'ComposerBar options must be a plain object.',
    UnknownOptionKeyPrefix: 'Unexpected option key for ComposerBar: ',
    SymbolOptionKeyPrefix: 'Unexpected symbol option key for ComposerBar: ',
    ContainerRequired: 'container element is required.',
    CallbacksRequired: 'onSend and onStop callbacks are required.',
    PreviewCallbackType: 'onPreview must be null or a function.',
    SuggestRepliesCallbackType: 'onSuggestReplies must be null or a function.',
    SuggestEventCallbackType: 'onSuggestEvent must be null or a function.',
    DiscussCallbackType: 'onDiscuss must be null or a function.',
    OpenReminderCallbackType: 'onOpenReminder must be null or a function.',
    StartFlashbackCallbackType: 'onStartFlashback must be null or a function.',
    MobileToolsCallbackType: 'onMobileToolsOpenChange must be null or a function.',
    FlashbackLocationRequired: 'Location is required to start a flashback.',
    EmptyMessage: 'Write a message before sending, or click Encounter.',
    EmptyFlashbackMessage: 'Write a message before sending, or click Go on....',
    EmptyPreview: 'Write a message before previewing.',
    EmptyReplySuggestions: 'Could not draft reply options.',
    EmptyDiscussion: 'Could not get an answer.',
    AbortName: 'AbortError',
  });

  static #OptionValidation = Object.freeze({
    AllowedKeys: Object.freeze([
      'container',
      'documentRef',
      'onSend',
      'onStop',
      'onPreview',
      'onSuggestReplies',
      'onSuggestEvent',
      'onDiscuss',
      'onOpenReminder',
      'onStartFlashback',
      'onMobileToolsOpenChange',
      'successAutoDismissMs',
    ]),
    ObjectType: 'object',
    FunctionType: 'function',
    StringType: 'string',
  });

  static #DiscussSource = Object.freeze({
    MoveAlong: 'move',
    Ask: 'ask',
  });

  static #Event = Object.freeze({
    Click: 'click',
    Change: 'change',
    Input: 'input',
    Submit: 'submit',
    Keydown: 'keydown',
    Keyup: 'keyup',
  });

  static #Key = Object.freeze({
    Enter: 'Enter',
  });

  static #Attr = Object.freeze({
    Role: 'role',
    Group: 'group',
    Radiogroup: 'radiogroup',
    Status: 'status',
    AriaLive: 'aria-live',
    Polite: 'polite',
    AriaControls: 'aria-controls',
    AriaExpanded: 'aria-expanded',
    AriaLabel: 'aria-label',
    AriaRequired: 'aria-required',
    AriaInvalid: 'aria-invalid',
    AriaHidden: 'aria-hidden',
    For: 'for',
    Name: 'name',
    DataPrefix: 'data-prefix',
    True: 'true',
    False: 'false',
  });

  static #ControlType = Object.freeze({
    Button: 'button',
    Submit: 'submit',
    Text: 'text',
    Checkbox: 'checkbox',
    Radio: 'radio',
  });

  static #Mode = Object.freeze({
    Normal: 'normal',
    Encounter: 'encounter',
  });

  static #FlashbackMode = Object.freeze({
    Told: 'told',
    Private: 'private',
    ModeRadioName: 'composer-flashback-mode',
    SoloCampaignType: 'solo',
    NpcPresenceActive: 'active',
    NpcPresenceRemote: 'remote',
  });

  static #AlertLevel = Object.freeze({
    Error: 'error',
    Warning: 'warning',
    Info: 'info',
    Success: 'success',
  });

  static #Numbers = Object.freeze({
    TextareaRows: 3,
    MaxReplyOptions: 3,
    FlashbackMaxFieldLength: 120,
    NotFound: -1,
    Zero: 0,
    One: 1,
  });

  static #FocusOptions = Object.freeze({ preventScroll: true });

  #container;
  #documentRef;
  #onSend;
  #onStop;
  #onPreview;
  #onSuggestReplies;
  #onSuggestEvent;
  #onDiscuss;
  #onOpenReminder;
  #onStartFlashback;
  #onMobileToolsOpenChange;
  #successAutoDismissMs;
  #alertAutoDismissCancel = null;
  #campaignActive = false;
  #streaming = false;
  #mobileToolsOpen = false;
  #reminderHasHistory = false;
  #previewVisible = false;
  #oocExpanded = false;
  #suggestions = [];
  #suggestionButtons = [];
  #previewAbortController = null;
  #previewSeq = ComposerBar.#Numbers.Zero;
  #cachedPreview = null;
  #replyOptionsAbortController = null;
  #replyOptionsSeq = ComposerBar.#Numbers.Zero;
  #replyOptionsLoading = false;
  #replyOptions = [];
  #eventSuggestionAbortController = null;
  #eventSuggestionRequestSeq = ComposerBar.#Numbers.Zero;
  #eventSuggestionLoading = false;
  #eventSuggestion = null;
  #eventExcludeIds = [];
  #discussOpen = false;
  #discussExchanges = [];
  #discussLoading = false;
  #discussSource = null;
  #discussSeq = ComposerBar.#Numbers.Zero;
  #discussAbortController = null;
  #flashbackContext = {
    campaignId: null,
    inFlashback: false,
    isSolo: false,
    playerCharacter: null,
    allActiveCast: [],
    presentCast: [],
    activeEncounterNpcs: [],
    playerInFlashback: true,
    listenerNames: [],
  };
  #flashbackOpen = false;
  #flashbackSubmitting = false;
  #flashbackBusy = false;
  #flashbackCampaignEpoch = ComposerBar.#Numbers.Zero;
  #flashbackDraftRevision = ComposerBar.#Numbers.Zero;
  #flashbackSubmitSeq = ComposerBar.#Numbers.Zero;
  #preservingFlashbackSendPreview = false;
  #flashbackContextFingerprint = ComposerBar.#Label.Empty;
  #flashbackError = ComposerBar.#Label.Empty;
  #flashbackLocationInvalid = false;
  #flashbackDraft = {
    mode: ComposerBar.#FlashbackMode.Told,
    povCharacterId: null,
    eraLabel: ComposerBar.#Label.Empty,
    location: ComposerBar.#Label.Empty,
    castIds: new Set(),
  };

  #phaseBanner;
  #alertBox;
  #oocToggleButton;
  #flashbackToggleButton;
  #previewButton;
  #continueButton;
  #includeMeInput;
  #suggestRepliesButton;
  #suggestEventButton;
  #discussButton;
  #remindButton;
  #oocWrapper;
  #oocInput;
  #flashbackPanelEl;
  #replyOptionsEl;
  #eventSuggestionEl;
  #discussPanelEl;
  #discussListEl;
  #discussInputWrap;
  #discussInput;
  #discussMoveButton;
  #discussAskButton;
  #discussDismissButton;
  #discussUseButtons = [];
  #suggestionsEl;
  #flashbackCueEl;
  #textareaWrap;
  #textarea;
  #toolsToggleButton;
  #toolsBadgeEl;
  #encounterButton;
  #sendButton;
  #previewEl;

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, onSend: (payload: {text: string, mode: 'normal' | 'encounter', oocNudge: string | null, continueScene?: boolean, includePlayer?: boolean}) => Promise<void> | void, onStop: () => void, onPreview?: ((text: string, options: {signal: AbortSignal, flashbackDraft?: object | null}) => Promise<{mode?: string, beats: Array<object>} | null>) | null, onSuggestReplies?: ((options: {signal: AbortSignal, flashbackDraft?: object | null}) => Promise<{options?: Array<{label: string, text: string}>} | null>) | null, onSuggestEvent?: ((excludeThreadIds: ReadonlyArray<string>, options?: {signal?: AbortSignal}) => Promise<{sourceKind?: string, threadId?: string | null, threadTitle?: string, text: string} | null>) | null, onDiscuss?: ((request: {question: string, exchanges: ReadonlyArray<{question: string, say: string, draft: string | null}>, currentDraft: string | null, flashbackDraft: object | null, signal: AbortSignal}) => Promise<{say: string, draft: string | null} | null>) | null, onOpenReminder?: (() => void) | null, onStartFlashback?: ((payload: {mode: string, povCharacterId: string | null, eraLabel: string, location: string, castIds: Array<string>}) => Promise<boolean | void> | boolean | void) | null, onMobileToolsOpenChange?: ((open: boolean) => void) | null, successAutoDismissMs?: number}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (
      options === null ||
      typeof options !== ComposerBar.#OptionValidation.ObjectType ||
      Array.isArray(options)
    ) {
      throw new TypeError(ComposerBar.#Error.OptionsType);
    }
    const optionPrototype = Object.getPrototypeOf(options);
    if (optionPrototype !== Object.prototype && optionPrototype !== null) {
      throw new TypeError(ComposerBar.#Error.OptionsType);
    }
    const symbolKeys = Object.getOwnPropertySymbols(options);
    if (symbolKeys.length > ComposerBar.#Numbers.Zero) {
      throw new TypeError(
        `${ComposerBar.#Error.SymbolOptionKeyPrefix}${String(symbolKeys[ComposerBar.#Numbers.Zero])}`,
      );
    }
    for (const optionKey of Object.keys(options)) {
      if (!ComposerBar.#OptionValidation.AllowedKeys.includes(optionKey)) {
        throw new TypeError(`${ComposerBar.#Error.UnknownOptionKeyPrefix}${optionKey}`);
      }
    }
    const {
      container,
      documentRef = null,
      onSend,
      onStop,
      onPreview = null,
      onSuggestReplies = null,
      onSuggestEvent = null,
      onDiscuss = null,
      onOpenReminder = null,
      onStartFlashback = null,
      onMobileToolsOpenChange = null,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
    } = options;
    if (container === null || typeof container !== ComposerBar.#OptionValidation.ObjectType) {
      throw new TypeError(ComposerBar.#Error.ContainerRequired);
    }
    if (
      typeof onSend !== ComposerBar.#OptionValidation.FunctionType ||
      typeof onStop !== ComposerBar.#OptionValidation.FunctionType
    ) {
      throw new TypeError(ComposerBar.#Error.CallbacksRequired);
    }
    if (onPreview !== null && typeof onPreview !== ComposerBar.#OptionValidation.FunctionType) {
      throw new TypeError(ComposerBar.#Error.PreviewCallbackType);
    }
    if (onSuggestReplies !== null && typeof onSuggestReplies !== ComposerBar.#OptionValidation.FunctionType) {
      throw new TypeError(ComposerBar.#Error.SuggestRepliesCallbackType);
    }
    if (onSuggestEvent !== null && typeof onSuggestEvent !== ComposerBar.#OptionValidation.FunctionType) {
      throw new TypeError(ComposerBar.#Error.SuggestEventCallbackType);
    }
    if (onDiscuss !== null && typeof onDiscuss !== ComposerBar.#OptionValidation.FunctionType) {
      throw new TypeError(ComposerBar.#Error.DiscussCallbackType);
    }
    if (onOpenReminder !== null && typeof onOpenReminder !== ComposerBar.#OptionValidation.FunctionType) {
      throw new TypeError(ComposerBar.#Error.OpenReminderCallbackType);
    }
    if (onStartFlashback !== null && typeof onStartFlashback !== ComposerBar.#OptionValidation.FunctionType) {
      throw new TypeError(ComposerBar.#Error.StartFlashbackCallbackType);
    }
    if (onMobileToolsOpenChange !== null && typeof onMobileToolsOpenChange !== ComposerBar.#OptionValidation.FunctionType) {
      throw new TypeError(ComposerBar.#Error.MobileToolsCallbackType);
    }
    this.#container = container;
    this.#documentRef = documentRef ?? (typeof document !== 'undefined' ? document : null);
    this.#onSend = onSend;
    this.#onStop = onStop;
    this.#onPreview = onPreview;
    this.#onSuggestReplies = onSuggestReplies;
    this.#onSuggestEvent = onSuggestEvent;
    this.#onDiscuss = onDiscuss;
    this.#onOpenReminder = onOpenReminder;
    this.#onStartFlashback = onStartFlashback;
    this.#onMobileToolsOpenChange = onMobileToolsOpenChange;
    this.#successAutoDismissMs = successAutoDismissMs;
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
    AlertBanner.populate({
      documentRef: this.#documentRef,
      container: this.#alertBox,
      message: null,
      baseClassName: ComposerBar.#Class.InlineAlert,
    });

    const metaRow = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    metaRow.id = ComposerBar.#Id.MetaRow;
    metaRow.className = ComposerBar.#Class.MetaRow;

    this.#oocToggleButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#oocToggleButton.type = ComposerBar.#ControlType.Button;
    this.#oocToggleButton.className = ComposerBar.#Class.BtnGhostCompact;
    this.#oocToggleButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
    this.#oocToggleButton.textContent = ComposerBar.#Label.OocToggle;
    this.#oocToggleButton.addEventListener(ComposerBar.#Event.Click, () => {
      if (!this.#campaignActive || this.#flashbackBusy || this.#flashbackSubmitting) {
        return;
      }
      this.#oocExpanded = !this.#oocExpanded;
      this.#oocWrapper.className = this.#oocExpanded
        ? ComposerBar.#Class.FieldGroup
        : `${ComposerBar.#Class.FieldGroup} ${ComposerBar.#Class.IsHidden}`;
      this.#oocToggleButton.setAttribute(
        ComposerBar.#Attr.AriaExpanded,
        this.#oocExpanded ? ComposerBar.#Attr.True : ComposerBar.#Attr.False,
      );
      this.#collapseMobileTools();
      this.#updateControls();
      if (this.#oocExpanded) {
        this.#focusElement(this.#oocInput);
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
      if (this.#isInputBlocked() || this.#onPreview === null) {
        return;
      }
      this.#collapseMobileTools();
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
      const snapshotFlashbackOpen = this.#flashbackOpen;
      const snapshotEpoch = this.#flashbackCampaignEpoch;
      const snapshotDraftRevision = this.#flashbackDraftRevision;
      const flashbackDraft = snapshotFlashbackOpen ? this.#buildFlashbackDraftPayload() : null;
      const controller = new AbortController();
      this.#previewAbortController = controller;

      const loadingStatus = this.#documentRef.createElement(ComposerBar.#Tag.Div);
      loadingStatus.className = ComposerBar.#Class.PreviewStatus;
      loadingStatus.textContent = ComposerBar.#Label.LoadingPreview;
      this.#previewEl.replaceChildren(loadingStatus);
      this.#previewEl.className = `${ComposerBar.#Class.Preview} ${ComposerBar.#Class.IsLoading}`;
      this.#previewButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.True);
      this.#previewVisible = true;
      this.#updateControls();

      try {
        const result = await this.#onPreview(snapshotText, { signal: controller.signal, flashbackDraft });
        if (
          seq !== this.#previewSeq ||
          controller.signal.aborted ||
          !this.#campaignActive ||
          this.#streaming ||
          this.#textarea.value !== snapshotText ||
          this.#flashbackCampaignEpoch !== snapshotEpoch ||
          this.#flashbackOpen !== snapshotFlashbackOpen ||
          (snapshotFlashbackOpen && this.#flashbackDraftRevision !== snapshotDraftRevision)
        ) {
          if (seq === this.#previewSeq) {
            this.clearPreview();
          }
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
        this.#previewVisible = true;
        this.#updateControls();
      } catch (previewError) {
        if (
          seq !== this.#previewSeq ||
          controller.signal.aborted ||
          !this.#campaignActive ||
          this.#streaming ||
          this.#textarea.value !== snapshotText ||
          this.#flashbackCampaignEpoch !== snapshotEpoch ||
          this.#flashbackOpen !== snapshotFlashbackOpen ||
          (snapshotFlashbackOpen && this.#flashbackDraftRevision !== snapshotDraftRevision) ||
          previewError?.name === ComposerBar.#Error.AbortName
        ) {
          if (seq === this.#previewSeq) {
            this.clearPreview();
          }
          return;
        }
        this.#cachedPreview = null;
        const errorStatus = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        errorStatus.className = ComposerBar.#Class.PreviewStatus;
        errorStatus.textContent = ErrorText.of(previewError);
        this.#previewEl.replaceChildren(errorStatus);
        this.#previewEl.className = `${ComposerBar.#Class.Preview} ${ComposerBar.#Class.IsDanger}`;
        this.#previewButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.True);
        this.#previewVisible = true;
        this.#updateControls();
      } finally {
        if (this.#previewAbortController === controller) {
          this.#previewAbortController = null;
        }
      }
    });

    this.#continueButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#continueButton.id = ComposerBar.#Id.ContinueButton;
    this.#continueButton.type = ComposerBar.#ControlType.Button;
    this.#continueButton.className = ComposerBar.#Class.BtnSecondaryCompact;
    this.#continueButton.textContent = ComposerBar.#Label.ContinueScene;
    this.#continueButton.addEventListener(ComposerBar.#Event.Click, async () => {
      if (this.#isInputBlocked()) {
        return;
      }
      this.#collapseMobileTools();
      const includePlayer = !this.#isNpcOnlyFlashback() && this.#includeMeInput.checked === true;
      const trimmedOoc = this.#oocInput.value.trim();
      const oocNudge = trimmedOoc.length > ComposerBar.#Numbers.Zero ? trimmedOoc : null;
      this.setAlert(null);

      if (this.#flashbackOpen) {
        const started = await this.#startFlashbackFromDraft();
        if (!started) {
          return;
        }
      }

      this.#cancelPendingPreview();
      this.#hidePreview();
      this.clearPlayerSuggestions();
      this.clearEventSuggestion();
      void this.#onSend({
        text: ComposerBar.#Label.Empty,
        mode: ComposerBar.#Mode.Normal,
        continueScene: true,
        includePlayer,
        oocNudge,
      });
    });

    const includeMeLabel = this.#documentRef.createElement(ComposerBar.#Tag.Label);
    includeMeLabel.className = ComposerBar.#Class.IncludeMeToggle;
    includeMeLabel.setAttribute(ComposerBar.#Attr.For, ComposerBar.#Id.IncludeMe);

    this.#includeMeInput = this.#documentRef.createElement(ComposerBar.#Tag.Input);
    this.#includeMeInput.id = ComposerBar.#Id.IncludeMe;
    this.#includeMeInput.type = ComposerBar.#ControlType.Checkbox;
    this.#includeMeInput.checked = false;
    this.#includeMeInput.addEventListener(ComposerBar.#Event.Change, () => {
      this.#updateControls();
    });

    const includeMeText = this.#documentRef.createElement(ComposerBar.#Tag.Span);
    includeMeText.textContent = ComposerBar.#Label.IncludeMe;
    includeMeLabel.append(this.#includeMeInput, includeMeText);

    this.#suggestRepliesButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#suggestRepliesButton.id = ComposerBar.#Id.SuggestRepliesButton;
    this.#suggestRepliesButton.type = ComposerBar.#ControlType.Button;
    this.#suggestRepliesButton.className = ComposerBar.#Class.BtnSecondaryCompact;
    this.#suggestRepliesButton.textContent = ComposerBar.#Label.SuggestReplies;
    this.#suggestRepliesButton.setAttribute(ComposerBar.#Attr.AriaControls, ComposerBar.#Id.ReplyOptions);
    this.#suggestRepliesButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
    this.#suggestRepliesButton.addEventListener(ComposerBar.#Event.Click, () => {
      void this.#requestReplySuggestions();
    });

    this.#suggestEventButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#suggestEventButton.id = ComposerBar.#Id.SuggestEventButton;
    this.#suggestEventButton.type = ComposerBar.#ControlType.Button;
    this.#suggestEventButton.className = ComposerBar.#Class.BtnSecondaryCompact;
    this.#suggestEventButton.textContent = ComposerBar.#Label.SuggestEvent;
    this.#suggestEventButton.setAttribute(ComposerBar.#Attr.AriaControls, ComposerBar.#Id.EventSuggestion);
    this.#suggestEventButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
    this.#suggestEventButton.addEventListener(ComposerBar.#Event.Click, () => {
      void this.#requestEventSuggestion();
    });

    this.#discussButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#discussButton.id = ComposerBar.#Id.DiscussButton;
    this.#discussButton.type = ComposerBar.#ControlType.Button;
    this.#discussButton.className = ComposerBar.#Class.BtnSecondaryCompact;
    this.#discussButton.textContent = ComposerBar.#Label.Discuss;
    this.#discussButton.setAttribute(ComposerBar.#Attr.AriaControls, ComposerBar.#Id.DiscussPanel);
    this.#discussButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
    this.#discussButton.addEventListener(ComposerBar.#Event.Click, () => {
      if (this.#isInputBlocked() || this.#isNpcOnlyFlashback() || this.#onDiscuss === null) {
        return;
      }
      this.#collapseMobileTools();
      if (!this.#discussOpen) {
        this.clearReplySuggestions();
        this.clearEventSuggestion();
        this.#discussOpen = true;
        this.#updateControls();
      }
      this.#focusElement(this.#discussInput);
    });

    this.#remindButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#remindButton.id = ComposerBar.#Id.RemindButton;
    this.#remindButton.type = ComposerBar.#ControlType.Button;
    this.#remindButton.className = ComposerBar.#Class.RemindButton;
    this.#remindButton.textContent = ComposerBar.#Label.Remind;
    this.#remindButton.addEventListener(ComposerBar.#Event.Click, () => {
      if (this.#isInputBlocked() || this.#onOpenReminder === null) {
        return;
      }
      this.#collapseMobileTools();
      this.#onOpenReminder();
    });

    this.#flashbackToggleButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#flashbackToggleButton.id = ComposerBar.#Id.FlashbackToggle;
    this.#flashbackToggleButton.type = ComposerBar.#ControlType.Button;
    this.#flashbackToggleButton.className = ComposerBar.#Class.BtnGhostCompact;
    this.#flashbackToggleButton.textContent = ComposerBar.#Label.FlashbackToggle;
    this.#flashbackToggleButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
    this.#flashbackToggleButton.setAttribute(ComposerBar.#Attr.AriaControls, ComposerBar.#Id.FlashbackPanel);
    this.#flashbackToggleButton.addEventListener(ComposerBar.#Event.Click, () => {
      if (
        this.#isInputBlocked() ||
        this.#flashbackContext.inFlashback ||
        this.#onStartFlashback === null
      ) {
        return;
      }
      this.#collapseMobileTools();
      if (this.#flashbackOpen) {
        this.#flashbackOpen = false;
        this.#flashbackError = ComposerBar.#Label.Empty;
        this.#flashbackLocationInvalid = false;
        this.clearPreview();
        this.clearPlayerSuggestions();
      } else {
        this.#resetFlashbackDraft();
        this.#flashbackOpen = true;
        this.clearEventSuggestion();
        this.clearPreview();
        this.clearPlayerSuggestions();
      }
      this.#renderFlashbackPanel();
      this.#updateControls();
    });

    metaRow.append(
      this.#oocToggleButton,
      this.#flashbackToggleButton,
      this.#previewButton,
      this.#continueButton,
      includeMeLabel,
      this.#suggestRepliesButton,
      this.#suggestEventButton,
      this.#discussButton,
      this.#remindButton,
    );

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
    this.#oocInput.addEventListener(ComposerBar.#Event.Input, () => {
      this.#updateControls();
    });

    this.#oocWrapper.append(oocLabel, this.#oocInput);

    this.#flashbackPanelEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#flashbackPanelEl.id = ComposerBar.#Id.FlashbackPanel;
    this.#flashbackPanelEl.className = `${ComposerBar.#Class.FlashbackPanel} ${ComposerBar.#Class.IsHidden}`;

    this.#replyOptionsEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#replyOptionsEl.id = ComposerBar.#Id.ReplyOptions;
    this.#replyOptionsEl.className = `${ComposerBar.#Class.ReplyOptionsTray} ${ComposerBar.#Class.IsHidden}`;
    this.#replyOptionsEl.setAttribute(ComposerBar.#Attr.Role, ComposerBar.#Attr.Group);
    this.#replyOptionsEl.setAttribute(ComposerBar.#Attr.AriaLabel, ComposerBar.#Label.ReplyOptionsHeading);

    this.#eventSuggestionEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#eventSuggestionEl.id = ComposerBar.#Id.EventSuggestion;
    this.#eventSuggestionEl.className = `${ComposerBar.#Class.ReplyOptionsTray} ${ComposerBar.#Class.IsHidden}`;
    this.#eventSuggestionEl.setAttribute(ComposerBar.#Attr.Role, ComposerBar.#Attr.Group);
    this.#eventSuggestionEl.setAttribute(ComposerBar.#Attr.AriaLabel, ComposerBar.#Label.EventSuggestionHeading);

    this.#discussPanelEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#discussPanelEl.id = ComposerBar.#Id.DiscussPanel;
    this.#discussPanelEl.className = `${ComposerBar.#Class.ReplyOptionsTray} ${ComposerBar.#Class.IsHidden}`;
    this.#discussPanelEl.setAttribute(ComposerBar.#Attr.Role, ComposerBar.#Attr.Group);
    this.#discussPanelEl.setAttribute(ComposerBar.#Attr.AriaLabel, ComposerBar.#Label.Discuss);

    const discussHeaderEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    discussHeaderEl.className = ComposerBar.#Class.ReplyOptionsHeader;

    const discussTitleEl = this.#documentRef.createElement(ComposerBar.#Tag.Span);
    discussTitleEl.className = ComposerBar.#Class.ReplyOptionsTitle;
    discussTitleEl.textContent = ComposerBar.#Label.Discuss;

    const discussHeaderActions = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    discussHeaderActions.className = ComposerBar.#Class.ReplyOptionsActions;

    this.#discussDismissButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#discussDismissButton.id = ComposerBar.#Id.DiscussDismissButton;
    this.#discussDismissButton.type = ComposerBar.#ControlType.Button;
    this.#discussDismissButton.className = ComposerBar.#Class.BtnGhostCompact;
    this.#discussDismissButton.textContent = ComposerBar.#Label.Dismiss;
    this.#discussDismissButton.addEventListener(ComposerBar.#Event.Click, () => {
      if (this.#flashbackSubmitting) {
        return;
      }
      this.clearDiscussion();
      this.#focusTriggerOrTools(this.#discussButton);
    });

    discussHeaderActions.append(this.#discussDismissButton);
    discussHeaderEl.append(discussTitleEl, discussHeaderActions);

    this.#discussListEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#discussListEl.className = ComposerBar.#Class.DiscussList;

    const discussInputRow = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    discussInputRow.className = ComposerBar.#Class.DiscussInputRow;

    const discussInputLabel = this.#documentRef.createElement(ComposerBar.#Tag.Label);
    discussInputLabel.className = ComposerBar.#Class.SrOnly;
    discussInputLabel.setAttribute(ComposerBar.#Attr.For, ComposerBar.#Id.DiscussInput);
    discussInputLabel.textContent = ComposerBar.#Label.DiscussPlaceholder;

    const discussBuilt = AutoGrowTextarea.build(this.#documentRef, {
      id: ComposerBar.#Id.DiscussInput,
      placeholder: ComposerBar.#Label.DiscussPlaceholder,
      wrapperClassName: ComposerBar.#Class.DiscussInputWrap,
      textareaClassName: ComposerBar.#Class.DiscussInputField,
    });
    this.#discussInputWrap = discussBuilt.wrapper;
    this.#discussInput = discussBuilt.textarea;
    this.#discussInput.addEventListener(ComposerBar.#Event.Input, () => {
      this.#updateControls();
    });
    this.#discussInput.addEventListener(ComposerBar.#Event.Keydown, (event) => {
      if (event.key === ComposerBar.#Key.Enter && !event.shiftKey) {
        event.preventDefault();
        void this.#requestDiscussion(false);
      }
    });

    const discussActions = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    discussActions.className = ComposerBar.#Class.DiscussActions;

    this.#discussMoveButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#discussMoveButton.id = ComposerBar.#Id.DiscussMoveButton;
    this.#discussMoveButton.type = ComposerBar.#ControlType.Button;
    this.#discussMoveButton.className = ComposerBar.#Class.BtnSecondaryCompact;
    this.#discussMoveButton.textContent = ComposerBar.#Label.DiscussMoveAlong;
    this.#discussMoveButton.addEventListener(ComposerBar.#Event.Click, () => {
      void this.#requestDiscussion(true);
    });

    this.#discussAskButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#discussAskButton.id = ComposerBar.#Id.DiscussAskButton;
    this.#discussAskButton.type = ComposerBar.#ControlType.Button;
    this.#discussAskButton.className = ComposerBar.#Class.BtnPrimaryCompact;
    this.#discussAskButton.textContent = ComposerBar.#Label.DiscussAsk;
    this.#discussAskButton.addEventListener(ComposerBar.#Event.Click, () => {
      void this.#requestDiscussion(false);
    });

    discussActions.append(this.#discussMoveButton, this.#discussAskButton);
    discussInputRow.append(discussInputLabel, this.#discussInputWrap, discussActions);
    this.#discussPanelEl.append(discussHeaderEl, this.#discussListEl, discussInputRow);

    this.#suggestionsEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#suggestionsEl.id = ComposerBar.#Id.Suggestions;
    this.#suggestionsEl.className = `${ComposerBar.#Class.Suggestions} ${ComposerBar.#Class.IsHidden}`;
    this.#suggestionsEl.setAttribute(ComposerBar.#Attr.Role, ComposerBar.#Attr.Group);
    this.#suggestionsEl.setAttribute(ComposerBar.#Attr.AriaLabel, ComposerBar.#Label.SuggestionsGroup);

    this.#flashbackCueEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#flashbackCueEl.id = ComposerBar.#Id.FlashbackCue;
    this.#flashbackCueEl.className = `${ComposerBar.#Class.FlashbackCue} ${ComposerBar.#Class.IsHidden}`;
    this.#flashbackCueEl.setAttribute(ComposerBar.#Attr.Role, ComposerBar.#Attr.Status);

    const controlsRow = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    controlsRow.className = ComposerBar.#Class.ControlsRow;

    const textareaLabel = this.#documentRef.createElement(ComposerBar.#Tag.Label);
    textareaLabel.className = ComposerBar.#Class.SrOnly;
    textareaLabel.setAttribute(ComposerBar.#Attr.For, ComposerBar.#Id.TextInput);
    textareaLabel.textContent = ComposerBar.#Label.Message;

    const textareaBuilt = AutoGrowTextarea.build(this.#documentRef, {
      id: ComposerBar.#Id.TextInput,
      placeholder: ComposerBar.#Placeholder.Message,
      rows: ComposerBar.#Numbers.TextareaRows,
      wrapperClassName: ComposerBar.#Class.TextareaWrap,
      textareaClassName: ComposerBar.#Class.Textarea,
    });
    this.#textareaWrap = textareaBuilt.wrapper;
    this.#textarea = textareaBuilt.textarea;
    this.#textarea.addEventListener(ComposerBar.#Event.Input, () => {
      this.#syncSuggestions();
      this.clearPreview();
      this.#updateControls();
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
        if (!this.#isInputBlocked()) {
          void this.#submitTurn(ComposerBar.#Mode.Normal);
        }
      }
    });

    const buttonRow = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    buttonRow.className = ComposerBar.#Class.ButtonRow;

    this.#toolsToggleButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#toolsToggleButton.id = ComposerBar.#Id.ToolsButton;
    this.#toolsToggleButton.type = ComposerBar.#ControlType.Button;
    this.#toolsToggleButton.className = ComposerBar.#Class.ToolsButton;
    this.#toolsToggleButton.setAttribute(ComposerBar.#Attr.AriaControls, ComposerBar.#Id.MetaRow);
    this.#toolsToggleButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
    this.#toolsToggleButton.setAttribute(ComposerBar.#Attr.AriaLabel, ComposerBar.#Label.Tools);

    this.#toolsBadgeEl = this.#documentRef.createElement(ComposerBar.#Tag.Span);
    this.#toolsBadgeEl.id = ComposerBar.#Id.ToolsBadge;
    this.#toolsBadgeEl.className = ComposerBar.#Class.ToolsBadgeHidden;
    this.#toolsBadgeEl.setAttribute(ComposerBar.#Attr.AriaHidden, ComposerBar.#Attr.True);

    this.#toolsToggleButton.append(
      this.#documentRef.createTextNode(ComposerBar.#Label.Tools),
      this.#toolsBadgeEl,
    );
    this.#toolsToggleButton.addEventListener(ComposerBar.#Event.Click, () => {
      if (this.#isInputBlocked()) {
        return;
      }
      this.setMobileToolsOpen(!this.#mobileToolsOpen);
      if (this.#onMobileToolsOpenChange !== null) {
        this.#onMobileToolsOpenChange(this.#mobileToolsOpen);
      }
    });

    this.#encounterButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    this.#encounterButton.type = ComposerBar.#ControlType.Button;
    this.#encounterButton.className = ComposerBar.#Class.BtnSecondary;
    this.#encounterButton.textContent = ComposerBar.#Label.Encounter;
    this.#encounterButton.addEventListener(ComposerBar.#Event.Click, () => {
      if (!this.#isInputBlocked() && !this.#isFlashbackModeActive()) {
        void this.#submitTurn(ComposerBar.#Mode.Encounter);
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
      if (this.#campaignActive && !this.#flashbackBusy && !this.#flashbackSubmitting) {
        void this.#submitTurn(ComposerBar.#Mode.Normal);
      }
    });

    buttonRow.append(this.#toolsToggleButton, this.#encounterButton, this.#sendButton);
    controlsRow.append(textareaLabel, this.#textareaWrap, buttonRow);

    this.#previewEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    this.#previewEl.id = ComposerBar.#Id.Preview;
    this.#previewEl.className = `${ComposerBar.#Class.Preview} ${ComposerBar.#Class.IsHidden}`;
    this.#previewEl.setAttribute(ComposerBar.#Attr.AriaLive, ComposerBar.#Attr.Polite);

    const scrollBody = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    scrollBody.className = ComposerBar.#Class.ScrollBody;
    scrollBody.append(
      this.#phaseBanner,
      this.#alertBox,
      metaRow,
      this.#oocWrapper,
      this.#flashbackPanelEl,
      this.#replyOptionsEl,
      this.#eventSuggestionEl,
      this.#discussPanelEl,
      this.#flashbackCueEl,
      controlsRow,
      this.#previewEl,
    );

    this.#container.replaceChildren(
      this.#suggestionsEl,
      scrollBody,
    );

    this.#renderFlashbackCue();
    this.#renderFlashbackPanel();
    this.#updateControls();
  }

  /**
   * @param {boolean} hasHistory
   * @returns {void}
   */
  setReminderHasHistory(hasHistory) {
    const nextHasHistory = Boolean(hasHistory);
    if (nextHasHistory === this.#reminderHasHistory) {
      return;
    }
    this.#reminderHasHistory = nextHasHistory;
    this.#updateControls();
  }

  /**
   * @param {boolean} active
   * @returns {void}
   */
  setCampaignActive(active) {
    this.#campaignActive = Boolean(active);
    if (!this.#campaignActive) {
      this.#mobileToolsOpen = false;
      this.#reminderHasHistory = false;
      this.#flashbackCampaignEpoch += ComposerBar.#Numbers.One;
      this.#preservingFlashbackSendPreview = false;
      this.#flashbackOpen = false;
      this.#flashbackSubmitting = false;
      this.#flashbackError = ComposerBar.#Label.Empty;
      this.#flashbackLocationInvalid = false;
      this.clearPreview();
      this.clearPlayerSuggestions();
      this.clearEventSuggestion();
      this.resetContinueOptions();
      this.#renderFlashbackCue();
      this.#renderFlashbackPanel();
    }
    this.#updateControls();
  }

  /**
   * @param {{campaign?: object | null, characters?: Array<object>, activeEncounterNpcs?: Array<object>}} [context]
   * @returns {void}
   */
  setFlashbackContext(context = {}) {
    const safeContext = context !== null && typeof context === 'object' ? context : {};
    const campaign = safeContext.campaign !== null && typeof safeContext.campaign === 'object'
      ? safeContext.campaign
      : null;
    const rawCharacters = Array.isArray(safeContext.characters) ? safeContext.characters : [];
    const rawNpcs = Array.isArray(safeContext.activeEncounterNpcs) ? safeContext.activeEncounterNpcs : [];
    const nextCampaignId = typeof campaign?.id === 'string' ? campaign.id : null;
    const campaignChanged = nextCampaignId !== this.#flashbackContext.campaignId;
    const wasInFlashback = this.#flashbackContext.inFlashback;
    const sceneState = campaign?.sceneState !== null && typeof campaign?.sceneState === 'object'
      ? campaign.sceneState
      : null;
    const inFlashback = sceneState?.flashback !== null && sceneState?.flashback !== undefined;
    const isSolo = campaign?.campaignType === ComposerBar.#FlashbackMode.SoloCampaignType;

    const allActiveCast = [];
    const activeCastById = new Map();
    for (const character of rawCharacters) {
      if (
        character !== null &&
        typeof character === 'object' &&
        typeof character.id === 'string' &&
        character.archived !== true
      ) {
        allActiveCast.push(character);
        activeCastById.set(character.id, character);
      }
    }

    const playerCharacter = typeof campaign?.playerCharacterId === 'string'
      ? (activeCastById.get(campaign.playerCharacterId) ?? null)
      : null;

    const presentCast = [];
    const seenPresentIds = new Set();
    const presentIdLists = [
      Array.isArray(sceneState?.presentIds) ? sceneState.presentIds : [],
      Array.isArray(sceneState?.remoteIds) ? sceneState.remoteIds : [],
    ];
    for (const idList of presentIdLists) {
      for (const charId of idList) {
        if (typeof charId === 'string' && !seenPresentIds.has(charId) && activeCastById.has(charId)) {
          seenPresentIds.add(charId);
          presentCast.push(activeCastById.get(charId));
        }
      }
    }

    const activeEncounterNpcs = [];
    for (const npc of rawNpcs) {
      if (npc === null || typeof npc !== 'object') {
        continue;
      }
      const isLive = npc.presence === ComposerBar.#FlashbackMode.NpcPresenceActive ||
        npc.presence === ComposerBar.#FlashbackMode.NpcPresenceRemote ||
        (npc.presence === undefined && npc.active === true);
      if (isLive) {
        activeEncounterNpcs.push(npc);
      }
    }

    const playerInFlashback = !inFlashback ||
      playerCharacter === null ||
      seenPresentIds.has(playerCharacter.id);

    this.#flashbackContext = {
      campaignId: nextCampaignId,
      inFlashback,
      isSolo,
      playerCharacter,
      allActiveCast,
      presentCast,
      activeEncounterNpcs,
      playerInFlashback,
      listenerNames: [],
    };
    const defaultPovId = playerCharacter !== null ? playerCharacter.id : (presentCast[ComposerBar.#Numbers.Zero]?.id ?? null);
    this.#flashbackContext.listenerNames = this.#computeListenerNames(defaultPovId);

    const nextFingerprint = JSON.stringify({
      campaignId: nextCampaignId,
      inFlashback,
      isSolo,
      playerId: playerCharacter?.id ?? null,
      playerName: playerCharacter?.name ?? ComposerBar.#Label.Empty,
      playerInFlashback,
      allActiveCast: allActiveCast.map((entry) => [entry.id, entry.name ?? ComposerBar.#Label.Empty]),
      presentCast: presentCast.map((entry) => [entry.id, entry.name ?? ComposerBar.#Label.Empty]),
      activeEncounterNpcs: activeEncounterNpcs.map((npc) => [
        npc.handle ?? ComposerBar.#Label.Empty,
        npc.name ?? ComposerBar.#Label.Empty,
      ]),
    });
    const fingerprintUnchanged = nextFingerprint === this.#flashbackContextFingerprint;
    this.#flashbackContextFingerprint = nextFingerprint;

    if (campaignChanged) {
      this.#mobileToolsOpen = false;
      this.#flashbackCampaignEpoch += ComposerBar.#Numbers.One;
      this.#preservingFlashbackSendPreview = false;
    }

    if (campaignChanged || inFlashback !== wasInFlashback) {
      if (!this.#preservingFlashbackSendPreview || campaignChanged || !inFlashback) {
        this.clearPreview();
      }
      this.clearPlayerSuggestions();
    }

    if (campaignChanged || inFlashback) {
      this.clearEventSuggestion();
      this.#flashbackOpen = false;
      this.#flashbackSubmitting = false;
      this.#flashbackError = ComposerBar.#Label.Empty;
      this.#flashbackLocationInvalid = false;
      this.#resetFlashbackDraft();
    } else if (this.#flashbackOpen) {
      let draftChanged = false;
      for (const castId of [...this.#flashbackDraft.castIds]) {
        if (!activeCastById.has(castId)) {
          this.#flashbackDraft.castIds.delete(castId);
          draftChanged = true;
        }
      }
      if (!isSolo) {
        const povChoices = presentCast.length > ComposerBar.#Numbers.Zero ? presentCast : allActiveCast;
        const currentPovValid =
          this.#flashbackDraft.povCharacterId !== null &&
          povChoices.some((entry) => entry.id === this.#flashbackDraft.povCharacterId);
        if (!currentPovValid) {
          const clampedPovId =
            playerCharacter !== null && povChoices.some((entry) => entry.id === playerCharacter.id)
              ? playerCharacter.id
              : (povChoices[ComposerBar.#Numbers.Zero]?.id ?? defaultPovId);
          if (clampedPovId !== this.#flashbackDraft.povCharacterId) {
            this.#flashbackDraft.povCharacterId = clampedPovId;
            draftChanged = true;
          }
        }
      }
      if (draftChanged) {
        this.#bumpFlashbackDraftRevision();
        this.clearPreview();
      }
    }

    this.#enforceNpcOnlyFlashbackGuards();

    this.#renderFlashbackCue();
    if (!(this.#flashbackOpen && !campaignChanged && !inFlashback && fingerprintUnchanged)) {
      this.#renderFlashbackPanel();
    }
    this.#updateControls();
  }

  /**
   * @param {boolean} busy
   * @returns {void}
   */
  setFlashbackBusy(busy) {
    const nextBusy = Boolean(busy);
    if (nextBusy === this.#flashbackBusy) {
      return;
    }
    this.#flashbackBusy = nextBusy;
    this.#updateControls();
  }

  /**
   * @param {boolean} streaming
   * @returns {void}
   */
  setStreaming(streaming) {
    this.#streaming = Boolean(streaming);
    if (this.#streaming) {
      this.#collapseMobileTools();
      const wasFlashbackOpen = this.#flashbackOpen;
      this.#flashbackOpen = false;
      this.#renderFlashbackPanel();
      if (wasFlashbackOpen) {
        this.clearPreview();
      } else {
        this.#cancelPendingPreview();
        if (this.#previewEl !== undefined && this.#previewEl.classList.contains(ComposerBar.#Class.IsLoading)) {
          this.#hidePreview();
        }
      }
      this.clearPlayerSuggestions();
      this.clearEventSuggestion();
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
    this.#cancelAlertAutoDismiss();
    if (typeof message !== 'string' || message.trim().length === ComposerBar.#Numbers.Zero) {
      AlertBanner.populate({
        documentRef: this.#documentRef,
        container: this.#alertBox,
        message: null,
        baseClassName: ComposerBar.#Class.InlineAlert,
      });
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
    AlertBanner.populate({
      documentRef: this.#documentRef,
      container: this.#alertBox,
      message,
      baseClassName: ComposerBar.#Class.InlineAlert,
      levelClass,
      isAlertRole: level === ComposerBar.#AlertLevel.Error,
      onDismiss: () => {
        this.setAlert(null);
      },
    });
    if (level === ComposerBar.#AlertLevel.Success) {
      this.#alertAutoDismissCancel = AlertBanner.scheduleAutoDismiss(() => {
        this.#alertAutoDismissCancel = null;
        this.setAlert(null);
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @returns {void}
   */
  destroy() {
    this.#cancelAlertAutoDismiss();
    this.clearPlayerSuggestions();
    this.clearEventSuggestion();
  }

  /**
   * @returns {void}
   */
  #cancelAlertAutoDismiss() {
    if (this.#alertAutoDismissCancel !== null) {
      this.#alertAutoDismissCancel();
      this.#alertAutoDismissCancel = null;
    }
  }

  /**
   * @param {string} text
   * @returns {void}
   */
  setDraftText(text) {
    const nextText = typeof text === 'string' ? text : ComposerBar.#Label.Empty;
    this.#textarea.value = nextText;
    AutoGrowTextarea.sync(this.#textareaWrap, this.#textarea);
    this.#textarea.selectionStart = nextText.length;
    this.#textarea.selectionEnd = nextText.length;
    this.#focusElement(this.#textarea);
    this.#syncSuggestions();
    this.clearPreview();
    this.#updateControls();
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
  clearReplySuggestions() {
    this.#cancelPendingReplySuggestions();
    this.#replyOptionsLoading = false;
    this.#replyOptions = [];
    this.#renderReplyOptions();
    this.#updateControls();
  }

  /**
   * @returns {void}
   */
  clearDiscussion() {
    if (this.#discussAbortController !== null) {
      this.#discussAbortController.abort();
      this.#discussAbortController = null;
    }
    this.#discussSeq += ComposerBar.#Numbers.One;
    this.#discussLoading = false;
    this.#discussSource = null;
    this.#discussExchanges = [];
    this.#discussOpen = false;
    if (this.#discussInput !== undefined) {
      this.#discussInput.value = ComposerBar.#Label.Empty;
      AutoGrowTextarea.sync(this.#discussInputWrap, this.#discussInput);
    }
    this.#renderDiscussList();
    this.#updateControls();
  }

  /**
   * @returns {void}
   */
  clearPlayerSuggestions() {
    this.clearReplySuggestions();
    this.clearDiscussion();
  }

  /**
   * @returns {void}
   */
  clearEventSuggestion() {
    this.#cancelPendingEventSuggestion();
    this.#eventSuggestionLoading = false;
    this.#eventSuggestion = null;
    this.#eventExcludeIds = [];
    this.#renderEventSuggestion();
    this.#updateControls();
  }

  /**
   * @param {boolean} open
   * @returns {void}
   */
  setMobileToolsOpen(open) {
    this.#mobileToolsOpen = Boolean(open);
    if (this.#container !== null && this.#container.classList !== undefined) {
      if (this.#mobileToolsOpen) {
        this.#container.classList.add(ComposerBar.#Class.MobileToolsOpen);
      } else {
        this.#container.classList.remove(ComposerBar.#Class.MobileToolsOpen);
      }
    }
    if (this.#toolsToggleButton !== undefined) {
      this.#toolsToggleButton.setAttribute(
        ComposerBar.#Attr.AriaExpanded,
        this.#mobileToolsOpen ? ComposerBar.#Attr.True : ComposerBar.#Attr.False,
      );
    }
  }

  /**
   * @returns {void}
   */
  #collapseMobileTools() {
    if (!this.#mobileToolsOpen) {
      return;
    }
    this.setMobileToolsOpen(false);
    if (this.#onMobileToolsOpenChange !== null) {
      this.#onMobileToolsOpenChange(false);
    }
  }

  /**
   * @param {HTMLElement | undefined} triggerButton
   * @returns {void}
   */
  #focusTriggerOrTools(triggerButton) {
    const isTriggerHidden =
      triggerButton === undefined ||
      triggerButton === null ||
      triggerButton.offsetParent === null;
    const focusTarget =
      isTriggerHidden &&
      this.#toolsToggleButton !== undefined &&
      !this.#toolsToggleButton.disabled
        ? this.#toolsToggleButton
        : triggerButton;
    this.#focusElement(focusTarget);
  }

  /**
   * @param {HTMLElement | null | undefined} element
   * @returns {void}
   */
  #focusElement(element) {
    if (
      element !== undefined &&
      element !== null &&
      typeof element.focus === ComposerBar.#OptionValidation.FunctionType
    ) {
      element.focus(ComposerBar.#FocusOptions);
    }
  }

  /**
   * @returns {void}
   */
  resetContinueOptions() {
    if (this.#includeMeInput !== undefined) {
      this.#includeMeInput.checked = false;
    }
    this.#updateControls();
  }

  /**
   * @returns {void}
   */
  clearOocNudge() {
    if (this.#oocInput !== undefined) {
      this.#oocInput.value = ComposerBar.#Label.Empty;
    }
    this.#updateControls();
  }

  /**
   * @returns {void}
   */
  clearDraft() {
    this.#textarea.value = ComposerBar.#Label.Empty;
    AutoGrowTextarea.sync(this.#textareaWrap, this.#textarea);
    this.#textarea.selectionStart = ComposerBar.#Numbers.Zero;
    this.#textarea.selectionEnd = ComposerBar.#Numbers.Zero;
    this.#oocInput.value = ComposerBar.#Label.Empty;
    this.clearPreview();
    this.clearPlayerSuggestions();
    this.clearEventSuggestion();
    this.#syncSuggestions();
    this.#updateControls();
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
    const trigger =
      !this.#isInputBlocked() &&
      this.#suggestions.length > ComposerBar.#Numbers.Zero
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

    const inputDisabled = this.#isInputBlocked();
    const buttons = [];
    for (const entry of matchedEntries) {
      const chipButton = this.#documentRef.createElement(ComposerBar.#Tag.Button);
      chipButton.type = ComposerBar.#ControlType.Button;
      chipButton.className = ComposerBar.#Class.SuggestionChip;
      chipButton.textContent = entry.label;
      chipButton.setAttribute(ComposerBar.#Attr.DataPrefix, entry.prefix);
      chipButton.disabled = inputDisabled;
      chipButton.addEventListener(ComposerBar.#Event.Click, () => {
        if (this.#isInputBlocked()) {
          return;
        }
        const activeTrigger = this.#findActiveAtTrigger();
        if (activeTrigger === null) {
          return;
        }
        const value = this.#textarea.value;
        const nextValue = `${value.slice(ComposerBar.#Numbers.Zero, activeTrigger.atIndex)}${entry.prefix}${value.slice(activeTrigger.replaceEnd)}`;
        this.#textarea.value = nextValue;
        AutoGrowTextarea.sync(this.#textareaWrap, this.#textarea);
        const caretAfter = activeTrigger.atIndex + entry.prefix.length;
        this.#textarea.selectionStart = caretAfter;
        this.#textarea.selectionEnd = caretAfter;
        this.#focusElement(this.#textarea);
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
    this.#previewVisible = false;
    if (this.#previewEl !== undefined) {
      this.#previewEl.replaceChildren();
      this.#previewEl.className = `${ComposerBar.#Class.Preview} ${ComposerBar.#Class.IsHidden}`;
    }
    if (this.#previewButton !== undefined) {
      this.#previewButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
    }
    this.#updateControls();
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
  #cancelPendingReplySuggestions() {
    if (this.#replyOptionsAbortController !== null) {
      this.#replyOptionsAbortController.abort();
      this.#replyOptionsAbortController = null;
    }
    this.#replyOptionsSeq += ComposerBar.#Numbers.One;
  }

  /**
   * @returns {void}
   */
  #cancelPendingEventSuggestion() {
    if (this.#eventSuggestionAbortController !== null) {
      this.#eventSuggestionAbortController.abort();
      this.#eventSuggestionAbortController = null;
    }
    this.#eventSuggestionRequestSeq += ComposerBar.#Numbers.One;
  }

  /**
   * @returns {boolean}
   */
  #isInputBlocked() {
    return !this.#campaignActive || this.#streaming || this.#flashbackBusy || this.#flashbackSubmitting;
  }

  /**
   * @returns {{flashbackOpen: boolean, epoch: number, draftRevision: number, flashbackDraft: object | null}}
   */
  #capturePlayerMuseContext() {
    const flashbackOpen = this.#flashbackOpen;
    return {
      flashbackOpen,
      epoch: this.#flashbackCampaignEpoch,
      draftRevision: this.#flashbackDraftRevision,
      flashbackDraft: flashbackOpen ? this.#buildFlashbackDraftPayload() : null,
    };
  }

  /**
   * @param {{flashbackOpen: boolean, epoch: number, draftRevision: number}} snapshot
   * @returns {boolean}
   */
  #isPlayerMuseContextStale(snapshot) {
    return (
      !this.#campaignActive ||
      this.#streaming ||
      this.#flashbackCampaignEpoch !== snapshot.epoch ||
      this.#flashbackOpen !== snapshot.flashbackOpen ||
      (snapshot.flashbackOpen && this.#flashbackDraftRevision !== snapshot.draftRevision)
    );
  }

  /**
   * @returns {Promise<void>}
   */
  async #requestReplySuggestions() {
    if (
      this.#isInputBlocked() ||
      this.#replyOptionsLoading ||
      this.#isNpcOnlyFlashback() ||
      this.#onSuggestReplies === null
    ) {
      return;
    }
    this.#collapseMobileTools();
    this.clearEventSuggestion();
    this.clearDiscussion();
    this.setAlert(null);
    this.#cancelPendingReplySuggestions();
    const requestSeq = this.#replyOptionsSeq;
    const contextSnapshot = this.#capturePlayerMuseContext();
    const controller = new AbortController();
    this.#replyOptionsAbortController = controller;
    this.#replyOptionsLoading = true;
    this.#updateControls();
    this.#renderReplyOptions();

    try {
      const result = await this.#onSuggestReplies({
        signal: controller.signal,
        flashbackDraft: contextSnapshot.flashbackDraft,
      });
      if (
        requestSeq !== this.#replyOptionsSeq ||
        controller.signal.aborted ||
        this.#isPlayerMuseContextStale(contextSnapshot)
      ) {
        return;
      }
      const rawOptions = Array.isArray(result?.options) ? result.options : [];
      const normalized = [];
      for (const rawOption of rawOptions) {
        if (rawOption === null || typeof rawOption !== ComposerBar.#OptionValidation.ObjectType) {
          continue;
        }
        const trimmedText = typeof rawOption.text === ComposerBar.#OptionValidation.StringType
          ? rawOption.text.trim()
          : ComposerBar.#Label.Empty;
        if (trimmedText.length === ComposerBar.#Numbers.Zero) {
          continue;
        }
        const trimmedLabel = typeof rawOption.label === ComposerBar.#OptionValidation.StringType
          ? rawOption.label.trim()
          : ComposerBar.#Label.Empty;
        normalized.push({
          label: trimmedLabel.length > ComposerBar.#Numbers.Zero
            ? trimmedLabel
            : `${ComposerBar.#Label.ReplyOptionFallbackPrefix}${normalized.length + ComposerBar.#Numbers.One}`,
          text: trimmedText,
        });
        if (normalized.length >= ComposerBar.#Numbers.MaxReplyOptions) {
          break;
        }
      }
      this.#replyOptions = normalized;
      if (normalized.length === ComposerBar.#Numbers.Zero) {
        this.setAlert(ComposerBar.#Error.EmptyReplySuggestions, { level: ComposerBar.#AlertLevel.Warning });
      }
    } catch (suggestError) {
      if (
        requestSeq !== this.#replyOptionsSeq ||
        controller.signal.aborted ||
        this.#isPlayerMuseContextStale(contextSnapshot) ||
        suggestError?.name === ComposerBar.#Error.AbortName
      ) {
        return;
      }
      this.setAlert(ErrorText.of(suggestError), { level: ComposerBar.#AlertLevel.Error });
    } finally {
      if (this.#replyOptionsAbortController === controller) {
        this.#replyOptionsAbortController = null;
      }
      if (requestSeq === this.#replyOptionsSeq) {
        this.#replyOptionsLoading = false;
        this.#updateControls();
        this.#renderReplyOptions();
      }
    }
  }

  /**
   * @param {boolean} useGenericQuestion
   * @returns {Promise<void>}
   */
  async #requestDiscussion(useGenericQuestion) {
    if (
      this.#isInputBlocked() ||
      this.#isNpcOnlyFlashback() ||
      this.#onDiscuss === null ||
      this.#discussLoading
    ) {
      return;
    }
    const trimmedQuestion = useGenericQuestion
      ? ComposerBar.#Label.Empty
      : this.#discussInput.value.trim();
    if (!useGenericQuestion && trimmedQuestion.length === ComposerBar.#Numbers.Zero) {
      return;
    }
    this.setAlert(null);
    this.#discussSeq += ComposerBar.#Numbers.One;
    const requestSeq = this.#discussSeq;
    const contextSnapshot = this.#capturePlayerMuseContext();
    const trimmedDraft = this.#textarea.value.trim();
    const currentDraft = trimmedDraft.length > ComposerBar.#Numbers.Zero ? trimmedDraft : null;
    const exchangesCopy = this.#discussExchanges.map((entry) => ({
      question: entry.question,
      say: entry.say,
      draft: entry.draft,
    }));
    const controller = new AbortController();
    this.#discussAbortController = controller;
    this.#discussLoading = true;
    this.#discussSource = useGenericQuestion
      ? ComposerBar.#DiscussSource.MoveAlong
      : ComposerBar.#DiscussSource.Ask;
    this.#updateControls();

    let succeeded = false;
    try {
      const result = await this.#onDiscuss({
        question: trimmedQuestion,
        exchanges: exchangesCopy,
        currentDraft,
        flashbackDraft: contextSnapshot.flashbackDraft,
        signal: controller.signal,
      });
      if (
        requestSeq !== this.#discussSeq ||
        controller.signal.aborted ||
        this.#isPlayerMuseContextStale(contextSnapshot)
      ) {
        return;
      }
      const trimmedSay =
        result !== null &&
        typeof result === ComposerBar.#OptionValidation.ObjectType &&
        typeof result.say === ComposerBar.#OptionValidation.StringType
          ? result.say.trim()
          : ComposerBar.#Label.Empty;
      if (trimmedSay.length === ComposerBar.#Numbers.Zero) {
        this.setAlert(ComposerBar.#Error.EmptyDiscussion, { level: ComposerBar.#AlertLevel.Warning });
        return;
      }
      const rawDraft =
        typeof result.draft === ComposerBar.#OptionValidation.StringType
          ? result.draft.trim()
          : ComposerBar.#Label.Empty;
      const normalizedDraft = rawDraft.length > ComposerBar.#Numbers.Zero ? rawDraft : null;
      this.#discussExchanges.push({
        question: trimmedQuestion,
        say: trimmedSay,
        draft: normalizedDraft,
      });
      this.#discussInput.value = ComposerBar.#Label.Empty;
      AutoGrowTextarea.sync(this.#discussInputWrap, this.#discussInput);
      succeeded = true;
    } catch (discussError) {
      if (
        requestSeq !== this.#discussSeq ||
        controller.signal.aborted ||
        this.#isPlayerMuseContextStale(contextSnapshot) ||
        discussError?.name === ComposerBar.#Error.AbortName
      ) {
        return;
      }
      this.setAlert(ErrorText.of(discussError), { level: ComposerBar.#AlertLevel.Error });
    } finally {
      if (this.#discussAbortController === controller) {
        this.#discussAbortController = null;
      }
      if (requestSeq === this.#discussSeq) {
        this.#discussLoading = false;
        this.#discussSource = null;
        if (succeeded) {
          this.#renderDiscussList();
          this.#discussListEl.scrollTop = this.#discussListEl.scrollHeight;
        }
        this.#updateControls();
        if (succeeded) {
          this.#focusElement(this.#discussInput);
        }
      }
    }
  }

  /**
   * @returns {void}
   */
  #renderDiscussList() {
    if (this.#documentRef === null || this.#discussListEl === undefined) {
      return;
    }
    this.#discussUseButtons = [];
    if (this.#discussExchanges.length === ComposerBar.#Numbers.Zero) {
      this.#discussListEl.replaceChildren();
      return;
    }

    const useDisabled = this.#isInputBlocked() || this.#discussLoading;
    const exchangeNodes = [];
    for (
      let exchangeIndex = ComposerBar.#Numbers.Zero;
      exchangeIndex < this.#discussExchanges.length;
      exchangeIndex += ComposerBar.#Numbers.One
    ) {
      const exchange = this.#discussExchanges[exchangeIndex];
      const exchangeEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
      exchangeEl.className = ComposerBar.#Class.DiscussExchange;

      const playerSpeaker = this.#documentRef.createElement(ComposerBar.#Tag.Div);
      playerSpeaker.className = ComposerBar.#Class.DiscussSpeaker;
      playerSpeaker.textContent = ComposerBar.#Label.DiscussYou;

      const playerText = this.#documentRef.createElement(ComposerBar.#Tag.Paragraph);
      playerText.className = ComposerBar.#Class.DiscussText;
      playerText.textContent =
        exchange.question.length > ComposerBar.#Numbers.Zero
          ? exchange.question
          : ComposerBar.#Label.DiscussMoveAlong;

      const museSpeaker = this.#documentRef.createElement(ComposerBar.#Tag.Div);
      museSpeaker.className = ComposerBar.#Class.DiscussSpeaker;
      museSpeaker.textContent = ComposerBar.#Label.DiscussMuse;

      const museText = this.#documentRef.createElement(ComposerBar.#Tag.Paragraph);
      museText.className = ComposerBar.#Class.DiscussText;
      BeatTextFormatter.renderRichInto(museText, exchange.say, this.#documentRef);

      exchangeEl.append(playerSpeaker, playerText, museSpeaker, museText);

      if (exchange.draft !== null) {
        const cardEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        cardEl.className = ComposerBar.#Class.ReplyOptionCard;

        const draftTextEl = this.#documentRef.createElement(ComposerBar.#Tag.Paragraph);
        draftTextEl.className = ComposerBar.#Class.ReplyOptionText;
        BeatTextFormatter.renderRichInto(draftTextEl, exchange.draft, this.#documentRef);

        const footerEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        footerEl.className = ComposerBar.#Class.ReplyOptionFooter;

        const useBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
        useBtn.id = `${ComposerBar.#Id.DiscussUsePrefix}${exchangeIndex}`;
        useBtn.type = ComposerBar.#ControlType.Button;
        useBtn.className = ComposerBar.#Class.BtnPrimaryCompact;
        useBtn.textContent = ComposerBar.#Label.Use;
        useBtn.disabled = useDisabled;
        useBtn.addEventListener(ComposerBar.#Event.Click, () => {
          if (this.#isInputBlocked() || this.#discussLoading) {
            return;
          }
          this.setDraftText(exchange.draft);
        });

        this.#discussUseButtons.push(useBtn);
        footerEl.append(useBtn);
        cardEl.append(draftTextEl, footerEl);
        exchangeEl.append(cardEl);
      }

      exchangeNodes.push(exchangeEl);
    }

    this.#discussListEl.replaceChildren(...exchangeNodes);
  }

  /**
   * @returns {void}
   */
  #renderReplyOptions() {
    if (this.#documentRef === null || this.#replyOptionsEl === undefined) {
      return;
    }
    if (this.#replyOptions.length === ComposerBar.#Numbers.Zero) {
      if (this.#replyOptionsLoading) {
        const loadingHeader = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        loadingHeader.className = ComposerBar.#Class.ReplyOptionsHeader;

        const loadingTitle = this.#documentRef.createElement(ComposerBar.#Tag.Span);
        loadingTitle.className = ComposerBar.#Class.ReplyOptionsTitle;
        loadingTitle.textContent = ComposerBar.#Label.ReplyOptionsHeading;

        const loadingActions = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        loadingActions.className = ComposerBar.#Class.ReplyOptionsActions;

        const loadingDismissBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
        loadingDismissBtn.id = ComposerBar.#Id.ReplyOptionsDismiss;
        loadingDismissBtn.type = ComposerBar.#ControlType.Button;
        loadingDismissBtn.className = ComposerBar.#Class.BtnGhostCompact;
        loadingDismissBtn.textContent = ComposerBar.#Label.Dismiss;
        loadingDismissBtn.disabled = this.#flashbackSubmitting;
        loadingDismissBtn.addEventListener(ComposerBar.#Event.Click, () => {
          if (this.#flashbackSubmitting) {
            return;
          }
          this.clearReplySuggestions();
          this.#focusTriggerOrTools(this.#suggestRepliesButton);
        });

        loadingActions.append(loadingDismissBtn);
        loadingHeader.append(loadingTitle, loadingActions);

        const loadingStatus = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        loadingStatus.className = ComposerBar.#Class.PreviewStatus;
        loadingStatus.textContent = ComposerBar.#Label.SuggestRepliesBusy;

        this.#replyOptionsEl.replaceChildren(loadingHeader, loadingStatus);
        this.#replyOptionsEl.className = ComposerBar.#Class.ReplyOptionsTrayLoading;
        if (this.#suggestRepliesButton !== undefined) {
          this.#suggestRepliesButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.True);
        }
        return;
      }
      this.#replyOptionsEl.replaceChildren();
      this.#replyOptionsEl.className = `${ComposerBar.#Class.ReplyOptionsTray} ${ComposerBar.#Class.IsHidden}`;
      if (this.#suggestRepliesButton !== undefined) {
        this.#suggestRepliesButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
      }
      return;
    }

    const inputDisabled = this.#isInputBlocked();
    const headerEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    headerEl.className = ComposerBar.#Class.ReplyOptionsHeader;

    const titleEl = this.#documentRef.createElement(ComposerBar.#Tag.Span);
    titleEl.className = ComposerBar.#Class.ReplyOptionsTitle;
    titleEl.textContent = ComposerBar.#Label.ReplyOptionsHeading;

    const actionsEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    actionsEl.className = ComposerBar.#Class.ReplyOptionsActions;

    const refreshBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    refreshBtn.id = ComposerBar.#Id.ReplyOptionsRefresh;
    refreshBtn.type = ComposerBar.#ControlType.Button;
    refreshBtn.className = this.#replyOptionsLoading
      ? ComposerBar.#Class.BtnSecondaryCompactLoading
      : ComposerBar.#Class.BtnGhostCompact;
    refreshBtn.textContent = this.#replyOptionsLoading
      ? ComposerBar.#Label.SuggestRepliesBusy
      : ComposerBar.#Label.Refresh;
    refreshBtn.disabled = inputDisabled || this.#replyOptionsLoading || this.#onSuggestReplies === null;
    refreshBtn.addEventListener(ComposerBar.#Event.Click, () => {
      if (this.#flashbackSubmitting) {
        return;
      }
      void this.#requestReplySuggestions();
    });

    const dismissBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    dismissBtn.id = ComposerBar.#Id.ReplyOptionsDismiss;
    dismissBtn.type = ComposerBar.#ControlType.Button;
    dismissBtn.className = ComposerBar.#Class.BtnGhostCompact;
    dismissBtn.textContent = ComposerBar.#Label.Dismiss;
    dismissBtn.disabled = this.#flashbackSubmitting;
    dismissBtn.addEventListener(ComposerBar.#Event.Click, () => {
      if (this.#flashbackSubmitting) {
        return;
      }
      this.clearReplySuggestions();
      this.#focusTriggerOrTools(this.#suggestRepliesButton);
    });

    actionsEl.append(refreshBtn, dismissBtn);
    headerEl.append(titleEl, actionsEl);

    const listEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    listEl.className = ComposerBar.#Class.ReplyOptionsList;

    for (let optionIndex = ComposerBar.#Numbers.Zero; optionIndex < this.#replyOptions.length; optionIndex += ComposerBar.#Numbers.One) {
      const option = this.#replyOptions[optionIndex];
      const cardEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
      cardEl.className = ComposerBar.#Class.ReplyOptionCard;

      const labelEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
      labelEl.className = ComposerBar.#Class.ReplyOptionLabel;
      labelEl.textContent = option.label;

      const textEl = this.#documentRef.createElement(ComposerBar.#Tag.Paragraph);
      textEl.className = ComposerBar.#Class.ReplyOptionText;
      textEl.textContent = option.text;

      const footerEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
      footerEl.className = ComposerBar.#Class.ReplyOptionFooter;

      const useBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
      useBtn.id = `${ComposerBar.#Id.ReplyOptionUsePrefix}${optionIndex}`;
      useBtn.type = ComposerBar.#ControlType.Button;
      useBtn.className = ComposerBar.#Class.BtnPrimaryCompact;
      useBtn.textContent = ComposerBar.#Label.Use;
      useBtn.disabled = inputDisabled;
      useBtn.addEventListener(ComposerBar.#Event.Click, () => {
        if (this.#isInputBlocked()) {
          return;
        }
        this.clearReplySuggestions();
        this.setDraftText(option.text);
      });

      footerEl.append(useBtn);
      cardEl.append(labelEl, textEl, footerEl);
      listEl.append(cardEl);
    }

    this.#replyOptionsEl.replaceChildren(headerEl, listEl);
    this.#replyOptionsEl.className = ComposerBar.#Class.ReplyOptionsTray;
    if (this.#suggestRepliesButton !== undefined) {
      this.#suggestRepliesButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.True);
    }
  }

  /**
   * @param {{excludeId?: string | null}} [options]
   * @returns {Promise<void>}
   */
  async #requestEventSuggestion(options = {}) {
    if (
      this.#isInputBlocked() ||
      this.#isFlashbackModeActive() ||
      this.#eventSuggestionLoading ||
      this.#onSuggestEvent === null
    ) {
      return;
    }
    this.#collapseMobileTools();
    this.clearPlayerSuggestions();
    this.setAlert(null);
    const normalizedExcludeId =
      typeof options.excludeId === 'string' && options.excludeId.length > ComposerBar.#Numbers.Zero
        ? options.excludeId
        : null;
    if (normalizedExcludeId === null) {
      this.#eventExcludeIds = [];
    } else if (!this.#eventExcludeIds.includes(normalizedExcludeId)) {
      this.#eventExcludeIds.push(normalizedExcludeId);
    }
    this.#cancelPendingEventSuggestion();
    const requestSeq = this.#eventSuggestionRequestSeq;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    this.#eventSuggestionAbortController = controller;
    this.#eventSuggestionLoading = true;
    this.#updateControls();
    this.#renderEventSuggestion();

    try {
      const result = await this.#onSuggestEvent([...this.#eventExcludeIds], { signal: controller?.signal });
      if (
        requestSeq !== this.#eventSuggestionRequestSeq ||
        controller?.signal.aborted === true ||
        !this.#campaignActive ||
        this.#streaming
      ) {
        return;
      }
      const suggestionText =
        result !== null && typeof result === 'object' && typeof result.text === 'string'
          ? result.text.trim()
          : ComposerBar.#Label.Empty;
      if (suggestionText.length === ComposerBar.#Numbers.Zero) {
        this.#eventSuggestion = null;
        this.setAlert(
          normalizedExcludeId === null
            ? ComposerBar.#Label.EventEmptyInitial
            : ComposerBar.#Label.EventEmptyExhausted,
          { level: ComposerBar.#AlertLevel.Warning },
        );
      } else {
        this.#eventSuggestion = {
          sourceKind: typeof result.sourceKind === 'string' ? result.sourceKind : ComposerBar.#Label.Empty,
          threadId:
            typeof result.threadId === 'string' && result.threadId.length > ComposerBar.#Numbers.Zero
              ? result.threadId
              : null,
          threadTitle: typeof result.threadTitle === 'string' ? result.threadTitle.trim() : ComposerBar.#Label.Empty,
          text: suggestionText,
        };
      }
    } catch (eventError) {
      if (
        requestSeq !== this.#eventSuggestionRequestSeq ||
        controller?.signal.aborted === true ||
        !this.#campaignActive ||
        this.#streaming ||
        eventError?.name === ComposerBar.#Error.AbortName
      ) {
        return;
      }
      this.setAlert(ErrorText.of(eventError), { level: ComposerBar.#AlertLevel.Error });
    } finally {
      if (this.#eventSuggestionAbortController === controller) {
        this.#eventSuggestionAbortController = null;
      }
      if (requestSeq === this.#eventSuggestionRequestSeq) {
        this.#eventSuggestionLoading = false;
        this.#updateControls();
        this.#renderEventSuggestion();
      }
    }
  }

  /**
   * @returns {void}
   */
  #renderEventSuggestion() {
    if (this.#documentRef === null || this.#eventSuggestionEl === undefined) {
      return;
    }
    if (this.#eventSuggestion === null) {
      if (this.#eventSuggestionLoading) {
        const loadingHeader = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        loadingHeader.className = ComposerBar.#Class.ReplyOptionsHeader;

        const loadingTitle = this.#documentRef.createElement(ComposerBar.#Tag.Span);
        loadingTitle.className = ComposerBar.#Class.ReplyOptionsTitle;
        loadingTitle.textContent = ComposerBar.#Label.EventSuggestionHeading;

        const loadingActions = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        loadingActions.className = ComposerBar.#Class.ReplyOptionsActions;

        const loadingDismissBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
        loadingDismissBtn.id = ComposerBar.#Id.EventDismissButton;
        loadingDismissBtn.type = ComposerBar.#ControlType.Button;
        loadingDismissBtn.className = ComposerBar.#Class.BtnGhostCompact;
        loadingDismissBtn.textContent = ComposerBar.#Label.Dismiss;
        loadingDismissBtn.disabled = this.#flashbackSubmitting;
        loadingDismissBtn.addEventListener(ComposerBar.#Event.Click, () => {
          if (this.#flashbackSubmitting) {
            return;
          }
          this.clearEventSuggestion();
          this.#focusTriggerOrTools(this.#suggestEventButton);
        });

        loadingActions.append(loadingDismissBtn);
        loadingHeader.append(loadingTitle, loadingActions);

        const loadingStatus = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        loadingStatus.className = ComposerBar.#Class.PreviewStatus;
        loadingStatus.textContent = ComposerBar.#Label.SuggestEventBusy;

        this.#eventSuggestionEl.replaceChildren(loadingHeader, loadingStatus);
        this.#eventSuggestionEl.className = ComposerBar.#Class.ReplyOptionsTrayLoading;
        if (this.#suggestEventButton !== undefined) {
          this.#suggestEventButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.True);
        }
        return;
      }
      this.#eventSuggestionEl.replaceChildren();
      this.#eventSuggestionEl.className = `${ComposerBar.#Class.ReplyOptionsTray} ${ComposerBar.#Class.IsHidden}`;
      if (this.#suggestEventButton !== undefined) {
        this.#suggestEventButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.False);
      }
      return;
    }

    const suggestion = this.#eventSuggestion;
    const inputDisabled = this.#isInputBlocked();
    const headerEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    headerEl.className = ComposerBar.#Class.ReplyOptionsHeader;

    const titleEl = this.#documentRef.createElement(ComposerBar.#Tag.Span);
    titleEl.className = ComposerBar.#Class.ReplyOptionsTitle;
    titleEl.textContent = ComposerBar.#Label.EventSuggestionHeading;

    const actionsEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    actionsEl.className = ComposerBar.#Class.ReplyOptionsActions;

    const anotherBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    anotherBtn.id = ComposerBar.#Id.EventAnotherButton;
    anotherBtn.type = ComposerBar.#ControlType.Button;
    anotherBtn.className = this.#eventSuggestionLoading
      ? ComposerBar.#Class.BtnSecondaryCompactLoading
      : ComposerBar.#Class.BtnGhostCompact;
    anotherBtn.textContent = this.#eventSuggestionLoading
      ? ComposerBar.#Label.SuggestEventBusy
      : ComposerBar.#Label.Another;
    anotherBtn.disabled = inputDisabled || this.#eventSuggestionLoading || this.#onSuggestEvent === null;
    anotherBtn.addEventListener(ComposerBar.#Event.Click, () => {
      if (this.#flashbackSubmitting) {
        return;
      }
      void this.#requestEventSuggestion({ excludeId: suggestion.threadId ?? null });
    });

    const dismissBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    dismissBtn.id = ComposerBar.#Id.EventDismissButton;
    dismissBtn.type = ComposerBar.#ControlType.Button;
    dismissBtn.className = ComposerBar.#Class.BtnGhostCompact;
    dismissBtn.textContent = ComposerBar.#Label.Dismiss;
    dismissBtn.disabled = this.#flashbackSubmitting;
    dismissBtn.addEventListener(ComposerBar.#Event.Click, () => {
      if (this.#flashbackSubmitting) {
        return;
      }
      this.clearEventSuggestion();
      this.#focusTriggerOrTools(this.#suggestEventButton);
    });

    actionsEl.append(anotherBtn, dismissBtn);
    headerEl.append(titleEl, actionsEl);

    const cardEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    cardEl.className = ComposerBar.#Class.ReplyOptionCard;

    if (suggestion.threadTitle.length > ComposerBar.#Numbers.Zero) {
      const metaEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
      metaEl.className = ComposerBar.#Class.ReplyOptionLabel;
      const sourcePrefix =
        suggestion.sourceKind === ComposerBar.#Label.SourceKindHook
          ? ComposerBar.#Label.HookPrefix
          : ComposerBar.#Label.ThreadPrefix;
      metaEl.textContent = `${sourcePrefix}${suggestion.threadTitle}`;
      cardEl.append(metaEl);
    }

    const textEl = this.#documentRef.createElement(ComposerBar.#Tag.Paragraph);
    textEl.className = ComposerBar.#Class.ReplyOptionText;
    textEl.textContent = suggestion.text;

    const footerEl = this.#documentRef.createElement(ComposerBar.#Tag.Div);
    footerEl.className = ComposerBar.#Class.ReplyOptionFooter;

    const useBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
    useBtn.id = ComposerBar.#Id.EventUseButton;
    useBtn.type = ComposerBar.#ControlType.Button;
    useBtn.className = ComposerBar.#Class.BtnPrimaryCompact;
    useBtn.textContent = ComposerBar.#Label.Use;
    useBtn.disabled = inputDisabled || this.#eventSuggestionLoading;
    useBtn.addEventListener(ComposerBar.#Event.Click, () => {
      if (this.#isInputBlocked()) {
        return;
      }
      this.clearEventSuggestion();
      this.setDraftText(suggestion.text);
    });

    footerEl.append(useBtn);
    cardEl.append(textEl, footerEl);

    this.#eventSuggestionEl.replaceChildren(headerEl, cardEl);
    this.#eventSuggestionEl.className = ComposerBar.#Class.ReplyOptionsTray;
    if (this.#suggestEventButton !== undefined) {
      this.#suggestEventButton.setAttribute(ComposerBar.#Attr.AriaExpanded, ComposerBar.#Attr.True);
    }
  }

  /**
   * @returns {boolean}
   */
  #isFlashbackModeActive() {
    return this.#flashbackContext.inFlashback || this.#flashbackOpen;
  }

  /**
   * @returns {{mode: string, povCharacterId: string | null, eraLabel: string, location: string, castIds: Array<string>}}
   */
  #buildFlashbackDraftPayload() {
    return {
      mode: this.#flashbackDraft.mode,
      povCharacterId: this.#flashbackContext.isSolo
        ? (this.#flashbackContext.playerCharacter?.id ?? null)
        : this.#flashbackDraft.povCharacterId,
      eraLabel: this.#flashbackDraft.eraLabel.trim(),
      location: this.#flashbackDraft.location.trim(),
      castIds: this.#flashbackContext.isSolo
        ? (this.#flashbackContext.playerCharacter !== null ? [this.#flashbackContext.playerCharacter.id] : [])
        : [...this.#flashbackDraft.castIds],
    };
  }

  /**
   * @returns {void}
   */
  #bumpFlashbackDraftRevision() {
    this.#flashbackDraftRevision += ComposerBar.#Numbers.One;
    if (this.#replyOptionsLoading) {
      this.clearReplySuggestions();
    }
    if (this.#discussLoading) {
      this.clearDiscussion();
    }
  }

  /**
   * @returns {void}
   */
  #enforceNpcOnlyFlashbackGuards() {
    if (this.#isNpcOnlyFlashback()) {
      if (this.#includeMeInput !== undefined) {
        this.#includeMeInput.checked = false;
      }
      this.clearPlayerSuggestions();
    }
  }

  /**
   * @param {{preservePreview?: boolean}} [options]
   * @returns {Promise<boolean>}
   */
  async #startFlashbackFromDraft({ preservePreview = false } = {}) {
    if (this.#flashbackSubmitting || this.#onStartFlashback === null) {
      return false;
    }
    const payload = this.#buildFlashbackDraftPayload();
    if (payload.location.length === ComposerBar.#Numbers.Zero) {
      this.#flashbackLocationInvalid = true;
      this.#flashbackError = ComposerBar.#Error.FlashbackLocationRequired;
      this.#renderFlashbackPanel({ focusElementId: ComposerBar.#Id.FlashbackLocation });
      return false;
    }

    const expectedEpoch = this.#flashbackCampaignEpoch;
    const expectedCampaignId = this.#flashbackContext.campaignId;
    this.#flashbackSubmitSeq += ComposerBar.#Numbers.One;
    const submitSeq = this.#flashbackSubmitSeq;
    this.#flashbackSubmitting = true;
    this.#preservingFlashbackSendPreview = preservePreview;
    this.#flashbackError = ComposerBar.#Label.Empty;
    this.#flashbackLocationInvalid = false;
    if (preservePreview) {
      this.#cancelPendingPreview();
      if (this.#previewEl !== undefined && this.#previewEl.classList.contains(ComposerBar.#Class.IsLoading)) {
        this.#hidePreview();
      }
    } else {
      this.clearPreview();
    }
    this.clearPlayerSuggestions();
    this.#renderFlashbackPanel();
    this.#updateControls();
    try {
      const startResult = await this.#onStartFlashback(payload);
      if (
        startResult === false ||
        !this.#campaignActive ||
        submitSeq !== this.#flashbackSubmitSeq ||
        this.#flashbackCampaignEpoch !== expectedEpoch ||
        this.#flashbackContext.campaignId !== expectedCampaignId
      ) {
        return false;
      }
      this.#flashbackOpen = false;
      this.#resetFlashbackDraft();
      return true;
    } catch (startError) {
      if (
        this.#campaignActive &&
        submitSeq === this.#flashbackSubmitSeq &&
        this.#flashbackCampaignEpoch === expectedEpoch &&
        this.#flashbackContext.campaignId === expectedCampaignId
      ) {
        this.#flashbackError = ErrorText.of(startError);
      }
      return false;
    } finally {
      if (
        submitSeq === this.#flashbackSubmitSeq &&
        this.#flashbackCampaignEpoch === expectedEpoch &&
        this.#flashbackContext.campaignId === expectedCampaignId
      ) {
        this.#preservingFlashbackSendPreview = false;
        this.#flashbackSubmitting = false;
        this.#renderFlashbackPanel();
        this.#updateControls();
      }
    }
  }

  /**
   * @returns {boolean}
   */
  #isNpcOnlyFlashback() {
    if (this.#flashbackContext.playerCharacter === null) {
      return false;
    }
    if (this.#flashbackContext.inFlashback) {
      return !this.#flashbackContext.playerInFlashback;
    }
    if (this.#flashbackOpen && !this.#flashbackContext.isSolo) {
      const playerId = this.#flashbackContext.playerCharacter.id;
      return this.#flashbackDraft.castIds.size > ComposerBar.#Numbers.Zero
        ? !this.#flashbackDraft.castIds.has(playerId)
        : this.#flashbackDraft.povCharacterId !== playerId;
    }
    return false;
  }

  /**
   * @returns {boolean}
   */
  #isBarePlayerInputBlocked() {
    if (!this.#isNpcOnlyFlashback() || this.#textarea === undefined) {
      return false;
    }
    const rawValue = this.#textarea.value;
    const firstNonEmptyLine = rawValue
      .split(ComposerBar.#Pattern.LineSplit)
      .find((line) => line.trim().length > ComposerBar.#Numbers.Zero);
    if (firstNonEmptyLine === undefined) {
      return false;
    }
    return !ComposerBar.#Pattern.SpeakerLine.test(firstNonEmptyLine);
  }

  /**
   * @param {string | null} povCharacterId
   * @returns {Array<string>}
   */
  #computeListenerNames(povCharacterId) {
    if (this.#flashbackContext.isSolo) {
      const npcNames = [];
      for (const npc of this.#flashbackContext.activeEncounterNpcs) {
        const nameText = typeof npc.name === 'string' && npc.name.trim().length > ComposerBar.#Numbers.Zero
          ? npc.name.trim()
          : (typeof npc.handle === 'string' ? npc.handle.trim() : ComposerBar.#Label.Empty);
        if (nameText.length > ComposerBar.#Numbers.Zero) {
          npcNames.push(nameText);
        }
      }
      return npcNames;
    }
    const names = [];
    for (const character of this.#flashbackContext.presentCast) {
      if (character.id === povCharacterId) {
        continue;
      }
      const trimmedName = typeof character.name === 'string' ? character.name.trim() : ComposerBar.#Label.Empty;
      if (trimmedName.length > ComposerBar.#Numbers.Zero) {
        names.push(trimmedName);
      }
    }
    return names;
  }

  /**
   * @returns {void}
   */
  #resetFlashbackDraft() {
    const povChoices = this.#flashbackContext.presentCast.length > ComposerBar.#Numbers.Zero
      ? this.#flashbackContext.presentCast
      : this.#flashbackContext.allActiveCast;
    const playerChar = this.#flashbackContext.playerCharacter;
    let defaultPovId = null;
    if (playerChar !== null && povChoices.some((entry) => entry.id === playerChar.id)) {
      defaultPovId = playerChar.id;
    } else if (povChoices.length > ComposerBar.#Numbers.Zero) {
      defaultPovId = povChoices[ComposerBar.#Numbers.Zero].id;
    } else if (playerChar !== null) {
      defaultPovId = playerChar.id;
    }
    const initialCastIds = new Set();
    if (defaultPovId !== null) {
      initialCastIds.add(defaultPovId);
    }
    this.#flashbackDraft = {
      mode: ComposerBar.#FlashbackMode.Told,
      povCharacterId: defaultPovId,
      eraLabel: ComposerBar.#Label.Empty,
      location: ComposerBar.#Label.Empty,
      castIds: initialCastIds,
    };
    this.#flashbackDraftRevision += ComposerBar.#Numbers.One;
    this.#flashbackError = ComposerBar.#Label.Empty;
    this.#flashbackLocationInvalid = false;
  }

  /**
   * @returns {void}
   */
  #renderFlashbackCue() {
    if (this.#documentRef === null || this.#flashbackCueEl === undefined) {
      return;
    }
    if (!this.#campaignActive || !this.#isNpcOnlyFlashback()) {
      this.#flashbackCueEl.textContent = ComposerBar.#Label.Empty;
      this.#flashbackCueEl.className = `${ComposerBar.#Class.FlashbackCue} ${ComposerBar.#Class.IsHidden}`;
      return;
    }
    const rawPlayerName = typeof this.#flashbackContext.playerCharacter?.name === 'string'
      ? this.#flashbackContext.playerCharacter.name.trim()
      : ComposerBar.#Label.Empty;
    const playerName = rawPlayerName.length > ComposerBar.#Numbers.Zero
      ? rawPlayerName
      : ComposerBar.#Label.FlashbackPlayerFallback;
    const suffix = this.#flashbackContext.inFlashback
      ? ComposerBar.#Label.FlashbackNpcOnlySuffix
      : ComposerBar.#Label.FlashbackDraftNpcOnlySuffix;
    this.#flashbackCueEl.textContent = `${playerName}${suffix}`;
    this.#flashbackCueEl.className = ComposerBar.#Class.FlashbackCue;
  }

  /**
   * @param {{focusElementId?: string}} [options]
   * @returns {void}
   */
  #renderFlashbackPanel({ focusElementId = ComposerBar.#Label.Empty } = {}) {
    if (this.#documentRef === null || this.#flashbackPanelEl === undefined) {
      return;
    }
    const shouldShow = this.#campaignActive && !this.#streaming && !this.#flashbackContext.inFlashback && this.#flashbackOpen;
    if (this.#flashbackToggleButton !== undefined) {
      this.#flashbackToggleButton.setAttribute(
        ComposerBar.#Attr.AriaExpanded,
        shouldShow ? ComposerBar.#Attr.True : ComposerBar.#Attr.False,
      );
    }
    if (!shouldShow) {
      this.#flashbackPanelEl.replaceChildren();
      this.#flashbackPanelEl.className = `${ComposerBar.#Class.FlashbackPanel} ${ComposerBar.#Class.IsHidden}`;
      return;
    }

    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#flashbackPanelEl,
      scrollSelector: ComposerBar.#Selector.FlashbackPanel,
      returnFocusId: focusElementId,
      renderFn: () => {
        const formEl = this.#documentRef.createElement(ComposerBar.#Tag.Form);
        formEl.noValidate = true;

        const modeFieldset = this.#documentRef.createElement(ComposerBar.#Tag.Fieldset);
        modeFieldset.className = ComposerBar.#Class.FlashbackModeGroup;
        modeFieldset.setAttribute(ComposerBar.#Attr.Role, ComposerBar.#Attr.Radiogroup);
        modeFieldset.setAttribute(ComposerBar.#Attr.AriaLabel, ComposerBar.#Label.FlashbackModeHeading);

        const modeLegend = this.#documentRef.createElement(ComposerBar.#Tag.Legend);
        modeLegend.className = ComposerBar.#Class.FieldLabel;
        modeLegend.textContent = ComposerBar.#Label.FlashbackModeHeading;
        modeFieldset.append(modeLegend);

        const listenerNames = this.#computeListenerNames(this.#flashbackDraft.povCharacterId);
        const listenerPreview = this.#flashbackContext.isSolo
          ? (listenerNames.length > ComposerBar.#Numbers.Zero
              ? `${ComposerBar.#Label.FlashbackSoloListenersPrefix}${listenerNames.join(ComposerBar.#Label.CommaSpace)}`
              : ComposerBar.#Label.FlashbackSoloNoListeners)
          : (listenerNames.length > ComposerBar.#Numbers.Zero
              ? `${ComposerBar.#Label.FlashbackListenersPrefix}${listenerNames.join(ComposerBar.#Label.CommaSpace)}`
              : ComposerBar.#Label.FlashbackNoListeners);

        const modeOptions = [
          {
            id: ComposerBar.#Id.FlashbackModeTold,
            value: ComposerBar.#FlashbackMode.Told,
            label: ComposerBar.#Label.FlashbackModeTold,
            detail: listenerPreview,
          },
          {
            id: ComposerBar.#Id.FlashbackModePrivate,
            value: ComposerBar.#FlashbackMode.Private,
            label: ComposerBar.#Label.FlashbackModePrivate,
            detail: ComposerBar.#Label.Empty,
          },
        ];

        for (const optionDef of modeOptions) {
          const isSelected = this.#flashbackDraft.mode === optionDef.value;
          const optionLabel = this.#documentRef.createElement(ComposerBar.#Tag.Label);
          optionLabel.className = isSelected
            ? ComposerBar.#Class.FlashbackModeOptionActive
            : ComposerBar.#Class.FlashbackModeOption;
          optionLabel.setAttribute(ComposerBar.#Attr.For, optionDef.id);

          const radioInput = this.#documentRef.createElement(ComposerBar.#Tag.Input);
          radioInput.id = optionDef.id;
          radioInput.type = ComposerBar.#ControlType.Radio;
          radioInput.name = ComposerBar.#FlashbackMode.ModeRadioName;
          radioInput.value = optionDef.value;
          radioInput.checked = isSelected;
          radioInput.disabled = this.#flashbackSubmitting;
          radioInput.addEventListener(ComposerBar.#Event.Change, () => {
            if (radioInput.checked) {
              this.#flashbackDraft.mode = optionDef.value;
              this.#bumpFlashbackDraftRevision();
              this.#renderFlashbackPanel();
            }
          });

          const titleSpan = this.#documentRef.createElement(ComposerBar.#Tag.Span);
          titleSpan.textContent = optionDef.label;
          optionLabel.append(radioInput, titleSpan);

          if (optionDef.detail.length > ComposerBar.#Numbers.Zero) {
            const detailSpan = this.#documentRef.createElement(ComposerBar.#Tag.Span);
            detailSpan.className = ComposerBar.#Class.FlashbackListeners;
            detailSpan.textContent = optionDef.detail;
            optionLabel.append(detailSpan);
          }
          modeFieldset.append(optionLabel);
        }
        formEl.append(modeFieldset);

        if (!this.#flashbackContext.isSolo) {
          const povChoices = this.#flashbackContext.presentCast.length > ComposerBar.#Numbers.Zero
            ? this.#flashbackContext.presentCast
            : this.#flashbackContext.allActiveCast;
          const povGroup = this.#documentRef.createElement(ComposerBar.#Tag.Div);
          povGroup.className = ComposerBar.#Class.FieldGroup;
          const povLabel = this.#documentRef.createElement(ComposerBar.#Tag.Label);
          povLabel.className = ComposerBar.#Class.FieldLabel;
          povLabel.setAttribute(ComposerBar.#Attr.For, ComposerBar.#Id.FlashbackPov);
          povLabel.textContent = ComposerBar.#Label.FlashbackPovLabel;

          const povSelect = this.#documentRef.createElement(ComposerBar.#Tag.Select);
          povSelect.id = ComposerBar.#Id.FlashbackPov;
          povSelect.className = ComposerBar.#Class.FieldControl;
          povSelect.disabled = this.#flashbackSubmitting;
          for (const character of povChoices) {
            const optEl = this.#documentRef.createElement(ComposerBar.#Tag.Option);
            optEl.value = character.id;
            optEl.textContent = character.name;
            povSelect.append(optEl);
          }
          if (this.#flashbackDraft.povCharacterId !== null) {
            povSelect.value = this.#flashbackDraft.povCharacterId;
          }
          povSelect.addEventListener(ComposerBar.#Event.Change, () => {
            this.#flashbackDraft.povCharacterId = povSelect.value || null;
            if (this.#flashbackDraft.povCharacterId !== null) {
              this.#flashbackDraft.castIds.add(this.#flashbackDraft.povCharacterId);
            }
            this.#bumpFlashbackDraftRevision();
            this.clearPreview();
            this.#enforceNpcOnlyFlashbackGuards();
            this.#renderFlashbackPanel();
            this.#updateControls();
          });
          povGroup.append(povLabel, povSelect);
          formEl.append(povGroup);
        }

        const detailsGrid = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        detailsGrid.className = ComposerBar.#Class.FlashbackGrid;

        const eraGroup = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        eraGroup.className = ComposerBar.#Class.FieldGroup;
        const eraLabel = this.#documentRef.createElement(ComposerBar.#Tag.Label);
        eraLabel.className = ComposerBar.#Class.FieldLabel;
        eraLabel.setAttribute(ComposerBar.#Attr.For, ComposerBar.#Id.FlashbackEra);
        eraLabel.textContent = ComposerBar.#Label.FlashbackEraLabel;

        const eraInput = this.#documentRef.createElement(ComposerBar.#Tag.Input);
        eraInput.id = ComposerBar.#Id.FlashbackEra;
        eraInput.type = ComposerBar.#ControlType.Text;
        eraInput.className = ComposerBar.#Class.FieldControl;
        eraInput.maxLength = ComposerBar.#Numbers.FlashbackMaxFieldLength;
        eraInput.placeholder = ComposerBar.#Placeholder.FlashbackEra;
        eraInput.value = this.#flashbackDraft.eraLabel;
        eraInput.disabled = this.#flashbackSubmitting;
        eraInput.addEventListener(ComposerBar.#Event.Input, () => {
          this.#flashbackDraft.eraLabel = eraInput.value;
          this.#bumpFlashbackDraftRevision();
        });
        eraGroup.append(eraLabel, eraInput);

        const locationGroup = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        locationGroup.className = ComposerBar.#Class.FieldGroup;
        const locationLabel = this.#documentRef.createElement(ComposerBar.#Tag.Label);
        locationLabel.className = ComposerBar.#Class.FieldLabel;
        locationLabel.setAttribute(ComposerBar.#Attr.For, ComposerBar.#Id.FlashbackLocation);
        locationLabel.textContent = ComposerBar.#Label.FlashbackLocationLabel;
        const requiredStar = this.#documentRef.createElement(ComposerBar.#Tag.Span);
        requiredStar.className = ComposerBar.#Class.RequiredMarker;
        requiredStar.setAttribute(ComposerBar.#Attr.AriaHidden, ComposerBar.#Attr.True);
        requiredStar.textContent = ComposerBar.#Label.FlashbackRequiredMarker;
        locationLabel.append(requiredStar);

        const locationInput = this.#documentRef.createElement(ComposerBar.#Tag.Input);
        locationInput.id = ComposerBar.#Id.FlashbackLocation;
        locationInput.type = ComposerBar.#ControlType.Text;
        locationInput.className = this.#flashbackLocationInvalid
          ? ComposerBar.#Class.FieldControlInvalid
          : ComposerBar.#Class.FieldControl;
        locationInput.maxLength = ComposerBar.#Numbers.FlashbackMaxFieldLength;
        locationInput.placeholder = ComposerBar.#Placeholder.FlashbackLocation;
        locationInput.value = this.#flashbackDraft.location;
        locationInput.disabled = this.#flashbackSubmitting;
        locationInput.setAttribute(ComposerBar.#Attr.AriaRequired, ComposerBar.#Attr.True);
        if (this.#flashbackLocationInvalid) {
          locationInput.setAttribute(ComposerBar.#Attr.AriaInvalid, ComposerBar.#Attr.True);
        }
        locationInput.addEventListener(ComposerBar.#Event.Input, () => {
          this.#flashbackDraft.location = locationInput.value;
          this.#bumpFlashbackDraftRevision();
          if (this.#flashbackLocationInvalid && locationInput.value.trim().length > ComposerBar.#Numbers.Zero) {
            this.#flashbackLocationInvalid = false;
            locationInput.className = ComposerBar.#Class.FieldControl;
            locationInput.removeAttribute(ComposerBar.#Attr.AriaInvalid);
          }
        });
        locationGroup.append(locationLabel, locationInput);

        detailsGrid.append(eraGroup, locationGroup);
        formEl.append(detailsGrid);

        if (!this.#flashbackContext.isSolo && this.#flashbackContext.allActiveCast.length > ComposerBar.#Numbers.Zero) {
          const castGroup = this.#documentRef.createElement(ComposerBar.#Tag.Div);
          castGroup.className = ComposerBar.#Class.FieldGroup;
          const castHeading = this.#documentRef.createElement(ComposerBar.#Tag.Span);
          castHeading.className = ComposerBar.#Class.FieldLabel;
          castHeading.textContent = ComposerBar.#Label.FlashbackCastHeading;
          castGroup.append(castHeading);

          const castGrid = this.#documentRef.createElement(ComposerBar.#Tag.Div);
          castGrid.className = ComposerBar.#Class.FlashbackCastGrid;
          for (const character of this.#flashbackContext.allActiveCast) {
            const checkboxId = `${ComposerBar.#Id.FlashbackCastPrefix}${character.id}`;
            const rowLabel = this.#documentRef.createElement(ComposerBar.#Tag.Label);
            rowLabel.className = ComposerBar.#Class.FlashbackCheckboxRow;
            rowLabel.setAttribute(ComposerBar.#Attr.For, checkboxId);

            const checkInput = this.#documentRef.createElement(ComposerBar.#Tag.Input);
            checkInput.id = checkboxId;
            checkInput.type = ComposerBar.#ControlType.Checkbox;
            checkInput.checked = this.#flashbackDraft.castIds.has(character.id);
            checkInput.disabled = this.#flashbackSubmitting;
            checkInput.addEventListener(ComposerBar.#Event.Change, () => {
              if (checkInput.checked) {
                this.#flashbackDraft.castIds.add(character.id);
              } else {
                this.#flashbackDraft.castIds.delete(character.id);
              }
              this.#bumpFlashbackDraftRevision();
              this.clearPreview();
              this.#enforceNpcOnlyFlashbackGuards();
              this.#updateControls();
            });

            const nameSpan = this.#documentRef.createElement(ComposerBar.#Tag.Span);
            nameSpan.textContent = character.name;
            rowLabel.append(checkInput, nameSpan);
            castGrid.append(rowLabel);
          }
          castGroup.append(castGrid);

          const hintEl = this.#documentRef.createElement(ComposerBar.#Tag.Paragraph);
          hintEl.className = ComposerBar.#Class.FlashbackHint;
          hintEl.textContent = ComposerBar.#Label.FlashbackCastHint;
          castGroup.append(hintEl);
          formEl.append(castGroup);
        }

        if (this.#flashbackError.length > ComposerBar.#Numbers.Zero) {
          formEl.append(
            AlertBanner.build({
              documentRef: this.#documentRef,
              message: this.#flashbackError,
              className: ComposerBar.#Class.InlineAlertDanger,
              isAlertRole: true,
              onDismiss: () => {
                this.#flashbackError = ComposerBar.#Label.Empty;
                this.#renderFlashbackPanel();
              },
            }),
          );
        }

        const actionsRow = this.#documentRef.createElement(ComposerBar.#Tag.Div);
        actionsRow.className = ComposerBar.#Class.FlashbackActions;

        const cancelBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
        cancelBtn.id = ComposerBar.#Id.FlashbackCancel;
        cancelBtn.type = ComposerBar.#ControlType.Button;
        cancelBtn.className = ComposerBar.#Class.BtnSecondaryCompact;
        cancelBtn.textContent = ComposerBar.#Label.FlashbackCancel;
        cancelBtn.disabled = this.#flashbackSubmitting;
        cancelBtn.addEventListener(ComposerBar.#Event.Click, () => {
          if (this.#flashbackSubmitting) {
            return;
          }
          this.#flashbackOpen = false;
          this.#resetFlashbackDraft();
          this.clearPreview();
          this.clearPlayerSuggestions();
          this.#renderFlashbackPanel();
          this.#updateControls();
        });

        const submitBtn = this.#documentRef.createElement(ComposerBar.#Tag.Button);
        submitBtn.id = ComposerBar.#Id.FlashbackSubmit;
        submitBtn.type = ComposerBar.#ControlType.Submit;
        submitBtn.className = this.#flashbackSubmitting
          ? ComposerBar.#Class.BtnPrimaryCompactLoading
          : ComposerBar.#Class.BtnPrimaryCompact;
        submitBtn.textContent = this.#flashbackSubmitting
          ? ComposerBar.#Label.FlashbackStarting
          : ComposerBar.#Label.FlashbackStart;
        submitBtn.disabled = this.#flashbackSubmitting;

        actionsRow.append(cancelBtn, submitBtn);
        formEl.append(actionsRow);

        formEl.addEventListener(ComposerBar.#Event.Submit, async (submitEvent) => {
          submitEvent.preventDefault();
          await this.#startFlashbackFromDraft();
        });

        this.#flashbackPanelEl.replaceChildren(formEl);
        this.#flashbackPanelEl.className = ComposerBar.#Class.FlashbackPanel;
      },
    });

    if (focusElementId.length > ComposerBar.#Numbers.Zero) {
      const targetFocus = this.#flashbackPanelEl.querySelector(`${ComposerBar.#Selector.IdPrefix}${focusElementId}`);
      this.#focusElement(targetFocus);
    }
  }

  /**
   * @returns {void}
   */
  #updateControls() {
    if (this.#documentRef === null || this.#textarea === undefined) {
      return;
    }
    this.#renderFlashbackCue();
    const inputDisabled = this.#isInputBlocked();
    const flashbackModeActive = this.#isFlashbackModeActive();
    const isNpcOnlyFlashback = this.#isNpcOnlyFlashback();
    this.#textarea.disabled = inputDisabled;
    this.#oocInput.disabled = inputDisabled;
    this.#oocToggleButton.disabled = !this.#campaignActive || this.#flashbackBusy || this.#flashbackSubmitting;
    if (this.#flashbackToggleButton !== undefined) {
      this.#flashbackToggleButton.disabled =
        inputDisabled ||
        this.#flashbackContext.inFlashback ||
        this.#onStartFlashback === null;
    }
    this.#previewButton.disabled = inputDisabled || this.#onPreview === null;
    this.#continueButton.disabled = inputDisabled;
    if (isNpcOnlyFlashback) {
      this.#includeMeInput.checked = false;
    }
    this.#includeMeInput.disabled = inputDisabled || isNpcOnlyFlashback;
    this.#suggestRepliesButton.disabled =
      inputDisabled ||
      isNpcOnlyFlashback ||
      this.#onSuggestReplies === null ||
      this.#replyOptionsLoading ||
      this.#eventSuggestionLoading;
    this.#suggestRepliesButton.className = this.#replyOptionsLoading
      ? ComposerBar.#Class.BtnSecondaryCompactLoading
      : ComposerBar.#Class.BtnSecondaryCompact;
    this.#suggestRepliesButton.textContent = this.#replyOptionsLoading
      ? ComposerBar.#Label.SuggestRepliesBusy
      : ComposerBar.#Label.SuggestReplies;
    this.#suggestEventButton.disabled =
      inputDisabled ||
      flashbackModeActive ||
      this.#onSuggestEvent === null ||
      this.#eventSuggestionLoading ||
      this.#replyOptionsLoading;
    this.#suggestEventButton.className = this.#eventSuggestionLoading
      ? ComposerBar.#Class.BtnSecondaryCompactLoading
      : ComposerBar.#Class.BtnSecondaryCompact;
    this.#suggestEventButton.textContent = this.#eventSuggestionLoading
      ? ComposerBar.#Label.SuggestEventBusy
      : ComposerBar.#Label.SuggestEvent;
    this.#suggestEventButton.setAttribute(
      ComposerBar.#Attr.AriaExpanded,
      this.#eventSuggestion !== null || this.#eventSuggestionLoading
        ? ComposerBar.#Attr.True
        : ComposerBar.#Attr.False,
    );
    if (this.#container !== null && this.#container.classList !== undefined) {
      if (this.#mobileToolsOpen) {
        this.#container.classList.add(ComposerBar.#Class.MobileToolsOpen);
      } else {
        this.#container.classList.remove(ComposerBar.#Class.MobileToolsOpen);
      }
    }
    if (this.#toolsToggleButton !== undefined) {
      const hasActiveToolState =
        this.#campaignActive &&
        (this.#oocExpanded ||
          this.#oocInput.value.trim().length > ComposerBar.#Numbers.Zero ||
          this.#includeMeInput.checked === true ||
          this.#flashbackOpen ||
          this.#replyOptionsLoading ||
          this.#replyOptions.length > ComposerBar.#Numbers.Zero ||
          this.#eventSuggestionLoading ||
          this.#eventSuggestion !== null ||
          this.#discussOpen ||
          this.#reminderHasHistory ||
          this.#previewVisible);
      this.#toolsToggleButton.disabled = inputDisabled;
      this.#toolsToggleButton.setAttribute(
        ComposerBar.#Attr.AriaExpanded,
        this.#mobileToolsOpen ? ComposerBar.#Attr.True : ComposerBar.#Attr.False,
      );
      this.#toolsToggleButton.className = hasActiveToolState
        ? ComposerBar.#Class.ToolsButtonActive
        : ComposerBar.#Class.ToolsButton;
      this.#toolsToggleButton.setAttribute(
        ComposerBar.#Attr.AriaLabel,
        hasActiveToolState ? ComposerBar.#Label.ToolsActiveAria : ComposerBar.#Label.Tools,
      );
      if (this.#toolsBadgeEl !== undefined) {
        this.#toolsBadgeEl.className = hasActiveToolState
          ? ComposerBar.#Class.ToolsBadge
          : ComposerBar.#Class.ToolsBadgeHidden;
      }
    }
    const discussUnavailable = inputDisabled || isNpcOnlyFlashback || this.#onDiscuss === null;
    if (this.#discussButton !== undefined) {
      this.#discussButton.disabled = discussUnavailable;
      this.#discussButton.setAttribute(
        ComposerBar.#Attr.AriaExpanded,
        this.#discussOpen ? ComposerBar.#Attr.True : ComposerBar.#Attr.False,
      );
    }
    if (this.#remindButton !== undefined) {
      this.#remindButton.disabled = inputDisabled || this.#onOpenReminder === null;
      this.#remindButton.className = this.#reminderHasHistory && this.#campaignActive
        ? ComposerBar.#Class.RemindButtonActive
        : ComposerBar.#Class.RemindButton;
    }
    if (this.#discussPanelEl !== undefined) {
      this.#discussPanelEl.className = this.#discussOpen
        ? ComposerBar.#Class.ReplyOptionsTray
        : `${ComposerBar.#Class.ReplyOptionsTray} ${ComposerBar.#Class.IsHidden}`;
    }
    if (this.#discussInput !== undefined) {
      this.#discussInput.disabled = discussUnavailable || this.#discussLoading;
    }
    if (this.#discussMoveButton !== undefined) {
      const moveBusy = this.#discussLoading && this.#discussSource === ComposerBar.#DiscussSource.MoveAlong;
      this.#discussMoveButton.disabled = discussUnavailable || this.#discussLoading;
      this.#discussMoveButton.className = moveBusy
        ? ComposerBar.#Class.BtnSecondaryCompactLoading
        : ComposerBar.#Class.BtnSecondaryCompact;
      this.#discussMoveButton.textContent = moveBusy
        ? ComposerBar.#Label.SuggestEventBusy
        : ComposerBar.#Label.DiscussMoveAlong;
    }
    if (this.#discussAskButton !== undefined) {
      const askBusy = this.#discussLoading && this.#discussSource === ComposerBar.#DiscussSource.Ask;
      const hasQuestion =
        this.#discussInput !== undefined &&
        this.#discussInput.value.trim().length > ComposerBar.#Numbers.Zero;
      this.#discussAskButton.disabled = discussUnavailable || this.#discussLoading || !hasQuestion;
      this.#discussAskButton.className = askBusy
        ? ComposerBar.#Class.BtnPrimaryCompactLoading
        : ComposerBar.#Class.BtnPrimaryCompact;
      this.#discussAskButton.textContent = askBusy
        ? ComposerBar.#Label.SuggestEventBusy
        : ComposerBar.#Label.DiscussAsk;
    }
    if (this.#discussDismissButton !== undefined) {
      this.#discussDismissButton.disabled = this.#flashbackSubmitting;
    }
    for (const useBtn of this.#discussUseButtons) {
      useBtn.disabled = inputDisabled || this.#discussLoading;
    }
    this.#encounterButton.disabled = inputDisabled || flashbackModeActive;

    this.#syncSuggestions();

    if (this.#streaming) {
      this.#sendButton.disabled = false;
      this.#sendButton.className = ComposerBar.#Class.BtnDanger;
      this.#sendButton.textContent = ComposerBar.#Label.Stop;
    } else if (this.#flashbackSubmitting) {
      this.#sendButton.disabled = true;
      this.#sendButton.className = ComposerBar.#Class.BtnPrimaryLoading;
      this.#sendButton.textContent = ComposerBar.#Label.FlashbackStarting;
    } else if (this.#flashbackOpen) {
      this.#sendButton.disabled = inputDisabled || this.#isBarePlayerInputBlocked();
      this.#sendButton.className = ComposerBar.#Class.BtnPrimary;
      this.#sendButton.textContent = ComposerBar.#Label.FlashbackStartAndSend;
    } else {
      this.#sendButton.disabled = inputDisabled || this.#isBarePlayerInputBlocked();
      this.#sendButton.className = ComposerBar.#Class.BtnPrimary;
      this.#sendButton.textContent = ComposerBar.#Label.Send;
    }
  }

  /**
   * @param {'normal' | 'encounter'} requestedMode
   * @returns {Promise<void>}
   */
  async #submitTurn(requestedMode) {
    if (this.#flashbackBusy || this.#flashbackSubmitting) {
      return;
    }
    const flashbackModeActive = this.#isFlashbackModeActive();
    if (requestedMode === ComposerBar.#Mode.Encounter && flashbackModeActive) {
      return;
    }
    if (requestedMode !== ComposerBar.#Mode.Encounter && this.#isBarePlayerInputBlocked()) {
      return;
    }
    const rawText = this.#textarea.value;
    if (requestedMode !== ComposerBar.#Mode.Encounter && rawText.trim().length === ComposerBar.#Numbers.Zero) {
      this.setAlert(
        flashbackModeActive ? ComposerBar.#Error.EmptyFlashbackMessage : ComposerBar.#Error.EmptyMessage,
        { level: ComposerBar.#AlertLevel.Warning },
      );
      return;
    }

    const trimmedOoc = this.#oocInput.value.trim();
    const oocNudge = trimmedOoc.length > ComposerBar.#Numbers.Zero ? trimmedOoc : null;
    this.setAlert(null);

    if (this.#flashbackOpen) {
      const started = await this.#startFlashbackFromDraft({ preservePreview: true });
      if (!started) {
        return;
      }
    }

    this.#cancelPendingPreview();
    if (this.getPreviewForText(rawText) === null) {
      this.#hidePreview();
    }
    this.clearPlayerSuggestions();
    this.clearEventSuggestion();

    void this.#onSend({
      text: rawText,
      mode: requestedMode,
      oocNudge,
    });
  }
}
