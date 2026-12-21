import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Item 16 of the dashboard review, Muse's three points (21 Dec 2026). This pins the third one: a failed load used to
// print one sentence in a corner of an otherwise empty screen, so the screen read as blank rather than as failed.
const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('a failed load sits in the middle of the space it is about', () => {
  const src = read('src/admin/AdminSuggestions.jsx')
  const line = src.split('\n').find(l => l.includes('loadError &&'))
  assert.ok(line, 'the error block is there')
  assert.match(line, /mx-auto flex max-w-md flex-col items-center/, 'centred in a bounded column')
  assert.match(line, /text-center/, 'and the sentence itself is centred')
  assert.match(line, /role="alert"/, 'it is still an alert for a screen reader')
  assert.match(line, /حاول تاني/, 'with its retry beside it')
})

test('the attention card keeps the four loudest queues and says how many it left out', () => {
  const src = read('src/admin/AdminOverview.jsx')
  assert.match(src, /const QUEUE_SHOWN = 4/, 'the card has a bound')
  assert.match(src, /const visibleQueue = queueSorted\.slice\(0, QUEUE_SHOWN\)/, 'and draws only that many')
  assert.match(src, /queueLeftOut > 0 && <li[^>]*>\{at\('و\{n\} قسم كمان في السايدبار'/, 'the rest is named, not silently dropped')
})
