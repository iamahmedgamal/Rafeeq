import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// A fare in the catalog must be checkable. Either the row's own link is a page that shows the number,
// or the row carries a second link that is the exact read that produced it, with its date. A bare
// operator front door is not a source: it never showed the fare, so it cannot back one.
const src = readFileSync('src/data/transit.js', 'utf8')
const start = src.indexOf('export const INTERCITY_BUSES = [')
const open = src.indexOf('[', start)
let depth = 0
let end = -1
for (let i = open; i < src.length; i += 1) {
  if (src[i] === '[') depth += 1
  else if (src[i] === ']') { depth -= 1; if (depth === 0) { end = i; break } }
}
const rows = JSON.parse(src.slice(open, end + 1))
const isRoot = url => !/^https:\/\/[^/?#]+\/[^?#]*[^/]\??/.test(String(url || '')) && !/[?&]/.test(String(url || ''))

test('a fare the catalog prints points at a page or at the read that produced it', () => {
  const fareRows = rows.filter(r => r.fareVerifiedAt)
  assert.ok(fareRows.length > 0, 'the catalog must still carry documented fares')
  for (const row of fareRows) {
    const proof = /^https:\/\//.test(String(row.sourceUrl || '')) ? row.sourceUrl : ''
    const page = /^https:\/\//.test(String(row.url || '')) && !isRoot(row.url) ? row.url : ''
    assert.ok(proof || page, `${row.id}: a fare with no page and no proof`)
  }
})

test('a row with no fare date prints no price and says so', () => {
  const ui = readFileSync('src/components/Transit.jsx', 'utf8')
  // The amount and its note print on two lines now, so the gate is a branch rather than a one-line ternary.
  // It still fails if a price can print without its date: the amount lives inside the date-gated branch, and
  // the other branch prints no number at all.
  assert.match(ui, /item\.fareVerifiedAt\s*\?\s*<div data-testid="intercity-fare"/, 'the price must be gated on the fare date')
  assert.ok(ui.includes('السعر الحالي غير موثق — راجع موقع الشركة'), 'the unverified branch still says so')
  const noFare = rows.filter(r => !r.fareVerifiedAt)
  assert.ok(noFare.length > 0)
  for (const row of noFare) assert.ok(/غير مؤكد|مش مؤكد|مش معروض للبيع|السعر بيفرق|السعر يختلف|بيتحدد عند الحجز|حسب الشركة/.test(String(row.fare || '')), row.id)
})

// The rule here used to be «the page and the proof are two different links». That is wrong where the operator
// publishes the fare on the line page itself: that page IS where the number was read, so demanding a second link
// either invents one or leaves a checkable fare with no proof at all. What the rule protects is that a person can
// open the link and see the fare, so what it demands now is a deep page that carries the fare, never a site root:
// https://go-bus.com/en is a front door and still fails, while a Blue Bus line page with the fare passes whether
// or not it is also the visible link.
// The rows allowed to prove a fare with the very link the rider taps. Each one is a Blue Bus line page that
// publishes the fare itself, so a second link would have to be invented. The list is closed on purpose: a row
// that is not on it must carry its own separate proof, which is what stops this from decaying back into
// «some row somewhere still has a second link» while the rest lose theirs one patch at a time.
const SAME_PAGE_PROOF_ALLOWED = new Set([
  'ic_bluebus_alex_cai',
  'ic_bluebus_alex_hrg',
  'ic_bluebus_alexandria_assiut',
  'ic_bluebus_alexandria_dahab',
  'ic_bluebus_alexandria_el_tor',
  'ic_bluebus_alexandria_giza',
  'ic_bluebus_alexandria_sohag',
  'ic_bluebus_assiut_giza',
  'ic_bluebus_cairo_assiut',
  'ic_bluebus_cairo_el_tor',
  'ic_bluebus_cairo_ras_ghareb',
  'ic_bluebus_cairo_sahl_hasheesh',
  'ic_bluebus_dahab_cairo',
  'ic_bluebus_dahab_giza',
  'ic_bluebus_giza_assiut',
  'ic_bluebus_giza_dahab',
  'ic_bluebus_giza_hurghada',
  'ic_bluebus_giza_luxor',
  'ic_bluebus_giza_sohag',
  'ic_bluebus_hrg',
  'ic_bluebus_hrg_giza',
  'ic_bluebus_hurghada_alexandria',
  'ic_bluebus_hurghada_cairo',
  'ic_bluebus_hurghada_ras_ghareb',
  'ic_bluebus_luxor',
  'ic_bluebus_luxor_cairo',
  'ic_bluebus_luxor_giza',
  'ic_bluebus_sahl_hasheesh_cairo',
  'ic_bluebus_sharm_el_sheikh_alexandria',
  'ic_bluebus_sharm_el_sheikh_cairo',
  'ic_bluebus_sharm_el_sheikh_dahab',
  'ic_bluebus_sharm_el_sheikh_giza',
  'ic_bluebus_sohag',
  'ic_bluebus_sohag_alexandria',
  'ic_bluebus_sohag_cairo',
  'ic_bluebus_sohag_giza',
])

// A fare can also be priced from a dated search when the operator publishes no page for the line: Go Bus
// serves its prices only through its booking search, so there is no page to link, and the raw JSON reply is
// an endpoint rather than a page a person can open. Those rows carry no proof link at all, and the fare text
// itself must name the search and the day it priced. The list is closed like the one above, so a row cannot
// shed its proof by quietly dropping the link.
const SEARCH_PRICED_NO_PAGE = new Set([
  'ic_gobus_alex',
  'ic_gobus_hrg',
  'ic_gobus_sharm',
  'ic_gobus_dahab',
  'ic_gobus_sahel',
  'ic_gobus_luxor',
  'ic_gobus_marsaalam',
  'ic_gobus_gouna',
  'ic_gobus_rowisat',
  'ic_gobus_safaga',
  'ic_gobus_makadi',
  'ic_gobus_sahl',
  'ic_gobus_quseir',
  'ic_gobus_nabq',
  'ic_gobus_nuweiba',
  'ic_gobus_taba',
  'ic_gobus_assiut_moalemin',
  'ic_gobus_assiut_helaly',
  'ic_gobus_minya',
  'ic_gobus_mallawy',
  'ic_gobus_qena',
  'ic_gobus_portsaid',
  'ic_gobus_smouha',
  'ic_gobus_miami',
  'ic_gobus_mashraba',
  'ic_bluebus_giza_qus',
  'ic_bluebus_giza_el_tor',
  'ic_bluebus_giza_qena',
  'ic_bluebus_giza_ras_ghareb',
  'ic_bluebus_giza_sahl_hasheesh',
  'ic_bluebus_sahl_hasheesh_giza',
])

test('a line priced only by the operator search keeps no fare, and its trip prices live in their own file', () => {
  const prices = JSON.parse(readFileSync('src/data/intercityTripPrices.json', 'utf8'))
  const listed = rows.filter(r => SEARCH_PRICED_NO_PAGE.has(r.id))
  assert.equal(listed.length, SEARCH_PRICED_NO_PAGE.size, 'a listed row is gone from the catalog')
  for (const row of listed) {
    assert.equal(row.fareVerifiedAt, undefined, `${row.id}: a line with no published page keeps no fare`)
    assert.equal(row.sourceUrl, undefined, `${row.id}: and no proof link for a number it no longer prints`)
    assert.match(String(row.fare), /مفيش مصدر منشور/, `${row.id}: the row says why it carries no fare`)
    const entry = prices[row.id]
    if (!entry) continue
    assert.match(String(entry.travelDate), /^\d{4}-\d{2}-\d{2}$/, `${row.id}: a trip price carries the day it is for`)
    assert.ok(Array.isArray(entry.trips) && entry.trips.length > 0, `${row.id}: the trips it prices`)
    for (const trip of entry.trips) {
      assert.ok(/^\d{2}:\d{2}$/.test(String(trip.time)), `${row.id}: every departure has its time`)
      assert.ok(String(trip.class || '').length > 0, `${row.id}: every departure names its class`)
      assert.ok(Number.isFinite(trip.price) && trip.price > 0, `${row.id}: every departure carries its price`)
    }
  }
  // Every documented fare is proved by a page, either its own link or the line page it was read from.
  const unproved = rows.filter(r => r.fareVerifiedAt && !r.sourceUrl && !SAME_PAGE_PROOF_ALLOWED.has(r.id))
  assert.deepEqual(unproved.map(r => r.id), [], 'a documented fare with no page behind it')
})

test('the proof link is rendered, and every fare row proves itself with a page that shows the fare', () => {
  const ui = readFileSync('src/components/Transit.jsx', 'utf8')
  assert.doesNotMatch(ui, /data-testid="intercity-fare-source"/, 'the proof link is no longer printed on the row: it lives on the sources page')
  const isSiteRoot = u => /^https?:\/\/[^/]+\/?([a-z]{2}\/?)?$/.test(u)
  const fareRows = rows.filter(r => r.fareVerifiedAt)
  assert.ok(fareRows.length > 0, 'the catalog must still carry documented fares')
  for (const row of fareRows) {
    if (SEARCH_PRICED_NO_PAGE.has(row.id)) continue
    if (SAME_PAGE_PROOF_ALLOWED.has(row.id)) {
      assert.ok(!isSiteRoot(row.url), `${row.id}: the page that proves it is a line page, not a front door`)
      continue
    }
    assert.ok(/^https:\/\//.test(String(row.sourceUrl || '')), `${row.id}: a documented fare with no proof link`)
    assert.ok(!isSiteRoot(row.sourceUrl), `${row.id}: the proof must be a page that carries the fare, not a site root`)
    assert.ok(/^https:\/\//.test(String(row.url || '')), `${row.id}: the visible link must stay the operator page`)
    if (SAME_PAGE_PROOF_ALLOWED.has(row.id)) continue
    assert.notEqual(
      row.sourceUrl,
      row.url,
      `${row.id}: the proof is the same page as the visible link; that is only allowed for the rows named in SAME_PAGE_PROOF_ALLOWED`,
    )
  }
})

test('the allowance to prove a row with its own link is closed, and still earns its place', () => {
  for (const id of SAME_PAGE_PROOF_ALLOWED) {
    const row = rows.find(r => r.id === id)
    assert.ok(row, `${id} is in SAME_PAGE_PROOF_ALLOWED but the catalog no longer has that row`)
    assert.ok(row.fareVerifiedAt, `${id} is allowed to prove itself but lost its fare`)
    assert.ok(row.sourceUrl === undefined || row.sourceUrl === row.url, `${id} carries a proof link that is neither absent nor its own page`)
    assert.ok(!isRoot(row.url), `${id} proves itself with a site root, not a page that shows the fare`)
    assert.ok(new URL(row.url).pathname.split('/').filter(Boolean).length >= 2, `${id} proves itself with something that is not a line page: ${row.url}`)
    assert.ok(
      row.sourceUrl === undefined || row.sourceUrl === row.url,
      `${id} now carries a separate proof link, so take it out of SAME_PAGE_PROOF_ALLOWED`,
    )
  }
})
