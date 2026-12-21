import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ImageProviderOptions } from '../src/openrouter/ImageProviderOptions.mjs';
import { ImageModeration } from '../src/store/enums/ImageModeration.mjs';
import { ImageProviderOptionKey } from '../src/store/enums/ImageProviderOptionKey.mjs';
import { ImageSafetyTolerance } from '../src/store/enums/ImageSafetyTolerance.mjs';

const PROVIDER_OPTIONS_SUITE = Object.freeze({
  SuiteName: 'Images API Wave 3: provider option enums and ImageProviderOptions.resolve',
  TestEnums: 'exposes valid values, labels, and rejects invalid inputs with RangeError across all 3 enums',
  TestResolveMappings: 'resolves OpenAI moderation, single- and dual-slug Black Forest Labs safety_tolerance, skips Meta/null/unknown entries, freezes outputs, and throws TypeError on unknown keys',
  ExpectedModerationKey: 'moderation',
  ExpectedSafetyToleranceKey: 'safety_tolerance',
  ExpectedModerationKeyLabel: 'OpenAI image moderation',
  ExpectedSafetyToleranceKeyLabel: 'Black Forest Labs safety tolerance',
  ExpectedAuto: 'auto',
  ExpectedLow: 'low',
  ExpectedAutoLabel: 'Auto',
  ExpectedLowLabel: 'Low',
  MinTolerance: 0,
  MaxTolerance: 6,
  ToleranceFive: 5,
  NegativeTolerance: -1,
  OverflowTolerance: 7,
  FractionalTolerance: 2.5,
  StringTolerance: '5',
  UnknownString: 'strict',
  SlugOpenAi: 'openai',
  SlugBfl: 'black-forest-labs',
  SlugBflUs3: 'black-forest-labs/us-3',
  UnknownSymbolName: 'unknownProviderResolveKey',
  EmptyArray: Object.freeze([]),
});

describe(PROVIDER_OPTIONS_SUITE.SuiteName, () => {
  it(PROVIDER_OPTIONS_SUITE.TestEnums, () => {
    const suite = PROVIDER_OPTIONS_SUITE;

    assert.equal(ImageProviderOptionKey.Moderation, suite.ExpectedModerationKey);
    assert.equal(ImageProviderOptionKey.SafetyTolerance, suite.ExpectedSafetyToleranceKey);
    assert.deepEqual(ImageProviderOptionKey.AllValues, [
      suite.ExpectedModerationKey,
      suite.ExpectedSafetyToleranceKey,
    ]);
    assert.equal(Object.isFrozen(ImageProviderOptionKey), true);
    assert.equal(Object.isFrozen(ImageProviderOptionKey.AllValues), true);
    assert.equal(ImageProviderOptionKey.label(ImageProviderOptionKey.Moderation), suite.ExpectedModerationKeyLabel);
    assert.equal(
      ImageProviderOptionKey.label(ImageProviderOptionKey.SafetyTolerance),
      suite.ExpectedSafetyToleranceKeyLabel,
    );
    assert.throws(() => ImageProviderOptionKey.label(suite.UnknownString), RangeError);
    assert.throws(() => ImageProviderOptionKey.label(null), RangeError);

    assert.equal(ImageModeration.Auto, suite.ExpectedAuto);
    assert.equal(ImageModeration.Low, suite.ExpectedLow);
    assert.deepEqual(ImageModeration.AllValues, [suite.ExpectedAuto, suite.ExpectedLow]);
    assert.equal(Object.isFrozen(ImageModeration), true);
    assert.equal(Object.isFrozen(ImageModeration.AllValues), true);
    assert.equal(ImageModeration.label(ImageModeration.Auto), suite.ExpectedAutoLabel);
    assert.equal(ImageModeration.label(ImageModeration.Low), suite.ExpectedLowLabel);
    assert.throws(() => ImageModeration.label(suite.UnknownString), RangeError);
    assert.throws(() => ImageModeration.label(undefined), RangeError);

    assert.equal(ImageSafetyTolerance.Min, suite.MinTolerance);
    assert.equal(ImageSafetyTolerance.Max, suite.MaxTolerance);
    assert.equal(Object.isFrozen(ImageSafetyTolerance), true);
    assert.equal(Object.isFrozen(ImageSafetyTolerance.AllValues), true);
    assert.equal(ImageSafetyTolerance.AllValues.length, suite.MaxTolerance - suite.MinTolerance + 1);
    for (const toleranceValue of ImageSafetyTolerance.AllValues) {
      assert.equal(ImageSafetyTolerance.label(toleranceValue), String(toleranceValue));
    }
    for (const invalidTolerance of [
      suite.NegativeTolerance,
      suite.OverflowTolerance,
      suite.FractionalTolerance,
      suite.StringTolerance,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      null,
    ]) {
      assert.throws(() => ImageSafetyTolerance.label(invalidTolerance), RangeError);
    }
  });

  it(PROVIDER_OPTIONS_SUITE.TestResolveMappings, () => {
    const suite = PROVIDER_OPTIONS_SUITE;
    const activeSettings = {
      imageModeration: ImageModeration.Low,
      imageSafetyTolerance: suite.ToleranceFive,
    };
    const defaultSettings = {
      imageModeration: null,
      imageSafetyTolerance: null,
    };

    const openAiCatalogEntry = {
      imageProviderOptions: [
        { providerSlug: suite.SlugOpenAi, optionKeys: [ImageProviderOptionKey.Moderation] },
      ],
    };
    const resolvedOpenAi = ImageProviderOptions.resolve({
      settings: activeSettings,
      catalogEntry: openAiCatalogEntry,
    });
    assert.deepEqual(resolvedOpenAi, {
      [suite.SlugOpenAi]: { [ImageProviderOptionKey.Moderation]: ImageModeration.Low },
    });
    assert.equal(Object.isFrozen(resolvedOpenAi), true);
    assert.equal(Object.isFrozen(resolvedOpenAi[suite.SlugOpenAi]), true);

    const bflCatalogEntry = {
      imageProviderOptions: [
        { providerSlug: suite.SlugBfl, optionKeys: [ImageProviderOptionKey.SafetyTolerance] },
      ],
    };
    const resolvedBfl = ImageProviderOptions.resolve({
      settings: activeSettings,
      catalogEntry: bflCatalogEntry,
    });
    assert.deepEqual(resolvedBfl, {
      [suite.SlugBfl]: { [ImageProviderOptionKey.SafetyTolerance]: suite.ToleranceFive },
    });
    assert.equal(Object.isFrozen(resolvedBfl), true);
    assert.equal(Object.isFrozen(resolvedBfl[suite.SlugBfl]), true);

    const dualBflCatalogEntry = {
      imageProviderOptions: [
        { providerSlug: suite.SlugBfl, optionKeys: [ImageProviderOptionKey.SafetyTolerance] },
        { providerSlug: suite.SlugBflUs3, optionKeys: [ImageProviderOptionKey.SafetyTolerance] },
      ],
    };
    const resolvedDualBfl = ImageProviderOptions.resolve({
      settings: activeSettings,
      catalogEntry: dualBflCatalogEntry,
    });
    assert.deepEqual(resolvedDualBfl, {
      [suite.SlugBfl]: { [ImageProviderOptionKey.SafetyTolerance]: suite.ToleranceFive },
      [suite.SlugBflUs3]: { [ImageProviderOptionKey.SafetyTolerance]: suite.ToleranceFive },
    });
    assert.equal(Object.isFrozen(resolvedDualBfl), true);
    assert.equal(Object.isFrozen(resolvedDualBfl[suite.SlugBflUs3]), true);

    const zeroTolerance = ImageProviderOptions.resolve({
      settings: { imageModeration: null, imageSafetyTolerance: suite.MinTolerance },
      catalogEntry: bflCatalogEntry,
    });
    assert.deepEqual(zeroTolerance, {
      [suite.SlugBfl]: { [ImageProviderOptionKey.SafetyTolerance]: suite.MinTolerance },
    });

    assert.deepEqual(
      ImageProviderOptions.resolve({
        settings: activeSettings,
        catalogEntry: { imageProviderOptions: suite.EmptyArray },
      }),
      {},
    );
    assert.deepEqual(
      ImageProviderOptions.resolve({
        settings: activeSettings,
        catalogEntry: null,
      }),
      {},
    );
    assert.deepEqual(
      ImageProviderOptions.resolve({
        settings: defaultSettings,
        catalogEntry: openAiCatalogEntry,
      }),
      {},
    );
    assert.deepEqual(
      ImageProviderOptions.resolve({
        settings: null,
        catalogEntry: openAiCatalogEntry,
      }),
      {},
    );

    const unknownSymbol = Symbol(suite.UnknownSymbolName);
    assert.throws(() => ImageProviderOptions.resolve(null), TypeError);
    assert.throws(() => ImageProviderOptions.resolve([]), TypeError);
    assert.throws(() => ImageProviderOptions.resolve(new Date()), TypeError);
    assert.throws(
      () => ImageProviderOptions.resolve({ settings: activeSettings, catalogEntry: openAiCatalogEntry, extraKey: true }),
      TypeError,
    );
    assert.throws(
      () => ImageProviderOptions.resolve({ settings: activeSettings, [unknownSymbol]: true }),
      TypeError,
    );
  });
});
