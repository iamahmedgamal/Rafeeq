// A fee row says who is speaking. Two rows take their figure from a press item that a governorate portal republished,
// so the row is marked «مصدر صحفي غير رسمي» and its source URL sits on a gov.eg host. That combination is allowed only
// when the row itself says the page is a republication: otherwise the URL reads as a government tariff and the figure
// gets promoted from a press estimate to an official price without anyone deciding that.
import test from 'node:test'
import assert from 'node:assert/strict'
import {BUILTIN} from '../src/data/services.js'
import {VARIANTS} from '../src/data/variants.js'

const host = url => {
  try {
    return new URL(String(url || '')).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}
const isGov = h => /(^|\.)gov\.eg$/i.test(h)

const rows = []
for (const s of BUILTIN) {
  for (const f of s.fees || []) rows.push({where: s.id, f})
  for (const v of VARIANTS[s.id] || []) {
    for (const f of v.fees || []) rows.push({where: s.id + '/' + v.id, f})
  }
}

test('a press-kind fee row on a government host says the page republished the press item', () => {
  const bad = rows
    .filter(({f}) => f.sourceKind === 'news' && isGov(host(f.source)))
    .filter(({f}) => !/إعادة نشر|مصدر الخبر|منقول|مصدره/.test(String(f.note || '')))
    .map(({where, f}) => where + ': ' + f.label)
  assert.deepEqual(bad, [], 'a press figure points at a government page with nothing saying it is a republication: ' + bad.join(' | '))
})

test('a row that calls itself a press figure carries the press kind and a date', () => {
  const bad = []
  for (const {where, f} of rows) {
    if (!/صحفي/.test(String(f.label || ''))) continue
    if (f.sourceKind !== 'news') bad.push(where + ': kind is ' + f.sourceKind)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(f.sourceDate || ''))) bad.push(where + ': no date')
  }
  assert.deepEqual(bad, [], 'a label promises a press figure the row does not carry: ' + bad.join(' | '))
})
