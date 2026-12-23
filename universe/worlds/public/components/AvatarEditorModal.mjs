import { AlertBanner } from './AlertBanner.mjs';
import { AvatarPromptBuilder } from './AvatarPromptBuilder.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { ImageProviderOptionView } from './ImageProviderOptionView.mjs';
import { ModalLayer } from './ModalLayer.mjs';
import { ModelCatalogView } from './ModelCatalogView.mjs';
import { VisualStylePresets } from './VisualStylePresets.mjs';

export class AvatarEditorModal {
  static ViewportSize = 256;
  static MaxBytes = 256 * 1024;
  static MinZoom = 1;
  static MaxZoom = 3;
  static ZoomStep = 0.05;
  static ExportQualities = Object.freeze([0.86, 0.74, 0.62, 0.50]);
  static AllowedMimeTypes = Object.freeze(['image/png', 'image/jpeg', 'image/webp']);

  static #ExportMimeOrder = Object.freeze(['image/webp', 'image/jpeg']);

  static #Mode = Object.freeze({
    Upload: 'upload',
    Generate: 'generate',
  });

  static #Busy = Object.freeze({
    Saving: 'saving',
    Generating: 'generating',
    SavingDefault: 'savingDefault',
    Removing: 'removing',
  });

  static #InvalidField = Object.freeze({
    Model: 'model',
    Prompt: 'prompt',
  });

  static #Id = Object.freeze({
    Title: 'avatar-editor-title',
    CloseBtn: 'avatar-editor-close-btn',
    TabUpload: 'avatar-tab-upload',
    TabGenerate: 'avatar-tab-generate',
    Dropzone: 'avatar-dropzone',
    FileInput: 'avatar-file-input',
    ModelFilter: 'avatar-model-filter',
    ModelSelect: 'avatar-model-select',
    ModelInput: 'avatar-model-input',
    ProviderOptionsNotice: 'avatar-provider-options-notice',
    SetDefaultModelBtn: 'avatar-set-default-model-btn',
    RefreshModelsBtn: 'avatar-refresh-models-btn',
    StyleSelect: 'avatar-style-select',
    PromptInput: 'avatar-prompt-input',
    ResetPromptBtn: 'avatar-reset-prompt-btn',
    GenerateBtn: 'avatar-generate-btn',
    CropCanvas: 'avatar-crop-canvas',
    ZoomSlider: 'avatar-zoom-slider',
    ZoomValue: 'avatar-zoom-value',
    ResetCropBtn: 'avatar-reset-crop-btn',
    RemoveBtn: 'avatar-remove-btn',
    CancelBtn: 'avatar-cancel-btn',
    SaveBtn: 'avatar-save-btn',
  });

  static #Class = Object.freeze({
    Backdrop: 'modal-backdrop',
    Card: 'modal-card avatar-editor-card',
    ScrollSelector: '.modal-card',
    Header: 'modal-header',
    Title: 'modal-title',
    Body: 'modal-body',
    Layout: 'avatar-editor-layout',
    Controls: 'avatar-editor-controls',
    Footer: 'modal-footer',
    FooterLeft: 'avatar-footer-left',
    FooterActions: 'modal-footer-actions',
    SourceTabs: 'avatar-source-tabs',
    TabBtn: 'pill-btn',
    TabBtnActive: 'pill-btn is-active',
    UploadPanel: 'avatar-upload-panel',
    Dropzone: 'avatar-dropzone',
    DropzoneOver: 'avatar-dropzone is-dragover',
    GeneratePanel: 'avatar-generate-panel',
    ModelGroup: 'model-slot-group',
    ActionSplit: 'action-row-split',
    CropStage: 'avatar-crop-stage',
    CropFrame: 'avatar-crop-frame',
    CropCanvas: 'avatar-crop-canvas',
    CropPlaceholder: 'avatar-crop-placeholder',
    ZoomRow: 'avatar-zoom-row',
    ZoomSlider: 'avatar-zoom-slider',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    FieldControlInvalid: 'field-control is-invalid',
    IsInvalid: 'is-invalid',
    RequiredMarker: 'required-marker',
    Meta: 'item-meta',
    AlertDanger: 'inline-alert is-danger',
    AlertSuccess: 'inline-alert is-success',
    AlertWarning: 'inline-alert is-warning',
    Btn: 'btn',
    BtnPrimary: 'btn-primary',
    BtnSecondary: 'btn-secondary',
    BtnGhost: 'btn-ghost',
    BtnDanger: 'is-danger',
    BtnCompact: 'btn-compact',
    BtnLoading: 'is-loading',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    HeadingTwo: 'h2',
    Button: 'button',
    Input: 'input',
    Label: 'label',
    Select: 'select',
    Option: 'option',
    Textarea: 'textarea',
    Canvas: 'canvas',
    Span: 'span',
    Paragraph: 'p',
  });

  static #Attr = Object.freeze({
    Role: 'role',
    Dialog: 'dialog',
    Status: 'status',
    Tablist: 'tablist',
    Tab: 'tab',
    AriaModal: 'aria-modal',
    AriaLabelledBy: 'aria-labelledby',
    AriaLabel: 'aria-label',
    AriaSelected: 'aria-selected',
    AriaInvalid: 'aria-invalid',
    AriaHidden: 'aria-hidden',
    For: 'for',
    TabIndex: 'tabindex',
    True: 'true',
    False: 'false',
  });

  static #Type = Object.freeze({
    Object: 'object',
    Function: 'function',
    String: 'string',
    Undefined: 'undefined',
    Button: 'button',
    File: 'file',
    Search: 'search',
    Text: 'text',
    Range: 'range',
    Canvas2d: '2d',
  });

  static #Event = Object.freeze({
    Click: 'click',
    Change: 'change',
    Input: 'input',
    Keydown: 'keydown',
    Paste: 'paste',
    DragOver: 'dragover',
    DragLeave: 'dragleave',
    Drop: 'drop',
    PointerDown: 'pointerdown',
    PointerMove: 'pointermove',
    PointerUp: 'pointerup',
    PointerCancel: 'pointercancel',
    Wheel: 'wheel',
  });

  static #Key = Object.freeze({
    Escape: 'Escape',
    ArrowUp: 'ArrowUp',
    ArrowDown: 'ArrowDown',
    ArrowLeft: 'ArrowLeft',
    ArrowRight: 'ArrowRight',
  });

  static #Variant = Object.freeze({
    Primary: 'primary',
    Secondary: 'secondary',
    Ghost: 'ghost',
    Danger: 'danger',
  });

  static #Copy = Object.freeze({
    Empty: '',
    Space: ' ',
    TitlePrefix: 'Avatar for ',
    DefaultCharacterName: 'Character',
    Close: 'Close',
    Cancel: 'Cancel',
    SourceTabsLabel: 'Avatar source',
    UploadTab: 'Upload / Paste',
    GenerateTab: 'Generate with AI',
    FileLabel: 'Choose PNG, JPEG, or WebP image',
    AcceptMimeTypes: 'image/png,image/jpeg,image/webp',
    DropHint: 'Drop an image here or press Ctrl+V to paste from your clipboard.',
    ModelFilterLabel: 'Filter image models',
    ModelFilterPlaceholder: 'Filter image models...',
    ModelSelectLabel: 'Image-capable OpenRouter model',
    ModelEmptyOption: 'Select an image-capable OpenRouter model...',
    ModelHiddenOption: 'Saved image model hidden by filter (type or clear filter)',
    ModelInputLabel: 'Image model ID',
    ModelInputPlaceholder: 'OpenRouter image model ID',
    SetDefaultModel: 'Set as default',
    SavingDefaultModel: 'Saving default...',
    DefaultModelSaved: 'Default avatar model saved.',
    StyleLabel: 'Art style preset',
    PromptLabel: 'Portrait prompt',
    PromptPlaceholder: 'Describe the character portrait...',
    ResetPrompt: 'Reset from card',
    Generate: 'Generate',
    Generating: 'Generating portrait...',
    GeneratedLoaded: 'Generated portrait loaded into crop preview. Adjust framing and click Save avatar.',
    CropCanvasLabel: 'Portrait crop preview',
    CropHint: 'Drag to reposition, scroll or use slider to zoom, arrow keys to nudge.',
    CropPlaceholder: 'Upload, paste, or generate an image to preview.',
    ZoomLabel: 'Zoom',
    ZoomSuffix: 'x',
    ResetCrop: 'Reset framing',
    RemoveAvatar: 'Remove avatar',
    SaveAvatar: 'Save avatar',
    SavingAvatar: 'Saving...',
    ConfirmRemoveTitle: 'Remove portrait avatar?',
    ConfirmRemovePrefix: 'Remove the saved portrait avatar for "',
    ConfirmRemoveSuffix: '"? The character will return to an initials badge.',
    ConfirmRemoveAction: 'Remove Avatar',
    ConfirmRemoveBusy: 'Removing...',
    ErrorUnsupportedFile: 'Please select a PNG, JPEG, or WebP image file.',
    ErrorImageLoad: 'Could not load that image file.',
    ErrorClipboardMissing: 'Clipboard did not contain a PNG, JPEG, or WebP image.',
    ErrorUrlApiMissing: 'Browser file preview API is unavailable.',
    ErrorNoImageModel: 'Select or enter an image-capable OpenRouter model.',
    ErrorNoPrompt: 'Enter a portrait prompt before generating.',
    ErrorInvalidGeneration: 'Image generation did not return a valid portrait payload.',
    ErrorOversizedExport: 'Exported portrait exceeds 256 KB. Try zooming in or using another image.',
    ErrorCanvasUnavailable: 'Canvas 2D context is unavailable.',
    WarningNoImageModels: 'No image-capable models in the current catalog. Click Refresh OpenRouter models or enter a model ID manually.',
    RequiredMarker: '*',
    DataUriPrefix: 'data:',
    DataBase64Marker: ';base64,',
    DoublePad: '==',
    SinglePad: '=',
    ClipboardFileKind: 'file',
    ImageMimePrefix: 'image/',
  });

  static #Numbers = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    HalfDivisor: 2,
    ZoomDecimals: 2,
    DefaultPointerId: 1,
    WheelZoomStep: 0.1,
    ArrowNudgePx: 12,
    PromptRows: 4,
  });

  static #Error = Object.freeze({
    Options: 'AvatarEditorModal options must be a plain object.',
    ModalRoot: 'modalRoot element is required.',
    CallbacksRequired: 'onSaveAvatar, onDeleteAvatar, onGenerateAvatar, and onRequestConfirm callbacks are required.',
    OptionalCallback: 'Optional AvatarEditorModal callbacks must be functions or null.',
    OpenOptions: 'AvatarEditorModal.open requires campaign and character objects.',
    InvalidAvatarAdapter: 'AvatarEditorModal avatarAdapter must provide putAvatar, deleteAvatar, generateAvatar, and avatarUrl functions.',
  });

  #modalRoot;
  #documentRef;
  #windowRef;
  #avatarUrlBuilder;
  #onSaveAvatar;
  #onDeleteAvatar;
  #onGenerateAvatar;
  #onSaveDefaultImageModel;
  #onRefreshModels;
  #onRequestConfirm;
  #isConfirmOpen;
  #successAutoDismissMs;

  #state = null;
  #keyHandler = null;
  #pasteHandler = null;
  #backdropElement = null;
  #statusAutoDismissCancel = null;
  #requestSeq = 0;

  /**
   * @param {{modalRoot: HTMLElement, documentRef?: Document | null, windowRef?: Window | object | null, avatarUrlBuilder?: ((characterId: string, updatedAt: string | null) => string) | null, onSaveAvatar: (campaignId: string, characterId: string, payload: {mimeType: string, dataBase64: string, prompt: string}) => Promise<object>, onDeleteAvatar: (campaignId: string, characterId: string) => Promise<object>, onGenerateAvatar: (campaignId: string, characterId: string, payload: {model: string, prompt: string}, options?: {signal?: AbortSignal}) => Promise<{mimeType: string, dataBase64: string}>, onSaveDefaultImageModel?: ((modelId: string) => Promise<void>) | null, onRefreshModels?: (() => Promise<void>) | null, onRequestConfirm: (options: {title: string, message: string, confirmLabel: string, busyLabel: string, onConfirm: () => Promise<void>}) => void, isConfirmOpen?: (() => boolean) | null, successAutoDismissMs?: number}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== AvatarEditorModal.#Type.Object || Array.isArray(options)) {
      throw new TypeError(AvatarEditorModal.#Error.Options);
    }
    const {
      modalRoot,
      documentRef = null,
      windowRef = null,
      avatarUrlBuilder = null,
      onSaveAvatar,
      onDeleteAvatar,
      onGenerateAvatar,
      onSaveDefaultImageModel = null,
      onRefreshModels = null,
      onRequestConfirm,
      isConfirmOpen = null,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
    } = options;
    if (modalRoot === null || typeof modalRoot !== AvatarEditorModal.#Type.Object) {
      throw new TypeError(AvatarEditorModal.#Error.ModalRoot);
    }
    for (const requiredCb of [onSaveAvatar, onDeleteAvatar, onGenerateAvatar, onRequestConfirm]) {
      if (typeof requiredCb !== AvatarEditorModal.#Type.Function) {
        throw new TypeError(AvatarEditorModal.#Error.CallbacksRequired);
      }
    }
    for (const optionalCb of [avatarUrlBuilder, onSaveDefaultImageModel, onRefreshModels, isConfirmOpen]) {
      if (optionalCb !== null && typeof optionalCb !== AvatarEditorModal.#Type.Function) {
        throw new TypeError(AvatarEditorModal.#Error.OptionalCallback);
      }
    }

    this.#modalRoot = modalRoot;
    this.#documentRef = documentRef ?? (typeof document !== AvatarEditorModal.#Type.Undefined ? document : null);
    this.#windowRef = windowRef ?? (typeof window !== AvatarEditorModal.#Type.Undefined ? window : null);
    this.#avatarUrlBuilder = avatarUrlBuilder;
    this.#onSaveAvatar = onSaveAvatar;
    this.#onDeleteAvatar = onDeleteAvatar;
    this.#onGenerateAvatar = onGenerateAvatar;
    this.#onSaveDefaultImageModel = onSaveDefaultImageModel;
    this.#onRefreshModels = onRefreshModels;
    this.#onRequestConfirm = onRequestConfirm;
    this.#isConfirmOpen = isConfirmOpen ?? (() => false);
    this.#successAutoDismissMs = successAutoDismissMs;
  }

  /**
   * @param {{imageWidth: number, imageHeight: number, viewportSize?: number, zoom?: number, panX?: number, panY?: number}} options
   * @returns {Readonly<{drawX: number, drawY: number, drawWidth: number, drawHeight: number, panX: number, panY: number, zoom: number}>}
   */
  static computeDrawRect({
    imageWidth,
    imageHeight,
    viewportSize = AvatarEditorModal.ViewportSize,
    zoom = AvatarEditorModal.MinZoom,
    panX = AvatarEditorModal.#Numbers.Zero,
    panY = AvatarEditorModal.#Numbers.Zero,
  }) {
    const safeZoom = Number.isFinite(zoom)
      ? Math.max(AvatarEditorModal.MinZoom, Math.min(AvatarEditorModal.MaxZoom, zoom))
      : AvatarEditorModal.MinZoom;
    if (
      !Number.isFinite(imageWidth) ||
      !Number.isFinite(imageHeight) ||
      !Number.isFinite(viewportSize) ||
      imageWidth <= AvatarEditorModal.#Numbers.Zero ||
      imageHeight <= AvatarEditorModal.#Numbers.Zero ||
      viewportSize <= AvatarEditorModal.#Numbers.Zero
    ) {
      return Object.freeze({
        drawX: AvatarEditorModal.#Numbers.Zero,
        drawY: AvatarEditorModal.#Numbers.Zero,
        drawWidth: AvatarEditorModal.#Numbers.Zero,
        drawHeight: AvatarEditorModal.#Numbers.Zero,
        panX: AvatarEditorModal.#Numbers.Zero,
        panY: AvatarEditorModal.#Numbers.Zero,
        zoom: safeZoom,
      });
    }

    const coverScale = Math.max(viewportSize / imageWidth, viewportSize / imageHeight);
    const scale = coverScale * safeZoom;
    const drawWidth = imageWidth * scale;
    const drawHeight = imageHeight * scale;
    const maxPanX = Math.max(AvatarEditorModal.#Numbers.Zero, (drawWidth - viewportSize) / AvatarEditorModal.#Numbers.HalfDivisor);
    const maxPanY = Math.max(AvatarEditorModal.#Numbers.Zero, (drawHeight - viewportSize) / AvatarEditorModal.#Numbers.HalfDivisor);
    const safePanX = Number.isFinite(panX) ? panX : AvatarEditorModal.#Numbers.Zero;
    const safePanY = Number.isFinite(panY) ? panY : AvatarEditorModal.#Numbers.Zero;
    const clampedPanX = Math.max(-maxPanX, Math.min(maxPanX, safePanX));
    const clampedPanY = Math.max(-maxPanY, Math.min(maxPanY, safePanY));
    const rawDrawX = (viewportSize - drawWidth) / AvatarEditorModal.#Numbers.HalfDivisor + clampedPanX;
    const rawDrawY = (viewportSize - drawHeight) / AvatarEditorModal.#Numbers.HalfDivisor + clampedPanY;
    const drawX = Math.min(AvatarEditorModal.#Numbers.Zero, Math.max(viewportSize - drawWidth, rawDrawX));
    const drawY = Math.min(AvatarEditorModal.#Numbers.Zero, Math.max(viewportSize - drawHeight, rawDrawY));

    return Object.freeze({
      drawX,
      drawY,
      drawWidth,
      drawHeight,
      panX: clampedPanX,
      panY: clampedPanY,
      zoom: safeZoom,
    });
  }

  /**
   * @returns {boolean}
   */
  isOpen() {
    return this.#state !== null;
  }

  /**
   * @param {object | null} campaign
   * @param {object} character
   * @returns {object}
   */
  static #resolvePromptCampaign(campaign, character) {
    if (campaign !== null && typeof campaign === AvatarEditorModal.#Type.Object) {
      return campaign;
    }
    const card = character?.card !== null && typeof character?.card === AvatarEditorModal.#Type.Object
      ? character.card
      : null;
    const scenarioText = typeof card?.scenario === AvatarEditorModal.#Type.String
      ? card.scenario.trim()
      : AvatarEditorModal.#Copy.Empty;
    const summaryText = typeof card?.personalitySummary === AvatarEditorModal.#Type.String
      ? card.personalitySummary.trim()
      : AvatarEditorModal.#Copy.Empty;
    return {
      premise: scenarioText.length > AvatarEditorModal.#Numbers.Zero ? scenarioText : summaryText,
      styleNotes: AvatarEditorModal.#Copy.Empty,
    };
  }

  /**
   * @param {object | null} campaign
   * @returns {string}
   */
  static #resolveCampaignCustomStyle(campaign) {
    if (
      campaign === null ||
      typeof campaign !== AvatarEditorModal.#Type.Object ||
      campaign.visualStyle === null ||
      typeof campaign.visualStyle !== AvatarEditorModal.#Type.Object ||
      typeof campaign.visualStyle.customStyle !== AvatarEditorModal.#Type.String
    ) {
      return AvatarEditorModal.#Copy.Empty;
    }
    return campaign.visualStyle.customStyle.trim();
  }

  /**
   * @param {unknown} response
   * @returns {object | null}
   */
  static #unwrapEntity(response) {
    const candidate = response?.character ?? response?.characterTemplate ?? response;
    return candidate !== null && typeof candidate === AvatarEditorModal.#Type.Object && !Array.isArray(candidate)
      ? candidate
      : null;
  }

  /**
   * @param {{campaign?: object | null, character: object, avatarAdapter?: {putAvatar: (payload: {mimeType: string, dataBase64: string, prompt: string}, opts?: object) => Promise<object>, deleteAvatar: (opts?: object) => Promise<object>, generateAvatar: (payload: {model: string, prompt: string}, opts?: {signal?: AbortSignal}) => Promise<{mimeType: string, dataBase64: string}>, avatarUrl: (entity: object) => string} | null, catalog?: object | null, settings?: object | null, triggerElement?: HTMLElement | null, onAfterClose?: ((latestCharacter: object) => void) | null}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  open(options = {}) {
    if (
      options === null ||
      typeof options !== AvatarEditorModal.#Type.Object ||
      Array.isArray(options) ||
      options.character === null ||
      typeof options.character !== AvatarEditorModal.#Type.Object
    ) {
      throw new TypeError(AvatarEditorModal.#Error.OpenOptions);
    }

    const {
      campaign = null,
      character,
      avatarAdapter = null,
      catalog = null,
      settings = null,
      triggerElement = null,
      onAfterClose = null,
    } = options;

    if (avatarAdapter !== null) {
      if (
        typeof avatarAdapter !== AvatarEditorModal.#Type.Object ||
        Array.isArray(avatarAdapter) ||
        typeof avatarAdapter.putAvatar !== AvatarEditorModal.#Type.Function ||
        typeof avatarAdapter.deleteAvatar !== AvatarEditorModal.#Type.Function ||
        typeof avatarAdapter.generateAvatar !== AvatarEditorModal.#Type.Function ||
        typeof avatarAdapter.avatarUrl !== AvatarEditorModal.#Type.Function
      ) {
        throw new TypeError(AvatarEditorModal.#Error.InvalidAvatarAdapter);
      }
      if (campaign !== null && (typeof campaign !== AvatarEditorModal.#Type.Object || Array.isArray(campaign))) {
        throw new TypeError(AvatarEditorModal.#Error.OpenOptions);
      }
    } else if (campaign === null || typeof campaign !== AvatarEditorModal.#Type.Object || Array.isArray(campaign)) {
      throw new TypeError(AvatarEditorModal.#Error.OpenOptions);
    }

    this.close({ restoreFocus: false, runAfterClose: false });
    this.#requestSeq += AvatarEditorModal.#Numbers.One;

    const rawCampaignStylePreset = campaign !== null &&
      typeof campaign === AvatarEditorModal.#Type.Object &&
      campaign.visualStyle !== null &&
      typeof campaign.visualStyle === AvatarEditorModal.#Type.Object
      ? campaign.visualStyle.stylePreset
      : null;
    const defaultPresetId = VisualStylePresets.isValidStylePreset(rawCampaignStylePreset)
      ? rawCampaignStylePreset
      : AvatarPromptBuilder.StylePresets[AvatarEditorModal.#Numbers.Zero].id;
    const campaignCustomStyle = AvatarEditorModal.#resolveCampaignCustomStyle(campaign);
    const savedPrompt = typeof character.avatarPrompt === AvatarEditorModal.#Type.String
      ? character.avatarPrompt.trim()
      : AvatarEditorModal.#Copy.Empty;
    const initialPrompt = savedPrompt.length > AvatarEditorModal.#Numbers.Zero
      ? savedPrompt
      : AvatarPromptBuilder.build({
          character,
          campaign: AvatarEditorModal.#resolvePromptCampaign(campaign, character),
          stylePresetId: defaultPresetId,
          customStyle: campaignCustomStyle,
        });
    const initialStylePresetId = savedPrompt.length > AvatarEditorModal.#Numbers.Zero
      ? AvatarPromptBuilder.detectStylePreset(savedPrompt)
      : defaultPresetId;
    const initialModel = typeof settings?.avatarImageModel === AvatarEditorModal.#Type.String
      ? settings.avatarImageModel.trim()
      : AvatarEditorModal.#Copy.Empty;

    this.#state = {
      campaign,
      character,
      avatarAdapter,
      latestCharacter: character,
      catalog,
      settings,
      triggerElement,
      onAfterClose: typeof onAfterClose === AvatarEditorModal.#Type.Function ? onAfterClose : null,
      mode: AvatarEditorModal.#Mode.Upload,
      modelFilter: AvatarEditorModal.#Copy.Empty,
      selectedModel: initialModel,
      stylePresetId: initialStylePresetId,
      promptText: initialPrompt,
      promptDirty: savedPrompt.length > AvatarEditorModal.#Numbers.Zero,
      zoom: AvatarEditorModal.MinZoom,
      panX: AvatarEditorModal.#Numbers.Zero,
      panY: AvatarEditorModal.#Numbers.Zero,
      imageLoaded: false,
      imageWidth: AvatarEditorModal.#Numbers.Zero,
      imageHeight: AvatarEditorModal.#Numbers.Zero,
      imageElement: null,
      activeBlobUrl: null,
      busyAction: null,
      catalogLoading: false,
      catalogError: AvatarEditorModal.#Copy.Empty,
      dismissedCatalogWarning: AvatarEditorModal.#Copy.Empty,
      dismissedNoImageModelsWarning: false,
      refreshFocusPending: false,
      invalidField: null,
      errorMessage: AvatarEditorModal.#Copy.Empty,
      statusMessage: AvatarEditorModal.#Copy.Empty,
      generateAbortController: null,
      activePointerId: null,
      dragStartX: AvatarEditorModal.#Numbers.Zero,
      dragStartY: AvatarEditorModal.#Numbers.Zero,
      dragStartPanX: AvatarEditorModal.#Numbers.Zero,
      dragStartPanY: AvatarEditorModal.#Numbers.Zero,
    };

    if (
      this.#documentRef !== null &&
      typeof this.#documentRef.addEventListener === AvatarEditorModal.#Type.Function
    ) {
      this.#keyHandler = (event) => {
        if (event.key === AvatarEditorModal.#Key.Escape) {
          if (this.#isConfirmOpen()) {
            return;
          }
          if (
            this.#state !== null &&
            this.#state.busyAction !== AvatarEditorModal.#Busy.Saving &&
            this.#state.busyAction !== AvatarEditorModal.#Busy.Removing
          ) {
            event.preventDefault();
            this.close();
          }
        }
      };
      this.#documentRef.addEventListener(AvatarEditorModal.#Event.Keydown, this.#keyHandler);
    }

    const pasteTarget = this.#pasteTarget();
    if (pasteTarget !== null) {
      this.#pasteHandler = (event) => {
        if (
          this.#state === null ||
          this.#state.busyAction === AvatarEditorModal.#Busy.Saving ||
          this.#state.busyAction === AvatarEditorModal.#Busy.Removing
        ) {
          return;
        }
        const clipboardData = event?.clipboardData ?? null;
        if (clipboardData === null) {
          return;
        }
        let pastedFile = null;
        let sawFileCandidate = false;
        const items = clipboardData.items;
        if (items !== undefined && items !== null) {
          for (const item of Array.from(items)) {
            if (
              item !== null &&
              typeof item === AvatarEditorModal.#Type.Object &&
              (item.kind === AvatarEditorModal.#Copy.ClipboardFileKind ||
                (typeof item.type === AvatarEditorModal.#Type.String &&
                  item.type.toLowerCase().startsWith(AvatarEditorModal.#Copy.ImageMimePrefix))) &&
              typeof item.getAsFile === AvatarEditorModal.#Type.Function
            ) {
              sawFileCandidate = true;
              const extracted = item.getAsFile();
              if (extracted !== null && extracted !== undefined) {
                pastedFile = extracted;
                break;
              }
            }
          }
        }
        if (pastedFile === null && clipboardData.files !== undefined && clipboardData.files !== null) {
          const filesList = Array.from(clipboardData.files);
          if (filesList.length > AvatarEditorModal.#Numbers.Zero) {
            sawFileCandidate = true;
            pastedFile = filesList[AvatarEditorModal.#Numbers.Zero];
          }
        }
        if (!sawFileCandidate) {
          return;
        }
        if (typeof event.preventDefault === AvatarEditorModal.#Type.Function) {
          event.preventDefault();
        }
        if (pastedFile === null) {
          this.#state.errorMessage = AvatarEditorModal.#Copy.ErrorClipboardMissing;
          this.#setStatusMessage(this.#state, AvatarEditorModal.#Copy.Empty);
          this.#render({ revealAlert: true });
          return;
        }
        this.#handleImageFile(pastedFile);
      };
      pasteTarget.addEventListener(AvatarEditorModal.#Event.Paste, this.#pasteHandler);
    }

    this.#render({ focusClose: true });

    if (character.hasAvatar === true) {
      const existingUrl = avatarAdapter !== null
        ? avatarAdapter.avatarUrl(character)
        : (this.#avatarUrlBuilder !== null
            ? this.#avatarUrlBuilder(character.id, character.avatarUpdatedAt ?? null)
            : AvatarEditorModal.#Copy.Empty);
      if (
        typeof existingUrl === AvatarEditorModal.#Type.String &&
        existingUrl.length > AvatarEditorModal.#Numbers.Zero
      ) {
        void this.#loadPreviewImage(existingUrl, { isBlobUrl: false, reportError: false });
      }
    }
  }

  /**
   * @param {object | null} catalog
   * @param {{loading?: boolean, errorMessage?: string}} [options]
   * @returns {void}
   */
  setCatalog(catalog, { loading = false, errorMessage = AvatarEditorModal.#Copy.Empty } = {}) {
    if (this.#state === null) {
      return;
    }
    this.#state.catalog = catalog;
    this.#state.catalogLoading = Boolean(loading);
    this.#state.catalogError = typeof errorMessage === AvatarEditorModal.#Type.String
      ? errorMessage
      : String(errorMessage ?? AvatarEditorModal.#Copy.Empty);
    this.#state.dismissedCatalogWarning = AvatarEditorModal.#Copy.Empty;
    this.#state.dismissedNoImageModelsWarning = false;

    const refreshReturn = FocusKeeper.takeRefreshReturn({
      isLoading: this.#state.catalogLoading,
      isPending: this.#state.refreshFocusPending,
      refreshButtonId: AvatarEditorModal.#Id.RefreshModelsBtn,
    });
    this.#state.refreshFocusPending = refreshReturn.isPending;
    this.#render({ returnFocusId: refreshReturn.returnFocusId });
  }

  /**
   * @param {object | null} settings
   * @returns {void}
   */
  setSettings(settings) {
    if (this.#state === null) {
      return;
    }
    this.#state.settings = settings;
    const savedDefault = typeof settings?.avatarImageModel === AvatarEditorModal.#Type.String
      ? settings.avatarImageModel.trim()
      : AvatarEditorModal.#Copy.Empty;
    if (this.#state.selectedModel.length === AvatarEditorModal.#Numbers.Zero && savedDefault.length > AvatarEditorModal.#Numbers.Zero) {
      this.#state.selectedModel = savedDefault;
      if (this.#state.invalidField === AvatarEditorModal.#InvalidField.Model) {
        this.#state.invalidField = null;
      }
    }
    this.#render();
  }

  /**
   * @param {{restoreFocus?: boolean, runAfterClose?: boolean}} [options]
   * @returns {void}
   */
  close({ restoreFocus = true, runAfterClose = true } = {}) {
    const previousTrigger = this.#state?.triggerElement ?? null;
    const afterClose = this.#state?.onAfterClose ?? null;
    const latestCharacter = this.#state?.latestCharacter ?? null;

    this.#requestSeq += AvatarEditorModal.#Numbers.One;
    this.#cancelStatusAutoDismiss();
    if (this.#state?.generateAbortController !== null && this.#state?.generateAbortController !== undefined) {
      this.#state.generateAbortController.abort();
      this.#state.generateAbortController = null;
    }
    this.#revokeBlobUrl();

    if (
      this.#keyHandler !== null &&
      this.#documentRef !== null &&
      typeof this.#documentRef.removeEventListener === AvatarEditorModal.#Type.Function
    ) {
      this.#documentRef.removeEventListener(AvatarEditorModal.#Event.Keydown, this.#keyHandler);
    }
    this.#keyHandler = null;

    const pasteTarget = this.#pasteTarget();
    if (this.#pasteHandler !== null && pasteTarget !== null) {
      pasteTarget.removeEventListener(AvatarEditorModal.#Event.Paste, this.#pasteHandler);
    }
    this.#pasteHandler = null;

    this.#state = null;
    ModalLayer.unmount(this.#modalRoot, this.#backdropElement);
    this.#backdropElement = null;

    if (runAfterClose && afterClose !== null && latestCharacter !== null) {
      afterClose(latestCharacter);
      return;
    }
    if (
      restoreFocus &&
      previousTrigger !== null &&
      typeof previousTrigger.focus === AvatarEditorModal.#Type.Function
    ) {
      previousTrigger.focus();
    }
  }

  /**
   * @returns {void}
   */
  #cancelStatusAutoDismiss() {
    if (this.#statusAutoDismissCancel !== null) {
      this.#statusAutoDismissCancel();
      this.#statusAutoDismissCancel = null;
    }
  }

  /**
   * @param {object} state
   * @param {string} message
   * @returns {void}
   */
  #setStatusMessage(state, message) {
    this.#cancelStatusAutoDismiss();
    state.statusMessage = message;
    if (message.length > AvatarEditorModal.#Numbers.Zero) {
      this.#statusAutoDismissCancel = AlertBanner.scheduleAutoDismiss(() => {
        this.#statusAutoDismissCancel = null;
        if (this.#state === state) {
          state.statusMessage = AvatarEditorModal.#Copy.Empty;
          this.#render();
        }
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @returns {object | null}
   */
  #pasteTarget() {
    if (
      this.#windowRef !== null &&
      typeof this.#windowRef.addEventListener === AvatarEditorModal.#Type.Function &&
      typeof this.#windowRef.removeEventListener === AvatarEditorModal.#Type.Function
    ) {
      return this.#windowRef;
    }
    if (
      this.#documentRef !== null &&
      typeof this.#documentRef.addEventListener === AvatarEditorModal.#Type.Function &&
      typeof this.#documentRef.removeEventListener === AvatarEditorModal.#Type.Function
    ) {
      return this.#documentRef;
    }
    return null;
  }

  /**
   * @returns {void}
   */
  #revokeBlobUrl() {
    if (this.#state === null || this.#state.activeBlobUrl === null) {
      return;
    }
    const urlApi = this.#windowRef?.URL ?? (typeof URL !== AvatarEditorModal.#Type.Undefined ? URL : null);
    if (urlApi !== null && typeof urlApi.revokeObjectURL === AvatarEditorModal.#Type.Function) {
      urlApi.revokeObjectURL(this.#state.activeBlobUrl);
    }
    this.#state.activeBlobUrl = null;
  }

  /**
   * @param {object | null} file
   * @returns {void}
   */
  #handleImageFile(file) {
    if (this.#state === null) {
      return;
    }
    const rawMime = file !== null && typeof file === AvatarEditorModal.#Type.Object && typeof file.type === AvatarEditorModal.#Type.String
      ? file.type.trim().toLowerCase()
      : AvatarEditorModal.#Copy.Empty;
    if (!AvatarEditorModal.AllowedMimeTypes.includes(rawMime)) {
      this.#state.errorMessage = AvatarEditorModal.#Copy.ErrorUnsupportedFile;
      this.#setStatusMessage(this.#state, AvatarEditorModal.#Copy.Empty);
      this.#render({ revealAlert: true });
      return;
    }

    const urlApi = this.#windowRef?.URL ?? (typeof URL !== AvatarEditorModal.#Type.Undefined ? URL : null);
    if (urlApi === null || typeof urlApi.createObjectURL !== AvatarEditorModal.#Type.Function) {
      this.#state.errorMessage = AvatarEditorModal.#Copy.ErrorUrlApiMissing;
      this.#setStatusMessage(this.#state, AvatarEditorModal.#Copy.Empty);
      this.#render({ revealAlert: true });
      return;
    }

    this.#revokeBlobUrl();
    const blobUrl = urlApi.createObjectURL(file);
    this.#state.activeBlobUrl = blobUrl;
    this.#state.errorMessage = AvatarEditorModal.#Copy.Empty;
    this.#setStatusMessage(this.#state, AvatarEditorModal.#Copy.Empty);
    void this.#loadPreviewImage(blobUrl, { isBlobUrl: true, reportError: true });
  }

  /**
   * @param {string} srcUrl
   * @param {{isBlobUrl: boolean, reportError?: boolean}} [options]
   * @returns {Promise<boolean>}
   */
  #loadPreviewImage(srcUrl, { isBlobUrl, reportError = true } = {}) {
    const state = this.#state;
    if (state === null) {
      return Promise.resolve(false);
    }
    const requestSeq = ++this.#requestSeq;
    const ImageCtor = this.#windowRef?.Image ?? (typeof Image !== AvatarEditorModal.#Type.Undefined ? Image : null);
    if (typeof ImageCtor !== AvatarEditorModal.#Type.Function) {
      if (isBlobUrl && this.#state === state) {
        this.#revokeBlobUrl();
      }
      if (reportError && this.#state === state) {
        state.errorMessage = AvatarEditorModal.#Copy.ErrorImageLoad;
        this.#render({ revealAlert: true });
      }
      return Promise.resolve(false);
    }

    return new Promise((resolve) => {
      const imageEl = new ImageCtor();
      imageEl.onload = () => {
        if (this.#state !== state || requestSeq !== this.#requestSeq) {
          resolve(false);
          return;
        }
        const width = Number(imageEl.naturalWidth || imageEl.width || AvatarEditorModal.#Numbers.Zero);
        const height = Number(imageEl.naturalHeight || imageEl.height || AvatarEditorModal.#Numbers.Zero);
        if (width <= AvatarEditorModal.#Numbers.Zero || height <= AvatarEditorModal.#Numbers.Zero) {
          if (isBlobUrl) {
            this.#revokeBlobUrl();
          }
          if (reportError) {
            state.errorMessage = AvatarEditorModal.#Copy.ErrorImageLoad;
            this.#render({ revealAlert: true });
          }
          resolve(false);
          return;
        }
        if (!isBlobUrl) {
          this.#revokeBlobUrl();
        }
        state.imageElement = imageEl;
        state.imageWidth = width;
        state.imageHeight = height;
        state.imageLoaded = true;
        state.zoom = AvatarEditorModal.MinZoom;
        state.panX = AvatarEditorModal.#Numbers.Zero;
        state.panY = AvatarEditorModal.#Numbers.Zero;
        state.errorMessage = AvatarEditorModal.#Copy.Empty;
        this.#render();
        this.#drawCanvas();
        this.#syncCropControls();
        resolve(true);
      };
      imageEl.onerror = () => {
        if (this.#state !== state || requestSeq !== this.#requestSeq) {
          resolve(false);
          return;
        }
        if (isBlobUrl) {
          this.#revokeBlobUrl();
        }
        if (reportError) {
          state.errorMessage = AvatarEditorModal.#Copy.ErrorImageLoad;
          this.#render({ revealAlert: true });
        }
        resolve(false);
      };
      imageEl.src = srcUrl;
    });
  }

  /**
   * @param {number} nextZoom
   * @param {number} nextPanX
   * @param {number} nextPanY
   * @returns {void}
   */
  #applyZoomAndPan(nextZoom, nextPanX, nextPanY) {
    if (this.#state === null || !this.#state.imageLoaded) {
      return;
    }
    const rect = AvatarEditorModal.computeDrawRect({
      imageWidth: this.#state.imageWidth,
      imageHeight: this.#state.imageHeight,
      viewportSize: AvatarEditorModal.ViewportSize,
      zoom: nextZoom,
      panX: nextPanX,
      panY: nextPanY,
    });
    this.#state.zoom = rect.zoom;
    this.#state.panX = rect.panX;
    this.#state.panY = rect.panY;
    this.#drawCanvas();
    this.#syncCropControls();
  }

  /**
   * @returns {void}
   */
  #drawCanvas() {
    if (this.#state === null) {
      return;
    }
    const canvas = this.#modalRoot.querySelector(`#${AvatarEditorModal.#Id.CropCanvas}`);
    if (canvas === null || typeof canvas.getContext !== AvatarEditorModal.#Type.Function) {
      return;
    }
    const context = canvas.getContext(AvatarEditorModal.#Type.Canvas2d);
    if (context === null) {
      return;
    }
    context.clearRect(
      AvatarEditorModal.#Numbers.Zero,
      AvatarEditorModal.#Numbers.Zero,
      AvatarEditorModal.ViewportSize,
      AvatarEditorModal.ViewportSize,
    );
    if (!this.#state.imageLoaded || this.#state.imageElement === null) {
      return;
    }
    const rect = AvatarEditorModal.computeDrawRect({
      imageWidth: this.#state.imageWidth,
      imageHeight: this.#state.imageHeight,
      viewportSize: AvatarEditorModal.ViewportSize,
      zoom: this.#state.zoom,
      panX: this.#state.panX,
      panY: this.#state.panY,
    });
    context.drawImage(
      this.#state.imageElement,
      rect.drawX,
      rect.drawY,
      rect.drawWidth,
      rect.drawHeight,
    );
  }

  /**
   * @returns {void}
   */
  #syncCropControls() {
    if (this.#state === null) {
      return;
    }
    const slider = this.#modalRoot.querySelector(`#${AvatarEditorModal.#Id.ZoomSlider}`);
    if (slider !== null) {
      slider.value = String(this.#state.zoom);
      slider.disabled = !this.#state.imageLoaded || this.#isLockedBusy();
    }
    const zoomLabel = this.#modalRoot.querySelector(`#${AvatarEditorModal.#Id.ZoomValue}`);
    if (zoomLabel !== null) {
      zoomLabel.textContent = `${this.#state.zoom.toFixed(AvatarEditorModal.#Numbers.ZoomDecimals)}${AvatarEditorModal.#Copy.ZoomSuffix}`;
    }
    const resetBtn = this.#modalRoot.querySelector(`#${AvatarEditorModal.#Id.ResetCropBtn}`);
    if (resetBtn !== null) {
      resetBtn.disabled = !this.#state.imageLoaded || this.#isLockedBusy();
    }
    const saveBtn = this.#modalRoot.querySelector(`#${AvatarEditorModal.#Id.SaveBtn}`);
    if (saveBtn !== null) {
      saveBtn.disabled = !this.#state.imageLoaded || this.#state.busyAction !== null;
    }
  }

  /**
   * @returns {boolean}
   */
  #isLockedBusy() {
    return (
      this.#state !== null &&
      (this.#state.busyAction === AvatarEditorModal.#Busy.Saving ||
        this.#state.busyAction === AvatarEditorModal.#Busy.Removing)
    );
  }

  /**
   * @param {{focusClose?: boolean, returnFocusId?: string, forceFocusId?: string, revealAlert?: boolean}} [options]
   * @returns {void}
   */
  #render({
    focusClose = false,
    returnFocusId = AvatarEditorModal.#Copy.Empty,
    forceFocusId = AvatarEditorModal.#Copy.Empty,
    revealAlert = false,
  } = {}) {
    if (this.#state === null || this.#documentRef === null) {
      return;
    }

    const state = this.#state;
    const isBusy = state.busyAction !== null;
    const isLocked = this.#isLockedBusy();
    const charName = typeof state.character.name === AvatarEditorModal.#Type.String &&
      state.character.name.trim().length > AvatarEditorModal.#Numbers.Zero
      ? state.character.name.trim()
      : AvatarEditorModal.#Copy.DefaultCharacterName;

    const backdrop = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    backdrop.className = AvatarEditorModal.#Class.Backdrop;
    ModalLayer.bindBackdropDismiss(backdrop, {
      shouldDismiss: () => !isLocked && !this.#isConfirmOpen(),
      onDismiss: () => {
        this.close();
      },
    });

    const card = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    card.className = AvatarEditorModal.#Class.Card;
    card.setAttribute(AvatarEditorModal.#Attr.Role, AvatarEditorModal.#Attr.Dialog);
    card.setAttribute(AvatarEditorModal.#Attr.AriaModal, AvatarEditorModal.#Attr.True);
    card.setAttribute(AvatarEditorModal.#Attr.AriaLabelledBy, AvatarEditorModal.#Id.Title);

    const header = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    header.className = AvatarEditorModal.#Class.Header;

    const titleEl = this.#documentRef.createElement(AvatarEditorModal.#Tag.HeadingTwo);
    titleEl.id = AvatarEditorModal.#Id.Title;
    titleEl.className = AvatarEditorModal.#Class.Title;
    titleEl.textContent = `${AvatarEditorModal.#Copy.TitlePrefix}${charName}`;

    const closeBtn = this.#buildButton(AvatarEditorModal.#Copy.Close, {
      id: AvatarEditorModal.#Id.CloseBtn,
      variant: AvatarEditorModal.#Variant.Ghost,
      compact: true,
      disabled: isLocked,
      onClick: () => {
        if (!isLocked) {
          this.close();
        }
      },
    });
    header.append(titleEl, closeBtn);

    const body = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    body.className = AvatarEditorModal.#Class.Body;

    let topAlertEl = null;
    if (state.errorMessage.length > AvatarEditorModal.#Numbers.Zero) {
      const errorBox = AlertBanner.build({
        documentRef: this.#documentRef,
        message: state.errorMessage,
        className: AvatarEditorModal.#Class.AlertDanger,
        isAlertRole: true,
        onDismiss: () => {
          state.errorMessage = AvatarEditorModal.#Copy.Empty;
          this.#render();
        },
      });
      body.append(errorBox);
      topAlertEl = errorBox;
    }

    if (state.statusMessage.length > AvatarEditorModal.#Numbers.Zero) {
      const statusBox = AlertBanner.build({
        documentRef: this.#documentRef,
        message: state.statusMessage,
        className: AvatarEditorModal.#Class.AlertSuccess,
        onDismiss: () => {
          this.#setStatusMessage(state, AvatarEditorModal.#Copy.Empty);
          this.#render();
        },
      });
      statusBox.setAttribute(AvatarEditorModal.#Attr.Role, AvatarEditorModal.#Attr.Status);
      body.append(statusBox);
      if (topAlertEl === null) {
        topAlertEl = statusBox;
      }
    }

    const layout = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    layout.className = AvatarEditorModal.#Class.Layout;

    const controls = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    controls.className = AvatarEditorModal.#Class.Controls;

    const tabsRow = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    tabsRow.className = AvatarEditorModal.#Class.SourceTabs;
    tabsRow.setAttribute(AvatarEditorModal.#Attr.Role, AvatarEditorModal.#Attr.Tablist);
    tabsRow.setAttribute(AvatarEditorModal.#Attr.AriaLabel, AvatarEditorModal.#Copy.SourceTabsLabel);

    const uploadTabBtn = this.#documentRef.createElement(AvatarEditorModal.#Tag.Button);
    uploadTabBtn.id = AvatarEditorModal.#Id.TabUpload;
    uploadTabBtn.type = AvatarEditorModal.#Type.Button;
    uploadTabBtn.className = state.mode === AvatarEditorModal.#Mode.Upload
      ? AvatarEditorModal.#Class.TabBtnActive
      : AvatarEditorModal.#Class.TabBtn;
    uploadTabBtn.setAttribute(AvatarEditorModal.#Attr.Role, AvatarEditorModal.#Attr.Tab);
    uploadTabBtn.setAttribute(
      AvatarEditorModal.#Attr.AriaSelected,
      state.mode === AvatarEditorModal.#Mode.Upload ? AvatarEditorModal.#Attr.True : AvatarEditorModal.#Attr.False,
    );
    uploadTabBtn.disabled = isBusy;
    uploadTabBtn.textContent = AvatarEditorModal.#Copy.UploadTab;
    uploadTabBtn.addEventListener(AvatarEditorModal.#Event.Click, () => {
      if (!isBusy && state.mode !== AvatarEditorModal.#Mode.Upload) {
        state.mode = AvatarEditorModal.#Mode.Upload;
        state.invalidField = null;
        state.errorMessage = AvatarEditorModal.#Copy.Empty;
        this.#render({ returnFocusId: AvatarEditorModal.#Id.TabUpload });
      }
    });

    const generateTabBtn = this.#documentRef.createElement(AvatarEditorModal.#Tag.Button);
    generateTabBtn.id = AvatarEditorModal.#Id.TabGenerate;
    generateTabBtn.type = AvatarEditorModal.#Type.Button;
    generateTabBtn.className = state.mode === AvatarEditorModal.#Mode.Generate
      ? AvatarEditorModal.#Class.TabBtnActive
      : AvatarEditorModal.#Class.TabBtn;
    generateTabBtn.setAttribute(AvatarEditorModal.#Attr.Role, AvatarEditorModal.#Attr.Tab);
    generateTabBtn.setAttribute(
      AvatarEditorModal.#Attr.AriaSelected,
      state.mode === AvatarEditorModal.#Mode.Generate ? AvatarEditorModal.#Attr.True : AvatarEditorModal.#Attr.False,
    );
    generateTabBtn.disabled = isBusy;
    generateTabBtn.textContent = AvatarEditorModal.#Copy.GenerateTab;
    generateTabBtn.addEventListener(AvatarEditorModal.#Event.Click, () => {
      if (!isBusy && state.mode !== AvatarEditorModal.#Mode.Generate) {
        state.mode = AvatarEditorModal.#Mode.Generate;
        state.invalidField = null;
        state.errorMessage = AvatarEditorModal.#Copy.Empty;
        this.#render({ returnFocusId: AvatarEditorModal.#Id.TabGenerate });
      }
    });
    tabsRow.append(uploadTabBtn, generateTabBtn);
    controls.append(tabsRow);

    if (state.mode === AvatarEditorModal.#Mode.Upload) {
      const uploadPanel = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
      uploadPanel.className = AvatarEditorModal.#Class.UploadPanel;

      const dropzone = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
      dropzone.id = AvatarEditorModal.#Id.Dropzone;
      dropzone.className = AvatarEditorModal.#Class.Dropzone;
      dropzone.addEventListener(AvatarEditorModal.#Event.DragOver, (event) => {
        if (typeof event.preventDefault === AvatarEditorModal.#Type.Function) {
          event.preventDefault();
        }
        dropzone.className = AvatarEditorModal.#Class.DropzoneOver;
      });
      dropzone.addEventListener(AvatarEditorModal.#Event.DragLeave, () => {
        dropzone.className = AvatarEditorModal.#Class.Dropzone;
      });
      dropzone.addEventListener(AvatarEditorModal.#Event.Drop, (event) => {
        if (typeof event.preventDefault === AvatarEditorModal.#Type.Function) {
          event.preventDefault();
        }
        dropzone.className = AvatarEditorModal.#Class.Dropzone;
        if (isBusy) {
          return;
        }
        const droppedFile = event?.dataTransfer?.files?.[AvatarEditorModal.#Numbers.Zero] ?? null;
        if (droppedFile !== null) {
          this.#handleImageFile(droppedFile);
        }
      });

      const fileInput = this.#documentRef.createElement(AvatarEditorModal.#Tag.Input);
      fileInput.id = AvatarEditorModal.#Id.FileInput;
      fileInput.type = AvatarEditorModal.#Type.File;
      fileInput.accept = AvatarEditorModal.#Copy.AcceptMimeTypes;
      fileInput.className = AvatarEditorModal.#Class.FieldControl;
      fileInput.disabled = isBusy;
      fileInput.addEventListener(AvatarEditorModal.#Event.Change, () => {
        const pickedFile = fileInput.files?.[AvatarEditorModal.#Numbers.Zero] ?? null;
        if (pickedFile !== null) {
          this.#handleImageFile(pickedFile);
        }
      });

      const dropHint = this.#documentRef.createElement(AvatarEditorModal.#Tag.Paragraph);
      dropHint.className = AvatarEditorModal.#Class.Meta;
      dropHint.textContent = AvatarEditorModal.#Copy.DropHint;

      dropzone.append(this.#buildFieldGroup(AvatarEditorModal.#Copy.FileLabel, fileInput), dropHint);
      uploadPanel.append(dropzone);
      controls.append(uploadPanel);
    } else {
      const generatePanel = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
      generatePanel.className = AvatarEditorModal.#Class.GeneratePanel;

      const modelGroup = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
      modelGroup.className = AvatarEditorModal.#Class.ModelGroup;

      const filterInput = this.#documentRef.createElement(AvatarEditorModal.#Tag.Input);
      filterInput.id = AvatarEditorModal.#Id.ModelFilter;
      filterInput.type = AvatarEditorModal.#Type.Search;
      filterInput.className = AvatarEditorModal.#Class.FieldControl;
      filterInput.placeholder = AvatarEditorModal.#Copy.ModelFilterPlaceholder;
      filterInput.value = state.modelFilter;
      filterInput.disabled = isBusy;

      const modelSelect = this.#documentRef.createElement(AvatarEditorModal.#Tag.Select);
      modelSelect.id = AvatarEditorModal.#Id.ModelSelect;
      modelSelect.className = AvatarEditorModal.#Class.FieldControl;
      modelSelect.disabled = isBusy;
      ModelCatalogView.populateSelect({
        documentRef: this.#documentRef,
        selectElement: modelSelect,
        catalog: state.catalog,
        currentValue: state.selectedModel,
        filterQuery: state.modelFilter,
        emptyOptionText: AvatarEditorModal.#Copy.ModelEmptyOption,
        hiddenOptionText: AvatarEditorModal.#Copy.ModelHiddenOption,
        imageCapableOnly: true,
      });

      const isModelInvalid = state.invalidField === AvatarEditorModal.#InvalidField.Model;
      const modelInput = this.#documentRef.createElement(AvatarEditorModal.#Tag.Input);
      modelInput.id = AvatarEditorModal.#Id.ModelInput;
      modelInput.type = AvatarEditorModal.#Type.Text;
      modelInput.className = isModelInvalid
        ? AvatarEditorModal.#Class.FieldControlInvalid
        : AvatarEditorModal.#Class.FieldControl;
      modelInput.placeholder = AvatarEditorModal.#Copy.ModelInputPlaceholder;
      modelInput.value = state.selectedModel;
      modelInput.disabled = isBusy;
      if (isModelInvalid) {
        modelInput.setAttribute(AvatarEditorModal.#Attr.AriaInvalid, AvatarEditorModal.#Attr.True);
      }

      const providerOptionsNotice = this.#documentRef.createElement(AvatarEditorModal.#Tag.Paragraph);
      providerOptionsNotice.id = AvatarEditorModal.#Id.ProviderOptionsNotice;
      providerOptionsNotice.className = AvatarEditorModal.#Class.Meta;

      /**
       * @returns {void}
       */
      const syncProviderOptionsNotice = () => {
        const noticeText = ImageProviderOptionView.formatSentNotice({
          catalog: state.catalog,
          modelId: state.selectedModel,
          settings: state.settings,
        });
        providerOptionsNotice.textContent = noticeText;
        providerOptionsNotice.hidden = noticeText.length === AvatarEditorModal.#Numbers.Zero;
      };
      syncProviderOptionsNotice();

      filterInput.addEventListener(AvatarEditorModal.#Event.Input, () => {
        state.modelFilter = filterInput.value;
        ModelCatalogView.populateSelect({
          documentRef: this.#documentRef,
          selectElement: modelSelect,
          catalog: state.catalog,
          currentValue: state.selectedModel,
          filterQuery: state.modelFilter,
          emptyOptionText: AvatarEditorModal.#Copy.ModelEmptyOption,
          hiddenOptionText: AvatarEditorModal.#Copy.ModelHiddenOption,
          imageCapableOnly: true,
        });
      });

      modelSelect.addEventListener(AvatarEditorModal.#Event.Change, () => {
        state.selectedModel = modelSelect.value;
        modelInput.value = modelSelect.value;
        if (modelSelect.value.trim().length > AvatarEditorModal.#Numbers.Zero) {
          this.#clearInvalidField(state, AvatarEditorModal.#InvalidField.Model, modelInput);
        }
        syncProviderOptionsNotice();
      });

      modelInput.addEventListener(AvatarEditorModal.#Event.Input, () => {
        state.selectedModel = modelInput.value;
        if (modelInput.value.trim().length > AvatarEditorModal.#Numbers.Zero) {
          this.#clearInvalidField(state, AvatarEditorModal.#InvalidField.Model, modelInput);
        }
        ModelCatalogView.populateSelect({
          documentRef: this.#documentRef,
          selectElement: modelSelect,
          catalog: state.catalog,
          currentValue: state.selectedModel,
          filterQuery: state.modelFilter,
          emptyOptionText: AvatarEditorModal.#Copy.ModelEmptyOption,
          hiddenOptionText: AvatarEditorModal.#Copy.ModelHiddenOption,
          imageCapableOnly: true,
        });
        syncProviderOptionsNotice();
      });

      const modelActions = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
      modelActions.className = AvatarEditorModal.#Class.ActionSplit;

      const setDefaultBtn = this.#buildButton(AvatarEditorModal.#Copy.SetDefaultModel, {
        id: AvatarEditorModal.#Id.SetDefaultModelBtn,
        variant: AvatarEditorModal.#Variant.Secondary,
        compact: true,
        busy: state.busyAction === AvatarEditorModal.#Busy.SavingDefault,
        busyLabel: AvatarEditorModal.#Copy.SavingDefaultModel,
        disabled: isBusy || this.#onSaveDefaultImageModel === null,
        onClick: async () => {
          if (isBusy || this.#onSaveDefaultImageModel === null) {
            return;
          }
          const trimmedModel = state.selectedModel.trim();
          if (trimmedModel.length === AvatarEditorModal.#Numbers.Zero) {
            state.invalidField = AvatarEditorModal.#InvalidField.Model;
            state.errorMessage = AvatarEditorModal.#Copy.ErrorNoImageModel;
            this.#setStatusMessage(state, AvatarEditorModal.#Copy.Empty);
            this.#render({ forceFocusId: AvatarEditorModal.#Id.ModelInput, revealAlert: true });
            return;
          }
          state.invalidField = null;
          state.busyAction = AvatarEditorModal.#Busy.SavingDefault;
          state.errorMessage = AvatarEditorModal.#Copy.Empty;
          this.#setStatusMessage(state, AvatarEditorModal.#Copy.Empty);
          this.#render({ returnFocusId: AvatarEditorModal.#Id.SetDefaultModelBtn });
          try {
            await this.#onSaveDefaultImageModel(trimmedModel);
            if (this.#state === state) {
              state.busyAction = null;
              this.#setStatusMessage(state, AvatarEditorModal.#Copy.DefaultModelSaved);
              this.#render({ returnFocusId: AvatarEditorModal.#Id.SetDefaultModelBtn, revealAlert: true });
            }
          } catch (saveDefaultError) {
            if (this.#state === state) {
              state.busyAction = null;
              state.errorMessage = ErrorText.of(saveDefaultError);
              this.#render({ returnFocusId: AvatarEditorModal.#Id.SetDefaultModelBtn, revealAlert: true });
            }
          }
        },
      });
      modelActions.append(setDefaultBtn);

      if (this.#onRefreshModels !== null) {
        const refreshBtn = this.#buildButton(ModelCatalogView.RefreshLabel, {
          id: AvatarEditorModal.#Id.RefreshModelsBtn,
          variant: AvatarEditorModal.#Variant.Secondary,
          compact: true,
          busy: state.catalogLoading,
          busyLabel: ModelCatalogView.RefreshBusyLabel,
          disabled: isBusy,
          onClick: () => {
            if (!isBusy && !state.catalogLoading) {
              state.refreshFocusPending = true;
              return this.#onRefreshModels();
            }
          },
        });
        modelActions.append(refreshBtn);
      }

      modelGroup.append(
        this.#buildFieldGroup(AvatarEditorModal.#Copy.ModelFilterLabel, filterInput),
        this.#buildFieldGroup(AvatarEditorModal.#Copy.ModelSelectLabel, modelSelect),
        this.#buildFieldGroup(AvatarEditorModal.#Copy.ModelInputLabel, modelInput, { required: true }),
        providerOptionsNotice,
        modelActions,
      );

      const catalogStatusText = ModelCatalogView.statusText(state.catalog, state.catalogLoading);
      if (catalogStatusText.length > AvatarEditorModal.#Numbers.Zero) {
        const catalogStatusEl = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
        catalogStatusEl.className = AvatarEditorModal.#Class.Meta;
        catalogStatusEl.textContent = catalogStatusText;
        modelGroup.append(catalogStatusEl);
      }
      if (state.catalogError.length > AvatarEditorModal.#Numbers.Zero) {
        modelGroup.append(
          AlertBanner.build({
            documentRef: this.#documentRef,
            message: state.catalogError,
            className: AvatarEditorModal.#Class.AlertDanger,
            isAlertRole: true,
            onDismiss: () => {
              state.catalogError = AvatarEditorModal.#Copy.Empty;
              this.#render();
            },
          }),
        );
      }
      if (
        !state.dismissedNoImageModelsWarning &&
        state.catalog !== null &&
        !state.catalogLoading &&
        state.catalogError.length === AvatarEditorModal.#Numbers.Zero &&
        typeof state.catalog.fetchedAt === AvatarEditorModal.#Type.String &&
        state.catalog.fetchedAt.trim().length > AvatarEditorModal.#Numbers.Zero &&
        ModelCatalogView.matchingModels(state.catalog, AvatarEditorModal.#Copy.Empty, {
          imageCapableOnly: true,
        }).length === AvatarEditorModal.#Numbers.Zero
      ) {
        modelGroup.append(
          AlertBanner.build({
            documentRef: this.#documentRef,
            message: AvatarEditorModal.#Copy.WarningNoImageModels,
            className: AvatarEditorModal.#Class.AlertWarning,
            onDismiss: () => {
              state.dismissedNoImageModelsWarning = true;
              this.#render();
            },
          }),
        );
      }
      if (
        typeof state.catalog?.warning === AvatarEditorModal.#Type.String &&
        state.catalog.warning.length > AvatarEditorModal.#Numbers.Zero &&
        state.catalog.warning !== state.dismissedCatalogWarning
      ) {
        modelGroup.append(
          AlertBanner.build({
            documentRef: this.#documentRef,
            message: state.catalog.warning,
            className: AvatarEditorModal.#Class.AlertWarning,
            onDismiss: () => {
              state.dismissedCatalogWarning = state.catalog.warning;
              this.#render();
            },
          }),
        );
      }
      generatePanel.append(modelGroup);

      const styleSelect = this.#documentRef.createElement(AvatarEditorModal.#Tag.Select);
      styleSelect.id = AvatarEditorModal.#Id.StyleSelect;
      styleSelect.className = AvatarEditorModal.#Class.FieldControl;
      styleSelect.disabled = isBusy;
      for (const preset of AvatarPromptBuilder.StylePresets) {
        const optionEl = this.#documentRef.createElement(AvatarEditorModal.#Tag.Option);
        optionEl.value = preset.id;
        optionEl.textContent = preset.label;
        styleSelect.append(optionEl);
      }
      styleSelect.value = state.stylePresetId;

      const isPromptInvalid = state.invalidField === AvatarEditorModal.#InvalidField.Prompt;
      const promptInput = this.#documentRef.createElement(AvatarEditorModal.#Tag.Textarea);
      promptInput.id = AvatarEditorModal.#Id.PromptInput;
      promptInput.className = isPromptInvalid
        ? AvatarEditorModal.#Class.FieldControlInvalid
        : AvatarEditorModal.#Class.FieldControl;
      promptInput.rows = AvatarEditorModal.#Numbers.PromptRows;
      promptInput.maxLength = AvatarPromptBuilder.MaxPromptChars;
      promptInput.placeholder = AvatarEditorModal.#Copy.PromptPlaceholder;
      promptInput.value = state.promptText;
      promptInput.disabled = isBusy;
      if (isPromptInvalid) {
        promptInput.setAttribute(AvatarEditorModal.#Attr.AriaInvalid, AvatarEditorModal.#Attr.True);
      }

      styleSelect.addEventListener(AvatarEditorModal.#Event.Change, () => {
        const nextStyleId = styleSelect.value;
        const nextPrompt = AvatarPromptBuilder.swapStyleSuffix(
          state.promptText,
          state.stylePresetId,
          nextStyleId,
        );
        state.stylePresetId = nextStyleId;
        state.promptText = nextPrompt;
        state.promptDirty = true;
        promptInput.value = nextPrompt;
        if (nextPrompt.trim().length > AvatarEditorModal.#Numbers.Zero) {
          this.#clearInvalidField(state, AvatarEditorModal.#InvalidField.Prompt, promptInput);
        }
      });

      promptInput.addEventListener(AvatarEditorModal.#Event.Input, () => {
        state.promptText = promptInput.value;
        state.promptDirty = true;
        if (promptInput.value.trim().length > AvatarEditorModal.#Numbers.Zero) {
          this.#clearInvalidField(state, AvatarEditorModal.#InvalidField.Prompt, promptInput);
        }
      });

      const promptActions = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
      promptActions.className = AvatarEditorModal.#Class.ActionSplit;

      const resetPromptBtn = this.#buildButton(AvatarEditorModal.#Copy.ResetPrompt, {
        id: AvatarEditorModal.#Id.ResetPromptBtn,
        variant: AvatarEditorModal.#Variant.Secondary,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          if (isBusy) {
            return;
          }
          const rebuilt = AvatarPromptBuilder.build({
            character: state.character,
            campaign: AvatarEditorModal.#resolvePromptCampaign(state.campaign, state.character),
            stylePresetId: state.stylePresetId,
            customStyle: AvatarEditorModal.#resolveCampaignCustomStyle(state.campaign),
          });
          state.promptText = rebuilt;
          state.promptDirty = true;
          promptInput.value = rebuilt;
          if (rebuilt.trim().length > AvatarEditorModal.#Numbers.Zero) {
            this.#clearInvalidField(state, AvatarEditorModal.#InvalidField.Prompt, promptInput);
          }
        },
      });

      const generateBtn = this.#buildButton(AvatarEditorModal.#Copy.Generate, {
        id: AvatarEditorModal.#Id.GenerateBtn,
        variant: AvatarEditorModal.#Variant.Primary,
        compact: true,
        busy: state.busyAction === AvatarEditorModal.#Busy.Generating,
        busyLabel: AvatarEditorModal.#Copy.Generating,
        disabled: isBusy,
        onClick: async () => {
          if (isBusy) {
            return;
          }
          const model = state.selectedModel.trim();
          const prompt = state.promptText.trim();
          if (model.length === AvatarEditorModal.#Numbers.Zero) {
            state.invalidField = AvatarEditorModal.#InvalidField.Model;
            state.errorMessage = AvatarEditorModal.#Copy.ErrorNoImageModel;
            this.#setStatusMessage(state, AvatarEditorModal.#Copy.Empty);
            this.#render({ forceFocusId: AvatarEditorModal.#Id.ModelInput, revealAlert: true });
            return;
          }
          if (prompt.length === AvatarEditorModal.#Numbers.Zero) {
            state.invalidField = AvatarEditorModal.#InvalidField.Prompt;
            state.errorMessage = AvatarEditorModal.#Copy.ErrorNoPrompt;
            this.#setStatusMessage(state, AvatarEditorModal.#Copy.Empty);
            this.#render({ forceFocusId: AvatarEditorModal.#Id.PromptInput, revealAlert: true });
            return;
          }

          state.invalidField = null;
          if (state.generateAbortController !== null) {
            state.generateAbortController.abort();
          }
          const controller = new AbortController();
          state.generateAbortController = controller;
          state.busyAction = AvatarEditorModal.#Busy.Generating;
          state.promptDirty = true;
          state.errorMessage = AvatarEditorModal.#Copy.Empty;
          this.#setStatusMessage(state, AvatarEditorModal.#Copy.Empty);
          this.#render({ returnFocusId: AvatarEditorModal.#Id.GenerateBtn });

          try {
            const result = state.avatarAdapter !== null
              ? await state.avatarAdapter.generateAvatar(
                  { model, prompt },
                  { signal: controller.signal },
                )
              : await this.#onGenerateAvatar(
                  state.campaign.id,
                  state.character.id,
                  { model, prompt },
                  { signal: controller.signal },
                );
            if (this.#state !== state || controller.signal.aborted) {
              return;
            }
            const mimeType = typeof result?.mimeType === AvatarEditorModal.#Type.String
              ? result.mimeType.trim()
              : AvatarEditorModal.#Copy.Empty;
            const dataBase64 = typeof result?.dataBase64 === AvatarEditorModal.#Type.String
              ? result.dataBase64.trim()
              : AvatarEditorModal.#Copy.Empty;
            if (
              !AvatarEditorModal.AllowedMimeTypes.includes(mimeType.toLowerCase()) ||
              dataBase64.length === AvatarEditorModal.#Numbers.Zero
            ) {
              state.generateAbortController = null;
              state.busyAction = null;
              state.errorMessage = AvatarEditorModal.#Copy.ErrorInvalidGeneration;
              this.#render({ returnFocusId: AvatarEditorModal.#Id.GenerateBtn, revealAlert: true });
              return;
            }
            const dataUri = `${AvatarEditorModal.#Copy.DataUriPrefix}${mimeType}${AvatarEditorModal.#Copy.DataBase64Marker}${dataBase64}`;
            const loaded = await this.#loadPreviewImage(dataUri, { isBlobUrl: false, reportError: true });
            if (this.#state !== state || controller.signal.aborted) {
              return;
            }
            state.generateAbortController = null;
            state.busyAction = null;
            if (loaded) {
              this.#setStatusMessage(state, AvatarEditorModal.#Copy.GeneratedLoaded);
            }
            this.#render({ returnFocusId: AvatarEditorModal.#Id.SaveBtn, revealAlert: true });
          } catch (generateError) {
            if (this.#state !== state || controller.signal.aborted) {
              return;
            }
            state.generateAbortController = null;
            state.busyAction = null;
            state.errorMessage = ErrorText.of(generateError);
            this.#render({ returnFocusId: AvatarEditorModal.#Id.GenerateBtn, revealAlert: true });
          }
        },
      });
      promptActions.append(resetPromptBtn, generateBtn);

      generatePanel.append(
        this.#buildFieldGroup(AvatarEditorModal.#Copy.StyleLabel, styleSelect),
        this.#buildFieldGroup(AvatarEditorModal.#Copy.PromptLabel, promptInput, { required: true }),
        promptActions,
      );
      controls.append(generatePanel);
    }

    const cropStage = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    cropStage.className = AvatarEditorModal.#Class.CropStage;

    const cropFrame = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    cropFrame.className = AvatarEditorModal.#Class.CropFrame;

    const cropCanvas = this.#documentRef.createElement(AvatarEditorModal.#Tag.Canvas);
    cropCanvas.id = AvatarEditorModal.#Id.CropCanvas;
    cropCanvas.className = AvatarEditorModal.#Class.CropCanvas;
    cropCanvas.width = AvatarEditorModal.ViewportSize;
    cropCanvas.height = AvatarEditorModal.ViewportSize;
    cropCanvas.setAttribute(AvatarEditorModal.#Attr.TabIndex, String(AvatarEditorModal.#Numbers.Zero));
    cropCanvas.setAttribute(AvatarEditorModal.#Attr.AriaLabel, AvatarEditorModal.#Copy.CropCanvasLabel);

    cropCanvas.addEventListener(AvatarEditorModal.#Event.PointerDown, (event) => {
      if (!state.imageLoaded || isLocked) {
        return;
      }
      const pointerId = event.pointerId ?? AvatarEditorModal.#Numbers.DefaultPointerId;
      state.activePointerId = pointerId;
      state.dragStartX = Number(event.clientX ?? AvatarEditorModal.#Numbers.Zero);
      state.dragStartY = Number(event.clientY ?? AvatarEditorModal.#Numbers.Zero);
      state.dragStartPanX = state.panX;
      state.dragStartPanY = state.panY;
      if (
        typeof cropCanvas.setPointerCapture === AvatarEditorModal.#Type.Function &&
        event.pointerId !== undefined
      ) {
        try {
          cropCanvas.setPointerCapture(event.pointerId);
        } catch {}
      }
    });

    cropCanvas.addEventListener(AvatarEditorModal.#Event.PointerMove, (event) => {
      if (state.activePointerId === null) {
        return;
      }
      if (event.pointerId !== undefined && event.pointerId !== state.activePointerId) {
        return;
      }
      const deltaX = Number(event.clientX ?? AvatarEditorModal.#Numbers.Zero) - state.dragStartX;
      const deltaY = Number(event.clientY ?? AvatarEditorModal.#Numbers.Zero) - state.dragStartY;
      this.#applyZoomAndPan(state.zoom, state.dragStartPanX + deltaX, state.dragStartPanY + deltaY);
    });

    const releaseDrag = (event) => {
      if (state.activePointerId === null) {
        return;
      }
      if (event.pointerId !== undefined && event.pointerId !== state.activePointerId) {
        return;
      }
      if (
        typeof cropCanvas.releasePointerCapture === AvatarEditorModal.#Type.Function &&
        event.pointerId !== undefined
      ) {
        try {
          cropCanvas.releasePointerCapture(event.pointerId);
        } catch {}
      }
      state.activePointerId = null;
    };
    cropCanvas.addEventListener(AvatarEditorModal.#Event.PointerUp, releaseDrag);
    cropCanvas.addEventListener(AvatarEditorModal.#Event.PointerCancel, releaseDrag);

    cropCanvas.addEventListener(AvatarEditorModal.#Event.Wheel, (event) => {
      if (typeof event.preventDefault === AvatarEditorModal.#Type.Function) {
        event.preventDefault();
      }
      if (!state.imageLoaded || isLocked) {
        return;
      }
      const deltaZoom = Number(event.deltaY ?? AvatarEditorModal.#Numbers.Zero) < AvatarEditorModal.#Numbers.Zero
        ? AvatarEditorModal.#Numbers.WheelZoomStep
        : -AvatarEditorModal.#Numbers.WheelZoomStep;
      this.#applyZoomAndPan(state.zoom + deltaZoom, state.panX, state.panY);
    });

    cropCanvas.addEventListener(AvatarEditorModal.#Event.Keydown, (event) => {
      if (!state.imageLoaded || isLocked) {
        return;
      }
      let nextPanX = state.panX;
      let nextPanY = state.panY;
      if (event.key === AvatarEditorModal.#Key.ArrowUp) {
        nextPanY -= AvatarEditorModal.#Numbers.ArrowNudgePx;
      } else if (event.key === AvatarEditorModal.#Key.ArrowDown) {
        nextPanY += AvatarEditorModal.#Numbers.ArrowNudgePx;
      } else if (event.key === AvatarEditorModal.#Key.ArrowLeft) {
        nextPanX -= AvatarEditorModal.#Numbers.ArrowNudgePx;
      } else if (event.key === AvatarEditorModal.#Key.ArrowRight) {
        nextPanX += AvatarEditorModal.#Numbers.ArrowNudgePx;
      } else {
        return;
      }
      if (typeof event.preventDefault === AvatarEditorModal.#Type.Function) {
        event.preventDefault();
      }
      this.#applyZoomAndPan(state.zoom, nextPanX, nextPanY);
    });

    cropFrame.append(cropCanvas);
    if (!state.imageLoaded) {
      const placeholderEl = this.#documentRef.createElement(AvatarEditorModal.#Tag.Span);
      placeholderEl.className = AvatarEditorModal.#Class.CropPlaceholder;
      placeholderEl.textContent = AvatarEditorModal.#Copy.CropPlaceholder;
      cropFrame.append(placeholderEl);
    }
    cropStage.append(cropFrame);

    const cropHint = this.#documentRef.createElement(AvatarEditorModal.#Tag.Paragraph);
    cropHint.className = AvatarEditorModal.#Class.Meta;
    cropHint.textContent = AvatarEditorModal.#Copy.CropHint;
    cropStage.append(cropHint);

    const zoomRow = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    zoomRow.className = AvatarEditorModal.#Class.ZoomRow;

    const zoomLabel = this.#documentRef.createElement(AvatarEditorModal.#Tag.Label);
    zoomLabel.className = AvatarEditorModal.#Class.FieldLabel;
    zoomLabel.setAttribute(AvatarEditorModal.#Attr.For, AvatarEditorModal.#Id.ZoomSlider);
    zoomLabel.textContent = AvatarEditorModal.#Copy.ZoomLabel;

    const zoomSlider = this.#documentRef.createElement(AvatarEditorModal.#Tag.Input);
    zoomSlider.id = AvatarEditorModal.#Id.ZoomSlider;
    zoomSlider.type = AvatarEditorModal.#Type.Range;
    zoomSlider.min = String(AvatarEditorModal.MinZoom);
    zoomSlider.max = String(AvatarEditorModal.MaxZoom);
    zoomSlider.step = String(AvatarEditorModal.ZoomStep);
    zoomSlider.value = String(state.zoom);
    zoomSlider.className = AvatarEditorModal.#Class.ZoomSlider;
    zoomSlider.disabled = !state.imageLoaded || isLocked;
    zoomSlider.addEventListener(AvatarEditorModal.#Event.Input, () => {
      const parsedZoom = Number.parseFloat(zoomSlider.value);
      this.#applyZoomAndPan(parsedZoom, state.panX, state.panY);
    });

    const zoomValue = this.#documentRef.createElement(AvatarEditorModal.#Tag.Span);
    zoomValue.id = AvatarEditorModal.#Id.ZoomValue;
    zoomValue.className = AvatarEditorModal.#Class.Meta;
    zoomValue.textContent = `${state.zoom.toFixed(AvatarEditorModal.#Numbers.ZoomDecimals)}${AvatarEditorModal.#Copy.ZoomSuffix}`;

    const resetCropBtn = this.#buildButton(AvatarEditorModal.#Copy.ResetCrop, {
      id: AvatarEditorModal.#Id.ResetCropBtn,
      variant: AvatarEditorModal.#Variant.Secondary,
      compact: true,
      disabled: !state.imageLoaded || isLocked,
      onClick: () => {
        if (state.imageLoaded && !isLocked) {
          this.#applyZoomAndPan(
            AvatarEditorModal.MinZoom,
            AvatarEditorModal.#Numbers.Zero,
            AvatarEditorModal.#Numbers.Zero,
          );
        }
      },
    });

    zoomRow.append(zoomLabel, zoomSlider, zoomValue, resetCropBtn);
    cropStage.append(zoomRow);
    layout.append(controls, cropStage);
    body.append(layout);

    const footer = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    footer.className = AvatarEditorModal.#Class.Footer;

    if (state.character.hasAvatar === true) {
      const footerLeft = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
      footerLeft.className = AvatarEditorModal.#Class.FooterLeft;

      const removeBtn = this.#buildButton(AvatarEditorModal.#Copy.RemoveAvatar, {
        id: AvatarEditorModal.#Id.RemoveBtn,
        variant: AvatarEditorModal.#Variant.Danger,
        compact: true,
        disabled: isBusy,
        onClick: () => {
          if (isBusy) {
            return;
          }
          const adapter = state.avatarAdapter;
          const campaignId = adapter === null ? state.campaign.id : null;
          const characterId = state.character.id;
          const afterClose = state.onAfterClose;
          const characterDisplayName = charName;
          this.close({ restoreFocus: false, runAfterClose: false });
          this.#onRequestConfirm({
            title: AvatarEditorModal.#Copy.ConfirmRemoveTitle,
            message: `${AvatarEditorModal.#Copy.ConfirmRemovePrefix}${characterDisplayName}${AvatarEditorModal.#Copy.ConfirmRemoveSuffix}`,
            confirmLabel: AvatarEditorModal.#Copy.ConfirmRemoveAction,
            busyLabel: AvatarEditorModal.#Copy.ConfirmRemoveBusy,
            onConfirm: async () => {
              const deleteResponse = adapter !== null
                ? await adapter.deleteAvatar({})
                : await this.#onDeleteAvatar(campaignId, characterId);
              if (adapter !== null && afterClose !== null) {
                const updatedEntity = AvatarEditorModal.#unwrapEntity(deleteResponse);
                if (updatedEntity !== null) {
                  afterClose(updatedEntity);
                }
              }
            },
          });
        },
      });
      footerLeft.append(removeBtn);
      footer.append(footerLeft);
    }

    const footerActions = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    footerActions.className = AvatarEditorModal.#Class.FooterActions;

    const cancelBtn = this.#buildButton(AvatarEditorModal.#Copy.Cancel, {
      id: AvatarEditorModal.#Id.CancelBtn,
      variant: AvatarEditorModal.#Variant.Secondary,
      disabled: isLocked,
      onClick: () => {
        if (!isLocked) {
          this.close();
        }
      },
    });

    const saveBtn = this.#buildButton(AvatarEditorModal.#Copy.SaveAvatar, {
      id: AvatarEditorModal.#Id.SaveBtn,
      variant: AvatarEditorModal.#Variant.Primary,
      busy: state.busyAction === AvatarEditorModal.#Busy.Saving,
      busyLabel: AvatarEditorModal.#Copy.SavingAvatar,
      disabled: !state.imageLoaded || isBusy,
      onClick: async () => {
        if (!state.imageLoaded || state.imageElement === null || isBusy) {
          return;
        }
        state.busyAction = AvatarEditorModal.#Busy.Saving;
        state.errorMessage = AvatarEditorModal.#Copy.Empty;
        this.#setStatusMessage(state, AvatarEditorModal.#Copy.Empty);
        this.#render({ returnFocusId: AvatarEditorModal.#Id.SaveBtn });

        try {
          const exportCanvas = this.#documentRef.createElement(AvatarEditorModal.#Tag.Canvas);
          exportCanvas.width = AvatarEditorModal.ViewportSize;
          exportCanvas.height = AvatarEditorModal.ViewportSize;
          const context = typeof exportCanvas.getContext === AvatarEditorModal.#Type.Function
            ? exportCanvas.getContext(AvatarEditorModal.#Type.Canvas2d)
            : null;
          if (context === null) {
            state.busyAction = null;
            state.errorMessage = AvatarEditorModal.#Copy.ErrorCanvasUnavailable;
            this.#render({ returnFocusId: AvatarEditorModal.#Id.SaveBtn, revealAlert: true });
            return;
          }

          const drawRect = AvatarEditorModal.computeDrawRect({
            imageWidth: state.imageWidth,
            imageHeight: state.imageHeight,
            viewportSize: AvatarEditorModal.ViewportSize,
            zoom: state.zoom,
            panX: state.panX,
            panY: state.panY,
          });
          context.clearRect(
            AvatarEditorModal.#Numbers.Zero,
            AvatarEditorModal.#Numbers.Zero,
            AvatarEditorModal.ViewportSize,
            AvatarEditorModal.ViewportSize,
          );
          context.drawImage(
            state.imageElement,
            drawRect.drawX,
            drawRect.drawY,
            drawRect.drawWidth,
            drawRect.drawHeight,
          );

          let exportedPayload = null;
          for (const targetMime of AvatarEditorModal.#ExportMimeOrder) {
            const prefix = `${AvatarEditorModal.#Copy.DataUriPrefix}${targetMime}${AvatarEditorModal.#Copy.DataBase64Marker}`;
            let mimeUnsupported = false;
            for (const quality of AvatarEditorModal.ExportQualities) {
              const dataUrl = exportCanvas.toDataURL(targetMime, quality);
              if (typeof dataUrl !== AvatarEditorModal.#Type.String || !dataUrl.startsWith(prefix)) {
                mimeUnsupported = true;
                break;
              }
              const dataBase64 = dataUrl.slice(prefix.length);
              const paddingCount = dataBase64.endsWith(AvatarEditorModal.#Copy.DoublePad)
                ? AvatarEditorModal.#Numbers.Two
                : (dataBase64.endsWith(AvatarEditorModal.#Copy.SinglePad)
                    ? AvatarEditorModal.#Numbers.One
                    : AvatarEditorModal.#Numbers.Zero);
              const decodedBytes = Math.floor((dataBase64.length * AvatarEditorModal.#Numbers.Three) / AvatarEditorModal.#Numbers.Four) - paddingCount;
              if (dataBase64.length > AvatarEditorModal.#Numbers.Zero && decodedBytes <= AvatarEditorModal.MaxBytes) {
                exportedPayload = { mimeType: targetMime, dataBase64 };
                break;
              }
            }
            if (exportedPayload !== null || !mimeUnsupported) {
              break;
            }
          }

          if (exportedPayload === null) {
            state.busyAction = null;
            state.errorMessage = AvatarEditorModal.#Copy.ErrorOversizedExport;
            this.#render({ returnFocusId: AvatarEditorModal.#Id.SaveBtn, revealAlert: true });
            return;
          }

          const savedPrompt = typeof state.character.avatarPrompt === AvatarEditorModal.#Type.String
            ? state.character.avatarPrompt.trim()
            : AvatarEditorModal.#Copy.Empty;
          const promptValue = (state.promptDirty ? state.promptText.trim() : savedPrompt).slice(
            AvatarEditorModal.#Numbers.Zero,
            AvatarPromptBuilder.MaxPromptChars,
          );

          const savePayload = {
            mimeType: exportedPayload.mimeType,
            dataBase64: exportedPayload.dataBase64,
            prompt: promptValue,
          };
          const savedResponse = state.avatarAdapter !== null
            ? await state.avatarAdapter.putAvatar(savePayload, {})
            : await this.#onSaveAvatar(state.campaign.id, state.character.id, savePayload);
          if (this.#state !== state) {
            return;
          }
          const updatedCharacter = AvatarEditorModal.#unwrapEntity(savedResponse);
          if (updatedCharacter !== null) {
            state.latestCharacter = updatedCharacter;
          }
          this.close({ restoreFocus: true, runAfterClose: true });
        } catch (saveError) {
          if (this.#state !== state) {
            return;
          }
          state.busyAction = null;
          state.errorMessage = ErrorText.of(saveError);
          this.#render({ returnFocusId: AvatarEditorModal.#Id.SaveBtn, revealAlert: true });
        }
      },
    });

    footerActions.append(cancelBtn, saveBtn);
    footer.append(footerActions);

    card.append(header, body, footer);
    backdrop.append(card);

    if (focusClose) {
      this.#backdropElement = ModalLayer.mount(this.#modalRoot, this.#backdropElement, backdrop);
      if (state.imageLoaded) {
        this.#drawCanvas();
      }
      if (!isLocked && typeof closeBtn.focus === AvatarEditorModal.#Type.Function) {
        closeBtn.focus();
      }
      if (revealAlert && topAlertEl !== null) {
        FocusKeeper.reveal(topAlertEl);
      }
      return;
    }

    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#modalRoot,
      scrollSelector: AvatarEditorModal.#Class.ScrollSelector,
      renderFn: () => {
        this.#backdropElement = ModalLayer.mount(this.#modalRoot, this.#backdropElement, backdrop);
      },
      returnFocusId,
    });
    if (forceFocusId.length > AvatarEditorModal.#Numbers.Zero) {
      const targetEl = this.#modalRoot.querySelector(`#${forceFocusId}`);
      if (targetEl !== null && typeof targetEl.focus === AvatarEditorModal.#Type.Function) {
        targetEl.focus({ preventScroll: revealAlert && topAlertEl !== null });
      }
    }
    if (revealAlert && topAlertEl !== null) {
      FocusKeeper.reveal(topAlertEl);
    }
    if (state.imageLoaded) {
      this.#drawCanvas();
    }
  }

  /**
   * @param {object} state
   * @param {string} fieldKey
   * @param {HTMLElement} controlEl
   * @returns {void}
   */
  #clearInvalidField(state, fieldKey, controlEl) {
    if (state.invalidField === fieldKey) {
      state.invalidField = null;
    }
    controlEl.classList.remove(AvatarEditorModal.#Class.IsInvalid);
    if (typeof controlEl.removeAttribute === AvatarEditorModal.#Type.Function) {
      controlEl.removeAttribute(AvatarEditorModal.#Attr.AriaInvalid);
    }
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlEl
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #buildFieldGroup(labelText, controlEl, { required = false } = {}) {
    const group = this.#documentRef.createElement(AvatarEditorModal.#Tag.Div);
    group.className = AvatarEditorModal.#Class.FieldGroup;
    const label = this.#documentRef.createElement(AvatarEditorModal.#Tag.Label);
    label.className = AvatarEditorModal.#Class.FieldLabel;
    if (typeof controlEl.id === AvatarEditorModal.#Type.String && controlEl.id.length > AvatarEditorModal.#Numbers.Zero) {
      label.setAttribute(AvatarEditorModal.#Attr.For, controlEl.id);
    }
    label.textContent = labelText;
    if (required) {
      const marker = this.#documentRef.createElement(AvatarEditorModal.#Tag.Span);
      marker.className = AvatarEditorModal.#Class.RequiredMarker;
      marker.setAttribute(AvatarEditorModal.#Attr.AriaHidden, AvatarEditorModal.#Attr.True);
      marker.textContent = AvatarEditorModal.#Copy.RequiredMarker;
      label.append(marker);
    }
    group.append(label, controlEl);
    return group;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => void | Promise<void>) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = AvatarEditorModal.#Copy.Empty,
      variant = AvatarEditorModal.#Variant.Secondary,
      compact = false,
      busy = false,
      busyLabel = AvatarEditorModal.#Copy.Empty,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const button = this.#documentRef.createElement(AvatarEditorModal.#Tag.Button);
    if (id.length > AvatarEditorModal.#Numbers.Zero) {
      button.id = id;
    }
    button.type = AvatarEditorModal.#Type.Button;
    const classes = [AvatarEditorModal.#Class.Btn];
    if (variant === AvatarEditorModal.#Variant.Primary) {
      classes.push(AvatarEditorModal.#Class.BtnPrimary);
    } else if (variant === AvatarEditorModal.#Variant.Ghost) {
      classes.push(AvatarEditorModal.#Class.BtnGhost);
    } else if (variant === AvatarEditorModal.#Variant.Danger) {
      classes.push(AvatarEditorModal.#Class.BtnDanger);
    } else {
      classes.push(AvatarEditorModal.#Class.BtnSecondary);
    }
    if (compact) {
      classes.push(AvatarEditorModal.#Class.BtnCompact);
    }
    if (busy) {
      classes.push(AvatarEditorModal.#Class.BtnLoading);
    }
    button.className = classes.join(AvatarEditorModal.#Copy.Space);
    button.disabled = busy || disabled;
    button.textContent = busy && busyLabel.length > AvatarEditorModal.#Numbers.Zero ? busyLabel : label;
    if (typeof onClick === AvatarEditorModal.#Type.Function) {
      button.addEventListener(AvatarEditorModal.#Event.Click, onClick);
    }
    return button;
  }
}
