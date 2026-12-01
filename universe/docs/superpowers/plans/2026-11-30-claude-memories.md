# Claude memories between PCs Implementation Plan

> **For agentic workers:** executed by the workspace execution loop (`/var/www/demo_stuff/CLAUDE.md`, "How work is
> run"): one implementer subagent, one adversarial reviewer, hand-off, the operator commits. The builder runs no
> tests; the reviewer runs them once. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `node scripts/claude-memories.mjs send` and `get`, run by the operator in their own terminal, move one PC's
Claude memory, settings and ledgers to the other PC through the R2 bucket `claude-memories`, locked with the
operator's password.

**Architecture:** A thin CLI (`scripts/claude-memories.mjs`) checks for a terminal, reads the per-PC settings file,
asks for the three secrets with echo off and builds the R2 transport. A core class (`ClaudeMemories`) collects,
packs, locks and uploads on send; lists, downloads, unlocks, checks and lands on get. Each step lives in its own
module under `src/memories/`.

**Tech Stack:** Node 22 built-ins (`node:crypto`, `node:zlib`, `node:fs/promises`, `node:path`), `createTransport`
from `src/r2.mjs`, `CloudStore.listObjects` from `src/sync/CloudStore.mjs`, `node:test`.

**Spec:** `universe/docs/superpowers/specs/2026-11-30-claude-memories-design.md` (approved by the operator
2026-11-30). The implementer reads it in full; every quoted text and number in it is binding.

## Global Constraints

- No new package; Node 22 built-ins only.
- No secret in a file, an argument, an environment variable, a log line or an error message.
- R2 requests only through `createTransport(config)` (`src/r2.mjs:45`); listing through
  `new CloudStore(transport).listObjects('')` (`src/sync/CloudStore.mjs:149`), which returns
  `Array<{key: string, lastModified: number}>`.
- `tests/support/MemoryBucket.mjs` and every existing file except `README.md` stay unchanged.
- Code laws (workspace `CLAUDE.md`): one declaration per file, frozen-object enums and settings as in
  `src/sync/SyncSettings.mjs` and `src/sync/SaveReason.mjs`, tag-only docblocks (`@param`, `@returns`, `@throws`) on
  every function and method including test helpers, braces always, no single-letter or `_` names, no magic strings
  or numbers (every text, file name, folder name and number lives in `MemorySettings` or, in tests, a suite constant;
  committed precedent: `ENTRY_HTTP.Status.Created`, `LorebookSuite.Event.Toggle` in `universe/worlds/tests/`), no
  swallowed errors, no defaults on guaranteed values, no private helper with one caller.
- Line endings: either; git stores LF (`core.autocrlf=true`, index LF for every `universe/` file).
- The script runs from source; `scripts/build.mjs` is not touched.

## Review Focus

1. A binary ledger file (a PNG screenshot): arrives byte for byte. Pinned in the round-trip test.
2. File names with spaces and non-ASCII letters (`ledgers/x/notes été.md`): arrive under the same name. Pinned in
   the round-trip test.
3. An empty source folder (`memory` exists, holds nothing): the send succeeds and the pack lists none from it.
4. A fresh PC with no `universe/local/remote-machine/` yet: get creates it with mode 0700, files 0600.
5. A wrong bucket key (R2 answers 403 with `<Code>SignatureDoesNotMatch</Code>`): the error names the status and the
   code, and holds no secret.

---

### Task 1: The send and get commands

**Files:**
- Create: `src/memories/MemorySettings.mjs`, `src/memories/MemoryConfig.mjs`, `src/memories/MemoryLock.mjs`,
  `src/memories/MemoryPack.mjs`, `src/memories/MemoryLanding.mjs`, `src/memories/ClaudeMemories.mjs`,
  `src/memories/HiddenPrompt.mjs`, `scripts/claude-memories.mjs`
- Create: `tests/support/PlainBucket.mjs`, `tests/claude-memories.test.mjs`
- Modify: `README.md` (new section "Claude memories between PCs", after "Cloud handoff")

**Interfaces:**
- Produces (nothing later depends on them; listed so the reviewer can check names):
  - `MemorySettings` (frozen): every number and text of the spec. Numbers: magic `CLAUDEMEM`, format 1, salt 16,
    IV 12, tag 16, key 32, scrypt `{ N: 131072, r: 8, p: 1, maxmem: 268435456 }`, folder mode `0o700`, file mode
    `0o600`, machine pattern `^[a-z0-9][a-z0-9-]*$` (no size caps; password rules per spec "Send" step 2: operator 2026-12-01). Names:
    slot suffix `.locked`, settings file `claude-memories.json`, landing folder `remote-machine`, suffixes
    `.incoming` and `.previous`, `MANIFEST.json`, the four pack folders, the two instruction file names and the
    `REMOTE-` prefix. Texts: every message quoted in the spec, parameterised ones as functions.
  - `MemoryConfig.read(path: string): Promise<Readonly<{machine: string, account: string, bucket: string, memory:
    string, sharedMemory: string, settings: string[], ledgerRoot: string, ledgers: string[]}>>`; throws an `Error`
    naming the file and the field.
  - `MemoryLock.lock(plain: Buffer, password: string): Promise<Buffer>` and `MemoryLock.unlock(locked: Buffer,
    password: string, slotKey: string): Promise<Buffer>`; unlock throws the spec's "Could not open ..." text for a
    wrong password, any changed byte, a short file, a wrong magic or a wrong format byte.
  - `MemoryPack.collect(config): Promise<{entries: Array<{path: string, bytes: Buffer}>, skippedLinks: number}>`,
    `MemoryPack.pack(machine: string, entries, sentAt: Date): Buffer` (gzip of the pack, manifest included; refuses
    above the maximum before compressing) and `MemoryPack.unpack(plain: Buffer, slotMachine: string): {manifest:
    {version: number, machine: string, sentAt: string, files: Array<{path: string, size: number, sha256: string}>},
    entries: Array<{path: string, bytes: Buffer}>}` with every check of spec "Get" step 4.
  - `MemoryLanding.land(localRoot: string, manifest, entries): Promise<void>`: spec "Get" step 5 (leftover cleanup,
    incoming folder, swap, modes).
  - `class ClaudeMemories`, `constructor({ transport: Function, config, now: () => Date })`,
    `send(password: string): Promise<{slotKey: string, fileCount: number, plainBytes: number, lockedBytes: number,
    skippedLinks: number}>`, `get(password: string, localRoot: string): Promise<{machine: string, sentAt: Date,
    fileCount: number}>`, and `static checkNewPassword(password: string, again: string): void` (throws the
    mismatch text, then the short-password text; the CLI calls it right after the send prompts). Upload: `transport('PUT', slotKey, { body, timeoutMs })`, no condition, timeout
    `SyncSettings.ObjectTimeoutMs + ceil(bytes / SyncSettings.ObjectBytesPerSecond) * 1000`. Download: `GET` with
    `timeoutMs: SyncSettings.ObjectTimeoutMs` and a `bodyTimeoutMs` function on the same formula. A non-2xx answer
    throws "<action> failed (HTTP <status>, <Code>)." with R2's `<Code>` when the body has one.
  - `HiddenPrompt.ask(label: string): Promise<string>`: echo off, Ctrl+C exits the process without doing anything.
  - `PlainBucket extends MemoryBucket`: `request` accepts a PUT with no condition (stores it, answers 200) and passes
    everything else to `super.request`.

- [ ] **Step 1: Settings, config, lock.** Write `MemorySettings.mjs`, `MemoryConfig.mjs`, `MemoryLock.mjs` per the
  interfaces and the spec's "The locked file" (the 38 header bytes are the GCM additional data; `crypto.scrypt` with
  the settings' options; random salt and IV per lock).
- [ ] **Step 2: Pack.** Write `MemoryPack.mjs`. `collect` maps sources to pack paths per spec "Send" step 3:
  `lstat` each configured path first (missing or a symbolic link: refuse naming it); walk folders with
  `readdir({ withFileTypes: true })`, regular files only, links counted; rename `CLAUDE.md` and `CLAUDE.local.md` to
  their `REMOTE-` names and refuse a clash; pack paths use `/`. The pack inside the gzip is the builder's choice
  (JSON with base64 bodies is fine) as long as `unpack` can check it.
- [ ] **Step 3: Landing.** Write `MemoryLanding.mjs`: remove leftover `remote-machine.incoming/` and
  `remote-machine.previous/`; write every entry and `MANIFEST.json` under the incoming folder with the modes; rename
  the current folder to `.previous` when it exists, rename incoming into place, remove `.previous`.
- [ ] **Step 4: Core.** Write `ClaudeMemories.mjs`. Send: collect, pack with `now()`, lock, PUT. Get: list,
  filter keys ending in `.locked` and not equal to the own slot, the three cases of spec "Get" step 2, GET, unlock,
  unpack with the slot's machine name, land.
- [ ] **Step 5: CLI.** Write `HiddenPrompt.mjs` and `scripts/claude-memories.mjs`. Order: the command must be `send`
  or `get` (else a one-line usage text, exit 1); `process.stdin.isTTY && process.stdout.isTTY` or "Run this in your
  own terminal." and exit 1; `MemoryConfig.read` on `local/claude-memories.json` resolved from the script's own
  location; prompts "R2 access key id", "R2 secret access key", "Password" (and "Password again" on send, then
  `ClaudeMemories.checkNewPassword`, before any file is read); `createTransport({ account, accessKey, secret, bucket })`;
  run; print the spec's summary line (sizes in MB = bytes / 1048576, one decimal; `sentAt` in local time); any error:
  print its message only, exit 1.
- [ ] **Step 6: README.** Section "Claude memories between PCs": the one-time setup (bucket, token with Object Read &
  Write on `claude-memories` only, the example settings file from the spec), the two commands run from `universe/`
  in the operator's own terminal, and "`local/remote-machine/` is the other PC's record for reading; nothing copies
  it into this PC's own memory, settings or ledgers."
- [ ] **Step 7: Tests that try to break it.** `tests/support/PlainBucket.mjs` and `tests/claude-memories.test.mjs`,
  temporary folders under `os.tmpdir()` removed in `after`, every text and number a suite constant. Cases (each
  test's name says the case; assertions as stated):
  - `round trip between two machines`: PC `alpha` sends memory, shared memory, two settings files, a ledger holding
    a PNG (random bytes), a name with a space and `é`, and an empty folder; PC `beta` gets: every file byte-equal at
    its pack path, `MANIFEST.json` present with `machine: 'alpha'`, `CLAUDE.md` arrived as `REMOTE-CLAUDE.md`, the
    summary counts match, folder mode 0700 and file mode 0600 (`stat().mode & 0o777`), landing created where none
    existed.
  - `refuses a wrong password` / `refuses a flipped byte` (one test each for a byte in the header, the body and the
    tag): get rejects with the "Could not open beta.locked..." text; landing folder absent or byte-equal to before.
  - `refuses a slot renamed to another machine`: copy `alpha.locked` to `gamma.locked`, delete the first: rejected.
  - `refuses a hand-built pack with <case>`: `../x`, `/abs`, `other/x`, an extra file, a missing file, a wrong
    sha256, a `CLAUDE.md` path: each built through `MemoryPack` internals or by hand, locked with `MemoryLock.lock`,
    seeded into the bucket; get rejects; landing unchanged.
  - `refuses before upload`: a missing source path, a source that is a symbolic link, a ledger name `a/b`, `CLAUDE.md`
    beside `REMOTE-CLAUDE.md`, a machine name `Alpha`: no PUT in `bucket.requests`.
  - `send touches only its own slot`: with `beta.locked` seeded, `alpha` sends twice: `beta.locked` byte-equal, only
    PUTs to `alpha.locked`.
  - `get with nothing to get` (own slot only, plus an unrelated object `notes.txt`): the spec's text, nothing written.
  - `get with two other slots`: rejected, both names in the message.
  - `a failed get keeps the previous landing`: land once, then a wrong password: every file byte-equal.
  - `cleans leftovers`: pre-create `remote-machine.incoming/` and `remote-machine.previous/`: both gone after a get.
  - `checks a new password`: different texts give the mismatch text; an 11-character password gives the short text;
    a 12-character pair passes.
  - `names status and code on an R2 refusal`: a test transport that answers every request with status 403 and body
    `<Error><Code>SignatureDoesNotMatch</Code></Error>`: send and get each reject with a message holding `403` and
    `SignatureDoesNotMatch`, and no secret.
  - `no secret in output`: the CLI run below and every caught error: none contains the test's password, key id or
    secret.
  - `refuses without a terminal`: `spawn(process.execPath, ['scripts/claude-memories.mjs', 'send'])` with piped
    stdio: stdout or stderr holds "Run this in your own terminal.", exit code 1, no prompt text printed.
- [ ] **Step 8: Reviewer's single run** (not the builder):
  `cd /var/www/demo_stuff/universe && NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL
  120 node --test tests/claude-memories.test.mjs` - expected: every test passes. Then the same for
  `tests/cloud-store.test.mjs` and `tests/r2.test.mjs` (unchanged files; proves nothing shared was touched).
- [ ] **Step 9: Hand-off.** "Commit-ready." or "NOT commit-ready: ...". The operator commits, pushes, pulls on the
  other PC, writes `local/claude-memories.json` on both, then runs send there and get here.
