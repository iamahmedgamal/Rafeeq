import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { SERVICE_CATEGORIES, SERVICE_PRIORITY, serviceSortKey } from '../src/data/serviceOrder.js'

const ids = new Set(BUILTIN.map(r => r.id))

test('service order groups and priorities only name rows that exist, each row in one group', () => {
  const seen = new Set()
  for (const g of SERVICE_CATEGORIES) {
    assert.ok(g.key && g.label && Number.isInteger(g.order), g.key)
    for (const id of g.ids) {
      assert.ok(ids.has(id), 'group ' + g.key + ' names a missing row: ' + id)
      assert.ok(!seen.has(id), 'row listed in two groups: ' + id)
      seen.add(id)
    }
  }
  for (const id of Object.keys(SERVICE_PRIORITY)) assert.ok(ids.has(id), 'priority names a missing row: ' + id)
})

test('the priced tariff and insurance rows added in the December sweep sit in a group with a priority', () => {
  const groupOf = id => (SERVICE_CATEGORIES.find(g => g.ids.includes(id)) || {}).key || null
  assert.equal(groupOf('electricity-tariff'), 'utilities')
  assert.equal(groupOf('fuel-prices'), 'utilities')
  assert.equal(groupOf('water-tariff'), 'utilities')
  assert.equal(groupOf('social-insurance-limits'), 'insurance-tax')
  for (const id of ['electricity-tariff', 'fuel-prices', 'water-tariff', 'social-insurance-limits']) {
    assert.ok(Object.hasOwn(SERVICE_PRIORITY, id), id + ' has no priority')
    assert.ok(serviceSortKey(id) < 99000, id + ' falls into the unwired tail')
  }
  assert.ok(serviceSortKey('electricity-tariff') < serviceSortKey('fuel-prices'))
  assert.ok(serviceSortKey('fuel-prices') < serviceSortKey('water-tariff'))
  assert.ok(serviceSortKey('water-tariff') < serviceSortKey('water-meter-install'))
})
