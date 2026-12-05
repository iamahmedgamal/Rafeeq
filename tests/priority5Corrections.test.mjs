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
    for (const f of by(id).fees) { ((p,m)=>{assert(typeof p==='string'&&p.trim()!==''&&!/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(p),m+': fee price must be non-empty and carry no digit, got '+p)})(f.price,id); assert.ok(f.price==='غير مؤكد'||/جوه الطلب|في المكتب|في الفرع/.test(f.price),id+': a fee sentence must say where the fee appears (rows still on the bare status word are not yet rewritten)'); assert.ok(typeof f.label==='string'&&f.label.trim()!=='',id+': fee label must be non-empty') }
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
