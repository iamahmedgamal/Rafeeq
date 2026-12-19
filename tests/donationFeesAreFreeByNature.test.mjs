import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

// Two services on مصر الرقمية are direct donations: the page says «أحد خدمات التبرع المباشر بدون تحديد مبلغ معين».
// They have no fee because of what they are, not because a fee exists and nobody published it, so they carry
// no_fee_by_nature and say so. Read on 19 ديسمبر 2026 from the two service pages.
const row = id => BUILTIN.find(s => s.id === id)

test('the two donation services say they have no fee by nature, not that the fee is unpublished', () => {
  for (const [id, url] of Object.entries({
    'dg-1fcfbe2e': 'https://digital.gov.eg/categories/terms/%D8%B9%D9%85%D8%A7%D8%B1%D8%A9-%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D8%AC%D8%AF',
    'dg-8287338a': 'https://digital.gov.eg/categories/terms/%D8%A7%D9%84%D9%86%D8%B0%D9%88%D8%B1'
  })) {
    const r = row(id)
    assert.equal(r.fees.length, 1, `${id}: the fee rows changed shape`)
    const f = r.fees[0]
    assert.equal(f.state, 'no_fee_by_nature', `${id}: a donation is not an unpublished fee`)
    assert.equal(f.price, '', `${id}: a free-by-nature row carries no figure`)
    assert.equal(f.source, url, `${id}: the row does not open the page it was read from`)
    assert(/تبرع مباشر/.test(f.verdictText || ''), `${id}: the row does not say what makes it free`)
    assert(/19 ديسمبر 2026/.test(f.note || ''), `${id}: the read day is not recorded`)
  }
})

test('a seasonal coupon is not free by nature: its amount is set every year and nobody publishes it', () => {
  for (const id of ['dg-a328c462', 'dg-3aef3ecc']) {
    const f = row(id).fees[0]
    assert.equal(f.state, 'not_published', `${id}: a seasonal coupon is an unpublished amount, not a free service`)
    assert(/موسمية|سنوياً|سنويا/.test(f.verdictText || ''), `${id}: the row does not say why the amount is unknown`)
  }
})
