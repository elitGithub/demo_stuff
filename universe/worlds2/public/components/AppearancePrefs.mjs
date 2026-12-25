export class AppearancePrefs {
  static Theme = Object.freeze({
    Dark: 'dark',
    Light: 'light',
    Default: 'dark',
    AllValues: Object.freeze(['dark', 'light']),
  });

  static ProseFont = Object.freeze({
    Sans: 'sans',
    Serif: 'serif',
    Default: 'sans',
    AllValues: Object.freeze(['sans', 'serif']),
  });

  static ProseSize = Object.freeze({
    Min: 14,
    Max: 20,
    Step: 1,
    Default: 16,
    AllValues: Object.freeze([14, 15, 16, 17, 18, 19, 20]),
  });

  static StorageKeys = Object.freeze({
    Theme: 'worlds.uiTheme',
    ProseFont: 'worlds.proseFont',
    ProseSize: 'worlds.proseSize',
  });

  static Attr = Object.freeze({
    Theme: 'data-theme',
    ProseFont: 'data-prose-font',
    ProseSize: 'data-prose-size',
  });

  static #Zero = 0;

  /**
   * @returns {Readonly<{theme: string, proseFont: string, proseSize: number}>}
   */
  static defaults() {
    return Object.freeze({
      theme: AppearancePrefs.Theme.Default,
      proseFont: AppearancePrefs.ProseFont.Default,
      proseSize: AppearancePrefs.ProseSize.Default,
    });
  }

  /**
   * @param {unknown} [rawPrefs]
   * @returns {Readonly<{theme: string, proseFont: string, proseSize: number}>}
   */
  static normalize(rawPrefs = null) {
    if (rawPrefs === null || typeof rawPrefs !== 'object' || Array.isArray(rawPrefs)) {
      return AppearancePrefs.defaults();
    }

    const rawTheme = typeof rawPrefs.theme === 'string' ? rawPrefs.theme.trim() : '';
    const theme = AppearancePrefs.Theme.AllValues.includes(rawTheme)
      ? rawTheme
      : AppearancePrefs.Theme.Default;

    const rawFont = typeof rawPrefs.proseFont === 'string' ? rawPrefs.proseFont.trim() : '';
    const proseFont = AppearancePrefs.ProseFont.AllValues.includes(rawFont)
      ? rawFont
      : AppearancePrefs.ProseFont.Default;

    let numericSize = NaN;
    if (typeof rawPrefs.proseSize === 'number') {
      numericSize = rawPrefs.proseSize;
    } else if (typeof rawPrefs.proseSize === 'string') {
      const trimmedSize = rawPrefs.proseSize.trim();
      if (trimmedSize.length > AppearancePrefs.#Zero) {
        numericSize = Number(trimmedSize);
      }
    }

    const proseSize = Number.isFinite(numericSize)
      ? Math.min(
          AppearancePrefs.ProseSize.Max,
          Math.max(AppearancePrefs.ProseSize.Min, Math.round(numericSize)),
        )
      : AppearancePrefs.ProseSize.Default;

    return Object.freeze({
      theme,
      proseFont,
      proseSize,
    });
  }

  /**
   * @param {Storage | null} [storage]
   * @returns {Readonly<{theme: string, proseFont: string, proseSize: number}>}
   */
  static load(storage = null) {
    if (storage === null || typeof storage !== 'object' || typeof storage.getItem !== 'function') {
      return AppearancePrefs.defaults();
    }
    try {
      return AppearancePrefs.normalize({
        theme: storage.getItem(AppearancePrefs.StorageKeys.Theme),
        proseFont: storage.getItem(AppearancePrefs.StorageKeys.ProseFont),
        proseSize: storage.getItem(AppearancePrefs.StorageKeys.ProseSize),
      });
    } catch {
      return AppearancePrefs.defaults();
    }
  }

  /**
   * @param {Storage | null} [storage]
   * @param {unknown} [prefs]
   * @returns {Readonly<{theme: string, proseFont: string, proseSize: number}>}
   */
  static save(storage = null, prefs = null) {
    const normalized = AppearancePrefs.normalize(prefs);
    if (storage !== null && typeof storage === 'object' && typeof storage.setItem === 'function') {
      try {
        storage.setItem(AppearancePrefs.StorageKeys.Theme, normalized.theme);
        storage.setItem(AppearancePrefs.StorageKeys.ProseFont, normalized.proseFont);
        storage.setItem(AppearancePrefs.StorageKeys.ProseSize, String(normalized.proseSize));
      } catch {
        return normalized;
      }
    }
    return normalized;
  }

  /**
   * @param {Document | null} [documentRef]
   * @param {unknown} [prefs]
   * @returns {Readonly<{theme: string, proseFont: string, proseSize: number}>}
   */
  static applyToDocument(documentRef = null, prefs = null) {
    const normalized = AppearancePrefs.normalize(prefs);
    const rootElement = documentRef?.documentElement ?? null;
    if (rootElement !== null && typeof rootElement.setAttribute === 'function') {
      rootElement.setAttribute(AppearancePrefs.Attr.Theme, normalized.theme);
      rootElement.setAttribute(AppearancePrefs.Attr.ProseFont, normalized.proseFont);
      rootElement.setAttribute(AppearancePrefs.Attr.ProseSize, String(normalized.proseSize));
    }
    return normalized;
  }
}
