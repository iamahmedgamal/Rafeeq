import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GIZA_YARDS, MICROBUS_HUBS } from '../src/data/transit.js'

const yards = GIZA_YARDS

test('the yard list is the 42 terminals the district pages print', () => {
  assert.equal(yards.length, 42)
  const byDistrict = yards.reduce((m, y) => ({ ...m, [y.district]: (m[y.district] || 0) + 1 }), {})
  assert.deepEqual(byDistrict, {
    'حى الدقى': 20,
    'حى العجوزة': 14,
    'حى بولاق الدكرور': 6,
    'حى الهرم': 1,
    'حى جنوب': 1,
  })
  assert.equal(new Set(yards.map((y) => y.id)).size, yards.length)
})

test('every yard carries the printed name, the printed address and its page', () => {
  for (const y of yards) {
    assert.ok(y.id, 'missing id')
    assert.ok(y.name && y.name.trim(), `${y.id} has no name`)
    assert.ok(y.address && y.address.trim(), `${y.id} has no address`)
    assert.ok(y.district && y.district.startsWith('حى'), `${y.id} has no district`)
    assert.match(String(y.source), /^http:\/\/giza\.gov\.eg\/areas\//, `${y.id} source is not a district page`)
    assert.equal(y.sourceCheckedAt, '2026-12-06', `${y.id} has no check date`)
    // A bare district name locates nothing, so it is not a terminal.
    const strip = (t) => t.replace(/^حى\s*/, '').replace(/\s+/g, ' ').trim()
    assert.notEqual(strip(y.address), strip(y.district), `${y.id} address is just its district`)
    assert.ok(y.address.trim().length >= 6, `${y.id} address is too short to locate anything`)
  }
})

test('no yard carries a coordinate, because the pages print none', () => {
  for (const y of yards) {
    assert.equal('lat' in y, false, `${y.id} carries a latitude`)
    assert.equal('lng' in y, false, `${y.id} carries a longitude`)
    assert.equal('coordinates' in y, false, `${y.id} carries coordinates`)
  }
})

test('the one closed yard says so on the row, not only in a note', () => {
  const closed = yards.filter((y) => y.status === 'closed')
  assert.deepEqual(closed.map((y) => y.id), ['gizayard_dokki_tharwat'])
  assert.equal(closed[0].statusText, 'مغلق حالياً')
  assert.equal(yards.filter((y) => y.status === 'open').length, 0, 'a page that is silent is not a page that says open')
})

test('tenant registers and kerbside strips are not in the list', () => {
  for (const y of yards) {
    assert.doesNotMatch(String(y.source), /Embaba/, `${y.id} comes from the Embaba tenant register`)
    assert.doesNotMatch(String(y.source), /elomrania\/Parking/, `${y.id} comes from the elomrania tenant register`)
    assert.equal(y.name.startsWith('مواقع مستقطعة'), false, `${y.id} is a kerbside strip`)
  }
  const tenantNames = ['عفاف مصطفى', 'ربيع محمد', 'ياسين على احمد', 'محمد عبد الباقى محمد']
  for (const n of tenantNames) {
    assert.equal(yards.some((y) => y.name === n), false, `tenant ${n} was imported as a yard`)
  }
})

test('one place registered on two pages is one row only when name and address agree', () => {
  const seen = new Map()
  for (const y of yards) {
    const key = `${y.name}|${y.address}`
    assert.equal(seen.has(key), false, `${y.id} repeats ${seen.get(key)} name and address`)
    seen.set(key, y.id)
  }
  const tharwat = yards.filter((y) => y.address.includes('ثروت'))
  assert.equal(tharwat.length, 2, 'the two ثبت of كوبرى ثروت differ in name and address, so they stay two rows')
  assert.equal(new Set(tharwat.map((y) => y.address)).size, 2)
})

test('yards are not folded into the hub list, which is keyed on coordinates', () => {
  const hubNames = new Set(MICROBUS_HUBS.map((h) => h.hub))
  for (const y of yards) {
    assert.equal(hubNames.has(y.name), false, `${y.id} was folded into MICROBUS_HUBS`)
  }
})
