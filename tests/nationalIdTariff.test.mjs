import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

const card = BUILTIN.find(r => r.id === 'id-card')
const priced = card.fees.filter(f => /[0-9\u0660-\u0669]/.test(f.price))

test('the national ID card carries the ministry tariff, not a "no published tariff" line', () => {
  assert.ok(!card.fees.some(f => /مفيش تعريفة/.test(f.verdictText || '')), 'the old no-tariff verdict is gone')
  // 19 Dec 2026: three, not four. The page's own fee table lists 50, 125 and 175 and stops there; the 305 «عاجلة
  // في نفس اليوم» row was not on that page or anywhere else on the site, so it came out. A figure nobody publishes
  // is not a price (the parent's rule), and the row now says what the page actually holds.
  assert.equal(priced.length, 3, 'the three published form rows are there')
  for (const f of priced) {
    assert.equal(f.state, 'current', f.label + ': a published ministry figure is current')
    assert.equal(f.source, 'https://cso.moi.gov.eg/about', f.label + ': the row opens the ministry page')
    assert.equal(f.sourceKind, 'official')
    assert.equal(f.sourceDate, card.feesReadAt, f.label + ': the row carries the day the page was read')
    assert.equal(f.sourceDate, '2026-12-19', f.label + ': the tariff was re-read on 19 Dec')
  }
})

test('the four form prices and their delivery times are the ministry numbers, unreduced', () => {
  const byLabel = label => priced.find(f => f.label.includes(label))
  const rows = [
    ['عادية', '50 ج.م', '15 يوم'],
    ['مستعجلة', '125 ج.م', '72 ساعة'],
    ['فورية', '175 ج.م', '24 ساعة']
  ]
  for (const [kind, price, eta] of rows) {
    const row = byLabel(kind)
    assert.ok(row, kind + ': the row is missing')
    assert.equal(row.price, price)
    assert.ok(row.label.includes(eta), kind + ': the delivery time is missing from the row')
  }
})

test('the VIP, express and same-day numbers that the ministry does not publish are not in the card', () => {
  const all = card.fees.map(f => f.price + ' ' + f.label).join(' | ')
  assert.ok(!/515|800|305/.test(all), 'an unpublished VIP or same-day figure must not appear as a card fee')
})

// The card used to carry two more rows: postal delivery (50 EGP per five documents) and an electronic collection
// commission. Both pointed at the ministry fees page, and that page carries neither: read twice on 8 Dec 2026, it lists
// four form prices for an in-person request and a separate online price list paid by card or Fawaz, with no delivery and
// no commission anywhere. A price with no readable source comes off, so the rows are gone and the note says why.
test('the card carries no delivery or collection row, because the ministry page states neither', () => {
  const labels = card.fees.map(f => f.label).join(' | ')
  assert.ok(!/توصيل/.test(labels), 'no postal delivery row on the card')
  assert.ok(!/تحصيل/.test(labels), 'no collection commission row on the card')
  assert.match(card.fieldProvenance['current-tariff'], /توصيل بريدي ولا عمولة تحصيل/, 'the provenance records why the two rows left')
  assert.doesNotMatch(card.note, /(?:مقروءة|قراءة)\s+[\d٠-٩][\d٠-٩\/\-]*/, 'the note carries no hand-written read date: the sources list is the one place a page and its reading are stated')
})
