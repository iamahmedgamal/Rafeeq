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
  assert.equal(rows.length, 32)
  assert.equal(rows.filter(r => r.id.startsWith('guide-')).length, 10, 'eight summaries, ten official pages')
  assert.equal(rows.filter(r => r.id.startsWith('embassy-')).length, 20)
  assert.ok(rows.filter(r => r.id.startsWith('embassy-')).every(r => r.url && r.read === EMBASSY_CHECKED_AT))
  assert.equal(row('meta').read, ABROAD_META.verifiedAt)
  assert.equal(row('prayer').read, '', 'a live API has no reading day')
})

test('every consular summary points at an official page, and one that has none says so', () => {
  const guide = rows.filter(r => r.id.startsWith('guide-'))
  assert.equal(guide.filter(r => r.url).length, 10)
  assert.ok(guide.every(r => r.url.startsWith('https://')))
  assert.ok(guide.every(r => r.read === '2026-12-09'), 'the day each page was read')
  assert.equal(guide.filter(r => r.none).length, 0, 'no summary is left without a source')
  assert.ok(guide.some(r => r.url.includes('/Details/73')), 'passport')
  assert.ok(guide.some(r => r.url.includes('/Details/75')), 'powers of attorney')
  assert.ok(guide.some(r => r.url.includes('/Details/77')), 'attestation')
  assert.ok(guide.some(r => r.url.includes('/Details/86')), 'criminal record')
  assert.ok(guide.some(r => r.url.includes('/Details/65')), 'birth certificate')
  assert.ok(guide.some(r => r.url.includes('tagneedinit.gov.eg')), 'military status')
})

test('the page prints a missing day as missing', () => {
  assert.ok(page.includes('data-testid="sources-abroad"'))
  assert.ok(page.includes("'مفيش تاريخ قراءة'"))
  assert.ok(!/20\d\d-\d\d-\d\d/.test(page))
})
