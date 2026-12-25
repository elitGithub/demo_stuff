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
  Segments: Object.freeze(['api', 'campaigns', 'one']),
  SearchText: 'limit=5',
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
    segments: suite.Segments,
    searchParams: new URLSearchParams(suite.SearchText),
  });
}

describe('RequestContext', () => {
  it('holds what was given and joins the pathname and search string into routedUrl', () => {
    const suite = REQUEST_CONTEXT_SUITE;
    const options = contextOptions(suite.Search);
    const context = new RequestContext(options);

    assert.equal(context.method, suite.Method);
    assert.equal(context.pathname, suite.Pathname);
    assert.equal(context.segments, options.segments);
    assert.equal(context.searchParams, options.searchParams);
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

  it('rejects a non-object and an unknown option', () => {
    OptionsContract.assertRejectsBadOptions(
      (options) => new RequestContext(options),
      contextOptions(REQUEST_CONTEXT_SUITE.Search),
    );
  });
});
