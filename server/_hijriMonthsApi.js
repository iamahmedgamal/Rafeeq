// The month file over HTTP, on the existing account function (the plan allows twelve functions and they are all
// taken). Four things live here and nothing else does:
//
//   GET  ?action=hijri_months          the rows every phone reads — public, cached for five minutes
//   POST  action=hijri_watch_cron      the scheduled look at Dar al-Ifta — CRON_SECRET only
//   POST  action=hijri_month_save      set a month by hand — staff with the settings permission
//   POST  action=hijri_month_revert    give a month back to the announcement — same staff permission
import { applyCors } from './_cors.js'
import { requireStaff } from './_auth.js'
import { normalizeMonthRow } from '../src/utils/hijriMonths.js'
import { missedNight, readStatement } from './_hijriStatementWatch.js'
import { manualRowBlocked, readMonthDocument, readWatchState, saveMonthRows, saveWatchState, withAnnouncedRow, withManualRow, withRevertedMonth } from './_hijriMonthsStore.js'

const MAX_ROWS = 60

// fetchPage is a seam for tests only: the route passes nothing and the reader reads the real authority.
async function watch(req, res, fetchPage) {
  res.setHeader('Cache-Control', 'no-store')
  const secret = process.env.CRON_SECRET
  if (req.method !== 'POST' || !secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'auth' })
  const months = await readMonthDocument()
  if (!months.available) return res.status(503).json({ error: 'store_unavailable', code: 'store_unavailable' })
  const watchState = await readWatchState()
  // The panel owns the switch. A paused watcher answers honestly instead of looking like a silent failure.
  if (watchState.state && watchState.state.enabled === false) {
    return res.status(200).json({ skipped: true, reason: 'paused', note: 'الفحص متوقف من الداشبورد.', missed: null })
  }
  const now = Date.now()
  const look = await readStatement({ now, state: watchState.state, rows: months.rows, ...(fetchPage ? { fetchPage } : {}) })
  const next = { ...watchState.state }
  if (look.checked) next.lastCheckMs = now
  if (look.lastSeenId) next.lastSeenId = look.lastSeenId
  let wrote = false
  let conflict = false
  let auditFailed = false
  if (look.reason === 'confirmed') {
    const row = normalizeMonthRow({
      hy: look.parsed.hy, hm: look.parsed.hm, start: look.parsed.start, monthName: look.parsed.monthName,
      source: look.url, sourceKind: 'announced', confirmedBy: 'watcher', confirmedAt: new Date(now).toISOString()
    })
    if (row) {
      const saved = await saveMonthRows(withAnnouncedRow(months.rows, row), months.revision, { by: 'watcher', action: 'hijri_month_announced' })
      wrote = saved.ok
      conflict = !saved.ok
      auditFailed = saved.ok && saved.auditFailed === true
    }
  }
  // A night that ends with the month still missing is reported the same night, once, and shown in the dashboard.
  const missed = missedNight(now, next, months.rows)
  if (missed) {
    next.missedReportedFor = missed.key
    next.missed = { hy: missed.hy, hm: missed.hm, night: missed.days[0], closedAt: missed.closedAt }
  }
  // The last run is written whatever it found, so the screen can say when the watcher last looked instead of
  // leaving the owner to guess from a missed night.
  next.lastRunAt = new Date(now).toISOString()
  next.lastRunReason = look.reason || null
  // The state the run read is the state it writes against: a pause written from the panel mid-run wins, and this
  // run's memory is dropped rather than overwriting it.
  // 29 Dec 2026 (main): this write's result was ignored. If it failed, `lastCheckMs` never moved, so the `too_soon` guard
  // never fired again and the run answered 200 green - a heartbeat written on paper and absent in fact. The result is
  // published now, and a failed write is a 500: a run that cannot say it happened did not happen. `wrote`/`conflict`
  // still travel, because the month may have landed even when the state did not.
  //
  // The rule this is the first instance of: every `await` of a state write publishes its result or throws. A write that
  // fails in silence is a dead guard, and the guard it kills is always the one nobody is watching.
  const stateSaved = await saveWatchState(next, watchState.revision)
  if (!stateSaved.ok) {
    return res.status(500).json({
      error: 'الفحص اتعمل، وحالة النبض ما اتكتبتش. الحارس بتاع «قريب أوي» هيشتغل بذاكرة قديمة لحد ما الكتابة تنجح.',
      code: stateSaved.conflict ? 'hijri_watch_state_conflict' : 'hijri_watch_state_unwritten',
      checked: look.checked, reason: look.reason, wrote, conflict,
    })
  }
  // The month landed and its audit line did not: the run is not complete, and a green answer would say it was.
  if (auditFailed) return res.status(500).json({ error: 'الشهر اتحفظ، وسطر التدقيق ما اتكتبش. شغّل الفحص تاني عشان يتكتب.', code: 'hijri_audit_missing', checked: look.checked, reason: look.reason, wrote, conflict })
  return res.status(200).json({
    checked: look.checked, reason: look.reason, wrote, conflict, lastRunAt: next.lastRunAt,
    window: look.window ? { open: look.window.open, hy: look.window.hy, hm: look.window.hm, days: look.window.days } : null,
    requests: look.checked ? 1 + (look.idsTried ? look.idsTried.length : look.id ? 1 : 0) : 0,
    note: look.note || null,
    missed: missed || null
  })
}

// The revision the client echoes back is the store's own updateTime string from the REST API. A Firestore
// Timestamp object from the client SDK serializes to {seconds,nanoseconds} and can never equal that string, so
// every save and revert used to answer 409 «فيه نسخة أحدث» as soon as the document existed.
export function revisionMatches(current, base) {
  return (current || null) === (base || null)
}

// Pause and resume the watcher from the panel. The worker keeps calling; the route answers «متوقف» instead of
// looking at the authority, so a pause is visible in the cron log rather than an absence of runs.
async function watchToggle(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const staff = await requireStaff(req, 'settings')
  if (!staff.ok) return res.status(staff.status).json({ error: 'تحتاج صلاحية تعديل الإعدادات.' })
  const enabled = req.body?.enabled
  if (typeof enabled !== 'boolean') return res.status(400).json({ error: 'لازم تحدد تشغيل أو إيقاف.' })
  const watch = await readWatchState()
  if (!watch.available) return res.status(503).json({ error: 'حالة الفحص مش متاحة حاليًا.', code: 'hijri_watch_unavailable' })
  const saved = await saveWatchState({ ...watch.state, enabled, enabledBy: staff.email, enabledAt: new Date().toISOString() }, watch.revision)
  if (!saved.ok) return res.status(saved.conflict ? 409 : 503).json({ error: saved.conflict ? 'الحالة اتغيّرت من حد تاني. حدّث الصفحة وجرّب تاني.' : 'الحفظ ما اتأكدش. جرّب تاني.' })
  return res.status(200).json({ ok: true, enabled })
}

// The one place the screen can read the revision as a string, so the write path is not guessing at it.
async function revisionOf(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const staff = await requireStaff(req, 'settings')
  if (!staff.ok) return res.status(staff.status).json({ error: 'تحتاج صلاحية تعديل الإعدادات.' })
  const months = await readMonthDocument()
  if (!months.available) return res.status(503).json({ error: 'حفظ الشهر مش متاح حاليًا.', code: 'hijri_save_unavailable' })
  const watch = await readWatchState()
  return res.status(200).json({
    ok: true,
    revision: months.revision || null,
    // The document not existing yet is a state the screen must be able to tell apart from a failed read.
    firstWrite: !months.revision,
    watch: { enabled: watch.state?.enabled !== false, lastRunAt: watch.state?.lastRunAt || null, missed: watch.state?.missed || null }
  })
}

async function byHand(req, res) {
  const staff = await requireStaff(req, 'settings')
  if (!staff.ok) return res.status(staff.status).json({ error: 'تحتاج صلاحية تعديل الإعدادات.' })
  const { action, hy, hm, start, source = '', baseRevision = null } = req.body || {}
  const months = await readMonthDocument()
  if (!months.available) return res.status(503).json({ error: 'حفظ الشهر مش متاح حاليًا.', code: 'hijri_save_unavailable' })
  if (!revisionMatches(months.revision, baseRevision)) return res.status(409).json({ error: 'فيه نسخة أحدث. حدّث الصفحة وراجعها قبل الحفظ.' })
  if (action === 'hijri_month_revert') {
    const reverted = withRevertedMonth(months.rows, hy, hm)
    if (!reverted.changed) return res.status(404).json({ error: 'الشهر ده مش محدد يدويًا.' })
    const saved = await saveMonthRows(reverted.rows, months.revision, { by: staff.email, action: 'hijri_month_reverted' })
    if (!saved.ok) return res.status(409).json({ error: 'الحفظ ما اتأكدش. حدّث الصفحة وحاول تاني.' })
    if (saved.auditFailed) return res.status(500).json({ error: 'الشهر اتحفظ، وسطر التدقيق ما اتكتبش. شغّل الحفظ تاني عشان يتكتب.', code: 'hijri_audit_missing', rows: saved.rows, revision: saved.revision || null })
    return res.status(200).json({ ok: true, rows: saved.rows, updatedAt: saved.updatedAt, revision: saved.revision || null })
  }
  const row = normalizeMonthRow({ hy, hm, start, sourceKind: 'manual', source, confirmedBy: staff.email, confirmedAt: new Date().toISOString() })
  if (!row) return res.status(400).json({ error: 'راجع الشهر وأول يوم واللينك قبل الحفظ.' })
  if (manualRowBlocked(months.rows, row, MAX_ROWS)) return res.status(400).json({ error: 'الشهور المحفوظة كتير. راجع الصفوف القديمة.' })
  const saved = await saveMonthRows(withManualRow(months.rows, row), months.revision, { by: staff.email, action: 'hijri_month_by_hand' })
  if (!saved.ok) return res.status(409).json({ error: 'الحفظ ما اتأكدش. حدّث الصفحة وحاول تاني.' })
  if (saved.auditFailed) return res.status(500).json({ error: 'الشهر اتحفظ، وسطر التدقيق ما اتكتبش. شغّل الحفظ تاني عشان يتكتب.', code: 'hijri_audit_missing', rows: saved.rows, revision: saved.revision || null })
  // A first write leaves the store with a revision; the answer carries it so the screen is not blind afterwards.
  return res.status(200).json({ ok: true, rows: saved.rows, updatedAt: saved.updatedAt, revision: saved.revision || null })
}

// The public read is cached for one minute and revalidated after that. One minute keeps a month set by hand at
// 21:00 arriving at 21:01 instead of 21:05, and keeps Firestore reads at one per minute per edge node rather than
// one per app open — the free tier is a hard constraint. The ETag is what makes the revalidation cheap: an
// unchanged document answers 304 with no body, and only a write changes the revision.
export const HIJRI_READ_MAX_AGE = 60

export function hijriReadPlan(revision, ifNoneMatch) {
  const etag = `"${revision || 'empty'}"`
  return {
    etag,
    headers: { ETag: etag, 'Cache-Control': `public, max-age=${HIJRI_READ_MAX_AGE}, s-maxage=${HIJRI_READ_MAX_AGE}` },
    notModified: String(ifNoneMatch || '') === etag
  }
}

export async function handleHijriMonths(req, res, deps = {}) {
  const action = String(req.query?.action || req.body?.action || '')
  if (action === 'hijri_months') {
    if (applyCors(req, res)) return
    if (req.method === 'OPTIONS') return res.status(204).end()
    if (req.method !== 'GET') return res.status(405).json({ error: 'method' })
    const months = await readMonthDocument()
    if (!months.available) return res.status(503).json({ error: 'store_unavailable', code: 'store_unavailable' })
    const plan = hijriReadPlan(months.revision, req.headers['if-none-match'])
    for (const [key, value] of Object.entries(plan.headers)) res.setHeader(key, value)
    if (plan.notModified) return res.status(304).end()
    return res.status(200).json({ schemaVersion: 1, rows: months.rows, updatedAt: months.updatedAt })
  }
  if (action === 'hijri_watch_cron') return watch(req, res, deps.fetchPage)
  if (action === 'hijri_month_revision') return revisionOf(req, res)
  if (action === 'hijri_watch_toggle') return watchToggle(req, res)
  return byHand(req, res)
}
