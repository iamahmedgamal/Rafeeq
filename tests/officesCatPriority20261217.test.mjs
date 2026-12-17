import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Agreed office-section priority: عمل، تأمينات، شهر عقاري، صحة، كهرباء، مرور، مياه، مديريات، غاز.
// «المرور» is the traffic category; rta is real-estate tax and must never wear the traffic label.
const src = readFileSync(new URL('../src/components/OfficesDirectoryAll.jsx', import.meta.url), 'utf8')

test('office sections keep the agreed priority order with traffic as المرور', () => {
  const order = [...src.matchAll(/\{cat:'(\w+)',label:'([^']+)'\}/g)].map(m => [m[1], m[2]])
  assert.deepEqual(order.slice(0, 9), [
    ['labour', 'مكاتب العمل'], ['insurance', 'التأمينات'], ['notary', 'الشهر العقاري'],
    ['health', 'الصحة'], ['electricity', 'الكهرباء'], ['traffic', 'المرور'],
    ['water', 'المياه'], ['directorate', 'المديريات'], ['gas', 'الغاز'],
  ])
  assert.ok(!order.some(([c]) => c === 'rta'), 'rta is not a priority section')
  assert.match(src, /rta:'الضرائب العقارية'/)
  assert.match(src, /moss:'التضامن الاجتماعي'/)
})
