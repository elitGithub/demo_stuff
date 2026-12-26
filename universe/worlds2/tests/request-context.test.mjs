import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RequestContext } from '../src/http/RequestContext.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';

const REQUEST_CONTEXT_SUITE = Object.freeze({
  Method: 'GET',
  Pathname: '/api/campaigns/one',
  Search: '?limit=5',
  EmptySearch: '',
  RoutedUrl: '/api/campaigns/one?limit=5',
  RemovedOption: Object.freeze({ segments: Object.freeze([]) }),
  SearchText: 'limit=5',
  ExtraSecret: 'sk-context-suite-secret',
  Table: Object.freeze({}),
});

/**
 * @param {string} search
 * @returns {Readonly<Record<string, unknown>>}
 */
function contextOptions(search) {
  const suite = REQUEST_CONTEXT_SUITE;
  return Object.freeze({
    method: suite.Method,
    pathname: suite.Pathname,
    search,
    searchParams: new URLSearchParams(suite.SearchText),
    table: suite.Table,
  });
}

describe('RequestContext', () => {
  it('holds what was given and joins the pathname and search string into routedUrl', () => {
    const suite = REQUEST_CONTEXT_SUITE;
    const options = contextOptions(suite.Search);
    const context = new RequestContext(options);

    assert.equal(context.method, suite.Method);
    assert.equal(context.pathname, suite.Pathname);
    assert.equal(context.searchParams, options.searchParams);
    assert.equal(context.table, suite.Table);
    assert.equal(context.routedUrl, suite.RoutedUrl);
  });

  it('uses the pathname alone when the search string is empty', () => {
    const suite = REQUEST_CONTEXT_SUITE;
    const context = new RequestContext(contextOptions(suite.EmptySearch));

    assert.equal(context.routedUrl, suite.Pathname);
  });

  it('is frozen', () => {
    const context = new RequestContext(contextOptions(REQUEST_CONTEXT_SUITE.Search));

    assert.equal(Object.isFrozen(context), true);
  });

  it('starts with no extra secrets and an unset sync error flag', () => {
    const context = new RequestContext(contextOptions(REQUEST_CONTEXT_SUITE.Search));

    assert.deepEqual(context.extraSecrets, []);
    assert.equal(context.syncErrorLogged, false);
  });

  it('gives every context its own list of extra secrets', () => {
    const suite = REQUEST_CONTEXT_SUITE;
    const first = new RequestContext(contextOptions(suite.Search));
    const second = new RequestContext(contextOptions(suite.Search));
    first.extraSecrets.push(suite.ExtraSecret);

    assert.deepEqual(first.extraSecrets, [suite.ExtraSecret]);
    assert.deepEqual(second.extraSecrets, []);
  });

  it('turns the sync error flag on and stays frozen', () => {
    const context = new RequestContext(contextOptions(REQUEST_CONTEXT_SUITE.Search));
    context.markSyncErrorLogged();

    assert.equal(context.syncErrorLogged, true);
    assert.equal(Object.isFrozen(context), true);
  });

  it('refuses the removed segments option', () => {
    const suite = REQUEST_CONTEXT_SUITE;
    const options = { ...contextOptions(suite.Search), ...suite.RemovedOption };

    assert.throws(() => new RequestContext(options), TypeError);
  });

  it('rejects a non-object and an unknown option', () => {
    OptionsContract.assertRejectsBadOptions(
      (options) => new RequestContext(options),
      contextOptions(REQUEST_CONTEXT_SUITE.Search),
    );
  });
});
