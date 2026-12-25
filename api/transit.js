import { requireStaff } from '../server/_auth.js'
import { applyTransitReport, dismissTransitReport, moderateTransitRoute, promoteTransitRoute, reviewTransitFare } from '../server/_transitModeration.js'
import { applyCors } from '../server/_cors.js'
import { readBusPlaces, readBusSeats, readBusTrips } from '../server/_liveBus.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, serverError, toFsValue, verifyUserToken } from '../server/_firebaseAdmin.js'

export const ALLOWED_REPORT_REASONS = new Set([
  'inaccurate',
  'fare_change',
  'cancelled',
  'stops_changed',
  'stop_wrong_place',
  'outdated'
])

export function computeNextRouteStatus(currentStatus, confirmCount = 0, reportCount = 0) {
  if (currentStatus === 'verified' || currentStatus === 'rejected') return currentStatus
  if (reportCount >= 2) return 'needs_review'
  if (confirmCount >= 3 && reportCount === 0) return 'community_confirmed'
  return 'unconfirmed'
}

export const reportDocId = (routeId, version, uid) => `rep_${routeId}_v${version}_${uid}`

// A stop suggestion is closed once. A decision on one that is already closed is refused, and the refusal says that
// rather than reporting a success: the second reviewer is told somebody got there first, not that they decided it.
// The race between this read and the write is the commit's own precondition, which answers «conflict».
export function stopDecisionRefusal(currentStatus) {
  return (currentStatus || 'unconfirmed') === 'unconfirmed'
    ? null
    : { status: 409, code: 'stop_already_decided' }
}

export default async function handler(req, res, deps = {}) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  // Public live bus reads. This must precede the POST-only guard; it uses fixed operator hosts and
  // validated station/date values in _liveBus.js, without reading credentials or writing state.
  if (req.method === 'GET') {
    const query = req.query || {}
    const operator = String(query.operator || '')
    if (query.op === 'bus_places') {
      const answer = await readBusPlaces({ operator })
      res.setHeader('cache-control', answer.ok ? 'public, max-age=3600' : 'no-store')
      return res.status(answer.ok ? 200 : answer.error === 'bad_request' ? 400 : 502).json(answer)
    }
    if (query.op === 'bus_trips') {
      const answer = await readBusTrips({ operator, from: String(query.from || ''), to: String(query.to || ''), date: String(query.date || '') })
      res.setHeader('cache-control', 'no-store')
      return res.status(answer.ok ? 200 : answer.error === 'bad_request' ? 400 : 502).json(answer)
    }
    if (query.op === 'bus_seats') {
      const answer = await readBusSeats({ operator, tripDataId: String(query.tripDataId || ''), tripSubDataId: String(query.tripSubDataId || '') })
      // A seat map is true for the moment it was read and no longer, so it is never stored.
      res.setHeader('cache-control', 'no-store')
      return res.status(answer.ok ? 200 : answer.error === 'bad_request' ? 400 : 502).json(answer)
    }
    return res.status(400).json({ error: 'طلب غير معروف' })
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (['train_crowd_report','train_crowd_read','train_crowd_probe','train_crowd_cleanup'].includes(req.body?.action)) {
    const {handleTrainCrowd}=await import('../server/_trainCrowd.js')
    return handleTrainCrowd(req,res,{gate:deps.trainCrowdGate,env:deps.trainCrowdEnv})
  }
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'الخدمة غير متاحة على هذا الخادم', code: 'service_unavailable' })

  const { action, routeId, stopId, reportId, reason, note = '', status, proposed = '', evidence = '', clear = false, expected } = req.body || {}
  const path = `projects/${sa.project_id}/databases/(default)/documents`
  const base = `https://firestore.googleapis.com/v1/${path}`

  // A stop suggestion is closed by a decision, and a decision is an event. The row it changed and the audit row
  // that says who changed it are one commit, so there is no moment where a stop reads «reviewed» and nothing says
  // by whom. The rules still let a staff client write that status on its own, so this API is the only path that can
  // refuse a decision on a suggestion somebody already closed, and the only one that leaves a trace.
  if (action === 'decide_stop') {
    const staff = await requireStaff(req, 'catalog')
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    if (!isSafeId(stopId)) return res.status(400).json({ error: 'stop_id_required', code: 'stop_id_required' })
    if (status !== 'reviewed' && status !== 'rejected') return res.status(400).json({ error: 'stop_status_invalid', code: 'stop_status_invalid' })
    try {
      const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      const stopRes = await fetch(`${base}/transitStops/${encodeURIComponent(stopId)}`, { headers })
      if (!stopRes.ok) return res.status(stopRes.status === 404 ? 404 : 503).json({ error: 'stop_not_found', code: 'stop_not_found' })
      const stopDoc = await stopRes.json()
      const current = fromFsDoc(stopDoc)
      const refusal = stopDecisionRefusal(current.status)
      if (refusal) return res.status(refusal.status).json({ error: refusal.code, code: refusal.code })
      const nowIso = new Date().toISOString()
      const auditId = `stop_${stopId}_${Date.now()}`
      const commitRes = await fetch(`${base}:commit`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          writes: [
            partialUpdateWrite(`${path}/transitStops/${stopId}`, { status, reviewedAt: nowIso, reviewedBy: staff.email }, { updateTime: stopDoc.updateTime }),
            {
              update: {
                name: `${path}/auditLog/${auditId}`,
                fields: {
                  action: toFsValue('transit_stop_decide'),
                  detail: toFsValue(`${stopId} -> ${status}`),
                  by: toFsValue(staff.email),
                  ts: toFsValue(nowIso),
                }
              }
            }
          ]
        })
      })
      if (!commitRes.ok) return res.status(409).json({ error: 'stop_decision_conflict', code: 'stop_decision_conflict' })
      return res.status(200).json({ ok: true, status })
    } catch (error) { return serverError(res, error) }
  }

  if (!isSafeId(routeId)) return res.status(400).json({ error: 'معرّف الخط مطلوب' })

  if(action === 'moderate') {
    const staff = await requireStaff(req, 'catalog')
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    try {
      const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      const result = await moderateTransitRoute({ base, path, headers, routeId, status, staff, expected })
      if (result.error) return res.status(result.status).json({ error: result.error })
      return res.status(200).json({ ok: true, rewardedPts: result.rewardedPts })
    } catch (error) { return serverError(res, error) }
  }

  if(action === 'fare_review') {
    const staff = await requireStaff(req, 'catalog')
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    try {
      const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      const result = await reviewTransitFare({ base, path, headers, routeId, evidence, clear: clear === true, staff, expected })
      if (result.error) return res.status(result.status).json({ error: result.error })
      return res.status(200).json({ ok: true })
    } catch (error) { return serverError(res, error) }
  }

  if (action === 'promote') {
    const staff = await requireStaff(req, 'catalog')
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    try {
      const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      const result = await promoteTransitRoute({ base, path, headers, routeId, staff, expected })
      if (result.error) return res.status(result.status).json({ error: result.error, code: result.code, existing: result.existing })
      return res.status(200).json({ ok: true, rowId: result.rowId })
    } catch (error) { return serverError(res, error) }
  }

  if (action === 'apply_report') {
    const staff = await requireStaff(req, 'catalog')
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    try {
      const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      const result = await applyTransitReport({ base, path, headers, routeId, reportId, evidence, staff, expected })
      if (result.error) return res.status(result.status).json({ error: result.error })
      return res.status(200).json({ ok: true, field: result.field, value: result.value })
    } catch (error) { return serverError(res, error) }
  }

  if (action === 'dismiss_report') {
    const staff = await requireStaff(req, 'catalog')
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    try {
      const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      const result = await dismissTransitReport({ base, path, headers, reportId, note, staff })
      if (result.error) return res.status(result.status).json({ error: result.error })
      return res.status(200).json({ ok: true })
    } catch (error) { return serverError(res, error) }
  }

  const user = await verifyUserToken(req)
  if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })
  // Anonymous sessions are free to create, so they cannot vote or report (prevents mass fake confirmations).
  if (user.isAnonymous || !user.email || user.emailVerified !== true) return res.status(403).json({ error: 'سجّل الدخول بحساب جوجل عشان تأكد أو تبلّغ عن خط', code: 'login_required' })

  if (action !== 'vote' && action !== 'report') return res.status(400).json({ error: 'Unknown action' })

  const now = Date.now()
  const nowIso = new Date(now).toISOString()

  try {
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }

    const rlId = `transit_${user.uid}`
    const rlRes = await fetch(`${base}/rateLimits/${encodeURIComponent(rlId)}`, { headers: fsHeaders })
    const rlRaw = rlRes.ok ? await rlRes.json() : null
    const rlDoc = rlRaw ? fromFsDoc(rlRaw) : null
    const cooldown = action === 'report' ? 10000 : 5000
    if (rlDoc && now - Number(rlDoc.lastAttemptMs || 0) < cooldown) {
      return res.status(429).json({ error: 'محاولات سريعة جداً، انتظر ثواني وحاول مرة أخرى' })
    }

    const routeRes = await fetch(`${base}/transitRoutes/${encodeURIComponent(routeId)}`, { headers: fsHeaders })
    if (!routeRes.ok) return res.status(404).json({ error: 'الخط غير موجود' })
    const routeDoc = await routeRes.json()
    const route = fromFsDoc(routeDoc)
    const version = Number(route.version) || 1

    const rlWrite = {
      currentDocument: rlRaw?.updateTime ? { updateTime: rlRaw.updateTime } : { exists: false },
      update: {
        name: `projects/${sa.project_id}/databases/(default)/documents/rateLimits/${rlId}`,
        fields: {
          uid: toFsValue(user.uid),
          lastAttemptMs: toFsValue(now),
          updatedAt: toFsValue(nowIso)
        }
      }
    }

    // One vote and one report per user per route version (deterministic doc ids)
    const exists = async path => (await fetch(`${base}/${path}`, { headers: fsHeaders })).ok

    if (action === 'vote') {
      const voteId = `${routeId}_v${version}_${user.uid}`
      if (await exists(`transitVotes/${encodeURIComponent(voteId)}`)) {
        return res.status(409).json({ error: 'سجّلت تأكيدك على هذا الإصدار من قبل', code: 'already_voted' })
      }
      const nextConf = (Number(route.confirmCount) || 0) + 1
      const nextStatus = computeNextRouteStatus(route.status, nextConf, Number(route.reportCount) || 0)

      const commitBody = {
        writes: [
          rlWrite,
          {
            currentDocument: { exists: false },
            update: {
              name: `projects/${sa.project_id}/databases/(default)/documents/transitVotes/${voteId}`,
              fields: {
                routeId: toFsValue(routeId),
                version: toFsValue(version),
                uid: toFsValue(user.uid),
                ts: toFsValue(nowIso)
              }
            }
          },
          partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/transitRoutes/${routeId}`, { confirmCount: nextConf, status: nextStatus, updatedAt: nowIso }, { updateTime: routeDoc.updateTime })
        ]
      }

      const commitRes = await fetch(`${base}:commit`, {
        method: 'POST',
        headers: fsHeaders,
        body: JSON.stringify(commitBody)
      })
      if (!commitRes.ok) {
        return res.status(409).json({ error: 'حصل تعارض لحظي مع تحديث تاني على الخط. جرّب تاني.', code: 'conflict' })
      }
      return res.status(200).json({ ok: true, confirmCount: nextConf, status: nextStatus })
    }

    if (!ALLOWED_REPORT_REASONS.has(reason)) {
      return res.status(400).json({ error: 'سبب البلاغ غير صالح' })
    }
    const proposedText = String(proposed || '').trim().slice(0, 200)
    if ((reason === 'fare_change' || reason === 'stops_changed' || reason === 'stop_wrong_place') && !proposedText) {
      return res.status(400).json({ error: reason === 'stop_wrong_place' ? 'اكتب المكان الصح للمحطة أو الموقف' : 'اكتب الأجرة أو المسار الصحيح في رأيك' })
    }
    const reportId = reportDocId(routeId, version, user.uid)
    if (await exists(`transitReports/${encodeURIComponent(reportId)}`)) {
      return res.status(409).json({ error: 'بلّغت عن الخط ده قبل كده، ومش هيتحسب بلاغ تاني.', code: 'already_reported' })
    }
    const nextRep = (Number(route.reportCount) || 0) + 1
    const nextStatus = computeNextRouteStatus(route.status, Number(route.confirmCount) || 0, nextRep)

    const commitBody = {
      writes: [
        rlWrite,
        {
          currentDocument: { exists: false },
          update: {
            name: `projects/${sa.project_id}/databases/(default)/documents/transitReports/${reportId}`,
            fields: {
              routeId: toFsValue(routeId),
              routeName: toFsValue(route.name || ''),
              version: toFsValue(version),
              reason: toFsValue(reason),
              note: toFsValue(String(note || '').trim().slice(0, 500)),
              proposed: toFsValue(proposedText),
              uid: toFsValue(user.uid),
              status: toFsValue('open'),
              ts: toFsValue(nowIso)
            }
          }
        },
        partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/transitRoutes/${routeId}`, { reportCount: nextRep, status: nextStatus, updatedAt: nowIso }, { updateTime: routeDoc.updateTime })
      ]
    }

    const commitRes = await fetch(`${base}:commit`, {
      method: 'POST',
      headers: fsHeaders,
      body: JSON.stringify(commitBody)
    })
    if (!commitRes.ok) {
      return res.status(409).json({ error: 'حصل تعارض لحظي مع تحديث تاني على الخط. جرّب تاني.', code: 'conflict' })
    }
    return res.status(200).json({ ok: true, reportCount: nextRep, status: nextStatus })
  } catch (e) {
    return serverError(res, e)
  }
}

