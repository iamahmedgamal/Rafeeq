import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES, MICROBUS_HUBS } from '../src/data/transit.js'

// The repo's rule for an unsourced row is hide, not delete: the row stays in the bundle with its
// fields, the app leaves it out of the list, and it comes back the day a source confirms it. This
// is the same mechanism tests/transitBusDuplicate.test.mjs uses for route 1122.
test('route 1122: the official row is visible, the unsourced duplicate is hidden', () => {
  const official = PUBLIC_BUSES.find(r => r.id === 'pubbus_061')
  const duplicate = PUBLIC_BUSES.find(r => r.id === 'pubbus_077')
  assert.ok(official && !official.hidden)
  assert.ok(duplicate && duplicate.hidden === true)
  assert.ok(official.route.includes('التجمع الثالث'))
  assert.ok(duplicate.route.includes('المظلات'))
})

test('every row hidden for want of a source keeps its fields and its withheld fare', () => {
  const hidden = PUBLIC_BUSES.filter(r => r.hidden)
  const withWithheld = hidden.filter(r => r.fareWithheld)
  console.log(`hidden=${hidden.length} withWithheldFare=${withWithheld.length}`)
  for (const row of withWithheld) {
    assert.ok(String(row.fareWithheld.fare || '').length > 0, `${row.id} withheld nothing`)
    assert.ok(String(row.fareWithheld.from || '').length > 0, `${row.id} withheld without provenance`)
    assert.ok(row.hiddenSourceReason, `${row.id} lost the reason it was hidden`)
  }
})

test('no hidden row is a Giza row carrying a fare', () => {
  const bad = PUBLIC_BUSES.filter(r => r.hidden && /^giza_/.test(r.id))
  assert.equal(bad.length, 0)
})

test('a hidden row prints no amount anywhere, not just in its fare field', () => {
  // An amount is a number and a currency word: «13 ج», «13 جنيه», «13 ج.م». A bare «ج» that opens an Arabic
  // word is a place name, not money — «707 جاردينيا سيتي» is Gardenia City on line 707, and reading it as a
  // price hid a real leak behind a false one.
  const price = /\d+\s*(?:جنيه|ج\.م|ج(?![\u0621-\u064A]))/
  const leaks = PUBLIC_BUSES.filter(r => r.hidden).filter(r => price.test(JSON.stringify({
    route: r.route, no: r.no, from: r.from, to: r.to, note: r.note,
    hiddenReason: r.hiddenReason, hiddenSourceReason: r.hiddenSourceReason, fare: r.fare,
  })))
  console.log(`hidden=${PUBLIC_BUSES.filter(r => r.hidden).length} priceLeaks=${leaks.length}`)
  assert.deepEqual(leaks.map(r => r.id), [])
  for (const r of PUBLIC_BUSES.filter(x => x.hidden)) assert.equal(r.fare, undefined, `${r.id} keeps a fare field`)
})

test('no hub points at a hidden row', () => {
  const hidden = PUBLIC_BUSES.filter(r => r.hidden)
  const ids = hidden.map(r => r.id)
  const numbers = hidden.map(r => String(r.no).match(/\d{3,4}/)).filter(Boolean).map(m => m[0])
  const hits = []
  for (const hub of MICROBUS_HUBS) {
    // only the hub's own text, never its coordinates
    const text = [hub.hub, hub.note, hub.fare, ...(hub.routes || []), hub.verification && hub.verification.detail].join(' ')
    for (const id of ids) if (text.includes(id)) hits.push(`${hub.id}->${id}`)
    for (const n of numbers) if (new RegExp(`(^|\\D)${n}(\\D|$)`).test(text)) hits.push(`${hub.id}->no:${n}`)
  }
  console.log(`hubReferencesToHidden=${hits.length}${hits.length ? ' ' + hits.join(',') : ''}`)
  assert.deepEqual(hits, [])
})
