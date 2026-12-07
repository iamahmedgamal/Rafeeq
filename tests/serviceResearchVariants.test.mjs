import test from 'node:test'
import assert from 'node:assert/strict'
import { overlayVariants } from '../src/utils/serviceTemplate.js'
import { SERVICE_RESEARCH as R } from '../src/data/serviceResearch.js'
import { VARIANTS } from '../src/data/variants.js'

const sourced = t => (t.sources || []).length > 0 || (t.options || []).some(o => o.source)

test('services without hand-made variants get one variant per sourced researched type', () => {
  const out = overlayVariants(VARIANTS, R)
  for (const id of ['notary', 'commercial-reg', 'traffic-fines', 'post-services', 'real-estate-tax']) {
    const want = R[id].filter(sourced).map(t => t.type)
    assert.deepEqual(out[id].map(v => v.name), want, id)
    assert.ok(out[id].every(v => v.options?.length), id)
  }
})

test('researched types with no cited source never become variants', () => {
  const out = overlayVariants(VARIANTS, R)
  assert.ok(!out.notary.some(v => v.name === 'توكيل عام مخصص'))
  assert.equal(out['power-bill-installment'], undefined)
  assert.equal(out['lost-driving-license'], undefined)
})

test('hand-made variants keep their own ids and get only the mapped research', () => {
  const out = overlayVariants(VARIANTS, R)
  const pr = out['passport-renew']
  assert.equal(pr.length, VARIANTS['passport-renew'].length)
  assert.equal(pr.find(v => v.name === 'تجديد جواز منتهي').options.length, 3)
  assert.ok(!pr.find(v => v.name === 'تعديل بيانات في الجواز').options?.some(o => o.feeEgp === 705))
  assert.equal(out['id-lost'].find(v => v.name === 'بطاقة مسروقة').options, VARIANTS['id-lost'].find(v => v.name === 'بطاقة مسروقة').options)
})

test('a zero-start duration range reads as same day, not "0 to 1 day"', async () => {
  const { normalizeOptions } = await import('../src/utils/serviceTemplate.js')
  const row = normalizeOptions({ options: [{ label: 'x', duration: '0 إلى 1 يوم', durationState: 'estimate' }] }, null, [])[0]
  assert.equal(row.duration, 'نفس اليوم إلى 1 يوم')
  assert.equal(row.durationTag, 'تقدير')
})
