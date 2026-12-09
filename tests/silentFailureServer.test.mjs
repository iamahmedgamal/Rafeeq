import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { parseSummary } from '../src/admin/summaryModel.js'
import { cachedSeriesInfo } from '../src/admin/chartSeries.js'

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('the catalog sync answers a failure when its audit line was not written', () => {
  const source = read('server/_officesCatalog.js')
  const audit = source.indexOf("addDocument(base, headers, 'auditLog'")
  assert.ok(audit > 0)
  const after = source.slice(audit, audit + 1400)
  assert.match(after, /return res\.status\(500\)\.json\(\{ error: 'السجلات اتكتبت، وسجل التدقيق ما اتكتبش/)
  assert.doesNotMatch(source, /staleNotDeleted: plan\.stale\.length\s*\}\)\s*\} catch \{\}/)
})

test('a series read that failed is not reported as a series that was never stored', () => {
  const source = read('server/_statsSnapshot.js')
  assert.match(source, /seriesState = 'unreadable'/)
  assert.match(source, /res\.status\(200\)\.json\(\{ ok: true, live: true, asOf, seriesState,/)
  assert.match(read('src/admin/summaryModel.js'), /raw\.seriesState === 'unreadable' \|\| raw\.seriesUnreadable === true\) out\.seriesUnreadable = true/)
  assert.match(read('src/admin/chartSeries.js'), /unreadable: true/)
  assert.match(read('src/admin/AdminOverview.jsx'), /storedSeries\?\.unreadable &&/)
})

test('the dashboard reads the flag end to end', () => {
  const stored = parseSummary({ live: true, asOf: Date.now(), summary: { usersTotal: 10, ok: { usersTotal: true }, seriesState: 'unreadable' } })
  assert.equal(stored.seriesUnreadable, true)
  assert.equal(stored.series, undefined)
  const withSeries = parseSummary({ live: true, asOf: Date.now(), seriesState: 'stored', summary: { series: [{ date: '2026-12-08', events: 3, firstOpens: 2 }] } })
  assert.equal(withSeries.seriesUnreadable, undefined)
  assert.equal(withSeries.series.length, 1)
  const storage = { getItem: () => JSON.stringify({ asOf: Date.now(), seriesState: 'unreadable' }) }
  assert.equal(cachedSeriesInfo(storage)?.unreadable, true)
  assert.equal(cachedSeriesInfo({ getItem: () => JSON.stringify({ asOf: Date.now() }) }), null)
})

test('a hijri month saved without its audit line is not reported as a clean save', () => {
  const store = read('server/_hijriMonthsStore.js')
  assert.match(store, /const written = await fetch\(`\$\{fs\.base\}:commit`/)
  assert.match(store, /auditFailed = !\(written && written\.ok\)/)
  assert.match(store, /updatedAt: value\.updatedAt, auditFailed \}/)
  // Every caller of the save answers a failure instead of ok:true when the record is missing.
  const api = read('server/_hijriMonthsApi.js')
  assert.equal((api.match(/if \(saved\.auditFailed\) return res\.status\(500\)/g) || []).length, 2)
  assert.match(api, /if \(auditFailed\) return res\.status\(500\)/)
  assert.match(api, /auditFailed = saved\.ok && saved\.auditFailed === true/)
})
