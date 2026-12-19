import test from 'node:test'
import assert from 'node:assert/strict'
import { loadedShareFoot, totalFoot } from '../src/admin/userStatsFoot.js'

const fmt = n => (n === null || n === undefined || Number.isNaN(n) ? '—' : String(Math.round(n)))

// The users screen rendered «من — إجمالي» under «سجلات محمّلة» whenever the total had not been read: a bare dash in a
// sentence. These pin that the foot states the total only when the total was actually fetched.

test('a read total is stated', () => {
  assert.equal(totalFoot(true, 583, fmt), 'من 583 إجمالي')
  assert.equal(totalFoot(true, 0, fmt), 'من 0 إجمالي')
})

test('an unread total says it is unavailable instead of printing zero', () => {
  assert.equal(totalFoot(false, 0, fmt), 'إجمالي السجلات مش متاح')
  assert.equal(totalFoot(false, undefined, fmt), 'إجمالي السجلات مش متاح')
})

test('a share is computed only over loaded rows', () => {
  // 19 Dec 2026: the share is wrapped in LTR isolates so the percent sign stays on the number's side in an RTL line.
  assert.equal(loadedShareFoot(100, 5, fmt), '\u20665%\u2069 من المحمّل')
  assert.equal(loadedShareFoot(0, 0, fmt), 'مفيش سجلات محمّلة')
})

test('no loaded rows never reads as zero percent', () => {
  assert.notEqual(loadedShareFoot(0, 0, fmt), '\u20660%\u2069 من المحمّل')
})
