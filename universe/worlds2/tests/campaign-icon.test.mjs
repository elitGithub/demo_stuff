import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { CampaignIcon } from '../public/components/CampaignIcon.mjs';

const CurrentDir = path.dirname(fileURLToPath(import.meta.url));
const PublicDir = path.resolve(CurrentDir, '../public');

const IconSuite = Object.freeze({
  Expected: Object.freeze({
    DefaultTitle: 'Worlds',
    DefaultFaviconHref: '/favicon.svg',
    DefaultStyle: 'celestial',
    DataUriPrefix: 'data:image/svg+xml;charset=utf-8,',
    SvgStart: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
    SvgEnd: '</svg>',
    SvgMimeType: 'image/svg+xml',
    PaletteCount: 8,
    MinUniquePalettesInSample: 4,
    SpreadSampleCount: 1500,
    MinUniqueSvgsInSpread: 600,
    CrescentGeometryFragment: 'A17 17 0 1 0 40 47 A15 15 0 0 1 40 17 Z',
    CollapsedCrescentFragment: 'A12 14',
    FirstIndex: 0,
    SecondIndex: 1,
    SingleCount: 1,
    BadgeKindAttr: 'data-campaign-icon-kind',
    BadgeStyleAttr: 'data-campaign-icon-style',
    FaviconId: 'app-favicon',
    FaviconSelector: 'link[rel="icon"]',
    KindDefault: 'default',
    KindProcedural: 'procedural',
    KindCustom: 'custom',
  }),
  Sample: Object.freeze({
    CampaignIdA: 'camp-aurora-01',
    CampaignIdAPadded: '  camp-aurora-01  ',
    CampaignIdB: 'camp-obsidian-02',
    TitleA: 'Aurora Spire',
    TitleAPadded: '  Aurora Spire  ',
    TitleARenamed: 'Aurora Spire: Reforged',
    TitleB: 'Obsidian Crown',
    SpreadSeedPrefix: 'camp-spread-',
    UnknownStyle: 'vaporwave',
    SafeCustomIconUrl: '/api/campaigns/camp-aurora-01/icon?v=2',
    EmptyString: '',
    WhitespaceOnly: '   ',
    NumericInput: 42,
    SvgMarkupPadded: '  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="10"/></svg>  ',
    SvgMarkupTrimmed: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="10"/></svg>',
    ValidHexThree: '#abc',
    ValidHexFour: '#abcd',
    ValidHexSix: '#1e293b',
    ValidHexEight: '#1e293bcc',
    ValidNamedColor: 'crimson',
    FallbackBgZero: 'indigo',
    FallbackFgZero: 'lavender',
    FallbackAccentZero: 'violet',
    ComputedStyleError: 'getComputedStyle unavailable',
    PropertyReadError: 'getPropertyValue denied',
    FaviconFileName: 'favicon.svg',
    Utf8: 'utf8',
    ScriptTagFragment: '<script',
    StyleTagFragment: '<style',
    InlineStyleFragment: 'style=',
    EventAttrPattern: /\son[a-z]+\s*=/i,
    FillAttrPattern: /fill="([^"]+)"/,
  }),
  DistinctSeeds: Object.freeze([
    'camp-alpha-01',
    'camp-bravo-02',
    'camp-charlie-03',
    'camp-delta-04',
    'camp-echo-05',
    'camp-foxtrot-06',
    'camp-golf-07',
    'camp-hotel-08',
    'camp-india-09',
    'camp-juliet-10',
    'camp-kilo-11',
    'camp-lima-12',
    'camp-mike-13',
    'camp-nova-14',
    'camp-oscar-15',
    'camp-papa-16',
  ]),
  UnsafeUrls: Object.freeze([
    'javascript:alert(1)',
    '//evil.example/x.png',
    '/\\evil.example/x.png',
    'https://evil.example/x.png',
    'data:image/svg+xml,<svg/>',
    '/bad path',
    '/bad\npath',
    '/bad\tpath',
    '/bad\u0000path',
  ]),
  UnsafeCssColors: Object.freeze([
    '" onload="alert(1)',
    'url(https://evil.example)',
    'red; fill:blue',
    'rgb(1, 2, 3)',
    '<script>',
    '12345',
    '#12',
    '#12345',
    'not a color',
  ]),
  TokenNames: Object.freeze({
    Slot0Bg: '--campaign-icon-0-bg',
    Slot0Fg: '--campaign-icon-0-fg',
    Slot0Accent: '--campaign-icon-0-accent',
    Slot1Bg: '--campaign-icon-1-bg',
    Slot1Fg: '--campaign-icon-1-fg',
    Slot1Accent: '--campaign-icon-1-accent',
  }),
  DomAttr: Object.freeze({
    Id: 'id',
    Rel: 'rel',
    RelIcon: 'icon',
    Href: 'href',
    Type: 'type',
    Src: 'src',
    LinkTag: 'link',
    ImgTag: 'img',
    IdPrefix: '#',
  }),
});

/**
 * @param {string} tagName
 * @returns {{tagName: string, attributes: Map<string, string>, setAttribute: (name: string, value: string) => void, removeAttribute: (name: string) => void, getAttribute: (name: string) => string | null, hasAttribute: (name: string) => boolean}}
 */
function createFakeElement(tagName) {
  const attributes = new Map();
  return {
    tagName,
    attributes,
    /**
     * @param {string} name
     * @param {string} value
     * @returns {void}
     */
    setAttribute(name, value) {
      attributes.set(name, String(value));
    },
    /**
     * @param {string} name
     * @returns {void}
     */
    removeAttribute(name) {
      attributes.delete(name);
    },
    /**
     * @param {string} name
     * @returns {string | null}
     */
    getAttribute(name) {
      return attributes.get(name) ?? null;
    },
    /**
     * @param {string} name
     * @returns {boolean}
     */
    hasAttribute(name) {
      return attributes.has(name);
    },
  };
}

/**
 * @param {Record<string, string>} tokenMap
 * @returns {{getComputedStyle: (element: unknown) => {getPropertyValue: (name: string) => string}}}
 */
function createFakeWindow(tokenMap) {
  return {
    /**
     * @param {unknown} element
     * @returns {{getPropertyValue: (name: string) => string}}
     */
    getComputedStyle(element) {
      assert.ok(element);
      return {
        /**
         * @param {string} tokenName
         * @returns {string}
         */
        getPropertyValue(tokenName) {
          return Object.hasOwn(tokenMap, tokenName) ? tokenMap[tokenName] : IconSuite.Sample.EmptyString;
        },
      };
    },
  };
}

/**
 * @param {string} svgMarkup
 * @returns {void}
 */
function assertSafeSvgMarkup(svgMarkup) {
  assert.equal(svgMarkup.startsWith(IconSuite.Expected.SvgStart), true);
  assert.equal(svgMarkup.endsWith(IconSuite.Expected.SvgEnd), true);
  assert.equal(svgMarkup.toLowerCase().includes(IconSuite.Sample.ScriptTagFragment), false);
  assert.equal(svgMarkup.toLowerCase().includes(IconSuite.Sample.StyleTagFragment), false);
  assert.equal(svgMarkup.toLowerCase().includes(IconSuite.Sample.InlineStyleFragment), false);
  assert.equal(IconSuite.Sample.EventAttrPattern.test(svgMarkup), false);
}

describe('CampaignIcon', () => {
  it('exposes frozen public constants and style registry', () => {
    assert.equal(CampaignIcon.DefaultTitle, IconSuite.Expected.DefaultTitle);
    assert.equal(CampaignIcon.DefaultFaviconHref, IconSuite.Expected.DefaultFaviconHref);
    assert.equal(CampaignIcon.DefaultStyle, IconSuite.Expected.DefaultStyle);
    assert.equal(Object.isFrozen(CampaignIcon.Styles), true);
    assert.equal(Object.isFrozen(CampaignIcon.Kind), true);
    assert.equal(Object.isFrozen(CampaignIcon.Dom), true);
    assert.equal(CampaignIcon.Styles.Celestial, IconSuite.Expected.DefaultStyle);
    assert.equal(CampaignIcon.Kind.Default, IconSuite.Expected.KindDefault);
    assert.equal(CampaignIcon.Kind.Procedural, IconSuite.Expected.KindProcedural);
    assert.equal(CampaignIcon.Kind.Custom, IconSuite.Expected.KindCustom);
    assert.equal(CampaignIcon.Dom.FaviconId, IconSuite.Expected.FaviconId);
    assert.equal(CampaignIcon.Dom.FaviconSelector, IconSuite.Expected.FaviconSelector);
    assert.equal(CampaignIcon.Dom.BadgeKindAttr, IconSuite.Expected.BadgeKindAttr);
    assert.equal(CampaignIcon.Dom.BadgeStyleAttr, IconSuite.Expected.BadgeStyleAttr);

    const styles = CampaignIcon.listStyles();
    assert.equal(Object.isFrozen(styles), true);
    assert.equal(styles.includes(IconSuite.Expected.DefaultStyle), true);
  });

  it('ships a clean standalone static /favicon.svg matching the 64x64 celestial language', () => {
    const faviconPath = path.join(PublicDir, IconSuite.Sample.FaviconFileName);
    const faviconSvg = fs.readFileSync(faviconPath, IconSuite.Sample.Utf8).trim();
    assertSafeSvgMarkup(faviconSvg);
  });

  it('generates deterministic, unique, and well-formed SVGs across distinct campaign seeds', () => {
    const svgA1 = CampaignIcon.renderSvg(IconSuite.Sample.CampaignIdA);
    const svgA2 = CampaignIcon.renderSvg(IconSuite.Sample.CampaignIdAPadded);
    assert.equal(svgA1, svgA2);
    assertSafeSvgMarkup(svgA1);

    const dataUriA1 = CampaignIcon.toDataUri(svgA1);
    const dataUriA2 = CampaignIcon.toDataUri(svgA2);
    assert.equal(dataUriA1, dataUriA2);
    assert.equal(dataUriA1.startsWith(IconSuite.Expected.DataUriPrefix), true);
    assert.equal(
      decodeURIComponent(dataUriA1.slice(IconSuite.Expected.DataUriPrefix.length)),
      svgA1,
    );

    const unknownStyleSvg = CampaignIcon.renderSvg(IconSuite.Sample.CampaignIdA, {
      style: IconSuite.Sample.UnknownStyle,
    });
    assert.equal(unknownStyleSvg, svgA1);

    const resolvedDefaultStyle = CampaignIcon.resolveIcon(
      { id: IconSuite.Sample.CampaignIdA, title: IconSuite.Sample.TitleA },
      { style: IconSuite.Sample.EmptyString },
    );
    assert.equal(resolvedDefaultStyle.style, IconSuite.Expected.DefaultStyle);

    const renderedSvgs = new Set();
    const observedBgColors = new Set();
    for (const seedId of IconSuite.DistinctSeeds) {
      const svg = CampaignIcon.renderSvg(seedId);
      assertSafeSvgMarkup(svg);
      renderedSvgs.add(svg);
      const fillMatch = IconSuite.Sample.FillAttrPattern.exec(svg);
      assert.notEqual(fillMatch, null);
      observedBgColors.add(fillMatch[IconSuite.Expected.SecondIndex]);
    }
    assert.equal(renderedSvgs.size, IconSuite.DistinctSeeds.length);
    assert.equal(observedBgColors.size >= IconSuite.Expected.MinUniquePalettesInSample, true);

    const renamedIcon = CampaignIcon.resolveIcon({
      id: IconSuite.Sample.CampaignIdA,
      title: IconSuite.Sample.TitleARenamed,
    });
    const originalIcon = CampaignIcon.resolveIcon({
      id: IconSuite.Sample.CampaignIdA,
      title: IconSuite.Sample.TitleA,
    });
    assert.equal(renamedIcon.href, originalIcon.href);
    assert.equal(renamedIcon.svg, originalIcon.svg);
  });

  it('throws TypeError on invalid inputs to renderSvg and toDataUri', () => {
    const invalidInputs = [
      null,
      undefined,
      IconSuite.Sample.NumericInput,
      {},
      [],
      IconSuite.Sample.EmptyString,
      IconSuite.Sample.WhitespaceOnly,
    ];

    for (const badInput of invalidInputs) {
      assert.throws(() => CampaignIcon.renderSvg(badInput), TypeError);
      assert.throws(() => CampaignIcon.toDataUri(badInput), TypeError);
    }

    const paddedUri = CampaignIcon.toDataUri(IconSuite.Sample.SvgMarkupPadded);
    assert.equal(
      decodeURIComponent(paddedUri.slice(IconSuite.Expected.DataUriPrefix.length)),
      IconSuite.Sample.SvgMarkupTrimmed,
    );
  });

  it('resolves campaign titles safely and falls back to Worlds', () => {
    assert.equal(
      CampaignIcon.resolveTitle({ title: IconSuite.Sample.TitleAPadded }),
      IconSuite.Sample.TitleA,
    );

    const emptyCampaigns = [
      null,
      undefined,
      [],
      IconSuite.Sample.TitleA,
      {},
      { title: null },
      { title: IconSuite.Sample.NumericInput },
      { title: IconSuite.Sample.EmptyString },
      { title: IconSuite.Sample.WhitespaceOnly },
    ];
    for (const emptyCampaign of emptyCampaigns) {
      assert.equal(CampaignIcon.resolveTitle(emptyCampaign), IconSuite.Expected.DefaultTitle);
    }
  });

  it('accepts safe relative iconUrl hooks and rejects unsafe iconUrl values', () => {
    const customWithId = CampaignIcon.resolveIcon({
      id: IconSuite.Sample.CampaignIdA,
      title: IconSuite.Sample.TitleA,
      iconUrl: IconSuite.Sample.SafeCustomIconUrl,
    });
    assert.deepEqual(customWithId, {
      href: IconSuite.Sample.SafeCustomIconUrl,
      kind: IconSuite.Expected.KindCustom,
      style: IconSuite.Expected.DefaultStyle,
      seed: IconSuite.Sample.CampaignIdA,
      svg: null,
    });

    const customWithoutId = CampaignIcon.resolveIcon({
      iconUrl: IconSuite.Sample.SafeCustomIconUrl,
    });
    assert.deepEqual(customWithoutId, {
      href: IconSuite.Sample.SafeCustomIconUrl,
      kind: IconSuite.Expected.KindCustom,
      style: IconSuite.Expected.DefaultStyle,
      seed: IconSuite.Sample.EmptyString,
      svg: null,
    });

    for (const unsafeUrl of IconSuite.UnsafeUrls) {
      const proceduralFallback = CampaignIcon.resolveIcon({
        id: IconSuite.Sample.CampaignIdB,
        iconUrl: unsafeUrl,
      });
      assert.equal(proceduralFallback.kind, IconSuite.Expected.KindProcedural);
      assert.equal(proceduralFallback.href.startsWith(IconSuite.Expected.DataUriPrefix), true);
      assert.notEqual(proceduralFallback.svg, null);

      const defaultFallback = CampaignIcon.resolveIcon({
        iconUrl: unsafeUrl,
      });
      assert.deepEqual(defaultFallback, {
        href: IconSuite.Expected.DefaultFaviconHref,
        kind: IconSuite.Expected.KindDefault,
        style: IconSuite.Expected.DefaultStyle,
        seed: IconSuite.Sample.EmptyString,
        svg: null,
      });
    }
  });

  it('resolves CSS custom property palettes safely and rejects malformed tokens', () => {
    const fallbackPalettes = CampaignIcon.resolvePalettes(null, null);
    assert.equal(Object.isFrozen(fallbackPalettes), true);
    assert.equal(fallbackPalettes.length, IconSuite.Expected.PaletteCount);
    assert.deepEqual(fallbackPalettes[IconSuite.Expected.FirstIndex], {
      bg: IconSuite.Sample.FallbackBgZero,
      fg: IconSuite.Sample.FallbackFgZero,
      accent: IconSuite.Sample.FallbackAccentZero,
    });

    const validWindow = createFakeWindow({
      [IconSuite.TokenNames.Slot0Bg]: IconSuite.Sample.ValidHexSix,
      [IconSuite.TokenNames.Slot0Fg]: IconSuite.Sample.ValidHexThree,
      [IconSuite.TokenNames.Slot0Accent]: IconSuite.Sample.ValidHexFour,
      [IconSuite.TokenNames.Slot1Bg]: IconSuite.Sample.ValidHexEight,
      [IconSuite.TokenNames.Slot1Fg]: IconSuite.Sample.ValidNamedColor,
      [IconSuite.TokenNames.Slot1Accent]: IconSuite.UnsafeCssColors[IconSuite.Expected.FirstIndex],
    });
    const fakeDocumentWithView = {
      documentElement: {},
      defaultView: validWindow,
    };

    const resolvedFromDefaultView = CampaignIcon.resolvePalettes(fakeDocumentWithView);
    assert.deepEqual(resolvedFromDefaultView[IconSuite.Expected.FirstIndex], {
      bg: IconSuite.Sample.ValidHexSix,
      fg: IconSuite.Sample.ValidHexThree,
      accent: IconSuite.Sample.ValidHexFour,
    });
    assert.equal(resolvedFromDefaultView[IconSuite.Expected.SecondIndex].bg, IconSuite.Sample.ValidHexEight);
    assert.equal(resolvedFromDefaultView[IconSuite.Expected.SecondIndex].fg, IconSuite.Sample.ValidNamedColor);
    assert.notEqual(
      resolvedFromDefaultView[IconSuite.Expected.SecondIndex].accent,
      IconSuite.UnsafeCssColors[IconSuite.Expected.FirstIndex],
    );

    for (const unsafeColor of IconSuite.UnsafeCssColors) {
      const hostileWindow = createFakeWindow({
        [IconSuite.TokenNames.Slot0Bg]: unsafeColor,
        [IconSuite.TokenNames.Slot0Fg]: unsafeColor,
        [IconSuite.TokenNames.Slot0Accent]: unsafeColor,
      });
      const sanitized = CampaignIcon.resolvePalettes({ documentElement: {} }, hostileWindow);
      assert.deepEqual(sanitized[IconSuite.Expected.FirstIndex], {
        bg: IconSuite.Sample.FallbackBgZero,
        fg: IconSuite.Sample.FallbackFgZero,
        accent: IconSuite.Sample.FallbackAccentZero,
      });

      const customSvg = CampaignIcon.renderSvg(IconSuite.Sample.CampaignIdA, {
        palettes: [{ bg: unsafeColor, fg: unsafeColor, accent: unsafeColor }],
      });
      assert.equal(customSvg.includes(unsafeColor), false);
      assertSafeSvgMarkup(customSvg);
    }

    const emptyCustomPaletteSvg = CampaignIcon.renderSvg(IconSuite.Sample.CampaignIdA, {
      palettes: [],
    });
    assert.equal(emptyCustomPaletteSvg, CampaignIcon.renderSvg(IconSuite.Sample.CampaignIdA));

    const nonObjectPaletteSvg = CampaignIcon.renderSvg(IconSuite.Sample.CampaignIdA, {
      palettes: [null],
    });
    assertSafeSvgMarkup(nonObjectPaletteSvg);

    const throwingWindow = {
      /**
       * @returns {never}
       * @throws {Error}
       */
      getComputedStyle() {
        throw new Error(IconSuite.Sample.ComputedStyleError);
      },
    };
    assert.deepEqual(
      CampaignIcon.resolvePalettes({ documentElement: {} }, throwingWindow),
      fallbackPalettes,
    );

    const throwingStyleDeclaration = {
      /**
       * @returns {never}
       * @throws {Error}
       */
      getPropertyValue() {
        throw new Error(IconSuite.Sample.PropertyReadError);
      },
    };
    const throwingPropertyWindow = {
      /**
       * @returns {{getPropertyValue: () => never}}
       */
      getComputedStyle() {
        return throwingStyleDeclaration;
      },
    };
    assert.deepEqual(
      CampaignIcon.resolvePalettes({ documentElement: {} }, throwingPropertyWindow),
      fallbackPalettes,
    );
  });

  it('applies title, favicon link, and badge element across existing, fallback, and missing DOM targets', () => {
    assert.equal(CampaignIcon.applyTitle(null, null), IconSuite.Expected.DefaultTitle);
    const noopApplied = CampaignIcon.applyToDocument({
      documentRef: null,
      badgeElement: null,
      campaign: null,
    });
    assert.deepEqual(noopApplied, {
      title: IconSuite.Expected.DefaultTitle,
      href: IconSuite.Expected.DefaultFaviconHref,
      kind: IconSuite.Expected.KindDefault,
      style: IconSuite.Expected.DefaultStyle,
      seed: IconSuite.Sample.EmptyString,
    });

    const existingLink = createFakeElement(IconSuite.DomAttr.LinkTag);
    existingLink.setAttribute(IconSuite.DomAttr.Id, IconSuite.Expected.FaviconId);
    existingLink.setAttribute(IconSuite.DomAttr.Rel, IconSuite.DomAttr.RelIcon);
    existingLink.setAttribute(IconSuite.DomAttr.Type, IconSuite.Expected.SvgMimeType);
    existingLink.setAttribute(IconSuite.DomAttr.Href, IconSuite.Expected.DefaultFaviconHref);

    const badgeElement = createFakeElement(IconSuite.DomAttr.ImgTag);
    const docWithId = {
      title: IconSuite.Expected.DefaultTitle,
      /**
       * @param {string} id
       * @returns {ReturnType<typeof createFakeElement> | null}
       */
      getElementById(id) {
        return id === IconSuite.Expected.FaviconId ? existingLink : null;
      },
    };

    const customApplied = CampaignIcon.applyToDocument({
      documentRef: docWithId,
      badgeElement,
      campaign: {
        id: IconSuite.Sample.CampaignIdA,
        title: IconSuite.Sample.TitleA,
        iconUrl: IconSuite.Sample.SafeCustomIconUrl,
      },
    });
    assert.equal(Object.isFrozen(customApplied), true);
    assert.equal(docWithId.title, IconSuite.Sample.TitleA);
    assert.equal(existingLink.getAttribute(IconSuite.DomAttr.Href), IconSuite.Sample.SafeCustomIconUrl);
    assert.equal(existingLink.hasAttribute(IconSuite.DomAttr.Type), false);
    assert.equal(badgeElement.getAttribute(IconSuite.DomAttr.Src), IconSuite.Sample.SafeCustomIconUrl);
    assert.equal(
      badgeElement.getAttribute(IconSuite.Expected.BadgeKindAttr),
      IconSuite.Expected.KindCustom,
    );
    assert.equal(
      badgeElement.getAttribute(IconSuite.Expected.BadgeStyleAttr),
      IconSuite.Expected.DefaultStyle,
    );

    const proceduralApplied = CampaignIcon.applyToDocument({
      documentRef: docWithId,
      badgeElement,
      campaign: {
        id: IconSuite.Sample.CampaignIdB,
        title: IconSuite.Sample.TitleB,
      },
    });
    assert.equal(docWithId.title, IconSuite.Sample.TitleB);
    assert.equal(
      existingLink.getAttribute(IconSuite.DomAttr.Type),
      IconSuite.Expected.SvgMimeType,
    );
    assert.equal(existingLink.getAttribute(IconSuite.DomAttr.Href), proceduralApplied.href);
    assert.equal(badgeElement.getAttribute(IconSuite.DomAttr.Src), proceduralApplied.href);
    assert.equal(
      badgeElement.getAttribute(IconSuite.Expected.BadgeKindAttr),
      IconSuite.Expected.KindProcedural,
    );

    const idSelectorLink = createFakeElement(IconSuite.DomAttr.LinkTag);
    const idSelectorTarget = `${IconSuite.DomAttr.IdPrefix}${IconSuite.Expected.FaviconId}`;
    const docWithIdSelectorOnly = {
      title: IconSuite.Expected.DefaultTitle,
      /**
       * @param {string} selector
       * @returns {ReturnType<typeof createFakeElement> | null}
       */
      querySelector(selector) {
        return selector === idSelectorTarget ? idSelectorLink : null;
      },
    };
    const fallbackIdSelectorIcon = CampaignIcon.applyIcon({
      documentRef: docWithIdSelectorOnly,
      campaign: { id: IconSuite.Sample.CampaignIdB },
    });
    assert.equal(idSelectorLink.getAttribute(IconSuite.DomAttr.Href), fallbackIdSelectorIcon.href);
    assert.equal(idSelectorLink.getAttribute(IconSuite.DomAttr.Type), IconSuite.Expected.SvgMimeType);

    const selectorLink = createFakeElement(IconSuite.DomAttr.LinkTag);
    const docWithSelectorOnly = {
      title: IconSuite.Expected.DefaultTitle,
      /**
       * @param {string} selector
       * @returns {ReturnType<typeof createFakeElement> | null}
       */
      querySelector(selector) {
        return selector === IconSuite.Expected.FaviconSelector ? selectorLink : null;
      },
    };
    const fallbackSelectorIcon = CampaignIcon.applyIcon({
      documentRef: docWithSelectorOnly,
      campaign: { id: IconSuite.Sample.CampaignIdA },
    });
    assert.equal(selectorLink.getAttribute(IconSuite.DomAttr.Href), fallbackSelectorIcon.href);
    assert.equal(selectorLink.getAttribute(IconSuite.DomAttr.Type), IconSuite.Expected.SvgMimeType);

    const headChildren = [];
    const docCreatingHeadLink = {
      title: IconSuite.Expected.DefaultTitle,
      head: {
        /**
         * @param {ReturnType<typeof createFakeElement>} element
         * @returns {void}
         */
        append(element) {
          headChildren.push(element);
        },
      },
      /**
       * @returns {null}
       */
      getElementById() {
        return null;
      },
      /**
       * @returns {null}
       */
      querySelector() {
        return null;
      },
      /**
       * @param {string} tagName
       * @returns {ReturnType<typeof createFakeElement>}
       */
      createElement(tagName) {
        return createFakeElement(tagName);
      },
    };
    const createdIcon = CampaignIcon.applyIcon({
      documentRef: docCreatingHeadLink,
      campaign: null,
    });
    assert.equal(headChildren.length, IconSuite.Expected.SingleCount);
    const createdElement = headChildren[IconSuite.Expected.FirstIndex];
    assert.equal(createdElement.getAttribute(IconSuite.DomAttr.Id), IconSuite.Expected.FaviconId);
    assert.equal(createdElement.getAttribute(IconSuite.DomAttr.Rel), IconSuite.DomAttr.RelIcon);
    assert.equal(createdElement.getAttribute(IconSuite.DomAttr.Href), createdIcon.href);
    assert.equal(createdElement.getAttribute(IconSuite.DomAttr.Type), IconSuite.Expected.SvgMimeType);
  });

  it('covers full combinatorial spread across palettes and uses non-rescaled crescentOrbit geometry', () => {
    const uniqueSvgs = new Set();
    const observedBgColors = new Set();
    let sawCrescentGeometry = false;

    for (
      let seedIndex = IconSuite.Expected.FirstIndex;
      seedIndex < IconSuite.Expected.SpreadSampleCount;
      seedIndex += IconSuite.Expected.SingleCount
    ) {
      const svg = CampaignIcon.renderSvg(`${IconSuite.Sample.SpreadSeedPrefix}${seedIndex}`);
      uniqueSvgs.add(svg);
      const fillMatch = IconSuite.Sample.FillAttrPattern.exec(svg);
      assert.notEqual(fillMatch, null);
      observedBgColors.add(fillMatch[IconSuite.Expected.SecondIndex]);
      if (svg.includes(IconSuite.Expected.CrescentGeometryFragment)) {
        sawCrescentGeometry = true;
      }
      assert.equal(svg.includes(IconSuite.Expected.CollapsedCrescentFragment), false);
    }

    assert.equal(uniqueSvgs.size > IconSuite.Expected.MinUniqueSvgsInSpread, true);
    assert.equal(observedBgColors.size, IconSuite.Expected.PaletteCount);
    assert.equal(sawCrescentGeometry, true);
  });
});
