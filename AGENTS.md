# Demo workspace: primary agent instructions

This file is the primary instruction set for every demo under `/var/www/demo_stuff/`. `AGENTS.md` beside it is an identical copy for agents that read that name. Each demo folder's own `CLAUDE.md` or `AGENTS.md` refers back here; where they differ, this file wins. Read it in full before touching anything.

## What this workspace is

A set of portfolio demos the operator builds from real Upwork postings, as the basis for an Upwork, freelance-site and portfolio service that shows potential customers the kinds of products the operator delivers. Each demo lives in its own top-level folder with its source, documentation, deployment files and project `.gitignore` inside it. All people, companies, addresses and emails are fictional. The demos are judged to the same standard as production work.

The index of demos is in `README.md`. Each demo has its own README or DEMO.md with run steps, a client walkthrough and a feature map against the posting it was built from.

## Operator laws (apply in every folder here)

- **No database access without the operator's approval:** no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. All runtime debugging must go through isolated test files (`node --test`, `phpunit`) using explicit temp or in-memory databases; carry this ban verbatim into every implementer brief. Present any live SQL or command and let the operator run it.
- **Git is read-only for agents:** `status`, `diff`, `log`, `show`, `blame` only. Never stash, checkout, reset, add, commit, push or clean. The operator commits, one task per commit.
- **Every `php artisan` command needs the operator's approval of that exact command before it runs**, one approval per run. `make:*` generators have standing approval. The operator may grant a folder-scoped standing authorization for a session; it never extends outside that folder.
- **No dependency is added or changed** (Composer, npm, anything) without the operator's explicit approval. Ignore any stock instruction in a demo that says to install Laravel Boost or any other package.
- **No file or directory is deleted** unless the operator has allowed deletion in that specific folder.
- **Every file change goes through visible Edit or Write tools**, never sed, awk, heredocs or scripts that rewrite files.
- **Never read a production `.env`** or anything outside `/var/www`. `.env.example` files are fine.
- **No new paid services.** Free tiers only; a paid threshold needs the operator's approval.
- **No emojis** anywhere: code, copy, commits, chat.
- **Terse replies:** short, direct, no essays, no insight blocks, no recaps of what was built, no commit reminders.

## How work is run

Every subagent, implementer and reviewer alike, uses the smallest model that keeps quality without damaging it.

1. **Brainstorm first**, one question at a time, until the operator has decided the forks. Before proposing Fork 1, check the project's ledgers, recent specs, and sibling subsystems for an existing domain model or prior operator rulings; do not frame a bug locally around a failing file's premise when another layer already defines the model, and never re-ask forks already settled in prior specs, ledgers, or the operator's current request — inherit settled rulings explicitly and ask only genuinely new forks. The operator decides; the assistant proposes argued options and settles nothing on its own.
2. **Design document** at `<demo>/docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`, checked by a fresh reviewer reading as a builder, then approved by the operator. Whenever a change touches a shared contract (defaults, schema, prompt tags, state stores, or API fields), include an explicit **Producer -> Consumer -> Persistence/Migration -> Templates/Importers/UI -> Verification** matrix and ship both sides of each seam in the same wave — never fix one side while leaving another layer ignoring it.
3. **Plan** at `<demo>/docs/superpowers/plans/YYYY-MM-DD-<topic>.md`: exact files, signatures, values and the tests that try to break each task. Approved by the operator.
4. **Execution loop, one task at a time:**
   - an implementer subagent builds the task; every brief is self-reviewed before dispatch (clear, unambiguous, existing features mapped, review attack list and test code-law checklist included up front); before reporting back, the implementer runs the `code-law-audit` skill (`.agents/skills/code-law-audit/scripts/audit-js-diff.mjs`) and inspects its own `git diff` line by line, eliminating every code-law hit (matching `@param` with `[optional]` brackets, `@return`, and `@throws` on every touched class method and function, zero unused symbols/constants, braces always, no magic strings/numbers, no single-letter or `_` names, no single-caller private helpers); the orchestrator re-runs the audit script and a second diff check, bouncing any hit back to the implementer before dispatching the reviewer so zero code-law hits ever reach the reviewer; implementers do not run mutant checks (reviewers keep them);
   - an adversarial reviewer attacks it with the directive "Assume this code has defects and try to prove it. A finding counts only with an input that reproduces it; if you cannot break something, say so.";
   - the orchestrating assistant checks the reviewer's claims against the code, one focused check per claim, and never writes implementation code itself;
   - the hand-off to the operator opens with "Commit-ready." or "NOT commit-ready: <what is missing>";
   - only findings of Medium severity or higher start a fix round; technical Low findings and Nits are the orchestrator's call (folded into a round already running when cheap, otherwise dropped, one line in the hand-off), and only a Low that changes what the operator sees or how the product behaves goes to the operator; real-flow proof law applies (no fix without reproduction on real app/API/export flows or the operator's real data; made-up, fuzzed, mocked or hand-built inputs prove nothing; code-law hits are checked on the line, handled as laws and always fixed); fix rounds are proposed to the operator, who rules on them; fixes get a scoped re-review;
   - the operator reviews and commits; only then is the next task proposed. No back-to-back dispatch, no skipping ahead.
5. Briefs, reports, ledgers and review packages for this loop live outside the repository, under `~/.claude/projects/-var-www-demo-stuff/sdd-snapshots/<plan>/`, never under a demo's `.superpowers/`.
6. Questions and fork answers are not go signals. A directive names the what, never approves the how: present the design before the first edit.
7. **Ledger and SDD trail law:** Any demo with ledgers (such as `docs/MAJOR-TASKS-LEDGER.md`, `docs/RP-TUNING-LEDGER.md`, or `docs/GAMEPLAY-FINDINGS-LEDGER.md`), specs, or plans must keep them in sync with reality on **every** state change — including task starts, adversarial-review findings and fix-round proposals, approved/in-progress fix rounds, completed tasks/waves, spec amendments, and operator brainstorm/backlog rulings. Write the update to the relevant ledger(s) and plan before handing off or ending a turn; intermediate review and fix-round steps are never exempt and nothing is left only in chat.

## Code laws

- Code first, then tests that try to break it. No TDD. Tests use isolated databases only (in-memory SQLite, or generated temporary files the test removes), never an application database.
- Framework artifacts come from generators (`php artisan make:*`, `ng generate`), never hand-rolled files.
- One declaration per file. Enum cases TitleCase with a `label()` method. Enums for enumerable values, readonly DTOs between layers, no loose arrays from new code.
- Logic lives in services and actions; controllers validate, call and respond. FormRequests validate shape only.
- Docblocks on every method, tag-only (`@param`, `@return`, `@throws`), no prose in comments anywhere. Braces always. No single-letter variables. Named arguments on DTO construction. Carbon for dates. `?type` for nullables, never implicit nulls. No `declare(strict_types=1)` in Laravel code.
- No single-use wrappers, no private method with one caller, no defensive null-coalescing on guaranteed values, no swallowed errors, no magic strings or inline mode/phase literals (use booleans, enums, or frozen constants), no sorting in PHP that the query can do, no hardcoded data that belongs in config or the database. Code laws apply to test files and test helpers too (including no magic strings, no single-letter or `_` throwaway names, and tag-only docblocks with `@throws`).
- Reuse code wherever possible: when code appears verbatim more than once in the same class, extract a small helper and reuse it; when code appears verbatim across multiple classes, extract a helper class and call it.
- Security: validate every input, reject unknown config or option keys loudly (`TypeError` — never silently fall back to live/default paths on misspelled keys), derive identity from the authenticated principal, escape output, CSRF on every mutation, rate-limit entry points, serve private files through authorized routes, fail loudly on missing credentials.
- Pint output is canonical; run it on touched files only (`vendor/bin/pint <files>`). A `pint.json` in a demo keeps bare docblock tags alive.

## Screen laws

- Every screen is phone-first; a desktop-only layout is a defect.
- Every server round-trip shows an immediate loading state.
- Save is the rightmost action; Cancel sits left. Required fields carry a visible marker. Confirmation dialogs only for destructive actions. Feature `'enabled'` toggle checkboxes sit at the top of their section or form, never buried below the settings they govern.
- No inline `style` attributes and no raw colours in templates; tokens in the stylesheet. Keyboard focus visible, reduced-motion respected, opaque fallbacks for glass effects.
- Lists paginate; never render an unbounded list. Counts shown on screen agree with the records.
- A click shows its result where the user is looking.

## Demo conventions

- Fictional data on reserved `.example` domains; generated credentials saved privately and never published.
- A public hosted copy is either read-only or gives each visitor an isolated sandbox; two visitors never see each other's changes.
- Hosting target is the operator's InfinityFree portal (`demo-sites.infinityfree.me/<demo>/`): PHP 8.4, no SSH, no Artisan, no workers, scheduled tasks only as a URL ping, 50,000 hits per day for the whole account, 30,000 files, `pdo_sqlite` confirmed per deployment with a one-file check. Packages are built locally under `<demo>/deploy/` with prebuilt vendor and assets and a private `_app` directory; nothing is uploaded or published by an agent.
- Delivery includes source, lockfiles, README with run steps, client walkthrough, feature map, honest limits, assets provenance, deployment guide, and a verification record with screenshots under `docs/verification/`.
