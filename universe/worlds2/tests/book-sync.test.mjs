import { describe, it } from 'node:test';
import { BookSync } from '../src/http/BookSync.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';

const BOOK_SYNC_SUITE = Object.freeze({
  ValidOptions: Object.freeze({ store: Object.freeze({}), scribeService: Object.freeze({}) }),
});

describe('BookSync constructor', () => {
  it('rejects a non-object and an unknown option', () => {
    OptionsContract.assertRejectsBadOptions(
      (options) => new BookSync(options),
      BOOK_SYNC_SUITE.ValidOptions,
    );
  });
});
