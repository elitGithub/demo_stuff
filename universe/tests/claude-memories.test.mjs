import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { ClaudeMemories } from '../src/memories/ClaudeMemories.mjs';
import { MemoryConfig } from '../src/memories/MemoryConfig.mjs';
import { MemoryLanding } from '../src/memories/MemoryLanding.mjs';
import { MemoryLock } from '../src/memories/MemoryLock.mjs';
import { MemoryPack } from '../src/memories/MemoryPack.mjs';
import { MemorySettings } from '../src/memories/MemorySettings.mjs';
import { digest } from '../src/r2.mjs';
import { FileErrors } from '../src/sync/FileErrors.mjs';
import { PlainBucket } from './support/PlainBucket.mjs';

const { Text, Field, PackFolder, Encoding, PathSeparator } = MemorySettings;

const Machine = Object.freeze({ Alpha: 'alpha', Beta: 'beta', Gamma: 'gamma', Invalid: 'Alpha', BadSlot: 'Bad Name' });
const Slot = Object.freeze({
  Alpha: 'alpha.locked',
  Beta: 'beta.locked',
  Gamma: 'gamma.locked',
  Bad: 'Bad Name.locked',
});
const Secret = Object.freeze({
  AccessKey: 'AKIATESTKEYID0001',
  SecretKey: 'test-secret-access-key-0001',
  Password: 'correct horse battery staple',
  Wrong: 'wrong horse battery staple',
  Short: 'abcdefghijm',
  Repeated: 'zzzzzzzzzzzzzz',
  CommonUpper: 'QWERTY123456',
  CommonMixed: 'Password1234',
});
const MinPassword = 12;
const ListedPasswords = 1197;
const PasswordList = new URL('../src/memories/common-passwords.txt', import.meta.url);
const Dir = Object.freeze({
  Memory: 'memory',
  Shared: 'shared',
  Ledgers: 'ledgers',
  SettingsA: 'settings-a',
  SettingsB: 'settings-b',
  Void: 'void',
  Local: 'local',
  Empty: 'empty',
  Sub: 'sub',
  Brain: 'character-brain',
  Tuning: 'reply-tuning',
  Absent: 'absent',
  Link: 'memory-link',
  Stale: 'stale',
  Extra: 'extra-src',
  RelativeExtra: 'relative/dir',
  AbsentExtra: 'absent-extra',
  ExtraLink: 'extra-link',
});
const ExtraAlias = Object.freeze({
  Ag: 'ag',
  BadAlias: 'Bad_Name',
  BadKey: 'Bad_Key',
  EscapeKey: '../escape',
});
const Name = Object.freeze({
  ConfigFile: 'claude-memories.json',
  Manifest: 'MANIFEST.json',
  Landing: 'remote-machine',
  Incoming: 'remote-machine.incoming',
  Previous: 'remote-machine.previous',
  Note: 'MEMORY.md',
  Instructions: 'CLAUDE.md',
  LocalInstructions: 'CLAUDE.local.md',
  RemoteInstructions: 'REMOTE-CLAUDE.md',
  RemoteLocalInstructions: 'REMOTE-CLAUDE.local.md',
  Agents: 'AGENTS.md',
  Gemini: 'GEMINI.md',
  RemoteAgents: 'REMOTE-AGENTS.md',
  RemoteGemini: 'REMOTE-GEMINI.md',
  Skill: 'skill.md',
  BareExtra: 'bare.txt',
  ExtraNote: 'note.md',
  Deep: 'deep.md',
  SharedNote: 'shared.md',
  Settings: 'settings.json',
  Progress: 'progress.md',
  Screenshot: 'shot.png',
  Accented: 'notes été.md',
  Link: 'link.md',
  Inner: 'x.md',
  Stray: 'notes.txt',
  StaleFile: 'stale.txt',
  PreviousFile: 'previous.md',
  SlashLedger: 'a/b',
  ParentLedger: '..',
});
const Method = Object.freeze({ Get: 'GET', Put: 'PUT' });
const Command = Object.freeze({ Send: 'send', Unknown: 'explode' });
const Quoted = Object.freeze({
  NotTerminal: 'Run this in your own terminal.',
  NothingToGet: 'Nothing to get: no other machine has sent yet.',
  Labels: Object.freeze(['R2 access key id', 'R2 secret access key', 'Password', 'Password again']),

  /**
   * @param {string} slotKey
   * @returns {string}
   */
  CouldNotOpen(slotKey) {
    return `Could not open ${slotKey}: wrong password, or the file was changed.`;
  },
});
const Attack = Object.freeze({
  ParentFirst: '../x',
  Absolute: '/abs',
  ParentInside: 'memory/../x',
  EmptySegment: 'memory//x',
  DotSegment: 'memory/./x',
  OutsideFolders: 'other/x',
  BareFolder: 'memory',
  MemoryInstructions: 'memory/CLAUDE.md',
  LedgerLocalInstructions: 'ledgers/a/CLAUDE.local.md',
  NulByte: 'memory/a\0b',
  ManifestName: Name.Manifest,
  ExtraBareFile: `${PackFolder.Extra}${PathSeparator}${Name.BareExtra}`,
  ExtraBadAlias: `${PackFolder.Extra}${PathSeparator}${ExtraAlias.BadAlias}${PathSeparator}${Name.ExtraNote}`,
  ExtraGemini: `${PackFolder.Extra}${PathSeparator}${ExtraAlias.Ag}${PathSeparator}${Name.Gemini}`,
  ExtraAgents: `${PackFolder.Extra}${PathSeparator}${ExtraAlias.Ag}${PathSeparator}${Name.Agents}`,
});
const Path = Object.freeze({
  Honest: 'memory/honest.md',
  Second: 'memory/second.md',
  Extra: 'memory/extra.md',
  File: 'memory/a',
  Nested: 'memory/a/b',
});
const Flips = Object.freeze([
  Object.freeze({ label: 'the magic', offset: 0 }),
  Object.freeze({ label: 'the format byte', offset: 9 }),
  Object.freeze({ label: 'the salt', offset: 10 }),
  Object.freeze({ label: 'the IV', offset: 37 }),
  Object.freeze({ label: 'the body', offset: 38 }),
  Object.freeze({ label: 'the tag', offset: -1 }),
]);
const Cuts = Object.freeze([
  Object.freeze({ label: 'inside the header', end: 37 }),
  Object.freeze({ label: 'after the header', end: 38 }),
  Object.freeze({ label: 'inside the tag', end: 53 }),
  Object.freeze({ label: 'header and tag only', end: 54 }),
  Object.freeze({ label: 'the last byte missing', end: -1 }),
]);
const Fixture = Object.freeze({
  TempPrefix: 'claude-memories-test-',
  Account: 'testaccount',
  Bucket: 'claude-memories',
  SentAt: '2026-11-30T10:00:00.000Z',
  BinaryBytes: 2048,
  FlipMask: 0xff,
  SizeOffset: 1,
  WrongVersion: 2,
  NotADate: 'not a date',
  BrokenJson: '{',
  Honest: 'honest content',
  Other: 'other content',
  Garbage: 'not a gzip stream',
  ShortFile: 3,
  Stray: 'unrelated object',
  Previous: 'previous landing',
  R2Code: 'SignatureDoesNotMatch',
  R2Body: '<Error><Code>SignatureDoesNotMatch</Code></Error>',
  Forbidden: 403,
  Rejected: 'rejected',
  ScriptUrl: '../scripts/claude-memories.mjs',
  SpawnTimeoutMs: 30000,
  OpenUmask: 0o000,
  ModeMask: 0o777,
  FolderMode: 0o700,
  FileMode: 0o600,
  BadNameBytes: Object.freeze([0x6e, 0xe9, 0x2e, 0x6d, 0x64]),
  ExitFailure: 1,
  Sends: 2,
  NonStringPath: 42,
  ExtraFileCount: 3,
  NoSkippedLinks: 0,
  OneSkippedLink: 1,
  Timeout: Object.freeze({ Base: 120000, BytesPerSecond: 25000, Millisecond: 1000 }),
  Files: Object.freeze([
    Object.freeze({
      source: join(Dir.Memory, Name.Note),
      pack: join(PackFolder.Memory, Name.Note),
      binary: false,
    }),
    Object.freeze({
      source: join(Dir.Memory, Name.Instructions),
      pack: join(PackFolder.Memory, Name.RemoteInstructions),
      binary: false,
    }),
    Object.freeze({
      source: join(Dir.Memory, Dir.Sub, Name.Deep),
      pack: join(PackFolder.Memory, Dir.Sub, Name.Deep),
      binary: false,
    }),
    Object.freeze({
      source: join(Dir.Shared, Name.SharedNote),
      pack: join(PackFolder.SharedMemory, Name.SharedNote),
      binary: false,
    }),
    Object.freeze({
      source: join(Dir.SettingsA, Name.Settings),
      pack: join(PackFolder.Settings, Name.Settings),
      binary: false,
    }),
    Object.freeze({
      source: join(Dir.SettingsB, Name.Instructions),
      pack: join(PackFolder.Settings, Name.RemoteInstructions),
      binary: false,
    }),
    Object.freeze({
      source: join(Dir.Ledgers, Dir.Brain, Name.Progress),
      pack: join(PackFolder.Ledgers, Dir.Brain, Name.Progress),
      binary: false,
    }),
    Object.freeze({
      source: join(Dir.Ledgers, Dir.Brain, Name.Screenshot),
      pack: join(PackFolder.Ledgers, Dir.Brain, Name.Screenshot),
      binary: true,
    }),
    Object.freeze({
      source: join(Dir.Ledgers, Dir.Brain, Name.Accented),
      pack: join(PackFolder.Ledgers, Dir.Brain, Name.Accented),
      binary: false,
    }),
    Object.freeze({
      source: join(Dir.Ledgers, Dir.Tuning, Name.LocalInstructions),
      pack: join(PackFolder.Ledgers, Dir.Tuning, Name.RemoteLocalInstructions),
      binary: false,
    }),
  ]),
});
const NoOverrides = Object.freeze({});
const BadConfigs = Object.freeze([
  Object.freeze({
    label: 'a machine name with capitals',
    overrides: Object.freeze({ [Field.Machine]: Machine.Invalid }),
    field: Field.Machine,
  }),
  Object.freeze({
    label: 'a ledger name with a slash',
    overrides: Object.freeze({ [Field.Ledgers]: Object.freeze([Name.SlashLedger]) }),
    field: Field.Ledgers,
  }),
  Object.freeze({
    label: 'a ledger name that is the parent folder',
    overrides: Object.freeze({ [Field.Ledgers]: Object.freeze([Name.ParentLedger]) }),
    field: Field.Ledgers,
  }),
  Object.freeze({
    label: 'two settings files with one name',
    overrides: Object.freeze({
      [Field.Settings]: Object.freeze([resolve(Dir.SettingsA, Name.Settings), resolve(Dir.SettingsB, Name.Settings)]),
    }),
    field: Field.Settings,
  }),
  Object.freeze({
    label: 'a relative memory path',
    overrides: Object.freeze({ [Field.Memory]: Dir.Memory }),
    field: Field.Memory,
  }),
  Object.freeze({
    label: 'a settings value that is not a list',
    overrides: Object.freeze({ [Field.Settings]: Name.Settings }),
    field: Field.Settings,
  }),
  Object.freeze({
    label: 'a missing bucket',
    overrides: Object.freeze({ [Field.Bucket]: undefined }),
    field: Field.Bucket,
  }),
  Object.freeze({
    label: 'null extraFolders',
    overrides: Object.freeze({ [Field.ExtraFolders]: null }),
    field: Field.ExtraFolders,
  }),
  Object.freeze({
    label: 'an array extraFolders',
    overrides: Object.freeze({ [Field.ExtraFolders]: Object.freeze([]) }),
    field: Field.ExtraFolders,
  }),
  Object.freeze({
    label: 'a string extraFolders',
    overrides: Object.freeze({ [Field.ExtraFolders]: Dir.Extra }),
    field: Field.ExtraFolders,
  }),
  Object.freeze({
    label: 'an extraFolders key with parent escape',
    overrides: Object.freeze({ [Field.ExtraFolders]: Object.freeze({ [ExtraAlias.EscapeKey]: resolve(Dir.Extra) }) }),
    field: Field.ExtraFolders,
  }),
  Object.freeze({
    label: 'an extraFolders key with invalid characters',
    overrides: Object.freeze({ [Field.ExtraFolders]: Object.freeze({ [ExtraAlias.BadKey]: resolve(Dir.Extra) }) }),
    field: Field.ExtraFolders,
  }),
  Object.freeze({
    label: 'an extraFolders key with a slash',
    overrides: Object.freeze({ [Field.ExtraFolders]: Object.freeze({ [Name.SlashLedger]: resolve(Dir.Extra) }) }),
    field: Field.ExtraFolders,
  }),
  Object.freeze({
    label: 'a relative extraFolders path',
    overrides: Object.freeze({ [Field.ExtraFolders]: Object.freeze({ [ExtraAlias.Ag]: Dir.RelativeExtra }) }),
    field: Field.ExtraFolders,
  }),
  Object.freeze({
    label: 'a non-string extraFolders path',
    overrides: Object.freeze({ [Field.ExtraFolders]: Object.freeze({ [ExtraAlias.Ag]: Fixture.NonStringPath }) }),
    field: Field.ExtraFolders,
  }),
]);

const roots = [];

after(async () => {
  for (const root of roots) {
    await rm(root, { recursive: true, force: true });
  }
});

/**
 * @returns {Promise<string>}
 * @throws {Error}
 */
async function workspace() {
  const root = await mkdtemp(join(tmpdir(), Fixture.TempPrefix));
  roots.push(root);
  return root;
}

/**
 * @param {string} machine
 * @param {string} source
 * @returns {Buffer}
 */
function contentOf(machine, source) {
  return Buffer.from(`${machine}:${source}`, Encoding.Utf8);
}

/**
 * @returns {Promise<Response>}
 */
async function refusing() {
  return new Response(Fixture.R2Body, { status: Fixture.Forbidden });
}

/**
 * @param {Promise} pending
 * @returns {Promise<string>}
 * @throws {Error}
 */
async function messageOf(pending) {
  const [outcome] = await Promise.allSettled([pending]);
  assert.equal(outcome.status, Fixture.Rejected);
  return outcome.reason.message;
}

/**
 * @param {string | Buffer} value
 * @returns {void}
 * @throws {Error}
 */
function assertClean(value) {
  for (const secret of [Secret.AccessKey, Secret.SecretKey, Secret.Password, Secret.Wrong]) {
    assert.equal(value.includes(secret), false);
  }
}

/**
 * @param {number} bytes
 * @returns {number}
 */
function timeoutFor(bytes) {
  return Fixture.Timeout.Base + Math.ceil(bytes / Fixture.Timeout.BytesPerSecond) * Fixture.Timeout.Millisecond;
}

/**
 * @param {string} root
 * @param {string} machine
 * @param {object} overrides
 * @returns {Promise<{home: string, localRoot: string, expected: Map<string, Buffer>, config: object}>}
 * @throws {Error}
 */
async function createPc(root, machine, overrides) {
  const home = join(root, machine);
  const expected = new Map();
  for (const file of Fixture.Files) {
    const target = join(home, file.source);
    const bytes = file.binary ? randomBytes(Fixture.BinaryBytes) : contentOf(machine, file.source);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, bytes);
    expected.set(file.pack, bytes);
  }
  await mkdir(join(home, Dir.Memory, Dir.Empty), { recursive: true });
  await mkdir(join(home, Dir.Void), { recursive: true });
  const localRoot = join(home, Dir.Local);
  await mkdir(localRoot, { recursive: true });
  const configFile = join(home, Name.ConfigFile);
  await writeFile(configFile, JSON.stringify({
    [Field.Machine]: machine,
    [Field.Account]: Fixture.Account,
    [Field.Bucket]: Fixture.Bucket,
    [Field.Memory]: join(home, Dir.Memory),
    [Field.SharedMemory]: join(home, Dir.Shared),
    [Field.Settings]: [join(home, Dir.SettingsA, Name.Settings), join(home, Dir.SettingsB, Name.Instructions)],
    [Field.LedgerRoot]: join(home, Dir.Ledgers),
    [Field.Ledgers]: [Dir.Brain, Dir.Tuning],
    ...overrides,
  }));
  return { home, localRoot, expected, config: await MemoryConfig.read(configFile) };
}

/**
 * @param {Function} transport
 * @param {{config: object}} pc
 * @returns {ClaudeMemories}
 */
function memoriesFor(transport, pc) {
  return new ClaudeMemories({
    transport,
    config: pc.config,
    /**
     * @returns {Date}
     */
    now: () => new Date(Fixture.SentAt),
  });
}

/**
 * @param {{localRoot: string}} pc
 * @returns {string}
 */
function landingOf(pc) {
  return join(pc.localRoot, Name.Landing);
}

/**
 * @param {PlainBucket} bucket
 * @param {{config: object}} sender
 * @param {{config: object, localRoot: string}} receiver
 * @returns {Promise<{sent: object, got: object}>}
 * @throws {Error}
 */
async function exchange(bucket, sender, receiver) {
  const sent = await memoriesFor(bucket.transport, sender).send(Secret.Password);
  const got = await memoriesFor(bucket.transport, receiver).get(Secret.Password, receiver.localRoot);
  return { sent, got };
}

/**
 * @param {string} folder
 * @returns {Promise<Map<string, Buffer>>}
 * @throws {Error}
 */
async function readTree(folder) {
  const found = new Map();
  const children = await FileErrors.missing(readdir(folder, { recursive: true, withFileTypes: true }));
  if (children === null) {
    return found;
  }
  for (const child of children) {
    if (child.isFile()) {
      const path = join(child.parentPath, child.name);
      found.set(relative(folder, path), await readFile(path));
    }
  }
  return found;
}

/**
 * @param {string} folder
 * @returns {Promise<Array<{directory: boolean, mode: number}>>}
 * @throws {Error}
 */
async function modesUnder(folder) {
  const modes = [];
  for (const child of await readdir(folder, { recursive: true, withFileTypes: true })) {
    const info = await stat(join(child.parentPath, child.name));
    modes.push({ directory: child.isDirectory(), mode: info.mode & Fixture.ModeMask });
  }
  return modes;
}

/**
 * @param {string} machine
 * @param {Array<{path: string, bytes: Buffer}>} files
 * @returns {{manifest: {version: number, machine: string, sentAt: string, files: Array<{path: string, size: number, sha256: string}>}, files: Array<{path: string, data: string}>}}
 */
function documentFor(machine, files) {
  return {
    manifest: {
      version: MemorySettings.ManifestVersion,
      machine,
      sentAt: Fixture.SentAt,
      files: files.map((file) => ({ path: file.path, size: file.bytes.length, sha256: digest(file.bytes) })),
    },
    files: files.map((file) => ({ path: file.path, data: file.bytes.toString(Encoding.Base64) })),
  };
}

/**
 * @param {string} path
 * @param {string} content
 * @returns {{path: string, bytes: Buffer}}
 */
function honestFile(path, content) {
  return { path, bytes: Buffer.from(content, Encoding.Utf8) };
}

/**
 * @param {object} document
 * @returns {Promise<Buffer>}
 * @throws {Error}
 */
function lockedPack(document) {
  return MemoryLock.lock(gzipSync(Buffer.from(JSON.stringify(document), Encoding.Utf8)), Secret.Password);
}

/**
 * @param {Buffer} locked
 * @param {string} message
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertRefusedPack(locked, message) {
  const root = await workspace();
  const bucket = new PlainBucket();
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  await MemoryLanding.land(
    beta.localRoot,
    { version: MemorySettings.ManifestVersion, machine: Machine.Gamma, sentAt: Fixture.SentAt, files: [] },
    [{ path: join(PackFolder.Memory, Name.PreviousFile), bytes: Buffer.from(Fixture.Previous, Encoding.Utf8) }],
  );
  const previous = await readTree(landingOf(beta));
  bucket.seed(Slot.Alpha, locked);
  assert.equal(await messageOf(memoriesFor(bucket.transport, beta).get(Secret.Password, beta.localRoot)), message);
  assert.deepEqual(await readTree(landingOf(beta)), previous);
  assert.deepEqual(await readdir(beta.localRoot), [Name.Landing]);
}

test('round trip between two machines', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  assert.equal(await FileErrors.missing(stat(landingOf(beta))), null);
  const { sent, got } = await exchange(bucket, alpha, beta);
  assert.equal(sent.slotKey, Slot.Alpha);
  assert.equal(sent.fileCount, Fixture.Files.length);
  assert.equal(sent.skippedLinks, 0);
  assert.equal(got.machine, Machine.Alpha);
  assert.equal(got.fileCount, Fixture.Files.length);
  assert.equal(got.sentAt.toISOString(), Fixture.SentAt);
  const landed = await readTree(landingOf(beta));
  const manifest = JSON.parse(landed.get(Name.Manifest));
  landed.delete(Name.Manifest);
  assert.deepEqual(landed, alpha.expected);
  assert.equal(manifest.machine, Machine.Alpha);
  assert.equal(manifest.files.length, Fixture.Files.length);
  assert.equal((await stat(landingOf(beta))).mode & Fixture.ModeMask, Fixture.FolderMode);
  for (const entry of await modesUnder(landingOf(beta))) {
    assert.equal(entry.mode, entry.directory ? Fixture.FolderMode : Fixture.FileMode);
  }
  assert.deepEqual(await readdir(beta.localRoot), [Name.Landing]);
  const upload = bucket.requests.find((request) => request.method === Method.Put);
  assert.equal(upload.options.timeoutMs, timeoutFor(sent.lockedBytes));
  const download = bucket.requests.find((request) => request.method === Method.Get && request.key === Slot.Alpha);
  assert.equal(download.options.timeoutMs, Fixture.Timeout.Base);
  assert.equal(download.options.bodyTimeoutMs(String(sent.lockedBytes)), timeoutFor(sent.lockedBytes));
});

test('landed modes hold under a permissive umask', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  const previousMask = process.umask(Fixture.OpenUmask);
  try {
    await exchange(bucket, alpha, beta);
  } finally {
    process.umask(previousMask);
  }
  assert.equal((await stat(landingOf(beta))).mode & Fixture.ModeMask, Fixture.FolderMode);
  for (const entry of await modesUnder(landingOf(beta))) {
    assert.equal(entry.mode, entry.directory ? Fixture.FolderMode : Fixture.FileMode);
  }
});

test('send succeeds with an empty memory folder', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, { [Field.Memory]: join(root, Machine.Alpha, Dir.Void) });
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  const { sent, got } = await exchange(bucket, alpha, beta);
  const outsideMemory = Fixture.Files.filter((file) => !file.pack.startsWith(PackFolder.Memory)).length;
  assert.equal(sent.fileCount, outsideMemory);
  assert.equal(got.fileCount, outsideMemory);
  for (const path of (await readTree(landingOf(beta))).keys()) {
    assert.equal(path.startsWith(PackFolder.Memory), false);
  }
});

test('send skips and counts symbolic links inside a folder', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  await symlink(join(alpha.home, Dir.Shared, Name.SharedNote), join(alpha.home, Dir.Memory, Name.Link));
  const { sent } = await exchange(bucket, alpha, beta);
  assert.equal(sent.skippedLinks, 1);
  assert.equal(sent.fileCount, Fixture.Files.length);
  const landed = await readTree(landingOf(beta));
  assert.equal(landed.has(join(PackFolder.Memory, Name.Link)), false);
});

test('refuses a wrong password', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  await memoriesFor(bucket.transport, alpha).send(Secret.Password);
  const message = await messageOf(memoriesFor(bucket.transport, beta).get(Secret.Wrong, beta.localRoot));
  assert.equal(message, Quoted.CouldNotOpen(Slot.Alpha));
  assert.deepEqual(await readdir(beta.localRoot), []);
});

for (const flip of Flips) {
  test(`refuses a flipped byte in ${flip.label}`, async () => {
    const root = await workspace();
    const bucket = new PlainBucket();
    const alpha = await createPc(root, Machine.Alpha, NoOverrides);
    const beta = await createPc(root, Machine.Beta, NoOverrides);
    await memoriesFor(bucket.transport, alpha).send(Secret.Password);
    const changed = Buffer.from(bucket.objects.get(Slot.Alpha).body);
    changed[(changed.length + flip.offset) % changed.length] ^= Fixture.FlipMask;
    bucket.seed(Slot.Alpha, changed);
    const message = await messageOf(memoriesFor(bucket.transport, beta).get(Secret.Password, beta.localRoot));
    assert.equal(message, Quoted.CouldNotOpen(Slot.Alpha));
    assert.deepEqual(await readdir(beta.localRoot), []);
  });
}

for (const cut of Cuts) {
  test(`refuses a truncated file: ${cut.label}`, async () => {
    const root = await workspace();
    const bucket = new PlainBucket();
    const alpha = await createPc(root, Machine.Alpha, NoOverrides);
    const beta = await createPc(root, Machine.Beta, NoOverrides);
    await memoriesFor(bucket.transport, alpha).send(Secret.Password);
    bucket.seed(Slot.Alpha, bucket.objects.get(Slot.Alpha).body.subarray(0, cut.end));
    const message = await messageOf(memoriesFor(bucket.transport, beta).get(Secret.Password, beta.localRoot));
    assert.equal(message, Quoted.CouldNotOpen(Slot.Alpha));
    assert.deepEqual(await readdir(beta.localRoot), []);
  });
}

test('refuses a slot renamed to another machine', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  await memoriesFor(bucket.transport, alpha).send(Secret.Password);
  const body = bucket.objects.get(Slot.Alpha).body;
  bucket.objects.delete(Slot.Alpha);
  bucket.seed(Slot.Gamma, body);
  const message = await messageOf(memoriesFor(bucket.transport, beta).get(Secret.Password, beta.localRoot));
  assert.equal(message, Text.MachineMismatch(Machine.Gamma, Machine.Alpha));
  assert.deepEqual(await readdir(beta.localRoot), []);
});

for (const [label, path] of Object.entries(Attack)) {
  test(`refuses a hand-built pack with ${label}`, async () => {
    const file = { path, bytes: Buffer.from(Fixture.Honest, Encoding.Utf8) };
    await assertRefusedPack(await lockedPack(documentFor(Machine.Alpha, [file])), Text.UnsafePath(path));
  });
}

test('refuses a hand-built pack with an extra file', async () => {
  const document = documentFor(Machine.Alpha, [honestFile(Path.Honest, Fixture.Honest)]);
  document.files.push(...documentFor(Machine.Alpha, [honestFile(Path.Extra, Fixture.Other)]).files);
  await assertRefusedPack(await lockedPack(document), Text.ExtraFile(Path.Extra));
});

test('refuses a hand-built pack with a missing file', async () => {
  const document = documentFor(Machine.Alpha, [
    honestFile(Path.Honest, Fixture.Honest),
    honestFile(Path.Second, Fixture.Other),
  ]);
  document.files.pop();
  await assertRefusedPack(await lockedPack(document), Text.MissingFile(Path.Second));
});

test('refuses a hand-built pack with a wrong sha256', async () => {
  const document = documentFor(Machine.Alpha, [honestFile(Path.Honest, Fixture.Honest)]);
  document.manifest.files[0].sha256 = digest(Buffer.from(Fixture.Other, Encoding.Utf8));
  await assertRefusedPack(await lockedPack(document), Text.HashMismatch(Path.Honest));
});

test('refuses a hand-built pack with a wrong size', async () => {
  const document = documentFor(Machine.Alpha, [honestFile(Path.Honest, Fixture.Honest)]);
  document.manifest.files[0].size += Fixture.SizeOffset;
  await assertRefusedPack(await lockedPack(document), Text.SizeMismatch(Path.Honest));
});

test('refuses a hand-built pack with a path listed twice in the manifest', async () => {
  const document = documentFor(Machine.Alpha, [honestFile(Path.Honest, Fixture.Honest)]);
  document.manifest.files.push({ ...document.manifest.files[0] });
  await assertRefusedPack(await lockedPack(document), Text.DuplicatePath(Path.Honest));
});

test('refuses a hand-built pack with a path sent twice', async () => {
  const document = documentFor(Machine.Alpha, [honestFile(Path.Honest, Fixture.Honest)]);
  document.files.push({ ...document.files[0] });
  await assertRefusedPack(await lockedPack(document), Text.DuplicatePath(Path.Honest));
});

test('refuses a hand-built pack with another version', async () => {
  const document = documentFor(Machine.Alpha, [honestFile(Path.Honest, Fixture.Honest)]);
  document.manifest.version = Fixture.WrongVersion;
  await assertRefusedPack(await lockedPack(document), Text.VersionUnsupported(Fixture.WrongVersion));
});

test('refuses a hand-built pack without a manifest', async () => {
  const document = documentFor(Machine.Alpha, [honestFile(Path.Honest, Fixture.Honest)]);
  delete document.manifest;
  await assertRefusedPack(await lockedPack(document), Text.ManifestMissing);
});

test('refuses a hand-built pack with a manifest machine that differs from the slot', async () => {
  const document = documentFor(Machine.Gamma, [honestFile(Path.Honest, Fixture.Honest)]);
  await assertRefusedPack(await lockedPack(document), Text.MachineMismatch(Machine.Alpha, Machine.Gamma));
});

test('refuses a hand-built pack with a date that is not a date', async () => {
  const document = documentFor(Machine.Alpha, [honestFile(Path.Honest, Fixture.Honest)]);
  document.manifest.sentAt = Fixture.NotADate;
  await assertRefusedPack(await lockedPack(document), Text.ManifestInvalid);
});

test('refuses a hand-built pack with a file that is also a folder', async () => {
  const document = documentFor(Machine.Alpha, [
    honestFile(Path.File, Fixture.Honest),
    honestFile(Path.Nested, Fixture.Other),
  ]);
  await assertRefusedPack(await lockedPack(document), Text.PathConflict(Path.Nested));
});

test('refuses a hand-built pack that is not a gzip stream', async () => {
  const locked = await MemoryLock.lock(Buffer.from(Fixture.Garbage, Encoding.Utf8), Secret.Password);
  await assertRefusedPack(locked, Text.PackUnreadable);
});

test('refuses before upload when a source path is missing', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const missing = join(root, Machine.Alpha, Dir.Absent);
  const alpha = await createPc(root, Machine.Alpha, { [Field.Memory]: missing });
  const message = await messageOf(memoriesFor(bucket.transport, alpha).send(Secret.Password));
  assert.equal(message, Text.SourceMissing(missing));
  assert.deepEqual(bucket.requests, []);
});

test('refuses before upload when a source path is a symbolic link', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const link = join(root, Machine.Alpha, Dir.Link);
  const alpha = await createPc(root, Machine.Alpha, { [Field.Memory]: link });
  await symlink(join(alpha.home, Dir.Memory), link);
  const message = await messageOf(memoriesFor(bucket.transport, alpha).send(Secret.Password));
  assert.equal(message, Text.SourceLink(link));
  assert.deepEqual(bucket.requests, []);
});

test('refuses before upload when CLAUDE.md sits beside REMOTE-CLAUDE.md', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  await writeFile(join(alpha.home, Dir.Memory, Name.RemoteInstructions), Fixture.Honest);
  const message = await messageOf(memoriesFor(bucket.transport, alpha).send(Secret.Password));
  assert.equal(message, Text.PackClash(join(PackFolder.Memory, Name.RemoteInstructions)));
  assert.deepEqual(bucket.requests, []);
});

test('refuses before upload when a renamed CLAUDE.md meets a folder of that name', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const folder = join(alpha.home, Dir.Memory, Name.RemoteInstructions);
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, Name.Inner), Fixture.Honest);
  const message = await messageOf(memoriesFor(bucket.transport, alpha).send(Secret.Password));
  assert.equal(message, Text.PackFolderClash(join(PackFolder.Memory, Name.RemoteInstructions, Name.Inner)));
  assert.deepEqual(bucket.requests, []);
});

test('refuses before upload when a file name is not valid UTF-8', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const folder = join(alpha.home, Dir.Memory);
  const badPath = Buffer.concat([Buffer.from(`${folder}${sep}`, Encoding.Utf8), Buffer.from(Fixture.BadNameBytes)]);
  await writeFile(badPath, Fixture.Honest);
  const message = await messageOf(memoriesFor(bucket.transport, alpha).send(Secret.Password));
  assert.equal(message, Text.NameNotUtf8(folder));
  assert.deepEqual(bucket.requests, []);
});

for (const bad of BadConfigs) {
  test(`refuses a settings file with ${bad.label}`, async () => {
    const root = await workspace();
    const file = join(root, Machine.Alpha, Name.ConfigFile);
    const message = await messageOf(createPc(root, Machine.Alpha, bad.overrides));
    assert.equal(message, Text.ConfigField(file, bad.field));
  });
}

test('refuses a settings file that is not JSON', async () => {
  const root = await workspace();
  const file = join(root, Name.ConfigFile);
  await writeFile(file, Fixture.BrokenJson);
  assert.equal(await messageOf(MemoryConfig.read(file)), Text.ConfigMalformed(file));
});

test('refuses a settings file that does not exist', async () => {
  const root = await workspace();
  const file = join(root, Name.ConfigFile);
  assert.equal(await messageOf(MemoryConfig.read(file)), Text.ConfigMissing(file));
});

test('reads a valid settings file into a frozen object', async () => {
  const root = await workspace();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  assert.equal(Object.isFrozen(alpha.config), true);
  assert.equal(Object.isFrozen(alpha.config.settings), true);
  assert.equal(Object.isFrozen(alpha.config.ledgers), true);
  assert.equal(alpha.config.machine, Machine.Alpha);
});

test('send touches only its own slot', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const other = randomBytes(Fixture.BinaryBytes);
  bucket.seed(Slot.Beta, other);
  await memoriesFor(bucket.transport, alpha).send(Secret.Password);
  await memoriesFor(bucket.transport, alpha).send(Secret.Password);
  assert.deepEqual(bucket.objects.get(Slot.Beta).body, other);
  assert.equal(bucket.requests.length, Fixture.Sends);
  assert.equal(bucket.requests.every((request) => request.method === Method.Put && request.key === Slot.Alpha), true);
});

test('get with nothing to get', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  bucket.seed(Slot.Beta, Fixture.Stray);
  bucket.seed(Name.Stray, Fixture.Stray);
  const message = await messageOf(memoriesFor(bucket.transport, beta).get(Secret.Password, beta.localRoot));
  assert.equal(message, Quoted.NothingToGet);
  assert.deepEqual(await readdir(beta.localRoot), []);
  assert.equal(bucket.requests.every((request) => request.options.list === true), true);
});

test('get with two other slots', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  bucket.seed(Slot.Alpha, Fixture.Stray);
  bucket.seed(Slot.Gamma, Fixture.Stray);
  const message = await messageOf(memoriesFor(bucket.transport, beta).get(Secret.Password, beta.localRoot));
  assert.equal(message, Text.MoreThanOne([Machine.Alpha, Machine.Gamma]));
  assert.deepEqual(await readdir(beta.localRoot), []);
});

test('get refuses a slot whose name is not a machine name', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  bucket.seed(Slot.Bad, Fixture.Stray);
  const message = await messageOf(memoriesFor(bucket.transport, beta).get(Secret.Password, beta.localRoot));
  assert.equal(message, Text.BadSlotName([Machine.BadSlot]));
  assert.deepEqual(await readdir(beta.localRoot), []);
});

test('a failed get keeps the previous landing', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  await exchange(bucket, alpha, beta);
  const previous = await readTree(landingOf(beta));
  const message = await messageOf(memoriesFor(bucket.transport, beta).get(Secret.Wrong, beta.localRoot));
  assert.equal(message, Quoted.CouldNotOpen(Slot.Alpha));
  assert.deepEqual(await readTree(landingOf(beta)), previous);
  assert.deepEqual(await readdir(beta.localRoot), [Name.Landing]);
});

test('cleans leftovers', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  for (const leftover of [Name.Incoming, Name.Previous]) {
    await mkdir(join(beta.localRoot, leftover, Dir.Stale), { recursive: true });
    await writeFile(join(beta.localRoot, leftover, Dir.Stale, Name.StaleFile), Fixture.Stray);
  }
  await exchange(bucket, alpha, beta);
  assert.deepEqual(await readdir(beta.localRoot), [Name.Landing]);
});

test('get writes only inside the landing folder', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  await memoriesFor(bucket.transport, alpha).send(Secret.Password);
  const before = await readTree(root);
  await memoriesFor(bucket.transport, beta).get(Secret.Password, beta.localRoot);
  const after = await readTree(root);
  const landingPrefix = `${relative(root, landingOf(beta))}${sep}`;
  for (const [path, bytes] of before) {
    assert.deepEqual(after.get(path), bytes);
  }
  for (const path of after.keys()) {
    assert.equal(before.has(path) || path.startsWith(landingPrefix), true);
  }
});

test('refuses two different passwords', async () => {
  const message = await messageOf(ClaudeMemories.checkNewPassword(Secret.Password, Secret.Wrong));
  assert.equal(message, Text.PasswordMismatch);
});

test('refuses a password shorter than the minimum', async () => {
  const message = await messageOf(ClaudeMemories.checkNewPassword(Secret.Short, Secret.Short));
  assert.equal(message, Text.PasswordShort(MinPassword));
});

test('refuses a password that is one character repeated', async () => {
  const message = await messageOf(ClaudeMemories.checkNewPassword(Secret.Repeated, Secret.Repeated));
  assert.equal(message, Text.PasswordRepeated);
});

test('refuses a password on the most-used list in any case', async () => {
  for (const password of [Secret.CommonUpper, Secret.CommonMixed]) {
    const message = await messageOf(ClaudeMemories.checkNewPassword(password, password));
    assert.equal(message, Text.PasswordCommon);
  }
});

test('accepts a long uncommon password', async () => {
  await assert.doesNotReject(ClaudeMemories.checkNewPassword(Secret.Password, Secret.Password));
});

test('the most-used list holds 1197 lowercase lines of 12 or more characters', async () => {
  const lines = (await readFile(PasswordList, Encoding.Utf8)).split(MemorySettings.CommonPasswordsSeparator).filter((line) => line.length > 0);
  assert.equal(lines.length, ListedPasswords);
  assert.equal(new Set(lines).size, ListedPasswords);
  for (const line of lines) {
    assert.equal([...line].length >= MinPassword, true);
    assert.equal(line, line.toLowerCase());
  }
});

test('names status and code on an R2 refusal', async () => {
  const root = await workspace();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  const upload = await messageOf(memoriesFor(refusing, alpha).send(Secret.Password));
  const listing = await messageOf(memoriesFor(refusing, beta).get(Secret.Password, beta.localRoot));
  assert.equal(upload, Text.R2Failure(Text.ActionUpload(Slot.Alpha), Fixture.Forbidden, Fixture.R2Code));
  assert.equal(listing, Text.R2Failure(Text.ActionList, Fixture.Forbidden, Fixture.R2Code));
  for (const message of [upload, listing]) {
    assert.equal(message.includes(String(Fixture.Forbidden)), true);
    assert.equal(message.includes(Fixture.R2Code), true);
    assertClean(message);
  }
});

test('no secret in the bucket, the landing folder or any error', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  await exchange(bucket, alpha, beta);
  const plainMarker = contentOf(Machine.Alpha, Fixture.Files[0].source);
  for (const object of bucket.objects.values()) {
    assertClean(object.body);
    assert.equal(object.body.includes(plainMarker), false);
  }
  for (const bytes of (await readTree(landingOf(beta))).values()) {
    assertClean(bytes);
  }
  const refused = await messageOf(memoriesFor(bucket.transport, beta).get(Secret.Wrong, beta.localRoot));
  const refusedByR2 = await messageOf(memoriesFor(refusing, beta).get(Secret.Password, beta.localRoot));
  assertClean(refused);
  assertClean(refusedByR2);
});

test('refuses without a terminal', () => {
  const script = fileURLToPath(new URL(Fixture.ScriptUrl, import.meta.url));
  const run = spawnSync(process.execPath, [script, Command.Send], {
    encoding: Encoding.Utf8,
    timeout: Fixture.SpawnTimeoutMs,
  });
  assert.equal(run.status, Fixture.ExitFailure);
  assert.equal(run.stderr.includes(Quoted.NotTerminal), true);
  for (const label of Quoted.Labels) {
    assert.equal(`${run.stdout}${run.stderr}`.includes(label), false);
  }
});

test('refuses an unknown command before anything else', () => {
  const script = fileURLToPath(new URL(Fixture.ScriptUrl, import.meta.url));
  const run = spawnSync(process.execPath, [script, Command.Unknown], {
    encoding: Encoding.Utf8,
    timeout: Fixture.SpawnTimeoutMs,
  });
  assert.equal(run.status, Fixture.ExitFailure);
  assert.equal(run.stderr.includes(Text.Usage), true);
});

test('lock and unlock round trip with a fresh salt each time', async () => {
  const plain = Buffer.from(Fixture.Honest, Encoding.Utf8);
  const first = await MemoryLock.lock(plain, Secret.Password);
  const second = await MemoryLock.lock(plain, Secret.Password);
  assert.equal(first.equals(second), false);
  assert.deepEqual(await MemoryLock.unlock(first, Secret.Password, Slot.Alpha), plain);
});

test('unlock of a file shorter than the header gives the refusal text', async () => {
  const message = await messageOf(MemoryLock.unlock(Buffer.alloc(Fixture.ShortFile), Secret.Password, Slot.Alpha));
  assert.equal(message, Quoted.CouldNotOpen(Slot.Alpha));
});

test('omitting extraFolders defaults to an empty frozen null-prototype object', async () => {
  const root = await workspace();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  assert.equal(Object.isFrozen(alpha.config.extraFolders), true);
  assert.equal(Object.getPrototypeOf(alpha.config.extraFolders), null);
  assert.deepEqual(Object.entries(alpha.config.extraFolders), []);
});

test('MemoryPack.collect works when extraFolders is omitted', async () => {
  const root = await workspace();
  const alpha = await createPc(root, Machine.Alpha, NoOverrides);
  const { memory, sharedMemory, settings, ledgerRoot, ledgers } = alpha.config;
  const collected = await MemoryPack.collect({ memory, sharedMemory, settings, ledgerRoot, ledgers });
  assert.equal(collected.entries.length, Fixture.Files.length);
  assert.equal(collected.skippedLinks, Fixture.NoSkippedLinks);
});

test('round trip includes extraFolders, prefixes AGENTS.md and GEMINI.md, skips symlinks and preserves modes', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const extraRoot = join(root, Machine.Alpha, Dir.Extra, ExtraAlias.Ag);
  const alpha = await createPc(root, Machine.Alpha, {
    [Field.ExtraFolders]: { [ExtraAlias.Ag]: extraRoot },
  });
  const beta = await createPc(root, Machine.Beta, NoOverrides);
  await mkdir(join(extraRoot, Dir.Sub), { recursive: true });
  const extraEntries = [
    { source: join(Dir.Sub, Name.Skill), pack: join(PackFolder.Extra, ExtraAlias.Ag, Dir.Sub, Name.Skill) },
    { source: Name.Agents, pack: join(PackFolder.Extra, ExtraAlias.Ag, Name.RemoteAgents) },
    { source: Name.Gemini, pack: join(PackFolder.Extra, ExtraAlias.Ag, Name.RemoteGemini) },
  ];
  for (const entry of extraEntries) {
    const bytes = contentOf(Machine.Alpha, entry.source);
    await writeFile(join(extraRoot, entry.source), bytes);
    alpha.expected.set(entry.pack, bytes);
  }
  await symlink(join(alpha.home, Dir.Shared, Name.SharedNote), join(extraRoot, Name.Link));
  const { sent, got } = await exchange(bucket, alpha, beta);
  assert.equal(sent.skippedLinks, Fixture.OneSkippedLink);
  assert.equal(sent.fileCount, Fixture.Files.length + Fixture.ExtraFileCount);
  assert.equal(got.fileCount, Fixture.Files.length + Fixture.ExtraFileCount);
  const landed = await readTree(landingOf(beta));
  landed.delete(Name.Manifest);
  assert.deepEqual(landed, alpha.expected);
  assert.equal(landed.has(join(PackFolder.Extra, ExtraAlias.Ag, Name.Agents)), false);
  assert.equal(landed.has(join(PackFolder.Extra, ExtraAlias.Ag, Name.Gemini)), false);
  assert.equal(landed.has(join(PackFolder.Extra, ExtraAlias.Ag, Name.Link)), false);
  for (const entry of await modesUnder(landingOf(beta))) {
    assert.equal(entry.mode, entry.directory ? Fixture.FolderMode : Fixture.FileMode);
  }
});

test('refuses before upload when an extraFolders root is missing', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const missing = join(root, Machine.Alpha, Dir.AbsentExtra);
  const alpha = await createPc(root, Machine.Alpha, {
    [Field.ExtraFolders]: { [ExtraAlias.Ag]: missing },
  });
  const message = await messageOf(memoriesFor(bucket.transport, alpha).send(Secret.Password));
  assert.equal(message, Text.SourceMissing(missing));
  assert.deepEqual(bucket.requests, []);
});

test('refuses before upload when an extraFolders root is a symbolic link', async () => {
  const root = await workspace();
  const bucket = new PlainBucket();
  const link = join(root, Machine.Alpha, Dir.ExtraLink);
  const alpha = await createPc(root, Machine.Alpha, {
    [Field.ExtraFolders]: { [ExtraAlias.Ag]: link },
  });
  await symlink(join(alpha.home, Dir.Memory), link);
  const message = await messageOf(memoriesFor(bucket.transport, alpha).send(Secret.Password));
  assert.equal(message, Text.SourceLink(link));
  assert.deepEqual(bucket.requests, []);
});
