export class DegenerateOutputDetector {
  static Settings = Object.freeze({
    Zero: 0,
    EmptyText: '',
    MinUntaggedChars: 25,
    MaxUntaggedStubWords: 3,
    PlaceholderTokenPattern: /^(?:\[[a-z0-9_./:-]{1,40}(?:\s+[a-z0-9_./:-]{1,20}){0,2}\]|<\|?[a-z0-9_./:-]{1,40}\|?>)(?:\s*(?:\[[a-z0-9_./:-]{1,40}(?:\s+[a-z0-9_./:-]{1,20}){0,2}\]|<\|?[a-z0-9_./:-]{1,40}\|?>))*$/i,
    XmlReplyTagPattern: /<reply(?:\s|>)/i,
    WhitespaceSplitPattern: /\s+/,
    Reason: Object.freeze({
      EmptyVisibleText: 'empty_visible_text',
      PlaceholderToken: 'placeholder_token',
      UntaggedShortStub: 'untagged_short_stub',
    }),
    Types: Object.freeze({
      String: 'string',
      Object: 'object',
    }),
  });

  /**
   * @param {{text?: string, rawText?: string, expectXmlTags?: boolean}} [options]
   * @returns {Readonly<{degenerate: boolean, reason: string | null}>}
   */
  static detect(options = {}) {
    const settings = DegenerateOutputDetector.Settings;
    if (options === null || typeof options !== settings.Types.Object || Array.isArray(options)) {
      return Object.freeze({ degenerate: false, reason: null });
    }
    const {
      text = settings.EmptyText,
      rawText = settings.EmptyText,
      expectXmlTags = false,
    } = options;

    const trimmedText = (typeof text === settings.Types.String ? text : settings.EmptyText).trim();
    const normalizedRaw = typeof rawText === settings.Types.String ? rawText : settings.EmptyText;

    if (trimmedText.length === settings.Zero) {
      return Object.freeze({
        degenerate: true,
        reason: settings.Reason.EmptyVisibleText,
      });
    }

    if (settings.PlaceholderTokenPattern.test(trimmedText)) {
      return Object.freeze({
        degenerate: true,
        reason: settings.Reason.PlaceholderToken,
      });
    }

    if (expectXmlTags === true && !settings.XmlReplyTagPattern.test(normalizedRaw)) {
      const wordCount = trimmedText.split(settings.WhitespaceSplitPattern).length;
      if (trimmedText.length < settings.MinUntaggedChars || wordCount <= settings.MaxUntaggedStubWords) {
        return Object.freeze({
          degenerate: true,
          reason: settings.Reason.UntaggedShortStub,
        });
      }
    }

    return Object.freeze({ degenerate: false, reason: null });
  }

  static {
    Object.freeze(this);
  }
}
