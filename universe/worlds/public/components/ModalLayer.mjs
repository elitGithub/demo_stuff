export class ModalLayer {
  static #Type = Object.freeze({
    Object: 'object',
    Function: 'function',
  });

  static #Event = Object.freeze({
    MouseDown: 'mousedown',
    Click: 'click',
  });

  static #AllowedDismissOptionKeys = Object.freeze([
    'shouldDismiss',
    'onDismiss',
  ]);

  static #Errors = Object.freeze({
    ModalRootInvalid: 'ModalLayer.mount requires a modalRoot element object.',
    NextBackdropInvalid: 'ModalLayer.mount requires a nextBackdrop element object.',
    PreviousBackdropInvalid: 'ModalLayer.mount requires previousBackdrop to be null or an element object.',
    BackdropInvalid: 'ModalLayer.bindBackdropDismiss requires a backdrop element object.',
    OptionsInvalid: 'ModalLayer.bindBackdropDismiss options must be a plain object.',
    UnknownOptionPrefix: 'Unknown ModalLayer.bindBackdropDismiss option key: ',
    OnDismissRequired: 'ModalLayer.bindBackdropDismiss requires an onDismiss function.',
    ShouldDismissInvalid: 'ModalLayer.bindBackdropDismiss shouldDismiss must be a function.',
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isNodeObject(value) {
    return value !== null && typeof value === ModalLayer.#Type.Object && !Array.isArray(value);
  }

  /**
   * @param {HTMLElement} modalRoot
   * @param {HTMLElement | null} previousBackdrop
   * @param {HTMLElement} nextBackdrop
   * @returns {HTMLElement}
   * @throws {TypeError}
   */
  static mount(modalRoot, previousBackdrop, nextBackdrop) {
    if (!ModalLayer.#isNodeObject(modalRoot)) {
      throw new TypeError(ModalLayer.#Errors.ModalRootInvalid);
    }
    if (!ModalLayer.#isNodeObject(nextBackdrop)) {
      throw new TypeError(ModalLayer.#Errors.NextBackdropInvalid);
    }
    if (previousBackdrop !== null && !ModalLayer.#isNodeObject(previousBackdrop)) {
      throw new TypeError(ModalLayer.#Errors.PreviousBackdropInvalid);
    }

    if (previousBackdrop !== null && previousBackdrop.parentNode === modalRoot) {
      if (typeof previousBackdrop.replaceWith === ModalLayer.#Type.Function) {
        previousBackdrop.replaceWith(nextBackdrop);
      } else {
        const nextChildren = Array.from(modalRoot.children).map((child) => (
          child === previousBackdrop ? nextBackdrop : child
        ));
        modalRoot.replaceChildren(...nextChildren);
      }
      return nextBackdrop;
    }

    modalRoot.append(nextBackdrop);
    return nextBackdrop;
  }

  /**
   * @param {HTMLElement | null} modalRoot
   * @param {HTMLElement | null} backdrop
   * @returns {void}
   */
  static unmount(modalRoot, backdrop) {
    if (modalRoot === null || backdrop === null || backdrop.parentNode !== modalRoot) {
      return;
    }
    if (typeof backdrop.remove === ModalLayer.#Type.Function) {
      backdrop.remove();
      return;
    }
    const remaining = Array.from(modalRoot.children).filter((child) => child !== backdrop);
    modalRoot.replaceChildren(...remaining);
  }

  /**
   * @param {HTMLElement} backdrop
   * @param {{shouldDismiss?: () => boolean, onDismiss: () => void}} options
   * @returns {void}
   * @throws {TypeError}
   */
  static bindBackdropDismiss(backdrop, options) {
    if (!ModalLayer.#isNodeObject(backdrop)) {
      throw new TypeError(ModalLayer.#Errors.BackdropInvalid);
    }
    if (!ModalLayer.#isNodeObject(options)) {
      throw new TypeError(ModalLayer.#Errors.OptionsInvalid);
    }
    const allowedSet = new Set(ModalLayer.#AllowedDismissOptionKeys);
    for (const key of Reflect.ownKeys(options)) {
      if (!allowedSet.has(key)) {
        throw new TypeError(`${ModalLayer.#Errors.UnknownOptionPrefix}${String(key)}`);
      }
    }
    const {
      shouldDismiss = () => true,
      onDismiss,
    } = options;
    if (typeof onDismiss !== ModalLayer.#Type.Function) {
      throw new TypeError(ModalLayer.#Errors.OnDismissRequired);
    }
    if (typeof shouldDismiss !== ModalLayer.#Type.Function) {
      throw new TypeError(ModalLayer.#Errors.ShouldDismissInvalid);
    }

    let pointerDownInside = false;
    backdrop.addEventListener(ModalLayer.#Event.MouseDown, (event) => {
      pointerDownInside = event.target !== backdrop;
    });
    backdrop.addEventListener(ModalLayer.#Event.Click, (event) => {
      if (event.target !== backdrop) {
        pointerDownInside = false;
        return;
      }
      if (pointerDownInside) {
        pointerDownInside = false;
        return;
      }
      pointerDownInside = false;
      if (shouldDismiss() === true) {
        onDismiss();
      }
    });
  }
}
