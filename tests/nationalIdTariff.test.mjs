import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

const card = BUILTIN.find(r => r.id === 'id-card')
const priced = card.fees.filter(f => /[0-9\u0660-\u0669]/.test(f.price))

test('the national ID card carries the ministry tariff, not a "no published tariff" line', () => {
  assert.ok(!card.fees.some(f => /مفيش تعريفة/.test(f.verdictText || '')), 'the old no-tariff verdict is gone')
  assert.ok(priced.length >= 5, 'the published rows are there')
  for (const f of priced) {
    assert.equal(f.state, 'current', f.label + ': a published ministry figure is current')
    assert.equal(f.source, 'https://cso.moi.gov.eg/about', f.label + ': the row opens the ministry page')
    assert.equal(f.sourceKind, 'official')
    assert.equal(f.sourceDate, '2026-12-08')
  }
})

test('the four form prices and their delivery times are the ministry numbers, unreduced', () => {
  const byLabel = label => priced.find(f => f.label.includes(label))
  const rows = [
    ['عادية', '50 ج.م', '15 يوم'],
    ['مستعجلة', '125 ج.م', '72 ساعة'],
    ['فورية', '175 ج.م', '24 ساعة'],
    ['عاجلة', '305 ج.م', 'نفس اليوم']
  ]
  for (const [kind, price, eta] of rows) {
    const row = byLabel(kind)
    assert.ok(row, kind + ': the row is missing')
    assert.equal(row.price, price)
    assert.ok(row.label.includes(eta), kind + ': the delivery time is missing from the row')
  }
  const mail = byLabel('توصيل بالبريد')
  assert.equal(mail.price, '50 ج.م')
  assert.ok(mail.label.includes('خمس وثائق'))
})

test('the VIP and express numbers that the ministry does not publish are not in the card', () => {
  const all = card.fees.map(f => f.price + ' ' + f.label).join(' | ')
  assert.ok(!/515|800/.test(all), 'an unpublished VIP figure must not appear as a card fee')
})

test('the row for the electronic collection fee states the absence instead of inventing a number', () => {
  const row = card.fees.find(f => f.label.includes('عمولة التحصيل'))
  assert.ok(row, 'the fee is named')
  assert.equal(row.price, '')
  assert.equal(row.state, 'not_published')
  assert.ok(/\.$/.test(row.verdictText), 'a row with no figure ends its verdict as a sentence')
})
