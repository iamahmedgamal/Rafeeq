import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'

// A fare prints only from the operator's own document, or from a staff review of that fare.
// A news article is not the operator: a fare quoted in one is a reporter's reading, not a print.
const isOperatorDocument = (url) => {
  const m = /^https?:\/\/([^/]+)/i.exec(String(url || ''))
  if (!m) return false
  return /(^|\.)gov\.eg$/i.test(m[1])
}

test('no row prints a fare that came from anything but an official document or a staff review', () => {
  const offenders = PUBLIC_BUSES.filter(row => {
    if (row.fare === undefined) return false
    if (row.fareVerifiedAt) return false
    return !isOperatorDocument(row.fareSource || row.source)
  })
  assert.deepEqual(offenders.map(row => row.id), [])
})

test('a fare taken out for its source is kept verbatim, not deleted', () => {
  const withheld = PUBLIC_BUSES.filter(row => row.fareWithheld && !row.hidden)
  // 148 were taken out; 143 have since been restored from the operator's own document, and these
  // five CTA service lines are the ones that document does not print.
  assert.equal(withheld.length, 5)
  for (const row of withheld) {
    assert.equal(row.fare, undefined, row.id)
    assert.equal(row.fareUnpublished, true, row.id)
    assert.ok(String(row.fareWithheld.fare).length > 1, row.id)
    assert.match(String(row.fareWithheld.from), /ahram|elwatan|algomhor/, row.id)
    assert.ok(String(row.fareWithheld.reason).length > 20, row.id)
  }
})

test('a restored fare prints the single value the document prints, and cites it', () => {
  const restored = PUBLIC_BUSES.filter(row => row.fareRestored)
  assert.equal(restored.length, 143)
  for (const row of restored) {
    assert.equal(row.fareSource, 'https://www.cairo.gov.eg/media/gp4d5aj2/al_nakl_al3am.pdf', row.id)
    assert.equal(row.fareSourceDocumentDate, '2026-03-12', row.id)
    // one printed value, no invented normal/air-conditioned assignment
    const amount = row.fare.split(' ')[0]
    assert.match(amount, /^(13|25)$/, row.id)
    assert.equal(/عادي|مكيف/.test(amount), false, row.id)
    assert.match(row.fare, /بلا تعيين عادي\/مكيف/, row.id)
    assert.equal(row.fareWithheld, undefined, row.id)
    assert.equal(row.fareUnpublished, undefined, row.id)
    assert.equal(row.fareRestored.from.includes('ahram'), true, row.id)
  }
  const spread = restored.reduce((acc, row) => {
    const v = row.fare.split(' ')[0]
    acc[v] = (acc[v] || 0) + 1
    return acc
  }, {})
  // the same split the document prints: 135 lines at 13 and 8 at 25
  assert.deepEqual(spread, { 13: 135, 25: 8 })
})

test('no row rests its route on a news article', () => {
  const news = PUBLIC_BUSES.filter(row => !row.hidden && /elwatannews|ahram\.org\.eg|algomhor\.com/.test(String(row.source || '')))
  assert.deepEqual(news.map(row => row.id), [])
})
