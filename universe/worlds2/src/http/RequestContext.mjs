import { OptionsCheck } from './OptionsCheck.mjs';

export class RequestContext {
  static #Settings = Object.freeze({
    OptionKeys: Object.freeze(['method', 'pathname', 'search', 'segments', 'searchParams', 'table']),
    OptionsLabel: 'RequestContext',
  });

  method;
  pathname;
  segments;
  searchParams;
  table;
  routedUrl;
  extraSecrets = [];
  #syncErrorLogged = false;

  /**
   * @param {{method: string, pathname: string, search: string, segments: Array<string>, searchParams: URLSearchParams, table: import('./RouteTable.mjs').RouteTable}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = RequestContext.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    const { method, pathname, search, segments, searchParams, table } = options;
    this.method = method;
    this.pathname = pathname;
    this.segments = segments;
    this.searchParams = searchParams;
    this.table = table;
    this.routedUrl = `${pathname}${search}`;
    Object.freeze(this);
  }

  /**
   * @returns {boolean}
   */
  get syncErrorLogged() {
    return this.#syncErrorLogged;
  }

  /**
   * @returns {void}
   */
  markSyncErrorLogged() {
    this.#syncErrorLogged = true;
  }
}
