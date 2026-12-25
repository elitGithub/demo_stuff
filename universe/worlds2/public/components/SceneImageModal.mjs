import { AlertBanner } from './AlertBanner.mjs';
import { ErrorText } from './ErrorText.mjs';
import { FocusKeeper } from './FocusKeeper.mjs';
import { ImageProviderOptionView } from './ImageProviderOptionView.mjs';
import { ModelCatalogView } from './ModelCatalogView.mjs';
import { VisualStylePresets } from './VisualStylePresets.mjs';

export class SceneImageModal {
  static MaxEdgePx = 1280;
  static MaxBytes = 512 * 1024;
  static MaxPromptChars = 4000;
  static MaxUserFocusChars = 500;
  static MaxCustomStyleChars = 500;
  static MaxCharacterReferences = 8;
  static SoftLikenessHintThreshold = 4;
  static ExportQualities = Object.freeze([0.88, 0.78, 0.68, 0.56, 0.44]);
  static AllowedMimeTypes = Object.freeze(['image/webp', 'image/jpeg', 'image/png']);

  static #ExportMimeOrder = Object.freeze(['image/webp', 'image/jpeg']);

  static #Busy = Object.freeze({
    Drafting: 'drafting',
    Rendering: 'rendering',
    Saving: 'saving',
    SavingDefaultModel: 'savingDefaultModel',
    SavingCampaignStyle: 'savingCampaignStyle',
  });

  static #InvalidField = Object.freeze({
    Prompt: 'prompt',
    ImageModel: 'imageModel',
  });

  static #Capability = Object.freeze({
    Supported: 'supported',
    TextOnly: 'text_only',
    Unknown: 'unknown',
    None: 'none',
  });

  static #Tier = Object.freeze({
    Recurring: 'recurring',
  });

  static #Id = Object.freeze({
    Title: 'scene-image-modal-title',
    CloseBtn: 'scene-image-close-btn',
    SafeFramingCheckbox: 'scene-image-safe-framing',
    FocusInput: 'scene-image-focus-input',
    PromptModelSelect: 'scene-image-prompt-model-select',
    DraftBtn: 'scene-image-draft-btn',
    PromptInput: 'scene-image-prompt-input',
    PromptCounter: 'scene-image-prompt-counter',
    LockedStylePreview: 'scene-image-locked-style-preview',
    StylePresetSelect: 'scene-image-style-preset-select',
    CustomStyleInput: 'scene-image-custom-style-input',
    AspectRatioSelect: 'scene-image-aspect-ratio-select',
    SaveStyleBtn: 'scene-image-save-style-btn',
    RefsCount: 'scene-image-refs-count',
    RefsSoftHint: 'scene-image-refs-soft-hint',
    RefsDroppedNotice: 'scene-image-refs-dropped-notice',
    RefCheckboxPrefix: 'scene-image-ref-checkbox-',
    UsePreviousCheckbox: 'scene-image-use-previous',
    ImageModelFilter: 'scene-image-model-filter',
    ImageModelSelect: 'scene-image-model-select',
    ImageModelInput: 'scene-image-model-input',
    SetDefaultModelBtn: 'scene-image-set-default-model-btn',
    RefreshModelsBtn: 'scene-image-refresh-models-btn',
    ModelCapabilityNotice: 'scene-image-model-capability-notice',
    ProviderOptionsNotice: 'scene-image-provider-options-notice',
    PreviewFrame: 'scene-image-preview-frame',
    PreviewImg: 'scene-image-preview-img',
    PreviewMeta: 'scene-image-preview-meta',
    PreviewStaleNotice: 'scene-image-preview-stale-notice',
    CancelBtn: 'scene-image-cancel-btn',
    RenderBtn: 'scene-image-render-btn',
    SaveBtn: 'scene-image-save-btn',
  });

  static #Class = Object.freeze({
    Backdrop: 'modal-backdrop',
    Card: 'modal-card scene-image-modal',
    ScrollSelector: '.modal-card',
    Header: 'modal-header',
    Title: 'modal-title',
    Body: 'modal-body',
    Layout: 'scene-image-modal-layout',
    ControlsCol: 'scene-image-modal-controls',
    PreviewCol: 'scene-image-modal-preview',
    Section: 'scene-image-modal-section',
    SectionHeading: 'section-title',
    SafeToggleBox: 'scene-image-safe-toggle',
    CheckboxRow: 'checkbox-row',
    FieldGroup: 'field-group',
    FieldLabel: 'field-label',
    FieldLabelRow: 'template-field-label-row',
    FieldControl: 'field-control',
    FieldControlInvalid: 'field-control is-invalid',
    IsInvalid: 'is-invalid',
    RequiredMarker: 'required-marker',
    FieldHint: 'field-hint',
    Meta: 'item-meta',
    GridTwo: 'form-grid-two',
    ActionSplit: 'action-row-split',
    LockedStyleBox: 'scene-image-locked-style',
    RefGrid: 'scene-image-ref-grid',
    RefsSoftHint: 'scene-image-refs-soft-hint',
    RefCard: 'scene-image-ref-card',
    RefCardSelected: 'scene-image-ref-card is-selected',
    RefCardDisabled: 'scene-image-ref-card is-disabled',
    RefThumb: 'scene-image-ref-thumb',
    RefName: 'scene-image-ref-name',
    PreviousShotRow: 'scene-image-previous-row',
    PreviousShotThumb: 'scene-image-previous-thumb',
    CapabilityNotice: 'scene-image-capability-notice',
    PreviewFrameBase: 'scene-image-preview-frame',
    PreviewFrameLoading: 'scene-image-preview-frame is-loading',
    PreviewImg: 'scene-image-preview-img',
    PreviewPlaceholder: 'scene-image-preview-placeholder',
    Footer: 'modal-footer',
    FooterActions: 'modal-footer-actions',
    AlertDanger: 'inline-alert is-danger',
    AlertSuccess: 'inline-alert is-success',
    AlertWarning: 'inline-alert is-warning',
    Btn: 'btn',
    BtnPrimary: 'btn-primary',
    BtnSecondary: 'btn-secondary',
    BtnGhost: 'btn-ghost',
    BtnCompact: 'btn-compact',
    BtnLoading: 'is-loading',
    RatioClasses: Object.freeze({
      '16:9': 'scene-image-ratio-16-9',
      '4:3': 'scene-image-ratio-4-3',
      '1:1': 'scene-image-ratio-1-1',
      '3:4': 'scene-image-ratio-3-4',
      '9:16': 'scene-image-ratio-9-16',
    }),
  });

  static #Tag = Object.freeze({
    Div: 'div',
    Section: 'section',
    HeadingTwo: 'h2',
    HeadingThree: 'h3',
    Paragraph: 'p',
    Span: 'span',
    Label: 'label',
    Input: 'input',
    Textarea: 'textarea',
    Select: 'select',
    Option: 'option',
    Button: 'button',
    Img: 'img',
    Canvas: 'canvas',
  });

  static #Attr = Object.freeze({
    Role: 'role',
    Dialog: 'dialog',
    AriaModal: 'aria-modal',
    AriaLabelledBy: 'aria-labelledby',
    AriaInvalid: 'aria-invalid',
    AriaHidden: 'aria-hidden',
    For: 'for',
    True: 'true',
  });

  static #Type = Object.freeze({
    Object: 'object',
    Function: 'function',
    String: 'string',
    Undefined: 'undefined',
    Button: 'button',
    Checkbox: 'checkbox',
    Text: 'text',
    Search: 'search',
    Canvas2d: '2d',
  });

  static #Event = Object.freeze({
    Click: 'click',
    Change: 'change',
    Input: 'input',
    Keydown: 'keydown',
  });

  static #Key = Object.freeze({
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
    Three: 3,
    Four: 4,
    Kilobyte: 1024,
    FocusRows: 2,
    PromptRows: 5,
    StatusUnprocessable: 422,
  });

  static #Copy = Object.freeze({
    Empty: '',
    Space: ' ',
    CommaSpace: ', ',
    SlashSep: ' / ',
    DotSep: ' · ',
    TimesSep: ' x ',
    RequiredStar: '*',
    CreateTitle: 'Show current scene',
    ReplaceTitle: 'Tweak & regenerate scene image',
    Close: 'Close',
    Cancel: 'Cancel',
    SafeFramingLabel: 'Cinematic / safe framing',
    SafeFramingHint: 'Uses side angles, silhouettes, shadows, and implied tension to avoid image-model refusals.',
    StepOneHeading: '1. Show me...',
    FocusLabel: 'Show me... (optional focus)',
    FocusPlaceholder: 'Leave blank for the current moment, or describe a focus (e.g. close-up on Lucia drawing her blade)',
    PromptModelLabel: 'Prompt-drafting model',
    PromptModelDefaultPrefix: 'Campaign Muse (',
    PromptModelDefaultSuffix: ')',
    PromptModelDefaultFallback: 'Campaign Muse (default)',
    PromptModelHiddenOption: 'Saved prompt model hidden',
    DraftPrompt: 'Draft prompt',
    DraftingPrompt: 'Drafting prompt...',
    DraftLoaded: 'Prompt drafted from the current scene. Review or tweak it, then click Render image.',
    PromptLabel: 'Scene visual prompt',
    PromptPlaceholder: 'Click Draft prompt or write a visual still-frame description...',
    LockedStyleLabel: 'Locked campaign style suffix (appended on render)',
    ConsistencyHeading: '2. Visual consistency & image model',
    StylePresetLabel: 'Style preset',
    CustomStyleLabel: 'Custom visual style notes',
    CustomStylePlaceholder: 'Optional recurring palette, era, or visual texture notes',
    AspectRatioLabel: 'Aspect ratio',
    SaveStyle: 'Save style to campaign',
    SavingStyle: 'Saving style...',
    StyleSaved: 'Campaign visual style saved.',
    RefsHeading: 'Character likeness references',
    RefsSelectedSuffix: ' selected',
    RefsEmpty: 'No present cast or player characters have saved avatars yet.',
    RefsSoftLikenessHint: '5+ character references may soften individual likeness on some models.',
    /**
     * @param {number} cap
     * @returns {string}
     */
    refsAtCapTitle(cap) {
      return `Uncheck a character to pick another (max ${cap}).`;
    },
    /**
     * @param {number} limit
     * @param {string} names
     * @returns {string}
     */
    droppedRefsNotice(limit, names) {
      return `Unchecked to fit this model's limit of ${limit}: ${names}.`;
    },
    UsePreviousLabel: 'Use previous image in this scene for location/outfit continuity',
    ImageModelFilterLabel: 'Filter image models',
    ImageModelFilterPlaceholder: 'Filter image models...',
    ImageModelSelectLabel: 'Image-capable OpenRouter model',
    ImageModelEmptyOption: 'Select an image-capable OpenRouter model...',
    ImageModelHiddenOption: 'Saved image model hidden by filter (type or clear filter)',
    ImageModelInputLabel: 'Image model ID',
    ImageModelInputPlaceholder: 'OpenRouter image model ID',
    SetDefaultModel: 'Save as default',
    SavingDefaultModel: 'Saving default...',
    DefaultModelSaved: 'Default scene image model saved.',
    TextOnlyNotice: 'Selected model is [Text-only]: character and previous-shot reference images will be skipped on render.',
    UnknownCapabilityNotice: 'Model not in local catalog: reference-image capability is unverified.',
    PreviewHeading: 'Preview',
    PreviewPlaceholder: 'Draft or write a prompt, then click Render image to preview.',
    PreviewRendering: 'Rendering scene image...',
    PreviewExistingNote: 'Showing saved card image. Click Render image to create a replacement.',
    PreviewStaleNotice: 'Settings changed since last render — click Render image to update preview, or Save keeps the rendered shot.',
    PreviewAlt: 'Rendered scene image preview',
    ExistingPreviewAlt: 'Existing scene image',
    PreviousShotAlt: 'Previous scene image thumbnail',
    RenderBtn: 'Render image',
    RenderingBtn: 'Rendering image...',
    SaveCreateBtn: 'Save to chat',
    SavingCreateBtn: 'Saving...',
    SaveReplaceBtn: 'Replace image',
    SavingReplaceBtn: 'Replacing...',
    RenderedReady: 'Rendered image compressed and ready to save.',
    RenderedRefsSkipped: 'Rendered image ready (references skipped because selected model is text-only).',
    RefusalPrefix: 'Image model refused this prompt. Soften or reframe it above and retry: ',
    ErrorNoPrompt: 'Enter or draft a scene visual prompt before rendering.',
    ErrorNoImageModel: 'Select or enter an image-capable OpenRouter model.',
    ErrorInvalidRender: 'Image renderer did not return a valid image payload.',
    ErrorImageDecode: 'Could not decode rendered image for client compression.',
    ErrorCanvasUnavailable: 'Canvas 2D context is unavailable for image compression.',
    ErrorOversizedCompression: 'Compressed image still exceeds 512 KB. Try regenerating or another aspect ratio.',
    WarningNoImageModels: 'No image-capable models in the current catalog. Click Refresh OpenRouter models or enter a model ID manually.',
    DataUriPrefix: 'data:',
    DataBase64Marker: ';base64,',
    DoublePad: '==',
    SinglePad: '=',
    KbSuffix: ' KB',
    WebpMime: 'image/webp',
    WebpLabel: 'WebP',
    JpegLabel: 'JPEG',
    ReferencesSkippedModelTextOnly: 'model_text_only',
    AbortErrorName: 'AbortError',
  });

  static #Error = Object.freeze({
    Options: 'SceneImageModal options must be a plain object.',
    ModalRoot: 'modalRoot element is required.',
    ApiRequired: 'SceneImageModal api object is required.',
    OptionalCallback: 'Optional SceneImageModal callbacks must be functions or null.',
    OpenOptions: 'SceneImageModal.open requires a campaign object.',
  });

  #modalRoot;
  #documentRef;
  #windowRef;
  #api;
  #onSaved;
  #onReplaced;
  #onSaveDefaultSceneImageModel;
  #onSaveCampaignVisualStyle;
  #onRefreshModels;
  #successAutoDismissMs;

  #state = null;
  #keyHandler = null;
  #statusAutoDismissCancel = null;
  #sessionSeq = SceneImageModal.#Numbers.Zero;

  /**
   * @param {{modalRoot: HTMLElement, documentRef?: Document | null, windowRef?: Window | object | null, api: object, onSaved?: ((sceneImage: object) => void) | null, onReplaced?: ((sceneImage: object) => void) | null, onSaveDefaultSceneImageModel?: ((modelId: string) => Promise<void>) | null, onSaveCampaignVisualStyle?: ((campaignId: string, visualStyle: {stylePreset: string, customStyle: string, aspectRatio: string}) => Promise<object | void>) | null, onRefreshModels?: (() => Promise<void>) | null, successAutoDismissMs?: number}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== SceneImageModal.#Type.Object || Array.isArray(options)) {
      throw new TypeError(SceneImageModal.#Error.Options);
    }
    const {
      modalRoot,
      documentRef = null,
      windowRef = null,
      api,
      onSaved = null,
      onReplaced = null,
      onSaveDefaultSceneImageModel = null,
      onSaveCampaignVisualStyle = null,
      onRefreshModels = null,
      successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs,
    } = options;
    if (modalRoot === null || typeof modalRoot !== SceneImageModal.#Type.Object) {
      throw new TypeError(SceneImageModal.#Error.ModalRoot);
    }
    if (api === null || typeof api !== SceneImageModal.#Type.Object) {
      throw new TypeError(SceneImageModal.#Error.ApiRequired);
    }
    for (const optionalCb of [
      onSaved,
      onReplaced,
      onSaveDefaultSceneImageModel,
      onSaveCampaignVisualStyle,
      onRefreshModels,
    ]) {
      if (optionalCb !== null && typeof optionalCb !== SceneImageModal.#Type.Function) {
        throw new TypeError(SceneImageModal.#Error.OptionalCallback);
      }
    }

    this.#modalRoot = modalRoot;
    this.#documentRef = documentRef ?? (typeof document !== SceneImageModal.#Type.Undefined ? document : null);
    this.#windowRef = windowRef ?? (typeof window !== SceneImageModal.#Type.Undefined ? window : null);
    this.#api = api;
    this.#onSaved = onSaved;
    this.#onReplaced = onReplaced;
    this.#onSaveDefaultSceneImageModel = onSaveDefaultSceneImageModel;
    this.#onSaveCampaignVisualStyle = onSaveCampaignVisualStyle;
    this.#onRefreshModels = onRefreshModels;
    this.#successAutoDismissMs = successAutoDismissMs;
  }

  /**
   * @returns {boolean}
   */
  isOpen() {
    return this.#state !== null;
  }

  /**
   * @param {{campaign: object, characters?: Array<object>, catalog?: object | null, settings?: object | null, existingImage?: object | null, previousSceneImage?: object | null, triggerElement?: HTMLElement | null}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  open(options = {}) {
    if (
      options === null ||
      typeof options !== SceneImageModal.#Type.Object ||
      Array.isArray(options) ||
      options.campaign === null ||
      typeof options.campaign !== SceneImageModal.#Type.Object ||
      Array.isArray(options.campaign)
    ) {
      throw new TypeError(SceneImageModal.#Error.OpenOptions);
    }
    const {
      campaign,
      characters = [],
      catalog = null,
      settings = null,
      existingImage = null,
      previousSceneImage = null,
      triggerElement = null,
    } = options;

    this.close({ restoreFocus: false });
    this.#sessionSeq += SceneImageModal.#Numbers.One;

    const isReplaceMode = existingImage !== null &&
      typeof existingImage === SceneImageModal.#Type.Object &&
      typeof existingImage.id === SceneImageModal.#Type.String &&
      existingImage.id.trim().length > SceneImageModal.#Numbers.Zero;

    const campaignVisual = VisualStylePresets.normalizeVisualStyle(campaign.visualStyle);
    const stylePreset = isReplaceMode && VisualStylePresets.isValidStylePreset(existingImage.stylePreset)
      ? existingImage.stylePreset
      : campaignVisual.stylePreset;
    const customStyle = isReplaceMode && typeof existingImage.customStyle === SceneImageModal.#Type.String
      ? existingImage.customStyle
      : campaignVisual.customStyle;
    const aspectRatio = isReplaceMode && VisualStylePresets.isValidAspectRatio(existingImage.aspectRatio)
      ? existingImage.aspectRatio
      : campaignVisual.aspectRatio;

    const defaultMuseModel = typeof campaign.models?.muse === SceneImageModal.#Type.String
      ? campaign.models.muse.trim()
      : SceneImageModal.#Copy.Empty;
    const initialPromptModel = isReplaceMode && typeof existingImage.promptModel === SceneImageModal.#Type.String
      ? existingImage.promptModel.trim()
      : SceneImageModal.#Copy.Empty;
    const settingsSceneModel = typeof settings?.sceneImageModel === SceneImageModal.#Type.String
      ? settings.sceneImageModel.trim()
      : SceneImageModal.#Copy.Empty;
    const settingsAvatarModel = typeof settings?.avatarImageModel === SceneImageModal.#Type.String
      ? settings.avatarImageModel.trim()
      : SceneImageModal.#Copy.Empty;
    const initialImageModel = isReplaceMode &&
      typeof existingImage.model === SceneImageModal.#Type.String &&
      existingImage.model.trim().length > SceneImageModal.#Numbers.Zero
      ? existingImage.model.trim()
      : (settingsSceneModel.length > SceneImageModal.#Numbers.Zero ? settingsSceneModel : settingsAvatarModel);

    const existingRefIds = isReplaceMode && Array.isArray(existingImage.referenceCharacterIds)
      ? existingImage.referenceCharacterIds.filter(
          (refId) => typeof refId === SceneImageModal.#Type.String && refId.trim().length > SceneImageModal.#Numbers.Zero,
        )
      : [];
    const presentSet = new Set(
      Array.isArray(campaign.sceneState?.presentIds) ? campaign.sceneState.presentIds : [],
    );
    const remoteSet = new Set(
      Array.isArray(campaign.sceneState?.remoteIds) ? campaign.sceneState.remoteIds : [],
    );
    const existingSet = new Set(existingRefIds);
    const playerId = typeof campaign.playerCharacterId === SceneImageModal.#Type.String
      ? campaign.playerCharacterId
      : null;
    const availableRefs = [];
    const seenRefIds = new Set();
    for (const character of Array.isArray(characters) ? characters : []) {
      if (
        character === null ||
        typeof character !== SceneImageModal.#Type.Object ||
        typeof character.id !== SceneImageModal.#Type.String ||
        character.hasAvatar !== true ||
        seenRefIds.has(character.id)
      ) {
        continue;
      }
      const isPlayer = character.isPlayer === true || (playerId !== null && character.id === playerId);
      const isPresentNonArchived =
        character.archived !== true &&
        !remoteSet.has(character.id) &&
        (presentSet.has(character.id) || isPlayer);
      const isPreservedExisting = existingSet.has(character.id);
      if (!isPresentNonArchived && !isPreservedExisting) {
        continue;
      }
      seenRefIds.add(character.id);
      availableRefs.push({
        id: character.id,
        name: typeof character.name === SceneImageModal.#Type.String && character.name.trim().length > SceneImageModal.#Numbers.Zero
          ? character.name.trim()
          : character.id,
        avatarUpdatedAt: typeof character.avatarUpdatedAt === SceneImageModal.#Type.String
          ? character.avatarUpdatedAt
          : null,
      });
    }
    const sortedAvailableRefs = SceneImageModal.#sortAvailableReferences(
      availableRefs,
      characters,
      playerId,
    );
    const availableRefIdSet = new Set(sortedAvailableRefs.map((refEntry) => refEntry.id));
    const initialSelectedRefs = new Set();
    for (const refId of existingRefIds) {
      if (availableRefIdSet.has(refId) && initialSelectedRefs.size < SceneImageModal.MaxCharacterReferences) {
        initialSelectedRefs.add(refId);
      }
    }

    const filteredPreviousShot = previousSceneImage !== null &&
      typeof previousSceneImage === SceneImageModal.#Type.Object &&
      typeof previousSceneImage.id === SceneImageModal.#Type.String &&
      (!isReplaceMode || previousSceneImage.id !== existingImage.id)
      ? previousSceneImage
      : null;

    const initialUsePrevious = isReplaceMode &&
      filteredPreviousShot !== null &&
      existingImage.usedPreviousSceneImageId === filteredPreviousShot.id;

    this.#state = {
      sessionSeq: this.#sessionSeq,
      campaign,
      characters: Array.isArray(characters) ? characters : [],
      catalog,
      settings,
      existingImage: isReplaceMode ? existingImage : null,
      isReplaceMode,
      triggerElement,
      safeFraming: isReplaceMode ? existingImage.safeFraming !== false : true,
      userFocus: isReplaceMode && typeof existingImage.userFocus === SceneImageModal.#Type.String
        ? existingImage.userFocus
        : SceneImageModal.#Copy.Empty,
      promptText: isReplaceMode && typeof existingImage.prompt === SceneImageModal.#Type.String
        ? existingImage.prompt
        : SceneImageModal.#Copy.Empty,
      stylePreset,
      customStyle,
      aspectRatio,
      defaultMuseModel,
      promptModel: initialPromptModel === defaultMuseModel ? SceneImageModal.#Copy.Empty : initialPromptModel,
      lastDraftedPromptModel: initialPromptModel,
      imageModelFilter: SceneImageModal.#Copy.Empty,
      selectedImageModel: initialImageModel,
      availableReferences: sortedAvailableRefs,
      selectedRefIds: initialSelectedRefs,
      droppedRefNotice: SceneImageModal.#Copy.Empty,
      previousSceneImage: filteredPreviousShot,
      usePreviousImage: initialUsePrevious,
      renderedImage: null,
      busyAction: null,
      activeAbortController: null,
      catalogLoading: false,
      catalogError: SceneImageModal.#Copy.Empty,
      dismissedCatalogWarning: SceneImageModal.#Copy.Empty,
      dismissedNoImageModelsWarning: false,
      refreshFocusPending: false,
      invalidField: null,
      errorMessage: SceneImageModal.#Copy.Empty,
      statusMessage: SceneImageModal.#Copy.Empty,
    };

    this.#enforceReferenceCap(this.#state, { recordDroppedNotice: false });

    if (
      this.#documentRef !== null &&
      typeof this.#documentRef.addEventListener === SceneImageModal.#Type.Function
    ) {
      this.#keyHandler = (event) => {
        if (
          event.key === SceneImageModal.#Key.Escape &&
          this.#state !== null &&
          this.#state.busyAction !== SceneImageModal.#Busy.Saving
        ) {
          event.preventDefault();
          this.close();
        }
      };
      this.#documentRef.addEventListener(SceneImageModal.#Event.Keydown, this.#keyHandler);
    }

    this.#render({ focusClose: true });
  }

  /**
   * @param {object | null} catalog
   * @param {{loading?: boolean, errorMessage?: string}} [options]
   * @returns {void}
   */
  setCatalog(catalog, { loading = false, errorMessage = SceneImageModal.#Copy.Empty } = {}) {
    if (this.#state === null) {
      return;
    }
    this.#state.catalog = catalog;
    this.#state.catalogLoading = Boolean(loading);
    this.#state.catalogError = typeof errorMessage === SceneImageModal.#Type.String
      ? errorMessage
      : String(errorMessage ?? SceneImageModal.#Copy.Empty);
    this.#state.dismissedCatalogWarning = SceneImageModal.#Copy.Empty;
    this.#state.dismissedNoImageModelsWarning = false;
    this.#enforceReferenceCap(this.#state);

    const refreshReturn = FocusKeeper.takeRefreshReturn({
      isLoading: this.#state.catalogLoading,
      isPending: this.#state.refreshFocusPending,
      refreshButtonId: SceneImageModal.#Id.RefreshModelsBtn,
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
    const savedSceneModel = typeof settings?.sceneImageModel === SceneImageModal.#Type.String
      ? settings.sceneImageModel.trim()
      : SceneImageModal.#Copy.Empty;
    const savedAvatarModel = typeof settings?.avatarImageModel === SceneImageModal.#Type.String
      ? settings.avatarImageModel.trim()
      : SceneImageModal.#Copy.Empty;
    const fallbackModel = savedSceneModel.length > SceneImageModal.#Numbers.Zero ? savedSceneModel : savedAvatarModel;
    if (
      this.#state.selectedImageModel.length === SceneImageModal.#Numbers.Zero &&
      fallbackModel.length > SceneImageModal.#Numbers.Zero
    ) {
      this.#state.selectedImageModel = fallbackModel;
      if (this.#state.invalidField === SceneImageModal.#InvalidField.ImageModel) {
        this.#state.invalidField = null;
      }
    }
    this.#enforceReferenceCap(this.#state);
    this.#render();
  }

  /**
   * @param {{restoreFocus?: boolean}} [options]
   * @returns {void}
   */
  close({ restoreFocus = true } = {}) {
    const previousTrigger = this.#state?.triggerElement ?? null;
    this.#sessionSeq += SceneImageModal.#Numbers.One;
    this.#cancelStatusAutoDismiss();
    if (this.#state?.activeAbortController !== null && this.#state?.activeAbortController !== undefined) {
      this.#state.activeAbortController.abort();
      this.#state.activeAbortController = null;
    }

    if (
      this.#keyHandler !== null &&
      this.#documentRef !== null &&
      typeof this.#documentRef.removeEventListener === SceneImageModal.#Type.Function
    ) {
      this.#documentRef.removeEventListener(SceneImageModal.#Event.Keydown, this.#keyHandler);
    }
    this.#keyHandler = null;
    this.#state = null;
    this.#modalRoot.replaceChildren();

    if (
      restoreFocus &&
      previousTrigger !== null &&
      typeof previousTrigger.focus === SceneImageModal.#Type.Function
    ) {
      previousTrigger.focus();
    }
  }

  /**
   * @param {ReadonlyArray<{id: string, name: string, avatarUpdatedAt: string | null}>} entries
   * @param {ReadonlyArray<object>} characters
   * @param {string | null} playerId
   * @returns {Array<{id: string, name: string, avatarUpdatedAt: string | null}>}
   */
  static #sortAvailableReferences(entries, characters, playerId) {
    const charactersById = new Map();
    for (const character of Array.isArray(characters) ? characters : []) {
      if (
        character !== null &&
        typeof character === SceneImageModal.#Type.Object &&
        typeof character.id === SceneImageModal.#Type.String
      ) {
        charactersById.set(character.id, character);
      }
    }
    /**
     * @param {{id: string}} entry
     * @returns {number}
     */
    const rankOf = (entry) => {
      const character = charactersById.get(entry.id) ?? null;
      if (
        (character !== null && character.isPlayer === true) ||
        (playerId !== null && entry.id === playerId)
      ) {
        return SceneImageModal.#Numbers.Zero;
      }
      if (character === null || character.tier === SceneImageModal.#Tier.Recurring) {
        return SceneImageModal.#Numbers.Two;
      }
      return SceneImageModal.#Numbers.One;
    };
    return [...entries].sort((firstEntry, secondEntry) => {
      const rankDelta = rankOf(firstEntry) - rankOf(secondEntry);
      if (rankDelta !== SceneImageModal.#Numbers.Zero) {
        return rankDelta;
      }
      return firstEntry.name.localeCompare(secondEntry.name);
    });
  }

  /**
   * @param {object | null} catalog
   * @param {string} modelId
   * @returns {string}
   */
  static #resolveImageModelCapability(catalog, modelId) {
    const trimmedId = typeof modelId === SceneImageModal.#Type.String
      ? modelId.trim()
      : SceneImageModal.#Copy.Empty;
    if (trimmedId.length === SceneImageModal.#Numbers.Zero) {
      return SceneImageModal.#Capability.None;
    }
    if (catalog === null || !Array.isArray(catalog.openrouter)) {
      return SceneImageModal.#Capability.Unknown;
    }
    const matched = catalog.openrouter.find((entry) => entry.id === trimmedId) ?? null;
    if (matched === null) {
      return SceneImageModal.#Capability.Unknown;
    }
    return matched.supportsImageInput === true
      ? SceneImageModal.#Capability.Supported
      : SceneImageModal.#Capability.TextOnly;
  }

  /**
   * @param {object | null} catalog
   * @param {string} modelId
   * @returns {number | null}
   */
  static #resolveModelMaxReferences(catalog, modelId) {
    const trimmedId = typeof modelId === SceneImageModal.#Type.String
      ? modelId.trim()
      : SceneImageModal.#Copy.Empty;
    if (trimmedId.length === SceneImageModal.#Numbers.Zero || catalog === null || !Array.isArray(catalog.openrouter)) {
      return null;
    }
    const matched = catalog.openrouter.find((entry) => entry.id === trimmedId) ?? null;
    if (
      matched === null ||
      !Number.isInteger(matched.maxReferenceImages) ||
      matched.maxReferenceImages < SceneImageModal.#Numbers.Zero
    ) {
      return null;
    }
    return matched.maxReferenceImages;
  }

  /**
   * @param {{catalog: object | null, modelId: string, usePreviousImage: boolean}} options
   * @returns {number}
   */
  static #computeCastReferenceCap({ catalog, modelId, usePreviousImage }) {
    const modelMax = SceneImageModal.#resolveModelMaxReferences(catalog, modelId);
    if (modelMax === null || modelMax === SceneImageModal.#Numbers.Zero) {
      return SceneImageModal.MaxCharacterReferences;
    }
    const previousCost = usePreviousImage ? SceneImageModal.#Numbers.One : SceneImageModal.#Numbers.Zero;
    return Math.min(
      SceneImageModal.MaxCharacterReferences,
      Math.max(SceneImageModal.#Numbers.Zero, modelMax - previousCost),
    );
  }

  /**
   * @param {object} state
   * @param {{recordDroppedNotice?: boolean}} [options]
   * @returns {void}
   */
  #enforceReferenceCap(state, { recordDroppedNotice = true } = {}) {
    const modelMax = SceneImageModal.#resolveModelMaxReferences(state.catalog, state.selectedImageModel);
    const usePrevious = Boolean(state.usePreviousImage && state.previousSceneImage !== null);
    const castCap = SceneImageModal.#computeCastReferenceCap({
      catalog: state.catalog,
      modelId: state.selectedImageModel,
      usePreviousImage: usePrevious,
    });
    if (modelMax === null || modelMax === SceneImageModal.#Numbers.Zero) {
      if (state.selectedRefIds.size <= SceneImageModal.MaxCharacterReferences) {
        state.droppedRefNotice = SceneImageModal.#Copy.Empty;
      }
      return;
    }
    if (state.selectedRefIds.size <= castCap) {
      state.droppedRefNotice = SceneImageModal.#Copy.Empty;
      return;
    }
    const droppedNames = [];
    for (
      let refIndex = state.availableReferences.length - SceneImageModal.#Numbers.One;
      refIndex >= SceneImageModal.#Numbers.Zero && state.selectedRefIds.size > castCap;
      refIndex -= SceneImageModal.#Numbers.One
    ) {
      const refEntry = state.availableReferences[refIndex];
      if (state.selectedRefIds.has(refEntry.id)) {
        state.selectedRefIds.delete(refEntry.id);
        droppedNames.push(refEntry.name);
      }
    }
    if (state.selectedRefIds.size > castCap) {
      const remainingIds = [...state.selectedRefIds];
      for (
        let idIndex = remainingIds.length - SceneImageModal.#Numbers.One;
        idIndex >= SceneImageModal.#Numbers.Zero && state.selectedRefIds.size > castCap;
        idIndex -= SceneImageModal.#Numbers.One
      ) {
        const extraId = remainingIds[idIndex];
        state.selectedRefIds.delete(extraId);
        droppedNames.push(extraId);
      }
    }
    droppedNames.reverse();
    if (recordDroppedNotice && droppedNames.length > SceneImageModal.#Numbers.Zero) {
      state.droppedRefNotice = SceneImageModal.#Copy.droppedRefsNotice(
        modelMax,
        droppedNames.join(SceneImageModal.#Copy.CommaSpace),
      );
    } else {
      state.droppedRefNotice = SceneImageModal.#Copy.Empty;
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
    if (message.length > SceneImageModal.#Numbers.Zero) {
      this.#statusAutoDismissCancel = AlertBanner.scheduleAutoDismiss(() => {
        this.#statusAutoDismissCancel = null;
        if (this.#state === state) {
          state.statusMessage = SceneImageModal.#Copy.Empty;
          this.#render();
        }
      }, this.#successAutoDismissMs);
    }
  }

  /**
   * @param {object} state
   * @param {string} fieldName
   * @param {HTMLElement} controlEl
   * @returns {void}
   */
  #clearInvalidField(state, fieldName, controlEl) {
    if (state.invalidField === fieldName) {
      state.invalidField = null;
      controlEl.classList.remove(SceneImageModal.#Class.IsInvalid);
      controlEl.removeAttribute(SceneImageModal.#Attr.AriaInvalid);
    }
  }

  /**
   * @param {{documentRef: Document, windowRef?: Window | object | null, mimeType: string, dataBase64: string}} options
   * @returns {Promise<{mimeType: string, dataBase64: string, byteLength: number, width: number, height: number, previewDataUri: string}>}
   * @throws {Error}
   */
  static async compressImage({ documentRef, windowRef = null, mimeType, dataBase64 }) {
    const ImageCtor = windowRef?.Image ?? (typeof Image !== SceneImageModal.#Type.Undefined ? Image : null);
    if (typeof ImageCtor !== SceneImageModal.#Type.Function) {
      throw new Error(SceneImageModal.#Copy.ErrorImageDecode);
    }
    const sourceDataUri = `${SceneImageModal.#Copy.DataUriPrefix}${mimeType}${SceneImageModal.#Copy.DataBase64Marker}${dataBase64}`;
    const loadedImg = await new Promise((resolve, reject) => {
      const imgEl = new ImageCtor();
      imgEl.onload = () => {
        resolve(imgEl);
      };
      imgEl.onerror = () => {
        reject(new Error(SceneImageModal.#Copy.ErrorImageDecode));
      };
      imgEl.src = sourceDataUri;
    });

    const naturalWidth = Number(loadedImg.naturalWidth || loadedImg.width || SceneImageModal.#Numbers.Zero);
    const naturalHeight = Number(loadedImg.naturalHeight || loadedImg.height || SceneImageModal.#Numbers.Zero);
    if (naturalWidth <= SceneImageModal.#Numbers.Zero || naturalHeight <= SceneImageModal.#Numbers.Zero) {
      throw new Error(SceneImageModal.#Copy.ErrorImageDecode);
    }

    const longestEdge = Math.max(naturalWidth, naturalHeight);
    const scale = longestEdge > SceneImageModal.MaxEdgePx
      ? SceneImageModal.MaxEdgePx / longestEdge
      : SceneImageModal.#Numbers.One;
    const targetWidth = Math.max(SceneImageModal.#Numbers.One, Math.round(naturalWidth * scale));
    const targetHeight = Math.max(SceneImageModal.#Numbers.One, Math.round(naturalHeight * scale));

    const canvas = documentRef.createElement(SceneImageModal.#Tag.Canvas);
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = typeof canvas.getContext === SceneImageModal.#Type.Function
      ? canvas.getContext(SceneImageModal.#Type.Canvas2d)
      : null;
    if (context === null) {
      throw new Error(SceneImageModal.#Copy.ErrorCanvasUnavailable);
    }
    context.clearRect(
      SceneImageModal.#Numbers.Zero,
      SceneImageModal.#Numbers.Zero,
      targetWidth,
      targetHeight,
    );
    context.drawImage(
      loadedImg,
      SceneImageModal.#Numbers.Zero,
      SceneImageModal.#Numbers.Zero,
      targetWidth,
      targetHeight,
    );

    for (const targetMime of SceneImageModal.#ExportMimeOrder) {
      const prefix = `${SceneImageModal.#Copy.DataUriPrefix}${targetMime}${SceneImageModal.#Copy.DataBase64Marker}`;
      for (const quality of SceneImageModal.ExportQualities) {
        const dataUrl = canvas.toDataURL(targetMime, quality);
        if (typeof dataUrl !== SceneImageModal.#Type.String || !dataUrl.startsWith(prefix)) {
          break;
        }
        const encodedBase64 = dataUrl.slice(prefix.length);
        const paddingCount = encodedBase64.endsWith(SceneImageModal.#Copy.DoublePad)
          ? SceneImageModal.#Numbers.Two
          : (encodedBase64.endsWith(SceneImageModal.#Copy.SinglePad)
              ? SceneImageModal.#Numbers.One
              : SceneImageModal.#Numbers.Zero);
        const byteLength = Math.floor(
          (encodedBase64.length * SceneImageModal.#Numbers.Three) / SceneImageModal.#Numbers.Four,
        ) - paddingCount;
        if (encodedBase64.length > SceneImageModal.#Numbers.Zero && byteLength <= SceneImageModal.MaxBytes) {
          return {
            mimeType: targetMime,
            dataBase64: encodedBase64,
            byteLength,
            width: targetWidth,
            height: targetHeight,
            previewDataUri: dataUrl,
          };
        }
      }
    }

    throw new Error(SceneImageModal.#Copy.ErrorOversizedCompression);
  }

  /**
   * @param {{focusClose?: boolean, returnFocusId?: string, forceFocusId?: string, revealAlert?: boolean}} [options]
   * @returns {void}
   */
  #render({
    focusClose = false,
    returnFocusId = SceneImageModal.#Copy.Empty,
    forceFocusId = SceneImageModal.#Copy.Empty,
    revealAlert = false,
  } = {}) {
    if (this.#state === null || this.#documentRef === null) {
      return;
    }

    const state = this.#state;
    const isBusy = state.busyAction !== null;
    const isSaving = state.busyAction === SceneImageModal.#Busy.Saving;
    const isDrafting = state.busyAction === SceneImageModal.#Busy.Drafting;
    const isRendering = state.busyAction === SceneImageModal.#Busy.Rendering;

    const backdrop = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    backdrop.className = SceneImageModal.#Class.Backdrop;
    backdrop.addEventListener(SceneImageModal.#Event.Click, (event) => {
      if (event.target === backdrop && !isSaving) {
        this.close();
      }
    });

    const card = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    card.className = SceneImageModal.#Class.Card;
    card.setAttribute(SceneImageModal.#Attr.Role, SceneImageModal.#Attr.Dialog);
    card.setAttribute(SceneImageModal.#Attr.AriaModal, SceneImageModal.#Attr.True);
    card.setAttribute(SceneImageModal.#Attr.AriaLabelledBy, SceneImageModal.#Id.Title);

    const header = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    header.className = SceneImageModal.#Class.Header;

    const titleEl = this.#documentRef.createElement(SceneImageModal.#Tag.HeadingTwo);
    titleEl.id = SceneImageModal.#Id.Title;
    titleEl.className = SceneImageModal.#Class.Title;
    titleEl.textContent = state.isReplaceMode
      ? SceneImageModal.#Copy.ReplaceTitle
      : SceneImageModal.#Copy.CreateTitle;

    const closeBtn = this.#buildButton(SceneImageModal.#Copy.Close, {
      id: SceneImageModal.#Id.CloseBtn,
      variant: SceneImageModal.#Variant.Ghost,
      compact: true,
      disabled: isSaving,
      onClick: () => {
        if (!isSaving) {
          this.close();
        }
      },
    });
    header.append(titleEl, closeBtn);

    const body = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    body.className = SceneImageModal.#Class.Body;

    let topAlertEl = null;
    if (state.errorMessage.length > SceneImageModal.#Numbers.Zero) {
      const errorBanner = AlertBanner.build({
        documentRef: this.#documentRef,
        message: state.errorMessage,
        className: SceneImageModal.#Class.AlertDanger,
        isAlertRole: true,
        onDismiss: () => {
          state.errorMessage = SceneImageModal.#Copy.Empty;
          this.#render();
        },
      });
      body.append(errorBanner);
      topAlertEl = errorBanner;
    }

    if (state.statusMessage.length > SceneImageModal.#Numbers.Zero) {
      const statusBanner = AlertBanner.build({
        documentRef: this.#documentRef,
        message: state.statusMessage,
        className: SceneImageModal.#Class.AlertSuccess,
        onDismiss: () => {
          this.#setStatusMessage(state, SceneImageModal.#Copy.Empty);
          this.#render();
        },
      });
      body.append(statusBanner);
      if (topAlertEl === null) {
        topAlertEl = statusBanner;
      }
    }

    const layout = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    layout.className = SceneImageModal.#Class.Layout;

    const controlsCol = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    controlsCol.className = SceneImageModal.#Class.ControlsCol;

    const staleNotice = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
    staleNotice.id = SceneImageModal.#Id.PreviewStaleNotice;
    staleNotice.className = SceneImageModal.#Class.CapabilityNotice;

    /**
     * @returns {void}
     */
    const syncStalePreviewNotice = () => {
      if (state.renderedImage === null) {
        staleNotice.textContent = SceneImageModal.#Copy.Empty;
        staleNotice.hidden = true;
        return;
      }
      const snap = state.renderedImage;
      const requestedRefIds = snap.requestedReferenceCharacterIds;
      const refsChanged = requestedRefIds.length !== state.selectedRefIds.size ||
        requestedRefIds.some((refId) => !state.selectedRefIds.has(refId));
      const changed =
        state.promptText.trim() !== snap.prompt ||
        state.stylePreset !== snap.stylePreset ||
        state.customStyle.trim() !== snap.customStyle ||
        state.aspectRatio !== snap.aspectRatio ||
        state.safeFraming !== snap.safeFraming ||
        state.selectedImageModel.trim() !== snap.requestedModel ||
        refsChanged;
      staleNotice.textContent = changed ? SceneImageModal.#Copy.PreviewStaleNotice : SceneImageModal.#Copy.Empty;
      staleNotice.hidden = !changed;
    };

    const safeToggleBox = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    safeToggleBox.className = SceneImageModal.#Class.SafeToggleBox;
    const safeLabel = this.#documentRef.createElement(SceneImageModal.#Tag.Label);
    safeLabel.className = SceneImageModal.#Class.CheckboxRow;
    const safeCheckbox = this.#documentRef.createElement(SceneImageModal.#Tag.Input);
    safeCheckbox.id = SceneImageModal.#Id.SafeFramingCheckbox;
    safeCheckbox.type = SceneImageModal.#Type.Checkbox;
    safeCheckbox.checked = state.safeFraming;
    safeCheckbox.disabled = isBusy;
    safeCheckbox.addEventListener(SceneImageModal.#Event.Change, () => {
      state.safeFraming = safeCheckbox.checked;
      syncStalePreviewNotice();
    });
    const safeText = this.#documentRef.createElement(SceneImageModal.#Tag.Span);
    safeText.textContent = SceneImageModal.#Copy.SafeFramingLabel;
    safeLabel.append(safeCheckbox, safeText);
    const safeHint = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
    safeHint.className = SceneImageModal.#Class.FieldHint;
    safeHint.textContent = SceneImageModal.#Copy.SafeFramingHint;
    safeToggleBox.append(safeLabel, safeHint);
    controlsCol.append(safeToggleBox);

    const stepOneSection = this.#documentRef.createElement(SceneImageModal.#Tag.Section);
    stepOneSection.className = SceneImageModal.#Class.Section;
    const stepOneHeading = this.#documentRef.createElement(SceneImageModal.#Tag.HeadingThree);
    stepOneHeading.className = SceneImageModal.#Class.SectionHeading;
    stepOneHeading.textContent = SceneImageModal.#Copy.StepOneHeading;
    stepOneSection.append(stepOneHeading);

    const focusInput = this.#documentRef.createElement(SceneImageModal.#Tag.Textarea);
    focusInput.id = SceneImageModal.#Id.FocusInput;
    focusInput.className = SceneImageModal.#Class.FieldControl;
    focusInput.rows = SceneImageModal.#Numbers.FocusRows;
    focusInput.maxLength = SceneImageModal.MaxUserFocusChars;
    focusInput.placeholder = SceneImageModal.#Copy.FocusPlaceholder;
    focusInput.value = state.userFocus;
    focusInput.disabled = isBusy;
    focusInput.addEventListener(SceneImageModal.#Event.Input, () => {
      state.userFocus = focusInput.value;
    });

    const promptModelSelect = this.#documentRef.createElement(SceneImageModal.#Tag.Select);
    promptModelSelect.id = SceneImageModal.#Id.PromptModelSelect;
    promptModelSelect.className = SceneImageModal.#Class.FieldControl;
    promptModelSelect.disabled = isBusy;
    const defaultMuseLabel = state.defaultMuseModel.length > SceneImageModal.#Numbers.Zero
      ? `${SceneImageModal.#Copy.PromptModelDefaultPrefix}${state.defaultMuseModel}${SceneImageModal.#Copy.PromptModelDefaultSuffix}`
      : SceneImageModal.#Copy.PromptModelDefaultFallback;
    ModelCatalogView.populateSelect({
      documentRef: this.#documentRef,
      selectElement: promptModelSelect,
      catalog: state.catalog,
      currentValue: state.promptModel,
      filterQuery: SceneImageModal.#Copy.Empty,
      emptyOptionText: defaultMuseLabel,
      hiddenOptionText: SceneImageModal.#Copy.PromptModelHiddenOption,
      excludeImageOnly: true,
      imageCapableOnly: false,
    });
    if (
      state.promptModel.length > SceneImageModal.#Numbers.Zero &&
      promptModelSelect.value !== state.promptModel
    ) {
      const savedPromptOpt = this.#documentRef.createElement(SceneImageModal.#Tag.Option);
      savedPromptOpt.value = state.promptModel;
      savedPromptOpt.textContent = state.promptModel;
      promptModelSelect.append(savedPromptOpt);
      promptModelSelect.value = state.promptModel;
    }
    promptModelSelect.addEventListener(SceneImageModal.#Event.Change, () => {
      state.promptModel = promptModelSelect.value;
    });

    const draftBtn = this.#buildButton(SceneImageModal.#Copy.DraftPrompt, {
      id: SceneImageModal.#Id.DraftBtn,
      variant: SceneImageModal.#Variant.Secondary,
      compact: true,
      busy: isDrafting,
      busyLabel: SceneImageModal.#Copy.DraftingPrompt,
      disabled: isBusy,
      onClick: async () => {
        if (isBusy) {
          return;
        }
        if (state.activeAbortController !== null) {
          state.activeAbortController.abort();
        }
        const controller = new AbortController();
        state.activeAbortController = controller;
        state.busyAction = SceneImageModal.#Busy.Drafting;
        state.errorMessage = SceneImageModal.#Copy.Empty;
        this.#setStatusMessage(state, SceneImageModal.#Copy.Empty);
        this.#render({ returnFocusId: SceneImageModal.#Id.DraftBtn });

        try {
          const trimmedPromptOverride = state.promptModel.trim();
          const draftPayload = {
            userFocus: state.userFocus.trim(),
            safeFraming: state.safeFraming,
            stylePreset: state.stylePreset,
            customStyle: state.customStyle.trim(),
            aspectRatio: state.aspectRatio,
            promptModelOverride: trimmedPromptOverride.length > SceneImageModal.#Numbers.Zero
              ? trimmedPromptOverride
              : null,
          };
          const draftResult = await this.#api.draftSceneImagePrompt(
            state.campaign.id,
            draftPayload,
            { signal: controller.signal },
          );
          if (this.#state !== state || state.sessionSeq !== this.#sessionSeq || controller.signal.aborted) {
            return;
          }
          state.activeAbortController = null;
          state.busyAction = null;
          state.promptText = typeof draftResult?.scenePrompt === SceneImageModal.#Type.String
            ? draftResult.scenePrompt
            : SceneImageModal.#Copy.Empty;
          state.lastDraftedPromptModel = typeof draftResult?.promptModel === SceneImageModal.#Type.String
            ? draftResult.promptModel.trim()
            : (trimmedPromptOverride || state.defaultMuseModel);
          if (state.invalidField === SceneImageModal.#InvalidField.Prompt && state.promptText.trim().length > SceneImageModal.#Numbers.Zero) {
            state.invalidField = null;
          }

          if (Array.isArray(draftResult?.availableReferences)) {
            const mergedById = new Map(state.availableReferences.map((entry) => [entry.id, entry]));
            for (const serverRef of draftResult.availableReferences) {
              if (
                serverRef !== null &&
                typeof serverRef === SceneImageModal.#Type.Object &&
                typeof serverRef.id === SceneImageModal.#Type.String &&
                !mergedById.has(serverRef.id)
              ) {
                mergedById.set(serverRef.id, {
                  id: serverRef.id,
                  name: typeof serverRef.name === SceneImageModal.#Type.String ? serverRef.name : serverRef.id,
                  avatarUpdatedAt: typeof serverRef.avatarUpdatedAt === SceneImageModal.#Type.String
                    ? serverRef.avatarUpdatedAt
                    : null,
                });
              }
            }
            const campaignPlayerId = typeof state.campaign.playerCharacterId === SceneImageModal.#Type.String
              ? state.campaign.playerCharacterId
              : null;
            state.availableReferences = SceneImageModal.#sortAvailableReferences(
              [...mergedById.values()],
              state.characters,
              campaignPlayerId,
            );
          }

          if (
            !state.isReplaceMode &&
            draftResult?.previousSceneImage !== undefined &&
            draftResult.previousSceneImage !== null &&
            typeof draftResult.previousSceneImage === SceneImageModal.#Type.Object &&
            typeof draftResult.previousSceneImage.id === SceneImageModal.#Type.String
          ) {
            state.previousSceneImage = draftResult.previousSceneImage;
          }

          const draftCastCap = SceneImageModal.#computeCastReferenceCap({
            catalog: state.catalog,
            modelId: state.selectedImageModel,
            usePreviousImage: Boolean(state.usePreviousImage && state.previousSceneImage !== null),
          });
          const modelCapability = SceneImageModal.#resolveImageModelCapability(
            state.catalog,
            state.selectedImageModel,
          );
          if (
            modelCapability === SceneImageModal.#Capability.Supported &&
            Array.isArray(draftResult?.suggestedReferenceCharacterIds)
          ) {
            const validRefIds = new Set(state.availableReferences.map((entry) => entry.id));
            const nextSelected = new Set();
            for (const suggestedId of draftResult.suggestedReferenceCharacterIds) {
              if (
                typeof suggestedId === SceneImageModal.#Type.String &&
                validRefIds.has(suggestedId) &&
                nextSelected.size < draftCastCap
              ) {
                nextSelected.add(suggestedId);
              }
            }
            state.selectedRefIds = nextSelected;
            state.droppedRefNotice = SceneImageModal.#Copy.Empty;
          }

          this.#setStatusMessage(state, SceneImageModal.#Copy.DraftLoaded);
          this.#render({ returnFocusId: SceneImageModal.#Id.PromptInput, revealAlert: true });
        } catch (draftError) {
          if (this.#state !== state || state.sessionSeq !== this.#sessionSeq || controller.signal.aborted) {
            return;
          }
          state.activeAbortController = null;
          state.busyAction = null;
          if (draftError instanceof Error && draftError.name === SceneImageModal.#Copy.AbortErrorName) {
            return;
          }
          state.errorMessage = ErrorText.of(draftError);
          this.#render({ returnFocusId: SceneImageModal.#Id.DraftBtn, revealAlert: true });
        }
      },
    });

    const draftControlRow = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    draftControlRow.className = SceneImageModal.#Class.ActionSplit;
    draftControlRow.append(draftBtn);

    const promptGroup = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    promptGroup.className = SceneImageModal.#Class.FieldGroup;
    const promptLabelRow = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    promptLabelRow.className = SceneImageModal.#Class.FieldLabelRow;
    const promptLabel = this.#documentRef.createElement(SceneImageModal.#Tag.Label);
    promptLabel.className = SceneImageModal.#Class.FieldLabel;
    promptLabel.setAttribute(SceneImageModal.#Attr.For, SceneImageModal.#Id.PromptInput);
    promptLabel.textContent = SceneImageModal.#Copy.PromptLabel;
    const promptStar = this.#documentRef.createElement(SceneImageModal.#Tag.Span);
    promptStar.className = SceneImageModal.#Class.RequiredMarker;
    promptStar.setAttribute(SceneImageModal.#Attr.AriaHidden, SceneImageModal.#Attr.True);
    promptStar.textContent = SceneImageModal.#Copy.RequiredStar;
    promptLabel.append(promptStar);

    const promptCounter = this.#documentRef.createElement(SceneImageModal.#Tag.Span);
    promptCounter.id = SceneImageModal.#Id.PromptCounter;
    promptCounter.className = SceneImageModal.#Class.Meta;
    promptCounter.textContent = `${state.promptText.length}${SceneImageModal.#Copy.SlashSep}${SceneImageModal.MaxPromptChars}`;
    promptLabelRow.append(promptLabel, promptCounter);

    const isPromptInvalid = state.invalidField === SceneImageModal.#InvalidField.Prompt;
    const promptInput = this.#documentRef.createElement(SceneImageModal.#Tag.Textarea);
    promptInput.id = SceneImageModal.#Id.PromptInput;
    promptInput.className = isPromptInvalid
      ? SceneImageModal.#Class.FieldControlInvalid
      : SceneImageModal.#Class.FieldControl;
    promptInput.rows = SceneImageModal.#Numbers.PromptRows;
    promptInput.maxLength = SceneImageModal.MaxPromptChars;
    promptInput.placeholder = SceneImageModal.#Copy.PromptPlaceholder;
    promptInput.value = state.promptText;
    promptInput.disabled = isBusy;
    if (isPromptInvalid) {
      promptInput.setAttribute(SceneImageModal.#Attr.AriaInvalid, SceneImageModal.#Attr.True);
    }
    promptInput.addEventListener(SceneImageModal.#Event.Input, () => {
      state.promptText = promptInput.value;
      promptCounter.textContent = `${promptInput.value.length}${SceneImageModal.#Copy.SlashSep}${SceneImageModal.MaxPromptChars}`;
      if (promptInput.value.trim().length > SceneImageModal.#Numbers.Zero) {
        this.#clearInvalidField(state, SceneImageModal.#InvalidField.Prompt, promptInput);
      }
      syncStalePreviewNotice();
    });
    promptGroup.append(promptLabelRow, promptInput);

    const lockedStyleBox = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    lockedStyleBox.className = SceneImageModal.#Class.LockedStyleBox;
    const lockedStyleLabel = this.#documentRef.createElement(SceneImageModal.#Tag.Span);
    lockedStyleLabel.className = SceneImageModal.#Class.FieldLabel;
    lockedStyleLabel.textContent = SceneImageModal.#Copy.LockedStyleLabel;
    const lockedStyleText = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
    lockedStyleText.id = SceneImageModal.#Id.LockedStylePreview;
    lockedStyleText.className = SceneImageModal.#Class.Meta;
    lockedStyleText.textContent = VisualStylePresets.resolveSceneStyleSuffix({
      stylePreset: state.stylePreset,
      customStyle: state.customStyle,
    });
    lockedStyleBox.append(lockedStyleLabel, lockedStyleText);

    stepOneSection.append(
      this.#buildFieldGroup(SceneImageModal.#Copy.FocusLabel, focusInput),
      this.#buildFieldGroup(SceneImageModal.#Copy.PromptModelLabel, promptModelSelect),
      draftControlRow,
      promptGroup,
      lockedStyleBox,
    );
    controlsCol.append(stepOneSection);

    const consistencySection = this.#documentRef.createElement(SceneImageModal.#Tag.Section);
    consistencySection.className = SceneImageModal.#Class.Section;
    const consistencyHeading = this.#documentRef.createElement(SceneImageModal.#Tag.HeadingThree);
    consistencyHeading.className = SceneImageModal.#Class.SectionHeading;
    consistencyHeading.textContent = SceneImageModal.#Copy.ConsistencyHeading;
    consistencySection.append(consistencyHeading);

    const styleGrid = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    styleGrid.className = SceneImageModal.#Class.GridTwo;

    const stylePresetSelect = this.#documentRef.createElement(SceneImageModal.#Tag.Select);
    stylePresetSelect.id = SceneImageModal.#Id.StylePresetSelect;
    stylePresetSelect.className = SceneImageModal.#Class.FieldControl;
    stylePresetSelect.disabled = isBusy;
    for (const preset of VisualStylePresets.Presets) {
      const optEl = this.#documentRef.createElement(SceneImageModal.#Tag.Option);
      optEl.value = preset.id;
      optEl.textContent = preset.label;
      stylePresetSelect.append(optEl);
    }
    stylePresetSelect.value = state.stylePreset;
    stylePresetSelect.addEventListener(SceneImageModal.#Event.Change, () => {
      state.stylePreset = stylePresetSelect.value;
      lockedStyleText.textContent = VisualStylePresets.resolveSceneStyleSuffix({
        stylePreset: state.stylePreset,
        customStyle: state.customStyle,
      });
      syncStalePreviewNotice();
    });

    const aspectSelect = this.#documentRef.createElement(SceneImageModal.#Tag.Select);
    aspectSelect.id = SceneImageModal.#Id.AspectRatioSelect;
    aspectSelect.className = SceneImageModal.#Class.FieldControl;
    aspectSelect.disabled = isBusy;
    for (const ratio of VisualStylePresets.AspectRatios) {
      const ratioOpt = this.#documentRef.createElement(SceneImageModal.#Tag.Option);
      ratioOpt.value = ratio.value;
      ratioOpt.textContent = ratio.label;
      aspectSelect.append(ratioOpt);
    }
    aspectSelect.value = state.aspectRatio;
    aspectSelect.addEventListener(SceneImageModal.#Event.Change, () => {
      state.aspectRatio = aspectSelect.value;
      this.#render({ returnFocusId: SceneImageModal.#Id.AspectRatioSelect });
    });

    styleGrid.append(
      this.#buildFieldGroup(SceneImageModal.#Copy.StylePresetLabel, stylePresetSelect),
      this.#buildFieldGroup(SceneImageModal.#Copy.AspectRatioLabel, aspectSelect),
    );

    const customStyleInput = this.#documentRef.createElement(SceneImageModal.#Tag.Input);
    customStyleInput.id = SceneImageModal.#Id.CustomStyleInput;
    customStyleInput.type = SceneImageModal.#Type.Text;
    customStyleInput.className = SceneImageModal.#Class.FieldControl;
    customStyleInput.maxLength = SceneImageModal.MaxCustomStyleChars;
    customStyleInput.placeholder = SceneImageModal.#Copy.CustomStylePlaceholder;
    customStyleInput.value = state.customStyle;
    customStyleInput.disabled = isBusy;
    customStyleInput.addEventListener(SceneImageModal.#Event.Input, () => {
      state.customStyle = customStyleInput.value;
      lockedStyleText.textContent = VisualStylePresets.resolveSceneStyleSuffix({
        stylePreset: state.stylePreset,
        customStyle: state.customStyle,
      });
      syncStalePreviewNotice();
    });

    const styleActionRow = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    styleActionRow.className = SceneImageModal.#Class.ActionSplit;
    const saveStyleBtn = this.#buildButton(SceneImageModal.#Copy.SaveStyle, {
      id: SceneImageModal.#Id.SaveStyleBtn,
      variant: SceneImageModal.#Variant.Secondary,
      compact: true,
      busy: state.busyAction === SceneImageModal.#Busy.SavingCampaignStyle,
      busyLabel: SceneImageModal.#Copy.SavingStyle,
      disabled: isBusy || this.#onSaveCampaignVisualStyle === null,
      onClick: async () => {
        if (isBusy || this.#onSaveCampaignVisualStyle === null) {
          return;
        }
        state.busyAction = SceneImageModal.#Busy.SavingCampaignStyle;
        state.errorMessage = SceneImageModal.#Copy.Empty;
        this.#setStatusMessage(state, SceneImageModal.#Copy.Empty);
        this.#render({ returnFocusId: SceneImageModal.#Id.SaveStyleBtn });
        try {
          const nextVisualStyle = {
            stylePreset: state.stylePreset,
            customStyle: state.customStyle.trim(),
            aspectRatio: state.aspectRatio,
          };
          const updatedCampaign = await this.#onSaveCampaignVisualStyle(state.campaign.id, nextVisualStyle);
          if (this.#state === state && state.sessionSeq === this.#sessionSeq) {
            if (updatedCampaign !== null && updatedCampaign !== undefined && typeof updatedCampaign === SceneImageModal.#Type.Object) {
              state.campaign = updatedCampaign;
            }
            state.busyAction = null;
            this.#setStatusMessage(state, SceneImageModal.#Copy.StyleSaved);
            this.#render({ returnFocusId: SceneImageModal.#Id.SaveStyleBtn, revealAlert: true });
          }
        } catch (saveStyleError) {
          if (this.#state === state && state.sessionSeq === this.#sessionSeq) {
            state.busyAction = null;
            state.errorMessage = ErrorText.of(saveStyleError);
            this.#render({ returnFocusId: SceneImageModal.#Id.SaveStyleBtn, revealAlert: true });
          }
        }
      },
    });
    styleActionRow.append(saveStyleBtn);

    consistencySection.append(
      styleGrid,
      this.#buildFieldGroup(SceneImageModal.#Copy.CustomStyleLabel, customStyleInput),
      styleActionRow,
    );

    const refsBlock = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    refsBlock.className = SceneImageModal.#Class.FieldGroup;
    const refsLabelRow = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    refsLabelRow.className = SceneImageModal.#Class.FieldLabelRow;
    const refsHeading = this.#documentRef.createElement(SceneImageModal.#Tag.Span);
    refsHeading.className = SceneImageModal.#Class.FieldLabel;
    refsHeading.textContent = SceneImageModal.#Copy.RefsHeading;
    const refsCountEl = this.#documentRef.createElement(SceneImageModal.#Tag.Span);
    refsCountEl.id = SceneImageModal.#Id.RefsCount;
    refsCountEl.className = SceneImageModal.#Class.Meta;
    refsLabelRow.append(refsHeading, refsCountEl);
    refsBlock.append(refsLabelRow);

    const refControlEntries = [];
    let softHintEl = null;
    let droppedNoticeEl = null;

    if (state.availableReferences.length === SceneImageModal.#Numbers.Zero) {
      const refsEmpty = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
      refsEmpty.className = SceneImageModal.#Class.Meta;
      refsEmpty.textContent = SceneImageModal.#Copy.RefsEmpty;
      refsBlock.append(refsEmpty);
    } else {
      const refGrid = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
      refGrid.className = SceneImageModal.#Class.RefGrid;

      for (const refEntry of state.availableReferences) {
        const refCard = this.#documentRef.createElement(SceneImageModal.#Tag.Label);
        const refCheckbox = this.#documentRef.createElement(SceneImageModal.#Tag.Input);
        refCheckbox.id = `${SceneImageModal.#Id.RefCheckboxPrefix}${refEntry.id}`;
        refCheckbox.type = SceneImageModal.#Type.Checkbox;
        refCheckbox.addEventListener(SceneImageModal.#Event.Change, () => {
          const liveCastCap = SceneImageModal.#computeCastReferenceCap({
            catalog: state.catalog,
            modelId: state.selectedImageModel,
            usePreviousImage: Boolean(state.usePreviousImage && state.previousSceneImage !== null),
          });
          if (refCheckbox.checked) {
            if (state.selectedRefIds.size < liveCastCap) {
              state.selectedRefIds.add(refEntry.id);
            }
          } else {
            state.selectedRefIds.delete(refEntry.id);
          }
          state.droppedRefNotice = SceneImageModal.#Copy.Empty;
          this.#render({ returnFocusId: refCheckbox.id });
        });

        const thumb = this.#documentRef.createElement(SceneImageModal.#Tag.Img);
        thumb.className = SceneImageModal.#Class.RefThumb;
        thumb.src = this.#api.characterAvatarUrl(state.campaign.id, refEntry.id, refEntry.avatarUpdatedAt);
        thumb.alt = refEntry.name;

        const refName = this.#documentRef.createElement(SceneImageModal.#Tag.Span);
        refName.className = SceneImageModal.#Class.RefName;
        refName.textContent = refEntry.name;

        refCard.append(refCheckbox, thumb, refName);
        refGrid.append(refCard);
        refControlEntries.push({ id: refEntry.id, card: refCard, checkbox: refCheckbox });
      }

      droppedNoticeEl = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
      droppedNoticeEl.id = SceneImageModal.#Id.RefsDroppedNotice;
      droppedNoticeEl.className = SceneImageModal.#Class.CapabilityNotice;

      softHintEl = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
      softHintEl.id = SceneImageModal.#Id.RefsSoftHint;
      softHintEl.className = SceneImageModal.#Class.RefsSoftHint;
      softHintEl.textContent = SceneImageModal.#Copy.RefsSoftLikenessHint;

      refsBlock.append(refGrid, droppedNoticeEl, softHintEl);
    }

    /**
     * @returns {void}
     */
    const syncReferenceCapUi = () => {
      const liveCastCap = SceneImageModal.#computeCastReferenceCap({
        catalog: state.catalog,
        modelId: state.selectedImageModel,
        usePreviousImage: Boolean(state.usePreviousImage && state.previousSceneImage !== null),
      });
      refsCountEl.textContent = `${state.selectedRefIds.size}${SceneImageModal.#Copy.SlashSep}${liveCastCap}${SceneImageModal.#Copy.RefsSelectedSuffix}`;
      const atCap = state.selectedRefIds.size >= liveCastCap;
      const capTitleText = SceneImageModal.#Copy.refsAtCapTitle(liveCastCap);
      for (const controlEntry of refControlEntries) {
        const isChecked = state.selectedRefIds.has(controlEntry.id);
        const isDisabledByCap = !isChecked && atCap;
        const isDisabled = isBusy || isDisabledByCap;
        controlEntry.checkbox.checked = isChecked;
        controlEntry.checkbox.disabled = isDisabled;
        controlEntry.card.className = isChecked
          ? SceneImageModal.#Class.RefCardSelected
          : (isDisabled ? SceneImageModal.#Class.RefCardDisabled : SceneImageModal.#Class.RefCard);
        controlEntry.card.title = isDisabledByCap ? capTitleText : SceneImageModal.#Copy.Empty;
        controlEntry.checkbox.title = isDisabledByCap ? capTitleText : SceneImageModal.#Copy.Empty;
      }
      if (softHintEl !== null) {
        softHintEl.hidden = state.selectedRefIds.size <= SceneImageModal.SoftLikenessHintThreshold;
      }
      if (droppedNoticeEl !== null) {
        droppedNoticeEl.textContent = state.droppedRefNotice;
        droppedNoticeEl.hidden = state.droppedRefNotice.length === SceneImageModal.#Numbers.Zero;
      }
    };
    syncReferenceCapUi();

    consistencySection.append(refsBlock);

    if (state.previousSceneImage !== null) {
      const prevRow = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
      prevRow.className = SceneImageModal.#Class.PreviousShotRow;

      const prevThumb = this.#documentRef.createElement(SceneImageModal.#Tag.Img);
      prevThumb.className = SceneImageModal.#Class.PreviousShotThumb;
      prevThumb.src = this.#api.sceneImageFileUrl(
        state.campaign.id,
        state.previousSceneImage.id,
        state.previousSceneImage.updatedAt ?? null,
      );
      prevThumb.alt = SceneImageModal.#Copy.PreviousShotAlt;

      const prevLabel = this.#documentRef.createElement(SceneImageModal.#Tag.Label);
      prevLabel.className = SceneImageModal.#Class.CheckboxRow;
      const prevCheckbox = this.#documentRef.createElement(SceneImageModal.#Tag.Input);
      prevCheckbox.id = SceneImageModal.#Id.UsePreviousCheckbox;
      prevCheckbox.type = SceneImageModal.#Type.Checkbox;
      prevCheckbox.checked = state.usePreviousImage;
      prevCheckbox.disabled = isBusy;
      prevCheckbox.addEventListener(SceneImageModal.#Event.Change, () => {
        state.usePreviousImage = prevCheckbox.checked;
        if (!state.usePreviousImage) {
          state.droppedRefNotice = SceneImageModal.#Copy.Empty;
        }
        this.#enforceReferenceCap(state);
        this.#render({ returnFocusId: SceneImageModal.#Id.UsePreviousCheckbox });
      });
      const prevSpan = this.#documentRef.createElement(SceneImageModal.#Tag.Span);
      prevSpan.textContent = SceneImageModal.#Copy.UsePreviousLabel;
      prevLabel.append(prevCheckbox, prevSpan);

      prevRow.append(prevThumb, prevLabel);
      consistencySection.append(prevRow);
    }

    const imageModelFilter = this.#documentRef.createElement(SceneImageModal.#Tag.Input);
    imageModelFilter.id = SceneImageModal.#Id.ImageModelFilter;
    imageModelFilter.type = SceneImageModal.#Type.Search;
    imageModelFilter.className = SceneImageModal.#Class.FieldControl;
    imageModelFilter.placeholder = SceneImageModal.#Copy.ImageModelFilterPlaceholder;
    imageModelFilter.value = state.imageModelFilter;
    imageModelFilter.disabled = isBusy;

    const imageModelSelect = this.#documentRef.createElement(SceneImageModal.#Tag.Select);
    imageModelSelect.id = SceneImageModal.#Id.ImageModelSelect;
    imageModelSelect.className = SceneImageModal.#Class.FieldControl;
    imageModelSelect.disabled = isBusy;
    ModelCatalogView.populateSelect({
      documentRef: this.#documentRef,
      selectElement: imageModelSelect,
      catalog: state.catalog,
      currentValue: state.selectedImageModel,
      filterQuery: state.imageModelFilter,
      emptyOptionText: SceneImageModal.#Copy.ImageModelEmptyOption,
      hiddenOptionText: SceneImageModal.#Copy.ImageModelHiddenOption,
      imageCapableOnly: true,
      preferImageInput: true,
      includeInputRefBadge: true,
    });

    const isModelInvalid = state.invalidField === SceneImageModal.#InvalidField.ImageModel;
    const imageModelInput = this.#documentRef.createElement(SceneImageModal.#Tag.Input);
    imageModelInput.id = SceneImageModal.#Id.ImageModelInput;
    imageModelInput.type = SceneImageModal.#Type.Text;
    imageModelInput.className = isModelInvalid
      ? SceneImageModal.#Class.FieldControlInvalid
      : SceneImageModal.#Class.FieldControl;
    imageModelInput.placeholder = SceneImageModal.#Copy.ImageModelInputPlaceholder;
    imageModelInput.value = state.selectedImageModel;
    imageModelInput.disabled = isBusy;
    if (isModelInvalid) {
      imageModelInput.setAttribute(SceneImageModal.#Attr.AriaInvalid, SceneImageModal.#Attr.True);
    }

    const capabilityNotice = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
    capabilityNotice.id = SceneImageModal.#Id.ModelCapabilityNotice;
    capabilityNotice.className = SceneImageModal.#Class.CapabilityNotice;

    /**
     * @returns {void}
     */
    const syncCapabilityNotice = () => {
      const capability = SceneImageModal.#resolveImageModelCapability(
        state.catalog,
        state.selectedImageModel,
      );
      if (capability === SceneImageModal.#Capability.TextOnly) {
        capabilityNotice.textContent = SceneImageModal.#Copy.TextOnlyNotice;
        capabilityNotice.hidden = false;
      } else if (
        capability === SceneImageModal.#Capability.Unknown &&
        state.catalog !== null
      ) {
        capabilityNotice.textContent = SceneImageModal.#Copy.UnknownCapabilityNotice;
        capabilityNotice.hidden = false;
      } else {
        capabilityNotice.textContent = SceneImageModal.#Copy.Empty;
        capabilityNotice.hidden = true;
      }
    };
    syncCapabilityNotice();

    const providerOptionsNotice = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
    providerOptionsNotice.id = SceneImageModal.#Id.ProviderOptionsNotice;
    providerOptionsNotice.className = SceneImageModal.#Class.CapabilityNotice;

    /**
     * @returns {void}
     */
    const syncProviderOptionsNotice = () => {
      const noticeText = ImageProviderOptionView.formatSentNotice({
        catalog: state.catalog,
        modelId: state.selectedImageModel,
        settings: state.settings,
      });
      providerOptionsNotice.textContent = noticeText;
      providerOptionsNotice.hidden = noticeText.length === SceneImageModal.#Numbers.Zero;
    };
    syncProviderOptionsNotice();

    imageModelFilter.addEventListener(SceneImageModal.#Event.Input, () => {
      state.imageModelFilter = imageModelFilter.value;
      ModelCatalogView.populateSelect({
        documentRef: this.#documentRef,
        selectElement: imageModelSelect,
        catalog: state.catalog,
        currentValue: state.selectedImageModel,
        filterQuery: state.imageModelFilter,
        emptyOptionText: SceneImageModal.#Copy.ImageModelEmptyOption,
        hiddenOptionText: SceneImageModal.#Copy.ImageModelHiddenOption,
        imageCapableOnly: true,
        preferImageInput: true,
        includeInputRefBadge: true,
      });
    });

    imageModelSelect.addEventListener(SceneImageModal.#Event.Change, () => {
      state.selectedImageModel = imageModelSelect.value;
      if (imageModelSelect.value.trim().length > SceneImageModal.#Numbers.Zero) {
        this.#clearInvalidField(state, SceneImageModal.#InvalidField.ImageModel, imageModelInput);
      }
      this.#enforceReferenceCap(state);
      this.#render({ returnFocusId: SceneImageModal.#Id.ImageModelSelect });
    });

    imageModelInput.addEventListener(SceneImageModal.#Event.Input, () => {
      state.selectedImageModel = imageModelInput.value;
      if (imageModelInput.value.trim().length > SceneImageModal.#Numbers.Zero) {
        this.#clearInvalidField(state, SceneImageModal.#InvalidField.ImageModel, imageModelInput);
      }
      this.#enforceReferenceCap(state);
      ModelCatalogView.populateSelect({
        documentRef: this.#documentRef,
        selectElement: imageModelSelect,
        catalog: state.catalog,
        currentValue: state.selectedImageModel,
        filterQuery: state.imageModelFilter,
        emptyOptionText: SceneImageModal.#Copy.ImageModelEmptyOption,
        hiddenOptionText: SceneImageModal.#Copy.ImageModelHiddenOption,
        imageCapableOnly: true,
        preferImageInput: true,
        includeInputRefBadge: true,
      });
      syncCapabilityNotice();
      syncProviderOptionsNotice();
      syncReferenceCapUi();
      syncStalePreviewNotice();
    });

    const modelActions = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    modelActions.className = SceneImageModal.#Class.ActionSplit;

    const setDefaultModelBtn = this.#buildButton(SceneImageModal.#Copy.SetDefaultModel, {
      id: SceneImageModal.#Id.SetDefaultModelBtn,
      variant: SceneImageModal.#Variant.Secondary,
      compact: true,
      busy: state.busyAction === SceneImageModal.#Busy.SavingDefaultModel,
      busyLabel: SceneImageModal.#Copy.SavingDefaultModel,
      disabled: isBusy || this.#onSaveDefaultSceneImageModel === null,
      onClick: async () => {
        if (isBusy || this.#onSaveDefaultSceneImageModel === null) {
          return;
        }
        const trimmedModel = state.selectedImageModel.trim();
        if (trimmedModel.length === SceneImageModal.#Numbers.Zero) {
          state.invalidField = SceneImageModal.#InvalidField.ImageModel;
          state.errorMessage = SceneImageModal.#Copy.ErrorNoImageModel;
          this.#setStatusMessage(state, SceneImageModal.#Copy.Empty);
          this.#render({ forceFocusId: SceneImageModal.#Id.ImageModelInput, revealAlert: true });
          return;
        }
        state.invalidField = null;
        state.busyAction = SceneImageModal.#Busy.SavingDefaultModel;
        state.errorMessage = SceneImageModal.#Copy.Empty;
        this.#setStatusMessage(state, SceneImageModal.#Copy.Empty);
        this.#render({ returnFocusId: SceneImageModal.#Id.SetDefaultModelBtn });
        try {
          await this.#onSaveDefaultSceneImageModel(trimmedModel);
          if (this.#state === state && state.sessionSeq === this.#sessionSeq) {
            state.busyAction = null;
            this.#setStatusMessage(state, SceneImageModal.#Copy.DefaultModelSaved);
            this.#render({ returnFocusId: SceneImageModal.#Id.SetDefaultModelBtn, revealAlert: true });
          }
        } catch (saveDefaultError) {
          if (this.#state === state && state.sessionSeq === this.#sessionSeq) {
            state.busyAction = null;
            state.errorMessage = ErrorText.of(saveDefaultError);
            this.#render({ returnFocusId: SceneImageModal.#Id.SetDefaultModelBtn, revealAlert: true });
          }
        }
      },
    });
    modelActions.append(setDefaultModelBtn);

    if (this.#onRefreshModels !== null) {
      const refreshBtn = this.#buildButton(ModelCatalogView.RefreshLabel, {
        id: SceneImageModal.#Id.RefreshModelsBtn,
        variant: SceneImageModal.#Variant.Secondary,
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

    consistencySection.append(
      this.#buildFieldGroup(SceneImageModal.#Copy.ImageModelFilterLabel, imageModelFilter),
      this.#buildFieldGroup(SceneImageModal.#Copy.ImageModelSelectLabel, imageModelSelect),
      this.#buildFieldGroup(SceneImageModal.#Copy.ImageModelInputLabel, imageModelInput, { required: true }),
      capabilityNotice,
      providerOptionsNotice,
      modelActions,
    );

    const catalogStatusText = ModelCatalogView.statusText(state.catalog, state.catalogLoading);
    if (catalogStatusText.length > SceneImageModal.#Numbers.Zero) {
      const catalogStatusEl = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
      catalogStatusEl.className = SceneImageModal.#Class.Meta;
      catalogStatusEl.textContent = catalogStatusText;
      consistencySection.append(catalogStatusEl);
    }
    if (state.catalogError.length > SceneImageModal.#Numbers.Zero) {
      consistencySection.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: state.catalogError,
          className: SceneImageModal.#Class.AlertDanger,
          isAlertRole: true,
          onDismiss: () => {
            state.catalogError = SceneImageModal.#Copy.Empty;
            this.#render();
          },
        }),
      );
    }
    if (
      !state.dismissedNoImageModelsWarning &&
      state.catalog !== null &&
      !state.catalogLoading &&
      state.catalogError.length === SceneImageModal.#Numbers.Zero &&
      typeof state.catalog.fetchedAt === SceneImageModal.#Type.String &&
      state.catalog.fetchedAt.trim().length > SceneImageModal.#Numbers.Zero &&
      ModelCatalogView.matchingModels(state.catalog, SceneImageModal.#Copy.Empty, {
        imageCapableOnly: true,
      }).length === SceneImageModal.#Numbers.Zero
    ) {
      consistencySection.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: SceneImageModal.#Copy.WarningNoImageModels,
          className: SceneImageModal.#Class.AlertWarning,
          onDismiss: () => {
            state.dismissedNoImageModelsWarning = true;
            this.#render();
          },
        }),
      );
    }
    if (
      typeof state.catalog?.warning === SceneImageModal.#Type.String &&
      state.catalog.warning.length > SceneImageModal.#Numbers.Zero &&
      state.catalog.warning !== state.dismissedCatalogWarning
    ) {
      consistencySection.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: state.catalog.warning,
          className: SceneImageModal.#Class.AlertWarning,
          onDismiss: () => {
            state.dismissedCatalogWarning = state.catalog.warning;
            this.#render();
          },
        }),
      );
    }

    controlsCol.append(consistencySection);

    const previewCol = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    previewCol.className = SceneImageModal.#Class.PreviewCol;

    const previewHeading = this.#documentRef.createElement(SceneImageModal.#Tag.HeadingThree);
    previewHeading.className = SceneImageModal.#Class.SectionHeading;
    previewHeading.textContent = SceneImageModal.#Copy.PreviewHeading;
    previewCol.append(previewHeading);

    const previewAspectRatio = state.renderedImage !== null
      ? state.renderedImage.aspectRatio
      : (state.isReplaceMode &&
          state.existingImage !== null &&
          VisualStylePresets.isValidAspectRatio(state.existingImage.aspectRatio)
          ? state.existingImage.aspectRatio
          : state.aspectRatio);
    const ratioClass = SceneImageModal.#Class.RatioClasses[previewAspectRatio] ??
      SceneImageModal.#Class.RatioClasses[VisualStylePresets.DefaultAspectRatio];
    const previewFrame = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    previewFrame.id = SceneImageModal.#Id.PreviewFrame;
    previewFrame.className = `${isRendering ? SceneImageModal.#Class.PreviewFrameLoading : SceneImageModal.#Class.PreviewFrameBase}${SceneImageModal.#Copy.Space}${ratioClass}`;

    const previewMeta = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
    previewMeta.id = SceneImageModal.#Id.PreviewMeta;
    previewMeta.className = SceneImageModal.#Class.Meta;

    if (isRendering) {
      const renderingLabel = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
      renderingLabel.className = SceneImageModal.#Class.PreviewPlaceholder;
      renderingLabel.textContent = SceneImageModal.#Copy.PreviewRendering;
      previewFrame.append(renderingLabel);
    } else if (state.renderedImage !== null) {
      const previewImg = this.#documentRef.createElement(SceneImageModal.#Tag.Img);
      previewImg.id = SceneImageModal.#Id.PreviewImg;
      previewImg.className = SceneImageModal.#Class.PreviewImg;
      previewImg.src = state.renderedImage.previewDataUri;
      previewImg.alt = SceneImageModal.#Copy.PreviewAlt;
      previewFrame.append(previewImg);

      const kbSize = Math.max(
        SceneImageModal.#Numbers.One,
        Math.round(state.renderedImage.byteLength / SceneImageModal.#Numbers.Kilobyte),
      );
      const formatLabel = state.renderedImage.mimeType === SceneImageModal.#Copy.WebpMime
        ? SceneImageModal.#Copy.WebpLabel
        : SceneImageModal.#Copy.JpegLabel;
      previewMeta.textContent = `${state.renderedImage.width}${SceneImageModal.#Copy.TimesSep}${state.renderedImage.height}${SceneImageModal.#Copy.DotSep}${kbSize}${SceneImageModal.#Copy.KbSuffix}${SceneImageModal.#Copy.DotSep}${formatLabel}`;
    } else if (state.isReplaceMode && state.existingImage !== null) {
      const existingImg = this.#documentRef.createElement(SceneImageModal.#Tag.Img);
      existingImg.id = SceneImageModal.#Id.PreviewImg;
      existingImg.className = SceneImageModal.#Class.PreviewImg;
      existingImg.src = this.#api.sceneImageFileUrl(
        state.campaign.id,
        state.existingImage.id,
        state.existingImage.updatedAt ?? null,
      );
      existingImg.alt = SceneImageModal.#Copy.ExistingPreviewAlt;
      previewFrame.append(existingImg);
      previewMeta.textContent = SceneImageModal.#Copy.PreviewExistingNote;
    } else {
      const placeholder = this.#documentRef.createElement(SceneImageModal.#Tag.Paragraph);
      placeholder.className = SceneImageModal.#Class.PreviewPlaceholder;
      placeholder.textContent = SceneImageModal.#Copy.PreviewPlaceholder;
      previewFrame.append(placeholder);
    }

    syncStalePreviewNotice();
    previewCol.append(previewFrame, previewMeta, staleNotice);
    layout.append(controlsCol, previewCol);
    body.append(layout);

    const footer = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    footer.className = SceneImageModal.#Class.Footer;

    const footerActions = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    footerActions.className = SceneImageModal.#Class.FooterActions;

    const cancelBtn = this.#buildButton(SceneImageModal.#Copy.Cancel, {
      id: SceneImageModal.#Id.CancelBtn,
      variant: SceneImageModal.#Variant.Secondary,
      disabled: isSaving,
      onClick: () => {
        if (!isSaving) {
          this.close();
        }
      },
    });

    const renderBtn = this.#buildButton(SceneImageModal.#Copy.RenderBtn, {
      id: SceneImageModal.#Id.RenderBtn,
      variant: SceneImageModal.#Variant.Secondary,
      busy: isRendering,
      busyLabel: SceneImageModal.#Copy.RenderingBtn,
      disabled: isBusy,
      onClick: async () => {
        if (isBusy) {
          return;
        }
        const trimmedPrompt = state.promptText.trim();
        const trimmedModel = state.selectedImageModel.trim();
        if (trimmedPrompt.length === SceneImageModal.#Numbers.Zero) {
          state.invalidField = SceneImageModal.#InvalidField.Prompt;
          state.errorMessage = SceneImageModal.#Copy.ErrorNoPrompt;
          this.#setStatusMessage(state, SceneImageModal.#Copy.Empty);
          this.#render({ forceFocusId: SceneImageModal.#Id.PromptInput, revealAlert: true });
          return;
        }
        if (trimmedModel.length === SceneImageModal.#Numbers.Zero) {
          state.invalidField = SceneImageModal.#InvalidField.ImageModel;
          state.errorMessage = SceneImageModal.#Copy.ErrorNoImageModel;
          this.#setStatusMessage(state, SceneImageModal.#Copy.Empty);
          this.#render({ forceFocusId: SceneImageModal.#Id.ImageModelInput, revealAlert: true });
          return;
        }

        state.invalidField = null;
        if (state.activeAbortController !== null) {
          state.activeAbortController.abort();
        }
        const controller = new AbortController();
        state.activeAbortController = controller;
        state.busyAction = SceneImageModal.#Busy.Rendering;
        state.errorMessage = SceneImageModal.#Copy.Empty;
        this.#setStatusMessage(state, SceneImageModal.#Copy.Empty);
        this.#render({ returnFocusId: SceneImageModal.#Id.RenderBtn });

        try {
          const renderPayload = {
            prompt: trimmedPrompt,
            stylePreset: state.stylePreset,
            customStyle: state.customStyle.trim(),
            aspectRatio: state.aspectRatio,
            imageModel: trimmedModel,
            referenceCharacterIds: [...state.selectedRefIds],
            previousSceneImageId: state.usePreviousImage && state.previousSceneImage !== null
              ? state.previousSceneImage.id
              : null,
          };
          const renderResult = await this.#api.renderSceneImage(
            state.campaign.id,
            renderPayload,
            { signal: controller.signal },
          );
          if (this.#state !== state || state.sessionSeq !== this.#sessionSeq || controller.signal.aborted) {
            return;
          }

          const mimeType = typeof renderResult?.mimeType === SceneImageModal.#Type.String
            ? renderResult.mimeType.trim().toLowerCase()
            : SceneImageModal.#Copy.Empty;
          const dataBase64 = typeof renderResult?.dataBase64 === SceneImageModal.#Type.String
            ? renderResult.dataBase64.trim()
            : SceneImageModal.#Copy.Empty;
          if (
            !SceneImageModal.AllowedMimeTypes.includes(mimeType) ||
            dataBase64.length === SceneImageModal.#Numbers.Zero
          ) {
            state.activeAbortController = null;
            state.busyAction = null;
            state.errorMessage = SceneImageModal.#Copy.ErrorInvalidRender;
            this.#render({ returnFocusId: SceneImageModal.#Id.RenderBtn, revealAlert: true });
            return;
          }

          const compressed = await SceneImageModal.compressImage({
            documentRef: this.#documentRef,
            windowRef: this.#windowRef,
            mimeType,
            dataBase64,
          });
          if (this.#state !== state || state.sessionSeq !== this.#sessionSeq || controller.signal.aborted) {
            return;
          }

          state.activeAbortController = null;
          state.busyAction = null;
          const resolvedPromptModel = state.lastDraftedPromptModel.length > SceneImageModal.#Numbers.Zero
            ? state.lastDraftedPromptModel
            : (state.promptModel.trim() || state.defaultMuseModel);
          state.renderedImage = {
            ...compressed,
            model: typeof renderResult.model === SceneImageModal.#Type.String && renderResult.model.trim().length > SceneImageModal.#Numbers.Zero
              ? renderResult.model.trim()
              : trimmedModel,
            requestedModel: trimmedModel,
            prompt: trimmedPrompt,
            userFocus: state.userFocus.trim(),
            stylePreset: state.stylePreset,
            customStyle: state.customStyle.trim(),
            aspectRatio: state.aspectRatio,
            safeFraming: state.safeFraming,
            promptModel: resolvedPromptModel,
            requestedReferenceCharacterIds: [...state.selectedRefIds],
            appliedReferenceCharacterIds: Array.isArray(renderResult.appliedReferenceCharacterIds)
              ? [...renderResult.appliedReferenceCharacterIds]
              : [],
            usedPreviousSceneImageId: typeof renderResult.usedPreviousSceneImageId === SceneImageModal.#Type.String
              ? renderResult.usedPreviousSceneImageId
              : null,
          };
          const readyMessage = renderResult.referencesSkippedReason === SceneImageModal.#Copy.ReferencesSkippedModelTextOnly
            ? SceneImageModal.#Copy.RenderedRefsSkipped
            : SceneImageModal.#Copy.RenderedReady;
          this.#setStatusMessage(state, readyMessage);
          this.#render({ returnFocusId: SceneImageModal.#Id.SaveBtn, revealAlert: true });
        } catch (renderError) {
          if (this.#state !== state || state.sessionSeq !== this.#sessionSeq || controller.signal.aborted) {
            return;
          }
          state.activeAbortController = null;
          state.busyAction = null;
          if (renderError instanceof Error && renderError.name === SceneImageModal.#Copy.AbortErrorName) {
            return;
          }
          const isRefusal = renderError?.statusCode === SceneImageModal.#Numbers.StatusUnprocessable ||
            renderError?.payload?.refused === true;
          state.errorMessage = isRefusal
            ? `${SceneImageModal.#Copy.RefusalPrefix}${ErrorText.of(renderError)}`
            : ErrorText.of(renderError);
          this.#render({ returnFocusId: SceneImageModal.#Id.PromptInput, revealAlert: true });
        }
      },
    });

    const saveBtn = this.#buildButton(
      state.isReplaceMode ? SceneImageModal.#Copy.SaveReplaceBtn : SceneImageModal.#Copy.SaveCreateBtn,
      {
        id: SceneImageModal.#Id.SaveBtn,
        variant: SceneImageModal.#Variant.Primary,
        busy: isSaving,
        busyLabel: state.isReplaceMode ? SceneImageModal.#Copy.SavingReplaceBtn : SceneImageModal.#Copy.SavingCreateBtn,
        disabled: isBusy || state.renderedImage === null,
        onClick: async () => {
          if (isBusy || state.renderedImage === null) {
            return;
          }
          const rendered = state.renderedImage;

          state.busyAction = SceneImageModal.#Busy.Saving;
          state.errorMessage = SceneImageModal.#Copy.Empty;
          this.#setStatusMessage(state, SceneImageModal.#Copy.Empty);
          this.#render({ returnFocusId: SceneImageModal.#Id.SaveBtn });

          try {
            const savePayload = {
              mimeType: rendered.mimeType,
              dataBase64: rendered.dataBase64,
              width: rendered.width,
              height: rendered.height,
              aspectRatio: rendered.aspectRatio,
              userFocus: rendered.userFocus,
              prompt: rendered.prompt,
              stylePreset: rendered.stylePreset,
              customStyle: rendered.customStyle,
              safeFraming: rendered.safeFraming,
              model: rendered.model,
              promptModel: rendered.promptModel,
              referenceCharacterIds: rendered.appliedReferenceCharacterIds,
              usedPreviousSceneImageId: rendered.usedPreviousSceneImageId,
            };

            const response = state.isReplaceMode
              ? await this.#api.updateSceneImage(state.campaign.id, state.existingImage.id, savePayload)
              : await this.#api.createSceneImage(state.campaign.id, savePayload);
            if (this.#state !== state || state.sessionSeq !== this.#sessionSeq) {
              return;
            }
            const savedMeta = response?.sceneImage ?? response;
            const replaceMode = state.isReplaceMode;
            this.close({ restoreFocus: !replaceMode });
            if (savedMeta !== null && savedMeta !== undefined && typeof savedMeta === SceneImageModal.#Type.Object) {
              if (replaceMode && this.#onReplaced !== null) {
                this.#onReplaced(savedMeta);
              } else if (!replaceMode && this.#onSaved !== null) {
                this.#onSaved(savedMeta);
              }
            }
          } catch (saveError) {
            if (this.#state === state && state.sessionSeq === this.#sessionSeq) {
              state.busyAction = null;
              state.errorMessage = ErrorText.of(saveError);
              this.#render({ returnFocusId: SceneImageModal.#Id.SaveBtn, revealAlert: true });
            }
          }
        },
      },
    );

    footerActions.append(cancelBtn, renderBtn, saveBtn);
    footer.append(footerActions);

    card.append(header, body, footer);
    backdrop.append(card);

    FocusKeeper.keep({
      documentRef: this.#documentRef,
      containerElement: this.#modalRoot,
      scrollSelector: SceneImageModal.#Class.ScrollSelector,
      returnFocusId,
      renderFn: () => {
        this.#modalRoot.replaceChildren(backdrop);
      },
    });

    if (revealAlert && topAlertEl !== null) {
      FocusKeeper.reveal(topAlertEl);
    }

    if (typeof forceFocusId === SceneImageModal.#Type.String && forceFocusId.length > SceneImageModal.#Numbers.Zero) {
      const forcedTarget = typeof this.#documentRef.getElementById === SceneImageModal.#Type.Function
        ? this.#documentRef.getElementById(forceFocusId)
        : this.#modalRoot.querySelector(`#${forceFocusId}`);
      if (forcedTarget !== null && typeof forcedTarget.focus === SceneImageModal.#Type.Function) {
        forcedTarget.focus();
      }
    } else if (
      focusClose &&
      returnFocusId.length === SceneImageModal.#Numbers.Zero &&
      typeof closeBtn.focus === SceneImageModal.#Type.Function
    ) {
      closeBtn.focus();
    }
  }

  /**
   * @param {string} labelText
   * @param {HTMLElement} controlEl
   * @param {{required?: boolean}} [options]
   * @returns {HTMLElement}
   */
  #buildFieldGroup(labelText, controlEl, { required = false } = {}) {
    const group = this.#documentRef.createElement(SceneImageModal.#Tag.Div);
    group.className = SceneImageModal.#Class.FieldGroup;
    const label = this.#documentRef.createElement(SceneImageModal.#Tag.Label);
    label.className = SceneImageModal.#Class.FieldLabel;
    if (typeof controlEl.id === SceneImageModal.#Type.String && controlEl.id.length > SceneImageModal.#Numbers.Zero) {
      label.setAttribute(SceneImageModal.#Attr.For, controlEl.id);
    }
    label.textContent = labelText;
    if (required) {
      const star = this.#documentRef.createElement(SceneImageModal.#Tag.Span);
      star.className = SceneImageModal.#Class.RequiredMarker;
      star.setAttribute(SceneImageModal.#Attr.AriaHidden, SceneImageModal.#Attr.True);
      star.textContent = SceneImageModal.#Copy.RequiredStar;
      label.append(star);
    }
    group.append(label, controlEl);
    return group;
  }

  /**
   * @param {string} label
   * @param {{id?: string, variant?: string, compact?: boolean, busy?: boolean, busyLabel?: string, disabled?: boolean, onClick?: (() => unknown) | null}} [options]
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    label,
    {
      id = SceneImageModal.#Copy.Empty,
      variant = SceneImageModal.#Variant.Secondary,
      compact = false,
      busy = false,
      busyLabel = SceneImageModal.#Copy.Empty,
      disabled = false,
      onClick = null,
    } = {},
  ) {
    const button = this.#documentRef.createElement(SceneImageModal.#Tag.Button);
    button.type = SceneImageModal.#Type.Button;
    if (id.length > SceneImageModal.#Numbers.Zero) {
      button.id = id;
    }
    const classes = [SceneImageModal.#Class.Btn];
    if (variant === SceneImageModal.#Variant.Primary) {
      classes.push(SceneImageModal.#Class.BtnPrimary);
    } else if (variant === SceneImageModal.#Variant.Ghost) {
      classes.push(SceneImageModal.#Class.BtnGhost);
    } else {
      classes.push(SceneImageModal.#Class.BtnSecondary);
    }
    if (compact) {
      classes.push(SceneImageModal.#Class.BtnCompact);
    }
    if (busy) {
      classes.push(SceneImageModal.#Class.BtnLoading);
    }
    button.className = classes.join(SceneImageModal.#Copy.Space);
    button.disabled = Boolean(disabled || busy);
    button.textContent = busy && busyLabel.length > SceneImageModal.#Numbers.Zero ? busyLabel : label;
    if (typeof onClick === SceneImageModal.#Type.Function) {
      button.addEventListener(SceneImageModal.#Event.Click, () => onClick());
    }
    return button;
  }
}
