export class CampaignIcon {
  static DefaultTitle = 'Worlds';
  static DefaultFaviconHref = '/favicon.svg';
  static DefaultStyle = 'celestial';
  static Styles = Object.freeze({
    Celestial: 'celestial',
  });
  static Kind = Object.freeze({
    Default: 'default',
    Procedural: 'procedural',
    Custom: 'custom',
  });
  static Dom = Object.freeze({
    FaviconId: 'app-favicon',
    FaviconSelector: 'link[rel="icon"]',
    BadgeKindAttr: 'data-campaign-icon-kind',
    BadgeStyleAttr: 'data-campaign-icon-style',
  });

  static #Zero = 0;
  static #One = 1;
  static #EmptyText = '';
  static #SigilSalt = '|sigil';
  static #FnvOffsetBasis = 0x811c9dc5;
  static #FnvPrime = 0x01000193;
  static #MixShiftHigh = 16;
  static #MixShiftMid = 13;
  static #MixPrimeA = 0x85ebca6b;
  static #MixPrimeB = 0xc2b2ae35;
  static #MotifBitShift = 4;
  static #AccentBitShift = 4;
  static #SvgMimeType = 'image/svg+xml';
  static #DataUriPrefix = 'data:image/svg+xml;charset=utf-8,';
  static #SvgHeader = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">';
  static #SvgFooter = '</svg>';
  static #HexColorPattern = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  static #NamedColorPattern = /^[a-z]{3,24}$/i;
  static #RelativePathPrefix = '/';
  static #ProtocolRelativePrefix = '//';
  static #UnsafeUrlCharsPattern = /[\u0000-\u001f\u007f\s\\]/;

  static #DomAttr = Object.freeze({
    Id: 'id',
    Rel: 'rel',
    RelIcon: 'icon',
    Href: 'href',
    Type: 'type',
    Src: 'src',
    HeadLinkTag: 'link',
    IdSelectorPrefix: '#',
  });

  static #ErrorText = Object.freeze({
    SeedRequired: 'CampaignIcon seed must be a non-empty string.',
    SvgRequired: 'CampaignIcon svgMarkup must be a non-empty string.',
  });

  static #PaletteSlots = Object.freeze([
    Object.freeze({
      bgToken: '--campaign-icon-0-bg',
      fgToken: '--campaign-icon-0-fg',
      accentToken: '--campaign-icon-0-accent',
      bgFallback: 'indigo',
      fgFallback: 'lavender',
      accentFallback: 'violet',
    }),
    Object.freeze({
      bgToken: '--campaign-icon-1-bg',
      fgToken: '--campaign-icon-1-fg',
      accentToken: '--campaign-icon-1-accent',
      bgFallback: 'darkslategray',
      fgFallback: 'lightcyan',
      accentFallback: 'turquoise',
    }),
    Object.freeze({
      bgToken: '--campaign-icon-2-bg',
      fgToken: '--campaign-icon-2-fg',
      accentToken: '--campaign-icon-2-accent',
      bgFallback: 'saddlebrown',
      fgFallback: 'cornsilk',
      accentFallback: 'gold',
    }),
    Object.freeze({
      bgToken: '--campaign-icon-3-bg',
      fgToken: '--campaign-icon-3-fg',
      accentToken: '--campaign-icon-3-accent',
      bgFallback: 'maroon',
      fgFallback: 'mistyrose',
      accentFallback: 'lightcoral',
    }),
    Object.freeze({
      bgToken: '--campaign-icon-4-bg',
      fgToken: '--campaign-icon-4-fg',
      accentToken: '--campaign-icon-4-accent',
      bgFallback: 'navy',
      fgFallback: 'aliceblue',
      accentFallback: 'cornflowerblue',
    }),
    Object.freeze({
      bgToken: '--campaign-icon-5-bg',
      fgToken: '--campaign-icon-5-fg',
      accentToken: '--campaign-icon-5-accent',
      bgFallback: 'darkgreen',
      fgFallback: 'honeydew',
      accentFallback: 'mediumseagreen',
    }),
    Object.freeze({
      bgToken: '--campaign-icon-6-bg',
      fgToken: '--campaign-icon-6-fg',
      accentToken: '--campaign-icon-6-accent',
      bgFallback: 'sienna',
      fgFallback: 'papayawhip',
      accentFallback: 'coral',
    }),
    Object.freeze({
      bgToken: '--campaign-icon-7-bg',
      fgToken: '--campaign-icon-7-fg',
      accentToken: '--campaign-icon-7-accent',
      bgFallback: 'slategray',
      fgFallback: 'whitesmoke',
      accentFallback: 'lightskyblue',
    }),
  ]);

  static #CelestialFrames = Object.freeze([
    (accent) => `<circle cx="32" cy="32" r="24" fill="none" stroke="${accent}" stroke-width="2.4"/>`,
    (accent) => `<circle cx="32" cy="32" r="25" fill="none" stroke="${accent}" stroke-width="2.2"/><circle cx="32" cy="32" r="20" fill="none" stroke="${accent}" stroke-width="2"/>`,
    (accent) => `<polygon points="22,8 42,8 56,22 56,42 42,56 22,56 8,42 8,22" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linejoin="round"/>`,
    (accent) => `<path d="M9 21 Q9 9 21 9 M43 9 Q55 9 55 21 M55 43 Q55 55 43 55 M21 55 Q9 55 9 43" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round"/>`,
  ]);

  static #CelestialMotifs = Object.freeze([
    (bg, fg, accent) => `<path d="M32 14 L36.5 27.5 L50 32 L36.5 36.5 L32 50 L27.5 36.5 L14 32 L27.5 27.5 Z" fill="${fg}"/><polygon points="32,26 38,32 32,38 26,32" fill="${bg}" stroke="${accent}" stroke-width="2.2"/><path d="M21 21 L25 25 M43 21 L39 25 M43 43 L39 39 M21 43 L25 39" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/>`,
    (bg, fg, accent) => `<path d="M40 17 A17 17 0 1 0 40 47 A15 15 0 0 1 40 17 Z" fill="${fg}"/><ellipse cx="33" cy="32" rx="18" ry="6.5" transform="rotate(-24 33 32)" fill="none" stroke="${accent}" stroke-width="2.4"/><circle cx="43" cy="24" r="3" fill="${accent}" stroke="${bg}" stroke-width="1.5"/>`,
    (bg, fg, accent) => `<circle cx="32" cy="32" r="14" fill="none" stroke="${fg}" stroke-width="2.6"/><ellipse cx="32" cy="32" rx="16" ry="7" transform="rotate(32 32 32)" fill="none" stroke="${accent}" stroke-width="2.2"/><line x1="32" y1="14" x2="32" y2="50" stroke="${fg}" stroke-width="2.2" stroke-linecap="round"/><circle cx="32" cy="32" r="5" fill="${bg}" stroke="${accent}" stroke-width="2.4"/>`,
    (bg, fg, accent) => `<polygon points="32,14 48,23 48,41 32,50 16,41 16,23" fill="none" stroke="${fg}" stroke-width="2.4" stroke-linejoin="round"/><polygon points="32,18 40,32 32,46 24,32" fill="${fg}"/><line x1="32" y1="18" x2="32" y2="46" stroke="${bg}" stroke-width="2.2"/><line x1="24" y1="32" x2="40" y2="32" stroke="${accent}" stroke-width="2.2"/>`,
    (bg, fg, accent) => `<path d="M19 18 L45 18 L45 33 C45 42 32 49 32 49 C32 49 19 42 19 33 Z" fill="${bg}" stroke="${fg}" stroke-width="2.8" stroke-linejoin="round"/><polyline points="24,27 32,34 40,27" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="25,35 32,41 39,35" fill="none" stroke="${fg}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="22" r="2.3" fill="${accent}"/>`,
    (bg, fg, accent) => `<circle cx="32" cy="32" r="8" fill="${fg}" stroke="${accent}" stroke-width="2.4"/><circle cx="32" cy="32" r="3" fill="${bg}"/><path d="M32 14 L32 20 M32 44 L32 50 M14 32 L20 32 M44 32 L50 32" stroke="${fg}" stroke-width="3" stroke-linecap="round"/><path d="M19 19 L23.5 23.5 M45 19 L40.5 23.5 M45 45 L40.5 40.5 M19 45 L23.5 40.5" stroke="${accent}" stroke-width="2.6" stroke-linecap="round"/>`,
    (bg, fg, accent) => `<polygon points="32,14 48,32 32,50 16,32" fill="${bg}" stroke="${fg}" stroke-width="2.8" stroke-linejoin="round"/><polygon points="32,20 42,32 32,44 22,32" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linejoin="round"/><polygon points="32,26 37,32 32,38 27,32" fill="${fg}"/>`,
    (bg, fg, accent) => `<path d="M20 46 L20 30 A12 12 0 0 1 44 30 L44 46" fill="${bg}" stroke="${fg}" stroke-width="3" stroke-linecap="round"/><line x1="16" y1="46" x2="48" y2="46" stroke="${accent}" stroke-width="2.8" stroke-linecap="round"/><path d="M32 24 L34.2 29.8 L40 32 L34.2 34.2 L32 40 L29.8 34.2 L24 32 L29.8 29.8 Z" fill="${accent}"/>`,
  ]);

  static #CelestialAccents = Object.freeze([
    (fg, accent) => `<circle cx="32" cy="9" r="2.4" fill="${accent}"/><circle cx="55" cy="32" r="2.4" fill="${fg}"/><circle cx="32" cy="55" r="2.4" fill="${accent}"/><circle cx="9" cy="32" r="2.4" fill="${fg}"/>`,
    (fg, accent) => `<path d="M14 11 L14 17 M11 14 L17 14 M50 47 L50 53 M47 50 L53 50" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/><path d="M50 11 L50 17 M47 14 L53 14 M14 47 L14 53 M11 50 L17 50" stroke="${fg}" stroke-width="2.2" stroke-linecap="round"/>`,
    (fg, accent) => `<circle cx="15" cy="15" r="2.5" fill="${accent}"/><circle cx="49" cy="49" r="2.5" fill="${accent}"/><circle cx="49" cy="15" r="2.1" fill="${fg}"/><circle cx="15" cy="49" r="2.1" fill="${fg}"/>`,
    (fg, accent) => `<circle cx="25" cy="10" r="2.1" fill="${accent}"/><circle cx="32" cy="8.5" r="2.6" fill="${fg}"/><circle cx="39" cy="10" r="2.1" fill="${accent}"/>`,
  ]);

  static #StyleRenderers = Object.freeze({
    /**
     * @param {{palettes: ReadonlyArray<Readonly<{bg: string, fg: string, accent: string}>>, primaryHash: number, secondaryHash: number}} renderInput
     * @returns {string}
     */
    [CampaignIcon.Styles.Celestial](renderInput) {
      const { palettes, primaryHash, secondaryHash } = renderInput;
      const palette = palettes[primaryHash % palettes.length];
      const motifRenderer = CampaignIcon.#CelestialMotifs[
        (primaryHash >>> CampaignIcon.#MotifBitShift) % CampaignIcon.#CelestialMotifs.length
      ];
      const frameRenderer = CampaignIcon.#CelestialFrames[
        secondaryHash % CampaignIcon.#CelestialFrames.length
      ];
      const accentRenderer = CampaignIcon.#CelestialAccents[
        (secondaryHash >>> CampaignIcon.#AccentBitShift) % CampaignIcon.#CelestialAccents.length
      ];

      const tileMarkup = `<rect x="2" y="2" width="60" height="60" rx="14" fill="${palette.bg}"/>`;
      const frameMarkup = frameRenderer(palette.accent);
      const motifMarkup = motifRenderer(palette.bg, palette.fg, palette.accent);
      const accentMarkup = accentRenderer(palette.fg, palette.accent);

      return `${CampaignIcon.#SvgHeader}${tileMarkup}${frameMarkup}${motifMarkup}${accentMarkup}${CampaignIcon.#SvgFooter}`;
    },
  });

  /**
   * @param {unknown} rawColor
   * @param {string} fallbackColor
   * @returns {string}
   */
  static #sanitizeColor(rawColor, fallbackColor) {
    if (typeof rawColor !== 'string') {
      return fallbackColor;
    }
    const trimmed = rawColor.trim();
    if (CampaignIcon.#HexColorPattern.test(trimmed) || CampaignIcon.#NamedColorPattern.test(trimmed)) {
      return trimmed;
    }
    return fallbackColor;
  }

  /**
   * @param {string} seedText
   * @returns {number}
   */
  static #hashSeed(seedText) {
    let hashValue = CampaignIcon.#FnvOffsetBasis;
    for (let charIndex = CampaignIcon.#Zero; charIndex < seedText.length; charIndex += CampaignIcon.#One) {
      hashValue ^= seedText.charCodeAt(charIndex);
      hashValue = Math.imul(hashValue, CampaignIcon.#FnvPrime);
    }
    hashValue ^= hashValue >>> CampaignIcon.#MixShiftHigh;
    hashValue = Math.imul(hashValue, CampaignIcon.#MixPrimeA);
    hashValue ^= hashValue >>> CampaignIcon.#MixShiftMid;
    hashValue = Math.imul(hashValue, CampaignIcon.#MixPrimeB);
    hashValue ^= hashValue >>> CampaignIcon.#MixShiftHigh;
    return hashValue >>> CampaignIcon.#Zero;
  }

  /**
   * @param {unknown} rawStyle
   * @returns {string}
   */
  static #normalizeStyle(rawStyle) {
    const requestedStyle = typeof rawStyle === 'string'
      ? rawStyle.trim()
      : CampaignIcon.#EmptyText;
    return Object.hasOwn(CampaignIcon.#StyleRenderers, requestedStyle)
      ? requestedStyle
      : CampaignIcon.DefaultStyle;
  }

  /**
   * @returns {ReadonlyArray<string>}
   */
  static listStyles() {
    return Object.freeze(Object.keys(CampaignIcon.#StyleRenderers));
  }

  /**
   * @param {unknown} [campaign]
   * @returns {string}
   */
  static resolveTitle(campaign = null) {
    if (
      campaign !== null &&
      typeof campaign === 'object' &&
      !Array.isArray(campaign) &&
      typeof campaign.title === 'string'
    ) {
      const trimmedTitle = campaign.title.trim();
      if (trimmedTitle.length > CampaignIcon.#Zero) {
        return trimmedTitle;
      }
    }
    return CampaignIcon.DefaultTitle;
  }

  /**
   * @param {Document | null} [documentRef]
   * @param {Window | null} [windowRef]
   * @returns {ReadonlyArray<Readonly<{bg: string, fg: string, accent: string}>>}
   */
  static resolvePalettes(documentRef = null, windowRef = null) {
    const view = windowRef ?? documentRef?.defaultView ?? null;
    const rootElement = documentRef?.documentElement ?? null;
    let computedStyle = null;
    if (
      view !== null &&
      typeof view === 'object' &&
      typeof view.getComputedStyle === 'function' &&
      rootElement !== null
    ) {
      try {
        computedStyle = view.getComputedStyle(rootElement);
      } catch {
        computedStyle = null;
      }
    }

    const canReadProperty =
      computedStyle !== null &&
      typeof computedStyle === 'object' &&
      typeof computedStyle.getPropertyValue === 'function';

    const resolved = CampaignIcon.#PaletteSlots.map((slot) => {
      let rawBg = CampaignIcon.#EmptyText;
      let rawFg = CampaignIcon.#EmptyText;
      let rawAccent = CampaignIcon.#EmptyText;
      if (canReadProperty) {
        try {
          rawBg = computedStyle.getPropertyValue(slot.bgToken);
          rawFg = computedStyle.getPropertyValue(slot.fgToken);
          rawAccent = computedStyle.getPropertyValue(slot.accentToken);
        } catch {
          rawBg = CampaignIcon.#EmptyText;
          rawFg = CampaignIcon.#EmptyText;
          rawAccent = CampaignIcon.#EmptyText;
        }
      }
      return Object.freeze({
        bg: CampaignIcon.#sanitizeColor(rawBg, slot.bgFallback),
        fg: CampaignIcon.#sanitizeColor(rawFg, slot.fgFallback),
        accent: CampaignIcon.#sanitizeColor(rawAccent, slot.accentFallback),
      });
    });

    return Object.freeze(resolved);
  }

  /**
   * @param {string} seed
   * @param {{style?: string, palettes?: ReadonlyArray<{bg: string, fg: string, accent: string}>, documentRef?: Document | null, windowRef?: Window | null}} [options]
   * @returns {string}
   * @throws {TypeError}
   */
  static renderSvg(seed, options = {}) {
    if (typeof seed !== 'string' || seed.trim().length === CampaignIcon.#Zero) {
      throw new TypeError(CampaignIcon.#ErrorText.SeedRequired);
    }

    const normalizedSeed = seed.trim();
    const normalizedOptions = options !== null && typeof options === 'object' ? options : {};
    const { style: optionStyle } = normalizedOptions;
    const styleKey = CampaignIcon.#normalizeStyle(optionStyle);

    let palettes;
    if (Array.isArray(normalizedOptions.palettes) && normalizedOptions.palettes.length > CampaignIcon.#Zero) {
      palettes = Object.freeze(
        normalizedOptions.palettes.map((entry, slotIndex) => {
          const fallbackSlot = CampaignIcon.#PaletteSlots[slotIndex % CampaignIcon.#PaletteSlots.length];
          if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
            return Object.freeze({
              bg: fallbackSlot.bgFallback,
              fg: fallbackSlot.fgFallback,
              accent: fallbackSlot.accentFallback,
            });
          }
          return Object.freeze({
            bg: CampaignIcon.#sanitizeColor(entry.bg, fallbackSlot.bgFallback),
            fg: CampaignIcon.#sanitizeColor(entry.fg, fallbackSlot.fgFallback),
            accent: CampaignIcon.#sanitizeColor(entry.accent, fallbackSlot.accentFallback),
          });
        }),
      );
    } else {
      palettes = CampaignIcon.resolvePalettes(
        normalizedOptions.documentRef ?? null,
        normalizedOptions.windowRef ?? null,
      );
    }

    const primaryHash = CampaignIcon.#hashSeed(normalizedSeed);
    const secondaryHash = CampaignIcon.#hashSeed(`${normalizedSeed}${CampaignIcon.#SigilSalt}`);
    const renderer = CampaignIcon.#StyleRenderers[styleKey];
    return renderer({ palettes, primaryHash, secondaryHash });
  }

  /**
   * @param {string} svgMarkup
   * @returns {string}
   * @throws {TypeError}
   */
  static toDataUri(svgMarkup) {
    if (typeof svgMarkup !== 'string' || svgMarkup.trim().length === CampaignIcon.#Zero) {
      throw new TypeError(CampaignIcon.#ErrorText.SvgRequired);
    }
    return `${CampaignIcon.#DataUriPrefix}${encodeURIComponent(svgMarkup.trim())}`;
  }

  /**
   * @param {unknown} [campaign]
   * @param {{style?: string, palettes?: ReadonlyArray<{bg: string, fg: string, accent: string}>, documentRef?: Document | null, windowRef?: Window | null}} [options]
   * @returns {Readonly<{href: string, kind: string, style: string, seed: string, svg: string | null}>}
   */
  static resolveIcon(campaign = null, options = {}) {
    const normalizedOptions = options !== null && typeof options === 'object' ? options : {};
    const { style: optionStyle } = normalizedOptions;
    const normalizedStyle = CampaignIcon.#normalizeStyle(optionStyle);

    const hasCampaign = campaign !== null && typeof campaign === 'object' && !Array.isArray(campaign);
    const normalizedId = hasCampaign && typeof campaign.id === 'string'
      ? campaign.id.trim()
      : CampaignIcon.#EmptyText;
    const rawIconUrl = hasCampaign && typeof campaign.iconUrl === 'string'
      ? campaign.iconUrl.trim()
      : CampaignIcon.#EmptyText;

    const isSafeRelativeIconUrl =
      rawIconUrl.length > CampaignIcon.#Zero &&
      rawIconUrl.startsWith(CampaignIcon.#RelativePathPrefix) &&
      !rawIconUrl.startsWith(CampaignIcon.#ProtocolRelativePrefix) &&
      !CampaignIcon.#UnsafeUrlCharsPattern.test(rawIconUrl);

    if (isSafeRelativeIconUrl) {
      return Object.freeze({
        href: rawIconUrl,
        kind: CampaignIcon.Kind.Custom,
        style: normalizedStyle,
        seed: normalizedId,
        svg: null,
      });
    }

    if (normalizedId.length > CampaignIcon.#Zero) {
      const svg = CampaignIcon.renderSvg(normalizedId, {
        ...normalizedOptions,
        style: normalizedStyle,
      });
      const href = CampaignIcon.toDataUri(svg);
      return Object.freeze({
        href,
        kind: CampaignIcon.Kind.Procedural,
        style: normalizedStyle,
        seed: normalizedId,
        svg,
      });
    }

    return Object.freeze({
      href: CampaignIcon.DefaultFaviconHref,
      kind: CampaignIcon.Kind.Default,
      style: normalizedStyle,
      seed: CampaignIcon.#EmptyText,
      svg: null,
    });
  }

  /**
   * @param {Document | null} [documentRef]
   * @param {unknown} [campaign]
   * @returns {string}
   */
  static applyTitle(documentRef = null, campaign = null) {
    const title = CampaignIcon.resolveTitle(campaign);
    if (documentRef !== null && typeof documentRef === 'object') {
      documentRef.title = title;
    }
    return title;
  }

  /**
   * @param {{documentRef?: Document | null, windowRef?: Window | null, badgeElement?: Element | null, campaign?: unknown, style?: string}} [options]
   * @returns {Readonly<{href: string, kind: string, style: string, seed: string, svg: string | null}>}
   */
  static applyIcon(options = {}) {
    const normalizedOptions = options !== null && typeof options === 'object' ? options : {};
    const {
      documentRef = null,
      windowRef = null,
      badgeElement = null,
      campaign = null,
      style: iconStyle = CampaignIcon.DefaultStyle,
    } = normalizedOptions;

    const icon = CampaignIcon.resolveIcon(campaign, {
      style: iconStyle,
      documentRef,
      windowRef,
    });

    if (documentRef !== null && typeof documentRef === 'object') {
      const idSelector = `${CampaignIcon.#DomAttr.IdSelectorPrefix}${CampaignIcon.Dom.FaviconId}`;
      let faviconElement =
        (typeof documentRef.getElementById === 'function'
          ? documentRef.getElementById(CampaignIcon.Dom.FaviconId)
          : null) ??
        (typeof documentRef.querySelector === 'function'
          ? documentRef.querySelector(idSelector)
          : null) ??
        (typeof documentRef.querySelector === 'function'
          ? documentRef.querySelector(CampaignIcon.Dom.FaviconSelector)
          : null) ??
        null;

      if (
        faviconElement === null &&
        documentRef.head !== null &&
        documentRef.head !== undefined &&
        typeof documentRef.head.append === 'function' &&
        typeof documentRef.createElement === 'function'
      ) {
        faviconElement = documentRef.createElement(CampaignIcon.#DomAttr.HeadLinkTag);
        if (faviconElement !== null && typeof faviconElement.setAttribute === 'function') {
          faviconElement.setAttribute(CampaignIcon.#DomAttr.Id, CampaignIcon.Dom.FaviconId);
          faviconElement.setAttribute(CampaignIcon.#DomAttr.Rel, CampaignIcon.#DomAttr.RelIcon);
        }
        documentRef.head.append(faviconElement);
      }

      if (faviconElement !== null && typeof faviconElement.setAttribute === 'function') {
        faviconElement.setAttribute(CampaignIcon.#DomAttr.Href, icon.href);
        if (icon.kind === CampaignIcon.Kind.Custom) {
          if (typeof faviconElement.removeAttribute === 'function') {
            faviconElement.removeAttribute(CampaignIcon.#DomAttr.Type);
          }
        } else {
          faviconElement.setAttribute(CampaignIcon.#DomAttr.Type, CampaignIcon.#SvgMimeType);
        }
      }
    }

    if (
      badgeElement !== null &&
      typeof badgeElement === 'object' &&
      typeof badgeElement.setAttribute === 'function'
    ) {
      const { style: resolvedStyle } = icon;
      badgeElement.setAttribute(CampaignIcon.#DomAttr.Src, icon.href);
      badgeElement.setAttribute(CampaignIcon.Dom.BadgeKindAttr, icon.kind);
      badgeElement.setAttribute(CampaignIcon.Dom.BadgeStyleAttr, resolvedStyle);
    }

    return icon;
  }

  /**
   * @param {{documentRef?: Document | null, windowRef?: Window | null, badgeElement?: Element | null, campaign?: unknown, style?: string}} [options]
   * @returns {Readonly<{title: string, href: string, kind: string, style: string, seed: string}>}
   */
  static applyToDocument(options = {}) {
    const normalizedOptions = options !== null && typeof options === 'object' ? options : {};
    const {
      documentRef = null,
      windowRef = null,
      badgeElement = null,
      campaign = null,
      style: iconStyle = CampaignIcon.DefaultStyle,
    } = normalizedOptions;

    const title = CampaignIcon.applyTitle(documentRef, campaign);
    const icon = CampaignIcon.applyIcon({
      documentRef,
      windowRef,
      badgeElement,
      campaign,
      style: iconStyle,
    });

    const { style: resolvedStyle } = icon;
    return Object.freeze({
      title,
      href: icon.href,
      kind: icon.kind,
      style: resolvedStyle,
      seed: icon.seed,
    });
  }
}
