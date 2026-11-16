import { fromFsDoc, getGoogleAccessToken, getServiceAccount, toFsValue, verifyUserToken } from './_firebaseAdmin.js'

export const ALLOWED_REPORT_REASONS = new Set([
  'inaccurate',
  'fare_change',
  'cancelled',
  'stops_changed',
  'outdated'
])

export function computeNextRouteStatus(currentStatus, confirmCount = 0, reportCount = 0) {
  if (currentStatus === 'verified' || currentStatus === 'rejected') return currentStatus
  if (reportCount >= 2) return 'needs_review'
  if (confirmCount >= 3 && reportCount === 0) return 'community_confirmed'
  return 'unconfirmed'
}

export const reportDocId = (routeId, version, uid) => `rep_${routeId}_v${version}_${uid}`

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })

  const user = await verifyUserToken(req)
  if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })

  const { action, routeId, reason, note = '' } = req.body || {}
  if (!routeId || typeof routeId !== 'string') return res.status(400).json({ error: 'معرّف الخط مطلوب' })
  if (action !== 'vote' && action !== 'report') return res.status(400).json({ error: 'Unknown action' })

  const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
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
          {
            currentDocument: { updateTime: routeDoc.updateTime },
            update: {
              name: `projects/${sa.project_id}/databases/(default)/documents/transitRoutes/${routeId}`,
              fields: {
                ...Object.fromEntries(Object.entries(route).map(([k, v]) => [k, toFsValue(v)])),
                confirmCount: toFsValue(nextConf),
                status: toFsValue(nextStatus),
                updatedAt: toFsValue(nowIso)
              }
            }
          }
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
              uid: toFsValue(user.uid),
              status: toFsValue('open'),
              ts: toFsValue(nowIso)
            }
          }
        },
        {
          currentDocument: { updateTime: routeDoc.updateTime },
          update: {
            name: `projects/${sa.project_id}/databases/(default)/documents/transitRoutes/${routeId}`,
            fields: {
              ...Object.fromEntries(Object.entries(route).map(([k, v]) => [k, toFsValue(v)])),
              reportCount: toFsValue(nextRep),
              status: toFsValue(nextStatus),
              updatedAt: toFsValue(nowIso)
            }
          }
        }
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
    return res.status(500).json({ error: e.message || 'Server error' })
  }
}
