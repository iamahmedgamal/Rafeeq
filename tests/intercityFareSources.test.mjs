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
test('the proof link is rendered, and the proof is a deep page that carries the fare', () => {
  const ui = readFileSync('src/components/Transit.jsx', 'utf8')
  assert.match(ui, /data-testid="intercity-fare-source"/)
  assert.match(ui, /href=\{item\.sourceUrl\}/)
  const withProof = rows.filter(r => r.fareVerifiedAt && r.sourceUrl)
  assert.ok(withProof.length > 0, 'the second link must be in use, not just supported')
  const isSiteRoot = u => /^https?:\/\/[^/]+\/?([a-z]{2}\/?)?$/.test(u)
  assert.ok(withProof.some(r => r.sourceUrl !== r.url), 'at least one row still carries a separate proof link')
  for (const row of withProof) {
    assert.ok(/^https:\/\//.test(row.url), `${row.id}: the visible link must stay the operator page`)
    assert.ok(!isSiteRoot(row.sourceUrl), `${row.id}: the proof must be a page that carries the fare, not a site root`)
  }
})
