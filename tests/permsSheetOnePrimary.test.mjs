import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's sixth annex, item 63: the permissions sheet had four buttons at the same weight. The permission rows are a
// quiet choice now, and the sheet has one primary button: «يلا نبدأ».
const src = readFileSync(new URL('../src/components/FirstRunPermissions.jsx', import.meta.url), 'utf8')

test('the permission rows are secondary and 44px tall', () => {
  assert.match(src, /mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-100/)
  assert.ok(!src.includes('rounded-xl bg-brand px-4 text-xs font-bold text-white'), 'a permission row still carries the primary style')
})

test('one primary button is left in the sheet', () => {
  const primaries = src.match(/rounded-xl bg-brand px-5 py-2\.5 text-xs font-bold text-white/g) || []
  assert.equal(primaries.length, 1)
  assert.match(src, /يلا نبدأ/)
})
