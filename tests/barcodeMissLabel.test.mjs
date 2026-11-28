import test from 'node:test'
import assert from 'node:assert/strict'
import { bundledProductFor, missLabel } from '../src/admin/barcodeMissLabel.js'
const seed = [{ gtin: '05449000000996', name: 'كوكاكولا 330 مل' }]
test('barcode miss label matches bundle ignoring leading zeros', () => {
  assert.equal(bundledProductFor('5449000000996', seed).name, 'كوكاكولا 330 مل')
  assert.equal(missLabel('5449000000996', seed).inBundle, true)
  assert.equal(missLabel('6221155000012', seed).inBundle, false)
  assert.equal(missLabel('', seed).inBundle, false)
  assert.equal(missLabel('123', null).inBundle, false)
})

import { sortServiceEditorRows } from '../src/admin/serviceEditor.js'
test('services sort oldest-checked first, unchecked leading', () => {
  const now = Date.parse('2026-11-28T09:00:00Z')
  const mk = (id, extra) => ({ id, data: null, effective: { id, ...extra } })
  const rows = [
    mk('fresh', { checkedAt: '2026-11-20', checkedFields: ['fees'], sourceUrl: 'https://x.gov.eg/a' }),
    mk('none', {}),
    mk('old', { checkedAt: '2026-06-01', checkedFields: ['fees'], sourceUrl: 'https://x.gov.eg/b' })
  ]
  assert.deepEqual(sortServiceEditorRows(rows, 'oldest', now).map(r => r.id), ['none', 'old', 'fresh'])
  assert.deepEqual(sortServiceEditorRows(rows, 'default', now).map(r => r.id), ['fresh', 'none', 'old'])
})

import { recheckQueue } from '../scripts/service-recheck-queue.mjs'
test('recheck queue lists the stalest services first and honours the count', () => {
  const now = Date.parse('2026-11-28T09:00:00Z')
  const list = [
    { id: 'a', name: 'A', checkedAt: '2026-11-20', checkedFields: ['fees'], sourceUrl: 'https://x.gov.eg/a' },
    { id: 'b', name: 'B' },
    { id: 'c', name: 'C', checkedAt: '2026-05-01', checkedFields: ['fees'], sourceUrl: 'https://x.gov.eg/c' }
  ]
  const q = recheckQueue(list, 2, now)
  assert.deepEqual(q.map(r => r.id), ['b', 'c'])
  assert.equal(q[0].daysSinceCheck, null)
})
