import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeAppContent } from '../src/utils/appContent.js'
import { keepStoredPublication } from '../src/utils/configPublication.js'

const good = { kind: 'variants', serviceId: 'id-card', variantId: 'renew', patch: { note: 'ملاحظة جديدة' }, sourceUrl: 'https://digital.gov.eg/', sourceDate: '2026-11-22' }
const damaged = { schemaVersion: 1, items: [{ kind: 'variants' }, { kind: 'variants' }] }

test('a document whose every item is invalid is not a publication', () => {
  // The normalized value alone cannot tell a damaged document from an empty publication: both are items: [].
  // That is exactly why the stored copy has to be protected before the normalized value is written.
  assert.deepEqual(normalizeAppContent(damaged), { schemaVersion: 1, items: [] })
  assert.equal(keepStoredPublication(normalizeAppContent, damaged), true)
})

test('an explicitly empty publication is still a publication', () => {
  assert.equal(keepStoredPublication(normalizeAppContent, { schemaVersion: 1, items: [] }), false)
})

test('a missing document is not a damaged one', () => {
  assert.equal(keepStoredPublication(normalizeAppContent, null), false)
  assert.equal(keepStoredPublication(normalizeAppContent, undefined), false)
})

test('a good document, and a partly good one, are publications', () => {
  assert.equal(keepStoredPublication(normalizeAppContent, { schemaVersion: 1, items: [good] }), false)
  assert.equal(keepStoredPublication(normalizeAppContent, { schemaVersion: 1, items: [good, { kind: 'variants' }] }), false)
})

test('a wrong schema version or a non-array items field is refused', () => {
  assert.equal(keepStoredPublication(normalizeAppContent, { schemaVersion: 2, items: [good] }), true)
  assert.equal(keepStoredPublication(normalizeAppContent, { schemaVersion: 1, items: 'oops' }), true)
})

test('a refused document leaves the stored overrides and the timestamp untouched', () => {
  const mem = new Map([
    ['rfq_config_appContent', JSON.stringify(normalizeAppContent({ schemaVersion: 1, items: [good] }))],
    ['rfq_config_at_appContent', '1000'],
  ])
  // The storage decision the hook makes, end to end: write only when the document is a publication.
  const store = (raw, now) => {
    if (keepStoredPublication(normalizeAppContent, raw)) return false
    mem.set('rfq_config_appContent', JSON.stringify(normalizeAppContent(raw)))
    mem.set('rfq_config_at_appContent', String(now))
    return true
  }
  assert.equal(store(damaged, 5000), false)
  assert.deepEqual(JSON.parse(mem.get('rfq_config_appContent')).items, normalizeAppContent({ schemaVersion: 1, items: [good] }).items)
  assert.equal(mem.get('rfq_config_at_appContent'), '1000')
  // And a real publication still replaces it.
  assert.equal(store({ schemaVersion: 1, items: [] }, 9000), true)
  assert.deepEqual(JSON.parse(mem.get('rfq_config_appContent')).items, [])
  assert.equal(mem.get('rfq_config_at_appContent'), '9000')
})
