import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RequestChecks } from '../src/http/RequestChecks.mjs';
import { WorldStateRequest } from '../src/http/WorldStateRequest.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { WorldStateMigrationService } from '../src/scribe/WorldStateMigrationService.mjs';
import { StorePagination } from '../src/store/StorePagination.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const WORLD_STATE_REQUEST_SUITE = Object.freeze({
  CampaignId: 'campaign-one',
  Character: Object.freeze({ id: 'character-one', name: 'Gamel' }),
  Npc: Object.freeze({ handle: 'guard-one', name: 'Old Guard' }),
  Subject: Object.freeze({ id: 'S1', label: 'The Vault', mergedInto: null }),
  MergedSubject: Object.freeze({ id: 'S2', label: 'The Cellar', mergedInto: 'S1' }),
  Label: 'thing query',
  AllowedParams: Object.freeze(['q', 'page']),
  AllowedQuery: 'q=a&page=1',
  RefusedQuery: 'q=a&bogus=1',
  RefusedParamMessage: 'Unsupported thing query parameter: bogus',
  SearchQuery: '  amber  ',
  TrimmedQuery: 'amber',
  ControlCharacter: '\u0007',
  BogusKind: 'dragon',
  UnknownKey: 'gamma',
  PatchName: 'name',
  KnowerUnknownKeyMessage: 'Unsupported knower field: gamma',
  ToTupleMessage: 'to requires non-empty kind, ref, and label.',
  FromConflictMessage: 'Specify either from or fromKind/fromRef/fromLabel, not both.',
  PaddedRef: ' ref-one ',
  Ref: 'ref-one',
  PaddedLabel: ' Ref One ',
  RefLabel: 'Ref One',
});

const { assertHttpThrow } = RouteTestServer;

const { BlankText, FillCharacter } = RouteTestServer.Sample;

const CONTEXT = Object.freeze({
  characters: Object.freeze([WORLD_STATE_REQUEST_SUITE.Character]),
  encounterNpcs: Object.freeze([WORLD_STATE_REQUEST_SUITE.Npc]),
  subjects: Object.freeze([WORLD_STATE_REQUEST_SUITE.Subject]),
});

const CHARACTER_ENTITY = Object.freeze({
  kind: EntityRefKind.Character,
  ref: WORLD_STATE_REQUEST_SUITE.Character.id,
  label: WORLD_STATE_REQUEST_SUITE.Character.name,
});

const CHARACTER_KNOWER = Object.freeze(RouteTestServer.knowerOf(WORLD_STATE_REQUEST_SUITE.Character));

describe('WorldStateRequest', () => {
  it('rejects bad constructor arguments', () => {
    OptionsContract.assertRejectsBadOptions(
      (options) => new WorldStateRequest(options),
      { store: Object.freeze({}), scribeService: Object.freeze({}), campaignGate: Object.freeze({}) },
    );
  });

  it('loads the characters, the encounter NPCs and the subjects that were not merged', () => {
    const { CampaignId, Character, Npc, Subject, MergedSubject } = WORLD_STATE_REQUEST_SUITE;
    const asked = [];
    const request = new WorldStateRequest({
      store: {
        listAllEncounterNpcs: (campaignId) => {
          asked.push(campaignId);
          return [Npc];
        },
      },
      scribeService: {
        listAllCharacters: (campaignId) => {
          asked.push(campaignId);
          return [Character];
        },
        loadState: (campaignId) => {
          asked.push(campaignId);
          return { state: { subjects: [Subject, MergedSubject] } };
        },
      },
    });

    assert.deepEqual(request.loadWorldStateEntityContext(CampaignId), CONTEXT);
    assert.deepEqual(asked, [CampaignId, CampaignId, CampaignId]);
  });

  it('loads empty lists when the store and the scribe offer no readers', () => {
    const request = new WorldStateRequest({ store: {}, scribeService: {} });

    assert.deepEqual(request.loadWorldStateEntityContext(WORLD_STATE_REQUEST_SUITE.CampaignId), {
      characters: [],
      encounterNpcs: [],
      subjects: [],
    });
  });

  it('resolves knowers by name and by object, trimmed and without repeats', () => {
    const { Character, PaddedRef, Ref, PaddedLabel, RefLabel } = WORLD_STATE_REQUEST_SUITE;
    const knowers = WorldStateRequest.resolveWorldStateKnowers(
      [
        Character.name,
        CHARACTER_KNOWER,
        { knowerKind: EntityRefKind.Subject, knowerRef: PaddedRef, knowerLabel: PaddedLabel },
      ],
      CONTEXT,
    );

    assert.deepEqual(knowers, [
      CHARACTER_KNOWER,
      { knowerKind: EntityRefKind.Subject, knowerRef: Ref, knowerLabel: RefLabel },
    ]);
  });

  it('refuses knowers that are not a list, blank, incomplete or of an unknown kind', () => {
    const { Character, BogusKind, UnknownKey } = WORLD_STATE_REQUEST_SUITE;

    assertHttpThrow(
      () => WorldStateRequest.resolveWorldStateKnowers(Character.name, CONTEXT),
      HttpStatus.BadRequest,
      WorldStateMigrationService.Settings.Messages.InvalidKnowersArray,
    );
    const refused = [
      BlankText,
      null,
      { ...CHARACTER_KNOWER, knowerKind: BogusKind },
      { ...CHARACTER_KNOWER, knowerRef: BlankText },
      { ...CHARACTER_KNOWER, knowerLabel: BlankText },
    ];
    for (const entry of refused) {
      assertHttpThrow(
        () => WorldStateRequest.resolveWorldStateKnowers([entry], CONTEXT),
        HttpStatus.BadRequest,
        RouteTestServer.Text.KnowerEntry,
      );
    }
    assertHttpThrow(
      () => WorldStateRequest.resolveWorldStateKnowers([{ ...CHARACTER_KNOWER, [UnknownKey]: true }], CONTEXT),
      HttpStatus.BadRequest,
      WORLD_STATE_REQUEST_SUITE.KnowerUnknownKeyMessage,
    );
  });

  it('resolves an endpoint from its shorthand or its explicit parts', () => {
    const { Character, PaddedRef, Ref, PaddedLabel, RefLabel } = WORLD_STATE_REQUEST_SUITE;

    assert.deepEqual(
      WorldStateRequest.resolveWorldStateEndpoint({ from: Character.name }, true, CONTEXT),
      CHARACTER_ENTITY,
    );
    assert.deepEqual(
      WorldStateRequest.resolveWorldStateEndpoint(
        { toKind: EntityRefKind.Subject, toRef: PaddedRef, toLabel: PaddedLabel },
        false,
        CONTEXT,
      ),
      { kind: EntityRefKind.Subject, ref: Ref, label: RefLabel },
    );
  });

  it('refuses a missing, doubled or incomplete endpoint and names its side', () => {
    const suite = WORLD_STATE_REQUEST_SUITE;
    const { Character, BogusKind, Ref, RefLabel } = suite;
    const { MissingFrom, MissingTo, FromTuple, ToConflict } = RouteTestServer.Text;
    const kind = EntityRefKind.Subject;
    const refused = [
      [{}, true, MissingFrom],
      [{}, false, MissingTo],
      [{ from: Character.name, fromRef: Ref }, true, suite.FromConflictMessage],
      [{ to: Character.name, toLabel: RefLabel }, false, ToConflict],
      [{ fromKind: BogusKind, fromRef: Ref, fromLabel: RefLabel }, true, FromTuple],
      [{ fromKind: kind, fromRef: BlankText, fromLabel: RefLabel }, true, FromTuple],
      [{ toKind: kind, toRef: Ref, toLabel: BlankText }, false, suite.ToTupleMessage],
      [{ toKind: kind }, false, suite.ToTupleMessage],
    ];

    for (const [payload, isFrom, message] of refused) {
      assertHttpThrow(
        () => WorldStateRequest.resolveWorldStateEndpoint(payload, isFrom, CONTEXT),
        HttpStatus.BadRequest,
        message,
      );
    }
  });

  it('refuses a patch body without any field', async () => {
    const { CampaignId, PatchName, AllowedParams, Label } = WORLD_STATE_REQUEST_SUITE;
    const rawRequest = Object.freeze({});
    const filled = Object.freeze({ [PatchName]: PatchName });
    const bodies = [filled, {}];
    const asked = [];
    const request = new WorldStateRequest({
      campaignGate: {
        readEnsembleCampaignBody: async (...received) => {
          asked.push(received);
          return bodies.shift();
        },
      },
    });

    assert.equal(await request.readPatchBody(CampaignId, rawRequest, AllowedParams, Label), filled);
    await assert.rejects(request.readPatchBody(CampaignId, rawRequest, AllowedParams, Label), {
      name: Error.name,
      statusCode: HttpStatus.BadRequest,
      message: WorldStateRequest.EmptyPatchMessage,
    });
    assert.deepEqual(asked, [
      [CampaignId, rawRequest, AllowedParams, Label],
      [CampaignId, rawRequest, AllowedParams, Label],
    ]);
  });

  it('accepts only the listed query parameters', () => {
    const { AllowedParams, AllowedQuery, RefusedQuery, Label, RefusedParamMessage } = WORLD_STATE_REQUEST_SUITE;

    assert.doesNotThrow(
      () => WorldStateRequest.assertAllowedQueryParams(new URLSearchParams(AllowedQuery), AllowedParams, Label),
    );
    assertHttpThrow(
      () => WorldStateRequest.assertAllowedQueryParams(new URLSearchParams(RefusedQuery), AllowedParams, Label),
      HttpStatus.BadRequest,
      RefusedParamMessage,
    );
  });

  it('trims a search query and refuses a long one or one with a control character', () => {
    const { SearchQuery, TrimmedQuery, ControlCharacter } = WORLD_STATE_REQUEST_SUITE;
    const { MaxQueryLength } = StorePagination.Settings;
    const longest = FillCharacter.repeat(MaxQueryLength);

    assert.equal(WorldStateRequest.validateWorldStateSearchQuery(null), RouteTestServer.Sample.EmptyBody);
    assert.equal(WorldStateRequest.validateWorldStateSearchQuery(SearchQuery), TrimmedQuery);
    assert.equal(WorldStateRequest.validateWorldStateSearchQuery(longest), longest);
    for (const refused of [`${longest}${FillCharacter}`, ControlCharacter]) {
      assertHttpThrow(
        () => WorldStateRequest.validateWorldStateSearchQuery(refused),
        HttpStatus.BadRequest,
        RequestChecks.queryTooLongMessage(MaxQueryLength),
      );
    }
  });
});
