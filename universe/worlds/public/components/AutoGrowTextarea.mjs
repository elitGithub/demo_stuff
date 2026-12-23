export class AutoGrowTextarea {
  static #Tag = Object.freeze({
    Div: 'div',
    Textarea: 'textarea',
  });

  static #Css = Object.freeze({
    Wrap: 'auto-grow-wrap',
    Textarea: 'field-control auto-grow-textarea',
  });

  static #Attr = Object.freeze({
    ReplicatedValue: 'data-replicated-value',
    AriaLabel: 'aria-label',
    AriaRequired: 'aria-required',
    TrueStr: 'true',
  });

  static #Event = Object.freeze({
    Input: 'input',
  });

  static #Numbers = Object.freeze({
    Zero: 0,
    One: 1,
  });

  static #Empty = '';

  static #Type = Object.freeze({
    Object: 'object',
    Function: 'function',
    String: 'string',
  });

  static #AllowedOptionKeys = Object.freeze([
    'id',
    'value',
    'placeholder',
    'required',
    'disabled',
    'ariaLabel',
    'onInput',
  ]);

  static #Errors = Object.freeze({
    DocumentInvalid: 'AutoGrowTextarea.build requires a document object with createElement.',
    OptionsInvalid: 'AutoGrowTextarea.build options must be a plain object.',
    UnknownOptionPrefix: 'Unknown AutoGrowTextarea.build option key: ',
    OnInputInvalid: 'AutoGrowTextarea.build onInput must be a function or null.',
  });

  /**
   * @param {Document} doc
   * @param {{id?: string, value?: string | null, placeholder?: string, required?: boolean, disabled?: boolean, ariaLabel?: string, onInput?: ((nextValue: string) => void) | null}} [options]
   * @returns {{wrapper: HTMLDivElement, textarea: HTMLTextAreaElement}}
   * @throws {TypeError}
   */
  static build(doc, options = {}) {
    const types = AutoGrowTextarea.#Type;
    const errors = AutoGrowTextarea.#Errors;
    if (
      doc === null
      || typeof doc !== types.Object
      || Array.isArray(doc)
      || typeof doc.createElement !== types.Function
    ) {
      throw new TypeError(errors.DocumentInvalid);
    }
    if (options === null || typeof options !== types.Object || Array.isArray(options)) {
      throw new TypeError(errors.OptionsInvalid);
    }
    const allowedSet = new Set(AutoGrowTextarea.#AllowedOptionKeys);
    for (const key of Reflect.ownKeys(options)) {
      if (!allowedSet.has(key)) {
        throw new TypeError(`${errors.UnknownOptionPrefix}${String(key)}`);
      }
    }

    const {
      id = AutoGrowTextarea.#Empty,
      value = AutoGrowTextarea.#Empty,
      placeholder = AutoGrowTextarea.#Empty,
      required = false,
      disabled = false,
      ariaLabel = AutoGrowTextarea.#Empty,
      onInput = null,
    } = options;
    if (onInput !== null && typeof onInput !== types.Function) {
      throw new TypeError(errors.OnInputInvalid);
    }

    const attr = AutoGrowTextarea.#Attr;
    const tag = AutoGrowTextarea.#Tag;
    const css = AutoGrowTextarea.#Css;
    const numbers = AutoGrowTextarea.#Numbers;
    const initialValue = String(value ?? AutoGrowTextarea.#Empty);

    const wrapper = doc.createElement(tag.Div);
    wrapper.className = css.Wrap;
    wrapper.setAttribute(attr.ReplicatedValue, initialValue);

    const textarea = doc.createElement(tag.Textarea);
    textarea.className = css.Textarea;
    textarea.rows = numbers.One;
    if (typeof id === types.String && id.length > numbers.Zero) {
      textarea.id = id;
    }
    textarea.placeholder = placeholder;
    textarea.value = initialValue;
    textarea.required = Boolean(required);
    if (textarea.required) {
      textarea.setAttribute(attr.AriaRequired, attr.TrueStr);
    }
    textarea.disabled = Boolean(disabled);
    if (typeof ariaLabel === types.String && ariaLabel.length > numbers.Zero) {
      textarea.setAttribute(attr.AriaLabel, ariaLabel);
    }

    textarea.addEventListener(AutoGrowTextarea.#Event.Input, () => {
      wrapper.setAttribute(attr.ReplicatedValue, textarea.value);
      if (onInput !== null) {
        onInput(textarea.value);
      }
    });

    wrapper.append(textarea);
    return { wrapper, textarea };
  }
}
