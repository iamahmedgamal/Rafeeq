import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// A list that goes empty must say why, and the line has to cover both reasons: a search that missed, and a filter
// that has nothing behind it. A single-member house card shows the relation so the name is not bare text.
const transit = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
const family = readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')

test('the station picker names the reason it is empty', () => {
  assert.match(transit, /مفيش محطة بالاسم ده/)
  assert.match(transit, /مفيش محطات على الخط ده/)
  assert.match(transit, /stQ\.trim\(\)\?/)
})

test('the intercity list says when the filters leave nothing', () => {
  // 9 Dec: the line became the shared EmptyState so it carries a «امسح البحث» action. The wrapper keeps the
  // status role and the test id, and the copy still names both reasons, so the guard follows the element.
  assert.match(transit, /!filtered\.length&&<div role="status" data-testid="intercity-empty">/)
  assert.match(transit, /مفيش خط بالسكة دي/)
})

test('the one-member card keeps a small relation chip', () => {
  assert.match(family, /\{members\[0\]\.relation&&<span className="rounded-full bg-slate-100/)
  assert.ok(!/rounded-full bg-slate-100[^>]*>\{members\[0\]\.name\}/.test(family))
})
