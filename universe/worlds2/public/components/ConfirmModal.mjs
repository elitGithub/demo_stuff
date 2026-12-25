import { AlertBanner } from './AlertBanner.mjs';
import { ErrorText } from './ErrorText.mjs';
import { ModalLayer } from './ModalLayer.mjs';

export class ConfirmModal {
  static #Css = Object.freeze({
    Backdrop: 'modal-backdrop confirm-modal-backdrop',
    Card: 'modal-card confirm-modal-card',
    Header: 'modal-header',
    Title: 'modal-title',
    Body: 'modal-body',
    Copy: 'item-copy',
    Footer: 'modal-footer',
    FooterActions: 'modal-footer-actions',
    CloseButton: 'btn btn-ghost btn-compact',
    CancelButton: 'btn btn-secondary',
    ConfirmButton: 'btn is-danger',
    ConfirmButtonLoading: 'btn is-danger is-loading',
    AlertDanger: 'inline-alert is-danger',
  });
  static #Tag = Object.freeze({
    Div: 'div',
    Heading: 'h2',
    Paragraph: 'p',
    Button: 'button',
  });
  static #Attr = Object.freeze({
    Role: 'role',
    Dialog: 'dialog',
    AriaModal: 'aria-modal',
    AriaLabelledBy: 'aria-labelledby',
    TrueStr: 'true',
    TypeButton: 'button',
  });
  static #Ids = Object.freeze({
    Title: 'confirm-modal-title',
  });
  static #Event = Object.freeze({
    Click: 'click',
    KeyDown: 'keydown',
  });
  static #Key = Object.freeze({
    Escape: 'Escape',
  });
  static #Type = Object.freeze({
    Object: 'object',
    String: 'string',
    Function: 'function',
    Undefined: 'undefined',
  });
  static #Copy = Object.freeze({
    DefaultConfirm: 'Delete',
    DefaultBusy: 'Deleting...',
    Close: 'Close',
    Cancel: 'Cancel',
  });
  static #Errors = Object.freeze({
    OptionsInvalid: 'ConfirmModal options must be a plain object.',
    ModalRootRequired: 'modalRoot element is required.',
    OpenOptionsInvalid: 'ConfirmModal.open options must be a plain object.',
    TitleMessageRequired: 'ConfirmModal requires title and message strings.',
    OnConfirmRequired: 'ConfirmModal requires an onConfirm callback.',
  });
  static #EmptyText = '';
  static #Zero = 0;

  #modalRoot;
  #documentRef;
  #activeState = null;
  #keyHandler = null;
  #backdropElement = null;

  /**
   * @param {{modalRoot: HTMLElement, documentRef?: Document | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const types = ConfirmModal.#Type;
    if (options === null || typeof options !== types.Object || Array.isArray(options)) {
      throw new TypeError(ConfirmModal.#Errors.OptionsInvalid);
    }
    const { modalRoot, documentRef = null } = options;
    if (modalRoot === null || typeof modalRoot !== types.Object) {
      throw new TypeError(ConfirmModal.#Errors.ModalRootRequired);
    }
    this.#modalRoot = modalRoot;
    this.#documentRef = documentRef ?? (typeof document !== types.Undefined ? document : null);
  }

  /**
   * @returns {boolean}
   */
  isOpen() {
    return this.#activeState !== null;
  }

  /**
   * @param {{title: string, message: string, confirmLabel?: string, busyLabel?: string, onConfirm: () => Promise<void> | void}} [options]
   * @returns {void}
   * @throws {TypeError}
   */
  open(options = {}) {
    const types = ConfirmModal.#Type;
    if (options === null || typeof options !== types.Object || Array.isArray(options)) {
      throw new TypeError(ConfirmModal.#Errors.OpenOptionsInvalid);
    }
    const {
      title,
      message,
      confirmLabel = ConfirmModal.#Copy.DefaultConfirm,
      busyLabel = ConfirmModal.#Copy.DefaultBusy,
      onConfirm,
    } = options;
    if (typeof title !== types.String || typeof message !== types.String) {
      throw new TypeError(ConfirmModal.#Errors.TitleMessageRequired);
    }
    if (typeof onConfirm !== types.Function) {
      throw new TypeError(ConfirmModal.#Errors.OnConfirmRequired);
    }

    this.close();
    this.#activeState = {
      title,
      message,
      confirmLabel,
      busyLabel,
      onConfirm,
      busy: false,
      errorMessage: ConfirmModal.#EmptyText,
    };

    if (this.#documentRef !== null && typeof this.#documentRef.addEventListener === types.Function) {
      this.#keyHandler = (event) => {
        if (event.key === ConfirmModal.#Key.Escape && this.#activeState !== null && !this.#activeState.busy) {
          event.preventDefault();
          if (typeof event.stopImmediatePropagation === types.Function) {
            event.stopImmediatePropagation();
          }
          this.close();
        }
      };
      this.#documentRef.addEventListener(ConfirmModal.#Event.KeyDown, this.#keyHandler);
    }

    this.#render();
  }

  /**
   * @returns {void}
   */
  close() {
    if (
      this.#keyHandler !== null
      && this.#documentRef !== null
      && typeof this.#documentRef.removeEventListener === ConfirmModal.#Type.Function
    ) {
      this.#documentRef.removeEventListener(ConfirmModal.#Event.KeyDown, this.#keyHandler);
    }
    this.#keyHandler = null;
    this.#activeState = null;
    ModalLayer.unmount(this.#modalRoot, this.#backdropElement);
    this.#backdropElement = null;
  }

  /**
   * @returns {void}
   */
  #render() {
    if (this.#activeState === null || this.#documentRef === null) {
      return;
    }

    const css = ConfirmModal.#Css;
    const tag = ConfirmModal.#Tag;
    const attr = ConfirmModal.#Attr;
    const evt = ConfirmModal.#Event;
    const copy = ConfirmModal.#Copy;
    const state = this.#activeState;

    const backdrop = this.#documentRef.createElement(tag.Div);
    backdrop.className = css.Backdrop;
    ModalLayer.bindBackdropDismiss(backdrop, {
      shouldDismiss: () => !state.busy,
      onDismiss: () => {
        this.close();
      },
    });

    const card = this.#documentRef.createElement(tag.Div);
    card.className = css.Card;
    card.setAttribute(attr.Role, attr.Dialog);
    card.setAttribute(attr.AriaModal, attr.TrueStr);
    card.setAttribute(attr.AriaLabelledBy, ConfirmModal.#Ids.Title);

    const header = this.#documentRef.createElement(tag.Div);
    header.className = css.Header;

    const titleElement = this.#documentRef.createElement(tag.Heading);
    titleElement.id = ConfirmModal.#Ids.Title;
    titleElement.className = css.Title;
    titleElement.textContent = state.title;

    const closeButton = this.#documentRef.createElement(tag.Button);
    closeButton.type = attr.TypeButton;
    closeButton.className = css.CloseButton;
    closeButton.textContent = copy.Close;
    closeButton.disabled = state.busy;
    closeButton.addEventListener(evt.Click, () => {
      if (!state.busy) {
        this.close();
      }
    });

    header.append(titleElement, closeButton);

    const body = this.#documentRef.createElement(tag.Div);
    body.className = css.Body;

    const messageElement = this.#documentRef.createElement(tag.Paragraph);
    messageElement.className = css.Copy;
    messageElement.textContent = state.message;
    body.append(messageElement);

    if (state.errorMessage.length > ConfirmModal.#Zero) {
      body.append(
        AlertBanner.build({
          documentRef: this.#documentRef,
          message: state.errorMessage,
          className: css.AlertDanger,
          isAlertRole: true,
          onDismiss: () => {
            state.errorMessage = ConfirmModal.#EmptyText;
            this.#render();
          },
        }),
      );
    }

    const footer = this.#documentRef.createElement(tag.Div);
    footer.className = css.Footer;

    const cancelButton = this.#documentRef.createElement(tag.Button);
    cancelButton.type = attr.TypeButton;
    cancelButton.className = css.CancelButton;
    cancelButton.textContent = copy.Cancel;
    cancelButton.disabled = state.busy;
    cancelButton.addEventListener(evt.Click, () => {
      if (!state.busy) {
        this.close();
      }
    });

    const confirmButton = this.#documentRef.createElement(tag.Button);
    confirmButton.type = attr.TypeButton;
    confirmButton.className = state.busy ? css.ConfirmButtonLoading : css.ConfirmButton;
    confirmButton.textContent = state.busy ? state.busyLabel : state.confirmLabel;
    confirmButton.disabled = state.busy;
    confirmButton.addEventListener(evt.Click, async () => {
      if (state.busy) {
        return;
      }
      state.busy = true;
      state.errorMessage = ConfirmModal.#EmptyText;
      this.#render();
      try {
        await state.onConfirm();
        if (this.#activeState === state) {
          this.close();
        }
      } catch (confirmError) {
        if (this.#activeState === state) {
          state.busy = false;
          state.errorMessage = ErrorText.of(confirmError);
          this.#render();
        }
      }
    });

    const actions = this.#documentRef.createElement(tag.Div);
    actions.className = css.FooterActions;
    actions.append(cancelButton, confirmButton);
    footer.append(actions);

    card.append(header, body, footer);
    backdrop.append(card);
    this.#backdropElement = ModalLayer.mount(this.#modalRoot, this.#backdropElement, backdrop);

    if (!state.busy && typeof cancelButton.focus === ConfirmModal.#Type.Function) {
      cancelButton.focus();
    }
  }
}
