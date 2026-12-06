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
import { readMonthDocument, readWatchState, saveMonthRows, saveWatchState, withAnnouncedRow, withManualRow, withRevertedMonth } from './_hijriMonthsStore.js'

const MAX_ROWS = 60

async function watch(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const secret = process.env.CRON_SECRET
  if (req.method !== 'POST' || !secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'auth' })
  const months = await readMonthDocument()
  if (!months.available) return res.status(503).json({ error: 'store_unavailable' })
  const watchState = await readWatchState()
  const now = Date.now()
  const look = await readStatement({ now, state: watchState.state, rows: months.rows })
  const next = { ...watchState.state }
  if (look.checked) next.lastCheckMs = now
  if (look.lastSeenId) next.lastSeenId = look.lastSeenId
  let wrote = false
  let conflict = false
  if (look.reason === 'confirmed') {
    const row = normalizeMonthRow({
      hy: look.parsed.hy, hm: look.parsed.hm, start: look.parsed.start, monthName: look.parsed.monthName,
      source: look.url, sourceKind: 'announced', confirmedBy: 'watcher', confirmedAt: new Date(now).toISOString()
    })
    if (row) {
      const saved = await saveMonthRows(withAnnouncedRow(months.rows, row), months.revision, { by: 'watcher', action: 'hijri_month_announced' })
      wrote = saved.ok
      conflict = !saved.ok
    }
  }
  // A night that ends with the month still missing is reported the same night, once, and shown in the dashboard.
  const missed = missedNight(now, next, months.rows)
  if (missed) {
    next.missedReportedFor = missed.key
    next.missed = { hy: missed.hy, hm: missed.hm, night: missed.days[0], closedAt: missed.closedAt }
  }
  await saveWatchState(next)
  return res.status(200).json({
    checked: look.checked, reason: look.reason, wrote, conflict,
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

// The one place the screen can read the revision as a string, so the write path is not guessing at it.
async function revisionOf(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const staff = await requireStaff(req, 'settings')
  if (!staff.ok) return res.status(staff.status).json({ error: 'تحتاج صلاحية تعديل الإعدادات.' })
  const months = await readMonthDocument()
  if (!months.available) return res.status(503).json({ error: 'حفظ الشهر مش متاح حاليًا.' })
  return res.status(200).json({ ok: true, revision: months.revision || null })
}

async function byHand(req, res) {
  const staff = await requireStaff(req, 'settings')
  if (!staff.ok) return res.status(staff.status).json({ error: 'تحتاج صلاحية تعديل الإعدادات.' })
  const { action, hy, hm, start, source = '', baseRevision = null } = req.body || {}
  const months = await readMonthDocument()
  if (!months.available) return res.status(503).json({ error: 'حفظ الشهر مش متاح حاليًا.' })
  if (!revisionMatches(months.revision, baseRevision)) return res.status(409).json({ error: 'فيه نسخة أحدث. حدّث الصفحة وراجعها قبل الحفظ.' })
  if (action === 'hijri_month_revert') {
    const reverted = withRevertedMonth(months.rows, hy, hm)
    if (!reverted.changed) return res.status(404).json({ error: 'الشهر ده مش محدد يدويًا.' })
    const saved = await saveMonthRows(reverted.rows, months.revision, { by: staff.email, action: 'hijri_month_reverted' })
    if (!saved.ok) return res.status(409).json({ error: 'الحفظ ما اتأكدش. حدّث الصفحة وحاول تاني.' })
    return res.status(200).json({ ok: true, rows: saved.rows })
  }
  const row = normalizeMonthRow({ hy, hm, start, sourceKind: 'manual', source, confirmedBy: staff.email, confirmedAt: new Date().toISOString() })
  if (!row) return res.status(400).json({ error: 'راجع الشهر وأول يوم واللينك قبل الحفظ.' })
  if (months.rows.length >= MAX_ROWS) return res.status(400).json({ error: 'الشهور المحفوظة كتير. راجع الصفوف القديمة.' })
  const saved = await saveMonthRows(withManualRow(months.rows, row), months.revision, { by: staff.email, action: 'hijri_month_by_hand' })
  if (!saved.ok) return res.status(409).json({ error: 'الحفظ ما اتأكدش. حدّث الصفحة وحاول تاني.' })
  return res.status(200).json({ ok: true, rows: saved.rows })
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

export async function handleHijriMonths(req, res) {
  const action = String(req.query?.action || req.body?.action || '')
  if (action === 'hijri_months') {
    if (applyCors(req, res)) return
    if (req.method === 'OPTIONS') return res.status(204).end()
    if (req.method !== 'GET') return res.status(405).json({ error: 'method' })
    const months = await readMonthDocument()
    if (!months.available) return res.status(503).json({ error: 'store_unavailable' })
    const plan = hijriReadPlan(months.revision, req.headers['if-none-match'])
    for (const [key, value] of Object.entries(plan.headers)) res.setHeader(key, value)
    if (plan.notModified) return res.status(304).end()
    return res.status(200).json({ schemaVersion: 1, rows: months.rows, updatedAt: months.updatedAt })
  }
  if (action === 'hijri_watch_cron') return watch(req, res)
  if (action === 'hijri_month_revision') return revisionOf(req, res)
  return byHand(req, res)
}
