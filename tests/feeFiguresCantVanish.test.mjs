import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

// Two figures came off the catalogue on 19 Dec 2026 because a scan looked for «جنيه» and the section that prints them
// spells the currency «جنية». They were both on the page the whole time. This test is the guard that stops them being
// removed again by a later sweep that misses them for the same reason.
const row = id => BUILTIN.find(s => s.id === id)
const PAGE = 'https://cso.moi.gov.eg/about'

test('the national ID same-day form keeps its published 305', () => {
  const card = row('id-card')
  const same = card.fees.find(f => /305/.test(f.price || ''))
  assert.ok(same, 'the 305 same-day form row is gone: the page prints «( 305 ) جنية استمارة رقم قومى عاجلة فى نفس اليوم»')
  assert.equal(same.source, PAGE, 'the row does not open the page that prints it')
  assert.match(same.label, /نفس اليوم/, 'the row does not say which delivery time the 305 buys')
})

test('the mechanized marriage document keeps its published 70', () => {
  const md = row('marriage-doc')
  const online = md.fees.find(f => /70/.test(f.price || ''))
  assert.ok(online, 'the 70 row is gone: the page prints «وثيقة زواج مميكنه 70 جنية» under the online-documents section')
  assert.equal(online.source, PAGE, 'the row does not open the page that prints it')
  assert.notEqual(online.state, 'not_published', 'a published figure is not a stated absence')
})
