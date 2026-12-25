import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OptionsCheck } from '../src/http/OptionsCheck.mjs';

const OPTIONS_CHECK_SUITE = Object.freeze({
  Label: 'Sample',
  AllowedKeys: Object.freeze(['first', 'second']),
  NotPlainMessage: 'Sample options must be a plain object.',
  UnknownKeyMessage: 'Unsupported Sample option: third',
  SymbolKeyMessage: 'Unsupported Sample option: Symbol(third)',
  UnknownKey: 'third',
  NonObjects: Object.freeze([null, undefined, 'bad', 123, [], new Date()]),
});

/**
 * @param {unknown} options
 * @returns {void}
 * @throws {TypeError}
 */
function checkOptions(options) {
  OptionsCheck.assert(options, OPTIONS_CHECK_SUITE.AllowedKeys, OPTIONS_CHECK_SUITE.Label);
}

describe('OptionsCheck.assert', () => {
  it('rejects anything that is not a plain object with TypeError', () => {
    const suite = OPTIONS_CHECK_SUITE;
    for (const badOptions of suite.NonObjects) {
      assert.throws(() => checkOptions(badOptions), { name: 'TypeError', message: suite.NotPlainMessage });
    }
  });

  it('accepts plain and null prototype objects whose keys are all allowed', () => {
    const nullPrototype = Object.create(null);
    nullPrototype.first = true;

    assert.doesNotThrow(() => checkOptions({ first: true, second: true }));
    assert.doesNotThrow(() => checkOptions(nullPrototype));
  });

  it('rejects an unknown string or symbol key with TypeError', () => {
    const suite = OPTIONS_CHECK_SUITE;

    assert.throws(
      () => checkOptions({ [suite.UnknownKey]: true }),
      { name: 'TypeError', message: suite.UnknownKeyMessage },
    );
    assert.throws(
      () => checkOptions({ [Symbol(suite.UnknownKey)]: true }),
      { name: 'TypeError', message: suite.SymbolKeyMessage },
    );
  });

  it('accepts an empty object', () => {
    assert.doesNotThrow(() => checkOptions({}));
  });
});
