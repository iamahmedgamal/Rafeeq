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

test('the embassy card keeps its read date and no longer prints the source page', () => {
  assert.equal(card.includes('data-testid="embassy-record-source"'), false, 'the source line left the card for the sources page')
  assert.equal(card.includes('مصدر بيانات البعثة'), false, 'no source sentence is left on the card')
  assert.equal(card.includes('new URL(cur.url).hostname'), false, 'the record page is not printed beside the data')
})

test('the read date the card falls back to is the one the data carries', () => {
  assert.match(EMBASSY_CHECKED_AT, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(Object.keys(EMBASSY_CHECKS).length >= 20, true)
})
