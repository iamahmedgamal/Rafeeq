import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

const by = id => BUILTIN.find(s => s.id === id)

test('priority5 corrections: online claims match the official pages, fees stay unconfirmed with no number', () => {
  assert.match(by('id-lost').online, /أونلاين بشروط/)
  assert.match(by('id-lost').online, /48 ساعة/)
  assert.match(by('vehicle-license-lost').online, /رخصة القيادة خدمة منفصلة، راجعها على مصر الرقمية/)
  assert.ok(by('vehicle-license-lost').steps.includes('رخصة القيادة خدمة منفصلة، راجعها على مصر الرقمية'))
  assert.ok(!/رخصة القيادة[^.]*أونلاين رسميًا/.test(by('vehicle-license-lost').online))
  assert.match(by('marital-affairs-poa').online, /حضور/)
  assert.match(by('divorce-doc-mechanized').online, /أونلاين بشروط/)
  assert.match(by('civil-case-filing-lawyer').online, /للمحامين فقط/)
  const checkedAt = { 'id-lost': '2026-11-30', 'vehicle-license-lost': '2026-12-01', 'marital-affairs-poa': '2026-11-30', 'divorce-doc-mechanized': '2026-11-30', 'civil-case-filing-lawyer': '2026-11-30' }
  for (const id of Object.keys(checkedAt)) {
    // rewritten by the fee rebase: label asserted by text, price must name where the fee appears. Not rewritten: bare word and old label.
    const REWRITTEN = { 'id-lost': ['رسم بدل الفاقد', 'جوه الطلب'], 'marital-affairs-poa': ['رسم التوكيل', 'في الفرع'], 'divorce-doc-mechanized': ['رسم الوثيقة', 'في الفرع'] }
    const NOT_REWRITTEN = ['vehicle-license-lost', 'civil-case-filing-lawyer']
    assert.equal(Object.keys(REWRITTEN).length + NOT_REWRITTEN.length, Object.keys(checkedAt).length)
    for (const f of by(id).fees) {
      const noDigit=(p,m)=>assert(typeof p==='string'&&p.trim()!==''&&!/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(p),m+': fee price must be non-empty and carry no digit, got '+p)
      noDigit(f.price, id)
      if (REWRITTEN[id]) { assert.equal(f.label, REWRITTEN[id][0], id + ': label'); assert.ok(f.price.includes(REWRITTEN[id][1]), id + ': price must name ' + REWRITTEN[id][1] + ', got ' + f.price) }
      else { assert.ok(NOT_REWRITTEN.includes(id), id + ' is in neither list'); assert.equal(f.price, 'غير مؤكد', id + ': regressed from the bare word'); assert.equal(f.label, 'ماقدرناش نتأكد من الرسوم', id + ': label') }
    }
    assert.equal(by(id).checkedAt, checkedAt[id])
  }
})

test('id-lost: no in-person-only claim for the damaged card survives in the services row or the variants', async () => {
  const { VARIANTS } = await import('../src/data/variants.js').catch(() => ({}))
  const txt = JSON.stringify(by('id-lost')) + JSON.stringify(VARIANTS ? VARIANTS['id-lost'] : '')
  assert.ok(!/للتالف حضوريًا|بدل تالف: قائمة حضور|محتواها لم يظهر|المحتوى الرقمي الحالي غير ظاهر/.test(txt))
})

test('id-lost: the center documents line is kept and attributed to the Egypt Services Center list', () => {
  const l = by('id-lost').docs.find(d => d.startsWith('للتالف بمركز خدمات مصر'))
  assert.ok(l && l.includes('بحسب قائمته المنشورة'))
})
