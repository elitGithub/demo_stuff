import { OptionsCheck } from './OptionsCheck.mjs';

export class HttpServices {
  static #Settings = Object.freeze({
    OptionKeys: Object.freeze(['store']),
    OptionsLabel: 'HttpServices',
  });

  store;

  /**
   * @param {{store: object}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = HttpServices.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.store = options.store;
    Object.freeze(this);
  }
}
