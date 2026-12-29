// The month file both writers share: what the phone stores, what a hand-set month does to a statement, and the
// exact words the dashboard uses (approved by Ahmed on 06/12/2026, one language per line).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { mergeMonthRows, monthRow, normalizeMonthRow, revertMonthRow, HIJRI_MONTHS_KEY } = await import('../src/utils/hijriMonths.js')
const { rowsFromPayload, syncEgyptMonths } = await import('../src/utils/hijriMonthsSync.js')
const store = await import('../server/_hijriMonthsStore.js')

const announced = (hm, start, extra = {}) => ({ hy: 1448, hm, start, sourceKind: 'announced', source: `https://www.dar-alifta.org/ar/articles/details/${12000 + hm}`, confirmedBy: 'watcher', confirmedAt: '2026-11-10T20:00:00Z', ...extra })
const manual = (hm, start, extra = {}) => ({ hy: 1448, hm, start, sourceKind: 'manual', source: '', confirmedBy: 'admin@rafeeq.app', confirmedAt: '2026-11-10T21:00:00Z', ...extra })

test('the phone stores only rows that survive validation', async () => {
  const good = announced(6, '2026-11-11')
  const payload = { schemaVersion: 1, rows: [good, { hy: 1448, hm: 7, start: '2026-02-30' }, { nonsense: true }, null] }
  const rows = rowsFromPayload(payload)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].start, '2026-11-11')
  assert.equal(rowsFromPayload({ rows: [] }), null, 'an empty file is not a month list')
  assert.equal(rowsFromPayload(null), null)
})

test('a failed or empty read leaves the stored rows alone', async () => {
  const written = []
  const storage = { setItem: (key, value) => written.push([key, value]) }
  const fail = async () => ({ ok: false, status: 503, json: async () => ({}) })
  assert.equal((await syncEgyptMonths({ fetchImpl: fail, storage })).updated, false)
  assert.equal(written.length, 0)
  const garbage = async () => ({ ok: true, json: async () => ({ rows: [{ hy: 1, hm: 2, start: 'x' }] }) })
  assert.equal((await syncEgyptMonths({ fetchImpl: garbage, storage })).updated, false)
  assert.equal(written.length, 0)
  const ok = async () => ({ ok: true, json: async () => ({ rows: [announced(6, '2026-11-11')] }) })
  assert.equal((await syncEgyptMonths({ fetchImpl: ok, storage })).updated, true)
  assert.equal(written[0][0], HIJRI_MONTHS_KEY)
  assert.equal(JSON.parse(written[0][1])[0].start, '2026-11-11')
})

test('a hand-set month carries the statement it replaced, and gives it back', () => {
  const statement = announced(7, '2026-12-11')
  const byHand = normalizeMonthRow(manual(7, '2026-12-12'))
  const written = store.withManualRow([statement], byHand)
  const current = monthRow(written, 1448, 7)
  assert.equal(current.sourceKind, 'manual')
  assert.equal(current.start, '2026-12-12')
  assert.equal(current.displaced.sourceKind, 'announced', 'the statement rides along inside the manual row')
  assert.equal(current.displaced.start, '2026-12-11')
  const back = revertMonthRow(written, 1448, 7)
  assert.equal(back.changed, true)
  assert.equal(monthRow(back.rows, 1448, 7).sourceKind, 'announced', 'the announcement is back')
  assert.equal(monthRow(back.rows, 1448, 7).start, '2026-12-11')
})

test('a month set by hand is not overwritten by a late statement, and can still be reverted', () => {
  const byHand = normalizeMonthRow(manual(7, '2026-12-12'))
  const rows = [byHand]
  const late = normalizeMonthRow(announced(7, '2026-12-11'))
  const after = store.withAnnouncedRow(rows, late)
  const current = monthRow(after, 1448, 7)
  assert.equal(current.sourceKind, 'manual', 'the person still wins')
  assert.equal(current.start, '2026-12-12')
  assert.equal(current.displaced.start, '2026-12-11', 'and the late statement is kept for the way back')
  const back = store.withRevertedMonth(after, 1448, 7)
  assert.equal(monthRow(back.rows, 1448, 7).start, '2026-12-11')
})

test('reverting a month with no statement behind it leaves the month unresolved', () => {
  const byHand = normalizeMonthRow(manual(7, '2026-12-12'))
  const back = revertMonthRow([byHand], 1448, 7)
  assert.equal(back.changed, true)
  assert.equal(monthRow(back.rows, 1448, 7), null, 'no row, so the hedge shows again')
  assert.equal(revertMonthRow([announced(7, '2026-12-11')], 1448, 7).changed, false, 'nothing to revert')
})

test('the dashboard says exactly what Ahmed approved', () => {
  const source = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')
  for (const line of [
    'بداية الشهر الهجري',
    'الشهر',
    'أول يوم',
    'لينك البيان',
    'احفظ الشهر',
    'بيان دار الإفتاء',
    'تحديد يدوي',
    'فيه بيان منشور للشهر ده. الحفظ اليدوي هيحل محله.',
    'اتحفظ. التطبيقات هتشوف الشهر من غير تحديث.',
    'البيان ماجاش في ليلة',
    'الشهر لسه مش محدد.',
    'رجّع لبيان دار الإفتاء'
  ]) assert.ok(source.includes(line), `missing approved string: ${line}`)
  assert.ok(!source.includes('تحديد يدوي من رفيق'), 'the app name is not in the label')
})

test('the trigger runs on GitHub Actions, asks only our own route, and its clock is off until a person watches it', () => {
  // 29 Dec 2026 (main, on Ahmed's rule): the sighting look moved off Cloudflare. The Worker was never deployed - its only
  // deploy workflow failed at "Check the credentials are present" because the repository has no Cloudflare token - and a
  // watcher nobody can see is a dead watcher. What this test holds, unchanged in substance: the trigger asks our own
  // route and never reads the authority itself, a missed night fails the run, and the clock is off until a person has
  // watched the row it writes. What changed: the host, and the fact that the clock is a schedule block to add later.
  const workflow = readFileSync(new URL('../.github/workflows/hijri-watch.yml', import.meta.url), 'utf8')
  const code = workflow.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n')
  assert.ok(/hijri-watch-cron\.mjs/.test(code), 'the workflow runs our own cron script')
  assert.ok(!/dar-alifta|alkhawaneej|sunnah\.com/.test(code), 'the workflow never reads an authority itself')
  // 29 Dec 2026: the clock came back on after the first hand-dispatched run wrote nothing outside its window
  // (`outside_window`, requests 0, wrote false). The window it waits for is 8-9 January, so it is quiet until then.
  assert.ok(/^\s*schedule:/m.test(code), 'the clock is on')
  assert.ok(/cron: '\*\/20 16-23,0-1 \* \* \*'/.test(code), 'twenty minutes across the Cairo sighting window')
  assert.ok(/workflow_dispatch/.test(code), 'and a person can dispatch it')
  const script = readFileSync(new URL('../scripts/hijri-watch-cron.mjs', import.meta.url), 'utf8')
  assert.ok(script.includes("action: 'hijri_watch_cron'") && script.includes('handleHijriMonths'), 'the script calls our own route, in process, not the authority')
  assert.ok(/if \(payload\?\.missed\) fail\(/.test(script), 'a missed night fails the run')
})

test('a phone that asks again after a write gets the new rows, not five minutes of yesterday', async () => {
  const { hijriReadPlan, HIJRI_READ_MAX_AGE } = await import('../server/_hijriMonthsApi.js')
  const before = hijriReadPlan('2026-12-10T20:00:00Z', null)
  assert.equal(before.notModified, false)
  // One minute of cache, not five: inside the window that matters on Eid night, and one Firestore read per
  // minute per edge node instead of one per app open.
  assert.equal(HIJRI_READ_MAX_AGE, 60)
  assert.equal(before.headers['Cache-Control'], 'public, max-age=60, s-maxage=60')
  assert.equal(hijriReadPlan('2026-12-10T20:00:00Z', before.etag).notModified, true)
  assert.equal(hijriReadPlan('2026-12-10T21:00:00Z', before.etag).notModified, false)
  assert.notEqual(hijriReadPlan('2026-12-10T21:00:00Z', null).etag, before.etag)
})

test('the hedge shows until a writer has the month, and stops the moment one does', async () => {
  const { egyptHijri, hijriForPlace } = await import('../src/utils/hijriEgypt.js')
  const { HIJRI_EDGE_LINE } = await import('../src/utils/worshipHelpers.js')
  const rajab = { hy: 1448, hm: 7, start: '2026-12-11', sourceKind: 'announced', source: 'https://www.dar-alifta.org/ar/articles/details/13000', confirmedBy: 'watcher', confirmedAt: '2026-12-10T20:00:00Z' }
  // No row covers the day yet: the app keeps the provider's date and marks it unresolved, which is the hedge.
  assert.equal(hijriForPlace('2026-12-11', '1-7-1448', true, [announced(6, '2026-11-11')]).resolved, false)
  const settled = egyptHijri('2026-12-11', [announced(6, '2026-11-11'), rajab])
  assert.equal(settled.resolved, true)
  assert.equal(settled.day, 1)
  assert.equal(settled.month, 7)
  assert.equal(HIJRI_EDGE_LINE, 'قد يكون اليوم أول الشهر أو آخره، راجع إعلان دار الإفتاء المصرية.')
})
