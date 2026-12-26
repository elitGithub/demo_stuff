import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HttpError } from '../src/http/HttpError.mjs';
import { RequestChecks } from '../src/http/RequestChecks.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const REQUEST_CHECKS_SUITE = Object.freeze({
  Message: 'it broke',
  CustomStatus: 418,
  BadRequest: 400,
  NotFound: 404,
  Labels: Object.freeze([
    Object.freeze([200, 'OK']),
    Object.freeze([201, 'Created']),
    Object.freeze([304, 'Not Modified']),
    Object.freeze([400, 'Bad Request']),
    Object.freeze([404, 'Not Found']),
    Object.freeze([405, 'Method Not Allowed']),
    Object.freeze([409, 'Conflict']),
    Object.freeze([413, 'Payload Too Large']),
    Object.freeze([415, 'Unsupported Media Type']),
    Object.freeze([500, 'Internal Server Error']),
    Object.freeze([503, 'Service Unavailable']),
  ]),
  ContextLabel: 'thing',
  AllowedKeys: Object.freeze(['alpha', 'beta']),
  NonObjectBodies: Object.freeze([null, Object.freeze([]), 'text']),
  MustBeObjectMessage: 'thing must be a plain object.',
  SymbolKeysMessage: 'thing must not contain symbol keys.',
  UnknownKey: 'gamma',
  UnknownKeyMessage: 'Unsupported thing field: gamma',
  IntRule: Object.freeze({ name: 'limit', min: 2, max: 50, defaultValue: 25 }),
  IntMessage: 'limit must be an integer between 2 and 50.',
  RejectedInts: Object.freeze(['1', '51', '1.5', '-1', 'abc', '', ' 5', '5 ', '99999999999999999999']),
  AcceptedInts: Object.freeze([
    Object.freeze(['5', 5]),
    Object.freeze(['007', 7]),
    Object.freeze(['2', 2]),
    Object.freeze(['50', 50]),
  ]),
  CursorQuery: 'after=abc',
  CursorValue: 'abc',
  EmptyCursorQuery: 'after=',
  NotFoundMessage: 'Not found.',
  EmptyListQuery: Object.freeze({ limit: 25, after: null, q: null }),
  FullListQueryText: 'limit=7&after=abc&q=%20Amber%20',
  FullListQuery: Object.freeze({ limit: 7, after: 'abc', q: ' Amber ' }),
  BadLimitQuery: 'limit=0',
  BadLimitAndCursorQuery: 'limit=0&after=',
  AcceptedListLimits: Object.freeze([
    Object.freeze(['', 25]),
    Object.freeze(['limit=1', 1]),
    Object.freeze(['limit=50', 50]),
  ]),
  RejectedListLimits: Object.freeze(['limit=0', 'limit=51', 'limit=', 'limit=many']),
  FoundValues: Object.freeze([undefined, 0, '', false]),
  CharacterName: 'Vessa',
  FiledFactsCard: Object.freeze({ filedFactIds: Object.freeze({}) }),
  FiledFactsMessage: 'card.filedFactIds is not accepted from clients.',
  NameFiller: 'a',
  MaxNameLength: 60,
  One: 1,
  ValidCard: Object.freeze({}),
  NameTooLongMessage: 'Character name exceeds maximum length (60).',
  NarratorNames: Object.freeze(['Narrator', '  Narrator  ']),
  NonObjectStates: Object.freeze([null, Object.freeze([])]),
  SceneStateMessage: 'sceneState must be a plain object.',
  ValidStyle: 'combat',
  ReadBody: Object.freeze({ alpha: 'first', beta: 'second' }),
  MalformedBodyText: '{"alpha":',
  EmptyReadResult: Object.freeze({}),
  PayloadTooLarge: 413,
  SmallMaxBytes: 4,
  TextParam: 'role',
  AbsentTextQuery: 'other=cast',
  BlankTextQueries: Object.freeze(['role=', 'role=%20%20%20']),
  PaddedTextQuery: 'role=%20%20cast%20',
  TrimmedTextValue: 'cast',
  QueryMaxLength: 7,
  QueryTooLongMessage: 'q must be at most 7 characters without control characters.',
  ControlQuery: '\u0001',
  NonBlankStrings: Object.freeze(['a', '  a  ']),
  BlankOrNonStrings: Object.freeze(['', '   ', '\t\n', undefined, null, 5, Object.freeze([]), Object.freeze({})]),
});

const { bodyRequest: createBodyRequest, assertHttpThrow } = RouteTestServer;

/**
 * @param {Promise<unknown>} pending
 * @param {number} statusCode
 * @param {string} message
 * @returns {Promise<void>}
 * @throws {assert.AssertionError}
 */
async function assertHttpReject(pending, statusCode, message) {
  await assert.rejects(pending, { name: Error.name, statusCode, message });
}

describe('HttpError.create', () => {
  it('returns an Error carrying the message and status code', () => {
    const suite = REQUEST_CHECKS_SUITE;

    const error = HttpError.create(suite.CustomStatus, suite.Message);

    assert.ok(error instanceof Error);
    assert.equal(error.message, suite.Message);
    assert.equal(error.statusCode, suite.CustomStatus);
  });
});

describe('HttpStatus.label', () => {
  it('returns the reason phrase of each case and rejects other values', () => {
    const suite = REQUEST_CHECKS_SUITE;
    for (const [statusCode, label] of suite.Labels) {
      assert.equal(HttpStatus.label(statusCode), label);
    }
    assert.throws(() => HttpStatus.label(suite.CustomStatus), RangeError);
  });
});

describe('RequestChecks.queryTooLongMessage', () => {
  it('names the maximum length', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assert.equal(RequestChecks.queryTooLongMessage(suite.QueryMaxLength), suite.QueryTooLongMessage);
  });
});

describe('RequestChecks.isNonBlankString', () => {
  it('accepts a string holding a character and rejects blanks and other values', () => {
    const suite = REQUEST_CHECKS_SUITE;

    for (const value of suite.NonBlankStrings) {
      assert.equal(RequestChecks.isNonBlankString(value), true);
    }
    for (const value of suite.BlankOrNonStrings) {
      assert.equal(RequestChecks.isNonBlankString(value), false);
    }
  });
});

describe('RequestChecks.assertQueryWithinLimit', () => {
  it('accepts an absent query and a query of the maximum length', () => {
    const suite = REQUEST_CHECKS_SUITE;
    const longest = suite.NameFiller.repeat(suite.QueryMaxLength);

    for (const rawQuery of [null, longest]) {
      assert.doesNotThrow(() => RequestChecks.assertQueryWithinLimit(rawQuery, suite.QueryMaxLength));
    }
  });

  it('rejects a longer query and a query holding a control character', () => {
    const suite = REQUEST_CHECKS_SUITE;
    const rejected = [suite.NameFiller.repeat(suite.QueryMaxLength + suite.One), suite.ControlQuery];

    for (const rawQuery of rejected) {
      assertHttpThrow(
        () => RequestChecks.assertQueryWithinLimit(rawQuery, suite.QueryMaxLength),
        suite.BadRequest,
        suite.QueryTooLongMessage,
      );
    }
  });
});

describe('RequestChecks.assertAllowedKeys', () => {
  it('rejects a body that is not a plain object', () => {
    const suite = REQUEST_CHECKS_SUITE;
    for (const body of suite.NonObjectBodies) {
      assertHttpThrow(
        () => RequestChecks.assertAllowedKeys(body, suite.AllowedKeys, suite.ContextLabel),
        suite.BadRequest,
        suite.MustBeObjectMessage,
      );
    }
  });

  it('rejects symbol keys and unknown keys', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assertHttpThrow(
      () => RequestChecks.assertAllowedKeys({ [Symbol(suite.UnknownKey)]: true }, suite.AllowedKeys, suite.ContextLabel),
      suite.BadRequest,
      suite.SymbolKeysMessage,
    );
    assertHttpThrow(
      () => RequestChecks.assertAllowedKeys({ [suite.UnknownKey]: true }, suite.AllowedKeys, suite.ContextLabel),
      suite.BadRequest,
      suite.UnknownKeyMessage,
    );
  });

  it('accepts allowed keys and an empty body', () => {
    const suite = REQUEST_CHECKS_SUITE;
    const [firstKey] = suite.AllowedKeys;

    assert.doesNotThrow(() => RequestChecks.assertAllowedKeys({ [firstKey]: true }, suite.AllowedKeys, suite.ContextLabel));
    assert.doesNotThrow(() => RequestChecks.assertAllowedKeys({}, suite.AllowedKeys, suite.ContextLabel));
  });
});

describe('RequestChecks.readCheckedBody', () => {
  it('returns a valid body with allowed keys', async () => {
    const suite = REQUEST_CHECKS_SUITE;
    const request = createBodyRequest(JSON.stringify(suite.ReadBody));

    const body = await RequestChecks.readCheckedBody(request, suite.AllowedKeys, suite.ContextLabel);

    assert.deepEqual(body, suite.ReadBody);
  });

  it('rejects an unknown key', async () => {
    const suite = REQUEST_CHECKS_SUITE;
    const request = createBodyRequest(JSON.stringify({ [suite.UnknownKey]: true }));

    await assertHttpReject(
      RequestChecks.readCheckedBody(request, suite.AllowedKeys, suite.ContextLabel),
      suite.BadRequest,
      suite.UnknownKeyMessage,
    );
  });

  it('rejects malformed JSON with the read error', async () => {
    const suite = REQUEST_CHECKS_SUITE;
    const request = createBodyRequest(suite.MalformedBodyText);

    await assertHttpReject(
      RequestChecks.readCheckedBody(request, suite.AllowedKeys, suite.ContextLabel),
      suite.BadRequest,
      RouteTestServer.Text.Malformed,
    );
  });

  it('rejects an empty body unless allowEmpty is set', async () => {
    const suite = REQUEST_CHECKS_SUITE;

    await assertHttpReject(
      RequestChecks.readCheckedBody(createBodyRequest(), suite.AllowedKeys, suite.ContextLabel),
      suite.BadRequest,
      RouteTestServer.Text.EmptyBody,
    );
    const body = await RequestChecks.readCheckedBody(
      createBodyRequest(),
      suite.AllowedKeys,
      suite.ContextLabel,
      { allowEmpty: true },
    );
    assert.deepEqual(body, suite.EmptyReadResult);
  });

  it('rejects a body over maxBytes', async () => {
    const suite = REQUEST_CHECKS_SUITE;
    const request = createBodyRequest(JSON.stringify(suite.ReadBody));

    await assertHttpReject(
      RequestChecks.readCheckedBody(request, suite.AllowedKeys, suite.ContextLabel, { maxBytes: suite.SmallMaxBytes }),
      suite.PayloadTooLarge,
      RouteTestServer.Text.TooLarge,
    );
  });
});

describe('RequestChecks.parseIntParam', () => {
  it('returns the default for a missing value and parses values in range', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assert.equal(RequestChecks.parseIntParam(null, suite.IntRule), suite.IntRule.defaultValue);
    for (const [rawValue, parsedValue] of suite.AcceptedInts) {
      assert.equal(RequestChecks.parseIntParam(rawValue, suite.IntRule), parsedValue);
    }
  });

  it('rejects values that are not integers in range', () => {
    const suite = REQUEST_CHECKS_SUITE;
    for (const rawValue of suite.RejectedInts) {
      assertHttpThrow(
        () => RequestChecks.parseIntParam(rawValue, suite.IntRule),
        suite.BadRequest,
        suite.IntMessage,
      );
    }
  });
});

describe('RequestChecks.parseCursorParam', () => {
  it('returns null or the cursor and rejects an empty cursor', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assert.equal(RequestChecks.parseCursorParam(new URLSearchParams()), null);
    assert.equal(RequestChecks.parseCursorParam(new URLSearchParams(suite.CursorQuery)), suite.CursorValue);
    assertHttpThrow(
      () => RequestChecks.parseCursorParam(new URLSearchParams(suite.EmptyCursorQuery)),
      suite.BadRequest,
      RouteTestServer.Text.Cursor,
    );
  });
});

describe('RequestChecks.parseListQuery', () => {
  it('returns the defaults with no parameters and reads each value', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assert.deepEqual(RequestChecks.parseListQuery(new URLSearchParams()), suite.EmptyListQuery);
    assert.deepEqual(
      RequestChecks.parseListQuery(new URLSearchParams(suite.FullListQueryText)),
      suite.FullListQuery,
    );
  });

  it('rejects a bad limit and an empty cursor, the limit first', () => {
    const suite = REQUEST_CHECKS_SUITE;
    const rejected = [
      [suite.BadLimitQuery, RouteTestServer.Text.Limit],
      [suite.EmptyCursorQuery, RouteTestServer.Text.Cursor],
      [suite.BadLimitAndCursorQuery, RouteTestServer.Text.Limit],
    ];
    for (const [query, message] of rejected) {
      assertHttpThrow(
        () => RequestChecks.parseListQuery(new URLSearchParams(query)),
        suite.BadRequest,
        message,
      );
    }
  });
});

describe('RequestChecks.parseListLimit', () => {
  it('returns the default without a limit, accepts the bounds and rejects the rest', () => {
    const suite = REQUEST_CHECKS_SUITE;

    for (const [query, limit] of suite.AcceptedListLimits) {
      assert.equal(RequestChecks.parseListLimit(new URLSearchParams(query)), limit, query);
    }
    for (const query of suite.RejectedListLimits) {
      assertHttpThrow(
        () => RequestChecks.parseListLimit(new URLSearchParams(query)),
        suite.BadRequest,
        RouteTestServer.Text.Limit,
      );
    }
  });
});

describe('RequestChecks.parseOptionalTextParam', () => {
  it('returns null for an absent or blank value and trims a given one', () => {
    const suite = REQUEST_CHECKS_SUITE;

    for (const query of [suite.AbsentTextQuery, ...suite.BlankTextQueries]) {
      assert.equal(RequestChecks.parseOptionalTextParam(new URLSearchParams(query), suite.TextParam), null, query);
    }
    assert.equal(
      RequestChecks.parseOptionalTextParam(new URLSearchParams(suite.PaddedTextQuery), suite.TextParam),
      suite.TrimmedTextValue,
    );
  });
});

describe('RequestChecks.requireFound', () => {
  it('throws for null only', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assertHttpThrow(() => RequestChecks.requireFound(null), suite.NotFound, suite.NotFoundMessage);
    for (const value of suite.FoundValues) {
      assert.equal(RequestChecks.requireFound(value), value);
    }
  });

  it('throws the given message for null', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assertHttpThrow(() => RequestChecks.requireFound(null, suite.Message), suite.NotFound, suite.Message);
  });
});

describe('RequestChecks.requireDeleted', () => {
  it('throws unless deleted, with the default or the given message', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assertHttpThrow(() => RequestChecks.requireDeleted(false), suite.NotFound, suite.NotFoundMessage);
    assertHttpThrow(() => RequestChecks.requireDeleted(false, suite.Message), suite.NotFound, suite.Message);
    assert.doesNotThrow(() => RequestChecks.requireDeleted(true));
  });
});

describe('RequestChecks.assertCharacterIdentity', () => {
  it('accepts an ordinary name and a name of the maximum length', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assert.doesNotThrow(() => RequestChecks.assertCharacterIdentity({ name: suite.CharacterName }));
    assert.doesNotThrow(
      () => RequestChecks.assertCharacterIdentity({ name: suite.NameFiller.repeat(suite.MaxNameLength) }),
    );
  });

  it('rejects client filed facts before the other checks', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assertHttpThrow(
      () => RequestChecks.assertCharacterIdentity({
        card: suite.FiledFactsCard,
        slug: RouteTestServer.Sample.NarratorSlug,
      }),
      suite.BadRequest,
      suite.FiledFactsMessage,
    );
  });

  it('runs the other checks when the card is valid', () => {
    const suite = REQUEST_CHECKS_SUITE;
    const [narratorName] = suite.NarratorNames;

    assertHttpThrow(
      () => RequestChecks.assertCharacterIdentity({
        card: suite.ValidCard,
        slug: RouteTestServer.Sample.NarratorSlug,
      }),
      suite.BadRequest,
      SqliteStore.Settings.SoloMessages.ReservedNarratorSlug,
    );
    assertHttpThrow(
      () => RequestChecks.assertCharacterIdentity({ card: suite.ValidCard, name: narratorName }),
      suite.BadRequest,
      SqliteStore.Settings.SoloMessages.ReservedNarratorName,
    );
    assert.doesNotThrow(
      () => RequestChecks.assertCharacterIdentity({ card: suite.ValidCard, name: suite.CharacterName }),
    );
  });

  it('rejects the reserved slug, an over-long name and the reserved name', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assertHttpThrow(
      () => RequestChecks.assertCharacterIdentity({ slug: RouteTestServer.Sample.NarratorSlug }),
      suite.BadRequest,
      SqliteStore.Settings.SoloMessages.ReservedNarratorSlug,
    );
    assertHttpThrow(
      () => RequestChecks.assertCharacterIdentity({ name: suite.NameFiller.repeat(suite.MaxNameLength + suite.One) }),
      suite.BadRequest,
      suite.NameTooLongMessage,
    );
    for (const name of suite.NarratorNames) {
      assertHttpThrow(
        () => RequestChecks.assertCharacterIdentity({ name }),
        suite.BadRequest,
        SqliteStore.Settings.SoloMessages.ReservedNarratorName,
      );
    }
  });
});

describe('RequestChecks.assertSceneStateObject', () => {
  it('rejects a scene state that is not a plain object and accepts an object', () => {
    const suite = REQUEST_CHECKS_SUITE;
    const { UnknownStyle } = RouteTestServer.Sample;
    for (const sceneState of [...suite.NonObjectStates, UnknownStyle, undefined]) {
      assertHttpThrow(
        () => RequestChecks.assertSceneStateObject(sceneState),
        suite.BadRequest,
        suite.SceneStateMessage,
      );
    }
    assert.doesNotThrow(() => RequestChecks.assertSceneStateObject({ style: UnknownStyle }));
  });
});

describe('RequestChecks.assertPlainObject', () => {
  it('throws 400 with the given message for anything but a plain object', () => {
    const suite = REQUEST_CHECKS_SUITE;
    for (const value of [...suite.NonObjectBodies, undefined]) {
      assertHttpThrow(() => RequestChecks.assertPlainObject(value, suite.Message), suite.BadRequest, suite.Message);
    }
    assert.doesNotThrow(() => RequestChecks.assertPlainObject(suite.ValidCard, suite.Message));
  });
});

describe('RequestChecks.assertSceneStateStyles', () => {
  it('rejects a scene state that is not a plain object', () => {
    const suite = REQUEST_CHECKS_SUITE;
    for (const sceneState of suite.NonObjectStates) {
      assertHttpThrow(
        () => RequestChecks.assertSceneStateStyles(sceneState),
        suite.BadRequest,
        suite.SceneStateMessage,
      );
    }
  });

  it('rejects unknown styles', () => {
    const suite = REQUEST_CHECKS_SUITE;

    const { UnknownStyle } = RouteTestServer.Sample;

    assertHttpThrow(
      () => RequestChecks.assertSceneStateStyles({ pinnedStyle: UnknownStyle }),
      suite.BadRequest,
      RouteTestServer.Text.PinnedStyle,
    );
    assertHttpThrow(
      () => RequestChecks.assertSceneStateStyles({ style: UnknownStyle }),
      suite.BadRequest,
      RouteTestServer.Text.SceneStyle,
    );
  });

  it('accepts a cleared pin, a valid style and an empty state', () => {
    const suite = REQUEST_CHECKS_SUITE;

    assert.doesNotThrow(() => RequestChecks.assertSceneStateStyles({ pinnedStyle: null }));
    assert.doesNotThrow(() => RequestChecks.assertSceneStateStyles({ style: suite.ValidStyle }));
    assert.doesNotThrow(() => RequestChecks.assertSceneStateStyles({}));
  });
});
