import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { abroadSourceRows } from '../src/utils/abroadSourceList.js'

// Two pages on one host are still two pages. The embassy rows all print a host, and the cross-checks all sit on
// emigration.gov.eg: without the rest of the address a reader cannot tell where a link goes, and twenty rows read
// as one repeated line. The tail carries the path and the query, and keeps the end of it where the EmID sits.
const page = fs.readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return '' } }
const tail = url => {
  const u = new URL(url)
  const full = decodeURIComponent(u.pathname).replace(/^\/+|\/+$/g, '') + (u.search || '')
  return !full ? '' : full.length > 34 ? '…' + full.slice(-33) : full
}

test('the row tail carries the query and keeps the end of the address', () => {
  assert.match(page, /const full = decodeURIComponent\(u\.pathname\)\.replace\(\/\^\\\/\+\|\\\/\+\$\/g, ''\) \+ \(u\.search \|\| ''\)/)
  assert.match(page, /'…' \+ full\.slice\(-33\)/)
})

test('the abroad row prints the tail beside the host, for the record and the cross-check', () => {
  // 21 Dec 2026: the gold, exchange and official-portal sections were added between abroad and transport, so the slice
  // ends at the next section rather than at transport - the rows this test is about did not change.
  const section = page.slice(page.indexOf('data-testid="sources-abroad"'), page.indexOf('data-testid="sources-official"'))
  assert.equal((section.match(/urlTail\(r\.url\)/g) || []).length, 2, 'the record page prints its tail')
  assert.equal((section.match(/urlTail\(r\.check\.url\)/g) || []).length, 2, 'the cross-check page prints its tail too')
})

test('no two embassy rows read the same', () => {
  const rows = abroadSourceRows().filter(r => r.id.startsWith('embassy-'))
  assert.ok(rows.length >= 20, 'every embassy has a row')
  const label = r => [hostOf(r.url) + (tail(r.url) ? ' · ' + tail(r.url) : ''),
    r.check?.url && r.check.url !== r.url ? hostOf(r.check.url) + ' · ' + tail(r.check.url) : ''].filter(Boolean).join(' | ')
  const seen = new Map()
  for (const r of rows) seen.set(label(r), (seen.get(label(r)) || 0) + 1)
  const dups = [...seen.entries()].filter(([, n]) => n > 1).map(([k]) => k)
  assert.deepEqual(dups, [], 'two rows look identical: ' + dups.join(' / '))
  assert.equal(seen.size, rows.length, 'every row reads differently')
})
