export class AlertBanner {
  static DefaultSuccessAutoDismissMs = 5000;

  static Css = Object.freeze({
    AlertBanner: 'alert-banner',
    InlineAlert: 'inline-alert',
    Dismissible: 'is-dismissible',
    Text: 'alert-message-text',
    DismissButton: 'alert-dismiss-btn',
    IsHidden: 'is-hidden',
    IsWarning: 'is-warning',
    IsDanger: 'is-danger',
    IsSuccess: 'is-success',
  });

  static #Attr = Object.freeze({
    Role: 'role',
    AriaLabel: 'aria-label',
  });

  static #Role = Object.freeze({
    Alert: 'alert',
  });

  static #Tag = Object.freeze({
    Div: 'div',
    Span: 'span',
    Button: 'button',
  });

  static #Event = Object.freeze({
    Click: 'click',
  });

  static #Copy = Object.freeze({
    DismissLabel: 'Dismiss',
  });

  static #Type = Object.freeze({
    Button: 'button',
    Function: 'function',
    Number: 'number',
    String: 'string',
  });

  static #Zero = 0;
  static #EmptyText = '';
  static #Space = ' ';

  /**
   * @param {{documentRef: Document, message: string, className: string, isAlertRole?: boolean, onDismiss?: (() => void) | null, dismissLabel?: string}} options
   * @returns {HTMLElement}
   */
  static build({
    documentRef,
    message,
    className,
    isAlertRole = false,
    onDismiss = null,
    dismissLabel = AlertBanner.#Copy.DismissLabel,
  }) {
    const alertEl = documentRef.createElement(AlertBanner.#Tag.Div);
    const hasDismiss = typeof onDismiss === AlertBanner.#Type.Function;
    const classes = [];
    if (typeof className === AlertBanner.#Type.String && className.trim().length > AlertBanner.#Zero) {
      classes.push(className.trim());
    }
    if (hasDismiss) {
      classes.push(AlertBanner.Css.Dismissible);
    }
    alertEl.className = classes.join(AlertBanner.#Space);
    if (isAlertRole === true) {
      alertEl.setAttribute(AlertBanner.#Attr.Role, AlertBanner.#Role.Alert);
    }
    alertEl.append(...AlertBanner.#buildChildren(documentRef, message, onDismiss, dismissLabel));
    return alertEl;
  }

  /**
   * @param {{documentRef: Document, container: HTMLElement | null | undefined, message: string | null | undefined, baseClassName: string, levelClass?: string, isAlertRole?: boolean, onDismiss?: (() => void) | null, dismissLabel?: string}} options
   * @returns {void}
   */
  static populate({
    documentRef,
    container,
    message,
    baseClassName,
    levelClass = AlertBanner.#EmptyText,
    isAlertRole = false,
    onDismiss = null,
    dismissLabel = AlertBanner.#Copy.DismissLabel,
  }) {
    if (container === null || container === undefined) {
      return;
    }
    if (typeof message !== AlertBanner.#Type.String || message.trim().length === AlertBanner.#Zero) {
      container.replaceChildren();
      container.className = `${baseClassName}${AlertBanner.#Space}${AlertBanner.Css.IsHidden}`;
      container.removeAttribute(AlertBanner.#Attr.Role);
      return;
    }
    const hasDismiss = typeof onDismiss === AlertBanner.#Type.Function;
    const classes = [baseClassName];
    if (typeof levelClass === AlertBanner.#Type.String && levelClass.trim().length > AlertBanner.#Zero) {
      classes.push(levelClass.trim());
    }
    if (hasDismiss) {
      classes.push(AlertBanner.Css.Dismissible);
    }
    container.className = classes.join(AlertBanner.#Space);
    if (isAlertRole === true) {
      container.setAttribute(AlertBanner.#Attr.Role, AlertBanner.#Role.Alert);
    } else {
      container.removeAttribute(AlertBanner.#Attr.Role);
    }
    container.replaceChildren(...AlertBanner.#buildChildren(documentRef, message, onDismiss, dismissLabel));
  }

  /**
   * @param {() => void} callback
   * @param {number} [delayMs]
   * @returns {() => void}
   */
  static scheduleAutoDismiss(callback, delayMs = AlertBanner.DefaultSuccessAutoDismissMs) {
    if (typeof callback !== AlertBanner.#Type.Function) {
      return () => {};
    }
    const resolvedDelay = typeof delayMs === AlertBanner.#Type.Number &&
      Number.isFinite(delayMs) &&
      delayMs >= AlertBanner.#Zero
      ? delayMs
      : AlertBanner.DefaultSuccessAutoDismissMs;
    let cancelled = false;
    let timer = setTimeout(() => {
      if (cancelled) {
        return;
      }
      timer = null;
      callback();
    }, resolvedDelay);
    if (typeof timer?.unref === AlertBanner.#Type.Function) {
      timer.unref();
    }
    return () => {
      if (cancelled) {
        return;
      }
      cancelled = true;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };
  }

  /**
   * @param {Document} documentRef
   * @param {string} message
   * @param {(() => void) | null} onDismiss
   * @param {string} dismissLabel
   * @returns {Array<HTMLElement>}
   */
  static #buildChildren(documentRef, message, onDismiss, dismissLabel) {
    const textSpan = documentRef.createElement(AlertBanner.#Tag.Span);
    textSpan.className = AlertBanner.Css.Text;
    textSpan.textContent = message;
    const children = [textSpan];
    if (typeof onDismiss === AlertBanner.#Type.Function) {
      const dismissBtn = documentRef.createElement(AlertBanner.#Tag.Button);
      dismissBtn.type = AlertBanner.#Type.Button;
      dismissBtn.className = AlertBanner.Css.DismissButton;
      dismissBtn.setAttribute(
        AlertBanner.#Attr.AriaLabel,
        typeof dismissLabel === AlertBanner.#Type.String && dismissLabel.trim().length > AlertBanner.#Zero
          ? dismissLabel
          : AlertBanner.#Copy.DismissLabel,
      );
      dismissBtn.textContent = AlertBanner.#EmptyText;
      dismissBtn.addEventListener(AlertBanner.#Event.Click, () => {
        onDismiss();
      });
      children.push(dismissBtn);
    }
    return children;
  }
}
