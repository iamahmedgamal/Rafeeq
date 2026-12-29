// The gate before a push is a gate, not a sentence.
//
// 29 Dec 2026 (main): a commit went out with a red test because the rule ("run the suite before you push") lived in an
// agent's head and not in the path to the branch. A written rule is not enforced by being written; a hook is. What this
// test holds: the hook exists, it is executable, it runs the whole suite rather than the files someone remembers
// touching, it runs the four release gates, and it exits non-zero on a failure instead of swallowing it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const hookPath = new URL('../.githooks/pre-push', import.meta.url)
const hook = readFileSync(hookPath, 'utf8')

test('the pre-push hook runs the whole suite and the four gates', () => {
  assert.ok(/npm test/.test(hook), 'it runs the suite')
  assert.ok(!/node --test tests\/\*changed/.test(hook), 'not a changed-files shortcut')
  for (const gate of ['check:audit', 'check:generated', 'licences:check', 'release:check']) {
    assert.ok(hook.includes(gate), `it runs ${gate}`)
  }
})

test('the hook stops the push when the suite is red, and does not swallow the failure', () => {
  assert.match(hook, /if ! npm test[^\n]*\n/, 'the suite result is tested, not ignored')
  assert.match(hook, /exit 1/, 'and a failure exits non-zero, which is what aborts a push')
  assert.match(hook, /^set -eu$/m, 'it stops at the first failure instead of running on')
})

test('the hook is executable, so git will actually run it', () => {
  const mode = statSync(hookPath).mode
  assert.ok(mode & 0o111, 'the file carries an execute bit')
})

test('the repository points git at the hook directory', () => {
  // A worktree's `.git` is a file, not a directory, so the check asks git itself rather than reading a path that is only
  // right in a plain clone. `git config --get core.hooksPath` is the same answer git uses when it decides to run a hook.
  // `--local` reads the repository's own config file. A bare `--get` would answer the caller's `-c` override instead
  // (this sandbox runs git with `-c core.hooksPath=/dev/null`), which says nothing about what a clone would do.
  const local = execFileSync('git', ['config', '--local', '--get', 'core.hooksPath'], { encoding: 'utf8' }).trim()
  assert.equal(local, '.githooks', 'core.hooksPath points at the committed hook directory')
})
