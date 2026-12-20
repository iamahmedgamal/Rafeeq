import assert from 'node:assert/strict'
import test from 'node:test'
import { routeContext } from '../server/_routeIndex.js'
test('route context is bounded and only used for transport', () => {
  assert.equal(routeContext('اجدد بطاقتي ازاي'), null)
  assert.equal(routeContext('قطار 999999999').matched, 0)
  assert.ok(routeContext('قطار 986').matched > 0)
  assert.deepEqual(routeContext('قطار ٩٨٦'), routeContext('قطار 986'))
  assert.ok(routeContext('مترو الشهداء').text.length <= 1500)
})
