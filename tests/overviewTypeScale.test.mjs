import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('no 11px text is left on the home screen', () => {
  assert.doesNotMatch(src, /text-\[1[01]px\]/)
})

test('the footnote that carries the counts is on the type scale', () => {
  assert.match(src, /mt-4 flex items-center gap-1\.5 text-xs text-slate-400/)
})
