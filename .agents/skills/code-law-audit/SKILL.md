---
name: code-law-audit
description: >-
  Deterministic pre-review code-law gate for JS/MJS files in /var/www/demo_stuff.
  Use before an implementer reports back and during the orchestrator's second diff
  check so zero code-law violations ever reach an adversarial reviewer.
---

# Code-Law Audit Gate

Run the deterministic audit script on every created or modified `.mjs`/`.js` file
(including `tests/`, `scripts/`, and `public/`) before finishing an implementer turn
and before dispatching an adversarial reviewer.

## Steps

1. Run the script against all touched and newly created files:
   ```bash
   node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs <file1> [file2 ...]
   ```
   Or auto-scan all modified and untracked `.mjs`/`.js` files under git (checks full
   files for new files and changed lines + enclosing functions/methods for modified files):
   ```bash
   node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed
   ```
   Add `--full` with `--git-changed` to audit entire modified files instead of changed hunks only.
2. Inspect and fix every reported hit:
   - Unused keys in local `Object.freeze({ ... })` fixture/suite objects or private static fields (`static #Name`)
   - Single-caller private methods (`#helper` referenced only once outside its declaration)
   - Class methods and functions containing `throw` or throwing sync calls (`fs.*Sync`, `JSON.parse`) without `@throws` in their JSDoc
   - Functions/methods with default parameters (`name = ...`) missing `[name]` optional brackets in `@param`
   - Prose comments (`//` or non-tag `/* ... */` lines)
   - Single-letter or `_` variable declarations
   - Unbraced `if`/`else`/`for`/`while` statements
3. Also manually scan added diff lines for inline magic strings/numbers outside frozen `Settings`/fixture/enum declarations and `describe`/`it` titles.
4. **Hard gate:** Do NOT dispatch the adversarial reviewer until the script exits `0` and all hits are eliminated by the implementer.
