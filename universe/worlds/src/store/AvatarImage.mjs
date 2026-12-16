import { PlainObjectCheck } from './PlainObjectCheck.mjs';

export class AvatarImage {
  static #AllowedMimeTypes = Object.freeze(['image/webp', 'image/jpeg', 'image/png']);

  static Settings = Object.freeze({
    MaxBytes: 256 * 1024,
    SceneImageMaxBytes: 512 * 1024,
    MaxGeneratedBytes: 8 * 1024 * 1024,
    MaxPromptChars: 2000,
    MaxScenePromptChars: 4000,
    AllowedNormalizePromptOptionKeys: Object.freeze(['maxChars']),
    NormalizePromptOptionsLabel: 'normalizePrompt options',
    Zero: 0,
    One: 1,
    MimeCaptureIndex: 1,
    PayloadCaptureIndex: 2,
    Base64BlockSize: 4,
    BadRequestStatus: 400,
    PayloadTooLargeStatus: 413,
    EncodingBase64: 'base64',
    StringType: 'string',
    MimeWebp: 'image/webp',
    MimeJpeg: 'image/jpeg',
    MimePng: 'image/png',
    AllowedMimeTypes: AvatarImage.#AllowedMimeTypes,
    AllowedMimeTypeSet: new Set(AvatarImage.#AllowedMimeTypes),
    StrictBase64Pattern: /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{4}|[A-Za-z0-9+/]{3}=|[A-Za-z0-9+/]{2}==)$/,
    DataUriPattern: /^data:(image\/(?:webp|jpeg|png));base64,(.*)$/i,
    NulBytePattern: /\0/,
    WebpMinLength: 12,
    WebpRiffBytes: Object.freeze([0x52, 0x49, 0x46, 0x46]),
    WebpBrandOffset: 8,
    WebpBrandBytes: Object.freeze([0x57, 0x45, 0x42, 0x50]),
    JpegSignatureBytes: Object.freeze([0xff, 0xd8, 0xff]),
    PngSignatureBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Messages: Object.freeze({
      InvalidMaxBytes: 'maxBytes must be a positive integer.',
      UnsupportedMimeType: 'Avatar image must be WebP, JPEG, or PNG.',
      InvalidBase64: 'Avatar image base64 payload is missing or malformed.',
      PayloadTooLarge: 'Avatar image exceeds maximum allowed byte size.',
      MagicMismatch: 'Avatar image binary header does not match declared MIME type.',
      InvalidDataUri: 'Generated avatar must be a base64 WebP, JPEG, or PNG data URI.',
      PromptType: 'Avatar prompt must be a string.',
      PromptNul: 'Avatar prompt must not contain NUL characters.',
      PromptLength: 'Avatar prompt must be at most 2000 characters.',
      UnknownNormalizeOptionPrefix: 'Unsupported normalizePrompt option: ',
      InvalidMaxChars: 'maxChars must be a positive integer.',
      DynamicPromptLengthPrefix: 'Prompt must be at most ',
      DynamicPromptLengthSuffix: ' characters.',
    }),
  });

  /**
   * @param {unknown} mimeType
   * @returns {boolean}
   */
  static isAllowedMimeType(mimeType) {
    if (typeof mimeType !== AvatarImage.Settings.StringType) {
      return false;
    }
    return AvatarImage.Settings.AllowedMimeTypeSet.has(mimeType.trim().toLowerCase());
  }

  /**
   * @param {unknown} mimeType
   * @param {unknown} buffer
   * @returns {boolean}
   */
  static matchesMagicBytes(mimeType, buffer) {
    const settings = AvatarImage.Settings;
    if (typeof mimeType !== settings.StringType) {
      return false;
    }
    const bytes = Buffer.isBuffer(buffer)
      ? buffer
      : (buffer instanceof Uint8Array ? buffer : null);
    if (bytes === null) {
      return false;
    }
    const normalizedMime = mimeType.trim().toLowerCase();
    if (normalizedMime === settings.MimeWebp) {
      if (bytes.length < settings.WebpMinLength) {
        return false;
      }
      return (
        AvatarImage.#hasBytesAt(bytes, settings.Zero, settings.WebpRiffBytes) &&
        AvatarImage.#hasBytesAt(bytes, settings.WebpBrandOffset, settings.WebpBrandBytes)
      );
    }
    if (normalizedMime === settings.MimeJpeg) {
      if (bytes.length < settings.JpegSignatureBytes.length) {
        return false;
      }
      return AvatarImage.#hasBytesAt(bytes, settings.Zero, settings.JpegSignatureBytes);
    }
    if (normalizedMime === settings.MimePng) {
      if (bytes.length < settings.PngSignatureBytes.length) {
        return false;
      }
      return AvatarImage.#hasBytesAt(bytes, settings.Zero, settings.PngSignatureBytes);
    }
    return false;
  }

  /**
   * @param {unknown} mimeType
   * @param {unknown} dataBase64
   * @param {{maxBytes?: number}} [options]
   * @returns {Readonly<{mimeType: string, imageBlob: Buffer, byteLength: number}>}
   * @throws {RangeError}
   */
  static decodeAndValidate(mimeType, dataBase64, { maxBytes = AvatarImage.Settings.MaxBytes } = {}) {
    const settings = AvatarImage.Settings;
    if (!Number.isInteger(maxBytes) || maxBytes <= settings.Zero) {
      throw AvatarImage.#createRangeError(settings.BadRequestStatus, settings.Messages.InvalidMaxBytes);
    }
    if (!AvatarImage.isAllowedMimeType(mimeType)) {
      throw AvatarImage.#createRangeError(settings.BadRequestStatus, settings.Messages.UnsupportedMimeType);
    }
    const normalizedMime = mimeType.trim().toLowerCase();
    if (
      typeof dataBase64 !== settings.StringType ||
      dataBase64.length === settings.Zero ||
      dataBase64.length % settings.Base64BlockSize !== settings.Zero ||
      !settings.StrictBase64Pattern.test(dataBase64)
    ) {
      throw AvatarImage.#createRangeError(settings.BadRequestStatus, settings.Messages.InvalidBase64);
    }
    const imageBlob = Buffer.from(dataBase64, settings.EncodingBase64);
    if (imageBlob.length === settings.Zero || imageBlob.toString(settings.EncodingBase64) !== dataBase64) {
      throw AvatarImage.#createRangeError(settings.BadRequestStatus, settings.Messages.InvalidBase64);
    }
    if (imageBlob.length > maxBytes) {
      throw AvatarImage.#createRangeError(settings.PayloadTooLargeStatus, settings.Messages.PayloadTooLarge);
    }
    if (!AvatarImage.matchesMagicBytes(normalizedMime, imageBlob)) {
      throw AvatarImage.#createRangeError(settings.BadRequestStatus, settings.Messages.MagicMismatch);
    }
    return Object.freeze({
      mimeType: normalizedMime,
      imageBlob,
      byteLength: imageBlob.length,
    });
  }

  /**
   * @param {unknown} dataUri
   * @param {{maxBytes?: number}} [options]
   * @returns {Readonly<{mimeType: string, dataBase64: string, imageBlob: Buffer, byteLength: number}>}
   * @throws {RangeError}
   */
  static parseDataUri(dataUri, { maxBytes = AvatarImage.Settings.MaxGeneratedBytes } = {}) {
    const settings = AvatarImage.Settings;
    if (typeof dataUri !== settings.StringType) {
      throw AvatarImage.#createRangeError(settings.BadRequestStatus, settings.Messages.InvalidDataUri);
    }
    const match = settings.DataUriPattern.exec(dataUri.trim());
    if (match === null) {
      throw AvatarImage.#createRangeError(settings.BadRequestStatus, settings.Messages.InvalidDataUri);
    }
    const rawMimeType = match[settings.MimeCaptureIndex];
    const dataBase64 = match[settings.PayloadCaptureIndex];
    const decoded = AvatarImage.decodeAndValidate(rawMimeType, dataBase64, { maxBytes });
    return Object.freeze({
      mimeType: decoded.mimeType,
      dataBase64,
      imageBlob: decoded.imageBlob,
      byteLength: decoded.byteLength,
    });
  }

  /**
   * @param {unknown} rawPrompt
   * @param {{maxChars?: number}} [options]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static normalizePrompt(rawPrompt, options = {}) {
    const settings = AvatarImage.Settings;
    PlainObjectCheck.assert(options, settings.NormalizePromptOptionsLabel);
    const allowedSet = new Set(settings.AllowedNormalizePromptOptionKeys);
    for (const optionKey of Object.keys(options)) {
      if (!allowedSet.has(optionKey)) {
        throw new TypeError(`${settings.Messages.UnknownNormalizeOptionPrefix}${optionKey}`);
      }
    }
    const { maxChars = settings.MaxPromptChars } = options;
    if (!Number.isInteger(maxChars) || maxChars <= settings.Zero) {
      throw AvatarImage.#createRangeError(settings.BadRequestStatus, settings.Messages.InvalidMaxChars);
    }
    if (typeof rawPrompt !== settings.StringType) {
      throw new TypeError(settings.Messages.PromptType);
    }
    if (settings.NulBytePattern.test(rawPrompt)) {
      throw AvatarImage.#createRangeError(settings.BadRequestStatus, settings.Messages.PromptNul);
    }
    const trimmedPrompt = rawPrompt.trim();
    if (trimmedPrompt.length > maxChars) {
      const lengthMessage = maxChars === settings.MaxPromptChars
        ? settings.Messages.PromptLength
        : `${settings.Messages.DynamicPromptLengthPrefix}${maxChars}${settings.Messages.DynamicPromptLengthSuffix}`;
      throw AvatarImage.#createRangeError(settings.BadRequestStatus, lengthMessage);
    }
    return trimmedPrompt;
  }

  /**
   * @param {Uint8Array} bytes
   * @param {number} offset
   * @param {ReadonlyArray<number>} expectedBytes
   * @returns {boolean}
   */
  static #hasBytesAt(bytes, offset, expectedBytes) {
    for (let index = AvatarImage.Settings.Zero; index < expectedBytes.length; index += AvatarImage.Settings.One) {
      if (bytes[offset + index] !== expectedBytes[index]) {
        return false;
      }
    }
    return true;
  }

  /**
   * @param {number} statusCode
   * @param {string} message
   * @returns {RangeError}
   */
  static #createRangeError(statusCode, message) {
    const validationError = new RangeError(message);
    validationError.statusCode = statusCode;
    return validationError;
  }
}
