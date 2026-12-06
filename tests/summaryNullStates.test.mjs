import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { nullState, readCount } from '../src/admin/summaryModel.js'

test('a null is a state that says why, a real zero stays a number', () => {
  assert.deepEqual(nullState(null, 'القراءة فشلت'), { text: 'مش مقروء', line: 'مش متاح: القراءة فشلت', warn: true })
  assert.deepEqual(nullState(null, ''), { text: 'مش مقروء', line: 'مش متاح', warn: false })
  assert.equal(nullState(0, 'القراءة فشلت'), null, 'a real zero is a number and never a state')
  assert.equal(nullState(4, ''), null)
})

test('the strip says how many of its numbers it actually read', () => {
  assert.deepEqual(readCount([1, null, 0, null]), { read: 2, total: 4, complete: false })
  assert.deepEqual(readCount([1, 0]), { read: 2, total: 2, complete: true })
  assert.deepEqual(readCount([]), { read: 0, total: 0, complete: true })
})

test('the strip renders the state instead of a dash and carries the count of read numbers', () => {
  const strip = fs.readFileSync(new URL('../src/admin/SummaryStrip.jsx', import.meta.url), 'utf8')
  assert.ok(!strip.includes("'—'"), 'no bare dash is left standing for an unread number')
  assert.ok(strip.includes('nullState(s[key], whyOf(key))'))
  assert.ok(strip.includes('قرأنا {counts.read} من {counts.total} أرقام'))
  assert.ok(strip.includes('readCount(GROUPS'))
})
