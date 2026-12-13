import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppearancePrefs } from '../public/components/AppearancePrefs.mjs';

const PrefsSuite = Object.freeze({
  Number: Object.freeze({
    DefaultSize: 16,
    MinSize: 14,
    MaxSize: 20,
    Step: 1,
    LowOutOfRange: 8,
    HighOutOfRange: 42,
    NegativeOutOfRange: -5,
    FloatRoundUp: 15.6,
    FloatRoundUpExpected: 16,
    FloatRoundDown: 17.4,
    FloatRoundDownExpected: 17,
    ValidEighteen: 18,
    ValidNineteen: 19,
    ThreeKeys: 3,
  }),
  String: Object.freeze({
    InvalidTheme: 'neon',
    InvalidFont: 'comic',
    PaddedLight: '  light  ',
    PaddedSerif: '  serif  ',
    StringEighteen: '18',
    PaddedFloatNineteen: ' 19.2 ',
    NonNumeric: 'large',
    BlankSpaces: '   ',
    Empty: '',
    StorageError: 'Storage quota exceeded',
    ReadError: 'Storage blocked',
    ArraySample: 'invalid-array-item',
    PrimitiveSample: 'not-an-object',
  }),
  ExpectedSizes: Object.freeze([14, 15, 16, 17, 18, 19, 20]),
  ExpectedThemes: Object.freeze(['dark', 'light']),
  ExpectedFonts: Object.freeze(['sans', 'serif']),
  StorageKeys: Object.freeze({
    Theme: 'worlds.uiTheme',
    ProseFont: 'worlds.proseFont',
    ProseSize: 'worlds.proseSize',
  }),
  Attrs: Object.freeze({
    Theme: 'data-theme',
    ProseFont: 'data-prose-font',
    ProseSize: 'data-prose-size',
  }),
});

/**
 * @returns {{store: Map<string, string>, getItem: (key: string) => string | null, setItem: (key: string, value: string) => void}}
 */
function createMemoryStorage() {
  const store = new Map();
  return {
    store,
    /**
     * @param {string} key
     * @returns {string | null}
     */
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    /**
     * @param {string} key
     * @param {string} value
     * @returns {void}
     */
    setItem(key, value) {
      store.set(key, String(value));
    },
  };
}

describe('AppearancePrefs', () => {
  it('exposes frozen enums, storage keys, attribute names, and defaults', () => {
    assert.equal(Object.isFrozen(AppearancePrefs.Theme), true);
    assert.equal(Object.isFrozen(AppearancePrefs.ProseFont), true);
    assert.equal(Object.isFrozen(AppearancePrefs.ProseSize), true);
    assert.equal(Object.isFrozen(AppearancePrefs.StorageKeys), true);
    assert.equal(Object.isFrozen(AppearancePrefs.Attr), true);

    assert.deepEqual(AppearancePrefs.Theme.AllValues, PrefsSuite.ExpectedThemes);
    assert.deepEqual(AppearancePrefs.ProseFont.AllValues, PrefsSuite.ExpectedFonts);
    assert.deepEqual(AppearancePrefs.ProseSize.AllValues, PrefsSuite.ExpectedSizes);
    assert.equal(AppearancePrefs.ProseSize.Min, PrefsSuite.Number.MinSize);
    assert.equal(AppearancePrefs.ProseSize.Max, PrefsSuite.Number.MaxSize);
    assert.equal(AppearancePrefs.ProseSize.Step, PrefsSuite.Number.Step);
    assert.equal(AppearancePrefs.ProseSize.Default, PrefsSuite.Number.DefaultSize);
    assert.deepEqual(AppearancePrefs.StorageKeys, PrefsSuite.StorageKeys);
    assert.deepEqual(AppearancePrefs.Attr, PrefsSuite.Attrs);

    const defaultPrefs = AppearancePrefs.defaults();
    assert.equal(Object.isFrozen(defaultPrefs), true);
    assert.deepEqual(defaultPrefs, {
      theme: AppearancePrefs.Theme.Dark,
      proseFont: AppearancePrefs.ProseFont.Sans,
      proseSize: PrefsSuite.Number.DefaultSize,
    });
  });

  it('normalizes invalid shapes, unknown values, floats, numeric strings, and out-of-range sizes safely', () => {
    assert.deepEqual(AppearancePrefs.normalize(), AppearancePrefs.defaults());
    assert.deepEqual(AppearancePrefs.normalize(null), AppearancePrefs.defaults());
    assert.deepEqual(AppearancePrefs.normalize(PrefsSuite.String.PrimitiveSample), AppearancePrefs.defaults());
    assert.deepEqual(AppearancePrefs.normalize([PrefsSuite.String.ArraySample]), AppearancePrefs.defaults());

    assert.deepEqual(
      AppearancePrefs.normalize({
        theme: PrefsSuite.String.InvalidTheme,
        proseFont: PrefsSuite.String.InvalidFont,
        proseSize: NaN,
      }),
      AppearancePrefs.defaults(),
    );

    assert.deepEqual(
      AppearancePrefs.normalize({
        theme: PrefsSuite.String.PaddedLight,
        proseFont: PrefsSuite.String.PaddedSerif,
        proseSize: PrefsSuite.String.StringEighteen,
      }),
      {
        theme: AppearancePrefs.Theme.Light,
        proseFont: AppearancePrefs.ProseFont.Serif,
        proseSize: PrefsSuite.Number.ValidEighteen,
      },
    );

    assert.equal(
      AppearancePrefs.normalize({ proseSize: PrefsSuite.String.PaddedFloatNineteen }).proseSize,
      PrefsSuite.Number.ValidNineteen,
    );
    assert.equal(
      AppearancePrefs.normalize({ proseSize: PrefsSuite.Number.FloatRoundUp }).proseSize,
      PrefsSuite.Number.FloatRoundUpExpected,
    );
    assert.equal(
      AppearancePrefs.normalize({ proseSize: PrefsSuite.Number.FloatRoundDown }).proseSize,
      PrefsSuite.Number.FloatRoundDownExpected,
    );
    assert.equal(
      AppearancePrefs.normalize({ proseSize: PrefsSuite.Number.LowOutOfRange }).proseSize,
      PrefsSuite.Number.MinSize,
    );
    assert.equal(
      AppearancePrefs.normalize({ proseSize: PrefsSuite.Number.NegativeOutOfRange }).proseSize,
      PrefsSuite.Number.MinSize,
    );
    assert.equal(
      AppearancePrefs.normalize({ proseSize: PrefsSuite.Number.HighOutOfRange }).proseSize,
      PrefsSuite.Number.MaxSize,
    );

    for (const invalidSize of [
      PrefsSuite.String.Empty,
      PrefsSuite.String.BlankSpaces,
      PrefsSuite.String.NonNumeric,
      null,
      false,
      Infinity,
      -Infinity,
      {},
    ]) {
      assert.equal(
        AppearancePrefs.normalize({ proseSize: invalidSize }).proseSize,
        PrefsSuite.Number.DefaultSize,
      );
    }
  });

  it('loads and saves safely across missing, corrupt, and throwing storage', () => {
    assert.deepEqual(AppearancePrefs.load(null), AppearancePrefs.defaults());
    assert.deepEqual(AppearancePrefs.load({}), AppearancePrefs.defaults());

    const memoryStorage = createMemoryStorage();
    assert.deepEqual(AppearancePrefs.load(memoryStorage), AppearancePrefs.defaults());

    const saved = AppearancePrefs.save(memoryStorage, {
      theme: AppearancePrefs.Theme.Light,
      proseFont: AppearancePrefs.ProseFont.Serif,
      proseSize: PrefsSuite.Number.HighOutOfRange,
    });
    assert.deepEqual(saved, {
      theme: AppearancePrefs.Theme.Light,
      proseFont: AppearancePrefs.ProseFont.Serif,
      proseSize: PrefsSuite.Number.MaxSize,
    });
    assert.equal(memoryStorage.store.size, PrefsSuite.Number.ThreeKeys);
    assert.equal(memoryStorage.getItem(PrefsSuite.StorageKeys.Theme), AppearancePrefs.Theme.Light);
    assert.equal(memoryStorage.getItem(PrefsSuite.StorageKeys.ProseFont), AppearancePrefs.ProseFont.Serif);
    assert.equal(memoryStorage.getItem(PrefsSuite.StorageKeys.ProseSize), String(PrefsSuite.Number.MaxSize));
    assert.deepEqual(AppearancePrefs.load(memoryStorage), saved);

    memoryStorage.setItem(PrefsSuite.StorageKeys.Theme, PrefsSuite.String.InvalidTheme);
    memoryStorage.setItem(PrefsSuite.StorageKeys.ProseFont, PrefsSuite.String.InvalidFont);
    memoryStorage.setItem(PrefsSuite.StorageKeys.ProseSize, String(PrefsSuite.Number.LowOutOfRange));
    assert.deepEqual(AppearancePrefs.load(memoryStorage), {
      theme: AppearancePrefs.Theme.Dark,
      proseFont: AppearancePrefs.ProseFont.Sans,
      proseSize: PrefsSuite.Number.MinSize,
    });

    const throwingStorage = {
      /**
       * @returns {never}
       * @throws {Error}
       */
      getItem() {
        throw new Error(PrefsSuite.String.ReadError);
      },
      /**
       * @returns {never}
       * @throws {Error}
       */
      setItem() {
        throw new Error(PrefsSuite.String.StorageError);
      },
    };
    assert.deepEqual(AppearancePrefs.load(throwingStorage), AppearancePrefs.defaults());
    assert.deepEqual(
      AppearancePrefs.save(throwingStorage, {
        theme: AppearancePrefs.Theme.Light,
        proseFont: AppearancePrefs.ProseFont.Serif,
        proseSize: PrefsSuite.Number.ValidEighteen,
      }),
      {
        theme: AppearancePrefs.Theme.Light,
        proseFont: AppearancePrefs.ProseFont.Serif,
        proseSize: PrefsSuite.Number.ValidEighteen,
      },
    );
  });

  it('applies normalized data attributes to documentElement and guards missing document targets', () => {
    assert.deepEqual(AppearancePrefs.applyToDocument(null, null), AppearancePrefs.defaults());
    assert.deepEqual(AppearancePrefs.applyToDocument({}, null), AppearancePrefs.defaults());
    assert.deepEqual(AppearancePrefs.applyToDocument({ documentElement: null }, null), AppearancePrefs.defaults());

    const attributes = new Map();
    const fakeDocument = {
      documentElement: {
        /**
         * @param {string} name
         * @param {string} value
         * @returns {void}
         */
        setAttribute(name, value) {
          attributes.set(name, value);
        },
      },
    };

    const applied = AppearancePrefs.applyToDocument(fakeDocument, {
      theme: AppearancePrefs.Theme.Light,
      proseFont: AppearancePrefs.ProseFont.Serif,
      proseSize: PrefsSuite.Number.ValidEighteen,
    });
    assert.deepEqual(applied, {
      theme: AppearancePrefs.Theme.Light,
      proseFont: AppearancePrefs.ProseFont.Serif,
      proseSize: PrefsSuite.Number.ValidEighteen,
    });
    assert.equal(attributes.get(PrefsSuite.Attrs.Theme), AppearancePrefs.Theme.Light);
    assert.equal(attributes.get(PrefsSuite.Attrs.ProseFont), AppearancePrefs.ProseFont.Serif);
    assert.equal(attributes.get(PrefsSuite.Attrs.ProseSize), String(PrefsSuite.Number.ValidEighteen));
  });
});
