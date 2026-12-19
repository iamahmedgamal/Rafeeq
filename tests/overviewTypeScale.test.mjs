import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('no 11px text is left on the home screen', () => {
  assert.doesNotMatch(src, /text-\[1[01]px\]/)
})

// 18 Dec 2026: the footnote this asserted was folded into the sample line by the filler cleanup (cd385cb9). The rule
// stays: the line that carries counts sits on the type scale (text-xs), not at 11px and not at body size.
test('the footnote that carries the counts is on the type scale', () => {
  assert.match(src, /mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400/, 'the counts footnote is text-xs')
  assert.doesNotMatch(src, /mt-4 flex items-center gap-1\.5 text-\[1[01]px\]/, 'and it never dropped to 11px')
})
