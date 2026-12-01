# Claude memories between PCs

Date: 2026-11-30
Scope: `universe/` (a script, its tests, a small test fake and a README section; nothing in SillyTavern, the
launcher or Worlds changes)
Status: draft for operator approval.

## Why

The operator works on two Linux PCs. Each PC's Claude keeps its memory, its settings and the execution-loop ledgers
(briefs, reports, `progress.md`) outside git, under `~/.claude/`. An agent on one PC cannot see what the other PC's
agent recorded: on 2026-11-30 this PC's `sdd-snapshots/character-brain/progress.md` stopped at Task 9a, while the
commits for 9b and 9c (`4ab8de9`) and their rulings were made from the other PC.

The operator wants to move that material between the PCs on demand, through Cloudflare, with two secrets only they
know, so that nothing local is ever overwritten and nothing is readable by anyone else.

## Operator decisions (2026-11-30)

1. A Cloudflare-backed store holds one locked file per PC. "Send" uploads this PC's file; "get" downloads the other
   PC's file so this PC's agent can read it.
2. The file is locked with a password the operator supplies. The bucket can be reached only with a separate key the
   operator supplies. Neither secret ever passes through an agent.
3. The operator runs both commands in their own terminal. An agent drafts the command; the operator types the
   secrets and runs it.
4. Only "get" opens the locked file (no standard zip that 7-Zip opens; no new package).
5. The bucket is `claude-memories`, a new R2 bucket created by the operator for this alone.
6. A pull lands in a git-ignored folder, as a dedicated "remote machine" folder, separate from this PC's own files.
7. The file carries the Claude memories, the Claude settings and the relevant ledgers of the sending PC. The Worlds
   database and the Worlds or Universe app settings stay out.

## Goals

- `node scripts/claude-memories.mjs send` and `node scripts/claude-memories.mjs get`, run from `universe/`.
- After a get, an agent on this PC reads the other PC's memory, settings and ledgers in `universe/local/remote-machine/`.

## Non-goals

- Syncing, merging, or copying anything from `remote-machine/` into this PC's own memory, settings or ledgers.
  Agents read it as reference; nothing is applied.
- Keeping older sends. Each PC's slot holds its latest send only.
- The Worlds database, `universe/local/` data, or anything in the repository (git carries that).
- Running automatically, on a timer or from an agent.
- A third PC.

## Anti-goals (a failure even if it works)

- A secret written anywhere: a file, a command-line argument, an environment variable, shell history, a log line,
  an error message.
- A send that changes the other PC's slot, or a get that writes anywhere but the landing folder.
- A get that leaves a half-written landing folder, or replaces the previous one before the new one is complete.
- Anything in the bucket readable without the password, or the bucket reachable without the operator's key.
- A new package or a paid service.

## Constraints

- Node 22 built-ins only (`node:crypto`, `node:zlib`, `node:fs`, `node:readline`). The R2 requests go through
  `createTransport` in `src/r2.mjs`, which already takes credentials as plain values. Listing follows
  `src/sync/CloudStore.mjs` (`list: true`, `prefix`, continuation token, `<Key>` parsing). Tests use the fake bucket
  in `tests/support/MemoryBucket.mjs`.
- Both PCs run Linux (as the README already requires).
- R2 free tier. A send is a few MB.
- Workspace code laws as `src/sync/` applies them (settings constants, frozen enums, tag-only docblocks, no magic
  strings, no swallowed errors).

## Approaches

- **Chosen: a script over the R2 bucket, encrypted locally.** Reuses the R2 transport Universe already has; the bucket
  only ever holds ciphertext; the operator's two secrets are needed at each end.
- A Cloudflare Worker in front of the bucket that checks a key: a second thing to deploy and keep, and it protects
  nothing the R2 token does not already protect. Dropped.
- A standard password-protected zip: needs 7-Zip on both PCs or a new package. Ruled out by decision 4.
- Peer-to-peer (Syncthing, Tailscale, rsync over ssh): needs software installed on both PCs and both online at once,
  and is a sync, which is a non-goal. Dropped.

## Design

### The operator's one-time setup

1. Bucket `claude-memories` (done 2026-11-30).
2. An R2 API token with Object Read & Write on `claude-memories` only. Its access key id and secret are the
   operator's "bucket key". They are not stored on either PC.
3. On each PC, the settings file `universe/local/claude-memories.json` (git-ignored by `universe/.gitignore`'s
   `/local/`). It holds nothing secret:

```json
{
  "machine": "home-pc",
  "account": "<Cloudflare account id>",
  "bucket": "claude-memories",
  "memory": "/home/elit1/.claude/projects/-var-www-demo-stuff/memory",
  "sharedMemory": "/home/elit1/.claude/shared/memory",
  "settings": ["/home/elit1/.claude/settings.json", "/home/elit1/.claude/CLAUDE.md"],
  "ledgerRoot": "/home/elit1/.claude/projects/-var-www-demo-stuff/sdd-snapshots",
  "ledgers": ["character-brain", "reply-tuning", "playtest-polish", "worlds-poc", "sync-rewrite",
    "scribe-engine", "scribe-page", "2026-11-25-live-model-catalog"]
}
```

   `machine` must differ between the two PCs and match `^[a-z0-9][a-z0-9-]*$` (no length cap). A ledger name is a single folder
   name (no `/`, not `.` or `..`). Two `settings` files may not share a file name. A missing or malformed file, or a
   missing field, stops the command with a message naming the file and the field; no prompt is shown first.

### Both commands, before anything else

- If standard input or standard output is not a terminal, the command stops with "Run this in your own terminal."
  before it asks for anything. This stops an agent's shell tool, or a chat's `!` command, from running it.
- Secrets are read at a prompt with echo off, one per prompt: "R2 access key id", "R2 secret access key",
  "Password". They live in memory only, are never printed, and never appear in an error. An R2 failure prints the
  HTTP status and R2's `<Code>` only. Ctrl+C at a prompt exits without doing anything.

### Send

1. Read the settings file; refuse as above.
2. Prompts: access key id, secret, password, then "Password again". A mismatch stops before any file is read. Weak
   passwords are refused before any file is read (operator, 2026-12-01): fewer than 12 characters (code points;
   this covers an empty one), one character repeated, or a match, ignoring case, in `src/memories/common-passwords.txt`.
   That file holds the entries of 12 or more characters of SecLists
   `Passwords/Common-Credentials/100k-most-used-passwords-NCSC.txt` (the NCSC's 100,000 most-used passwords from Have
   I Been Pwned data; SecLists commit `1a7bb91`), lowercased and de-duplicated in source order: 1,197 lines, sha256
   `3ca4ac25fdaabb70343603fd238352a3ca7c3ea71677cd5041afbac033f1a55c` with LF endings as stored in git (a CRLF
   checkout hashes differently; the code reads either).
3. Collect regular files: everything under `memory` (as `memory/...`), under `sharedMemory` (as `shared-memory/...`),
   the `settings` files (as `settings/<file name>`), and everything under `ledgerRoot/<name>` for each listed ledger
   (as `ledgers/<name>/...`). A source path that does not exist, or is itself a symbolic link, stops the send,
   naming it. Symbolic links inside a source folder are not followed and not sent; their count is printed.
   A file named `CLAUDE.md` or `CLAUDE.local.md`, in any folder, is packed as `REMOTE-CLAUDE.md` or
   `REMOTE-CLAUDE.local.md` in the same folder: the landing folder is inside the agents' working tree, and Claude Code
   loads a `CLAUDE.md` from a folder whose files it reads, which would turn the other PC's instructions into live
   ones here. If a folder already holds a file with the new name, the send stops, naming it.
4. Build the pack: `MANIFEST.json` (`{ version: 1, machine, sentAt (ISO 8601 UTC), files: [{ path, size, sha256 }] }`)
   plus every file's bytes. No size cap on sending or unpacking (operator, 2026-12-01).
5. Compress (gzip), then lock it (format below).
6. Upload as `<machine>.locked` with a plain PUT (no condition), replacing only this PC's previous send. The
   request timeout grows with the size (not the fixed 15 seconds alone). No request is retried.
7. Print: "Sent N files (X MB, Y MB locked) as <machine>.locked." and the symbolic-link count when not zero.

### Get

1. Read the settings file; refuse as above. Prompts: access key id, secret, password.
2. List the bucket (with an empty prefix: without one the transport asks for a single key). Slots are the keys
   ending in `.locked`; this PC's own slot is ignored.
   - none: "Nothing to get: no other machine has sent yet." Nothing changes;
   - more than one: stop, naming them (a third PC is a non-goal);
   - one: download it.
3. Unlock. A wrong password or any changed byte: "Could not open <name>.locked: wrong password, or the file was
   changed." Nothing is written.
4. Decompress and check: `MANIFEST.json` is present, `version` is 1, `machine` equals the slot name, every file in the
   manifest is in the pack and nothing else is, each size and sha256 matches, and every path is relative, has no `.`,
   `..` or empty segment, starts with `memory/`, `shared-memory/`, `settings/` or `ledgers/`, and does not end in a
   segment named `CLAUDE.md` or `CLAUDE.local.md`. Any failure stops with what failed; nothing is written.
5. Write everything to `universe/local/remote-machine.incoming/` (removed first if a crashed get left one), then
   swap: rename `remote-machine/` to `remote-machine.previous/`, rename the incoming folder to `remote-machine/`,
   remove `remote-machine.previous/`. Leftover `.incoming` and `.previous` folders from a crash are removed when the
   next get reaches this step, not before: a get refused earlier (wrong password, bad pack) leaves them, so a
   `.previous` copy left by a crash between the two renames survives until a new copy is ready.
   The landing folder also holds `MANIFEST.json`. Folders are created readable by the operator's account only
   (0700), files likewise (0600). Replacing the previous `remote-machine/` is the only deletion this script makes,
   and approving this design approves it.
6. Print: "Got N files from <machine>, sent <sentAt in local time>, into local/remote-machine/."

### The locked file

`CLAUDEMEM` (9 ASCII bytes), a format byte `1`, a 16-byte random salt, a 12-byte random IV, the AES-256-GCM
ciphertext, the 16-byte GCM tag. The key is scrypt(password, salt, 32 bytes, N = 2^17, r = 8, p = 1, maxmem 256 MiB).
The 38 header bytes are the GCM additional data, so a changed header fails to open like a changed body. Format 1
fixes all of these numbers.

### How an agent uses it

The operator asks for a get, an agent writes out the command, the operator runs it. The agent then reads
`universe/local/remote-machine/` (`MANIFEST.json` first for who sent it and when). The material is the other PC's
record, not a ruling on this PC: an agent quotes it, checks it against git, and copies nothing into its own memory
or ledgers unless the operator says so.

## Tests

`tests/claude-memories.test.mjs`, `node:test`, temporary folders the test removes. The bucket is a small fake of its
own in `tests/support/` that serves PUT, GET and listing. The shared `tests/support/MemoryBucket.mjs` stays
unchanged: it refuses unconditional uploads on purpose, and `tests/cloud-store.test.mjs` relies on that refusal. The
core takes the settings, the secrets and the transport as values; the terminal check and the prompts are a thin
shell around it. The scrypt numbers are the real ones in the tests too. Cases that try to break it:

- send then get between two machine names gives the same bytes at the same paths, plus the manifest, except that
  every `CLAUDE.md` and `CLAUDE.local.md` arrives under its `REMOTE-` name;
- a source folder holding both `CLAUDE.md` and `REMOTE-CLAUDE.md`: refused; a hand-built pack holding a
  `CLAUDE.md`: refused, nothing written;
- a wrong password, one flipped byte in the header, the body and the tag: each refused, nothing written;
- a slot renamed to another machine's name (manifest mismatch): refused;
- a pack built by the test with `../`, an absolute path, a path outside the four folders, an extra file, a missing
  file, a wrong sha256: each refused, nothing written;
- a missing source path, a ledger name with `/`, two settings files with one name, a password mismatch: each
  refused before any upload;
- send never writes or deletes another slot; get never writes outside the landing folder;
- a get that fails after download leaves the previous `remote-machine/` exactly as it was;
- leftover `.incoming` and `.previous` folders are cleaned up by the next get;
- no secret appears in any output, error, or file the commands write;
- not a terminal: refused before any prompt.

## Limits (honest)

- The terminal check stops accidental runs from an agent or a chat; it is not a wall against a program that fakes a
  terminal. The protection is that only the operator knows the two secrets.
- If both PCs are set up with the same `machine` name, they share one slot and each send replaces the other's.
- A send is a snapshot of the moment; a ledger being written during a send can arrive half-updated.
- A forgotten password makes that send unreadable; the fix is a new send.

## README

A "Claude memories between PCs" section in `universe/README.md`: the one-time setup above, an example settings file,
the two commands, and the rule that `remote-machine/` is read-only reference.

## Calls I made (not operator rulings; strike any)

- The other PC's `CLAUDE.md` files arrive renamed `REMOTE-CLAUDE.md`, so they are read as reference and never loaded
  as instructions on this PC (from decision 7 and the non-goal "nothing is applied").
- Send replaces this PC's slot with a plain upload; the new tests use their own small fake bucket and the shared one
  is left as the sync tests need it.
- A configured source path that is a symbolic link is refused; landing files are readable by the operator's account
  only; no request is retried.
- A third PC is refused. (A 100 MB cap was here; it was invented and is removed, operator 2026-12-01. The password
  rules in "Send" step 2 are the operator's own, same day.)
- The script lives in `universe/` because the R2 code it reuses lives there; it serves the whole workspace's ledgers.

## Left to the builder

The file split inside `src/` and the class names (following `src/sync/`), the pack's internal layout inside the
ciphertext, the timeout formula, the wording of messages not quoted above, and how the prompt turns echo off.
