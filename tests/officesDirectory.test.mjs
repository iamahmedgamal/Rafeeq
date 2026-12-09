import test from 'node:test'
import assert from 'node:assert/strict'
import { OFFICES_DIRECTORY as R } from '../src/data/officesDirectory.js'
import { OFFICIAL_COURTS, OFFICIAL_RTA_OFFICES, OFFICIAL_WATER_OFFICES } from '../src/data/officialOfficePlaces.js'
import { OFFICE_CATS_BY_SERVICE, HIDDEN_OFFICE_CATS } from '../src/utils/officeCats.js'
import { BUILTIN } from '../src/data/services.js'

test('offices directory: unique ids, no coordinates, every row has a dated or official source', () => {
  assert.equal(new Set(R.map(r => r.id)).size, R.length)
  // A row that can appear in the directory must carry a group. A row in a category no service mounts (health,
  // electricity, courts) may carry none, and a group is never an empty string or a placeholder word.
  const renders = r => !r.hidden && ['civil', 'traffic', 'tax'].includes(r.cat)
  for (const r of R) {
    assert.ok(r.name, r.id)
    assert.ok(r.group === null || (typeof r.group === 'string' && r.group.trim() !== ''), r.id + ': group is neither a name nor null')
    assert.ok(!renders(r) || !!r.group, r.id + ': a row the directory can render needs its group')
    assert.ok(!('lat' in r) && !('lng' in r), r.id)
    assert.ok(r.sources.length >= 1 && r.sources.every(s => /^https:\/\//.test(s.url) || /^http:\/\/(www\.giza\.gov\.eg|www\.gcsdc\.com\.eg|www\.alexandria\.gov\.eg|www\.northsinai\.gov\.eg|www\.sharkia\.gov\.eg|www\.sohag\.gov\.eg|www\.qaliobia\.gov\.eg|www\.luxor\.gov\.eg|luxor\.gov\.eg|www\.minia\.gov\.eg|minia\.gov\.eg)\//.test(s.url)), r.id) // http allowed only for official governorate/MOJ-booklet/sewage hosts that serve no https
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
  assert.equal(R.filter(r => r.cat === 'courts').length, 0)
  const counts = { police: 25, rta: 299, water: 153, notary: 560, health: 649, passport: 16, government: 5, insurance: 575, post: 1, school: 477 }
  for (const [cat, n] of Object.entries(counts)) {
    const rows = R.filter(r => r.cat === cat)
    assert.equal(rows.length, n, cat)
    assert.ok(rows.every(r => r.official), cat)
  }
  assert.ok(R.filter(r => r.cat === 'notary').every(r => r.note && r.note.length > 0), 'notary rows keep the 2021-lag note')
  const allIds = [...R.map(r => r.id), ...OFFICIAL_COURTS.map(r => r.id), ...OFFICIAL_RTA_OFFICES.map(r => r.id), ...OFFICIAL_WATER_OFFICES.map(r => r.id)]
  assert.equal(new Set(allIds).size, allIds.length, 'unique ids across directory and official coordinate exports')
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
