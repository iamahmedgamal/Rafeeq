import {handleDailyGoldCron} from '../server/_dailyPriceBrief.js'
import { applyCors } from '../server/_cors.js'
import { requireStaff } from '../server/_auth.js'
import { fcmMessage, fromFsDoc, getGoogleAccessToken, getServiceAccount, isDeadTokenResponse, isSafeId, serverError } from '../server/_firebaseAdmin.js'

// Broadcasts can take longer than the default function timeout.
export const config = { maxDuration: 60 }

export const MAX_TITLE = 80
export const MAX_BODY = 400
export const SEND_CONCURRENCY = 25
export const MAX_BROADCAST_TOKENS = 5000
export const NOTIFY_TABS = ['home', 'bills', 'vault', 'inbox', 'support', 'community', 'services', 'worship', 'family', 'transit', 'abroad']

// Broadcast to everyone needs the "outbound" permission. "tickets" staff may only notify specific users.
export function canSend(staffPerms, all) {
  if (all) return staffPerms.outbound
  return staffPerms.outbound || staffPerms.tickets
}

// tokens: [[token, fcmTokens doc id], ...]. Returns how many were delivered and which doc ids hold dead tokens.
async function sendBatch(tokens, projectId, accessToken, title, body, data = {}) {
  let sent = 0
  const dead = []
  for (let i = 0; i < tokens.length; i += SEND_CONCURRENCY) {
    const chunk = tokens.slice(i, i + SEND_CONCURRENCY)
    const results = await Promise.all(chunk.map(([token, docId]) => fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(fcmMessage(token, title, body, { kind: 'broadcast', ...data }))
    }).then(async r => { if (await isDeadTokenResponse(r)) dead.push(docId); return r.ok }).catch(() => false)))
    sent += results.filter(Boolean).length
  }
  return { sent, dead }
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.query?.action === 'daily_gold') return handleDailyGoldCron(req,res)
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const { uids = [], all = false } = req.body || {}
  const title = String(req.body?.title || 'رفيق').trim().slice(0, MAX_TITLE)
  const body = String(req.body?.body || '').trim().slice(0, MAX_BODY)
  // where a tap on the notification lands in the app (App.jsx routeFromNotif)
  const targetTab = NOTIFY_TABS.includes(req.body?.targetTab) ? req.body.targetTab : (all ? 'inbox' : '')

  const outbound = await requireStaff(req, 'outbound')
  const tickets = outbound.ok ? outbound : await requireStaff(req, 'tickets')
  const perms = { outbound: outbound.ok, tickets: tickets.ok }
  if (!perms.outbound && !perms.tickets) return res.status(tickets.status).json({ error: tickets.error })
  if (!canSend(perms, !!all)) return res.status(403).json({ error: 'الإرسال لكل المستخدمين يحتاج صلاحية الرسائل' })

  const sa = getServiceAccount()
  if (!sa) return res.status(200).json({ sent: 0, skipped: true, reason: 'FIREBASE_SERVICE_ACCOUNT not set on Vercel' })
  try {
    if (!body || (!all && (!Array.isArray(uids) || !uids.length))) return res.status(200).json({ sent: 0, skipped: true })

    const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
    const dsToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const tokens = new Map() // token -> fcmTokens doc id

    if (all) {
      // Page through every registered device (the old code stopped after the first 300).
      let pageToken = ''
      do {
        const r = await fetch(`${base}/fcmTokens?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`, { headers: { Authorization: `Bearer ${dsToken}` } })
        if (!r.ok) break
        const j = await r.json()
        for (const doc of j.documents || []) {
          const d = fromFsDoc(doc)
          if (d?.token) tokens.set(d.token, String(doc.name || '').split('/').pop())
        }
        pageToken = j.nextPageToken || ''
      } while (pageToken && tokens.size < MAX_BROADCAST_TOKENS)
    } else {
      const uniqueUids = [...new Set(uids.map(String).filter(isSafeId))].slice(0, 100)
      await Promise.all(uniqueUids.map(async uid => {
        try {
          const r = await fetch(`${base}/fcmTokens/${encodeURIComponent(uid)}`, { headers: { Authorization: `Bearer ${dsToken}` } })
          if (r.ok) {
            const d = fromFsDoc(await r.json())
            if (d?.token) tokens.set(d.token, uid)
          }
        } catch {}
      }))
    }

    if (!tokens.size) return res.status(200).json({ sent: 0, skipped: true })
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/firebase.messaging'])
    const { sent, dead } = await sendBatch([...tokens.entries()].slice(0, MAX_BROADCAST_TOKENS), sa.project_id, accessToken, title, body, targetTab ? { targetTab } : {})
    // keep the device list clean: uninstalled apps and expired tokens are removed after a failed send
    await Promise.all(dead.filter(isSafeId).map(id => fetch(`${base}/fcmTokens/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${dsToken}` } }).catch(() => {})))
    return res.status(200).json({ sent, total: tokens.size, removedDeadTokens: dead.length })
  } catch (e) {
    return serverError(res, e)
  }
}
