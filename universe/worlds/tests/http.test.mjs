import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import { after, describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { BrainRoundEvent } from '../src/brain/BrainRoundEvent.mjs';
import { BrainRoundRequest } from '../src/brain/BrainRoundRequest.mjs';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { WorldsConfig } from '../src/config.mjs';
import { CharacterBrain } from '../src/engine/CharacterBrain.mjs';
import { ContentGuidance } from '../src/engine/ContentGuidance.mjs';
import { Director } from '../src/engine/Director.mjs';
import { PlayerBeatKind } from '../src/engine/enums/PlayerBeatKind.mjs';
import { Narrator } from '../src/engine/Narrator.mjs';
import { PlayerMessageReader } from '../src/engine/PlayerMessageReader.mjs';
import { ProseGuidance } from '../src/engine/ProseGuidance.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { CampaignGeneratorService } from '../src/generator/CampaignGeneratorService.mjs';
import { RateLimiter } from '../src/http/RateLimiter.mjs';
import { Router } from '../src/http/Router.mjs';
import { Security } from '../src/http/Security.mjs';
import { SseStream } from '../src/http/SseStream.mjs';
import { LogLevel } from '../src/logging/LogLevel.mjs';
import { ServerLog } from '../src/logging/ServerLog.mjs';
import { ModelAvailability } from '../src/openrouter/ModelAvailability.mjs';
import { ModelAvailabilityService } from '../src/openrouter/ModelAvailabilityService.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { WorldsServer } from '../src/server.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { CampaignModelSettings } from '../src/store/CampaignModelSettings.mjs';
import { RuleDefaults } from '../src/store/RuleDefaults.mjs';
import { SceneStyleProfile } from '../src/store/SceneStyleProfile.mjs';
import { WorldDefaults } from '../src/store/WorldDefaults.mjs';
import { AmbienceCadence } from '../src/store/enums/AmbienceCadence.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { ContentCeiling } from '../src/store/enums/ContentCeiling.mjs';
import { DirectorInitiative } from '../src/store/enums/DirectorInitiative.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { EntryState } from '../src/store/enums/EntryState.mjs';
import { FindingKind } from '../src/store/enums/FindingKind.mjs';
import { FindingStatus } from '../src/store/enums/FindingStatus.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { HookStatus } from '../src/store/enums/HookStatus.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { ProposalAction } from '../src/store/enums/ProposalAction.mjs';
import { ProposalState } from '../src/store/enums/ProposalState.mjs';
import { PovTightness } from '../src/store/enums/PovTightness.mjs';
import { ProseDensity } from '../src/store/enums/ProseDensity.mjs';
import { ProsePov } from '../src/store/enums/ProsePov.mjs';
import { ProseTense } from '../src/store/enums/ProseTense.mjs';
import { ReasoningEffort } from '../src/store/enums/ReasoningEffort.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from '../src/store/enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../src/store/enums/RelationshipMilestoneWeight.mjs';
import { ReplyLength } from '../src/store/enums/ReplyLength.mjs';
import { RoundCharacterState } from '../src/store/enums/RoundCharacterState.mjs';
import { RoundState } from '../src/store/enums/RoundState.mjs';
import { RuleStage } from '../src/store/enums/RuleStage.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { ShowTell } from '../src/store/enums/ShowTell.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { VocabularyRegister } from '../src/store/enums/VocabularyRegister.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { R2Transport } from '../src/sync/R2Transport.mjs';
import { SyncStatus } from '../src/sync/SyncStatus.mjs';
import { WorldSync } from '../src/sync/WorldSync.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';
import { NarratorMessageShape } from './support/NarratorMessageShape.mjs';

const BrainSlotName = Object.freeze({
  Director: 'director',
  Composer: 'composer',
  Main: 'main',
  Recurring: 'recurring',
  Scribe: 'scribe',
  BrainRound: 'brainRound',
});

const BrainHttp = Object.freeze({
  DeadModel: 'dead/brain',
  FlakyModel: 'flaky/brain',
  OkModel: 'ok/model',
  DeadMain: 'dead/model',
  DefaultTurns: 50,
  MinTurns: 10,
  HugeTurns: Number.MAX_SAFE_INTEGER,
  InvalidTurns: Object.freeze([9, 10.5, '10', null, true, 0, -50]),
  OtherOdds: 9,
  BrainSlot: BrainSlotName.BrainRound,
  MainSlot: BrainSlotName.Main,
  OldSlots: Object.freeze([
    BrainSlotName.Director,
    BrainSlotName.Composer,
    BrainSlotName.Main,
    BrainSlotName.Recurring,
    BrainSlotName.Scribe,
  ]),
  Blank: '',
  MethodGet: 'GET',
  MethodPut: 'PUT',
  SettingsPath: '/api/settings',
  CampaignsPath: '/api/campaigns',
  ConsoleError: 'error',
  PathSeparator: '/',
  RefusedPrefix: 'Refused: the ',
  SlotUses: ' slot uses ',
  PrefixEnd: ', ',
  Status: Object.freeze({ Ok: 200, BadRequest: 400, Conflict: 409 }),
  TurnsRefusal: 'brainRoundTurns must be an integer of at least 10.',
  UnservedRefusal: 'Not saved: the brainRound slot model dead/brain is not served by any OpenRouter provider.',
  UncheckedWarning: 'The brainRound slot model flaky/brain could not be checked: HTTP 500.',
});

const StaticFont = Object.freeze({
  FileName: 'story.woff2',
  UrlPath: '/story.woff2',
  Bytes: 'wOF2',
  ContentType: 'font/woff2',
});

const STREAM_HANDLER_TYPE = 'stream';
const ERROR_HANDLER_TYPE = 'error';

/**
 * @param {string} narrationText
 * @returns {string}
 */
function buildNarratorTaggedText(narrationText) {
  const narratorTag = Narrator.Settings.Tag.Narration;
  return `<${narratorTag}>${narrationText}</${narratorTag}>`;
}

/**
 * @param {{thoughts?: string, reply: string, next?: string | null}} options
 * @returns {string}
 */
function buildBrainTaggedText({ thoughts = '', reply, next = CharacterBrain.Settings.NextNone }) {
  const tagSettings = CharacterBrain.Settings.Tag;
  const parts = [];
  if (thoughts.length > 0) {
    parts.push(`<${tagSettings.Thoughts}>${thoughts}</${tagSettings.Thoughts}>`);
  }
  parts.push(`<${tagSettings.Reply}>${reply}</${tagSettings.Reply}>`);
  if (next !== null) {
    parts.push(`<${tagSettings.Next}>${next}</${tagSettings.Next}>`);
  }
  return parts.join('\n');
}

/**
 * @param {{sceneChanged?: boolean, location: string, day: number, timeLabel: string, sceneType: string, npcLeaves?: readonly string[], npcReturns?: readonly string[], npcRemotes?: readonly string[], offscreenNotes?: Record<string, string>, pacing?: string, responders?: ReadonlyArray<{slug: string, beatGoal: string, reacting?: string}>, narratorDirective?: string, style?: string}} options
 * @returns {string}
 */
function buildTaggedDirectorReply({
  sceneChanged = false,
  location,
  day,
  timeLabel,
  sceneType,
  npcLeaves = [],
  npcReturns = [],
  npcRemotes = [],
  offscreenNotes = {},
  pacing = Director.Settings.Pacing.FocusedOne,
  responders = [],
  narratorDirective = Director.Settings.EmptyText,
  style = SceneStyle.None,
}) {
  const changedFlag = sceneChanged ? Director.Settings.Bool.Yes : Director.Settings.Bool.No;
  const lines = [
    `<scene changed="${changedFlag}">${location} | day ${day} | ${timeLabel} | ${sceneType}</scene>`,
    '<situation>Scene beat in progress.</situation>',
    `<input>${Director.Settings.InputKind.PlayerTag}</input>`,
  ];
  for (const leaveSlug of npcLeaves) {
    lines.push(`<npc_leave handle="${leaveSlug}"/>`);
  }
  for (const returnSlug of npcReturns) {
    lines.push(`<npc_return handle="${returnSlug}"/>`);
  }
  for (const remoteSlug of npcRemotes) {
    lines.push(`<npc_remote handle="${remoteSlug}"/>`);
  }
  for (const [slug, note] of Object.entries(offscreenNotes)) {
    lines.push(`<offscreen to="${slug}">${note}</offscreen>`);
  }
  lines.push('<walkons enter="" leave=""/>');
  lines.push(`<encounter accepted="${Director.Settings.Bool.No}"></encounter>`);
  lines.push(`<pacing>${pacing}</pacing>`);
  lines.push(`<narrator>${narratorDirective}</narrator>`);
  for (const responder of responders) {
    const reactingSlug = responder.reacting ?? Director.Settings.ReactingPlayer;
    lines.push(
      `<direction to="${responder.slug}" reacting="${reactingSlug}">${responder.beatGoal}</direction>`,
    );
  }
  lines.push(`<style>${style}</style>`);
  return lines.join('\n');
}

/**
 * @param {string} text
 * @param {{chunkSize?: number, finishReason?: string, usage?: object}} [options]
 * @returns {ReadableStream<Uint8Array>}
 */
function buildSseResponseStream(
  text,
  {
    chunkSize = 16,
    finishReason = 'stop',
    usage = { prompt_tokens: 60, completion_tokens: 30, cost: 0.001 },
  } = {},
) {
  const encoder = new TextEncoder();
  const frames = [];
  for (let offset = 0; offset < text.length; offset += chunkSize) {
    const slice = text.slice(offset, offset + chunkSize);
    frames.push(`data: ${JSON.stringify({ choices: [{ delta: { content: slice } }] })}\n\n`);
  }
  frames.push(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: finishReason }], usage })}\n\n`);
  frames.push('data: [DONE]\n\n');

  return new ReadableStream({
    start(controller) {
      for (const frame of frames) {
        controller.enqueue(encoder.encode(frame));
      }
      controller.close();
    },
  });
}

/**
 * @param {Array<object | ((context: {payload: object, url: string, init: object, callIndex: number}) => Promise<Response> | Response)>} handlers
 * @param {{store: SqliteStore, apiKeyProvider?: () => string | null}} options
 * @returns {{client: OpenRouterClient, calls: Array<{payload: object}>}}
 */
function createScriptedOpenRouterClient(handlers, { store, apiKeyProvider = () => 'sk-test-http-key-999' }) {
  const queue = [...handlers];
  const calls = [];
  const client = new OpenRouterClient({
    apiKeyProvider,
    retryOptions: {
      delaysMs: [0],
      wait: async () => {},
    },
    onSpend: (spendDto) => store.recordSpend(spendDto),
    fetchImpl: async (url, init) => {
      const wirePayload = JSON.parse(init.body);
      const payload = Array.isArray(wirePayload.messages)
        ? {
            ...wirePayload,
            messages: wirePayload.messages.map((messageEntry) => ({
              ...messageEntry,
              content: OpenRouterClient.flattenMessageContent(messageEntry.content),
            })),
          }
        : wirePayload;
      const callIndex = calls.length;
      calls.push({ payload, wirePayload });
      const entry = queue.shift();
      if (entry === undefined) {
        throw new Error(`Unexpected OpenRouter call #${callIndex}.`);
      }
      if (typeof entry === 'function') {
        return await entry({ payload, url, init, callIndex });
      }
      if (entry.type === 'stream') {
        return new Response(
          buildSseResponseStream(entry.text, entry),
          { status: 200, headers: { 'content-type': 'text/event-stream' } },
        );
      }
      if (entry.type === 'error') {
        return new Response(
          JSON.stringify({ error: { message: entry.message ?? 'Upstream failure' } }),
          { status: entry.status ?? 400, headers: { 'content-type': 'application/json' } },
        );
      }
      const responseText = typeof entry.json === 'object' ? JSON.stringify(entry.json) : String(entry.text ?? '');
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: responseText }, finish_reason: entry.finishReason ?? 'stop' }],
          usage: entry.usage ?? { prompt_tokens: 50, completion_tokens: 25, cost: 0.0005 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    },
  });
  return { client, calls };
}

/**
 * @param {Response} response
 * @returns {Promise<Array<{event: string, data: unknown}>>}
 */
async function readAllSseEvents(response) {
  const text = await response.text();
  const blocks = text.split('\n\n').filter((block) => block.trim().length > 0);
  const events = [];
  for (const block of blocks) {
    let eventName = 'message';
    const dataLines = [];
    for (const line of block.split('\n')) {
      if (line.startsWith('event: ')) {
        eventName = line.slice(7);
      } else if (line.startsWith('data: ')) {
        dataLines.push(line.slice(6));
      }
    }
    if (dataLines.length > 0) {
      events.push({
        event: eventName,
        data: JSON.parse(dataLines.join('\n')),
      });
    }
  }
  return events;
}

/**
 * @param {Headers} headers
 * @returns {void}
 */
function assertSecurityHeaders(headers) {
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('x-frame-options'), 'DENY');
  assert.equal(headers.get('referrer-policy'), 'no-referrer');
  assert.equal(
    headers.get('content-security-policy'),
    "default-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none'; form-action 'none'",
  );
}

/**
 * @param {{envApiKey?: string | null, withPublicDir?: boolean}} [options]
 * @returns {{tempRoot: string, config: object, publicDir: string}}
 */
function createTempEnvironment({ envApiKey = 'sk-env-secret-111', withPublicDir = false } = {}) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-http-test-'));
  const localDir = path.join(tempRoot, 'local');
  const publicDir = path.join(tempRoot, 'public');
  fs.mkdirSync(localDir, { recursive: true, mode: 0o700 });
  if (withPublicDir) {
    fs.mkdirSync(publicDir, { recursive: true });
  }
  const config = Object.freeze({
    port: 0,
    rootDir: tempRoot,
    localDir,
    dbPath: path.join(localDir, 'worlds.sqlite'),
    secretsPath: path.join(localDir, 'secrets.json'),
    syncStatePath: path.join(localDir, 'sync-state.json'),
    conflictsDir: path.join(localDir, 'conflicts'),
    envApiKey,
    r2: null,
  });
  return { tempRoot, config, publicDir };
}

/**
 * @param {{port: number, pathName: string, method?: string, headers?: Record<string, string>, body?: string}} options
 * @returns {Promise<{statusCode: number, headers: import('node:http').IncomingHttpHeaders, bodyText: string}>}
 */
function sendRawHttpRequest({ port, pathName, method = 'GET', headers = {}, body = '' }) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: pathName,
        method,
        headers,
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode ?? 0,
            headers: res.headers,
            bodyText: Buffer.concat(chunks).toString('utf8'),
          });
        });
      },
    );
    req.on('error', reject);
    if (body.length > 0) {
      req.write(body);
    }
    req.end();
  });
}

describe('HTTP Security, RateLimiter, and SseStream primitives', () => {
  it('validates loopback Host, Origin, constant-time CSRF, and secret redaction strictly', () => {
    assert.equal(Security.MaxBodyBytes, 262144);
    assert.equal(Security.isValidLoopbackHost('127.0.0.1:8768', 8768), true);
    assert.equal(Security.isValidLoopbackHost('LOCALHOST:8768', 8768), true);
    assert.equal(Security.isValidLoopbackHost('evil.example:8768', 8768), false);
    assert.equal(Security.isValidLoopbackHost('localhost.evil.example:8768', 8768), false);
    assert.equal(Security.isValidLoopbackHost('0.0.0.0:8768', 8768), false);
    assert.equal(Security.isValidLoopbackHost('localhost.:8768', 8768), false);
    assert.equal(Security.isValidLoopbackHost('127.0.0.1:8769', 8768), false);
    assert.equal(Security.isValidLoopbackHost('127.0.0.1', 8768), false);
    assert.equal(Security.isValidLoopbackHost(undefined, 8768), false);

    assert.equal(Security.isValidLoopbackOrigin('http://127.0.0.1:8768', 8768), true);
    assert.equal(Security.isValidLoopbackOrigin('http://localhost:8768', 8768), true);
    assert.equal(Security.isValidLoopbackOrigin('https://127.0.0.1:8768', 8768), false);
    assert.equal(Security.isValidLoopbackOrigin('http://127.0.0.1:8768/', 8768), false);
    assert.equal(Security.isValidLoopbackOrigin('http://evil.example:8768', 8768), false);
    assert.equal(Security.isValidLoopbackOrigin(undefined, 8768), false);

    const token = Security.generateCsrfToken();
    assert.equal(token.length, 64);
    assert.equal(Security.isValidCsrfToken(token, token), true);
    assert.equal(Security.isValidCsrfToken(`${token}x`, token), false);
    assert.equal(Security.isValidCsrfToken('', ''), false);
    assert.equal(Security.isValidCsrfToken(undefined, token), false);

    assert.equal(Security.redactSecret('Failed with sk-abc and sk-abc', 'sk-abc'), 'Failed with [REDACTED] and [REDACTED]');
    assert.equal(Security.redactSecret('No leak', ''), 'No leak');
  });

  it('builds stream abort errors with the abort name, the given message and the stream status code', () => {
    for (const streamMessage of [Security.Settings.StreamAbortedMessage, Security.Settings.StreamClosedMessage]) {
      const streamError = Security.createStreamAbortError(streamMessage);
      assert.equal(streamError instanceof AbortError, true);
      assert.equal(streamError.name, AbortError.Settings.Name);
      assert.equal(streamError.message, streamMessage);
      assert.equal(streamError.statusCode, Security.Settings.StreamAbortStatusCode);
    }
  });

  it('enforces RateLimiter sliding windows, lazy pruning, and Retry-After bounds', () => {
    let fakeNow = 100_000;
    const limiter = new RateLimiter({
      nowProvider: () => fakeNow,
      windowMs: 60_000,
      llmLimit: 3,
      apiLimit: 5,
    });

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const result = limiter.consume('llm', '127.0.0.1');
      assert.equal(result.allowed, true);
      assert.equal(result.remaining, 3 - attempt);
    }

    const blocked = limiter.consume('llm', '127.0.0.1');
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.remaining, 0);
    assert.equal(blocked.retryAfterSeconds, 60);

    const apiResult = limiter.consume('api', '127.0.0.1');
    assert.equal(apiResult.allowed, true);
    assert.equal(apiResult.remaining, 4);

    fakeNow += 60_000;
    const afterWindow = limiter.consume('llm', '127.0.0.1');
    assert.equal(afterWindow.allowed, true);
    assert.equal(afterWindow.remaining, 2);

    assert.throws(() => limiter.consume('unknown'), RangeError);
  });

  it('rejects directory traversal, malformed encodings, and symlink escapes in resolveStaticFile', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-static-test-'));
    try {
      const publicDir = path.join(tempDir, 'public');
      const outsideFile = path.join(tempDir, 'secret.txt');
      fs.mkdirSync(publicDir, { recursive: true });
      fs.writeFileSync(outsideFile, 'top-secret', 'utf8');
      fs.writeFileSync(path.join(publicDir, 'app.css'), 'body { color: inherit; }', 'utf8');
      fs.symlinkSync(outsideFile, path.join(publicDir, 'escape.txt'));
      fs.writeFileSync(path.join(publicDir, StaticFont.FileName), StaticFont.Bytes, 'utf8');

      const validAsset = Security.resolveStaticFile(publicDir, '/app.css');
      assert.notEqual(validAsset, null);
      assert.equal(validAsset.contentType, 'text/css; charset=utf-8');

      const fontAsset = Security.resolveStaticFile(publicDir, StaticFont.UrlPath);
      assert.notEqual(fontAsset, null);
      assert.equal(fontAsset.contentType, StaticFont.ContentType);

      assert.equal(Security.resolveStaticFile(publicDir, '/../secret.txt'), null);
      assert.equal(Security.resolveStaticFile(publicDir, '/%2e%2e/secret.txt'), null);
      assert.equal(Security.resolveStaticFile(publicDir, '/%ZZ'), null);
      assert.equal(Security.resolveStaticFile(publicDir, '/..%5csecret.txt'), null);
      assert.equal(Security.resolveStaticFile(publicDir, '/secret%00.txt'), null);
      assert.equal(Security.resolveStaticFile(publicDir, '/escape.txt'), null);
      assert.equal(Security.resolveStaticFile(publicDir, '/'), null);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('never triggers SseStream abort on request.close and cleans up listeners on end()', () => {
    const reqListeners = new Map();
    const resListeners = new Map();
    const fakeReq = {
      /**
       * @param {string} eventName
       * @param {Function} handler
       * @returns {void}
       */
      on(eventName, handler) {
        reqListeners.set(eventName, handler);
      },
      /**
       * @param {string} eventName
       * @param {Function} handler
       * @returns {void}
       */
      off(eventName, handler) {
        if (reqListeners.get(eventName) === handler) {
          reqListeners.delete(eventName);
        }
      },
    };
    const fakeRes = {
      writableEnded: false,
      destroyed: false,
      /**
       * @param {string} eventName
       * @param {Function} handler
       * @returns {void}
       */
      on(eventName, handler) {
        resListeners.set(eventName, handler);
      },
      /**
       * @param {string} eventName
       * @param {Function} handler
       * @returns {void}
       */
      off(eventName, handler) {
        if (resListeners.get(eventName) === handler) {
          resListeners.delete(eventName);
        }
      },
      /**
       * @returns {void}
       */
      writeHead() {},
      /**
       * @returns {void}
       */
      flushHeaders() {},
      /**
       * @returns {void}
       */
      write() {},
      /**
       * @returns {void}
       */
      end() {
        this.writableEnded = true;
      },
    };

    const sse = new SseStream({ request: fakeReq, response: fakeRes });
    assert.equal(reqListeners.has('close'), false);
    assert.equal(reqListeners.has('aborted'), true);
    assert.equal(resListeners.has('close'), true);

    sse.open();
    assert.equal(sse.signal.aborted, false);
    sse.end();
    resListeners.get('close')?.();
    assert.equal(sse.signal.aborted, false);
    assert.equal(reqListeners.size, 0);
    assert.equal(resListeners.size, 0);
  });
});

describe('Hardened WorldsServer HTTP security, body limits, rate limits, and redaction', () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  it('blocks non-loopback Host, bad Origin/CSRF, static escapes, oversized bodies (Content-Length & chunked), and rate limits', async () => {
    const env = createTempEnvironment({ withPublicDir: true });
    const outsideSecret = path.join(env.tempRoot, 'outside.txt');
    fs.writeFileSync(outsideSecret, 'do-not-serve', 'utf8');
    fs.writeFileSync(path.join(env.publicDir, 'styles.css'), 'main { display: block; }\n', 'utf8');
    fs.symlinkSync(outsideSecret, path.join(env.publicDir, 'symlink.txt'));

    const store = new SqliteStore(env.config.dbPath);
    const { client } = createScriptedOpenRouterClient([], { store });
    const rateLimiter = new RateLimiter({ llmLimit: 2, apiLimit: 6, windowMs: 60_000 });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      rateLimiter,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const baseHeaders = {
      origin: started.url,
      'x-worlds-csrf': started.csrfToken,
      'content-type': 'application/json',
    };

    const validHome = await fetch(`${started.url}/`);
    assert.equal(validHome.status, 200);
    assertSecurityHeaders(validHome.headers);
    const homeHtml = await validHome.text();
    assert.ok(homeHtml.includes(`<meta name="worlds-csrf" content="${started.csrfToken}">`));

    const validStatic = await fetch(`${started.url}/styles.css`);
    assert.equal(validStatic.status, 200);
    assertSecurityHeaders(validStatic.headers);

    for (const evilHost of [
      `evil.example:${started.port}`,
      `localhost.evil.example:${started.port}`,
      `0.0.0.0:${started.port}`,
      `localhost.:${started.port}`,
      `127.0.0.1:${started.port === 8768 ? 8769 : 8768}`,
    ]) {
      const hostRes = await sendRawHttpRequest({
        port: started.port,
        pathName: '/api/health',
        headers: { Host: evilHost },
      });
      assert.equal(hostRes.statusCode, 403);
      assert.equal(hostRes.bodyText.includes(evilHost), false);
      assert.equal(hostRes.headers['cache-control'], 'no-store');
      assert.equal(hostRes.headers['x-content-type-options'], 'nosniff');
    }

    const getRootEvilHost = await sendRawHttpRequest({
      port: started.port,
      pathName: '/',
      headers: { Host: `evil.example:${started.port}` },
    });
    assert.equal(getRootEvilHost.statusCode, 403);

    for (const traversalPath of ['/../local/worlds.sqlite', '/%2e%2e/local/worlds.sqlite', '/symlink.txt']) {
      const escaped = await fetch(`${started.url}${traversalPath}`);
      assert.ok(escaped.status === 403 || escaped.status === 404);
      assertSecurityHeaders(escaped.headers);
    }

    const noCsrfRes = await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers: { origin: started.url, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Blocked' }),
    });
    assert.equal(noCsrfRes.status, 403);
    assertSecurityHeaders(noCsrfRes.headers);

    const wrongCsrfRes = await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers: { origin: started.url, 'x-worlds-csrf': '0'.repeat(64), 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Blocked' }),
    });
    assert.equal(wrongCsrfRes.status, 403);

    const foreignOriginRes = await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers: { origin: `http://evil.example:${started.port}`, 'x-worlds-csrf': started.csrfToken, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Blocked' }),
    });
    assert.equal(foreignOriginRes.status, 403);

    const oversizedPayload = JSON.stringify({ title: 'X'.repeat(Security.MaxBodyBytes + 100) });
    const tooLargeByHeader = await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers: baseHeaders,
      body: oversizedPayload,
    });
    assert.equal(tooLargeByHeader.status, 413);
    assertSecurityHeaders(tooLargeByHeader.headers);

    const chunkedStream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        controller.enqueue(encoder.encode('{"title":"'));
        const halfPayload = 'A'.repeat(150 * 1024);
        controller.enqueue(encoder.encode(halfPayload));
        controller.enqueue(encoder.encode(halfPayload));
        controller.enqueue(encoder.encode('"}'));
        controller.close();
      },
    });
    const tooLargeChunked = await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers: baseHeaders,
      duplex: 'half',
      body: chunkedStream,
    });
    assert.equal(tooLargeChunked.status, 413);
    assertSecurityHeaders(tooLargeChunked.headers);

    const llmUrl = `${started.url}/api/campaigns/missing-camp/turns`;
    for (let count = 0; count < 2; count += 1) {
      const llmProbe = await fetch(llmUrl, {
        method: 'POST',
        headers: baseHeaders,
        body: JSON.stringify({ text: 'hello' }),
      });
      assert.equal(llmProbe.status, 404);
    }
    const rateLimitedLlm = await fetch(llmUrl, {
      method: 'POST',
      headers: baseHeaders,
      body: oversizedPayload,
    });
    assert.equal(rateLimitedLlm.status, 429);
    assert.ok(Number.parseInt(rateLimitedLlm.headers.get('retry-after'), 10) >= 1);

    for (let count = 0; count < 4; count += 1) {
      const apiProbe = await fetch(`${started.url}/api/health`);
      assert.equal(apiProbe.status, 200);
    }
    const rateLimitedApi = await fetch(`${started.url}/api/health`);
    assert.equal(rateLimitedApi.status, 429);
    assert.ok(Number.parseInt(rateLimitedApi.headers.get('retry-after'), 10) >= 1);
  });

  it('enforces PUT /api/settings write-last atomicity and redacts OpenRouter API key everywhere', async () => {
    const env = createTempEnvironment({ envApiKey: 'sk-env-secret-111' });
    const store = new SqliteStore(env.config.dbPath);
    const leakedErrorKey = 'sk-override-secret-222';
    const { client } = createScriptedOpenRouterClient([
      {
        type: 'error',
        status: 401,
        message: `Unauthorized key ${leakedErrorKey} rejected by upstream`,
      },
    ], {
      store,
      apiKeyProvider: () => WorldsConfig.resolveApiKey(env.config).key,
    });

    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      origin: started.url,
      'x-worlds-csrf': started.csrfToken,
      'content-type': 'application/json',
    };

    const initialSettingsRes = await fetch(`${started.url}/api/settings`);
    assert.equal(initialSettingsRes.status, 200);
    const initialSettingsText = await initialSettingsRes.text();
    assert.equal(initialSettingsText.includes('sk-env-secret-111'), false);
    const initialSettings = JSON.parse(initialSettingsText);
    assert.deepEqual(initialSettings.apiKey, { configured: true, source: 'env' });

    const invalidAtomicRes = await fetch(`${started.url}/api/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        publicOdds: -5,
        openRouterApiKey: leakedErrorKey,
      }),
    });
    assert.equal(invalidAtomicRes.status, 400);
    assert.equal(fs.existsSync(env.config.secretsPath), false);
    assert.equal((await invalidAtomicRes.text()).includes(leakedErrorKey), false);

    const whitespaceKeyRes = await fetch(`${started.url}/api/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        openRouterApiKey: 'sk-bad key with spaces',
      }),
    });
    assert.equal(whitespaceKeyRes.status, 400);
    assert.equal(fs.existsSync(env.config.secretsPath), false);

    const nonByteKeyRes = await fetch(`${started.url}/api/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        openRouterApiKey: 'sk-bad-\u2603',
      }),
    });
    assert.equal(nonByteKeyRes.status, 400);

    const validUpdateRes = await fetch(`${started.url}/api/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        models: {
          director: 'openrouter/dir',
          composer: 'openrouter/comp',
          main: 'openrouter/main',
          recurring: 'openrouter/rec',
          scribe: 'openrouter/scribe',
          muse: 'openrouter/muse',
        },
        publicOdds: 0,
        privateOdds: 0,
        scribeInterval: 0,
        pedantEnabled: false,
        dailyWarnUsd: 5.5,
        openRouterApiKey: leakedErrorKey,
      }),
    });
    assert.equal(validUpdateRes.status, 200);
    const updatedText = await validUpdateRes.text();
    assert.equal(updatedText.includes(leakedErrorKey), false);
    assert.equal(updatedText.includes('sk-env-secret-111'), false);
    const updatedJson = JSON.parse(updatedText);
    assert.deepEqual(updatedJson.apiKey, { configured: true, source: 'secrets' });
    assert.equal(WorldsConfig.resolveApiKey(env.config).key, leakedErrorKey);

    const campaignRes = await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Secret Leak Check' }),
    });
    const campaign = await campaignRes.json();

    const sseErrorRes = await fetch(`${started.url}/api/campaigns/${campaign.id}/turns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'Hello.', mode: TurnMode.Normal }),
    });
    assert.equal(sseErrorRes.status, 200);
    const sseEvents = await readAllSseEvents(sseErrorRes);
    const errorEvent = sseEvents.find((item) => item.event === 'error');
    assert.ok(errorEvent !== undefined);
    assert.equal(errorEvent.data.message.includes(leakedErrorKey), false);
    assert.equal(errorEvent.data.message.includes('[REDACTED]'), true);

    const clearKeyRes = await fetch(`${started.url}/api/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ openRouterApiKey: null }),
    });
    assert.equal(clearKeyRes.status, 200);
    const clearedJson = await clearKeyRes.json();
    assert.deepEqual(clearedJson.apiKey, { configured: true, source: 'env' });

    const healthRes = await fetch(`${started.url}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthText = await healthRes.text();
    assert.equal(healthText.includes('sk-env-secret-111'), false);
    assert.equal(healthText.includes(leakedErrorKey), false);
  });
});

describe('Full REST & SSE lifecycle, concurrency, Scribe sync, and client disconnect abort', () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  it('executes complete campaign -> cast -> SSE turn -> 409 lock -> regenerate -> edit -> memory -> tell -> muse -> findings -> delete -> sync lifecycle', async () => {
    const env = createTempEnvironment({ envApiKey: 'sk-e2e-test-key' });
    const store = new SqliteStore(env.config.dbPath);

    let holdDirectorGate = null;
    const directorWaitingPromise = new Promise((resolve) => {
      holdDirectorGate = resolve;
    });
    let releaseTurnGate = null;
    const turnBarrierPromise = new Promise((resolve) => {
      releaseTurnGate = resolve;
    });

    const { client } = createScriptedOpenRouterClient([
      async () => {
        holdDirectorGate();
        await turnBarrierPromise;
        return new Response(
          JSON.stringify({
            choices: [{
              message: {
                content: buildTaggedDirectorReply({
                  location: 'Harbor Inn',
                  day: 1,
                  timeLabel: 'Morning',
                  sceneType: SceneType.Private,
                  presentSlugs: ['frost', 'lize'],
                  offscreenNotes: { collette: 'in the library' },
                  pacing: Director.Settings.Pacing.FocusedOne,
                  responders: [{ slug: 'lize', beatGoal: 'Answer Frost quietly.' }],
                  narratorDirective: 'Keep it quiet.',
                }),
              },
              finish_reason: 'stop',
            }],
            usage: { prompt_tokens: 100, completion_tokens: 40, cost: 0.002 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      },
      {
        type: STREAM_HANDLER_TYPE,
        text: buildNarratorTaggedText('Lantern light flickered.'),
      },
      {
        type: STREAM_HANDLER_TYPE,
        text: buildBrainTaggedText({
          thoughts: 'Keep the key secret.',
          reply: '*Lize leaned over the table.*\nI kept the cellar key safe.',
          next: CharacterBrain.Settings.NextNone,
        }),
      },
      {
        text: buildTaggedDirectorReply({
          location: 'Harbor Inn',
          day: 1,
          timeLabel: 'Morning',
          sceneType: SceneType.Private,
          presentSlugs: ['frost', 'lize'],
          offscreenNotes: { collette: 'in the library' },
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Speak softly.' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      {
        type: STREAM_HANDLER_TYPE,
        text: buildBrainTaggedText({
          thoughts: 'Still careful.',
          reply: '*Lize tapped the table.*\nNobody else saw the silver lock.',
          next: CharacterBrain.Settings.NextNone,
        }),
      },
      {
        text: [
          '=== FACTS',
          'Lize | belonging | keeps the cellar key | scene | #2',
          'Lize | relation to Frost | trusts him with the cellar key | #2',
          '=== THREADS',
          'OPEN | Unlock the old cellar door | #2',
        ].join('\n'),
      },
      {
        text: [
          '=== FACTS',
          'Lize | belonging | keeps the cellar key | scene | #2',
          'Lize | relation to Frost | trusts him with the cellar key | #2',
          '=== THREADS',
          'OPEN | Unlock the old cellar door | #2',
        ].join('\n'),
      },
      {
        text: [
          '=== FACTS',
          'Lize Vance | trait | never leaves the inn unarmed | #2',
        ].join('\n'),
      },
      {
        text: '<suggestion>Narrator: A sudden knock echoed from the cellar stairs below.</suggestion>',
      },
    ], { store });

    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const rootRes = await fetch(`${started.url}/`);
    assert.equal(rootRes.status, 200);
    const rootHtml = await rootRes.text();
    const csrfMatch = /<meta name="worlds-csrf" content="([a-f0-9]+)">/.exec(rootHtml);
    assert.ok(csrfMatch !== null);
    const csrf = csrfMatch[1];

    const headers = {
      origin: started.url,
      'x-worlds-csrf': csrf,
      'content-type': 'application/json',
    };

    const settingsRes = await fetch(`${started.url}/api/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        models: {
          director: 'openrouter/director',
          composer: 'openrouter/composer',
          main: 'openrouter/main',
          recurring: 'openrouter/recurring',
          scribe: 'openrouter/scribe',
          muse: 'openrouter/muse',
        },
        publicOdds: 0,
        privateOdds: 0,
        scribeInterval: 0,
        pedantEnabled: false,
      }),
    });
    assert.equal(settingsRes.status, 200);

    const createCamp1 = await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'First Chronicle', premise: 'Fictional harbor mystery.' }),
    });
    assert.equal(createCamp1.status, 201);
    const campaign1 = await createCamp1.json();

    const createCamp2 = await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Second Chronicle' }),
    });
    assert.equal(createCamp2.status, 201);
    const campaign2 = await createCamp2.json();

    const page1Res = await fetch(`${started.url}/api/campaigns?limit=1`);
    assert.equal(page1Res.status, 200);
    const page1 = await page1Res.json();
    assert.equal(page1.total, 2);
    assert.equal(page1.items.length, 1);
    assert.notEqual(page1.nextCursor, null);

    const page2Res = await fetch(`${started.url}/api/campaigns?limit=1&after=${encodeURIComponent(page1.nextCursor)}`);
    const page2 = await page2Res.json();
    assert.equal(page2.items.length, 1);
    assert.equal(page2.nextCursor, null);

    const badQueryRes = await fetch(`${started.url}/api/campaigns?limit=abc`);
    assert.equal(badQueryRes.status, 400);

    const deleteCamp2 = await fetch(`${started.url}/api/campaigns/${campaign2.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(deleteCamp2.status, 200);
    assert.deepEqual(await deleteCamp2.json(), { deleted: true });

    const frostRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'frost',
        name: 'Frost',
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      }),
    });
    assert.equal(frostRes.status, 201);
    const frost = await frostRes.json();

    const lizeRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'lize',
        name: 'Lize',
        aliases: ['Liz'],
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      }),
    });
    assert.equal(lizeRes.status, 201);
    const lize = await lizeRes.json();

    const colletteRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'collette',
        name: 'Collette',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Amber,
      }),
    });
    assert.equal(colletteRes.status, 201);
    const collette = await colletteRes.json();

    const tempCharRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'temp_guard',
        name: 'Temp Guard',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Teal,
      }),
    });
    assert.equal(tempCharRes.status, 201);
    const tempChar = await tempCharRes.json();

    const dupSlugRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'lize',
        name: 'Lize Twin',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Plum,
      }),
    });
    assert.equal(dupSlugRes.status, 409);

    const deleteTempCharRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/characters/${tempChar.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(deleteTempCharRes.status, 200);

    const patchCampRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        sceneState: {
          ...campaign1.sceneState,
          location: 'Harbor Inn',
          sceneType: 'private',
          presentIds: [frost.id, lize.id],
          offscreenNotes: { [collette.id]: 'in the library' },
        },
      }),
    });
    assert.equal(patchCampRes.status, 200);
    const patchedCamp = await patchCampRes.json();
    assert.equal(patchedCamp.playerCharacterId, frost.id);
    store.setCampaignWorldStateMigratedAt(campaign1.id, null);

    const badTurnRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/turns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: '   ', mode: TurnMode.Normal }),
    });
    assert.equal(badTurnRes.status, 400);

    const turnFetchPromise = fetch(`${started.url}/api/campaigns/${campaign1.id}/turns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'Did you bring the key?', mode: TurnMode.Normal }),
    });

    await directorWaitingPromise;

    const busyTurnRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/turns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'Another turn', mode: TurnMode.Normal }),
    });
    assert.equal(busyTurnRes.status, 409);
    assert.ok(busyTurnRes.headers.get('content-type').includes('application/json'));

    const busyDeleteCampRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(busyDeleteCampRes.status, 409);

    releaseTurnGate();

    const turnRes = await turnFetchPromise;
    assert.equal(turnRes.status, 200);
    assert.ok(turnRes.headers.get('content-type').includes('text/event-stream'));
    const turnEvents = await readAllSseEvents(turnRes);
    const turnEventNames = turnEvents.map((item) => item.event);
    assert.ok(turnEventNames.includes(TurnEngine.Settings.Event.Phase));
    assert.ok(turnEventNames.includes(TurnEngine.Settings.Event.BeatDelta));
    assert.ok(turnEventNames.includes(TurnEngine.Settings.Event.Committed));
    const phaseNames = turnEvents
      .filter((item) => item.event === TurnEngine.Settings.Event.Phase)
      .map((item) => item.data.phase);
    assert.deepEqual(phaseNames, [
      TurnEngine.Settings.Phase.Directing,
      TurnEngine.Settings.Phase.DirectorDone,
      TurnEngine.Settings.Phase.Narrating,
      TurnEngine.Settings.Phase.Replying,
    ]);
    const doneTurnEvent = turnEvents.find((item) => item.event === 'done');
    assert.ok(doneTurnEvent !== undefined);
    assert.equal(doneTurnEvent.data.assistantTurn.seq, 2);
    assert.equal(doneTurnEvent.data.assistantTurn.beats.length, 2);
    assert.equal(doneTurnEvent.data.assistantTurn.beats[0].speakerType, SpeakerType.Narrator);
    assert.equal(doneTurnEvent.data.assistantTurn.beats[0].mindPacket, null);
    assert.equal(doneTurnEvent.data.assistantTurn.beats[1].mindPacket.thoughts, 'Keep the key secret.');

    const deleteRefCharRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/characters/${lize.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(deleteRefCharRes.status, 409);

    const regenRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/turns/regenerate`, {
      method: 'POST',
      headers,
    });
    assert.equal(regenRes.status, 200);
    const regenEvents = await readAllSseEvents(regenRes);
    const regenDone = regenEvents.find((item) => item.event === 'done');
    assert.ok(regenDone !== undefined);
    assert.ok(regenDone.data.assistantTurn.rawText.includes('silver lock'));

    const turnsPageRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/turns?limit=1`);
    assert.equal(turnsPageRes.status, 200);
    const turnsPage = await turnsPageRes.json();
    assert.equal(turnsPage.total, 2);
    assert.equal(turnsPage.items.length, 1);
    assert.notEqual(turnsPage.nextCursor, null);

    const memUpdateRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/memory/update`, {
      method: 'POST',
      headers,
    });
    assert.equal(memUpdateRes.status, 200);
    const memUpdate = await memUpdateRes.json();
    assert.equal(memUpdate.updated, true);
    assert.equal(memUpdate.lastTurnSeq, 2);
    assert.equal(memUpdate.dirty, false);

    const initialMemRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/memory?section=facts`);
    assert.equal(initialMemRes.status, 200);
    const initialMem = await initialMemRes.json();
    assert.equal(initialMem.dirty, false);
    assert.equal(initialMem.counts.facts, 1);
    assert.equal(initialMem.counts.relations, 1);
    assert.equal(initialMem.counts.threads, 1);
    assert.equal(initialMem.items[0].subjectLabel, 'Lize');
    assert.ok(Array.isArray(initialMem.items[0].knownBy) || initialMem.items[0].knownBy === 'Everyone');

    const editTurnRes = await fetch(
      `${started.url}/api/campaigns/${campaign1.id}/turns/${regenDone.data.assistantTurn.id}`,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          text: '*Lize tapped the table.*\nNobody else saw the iron lock.',
        }),
      },
    );
    assert.equal(editTurnRes.status, 200);

    const dirtyMemRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/memory?section=facts`);
    assert.equal(dirtyMemRes.status, 200);
    const dirtyMem = await dirtyMemRes.json();
    assert.equal(dirtyMem.dirty, true);

    const repairMemRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/memory/update`, {
      method: 'POST',
      headers,
    });
    assert.equal(repairMemRes.status, 200);
    const repairedMem = await repairMemRes.json();
    assert.equal(repairedMem.dirty, false);

    const postRepairFactsRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/memory?section=facts`);
    assert.equal(postRepairFactsRes.status, 200);
    const postRepairFacts = await postRepairFactsRes.json();
    assert.equal(postRepairFacts.dirty, false);
    assert.equal(postRepairFacts.counts.facts, 1);

    const patchCharWithBookRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/characters/${lize.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        name: 'Lize Vance',
        aliases: ['Liz', 'Miss Vance'],
      }),
    });
    assert.equal(patchCharWithBookRes.status, 200);
    const patchedLize = await patchCharWithBookRes.json();
    assert.equal(patchedLize.name, 'Lize Vance');

    const newCharWithBookRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'marlow',
        name: 'Marlow',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Indigo,
      }),
    });
    assert.equal(newCharWithBookRes.status, 201);
    const createdMarlow = await newCharWithBookRes.json();
    assert.ok(typeof createdMarlow.scribeSubjectId === 'string' && createdMarlow.scribeSubjectId.startsWith('S'));

    const tellPreviewRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/memory/tell`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'preview',
        instruction: 'Lize Vance never leaves the inn unarmed.',
      }),
    });
    assert.equal(tellPreviewRes.status, 200);
    const previewJson = await tellPreviewRes.json();
    assert.ok(previewJson.operations.length >= 1);

    const tellCommitRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/memory/tell`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'commit',
        operations: previewJson.operations,
      }),
    });
    assert.equal(tellCommitRes.status, 200);

    const rulingsRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/memory?section=rulings&query=unarmed`);
    assert.equal(rulingsRes.status, 200);
    const rulingsJson = await rulingsRes.json();
    assert.equal(rulingsJson.items.length, 1);
    assert.equal(rulingsJson.items[0].subjectLabel, 'Lize Vance');

    const museRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/memory/muse`, {
      method: 'POST',
      headers,
      body: JSON.stringify({}),
    });
    assert.equal(museRes.status, 200);
    const museJson = await museRes.json();
    assert.ok(museJson.suggestion.text.startsWith('@: '));

    const insertedFindings = store.insertFindings(campaign1.id, regenDone.data.assistantTurn.id, [
      {
        kind: 'secret_leak',
        subjectId: patchedLize.scribeSubjectId,
        subjectName: 'Lize Vance',
        speakerCharacterId: collette.id,
        factId: postRepairFacts.items[0].id,
        category: 'belonging',
        bookText: 'keeps the cellar key',
        summary: 'Collette mentioned the cellar key.',
        quote: 'cellar key',
      },
      {
        kind: 'name_mismatch',
        subjectId: patchedLize.scribeSubjectId,
        subjectName: 'Lize Vance',
        speakerCharacterId: frost.id,
        factId: null,
        category: 'aka',
        bookText: 'Lize Vance',
        summary: '"Liza" may be Lize Vance',
        quote: 'Liza',
      },
      {
        kind: 'contradiction',
        subjectId: patchedLize.scribeSubjectId,
        subjectName: 'Lize Vance',
        speakerCharacterId: collette.id,
        factId: postRepairFacts.items[0].id,
        category: 'belonging',
        bookText: 'keeps the cellar key',
        summary: 'Contradicts cellar key.',
        quote: 'lost the cellar key',
      },
    ]);

    const findingsListRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/findings?status=open`);
    assert.equal(findingsListRes.status, 200);
    const findingsList = await findingsListRes.json();
    assert.equal(findingsList.total, 3);

    const resolveToldRes = await fetch(
      `${started.url}/api/campaigns/${campaign1.id}/findings/${insertedFindings[0].id}/resolve`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: FindingStatus.Told }),
      },
    );
    assert.equal(resolveToldRes.status, 200);
    assert.equal((await resolveToldRes.json()).status, FindingStatus.Told);

    const doubleResolveRes = await fetch(
      `${started.url}/api/campaigns/${campaign1.id}/findings/${insertedFindings[0].id}/resolve`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: FindingStatus.Dismissed }),
      },
    );
    assert.equal(doubleResolveRes.status, 409);

    const resolveDismissRes = await fetch(
      `${started.url}/api/campaigns/${campaign1.id}/findings/${insertedFindings[1].id}/resolve`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: FindingStatus.Dismissed }),
      },
    );
    assert.equal(resolveDismissRes.status, 200);

    const resolveRuledRes = await fetch(
      `${started.url}/api/campaigns/${campaign1.id}/findings/${insertedFindings[2].id}/resolve`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: FindingStatus.Ruled,
          replacementText: 'carries the iron cellar key',
        }),
      },
    );
    assert.equal(resolveRuledRes.status, 200);
    assert.equal((await resolveRuledRes.json()).status, FindingStatus.Ruled);

    const deleteLastRes = await fetch(`${started.url}/api/campaigns/${campaign1.id}/turns/last`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(deleteLastRes.status, 200);
    const afterDeleteTurns = await fetch(`${started.url}/api/campaigns/${campaign1.id}/turns`);
    assert.equal((await afterDeleteTurns.json()).total, 0);

    const localSyncSaveRes = await fetch(`${started.url}/api/sync/save`, {
      method: 'POST',
      headers,
    });
    assert.equal(localSyncSaveRes.status, 200);
    assert.deepEqual(await localSyncSaveRes.json(), {
      status: 'local_only',
      saved: false,
      message: 'Cloud sync is not configured.',
    });
  });

  it('aborts in-flight SSE turn cleanly on client disconnect without committing orphan turns', async () => {
    const env = createTempEnvironment({ envApiKey: 'sk-abort-test-key' });
    const store = new SqliteStore(env.config.dbPath);

    let signalComposerStarted = null;
    const composerStartedPromise = new Promise((resolve) => {
      signalComposerStarted = resolve;
    });
    let observedAbortInClient = false;

    const { client } = createScriptedOpenRouterClient([
      {
        text: buildTaggedDirectorReply({
          location: 'Study',
          day: 1,
          timeLabel: 'Morning',
          sceneType: SceneType.Private,
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Answer.' }],
          narratorDirective: 'Keep steady.',
        }),
      },
      {
        type: STREAM_HANDLER_TYPE,
        text: buildNarratorTaggedText('Keep steady in the study.'),
      },
      ({ init }) => {
        signalComposerStarted();
        return new Promise((resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            observedAbortInClient = true;
            reject(new AbortError(AbortError.Settings.TurnMessage));
          }, { once: true });
        });
      },
    ], { store });

    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      origin: started.url,
      'x-worlds-csrf': started.csrfToken,
      'content-type': 'application/json',
    };

    await fetch(`${started.url}/api/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        models: {
          director: 'openrouter/dir',
          composer: 'openrouter/comp',
          main: 'openrouter/main',
          recurring: 'openrouter/rec',
          scribe: 'openrouter/scribe',
          muse: 'openrouter/muse',
        },
        publicOdds: 0,
        privateOdds: 0,
      }),
    });

    const camp = await (await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Abort Check' }),
    })).json();
    const frost = await (await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'frost',
        name: 'Frost',
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      }),
    })).json();
    const lize = await (await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'lize',
        name: 'Lize',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      }),
    })).json();
    await fetch(`${started.url}/api/campaigns/${camp.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        sceneState: {
          ...camp.sceneState,
          location: 'Study',
          presentIds: [frost.id, lize.id],
        },
      }),
    });

    const clientAbortController = new AbortController();
    const turnResponse = await fetch(`${started.url}/api/campaigns/${camp.id}/turns`, {
      method: 'POST',
      headers,
      signal: clientAbortController.signal,
      body: JSON.stringify({ text: 'Stop mid-stream please.', mode: TurnMode.Normal }),
    });
    assert.equal(turnResponse.status, 200);
    const bodyReadPromise = turnResponse.text();

    await composerStartedPromise;
    clientAbortController.abort();

    await assert.rejects(bodyReadPromise, (error) => error.name === 'AbortError');
    await new Promise((resolve) => setTimeout(resolve, 25));

    assert.equal(observedAbortInClient, true);
    assert.equal(server.router !== null, true);
    const turnsAfterAbort = await (await fetch(`${started.url}/api/campaigns/${camp.id}/turns`)).json();
    assert.equal(turnsAfterAbort.total, 0);

    const todayUtc = new Date().toISOString().slice(0, 10);
    const healthAfterAbort = await (await fetch(`${started.url}/api/health`)).json();
    assert.equal(healthAfterAbort.dailySpend.callCount, 2);
    assert.equal(store.getDailySpend(todayUtc).callCount, 2);
  });

  it('wires optional syncService seam into startup pull, health, POST /api/sync/save (200 & 409), and shutdown push', async () => {
    const env = createTempEnvironment({ envApiKey: 'sk-sync-seam-key' });
    const callLog = [];
    let nextPushMode = 'ok';
    let currentSyncStatus = { mode: 'r2', status: 'initializing' };

    const fakeSyncService = {
      /**
       * @returns {{mode: string, status: string}}
       */
      getStatus() {
        return currentSyncStatus;
      },
      /**
       * @param {{dbPath: string}} options
       * @returns {Promise<{mode: string, status: string}>}
       */
      async pullOnStartup({ dbPath }) {
        callLog.push({ step: 'pullOnStartup', dbExistsBeforePull: fs.existsSync(dbPath) });
        currentSyncStatus = { mode: 'r2', status: 'synced', lastHead: 'head-1' };
        return currentSyncStatus;
      },
      /**
       * @param {{store: object | null, signal?: AbortSignal}} options
       * @returns {Promise<{status: string, head?: string, message?: string}>}
       */
      async pushSnapshot({ store, signal }) {
        callLog.push({
          step: 'pushSnapshot',
          hasStore: store !== null,
          aborted: signal?.aborted ?? false,
        });
        if (nextPushMode === 'conflict') {
          currentSyncStatus = { mode: 'r2', status: 'conflict' };
          return { status: 'conflict', message: 'The other PC saved newer changes.' };
        }
        currentSyncStatus = { mode: 'r2', status: 'synced', head: 'head-2' };
        return { status: 'saved', head: 'head-2' };
      },
    };

    const server = await WorldsServer.create({
      config: env.config,
      syncService: fakeSyncService,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    const started = await server.start();
    let stopped = false;
    cleanups.push(async () => {
      if (!stopped) {
        await server.stop();
      }
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    assert.equal(callLog[0].step, 'pullOnStartup');
    assert.equal(callLog[0].dbExistsBeforePull, false);

    const healthJson = await (await fetch(`${started.url}/api/health`)).json();
    assert.deepEqual(healthJson.sync, { mode: 'r2', status: 'synced', lastHead: 'head-1' });

    const headers = {
      origin: started.url,
      'x-worlds-csrf': started.csrfToken,
      'content-type': 'application/json',
    };

    const saveOkRes = await fetch(`${started.url}/api/sync/save`, {
      method: 'POST',
      headers,
    });
    assert.equal(saveOkRes.status, 200);
    const saveOkJson = await saveOkRes.json();
    assert.equal(saveOkJson.saved, true);
    assert.equal(saveOkJson.head, 'head-2');

    nextPushMode = 'conflict';
    const saveConflictRes = await fetch(`${started.url}/api/sync/save`, {
      method: 'POST',
      headers,
    });
    assert.equal(saveConflictRes.status, 409);
    const conflictJson = await saveConflictRes.json();
    assert.equal(conflictJson.status, 'conflict');
    assert.equal(conflictJson.saved, false);

    nextPushMode = 'ok';
    await server.stop();
    await server.stop();
    stopped = true;
    const shutdownPushes = callLog.filter((entry) => entry.step === 'pushSnapshot');
    assert.equal(shutdownPushes.length, 3);
  });
});

describe('Task 6 adversarial review regressions', () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  it('rejects backslash URLs (400) and blocks /%2findex.html from leaking raw __CSRF_TOKEN__', async () => {
    const env = createTempEnvironment({ withPublicDir: true });
    fs.writeFileSync(
      path.join(env.publicDir, 'index.html'),
      '<!DOCTYPE html><html><head><meta name="worlds-csrf" content="__CSRF_TOKEN__"></head><body></body></html>\n',
      'utf8',
    );
    fs.writeFileSync(path.join(env.publicDir, 'styles.css'), 'body { margin: 0; }\n', 'utf8');

    assert.equal(Security.resolveStaticFile(env.publicDir, '/%2findex.html'), null);
    assert.equal(Security.resolveStaticFile(env.publicDir, '/%5cindex.html'), null);

    const store = new SqliteStore(env.config.dbPath);
    const { client } = createScriptedOpenRouterClient([], { store });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const homeRes = await fetch(`${started.url}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.equal(homeHtml.includes('__CSRF_TOKEN__'), false);
    assert.equal(homeHtml.includes(started.csrfToken), true);

    const encodedSlashIndex = await sendRawHttpRequest({
      port: started.port,
      pathName: '/%2findex.html',
      headers: { Host: `127.0.0.1:${started.port}` },
    });
    assert.equal(encodedSlashIndex.statusCode, 404);
    assert.equal(encodedSlashIndex.bodyText.includes('__CSRF_TOKEN__'), false);

    const backslashReq = await sendRawHttpRequest({
      port: started.port,
      pathName: '/\\styles.css',
      headers: { Host: `127.0.0.1:${started.port}` },
    });
    assert.equal(backslashReq.statusCode, 400);
  });

  it('enforces per-campaign exclusive lock during memory/update and active LLM lock during memory/muse', async () => {
    const env = createTempEnvironment({ envApiKey: 'sk-lock-test-key' });
    const store = new SqliteStore(env.config.dbPath);

    let signalScribeWaiting = null;
    const scribeWaitingPromise = new Promise((resolve) => {
      signalScribeWaiting = resolve;
    });
    let releaseScribe = null;
    const scribeGatePromise = new Promise((resolve) => {
      releaseScribe = resolve;
    });

    let signalMuseWaiting = null;
    const museWaitingPromise = new Promise((resolve) => {
      signalMuseWaiting = resolve;
    });
    let releaseMuse = null;
    const museGatePromise = new Promise((resolve) => {
      releaseMuse = resolve;
    });

    const { client } = createScriptedOpenRouterClient([
      {
        text: buildTaggedDirectorReply({
          location: 'Vault',
          day: 1,
          timeLabel: 'Morning',
          sceneType: SceneType.Public,
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Reply.' }],
          narratorDirective: Director.Settings.EmptyText,
        }),
      },
      {
        type: STREAM_HANDLER_TYPE,
        text: buildBrainTaggedText({
          thoughts: 'Careful.',
          reply: '*Lize nodded.*\nLet us check the ledger.',
          next: CharacterBrain.Settings.NextNone,
        }),
      },
      async () => {
        signalScribeWaiting();
        await scribeGatePromise;
        return new Response(
          JSON.stringify({
            choices: [{
              message: {
                content: [
                  '=== FACTS',
                  'Lize | trait | checks ledgers carefully | #2',
                  '=== THREADS',
                  'OPEN | Audit the vault | #2',
                ].join('\n'),
              },
              finish_reason: 'stop',
            }],
            usage: { prompt_tokens: 40, completion_tokens: 20, cost: 0.0005 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      },
      {
        text: JSON.stringify({ items: [], relationships: [], pacts: [] }),
      },
      async () => {
        signalMuseWaiting();
        await museGatePromise;
        return new Response(
          JSON.stringify({
            choices: [{
              message: { content: '<suggestion>Narrator: A courier arrives asking about the vault audit.</suggestion>' },
              finish_reason: 'stop',
            }],
            usage: { prompt_tokens: 30, completion_tokens: 15, cost: 0.0003 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      },
    ], { store });

    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      origin: started.url,
      'x-worlds-csrf': started.csrfToken,
      'content-type': 'application/json',
    };

    await fetch(`${started.url}/api/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        models: {
          director: 'openrouter/dir',
          composer: 'openrouter/comp',
          main: 'openrouter/main',
          recurring: 'openrouter/rec',
          scribe: 'openrouter/scribe',
          muse: 'openrouter/muse',
        },
        publicOdds: 0,
        privateOdds: 0,
        scribeInterval: 0,
        pedantEnabled: false,
      }),
    });

    const camp = await (await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Lock Concurrency Check' }),
    })).json();
    const frost = await (await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'frost',
        name: 'Frost',
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      }),
    })).json();
    const lize = await (await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'lize',
        name: 'Lize',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      }),
    })).json();
    await fetch(`${started.url}/api/campaigns/${camp.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        sceneState: { ...camp.sceneState, location: 'Vault', presentIds: [frost.id, lize.id] },
      }),
    });

    const turnRes = await fetch(`${started.url}/api/campaigns/${camp.id}/turns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'Check the ledger.', mode: TurnMode.Normal }),
    });
    const turnEvents = await readAllSseEvents(turnRes);
    const committedTurn = turnEvents.find((item) => item.event === 'done').data.assistantTurn;
    const [finding] = store.insertFindings(camp.id, committedTurn.id, [
      {
        kind: 'contradiction',
        subjectId: null,
        subjectName: 'Lize',
        speakerCharacterId: lize.id,
        factId: null,
        category: 'trait',
        bookText: 'trusts nobody',
        summary: 'Sample finding for lock check.',
        quote: 'check the ledger',
      },
    ]);

    const memUpdatePromise = fetch(`${started.url}/api/campaigns/${camp.id}/memory/update`, {
      method: 'POST',
      headers,
    });
    await scribeWaitingPromise;

    const busyDeleteTurn = await fetch(`${started.url}/api/campaigns/${camp.id}/turns/last`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(busyDeleteTurn.status, 409);

    const busyResolveFinding = await fetch(
      `${started.url}/api/campaigns/${camp.id}/findings/${finding.id}/resolve`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: FindingStatus.Dismissed }),
      },
    );
    assert.equal(busyResolveFinding.status, 409);

    const busyTellPreview = await fetch(`${started.url}/api/campaigns/${camp.id}/memory/tell`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'preview', instruction: 'Test instruction.' }),
    });
    assert.equal(busyTellPreview.status, 409);

    const busyTellCommit = await fetch(`${started.url}/api/campaigns/${camp.id}/memory/tell`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'commit', operations: [] }),
    });
    assert.equal(busyTellCommit.status, 409);

    const busySecondUpdate = await fetch(`${started.url}/api/campaigns/${camp.id}/memory/update`, {
      method: 'POST',
      headers,
    });
    assert.equal(busySecondUpdate.status, 409);

    const busyDeleteDuringUpdate = await fetch(`${started.url}/api/campaigns/${camp.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(busyDeleteDuringUpdate.status, 409);

    releaseScribe();
    const completedUpdate = await memUpdatePromise;
    assert.equal(completedUpdate.status, 200);

    const badTellCommit = await fetch(`${started.url}/api/campaigns/${camp.id}/memory/tell`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'commit',
        operations: [
          {
            type: 'Fact',
            label: 'Nobody',
            category: 'trait',
            text: 'ghost fact',
            position: 999,
            target: null,
            hidden: false,
          },
        ],
      }),
    });
    assert.equal(badTellCommit.status, 400);

    const musePromise = fetch(`${started.url}/api/campaigns/${camp.id}/memory/muse`, {
      method: 'POST',
      headers,
      body: JSON.stringify({}),
    });
    await museWaitingPromise;

    const busyDeleteDuringMuse = await fetch(`${started.url}/api/campaigns/${camp.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(busyDeleteDuringMuse.status, 409);

    releaseMuse();
    const completedMuse = await musePromise;
    assert.equal(completedMuse.status, 200);

    const deleteAfterMuse = await fetch(`${started.url}/api/campaigns/${camp.id}`, {
      method: 'DELETE',
      headers,
    });
    assert.equal(deleteAfterMuse.status, 200);
  });

  it('enforces single active player, archived player clearing, 60-char names, forbidden scribeSubjectId, and homonym separation', async () => {
    const env = createTempEnvironment({ envApiKey: 'sk-cast-invariants-key' });
    const store = new SqliteStore(env.config.dbPath);

    const { client } = createScriptedOpenRouterClient([
      {
        text: buildTaggedDirectorReply({
          location: 'Dock',
          day: 1,
          timeLabel: 'Morning',
          sceneType: SceneType.Public,
          presentSlugs: ['hero_one', 'rowan_one'],
          pacing: Director.Settings.Pacing.NarratorOnly,
          responders: [],
          narratorDirective: 'Keep short.',
        }),
      },
      {
        type: STREAM_HANDLER_TYPE,
        text: buildNarratorTaggedText('Morning mist rolled over the dock.'),
      },
      {
        text: [
          '=== FACTS',
          'Rowan | trait | speaks softly | #2',
        ].join('\n'),
      },
    ], { store });

    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      origin: started.url,
      'x-worlds-csrf': started.csrfToken,
      'content-type': 'application/json',
    };

    await fetch(`${started.url}/api/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        models: {
          director: 'openrouter/dir',
          composer: 'openrouter/comp',
          main: 'openrouter/main',
          recurring: 'openrouter/rec',
          scribe: 'openrouter/scribe',
          muse: 'openrouter/muse',
        },
        publicOdds: 0,
        privateOdds: 0,
        scribeInterval: 0,
        pedantEnabled: false,
      }),
    });

    const camp = await (await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Cast Invariants' }),
    })).json();

    const rejectedSubjectIdCreate = await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'bad_subj',
        name: 'Bad Subj',
        scribeSubjectId: 'S99',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      }),
    });
    assert.equal(rejectedSubjectIdCreate.status, 400);

    const rejectedLongNameCreate = await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'too_long',
        name: 'A'.repeat(61),
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      }),
    });
    assert.equal(rejectedLongNameCreate.status, 400);

    const rejectedArchivedPlayerCreate = await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'arch_player',
        name: 'Archived Player',
        isPlayer: true,
        archived: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      }),
    });
    assert.equal(rejectedArchivedPlayerCreate.status, 400);

    const heroOne = await (await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'hero_one',
        name: 'Hero One',
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      }),
    })).json();
    assert.equal(heroOne.isPlayer, true);
    assert.equal(store.getCampaign(camp.id).playerCharacterId, heroOne.id);

    const rejectedSubjectIdPatch = await fetch(`${started.url}/api/campaigns/${camp.id}/characters/${heroOne.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ scribeSubjectId: 'S42' }),
    });
    assert.equal(rejectedSubjectIdPatch.status, 400);

    const rejectedLongNamePatch = await fetch(`${started.url}/api/campaigns/${camp.id}/characters/${heroOne.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ name: 'B'.repeat(61) }),
    });
    assert.equal(rejectedLongNamePatch.status, 400);

    const heroTwo = await (await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'hero_two',
        name: 'Hero Two',
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      }),
    })).json();
    assert.equal(heroTwo.isPlayer, true);
    assert.equal(store.getCharacter(camp.id, heroOne.id).isPlayer, false);
    assert.equal(store.getCampaign(camp.id).playerCharacterId, heroTwo.id);

    const archivedHeroTwo = await (await fetch(`${started.url}/api/campaigns/${camp.id}/characters/${heroTwo.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ archived: true }),
    })).json();
    assert.equal(archivedHeroTwo.archived, true);
    assert.equal(archivedHeroTwo.isPlayer, false);
    assert.equal(store.getCampaign(camp.id).playerCharacterId, null);

    const promoteArchivedFail = await fetch(`${started.url}/api/campaigns/${camp.id}/characters/${heroTwo.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ isPlayer: true }),
    });
    assert.equal(promoteArchivedFail.status, 400);

    await fetch(`${started.url}/api/campaigns/${camp.id}/characters/${heroOne.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ isPlayer: true }),
    });
    assert.equal(store.getCampaign(camp.id).playerCharacterId, heroOne.id);

    const setArchivedPlayerFail = await fetch(`${started.url}/api/campaigns/${camp.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ playerCharacterId: heroTwo.id }),
    });
    assert.equal(setArchivedPlayerFail.status, 400);
    assert.equal(store.getCharacter(camp.id, heroOne.id).isPlayer, true);
    assert.equal(store.getCampaign(camp.id).playerCharacterId, heroOne.id);

    const heroThree = await (await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'hero_three',
        name: 'Hero Three',
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Teal,
      }),
    })).json();

    const switchPlayerViaCamp = await fetch(`${started.url}/api/campaigns/${camp.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ playerCharacterId: heroThree.id }),
    });
    assert.equal(switchPlayerViaCamp.status, 200);
    assert.equal((await switchPlayerViaCamp.json()).playerCharacterId, heroThree.id);
    assert.equal(store.getCharacter(camp.id, heroOne.id).isPlayer, false);
    assert.equal(store.getCharacter(camp.id, heroThree.id).isPlayer, true);

    const clearPlayerViaCamp = await fetch(`${started.url}/api/campaigns/${camp.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ playerCharacterId: null }),
    });
    assert.equal(clearPlayerViaCamp.status, 200);
    assert.equal((await clearPlayerViaCamp.json()).playerCharacterId, null);
    assert.equal(store.getCharacter(camp.id, heroThree.id).isPlayer, false);

    const restoreHeroOneViaCamp = await fetch(`${started.url}/api/campaigns/${camp.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ playerCharacterId: heroOne.id }),
    });
    assert.equal(restoreHeroOneViaCamp.status, 200);
    assert.equal(store.getCharacter(camp.id, heroOne.id).isPlayer, true);

    const rowanOne = await (await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'rowan_one',
        name: 'Rowan',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Amber,
      }),
    })).json();

    await fetch(`${started.url}/api/campaigns/${camp.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        sceneState: { ...camp.sceneState, location: 'Dock', presentIds: [heroOne.id, rowanOne.id] },
      }),
    });

    const turnRes = await fetch(`${started.url}/api/campaigns/${camp.id}/turns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'Look around the dock.', mode: TurnMode.Normal }),
    });
    await readAllSseEvents(turnRes);

    const updateRes = await fetch(`${started.url}/api/campaigns/${camp.id}/memory/update`, {
      method: 'POST',
      headers,
    });
    assert.equal(updateRes.status, 200);

    const rowanOneAfterUpdate = store.getCharacter(camp.id, rowanOne.id);
    assert.ok(typeof rowanOneAfterUpdate.scribeSubjectId === 'string');

    const rowanTwoRes = await fetch(`${started.url}/api/campaigns/${camp.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'rowan_two',
        name: 'rowan',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Teal,
      }),
    });
    assert.equal(rowanTwoRes.status, 201);
    const rowanTwo = await rowanTwoRes.json();
    assert.ok(typeof rowanTwo.scribeSubjectId === 'string');
    assert.notEqual(rowanTwo.scribeSubjectId, rowanOneAfterUpdate.scribeSubjectId);

    const directLog = JSON.parse(store.getScribeBook(camp.id).bookJson);
    assert.equal(store.getCharacter(camp.id, rowanOne.id).scribeSubjectId, rowanOneAfterUpdate.scribeSubjectId);
    assert.ok(directLog.nextSubject >= 4);

    const directState = ScribeReplay.run(directLog, [], null, new Map(), null, null, []);
    const directSyncHomonym = ScribeLogCore.syncCharacterSubject(directLog, directState, {
      name: 'Rowan',
      excludeSubjectIds: new Set([rowanOneAfterUpdate.scribeSubjectId, rowanTwo.scribeSubjectId]),
    });
    assert.notEqual(directSyncHomonym.subjectId, rowanOneAfterUpdate.scribeSubjectId);
    assert.notEqual(directSyncHomonym.subjectId, rowanTwo.scribeSubjectId);
  });

  it('closes owned SqliteStore cleanly in finally on stop() errors and failed start() cleanup', async () => {
    const env = createTempEnvironment({ envApiKey: 'sk-cleanup-key' });
    const blockerServer = http.createServer();
    await new Promise((resolve) => blockerServer.listen(0, '127.0.0.1', resolve));
    const occupiedPort = blockerServer.address().port;

    const failedStartServer = await WorldsServer.create({
      config: { ...env.config, port: occupiedPort },
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });

    try {
      await assert.rejects(() => failedStartServer.start());
      await failedStartServer.stop();
      assert.throws(() => failedStartServer.store.getSettings(), /not open/i);
    } finally {
      await new Promise((resolve) => blockerServer.close(resolve));
    }

    const envPushErr = createTempEnvironment({ envApiKey: 'sk-cleanup-push-key' });
    const failingSyncService = {
      /**
       * @returns {Promise<{status: string}>}
       */
      async pullOnStartup() {
        return { status: 'local' };
      },
      /**
       * @returns {Promise<never>}
       * @throws {Error}
       */
      async pushSnapshot() {
        throw new Error('Simulated R2 outage on shutdown.');
      },
    };
    const pushFailServer = await WorldsServer.create({
      config: envPushErr.config,
      syncService: failingSyncService,
      publicDir: envPushErr.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    await pushFailServer.start();

    try {
      await assert.rejects(() => pushFailServer.stop(), /Simulated R2 outage on shutdown/);
      assert.throws(() => pushFailServer.store.getSettings(), /not open/i);
      await assert.rejects(() => pushFailServer.stop(), /Simulated R2 outage on shutdown/);
    } finally {
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
      fs.rmSync(envPushErr.tempRoot, { recursive: true, force: true });
    }
  });
});

/**
 * @returns {Response}
 * @throws {Error}
 */
function emptyEndpointsResponse() {
  return new Response(JSON.stringify({ data: { endpoints: [] } }), { status: 200 });
}

/**
 * @returns {Response}
 * @throws {Error}
 */
function serverErrorResponse() {
  return new Response('upstream broke', { status: 500 });
}

/**
 * @param {AbortSignal} signal
 * @returns {Promise<never>}
 * @throws {Error}
 */
function waitForAbortSignal(signal) {
  return new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
}

/**
 * @param {() => boolean} predicate
 * @param {number} [timeoutMs]
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function waitUntil(predicate, timeoutMs = 3000) {
  const deadlineMs = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadlineMs) {
      throw new Error('Timed out waiting for a condition.');
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe('Model availability over HTTP', () => {
  const ModelAvailabilityFixture = Object.freeze({
    DefaultDirectorModel: 'x-ai/grok-4.7',
  });
  const cleanups = [];
  /**
   * @param {string} modelId
   * @returns {Response | undefined}
   * @throws {Error}
   */
  const deadAnswer = (modelId) => {
    if (modelId.startsWith('dead/')) {
      return emptyEndpointsResponse();
    }
    return modelId.startsWith('flaky/') ? serverErrorResponse() : undefined;
  };

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {{catalogOptions?: object | ((env: object) => object), clientHandlers?: Array<unknown>, beforeStart?: ((env: object) => void) | null}} [options]
   * @returns {Promise<{env: object, store: SqliteStore, fake: ReturnType<typeof createFakeModelCatalog>, server: WorldsServer, started: {url: string, port: number, csrfToken: string}, headers: Record<string, string>}>}
   * @throws {Error}
   */
  async function startModelServer({ catalogOptions = {}, clientHandlers = [], beforeStart = null } = {}) {
    const env = createTempEnvironment({ envApiKey: 'sk-model-http-key' });
    const store = new SqliteStore(env.config.dbPath);
    const { client } = createScriptedOpenRouterClient(clientHandlers, { store });
    const fake = createFakeModelCatalog(typeof catalogOptions === 'function' ? catalogOptions(env) : catalogOptions);
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    if (beforeStart !== null) {
      beforeStart(env);
    }
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      origin: started.url,
      'x-worlds-csrf': started.csrfToken,
      'content-type': 'application/json',
    };
    return { env, store, fake, server, started, headers };
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} method
   * @param {string} pathName
   * @param {unknown} [body]
   * @returns {Promise<{status: number, json: any, text: string}>}
   * @throws {Error}
   * @throws {SyntaxError}
   */
  async function send(context, method, pathName, body = undefined) {
    const response = await fetch(`${context.started.url}${pathName}`, {
      method,
      headers: context.headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    const isJson = response.headers.get('content-type').startsWith('application/json');
    const json = isJson ? JSON.parse(text) : null;
    return { status: response.status, json, text };
  }

  /**
   * @param {object} context
   * @returns {Promise<string>}
   * @throws {Error}
   */
  async function createCampaignId(context) {
    const created = await send(context, 'POST', '/api/campaigns', { title: 'Model Check Chronicle' });
    assert.equal(created.status, 201);
    return created.json.id;
  }

  it('GET /api/models serves the cached catalog, ignores query parameters and rejects other methods', async () => {
    const context = await startModelServer({ catalogOptions: { modelIds: ['a/one', 'b/two'] } });
    await context.fake.catalog.listModels();
    const listRequestsBefore = context.fake.listRequests;

    const plain = await send(context, 'GET', '/api/models');
    assert.equal(plain.status, 200);
    assert.deepEqual(Object.keys(plain.json).toSorted(), ['defaults', 'fetchedAt', 'openrouter', 'stale', 'warning']);
    assert.deepEqual(plain.json.openrouter.map((model) => model.id), ['a/one', 'b/two']);
    assert.equal(plain.json.stale, false);
    assert.equal(plain.json.warning, null);
    assert.equal(plain.json.defaults.director, ModelAvailabilityFixture.DefaultDirectorModel);
    assert.equal('recommended' in plain.json, false);

    const withQuery = await send(context, 'GET', '/api/models?includeAll=maybe&refresh=true&x=1');
    assert.equal(withQuery.status, 200);
    assert.deepEqual(withQuery.json, plain.json);
    assert.equal(context.fake.listRequests, listRequestsBefore);

    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const rejected = await send(context, method, '/api/models');
      assert.equal(rejected.status, 405, method);
    }
  });

  it('POST /api/models/refresh needs Origin and CSRF, forces a recheck of the whole catalog and is POST only', async () => {
    const context = await startModelServer({ catalogOptions: { modelIds: ['a/one', 'b/two'] } });
    await context.fake.catalog.listModels();
    const listRequestsBefore = context.fake.listRequests;
    const providerRequestsBefore = context.fake.providerRequests.length;

    for (const headers of [
      {},
      { origin: context.started.url },
      { 'x-worlds-csrf': context.started.csrfToken },
      { origin: 'http://evil.example', 'x-worlds-csrf': context.started.csrfToken },
      { origin: context.started.url, 'x-worlds-csrf': 'wrong' },
    ]) {
      const response = await fetch(`${context.started.url}/api/models/refresh`, { method: 'POST', headers });
      assert.equal(response.status, 403, JSON.stringify(headers));
      await response.text();
    }
    assert.equal(context.fake.listRequests, listRequestsBefore);

    const refreshed = await send(context, 'POST', '/api/models/refresh');
    assert.equal(refreshed.status, 200);
    assert.deepEqual(refreshed.json.openrouter.map((model) => model.id), ['a/one', 'b/two']);
    assert.equal(context.fake.listRequests, listRequestsBefore + 1);
    assert.equal(context.fake.providerRequests.length, providerRequestsBefore + 2);

    for (const method of ['GET', 'PUT', 'DELETE']) {
      const rejected = await send(context, method, '/api/models/refresh');
      assert.equal(rejected.status, 405, method);
    }
    assert.equal(context.fake.listRequests, listRequestsBefore + 1);
  });

  it('runs the check at server start only when the cache is missing or expired, and a rejection does not stop the server', async (testContext) => {
    const stderr = testContext.mock.method(console, 'error', () => {});
    const cold = await startModelServer({ catalogOptions: { modelIds: ['a/one'] } });
    await waitUntil(() => cold.fake.listRequests === 1 && cold.fake.providerRequests.length === 1);

    /**
     * @param {{config: {localDir: string}}} env
     * @param {number} fetchedAtMs
     * @returns {void}
     * @throws {Error}
     */
    const writeFixture = (env, fetchedAtMs) => {
      fs.writeFileSync(path.join(env.config.localDir, 'cache.json'), JSON.stringify({
        version: 6,
        fetchedAtMs,
        fetchedAt: new Date(fetchedAtMs).toISOString(),
        models: [],
        unservedIds: [],
        uncheckedIds: [],
        verdicts: {},
      }), 'utf8');
    };

    const fresh = await startModelServer({
      catalogOptions: (env) => {
        writeFixture(env, Date.now());
        return { cachePath: path.join(env.config.localDir, 'cache.json'), modelIds: ['a/one'] };
      },
    });
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(fresh.fake.listRequests, 0);
    assert.equal(fresh.fake.providerRequests.length, 0);

    const expired = await startModelServer({
      catalogOptions: (env) => {
        writeFixture(env, Date.now() - 14_400_000 - 1000);
        return { cachePath: path.join(env.config.localDir, 'cache.json'), modelIds: ['a/one'] };
      },
    });
    await waitUntil(() => expired.fake.listRequests === 1 && expired.fake.providerRequests.length === 1);

    const failing = await startModelServer({
      catalogOptions: (env) => ({ cachePath: path.join(env.config.localDir, 'cache.json'), modelIds: ['a/one'] }),
      beforeStart: (env) => {
        fs.symlinkSync(path.join(env.config.localDir, 'nowhere.json'), path.join(env.config.localDir, 'cache.json'));
      },
    });
    await waitUntil(() => stderr.mock.calls.some((call) => String(call.arguments[0]).startsWith('Model availability check failed: ')));
    const health = await send(failing, 'GET', '/api/health');
    assert.equal(health.status, 200);
  });

  it('writes the refresh warning to stderr exactly once when start() runs a refresh with unchecked models and a failed cache write', async (testContext) => {
    const stderr = testContext.mock.method(console, 'error', () => {});
    const context = await startModelServer({
      catalogOptions: (env) => ({
        cachePath: path.join(env.config.localDir, 'blocker', 'cache.json'),
        modelIds: ['a/one', 'b/two'],
        answerProvider: (modelId) => (modelId === 'b/two' ? serverErrorResponse() : undefined),
      }),
      beforeStart: (env) => {
        fs.writeFileSync(path.join(env.config.localDir, 'blocker'), 'a file where a directory should be', 'utf8');
      },
    });

    /**
     * @returns {string[]}
     */
    const warningTexts = () => stderr.mock.calls
      .map((call) => String(call.arguments[0]))
      .filter((text) => text.includes('could not be checked'));

    await waitUntil(() => context.fake.listRequests === 1 && warningTexts().length > 0);
    await new Promise((resolve) => setTimeout(resolve, 150));
    const texts = warningTexts();
    assert.equal(texts.length, 1);
    assert.match(
      texts[0],
      /^1 of 2 models could not be checked \(first reason: HTTP 500\); they are left out until the next refresh\. Loaded live OpenRouter models, but failed to update local cache: .+/,
    );
  });

  it('stop() closes the catalog: the running refresh ends and later checks are refused', async () => {
    const gate = createGate();
    const context = await startModelServer({
      catalogOptions: {
        modelIds: ['a/one'],
        answerList: async (init) => {
          await Promise.race([gate.promise, waitForAbortSignal(init.signal)]);
          return undefined;
        },
      },
    });
    await waitUntil(() => context.fake.listRequests === 1);
    await context.server.stop();
    gate.open();
    await assert.rejects(() => context.fake.catalog.checkModel('a/b'), (error) => error.name === 'AbortError');
    const afterStop = await context.fake.catalog.listModels({ refresh: true });
    assert.equal(context.fake.listRequests, 1);
    assert.equal(context.fake.providerRequests.length, 0);
    assert.deepEqual([...afterStop.openrouter], []);
  });

  it('PUT /api/settings refuses an unserved slot and saves nothing from the request', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    await context.fake.catalog.listModels();

    const refused = await send(context, 'PUT', '/api/settings', {
      models: { main: 'dead/model', scribe: 'ok/scribe' },
      publicOdds: 55,
      scribeInterval: 3,
      openRouterApiKey: 'sk-refused-key-123',
    });
    assert.equal(refused.status, 400);
    assert.equal(refused.json.error, 'Not saved: the main slot model dead/model is not served by any OpenRouter provider.');
    assert.equal(refused.text.includes('sk-refused-key-123'), false);
    assert.equal(fs.existsSync(context.env.config.secretsPath), false);
    const settings = (await send(context, 'GET', '/api/settings')).json;
    assert.equal(settings.publicOdds, 8);
    assert.equal(settings.scribeInterval, 1);
    assert.equal(settings.models.main, '');
    assert.equal(settings.models.scribe, '');
  });

  it('PUT /api/settings refuses an unserved brainRound model, and saves an unchecked one with the warning', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    await context.fake.catalog.listModels();

    const refused = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
      models: { brainRound: BrainHttp.DeadModel },
      brainRoundTurns: BrainHttp.MinTurns,
    });
    assert.equal(refused.status, BrainHttp.Status.BadRequest);
    assert.equal(refused.json.error, BrainHttp.UnservedRefusal);
    const afterRefusal = (await send(context, BrainHttp.MethodGet, BrainHttp.SettingsPath)).json;
    assert.equal(afterRefusal.models.brainRound, BrainHttp.Blank);
    assert.equal(afterRefusal.brainRoundTurns, BrainHttp.DefaultTurns);

    const warned = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
      models: { brainRound: BrainHttp.FlakyModel },
    });
    assert.equal(warned.status, BrainHttp.Status.Ok);
    assert.equal(warned.json.models.brainRound, BrainHttp.FlakyModel);
    assert.deepEqual(warned.json.warnings, [BrainHttp.UncheckedWarning]);
  });

  it('PUT /api/settings validates brainRoundTurns, keeps the saved value on refusals, and GET shows the default', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    const fresh = (await send(context, BrainHttp.MethodGet, BrainHttp.SettingsPath)).json;
    assert.equal(fresh.brainRoundTurns, BrainHttp.DefaultTurns);
    assert.equal(fresh.models.brainRound, BrainHttp.Blank);

    const accepted = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
      brainRoundTurns: BrainHttp.MinTurns,
    });
    assert.equal(accepted.status, BrainHttp.Status.Ok);
    assert.equal(accepted.json.brainRoundTurns, BrainHttp.MinTurns);
    for (const invalidValue of BrainHttp.InvalidTurns) {
      const refused = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
        brainRoundTurns: invalidValue,
      });
      assert.equal(refused.status, BrainHttp.Status.BadRequest, String(invalidValue));
      assert.equal(refused.json.error, BrainHttp.TurnsRefusal, String(invalidValue));
    }
    const afterRefusals = (await send(context, BrainHttp.MethodGet, BrainHttp.SettingsPath)).json;
    assert.equal(afterRefusals.brainRoundTurns, BrainHttp.MinTurns);
    const huge = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
      brainRoundTurns: BrainHttp.HugeTurns,
    });
    assert.equal(huge.status, BrainHttp.Status.Ok);
    const otherKeySave = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
      publicOdds: BrainHttp.OtherOdds,
    });
    assert.equal(otherKeySave.json.brainRoundTurns, BrainHttp.HugeTurns);
    assert.equal(otherKeySave.json.models[BrainHttp.BrainSlot], BrainHttp.Blank);
  });

  it('PUT /api/settings validates soloDirectorHistoryTurns in [2, 100], keeps saved value on refusals, and GET shows default 24', async () => {
    const SoloHistoryHttp = Object.freeze({
      DefaultTurns: 24,
      MinTurns: 2,
      MaxTurns: 100,
      InvalidTurns: Object.freeze([1, 101, 12.5, '24', null]),
      TurnsRefusal: 'soloDirectorHistoryTurns must be an integer from 2 to 100.',
    });
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    const fresh = (await send(context, BrainHttp.MethodGet, BrainHttp.SettingsPath)).json;
    assert.equal(fresh.soloDirectorHistoryTurns, SoloHistoryHttp.DefaultTurns);

    const acceptedMin = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
      soloDirectorHistoryTurns: SoloHistoryHttp.MinTurns,
    });
    assert.equal(acceptedMin.status, BrainHttp.Status.Ok);
    assert.equal(acceptedMin.json.soloDirectorHistoryTurns, SoloHistoryHttp.MinTurns);

    const acceptedDefault = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
      soloDirectorHistoryTurns: SoloHistoryHttp.DefaultTurns,
    });
    assert.equal(acceptedDefault.status, BrainHttp.Status.Ok);
    assert.equal(acceptedDefault.json.soloDirectorHistoryTurns, SoloHistoryHttp.DefaultTurns);

    const acceptedMax = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
      soloDirectorHistoryTurns: SoloHistoryHttp.MaxTurns,
    });
    assert.equal(acceptedMax.status, BrainHttp.Status.Ok);
    assert.equal(acceptedMax.json.soloDirectorHistoryTurns, SoloHistoryHttp.MaxTurns);

    for (const invalidValue of SoloHistoryHttp.InvalidTurns) {
      const refused = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
        soloDirectorHistoryTurns: invalidValue,
      });
      assert.equal(refused.status, BrainHttp.Status.BadRequest, String(invalidValue));
      assert.equal(refused.json.error, SoloHistoryHttp.TurnsRefusal, String(invalidValue));
    }
    const afterRefusals = (await send(context, BrainHttp.MethodGet, BrainHttp.SettingsPath)).json;
    assert.equal(afterRefusals.soloDirectorHistoryTurns, SoloHistoryHttp.MaxTurns);

    const otherKeySave = await send(context, BrainHttp.MethodPut, BrainHttp.SettingsPath, {
      publicOdds: BrainHttp.OtherOdds,
    });
    assert.equal(otherKeySave.status, BrainHttp.Status.Ok);
    assert.equal(otherKeySave.json.soloDirectorHistoryTurns, SoloHistoryHttp.MaxTurns);
  });

  it('PUT /api/settings validates maxRepliesPerCharacter and replyReserve and GET shows the new defaults', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });

    const fresh = (await send(context, 'GET', '/api/settings')).json;
    assert.equal(fresh.scribeInterval, 1);
    assert.equal(fresh.maxRepliesPerCharacter, 1);
    assert.equal(fresh.replyReserve, 3000);

    const accepted = await send(context, 'PUT', '/api/settings', { maxRepliesPerCharacter: 2, replyReserve: 3000 });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.json.maxRepliesPerCharacter, 2);
    assert.equal(accepted.json.replyReserve, 3000);

    for (const invalidValue of [0, 1.5, '3', null, -1]) {
      for (const key of ['maxRepliesPerCharacter', 'replyReserve']) {
        const refused = await send(context, 'PUT', '/api/settings', { [key]: invalidValue });
        assert.equal(refused.status, 400);
        assert.match(refused.json.error, new RegExp(key));
      }
    }
    const tooMany = await send(context, 'PUT', '/api/settings', { maxRepliesPerCharacter: 6 });
    assert.equal(tooMany.status, 400);
    assert.match(tooMany.json.error, /maxRepliesPerCharacter/);
    const maximum = await send(context, 'PUT', '/api/settings', { maxRepliesPerCharacter: 5 });
    assert.equal(maximum.status, 200);
    assert.equal(maximum.json.maxRepliesPerCharacter, 5);
    const bigReserve = await send(context, 'PUT', '/api/settings', { replyReserve: 100000 });
    assert.equal(bigReserve.status, 200);
    await send(context, 'PUT', '/api/settings', { maxRepliesPerCharacter: 2, replyReserve: 3000 });
    const afterRefusals = (await send(context, 'GET', '/api/settings')).json;
    assert.equal(afterRefusals.maxRepliesPerCharacter, 2);
    assert.equal(afterRefusals.replyReserve, 3000);
  });

  it('GET /api/settings returns SceneStyle defaults and PUT /api/settings merges sceneStyles while rejecting unknown names and non-strings', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    const baselineRequests = context.fake.providerRequests.length;

    const fresh = (await send(context, 'GET', '/api/settings')).json;
    assert.deepEqual(fresh.sceneStyles, SceneStyle.Defaults);

    const updated = await send(context, 'PUT', '/api/settings', {
      sceneStyles: { [SceneStyle.Combat]: 'Custom combat prose guidance.' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.sceneStyles[SceneStyle.Combat], 'Custom combat prose guidance.');
    assert.equal(updated.json.sceneStyles[SceneStyle.Explicit], SceneStyle.Defaults[SceneStyle.Explicit]);
    assert.equal(updated.json.sceneStyles[SceneStyle.Investigation], SceneStyle.Defaults[SceneStyle.Investigation]);

    for (const invalidStyles of [null, [], SceneStyle.Combat, 5]) {
      const badShape = await send(context, 'PUT', '/api/settings', { sceneStyles: invalidStyles });
      assert.equal(badShape.status, 400);
    }

    for (const badKey of ['dance', '']) {
      const badKeyResponse = await send(context, 'PUT', '/api/settings', { sceneStyles: { [badKey]: 'Text' } });
      assert.equal(badKeyResponse.status, 400);
    }

    const normalStyleResponse = await send(context, 'PUT', '/api/settings', {
      sceneStyles: { [SceneStyle.None]: SceneStyle.Defaults[SceneStyle.None] },
    });
    assert.equal(normalStyleResponse.status, 200);

    const protoPayload = '{"sceneStyles":{"__proto__":"polluted"}}';
    const protoResponse = await fetch(`${context.started.url}/api/settings`, {
      method: 'PUT',
      headers: context.headers,
      body: protoPayload,
    });
    assert.equal(protoResponse.status, 400);

    for (const badValue of [null, 123, false, ['line'], { nested: 'x' }]) {
      const badValueResponse = await send(context, 'PUT', '/api/settings', {
        sceneStyles: { [SceneStyle.Tension]: badValue },
      });
      assert.equal(badValueResponse.status, 400);
    }

    assert.equal(context.fake.providerRequests.length, baselineRequests);
    const persisted = (await send(context, 'GET', '/api/settings')).json;
    assert.equal(persisted.sceneStyles[SceneStyle.Combat], 'Custom combat prose guidance.');
    assert.equal(persisted.sceneStyles[SceneStyle.Tension], SceneStyle.Defaults[SceneStyle.Tension]);
  });

  it('character routes take a card, name the bad field in a 400, and refuse the old persona keys', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    const campaign = (await send(context, 'POST', '/api/campaigns', { title: 'Card Routes' })).json;
    const charactersPath = `/api/campaigns/${campaign.id}/characters`;

    const created = await send(context, 'POST', charactersPath, {
      slug: 'cardy',
      name: 'Cardy',
      card: { hair: 'red', speechExamples: ['Hm.'] },
    });
    assert.equal(created.status, 201);
    assert.equal(created.json.card.hair, 'red');
    assert.deepEqual(created.json.card.speechExamples, ['Hm.']);
    assert.equal(Object.hasOwn(created.json, 'persona'), false);

    const badHair = await send(context, 'POST', charactersPath, { slug: 'bad', name: 'Bad', card: { hair: 5 } });
    assert.equal(badHair.status, 400);
    assert.match(badHair.json.error, /hair/);
    const badExamples = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, {
      card: { speechExamples: 'Hello.' },
    });
    assert.equal(badExamples.status, 400);
    assert.match(badExamples.json.error, /speechExamples/);

    const baselineRequests = context.fake.providerRequests.length;
    const badCardWithOverride = await send(context, 'POST', charactersPath, {
      slug: 'checked',
      name: 'Checked',
      modelOverride: 'flaky/model',
      card: { hair: 5 },
    });
    assert.equal(badCardWithOverride.status, 400);
    assert.match(badCardWithOverride.json.error, /hair/);
    const badPatchWithOverride = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, {
      modelOverride: 'flaky/model',
      card: { eyes: 7 },
    });
    assert.equal(badPatchWithOverride.status, 400);
    assert.equal(context.fake.providerRequests.length, baselineRequests);

    const clientFiled = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, {
      card: { filedFactIds: { hair: 'F1' } },
    });
    assert.equal(clientFiled.status, 400);
    assert.match(clientFiled.json.error, /filedFactIds/);
    const clientFiledCreate = await send(context, 'POST', charactersPath, {
      slug: 'filed',
      name: 'Filed',
      card: { filedFactIds: {} },
    });
    assert.equal(clientFiledCreate.status, 400);
    assert.match(clientFiledCreate.json.error, /filedFactIds/);

    const partial = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, {
      card: { eyes: 'green' },
    });
    assert.equal(partial.status, 200);
    assert.equal(partial.json.card.eyes, 'green');
    assert.equal(partial.json.card.hair, 'red');
    assert.deepEqual(partial.json.card.speechExamples, ['Hm.']);

    for (const oldKey of ['persona', 'voiceNotes']) {
      const refusedCreate = await send(context, 'POST', charactersPath, { slug: 'old', name: 'Old', [oldKey]: 'x' });
      assert.equal(refusedCreate.status, 400);
      assert.match(refusedCreate.json.error, new RegExp(oldKey));
      const refusedPatch = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, { [oldKey]: 'x' });
      assert.equal(refusedPatch.status, 400);
      assert.match(refusedPatch.json.error, new RegExp(oldKey));
    }
    const listed = (await send(context, 'GET', charactersPath)).json.items;
    assert.equal(listed.length, 1);
    assert.equal(listed[0].card.hair, 'red');
  });

  it('character routes file appearance into the book, start the book only when an appearance field changes, and answer bookHints', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    const campaign = (await send(context, 'POST', '/api/campaigns', { title: 'Card Filing' })).json;
    const charactersPath = `/api/campaigns/${campaign.id}/characters`;
    /**
     * @param {string} campaignId
     * @returns {object}
     * @throws {SyntaxError | TypeError}
     */
    const replayBook = (campaignId) => {
      const row = context.store.getScribeBook(campaignId);
      return ScribeReplay.run(JSON.parse(row.bookJson), []);
    };

    const plain = await send(context, 'POST', charactersPath, { slug: 'plain', name: 'Plain', card: { traits: 'bold' } });
    assert.equal(plain.status, 201);
    assert.deepEqual(plain.json.bookHints, {});
    assert.equal(context.store.getScribeBook(campaign.id), null);
    const renamed = await send(context, 'PATCH', `${charactersPath}/${plain.json.id}`, {
      name: 'Plain Renamed',
      card: { traits: 'bolder', hair: '   ' },
    });
    assert.equal(renamed.status, 200);
    assert.deepEqual(renamed.json.bookHints, {});
    assert.equal(context.store.getScribeBook(campaign.id), null);
    const fetchedPlain = await send(context, 'GET', `${charactersPath}/${plain.json.id}`);
    assert.equal(fetchedPlain.status, 200);
    assert.deepEqual(fetchedPlain.json.bookHints, {});
    assert.equal(fetchedPlain.json.card.traits, 'bolder');
    assert.equal(fetchedPlain.json.name, 'Plain Renamed');

    const refusedHair = await send(context, 'POST', charactersPath, { slug: 'bad', name: 'Bad', card: { hair: 5 } });
    assert.equal(refusedHair.status, 400);
    assert.match(refusedHair.json.error, /hair/);
    const refusedPersona = await send(context, 'POST', charactersPath, {
      slug: 'old',
      name: 'Old',
      persona: 'x',
      card: { hair: 'red' },
    });
    assert.equal(refusedPersona.status, 400);
    assert.match(refusedPersona.json.error, /persona/);
    assert.equal(context.store.getScribeBook(campaign.id), null);

    const archived = await send(context, 'POST', charactersPath, {
      slug: 'ghost',
      name: 'Ghost',
      archived: true,
      card: { hair: 'grey' },
    });
    assert.equal(archived.status, 201);
    assert.equal(archived.json.scribeSubjectId, null);
    assert.deepEqual(archived.json.bookHints, {});
    assert.equal(archived.json.card.hair, 'grey');
    assert.equal(context.store.getScribeBook(campaign.id), null);

    const created = await send(context, 'POST', charactersPath, {
      slug: 'mara',
      name: 'Mara',
      card: { hair: 'red', eyes: 'green', height: "5'6", body: 'slim', features: 'a scar' },
    });
    assert.equal(created.status, 201);
    assert.notEqual(context.store.getScribeBook(campaign.id), null);
    assert.deepEqual(created.json.bookHints, {});
    assert.deepEqual(Object.keys(created.json.card.filedFactIds), ['features']);
    const subjectId = created.json.scribeSubjectId;
    const filed = replayBook(campaign.id).facts.filter((fact) => fact.subject === subjectId);
    assert.deepEqual(
      filed.map((fact) => [fact.category, fact.text, fact.status]),
      [
        ['hair', 'red', 'InForce'],
        ['eyes', 'green', 'InForce'],
        ['build', "5'6; slim", 'InForce'],
        ['feature', 'a scar', 'InForce'],
      ],
    );
    assert.equal(created.json.card.filedFactIds.features, filed.find((fact) => fact.category === 'feature').id);

    const unchanged = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, {
      card: { hair: 'red', traits: 'sly' },
    });
    assert.equal(unchanged.status, 200);
    assert.equal(replayBook(campaign.id).facts.filter((fact) => fact.subject === subjectId).length, 4);

    const dyed = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, {
      card: { hair: 'black', features: 'a burn' },
    });
    assert.equal(dyed.status, 200);
    assert.deepEqual(dyed.json.bookHints, {});
    const refiled = replayBook(campaign.id).facts.filter((fact) => fact.subject === subjectId);
    assert.deepEqual(
      refiled.map((fact) => [fact.category, fact.text, fact.status]),
      [
        ['hair', 'red', 'Reported'],
        ['eyes', 'green', 'InForce'],
        ['build', "5'6; slim", 'InForce'],
        ['feature', 'a scar', 'Removed'],
        ['hair', 'black', 'InForce'],
        ['feature', 'a burn', 'InForce'],
      ],
    );
    assert.equal(dyed.json.card.filedFactIds.features, refiled.at(-1).id);

    const fetched = await send(context, 'GET', `${charactersPath}/${created.json.id}`);
    assert.equal(fetched.status, 200);
    assert.deepEqual(fetched.json.bookHints, {});
    assert.equal(fetched.json.card.hair, 'black');

    const row = context.store.getScribeBook(campaign.id);
    const log = JSON.parse(row.bookJson);
    for (const [category, text] of [['build', 'stocky'], ['hair', 'white']]) {
      ScribeLogCore.rule(log, ScribeReplay.run(log, []), {
        type: ScribeLogCore.Ruling.AddFact,
        subject: subjectId,
        category,
        target: null,
        text,
        hidden: false,
        cite: null,
        position: 0,
        decided: true,
      });
    }
    ScribeLogCore.rule(log, ScribeReplay.run(log, []), {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjectId,
      category: 'feature',
      target: null,
      text: 'a tattoo',
      hidden: false,
      cite: null,
      position: 0,
    });
    context.store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: row.lastTurnSeq, dirty: row.dirty });
    const differing = { build: 'stocky', hair: 'white', features: 'a burn; a tattoo' };
    const hinted = await send(context, 'GET', `${charactersPath}/${created.json.id}`);
    assert.deepEqual(hinted.json.bookHints, differing);
    const renamedAgain = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, { name: 'Mara Two' });
    assert.deepEqual(renamedAgain.json.bookHints, differing);
    const typed = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, {
      card: { height: '?', body: 'stocky', hair: 'white' },
    });
    assert.deepEqual(typed.json.bookHints, { features: 'a burn; a tattoo' });
    const unknownBuild = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, {
      card: { height: '5\'6', body: '?' },
    });
    assert.deepEqual(unknownBuild.json.bookHints, { features: 'a burn; a tattoo' });
    const builds = replayBook(campaign.id).facts.filter((fact) => fact.category === 'build' && fact.status === 'InForce');
    assert.deepEqual(builds.map((fact) => fact.text), ["5'6"]);
    const missing = await send(context, 'GET', `${charactersPath}/no-such-character`);
    assert.equal(missing.status, 404);
    const missingCampaign = await send(context, 'GET', '/api/campaigns/no-such-campaign/characters/x');
    assert.equal(missingCampaign.status, 404);

    const other = (await send(context, 'POST', '/api/campaigns', { title: 'Other' })).json;
    const crossRead = await send(context, 'GET', `/api/campaigns/${other.id}/characters/${created.json.id}`);
    assert.equal(crossRead.status, 404);
  });

  it('saves a card value with no letter or digit as the unknown value and files it', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    const campaign = (await send(context, 'POST', '/api/campaigns', { title: 'Unknown Values' })).json;
    const charactersPath = `/api/campaigns/${campaign.id}/characters`;

    const created = await send(context, 'POST', charactersPath, {
      slug: 'mara',
      name: 'Mara',
      card: { age: '-', speechExamples: ['...'] },
    });
    assert.equal(created.status, 201);
    assert.equal(created.json.card.age, '?');
    assert.deepEqual(created.json.card.speechExamples, ['...']);
    assert.deepEqual(created.json.bookHints, {});

    const patched = await send(context, 'PATCH', `${charactersPath}/${created.json.id}`, { card: { eyes: '...' } });
    assert.equal(patched.status, 200);
    assert.equal(patched.json.card.eyes, '?');
    assert.deepEqual(patched.json.bookHints, {});
    const facts = ScribeReplay.run(JSON.parse(context.store.getScribeBook(campaign.id).bookJson), []).facts;
    assert.deepEqual(facts.map((fact) => [fact.category, fact.text]), [['age', '?'], ['eyes', '?']]);
  });

  it('files the whole card when a character gets its first subject, with and without an existing book', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    const campaign = (await send(context, 'POST', '/api/campaigns', { title: 'First Subject' })).json;
    const charactersPath = `/api/campaigns/${campaign.id}/characters`;

    const ghost = await send(context, 'POST', charactersPath, {
      slug: 'ghost',
      name: 'Ghost',
      archived: true,
      card: { hair: 'grey', eyes: 'pale' },
    });
    assert.equal(ghost.status, 201);
    assert.equal(ghost.json.scribeSubjectId, null);
    assert.equal(context.store.getScribeBook(campaign.id), null);

    const restored = await send(context, 'PATCH', `${charactersPath}/${ghost.json.id}`, { archived: false });
    assert.equal(restored.status, 200);
    assert.notEqual(restored.json.scribeSubjectId, null);
    assert.deepEqual(restored.json.bookHints, {});
    assert.notEqual(context.store.getScribeBook(campaign.id), null);

    const sprite = await send(context, 'POST', charactersPath, {
      slug: 'sprite',
      name: 'Sprite',
      archived: true,
      card: { age: '12' },
    });
    assert.equal(sprite.json.scribeSubjectId, null);
    const woken = await send(context, 'PATCH', `${charactersPath}/${sprite.json.id}`, { archived: false });
    assert.deepEqual(woken.json.bookHints, {});
    assert.deepEqual(
      woken.json.card.filedFactIds,
      {},
    );
    const quiet = await send(context, 'PATCH', `${charactersPath}/${woken.json.id}`, { name: 'Sprite Two' });
    assert.deepEqual(quiet.json.bookHints, {});
    const facts = ScribeReplay.run(JSON.parse(context.store.getScribeBook(campaign.id).bookJson), []).facts;
    assert.equal(facts.filter((fact) => fact.category === 'age').length, 1);
  });

  it('answers the hints of a book subject a created character adopts', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    const campaign = (await send(context, 'POST', '/api/campaigns', { title: 'Adopted Subject' })).json;
    const charactersPath = `/api/campaigns/${campaign.id}/characters`;

    const first = await send(context, 'POST', charactersPath, {
      slug: 'mara',
      name: 'Mara',
      card: { hair: 'red', eyes: 'green' },
    });
    assert.equal(first.status, 201);
    const removed = await send(context, 'DELETE', `${charactersPath}/${first.json.id}`);
    assert.equal(removed.status, 200);

    const second = await send(context, 'POST', charactersPath, {
      slug: 'mara-again',
      name: 'Mara',
      card: { hair: 'black' },
    });
    assert.equal(second.status, 201);
    assert.equal(second.json.scribeSubjectId, first.json.scribeSubjectId);
    assert.deepEqual(second.json.bookHints, { eyes: 'green' });
  });

  it('PUT /api/settings saves an unchecked model with a warning and an unchanged slot sends no request', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    await context.fake.catalog.listModels();
    const baseline = context.fake.providerRequests.length;

    const warned = await send(context, 'PUT', '/api/settings', { models: { main: 'flaky/model' } });
    assert.equal(warned.status, 200);
    assert.equal(warned.json.models.main, 'flaky/model');
    assert.deepEqual(warned.json.warnings, ['The main slot model flaky/model could not be checked: HTTP 500.']);
    assert.deepEqual(context.fake.providerRequests.slice(baseline), ['flaky/model']);

    const unchanged = await send(context, 'PUT', '/api/settings', {
      models: { main: '  flaky/model  ', director: '', composer: '   ' },
      publicOdds: 4,
    });
    assert.equal(unchanged.status, 200);
    assert.deepEqual(unchanged.json.warnings, []);
    assert.equal(unchanged.json.publicOdds, 4);
    assert.equal(context.fake.providerRequests.length, baseline + 1);

    const noModels = await send(context, 'PUT', '/api/settings', { privateOdds: 12 });
    assert.equal(noModels.status, 200);
    assert.deepEqual(noModels.json.warnings, []);
    assert.equal(context.fake.providerRequests.length, baseline + 1);

    const served = await send(context, 'PUT', '/api/settings', { models: { scribe: 'ok/scribe' } });
    assert.equal(served.status, 200);
    assert.deepEqual(served.json.warnings, []);
    assert.equal(served.json.models.scribe, 'ok/scribe');
  });

  it('PUT /api/settings answers 400 for bad models shapes and malformed IDs before any request', async () => {
    const context = await startModelServer();
    await context.fake.catalog.listModels();
    const baseline = context.fake.providerRequests.length;

    for (const [models, expectedError] of [
      ['x', 'models must be an object.'],
      [null, 'models must be an object.'],
      [['a/b'], 'models must be an object.'],
      [5, 'models must be an object.'],
      [{ bogus: 'a/b' }, 'models.bogus is not a model slot.'],
      [{ main: 5 }, 'models.main must be a string.'],
      [{ main: null }, 'models.main must be a string.'],
      [{ main: ['a/b'] }, 'models.main must be a string.'],
      [{ main: 'a/b', scribe: 7 }, 'models.scribe must be a string.'],
      [{ main: "thedrummer/cydonia-24b-v4.1/endpoints?x=" }, "Not saved: the main slot model 'thedrummer/cydonia-24b-v4.1/endpoints?x=' is not a valid OpenRouter model ID."],
      [{ main: 'a/b#c' }, "Not saved: the main slot model 'a/b#c' is not a valid OpenRouter model ID."],
      [{ main: 'a b/c' }, "Not saved: the main slot model 'a b/c' is not a valid OpenRouter model ID."],
      [{ main: 'a/b..c' }, "Not saved: the main slot model 'a/b..c' is not a valid OpenRouter model ID."],
      [{ main: 'no-slash' }, "Not saved: the main slot model 'no-slash' is not a valid OpenRouter model ID."],
    ]) {
      const response = await send(context, 'PUT', '/api/settings', { models, publicOdds: 77 });
      assert.equal(response.status, 400, JSON.stringify(models));
      assert.equal(response.json.error, expectedError, JSON.stringify(models));
    }
    assert.equal(context.fake.providerRequests.length, baseline);
    assert.equal((await send(context, 'GET', '/api/settings')).json.publicOdds, 8);
  });

  it('PUT /api/settings saves nothing when the request aborts during the check', async () => {
    const gate = createGate();
    const context = await startModelServer({
      catalogOptions: {
        answerProvider: async (modelId) => {
          if (modelId === 'slow/model') {
            await gate.promise;
          }
          return undefined;
        },
      },
    });
    await context.fake.catalog.listModels();

    const controller = new AbortController();
    const pending = fetch(`${context.started.url}/api/settings`, {
      method: 'PUT',
      headers: context.headers,
      body: JSON.stringify({ models: { main: 'slow/model' }, publicOdds: 66 }),
      signal: controller.signal,
    });
    await waitUntil(() => context.fake.providerRequests.includes('slow/model'));
    controller.abort();
    await assert.rejects(() => pending);
    await new Promise((resolve) => setTimeout(resolve, 100));
    gate.open();
    await new Promise((resolve) => setTimeout(resolve, 100));

    const settings = (await send(context, 'GET', '/api/settings')).json;
    assert.equal(settings.models.main, '');
    assert.equal(settings.publicOdds, 8);
    assert.equal(context.fake.catalog.modelStatus('slow/model'), null);
  });

  it('character POST and PATCH save nothing when the request aborts during the check', async () => {
    const gate = createGate();
    const context = await startModelServer({
      catalogOptions: {
        answerProvider: async (modelId) => {
          if (modelId === 'slow/model') {
            await gate.promise;
          }
          return undefined;
        },
      },
    });
    await context.fake.catalog.listModels();
    const campaignId = await createCampaignId(context);
    const charactersPath = `/api/campaigns/${campaignId}/characters`;
    const base = { tier: CharacterTier.Main, avatarToken: AvatarToken.Slate };
    const maya = (await send(context, 'POST', charactersPath, {
      ...base, slug: 'maya', name: 'Maya', modelOverride: 'ok/model',
    })).json;

    /**
     * @param {string} method
     * @param {string} pathName
     * @param {object} body
     * @returns {Promise<void>}
     * @throws {Error}
     */
    async function sendAndAbort(method, pathName, body) {
      const controller = new AbortController();
      const slowRequestsBefore = context.fake.providerRequests.filter((modelId) => modelId === 'slow/model').length;
      const pending = fetch(`${context.started.url}${pathName}`, {
        method,
        headers: context.headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      await waitUntil(() => {
        return context.fake.providerRequests.filter((modelId) => modelId === 'slow/model').length > slowRequestsBefore;
      });
      controller.abort();
      await assert.rejects(() => pending);
    }

    await sendAndAbort('POST', charactersPath, { ...base, slug: 'late', name: 'Late', modelOverride: 'slow/model' });
    await sendAndAbort('PATCH', `${charactersPath}/${maya.id}`, { name: 'Maya Renamed', modelOverride: 'slow/model' });
    await new Promise((resolve) => setTimeout(resolve, 100));
    gate.open();
    await new Promise((resolve) => setTimeout(resolve, 100));

    const listed = (await send(context, 'GET', charactersPath)).json;
    assert.equal(listed.total, 1);
    assert.equal(listed.items[0].id, maya.id);
    assert.equal(listed.items[0].name, 'Maya');
    assert.equal(listed.items[0].modelOverride, 'ok/model');
    assert.equal(context.fake.catalog.modelStatus('slow/model'), null);
  });

  it('character create and update check modelOverride: refusal, warning, served, unchanged, cleared and type errors', async () => {
    const context = await startModelServer({ catalogOptions: { answerProvider: deadAnswer } });
    await context.fake.catalog.listModels();
    const campaignId = await createCampaignId(context);
    const charactersPath = `/api/campaigns/${campaignId}/characters`;
    const baseline = context.fake.providerRequests.length;
    const base = { tier: CharacterTier.Main, avatarToken: AvatarToken.Slate };

    const refusedNamed = await send(context, 'POST', charactersPath, { ...base, slug: 'maya', name: 'Maya', modelOverride: 'dead/model' });
    assert.equal(refusedNamed.status, 400);
    assert.equal(refusedNamed.json.error, "Not saved: Maya's model override dead/model is not served by any OpenRouter provider.");
    const refusedUnnamed = await send(context, 'POST', charactersPath, { ...base, slug: 'x', modelOverride: 'dead/model' });
    assert.equal(refusedUnnamed.status, 400);
    assert.equal(refusedUnnamed.json.error, "Not saved: The new character's model override dead/model is not served by any OpenRouter provider.");
    const refusedShape = await send(context, 'POST', charactersPath, { ...base, slug: 'x', name: 'Maya', modelOverride: 'a/b?x=' });
    assert.equal(refusedShape.json.error, "Not saved: Maya's model override 'a/b?x=' is not a valid OpenRouter model ID.");
    assert.equal((await send(context, 'GET', charactersPath)).json.total, 0);

    for (const badType of [5, ['a/b'], {}, true]) {
      const response = await send(context, 'POST', charactersPath, { ...base, slug: 'x', name: 'Maya', modelOverride: badType });
      assert.equal(response.status, 400);
      assert.equal(response.json.error, 'modelOverride must be a string or null.');
    }
    assert.deepEqual(context.fake.providerRequests.slice(baseline), ['dead/model', 'dead/model']);

    const warned = await send(context, 'POST', charactersPath, { ...base, slug: 'pete', name: 'Pete', modelOverride: 'flaky/model' });
    assert.equal(warned.status, 201);
    assert.equal(warned.json.modelOverride, 'flaky/model');
    assert.deepEqual(warned.json.warnings, ["Pete's model override flaky/model could not be checked: HTTP 500."]);

    const served = await send(context, 'POST', charactersPath, { ...base, slug: 'maya', name: 'Maya', modelOverride: 'ok/model' });
    assert.equal(served.status, 201);
    assert.deepEqual(served.json.warnings, []);
    const plain = await send(context, 'POST', charactersPath, { ...base, slug: 'plain', name: 'Plain' });
    assert.equal(plain.status, 201);
    assert.deepEqual(plain.json.warnings, []);

    const afterCreates = context.fake.providerRequests.length;
    const maya = served.json;
    const patchPath = `${charactersPath}/${maya.id}`;
    const unchanged = await send(context, 'PATCH', patchPath, { modelOverride: ' ok/model ', card: { personalitySummary: 'Sharp.' } });
    assert.equal(unchanged.status, 200);
    assert.deepEqual(unchanged.json.warnings, []);
    const noOverrideKey = await send(context, 'PATCH', patchPath, { card: { personalitySummary: 'Sharper.' } });
    assert.equal(noOverrideKey.status, 200);
    assert.deepEqual(noOverrideKey.json.warnings, []);
    assert.equal(context.fake.providerRequests.length, afterCreates);

    const patchRefused = await send(context, 'PATCH', patchPath, { modelOverride: 'dead/model' });
    assert.equal(patchRefused.status, 400);
    assert.equal(patchRefused.json.error, "Not saved: Maya's model override dead/model is not served by any OpenRouter provider.");
    const patchRefusedRenamed = await send(context, 'PATCH', patchPath, { name: ' Maya Renamed ', modelOverride: 'dead/model' });
    assert.equal(patchRefusedRenamed.json.error, "Not saved: Maya Renamed's model override dead/model is not served by any OpenRouter provider.");
    const patchBadType = await send(context, 'PATCH', patchPath, { modelOverride: 5 });
    assert.equal(patchBadType.status, 400);
    assert.equal(patchBadType.json.error, 'modelOverride must be a string or null.');
    const afterRefusals = (await send(context, 'GET', charactersPath)).json.items.find((item) => item.id === maya.id);
    assert.equal(afterRefusals.modelOverride, 'ok/model');
    assert.equal(afterRefusals.name, 'Maya');

    const patchWarned = await send(context, 'PATCH', patchPath, { modelOverride: 'flaky/other' });
    assert.equal(patchWarned.status, 200);
    assert.deepEqual(patchWarned.json.warnings, ["Maya's model override flaky/other could not be checked: HTTP 500."]);

    const requestsBeforeClear = context.fake.providerRequests.length;
    const cleared = await send(context, 'PATCH', patchPath, { modelOverride: null });
    assert.equal(cleared.status, 200);
    assert.equal(cleared.json.modelOverride, null);
    assert.deepEqual(cleared.json.warnings, []);
    assert.equal(context.fake.providerRequests.length, requestsBeforeClear);
  });

  it('runs the override check before the idle check so a busy campaign still gets the check and keeps its old value', async () => {
    const gate = createGate();
    let signalDirectorStarted = null;
    const directorStarted = new Promise((resolve) => {
      signalDirectorStarted = resolve;
    });
    const context = await startModelServer({
      clientHandlers: [
        async () => {
          signalDirectorStarted();
          await gate.promise;
          return new Response(JSON.stringify({ error: { message: 'stopped' } }), { status: 400 });
        },
      ],
    });
    await context.fake.catalog.listModels();
    const campaignId = await createCampaignId(context);
    context.store.updateCampaign(campaignId, {
      models: { director: 'ok/dir', composer: 'ok/comp', main: 'ok/main', recurring: 'ok/rec', scribe: 'ok/scribe' },
    });
    const frost = (await send(context, 'POST', `/api/campaigns/${campaignId}/characters`, {
      slug: 'frost', name: 'Frost', isPlayer: true, tier: CharacterTier.Main, avatarToken: AvatarToken.Slate,
    })).json;
    const lize = (await send(context, 'POST', `/api/campaigns/${campaignId}/characters`, {
      slug: 'lize', name: 'Lize', tier: CharacterTier.Main, avatarToken: AvatarToken.Rose,
    })).json;
    assert.equal((await send(context, 'PATCH', `/api/campaigns/${campaignId}`, {
      sceneState: { presentIds: [frost.id, lize.id], location: 'Harbor' },
    })).status, 200);

    const turnPending = fetch(`${context.started.url}/api/campaigns/${campaignId}/turns`, {
      method: 'POST',
      headers: context.headers,
      body: JSON.stringify({ text: 'Hello Lize.', mode: TurnMode.Normal }),
    });
    await directorStarted;

    const baseline = context.fake.providerRequests.length;
    const busy = await send(context, 'PATCH', `/api/campaigns/${campaignId}/characters/${lize.id}`, { modelOverride: 'late/model' });
    assert.equal(busy.status, 409);
    assert.match(busy.json.error, /Something else is running for this campaign\. Try again when it has finished\./);
    assert.deepEqual(context.fake.providerRequests.slice(baseline), ['late/model']);
    const busyCreate = await send(context, 'POST', `/api/campaigns/${campaignId}/characters`, {
      slug: 'late', name: 'Late', tier: CharacterTier.Main, avatarToken: AvatarToken.Amber, modelOverride: 'late/other',
    });
    assert.equal(busyCreate.status, 409);
    assert.deepEqual(context.fake.providerRequests.slice(baseline), ['late/model', 'late/other']);
    assert.equal(context.store.getCharacter(campaignId, lize.id).modelOverride, null);

    gate.open();
    const turnResponse = await turnPending;
    await turnResponse.text();
  });

  describe('turn and memory block (rulings 6, 10, 11, 12)', () => {
    const ModelBlockConst = Object.freeze({
      PatchMethod: 'PATCH',
      PostMethod: 'POST',
      CampaignsBasePath: '/api/campaigns/',
      OkModel: 'ok/model',
      DeadModel: 'dead/model',
      FlakyModel: 'flaky/model',
      NeverSeenModel: 'never/seen',
      ListDeadModel: 'list/dead',
      ListDeadPaddedModel: 'list/dead  ',
      TypedDeadModel: 'typed/dead',
      TypedServedModel: 'typed/served',
      MemoryUpdateSuffix: '/memory/update',
      ConflictStatus: 409,
      OkStatus: 200,
    });
    const blockedStatuses = [
      ['POST', 'turns', { text: 'Hello.' }],
      ['POST', 'turns/regenerate', {}],
      ['POST', 'memory/update', {}],
      ['POST', 'memory/tell', { action: 'preview', instruction: 'Remember the key.' }],
      ['POST', 'memory/tell', { action: 'commit', operations: [] }],
    ];

    /**
     * @param {object} context
     * @returns {Promise<{campaignId: string, frost: object}>}
     * @throws {Error}
     */
    async function seedCampaign(context) {
      const campaignId = await createCampaignId(context);
      const frost = (await send(context, 'POST', `/api/campaigns/${campaignId}/characters`, {
        slug: 'frost', name: 'Frost', isPlayer: true, tier: CharacterTier.Main, avatarToken: AvatarToken.Slate,
      })).json;
      context.store.commitTurnPair({
        campaignId,
        userTurn: { mode: TurnMode.Normal, rawText: 'Hello.', witnessIds: [frost.id] },
        userBeat: { speakerType: 'player', characterId: frost.id, speakerName: 'Frost', text: 'Hello.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Hi.', witnessIds: [frost.id] },
        assistantBeats: [{ speakerType: 'narrator', characterId: null, speakerName: 'Narrator', text: 'Hi.' }],
        nextSceneState: {
          sceneNumber: 1,
          day: 1,
          timeLabel: 'Evening',
          location: 'Harbor',
          sceneType: 'public',
          presentIds: [frost.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      return { campaignId, frost };
    }

    /**
     * @param {object} context
     * @param {string} campaignId
     * @returns {Promise<number[]>}
     * @throws {Error}
     */
    async function statusesFor(context, campaignId) {
      const statuses = [];
      for (const [method, route, body] of blockedStatuses) {
        statuses.push((await send(context, method, `/api/campaigns/${campaignId}/${route}`, body)).status);
      }
      return statuses;
    }

    it('answers 409 naming the slot on all five routes, Tell preview and commit included', async (testContext) => {
      testContext.mock.method(console, 'error', () => {});
      const context = await startModelServer({
        catalogOptions: { modelIds: ['dead/model', 'ok/model', 'flaky/model'], answerProvider: deadAnswer },
      });
      await context.fake.catalog.listModels();
      const { campaignId } = await seedCampaign(context);
      context.store.updateCampaign(campaignId, {
        models: {
          director: ModelBlockConst.OkModel,
          composer: ModelBlockConst.OkModel,
          main: ModelBlockConst.DeadModel,
          recurring: ModelBlockConst.OkModel,
          scribe: ModelBlockConst.FlakyModel,
        },
      });
      const expected = `Refused: the main slot uses dead/model, which no OpenRouter provider serves (checked ${context.fake.catalog.modelCheckedAt('dead/model')}). Change it in Settings or the character window.`;

      for (const [method, route, body] of blockedStatuses) {
        const response = await send(context, method, `/api/campaigns/${campaignId}/${route}`, body);
        assert.equal(response.status, 409, route);
        assert.equal(response.json.error, expected, route);
        assert.ok(response.text.startsWith('{'), route);
      }

      const badTurn = await send(context, 'POST', `/api/campaigns/${campaignId}/turns`, { text: '   ' });
      assert.equal(badTurn.status, 400);
      const badTell = await send(context, 'POST', `/api/campaigns/${campaignId}/memory/tell`, { action: 'preview' });
      assert.equal(badTell.status, 400);

      context.store.updateCampaign(campaignId, {
        models: {
          director: ModelBlockConst.OkModel,
          composer: ModelBlockConst.OkModel,
          main: ModelBlockConst.OkModel,
          recurring: ModelBlockConst.OkModel,
          scribe: ModelBlockConst.DeadModel,
        },
      });
      const scribeBlocked = await send(context, 'POST', `/api/campaigns/${campaignId}/memory/update`, {});
      assert.equal(scribeBlocked.status, 409);
      assert.match(
        scribeBlocked.json.error,
        /^Refused: the scribe slot uses dead\/model, which no OpenRouter provider serves \(checked \d{4}-\d{2}-\d{2}T[\d:.]+Z\)\. Change it in Settings or the character window\.$/,
      );
    });

    it('blocks on a non-archived override, not on an archived one, and names the character', async () => {
      const context = await startModelServer({
        catalogOptions: { modelIds: ['dead/model', 'ok/model'], answerProvider: deadAnswer },
      });
      await context.fake.catalog.listModels();
      const { campaignId } = await seedCampaign(context);
      context.store.updateCampaign(campaignId, {
        models: {
          director: ModelBlockConst.OkModel,
          composer: ModelBlockConst.OkModel,
          main: ModelBlockConst.OkModel,
          recurring: ModelBlockConst.OkModel,
          scribe: ModelBlockConst.OkModel,
        },
      });
      const maya = context.store.createCharacter(campaignId, {
        slug: 'maya', name: 'Maya', tier: CharacterTier.Main, avatarToken: AvatarToken.Rose, modelOverride: 'dead/model',
      });

      const blocked = await send(context, 'POST', `/api/campaigns/${campaignId}/memory/update`, {});
      assert.equal(blocked.status, 409);
      assert.equal(
        blocked.json.error,
        `Refused: Maya's model override dead/model is not served by any OpenRouter provider (checked ${context.fake.catalog.modelCheckedAt('dead/model')}). Change it in Settings or the character window.`,
      );

      context.store.updateCharacter(campaignId, maya.id, { archived: true });
      for (const status of await statusesFor(context, campaignId)) {
        assert.notEqual(status, 409);
      }
    });

    it('does not block served, unchecked or never-checked configurations, and a turn starts', async (testContext) => {
      testContext.mock.method(console, 'error', () => {});
      const context = await startModelServer({
        catalogOptions: { modelIds: ['ok/model', 'flaky/model'], answerProvider: deadAnswer },
      });
      await context.fake.catalog.listModels();
      const { campaignId } = await seedCampaign(context);

      context.store.updateCampaign(campaignId, {
        models: {
          director: ModelBlockConst.OkModel,
          composer: ModelBlockConst.OkModel,
          main: ModelBlockConst.OkModel,
          recurring: ModelBlockConst.OkModel,
          scribe: ModelBlockConst.OkModel,
        },
      });
      for (const status of await statusesFor(context, campaignId)) {
        assert.notEqual(status, 409);
      }
      const startedTurn = await fetch(`${context.started.url}/api/campaigns/${campaignId}/turns`, {
        method: 'POST',
        headers: context.headers,
        body: JSON.stringify({ text: 'Hello.' }),
      });
      assert.equal(startedTurn.status, 200);
      assert.ok(startedTurn.headers.get('content-type').includes('text/event-stream'));
      await startedTurn.text();

      context.store.updateCampaign(campaignId, {
        models: {
          director: ModelBlockConst.FlakyModel,
          composer: ModelBlockConst.NeverSeenModel,
          main: ModelBlockConst.OkModel,
          recurring: ModelBlockConst.OkModel,
          scribe: ModelBlockConst.OkModel,
        },
      });
      for (const status of await statusesFor(context, campaignId)) {
        assert.notEqual(status, 409);
      }
    });

    it('never blocks any of the five routes on an unserved brainRound model, and still blocks on an old slot', async (testContext) => {
      testContext.mock.method(console, BrainHttp.ConsoleError, () => {});
      const context = await startModelServer({
        catalogOptions: { modelIds: [BrainHttp.DeadModel, BrainHttp.OkModel, BrainHttp.DeadMain], answerProvider: deadAnswer },
      });
      await context.fake.catalog.listModels();
      const { campaignId } = await seedCampaign(context);
      context.store.updateCampaign(campaignId, {
        models: {
          ...Object.fromEntries(BrainHttp.OldSlots.map((slotKey) => [slotKey, BrainHttp.OkModel])),
          [BrainHttp.BrainSlot]: BrainHttp.DeadModel,
        },
      });
      assert.equal(context.fake.catalog.modelStatus(BrainHttp.DeadModel), ModelAvailability.Unserved);
      for (const status of await statusesFor(context, campaignId)) {
        assert.notEqual(status, BrainHttp.Status.Conflict);
      }

      context.store.updateCampaign(campaignId, { models: { [BrainHttp.MainSlot]: BrainHttp.DeadMain } });
      const mainRefusalPrefix = [
        BrainHttp.RefusedPrefix,
        BrainHttp.MainSlot,
        BrainHttp.SlotUses,
        BrainHttp.DeadMain,
        BrainHttp.PrefixEnd,
      ].join(BrainHttp.Blank);
      for (const [method, route, body] of blockedStatuses) {
        const response = await send(context, method, [BrainHttp.CampaignsPath, campaignId, route].join(BrainHttp.PathSeparator), body);
        assert.equal(response.status, BrainHttp.Status.Conflict, route);
        assert.equal(response.json.error.startsWith(mainRefusalPrefix), true, route);
        assert.equal(response.json.error.includes(BrainHttp.BrainSlot), false, route);
      }
    });

    it('allows everything while no model has been checked at all', async (testContext) => {
      testContext.mock.method(console, 'error', () => {});
      const context = await startModelServer({
        catalogOptions: { answerList: () => new Response('down', { status: 503 }) },
      });
      await context.fake.catalog.listModels();
      assert.equal(context.fake.catalog.modelCheckedAt('dead/model'), null);
      const { campaignId } = await seedCampaign(context);
      context.store.updateCampaign(campaignId, {
        models: {
          director: ModelBlockConst.DeadModel,
          composer: ModelBlockConst.DeadModel,
          main: ModelBlockConst.DeadModel,
          recurring: ModelBlockConst.DeadModel,
          scribe: ModelBlockConst.DeadModel,
        },
      });
      for (const status of await statusesFor(context, campaignId)) {
        assert.notEqual(status, 409);
      }
      const saved = await send(
        context,
        ModelBlockConst.PatchMethod,
        `${ModelBlockConst.CampaignsBasePath}${campaignId}`,
        { models: { main: ModelBlockConst.TypedDeadModel } },
      );
      assert.equal(saved.status, 200);
      assert.deepEqual(saved.json.warnings, []);
      assert.equal(context.fake.catalog.modelStatus('dead/model'), null);
    });

    it('a served save-time result lets turns start while every other slot stays unchecked', async (testContext) => {
      testContext.mock.method(console, 'error', () => {});
      const context = await startModelServer({
        catalogOptions: { answerList: () => new Response('down', { status: 503 }), answerProvider: deadAnswer },
      });
      await context.fake.catalog.listModels();
      const { campaignId } = await seedCampaign(context);
      context.store.updateCampaign(campaignId, {
        models: {
          director: ModelBlockConst.DeadModel,
          composer: ModelBlockConst.DeadModel,
          main: ModelBlockConst.DeadModel,
          recurring: ModelBlockConst.DeadModel,
          scribe: ModelBlockConst.DeadModel,
        },
      });
      const saved = await send(
        context,
        ModelBlockConst.PatchMethod,
        `${ModelBlockConst.CampaignsBasePath}${campaignId}`,
        { models: { main: ModelBlockConst.TypedServedModel } },
      );
      assert.equal(saved.status, 200);
      assert.equal(context.fake.catalog.modelStatus('typed/served'), ModelAvailability.Served);
      assert.equal(context.fake.catalog.modelStatus('dead/model'), null);
      for (const status of await statusesFor(context, campaignId)) {
        assert.notEqual(status, 409);
      }
    });

    it('a served save-time result unblocks a model the last refresh found unserved', async () => {
      let flipped = false;
      const context = await startModelServer({
        catalogOptions: {
          modelIds: ['list/dead', 'ok/model'],
          answerProvider: (modelId) => (modelId === 'list/dead' && !flipped ? emptyEndpointsResponse() : undefined),
        },
      });
      await context.fake.catalog.listModels();
      const { campaignId } = await seedCampaign(context);
      context.store.updateCampaign(campaignId, {
        models: {
          director: ModelBlockConst.OkModel,
          composer: ModelBlockConst.OkModel,
          main: ModelBlockConst.ListDeadModel,
          recurring: ModelBlockConst.OkModel,
          scribe: ModelBlockConst.OkModel,
        },
      });
      assert.equal((await send(context, 'POST', `/api/campaigns/${campaignId}/memory/update`, {})).status, 409);

      flipped = true;
      const campaignPatchPath = `${ModelBlockConst.CampaignsBasePath}${campaignId}`;
      const resaved = await send(
        context,
        ModelBlockConst.PatchMethod,
        campaignPatchPath,
        { models: { main: ModelBlockConst.ListDeadPaddedModel } },
      );
      assert.equal(resaved.status, ModelBlockConst.OkStatus);
      const unchangedStillBlocked = await send(context, 'POST', `/api/campaigns/${campaignId}/memory/update`, {});
      assert.equal(unchangedStillBlocked.status, ModelBlockConst.ConflictStatus);

      const moved = await send(
        context,
        ModelBlockConst.PatchMethod,
        campaignPatchPath,
        { models: { main: ModelBlockConst.OkModel } },
      );
      assert.equal(moved.status, ModelBlockConst.OkStatus);
      const reselected = await send(
        context,
        ModelBlockConst.PatchMethod,
        campaignPatchPath,
        { models: { main: ModelBlockConst.ListDeadModel } },
      );
      assert.equal(reselected.status, ModelBlockConst.OkStatus);
      assert.equal(context.fake.catalog.modelStatus(ModelBlockConst.ListDeadModel), ModelAvailability.Served);
      assert.notEqual(
        (
          await send(
            context,
            ModelBlockConst.PostMethod,
            `${ModelBlockConst.CampaignsBasePath}${campaignId}${ModelBlockConst.MemoryUpdateSuffix}`,
            {},
          )
        ).status,
        ModelBlockConst.ConflictStatus,
      );
    });
  });
});

describe('At-lines turn preview and multi-beat HTTP flow', () => {
  const cleanups = [];

  const AT_HTTP = Object.freeze({
    ApiKey: 'sk-at-lines-key',
    CampaignTitle: 'At Lines Chronicle',
    MissingCampaignId: 'missing-campaign-id',
    Models: Object.freeze({
      director: 'openrouter/dir',
      composer: 'openrouter/comp',
      main: 'openrouter/main',
      recurring: 'openrouter/rec',
      scribe: 'openrouter/scribe',
      brainRound: 'openrouter/brain',
    }),
    DeadModel: 'dead/director',
    Location: 'Harbor Inn',
    DayOne: 1,
    TimeEvening: 'Evening',
    GoalAnswer: 'Answer.',
    NarratorDirectiveQuiet: 'Keep it quiet.',
    NarratorLanterns: 'Lanterns swing.',
    ThoughtsToken: 'x',
    LizeReply: '*Lize nods.*\nYes.',
    FrostSlug: 'frost',
    FrostName: 'Frost',
    LizeSlug: 'lize',
    LizeName: 'Lize',
    ViolaSlug: 'viola',
    ViolaName: 'Viola',
    AlaricSlug: 'alaric',
    AlaricName: 'Alaric',
    AldenSlug: 'alden',
    AldenName: 'Alden',
    AliasAl: 'Al',
    SoloTitle: 'Solo At Lines',
    MsWilliamsHandle: 'ms-williams',
    MsWilliamsName: 'Ms Williams',
    MsWilliamsDesc: 'Stern clerk.',
    MsWilliamsHook: 'Counters coins.',
    MsWilliamsLine: 'Hands up.',
    GrimHandle: 'grim',
    GrimName: 'Grim',
    GrimDesc: 'Retired guard.',
    GrimHook: 'Left earlier.',
    GrimLine: 'Wait.',
    SpecOne: 'Rain hammers the shuttered windows of the inn.',
    SpecTwo: 'I bolt the heavy oak door.',
    SpecThree: 'Step away from the ledger!',
    SpecFour: 'Steel scrapes across timber.',
    SpecFive: 'Meanwhile, I slip the key into my cloak pocket.',
    SpecFiveSecret: 'slip the key into my cloak pocket',
    WalkOnSword: 'Bad Guy With Big Sword',
    FollowUpText: 'Is the back latch holding?',
    RainFalls: 'Rain falls.',
    ThunderRolls: 'Thunder rolls.',
    PlainNarrator: 'Narrator: hello',
    LiteralTag: '<narration>x</narration>',
    NarrationRemovedFragment: '@:',
    LegacyNarrationValues: Object.freeze(['x', '', null, 5]),
    BlankText: '   ',
    BlankAtLine: '@:   ',
    AmbiguousPrompt: '@Al: Hello.',
    SimpleHi: 'Hi',
    UnknownFieldValue: 'x',
    BadPreviewNumber: 5,
    EmptyText: '',
    LineSeparator: '\n',
    AtPrefix: '@',
    AtColonPrefix: '@: ',
    AtNarratorPrefix: '@Narrator: ',
    SpeakerColonSpace: ': ',
    NarratorSpeakerName: SpeakerType.label(SpeakerType.Narrator),
    BrainNoneReply: '<none/>',
    TurnsSegment: 'turns',
    PreviewSegment: 'preview',
    BrainSegment: 'brain',
    CharactersSegment: 'characters',
    RoundsSegment: 'rounds',
    CampaignsPrefix: '/api/campaigns/',
    MethodGet: 'GET',
    MethodPost: 'POST',
    ContentTypeJson: 'application/json',
    HeaderOrigin: 'origin',
    HeaderCsrf: 'x-worlds-csrf',
    HeaderContentType: 'content-type',
    EventCommitted: 'committed',
    EventDone: 'done',
    EventError: 'error',
    StatusOk: 200,
    StatusBadRequest: 400,
    StatusForbidden: 403,
    StatusNotFound: 404,
    StatusMethodNotAllowed: 405,
    StatusConflict: 409,
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    Five: 5,
    IndexZero: 0,
    IndexOne: 1,
    IndexTwo: 2,
    IndexThree: 3,
    IndexFour: 4,
    IndexFive: 5,
    IndexSix: 6,
    LlmLimitThirty: 30,
    ApiLimitHundredTwenty: 120,
    ThirtyOneCalls: 31,
    SeqOne: 1,
    SeqTwo: 2,
    SeqThree: 3,
    SeqFour: 4,
    SeqFive: 5,
    SceneBeatIndices: Object.freeze([0, 1, 2, 3]),
    FinishReasonStop: 'stop',
    DefaultUsage: Object.freeze({ prompt_tokens: 50, completion_tokens: 25, cost: 0.0005 }),
  });

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  const directorReply = buildTaggedDirectorReply({
    location: AT_HTTP.Location,
    day: AT_HTTP.DayOne,
    timeLabel: AT_HTTP.TimeEvening,
    sceneType: SceneType.Private,
    presentSlugs: [AT_HTTP.FrostSlug, AT_HTTP.LizeSlug],
    pacing: Director.Settings.Pacing.FocusedOne,
    responders: [{ slug: AT_HTTP.LizeSlug, beatGoal: AT_HTTP.GoalAnswer }],
    narratorDirective: AT_HTTP.NarratorDirectiveQuiet,
  });

  /**
   * @param {number} turnCount
   * @param {{extraHandlers?: Array<object | ((context: object) => Promise<Response> | Response)>, catalogOptions?: object | null, rateLimiter?: RateLimiter | null, setupWorld?: ((context: {store: SqliteStore, campaign: object, frost: object, lize: object, viola: object}) => void) | null}} [options]
   * @returns {Promise<{store: SqliteStore, started: {url: string, port: number, csrfToken: string}, headers: Record<string, string>, campaign: object, frost: object, lize: object, viola: object, calls: Array<{payload: object}>, fakeCatalog: object}>}
   * @throws {Error}
   */
  const boot = async (
    turnCount,
    { extraHandlers = [], catalogOptions = null, rateLimiter = null, setupWorld = null } = {},
  ) => {
    const env = createTempEnvironment({ envApiKey: AT_HTTP.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: { ...AT_HTTP.Models },
      scribeInterval: AT_HTTP.Zero,
      pedantEnabled: false,
    });
    const campaign = store.createCampaign({
      title: AT_HTTP.CampaignTitle,
      sceneState: {
        sceneNumber: AT_HTTP.One,
        day: AT_HTTP.DayOne,
        timeLabel: AT_HTTP.TimeEvening,
        location: AT_HTTP.Location,
        sceneType: SceneType.Private,
        presentIds: [],
        remoteIds: [],
        offscreenNotes: {},
        activeWalkOns: [],
      },
    });
    const frost = store.createCharacter(campaign.id, {
      slug: AT_HTTP.FrostSlug,
      name: AT_HTTP.FrostName,
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Slate,
    });
    const lize = store.createCharacter(campaign.id, {
      slug: AT_HTTP.LizeSlug,
      name: AT_HTTP.LizeName,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Rose,
    });
    const viola = store.createCharacter(campaign.id, {
      slug: AT_HTTP.ViolaSlug,
      name: AT_HTTP.ViolaName,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Plum,
    });
    const updatedCampaign = store.updateCampaign(campaign.id, {
      playerCharacterId: frost.id,
      sceneState: { ...campaign.sceneState, presentIds: [frost.id, lize.id] },
    });
    if (setupWorld !== null) {
      setupWorld({ store, campaign: updatedCampaign, frost, lize, viola });
    }
    const script = [];
    for (let turnIndex = AT_HTTP.Zero; turnIndex < turnCount; turnIndex += AT_HTTP.One) {
      script.push(
        { text: directorReply },
        { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText(AT_HTTP.NarratorLanterns) },
        {
          type: STREAM_HANDLER_TYPE,
          text: buildBrainTaggedText({
            thoughts: AT_HTTP.ThoughtsToken,
            reply: AT_HTTP.LizeReply,
            next: CharacterBrain.Settings.NextNone,
          }),
        },
      );
    }
    script.push(...extraHandlers);
    const { client, calls } = createScriptedOpenRouterClient(script, { store });
    const fakeCatalog = catalogOptions === null
      ? createFakeModelCatalog()
      : createFakeModelCatalog(catalogOptions);
    const serverOptions = {
      config: env.config,
      store,
      client,
      modelCatalog: fakeCatalog.catalog,
    };
    if (rateLimiter !== null) {
      serverOptions.rateLimiter = rateLimiter;
    }
    const server = await WorldsServer.create(serverOptions);
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      [AT_HTTP.HeaderOrigin]: started.url,
      [AT_HTTP.HeaderCsrf]: started.csrfToken,
      [AT_HTTP.HeaderContentType]: AT_HTTP.ContentTypeJson,
    };
    return { store, started, headers, campaign: updatedCampaign, frost, lize, viola, calls, fakeCatalog };
  };

  /**
   * @param {{started: {url: string}, headers: Record<string, string>, campaign: {id: string}}} context
   * @param {string} suffixPath
   * @param {object} body
   * @param {{campaignId?: string, headers?: Record<string, string>, method?: string}} [options]
   * @returns {Promise<Response>}
   * @throws {Error}
   */
  const sendCampaignRequest = (
    context,
    suffixPath,
    body,
    { campaignId = context.campaign.id, headers = context.headers, method = AT_HTTP.MethodPost } = {},
  ) => {
    const requestInit = { method, headers };
    if (method !== AT_HTTP.MethodGet) {
      requestInit.body = JSON.stringify(body);
    }
    return fetch(`${context.started.url}${AT_HTTP.CampaignsPrefix}${campaignId}/${suffixPath}`, requestInit);
  };

  it('executes the spec five-line example across preview, WorldsApi, turns, follow-up history, and brain coverage', async () => {
    const context = await boot(AT_HTTP.Two, {
      extraHandlers: [{ text: AT_HTTP.BrainNoneReply }],
    });
    const fiveLineText = [
      `${AT_HTTP.AtColonPrefix}${AT_HTTP.SpecOne}`,
      `${AT_HTTP.AtPrefix}${AT_HTTP.FrostName}${AT_HTTP.SpeakerColonSpace}${AT_HTTP.SpecTwo}`,
      `${AT_HTTP.AtPrefix}${AT_HTTP.WalkOnSword}${AT_HTTP.SpeakerColonSpace}${AT_HTTP.SpecThree}`,
      `${AT_HTTP.AtNarratorPrefix}${AT_HTTP.SpecFour}`,
      `${AT_HTTP.AtPrefix}${AT_HTTP.ViolaName}${AT_HTTP.SpeakerColonSpace}${AT_HTTP.SpecFive}`,
    ].join(AT_HTTP.LineSeparator);

    const expectedPreview = {
      mode: TurnMode.Normal,
      beats: [
        {
          kind: PlayerBeatKind.Narration,
          speakerName: AT_HTTP.NarratorSpeakerName,
          characterId: null,
          text: AT_HTTP.SpecOne,
        },
        {
          kind: PlayerBeatKind.Player,
          speakerName: AT_HTTP.FrostName,
          characterId: context.frost.id,
          text: AT_HTTP.SpecTwo,
        },
        {
          kind: PlayerBeatKind.WalkOn,
          speakerName: AT_HTTP.WalkOnSword,
          characterId: null,
          text: AT_HTTP.SpecThree,
        },
        {
          kind: PlayerBeatKind.Narration,
          speakerName: AT_HTTP.NarratorSpeakerName,
          characterId: null,
          text: AT_HTTP.SpecFour,
        },
        {
          kind: PlayerBeatKind.Absent,
          speakerName: AT_HTTP.ViolaName,
          characterId: context.viola.id,
          text: AT_HTTP.SpecFive,
        },
      ],
    };

    const previewResponse = await sendCampaignRequest(
      context,
      `${AT_HTTP.TurnsSegment}/${AT_HTTP.PreviewSegment}`,
      { text: fiveLineText },
    );
    assert.equal(previewResponse.status, AT_HTTP.StatusOk);
    assert.deepEqual(await previewResponse.json(), expectedPreview);

    const api = new WorldsApi({
      baseUrl: context.started.url,
      csrfToken: context.started.csrfToken,
      /**
       * @param {string | URL | Request} requestUrl
       * @param {RequestInit} requestInit
       * @returns {Promise<Response>}
       * @throws {Error}
       */
      fetchImpl: async (requestUrl, requestInit) => {
        return await globalThis.fetch(requestUrl, {
          ...requestInit,
          headers: { ...requestInit.headers, [AT_HTTP.HeaderOrigin]: context.started.url },
        });
      },
    });
    const apiPreview = await api.previewTurn(context.campaign.id, fiveLineText);
    assert.deepEqual(apiPreview, expectedPreview);

    const turnOneResponse = await sendCampaignRequest(context, AT_HTTP.TurnsSegment, {
      text: fiveLineText,
      mode: TurnMode.Normal,
    });
    assert.equal(turnOneResponse.status, AT_HTTP.StatusOk);
    const turnOneEvents = await readAllSseEvents(turnOneResponse);
    assert.equal(turnOneEvents.some((eventItem) => eventItem.event === AT_HTTP.EventError), false);
    const committedOne = turnOneEvents.find((eventItem) => eventItem.event === AT_HTTP.EventCommitted);
    const userTurn = committedOne.data.userTurn;

    assert.equal(userTurn.rawText, fiveLineText);
    assert.equal(userTurn.mode, TurnMode.Normal);
    assert.equal(userTurn.beats.length, AT_HTTP.Five);
    assert.deepEqual(
      userTurn.beats.map((beat) => [beat.seq, beat.speakerType, beat.characterId, beat.speakerName, beat.text]),
      [
        [AT_HTTP.SeqOne, SpeakerType.Narrator, null, AT_HTTP.NarratorSpeakerName, AT_HTTP.SpecOne],
        [AT_HTTP.SeqTwo, SpeakerType.Player, context.frost.id, AT_HTTP.FrostName, AT_HTTP.SpecTwo],
        [AT_HTTP.SeqThree, SpeakerType.Character, null, AT_HTTP.WalkOnSword, AT_HTTP.SpecThree],
        [AT_HTTP.SeqFour, SpeakerType.Narrator, null, AT_HTTP.NarratorSpeakerName, AT_HTTP.SpecFour],
        [AT_HTTP.SeqFive, SpeakerType.Character, context.viola.id, AT_HTTP.ViolaName, AT_HTTP.SpecFive],
      ],
    );
    const sceneWitnessIds = [context.frost.id, context.lize.id].sort();
    for (const sceneBeatIndex of AT_HTTP.SceneBeatIndices) {
      assert.deepEqual([...userTurn.beats[sceneBeatIndex].witnessIds].sort(), sceneWitnessIds);
    }
    assert.deepEqual(userTurn.beats[AT_HTTP.IndexFour].witnessIds, [context.viola.id]);
    assert.deepEqual(
      [...userTurn.witnessIds].sort(),
      [context.frost.id, context.lize.id, context.viola.id].sort(),
    );

    const turnTwoResponse = await sendCampaignRequest(context, AT_HTTP.TurnsSegment, {
      text: AT_HTTP.FollowUpText,
      mode: TurnMode.Normal,
    });
    assert.equal(turnTwoResponse.status, AT_HTTP.StatusOk);
    const turnTwoEvents = await readAllSseEvents(turnTwoResponse);
    assert.equal(turnTwoEvents.at(-AT_HTTP.One).event, AT_HTTP.EventDone);

    const followUpLizeMessages = context.calls[AT_HTTP.IndexFive].payload.messages;
    NarratorMessageShape.assertAlternates(followUpLizeMessages);
    assert.equal(followUpLizeMessages.some((message) => message.content.includes(AT_HTTP.SpecTwo)), true);
    assert.equal(followUpLizeMessages.every((message) => !message.content.includes(AT_HTTP.SpecFiveSecret)), true);
    assert.equal(
      followUpLizeMessages.every((message) => !message.content.includes(`${AT_HTTP.ViolaName}${AT_HTTP.SpeakerColonSpace}`)),
      true,
    );

    const brainRoundResponse = await sendCampaignRequest(
      context,
      `${AT_HTTP.BrainSegment}/${AT_HTTP.RoundsSegment}`,
      { characterIds: [context.lize.id] },
    );
    assert.equal(brainRoundResponse.status, AT_HTTP.StatusOk);
    const brainRoundEvents = await readAllSseEvents(brainRoundResponse);
    assert.equal(brainRoundEvents.at(-AT_HTTP.One).event, BrainRoundEvent.Done);

    const lizeBrainRoundPrompt = context.calls[AT_HTTP.IndexSix].payload.messages[AT_HTTP.IndexOne].content;
    assert.equal(lizeBrainRoundPrompt.includes(AT_HTTP.SpecTwo), true);
    assert.equal(lizeBrainRoundPrompt.includes(AT_HTTP.SpecFiveSecret), false);

    const brainCharsResponse = await sendCampaignRequest(
      context,
      `${AT_HTTP.BrainSegment}/${AT_HTTP.CharactersSegment}`,
      {},
      { method: AT_HTTP.MethodGet },
    );
    assert.equal(brainCharsResponse.status, AT_HTTP.StatusOk);
    const brainCharsPayload = await brainCharsResponse.json();
    const violaCoverage = brainCharsPayload.items.find((item) => item.characterId === context.viola.id);
    assert.equal(violaCoverage.newTurns, AT_HTTP.One);
    assert.equal(violaCoverage.covered, true);
  });

  it('enforces preview guards, skips idle lock and model checks, uses Api bucket, and handles solo NPCs', async () => {
    let releaseDirectorGate;
    const directorGate = new Promise((resolve) => {
      releaseDirectorGate = resolve;
    });
    let signalDirectorStarted;
    const directorStarted = new Promise((resolve) => {
      signalDirectorStarted = resolve;
    });
    const deadCatalogOptions = {
      modelIds: [
        AT_HTTP.Models.director,
        AT_HTTP.Models.composer,
        AT_HTTP.Models.main,
        AT_HTTP.Models.recurring,
        AT_HTTP.Models.scribe,
        AT_HTTP.DeadModel,
      ],
      /**
       * @param {string} modelId
       * @returns {Response}
       */
      answerProvider: (modelId) => {
        if (modelId === AT_HTTP.DeadModel) {
          return new Response(JSON.stringify({ data: { endpoints: [] } }), { status: AT_HTTP.StatusOk });
        }
        return new Response(
          JSON.stringify({ data: { endpoints: [{ name: AT_HTTP.Location }] } }),
          { status: AT_HTTP.StatusOk },
        );
      },
    };
    const context = await boot(AT_HTTP.Zero, {
      catalogOptions: deadCatalogOptions,
      rateLimiter: new RateLimiter({
        llmLimit: AT_HTTP.LlmLimitThirty,
        apiLimit: AT_HTTP.ApiLimitHundredTwenty,
      }),
      setupWorld: ({ store, campaign }) => {
        store.createCharacter(campaign.id, {
          slug: AT_HTTP.AlaricSlug,
          name: AT_HTTP.AlaricName,
          aliases: [AT_HTTP.AliasAl],
          tier: CharacterTier.Main,
          avatarToken: AvatarToken.Amber,
        });
        store.createCharacter(campaign.id, {
          slug: AT_HTTP.AldenSlug,
          name: AT_HTTP.AldenName,
          aliases: [AT_HTTP.AliasAl],
          tier: CharacterTier.Main,
          avatarToken: AvatarToken.Teal,
        });
      },
      extraHandlers: [
        async () => {
          signalDirectorStarted();
          await directorGate;
          return new Response(
            JSON.stringify({
              choices: [{ message: { content: directorReply }, finish_reason: AT_HTTP.FinishReasonStop }],
              usage: AT_HTTP.DefaultUsage,
            }),
            { status: AT_HTTP.StatusOk, headers: { [AT_HTTP.HeaderContentType]: AT_HTTP.ContentTypeJson } },
          );
        },
        { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText(AT_HTTP.NarratorLanterns) },
        {
          type: STREAM_HANDLER_TYPE,
          text: buildBrainTaggedText({
            thoughts: AT_HTTP.ThoughtsToken,
            reply: AT_HTTP.LizeReply,
            next: CharacterBrain.Settings.NextNone,
          }),
        },
      ],
    });
    await context.fakeCatalog.catalog.listModels();

    const previewPath = `${AT_HTTP.TurnsSegment}/${AT_HTTP.PreviewSegment}`;
    const noCsrfRes = await sendCampaignRequest(
      context,
      previewPath,
      { text: AT_HTTP.SimpleHi },
      {
        headers: {
          [AT_HTTP.HeaderOrigin]: context.started.url,
          [AT_HTTP.HeaderContentType]: AT_HTTP.ContentTypeJson,
        },
      },
    );
    assert.equal(noCsrfRes.status, AT_HTTP.StatusForbidden);

    const getRes = await sendCampaignRequest(context, previewPath, {}, { method: AT_HTTP.MethodGet });
    assert.equal(getRes.status, AT_HTTP.StatusMethodNotAllowed);

    const notFoundRes = await sendCampaignRequest(
      context,
      previewPath,
      { text: AT_HTTP.SimpleHi },
      { campaignId: AT_HTTP.MissingCampaignId },
    );
    assert.equal(notFoundRes.status, AT_HTTP.StatusNotFound);

    const extraKeyRes = await sendCampaignRequest(context, previewPath, {
      text: AT_HTTP.SimpleHi,
      mode: TurnMode.Normal,
    });
    assert.equal(extraKeyRes.status, AT_HTTP.StatusBadRequest);

    const badTextRes = await sendCampaignRequest(context, previewPath, { text: AT_HTTP.BadPreviewNumber });
    assert.equal(badTextRes.status, AT_HTTP.StatusBadRequest);

    for (const emptyText of [AT_HTTP.BlankText, AT_HTTP.BlankAtLine]) {
      const previewEmptyRes = await sendCampaignRequest(context, previewPath, { text: emptyText });
      const turnEmptyRes = await sendCampaignRequest(context, AT_HTTP.TurnsSegment, {
        text: emptyText,
        mode: TurnMode.Normal,
      });
      assert.equal(previewEmptyRes.status, AT_HTTP.StatusBadRequest);
      assert.equal(turnEmptyRes.status, AT_HTTP.StatusBadRequest);
      assert.equal((await previewEmptyRes.json()).error, PlayerMessageReader.Settings.EmptyBeatsMessage);
      assert.equal((await turnEmptyRes.json()).error, PlayerMessageReader.Settings.EmptyBeatsMessage);
    }

    const previewAmbiguousRes = await sendCampaignRequest(context, previewPath, { text: AT_HTTP.AmbiguousPrompt });
    const turnAmbiguousRes = await sendCampaignRequest(context, AT_HTTP.TurnsSegment, {
      text: AT_HTTP.AmbiguousPrompt,
      mode: TurnMode.Normal,
    });
    assert.equal(previewAmbiguousRes.status, AT_HTTP.StatusBadRequest);
    assert.equal(turnAmbiguousRes.status, AT_HTTP.StatusBadRequest);
    const previewAmbiguousErr = (await previewAmbiguousRes.json()).error;
    const turnAmbiguousErr = (await turnAmbiguousRes.json()).error;
    assert.equal(previewAmbiguousErr, turnAmbiguousErr);
    assert.equal(previewAmbiguousErr.includes(AT_HTTP.AlaricName), true);
    assert.equal(previewAmbiguousErr.includes(AT_HTTP.AldenName), true);

    const inFlightTurnPromise = sendCampaignRequest(context, AT_HTTP.TurnsSegment, {
      text: AT_HTTP.SimpleHi,
      mode: TurnMode.Normal,
    });
    await directorStarted;

    for (let callIndex = AT_HTTP.Zero; callIndex < AT_HTTP.ThirtyOneCalls; callIndex += AT_HTTP.One) {
      const burstPreviewRes = await sendCampaignRequest(context, previewPath, { text: AT_HTTP.SimpleHi });
      assert.equal(burstPreviewRes.status, AT_HTTP.StatusOk);
    }

    releaseDirectorGate();
    const inFlightTurnRes = await inFlightTurnPromise;
    assert.equal(inFlightTurnRes.status, AT_HTTP.StatusOk);
    const inFlightEvents = await readAllSseEvents(inFlightTurnRes);
    assert.equal(inFlightEvents.at(-AT_HTTP.One).event, AT_HTTP.EventDone);

    context.store.updateCampaign(context.campaign.id, {
      models: { ...AT_HTTP.Models, director: AT_HTTP.DeadModel },
    });
    assert.equal(context.fakeCatalog.catalog.modelStatus(AT_HTTP.DeadModel), ModelAvailability.Unserved);
    const blockedTurnRes = await sendCampaignRequest(context, AT_HTTP.TurnsSegment, {
      text: AT_HTTP.SimpleHi,
      mode: TurnMode.Normal,
    });
    assert.equal(blockedTurnRes.status, AT_HTTP.StatusConflict);

    const unservedPreviewRes = await sendCampaignRequest(context, previewPath, { text: AT_HTTP.SimpleHi });
    assert.equal(unservedPreviewRes.status, AT_HTTP.StatusOk);

    const soloCampaign = context.store.createCampaign({
      title: AT_HTTP.SoloTitle,
      campaignType: CampaignType.Solo,
    });
    const soloFrost = context.store.createCharacter(soloCampaign.id, {
      slug: AT_HTTP.FrostSlug,
      name: AT_HTTP.FrostName,
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Slate,
    });
    context.store.updateCampaign(soloCampaign.id, { playerCharacterId: soloFrost.id });
    context.store.createEncounterNpc(soloCampaign.id, {
      handle: AT_HTTP.MsWilliamsHandle,
      name: AT_HTTP.MsWilliamsName,
      appearance: AT_HTTP.MsWilliamsDesc,
      role: AT_HTTP.MsWilliamsHook,
    });
    const grimNpc = context.store.createEncounterNpc(soloCampaign.id, {
      handle: AT_HTTP.GrimHandle,
      name: AT_HTTP.GrimName,
      appearance: AT_HTTP.GrimDesc,
      role: AT_HTTP.GrimHook,
    });
    context.store.updateEncounterNpc(soloCampaign.id, grimNpc.id, { active: false });

    const soloPreviewText = [
      `${AT_HTTP.AtPrefix}${AT_HTTP.MsWilliamsName}${AT_HTTP.SpeakerColonSpace}${AT_HTTP.MsWilliamsLine}`,
      `${AT_HTTP.AtPrefix}${AT_HTTP.GrimName}${AT_HTTP.SpeakerColonSpace}${AT_HTTP.GrimLine}`,
    ].join(AT_HTTP.LineSeparator);
    const soloPreviewRes = await sendCampaignRequest(
      context,
      previewPath,
      { text: soloPreviewText },
      { campaignId: soloCampaign.id },
    );
    assert.equal(soloPreviewRes.status, AT_HTTP.StatusOk);
    assert.deepEqual(await soloPreviewRes.json(), {
      mode: TurnMode.Normal,
      beats: [
        {
          kind: PlayerBeatKind.Character,
          speakerName: AT_HTTP.MsWilliamsName,
          characterId: null,
          text: AT_HTTP.MsWilliamsLine,
        },
        {
          kind: PlayerBeatKind.WalkOn,
          speakerName: AT_HTTP.GrimName,
          characterId: null,
          text: AT_HTTP.GrimLine,
        },
      ],
    });
  });

  it('rejects legacy narration field, commits all-narration @ lines, preserves literal prefixes, and supports blank encounter turns', async () => {
    const context = await boot(AT_HTTP.Five);

    for (const narrationValue of AT_HTTP.LegacyNarrationValues) {
      const legacyRes = await sendCampaignRequest(context, AT_HTTP.TurnsSegment, {
        text: AT_HTTP.SimpleHi,
        narration: narrationValue,
      });
      assert.equal(legacyRes.status, AT_HTTP.StatusBadRequest);
      const legacyPayload = await legacyRes.json();
      assert.equal(legacyPayload.error.includes(AT_HTTP.NarrationRemovedFragment), true);
    }

    const unknownFieldRes = await sendCampaignRequest(context, AT_HTTP.TurnsSegment, {
      text: AT_HTTP.SimpleHi,
      narrations: AT_HTTP.UnknownFieldValue,
    });
    assert.equal(unknownFieldRes.status, AT_HTTP.StatusBadRequest);

    for (const [inputText, expectedMode, expectedSpeaker, expectedText] of [
      [`${AT_HTTP.AtColonPrefix}${AT_HTTP.RainFalls}`, TurnMode.Narrator, SpeakerType.Narrator, AT_HTTP.RainFalls],
      [`${AT_HTTP.AtNarratorPrefix}${AT_HTTP.ThunderRolls}`, TurnMode.Narrator, SpeakerType.Narrator, AT_HTTP.ThunderRolls],
      [AT_HTTP.PlainNarrator, TurnMode.Normal, SpeakerType.Player, AT_HTTP.PlainNarrator],
      [AT_HTTP.LiteralTag, TurnMode.Normal, SpeakerType.Player, AT_HTTP.LiteralTag],
    ]) {
      const turnRes = await sendCampaignRequest(context, AT_HTTP.TurnsSegment, {
        text: inputText,
        mode: TurnMode.Normal,
      });
      assert.equal(turnRes.status, AT_HTTP.StatusOk);
      const events = await readAllSseEvents(turnRes);
      const committed = events.find((eventItem) => eventItem.event === AT_HTTP.EventCommitted);
      assert.equal(committed.data.userTurn.mode, expectedMode);
      assert.deepEqual(
        committed.data.userTurn.beats.map((beat) => [beat.speakerType, beat.text]),
        [[expectedSpeaker, expectedText]],
      );
    }

    const encounterRes = await sendCampaignRequest(context, AT_HTTP.TurnsSegment, {
      text: AT_HTTP.EmptyText,
      mode: TurnMode.Encounter,
    });
    assert.equal(encounterRes.status, AT_HTTP.StatusOk);
    const encounterEvents = await readAllSseEvents(encounterRes);
    const encounterCommitted = encounterEvents.find((eventItem) => eventItem.event === AT_HTTP.EventCommitted);
    assert.equal(encounterCommitted.data.userTurn, null);
    assert.equal(encounterCommitted.data.assistantTurn.mode, TurnMode.Encounter);
    assert.equal(encounterCommitted.data.assistantTurn.rawText.length > AT_HTTP.Zero, true);
  });
});

describe('Scene style pin, sequential SSE lifecycle, warning continuation, and disconnect over HTTP', () => {
  const cleanups = [];
  const INVALID_STYLE_NAME = 'dance';
  const BAD_STYLE_NUMBER = 5;
  const FIRST_BRAIN_ERROR_STATUS = 401;
  const SSE_DONE_EVENT = 'done';

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {Array<object | ((context: {payload: object, url: string, init: object, callIndex: number}) => Promise<Response> | Response)>} handlers
   * @returns {Promise<{store: SqliteStore, started: {url: string, port: number, csrfToken: string}, headers: Record<string, string>, campaign: object, frost: object, lize: object, collette: object, calls: Array<{payload: object}>}>}
   * @throws {Error}
   */
  async function bootStyleServer(handlers) {
    const env = createTempEnvironment({ envApiKey: 'sk-style-http-key' });
    const store = new SqliteStore(env.config.dbPath);
    const { client, calls } = createScriptedOpenRouterClient(handlers, { store });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog({
        modelIds: ['openrouter/dir', 'openrouter/comp', 'openrouter/main', 'openrouter/rec', 'openrouter/scribe'],
      }).catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      origin: started.url,
      'x-worlds-csrf': started.csrfToken,
      'content-type': 'application/json',
    };
    await fetch(`${started.url}/api/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        models: {
          director: 'openrouter/dir',
          composer: 'openrouter/comp',
          main: 'openrouter/main',
          recurring: 'openrouter/rec',
          scribe: 'openrouter/scribe',
          muse: 'openrouter/muse',
        },
        publicOdds: 0,
        privateOdds: 0,
        scribeInterval: 0,
        pedantEnabled: false,
      }),
    });
    const campaign = await (await fetch(`${started.url}/api/campaigns`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Style & Sequence HTTP' }),
    })).json();
    const frost = await (await fetch(`${started.url}/api/campaigns/${campaign.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'frost',
        name: 'Frost',
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      }),
    })).json();
    const lize = await (await fetch(`${started.url}/api/campaigns/${campaign.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'lize',
        name: 'Lize',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      }),
    })).json();
    const collette = await (await fetch(`${started.url}/api/campaigns/${campaign.id}/characters`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        slug: 'collette',
        name: 'Collette',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      }),
    })).json();
    const patched = await (await fetch(`${started.url}/api/campaigns/${campaign.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        sceneState: {
          ...campaign.sceneState,
          location: 'Oak Study',
          presentIds: [frost.id, lize.id, collette.id],
        },
      }),
    })).json();
    return { store, started, headers, campaign: patched, frost, lize, collette, calls };
  }

  it('validates PATCH sceneState pinnedStyle/style, overrides Director style when pinned, clears pin on scene change, and continues SSE turn after 1st brain error', async () => {
    const context = await bootStyleServer([
      {
        text: buildTaggedDirectorReply({
          location: 'Oak Study',
          day: 1,
          timeLabel: 'Morning',
          sceneType: SceneType.Private,
          presentSlugs: ['frost', 'lize', 'collette'],
          pacing: Director.Settings.Pacing.GroupBanter,
          responders: [
            { slug: 'lize', beatGoal: 'Answer first.' },
            { slug: 'collette', beatGoal: 'Follow up.' },
          ],
          narratorDirective: 'Set the mood.',
          style: SceneStyle.Banter,
        }),
      },
      { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText('Rain lashes the glass.') },
      { type: ERROR_HANDLER_TYPE, status: FIRST_BRAIN_ERROR_STATUS, message: 'Lize upstream down' },
      {
        type: STREAM_HANDLER_TYPE,
        text: buildBrainTaggedText({
          thoughts: 'Stay composed.',
          reply: '*Collette lights the taper.*\nQuiet tonight.',
          next: CharacterBrain.Settings.NextNone,
        }),
      },
      {
        text: buildTaggedDirectorReply({
          sceneChanged: true,
          location: 'Harbor Pier',
          day: 1,
          timeLabel: 'Morning',
          sceneType: SceneType.Public,
          presentSlugs: ['frost', 'lize'],
          pacing: Director.Settings.Pacing.FocusedOne,
          responders: [{ slug: 'lize', beatGoal: 'Watch the dock.' }],
          narratorDirective: 'Step outside.',
          style: SceneStyle.Combat,
        }),
      },
      { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText('Cold wind whips across the planks.') },
      {
        type: STREAM_HANDLER_TYPE,
        text: buildBrainTaggedText({
          thoughts: 'Draw the blade.',
          reply: '*Lize shifts her stance.*\nEyes on the pier.',
          next: CharacterBrain.Settings.NextNone,
        }),
      },
    ]);

    const invalidPinRes = await fetch(`${context.started.url}/api/campaigns/${context.campaign.id}`, {
      method: 'PATCH',
      headers: context.headers,
      body: JSON.stringify({ sceneState: { pinnedStyle: INVALID_STYLE_NAME } }),
    });
    assert.equal(invalidPinRes.status, 400);

    const invalidTypePinRes = await fetch(`${context.started.url}/api/campaigns/${context.campaign.id}`, {
      method: 'PATCH',
      headers: context.headers,
      body: JSON.stringify({ sceneState: { pinnedStyle: BAD_STYLE_NUMBER } }),
    });
    assert.equal(invalidTypePinRes.status, 400);

    const invalidStyleRes = await fetch(`${context.started.url}/api/campaigns/${context.campaign.id}`, {
      method: 'PATCH',
      headers: context.headers,
      body: JSON.stringify({ sceneState: { style: INVALID_STYLE_NAME } }),
    });
    assert.equal(invalidStyleRes.status, 400);

    const pinRes = await fetch(`${context.started.url}/api/campaigns/${context.campaign.id}`, {
      method: 'PATCH',
      headers: context.headers,
      body: JSON.stringify({ sceneState: { pinnedStyle: SceneStyle.Explicit } }),
    });
    assert.equal(pinRes.status, 200);
    const pinnedCampaign = await pinRes.json();
    assert.equal(pinnedCampaign.sceneState.pinnedStyle, SceneStyle.Explicit);

    const unpinRes = await fetch(`${context.started.url}/api/campaigns/${context.campaign.id}`, {
      method: 'PATCH',
      headers: context.headers,
      body: JSON.stringify({ sceneState: { pinnedStyle: null } }),
    });
    assert.equal(unpinRes.status, 200);
    assert.equal((await unpinRes.json()).sceneState.pinnedStyle, null);

    await fetch(`${context.started.url}/api/campaigns/${context.campaign.id}`, {
      method: 'PATCH',
      headers: context.headers,
      body: JSON.stringify({
        contentCeiling: ContentCeiling.Explicit,
        sceneState: { pinnedStyle: SceneStyle.Explicit },
      }),
    });

    const firstTurnRes = await fetch(`${context.started.url}/api/campaigns/${context.campaign.id}/turns`, {
      method: 'POST',
      headers: context.headers,
      body: JSON.stringify({ text: 'Pour the wine.', mode: TurnMode.Normal }),
    });
    assert.equal(firstTurnRes.status, 200);
    const firstEvents = await readAllSseEvents(firstTurnRes);
    const firstPhases = firstEvents
      .filter((item) => item.event === TurnEngine.Settings.Event.Phase)
      .map((item) => item.data.phase);
    assert.deepEqual(firstPhases, [
      TurnEngine.Settings.Phase.Directing,
      TurnEngine.Settings.Phase.DirectorDone,
      TurnEngine.Settings.Phase.Narrating,
      TurnEngine.Settings.Phase.Replying,
      TurnEngine.Settings.Phase.Replying,
    ]);
    const warningEvent = firstEvents.find((item) => item.event === TurnEngine.Settings.Event.Warning);
    assert.ok(warningEvent !== undefined);
    assert.equal(warningEvent.data.stage, SpendStage.Mind);
    assert.equal(warningEvent.data.message.includes('Lize'), true);
    const firstDone = firstEvents.find((item) => item.event === SSE_DONE_EVENT);
    assert.equal(firstDone.data.sceneState.style, SceneStyle.Explicit);
    assert.equal(firstDone.data.sceneState.pinnedStyle, SceneStyle.Explicit);
    assert.equal(firstDone.data.assistantTurn.beats.length, 2);
    assert.equal(firstDone.data.assistantTurn.beats[0].speakerType, SpeakerType.Narrator);
    assert.equal(firstDone.data.assistantTurn.beats[1].speakerName, 'Collette');

    const settings = context.store.getSettings();
    assert.equal(
      NarratorMessageShape.finalUserContent(context.calls[1].payload.messages).includes(
        settings.sceneStyles[SceneStyle.Explicit],
      ),
      true,
    );
    assert.equal(
      NarratorMessageShape.finalUserContent(context.calls[2].payload.messages).includes(
        settings.sceneStyles[SceneStyle.Explicit],
      ),
      true,
    );
    assert.equal(
      NarratorMessageShape.finalUserContent(context.calls[3].payload.messages).includes(
        settings.sceneStyles[SceneStyle.Explicit],
      ),
      true,
    );

    const secondTurnRes = await fetch(`${context.started.url}/api/campaigns/${context.campaign.id}/turns`, {
      method: 'POST',
      headers: context.headers,
      body: JSON.stringify({ text: 'We step out onto the pier.', mode: TurnMode.Normal }),
    });
    assert.equal(secondTurnRes.status, 200);
    const secondEvents = await readAllSseEvents(secondTurnRes);
    const secondDone = secondEvents.find((item) => item.event === SSE_DONE_EVENT);
    assert.equal(secondDone.data.sceneState.pinnedStyle, null);
    assert.equal(secondDone.data.sceneState.style, SceneStyle.Combat);
    assert.equal(
      NarratorMessageShape.finalUserContent(context.calls[5].payload.messages).includes(
        settings.sceneStyles[SceneStyle.Combat],
      ),
      true,
    );
    assert.equal(
      NarratorMessageShape.finalUserContent(context.calls[6].payload.messages).includes(
        settings.sceneStyles[SceneStyle.Combat],
      ),
      true,
    );
  });

  it('aborts during second sequential brain on client disconnect and leaves zero committed turns', async () => {
    const secondBrainGate = createGate();
    let secondBrainAborted = false;

    const context = await bootStyleServer([
      {
        text: buildTaggedDirectorReply({
          location: 'Oak Study',
          day: 1,
          timeLabel: 'Morning',
          sceneType: SceneType.Private,
          presentSlugs: ['frost', 'lize', 'collette'],
          pacing: Director.Settings.Pacing.GroupBanter,
          responders: [
            { slug: 'lize', beatGoal: 'Answer.' },
            { slug: 'collette', beatGoal: 'Wait for abort.' },
          ],
          narratorDirective: 'Rain falls.',
          style: SceneStyle.Tension,
        }),
      },
      { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText('Rain taps the sill.') },
      {
        type: STREAM_HANDLER_TYPE,
        text: buildBrainTaggedText({
          thoughts: 'First done.',
          reply: 'Ready.',
          next: CharacterBrain.Settings.NextNone,
        }),
      },
      ({ init }) => {
        secondBrainGate.open();
        return new Promise((resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            secondBrainAborted = true;
            reject(new AbortError(AbortError.Settings.TurnMessage));
          }, { once: true });
        });
      },
    ]);

    const abortController = new AbortController();
    const response = await fetch(`${context.started.url}/api/campaigns/${context.campaign.id}/turns`, {
      method: 'POST',
      headers: context.headers,
      signal: abortController.signal,
      body: JSON.stringify({ text: 'Hold still.', mode: TurnMode.Normal }),
    });
    assert.equal(response.status, 200);
    const bodyPromise = response.text();

    await secondBrainGate.promise;
    abortController.abort();

    await assert.rejects(bodyPromise, (error) => error.name === AbortError.Settings.Name);
    await waitUntil(() => secondBrainAborted);

    assert.equal(context.store.listTurns(context.campaign.id).total, 0);
    assert.equal(context.store.getCampaign(context.campaign.id).sceneState.style, SceneStyle.None);
    const todayUtc = new Date().toISOString().slice(0, 10);
    assert.equal(context.store.getDailySpend(todayUtc).callCount, 3);
  });
});

describe('GET /api/campaigns/:id/characters search and WorldsApi.listCharacters', () => {
  const SEARCH_HTTP = Object.freeze({
    MethodGet: 'GET',
    MethodPost: 'POST',
    StatusOk: 200,
    StatusCreated: 201,
    StatusBadRequest: 400,
    OriginHeader: 'origin',
    CsrfHeader: 'x-worlds-csrf',
    ContentTypeHeader: 'content-type',
    JsonMimePrefix: 'application/json',
    QueryParam: 'q',
    QueryErrorMessage: 'q must be at most 100 characters without control characters.',
    ExactNonAsciiName: 'Élodie',
    SqlInjectionPayload: "' OR 1=1 --",
    ExpectedMaxQueryLength: 100,
    PaddingPrefix: '  ',
    ValenQuery: 'valen',
    KestrelQuery: 'kestrel',
    CampaignsPath: '/api/campaigns',
    CharactersSegment: 'characters',
    PageSize: 2,
    FillerChar: 'a',
    ControlRanges: Object.freeze([
      Object.freeze({ first: 0x00, last: 0x1f }),
      Object.freeze({ first: 0x7f, last: 0x9f }),
    ]),
    AcceptedNeighbourCodes: Object.freeze([0x20, 0x7e, 0xa0, 0x200b, 0x202e]),
    TrimmedControlCodes: Object.freeze([0x09, 0x0a, 0x0b, 0x0c, 0x0d]),
    JsonProbes: Object.freeze(['[', ']', '"', ',']),
  });
  const QUERY_PATH_SUFFIX = `?${SEARCH_HTTP.QueryParam}=`;

  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @returns {Promise<{env: object, store: SqliteStore, server: WorldsServer, started: {url: string, port: number, csrfToken: string}, headers: Record<string, string>}>}
   * @throws {Error}
   */
  async function startSearchServer() {
    const env = createTempEnvironment({ envApiKey: 'sk-search-http-key' });
    const store = new SqliteStore(env.config.dbPath);
    const { client } = createScriptedOpenRouterClient([], { store });
    const fake = createFakeModelCatalog();
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      [SEARCH_HTTP.OriginHeader]: started.url,
      [SEARCH_HTTP.CsrfHeader]: started.csrfToken,
      [SEARCH_HTTP.ContentTypeHeader]: SEARCH_HTTP.JsonMimePrefix,
    };
    return { env, store, server, started, headers };
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} method
   * @param {string} pathName
   * @param {unknown} [body]
   * @returns {Promise<{status: number, json: any}>}
   * @throws {Error}
   * @throws {SyntaxError}
   */
  async function requestJson(context, method, pathName, body = undefined) {
    const response = await fetch(`${context.started.url}${pathName}`, {
      method,
      headers: context.headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    const contentType = response.headers.get(SEARCH_HTTP.ContentTypeHeader);
    const json = contentType.startsWith(SEARCH_HTTP.JsonMimePrefix) ? JSON.parse(text) : null;
    return { status: response.status, json };
  }

  /**
   * @param {string} campaignId
   * @returns {string}
   */
  function buildCharactersPath(campaignId) {
    return `${SEARCH_HTTP.CampaignsPath}/${campaignId}/${SEARCH_HTTP.CharactersSegment}`;
  }

  /**
   * @param {number} code
   * @returns {string}
   */
  function buildFilledProbe(code) {
    return `${SEARCH_HTTP.FillerChar}${String.fromCharCode(code)}${SEARCH_HTTP.FillerChar}`;
  }

  /**
   * @param {string} queryPath
   * @param {string} queryText
   * @returns {string}
   * @throws {URIError}
   */
  function buildQueryUrl(queryPath, queryText) {
    return `${queryPath}${encodeURIComponent(queryText)}`;
  }

  /**
   * @param {{status: number, json: any}} rejected
   * @returns {void}
   * @throws {Error}
   */
  function assertQueryRejected(rejected) {
    assert.equal(rejected.status, SEARCH_HTTP.StatusBadRequest);
    assert.equal(rejected.json.error, SEARCH_HTTP.QueryErrorMessage);
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} campaignId
   * @param {Record<string, unknown>} payload
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async function createSearchCharacter(context, campaignId, payload) {
    const created = await requestJson(
      context,
      SEARCH_HTTP.MethodPost,
      buildCharactersPath(campaignId),
      payload,
    );
    assert.equal(created.status, SEARCH_HTTP.StatusCreated);
    return created.json;
  }

  it('filters by name, slug, alias, encoded wildcards, non-ASCII exact case, includeArchived, and pagination cursor', async () => {
    const context = await startSearchServer();
    const campaignRes = await requestJson(context, SEARCH_HTTP.MethodPost, SEARCH_HTTP.CampaignsPath, {
      title: 'HTTP Cast Search',
    });
    assert.equal(campaignRes.status, SEARCH_HTTP.StatusCreated);
    const campaignId = campaignRes.json.id;
    const queryPath = `${buildCharactersPath(campaignId)}${QUERY_PATH_SUFFIX}`;
    const valenQueryPath = `${queryPath}${SEARCH_HTTP.ValenQuery}`;
    const pagedPath = `${valenQueryPath}&limit=${SEARCH_HTTP.PageSize}`;
    const repeatedQueryPart = `&${SEARCH_HTTP.QueryParam}=`;
    const valenThenLaterQueryPath = `${valenQueryPath}${repeatedQueryPart}`;

    const valenAlpha = await createSearchCharacter(context, campaignId, {
      slug: 'valen-alpha',
      name: 'Valen Alpha',
      aliases: ['Harbor Warden'],
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Sage,
    });
    const valenBeta = await createSearchCharacter(context, campaignId, {
      slug: 'valen-beta',
      name: 'Valen Beta',
      aliases: ['Watchman'],
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Rose,
    });
    const slugMatch = await createSearchCharacter(context, campaignId, {
      slug: 'dock-valen-three',
      name: 'Kestrel Marsh',
      aliases: ['Quiet Blade'],
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Amber,
    });
    const archivedValen = await createSearchCharacter(context, campaignId, {
      slug: 'valen-archived',
      name: 'Valen Archived',
      aliases: ['Retired Warden'],
      archived: true,
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Slate,
    });
    const pctChar = await createSearchCharacter(context, campaignId, {
      slug: 'pct-char',
      name: '100% Pure',
      aliases: ['Literal_Under', 'Back\\Slash'],
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Teal,
    });
    const elodie = await createSearchCharacter(context, campaignId, {
      slug: 'elodie-char',
      name: SEARCH_HTTP.ExactNonAsciiName,
      aliases: ['Silver Lantern'],
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Indigo,
    });

    const byAlias = await requestJson(context, SEARCH_HTTP.MethodGet, `${queryPath}QUIET%20BLADE`);
    assert.equal(byAlias.status, SEARCH_HTTP.StatusOk);
    assert.equal(byAlias.json.total, 1);
    assert.deepEqual(byAlias.json.items.map((item) => item.id), [slugMatch.id]);

    const bySlug = await requestJson(context, SEARCH_HTTP.MethodGet, `${queryPath}dock-valen`);
    assert.equal(bySlug.status, SEARCH_HTTP.StatusOk);
    assert.equal(bySlug.json.total, 1);
    assert.deepEqual(bySlug.json.items.map((item) => item.id), [slugMatch.id]);

    const byPercent = await requestJson(context, SEARCH_HTTP.MethodGet, `${queryPath}%25`);
    assert.equal(byPercent.status, SEARCH_HTTP.StatusOk);
    assert.equal(byPercent.json.total, 1);
    assert.deepEqual(byPercent.json.items.map((item) => item.id), [pctChar.id]);

    const byUnderscore = await requestJson(context, SEARCH_HTTP.MethodGet, `${queryPath}%5F`);
    assert.equal(byUnderscore.status, SEARCH_HTTP.StatusOk);
    assert.equal(byUnderscore.json.total, 1);
    assert.deepEqual(byUnderscore.json.items.map((item) => item.id), [pctChar.id]);

    const byBackslash = await requestJson(context, SEARCH_HTTP.MethodGet, `${queryPath}%5C`);
    assert.equal(byBackslash.status, SEARCH_HTTP.StatusOk);
    assert.equal(byBackslash.json.total, 1);
    assert.deepEqual(byBackslash.json.items.map((item) => item.id), [pctChar.id]);

    const byNonAscii = await requestJson(
      context,
      SEARCH_HTTP.MethodGet,
      buildQueryUrl(queryPath, SEARCH_HTTP.ExactNonAsciiName),
    );
    assert.equal(byNonAscii.status, SEARCH_HTTP.StatusOk);
    assert.equal(byNonAscii.json.total, 1);
    assert.deepEqual(byNonAscii.json.items.map((item) => item.id), [elodie.id]);

    const sqlInjectionRes = await requestJson(
      context,
      SEARCH_HTTP.MethodGet,
      buildQueryUrl(queryPath, SEARCH_HTTP.SqlInjectionPayload),
    );
    assert.equal(sqlInjectionRes.status, SEARCH_HTTP.StatusOk);
    assert.equal(sqlInjectionRes.json.total, 0);

    for (const jsonProbe of SEARCH_HTTP.JsonProbes) {
      const probeRes = await requestJson(
        context,
        SEARCH_HTTP.MethodGet,
        buildQueryUrl(queryPath, jsonProbe),
      );
      assert.equal(probeRes.status, SEARCH_HTTP.StatusOk);
      assert.equal(probeRes.json.total, 0);
    }

    const blankRes = await requestJson(context, SEARCH_HTTP.MethodGet, `${queryPath}%20%20%20`);
    assert.equal(blankRes.status, SEARCH_HTTP.StatusOk);
    assert.equal(blankRes.json.total, 5);

    const pageOne = await requestJson(context, SEARCH_HTTP.MethodGet, pagedPath);
    assert.equal(pageOne.status, SEARCH_HTTP.StatusOk);
    assert.equal(pageOne.json.total, 3);
    assert.equal(pageOne.json.items.length, 2);
    assert.notEqual(pageOne.json.nextCursor, null);

    const pageTwo = await requestJson(
      context,
      SEARCH_HTTP.MethodGet,
      `${pagedPath}&after=${encodeURIComponent(pageOne.json.nextCursor)}`,
    );
    assert.equal(pageTwo.status, SEARCH_HTTP.StatusOk);
    assert.equal(pageTwo.json.total, 3);
    assert.equal(pageTwo.json.items.length, 1);
    assert.equal(pageTwo.json.nextCursor, null);
    assert.deepEqual(
      [...pageOne.json.items, ...pageTwo.json.items].map((item) => item.id),
      [slugMatch.id, valenAlpha.id, valenBeta.id],
    );

    const archivedRes = await requestJson(
      context,
      SEARCH_HTTP.MethodGet,
      `${valenQueryPath}&includeArchived=true`,
    );
    assert.equal(archivedRes.status, SEARCH_HTTP.StatusOk);
    assert.equal(archivedRes.json.total, 4);
    assert.deepEqual(
      archivedRes.json.items.map((item) => item.id),
      [slugMatch.id, valenAlpha.id, archivedValen.id, valenBeta.id],
    );

    const firstQueryWins = await requestJson(
      context,
      SEARCH_HTTP.MethodGet,
      `${valenThenLaterQueryPath}${SEARCH_HTTP.KestrelQuery}`,
    );
    assert.equal(firstQueryWins.status, SEARCH_HTTP.StatusOk);
    assert.equal(firstQueryWins.json.total, 3);
    assert.deepEqual(
      firstQueryWins.json.items.map((item) => item.id),
      [slugMatch.id, valenAlpha.id, valenBeta.id],
    );

    const firstQueryWinsReversed = await requestJson(
      context,
      SEARCH_HTTP.MethodGet,
      `${queryPath}${SEARCH_HTTP.KestrelQuery}${repeatedQueryPart}${SEARCH_HTTP.ValenQuery}`,
    );
    assert.equal(firstQueryWinsReversed.status, SEARCH_HTTP.StatusOk);
    assert.equal(firstQueryWinsReversed.json.total, 1);
    assert.deepEqual(firstQueryWinsReversed.json.items.map((item) => item.id), [slugMatch.id]);

    const [firstControlRange] = SEARCH_HTTP.ControlRanges;
    const laterControlIgnored = await requestJson(
      context,
      SEARCH_HTTP.MethodGet,
      buildQueryUrl(valenThenLaterQueryPath, buildFilledProbe(firstControlRange.first)),
    );
    assert.equal(laterControlIgnored.status, SEARCH_HTTP.StatusOk);
    assert.equal(laterControlIgnored.json.total, 3);

    const laterOverLengthIgnored = await requestJson(
      context,
      SEARCH_HTTP.MethodGet,
      buildQueryUrl(
        valenThenLaterQueryPath,
        SEARCH_HTTP.FillerChar.repeat(SEARCH_HTTP.ExpectedMaxQueryLength + 1),
      ),
    );
    assert.equal(laterOverLengthIgnored.status, SEARCH_HTTP.StatusOk);
    assert.equal(laterOverLengthIgnored.json.total, 3);

    const recordedUrls = [];
    const api = new WorldsApi({
      baseUrl: context.started.url,
      csrfToken: context.started.csrfToken,
      /**
       * @param {string | URL | Request} requestUrl
       * @param {RequestInit} [requestInit]
       * @returns {Promise<Response>}
       * @throws {Error}
       */
      fetchImpl: async (requestUrl, requestInit) => {
        recordedUrls.push(new URL(String(requestUrl)));
        return await globalThis.fetch(requestUrl, requestInit);
      },
    });
    const paddedValen = `${SEARCH_HTTP.PaddingPrefix}${SEARCH_HTTP.ValenQuery}${SEARCH_HTTP.PaddingPrefix}`;
    const apiPageOne = await api.listCharacters(campaignId, { query: paddedValen, limit: SEARCH_HTTP.PageSize });
    assert.equal(recordedUrls.at(-1).searchParams.get(SEARCH_HTTP.QueryParam), SEARCH_HTTP.ValenQuery);
    assert.equal(apiPageOne.total, 3);
    assert.equal(apiPageOne.items.length, 2);
    assert.notEqual(apiPageOne.nextCursor, null);

    const apiPageTwo = await api.listCharacters(campaignId, {
      query: paddedValen,
      limit: SEARCH_HTTP.PageSize,
      after: apiPageOne.nextCursor,
    });
    assert.equal(recordedUrls.at(-1).searchParams.get(SEARCH_HTTP.QueryParam), SEARCH_HTTP.ValenQuery);
    assert.equal(apiPageTwo.total, 3);
    assert.deepEqual(
      [...apiPageOne.items, ...apiPageTwo.items].map((item) => item.id),
      [slugMatch.id, valenAlpha.id, valenBeta.id],
    );

    for (const emptyOptions of [{ query: '   ' }, {}, { query: null }, { query: '' }]) {
      const apiUnfiltered = await api.listCharacters(campaignId, emptyOptions);
      assert.equal(apiUnfiltered.total, 5);
      assert.equal(recordedUrls.at(-1).searchParams.has(SEARCH_HTTP.QueryParam), false);
    }
  });

  it('rejects oversized, whitespace-padded oversized, and control-character q parameters with HTTP 400', async () => {
    const context = await startSearchServer();
    const campaignRes = await requestJson(context, SEARCH_HTTP.MethodPost, SEARCH_HTTP.CampaignsPath, {
      title: 'HTTP Validation',
    });
    assert.equal(campaignRes.status, SEARCH_HTTP.StatusCreated);
    const queryPath = `${buildCharactersPath(campaignRes.json.id)}${QUERY_PATH_SUFFIX}`;

    const paddedOverLimit = `${SEARCH_HTTP.PaddingPrefix}${SEARCH_HTTP.FillerChar.repeat(
      SEARCH_HTTP.ExpectedMaxQueryLength - SEARCH_HTTP.PaddingPrefix.length + 1,
    )}`;
    assert.equal(paddedOverLimit.length, SqliteStore.Settings.MaxCharacterQueryLength + 1);
    const paddedRes = await requestJson(
      context,
      SEARCH_HTTP.MethodGet,
      buildQueryUrl(queryPath, paddedOverLimit),
    );
    assertQueryRejected(paddedRes);

    const exactLimit = SEARCH_HTTP.FillerChar.repeat(SqliteStore.Settings.MaxCharacterQueryLength);
    const exactRes = await requestJson(
      context,
      SEARCH_HTTP.MethodGet,
      buildQueryUrl(queryPath, exactLimit),
    );
    assert.equal(exactRes.status, SEARCH_HTTP.StatusOk);
    assert.equal(exactRes.json.total, 0);

    for (const controlRange of SEARCH_HTTP.ControlRanges) {
      for (let code = controlRange.first; code <= controlRange.last; code += 1) {
        const controlRes = await requestJson(
          context,
          SEARCH_HTTP.MethodGet,
          buildQueryUrl(queryPath, buildFilledProbe(code)),
        );
        assertQueryRejected(controlRes);
      }
    }

    for (const trimmedCode of SEARCH_HTTP.TrimmedControlCodes) {
      const trimmedChar = String.fromCharCode(trimmedCode);
      const edgeQueries = [
        trimmedChar,
        `${trimmedChar}${SEARCH_HTTP.ValenQuery}`,
        `${SEARCH_HTTP.ValenQuery}${trimmedChar}`,
      ];
      for (const edgeQuery of edgeQueries) {
        const edgeRes = await requestJson(
          context,
          SEARCH_HTTP.MethodGet,
          buildQueryUrl(queryPath, edgeQuery),
        );
        assertQueryRejected(edgeRes);
      }
    }

    for (const neighbourCode of SEARCH_HTTP.AcceptedNeighbourCodes) {
      const acceptedRes = await requestJson(
        context,
        SEARCH_HTTP.MethodGet,
        buildQueryUrl(queryPath, buildFilledProbe(neighbourCode)),
      );
      assert.equal(acceptedRes.status, SEARCH_HTTP.StatusOk);
    }
  });
});

describe('Card entry routes and WorldsApi entry methods', () => {
  const ENTRY_HTTP = Object.freeze({
    MethodGet: 'GET',
    MethodPost: 'POST',
    MethodPatch: 'PATCH',
    MethodPut: 'PUT',
    MethodDelete: 'DELETE',
    OriginHeader: 'origin',
    CsrfHeader: 'x-worlds-csrf',
    ContentTypeHeader: 'content-type',
    JsonMime: 'application/json',
    CampaignsPath: '/api/campaigns',
    CharactersSegment: 'characters',
    EntriesSegment: 'entries',
    HistorySegment: 'history',
    RetireSegment: 'retire',
    RestoreSegment: 'restore',
    KeepSegment: 'keep',
    CampaignTitle: 'Entry Routes Chronicle',
    LizeSlug: 'lize',
    LizeName: 'Lize',
    GamelSlug: 'gamel',
    GamelName: 'Gamel',
    HeroSlug: 'hero',
    HeroName: 'Hero',
    FirstText: 'Wants to leave the harbor.',
    SecondText: 'Wants to stay in the harbor.',
    EditedText: 'Wants nothing at all.',
    ThirdText: 'Wants to sail at dawn.',
    UnknownId: 'unknown-id',
    InjectionKind: "status'; DROP TABLE card_entries; --",
    InjectionId: "x' OR '1'='1",
    InjectionText: "it's 1' OR '1'='1",
    ExtraKey: 'extra',
    StrangeKey: 'x',
    LongText: 'a'.repeat(501),
    TagText: 'a < b',
    LineText: 'line one\nline two',
    GarbageCursor: 'garbage',
    MalformedBody: '{"kind":',
    ArrayBody: '[]',
    EntryKeys: Object.freeze([
      'aboutCharacterId',
      'aboutName',
      'author',
      'campaignId',
      'characterId',
      'createdAt',
      'hasHistory',
      'id',
      'kind',
      'needsReview',
      'replacesEntryId',
      'retiredByRoundCharacterId',
      'roundCharacterId',
      'state',
      'text',
      'updatedAt',
    ]),
    PageKeys: Object.freeze(['items', 'nextCursor', 'total']),
    Messages: Object.freeze({
      NotFound: 'Not found.',
      CampaignNotFoundPrefix: 'Campaign not found: ',
      LimitRange: 'limit must be an integer between 1 and 50.',
      BadState: 'state must be "current" or "retired".',
      EmptyCursor: 'after cursor must not be empty.',
      BadCursor: 'Invalid pagination cursor.',
      TextType: 'text must be a string.',
      TextLength: 'text must be 1 to 500 characters.',
      TextLine: 'text must be a single line without control characters.',
      TextTag: 'text must not contain < or >.',
      AboutOnly: 'about is only accepted for knowledge.',
      UnknownKind: 'kind is not a known entry kind.',
      TextWellFormed: 'text must be well-formed text.',
      AboutWellFormed: 'about must be well-formed text.',
      TextVisible: 'text must hold visible characters.',
      AboutVisible: 'about must hold visible characters.',
      AboutName: 'about must hold a name.',
      AboutLine: 'about must be a single line without control characters.',
      UnsupportedExtra: 'Unsupported entry field: extra',
      UnsupportedKind: 'Unsupported entry field: kind',
      UnsupportedStrange: 'Unsupported entry field: x',
      EmptyBody: 'Request body must not be empty.',
      MalformedBody: 'Malformed JSON request body.',
      NotObjectBody: 'Request body must be a JSON object.',
      StatusTaken: 'Lize already has a status entry. Edit that one.',
      NotCurrent: 'This entry is not current.',
      NotRetired: 'This entry is not retired.',
      PlayerNoLorebook: 'The player character has no lorebook.',
      InFlight: /Something else is running for this campaign\. Try again when it has finished\./,
      MethodNotAllowed: 'Method not allowed.',
    }),
    Status: Object.freeze({
      Ok: 200,
      Created: 201,
      BadRequest: 400,
      Forbidden: 403,
      NotFound: 404,
      MethodNotAllowed: 405,
      Conflict: 409,
    }),
    TypeofString: 'string',
    ForgedOrigin: 'http://evil.example',
    WrongCsrf: 'wrong',
    ModelSlots: Object.freeze({
      director: 'ok/dir',
      composer: 'ok/comp',
      main: 'ok/main',
      recurring: 'ok/rec',
      scribe: 'ok/scribe',
    }),
    HelloText: 'Hello Lize.',
    HarborLocation: 'Harbor',
    StoppedMessage: 'stopped',
    ApiKey: 'sk-entry-http-key',
    FullPage: 50,
    LimitQuery: '?limit=1',
    LimitPrefix: '?limit=',
    PagedQuery: '?limit=1&after=',
    StateQuery: '?state=',
    AfterQuery: '?after=',
    BadLimits: Object.freeze(['0', '51', 'abc', '-1', '1.5', '']),
    BadStates: Object.freeze(['replaced', 'all', 'CURRENT', '']),
    RawBodies: Object.freeze(['null', '5']),
    UnknownAction: 'unknown-action',
    LimitParam: 'limit',
    StateParam: 'state',
    AfterParam: 'after',
    MethodSeparator: ' ',
    PathSeparator: '/',
    SeparatorText: `a${String.fromCodePoint(0x2028)}b`,
    ParagraphText: `a${String.fromCodePoint(0x2029)}b`,
    ZeroWidthText: String.fromCodePoint(0x200b),
    CombiningMarkText: String.fromCodePoint(0x301),
    RawHighSurrogateJson: '\\ud800',
    RawLowSurrogateJson: '\\udc00',
    RawJsonPrefix: '{"kind":"like","text":"pepper',
    RawJsonSuffix: '"}',
    RawAboutJsonPrefix: '{"kind":"knowledge","text":"x","about":"Fro',
    LoneHead: 'ab',
    LoneTail: 'cd',
    PunctuationAbout: '.',
    EmptyText: '',
    MarkCharacter: 'UPDATE card_entries SET needs_review = 1 WHERE character_id = ?',
    CountMarks: 'SELECT COUNT(*) AS total FROM card_entries WHERE character_id = ? AND needs_review = 1',
    PlayerPatch: Object.freeze({ isPlayer: true }),
  });

  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {{clientHandlers?: Array<unknown>}} [options]
   * @returns {Promise<{env: object, store: SqliteStore, fake: ReturnType<typeof createFakeModelCatalog>, started: {url: string, port: number, csrfToken: string}, headers: Record<string, string>}>}
   * @throws {Error}
   */
  async function startEntryServer({ clientHandlers = [] } = {}) {
    const env = createTempEnvironment({ envApiKey: ENTRY_HTTP.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const { client } = createScriptedOpenRouterClient(clientHandlers, { store });
    const fake = createFakeModelCatalog();
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      [ENTRY_HTTP.OriginHeader]: started.url,
      [ENTRY_HTTP.CsrfHeader]: started.csrfToken,
      [ENTRY_HTTP.ContentTypeHeader]: ENTRY_HTTP.JsonMime,
    };
    return { env, store, fake, started, headers };
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} method
   * @param {string} pathName
   * @param {unknown} [body]
   * @param {Record<string, string> | null} [headerOverride]
   * @returns {Promise<{status: number, json: any}>}
   * @throws {Error}
   * @throws {SyntaxError}
   */
  async function requestEntryJson(context, method, pathName, body = undefined, headerOverride = null) {
    const response = await fetch(`${context.started.url}${pathName}`, {
      method,
      headers: headerOverride ?? context.headers,
      body: typeof body === 'string' || body === undefined ? body : JSON.stringify(body),
    });
    const text = await response.text();
    const contentType = response.headers.get(ENTRY_HTTP.ContentTypeHeader);
    const json = contentType.startsWith(ENTRY_HTTP.JsonMime) ? JSON.parse(text) : null;
    return { status: response.status, json };
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @param {...string} tail
   * @returns {string}
   */
  function buildEntriesPath(campaignId, characterId, ...tail) {
    const base = [
      ENTRY_HTTP.CampaignsPath,
      campaignId,
      ENTRY_HTTP.CharactersSegment,
      characterId,
      ENTRY_HTTP.EntriesSegment,
    ].join(ENTRY_HTTP.PathSeparator);
    return [base, ...tail].join(ENTRY_HTTP.PathSeparator);
  }

  /**
   * @param {object} context
   * @returns {Promise<{campaignId: string, lize: object, gamel: object, hero: object}>}
   * @throws {Error}
   */
  async function seedEntryRoutes(context) {
    const created = await requestEntryJson(context, ENTRY_HTTP.MethodPost, ENTRY_HTTP.CampaignsPath, {
      title: ENTRY_HTTP.CampaignTitle,
    });
    assert.equal(created.status, ENTRY_HTTP.Status.Created);
    const campaignId = created.json.id;
    const characterPath = `${ENTRY_HTTP.CampaignsPath}/${campaignId}/${ENTRY_HTTP.CharactersSegment}`;
    const lize = (await requestEntryJson(context, ENTRY_HTTP.MethodPost, characterPath, {
      slug: ENTRY_HTTP.LizeSlug, name: ENTRY_HTTP.LizeName, tier: CharacterTier.Main, avatarToken: AvatarToken.Rose,
    })).json;
    const gamel = (await requestEntryJson(context, ENTRY_HTTP.MethodPost, characterPath, {
      slug: ENTRY_HTTP.GamelSlug, name: ENTRY_HTTP.GamelName, tier: CharacterTier.Main, avatarToken: AvatarToken.Slate,
    })).json;
    const hero = (await requestEntryJson(context, ENTRY_HTTP.MethodPost, characterPath, {
      slug: ENTRY_HTTP.HeroSlug,
      name: ENTRY_HTTP.HeroName,
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Amber,
    })).json;
    return { campaignId, lize, gamel, hero };
  }

  /**
   * @param {object} context
   * @param {string} campaignId
   * @param {string} characterId
   * @param {Record<string, unknown>} payload
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async function createEntry(context, campaignId, characterId, payload) {
    const response = await requestEntryJson(
      context,
      ENTRY_HTTP.MethodPost,
      buildEntriesPath(campaignId, characterId),
      payload,
    );
    assert.equal(response.status, ENTRY_HTTP.Status.Created);
    return response.json;
  }

  /**
   * @param {{store: SqliteStore}} context
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {{items: Array<object>, total: number, nextCursor: string | null} | null}
   * @throws {Error}
   */
  function listAllEntries(context, campaignId, characterId) {
    return context.store.listCardEntries(campaignId, characterId, { limit: ENTRY_HTTP.FullPage });
  }

  /**
   * @param {{status: number, json: any}} response
   * @param {number} status
   * @param {string} message
   * @returns {void}
   * @throws {Error}
   */
  function assertError(response, status, message) {
    assert.equal(response.status, status);
    assert.equal(response.json.error, message);
  }

  it('serves every route with its status and body and returns only the documented fields', async () => {
    const context = await startEntryServer();
    const { campaignId, lize } = await seedEntryRoutes(context);
    const listPath = buildEntriesPath(campaignId, lize.id);

    const empty = await requestEntryJson(context, ENTRY_HTTP.MethodGet, listPath);
    assert.equal(empty.status, ENTRY_HTTP.Status.Ok);
    assert.deepEqual(empty.json, { items: [], total: 0, nextCursor: null });

    const created = await requestEntryJson(context, ENTRY_HTTP.MethodPost, listPath, {
      kind: EntryKind.Want,
      text: ENTRY_HTTP.FirstText,
    });
    assert.equal(created.status, ENTRY_HTTP.Status.Created);
    assert.deepEqual(Object.keys(created.json).toSorted(), [...ENTRY_HTTP.EntryKeys]);
    assert.equal(created.json.kind, EntryKind.Want);
    assert.equal(created.json.text, ENTRY_HTTP.FirstText);
    assert.equal(created.json.state, EntryState.Current);
    assert.equal(created.json.characterId, lize.id);
    assert.equal(created.json.campaignId, campaignId);
    assert.equal(created.json.hasHistory, false);

    const knowledge = await requestEntryJson(context, ENTRY_HTTP.MethodPost, listPath, {
      kind: EntryKind.Knowledge,
      about: ENTRY_HTTP.GamelName,
      text: ENTRY_HTTP.SecondText,
    });
    assert.equal(knowledge.status, ENTRY_HTTP.Status.Created);
    assert.equal(knowledge.json.aboutName, ENTRY_HTTP.GamelName);
    assert.notEqual(knowledge.json.aboutCharacterId, null);

    const listed = await requestEntryJson(context, ENTRY_HTTP.MethodGet, listPath);
    assert.deepEqual(Object.keys(listed.json).toSorted(), [...ENTRY_HTTP.PageKeys]);
    assert.deepEqual(listed.json.items.map((entry) => entry.kind), [EntryKind.Knowledge, EntryKind.Want]);
    assert.equal(listed.json.total, 2);
    const firstPage = await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${listPath}${ENTRY_HTTP.LimitQuery}`);
    assert.equal(firstPage.json.items.length, 1);
    assert.equal(typeof firstPage.json.nextCursor, ENTRY_HTTP.TypeofString);
    const secondPage = await requestEntryJson(
      context,
      ENTRY_HTTP.MethodGet,
      `${listPath}${ENTRY_HTTP.PagedQuery}${encodeURIComponent(firstPage.json.nextCursor)}`,
    );
    assert.deepEqual(secondPage.json.items.map((entry) => entry.id), [created.json.id]);
    assert.equal(secondPage.json.nextCursor, null);

    const edited = await requestEntryJson(
      context,
      ENTRY_HTTP.MethodPatch,
      buildEntriesPath(campaignId, lize.id, created.json.id),
      { text: ENTRY_HTTP.EditedText },
    );
    assert.equal(edited.status, ENTRY_HTTP.Status.Ok);
    assert.deepEqual(Object.keys(edited.json).toSorted(), [...ENTRY_HTTP.EntryKeys]);
    assert.equal(edited.json.replacesEntryId, created.json.id);
    assert.equal(edited.json.hasHistory, true);
    assert.equal(edited.json.text, ENTRY_HTTP.EditedText);

    const history = await requestEntryJson(
      context,
      ENTRY_HTTP.MethodGet,
      buildEntriesPath(campaignId, lize.id, edited.json.id, ENTRY_HTTP.HistorySegment),
    );
    assert.equal(history.status, ENTRY_HTTP.Status.Ok);
    assert.deepEqual(history.json.items.map((entry) => entry.id), [created.json.id]);
    assert.equal(history.json.total, 1);

    const retired = await requestEntryJson(
      context,
      ENTRY_HTTP.MethodPost,
      buildEntriesPath(campaignId, lize.id, edited.json.id, ENTRY_HTTP.RetireSegment),
    );
    assert.equal(retired.status, ENTRY_HTTP.Status.Ok);
    assert.equal(retired.json.state, EntryState.Retired);
    const retiredList = await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${listPath}${ENTRY_HTTP.StateQuery}${EntryState.Retired}`);
    assert.deepEqual(retiredList.json.items.map((entry) => entry.id), [edited.json.id]);
    assert.equal((await requestEntryJson(context, ENTRY_HTTP.MethodGet, listPath)).json.total, 1);

    const restored = await requestEntryJson(
      context,
      ENTRY_HTTP.MethodPost,
      buildEntriesPath(campaignId, lize.id, edited.json.id, ENTRY_HTTP.RestoreSegment),
    );
    assert.equal(restored.status, ENTRY_HTTP.Status.Ok);
    assert.equal(restored.json.state, EntryState.Current);

    const kept = await requestEntryJson(
      context,
      ENTRY_HTTP.MethodPost,
      buildEntriesPath(campaignId, lize.id, edited.json.id, ENTRY_HTTP.KeepSegment),
    );
    assert.equal(kept.status, ENTRY_HTTP.Status.Ok);
    assert.equal(kept.json.needsReview, false);
    assert.equal(listAllEntries(context, campaignId, lize.id).total, 2);
  });

  it('answers 404 for an unknown campaign, character or entry and for an entry of another character', async () => {
    const context = await startEntryServer();
    const { campaignId, lize, gamel } = await seedEntryRoutes(context);
    const entry = await createEntry(context, campaignId, lize.id, { kind: EntryKind.Want, text: ENTRY_HTTP.FirstText });
    const knownBody = { kind: EntryKind.Want, text: ENTRY_HTTP.SecondText };
    const targets = [
      { campaign: ENTRY_HTTP.UnknownId, character: lize.id, entry: entry.id },
      { campaign: campaignId, character: ENTRY_HTTP.UnknownId, entry: entry.id },
      { campaign: campaignId, character: gamel.id, entry: entry.id },
      { campaign: campaignId, character: lize.id, entry: ENTRY_HTTP.UnknownId },
      { campaign: campaignId, character: lize.id, entry: ENTRY_HTTP.InjectionId },
      { campaign: campaignId, character: ENTRY_HTTP.InjectionId, entry: entry.id },
    ];
    for (const target of targets) {
      const base = buildEntriesPath(target.campaign, target.character);
      const entryPath = buildEntriesPath(target.campaign, target.character, encodeURIComponent(target.entry));
      const historyPath = `${entryPath}/${ENTRY_HTTP.HistorySegment}`;
      const responses = [
        await requestEntryJson(context, ENTRY_HTTP.MethodPatch, entryPath, { text: ENTRY_HTTP.EditedText }),
        await requestEntryJson(context, ENTRY_HTTP.MethodPatch, entryPath, { [ENTRY_HTTP.ExtraKey]: 1 }),
        await requestEntryJson(context, ENTRY_HTTP.MethodPatch, entryPath, ENTRY_HTTP.MalformedBody),
        await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${entryPath}/${ENTRY_HTTP.RetireSegment}`),
        await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${entryPath}/${ENTRY_HTTP.RestoreSegment}`),
        await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${entryPath}/${ENTRY_HTTP.KeepSegment}`, {
          [ENTRY_HTTP.StrangeKey]: 1,
        }),
        await requestEntryJson(context, ENTRY_HTTP.MethodGet, historyPath),
        await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${historyPath}${ENTRY_HTTP.LimitPrefix}${ENTRY_HTTP.BadLimits[0]}`),
        await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${historyPath}${ENTRY_HTTP.AfterQuery}${ENTRY_HTTP.GarbageCursor}`),
      ];
      if (target.entry === entry.id && target.character !== gamel.id) {
        responses.push(await requestEntryJson(context, ENTRY_HTTP.MethodGet, base));
        responses.push(await requestEntryJson(context, ENTRY_HTTP.MethodPost, base, knownBody));
        responses.push(await requestEntryJson(context, ENTRY_HTTP.MethodPost, base, { [ENTRY_HTTP.ExtraKey]: 1 }));
        responses.push(await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${base}${ENTRY_HTTP.StateQuery}${ENTRY_HTTP.BadStates[0]}`));
        responses.push(await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${base}${ENTRY_HTTP.LimitPrefix}${ENTRY_HTTP.BadLimits[0]}`));
        responses.push(await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${base}${ENTRY_HTTP.AfterQuery}${ENTRY_HTTP.GarbageCursor}`));
      }
      const expectedMessage = target.campaign === ENTRY_HTTP.UnknownId
        ? `${ENTRY_HTTP.Messages.CampaignNotFoundPrefix}${ENTRY_HTTP.UnknownId}`
        : ENTRY_HTTP.Messages.NotFound;
      for (const response of responses) {
        assertError(response, ENTRY_HTTP.Status.NotFound, expectedMessage);
      }
    }
    assert.equal(listAllEntries(context, campaignId, lize.id).total, 1);
    assert.equal(listAllEntries(context, campaignId, gamel.id).total, 0);
  });

  it('answers 400 with the message for bad queries, bodies, keys, kinds and text', async () => {
    const context = await startEntryServer();
    const { campaignId, lize } = await seedEntryRoutes(context);
    const entry = await createEntry(context, campaignId, lize.id, { kind: EntryKind.Want, text: ENTRY_HTTP.FirstText });
    const listPath = buildEntriesPath(campaignId, lize.id);
    const entryPath = buildEntriesPath(campaignId, lize.id, entry.id);
    const messages = ENTRY_HTTP.Messages;
    const badRequest = ENTRY_HTTP.Status.BadRequest;

    const historyPath = `${entryPath}/${ENTRY_HTTP.HistorySegment}`;

    for (const limit of ENTRY_HTTP.BadLimits) {
      assertError(
        await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${listPath}${ENTRY_HTTP.LimitPrefix}${limit}`),
        badRequest,
        messages.LimitRange,
      );
      assertError(
        await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${historyPath}${ENTRY_HTTP.LimitPrefix}${limit}`),
        badRequest,
        messages.LimitRange,
      );
    }
    for (const state of ENTRY_HTTP.BadStates) {
      assertError(
        await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${listPath}${ENTRY_HTTP.StateQuery}${state}`),
        badRequest,
        messages.BadState,
      );
    }
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${listPath}${ENTRY_HTTP.AfterQuery}`),
      badRequest,
      messages.EmptyCursor,
    );
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${listPath}${ENTRY_HTTP.AfterQuery}${ENTRY_HTTP.GarbageCursor}`),
      badRequest,
      messages.BadCursor,
    );
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${historyPath}${ENTRY_HTTP.AfterQuery}${ENTRY_HTTP.GarbageCursor}`),
      badRequest,
      messages.BadCursor,
    );

    const bodies = [
      { send: { kind: EntryKind.Want }, message: messages.TextType },
      { send: { kind: EntryKind.Want, text: ENTRY_HTTP.EmptyText }, message: messages.TextLength },
      { send: { kind: EntryKind.Want, text: ENTRY_HTTP.SeparatorText }, message: messages.TextLine },
      { send: { kind: EntryKind.Want, text: ENTRY_HTTP.ParagraphText }, message: messages.TextLine },
      { send: { kind: EntryKind.Want, text: ENTRY_HTTP.ZeroWidthText }, message: messages.TextVisible },
      {
        send: { kind: EntryKind.Knowledge, about: ENTRY_HTTP.SeparatorText, text: ENTRY_HTTP.FirstText },
        message: messages.AboutLine,
      },
      {
        send: { kind: EntryKind.Knowledge, about: ENTRY_HTTP.ZeroWidthText, text: ENTRY_HTTP.FirstText },
        message: messages.AboutVisible,
      },
      {
        send: { kind: EntryKind.Knowledge, about: ENTRY_HTTP.PunctuationAbout, text: ENTRY_HTTP.FirstText },
        message: messages.AboutName,
      },
      { send: { kind: EntryKind.Want, text: ENTRY_HTTP.LongText }, message: messages.TextLength },
      { send: { kind: EntryKind.Want, text: ENTRY_HTTP.LineText }, message: messages.TextLine },
      { send: { kind: EntryKind.Want, text: ENTRY_HTTP.TagText }, message: messages.TextTag },
      { send: { kind: EntryKind.Want, text: 5 }, message: messages.TextType },
      { send: { kind: EntryKind.Relationship, text: ENTRY_HTTP.FirstText }, message: messages.UnknownKind },
      { send: { kind: EntryKind.Want, about: ENTRY_HTTP.GamelName, text: ENTRY_HTTP.FirstText }, message: messages.AboutOnly },
      { send: { text: ENTRY_HTTP.FirstText }, message: messages.UnknownKind },
      { send: { kind: ENTRY_HTTP.InjectionKind, text: ENTRY_HTTP.FirstText }, message: messages.UnknownKind },
      { send: { kind: 5, text: ENTRY_HTTP.FirstText }, message: messages.UnknownKind },
      { send: { kind: EntryKind.Want, text: ENTRY_HTTP.FirstText, [ENTRY_HTTP.ExtraKey]: 1 }, message: messages.UnsupportedExtra },
    ];
    for (const body of bodies) {
      assertError(await requestEntryJson(context, ENTRY_HTTP.MethodPost, listPath, body.send), badRequest, body.message);
    }
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPatch, entryPath, { text: ENTRY_HTTP.EditedText, kind: EntryKind.Like }),
      badRequest,
      messages.UnsupportedKind,
    );
    assertError(await requestEntryJson(context, ENTRY_HTTP.MethodPatch, entryPath, {}), badRequest, messages.TextType);
    assertError(await requestEntryJson(context, ENTRY_HTTP.MethodPatch, entryPath, { text: ENTRY_HTTP.LongText }), badRequest, messages.TextLength);
    for (const segment of [ENTRY_HTTP.RetireSegment, ENTRY_HTTP.RestoreSegment, ENTRY_HTTP.KeepSegment]) {
      assertError(
        await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${entryPath}/${segment}`, { [ENTRY_HTTP.StrangeKey]: 1 }),
        badRequest,
        messages.UnsupportedStrange,
      );
    }
    for (const rawBody of [ENTRY_HTTP.MalformedBody, ENTRY_HTTP.ArrayBody, ...ENTRY_HTTP.RawBodies]) {
      for (const [method, pathName] of [[ENTRY_HTTP.MethodPost, listPath], [ENTRY_HTTP.MethodPatch, entryPath]]) {
        const response = await requestEntryJson(context, method, pathName, rawBody);
        assert.equal(response.status, badRequest);
        assert.equal(
          response.json.error,
          rawBody === ENTRY_HTTP.MalformedBody ? messages.MalformedBody : messages.NotObjectBody,
        );
      }
    }
    for (const [method, pathName] of [[ENTRY_HTTP.MethodPost, listPath], [ENTRY_HTTP.MethodPatch, entryPath]]) {
      assertError(await requestEntryJson(context, method, pathName), badRequest, messages.EmptyBody);
    }
    const stored = listAllEntries(context, campaignId, lize.id);
    assert.equal(stored.total, 1);
    assert.equal(stored.items[0].text, ENTRY_HTTP.FirstText);
    assert.equal(
      (await createEntry(context, campaignId, lize.id, { kind: EntryKind.Like, text: ENTRY_HTTP.InjectionText })).text,
      ENTRY_HTTP.InjectionText,
    );
  });

  it('answers 400 for raw JSON text or person with a lone surrogate and for a mark-only text', async () => {
    const context = await startEntryServer();
    const { campaignId, lize } = await seedEntryRoutes(context);
    const listPath = buildEntriesPath(campaignId, lize.id);
    const messages = ENTRY_HTTP.Messages;
    for (const lone of [ENTRY_HTTP.RawHighSurrogateJson, ENTRY_HTTP.RawLowSurrogateJson]) {
      const placements = [
        `${lone}${ENTRY_HTTP.LoneHead}${ENTRY_HTTP.LoneTail}`,
        `${ENTRY_HTTP.LoneHead}${lone}${ENTRY_HTTP.LoneTail}`,
        `${ENTRY_HTTP.LoneHead}${ENTRY_HTTP.LoneTail}${lone}`,
      ];
      for (const placement of placements) {
        assertError(
          await requestEntryJson(
            context,
            ENTRY_HTTP.MethodPost,
            listPath,
            `${ENTRY_HTTP.RawJsonPrefix}${placement}${ENTRY_HTTP.RawJsonSuffix}`,
          ),
          ENTRY_HTTP.Status.BadRequest,
          messages.TextWellFormed,
        );
        assertError(
          await requestEntryJson(
            context,
            ENTRY_HTTP.MethodPost,
            listPath,
            `${ENTRY_HTTP.RawAboutJsonPrefix}${placement}${ENTRY_HTTP.RawJsonSuffix}`,
          ),
          ENTRY_HTTP.Status.BadRequest,
          messages.AboutWellFormed,
        );
      }
    }
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPost, listPath, {
        kind: EntryKind.Want,
        text: ENTRY_HTTP.CombiningMarkText,
      }),
      ENTRY_HTTP.Status.BadRequest,
      messages.TextVisible,
    );
    assert.equal(listAllEntries(context, campaignId, lize.id).total, 0);
  });

  it('answers 409 for a taken slot, a wrong state and the player, and 405 for other methods', async () => {
    const context = await startEntryServer();
    const { campaignId, lize, hero } = await seedEntryRoutes(context);
    const messages = ENTRY_HTTP.Messages;
    const conflict = ENTRY_HTTP.Status.Conflict;
    const listPath = buildEntriesPath(campaignId, lize.id);
    const status = await createEntry(context, campaignId, lize.id, { kind: EntryKind.Status, text: ENTRY_HTTP.FirstText });
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPost, listPath, { kind: EntryKind.Status, text: ENTRY_HTTP.SecondText }),
      conflict,
      messages.StatusTaken,
    );
    const statusPath = buildEntriesPath(campaignId, lize.id, status.id);
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${statusPath}/${ENTRY_HTTP.RestoreSegment}`),
      conflict,
      messages.NotRetired,
    );
    assert.equal(
      (await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${statusPath}/${ENTRY_HTTP.RetireSegment}`)).status,
      ENTRY_HTTP.Status.Ok,
    );
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${statusPath}/${ENTRY_HTTP.RetireSegment}`),
      conflict,
      messages.NotCurrent,
    );
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPatch, statusPath, { text: ENTRY_HTTP.EditedText }),
      conflict,
      messages.NotCurrent,
    );
    assert.equal(
      (await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${statusPath}/${ENTRY_HTTP.KeepSegment}`)).status,
      ENTRY_HTTP.Status.Ok,
    );

    const heroPath = buildEntriesPath(campaignId, hero.id);
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPost, heroPath, { kind: EntryKind.Want, text: ENTRY_HTTP.FirstText }),
      conflict,
      messages.PlayerNoLorebook,
    );
    assert.equal((await requestEntryJson(context, ENTRY_HTTP.MethodGet, heroPath)).status, ENTRY_HTTP.Status.Ok);
    assert.equal(context.store.listCardEntries(campaignId, hero.id).total, 0);

    const methodChecks = [
      [ENTRY_HTTP.MethodPut, listPath],
      [ENTRY_HTTP.MethodDelete, listPath],
      [ENTRY_HTTP.MethodPatch, listPath],
      [ENTRY_HTTP.MethodGet, statusPath],
      [ENTRY_HTTP.MethodPost, statusPath],
      [ENTRY_HTTP.MethodDelete, statusPath],
      [ENTRY_HTTP.MethodGet, `${statusPath}/${ENTRY_HTTP.RetireSegment}`],
      [ENTRY_HTTP.MethodPatch, `${statusPath}/${ENTRY_HTTP.RestoreSegment}`],
      [ENTRY_HTTP.MethodDelete, `${statusPath}/${ENTRY_HTTP.KeepSegment}`],
      [ENTRY_HTTP.MethodPost, `${statusPath}/${ENTRY_HTTP.HistorySegment}`],
    ];
    for (const [method, pathName] of methodChecks) {
      assertError(
        await requestEntryJson(context, method, pathName),
        ENTRY_HTTP.Status.MethodNotAllowed,
        messages.MethodNotAllowed,
      );
    }
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${statusPath}/${ENTRY_HTTP.UnknownAction}`),
      ENTRY_HTTP.Status.NotFound,
      messages.NotFound,
    );
  });

  /**
   * @param {{env: {config: {dbPath: string}}}} context
   * @param {string} characterId
   * @returns {void}
   * @throws {Error}
   */
  function markCharacterEntries(context, characterId) {
    const rawDb = new DatabaseSync(context.env.config.dbPath);
    try {
      rawDb.prepare(ENTRY_HTTP.MarkCharacter).run(characterId);
    } finally {
      rawDb.close();
    }
  }

  /**
   * @param {{env: {config: {dbPath: string}}}} context
   * @param {string} characterId
   * @returns {number}
   * @throws {Error}
   */
  function countMarkedEntries(context, characterId) {
    const rawDb = new DatabaseSync(context.env.config.dbPath);
    try {
      return Number(rawDb.prepare(ENTRY_HTTP.CountMarks).get(characterId).total);
    } finally {
      rawDb.close();
    }
  }

  it('refuses a retired relationship kind and applies the player rule over HTTP', async () => {
    const context = await startEntryServer();
    const { campaignId, lize, gamel } = await seedEntryRoutes(context);
    const messages = ENTRY_HTTP.Messages;
    const listPath = buildEntriesPath(campaignId, lize.id);
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPost, listPath, {
        kind: EntryKind.Relationship,
        about: ENTRY_HTTP.GamelName,
        text: ENTRY_HTTP.SecondText,
      }),
      ENTRY_HTTP.Status.BadRequest,
      messages.UnknownKind,
    );
    const wantEntry = await createEntry(context, campaignId, lize.id, { kind: EntryKind.Want, text: ENTRY_HTTP.FirstText });
    const likeEntry = await createEntry(context, campaignId, lize.id, { kind: EntryKind.Like, text: ENTRY_HTTP.FirstText });
    const retiredEntry = await createEntry(context, campaignId, lize.id, { kind: EntryKind.Trait, text: ENTRY_HTTP.FirstText });
    const retiredPath = buildEntriesPath(campaignId, lize.id, retiredEntry.id);
    assert.equal(
      (await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${retiredPath}/${ENTRY_HTTP.RetireSegment}`)).status,
      ENTRY_HTTP.Status.Ok,
    );
    const gamelEntry = await createEntry(context, campaignId, gamel.id, { kind: EntryKind.Want, text: ENTRY_HTTP.FirstText });
    markCharacterEntries(context, lize.id);
    markCharacterEntries(context, gamel.id);

    const characterPath = `${ENTRY_HTTP.CampaignsPath}/${campaignId}/${ENTRY_HTTP.CharactersSegment}/${lize.id}`;
    assert.equal(
      (await requestEntryJson(context, ENTRY_HTTP.MethodPatch, characterPath, { ...ENTRY_HTTP.PlayerPatch })).status,
      ENTRY_HTTP.Status.Ok,
    );
    assert.equal(countMarkedEntries(context, lize.id), 0);
    assert.equal(countMarkedEntries(context, gamel.id), 1);

    const wantPath = buildEntriesPath(campaignId, lize.id, wantEntry.id);
    const conflict = ENTRY_HTTP.Status.Conflict;
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPatch, wantPath, { text: ENTRY_HTTP.EditedText }),
      conflict,
      messages.PlayerNoLorebook,
    );
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${retiredPath}/${ENTRY_HTTP.RestoreSegment}`),
      conflict,
      messages.PlayerNoLorebook,
    );
    assertError(
      await requestEntryJson(context, ENTRY_HTTP.MethodPost, listPath, { kind: EntryKind.Trait, text: ENTRY_HTTP.SecondText }),
      conflict,
      messages.PlayerNoLorebook,
    );
    assert.equal(
      (await requestEntryJson(context, ENTRY_HTTP.MethodPost, `${wantPath}/${ENTRY_HTTP.KeepSegment}`)).status,
      ENTRY_HTTP.Status.Ok,
    );
    const retiredLike = await requestEntryJson(
      context,
      ENTRY_HTTP.MethodPost,
      `${buildEntriesPath(campaignId, lize.id, likeEntry.id)}/${ENTRY_HTTP.RetireSegment}`,
    );
    assert.equal(retiredLike.status, ENTRY_HTTP.Status.Ok);
    assert.equal(retiredLike.json.state, EntryState.Retired);

    const campaignPatch = await requestEntryJson(context, ENTRY_HTTP.MethodPatch, `${ENTRY_HTTP.CampaignsPath}/${campaignId}`, {
      playerCharacterId: gamel.id,
    });
    assert.equal(campaignPatch.status, ENTRY_HTTP.Status.Ok);
    assert.equal(countMarkedEntries(context, gamel.id), 0);
    assert.equal(context.store.listCardEntries(campaignId, gamel.id).items[0].id, gamelEntry.id);
  });

  it('refuses a missing or wrong origin and CSRF token on every mutation and writes nothing', async () => {
    const context = await startEntryServer();
    const { campaignId, lize } = await seedEntryRoutes(context);
    const entry = await createEntry(context, campaignId, lize.id, { kind: EntryKind.Want, text: ENTRY_HTTP.FirstText });
    const retiredEntry = await createEntry(context, campaignId, lize.id, { kind: EntryKind.Like, text: ENTRY_HTTP.FirstText });
    await requestEntryJson(
      context,
      ENTRY_HTTP.MethodPost,
      buildEntriesPath(campaignId, lize.id, retiredEntry.id, ENTRY_HTTP.RetireSegment),
    );
    const entryPath = buildEntriesPath(campaignId, lize.id, entry.id);
    const mutations = [
      [ENTRY_HTTP.MethodPost, buildEntriesPath(campaignId, lize.id), { kind: EntryKind.Trait, text: ENTRY_HTTP.FirstText }],
      [ENTRY_HTTP.MethodPatch, entryPath, { text: ENTRY_HTTP.EditedText }],
      [ENTRY_HTTP.MethodPost, `${entryPath}/${ENTRY_HTTP.RetireSegment}`, undefined],
      [ENTRY_HTTP.MethodPost, buildEntriesPath(campaignId, lize.id, retiredEntry.id, ENTRY_HTTP.RestoreSegment), undefined],
      [ENTRY_HTTP.MethodPost, `${entryPath}/${ENTRY_HTTP.KeepSegment}`, undefined],
    ];
    const badHeaders = [
      { [ENTRY_HTTP.ContentTypeHeader]: ENTRY_HTTP.JsonMime },
      { [ENTRY_HTTP.ContentTypeHeader]: ENTRY_HTTP.JsonMime, [ENTRY_HTTP.OriginHeader]: context.started.url },
      { [ENTRY_HTTP.ContentTypeHeader]: ENTRY_HTTP.JsonMime, [ENTRY_HTTP.CsrfHeader]: context.started.csrfToken },
      {
        [ENTRY_HTTP.ContentTypeHeader]: ENTRY_HTTP.JsonMime,
        [ENTRY_HTTP.OriginHeader]: ENTRY_HTTP.ForgedOrigin,
        [ENTRY_HTTP.CsrfHeader]: context.started.csrfToken,
      },
      {
        [ENTRY_HTTP.ContentTypeHeader]: ENTRY_HTTP.JsonMime,
        [ENTRY_HTTP.OriginHeader]: context.started.url,
        [ENTRY_HTTP.CsrfHeader]: ENTRY_HTTP.WrongCsrf,
      },
    ];
    for (const [method, pathName, body] of mutations) {
      for (const headers of badHeaders) {
        const response = await fetch(`${context.started.url}${pathName}`, {
          method,
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        await response.text();
        assert.equal(response.status, ENTRY_HTTP.Status.Forbidden);
      }
    }
    const current = listAllEntries(context, campaignId, lize.id);
    assert.deepEqual(current.items.map((item) => item.id), [entry.id]);
    assert.equal(current.items[0].text, ENTRY_HTTP.FirstText);
    assert.equal(context.store.listCardEntries(campaignId, lize.id, { state: EntryState.Retired }).total, 1);
  });

  it('refuses every mutation with 409 while a turn is in flight and still serves reads', async () => {
    const gate = createGate();
    let signalDirectorStarted = null;
    const directorStarted = new Promise((resolve) => {
      signalDirectorStarted = resolve;
    });
    const context = await startEntryServer({
      clientHandlers: [
        async () => {
          signalDirectorStarted();
          await gate.promise;
          return new Response(JSON.stringify({ error: { message: ENTRY_HTTP.StoppedMessage } }), {
            status: ENTRY_HTTP.Status.BadRequest,
          });
        },
      ],
    });
    await context.fake.catalog.listModels();
    context.store.updateSettings({ models: { ...ENTRY_HTTP.ModelSlots } });
    const { campaignId, lize, hero } = await seedEntryRoutes(context);
    const entry = await createEntry(context, campaignId, lize.id, { kind: EntryKind.Want, text: ENTRY_HTTP.FirstText });
    const retiredEntry = await createEntry(context, campaignId, lize.id, { kind: EntryKind.Like, text: ENTRY_HTTP.FirstText });
    await requestEntryJson(
      context,
      ENTRY_HTTP.MethodPost,
      buildEntriesPath(campaignId, lize.id, retiredEntry.id, ENTRY_HTTP.RetireSegment),
    );
    assert.equal((await requestEntryJson(context, ENTRY_HTTP.MethodPatch, `${ENTRY_HTTP.CampaignsPath}/${campaignId}`, {
      sceneState: { presentIds: [hero.id, lize.id], location: ENTRY_HTTP.HarborLocation },
    })).status, ENTRY_HTTP.Status.Ok);

    const turnPending = fetch(`${context.started.url}${ENTRY_HTTP.CampaignsPath}/${campaignId}/turns`, {
      method: ENTRY_HTTP.MethodPost,
      headers: context.headers,
      body: JSON.stringify({ text: ENTRY_HTTP.HelloText, mode: TurnMode.Normal }),
    });
    await directorStarted;

    const entryPath = buildEntriesPath(campaignId, lize.id, entry.id);
    const busyRequests = [
      [ENTRY_HTTP.MethodPost, buildEntriesPath(campaignId, lize.id), { kind: EntryKind.Trait, text: ENTRY_HTTP.FirstText }],
      [ENTRY_HTTP.MethodPatch, entryPath, { text: ENTRY_HTTP.EditedText }],
      [ENTRY_HTTP.MethodPost, `${entryPath}/${ENTRY_HTTP.RetireSegment}`, undefined],
      [ENTRY_HTTP.MethodPost, buildEntriesPath(campaignId, lize.id, retiredEntry.id, ENTRY_HTTP.RestoreSegment), undefined],
      [ENTRY_HTTP.MethodPost, `${entryPath}/${ENTRY_HTTP.KeepSegment}`, undefined],
    ];
    for (const [method, pathName, body] of busyRequests) {
      const busy = await requestEntryJson(context, method, pathName, body);
      assert.equal(busy.status, ENTRY_HTTP.Status.Conflict);
      assert.match(busy.json.error, ENTRY_HTTP.Messages.InFlight);
    }
    const listed = await requestEntryJson(context, ENTRY_HTTP.MethodGet, buildEntriesPath(campaignId, lize.id));
    assert.equal(listed.status, ENTRY_HTTP.Status.Ok);
    assert.deepEqual(listed.json.items.map((item) => item.id), [entry.id]);
    assert.equal(listed.json.items[0].text, ENTRY_HTTP.FirstText);
    assert.equal(
      (await requestEntryJson(context, ENTRY_HTTP.MethodGet, `${entryPath}/${ENTRY_HTTP.HistorySegment}`)).status,
      ENTRY_HTTP.Status.Ok,
    );

    gate.open();
    const turnResponse = await turnPending;
    await turnResponse.text();
  });

  it('calls the documented routes from every WorldsApi entry method and surfaces the server message', async () => {
    const context = await startEntryServer();
    const { campaignId, lize } = await seedEntryRoutes(context);
    const recorded = [];
    const api = new WorldsApi({
      baseUrl: context.started.url,
      csrfToken: context.started.csrfToken,
      /**
       * @param {string | URL | Request} requestUrl
       * @param {RequestInit} [requestInit]
       * @returns {Promise<Response>}
       * @throws {Error}
       */
      fetchImpl: async (requestUrl, requestInit) => {
        recorded.push({ url: new URL(String(requestUrl)), method: requestInit.method });
        return await globalThis.fetch(requestUrl, {
          ...requestInit,
          headers: { ...requestInit.headers, [ENTRY_HTTP.OriginHeader]: context.started.url },
        });
      },
    });
    const created = await api.createCardEntry(campaignId, lize.id, { kind: EntryKind.Want, text: ENTRY_HTTP.FirstText });
    assert.equal(created.kind, EntryKind.Want);
    const listed = await api.listCardEntries(campaignId, lize.id, { limit: 5 });
    assert.deepEqual(listed.items.map((entry) => entry.id), [created.id]);
    const edited = await api.editCardEntry(campaignId, lize.id, created.id, { text: ENTRY_HTTP.EditedText });
    assert.equal(edited.replacesEntryId, created.id);
    const history = await api.listCardEntryHistory(campaignId, lize.id, edited.id, { limit: 5 });
    assert.deepEqual(history.items.map((entry) => entry.id), [created.id]);
    assert.equal((await api.retireCardEntry(campaignId, lize.id, edited.id)).state, EntryState.Retired);
    const retiredList = await api.listCardEntries(campaignId, lize.id, { state: EntryState.Retired });
    assert.deepEqual(retiredList.items.map((entry) => entry.id), [edited.id]);
    assert.equal((await api.restoreCardEntry(campaignId, lize.id, edited.id)).state, EntryState.Current);
    assert.equal((await api.keepCardEntry(campaignId, lize.id, edited.id)).needsReview, false);

    const entriesPath = buildEntriesPath(campaignId, lize.id);
    /**
     * @param {string} method
     * @param {...string} tail
     * @returns {string}
     */
    const expectedCall = (method, ...tail) => [method, [ENTRY_HTTP.EmptyText].concat(tail).join(ENTRY_HTTP.PathSeparator)]
      .join(ENTRY_HTTP.MethodSeparator);
    assert.deepEqual(
      recorded.map((call) => `${call.method}${ENTRY_HTTP.MethodSeparator}${call.url.pathname.slice(entriesPath.length)}`),
      [
        `${ENTRY_HTTP.MethodPost}${ENTRY_HTTP.MethodSeparator}`,
        `${ENTRY_HTTP.MethodGet}${ENTRY_HTTP.MethodSeparator}`,
        expectedCall(ENTRY_HTTP.MethodPatch, created.id),
        expectedCall(ENTRY_HTTP.MethodGet, edited.id, ENTRY_HTTP.HistorySegment),
        expectedCall(ENTRY_HTTP.MethodPost, edited.id, ENTRY_HTTP.RetireSegment),
        `${ENTRY_HTTP.MethodGet}${ENTRY_HTTP.MethodSeparator}`,
        expectedCall(ENTRY_HTTP.MethodPost, edited.id, ENTRY_HTTP.RestoreSegment),
        expectedCall(ENTRY_HTTP.MethodPost, edited.id, ENTRY_HTTP.KeepSegment),
      ],
    );
    assert.equal(recorded[1].url.searchParams.get(ENTRY_HTTP.LimitParam), String(5));
    assert.equal(recorded[1].url.searchParams.get(ENTRY_HTTP.StateParam), EntryState.Current);
    assert.equal(recorded[5].url.searchParams.get(ENTRY_HTTP.StateParam), EntryState.Retired);
    assert.equal(recorded[3].url.searchParams.get(ENTRY_HTTP.LimitParam), String(5));

    const second = await api.createCardEntry(campaignId, lize.id, { kind: EntryKind.Want, text: ENTRY_HTTP.SecondText });
    const firstPage = await api.listCardEntries(campaignId, lize.id, { limit: 1 });
    assert.deepEqual(firstPage.items.map((entry) => entry.id), [edited.id]);
    const secondPage = await api.listCardEntries(campaignId, lize.id, {
      limit: 1,
      after: firstPage.nextCursor,
    });
    assert.deepEqual(secondPage.items.map((entry) => entry.id), [second.id]);
    assert.equal(recorded.at(-1).url.searchParams.get(ENTRY_HTTP.AfterParam), firstPage.nextCursor);

    const latest = await api.editCardEntry(campaignId, lize.id, edited.id, { text: ENTRY_HTTP.ThirdText });
    const historyFirst = await api.listCardEntryHistory(campaignId, lize.id, latest.id, { limit: 1 });
    assert.deepEqual(historyFirst.items.map((entry) => entry.id), [edited.id]);
    const historySecond = await api.listCardEntryHistory(campaignId, lize.id, latest.id, {
      limit: 1,
      after: historyFirst.nextCursor,
    });
    assert.deepEqual(historySecond.items.map((entry) => entry.id), [created.id]);
    assert.equal(recorded.at(-1).url.searchParams.get(ENTRY_HTTP.AfterParam), historyFirst.nextCursor);

    await assert.rejects(
      api.createCardEntry(campaignId, lize.id, { kind: EntryKind.Want, text: ENTRY_HTTP.LongText }),
      (error) => error.statusCode === ENTRY_HTTP.Status.BadRequest && error.message === ENTRY_HTTP.Messages.TextLength,
    );
    await assert.rejects(
      api.retireCardEntry(campaignId, lize.id, ENTRY_HTTP.UnknownId),
      (error) => error.statusCode === ENTRY_HTTP.Status.NotFound && error.message === ENTRY_HTTP.Messages.NotFound,
    );
    await assert.rejects(
      api.restoreCardEntry(campaignId, lize.id, edited.id),
      (error) => error.statusCode === ENTRY_HTTP.Status.Conflict && error.message === ENTRY_HTTP.Messages.NotRetired,
    );
  });
});

const BRAIN_ROUTES = Object.freeze({
  Titles: Object.freeze({
    Shapes: 'status, characters, summaries, proposals and review answer with their shapes',
    Paging: 'read routes page and refuse bad paging',
    NotFound: 'read routes answer 404 for an unknown campaign and summaries for an unknown character',
    Decide: 'accept, drop and accept all decide proposals',
    Refusals: 'review mutations refuse what the store refuses',
    Busy: 'review mutations are refused while a turn is running',
    Plain: 'the round route refuses before the stream opens',
    Events: 'the round streams its events in order for two characters',
    TurnDuring: 'a turn runs to its end while a round is held open',
    DeleteDuring: 'a campaign cannot be deleted during a round',
    SecondRound: 'a second round is refused while one is open',
    Closing: 'closing the stream stops the round and marks it interrupted',
    Bucket: 'the round counts once against the Llm bucket',
    Slots: 'an unserved turn slot does not refuse a round and an unserved Brain round model does not refuse a turn',
    Restart: 'a running round left by an earlier process is interrupted when the server is created',
    Clean: 'a server created on a clean store changes nothing',
    Client: 'runBrainRound streams events through WorldsApi',
    ListClient: 'the brain list client methods send limit and after',
    RoundIds: 'runBrainRound sends the listed character ids',
    EncodedIds: 'brain client methods encode ids in the path',
    OwnedStore: 'an owned store is cleared of running rounds when the server is created',
    ReviewBucket: 'review actions stay in the Api bucket',
    RouterService: 'the router refuses a missing or incomplete brain service',
    EmptyIds: 'empty ids in brain paths answer 404',
  }),
  ApiMethods: Object.freeze({
    Status: 'getBrainStatus',
    Characters: 'listBrainCharacters',
    Summaries: 'listBrainSummaries',
    Proposals: 'listBrainProposals',
    Review: 'listBrainReview',
  }),
  DefaultLimit: 25,
  AfterParam: 'after',
  TypeErrorName: 'TypeError',
  RawId: 'a/b?c d',
  EncodedId: 'a%2Fb%3Fc%20d',
  RoundsQuery: 'SELECT state FROM brain_rounds ORDER BY rowid',
  RoundCharacterIdsQuery: 'SELECT character_id FROM brain_round_characters ORDER BY rowid',
  RouterText: 'router-test',
  BadServiceMessage: 'brainRoundService must provide plan(), run() and status().',
  TypeofString: 'string',
  TurnDoneEvent: 'done',
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPut: 'PUT',
  MethodPatch: 'PATCH',
  MethodDelete: 'DELETE',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  EventStreamMime: 'text/event-stream',
  ApiKey: 'sk-brain-routes-key',
  CampaignsPath: '/api/campaigns',
  PathSeparator: '/',
  QuerySeparator: '?',
  BrainSegment: 'brain',
  CharactersSegment: 'characters',
  SummariesSegment: 'summaries',
  ProposalsSegment: 'proposals',
  AcceptSegment: 'accept',
  DropSegment: 'drop',
  AcceptAllSegment: 'accept-all',
  ReviewSegment: 'review',
  RoundsSegment: 'rounds',
  EntriesSegment: 'entries',
  TurnsSegment: 'turns',
  FullPage: '?limit=50',
  FullLimit: 50,
  PagedQuery: '?limit=1&after=',
  LimitQuery: '?limit=',
  AfterQuery: '?after=',
  LimitParam: 'limit',
  PageSize: 1,
  None: 0,
  Unit: 1,
  First: 0,
  Last: -1,
  CampaignTitle: 'Brain Routes Chronicle',
  SceneLocation: 'Harbor Inn',
  SceneDay: 1,
  SceneNumber: 1,
  SceneTimeLabel: 'Evening',
  TurnCount: 4,
  TurnText: 'The lantern burned low.',
  PlayerTurnText: 'I look at her.',
  UnknownId: 'unknown-id',
  ExtraKey: 'x',
  ExtraValue: 1,
  GarbageCursor: 'garbage',
  OkBrain: 'ok/brain',
  DeadBrain: 'dead/brain',
  DeadMain: 'dead/main',
  DeadPrefix: 'dead/',
  BlankModel: '',
  EmptyText: '',
  Models: Object.freeze({
    [BrainSlotName.Director]: 'openrouter/dir',
    [BrainSlotName.Composer]: 'openrouter/comp',
    [BrainSlotName.Main]: 'openrouter/main',
    [BrainSlotName.Recurring]: 'openrouter/rec',
    [BrainSlotName.Scribe]: 'openrouter/scribe',
    [BrainSlotName.BrainRound]: 'ok/brain',
  }),
  Frost: Object.freeze({ slug: 'frost', name: 'Frost', subject: 'S1' }),
  Lize: Object.freeze({ slug: 'lize', name: 'Lize', subject: 'S2' }),
  Gamel: Object.freeze({ slug: 'gamel', name: 'Gamel', subject: 'S3' }),
  Mira: Object.freeze({ slug: 'mira', name: 'Mira', subject: 'S4' }),
  Old: Object.freeze({ slug: 'old', name: 'Old', subject: 'S5' }),
  GamelAdds: Object.freeze([
    Object.freeze({ kind: EntryKind.Want, text: 'Wants the harbor.' }),
    Object.freeze({ kind: EntryKind.Like, text: 'Likes quiet rain.' }),
    Object.freeze({ kind: EntryKind.Status, text: 'Stands the night watch.' }),
  ]),
  LizeAdds: Object.freeze([
    Object.freeze({ kind: EntryKind.Trait, text: 'Keeps a steady hand.' }),
    Object.freeze({ kind: EntryKind.Dislike, text: 'Dislikes loud crowds.' }),
    Object.freeze({ kind: EntryKind.Ability, text: 'Reads tide tables.' }),
  ]),
  ProposalTotal: 6,
  EditedText: 'Likes the rain.',
  TagText: 'a < b',
  TagTextMessage: 'text must not contain < or >.',
  StatusText: 'Is on leave.',
  ReviewText: 'Believes in the tide.',
  OtherReviewText: 'Believes in the moon.',
  SummaryText: 'A summary line.',
  MarkReview: 'UPDATE card_entries SET needs_review = 1 WHERE campaign_id = ?',
  RoundRows: 'SELECT state, message FROM brain_round_characters ORDER BY rowid',
  FinishReason: 'stop',
  Usage: Object.freeze({ prompt_tokens: 50, completion_tokens: 25, cost: 0.0005 }),
  EmptyResult: Object.freeze({
    readFromSeq: null,
    readToSeq: null,
    readTurns: 0,
    summarisedTurns: 0,
    skippedTurns: 0,
    droppedTags: 0,
    truncated: false,
    spendId: null,
  }),
  DirectorPresent: Object.freeze(['frost', 'lize']),
  DirectorGoal: 'Answer.',
  NarratorDirective: 'Keep it quiet.',
  NarratorText: 'Lanterns swing.',
  LizeReply: '*Lize nods.*\nYes.',
  LizeThoughts: 'x',
  StoppedMessage: 'stopped',
  BadLimits: Object.freeze(['0', '51', 'abc', '-1', '1.5', '']),
  BadCharacterIds: Object.freeze([[], [''], [5], null, 'abc', {}]),
  BadProposalIds: Object.freeze([[], [''], ['unknown-id', 'unknown-id'], ['unknown-id', 5], null, 'abc', {}]),
  StatusKeys: Object.freeze(['covered', 'lastRound', 'modelConfigured', 'needsReview', 'pending', 'running']),
  LastRoundKeys: Object.freeze([
    'characters', 'costUsd', 'finishedAt', 'id', 'proposals', 'startedAt', 'state',
  ]),
  PageKeys: Object.freeze(['items', 'nextCursor', 'total']),
  CharacterKeys: Object.freeze([
    'characterId', 'covered', 'draft', 'firstRound', 'lastRow', 'name', 'newTurns', 'pendingProposals', 'readSeq',
    'reason', 'slug', 'staleSummaries', 'storedSummaries', 'summaryCount',
  ]),
  ProposalKeys: Object.freeze([
    'aboutName', 'action', 'basedOnChangedTurn', 'characterId', 'characterName', 'currentBond', 'currentTemperature',
    'currentText', 'entryId', 'field', 'id', 'kind', 'payload', 'refusal', 'text',
  ]),
  ReviewKeys: Object.freeze([
    'aboutCharacterId', 'aboutName', 'author', 'campaignId', 'characterId', 'characterName', 'createdAt',
    'hasHistory', 'id', 'kind', 'needsReview', 'replacesEntryId', 'retiredByRoundCharacterId', 'roundCharacterId',
    'state', 'text', 'updatedAt',
  ]),
  ProposalResultKeys: Object.freeze(['entry', 'proposal', 'relationship']),
  Status: Object.freeze({
    Ok: 200,
    Created: 201,
    BadRequest: 400,
    NotFound: 404,
    MethodNotAllowed: 405,
    Conflict: 409,
    TooManyRequests: 429,
  }),
  Messages: Object.freeze({
    NotFound: 'Not found.',
    CampaignNotFoundPrefix: 'Campaign not found: ',
    LimitRange: 'limit must be an integer between 1 and 50.',
    EmptyCursor: 'after cursor must not be empty.',
    BadCursor: 'Invalid pagination cursor.',
    MethodNotAllowed: 'Method not allowed.',
    UnsupportedAccept: 'Unsupported acceptProposal field: x',
    UnsupportedDrop: 'Unsupported dropProposal field: x',
    UnsupportedAcceptAll: 'Unsupported acceptAllProposals field: x',
    UnsupportedAcceptAllCharacterId: 'Unsupported acceptAllProposals field: characterId',
    UnsupportedRound: 'Unsupported brainRound field: x',
    TextType: 'text must be a string.',
    ProposalIdsShape: 'proposalIds must be a non-empty array of distinct proposal ids.',
    CharacterIdsShape: 'characterIds must be a non-empty array of distinct character ids.',
    GamelStatusTaken: 'Gamel already has a status entry.',
    InFlight: /Something else is running for this campaign\. Try again when it has finished\./,
    LlmActivePrefix: 'An LLM operation is currently active for campaign ',
    LlmActiveSuffix: '.',
    RateLimit: 'Rate limit exceeded. Try again shortly.',
    UnservedBrainPrefix: 'Refused: the brainRound slot uses dead/brain, which no OpenRouter provider serves (checked ',
  }),
});

/**
 * @param {ReadonlyArray<{kind: string, text: string}>} adds
 * @returns {string}
 */
function buildBrainAddAnswer(adds) {
  const addTag = BrainRoundRequest.Settings.AnswerTag.Add;
  const kindAttribute = BrainRoundRequest.Settings.Attr.Kind;
  return adds.map(({ kind, text }) => `<${addTag} ${kindAttribute}="${kind}">${text}</${addTag}>`).join('');
}

/**
 * @param {string} text
 * @returns {Response}
 */
function buildBrainAnswerResponse(text) {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content: text }, finish_reason: BRAIN_ROUTES.FinishReason }],
      usage: BRAIN_ROUTES.Usage,
    }),
    { status: BRAIN_ROUTES.Status.Ok, headers: { [BRAIN_ROUTES.ContentTypeHeader]: BRAIN_ROUTES.JsonMime } },
  );
}

/**
 * @returns {Array<{text: string}>}
 */
function buildBrainRoundAnswers() {
  return [
    { text: buildBrainAddAnswer(BRAIN_ROUTES.GamelAdds) },
    { text: buildBrainAddAnswer(BRAIN_ROUTES.LizeAdds) },
  ];
}

/**
 * @returns {Array<object>}
 */
function buildBrainTurnHandlers() {
  const routes = BRAIN_ROUTES;
  return [
    {
      text: buildTaggedDirectorReply({
        location: routes.SceneLocation,
        day: routes.SceneDay,
        timeLabel: routes.SceneTimeLabel,
        sceneType: SceneType.Private,
        presentSlugs: routes.DirectorPresent,
        pacing: Director.Settings.Pacing.FocusedOne,
        responders: [{ slug: routes.Lize.slug, beatGoal: routes.DirectorGoal }],
        narratorDirective: routes.NarratorDirective,
      }),
    },
    { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText(routes.NarratorText) },
    {
      type: STREAM_HANDLER_TYPE,
      text: buildBrainTaggedText({
        thoughts: routes.LizeThoughts,
        reply: routes.LizeReply,
        next: CharacterBrain.Settings.NextNone,
      }),
    },
  ];
}

/**
 * @param {{promise: Promise<void>, open: () => void}} started
 * @param {{promise: Promise<void>, open: () => void}} gate
 * @param {string} text
 * @returns {() => Promise<Response>}
 */
function createHeldBrainAnswer(started, gate, text) {
  /**
   * @returns {Promise<Response>}
   * @throws {Error}
   */
  const heldAnswer = async () => {
    started.open();
    await gate.promise;
    return buildBrainAnswerResponse(text);
  };
  return heldAnswer;
}

describe('Brain routes and WorldsApi brain methods', () => {
  const suite = BRAIN_ROUTES;
  const cleanups = [];

  const titles = suite.Titles;

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {SqliteStore} store
   * @param {number} [turnCount]
   * @returns {{campaign: object, frost: object, lize: object, gamel: object, mira: object, old: object}}
   * @throws {Error}
   */
  function seedBrainStore(store, turnCount = suite.TurnCount) {
    store.updateSettings({
      models: { ...suite.Models },
      scribeInterval: suite.None,
      pedantEnabled: false,
    });
    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      sceneState: {
        sceneNumber: suite.SceneNumber,
        day: suite.SceneDay,
        timeLabel: suite.SceneTimeLabel,
        location: suite.SceneLocation,
        sceneType: SceneType.Private,
        presentIds: [],
        remoteIds: [],
        offscreenNotes: {},
        activeWalkOns: [],
      },
    });
    /**
     * @param {{slug: string, name: string, subject: string}} person
     * @param {{isPlayer: boolean, tier: string, avatarToken: string}} traits
     * @returns {object}
     * @throws {Error}
     */
    const createPerson = (person, { isPlayer, tier, avatarToken }) => store.createCharacter(campaign.id, {
      slug: person.slug,
      scribeSubjectId: person.subject,
      name: person.name,
      isPlayer,
      tier,
      avatarToken,
    });
    const frost = createPerson(suite.Frost, { isPlayer: true, tier: CharacterTier.Main, avatarToken: AvatarToken.Slate });
    const lize = createPerson(suite.Lize, { isPlayer: false, tier: CharacterTier.Main, avatarToken: AvatarToken.Rose });
    const gamel = createPerson(suite.Gamel, { isPlayer: false, tier: CharacterTier.Main, avatarToken: AvatarToken.Amber });
    const mira = createPerson(suite.Mira, { isPlayer: false, tier: CharacterTier.Recurring, avatarToken: AvatarToken.Teal });
    const old = createPerson(suite.Old, { isPlayer: false, tier: CharacterTier.Main, avatarToken: AvatarToken.Plum });
    store.updateCharacter(campaign.id, old.id, { archived: true });
    store.updateCampaign(campaign.id, {
      playerCharacterId: frost.id,
      sceneState: { ...campaign.sceneState, presentIds: [frost.id, lize.id] },
    });
    const world = { campaign, frost, lize, gamel, mira, old };
    addBrainTurns(store, world, turnCount);
    return world;
  }

  /**
   * @param {SqliteStore} store
   * @param {{campaign: object, frost: object, lize: object, gamel: object}} world
   * @param {number} count
   * @returns {void}
   * @throws {Error}
   */
  function addBrainTurns(store, world, count) {
    store.importTurns(world.campaign.id, Array.from({ length: count }, () => ({
      role: TurnRole.Assistant,
      rawText: suite.TurnText,
      sceneNumber: suite.SceneNumber,
      beats: [{
        speakerType: SpeakerType.Character,
        characterId: world.frost.id,
        speakerName: world.frost.name,
        text: suite.TurnText,
        witnessIds: [world.lize.id, world.gamel.id],
      }],
    })));
  }

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @returns {number}
   * @throws {Error}
   */
  function newestBrainSeq(store, campaignId) {
    return store.listTurns(campaignId, { limit: suite.PageSize }).items[suite.First].seq;
  }

  /**
   * @param {{clientHandlers?: Array<unknown>, rateLimiter?: RateLimiter | null, catalogOptions?: object, prepare?: ((store: SqliteStore) => object) | null, afterCreate?: ((store: SqliteStore) => void) | null}} [options]
   * @returns {Promise<{env: object, store: SqliteStore, fake: ReturnType<typeof createFakeModelCatalog>, server: WorldsServer, started: {url: string, port: number, csrfToken: string}, headers: Record<string, string>, world: any, calls: Array<{payload: object}>}>}
   * @throws {Error}
   */
  async function startBrainServer({
    clientHandlers = [],
    rateLimiter = null,
    catalogOptions = {},
    prepare = null,
    afterCreate = null,
  } = {}) {
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const world = prepare === null ? seedBrainStore(store) : prepare(store);
    const { client, calls } = createScriptedOpenRouterClient(clientHandlers, { store });
    const fake = createFakeModelCatalog(catalogOptions);
    const createOptions = {
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    };
    if (rateLimiter !== null) {
      createOptions.rateLimiter = rateLimiter;
    }
    const server = await WorldsServer.create(createOptions);
    if (afterCreate !== null) {
      afterCreate(store);
    }
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };
    return { env, store, fake, server, started, headers, world, calls };
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} method
   * @param {string} pathName
   * @param {unknown} [body]
   * @returns {Promise<{status: number, json: any}>}
   * @throws {Error}
   * @throws {TypeError}
   * @throws {SyntaxError}
   */
  async function requestBrainJson(context, method, pathName, body = undefined) {
    const response = await fetch(`${context.started.url}${pathName}`, {
      method,
      headers: context.headers,
      body: typeof body === suite.TypeofString || body === undefined ? body : JSON.stringify(body),
    });
    const text = await response.text();
    const contentType = response.headers.get(suite.ContentTypeHeader);
    const json = contentType.startsWith(suite.JsonMime) ? JSON.parse(text) : null;
    return { status: response.status, json };
  }

  /**
   * @param {string} campaignId
   * @param {...string} tail
   * @returns {string}
   */
  function brainPath(campaignId, ...tail) {
    return [suite.CampaignsPath, campaignId, suite.BrainSegment, ...tail].join(suite.PathSeparator);
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} campaignId
   * @param {unknown} [body]
   * @returns {Promise<Response>}
   * @throws {Error}
   */
  function postRound(context, campaignId, body = {}) {
    return fetch(`${context.started.url}${brainPath(campaignId, suite.RoundsSegment)}`, {
      method: suite.MethodPost,
      headers: context.headers,
      body: JSON.stringify(body),
    });
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} campaignId
   * @param {unknown} [body]
   * @returns {Promise<Array<{event: string, data: any}>>}
   * @throws {Error}
   */
  async function runRoundEvents(context, campaignId, body = {}) {
    const response = await postRound(context, campaignId, body);
    assert.equal(response.status, suite.Status.Ok);
    assert.ok(response.headers.get(suite.ContentTypeHeader).startsWith(suite.EventStreamMime));
    return await readAllSseEvents(response);
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} campaignId
   * @returns {Promise<Response>}
   * @throws {Error}
   */
  function postTurn(context, campaignId) {
    return fetch(`${context.started.url}${[suite.CampaignsPath, campaignId, suite.TurnsSegment].join(suite.PathSeparator)}`, {
      method: suite.MethodPost,
      headers: context.headers,
      body: JSON.stringify({ text: suite.PlayerTurnText, mode: TurnMode.Normal }),
    });
  }

  /**
   * @param {object} context
   * @param {string} campaignId
   * @returns {Promise<Array<any>>}
   * @throws {Error}
   */
  async function listProposals(context, campaignId) {
    const page = await requestBrainJson(
      context,
      suite.MethodGet,
      `${brainPath(campaignId, suite.ProposalsSegment)}${suite.FullPage}`,
    );
    assert.equal(page.status, suite.Status.Ok);
    return page.json.items;
  }

  /**
   * @param {ReadonlyArray<{characterId: string, kind: string}>} proposals
   * @param {string} characterId
   * @param {string} kind
   * @returns {object}
   * @throws {Error}
   */
  function findProposal(proposals, characterId, kind) {
    const found = proposals.find((proposal) => proposal.characterId === characterId && proposal.kind === kind);
    assert.notEqual(found, undefined);
    return found;
  }

  /**
   * @param {object} context
   * @param {string} campaignId
   * @returns {Promise<{covered: number, pending: number, needsReview: number, running: boolean, modelConfigured: boolean, lastRound: any}>}
   * @throws {Error}
   */
  async function readStatus(context, campaignId) {
    const status = await requestBrainJson(context, suite.MethodGet, brainPath(campaignId));
    assert.equal(status.status, suite.Status.Ok);
    return status.json;
  }

  /**
   * @param {{env: {config: {dbPath: string}}}} context
   * @param {string} statement
   * @param {...unknown} parameters
   * @returns {Array<Record<string, unknown>>}
   * @throws {Error}
   */
  function readBrainRows(context, statement, ...parameters) {
    const rawDb = new DatabaseSync(context.env.config.dbPath);
    try {
      return rawDb.prepare(statement).all(...parameters).map((row) => ({ ...row }));
    } finally {
      rawDb.close();
    }
  }

  /**
   * @param {{env: {config: {dbPath: string}}}} context
   * @param {string} statement
   * @param {...unknown} parameters
   * @returns {void}
   * @throws {Error}
   */
  function writeBrainRows(context, statement, ...parameters) {
    const rawDb = new DatabaseSync(context.env.config.dbPath);
    try {
      rawDb.prepare(statement).run(...parameters);
    } finally {
      rawDb.close();
    }
  }

  /**
   * @param {{started: {url: string, csrfToken: string}}} context
   * @returns {{api: WorldsApi, recorded: Array<{url: URL, method: string}>}}
   * @throws {TypeError}
   */
  function createBrainApi(context) {
    const recorded = [];
    const api = new WorldsApi({
      baseUrl: context.started.url,
      csrfToken: context.started.csrfToken,
      /**
       * @param {string | URL | Request} requestUrl
       * @param {RequestInit} [requestInit]
       * @returns {Promise<Response>}
       * @throws {Error}
       */
      fetchImpl: async (requestUrl, requestInit) => {
        recorded.push({ url: new URL(String(requestUrl)), method: requestInit.method });
        return await globalThis.fetch(requestUrl, {
          ...requestInit,
          headers: { ...requestInit.headers, [suite.OriginHeader]: context.started.url },
        });
      },
    });
    return { api, recorded };
  }

  /**
   * @param {object} brainRoundService
   * @returns {object}
   * @throws {Error}
   */
  function buildRouterOptions(brainRoundService) {
    return {
      config: {},
      store: {},
      scribeService: {},
      pedantService: {},
      museService: {},
      brainRoundService,
      turnEngine: { isInFlight: TurnEngine.prototype.isInFlight },
      publicDir: suite.RouterText,
      csrfToken: suite.RouterText,
      port: suite.None,
      modelCatalog: createFakeModelCatalog().catalog,
      modelAvailability: {
        checkSlotChanges: ModelAvailabilityService.prototype.checkSlotChanges,
        checkOverrideChange: ModelAvailabilityService.prototype.checkOverrideChange,
        blockingMessage: ModelAvailabilityService.prototype.blockingMessage,
      },
    };
  }

  /**
   * @param {SqliteStore} store
   * @param {{campaign: object, lize: object}} world
   * @param {number} count
   * @returns {void}
   * @throws {Error}
   */
  function storeBrainSummaries(store, world, count) {
    const opened = store.createBrainRound(world.campaign.id, {
      model: suite.OkBrain,
      toSeq: newestBrainSeq(store, world.campaign.id),
      characters: [{ characterId: world.lize.id, fromSeq: suite.None, draft: false }],
    });
    const [row] = opened.rows;
    store.startBrainRoundCharacter(row.id);
    for (let index = suite.None; index < count; index += suite.Unit) {
      store.saveBrainSummary(row.id, {
        fromSeq: index + suite.Unit,
        toSeq: index + suite.Unit,
        turnCount: suite.Unit,
        text: `${suite.SummaryText} ${index}`,
        spendId: null,
      });
    }
    store.finishBrainRoundCharacter(row.id, { ...suite.EmptyResult, proposals: [] });
    store.endBrainRound(opened.round.id, RoundState.Done);
  }

  /**
   * @param {object} context
   * @param {string} pathName
   * @returns {Promise<Array<object>>}
   * @throws {Error}
   */
  async function collectPages(context, pathName) {
    const items = [];
    let cursor = null;
    do {
      const query = cursor === null
        ? `${suite.LimitQuery}${suite.PageSize}`
        : `${suite.PagedQuery}${encodeURIComponent(cursor)}`;
      const page = await requestBrainJson(context, suite.MethodGet, `${pathName}${query}`);
      assert.equal(page.status, suite.Status.Ok);
      assert.ok(page.json.items.length <= suite.PageSize);
      items.push(...page.json.items);
      cursor = page.json.nextCursor;
    } while (cursor !== null);
    return items;
  }

  /**
   * @param {string} modelId
   * @returns {Response | undefined}
   * @throws {Error}
   */
  function answerBrainProvider(modelId) {
    return modelId.startsWith(suite.DeadPrefix) ? emptyEndpointsResponse() : undefined;
  }

  /**
   * @param {object} value
   * @returns {string[]}
   */
  function sortedKeys(value) {
    return Object.keys(value).toSorted();
  }

  /**
   * @param {{status: number, json: any}} response
   * @param {number} status
   * @param {string} message
   * @returns {void}
   * @throws {Error}
   */
  function assertBrainError(response, status, message) {
    assert.equal(response.status, status);
    assert.equal(response.json.error, message);
  }

  /**
   * @param {Array<{event: string, data: any}>} events
   * @param {{lize: object, gamel: object}} world
   * @returns {void}
   * @throws {Error}
   */
  function assertTwoCharacterRound(events, world) {
    assert.deepEqual(events.map((item) => item.event), [
      BrainRoundEvent.RoundStarted,
      BrainRoundEvent.CharacterStarted,
      BrainRoundEvent.CharacterDone,
      BrainRoundEvent.CharacterStarted,
      BrainRoundEvent.CharacterDone,
      BrainRoundEvent.Done,
    ]);
    const roundId = events[suite.First].data.roundId;
    assert.deepEqual(events[suite.First].data, {
      roundId,
      characters: [
        { characterId: world.gamel.id, name: world.gamel.name, newTurns: suite.TurnCount },
        { characterId: world.lize.id, name: world.lize.name, newTurns: suite.TurnCount },
      ],
    });
    assert.deepEqual(events[suite.Unit].data, { characterId: world.gamel.id });
    const expectedDone = {
      proposals: suite.GamelAdds.length,
      readTurns: suite.TurnCount,
      summarisedTurns: suite.None,
      skippedTurns: suite.None,
      droppedTags: suite.None,
      truncated: false,
    };
    assert.deepEqual(events[suite.Unit + suite.Unit].data, { characterId: world.gamel.id, ...expectedDone });
    assert.deepEqual(events[suite.Unit + suite.Unit + suite.Unit].data, { characterId: world.lize.id });
    assert.deepEqual(events.at(suite.Last - suite.Unit).data, { characterId: world.lize.id, ...expectedDone });
    assert.deepEqual(events.at(suite.Last).data, {
      roundId,
      state: RoundState.Done,
      pending: suite.ProposalTotal,
      needsReview: suite.None,
    });
  }

  it(titles.Shapes, async () => {
    const context = await startBrainServer({ clientHandlers: buildBrainRoundAnswers() });
    const { campaign, lize, gamel } = context.world;
    await runRoundEvents(context, campaign.id);
    context.store.createCardEntry(campaign.id, lize.id, { kind: EntryKind.Belief, text: suite.ReviewText });
    writeBrainRows(context, suite.MarkReview, campaign.id);
    const { api, recorded } = createBrainApi(context);

    const status = await requestBrainJson(context, suite.MethodGet, brainPath(campaign.id));
    assert.equal(status.status, suite.Status.Ok);
    assert.deepEqual(sortedKeys(status.json), [...suite.StatusKeys]);
    assert.deepEqual(sortedKeys(status.json.lastRound), [...suite.LastRoundKeys]);
    assert.deepEqual(
      { ...status.json, lastRound: null },
      { covered: suite.None, pending: suite.ProposalTotal, needsReview: suite.Unit, running: false, modelConfigured: true, lastRound: null },
    );
    assert.deepEqual(await api.getBrainStatus(campaign.id), status.json);

    const characters = await requestBrainJson(
      context,
      suite.MethodGet,
      `${brainPath(campaign.id, suite.CharactersSegment)}${suite.FullPage}`,
    );
    assert.equal(characters.status, suite.Status.Ok);
    assert.deepEqual(sortedKeys(characters.json), [...suite.PageKeys]);
    assert.deepEqual(characters.json.items.map((item) => item.name), [gamel.name, lize.name]);
    assert.equal(characters.json.total, characters.json.items.length);
    assert.deepEqual(sortedKeys(characters.json.items[suite.First]), [...suite.CharacterKeys]);
    assert.deepEqual(await api.listBrainCharacters(campaign.id, { limit: suite.FullLimit }), characters.json);

    const summaries = await requestBrainJson(
      context,
      suite.MethodGet,
      `${brainPath(campaign.id, suite.CharactersSegment, lize.id, suite.SummariesSegment)}${suite.FullPage}`,
    );
    assert.equal(summaries.status, suite.Status.Ok);
    assert.deepEqual(summaries.json, { items: [], total: suite.None, nextCursor: null });
    assert.deepEqual(await api.listBrainSummaries(campaign.id, lize.id, { limit: suite.FullLimit }), summaries.json);

    const proposals = await requestBrainJson(
      context,
      suite.MethodGet,
      `${brainPath(campaign.id, suite.ProposalsSegment)}${suite.FullPage}`,
    );
    assert.equal(proposals.status, suite.Status.Ok);
    assert.deepEqual(sortedKeys(proposals.json), [...suite.PageKeys]);
    assert.equal(proposals.json.total, suite.ProposalTotal);
    assert.equal(proposals.json.items.length, suite.ProposalTotal);
    assert.deepEqual(sortedKeys(proposals.json.items[suite.First]), [...suite.ProposalKeys]);
    assert.deepEqual(await api.listBrainProposals(campaign.id, { limit: suite.FullLimit }), proposals.json);

    const review = await requestBrainJson(
      context,
      suite.MethodGet,
      `${brainPath(campaign.id, suite.ReviewSegment)}${suite.FullPage}`,
    );
    assert.equal(review.status, suite.Status.Ok);
    assert.deepEqual(sortedKeys(review.json), [...suite.PageKeys]);
    assert.equal(review.json.total, suite.Unit);
    assert.deepEqual(sortedKeys(review.json.items[suite.First]), [...suite.ReviewKeys]);
    assert.equal(review.json.items[suite.First].characterName, lize.name);
    assert.equal(review.json.items[suite.First].text, suite.ReviewText);
    assert.deepEqual(await api.listBrainReview(campaign.id, { limit: suite.FullLimit }), review.json);

    assert.deepEqual(
      recorded.map((call) => `${call.method}${call.url.pathname}`),
      [
        `${suite.MethodGet}${brainPath(campaign.id)}`,
        `${suite.MethodGet}${brainPath(campaign.id, suite.CharactersSegment)}`,
        `${suite.MethodGet}${brainPath(campaign.id, suite.CharactersSegment, lize.id, suite.SummariesSegment)}`,
        `${suite.MethodGet}${brainPath(campaign.id, suite.ProposalsSegment)}`,
        `${suite.MethodGet}${brainPath(campaign.id, suite.ReviewSegment)}`,
      ],
    );
    assert.equal(recorded[suite.Unit].url.searchParams.get(suite.LimitParam), String(suite.FullLimit));
    assert.equal(recorded[suite.First].url.search, suite.EmptyText);

    const readOnly = [
      [suite.CharactersSegment],
      [suite.CharactersSegment, lize.id, suite.SummariesSegment],
      [suite.ProposalsSegment],
      [suite.ReviewSegment],
      [],
    ];
    for (const tail of readOnly) {
      for (const method of [suite.MethodPost, suite.MethodPut, suite.MethodPatch, suite.MethodDelete]) {
        assertBrainError(
          await requestBrainJson(context, method, brainPath(campaign.id, ...tail)),
          suite.Status.MethodNotAllowed,
          suite.Messages.MethodNotAllowed,
        );
      }
    }
    const writeOnly = [
      [suite.ProposalsSegment, suite.AcceptAllSegment],
      [suite.ProposalsSegment, suite.UnknownId, suite.AcceptSegment],
      [suite.ProposalsSegment, suite.UnknownId, suite.DropSegment],
      [suite.RoundsSegment],
    ];
    for (const tail of writeOnly) {
      for (const method of [suite.MethodGet, suite.MethodPut, suite.MethodPatch, suite.MethodDelete]) {
        assertBrainError(
          await requestBrainJson(context, method, brainPath(campaign.id, ...tail)),
          suite.Status.MethodNotAllowed,
          suite.Messages.MethodNotAllowed,
        );
      }
    }
  });

  it(titles.Paging, async () => {
    const context = await startBrainServer({ clientHandlers: buildBrainRoundAnswers() });
    const { campaign, lize, gamel } = context.world;
    await runRoundEvents(context, campaign.id);
    context.store.createCardEntry(campaign.id, lize.id, { kind: EntryKind.Belief, text: suite.ReviewText });
    context.store.createCardEntry(campaign.id, gamel.id, { kind: EntryKind.Belief, text: suite.OtherReviewText });
    writeBrainRows(context, suite.MarkReview, campaign.id);
    storeBrainSummaries(context.store, context.world, suite.GamelAdds.length);

    const pagedPaths = [
      brainPath(campaign.id, suite.CharactersSegment),
      brainPath(campaign.id, suite.CharactersSegment, lize.id, suite.SummariesSegment),
      brainPath(campaign.id, suite.ProposalsSegment),
      brainPath(campaign.id, suite.ReviewSegment),
    ];
    for (const pathName of pagedPaths) {
      for (const badLimit of suite.BadLimits) {
        assertBrainError(
          await requestBrainJson(context, suite.MethodGet, `${pathName}${suite.LimitQuery}${badLimit}`),
          suite.Status.BadRequest,
          suite.Messages.LimitRange,
        );
      }
      assertBrainError(
        await requestBrainJson(context, suite.MethodGet, `${pathName}${suite.AfterQuery}`),
        suite.Status.BadRequest,
        suite.Messages.EmptyCursor,
      );
      assertBrainError(
        await requestBrainJson(context, suite.MethodGet, `${pathName}${suite.AfterQuery}${suite.GarbageCursor}`),
        suite.Status.BadRequest,
        suite.Messages.BadCursor,
      );
      const full = await requestBrainJson(context, suite.MethodGet, `${pathName}${suite.FullPage}`);
      assert.equal(full.status, suite.Status.Ok);
      assert.ok(full.json.items.length > suite.Unit);
      assert.equal(full.json.nextCursor, null);
      const firstPage = await requestBrainJson(context, suite.MethodGet, `${pathName}${suite.LimitQuery}${suite.PageSize}`);
      assert.equal(firstPage.json.items.length, suite.PageSize);
      assert.equal(typeof firstPage.json.nextCursor, suite.TypeofString);
      assert.equal(firstPage.json.total, full.json.total);
      assert.deepEqual(await collectPages(context, pathName), full.json.items);
    }
  });

  it(titles.NotFound, async () => {
    const context = await startBrainServer();
    const { campaign, lize } = context.world;
    const missing = `${suite.Messages.CampaignNotFoundPrefix}${suite.UnknownId}`;
    const readTails = [
      [],
      [suite.CharactersSegment],
      [suite.CharactersSegment, lize.id, suite.SummariesSegment],
      [suite.ProposalsSegment],
      [suite.ReviewSegment],
    ];
    for (const tail of readTails) {
      assertBrainError(
        await requestBrainJson(context, suite.MethodGet, brainPath(suite.UnknownId, ...tail)),
        suite.Status.NotFound,
        missing,
      );
    }
    const writeTails = [
      [suite.ProposalsSegment, suite.AcceptAllSegment],
      [suite.ProposalsSegment, suite.UnknownId, suite.AcceptSegment],
      [suite.ProposalsSegment, suite.UnknownId, suite.DropSegment],
      [suite.RoundsSegment],
    ];
    for (const tail of writeTails) {
      assertBrainError(
        await requestBrainJson(context, suite.MethodPost, brainPath(suite.UnknownId, ...tail)),
        suite.Status.NotFound,
        missing,
      );
    }
    assertBrainError(
      await requestBrainJson(
        context,
        suite.MethodGet,
        brainPath(campaign.id, suite.CharactersSegment, suite.UnknownId, suite.SummariesSegment),
      ),
      suite.Status.NotFound,
      suite.Messages.NotFound,
    );
  });

  it(titles.Decide, async () => {
    const context = await startBrainServer({ clientHandlers: buildBrainRoundAnswers() });
    const { campaign, lize, gamel } = context.world;
    await runRoundEvents(context, campaign.id);
    const proposals = await listProposals(context, campaign.id);
    assert.equal(proposals.length, suite.ProposalTotal);
    const [wantAdd, likeAdd, statusAdd] = suite.GamelAdds;
    const [traitAdd, dislikeAdd, abilityAdd] = suite.LizeAdds;
    /**
     * @param {string} kind
     * @param {string} characterId
     * @param {string} action
     * @returns {string}
     * @throws {Error}
     */
    const proposalPath = (kind, characterId, action) => brainPath(
      campaign.id,
      suite.ProposalsSegment,
      findProposal(proposals, characterId, kind).id,
      action,
    );

    const plainAccept = await requestBrainJson(
      context,
      suite.MethodPost,
      proposalPath(wantAdd.kind, gamel.id, suite.AcceptSegment),
    );
    assert.equal(plainAccept.status, suite.Status.Ok);
    assert.deepEqual(sortedKeys(plainAccept.json), [...suite.ProposalResultKeys]);
    assert.equal(plainAccept.json.proposal.state, ProposalState.Accepted);
    assert.equal(plainAccept.json.entry.text, wantAdd.text);
    assert.equal(plainAccept.json.entry.kind, wantAdd.kind);
    assert.equal(plainAccept.json.entry.characterId, gamel.id);
    assert.equal((await readStatus(context, campaign.id)).pending, suite.ProposalTotal - suite.Unit);

    const editedAccept = await requestBrainJson(
      context,
      suite.MethodPost,
      proposalPath(likeAdd.kind, gamel.id, suite.AcceptSegment),
      { text: suite.EditedText },
    );
    assert.equal(editedAccept.status, suite.Status.Ok);
    assert.equal(editedAccept.json.entry.text, suite.EditedText);
    assert.equal(editedAccept.json.proposal.state, ProposalState.Accepted);
    assert.equal((await readStatus(context, campaign.id)).pending, suite.ProposalTotal - suite.Unit - suite.Unit);

    const dropped = await requestBrainJson(
      context,
      suite.MethodPost,
      proposalPath(traitAdd.kind, lize.id, suite.DropSegment),
    );
    assert.equal(dropped.status, suite.Status.Ok);
    assert.equal(dropped.json.state, ProposalState.Dropped);
    assert.equal(
      (await readStatus(context, campaign.id)).pending,
      suite.ProposalTotal - suite.Unit - suite.Unit - suite.Unit,
    );

    const acceptGamel = await requestBrainJson(
      context,
      suite.MethodPost,
      brainPath(campaign.id, suite.ProposalsSegment, suite.AcceptAllSegment),
      { proposalIds: [findProposal(proposals, gamel.id, statusAdd.kind).id] },
    );
    assert.equal(acceptGamel.status, suite.Status.Ok);
    assert.deepEqual(acceptGamel.json, { accepted: suite.Unit, skipped: suite.None });
    assert.equal((await readStatus(context, campaign.id)).pending, suite.Unit + suite.Unit);

    const acceptEveryone = await requestBrainJson(
      context,
      suite.MethodPost,
      brainPath(campaign.id, suite.ProposalsSegment, suite.AcceptAllSegment),
      {
        proposalIds: [
          findProposal(proposals, lize.id, dislikeAdd.kind).id,
          findProposal(proposals, lize.id, abilityAdd.kind).id,
        ],
      },
    );
    assert.equal(acceptEveryone.status, suite.Status.Ok);
    assert.deepEqual(acceptEveryone.json, { accepted: suite.Unit + suite.Unit, skipped: suite.None });
    assert.equal((await readStatus(context, campaign.id)).pending, suite.None);
    assert.deepEqual(await listProposals(context, campaign.id), []);

    const gamelTexts = context.store.listCardEntries(campaign.id, gamel.id, { limit: suite.FullLimit })
      .items.map((entry) => entry.text).toSorted();
    assert.deepEqual(gamelTexts, [wantAdd.text, suite.EditedText, statusAdd.text].toSorted());
    const lizeTexts = context.store.listCardEntries(campaign.id, lize.id, { limit: suite.FullLimit })
      .items.map((entry) => entry.text).toSorted();
    assert.deepEqual(lizeTexts, [dislikeAdd.text, abilityAdd.text].toSorted());
  });

  it(titles.Refusals, async () => {
    const context = await startBrainServer({ clientHandlers: buildBrainRoundAnswers() });
    const { campaign, lize, gamel } = context.world;
    await runRoundEvents(context, campaign.id);
    const proposals = await listProposals(context, campaign.id);
    const [wantAdd, likeAdd, statusAdd] = suite.GamelAdds;
    const wantProposal = findProposal(proposals, gamel.id, wantAdd.kind);
    const likeProposal = findProposal(proposals, gamel.id, likeAdd.kind);
    const statusProposal = findProposal(proposals, gamel.id, statusAdd.kind);
    /**
     * @param {string} proposalId
     * @returns {string}
     */
    const acceptPath = (proposalId) => brainPath(campaign.id, suite.ProposalsSegment, proposalId, suite.AcceptSegment);
    /**
     * @param {string} proposalId
     * @returns {string}
     */
    const dropPath = (proposalId) => brainPath(campaign.id, suite.ProposalsSegment, proposalId, suite.DropSegment);
    const acceptAllPath = brainPath(campaign.id, suite.ProposalsSegment, suite.AcceptAllSegment);
    const decidedMessage = SqliteStore.Settings.BrainMessages.AlreadyDecided;

    assert.equal((await requestBrainJson(context, suite.MethodPost, acceptPath(wantProposal.id))).status, suite.Status.Ok);
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, acceptPath(wantProposal.id)),
      suite.Status.Conflict,
      decidedMessage,
    );
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, dropPath(wantProposal.id)),
      suite.Status.Conflict,
      decidedMessage,
    );
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, acceptPath(suite.UnknownId)),
      suite.Status.NotFound,
      suite.Messages.NotFound,
    );
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, dropPath(suite.UnknownId)),
      suite.Status.NotFound,
      suite.Messages.NotFound,
    );

    const extraBody = { [suite.ExtraKey]: suite.ExtraValue };
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, acceptPath(likeProposal.id), extraBody),
      suite.Status.BadRequest,
      suite.Messages.UnsupportedAccept,
    );
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, dropPath(likeProposal.id), extraBody),
      suite.Status.BadRequest,
      suite.Messages.UnsupportedDrop,
    );
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, acceptAllPath, extraBody),
      suite.Status.BadRequest,
      suite.Messages.UnsupportedAcceptAll,
    );
    for (const badText of [suite.ExtraValue, null, [], {}]) {
      assertBrainError(
        await requestBrainJson(context, suite.MethodPost, acceptPath(likeProposal.id), { text: badText }),
        suite.Status.BadRequest,
        suite.Messages.TextType,
      );
    }
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, acceptPath(likeProposal.id), { text: suite.TagText }),
      suite.Status.BadRequest,
      suite.TagTextMessage,
    );
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, acceptAllPath),
      suite.Status.BadRequest,
      suite.Messages.ProposalIdsShape,
    );
    for (const badProposalIds of suite.BadProposalIds) {
      assertBrainError(
        await requestBrainJson(context, suite.MethodPost, acceptAllPath, { proposalIds: badProposalIds }),
        suite.Status.BadRequest,
        suite.Messages.ProposalIdsShape,
      );
    }
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, acceptAllPath, { characterId: gamel.id }),
      suite.Status.BadRequest,
      suite.Messages.UnsupportedAcceptAllCharacterId,
    );
    const unknownIdAccepted = await requestBrainJson(
      context,
      suite.MethodPost,
      acceptAllPath,
      { proposalIds: [suite.UnknownId] },
    );
    assert.equal(unknownIdAccepted.status, suite.Status.Ok);
    assert.deepEqual(unknownIdAccepted.json, { accepted: suite.None, skipped: suite.Unit });
    assert.equal((await readStatus(context, campaign.id)).pending, suite.ProposalTotal - suite.Unit);

    assert.equal(findProposal(await listProposals(context, campaign.id), gamel.id, statusAdd.kind).refusal, null);
    const created = await requestBrainJson(
      context,
      suite.MethodPost,
      [suite.CampaignsPath, campaign.id, suite.CharactersSegment, gamel.id, suite.EntriesSegment].join(suite.PathSeparator),
      { kind: statusAdd.kind, text: suite.StatusText },
    );
    assert.equal(created.status, suite.Status.Created);
    const refusedRow = findProposal(await listProposals(context, campaign.id), gamel.id, statusAdd.kind);
    assert.equal(refusedRow.refusal, suite.Messages.GamelStatusTaken);
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, acceptPath(statusProposal.id)),
      suite.Status.Conflict,
      suite.Messages.GamelStatusTaken,
    );
    assert.equal(findProposal(await listProposals(context, campaign.id), gamel.id, statusAdd.kind).id, statusProposal.id);
    const mixed = await requestBrainJson(
      context,
      suite.MethodPost,
      acceptAllPath,
      { proposalIds: [likeProposal.id, statusProposal.id] },
    );
    assert.deepEqual(mixed.json, { accepted: suite.Unit, skipped: suite.Unit });
    const remaining = await listProposals(context, campaign.id);
    assert.equal(remaining.filter((proposal) => proposal.characterId === lize.id).length, suite.LizeAdds.length);
    assert.equal(remaining.length, suite.LizeAdds.length + suite.Unit);
  });

  it(titles.Busy, async () => {
    const gate = createGate();
    const directorStarted = createGate();
    /**
     * @returns {Promise<Response>}
     * @throws {Error}
     */
    const heldDirector = async () => {
      directorStarted.open();
      await gate.promise;
      return new Response(JSON.stringify({ error: { message: suite.StoppedMessage } }), {
        status: suite.Status.BadRequest,
      });
    };
    const context = await startBrainServer({ clientHandlers: [...buildBrainRoundAnswers(), heldDirector] });
    const { campaign, gamel } = context.world;
    await runRoundEvents(context, campaign.id);
    const proposals = await listProposals(context, campaign.id);
    const proposalId = findProposal(proposals, gamel.id, suite.GamelAdds[suite.First].kind).id;

    const turnPending = postTurn(context, campaign.id);
    await directorStarted.promise;
    const busyRequests = [
      { pathName: brainPath(campaign.id, suite.ProposalsSegment, proposalId, suite.AcceptSegment), body: undefined },
      { pathName: brainPath(campaign.id, suite.ProposalsSegment, proposalId, suite.DropSegment), body: undefined },
      {
        pathName: brainPath(campaign.id, suite.ProposalsSegment, suite.AcceptAllSegment),
        body: { proposalIds: [proposalId] },
      },
    ];
    for (const { pathName, body } of busyRequests) {
      const busy = await requestBrainJson(context, suite.MethodPost, pathName, body);
      assert.equal(busy.status, suite.Status.Conflict);
      assert.match(busy.json.error, suite.Messages.InFlight);
    }
    assert.equal((await listProposals(context, campaign.id)).length, suite.ProposalTotal);
    assert.equal((await readStatus(context, campaign.id)).pending, suite.ProposalTotal);

    gate.open();
    const turnResponse = await turnPending;
    await turnResponse.text();
  });

  it(titles.Plain, async () => {
    const context = await startBrainServer({
      clientHandlers: [buildBrainRoundAnswers()[suite.Unit]],
      catalogOptions: { modelIds: [suite.OkBrain, suite.DeadBrain], answerProvider: answerBrainProvider },
      prepare: (store) => seedBrainStore(store, suite.None),
    });
    await context.fake.catalog.listModels();
    const { campaign, frost, lize, mira, old } = context.world;
    const messages = BrainRoundService.Settings.Messages;
    /**
     * @param {string} campaignId
     * @param {unknown} [body]
     * @returns {Promise<{status: number, json: any}>}
     * @throws {Error}
     */
    const roundPost = (campaignId, body = {}) => requestBrainJson(
      context,
      suite.MethodPost,
      brainPath(campaignId, suite.RoundsSegment),
      body,
    );

    assertBrainError(
      await roundPost(suite.UnknownId),
      suite.Status.NotFound,
      `${suite.Messages.CampaignNotFoundPrefix}${suite.UnknownId}`,
    );
    for (const badIds of suite.BadCharacterIds) {
      assertBrainError(
        await roundPost(campaign.id, { characterIds: badIds }),
        suite.Status.BadRequest,
        suite.Messages.CharacterIdsShape,
      );
    }
    assertBrainError(
      await roundPost(campaign.id, { characterIds: [lize.id, lize.id] }),
      suite.Status.BadRequest,
      suite.Messages.CharacterIdsShape,
    );
    assertBrainError(
      await roundPost(campaign.id, { [suite.ExtraKey]: suite.ExtraValue }),
      suite.Status.BadRequest,
      suite.Messages.UnsupportedRound,
    );
    assertBrainError(
      await roundPost(campaign.id, { characterIds: [lize.id, suite.UnknownId] }),
      suite.Status.NotFound,
      suite.Messages.NotFound,
    );
    for (const person of [mira, old, frost]) {
      assertBrainError(
        await roundPost(campaign.id, { characterIds: [person.id] }),
        suite.Status.Conflict,
        messages.notMain(person.name),
      );
    }
    assertBrainError(
      await roundPost(campaign.id, { characterIds: [lize.id] }),
      suite.Status.Conflict,
      messages.nothingNew(lize.name),
    );
    assertBrainError(await roundPost(campaign.id), suite.Status.Conflict, messages.NobodyCovered);

    addBrainTurns(context.store, context.world, suite.TurnCount);
    context.store.updateCampaign(campaign.id, { models: { [BrainSlotName.BrainRound]: suite.BlankModel } });
    assertBrainError(await roundPost(campaign.id), suite.Status.Conflict, messages.BrainModelMissing);
    context.store.updateCampaign(campaign.id, { models: { [BrainSlotName.BrainRound]: suite.DeadBrain } });
    const unserved = await roundPost(campaign.id);
    assert.equal(unserved.status, suite.Status.Conflict);
    assert.equal(unserved.json.error.startsWith(suite.Messages.UnservedBrainPrefix), true);
    context.store.updateCampaign(campaign.id, { models: { [BrainSlotName.BrainRound]: suite.OkBrain } });

    const lizeEvents = await runRoundEvents(context, campaign.id, { characterIds: [lize.id] });
    assert.equal(lizeEvents.at(suite.Last).event, BrainRoundEvent.Done);
    assertBrainError(
      await roundPost(campaign.id, { characterIds: [lize.id] }),
      suite.Status.Conflict,
      messages.proposalsWaiting(lize.name),
    );
    const acceptedAll = await requestBrainJson(
      context,
      suite.MethodPost,
      brainPath(campaign.id, suite.ProposalsSegment, suite.AcceptAllSegment),
      { proposalIds: (await listProposals(context, campaign.id)).map((proposal) => proposal.id) },
    );
    assert.equal(acceptedAll.status, suite.Status.Ok);

    addBrainTurns(context.store, context.world, suite.TurnCount);
    context.store.updateCampaign(campaign.id, { models: { [BrainSlotName.Scribe]: suite.BlankModel } });
    assertBrainError(
      await roundPost(campaign.id, { characterIds: [lize.id] }),
      suite.Status.Conflict,
      messages.ScribeModelMissing,
    );
    assertBrainError(await roundPost(campaign.id), suite.Status.Conflict, messages.ScribeModelMissing);
    context.store.updateCampaign(campaign.id, { models: { [BrainSlotName.Scribe]: suite.Models[BrainSlotName.Scribe] } });

    const opened = context.store.createBrainRound(campaign.id, {
      model: suite.OkBrain,
      toSeq: newestBrainSeq(context.store, campaign.id),
      characters: [{ characterId: lize.id, fromSeq: suite.None, draft: false }],
    });
    assertBrainError(
      await roundPost(campaign.id),
      suite.Status.Conflict,
      SqliteStore.Settings.BrainMessages.RoundRunning,
    );
    context.store.endBrainRound(opened.round.id, RoundState.Interrupted);
  });

  it(titles.Events, async () => {
    const context = await startBrainServer({ clientHandlers: buildBrainRoundAnswers() });
    const { campaign } = context.world;
    assertTwoCharacterRound(await runRoundEvents(context, campaign.id), context.world);
    const status = await readStatus(context, campaign.id);
    assert.equal(status.running, false);
    assert.equal(status.pending, suite.ProposalTotal);
    assert.equal(status.covered, suite.None);
    assert.equal(status.lastRound.state, RoundState.Done);
    assert.equal(status.lastRound.characters, suite.Unit + suite.Unit);
    assert.equal(status.lastRound.proposals, suite.ProposalTotal);
  });

  it(titles.TurnDuring, async () => {
    const gate = createGate();
    const mindStarted = createGate();
    const [gamelAnswer, lizeAnswer] = buildBrainRoundAnswers();
    const context = await startBrainServer({
      clientHandlers: [
        createHeldBrainAnswer(mindStarted, gate, gamelAnswer.text),
        ...buildBrainTurnHandlers(),
        lizeAnswer,
      ],
    });
    const { campaign } = context.world;
    const roundPending = postRound(context, campaign.id);
    await mindStarted.promise;

    const turnResponse = await postTurn(context, campaign.id);
    assert.equal(turnResponse.status, suite.Status.Ok);
    const turnEvents = await readAllSseEvents(turnResponse);
    assert.equal(turnEvents.at(suite.Last).event, suite.TurnDoneEvent);
    assert.equal(typeof turnEvents.at(suite.Last).data.assistantTurn.id, suite.TypeofString);
    assert.equal((await readStatus(context, campaign.id)).running, true);

    gate.open();
    const roundEvents = await readAllSseEvents(await roundPending);
    assert.equal(roundEvents.at(suite.Last).event, BrainRoundEvent.Done);
    assert.equal(roundEvents.at(suite.Last).data.state, RoundState.Done);
    assert.equal((await readStatus(context, campaign.id)).running, false);
  });

  it(titles.DeleteDuring, async () => {
    const gate = createGate();
    const mindStarted = createGate();
    const [gamelAnswer, lizeAnswer] = buildBrainRoundAnswers();
    const context = await startBrainServer({
      clientHandlers: [createHeldBrainAnswer(mindStarted, gate, gamelAnswer.text), lizeAnswer],
    });
    const { campaign } = context.world;
    const campaignPath = [suite.CampaignsPath, campaign.id].join(suite.PathSeparator);
    const roundPending = postRound(context, campaign.id);
    await mindStarted.promise;

    assertBrainError(
      await requestBrainJson(context, suite.MethodDelete, campaignPath),
      suite.Status.Conflict,
      `${suite.Messages.LlmActivePrefix}${campaign.id}${suite.Messages.LlmActiveSuffix}`,
    );
    assert.notEqual(context.store.getCampaign(campaign.id), null);

    gate.open();
    const roundEvents = await readAllSseEvents(await roundPending);
    assert.equal(roundEvents.at(suite.Last).event, BrainRoundEvent.Done);
    const deleted = await requestBrainJson(context, suite.MethodDelete, campaignPath);
    assert.equal(deleted.status, suite.Status.Ok);
    assert.deepEqual(deleted.json, { deleted: true });
    assert.equal(context.store.getCampaign(campaign.id), null);
  });

  it(titles.SecondRound, async () => {
    const gate = createGate();
    const mindStarted = createGate();
    const [gamelAnswer, lizeAnswer] = buildBrainRoundAnswers();
    const context = await startBrainServer({
      clientHandlers: [createHeldBrainAnswer(mindStarted, gate, gamelAnswer.text), lizeAnswer],
    });
    const { campaign } = context.world;
    const roundPending = postRound(context, campaign.id);
    await mindStarted.promise;

    assert.equal((await readStatus(context, campaign.id)).running, true);
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, brainPath(campaign.id, suite.RoundsSegment), {}),
      suite.Status.Conflict,
      SqliteStore.Settings.BrainMessages.RoundRunning,
    );

    gate.open();
    const roundEvents = await readAllSseEvents(await roundPending);
    assert.equal(roundEvents.at(suite.Last).event, BrainRoundEvent.Done);
  });

  it(titles.Closing, async () => {
    const mindStarted = createGate();
    /**
     * @param {{init: {signal: AbortSignal}}} call
     * @returns {Promise<never>}
     * @throws {Error}
     */
    const heldUntilAbort = async ({ init }) => {
      mindStarted.open();
      return await waitForAbortSignal(init.signal);
    };
    const context = await startBrainServer({ clientHandlers: [heldUntilAbort] });
    const { campaign } = context.world;
    const controller = new AbortController();
    const roundPending = fetch(`${context.started.url}${brainPath(campaign.id, suite.RoundsSegment)}`, {
      method: suite.MethodPost,
      headers: context.headers,
      body: JSON.stringify({}),
      signal: controller.signal,
    });
    await mindStarted.promise;
    controller.abort();
    await assert.rejects(async () => {
      const response = await roundPending;
      await response.text();
    });

    await waitUntil(() => context.store.getRunningBrainRound(campaign.id) === null);
    const status = await readStatus(context, campaign.id);
    assert.equal(status.running, false);
    assert.equal(context.store.getLastBrainRound(campaign.id).state, RoundState.Interrupted);
    assert.equal(status.lastRound.state, RoundState.Interrupted);
    const rows = readBrainRows(context, suite.RoundRows);
    assert.equal(rows.length, suite.Unit + suite.Unit);
    assert.deepEqual(rows.map((row) => row.state), [RoundCharacterState.Interrupted, RoundCharacterState.Interrupted]);
    assert.equal(status.pending, suite.None);
  });

  it(titles.Bucket, async () => {
    const context = await startBrainServer({
      clientHandlers: buildBrainRoundAnswers(),
      rateLimiter: new RateLimiter({ llmLimit: suite.Unit }),
    });
    const { campaign } = context.world;
    const roundEvents = await runRoundEvents(context, campaign.id);
    assert.equal(roundEvents.at(suite.Last).event, BrainRoundEvent.Done);

    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, brainPath(campaign.id, suite.RoundsSegment), {}),
      suite.Status.TooManyRequests,
      suite.Messages.RateLimit,
    );
    assert.equal((await readStatus(context, campaign.id)).pending, suite.ProposalTotal);
    assert.equal((await listProposals(context, campaign.id)).length, suite.ProposalTotal);
  });

  it(titles.Slots, async () => {
    const context = await startBrainServer({
      clientHandlers: [...buildBrainRoundAnswers(), ...buildBrainTurnHandlers()],
      catalogOptions: {
        modelIds: [suite.OkBrain, suite.DeadBrain, suite.DeadMain],
        answerProvider: answerBrainProvider,
      },
    });
    await context.fake.catalog.listModels();
    const { campaign } = context.world;
    context.store.updateSettings({ models: { [BrainSlotName.Main]: suite.DeadMain } });
    assert.equal(context.fake.catalog.modelStatus(suite.DeadMain), ModelAvailability.Unserved);
    const roundEvents = await runRoundEvents(context, campaign.id);
    assert.equal(roundEvents.at(suite.Last).event, BrainRoundEvent.Done);

    context.store.updateSettings({
      models: {
        [BrainSlotName.Main]: suite.Models[BrainSlotName.Main],
        [BrainSlotName.BrainRound]: suite.DeadBrain,
      },
    });
    assert.equal(context.fake.catalog.modelStatus(suite.DeadBrain), ModelAvailability.Unserved);
    const turnResponse = await postTurn(context, campaign.id);
    assert.equal(turnResponse.status, suite.Status.Ok);
    const turnEvents = await readAllSseEvents(turnResponse);
    assert.equal(turnEvents.at(suite.Last).event, suite.TurnDoneEvent);
  });

  it(titles.Restart, async () => {
    const context = await startBrainServer({
      prepare: (store) => {
        const world = seedBrainStore(store);
        const opened = store.createBrainRound(world.campaign.id, {
          model: suite.OkBrain,
          toSeq: newestBrainSeq(store, world.campaign.id),
          characters: [
            { characterId: world.gamel.id, fromSeq: suite.None, draft: false },
            { characterId: world.lize.id, fromSeq: suite.None, draft: false },
          ],
        });
        assert.equal(store.startBrainRoundCharacter(opened.rows[suite.First].id), true);
        assert.notEqual(store.getRunningBrainRound(world.campaign.id), null);
        return world;
      },
    });
    const { campaign } = context.world;
    assert.equal(context.store.getRunningBrainRound(campaign.id), null);
    assert.equal(context.store.getLastBrainRound(campaign.id).state, RoundState.Interrupted);
    const rows = readBrainRows(context, suite.RoundRows);
    assert.deepEqual(rows.map((row) => row.state), [RoundCharacterState.Interrupted, RoundCharacterState.Interrupted]);
    assert.deepEqual(
      rows.map((row) => row.message),
      [SqliteStore.Settings.BrainMessages.AppStopped, SqliteStore.Settings.BrainMessages.AppStopped],
    );
    assert.equal((await readStatus(context, campaign.id)).running, false);
  });

  it(titles.Clean, async () => {
    let sequenceBefore = null;
    let sequenceAfter = null;
    const context = await startBrainServer({
      prepare: (store) => {
        const world = seedBrainStore(store);
        const finished = store.createBrainRound(world.campaign.id, {
          model: suite.OkBrain,
          toSeq: newestBrainSeq(store, world.campaign.id),
          characters: [{ characterId: world.lize.id, fromSeq: suite.None, draft: false }],
        });
        store.startBrainRoundCharacter(finished.rows[suite.First].id);
        store.finishBrainRoundCharacter(finished.rows[suite.First].id, { ...suite.EmptyResult, proposals: [] });
        store.endBrainRound(finished.round.id, RoundState.Done);
        sequenceBefore = store.getLocalChangeSeq();
        return world;
      },
      afterCreate: (store) => {
        sequenceAfter = store.getLocalChangeSeq();
      },
    });
    assert.notEqual(sequenceBefore, null);
    assert.equal(sequenceAfter, sequenceBefore);
    assert.equal(context.store.getLocalChangeSeq(), sequenceBefore);
    assert.equal(context.store.getLastBrainRound(context.world.campaign.id).state, RoundState.Done);
  });

  it(titles.Client, async () => {
    const context = await startBrainServer({ clientHandlers: buildBrainRoundAnswers() });
    const { campaign, lize, gamel } = context.world;
    const { api, recorded } = createBrainApi(context);
    const received = [];
    await api.runBrainRound(campaign.id, {}, {
      onEvent: (item) => {
        received.push(item);
      },
    });
    assertTwoCharacterRound(received, context.world);
    assert.equal(recorded[suite.First].method, suite.MethodPost);
    assert.equal(recorded[suite.First].url.pathname, brainPath(campaign.id, suite.RoundsSegment));

    const proposals = (await api.listBrainProposals(campaign.id, { limit: suite.FullLimit })).items;
    const wantProposal = findProposal(proposals, gamel.id, suite.GamelAdds[suite.First].kind);
    const dropProposal = findProposal(proposals, lize.id, suite.LizeAdds[suite.First].kind);
    const accepted = await api.acceptBrainProposal(campaign.id, wantProposal.id, { text: suite.EditedText });
    assert.equal(accepted.entry.text, suite.EditedText);
    assert.equal(accepted.proposal.state, ProposalState.Accepted);
    assert.equal((await api.dropBrainProposal(campaign.id, dropProposal.id)).state, ProposalState.Dropped);
    /**
     * @param {string} characterId
     * @param {string} decidedId
     * @returns {Array<string>}
     */
    const pendingIdsOf = (characterId, decidedId) => proposals
      .filter((proposal) => proposal.characterId === characterId && proposal.id !== decidedId)
      .map((proposal) => proposal.id);
    const acceptedAll = await api.acceptAllBrainProposals(campaign.id, {
      proposalIds: pendingIdsOf(gamel.id, wantProposal.id),
    });
    assert.deepEqual(acceptedAll, { accepted: suite.GamelAdds.length - suite.Unit, skipped: suite.None });
    assert.deepEqual(await api.acceptAllBrainProposals(campaign.id, { proposalIds: pendingIdsOf(lize.id, dropProposal.id) }), {
      accepted: suite.LizeAdds.length - suite.Unit,
      skipped: suite.None,
    });
    await assert.rejects(
      api.acceptBrainProposal(campaign.id, wantProposal.id, {}),
      (error) => error.statusCode === suite.Status.Conflict
        && error.message === SqliteStore.Settings.BrainMessages.AlreadyDecided,
    );
    await assert.rejects(
      api.dropBrainProposal(campaign.id, suite.UnknownId),
      (error) => error.statusCode === suite.Status.NotFound && error.message === suite.Messages.NotFound,
    );
    assert.deepEqual(
      recorded.slice(suite.Unit + suite.Unit).map((call) => `${call.method}${call.url.pathname}`),
      [
        `${suite.MethodPost}${brainPath(campaign.id, suite.ProposalsSegment, wantProposal.id, suite.AcceptSegment)}`,
        `${suite.MethodPost}${brainPath(campaign.id, suite.ProposalsSegment, dropProposal.id, suite.DropSegment)}`,
        `${suite.MethodPost}${brainPath(campaign.id, suite.ProposalsSegment, suite.AcceptAllSegment)}`,
        `${suite.MethodPost}${brainPath(campaign.id, suite.ProposalsSegment, suite.AcceptAllSegment)}`,
        `${suite.MethodPost}${brainPath(campaign.id, suite.ProposalsSegment, wantProposal.id, suite.AcceptSegment)}`,
        `${suite.MethodPost}${brainPath(campaign.id, suite.ProposalsSegment, suite.UnknownId, suite.DropSegment)}`,
      ],
    );
  });

  it(titles.ListClient, async () => {
    const context = await startBrainServer({ clientHandlers: buildBrainRoundAnswers() });
    const { campaign, lize, gamel } = context.world;
    await runRoundEvents(context, campaign.id);
    context.store.createCardEntry(campaign.id, lize.id, { kind: EntryKind.Belief, text: suite.ReviewText });
    context.store.createCardEntry(campaign.id, gamel.id, { kind: EntryKind.Belief, text: suite.OtherReviewText });
    writeBrainRows(context, suite.MarkReview, campaign.id);
    storeBrainSummaries(context.store, context.world, suite.GamelAdds.length);
    const lists = [
      [suite.ApiMethods.Characters, [campaign.id]],
      [suite.ApiMethods.Summaries, [campaign.id, lize.id]],
      [suite.ApiMethods.Proposals, [campaign.id]],
      [suite.ApiMethods.Review, [campaign.id]],
    ];
    for (const [methodName, prefix] of lists) {
      const { api, recorded } = createBrainApi(context);
      const full = await api[methodName](...prefix, { limit: suite.FullLimit });
      const firstPage = await api[methodName](...prefix, { limit: suite.PageSize });
      assert.equal(firstPage.items.length, suite.PageSize);
      assert.deepEqual(firstPage.items, [full.items[suite.First]]);
      assert.equal(typeof firstPage.nextCursor, suite.TypeofString);
      const secondPage = await api[methodName](...prefix, { limit: suite.PageSize, after: firstPage.nextCursor });
      assert.deepEqual(secondPage.items, [full.items[suite.Unit]]);
      await api[methodName](...prefix);

      assert.equal(recorded[suite.Unit].url.searchParams.get(suite.LimitParam), String(suite.PageSize));
      assert.equal(recorded[suite.Unit].url.searchParams.has(suite.AfterParam), false);
      const secondUrl = recorded[suite.Unit + suite.Unit].url;
      assert.equal(secondUrl.searchParams.get(suite.LimitParam), String(suite.PageSize));
      assert.equal(secondUrl.searchParams.get(suite.AfterParam), firstPage.nextCursor);
      const defaultUrl = recorded.at(suite.Last).url;
      assert.equal(defaultUrl.searchParams.get(suite.LimitParam), String(suite.DefaultLimit));
      assert.equal(defaultUrl.searchParams.has(suite.AfterParam), false);
    }
  });

  it(titles.RoundIds, async () => {
    const context = await startBrainServer({ clientHandlers: [buildBrainRoundAnswers()[suite.Unit]] });
    const { campaign, lize } = context.world;
    const { api } = createBrainApi(context);
    const received = [];
    await api.runBrainRound(campaign.id, { characterIds: [lize.id] }, {
      onEvent: (item) => {
        received.push(item);
      },
    });
    assert.deepEqual(received.map((item) => item.event), [
      BrainRoundEvent.RoundStarted,
      BrainRoundEvent.CharacterStarted,
      BrainRoundEvent.CharacterDone,
      BrainRoundEvent.Done,
    ]);
    assert.deepEqual(received[suite.First].data.characters.map((item) => item.characterId), [lize.id]);
    assert.equal(received[suite.Unit].data.characterId, lize.id);
    assert.equal(received[suite.Unit + suite.Unit].data.characterId, lize.id);
    assert.deepEqual(
      readBrainRows(context, suite.RoundCharacterIdsQuery).map((row) => row.character_id),
      [lize.id],
    );
  });

  it(titles.EncodedIds, async () => {
    const context = await startBrainServer();
    const { api, recorded } = createBrainApi(context);
    await assert.rejects(api.getBrainStatus(suite.RawId));
    await assert.rejects(api.listBrainSummaries(suite.RawId, suite.RawId));
    assert.deepEqual(recorded.map((call) => call.url.pathname), [
      brainPath(suite.EncodedId),
      brainPath(suite.EncodedId, suite.CharactersSegment, suite.EncodedId, suite.SummariesSegment),
    ]);
  });

  it(titles.OwnedStore, async () => {
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const seedStore = new SqliteStore(env.config.dbPath);
    const world = seedBrainStore(seedStore);
    const opened = seedStore.createBrainRound(world.campaign.id, {
      model: suite.OkBrain,
      toSeq: newestBrainSeq(seedStore, world.campaign.id),
      characters: [
        { characterId: world.gamel.id, fromSeq: suite.None, draft: false },
        { characterId: world.lize.id, fromSeq: suite.None, draft: false },
      ],
    });
    assert.equal(seedStore.startBrainRoundCharacter(opened.rows[suite.First].id), true);
    const { client } = createScriptedOpenRouterClient([], { store: seedStore });
    seedStore.close();
    const server = await WorldsServer.create({
      config: env.config,
      client,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    cleanups.push(async () => {
      await server.stop();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const context = { env };
    assert.deepEqual(readBrainRows(context, suite.RoundsQuery).map((row) => row.state), [RoundState.Interrupted]);
    const rows = readBrainRows(context, suite.RoundRows);
    assert.deepEqual(rows.map((row) => row.state), [RoundCharacterState.Interrupted, RoundCharacterState.Interrupted]);
    assert.deepEqual(
      rows.map((row) => row.message),
      [SqliteStore.Settings.BrainMessages.AppStopped, SqliteStore.Settings.BrainMessages.AppStopped],
    );
  });

  it(titles.ReviewBucket, async () => {
    const context = await startBrainServer({
      clientHandlers: buildBrainRoundAnswers(),
      rateLimiter: new RateLimiter({ llmLimit: suite.Unit }),
    });
    const { campaign, gamel } = context.world;
    await runRoundEvents(context, campaign.id);
    assertBrainError(
      await requestBrainJson(context, suite.MethodPost, brainPath(campaign.id, suite.RoundsSegment), {}),
      suite.Status.TooManyRequests,
      suite.Messages.RateLimit,
    );
    const proposals = await listProposals(context, campaign.id);
    const [wantAdd, likeAdd] = suite.GamelAdds;
    const wantId = findProposal(proposals, gamel.id, wantAdd.kind).id;
    const likeId = findProposal(proposals, gamel.id, likeAdd.kind).id;
    const accepted = await requestBrainJson(
      context,
      suite.MethodPost,
      brainPath(campaign.id, suite.ProposalsSegment, wantId, suite.AcceptSegment),
    );
    assert.equal(accepted.status, suite.Status.Ok);
    const dropped = await requestBrainJson(
      context,
      suite.MethodPost,
      brainPath(campaign.id, suite.ProposalsSegment, likeId, suite.DropSegment),
    );
    assert.equal(dropped.status, suite.Status.Ok);
    const acceptedAll = await requestBrainJson(
      context,
      suite.MethodPost,
      brainPath(campaign.id, suite.ProposalsSegment, suite.AcceptAllSegment),
      { proposalIds: proposals.map((proposal) => proposal.id) },
    );
    assert.equal(acceptedAll.status, suite.Status.Ok);
  });

  it(titles.RouterService, () => {
    const complete = {
      plan: BrainRoundService.prototype.plan,
      run: BrainRoundService.prototype.run,
      status: BrainRoundService.prototype.status,
    };
    assert.doesNotThrow(() => new Router(buildRouterOptions(complete)));
    const expected = { name: suite.TypeErrorName, message: suite.BadServiceMessage };
    assert.throws(() => new Router(buildRouterOptions(null)), expected);
    assert.throws(() => new Router(buildRouterOptions({ plan: complete.plan, run: complete.run })), expected);
  });

  it(titles.EmptyIds, async () => {
    const context = await startBrainServer();
    const { campaign } = context.world;
    const cases = [
      [suite.MethodGet, [suite.CharactersSegment, suite.EmptyText, suite.SummariesSegment]],
      [suite.MethodPost, [suite.ProposalsSegment, suite.EmptyText, suite.AcceptSegment]],
      [suite.MethodPost, [suite.ProposalsSegment, suite.EmptyText, suite.DropSegment]],
    ];
    for (const [method, tail] of cases) {
      assertBrainError(
        await requestBrainJson(context, method, brainPath(campaign.id, ...tail)),
        suite.Status.NotFound,
        suite.Messages.NotFound,
      );
    }
  });
});

/**
 * @returns {{promise: Promise<void>, open: () => void}}
 */
function createGate() {
  let open = null;
  const promise = new Promise((resolve) => {
    open = resolve;
  });
  return { promise, open };
}

const SoloHttp = Object.freeze({
  MemoryDb: ':memory:',
  ApiKey: 'sk-solo-http-test-key',
  PathSeparator: '/',
  QueryPrefix: '?',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  EventStreamMime: 'text/event-stream',
  TypeofString: 'string',
  Methods: Object.freeze({
    Get: 'GET',
    Post: 'POST',
    Put: 'PUT',
    Patch: 'PATCH',
    Delete: 'DELETE',
  }),
  Status: Object.freeze({
    Ok: 200,
    Created: 201,
    BadRequest: 400,
    Forbidden: 403,
    NotFound: 404,
    MethodNotAllowed: 405,
    Conflict: 409,
  }),
  Segments: Object.freeze({
    Campaigns: '/api/campaigns',
    FromWizard: 'from-wizard',
    Turns: 'turns',
    Regenerate: 'regenerate',
    Last: 'last',
    Glossary: 'glossary',
    EncounterNpcs: 'encounter-npcs',
    Memory: 'memory',
    Update: 'update',
    Tell: 'tell',
    Muse: 'muse',
    Findings: 'findings',
    Resolve: 'resolve',
    Brain: 'brain',
    Characters: 'characters',
    Summaries: 'summaries',
    Proposals: 'proposals',
    Accept: 'accept',
    Drop: 'drop',
    AcceptAll: 'accept-all',
    Review: 'review',
    Rounds: 'rounds',
    WorldDefaults: 'world-defaults',
    ResetDefault: 'reset-default',
    Reset: 'reset',
    Replies: 'replies',
  }),
  Params: Object.freeze({
    Limit: 'limit',
    After: 'after',
    Query: 'q',
    Active: 'active',
  }),
  CampaignReset: Object.freeze({
    OpeningMessage: 'The toll bell rings.',
    UserText: 'I cross the bridge.',
    ReplyText: 'The planks groan.',
    MuseModel: 'openrouter/solo-muse',
    MuseReply: [
      '<option label="Look">*I look around.*</option>',
      '<option label="Ask">"Who goes there?"</option>',
    ].join('\n'),
    ExtraKeyBody: Object.freeze({ force: true }),
    FirstSeq: 1,
    Answer: Object.freeze({ removedTurnCount: 2, keptOpening: true, rewrittenRelationshipCharacters: [] }),
  }),
  WorldDefaults: Object.freeze({
    SetKey: 'modern_day',
    MoneyHeadingKey: 'money',
    MoneyText: 'Card or phone at a posted price; cash is rare.',
    EntryCount: 8,
    ExtraKeyBody: Object.freeze({ force: true }),
  }),
  Models: Object.freeze({
    director: 'openrouter/solo-dir',
    composer: 'openrouter/solo-comp',
    main: 'openrouter/solo-main',
    recurring: 'openrouter/solo-rec',
    scribe: 'openrouter/solo-scribe',
    brainRound: 'openrouter/solo-brain',
  }),
  DeadModelPrefix: 'dead/',
  DeadModels: Object.freeze({
    Director: 'dead/director',
    Composer: 'dead/composer',
    Main: 'dead/main',
    Recurring: 'dead/recurring',
    Scribe: 'dead/scribe',
    Override: 'dead/override',
  }),
  Messages: Object.freeze({
    NotAvailableForSolo: 'Not available for solo campaigns.',
    MethodNotAllowed: 'Method not allowed.',
    NotFound: 'Not found.',
    InvalidActive: 'active must be 1, 0, true, or false.',
    SceneIdsInvalid: 'New campaign sceneState cannot reference characters before creation.',
    ScenePinnedStyleInvalid: 'sceneState.pinnedStyle must be null or a valid SceneStyle.',
    SceneStyleInvalid: 'sceneState.style must be a valid SceneStyle.',
  }),
  Values: Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    PageSizeTwo: 2,
    DefaultLimit: 25,
    MaxListLimit: 50,
    TellPreviewPayload: Object.freeze({ action: 'preview', instruction: 'Test' }),
    BlankNpcPayload: Object.freeze({ name: '', species: '', appearance: '' }),
    DirectorFinishReason: 'stop',
    DirectorUsage: Object.freeze({ prompt_tokens: 40, completion_tokens: 20, cost: 0.0004 }),
    SoloTitle: 'Solo Crossing',
    EnsembleTitle: 'Ensemble Keep',
    Premise: 'A lone courier crosses a contested border.',
    StyleNotes: 'Crisp low fantasy.',
    ForcedRelationWary: 'Wary / guarded',
    ForcedRelationHostile: 'Hostile',
    LocationBridge: 'Salt Bridge',
    TimeMorning: 'Morning',
    PlayerSlug: 'frost',
    PlayerName: 'Frost',
    PlayerHair: 'Silver',
    CastSlug: 'elara',
    CastName: 'Elara',
    CastEyes: 'Amber',
    CastTrait: 'Watches the bridge toll.',
    NarratorText: 'Narrator',
    ReservedSlug: 'narrator',
    ReservedNameVariants: Object.freeze(['Narrator', '  NARRATOR  ']),
    InvalidSlug: 'Bad Slug!',
    BadStyleValue: 'invalid-style',
    BogusId: 'missing-id-999',
    ActiveTrueDigit: '1',
    ActiveFalseDigit: '0',
    ActiveTrueWord: 'true',
    ActiveFalseWord: 'false',
    ActiveInvalid: 'maybe',
    TurnInputHello: 'Frost steps onto the bridge.',
    TurnInputSecond: 'Frost raises a lantern.',
    DirectorSoloReply: [
      '<scene changed="no">Salt Bridge | day 1 | Morning | public</scene>',
      '<situation>Patrol watches the bridge.</situation>',
      '<input>player_tag</input>',
      '<npc_add handle="sentry-1" name="Bram" species="Human" gender="Male" age="30s" appearance="Grey cloak and halberd." role="Gate sentry" demeanor="Wary" status="Holding the lantern"/>',
      '<pacing>narrator_only</pacing>',
      '<narrator>Describe Bram lowering the halberd slightly.</narrator>',
      '<style>none</style>',
    ].join('\n'),
    DirectorSoloStayReply: [
      '<scene changed="no">Salt Bridge | day 1 | Morning | public</scene>',
      '<situation>Lantern light reveals the toll stone.</situation>',
      '<input>player_tag</input>',
      '<pacing>narrator_only</pacing>',
      '<narrator>Continue at the toll stone.</narrator>',
      '<style>none</style>',
    ].join('\n'),
    NarratorSoloProse: 'Bram lowers his halberd an inch and studies the courier seal.',
    NarratorRegenProse: 'Bram steps aside by the toll stone and gestures toward the lantern.',
    GlossaryEntries: Object.freeze([
      Object.freeze({
        term: 'Salt Bridge',
        aliases: Object.freeze(['The Crossing']),
        definition: 'Stone toll span over the grey river.',
        alwaysActive: true,
      }),
      Object.freeze({
        term: 'Courier Seal',
        aliases: Object.freeze(['Silver Stamp']),
        definition: 'Lead and silver pass issued by the guild.',
        alwaysActive: false,
      }),
      Object.freeze({
        term: 'Grey Watch',
        aliases: Object.freeze(['Bridge Guard']),
        definition: 'Border garrison patrolling the toll road.',
        alwaysActive: false,
      }),
    ]),
    GlossaryDuplicateUpper: 'SALT BRIDGE',
    GlossarySearchQuery: 'silver',
    GlossaryUpdatedDefinition: 'Guild-stamped silver pass.',
    NpcGrok: Object.freeze({
      handle: 'orc-1',
      name: 'Grok',
      species: 'Orc',
      gender: 'Male',
      age: 'Mid-30s',
      appearance: 'Scarred jaw and iron pauldron.',
      role: 'Mercenary',
      demeanor: 'Hostile',
      status: 'Blocking the bridge',
    }),
    NpcSentry: Object.freeze({
      handle: 'sentry-2',
      name: 'Tarin',
      species: 'Human',
      gender: 'Female',
      age: '20s',
      appearance: 'Wool cloak and brass whistle.',
      role: 'Toll clerk',
      demeanor: 'Alert',
      status: 'Checking manifests',
    }),
    NpcScout: Object.freeze({
      handle: 'scout-3',
      name: 'Vex',
      species: 'Elf',
      gender: 'Nonbinary',
      age: '40s',
      appearance: 'Ashwood bow and green hood.',
      role: 'Outrider',
      demeanor: 'Quiet',
      status: 'Perched on the ridge',
    }),
    NpcUpdatedStatus: 'Stepped aside with lantern raised',
    OpeningNpcs: Object.freeze([
      Object.freeze({
        handle: 'orc-1',
        name: 'Grok',
        species: 'Orc',
        gender: 'Male',
        age: '30s',
        appearance: 'Iron pauldron and notched axe.',
        role: 'Toll guard',
        demeanor: 'Wary',
        status: 'Standing at the gate',
      }),
    ]),
    OpeningTurns: Object.freeze([
      Object.freeze({
        role: TurnRole.Assistant,
        text: '@: Rain patters on the stones.\n@Grok: State your business, courier.',
      }),
      Object.freeze({
        role: TurnRole.User,
        text: '@Frost: I carry dispatches for the keep.\n@Wanderer: Keep your voice down.',
      }),
    ]),
    SseEventDone: 'done',
    SseEventError: 'error',
  }),
});

describe('Solo HTTP API, Wizard, Glossary, Encounter NPCs, and WorldsApi client', () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {{clientHandlers?: Array<unknown>, modelIds?: Array<string>, prepare?: ((store: SqliteStore) => object) | null}} [options]
   * @returns {Promise<{env: object, store: SqliteStore, fake: ReturnType<typeof createFakeModelCatalog>, server: WorldsServer, started: {url: string, port: number, csrfToken: string}, headers: Record<string, string>, prepared: any}>}
   * @throws {Error}
   */
  async function startSoloHttpServer({
    clientHandlers = [],
    modelIds = [],
    prepare = null,
  } = {}) {
    const env = createTempEnvironment({ envApiKey: SoloHttp.ApiKey });
    const store = new SqliteStore(SoloHttp.MemoryDb);
    store.updateSettings({
      models: { ...SoloHttp.Models },
      publicOdds: SoloHttp.Values.Zero,
      privateOdds: SoloHttp.Values.Zero,
      scribeInterval: SoloHttp.Values.Zero,
      pedantEnabled: false,
    });
    const prepared = prepare === null ? null : prepare(store);
    const { client } = createScriptedOpenRouterClient(clientHandlers, { store });
    const fake = createFakeModelCatalog({
      modelIds,
      /**
       * @param {string} modelId
       * @returns {Response | undefined}
       */
      answerProvider: (modelId) => {
        if (modelId.startsWith(SoloHttp.DeadModelPrefix)) {
          return new Response(
            JSON.stringify({ data: { endpoints: [] } }),
            { status: SoloHttp.Status.Ok, headers: { [SoloHttp.ContentTypeHeader]: SoloHttp.JsonMime } },
          );
        }
        return undefined;
      },
    });
    if (modelIds.length > SoloHttp.Values.Zero) {
      await fake.catalog.listModels();
    }
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      [SoloHttp.OriginHeader]: started.url,
      [SoloHttp.CsrfHeader]: started.csrfToken,
      [SoloHttp.ContentTypeHeader]: SoloHttp.JsonMime,
    };
    return { env, store, fake, server, started, headers, prepared };
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} method
   * @param {string} pathName
   * @param {unknown} [body]
   * @param {Record<string, string>} [customHeaders]
   * @returns {Promise<{status: number, json: any}>}
   * @throws {Error}
   */
  async function requestSoloJson(context, method, pathName, body = undefined, customHeaders = undefined) {
    const response = await fetch(`${context.started.url}${pathName}`, {
      method,
      headers: customHeaders ?? context.headers,
      body: typeof body === SoloHttp.TypeofString || body === undefined ? body : JSON.stringify(body),
    });
    const text = await response.text();
    const contentType = response.headers.get(SoloHttp.ContentTypeHeader);
    const json = contentType !== null && contentType.startsWith(SoloHttp.JsonMime) ? JSON.parse(text) : null;
    return { status: response.status, json };
  }

  /**
   * @param {string} campaignId
   * @param {...string} tail
   * @returns {string}
   */
  function campaignRoute(campaignId, ...tail) {
    return [SoloHttp.Segments.Campaigns, campaignId, ...tail].join(SoloHttp.PathSeparator);
  }

  /**
   * @param {{started: {url: string, csrfToken: string}}} context
   * @returns {{api: WorldsApi, recorded: Array<{url: URL, method: string}>}}
   */
  function createSoloApiClient(context) {
    const recorded = [];
    const api = new WorldsApi({
      baseUrl: context.started.url,
      csrfToken: context.started.csrfToken,
      /**
       * @param {string | URL | Request} requestUrl
       * @param {RequestInit} [requestInit]
       * @returns {Promise<Response>}
       * @throws {Error}
       */
      fetchImpl: async (requestUrl, requestInit) => {
        recorded.push({ url: new URL(String(requestUrl)), method: requestInit.method });
        return await globalThis.fetch(requestUrl, {
          ...requestInit,
          headers: { ...requestInit.headers, [SoloHttp.OriginHeader]: context.started.url },
        });
      },
    });
    return { api, recorded };
  }

  /**
   * @param {{started: {url: string}}} context
   * @returns {Record<string, string>}
   */
  function soloHeadersWithoutCsrf(context) {
    return {
      [SoloHttp.OriginHeader]: context.started.url,
      [SoloHttp.ContentTypeHeader]: SoloHttp.JsonMime,
    };
  }

  it('copy and reset routes', async () => {
    const context = await startSoloHttpServer();
    const { api } = createSoloApiClient(context);
    const campaign = context.store.createCampaign(
      { title: SoloHttp.Values.SoloTitle, worldDefault: SoloHttp.WorldDefaults.SetKey },
      { copyWorldDefaults: false },
    );
    const copyRoute = campaignRoute(campaign.id, SoloHttp.Segments.WorldDefaults);

    const copied = await requestSoloJson(context, SoloHttp.Methods.Post, copyRoute, {});
    assert.equal(copied.status, SoloHttp.Status.Ok);
    assert.equal(copied.json.copied, SoloHttp.WorldDefaults.EntryCount);
    assert.equal((await api.copyWorldDefaults(campaign.id)).copied, SoloHttp.Values.Zero);

    const entry = context.store.listAllGlossaryEntries(campaign.id)
      .find((candidate) => candidate.worldDefaultHeading === SoloHttp.WorldDefaults.MoneyHeadingKey);
    const resetRoute = campaignRoute(campaign.id, SoloHttp.Segments.Glossary, entry.id, SoloHttp.Segments.ResetDefault);
    const edit = { definition: SoloHttp.Values.GlossaryUpdatedDefinition };

    context.store.updateGlossaryEntry(campaign.id, entry.id, edit);
    const reset = await requestSoloJson(context, SoloHttp.Methods.Post, resetRoute, {});
    assert.equal(reset.status, SoloHttp.Status.Ok);
    assert.equal(reset.json.definition, SoloHttp.WorldDefaults.MoneyText);

    context.store.updateGlossaryEntry(campaign.id, entry.id, edit);
    const resetByClient = await api.resetWorldDefaultEntry(campaign.id, entry.id);
    assert.equal(resetByClient.definition, SoloHttp.WorldDefaults.MoneyText);

    const unknownCopy = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(SoloHttp.Values.BogusId, SoloHttp.Segments.WorldDefaults),
      {},
    );
    assert.equal(unknownCopy.status, SoloHttp.Status.NotFound);
    const unknownReset = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(campaign.id, SoloHttp.Segments.Glossary, SoloHttp.Values.BogusId, SoloHttp.Segments.ResetDefault),
      {},
    );
    assert.equal(unknownReset.status, SoloHttp.Status.NotFound);

    for (const route of [copyRoute, resetRoute]) {
      const extraKey = await requestSoloJson(context, SoloHttp.Methods.Post, route, SoloHttp.WorldDefaults.ExtraKeyBody);
      assert.equal(extraKey.status, SoloHttp.Status.BadRequest);
      const wrongMethod = await requestSoloJson(context, SoloHttp.Methods.Get, route);
      assert.equal(wrongMethod.status, SoloHttp.Status.MethodNotAllowed);
      const noCsrf = await requestSoloJson(context, SoloHttp.Methods.Post, route, {}, soloHeadersWithoutCsrf(context));
      assert.equal(noCsrf.status, SoloHttp.Status.Forbidden);
    }
  });

  /**
   * @param {SqliteStore} store
   * @returns {{campaign: object, player: object}}
   * @throws {Error}
   */
  function seedPlayedCampaign(store) {
    const reset = SoloHttp.CampaignReset;
    const { campaign, characters } = store.createCampaignFromWizard({
      campaignType: CampaignType.Solo,
      title: SoloHttp.Values.SoloTitle,
      player: { slug: SoloHttp.Values.PlayerSlug, name: SoloHttp.Values.PlayerName },
      openingMessage: reset.OpeningMessage,
    });
    const player = characters[SoloHttp.Values.Zero];
    const witnessIds = [player.id];
    store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: { mode: TurnMode.Normal, rawText: reset.UserText, witnessIds },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: player.id,
        speakerName: player.name,
        text: reset.UserText,
      },
      assistantTurn: { mode: TurnMode.Normal, rawText: reset.ReplyText, witnessIds },
      assistantBeats: [{
        speakerType: SpeakerType.Narrator,
        characterId: null,
        speakerName: SpeakerType.label(SpeakerType.Narrator),
        text: reset.ReplyText,
      }],
      nextSceneState: { ...store.getCampaign(campaign.id).sceneState },
    });
    return { campaign, player };
  }

  it('POST reset answers the result', async () => {
    const context = await startSoloHttpServer();
    const { api } = createSoloApiClient(context);
    const { campaign } = seedPlayedCampaign(context.store);

    const response = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(campaign.id, SoloHttp.Segments.Reset),
      {},
    );

    assert.equal(response.status, SoloHttp.Status.Ok);
    assert.deepEqual(response.json, SoloHttp.CampaignReset.Answer);
    assert.equal((await api.resetCampaign(campaign.id)).removedTurnCount, SoloHttp.Values.Zero);
  });

  it('reset statuses', async () => {
    const reset = SoloHttp.CampaignReset;
    const turnGate = createGate();
    const turnStarted = createGate();
    const museGate = createGate();
    const museStarted = createGate();
    const context = await startSoloHttpServer({
      clientHandlers: [
        createHeldBrainAnswer(turnStarted, turnGate, SoloHttp.Values.DirectorSoloStayReply),
        { type: STREAM_HANDLER_TYPE, text: SoloHttp.Values.NarratorSoloProse },
        createHeldBrainAnswer(museStarted, museGate, reset.MuseReply),
      ],
      /**
       * @param {SqliteStore} store
       * @returns {object}
       */
      prepare: (store) => store.updateSettings({ models: { ...SoloHttp.Models, muse: reset.MuseModel } }),
    });
    const { store } = context;
    const { campaign, player } = seedPlayedCampaign(store);
    const route = campaignRoute(campaign.id, SoloHttp.Segments.Reset);

    /**
     * @param {number} status
     * @param {{method?: string, pathName?: string, body?: object, headers?: Record<string, string>, message?: string | null}} [options]
     * @returns {Promise<void>}
     * @throws {Error}
     */
    const assertRefused = async (
      status,
      { method = SoloHttp.Methods.Post, pathName = route, body = {}, headers = context.headers, message = null } = {},
    ) => {
      const turnsBefore = store.listTurns(campaign.id).items;
      const sentBody = method === SoloHttp.Methods.Get ? undefined : body;
      const response = await requestSoloJson(context, method, pathName, sentBody, headers);
      assert.equal(response.status, status);
      if (message !== null) {
        assert.equal(response.json.error, message);
      }
      assert.deepEqual(store.listTurns(campaign.id).items, turnsBefore);
    };
    /**
     * @returns {{id: string}}
     * @throws {Error}
     */
    const startRound = () => store.createBrainRound(campaign.id, {
      model: SoloHttp.Models.brainRound,
      toSeq: reset.FirstSeq,
      characters: [{ characterId: player.id, fromSeq: reset.FirstSeq, draft: false }],
    }).round;
    const brainRefusal = { message: TurnEngine.Settings.ResetBrainRunningMessage };

    await assertRefused(SoloHttp.Status.NotFound, {
      pathName: campaignRoute(SoloHttp.Values.BogusId, SoloHttp.Segments.Reset),
    });
    await assertRefused(SoloHttp.Status.MethodNotAllowed, { method: SoloHttp.Methods.Get });
    await assertRefused(SoloHttp.Status.BadRequest, { body: reset.ExtraKeyBody });
    await assertRefused(SoloHttp.Status.Forbidden, { headers: soloHeadersWithoutCsrf(context) });

    const firstRound = startRound();
    await assertRefused(SoloHttp.Status.Conflict, brainRefusal);
    store.endBrainRound(firstRound.id, RoundState.Done);

    const turnResponse = await fetch(
      `${context.started.url}${campaignRoute(campaign.id, SoloHttp.Segments.Turns)}`,
      {
        method: SoloHttp.Methods.Post,
        headers: context.headers,
        body: JSON.stringify({ text: SoloHttp.Values.TurnInputHello }),
      },
    );
    await turnStarted.promise;
    await assertRefused(SoloHttp.Status.Conflict);
    turnGate.open();
    await readAllSseEvents(turnResponse);

    const musePending = requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(campaign.id, SoloHttp.Segments.Muse, SoloHttp.Segments.Replies),
      {},
    );
    await museStarted.promise;
    await assertRefused(SoloHttp.Status.Conflict, {
      message: `${BRAIN_ROUTES.Messages.LlmActivePrefix}${campaign.id}${BRAIN_ROUTES.Messages.LlmActiveSuffix}`,
    });
    startRound();
    await assertRefused(SoloHttp.Status.Conflict, brainRefusal);
    museGate.open();
    assert.equal((await musePending).status, SoloHttp.Status.Ok);
  });

  it('requires CSRF on all new mutating routes and rejects campaignType mutation', async () => {
    const context = await startSoloHttpServer();
    const soloCampaign = context.store.createCampaign({
      title: SoloHttp.Values.SoloTitle,
      campaignType: CampaignType.Solo,
    });
    const ensembleCampaign = context.store.createCampaign({
      title: SoloHttp.Values.EnsembleTitle,
      campaignType: CampaignType.Ensemble,
    });
    const glossaryItem = context.store.createGlossaryEntry(
      soloCampaign.id,
      SoloHttp.Values.GlossaryEntries[SoloHttp.Values.Zero],
    );
    const npcItem = context.store.createEncounterNpc(soloCampaign.id, SoloHttp.Values.NpcGrok);
    const headersWithoutCsrf = soloHeadersWithoutCsrf(context);

    const csrfChecks = [
      [SoloHttp.Methods.Post, campaignRoute(SoloHttp.Segments.FromWizard), { title: SoloHttp.Values.SoloTitle }],
      [SoloHttp.Methods.Post, campaignRoute(soloCampaign.id, SoloHttp.Segments.Glossary), SoloHttp.Values.GlossaryEntries[SoloHttp.Values.One]],
      [SoloHttp.Methods.Patch, campaignRoute(soloCampaign.id, SoloHttp.Segments.Glossary, glossaryItem.id), { definition: SoloHttp.Values.GlossaryUpdatedDefinition }],
      [SoloHttp.Methods.Delete, campaignRoute(soloCampaign.id, SoloHttp.Segments.Glossary, glossaryItem.id), undefined],
      [SoloHttp.Methods.Post, campaignRoute(soloCampaign.id, SoloHttp.Segments.EncounterNpcs), SoloHttp.Values.NpcSentry],
      [SoloHttp.Methods.Patch, campaignRoute(soloCampaign.id, SoloHttp.Segments.EncounterNpcs, npcItem.id), { status: SoloHttp.Values.NpcUpdatedStatus }],
      [SoloHttp.Methods.Delete, campaignRoute(soloCampaign.id, SoloHttp.Segments.EncounterNpcs, npcItem.id), undefined],
    ];
    for (const [method, pathName, body] of csrfChecks) {
      const result = await requestSoloJson(context, method, pathName, body, headersWithoutCsrf);
      assert.equal(result.status, SoloHttp.Status.Forbidden);
    }

    const changeTypeRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Patch,
      campaignRoute(soloCampaign.id),
      { campaignType: CampaignType.Ensemble },
    );
    assert.equal(changeTypeRes.status, SoloHttp.Status.BadRequest);
    assert.equal(changeTypeRes.json.error, SqliteStore.Settings.SoloMessages.CampaignTypeImmutable);

    const patchSoloRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Patch,
      campaignRoute(soloCampaign.id),
      { encounterConfig: { forcedRelation: SoloHttp.Values.ForcedRelationWary } },
    );
    assert.equal(patchSoloRes.status, SoloHttp.Status.Ok);
    assert.equal(patchSoloRes.json.encounterConfig.forcedRelation, SoloHttp.Values.ForcedRelationWary);

    const patchEnsembleRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Patch,
      campaignRoute(ensembleCampaign.id),
      { encounterConfig: { forcedRelation: SoloHttp.Values.ForcedRelationHostile } },
    );
    assert.equal(patchEnsembleRes.status, SoloHttp.Status.Ok);
    assert.equal(patchEnsembleRes.json.encounterConfig.forcedRelation, SoloHttp.Values.ForcedRelationHostile);
  });

  it('enforces strict campaign-type boundary guards across memory, findings, brain, and encounter-npcs', async () => {
    const context = await startSoloHttpServer();
    const solo = context.store.createCampaign({
      title: SoloHttp.Values.SoloTitle,
      campaignType: CampaignType.Solo,
    });
    const ensemble = context.store.createCampaign({
      title: SoloHttp.Values.EnsembleTitle,
      campaignType: CampaignType.Ensemble,
    });

    const soloBlockedRoutes = [
      [SoloHttp.Methods.Get, campaignRoute(solo.id, SoloHttp.Segments.Memory), undefined],
      [SoloHttp.Methods.Post, campaignRoute(solo.id, SoloHttp.Segments.Memory, SoloHttp.Segments.Update), {}],
      [SoloHttp.Methods.Post, campaignRoute(solo.id, SoloHttp.Segments.Memory, SoloHttp.Segments.Tell), SoloHttp.Values.TellPreviewPayload],
      [SoloHttp.Methods.Get, campaignRoute(solo.id, SoloHttp.Segments.Findings), undefined],
      [SoloHttp.Methods.Post, campaignRoute(solo.id, SoloHttp.Segments.Findings, SoloHttp.Values.BogusId, SoloHttp.Segments.Resolve), { action: FindingStatus.Dismissed }],
      [SoloHttp.Methods.Get, campaignRoute(solo.id, SoloHttp.Segments.Brain), undefined],
      [SoloHttp.Methods.Get, campaignRoute(solo.id, SoloHttp.Segments.Brain, SoloHttp.Segments.Characters), undefined],
      [SoloHttp.Methods.Get, campaignRoute(solo.id, SoloHttp.Segments.Brain, SoloHttp.Segments.Characters, SoloHttp.Values.BogusId, SoloHttp.Segments.Summaries), undefined],
      [SoloHttp.Methods.Get, campaignRoute(solo.id, SoloHttp.Segments.Brain, SoloHttp.Segments.Proposals), undefined],
      [SoloHttp.Methods.Post, campaignRoute(solo.id, SoloHttp.Segments.Brain, SoloHttp.Segments.Proposals, SoloHttp.Segments.AcceptAll), {}],
      [SoloHttp.Methods.Post, campaignRoute(solo.id, SoloHttp.Segments.Brain, SoloHttp.Segments.Proposals, SoloHttp.Values.BogusId, SoloHttp.Segments.Accept), {}],
      [SoloHttp.Methods.Post, campaignRoute(solo.id, SoloHttp.Segments.Brain, SoloHttp.Segments.Proposals, SoloHttp.Values.BogusId, SoloHttp.Segments.Drop), {}],
      [SoloHttp.Methods.Get, campaignRoute(solo.id, SoloHttp.Segments.Brain, SoloHttp.Segments.Review), undefined],
      [SoloHttp.Methods.Post, campaignRoute(solo.id, SoloHttp.Segments.Brain, SoloHttp.Segments.Rounds), {}],
    ];
    for (const [method, pathName, body] of soloBlockedRoutes) {
      const res = await requestSoloJson(context, method, pathName, body);
      assert.equal(res.status, SoloHttp.Status.BadRequest, `${method} ${pathName}`);
      assert.equal(res.json.error, SoloHttp.Messages.NotAvailableForSolo);
    }

    const soloMuseRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(solo.id, SoloHttp.Segments.Memory, SoloHttp.Segments.Muse),
      {},
    );
    assert.equal(soloMuseRes.status, SoloHttp.Status.Ok);
    assert.equal(soloMuseRes.json.suggestion, null);

    assert.equal((await requestSoloJson(context, SoloHttp.Methods.Get, campaignRoute(ensemble.id, SoloHttp.Segments.Memory))).status, SoloHttp.Status.Ok);
    assert.equal((await requestSoloJson(context, SoloHttp.Methods.Get, campaignRoute(ensemble.id, SoloHttp.Segments.Findings))).status, SoloHttp.Status.Ok);
    assert.equal((await requestSoloJson(context, SoloHttp.Methods.Get, campaignRoute(ensemble.id, SoloHttp.Segments.Brain))).status, SoloHttp.Status.Ok);
    assert.equal((await requestSoloJson(context, SoloHttp.Methods.Get, campaignRoute(ensemble.id, SoloHttp.Segments.EncounterNpcs))).status, SoloHttp.Status.Ok);

    assert.equal(
      (await requestSoloJson(context, SoloHttp.Methods.Get, campaignRoute(SoloHttp.Values.BogusId, SoloHttp.Segments.EncounterNpcs))).status,
      SoloHttp.Status.NotFound,
    );
    assert.equal(
      (await requestSoloJson(context, SoloHttp.Methods.Get, campaignRoute(SoloHttp.Values.BogusId, SoloHttp.Segments.Brain))).status,
      SoloHttp.Status.NotFound,
    );
    assert.equal(
      (await requestSoloJson(context, SoloHttp.Methods.Put, campaignRoute(solo.id, SoloHttp.Segments.EncounterNpcs), {})).status,
      SoloHttp.Status.MethodNotAllowed,
    );
  });

  it('handles POST /api/campaigns/from-wizard for solo and ensemble and rolls back invalid payloads', async () => {
    const context = await startSoloHttpServer();

    for (const badMethod of [SoloHttp.Methods.Get, SoloHttp.Methods.Patch, SoloHttp.Methods.Delete]) {
      const methodRes = await requestSoloJson(
        context,
        badMethod,
        campaignRoute(SoloHttp.Segments.FromWizard),
      );
      assert.equal(methodRes.status, SoloHttp.Status.MethodNotAllowed);
      assert.equal(methodRes.json.error, SoloHttp.Messages.MethodNotAllowed);
    }

    const soloWizardRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(SoloHttp.Segments.FromWizard),
      {
        campaignType: CampaignType.Solo,
        title: SoloHttp.Values.SoloTitle,
        premise: SoloHttp.Values.Premise,
        styleNotes: SoloHttp.Values.StyleNotes,
        encounterConfig: { forcedRelation: SoloHttp.Values.ForcedRelationWary },
        sceneState: {
          sceneNumber: SoloHttp.Values.One,
          day: SoloHttp.Values.One,
          timeLabel: SoloHttp.Values.TimeMorning,
          location: SoloHttp.Values.LocationBridge,
          sceneType: SceneType.Public,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
          style: SceneStyle.None,
          pinnedStyle: null,
        },
        player: {
          slug: SoloHttp.Values.PlayerSlug,
          name: SoloHttp.Values.PlayerName,
          card: { hair: SoloHttp.Values.PlayerHair },
        },
        glossary: [SoloHttp.Values.GlossaryEntries[SoloHttp.Values.Zero]],
        openingEncounterNpcs: SoloHttp.Values.OpeningNpcs,
        openingTurns: SoloHttp.Values.OpeningTurns,
      },
    );
    assert.equal(soloWizardRes.status, SoloHttp.Status.Created);
    assert.equal(soloWizardRes.json.campaign.campaignType, CampaignType.Solo);
    assert.equal(soloWizardRes.json.campaign.scribeInterval, SoloHttp.Values.Zero);
    assert.equal(soloWizardRes.json.encounterNpcCount, SoloHttp.Values.One);
    assert.equal(soloWizardRes.json.openingTurnCount, SoloHttp.Values.Two);
    assert.equal(soloWizardRes.json.hasOpeningTurn, true);

    const soloPlayer = soloWizardRes.json.characters[SoloHttp.Values.Zero];
    assert.equal(soloPlayer.isPlayer, true);
    assert.deepEqual(soloWizardRes.json.campaign.sceneState.presentIds, [soloPlayer.id]);

    const turnsRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Get,
      campaignRoute(soloWizardRes.json.campaign.id, SoloHttp.Segments.Turns),
    );
    assert.equal(turnsRes.status, SoloHttp.Status.Ok);
    assert.equal(turnsRes.json.total, SoloHttp.Values.Two);
    const orderedTurns = [...turnsRes.json.items].sort((left, right) => left.seq - right.seq);
    assert.equal(orderedTurns[SoloHttp.Values.Zero].role, TurnRole.Assistant);
    assert.equal(orderedTurns[SoloHttp.Values.Zero].beats[SoloHttp.Values.Zero].speakerType, SpeakerType.Narrator);
    assert.deepEqual(orderedTurns[SoloHttp.Values.Zero].beats[SoloHttp.Values.Zero].witnessIds, [soloPlayer.id]);
    assert.equal(orderedTurns[SoloHttp.Values.One].role, TurnRole.User);
    assert.equal(orderedTurns[SoloHttp.Values.One].beats[SoloHttp.Values.Zero].characterId, soloPlayer.id);
    assert.equal(orderedTurns[SoloHttp.Values.One].beats[SoloHttp.Values.One].characterId, null);

    const ensembleWizardRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(SoloHttp.Segments.FromWizard),
      {
        campaignType: CampaignType.Ensemble,
        title: SoloHttp.Values.EnsembleTitle,
        player: {
          slug: SoloHttp.Values.PlayerSlug,
          name: SoloHttp.Values.PlayerName,
        },
        cast: [
          {
            slug: SoloHttp.Values.CastSlug,
            name: SoloHttp.Values.CastName,
            card: { eyes: SoloHttp.Values.CastEyes },
            lorebookEntries: [{ kind: EntryKind.Trait, text: SoloHttp.Values.CastTrait }],
          },
        ],
      },
    );
    assert.equal(ensembleWizardRes.status, SoloHttp.Status.Created);
    assert.equal(ensembleWizardRes.json.campaign.campaignType, CampaignType.Ensemble);
    assert.equal(ensembleWizardRes.json.characters.length, SoloHttp.Values.Two);
    for (const syncedCharacter of ensembleWizardRes.json.characters) {
      assert.equal(typeof syncedCharacter.scribeSubjectId, SoloHttp.TypeofString);
      assert.ok(syncedCharacter.scribeSubjectId.length > SoloHttp.Values.Zero);
    }
    const ensembleBook = context.store.getScribeBook(ensembleWizardRes.json.campaign.id);
    assert.notEqual(ensembleBook, null);
    assert.ok(JSON.parse(ensembleBook.bookJson).entries.length > SoloHttp.Values.Zero);

    const baselineTotal = context.store.listCampaigns({ limit: SoloHttp.Values.MaxListLimit }).total;
    const tooLongName = SoloHttp.Values.PlayerName.repeat(ScribeAnswer.Settings.MaxLabel);
    const invalidPayloads = [
      {
        title: SoloHttp.Values.EnsembleTitle,
        player: { slug: SoloHttp.Values.InvalidSlug, name: SoloHttp.Values.PlayerName },
      },
      {
        title: SoloHttp.Values.EnsembleTitle,
        player: { slug: SoloHttp.Values.ReservedSlug, name: SoloHttp.Values.PlayerName },
      },
      {
        title: SoloHttp.Values.EnsembleTitle,
        player: { slug: SoloHttp.Values.PlayerSlug, name: SoloHttp.Values.ReservedNameVariants[SoloHttp.Values.One] },
      },
      {
        title: SoloHttp.Values.EnsembleTitle,
        player: { slug: SoloHttp.Values.PlayerSlug, name: tooLongName },
      },
      {
        title: SoloHttp.Values.EnsembleTitle,
        player: { slug: SoloHttp.Values.PlayerSlug, name: SoloHttp.Values.PlayerName, card: { filedFactIds: { hair: SoloHttp.Values.BogusId } } },
      },
      {
        title: SoloHttp.Values.EnsembleTitle,
        cast: [{ slug: SoloHttp.Values.CastSlug, name: SoloHttp.Values.CastName, lorebookEntries: [{ kind: SoloHttp.Values.BadStyleValue, text: SoloHttp.Values.CastTrait }] }],
      },
      {
        campaignType: CampaignType.Solo,
        title: SoloHttp.Values.SoloTitle,
        openingMessage: SoloHttp.Values.TurnInputHello,
        openingTurns: SoloHttp.Values.OpeningTurns,
      },
      {
        campaignType: CampaignType.Solo,
        title: SoloHttp.Values.SoloTitle,
        sceneState: { presentIds: [SoloHttp.Values.BogusId] },
      },
      {
        campaignType: CampaignType.Solo,
        title: SoloHttp.Values.SoloTitle,
        sceneState: { pinnedStyle: SoloHttp.Values.BadStyleValue },
      },
    ];
    for (const badPayload of invalidPayloads) {
      const badRes = await requestSoloJson(
        context,
        SoloHttp.Methods.Post,
        campaignRoute(SoloHttp.Segments.FromWizard),
        badPayload,
      );
      assert.equal(badRes.status, SoloHttp.Status.BadRequest);
      assert.equal(context.store.listCampaigns({ limit: SoloHttp.Values.MaxListLimit }).total, baselineTotal);
    }
  });

  it('supports glossary pagination, search, duplicate guard, cross-campaign 404, and WorldsApi methods', async () => {
    const context = await startSoloHttpServer();
    const { api, recorded } = createSoloApiClient(context);
    const primary = context.store.createCampaign({
      title: SoloHttp.Values.SoloTitle,
      campaignType: CampaignType.Solo,
    });
    const secondary = context.store.createCampaign({
      title: SoloHttp.Values.EnsembleTitle,
      campaignType: CampaignType.Ensemble,
    });

    const createdEntries = [];
    for (const entry of SoloHttp.Values.GlossaryEntries) {
      createdEntries.push(await api.createGlossaryEntry(primary.id, entry));
    }

    const dupRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(primary.id, SoloHttp.Segments.Glossary),
      {
        term: SoloHttp.Values.GlossaryDuplicateUpper,
        definition: SoloHttp.Values.GlossaryUpdatedDefinition,
      },
    );
    assert.equal(dupRes.status, SoloHttp.Status.BadRequest);

    const pageOne = await api.listGlossary(primary.id, { limit: SoloHttp.Values.PageSizeTwo });
    assert.equal(pageOne.total, SoloHttp.Values.Three);
    assert.equal(pageOne.items.length, SoloHttp.Values.PageSizeTwo);
    assert.notEqual(pageOne.nextCursor, null);

    const pageTwo = await api.listGlossary(primary.id, {
      limit: SoloHttp.Values.PageSizeTwo,
      after: pageOne.nextCursor,
    });
    assert.equal(pageTwo.items.length, SoloHttp.Values.One);
    assert.equal(pageTwo.nextCursor, null);

    const searched = await api.listGlossary(primary.id, { query: SoloHttp.Values.GlossarySearchQuery });
    assert.equal(searched.total, SoloHttp.Values.One);
    assert.equal(searched.items[SoloHttp.Values.Zero].id, createdEntries[SoloHttp.Values.One].id);

    const updated = await api.updateGlossaryEntry(
      primary.id,
      createdEntries[SoloHttp.Values.One].id,
      { definition: SoloHttp.Values.GlossaryUpdatedDefinition },
    );
    assert.equal(updated.definition, SoloHttp.Values.GlossaryUpdatedDefinition);

    const crossPatchRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Patch,
      campaignRoute(secondary.id, SoloHttp.Segments.Glossary, createdEntries[SoloHttp.Values.Zero].id),
      { definition: SoloHttp.Values.GlossaryUpdatedDefinition },
    );
    assert.equal(crossPatchRes.status, SoloHttp.Status.NotFound);

    const crossDeleteRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Delete,
      campaignRoute(secondary.id, SoloHttp.Segments.Glossary, createdEntries[SoloHttp.Values.Zero].id),
    );
    assert.equal(crossDeleteRes.status, SoloHttp.Status.NotFound);

    const deleted = await api.deleteGlossaryEntry(primary.id, createdEntries[SoloHttp.Values.Two].id);
    assert.deepEqual(deleted, { deleted: true, id: createdEntries[SoloHttp.Values.Two].id });

    const searchCall = recorded.find((call) => call.url.searchParams.has(WorldsApi.Glossary.QueryParam));
    assert.notEqual(searchCall, undefined);
    assert.equal(searchCall.url.searchParams.get(WorldsApi.Glossary.QueryParam), SoloHttp.Values.GlossarySearchQuery);
    assert.equal(
      (await requestSoloJson(context, SoloHttp.Methods.Put, campaignRoute(primary.id, SoloHttp.Segments.Glossary), {})).status,
      SoloHttp.Status.MethodNotAllowed,
    );
  });

  it('supports encounter-npc CRUD, active filtering, pagination, in-flight 409, and DELETE /turns/last restoration', async () => {
    const turnStarted = createGate();
    const releaseTurn = createGate();
    const context = await startSoloHttpServer({
      clientHandlers: [
        async () => {
          turnStarted.open();
          await releaseTurn.promise;
          return new Response(
            JSON.stringify({
              choices: [{ message: { content: SoloHttp.Values.DirectorSoloReply }, finish_reason: SoloHttp.Values.DirectorFinishReason }],
              usage: SoloHttp.Values.DirectorUsage,
            }),
            { status: SoloHttp.Status.Ok, headers: { [SoloHttp.ContentTypeHeader]: SoloHttp.JsonMime } },
          );
        },
        {
          type: STREAM_HANDLER_TYPE,
          text: buildNarratorTaggedText(SoloHttp.Values.NarratorSoloProse),
        },
      ],
    });
    const { api, recorded } = createSoloApiClient(context);
    const wizardCreated = await api.createCampaignFromWizard({
      campaignType: CampaignType.Solo,
      title: SoloHttp.Values.SoloTitle,
      player: { slug: SoloHttp.Values.PlayerSlug, name: SoloHttp.Values.PlayerName },
    });
    const soloId = wizardCreated.campaign.id;
    const otherSolo = context.store.createCampaign({
      title: SoloHttp.Values.EnsembleTitle,
      campaignType: CampaignType.Solo,
    });

    const npcOne = await api.createEncounterNpc(soloId, SoloHttp.Values.NpcGrok);
    const npcTwo = await api.createEncounterNpc(soloId, SoloHttp.Values.NpcSentry);
    const npcThree = await api.createEncounterNpc(soloId, SoloHttp.Values.NpcScout);
    const deactivated = await api.updateEncounterNpc(soloId, npcTwo.id, { active: false });
    assert.equal(deactivated.active, false);

    const activeList = await api.listEncounterNpcs(soloId, { active: true });
    assert.equal(activeList.total, SoloHttp.Values.Two);
    const inactiveList = await api.listEncounterNpcs(soloId, { active: false });
    assert.equal(inactiveList.total, SoloHttp.Values.One);
    assert.equal(inactiveList.items[SoloHttp.Values.Zero].id, npcTwo.id);

    const activeCall = recorded.find((call) => call.url.searchParams.get(WorldsApi.EncounterNpcs.ActiveParam) === SoloHttp.Values.ActiveTrueDigit);
    const inactiveCall = recorded.find((call) => call.url.searchParams.get(WorldsApi.EncounterNpcs.ActiveParam) === SoloHttp.Values.ActiveFalseDigit);
    assert.notEqual(activeCall, undefined);
    assert.notEqual(inactiveCall, undefined);

    const badActiveRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Get,
      `${campaignRoute(soloId, SoloHttp.Segments.EncounterNpcs)}${SoloHttp.QueryPrefix}${SoloHttp.Params.Active}=${SoloHttp.Values.ActiveInvalid}`,
    );
    assert.equal(badActiveRes.status, SoloHttp.Status.BadRequest);
    assert.equal(badActiveRes.json.error, SoloHttp.Messages.InvalidActive);

    const pageOne = await api.listEncounterNpcs(soloId, { limit: SoloHttp.Values.PageSizeTwo });
    assert.equal(pageOne.total, SoloHttp.Values.Three);
    assert.equal(pageOne.items.length, SoloHttp.Values.PageSizeTwo);
    const pageTwo = await api.listEncounterNpcs(soloId, {
      limit: SoloHttp.Values.PageSizeTwo,
      after: pageOne.nextCursor,
    });
    assert.equal(pageTwo.items.length, SoloHttp.Values.One);
    assert.equal(pageTwo.nextCursor, null);

    const blankIdentityRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(soloId, SoloHttp.Segments.EncounterNpcs),
      SoloHttp.Values.BlankNpcPayload,
    );
    assert.equal(blankIdentityRes.status, SoloHttp.Status.BadRequest);

    const crossPatchRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Patch,
      campaignRoute(otherSolo.id, SoloHttp.Segments.EncounterNpcs, npcOne.id),
      { status: SoloHttp.Values.NpcUpdatedStatus },
    );
    assert.equal(crossPatchRes.status, SoloHttp.Status.NotFound);

    const crossDeleteRes = await requestSoloJson(
      context,
      SoloHttp.Methods.Delete,
      campaignRoute(otherSolo.id, SoloHttp.Segments.EncounterNpcs, npcOne.id),
    );
    assert.equal(crossDeleteRes.status, SoloHttp.Status.NotFound);

    const turnPromise = fetch(`${context.started.url}${campaignRoute(soloId, SoloHttp.Segments.Turns)}`, {
      method: SoloHttp.Methods.Post,
      headers: context.headers,
      body: JSON.stringify({ text: SoloHttp.Values.TurnInputHello, mode: TurnMode.Normal }),
    });
    await turnStarted.promise;

    const inFlightPatchCampaign = await requestSoloJson(
      context,
      SoloHttp.Methods.Patch,
      campaignRoute(soloId),
      { encounterConfig: { forcedRelation: SoloHttp.Values.ForcedRelationHostile } },
    );
    assert.equal(inFlightPatchCampaign.status, SoloHttp.Status.Conflict);

    const inFlightCreateNpc = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(soloId, SoloHttp.Segments.EncounterNpcs),
      SoloHttp.Values.NpcSentry,
    );
    assert.equal(inFlightCreateNpc.status, SoloHttp.Status.Conflict);

    const inFlightPatchNpc = await requestSoloJson(
      context,
      SoloHttp.Methods.Patch,
      campaignRoute(soloId, SoloHttp.Segments.EncounterNpcs, npcOne.id),
      { status: SoloHttp.Values.NpcUpdatedStatus },
    );
    assert.equal(inFlightPatchNpc.status, SoloHttp.Status.Conflict);

    const inFlightDeleteNpc = await requestSoloJson(
      context,
      SoloHttp.Methods.Delete,
      campaignRoute(soloId, SoloHttp.Segments.EncounterNpcs, npcOne.id),
    );
    assert.equal(inFlightDeleteNpc.status, SoloHttp.Status.Conflict);

    releaseTurn.open();
    const turnResponse = await turnPromise;
    assert.equal(turnResponse.status, SoloHttp.Status.Ok);
    const turnEvents = await readAllSseEvents(turnResponse);
    const doneEvent = turnEvents.find((eventItem) => eventItem.event === SoloHttp.Values.SseEventDone);
    assert.notEqual(doneEvent, undefined);
    assert.ok(Array.isArray(doneEvent.data.encounterNpcs));
    assert.equal(doneEvent.data.encounterNpcs.length, SoloHttp.Values.Three + SoloHttp.Values.One);

    const deletedPair = await api.deleteLastTurnPair(soloId);
    assert.ok(Array.isArray(deletedPair.restoredEncounterNpcs));
    assert.equal(deletedPair.restoredEncounterNpcs.length, SoloHttp.Values.Three);

    const deletedNpcRes = await api.deleteEncounterNpc(soloId, npcThree.id);
    assert.deepEqual(deletedNpcRes, { deleted: true, id: npcThree.id });
  });

  it('scopes model availability on solo turns/regenerate and streams encounterNpcs on SSE done', async () => {
    const context = await startSoloHttpServer({
      modelIds: [
        SoloHttp.Models.director,
        SoloHttp.Models.composer,
        SoloHttp.DeadModels.Director,
        SoloHttp.DeadModels.Composer,
        SoloHttp.DeadModels.Main,
        SoloHttp.DeadModels.Recurring,
        SoloHttp.DeadModels.Scribe,
        SoloHttp.DeadModels.Override,
      ],
      clientHandlers: [
        { text: SoloHttp.Values.DirectorSoloReply },
        { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText(SoloHttp.Values.NarratorSoloProse) },
        { text: SoloHttp.Values.DirectorSoloStayReply },
        { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText(SoloHttp.Values.NarratorRegenProse) },
      ],
    });

    const solo = context.store.createCampaign({
      title: SoloHttp.Values.SoloTitle,
      campaignType: CampaignType.Solo,
    });
    const player = context.store.createCharacter(solo.id, {
      slug: SoloHttp.Values.PlayerSlug,
      name: SoloHttp.Values.PlayerName,
      isPlayer: true,
      modelOverride: SoloHttp.DeadModels.Override,
    });
    context.store.updateCampaign(solo.id, { playerCharacterId: player.id });

    context.store.updateCampaign(solo.id, {
      models: {
        ...SoloHttp.Models,
        main: SoloHttp.DeadModels.Main,
        recurring: SoloHttp.DeadModels.Recurring,
        scribe: SoloHttp.DeadModels.Scribe,
      },
    });
    assert.equal(context.fake.catalog.modelStatus(SoloHttp.DeadModels.Main), ModelAvailability.Unserved);
    assert.equal(context.fake.catalog.modelStatus(SoloHttp.DeadModels.Override), ModelAvailability.Unserved);

    const { api } = createSoloApiClient(context);
    const turnEvents = [];
    await api.runTurn(
      solo.id,
      { text: SoloHttp.Values.TurnInputHello, mode: TurnMode.Normal },
      {
        onEvent: (eventItem) => {
          turnEvents.push(eventItem);
        },
      },
    );
    const firstDone = turnEvents.find((eventItem) => eventItem.event === SoloHttp.Values.SseEventDone);
    assert.notEqual(firstDone, undefined);
    assert.equal(firstDone.data.encounterNpcs.length, SoloHttp.Values.One);

    const regenEvents = [];
    await api.regenerateLastTurn(solo.id, {
      onEvent: (eventItem) => {
        regenEvents.push(eventItem);
      },
    });
    const regenDone = regenEvents.find((eventItem) => eventItem.event === SoloHttp.Values.SseEventDone);
    assert.notEqual(regenDone, undefined);
    assert.equal(regenDone.data.encounterNpcs.length, SoloHttp.Values.Zero);

    context.store.updateCampaign(solo.id, {
      models: {
        ...SoloHttp.Models,
        director: SoloHttp.DeadModels.Director,
      },
    });
    const blockedByDirector = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(solo.id, SoloHttp.Segments.Turns),
      { text: SoloHttp.Values.TurnInputSecond, mode: TurnMode.Normal },
    );
    assert.equal(blockedByDirector.status, SoloHttp.Status.Conflict);

    context.store.updateCampaign(solo.id, {
      models: {
        ...SoloHttp.Models,
        composer: SoloHttp.DeadModels.Composer,
      },
    });
    const blockedRegenByComposer = await requestSoloJson(
      context,
      SoloHttp.Methods.Post,
      campaignRoute(solo.id, SoloHttp.Segments.Turns, SoloHttp.Segments.Regenerate),
    );
    assert.equal(blockedRegenByComposer.status, SoloHttp.Status.Conflict);
  });

  describe('Campaign protocol routes and WorldsApi protocol methods', () => {
    const ProtocolHttp = Object.freeze({
      DefaultsPath: '/api/protocol/defaults',
      WorldDefaultsPath: '/api/protocol/world-defaults',
      WorldDefaultSetKeys: Object.freeze(['modern_day', 'fantasy', 'science_fiction']),
      LastIndex: -1,
      ExtraSegment: 'extra',
      FirstGroupLabel: 'Director',
      AllStagesKey: 'director+narrator+character',
      AllStagesLabel: 'Director, Narrator, Character',
      TensionLabel: 'Tension',
      RuleFields: Object.freeze(['ruleId', 'title', 'text', 'enabled', 'stages', 'style']),
      GlobalTensionText: 'Global tension text saved before the campaign window opens.',
      EditedRuleText: 'Edited rule text for one campaign.',
      EditedStyleText: 'Edited tension text for one campaign.',
      FirstCampaignTitle: 'Protocol Campaign One',
      SecondCampaignTitle: 'Protocol Campaign Two',
      SwitchedCampaignTitle: 'Protocol Switched Campaign',
      UnknownRuleId: 'ZZ99',
      BlankText: '   ',
    });

    /**
     * @param {{started: {url: string}, headers: Record<string, string>}} context
     * @param {string} campaignId
     * @returns {Promise<{status: number, json: any}>}
     * @throws {Error}
     */
    async function getProtocol(context, campaignId) {
      return await requestSoloJson(
        context,
        SoloHttp.Methods.Get,
        campaignRoute(campaignId, WorldsApi.Protocol.Segment),
      );
    }

    /**
     * @param {{started: {url: string}, headers: Record<string, string>}} context
     * @returns {Promise<number>}
     * @throws {Error}
     */
    async function campaignTotal(context) {
      const listed = await requestSoloJson(context, SoloHttp.Methods.Get, SoloHttp.Segments.Campaigns);
      assert.equal(listed.status, SoloHttp.Status.Ok);
      return listed.json.total;
    }

    /**
     * @param {Array<{key: string, rules: Array<any>}>} groups
     * @param {string} ruleId
     * @returns {any}
     * @throws {Error}
     */
    function findRule(groups, ruleId) {
      const found = groups.flatMap((group) => group.rules).find((rule) => rule.ruleId === ruleId);
      assert.ok(found);
      return found;
    }

    it('GET /api/protocol/defaults returns grouped defaults, the global style texts and the time roll odds', async () => {
      const context = await startSoloHttpServer();
      context.store.updateSettings({ sceneStyles: { [SceneStyle.Tension]: ProtocolHttp.GlobalTensionText } });

      const result = await requestSoloJson(context, SoloHttp.Methods.Get, ProtocolHttp.DefaultsPath);

      assert.equal(result.status, SoloHttp.Status.Ok);
      const { groups, sceneStyles, timeRollOdds } = result.json;
      assert.equal(groups[SoloHttp.Values.Zero].key, RuleStage.Director);
      assert.equal(groups[SoloHttp.Values.Zero].label, ProtocolHttp.FirstGroupLabel);
      const allStages = groups.find((group) => group.key === ProtocolHttp.AllStagesKey);
      assert.equal(allStages.label, ProtocolHttp.AllStagesLabel);
      const tension = groups.find((group) => group.key === SceneStyle.Tension);
      assert.equal(tension.label, ProtocolHttp.TensionLabel);
      const rules = groups.flatMap((group) => group.rules);
      const defaultRules = new RuleDefaults().list();
      const defaultById = new Map(defaultRules.map((rule) => [rule.ruleId, rule]));
      assert.equal(rules.length, defaultRules.length);
      for (const rule of rules) {
        const expectedRule = defaultById.get(rule.ruleId);
        assert.ok(expectedRule, rule.ruleId);
        assert.equal(rule.enabled, expectedRule.enabled);
        for (const field of ProtocolHttp.RuleFields) {
          assert.ok(Object.hasOwn(rule, field), field);
        }
      }
      assert.deepEqual(sceneStyles, context.store.getSettings().sceneStyles);
      assert.equal(sceneStyles[SceneStyle.Tension], ProtocolHttp.GlobalTensionText);
      assert.equal(timeRollOdds, new RuleDefaults().timeRollOdds());

      const wrongMethod = await requestSoloJson(context, SoloHttp.Methods.Put, ProtocolHttp.DefaultsPath, {});
      assert.equal(wrongMethod.status, SoloHttp.Status.MethodNotAllowed);
      assert.equal(wrongMethod.json.error, SoloHttp.Messages.MethodNotAllowed);
      const extraSegment = await requestSoloJson(
        context,
        SoloHttp.Methods.Get,
        [ProtocolHttp.DefaultsPath, ProtocolHttp.ExtraSegment].join(SoloHttp.PathSeparator),
      );
      assert.equal(extraSegment.status, SoloHttp.Status.NotFound);
    });

    it('GET /api/campaigns/:id/protocol returns the copy after a PATCH changed a rule and a style', async () => {
      const context = await startSoloHttpServer();
      const first = context.store.createCampaign({ title: ProtocolHttp.FirstCampaignTitle });
      const second = context.store.createCampaign({
        title: ProtocolHttp.SecondCampaignTitle,
        campaignType: CampaignType.Solo,
      });
      const defaultRules = new RuleDefaults().list();
      const editedId = defaultRules[SoloHttp.Values.Zero].ruleId;
      const untouchedId = defaultRules[SoloHttp.Values.One].ruleId;
      const secondBefore = await getProtocol(context, second.id);

      const patched = await requestSoloJson(context, SoloHttp.Methods.Patch, campaignRoute(first.id), {
        rules: [{ ruleId: editedId, text: ProtocolHttp.EditedRuleText, enabled: false }],
        sceneStyles: { [SceneStyle.Tension]: ProtocolHttp.EditedStyleText },
      });

      assert.equal(patched.status, SoloHttp.Status.Ok);
      const firstAfter = await getProtocol(context, first.id);
      assert.equal(firstAfter.status, SoloHttp.Status.Ok);
      const editedRule = findRule(firstAfter.json.groups, editedId);
      assert.equal(editedRule.text, ProtocolHttp.EditedRuleText);
      assert.equal(editedRule.enabled, false);
      const untouchedRule = findRule(firstAfter.json.groups, untouchedId);
      assert.equal(untouchedRule.text, defaultRules[SoloHttp.Values.One].text);
      assert.equal(untouchedRule.enabled, defaultRules[SoloHttp.Values.One].enabled);
      assert.equal(firstAfter.json.sceneStyles[SceneStyle.Tension], ProtocolHttp.EditedStyleText);
      assert.equal(firstAfter.json.sceneStyles[SceneStyle.Combat], SceneStyle.Defaults[SceneStyle.Combat]);

      const secondAfter = await getProtocol(context, second.id);
      assert.equal(secondAfter.status, SoloHttp.Status.Ok);
      assert.deepEqual(secondAfter.json, secondBefore.json);

      const unknown = await getProtocol(context, SoloHttp.Values.BogusId);
      assert.equal(unknown.status, SoloHttp.Status.NotFound);
      const wrongMethod = await requestSoloJson(
        context,
        SoloHttp.Methods.Put,
        campaignRoute(first.id, WorldsApi.Protocol.Segment),
        {},
      );
      assert.equal(wrongMethod.status, SoloHttp.Status.MethodNotAllowed);
      assert.equal(wrongMethod.json.error, SoloHttp.Messages.MethodNotAllowed);
      const extraSegment = await requestSoloJson(
        context,
        SoloHttp.Methods.Get,
        campaignRoute(first.id, WorldsApi.Protocol.Segment, ProtocolHttp.ExtraSegment),
      );
      assert.equal(extraSegment.status, SoloHttp.Status.NotFound);
    });

    it('POST /api/campaigns with ruleSwitches stores them', async () => {
      const context = await startSoloHttpServer();
      const defaultRules = new RuleDefaults().list();
      const switchedOffRule = defaultRules.find((rule) => rule.enabled);
      const switchedOnRule = defaultRules.find((rule) => !rule.enabled);

      const created = await requestSoloJson(context, SoloHttp.Methods.Post, SoloHttp.Segments.Campaigns, {
        title: ProtocolHttp.SwitchedCampaignTitle,
        ruleSwitches: {
          [switchedOffRule.ruleId]: false,
          [switchedOnRule.ruleId]: true,
        },
      });

      assert.equal(created.status, SoloHttp.Status.Created);
      const stored = await getProtocol(context, created.json.id);
      const rules = stored.json.groups.flatMap((group) => group.rules);
      const defaultById = new Map(defaultRules.map((rule) => [rule.ruleId, rule]));
      assert.equal(findRule(stored.json.groups, switchedOffRule.ruleId).enabled, false);
      assert.equal(findRule(stored.json.groups, switchedOnRule.ruleId).enabled, true);
      assert.equal(rules.length, defaultRules.length);
      for (const rule of rules) {
        const expectedRule = defaultById.get(rule.ruleId);
        assert.ok(expectedRule, rule.ruleId);
        const expectedEnabled = rule.ruleId === switchedOffRule.ruleId
          ? false
          : (rule.ruleId === switchedOnRule.ruleId ? true : expectedRule.enabled);
        assert.equal(rule.enabled, expectedEnabled);
      }

      const totalBefore = await campaignTotal(context);
      const changeSeqBefore = context.store.getLocalChangeSeq();
      const refused = await requestSoloJson(context, SoloHttp.Methods.Post, SoloHttp.Segments.Campaigns, {
        title: ProtocolHttp.SwitchedCampaignTitle,
        ruleSwitches: { [ProtocolHttp.UnknownRuleId]: false },
      });
      assert.equal(refused.status, SoloHttp.Status.BadRequest);
      assert.equal(await campaignTotal(context), totalBefore);
      assert.equal(context.store.getLocalChangeSeq(), changeSeqBefore);
    });

    it('PATCH refuses an empty rule text and an unknown rule id', async () => {
      const context = await startSoloHttpServer();
      const campaign = context.store.createCampaign({ title: ProtocolHttp.FirstCampaignTitle });
      const editedId = new RuleDefaults().list()[SoloHttp.Values.Zero].ruleId;
      const before = await getProtocol(context, campaign.id);
      const changeSeqBefore = context.store.getLocalChangeSeq();

      const blank = await requestSoloJson(context, SoloHttp.Methods.Patch, campaignRoute(campaign.id), {
        rules: [{ ruleId: editedId, text: ProtocolHttp.BlankText }],
      });
      assert.equal(blank.status, SoloHttp.Status.BadRequest);
      assert.equal(blank.json.error, SqliteStore.Settings.ProtocolMessages.RuleTextEmpty);

      const unknown = await requestSoloJson(context, SoloHttp.Methods.Patch, campaignRoute(campaign.id), {
        rules: [
          { ruleId: editedId, text: ProtocolHttp.EditedRuleText },
          { ruleId: ProtocolHttp.UnknownRuleId, enabled: false },
        ],
        sceneStyles: { [SceneStyle.Tension]: ProtocolHttp.EditedStyleText },
      });
      assert.equal(unknown.status, SoloHttp.Status.BadRequest);

      const after = await getProtocol(context, campaign.id);
      assert.deepEqual(after.json, before.json);
      assert.equal(context.store.getLocalChangeSeq(), changeSeqBefore);
    });

    it('requires CSRF for ruleSwitches, rules and sceneStyles', async () => {
      const context = await startSoloHttpServer();
      const campaign = context.store.createCampaign({ title: ProtocolHttp.FirstCampaignTitle });
      const editedId = new RuleDefaults().list()[SoloHttp.Values.Zero].ruleId;
      const headersWithoutCsrf = soloHeadersWithoutCsrf(context);
      const totalBefore = await campaignTotal(context);
      const before = await getProtocol(context, campaign.id);
      const changeSeqBefore = context.store.getLocalChangeSeq();

      const refusedWrites = [
        [
          SoloHttp.Methods.Post,
          SoloHttp.Segments.Campaigns,
          { title: ProtocolHttp.SwitchedCampaignTitle, ruleSwitches: { [editedId]: false } },
        ],
        [
          SoloHttp.Methods.Patch,
          campaignRoute(campaign.id),
          { rules: [{ ruleId: editedId, text: ProtocolHttp.EditedRuleText, enabled: false }] },
        ],
        [
          SoloHttp.Methods.Patch,
          campaignRoute(campaign.id),
          { sceneStyles: { [SceneStyle.Tension]: ProtocolHttp.EditedStyleText } },
        ],
      ];
      for (const [method, pathName, body] of refusedWrites) {
        const result = await requestSoloJson(context, method, pathName, body, headersWithoutCsrf);
        assert.equal(result.status, SoloHttp.Status.Forbidden, `${method} ${pathName}`);
      }

      assert.equal(await campaignTotal(context), totalBefore);
      const after = await getProtocol(context, campaign.id);
      assert.deepEqual(after.json, before.json);
      assert.equal(context.store.getLocalChangeSeq(), changeSeqBefore);
    });

    it('the wizard route still refuses ruleSwitches', async () => {
      const context = await startSoloHttpServer();
      const totalBefore = await campaignTotal(context);
      const changeSeqBefore = context.store.getLocalChangeSeq();

      const refused = await requestSoloJson(
        context,
        SoloHttp.Methods.Post,
        campaignRoute(SoloHttp.Segments.FromWizard),
        {
          campaignType: CampaignType.Ensemble,
          title: SoloHttp.Values.EnsembleTitle,
          player: {
            slug: SoloHttp.Values.PlayerSlug,
            name: SoloHttp.Values.PlayerName,
          },
          ruleSwitches: { [new RuleDefaults().list()[SoloHttp.Values.Zero].ruleId]: false },
        },
      );

      assert.equal(refused.status, SoloHttp.Status.BadRequest);
      assert.equal(await campaignTotal(context), totalBefore);
      assert.equal(context.store.getLocalChangeSeq(), changeSeqBefore);
    });

    it('GET /api/protocol/world-defaults returns the three sets', async () => {
      const context = await startSoloHttpServer();
      const { api } = createSoloApiClient(context);

      const response = await requestSoloJson(context, SoloHttp.Methods.Get, ProtocolHttp.WorldDefaultsPath);
      const postResponse = await requestSoloJson(context, SoloHttp.Methods.Post, ProtocolHttp.WorldDefaultsPath, {});

      assert.equal(response.status, SoloHttp.Status.Ok);
      assert.deepEqual(response.json.sets.map((set) => set.key), ProtocolHttp.WorldDefaultSetKeys);
      assert.equal(response.json.sets[SoloHttp.Values.One].headings.at(ProtocolHttp.LastIndex).text, null);
      assert.deepEqual((await api.getWorldDefaultSets()).sets, response.json.sets);
      assert.equal(postResponse.status, SoloHttp.Status.MethodNotAllowed);
    });

    it('POST /api/campaigns, the wizard, the patch and the lore routes carry the world default fields', async () => {
      const worldHttp = Object.freeze({
        CreatedSet: 'modern_day',
        WizardSet: 'fantasy',
        PatchedSet: 'science_fiction',
        UnknownSet: 'western',
        CreatedHeading: 'money',
        PatchedHeading: 'order',
        UnknownHeading: 'weather',
        Title: 'World Default Road',
      });
      const context = await startSoloHttpServer();

      const created = await requestSoloJson(context, SoloHttp.Methods.Post, SoloHttp.Segments.Campaigns, {
        title: worldHttp.Title,
        worldDefault: worldHttp.CreatedSet,
      });
      const wizard = await requestSoloJson(
        context,
        SoloHttp.Methods.Post,
        campaignRoute(SoloHttp.Segments.FromWizard),
        {
          campaignType: CampaignType.Solo,
          title: worldHttp.Title,
          worldDefault: worldHttp.WizardSet,
          player: {
            slug: SoloHttp.Values.PlayerSlug,
            name: SoloHttp.Values.PlayerName,
          },
          glossary: [SoloHttp.Values.GlossaryEntries[SoloHttp.Values.Zero]],
        },
      );
      const patched = await requestSoloJson(context, SoloHttp.Methods.Patch, campaignRoute(created.json.id), {
        worldDefault: worldHttp.PatchedSet,
      });
      const entryCreated = await requestSoloJson(
        context,
        SoloHttp.Methods.Post,
        campaignRoute(created.json.id, SoloHttp.Segments.Glossary),
        { ...SoloHttp.Values.GlossaryEntries[SoloHttp.Values.One], worldDefaultHeading: worldHttp.CreatedHeading },
      );
      const entryPatched = await requestSoloJson(
        context,
        SoloHttp.Methods.Patch,
        campaignRoute(created.json.id, SoloHttp.Segments.Glossary, entryCreated.json.id),
        { worldDefaultHeading: worldHttp.PatchedHeading },
      );
      const badSet = await requestSoloJson(context, SoloHttp.Methods.Patch, campaignRoute(created.json.id), {
        worldDefault: worldHttp.UnknownSet,
      });
      const badHeading = await requestSoloJson(
        context,
        SoloHttp.Methods.Post,
        campaignRoute(created.json.id, SoloHttp.Segments.Glossary),
        { ...SoloHttp.Values.GlossaryEntries[SoloHttp.Values.Two], worldDefaultHeading: worldHttp.UnknownHeading },
      );

      assert.equal(created.json.worldDefault, worldHttp.CreatedSet);
      assert.equal(wizard.json.campaign.worldDefault, worldHttp.WizardSet);
      assert.equal(patched.json.worldDefault, worldHttp.PatchedSet);
      assert.equal(entryCreated.json.worldDefaultHeading, worldHttp.CreatedHeading);
      assert.equal(entryPatched.json.worldDefaultHeading, worldHttp.PatchedHeading);
      assert.equal(badSet.status, SoloHttp.Status.BadRequest);
      assert.equal(badHeading.status, SoloHttp.Status.BadRequest);
    });

    it('WorldsApi protocol methods hit the two GET paths', async () => {
      const context = await startSoloHttpServer();
      const campaign = context.store.createCampaign({ title: ProtocolHttp.FirstCampaignTitle });
      const { api, recorded } = createSoloApiClient(context);

      const defaults = await api.getProtocolDefaults();
      const copy = await api.getCampaignProtocol(campaign.id);

      const defaultsRoute = await requestSoloJson(context, SoloHttp.Methods.Get, ProtocolHttp.DefaultsPath);
      const copyRoute = await getProtocol(context, campaign.id);
      assert.deepEqual(defaults, defaultsRoute.json);
      assert.deepEqual(copy, copyRoute.json);
      assert.deepEqual(
        recorded.map((call) => ({ method: call.method, pathName: call.url.pathname })),
        [
          { method: SoloHttp.Methods.Get, pathName: ProtocolHttp.DefaultsPath },
          { method: SoloHttp.Methods.Get, pathName: campaignRoute(campaign.id, WorldsApi.Protocol.Segment) },
        ],
      );
    });

    it('exposes customizedStyles and rule textCustomized on campaign protocol and persists only overrides via PUT /api/settings', async () => {
      const liveHttp = Object.freeze({
        SettingsPath: '/api/settings',
        CustomGlobalBanter: 'Global banter override via HTTP.',
        AfterSetTitle: 'Campaign After Global Override',
        AfterResetTitle: 'Campaign After Global Reset',
      });
      const context = await startSoloHttpServer();
      const campaign = context.store.createCampaign({ title: ProtocolHttp.FirstCampaignTitle });
      const defaultRules = new RuleDefaults().list();
      const editedRule = defaultRules[SoloHttp.Values.Zero];
      const toggledRule = defaultRules[SoloHttp.Values.One];

      const initialProtocol = await getProtocol(context, campaign.id);
      assert.equal(initialProtocol.status, SoloHttp.Status.Ok);
      assert.deepEqual(initialProtocol.json.customizedStyles, []);
      assert.equal(findRule(initialProtocol.json.groups, editedRule.ruleId).textCustomized, false);
      assert.equal(findRule(initialProtocol.json.groups, toggledRule.ruleId).textCustomized, false);

      const patched = await requestSoloJson(context, SoloHttp.Methods.Patch, campaignRoute(campaign.id), {
        rules: [
          { ruleId: editedRule.ruleId, text: ProtocolHttp.EditedRuleText },
          { ruleId: toggledRule.ruleId, enabled: !toggledRule.enabled },
        ],
        sceneStyles: { [SceneStyle.Tension]: ProtocolHttp.EditedStyleText },
      });
      assert.equal(patched.status, SoloHttp.Status.Ok);

      const afterEdit = await getProtocol(context, campaign.id);
      assert.deepEqual(afterEdit.json.customizedStyles, [SceneStyle.Tension]);
      assert.equal(afterEdit.json.sceneStyles[SceneStyle.Tension], ProtocolHttp.EditedStyleText);
      assert.equal(findRule(afterEdit.json.groups, editedRule.ruleId).textCustomized, true);
      assert.equal(findRule(afterEdit.json.groups, toggledRule.ruleId).textCustomized, false);
      assert.equal(findRule(afterEdit.json.groups, toggledRule.ruleId).enabled, !toggledRule.enabled);

      const resetCampaign = await requestSoloJson(context, SoloHttp.Methods.Patch, campaignRoute(campaign.id), {
        rules: [{ ruleId: editedRule.ruleId, text: editedRule.text }],
        sceneStyles: { [SceneStyle.Tension]: SceneStyle.Defaults[SceneStyle.Tension] },
      });
      assert.equal(resetCampaign.status, SoloHttp.Status.Ok);

      const afterReset = await getProtocol(context, campaign.id);
      assert.deepEqual(afterReset.json.customizedStyles, []);
      assert.equal(findRule(afterReset.json.groups, editedRule.ruleId).textCustomized, false);

      const setGlobal = await requestSoloJson(context, SoloHttp.Methods.Put, liveHttp.SettingsPath, {
        sceneStyles: {
          ...SceneStyle.Defaults,
          [SceneStyle.Banter]: liveHttp.CustomGlobalBanter,
        },
      });
      assert.equal(setGlobal.status, SoloHttp.Status.Ok);
      assert.equal(setGlobal.json.sceneStyles[SceneStyle.Banter], liveHttp.CustomGlobalBanter);

      const createdWithOverride = await requestSoloJson(context, SoloHttp.Methods.Post, SoloHttp.Segments.Campaigns, {
        title: liveHttp.AfterSetTitle,
      });
      assert.equal(createdWithOverride.status, SoloHttp.Status.Created);
      const overrideProtocol = await getProtocol(context, createdWithOverride.json.id);
      assert.deepEqual(overrideProtocol.json.customizedStyles, [SceneStyle.Banter]);
      assert.equal(overrideProtocol.json.sceneStyles[SceneStyle.Banter], liveHttp.CustomGlobalBanter);

      const resetGlobal = await requestSoloJson(context, SoloHttp.Methods.Put, liveHttp.SettingsPath, {
        sceneStyles: { ...SceneStyle.Defaults },
      });
      assert.equal(resetGlobal.status, SoloHttp.Status.Ok);
      assert.deepEqual(resetGlobal.json.sceneStyles, SceneStyle.Defaults);

      const createdAfterReset = await requestSoloJson(context, SoloHttp.Methods.Post, SoloHttp.Segments.Campaigns, {
        title: liveHttp.AfterResetTitle,
      });
      assert.equal(createdAfterReset.status, SoloHttp.Status.Created);
      const resetProtocol = await getProtocol(context, createdAfterReset.json.id);
      assert.deepEqual(resetProtocol.json.customizedStyles, []);
      assert.deepEqual(resetProtocol.json.sceneStyles, SceneStyle.Defaults);
    });
  });

  describe('Campaign time roll odds on the campaign routes', () => {
    const OddsHttp = Object.freeze({
      Title: 'Clock Odds Campaign',
      ChosenOdds: 6,
      WizardOdds: 3,
      OffOdds: 0,
      NegativeOdds: -1,
      FractionalOdds: 1.5,
    });

    it('POST /api/campaigns stores the given odds and the default when omitted', async () => {
      const context = await startSoloHttpServer();

      const chosen = await requestSoloJson(
        context,
        SoloHttp.Methods.Post,
        SoloHttp.Segments.Campaigns,
        { title: OddsHttp.Title, timeRollOdds: OddsHttp.ChosenOdds },
      );
      const defaulted = await requestSoloJson(
        context,
        SoloHttp.Methods.Post,
        SoloHttp.Segments.Campaigns,
        { title: OddsHttp.Title },
      );

      assert.equal(chosen.status, SoloHttp.Status.Created);
      assert.equal(chosen.json.timeRollOdds, OddsHttp.ChosenOdds);
      assert.equal(defaulted.status, SoloHttp.Status.Created);
      assert.equal(defaulted.json.timeRollOdds, new RuleDefaults().timeRollOdds());
    });

    it('POST /api/campaigns refuses a negative time roll odds', async () => {
      const context = await startSoloHttpServer();
      const totalBefore = context.store.listCampaigns().total;

      const refused = await requestSoloJson(
        context,
        SoloHttp.Methods.Post,
        SoloHttp.Segments.Campaigns,
        { title: OddsHttp.Title, timeRollOdds: OddsHttp.NegativeOdds },
      );

      assert.equal(refused.status, SoloHttp.Status.BadRequest);
      assert.equal(context.store.listCampaigns().total, totalBefore);
    });

    it('POST /api/campaigns/from-wizard stores the time roll odds', async () => {
      const context = await startSoloHttpServer();

      const created = await requestSoloJson(
        context,
        SoloHttp.Methods.Post,
        campaignRoute(SoloHttp.Segments.FromWizard),
        { title: OddsHttp.Title, timeRollOdds: OddsHttp.WizardOdds },
      );

      assert.equal(created.status, SoloHttp.Status.Created);
      assert.equal(created.json.campaign.timeRollOdds, OddsHttp.WizardOdds);
      assert.equal(context.store.getCampaign(created.json.campaign.id).timeRollOdds, OddsHttp.WizardOdds);
    });

    it('PATCH /api/campaigns/:id sets the time roll odds and refuses a fractional one', async () => {
      const context = await startSoloHttpServer();
      const campaign = context.store.createCampaign({ title: OddsHttp.Title });

      const set = await requestSoloJson(
        context,
        SoloHttp.Methods.Patch,
        campaignRoute(campaign.id),
        { timeRollOdds: OddsHttp.OffOdds },
      );
      assert.equal(set.status, SoloHttp.Status.Ok);
      assert.equal(set.json.timeRollOdds, OddsHttp.OffOdds);
      assert.equal(context.store.getCampaign(campaign.id).timeRollOdds, OddsHttp.OffOdds);

      const refused = await requestSoloJson(
        context,
        SoloHttp.Methods.Patch,
        campaignRoute(campaign.id),
        { timeRollOdds: OddsHttp.FractionalOdds },
      );
      assert.equal(refused.status, SoloHttp.Status.BadRequest);
      assert.equal(context.store.getCampaign(campaign.id).timeRollOdds, OddsHttp.OffOdds);
    });
  });
});

const GeneratorHttp = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  LlmBucketLimit: 30,
  Status: Object.freeze({
    Ok: 200,
    BadRequest: 400,
    Forbidden: 403,
    NotFound: 404,
    MethodNotAllowed: 405,
    Conflict: 409,
    TooManyRequests: 429,
  }),
  Method: Object.freeze({
    Get: 'GET',
    Post: 'POST',
  }),
  Path: Object.freeze({
    GeneratorBase: '/api/generator',
    CampaignsBase: '/api/campaigns',
    Scenario: 'scenario',
    Player: 'player',
    Character: 'character',
    CharacterField: 'character-field',
    EncounterConfig: 'encounter-config',
    Glossary: 'glossary',
    Opening: 'opening',
    EncounterNpcs: 'encounter-npcs',
    GeneratorSegment: 'generator',
    Slash: '/',
  }),
  Xml: Object.freeze({
    Scenario: '<title>Ash Harbor</title><premise>Smugglers rule the docks.</premise><style_notes>Gritty noir.</style_notes><hook>A missing barge returns.</hook>',
    ScenarioWithSecret: '<title>Ash Harbor</title><premise>Smugglers rule the docks.</premise><secret_premise>The harbor master owns the smuggling fleet.\nLine two secret.</secret_premise><style_notes>Gritty noir.</style_notes><hook>A missing barge returns.</hook>',
    Player: '<name>Corin</name><slug>corin</slug><aliases>Runner</aliases><hair>Black</hair>',
    Character: '<name>Vespera</name><slug>vespera</slug><age>31</age><lorebook kind="want">Find the logbook.</lorebook>',
    Field: '<value>Braided silver</value>',
    EncounterConfig: '<forced_relation>Hostile</forced_relation><group_size min="1" max="2"/><species label="Human" weight="100"/>',
    Glossary: '<entry term="Tide Watch" aliases="Watch" always_active="no">Dockside patrol.</entry>',
    Opening: '<scene location="Harbor Gate" day="1" time_label="Night" scene_type="public"/><opening>Fog rolls over the pier.</opening><npc_add handle="guard-1" name="Bram" species="Human">Tall watchman.</npc_add>',
    Npcs: '<npc_add handle="dock-hand" name="Tavin" species="Human" role="Rigger" demeanor="Wary" status="Coiling rope." manner="drums fingers on rail" wants="buy cheap surplus rope" limit="never steals from deckhands">Scarred knuckles.</npc_add>',
  }),
  Values: Object.freeze({
    PlotIdea: 'Smugglers on the harbor.',
    FieldHair: 'hair',
    FieldValueHair: 'Braided silver',
    RegionPrompt: 'Hostile harbor patrols.',
    Guidance: 'Harbor factions',
    SoloTitle: 'Harbor Solo',
    EnsembleTitle: 'Harbor Ensemble',
    EnsembleCastSlug: 'corvus',
    EnsembleCastName: 'Corvus Vance',
    CastCollisionSection: 'CAST MEMBERS TO AVOID COLLIDING WITH',
    NpcManner: 'drums fingers on rail',
    NpcWants: 'buy cheap surplus rope',
    NpcLimit: 'never steals from deckhands',
    BadModelId: 'not-a-valid-model',
    DeadModelId: 'dead/generator-model',
    UnsupportedKeyPayload: Object.freeze({ plotIdea: 'Test', extraBogusField: true }),
    BadRolledSlotsStringPayload: Object.freeze({ rolledSlots: 'bad' }),
    BadRolledSlotsNullItemPayload: Object.freeze({ rolledSlots: Object.freeze([null]) }),
    ScenarioTitle: 'Ash Harbor',
    ScenarioSecretPremise: 'The harbor master owns the smuggling fleet.\nLine two secret.',
    PlayerName: 'Corin',
    CharacterName: 'Vespera',
    GlossaryTerm: 'Tide Watch',
    OpeningLocation: 'Harbor Gate',
    NpcHandle: 'dock-hand',
    EmptyText: '',
  }),
});

describe('Generator HTTP API and WorldsApi client', () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {{clientHandlers?: Array<unknown>, modelIds?: Array<string>}} [options]
   * @returns {Promise<{store: SqliteStore, started: {url: string, csrfToken: string}, headers: Record<string, string>, api: WorldsApi}>}
   */
  async function startGeneratorServer({
    clientHandlers = [],
    modelIds = [SoloHttp.Models.director, GeneratorHttp.Values.DeadModelId],
  } = {}) {
    const env = createTempEnvironment({ envApiKey: SoloHttp.ApiKey });
    const store = new SqliteStore(SoloHttp.MemoryDb);
    store.updateSettings({
      models: { ...SoloHttp.Models },
      publicOdds: SoloHttp.Values.Zero,
      privateOdds: SoloHttp.Values.Zero,
      scribeInterval: SoloHttp.Values.Zero,
      pedantEnabled: false,
    });
    const { client, calls } = createScriptedOpenRouterClient(clientHandlers, { store });
    const fake = createFakeModelCatalog({
      modelIds,
      /**
       * @param {string} modelId
       * @returns {Response | undefined}
       */
      answerProvider: (modelId) => {
        if (modelId === GeneratorHttp.Values.DeadModelId) {
          return new Response(
            JSON.stringify({ data: { endpoints: [] } }),
            { status: GeneratorHttp.Status.Ok, headers: { [SoloHttp.ContentTypeHeader]: SoloHttp.JsonMime } },
          );
        }
        return undefined;
      },
    });
    await fake.catalog.listModels();
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      [SoloHttp.OriginHeader]: started.url,
      [SoloHttp.CsrfHeader]: started.csrfToken,
      [SoloHttp.ContentTypeHeader]: SoloHttp.JsonMime,
    };
    const api = new WorldsApi({
      baseUrl: started.url,
      csrfToken: started.csrfToken,
      /**
       * @param {string | URL | Request} requestUrl
       * @param {RequestInit} [requestInit]
       * @returns {Promise<Response>}
       */
      fetchImpl: async (requestUrl, requestInit) => {
        return await globalThis.fetch(requestUrl, {
          ...requestInit,
          headers: { ...requestInit.headers, [SoloHttp.OriginHeader]: started.url },
        });
      },
    });
    return { store, started, headers, api, calls };
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} method
   * @param {string} routePath
   * @param {unknown} [body]
   * @param {Record<string, string>} [customHeaders]
   * @returns {Promise<{status: number, json: any}>}
   */
  async function requestGeneratorJson(context, method, routePath, body = undefined, customHeaders = undefined) {
    const response = await fetch(`${context.started.url}${routePath}`, {
      method,
      headers: customHeaders ?? context.headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    const contentType = response.headers.get(SoloHttp.ContentTypeHeader);
    const json = contentType !== null && contentType.startsWith(SoloHttp.JsonMime) ? JSON.parse(text) : null;
    return { status: response.status, json };
  }

  it('calls all 10 generator routes via WorldsApi with zero DB writes including ensemble encounter-npcs with cast context', async () => {
    const context = await startGeneratorServer({
      clientHandlers: [
        { text: GeneratorHttp.Xml.Scenario },
        { text: GeneratorHttp.Xml.Player },
        { text: GeneratorHttp.Xml.Character },
        { text: GeneratorHttp.Xml.Field },
        { text: GeneratorHttp.Xml.EncounterConfig },
        { text: GeneratorHttp.Xml.Glossary },
        { text: GeneratorHttp.Xml.Opening },
        { text: GeneratorHttp.Xml.EncounterConfig },
        { text: GeneratorHttp.Xml.Npcs },
        { text: GeneratorHttp.Xml.Glossary },
        { text: GeneratorHttp.Xml.EncounterConfig },
        { text: GeneratorHttp.Xml.Glossary },
        { text: GeneratorHttp.Xml.Npcs },
      ],
    });
    const solo = context.store.createCampaign({
      title: GeneratorHttp.Values.SoloTitle,
      campaignType: CampaignType.Solo,
    });
    const ensemble = context.store.createCampaign({
      title: GeneratorHttp.Values.EnsembleTitle,
      campaignType: CampaignType.Ensemble,
    });
    context.store.createCharacter(ensemble.id, {
      slug: GeneratorHttp.Values.EnsembleCastSlug,
      name: GeneratorHttp.Values.EnsembleCastName,
      tier: CharacterTier.Main,
    });

    const scenario = await context.api.generateScenario({
      campaignType: CampaignType.Solo,
      plotIdea: GeneratorHttp.Values.PlotIdea,
      hooksCount: GeneratorHttp.One,
    });
    assert.equal(scenario.title, GeneratorHttp.Values.ScenarioTitle);

    const player = await context.api.generatePlayer({ scenario });
    assert.equal(player.name, GeneratorHttp.Values.PlayerName);

    const character = await context.api.generateCharacter({
      scenario,
      player,
      existingCast: [],
      tier: CharacterTier.Main,
    });
    assert.equal(character.name, GeneratorHttp.Values.CharacterName);

    const regenField = await context.api.regenerateCharacterField({
      scenario,
      player,
      characterDraft: character,
      fieldName: GeneratorHttp.Values.FieldHair,
    });
    assert.equal(regenField.value, GeneratorHttp.Values.FieldValueHair);

    const globalConfig = await context.api.generateEncounterConfig({
      scenario,
      player,
      regionPrompt: GeneratorHttp.Values.RegionPrompt,
    });
    assert.equal(globalConfig.forcedRelation, SoloHttp.Values.ForcedRelationHostile);

    const globalGlossary = await context.api.generateGlossary({
      scenario,
      guidance: GeneratorHttp.Values.Guidance,
      count: GeneratorHttp.Two,
    });
    assert.equal(globalGlossary[GeneratorHttp.Zero].term, GeneratorHttp.Values.GlossaryTerm);

    const opening = await context.api.generateOpening({
      campaignType: CampaignType.Solo,
      scenario,
      player,
    });
    assert.equal(opening.location, GeneratorHttp.Values.OpeningLocation);
    assert.equal(opening.openingEncounterNpcs.length, GeneratorHttp.One);

    const campaignConfig = await context.api.generateCampaignEncounterConfig(solo.id, {
      regionPrompt: GeneratorHttp.Values.RegionPrompt,
    });
    assert.equal(campaignConfig.forcedRelation, SoloHttp.Values.ForcedRelationHostile);

    const campaignNpcs = await context.api.generateCampaignEncounterNpcs(solo.id, {});
    assert.equal(campaignNpcs[GeneratorHttp.Zero].handle, GeneratorHttp.Values.NpcHandle);

    const campaignGlossary = await context.api.generateCampaignGlossary(solo.id, {
      guidance: GeneratorHttp.Values.Guidance,
      count: GeneratorHttp.Two,
    });
    assert.equal(campaignGlossary[GeneratorHttp.Zero].term, GeneratorHttp.Values.GlossaryTerm);

    const ensembleConfig = await context.api.generateCampaignEncounterConfig(ensemble.id, {
      regionPrompt: GeneratorHttp.Values.RegionPrompt,
    });
    assert.equal(ensembleConfig.forcedRelation, SoloHttp.Values.ForcedRelationHostile);

    const ensembleGlossary = await context.api.generateCampaignGlossary(ensemble.id, {
      count: GeneratorHttp.One,
    });
    assert.equal(ensembleGlossary[GeneratorHttp.Zero].term, GeneratorHttp.Values.GlossaryTerm);

    const ensembleNpcs = await context.api.generateCampaignEncounterNpcs(ensemble.id, {});
    assert.equal(ensembleNpcs[GeneratorHttp.Zero].handle, GeneratorHttp.Values.NpcHandle);
    assert.equal(ensembleNpcs[GeneratorHttp.Zero].manner, GeneratorHttp.Values.NpcManner);
    assert.equal(ensembleNpcs[GeneratorHttp.Zero].wants, GeneratorHttp.Values.NpcWants);
    assert.equal(ensembleNpcs[GeneratorHttp.Zero].limit, GeneratorHttp.Values.NpcLimit);
    const ensemblePromptMessages = context.calls.at(-GeneratorHttp.One).payload.messages
      .map((msg) => msg.content)
      .join(GeneratorHttp.Values.EmptyText);
    assert.equal(ensemblePromptMessages.includes(GeneratorHttp.Values.CastCollisionSection), true);
    assert.equal(ensemblePromptMessages.includes(GeneratorHttp.Values.EnsembleCastName), true);

    assert.equal(context.store.listCampaigns().total, GeneratorHttp.Two);
    assert.equal(context.store.listCharacters(solo.id).total, GeneratorHttp.Zero);
    assert.equal(context.store.listGlossaryEntries(solo.id).total, GeneratorHttp.Zero);
    assert.equal(context.store.listAllEncounterNpcs(solo.id).length, GeneratorHttp.Zero);
    assert.equal(context.store.listAllEncounterNpcs(ensemble.id).length, GeneratorHttp.Zero);
  });

  it('enforces CSRF, model availability (400/409), and 405 method guards on all 10 generator routes', async () => {
    const context = await startGeneratorServer();
    const solo = context.store.createCampaign({
      title: GeneratorHttp.Values.SoloTitle,
      campaignType: CampaignType.Solo,
    });

    const routeCases = [
      [`${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.Scenario}`, { plotIdea: GeneratorHttp.Values.PlotIdea }],
      [`${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.Player}`, { scenario: { title: GeneratorHttp.Values.ScenarioTitle } }],
      [`${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.Character}`, { scenario: { title: GeneratorHttp.Values.ScenarioTitle } }],
      [
        `${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.CharacterField}`,
        {
          scenario: { title: GeneratorHttp.Values.ScenarioTitle },
          characterDraft: { name: GeneratorHttp.Values.CharacterName },
          fieldName: GeneratorHttp.Values.FieldHair,
        },
      ],
      [`${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.EncounterConfig}`, { regionPrompt: GeneratorHttp.Values.RegionPrompt }],
      [`${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.Glossary}`, { guidance: GeneratorHttp.Values.Guidance }],
      [`${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.Opening}`, { scenario: { title: GeneratorHttp.Values.ScenarioTitle } }],
      [`${GeneratorHttp.Path.CampaignsBase}/${solo.id}/${GeneratorHttp.Path.GeneratorSegment}/${GeneratorHttp.Path.EncounterConfig}`, {}],
      [`${GeneratorHttp.Path.CampaignsBase}/${solo.id}/${GeneratorHttp.Path.GeneratorSegment}/${GeneratorHttp.Path.EncounterNpcs}`, {}],
      [`${GeneratorHttp.Path.CampaignsBase}/${solo.id}/${GeneratorHttp.Path.GeneratorSegment}/${GeneratorHttp.Path.Glossary}`, {}],
    ];

    const noCsrfHeaders = {
      [SoloHttp.OriginHeader]: context.started.url,
      [SoloHttp.ContentTypeHeader]: SoloHttp.JsonMime,
    };
    for (const [routePath, payload] of routeCases) {
      const csrfFail = await requestGeneratorJson(context, GeneratorHttp.Method.Post, routePath, payload, noCsrfHeaders);
      assert.equal(csrfFail.status, GeneratorHttp.Status.Forbidden);
      const getFail = await requestGeneratorJson(context, GeneratorHttp.Method.Get, routePath);
      assert.equal(getFail.status, GeneratorHttp.Status.MethodNotAllowed);
    }

    const badKeysRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      `${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.Scenario}`,
      GeneratorHttp.Values.UnsupportedKeyPayload,
    );
    assert.equal(badKeysRes.status, GeneratorHttp.Status.BadRequest);

    const invalidOverrideRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      `${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.Scenario}`,
      { plotIdea: GeneratorHttp.Values.PlotIdea, modelOverride: GeneratorHttp.Values.BadModelId },
    );
    assert.equal(invalidOverrideRes.status, GeneratorHttp.Status.BadRequest);

    const unservedOverrideRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      `${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.Scenario}`,
      { plotIdea: GeneratorHttp.Values.PlotIdea, modelOverride: GeneratorHttp.Values.DeadModelId },
    );
    assert.equal(unservedOverrideRes.status, GeneratorHttp.Status.Conflict);

    const npcGeneratorPath = `${GeneratorHttp.Path.CampaignsBase}/${solo.id}/${GeneratorHttp.Path.GeneratorSegment}/${GeneratorHttp.Path.EncounterNpcs}`;
    const badSlotsStringRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      npcGeneratorPath,
      GeneratorHttp.Values.BadRolledSlotsStringPayload,
    );
    assert.equal(badSlotsStringRes.status, GeneratorHttp.Status.BadRequest);

    const badSlotsNullItemRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      npcGeneratorPath,
      GeneratorHttp.Values.BadRolledSlotsNullItemPayload,
    );
    assert.equal(badSlotsNullItemRes.status, GeneratorHttp.Status.BadRequest);

    context.store.updateSettings({
      models: {
        ...SoloHttp.Models,
        director: GeneratorHttp.Values.EmptyText,
      },
    });
    const blankDirectorRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      `${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.Scenario}`,
      { plotIdea: GeneratorHttp.Values.PlotIdea },
    );
    assert.equal(blankDirectorRes.status, GeneratorHttp.Status.BadRequest);
  });

  it('counts generator routes against the 30/min Llm rate-limit bucket and returns 429 on the 31st request', async () => {
    const context = await startGeneratorServer({
      clientHandlers: Array.from(
        { length: GeneratorHttp.LlmBucketLimit },
        () => ({ text: GeneratorHttp.Xml.Scenario }),
      ),
    });
    const solo = context.store.createCampaign({
      title: GeneratorHttp.Values.SoloTitle,
      campaignType: CampaignType.Solo,
    });

    for (let callIndex = GeneratorHttp.Zero; callIndex < GeneratorHttp.LlmBucketLimit; callIndex += GeneratorHttp.One) {
      const okRes = await requestGeneratorJson(
        context,
        GeneratorHttp.Method.Post,
        `${GeneratorHttp.Path.GeneratorBase}/${GeneratorHttp.Path.Scenario}`,
        { plotIdea: GeneratorHttp.Values.PlotIdea },
      );
      assert.equal(okRes.status, GeneratorHttp.Status.Ok);
    }

    const throttledRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      `${GeneratorHttp.Path.CampaignsBase}/${solo.id}/${GeneratorHttp.Path.GeneratorSegment}/${GeneratorHttp.Path.Glossary}`,
      {},
    );
    assert.equal(throttledRes.status, GeneratorHttp.Status.TooManyRequests);
  });

  it('returns multiline secretPremise when present and empty string when omitted on POST /api/generator/scenario', async () => {
    const context = await startGeneratorServer({
      clientHandlers: [
        { text: GeneratorHttp.Xml.ScenarioWithSecret },
        { text: GeneratorHttp.Xml.Scenario },
      ],
    });
    const scenarioPath = `${GeneratorHttp.Path.GeneratorBase}${GeneratorHttp.Path.Slash}${GeneratorHttp.Path.Scenario}`;

    const withSecretRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      scenarioPath,
      { plotIdea: GeneratorHttp.Values.PlotIdea },
    );
    assert.equal(withSecretRes.status, GeneratorHttp.Status.Ok);
    assert.equal(withSecretRes.json.secretPremise, GeneratorHttp.Values.ScenarioSecretPremise);

    const withoutSecretRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      scenarioPath,
      { plotIdea: GeneratorHttp.Values.PlotIdea },
    );
    assert.equal(withoutSecretRes.status, GeneratorHttp.Status.Ok);
    assert.equal(withoutSecretRes.json.secretPremise, GeneratorHttp.Values.EmptyText);
  });

  it('forwards contentCeiling on POST /api/generator/scenario and rejects invalid contentCeiling with 400', async () => {
    const ceilingHttp = Object.freeze({
      CallIndex: 0,
      RoleSystem: 'system',
      RoleUser: 'user',
      ExpectedCeilingLine: 'CONTENT CEILING: Explicit (world-driven) (explicit_open)',
      ExpectedStyleNotesRule: '<style_notes>Tone, prose style, narrative voice, and pacing only—fit the premise mood and NEVER write content-boundary or explicitness-limit rules (explicitness is governed separately by CONTENT CEILING)</style_notes>',
      InvalidCeilingString: 'invalid_ceiling',
      InvalidCeilingNumber: 42,
    });
    const context = await startGeneratorServer({
      clientHandlers: [{ text: GeneratorHttp.Xml.Scenario }],
    });
    const scenarioPath = `${GeneratorHttp.Path.GeneratorBase}${GeneratorHttp.Path.Slash}${GeneratorHttp.Path.Scenario}`;

    const explicitRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      scenarioPath,
      {
        plotIdea: GeneratorHttp.Values.PlotIdea,
        contentCeiling: ContentCeiling.ExplicitOpen,
      },
    );
    assert.equal(explicitRes.status, GeneratorHttp.Status.Ok);
    const messages = context.calls[ceilingHttp.CallIndex].payload.messages;
    const systemPrompt = messages.find((msg) => msg.role === ceilingHttp.RoleSystem).content;
    const userPrompt = messages.find((msg) => msg.role === ceilingHttp.RoleUser).content;
    assert.equal(userPrompt.includes(ceilingHttp.ExpectedCeilingLine), true);
    assert.equal(systemPrompt.includes(ceilingHttp.ExpectedStyleNotesRule), true);

    const invalidStringRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      scenarioPath,
      {
        plotIdea: GeneratorHttp.Values.PlotIdea,
        contentCeiling: ceilingHttp.InvalidCeilingString,
      },
    );
    assert.equal(invalidStringRes.status, GeneratorHttp.Status.BadRequest);

    const invalidTypeRes = await requestGeneratorJson(
      context,
      GeneratorHttp.Method.Post,
      scenarioPath,
      {
        plotIdea: GeneratorHttp.Values.PlotIdea,
        contentCeiling: ceilingHttp.InvalidCeilingNumber,
      },
    );
    assert.equal(invalidTypeRes.status, GeneratorHttp.Status.BadRequest);
  });
});

describe('Duplicate character name HTTP guards', () => {
  const NameHttp = Object.freeze({
    MemoryDb: ':memory:',
    ApiKey: 'sk-test-name-guard-key',
    CampaignAlpha: 'Alpha Keep',
    CampaignBeta: 'Beta Harbor',
    LyraSlug: 'lyra',
    LyraName: 'Lyra Vance',
    LyraPaddedName: '  Lyra Vance  ',
    LyraLowerName: 'lyra vance',
    LyraDupSlug: 'lyra_dup',
    LyraLowerSlug: 'lyra_lower',
    LyraBetaSlug: 'lyra_beta',
    BramSlug: 'bram',
    BramName: 'Bram',
    BramLowerName: 'bram',
    ArchivedSlug: 'tessa',
    ArchivedName: 'Tessa',
    DuplicateLyraMessage: 'A character named Lyra Vance already exists in Alpha Keep.',
    DuplicateTessaMessage: 'A character named Tessa already exists in Alpha Keep.',
    MethodPost: 'POST',
    MethodPatch: 'PATCH',
    OriginHeader: 'origin',
    CsrfHeader: 'x-worlds-csrf',
    ContentTypeHeader: 'content-type',
    JsonMime: 'application/json',
    StatusOk: 200,
    StatusCreated: 201,
    StatusConflict: 409,
    CampaignsPath: '/api/campaigns',
    CharactersSegment: 'characters',
  });

  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @returns {Promise<{store: SqliteStore, started: {url: string, csrfToken: string}, headers: Record<string, string>}>}
   * @throws {Error}
   */
  async function startNameGuardServer() {
    const env = createTempEnvironment({ envApiKey: NameHttp.ApiKey });
    const store = new SqliteStore(NameHttp.MemoryDb);
    const { client } = createScriptedOpenRouterClient([], { store });
    const fake = createFakeModelCatalog();
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      [NameHttp.OriginHeader]: started.url,
      [NameHttp.CsrfHeader]: started.csrfToken,
      [NameHttp.ContentTypeHeader]: NameHttp.JsonMime,
    };
    return { store, started, headers };
  }

  it('returns 409 with exact message on POST and PATCH when matching active or archived character name', async () => {
    const { store, started, headers } = await startNameGuardServer();
    const alpha = store.createCampaign({ title: NameHttp.CampaignAlpha });
    const beta = store.createCampaign({ title: NameHttp.CampaignBeta });

    const lyra = store.createCharacter(alpha.id, {
      slug: NameHttp.LyraSlug,
      name: NameHttp.LyraName,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Plum,
    });
    const bram = store.createCharacter(alpha.id, {
      slug: NameHttp.BramSlug,
      name: NameHttp.BramName,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Sage,
    });
    store.createCharacter(alpha.id, {
      slug: NameHttp.ArchivedSlug,
      name: NameHttp.ArchivedName,
      archived: true,
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Slate,
    });

    const baseCharsUrl = `${started.url}${NameHttp.CampaignsPath}/${alpha.id}/${NameHttp.CharactersSegment}`;

    const postActiveDup = await fetch(baseCharsUrl, {
      method: NameHttp.MethodPost,
      headers,
      body: JSON.stringify({
        slug: NameHttp.LyraDupSlug,
        name: NameHttp.LyraPaddedName,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Teal,
      }),
    });
    assert.equal(postActiveDup.status, NameHttp.StatusConflict);
    assert.equal((await postActiveDup.json()).error, NameHttp.DuplicateLyraMessage);

    const postArchivedDup = await fetch(baseCharsUrl, {
      method: NameHttp.MethodPost,
      headers,
      body: JSON.stringify({
        slug: NameHttp.LyraDupSlug,
        name: NameHttp.ArchivedName,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Teal,
      }),
    });
    assert.equal(postArchivedDup.status, NameHttp.StatusConflict);
    assert.equal((await postArchivedDup.json()).error, NameHttp.DuplicateTessaMessage);

    const patchActiveDup = await fetch(`${baseCharsUrl}/${bram.id}`, {
      method: NameHttp.MethodPatch,
      headers,
      body: JSON.stringify({ name: NameHttp.LyraPaddedName }),
    });
    assert.equal(patchActiveDup.status, NameHttp.StatusConflict);
    assert.equal((await patchActiveDup.json()).error, NameHttp.DuplicateLyraMessage);

    const patchArchivedDup = await fetch(`${baseCharsUrl}/${bram.id}`, {
      method: NameHttp.MethodPatch,
      headers,
      body: JSON.stringify({ name: NameHttp.ArchivedName }),
    });
    assert.equal(patchArchivedDup.status, NameHttp.StatusConflict);
    assert.equal((await patchArchivedDup.json()).error, NameHttp.DuplicateTessaMessage);

    const selfPatch = await fetch(`${baseCharsUrl}/${lyra.id}`, {
      method: NameHttp.MethodPatch,
      headers,
      body: JSON.stringify({ name: NameHttp.LyraPaddedName }),
    });
    assert.equal(selfPatch.status, NameHttp.StatusOk);

    const postDifferentCase = await fetch(baseCharsUrl, {
      method: NameHttp.MethodPost,
      headers,
      body: JSON.stringify({
        slug: NameHttp.LyraLowerSlug,
        name: NameHttp.LyraLowerName,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      }),
    });
    assert.equal(postDifferentCase.status, NameHttp.StatusCreated);

    const patchDifferentCase = await fetch(`${baseCharsUrl}/${bram.id}`, {
      method: NameHttp.MethodPatch,
      headers,
      body: JSON.stringify({ name: NameHttp.BramLowerName }),
    });
    assert.equal(patchDifferentCase.status, NameHttp.StatusOk);

    const postOtherCampaign = await fetch(
      `${started.url}${NameHttp.CampaignsPath}/${beta.id}/${NameHttp.CharactersSegment}`,
      {
        method: NameHttp.MethodPost,
        headers,
        body: JSON.stringify({
          slug: NameHttp.LyraBetaSlug,
          name: NameHttp.LyraName,
          tier: CharacterTier.Main,
          avatarToken: AvatarToken.Plum,
        }),
      },
    );
    assert.equal(postOtherCampaign.status, NameHttp.StatusCreated);
  });
});

describe('Per-slot sampling HTTP settings API', () => {
  const SamplingHttp = Object.freeze({
    ApiKey: 'sk-test-sampling-http',
    ExpectedDefaults: Object.freeze({
      director: Object.freeze({
        temperature: 0.3,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
      composer: Object.freeze({
        temperature: 0.7,
        minP: 0.06,
        frequencyPenalty: 0.15,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.Minimal,
      }),
      main: Object.freeze({
        temperature: 0.7,
        minP: 0.06,
        frequencyPenalty: 0.15,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.Minimal,
      }),
      recurring: Object.freeze({
        temperature: 0.7,
        minP: 0.06,
        frequencyPenalty: 0.15,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.None,
      }),
      scribe: Object.freeze({
        temperature: 0.2,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
      pedant: Object.freeze({
        temperature: 0.2,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.None,
      }),
      muse: Object.freeze({
        temperature: 0.7,
        minP: 0.06,
        frequencyPenalty: 0.15,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.Minimal,
      }),
      bookPass: Object.freeze({
        temperature: 0.2,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Low,
      }),
      brainRound: Object.freeze({
        temperature: 0.3,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
      proseFallback: Object.freeze({
        temperature: 0.7,
        minP: 0.06,
        frequencyPenalty: 0.15,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.Minimal,
      }),
      logicFallback: Object.freeze({
        temperature: 0.3,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
    }),
    PartialPatch: Object.freeze({
      sampling: Object.freeze({
        composer: Object.freeze({ temperature: 0.85 }),
        director: Object.freeze({ minP: 0.04 }),
      }),
    }),
    ClearPatch: Object.freeze({
      sampling: Object.freeze({
        composer: Object.freeze({ minP: null }),
      }),
    }),
    UpdatedComposerTemp: 0.85,
    UpdatedDirectorMinP: 0.04,
    CsrfHeader: 'x-worlds-csrf',
    ContentTypeHeader: 'content-type',
    JsonMime: 'application/json',
    InvalidPayloads: Object.freeze([
      { sampling: null },
      { sampling: { unknownSlot: { temperature: 0.5 } } },
      { sampling: { composer: { topP: 0.9 } } },
      { sampling: { composer: { temperature: 2.5 } } },
      { sampling: { composer: { temperature: -0.1 } } },
      { sampling: { composer: { minP: 1.2 } } },
      { sampling: { composer: { minP: -0.05 } } },
      { sampling: { composer: { minP: '0.06' } } },
    ]),
  });

  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  it('returns sampling defaults on GET /api/settings, saves partial/null updates, and rejects invalid sampling with 400', async () => {
    const env = createTempEnvironment({ envApiKey: SamplingHttp.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const { client } = createScriptedOpenRouterClient([], {
      store,
      apiKeyProvider: () => SamplingHttp.ApiKey,
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      origin: started.url,
      [SamplingHttp.CsrfHeader]: started.csrfToken,
      [SamplingHttp.ContentTypeHeader]: SamplingHttp.JsonMime,
    };

    const initialRes = await fetch(`${started.url}${BrainHttp.SettingsPath}`);
    assert.equal(initialRes.status, BrainHttp.Status.Ok);
    const initialJson = await initialRes.json();
    assert.deepEqual(initialJson.sampling, SamplingHttp.ExpectedDefaults);

    const partialRes = await fetch(`${started.url}${BrainHttp.SettingsPath}`, {
      method: BrainHttp.MethodPut,
      headers,
      body: JSON.stringify(SamplingHttp.PartialPatch),
    });
    assert.equal(partialRes.status, BrainHttp.Status.Ok);
    const partialJson = await partialRes.json();
    assert.equal(partialJson.sampling.composer.temperature, SamplingHttp.UpdatedComposerTemp);
    assert.equal(partialJson.sampling.composer.minP, SamplingHttp.ExpectedDefaults.composer.minP);
    assert.equal(partialJson.sampling.director.temperature, SamplingHttp.ExpectedDefaults.director.temperature);
    assert.equal(partialJson.sampling.director.minP, SamplingHttp.UpdatedDirectorMinP);
    assert.deepEqual(partialJson.sampling.main, SamplingHttp.ExpectedDefaults.main);

    const clearRes = await fetch(`${started.url}${BrainHttp.SettingsPath}`, {
      method: BrainHttp.MethodPut,
      headers,
      body: JSON.stringify(SamplingHttp.ClearPatch),
    });
    assert.equal(clearRes.status, BrainHttp.Status.Ok);
    const clearJson = await clearRes.json();
    assert.equal(clearJson.sampling.composer.temperature, SamplingHttp.UpdatedComposerTemp);
    assert.equal(clearJson.sampling.composer.minP, null);

    for (const invalidPayload of SamplingHttp.InvalidPayloads) {
      const badRes = await fetch(`${started.url}${BrainHttp.SettingsPath}`, {
        method: BrainHttp.MethodPut,
        headers,
        body: JSON.stringify(invalidPayload),
      });
      assert.equal(badRes.status, BrainHttp.Status.BadRequest);
    }

    const afterBadRes = await fetch(`${started.url}${BrainHttp.SettingsPath}`);
    assert.equal(afterBadRes.status, BrainHttp.Status.Ok);
    const afterBadJson = await afterBadRes.json();
    assert.deepEqual(afterBadJson.sampling, clearJson.sampling);
  });
});

const PER_CAMPAIGN_HTTP_SUITE = Object.freeze({
  ApiKey: 'sk-test-per-campaign-http',
  CampaignsPath: '/api/campaigns',
  WizardPath: '/api/campaigns/from-wizard',
  OpenRouterPrefix: 'https://openrouter.ai/',
  EndpointsSuffix: '/endpoints',
  FetchMethodName: 'fetch',
  EmptyModelsListJson: '{"data":[]}',
  EndpointServedJson: '{"data":{"endpoints":[{"name":"Provider"}]}}',
  EndpointEmptyJson: '{"data":{"endpoints":[]}}',
  PathSeparator: '/',
  TurnsSegment: 'turns',
  GenerateGlossarySuffix: '/generator/glossary',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  MethodGet: 'GET',
  WarningsKey: 'warnings',
  StatusOk: 200,
  StatusCreated: 201,
  StatusBadRequest: 400,
  StatusConflict: 409,
  Zero: 0,
  One: 1,
  BulkCount: 55,
  LastBulkIndex: 54,
  BulkPrefix: 'Bulk Campaign ',
  GlobalDirector: 'ok/global-dir',
  OkDirector: 'ok/camp-dir',
  OkComposer: 'ok/camp-comp',
  FlakyDirector: 'flaky/camp-dir',
  DeadDirector: 'dead/unserved-dir',
  UnlistedPastFiftyModel: 'custom/past-fifty-model',
  CampaignATitle: 'HTTP Alpha',
  CampaignBTitle: 'HTTP Beta',
  WizardTitle: 'HTTP Wizard',
  BadTurnStopped: 'stopped',
  TurnText: 'Hello there.',
  FrostSlug: 'frost',
  FrostName: 'Frost',
  GlossaryXml: '<entry term="Tide Bell" aliases="" always_active="no">Harbor warning bell.</entry>',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  DirectorPromptText: 'Focus on salvage.',
  GlobalSampling: Object.freeze({
    director: Object.freeze({
      temperature: 0.3,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
  }),
  CampaignASampling: Object.freeze({
    director: Object.freeze({
      temperature: 0.15,
      minP: 0.04,
      frequencyPenalty: 0.25,
      presencePenalty: -0.1,
      reasoning: ReasoningEffort.Low,
    }),
  }),
  CampaignBSampling: Object.freeze({
    director: Object.freeze({
      temperature: 0.9,
      minP: 0.12,
      frequencyPenalty: 0,
      presencePenalty: 0.4,
      reasoning: ReasoningEffort.Medium,
    }),
  }),
  BadModelPayloads: Object.freeze([
    Object.freeze({ models: null }),
    Object.freeze({ models: [] }),
    Object.freeze({ models: { unknownSlot: 'ok/global-dir' } }),
    Object.freeze({ models: { director: 123 } }),
    Object.freeze({ models: { director: 'dead/unserved-dir' } }),
    Object.freeze({ sampling: { director: { temperature: 9 } } }),
  ]),
});

describe('Per-campaign models and sampling HTTP API', () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {{clientHandlers?: Array<unknown>}} [options]
   * @returns {Promise<{store: SqliteStore, started: {url: string, csrfToken: string}, headers: Record<string, string>, fake: ReturnType<typeof createFakeModelCatalog>, calls: Array<object>}>}
   * @throws {Error}
   */
  async function startPerCampaignServer({ clientHandlers = [] } = {}) {
    const suite = PER_CAMPAIGN_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.GlobalDirector,
        composer: suite.OkComposer,
        main: suite.OkComposer,
        recurring: suite.OkComposer,
        scribe: suite.OkComposer,
        brainRound: suite.OkComposer,
      },
      sampling: suite.GlobalSampling,
      pedantEnabled: false,
    });
    const { client, calls } = createScriptedOpenRouterClient(clientHandlers, { store });
    const fake = createFakeModelCatalog({
      modelIds: [suite.GlobalDirector, suite.OkDirector, suite.OkComposer, suite.DeadDirector, suite.FlakyDirector],
      /**
       * @param {string} modelId
       * @returns {Response | undefined}
       */
      answerProvider: (modelId) => {
        if (modelId === suite.DeadDirector) {
          return emptyEndpointsResponse();
        }
        if (modelId === suite.FlakyDirector) {
          return serverErrorResponse();
        }
        return undefined;
      },
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };
    return { store, started, headers, fake, calls };
  }

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} method
   * @param {string} routePath
   * @param {unknown} [body]
   * @returns {Promise<{status: number, json: any}>}
   * @throws {Error}
   * @throws {SyntaxError}
   */
  async function sendJson(context, method, routePath, body = undefined) {
    const response = await fetch(`${context.started.url}${routePath}`, {
      method,
      headers: context.headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, json: await response.json() };
  }

  it('supports POST, wizard, and PATCH per-campaign models/sampling, diffs against campaign models, rejects bad payloads, and skips idle lock', async () => {
    const suite = PER_CAMPAIGN_HTTP_SUITE;
    const gate = createGate();
    const directorStarted = createGate();
    const context = await startPerCampaignServer({
      clientHandlers: [
        async () => {
          directorStarted.open();
          await gate.promise;
          return new Response(
            JSON.stringify({ error: { message: suite.BadTurnStopped } }),
            { status: suite.StatusBadRequest },
          );
        },
      ],
    });
    await context.fake.catalog.listModels();

    const createBad = await sendJson(context, suite.MethodPost, suite.CampaignsPath, {
      title: suite.CampaignATitle,
      models: { director: suite.DeadDirector },
    });
    assert.equal(createBad.status, suite.StatusBadRequest);

    const wizardBad = await sendJson(context, suite.MethodPost, suite.WizardPath, {
      title: suite.WizardTitle,
      models: { director: suite.DeadDirector },
    });
    assert.equal(wizardBad.status, suite.StatusBadRequest);
    assert.equal(context.store.listCampaigns().total, suite.Zero);

    const createdA = await sendJson(context, suite.MethodPost, suite.CampaignsPath, {
      title: suite.CampaignATitle,
      models: { director: suite.FlakyDirector },
      sampling: suite.CampaignASampling,
    });
    assert.equal(createdA.status, suite.StatusCreated);
    assert.equal(createdA.json.models.director, suite.FlakyDirector);
    assert.deepEqual(createdA.json.sampling.director, suite.CampaignASampling.director);
    assert.equal(createdA.json.warnings.length > suite.Zero, true);

    const wizardB = await sendJson(context, suite.MethodPost, suite.WizardPath, {
      title: suite.WizardTitle,
      models: { director: suite.OkDirector },
      sampling: suite.CampaignBSampling,
    });
    assert.equal(wizardB.status, suite.StatusCreated);
    assert.equal(wizardB.json.campaign.models.director, suite.OkDirector);
    assert.deepEqual(wizardB.json.campaign.sampling.director, suite.CampaignBSampling.director);
    assert.equal(Array.isArray(wizardB.json.warnings), true);

    const samplingOnlyPatch = await sendJson(
      context,
      suite.MethodPatch,
      `${suite.CampaignsPath}${suite.PathSeparator}${createdA.json.id}`,
      { sampling: suite.CampaignBSampling },
    );
    assert.equal(samplingOnlyPatch.status, suite.StatusOk);
    assert.equal(Object.hasOwn(samplingOnlyPatch.json, suite.WarningsKey), false);
    assert.deepEqual(samplingOnlyPatch.json.sampling.director, suite.CampaignBSampling.director);
    assert.deepEqual(context.store.getSettings().sampling.director, suite.GlobalSampling.director);

    for (const badPayload of suite.BadModelPayloads) {
      const rejected = await sendJson(
        context,
        suite.MethodPatch,
        `${suite.CampaignsPath}${suite.PathSeparator}${createdA.json.id}`,
        badPayload,
      );
      assert.equal(rejected.status, suite.StatusBadRequest);
    }
    assert.equal(context.store.getCampaign(createdA.json.id).models.director, suite.FlakyDirector);

    context.store.updateCampaign(createdA.json.id, { models: { director: suite.DeadDirector } });
    const requestsBeforeUnchanged = context.fake.providerRequests.length;
    const unchangedDeadOnCampaign = await sendJson(
      context,
      suite.MethodPatch,
      `${suite.CampaignsPath}${suite.PathSeparator}${createdA.json.id}`,
      { models: { director: suite.DeadDirector, composer: suite.OkComposer } },
    );
    assert.equal(unchangedDeadOnCampaign.status, suite.StatusOk);
    assert.equal(context.fake.providerRequests.length, requestsBeforeUnchanged);

    context.store.updateCampaign(createdA.json.id, { models: { director: suite.OkDirector } });
    const frost = context.store.createCharacter(createdA.json.id, {
      slug: suite.FrostSlug,
      name: suite.FrostName,
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Slate,
    });
    context.store.updateCampaign(createdA.json.id, {
      playerCharacterId: frost.id,
      sceneState: {
        ...context.store.getCampaign(createdA.json.id).sceneState,
        presentIds: [frost.id],
      },
    });
    const inFlightTurn = fetch(
      `${context.started.url}${suite.CampaignsPath}${suite.PathSeparator}${createdA.json.id}${suite.PathSeparator}${suite.TurnsSegment}`,
      {
        method: suite.MethodPost,
        headers: context.headers,
        body: JSON.stringify({ text: suite.TurnText, mode: TurnMode.Normal }),
      },
    );
    await directorStarted.promise;

    const busyModelPatch = await sendJson(
      context,
      suite.MethodPatch,
      `${suite.CampaignsPath}${suite.PathSeparator}${createdA.json.id}`,
      { models: { composer: suite.OkComposer }, sampling: suite.CampaignASampling },
    );
    assert.equal(busyModelPatch.status, suite.StatusOk);
    assert.deepEqual(busyModelPatch.json.sampling.director, suite.CampaignASampling.director);

    gate.open();
    const turnResponse = await inFlightTurn;
    await turnResponse.text();
  });

  it('scopes campaign generator routes to the campaign director model and includes campaigns past row 50 in catalog provider', async (testContext) => {
    const suite = PER_CAMPAIGN_HTTP_SUITE;
    const context = await startPerCampaignServer({
      clientHandlers: [{ text: suite.GlossaryXml }],
    });
    await context.fake.catalog.listModels();

    const deadCampaign = context.store.createCampaign({
      title: suite.CampaignATitle,
      models: { director: suite.DeadDirector },
    });
    const blockedGenerator = await sendJson(
      context,
      suite.MethodPost,
      `${suite.CampaignsPath}${suite.PathSeparator}${deadCampaign.id}${suite.GenerateGlossarySuffix}`,
      { guidance: suite.DirectorPromptText },
    );
    assert.equal(blockedGenerator.status, suite.StatusConflict);

    const okCampaign = context.store.createCampaign({
      title: suite.CampaignBTitle,
      models: { director: suite.OkDirector },
      sampling: suite.CampaignASampling,
    });
    const okGenerator = await sendJson(
      context,
      suite.MethodPost,
      `${suite.CampaignsPath}${suite.PathSeparator}${okCampaign.id}${suite.GenerateGlossarySuffix}`,
      { guidance: suite.DirectorPromptText },
    );
    assert.equal(okGenerator.status, suite.StatusOk);
    assert.equal(context.calls.length, suite.One);
    assert.equal(context.calls[suite.Zero].payload.model, suite.OkDirector);
    assert.equal(context.calls[suite.Zero].payload.temperature, suite.CampaignASampling.director.temperature);
    assert.equal(context.calls[suite.Zero].payload.min_p, suite.CampaignASampling.director.minP);

    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const bulkStore = new SqliteStore(env.config.dbPath);
    for (let index = suite.Zero; index < suite.BulkCount; index += suite.One) {
      const models = index === suite.LastBulkIndex
        ? { director: suite.UnlistedPastFiftyModel }
        : undefined;
      bulkStore.createCampaign({
        title: `${suite.BulkPrefix}${index}`,
        models,
      });
    }
    const fetchedUrls = [];
    const originalFetch = globalThis.fetch;
    testContext.mock.method(
      globalThis,
      suite.FetchMethodName,
      /**
       * @param {string | URL | Request} input
       * @param {RequestInit} [init]
       * @returns {Promise<Response>}
       * @throws {Error}
       */
      async (input, init) => {
        const url = String(input);
        if (url.startsWith(suite.OpenRouterPrefix)) {
          fetchedUrls.push(url);
          if (url.endsWith(suite.EndpointsSuffix)) {
            const payload = url.includes(suite.UnlistedPastFiftyModel)
              ? suite.EndpointServedJson
              : suite.EndpointEmptyJson;
            return new Response(payload, {
              status: suite.StatusOk,
              headers: { [suite.ContentTypeHeader]: suite.JsonMime },
            });
          }
          return new Response(suite.EmptyModelsListJson, {
            status: suite.StatusOk,
            headers: { [suite.ContentTypeHeader]: suite.JsonMime },
          });
        }
        return originalFetch(input, init);
      },
    );
    const bulkServer = await WorldsServer.create({
      config: env.config,
      store: bulkStore,
      publicDir: env.publicDir,
    });
    cleanups.push(async () => {
      await bulkServer.stop();
      bulkStore.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    await bulkServer.modelCatalog.listModels({ refresh: true });
    assert.equal(
      fetchedUrls.some((url) => url.includes(suite.UnlistedPastFiftyModel)),
      true,
    );
    assert.equal(
      bulkServer.modelCatalog.modelStatus(suite.UnlistedPastFiftyModel),
      ModelAvailability.Served,
    );
  });
});

const DISMISS_ALL_FINDINGS_HTTP_SUITE = Object.freeze({
  SuiteName: 'POST /api/campaigns/:id/findings/dismiss-all HTTP API',
  TestHappyAndGuards: 'dismisses open findings with empty or {} body, enforces CSRF/method/body/campaign-type/404/409, and works via WorldsApi',
  ApiKey: 'sk-test-dismiss-all-http',
  OkDirector: 'ok/camp-dir',
  OkComposer: 'ok/camp-comp',
  BadTurnStopped: 'stopped',
  CampaignsPath: '/api/campaigns',
  TurnsSegment: 'turns',
  DismissAllSuffix: '/findings/dismiss-all',
  FindingsSuffix: '/findings?status=open',
  MissingCampaignId: 'missing-campaign-id',
  PathSeparator: '/',
  MethodGet: 'GET',
  MethodPost: 'POST',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  ContentTypeUpperHeader: 'Content-Type',
  JsonMime: 'application/json',
  EmptyJsonText: '{}',
  MalformedJsonText: '{',
  ExtraKeyPayload: Object.freeze({ extra: true }),
  EnsembleTitle: 'Dismiss All Ensemble',
  SoloTitle: 'Dismiss All Solo',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan',
  UserText: 'Ask about the bell.',
  AssistantText: 'The bell stays silent.',
  NarratorName: 'Narrator',
  Location: 'Quay',
  TimeLabel: 'Evening',
  SummaryOne: 'Open finding one.',
  SummaryTwo: 'Open finding two.',
  SummaryThree: 'Open finding three.',
  SummaryFour: 'Open finding four.',
  SummaryRuled: 'Ruled finding.',
  Zero: 0,
  One: 1,
  Two: 2,
  Status: Object.freeze({
    Ok: 200,
    BadRequest: 400,
    Forbidden: 403,
    NotFound: 404,
    MethodNotAllowed: 405,
    Conflict: 409,
  }),
});

describe(DISMISS_ALL_FINDINGS_HTTP_SUITE.SuiteName, () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  it(DISMISS_ALL_FINDINGS_HTTP_SUITE.TestHappyAndGuards, async () => {
    const suite = DISMISS_ALL_FINDINGS_HTTP_SUITE;
    const gate = createGate();
    const directorStarted = createGate();
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.OkDirector,
        composer: suite.OkComposer,
        main: suite.OkComposer,
        recurring: suite.OkComposer,
        scribe: suite.OkComposer,
        brainRound: suite.OkComposer,
      },
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient([
      async () => {
        directorStarted.open();
        await gate.promise;
        return new Response(
          JSON.stringify({ error: { message: suite.BadTurnStopped } }),
          { status: suite.Status.BadRequest },
        );
      },
    ], { store });
    const fake = createFakeModelCatalog({
      modelIds: [suite.OkDirector, suite.OkComposer],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const authHeaders = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
    };
    const jsonHeaders = {
      ...authHeaders,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };

    const ensembleCampaign = store.createCampaign({
      title: suite.EnsembleTitle,
      campaignType: CampaignType.Ensemble,
    });
    const player = store.createCharacter(ensembleCampaign.id, {
      slug: suite.PlayerSlug,
      name: suite.PlayerName,
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Slate,
    });
    store.updateCampaign(ensembleCampaign.id, {
      playerCharacterId: player.id,
      sceneState: {
        ...store.getCampaign(ensembleCampaign.id).sceneState,
        presentIds: [player.id],
      },
    });
    const soloCampaign = store.createCampaign({
      title: suite.SoloTitle,
      campaignType: CampaignType.Solo,
    });

    const pair = store.commitTurnPair({
      campaignId: ensembleCampaign.id,
      userTurn: { mode: TurnMode.Normal, rawText: suite.UserText },
      userBeat: { speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.UserText },
      assistantTurn: { mode: TurnMode.Normal, rawText: suite.AssistantText },
      assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.AssistantText }],
      nextSceneState: {
        sceneNumber: suite.One,
        day: suite.One,
        timeLabel: suite.TimeLabel,
        location: suite.Location,
        sceneType: SceneType.Public,
        presentIds: [player.id],
        remoteIds: [],
        offscreenNotes: {},
        activeWalkOns: [],
      },
    });
    const inserted = store.insertFindings(ensembleCampaign.id, pair.assistantTurn.id, [
      { kind: FindingKind.Contradiction, summary: suite.SummaryOne },
      { kind: FindingKind.NameMismatch, summary: suite.SummaryTwo },
      { kind: FindingKind.Contradiction, summary: suite.SummaryRuled },
    ]);
    store.resolveFinding(ensembleCampaign.id, inserted[suite.Two].id, FindingStatus.Ruled);

    const dismissUrl = `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${ensembleCampaign.id}${suite.DismissAllSuffix}`;

    const getRes = await fetch(dismissUrl);
    assert.equal(getRes.status, suite.Status.MethodNotAllowed);

    const noCsrfRes = await fetch(dismissUrl, {
      method: suite.MethodPost,
      headers: { [suite.OriginHeader]: started.url },
    });
    assert.equal(noCsrfRes.status, suite.Status.Forbidden);

    const extraKeyRes = await fetch(dismissUrl, {
      method: suite.MethodPost,
      headers: jsonHeaders,
      body: JSON.stringify(suite.ExtraKeyPayload),
    });
    assert.equal(extraKeyRes.status, suite.Status.BadRequest);

    const badJsonRes = await fetch(dismissUrl, {
      method: suite.MethodPost,
      headers: jsonHeaders,
      body: suite.MalformedJsonText,
    });
    assert.equal(badJsonRes.status, suite.Status.BadRequest);

    const soloRes = await fetch(
      `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${soloCampaign.id}${suite.DismissAllSuffix}`,
      { method: suite.MethodPost, headers: authHeaders },
    );
    assert.equal(soloRes.status, suite.Status.BadRequest);

    const missingRes = await fetch(
      `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${suite.MissingCampaignId}${suite.DismissAllSuffix}`,
      { method: suite.MethodPost, headers: authHeaders },
    );
    assert.equal(missingRes.status, suite.Status.NotFound);

    const emptyBodyRes = await fetch(dismissUrl, {
      method: suite.MethodPost,
      headers: authHeaders,
    });
    assert.equal(emptyBodyRes.status, suite.Status.Ok);
    assert.deepEqual(await emptyBodyRes.json(), { dismissed: suite.Two });

    const secondEmptyRes = await fetch(dismissUrl, {
      method: suite.MethodPost,
      headers: authHeaders,
    });
    assert.equal(secondEmptyRes.status, suite.Status.Ok);
    assert.deepEqual(await secondEmptyRes.json(), { dismissed: suite.Zero });

    store.insertFindings(ensembleCampaign.id, pair.assistantTurn.id, [
      { kind: FindingKind.Contradiction, summary: suite.SummaryThree },
    ]);
    const emptyJsonRes = await fetch(dismissUrl, {
      method: suite.MethodPost,
      headers: jsonHeaders,
      body: suite.EmptyJsonText,
    });
    assert.equal(emptyJsonRes.status, suite.Status.Ok);
    assert.deepEqual(await emptyJsonRes.json(), { dismissed: suite.One });

    store.insertFindings(ensembleCampaign.id, pair.assistantTurn.id, [
      { kind: FindingKind.Contradiction, summary: suite.SummaryFour },
    ]);
    const apiObservedInits = [];
    const apiClient = new WorldsApi({
      baseUrl: started.url,
      csrfToken: started.csrfToken,
      /**
       * @param {string | URL | Request} requestUrl
       * @param {RequestInit} requestInit
       * @returns {Promise<Response>}
       * @throws {Error}
       */
      fetchImpl: async (requestUrl, requestInit) => {
        apiObservedInits.push(requestInit);
        return await fetch(requestUrl, {
          ...requestInit,
          headers: { ...requestInit.headers, [suite.OriginHeader]: started.url },
        });
      },
    });
    const apiResult = await apiClient.dismissAllFindings(ensembleCampaign.id);
    assert.deepEqual(apiResult, { dismissed: suite.One });
    assert.equal(apiObservedInits[suite.Zero].body, undefined);
    assert.equal(Object.hasOwn(apiObservedInits[suite.Zero].headers, suite.ContentTypeHeader), false);
    assert.equal(Object.hasOwn(apiObservedInits[suite.Zero].headers, suite.ContentTypeUpperHeader), false);

    const openListRes = await fetch(
      `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${ensembleCampaign.id}${suite.FindingsSuffix}`,
    );
    assert.equal(openListRes.status, suite.Status.Ok);
    assert.equal((await openListRes.json()).total, suite.Zero);

    const inFlightTurn = fetch(
      `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${ensembleCampaign.id}${suite.PathSeparator}${suite.TurnsSegment}`,
      {
        method: suite.MethodPost,
        headers: jsonHeaders,
        body: JSON.stringify({ text: suite.UserText, mode: TurnMode.Normal }),
      },
    );
    await directorStarted.promise;

    const busyRes = await fetch(dismissUrl, {
      method: suite.MethodPost,
      headers: authHeaders,
    });
    assert.equal(busyRes.status, suite.Status.Conflict);

    gate.open();
    const turnResponse = await inFlightTurn;
    await turnResponse.text();
  });
});

const SECRET_PREMISE_HTTP_SUITE = Object.freeze({
  SuiteName: 'Campaign secretPremise HTTP API',
  TestRoundTripAndValidation: 'accepts and persists secretPremise on POST, wizard, and PATCH, and returns 400 on non-string values',
  ApiKey: 'sk-test-secret-premise-http',
  OkDirector: 'ok/camp-dir',
  OkComposer: 'ok/camp-comp',
  CampaignsPath: '/api/campaigns',
  WizardPath: '/api/campaigns/from-wizard',
  PathSeparator: '/',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  CampaignTitle: 'Secret Premise Campaign',
  WizardTitle: 'Secret Premise Wizard',
  PublicPremise: 'Public harbor docks.',
  InitialSecretPremise: 'Hidden smugglers tunnel.\nLine two.',
  PatchedSecretPremise: 'Updated secret premise.',
  WizardSecretPremise: 'Wizard hidden truth.\nSecond line.',
  Zero: 0,
  InvalidSecretPremises: Object.freeze([42, null, Object.freeze({ nested: true }), Object.freeze(['a'])]),
  Status: Object.freeze({
    Ok: 200,
    Created: 201,
    BadRequest: 400,
  }),
});

describe(SECRET_PREMISE_HTTP_SUITE.SuiteName, () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} method
   * @param {string} routePath
   * @param {unknown} payload
   * @returns {Promise<{status: number, json: Record<string, unknown>}>}
   * @throws {Error}
   */
  async function sendJsonRequest(context, method, routePath, payload) {
    const response = await fetch(`${context.started.url}${routePath}`, {
      method,
      headers: context.headers,
      body: JSON.stringify(payload),
    });
    return { status: response.status, json: await response.json() };
  }

  it(SECRET_PREMISE_HTTP_SUITE.TestRoundTripAndValidation, async () => {
    const suite = SECRET_PREMISE_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.OkDirector,
        composer: suite.OkComposer,
        main: suite.OkComposer,
        recurring: suite.OkComposer,
        scribe: suite.OkComposer,
        brainRound: suite.OkComposer,
      },
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient([], { store });
    const fake = createFakeModelCatalog({
      modelIds: [suite.OkDirector, suite.OkComposer],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const context = {
      started,
      headers: {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      },
    };

    const created = await sendJsonRequest(context, suite.MethodPost, suite.CampaignsPath, {
      title: suite.CampaignTitle,
      premise: suite.PublicPremise,
      secretPremise: suite.InitialSecretPremise,
    });
    assert.equal(created.status, suite.Status.Created);
    assert.equal(created.json.secretPremise, suite.InitialSecretPremise);
    assert.equal(store.getCampaign(created.json.id).secretPremise, suite.InitialSecretPremise);

    const patchPath = `${suite.CampaignsPath}${suite.PathSeparator}${created.json.id}`;
    const patched = await sendJsonRequest(context, suite.MethodPatch, patchPath, {
      secretPremise: suite.PatchedSecretPremise,
    });
    assert.equal(patched.status, suite.Status.Ok);
    assert.equal(patched.json.secretPremise, suite.PatchedSecretPremise);
    assert.equal(store.getCampaign(created.json.id).secretPremise, suite.PatchedSecretPremise);

    const wizardCreated = await sendJsonRequest(context, suite.MethodPost, suite.WizardPath, {
      title: suite.WizardTitle,
      premise: suite.PublicPremise,
      secretPremise: suite.WizardSecretPremise,
    });
    assert.equal(wizardCreated.status, suite.Status.Created);
    assert.equal(wizardCreated.json.campaign.secretPremise, suite.WizardSecretPremise);
    assert.equal(store.getCampaign(wizardCreated.json.campaign.id).secretPremise, suite.WizardSecretPremise);

    const campaignCountBeforeBad = store.listCampaigns().total;
    for (const badSecret of suite.InvalidSecretPremises) {
      const badCreate = await sendJsonRequest(context, suite.MethodPost, suite.CampaignsPath, {
        title: suite.CampaignTitle,
        secretPremise: badSecret,
      });
      assert.equal(badCreate.status, suite.Status.BadRequest);

      const badPatch = await sendJsonRequest(context, suite.MethodPatch, patchPath, {
        secretPremise: badSecret,
      });
      assert.equal(badPatch.status, suite.Status.BadRequest);

      const badWizard = await sendJsonRequest(context, suite.MethodPost, suite.WizardPath, {
        title: suite.WizardTitle,
        secretPremise: badSecret,
      });
      assert.equal(badWizard.status, suite.Status.BadRequest);
    }
    assert.equal(store.listCampaigns().total, campaignCountBeforeBad);
    assert.equal(store.getCampaign(created.json.id).secretPremise, suite.PatchedSecretPremise);
    assert.equal(campaignCountBeforeBad > suite.Zero, true);
  });
});

const PROSE_CONTROLS_HTTP_SUITE = Object.freeze({
  SuiteName: 'Campaign prose controls HTTP API',
  TestRoundTripAndValidation: 'accepts and persists replyLength, prosePov, proseTense, and proseSample on POST, wizard, and PATCH, and returns 400 on invalid inputs',
  ApiKey: 'sk-test-prose-controls-http',
  OkDirector: 'ok/prose-dir',
  OkComposer: 'ok/prose-comp',
  CampaignsPath: '/api/campaigns',
  WizardPath: '/api/campaigns/from-wizard',
  PathSeparator: '/',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  CampaignTitle: 'Prose Controls Campaign',
  DefaultCampaignTitle: 'Prose Defaults Campaign',
  WizardTitle: 'Prose Controls Wizard',
  PublicPremise: 'Fog rolls across the breakwater.',
  UnrelatedStyleNotes: 'Crisp maritime detail.',
  EmptyText: '',
  AstralChar: '\u{1D49C}',
  SamplePrefix: 'First line.\nSecond line\r\n\t"Dialogue" <inline> & ',
  MaxCodepoints: 2000,
  OverLimitCodepoints: 2001,
  PatchedProseSample: 'Patched prose voice.\nShorter cadence.',
  WizardProseSample: 'Wizard prose sample.\nSecond line.',
  Zero: 0,
  InvalidEnumValues: Object.freeze(['bogus', 'toString', null, 99]),
  EnumFields: Object.freeze([
    SqliteStore.Settings.ProseKeys.ReplyLength,
    SqliteStore.Settings.ProseKeys.ProsePov,
    SqliteStore.Settings.ProseKeys.ProseTense,
  ]),
  InvalidSampleValues: Object.freeze([42, null, Object.freeze({ nested: true }), Object.freeze(['a']), 'bad\u0000nul', 'bad\u001besc']),
  Status: Object.freeze({
    Ok: 200,
    Created: 201,
    BadRequest: 400,
  }),
});

describe(PROSE_CONTROLS_HTTP_SUITE.SuiteName, () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {{started: {url: string}, headers: Record<string, string>}} context
   * @param {string} method
   * @param {string} routePath
   * @param {unknown} payload
   * @returns {Promise<{status: number, json: Record<string, unknown>}>}
   * @throws {Error}
   */
  async function sendJsonRequest(context, method, routePath, payload) {
    const response = await fetch(`${context.started.url}${routePath}`, {
      method,
      headers: context.headers,
      body: JSON.stringify(payload),
    });
    return { status: response.status, json: await response.json() };
  }

  it(PROSE_CONTROLS_HTTP_SUITE.TestRoundTripAndValidation, async () => {
    const suite = PROSE_CONTROLS_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.OkDirector,
        composer: suite.OkComposer,
        main: suite.OkComposer,
        recurring: suite.OkComposer,
        scribe: suite.OkComposer,
        brainRound: suite.OkComposer,
      },
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient([], { store });
    const fake = createFakeModelCatalog({
      modelIds: [suite.OkDirector, suite.OkComposer],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const context = {
      started,
      headers: {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      },
    };

    const prefixCodepoints = Array.from(suite.SamplePrefix).length;
    const maxSample = `${suite.SamplePrefix}${suite.AstralChar.repeat(suite.MaxCodepoints - prefixCodepoints)}`;
    const overLimitSample = `${suite.SamplePrefix}${suite.AstralChar.repeat(suite.OverLimitCodepoints - prefixCodepoints)}`;

    const createdDefaults = await sendJsonRequest(context, suite.MethodPost, suite.CampaignsPath, {
      title: suite.DefaultCampaignTitle,
    });
    assert.equal(createdDefaults.status, suite.Status.Created);
    assert.equal(createdDefaults.json.replyLength, ReplyLength.Default);
    assert.equal(createdDefaults.json.prosePov, ProsePov.Default);
    assert.equal(createdDefaults.json.proseTense, ProseTense.Default);
    assert.equal(createdDefaults.json.proseSample, suite.EmptyText);

    const createdCustom = await sendJsonRequest(context, suite.MethodPost, suite.CampaignsPath, {
      title: suite.CampaignTitle,
      premise: suite.PublicPremise,
      replyLength: ReplyLength.Novelistic,
      prosePov: ProsePov.SecondPerson,
      proseTense: ProseTense.Present,
      proseSample: maxSample,
    });
    assert.equal(createdCustom.status, suite.Status.Created);
    assert.equal(createdCustom.json.replyLength, ReplyLength.Novelistic);
    assert.equal(createdCustom.json.prosePov, ProsePov.SecondPerson);
    assert.equal(createdCustom.json.proseTense, ProseTense.Present);
    assert.equal(createdCustom.json.proseSample, maxSample);
    const storedCustom = store.getCampaign(createdCustom.json.id);
    assert.equal(storedCustom.replyLength, ReplyLength.Novelistic);
    assert.equal(storedCustom.prosePov, ProsePov.SecondPerson);
    assert.equal(storedCustom.proseTense, ProseTense.Present);
    assert.equal(storedCustom.proseSample, maxSample);

    const patchPath = `${suite.CampaignsPath}${suite.PathSeparator}${createdCustom.json.id}`;
    const unrelatedPatched = await sendJsonRequest(context, suite.MethodPatch, patchPath, {
      styleNotes: suite.UnrelatedStyleNotes,
    });
    assert.equal(unrelatedPatched.status, suite.Status.Ok);
    assert.equal(unrelatedPatched.json.replyLength, ReplyLength.Novelistic);
    assert.equal(unrelatedPatched.json.prosePov, ProsePov.SecondPerson);
    assert.equal(unrelatedPatched.json.proseTense, ProseTense.Present);
    assert.equal(unrelatedPatched.json.proseSample, maxSample);

    const patchedProse = await sendJsonRequest(context, suite.MethodPatch, patchPath, {
      replyLength: ReplyLength.Compact,
      prosePov: ProsePov.ThirdPerson,
      proseTense: ProseTense.Past,
      proseSample: suite.PatchedProseSample,
    });
    assert.equal(patchedProse.status, suite.Status.Ok);
    assert.equal(patchedProse.json.replyLength, ReplyLength.Compact);
    assert.equal(patchedProse.json.prosePov, ProsePov.ThirdPerson);
    assert.equal(patchedProse.json.proseTense, ProseTense.Past);
    assert.equal(patchedProse.json.proseSample, suite.PatchedProseSample);

    const wizardCreated = await sendJsonRequest(context, suite.MethodPost, suite.WizardPath, {
      title: suite.WizardTitle,
      premise: suite.PublicPremise,
      replyLength: ReplyLength.Standard,
      prosePov: ProsePov.SecondPerson,
      proseTense: ProseTense.Present,
      proseSample: suite.WizardProseSample,
    });
    assert.equal(wizardCreated.status, suite.Status.Created);
    assert.equal(wizardCreated.json.campaign.replyLength, ReplyLength.Standard);
    assert.equal(wizardCreated.json.campaign.prosePov, ProsePov.SecondPerson);
    assert.equal(wizardCreated.json.campaign.proseTense, ProseTense.Present);
    assert.equal(wizardCreated.json.campaign.proseSample, suite.WizardProseSample);
    assert.equal(store.getCampaign(wizardCreated.json.campaign.id).proseSample, suite.WizardProseSample);

    const campaignCountBeforeBad = store.listCampaigns().total;
    const badPayloads = [];
    for (const enumField of suite.EnumFields) {
      for (const badEnum of suite.InvalidEnumValues) {
        badPayloads.push({ [enumField]: badEnum });
      }
    }
    for (const badSample of [overLimitSample, ...suite.InvalidSampleValues]) {
      badPayloads.push({ proseSample: badSample });
    }
    for (const badFields of badPayloads) {
      const badCreate = await sendJsonRequest(context, suite.MethodPost, suite.CampaignsPath, {
        title: suite.CampaignTitle,
        ...badFields,
      });
      assert.equal(badCreate.status, suite.Status.BadRequest);

      const badPatch = await sendJsonRequest(context, suite.MethodPatch, patchPath, badFields);
      assert.equal(badPatch.status, suite.Status.BadRequest);

      const badWizard = await sendJsonRequest(context, suite.MethodPost, suite.WizardPath, {
        title: suite.WizardTitle,
        ...badFields,
      });
      assert.equal(badWizard.status, suite.Status.BadRequest);
    }
    assert.equal(store.listCampaigns().total, campaignCountBeforeBad);
    assert.equal(campaignCountBeforeBad > suite.Zero, true);
    const persistedAfterBad = store.getCampaign(createdCustom.json.id);
    assert.equal(persistedAfterBad.replyLength, ReplyLength.Compact);
    assert.equal(persistedAfterBad.prosePov, ProsePov.ThirdPerson);
    assert.equal(persistedAfterBad.proseTense, ProseTense.Past);
    assert.equal(persistedAfterBad.proseSample, suite.PatchedProseSample);
  });
});

const SERVER_LOG_HTTP_SUITE = Object.freeze({
  SuiteName: 'ServerLog HTTP & Lifecycle Integration',
  TestLifecycleAndSync: 'logs boot, pull outcomes, listen, idempotency, catalog.refresh, shutdown sync, stop, and redacts R2 secrets even with malformed secrets.json',
  TestRouterRoutes: 'logs sync.manual, http.error (including post-headers and extraSecrets), and sse.error with campaignId while skipping 4xx and aborts',
  TestLoggerValidation: 'validates injected serverLog on WorldsServer.create and Router',
  FixedIso: '2026-12-08T10:30:00.000Z',
  LogFileName: 'worlds.log',
  Encoding: 'utf8',
  Zero: 0,
  One: 1,
  Two: 2,
  AbortEvent: 'abort',
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPut: 'PUT',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  Paths: Object.freeze({
    Health: '/api/health',
    Missing: '/api/nonexistent-route',
    Settings: '/api/settings',
    SyncSave: '/api/sync/save',
    Campaigns: '/api/campaigns',
    TurnsSegment: 'turns',
    Slash: '/',
  }),
  Status: Object.freeze({
    Ok: 200,
    Created: 201,
    BadRequest: 400,
    NotFound: 404,
    Conflict: 409,
    InternalError: 500,
  }),
  Secrets: Object.freeze({
    EnvKey: 'sk-env-lifecycle-999',
    R2Account: 'acct-log-123',
    R2AccessKey: 'R2ACCESSKEYLOG999',
    R2Secret: 'r2-secret-value-xyz-999',
    R2Bucket: 'worlds-log-bucket',
    CandidateApiKey: 'sk-unsaved-put-secret-555',
    MalformedJson: '{bad json',
  }),
  Messages: Object.freeze({
    PullConflictWarning: 'Remote diverged; conflict backup created.',
    PullError: 'R2 pull failed with R2ACCESSKEYLOG999 and r2-secret-value-xyz-999',
    ShutdownConflict: 'Remote head changed before shutdown.',
    ShutdownTimeout: 'Shutdown cloud sync timed out.',
    ManualSyncError: 'Manual R2 push exploded.',
    StoreSettingsErrorPrefix: 'Failed saving settings with ',
    PostHeadersError: 'Post-headers stream write crashed.',
    SseTurnError: 'Simulated SSE turn failure.',
    InvalidLogger: 'bad-logger',
    CampaignTitle: 'Logging Test Campaign',
    UserTurnText: 'Inspect the harbor.',
    DirectorModel: 'ok/dir',
    ComposerModel: 'ok/comp',
    DeadFileName: 'missing-cache.json',
    CacheFileName: 'cache.json',
  }),
  SyncHeadOne: 'head-1',
  SyncHeadTwo: 'head-2',
  ConflictBackupPath: '/tmp/conflict-backup.sqlite',
  OfflineStatus: 'offline',
  InSyncStatus: 'in_sync',
  SavedStatus: 'saved',
  ConflictStatus: 'conflict',
  LocalOnlyStatus: 'local_only',
  Scopes: Object.freeze({
    SyncManual: 'sync.manual',
    HttpError: 'http.error',
    SseError: 'sse.error',
  }),
  Fields: Object.freeze({
    StatusPrefix: 'status=',
    SavedFalse: 'saved=false',
    MethodPrefix: 'method=',
    PathPrefix: 'path=',
    StatusCodePrefix: 'statusCode=',
    CampaignIdPrefix: 'campaignId=',
    DetailKey: 'detail',
  }),
  AbortDelayMs: 15,
  FakeTimeoutMs: 5000,
  CatalogPollTimeoutMs: 3000,
});

describe(SERVER_LOG_HTTP_SUITE.SuiteName, () => {
  /**
   * @returns {{stdout: {write: (text: string) => boolean, chunks: string[]}, stderr: {write: (text: string) => boolean, chunks: string[]}}}
   */
  function createCapturedStreams() {
    const stdoutChunks = [];
    const stderrChunks = [];
    return {
      stdout: {
        chunks: stdoutChunks,
        /**
         * @param {string} text
         * @returns {boolean}
         */
        write(text) {
          stdoutChunks.push(text);
          return true;
        },
      },
      stderr: {
        chunks: stderrChunks,
        /**
         * @param {string} text
         * @returns {boolean}
         */
        write(text) {
          stderrChunks.push(text);
          return true;
        },
      },
    };
  }

  /**
   * @param {import('node:test').TestContext} testContext
   * @param {{r2?: object | null, envApiKey?: string | null}} [options]
   * @returns {{tempRoot: string, config: object, publicDir: string, serverLog: ServerLog, logPath: string, streams: ReturnType<typeof createCapturedStreams>}}
   */
  function createLoggingEnvironment(testContext, { r2 = null, envApiKey = SERVER_LOG_HTTP_SUITE.Secrets.EnvKey } = {}) {
    const baseEnv = createTempEnvironment({ envApiKey });
    testContext.after(() => {
      fs.rmSync(baseEnv.tempRoot, { recursive: true, force: true });
    });
    const logPath = path.join(baseEnv.config.localDir, SERVER_LOG_HTTP_SUITE.LogFileName);
    const config = Object.freeze({
      ...baseEnv.config,
      r2,
      logReplies: false,
      logRequests: false,
      logServer: true,
      serverLogPath: logPath,
    });
    const streams = createCapturedStreams();
    const serverLog = new ServerLog({
      filePath: logPath,
      clock: () => new Date(SERVER_LOG_HTTP_SUITE.FixedIso),
      secretsProvider: () => [
        config.r2?.accessKey,
        config.r2?.secret,
        config.envApiKey,
      ],
      stdout: streams.stdout,
      stderr: streams.stderr,
    });
    return {
      tempRoot: baseEnv.tempRoot,
      config,
      publicDir: baseEnv.publicDir,
      serverLog,
      logPath,
      streams,
    };
  }

  it(SERVER_LOG_HTTP_SUITE.TestLoggerValidation, async (testContext) => {
    const suite = SERVER_LOG_HTTP_SUITE;
    const env = createLoggingEnvironment(testContext);
    await assert.rejects(
      () => WorldsServer.create({
        config: env.config,
        publicDir: env.publicDir,
        modelCatalog: createFakeModelCatalog().catalog,
        serverLog: suite.Messages.InvalidLogger,
      }),
      TypeError,
    );
    await assert.rejects(
      () => WorldsServer.create({
        config: env.config,
        publicDir: env.publicDir,
        modelCatalog: createFakeModelCatalog().catalog,
        serverLog: { info: () => {}, warn: () => {} },
      }),
      TypeError,
    );

    const store = new SqliteStore(env.config.dbPath);
    testContext.after(() => store.close());
    const server = await WorldsServer.create({
      config: env.config,
      store,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    await server.stop();
  });

  it(SERVER_LOG_HTTP_SUITE.TestLifecycleAndSync, async (testContext) => {
    const suite = SERVER_LOG_HTTP_SUITE;
    const r2Config = Object.freeze({
      account: suite.Secrets.R2Account,
      accessKey: suite.Secrets.R2AccessKey,
      secret: suite.Secrets.R2Secret,
      bucket: suite.Secrets.R2Bucket,
    });

    const cliEnv = createLoggingEnvironment(testContext, { r2: r2Config });
    fs.writeFileSync(cliEnv.config.secretsPath, suite.Secrets.MalformedJson, suite.Encoding);
    const mockedStderr = testContext.mock.method(process.stderr, ServerLog.Settings.WriteMethodName, () => true);
    const cliLog = WorldsServer.createCliLog(cliEnv.config);
    cliLog.error(WorldsServer.Settings.LogScope.SyncPull, {
      [suite.Fields.DetailKey]: `${suite.Secrets.R2AccessKey} ${suite.Secrets.R2Secret} ${suite.Secrets.EnvKey}`,
    });
    const cliLogText = fs.readFileSync(cliEnv.logPath, suite.Encoding);
    assert.equal(cliLogText.includes(suite.Secrets.R2AccessKey), false);
    assert.equal(cliLogText.includes(suite.Secrets.R2Secret), false);
    assert.equal(cliLogText.includes(suite.Secrets.EnvKey), false);
    assert.equal(mockedStderr.mock.calls.length, suite.One);
    const stderrWritten = String(mockedStderr.mock.calls[suite.Zero].arguments[suite.Zero]);
    assert.equal(stderrWritten.includes(suite.Secrets.R2AccessKey), false);
    assert.equal(stderrWritten.includes(suite.Secrets.R2Secret), false);
    assert.equal(stderrWritten.includes(suite.Secrets.EnvKey), false);

    const okEnv = createLoggingEnvironment(testContext, { r2: r2Config });
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.Messages.DirectorModel],
    });
    const okSyncService = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        return { status: suite.InSyncStatus, head: suite.SyncHeadOne, offline: false };
      },
      /**
       * @returns {Promise<object>}
       */
      async pushSnapshot() {
        return { status: suite.SavedStatus, saved: true, head: suite.SyncHeadTwo };
      },
    };
    const okServer = await WorldsServer.create({
      config: okEnv.config,
      syncService: okSyncService,
      publicDir: okEnv.publicDir,
      modelCatalog: fakeCatalog.catalog,
      serverLog: okEnv.serverLog,
    });
    await okServer.start();
    await okServer.start();
    await okServer.stop({ timeoutMs: suite.FakeTimeoutMs });

    const okLines = fs.readFileSync(okEnv.logPath, suite.Encoding).trimEnd().split(ServerLog.Settings.Newline);
    assert.equal(okLines.filter((line) => line.includes(`[${WorldsServer.Settings.LogScope.ServerBoot}]`)).length, suite.One);
    assert.equal(okLines.filter((line) => line.includes(`[${WorldsServer.Settings.LogScope.SyncPull}]`)).length, suite.One);
    assert.equal(okLines.filter((line) => line.includes(`[${WorldsServer.Settings.LogScope.ServerListen}]`)).length, suite.One);
    assert.equal(okLines.filter((line) => line.includes(`[${WorldsServer.Settings.LogScope.SyncShutdown}]`)).length, suite.One);
    assert.equal(okLines.filter((line) => line.includes(`[${WorldsServer.Settings.LogScope.ServerStop}]`)).length, suite.One);
    assert.equal(okLines.some((line) => line.includes(`[${LogLevel.Info}] [${WorldsServer.Settings.LogScope.SyncPull}] status=${suite.InSyncStatus}`)), true);

    const warnEnv = createLoggingEnvironment(testContext, { r2: r2Config });
    const symlinkedCachePath = path.join(warnEnv.config.localDir, suite.Messages.CacheFileName);
    const failingCatalog = createFakeModelCatalog({
      cachePath: symlinkedCachePath,
      modelIds: [suite.Messages.DirectorModel],
    });
    fs.symlinkSync(path.join(warnEnv.config.localDir, suite.Messages.DeadFileName), symlinkedCachePath);
    const warnSyncService = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        return {
          status: suite.OfflineStatus,
          head: null,
          offline: true,
          conflictBackupPath: suite.ConflictBackupPath,
          warning: suite.Messages.PullConflictWarning,
        };
      },
      /**
       * @returns {Promise<object>}
       */
      async pushSnapshot() {
        return {
          status: suite.ConflictStatus,
          saved: false,
          head: suite.SyncHeadTwo,
          message: suite.Messages.ShutdownConflict,
        };
      },
    };
    const warnServer = await WorldsServer.create({
      config: warnEnv.config,
      syncService: warnSyncService,
      publicDir: warnEnv.publicDir,
      modelCatalog: failingCatalog.catalog,
      serverLog: warnEnv.serverLog,
    });
    await warnServer.start();
    await waitUntil(() => {
      const text = fs.readFileSync(warnEnv.logPath, suite.Encoding);
      return text.includes(`[${WorldsServer.Settings.LogScope.CatalogRefresh}]`);
    }, suite.CatalogPollTimeoutMs);
    await warnServer.stop({ timeoutMs: suite.FakeTimeoutMs });

    const warnText = fs.readFileSync(warnEnv.logPath, suite.Encoding);
    assert.equal(warnText.includes(`[${LogLevel.Warn}] [${WorldsServer.Settings.LogScope.SyncPull}]`), true);
    assert.equal(warnText.includes(`[${LogLevel.Warn}] [${WorldsServer.Settings.LogScope.CatalogRefresh}]`), true);
    assert.equal(warnText.includes(`[${LogLevel.Warn}] [${WorldsServer.Settings.LogScope.SyncShutdown}]`), true);

    const pullFailEnv = createLoggingEnvironment(testContext, { r2: r2Config });
    await assert.rejects(
      () => WorldsServer.create({
        config: pullFailEnv.config,
        syncService: {
          /**
           * @returns {Promise<never>}
           * @throws {Error}
           */
          async pullOnStartup() {
            throw new Error(suite.Messages.PullError);
          },
          /**
           * @returns {Promise<void>}
           */
          async pushSnapshot() {},
        },
        publicDir: pullFailEnv.publicDir,
        modelCatalog: createFakeModelCatalog().catalog,
        serverLog: pullFailEnv.serverLog,
      }),
    );
    const pullFailText = fs.readFileSync(pullFailEnv.logPath, suite.Encoding);
    assert.equal(pullFailText.includes(`[${LogLevel.Error}] [${WorldsServer.Settings.LogScope.SyncPull}]`), true);
    assert.equal(pullFailText.includes(suite.Secrets.R2AccessKey), false);
    assert.equal(pullFailText.includes(suite.Secrets.R2Secret), false);

    const listenFailEnv = createLoggingEnvironment(testContext);
    const blockerServer = http.createServer();
    await new Promise((resolve) => blockerServer.listen(suite.Zero, WorldsServer.Settings.LoopbackHost, resolve));
    testContext.after(() => new Promise((resolve) => blockerServer.close(resolve)));
    const occupiedPort = blockerServer.address().port;
    const listenFailServer = await WorldsServer.create({
      config: { ...listenFailEnv.config, port: occupiedPort },
      publicDir: listenFailEnv.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
      serverLog: listenFailEnv.serverLog,
    });
    await assert.rejects(() => listenFailServer.start());
    await listenFailServer.stop();
    const listenFailText = fs.readFileSync(listenFailEnv.logPath, suite.Encoding);
    assert.equal(listenFailText.includes(`[${LogLevel.Error}] [${WorldsServer.Settings.LogScope.ServerListen}]`), true);

    const stopFailEnv = createLoggingEnvironment(testContext, { r2: r2Config });
    const stopFailServer = await WorldsServer.create({
      config: stopFailEnv.config,
      syncService: {
        /**
         * @returns {Promise<object>}
         */
        async pullOnStartup() {
          return { status: suite.InSyncStatus };
        },
        /**
         * @returns {Promise<never>}
         * @throws {Error}
         */
        async pushSnapshot() {
          throw new Error(suite.Messages.ShutdownTimeout);
        },
      },
      publicDir: stopFailEnv.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
      serverLog: stopFailEnv.serverLog,
    });
    await stopFailServer.start();
    await assert.rejects(() => stopFailServer.stop({ timeoutMs: suite.FakeTimeoutMs }));
    const stopFailText = fs.readFileSync(stopFailEnv.logPath, suite.Encoding);
    assert.equal(stopFailText.includes(`[${LogLevel.Error}] [${WorldsServer.Settings.LogScope.SyncShutdown}]`), true);
    assert.equal(stopFailText.includes(`[${WorldsServer.Settings.LogScope.ServerStop}]`), false);
  });

  it(SERVER_LOG_HTTP_SUITE.TestRouterRoutes, async (testContext) => {
    const suite = SERVER_LOG_HTTP_SUITE;
    const env = createLoggingEnvironment(testContext);
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.Messages.DirectorModel,
        composer: suite.Messages.ComposerModel,
        main: suite.Messages.ComposerModel,
        recurring: suite.Messages.ComposerModel,
        scribe: suite.Messages.ComposerModel,
        brainRound: suite.Messages.ComposerModel,
      },
      pedantEnabled: false,
    });

    let syncBehavior = suite.SavedStatus;
    const syncService = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        return { status: suite.InSyncStatus };
      },
      /**
       * @returns {Promise<object>}
       * @throws {Error}
       */
      async pushSnapshot() {
        if (syncBehavior === suite.ConflictStatus) {
          return { status: suite.ConflictStatus, head: suite.SyncHeadTwo, message: suite.Messages.ShutdownConflict };
        }
        if (syncBehavior === LogLevel.Error) {
          throw new Error(suite.Messages.ManualSyncError);
        }
        return { status: suite.SavedStatus, saved: true, head: suite.SyncHeadOne };
      },
    };

    let signalAbortableStarted;
    const abortableStartedPromise = new Promise((resolve) => {
      signalAbortableStarted = resolve;
    });
    const { client } = createScriptedOpenRouterClient([
      { type: ERROR_HANDLER_TYPE, status: suite.Status.InternalError, message: suite.Messages.SseTurnError },
      { type: ERROR_HANDLER_TYPE, status: suite.Status.InternalError, message: suite.Messages.SseTurnError },
      ({ init }) => {
        signalAbortableStarted();
        return new Promise((resolve, reject) => {
          init.signal.addEventListener(suite.AbortEvent, () => {
            reject(new AbortError(AbortError.Settings.TurnMessage));
          }, { once: true });
        });
      },
    ], { store });
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.Messages.DirectorModel, suite.Messages.ComposerModel],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      syncService,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
      serverLog: env.serverLog,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
    });

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };

    const savedSync = await fetch(`${started.url}${suite.Paths.SyncSave}`, {
      method: suite.MethodPost,
      headers,
    });
    assert.equal(savedSync.status, suite.Status.Ok);

    syncBehavior = suite.ConflictStatus;
    const conflictSync = await fetch(`${started.url}${suite.Paths.SyncSave}`, {
      method: suite.MethodPost,
      headers,
    });
    assert.equal(conflictSync.status, suite.Status.Conflict);

    syncBehavior = LogLevel.Error;
    const erroredSync = await fetch(`${started.url}${suite.Paths.SyncSave}`, {
      method: suite.MethodPost,
      headers,
    });
    assert.equal(erroredSync.status, suite.Status.InternalError);
    syncBehavior = suite.SavedStatus;

    const notFoundRes = await fetch(`${started.url}${suite.Paths.Missing}`);
    assert.equal(notFoundRes.status, suite.Status.NotFound);

    const badSettingsRes = await fetch(`${started.url}${suite.Paths.Settings}`, {
      method: suite.MethodPut,
      headers,
      body: JSON.stringify({ unknownKey: suite.One }),
    });
    assert.equal(badSettingsRes.status, suite.Status.BadRequest);

    const createdCampaignRes = await fetch(`${started.url}${suite.Paths.Campaigns}`, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ title: suite.Messages.CampaignTitle }),
    });
    assert.equal(createdCampaignRes.status, suite.Status.Created);
    const createdCampaign = await createdCampaignRes.json();

    const sseErrorRes = await fetch(
      `${started.url}${suite.Paths.Campaigns}${suite.Paths.Slash}${createdCampaign.id}${suite.Paths.Slash}${suite.Paths.TurnsSegment}`,
      {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ text: suite.Messages.UserTurnText }),
      },
    );
    assert.equal(sseErrorRes.status, suite.Status.Ok);
    await sseErrorRes.text();

    const abortController = new AbortController();
    const abortedSseRes = await fetch(
      `${started.url}${suite.Paths.Campaigns}${suite.Paths.Slash}${createdCampaign.id}${suite.Paths.Slash}${suite.Paths.TurnsSegment}`,
      {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ text: suite.Messages.UserTurnText }),
        signal: abortController.signal,
      },
    );
    assert.equal(abortedSseRes.status, suite.Status.Ok);
    const abortedBodyPromise = abortedSseRes.text();
    await abortableStartedPromise;
    abortController.abort();
    await assert.rejects(abortedBodyPromise, (abortErr) => AbortError.is(abortErr));
    await new Promise((resolve) => setTimeout(resolve, suite.AbortDelayMs * suite.Two));

    const originalUpdateSettings = store.updateSettings.bind(store);
    store.updateSettings = () => {
      throw new Error(`${suite.Messages.StoreSettingsErrorPrefix}${suite.Secrets.CandidateApiKey}`);
    };
    const putFailRes = await fetch(`${started.url}${suite.Paths.Settings}`, {
      method: suite.MethodPut,
      headers,
      body: JSON.stringify({ openRouterApiKey: suite.Secrets.CandidateApiKey }),
    });
    assert.equal(putFailRes.status, suite.Status.InternalError);
    store.updateSettings = originalUpdateSettings;

    const routerOnlyEnv = createLoggingEnvironment(testContext);
    const routerStore = new SqliteStore(routerOnlyEnv.config.dbPath);
    testContext.after(() => routerStore.close());
    const routerFake = createFakeModelCatalog({
      modelIds: [suite.Messages.DirectorModel, suite.Messages.ComposerModel],
    });
    const routerTurnEngine = {
      /**
       * @returns {boolean}
       */
      isInFlight() {
        return false;
      },
    };
    const baseRouterOptions = {
      config: routerOnlyEnv.config,
      store: routerStore,
      scribeService: {},
      pedantService: {},
      museService: {},
      brainRoundService: { plan: () => {}, run: async () => {}, status: () => ({}) },
      turnEngine: routerTurnEngine,
      syncService: null,
      publicDir: routerOnlyEnv.publicDir,
      csrfToken: started.csrfToken,
      port: started.port,
      modelCatalog: routerFake.catalog,
      modelAvailability: {
        /**
         * @returns {Promise<Array>}
         */
        checkSlotChanges: async () => [],
        /**
         * @returns {Promise<Array>}
         */
        checkOverrideChange: async () => [],
        /**
         * @returns {null}
         */
        blockingMessage: () => null,
      },
    };
    assert.throws(
      () => new Router({ ...baseRouterOptions, serverLog: suite.Messages.InvalidLogger }),
      TypeError,
    );
    const router = new Router({
      ...baseRouterOptions,
      serverLog: routerOnlyEnv.serverLog,
    });
    const postHeadersReq = Object.assign(Readable.from([]), {
      headers: {
        host: `${WorldsServer.Settings.LoopbackHost}:${started.port}`,
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
      },
      method: suite.MethodPost,
      url: suite.Paths.SyncSave,
      socket: { remoteAddress: WorldsServer.Settings.LoopbackHost },
    });
    const localSyncRes = {
      headersSent: false,
      writableEnded: false,
      destroyed: false,
      statusCode: suite.Zero,
      /**
       * @param {number} code
       * @returns {void}
       */
      writeHead(code) {
        this.statusCode = code;
        this.headersSent = true;
      },
      /**
       * @returns {void}
       */
      end() {
        this.writableEnded = true;
      },
    };
    await router.handle(postHeadersReq, localSyncRes);
    assert.equal(localSyncRes.statusCode, suite.Status.Ok);

    const postHeadersFailReq = {
      headers: { host: `${WorldsServer.Settings.LoopbackHost}:${started.port}` },
      method: suite.MethodGet,
      url: suite.Paths.Health,
      socket: { remoteAddress: WorldsServer.Settings.LoopbackHost },
    };
    const postHeadersFailRes = {
      headersSent: true,
      writableEnded: false,
      destroyed: false,
      /**
       * @returns {void}
       */
      writeHead() {},
      /**
       * @returns {void}
       */
      end() {
        this.writableEnded = true;
      },
    };
    routerStore.getDailySpend = () => {
      throw new Error(suite.Messages.PostHeadersError);
    };
    await router.handle(postHeadersFailReq, postHeadersFailRes);

    const mainLogText = fs.readFileSync(env.logPath, suite.Encoding);
    const mainLogLines = mainLogText.trimEnd().split(ServerLog.Settings.Newline);
    const syncManualErrorLines = mainLogLines.filter((line) => line.includes(`[${LogLevel.Error}] [${suite.Scopes.SyncManual}]`));
    const httpErrorLines = mainLogLines.filter((line) => line.includes(`[${LogLevel.Error}] [${suite.Scopes.HttpError}]`));
    const sseErrorLines = mainLogLines.filter((line) => line.includes(`[${LogLevel.Error}] [${suite.Scopes.SseError}]`));
    assert.equal(mainLogText.includes(`[${LogLevel.Info}] [${suite.Scopes.SyncManual}] ${suite.Fields.StatusPrefix}${suite.SavedStatus}`), true);
    assert.equal(mainLogText.includes(`[${LogLevel.Warn}] [${suite.Scopes.SyncManual}] ${suite.Fields.StatusPrefix}${suite.ConflictStatus}`), true);
    assert.equal(syncManualErrorLines.length, suite.One);
    assert.equal(httpErrorLines.some((line) => line.includes(`${suite.Fields.PathPrefix}${suite.Paths.SyncSave}`)), false);
    assert.equal(httpErrorLines.some((line) => line.includes(`${suite.Fields.PathPrefix}${suite.Paths.Missing}`)), false);
    assert.equal(httpErrorLines.some((line) => line.includes(`${suite.Fields.PathPrefix}${suite.Paths.Settings}`)), true);
    assert.equal(mainLogText.includes(suite.Secrets.CandidateApiKey), false);
    assert.equal(sseErrorLines.length, suite.One);
    assert.equal(
      mainLogText.includes(`[${LogLevel.Error}] [${suite.Scopes.SseError}] ${suite.Fields.CampaignIdPrefix}${createdCampaign.id} ${suite.Fields.StatusCodePrefix}${suite.Status.InternalError}`),
      true,
    );

    const routerLogText = fs.readFileSync(routerOnlyEnv.logPath, suite.Encoding);
    assert.equal(routerLogText.includes(`[${LogLevel.Info}] [${suite.Scopes.SyncManual}] ${suite.Fields.StatusPrefix}${suite.LocalOnlyStatus} ${suite.Fields.SavedFalse}`), true);
    assert.equal(routerLogText.includes(`[${LogLevel.Error}] [${suite.Scopes.HttpError}] ${suite.Fields.MethodPrefix}${suite.MethodGet} ${suite.Fields.PathPrefix}${suite.Paths.Health} ${suite.Fields.StatusCodePrefix}${suite.Status.InternalError}`), true);
  });
});

const WAVE_4_SAMPLING_HTTP_SUITE = Object.freeze({
  SuiteName: 'Wave 4 per-slot penalties and reasoning HTTP API',
  TestRoundTripAndValidation: 'persists frequencyPenalty, presencePenalty, and reasoning on PUT /api/settings and PATCH /api/campaigns/:id and rejects invalid values with 400',
  ApiKey: 'sk-test-w4-sampling-http',
  CampaignTitle: 'Wave 4 Sampling HTTP',
  SettingsPath: '/api/settings',
  CampaignsPath: '/api/campaigns',
  PathSeparator: '/',
  MethodPut: 'PUT',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  StatusOk: 200,
  StatusCreated: 201,
  StatusBadRequest: 400,
  SettingsPatch: Object.freeze({
    sampling: Object.freeze({
      composer: Object.freeze({
        frequencyPenalty: -2,
        presencePenalty: 2,
        reasoning: ReasoningEffort.Default,
      }),
      director: Object.freeze({
        frequencyPenalty: 0.25,
        presencePenalty: -0.35,
        reasoning: ReasoningEffort.High,
      }),
    }),
  }),
  CampaignPatch: Object.freeze({
    sampling: Object.freeze({
      main: Object.freeze({
        frequencyPenalty: 0,
        presencePenalty: null,
        reasoning: ReasoningEffort.Medium,
      }),
      scribe: Object.freeze({
        frequencyPenalty: -0.5,
        presencePenalty: 0.5,
        reasoning: ReasoningEffort.Low,
      }),
    }),
  }),
  InvalidPayloads: Object.freeze([
    Object.freeze({ sampling: Object.freeze({ composer: Object.freeze({ frequencyPenalty: -2.01 }) }) }),
    Object.freeze({ sampling: Object.freeze({ composer: Object.freeze({ frequencyPenalty: 2.01 }) }) }),
    Object.freeze({ sampling: Object.freeze({ composer: Object.freeze({ frequencyPenalty: '0.1' }) }) }),
    Object.freeze({ sampling: Object.freeze({ composer: Object.freeze({ presencePenalty: -2.01 }) }) }),
    Object.freeze({ sampling: Object.freeze({ composer: Object.freeze({ presencePenalty: 2.01 }) }) }),
    Object.freeze({ sampling: Object.freeze({ composer: Object.freeze({ presencePenalty: true }) }) }),
    Object.freeze({ sampling: Object.freeze({ director: Object.freeze({ reasoning: null }) }) }),
    Object.freeze({ sampling: Object.freeze({ director: Object.freeze({ reasoning: 42 }) }) }),
    Object.freeze({ sampling: Object.freeze({ director: Object.freeze({ reasoning: 'turbo' }) }) }),
    Object.freeze({ sampling: Object.freeze({ director: Object.freeze({ reasoning: 'toString' }) }) }),
  ]),
});

describe(WAVE_4_SAMPLING_HTTP_SUITE.SuiteName, () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  it(WAVE_4_SAMPLING_HTTP_SUITE.TestRoundTripAndValidation, async () => {
    const suite = WAVE_4_SAMPLING_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const { client } = createScriptedOpenRouterClient([], {
      store,
      apiKeyProvider: () => suite.ApiKey,
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };

    const settingsRes = await fetch(`${started.url}${suite.SettingsPath}`, {
      method: suite.MethodPut,
      headers,
      body: JSON.stringify(suite.SettingsPatch),
    });
    assert.equal(settingsRes.status, suite.StatusOk);
    const settingsJson = await settingsRes.json();
    assert.equal(settingsJson.sampling.composer.frequencyPenalty, suite.SettingsPatch.sampling.composer.frequencyPenalty);
    assert.equal(settingsJson.sampling.composer.presencePenalty, suite.SettingsPatch.sampling.composer.presencePenalty);
    assert.equal(settingsJson.sampling.composer.reasoning, suite.SettingsPatch.sampling.composer.reasoning);
    assert.equal(settingsJson.sampling.director.frequencyPenalty, suite.SettingsPatch.sampling.director.frequencyPenalty);
    assert.equal(settingsJson.sampling.director.presencePenalty, suite.SettingsPatch.sampling.director.presencePenalty);
    assert.equal(settingsJson.sampling.director.reasoning, suite.SettingsPatch.sampling.director.reasoning);

    const createRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ title: suite.CampaignTitle }),
    });
    assert.equal(createRes.status, suite.StatusCreated);
    const createdCampaign = await createRes.json();
    assert.deepEqual(createdCampaign.sampling, settingsJson.sampling);

    const campaignUrl = `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${createdCampaign.id}`;
    const patchRes = await fetch(campaignUrl, {
      method: suite.MethodPatch,
      headers,
      body: JSON.stringify(suite.CampaignPatch),
    });
    assert.equal(patchRes.status, suite.StatusOk);
    const patchedCampaign = await patchRes.json();
    assert.equal(patchedCampaign.sampling.main.frequencyPenalty, suite.CampaignPatch.sampling.main.frequencyPenalty);
    assert.equal(patchedCampaign.sampling.main.presencePenalty, suite.CampaignPatch.sampling.main.presencePenalty);
    assert.equal(patchedCampaign.sampling.main.reasoning, suite.CampaignPatch.sampling.main.reasoning);
    assert.equal(patchedCampaign.sampling.scribe.frequencyPenalty, suite.CampaignPatch.sampling.scribe.frequencyPenalty);
    assert.equal(patchedCampaign.sampling.scribe.presencePenalty, suite.CampaignPatch.sampling.scribe.presencePenalty);
    assert.equal(patchedCampaign.sampling.scribe.reasoning, suite.CampaignPatch.sampling.scribe.reasoning);

    for (const invalidPayload of suite.InvalidPayloads) {
      const badSettings = await fetch(`${started.url}${suite.SettingsPath}`, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify(invalidPayload),
      });
      assert.equal(badSettings.status, suite.StatusBadRequest);

      const badCampaign = await fetch(campaignUrl, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify(invalidPayload),
      });
      assert.equal(badCampaign.status, suite.StatusBadRequest);
    }

    assert.deepEqual(store.getSettings().sampling, settingsJson.sampling);
    assert.deepEqual(store.getCampaign(createdCampaign.id).sampling, patchedCampaign.sampling);
  });
});

const WAVE_4_OPENING_HTTP_SUITE = Object.freeze({
  SuiteName: 'Wave 4 Task 3: POST /api/generator/opening prose target and proseSample',
  TestOpeningProseControls: 'forwards proseTarget and proseSample on POST /api/generator/opening, omits when absent/blank, and returns 400 on invalid prose inputs',
  Zero: 0,
  One: 1,
  Two: 2,
  RoleUser: 'user',
  DirectorModel: 'openai/gpt-4o-mini',
  MemoryDb: ':memory:',
  ApiKey: 'sk-test-w4-opening-http',
  OpeningPath: '/api/generator/opening',
  MethodPost: 'POST',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  StatusOk: 200,
  StatusBadRequest: 400,
  ScenarioTitle: 'Brass Quay',
  ScenarioPremise: 'Tidewater smugglers keep lanterns shrouded until midnight.',
  ProseSamplePadded: '  Lantern oil hissed against the damp iron rail.\n\nNo guard looked down from the parapet.  ',
  ProseSampleTrimmed: 'Lantern oil hissed against the damp iron rail.\n\nNo guard looked down from the parapet.',
  BlankSample: '   \n\t  ',
  ControlCharSample: 'Bad\u0000control',
  OverlengthChar: 'a',
  OverlengthCount: SqliteStore.Settings.MaxProseSampleLength + 1,
  OpeningXml: '<scene location="Brass Quay" day="1" time_label="Night" scene_type="public"/><opening>Lanterns sway above the slick cobbles.</opening>',
  InvalidScenarios: Object.freeze([
    Object.freeze({ title: 'Brass Quay', replyLength: 'tiny' }),
    Object.freeze({ title: 'Brass Quay', prosePov: 'first_person' }),
    Object.freeze({ title: 'Brass Quay', proseTense: 'future' }),
    Object.freeze({ title: 'Brass Quay', proseSample: null }),
    Object.freeze({ title: 'Brass Quay', proseSample: 42 }),
  ]),
});

describe(WAVE_4_OPENING_HTTP_SUITE.SuiteName, () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  it(WAVE_4_OPENING_HTTP_SUITE.TestOpeningProseControls, async () => {
    const suite = WAVE_4_OPENING_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(suite.MemoryDb);
    store.updateSettings({
      models: { director: suite.DirectorModel },
      pedantEnabled: false,
    });
    const { client, calls } = createScriptedOpenRouterClient([
      { text: suite.OpeningXml },
      { text: suite.OpeningXml },
    ], {
      store,
      apiKeyProvider: () => suite.ApiKey,
    });
    const fake = createFakeModelCatalog({ modelIds: [suite.DirectorModel] });
    await fake.catalog.listModels();
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };

    const withProseRes = await fetch(`${started.url}${suite.OpeningPath}`, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({
        campaignType: CampaignType.Solo,
        scenario: {
          title: suite.ScenarioTitle,
          premise: suite.ScenarioPremise,
          replyLength: ReplyLength.Compact,
          prosePov: ProsePov.SecondPerson,
          proseTense: ProseTense.Present,
          proseSample: suite.ProseSamplePadded,
        },
      }),
    });
    assert.equal(withProseRes.status, suite.StatusOk);
    const firstUser = calls[suite.Zero].payload.messages.find((msg) => msg.role === suite.RoleUser).content;
    const expectedTarget = `${CampaignGeneratorService.Settings.ProseTargetPrefix}${ProseGuidance.narratorRuleVoice(ProsePov.SecondPerson, ProseTense.Present)} book prose (${ProseGuidance.soloStageParagraphTarget(ReplyLength.Compact)}).`;
    assert.equal(firstUser.includes(expectedTarget), true);
    assert.equal(firstUser.includes(CampaignGeneratorService.Settings.ProseSampleHeader), true);
    assert.equal(firstUser.includes(suite.ProseSampleTrimmed), true);

    const withoutProseRes = await fetch(`${started.url}${suite.OpeningPath}`, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({
        campaignType: CampaignType.Ensemble,
        scenario: {
          title: suite.ScenarioTitle,
          premise: suite.ScenarioPremise,
          proseSample: suite.BlankSample,
        },
      }),
    });
    assert.equal(withoutProseRes.status, suite.StatusOk);
    const secondUser = calls[suite.One].payload.messages.find((msg) => msg.role === suite.RoleUser).content;
    assert.equal(secondUser.includes(CampaignGeneratorService.Settings.ProseTargetPrefix), false);
    assert.equal(secondUser.includes(CampaignGeneratorService.Settings.ProseSampleHeader), false);

    const invalidCases = [
      ...suite.InvalidScenarios,
      { title: suite.ScenarioTitle, proseSample: suite.ControlCharSample },
      { title: suite.ScenarioTitle, proseSample: suite.OverlengthChar.repeat(suite.OverlengthCount) },
    ];
    for (const badScenario of invalidCases) {
      const badRes = await fetch(`${started.url}${suite.OpeningPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          campaignType: CampaignType.Solo,
          scenario: badScenario,
        }),
      });
      assert.equal(badRes.status, suite.StatusBadRequest);
    }
    assert.equal(calls.length, suite.Two);
  });
});

const ASYNC_BOOKKEEPING_HTTP_SUITE = Object.freeze({
  SuiteName: 'Async post-turn bookkeeping HTTP & shutdown coordination (RP #21)',
  TestStatusRateLimitAndUnblockedRoutes: 'serves GET /bookkeeping exempt from RateLimiter, redacts lastError secrets, clears stale status on turn delete, and keeps Scene PATCH unblocked',
  TestConflictingRoutesCoordination: 'coordinates characters, findings/dismiss-all, turn edit/delete, and campaign delete cleanly with slow bookkeeping',
  TestDeleteBlocksConcurrentMuseAndBrain: 'rejects non-exclusive POST /memory/muse and POST /brain/rounds with 409 while DELETE /campaigns/:id is draining bookkeeping',
  TestShutdownDrain: 'aborts and drains active background bookkeeping in WorldsServer.stop() before pushSnapshot and store.close()',
  ApiKey: 'sk-async-bk-secret-999',
  DirectorModel: 'ok/bk-dir',
  ComposerModel: 'ok/bk-comp',
  CampaignsPath: '/api/campaigns',
  PathSeparator: '/',
  BookkeepingSegment: 'bookkeeping',
  TurnsSegment: 'turns',
  LastSegment: 'last',
  CharactersSegment: 'characters',
  FindingsSegment: 'findings',
  DismissAllSegment: 'dismiss-all',
  MemorySegment: 'memory',
  MuseSegment: 'muse',
  BrainSegment: 'brain',
  RoundsSegment: 'rounds',
  MissingCampaignId: 'missing-bk-campaign',
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  MethodDelete: 'DELETE',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  CampaignTitle: 'Async Bookkeeping Campaign',
  PlayerSlug: 'frost',
  PlayerName: 'Frost',
  LizeSlug: 'lize',
  LizeName: 'Lize',
  ExtraSlug: 'vesper',
  ExtraName: 'Vesper',
  Location: 'Harbor Pier',
  UpdatedLocation: 'Customs House',
  TimeLabel: 'Morning',
  UserTurnText: 'Check the customs seal.',
  NarratorLineOne: 'Salt spray coats the customs seal.',
  NarratorLineTwo: 'The harbor bell tolls once.',
  EditedBeatText: 'Salt spray coats the brass lock.',
  SeedFactText: 'carries brass key',
  ScribeFactOne: 'ASYNC_HTTP_SCRIBE_FACT_ONE',
  DirectorDirective: 'Describe the harbor.',
  StreamType: 'stream',
  DoneEvent: 'done',
  FinishReasonStop: 'stop',
  StringType: 'string',
  PollTimeoutMessage: 'Timed out waiting for bookkeeping status to settle.',
  MockUsage: Object.freeze({ prompt_tokens: 10, completion_tokens: 5, cost: 0.0001 }),
  PedantCleanReply: '=== CONTRADICTIONS\n=== LEAKS\n=== MISSPELLINGS\n',
  ScribeReplyOne: '=== FACTS\nLize | trait | ASYNC_HTTP_SCRIBE_FACT_ONE | #2',
  WorldStateNoOpReply: '{"items":[],"relationships":[],"pacts":[]}',
  ScribeSecretFailurePrefix: 'Scribe failed using ',
  AbortEvent: 'abort',
  AbortedMessage: 'Aborted by test',
  SyncInSync: 'in_sync',
  SyncSaved: 'saved',
  SyncHeadOne: 'bk-head-1',
  SyncHeadTwo: 'bk-head-2',
  RapidPollCount: 135,
  PollDelayMs: 10,
  MaxPollAttempts: 100,
  TestTimeoutMs: 15000,
  Zero: 0,
  One: 1,
  Two: 2,
  Status: Object.freeze({
    Ok: 200,
    Created: 201,
    NotFound: 404,
    MethodNotAllowed: 405,
    Conflict: 409,
    InternalError: 500,
  }),
});

describe(ASYNC_BOOKKEEPING_HTTP_SUITE.SuiteName, () => {
  /**
   * @param {object} store
   * @param {string} campaignId
   * @param {string} subjectId
   * @param {string} characterName
   * @returns {void}
   * @throws {Error}
   */
  function seedCampaignBook(store, campaignId, subjectId, characterName) {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    const synced = ScribeLogCore.syncCharacterSubject(log, state, {
      subjectId,
      name: characterName,
      aliases: [],
    });
    state = ScribeReplay.run(log, []);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: synced.subjectId,
      category: ScribeCategory.Names.Appearance,
      target: null,
      text: ASYNC_BOOKKEEPING_HTTP_SUITE.SeedFactText,
      hidden: false,
      cite: null,
      position: ASYNC_BOOKKEEPING_HTTP_SUITE.Zero,
    });
    store.saveScribeBook(campaignId, {
      bookJson: JSON.stringify(log),
      lastTurnSeq: ASYNC_BOOKKEEPING_HTTP_SUITE.Zero,
      dirty: false,
    });
  }

  /**
   * @param {string} baseUrl
   * @param {string} campaignId
   * @returns {Promise<object>}
   * @throws {Error}
   */
  async function waitForBookkeepingIdle(baseUrl, campaignId) {
    const suite = ASYNC_BOOKKEEPING_HTTP_SUITE;
    const statusUrl = `${baseUrl}${suite.CampaignsPath}${suite.PathSeparator}${campaignId}${suite.PathSeparator}${suite.BookkeepingSegment}`;
    for (let attempt = suite.Zero; attempt < suite.MaxPollAttempts; attempt += suite.One) {
      const statusRes = await fetch(statusUrl);
      assert.equal(statusRes.status, suite.Status.Ok);
      const statusJson = await statusRes.json();
      if (!statusJson.pending) {
        return statusJson;
      }
      await new Promise((resolveWait) => setTimeout(resolveWait, suite.PollDelayMs));
    }
    throw new Error(suite.PollTimeoutMessage);
  }

  /**
   * @param {AbortSignal} signal
   * @returns {Promise<never>}
   * @throws {AbortError}
   */
  function waitForSignalAbort(signal) {
    return new Promise((resolveWait, rejectWait) => {
      if (signal.aborted) {
        rejectWait(new AbortError(ASYNC_BOOKKEEPING_HTTP_SUITE.AbortedMessage));
        return;
      }
      signal.addEventListener(
        ASYNC_BOOKKEEPING_HTTP_SUITE.AbortEvent,
        () => {
          rejectWait(new AbortError(ASYNC_BOOKKEEPING_HTTP_SUITE.AbortedMessage));
        },
        { once: true },
      );
    });
  }

  it(ASYNC_BOOKKEEPING_HTTP_SUITE.TestStatusRateLimitAndUnblockedRoutes, { timeout: ASYNC_BOOKKEEPING_HTTP_SUITE.TestTimeoutMs }, async (testContext) => {
    const suite = ASYNC_BOOKKEEPING_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.DirectorModel,
        composer: suite.ComposerModel,
        main: suite.ComposerModel,
        recurring: suite.ComposerModel,
        scribe: suite.ComposerModel,
        brainRound: suite.ComposerModel,
      },
      scribeInterval: suite.One,
      pedantEnabled: true,
    });

    const pedantStarted = createGate();
    const pedantRelease = createGate();
    const scribeStarted = createGate();
    const scribeRelease = createGate();

    const { client } = createScriptedOpenRouterClient([
      {
        text: buildTaggedDirectorReply({
          location: suite.Location,
          day: suite.One,
          timeLabel: suite.TimeLabel,
          sceneType: SceneType.Public,
          presentSlugs: [suite.PlayerSlug, suite.LizeSlug],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: suite.DirectorDirective,
        }),
      },
      {
        type: suite.StreamType,
        text: buildNarratorTaggedText(suite.NarratorLineOne),
      },
      async () => {
        pedantStarted.open();
        await pedantRelease.promise;
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: suite.PedantCleanReply }, finish_reason: suite.FinishReasonStop }],
            usage: suite.MockUsage,
          }),
          { status: suite.Status.Ok, headers: { [suite.ContentTypeHeader]: suite.JsonMime } },
        );
      },
      async () => {
        scribeStarted.open();
        await scribeRelease.promise;
        return new Response(
          JSON.stringify({ error: { message: `${suite.ScribeSecretFailurePrefix}${suite.ApiKey}` } }),
          { status: suite.Status.InternalError, headers: { [suite.ContentTypeHeader]: suite.JsonMime } },
        );
      },
      { text: suite.WorldStateNoOpReply },
    ], { store });

    const fake = createFakeModelCatalog({
      modelIds: [suite.DirectorModel, suite.ComposerModel],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
      scribeInterval: suite.One,
    });
    const player = store.createCharacter(campaign.id, {
      slug: suite.PlayerSlug,
      name: suite.PlayerName,
      isPlayer: true,
    });
    const lize = store.createCharacter(campaign.id, {
      slug: suite.LizeSlug,
      name: suite.LizeName,
      scribeSubjectId: suite.LizeSlug,
    });
    store.updateCampaign(campaign.id, {
      playerCharacterId: player.id,
      sceneState: {
        ...campaign.sceneState,
        location: suite.Location,
        presentIds: [player.id, lize.id],
      },
    });
    seedCampaignBook(store, campaign.id, lize.scribeSubjectId, lize.name);

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };
    const bookkeepingUrl = `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${campaign.id}${suite.PathSeparator}${suite.BookkeepingSegment}`;

    const missingRes = await fetch(
      `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${suite.MissingCampaignId}${suite.PathSeparator}${suite.BookkeepingSegment}`,
    );
    assert.equal(missingRes.status, suite.Status.NotFound);

    const methodNotAllowedRes = await fetch(bookkeepingUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({}),
    });
    assert.equal(methodNotAllowedRes.status, suite.Status.MethodNotAllowed);

    const turnRes = await fetch(
      `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${campaign.id}${suite.PathSeparator}${suite.TurnsSegment}`,
      {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ text: suite.UserTurnText, mode: TurnMode.Normal }),
      },
    );
    assert.equal(turnRes.status, suite.Status.Ok);
    const events = await readAllSseEvents(turnRes);
    const doneEvent = events.find((eventItem) => eventItem.event === suite.DoneEvent);
    assert.notEqual(doneEvent, undefined);
    assert.equal(doneEvent.data.bookkeepingPending, true);

    await pedantStarted.promise;

    const pendingStatusRes = await fetch(bookkeepingUrl);
    assert.equal(pendingStatusRes.status, suite.Status.Ok);
    assert.deepEqual(await pendingStatusRes.json(), {
      pending: true,
      lastCompletedSeq: suite.Zero,
      lastError: null,
    });

    const scenePatchRes = await fetch(
      `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${campaign.id}`,
      {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({
          sceneState: {
            ...campaign.sceneState,
            location: suite.UpdatedLocation,
            presentIds: [player.id, lize.id],
          },
        }),
      },
    );
    assert.equal(scenePatchRes.status, suite.Status.Ok);

    for (let pollIndex = suite.Zero; pollIndex < suite.RapidPollCount; pollIndex += suite.One) {
      const rapidRes = await fetch(bookkeepingUrl);
      assert.equal(rapidRes.status, suite.Status.Ok);
    }

    pedantRelease.open();
    await scribeStarted.promise;
    scribeRelease.open();

    const settledStatus = await waitForBookkeepingIdle(started.url, campaign.id);
    assert.equal(settledStatus.pending, false);
    assert.equal(settledStatus.lastCompletedSeq, suite.Two);
    assert.equal(typeof settledStatus.lastError, suite.StringType);
    assert.equal(settledStatus.lastError.includes(suite.ApiKey), false);

    const deleteLastRes = await fetch(
      `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${campaign.id}${suite.PathSeparator}${suite.TurnsSegment}${suite.PathSeparator}${suite.LastSegment}`,
      {
        method: suite.MethodDelete,
        headers: {
          [suite.OriginHeader]: started.url,
          [suite.CsrfHeader]: started.csrfToken,
        },
      },
    );
    assert.equal(deleteLastRes.status, suite.Status.Ok);

    const clearedStatusRes = await fetch(bookkeepingUrl);
    assert.equal(clearedStatusRes.status, suite.Status.Ok);
    assert.deepEqual(await clearedStatusRes.json(), {
      pending: false,
      lastCompletedSeq: suite.Zero,
      lastError: null,
    });
  });

  it(ASYNC_BOOKKEEPING_HTTP_SUITE.TestConflictingRoutesCoordination, { timeout: ASYNC_BOOKKEEPING_HTTP_SUITE.TestTimeoutMs }, async (testContext) => {
    const suite = ASYNC_BOOKKEEPING_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.DirectorModel,
        composer: suite.ComposerModel,
        main: suite.ComposerModel,
        recurring: suite.ComposerModel,
        scribe: suite.ComposerModel,
        brainRound: suite.ComposerModel,
      },
      scribeInterval: suite.One,
      pedantEnabled: false,
    });

    const turnOneScribeStarted = createGate();
    const turnOneScribeRelease = createGate();
    const turnTwoScribeStarted = createGate();
    const turnThreeScribeStarted = createGate();
    let lateAbortedWriteRan = false;
    let scribeIndex = suite.Zero;

    const { client } = createScriptedOpenRouterClient([
      {
        text: buildTaggedDirectorReply({
          location: suite.Location,
          day: suite.One,
          timeLabel: suite.TimeLabel,
          sceneType: SceneType.Public,
          presentSlugs: [suite.PlayerSlug, suite.LizeSlug],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: suite.DirectorDirective,
        }),
      },
      { type: suite.StreamType, text: buildNarratorTaggedText(suite.NarratorLineOne) },
      async () => {
        scribeIndex += suite.One;
        turnOneScribeStarted.open();
        await turnOneScribeRelease.promise;
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: suite.ScribeReplyOne }, finish_reason: suite.FinishReasonStop }],
            usage: suite.MockUsage,
          }),
          { status: suite.Status.Ok, headers: { [suite.ContentTypeHeader]: suite.JsonMime } },
        );
      },
      { text: suite.WorldStateNoOpReply },
      {
        text: buildTaggedDirectorReply({
          location: suite.Location,
          day: suite.One,
          timeLabel: suite.TimeLabel,
          sceneType: SceneType.Public,
          presentSlugs: [suite.PlayerSlug, suite.LizeSlug],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: suite.DirectorDirective,
        }),
      },
      { type: suite.StreamType, text: buildNarratorTaggedText(suite.NarratorLineTwo) },
      async ({ init }) => {
        scribeIndex += suite.One;
        if (scribeIndex === suite.Two) {
          turnTwoScribeStarted.open();
        }
        await waitForSignalAbort(init.signal);
        lateAbortedWriteRan = true;
        return new Response(JSON.stringify({}), { status: suite.Status.Ok });
      },
      {
        text: buildTaggedDirectorReply({
          location: suite.Location,
          day: suite.One,
          timeLabel: suite.TimeLabel,
          sceneType: SceneType.Public,
          presentSlugs: [suite.PlayerSlug, suite.LizeSlug],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: suite.DirectorDirective,
        }),
      },
      { type: suite.StreamType, text: buildNarratorTaggedText(suite.NarratorLineTwo) },
      async ({ init }) => {
        scribeIndex += suite.One;
        turnThreeScribeStarted.open();
        await waitForSignalAbort(init.signal);
        lateAbortedWriteRan = true;
        return new Response(JSON.stringify({}), { status: suite.Status.Ok });
      },
    ], { store });

    const fake = createFakeModelCatalog({
      modelIds: [suite.DirectorModel, suite.ComposerModel],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
      scribeInterval: suite.One,
    });
    const player = store.createCharacter(campaign.id, {
      slug: suite.PlayerSlug,
      name: suite.PlayerName,
      isPlayer: true,
    });
    const lize = store.createCharacter(campaign.id, {
      slug: suite.LizeSlug,
      name: suite.LizeName,
      scribeSubjectId: suite.LizeSlug,
    });
    store.updateCampaign(campaign.id, {
      playerCharacterId: player.id,
      sceneState: {
        ...campaign.sceneState,
        location: suite.Location,
        presentIds: [player.id, lize.id],
      },
    });
    seedCampaignBook(store, campaign.id, lize.scribeSubjectId, lize.name);

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };
    const campaignBase = `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${campaign.id}`;

    const turnOneRes = await fetch(`${campaignBase}${suite.PathSeparator}${suite.TurnsSegment}`, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ text: suite.UserTurnText, mode: TurnMode.Normal }),
    });
    const turnOneEvents = await readAllSseEvents(turnOneRes);
    const turnOneDone = turnOneEvents.find((eventItem) => eventItem.event === suite.DoneEvent);
    assert.equal(turnOneDone.data.bookkeepingPending, true);

    await turnOneScribeStarted.promise;

    const createCharPromise = fetch(`${campaignBase}${suite.PathSeparator}${suite.CharactersSegment}`, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({
        slug: suite.ExtraSlug,
        name: suite.ExtraName,
        isPlayer: false,
      }),
    });
    setTimeout(() => {
      turnOneScribeRelease.open();
    }, suite.PollDelayMs);

    const createCharRes = await createCharPromise;
    assert.equal(createCharRes.status, suite.Status.Created);

    const afterCharBookkeeping = await (
      await fetch(`${campaignBase}${suite.PathSeparator}${suite.BookkeepingSegment}`)
    ).json();
    assert.deepEqual(afterCharBookkeeping, {
      pending: false,
      lastCompletedSeq: suite.Two,
      lastError: null,
    });

    const savedBookLog = JSON.parse(store.getScribeBook(campaign.id).bookJson);
    const turnOrder = store.listTurns(campaign.id).items.map((turn) => ({
      id: turn.id,
      position: turn.seq,
    }));
    const bookState = ScribeReplay.run(savedBookLog, turnOrder);
    assert.equal(bookState.facts.some((fact) => fact.text === suite.ScribeFactOne), true);
    assert.equal(bookState.subjects.some((subject) => subject.name === suite.ExtraName), true);

    const dismissRes = await fetch(
      `${campaignBase}${suite.PathSeparator}${suite.FindingsSegment}${suite.PathSeparator}${suite.DismissAllSegment}`,
      {
        method: suite.MethodPost,
        headers: {
          [suite.OriginHeader]: started.url,
          [suite.CsrfHeader]: started.csrfToken,
        },
      },
    );
    assert.equal(dismissRes.status, suite.Status.Ok);

    const turnTwoRes = await fetch(`${campaignBase}${suite.PathSeparator}${suite.TurnsSegment}`, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ text: suite.UserTurnText, mode: TurnMode.Normal }),
    });
    const turnTwoEvents = await readAllSseEvents(turnTwoRes);
    const turnTwoDone = turnTwoEvents.find((eventItem) => eventItem.event === suite.DoneEvent);
    assert.equal(turnTwoDone.data.bookkeepingPending, true);
    await turnTwoScribeStarted.promise;

    const editRes = await fetch(
      `${campaignBase}${suite.PathSeparator}${suite.TurnsSegment}${suite.PathSeparator}${turnTwoDone.data.assistantTurn.id}`,
      {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ text: suite.EditedBeatText }),
      },
    );
    assert.equal(editRes.status, suite.Status.Ok);

    const deleteLastRes = await fetch(
      `${campaignBase}${suite.PathSeparator}${suite.TurnsSegment}${suite.PathSeparator}${suite.LastSegment}`,
      {
        method: suite.MethodDelete,
        headers: {
          [suite.OriginHeader]: started.url,
          [suite.CsrfHeader]: started.csrfToken,
        },
      },
    );
    assert.equal(deleteLastRes.status, suite.Status.Ok);

    const turnThreeRes = await fetch(`${campaignBase}${suite.PathSeparator}${suite.TurnsSegment}`, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ text: suite.UserTurnText, mode: TurnMode.Normal }),
    });
    await readAllSseEvents(turnThreeRes);
    await turnThreeScribeStarted.promise;

    const deleteCampaignRes = await fetch(campaignBase, {
      method: suite.MethodDelete,
      headers: {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
      },
    });
    assert.equal(deleteCampaignRes.status, suite.Status.Ok);
    assert.equal(store.getCampaign(campaign.id), null);
    assert.equal(lateAbortedWriteRan, false);
  });

  it(ASYNC_BOOKKEEPING_HTTP_SUITE.TestShutdownDrain, { timeout: ASYNC_BOOKKEEPING_HTTP_SUITE.TestTimeoutMs }, async (testContext) => {
    const suite = ASYNC_BOOKKEEPING_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.DirectorModel,
        composer: suite.ComposerModel,
        main: suite.ComposerModel,
        recurring: suite.ComposerModel,
        scribe: suite.ComposerModel,
        brainRound: suite.ComposerModel,
      },
      scribeInterval: suite.One,
      pedantEnabled: false,
    });

    const scribeStarted = createGate();
    let scribeDrained = false;
    let drainedBeforeSyncPush = false;

    const { client } = createScriptedOpenRouterClient([
      {
        text: buildTaggedDirectorReply({
          location: suite.Location,
          day: suite.One,
          timeLabel: suite.TimeLabel,
          sceneType: SceneType.Public,
          presentSlugs: [suite.PlayerSlug, suite.LizeSlug],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: suite.DirectorDirective,
        }),
      },
      { type: suite.StreamType, text: buildNarratorTaggedText(suite.NarratorLineOne) },
      async ({ init }) => {
        scribeStarted.open();
        try {
          return await waitForSignalAbort(init.signal);
        } finally {
          scribeDrained = true;
        }
      },
    ], { store });

    const syncService = {
      /**
       * @returns {Promise<object>}
       */
      async pullOnStartup() {
        return { status: suite.SyncInSync, head: suite.SyncHeadOne, offline: false };
      },
      /**
       * @returns {Promise<object>}
       */
      async pushSnapshot() {
        drainedBeforeSyncPush = scribeDrained;
        return { status: suite.SyncSaved, saved: true, head: suite.SyncHeadTwo };
      },
    };

    const fake = createFakeModelCatalog({
      modelIds: [suite.DirectorModel, suite.ComposerModel],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      syncService,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    testContext.after(() => {
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
      scribeInterval: suite.One,
    });
    const player = store.createCharacter(campaign.id, {
      slug: suite.PlayerSlug,
      name: suite.PlayerName,
      isPlayer: true,
    });
    const lize = store.createCharacter(campaign.id, {
      slug: suite.LizeSlug,
      name: suite.LizeName,
      scribeSubjectId: suite.LizeSlug,
    });
    store.updateCampaign(campaign.id, {
      playerCharacterId: player.id,
      sceneState: {
        ...campaign.sceneState,
        location: suite.Location,
        presentIds: [player.id, lize.id],
      },
    });

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };

    const turnRes = await fetch(
      `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${campaign.id}${suite.PathSeparator}${suite.TurnsSegment}`,
      {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ text: suite.UserTurnText, mode: TurnMode.Normal }),
      },
    );
    const turnEvents = await readAllSseEvents(turnRes);
    assert.equal(turnEvents.find((eventItem) => eventItem.event === suite.DoneEvent).data.bookkeepingPending, true);

    await scribeStarted.promise;
    await server.stop();
    assert.equal(scribeDrained, true);
    assert.equal(drainedBeforeSyncPush, true);
  });

  it(ASYNC_BOOKKEEPING_HTTP_SUITE.TestDeleteBlocksConcurrentMuseAndBrain, { timeout: ASYNC_BOOKKEEPING_HTTP_SUITE.TestTimeoutMs }, async (testContext) => {
    const suite = ASYNC_BOOKKEEPING_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.DirectorModel,
        composer: suite.ComposerModel,
        main: suite.ComposerModel,
        recurring: suite.ComposerModel,
        scribe: suite.ComposerModel,
        brainRound: suite.ComposerModel,
      },
      scribeInterval: suite.One,
      pedantEnabled: false,
    });

    const scribeStarted = createGate();
    const abortObserved = createGate();
    const drainGate = createGate();

    const { client } = createScriptedOpenRouterClient([
      {
        text: buildTaggedDirectorReply({
          location: suite.Location,
          day: suite.One,
          timeLabel: suite.TimeLabel,
          sceneType: SceneType.Public,
          presentSlugs: [suite.PlayerSlug, suite.LizeSlug],
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: suite.DirectorDirective,
        }),
      },
      { type: suite.StreamType, text: buildNarratorTaggedText(suite.NarratorLineOne) },
      async ({ init }) => {
        scribeStarted.open();
        try {
          return await waitForSignalAbort(init.signal);
        } finally {
          abortObserved.open();
          await drainGate.promise;
        }
      },
    ], { store });

    const fake = createFakeModelCatalog({
      modelIds: [suite.DirectorModel, suite.ComposerModel],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      drainGate.open();
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
      scribeInterval: suite.One,
    });
    const player = store.createCharacter(campaign.id, {
      slug: suite.PlayerSlug,
      name: suite.PlayerName,
      isPlayer: true,
    });
    const lize = store.createCharacter(campaign.id, {
      slug: suite.LizeSlug,
      name: suite.LizeName,
      scribeSubjectId: suite.LizeSlug,
    });
    store.updateCampaign(campaign.id, {
      playerCharacterId: player.id,
      sceneState: {
        ...campaign.sceneState,
        location: suite.Location,
        presentIds: [player.id, lize.id],
      },
    });

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };
    const campaignBase = `${started.url}${suite.CampaignsPath}${suite.PathSeparator}${campaign.id}`;

    const turnRes = await fetch(`${campaignBase}${suite.PathSeparator}${suite.TurnsSegment}`, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ text: suite.UserTurnText, mode: TurnMode.Normal }),
    });
    const turnEvents = await readAllSseEvents(turnRes);
    assert.equal(turnEvents.find((eventItem) => eventItem.event === suite.DoneEvent).data.bookkeepingPending, true);

    await scribeStarted.promise;

    const deletePromise = fetch(campaignBase, {
      method: suite.MethodDelete,
      headers: {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
      },
    });
    await abortObserved.promise;

    const [museRes, brainRes] = await Promise.all([
      fetch(`${campaignBase}${suite.PathSeparator}${suite.MemorySegment}${suite.PathSeparator}${suite.MuseSegment}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      }),
      fetch(`${campaignBase}${suite.PathSeparator}${suite.BrainSegment}${suite.PathSeparator}${suite.RoundsSegment}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      }),
    ]);
    assert.equal(museRes.status, suite.Status.Conflict);
    assert.equal(brainRes.status, suite.Status.Conflict);

    drainGate.open();
    const deleteRes = await deletePromise;
    assert.equal(deleteRes.status, suite.Status.Ok);
    assert.deepEqual(await deleteRes.json(), { deleted: true });
    assert.equal(store.getCampaign(campaign.id), null);
  });
});

const Stage4HttpSuite = Object.freeze({
  SuiteName: 'Story Drive Stage 4 HTTP API (Ensemble encounter-npcs, personality validation, standalone forced encounters)',
  TestCrudName: 'supports Ensemble GET/POST/PATCH/DELETE /encounter-npcs with manner/wants/limit 600-char boundary and angle-bracket guards',
  TestStandaloneRegenDeleteName: 'supports POST /turns/regenerate and DELETE /turns/last on standalone empty forced encounter turns while protecting opening turns with 404',
  MemoryDb: ':memory:',
  ApiKey: 'sk-stage4-http-key',
  CampaignTitle: 'Stage 4 Ensemble Harbor',
  SoloTitle: 'Stage 4 Solo Pier',
  Location: 'Harbor Gate',
  DirectorModel: 'openrouter/stage4-dir',
  ComposerModel: 'openrouter/stage4-comp',
  MainModel: 'openrouter/stage4-main',
  RecurringModel: 'openrouter/stage4-rec',
  ScribeModel: 'openrouter/stage4-scribe',
  HeaderOrigin: 'origin',
  HeaderCsrf: 'x-worlds-csrf',
  HeaderContentType: 'content-type',
  JsonMime: 'application/json',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  MethodDelete: 'DELETE',
  CampaignsPrefix: '/api/campaigns/',
  EncounterNpcsSegment: 'encounter-npcs',
  TurnsSegment: 'turns',
  RegenerateSegment: 'regenerate',
  LastSegment: 'last',
  PathSlash: '/',
  StatusBadRequest: 400,
  StatusNotFound: 404,
  Zero: 0,
  One: 1,
  Two: 2,
  MaxPersonalityChars: 600,
  TooLongPersonalityChars: 601,
  CharM: 'm',
  CharW: 'w',
  CharL: 'l',
  NpcHandle: 'watchman-tavin',
  NpcName: 'Tavin',
  NpcRole: 'Dock Watch',
  NpcManner: 'taps lantern glass before speaking',
  NpcWants: 'check cargo manifests before curfew',
  NpcLimit: 'never accepts bribes from smugglers',
  NpcPatchedManner: 'lowers lantern hood near alleys',
  NpcPatchedWants: 'track who slipped past the gate',
  NpcPatchedLimit: 'never harms unarmed dockhands',
  ForbiddenAngleValue: 'peeks <script>alert(1)</script>',
  EmptyText: '',
  OocNudgeText: 'Keep the watchman suspicious but polite.',
  OpeningText: 'Lantern light catches wet cobblestones along the pier.',
  DirectorStandaloneXml: [
    '<scene_state scene_number="1" day="1" time_label="Night" location="Harbor Gate" scene_type="public"/>',
    '<npc_add handle="courier-pip" name="Pip" species="Human" role="Runner" manner="shifts from foot to foot" wants="deliver sealed note" limit="never opens wax seals">Quick-eyed messenger.</npc_add>',
    '<narrator>A breathless runner darts under the gate arch.</narrator>',
  ].join('\n'),
  DirectorRegenXml: [
    '<scene_state scene_number="1" day="1" time_label="Night" location="Harbor Gate" scene_type="public"/>',
    '<npc_stay handle="watchman-tavin"/>',
    '<narrator>A different courier appears carrying an urgent lantern.</narrator>',
  ].join('\n'),
  NarratorStandaloneProse: 'Tavin raises a hand as a breathless runner skids to a stop by the gate.',
  NarratorRegenProse: 'Tavin turns toward a lantern-bearing messenger hurrying down the quay.',
  EventCommitted: 'committed',
  PersonalityKeys: Object.freeze(['manner', 'wants', 'limit']),
});

describe(Stage4HttpSuite.SuiteName, () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {Array<object>} [clientHandlers]
   * @returns {Promise<{store: SqliteStore, started: {url: string, csrfToken: string}, headers: Record<string, string>, api: WorldsApi}>}
   * @throws {Error}
   */
  async function startStage4Server(clientHandlers = []) {
    const suite = Stage4HttpSuite;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(suite.MemoryDb);
    const models = {
      director: suite.DirectorModel,
      composer: suite.ComposerModel,
      main: suite.MainModel,
      recurring: suite.RecurringModel,
      scribe: suite.ScribeModel,
    };
    store.updateSettings({
      models,
      publicOdds: suite.Zero,
      privateOdds: suite.Zero,
      scribeInterval: suite.Zero,
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient(clientHandlers, { store });
    const fake = createFakeModelCatalog({ modelIds: Object.values(models) });
    await fake.catalog.listModels();
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      [suite.HeaderOrigin]: started.url,
      [suite.HeaderCsrf]: started.csrfToken,
      [suite.HeaderContentType]: suite.JsonMime,
    };
    const api = new WorldsApi({
      baseUrl: started.url,
      csrfToken: started.csrfToken,
      /**
       * @param {string | URL | Request} requestUrl
       * @param {RequestInit} [requestInit]
       * @returns {Promise<Response>}
       * @throws {Error}
       */
      fetchImpl: async (requestUrl, requestInit) => {
        return await globalThis.fetch(requestUrl, {
          ...requestInit,
          headers: { ...requestInit.headers, [suite.HeaderOrigin]: started.url },
        });
      },
    });
    return { store, started, headers, api };
  }

  it(Stage4HttpSuite.TestCrudName, async () => {
    const suite = Stage4HttpSuite;
    const { store, started, headers, api } = await startStage4Server();
    const ensemble = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
    });
    const npcBaseUrl = `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.PathSlash}${suite.EncounterNpcsSegment}`;

    const created = await api.createEncounterNpc(ensemble.id, {
      handle: suite.NpcHandle,
      name: suite.NpcName,
      role: suite.NpcRole,
      manner: suite.NpcManner,
      wants: suite.NpcWants,
      limit: suite.NpcLimit,
    });
    assert.equal(created.manner, suite.NpcManner);
    assert.equal(created.wants, suite.NpcWants);
    assert.equal(created.limit, suite.NpcLimit);

    const exactBoundary = await api.createEncounterNpc(ensemble.id, {
      name: suite.NpcName,
      manner: suite.CharM.repeat(suite.MaxPersonalityChars),
      wants: suite.CharW.repeat(suite.MaxPersonalityChars),
      limit: suite.CharL.repeat(suite.MaxPersonalityChars),
    });
    assert.equal(exactBoundary.manner.length, suite.MaxPersonalityChars);
    assert.equal(exactBoundary.wants.length, suite.MaxPersonalityChars);
    assert.equal(exactBoundary.limit.length, suite.MaxPersonalityChars);

    for (const fieldKey of suite.PersonalityKeys) {
      const tooLongRes = await fetch(npcBaseUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          name: suite.NpcName,
          [fieldKey]: suite.CharM.repeat(suite.TooLongPersonalityChars),
        }),
      });
      assert.equal(tooLongRes.status, suite.StatusBadRequest);

      const angleRes = await fetch(`${npcBaseUrl}${suite.PathSlash}${created.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ [fieldKey]: suite.ForbiddenAngleValue }),
      });
      assert.equal(angleRes.status, suite.StatusBadRequest);

      const tooLongPatchRes = await fetch(`${npcBaseUrl}${suite.PathSlash}${created.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ [fieldKey]: suite.CharW.repeat(suite.TooLongPersonalityChars) }),
      });
      assert.equal(tooLongPatchRes.status, suite.StatusBadRequest);
    }

    const updated = await api.updateEncounterNpc(ensemble.id, created.id, {
      manner: suite.NpcPatchedManner,
      wants: suite.NpcPatchedWants,
      limit: suite.NpcPatchedLimit,
    });
    assert.equal(updated.manner, suite.NpcPatchedManner);
    assert.equal(updated.wants, suite.NpcPatchedWants);
    assert.equal(updated.limit, suite.NpcPatchedLimit);

    const listed = await api.listEncounterNpcs(ensemble.id, { active: true });
    assert.equal(listed.total, suite.Two);
    const listedCreated = listed.items.find((npc) => npc.id === created.id);
    assert.equal(listedCreated.manner, suite.NpcPatchedManner);
    assert.equal(listedCreated.wants, suite.NpcPatchedWants);
    assert.equal(listedCreated.limit, suite.NpcPatchedLimit);

    const deleted = await api.deleteEncounterNpc(ensemble.id, created.id);
    assert.deepEqual(deleted, { deleted: true, id: created.id });
    assert.equal((await api.listEncounterNpcs(ensemble.id, { active: true })).total, suite.One);
  });

  it(Stage4HttpSuite.TestStandaloneRegenDeleteName, async () => {
    const suite = Stage4HttpSuite;
    const { store, started, headers, api } = await startStage4Server([
      { text: suite.DirectorStandaloneXml },
      { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText(suite.NarratorStandaloneProse) },
      { text: suite.DirectorRegenXml },
      { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText(suite.NarratorRegenProse) },
    ]);

    const createdWizard = store.createCampaignFromWizard({
      campaignType: CampaignType.Solo,
      title: suite.SoloTitle,
      sceneState: {
        sceneNumber: suite.One,
        day: suite.One,
        location: suite.Location,
        sceneType: SceneType.Public,
        presentIds: [],
        remoteIds: [],
        offscreenNotes: {},
      },
      openingMessage: suite.OpeningText,
    });
    const solo = createdWizard.campaign;
    const baselineNpc = store.createEncounterNpc(solo.id, {
      handle: suite.NpcHandle,
      name: suite.NpcName,
      role: suite.NpcRole,
      manner: suite.NpcManner,
      wants: suite.NpcWants,
      limit: suite.NpcLimit,
    });

    const regenUrl = `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.PathSlash}${suite.TurnsSegment}${suite.PathSlash}${suite.RegenerateSegment}`;
    const deleteUrl = `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.PathSlash}${suite.TurnsSegment}${suite.PathSlash}${suite.LastSegment}`;

    const openingRegenRes = await fetch(regenUrl, { method: suite.MethodPost, headers, body: JSON.stringify({}) });
    assert.equal(openingRegenRes.status, suite.StatusNotFound);

    const openingDeleteRes = await fetch(deleteUrl, { method: suite.MethodDelete, headers });
    assert.equal(openingDeleteRes.status, suite.StatusNotFound);

    const turnEvents = [];
    await api.runTurn(
      solo.id,
      { text: suite.EmptyText, mode: TurnMode.Encounter, oocNudge: suite.OocNudgeText },
      {
        onEvent: (eventItem) => {
          turnEvents.push(eventItem);
        },
      },
    );
    const committedEvent = turnEvents.find((eventItem) => eventItem.event === suite.EventCommitted);
    assert.notEqual(committedEvent, undefined);
    assert.equal(committedEvent.data.userTurn, null);
    assert.equal(committedEvent.data.assistantTurn.role, TurnRole.Assistant);
    assert.equal(committedEvent.data.assistantTurn.mode, TurnMode.Encounter);
    assert.equal(committedEvent.data.assistantTurn.oocNudge, suite.OocNudgeText);
    assert.equal(committedEvent.data.assistantTurn.seq, suite.Two);
    assert.equal(store.listAllEncounterNpcs(solo.id).length, suite.Two);

    const regenEvents = [];
    await api.regenerateLastTurn(solo.id, {
      onEvent: (eventItem) => {
        regenEvents.push(eventItem);
      },
    });
    const regenCommitted = regenEvents.find((eventItem) => eventItem.event === suite.EventCommitted);
    assert.notEqual(regenCommitted, undefined);
    assert.equal(regenCommitted.data.userTurn, null);
    assert.equal(regenCommitted.data.assistantTurn.seq, suite.Two);
    assert.equal(regenCommitted.data.assistantTurn.oocNudge, suite.OocNudgeText);
    assert.equal(regenCommitted.data.assistantTurn.beats[suite.Zero].text, suite.NarratorRegenProse);
    assert.equal(store.listAllEncounterNpcs(solo.id).length, suite.One);

    const deleted = await api.deleteLastTurnPair(solo.id);
    assert.equal(deleted.deletedUserTurnId, null);
    assert.equal(deleted.deletedAssistantTurnId, regenCommitted.data.assistantTurn.id);
    assert.deepEqual(deleted.deletedSeqs, [suite.Two]);
    assert.equal(deleted.restoredEncounterNpcs.length, suite.One);
    assert.equal(deleted.restoredEncounterNpcs[suite.Zero].id, baselineNpc.id);

    const afterDeleteTurns = store.listTurns(solo.id, { limit: suite.Two });
    assert.equal(afterDeleteTurns.items.length, suite.One);
    assert.equal(afterDeleteTurns.items[suite.Zero].seq, suite.One);

    const postDeleteOpeningRegen = await fetch(regenUrl, { method: suite.MethodPost, headers, body: JSON.stringify({}) });
    assert.equal(postDeleteOpeningRegen.status, suite.StatusNotFound);
  });
});

const Stage5HttpSuite = Object.freeze({
  SuiteName: 'Story Drive Stage 5 HTTP API (World Lorebook category/multiline & Campaign Hooks CRUD/wizard/SSE)',
  TestGlossaryName: 'filters /glossary by category, validates 4000/2000 multiline content & secretNotes, and searches secretNotes',
  TestHooksCrudName: 'supports /hooks CRUD with CSRF, validation, monotonic codes, status resets, 404s, and 409 idle lock',
  TestWizardName: 'persists hooks and typed multiline World Lorebook entries via POST /api/campaigns/from-wizard',
  TestSseAndRollbackName: 'forwards live hooks in SSE committed and done events and returns restoredHooks on DELETE /turns/last',
  MemoryDb: ':memory:',
  ApiKey: 'sk-stage5-http-key',
  DirectorModel: 'openrouter/stage5-dir',
  ComposerModel: 'openrouter/stage5-comp',
  MainModel: 'openrouter/stage5-main',
  RecurringModel: 'openrouter/stage5-rec',
  ScribeModel: 'openrouter/stage5-scribe',
  CampaignTitle: 'Echoes of Eldoria HTTP',
  WizardTitle: 'Echoes of Eldoria Wizard',
  WizardPremise: 'Frontier trouble in the Greyward Reach.',
  Location: 'The Broken Ward',
  HeaderOrigin: 'origin',
  HeaderCsrf: 'x-worlds-csrf',
  HeaderContentType: 'content-type',
  JsonMime: 'application/json',
  MethodGet: 'GET',
  MethodPost: 'POST',
  CampaignsPrefix: '/api/campaigns/',
  GlossarySegment: 'glossary',
  HooksSegment: 'hooks',
  CategoryQueryPrefix: '?category=',
  EmptyText: '',
  PathSlash: '/',
  MissingId: 'missing-hook-id',
  UnknownCategory: 'invalid-category',
  UnknownStatus: 'expired',
  UnknownKeyPayload: Object.freeze({ text: 'Valid hook', bogus: true }),
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusForbidden: 403,
  StatusNotFound: 404,
  StatusConflict: 409,
  Zero: 0,
  One: 1,
  Two: 2,
  DayOne: 1,
  MaxConflictAttempts: 20,
  PollDelayMs: 10,
  MaxDefLen: 4000,
  TooLongDefLen: 4001,
  MaxSecretLen: 2000,
  TooLongSecretLen: 2001,
  MaxHookLen: 600,
  TooLongHookLen: 601,
  FillCharD: 'd',
  FillCharS: 's',
  FillCharH: 'h',
  TermRegency: 'The Calderon Regency',
  TermBrokenWard: 'The Broken Ward',
  AliasRegency: 'The Regency',
  MultilineDef: 'Expansionist military-noble council.\n\nAnnexed Aurelion seven years ago.',
  MultilineSecret: 'Retains Shadow Veil for cleanups.\n\nCracking Covenant Seals in secret.',
  SecretSearchQuery: 'Covenant Seals',
  XssSnippet: 'Danger <script>alert(1)</script>',
  HookOneText: 'A courier collapses outside The Broken Ward clutching a black-wax Calderon warrant.',
  HookTwoText: 'Rumors spread of a fresh Dungeon rift opening beneath the old Korsmark road.',
  HookThreeText: 'Ironledger Syndicate buyers offer silver for unregistered wardstones.',
  HookEditedText: 'A bloodied Calderon courier warns of Shadow Veil trackers nearby.',
  HookConsequence: 'The Broken Ward barricaded the cellar before dusk.',
  CodeH1: 'H1',
  CodeH2: 'H2',
  CodeH3: 'H3',
  OpeningProse: 'Mist rolls past the cracked Wardstone outside The Broken Ward.',
  PlayerAction: 'Frost checks the courier coat for seals.',
  DirectorHookStartXml: [
    '<scene_state scene_number="1" day="1" time_label="Dusk" location="The Broken Ward" scene_type="public"/>',
    '<hook_start id="H1"/>',
    '<narrator>The courier groans and presses a wax-sealed scroll into Frost hand.</narrator>',
  ].join('\n'),
  NarratorHookProse: 'The dying courier presses a black-wax Calderon scroll into your palm.',
  EventCommitted: 'committed',
  EventDone: 'done',
  DefaultEncounterConfig: Object.freeze({
    forcedRelation: '',
    groupSizeMin: 1,
    groupSizeMax: 2,
    regionNotes: 'Borderland wayhouse.',
  }),
});

describe(Stage5HttpSuite.SuiteName, () => {
  const cleanups = [];

  after(async () => {
    for (const cleanupFn of cleanups) {
      await cleanupFn();
    }
  });

  /**
   * @param {Array<object>} [clientHandlers]
   * @returns {Promise<{store: SqliteStore, started: {url: string, csrfToken: string}, headers: Record<string, string>, api: WorldsApi}>}
   * @throws {Error}
   */
  async function startStage5Server(clientHandlers = []) {
    const suite = Stage5HttpSuite;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(suite.MemoryDb);
    const models = {
      director: suite.DirectorModel,
      composer: suite.ComposerModel,
      main: suite.MainModel,
      recurring: suite.RecurringModel,
      scribe: suite.ScribeModel,
    };
    store.updateSettings({
      models,
      publicOdds: suite.Zero,
      privateOdds: suite.Zero,
      scribeInterval: suite.Zero,
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient(clientHandlers, { store });
    const fake = createFakeModelCatalog({ modelIds: Object.values(models) });
    await fake.catalog.listModels();
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    cleanups.push(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
      [suite.HeaderOrigin]: started.url,
      [suite.HeaderCsrf]: started.csrfToken,
      [suite.HeaderContentType]: suite.JsonMime,
    };
    const api = new WorldsApi({
      baseUrl: started.url,
      csrfToken: started.csrfToken,
      /**
       * @param {string | URL | Request} requestUrl
       * @param {RequestInit} [requestInit]
       * @returns {Promise<Response>}
       * @throws {Error}
       */
      fetchImpl: async (requestUrl, requestInit) => {
        const mergedHeaders = {
          ...(requestInit?.headers ?? {}),
          [suite.HeaderOrigin]: started.url,
        };
        return await fetch(requestUrl, { ...requestInit, headers: mergedHeaders });
      },
    });
    return { store, started, headers, api };
  }

  it(Stage5HttpSuite.TestGlossaryName, async () => {
    const suite = Stage5HttpSuite;
    const { store, started, headers, api } = await startStage5Server();
    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Solo,
    });

    const createdRegency = await api.createGlossaryEntry(campaign.id, {
      term: suite.TermRegency,
      category: LoreCategory.Faction,
      aliases: [suite.AliasRegency],
      definition: suite.MultilineDef,
      secretNotes: suite.MultilineSecret,
      alwaysActive: false,
    });
    assert.equal(createdRegency.category, LoreCategory.Faction);
    assert.equal(createdRegency.definition, suite.MultilineDef);
    assert.equal(createdRegency.secretNotes, suite.MultilineSecret);

    await api.createGlossaryEntry(campaign.id, {
      term: suite.TermBrokenWard,
      category: LoreCategory.Location,
      aliases: [],
      definition: suite.FillCharD.repeat(suite.MaxDefLen),
      secretNotes: suite.FillCharS.repeat(suite.MaxSecretLen),
      alwaysActive: true,
    });

    const factionsOnly = await api.listGlossary(campaign.id, { category: LoreCategory.Faction });
    assert.equal(factionsOnly.total, suite.One);
    assert.equal(factionsOnly.items[suite.Zero].term, suite.TermRegency);

    const emptyCategoryRes = await fetch(
      `${started.url}${suite.CampaignsPrefix}${campaign.id}${suite.PathSlash}${suite.GlossarySegment}${suite.CategoryQueryPrefix}`,
      { method: suite.MethodGet, headers },
    );
    assert.equal(emptyCategoryRes.status, suite.StatusOk);
    const emptyCategoryJson = await emptyCategoryRes.json();
    assert.equal(emptyCategoryJson.total, suite.Two);

    const invalidCategoryRes = await fetch(
      `${started.url}${suite.CampaignsPrefix}${campaign.id}${suite.PathSlash}${suite.GlossarySegment}${suite.CategoryQueryPrefix}${suite.UnknownCategory}`,
      { method: suite.MethodGet, headers },
    );
    assert.equal(invalidCategoryRes.status, suite.StatusBadRequest);

    const secretMatched = await api.listGlossary(campaign.id, { query: suite.SecretSearchQuery });
    assert.equal(secretMatched.total, suite.One);
    assert.equal(secretMatched.items[suite.Zero].id, createdRegency.id);

    const updated = await api.updateGlossaryEntry(campaign.id, createdRegency.id, {
      category: LoreCategory.Rule,
      secretNotes: suite.EmptyText,
    });
    assert.equal(updated.category, LoreCategory.Rule);
    assert.equal(updated.secretNotes, suite.EmptyText);

    await assert.rejects(
      () => api.createGlossaryEntry(campaign.id, {
        term: suite.TermRegency,
        definition: suite.FillCharD.repeat(suite.TooLongDefLen),
      }),
      (err) => err.statusCode === suite.StatusBadRequest,
    );
    await assert.rejects(
      () => api.createGlossaryEntry(campaign.id, {
        term: suite.AliasRegency,
        definition: suite.MultilineDef,
        secretNotes: suite.FillCharS.repeat(suite.TooLongSecretLen),
      }),
      (err) => err.statusCode === suite.StatusBadRequest,
    );
    await assert.rejects(
      () => api.createGlossaryEntry(campaign.id, {
        term: suite.AliasRegency,
        definition: suite.XssSnippet,
      }),
      (err) => err.statusCode === suite.StatusBadRequest,
    );
  });

  it(Stage5HttpSuite.TestHooksCrudName, async () => {
    const suite = Stage5HttpSuite;
    let releaseTurn = null;
    const turnGate = new Promise((resolve) => {
      releaseTurn = resolve;
    });
    const { store, started, headers, api } = await startStage5Server([
      /**
       * @returns {Promise<Response>}
       */
      async () => {
        await turnGate;
        return new Response(
          JSON.stringify({ choices: [{ message: { content: suite.DirectorHookStartXml } }] }),
          { status: suite.StatusOk, headers: { [suite.HeaderContentType]: suite.JsonMime } },
        );
      },
      { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText(suite.NarratorHookProse) },
    ]);
    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Solo,
    });
    const hooksUrl = `${started.url}${suite.CampaignsPrefix}${campaign.id}${suite.PathSlash}${suite.HooksSegment}`;

    const noCsrfRes = await fetch(hooksUrl, {
      method: suite.MethodPost,
      headers: {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderContentType]: suite.JsonMime,
      },
      body: JSON.stringify({ text: suite.HookOneText }),
    });
    assert.equal(noCsrfRes.status, suite.StatusForbidden);

    const badKeysRes = await fetch(hooksUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify(suite.UnknownKeyPayload),
    });
    assert.equal(badKeysRes.status, suite.StatusBadRequest);

    await assert.rejects(
      () => api.createHook(campaign.id, { text: suite.FillCharH.repeat(suite.TooLongHookLen) }),
      (err) => err.statusCode === suite.StatusBadRequest,
    );
    await assert.rejects(
      () => api.createHook(campaign.id, { text: suite.XssSnippet }),
      (err) => err.statusCode === suite.StatusBadRequest,
    );

    const h1 = await api.createHook(campaign.id, { text: suite.HookOneText });
    const h2 = await api.createHook(campaign.id, { text: suite.FillCharH.repeat(suite.MaxHookLen) });
    assert.equal(h1.code, suite.CodeH1);
    assert.equal(h1.status, HookStatus.Unused);
    assert.equal(h2.code, suite.CodeH2);

    const deletedH1 = await api.deleteHook(campaign.id, h1.id);
    assert.deepEqual(deletedH1, { deleted: true, id: h1.id });

    const h3 = await api.createHook(campaign.id, { text: suite.HookThreeText });
    assert.equal(h3.code, suite.CodeH3);

    const activeHook = await api.updateHook(campaign.id, h3.id, {
      text: suite.HookEditedText,
      status: HookStatus.Active,
    });
    assert.equal(activeHook.status, HookStatus.Active);
    assert.equal(activeHook.text, suite.HookEditedText);

    const resolvedHook = await api.updateHook(campaign.id, h3.id, {
      status: HookStatus.Resolved,
      consequence: suite.HookConsequence,
    });
    assert.equal(resolvedHook.status, HookStatus.Resolved);
    assert.equal(resolvedHook.consequence, suite.HookConsequence);

    const resetHook = await api.updateHook(campaign.id, h3.id, {
      status: HookStatus.Unused,
    });
    assert.equal(resetHook.status, HookStatus.Unused);
    assert.equal(resetHook.consequence, suite.EmptyText);
    assert.equal(resetHook.startedTurnSeq, null);
    assert.equal(resetHook.resolvedTurnSeq, null);

    await assert.rejects(
      () => api.updateHook(campaign.id, h3.id, { status: suite.UnknownStatus }),
      (err) => err.statusCode === suite.StatusBadRequest,
    );
    await assert.rejects(
      () => api.updateHook(campaign.id, suite.MissingId, { status: HookStatus.Active }),
      (err) => err.statusCode === suite.StatusNotFound,
    );
    await assert.rejects(
      () => api.deleteHook(campaign.id, suite.MissingId),
      (err) => err.statusCode === suite.StatusNotFound,
    );

    const inFlightTurn = api.runTurn(
      campaign.id,
      { text: suite.PlayerAction },
      { onEvent: () => {} },
    );

    let sawConflict = false;
    for (let attempt = suite.Zero; attempt < suite.MaxConflictAttempts; attempt += suite.One) {
      try {
        await api.createHook(campaign.id, { text: suite.HookTwoText });
      } catch (err) {
        if (err.statusCode === suite.StatusConflict) {
          sawConflict = true;
          break;
        }
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, suite.PollDelayMs));
    }
    assert.equal(sawConflict, true);
    await assert.rejects(
      () => api.updateHook(campaign.id, h3.id, { status: HookStatus.Active }),
      (err) => err.statusCode === suite.StatusConflict,
    );
    await assert.rejects(
      () => api.deleteHook(campaign.id, h3.id),
      (err) => err.statusCode === suite.StatusConflict,
    );

    releaseTurn();
    await inFlightTurn;
  });

  it(Stage5HttpSuite.TestWizardName, async () => {
    const suite = Stage5HttpSuite;
    const { api } = await startStage5Server();

    const created = await api.createCampaignFromWizard({
      campaignType: CampaignType.Solo,
      title: suite.WizardTitle,
      premise: suite.WizardPremise,
      encounterConfig: suite.DefaultEncounterConfig,
      sceneState: {
        location: suite.Location,
        day: suite.DayOne,
        sceneType: SceneType.Public,
      },
      glossary: [
        {
          term: suite.TermRegency,
          category: LoreCategory.Faction,
          aliases: [suite.AliasRegency],
          definition: suite.MultilineDef,
          secretNotes: suite.MultilineSecret,
          alwaysActive: false,
        },
        {
          term: suite.TermBrokenWard,
          category: LoreCategory.Location,
          aliases: [],
          definition: suite.Location,
          secretNotes: suite.EmptyText,
          alwaysActive: true,
        },
      ],
      hooks: [suite.HookOneText, suite.HookTwoText],
      openingMessage: suite.OpeningProse,
    });

    assert.equal(created.glossaryCount, suite.Two);
    assert.equal(created.hookCount, suite.Two);
    assert.equal(created.openingTurnCount, suite.One);

    const hooksPage = await api.listHooks(created.campaign.id);
    assert.equal(hooksPage.items.length, suite.Two);
    assert.equal(hooksPage.items[suite.Zero].code, suite.CodeH1);
    assert.equal(hooksPage.items[suite.Zero].text, suite.HookOneText);
    assert.equal(hooksPage.items[suite.Zero].status, HookStatus.Unused);
    assert.equal(hooksPage.items[suite.One].code, suite.CodeH2);
    assert.equal(hooksPage.items[suite.One].text, suite.HookTwoText);

    const factionLore = await api.listGlossary(created.campaign.id, { category: LoreCategory.Faction });
    assert.equal(factionLore.total, suite.One);
    assert.equal(factionLore.items[suite.Zero].secretNotes, suite.MultilineSecret);
  });

  it(Stage5HttpSuite.TestSseAndRollbackName, async () => {
    const suite = Stage5HttpSuite;
    const { store, api } = await startStage5Server([
      { text: suite.DirectorHookStartXml },
      { type: STREAM_HANDLER_TYPE, text: buildNarratorTaggedText(suite.NarratorHookProse) },
    ]);

    const created = await api.createCampaignFromWizard({
      campaignType: CampaignType.Solo,
      title: suite.CampaignTitle,
      premise: suite.WizardPremise,
      encounterConfig: suite.DefaultEncounterConfig,
      sceneState: {
        location: suite.Location,
        day: suite.DayOne,
        sceneType: SceneType.Public,
      },
      hooks: [suite.HookOneText],
      openingMessage: suite.OpeningProse,
    });

    const streamEvents = [];
    await api.runTurn(
      created.campaign.id,
      { text: suite.PlayerAction },
      {
        onEvent: (eventItem) => {
          streamEvents.push(eventItem);
        },
      },
    );

    const committedEvent = streamEvents.find((eventItem) => eventItem.event === suite.EventCommitted);
    const doneEvent = streamEvents.find((eventItem) => eventItem.event === suite.EventDone);
    assert.notEqual(committedEvent, undefined);
    assert.notEqual(doneEvent, undefined);
    assert.equal(Array.isArray(committedEvent.data.hooks), true);
    assert.equal(committedEvent.data.hooks.length, suite.One);
    assert.equal(committedEvent.data.hooks[suite.Zero].code, suite.CodeH1);
    assert.equal(committedEvent.data.hooks[suite.Zero].status, HookStatus.Active);
    assert.deepEqual(doneEvent.data.hooks, committedEvent.data.hooks);

    const deleted = await api.deleteLastTurnPair(created.campaign.id);
    assert.equal(Array.isArray(deleted.restoredHooks), true);
    assert.equal(deleted.restoredHooks.length, suite.One);
    assert.equal(deleted.restoredHooks[suite.Zero].code, suite.CodeH1);
    assert.equal(deleted.restoredHooks[suite.Zero].status, HookStatus.Unused);
    assert.equal(store.listCampaignHooks(created.campaign.id)[suite.Zero].status, HookStatus.Unused);
  });
});

const AutoSyncHttpSuite = Object.freeze({
  DescribeTitle: 'R2 auto-sync, no-op manual check, shutdown flush, and init cleanup over HTTP',
  TestAutoPushAndCleanStop: 'auto-pushes HTTP mutations after debounce, skips redundant manual GET-only check, and skips shutdown upload when caught up',
  TestManualConflict: 'returns HTTP 409 from POST /api/sync/save when another device advances remote control head',
  TestInitCleanupAndValidation: 'detaches store onChange listener on partial WorldsServer.create init failure and validates autoSyncOptions/Router.autoSync',
  TempPrefix: 'worlds-autosync-http-',
  AccountId: 'acc123456',
  AccessKey: 'AKIAEXAMPLE123',
  Secret: 'super-secret-r2-key-value',
  Bucket: 'worlds-http-auto-sync',
  ControlKey: '_worlds/v1/control.json',
  SnapshotsPrefix: '_worlds/v1/snapshots/',
  MethodGet: 'GET',
  MethodPut: 'PUT',
  MethodPost: 'POST',
  MethodDelete: 'DELETE',
  ListTypeParam: 'list-type',
  ListTypeValue: '2',
  PrefixParam: 'prefix',
  DelimiterParam: 'delimiter',
  Slash: '/',
  EmptyText: '',
  Utf8: 'utf8',
  JsonContentType: 'application/json',
  XmlContentType: 'application/xml',
  OctetContentType: 'application/octet-stream',
  IfMatchHeader: 'if-match',
  IfNoneMatchHeader: 'if-none-match',
  IfNoneMatchAny: '*',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  EtagHeader: 'etag',
  DateHeader: 'date',
  LastModifiedHeader: 'last-modified',
  ContentLengthHeader: 'content-length',
  EtagPrefix: '"etag-',
  EtagSuffix: '"',
  XmlHeader: '<?xml version="1.0" encoding="UTF-8"?><ListBucketResult>',
  XmlFooter: '</ListBucketResult>',
  XmlNameOpen: '<Name>',
  XmlNameClose: '</Name>',
  XmlPrefixOpen: '<Prefix>',
  XmlPrefixClose: '</Prefix>',
  XmlTruncatedFalse: '<IsTruncated>false</IsTruncated>',
  XmlCommonPrefixOpen: '<CommonPrefixes><Prefix>',
  XmlCommonPrefixClose: '</Prefix></CommonPrefixes>',
  XmlContentsOpen: '<Contents><Key>',
  XmlContentsKeyClose: '</Key><LastModified>',
  XmlContentsLastModClose: '</LastModified><Size>',
  XmlContentsSizeClose: '</Size><ETag>',
  XmlContentsClose: '</ETag></Contents>',
  Paths: Object.freeze({
    Health: '/api/health',
    Campaigns: '/api/campaigns',
    SyncSave: '/api/sync/save',
  }),
  CampaignTitle: 'Auto-Sync Campaign',
  CampaignPremise: 'Testing debounced background cloud push.',
  SecondCampaignTitle: 'Post-Cleanup Campaign',
  SecondCampaignPremise: 'Verifies detached listener does not fire.',
  LogFileName: 'worlds.log',
  LocalDirName: 'local',
  DbFileName: 'worlds.sqlite',
  SecretsFileName: 'secrets.json',
  SyncStateFileName: 'sync-state.json',
  ConflictsDirName: 'conflicts',
  ModelCacheFileName: 'models.json',
  ReplyLogDirName: 'reply-logs',
  PortZero: 0,
  Zero: 0,
  One: 1,
  Two: 2,
  DebounceMs: 40,
  MaxWaitMs: 120,
  RetryDelaysMs: Object.freeze([40, 80]),
  WaitTimeoutMs: 5000,
  PollIntervalMs: 15,
  Status: Object.freeze({
    Ok: 200,
    Created: 201,
    NoContent: 204,
    NotFound: 404,
    MethodNotAllowed: 405,
    Conflict: 409,
    PreconditionFailed: 412,
  }),
  TypeNames: Object.freeze({
    String: 'string',
    Function: 'function',
  }),
  RemoteAdvanceHead: '99999999-9999-4999-8999-999999999999',
  RemoteAdvanceChange: '88888888-8888-4888-8888-888888888888',
  RemoteAdvanceEtag: '"etag-remote-device-99"',
  ScopeSyncAuto: '[sync.auto]',
  ScopeSyncShutdown: '[sync.shutdown]',
  ScopeServerStop: '[server.stop]',
  StatusUnchangedPrefix: 'status=unchanged',
  InvalidAutoSyncOptions: 'bad-options',
  EmptyObject: Object.freeze({}),
  AutoSyncOptionsTypeError: /autoSyncOptions must be null or a plain object/,
  RouterAutoSyncTypeError: /autoSync must be null or provide runManualPush/,
  RateLimiterTypeError: /rateLimiter must provide consume/,
  WaitTimeoutMessage: 'Timed out waiting for condition in AutoSyncHttpSuite.',
});

/**
 * @returns {{bucket: Map<string, {body: Buffer, etag: string, lastModified: number, contentType: string}>, fetchImpl: Function, calls: Array<{method: string, key: string, query: string, headers: object}>}}
 */
function createAutoSyncMockR2() {
  const suite = AutoSyncHttpSuite;
  const bucket = new Map();
  const calls = [];
  let etagCounter = suite.Zero;

  /**
   * @param {string} urlString
   * @param {{method?: string, headers?: object, body?: Buffer | string}} [init]
   * @returns {Promise<Response>}
   */
  const fetchImpl = async (urlString, init = {}) => {
    const parsedUrl = new URL(urlString);
    const method = init.method ?? suite.MethodGet;
    const rawPath = parsedUrl.pathname;
    const secondSlashIndex = rawPath.indexOf(suite.Slash, suite.One);
    const keyPath = secondSlashIndex === -suite.One ? suite.EmptyText : rawPath.slice(secondSlashIndex + suite.One);
    const key = decodeURIComponent(keyPath);
    const headers = init.headers ?? {};
    calls.push({ method, key, query: parsedUrl.search, headers });

    const nowMs = Date.now();
    const nowDateHeader = new Date(nowMs).toUTCString();

    if (
      method === suite.MethodGet &&
      key === suite.EmptyText &&
      parsedUrl.searchParams.get(suite.ListTypeParam) === suite.ListTypeValue
    ) {
      const delimiter = parsedUrl.searchParams.get(suite.DelimiterParam);
      const prefix = parsedUrl.searchParams.get(suite.PrefixParam) ?? suite.EmptyText;
      if (delimiter === suite.Slash) {
        const commonFolders = new Set();
        for (const entryKey of [...bucket.keys()].sort()) {
          const slashIndex = entryKey.indexOf(suite.Slash);
          if (slashIndex !== -suite.One) {
            commonFolders.add(entryKey.slice(suite.Zero, slashIndex + suite.One));
          }
        }
        const prefixesXml = [...commonFolders]
          .sort()
          .map((folder) => `${suite.XmlCommonPrefixOpen}${folder}${suite.XmlCommonPrefixClose}`)
          .join(suite.EmptyText);
        const xml = [
          suite.XmlHeader,
          suite.XmlNameOpen,
          suite.Bucket,
          suite.XmlNameClose,
          suite.XmlTruncatedFalse,
          prefixesXml,
          suite.XmlFooter,
        ].join(suite.EmptyText);
        return new Response(xml, {
          status: suite.Status.Ok,
          headers: {
            [suite.ContentTypeHeader]: suite.XmlContentType,
            [suite.DateHeader]: nowDateHeader,
          },
        });
      }

      const matchingKeys = [...bucket.keys()]
        .filter((entryKey) => entryKey.startsWith(prefix))
        .sort();
      const contentsXml = matchingKeys
        .map((entryKey) => {
          const objectEntry = bucket.get(entryKey);
          return [
            suite.XmlContentsOpen,
            entryKey,
            suite.XmlContentsKeyClose,
            new Date(objectEntry.lastModified).toISOString(),
            suite.XmlContentsLastModClose,
            String(objectEntry.body.length),
            suite.XmlContentsSizeClose,
            objectEntry.etag,
            suite.XmlContentsClose,
          ].join(suite.EmptyText);
        })
        .join(suite.EmptyText);
      const xml = [
        suite.XmlHeader,
        suite.XmlNameOpen,
        suite.Bucket,
        suite.XmlNameClose,
        suite.XmlPrefixOpen,
        prefix,
        suite.XmlPrefixClose,
        suite.XmlTruncatedFalse,
        contentsXml,
        suite.XmlFooter,
      ].join(suite.EmptyText);
      return new Response(xml, {
        status: suite.Status.Ok,
        headers: {
          [suite.ContentTypeHeader]: suite.XmlContentType,
          [suite.DateHeader]: nowDateHeader,
        },
      });
    }

    if (method === suite.MethodGet) {
      const existing = bucket.get(key);
      if (!existing) {
        return new Response(suite.EmptyText, {
          status: suite.Status.NotFound,
          headers: { [suite.DateHeader]: nowDateHeader },
        });
      }
      return new Response(existing.body, {
        status: suite.Status.Ok,
        headers: {
          [suite.EtagHeader]: existing.etag,
          [suite.LastModifiedHeader]: new Date(existing.lastModified).toUTCString(),
          [suite.ContentLengthHeader]: String(existing.body.length),
          [suite.ContentTypeHeader]: existing.contentType,
          [suite.DateHeader]: nowDateHeader,
        },
      });
    }

    if (method === suite.MethodPut) {
      const existing = bucket.get(key);
      const ifMatch = headers[suite.IfMatchHeader];
      const ifNoneMatch = headers[suite.IfNoneMatchHeader];
      if (ifNoneMatch === suite.IfNoneMatchAny && existing !== undefined) {
        return new Response(suite.EmptyText, {
          status: suite.Status.PreconditionFailed,
          headers: { [suite.DateHeader]: nowDateHeader },
        });
      }
      if (ifMatch !== undefined && (!existing || existing.etag !== ifMatch)) {
        return new Response(suite.EmptyText, {
          status: suite.Status.PreconditionFailed,
          headers: { [suite.DateHeader]: nowDateHeader },
        });
      }
      const buffer = Buffer.isBuffer(init.body)
        ? Buffer.from(init.body)
        : Buffer.from(String(init.body ?? suite.EmptyText), suite.Utf8);
      etagCounter += suite.One;
      const newEtag = `${suite.EtagPrefix}${etagCounter}${suite.EtagSuffix}`;
      bucket.set(key, {
        body: buffer,
        etag: newEtag,
        lastModified: nowMs,
        contentType: headers[suite.ContentTypeHeader] ?? suite.OctetContentType,
      });
      return new Response(suite.EmptyText, {
        status: suite.Status.Ok,
        headers: {
          [suite.EtagHeader]: newEtag,
          [suite.DateHeader]: nowDateHeader,
        },
      });
    }

    if (method === suite.MethodDelete) {
      const existed = bucket.delete(key);
      return new Response(null, {
        status: existed ? suite.Status.NoContent : suite.Status.NotFound,
        headers: { [suite.DateHeader]: nowDateHeader },
      });
    }

    return new Response(suite.EmptyText, {
      status: suite.Status.MethodNotAllowed,
      headers: { [suite.DateHeader]: nowDateHeader },
    });
  };

  return { bucket, fetchImpl, calls };
}

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {{config: object, publicDir: string, logPath: string, r2: ReturnType<typeof createAutoSyncMockR2>, syncService: WorldSync, serverLog: ServerLog}}
 * @throws {Error}
 */
function createAutoSyncServerContext(testContext) {
  const suite = AutoSyncHttpSuite;
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
  const localDir = path.join(tempRoot, suite.LocalDirName);
  const publicDir = path.join(tempRoot, suite.LocalDirName);
  fs.mkdirSync(localDir, { recursive: true });
  testContext.after(() => {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  const logPath = path.join(localDir, suite.LogFileName);
  const serverLog = new ServerLog({ filePath: logPath, mirrorToConsole: false });
  const r2Config = {
    account: suite.AccountId,
    accessKey: suite.AccessKey,
    secret: suite.Secret,
    bucket: suite.Bucket,
  };
  const config = {
    port: suite.PortZero,
    localDir,
    dbPath: path.join(localDir, suite.DbFileName),
    secretsPath: path.join(localDir, suite.SecretsFileName),
    syncStatePath: path.join(localDir, suite.SyncStateFileName),
    conflictsDir: path.join(localDir, suite.ConflictsDirName),
    modelCachePath: path.join(localDir, suite.ModelCacheFileName),
    replyLogDir: path.join(localDir, suite.ReplyLogDirName),
    serverLogPath: logPath,
    logServer: true,
    logReplies: false,
    logRequests: false,
    r2: r2Config,
    envApiKey: null,
  };
  const r2 = createAutoSyncMockR2();
  const transport = new R2Transport(r2Config, {
    fetchImpl: r2.fetchImpl,
  });
  const syncService = new WorldSync({
    transport,
    bucket: suite.Bucket,
  });
  return { config, publicDir, logPath, r2, syncService, serverLog };
}

/**
 * @param {() => Promise<unknown>} probe
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function waitForAutoSyncCondition(probe) {
  const suite = AutoSyncHttpSuite;
  const deadline = Date.now() + suite.WaitTimeoutMs;
  while (Date.now() < deadline) {
    if (await probe()) {
      return;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, suite.PollIntervalMs);
    });
  }
  throw new Error(suite.WaitTimeoutMessage);
}

describe(AutoSyncHttpSuite.DescribeTitle, () => {
  it(AutoSyncHttpSuite.TestAutoPushAndCleanStop, async (testContext) => {
    const suite = AutoSyncHttpSuite;
    const context = createAutoSyncServerContext(testContext);
    const server = await WorldsServer.create({
      config: context.config,
      syncService: context.syncService,
      autoSyncOptions: {
        debounceMs: suite.DebounceMs,
        maxWaitMs: suite.MaxWaitMs,
        retryDelaysMs: suite.RetryDelaysMs,
      },
      publicDir: context.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
      serverLog: context.serverLog,
    });
    let stopped = false;
    testContext.after(async () => {
      if (!stopped) {
        await server.stop();
      }
    });
    const started = await server.start();

    const initialHealth = await (await fetch(`${started.url}${suite.Paths.Health}`)).json();
    assert.equal(initialHealth.sync.status, SyncStatus.Initialized);
    assert.equal(initialHealth.sync.unsavedChanges, false);
    assert.equal(initialHealth.sync.nextAutoSaveAt, null);

    const csrfHeaders = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonContentType,
    };
    const createRes = await fetch(`${started.url}${suite.Paths.Campaigns}`, {
      method: suite.MethodPost,
      headers: csrfHeaders,
      body: JSON.stringify({
        title: suite.CampaignTitle,
        premise: suite.CampaignPremise,
      }),
    });
    assert.equal(createRes.status, suite.Status.Created);

    const dirtyHealth = await (await fetch(`${started.url}${suite.Paths.Health}`)).json();
    assert.equal(dirtyHealth.sync.status, SyncStatus.Unsaved);
    assert.equal(dirtyHealth.sync.unsavedChanges, true);
    assert.equal(typeof dirtyHealth.sync.nextAutoSaveAt, suite.TypeNames.String);

    let settledHealth = null;
    await waitForAutoSyncCondition(async () => {
      const candidate = await (await fetch(`${started.url}${suite.Paths.Health}`)).json();
      if (candidate.sync.status === SyncStatus.Saved && candidate.sync.unsavedChanges === false) {
        settledHealth = candidate;
        return true;
      }
      return false;
    });

    assert.equal(settledHealth.sync.nextAutoSaveAt, null);
    assert.equal(typeof settledHealth.sync.lastSavedAt, suite.TypeNames.String);
    assert.equal(typeof settledHealth.sync.head, suite.TypeNames.String);
    assert.equal(
      context.r2.calls.some(
        (call) => call.method === suite.MethodPut && call.key.startsWith(suite.SnapshotsPrefix),
      ),
      true,
    );

    const callsBeforeManual = context.r2.calls.length;
    const manualRes = await fetch(`${started.url}${suite.Paths.SyncSave}`, {
      method: suite.MethodPost,
      headers: csrfHeaders,
    });
    assert.equal(manualRes.status, suite.Status.Ok);
    const manualJson = await manualRes.json();
    assert.equal(manualJson.saved, false);
    assert.equal(manualJson.status, SyncStatus.Unchanged);
    assert.equal(manualJson.head, settledHealth.sync.head);

    const manualR2Calls = context.r2.calls.slice(callsBeforeManual);
    assert.equal(manualR2Calls.length, suite.One);
    assert.equal(manualR2Calls[suite.Zero].method, suite.MethodGet);
    assert.equal(manualR2Calls[suite.Zero].key, suite.ControlKey);

    const callsBeforeStop = context.r2.calls.length;
    await server.stop();
    stopped = true;
    const stopR2Calls = context.r2.calls.slice(callsBeforeStop);
    assert.equal(stopR2Calls.length, suite.Zero);

    const logText = fs.readFileSync(context.logPath, suite.Utf8);
    assert.equal(logText.includes(suite.ScopeSyncAuto), true);
    assert.equal(logText.includes(suite.ScopeSyncShutdown), true);
    assert.equal(logText.includes(suite.StatusUnchangedPrefix), true);
    assert.equal(logText.includes(suite.ScopeServerStop), true);
  });

  it(AutoSyncHttpSuite.TestManualConflict, async (testContext) => {
    const suite = AutoSyncHttpSuite;
    const context = createAutoSyncServerContext(testContext);
    const server = await WorldsServer.create({
      config: context.config,
      syncService: context.syncService,
      autoSyncOptions: {
        debounceMs: suite.DebounceMs,
        maxWaitMs: suite.MaxWaitMs,
        retryDelaysMs: suite.RetryDelaysMs,
      },
      publicDir: context.publicDir,
      modelCatalog: createFakeModelCatalog().catalog,
      serverLog: context.serverLog,
    });
    testContext.after(async () => {
      await server.stop();
    });
    const started = await server.start();

    const csrfHeaders = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonContentType,
    };
    const createRes = await fetch(`${started.url}${suite.Paths.Campaigns}`, {
      method: suite.MethodPost,
      headers: csrfHeaders,
      body: JSON.stringify({
        title: suite.CampaignTitle,
        premise: suite.CampaignPremise,
      }),
    });
    assert.equal(createRes.status, suite.Status.Created);

    await waitForAutoSyncCondition(async () => {
      const candidate = await (await fetch(`${started.url}${suite.Paths.Health}`)).json();
      return candidate.sync.status === SyncStatus.Saved && candidate.sync.unsavedChanges === false;
    });

    const existingControl = context.r2.bucket.get(suite.ControlKey);
    const parsedControl = JSON.parse(existingControl.body.toString(suite.Utf8));
    const advancedControl = {
      ...parsedControl,
      change: suite.RemoteAdvanceChange,
      head: suite.RemoteAdvanceHead,
      updatedAt: new Date().toISOString(),
    };
    context.r2.bucket.set(suite.ControlKey, {
      body: Buffer.from(JSON.stringify(advancedControl), suite.Utf8),
      etag: suite.RemoteAdvanceEtag,
      lastModified: Date.now(),
      contentType: suite.JsonContentType,
    });

    const conflictRes = await fetch(`${started.url}${suite.Paths.SyncSave}`, {
      method: suite.MethodPost,
      headers: csrfHeaders,
    });
    assert.equal(conflictRes.status, suite.Status.Conflict);
    const conflictJson = await conflictRes.json();
    assert.equal(conflictJson.status, SyncStatus.Conflict);
    assert.equal(conflictJson.saved, false);
  });

  it(AutoSyncHttpSuite.TestInitCleanupAndValidation, async (testContext) => {
    const suite = AutoSyncHttpSuite;
    const context = createAutoSyncServerContext(testContext);
    const store = new SqliteStore(context.config.dbPath);
    testContext.after(() => {
      store.close();
    });

    await assert.rejects(
      () => WorldsServer.create({
        config: context.config,
        store,
        syncService: context.syncService,
        autoSyncOptions: suite.InvalidAutoSyncOptions,
        publicDir: context.publicDir,
        modelCatalog: createFakeModelCatalog().catalog,
      }),
      suite.AutoSyncOptionsTypeError,
    );

    const listenerHistory = [];
    const originalSetOnChange = store.setOnChange.bind(store);
    store.setOnChange = (listener) => {
      listenerHistory.push(listener);
      originalSetOnChange(listener);
    };

    await assert.rejects(
      () => WorldsServer.create({
        config: context.config,
        store,
        syncService: context.syncService,
        rateLimiter: suite.EmptyObject,
        publicDir: context.publicDir,
        modelCatalog: createFakeModelCatalog().catalog,
      }),
      suite.RateLimiterTypeError,
    );

    assert.equal(listenerHistory.length, suite.Two);
    assert.equal(typeof listenerHistory[suite.Zero], suite.TypeNames.Function);
    assert.equal(listenerHistory[suite.One], null);

    store.createCampaign({
      title: suite.SecondCampaignTitle,
      premise: suite.SecondCampaignPremise,
    });

    assert.throws(
      () => new Router({
        config: context.config,
        store,
        scribeService: suite.EmptyObject,
        pedantService: suite.EmptyObject,
        museService: suite.EmptyObject,
        brainRoundService: {
          /**
           * @returns {void}
           */
          plan() {},
          /**
           * @returns {void}
           */
          run() {},
          /**
           * @returns {void}
           */
          status() {},
        },
        turnEngine: {
          /**
           * @returns {boolean}
           */
          isInFlight() {
            return false;
          },
        },
        autoSync: suite.EmptyObject,
        publicDir: context.publicDir,
        csrfToken: suite.AccessKey,
        port: suite.PortZero,
        modelCatalog: createFakeModelCatalog().catalog,
        modelAvailability: {
          /**
           * @returns {void}
           */
          checkSlotChanges() {},
          /**
           * @returns {void}
           */
          checkOverrideChange() {},
          /**
           * @returns {string}
           */
          blockingMessage() {
            return suite.EmptyText;
          },
        },
      }),
      suite.RouterAutoSyncTypeError,
    );
  });
});

const RP18_TASK1_HTTP_SUITE = Object.freeze({
  SuiteName: 'RP #18 Task 1: HTTP bookPassInterval and route-scoped model availability for pedant, muse, and bookPass',
  TestSettingsAndTurnRouting: 'validates bookPassInterval via PUT /api/settings and scopes dead pedant/muse/bookPass turn availability to Ensemble+enabled+non-empty pedant only',
  ApiKey: 'sk-rp18-task1-http-key',
  LiveModel: 'vendor/live-turn',
  DeadPedant: 'vendor/dead-pedant',
  DeadMuse: 'vendor/dead-muse',
  DeadBookPass: 'vendor/dead-book-pass',
  EmptyText: '',
  SettingsPath: '/api/settings',
  CampaignsPrefix: '/api/campaigns/',
  TurnsSuffix: '/turns',
  RegenerateSuffix: '/turns/regenerate',
  MethodPut: 'PUT',
  MethodPost: 'POST',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusConflict: 409,
  StatusNotFound: 404,
  EnsembleTitle: 'Ensemble Harbor',
  SoloTitle: 'Solo Harbor',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan',
  TurnText: 'Rowan looks across the quay.',
  StreamType: 'stream',
  DirectorReply: '<scene location="Harbor" day="1" time_label="Evening" scene_type="public" style="none" changed="no"/><narrator>Lanterns sway over the water.</narrator>',
  NarratorReply: 'Lanterns sway over the dark harbor water.',
  BookPassIntervalTwo: 2,
  InvalidBookPassIntervals: Object.freeze([-1, 51, 1.5, '2']),
  DeadModels: Object.freeze(['vendor/dead-pedant', 'vendor/dead-muse', 'vendor/dead-book-pass']),
  ScriptedTurnRuns: 6,
  Zero: 0,
  One: 1,
});

describe(RP18_TASK1_HTTP_SUITE.SuiteName, () => {
  it(RP18_TASK1_HTTP_SUITE.TestSettingsAndTurnRouting, async () => {
    const suite = RP18_TASK1_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const deadSet = new Set(suite.DeadModels);
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.LiveModel],
      configuredIds: [...suite.DeadModels],
      answerProvider: (modelId) => {
        if (deadSet.has(modelId)) {
          return new Response(suite.EmptyText, { status: suite.StatusNotFound });
        }
        return undefined;
      },
    });
    await fakeCatalog.catalog.listModels();

    const scriptedHandlers = [];
    for (let turnRun = suite.Zero; turnRun < suite.ScriptedTurnRuns; turnRun += suite.One) {
      scriptedHandlers.push(
        { text: suite.DirectorReply },
        { type: suite.StreamType, text: suite.NarratorReply },
      );
    }
    const { client } = createScriptedOpenRouterClient(scriptedHandlers, {
      store,
      apiKeyProvider: () => suite.ApiKey,
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    try {
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };

      const initialSettings = await (await fetch(`${started.url}${suite.SettingsPath}`)).json();
      assert.equal(initialSettings.bookPassInterval, SqliteStore.Settings.BookPassIntervalDefault);

      const updateRes = await fetch(`${started.url}${suite.SettingsPath}`, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify({ bookPassInterval: suite.BookPassIntervalTwo }),
      });
      assert.equal(updateRes.status, suite.StatusOk);
      assert.equal((await updateRes.json()).bookPassInterval, suite.BookPassIntervalTwo);

      for (const badInterval of suite.InvalidBookPassIntervals) {
        const badRes = await fetch(`${started.url}${suite.SettingsPath}`, {
          method: suite.MethodPut,
          headers,
          body: JSON.stringify({ bookPassInterval: badInterval }),
        });
        assert.equal(badRes.status, suite.StatusBadRequest);
      }

      store.updateSettings({
        pedantEnabled: true,
        models: {
          director: suite.LiveModel,
          composer: suite.LiveModel,
          main: suite.LiveModel,
          recurring: suite.LiveModel,
          scribe: suite.LiveModel,
          pedant: suite.DeadPedant,
          muse: suite.DeadMuse,
          bookPass: suite.DeadBookPass,
          brainRound: suite.LiveModel,
        },
      });

      const ensemble = store.createCampaign({ title: suite.EnsembleTitle, scribeInterval: suite.Zero });
      const ensemblePlayer = store.createCharacter(ensemble.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      store.updateCampaign(ensemble.id, { playerCharacterId: ensemblePlayer.id });

      const solo = store.createCampaign({ title: suite.SoloTitle, campaignType: CampaignType.Solo });
      const soloPlayer = store.createCharacter(solo.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      store.updateCampaign(solo.id, { playerCharacterId: soloPlayer.id });

      const ensembleBlockedTurn = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.TurnsSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({ text: suite.TurnText }) },
      );
      assert.equal(ensembleBlockedTurn.status, suite.StatusConflict);
      assert.equal((await ensembleBlockedTurn.json()).error.includes(suite.DeadPedant), true);

      const soloAllowedTurn = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.TurnsSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({ text: suite.TurnText }) },
      );
      assert.equal(soloAllowedTurn.status, suite.StatusOk);
      await soloAllowedTurn.text();

      const soloAllowedRegen = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.RegenerateSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(soloAllowedRegen.status, suite.StatusOk);
      await soloAllowedRegen.text();

      store.updateSettings({ pedantEnabled: false });
      const ensemblePedantOffTurn = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.TurnsSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({ text: suite.TurnText }) },
      );
      assert.equal(ensemblePedantOffTurn.status, suite.StatusOk);
      await ensemblePedantOffTurn.text();

      store.updateSettings({ pedantEnabled: true });
      const ensembleBlockedRegen = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.RegenerateSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(ensembleBlockedRegen.status, suite.StatusConflict);
      assert.equal((await ensembleBlockedRegen.json()).error.includes(suite.DeadPedant), true);

      store.updateCampaign(ensemble.id, { models: { pedant: suite.EmptyText } });
      const ensembleBlankPedantRegen = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.RegenerateSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(ensembleBlankPedantRegen.status, suite.StatusOk);
      await ensembleBlankPedantRegen.text();
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const RP18_TASK3_HTTP_SUITE = Object.freeze({
  SuiteTitle: 'RP #18 Task 3: HTTP Go on... (/turns), Solo & Ensemble /memory/muse, /muse/replies, and Muse slot availability',
  ApiKey: 'sk-rp18-task3-http',
  LiveModel: 'ok/live',
  DeadMuseModel: 'dead/muse',
  DeadMainModel: 'dead/main',
  DeadOverrideModel: 'dead/override',
  SoloTitle: 'Solo Task 3 HTTP',
  EnsembleTitle: 'Ensemble Task 3 HTTP',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan',
  CastSlug: 'lize',
  CastName: 'Lize',
  HookText: 'A bell rings from the quarantined berth.',
  SuggestReply: '<suggestion>A harbor bell tolls three times from the quarantined berth.</suggestion>',
  ExpectedSuggestText: '@: A harbor bell tolls three times from the quarantined berth.',
  RepliesReply: [
    '<option label="Check the pier">*I tighten my coat and head toward the berth.*</option>',
    '<option label="Ask quietly">"Did the watch clear that ship?" *I ask low.*</option>',
  ].join('\n'),
  DirectorContinueReply: [
    '<scene changed="no">Harbor | day 1 | Morning | public</scene>',
    '<situation>Lanterns sway over the pier.</situation>',
    '<input>narrator</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>Mist rolls across the planks.</narrator>',
    '<style>none</style>',
  ].join('\n'),
  NarratorContinueLine: 'Mist curls across the harbor planks while the berth bell fades.',
  NarratorRegenLine: 'Cold spray slaps the pilings as the fog horn answers back.',
  OocNudge: 'Keep the mood eerie.',
  MethodPost: 'POST',
  MethodDelete: 'DELETE',
  CampaignsPrefix: '/api/campaigns/',
  TurnsSuffix: '/turns',
  RegenerateSuffix: '/turns/regenerate',
  DeleteLastSuffix: '/turns/last',
  MuseDevSuffix: '/memory/muse',
  MuseRepliesSuffix: '/muse/replies',
  MuseDiscussSuffix: '/muse/discuss',
  CampaignsListPath: '/api/campaigns',
  DiscussReply: '<say>Press Lize on the harbor berth bell.</say>\n<draft>"Who cleared that ship, Lize?" *I step closer.*</draft>',
  ExpectedDiscussSay: 'Press Lize on the harbor berth bell.',
  ExpectedDiscussDraft: '"Who cleared that ship, Lize?" *I step closer.*',
  DiscussQuestion: 'Should I press Lize now?',
  DiscussExchangeQuestion: 'What is the tension here?',
  DiscussExchangeSay: 'Lize is stalling near the berth.',
  DiscussCurrentDraft: '*I fold the manifest and watch Lize.*',
  BadExchangesValue: 'not-an-array',
  BadCurrentDraftValue: 42,
  FlashbackEra: 'Last winter',
  FlashbackLocation: 'Old Pier',
  InvalidFlashbackEra: 'Bad <xml> era',
  DiscussRateLimitTestTitle: 'applies Llm rate-limit bucket to POST /muse/discuss while keeping GET API routes unblocked',
  MethodGet: 'GET',
  BogusCampaignId: 'missing-campaign-id',
  UnknownBodyKey: 'extra',
  UnknownBodyValue: true,
  InvalidBool: 'true',
  NonEmptyText: 'Hello there.',
  EmptyText: '',
  Zero: 0,
  One: 1,
  Two: 2,
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusForbidden: 403,
  StatusNotFound: 404,
  StatusMethodNotAllowed: 405,
  StatusConflict: 409,
  StatusTooManyRequests: 429,
  ContentTypeJson: 'application/json',
  HeaderOrigin: 'origin',
  HeaderCsrf: 'x-worlds-csrf',
  HeaderContentType: 'content-type',
  FakeProviderName: 'fake-provider',
});

describe(RP18_TASK3_HTTP_SUITE.SuiteTitle, () => {
  it('validates Go on... turns, runs Solo continue + regenerate + delete, serves Solo /memory/muse & /muse/replies, and scopes 409 strictly to dead muse slot', async () => {
    const suite = RP18_TASK3_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);

    const catalogRecord = createFakeModelCatalog({
      modelIds: [suite.LiveModel, suite.DeadMuseModel, suite.DeadMainModel, suite.DeadOverrideModel],
      /**
       * @param {string} modelId
       * @returns {Response}
       */
      answerProvider: (modelId) => {
        const endpoints = modelId === suite.LiveModel ? [{ name: suite.FakeProviderName }] : [];
        return new Response(JSON.stringify({ data: { endpoints } }), {
          status: suite.StatusOk,
          headers: { [suite.HeaderContentType]: suite.ContentTypeJson },
        });
      },
    });
    await catalogRecord.catalog.listModels();

    const { client } = createScriptedOpenRouterClient([
      { text: suite.DirectorContinueReply },
      { type: STREAM_HANDLER_TYPE, text: suite.NarratorContinueLine },
      { text: suite.DirectorContinueReply },
      { type: STREAM_HANDLER_TYPE, text: suite.NarratorRegenLine },
      { text: suite.SuggestReply },
      { text: suite.RepliesReply },
      { text: suite.RepliesReply },
      { text: suite.DiscussReply },
      { text: suite.DiscussReply },
      { text: suite.DiscussReply },
      { text: suite.DirectorContinueReply },
      { type: STREAM_HANDLER_TYPE, text: suite.NarratorContinueLine },
    ], { store });

    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: catalogRecord.catalog,
    });
    const started = await server.start();

    try {
      const headers = {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderCsrf]: started.csrfToken,
        [suite.HeaderContentType]: suite.ContentTypeJson,
      };
      const noCsrfHeaders = {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderContentType]: suite.ContentTypeJson,
      };

      store.updateSettings({
        pedantEnabled: false,
        models: {
          director: suite.LiveModel,
          composer: suite.LiveModel,
          main: suite.LiveModel,
          recurring: suite.LiveModel,
          scribe: suite.LiveModel,
          pedant: suite.LiveModel,
          muse: suite.LiveModel,
          bookPass: suite.LiveModel,
          brainRound: suite.LiveModel,
        },
      });

      const solo = store.createCampaign({
        title: suite.SoloTitle,
        campaignType: CampaignType.Solo,
      });
      const soloPlayer = store.createCharacter(solo.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      store.updateCampaign(solo.id, { playerCharacterId: soloPlayer.id });
      store.createCampaignHook(solo.id, { text: suite.HookText });

      const ensemble = store.createCampaign({
        title: suite.EnsembleTitle,
        campaignType: CampaignType.Ensemble,
        scribeInterval: suite.Zero,
      });
      const ensemblePlayer = store.createCharacter(ensemble.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const ensembleCast = store.createCharacter(ensemble.id, {
        slug: suite.CastSlug,
        name: suite.CastName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
        modelOverride: suite.DeadOverrideModel,
      });
      store.updateCampaign(ensemble.id, {
        playerCharacterId: ensemblePlayer.id,
        models: { main: suite.DeadMainModel },
      });

      const invalidTurnBodies = [
        { includePlayer: true, text: suite.NonEmptyText },
        { continueScene: true, text: suite.NonEmptyText },
        { continueScene: true, mode: TurnMode.Encounter },
        { continueScene: suite.InvalidBool },
        { continueScene: true, includePlayer: suite.InvalidBool },
      ];
      for (const badBody of invalidTurnBodies) {
        const badRes = await fetch(
          `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.TurnsSuffix}`,
          { method: suite.MethodPost, headers, body: JSON.stringify(badBody) },
        );
        assert.equal(badRes.status, suite.StatusBadRequest);
      }

      const continueRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.TurnsSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ continueScene: true, includePlayer: true, oocNudge: suite.OocNudge }),
        },
      );
      assert.equal(continueRes.status, suite.StatusOk);
      await continueRes.text();

      const storedAfterContinue = store.listTurns(solo.id).items;
      assert.equal(storedAfterContinue.length, suite.One);
      assert.equal(storedAfterContinue[suite.Zero].mode, TurnMode.Normal);
      assert.equal(storedAfterContinue[suite.Zero].directorPlan.continueScene, true);
      assert.equal(storedAfterContinue[suite.Zero].directorPlan.includePlayer, true);
      assert.equal(storedAfterContinue[suite.Zero].oocNudge, suite.OocNudge);

      const regenRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.RegenerateSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(regenRes.status, suite.StatusOk);
      await regenRes.text();

      const deleteRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.DeleteLastSuffix}`,
        { method: suite.MethodDelete, headers },
      );
      assert.equal(deleteRes.status, suite.StatusOk);
      assert.equal(store.listTurns(solo.id).total, suite.Zero);

      const soloMuseDevRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDevSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(soloMuseDevRes.status, suite.StatusOk);
      const soloMuseDevJson = await soloMuseDevRes.json();
      assert.equal(soloMuseDevJson.suggestion.text, suite.ExpectedSuggestText);

      const soloRepliesRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseRepliesSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(soloRepliesRes.status, suite.StatusOk);
      const soloRepliesJson = await soloRepliesRes.json();
      assert.equal(soloRepliesJson.options.length, suite.Two);

      const ensembleRepliesWithDeadMain = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.MuseRepliesSuffix}`,
        { method: suite.MethodPost, headers, body: suite.EmptyText },
      );
      assert.equal(ensembleRepliesWithDeadMain.status, suite.StatusOk);

      const badRepliesKeyRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseRepliesSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ [suite.UnknownBodyKey]: suite.UnknownBodyValue }),
        },
      );
      assert.equal(badRepliesKeyRes.status, suite.StatusBadRequest);

      const noCsrfRepliesRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseRepliesSuffix}`,
        { method: suite.MethodPost, headers: noCsrfHeaders, body: JSON.stringify({}) },
      );
      assert.equal(noCsrfRepliesRes.status, suite.StatusForbidden);

      const notFoundDevRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${suite.BogusCampaignId}${suite.MuseDevSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(notFoundDevRes.status, suite.StatusNotFound);

      const notFoundRepliesRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${suite.BogusCampaignId}${suite.MuseRepliesSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(notFoundRepliesRes.status, suite.StatusNotFound);

      const soloDiscussRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDiscussSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(soloDiscussRes.status, suite.StatusOk);
      const soloDiscussJson = await soloDiscussRes.json();
      assert.deepEqual(soloDiscussJson, {
        say: suite.ExpectedDiscussSay,
        draft: suite.ExpectedDiscussDraft,
      });

      const ensembleDiscussRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.MuseDiscussSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(ensembleDiscussRes.status, suite.StatusOk);
      const ensembleDiscussJson = await ensembleDiscussRes.json();
      assert.deepEqual(ensembleDiscussJson, {
        say: suite.ExpectedDiscussSay,
        draft: suite.ExpectedDiscussDraft,
      });

      const soloDiscussWithContextRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDiscussSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            question: suite.DiscussQuestion,
            exchanges: [
              {
                question: suite.DiscussExchangeQuestion,
                say: suite.DiscussExchangeSay,
                draft: null,
              },
            ],
            currentDraft: suite.DiscussCurrentDraft,
          }),
        },
      );
      assert.equal(soloDiscussWithContextRes.status, suite.StatusOk);
      const soloDiscussWithContextJson = await soloDiscussWithContextRes.json();
      assert.deepEqual(soloDiscussWithContextJson, {
        say: suite.ExpectedDiscussSay,
        draft: suite.ExpectedDiscussDraft,
      });

      const badDiscussKeyRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDiscussSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ [suite.UnknownBodyKey]: suite.UnknownBodyValue }),
        },
      );
      assert.equal(badDiscussKeyRes.status, suite.StatusBadRequest);

      const badDiscussExchangesRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDiscussSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ exchanges: suite.BadExchangesValue }),
        },
      );
      assert.equal(badDiscussExchangesRes.status, suite.StatusBadRequest);

      const badDiscussDraftRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDiscussSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ currentDraft: suite.BadCurrentDraftValue }),
        },
      );
      assert.equal(badDiscussDraftRes.status, suite.StatusBadRequest);

      const badDiscussFlashbackRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.MuseDiscussSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            flashbackDraft: {
              mode: FlashbackMode.Told,
              povCharacterId: ensemblePlayer.id,
              eraLabel: suite.InvalidFlashbackEra,
              location: suite.FlashbackLocation,
              castIds: [ensemblePlayer.id],
            },
          }),
        },
      );
      assert.equal(badDiscussFlashbackRes.status, suite.StatusBadRequest);

      const npcOnlyDiscussFlashbackRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.MuseDiscussSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            flashbackDraft: {
              mode: FlashbackMode.Told,
              povCharacterId: ensembleCast.id,
              eraLabel: suite.FlashbackEra,
              location: suite.FlashbackLocation,
              castIds: [ensembleCast.id],
            },
          }),
        },
      );
      assert.equal(npcOnlyDiscussFlashbackRes.status, suite.StatusConflict);

      const notFoundDiscussRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${suite.BogusCampaignId}${suite.MuseDiscussSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(notFoundDiscussRes.status, suite.StatusNotFound);

      const noCsrfDiscussRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDiscussSuffix}`,
        { method: suite.MethodPost, headers: noCsrfHeaders, body: JSON.stringify({}) },
      );
      assert.equal(noCsrfDiscussRes.status, suite.StatusForbidden);

      const getDiscussRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDiscussSuffix}`,
        { method: suite.MethodGet, headers },
      );
      assert.equal(getDiscussRes.status, suite.StatusMethodNotAllowed);

      store.updateCampaign(solo.id, { models: { muse: suite.DeadMuseModel } });
      const blockedDevRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDevSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(blockedDevRes.status, suite.StatusConflict);
      assert.ok((await blockedDevRes.json()).error.includes(suite.DeadMuseModel));

      const blockedRepliesRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseRepliesSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(blockedRepliesRes.status, suite.StatusConflict);
      assert.ok((await blockedRepliesRes.json()).error.includes(suite.DeadMuseModel));

      const blockedDiscussRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDiscussSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(blockedDiscussRes.status, suite.StatusConflict);
      assert.ok((await blockedDiscussRes.json()).error.includes(suite.DeadMuseModel));

      const turnAfterDeadMuseRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.TurnsSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ continueScene: true }),
        },
      );
      assert.equal(turnAfterDeadMuseRes.status, suite.StatusOk);
      await turnAfterDeadMuseRes.text();
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });

  it(RP18_TASK3_HTTP_SUITE.DiscussRateLimitTestTitle, async () => {
    const suite = RP18_TASK3_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const catalogRecord = createFakeModelCatalog({
      modelIds: [suite.LiveModel],
      /**
       * @returns {Response}
       */
      answerProvider: () => {
        return new Response(JSON.stringify({ data: { endpoints: [{ name: suite.FakeProviderName }] } }), {
          status: suite.StatusOk,
          headers: { [suite.HeaderContentType]: suite.ContentTypeJson },
        });
      },
    });
    await catalogRecord.catalog.listModels();

    const { client } = createScriptedOpenRouterClient([
      { text: suite.DiscussReply },
    ], { store });

    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: catalogRecord.catalog,
      rateLimiter: new RateLimiter({ llmLimit: suite.One }),
    });
    const started = await server.start();

    try {
      const headers = {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderCsrf]: started.csrfToken,
        [suite.HeaderContentType]: suite.ContentTypeJson,
      };
      store.updateSettings({
        pedantEnabled: false,
        models: {
          director: suite.LiveModel,
          composer: suite.LiveModel,
          main: suite.LiveModel,
          recurring: suite.LiveModel,
          scribe: suite.LiveModel,
          pedant: suite.LiveModel,
          muse: suite.LiveModel,
          bookPass: suite.LiveModel,
          brainRound: suite.LiveModel,
        },
      });
      const solo = store.createCampaign({
        title: suite.SoloTitle,
        campaignType: CampaignType.Solo,
      });

      const firstDiscussRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDiscussSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(firstDiscussRes.status, suite.StatusOk);

      const secondDiscussRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.MuseDiscussSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(secondDiscussRes.status, suite.StatusTooManyRequests);

      const getApiRes = await fetch(
        `${started.url}${suite.CampaignsListPath}`,
        { method: suite.MethodGet, headers },
      );
      assert.equal(getApiRes.status, suite.StatusOk);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const BOOK_PASS_HTTP_SUITE = Object.freeze({
  SuiteTitle: 'RP #18 Task 4 HTTP: POST /api/campaigns/:id/memory/book-pass',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  BadSceneZero: 0,
  BadSceneNegative: -1,
  BadSceneFloat: 1.5,
  BadSceneString: '1',
  LiveModel: 'ok/bp-live',
  BlankModel: '',
  DeadBookPassModel: 'dead/bp-model',
  DeadScribeModel: 'dead/bp-scribe',
  DeadMainModel: 'dead/bp-main',
  ApiKey: 'sk-book-pass-http-key',
  FakeProviderName: 'fake-provider',
  SoloTitle: 'Solo Book Pass',
  EnsembleTitle: 'Ensemble Book Pass',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan Vale',
  CastSlug: 'mara',
  CastName: 'Mara Kest',
  RowanSubjectId: 'S1',
  MaraSubjectId: 'S2',
  LocationOne: 'Harbor Pier',
  LocationTwo: 'Watchtower',
  TimeMorning: 'Morning',
  TimeEvening: 'Evening',
  UserOne: 'Rowan inspects the harbor manifest with Mara.',
  AssistantOne: 'Mara admits she hid the manifest beneath the wet floorboards.',
  UserTwo: 'Rowan climbs the steps to Watchtower.',
  AssistantTwo: 'The sea wind whistles through Watchtower.',
  ScribeOpenThreadReply: '=== THREADS\nOPEN | Recover the hidden harbor manifest | #2',
  BookPassCloseReply: '=== THREADS\nCLOSE T1 | Mara revealed the manifest under the floorboards | #2',
  BookPassCleanReply: '(none)',
  HeaderOrigin: 'Origin',
  HeaderCsrf: 'X-Worlds-CSRF',
  HeaderContentType: 'Content-Type',
  ContentTypeJson: 'application/json',
  MethodGet: 'GET',
  MethodPost: 'POST',
  CampaignsPrefix: '/api/campaigns/',
  BookPassSuffix: '/memory/book-pass',
  BogusCampaignId: 'missing-book-pass-campaign',
  UnknownKey: 'extra',
  UnknownValue: true,
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusForbidden: 403,
  StatusNotFound: 404,
  StatusMethodNotAllowed: 405,
  StatusConflict: 409,
  StatusTooManyRequests: 429,
  SkippedNoSceneTurns: 'no_scene_turns',
  NotAvailableForSolo: 'Not available for solo campaigns.',
  ModelNotConfigured: 'Book pass model is not configured.',
  BusyMessage: 'Something else is running for this campaign. Try again when it has finished.',
  EmptyBody: '',
});

describe(BOOK_PASS_HTTP_SUITE.SuiteTitle, () => {
  it('enforces method, CSRF, Solo/404, body validation, Brain Round 409, conditional Scribe/BookPass availability, catch-up Scribe, and rate limit', async () => {
    const suite = BOOK_PASS_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const catalogRecord = createFakeModelCatalog({
      modelIds: [suite.LiveModel, suite.DeadBookPassModel, suite.DeadScribeModel, suite.DeadMainModel],
      /**
       * @param {string} modelId
       * @returns {Response}
       */
      answerProvider: (modelId) => {
        const endpoints = modelId === suite.LiveModel ? [{ name: suite.FakeProviderName }] : [];
        return new Response(JSON.stringify({ data: { endpoints } }), {
          status: suite.StatusOk,
          headers: { [suite.HeaderContentType]: suite.ContentTypeJson },
        });
      },
    });
    await catalogRecord.catalog.listModels();

    const { client, calls } = createScriptedOpenRouterClient(
      [
        { text: suite.ScribeOpenThreadReply },
        { text: suite.BookPassCloseReply },
        { text: suite.BookPassCleanReply },
      ],
      { store },
    );

    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: catalogRecord.catalog,
    });
    const started = await server.start();

    try {
      const headers = {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderCsrf]: started.csrfToken,
        [suite.HeaderContentType]: suite.ContentTypeJson,
      };
      const noCsrfHeaders = {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderContentType]: suite.ContentTypeJson,
      };

      store.updateSettings({
        pedantEnabled: false,
        models: {
          director: suite.LiveModel,
          composer: suite.LiveModel,
          main: suite.DeadMainModel,
          recurring: suite.LiveModel,
          scribe: suite.LiveModel,
          pedant: suite.LiveModel,
          muse: suite.LiveModel,
          bookPass: suite.LiveModel,
          brainRound: suite.LiveModel,
        },
      });

      const solo = store.createCampaign({
        title: suite.SoloTitle,
        campaignType: CampaignType.Solo,
      });
      const ensemble = store.createCampaign({
        title: suite.EnsembleTitle,
        campaignType: CampaignType.Ensemble,
        scribeInterval: suite.Zero,
        sceneState: {
          sceneNumber: suite.One,
          day: suite.One,
          timeLabel: suite.TimeMorning,
          location: suite.LocationOne,
          sceneType: SceneType.Public,
          presentIds: [],
          remoteIds: [],
          activeWalkOns: [],
        },
      });
      store.setCampaignWorldStateMigratedAt(ensemble.id, null);
      const rowan = store.createCharacter(ensemble.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Teal,
        scribeSubjectId: suite.RowanSubjectId,
      });
      const mara = store.createCharacter(ensemble.id, {
        slug: suite.CastSlug,
        name: suite.CastName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
        scribeSubjectId: suite.MaraSubjectId,
      });
      store.updateCampaign(ensemble.id, {
        playerCharacterId: rowan.id,
        sceneState: {
          ...ensemble.sceneState,
          presentIds: [rowan.id, mara.id],
        },
      });

      /**
       * @param {string} campaignId
       * @returns {string}
       */
      const endpoint = (campaignId) => `${started.url}${suite.CampaignsPrefix}${campaignId}${suite.BookPassSuffix}`;

      const getRes = await fetch(endpoint(ensemble.id), { method: suite.MethodGet });
      assert.equal(getRes.status, suite.StatusMethodNotAllowed);

      const noCsrfRes = await fetch(endpoint(ensemble.id), {
        method: suite.MethodPost,
        headers: noCsrfHeaders,
        body: suite.EmptyBody,
      });
      assert.equal(noCsrfRes.status, suite.StatusForbidden);

      const missingRes = await fetch(endpoint(suite.BogusCampaignId), {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      });
      assert.equal(missingRes.status, suite.StatusNotFound);

      const soloRes = await fetch(endpoint(solo.id), {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      });
      assert.equal(soloRes.status, suite.StatusBadRequest);
      assert.equal((await soloRes.json()).error, suite.NotAvailableForSolo);

      const badBodies = [
        { [suite.UnknownKey]: suite.UnknownValue },
        { sceneNumber: suite.BadSceneZero },
        { sceneNumber: suite.BadSceneNegative },
        { sceneNumber: suite.BadSceneFloat },
        { sceneNumber: suite.BadSceneString },
      ];
      for (const badBody of badBodies) {
        const badRes = await fetch(endpoint(ensemble.id), {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify(badBody),
        });
        assert.equal(badRes.status, suite.StatusBadRequest);
      }

      const emptyTurnsRes = await fetch(endpoint(ensemble.id), {
        method: suite.MethodPost,
        headers,
        body: suite.EmptyBody,
      });
      assert.equal(emptyTurnsRes.status, suite.StatusOk);
      assert.deepEqual(await emptyTurnsRes.json(), {
        ran: false,
        sceneNumber: null,
        operationsAdded: suite.Zero,
        threadsClosed: suite.Zero,
        threadsOpened: suite.Zero,
        factsEnded: suite.Zero,
        skippedReason: suite.SkippedNoSceneTurns,
        worldStateAuditApplied: suite.Zero,
        warnings: [],
      });

      const sceneOneState = {
        ...ensemble.sceneState,
        sceneNumber: suite.One,
        presentIds: [rowan.id, mara.id],
      };
      const sceneTwoState = {
        ...sceneOneState,
        sceneNumber: suite.Two,
        timeLabel: suite.TimeEvening,
        location: suite.LocationTwo,
      };
      store.commitTurnPair({
        campaignId: ensemble.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.UserOne,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.UserOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.AssistantOne,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.AssistantOne,
            witnessIds: [rowan.id, mara.id],
          },
        ],
        nextSceneState: sceneOneState,
      });
      const pairTwo = store.commitTurnPair({
        campaignId: ensemble.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.UserTwo,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.UserTwo,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.AssistantTwo,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.AssistantTwo,
            witnessIds: [rowan.id, mara.id],
          },
        ],
        nextSceneState: sceneTwoState,
      });

      const openedRound = store.createBrainRound(ensemble.id, {
        model: suite.LiveModel,
        toSeq: pairTwo.assistantTurn.seq,
        characters: [{ characterId: mara.id, fromSeq: suite.Zero, draft: false }],
      });
      const busyBrainRes = await fetch(endpoint(ensemble.id), {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      });
      assert.equal(busyBrainRes.status, suite.StatusConflict);
      assert.equal((await busyBrainRes.json()).error, suite.BusyMessage);
      store.endBrainRound(openedRound.round.id, RoundState.Done);

      store.updateCampaign(ensemble.id, { models: { bookPass: suite.BlankModel } });
      const blankBookPassRes = await fetch(endpoint(ensemble.id), {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      });
      assert.equal(blankBookPassRes.status, suite.StatusBadRequest);
      assert.equal((await blankBookPassRes.json()).error, suite.ModelNotConfigured);
      assert.equal(calls.length, suite.Zero);

      store.updateCampaign(ensemble.id, { models: { bookPass: suite.DeadBookPassModel } });
      const deadBookPassRes = await fetch(endpoint(ensemble.id), {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      });
      assert.equal(deadBookPassRes.status, suite.StatusConflict);
      assert.ok((await deadBookPassRes.json()).error.includes(suite.DeadBookPassModel));

      store.updateCampaign(ensemble.id, {
        models: { bookPass: suite.LiveModel, scribe: suite.DeadScribeModel },
      });
      const deadScribeUnreadRes = await fetch(endpoint(ensemble.id), {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      });
      assert.equal(deadScribeUnreadRes.status, suite.StatusConflict);
      assert.ok((await deadScribeUnreadRes.json()).error.includes(suite.DeadScribeModel));

      store.updateCampaign(ensemble.id, {
        models: { bookPass: suite.LiveModel, scribe: suite.LiveModel },
      });
      const catchUpAndAuditRes = await fetch(endpoint(ensemble.id), {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      });
      assert.equal(catchUpAndAuditRes.status, suite.StatusOk);
      assert.deepEqual(await catchUpAndAuditRes.json(), {
        ran: true,
        sceneNumber: suite.One,
        operationsAdded: suite.One,
        threadsClosed: suite.One,
        threadsOpened: suite.Zero,
        factsEnded: suite.Zero,
        skippedReason: null,
        worldStateAuditApplied: suite.Zero,
        warnings: [],
      });
      assert.equal(calls.length, suite.Two);
      assert.equal(store.getScribeBook(ensemble.id).lastTurnSeq, suite.Two);
      assert.equal(store.getScribeBook(ensemble.id).lastBookPassScene, suite.One);

      store.updateCampaign(ensemble.id, {
        models: { bookPass: suite.LiveModel, scribe: suite.DeadScribeModel },
      });
      const caughtUpWithDeadScribeRes = await fetch(endpoint(ensemble.id), {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ sceneNumber: suite.One }),
      });
      assert.equal(caughtUpWithDeadScribeRes.status, suite.StatusOk);
      assert.deepEqual(await caughtUpWithDeadScribeRes.json(), {
        ran: true,
        sceneNumber: suite.One,
        operationsAdded: suite.Zero,
        threadsClosed: suite.Zero,
        threadsOpened: suite.Zero,
        factsEnded: suite.Zero,
        skippedReason: null,
        worldStateAuditApplied: suite.Zero,
        warnings: [],
      });
      assert.equal(calls.length, suite.Three);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });

  it('rate-limits POST /api/campaigns/:id/memory/book-pass under the LLM bucket', async () => {
    const suite = BOOK_PASS_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const catalogRecord = createFakeModelCatalog({
      modelIds: [suite.LiveModel],
      /**
       * @returns {Response}
       */
      answerProvider: () => {
        return new Response(JSON.stringify({ data: { endpoints: [{ name: suite.FakeProviderName }] } }), {
          status: suite.StatusOk,
          headers: { [suite.HeaderContentType]: suite.ContentTypeJson },
        });
      },
    });
    await catalogRecord.catalog.listModels();

    const { client } = createScriptedOpenRouterClient([], { store });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: catalogRecord.catalog,
      rateLimiter: new RateLimiter({ llmLimit: suite.One }),
    });
    const started = await server.start();

    try {
      const headers = {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderCsrf]: started.csrfToken,
        [suite.HeaderContentType]: suite.ContentTypeJson,
      };
      const ensemble = store.createCampaign({
        title: suite.EnsembleTitle,
        campaignType: CampaignType.Ensemble,
      });
      const url = `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.BookPassSuffix}`;

      const firstRes = await fetch(url, { method: suite.MethodPost, headers, body: JSON.stringify({}) });
      assert.equal(firstRes.status, suite.StatusOk);

      const secondRes = await fetch(url, { method: suite.MethodPost, headers, body: JSON.stringify({}) });
      assert.equal(secondRes.status, suite.StatusTooManyRequests);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });

  it('defaults targetSceneNumber to Scene 1 (currentSceneNumber) when no prior completed scene exists', async () => {
    const suite = BOOK_PASS_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const catalogRecord = createFakeModelCatalog({
      modelIds: [suite.LiveModel],
      /**
       * @returns {Response}
       */
      answerProvider: () => {
        return new Response(JSON.stringify({ data: { endpoints: [{ name: suite.FakeProviderName }] } }), {
          status: suite.StatusOk,
          headers: { [suite.HeaderContentType]: suite.ContentTypeJson },
        });
      },
    });
    await catalogRecord.catalog.listModels();

    const { client, calls } = createScriptedOpenRouterClient(
      [{ text: suite.ScribeOpenThreadReply }, { text: suite.BookPassCloseReply }],
      { store },
    );
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: catalogRecord.catalog,
    });
    const started = await server.start();

    try {
      const headers = {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderCsrf]: started.csrfToken,
        [suite.HeaderContentType]: suite.ContentTypeJson,
      };
      store.updateSettings({
        pedantEnabled: false,
        models: {
          director: suite.LiveModel,
          composer: suite.LiveModel,
          main: suite.LiveModel,
          recurring: suite.LiveModel,
          scribe: suite.LiveModel,
          pedant: suite.LiveModel,
          muse: suite.LiveModel,
          bookPass: suite.LiveModel,
          brainRound: suite.LiveModel,
        },
      });
      const ensemble = store.createCampaign({
        title: suite.EnsembleTitle,
        campaignType: CampaignType.Ensemble,
        scribeInterval: suite.Zero,
        sceneState: {
          sceneNumber: suite.One,
          day: suite.One,
          timeLabel: suite.TimeMorning,
          location: suite.LocationOne,
          sceneType: SceneType.Public,
          presentIds: [],
          remoteIds: [],
          activeWalkOns: [],
        },
      });
      store.setCampaignWorldStateMigratedAt(ensemble.id, null);
      const rowan = store.createCharacter(ensemble.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Teal,
        scribeSubjectId: suite.RowanSubjectId,
      });
      const mara = store.createCharacter(ensemble.id, {
        slug: suite.CastSlug,
        name: suite.CastName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
        scribeSubjectId: suite.MaraSubjectId,
      });
      const sceneOneState = {
        ...ensemble.sceneState,
        presentIds: [rowan.id, mara.id],
      };
      store.updateCampaign(ensemble.id, {
        playerCharacterId: rowan.id,
        sceneState: sceneOneState,
      });
      store.commitTurnPair({
        campaignId: ensemble.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.UserOne,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.UserOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.AssistantOne,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.AssistantOne,
            witnessIds: [rowan.id, mara.id],
          },
        ],
        nextSceneState: sceneOneState,
      });

      const res = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.BookPassSuffix}`,
        { method: suite.MethodPost, headers, body: JSON.stringify({}) },
      );
      assert.equal(res.status, suite.StatusOk);
      assert.deepEqual(await res.json(), {
        ran: true,
        sceneNumber: suite.One,
        operationsAdded: suite.One,
        threadsClosed: suite.One,
        threadsOpened: suite.Zero,
        factsEnded: suite.Zero,
        skippedReason: null,
        worldStateAuditApplied: suite.Zero,
        warnings: [],
      });
      assert.equal(calls.length, suite.Two);
      assert.equal(store.getScribeBook(ensemble.id).lastBookPassScene, suite.One);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const REMOTE_PRESENCE_HTTP_SUITE = Object.freeze({
  SuiteName: 'Task 2: HTTP API for encounter NPC presence filters, mutations, preview, and generator context',
  TestName: 'handles GET presence/active filters, 400 guards, POST/PATCH presence, /turns/preview @RemoteNpc, and /generator/encounter-npcs remote context',
  ApiKey: 'test-remote-http-key',
  LiveModel: 'vendor/remote-http-model',
  FakeProviderName: 'FakeProvider',
  CampaignTitle: 'Relay Station',
  HeaderOrigin: 'origin',
  HeaderCsrf: 'x-worlds-csrf',
  HeaderContentType: 'content-type',
  ContentTypeJson: 'application/json',
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  CampaignsPrefix: '/api/campaigns/',
  EncounterNpcsSuffix: '/encounter-npcs',
  PreviewSuffix: '/turns/preview',
  GeneratorNpcsSuffix: '/generator/encounter-npcs',
  QueryPresenceRemote: '?presence=remote',
  QueryActiveTrue: '?active=true',
  QueryActiveFalse: '?active=false',
  QueryInvalidPresence: '?presence=offworld',
  QueryConflicting: '?active=true&presence=active',
  StatusOk: 200,
  StatusCreated: 201,
  StatusBadRequest: 400,
  HandleActive: 'sentry-active',
  NameActive: 'Bram',
  HandleRemote: 'radio-sera',
  NameRemote: 'Sera',
  HandleDeparted: 'scout-orin',
  NameDeparted: 'Orin',
  SpeciesHuman: 'Human',
  PreviewText: '@Sera: Confirm signal strength.',
  GeneratorPrompt: 'Generate a harbor courier arriving at the dock.',
  GeneratorReplyXml: '<npc_add handle="courier-new" name="Kael" species="Human" gender="Male" age="20s" role="Courier" demeanor="Alert" status="Arriving" manner="scans exits" wants="deliver the pouch" limit="never opens sealed letters">Grey cloak.</npc_add>',
  LineSeparator: '\n',
  Zero: 0,
  One: 1,
});

describe(REMOTE_PRESENCE_HTTP_SUITE.SuiteName, () => {
  it(REMOTE_PRESENCE_HTTP_SUITE.TestName, async () => {
    const suite = REMOTE_PRESENCE_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const catalogRecord = createFakeModelCatalog({
      modelIds: [suite.LiveModel],
      /**
       * @returns {Response}
       */
      answerProvider: () => {
        return new Response(JSON.stringify({ data: { endpoints: [{ name: suite.FakeProviderName }] } }), {
          status: suite.StatusOk,
          headers: { [suite.HeaderContentType]: suite.ContentTypeJson },
        });
      },
    });
    await catalogRecord.catalog.listModels();

    const { client, calls } = createScriptedOpenRouterClient([{ text: suite.GeneratorReplyXml }], { store });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: catalogRecord.catalog,
    });
    const started = await server.start();

    try {
      const headers = {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderCsrf]: started.csrfToken,
        [suite.HeaderContentType]: suite.ContentTypeJson,
      };
      store.updateSettings({
        models: {
          director: suite.LiveModel,
          composer: suite.LiveModel,
          main: suite.LiveModel,
          recurring: suite.LiveModel,
          scribe: suite.LiveModel,
          pedant: suite.LiveModel,
          muse: suite.LiveModel,
          bookPass: suite.LiveModel,
          brainRound: suite.LiveModel,
        },
      });
      const campaign = store.createCampaign({
        title: suite.CampaignTitle,
        campaignType: CampaignType.Solo,
      });
      const npcsBaseUrl = `${started.url}${suite.CampaignsPrefix}${campaign.id}${suite.EncounterNpcsSuffix}`;

      const createActiveRes = await fetch(npcsBaseUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          handle: suite.HandleActive,
          name: suite.NameActive,
          species: suite.SpeciesHuman,
          presence: EncounterNpcPresence.Active,
        }),
      });
      assert.equal(createActiveRes.status, suite.StatusCreated);
      const createdActive = await createActiveRes.json();
      assert.equal(createdActive.presence, EncounterNpcPresence.Active);
      assert.equal(createdActive.active, true);

      const createRemoteRes = await fetch(npcsBaseUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          handle: suite.HandleRemote,
          name: suite.NameRemote,
          species: suite.SpeciesHuman,
          presence: EncounterNpcPresence.Remote,
        }),
      });
      assert.equal(createRemoteRes.status, suite.StatusCreated);
      const createdRemote = await createRemoteRes.json();
      assert.equal(createdRemote.presence, EncounterNpcPresence.Remote);
      assert.equal(createdRemote.active, false);

      const createDepartedRes = await fetch(npcsBaseUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          handle: suite.HandleDeparted,
          name: suite.NameDeparted,
          species: suite.SpeciesHuman,
          presence: EncounterNpcPresence.Departed,
        }),
      });
      assert.equal(createDepartedRes.status, suite.StatusCreated);

      const remoteListRes = await fetch(`${npcsBaseUrl}${suite.QueryPresenceRemote}`, { method: suite.MethodGet, headers });
      assert.equal(remoteListRes.status, suite.StatusOk);
      const remoteList = await remoteListRes.json();
      assert.equal(remoteList.total, suite.One);
      assert.equal(remoteList.items[suite.Zero].handle, suite.HandleRemote);

      const activeListRes = await fetch(`${npcsBaseUrl}${suite.QueryActiveTrue}`, { method: suite.MethodGet, headers });
      assert.equal(activeListRes.status, suite.StatusOk);
      const activeList = await activeListRes.json();
      assert.equal(activeList.total, suite.One);
      assert.equal(activeList.items[suite.Zero].handle, suite.HandleActive);

      const pastListRes = await fetch(`${npcsBaseUrl}${suite.QueryActiveFalse}`, { method: suite.MethodGet, headers });
      assert.equal(pastListRes.status, suite.StatusOk);
      const pastList = await pastListRes.json();
      assert.equal(pastList.total, suite.One);
      assert.equal(pastList.items[suite.Zero].handle, suite.HandleDeparted);

      const badPresenceRes = await fetch(`${npcsBaseUrl}${suite.QueryInvalidPresence}`, { method: suite.MethodGet, headers });
      assert.equal(badPresenceRes.status, suite.StatusBadRequest);

      const conflictRes = await fetch(`${npcsBaseUrl}${suite.QueryConflicting}`, { method: suite.MethodGet, headers });
      assert.equal(conflictRes.status, suite.StatusBadRequest);

      const previewRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${campaign.id}${suite.PreviewSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ text: suite.PreviewText }),
        },
      );
      assert.equal(previewRes.status, suite.StatusOk);
      const previewJson = await previewRes.json();
      assert.equal(previewJson.beats[suite.Zero].kind, PlayerBeatKind.Character);
      assert.equal(previewJson.beats[suite.Zero].speakerName, suite.NameRemote);

      const genRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${campaign.id}${suite.GeneratorNpcsSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ customPrompt: suite.GeneratorPrompt }),
        },
      );
      assert.equal(genRes.status, suite.StatusOk);
      const genPromptText = calls[suite.Zero].payload.messages
        .map((message) => message.content)
        .join(suite.LineSeparator);
      assert.equal(genPromptText.includes(suite.HandleRemote), true);
      assert.equal(genPromptText.includes(suite.HandleDeparted), false);

      const patchToActiveRes = await fetch(`${npcsBaseUrl}/${createdRemote.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ presence: EncounterNpcPresence.Active }),
      });
      assert.equal(patchToActiveRes.status, suite.StatusOk);
      const patchedActive = await patchToActiveRes.json();
      assert.equal(patchedActive.presence, EncounterNpcPresence.Active);
      assert.equal(patchedActive.active, true);

      const patchConflictRes = await fetch(`${npcsBaseUrl}/${createdRemote.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ presence: EncounterNpcPresence.Remote, active: true }),
      });
      assert.equal(patchConflictRes.status, suite.StatusBadRequest);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const REFUSAL_ROUTING_TASK1_HTTP_SUITE = Object.freeze({
  SuiteName: 'Refusal Routing Task 1: HTTP contentCeiling, refusalPolicy, and optional fallback slot inheritance',
  TestEndpoints: 'persists and validates contentCeiling/refusalPolicy across POST/PATCH/wizard and handles blank/populated/inherited optional fallback slots via PUT /api/settings and PATCH /api/campaigns/:id',
  ApiKey: 'sk-refusal-task1-http',
  LivePrimaryModel: 'openrouter/primary-served',
  LiveProseFallbackGlobal: 'openrouter/prose-fb-global',
  LiveProseFallbackCampaign: 'openrouter/prose-fb-campaign',
  LiveLogicFallbackGlobal: 'openrouter/logic-fb-global',
  DeadFallbackModel: 'dead/unserved-fallback',
  InvalidModelId: 'invalid model id',
  FakeProviderName: 'FakeProvider',
  CampaignsPath: '/api/campaigns',
  FromWizardPath: '/api/campaigns/from-wizard',
  SettingsPath: '/api/settings',
  Slash: '/',
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPut: 'PUT',
  MethodPatch: 'PATCH',
  HeaderOrigin: 'Origin',
  HeaderCsrf: 'X-Worlds-CSRF',
  HeaderContentType: 'Content-Type',
  ContentTypeJson: 'application/json',
  StatusOk: 200,
  StatusCreated: 201,
  StatusBadRequest: 400,
  StatusNotFound: 404,
  EmptyText: '',
  TitleDefault: 'Default Refusal Campaign',
  TitleCustom: 'Custom Refusal Campaign',
  TitleWizard: 'Wizard Refusal Campaign',
  InvalidEnumValues: Object.freeze(['invalid_mode', '', null, 99]),
});

describe(REFUSAL_ROUTING_TASK1_HTTP_SUITE.SuiteName, () => {
  it(REFUSAL_ROUTING_TASK1_HTTP_SUITE.TestEndpoints, async () => {
    const suite = REFUSAL_ROUTING_TASK1_HTTP_SUITE;
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const servedIds = [
      suite.LivePrimaryModel,
      suite.LiveProseFallbackGlobal,
      suite.LiveProseFallbackCampaign,
      suite.LiveLogicFallbackGlobal,
    ];
    const catalogRecord = createFakeModelCatalog({
      modelIds: servedIds,
      /**
       * @param {string} modelId
       * @returns {Response}
       */
      answerProvider: (modelId) => {
        if (modelId === suite.DeadFallbackModel) {
          return new Response(suite.EmptyText, { status: suite.StatusNotFound });
        }
        return new Response(JSON.stringify({ data: { endpoints: [{ name: suite.FakeProviderName }] } }), {
          status: suite.StatusOk,
          headers: { [suite.HeaderContentType]: suite.ContentTypeJson },
        });
      },
    });
    await catalogRecord.catalog.listModels();

    const { client } = createScriptedOpenRouterClient([], { store });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: catalogRecord.catalog,
    });
    const started = await server.start();

    try {
      const headers = {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderCsrf]: started.csrfToken,
        [suite.HeaderContentType]: suite.ContentTypeJson,
      };
      const settingsUrl = `${started.url}${suite.SettingsPath}`;
      const campaignsUrl = `${started.url}${suite.CampaignsPath}`;
      const wizardUrl = `${started.url}${suite.FromWizardPath}`;

      const initSettingsRes = await fetch(settingsUrl, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify({
          models: {
            [slotNames.Director]: suite.LivePrimaryModel,
            [slotNames.Composer]: suite.LivePrimaryModel,
            [slotNames.Main]: suite.LivePrimaryModel,
            [slotNames.Recurring]: suite.LivePrimaryModel,
            [slotNames.Scribe]: suite.LivePrimaryModel,
            [slotNames.Pedant]: suite.LivePrimaryModel,
            [slotNames.Muse]: suite.LivePrimaryModel,
            [slotNames.BookPass]: suite.LivePrimaryModel,
            [slotNames.BrainRound]: suite.LivePrimaryModel,
            [slotNames.ProseFallback]: suite.EmptyText,
            [slotNames.LogicFallback]: suite.EmptyText,
          },
        }),
      });
      assert.equal(initSettingsRes.status, suite.StatusOk);
      const initSettingsJson = await initSettingsRes.json();
      assert.equal(initSettingsJson.models[slotNames.ProseFallback], suite.EmptyText);
      assert.equal(initSettingsJson.models[slotNames.LogicFallback], suite.EmptyText);

      const defaultCreateRes = await fetch(campaignsUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ title: suite.TitleDefault }),
      });
      assert.equal(defaultCreateRes.status, suite.StatusCreated);
      const defaultCampaign = await defaultCreateRes.json();
      assert.equal(defaultCampaign.contentCeiling, ContentCeiling.Sensual);
      assert.equal(defaultCampaign.refusalPolicy, RefusalPolicy.NonExplicitThenFallback);
      assert.equal(defaultCampaign.models[slotNames.ProseFallback], suite.EmptyText);

      const availabilityService = new ModelAvailabilityService({
        modelCatalog: catalogRecord.catalog,
        store,
        scribeService: {
          /**
           * @returns {Array<object>}
           */
          listAllCharacters() {
            return [];
          },
        },
      });
      assert.equal(availabilityService.blockingMessage(defaultCampaign.id), null);

      const setGlobalFallbackRes = await fetch(settingsUrl, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify({
          models: {
            [slotNames.ProseFallback]: suite.LiveProseFallbackGlobal,
            [slotNames.LogicFallback]: suite.LiveLogicFallbackGlobal,
          },
        }),
      });
      assert.equal(setGlobalFallbackRes.status, suite.StatusOk);

      const campaignListRes = await fetch(campaignsUrl, { method: suite.MethodGet, headers });
      assert.equal(campaignListRes.status, suite.StatusOk);
      const listedDefault = (await campaignListRes.json()).items.find((item) => item.id === defaultCampaign.id);
      assert.equal(listedDefault.models[slotNames.ProseFallback], suite.LiveProseFallbackGlobal);
      assert.equal(listedDefault.models[slotNames.LogicFallback], suite.LiveLogicFallbackGlobal);

      const campaignItemUrl = `${campaignsUrl}${suite.Slash}${defaultCampaign.id}`;
      const overrideFallbackRes = await fetch(campaignItemUrl, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({
          contentCeiling: ContentCeiling.Explicit,
          refusalPolicy: RefusalPolicy.FallbackThenNonExplicit,
          models: { [slotNames.ProseFallback]: suite.LiveProseFallbackCampaign },
        }),
      });
      assert.equal(overrideFallbackRes.status, suite.StatusOk);
      const overriddenCampaign = await overrideFallbackRes.json();
      assert.equal(overriddenCampaign.contentCeiling, ContentCeiling.Explicit);
      assert.equal(overriddenCampaign.refusalPolicy, RefusalPolicy.FallbackThenNonExplicit);
      assert.equal(overriddenCampaign.models[slotNames.ProseFallback], suite.LiveProseFallbackCampaign);

      const clearCampaignFallbackRes = await fetch(campaignItemUrl, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({
          models: { [slotNames.ProseFallback]: suite.EmptyText },
        }),
      });
      assert.equal(clearCampaignFallbackRes.status, suite.StatusOk);
      const clearedCampaign = await clearCampaignFallbackRes.json();
      assert.equal(clearedCampaign.models[slotNames.ProseFallback], suite.LiveProseFallbackGlobal);

      const clearGlobalFallbackRes = await fetch(settingsUrl, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify({
          models: {
            [slotNames.ProseFallback]: suite.EmptyText,
            [slotNames.LogicFallback]: suite.EmptyText,
          },
        }),
      });
      assert.equal(clearGlobalFallbackRes.status, suite.StatusOk);
      const clearedGlobalSettings = await clearGlobalFallbackRes.json();
      assert.equal(clearedGlobalSettings.models[slotNames.ProseFallback], suite.EmptyText);
      assert.equal(clearedGlobalSettings.models[slotNames.LogicFallback], suite.EmptyText);
      assert.equal(store.getCampaign(defaultCampaign.id).models[slotNames.ProseFallback], suite.EmptyText);

      const badFallbackSettingsRes = await fetch(settingsUrl, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify({ models: { [slotNames.ProseFallback]: suite.InvalidModelId } }),
      });
      assert.equal(badFallbackSettingsRes.status, suite.StatusBadRequest);

      const deadFallbackSettingsRes = await fetch(settingsUrl, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify({ models: { [slotNames.LogicFallback]: suite.DeadFallbackModel } }),
      });
      assert.equal(deadFallbackSettingsRes.status, suite.StatusBadRequest);

      const customCreateRes = await fetch(campaignsUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.TitleCustom,
          contentCeiling: ContentCeiling.FadeToBlack,
          refusalPolicy: RefusalPolicy.NonExplicitOnly,
          models: { [slotNames.ProseFallback]: suite.EmptyText },
        }),
      });
      assert.equal(customCreateRes.status, suite.StatusCreated);
      const customCampaign = await customCreateRes.json();
      assert.equal(customCampaign.contentCeiling, ContentCeiling.FadeToBlack);
      assert.equal(customCampaign.refusalPolicy, RefusalPolicy.NonExplicitOnly);

      const wizardRes = await fetch(wizardUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.TitleWizard,
          contentCeiling: ContentCeiling.Explicit,
          refusalPolicy: RefusalPolicy.FallbackOnly,
          models: { [slotNames.LogicFallback]: suite.EmptyText },
        }),
      });
      assert.equal(wizardRes.status, suite.StatusCreated);
      const wizardJson = await wizardRes.json();
      assert.equal(wizardJson.campaign.contentCeiling, ContentCeiling.Explicit);
      assert.equal(wizardJson.campaign.refusalPolicy, RefusalPolicy.FallbackOnly);

      for (const badValue of suite.InvalidEnumValues) {
        const badCreateCeiling = await fetch(campaignsUrl, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ title: suite.TitleCustom, contentCeiling: badValue }),
        });
        assert.equal(badCreateCeiling.status, suite.StatusBadRequest);

        const badCreatePolicy = await fetch(campaignsUrl, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ title: suite.TitleCustom, refusalPolicy: badValue }),
        });
        assert.equal(badCreatePolicy.status, suite.StatusBadRequest);

        const badPatchCeiling = await fetch(campaignItemUrl, {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({ contentCeiling: badValue }),
        });
        assert.equal(badPatchCeiling.status, suite.StatusBadRequest);

        const badPatchPolicy = await fetch(campaignItemUrl, {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({ refusalPolicy: badValue }),
        });
        assert.equal(badPatchPolicy.status, suite.StatusBadRequest);

        const badWizardCeiling = await fetch(wizardUrl, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ title: suite.TitleWizard, contentCeiling: badValue }),
        });
        assert.equal(badWizardCeiling.status, suite.StatusBadRequest);

        const badWizardPolicy = await fetch(wizardUrl, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ title: suite.TitleWizard, refusalPolicy: badValue }),
        });
        assert.equal(badWizardPolicy.status, suite.StatusBadRequest);
      }

      const persistedAfterErrors = store.getCampaign(defaultCampaign.id);
      assert.equal(persistedAfterErrors.contentCeiling, ContentCeiling.Explicit);
      assert.equal(persistedAfterErrors.refusalPolicy, RefusalPolicy.FallbackThenNonExplicit);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const ATOMIC_NPC_PRESENCE_HTTP_SUITE = Object.freeze({
  SuiteName: 'HTTP PATCH /api/campaigns/:id atomic encounterNpcPresence & idle guard',
  ApiKey: 'test-key-atomic-npc',
  ModelDirector: 'openrouter/atomic-director',
  ModelComposer: 'openrouter/atomic-composer',
  PrimaryTitle: 'Atomic Roster HTTP',
  ForeignTitle: 'Foreign Roster HTTP',
  HeroSlug: 'frost',
  HeroName: 'Frost',
  CompanionSlug: 'seraphina',
  CompanionName: 'Seraphina',
  AlricHandle: 'alric',
  AlricName: 'Captain Alric',
  TobinHandle: 'runner',
  TobinName: 'Tobin',
  OutsiderHandle: 'outsider',
  OutsiderName: 'Outsider',
  InitialLocation: 'Inn Courtyard',
  AtomicLocation: 'East Gatehouse',
  BlockedLocation: 'Never Saved Gate',
  TurnPrompt: 'We step onto the road.',
  TurnAbortError: 'aborted test turn',
  OriginHeader: 'Origin',
  CsrfHeader: 'X-Worlds-CSRF',
  ContentTypeHeader: 'Content-Type',
  JsonMime: 'application/json',
  MethodPatch: 'PATCH',
  MethodPost: 'POST',
  CampaignsPrefix: '/api/campaigns/',
  TurnsSuffix: '/turns',
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusConflict: 409,
});

describe(ATOMIC_NPC_PRESENCE_HTTP_SUITE.SuiteName, () => {
  it('commits sceneState + encounterNpcPresence atomically, rolls back on 400 foreign id, and enforces 409 idle lock on encounterNpcPresence-only PATCH', async () => {
    const suite = ATOMIC_NPC_PRESENCE_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const directorStarted = createGate();
    const releaseTurn = createGate();
    store.updateSettings({
      models: {
        director: suite.ModelDirector,
        composer: suite.ModelComposer,
        main: suite.ModelComposer,
        recurring: suite.ModelComposer,
        scribe: suite.ModelComposer,
        brainRound: suite.ModelComposer,
      },
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient(
      [
        async () => {
          directorStarted.open();
          await releaseTurn.promise;
          return new Response(
            JSON.stringify({ error: { message: suite.TurnAbortError } }),
            { status: suite.StatusBadRequest },
          );
        },
      ],
      { store },
    );
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.ModelDirector, suite.ModelComposer],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    try {
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };
      const primary = store.createCampaign({
        title: suite.PrimaryTitle,
        sceneState: { location: suite.InitialLocation },
      });
      const foreign = store.createCampaign({ title: suite.ForeignTitle });
      const hero = store.createCharacter(primary.id, {
        slug: suite.HeroSlug,
        name: suite.HeroName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const companion = store.createCharacter(primary.id, {
        slug: suite.CompanionSlug,
        name: suite.CompanionName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      store.updateCampaign(primary.id, {
        playerCharacterId: hero.id,
        sceneState: { presentIds: [hero.id], remoteIds: [] },
      });
      const alric = store.createEncounterNpc(primary.id, {
        handle: suite.AlricHandle,
        name: suite.AlricName,
        presence: EncounterNpcPresence.Active,
      });
      const tobin = store.createEncounterNpc(primary.id, {
        handle: suite.TobinHandle,
        name: suite.TobinName,
        presence: EncounterNpcPresence.Departed,
      });
      const outsider = store.createEncounterNpc(foreign.id, {
        handle: suite.OutsiderHandle,
        name: suite.OutsiderName,
        presence: EncounterNpcPresence.Active,
      });

      const campaignUrl = `${started.url}${suite.CampaignsPrefix}${primary.id}`;
      const atomicRes = await fetch(campaignUrl, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({
          sceneState: {
            location: suite.AtomicLocation,
            presentIds: [hero.id, companion.id],
            remoteIds: [],
          },
          encounterNpcPresence: [
            { id: alric.id, presence: EncounterNpcPresence.Remote },
            { id: tobin.id, presence: EncounterNpcPresence.Active },
          ],
        }),
      });
      assert.equal(atomicRes.status, suite.StatusOk);
      const atomicJson = await atomicRes.json();
      assert.equal(atomicJson.sceneState.location, suite.AtomicLocation);
      assert.deepEqual(atomicJson.sceneState.presentIds, [hero.id, companion.id]);
      const npcsAfterAtomic = store.listAllEncounterNpcs(primary.id);
      assert.equal(npcsAfterAtomic.find((npc) => npc.id === alric.id).presence, EncounterNpcPresence.Remote);
      assert.equal(npcsAfterAtomic.find((npc) => npc.id === tobin.id).presence, EncounterNpcPresence.Active);

      const badRes = await fetch(campaignUrl, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({
          sceneState: { location: suite.BlockedLocation },
          encounterNpcPresence: [
            { id: alric.id, presence: EncounterNpcPresence.Departed },
            { id: outsider.id, presence: EncounterNpcPresence.Active },
          ],
        }),
      });
      assert.equal(badRes.status, suite.StatusBadRequest);
      assert.equal(store.getCampaign(primary.id).sceneState.location, suite.AtomicLocation);
      assert.equal(
        store.listAllEncounterNpcs(primary.id).find((npc) => npc.id === alric.id).presence,
        EncounterNpcPresence.Remote,
      );

      const inFlightTurn = fetch(`${campaignUrl}${suite.TurnsSuffix}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ text: suite.TurnPrompt }),
      });
      await directorStarted.promise;

      const busyRes = await fetch(campaignUrl, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({
          encounterNpcPresence: [{ id: alric.id, presence: EncounterNpcPresence.Active }],
        }),
      });
      assert.equal(busyRes.status, suite.StatusConflict);
      assert.equal(
        store.listAllEncounterNpcs(primary.id).find((npc) => npc.id === alric.id).presence,
        EncounterNpcPresence.Remote,
      );

      releaseTurn.open();
      const finishedTurn = await inFlightTurn;
      await finishedTurn.text();
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const FINDINGS_RESOLVE_HTTP_SUITE = Object.freeze({
  SuiteName: 'HTTP POST /api/campaigns/:id/findings/:findingId/resolve Told guard & Ruled memory persistence',
  ApiKey: 'test-key-findings-resolve',
  ModelDirector: 'openrouter/findings-director',
  ModelComposer: 'openrouter/findings-composer',
  CampaignTitle: 'Findings Resolve HTTP',
  LocationPier: 'Lantern Pier',
  TimeNight: 'Night',
  HeroSlug: 'rowan',
  HeroName: 'Rowan',
  NpcSlug: 'mara',
  NpcName: 'Mara',
  ThirdSlug: 'corin',
  ThirdName: 'Corin',
  SubjectRowan: 'S1',
  SubjectMara: 'S2',
  SubjectCorin: 'S3',
  TurnPrompt: 'Check the ledger and look at her eyes.',
  TurnReply: 'Corin mentions the secret vault while Mara turns.',
  CategoryEyes: 'eyes',
  CategoryTrait: 'trait',
  EyesInitial: 'Storm-colored blue-grey',
  EyesOverride: 'storm-grey eyes',
  SecretTrait: 'guards a hidden silver key',
  ReportedTraitInitial: 'claims to fear deep water',
  ReportedTraitOverride: 'swims the harbor channel at dusk',
  SummaryText: 'Finding summary',
  QuoteText: 'secret vault',
  OriginHeader: 'Origin',
  CsrfHeader: 'X-Worlds-CSRF',
  ContentTypeHeader: 'Content-Type',
  JsonMime: 'application/json',
  MethodPost: 'POST',
  CampaignsPrefix: '/api/campaigns/',
  FindingsSegment: '/findings/',
  ResolveSuffix: '/resolve',
  MemoryFactsSuffix: '/memory?section=facts',
  StatusOk: 200,
  StatusBadRequest: 400,
  Zero: 0,
  One: 1,
  Two: 2,
  ToldKindErrorPattern: /Told resolution is only valid for secret leak findings\./,
});

describe(FINDINGS_RESOLVE_HTTP_SUITE.SuiteName, () => {
  it('returns 400 for Told on Contradiction, 200 for SecretLeak Told, and persists Ruled overrides in GET /memory', async () => {
    const suite = FINDINGS_RESOLVE_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.ModelDirector,
        composer: suite.ModelComposer,
        main: suite.ModelComposer,
        recurring: suite.ModelComposer,
        scribe: suite.ModelComposer,
        pedant: suite.ModelComposer,
      },
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient([], { store });
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.ModelDirector, suite.ModelComposer],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    try {
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };
      const campaign = store.createCampaign({
        title: suite.CampaignTitle,
        sceneState: {
          sceneNumber: suite.One,
          day: suite.One,
          timeLabel: suite.TimeNight,
          location: suite.LocationPier,
          sceneType: SceneType.Private,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      const rowan = store.createCharacter(campaign.id, {
        slug: suite.HeroSlug,
        scribeSubjectId: suite.SubjectRowan,
        name: suite.HeroName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const mara = store.createCharacter(campaign.id, {
        slug: suite.NpcSlug,
        scribeSubjectId: suite.SubjectMara,
        name: suite.NpcName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      const corin = store.createCharacter(campaign.id, {
        slug: suite.ThirdSlug,
        scribeSubjectId: suite.SubjectCorin,
        name: suite.ThirdName,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      });
      store.updateCampaign(campaign.id, {
        playerCharacterId: rowan.id,
        sceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const turnPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnPrompt,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnPrompt,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnReply,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.TurnReply,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: suite.SubjectRowan,
        name: rowan.name,
        aliases: [],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      state = ScribeReplay.run(log, []);
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: suite.SubjectMara,
        name: mara.name,
        aliases: [],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      state = ScribeReplay.run(log, []);
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: suite.SubjectCorin,
        name: corin.name,
        aliases: [],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      state = ScribeReplay.run(log, []);

      const messages = store.listTurns(campaign.id).items.map((turn) => ({
        id: turn.id,
        position: turn.seq,
        fingerprint: turn.rawText,
        fromPlayer: turn.role === TurnRole.User,
        text: turn.rawText,
      }));
      const order = messages.map((message) => ({ id: message.id, position: message.position }));
      const fingerprints = new Map(messages.map((message) => [message.id, message.fingerprint]));
      ScribeLogCore.append(
        log,
        state,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryEyes,
            target: null,
            text: suite.EyesInitial,
            position: turnPair.assistantTurn.seq,
            hidden: false,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryTrait,
            target: null,
            text: suite.SecretTrait,
            position: turnPair.assistantTurn.seq,
            hidden: true,
          },
        ],
        { messages, origin: ScribeLogCore.Origin.Story },
      );
      state = ScribeReplay.run(log, order, null, fingerprints, null, null, messages);
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: suite.SubjectMara,
        category: suite.CategoryTrait,
        target: null,
        text: suite.ReportedTraitInitial,
        hidden: false,
        cite: null,
        position: suite.Zero,
        reported: true,
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: turnPair.assistantTurn.seq,
        dirty: false,
      });

      const replayedState = ScribeReplay.run(log, order, null, fingerprints, null, null, messages);
      const eyesFact = replayedState.facts.find((fact) => fact.category === suite.CategoryEyes);
      const secretFact = replayedState.facts.find((fact) => fact.text === suite.SecretTrait);
      const reportedTraitFact = replayedState.facts.find((fact) => fact.text === suite.ReportedTraitInitial);

      const findings = store.insertFindings(campaign.id, turnPair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: suite.SubjectMara,
          subjectName: mara.name,
          speakerCharacterId: corin.id,
          factId: eyesFact.id,
          category: suite.CategoryEyes,
          bookText: suite.EyesInitial,
          summary: suite.SummaryText,
          quote: suite.EyesOverride,
        },
        {
          kind: FindingKind.SecretLeak,
          subjectId: suite.SubjectMara,
          subjectName: mara.name,
          speakerCharacterId: corin.id,
          factId: secretFact.id,
          category: suite.CategoryTrait,
          bookText: suite.SecretTrait,
          summary: suite.SummaryText,
          quote: suite.QuoteText,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: suite.SubjectMara,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: reportedTraitFact.id,
          category: suite.CategoryTrait,
          bookText: suite.ReportedTraitInitial,
          summary: suite.SummaryText,
          quote: suite.ReportedTraitOverride,
        },
      ]);

      const baseCampaignUrl = `${started.url}${suite.CampaignsPrefix}${campaign.id}`;
      const badToldRes = await fetch(
        `${baseCampaignUrl}${suite.FindingsSegment}${findings[suite.Zero].id}${suite.ResolveSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ action: FindingStatus.Told }),
        },
      );
      assert.equal(badToldRes.status, suite.StatusBadRequest);
      const badToldJson = await badToldRes.json();
      assert.match(badToldJson.error, suite.ToldKindErrorPattern);

      const validToldRes = await fetch(
        `${baseCampaignUrl}${suite.FindingsSegment}${findings[suite.One].id}${suite.ResolveSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ action: FindingStatus.Told }),
        },
      );
      assert.equal(validToldRes.status, suite.StatusOk);
      assert.equal((await validToldRes.json()).status, FindingStatus.Told);

      const ruleEyesRes = await fetch(
        `${baseCampaignUrl}${suite.FindingsSegment}${findings[suite.Zero].id}${suite.ResolveSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ action: FindingStatus.Ruled, replacementText: suite.EyesOverride }),
        },
      );
      assert.equal(ruleEyesRes.status, suite.StatusOk);
      assert.equal((await ruleEyesRes.json()).status, FindingStatus.Ruled);

      const ruleReportedRes = await fetch(
        `${baseCampaignUrl}${suite.FindingsSegment}${findings[suite.Two].id}${suite.ResolveSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ action: FindingStatus.Ruled, replacementText: suite.ReportedTraitOverride }),
        },
      );
      assert.equal(ruleReportedRes.status, suite.StatusOk);
      assert.equal((await ruleReportedRes.json()).status, FindingStatus.Ruled);

      const memoryRes = await fetch(`${baseCampaignUrl}${suite.MemoryFactsSuffix}`);
      assert.equal(memoryRes.status, suite.StatusOk);
      const memoryJson = await memoryRes.json();
      const persistedEyes = memoryJson.items.find(
        (item) => item.category === suite.CategoryEyes && item.text === suite.EyesOverride,
      );
      assert.notEqual(persistedEyes, undefined);
      assert.equal(persistedEyes.status, ScribeReplay.Status.InForce);
      assert.equal(persistedEyes.pinned, true);

      const persistedReported = memoryJson.items.find(
        (item) => item.category === suite.CategoryTrait && item.text === suite.ReportedTraitOverride,
      );
      assert.notEqual(persistedReported, undefined);
      assert.equal(persistedReported.status, ScribeReplay.Status.InForce);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const FINDING_CONTEXT_HTTP_SUITE = Object.freeze({
  SuiteName: 'HTTP GET /api/campaigns/:id/findings turn context enrichment',
  ApiKey: 'test-key-finding-context-http',
  ModelDirector: 'openrouter/context-director',
  ModelComposer: 'openrouter/context-composer',
  CampaignTitle: 'Finding Context HTTP',
  LocationBridge: 'Old Stone Bridge',
  TimeMorning: 'Morning',
  HeroSlug: 'rowan',
  HeroName: 'Rowan',
  LyraSlug: 'lyra',
  LyraName: 'Lyra',
  SubjectBram: 'S_BRAM',
  SubjectBramName: 'Bram Oakhart',
  SubjectLyra: 'S_LYRA',
  FactEyesId: 'fact-eyes',
  CategoryEyes: 'eyes',
  BookEyes: 'storm-grey eyes',
  NameMismatchSummary: 'Unrecognized name Bran',
  ContradictionSummary: 'Eye color mismatch',
  TurnPrompt: 'Walk across the stone bridge.',
  LeadChunk: 'alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey xray yankee zulu ',
  TailChunk: 'amber bronze copper silver platinum cobalt nickel iron steel brass pewter granite marble basalt slate quartz flint jasper onyx opal ruby emerald sapphire topaz ',
  BranSentence: 'and asked Bran to bar the lower gate before dusk ',
  ContradictionQuote: 'bright green eyes',
  ContradictionSentence: 'while Lyra stared back with bright green eyes across the bridge ',
  RepeatTwo: 2,
  CampaignsPrefix: '/api/campaigns/',
  FindingsSuffix: '/findings',
  StatusOk: 200,
  Zero: 0,
  One: 1,
  Two: 2,
  NameMismatchMaxWithEllipses: 186,
  DefaultMaxWithEllipses: 226,
  BranQuote: 'Bran',
});

describe(FINDING_CONTEXT_HTTP_SUITE.SuiteName, () => {
  it('returns turnSeq, turnBeatId, turnSpeaker, and centered turnExcerpt for NameMismatch and Contradiction findings', async () => {
    const suite = FINDING_CONTEXT_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.ModelDirector,
        composer: suite.ModelComposer,
        main: suite.ModelComposer,
        recurring: suite.ModelComposer,
        scribe: suite.ModelComposer,
        pedant: suite.ModelComposer,
      },
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient([], { store });
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.ModelDirector, suite.ModelComposer],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    try {
      const campaign = store.createCampaign({
        title: suite.CampaignTitle,
        sceneState: {
          sceneNumber: suite.One,
          day: suite.One,
          timeLabel: suite.TimeMorning,
          location: suite.LocationBridge,
          sceneType: SceneType.Private,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      const rowan = store.createCharacter(campaign.id, {
        slug: suite.HeroSlug,
        name: suite.HeroName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const lyra = store.createCharacter(campaign.id, {
        slug: suite.LyraSlug,
        name: suite.LyraName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      const longPrefix = suite.LeadChunk.repeat(suite.RepeatTwo);
      const longSuffix = suite.TailChunk.repeat(suite.RepeatTwo);
      const beatOneText = `${longPrefix}${suite.BranSentence}${longSuffix}`;
      const beatTwoText = `${longPrefix}${suite.ContradictionSentence}${longSuffix}`;
      const turnPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnPrompt,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, lyra.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnPrompt,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: `${beatOneText} ${beatTwoText}`,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, lyra.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: lyra.id,
            speakerName: lyra.name,
            text: beatOneText,
          },
          {
            speakerType: SpeakerType.Character,
            characterId: lyra.id,
            speakerName: lyra.name,
            text: beatTwoText,
          },
        ],
        nextSceneState: campaign.sceneState,
      });

      const [nameFinding, contradictionFinding] = store.insertFindings(
        campaign.id,
        turnPair.assistantTurn.id,
        [
          {
            kind: FindingKind.NameMismatch,
            subjectId: suite.SubjectBram,
            subjectName: suite.SubjectBramName,
            speakerCharacterId: lyra.id,
            summary: suite.NameMismatchSummary,
            quote: suite.BranQuote,
          },
          {
            kind: FindingKind.Contradiction,
            subjectId: suite.SubjectLyra,
            subjectName: lyra.name,
            speakerCharacterId: lyra.id,
            factId: suite.FactEyesId,
            category: suite.CategoryEyes,
            bookText: suite.BookEyes,
            summary: suite.ContradictionSummary,
            quote: suite.ContradictionQuote,
          },
        ],
      );

      const response = await fetch(
        `${started.url}${suite.CampaignsPrefix}${campaign.id}${suite.FindingsSuffix}`,
      );
      assert.equal(response.status, suite.StatusOk);
      const payload = await response.json();
      assert.equal(payload.total, suite.Two);

      const listedName = payload.items.find((item) => item.id === nameFinding.id);
      const listedContradiction = payload.items.find((item) => item.id === contradictionFinding.id);

      assert.equal(listedName.turnSeq, turnPair.assistantTurn.seq);
      assert.equal(listedName.turnBeatId, turnPair.assistantTurn.beats[suite.Zero].id);
      assert.equal(listedName.turnSpeaker, lyra.name);
      assert.equal(listedName.turnExcerpt.includes(suite.BranQuote), true);
      assert.equal(listedName.turnExcerpt.length <= suite.NameMismatchMaxWithEllipses, true);

      assert.equal(listedContradiction.turnSeq, turnPair.assistantTurn.seq);
      assert.equal(listedContradiction.turnBeatId, turnPair.assistantTurn.beats[suite.One].id);
      assert.equal(listedContradiction.turnSpeaker, lyra.name);
      assert.equal(listedContradiction.turnExcerpt.includes(suite.ContradictionQuote), true);
      assert.equal(listedContradiction.turnExcerpt.length <= suite.DefaultMaxWithEllipses, true);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

describe('Task B1 HTTP API: brainRoundAutoApply setting and campaign brainAutoApply override', () => {
  const suite = Object.freeze({
    SettingsPath: '/api/settings',
    CampaignsPath: '/api/campaigns',
    WizardPath: '/api/campaigns/from-wizard',
    ContentTypeHeader: 'content-type',
    JsonMime: 'application/json',
    CsrfHeader: 'x-worlds-csrf',
    OriginHeader: 'origin',
    MethodPut: 'PUT',
    MethodPost: 'POST',
    MethodPatch: 'PATCH',
    StatusOk: 200,
    StatusCreated: 201,
    StatusBadRequest: 400,
    CampaignTitle: 'B1 HTTP Campaign',
    WizardTitle: 'B1 HTTP Wizard Campaign',
    InvalidBooleanValue: 'nope',
    ApiKey: 'sk-test-b1-http',
    ModelId: 'openai/gpt-4.1-mini',
  });

  it('persists brainRoundAutoApply on PUT /api/settings and brainAutoApply on campaign POST, wizard, and PATCH with 400 validation', async () => {
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const { client } = createScriptedOpenRouterClient([], { store });
    const fakeCatalog = createFakeModelCatalog({ modelIds: [suite.ModelId] });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    try {
      const headers = {
        [suite.ContentTypeHeader]: suite.JsonMime,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.OriginHeader]: started.url,
      };

      const initialGet = await fetch(`${started.url}${suite.SettingsPath}`);
      assert.equal(initialGet.status, suite.StatusOk);
      const initialSettings = await initialGet.json();
      assert.equal(initialSettings.brainRoundAutoApply, true);

      const putFalse = await fetch(`${started.url}${suite.SettingsPath}`, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify({ brainRoundAutoApply: false }),
      });
      assert.equal(putFalse.status, suite.StatusOk);
      assert.equal((await putFalse.json()).brainRoundAutoApply, false);

      const putBad = await fetch(`${started.url}${suite.SettingsPath}`, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify({ brainRoundAutoApply: suite.InvalidBooleanValue }),
      });
      assert.equal(putBad.status, suite.StatusBadRequest);

      const postCampaign = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ title: suite.CampaignTitle, brainAutoApply: false }),
      });
      assert.equal(postCampaign.status, suite.StatusCreated);
      const created = await postCampaign.json();
      assert.equal(created.brainAutoApply, false);

      const patchTrue = await fetch(`${started.url}${suite.CampaignsPath}/${created.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ brainAutoApply: true }),
      });
      assert.equal(patchTrue.status, suite.StatusOk);
      assert.equal((await patchTrue.json()).brainAutoApply, true);

      const patchNull = await fetch(`${started.url}${suite.CampaignsPath}/${created.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ brainAutoApply: null }),
      });
      assert.equal(patchNull.status, suite.StatusOk);
      assert.equal((await patchNull.json()).brainAutoApply, null);

      const patchBad = await fetch(`${started.url}${suite.CampaignsPath}/${created.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ brainAutoApply: suite.InvalidBooleanValue }),
      });
      assert.equal(patchBad.status, suite.StatusBadRequest);

      const postWizard = await fetch(`${started.url}${suite.WizardPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ title: suite.WizardTitle, brainAutoApply: true }),
      });
      assert.equal(postWizard.status, suite.StatusCreated);
      const wizardCreated = await postWizard.json();
      assert.equal(wizardCreated.campaign.brainAutoApply, true);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

describe('Task C2: Knowledge depth HTTP routes', () => {
  const suite = Object.freeze({
    ApiKey: 'test-key-c2',
    CampaignsPath: '/api/campaigns',
    WizardPath: '/api/campaigns/from-wizard',
    GlossarySegment: 'glossary',
    CharactersSegment: 'characters',
    EncounterNpcsSegment: 'encounter-npcs',
    ContentTypeHeader: 'content-type',
    CsrfHeader: 'x-worlds-csrf',
    OriginHeader: 'origin',
    JsonMime: 'application/json',
    MethodGet: 'GET',
    MethodPost: 'POST',
    MethodPatch: 'PATCH',
    StatusOk: 200,
    StatusCreated: 201,
    StatusBadRequest: 400,
    Zero: 0,
    One: 1,
    CampaignTitle: 'Knowledge Depth Ensemble',
    SoloTitle: 'Knowledge Depth Solo',
    WizardTitle: 'Knowledge Depth Wizard',
    TarynName: 'Taryn',
    TarynSlug: 'taryn',
    TermRuneSeal: 'Pre-Schism Seal',
    EmptyText: '',
    DeepNotesInitial: 'Counter-rotating glyph matrix requires twin lodestones.',
    DeepNotesUpdated: 'Three lodestones when the moon is dark.',
    DomainArcaneRaw: ' Arcane ',
    DomainRuinsRaw: 'RUINS',
    DomainArcaneDup: 'arcane',
    DomainMilitary: 'military',
    DomainNobilityRaw: ' Nobility ',
    DomainLawRaw: 'LAW',
    ExpectedDomainsArcaneRuins: Object.freeze(['arcane', 'ruins']),
    ExpectedDomainsMilitary: Object.freeze(['military']),
    ExpectedDomainsNobilityLaw: Object.freeze(['nobility', 'law']),
    InvalidArrayValue: 'not-an-array',
    InvalidDeepNotesValue: 123,
    NpcName: 'Archivist Vel',
    NpcHandle: 'archivist-vel',
    TermWizardLore: 'Vault Protocol',
    WizardDeepNotes: 'Only vault wardens know the third turn of the key.',
  });

  it('validates, persists, and returns deepNotes, knowledgeDomains, and knownBy across glossary, character, encounter NPC, and wizard routes', async () => {
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const { client } = createScriptedOpenRouterClient([], { store });
    const fakeCatalog = createFakeModelCatalog();
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    try {
      const headers = {
        [suite.ContentTypeHeader]: suite.JsonMime,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.OriginHeader]: started.url,
      };

      const campaignRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ title: suite.CampaignTitle, campaignType: CampaignType.Ensemble }),
      });
      assert.equal(campaignRes.status, suite.StatusCreated);
      const campaign = await campaignRes.json();

      const createCharRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            name: suite.TarynName,
            slug: suite.TarynSlug,
            knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainRuinsRaw, suite.DomainArcaneDup],
          }),
        },
      );
      assert.equal(createCharRes.status, suite.StatusCreated);
      const taryn = await createCharRes.json();
      assert.deepEqual(taryn.knowledgeDomains, [...suite.ExpectedDomainsArcaneRuins]);

      const getCharRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}/${taryn.id}`,
      );
      assert.equal(getCharRes.status, suite.StatusOk);
      assert.deepEqual((await getCharRes.json()).knowledgeDomains, [...suite.ExpectedDomainsArcaneRuins]);

      const patchCharRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}/${taryn.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({ knowledgeDomains: [suite.DomainMilitary] }),
        },
      );
      assert.equal(patchCharRes.status, suite.StatusOk);
      assert.deepEqual((await patchCharRes.json()).knowledgeDomains, [...suite.ExpectedDomainsMilitary]);

      const badCharRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}/${taryn.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({ knowledgeDomains: suite.InvalidArrayValue }),
        },
      );
      assert.equal(badCharRes.status, suite.StatusBadRequest);

      const createGlossaryRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.GlossarySegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            term: suite.TermRuneSeal,
            definition: suite.EmptyText,
            deepNotes: suite.DeepNotesInitial,
            knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainRuinsRaw, suite.DomainArcaneDup],
            knownBy: [taryn.id, taryn.id],
          }),
        },
      );
      assert.equal(createGlossaryRes.status, suite.StatusCreated);
      const createdEntry = await createGlossaryRes.json();
      assert.equal(createdEntry.definition, suite.EmptyText);
      assert.equal(createdEntry.deepNotes, suite.DeepNotesInitial);
      assert.deepEqual(createdEntry.knowledgeDomains, [...suite.ExpectedDomainsArcaneRuins]);
      assert.deepEqual(createdEntry.knownBy, [taryn.id]);

      const listGlossaryRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.GlossarySegment}`,
      );
      assert.equal(listGlossaryRes.status, suite.StatusOk);
      const listGlossary = await listGlossaryRes.json();
      assert.equal(listGlossary.items.length, suite.One);
      assert.equal(listGlossary.items[suite.Zero].deepNotes, suite.DeepNotesInitial);
      assert.deepEqual(listGlossary.items[suite.Zero].knowledgeDomains, [...suite.ExpectedDomainsArcaneRuins]);
      assert.deepEqual(listGlossary.items[suite.Zero].knownBy, [taryn.id]);

      const patchGlossaryRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.GlossarySegment}/${createdEntry.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({
            deepNotes: suite.DeepNotesUpdated,
            knowledgeDomains: [suite.DomainMilitary],
            knownBy: [],
          }),
        },
      );
      assert.equal(patchGlossaryRes.status, suite.StatusOk);
      const updatedEntry = await patchGlossaryRes.json();
      assert.equal(updatedEntry.deepNotes, suite.DeepNotesUpdated);
      assert.deepEqual(updatedEntry.knowledgeDomains, [...suite.ExpectedDomainsMilitary]);
      assert.deepEqual(updatedEntry.knownBy, []);

      const emptyGlossaryRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.GlossarySegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            term: suite.TermWizardLore,
            definition: suite.EmptyText,
            deepNotes: suite.EmptyText,
            secretNotes: suite.EmptyText,
          }),
        },
      );
      assert.equal(emptyGlossaryRes.status, suite.StatusBadRequest);

      const patchAllEmptyRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.GlossarySegment}/${createdEntry.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({
            definition: suite.EmptyText,
            deepNotes: suite.EmptyText,
            secretNotes: suite.EmptyText,
          }),
        },
      );
      assert.equal(patchAllEmptyRes.status, suite.StatusBadRequest);

      const badDomainsGlossaryRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.GlossarySegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            term: suite.TermWizardLore,
            deepNotes: suite.DeepNotesInitial,
            knowledgeDomains: suite.InvalidArrayValue,
          }),
        },
      );
      assert.equal(badDomainsGlossaryRes.status, suite.StatusBadRequest);

      const badKnownByGlossaryRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.GlossarySegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            term: suite.TermWizardLore,
            deepNotes: suite.DeepNotesInitial,
            knownBy: suite.InvalidArrayValue,
          }),
        },
      );
      assert.equal(badKnownByGlossaryRes.status, suite.StatusBadRequest);

      const badDeepNotesGlossaryRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.GlossarySegment}/${createdEntry.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({ deepNotes: suite.InvalidDeepNotesValue }),
        },
      );
      assert.equal(badDeepNotesGlossaryRes.status, suite.StatusBadRequest);

      const soloRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ title: suite.SoloTitle, campaignType: CampaignType.Solo }),
      });
      assert.equal(soloRes.status, suite.StatusCreated);
      const soloCampaign = await soloRes.json();

      const createNpcRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${soloCampaign.id}/${suite.EncounterNpcsSegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            handle: suite.NpcHandle,
            name: suite.NpcName,
            knowledgeDomains: [suite.DomainNobilityRaw, suite.DomainLawRaw],
          }),
        },
      );
      assert.equal(createNpcRes.status, suite.StatusCreated);
      const createdNpc = await createNpcRes.json();
      assert.deepEqual(createdNpc.knowledgeDomains, [...suite.ExpectedDomainsNobilityLaw]);

      const patchNpcRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${soloCampaign.id}/${suite.EncounterNpcsSegment}/${createdNpc.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({ knowledgeDomains: [suite.DomainMilitary] }),
        },
      );
      assert.equal(patchNpcRes.status, suite.StatusOk);
      assert.deepEqual((await patchNpcRes.json()).knowledgeDomains, [...suite.ExpectedDomainsMilitary]);

      const listNpcRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${soloCampaign.id}/${suite.EncounterNpcsSegment}`,
      );
      assert.equal(listNpcRes.status, suite.StatusOk);
      assert.deepEqual((await listNpcRes.json()).items[suite.Zero].knowledgeDomains, [...suite.ExpectedDomainsMilitary]);

      const badNpcRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${soloCampaign.id}/${suite.EncounterNpcsSegment}/${createdNpc.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({ knowledgeDomains: suite.InvalidArrayValue }),
        },
      );
      assert.equal(badNpcRes.status, suite.StatusBadRequest);

      const wizardRes = await fetch(`${started.url}${suite.WizardPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.WizardTitle,
          campaignType: CampaignType.Ensemble,
          cast: [
            {
              slug: suite.TarynSlug,
              name: suite.TarynName,
              knowledgeDomains: [suite.DomainArcaneRaw],
            },
          ],
          glossary: [
            {
              term: suite.TermWizardLore,
              definition: suite.EmptyText,
              deepNotes: suite.WizardDeepNotes,
              knowledgeDomains: [suite.DomainArcaneRaw],
            },
          ],
        }),
      });
      assert.equal(wizardRes.status, suite.StatusCreated);
      const wizardPayload = await wizardRes.json();
      assert.deepEqual(wizardPayload.characters[suite.Zero].knowledgeDomains, [suite.DomainArcaneDup]);
      const wizardGlossary = store.listAllGlossaryEntries(wizardPayload.campaign.id);
      assert.equal(wizardGlossary.length, suite.One);
      assert.equal(wizardGlossary[suite.Zero].definition, suite.EmptyText);
      assert.equal(wizardGlossary[suite.Zero].deepNotes, suite.WizardDeepNotes);
      assert.deepEqual(wizardGlossary[suite.Zero].knowledgeDomains, [suite.DomainArcaneDup]);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const TASK_D2_HTTP_CONCEAL_SUITE = Object.freeze({
  SuiteName: 'Task D2 HTTP: POST /api/campaigns/:id/book/conceal & CharacterCard hiddenFeatures validation',
  TestConcealAndCards: 'narrows a public fact to selected knowers (surviving reload), rejects invalid CSRF/factId/knowers/campaign/busy, and round-trips card.hiddenFeatures + hiddenFeaturesKnownBy',
  ApiKey: 'sk-test-d2-conceal-http',
  CampaignTitle: 'Bellford Gate',
  PlayerSlug: 'frost',
  PlayerName: 'Frost',
  PlayerHair: 'dark',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra Mirelen',
  TarynSlug: 'taryn',
  TarynName: 'Taryn Vance',
  TarynHair: 'auburn',
  NewcomerSlug: 'bram',
  NewcomerName: 'Bram Holt',
  FactCategory: 'role',
  FactText: 'noblewoman of House Mirelen',
  HiddenFeaturesText: 'carries a concealed house signet ring inside her boot',
  UpdatedHiddenFeaturesText: 'wears a silver crest clasp beneath her cloak lining',
  UnknownCampaignId: 'camp-does-not-exist',
  UnknownFactId: 'F999',
  UnknownSubjectId: 'S999',
  EmptyText: '',
  WhitespaceText: '   ',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  MethodGet: 'GET',
  CampaignsPath: '/api/campaigns',
  CharactersSegment: 'characters',
  BookConcealPath: '/book/conceal',
  MemoryFactsQuery: '/memory?section=facts',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  StatusOk: 200,
  StatusCreated: 201,
  StatusBadRequest: 400,
  StatusForbidden: 403,
  StatusNotFound: 404,
  StatusMethodNotAllowed: 405,
  StatusConflict: 409,
  Zero: 0,
  One: 1,
  DirectorModel: 'openai/gpt-4.1-mini',
  ComposerModel: 'openai/gpt-4.1-mini',
  Location: 'Bellford Road',
  TimeLabel: 'Morning',
  DirectorDirective: 'Describe the approach.',
  NarratorLine: 'Bellford gates rise out of the morning fog.',
  ScribeEmptyReply: '=== FACTS\n(none)',
  UserTurnText: 'Frost steps toward the town gate.',
  TurnsSegment: 'turns',
  StreamType: 'stream',
  DoneEvent: 'done',
  FinishStop: 'stop',
  TestTimeoutMs: 10000,
});

describe(TASK_D2_HTTP_CONCEAL_SUITE.SuiteName, () => {
  it(TASK_D2_HTTP_CONCEAL_SUITE.TestConcealAndCards, { timeout: TASK_D2_HTTP_CONCEAL_SUITE.TestTimeoutMs }, async (testContext) => {
    const suite = TASK_D2_HTTP_CONCEAL_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const scribeStarted = createGate();
    const releaseScribe = createGate();
    const { client } = createScriptedOpenRouterClient([
      {
        text: buildTaggedDirectorReply({
          location: suite.Location,
          day: suite.One,
          timeLabel: suite.TimeLabel,
          sceneType: SceneType.Public,
          pacing: Director.Settings.Pacing.NarratorOnly,
          narratorDirective: suite.DirectorDirective,
        }),
      },
      { type: suite.StreamType, text: buildNarratorTaggedText(suite.NarratorLine) },
      async () => {
        scribeStarted.open();
        await releaseScribe.promise;
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: suite.ScribeEmptyReply }, finish_reason: suite.FinishStop }],
            usage: { prompt_tokens: suite.One, completion_tokens: suite.One, cost: suite.Zero },
          }),
          { status: suite.StatusOk, headers: { [suite.ContentTypeHeader]: suite.JsonMime } },
        );
      },
    ], { store });
    store.updateSettings({
      models: {
        director: suite.DirectorModel,
        composer: suite.ComposerModel,
        main: suite.ComposerModel,
        recurring: suite.ComposerModel,
        scribe: suite.ComposerModel,
      },
      scribeInterval: suite.One,
      pedantEnabled: false,
    });
    const fake = createFakeModelCatalog({ modelIds: [suite.DirectorModel] });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      releaseScribe.open();
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });
    const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };
      const campaign = store.createCampaign({
        title: suite.CampaignTitle,
        campaignType: CampaignType.Ensemble,
        scribeInterval: suite.One,
      });

      const createPlayerRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            slug: suite.PlayerSlug,
            name: suite.PlayerName,
            isPlayer: true,
            card: { hair: suite.PlayerHair },
          }),
        },
      );
      assert.equal(createPlayerRes.status, suite.StatusCreated);
      const player = await createPlayerRes.json();

      const createTarynRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            slug: suite.TarynSlug,
            name: suite.TarynName,
            card: { hair: suite.TarynHair },
          }),
        },
      );
      assert.equal(createTarynRes.status, suite.StatusCreated);
      const taryn = await createTarynRes.json();

      const createLysandraRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            slug: suite.LysandraSlug,
            name: suite.LysandraName,
            card: {
              hiddenFeatures: suite.HiddenFeaturesText,
              hiddenFeaturesKnownBy: [taryn.id],
            },
          }),
        },
      );
      assert.equal(createLysandraRes.status, suite.StatusCreated);
      const lysandra = await createLysandraRes.json();
      assert.equal(lysandra.card.hiddenFeatures, suite.HiddenFeaturesText);
      assert.deepEqual(lysandra.card.hiddenFeaturesKnownBy, [taryn.id]);

      const patchLysandraRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}/${lysandra.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({
            card: {
              hiddenFeatures: suite.UpdatedHiddenFeaturesText,
              hiddenFeaturesKnownBy: [taryn.id],
            },
          }),
        },
      );
      assert.equal(patchLysandraRes.status, suite.StatusOk);
      const patchedLysandra = await patchLysandraRes.json();
      assert.equal(patchedLysandra.card.hiddenFeatures, suite.UpdatedHiddenFeaturesText);
      assert.deepEqual(patchedLysandra.card.hiddenFeaturesKnownBy, [taryn.id]);

      const createNewcomerRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ slug: suite.NewcomerSlug, name: suite.NewcomerName }),
        },
      );
      assert.equal(createNewcomerRes.status, suite.StatusCreated);

      const scribeService = new ScribeService({ store });
      const syncLoaded = scribeService.loadState(campaign.id);
      const refreshedLysandra = store.getCharacter(campaign.id, lysandra.id);
      const refreshedPlayer = store.getCharacter(campaign.id, player.id);
      const refreshedTaryn = store.getCharacter(campaign.id, taryn.id);
      const addedRule = ScribeLogCore.rule(syncLoaded.log, syncLoaded.state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: refreshedLysandra.scribeSubjectId,
        category: suite.FactCategory,
        target: null,
        text: suite.FactText,
        hidden: false,
        cite: null,
        position: suite.Zero,
      });
      const publicFactId = addedRule.operations[suite.Zero].fact;
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(syncLoaded.log),
        lastTurnSeq: suite.Zero,
        dirty: false,
      });

      const concealUrl = `${started.url}${suite.CampaignsPath}/${campaign.id}${suite.BookConcealPath}`;

      const getNotAllowed = await fetch(concealUrl, { method: suite.MethodGet });
      assert.equal(getNotAllowed.status, suite.StatusMethodNotAllowed);

      const noCsrfRes = await fetch(concealUrl, {
        method: suite.MethodPost,
        headers: { [suite.OriginHeader]: started.url, [suite.ContentTypeHeader]: suite.JsonMime },
        body: JSON.stringify({ factId: publicFactId, knowerSubjectIds: [refreshedTaryn.scribeSubjectId] }),
      });
      assert.equal(noCsrfRes.status, suite.StatusForbidden);

      const unknownCampaignRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${suite.UnknownCampaignId}${suite.BookConcealPath}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ factId: publicFactId, knowerSubjectIds: [refreshedTaryn.scribeSubjectId] }),
        },
      );
      assert.equal(unknownCampaignRes.status, suite.StatusNotFound);

      for (const badBody of [
        { factId: suite.EmptyText, knowerSubjectIds: [refreshedTaryn.scribeSubjectId] },
        { factId: suite.UnknownFactId, knowerSubjectIds: [refreshedTaryn.scribeSubjectId] },
        { factId: publicFactId, knowerSubjectIds: [] },
        { factId: publicFactId, knowerSubjectIds: [suite.WhitespaceText] },
        { factId: publicFactId, knowerSubjectIds: [suite.UnknownSubjectId] },
      ]) {
        const badRes = await fetch(concealUrl, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify(badBody),
        });
        assert.equal(badRes.status, suite.StatusBadRequest);
      }

      const concealRes = await fetch(concealUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          factId: publicFactId,
          knowerSubjectIds: [refreshedPlayer.scribeSubjectId, refreshedTaryn.scribeSubjectId],
        }),
      });
      assert.equal(concealRes.status, suite.StatusOk);
      const concealBody = await concealRes.json();
      assert.equal(concealBody.ok, true);
      assert.equal(concealBody.book.factId, publicFactId);
      assert.deepEqual(concealBody.book.knowers, [
        refreshedLysandra.scribeSubjectId,
        refreshedPlayer.scribeSubjectId,
        refreshedTaryn.scribeSubjectId,
      ]);

      const memoryRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}${suite.MemoryFactsQuery}`,
      );
      assert.equal(memoryRes.status, suite.StatusOk);
      const memoryBody = await memoryRes.json();
      const reloadedFact = memoryBody.items.find((entry) => entry.id === publicFactId);
      assert.notEqual(reloadedFact, undefined);
      assert.equal(reloadedFact.hidden, true);
      assert.deepEqual(reloadedFact.knownBy, [
        refreshedLysandra.scribeSubjectId,
        refreshedPlayer.scribeSubjectId,
        refreshedTaryn.scribeSubjectId,
      ]);

      store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          location: suite.Location,
          presentIds: [player.id, lysandra.id],
        },
      });
      const turnRes = await fetch(
        `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.TurnsSegment}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ text: suite.UserTurnText, mode: TurnMode.Normal }),
        },
      );
      const turnEvents = await readAllSseEvents(turnRes);
      assert.equal(turnEvents.find((eventItem) => eventItem.event === suite.DoneEvent).data.bookkeepingPending, true);
      await scribeStarted.promise;

      const busyConcealRes = await fetch(concealUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          factId: publicFactId,
          knowerSubjectIds: [refreshedTaryn.scribeSubjectId],
        }),
      });
      assert.equal(busyConcealRes.status, suite.StatusConflict);
      releaseScribe.open();
  });
});

const RP34_HTTP_TASK2_SUITE = Object.freeze({
  Zero: 0,
  One: 1,
  StatusOk: 200,
  StatusCreated: 201,
  MethodPost: 'POST',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  CampaignsPath: '/api/campaigns',
  CharactersSegment: 'characters',
  MemoryFactsQuery: '/memory?section=facts',
  MemoryQueryCathedral: '/memory?section=facts&query=cathedral',
  MemoryQueryScene: '/memory?section=facts&query=scene',
  CampaignTitle: 'RP34 Book Scope API',
  PlayerSlug: 'frost',
  PlayerName: 'Frost',
  TarynSlug: 'taryn',
  TarynName: 'Taryn',
  CathedralDomain: 'cathedral',
  LawDomain: 'law',
  CategoryFeature: 'feature',
  CategoryRule: 'rule',
  CategoryBackground: 'background',
  PublicText: 'stone archways span the river bridge',
  DomainText: 'inquisitors answer only to the Arch-Abbot',
  SceneText: 'quiet pact sworn behind the bolted door',
  HiddenText: 'secret cipher hidden under the ring',
  DirectorModel: 'test/director-model',
  ComposerModel: 'test/composer-model',
});

describe('RP #34 Task 2: GET /api/campaigns/:id/memory scope, domains & query search', () => {
  it('returns scope and domains for all 4 fact scopes and matches domains and scope in ?query=', async (testContext) => {
    const suite = RP34_HTTP_TASK2_SUITE;
    const env = createTempEnvironment();
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.DirectorModel,
        composer: suite.ComposerModel,
        main: suite.ComposerModel,
        recurring: suite.ComposerModel,
        scribe: suite.ComposerModel,
      },
      pedantEnabled: false,
    });
    const fake = createFakeModelCatalog({ modelIds: [suite.DirectorModel, suite.ComposerModel] });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };
    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
    });

    const createPlayerRes = await fetch(
      `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}`,
      {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ slug: suite.PlayerSlug, name: suite.PlayerName, isPlayer: true }),
      },
    );
    assert.equal(createPlayerRes.status, suite.StatusCreated);
    const player = await createPlayerRes.json();

    const createTarynRes = await fetch(
      `${started.url}${suite.CampaignsPath}/${campaign.id}/${suite.CharactersSegment}`,
      {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          slug: suite.TarynSlug,
          name: suite.TarynName,
          knowledgeDomains: [suite.CathedralDomain],
        }),
      },
    );
    assert.equal(createTarynRes.status, suite.StatusCreated);

    const scribeService = new ScribeService({ store });
    scribeService.ensureCharacterSubjects(campaign.id, [player.id]);
    const loaded = scribeService.loadState(campaign.id);
    const refreshedPlayer = store.getCharacter(campaign.id, player.id);

    const scopes = ScribeAnswer.Scope;
    const rulings = [
      {
        category: suite.CategoryFeature,
        text: suite.PublicText,
        hidden: false,
        scope: scopes.Public,
      },
      {
        category: suite.CategoryRule,
        text: suite.DomainText,
        hidden: false,
        scope: scopes.Domain,
        domains: [suite.CathedralDomain, suite.LawDomain],
      },
      {
        category: suite.CategoryBackground,
        text: suite.SceneText,
        hidden: false,
        scope: scopes.Scene,
      },
      {
        category: suite.CategoryBackground,
        text: suite.HiddenText,
        hidden: true,
        scope: scopes.Hidden,
      },
    ];
    let currentState = loaded.state;
    for (const ruling of rulings) {
      ScribeLogCore.rule(loaded.log, currentState, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: refreshedPlayer.scribeSubjectId,
        category: ruling.category,
        target: null,
        text: ruling.text,
        hidden: ruling.hidden,
        scope: ruling.scope,
        ...(ruling.domains ? { domains: ruling.domains } : {}),
        cite: null,
        position: suite.Zero,
      });
      currentState = ScribeReplay.run(loaded.log, []);
    }
    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(loaded.log),
      lastTurnSeq: suite.Zero,
      dirty: false,
    });

    const allFactsRes = await fetch(`${started.url}${suite.CampaignsPath}/${campaign.id}${suite.MemoryFactsQuery}`);
    assert.equal(allFactsRes.status, suite.StatusOk);
    const allFactsBody = await allFactsRes.json();

    const publicFact = allFactsBody.items.find((item) => item.text === suite.PublicText);
    const domainFact = allFactsBody.items.find((item) => item.text === suite.DomainText);
    const sceneFact = allFactsBody.items.find((item) => item.text === suite.SceneText);
    const hiddenFact = allFactsBody.items.find((item) => item.text === suite.HiddenText);

    assert.equal(publicFact.scope, scopes.Public);
    assert.deepEqual(publicFact.domains, []);
    assert.equal(domainFact.scope, scopes.Domain);
    assert.deepEqual(domainFact.domains, [suite.CathedralDomain, suite.LawDomain]);
    assert.equal(sceneFact.scope, scopes.Scene);
    assert.deepEqual(sceneFact.domains, []);
    assert.equal(hiddenFact.scope, scopes.Hidden);
    assert.deepEqual(hiddenFact.domains, []);

    const domainQueryRes = await fetch(`${started.url}${suite.CampaignsPath}/${campaign.id}${suite.MemoryQueryCathedral}`);
    assert.equal(domainQueryRes.status, suite.StatusOk);
    const domainQueryBody = await domainQueryRes.json();
    assert.equal(domainQueryBody.items.length, suite.One);
    assert.equal(domainQueryBody.items[suite.Zero].text, suite.DomainText);

    const sceneQueryRes = await fetch(`${started.url}${suite.CampaignsPath}/${campaign.id}${suite.MemoryQueryScene}`);
    assert.equal(sceneQueryRes.status, suite.StatusOk);
    const sceneQueryBody = await sceneQueryRes.json();
    assert.equal(sceneQueryBody.items.some((item) => item.text === suite.SceneText), true);
  });
});

const RP36_TASK4_HTTP_SUITE = Object.freeze({
  SuiteName: 'RP #36 Task 4 HTTP: Items, Relationships, Pacts CRUD, Migration Preview/Apply/Dismiss, and Security Guards',
  ApiKey: 'sk-rp36-task4-http-key',
  DirectorModel: 'test/director-rp36',
  ComposerModel: 'test/composer-rp36',
  ScribeModel: 'test/scribe-rp36',
  BookPassModel: 'test/bookpass-rp36',
  OriginHeader: 'Origin',
  CsrfHeader: 'X-Worlds-CSRF',
  ContentTypeHeader: 'Content-Type',
  JsonMime: 'application/json',
  BadCsrfToken: 'invalid-csrf-token',
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPut: 'PUT',
  MethodPatch: 'PATCH',
  MethodDelete: 'DELETE',
  StatusOk: 200,
  StatusCreated: 201,
  StatusBadRequest: 400,
  StatusForbidden: 403,
  StatusNotFound: 404,
  StatusMethodNotAllowed: 405,
  StatusConflict: 409,
  StatusTooManyRequests: 429,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  CampaignsPath: '/api/campaigns',
  ItemsSuffix: '/items',
  RelationshipsSuffix: '/relationships',
  PactsSuffix: '/pacts',
  MemorySuffix: '/memory',
  MigratePreviewSuffix: '/world-state/migrate/preview',
  MigrateApplySuffix: '/world-state/migrate/apply',
  MigrateDismissSuffix: '/world-state/migrate/dismiss',
  Slash: '/',
  MissingCampaignId: 'missing-world-state-campaign',
  MissingRecordId: 'missing-world-state-record',
  CampaignTitle: 'RP36 Structured Ledger Campaign',
  SecondCampaignTitle: 'RP36 Second Ensemble Campaign',
  SoloCampaignTitle: 'RP36 Solo Campaign',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra',
  FrostSlug: 'frost',
  FrostName: 'Frost',
  MorwenSlug: 'morwen',
  MorwenName: 'Morwen',
  ItemNameCoins: 'Silver coins',
  ItemNameLantern: 'Brass storm lantern',
  ItemNameKey: 'Iron cellar key',
  ItemDescCoins: 'Replicated silver coins from the attic wash-stand',
  ItemQty300: '300 coins',
  ItemQty50: '50 coins',
  ItemQty100: '100 coins',
  ItemQty150: '150 coins',
  ItemQtyZero: '0',
  ItemHolderAttic: 'place:Attic wash-stand',
  ItemHolderFrostVoid: 'storage:Frost:void',
  ItemNotesPouch: 'Tucked into her belt pouch',
  ItemNotesVoid: 'Stashed inside the void pocket',
  ItemUpdatedDesc: 'Polished brass lantern with blue glass',
  ItemMovedHolder: 'place:Hallway peg',
  ItemStatusActive: 'active',
  ItemStatusHistory: 'history',
  ItemStatusConsumed: 'consumed',
  ItemStatusLost: 'lost',
  ItemEndReasonLost: 'Dropped during the chase',
  VisibilityHidden: 'hidden',
  VisibilityPublic: 'public',
  StanceInitial: 'Wary allies bound by necessity.',
  StanceUpdated: 'Guarded partners who share one ledger.',
  PactSummaryInitial: 'Split every replicated coin three ways.',
  PactSummaryUpdated: 'Split every replicated coin fairly after expenses.',
  PactStatusActive: 'active',
  PactStatusHistory: 'history',
  PactStatusFulfilled: 'fulfilled',
  PactEndReasonFulfilled: 'Coins counted and divided at dawn.',
  CategoryBelonging: 'belonging',
  CategoryRelation: 'relation',
  LegacyBelongingText: 'carries a chipped glass vial in her coat pocket',
  LegacyRelationText: 'owes Frost one unanswered favor from the dockside ward',
  MigratedItemName: 'Chipped glass vial',
  MigratedItemQty: '1 vial',
  MigratedRelStance: 'Indebted yet cautious toward Frost.',
  MigratedPactSummary: 'Owes Frost one unanswered favor from the dockside ward.',
  MigrationWarning: 'Verified legacy belonging and relation entries.',
  QueryStatusActivePage1: '?status=active&page=1&pageSize=1',
  QueryStatusActivePage2: '?status=active&page=2&pageSize=1',
  QueryStatusHistory: '?status=history',
  QueryHolderLysandra: '?holder=Lysandra',
  QuerySearchKey: '?q=cellar',
  QueryInvalidStatus: '?status=bogus',
  QueryUnknownParam: '?bogusFilter=1',
  QueryConflictingHolder: '?holder=Lysandra&holderKind=character',
  QueryInvalidPage: '?page=0',
  QueryInvalidPageSize: '?pageSize=999',
  QueryPactHistory: '?pactStatus=history',
  QueryPactActivePage1: '?pactStatus=active&page=1&pageSize=1',
  QueryInvalidPactStatus: '?pactStatus=invalid',
  QueryUnknownRelParam: '?unknownRelParam=1',
  LlmLimitOne: 1,
  ApiLimitHigh: 200,
  WindowMs: 60000,
  LoopbackHost: '127.0.0.1',
  HttpPrefix: 'http://127.0.0.1:',
  HolderKindPlace: 'place',
  HolderKindCharacter: 'character',
  HolderKindStorage: 'storage',
  EmptyText: '',
  QueryRelPage2Size1: '?page=2&pageSize=1',
  QueryRelPage2PactPage2Size1: '?page=2&pactPage=2&pageSize=1',
  StanceSecondPair: 'Respectful distance with mutual caution.',
  ActionMigrate: 'migrate',
  PairKeyOne: 'PAIR1',
});

describe(RP36_TASK4_HTTP_SUITE.SuiteName, () => {
  it('supports full Items/Relationships/Pacts CRUD, split, pagination, strict 400/404/403/409, cross-campaign isolation, and Solo rejection', async (testContext) => {
    const suite = RP36_TASK4_HTTP_SUITE;
    const env = createTempEnvironment();
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.DirectorModel,
        composer: suite.ComposerModel,
        main: suite.ComposerModel,
        recurring: suite.ComposerModel,
        scribe: suite.ScribeModel,
        bookPass: suite.BookPassModel,
      },
      pedantEnabled: false,
    });
    const fake = createFakeModelCatalog({
      modelIds: [suite.DirectorModel, suite.ComposerModel, suite.ScribeModel, suite.BookPassModel],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      publicDir: env.publicDir,
      modelCatalog: fake.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };
    const badCsrfHeaders = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: suite.BadCsrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };

    const campaign = store.createCampaign({ title: suite.CampaignTitle, campaignType: CampaignType.Ensemble });
    const otherCampaign = store.createCampaign({ title: suite.SecondCampaignTitle, campaignType: CampaignType.Ensemble });
    const soloCampaign = store.createCampaign({ title: suite.SoloCampaignTitle, campaignType: CampaignType.Solo });
    const lysandra = store.createCharacter(campaign.id, {
      slug: suite.LysandraSlug,
      name: suite.LysandraName,
      isPlayer: true,
    });
    const frost = store.createCharacter(campaign.id, { slug: suite.FrostSlug, name: suite.FrostName });
    store.createCharacter(campaign.id, { slug: suite.MorwenSlug, name: suite.MorwenName });

    const itemsUrl = `${started.url}${suite.CampaignsPath}/${campaign.id}${suite.ItemsSuffix}`;
    const relsUrl = `${started.url}${suite.CampaignsPath}/${campaign.id}${suite.RelationshipsSuffix}`;
    const pactsUrl = `${started.url}${suite.CampaignsPath}/${campaign.id}${suite.PactsSuffix}`;

    const soloItemsRes = await fetch(`${started.url}${suite.CampaignsPath}/${soloCampaign.id}${suite.ItemsSuffix}`);
    assert.equal(soloItemsRes.status, suite.StatusBadRequest);
    const soloRelsRes = await fetch(`${started.url}${suite.CampaignsPath}/${soloCampaign.id}${suite.RelationshipsSuffix}`);
    assert.equal(soloRelsRes.status, suite.StatusBadRequest);
    const soloMigrateRes = await fetch(
      `${started.url}${suite.CampaignsPath}/${soloCampaign.id}${suite.MigrateDismissSuffix}`,
      { method: suite.MethodPost, headers, body: JSON.stringify({}) },
    );
    assert.equal(soloMigrateRes.status, suite.StatusBadRequest);

    const missingCampRes = await fetch(`${started.url}${suite.CampaignsPath}/${suite.MissingCampaignId}${suite.ItemsSuffix}`);
    assert.equal(missingCampRes.status, suite.StatusNotFound);

    const csrfFailItemRes = await fetch(itemsUrl, {
      method: suite.MethodPost,
      headers: badCsrfHeaders,
      body: JSON.stringify({ name: suite.ItemNameCoins, holder: suite.ItemHolderAttic }),
    });
    assert.equal(csrfFailItemRes.status, suite.StatusForbidden);

    const unknownKeyRes = await fetch(itemsUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ name: suite.ItemNameCoins, holder: suite.ItemHolderAttic, bogusKey: true }),
    });
    assert.equal(unknownKeyRes.status, suite.StatusBadRequest);

    for (const badQuery of [
      suite.QueryInvalidStatus,
      suite.QueryUnknownParam,
      suite.QueryConflictingHolder,
      suite.QueryInvalidPage,
      suite.QueryInvalidPageSize,
    ]) {
      const badListRes = await fetch(`${itemsUrl}${badQuery}`);
      assert.equal(badListRes.status, suite.StatusBadRequest);
    }

    const createCoinsRes = await fetch(itemsUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({
        name: suite.ItemNameCoins,
        description: suite.ItemDescCoins,
        quantityText: suite.ItemQty300,
        holder: suite.ItemHolderAttic,
        visibility: suite.VisibilityHidden,
        knowers: [suite.LysandraName, suite.FrostName],
        pinned: true,
      }),
    });
    assert.equal(createCoinsRes.status, suite.StatusCreated);
    const coinsBody = await createCoinsRes.json();
    assert.equal(coinsBody.item.name, suite.ItemNameCoins);
    assert.equal(coinsBody.item.holderKind, suite.HolderKindPlace);
    assert.equal(coinsBody.item.visibility, suite.VisibilityHidden);
    assert.equal(coinsBody.item.pinned, true);
    assert.equal(coinsBody.item.knowers.length, suite.Two);

    const createLanternRes = await fetch(itemsUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ name: suite.ItemNameLantern, holder: suite.LysandraName }),
    });
    assert.equal(createLanternRes.status, suite.StatusCreated);
    const lanternBody = await createLanternRes.json();
    assert.equal(lanternBody.item.holderKind, suite.HolderKindCharacter);
    assert.equal(lanternBody.item.holderRef, lysandra.id);

    const createKeyRes = await fetch(itemsUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ name: suite.ItemNameKey, holder: suite.FrostName }),
    });
    assert.equal(createKeyRes.status, suite.StatusCreated);
    const keyBody = await createKeyRes.json();

    const conflictSplitRes = await fetch(`${itemsUrl}${suite.Slash}${coinsBody.item.id}`, {
      method: suite.MethodPatch,
      headers,
      body: JSON.stringify({
        status: suite.ItemStatusLost,
        split: {
          remainingQuantityText: suite.ItemQtyZero,
          branches: [{ holder: suite.LysandraName, quantityText: suite.ItemQty50 }],
        },
      }),
    });
    assert.equal(conflictSplitRes.status, suite.StatusBadRequest);

    const splitRes = await fetch(`${itemsUrl}${suite.Slash}${coinsBody.item.id}`, {
      method: suite.MethodPatch,
      headers,
      body: JSON.stringify({
        split: {
          remainingQuantityText: suite.ItemQtyZero,
          branches: [
            { holder: suite.LysandraName, quantityText: suite.ItemQty50, notes: suite.ItemNotesPouch },
            { holder: suite.MorwenName, quantityText: suite.ItemQty100 },
            { holder: suite.ItemHolderFrostVoid, quantityText: suite.ItemQty150, notes: suite.ItemNotesVoid },
          ],
        },
      }),
    });
    assert.equal(splitRes.status, suite.StatusOk);
    const splitBody = await splitRes.json();
    assert.equal(splitBody.item.status, suite.ItemStatusConsumed);
    assert.equal(splitBody.createdItems.length, suite.Three);
    assert.equal(splitBody.createdItems[suite.Two].holderKind, suite.HolderKindStorage);

    const patchLanternRes = await fetch(`${itemsUrl}${suite.Slash}${lanternBody.item.id}`, {
      method: suite.MethodPatch,
      headers,
      body: JSON.stringify({
        description: suite.ItemUpdatedDesc,
        holder: suite.ItemMovedHolder,
        status: suite.ItemStatusLost,
        endReason: suite.ItemEndReasonLost,
      }),
    });
    assert.equal(patchLanternRes.status, suite.StatusOk);
    const patchedLantern = await patchLanternRes.json();
    assert.equal(patchedLantern.item.description, suite.ItemUpdatedDesc);
    assert.equal(patchedLantern.item.holderKind, suite.HolderKindPlace);
    assert.equal(patchedLantern.item.status, suite.ItemStatusLost);

    const crossCampPatch = await fetch(
      `${started.url}${suite.CampaignsPath}/${otherCampaign.id}${suite.ItemsSuffix}${suite.Slash}${keyBody.item.id}`,
      { method: suite.MethodPatch, headers, body: JSON.stringify({ pinned: true }) },
    );
    assert.equal(crossCampPatch.status, suite.StatusNotFound);

    const missingItemPatch = await fetch(`${itemsUrl}${suite.Slash}${suite.MissingRecordId}`, {
      method: suite.MethodPatch,
      headers,
      body: JSON.stringify({ pinned: true }),
    });
    assert.equal(missingItemPatch.status, suite.StatusNotFound);

    const page1Res = await fetch(`${itemsUrl}${suite.QueryStatusActivePage1}`);
    assert.equal(page1Res.status, suite.StatusOk);
    const page1Body = await page1Res.json();
    assert.equal(page1Body.items.length, suite.One);
    assert.equal(page1Body.total, suite.Four);
    assert.equal(page1Body.page, suite.One);
    assert.equal(page1Body.pageSize, suite.One);

    const page2Res = await fetch(`${itemsUrl}${suite.QueryStatusActivePage2}`);
    const page2Body = await page2Res.json();
    assert.equal(page2Body.items.length, suite.One);
    assert.notEqual(page2Body.items[suite.Zero].id, page1Body.items[suite.Zero].id);

    const historyRes = await fetch(`${itemsUrl}${suite.QueryStatusHistory}`);
    const historyBody = await historyRes.json();
    assert.equal(historyBody.total, suite.Two);

    const holderRes = await fetch(`${itemsUrl}${suite.QueryHolderLysandra}`);
    const holderBody = await holderRes.json();
    assert.equal(holderBody.total, suite.One);
    assert.equal(holderBody.items[suite.Zero].quantityText, suite.ItemQty50);

    const searchRes = await fetch(`${itemsUrl}${suite.QuerySearchKey}`);
    const searchBody = await searchRes.json();
    assert.equal(searchBody.total, suite.One);
    assert.equal(searchBody.items[suite.Zero].id, keyBody.item.id);

    const deleteKeyRes = await fetch(`${itemsUrl}${suite.Slash}${keyBody.item.id}`, {
      method: suite.MethodDelete,
      headers,
    });
    assert.equal(deleteKeyRes.status, suite.StatusOk);
    assert.deepEqual(await deleteKeyRes.json(), { deleted: true });

    const deleteMissingItem = await fetch(`${itemsUrl}${suite.Slash}${keyBody.item.id}`, {
      method: suite.MethodDelete,
      headers,
    });
    assert.equal(deleteMissingItem.status, suite.StatusNotFound);

    for (const badRelQuery of [suite.QueryInvalidPactStatus, suite.QueryUnknownRelParam]) {
      const badRelRes = await fetch(`${relsUrl}${badRelQuery}`);
      assert.equal(badRelRes.status, suite.StatusBadRequest);
    }

    const putRelRes = await fetch(relsUrl, {
      method: suite.MethodPut,
      headers,
      body: JSON.stringify({
        from: suite.LysandraName,
        to: suite.FrostName,
        bond: suite.StanceInitial,
        visibility: suite.VisibilityHidden,
        knowers: [suite.MorwenName],
      }),
    });
    assert.equal(putRelRes.status, suite.StatusOk);
    const relBody1 = await putRelRes.json();
    assert.equal(relBody1.relationship.fromRef, lysandra.id);
    assert.equal(relBody1.relationship.toRef, frost.id);
    assert.equal(relBody1.relationship.bond, suite.StanceInitial);

    const upsertRelRes = await fetch(relsUrl, {
      method: suite.MethodPut,
      headers,
      body: JSON.stringify({
        from: suite.LysandraName,
        to: suite.FrostName,
        bond: suite.StanceUpdated,
        pinned: true,
      }),
    });
    assert.equal(upsertRelRes.status, suite.StatusOk);
    const relBody2 = await upsertRelRes.json();
    assert.equal(relBody2.relationship.id, relBody1.relationship.id);
    assert.equal(relBody2.relationship.bond, suite.StanceUpdated);
    assert.equal(relBody2.relationship.pinned, true);

    const createPactRes = await fetch(pactsUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({
        from: suite.LysandraName,
        to: suite.FrostName,
        summary: suite.PactSummaryInitial,
        visibility: suite.VisibilityHidden,
        knowers: [suite.MorwenName],
      }),
    });
    assert.equal(createPactRes.status, suite.StatusCreated);
    const pactBody = await createPactRes.json();
    assert.equal(pactBody.pact.summary, suite.PactSummaryInitial);

    const patchPactRes = await fetch(`${pactsUrl}${suite.Slash}${pactBody.pact.id}`, {
      method: suite.MethodPatch,
      headers,
      body: JSON.stringify({
        summary: suite.PactSummaryUpdated,
        status: suite.PactStatusFulfilled,
        endReason: suite.PactEndReasonFulfilled,
        pinned: true,
      }),
    });
    assert.equal(patchPactRes.status, suite.StatusOk);
    const patchedPact = await patchPactRes.json();
    assert.equal(patchedPact.pact.status, suite.PactStatusFulfilled);
    assert.equal(patchedPact.pact.endReason, suite.PactEndReasonFulfilled);

    const listRelsActive = await fetch(`${relsUrl}${suite.QueryPactActivePage1}`);
    assert.equal(listRelsActive.status, suite.StatusOk);
    const listRelsActiveBody = await listRelsActive.json();
    assert.equal(listRelsActiveBody.relationshipsTotal, suite.One);
    assert.equal(listRelsActiveBody.pactsTotal, suite.Zero);

    const listRelsHistory = await fetch(`${relsUrl}${suite.QueryPactHistory}`);
    const listRelsHistoryBody = await listRelsHistory.json();
    assert.equal(listRelsHistoryBody.pactsTotal, suite.One);

    const deletePactRes = await fetch(`${pactsUrl}${suite.Slash}${pactBody.pact.id}`, {
      method: suite.MethodDelete,
      headers,
    });
    assert.equal(deletePactRes.status, suite.StatusOk);
    const deleteMissingPact = await fetch(`${pactsUrl}${suite.Slash}${pactBody.pact.id}`, {
      method: suite.MethodDelete,
      headers,
    });
    assert.equal(deleteMissingPact.status, suite.StatusNotFound);

    const deleteRelRes = await fetch(`${relsUrl}${suite.Slash}${relBody1.relationship.id}`, {
      method: suite.MethodDelete,
      headers,
    });
    assert.equal(deleteRelRes.status, suite.StatusOk);
    const deleteMissingRel = await fetch(`${relsUrl}${suite.Slash}${relBody1.relationship.id}`, {
      method: suite.MethodDelete,
      headers,
    });
    assert.equal(deleteMissingRel.status, suite.StatusNotFound);
  });

  it('enriches GET /memory, rate-limits migrate/preview under Llm bucket, rejects busy campaigns with 409, and runs preview/apply/dismiss', async (testContext) => {
    const suite = RP36_TASK4_HTTP_SUITE;
    const env = createTempEnvironment();
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.DirectorModel,
        composer: suite.ComposerModel,
        main: suite.ComposerModel,
        recurring: suite.ComposerModel,
        scribe: suite.ScribeModel,
        bookPass: suite.BookPassModel,
      },
      pedantEnabled: false,
    });

    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.DirectorModel, suite.ComposerModel, suite.ScribeModel, suite.BookPassModel],
    });
    const llmReplies = [];
    let llmReplyIndex = suite.Zero;
    const fakeClient = {
      /**
       * @returns {Promise<{text: string, usage: object, truncated: boolean}>}
       */
      async complete() {
        const text = llmReplies[llmReplyIndex] ?? suite.EmptyText;
        llmReplyIndex += suite.One;
        return {
          text,
          usage: { promptTokens: suite.One, completionTokens: suite.One },
          truncated: false,
        };
      },
      /**
       * @returns {Promise<object>}
       */
      async stream() {
        return { text: suite.EmptyText, usage: null, truncated: false };
      },
      /**
       * @returns {Promise<null>}
       */
      async generateImage() {
        return null;
      },
    };
    const rateLimiter = new RateLimiter({
      apiLimit: suite.ApiLimitHigh,
      llmLimit: suite.LlmLimitOne,
      windowMs: suite.WindowMs,
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client: fakeClient,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
      rateLimiter,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };

    const campaign = store.createCampaign({ title: suite.CampaignTitle, campaignType: CampaignType.Ensemble });
    const dismissCampaign = store.createCampaign({ title: suite.SecondCampaignTitle, campaignType: CampaignType.Ensemble });
    store.setCampaignWorldStateMigratedAt(campaign.id, null);
    store.setCampaignWorldStateMigratedAt(dismissCampaign.id, null);

    const lysandra = store.createCharacter(campaign.id, {
      slug: suite.LysandraSlug,
      name: suite.LysandraName,
      isPlayer: true,
    });
    const frost = store.createCharacter(campaign.id, { slug: suite.FrostSlug, name: suite.FrostName });

    const scribeService = new ScribeService({ store });
    scribeService.ensureCharacterSubjects(campaign.id, [lysandra.id, frost.id]);
    const loaded = scribeService.loadState(campaign.id);
    const refreshedLysandra = store.getCharacter(campaign.id, lysandra.id);
    const refreshedFrost = store.getCharacter(campaign.id, frost.id);

    let currentState = loaded.state;
    ScribeLogCore.rule(loaded.log, currentState, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: refreshedLysandra.scribeSubjectId,
      category: suite.CategoryBelonging,
      target: null,
      text: suite.LegacyBelongingText,
      hidden: false,
      cite: null,
      position: suite.Zero,
    });
    currentState = ScribeReplay.run(loaded.log, []);
    const belongingFactId = currentState.facts.find((fact) => fact.category === suite.CategoryBelonging).id;

    ScribeLogCore.rule(loaded.log, currentState, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: refreshedLysandra.scribeSubjectId,
      category: suite.CategoryRelation,
      target: refreshedFrost.scribeSubjectId,
      text: suite.LegacyRelationText,
      hidden: false,
      cite: null,
      position: suite.Zero,
    });
    currentState = ScribeReplay.run(loaded.log, []);
    const relationFactId = currentState.facts.find((fact) => fact.category === suite.CategoryRelation).id;

    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(loaded.log),
      lastTurnSeq: suite.Zero,
      dirty: false,
    });

    const memoryBeforeRes = await fetch(`${started.url}${suite.CampaignsPath}/${campaign.id}${suite.MemorySuffix}`);
    assert.equal(memoryBeforeRes.status, suite.StatusOk);
    const memoryBefore = await memoryBeforeRes.json();
    assert.equal(memoryBefore.worldStateMigratedAt, null);
    assert.equal(memoryBefore.legacyWorldStateCount, suite.Two);
    assert.deepEqual(memoryBefore.legacyWorldStateCounts, {
      belongingCount: suite.One,
      relationCount: suite.One,
      total: suite.Two,
    });

    llmReplies.push(
      JSON.stringify({
        decisions: [
          {
            factId: belongingFactId,
            action: suite.ActionMigrate,
            name: suite.MigratedItemName,
            description: suite.LegacyBelongingText,
            quantityText: suite.MigratedItemQty,
            holderKind: suite.HolderKindCharacter,
            holder: suite.LysandraName,
          },
        ],
        warnings: [suite.MigrationWarning],
      }),
      JSON.stringify({
        pairs: [
          {
            pairKey: suite.PairKeyOne,
            bond: suite.MigratedRelStance,
            bondSourceFactIds: [relationFactId],
            pacts: [
              {
                summary: suite.MigratedPactSummary,
                sourceFactIds: [relationFactId],
              },
            ],
            keepInScribe: [],
          },
        ],
        warnings: [],
      }),
    );

    const previewUrl = `${started.url}${suite.CampaignsPath}/${campaign.id}${suite.MigratePreviewSuffix}`;
    const previewGetRes = await fetch(previewUrl, { method: suite.MethodGet });
    assert.equal(previewGetRes.status, suite.StatusMethodNotAllowed);

    const previewRes = await fetch(previewUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({}),
    });
    assert.equal(previewRes.status, suite.StatusOk);
    const previewBody = await previewRes.json();
    assert.equal(previewBody.preview.items.length, suite.One);
    assert.equal(previewBody.preview.relationships.length, suite.One);
    assert.equal(previewBody.preview.pacts.length, suite.One);
    assert.deepEqual(previewBody.preview.retiredFactIds, [belongingFactId, relationFactId]);

    const secondPreviewRateLimited = await fetch(previewUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({}),
    });
    assert.equal(secondPreviewRateLimited.status, suite.StatusTooManyRequests);

    const applyUrl = `${started.url}${suite.CampaignsPath}/${campaign.id}${suite.MigrateApplySuffix}`;
    const badApplyRes = await fetch(applyUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({
        items: [],
        relationships: [],
        pacts: [],
        retiredFactIds: [],
        unexpectedKey: true,
      }),
    });
    assert.equal(badApplyRes.status, suite.StatusBadRequest);

    const applyRes = await fetch(applyUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({
        items: previewBody.preview.items,
        relationships: previewBody.preview.relationships,
        pacts: previewBody.preview.pacts,
        retiredFactIds: previewBody.preview.retiredFactIds,
      }),
    });
    assert.equal(applyRes.status, suite.StatusOk);
    const applyBody = await applyRes.json();
    assert.equal(applyBody.result.itemsCreated, suite.One);
    assert.equal(applyBody.result.relationshipsUpserted, suite.One);
    assert.equal(applyBody.result.pactsCreated, suite.One);
    assert.equal(applyBody.result.retiredFactCount, suite.Two);
    assert.notEqual(applyBody.campaign.worldStateMigratedAt, null);

    const memoryAfterRes = await fetch(`${started.url}${suite.CampaignsPath}/${campaign.id}${suite.MemorySuffix}`);
    const memoryAfter = await memoryAfterRes.json();
    assert.notEqual(memoryAfter.worldStateMigratedAt, null);
    assert.equal(memoryAfter.legacyWorldStateCount, suite.Zero);

    const dismissRes = await fetch(
      `${started.url}${suite.CampaignsPath}/${dismissCampaign.id}${suite.MigrateDismissSuffix}`,
      { method: suite.MethodPost, headers, body: JSON.stringify({}) },
    );
    assert.equal(dismissRes.status, suite.StatusOk);
    const dismissBody = await dismissRes.json();
    assert.equal(dismissBody.dismissed, true);
    assert.notEqual(dismissBody.campaign.worldStateMigratedAt, null);
  });

  it('rejects world-state writes with 409 when the campaign has an in-flight turn', async (testContext) => {
    const suite = RP36_TASK4_HTTP_SUITE;
    const env = createTempEnvironment();
    const store = new SqliteStore(env.config.dbPath);
    const fakeCatalog = createFakeModelCatalog({ modelIds: [suite.DirectorModel] });
    const campaign = store.createCampaign({ title: suite.CampaignTitle, campaignType: CampaignType.Ensemble });
    const scribeService = new ScribeService({ store });
    const busyTurnEngine = {
      /**
       * @returns {boolean}
       */
      isInFlight() {
        return true;
      },
      /**
       * @returns {Promise<void>}
       */
      async awaitBookkeeping() {},
    };
    const router = new Router({
      config: env.config,
      store,
      scribeService,
      pedantService: {},
      museService: {},
      brainRoundService: {
        /**
         * @returns {object}
         */
        plan() {
          return {};
        },
        /**
         * @returns {Promise<object>}
         */
        async run() {
          return {};
        },
        /**
         * @returns {object}
         */
        status() {
          return {};
        },
      },
      turnEngine: busyTurnEngine,
      publicDir: env.publicDir,
      csrfToken: suite.ApiKey,
      port: suite.Zero,
      modelCatalog: fakeCatalog.catalog,
      modelAvailability: {
        /**
         * @returns {Promise<{warnings: Array<string>, refusals: Array<string>}>}
         */
        async checkSlotChanges() {
          return { warnings: [], refusals: [] };
        },
        /**
         * @returns {Promise<{warnings: Array<string>, refusals: Array<string>}>}
         */
        async checkOverrideChange() {
          return { warnings: [], refusals: [] };
        },
        /**
         * @returns {null}
         */
        blockingMessage() {
          return null;
        },
      },
    });
    const httpServer = http.createServer((request, response) => {
      void router.handle(request, response);
    });
    await new Promise((resolve) => {
      httpServer.listen(suite.Zero, suite.LoopbackHost, resolve);
    });
    const boundPort = httpServer.address().port;
    router.setPort(boundPort);
    const baseUrl = `${suite.HttpPrefix}${boundPort}`;
    testContext.after(async () => {
      await new Promise((resolve) => {
        httpServer.close(resolve);
      });
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      [suite.OriginHeader]: baseUrl,
      [suite.CsrfHeader]: suite.ApiKey,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };

    const busyCreateItem = await fetch(`${baseUrl}${suite.CampaignsPath}/${campaign.id}${suite.ItemsSuffix}`, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ name: suite.ItemNameKey, holder: suite.ItemHolderAttic }),
    });
    assert.equal(busyCreateItem.status, suite.StatusConflict);

    const busyUpsertRel = await fetch(`${baseUrl}${suite.CampaignsPath}/${campaign.id}${suite.RelationshipsSuffix}`, {
      method: suite.MethodPut,
      headers,
      body: JSON.stringify({ from: suite.LysandraName, to: suite.FrostName, bond: suite.StanceInitial }),
    });
    assert.equal(busyUpsertRel.status, suite.StatusConflict);

    const busyDismiss = await fetch(
      `${baseUrl}${suite.CampaignsPath}/${campaign.id}${suite.MigrateDismissSuffix}`,
      { method: suite.MethodPost, headers, body: JSON.stringify({}) },
    );
    assert.equal(busyDismiss.status, suite.StatusConflict);
  });

  it('defaults pactPage to 1 when omitted on GET /relationships?page=2&pageSize=1', async (testContext) => {
    const suite = RP36_TASK4_HTTP_SUITE;
    const env = createTempEnvironment();
    const store = new SqliteStore(env.config.dbPath);
    const fakeCatalog = createFakeModelCatalog({ modelIds: [suite.DirectorModel] });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };
    const campaign = store.createCampaign({ title: suite.CampaignTitle, campaignType: CampaignType.Ensemble });
    store.createCharacter(campaign.id, { slug: suite.LysandraSlug, name: suite.LysandraName, isPlayer: true });
    store.createCharacter(campaign.id, { slug: suite.FrostSlug, name: suite.FrostName });
    store.createCharacter(campaign.id, { slug: suite.MorwenSlug, name: suite.MorwenName });

    const relsUrl = `${started.url}${suite.CampaignsPath}/${campaign.id}${suite.RelationshipsSuffix}`;
    const pactsUrl = `${started.url}${suite.CampaignsPath}/${campaign.id}${suite.PactsSuffix}`;

    const relOneRes = await fetch(relsUrl, {
      method: suite.MethodPut,
      headers,
      body: JSON.stringify({ from: suite.LysandraName, to: suite.FrostName, bond: suite.StanceInitial }),
    });
    assert.equal(relOneRes.status, suite.StatusOk);

    const relTwoRes = await fetch(relsUrl, {
      method: suite.MethodPut,
      headers,
      body: JSON.stringify({ from: suite.FrostName, to: suite.MorwenName, bond: suite.StanceSecondPair }),
    });
    assert.equal(relTwoRes.status, suite.StatusOk);
    const relTwoBody = await relTwoRes.json();

    const pactOneRes = await fetch(pactsUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ from: suite.LysandraName, to: suite.FrostName, summary: suite.PactSummaryInitial }),
    });
    assert.equal(pactOneRes.status, suite.StatusCreated);
    const pactOneBody = await pactOneRes.json();

    const page2Res = await fetch(`${relsUrl}${suite.QueryRelPage2Size1}`);
    assert.equal(page2Res.status, suite.StatusOk);
    const page2Body = await page2Res.json();
    assert.equal(page2Body.page, suite.Two);
    assert.equal(page2Body.pactPage, suite.One);
    assert.equal(page2Body.relationshipsTotal, suite.Two);
    assert.equal(page2Body.pactsTotal, suite.One);
    assert.equal(page2Body.relationships.length, suite.One);
    assert.equal(page2Body.relationships[suite.Zero].id, relTwoBody.relationship.id);
    assert.equal(page2Body.pacts.length, suite.One);
    assert.equal(page2Body.pacts[suite.Zero].id, pactOneBody.pact.id);

    const explicitPactPage2Res = await fetch(`${relsUrl}${suite.QueryRelPage2PactPage2Size1}`);
    assert.equal(explicitPactPage2Res.status, suite.StatusOk);
    const explicitPactPage2Body = await explicitPactPage2Res.json();
    assert.equal(explicitPactPage2Body.pactPage, suite.Two);
    assert.equal(explicitPactPage2Body.pacts.length, suite.Zero);
  });
});

const RP37_TASK4_HTTP_SUITE = Object.freeze({
  SuiteName: 'RP #37 Task 4 HTTP: SSE Migration Preview & Manual Memory/BookPass WorldStateExtractor Wiring',
  Zero: 0,
  One: 1,
  Two: 2,
  PortZero: 0,
  ApiLimitHigh: 500,
  LlmLimitHigh: 100,
  WindowMs: 60000,
  StatusOk: 200,
  StatusConflict: 409,
  MethodPost: 'POST',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  AcceptHeader: 'accept',
  JsonMime: 'application/json',
  EventStreamMime: 'text/event-stream',
  CampaignsPath: '/api/campaigns',
  MigratePreviewSuffix: '/world-state/migrate/preview',
  MemoryUpdateSuffix: '/memory/update',
  BookPassSuffix: '/memory/book-pass',
  Slash: '/',
  EmptyText: '',
  ApiKey: 'sk-rp37-task4-http-test',
  FakeProviderName: 'rp37-provider',
  LiveModel: 'openrouter/rp37-live',
  DeadScribeModel: 'openrouter/rp37-dead-scribe',
  CampaignTitle: 'RP37 Task 4 SSE Preview Campaign',
  ExtractorCampaignTitle: 'RP37 Task 4 Extractor HTTP Campaign',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra Vale',
  FrostSlug: 'frost',
  FrostName: 'Frost Stormcrown',
  CategoryBelonging: 'belonging',
  CategoryRelation: 'relation',
  LegacyBelongingText: '150 silver stored inside Frost void pocket',
  LegacyRelationText: 'Sworn allies who guard each other',
  ActionMigrate: 'migrate',
  HolderKindStorage: 'storage',
  ContainerVoid: 'void',
  ItemNameSilver: 'replicated silver',
  ItemQtySilver: '150 silver',
  PairKeyOne: 'PAIR1',
  MigratedStance: 'Sworn allies watching each other backs.',
  EventProgress: 'progress',
  EventDone: 'done',
  EventError: 'error',
  PhaseBelongings: 'belongings',
  PhaseRelations: 'relations',
  TruncatedText: '{"decisions":[',
  TruncatedSnippet: 'truncated',
  InvalidJsonSnippet: 'invalid JSON',
  LocationVault: 'Citadel Vault',
  TimeMorning: 'Morning',
  UserTurnText: 'Frost hands Lysandra a sealed iron key.',
  AssistantTurnText: 'Lysandra pockets the iron key and nods solemnly to Frost.',
  ScribeMemoryReply: '=== FACTS\nLysandra Vale | state | holds the vault discussion in mind | #2',
  BookPassCleanReply: '(none)',
  ItemOpAdd: 'add',
  ItemOpMove: 'move',
  RelOpSet: 'root',
  HolderKindCharacter: 'character',
  ItemNameKey: 'sealed iron key',
  ItemDescKey: 'Heavy iron key handed over in the vault.',
  BogusItemCode: 'I99',
  AuditStance: 'Trusted confidants bound by the vault key.',
  AbortEvent: 'abort',
  StringType: 'string',
  InvalidExtractorServiceKey: 'extractPendingTurns',
  CsrfStub: 'rp37-csrf-token',
  SkippedNoSceneTurns: 'no_scene_turns',
  SceneNumberMissing: 99,
  LoopbackHost: '127.0.0.1',
  HttpPrefix: 'http://',
  Colon: ':',
});

describe(RP37_TASK4_HTTP_SUITE.SuiteName, () => {
  it('streams SSE progress + done on migrate/preview, emits error on truncation, rejects busy 409 before SSE, aborts on disconnect, and keeps JSON fallback', async (testContext) => {
    const suite = RP37_TASK4_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.LiveModel,
        composer: suite.LiveModel,
        main: suite.LiveModel,
        recurring: suite.LiveModel,
        scribe: suite.LiveModel,
        bookPass: suite.LiveModel,
      },
      pedantEnabled: false,
    });

    const fakeCatalog = createFakeModelCatalog({ modelIds: [suite.LiveModel] });
    let completeHandler = null;
    const fakeClient = {
      /**
       * @param {object} requestOptions
       * @returns {Promise<{text: string, usage: object, truncated: boolean}>}
       */
      async complete(requestOptions) {
        return await completeHandler(requestOptions);
      },
      /**
       * @returns {Promise<object>}
       */
      async stream() {
        return { text: suite.EmptyText, usage: null, truncated: false };
      },
      /**
       * @returns {Promise<null>}
       */
      async generateImage() {
        return null;
      },
    };
    const rateLimiter = new RateLimiter({
      apiLimit: suite.ApiLimitHigh,
      llmLimit: suite.LlmLimitHigh,
      windowMs: suite.WindowMs,
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client: fakeClient,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
      rateLimiter,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const campaign = store.createCampaign({ title: suite.CampaignTitle, campaignType: CampaignType.Ensemble });
    store.setCampaignWorldStateMigratedAt(campaign.id, null);
    const lysandra = store.createCharacter(campaign.id, {
      slug: suite.LysandraSlug,
      name: suite.LysandraName,
      isPlayer: true,
    });
    const frost = store.createCharacter(campaign.id, { slug: suite.FrostSlug, name: suite.FrostName });

    const scribeService = new ScribeService({ store });
    scribeService.ensureCharacterSubjects(campaign.id, [lysandra.id, frost.id]);
    const loaded = scribeService.loadState(campaign.id);
    const refreshedLysandra = store.getCharacter(campaign.id, lysandra.id);
    const refreshedFrost = store.getCharacter(campaign.id, frost.id);

    let state = loaded.state;
    ScribeLogCore.rule(loaded.log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: refreshedFrost.scribeSubjectId,
      category: suite.CategoryBelonging,
      target: null,
      text: suite.LegacyBelongingText,
      hidden: false,
      cite: null,
      position: suite.Zero,
    });
    state = ScribeReplay.run(loaded.log, []);
    const belongingFactId = state.facts.find((fact) => fact.category === suite.CategoryBelonging).id;

    ScribeLogCore.rule(loaded.log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: refreshedLysandra.scribeSubjectId,
      category: suite.CategoryRelation,
      target: refreshedFrost.scribeSubjectId,
      text: suite.LegacyRelationText,
      hidden: false,
      cite: null,
      position: suite.Zero,
    });
    state = ScribeReplay.run(loaded.log, []);
    const relationFactId = state.facts.find((fact) => fact.category === suite.CategoryRelation).id;

    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(loaded.log),
      lastTurnSeq: suite.Zero,
      dirty: false,
    });

    const previewUrl = `${started.url}${suite.CampaignsPath}${suite.Slash}${campaign.id}${suite.MigratePreviewSuffix}`;
    const sseHeaders = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
      [suite.AcceptHeader]: suite.EventStreamMime,
    };
    const jsonHeaders = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
      [suite.AcceptHeader]: suite.JsonMime,
    };

    const batchReplies = [
      JSON.stringify({
        decisions: [
          {
            factId: belongingFactId,
            action: suite.ActionMigrate,
            name: suite.ItemNameSilver,
            quantityText: suite.ItemQtySilver,
            holderKind: suite.HolderKindStorage,
            holder: suite.FrostName,
            container: suite.ContainerVoid,
            description: suite.LegacyBelongingText,
          },
        ],
        warnings: [],
      }),
      JSON.stringify({
        pairs: [
          {
            pairKey: suite.PairKeyOne,
            bond: suite.MigratedStance,
            bondSourceFactIds: [relationFactId],
            pacts: [],
            keepInScribe: [],
          },
        ],
        warnings: [],
      }),
    ];
    let replyCursor = suite.Zero;
    completeHandler = async () => {
      const replyText = batchReplies[replyCursor % batchReplies.length];
      replyCursor += suite.One;
      return {
        text: replyText,
        usage: { promptTokens: suite.One, completionTokens: suite.One },
        truncated: false,
      };
    };

    const sseRes = await fetch(previewUrl, {
      method: suite.MethodPost,
      headers: sseHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(sseRes.status, suite.StatusOk);
    assert.equal(sseRes.headers.get(suite.ContentTypeHeader).includes(suite.EventStreamMime), true);
    const sseEvents = await readAllSseEvents(sseRes);
    const progressEvents = sseEvents.filter((entry) => entry.event === suite.EventProgress);
    const doneEvent = sseEvents.find((entry) => entry.event === suite.EventDone);
    assert.equal(progressEvents.length >= suite.Two, true);
    assert.equal(progressEvents[suite.Zero].data.phase, suite.PhaseBelongings);
    assert.equal(progressEvents[suite.Zero].data.totalFacts, suite.Two);
    assert.equal(progressEvents.some((entry) => entry.data.phase === suite.PhaseRelations), true);
    assert.notEqual(doneEvent, undefined);
    assert.equal(doneEvent.data.preview.items.length, suite.One);
    assert.equal(doneEvent.data.preview.items[suite.Zero].holderKind, suite.HolderKindStorage);
    assert.equal(doneEvent.data.preview.retiredFactDetails.length, suite.Two);

    completeHandler = async () => ({
      text: suite.TruncatedText,
      usage: { promptTokens: suite.One, completionTokens: suite.One },
      truncated: true,
    });
    const truncatedRes = await fetch(previewUrl, {
      method: suite.MethodPost,
      headers: sseHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(truncatedRes.status, suite.StatusOk);
    const truncatedEvents = await readAllSseEvents(truncatedRes);
    const errorEvent = truncatedEvents.find((entry) => entry.event === suite.EventError);
    assert.notEqual(errorEvent, undefined);
    assert.equal(errorEvent.data.message.includes(suite.TruncatedSnippet), true);
    assert.equal(errorEvent.data.message.includes(suite.InvalidJsonSnippet), false);

    let markBatchStarted = null;
    const batchStartedPromise = new Promise((resolve) => {
      markBatchStarted = resolve;
    });
    let observedAbortSignal = null;
    let markBatchAborted = null;
    const batchAbortedPromise = new Promise((resolve) => {
      markBatchAborted = resolve;
    });
    completeHandler = async (requestOptions) => {
      observedAbortSignal = requestOptions.signal;
      markBatchStarted();
      return await new Promise((resolve, reject) => {
        if (requestOptions.signal?.aborted) {
          markBatchAborted();
          reject(new AbortError());
          return;
        }
        requestOptions.signal?.addEventListener(
          suite.AbortEvent,
          () => {
            markBatchAborted();
            reject(new AbortError());
          },
          { once: true },
        );
      });
    };

    const disconnectController = new AbortController();
    const hangingSsePromise = fetch(previewUrl, {
      method: suite.MethodPost,
      headers: sseHeaders,
      body: JSON.stringify({}),
      signal: disconnectController.signal,
    }).catch((abortFailure) => abortFailure);

    await batchStartedPromise;

    const busyRes = await fetch(previewUrl, {
      method: suite.MethodPost,
      headers: sseHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(busyRes.status, suite.StatusConflict);
    assert.equal(busyRes.headers.get(suite.ContentTypeHeader).includes(suite.JsonMime), true);
    const busyBody = await busyRes.json();
    assert.equal(typeof busyBody.error, suite.StringType);

    disconnectController.abort();
    await batchAbortedPromise;
    await hangingSsePromise;
    assert.equal(observedAbortSignal.aborted, true);

    replyCursor = suite.Zero;
    completeHandler = async () => {
      const replyText = batchReplies[replyCursor % batchReplies.length];
      replyCursor += suite.One;
      return {
        text: replyText,
        usage: { promptTokens: suite.One, completionTokens: suite.One },
        truncated: false,
      };
    };
    const jsonFallbackRes = await fetch(previewUrl, {
      method: suite.MethodPost,
      headers: jsonHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(jsonFallbackRes.status, suite.StatusOk);
    assert.equal(jsonFallbackRes.headers.get(suite.ContentTypeHeader).includes(suite.JsonMime), true);
    const jsonFallbackBody = await jsonFallbackRes.json();
    assert.equal(jsonFallbackBody.preview.items.length, suite.One);
    assert.equal(jsonFallbackBody.preview.relationships.length, suite.One);
  });

  it('wires WorldStateExtractorService on POST /memory/update and POST /memory/book-pass, enforces Scribe slot on world-state catch-up, and validates Router DI', async (testContext) => {
    const suite = RP37_TASK4_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const catalogRecord = createFakeModelCatalog({
      modelIds: [suite.LiveModel, suite.DeadScribeModel],
      /**
       * @param {string} modelId
       * @returns {Response}
       */
      answerProvider: (modelId) => {
        const endpoints = modelId === suite.LiveModel ? [{ name: suite.FakeProviderName }] : [];
        return new Response(JSON.stringify({ data: { endpoints } }), {
          status: suite.StatusOk,
          headers: { [suite.ContentTypeHeader]: suite.JsonMime },
        });
      },
    });
    await catalogRecord.catalog.listModels();

    const extractWithPartialFailure = JSON.stringify({
      items: [
        {
          op: suite.ItemOpAdd,
          turnSeq: suite.Two,
          name: suite.ItemNameKey,
          holderKind: suite.HolderKindCharacter,
          holder: suite.LysandraName,
          description: suite.ItemDescKey,
        },
        {
          op: suite.ItemOpMove,
          turnSeq: suite.Two,
          code: suite.BogusItemCode,
          holderKind: suite.HolderKindCharacter,
          holder: suite.FrostName,
        },
      ],
      relationships: [],
      pacts: [],
    });
    const auditWithPartialFailure = JSON.stringify({
      items: [
        {
          op: suite.ItemOpMove,
          code: suite.BogusItemCode,
          holderKind: suite.HolderKindCharacter,
          holder: suite.FrostName,
        },
      ],
      relationships: [
        {
          op: suite.RelOpSet,
          from: suite.LysandraName,
          to: suite.FrostName,
          bond: suite.AuditStance,
        },
      ],
      pacts: [],
    });

    const { client } = createScriptedOpenRouterClient(
      [
        { text: suite.ScribeMemoryReply },
        { text: extractWithPartialFailure },
        { text: extractWithPartialFailure },
        { text: JSON.stringify({ items: [], relationships: [], pacts: [] }) },
        { text: suite.BookPassCleanReply },
        { text: auditWithPartialFailure },
        { text: auditWithPartialFailure },
      ],
      { store },
    );

    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: catalogRecord.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    assert.throws(
      () => {
        return new Router({
          config: env.config,
          store,
          scribeService: {},
          pedantService: {},
          museService: {},
          worldStateExtractorService: {
            [suite.InvalidExtractorServiceKey]() {},
          },
          brainRoundService: { plan() {}, run() {}, status() {} },
          turnEngine: { isInFlight() { return false; } },
          publicDir: env.publicDir,
          csrfToken: suite.CsrfStub,
          port: suite.PortZero,
          modelCatalog: catalogRecord.catalog,
          modelAvailability: {
            checkSlotChanges() {},
            checkOverrideChange() {},
            blockingMessage() { return null; },
          },
        });
      },
      TypeError,
    );

    store.updateSettings({
      pedantEnabled: false,
      models: {
        director: suite.LiveModel,
        composer: suite.LiveModel,
        main: suite.LiveModel,
        recurring: suite.LiveModel,
        scribe: suite.LiveModel,
        pedant: suite.LiveModel,
        muse: suite.LiveModel,
        bookPass: suite.LiveModel,
        brainRound: suite.LiveModel,
      },
    });

    const campaign = store.createCampaign({
      title: suite.ExtractorCampaignTitle,
      campaignType: CampaignType.Ensemble,
      scribeInterval: suite.Zero,
      sceneState: {
        sceneNumber: suite.One,
        day: suite.One,
        timeLabel: suite.TimeMorning,
        location: suite.LocationVault,
        sceneType: SceneType.Public,
        presentIds: [],
        remoteIds: [],
        activeWalkOns: [],
      },
    });
    const lysandra = store.createCharacter(campaign.id, {
      slug: suite.LysandraSlug,
      name: suite.LysandraName,
      isPlayer: true,
    });
    const frost = store.createCharacter(campaign.id, {
      slug: suite.FrostSlug,
      name: suite.FrostName,
    });
    const sceneOneState = {
      ...campaign.sceneState,
      presentIds: [lysandra.id, frost.id],
    };
    store.updateCampaign(campaign.id, {
      playerCharacterId: lysandra.id,
      sceneState: sceneOneState,
    });
    store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: suite.UserTurnText,
        sceneNumber: suite.One,
        witnessIds: [lysandra.id, frost.id],
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: lysandra.id,
        speakerName: lysandra.name,
        text: suite.UserTurnText,
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: suite.AssistantTurnText,
        sceneNumber: suite.One,
        witnessIds: [lysandra.id, frost.id],
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Character,
          characterId: frost.id,
          speakerName: frost.name,
          text: suite.AssistantTurnText,
          witnessIds: [lysandra.id, frost.id],
        },
      ],
      nextSceneState: sceneOneState,
    });

    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.CsrfHeader]: started.csrfToken,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };

    const updateRes = await fetch(
      `${started.url}${suite.CampaignsPath}${suite.Slash}${campaign.id}${suite.MemoryUpdateSuffix}`,
      { method: suite.MethodPost, headers, body: JSON.stringify({}) },
    );
    assert.equal(updateRes.status, suite.StatusOk);
    const updateBody = await updateRes.json();
    assert.equal(updateBody.updated, true);
    assert.equal(updateBody.worldStateApplied, suite.One);
    assert.deepEqual(updateBody.warnings, []);
    assert.equal(store.worldState.listItems(campaign.id).total, suite.One);
    assert.equal(store.getCampaign(campaign.id).worldStateLastTurnSeq, suite.Two);

    store.setCampaignWorldStateLastTurnSeq(campaign.id, suite.Zero);
    store.updateCampaign(campaign.id, {
      models: { bookPass: suite.LiveModel, scribe: suite.DeadScribeModel },
    });
    const bookPassUrl = `${started.url}${suite.CampaignsPath}${suite.Slash}${campaign.id}${suite.BookPassSuffix}`;
    const blockedBookPassRes = await fetch(bookPassUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ sceneNumber: suite.One }),
    });
    assert.equal(blockedBookPassRes.status, suite.StatusConflict);
    const blockedBookPassBody = await blockedBookPassRes.json();
    assert.equal(blockedBookPassBody.error.includes(suite.DeadScribeModel), true);

    store.updateCampaign(campaign.id, {
      models: { bookPass: suite.LiveModel, scribe: suite.LiveModel },
    });
    const bookPassRes = await fetch(bookPassUrl, {
      method: suite.MethodPost,
      headers,
      body: JSON.stringify({ sceneNumber: suite.One }),
    });
    assert.equal(bookPassRes.status, suite.StatusOk);
    const bookPassBody = await bookPassRes.json();
    assert.equal(bookPassBody.ran, true);
    assert.equal(bookPassBody.worldStateAuditApplied, suite.One);
    assert.deepEqual(bookPassBody.warnings, []);
    assert.equal(store.worldState.listRelationships(campaign.id).total, suite.One);
    assert.equal(store.getCampaign(campaign.id).worldStateLastTurnSeq, suite.Two);
  });

  it('Fix Round 1: POST /memory/book-pass skips worldStateExtractorService.auditScene when bookPassService.runForScene returns ran: false', async (testContext) => {
    const suite = RP37_TASK4_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const fakeCatalog = createFakeModelCatalog({ modelIds: [suite.LiveModel] });
    store.updateSettings({
      pedantEnabled: false,
      models: {
        director: suite.LiveModel,
        composer: suite.LiveModel,
        main: suite.LiveModel,
        recurring: suite.LiveModel,
        scribe: suite.LiveModel,
        pedant: suite.LiveModel,
        muse: suite.LiveModel,
        bookPass: suite.LiveModel,
        brainRound: suite.LiveModel,
      },
    });
    const campaign = store.createCampaign({
      title: suite.ExtractorCampaignTitle,
      campaignType: CampaignType.Ensemble,
    });
    const scribeService = new ScribeService({ store });
    let auditCallCount = suite.Zero;
    const stubBookPassService = {
      /**
       * @returns {boolean}
       */
      usesCustomModelProvider() {
        return true;
      },
      /**
       * @param {{sceneNumber: number}} options
       * @returns {Promise<object>}
       */
      async runForScene({ sceneNumber }) {
        return {
          ran: false,
          sceneNumber,
          operationsAdded: suite.Zero,
          threadsClosed: suite.Zero,
          threadsOpened: suite.Zero,
          factsEnded: suite.Zero,
          skippedReason: suite.SkippedNoSceneTurns,
        };
      },
    };
    const stubExtractorService = {
      /**
       * @returns {Promise<object>}
       */
      async extractPendingTurns() {
        return { ran: false, appliedCount: suite.Zero, warnings: [] };
      },
      /**
       * @returns {Promise<object>}
       */
      async auditScene() {
        auditCallCount += suite.One;
        return { ran: true, appliedCount: suite.One, warnings: [] };
      },
    };
    const router = new Router({
      config: env.config,
      store,
      scribeService,
      pedantService: {},
      museService: {},
      bookPassService: stubBookPassService,
      worldStateExtractorService: stubExtractorService,
      brainRoundService: { plan() {}, run() {}, status() {} },
      turnEngine: {
        isInFlight() {
          return false;
        },
        async awaitBookkeeping() {},
      },
      publicDir: env.publicDir,
      csrfToken: suite.CsrfStub,
      port: suite.PortZero,
      modelCatalog: fakeCatalog.catalog,
      modelAvailability: {
        checkSlotChanges() {},
        checkOverrideChange() {},
        blockingMessage() {
          return null;
        },
      },
    });
    const httpServer = http.createServer((req, res) => {
      void router.handle(req, res);
    });
    await new Promise((resolve) => {
      httpServer.listen(suite.PortZero, suite.LoopbackHost, resolve);
    });
    const boundPort = httpServer.address().port;
    router.setPort(boundPort);
    const baseUrl = `${suite.HttpPrefix}${suite.LoopbackHost}${suite.Colon}${boundPort}`;
    testContext.after(async () => {
      await new Promise((resolve) => httpServer.close(resolve));
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const response = await fetch(
      `${baseUrl}${suite.CampaignsPath}${suite.Slash}${campaign.id}${suite.BookPassSuffix}`,
      {
        method: suite.MethodPost,
        headers: {
          [suite.OriginHeader]: baseUrl,
          [suite.CsrfHeader]: suite.CsrfStub,
          [suite.ContentTypeHeader]: suite.JsonMime,
        },
        body: JSON.stringify({ sceneNumber: suite.SceneNumberMissing }),
      },
    );
    assert.equal(response.status, suite.StatusOk);
    const body = await response.json();
    assert.equal(body.ran, false);
    assert.equal(body.skippedReason, suite.SkippedNoSceneTurns);
    assert.equal(body.worldStateAuditApplied, suite.Zero);
    assert.deepEqual(body.warnings, []);
    assert.equal(auditCallCount, suite.Zero);
  });
});

describe('HTTP PATCH /api/campaigns/:id/turns/:turnId marks findings fixed by hand', () => {
  const suite = Object.freeze({
    ApiKey: 'test-key-edit-fixed-by-hand-http',
    ModelDirector: 'openrouter/edit-director',
    ModelComposer: 'openrouter/edit-composer',
    CampaignTitle: 'Finally Unsealed',
    PlayerSlug: 'player',
    PlayerName: 'Player',
    LysandraSlug: 'lysandra',
    LysandraName: 'Lysandra Mirelen',
    TarynSlug: 'taryn',
    TarynName: 'Taryn Greymark',
    LocationHall: 'Stone Hall',
    TimeMorning: 'Morning',
    PlayerText: 'What will you give him?',
    Eyes156Before: 'I will give him a performance that brings tears to his iron-gray eyes.',
    Eyes156After: 'I will give him a performance that brings tears to his  hazel eyes.',
    Rim168Before: 'She scrambled forward on her shins, leaning so close over the open calfskin that the brass rim of her cracked spectacles nearly scraped the drying ink.',
    Rim168OtherEdit: 'She scrambled forward on her shins, leaning so close over the open calfskin that the brass rim of her cracked spectacles nearly scraped the wet ink.',
    ExcerptNeedle: 'hazel eyes',
    StringType: 'string',
    OriginHeader: 'Origin',
    CsrfHeader: 'X-Worlds-CSRF',
    ContentTypeHeader: 'Content-Type',
    JsonMime: 'application/json',
    MethodGet: 'GET',
    MethodPost: 'POST',
    MethodPatch: 'PATCH',
    CampaignsPrefix: '/api/campaigns/',
    TurnsSegment: '/turns/',
    FindingsSegment: '/findings',
    FindingsOpenQuery: '?status=open',
    FindingsStatusQuery: '?status=',
    FindingSegment: '/findings/',
    ResolveSuffix: '/resolve',
    ResponseKeys: Object.freeze(['fixedFindings', 'turn']),
    StatusOk: 200,
    StatusBadRequest: 400,
    StatusConflict: 409,
    One: 1,
    Findings: Object.freeze({
      Eyes156: Object.freeze({
        kind: FindingKind.Contradiction,
        summary: 'The reply gives Harlan iron-gray eyes.',
        subjectName: 'Harlan Pike',
        factId: 'F45',
        category: 'eyes',
        bookText: `Weathered hazel eyes that measure a fighter's stance in two seconds`,
        quote: 'his iron-gray eyes',
      }),
      Rim168: Object.freeze({
        kind: FindingKind.Contradiction,
        summary: 'The reply gives Taryn rimmed spectacles of brass.',
        subjectName: 'Taryn Greymark',
        factId: 'F15',
        category: 'eyes',
        bookText: 'Striking green eyes behind round, black-rimmed eyeglasses',
        quote: 'brass rim of her cracked spectacles',
      }),
    }),
  });

  /**
   * @param {{url: string, csrfToken: string}} started
   * @param {string} method
   * @param {string} pathName
   * @param {object} [body]
   * @returns {Promise<{status: number, json: any}>}
   * @throws {Error}
   */
  const call = async (started, method, pathName, body) => {
    const response = await fetch(`${started.url}${pathName}`, {
      method,
      headers: {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, json: await response.json() };
  };

  /**
   * @param {{url: string, csrfToken: string}} started
   * @param {string} campaignId
   * @param {string} rimFindingId
   * @returns {Promise<void>}
   * @throws {Error}
   */
  const assertOnlyRimIsOpen = async (started, campaignId, rimFindingId) => {
    const open = await call(
      started,
      suite.MethodGet,
      `${suite.CampaignsPrefix}${campaignId}${suite.FindingsSegment}${suite.FindingsOpenQuery}`,
    );
    assert.equal(open.status, suite.StatusOk);
    assert.equal(open.json.total, suite.One);
    const [openItem] = open.json.items;
    assert.equal(openItem.id, rimFindingId);
  };

  it('answers { turn, fixedFindings }, moves the fixed finding out of the open list and refuses to resolve it again', async () => {
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.ModelDirector,
        composer: suite.ModelComposer,
        main: suite.ModelComposer,
        recurring: suite.ModelComposer,
        scribe: suite.ModelComposer,
        pedant: suite.ModelComposer,
      },
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient([], { store });
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.ModelDirector, suite.ModelComposer],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    try {
      const campaign = store.createCampaign({
        title: suite.CampaignTitle,
        campaignType: CampaignType.Ensemble,
        sceneState: {
          sceneNumber: suite.One,
          day: suite.One,
          timeLabel: suite.TimeMorning,
          location: suite.LocationHall,
          sceneType: SceneType.Private,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      const player = store.createCharacter(campaign.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const lysandra = store.createCharacter(campaign.id, {
        slug: suite.LysandraSlug,
        name: suite.LysandraName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      const taryn = store.createCharacter(campaign.id, {
        slug: suite.TarynSlug,
        name: suite.TarynName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Amber,
      });
      const presentIds = [player.id, lysandra.id, taryn.id];
      store.updateCampaign(campaign.id, {
        playerCharacterId: player.id,
        sceneState: { ...campaign.sceneState, presentIds, remoteIds: [] },
      });

      /**
       * @param {{id: string, name: string}} speaker
       * @param {string} replyText
       * @returns {{userTurn: object, assistantTurn: object}}
       * @throws {Error}
       */
      const commitReply = (speaker, replyText) => store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.PlayerText,
          sceneNumber: suite.One,
          witnessIds: presentIds,
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: suite.PlayerText,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: replyText,
          sceneNumber: suite.One,
          witnessIds: presentIds,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: speaker.id,
            speakerName: speaker.name,
            text: replyText,
          },
        ],
        nextSceneState: { ...campaign.sceneState, presentIds, remoteIds: [] },
      });
      const { assistantTurn: turnA } = commitReply(lysandra, suite.Eyes156Before);
      const { assistantTurn: turnB } = commitReply(taryn, suite.Rim168Before);
      const [beatA] = turnA.beats;
      const [beatB] = turnB.beats;
      const [eyesFinding] = store.insertFindings(campaign.id, turnA.id, [
        { ...suite.Findings.Eyes156, speakerCharacterId: lysandra.id },
      ]);
      const [rimFinding] = store.insertFindings(campaign.id, turnB.id, [
        { ...suite.Findings.Rim168, speakerCharacterId: taryn.id },
      ]);
      const campaignPath = `${suite.CampaignsPrefix}${campaign.id}`;
      const turnAPath = `${campaignPath}${suite.TurnsSegment}${turnA.id}`;
      const turnBPath = `${campaignPath}${suite.TurnsSegment}${turnB.id}`;
      const eyesResolvePath = `${campaignPath}${suite.FindingSegment}${eyesFinding.id}${suite.ResolveSuffix}`;

      const fixedEdit = await call(started, suite.MethodPatch, turnAPath, { text: suite.Eyes156After, beatId: beatA.id });
      assert.equal(fixedEdit.status, suite.StatusOk);
      assert.deepEqual(Object.keys(fixedEdit.json).sort(), suite.ResponseKeys);
      assert.equal(fixedEdit.json.turn.id, turnA.id);
      const [editedBeat] = fixedEdit.json.turn.beats;
      assert.equal(editedBeat.text, suite.Eyes156After);
      assert.equal(fixedEdit.json.fixedFindings.length, suite.One);
      const [fixedEntry] = fixedEdit.json.fixedFindings;
      assert.equal(fixedEntry.id, eyesFinding.id);
      assert.equal(fixedEntry.status, FindingStatus.FixedByHand);

      await assertOnlyRimIsOpen(started, campaign.id, rimFinding.id);

      const fixedList = await call(
        started,
        suite.MethodGet,
        `${campaignPath}${suite.FindingsSegment}${suite.FindingsStatusQuery}${FindingStatus.FixedByHand}`,
      );
      assert.equal(fixedList.status, suite.StatusOk);
      assert.equal(fixedList.json.total, suite.One);
      const [listedFixed] = fixedList.json.items;
      assert.equal(listedFixed.id, eyesFinding.id);
      assert.equal(listedFixed.turnSeq, turnA.seq);
      assert.equal(listedFixed.turnBeatId, beatA.id);
      assert.equal(listedFixed.turnSpeaker, suite.LysandraName);
      assert.equal(typeof listedFixed.turnExcerpt, suite.StringType);
      assert.equal(listedFixed.turnExcerpt.includes(suite.ExcerptNeedle), true);

      const dismissAgain = await call(started, suite.MethodPost, eyesResolvePath, { action: FindingStatus.Dismissed });
      assert.equal(dismissAgain.status, suite.StatusConflict);
      const forgedFix = await call(started, suite.MethodPost, eyesResolvePath, { action: FindingStatus.FixedByHand });
      assert.equal(forgedFix.status, suite.StatusBadRequest);
      const forgedRimFix = await call(
        started,
        suite.MethodPost,
        `${campaignPath}${suite.FindingSegment}${rimFinding.id}${suite.ResolveSuffix}`,
        { action: FindingStatus.FixedByHand },
      );
      assert.equal(forgedRimFix.status, suite.StatusBadRequest);
      await assertOnlyRimIsOpen(started, campaign.id, rimFinding.id);

      const otherEdit = await call(started, suite.MethodPatch, turnBPath, { text: suite.Rim168OtherEdit, beatId: beatB.id });
      assert.equal(otherEdit.status, suite.StatusOk);
      assert.deepEqual(otherEdit.json.fixedFindings, []);
      const [otherBeat] = otherEdit.json.turn.beats;
      assert.equal(otherBeat.text, suite.Rim168OtherEdit);
      await assertOnlyRimIsOpen(started, campaign.id, rimFinding.id);

      const repeatedEdit = await call(started, suite.MethodPatch, turnAPath, { text: suite.Eyes156After, beatId: beatA.id });
      assert.equal(repeatedEdit.status, suite.StatusOk);
      assert.deepEqual(repeatedEdit.json.fixedFindings, []);
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const WAVE3_HTTP_SETTINGS_SUITE = Object.freeze({
  SuiteName: 'Images API Wave 3: GET and PUT /api/settings imageModeration and imageSafetyTolerance',
  TestSettingsRoundTrip: 'persists valid imageModeration and imageSafetyTolerance values, allows null reset, and rejects invalid values with 400',
  SettingsPath: '/api/settings',
  MethodGet: 'GET',
  MethodPut: 'PUT',
  HeaderOrigin: 'Origin',
  HeaderCsrf: 'X-Worlds-CSRF',
  HeaderContentType: 'Content-Type',
  ContentTypeJson: 'application/json',
  StatusOk: 200,
  StatusBadRequest: 400,
  ModerationAuto: 'auto',
  ModerationLow: 'low',
  ModerationInvalid: 'strict',
  ModerationNumber: 123,
  ToleranceMin: 0,
  ToleranceFive: 5,
  ToleranceMax: 6,
  ToleranceNegative: -1,
  ToleranceOverflow: 7,
  ToleranceFloat: 2.5,
  ToleranceString: '5',
  ToleranceBool: true,
});

describe(WAVE3_HTTP_SETTINGS_SUITE.SuiteName, () => {
  it(WAVE3_HTTP_SETTINGS_SUITE.TestSettingsRoundTrip, async () => {
    const suite = WAVE3_HTTP_SETTINGS_SUITE;
    const env = createTempEnvironment();
    const store = new SqliteStore(env.config.dbPath);
    const fakeCatalog = createFakeModelCatalog();
    const server = await WorldsServer.create({
      config: env.config,
      store,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();

    /**
     * @param {string} method
     * @param {object} [body]
     * @returns {Promise<{status: number, json: object}>}
     * @throws {Error}
     */
    const sendSettings = async (method, body = undefined) => {
      const headers = {
        [suite.HeaderOrigin]: started.url,
        [suite.HeaderCsrf]: started.csrfToken,
      };
      const init = { method, headers };
      if (body !== undefined) {
        headers[suite.HeaderContentType] = suite.ContentTypeJson;
        init.body = JSON.stringify(body);
      }
      const response = await fetch(`${started.url}${suite.SettingsPath}`, init);
      return { status: response.status, json: await response.json() };
    };

    try {
      const initial = await sendSettings(suite.MethodGet);
      assert.equal(initial.status, suite.StatusOk);
      assert.equal(initial.json.imageModeration, null);
      assert.equal(initial.json.imageSafetyTolerance, null);

      const saved = await sendSettings(suite.MethodPut, {
        imageModeration: suite.ModerationLow,
        imageSafetyTolerance: suite.ToleranceFive,
      });
      assert.equal(saved.status, suite.StatusOk);
      assert.equal(saved.json.imageModeration, suite.ModerationLow);
      assert.equal(saved.json.imageSafetyTolerance, suite.ToleranceFive);

      const reloaded = await sendSettings(suite.MethodGet);
      assert.equal(reloaded.status, suite.StatusOk);
      assert.equal(reloaded.json.imageModeration, suite.ModerationLow);
      assert.equal(reloaded.json.imageSafetyTolerance, suite.ToleranceFive);

      const updatedBounds = await sendSettings(suite.MethodPut, {
        imageModeration: suite.ModerationAuto,
        imageSafetyTolerance: suite.ToleranceMin,
      });
      assert.equal(updatedBounds.status, suite.StatusOk);
      assert.equal(updatedBounds.json.imageModeration, suite.ModerationAuto);
      assert.equal(updatedBounds.json.imageSafetyTolerance, suite.ToleranceMin);

      const updatedMax = await sendSettings(suite.MethodPut, {
        imageSafetyTolerance: suite.ToleranceMax,
      });
      assert.equal(updatedMax.status, suite.StatusOk);
      assert.equal(updatedMax.json.imageSafetyTolerance, suite.ToleranceMax);

      const reset = await sendSettings(suite.MethodPut, {
        imageModeration: null,
        imageSafetyTolerance: null,
      });
      assert.equal(reset.status, suite.StatusOk);
      assert.equal(reset.json.imageModeration, null);
      assert.equal(reset.json.imageSafetyTolerance, null);

      const invalidPayloads = [
        { imageModeration: suite.ModerationInvalid },
        { imageModeration: suite.ModerationNumber },
        { imageModeration: suite.ToleranceBool },
        { imageSafetyTolerance: suite.ToleranceNegative },
        { imageSafetyTolerance: suite.ToleranceOverflow },
        { imageSafetyTolerance: suite.ToleranceFloat },
        { imageSafetyTolerance: suite.ToleranceString },
        { imageSafetyTolerance: suite.ToleranceBool },
      ];
      for (const invalidPayload of invalidPayloads) {
        const rejected = await sendSettings(suite.MethodPut, invalidPayload);
        assert.equal(rejected.status, suite.StatusBadRequest);
      }
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const RP41_TASK6_STEP2A_SUITE = Object.freeze({
  ApiKey: 'test-key-rp41-task6-step2a',
  LiveModel: 'openrouter/rp41-step2a-scribe',
  CampaignTitle: 'Glass Harbor',
  CampaignTwoTitle: 'Ash Quay',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra Mirelen',
  FrostSlug: 'frost',
  FrostName: 'Frost',
  AriaSlug: 'aria',
  AriaName: 'Aria Vance',
  LocationDock: 'Lantern Pier',
  TimeEvening: 'Evening',
  UserTurnText: 'She steadied the lantern between them.',
  AssistantTurnText: 'Frost nodded once and checked the moorings.',
  InitialBond: 'Wary partners bound by an old debt.',
  InitialTemp: 'Guarded after the pier argument',
  EditedBond: 'Steadfast allies who still keep secrets.',
  EditedTemp: 'Quietly relieved after the storm',
  SecondBond: 'Respects her nerve under pressure.',
  SecondTemp: 'Coolly professional',
  AriaBond: 'Keeps careful distance after the ledger fire.',
  UpdatedBond: 'Reluctant confidants sharing one alibi.',
  UpdatedTemp: 'Tense but cooperative',
  FacetOneText: 'Trusts his judgment when negotiations turn hostile.',
  FacetTwoText: 'Still resents his silence about the missing manifest.',
  FacetUpdatedText: 'No longer resents his silence after he shared the ledger.',
  FacetRelTwoText: 'Watches her hands whenever ink is on the table.',
  MilestoneOneSummary: 'Covered each other during the harbor watch raid.',
  MilestoneUpdatedSummary: 'Split the sealed manifest before the patrol arrived.',
  RestructureBond: 'Tested allies bound by mutual reliance.',
  RestructureTemp: 'Calm and focused',
  RestructureFacetText: 'Relies on his steadiness during crises.',
  RestructureMilestoneSummary: 'Held the pier gate together in the fog.',
  RelCodeOne: 'R1',
  RestructuredIso: '2026-12-22T12:00:00.000Z',
  UnknownId: 'missing-entity-id',
  InvalidFromKind: 'not-an-entity-kind',
  InvalidIncludeFaded: 'maybe',
  InvalidFacetStatus: 'expired',
  InvalidFacetKind: 'not-a-kind',
  UnknownKey: 'unexpectedField',
  UnknownParam: 'bogusParam',
  SymbolDescription: 'rp41SymbolKey',
  EmptyText: '',
  WhitespaceText: '   ',
  DeltaItemName: 'Harbor Token',
  DeltaItemOp: 'ItemAdd',
  HolderKindCharacter: 'character',
  SelectSnapshotSql: 'SELECT world_state_before_json FROM turns WHERE id = ?',
  CampaignsPrefix: '/api/campaigns/',
  RelationshipsSuffix: '/relationships',
  FacetsSuffix: '/facets',
  MilestonesSuffix: '/milestones',
  BrainAcceptInfix: '/brain/proposals/',
  BrainAcceptSuffix: '/accept',
  RestructurePreviewSuffix: '/world-state/restructure-relationships/preview',
  RestructureApplySuffix: '/world-state/restructure-relationships/apply',
  RestructureDismissSuffix: '/world-state/restructure-relationships/dismiss',
  Slash: '/',
  QueryMark: '?',
  Equals: '=',
  ParamFromKind: 'fromKind',
  ParamFromRef: 'fromRef',
  ParamIncludeFaded: 'includeFaded',
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  MethodDelete: 'DELETE',
  OriginHeader: 'Origin',
  CsrfHeader: 'X-Worlds-CSRF',
  ContentTypeHeader: 'Content-Type',
  JsonMime: 'application/json',
  CsrfStub: 'rp41-step2a-csrf-token',
  StubCampaignId: 'camp-stub-503',
  LoopbackHost: '127.0.0.1',
  HttpPrefix: 'http://',
  Colon: ':',
  PortZero: 0,
  Zero: 0,
  One: 1,
  Two: 2,
  DayTwo: 2,
  SceneThree: 3,
  TurnSeqFour: 4,
  BadNumber: 123,
  RateLimitApiMax: 100,
  RateLimitLlmMax: 1,
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusForbidden: 403,
  StatusNotFound: 404,
  StatusTooManyRequests: 429,
  StatusServiceUnavailable: 503,
  StringType: 'string',
});

describe('RP #41 Task 6 Step 2A: Relationships CRUD, Brain RelRoot Accept, and Restructure HTTP/API', () => {
  /**
   * @param {SqliteStore} store
   * @returns {void}
   */
  const configureModels = (store) => {
    const suite = RP41_TASK6_STEP2A_SUITE;
    store.updateSettings({
      pedantEnabled: false,
      models: {
        director: suite.LiveModel,
        composer: suite.LiveModel,
        main: suite.LiveModel,
        recurring: suite.LiveModel,
        scribe: suite.LiveModel,
        pedant: suite.LiveModel,
        muse: suite.LiveModel,
        bookPass: suite.LiveModel,
        brainRound: suite.LiveModel,
      },
    });
  };

  /**
   * @param {{url: string, csrfToken: string}} started
   * @returns {WorldsApi}
   */
  const createOriginApi = (started) => new WorldsApi({
    baseUrl: started.url,
    csrfToken: started.csrfToken,
    /**
     * @param {string} url
     * @param {RequestInit} [init]
     * @returns {Promise<Response>}
     */
    fetchImpl: (url, init = {}) => fetch(url, {
      ...init,
      headers: {
        [RP41_TASK6_STEP2A_SUITE.OriginHeader]: started.url,
        ...(init.headers ?? {}),
      },
    }),
  });

  /**
   * @param {{url: string, csrfToken: string}} started
   * @param {string} method
   * @param {string} pathName
   * @param {{body?: unknown, includeCsrf?: boolean}} [options]
   * @returns {Promise<{status: number, json: any}>}
   * @throws {Error}
   */
  const sendJsonRequest = async (started, method, pathName, { body = undefined, includeCsrf = true } = {}) => {
    const suite = RP41_TASK6_STEP2A_SUITE;
    const headers = {
      [suite.OriginHeader]: started.url,
      [suite.ContentTypeHeader]: suite.JsonMime,
    };
    if (includeCsrf) {
      headers[suite.CsrfHeader] = started.csrfToken;
    }
    const response = await fetch(`${started.url}${pathName}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, json: await response.json() };
  };

  it('accepts rel_root brain proposals with independent bond and temperature overrides and rejects invalid fields', async (testContext) => {
    const suite = RP41_TASK6_STEP2A_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    configureModels(store);
    const fakeCatalog = createFakeModelCatalog({ modelIds: [suite.LiveModel] });
    const { client } = createScriptedOpenRouterClient([], { store });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
    });
    store.setCampaignRelationshipsRestructuredAt(campaign.id, null);
    const lysandra = store.createCharacter(campaign.id, {
      slug: suite.LysandraSlug,
      name: suite.LysandraName,
      tier: CharacterTier.Main,
    });
    const frost = store.createCharacter(campaign.id, {
      slug: suite.FrostSlug,
      name: suite.FrostName,
      tier: CharacterTier.Main,
    });

    const createdRound = store.createBrainRound(campaign.id, {
      model: suite.LiveModel,
      toSeq: suite.One,
      characters: [
        { characterId: lysandra.id, fromSeq: suite.Zero, draft: false },
        { characterId: frost.id, fromSeq: suite.Zero, draft: false },
      ],
    });
    const [lysandraRow, frostRow] = createdRound.rows;
    store.startBrainRoundCharacter(lysandraRow.id);
    store.finishBrainRoundCharacter(lysandraRow.id, {
      readFromSeq: null,
      readToSeq: null,
      readTurns: suite.Zero,
      summarisedTurns: suite.Zero,
      skippedTurns: suite.Zero,
      droppedTags: suite.Zero,
      truncated: false,
      autoApply: false,
      spendId: null,
      repairSpendId: null,
      proposals: [
        {
          action: ProposalAction.RelRoot,
          entryId: null,
          kind: null,
          aboutName: frost.name,
          field: null,
          text: suite.InitialBond,
          payload: {
            toKind: EntityRefKind.Character,
            toRef: frost.id,
            toLabel: frost.name,
            bond: suite.InitialBond,
            temperature: suite.InitialTemp,
          },
        },
      ],
    });
    store.startBrainRoundCharacter(frostRow.id);
    store.finishBrainRoundCharacter(frostRow.id, {
      readFromSeq: null,
      readToSeq: null,
      readTurns: suite.Zero,
      summarisedTurns: suite.Zero,
      skippedTurns: suite.Zero,
      droppedTags: suite.Zero,
      truncated: false,
      autoApply: false,
      spendId: null,
      repairSpendId: null,
      proposals: [
        {
          action: ProposalAction.RelRoot,
          entryId: null,
          kind: null,
          aboutName: lysandra.name,
          field: null,
          text: suite.SecondBond,
          payload: {
            toKind: EntityRefKind.Character,
            toRef: lysandra.id,
            toLabel: lysandra.name,
            bond: suite.SecondBond,
            temperature: suite.SecondTemp,
          },
        },
      ],
    });
    store.endBrainRound(createdRound.round.id, RoundState.Done);

    const api = createOriginApi(started);
    const listedProposals = await api.listBrainProposals(campaign.id);
    const lysandraProposal = listedProposals.items.find((proposal) => proposal.characterId === lysandra.id);
    const frostProposal = listedProposals.items.find((proposal) => proposal.characterId === frost.id);
    assert.notEqual(lysandraProposal, undefined);
    assert.notEqual(frostProposal, undefined);

    const acceptOnePath = `${suite.CampaignsPrefix}${campaign.id}${suite.BrainAcceptInfix}${lysandraProposal.id}${suite.BrainAcceptSuffix}`;
    const badBond = await sendJsonRequest(started, suite.MethodPost, acceptOnePath, {
      body: { bond: suite.BadNumber },
    });
    assert.equal(badBond.status, suite.StatusBadRequest);

    const badTemp = await sendJsonRequest(started, suite.MethodPost, acceptOnePath, {
      body: { temperature: true },
    });
    assert.equal(badTemp.status, suite.StatusBadRequest);

    const unknownField = await sendJsonRequest(started, suite.MethodPost, acceptOnePath, {
      body: { [suite.UnknownKey]: suite.EditedBond },
    });
    assert.equal(unknownField.status, suite.StatusBadRequest);

    const acceptedOne = await api.acceptBrainProposal(campaign.id, lysandraProposal.id, {
      bond: suite.EditedBond,
      temperature: suite.EditedTemp,
    });
    assert.equal(acceptedOne.proposal.state, ProposalState.Accepted);
    assert.notEqual(acceptedOne.relationship, null);
    assert.equal(acceptedOne.relationship.bond, suite.EditedBond);
    assert.equal(acceptedOne.relationship.temperature, suite.EditedTemp);

    const acceptedTwo = await api.acceptBrainProposal(campaign.id, frostProposal.id, {
      bond: suite.SecondBond,
      temperature: suite.EmptyText,
    });
    assert.equal(acceptedTwo.proposal.state, ProposalState.Accepted);
    assert.equal(acceptedTwo.relationship.bond, suite.SecondBond);
    assert.equal(acceptedTwo.relationship.temperature, suite.EmptyText);
  });

  it('GET /relationships returns relationshipsRestructuredAt, nested facets/milestones, filters by fromKind/fromRef/includeFaded, and rejects invalid query params', async (testContext) => {
    const suite = RP41_TASK6_STEP2A_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    configureModels(store);
    const fakeCatalog = createFakeModelCatalog({ modelIds: [suite.LiveModel] });
    const { client } = createScriptedOpenRouterClient([], { store });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
    });
    store.setCampaignRelationshipsRestructuredAt(campaign.id, null);
    const lysandra = store.createCharacter(campaign.id, {
      slug: suite.LysandraSlug,
      name: suite.LysandraName,
      isPlayer: true,
    });
    const frost = store.createCharacter(campaign.id, {
      slug: suite.FrostSlug,
      name: suite.FrostName,
    });

    const relOne = store.worldState.upsertRelationship(campaign.id, {
      fromKind: EntityRefKind.Character,
      fromRef: lysandra.id,
      fromLabel: lysandra.name,
      toKind: EntityRefKind.Character,
      toRef: frost.id,
      toLabel: frost.name,
      bond: suite.InitialBond,
      temperature: suite.InitialTemp,
      visibility: WorldStateVisibility.Hidden,
    });
    store.worldState.upsertRelationship(campaign.id, {
      fromKind: EntityRefKind.Character,
      fromRef: frost.id,
      fromLabel: frost.name,
      toKind: EntityRefKind.Character,
      toRef: lysandra.id,
      toLabel: lysandra.name,
      bond: suite.SecondBond,
      visibility: WorldStateVisibility.Public,
    });
    const activeFacet = store.worldState.createFacet(campaign.id, relOne.id, {
      kind: RelationshipFacetKind.Trusts,
      strength: RelationshipFacetStrength.Deep,
      text: suite.FacetOneText,
      visibility: WorldStateVisibility.Hidden,
    });
    const fadedFacet = store.worldState.createFacet(campaign.id, relOne.id, {
      kind: RelationshipFacetKind.Resents,
      strength: RelationshipFacetStrength.Faint,
      text: suite.FacetTwoText,
      status: RelationshipFacetStatus.Faded,
      visibility: WorldStateVisibility.Hidden,
    });
    const milestone = store.worldState.createMilestone(campaign.id, relOne.id, {
      facetId: activeFacet.id,
      summary: suite.MilestoneOneSummary,
      weight: RelationshipMilestoneWeight.Core,
      visibility: WorldStateVisibility.Hidden,
    });

    const api = createOriginApi(started);
    const fullList = await api.listRelationships(campaign.id);
    assert.equal(fullList.relationshipsRestructuredAt, null);
    assert.equal(fullList.relationshipsTotal, suite.Two);
    const listedRelOne = fullList.relationships.find((item) => item.id === relOne.id);
    assert.equal(listedRelOne.facets.length, suite.Two);
    assert.equal(listedRelOne.facets.some((facet) => facet.id === fadedFacet.id), true);
    assert.equal(listedRelOne.milestones.length, suite.One);
    assert.equal(listedRelOne.milestones[suite.Zero].id, milestone.id);

    const filteredList = await api.listRelationships(campaign.id, {
      fromKind: EntityRefKind.Character,
      fromRef: lysandra.id,
      includeFaded: false,
    });
    assert.equal(filteredList.relationshipsTotal, suite.One);
    assert.equal(filteredList.relationships[suite.Zero].id, relOne.id);
    assert.equal(filteredList.relationships[suite.Zero].facets.length, suite.One);
    assert.equal(filteredList.relationships[suite.Zero].facets[suite.Zero].id, activeFacet.id);

    const filteredWithFaded = await api.listRelationships(campaign.id, {
      fromKind: EntityRefKind.Character,
      fromRef: lysandra.id,
      includeFaded: true,
    });
    assert.equal(filteredWithFaded.relationships[suite.Zero].facets.length, suite.Two);

    const relBasePath = `${suite.CampaignsPrefix}${campaign.id}${suite.RelationshipsSuffix}`;
    const badFromKind = await sendJsonRequest(
      started,
      suite.MethodGet,
      `${relBasePath}${suite.QueryMark}${suite.ParamFromKind}${suite.Equals}${suite.InvalidFromKind}`,
    );
    assert.equal(badFromKind.status, suite.StatusBadRequest);

    const badFromRef = await sendJsonRequest(
      started,
      suite.MethodGet,
      `${relBasePath}${suite.QueryMark}${suite.ParamFromRef}${suite.Equals}${encodeURIComponent(suite.WhitespaceText)}`,
    );
    assert.equal(badFromRef.status, suite.StatusBadRequest);

    const badIncludeFaded = await sendJsonRequest(
      started,
      suite.MethodGet,
      `${relBasePath}${suite.QueryMark}${suite.ParamIncludeFaded}${suite.Equals}${suite.InvalidIncludeFaded}`,
    );
    assert.equal(badIncludeFaded.status, suite.StatusBadRequest);

    const unknownQueryParam = await sendJsonRequest(
      started,
      suite.MethodGet,
      `${relBasePath}${suite.QueryMark}${suite.UnknownParam}${suite.Equals}${suite.One}`,
    );
    assert.equal(unknownQueryParam.status, suite.StatusBadRequest);

    store.setCampaignRelationshipsRestructuredAt(campaign.id, suite.RestructuredIso);
    const afterRestructure = await api.listRelationships(campaign.id);
    assert.equal(afterRestructure.relationshipsRestructuredAt, suite.RestructuredIso);
  });

  it('supports PATCH /relationships/:relId and full facet/milestone CRUD with CSRF, ownership checks, fading, and snapshot clearing', async (testContext) => {
    const suite = RP41_TASK6_STEP2A_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    configureModels(store);
    const fakeCatalog = createFakeModelCatalog({ modelIds: [suite.LiveModel] });
    const { client } = createScriptedOpenRouterClient([], { store });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    const inspectDb = new DatabaseSync(env.config.dbPath);
    testContext.after(async () => {
      inspectDb.close();
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
      sceneState: {
        sceneNumber: suite.One,
        day: suite.One,
        timeLabel: suite.TimeEvening,
        location: suite.LocationDock,
        sceneType: SceneType.Public,
        presentIds: [],
        remoteIds: [],
        activeWalkOns: [],
      },
    });
    const lysandra = store.createCharacter(campaign.id, {
      slug: suite.LysandraSlug,
      name: suite.LysandraName,
      isPlayer: true,
    });
    const frost = store.createCharacter(campaign.id, {
      slug: suite.FrostSlug,
      name: suite.FrostName,
    });
    const aria = store.createCharacter(campaign.id, {
      slug: suite.AriaSlug,
      name: suite.AriaName,
    });
    const sceneState = { ...campaign.sceneState, presentIds: [lysandra.id, frost.id, aria.id] };
    store.updateCampaign(campaign.id, { playerCharacterId: lysandra.id, sceneState });
    const committedTurn = store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: suite.UserTurnText,
        sceneNumber: suite.One,
        witnessIds: [lysandra.id, frost.id],
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: lysandra.id,
        speakerName: lysandra.name,
        text: suite.UserTurnText,
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: suite.AssistantTurnText,
        sceneNumber: suite.One,
        witnessIds: [lysandra.id, frost.id],
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Character,
          characterId: frost.id,
          speakerName: frost.name,
          text: suite.AssistantTurnText,
          witnessIds: [lysandra.id, frost.id],
        },
      ],
      nextSceneState: sceneState,
    });

    const relOne = store.worldState.upsertRelationship(campaign.id, {
      fromKind: EntityRefKind.Character,
      fromRef: lysandra.id,
      fromLabel: lysandra.name,
      toKind: EntityRefKind.Character,
      toRef: frost.id,
      toLabel: frost.name,
      bond: suite.InitialBond,
      temperature: suite.InitialTemp,
      visibility: WorldStateVisibility.Public,
      pinned: true,
      needsReview: true,
    });
    const relTwo = store.worldState.upsertRelationship(campaign.id, {
      fromKind: EntityRefKind.Character,
      fromRef: frost.id,
      fromLabel: frost.name,
      toKind: EntityRefKind.Character,
      toRef: aria.id,
      toLabel: aria.name,
      bond: suite.AriaBond,
      visibility: WorldStateVisibility.Hidden,
    });

    /**
     * @returns {void}
     */
    const seedTurnSnapshot = () => {
      store.worldState.applyStructuredDeltas(campaign.id, {
        snapshotTurnId: committedTurn.assistantTurn.id,
        deltas: [
          {
            type: suite.DeltaItemOp,
            name: suite.DeltaItemName,
            holderKind: suite.HolderKindCharacter,
            holderRef: lysandra.id,
            holderLabel: lysandra.name,
          },
        ],
        context: { characters: [lysandra, frost, aria], encounterNpcs: [], subjects: [] },
      });
      const snapshotRow = inspectDb.prepare(suite.SelectSnapshotSql).get(committedTurn.assistantTurn.id);
      assert.equal(typeof snapshotRow.world_state_before_json, suite.StringType);
    };

    /**
     * @returns {void}
     */
    const assertSnapshotCleared = () => {
      const snapshotRow = inspectDb.prepare(suite.SelectSnapshotSql).get(committedTurn.assistantTurn.id);
      assert.equal(snapshotRow.world_state_before_json, null);
    };

    const relOnePath = `${suite.CampaignsPrefix}${campaign.id}${suite.RelationshipsSuffix}${suite.Slash}${relOne.id}`;
    const relTwoPath = `${suite.CampaignsPrefix}${campaign.id}${suite.RelationshipsSuffix}${suite.Slash}${relTwo.id}`;
    const missingRelPath = `${suite.CampaignsPrefix}${campaign.id}${suite.RelationshipsSuffix}${suite.Slash}${suite.UnknownId}`;

    const noCsrfRelPatch = await sendJsonRequest(started, suite.MethodPatch, relOnePath, {
      body: { bond: suite.UpdatedBond },
      includeCsrf: false,
    });
    assert.equal(noCsrfRelPatch.status, suite.StatusForbidden);

    const emptyRelPatch = await sendJsonRequest(started, suite.MethodPatch, relOnePath, { body: {} });
    assert.equal(emptyRelPatch.status, suite.StatusBadRequest);

    const unknownRelPatch = await sendJsonRequest(started, suite.MethodPatch, relOnePath, {
      body: { [suite.UnknownKey]: suite.UpdatedBond },
    });
    assert.equal(unknownRelPatch.status, suite.StatusBadRequest);

    const badNeedsReviewPatch = await sendJsonRequest(started, suite.MethodPatch, relOnePath, {
      body: { needsReview: suite.One },
    });
    assert.equal(badNeedsReviewPatch.status, suite.StatusBadRequest);

    const missingRelPatch = await sendJsonRequest(started, suite.MethodPatch, missingRelPath, {
      body: { bond: suite.UpdatedBond },
    });
    assert.equal(missingRelPatch.status, suite.StatusNotFound);

    const api = createOriginApi(started);
    seedTurnSnapshot();
    const patchedRel = await api.updateRelationship(campaign.id, relOne.id, {
      bond: suite.UpdatedBond,
      temperature: suite.UpdatedTemp,
      visibility: WorldStateVisibility.Hidden,
      knowers: [lysandra.name],
      needsReview: false,
    });
    assert.equal(patchedRel.relationship.bond, suite.UpdatedBond);
    assert.equal(patchedRel.relationship.temperature, suite.UpdatedTemp);
    assert.equal(patchedRel.relationship.visibility, WorldStateVisibility.Hidden);
    assert.equal(patchedRel.relationship.pinned, true);
    assert.equal(patchedRel.relationship.needsReview, false);
    assert.equal(patchedRel.relationship.knowers.length, suite.One);
    assert.equal(patchedRel.relationship.knowers[suite.Zero].knowerRef, lysandra.id);
    assertSnapshotCleared();

    const noCsrfFacetPost = await sendJsonRequest(started, suite.MethodPost, `${relOnePath}${suite.FacetsSuffix}`, {
      body: { kind: RelationshipFacetKind.Trusts, text: suite.FacetOneText },
      includeCsrf: false,
    });
    assert.equal(noCsrfFacetPost.status, suite.StatusForbidden);

    const badFacetKind = await sendJsonRequest(started, suite.MethodPost, `${relOnePath}${suite.FacetsSuffix}`, {
      body: { kind: suite.InvalidFacetKind, text: suite.FacetOneText },
    });
    assert.equal(badFacetKind.status, suite.StatusBadRequest);

    seedTurnSnapshot();
    const createdFacet = await api.createRelationshipFacet(campaign.id, relOne.id, {
      kind: RelationshipFacetKind.Resents,
      strength: RelationshipFacetStrength.Deep,
      text: suite.FacetTwoText,
      visibility: WorldStateVisibility.Hidden,
      knowers: [lysandra.name],
      pinned: true,
    });
    assert.equal(createdFacet.facet.kind, RelationshipFacetKind.Resents);
    assert.equal(createdFacet.facet.strength, RelationshipFacetStrength.Deep);
    assert.equal(createdFacet.facet.pinned, true);
    assert.equal(createdFacet.facet.needsReview, false);
    assertSnapshotCleared();

    const crossRelFacetPatch = await sendJsonRequest(
      started,
      suite.MethodPatch,
      `${relTwoPath}${suite.FacetsSuffix}${suite.Slash}${createdFacet.facet.id}`,
      { body: { text: suite.FacetUpdatedText } },
    );
    assert.equal(crossRelFacetPatch.status, suite.StatusNotFound);

    const crossRelFacetDelete = await sendJsonRequest(
      started,
      suite.MethodDelete,
      `${relTwoPath}${suite.FacetsSuffix}${suite.Slash}${createdFacet.facet.id}`,
    );
    assert.equal(crossRelFacetDelete.status, suite.StatusNotFound);

    const emptyFacetPatch = await sendJsonRequest(
      started,
      suite.MethodPatch,
      `${relOnePath}${suite.FacetsSuffix}${suite.Slash}${createdFacet.facet.id}`,
      { body: {} },
    );
    assert.equal(emptyFacetPatch.status, suite.StatusBadRequest);

    const badFacetStatus = await sendJsonRequest(
      started,
      suite.MethodPatch,
      `${relOnePath}${suite.FacetsSuffix}${suite.Slash}${createdFacet.facet.id}`,
      { body: { status: suite.InvalidFacetStatus } },
    );
    assert.equal(badFacetStatus.status, suite.StatusBadRequest);

    seedTurnSnapshot();
    const fadedFacet = await api.updateRelationshipFacet(campaign.id, relOne.id, createdFacet.facet.id, {
      status: RelationshipFacetStatus.Faded,
      text: suite.FacetUpdatedText,
      needsReview: false,
    });
    assert.equal(fadedFacet.facet.status, RelationshipFacetStatus.Faded);
    assert.equal(fadedFacet.facet.text, suite.FacetUpdatedText);
    assertSnapshotCleared();

    seedTurnSnapshot();
    const deletedFacet = await api.deleteRelationshipFacet(campaign.id, relOne.id, createdFacet.facet.id);
    assert.deepEqual(deletedFacet, { deleted: true });
    assertSnapshotCleared();

    const relOneFacet = (await api.createRelationshipFacet(campaign.id, relOne.id, {
      kind: RelationshipFacetKind.Trusts,
      strength: RelationshipFacetStrength.Steady,
      text: suite.FacetOneText,
    })).facet;
    const relTwoFacet = (await api.createRelationshipFacet(campaign.id, relTwo.id, {
      kind: RelationshipFacetKind.Distrusts,
      strength: RelationshipFacetStrength.Steady,
      text: suite.FacetRelTwoText,
    })).facet;

    const noCsrfMilestonePost = await sendJsonRequest(
      started,
      suite.MethodPost,
      `${relOnePath}${suite.MilestonesSuffix}`,
      { body: { summary: suite.MilestoneOneSummary }, includeCsrf: false },
    );
    assert.equal(noCsrfMilestonePost.status, suite.StatusForbidden);

    const crossFacetMilestone = await sendJsonRequest(
      started,
      suite.MethodPost,
      `${relOnePath}${suite.MilestonesSuffix}`,
      { body: { summary: suite.MilestoneOneSummary, facetId: relTwoFacet.id } },
    );
    assert.equal(crossFacetMilestone.status, suite.StatusBadRequest);

    const missingFacetMilestone = await sendJsonRequest(
      started,
      suite.MethodPost,
      `${relOnePath}${suite.MilestonesSuffix}`,
      { body: { summary: suite.MilestoneOneSummary, facetId: suite.UnknownId } },
    );
    assert.equal(missingFacetMilestone.status, suite.StatusBadRequest);

    seedTurnSnapshot();
    const createdMilestone = await api.createRelationshipMilestone(campaign.id, relOne.id, {
      summary: suite.MilestoneOneSummary,
      weight: RelationshipMilestoneWeight.Core,
      facetId: relOneFacet.id,
      day: suite.DayTwo,
      sceneNumber: suite.SceneThree,
      turnSeq: suite.TurnSeqFour,
      visibility: WorldStateVisibility.Hidden,
      knowers: [lysandra.name],
      pinned: true,
    });
    assert.equal(createdMilestone.milestone.facetId, relOneFacet.id);
    assert.equal(createdMilestone.milestone.weight, RelationshipMilestoneWeight.Core);
    assert.equal(createdMilestone.milestone.day, suite.DayTwo);
    assert.equal(createdMilestone.milestone.sceneNumber, suite.SceneThree);
    assert.equal(createdMilestone.milestone.turnSeq, suite.TurnSeqFour);
    assert.equal(createdMilestone.milestone.pinned, true);
    assert.equal(createdMilestone.milestone.needsReview, false);
    assertSnapshotCleared();

    const crossRelMilestonePatch = await sendJsonRequest(
      started,
      suite.MethodPatch,
      `${relTwoPath}${suite.MilestonesSuffix}${suite.Slash}${createdMilestone.milestone.id}`,
      { body: { summary: suite.MilestoneUpdatedSummary } },
    );
    assert.equal(crossRelMilestonePatch.status, suite.StatusNotFound);

    const crossRelMilestoneDelete = await sendJsonRequest(
      started,
      suite.MethodDelete,
      `${relTwoPath}${suite.MilestonesSuffix}${suite.Slash}${createdMilestone.milestone.id}`,
    );
    assert.equal(crossRelMilestoneDelete.status, suite.StatusNotFound);

    const badLinkMilestonePatch = await sendJsonRequest(
      started,
      suite.MethodPatch,
      `${relOnePath}${suite.MilestonesSuffix}${suite.Slash}${createdMilestone.milestone.id}`,
      { body: { facetId: relTwoFacet.id } },
    );
    assert.equal(badLinkMilestonePatch.status, suite.StatusBadRequest);

    seedTurnSnapshot();
    const updatedMilestone = await api.updateRelationshipMilestone(
      campaign.id,
      relOne.id,
      createdMilestone.milestone.id,
      {
        summary: suite.MilestoneUpdatedSummary,
        weight: RelationshipMilestoneWeight.Notable,
        facetId: null,
        needsReview: false,
      },
    );
    assert.equal(updatedMilestone.milestone.summary, suite.MilestoneUpdatedSummary);
    assert.equal(updatedMilestone.milestone.weight, RelationshipMilestoneWeight.Notable);
    assert.equal(updatedMilestone.milestone.facetId, null);
    assertSnapshotCleared();

    seedTurnSnapshot();
    const deletedMilestone = await api.deleteRelationshipMilestone(
      campaign.id,
      relOne.id,
      createdMilestone.milestone.id,
    );
    assert.deepEqual(deletedMilestone, { deleted: true });
    assertSnapshotCleared();
  });

  it('handles restructure-relationships preview (SSE + JSON), apply, dismiss, Llm rate limit, and 503 when unavailable', async (testContext) => {
    const suite = RP41_TASK6_STEP2A_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    configureModels(store);
    const fakeCatalog = createFakeModelCatalog({ modelIds: [suite.LiveModel] });

    const restructureReply = JSON.stringify({
      pairs: [
        {
          code: suite.RelCodeOne,
          bond: suite.RestructureBond,
          temperature: suite.RestructureTemp,
          facets: [
            {
              kind: RelationshipFacetKind.Trusts,
              strength: RelationshipFacetStrength.Deep,
              text: suite.RestructureFacetText,
              visibility: WorldStateVisibility.Hidden,
              pinned: false,
            },
          ],
          milestones: [
            {
              summary: suite.RestructureMilestoneSummary,
              weight: RelationshipMilestoneWeight.Core,
              visibility: WorldStateVisibility.Hidden,
              pinned: false,
              facetIndex: suite.Zero,
            },
          ],
        },
      ],
      warnings: [],
    });
    const { client } = createScriptedOpenRouterClient(
      [
        { text: restructureReply },
        { text: restructureReply },
      ],
      { store },
    );

    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    testContext.after(async () => {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const campaignOne = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
    });
    store.setCampaignRelationshipsRestructuredAt(campaignOne.id, null);
    const campaignTwo = store.createCampaign({
      title: suite.CampaignTwoTitle,
      campaignType: CampaignType.Ensemble,
    });
    store.setCampaignRelationshipsRestructuredAt(campaignTwo.id, null);
    const lysandra = store.createCharacter(campaignOne.id, {
      slug: suite.LysandraSlug,
      name: suite.LysandraName,
      isPlayer: true,
    });
    const frost = store.createCharacter(campaignOne.id, {
      slug: suite.FrostSlug,
      name: suite.FrostName,
    });
    store.worldState.upsertRelationship(campaignOne.id, {
      fromKind: EntityRefKind.Character,
      fromRef: lysandra.id,
      fromLabel: lysandra.name,
      toKind: EntityRefKind.Character,
      toRef: frost.id,
      toLabel: frost.name,
      bond: suite.InitialBond,
      temperature: suite.InitialTemp,
      visibility: WorldStateVisibility.Hidden,
    });

    const api = createOriginApi(started);
    await assert.rejects(
      () => api.previewRelationshipRestructureStream(campaignOne.id, { [suite.UnknownKey]: true }),
      TypeError,
    );
    await assert.rejects(
      () => api.previewRelationshipRestructureStream(campaignOne.id, { [Symbol(suite.SymbolDescription)]: true }),
      TypeError,
    );

    const progressEvents = [];
    const streamed = await api.previewRelationshipRestructureStream(campaignOne.id, {
      /**
       * @param {object} progressData
       * @returns {void}
       */
      onProgress: (progressData) => {
        progressEvents.push(progressData);
      },
    });
    assert.equal(progressEvents.length >= suite.Two, true);
    assert.equal(streamed.preview.alreadyRestructured, false);
    assert.equal(streamed.preview.pairs.length, suite.One);
    assert.equal(streamed.preview.pairs[suite.Zero].code, suite.RelCodeOne);

    const jsonFallback = await sendJsonRequest(
      started,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${campaignOne.id}${suite.RestructurePreviewSuffix}`,
      { body: {} },
    );
    assert.equal(jsonFallback.status, suite.StatusOk);
    assert.equal(jsonFallback.json.preview.pairs.length, suite.One);

    const applyPairs = streamed.preview.pairs.map((pair) => ({
      code: pair.code,
      skip: pair.skip,
      bond: pair.bond,
      temperature: pair.temperature,
      facets: pair.facets,
      milestones: pair.milestones,
    }));

    const badApply = await sendJsonRequest(
      started,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${campaignOne.id}${suite.RestructureApplySuffix}`,
      { body: { pairs: applyPairs, [suite.UnknownKey]: true } },
    );
    assert.equal(badApply.status, suite.StatusBadRequest);

    const applied = await api.applyRelationshipRestructure(campaignOne.id, {
      pairs: applyPairs,
    });
    assert.equal(applied.result.pairsUpdated, suite.One);
    assert.equal(applied.result.facetsCreated, suite.One);
    assert.equal(applied.result.milestonesCreated, suite.One);
    assert.equal(typeof applied.campaign.relationshipsRestructuredAt, suite.StringType);

    const dismissed = await api.dismissRelationshipRestructure(campaignTwo.id);
    assert.equal(dismissed.dismissed, true);
    assert.equal(typeof dismissed.campaign.relationshipsRestructuredAt, suite.StringType);

    const limitedRouter = new Router({
      config: env.config,
      store,
      client,
      scribeService: new ScribeService({ store }),
      pedantService: {},
      museService: {},
      brainRoundService: { plan() {}, run() {}, status() {} },
      turnEngine: {
        isInFlight() {
          return false;
        },
        async awaitBookkeeping() {},
      },
      rateLimiter: new RateLimiter({
        apiLimit: suite.RateLimitApiMax,
        llmLimit: suite.RateLimitLlmMax,
      }),
      publicDir: env.publicDir,
      csrfToken: suite.CsrfStub,
      port: suite.PortZero,
      modelCatalog: fakeCatalog.catalog,
      modelAvailability: {
        checkSlotChanges() {},
        checkOverrideChange() {},
        blockingMessage() {
          return null;
        },
      },
    });
    const limitedServer = http.createServer((req, res) => {
      void limitedRouter.handle(req, res);
    });
    await new Promise((resolve) => {
      limitedServer.listen(suite.PortZero, suite.LoopbackHost, resolve);
    });
    const limitedPort = limitedServer.address().port;
    limitedRouter.setPort(limitedPort);
    const limitedStarted = {
      url: `${suite.HttpPrefix}${suite.LoopbackHost}${suite.Colon}${limitedPort}`,
      csrfToken: suite.CsrfStub,
    };
    testContext.after(async () => {
      await new Promise((resolve) => limitedServer.close(resolve));
    });

    const firstPreview = await sendJsonRequest(
      limitedStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${campaignOne.id}${suite.RestructurePreviewSuffix}`,
      { body: {} },
    );
    assert.equal(firstPreview.status, suite.StatusOk);
    const rateLimitedPreview = await sendJsonRequest(
      limitedStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${campaignOne.id}${suite.RestructurePreviewSuffix}`,
      { body: {} },
    );
    assert.equal(rateLimitedPreview.status, suite.StatusTooManyRequests);

    const unavailableRouter = new Router({
      config: env.config,
      store: {
        getCampaign(targetId) {
          return targetId === suite.StubCampaignId
            ? { id: suite.StubCampaignId, campaignType: CampaignType.Ensemble }
            : null;
        },
      },
      scribeService: {},
      pedantService: {},
      museService: {},
      brainRoundService: { plan() {}, run() {}, status() {} },
      turnEngine: {
        isInFlight() {
          return false;
        },
      },
      publicDir: env.publicDir,
      csrfToken: suite.CsrfStub,
      port: suite.PortZero,
      modelCatalog: fakeCatalog.catalog,
      modelAvailability: {
        checkSlotChanges() {},
        checkOverrideChange() {},
        blockingMessage() {
          return null;
        },
      },
    });
    const unavailableServer = http.createServer((req, res) => {
      void unavailableRouter.handle(req, res);
    });
    await new Promise((resolve) => {
      unavailableServer.listen(suite.PortZero, suite.LoopbackHost, resolve);
    });
    const unavailablePort = unavailableServer.address().port;
    unavailableRouter.setPort(unavailablePort);
    const unavailableStarted = {
      url: `${suite.HttpPrefix}${suite.LoopbackHost}${suite.Colon}${unavailablePort}`,
      csrfToken: suite.CsrfStub,
    };
    testContext.after(async () => {
      await new Promise((resolve) => unavailableServer.close(resolve));
    });

    const preview503 = await sendJsonRequest(
      unavailableStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${suite.StubCampaignId}${suite.RestructurePreviewSuffix}`,
      { body: {} },
    );
    assert.equal(preview503.status, suite.StatusServiceUnavailable);

    const apply503 = await sendJsonRequest(
      unavailableStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${suite.StubCampaignId}${suite.RestructureApplySuffix}`,
      { body: { pairs: [] } },
    );
    assert.equal(apply503.status, suite.StatusServiceUnavailable);

    const dismiss503 = await sendJsonRequest(
      unavailableStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${suite.StubCampaignId}${suite.RestructureDismissSuffix}`,
      { body: {} },
    );
    assert.equal(dismiss503.status, suite.StatusServiceUnavailable);
  });

  it('Task 6 Fix Round 1 H2: POST /brain/proposals/:id/accept, /accept-all, and /drop acquire exclusive campaign lock and await bookkeeping', async (testContext) => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      StatusOk: 200,
      StatusConflict: 409,
      PortZero: 0,
      LoopbackHost: '127.0.0.1',
      HttpPrefix: 'http://',
      Colon: ':',
      CsrfStub: 'rp41-fix1-h2-csrf',
      MethodPost: 'POST',
      CampaignsPrefix: '/api/campaigns/',
      BrainProposalsPrefix: '/brain/proposals/',
      AcceptSuffix: '/accept',
      DropSuffix: '/drop',
      AcceptAllSuffix: '/brain/proposals/accept-all',
      CampaignTitle: 'H2 Lock Coordination',
      PlayerSlug: 'frost',
      PlayerName: 'Frost',
      LizeSlug: 'lize',
      LizeName: 'Lize',
      BondOne: 'Guarded respect across the watch.',
      BondTwo: 'Quiet trust after the storm.',
      BondThree: 'Unspoken rivalry over the ledger.',
      TargetOne: 'Warden Garrow',
      TargetTwo: 'Old Morwen',
      BrainModel: 'openrouter/test-brain',
    });

    const env = createTempEnvironment({ envApiKey: RP41_TASK6_STEP2A_SUITE.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const fakeCatalog = createFakeModelCatalog();
    testContext.after(() => {
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    });

    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      campaignType: CampaignType.Ensemble,
    });
    const player = store.createCharacter(campaign.id, {
      slug: suite.PlayerSlug,
      name: suite.PlayerName,
      isPlayer: true,
    });
    const lize = store.createCharacter(campaign.id, {
      slug: suite.LizeSlug,
      name: suite.LizeName,
      isPlayer: false,
    });
    store.updateCampaign(campaign.id, { playerCharacterId: player.id });

    const round = store.createBrainRound(campaign.id, {
      model: suite.BrainModel,
      toSeq: suite.Two,
      characters: [{ characterId: lize.id, fromSeq: suite.One, draft: false }],
    });
    const roundRowId = round.rows[suite.Zero].id;
    store.startBrainRoundCharacter(roundRowId);
    store.finishBrainRoundCharacter(roundRowId, {
      proposals: [
        {
          action: ProposalAction.RelRoot,
          entryId: null,
          kind: null,
          aboutName: player.name,
          field: null,
          text: suite.BondOne,
          payload: {
            toKind: EntityRefKind.Character,
            toRef: player.id,
            toLabel: player.name,
            bond: suite.BondOne,
          },
        },
        {
          action: ProposalAction.RelRoot,
          entryId: null,
          kind: null,
          aboutName: suite.TargetOne,
          field: null,
          text: suite.BondTwo,
          payload: {
            toKind: EntityRefKind.Subject,
            toRef: suite.TargetOne,
            toLabel: suite.TargetOne,
            bond: suite.BondTwo,
          },
        },
        {
          action: ProposalAction.RelRoot,
          entryId: null,
          kind: null,
          aboutName: suite.TargetTwo,
          field: null,
          text: suite.BondThree,
          payload: {
            toKind: EntityRefKind.Subject,
            toRef: suite.TargetTwo,
            toLabel: suite.TargetTwo,
            bond: suite.BondThree,
          },
        },
      ],
      readFromSeq: suite.One,
      readToSeq: suite.Two,
      readTurns: suite.Two,
      summarisedTurns: suite.Zero,
      skippedTurns: suite.Zero,
      droppedTags: suite.Zero,
      truncated: false,
      spendId: null,
    });
    store.endBrainRound(round.round.id, RoundState.Done);
    const pendingProposals = store.listPendingBrainProposals(campaign.id).items;
    assert.equal(pendingProposals.length, suite.Three);

    let currentGate = null;
    let enteredGate = null;
    const awaitedCampaignIds = [];

    /**
     * @returns {{entered: Promise<void>, release: () => void}}
     */
    const armBookkeepingGate = () => {
      let releaseFn;
      let enterFn;
      const entered = new Promise((resolve) => {
        enterFn = resolve;
      });
      const gatePromise = new Promise((resolve) => {
        releaseFn = resolve;
      });
      currentGate = gatePromise;
      enteredGate = enterFn;
      return {
        entered,
        release: () => {
          releaseFn();
        },
      };
    };

    const lockedRouter = new Router({
      config: env.config,
      store,
      scribeService: {},
      pedantService: {},
      museService: {},
      brainRoundService: { plan() {}, run() {}, status() {} },
      turnEngine: {
        isInFlight() {
          return false;
        },
        async awaitBookkeeping(targetCampaignId) {
          awaitedCampaignIds.push(targetCampaignId);
          if (enteredGate !== null) {
            enteredGate();
          }
          if (currentGate !== null) {
            await currentGate;
          }
        },
      },
      publicDir: env.publicDir,
      csrfToken: suite.CsrfStub,
      port: suite.PortZero,
      modelCatalog: fakeCatalog.catalog,
      modelAvailability: {
        checkSlotChanges() {},
        checkOverrideChange() {},
        blockingMessage() {
          return null;
        },
      },
    });
    const lockedServer = http.createServer((req, res) => {
      void lockedRouter.handle(req, res);
    });
    await new Promise((resolve) => {
      lockedServer.listen(suite.PortZero, suite.LoopbackHost, resolve);
    });
    const lockedPort = lockedServer.address().port;
    lockedRouter.setPort(lockedPort);
    const lockedStarted = {
      url: `${suite.HttpPrefix}${suite.LoopbackHost}${suite.Colon}${lockedPort}`,
      csrfToken: suite.CsrfStub,
    };
    testContext.after(async () => {
      await new Promise((resolve) => lockedServer.close(resolve));
    });

    const [firstProp, secondProp, thirdProp] = pendingProposals;

    const gateAccept = armBookkeepingGate();
    const acceptPromise = sendJsonRequest(
      lockedStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${campaign.id}${suite.BrainProposalsPrefix}${firstProp.id}${suite.AcceptSuffix}`,
      { body: {} },
    );
    await gateAccept.entered;
    assert.equal(store.listPendingBrainProposals(campaign.id).items.length, suite.Three);
    const conflictDuringAccept = await sendJsonRequest(
      lockedStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${campaign.id}${suite.BrainProposalsPrefix}${secondProp.id}${suite.DropSuffix}`,
      { body: {} },
    );
    assert.equal(conflictDuringAccept.status, suite.StatusConflict);
    gateAccept.release();
    const acceptRes = await acceptPromise;
    assert.equal(acceptRes.status, suite.StatusOk);
    assert.equal(store.listPendingBrainProposals(campaign.id).items.length, suite.Two);

    const gateDrop = armBookkeepingGate();
    const dropPromise = sendJsonRequest(
      lockedStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${campaign.id}${suite.BrainProposalsPrefix}${secondProp.id}${suite.DropSuffix}`,
      { body: {} },
    );
    await gateDrop.entered;
    assert.equal(store.listPendingBrainProposals(campaign.id).items.length, suite.Two);
    const conflictDuringDrop = await sendJsonRequest(
      lockedStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${campaign.id}${suite.AcceptAllSuffix}`,
      { body: { proposalIds: [thirdProp.id] } },
    );
    assert.equal(conflictDuringDrop.status, suite.StatusConflict);
    gateDrop.release();
    const dropRes = await dropPromise;
    assert.equal(dropRes.status, suite.StatusOk);
    assert.equal(store.listPendingBrainProposals(campaign.id).items.length, suite.One);

    const gateAcceptAll = armBookkeepingGate();
    const acceptAllPromise = sendJsonRequest(
      lockedStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${campaign.id}${suite.AcceptAllSuffix}`,
      { body: { proposalIds: [thirdProp.id] } },
    );
    await gateAcceptAll.entered;
    assert.equal(store.listPendingBrainProposals(campaign.id).items.length, suite.One);
    const conflictDuringAcceptAll = await sendJsonRequest(
      lockedStarted,
      suite.MethodPost,
      `${suite.CampaignsPrefix}${campaign.id}${suite.BrainProposalsPrefix}${thirdProp.id}${suite.AcceptSuffix}`,
      { body: {} },
    );
    assert.equal(conflictDuringAcceptAll.status, suite.StatusConflict);
    gateAcceptAll.release();
    const acceptAllRes = await acceptAllPromise;
    assert.equal(acceptAllRes.status, suite.StatusOk);
    assert.equal(store.listPendingBrainProposals(campaign.id).items.length, suite.Zero);
    assert.deepEqual(awaitedCampaignIds, [campaign.id, campaign.id, campaign.id]);
  });
});

describe('Director initiative HTTP routes (POST, wizard, PATCH)', () => {
  const suite = Object.freeze({
    ApiKey: 'sk-test-director-initiative-http',
    CampaignsPath: '/api/campaigns',
    WizardPath: '/api/campaigns/from-wizard',
    MethodPost: 'POST',
    MethodPatch: 'PATCH',
    OriginHeader: 'origin',
    CsrfHeader: 'x-worlds-csrf',
    ContentTypeHeader: 'content-type',
    JsonMime: 'application/json',
    StatusOk: 200,
    StatusCreated: 201,
    StatusBadRequest: 400,
    TitleDefault: 'Initiative Default Campaign',
    TitlePull: 'Echoes of Eldoria',
    TitleWizard: 'Wizard Initiative Campaign',
    InvalidInitiative: 'force_plot',
    Slash: '/',
  });

  it('persists directorInitiative on POST, wizard POST, and PATCH, defaulting to balanced and returning 400 on invalid values', async () => {
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    let store = null;
    let server = null;
    try {
      store = new SqliteStore(env.config.dbPath);
      const { client } = createScriptedOpenRouterClient([], {
        store,
        apiKeyProvider: () => suite.ApiKey,
      });
      server = await WorldsServer.create({
        config: env.config,
        store,
        client,
        publicDir: env.publicDir,
      });
      const started = await server.start();
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };

      const defaultRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ title: suite.TitleDefault }),
      });
      assert.equal(defaultRes.status, suite.StatusCreated);
      assert.equal((await defaultRes.json()).directorInitiative, DirectorInitiative.Balanced);

      const pullRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.TitlePull,
          directorInitiative: DirectorInitiative.PullThePlot,
        }),
      });
      assert.equal(pullRes.status, suite.StatusCreated);
      const pullBody = await pullRes.json();
      assert.equal(pullBody.directorInitiative, DirectorInitiative.PullThePlot);

      const badCreateRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.TitlePull,
          directorInitiative: suite.InvalidInitiative,
        }),
      });
      assert.equal(badCreateRes.status, suite.StatusBadRequest);

      const wizardRes = await fetch(`${started.url}${suite.WizardPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.TitleWizard,
          directorInitiative: DirectorInitiative.WaitForPlayer,
        }),
      });
      assert.equal(wizardRes.status, suite.StatusCreated);
      assert.equal((await wizardRes.json()).campaign.directorInitiative, DirectorInitiative.WaitForPlayer);

      const badWizardRes = await fetch(`${started.url}${suite.WizardPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.TitleWizard,
          directorInitiative: suite.InvalidInitiative,
        }),
      });
      assert.equal(badWizardRes.status, suite.StatusBadRequest);

      const campaignUrl = `${started.url}${suite.CampaignsPath}${suite.Slash}${pullBody.id}`;
      const patchWaitRes = await fetch(campaignUrl, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ directorInitiative: DirectorInitiative.WaitForPlayer }),
      });
      assert.equal(patchWaitRes.status, suite.StatusOk);
      assert.equal((await patchWaitRes.json()).directorInitiative, DirectorInitiative.WaitForPlayer);

      const badPatchRes = await fetch(campaignUrl, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ directorInitiative: suite.InvalidInitiative }),
      });
      assert.equal(badPatchRes.status, suite.StatusBadRequest);
      assert.equal(store.getCampaign(pullBody.id).directorInitiative, DirectorInitiative.WaitForPlayer);
    } finally {
      if (server !== null) {
        await server.stop();
      }
      if (store !== null) {
        store.close();
      }
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const STORY_REMINDER_HTTP_SUITE = Object.freeze({
  SuiteTitle: 'Story Reminder HTTP route (/muse/remind) and WorldsApi.museRemind',
  ApiKey: 'sk-test-story-reminder-http',
  LiveModel: 'openrouter/reminder-live',
  DeadMuseModel: 'openrouter/reminder-dead-muse',
  FakeProviderName: 'reminder-provider',
  LoopbackHost: '127.0.0.1',
  HttpPrefix: 'http://',
  Colon: ':',
  PortZero: 0,
  CsrfStub: 'reminder-http-csrf-token',
  OriginHeader: 'origin',
  CsrfHeader: 'x-worlds-csrf',
  ContentTypeHeader: 'content-type',
  JsonMime: 'application/json',
  MethodGet: 'GET',
  MethodPost: 'POST',
  CampaignsPrefix: '/api/campaigns/',
  CampaignsPath: '/api/campaigns',
  RemindSuffix: '/muse/remind',
  DiscussSuffix: '/muse/discuss',
  TurnsSuffix: '/turns',
  FlashbackStartSuffix: '/flashback/start',
  MissingCampaignId: 'missing-reminder-campaign-id',
  StubCampaignId: 'stub-reminder-campaign-id',
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusNotFound: 404,
  StatusMethodNotAllowed: 405,
  StatusConflict: 409,
  StatusTooManyRequests: 429,
  StatusServiceUnavailable: 503,
  One: 1,
  Two: 2,
  RateLimitApiMax: 50,
  RateLimitLlmMax: 1,
  EnsembleTitle: 'Harbor Fog Chronicles',
  SoloTitle: 'Solo Lantern Ledger',
  Premise: 'A sealed ledger vanishes from the harbor customs house.',
  SecretPremise: 'Captain Vane forged the customs seal himself.',
  PlayerSlug: 'mira',
  PlayerName: 'Mira',
  NpcSlug: 'kestrel',
  NpcName: 'Kestrel',
  GlossaryTerm: 'Ash Lantern',
  GlossaryDefinition: 'A brass harbor lamp that burns cold blue near salt wards.',
  GlossarySecretNotes: 'Hidden inside its base is Captain Vane\'s duplicate customs stamp.',
  TurnRawText: 'Mira holds up the Ash Lantern beside the dock pilings.',
  TurnBeatText: 'The Ash Lantern flares cold blue beside the dock pilings.',
  SoloTurnText: 'Mira checks the Ash Lantern near the customs archway.',
  FlashbackEra: 'Three winters ago',
  FlashbackLocation: 'Customs Cellar',
  FlashbackQuoteText: 'Kestrel hides the brass stamp beneath the cellar floorboards.',
  QuestionWhatIsLantern: 'What is the Ash Lantern?',
  QuestionWhoHidStamp: 'What is happening in this flashback?',
  DiscussQuestion: 'What should happen next?',
  PlanReply: '<glossary></glossary>\n<subjects></subjects>\n<world_state></world_state>\n<threads></threads>\n<hooks></hooks>\n<search_terms>Ash Lantern</search_terms>',
  AnswerSpoilerFree: '<answer>The Ash Lantern is a brass harbor lamp that burns cold blue near salt wards, seen in #2.</answer>',
  ExpectedSpoilerFreeText: 'The Ash Lantern is a brass harbor lamp that burns cold blue near salt wards, seen in #2.',
  AnswerWithSecrets: '<answer>Hidden inside the Ash Lantern base is Captain Vane\'s duplicate customs stamp, tied to #2.</answer>',
  ExpectedSecretsText: 'Hidden inside the Ash Lantern base is Captain Vane\'s duplicate customs stamp, tied to #2.',
  AnswerFlashback: '<answer>Kestrel is concealing a brass stamp in the cellar.</answer>',
  ExpectedFlashbackText: 'Kestrel is concealing a brass stamp in the cellar.',
  AnswerSolo: '<answer>The Ash Lantern was inspected near the customs archway in #2.</answer>',
  ExpectedSoloText: 'The Ash Lantern was inspected near the customs archway in #2.',
  DirectorContinueReply: [
    '<duration>short</duration>',
    '<busy>sparse</busy>',
    '<setting>outdoors</setting>',
    '<situation>Fog drifts over the dock.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>Describe the fog over the dock.</narrator>',
    '<style>none</style>',
  ].join('\n'),
  NarratorContinueLine: 'Salt mist rolls past the customs archway as the tide turns.',
  BadServiceString: 'not-a-service',
  InvalidBoolString: 'true',
  InvalidExchangesString: 'nope',
  UnknownKeyName: 'unexpected',
  UnknownSymbolDescription: 'reminder-unknown-symbol',
  EmptyText: '   ',
  NonPlainOptionValue: 'not-an-object',
  QuoteTurnSeqKey: 'turnSeq',
  QuoteTurnSeqValue: 1,
  UnavailableErrorMessage: 'Story reminder service is not available.',
  BadServiceErrorPattern: /storyReminderService/,
});

describe(STORY_REMINDER_HTTP_SUITE.SuiteTitle, () => {
  it('rejects invalid storyReminderService in Router constructor and returns 503 when omitted', async () => {
    const suite = STORY_REMINDER_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const fakeCatalog = createFakeModelCatalog({ modelIds: [suite.LiveModel] });
    /**
     * @param {unknown} storyReminderService
     * @returns {object}
     * @throws {TypeError | RangeError}
     */
    const buildRouter = (storyReminderService) => new Router({
      config: env.config,
      store: {
        /**
         * @param {string} targetId
         * @returns {object | null}
         */
        getCampaign(targetId) {
          return targetId === suite.StubCampaignId
            ? { id: suite.StubCampaignId, campaignType: CampaignType.Ensemble }
            : null;
        },
      },
      scribeService: {},
      pedantService: {},
      museService: {},
      storyReminderService,
      brainRoundService: {
        /**
         * @returns {void}
         */
        plan() {},
        /**
         * @returns {void}
         */
        run() {},
        /**
         * @returns {void}
         */
        status() {},
      },
      turnEngine: {
        /**
         * @returns {boolean}
         */
        isInFlight() {
          return false;
        },
      },
      publicDir: env.publicDir,
      csrfToken: suite.CsrfStub,
      port: suite.PortZero,
      modelCatalog: fakeCatalog.catalog,
      modelAvailability: {
        /**
         * @returns {void}
         */
        checkSlotChanges() {},
        /**
         * @returns {void}
         */
        checkOverrideChange() {},
        /**
         * @returns {null}
         */
        blockingMessage() {
          return null;
        },
      },
    });

    let server = null;
    try {
      assert.throws(() => buildRouter(suite.BadServiceString), {
        name: TypeError.name,
        message: suite.BadServiceErrorPattern,
      });
      assert.throws(() => buildRouter([]), {
        name: TypeError.name,
        message: suite.BadServiceErrorPattern,
      });
      assert.throws(() => buildRouter({}), {
        name: TypeError.name,
        message: suite.BadServiceErrorPattern,
      });

      const router = buildRouter(null);
      server = http.createServer((request, response) => {
        void router.handle(request, response);
      });
      await new Promise((resolve) => {
        server.listen(suite.PortZero, suite.LoopbackHost, resolve);
      });
      const boundPort = server.address().port;
      router.setPort(boundPort);
      const originUrl = `${suite.HttpPrefix}${suite.LoopbackHost}${suite.Colon}${boundPort}`;
      const response = await fetch(`${originUrl}${suite.CampaignsPrefix}${suite.StubCampaignId}${suite.RemindSuffix}`, {
        method: suite.MethodPost,
        headers: {
          [suite.OriginHeader]: originUrl,
          [suite.CsrfHeader]: suite.CsrfStub,
          [suite.ContentTypeHeader]: suite.JsonMime,
        },
        body: JSON.stringify({ question: suite.QuestionWhatIsLantern }),
      });
      assert.equal(response.status, suite.StatusServiceUnavailable);
      const payload = await response.json();
      assert.equal(payload.error, suite.UnavailableErrorMessage);
    } finally {
      if (server !== null) {
        await new Promise((resolve) => server.close(resolve));
      }
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });

  it('validates method/body/campaign, enforces dead-muse 409 without blocking turns, allows NPC-only flashbacks, serves Ensemble & Solo 200, and wires WorldsApi.museRemind', async () => {
    const suite = STORY_REMINDER_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    let store = null;
    let server = null;
    try {
      store = new SqliteStore(env.config.dbPath);
      const catalogRecord = createFakeModelCatalog({
        modelIds: [suite.LiveModel, suite.DeadMuseModel],
        configuredIds: [suite.LiveModel, suite.DeadMuseModel],
        /**
         * @param {string} modelId
         * @returns {Response}
         */
        answerProvider: (modelId) => {
          const endpoints = modelId === suite.LiveModel ? [{ name: suite.FakeProviderName }] : [];
          return new Response(JSON.stringify({ data: { endpoints } }), {
            status: suite.StatusOk,
            headers: { [suite.ContentTypeHeader]: suite.JsonMime },
          });
        },
      });
      await catalogRecord.catalog.listModels();

      const { client } = createScriptedOpenRouterClient([
        { text: suite.PlanReply },
        { text: suite.AnswerSpoilerFree },
        { text: suite.PlanReply },
        { text: suite.AnswerWithSecrets },
        { text: suite.PlanReply },
        { text: suite.AnswerSolo },
        { text: suite.PlanReply },
        { text: suite.AnswerFlashback },
        { text: suite.DirectorContinueReply },
        { type: STREAM_HANDLER_TYPE, text: suite.NarratorContinueLine },
      ], { store, apiKeyProvider: () => suite.ApiKey });

      server = await WorldsServer.create({
        config: env.config,
        store,
        client,
        publicDir: env.publicDir,
        modelCatalog: catalogRecord.catalog,
      });
      const started = await server.start();
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };

      store.updateSettings({
        pedantEnabled: false,
        models: {
          director: suite.LiveModel,
          composer: suite.LiveModel,
          main: suite.LiveModel,
          recurring: suite.LiveModel,
          scribe: suite.LiveModel,
          pedant: suite.LiveModel,
          muse: suite.LiveModel,
          bookPass: suite.LiveModel,
          brainRound: suite.LiveModel,
        },
      });

      const ensemble = store.createCampaign({
        title: suite.EnsembleTitle,
        campaignType: CampaignType.Ensemble,
        premise: suite.Premise,
        secretPremise: suite.SecretPremise,
      });
      const mira = store.createCharacter(ensemble.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const kestrel = store.createCharacter(ensemble.id, {
        slug: suite.NpcSlug,
        name: suite.NpcName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Amber,
      });
      store.updateCampaign(ensemble.id, { playerCharacterId: mira.id });
      store.createGlossaryEntry(ensemble.id, {
        term: suite.GlossaryTerm,
        category: LoreCategory.Item,
        definition: suite.GlossaryDefinition,
        secretNotes: suite.GlossarySecretNotes,
      });
      const ensemblePair = store.commitTurnPair({
        campaignId: ensemble.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnRawText,
          sceneNumber: suite.One,
          witnessIds: [mira.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: mira.id,
          speakerName: mira.name,
          text: suite.TurnRawText,
          witnessIds: [mira.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnBeatText,
          sceneNumber: suite.One,
          witnessIds: [mira.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: suite.TurnBeatText,
            witnessIds: [mira.id],
          },
        ],
        nextSceneState: ensemble.sceneState,
      });

      const solo = store.createCampaign({
        title: suite.SoloTitle,
        campaignType: CampaignType.Solo,
        premise: suite.Premise,
      });
      const soloMira = store.createCharacter(solo.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      store.updateCampaign(solo.id, { playerCharacterId: soloMira.id });
      const soloPair = store.commitTurnPair({
        campaignId: solo.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.SoloTurnText,
          sceneNumber: suite.One,
          witnessIds: [soloMira.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: soloMira.id,
          speakerName: soloMira.name,
          text: suite.SoloTurnText,
          witnessIds: [soloMira.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.SoloTurnText,
          sceneNumber: suite.One,
          witnessIds: [soloMira.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: suite.SoloTurnText,
            witnessIds: [soloMira.id],
          },
        ],
        nextSceneState: solo.sceneState,
      });

      const ensembleRemindUrl = `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.RemindSuffix}`;

      const getRes = await fetch(ensembleRemindUrl, { method: suite.MethodGet });
      assert.equal(getRes.status, suite.StatusMethodNotAllowed);

      const missingCampaignRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${suite.MissingCampaignId}${suite.RemindSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ question: suite.QuestionWhatIsLantern }),
        },
      );
      assert.equal(missingCampaignRes.status, suite.StatusNotFound);

      const unknownKeyRes = await fetch(ensembleRemindUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          question: suite.QuestionWhatIsLantern,
          [suite.UnknownKeyName]: true,
        }),
      });
      assert.equal(unknownKeyRes.status, suite.StatusBadRequest);

      const badQuoteKeyRes = await fetch(ensembleRemindUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          quote: {
            text: suite.TurnBeatText,
            [suite.QuoteTurnSeqKey]: suite.QuoteTurnSeqValue,
          },
        }),
      });
      assert.equal(badQuoteKeyRes.status, suite.StatusBadRequest);

      const badBoolRes = await fetch(ensembleRemindUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          question: suite.QuestionWhatIsLantern,
          includeSecrets: suite.InvalidBoolString,
        }),
      });
      assert.equal(badBoolRes.status, suite.StatusBadRequest);

      const badExchangesRes = await fetch(ensembleRemindUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          question: suite.QuestionWhatIsLantern,
          exchanges: suite.InvalidExchangesString,
        }),
      });
      assert.equal(badExchangesRes.status, suite.StatusBadRequest);

      const emptyInputRes = await fetch(ensembleRemindUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          question: suite.EmptyText,
          quote: null,
        }),
      });
      assert.equal(emptyInputRes.status, suite.StatusBadRequest);

      const api = new WorldsApi({
        baseUrl: started.url,
        csrfToken: started.csrfToken,
        /**
         * @param {string} targetUrl
         * @param {RequestInit} [init]
         * @returns {Promise<Response>}
         */
        fetchImpl: (targetUrl, init = {}) => fetch(targetUrl, {
          ...init,
          headers: {
            ...(init.headers ?? {}),
            [suite.OriginHeader]: started.url,
          },
        }),
      });

      await assert.rejects(
        () => api.museRemind(ensemble.id, suite.NonPlainOptionValue),
        TypeError,
      );
      await assert.rejects(
        () => api.museRemind(ensemble.id, { [suite.UnknownKeyName]: true }),
        TypeError,
      );
      const unknownSymbol = Symbol(suite.UnknownSymbolDescription);
      await assert.rejects(
        () => api.museRemind(ensemble.id, { [unknownSymbol]: true }),
        TypeError,
      );

      const spoilerFreeResult = await api.museRemind(ensemble.id, {
        question: suite.QuestionWhatIsLantern,
        quote: {
          text: suite.TurnBeatText,
          turnId: ensemblePair.assistantTurn.id,
          beatId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
        },
        includeSecrets: false,
      });
      assert.equal(spoilerFreeResult.answer, suite.ExpectedSpoilerFreeText);
      assert.equal(spoilerFreeResult.includedSecrets, false);
      assert.deepEqual(spoilerFreeResult.citations, [
        { seq: suite.Two, turnId: ensemblePair.assistantTurn.id },
      ]);

      const secretsResult = await api.museRemind(ensemble.id, {
        question: suite.QuestionWhatIsLantern,
        includeSecrets: true,
        exchanges: [
          {
            question: suite.QuestionWhatIsLantern,
            quoteText: suite.TurnBeatText,
            answer: spoilerFreeResult.answer,
            includedSecrets: false,
          },
        ],
      });
      assert.equal(secretsResult.answer, suite.ExpectedSecretsText);
      assert.equal(secretsResult.includedSecrets, true);
      assert.deepEqual(secretsResult.citations, [
        { seq: suite.Two, turnId: ensemblePair.assistantTurn.id },
      ]);

      const soloResult = await api.museRemind(solo.id, {
        question: suite.QuestionWhatIsLantern,
      });
      assert.equal(soloResult.answer, suite.ExpectedSoloText);
      assert.equal(soloResult.includedSecrets, false);
      assert.deepEqual(soloResult.citations, [
        { seq: suite.Two, turnId: soloPair.assistantTurn.id },
      ]);

      const startFlashbackRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.FlashbackStartSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            mode: FlashbackMode.Private,
            povCharacterId: kestrel.id,
            eraLabel: suite.FlashbackEra,
            location: suite.FlashbackLocation,
            castIds: [kestrel.id],
          }),
        },
      );
      assert.equal(startFlashbackRes.status, suite.StatusOk);

      const discussBlockedRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${ensemble.id}${suite.DiscussSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ question: suite.DiscussQuestion }),
        },
      );
      assert.equal(discussBlockedRes.status, suite.StatusConflict);

      const flashbackRemindRes = await fetch(ensembleRemindUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          question: suite.QuestionWhoHidStamp,
          quote: { text: suite.FlashbackQuoteText },
        }),
      });
      assert.equal(flashbackRemindRes.status, suite.StatusOk);
      const flashbackRemindBody = await flashbackRemindRes.json();
      assert.equal(flashbackRemindBody.answer, suite.ExpectedFlashbackText);
      assert.equal(flashbackRemindBody.includedSecrets, false);

      store.updateCampaign(ensemble.id, {
        models: {
          muse: suite.DeadMuseModel,
        },
      });
      store.updateCampaign(solo.id, {
        models: {
          muse: suite.DeadMuseModel,
        },
      });
      const deadMuseRemindRes = await fetch(ensembleRemindUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ question: suite.QuestionWhatIsLantern }),
      });
      const deadMuseBody = await deadMuseRemindRes.json();
      assert.equal(deadMuseRemindRes.status, suite.StatusConflict, JSON.stringify(deadMuseBody));
      assert.ok(deadMuseBody.error.includes(suite.DeadMuseModel));

      const soloTurnRes = await fetch(
        `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.TurnsSuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ continueScene: true }),
        },
      );
      assert.equal(soloTurnRes.status, suite.StatusOk);
      await soloTurnRes.text();
    } finally {
      if (server !== null) {
        await server.stop();
      }
      if (store !== null) {
        store.close();
      }
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });

  it('enforces RateLimiter.Bucket.Llm on POST /muse/remind while keeping GET API routes unblocked', async () => {
    const suite = STORY_REMINDER_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    let store = null;
    let server = null;
    try {
      store = new SqliteStore(env.config.dbPath);
      const catalogRecord = createFakeModelCatalog({
        modelIds: [suite.LiveModel],
        /**
         * @returns {Response}
         */
        answerProvider: () => new Response(JSON.stringify({ data: { endpoints: [{ name: suite.FakeProviderName }] } }), {
          status: suite.StatusOk,
          headers: { [suite.ContentTypeHeader]: suite.JsonMime },
        }),
      });
      await catalogRecord.catalog.listModels();

      const { client } = createScriptedOpenRouterClient([
        { text: suite.PlanReply },
        { text: suite.AnswerSolo },
      ], { store, apiKeyProvider: () => suite.ApiKey });

      server = await WorldsServer.create({
        config: env.config,
        store,
        client,
        publicDir: env.publicDir,
        modelCatalog: catalogRecord.catalog,
        rateLimiter: new RateLimiter({
          apiLimit: suite.RateLimitApiMax,
          llmLimit: suite.RateLimitLlmMax,
        }),
      });
      const started = await server.start();
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };

      store.updateSettings({
        pedantEnabled: false,
        models: {
          director: suite.LiveModel,
          composer: suite.LiveModel,
          main: suite.LiveModel,
          recurring: suite.LiveModel,
          scribe: suite.LiveModel,
          pedant: suite.LiveModel,
          muse: suite.LiveModel,
          bookPass: suite.LiveModel,
          brainRound: suite.LiveModel,
        },
      });

      const solo = store.createCampaign({
        title: suite.SoloTitle,
        campaignType: CampaignType.Solo,
        premise: suite.Premise,
      });
      store.commitTurnPair({
        campaignId: solo.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.SoloTurnText,
          sceneNumber: suite.One,
          witnessIds: [],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: null,
          speakerName: suite.PlayerName,
          text: suite.SoloTurnText,
          witnessIds: [],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.SoloTurnText,
          sceneNumber: suite.One,
          witnessIds: [],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: suite.SoloTurnText,
            witnessIds: [],
          },
        ],
        nextSceneState: solo.sceneState,
      });

      const remindUrl = `${started.url}${suite.CampaignsPrefix}${solo.id}${suite.RemindSuffix}`;
      const firstRes = await fetch(remindUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ question: suite.QuestionWhatIsLantern }),
      });
      assert.equal(firstRes.status, suite.StatusOk);

      const secondRes = await fetch(remindUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ question: suite.QuestionWhatIsLantern }),
      });
      assert.equal(secondRes.status, suite.StatusTooManyRequests);

      const listCampaignsRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodGet,
      });
      assert.equal(listCampaignsRes.status, suite.StatusOk);
    } finally {
      if (server !== null) {
        await server.stop();
      }
      if (store !== null) {
        store.close();
      }
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const AMBIENCE_POOLS_HTTP_SUITE = Object.freeze({
  SuiteName: 'HTTP ambience pools, ambienceCadence, explicit_open, and idle-campaign locks',
  ApiKey: 'test-key-ambience-http',
  ModelDirector: 'openrouter/ambience-director',
  ModelComposer: 'openrouter/ambience-composer',
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  OriginHeader: 'Origin',
  CsrfHeader: 'X-Worlds-CSRF',
  ContentTypeHeader: 'Content-Type',
  JsonMime: 'application/json',
  WorldDefaultsPath: '/api/protocol/world-defaults',
  CampaignsPath: '/api/campaigns',
  WizardPath: '/api/campaigns/from-wizard',
  CampaignsPrefix: '/api/campaigns/',
  WorldDefaultsSuffix: '/world-defaults',
  TurnsSuffix: '/turns',
  ModernSetKey: 'modern_day',
  FantasySetKey: 'fantasy',
  SciFiSetKey: 'science_fiction',
  StatusOk: 200,
  StatusCreated: 201,
  StatusBadRequest: 400,
  StatusConflict: 409,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Five: 5,
  Six: 6,
  Fourteen: 14,
  CreateTitle: 'Everyday Ecstasy HTTP',
  WizardTitle: 'Wizard Ecstasy HTTP',
  CopyTitle: 'Copy Pools HTTP',
  BusyTurnPrompt: 'Frost steps across the office floor.',
  TurnAbortError: 'aborted busy turn',
  LocationOffice: 'Softward Inc., Frost\'s office',
  CustomPoolLabel: 'Office Floor',
  CustomPoolSetting: 'indoors',
  CustomStrokeOne: 'Keyboards clacking past frosted glass.',
  CustomStrokeTwo: 'An espresso machine hisses by the kitchenette.',
  UpdatedPoolLabel: 'Break Room',
  UpdatedStroke: 'Ceramic mugs clinking near the counter.',
  InvalidCadence: 'always',
  NoneLabel: 'none',
  DuplicateLabelUpper: 'OFFICE FLOOR',
  ForbiddenLabel: 'Office <bad>',
  ForbiddenStroke: 'Line with <tag>',
  InvalidSetting: 'underground',
  UnknownKeyPoolValue: 'extra',
  BogusNumericCadence: 42,
});

describe(AMBIENCE_POOLS_HTTP_SUITE.SuiteName, () => {
  it('exposes openingDealCount, turnDealCount, and 14 stock pools on GET /api/protocol/world-defaults, persists explicit_open/ambienceCadence/streetLifePools, rejects invalid payloads (400), and enforces 409 idle lock', async () => {
    const suite = AMBIENCE_POOLS_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const directorStarted = createGate();
    const releaseTurn = createGate();
    store.updateSettings({
      models: {
        director: suite.ModelDirector,
        composer: suite.ModelComposer,
        main: suite.ModelComposer,
        recurring: suite.ModelComposer,
        scribe: suite.ModelComposer,
        brainRound: suite.ModelComposer,
      },
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient(
      [
        async () => {
          directorStarted.open();
          await releaseTurn.promise;
          return new Response(
            JSON.stringify({ error: { message: suite.TurnAbortError } }),
            { status: suite.StatusBadRequest },
          );
        },
      ],
      { store },
    );
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.ModelDirector, suite.ModelComposer],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    try {
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };
      const api = new WorldsApi({
        baseUrl: started.url,
        csrfToken: started.csrfToken,
        /**
         * @param {string} url
         * @param {RequestInit} [init]
         * @returns {Promise<Response>}
         */
        fetchImpl: (url, init = {}) => fetch(url, {
          ...init,
          headers: {
            ...(init.headers ?? {}),
            [suite.OriginHeader]: started.url,
          },
        }),
      });

      const defaultsRes = await fetch(`${started.url}${suite.WorldDefaultsPath}`, {
        method: suite.MethodGet,
      });
      assert.equal(defaultsRes.status, suite.StatusOk);
      const defaultsJson = await defaultsRes.json();
      assert.equal(defaultsJson.openingDealCount, suite.Five);
      assert.equal(defaultsJson.turnDealCount, suite.Two);
      assert.equal(defaultsJson.sets.length, suite.Three);
      const totalPools = defaultsJson.sets.reduce((sum, setEntry) => sum + setEntry.pools.length, suite.Zero);
      assert.equal(totalPools, suite.Fourteen);
      assert.equal(
        defaultsJson.sets.find((setEntry) => setEntry.key === suite.ModernSetKey).pools.length,
        suite.Six,
      );
      assert.equal(
        defaultsJson.sets.find((setEntry) => setEntry.key === suite.FantasySetKey).pools.length,
        suite.Five,
      );
      assert.equal(
        defaultsJson.sets.find((setEntry) => setEntry.key === suite.SciFiSetKey).pools.length,
        suite.Three,
      );
      const apiDefaults = await api.getWorldDefaultSets();
      assert.equal(apiDefaults.openingDealCount, suite.Five);
      assert.equal(apiDefaults.turnDealCount, suite.Two);

      const customPool = {
        label: suite.CustomPoolLabel,
        setting: suite.CustomPoolSetting,
        lines: [suite.CustomStrokeOne, suite.CustomStrokeTwo],
      };
      const createRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.CreateTitle,
          campaignType: CampaignType.Solo,
          contentCeiling: ContentCeiling.ExplicitOpen,
          ambienceCadence: AmbienceCadence.Steady,
          streetLifePools: [customPool],
        }),
      });
      assert.equal(createRes.status, suite.StatusCreated);
      const createdCampaign = await createRes.json();
      assert.equal(createdCampaign.contentCeiling, ContentCeiling.ExplicitOpen);
      assert.equal(createdCampaign.ambienceCadence, AmbienceCadence.Steady);
      assert.deepEqual(createdCampaign.streetLifePools, [customPool]);

      const wizardRes = await fetch(`${started.url}${suite.WizardPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.WizardTitle,
          campaignType: CampaignType.Solo,
          contentCeiling: ContentCeiling.ExplicitOpen,
          ambienceCadence: AmbienceCadence.Off,
          worldDefault: suite.ModernSetKey,
          sceneState: { location: suite.LocationOffice },
        }),
      });
      assert.equal(wizardRes.status, suite.StatusCreated);
      const wizardJson = await wizardRes.json();
      assert.equal(wizardJson.campaign.contentCeiling, ContentCeiling.ExplicitOpen);
      assert.equal(wizardJson.campaign.ambienceCadence, AmbienceCadence.Off);
      assert.equal(wizardJson.campaign.streetLifePools.length, suite.Six);

      const updatedPool = {
        label: suite.UpdatedPoolLabel,
        setting: suite.CustomPoolSetting,
        lines: [suite.UpdatedStroke],
      };
      const campaignUrl = `${started.url}${suite.CampaignsPrefix}${createdCampaign.id}`;
      const patchRes = await fetch(campaignUrl, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({
          contentCeiling: ContentCeiling.ExplicitOpen,
          ambienceCadence: AmbienceCadence.Occasional,
          streetLifePools: [updatedPool],
        }),
      });
      assert.equal(patchRes.status, suite.StatusOk);
      const patchedCampaign = await patchRes.json();
      assert.equal(patchedCampaign.ambienceCadence, AmbienceCadence.Occasional);
      assert.deepEqual(patchedCampaign.streetLifePools, [updatedPool]);

      const invalidPayloads = [
        { ambienceCadence: suite.InvalidCadence },
        { ambienceCadence: suite.BogusNumericCadence },
        { streetLifePools: [{ label: suite.NoneLabel, setting: suite.CustomPoolSetting, lines: [suite.CustomStrokeOne] }] },
        {
          streetLifePools: [
            customPool,
            { label: suite.DuplicateLabelUpper, setting: suite.CustomPoolSetting, lines: [suite.UpdatedStroke] },
          ],
        },
        { streetLifePools: [{ label: suite.ForbiddenLabel, setting: suite.CustomPoolSetting, lines: [suite.CustomStrokeOne] }] },
        { streetLifePools: [{ label: suite.CustomPoolLabel, setting: suite.CustomPoolSetting, lines: [suite.ForbiddenStroke] }] },
        { streetLifePools: [{ label: suite.CustomPoolLabel, setting: suite.InvalidSetting, lines: [suite.CustomStrokeOne] }] },
        { streetLifePools: [{ label: suite.CustomPoolLabel, setting: suite.CustomPoolSetting, lines: [] }] },
        {
          streetLifePools: [{
            label: suite.CustomPoolLabel,
            setting: suite.CustomPoolSetting,
            lines: [suite.CustomStrokeOne],
            extraKey: suite.UnknownKeyPoolValue,
          }],
        },
      ];
      for (const badPatch of invalidPayloads) {
        const badCreateRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({ title: suite.CreateTitle, ...badPatch }),
        });
        assert.equal(badCreateRes.status, suite.StatusBadRequest);

        const badPatchRes = await fetch(campaignUrl, {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify(badPatch),
        });
        assert.equal(badPatchRes.status, suite.StatusBadRequest);
      }

      const emptyPoolsCampaign = store.createCampaign(
        {
          title: suite.CopyTitle,
          campaignType: CampaignType.Solo,
          worldDefault: suite.ModernSetKey,
        },
        { copyWorldDefaults: false },
      );
      assert.equal(emptyPoolsCampaign.streetLifePools.length, suite.Zero);

      const copyUrl = `${started.url}${suite.CampaignsPrefix}${emptyPoolsCampaign.id}${suite.WorldDefaultsSuffix}`;
      const firstCopyRes = await fetch(copyUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      });
      assert.equal(firstCopyRes.status, suite.StatusOk);
      const firstCopyJson = await firstCopyRes.json();
      assert.equal(firstCopyJson.poolsCopied, suite.Six);
      assert.equal(firstCopyJson.campaign.streetLifePools.length, suite.Six);

      const secondCopyRes = await api.copyWorldDefaults(emptyPoolsCampaign.id);
      assert.equal(secondCopyRes.poolsCopied, suite.Zero);
      assert.equal(secondCopyRes.campaign.streetLifePools.length, suite.Six);

      const inFlightTurn = fetch(`${started.url}${suite.CampaignsPrefix}${emptyPoolsCampaign.id}${suite.TurnsSuffix}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ text: suite.BusyTurnPrompt }),
      });
      await directorStarted.promise;

      const busyPoolsPatch = await fetch(`${started.url}${suite.CampaignsPrefix}${emptyPoolsCampaign.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ streetLifePools: [updatedPool] }),
      });
      assert.equal(busyPoolsPatch.status, suite.StatusConflict);

      const busyCadencePatch = await fetch(`${started.url}${suite.CampaignsPrefix}${emptyPoolsCampaign.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ ambienceCadence: AmbienceCadence.Off }),
      });
      assert.equal(busyCadencePatch.status, suite.StatusConflict);

      const busyCopyRes = await fetch(copyUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({}),
      });
      assert.equal(busyCopyRes.status, suite.StatusConflict);

      releaseTurn.open();
      const finishedTurn = await inFlightTurn;
      await finishedTurn.text();
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });

  it('supports one-click POST /api/campaigns/:id/world-defaults override, rejects invalid payloads (400), and enforces 409 while busy', async () => {
    const suite = AMBIENCE_POOLS_HTTP_SUITE;
    const overrideSuite = Object.freeze({
      Title: 'One Click World Default HTTP',
      BadSetKey: 'bad',
      BadNumber: 42,
      ExpectedModernHeadings: 8,
    });
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    const directorStarted = createGate();
    const releaseTurn = createGate();
    store.updateSettings({
      models: {
        director: suite.ModelDirector,
        composer: suite.ModelComposer,
        main: suite.ModelComposer,
        recurring: suite.ModelComposer,
        scribe: suite.ModelComposer,
        brainRound: suite.ModelComposer,
      },
      pedantEnabled: false,
    });
    const { client } = createScriptedOpenRouterClient(
      [
        async () => {
          directorStarted.open();
          await releaseTurn.promise;
          return new Response(
            JSON.stringify({ error: { message: suite.TurnAbortError } }),
            { status: suite.StatusBadRequest },
          );
        },
      ],
      { store },
    );
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.ModelDirector, suite.ModelComposer],
    });
    const server = await WorldsServer.create({
      config: env.config,
      store,
      client,
      publicDir: env.publicDir,
      modelCatalog: fakeCatalog.catalog,
    });
    const started = await server.start();
    try {
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };
      const campaign = store.createCampaign({
        title: overrideSuite.Title,
        campaignType: CampaignType.Solo,
      });
      assert.equal(campaign.worldDefault, null);

      const copyUrl = `${started.url}${suite.CampaignsPrefix}${campaign.id}${suite.WorldDefaultsSuffix}`;
      const okRes = await fetch(copyUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ worldDefault: suite.ModernSetKey }),
      });
      assert.equal(okRes.status, suite.StatusOk);
      const okJson = await okRes.json();
      assert.equal(okJson.copied, overrideSuite.ExpectedModernHeadings);
      assert.equal(okJson.poolsCopied, suite.Six);
      assert.equal(okJson.campaign.worldDefault, suite.ModernSetKey);
      assert.equal(okJson.campaign.streetLifePools.length, suite.Six);

      const invalidBodies = [
        { worldDefault: overrideSuite.BadSetKey },
        { worldDefault: overrideSuite.BadNumber },
        { worldDefault: null },
        { extra: true },
      ];
      for (const badBody of invalidBodies) {
        const badRes = await fetch(copyUrl, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify(badBody),
        });
        assert.equal(badRes.status, suite.StatusBadRequest);
      }

      const inFlightTurn = fetch(`${started.url}${suite.CampaignsPrefix}${campaign.id}${suite.TurnsSuffix}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ text: suite.BusyTurnPrompt }),
      });
      await directorStarted.promise;

      const busyOverrideRes = await fetch(copyUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ worldDefault: suite.FantasySetKey }),
      });
      assert.equal(busyOverrideRes.status, suite.StatusConflict);

      releaseTurn.open();
      const finishedTurn = await inFlightTurn;
      await finishedTurn.text();
    } finally {
      await server.stop();
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

const EXPLICIT_NSFW_HTTP_SUITE = Object.freeze({
  SuiteName: 'Task 3: Explicit / NSFW and explicit world defaults HTTP API',
  ApiKey: 'sk-test-explicit-nsfw-http',
  ModernSetKey: 'modern_day',
  FantasySetKey: 'fantasy',
  SciFiSetKey: 'science_fiction',
  IntimacyHeadingKey: 'intimacy',
  StrangersHeadingKey: 'strangers',
  DayHeadingKey: 'day',
  EyesHeadingKey: 'eyes',
  CustomStrangersDefinition: 'Custom edited strangers rule kept intact on upgrade.',
  CampaignCreateTitle: 'Explicit NSFW Direct Create',
  CampaignWizardTitle: 'Explicit NSFW Wizard Create',
  CampaignUpgradeTitle: 'Vanilla Upgrade Campaign',
  CampaignNoSetTitle: 'No World Default Campaign',
  Premise: 'An open consenting-adult neighborhood where life runs candidly.',
  Location: 'Sunlit front porch',
  PlotIdea: 'A candid consenting-adult neighborhood slice of life.',
  ForbiddenMinorPattern: /\b(?:kid|kids|child|children|school|schools|minor|minors)\b/i,
  ExpectedCeilingLine: 'CONTENT CEILING: Explicit / NSFW (explicit_nsfw)',
  ExpectedAdultGuidanceFragment: 'un-euphemistic adult-fiction prose voice',
  ConsentingAdultsFragment: 'consenting adults',
  ExpectedWorldDefaultsPath: '/api/protocol/world-defaults',
  CampaignsPath: '/api/campaigns',
  WizardPath: '/api/campaigns/from-wizard',
  ScenarioPath: '/api/generator/scenario',
  WorldDefaultsSuffix: '/world-defaults',
  Slash: '/',
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPatch: 'PATCH',
  OriginHeader: 'Origin',
  CsrfHeader: 'X-Worlds-CSRF',
  ContentTypeHeader: 'Content-Type',
  JsonMime: 'application/json',
  BadStringBool: 'yes',
  BadNumberBool: 1,
  RoleSystem: 'system',
  RoleUser: 'user',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Six: 6,
  GlossaryLimit: 50,
  StatusOk: 200,
  StatusCreated: 201,
  StatusBadRequest: 400,
  ModelDirector: 'x-ai/grok-4.7',
  ModelComposer: 'deepseek/deepseek-v4.1-flash-1214',
  ScenarioXml: '<scenario><title>Sunlit Porch</title><premise>Consenting adults in an open neighborhood.</premise><secret_premise></secret_premise><style_notes>Direct, concrete adult fiction.</style_notes><hooks><hook>A neighbor arrives with coffee.</hook></hooks></scenario>',
});

describe(EXPLICIT_NSFW_HTTP_SUITE.SuiteName, () => {
  it('exposes explicitHeadings and explicitPools on GET /api/protocol/world-defaults and round-trips explicit_nsfw & worldDefaultExplicit across campaign, wizard, copy, and generator endpoints', async () => {
    const suite = EXPLICIT_NSFW_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.ModelDirector,
        composer: suite.ModelComposer,
        main: suite.ModelComposer,
        recurring: suite.ModelComposer,
        scribe: suite.ModelComposer,
        brainRound: suite.ModelComposer,
      },
      pedantEnabled: false,
    });
    const { client, calls: generatorCalls } = createScriptedOpenRouterClient(
      [{ text: suite.ScenarioXml }],
      { store },
    );
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.ModelDirector, suite.ModelComposer],
    });
    let server = null;
    try {
      server = await WorldsServer.create({
        config: env.config,
        store,
        client,
        publicDir: env.publicDir,
        modelCatalog: fakeCatalog.catalog,
      });
      const started = await server.start();
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };

      const defaultsRes = await fetch(`${started.url}${suite.ExpectedWorldDefaultsPath}`, {
        method: suite.MethodGet,
      });
      assert.equal(defaultsRes.status, suite.StatusOk);
      const defaultsJson = await defaultsRes.json();
      assert.equal(defaultsJson.sets.length, suite.Three);
      for (const expectedKey of [suite.ModernSetKey, suite.FantasySetKey, suite.SciFiSetKey]) {
        const matchedSet = defaultsJson.sets.find((candidate) => candidate.key === expectedKey);
        assert.notEqual(matchedSet, undefined);
        assert.equal(Array.isArray(matchedSet.explicitHeadings), true);
        assert.equal(
          matchedSet.explicitHeadings.some((heading) => heading.key === suite.IntimacyHeadingKey),
          true,
        );
        assert.equal(Array.isArray(matchedSet.explicitPools), true);
        assert.equal(matchedSet.explicitPools.length, matchedSet.pools.length);
        for (let poolIdx = suite.Zero; poolIdx < matchedSet.pools.length; poolIdx += suite.One) {
          assert.equal(matchedSet.explicitPools[poolIdx].label, matchedSet.pools[poolIdx].label);
          assert.equal(matchedSet.explicitPools[poolIdx].setting, matchedSet.pools[poolIdx].setting);
        }
      }

      const createRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.CampaignCreateTitle,
          campaignType: CampaignType.Solo,
          contentCeiling: ContentCeiling.ExplicitNsfw,
          worldDefault: suite.ModernSetKey,
          worldDefaultExplicit: true,
        }),
      });
      assert.equal(createRes.status, suite.StatusCreated);
      const created = await createRes.json();
      assert.equal(created.contentCeiling, ContentCeiling.ExplicitNsfw);
      assert.equal(created.worldDefault, suite.ModernSetKey);
      assert.equal(created.worldDefaultExplicit, true);
      assert.equal(created.streetLifePools.length, suite.Six);
      for (const pool of created.streetLifePools) {
        for (const line of pool.lines) {
          assert.equal(suite.ForbiddenMinorPattern.test(line), false);
        }
      }
      const createdGlossary = store.listGlossaryEntries(created.id, { limit: suite.GlossaryLimit }).items;
      assert.equal(
        createdGlossary.some((entry) => entry.worldDefaultHeading === suite.IntimacyHeadingKey),
        true,
      );

      for (const badCreateBody of [
        { title: suite.CampaignCreateTitle, worldDefault: suite.ModernSetKey, worldDefaultExplicit: suite.BadStringBool },
        { title: suite.CampaignCreateTitle, worldDefaultExplicit: true },
        { title: suite.CampaignCreateTitle, unknownKey: true },
      ]) {
        const badCreateRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify(badCreateBody),
        });
        assert.equal(badCreateRes.status, suite.StatusBadRequest);
      }

      const patchDisableRes = await fetch(`${started.url}${suite.CampaignsPath}${suite.Slash}${created.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({
          contentCeiling: ContentCeiling.ExplicitNsfw,
          worldDefaultExplicit: false,
        }),
      });
      assert.equal(patchDisableRes.status, suite.StatusOk);
      const patchedDisabled = await patchDisableRes.json();
      assert.equal(patchedDisabled.contentCeiling, ContentCeiling.ExplicitNsfw);
      assert.equal(patchedDisabled.worldDefaultExplicit, false);

      const patchClearSetRes = await fetch(`${started.url}${suite.CampaignsPath}${suite.Slash}${created.id}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({ worldDefault: null }),
      });
      assert.equal(patchClearSetRes.status, suite.StatusOk);
      const patchedCleared = await patchClearSetRes.json();
      assert.equal(patchedCleared.worldDefault, null);
      assert.equal(patchedCleared.worldDefaultExplicit, false);

      for (const badPatchBody of [
        { worldDefaultExplicit: suite.BadNumberBool },
        { worldDefault: null, worldDefaultExplicit: true },
      ]) {
        const badPatchRes = await fetch(`${started.url}${suite.CampaignsPath}${suite.Slash}${created.id}`, {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify(badPatchBody),
        });
        assert.equal(badPatchRes.status, suite.StatusBadRequest);
      }

      const wizardRes = await fetch(`${started.url}${suite.WizardPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          campaignType: CampaignType.Solo,
          title: suite.CampaignWizardTitle,
          premise: suite.Premise,
          contentCeiling: ContentCeiling.ExplicitNsfw,
          worldDefault: suite.ModernSetKey,
          worldDefaultExplicit: true,
          sceneState: { location: suite.Location },
        }),
      });
      assert.equal(wizardRes.status, suite.StatusCreated);
      const wizardJson = await wizardRes.json();
      assert.equal(wizardJson.campaign.contentCeiling, ContentCeiling.ExplicitNsfw);
      assert.equal(wizardJson.campaign.worldDefaultExplicit, true);
      const wizardGlossary = store.listGlossaryEntries(wizardJson.campaign.id, { limit: suite.GlossaryLimit }).items;
      assert.equal(
        wizardGlossary.some((entry) => entry.worldDefaultHeading === suite.IntimacyHeadingKey),
        true,
      );

      const badWizardRes = await fetch(`${started.url}${suite.WizardPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          campaignType: CampaignType.Solo,
          title: suite.CampaignWizardTitle,
          premise: suite.Premise,
          worldDefault: suite.ModernSetKey,
          worldDefaultExplicit: suite.BadStringBool,
          sceneState: { location: suite.Location },
        }),
      });
      assert.equal(badWizardRes.status, suite.StatusBadRequest);

      const vanillaCampaign = store.createCampaign({
        title: suite.CampaignUpgradeTitle,
        campaignType: CampaignType.Solo,
        worldDefault: suite.ModernSetKey,
        worldDefaultExplicit: false,
      });
      const vanillaGlossary = store.listGlossaryEntries(vanillaCampaign.id, { limit: suite.GlossaryLimit }).items;
      const strangersEntry = vanillaGlossary.find(
        (entry) => entry.worldDefaultHeading === suite.StrangersHeadingKey,
      );
      store.updateGlossaryEntry(vanillaCampaign.id, strangersEntry.id, {
        definition: suite.CustomStrangersDefinition,
      });

      const upgradeUrl = `${started.url}${suite.CampaignsPath}${suite.Slash}${vanillaCampaign.id}${suite.WorldDefaultsSuffix}`;
      const upgradeRes = await fetch(upgradeUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          worldDefault: suite.ModernSetKey,
          worldDefaultExplicit: true,
        }),
      });
      assert.equal(upgradeRes.status, suite.StatusOk);
      const upgradeJson = await upgradeRes.json();
      assert.equal(upgradeJson.copied, suite.One);
      assert.equal(upgradeJson.updated, suite.Two);
      assert.equal(upgradeJson.poolsCopied, suite.Six);
      assert.equal(upgradeJson.campaign.worldDefaultExplicit, true);

      const upgradedGlossary = store.listGlossaryEntries(vanillaCampaign.id, { limit: suite.GlossaryLimit }).items;
      const upgradedStrangers = upgradedGlossary.find(
        (entry) => entry.worldDefaultHeading === suite.StrangersHeadingKey,
      );
      const upgradedDay = upgradedGlossary.find(
        (entry) => entry.worldDefaultHeading === suite.DayHeadingKey,
      );
      const upgradedEyes = upgradedGlossary.find(
        (entry) => entry.worldDefaultHeading === suite.EyesHeadingKey,
      );
      assert.equal(upgradedStrangers.definition, suite.CustomStrangersDefinition);
      assert.equal(suite.ForbiddenMinorPattern.test(upgradedDay.definition), false);
      assert.equal(upgradedEyes.definition.includes(suite.ConsentingAdultsFragment), true);
      assert.equal(
        upgradedGlossary.some((entry) => entry.worldDefaultHeading === suite.IntimacyHeadingKey),
        true,
      );

      const repeatUpgradeRes = await fetch(upgradeUrl, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          worldDefault: suite.ModernSetKey,
          worldDefaultExplicit: true,
        }),
      });
      assert.equal(repeatUpgradeRes.status, suite.StatusOk);
      const repeatJson = await repeatUpgradeRes.json();
      assert.equal(repeatJson.copied, suite.Zero);
      assert.equal(repeatJson.updated, suite.Zero);
      assert.equal(repeatJson.poolsCopied, suite.Zero);

      const noSetCampaign = store.createCampaign({
        title: suite.CampaignNoSetTitle,
        campaignType: CampaignType.Solo,
      });
      const noSetCopyUrl = `${started.url}${suite.CampaignsPath}${suite.Slash}${noSetCampaign.id}${suite.WorldDefaultsSuffix}`;
      for (const badCopyBody of [
        { worldDefaultExplicit: suite.BadStringBool },
        { worldDefaultExplicit: suite.BadNumberBool },
        { worldDefaultExplicit: true },
        { extraField: true },
      ]) {
        const badCopyRes = await fetch(noSetCopyUrl, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify(badCopyBody),
        });
        assert.equal(badCopyRes.status, suite.StatusBadRequest);
      }

      const scenarioRes = await fetch(`${started.url}${suite.ScenarioPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          campaignType: CampaignType.Solo,
          plotIdea: suite.PlotIdea,
          contentCeiling: ContentCeiling.ExplicitNsfw,
        }),
      });
      assert.equal(scenarioRes.status, suite.StatusOk);
      assert.equal(generatorCalls.length, suite.One);
      const scenarioMessages = generatorCalls[suite.Zero].payload.messages;
      const scenarioSystem = scenarioMessages.find((msg) => msg.role === suite.RoleSystem).content;
      const scenarioUser = scenarioMessages.find((msg) => msg.role === suite.RoleUser).content;
      assert.equal(scenarioUser.includes(suite.ExpectedCeilingLine), true);
      assert.equal(scenarioSystem.includes(suite.ExpectedAdultGuidanceFragment), true);
    } finally {
      if (server !== null) {
        await server.stop();
      }
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });

  it('exposes contentGuidance on protocol routes, validates & persists worldDirection/guidance overrides, enforces 409 lock on worldDefault changes, and forwards worldDirection to campaign generators', async () => {
    const suite = Object.freeze({
      ApiKey: 'sk-test-guidance-http',
      OriginHeader: 'Origin',
      CsrfHeader: 'X-Worlds-CSRF',
      ContentTypeHeader: 'Content-Type',
      JsonMime: 'application/json',
      MethodGet: 'GET',
      MethodPost: 'POST',
      MethodPatch: 'PATCH',
      StatusOk: 200,
      StatusCreated: 201,
      StatusBadRequest: 400,
      StatusConflict: 409,
      ProtocolDefaultsPath: '/api/protocol/defaults',
      CampaignsPath: '/api/campaigns',
      FromWizardPath: '/api/campaigns/from-wizard',
      ProtocolSuffix: '/protocol',
      GeneratorGlossarySuffix: '/generator/glossary',
      TurnsSuffix: '/turns',
      Slash: '/',
      ModelDirector: 'x-ai/grok-4.7',
      ModelComposer: 'deepseek/deepseek-v4.1-flash-1214',
      CampaignTitle: 'HTTP Guidance Campaign',
      WizardTitle: 'HTTP Wizard Guidance Campaign',
      WorldDirectionInitial: 'Candid adult world.\nUse <style>explicit</style> cues directly.',
      WorldDirectionUpdated: 'Updated world direction with <narrator> focus.',
      CustomProseGuidance: 'Custom prose guidance with <narrator> tag.',
      CustomDirectorGuidance: 'Custom director guidance with <style>explicit</style> tag.',
      ControlCharValue: 'Bad\u0007control',
      OverflowChar: 'a',
      OverflowLength: 2001,
      NotAStringValue: 7,
      ModernSetKey: 'modern_day',
      FantasySetKey: 'fantasy',
      LocationSuburb: 'Oak Lane',
      PlaceSuburb: 'Suburb',
      StaleStroke: 'Kids play hopscotch on the curb',
      IntimacyKey: 'intimacy',
      GlossaryCount: 1,
      GlossaryGuidance: 'Add one neighborhood venue.',
      GlossaryXmlReply: '<entry term="Velvet Lounge" aliases="" always_active="no">A late-night club.</entry>',
      BusyTurnPrompt: 'Walk down the street.',
      TurnAbortError: 'Simulated stop.',
      RoleUser: 'user',
      WorldDirectionPrefix: 'World direction: ',
      Zero: 0,
      One: 1,
    });
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    store.updateSettings({
      models: {
        director: suite.ModelDirector,
        composer: suite.ModelComposer,
        main: suite.ModelComposer,
        recurring: suite.ModelComposer,
        scribe: suite.ModelComposer,
        brainRound: suite.ModelComposer,
      },
      pedantEnabled: false,
    });
    const directorStarted = createGate();
    const releaseTurn = createGate();
    const { client, calls: generatorCalls } = createScriptedOpenRouterClient(
      [
        { text: suite.GlossaryXmlReply },
        async () => {
          directorStarted.open();
          await releaseTurn.promise;
          return new Response(
            JSON.stringify({ error: { message: suite.TurnAbortError } }),
            { status: suite.StatusBadRequest },
          );
        },
      ],
      { store },
    );
    const fakeCatalog = createFakeModelCatalog({
      modelIds: [suite.ModelDirector, suite.ModelComposer],
    });
    let server = null;
    try {
      server = await WorldsServer.create({
        config: env.config,
        store,
        client,
        publicDir: env.publicDir,
        modelCatalog: fakeCatalog.catalog,
      });
      const started = await server.start();
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };

      const defaultsRes = await fetch(`${started.url}${suite.ProtocolDefaultsPath}`, {
        method: suite.MethodGet,
      });
      assert.equal(defaultsRes.status, suite.StatusOk);
      const defaultsJson = await defaultsRes.json();
      assert.deepEqual(defaultsJson.contentGuidance, ContentGuidance.defaultRulesMap());

      const createRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.CampaignTitle,
          campaignType: CampaignType.Solo,
          contentCeiling: ContentCeiling.ExplicitNsfw,
          worldDirection: suite.WorldDirectionInitial,
          proseContentGuidance: suite.CustomProseGuidance,
          directorContentGuidance: suite.CustomDirectorGuidance,
          worldDefault: suite.ModernSetKey,
          worldDefaultExplicit: false,
          sceneState: {
            location: suite.LocationSuburb,
            setting: SceneSetting.Outdoors,
            placeType: suite.PlaceSuburb,
            dealtStreetLife: [suite.StaleStroke],
            ambienceDeck: [suite.StaleStroke],
            lastTurnAmbience: [suite.StaleStroke],
          },
          models: { director: suite.ModelDirector },
        }),
      });
      assert.equal(createRes.status, suite.StatusCreated);
      const created = await createRes.json();
      assert.equal(created.worldDirection, suite.WorldDirectionInitial);
      assert.equal(created.proseContentGuidance, suite.CustomProseGuidance);
      assert.equal(created.directorContentGuidance, suite.CustomDirectorGuidance);

      const protocolRes = await fetch(
        `${started.url}${suite.CampaignsPath}${suite.Slash}${created.id}${suite.ProtocolSuffix}`,
        { method: suite.MethodGet },
      );
      assert.equal(protocolRes.status, suite.StatusOk);
      const protocolJson = await protocolRes.json();
      assert.deepEqual(protocolJson.contentGuidance, ContentGuidance.defaultRulesMap());

      const modernExplicitPools = new WorldDefaults()
        .setByKey(suite.ModernSetKey)
        .poolsFor(true)
        .map((pool) => ({ label: pool.label, setting: pool.setting, lines: [...pool.lines] }));
      const patchRes = await fetch(
        `${started.url}${suite.CampaignsPath}${suite.Slash}${created.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({
            worldDirection: suite.WorldDirectionUpdated,
            proseContentGuidance: ContentGuidance.defaultProseText(ContentCeiling.ExplicitNsfw),
            worldDefaultExplicit: true,
            streetLifePools: modernExplicitPools,
          }),
        },
      );
      assert.equal(patchRes.status, suite.StatusOk);
      const patched = await patchRes.json();
      assert.equal(patched.worldDirection, suite.WorldDirectionUpdated);
      assert.equal(patched.proseContentGuidance, null);
      assert.equal(patched.directorContentGuidance, suite.CustomDirectorGuidance);
      assert.equal(patched.worldDefaultExplicit, true);
      assert.deepEqual(patched.sceneState.dealtStreetLife, []);
      assert.deepEqual(patched.sceneState.ambienceDeck, []);
      assert.deepEqual(patched.sceneState.lastTurnAmbience, []);
      assert.equal(
        store.listAllGlossaryEntries(created.id).some((entry) => entry.worldDefaultHeading === suite.IntimacyKey),
        true,
      );

      const wizardRes = await fetch(`${started.url}${suite.FromWizardPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.WizardTitle,
          contentCeiling: ContentCeiling.ExplicitNsfw,
          worldDirection: suite.WorldDirectionInitial,
          proseContentGuidance: suite.CustomProseGuidance,
          directorContentGuidance: ContentGuidance.defaultDirectorText(ContentCeiling.ExplicitNsfw),
        }),
      });
      assert.equal(wizardRes.status, suite.StatusCreated);
      const wizardJson = await wizardRes.json();
      assert.equal(wizardJson.campaign.worldDirection, suite.WorldDirectionInitial);
      assert.equal(wizardJson.campaign.proseContentGuidance, suite.CustomProseGuidance);
      assert.equal(wizardJson.campaign.directorContentGuidance, null);

      const invalidPayloads = [
        { title: suite.CampaignTitle, worldDirection: suite.ControlCharValue },
        { title: suite.CampaignTitle, worldDirection: suite.OverflowChar.repeat(suite.OverflowLength) },
        { title: suite.CampaignTitle, worldDirection: suite.NotAStringValue },
        { title: suite.CampaignTitle, proseContentGuidance: suite.ControlCharValue },
        { title: suite.CampaignTitle, directorContentGuidance: suite.OverflowChar.repeat(suite.OverflowLength) },
      ];
      for (const badBody of invalidPayloads) {
        const badCreate = await fetch(`${started.url}${suite.CampaignsPath}`, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify(badBody),
        });
        assert.equal(badCreate.status, suite.StatusBadRequest);

        const badWizard = await fetch(`${started.url}${suite.FromWizardPath}`, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify(badBody),
        });
        assert.equal(badWizard.status, suite.StatusBadRequest);

        const badPatch = await fetch(
          `${started.url}${suite.CampaignsPath}${suite.Slash}${created.id}`,
          {
            method: suite.MethodPatch,
            headers,
            body: JSON.stringify({
              ...(badBody.worldDirection !== undefined ? { worldDirection: badBody.worldDirection } : {}),
              ...(badBody.proseContentGuidance !== undefined
                ? { proseContentGuidance: badBody.proseContentGuidance }
                : {}),
              ...(badBody.directorContentGuidance !== undefined
                ? { directorContentGuidance: badBody.directorContentGuidance }
                : {}),
            }),
          },
        );
        assert.equal(badPatch.status, suite.StatusBadRequest);
      }

      const glossaryGenRes = await fetch(
        `${started.url}${suite.CampaignsPath}${suite.Slash}${created.id}${suite.GeneratorGlossarySuffix}`,
        {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify({
            guidance: suite.GlossaryGuidance,
            count: suite.GlossaryCount,
          }),
        },
      );
      assert.equal(glossaryGenRes.status, suite.StatusOk);
      assert.equal(generatorCalls.length, suite.One);
      const userPrompt = generatorCalls[suite.Zero].payload.messages.find((msg) => msg.role === suite.RoleUser).content;
      assert.equal(
        userPrompt.includes(`${suite.WorldDirectionPrefix}${suite.WorldDirectionUpdated}`),
        true,
      );

      const inFlightTurn = fetch(`${started.url}${suite.CampaignsPath}${suite.Slash}${created.id}${suite.TurnsSuffix}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({ text: suite.BusyTurnPrompt }),
      });
      await directorStarted.promise;

      const lockedWorldDefault = await fetch(
        `${started.url}${suite.CampaignsPath}${suite.Slash}${created.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({ worldDefault: suite.FantasySetKey }),
        },
      );
      assert.equal(lockedWorldDefault.status, suite.StatusConflict);

      const lockedExplicit = await fetch(
        `${started.url}${suite.CampaignsPath}${suite.Slash}${created.id}`,
        {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify({ worldDefaultExplicit: false }),
        },
      );
      assert.equal(lockedExplicit.status, suite.StatusConflict);

      releaseTurn.open();
      const finishedTurn = await inFlightTurn;
      await finishedTurn.text();
    } finally {
      if (server !== null) {
        await server.stop();
      }
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});

describe('RP #43 Task 2 HTTP: Prose Dials and 8-Style sceneStyleProfiles Wire Contracts', () => {
  const PROSE_HTTP_SUITE = Object.freeze({
    ApiKey: 'sk-test-rp43-http-001',
    ModelDirector: 'openai/gpt-4.1-mini',
    ModelComposer: 'openai/gpt-4.1',
    SettingsPath: '/api/settings',
    ProtocolDefaultsPath: '/api/protocol/defaults',
    CampaignsPath: '/api/campaigns',
    FromWizardPath: '/api/campaigns/from-wizard',
    ProtocolSuffix: '/protocol',
    Slash: '/',
    MethodGet: 'GET',
    MethodPut: 'PUT',
    MethodPost: 'POST',
    MethodPatch: 'PATCH',
    OriginHeader: 'Origin',
    CsrfHeader: 'X-Worlds-CSRF',
    ContentTypeHeader: 'Content-Type',
    JsonMime: 'application/json',
    StatusOk: 200,
    StatusCreated: 201,
    StatusBadRequest: 400,
    ExpectedStyleCount: 8,
    GlobalNoneText: 'Global plain everyday prose override.',
    GlobalNoneSample: 'Global normal cadence sample.',
    GlobalLegacyNoneText: 'Legacy text-only update preserving overrides.',
    CampaignTitle: 'Harbor Prose Campaign',
    WizardTitle: 'Wizard Prose Campaign',
    Premise: 'Fog rolls over the harbor quay.',
    StyleAnchor: 'Raymond Chandler',
    GenreFlavor: 'Maritime noir',
    RawAvoidWords: 'shivered; CHUCKLED\nshivered, smirked',
    NormalizedAvoidWords: 'shivered, CHUCKLED, smirked',
    SessionFocus: 'Trace the harbor ledger tonight.',
    UpdatedSessionFocus: 'Confront the dock master at dawn.',
    CampaignCombatText: 'Lean warehouse brawl prose.',
    CampaignCombatSample: 'Steel clanged against iron hoops.',
    BadEnumValue: 'not-a-valid-dial',
    BadControlText: 'Bad\u0007control',
    UnknownStyleKey: 'mystery_style',
    UnknownProfileKeyValue: 'unexpected',
  });

  it('round-trips global sceneStyleProfiles, protocol endpoints, campaign dials, wizard dials, and rejects dual/invalid payloads with 400', async () => {
    const suite = PROSE_HTTP_SUITE;
    const env = createTempEnvironment({ envApiKey: suite.ApiKey });
    const store = new SqliteStore(env.config.dbPath);
    let server = null;
    try {
      store.updateSettings({
        models: {
          director: suite.ModelDirector,
          composer: suite.ModelComposer,
          main: suite.ModelComposer,
          recurring: suite.ModelComposer,
          scribe: suite.ModelComposer,
          brainRound: suite.ModelComposer,
        },
        pedantEnabled: false,
      });
      const { client } = createScriptedOpenRouterClient([], { store });
      const fakeCatalog = createFakeModelCatalog({
        modelIds: [suite.ModelDirector, suite.ModelComposer],
      });
      server = await WorldsServer.create({
        config: env.config,
        store,
        client,
        publicDir: env.publicDir,
        modelCatalog: fakeCatalog.catalog,
      });
      const started = await server.start();
      const headers = {
        [suite.OriginHeader]: started.url,
        [suite.CsrfHeader]: started.csrfToken,
        [suite.ContentTypeHeader]: suite.JsonMime,
      };

      const defaultsBefore = await (await fetch(`${started.url}${suite.ProtocolDefaultsPath}`)).json();
      assert.equal(Object.keys(defaultsBefore.sceneStyles).length, suite.ExpectedStyleCount);
      assert.equal(Object.keys(defaultsBefore.sceneStyleProfiles).length, suite.ExpectedStyleCount);
      assert.deepEqual(
        defaultsBefore.sceneStyleProfiles[SceneStyle.None],
        SceneStyleProfile.defaultProfile(SceneStyle.None),
      );

      const putProfileRes = await fetch(`${started.url}${suite.SettingsPath}`, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify({
          sceneStyleProfiles: {
            [SceneStyle.None]: {
              text: suite.GlobalNoneText,
              proseDensity: ProseDensity.Sparse,
              showTell: ShowTell.StrictShow,
              proseSample: suite.GlobalNoneSample,
            },
          },
        }),
      });
      assert.equal(putProfileRes.status, suite.StatusOk);
      const putProfileJson = await putProfileRes.json();
      assert.equal(putProfileJson.sceneStyles[SceneStyle.None], suite.GlobalNoneText);
      assert.equal(putProfileJson.sceneStyleProfiles[SceneStyle.None].proseDensity, ProseDensity.Sparse);
      assert.equal(putProfileJson.sceneStyleProfiles[SceneStyle.None].showTell, ShowTell.StrictShow);
      assert.equal(putProfileJson.sceneStyleProfiles[SceneStyle.None].proseSample, suite.GlobalNoneSample);

      const defaultsAfter = await (await fetch(`${started.url}${suite.ProtocolDefaultsPath}`)).json();
      assert.equal(defaultsAfter.sceneStyles[SceneStyle.None], suite.GlobalNoneText);
      assert.equal(defaultsAfter.sceneStyleProfiles[SceneStyle.None].proseDensity, ProseDensity.Sparse);
      assert.equal(defaultsAfter.sceneStyleProfiles[SceneStyle.None].proseSample, suite.GlobalNoneSample);

      const legacyPutRes = await fetch(`${started.url}${suite.SettingsPath}`, {
        method: suite.MethodPut,
        headers,
        body: JSON.stringify({
          sceneStyles: { [SceneStyle.None]: suite.GlobalLegacyNoneText },
        }),
      });
      assert.equal(legacyPutRes.status, suite.StatusOk);
      const legacyPutJson = await legacyPutRes.json();
      assert.equal(legacyPutJson.sceneStyles[SceneStyle.None], suite.GlobalLegacyNoneText);
      assert.equal(legacyPutJson.sceneStyleProfiles[SceneStyle.None].proseDensity, ProseDensity.Sparse);
      assert.equal(legacyPutJson.sceneStyleProfiles[SceneStyle.None].showTell, ShowTell.StrictShow);
      assert.equal(legacyPutJson.sceneStyleProfiles[SceneStyle.None].proseSample, suite.GlobalNoneSample);

      const badSettingsPayloads = [
        {
          sceneStyles: { [SceneStyle.None]: suite.GlobalNoneText },
          sceneStyleProfiles: { [SceneStyle.None]: { text: suite.GlobalNoneText } },
        },
        { sceneStyleProfiles: suite.BadEnumValue },
        { sceneStyleProfiles: { [suite.UnknownStyleKey]: { text: suite.GlobalNoneText } } },
        { sceneStyleProfiles: { [SceneStyle.Combat]: { proseDensity: ProseDensity.Unset } } },
        { sceneStyleProfiles: { [SceneStyle.Combat]: { unknownKey: suite.UnknownProfileKeyValue } } },
      ];
      for (const badSettingsBody of badSettingsPayloads) {
        const badRes = await fetch(`${started.url}${suite.SettingsPath}`, {
          method: suite.MethodPut,
          headers,
          body: JSON.stringify(badSettingsBody),
        });
        assert.equal(badRes.status, suite.StatusBadRequest);
      }

      const createRes = await fetch(`${started.url}${suite.CampaignsPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.CampaignTitle,
          premise: suite.Premise,
          styleAnchor: suite.StyleAnchor,
          proseDensity: ProseDensity.Sparse,
          vocabularyRegister: VocabularyRegister.Hardboiled,
          showTell: ShowTell.StrictShow,
          povTightness: PovTightness.Tight,
          genreFlavor: suite.GenreFlavor,
          avoidWords: suite.RawAvoidWords,
          sessionFocus: suite.SessionFocus,
        }),
      });
      assert.equal(createRes.status, suite.StatusCreated);
      const created = await createRes.json();
      assert.equal(created.styleAnchor, suite.StyleAnchor);
      assert.equal(created.proseDensity, ProseDensity.Sparse);
      assert.equal(created.vocabularyRegister, VocabularyRegister.Hardboiled);
      assert.equal(created.showTell, ShowTell.StrictShow);
      assert.equal(created.povTightness, PovTightness.Tight);
      assert.equal(created.genreFlavor, suite.GenreFlavor);
      assert.equal(created.avoidWords, suite.NormalizedAvoidWords);
      assert.equal(created.sessionFocus, suite.SessionFocus);

      const campaignPath = `${suite.CampaignsPath}${suite.Slash}${created.id}`;
      const patchRes = await fetch(`${started.url}${campaignPath}`, {
        method: suite.MethodPatch,
        headers,
        body: JSON.stringify({
          sessionFocus: suite.UpdatedSessionFocus,
          proseDensity: ProseDensity.Dense,
          sceneStyleProfiles: {
            [SceneStyle.Combat]: {
              text: suite.CampaignCombatText,
              proseDensity: ProseDensity.Sparse,
              showTell: ShowTell.DirectTell,
              proseSample: suite.CampaignCombatSample,
            },
          },
        }),
      });
      assert.equal(patchRes.status, suite.StatusOk);
      const patched = await patchRes.json();
      assert.equal(patched.sessionFocus, suite.UpdatedSessionFocus);
      assert.equal(patched.proseDensity, ProseDensity.Dense);

      const protocolRes = await fetch(`${started.url}${campaignPath}${suite.ProtocolSuffix}`, {
        method: suite.MethodGet,
      });
      assert.equal(protocolRes.status, suite.StatusOk);
      const protocolJson = await protocolRes.json();
      assert.equal(Object.keys(protocolJson.sceneStyles).length, suite.ExpectedStyleCount);
      assert.equal(Object.keys(protocolJson.sceneStyleProfiles).length, suite.ExpectedStyleCount);
      assert.equal(protocolJson.sceneStyleProfiles[SceneStyle.Combat].text, suite.CampaignCombatText);
      assert.equal(protocolJson.sceneStyleProfiles[SceneStyle.Combat].proseDensity, ProseDensity.Sparse);
      assert.equal(protocolJson.sceneStyleProfiles[SceneStyle.Combat].showTell, ShowTell.DirectTell);
      assert.equal(protocolJson.sceneStyleProfiles[SceneStyle.Combat].proseSample, suite.CampaignCombatSample);
      assert.equal(protocolJson.customizedStyles.includes(SceneStyle.Combat), true);

      const wizardRes = await fetch(`${started.url}${suite.FromWizardPath}`, {
        method: suite.MethodPost,
        headers,
        body: JSON.stringify({
          title: suite.WizardTitle,
          premise: suite.Premise,
          styleAnchor: suite.StyleAnchor,
          proseDensity: ProseDensity.Balanced,
          vocabularyRegister: VocabularyRegister.Literary,
          showTell: ShowTell.Balanced,
          povTightness: PovTightness.Loose,
          genreFlavor: suite.GenreFlavor,
          avoidWords: suite.RawAvoidWords,
          sessionFocus: suite.SessionFocus,
        }),
      });
      assert.equal(wizardRes.status, suite.StatusCreated);
      const wizardJson = await wizardRes.json();
      assert.equal(wizardJson.campaign.vocabularyRegister, VocabularyRegister.Literary);
      assert.equal(wizardJson.campaign.povTightness, PovTightness.Loose);
      assert.equal(wizardJson.campaign.avoidWords, suite.NormalizedAvoidWords);

      const badDialBodies = [
        { title: suite.CampaignTitle, proseDensity: suite.BadEnumValue },
        { title: suite.CampaignTitle, vocabularyRegister: suite.BadEnumValue },
        { title: suite.CampaignTitle, showTell: suite.BadEnumValue },
        { title: suite.CampaignTitle, povTightness: suite.BadEnumValue },
        { title: suite.CampaignTitle, styleAnchor: suite.BadControlText },
        { title: suite.CampaignTitle, avoidWords: suite.BadControlText },
      ];
      for (const badBody of badDialBodies) {
        const badCreate = await fetch(`${started.url}${suite.CampaignsPath}`, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify(badBody),
        });
        assert.equal(badCreate.status, suite.StatusBadRequest);

        const badWizard = await fetch(`${started.url}${suite.FromWizardPath}`, {
          method: suite.MethodPost,
          headers,
          body: JSON.stringify(badBody),
        });
        assert.equal(badWizard.status, suite.StatusBadRequest);
      }

      const badPatchPayloads = [
        {
          sceneStyles: { [SceneStyle.Combat]: suite.CampaignCombatText },
          sceneStyleProfiles: { [SceneStyle.Combat]: { text: suite.CampaignCombatText } },
        },
        { proseDensity: suite.BadEnumValue },
        { sceneStyleProfiles: { [SceneStyle.Combat]: { showTell: ShowTell.Unset } } },
      ];
      for (const badPatchBody of badPatchPayloads) {
        const badPatch = await fetch(`${started.url}${campaignPath}`, {
          method: suite.MethodPatch,
          headers,
          body: JSON.stringify(badPatchBody),
        });
        assert.equal(badPatch.status, suite.StatusBadRequest);
      }
    } finally {
      if (server !== null) {
        await server.stop();
      }
      store.close();
      fs.rmSync(env.tempRoot, { recursive: true, force: true });
    }
  });
});
