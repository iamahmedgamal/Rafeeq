import test from 'node:test'
import assert from 'node:assert/strict'
import { validateContentDocument, validateOverrideItem } from '../src/utils/appContent.js'

// 21 December 2026. A source URL carrying user:pass@ is not a source, and the app refused every such row while this
// file refused it only for a few kinds. The dashboard could publish a plain `variants` row the site accepted and the
// device rejected - with the whole document going with it. The two surfaces now drop the same row.

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
const row = (over = {}) => ({
  kind: 'variants',
  serviceId: 'id-card',
  variantId: 'renew',
  sourceUrl: 'https://example.gov.eg/reference',
  sourceDate: today,
  patch: { name: 'new name' },
  ...over,
})

test('credentials in the source refuse the row for a kind that never looked before', () => {
  assert.ok(validateOverrideItem(row()))
  assert.equal(validateOverrideItem(row({ sourceUrl: 'https://user:pass@example.gov.eg/reference' })), null)
})

test('the kinds that already looked still refuse it', () => {
  assert.equal(validateOverrideItem(row({
    kind: 'variantLogistics',
    patch: { duration: '2 days' },
    sourceUrl: 'https://user:pass@example.gov.eg/reference',
  })), null)
})

test('one bad row is dropped and the rest of the document installs', () => {
  const doc = {
    schemaVersion: 1,
    items: [
      row(),
      row({ sourceUrl: 'https://user:pass@example.gov.eg/reference' }),
      row({ serviceId: 'passport', patch: { name: 'other name' } }),
    ],
  }
  const { items, rejected } = validateContentDocument(doc)
  assert.equal(rejected, 1)
  assert.deepEqual(items.map(i => i.serviceId), ['id-card', 'passport'])
})

test('a document-level fault still refuses the whole document', () => {
  assert.deepEqual(validateContentDocument({ schemaVersion: 2, items: [row()] }), { items: [], rejected: 1 })
  assert.deepEqual(validateContentDocument({ schemaVersion: 1, items: 'nope' }), { items: [], rejected: 0 })
})
