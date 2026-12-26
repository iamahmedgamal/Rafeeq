import test from 'node:test'
import assert from 'node:assert/strict'
import { OFFICES_DIRECTORY as R } from '../src/data/officesDirectory.js'
import { OFFICIAL_COURTS, OFFICIAL_INSURANCE_OFFICES, OFFICIAL_TRAFFIC_UNITS, OFFICIAL_RTA_OFFICES, OFFICIAL_WATER_OFFICES } from '../src/data/officialOfficePlaces.js'
import { OFFICE_CATS_BY_SERVICE, HIDDEN_OFFICE_CATS } from '../src/utils/officeCats.js'
import { BUILTIN } from '../src/data/services.js'

test('offices directory: unique ids, every coordinate carries its source, every row has a dated or official source', () => {
  assert.equal(new Set(R.map(r => r.id)).size, R.length)
  // A row that can appear in the directory must carry a group. A row in a category no service mounts (health,
  // electricity, courts) may carry none, and a group is never an empty string or a placeholder word.
  const renders = r => !r.hidden && ['civil', 'traffic', 'tax'].includes(r.cat)
  for (const r of R) {
    assert.ok(r.name, r.id)
    assert.ok(r.group === null || (typeof r.group === 'string' && r.group.trim() !== ''), r.id + ': group is neither a name nor null')
    assert.ok(!renders(r) || !!r.group, r.id + ': a row the directory can render needs its group')
    // A row either has no coordinate at all, or has one that came with its own official source and read date.
    // There is no third case: a number in the row without a source is exactly the invented coordinate the rule bans.
    const hasLat = 'lat' in r || 'lng' in r
    if (hasLat) {
      assert.equal(typeof r.lat, 'number', r.id + ': lat is not a number')
      assert.equal(typeof r.lng, 'number', r.id + ': lng is not a number')
      assert.ok(r.lat >= 21 && r.lat <= 32 && r.lng >= 24 && r.lng <= 37, r.id + ': coordinate outside Egypt')
      assert.ok(/^https?:\/\//.test(r.coordinateSourceUrl || ''), r.id + ': coordinate without a source url')
      // A read date is required. Eight water rows arrived without one in the official export, and those rows say so
      // in coordinatesNote instead of borrowing a date that nobody recorded.
      if (!/^\d{4}-\d{2}-\d{2}$/.test(r.coordinateVerifiedAt || '')) {
        assert.match(r.coordinatesNote || '', /تاريخ قراءته مش مسجل/, r.id + ': coordinate without a read date and without saying so')
      }
      assert.equal(r.coordinatesVerified, true, r.id + ': coordinate not marked verified')
    }
    assert.ok(r.sources.length >= 1 && r.sources.every(s => /^https:\/\//.test(s.url) || HTTP_ONLY_HOSTS.some(h => h.test(s.url)) || /^http:\/\/(www\.giza\.gov\.eg|www\.gcsdc\.com\.eg|www\.alexandria\.gov\.eg|www\.northsinai\.gov\.eg|www\.sharkia\.gov\.eg|www\.sohag\.gov\.eg|www\.qaliobia\.gov\.eg|www\.luxor\.gov\.eg|luxor\.gov\.eg|www\.minia\.gov\.eg|minia\.gov\.eg)\//.test(s.url)), r.id) // http allowed only for official governorate/MOJ-booklet/sewage hosts that serve no https
    assert.ok(r.official ? r.sources.some(s => /^official:/.test(s.kind)) : r.sources.length >= 2, r.id)
  }
})

test('offices directory: no single-source or pre-2024 unofficial rows', () => {
  for (const r of R.filter(x => !x.official)) {
    const year = Math.max(0, ...r.sources.map(s => (/^\d{4}/.test(s.checkedAt) ? +s.checkedAt.slice(0, 4) : 0)))
    assert.ok(year >= 2024, r.id)
  }
})

test('offices directory: all official tax districts, and service ids map to real services', () => {
  assert.equal(R.filter(r => r.cat === 'tax').length, 347)
  const ids = new Set(BUILTIN.map(s => s.id))
  for (const id of Object.keys(OFFICE_CATS_BY_SERVICE)) assert.ok(ids.has(id), id)
  assert.ok(!R.some(r => r.id === 'office-272'))
})

test('offices directory: every shown non-official row has two sources, both dated 2024 or later; civil and courts stay hidden; no civil hours', () => {
  for (const r of R.filter(x => !x.official && !x.hidden && !HIDDEN_OFFICE_CATS.includes(x.cat))) {
    assert.ok(r.sources.length >= 2, r.id)
    for (const s of r.sources) assert.ok(/^\d{4}/.test(s.checkedAt) && +s.checkedAt.slice(0, 4) >= 2024, r.id + ' ' + s.url)
  }
  assert.deepEqual([...HIDDEN_OFFICE_CATS].sort(), ['courts'])
  assert.ok(R.filter(r => r.cat === 'civil' && !r.hidden).every(r => r.official))
  assert.equal(R.filter(r => r.cat === 'civil' && !r.hidden).length, 25)
  assert.ok(R.filter(r => r.cat === 'civil' && r.hidden).every(r => !r.hours))
})

// Hosts that cannot serve https, with the reason recorded once rather than per row.
const HTTP_ONLY_HOSTS = [
  /^http:\/\/(www\.)?ewra\.gov\.eg\//, // water companies register, http only, expired certificate
  /^http:\/\/(www\.)?gcsdc\.com\.eg\//, // Cairo drainage, no https listener (checked 6 ديسمبر 2026)
]

test('offices directory 2026-12-01 batches: qadaya courts retired; new official cats present with unique renumbered ids', () => {
  // The courts came back on 24 December 2026, but only as the official export: 356 rows that carry the portal's
  // own coordinate and its page url. The qadaya-sourced court rows stay retired.
  assert.equal(R.filter(r => r.cat === 'courts').length, 356)
  assert.ok(R.filter(r => r.cat === 'courts').every(r => r.official && r.coordinateSourceUrl && /^https:\/\/moj\.gov\.eg\//.test(r.coordinateSourceUrl)))
  const counts = { police: 25, rta: 395, water: 153, notary: 560, health: 649, passport: 16, government: 5, insurance: 884, post: 1, school: 477 }
  for (const [cat, n] of Object.entries(counts)) {
    const rows = R.filter(r => r.cat === cat)
    assert.equal(rows.length, n, cat)
    assert.ok(rows.every(r => r.official), cat)
  }
  assert.ok(R.filter(r => r.cat === 'notary').every(r => r.note && r.note.length > 0), 'notary rows keep the 2021-lag note')
  // The official coordinate exports are part of the directory now, so the check is that every export id is in it
  // exactly once, and that the union has no duplicate at all.
  const allIds = [...R.map(r => r.id), ...OFFICIAL_COURTS.map(r => r.id), ...OFFICIAL_RTA_OFFICES.map(r => r.id)]
  assert.equal(new Set(allIds).size, R.length, 'every official export id is already in the directory, exactly once')
  // Water is the exception on purpose: its official rows are the same offices as the old rows, so the coordinate
  // moved onto the old row and the official id stays out instead of showing the same office twice.
  const dirIds = new Set(R.map(r => r.id))
  assert.ok(OFFICIAL_WATER_OFFICES.every(r => !dirIds.has(r.id)))
  for (const [label, arr, n] of [['courts', OFFICIAL_COURTS, 356], ['rta', OFFICIAL_RTA_OFFICES, 96], ['water', OFFICIAL_WATER_OFFICES, 48]]) {
    assert.equal(arr.length, n, label)
    for (const r of arr) {
      assert.ok(r.lat >= 21 && r.lat <= 32 && r.lng >= 24 && r.lng <= 37, r.id)
      // The exception is the host, not a row, and each host is listed with the reason it cannot be https.
      // Checked 6 ديسمبر 2026: ewra.gov.eg (the water companies register) publishes over http only and its
      // https certificate has expired; www.gcsdc.com.eg (Cairo drainage) has no https listener at all.
      // Every other host must be https, so a ninth row on either register passes without an edit and a new
      // http host still fails.
      assert.ok(/^https:\/\//.test(r.sourceUrl) || HTTP_ONLY_HOSTS.some(h => h.test(r.sourceUrl)), r.id)
    }
    const pins = arr.map(r => r.lat.toFixed(4) + ',' + r.lng.toFixed(4))
    assert.equal(new Set(pins).size, pins.length, 'unique pins in ' + label)
  }
  assert.equal(new Set(OFFICIAL_COURTS.map(r => r.gov)).size, 27)
})

test('offices directory: the official coordinate exports are part of the directory, not a parallel list', () => {
  const exported = [...OFFICIAL_COURTS, ...OFFICIAL_INSURANCE_OFFICES, ...OFFICIAL_TRAFFIC_UNITS, ...OFFICIAL_RTA_OFFICES]
  assert.equal(exported.length, 930)
  const byId = new Map(R.map(r => [r.id, r]))
  for (const row of exported) {
    const merged = byId.get(row.id)
    assert.ok(merged, row.id + ': the export row is missing from the directory')
    if (row.coordinatesVerified !== true) {
      // Eight water rows carry a coordinate the official export never marked verified. They are in the directory
      // without a coordinate and say so, rather than shipping a number nobody vouched for.
      assert.ok(!('lat' in merged), row.id + ': an unverified export coordinate reached the directory')
      assert.match(merged.coordinatesNote || '', /متحطش هنا/, row.id + ': unverified coordinate dropped without saying so')
      continue
    }
    assert.equal(merged.lat, row.lat, row.id + ': latitude changed on the way in')
    assert.equal(merged.lng, row.lng, row.id + ': longitude changed on the way in')
    assert.equal(merged.coordinateSourceUrl, row.coordinateSourceUrl || row.sourceUrl, row.id + ': source url changed on the way in')
  }
  // Exactly the exports carry a coordinate: no directory row picked one up from anywhere else.
  assert.equal(R.filter(r => 'lat' in r).length, 970)
  // 5,374 became 5,369 on 26 Dec 2026: the coordinate audit rejected five rows (3 civil, 2 traffic) and they were
  // deleted rather than kept with a pin nobody could vouch for. The directory is the sum of the section files.
  assert.equal(R.length, 5369)
})

test('offices directory: the water offices are one row each, and the official coordinate moved onto the old row', async () => {
  const { OFFICIAL_WATER_OFFICES } = await import('../src/data/officialOfficePlaces.js')
  const { WATER_COORDINATES } = await import('../src/data/offices/waterCoordinates.js')
  const byId = new Map(R.map(r => [r.id, r]))
  // The official water rows are not in the directory: that would be the same office twice, under two ids.
  for (const row of OFFICIAL_WATER_OFFICES) assert.ok(!byId.has(row.id), row.id + ': the duplicate water row came back')
  assert.equal(Object.keys(WATER_COORDINATES).length, 40)
  for (const [oldId, coord] of Object.entries(WATER_COORDINATES)) {
    const row = byId.get(oldId)
    assert.ok(row, oldId + ': the row that was supposed to receive the coordinate is gone')
    assert.equal(row.lat, coord.lat, oldId)
    assert.equal(row.lng, coord.lng, oldId)
    assert.ok(/^https?:\/\//.test(row.coordinateSourceUrl || ''), oldId + ': transferred coordinate without a source')
    assert.equal(row.coordinatesVerified, true, oldId)
  }
  // One row per office name in the water section: no pair of rows sharing a normalised name.
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim()
  const names = R.filter(r => r.cat === 'water').map(r => norm(r.name))
  assert.equal(new Set(names).size, names.length, 'water still holds the same office under two rows')
})
