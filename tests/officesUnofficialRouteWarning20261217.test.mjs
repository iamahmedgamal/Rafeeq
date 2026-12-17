import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Unofficial (community/OSM) office points keep a route, but only after a warning —
// same rule as the Places sheet. No direct maps link for a community point.
for (const f of ['src/components/OfficesDirectory.jsx','src/components/OfficesDirectoryAll.jsx']) {
  test(f+' warns before unofficial directions', () => {
    const s = readFileSync(f,'utf8')
    assert.match(s, /point\.c==='community'/)
    assert.match(s, /غير رسمية، من بيانات المستخدمين/)
    assert.match(s, /فهمت، افتح الاتجاهات/)
    assert.match(s, /ابدأ المسار/)
  })
}
test('offices index reconciles 22 sections / 4444 rows', async () => {
  const m = await import('../src/data/officesIndex.js')
  assert.equal(Object.keys(m.OFFICE_COUNTS).length, 22)
  assert.equal(Object.values(m.OFFICE_COUNTS).reduce((a,b)=>a+b,0), 4444)
  assert.equal(m.OFFICE_TOTAL, 4444)
})
