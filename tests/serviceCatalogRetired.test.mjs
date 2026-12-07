import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeServiceCatalog, remoteServiceFields, isRetiredService } from '../src/utils/serviceCatalog.js'
import { REMOVED_SERVICES } from '../src/data/servicesRemoved.js'
import { BUILTIN } from '../src/data/services.js'

// 6271e89a retired 40 ids. The catalogue merge appends any remote document whose id the built-in list does
// not have, so one stray document under a retired id put the page back in the app and undid the removal.
// These tests hold the guard, not the accident: a retired id cannot come back through the merge, and a live
// remote row still behaves exactly as it did.
const retired = REMOVED_SERVICES.map(row => row.id).filter(Boolean)

test('the retired list is the 40 ids the catalogue merge removed', () => {
  assert.ok(retired.length >= 40, 'the retired list lost entries: ' + retired.length)
  for (const id of retired) assert.ok(!BUILTIN.some(row => row.id === id), id + ' is both retired and in the catalogue')
  for (const id of retired) assert.equal(isRetiredService(id), true)
  assert.equal(isRetiredService('passport'), false)
})

test('a remote document under a retired id does not resurrect the service', () => {
  const stray = { id: retired[0], name: 'فصل نفسي', fees: [{ label: 'رسم', price: '50 جنيه' }] }
  const merged = mergeServiceCatalog(BUILTIN, [stray])
  assert.ok(merged, 'the merge returned null instead of a catalogue')
  assert.equal(merged.length, BUILTIN.length, 'a retired row was appended to the catalogue')
  assert.ok(!merged.some(row => row.id === stray.id), 'the retired service is back in the app')
})

test('a live remote row still overrides its built-in row and still appends when it is new', () => {
  const override = { id: 'passport', name: 'جواز السفر' }
  const added = { id: 'a-service-the-dashboard-added', name: 'خدمة مضافة' }
  const merged = mergeServiceCatalog(BUILTIN, [override, added])
  assert.ok(merged.some(row => row.id === 'passport' && row.name === 'جواز السفر'))
  assert.ok(merged.some(row => row.id === added.id), 'a live remote row stopped appending')
  assert.equal(merged.length, BUILTIN.length + 1)
})

test('a retired id contributes no dashboard fields either', () => {
  const fields = remoteServiceFields([{ id: retired[0], fees: [] }, { id: 'passport', note: 'x' }])
  assert.equal(fields[retired[0]], undefined, 'a retired id is still read as a dashboard-set field set')
  assert.deepEqual(fields.passport, ['note'])
})

test('unavailable remote data is still not a deletion signal', () => {
  assert.equal(mergeServiceCatalog(BUILTIN, null), null)
  assert.equal(mergeServiceCatalog(BUILTIN, undefined), null)
  assert.equal(mergeServiceCatalog(BUILTIN, []).length, BUILTIN.length)
})
