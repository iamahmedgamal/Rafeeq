import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's sixth annex, item 63: the permissions sheet had four buttons at the same weight. The permission rows are a
// quiet choice now, and the sheet has one primary button: «يلا نبدأ».
const src = readFileSync(new URL('../src/components/FirstRunPermissions.jsx', import.meta.url), 'utf8')

test('the permission rows are secondary and 44px tall', () => {
  // 9 Dec: the rows keep the secondary weight and the 44px target, but the grey slate turned into a
  // near-black slab on the dark theme (Ahmed: «الالوان بتاعتها مش مظبوطة»), so they now carry the
  // brand tint instead. Still secondary: the one primary button in the sheet is «يلا نبدأ» below.
  assert.match(src, /mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand\/30 bg-mint-wash/)
  assert.ok(!src.includes('rounded-xl bg-brand px-4 text-xs font-bold text-white'), 'a permission row still carries the primary style')
})

test('one primary button is left in the sheet', () => {
  // 16 Dec: the sheet is two steps now (Ahmed, 9 Dec: no scroll, split the page). Each step carries exactly one
  // primary button: «التالي» on the first, «يلا نبدأ» on the second. A permission row still carries none.
  const primaries = src.match(/rounded-xl bg-brand px-5 py-2\.5 text-xs font-bold text-white/g) || []
  assert.equal(primaries.length, 3, 'one primary per step (welcome, next, start — 17 Dec welcome step)')
  assert.match(src, /يلا نبدأ/)
  assert.match(src, /التالي/)
})
