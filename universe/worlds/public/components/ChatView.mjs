import { AlertBanner } from './AlertBanner.mjs';
import { BeatTextFormatter } from './BeatTextFormatter.mjs';
import { ErrorText } from './ErrorText.mjs';
import { SceneChangeSummary } from './SceneChangeSummary.mjs';

export class ChatView {
  static #NarratorType = 'narrator';
  static #PlayerType = 'player';
  static #CharacterType = 'character';
  static #RoleKind = Object.freeze({
    Narrator: 'narrator',
    Player: 'player',
    Npc: 'npc',
    WalkOn: 'walkon',
  });
  static #BeatKindNarration = 'narration';
  static #BeatKindPlayer = 'player';
  static #NormalMode = 'normal';
  static #EncounterMode = 'encounter';
  static #NarratorName = 'Narrator';
  static #EmptyText = '';
  static #Space = ' ';
  static #CampaignType = Object.freeze({
    Solo: 'solo',
    Ensemble: 'ensemble',
  });
  static #CampaignTypeStringError = 'campaignType must be a string.';
  static #UnknownCampaignTypePrefix = 'Unknown campaignType: ';
  static #PendingHeader = 'Pending turn';
  static #PendingEncounterHeader = 'Pending turn · Encounter';
  static #OocPrefix = 'OOC: ';
  static #OocPillClass = 'turn-ooc-pill';
  static #TurnHeaderClass = 'turn-header turn-meta-bar';
  static #TurnCardClass = 'turn-card';
  static #BeatCardClass = 'beat-card';
  static #BeatCardContinuationClass = 'beat-card-continuation';
  static #BeatCardPlayerClass = 'beat-card-player';
  static #BeatCardNpcClass = 'beat-card-npc';
  static #BeatCardWalkOnClass = 'beat-card-walkon';
  static #BeatCardNarratorClass = 'beat-card-narrator';
  static #AccentPrefix = 'accent-';
  static #TurnRoleUserClass = 'turn-role-user';
  static #TurnRoleAssistantClass = 'turn-role-assistant';
  static #TurnStreamingClass = 'turn-streaming';
  static #TurnMetaClass = 'turn-meta';
  static #TurnActionsClass = 'turn-actions turn-meta-bar';
  static #BeatListClass = 'beat-list';
  static #BeatRowClass = 'beat-row';
  static #BeatRowPlayerClass = 'beat-row beat-row-player';
  static #BeatRowNpcClass = 'beat-row beat-row-npc';
  static #BeatRowWalkOnClass = 'beat-row beat-row-walkon';
  static #BeatRowNarratorClass = 'beat-row beat-row-narrator';
  static #BeatAvatarBtnClass = 'beat-avatar-btn';
  static #BeatAvatarFrameClass = 'beat-avatar-frame';
  static #BeatBodyClass = 'beat-body';
  static #BeatSpeakerClass = 'beat-speaker';
  static #BeatSpeakerBtnClass = 'beat-speaker beat-speaker-btn';
  static #BeatSpeakerSrOnlyClass = 'beat-speaker sr-only';
  static #BeatSpeakerLineClass = 'beat-speaker-line';
  static #WalkOnPillClass = 'walkon-pill';
  static #WalkOnPillText = 'NPC';
  static #BeatTextClass = 'beat-text';
  static #AvatarBadgeClass = 'avatar-badge';
  static #AvatarBadgeNpcClass = 'avatar-badge avatar-badge-npc';
  static #AvatarImgPlayerClass = 'avatar-img avatar-img-player';
  static #AvatarImgNpcPrefix = 'avatar-img avatar-img-npc avatar-ring-';
  static #AvatarClassPrefix = 'avatar-';
  static #AvatarPlayerToken = 'player';
  static #AvatarSlateToken = 'slate';
  static #AvatarNarratorToken = 'narrator';
  static #DefaultSpeakerName = 'Speaker';
  static #DefaultInitials = 'SP';
  static #OpenSheetPrefix = 'Open ';
  static #OpenSheetSuffix = ' character sheet';
  static #SceneDividerClass = 'scene-divider';
  static #SceneChangePillClass = 'scene-change-pill';
  static #SceneChangeSeparator = ' · ';
  static #SeparatorRole = 'separator';
  static #StatusRole = 'status';
  static #AriaLabelAttr = 'aria-label';
  static #AriaHiddenAttr = 'aria-hidden';
  static #TrueText = 'true';
  static #WhitespacePattern = /\s+/;
  static #StreamingUserCardClass = 'turn-card turn-role-user beat-card-player turn-streaming';
  static #StreamingAssistantCardClass = 'turn-card turn-role-assistant beat-card-narrator turn-streaming';
  static #TagPillClass = 'tag-pill';
  static #TagPillWarningClass = 'tag-pill is-warning';
  static #InlineEditorClass = 'inline-editor';
  static #FieldGroupClass = 'field-group';
  static #FieldLabelClass = 'field-label';
  static #FieldControlClass = 'field-control';
  static #InlineAlertDangerClass = 'inline-alert is-danger';
  static #ActionRowEndClass = 'action-row-end';
  static #ButtonGhostCompactClass = 'btn btn-ghost btn-compact';
  static #ButtonSecondaryCompactClass = 'btn btn-secondary btn-compact';
  static #ButtonSecondaryLoadingClass = 'btn btn-secondary btn-compact is-loading';
  static #ButtonPrimaryCompactClass = 'btn btn-primary btn-compact';
  static #ButtonPrimaryLoadingClass = 'btn btn-primary btn-compact is-loading';
  static #ButtonDangerCompactClass = 'btn is-danger btn-compact';
  static #DataTurnIdAttr = 'data-turn-id';
  static #DataBeatIdAttr = 'data-beat-id';
  static #DataSpeakerNameAttr = 'data-speaker-name';
  static #RoleAttr = 'role';
  static #ForAttr = 'for';
  static #EditBeatSelectIdPrefix = 'edit-beat-select-';
  static #EditButtonText = 'Edit';
  static #RegenerateReplyButtonText = 'Regenerate reply';
  static #RegenerateReplyAriaPrefix = 'Regenerate ';
  static #RegenerateReplyAriaSuffix = ' reply';
  static #RegeneratingReplyStatusText = 'Regenerating...';
  static #RetryingReplyStatusText = 'Retrying...';
  static #CancelButtonText = 'Cancel';
  static #SaveButtonText = 'Save';
  static #SavingButtonText = 'Saving...';
  static #RegenerateButtonText = 'Regenerate';
  static #DeleteButtonText = 'Delete';
  static #BeatToEditLabel = 'Beat to edit';
  static #EmptyEditErrorText = 'Edited text must not be empty.';
  static #NarratorModeLabel = 'Narrator';
  static #EncounterModeLabel = 'Encounter';
  static #TruncatedLabel = 'Truncated at model length limit';
  static #PlayerDisplayName = 'Player';
  static #SeqPrefix = '#';
  static #SceneSeparator = ' · Scene ';
  static #BeatOptionPrefix = 'Beat ';
  static #BeatOptionSeparator = ': ';
  static #ButtonType = 'button';
  static #SubmitType = 'submit';
  static #Zero = 0;
  static #One = 1;
  static #Two = 2;
  static #TurnCardEditingClass = 'turn-card-editing';
  static #TurnCardRegeneratingClass = 'turn-card-regenerating';
  static #TurnCardReplacingClass = 'turn-card-replacing';
  static #TurnHeaderActionsClass = 'turn-header-actions';
  static #BeatRegeneratingStatusClass = 'beat-regenerating-status';
  static #TurnCardHighlightedClass = 'turn-card-highlighted';
  static #TurnCardFlashbackClass = 'turn-card-flashback';
  static #TurnCardSelector = '.turn-card';
  static #HighlightDurationMs = 2400;
  static #ScrollBehaviorSmooth = 'smooth';
  static #ScrollBlockCenter = 'center';
  static #FunctionType = 'function';
  static #StringType = 'string';
  static #NumberType = 'number';
  static #HighlightDurationError = 'highlightDurationMs must be a non-negative finite number.';
  static #EditTextareaRows = 7;
  static #Event = Object.freeze({
    Click: 'click',
    Change: 'change',
    Input: 'input',
    Submit: 'submit',
    Error: 'error',
    Keydown: 'keydown',
    Keyup: 'keyup',
    MouseUp: 'mouseup',
    MouseDown: 'mousedown',
    SelectionChange: 'selectionchange',
  });
  static #Reminder = Object.freeze({
    AskButtonText: 'Ask',
    AskAboutPrefix: 'Ask about ',
    AskBeatSuffix: ' beat',
    AskTurnPrefix: 'Ask about turn #',
    SelectionBarClass: 'chat-selection-bar',
    SelectionBarHiddenClass: 'chat-selection-bar is-hidden',
    SelectionSnippetClass: 'chat-selection-snippet',
    SelectionActionClass: 'btn btn-primary btn-compact chat-selection-action-btn',
    SelectionActionLabel: 'Ask about selection',
    MaxQuoteLength: 12000,
    MaxSnippetLength: 80,
    Ellipsis: '...',
    BeatJoinSeparator: '\n\n',
    SpeakerJoinSeparator: ', ',
  });
  static #Tag = Object.freeze({
    Article: 'article',
    Figure: 'figure',
    Figcaption: 'figcaption',
    Anchor: 'a',
    Paragraph: 'p',
    Details: 'details',
    Summary: 'summary',
    Div: 'div',
    Span: 'span',
    Form: 'form',
    Label: 'label',
    Select: 'select',
    Option: 'option',
    Textarea: 'textarea',
    Button: 'button',
    Img: 'img',
  });
  static #SceneImage = Object.freeze({
    CardClass: 'scene-image-card',
    HeaderClass: 'scene-image-card-header',
    TitleClass: 'scene-image-card-title',
    FocusClass: 'scene-image-card-focus',
    MediaBtnClass: 'scene-image-media-btn',
    MediaImgClass: 'scene-image-media',
    ActionsClass: 'scene-image-card-actions',
    PromptPanelClass: 'scene-image-prompt-panel',
    PromptTextClass: 'scene-image-prompt-text',
    MetaClass: 'item-meta',
    LightboxClass: 'scene-image-lightbox',
    LightboxPanelClass: 'scene-image-lightbox-panel',
    LightboxHeaderClass: 'scene-image-lightbox-header',
    LightboxCloseClass: 'btn btn-ghost btn-compact scene-image-lightbox-close',
    LightboxImgClass: 'scene-image-lightbox-img',
    LightboxDetailsClass: 'scene-image-lightbox-details',
    DataImageIdAttr: 'data-scene-image-id',
    DataImageTurnIdAttr: 'data-scene-image-turn-id',
    AriaExpandedAttr: 'aria-expanded',
    AriaControlsAttr: 'aria-controls',
    AriaModalAttr: 'aria-modal',
    DialogRole: 'dialog',
    DownloadAttr: 'download',
    EscapeKey: 'Escape',
    PromptToggleIdPrefix: 'scene-image-prompt-toggle-',
    PromptPanelIdPrefix: 'scene-image-prompt-panel-',
    RegenBtnIdPrefix: 'scene-image-regen-',
    ScenePrefix: 'Scene ',
    SnapshotSuffix: ' · Visual snapshot',
    FocusPrefix: 'Show me: ',
    OpenFullSizeLabel: 'Open full-size scene image',
    ViewerAriaLabel: 'Scene image viewer',
    CloseViewerLabel: 'Close',
    CloseViewerAriaLabel: 'Close scene image viewer',
    AltPrefix: 'Scene ',
    AltSuffix: ' visual snapshot',
    PromptButtonText: 'Prompt',
    PromptDetailsSummary: 'Prompt & details',
    RegenerateButtonText: 'Tweak & regenerate',
    DownloadButtonText: 'Download',
    DeleteButtonText: 'Delete',
    ModelPrefix: 'Model: ',
    AspectPrefix: 'Aspect: ',
    StylePrefix: 'Style: ',
    RefsPrefix: 'Refs: ',
    SafeLabel: 'Safe framing',
    CommaSpace: ', ',
    FilePrefix: 'scene-',
    Hyphen: '-',
    Dot: '.',
    WebpMime: 'image/webp',
    PngMime: 'image/png',
    WebpExt: 'webp',
    PngExt: 'png',
    JpgExt: 'jpg',
    ObjectType: 'object',
  });
  static #ThoughtsToggleClass = 'beat-thoughts-toggle';
  static #ThoughtsPanelClass = 'beat-thoughts';
  static #ThoughtsToggleIdPrefix = 'beat-thoughts-toggle-';
  static #ThoughtsPanelIdPrefix = 'beat-thoughts-panel-';
  static #ThoughtsButtonText = 'Thoughts';
  static #StreamingHeaderText = 'Replying...';
  static #RegeneratingHeaderText = 'Regenerating reply...';
  static #UserRole = 'user';
  static #AssistantRole = 'assistant';
  static #ScrollUi = Object.freeze({
    StreamClass: 'chat-stream',
    ButtonClass: 'btn btn-secondary btn-compact chat-scroll-bottom-btn',
    ButtonHiddenClass: 'btn btn-secondary btn-compact chat-scroll-bottom-btn is-hidden',
    ButtonHasNewClass: 'btn btn-secondary btn-compact chat-scroll-bottom-btn is-has-new',
    JumpLabel: 'Jump to bottom',
    NewReplyLabel: 'New reply',
    NewReplyAriaLabel: 'Jump to bottom — new reply',
    ThresholdPx: 80,
    SmoothScrollSettleMs: 1000,
    ReducedMotionQuery: '(prefers-reduced-motion: reduce)',
    ScrollEvent: 'scroll',
    ScrollEndEvent: 'scrollend',
  });
  static #OptionValidation = Object.freeze({
    AllowedKeys: Object.freeze(new Set([
      'container',
      'documentRef',
      'onLoadEarlier',
      'onRegenerate',
      'onRegenerateBeat',
      'onSaveEdit',
      'onRequestDelete',
      'avatarUrlBuilder',
      'onOpenCharacterSheet',
      'sceneImageUrlBuilder',
      'onRegenerateSceneImage',
      'onDeleteSceneImage',
      'highlightDurationMs',
      'scrollBottomButton',
      'selectionBarElement',
      'onAskReminder',
      'windowRef',
    ])),
    ScrollAllowedKeys: Object.freeze(new Set(['smooth'])),
    PlainObjectError: 'ChatView options must be a plain object.',
    UnknownOptionPrefix: 'Unknown ChatView option: ',
    ScrollPlainObjectError: 'scrollToBottom options must be a plain object.',
    UnknownScrollOptionPrefix: 'Unknown scrollToBottom option: ',
    SmoothBooleanError: 'scrollToBottom smooth option must be a boolean.',
    ScrollButtonTypeError: 'scrollBottomButton must be an element object or null.',
    SelectionBarTypeError: 'selectionBarElement must be an element object or null.',
    WindowRefTypeError: 'windowRef must be an object or null.',
    BooleanType: 'boolean',
    SymbolType: 'symbol',
  });
  static #ValidTokens = new Set(['sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral']);

  #container;
  #documentRef;
  #scrollBottomButton = null;
  #selectionBarElement = null;
  #onAskReminder = null;
  #pendingSelectionQuote = null;
  #selectionChangeHandler = null;
  #selectionPointerHandler = null;
  #selectionBarMousedownHandler = null;
  #windowRef = null;
  #streamElement = null;
  #hasUnreadBelow = false;
  #smoothScrollTargetTop = null;
  #lastSmoothScrollTop = ChatView.#Zero;
  #smoothScrollSettleTimer = null;
  #containerScrollHandler = null;
  #containerScrollEndHandler = null;
  #scrollBottomClickHandler = null;
  #onLoadEarlier;
  #onRegenerate;
  #onRegenerateBeat;
  #onSaveEdit;
  #onRequestDelete;
  #avatarUrlBuilder;
  #onOpenCharacterSheet;
  #sceneImageUrlBuilder;
  #onRegenerateSceneImage;
  #onDeleteSceneImage;

  #hasCampaign = false;
  #campaignType = ChatView.#CampaignType.Ensemble;
  #turns = [];
  #openingSceneImages = [];
  #totalTurns = 0;
  #nextCursor = null;
  #loadingEarlier = false;
  #charactersById = new Map();
  #charactersBySlug = new Map();
  #currentSceneState = null;
  #liveEncounterNpcs = null;
  #expandedThoughts = new Set();
  #expandedSceneImagePrompts = new Set();
  #lightboxOverlay = null;
  #lightboxImageId = null;
  #lightboxKeyHandler = null;
  #lightboxTrigger = null;

  #streamingState = null;
  #streamingBeatElements = new Map();
  #streamingListElement = null;
  #streamingPlaceholderCard = null;
  #streamingPlaceholderList = null;

  #regeneratingBeatState = null;
  #regeneratingBeatContainer = null;
  #regeneratingBeatStatusElement = null;
  #regeneratingSegmentElements = new Map();

  #editingTurnId = null;
  #editingBeatId = null;
  #editingBeatIndex = null;
  #editingText = ChatView.#EmptyText;
  #savingEdit = false;
  #editError = ChatView.#EmptyText;
  #actionBusy = false;
  #highlightDurationMs;
  #highlightTimer = null;
  #highlightedElement = null;

  /**
   * @param {{container: HTMLElement, documentRef?: Document | null, onLoadEarlier: () => Promise<void> | void, onRegenerate: () => Promise<void> | void, onRegenerateBeat?: ((beatId: string) => Promise<void> | void) | null, onSaveEdit: (turnId: string, payload: {text: string, beatId: string | null}) => Promise<void>, onRequestDelete: () => void, avatarUrlBuilder?: ((characterId: string, updatedAt: string | null) => string) | null, onOpenCharacterSheet?: ((characterId: string, triggerElement: HTMLElement) => void) | null, sceneImageUrlBuilder?: ((imageId: string, updatedAt: string | null) => string) | null, onRegenerateSceneImage?: ((sceneImage: object, triggerElement: HTMLElement) => void) | null, onDeleteSceneImage?: ((sceneImage: object) => void) | null, highlightDurationMs?: number, scrollBottomButton?: HTMLElement | null, selectionBarElement?: HTMLElement | null, onAskReminder?: ((quote: {text: string, turnId: string | null, beatId: string | null, turnSeq: number | null, speakerName: string | null}) => void) | null, windowRef?: Window | null}} [options]
   * @throws {TypeError | RangeError}
   */
  constructor(options = {}) {
    ChatView.#validatePlainOptions(
      options,
      ChatView.#OptionValidation.AllowedKeys,
      ChatView.#OptionValidation.PlainObjectError,
      ChatView.#OptionValidation.UnknownOptionPrefix,
    );
    const {
      container,
      documentRef = null,
      onLoadEarlier,
      onRegenerate,
      onRegenerateBeat = null,
      onSaveEdit,
      onRequestDelete,
      avatarUrlBuilder = null,
      onOpenCharacterSheet = null,
      sceneImageUrlBuilder = null,
      onRegenerateSceneImage = null,
      onDeleteSceneImage = null,
      highlightDurationMs = ChatView.#HighlightDurationMs,
      scrollBottomButton = null,
      selectionBarElement = null,
      onAskReminder = null,
      windowRef = null,
    } = options;
    if (container === null || typeof container !== ChatView.#SceneImage.ObjectType) {
      throw new TypeError('container element is required.');
    }
    if (
      scrollBottomButton !== null &&
      (typeof scrollBottomButton !== ChatView.#SceneImage.ObjectType || Array.isArray(scrollBottomButton))
    ) {
      throw new TypeError(ChatView.#OptionValidation.ScrollButtonTypeError);
    }
    if (
      selectionBarElement !== null &&
      (typeof selectionBarElement !== ChatView.#SceneImage.ObjectType || Array.isArray(selectionBarElement))
    ) {
      throw new TypeError(ChatView.#OptionValidation.SelectionBarTypeError);
    }
    if (
      windowRef !== null &&
      (typeof windowRef !== ChatView.#SceneImage.ObjectType || Array.isArray(windowRef))
    ) {
      throw new TypeError(ChatView.#OptionValidation.WindowRefTypeError);
    }
    if (
      typeof onLoadEarlier !== ChatView.#FunctionType ||
      typeof onRegenerate !== ChatView.#FunctionType ||
      typeof onSaveEdit !== ChatView.#FunctionType ||
      typeof onRequestDelete !== ChatView.#FunctionType
    ) {
      throw new TypeError('ChatView callbacks are required.');
    }
    if (
      (onRegenerateBeat !== null && typeof onRegenerateBeat !== ChatView.#FunctionType) ||
      (avatarUrlBuilder !== null && typeof avatarUrlBuilder !== ChatView.#FunctionType) ||
      (onOpenCharacterSheet !== null && typeof onOpenCharacterSheet !== ChatView.#FunctionType) ||
      (sceneImageUrlBuilder !== null && typeof sceneImageUrlBuilder !== ChatView.#FunctionType) ||
      (onRegenerateSceneImage !== null && typeof onRegenerateSceneImage !== ChatView.#FunctionType) ||
      (onDeleteSceneImage !== null && typeof onDeleteSceneImage !== ChatView.#FunctionType) ||
      (onAskReminder !== null && typeof onAskReminder !== ChatView.#FunctionType)
    ) {
      throw new TypeError('ChatView optional callbacks must be functions or null.');
    }
    if (
      typeof highlightDurationMs !== ChatView.#NumberType ||
      !Number.isFinite(highlightDurationMs) ||
      highlightDurationMs < ChatView.#Zero
    ) {
      throw new RangeError(ChatView.#HighlightDurationError);
    }
    this.#container = container;
    this.#documentRef = documentRef ?? (typeof document !== 'undefined' ? document : null);
    this.#scrollBottomButton = scrollBottomButton;
    this.#selectionBarElement = selectionBarElement;
    this.#onAskReminder = onAskReminder;
    this.#windowRef = windowRef;
    this.#onLoadEarlier = onLoadEarlier;
    this.#onRegenerate = onRegenerate;
    this.#onRegenerateBeat = onRegenerateBeat;
    this.#onSaveEdit = onSaveEdit;
    this.#onRequestDelete = onRequestDelete;
    this.#avatarUrlBuilder = avatarUrlBuilder;
    this.#onOpenCharacterSheet = onOpenCharacterSheet;
    this.#sceneImageUrlBuilder = sceneImageUrlBuilder;
    this.#onRegenerateSceneImage = onRegenerateSceneImage;
    this.#onDeleteSceneImage = onDeleteSceneImage;
    this.#highlightDurationMs = highlightDurationMs;

    if (this.#scrollBottomButton !== null) {
      this.#applyHiddenScrollButtonState();
      if (typeof this.#container.addEventListener === ChatView.#FunctionType) {
        this.#containerScrollHandler = () => {
          if (this.#smoothScrollTargetTop !== null) {
            const currentTop = Number(this.#container.scrollTop ?? ChatView.#Zero);
            const clientHeight = Number(this.#container.clientHeight ?? ChatView.#Zero);
            const reachedBottom = this.#distanceFromBottom() <= ChatView.#ScrollUi.ThresholdPx;
            const reachedTarget =
              this.#smoothScrollTargetTop - currentTop - clientHeight <= ChatView.#ScrollUi.ThresholdPx;
            const scrolledUpward = currentTop < this.#lastSmoothScrollTop;
            if (!reachedBottom && !reachedTarget && !scrolledUpward) {
              this.#lastSmoothScrollTop = currentTop;
              return;
            }
            this.#clearSmoothScrollTracking();
          }
          this.#syncScrollBottomButton();
        };
        this.#container.addEventListener(ChatView.#ScrollUi.ScrollEvent, this.#containerScrollHandler);

        this.#containerScrollEndHandler = () => {
          if (this.#smoothScrollTargetTop !== null) {
            this.#clearSmoothScrollTracking();
            this.#syncScrollBottomButton();
          }
        };
        this.#container.addEventListener(ChatView.#ScrollUi.ScrollEndEvent, this.#containerScrollEndHandler);
      }
      if (typeof this.#scrollBottomButton.addEventListener === ChatView.#FunctionType) {
        this.#scrollBottomClickHandler = () => {
          this.scrollToBottom({ smooth: true });
        };
        this.#scrollBottomButton.addEventListener(ChatView.#Event.Click, this.#scrollBottomClickHandler);
      }
    }

    if (this.#selectionBarElement !== null) {
      this.#clearSelectionBar();
      if (this.#onAskReminder !== null) {
        this.#selectionChangeHandler = () => {
          this.#syncSelectionBar();
        };
        if (
          this.#documentRef !== null &&
          typeof this.#documentRef.addEventListener === ChatView.#FunctionType
        ) {
          this.#documentRef.addEventListener(
            ChatView.#Event.SelectionChange,
            this.#selectionChangeHandler,
          );
        }
        this.#selectionPointerHandler = () => {
          this.#syncSelectionBar();
        };
        if (typeof this.#container.addEventListener === ChatView.#FunctionType) {
          this.#container.addEventListener(ChatView.#Event.MouseUp, this.#selectionPointerHandler);
          this.#container.addEventListener(ChatView.#Event.Keyup, this.#selectionPointerHandler);
        }
        if (typeof this.#selectionBarElement.addEventListener === ChatView.#FunctionType) {
          this.#selectionBarMousedownHandler = (event) => {
            if (typeof event?.preventDefault === ChatView.#FunctionType) {
              event.preventDefault();
            }
          };
          this.#selectionBarElement.addEventListener(
            ChatView.#Event.MouseDown,
            this.#selectionBarMousedownHandler,
          );
        }
      }
    }
  }

  /**
   * @param {string | null | undefined} campaignType
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  setCampaignType(campaignType) {
    let normalized = ChatView.#CampaignType.Ensemble;
    if (campaignType !== null && campaignType !== undefined) {
      if (typeof campaignType !== 'string') {
        throw new TypeError(ChatView.#CampaignTypeStringError);
      }
      const trimmed = campaignType.trim();
      if (trimmed === ChatView.#CampaignType.Solo) {
        normalized = ChatView.#CampaignType.Solo;
      } else if (trimmed !== ChatView.#EmptyText && trimmed !== ChatView.#CampaignType.Ensemble) {
        throw new RangeError(`${ChatView.#UnknownCampaignTypePrefix}${trimmed}`);
      }
    }
    if (normalized !== this.#campaignType) {
      this.#campaignType = normalized;
      this.render();
    }
  }

  /**
   * @param {boolean} hasCampaign
   * @returns {void}
   */
  setCampaignActive(hasCampaign) {
    this.#hasCampaign = Boolean(hasCampaign);
    this.#clearSmoothScrollTracking();
    this.#hasUnreadBelow = false;
    if (!this.#hasCampaign) {
      this.#campaignType = ChatView.#CampaignType.Ensemble;
      this.#turns = [];
      this.#openingSceneImages = [];
      this.#totalTurns = ChatView.#Zero;
      this.#nextCursor = null;
      this.#currentSceneState = null;
      this.#liveEncounterNpcs = null;
      this.#streamingState = null;
      this.#streamingBeatElements = new Map();
      this.#streamingListElement = null;
      this.#streamingPlaceholderCard = null;
      this.#streamingPlaceholderList = null;
      this.#resetRegeneratingBeatState();
      this.#clearEditState();
      this.#expandedThoughts.clear();
      this.#expandedSceneImagePrompts.clear();
      this.#closeLightbox({ restoreFocus: false });
      this.#clearSelectionBar();
    }
    this.render();
    this.#syncScrollBottomButton();
  }

  /**
   * @param {{sceneState?: object | null, encounterNpcs?: Array<object> | null}} [context]
   * @returns {void}
   */
  setSceneContext(context = {}) {
    const safeContext = context !== null && typeof context === 'object' ? context : {};
    const nextSceneState = safeContext.sceneState ?? null;
    const nextEncounterNpcs = Array.isArray(safeContext.encounterNpcs) ? safeContext.encounterNpcs : null;
    if (nextSceneState === this.#currentSceneState && nextEncounterNpcs === this.#liveEncounterNpcs) {
      return;
    }
    this.#currentSceneState = nextSceneState;
    this.#liveEncounterNpcs = nextEncounterNpcs;
    if (
      this.#hasCampaign &&
      this.#turns.length > ChatView.#Zero &&
      this.#streamingState === null &&
      this.#regeneratingBeatState === null
    ) {
      this.#renderPreservingScroll();
    }
  }

  /**
   * @param {Array<object>} characters
   * @returns {void}
   */
  setCharacters(characters) {
    this.#charactersById = new Map();
    this.#charactersBySlug = new Map();
    if (Array.isArray(characters)) {
      for (const character of characters) {
        if (character === null || typeof character !== 'object') {
          continue;
        }
        if (typeof character.id === 'string') {
          this.#charactersById.set(character.id, character);
        }
        if (typeof character.slug === 'string') {
          this.#charactersBySlug.set(character.slug.trim().toLowerCase(), character);
        }
      }
    }
    this.#renderPreservingScroll();
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: number | null, openingSceneImages?: Array<object>}} pageData
   * @returns {void}
   */
  setTurnsPage({ items, total, nextCursor, openingSceneImages = [] }) {
    const ascending = Array.isArray(items) ? [...items].sort((leftTurn, rightTurn) => leftTurn.seq - rightTurn.seq) : [];
    this.#turns = ascending;
    this.#totalTurns = Number.isInteger(total) ? total : ascending.length;
    this.#nextCursor = nextCursor ?? null;
    this.#openingSceneImages = this.#nextCursor === null && Array.isArray(openingSceneImages)
      ? [...openingSceneImages]
      : [];
    this.#loadingEarlier = false;
    this.#resetRegeneratingBeatState();
    this.#clearEditState();
    this.#expandedThoughts.clear();
    this.#expandedSceneImagePrompts.clear();
    this.#closeLightbox({ restoreFocus: false });
    this.#clearSelectionBar();
    this.#clearSmoothScrollTracking();
    this.render();
    this.scrollToBottom({ smooth: false });
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: number | null, openingSceneImages?: Array<object>}} pageData
   * @returns {void}
   */
  prependTurnsPage({ items, total, nextCursor, openingSceneImages = [] }) {
    const previousHeight = Number(this.#container.scrollHeight ?? ChatView.#Zero);
    const previousTop = Number(this.#container.scrollTop ?? ChatView.#Zero);

    const existingIds = new Set(this.#turns.map((turn) => turn.id));
    const earlier = Array.isArray(items)
      ? items
          .filter((turn) => !existingIds.has(turn.id))
          .sort((leftTurn, rightTurn) => leftTurn.seq - rightTurn.seq)
      : [];
    this.#turns = [...earlier, ...this.#turns].sort((leftTurn, rightTurn) => leftTurn.seq - rightTurn.seq);
    this.#totalTurns = Number.isInteger(total) ? total : this.#turns.length;
    this.#nextCursor = nextCursor ?? null;
    if (this.#nextCursor === null && Array.isArray(openingSceneImages)) {
      this.#openingSceneImages = [...openingSceneImages];
    }
    this.#loadingEarlier = false;
    this.#clearSmoothScrollTracking();
    this.render();

    const nextHeight = Number(this.#container.scrollHeight ?? ChatView.#Zero);
    if (Number.isFinite(previousHeight) && Number.isFinite(nextHeight) && nextHeight > previousHeight) {
      this.#container.scrollTop = previousTop + (nextHeight - previousHeight);
    }
    this.#syncScrollBottomButton();
  }

  /**
   * @param {object} imageMeta
   * @returns {void}
   */
  appendSceneImage(imageMeta) {
    if (
      imageMeta === null ||
      typeof imageMeta !== ChatView.#SceneImage.ObjectType ||
      typeof imageMeta.id !== ChatView.#StringType
    ) {
      return;
    }
    if (imageMeta.turnId === null || imageMeta.turnId === undefined) {
      const existingIdx = this.#openingSceneImages.findIndex((entry) => entry.id === imageMeta.id);
      if (existingIdx >= ChatView.#Zero) {
        this.#openingSceneImages[existingIdx] = imageMeta;
      } else {
        this.#openingSceneImages = [...this.#openingSceneImages, imageMeta];
      }
    } else {
      this.#turns = this.#turns.map((turn) => {
        if (turn.id !== imageMeta.turnId) {
          return turn;
        }
        const currentImages = Array.isArray(turn.sceneImages) ? [...turn.sceneImages] : [];
        const existingIdx = currentImages.findIndex((entry) => entry.id === imageMeta.id);
        if (existingIdx >= ChatView.#Zero) {
          currentImages[existingIdx] = imageMeta;
        } else {
          currentImages.push(imageMeta);
        }
        return { ...turn, sceneImages: currentImages };
      });
    }
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton();
  }

  /**
   * @param {object} imageMeta
   * @returns {void}
   */
  updateSceneImage(imageMeta) {
    if (
      imageMeta === null ||
      typeof imageMeta !== ChatView.#SceneImage.ObjectType ||
      typeof imageMeta.id !== ChatView.#StringType
    ) {
      return;
    }
    this.#openingSceneImages = this.#openingSceneImages.map((entry) =>
      entry.id === imageMeta.id ? imageMeta : entry,
    );
    this.#turns = this.#turns.map((turn) => {
      if (!Array.isArray(turn.sceneImages) || !turn.sceneImages.some((entry) => entry.id === imageMeta.id)) {
        return turn;
      }
      return {
        ...turn,
        sceneImages: turn.sceneImages.map((entry) => (entry.id === imageMeta.id ? imageMeta : entry)),
      };
    });
    if (this.#lightboxImageId === imageMeta.id) {
      this.#closeLightbox({ restoreFocus: false });
    }
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton();
  }

  /**
   * @param {string} imageId
   * @returns {void}
   */
  removeSceneImage(imageId) {
    if (typeof imageId !== ChatView.#StringType || imageId.length === ChatView.#Zero) {
      return;
    }
    this.#openingSceneImages = this.#openingSceneImages.filter((entry) => entry.id !== imageId);
    this.#turns = this.#turns.map((turn) => {
      if (!Array.isArray(turn.sceneImages) || !turn.sceneImages.some((entry) => entry.id === imageId)) {
        return turn;
      }
      return {
        ...turn,
        sceneImages: turn.sceneImages.filter((entry) => entry.id !== imageId),
      };
    });
    this.#expandedSceneImagePrompts.delete(imageId);
    if (this.#lightboxImageId === imageId) {
      this.#closeLightbox({ restoreFocus: false });
    }
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton();
  }

  /**
   * @param {number} sceneNumber
   * @param {{beforeImage?: object | null}} [options]
   * @returns {object | null}
   */
  getLatestSceneImageForScene(sceneNumber, { beforeImage = null } = {}) {
    if (!Number.isInteger(sceneNumber)) {
      return null;
    }
    const beforeId = beforeImage !== null &&
      typeof beforeImage === ChatView.#SceneImage.ObjectType &&
      typeof beforeImage.id === ChatView.#StringType
      ? beforeImage.id
      : null;
    const timelineImages = [];
    for (const openingImage of this.#openingSceneImages) {
      if (openingImage?.sceneNumber === sceneNumber) {
        timelineImages.push(openingImage);
      }
    }
    for (const turn of this.#turns) {
      if (!Array.isArray(turn.sceneImages)) {
        continue;
      }
      for (const turnImage of turn.sceneImages) {
        if (turnImage?.sceneNumber === sceneNumber) {
          timelineImages.push(turnImage);
        }
      }
    }
    if (beforeId === null) {
      return timelineImages.length > ChatView.#Zero
        ? timelineImages[timelineImages.length - ChatView.#One]
        : null;
    }
    const earlierImages = [];
    for (const entry of timelineImages) {
      if (entry.id === beforeId) {
        break;
      }
      earlierImages.push(entry);
    }
    if (earlierImages.length === ChatView.#Zero) {
      return null;
    }
    const preferredId = typeof beforeImage.usedPreviousSceneImageId === ChatView.#StringType &&
      beforeImage.usedPreviousSceneImageId.length > ChatView.#Zero
      ? beforeImage.usedPreviousSceneImageId
      : null;
    if (preferredId !== null) {
      const matchedPreferred = earlierImages.find((entry) => entry.id === preferredId) ?? null;
      if (matchedPreferred !== null) {
        return matchedPreferred;
      }
    }
    return earlierImages[earlierImages.length - ChatView.#One];
  }

  /**
   * @param {string} imageId
   * @returns {void}
   */
  focusSceneImageAction(imageId) {
    if (typeof imageId !== ChatView.#StringType || imageId.length === ChatView.#Zero) {
      return;
    }
    const targetBtn = this.#container.querySelector(`#${ChatView.#SceneImage.RegenBtnIdPrefix}${imageId}`);
    if (targetBtn !== null && typeof targetBtn.focus === ChatView.#FunctionType) {
      targetBtn.focus({ preventScroll: true });
    }
  }

  /**
   * @param {object} imageMeta
   * @param {HTMLElement | null} [triggerElement]
   * @returns {void}
   */
  openSceneImageLightbox(imageMeta, triggerElement = null) {
    if (
      this.#documentRef === null ||
      imageMeta === null ||
      typeof imageMeta !== ChatView.#SceneImage.ObjectType
    ) {
      return;
    }
    const cfg = ChatView.#SceneImage;
    this.#closeLightbox({ restoreFocus: false });

    const imageUrl = this.#sceneImageUrlBuilder !== null
      ? this.#sceneImageUrlBuilder(imageMeta.id, imageMeta.updatedAt ?? null)
      : ChatView.#EmptyText;

    const overlay = this.#documentRef.createElement(ChatView.#Tag.Div);
    overlay.className = cfg.LightboxClass;
    overlay.setAttribute(ChatView.#RoleAttr, cfg.DialogRole);
    overlay.setAttribute(cfg.AriaModalAttr, ChatView.#TrueText);
    overlay.setAttribute(ChatView.#AriaLabelAttr, cfg.ViewerAriaLabel);
    overlay.addEventListener(ChatView.#Event.Click, (event) => {
      if (event.target === overlay) {
        this.#closeLightbox();
      }
    });

    const panel = this.#documentRef.createElement(ChatView.#Tag.Div);
    panel.className = cfg.LightboxPanelClass;

    const header = this.#documentRef.createElement(ChatView.#Tag.Div);
    header.className = cfg.LightboxHeaderClass;
    const titleEl = this.#documentRef.createElement(ChatView.#Tag.Span);
    titleEl.className = cfg.TitleClass;
    titleEl.textContent = `${cfg.ScenePrefix}${imageMeta.sceneNumber}${cfg.SnapshotSuffix}`;

    const closeBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
    closeBtn.type = ChatView.#ButtonType;
    closeBtn.className = cfg.LightboxCloseClass;
    closeBtn.textContent = cfg.CloseViewerLabel;
    closeBtn.setAttribute(ChatView.#AriaLabelAttr, cfg.CloseViewerAriaLabel);
    closeBtn.addEventListener(ChatView.#Event.Click, () => {
      this.#closeLightbox();
    });
    header.append(titleEl, closeBtn);

    const imgEl = this.#documentRef.createElement(ChatView.#Tag.Img);
    imgEl.className = cfg.LightboxImgClass;
    imgEl.src = imageUrl;
    imgEl.alt = `${cfg.AltPrefix}${imageMeta.sceneNumber}${cfg.AltSuffix}`;

    panel.append(header, imgEl);

    if (typeof imageMeta.userFocus === ChatView.#StringType && imageMeta.userFocus.trim().length > ChatView.#Zero) {
      const focusEl = this.#documentRef.createElement(ChatView.#Tag.Paragraph);
      focusEl.className = cfg.FocusClass;
      focusEl.textContent = `${cfg.FocusPrefix}${imageMeta.userFocus.trim()}`;
      panel.append(focusEl);
    }

    const detailsEl = this.#documentRef.createElement(ChatView.#Tag.Details);
    detailsEl.className = cfg.LightboxDetailsClass;
    const summaryEl = this.#documentRef.createElement(ChatView.#Tag.Summary);
    summaryEl.textContent = cfg.PromptDetailsSummary;
    const promptBody = this.#documentRef.createElement(ChatView.#Tag.Paragraph);
    promptBody.className = cfg.PromptTextClass;
    promptBody.textContent = typeof imageMeta.prompt === ChatView.#StringType ? imageMeta.prompt : ChatView.#EmptyText;
    const metaEl = this.#documentRef.createElement(ChatView.#Tag.Paragraph);
    metaEl.className = cfg.MetaClass;
    metaEl.textContent = this.#buildSceneImageDetailsMeta(imageMeta);
    detailsEl.append(summaryEl, promptBody, metaEl);
    panel.append(detailsEl);

    overlay.append(panel);

    const host = this.#documentRef.body ?? this.#container;
    host.append(overlay);

    this.#lightboxOverlay = overlay;
    this.#lightboxImageId = imageMeta.id;
    this.#lightboxTrigger = triggerElement;

    if (typeof this.#documentRef.addEventListener === ChatView.#FunctionType) {
      this.#lightboxKeyHandler = (event) => {
        if (event.key === cfg.EscapeKey) {
          event.preventDefault();
          this.#closeLightbox();
        }
      };
      this.#documentRef.addEventListener(ChatView.#Event.Keydown, this.#lightboxKeyHandler);
    }

    if (typeof closeBtn.focus === ChatView.#FunctionType) {
      closeBtn.focus();
    }
  }

  /**
   * @param {boolean} loading
   * @returns {void}
   */
  setLoadingEarlier(loading) {
    this.#loadingEarlier = Boolean(loading);
    this.render();
  }

  /**
   * @param {boolean} busy
   * @returns {void}
   */
  setActionBusy(busy) {
    this.#actionBusy = Boolean(busy);
    this.render();
  }

  /**
   * @param {{userText?: string, userSpeakerName?: string, userCharacterId?: string | null, userSpeakerType?: string, oocNudge?: string | null, mode?: string, previewBeats?: Array<object> | null, regenerating?: boolean, continueScene?: boolean}} [options]
   * @returns {void}
   */
  startStreaming({
    userText = ChatView.#EmptyText,
    userSpeakerName = ChatView.#NarratorName,
    userCharacterId = null,
    userSpeakerType = ChatView.#NarratorType,
    oocNudge = null,
    mode = ChatView.#NormalMode,
    previewBeats = null,
    regenerating = false,
    continueScene = false,
  } = {}) {
    this.#clearEditState();
    this.#resetRegeneratingBeatState();
    this.#clearSelectionBar();
    this.#streamingBeatElements = new Map();
    this.#streamingListElement = null;
    this.#streamingPlaceholderCard = null;
    this.#streamingPlaceholderList = null;
    this.#regeneratingBeatContainer = null;
    this.#regeneratingBeatStatusElement = null;
    this.#regeneratingSegmentElements = new Map();
    this.#streamingState = {
      regenerating: Boolean(regenerating),
      continueScene: Boolean(continueScene),
      userText,
      userSpeakerName,
      userCharacterId,
      userSpeakerType,
      oocNudge,
      mode,
      previewBeats: Array.isArray(previewBeats) ? previewBeats : null,
      beats: [],
    };
    if (this.#streamingState.regenerating) {
      this.#renderPreservingScroll();
      this.#syncScrollBottomButton({ markUnreadIfAway: true });
    } else {
      this.render();
      this.scrollToBottom({ smooth: false });
    }
  }

  /**
   * @param {{beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string}} deltaPacket
   * @returns {void}
   */
  appendStreamDelta(deltaPacket) {
    if (!this.#hasCampaign || this.#streamingState === null || deltaPacket === null || typeof deltaPacket !== 'object') {
      return;
    }
    const beatIndex = Number.isInteger(deltaPacket.beatIndex) ? deltaPacket.beatIndex : ChatView.#Zero;
    const deltaText = typeof deltaPacket.delta === 'string' ? deltaPacket.delta : ChatView.#EmptyText;
    let beatEntry = this.#streamingState.beats[beatIndex];
    if (beatEntry === undefined) {
      beatEntry = {
        beatIndex,
        speakerType: deltaPacket.speakerType || ChatView.#NarratorType,
        slug: deltaPacket.slug || ChatView.#NarratorType,
        speakerName: deltaPacket.speakerName || ChatView.#NarratorName,
        text: deltaText,
      };
      this.#streamingState.beats[beatIndex] = beatEntry;

      if (this.#campaignType === ChatView.#CampaignType.Ensemble) {
        if (this.#streamingPlaceholderList !== null && this.#documentRef !== null) {
          if (this.#streamingPlaceholderCard !== null) {
            const speakerInfo = this.#classifySpeakerRole({
              speakerType: beatEntry.speakerType,
              characterId: null,
              slug: beatEntry.slug,
            });
            const cardClasses = [
              ChatView.#TurnCardClass,
              ChatView.#BeatCardClass,
              ChatView.#TurnRoleAssistantClass,
            ];
            this.#applySpeakerCardClasses(cardClasses, speakerInfo);
            cardClasses.push(ChatView.#TurnStreamingClass);
            this.#streamingPlaceholderCard.className = cardClasses.join(ChatView.#Space);
          }
          const rendered = this.#createBeatRow({
            speakerType: beatEntry.speakerType,
            characterId: null,
            slug: beatEntry.slug,
            speakerName: beatEntry.speakerName,
            text: beatEntry.text,
          });
          this.#streamingBeatElements.set(beatIndex, rendered.textElement);
          this.#streamingPlaceholderList.append(rendered.rowElement);
          this.#streamingPlaceholderCard = null;
          this.#streamingPlaceholderList = null;
        } else if (this.#documentRef !== null) {
          const continuationCard = this.#createStreamingAssistantCard(beatEntry, {
            isContinuation: true,
            headerText: null,
          });
          const streamTarget = this.#streamElement ?? this.#container;
          streamTarget.append(continuationCard);
        } else {
          this.render();
        }
      } else if (this.#streamingListElement !== null && this.#documentRef !== null) {
        const rendered = this.#createBeatRow({
          speakerType: beatEntry.speakerType,
          characterId: null,
          slug: beatEntry.slug,
          speakerName: beatEntry.speakerName,
          text: beatEntry.text,
        });
        this.#streamingBeatElements.set(beatIndex, rendered.textElement);
        this.#streamingListElement.append(rendered.rowElement);
      } else {
        this.render();
      }
    } else {
      beatEntry.text += deltaText;
      const textElement = this.#streamingBeatElements.get(beatIndex);
      if (textElement !== undefined) {
        BeatTextFormatter.renderInto(textElement, beatEntry.text, this.#documentRef);
      } else {
        this.render();
      }
    }
    this.#syncScrollBottomButton({ markUnreadIfAway: true });
  }

  /**
   * @param {number} beatIndex
   * @returns {void}
   */
  resetStreamFromBeat(beatIndex) {
    if (
      !this.#hasCampaign ||
      this.#streamingState === null ||
      !Number.isInteger(beatIndex) ||
      beatIndex < ChatView.#Zero
    ) {
      return;
    }
    const nextBeats = [];
    for (const beatEntry of this.#streamingState.beats) {
      if (beatEntry !== undefined && beatEntry.beatIndex < beatIndex) {
        nextBeats[beatEntry.beatIndex] = beatEntry;
      }
    }
    this.#streamingState.beats = nextBeats;
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton({ markUnreadIfAway: true });
  }

  /**
   * @returns {boolean}
   */
  isLastTurnStandalone() {
    return this.#findLastStandaloneAssistantTurn() !== null;
  }

  /**
   * @returns {boolean}
   */
  isLastTurnStandaloneContinue() {
    const standaloneTurn = this.#findLastStandaloneAssistantTurn();
    return ChatView.#isStandaloneContinueTurn(standaloneTurn);
  }

  /**
   * @returns {boolean}
   */
  isLastTurnFlashbackExit() {
    const standaloneTurn = this.#findLastStandaloneAssistantTurn();
    return ChatView.#isFlashbackExitTurn(standaloneTurn);
  }

  /**
   * @returns {string | null}
   */
  getLastStandaloneOocNudge() {
    const standaloneTurn = this.#findLastStandaloneAssistantTurn();
    if (standaloneTurn === null || typeof standaloneTurn.oocNudge !== 'string') {
      return null;
    }
    return standaloneTurn.oocNudge.trim().length > ChatView.#Zero ? standaloneTurn.oocNudge : null;
  }

  /**
   * @returns {boolean}
   */
  isLastTurnStandaloneEncounter() {
    return this.isLastTurnStandalone();
  }

  /**
   * @returns {string | null}
   */
  getLastStandaloneEncounterOocNudge() {
    return this.getLastStandaloneOocNudge();
  }

  /**
   * @returns {object | null}
   */
  #findLastStandaloneAssistantTurn() {
    if (this.#turns.length === ChatView.#Zero) {
      return null;
    }
    const lastTurn = this.#turns[this.#turns.length - ChatView.#One];
    const prevTurn = this.#turns.length >= ChatView.#Two
      ? this.#turns[this.#turns.length - ChatView.#Two]
      : null;
    return ChatView.#isStandaloneAssistantTail(lastTurn, prevTurn) ? lastTurn : null;
  }

  /**
   * @param {{userTurn: object | null, assistantTurn: object}} committedPair
   * @returns {void}
   */
  commitStream({ userTurn, assistantTurn }) {
    const wasRegenerating = this.#streamingState?.regenerating === true;
    this.#streamingState = null;
    this.#streamingBeatElements = new Map();
    this.#streamingListElement = null;
    this.#streamingPlaceholderCard = null;
    this.#streamingPlaceholderList = null;
    this.#regeneratingBeatContainer = null;
    this.#regeneratingBeatStatusElement = null;
    this.#regeneratingSegmentElements = new Map();

    const committedTurns = userTurn === null || userTurn === undefined
      ? [assistantTurn]
      : [userTurn, assistantTurn];
    const turnCount = committedTurns.length;
    if (wasRegenerating) {
      if (this.#turns.length >= turnCount) {
        this.#turns = [...this.#turns.slice(ChatView.#Zero, -turnCount), ...committedTurns];
      } else {
        this.#turns = committedTurns;
      }
    } else {
      this.#turns = [...this.#turns, ...committedTurns];
      this.#totalTurns += turnCount;
    }
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton({ markUnreadIfAway: true });
  }

  /**
   * @returns {void}
   */
  clearStreaming() {
    this.#streamingState = null;
    this.#streamingBeatElements = new Map();
    this.#streamingListElement = null;
    this.#streamingPlaceholderCard = null;
    this.#streamingPlaceholderList = null;
    this.#regeneratingBeatContainer = null;
    this.#regeneratingBeatStatusElement = null;
    this.#regeneratingSegmentElements = new Map();
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton();
  }

  /**
   * @param {object} updatedTurn
   * @returns {void}
   */
  replaceTurn(updatedTurn) {
    if (updatedTurn === null || typeof updatedTurn !== 'object') {
      return;
    }
    this.#turns = this.#turns.map((turn) => (turn.id === updatedTurn.id ? updatedTurn : turn));
    if (this.#editingTurnId === updatedTurn.id) {
      this.#clearEditState();
    }
    if (this.#regeneratingBeatState !== null && this.#regeneratingBeatState.turnId === updatedTurn.id) {
      this.#resetRegeneratingBeatState();
    }
    this.#clearSelectionBar();
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton();
  }

  /**
   * @returns {boolean}
   */
  isBusy() {
    return this.#isCardActionDisabled();
  }

  /**
   * @returns {boolean}
   */
  isRegeneratingBeat() {
    return this.#regeneratingBeatState !== null;
  }

  /**
   * @param {string} beatId
   * @returns {{turnId: string, beatId: string, speakerName: string, isNarratorSegment: boolean, replacingBeatIds: Array<string>} | null}
   */
  getRegenerableBeatTarget(beatId) {
    if (
      !this.#hasCampaign ||
      this.#campaignType !== ChatView.#CampaignType.Ensemble ||
      typeof beatId !== ChatView.#StringType ||
      beatId.trim().length === ChatView.#Zero ||
      this.#turns.length === ChatView.#Zero
    ) {
      return null;
    }
    const lastTurn = this.#turns[this.#turns.length - ChatView.#One];
    const prevTurn = this.#turns.length >= ChatView.#Two
      ? this.#turns[this.#turns.length - ChatView.#Two]
      : null;
    const isPairTail =
      lastTurn !== null &&
      lastTurn.role === ChatView.#AssistantRole &&
      prevTurn !== null &&
      prevTurn.role === ChatView.#UserRole;
    if (
      (!isPairTail && !ChatView.#isStandaloneAssistantTail(lastTurn, prevTurn)) ||
      ChatView.#isFlashbackExitTurn(lastTurn) ||
      !Array.isArray(lastTurn.beats) ||
      lastTurn.beats.length <= ChatView.#One
    ) {
      return null;
    }
    const targetBeat = lastTurn.beats.find((beat) => beat.id === beatId) ?? null;
    if (!ChatView.#isEligibleBeatForRegenerate(targetBeat)) {
      return null;
    }
    const isNarratorSegment = targetBeat.speakerType === ChatView.#NarratorType;
    const replacingBeatIds = [];
    if (isNarratorSegment) {
      const rawFirstCastIndex = lastTurn.beats.findIndex((beat) => ChatView.#isCastCharacterBeat(beat));
      const firstCastIndex = rawFirstCastIndex < ChatView.#Zero ? lastTurn.beats.length : rawFirstCastIndex;
      for (let beatIdx = ChatView.#Zero; beatIdx < firstCastIndex; beatIdx += ChatView.#One) {
        const candidateBeat = lastTurn.beats[beatIdx];
        if (
          typeof candidateBeat?.id === ChatView.#StringType &&
          candidateBeat.id.length > ChatView.#Zero &&
          candidateBeat.id !== beatId
        ) {
          replacingBeatIds.push(candidateBeat.id);
        }
      }
    }
    const speakerName =
      typeof targetBeat.speakerName === ChatView.#StringType &&
      targetBeat.speakerName.trim().length > ChatView.#Zero
        ? targetBeat.speakerName.trim()
        : (isNarratorSegment ? ChatView.#NarratorName : ChatView.#DefaultSpeakerName);
    return {
      turnId: lastTurn.id,
      beatId,
      speakerName,
      isNarratorSegment,
      replacingBeatIds,
    };
  }

  /**
   * @param {string} turnId
   * @param {string} beatId
   * @param {{speakerName?: string | null, isNarratorSegment?: boolean, replacingBeatIds?: Array<string> | Set<string>}} [options]
   * @returns {void}
   */
  startBeatRegenerating(
    turnId,
    beatId,
    { speakerName = null, isNarratorSegment = false, replacingBeatIds = [] } = {},
  ) {
    if (
      !this.#hasCampaign ||
      typeof turnId !== ChatView.#StringType ||
      turnId.trim().length === ChatView.#Zero ||
      typeof beatId !== ChatView.#StringType ||
      beatId.trim().length === ChatView.#Zero
    ) {
      return;
    }
    this.#clearEditState();
    this.#clearSelectionBar();
    const replacingSet = new Set();
    if (Array.isArray(replacingBeatIds) || replacingBeatIds instanceof Set) {
      for (const replacingId of replacingBeatIds) {
        if (
          typeof replacingId === ChatView.#StringType &&
          replacingId.length > ChatView.#Zero &&
          replacingId !== beatId
        ) {
          replacingSet.add(replacingId);
        }
      }
    }
    const matchingTurn = this.#turns.find((turn) => turn.id === turnId) ?? null;
    const matchingBeat = Array.isArray(matchingTurn?.beats)
      ? matchingTurn.beats.find((beat) => beat.id === beatId) ?? null
      : null;
    const resolvedSpeakerName =
      typeof speakerName === ChatView.#StringType && speakerName.trim().length > ChatView.#Zero
        ? speakerName.trim()
        : (typeof matchingBeat?.speakerName === ChatView.#StringType &&
            matchingBeat.speakerName.trim().length > ChatView.#Zero
            ? matchingBeat.speakerName.trim()
            : (isNarratorSegment ? ChatView.#NarratorName : ChatView.#DefaultSpeakerName));
    const resolvedSpeakerType =
      typeof matchingBeat?.speakerType === ChatView.#StringType && matchingBeat.speakerType.length > ChatView.#Zero
        ? matchingBeat.speakerType
        : (isNarratorSegment ? ChatView.#NarratorType : ChatView.#CharacterType);
    this.#regeneratingBeatState = {
      turnId,
      beatId,
      speakerType: resolvedSpeakerType,
      characterId: matchingBeat?.characterId ?? null,
      speakerName: resolvedSpeakerName,
      phaseText: ChatView.#RegeneratingReplyStatusText,
      segments: [],
      isNarratorSegment: Boolean(isNarratorSegment),
      replacingBeatIds: replacingSet,
    };
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton({ markUnreadIfAway: true });
  }

  /**
   * @param {string} phaseText
   * @returns {void}
   */
  updateBeatRegeneratingPhase(phaseText) {
    if (this.#regeneratingBeatState === null) {
      return;
    }
    if (typeof phaseText === ChatView.#StringType && phaseText.trim().length > ChatView.#Zero) {
      this.#regeneratingBeatState.phaseText = phaseText.trim();
    }
    if (this.#regeneratingBeatState.segments.length === ChatView.#Zero) {
      if (this.#regeneratingBeatStatusElement !== null) {
        this.#regeneratingBeatStatusElement.textContent = this.#regeneratingBeatState.phaseText;
      } else {
        this.#renderPreservingScroll();
      }
    }
    this.#syncScrollBottomButton({ markUnreadIfAway: true });
  }

  /**
   * @param {{beatIndex?: number, speakerType?: string, speakerName?: string, delta?: string}} deltaPacket
   * @returns {void}
   */
  appendBeatRegeneratingDelta(deltaPacket) {
    if (
      !this.#hasCampaign ||
      this.#regeneratingBeatState === null ||
      deltaPacket === null ||
      typeof deltaPacket !== 'object'
    ) {
      return;
    }
    const beatIndex = Number.isInteger(deltaPacket.beatIndex) ? deltaPacket.beatIndex : ChatView.#Zero;
    const speakerType =
      typeof deltaPacket.speakerType === ChatView.#StringType && deltaPacket.speakerType.length > ChatView.#Zero
        ? deltaPacket.speakerType
        : ChatView.#NarratorType;
    const speakerName =
      typeof deltaPacket.speakerName === ChatView.#StringType && deltaPacket.speakerName.length > ChatView.#Zero
        ? deltaPacket.speakerName
        : this.#regeneratingBeatState.speakerName;
    const deltaText = typeof deltaPacket.delta === ChatView.#StringType ? deltaPacket.delta : ChatView.#EmptyText;

    const existingSegment =
      this.#regeneratingBeatState.segments.find((segment) => segment.beatIndex === beatIndex) ?? null;
    if (existingSegment === null) {
      this.#regeneratingBeatState.segments.push({
        beatIndex,
        speakerType,
        speakerName,
        text: deltaText,
      });
      this.#regeneratingBeatState.segments.sort((leftSeg, rightSeg) => leftSeg.beatIndex - rightSeg.beatIndex);
      if (this.#regeneratingBeatContainer !== null && this.#documentRef !== null) {
        this.#populateRegeneratingBeatContainer();
      } else {
        this.#renderPreservingScroll();
      }
      this.#syncScrollBottomButton({ markUnreadIfAway: true });
      return;
    }
    existingSegment.text += deltaText;
    const proseElement = this.#regeneratingSegmentElements.get(beatIndex);
    if (proseElement !== undefined && this.#documentRef !== null) {
      BeatTextFormatter.renderInto(proseElement, existingSegment.text, this.#documentRef);
    } else {
      this.#renderPreservingScroll();
    }
    this.#syncScrollBottomButton({ markUnreadIfAway: true });
  }

  /**
   * @returns {void}
   */
  resetBeatRegenerating() {
    if (this.#regeneratingBeatState === null) {
      return;
    }
    this.#regeneratingBeatState.segments = [];
    this.#regeneratingBeatState.phaseText = ChatView.#RetryingReplyStatusText;
    this.#regeneratingSegmentElements = new Map();
    if (this.#regeneratingBeatContainer !== null && this.#documentRef !== null) {
      this.#populateRegeneratingBeatContainer();
    } else {
      this.#renderPreservingScroll();
    }
    this.#syncScrollBottomButton({ markUnreadIfAway: true });
  }

  /**
   * @returns {void}
   */
  clearBeatRegenerating() {
    this.#resetRegeneratingBeatState();
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton();
  }

  /**
   * @param {object} updatedTurn
   * @returns {void}
   */
  commitBeatRegenerating(updatedTurn) {
    this.#resetRegeneratingBeatState();
    if (updatedTurn !== null && typeof updatedTurn === 'object') {
      this.replaceTurn(updatedTurn);
      this.#syncScrollBottomButton({ markUnreadIfAway: true });
      return;
    }
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton({ markUnreadIfAway: true });
  }

  /**
   * @param {number} [count]
   * @returns {void}
   */
  removeLastTurns(count = ChatView.#Two) {
    const removeCount = count === ChatView.#One ? ChatView.#One : ChatView.#Two;
    if (this.#turns.length >= removeCount) {
      this.#turns = this.#turns.slice(ChatView.#Zero, -removeCount);
    } else {
      this.#turns = [];
    }
    this.#totalTurns = Math.max(ChatView.#Zero, this.#totalTurns - removeCount);
    this.#clearEditState();
    this.#clearSelectionBar();
    this.#renderPreservingScroll();
    this.#syncScrollBottomButton();
  }

  /**
   * @param {string} turnId
   * @returns {boolean}
   */
  hasTurn(turnId) {
    return typeof turnId === ChatView.#StringType && this.#turns.some((turn) => turn.id === turnId);
  }

  /**
   * @returns {string | null}
   */
  getLastTurnId() {
    if (this.#turns.length === ChatView.#Zero) {
      return null;
    }
    const lastTurn = this.#turns[this.#turns.length - ChatView.#One];
    return typeof lastTurn?.id === ChatView.#StringType && lastTurn.id.length > ChatView.#Zero
      ? lastTurn.id
      : null;
  }

  /**
   * @param {string} turnId
   * @param {{beatId?: string | null}} [options]
   * @returns {boolean}
   */
  scrollToTurn(turnId, options = {}) {
    if (typeof turnId !== ChatView.#StringType || turnId.trim().length === ChatView.#Zero) {
      return false;
    }
    const normalizedBeatId = typeof options?.beatId === ChatView.#StringType && options.beatId.trim().length > ChatView.#Zero
      ? options.beatId.trim()
      : null;
    const cards = this.#container.querySelectorAll(ChatView.#TurnCardSelector);
    let fallbackTarget = null;
    let exactTarget = null;
    for (const card of cards) {
      if (card.getAttribute(ChatView.#DataTurnIdAttr) !== turnId) {
        continue;
      }
      if (fallbackTarget === null) {
        fallbackTarget = card;
      }
      if (normalizedBeatId !== null && card.getAttribute(ChatView.#DataBeatIdAttr) === normalizedBeatId) {
        exactTarget = card;
        break;
      }
    }
    const target = exactTarget ?? fallbackTarget;
    if (target === null) {
      return false;
    }
    this.#clearTurnHighlight();
    this.#clearSmoothScrollTracking();
    if (typeof target.scrollIntoView === ChatView.#FunctionType) {
      target.scrollIntoView({
        behavior: ChatView.#ScrollBehaviorSmooth,
        block: ChatView.#ScrollBlockCenter,
      });
    }
    target.classList.add(ChatView.#TurnCardHighlightedClass);
    this.#highlightedElement = target;
    this.#highlightTimer = setTimeout(() => {
      this.#clearTurnHighlight();
    }, this.#highlightDurationMs);
    if (typeof this.#highlightTimer?.unref === ChatView.#FunctionType) {
      this.#highlightTimer.unref();
    }
    this.#syncScrollBottomButton();
    return true;
  }

  /**
   * @returns {boolean}
   */
  isLightboxOpen() {
    return this.#lightboxOverlay !== null;
  }

  /**
   * @returns {void}
   */
  syncScrollIndicator() {
    this.#syncScrollBottomButton();
  }

  /**
   * @param {{smooth?: boolean}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  scrollToBottom(options = {}) {
    ChatView.#validatePlainOptions(
      options,
      ChatView.#OptionValidation.ScrollAllowedKeys,
      ChatView.#OptionValidation.ScrollPlainObjectError,
      ChatView.#OptionValidation.UnknownScrollOptionPrefix,
    );
    const { smooth = false } = options;
    if (typeof smooth !== ChatView.#OptionValidation.BooleanType) {
      throw new TypeError(ChatView.#OptionValidation.SmoothBooleanError);
    }
    this.#hasUnreadBelow = false;
    const targetTop = Number(this.#container.scrollHeight ?? ChatView.#Zero);
    const prefersReducedMotion =
      typeof this.#windowRef?.matchMedia === ChatView.#FunctionType &&
      this.#windowRef.matchMedia(ChatView.#ScrollUi.ReducedMotionQuery)?.matches === true;
    const shouldSmoothScroll =
      smooth &&
      !prefersReducedMotion &&
      typeof this.#container.scrollTo === ChatView.#FunctionType;
    if (shouldSmoothScroll && this.#distanceFromBottom() > ChatView.#Zero) {
      this.#clearSmoothScrollTracking();
      this.#smoothScrollTargetTop = targetTop;
      this.#lastSmoothScrollTop = Number(this.#container.scrollTop ?? ChatView.#Zero);
      this.#smoothScrollSettleTimer = setTimeout(() => {
        this.#smoothScrollSettleTimer = null;
        if (this.#smoothScrollTargetTop !== null) {
          this.#smoothScrollTargetTop = null;
          this.#syncScrollBottomButton();
        }
      }, ChatView.#ScrollUi.SmoothScrollSettleMs);
      if (typeof this.#smoothScrollSettleTimer?.unref === ChatView.#FunctionType) {
        this.#smoothScrollSettleTimer.unref();
      }
      this.#container.scrollTo({
        top: targetTop,
        behavior: ChatView.#ScrollBehaviorSmooth,
      });
    } else {
      this.#clearSmoothScrollTracking();
      if (!shouldSmoothScroll && typeof this.#container.scrollHeight === ChatView.#NumberType) {
        this.#container.scrollTop = this.#container.scrollHeight;
      }
    }
    this.#applyHiddenScrollButtonState();
  }

  /**
   * @returns {void}
   */
  destroy() {
    this.#clearTurnHighlight();
    this.#closeLightbox({ restoreFocus: false });
    this.#clearSmoothScrollTracking();
    if (
      this.#containerScrollHandler !== null &&
      typeof this.#container.removeEventListener === ChatView.#FunctionType
    ) {
      this.#container.removeEventListener(ChatView.#ScrollUi.ScrollEvent, this.#containerScrollHandler);
    }
    this.#containerScrollHandler = null;
    if (
      this.#containerScrollEndHandler !== null &&
      typeof this.#container.removeEventListener === ChatView.#FunctionType
    ) {
      this.#container.removeEventListener(ChatView.#ScrollUi.ScrollEndEvent, this.#containerScrollEndHandler);
    }
    this.#containerScrollEndHandler = null;
    if (
      this.#scrollBottomClickHandler !== null &&
      this.#scrollBottomButton !== null &&
      typeof this.#scrollBottomButton.removeEventListener === ChatView.#FunctionType
    ) {
      this.#scrollBottomButton.removeEventListener(ChatView.#Event.Click, this.#scrollBottomClickHandler);
    }
    this.#scrollBottomClickHandler = null;
    if (
      this.#selectionChangeHandler !== null &&
      this.#documentRef !== null &&
      typeof this.#documentRef.removeEventListener === ChatView.#FunctionType
    ) {
      this.#documentRef.removeEventListener(
        ChatView.#Event.SelectionChange,
        this.#selectionChangeHandler,
      );
    }
    this.#selectionChangeHandler = null;
    if (
      this.#selectionPointerHandler !== null &&
      typeof this.#container.removeEventListener === ChatView.#FunctionType
    ) {
      this.#container.removeEventListener(ChatView.#Event.MouseUp, this.#selectionPointerHandler);
      this.#container.removeEventListener(ChatView.#Event.Keyup, this.#selectionPointerHandler);
    }
    this.#selectionPointerHandler = null;
    if (
      this.#selectionBarMousedownHandler !== null &&
      this.#selectionBarElement !== null &&
      typeof this.#selectionBarElement.removeEventListener === ChatView.#FunctionType
    ) {
      this.#selectionBarElement.removeEventListener(
        ChatView.#Event.MouseDown,
        this.#selectionBarMousedownHandler,
      );
    }
    this.#selectionBarMousedownHandler = null;
    this.#clearSelectionBar();
  }

  /**
   * @returns {void}
   */
  #renderPreservingScroll() {
    this.#clearSmoothScrollTracking();
    const previousTop = Number(this.#container.scrollTop ?? ChatView.#Zero);
    this.render();
    if (Number.isFinite(previousTop)) {
      this.#container.scrollTop = previousTop;
    }
    this.#syncScrollBottomButton();
  }

  /**
   * @param {{restoreFocus?: boolean}} [options]
   * @returns {void}
   */
  #closeLightbox({ restoreFocus = true } = {}) {
    if (
      this.#lightboxKeyHandler !== null &&
      this.#documentRef !== null &&
      typeof this.#documentRef.removeEventListener === ChatView.#FunctionType
    ) {
      this.#documentRef.removeEventListener(ChatView.#Event.Keydown, this.#lightboxKeyHandler);
    }
    this.#lightboxKeyHandler = null;

    const overlay = this.#lightboxOverlay;
    this.#lightboxOverlay = null;
    this.#lightboxImageId = null;
    if (overlay !== null) {
      if (typeof overlay.remove === ChatView.#FunctionType) {
        overlay.remove();
      } else if (
        overlay.parentNode !== null &&
        typeof overlay.parentNode.replaceChildren === ChatView.#FunctionType
      ) {
        const remaining = Array.from(overlay.parentNode.children).filter((child) => child !== overlay);
        overlay.parentNode.replaceChildren(...remaining);
      }
    }

    const trigger = this.#lightboxTrigger;
    this.#lightboxTrigger = null;
    if (restoreFocus && trigger !== null && typeof trigger.focus === ChatView.#FunctionType) {
      trigger.focus();
    }
  }

  /**
   * @param {object} imageMeta
   * @returns {string}
   */
  #buildSceneImageDetailsMeta(imageMeta) {
    const cfg = ChatView.#SceneImage;
    const parts = [];
    if (typeof imageMeta.model === ChatView.#StringType && imageMeta.model.trim().length > ChatView.#Zero) {
      parts.push(`${cfg.ModelPrefix}${imageMeta.model.trim()}`);
    }
    if (typeof imageMeta.aspectRatio === ChatView.#StringType && imageMeta.aspectRatio.trim().length > ChatView.#Zero) {
      parts.push(`${cfg.AspectPrefix}${imageMeta.aspectRatio.trim()}`);
    }
    if (typeof imageMeta.stylePreset === ChatView.#StringType && imageMeta.stylePreset.trim().length > ChatView.#Zero) {
      parts.push(`${cfg.StylePrefix}${imageMeta.stylePreset.trim()}`);
    }
    if (imageMeta.safeFraming === true) {
      parts.push(cfg.SafeLabel);
    }
    if (Array.isArray(imageMeta.referenceCharacterIds) && imageMeta.referenceCharacterIds.length > ChatView.#Zero) {
      const refNames = imageMeta.referenceCharacterIds.map((charId) => {
        const matched = this.#charactersById.get(charId);
        return matched !== undefined && typeof matched.name === ChatView.#StringType
          ? matched.name
          : charId;
      });
      parts.push(`${cfg.RefsPrefix}${refNames.join(cfg.CommaSpace)}`);
    }
    return parts.join(ChatView.#SceneChangeSeparator);
  }

  /**
   * @param {object} imageMeta
   * @returns {HTMLElement}
   */
  #createSceneImageCard(imageMeta) {
    const cfg = ChatView.#SceneImage;
    const figure = this.#documentRef.createElement(ChatView.#Tag.Figure);
    figure.className = cfg.CardClass;
    figure.setAttribute(cfg.DataImageIdAttr, String(imageMeta.id));
    figure.setAttribute(
      cfg.DataImageTurnIdAttr,
      typeof imageMeta.turnId === ChatView.#StringType ? imageMeta.turnId : ChatView.#EmptyText,
    );

    const header = this.#documentRef.createElement(ChatView.#Tag.Figcaption);
    header.className = cfg.HeaderClass;

    const titleEl = this.#documentRef.createElement(ChatView.#Tag.Span);
    titleEl.className = cfg.TitleClass;
    titleEl.textContent = `${cfg.ScenePrefix}${imageMeta.sceneNumber}${cfg.SnapshotSuffix}`;
    header.append(titleEl);

    if (typeof imageMeta.userFocus === ChatView.#StringType && imageMeta.userFocus.trim().length > ChatView.#Zero) {
      const focusEl = this.#documentRef.createElement(ChatView.#Tag.Span);
      focusEl.className = cfg.FocusClass;
      focusEl.textContent = `${cfg.FocusPrefix}${imageMeta.userFocus.trim()}`;
      header.append(focusEl);
    }
    figure.append(header);

    const imageUrl = this.#sceneImageUrlBuilder !== null
      ? this.#sceneImageUrlBuilder(imageMeta.id, imageMeta.updatedAt ?? null)
      : ChatView.#EmptyText;

    const mediaBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
    mediaBtn.type = ChatView.#ButtonType;
    mediaBtn.className = cfg.MediaBtnClass;
    mediaBtn.setAttribute(ChatView.#AriaLabelAttr, cfg.OpenFullSizeLabel);
    mediaBtn.addEventListener(ChatView.#Event.Click, () => {
      this.openSceneImageLightbox(imageMeta, mediaBtn);
    });

    const imgEl = this.#documentRef.createElement(ChatView.#Tag.Img);
    imgEl.className = cfg.MediaImgClass;
    imgEl.src = imageUrl;
    imgEl.alt = `${cfg.AltPrefix}${imageMeta.sceneNumber}${cfg.AltSuffix}`;
    mediaBtn.append(imgEl);
    figure.append(mediaBtn);

    const actionsRow = this.#documentRef.createElement(ChatView.#Tag.Div);
    actionsRow.className = cfg.ActionsClass;

    const isExpanded = this.#expandedSceneImagePrompts.has(imageMeta.id);
    const toggleId = `${cfg.PromptToggleIdPrefix}${imageMeta.id}`;
    const panelId = `${cfg.PromptPanelIdPrefix}${imageMeta.id}`;

    const promptBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
    promptBtn.id = toggleId;
    promptBtn.type = ChatView.#ButtonType;
    promptBtn.className = ChatView.#ButtonGhostCompactClass;
    promptBtn.textContent = cfg.PromptButtonText;
    promptBtn.setAttribute(cfg.AriaExpandedAttr, String(isExpanded));
    promptBtn.setAttribute(cfg.AriaControlsAttr, panelId);
    promptBtn.addEventListener(ChatView.#Event.Click, () => {
      if (this.#expandedSceneImagePrompts.has(imageMeta.id)) {
        this.#expandedSceneImagePrompts.delete(imageMeta.id);
      } else {
        this.#expandedSceneImagePrompts.add(imageMeta.id);
      }
      this.#renderPreservingScroll();
      const restoredBtn = this.#container.querySelector(`#${toggleId}`);
      if (restoredBtn !== null && typeof restoredBtn.focus === ChatView.#FunctionType) {
        restoredBtn.focus({ preventScroll: true });
      }
    });
    actionsRow.append(promptBtn);

    const isDisabled = this.#isTurnStreamingOrBusy();

    if (this.#onRegenerateSceneImage !== null) {
      const regenBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
      regenBtn.id = `${cfg.RegenBtnIdPrefix}${imageMeta.id}`;
      regenBtn.type = ChatView.#ButtonType;
      regenBtn.className = ChatView.#ButtonSecondaryCompactClass;
      regenBtn.textContent = cfg.RegenerateButtonText;
      regenBtn.disabled = isDisabled;
      regenBtn.addEventListener(ChatView.#Event.Click, () => {
        if (!this.#isTurnStreamingOrBusy()) {
          this.#onRegenerateSceneImage(imageMeta, regenBtn);
        }
      });
      actionsRow.append(regenBtn);
    }

    const downloadLink = this.#documentRef.createElement(ChatView.#Tag.Anchor);
    downloadLink.className = ChatView.#ButtonGhostCompactClass;
    downloadLink.href = imageUrl;
    const ext = imageMeta.mimeType === cfg.WebpMime
      ? cfg.WebpExt
      : (imageMeta.mimeType === cfg.PngMime ? cfg.PngExt : cfg.JpgExt);
    downloadLink.setAttribute(
      cfg.DownloadAttr,
      `${cfg.FilePrefix}${imageMeta.sceneNumber}${cfg.Hyphen}${imageMeta.id}${cfg.Dot}${ext}`,
    );
    downloadLink.textContent = cfg.DownloadButtonText;
    actionsRow.append(downloadLink);

    if (this.#onDeleteSceneImage !== null) {
      const deleteBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
      deleteBtn.type = ChatView.#ButtonType;
      deleteBtn.className = ChatView.#ButtonDangerCompactClass;
      deleteBtn.textContent = cfg.DeleteButtonText;
      deleteBtn.disabled = isDisabled;
      deleteBtn.addEventListener(ChatView.#Event.Click, () => {
        if (!this.#isTurnStreamingOrBusy()) {
          this.#onDeleteSceneImage(imageMeta);
        }
      });
      actionsRow.append(deleteBtn);
    }

    figure.append(actionsRow);

    if (isExpanded) {
      const promptPanel = this.#documentRef.createElement(ChatView.#Tag.Div);
      promptPanel.id = panelId;
      promptPanel.className = cfg.PromptPanelClass;

      const promptText = this.#documentRef.createElement(ChatView.#Tag.Paragraph);
      promptText.className = cfg.PromptTextClass;
      promptText.textContent = typeof imageMeta.prompt === ChatView.#StringType ? imageMeta.prompt : ChatView.#EmptyText;

      const metaLine = this.#documentRef.createElement(ChatView.#Tag.Paragraph);
      metaLine.className = cfg.MetaClass;
      metaLine.textContent = this.#buildSceneImageDetailsMeta(imageMeta);

      promptPanel.append(promptText, metaLine);
      figure.append(promptPanel);
    }

    return figure;
  }

  /**
   * @returns {void}
   */
  #clearTurnHighlight() {
    if (this.#highlightTimer !== null) {
      clearTimeout(this.#highlightTimer);
      this.#highlightTimer = null;
    }
    if (this.#highlightedElement !== null) {
      this.#highlightedElement.classList.remove(ChatView.#TurnCardHighlightedClass);
      this.#highlightedElement = null;
    }
  }

  /**
   * @returns {void}
   */
  render() {
    this.#clearTurnHighlight();
    if (this.#documentRef === null) {
      return;
    }

    this.#streamingBeatElements = new Map();
    this.#streamingListElement = null;
    this.#streamingPlaceholderCard = null;
    this.#streamingPlaceholderList = null;
    this.#regeneratingBeatContainer = null;
    this.#regeneratingBeatStatusElement = null;
    this.#regeneratingSegmentElements = new Map();

    const nodes = [];

    if (!this.#hasCampaign) {
      const emptyBox = this.#documentRef.createElement('div');
      emptyBox.className = 'empty-state';
      const title = this.#documentRef.createElement('h2');
      title.className = 'empty-state-title';
      title.textContent = 'No campaign selected';
      const copy = this.#documentRef.createElement('p');
      copy.className = 'empty-state-copy';
      copy.textContent = 'Create a new campaign from the top bar to start playing.';
      emptyBox.append(title, copy);
      this.#renderStreamNodes([emptyBox]);
      return;
    }

    if (this.#turns.length > 0 || this.#nextCursor !== null) {
      const historyBar = this.#documentRef.createElement('div');
      historyBar.className = 'chat-history-bar';

      const countLabel = this.#documentRef.createElement('span');
      countLabel.className = 'item-meta';
      countLabel.textContent = `Showing ${this.#turns.length} of ${this.#totalTurns} turns`;
      historyBar.append(countLabel);

      if (this.#nextCursor !== null) {
        const loadButton = this.#documentRef.createElement('button');
        loadButton.type = 'button';
        loadButton.className = this.#loadingEarlier ? 'btn btn-secondary btn-compact is-loading' : 'btn btn-secondary btn-compact';
        loadButton.disabled = this.#loadingEarlier;
        loadButton.textContent = this.#loadingEarlier ? 'Loading earlier...' : 'Load earlier';
        loadButton.addEventListener('click', () => {
          if (!this.#loadingEarlier) {
            void this.#onLoadEarlier();
          }
        });
        historyBar.append(loadButton);
      }

      nodes.push(historyBar);
    }

    if (this.#turns.length === 0 && this.#streamingState === null) {
      const emptyBox = this.#documentRef.createElement('div');
      emptyBox.className = 'empty-state';
      const title = this.#documentRef.createElement('h2');
      title.className = 'empty-state-title';
      title.textContent = 'Opening scene';
      const copy = this.#documentRef.createElement('p');
      copy.className = 'empty-state-copy';
      copy.textContent = 'Add cast members in the Inspector or send your opening action below.';
      emptyBox.append(title, copy);
      nodes.push(emptyBox);
      if (this.#nextCursor === null && this.#openingSceneImages.length > ChatView.#Zero) {
        for (const openingImage of this.#openingSceneImages) {
          nodes.push(this.#createSceneImageCard(openingImage));
        }
      }
      this.#renderStreamNodes(nodes);
      return;
    }

    if (this.#nextCursor === null && this.#openingSceneImages.length > ChatView.#Zero) {
      for (const openingImage of this.#openingSceneImages) {
        nodes.push(this.#createSceneImageCard(openingImage));
      }
    }

    const visibleTurns = this.#streamingState?.regenerating === true && this.#turns.length > 0 && this.#turns[this.#turns.length - 1].role === ChatView.#AssistantRole
      ? this.#turns.slice(0, -1)
      : this.#turns;

    const lastVisibleTurn = visibleTurns.length > ChatView.#Zero
      ? visibleTurns[visibleTurns.length - ChatView.#One]
      : null;
    const previousVisibleTurn = visibleTurns.length >= ChatView.#Two
      ? visibleTurns[visibleTurns.length - ChatView.#Two]
      : null;
    const isPairTail =
      lastVisibleTurn !== null &&
      lastVisibleTurn.role === ChatView.#AssistantRole &&
      previousVisibleTurn !== null &&
      previousVisibleTurn.role === ChatView.#UserRole;
    const canRegenerateOrDeleteLast =
      isPairTail || ChatView.#isStandaloneAssistantTail(lastVisibleTurn, previousVisibleTurn);

    const isEnsemble = this.#campaignType === ChatView.#CampaignType.Ensemble;
    const annotations = SceneChangeSummary.buildTimelineAnnotations(visibleTurns, {
      currentSceneState: this.#currentSceneState,
      liveEncounterNpcs: this.#liveEncounterNpcs,
      charactersById: this.#charactersById,
    });

    for (const turn of visibleTurns) {
      const annotation = annotations.get(String(turn.id)) ?? null;
      if (annotation !== null && annotation.sceneDivider !== null) {
        const divider = this.#documentRef.createElement(ChatView.#Tag.Div);
        divider.className = ChatView.#SceneDividerClass;
        divider.setAttribute(ChatView.#RoleAttr, ChatView.#SeparatorRole);
        divider.setAttribute(ChatView.#AriaLabelAttr, annotation.sceneDivider);
        const dividerLabel = this.#documentRef.createElement(ChatView.#Tag.Span);
        dividerLabel.textContent = annotation.sceneDivider;
        divider.append(dividerLabel);
        nodes.push(divider);
      }

      const roleClass = turn.role === ChatView.#UserRole
        ? ChatView.#TurnRoleUserClass
        : ChatView.#TurnRoleAssistantClass;
      const beats = Array.isArray(turn.beats) && turn.beats.length > ChatView.#Zero
        ? turn.beats
        : [{
            id: null,
            speakerType: turn.role === ChatView.#UserRole ? ChatView.#PlayerType : ChatView.#NarratorType,
            characterId: null,
            speakerName: turn.role === ChatView.#UserRole ? ChatView.#PlayerDisplayName : ChatView.#NarratorName,
            text: turn.rawText ?? ChatView.#EmptyText,
          }];
      const isLatestRegenerableTurn = canRegenerateOrDeleteLast && turn.id === lastVisibleTurn.id;
      const showTurnActions =
        isLatestRegenerableTurn &&
        this.#streamingState === null &&
        this.#regeneratingBeatState === null;
      const isFlashbackTurn = turn.flashbackId !== null && turn.flashbackId !== undefined;
      const hideRegenerate = ChatView.#isFlashbackExitTurn(turn);
      const showBeatRegenerateButtons =
        isLatestRegenerableTurn &&
        this.#streamingState === null &&
        !hideRegenerate &&
        isEnsemble &&
        beats.length > ChatView.#One;

      const showOocPill =
        turn.role === ChatView.#UserRole ||
        (turn.role === ChatView.#AssistantRole && turn.mode === ChatView.#EncounterMode) ||
        ChatView.#isStandaloneContinueTurn(turn);

      if (isEnsemble) {
        for (let beatIndex = ChatView.#Zero; beatIndex < beats.length; beatIndex += ChatView.#One) {
          const beat = beats[beatIndex];
          const isEditingBeat = this.#editingTurnId === turn.id && this.#editingBeatIndex === beatIndex;
          const isRegeneratingBeat =
            this.#regeneratingBeatState !== null &&
            this.#regeneratingBeatState.turnId === turn.id &&
            this.#regeneratingBeatState.beatId === beat.id;
          const isReplacingBeat =
            this.#regeneratingBeatState !== null &&
            this.#regeneratingBeatState.turnId === turn.id &&
            typeof beat.id === ChatView.#StringType &&
            this.#regeneratingBeatState.replacingBeatIds.has(beat.id);
          const beatCard = this.#documentRef.createElement(ChatView.#Tag.Article);
          const cardClasses = [ChatView.#TurnCardClass, ChatView.#BeatCardClass];
          if (beatIndex > ChatView.#Zero) {
            cardClasses.push(ChatView.#BeatCardContinuationClass);
          }
          cardClasses.push(roleClass);
          const speakerInfo = this.#classifySpeakerRole({
            speakerType: beat.speakerType,
            characterId: beat.characterId ?? null,
            slug: null,
          });
          this.#applySpeakerCardClasses(cardClasses, speakerInfo);
          if (isEditingBeat) {
            cardClasses.push(ChatView.#TurnCardEditingClass);
          }
          if (isRegeneratingBeat) {
            cardClasses.push(ChatView.#TurnCardRegeneratingClass);
          }
          if (isReplacingBeat) {
            cardClasses.push(ChatView.#TurnCardReplacingClass);
          }
          if (isFlashbackTurn) {
            cardClasses.push(ChatView.#TurnCardFlashbackClass);
          }
          beatCard.className = cardClasses.join(ChatView.#Space);
          beatCard.setAttribute(ChatView.#DataTurnIdAttr, String(turn.id));
          beatCard.setAttribute(ChatView.#DataBeatIdAttr, beat.id ?? ChatView.#EmptyText);

          if (beatIndex === ChatView.#Zero || !isEditingBeat) {
            const header = this.#documentRef.createElement(ChatView.#Tag.Div);
            header.className = ChatView.#TurnHeaderClass;
            let metaLeft = null;
            if (beatIndex === ChatView.#Zero) {
              metaLeft = this.#createTurnMeta(turn);
            } else {
              metaLeft = this.#documentRef.createElement(ChatView.#Tag.Div);
              metaLeft.className = ChatView.#TurnMetaClass;
            }
            header.append(metaLeft);
            if (!isEditingBeat) {
              this.#appendHeaderActions(header, {
                turn,
                beat,
                canRegenerateBeat: showBeatRegenerateButtons && ChatView.#isEligibleBeatForRegenerate(beat),
                onEdit: () => {
                  this.#beginInlineEdit({
                    turnId: turn.id,
                    beatId: beat.id ?? null,
                    beatIndex,
                    text: beat.text ?? ChatView.#EmptyText,
                  });
                },
              });
            }
            beatCard.append(header);
          }

          if (beatIndex === ChatView.#Zero && showOocPill) {
            const oocPill = this.#createOocPill(turn.oocNudge);
            if (oocPill !== null) {
              beatCard.append(oocPill);
            }
          }

          if (isEditingBeat) {
            beatCard.append(this.#createInlineEditor(turn, beats, false));
          } else if (isRegeneratingBeat) {
            const beatList = this.#documentRef.createElement(ChatView.#Tag.Div);
            beatList.className = ChatView.#BeatListClass;
            this.#regeneratingBeatContainer = beatList;
            this.#populateRegeneratingBeatContainer();
            beatCard.append(beatList);
          } else {
            const beatList = this.#documentRef.createElement(ChatView.#Tag.Div);
            beatList.className = ChatView.#BeatListClass;
            beatList.append(this.#createCommittedBeatRow(beat, turn.role).rowElement);
            beatCard.append(beatList);
          }

          if (showTurnActions && beatIndex === beats.length - ChatView.#One) {
            beatCard.append(this.#createTurnActionBar(hideRegenerate));
          }

          nodes.push(beatCard);
        }
      } else {
        const isEditingTurn = this.#editingTurnId === turn.id;
        const turnCard = this.#documentRef.createElement(ChatView.#Tag.Article);
        const soloRoleClass = turn.role === ChatView.#UserRole
          ? ChatView.#BeatCardPlayerClass
          : ChatView.#BeatCardNarratorClass;
        const turnCardClasses = [ChatView.#TurnCardClass, roleClass, soloRoleClass];
        if (isEditingTurn) {
          turnCardClasses.push(ChatView.#TurnCardEditingClass);
        }
        if (isFlashbackTurn) {
          turnCardClasses.push(ChatView.#TurnCardFlashbackClass);
        }
        turnCard.className = turnCardClasses.join(ChatView.#Space);
        turnCard.setAttribute(ChatView.#DataTurnIdAttr, String(turn.id));

        const header = this.#documentRef.createElement(ChatView.#Tag.Div);
        header.className = ChatView.#TurnHeaderClass;
        const metaLeft = this.#createTurnMeta(turn);
        header.append(metaLeft);
        if (!isEditingTurn) {
          this.#appendHeaderActions(header, {
            turn,
            beats,
            onEdit: () => {
              const firstBeat = beats[ChatView.#Zero];
              this.#beginInlineEdit({
                turnId: turn.id,
                beatId: firstBeat.id ?? null,
                beatIndex: ChatView.#Zero,
                text: firstBeat.text ?? turn.rawText ?? ChatView.#EmptyText,
              });
            },
          });
        }
        turnCard.append(header);

        if (showOocPill) {
          const oocPill = this.#createOocPill(turn.oocNudge);
          if (oocPill !== null) {
            turnCard.append(oocPill);
          }
        }

        if (isEditingTurn) {
          turnCard.append(this.#createInlineEditor(turn, beats, beats.length > ChatView.#One));
        } else {
          const beatList = this.#documentRef.createElement(ChatView.#Tag.Div);
          beatList.className = ChatView.#BeatListClass;
          for (const beat of beats) {
            beatList.append(this.#createCommittedBeatRow(beat, turn.role).rowElement);
          }
          turnCard.append(beatList);
        }

        if (showTurnActions) {
          turnCard.append(this.#createTurnActionBar(hideRegenerate));
        }

        nodes.push(turnCard);
      }

      if (annotation !== null && annotation.changeItems.length > ChatView.#Zero) {
        const changePill = this.#documentRef.createElement(ChatView.#Tag.Div);
        changePill.className = ChatView.#SceneChangePillClass;
        changePill.setAttribute(ChatView.#RoleAttr, ChatView.#StatusRole);
        changePill.textContent = annotation.changeItems.join(ChatView.#SceneChangeSeparator);
        nodes.push(changePill);
      }

      if (Array.isArray(turn.sceneImages) && turn.sceneImages.length > ChatView.#Zero) {
        for (const turnImage of turn.sceneImages) {
          nodes.push(this.#createSceneImageCard(turnImage));
        }
      }
    }

    if (this.#streamingState !== null) {
      const streamState = this.#streamingState;
      const showStreamingStandaloneOoc =
        streamState.continueScene ||
        (streamState.mode === ChatView.#EncounterMode &&
          streamState.userText.trim().length === ChatView.#Zero);
      const skipOptimisticUserCard = streamState.regenerating || showStreamingStandaloneOoc;
      const userHeaderText = streamState.mode === ChatView.#EncounterMode
        ? ChatView.#PendingEncounterHeader
        : ChatView.#PendingHeader;

      if (!skipOptimisticUserCard) {
        const previewRows = [];
        const previewSpeakers = [];
        if (Array.isArray(streamState.previewBeats) && streamState.previewBeats.length > ChatView.#Zero) {
          for (const beat of streamState.previewBeats) {
            const speakerType = beat.kind === ChatView.#BeatKindNarration
              ? ChatView.#NarratorType
              : beat.kind === ChatView.#BeatKindPlayer
                ? ChatView.#PlayerType
                : ChatView.#CharacterType;
            const speakerInfo = this.#classifySpeakerRole({
              speakerType,
              characterId: beat.characterId ?? null,
              slug: null,
            });
            previewSpeakers.push(speakerInfo);
            const renderedBeat = this.#createBeatRow({
              speakerType,
              characterId: beat.characterId ?? null,
              slug: null,
              speakerName: beat.kind === ChatView.#BeatKindNarration ? ChatView.#NarratorName : beat.speakerName,
              text: beat.text,
              plainText: true,
            });
            previewRows.push(renderedBeat.rowElement);
          }
        } else {
          const fallbackText = streamState.userText.trim().length > ChatView.#Zero
            ? streamState.userText
            : ChatView.#EmptyText;
          const userSpeakerInfo = this.#classifySpeakerRole({
            speakerType: streamState.userSpeakerType,
            characterId: streamState.userCharacterId,
            slug: null,
          });
          previewSpeakers.push(userSpeakerInfo);
          const userRendered = this.#createBeatRow({
            speakerType: streamState.userSpeakerType,
            characterId: streamState.userCharacterId,
            slug: null,
            speakerName: streamState.userSpeakerName,
            text: fallbackText,
            plainText: true,
          });
          previewRows.push(userRendered.rowElement);
        }

        if (isEnsemble) {
          for (let rowIndex = ChatView.#Zero; rowIndex < previewRows.length; rowIndex += ChatView.#One) {
            const previewCard = this.#documentRef.createElement(ChatView.#Tag.Article);
            const cardClasses = [ChatView.#TurnCardClass, ChatView.#BeatCardClass];
            if (rowIndex > ChatView.#Zero) {
              cardClasses.push(ChatView.#BeatCardContinuationClass);
            }
            cardClasses.push(ChatView.#TurnRoleUserClass);
            this.#applySpeakerCardClasses(cardClasses, previewSpeakers[rowIndex]);
            cardClasses.push(ChatView.#TurnStreamingClass);
            previewCard.className = cardClasses.join(ChatView.#Space);

            if (rowIndex === ChatView.#Zero) {
              previewCard.append(this.#createStreamingHeader(userHeaderText));
              const oocPill = this.#createOocPill(streamState.oocNudge);
              if (oocPill !== null) {
                previewCard.append(oocPill);
              }
            }

            const userBeatList = this.#documentRef.createElement(ChatView.#Tag.Div);
            userBeatList.className = ChatView.#BeatListClass;
            userBeatList.append(previewRows[rowIndex]);
            previewCard.append(userBeatList);
            nodes.push(previewCard);
          }
        } else {
          const previewUserCard = this.#documentRef.createElement(ChatView.#Tag.Article);
          previewUserCard.className = ChatView.#StreamingUserCardClass;
          previewUserCard.append(this.#createStreamingHeader(userHeaderText));

          const oocPill = this.#createOocPill(streamState.oocNudge);
          if (oocPill !== null) {
            previewUserCard.append(oocPill);
          }

          const userBeatList = this.#documentRef.createElement(ChatView.#Tag.Div);
          userBeatList.className = ChatView.#BeatListClass;
          userBeatList.append(...previewRows);
          previewUserCard.append(userBeatList);
          nodes.push(previewUserCard);
        }
      }

      const assistantHeaderText = streamState.regenerating
        ? ChatView.#RegeneratingHeaderText
        : ChatView.#StreamingHeaderText;

      if (isEnsemble) {
        const activeBeats = [];
        for (const beatEntry of streamState.beats) {
          if (beatEntry !== undefined) {
            activeBeats.push(beatEntry);
          }
        }

        if (activeBeats.length === ChatView.#Zero) {
          const placeholderCard = this.#documentRef.createElement(ChatView.#Tag.Article);
          placeholderCard.className = [
            ChatView.#TurnCardClass,
            ChatView.#BeatCardClass,
            ChatView.#TurnRoleAssistantClass,
            ChatView.#BeatCardNarratorClass,
            ChatView.#TurnStreamingClass,
          ].join(ChatView.#Space);
          placeholderCard.append(this.#createStreamingHeader(assistantHeaderText));
          if (showStreamingStandaloneOoc) {
            const oocPill = this.#createOocPill(streamState.oocNudge);
            if (oocPill !== null) {
              placeholderCard.append(oocPill);
            }
          }

          const placeholderList = this.#documentRef.createElement(ChatView.#Tag.Div);
          placeholderList.className = ChatView.#BeatListClass;
          this.#streamingPlaceholderCard = placeholderCard;
          this.#streamingPlaceholderList = placeholderList;
          placeholderCard.append(placeholderList);
          nodes.push(placeholderCard);
        } else {
          for (let position = ChatView.#Zero; position < activeBeats.length; position += ChatView.#One) {
            nodes.push(
              this.#createStreamingAssistantCard(activeBeats[position], {
                isContinuation: position > ChatView.#Zero,
                headerText: position === ChatView.#Zero ? assistantHeaderText : null,
                oocNudge: showStreamingStandaloneOoc && position === ChatView.#Zero
                  ? streamState.oocNudge
                  : null,
              }),
            );
          }
        }
      } else {
        const previewAssistantCard = this.#documentRef.createElement(ChatView.#Tag.Article);
        previewAssistantCard.className = ChatView.#StreamingAssistantCardClass;
        previewAssistantCard.append(this.#createStreamingHeader(assistantHeaderText));
        if (showStreamingStandaloneOoc) {
          const oocPill = this.#createOocPill(streamState.oocNudge);
          if (oocPill !== null) {
            previewAssistantCard.append(oocPill);
          }
        }

        const streamList = this.#documentRef.createElement(ChatView.#Tag.Div);
        streamList.className = ChatView.#BeatListClass;
        this.#streamingListElement = streamList;

        for (const beatEntry of streamState.beats) {
          if (beatEntry === undefined) {
            continue;
          }
          const renderedBeat = this.#createBeatRow({
            speakerType: beatEntry.speakerType,
            characterId: null,
            slug: beatEntry.slug,
            speakerName: beatEntry.speakerName,
            text: beatEntry.text,
          });
          this.#streamingBeatElements.set(beatEntry.beatIndex, renderedBeat.textElement);
          streamList.append(renderedBeat.rowElement);
        }

        previewAssistantCard.append(streamList);
        nodes.push(previewAssistantCard);
      }
    }

    this.#renderStreamNodes(nodes);
  }

  /**
   * @param {{speakerType: string, characterId: string | null, slug: string | null}} speakerData
   * @returns {{roleKind: string, matchedChar: object | null, token: string, isWalkOn: boolean}}
   */
  #classifySpeakerRole({ speakerType, characterId, slug }) {
    if (speakerType === ChatView.#NarratorType) {
      return {
        roleKind: ChatView.#RoleKind.Narrator,
        matchedChar: null,
        token: ChatView.#AvatarNarratorToken,
        isWalkOn: false,
      };
    }
    let matchedChar = null;
    if (typeof characterId === 'string' && this.#charactersById.has(characterId)) {
      matchedChar = this.#charactersById.get(characterId);
    } else if (typeof slug === 'string' && this.#charactersBySlug.has(slug.trim().toLowerCase())) {
      matchedChar = this.#charactersBySlug.get(slug.trim().toLowerCase());
    }
    if (speakerType === ChatView.#PlayerType) {
      return {
        roleKind: ChatView.#RoleKind.Player,
        matchedChar,
        token: ChatView.#AvatarPlayerToken,
        isWalkOn: false,
      };
    }
    const hasExplicitCharacterId = typeof characterId === 'string' && characterId.trim().length > ChatView.#Zero;
    const isWalkOn = !hasExplicitCharacterId && matchedChar === null;
    if (isWalkOn) {
      return {
        roleKind: ChatView.#RoleKind.WalkOn,
        matchedChar: null,
        token: ChatView.#AvatarSlateToken,
        isWalkOn: true,
      };
    }
    const token = matchedChar !== null && ChatView.#ValidTokens.has(matchedChar.avatarToken)
      ? matchedChar.avatarToken
      : ChatView.#AvatarSlateToken;
    return {
      roleKind: ChatView.#RoleKind.Npc,
      matchedChar,
      token,
      isWalkOn: false,
    };
  }

  /**
   * @param {Array<string>} cardClasses
   * @param {{roleKind: string, token: string}} speakerInfo
   * @returns {void}
   */
  #applySpeakerCardClasses(cardClasses, speakerInfo) {
    if (speakerInfo.roleKind === ChatView.#RoleKind.Player) {
      cardClasses.push(ChatView.#BeatCardPlayerClass);
    } else if (speakerInfo.roleKind === ChatView.#RoleKind.Npc) {
      cardClasses.push(ChatView.#BeatCardNpcClass, `${ChatView.#AccentPrefix}${speakerInfo.token}`);
    } else if (speakerInfo.roleKind === ChatView.#RoleKind.WalkOn) {
      cardClasses.push(ChatView.#BeatCardWalkOnClass);
    } else {
      cardClasses.push(ChatView.#BeatCardNarratorClass);
    }
  }

  /**
   * @param {{speakerType: string, characterId: string | null, slug: string | null, speakerName: string, text: string, beatId?: string | null, thoughtsText?: string, plainText?: boolean, formatThoughts?: boolean}} beatData
   * @returns {{rowElement: HTMLElement, textElement: HTMLElement}}
   */
  #createBeatRow({
    speakerType,
    characterId,
    slug,
    speakerName,
    text,
    beatId = null,
    thoughtsText = '',
    plainText = false,
    formatThoughts = false,
  }) {
    const speakerInfo = this.#classifySpeakerRole({ speakerType, characterId, slug });
    const rowElement = this.#documentRef.createElement(ChatView.#Tag.Div);
    if (speakerInfo.roleKind === ChatView.#RoleKind.Narrator) {
      rowElement.className = ChatView.#BeatRowNarratorClass;
    } else if (speakerInfo.roleKind === ChatView.#RoleKind.Player) {
      rowElement.className = ChatView.#BeatRowPlayerClass;
    } else if (speakerInfo.roleKind === ChatView.#RoleKind.Npc) {
      rowElement.className = ChatView.#BeatRowNpcClass;
    } else if (speakerInfo.roleKind === ChatView.#RoleKind.WalkOn) {
      rowElement.className = ChatView.#BeatRowWalkOnClass;
    } else {
      rowElement.className = ChatView.#BeatRowClass;
    }

    const safeSpeakerName = typeof speakerName === 'string' && speakerName.length > ChatView.#Zero
      ? speakerName
      : ChatView.#DefaultSpeakerName;

    const bodyElement = this.#documentRef.createElement(ChatView.#Tag.Div);
    bodyElement.className = ChatView.#BeatBodyClass;

    const textElement = this.#documentRef.createElement(ChatView.#Tag.Div);
    textElement.className = ChatView.#BeatTextClass;
    const rawText = typeof text === 'string' ? text : ChatView.#EmptyText;
    if (plainText) {
      textElement.textContent = rawText;
    } else {
      BeatTextFormatter.renderInto(textElement, rawText, this.#documentRef, { formatThoughts });
    }

    if (speakerInfo.roleKind === ChatView.#RoleKind.Narrator) {
      const srSpeaker = this.#documentRef.createElement(ChatView.#Tag.Span);
      srSpeaker.className = ChatView.#BeatSpeakerSrOnlyClass;
      srSpeaker.textContent = safeSpeakerName;
      bodyElement.append(srSpeaker, textElement);
      rowElement.append(bodyElement);
      return { rowElement, textElement };
    }

    let initials = speakerInfo.matchedChar !== null &&
      typeof speakerInfo.matchedChar.avatarInitials === 'string' &&
      speakerInfo.matchedChar.avatarInitials.trim().length > ChatView.#Zero
      ? speakerInfo.matchedChar.avatarInitials.trim()
      : ChatView.#EmptyText;
    if (initials.length === ChatView.#Zero) {
      const trimmedSpeaker = safeSpeakerName.trim();
      const parts = trimmedSpeaker.split(ChatView.#WhitespacePattern);
      initials = parts.length >= ChatView.#Two
        ? `${parts[ChatView.#Zero][ChatView.#Zero]}${parts[ChatView.#One][ChatView.#Zero]}`.toUpperCase()
        : parts[ChatView.#Zero].slice(ChatView.#Zero, ChatView.#Two).toUpperCase() || ChatView.#DefaultInitials;
    }

    const isClickableProfile =
      (speakerInfo.roleKind === ChatView.#RoleKind.Player || speakerInfo.roleKind === ChatView.#RoleKind.Npc) &&
      speakerInfo.matchedChar !== null &&
      typeof speakerInfo.matchedChar.id === 'string' &&
      this.#onOpenCharacterSheet !== null;

    let avatarContainer;
    if (isClickableProfile) {
      avatarContainer = this.#documentRef.createElement(ChatView.#Tag.Button);
      avatarContainer.type = ChatView.#ButtonType;
      avatarContainer.className = ChatView.#BeatAvatarBtnClass;
      avatarContainer.setAttribute(
        ChatView.#AriaLabelAttr,
        `${ChatView.#OpenSheetPrefix}${safeSpeakerName}${ChatView.#OpenSheetSuffix}`,
      );
      avatarContainer.addEventListener(ChatView.#Event.Click, () => {
        this.#onOpenCharacterSheet(speakerInfo.matchedChar.id, avatarContainer);
      });
    } else {
      avatarContainer = this.#documentRef.createElement(ChatView.#Tag.Span);
      avatarContainer.className = ChatView.#BeatAvatarFrameClass;
      avatarContainer.setAttribute(ChatView.#AriaHiddenAttr, ChatView.#TrueText);
    }

    const fallbackBadge = this.#documentRef.createElement(ChatView.#Tag.Span);
    const badgeBase = speakerInfo.roleKind === ChatView.#RoleKind.Npc
      ? ChatView.#AvatarBadgeNpcClass
      : ChatView.#AvatarBadgeClass;
    fallbackBadge.className = `${badgeBase}${ChatView.#Space}${ChatView.#AvatarClassPrefix}${speakerInfo.token}`;
    fallbackBadge.setAttribute(ChatView.#AriaHiddenAttr, ChatView.#TrueText);
    fallbackBadge.textContent = initials;

    const avatarUrl =
      (speakerInfo.roleKind === ChatView.#RoleKind.Player || speakerInfo.roleKind === ChatView.#RoleKind.Npc) &&
      speakerInfo.matchedChar !== null &&
      speakerInfo.matchedChar.hasAvatar === true &&
      this.#avatarUrlBuilder !== null
        ? this.#avatarUrlBuilder(speakerInfo.matchedChar.id, speakerInfo.matchedChar.avatarUpdatedAt ?? null)
        : ChatView.#EmptyText;

    if (typeof avatarUrl === 'string' && avatarUrl.length > ChatView.#Zero) {
      const avatarImg = this.#documentRef.createElement(ChatView.#Tag.Img);
      avatarImg.className = speakerInfo.roleKind === ChatView.#RoleKind.Npc
        ? `${ChatView.#AvatarImgNpcPrefix}${speakerInfo.token}`
        : ChatView.#AvatarImgPlayerClass;
      avatarImg.src = avatarUrl;
      avatarImg.alt = ChatView.#EmptyText;
      avatarImg.setAttribute(ChatView.#AriaHiddenAttr, ChatView.#TrueText);
      avatarImg.addEventListener(ChatView.#Event.Error, () => {
        avatarContainer.replaceChildren(fallbackBadge);
      });
      avatarContainer.append(avatarImg);
    } else {
      avatarContainer.append(fallbackBadge);
    }

    let speakerElement;
    if (isClickableProfile) {
      speakerElement = this.#documentRef.createElement(ChatView.#Tag.Button);
      speakerElement.type = ChatView.#ButtonType;
      speakerElement.className = ChatView.#BeatSpeakerBtnClass;
      speakerElement.textContent = safeSpeakerName;
      speakerElement.addEventListener(ChatView.#Event.Click, () => {
        this.#onOpenCharacterSheet(speakerInfo.matchedChar.id, speakerElement);
      });
    } else {
      speakerElement = this.#documentRef.createElement(ChatView.#Tag.Div);
      speakerElement.className = ChatView.#BeatSpeakerClass;
      speakerElement.textContent = safeSpeakerName;
    }

    if (speakerInfo.isWalkOn) {
      const speakerLine = this.#documentRef.createElement(ChatView.#Tag.Div);
      speakerLine.className = ChatView.#BeatSpeakerLineClass;
      const walkOnPill = this.#documentRef.createElement(ChatView.#Tag.Span);
      walkOnPill.className = ChatView.#WalkOnPillClass;
      walkOnPill.textContent = ChatView.#WalkOnPillText;
      speakerLine.append(speakerElement, walkOnPill);
      bodyElement.append(speakerLine, textElement);
    } else {
      bodyElement.append(speakerElement, textElement);
    }

    if (beatId !== null && thoughtsText.length > ChatView.#Zero) {
      const toggleId = `${ChatView.#ThoughtsToggleIdPrefix}${beatId}`;
      const panelId = `${ChatView.#ThoughtsPanelIdPrefix}${beatId}`;
      const isExpanded = this.#expandedThoughts.has(beatId);

      const toggleButton = this.#documentRef.createElement(ChatView.#Tag.Button);
      toggleButton.id = toggleId;
      toggleButton.type = ChatView.#ButtonType;
      toggleButton.className = ChatView.#ThoughtsToggleClass;
      toggleButton.setAttribute('aria-expanded', String(isExpanded));
      toggleButton.setAttribute('aria-controls', panelId);
      toggleButton.textContent = ChatView.#ThoughtsButtonText;
      toggleButton.addEventListener(ChatView.#Event.Click, () => {
        if (this.#expandedThoughts.has(beatId)) {
          this.#expandedThoughts.delete(beatId);
        } else {
          this.#expandedThoughts.add(beatId);
        }
        this.#renderPreservingScroll();
        const restoredToggle = Array.from(
          this.#container.querySelectorAll(`.${ChatView.#ThoughtsToggleClass}`),
        ).find((candidate) => candidate.id === toggleId);
        if (restoredToggle !== undefined) {
          restoredToggle.focus({ preventScroll: true });
        }
      });
      bodyElement.append(toggleButton);

      if (isExpanded) {
        const thoughtsPanel = this.#documentRef.createElement(ChatView.#Tag.Div);
        thoughtsPanel.id = panelId;
        thoughtsPanel.className = ChatView.#ThoughtsPanelClass;
        thoughtsPanel.textContent = thoughtsText;
        bodyElement.append(thoughtsPanel);
      }
    }
    rowElement.append(avatarContainer, bodyElement);
    return { rowElement, textElement };
  }

  /**
   * @returns {void}
   */
  #resetRegeneratingBeatState() {
    this.#regeneratingBeatState = null;
    this.#regeneratingBeatContainer = null;
    this.#regeneratingBeatStatusElement = null;
    this.#regeneratingSegmentElements = new Map();
  }

  /**
   * @returns {void}
   */
  #populateRegeneratingBeatContainer() {
    if (
      this.#regeneratingBeatContainer === null ||
      this.#regeneratingBeatState === null ||
      this.#documentRef === null
    ) {
      return;
    }
    this.#regeneratingBeatStatusElement = null;
    this.#regeneratingSegmentElements = new Map();
    const state = this.#regeneratingBeatState;

    if (state.segments.length === ChatView.#Zero) {
      const statusEl = this.#documentRef.createElement(ChatView.#Tag.Div);
      statusEl.className = ChatView.#BeatRegeneratingStatusClass;
      statusEl.setAttribute(ChatView.#RoleAttr, ChatView.#StatusRole);
      statusEl.textContent = state.phaseText;
      this.#regeneratingBeatStatusElement = statusEl;

      const rendered = this.#createBeatRow({
        speakerType: state.speakerType,
        characterId: state.characterId,
        slug: null,
        speakerName: state.speakerName,
        text: ChatView.#EmptyText,
        plainText: true,
      });
      rendered.textElement.append(statusEl);
      this.#regeneratingBeatContainer.replaceChildren(rendered.rowElement);
      return;
    }

    const hasMultipleSegments = state.segments.length > ChatView.#One;
    const segmentRows = [];
    for (const segment of state.segments) {
      const useTargetIdentity = !state.isNarratorSegment && !hasMultipleSegments;
      const rendered = this.#createBeatRow({
        speakerType: useTargetIdentity ? state.speakerType : segment.speakerType,
        characterId: useTargetIdentity ? state.characterId : null,
        slug: null,
        speakerName: useTargetIdentity ? state.speakerName : segment.speakerName,
        text: segment.text,
      });
      if (hasMultipleSegments && segment.speakerType === ChatView.#NarratorType) {
        const narratorLabel = this.#documentRef.createElement(ChatView.#Tag.Div);
        narratorLabel.className = ChatView.#BeatSpeakerClass;
        narratorLabel.textContent = segment.speakerName;
        const bodyElement = rendered.textElement.parentNode;
        if (bodyElement !== null && typeof bodyElement.replaceChildren === ChatView.#FunctionType) {
          bodyElement.replaceChildren(narratorLabel, rendered.textElement);
        }
      }
      this.#regeneratingSegmentElements.set(segment.beatIndex, rendered.textElement);
      segmentRows.push(rendered.rowElement);
    }
    this.#regeneratingBeatContainer.replaceChildren(...segmentRows);
  }

  /**
   * @returns {boolean}
   */
  #isTurnStreamingOrBusy() {
    return this.#streamingState !== null || this.#regeneratingBeatState !== null || this.#actionBusy;
  }

  /**
   * @returns {boolean}
   */
  #isCardActionDisabled() {
    return this.#isTurnStreamingOrBusy() || this.#savingEdit;
  }

  /**
   * @param {object | null} beat
   * @returns {boolean}
   */
  static #isCastCharacterBeat(beat) {
    return (
      beat !== null &&
      typeof beat === 'object' &&
      beat.speakerType === ChatView.#CharacterType &&
      beat.characterId !== null &&
      beat.characterId !== undefined &&
      (typeof beat.characterId !== ChatView.#StringType || beat.characterId.trim().length > ChatView.#Zero)
    );
  }

  /**
   * @param {object | null} beat
   * @returns {boolean}
   */
  static #isEligibleBeatForRegenerate(beat) {
    if (
      beat === null ||
      typeof beat !== 'object' ||
      typeof beat.id !== ChatView.#StringType ||
      beat.id.trim().length === ChatView.#Zero
    ) {
      return false;
    }
    return beat.speakerType === ChatView.#NarratorType || ChatView.#isCastCharacterBeat(beat);
  }

  /**
   * @param {{turnId: string, beatId: string | null, beatIndex: number, text: string}} target
   * @returns {void}
   */
  #beginInlineEdit({ turnId, beatId, beatIndex, text }) {
    this.#clearSelectionBar();
    this.#editingTurnId = turnId;
    this.#editingBeatId = beatId;
    this.#editingBeatIndex = beatIndex;
    this.#editingText = text;
    this.#editError = ChatView.#EmptyText;
    this.#renderPreservingScroll();
  }

  /**
   * @param {HTMLElement} header
   * @param {{turn?: object | null, beats?: Array<object> | null, beat?: object | null, onEdit: () => void, canRegenerateBeat?: boolean}} options
   * @returns {void}
   */
  #appendHeaderActions(header, { turn = null, beats = null, beat = null, onEdit, canRegenerateBeat = false }) {
    const editTrigger = this.#documentRef.createElement(ChatView.#Tag.Button);
    editTrigger.type = ChatView.#ButtonType;
    editTrigger.className = ChatView.#ButtonGhostCompactClass;
    editTrigger.textContent = ChatView.#EditButtonText;
    editTrigger.disabled = this.#isCardActionDisabled();
    editTrigger.addEventListener(ChatView.#Event.Click, () => {
      if (this.#isCardActionDisabled()) {
        return;
      }
      onEdit();
    });

    const showAsk = this.#onAskReminder !== null && turn !== null;
    const showRegen = canRegenerateBeat && beat !== null;
    if (!showAsk && !showRegen) {
      header.append(editTrigger);
      return;
    }

    const actionsGroup = this.#documentRef.createElement(ChatView.#Tag.Div);
    actionsGroup.className = ChatView.#TurnHeaderActionsClass;

    if (showAsk) {
      const reminder = ChatView.#Reminder;
      let quoteText = ChatView.#EmptyText;
      let resolvedBeatId = null;
      let resolvedSpeakerName = null;
      let askAriaLabel = `${reminder.AskTurnPrefix}${turn.seq}`;

      if (beat !== null) {
        const rawBeatText = typeof beat.text === ChatView.#StringType ? beat.text : ChatView.#EmptyText;
        quoteText = rawBeatText.slice(ChatView.#Zero, reminder.MaxQuoteLength);
        resolvedBeatId =
          typeof beat.id === ChatView.#StringType && beat.id.length > ChatView.#Zero
            ? beat.id
            : null;
        resolvedSpeakerName =
          typeof beat.speakerName === ChatView.#StringType && beat.speakerName.trim().length > ChatView.#Zero
            ? beat.speakerName.trim()
            : (beat.speakerType === ChatView.#NarratorType ? ChatView.#NarratorName : ChatView.#DefaultSpeakerName);
        askAriaLabel = `${reminder.AskAboutPrefix}${resolvedSpeakerName}${reminder.AskBeatSuffix}`;
      } else {
        const beatList = Array.isArray(beats) ? beats : [];
        const joinedParts = [];
        const speakerNames = [];
        for (const item of beatList) {
          if (typeof item?.text === ChatView.#StringType && item.text.length > ChatView.#Zero) {
            joinedParts.push(item.text);
          }
          const trimmedSpeaker =
            typeof item?.speakerName === ChatView.#StringType ? item.speakerName.trim() : ChatView.#EmptyText;
          if (trimmedSpeaker.length > ChatView.#Zero && !speakerNames.includes(trimmedSpeaker)) {
            speakerNames.push(trimmedSpeaker);
          }
        }
        const combinedText = joinedParts.length > ChatView.#Zero
          ? joinedParts.join(reminder.BeatJoinSeparator)
          : (typeof turn.rawText === ChatView.#StringType ? turn.rawText : ChatView.#EmptyText);
        quoteText = combinedText.slice(ChatView.#Zero, reminder.MaxQuoteLength);
        resolvedBeatId =
          beatList.length === ChatView.#One &&
          typeof beatList[ChatView.#Zero]?.id === ChatView.#StringType &&
          beatList[ChatView.#Zero].id.length > ChatView.#Zero
            ? beatList[ChatView.#Zero].id
            : null;
        resolvedSpeakerName = speakerNames.length > ChatView.#Zero
          ? speakerNames.join(reminder.SpeakerJoinSeparator)
          : (turn.role === ChatView.#UserRole ? ChatView.#PlayerDisplayName : ChatView.#NarratorName);
      }

      const askTrigger = this.#documentRef.createElement(ChatView.#Tag.Button);
      askTrigger.type = ChatView.#ButtonType;
      askTrigger.className = ChatView.#ButtonGhostCompactClass;
      askTrigger.textContent = reminder.AskButtonText;
      askTrigger.setAttribute(ChatView.#AriaLabelAttr, askAriaLabel);
      askTrigger.disabled =
        !this.#hasCampaign ||
        this.#isCardActionDisabled() ||
        this.#editingTurnId !== null ||
        quoteText.trim().length === ChatView.#Zero;
      askTrigger.addEventListener(ChatView.#Event.Click, () => {
        if (
          !this.#hasCampaign ||
          this.#isCardActionDisabled() ||
          this.#editingTurnId !== null ||
          this.#onAskReminder === null ||
          quoteText.trim().length === ChatView.#Zero
        ) {
          return;
        }
        this.#onAskReminder({
          text: quoteText,
          turnId: turn.id,
          beatId: resolvedBeatId,
          turnSeq: Number.isInteger(turn.seq) ? turn.seq : null,
          speakerName: resolvedSpeakerName,
        });
      });
      actionsGroup.append(askTrigger);
    }

    if (showRegen) {
      const speakerLabel =
        typeof beat.speakerName === ChatView.#StringType && beat.speakerName.trim().length > ChatView.#Zero
          ? beat.speakerName.trim()
          : (beat.speakerType === ChatView.#NarratorType ? ChatView.#NarratorName : ChatView.#DefaultSpeakerName);
      const regenBeatBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
      regenBeatBtn.type = ChatView.#ButtonType;
      regenBeatBtn.className = ChatView.#ButtonGhostCompactClass;
      regenBeatBtn.textContent = ChatView.#RegenerateReplyButtonText;
      regenBeatBtn.setAttribute(
        ChatView.#AriaLabelAttr,
        `${ChatView.#RegenerateReplyAriaPrefix}${speakerLabel}${ChatView.#RegenerateReplyAriaSuffix}`,
      );
      regenBeatBtn.disabled = this.#isCardActionDisabled();
      regenBeatBtn.addEventListener(ChatView.#Event.Click, () => {
        if (this.#isCardActionDisabled() || this.#onRegenerateBeat === null) {
          return;
        }
        void this.#onRegenerateBeat(beat.id);
      });
      actionsGroup.append(regenBeatBtn);
    }

    actionsGroup.append(editTrigger);
    header.append(actionsGroup);
  }

  /**
   * @param {object | null | undefined} startNode
   * @returns {{turnId: string, beatId: string | null, cardBeatId: string | null, speakerName: string | null} | null}
   */
  #findSelectionContext(startNode) {
    let current = startNode ?? null;
    let beatTextEl = null;
    let beatRowEl = null;
    let turnCardEl = null;
    let insideContainer = false;

    while (current !== null && current !== undefined) {
      if (current === this.#container) {
        insideContainer = true;
        break;
      }
      if (typeof current.getAttribute === ChatView.#FunctionType) {
        if (beatTextEl === null && current.classList?.contains(ChatView.#BeatTextClass)) {
          beatTextEl = current;
        }
        if (beatRowEl === null && current.classList?.contains(ChatView.#BeatRowClass)) {
          beatRowEl = current;
        }
        if (turnCardEl === null) {
          const candidateTurnId = current.getAttribute(ChatView.#DataTurnIdAttr);
          if (typeof candidateTurnId === ChatView.#StringType && candidateTurnId.length > ChatView.#Zero) {
            turnCardEl = current;
          }
        }
      }
      current = current.parentNode ?? null;
    }

    if (!insideContainer || beatTextEl === null || turnCardEl === null) {
      return null;
    }
    const turnId = turnCardEl.getAttribute(ChatView.#DataTurnIdAttr);
    const rowBeatId = beatRowEl !== null ? beatRowEl.getAttribute(ChatView.#DataBeatIdAttr) : null;
    const cardBeatId = turnCardEl.getAttribute(ChatView.#DataBeatIdAttr);
    const rowSpeaker = beatRowEl !== null ? beatRowEl.getAttribute(ChatView.#DataSpeakerNameAttr) : null;
    return {
      turnId,
      beatId: typeof rowBeatId === ChatView.#StringType && rowBeatId.length > ChatView.#Zero ? rowBeatId : null,
      cardBeatId: typeof cardBeatId === ChatView.#StringType && cardBeatId.length > ChatView.#Zero ? cardBeatId : null,
      speakerName: typeof rowSpeaker === ChatView.#StringType && rowSpeaker.length > ChatView.#Zero ? rowSpeaker : null,
    };
  }

  /**
   * @returns {void}
   */
  #syncSelectionBar() {
    if (
      !this.#hasCampaign ||
      this.#isCardActionDisabled() ||
      this.#editingTurnId !== null ||
      this.#onAskReminder === null ||
      this.#selectionBarElement === null ||
      this.#documentRef === null
    ) {
      this.#clearSelectionBar();
      return;
    }
    const selection = this.#windowRef?.getSelection?.() ?? this.#documentRef?.getSelection?.() ?? null;
    if (selection === null || selection.isCollapsed === true) {
      this.#clearSelectionBar();
      return;
    }
    const rawSelected = typeof selection.toString === ChatView.#FunctionType
      ? selection.toString()
      : ChatView.#EmptyText;
    const trimmedText = rawSelected.trim();
    if (trimmedText.length === ChatView.#Zero) {
      this.#clearSelectionBar();
      return;
    }

    const anchorCtx = this.#findSelectionContext(selection.anchorNode);
    const focusCtx = this.#findSelectionContext(selection.focusNode);
    if (anchorCtx === null || focusCtx === null || anchorCtx.turnId !== focusCtx.turnId) {
      this.#clearSelectionBar();
      return;
    }

    let resolvedBeatId = null;
    if (anchorCtx.beatId !== null && (focusCtx.beatId === null || anchorCtx.beatId === focusCtx.beatId)) {
      resolvedBeatId = anchorCtx.beatId;
    } else if (anchorCtx.cardBeatId !== null && anchorCtx.cardBeatId === focusCtx.cardBeatId) {
      resolvedBeatId = anchorCtx.cardBeatId;
    }
    const resolvedSpeakerName =
      anchorCtx.speakerName !== null &&
      (focusCtx.speakerName === null || anchorCtx.speakerName === focusCtx.speakerName)
        ? anchorCtx.speakerName
        : null;
    const matchedTurn = this.#turns.find((entry) => String(entry.id) === anchorCtx.turnId) ?? null;
    const reminder = ChatView.#Reminder;

    this.#pendingSelectionQuote = {
      text: trimmedText.slice(ChatView.#Zero, reminder.MaxQuoteLength),
      turnId: anchorCtx.turnId,
      beatId: resolvedBeatId,
      turnSeq: Number.isInteger(matchedTurn?.seq) ? matchedTurn.seq : null,
      speakerName: resolvedSpeakerName,
    };

    const snippetEl = this.#documentRef.createElement(ChatView.#Tag.Span);
    snippetEl.className = reminder.SelectionSnippetClass;
    snippetEl.textContent = trimmedText.length > reminder.MaxSnippetLength
      ? `${trimmedText.slice(ChatView.#Zero, reminder.MaxSnippetLength)}${reminder.Ellipsis}`
      : trimmedText;

    const actionBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
    actionBtn.type = ChatView.#ButtonType;
    actionBtn.className = reminder.SelectionActionClass;
    actionBtn.textContent = reminder.SelectionActionLabel;
    actionBtn.addEventListener(ChatView.#Event.Click, () => {
      const snapshot = this.#pendingSelectionQuote;
      this.#clearSelectionBar();
      const activeSelection = this.#windowRef?.getSelection?.() ?? this.#documentRef?.getSelection?.() ?? null;
      activeSelection?.removeAllRanges?.();
      if (snapshot !== null && this.#onAskReminder !== null) {
        this.#onAskReminder(snapshot);
      }
    });

    this.#selectionBarElement.replaceChildren(snippetEl, actionBtn);
    this.#selectionBarElement.className = reminder.SelectionBarClass;
  }

  /**
   * @returns {void}
   */
  #clearSelectionBar() {
    this.#pendingSelectionQuote = null;
    if (this.#selectionBarElement !== null) {
      if (typeof this.#selectionBarElement.replaceChildren === ChatView.#FunctionType) {
        this.#selectionBarElement.replaceChildren();
      }
      this.#selectionBarElement.className = ChatView.#Reminder.SelectionBarHiddenClass;
    }
  }

  /**
   * @returns {void}
   */
  #clearEditState() {
    this.#editingTurnId = null;
    this.#editingBeatId = null;
    this.#editingBeatIndex = null;
    this.#editingText = ChatView.#EmptyText;
    this.#savingEdit = false;
    this.#editError = ChatView.#EmptyText;
  }

  /**
   * @param {object} turn
   * @returns {HTMLElement}
   */
  #createTurnMeta(turn) {
    const metaLeft = this.#documentRef.createElement(ChatView.#Tag.Div);
    metaLeft.className = ChatView.#TurnMetaClass;

    const seqSpan = this.#documentRef.createElement(ChatView.#Tag.Span);
    seqSpan.textContent = `${ChatView.#SeqPrefix}${turn.seq}${ChatView.#SceneSeparator}${turn.sceneNumber}`;
    metaLeft.append(seqSpan);

    if (turn.mode === ChatView.#NarratorType || turn.mode === ChatView.#EncounterMode) {
      const modePill = this.#documentRef.createElement(ChatView.#Tag.Span);
      modePill.className = turn.mode === ChatView.#EncounterMode
        ? ChatView.#TagPillWarningClass
        : ChatView.#TagPillClass;
      modePill.textContent = turn.mode === ChatView.#EncounterMode
        ? ChatView.#EncounterModeLabel
        : ChatView.#NarratorModeLabel;
      metaLeft.append(modePill);
    }

    if (turn.truncated === true) {
      const truncatedPill = this.#documentRef.createElement(ChatView.#Tag.Span);
      truncatedPill.className = ChatView.#TagPillWarningClass;
      truncatedPill.textContent = ChatView.#TruncatedLabel;
      metaLeft.append(truncatedPill);
    }

    return metaLeft;
  }

  /**
   * @param {string | null | undefined} oocNudge
   * @returns {HTMLElement | null}
   */
  #createOocPill(oocNudge) {
    if (typeof oocNudge !== 'string' || oocNudge.trim().length === ChatView.#Zero) {
      return null;
    }
    const oocPill = this.#documentRef.createElement(ChatView.#Tag.Div);
    oocPill.className = ChatView.#OocPillClass;
    oocPill.textContent = `${ChatView.#OocPrefix}${oocNudge}`;
    return oocPill;
  }

  /**
   * @param {object} turn
   * @param {Array<object>} beats
   * @param {boolean} showBeatPicker
   * @returns {HTMLElement}
   */
  #createInlineEditor(turn, beats, showBeatPicker) {
    const editorForm = this.#documentRef.createElement(ChatView.#Tag.Form);
    editorForm.className = ChatView.#InlineEditorClass;

    if (showBeatPicker) {
      const beatGroup = this.#documentRef.createElement(ChatView.#Tag.Div);
      beatGroup.className = ChatView.#FieldGroupClass;
      const beatLabel = this.#documentRef.createElement(ChatView.#Tag.Label);
      beatLabel.className = ChatView.#FieldLabelClass;
      beatLabel.setAttribute(ChatView.#ForAttr, `${ChatView.#EditBeatSelectIdPrefix}${turn.id}`);
      beatLabel.textContent = ChatView.#BeatToEditLabel;

      const beatSelect = this.#documentRef.createElement(ChatView.#Tag.Select);
      beatSelect.id = `${ChatView.#EditBeatSelectIdPrefix}${turn.id}`;
      beatSelect.className = ChatView.#FieldControlClass;
      beatSelect.disabled = this.#savingEdit;
      for (let beatIdx = ChatView.#Zero; beatIdx < beats.length; beatIdx += ChatView.#One) {
        const beatItem = beats[beatIdx];
        const option = this.#documentRef.createElement(ChatView.#Tag.Option);
        option.value = beatItem.id;
        option.textContent = `${ChatView.#BeatOptionPrefix}${beatIdx + ChatView.#One}${ChatView.#BeatOptionSeparator}${beatItem.speakerName}`;
        beatSelect.append(option);
      }
      beatSelect.value = this.#editingBeatId ?? beats[ChatView.#Zero].id;
      beatSelect.addEventListener(ChatView.#Event.Change, () => {
        this.#editingBeatId = beatSelect.value;
        const selectedIndex = beats.findIndex((entry) => entry.id === beatSelect.value);
        this.#editingBeatIndex = selectedIndex >= ChatView.#Zero ? selectedIndex : ChatView.#Zero;
        const selectedBeat = beats[this.#editingBeatIndex];
        this.#editingText = selectedBeat?.text ?? ChatView.#EmptyText;
        this.#renderPreservingScroll();
      });
      beatGroup.append(beatLabel, beatSelect);
      editorForm.append(beatGroup);
    }

    const editArea = this.#documentRef.createElement(ChatView.#Tag.Textarea);
    editArea.rows = ChatView.#EditTextareaRows;
    editArea.className = ChatView.#FieldControlClass;
    editArea.value = this.#editingText;
    editArea.disabled = this.#savingEdit;
    editArea.addEventListener(ChatView.#Event.Input, () => {
      this.#editingText = editArea.value;
    });
    editorForm.append(editArea);

    if (this.#editError.length > ChatView.#Zero) {
      editorForm.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: this.#editError,
          className: ChatView.#InlineAlertDangerClass,
          isAlertRole: true,
          onDismiss: () => {
            this.#editError = ChatView.#EmptyText;
            this.#renderPreservingScroll();
          },
        }),
      );
    }

    const editorButtons = this.#documentRef.createElement(ChatView.#Tag.Div);
    editorButtons.className = ChatView.#ActionRowEndClass;

    const cancelEditBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
    cancelEditBtn.type = ChatView.#ButtonType;
    cancelEditBtn.className = ChatView.#ButtonSecondaryCompactClass;
    cancelEditBtn.textContent = ChatView.#CancelButtonText;
    cancelEditBtn.disabled = this.#savingEdit;
    cancelEditBtn.addEventListener(ChatView.#Event.Click, () => {
      if (!this.#savingEdit) {
        this.#clearEditState();
        this.#renderPreservingScroll();
      }
    });

    const saveEditBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
    saveEditBtn.type = ChatView.#SubmitType;
    saveEditBtn.className = this.#savingEdit
      ? ChatView.#ButtonPrimaryLoadingClass
      : ChatView.#ButtonPrimaryCompactClass;
    saveEditBtn.textContent = this.#savingEdit
      ? ChatView.#SavingButtonText
      : ChatView.#SaveButtonText;
    saveEditBtn.disabled = this.#savingEdit;

    editorButtons.append(cancelEditBtn, saveEditBtn);
    editorForm.append(editorButtons);

    editorForm.addEventListener(ChatView.#Event.Submit, async (event) => {
      event.preventDefault();
      if (this.#savingEdit) {
        return;
      }
      if (this.#editingText.trim().length === ChatView.#Zero) {
        this.#editError = ChatView.#EmptyEditErrorText;
        this.#renderPreservingScroll();
        return;
      }
      this.#savingEdit = true;
      this.#editError = ChatView.#EmptyText;
      this.#renderPreservingScroll();
      try {
        await this.#onSaveEdit(turn.id, {
          text: this.#editingText,
          beatId: this.#editingBeatId,
        });
        if (this.#savingEdit) {
          this.#clearEditState();
          this.#renderPreservingScroll();
        }
      } catch (saveError) {
        if (this.#savingEdit) {
          this.#editError = ErrorText.of(saveError);
          this.#savingEdit = false;
          this.#renderPreservingScroll();
        }
      }
    });

    return editorForm;
  }

  /**
   * @param {object} beat
   * @param {string} turnRole
   * @returns {{rowElement: HTMLElement, textElement: HTMLElement}}
   */
  #createCommittedBeatRow(beat, turnRole) {
    const hasThoughts =
      beat.speakerType === ChatView.#CharacterType &&
      typeof beat.id === 'string' &&
      beat.id.trim().length > ChatView.#Zero &&
      beat.mindPacket !== null &&
      typeof beat.mindPacket === 'object' &&
      typeof beat.mindPacket.thoughts === 'string' &&
      beat.mindPacket.thoughts.trim().length > ChatView.#Zero;
    const formatThoughts =
      turnRole === ChatView.#UserRole &&
      (beat.speakerType === ChatView.#PlayerType || beat.speakerType === ChatView.#NarratorType);
    const rendered = this.#createBeatRow({
      speakerType: beat.speakerType,
      characterId: beat.characterId ?? null,
      slug: null,
      speakerName: beat.speakerName,
      text: beat.text,
      beatId: hasThoughts ? beat.id : null,
      thoughtsText: hasThoughts ? beat.mindPacket.thoughts.trim() : ChatView.#EmptyText,
      formatThoughts,
    });
    if (typeof beat.id === ChatView.#StringType && beat.id.length > ChatView.#Zero) {
      rendered.rowElement.setAttribute(ChatView.#DataBeatIdAttr, beat.id);
    }
    const resolvedSpeaker =
      typeof beat.speakerName === ChatView.#StringType && beat.speakerName.trim().length > ChatView.#Zero
        ? beat.speakerName.trim()
        : (beat.speakerType === ChatView.#NarratorType ? ChatView.#NarratorName : ChatView.#DefaultSpeakerName);
    rendered.rowElement.setAttribute(ChatView.#DataSpeakerNameAttr, resolvedSpeaker);
    return rendered;
  }

  /**
   * @param {boolean} [hideRegenerate]
   * @returns {HTMLElement}
   */
  #createTurnActionBar(hideRegenerate = false) {
    const actionBar = this.#documentRef.createElement(ChatView.#Tag.Div);
    actionBar.className = ChatView.#TurnActionsClass;

    if (!hideRegenerate) {
      const regenBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
      regenBtn.type = ChatView.#ButtonType;
      regenBtn.className = this.#actionBusy
        ? ChatView.#ButtonSecondaryLoadingClass
        : ChatView.#ButtonSecondaryCompactClass;
      regenBtn.textContent = ChatView.#RegenerateButtonText;
      regenBtn.disabled = this.#actionBusy;
      regenBtn.addEventListener(ChatView.#Event.Click, () => {
        if (!this.#actionBusy) {
          void this.#onRegenerate();
        }
      });
      actionBar.append(regenBtn);
    }

    const deleteBtn = this.#documentRef.createElement(ChatView.#Tag.Button);
    deleteBtn.type = ChatView.#ButtonType;
    deleteBtn.className = ChatView.#ButtonDangerCompactClass;
    deleteBtn.textContent = ChatView.#DeleteButtonText;
    deleteBtn.disabled = this.#actionBusy;
    deleteBtn.addEventListener(ChatView.#Event.Click, () => {
      if (!this.#actionBusy) {
        this.#onRequestDelete();
      }
    });

    actionBar.append(deleteBtn);
    return actionBar;
  }

  /**
   * @param {string} headerText
   * @returns {HTMLElement}
   */
  #createStreamingHeader(headerText) {
    const header = this.#documentRef.createElement(ChatView.#Tag.Div);
    header.className = ChatView.#TurnHeaderClass;
    const meta = this.#documentRef.createElement(ChatView.#Tag.Span);
    meta.textContent = headerText;
    header.append(meta);
    return header;
  }

  /**
   * @param {object | null} turn
   * @returns {boolean}
   */
  static #isStandaloneContinueTurn(turn) {
    return (
      turn !== null &&
      turn.role === ChatView.#AssistantRole &&
      turn.mode === ChatView.#NormalMode &&
      turn.directorPlan !== null &&
      typeof turn.directorPlan === 'object' &&
      turn.directorPlan.continueScene === true
    );
  }

  /**
   * @param {object | null} turn
   * @returns {boolean}
   */
  static #isFlashbackExitTurn(turn) {
    return (
      turn !== null &&
      turn.role === ChatView.#AssistantRole &&
      turn.mode === ChatView.#NarratorType &&
      turn.directorPlan !== null &&
      typeof turn.directorPlan === 'object' &&
      turn.directorPlan.flashbackExit !== null &&
      typeof turn.directorPlan.flashbackExit === 'object'
    );
  }

  /**
   * @param {object | null} lastTurn
   * @param {object | null} prevTurn
   * @returns {boolean}
   */
  static #isStandaloneAssistantTail(lastTurn, prevTurn) {
    if (
      lastTurn === null ||
      lastTurn.role !== ChatView.#AssistantRole ||
      (prevTurn !== null && prevTurn.role === ChatView.#UserRole)
    ) {
      return false;
    }
    if (lastTurn.mode === ChatView.#EncounterMode) {
      return true;
    }
    if (ChatView.#isFlashbackExitTurn(lastTurn)) {
      return true;
    }
    return ChatView.#isStandaloneContinueTurn(lastTurn);
  }

  /**
   * @param {{beatIndex: number, speakerType: string, slug: string, speakerName: string, text: string}} beatEntry
   * @param {{isContinuation: boolean, headerText: string | null, oocNudge?: string | null}} options
   * @returns {HTMLElement}
   */
  #createStreamingAssistantCard(beatEntry, { isContinuation, headerText, oocNudge = null }) {
    const card = this.#documentRef.createElement(ChatView.#Tag.Article);
    const cardClasses = [
      ChatView.#TurnCardClass,
      ChatView.#BeatCardClass,
    ];
    if (isContinuation) {
      cardClasses.push(ChatView.#BeatCardContinuationClass);
    }
    cardClasses.push(ChatView.#TurnRoleAssistantClass);
    const speakerInfo = this.#classifySpeakerRole({
      speakerType: beatEntry.speakerType,
      characterId: null,
      slug: beatEntry.slug,
    });
    this.#applySpeakerCardClasses(cardClasses, speakerInfo);
    cardClasses.push(ChatView.#TurnStreamingClass);
    card.className = cardClasses.join(ChatView.#Space);

    if (headerText !== null) {
      card.append(this.#createStreamingHeader(headerText));
    }
    const oocPill = this.#createOocPill(oocNudge);
    if (oocPill !== null) {
      card.append(oocPill);
    }

    const beatList = this.#documentRef.createElement(ChatView.#Tag.Div);
    beatList.className = ChatView.#BeatListClass;
    const renderedBeat = this.#createBeatRow({
      speakerType: beatEntry.speakerType,
      characterId: null,
      slug: beatEntry.slug,
      speakerName: beatEntry.speakerName,
      text: beatEntry.text,
    });
    this.#streamingBeatElements.set(beatEntry.beatIndex, renderedBeat.textElement);
    beatList.append(renderedBeat.rowElement);
    card.append(beatList);
    return card;
  }

  /**
   * @param {unknown} options
   * @param {Set<string>} allowedKeys
   * @param {string} plainObjectError
   * @param {string} unknownPrefix
   * @returns {void}
   * @throws {TypeError}
   */
  static #validatePlainOptions(options, allowedKeys, plainObjectError, unknownPrefix) {
    if (options === null || typeof options !== ChatView.#SceneImage.ObjectType || Array.isArray(options)) {
      throw new TypeError(plainObjectError);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(plainObjectError);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (typeof optionKey === ChatView.#OptionValidation.SymbolType || !allowedKeys.has(optionKey)) {
        throw new TypeError(`${unknownPrefix}${String(optionKey)}`);
      }
    }
  }

  /**
   * @returns {void}
   */
  #clearSmoothScrollTracking() {
    this.#smoothScrollTargetTop = null;
    if (this.#smoothScrollSettleTimer !== null) {
      clearTimeout(this.#smoothScrollSettleTimer);
      this.#smoothScrollSettleTimer = null;
    }
  }

  /**
   * @param {Array<HTMLElement>} nodes
   * @returns {void}
   */
  #renderStreamNodes(nodes) {
    const streamEl = this.#documentRef.createElement(ChatView.#Tag.Div);
    streamEl.className = ChatView.#ScrollUi.StreamClass;
    streamEl.append(...nodes);
    this.#streamElement = streamEl;
    this.#container.replaceChildren(streamEl);
  }

  /**
   * @returns {number}
   */
  #distanceFromBottom() {
    const scrollHeight = Number(this.#container.scrollHeight ?? ChatView.#Zero);
    const scrollTop = Number(this.#container.scrollTop ?? ChatView.#Zero);
    const clientHeight = Number(this.#container.clientHeight ?? ChatView.#Zero);
    if (
      !Number.isFinite(scrollHeight) ||
      !Number.isFinite(scrollTop) ||
      !Number.isFinite(clientHeight) ||
      clientHeight <= ChatView.#Zero ||
      scrollHeight <= clientHeight
    ) {
      return ChatView.#Zero;
    }
    return Math.max(ChatView.#Zero, scrollHeight - scrollTop - clientHeight);
  }

  /**
   * @returns {void}
   */
  #applyHiddenScrollButtonState() {
    if (this.#scrollBottomButton === null) {
      return;
    }
    this.#scrollBottomButton.className = ChatView.#ScrollUi.ButtonHiddenClass;
    this.#scrollBottomButton.textContent = ChatView.#ScrollUi.JumpLabel;
    this.#scrollBottomButton.setAttribute(ChatView.#AriaLabelAttr, ChatView.#ScrollUi.JumpLabel);
  }

  /**
   * @param {{markUnreadIfAway?: boolean}} [options]
   * @returns {void}
   */
  #syncScrollBottomButton({ markUnreadIfAway = false } = {}) {
    if (this.#scrollBottomButton === null) {
      return;
    }
    if (!this.#hasCampaign) {
      this.#hasUnreadBelow = false;
      this.#clearSmoothScrollTracking();
      this.#applyHiddenScrollButtonState();
      return;
    }
    const distance = this.#distanceFromBottom();
    const away = distance > ChatView.#ScrollUi.ThresholdPx;
    if (this.#smoothScrollTargetTop !== null) {
      if (markUnreadIfAway && away) {
        this.#hasUnreadBelow = true;
      }
      return;
    }
    if (!away) {
      this.#hasUnreadBelow = false;
      this.#applyHiddenScrollButtonState();
      return;
    }
    if (markUnreadIfAway) {
      this.#hasUnreadBelow = true;
    }
    if (this.#hasUnreadBelow) {
      this.#scrollBottomButton.className = ChatView.#ScrollUi.ButtonHasNewClass;
      this.#scrollBottomButton.textContent = ChatView.#ScrollUi.NewReplyLabel;
      this.#scrollBottomButton.setAttribute(ChatView.#AriaLabelAttr, ChatView.#ScrollUi.NewReplyAriaLabel);
    } else {
      this.#scrollBottomButton.className = ChatView.#ScrollUi.ButtonClass;
      this.#scrollBottomButton.textContent = ChatView.#ScrollUi.JumpLabel;
      this.#scrollBottomButton.setAttribute(ChatView.#AriaLabelAttr, ChatView.#ScrollUi.JumpLabel);
    }
  }
}
