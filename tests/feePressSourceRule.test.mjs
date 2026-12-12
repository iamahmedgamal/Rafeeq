import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pressSourcedFee, feeRowsForReader, feeStateOf, NO_PUBLISHED_FEE } from '../src/utils/feeState.js'

// A number that only a news site carries is not a published tariff. Ahmed's rule: a figure the reader acts on has to
// come from the authority's own page, even when the row says it was taken from a report.
const SENTENCE = 'مفيش تعريفة منشورة رسميًا'
const press = (url, extra = {}) => ({ label: 'رسم الخدمة', price: '45', state: 'reported', sourceUrl: url, sourceDate: '2026-03-05', ...extra })

test('a fee row is judged by the host it cites, never by its own state', () => {
  for (const url of ['https://www.vetogate.com/5756380', 'https://www.elbalad.news/7089511', 'https://gate.ahram.org.eg/News/5526860.aspx', 'https://www.masrawy.com/x', 'https://www.almasryalyoum.com/news/details/4311028']) {
    assert.equal(pressSourcedFee(press(url)), true, `${url} is a news host`)
  }
  for (const url of ['https://digital.gov.eg/categories/terms/x', 'https://www.moi.gov.eg/home/EmergancyNumber', 'https://traffic.moi.gov.eg/x', 'https://www.egyptera.org/x', 'https://nosi.gov.eg/x']) {
    assert.equal(pressSourcedFee(press(url)), false, `${url} is the authority's own page`)
  }
  assert.equal(pressSourcedFee({ label: 'x', price: '10' }), false, 'a row with no source is not a press row')
  assert.equal(pressSourcedFee({ label: 'x', price: '10', source: 'https://notahram.example.com/x' }), false, 'a host that merely contains a brand name is not that brand')
})

test('a press-sourced figure never reaches the reader as an amount', () => {
  const official = { label: 'عبر مكتب البريد', price: '65', state: 'current', sourceUrl: 'https://digital.gov.eg/x' }
  assert.deepEqual(feeRowsForReader([press('https://www.vetogate.com/1'), official]), [official], 'the press row is dropped and the official one stays')
  const only = feeRowsForReader([press('https://www.vetogate.com/1'), press('https://www.elbalad.news/2')])
  assert.deepEqual(only, [NO_PUBLISHED_FEE], 'a service whose only figures are press ones says the fee is not published')
  assert.equal(only[0].price, undefined, 'the verdict row carries no price')
  const state = feeStateOf(only[0])
  assert.equal(state.line, SENTENCE)
  // 13 Dec, Main: «مفيش تعريفة منشورة» promised a number further down («وبيظهر قبل الدفع») on a row that says there
  // is none. The badge now names the authority's own behaviour, and the guarantee this test protects is unchanged:
  // a press figure never becomes an amount, and the row still says no fee is published.
  assert.equal(state.badge, 'الجهة مش ناشرة')
  const untouched = [official]
  assert.deepEqual(feeRowsForReader(untouched), untouched, 'a service with no press row reads exactly as before')
})

test('the app reads every service fee list through the rule', () => {
  const src = readFileSync('src/App.jsx', 'utf8')
  assert.ok(src.includes('feesOf=(s,v)=>feeRowsForReader('), 'the sheet reads fee rows without the rule')
})
