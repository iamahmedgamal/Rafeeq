import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The saved-versions card starts from an empty array, so until the first read answered it claimed
// «مفيش نسخ محفوظة لسه.» — a statement about data nobody had read yet, on the card whose whole job is to hold
// the history. It is gated on the load now, and says it is loading instead.
const source = readFileSync(new URL('../src/admin/AdminAppContent.jsx', import.meta.url), 'utf8')

test('the empty history claim waits for the read', () => {
  assert.match(source, /!loading && !historyError && !history\.length && <p className=\"text-sm\">\{at\('مفيش نسخ محفوظة لسه\.'\)\}/)
  assert.doesNotMatch(source, /\{!historyError && !history\.length &&/)
})

test('a read in flight says it is loading', () => {
  assert.match(source, /loading && <p role=\"status\"[^>]*>\{at\('جاري تحميل النسخ المحفوظة من الخادم…'\)\}/)
})
