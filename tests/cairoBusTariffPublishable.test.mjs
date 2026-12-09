// The dashboard edits a fare, the gate checks it, the review shows it, and then the server has to accept the kind.
// It did not: publish_settings only knew transitFares, so every cairo bus tariff publish answered «طلب النشر غير
// صالح.» and the editor could never publish anything. These two hold the kind on both halves of the server path.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validatePublication } from '../server/_publishedSettings.js'
import { CAIRO_BUS_TARIFF_LINES } from '../src/data/cairoBusTariffLines.js'

const row = { key: CAIRO_BUS_TARIFF_LINES[0].id, fare: '30', source: 'https://www.cairo.gov.eg/media/fares-2027.pdf', checkedAt: '2026-12-08' }

test('the publication validator accepts a cairo bus tariff', () => {
  const value = validatePublication('cairoBusTariff', { table: 'cairoBusTariff', rows: [row] })
  assert.ok(value, 'the server validator must know this kind, or the publish is refused after the review')
  assert.equal(value.table, 'cairoBusTariff')
  assert.equal(value.rows.length, 1)
  assert.equal(value.rows[0].fare, '30')
})

test('publish_settings allows the cairo bus tariff kind', () => {
  const src = readFileSync(new URL('../server/_publishedSettings.js', import.meta.url), 'utf8')
  const line = src.split('\n').find(text => text.includes('includes(kind)'))
  assert.ok(line, 'the publication kind whitelist is still where it was')
  assert.match(line, /cairoBusTariff/, 'cairoBusTariff must sit in the same whitelist as transitFares')
  assert.match(line, /\|\|kind==='transitFares'\)/, 'and transitFares must stay in it')
})
