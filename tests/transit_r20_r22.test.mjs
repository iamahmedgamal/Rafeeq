import test from 'node:test'
import assert from 'node:assert/strict'
import { LRT_AND_MONORAIL, MICROBUS_HUBS } from '../src/data/transit.js'
import { nearestAcross } from '../src/utils/nearest.js'

test('LRT has 14 stations and the station without coordinates is skipped by nearest', () => {
  const lrt = LRT_AND_MONORAIL[0]
  assert.equal(lrt.stations.length, 14)
  const s = lrt.stations.find(x => x.name === 'القيادة الاستراتيجية')
  assert.ok(s && !Number.isFinite(Number(s.lat)) && s.coordsUnconfirmed)
  const r = nearestAcross([{ kind: 'lrt', label: 'LRT', items: lrt.stations }], 30.0, 31.2)
  assert.ok(r.every(x => x.name !== 'القيادة الاستراتيجية'))
})

test('Giza microbus half-pound fares', () => {
  const g = MICROBUS_HUBS.find(h => h.id === 'mb_giza').fare
  assert.match(g, /نهاية الهرم 9\.5/)
  const m = MICROBUS_HUBS.find(h => h.id === 'mb_moneeb').fare
  assert.match(m, /رمسيس 11\.5/)
  assert.doesNotMatch(m, /التحرير 11/)
  assert.match(MICROBUS_HUBS.find(h => h.id === 'mb_ramses').fare, /الوراق→رمسيس 8\.5/)
})

test('mb_hosary carries the 6 October table lines with the unnamed-stop caveat', () => {
  // The table came from a news article, not from the governorate document itself, so the amounts
  // are withheld and the hub prints no price. They stay in fareWithheld, caveat included.
  const hub = MICROBUS_HUBS.find(h => h.id === 'mb_hosary')
  assert.equal(hub.fare, 'حسب التعريفة')
  assert.equal(hub.fareConfirmed, false)
  assert.match(hub.fareWithheld.amounts, /ميدان لبنان 17/)
  assert.match(hub.fareWithheld.amounts, /مش مؤكد/)
})

test('R24 Cairo hubs carry labelled line fares', () => {
  for (const id of ['mb_maadi', 'mb_ataba']) {
    const h = MICROBUS_HUBS.find(x => x.id === id)
    assert.match(h.fare, /جدول محافظة القاهرة 10\/03\/2026/)
  }
})
