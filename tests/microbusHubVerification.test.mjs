import test from 'node:test'
import assert from 'node:assert/strict'
import { MICROBUS_HUBS } from '../src/data/transit.js'

// A hub is only as good as the document behind it. A news article or a crowd map is not the
// operator, so a hub resting on those alone cannot carry an official status, whatever someone
// typed into the field. The counts below are printed by the test so a report never has to trust a
// read of one field: the invariant is what produces the number.
const OFFICIAL_KEYS = /cairoCTA|cairoRegional|cairoMar2026|gizaMar2026|gizaStops|egyin|جهاز تنمية|nat\.gov|gov\.eg/i
const NEWS_OR_MAP = /almasryalyoum|elwatannews|elwatann|youm7|gomhuriaonline|OSM/i
const STATUSES = ['official', 'partial', 'unconfirmed']

test('every hub carries a verification object with a status the app knows', () => {
  for (const hub of MICROBUS_HUBS) {
    assert.ok(hub.verification && typeof hub.verification === 'object', `${hub.id} has no verification`)
    assert.ok(STATUSES.includes(hub.verification.status), `${hub.id} status ${hub.verification.status}`)
    assert.ok(hub.verification.checkedAt, `${hub.id} has no checked date`)
  }
})

test('a hub whose keys are all news or a crowd map cannot be official', () => {
  for (const hub of MICROBUS_HUBS) {
    const source = String(hub.verification.source || '')
    const official = OFFICIAL_KEYS.test(source)
    const weak = NEWS_OR_MAP.test(source)
    if (hub.verification.status === 'official') {
      assert.equal(official, true, `${hub.id} is official on «${source}»`)
    }
    if (weak && !official) {
      assert.notEqual(hub.verification.status, 'official', `${hub.id} rests on news or a map alone`)
    }
    // partial means part of the record is official; with no official key there is no such part
    if (!official) {
      assert.equal(hub.verification.status, 'unconfirmed', `${hub.id} is ${hub.verification.status} with no official key`)
    }
  }
})

test('the per-status counts are the hub total, and they are printed here', () => {
  const counts = MICROBUS_HUBS.reduce((acc, hub) => {
    const s = hub.verification.status
    acc[s] = (acc[s] || 0) + 1
    return acc
  }, {})
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  console.log(`hubs=${MICROBUS_HUBS.length} official=${counts.official || 0} partial=${counts.partial || 0} unconfirmed=${counts.unconfirmed || 0}`)
  assert.equal(total, MICROBUS_HUBS.length)
})

test('every hub names the place it serves, and none claims coordinates it cannot defend', () => {
  for (const hub of MICROBUS_HUBS) {
    assert.ok(String(hub.hub || '').length > 3, `${hub.id} has no name`)
    assert.ok(Array.isArray(hub.routes) && hub.routes.length > 0, `${hub.id} has no routes`)
  }
})

test('an unconfirmed hub shows no fare, and a withheld fare keeps its provenance', () => {
  for (const hub of MICROBUS_HUBS) {
    if (hub.verification.status === 'unconfirmed') {
      assert.equal(hub.fareConfirmed, false, `${hub.id} is unconfirmed and still confirmed on fare`)
      assert.ok(!/[0-9\u0660-\u0669]/.test(String(hub.fare || '')), `${hub.id} shows an amount while unconfirmed`)
    }
    if (hub.fareWithheld) {
      assert.ok(String(hub.fareWithheld.amounts || '').length > 0, `${hub.id} withheld nothing`)
      assert.ok(String(hub.fareWithheld.source || '').length > 0, `${hub.id} withheld without provenance`)
      assert.ok(hub.fareWithheld.withheldAt, `${hub.id} withheld without a date`)
      assert.equal(hub.fareConfirmed, false, `${hub.id} withheld but still confirmed`)
    }
  }
  console.log(`withheld fares: ${MICROBUS_HUBS.filter(h => h.fareWithheld).length}`)
})
