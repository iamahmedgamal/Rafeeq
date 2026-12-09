// 9 Dec, measured at 320: the account name printed 130dp into a 122dp box and lost its tail. A name that does not
// fit wraps; it is never cut, because a person's own name is not a place to save a line.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('the account name wraps instead of being truncated', () => {
  assert.match(app, /<p className=\{'break-words text-lg font-extrabold '/)
  assert.doesNotMatch(app, /<p className=\{'truncate text-lg font-extrabold '/)
})
