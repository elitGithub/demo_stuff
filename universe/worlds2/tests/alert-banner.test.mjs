import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AlertBanner } from '../public/components/AlertBanner.mjs';

const Suite = Object.freeze({
  Message: Object.freeze({
    Primary: 'Connection interrupted. Try again.',
    Secondary: 'Settings saved.',
    WhitespaceOnly: '   ',
    Empty: '',
  }),
  Css: Object.freeze({
    InlineDanger: 'inline-alert is-danger',
    InlineDangerDismissible: 'inline-alert is-danger is-dismissible',
    AlertBannerHidden: 'alert-banner is-hidden',
    AlertBannerWarningDismissible: 'alert-banner is-warning is-dismissible',
    AlertBannerDangerDismissible: 'alert-banner is-danger is-dismissible',
    AlertBannerInfo: 'alert-banner',
  }),
  Selector: Object.freeze({
    DismissBtn: '.alert-dismiss-btn',
    TextSpan: '.alert-message-text',
    ClassPrefix: '.',
  }),
  Tag: Object.freeze({
    Div: 'div',
  }),
  Attr: Object.freeze({
    Role: 'role',
    Alert: 'alert',
    AriaLabel: 'aria-label',
    DismissLabel: 'Dismiss',
    CustomDismissLabel: 'Close notice',
    ButtonType: 'button',
  }),
  Event: Object.freeze({
    Click: 'click',
  }),
  Count: Object.freeze({
    Zero: 0,
    One: 1,
  }),
  Delay: Object.freeze({
    ShortMs: 25,
    WaitAfterMs: 60,
    CancelDelayMs: 30,
  }),
});

/**
 * @returns {Document}
 */
function createMiniDocument() {
  const Tag = Object.freeze({
    Div: 'div',
    Span: 'span',
    Button: 'button',
  });
  const Attr = Object.freeze({
    Class: 'class',
  });
  const Space = ' ';
  const Empty = '';
  const Zero = 0;

  class MiniElement {
    #tagName;
    #attributes = new Map();
    #listeners = new Map();
    #children = [];
    #textContent = Empty;
    #className = Empty;

    /**
     * @param {string} tagName
     */
    constructor(tagName) {
      this.#tagName = String(tagName).toUpperCase();
      this.type = Empty;
    }

    /**
     * @returns {string}
     */
    get tagName() {
      return this.#tagName;
    }

    /**
     * @returns {string}
     */
    get className() {
      return this.#className;
    }

    /**
     * @param {string} nextClass
     */
    set className(nextClass) {
      this.#className = String(nextClass);
      this.#attributes.set(Attr.Class, this.#className);
    }

    /**
     * @returns {Array<MiniElement>}
     */
    get children() {
      return [...this.#children];
    }

    /**
     * @returns {string}
     */
    get textContent() {
      if (this.#children.length === Zero) {
        return this.#textContent;
      }
      return this.#children.map((child) => child.textContent).join(Empty);
    }

    /**
     * @param {string} nextText
     */
    set textContent(nextText) {
      this.#children = [];
      this.#textContent = nextText === null || nextText === undefined ? Empty : String(nextText);
    }

    /**
     * @param {string} attrName
     * @param {string} attrValue
     * @returns {void}
     */
    setAttribute(attrName, attrValue) {
      this.#attributes.set(attrName, String(attrValue));
    }

    /**
     * @param {string} attrName
     * @returns {void}
     */
    removeAttribute(attrName) {
      this.#attributes.delete(attrName);
    }

    /**
     * @param {string} attrName
     * @returns {string | null}
     */
    getAttribute(attrName) {
      return this.#attributes.get(attrName) ?? null;
    }

    /**
     * @param {...MiniElement} nodes
     * @returns {void}
     */
    append(...nodes) {
      for (const node of nodes) {
        this.#children.push(node);
      }
    }

    /**
     * @param {...MiniElement} nodes
     * @returns {void}
     */
    replaceChildren(...nodes) {
      this.#textContent = Empty;
      this.#children = [];
      this.append(...nodes);
    }

    /**
     * @param {string} eventType
     * @param {Function} handler
     * @returns {void}
     */
    addEventListener(eventType, handler) {
      const list = this.#listeners.get(eventType) ?? [];
      list.push(handler);
      this.#listeners.set(eventType, list);
    }

    /**
     * @param {string} eventType
     * @returns {void}
     */
    dispatchEvent(eventType) {
      const list = this.#listeners.get(eventType) ?? [];
      for (const handler of list) {
        handler({ target: this });
      }
    }

    /**
     * @param {string} selector
     * @returns {MiniElement | null}
     */
    querySelector(selector) {
      const classToken = selector.startsWith(Suite.Selector.ClassPrefix) ? selector.slice(Suite.Count.One) : null;
      for (const child of this.#children) {
        const tokens = child.className.split(Space).filter((token) => token.length > Zero);
        if (classToken !== null && tokens.includes(classToken)) {
          return child;
        }
        const nested = child.querySelector(selector);
        if (nested !== null) {
          return nested;
        }
      }
      return null;
    }
  }

  return /** @type {Document} */ ({
    /**
     * @param {string} tagName
     * @returns {MiniElement}
     */
    createElement(tagName) {
      const normalized = tagName === Tag.Span || tagName === Tag.Button ? tagName : Tag.Div;
      return new MiniElement(normalized);
    },
  });
}

/**
 * @param {number} delayMs
 * @returns {Promise<void>}
 */
function sleep(delayMs) {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

describe('AlertBanner helper', () => {
  it('builds a dismissible alert preserving verbatim textContent and firing onDismiss on click', () => {
    const documentRef = createMiniDocument();
    let dismissCount = Suite.Count.Zero;

    const alertEl = AlertBanner.build({
      documentRef,
      message: Suite.Message.Primary,
      className: Suite.Css.InlineDanger,
      isAlertRole: true,
      onDismiss: () => {
        dismissCount += Suite.Count.One;
      },
    });

    assert.equal(alertEl.className, Suite.Css.InlineDangerDismissible);
    assert.equal(alertEl.getAttribute(Suite.Attr.Role), Suite.Attr.Alert);
    assert.equal(alertEl.textContent, Suite.Message.Primary);

    const textSpan = alertEl.querySelector(Suite.Selector.TextSpan);
    assert.notEqual(textSpan, null);
    assert.equal(textSpan.textContent, Suite.Message.Primary);

    const dismissBtn = alertEl.querySelector(Suite.Selector.DismissBtn);
    assert.notEqual(dismissBtn, null);
    assert.equal(dismissBtn.type, Suite.Attr.ButtonType);
    assert.equal(dismissBtn.textContent, Suite.Message.Empty);
    assert.equal(dismissBtn.getAttribute(Suite.Attr.AriaLabel), Suite.Attr.DismissLabel);

    dismissBtn.dispatchEvent(Suite.Event.Click);
    assert.equal(dismissCount, Suite.Count.One);
  });

  it('omits .alert-dismiss-btn and is-dismissible when onDismiss is null', () => {
    const documentRef = createMiniDocument();
    const alertEl = AlertBanner.build({
      documentRef,
      message: Suite.Message.Secondary,
      className: Suite.Css.InlineDanger,
      isAlertRole: false,
      onDismiss: null,
    });

    assert.equal(alertEl.className, Suite.Css.InlineDanger);
    assert.equal(alertEl.getAttribute(Suite.Attr.Role), null);
    assert.equal(alertEl.textContent, Suite.Message.Secondary);
    assert.equal(alertEl.querySelector(Suite.Selector.DismissBtn), null);
  });

  it('populates persistent containers with custom dismiss label and hides cleanly on empty or null message', () => {
    const documentRef = createMiniDocument();
    const container = documentRef.createElement(Suite.Tag.Div);
    let dismissed = false;

    AlertBanner.populate({
      documentRef,
      container,
      message: Suite.Message.Primary,
      baseClassName: AlertBanner.Css.AlertBanner,
      levelClass: AlertBanner.Css.IsDanger,
      isAlertRole: true,
      dismissLabel: Suite.Attr.CustomDismissLabel,
      onDismiss: () => {
        dismissed = true;
      },
    });

    assert.equal(container.className, Suite.Css.AlertBannerDangerDismissible);
    assert.equal(container.getAttribute(Suite.Attr.Role), Suite.Attr.Alert);
    assert.equal(container.textContent, Suite.Message.Primary);
    const dismissBtn = container.querySelector(Suite.Selector.DismissBtn);
    assert.notEqual(dismissBtn, null);
    assert.equal(dismissBtn.getAttribute(Suite.Attr.AriaLabel), Suite.Attr.CustomDismissLabel);
    dismissBtn.dispatchEvent(Suite.Event.Click);
    assert.equal(dismissed, true);

    AlertBanner.populate({
      documentRef,
      container,
      message: Suite.Message.Secondary,
      baseClassName: AlertBanner.Css.AlertBanner,
      levelClass: AlertBanner.Css.IsWarning,
      isAlertRole: false,
      onDismiss: () => {},
    });
    assert.equal(container.className, Suite.Css.AlertBannerWarningDismissible);
    assert.equal(container.getAttribute(Suite.Attr.Role), null);
    assert.equal(container.textContent, Suite.Message.Secondary);

    AlertBanner.populate({
      documentRef,
      container,
      message: Suite.Message.Empty,
      baseClassName: AlertBanner.Css.AlertBanner,
    });
    assert.equal(container.className, Suite.Css.AlertBannerHidden);
    assert.equal(container.getAttribute(Suite.Attr.Role), null);
    assert.equal(container.textContent, Suite.Message.Empty);
    assert.equal(container.children.length, Suite.Count.Zero);

    AlertBanner.populate({
      documentRef,
      container,
      message: Suite.Message.Primary,
      baseClassName: AlertBanner.Css.AlertBanner,
    });
    assert.equal(container.className, Suite.Css.AlertBannerInfo);
    assert.equal(container.querySelector(Suite.Selector.DismissBtn), null);

    AlertBanner.populate({
      documentRef,
      container,
      message: Suite.Message.WhitespaceOnly,
      baseClassName: AlertBanner.Css.AlertBanner,
    });
    assert.equal(container.className, Suite.Css.AlertBannerHidden);
    assert.equal(container.textContent, Suite.Message.Empty);

    AlertBanner.populate({
      documentRef,
      container: null,
      message: Suite.Message.Primary,
      baseClassName: AlertBanner.Css.AlertBanner,
    });
  });

  it('schedules auto-dismiss and cancels cleanly without firing after cancel', async () => {
    let firedCount = Suite.Count.Zero;
    const cancelFirst = AlertBanner.scheduleAutoDismiss(() => {
      firedCount += Suite.Count.One;
    }, Suite.Delay.ShortMs);

    await sleep(Suite.Delay.WaitAfterMs);
    assert.equal(firedCount, Suite.Count.One);
    cancelFirst();
    cancelFirst();

    let cancelledFired = Suite.Count.Zero;
    const cancelSecond = AlertBanner.scheduleAutoDismiss(() => {
      cancelledFired += Suite.Count.One;
    }, Suite.Delay.CancelDelayMs);
    cancelSecond();
    cancelSecond();

    await sleep(Suite.Delay.WaitAfterMs);
    assert.equal(cancelledFired, Suite.Count.Zero);
  });
});
