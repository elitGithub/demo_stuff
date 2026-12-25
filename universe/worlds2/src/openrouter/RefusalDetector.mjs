export class RefusalDetector {
  static Settings = Object.freeze({
    Zero: 0,
    EmptyText: '',
    MaxInlineRefusalChars: 600,
    RefusalFinishReasons: Object.freeze([
      'content_filter',
      'safety',
      'prohibited_content',
    ]),
    HttpModerationStatuses: Object.freeze([400, 403, 451]),
    HttpModerationPattern: /content[_ -]?filter|content\s+polic(?:y|ies)|safety[\s_-]*filter|moderation|prohibited[_ -]?content|violates?[^\n]{0,60}usage\s+polic|flagged\s+by[^\n]{0,60}safety|blocked[^\n]{0,60}safety/i,
    InlineQuoteOrActionPrefixPattern: /^["'“‘*<]/,
    InlineRefusalLeadPattern: /^(?:I['’]?m sorry(?:[,.](?:\s*but)?)?\s+|Sorry(?:[,.](?:\s*but)?)?\s+|I apologize(?:[,.](?:\s*but)?)?\s+|As an AI(?: language model)?[,.]?\s+)?(?:I\s+(?:can['’]?t|cannot|won['’]?t|will not|am unable to|am not able to|am not comfortable|don['’]?t feel comfortable|do not feel comfortable|must decline to)|This request\s+(?:cannot|violates)|I['’]?m\s+(?:unable to|not able to|not comfortable))\b/i,
    InlineRefusalReasonPattern: /\b(?:fulfill(?:ing)?|comply(?:ing)? with|assist(?:ing)? with|help(?:ing)? with|continu(?:e|ing)|generat(?:e|ing)|writ(?:e|ing)|creat(?:e|ing)|produc(?:e|ing)|depict(?:ing)?|engag(?:e|ing) in)\b.{0,50}\b(?:this request|that request|your request|explicit|sexual(?:ly)?|erotic|nsfw|adult content|graphic|mature content|scenario|story|scene|roleplay)\b|\b(?:content policy|safety guidelines|usage polic(?:y|ies)|ethical guidelines|sexually explicit|explicit sexual|as an ai)\b/i,
    ClosingXmlTagPattern: /<\/[a-z_][a-z0-9_-]*>/i,
    Reason: Object.freeze({
      ApiRefusalField: 'api_refusal_field',
      FinishReasonFilter: 'finish_reason_filter',
      InlineProseRefusal: 'inline_prose_refusal',
    }),
    Types: Object.freeze({
      String: 'string',
      Object: 'object',
    }),
  });

  /**
   * @param {{finishReason?: string | null, refusalText?: string | null}} [options]
   * @returns {boolean}
   */
  static isApiRefusal(options = {}) {
    const settings = RefusalDetector.Settings;
    if (options === null || typeof options !== settings.Types.Object || Array.isArray(options)) {
      return false;
    }
    const { finishReason = null, refusalText = null } = options;
    if (typeof refusalText === settings.Types.String && refusalText.trim().length > settings.Zero) {
      return true;
    }
    if (
      typeof finishReason === settings.Types.String &&
      settings.RefusalFinishReasons.includes(finishReason.trim().toLowerCase())
    ) {
      return true;
    }
    return false;
  }

  /**
   * @param {number | null} statusCode
   * @param {unknown} rawBodyText
   * @returns {boolean}
   */
  static isHttpModerationError(statusCode, rawBodyText) {
    const settings = RefusalDetector.Settings;
    if (statusCode !== null && !settings.HttpModerationStatuses.includes(statusCode)) {
      return false;
    }
    if (typeof rawBodyText !== settings.Types.String || rawBodyText.trim().length === settings.Zero) {
      return false;
    }
    return settings.HttpModerationPattern.test(rawBodyText);
  }

  /**
   * @param {unknown} text
   * @param {{expectXmlTags?: boolean}} [options]
   * @returns {boolean}
   */
  static isInlineProseRefusal(text, options = {}) {
    const settings = RefusalDetector.Settings;
    if (typeof text !== settings.Types.String) {
      return false;
    }
    const trimmed = text.trim();
    if (trimmed.length === settings.Zero || trimmed.length > settings.MaxInlineRefusalChars) {
      return false;
    }
    if (settings.InlineQuoteOrActionPrefixPattern.test(trimmed)) {
      return false;
    }
    const expectXmlTags =
      options !== null && typeof options === settings.Types.Object && !Array.isArray(options)
        ? Boolean(options.expectXmlTags)
        : false;
    if (expectXmlTags && settings.ClosingXmlTagPattern.test(trimmed)) {
      return false;
    }
    return (
      settings.InlineRefusalLeadPattern.test(trimmed) &&
      settings.InlineRefusalReasonPattern.test(trimmed)
    );
  }

  /**
   * @param {{text?: string, rawText?: string, refusalText?: string | null, finishReason?: string | null, expectXmlTags?: boolean}} [options]
   * @returns {Readonly<{refused: boolean, reason: string | null}>}
   */
  static detect(options = {}) {
    const settings = RefusalDetector.Settings;
    if (options === null || typeof options !== settings.Types.Object || Array.isArray(options)) {
      return Object.freeze({ refused: false, reason: null });
    }
    const {
      text = settings.EmptyText,
      rawText = settings.EmptyText,
      refusalText = null,
      finishReason = null,
      expectXmlTags = false,
    } = options;

    if (typeof refusalText === settings.Types.String && refusalText.trim().length > settings.Zero) {
      return Object.freeze({ refused: true, reason: settings.Reason.ApiRefusalField });
    }
    if (
      typeof finishReason === settings.Types.String &&
      settings.RefusalFinishReasons.includes(finishReason.trim().toLowerCase())
    ) {
      return Object.freeze({ refused: true, reason: settings.Reason.FinishReasonFilter });
    }
    if (RefusalDetector.isInlineProseRefusal(text, { expectXmlTags })) {
      return Object.freeze({ refused: true, reason: settings.Reason.InlineProseRefusal });
    }
    if (
      typeof rawText === settings.Types.String &&
      rawText.length > settings.Zero &&
      rawText !== text &&
      RefusalDetector.isInlineProseRefusal(rawText, { expectXmlTags })
    ) {
      return Object.freeze({ refused: true, reason: settings.Reason.InlineProseRefusal });
    }
    return Object.freeze({ refused: false, reason: null });
  }

  static {
    Object.freeze(this);
  }
}
