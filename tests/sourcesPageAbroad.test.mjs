import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { abroadSourceRows } from '../src/utils/abroadSourceList.js'
import { ABROAD_META } from '../src/data/abroad.js'
import { EMBASSY_CHECKED_AT } from '../src/data/embassyChecks.js'

// Ahmed, 9 Dec: every source on the one page. Egyptians abroad: the general source, the prayer API, the 20 missions
// with the page and the day each was read, and the consular guide, which holds no source and says so.
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const rows = abroadSourceRows()
const row = id => rows.find(r => r.id === id)

test('the abroad rows are pinned to the data', () => {
  assert.equal(rows.length, 23)
  assert.equal(rows.filter(r => r.id.startsWith('embassy-')).length, 20)
  assert.ok(rows.filter(r => r.id.startsWith('embassy-')).every(r => r.url && r.read === EMBASSY_CHECKED_AT))
  assert.equal(row('meta').read, ABROAD_META.verifiedAt)
  assert.equal(row('prayer').read, '', 'a live API has no reading day')
})

test('the consular guide holds no source and the page says so instead of inventing one', () => {
  assert.equal(row('consular-guide').none, true)
  assert.equal(row('consular-guide').text, 'مفيش مصدر مسجل')
  assert.equal(row('consular-guide').url, '')
})

test('the page prints a missing day as missing', () => {
  assert.ok(page.includes('data-testid="sources-abroad"'))
  assert.ok(page.includes("'مفيش تاريخ قراءة'"))
  assert.ok(!/20\d\d-\d\d-\d\d/.test(page))
})
