import test from 'node:test'
import { docText } from '../src/utils/serviceTemplate.js'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { latestProvenanceDate } from './helpers/recordDates.mjs'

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
  const checkedAt = Object.fromEntries(['id-lost', 'vehicle-license-lost', 'marital-affairs-poa', 'divorce-doc-mechanized', 'civil-case-filing-lawyer'].map(id => [id, latestProvenanceDate(id)]))
  for (const id of Object.keys(checkedAt)) {
    // rewritten by the fee rebase: label asserted by text, price must name where the fee appears. Not rewritten: bare word and old label.
    const REWRITTEN = { 'id-lost': ['رسم بدل الفاقد', 'جوه الطلب'], 'marital-affairs-poa': ['رسم التوكيل', 'في الفرع'], 'divorce-doc-mechanized': ['رسم الوثيقة', 'في الفرع'] }
    const NOT_REWRITTEN = ['vehicle-license-lost', 'civil-case-filing-lawyer']
    assert.equal(Object.keys(REWRITTEN).length + NOT_REWRITTEN.length, Object.keys(checkedAt).length)
    for (const f of by(id).fees) {
      const noDigit=(p,m)=>assert(typeof p==='string'&&p.trim()!==''&&!/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(p),m+': fee price must be non-empty and carry no digit, got '+p)
      // A number is allowed only on a row that names an openable source, and a news number is labelled غير رسمي with
      // its date. A row with no source still carries no figure.
      const sourced = /^https:\/\//.test(f.source || '')
      if (sourced) {
        assert.ok(['official', 'news'].includes(f.sourceKind), id + ': sourced fee must say what kind of source')
        if (f.sourceKind === 'news') { assert.ok(['reported', 'unofficial'].includes(f.state), id + ': news number must be labelled غير رسمي'); assert.match(String(f.sourceDate), /^\d{4}-\d{2}-\d{2}$/) }
      } else if (f.state === 'not_published') { assert.equal(f.price, '', id + ': a stated absence carries no price'); assert.ok((f.verdictText || '').trim() !== '', id + ': a stated absence says so in verdictText') } else noDigit(f.price, id)
      // Where the fee is paid, in the record's own words: the notarisation happens at the office that
      // does it, whether the row calls that الفرع or مكتب التوثيق.
      const WHERE_ALT = { 'marital-affairs-poa': ['في الفرع', 'مكتب التوثيق', 'وقت التقديم'], 'divorce-doc-mechanized': ['في الفرع', 'مكتب التوثيق'] }
      if (REWRITTEN[id] && f.label === REWRITTEN[id][0]) { const names = WHERE_ALT[id] || [REWRITTEN[id][1]]; const words = (f.price || '') + ' ' + (f.verdictText || ''); assert.ok(names.some(w => words.includes(w)), id + ': price must name where the fee is paid, got ' + (f.price || f.verdictText)) }
      else if (NOT_REWRITTEN.includes(id)) { assert.ok(f.price === 'غير مؤكد' || f.state === 'not_published', id + ': regressed from the bare word'); assert.equal(f.label, 'ماقدرناش نتأكد من الرسوم', id + ': label') }
      else if (!sourced) assert.fail(id + ': an unsourced extra fee row appeared: ' + f.label)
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
  // The attribution moved above the list (docsSource, printed as «مصدر القايمة»), and the papers themselves stay
  // one per line: the damaged card and the spouse's marriage certificate are still there, named by their condition.
  const r = by('id-lost')
  assert.ok(String(r.docsSource || '').includes('مركز خدمات مصر'), 'the centre list is named above the papers')
  const texts = r.docs.map(docText)
  assert.ok(texts.some(t => t.includes('البطاقة التالفة')), 'the damaged card is a paper of its own')
  assert.ok(r.docs.some(d => d && typeof d === 'object' && String(d.if || '').includes('الزوج أو الزوجة') && docText(d).includes('شهادة الزواج')), 'the spouse certificate keeps the condition that makes it apply')
})
