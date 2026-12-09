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
  assert.ok(/item\.fareVerifiedAt \? item\.fare : 'السعر الحالي غير موثق/.test(ui), 'the price must be gated on the fare date')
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
  'ic_bluebus_hrg',
  'ic_bluebus_alex_hrg',
  'ic_bluebus_sohag',
  'ic_bluebus_luxor',
  'ic_bluebus_alex_cai',
  'ic_bluebus_hrg_giza',
  'ic_bluebus_qena',
  'ic_bluebus_qus',
  'ic_bluebus_alex_cairo',
])

test('the proof link is rendered, and every fare row proves itself with a page that shows the fare', () => {
  const ui = readFileSync('src/components/Transit.jsx', 'utf8')
  assert.match(ui, /data-testid="intercity-fare-source"/)
  assert.match(ui, /href=\{item\.sourceUrl\}/)
  const isSiteRoot = u => /^https?:\/\/[^/]+\/?([a-z]{2}\/?)?$/.test(u)
  const fareRows = rows.filter(r => r.fareVerifiedAt)
  assert.ok(fareRows.length > 0, 'the catalog must still carry documented fares')
  for (const row of fareRows) {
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
    assert.ok(row.fareVerifiedAt && row.sourceUrl, `${id} is allowed to prove itself but lost its fare or its proof`)
    assert.ok(!isRoot(row.url), `${id} proves itself with a site root, not a page that shows the fare`)
    assert.ok(new URL(row.url).pathname.split('/').filter(Boolean).length >= 2, `${id} proves itself with something that is not a line page: ${row.url}`)
    assert.equal(
      row.sourceUrl,
      row.url,
      `${id} now carries a separate proof link, so take it out of SAME_PAGE_PROOF_ALLOWED`,
    )
  }
})
