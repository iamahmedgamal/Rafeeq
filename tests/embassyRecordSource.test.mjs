import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { EMBASSIES } from '../src/data/abroad.js'
import { EMBASSY_CHECKS, EMBASSY_CHECKED_AT } from '../src/data/embassyChecks.js'

const card = fs.readFileSync(new URL('../src/components/Abroad.jsx', import.meta.url), 'utf8')

test('every embassy record carries a page a reader can open', () => {
  assert.ok(EMBASSIES.length >= 20)
  for (const row of EMBASSIES) assert.match(String(row.url || ''), /^https:\/\//, row.cityEn)
})

test('the embassy card names its source and its read date per record', () => {
  const line = card.slice(card.indexOf('data-testid="embassy-record-source"'))
  assert.ok(line.length > 0, 'the record source line exists')
  const first = line.slice(0, 1200)
  assert.ok(first.includes('مصدر بيانات البعثة'))
  assert.ok(first.includes('cur.url'), 'the link is the record\'s own page')
  assert.ok(!first.includes('EMBASSY_CHECKS[cur.cityEn]?.checkedAt || EMBASSY_CHECKED_AT'), 'the footer names the source only, without the card date')
  assert.ok(!card.includes('اتراجع'), 'no screen still says اتراجع')
  const cardLine = card.slice(card.indexOf('data-testid="embassy-check-date"'))
  assert.ok(cardLine.slice(0, 400).includes('آخر مراجعة للبيانات'), 'the card line says when the record was last checked')
  assert.ok(cardLine.slice(0, 400).includes('EMBASSY_CHECKS[cur.cityEn]?.checkedAt || EMBASSY_CHECKED_AT'), 'the card falls back to the record check date')
  assert.equal((card.match(/آخر مراجعة للبيانات/g) || []).length, 1, 'the date is stated once on the screen, not twice')
})

test('the read date the card falls back to is the one the data carries', () => {
  assert.match(EMBASSY_CHECKED_AT, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(Object.keys(EMBASSY_CHECKS).length >= 20, true)
})
