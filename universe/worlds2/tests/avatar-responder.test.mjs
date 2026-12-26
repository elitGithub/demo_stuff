import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { AvatarResponder } from '../src/http/AvatarResponder.mjs';
import { Security } from '../src/http/Security.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';

const AVATAR_RESPONDER_SUITE = Object.freeze({
  CharacterId: 'character-one',
  MimeType: 'image/png',
  ImageText: 'avatar-bytes',
  ImageLength: '12',
  Prompt: 'a face',
  UpdatedAt: '2026-01-01T00:00:00.000Z',
  OtherVersion: '2025-01-01T00:00:00.000Z',
  ETag: '"avatar-character-one-2026-01-01T00:00:00.000Z"',
  OtherETag: '"avatar-character-one-2025-01-01T00:00:00.000Z"',
  WeakPrefix: 'W/',
  Wildcard: '*',
  ListSeparator: ', ',
  VersionParam: 'v',
  Immutable: 'private, max-age=31536000, immutable',
  NoStore: 'no-store',
  CacheControlHeader: 'Cache-Control',
  ContentTypeHeader: 'Content-Type',
  ContentLengthHeader: 'Content-Length',
  ETagHeader: 'ETag',
  IfNoneMatchHeader: 'if-none-match',
  Ok: 200,
  NotModified: 304,
  ServiceUnavailable: 503,
  MissingSecretsPath: path.join(os.tmpdir(), 'worlds-avatar-responder-missing', 'secrets.json'),
  MissingKeys: Object.freeze([null, '   ']),
  ApiKey: 'sk-avatar-responder-key',
  ValidOptions: Object.freeze({
    client: null,
    config: Object.freeze({}),
    modelCatalog: Object.freeze({}),
    store: Object.freeze({}),
    streams: Object.freeze({}),
  }),
});

/**
 * @param {{ifNoneMatch?: string, version?: string}} [conditions]
 * @returns {{status: number, headers: Record<string, string>, body: Buffer | undefined, imageBlob: Buffer}}
 * @throws {TypeError}
 */
function sendAvatar({ ifNoneMatch, version } = {}) {
  const suite = AVATAR_RESPONDER_SUITE;
  const imageBlob = Buffer.from(suite.ImageText);
  const sent = { status: null, headers: null, body: null, imageBlob };
  const searchParams = new URLSearchParams();
  if (version !== undefined) {
    searchParams.set(suite.VersionParam, version);
  }
  new AvatarResponder(suite.ValidOptions).sendAvatarBlob(
    { headers: ifNoneMatch === undefined ? {} : { [suite.IfNoneMatchHeader]: ifNoneMatch } },
    {
      /**
       * @param {number} status
       * @param {Record<string, string>} headers
       * @returns {void}
       */
      writeHead(status, headers) {
        sent.status = status;
        sent.headers = headers;
      },
      /**
       * @param {Buffer} [body]
       * @returns {void}
       */
      end(body) {
        sent.body = body;
      },
    },
    {
      entityId: suite.CharacterId,
      avatar: {
        characterId: suite.CharacterId,
        mimeType: suite.MimeType,
        imageBlob,
        prompt: suite.Prompt,
        updatedAt: suite.UpdatedAt,
      },
      searchParams,
    },
  );
  return sent;
}

/**
 * @param {string | null} envApiKey
 * @returns {AvatarResponder}
 * @throws {TypeError}
 */
function responderWithKey(envApiKey) {
  const suite = AVATAR_RESPONDER_SUITE;
  return new AvatarResponder({
    ...suite.ValidOptions,
    config: Object.freeze({ secretsPath: suite.MissingSecretsPath, envApiKey }),
  });
}

/**
 * @param {string} cacheControl
 * @returns {Record<string, string>}
 */
function fullHeaders(cacheControl) {
  const suite = AVATAR_RESPONDER_SUITE;
  return {
    ...Security.SecurityHeaders,
    [suite.CacheControlHeader]: cacheControl,
    [suite.ContentTypeHeader]: suite.MimeType,
    [suite.ContentLengthHeader]: suite.ImageLength,
    [suite.ETagHeader]: suite.ETag,
  };
}

describe('AvatarResponder.sendAvatarBlob', () => {
  it('sends the bytes with their headers and caches only the current version', () => {
    const suite = AVATAR_RESPONDER_SUITE;
    const cases = [
      [suite.UpdatedAt, suite.Immutable],
      [undefined, suite.NoStore],
      [suite.OtherVersion, suite.NoStore],
    ];

    for (const [version, cacheControl] of cases) {
      const sent = sendAvatar({ version });

      assert.equal(sent.status, suite.Ok);
      assert.equal(sent.body, sent.imageBlob);
      assert.deepEqual(sent.headers, fullHeaders(cacheControl));
    }
  });

  it('answers 304 without a body when If-None-Match matches the ETag', () => {
    const suite = AVATAR_RESPONDER_SUITE;
    const matching = [
      suite.ETag,
      `${suite.WeakPrefix}${suite.ETag}`,
      suite.Wildcard,
      [suite.OtherETag, suite.ETag].join(suite.ListSeparator),
    ];

    for (const ifNoneMatch of matching) {
      const sent = sendAvatar({ ifNoneMatch, version: suite.UpdatedAt });

      assert.equal(sent.status, suite.NotModified);
      assert.equal(sent.body, undefined);
      assert.deepEqual(sent.headers, {
        ...Security.SecurityHeaders,
        [suite.CacheControlHeader]: suite.Immutable,
        [suite.ETagHeader]: suite.ETag,
      });
    }
  });

  it('sends the bytes when If-None-Match carries a different tag', () => {
    const suite = AVATAR_RESPONDER_SUITE;

    const sent = sendAvatar({ ifNoneMatch: suite.OtherETag });

    assert.equal(sent.status, suite.Ok);
    assert.equal(sent.body, sent.imageBlob);
  });
});

describe('AvatarResponder.requireApiKey', () => {
  it('refuses no key and a blank key and accepts a key', () => {
    const suite = AVATAR_RESPONDER_SUITE;

    for (const envApiKey of suite.MissingKeys) {
      const responder = responderWithKey(envApiKey);

      assert.throws(() => responder.requireApiKey(), {
        statusCode: suite.ServiceUnavailable,
        message: AvatarResponder.MissingApiKeyMessage,
      });
    }
    assert.doesNotThrow(() => responderWithKey(suite.ApiKey).requireApiKey());
  });
});

describe('AvatarResponder constructor', () => {
  it('rejects a non-object and an unknown option', () => {
    OptionsContract.assertRejectsBadOptions(
      (options) => new AvatarResponder(options),
      AVATAR_RESPONDER_SUITE.ValidOptions,
    );
  });
});
