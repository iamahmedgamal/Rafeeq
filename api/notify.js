import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, serverError } from './_firebaseAdmin.js'

// Broadcasts can take longer than the default function timeout.
export const config = { maxDuration: 60 }

export const MAX_TITLE = 80
export const MAX_BODY = 400
export const SEND_CONCURRENCY = 25
export const MAX_BROADCAST_TOKENS = 5000

// Broadcast to everyone needs the "outbound" permission. "tickets" staff may only notify specific users.
export function canSend(staffPerms, all) {
  if (all) return staffPerms.outbound
  return staffPerms.outbound || staffPerms.tickets
}

async function sendBatch(tokens, projectId, accessToken, title, body) {
  let sent = 0
  for (let i = 0; i < tokens.length; i += SEND_CONCURRENCY) {
    const chunk = tokens.slice(i, i + SEND_CONCURRENCY)
    const results = await Promise.all(chunk.map(token => fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { token, notification: { title, body } } })
    }).then(r => r.ok).catch(() => false)))
    sent += results.filter(Boolean).length
  }
  return sent
}

export default async function handler(req, res) {
  res.setHeader?.('Access-Control-Allow-Origin', '*')
  res.setHeader?.('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader?.('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const { uids = [], all = false } = req.body || {}
  const title = String(req.body?.title || 'رفيق').trim().slice(0, MAX_TITLE)
  const body = String(req.body?.body || '').trim().slice(0, MAX_BODY)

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
    const tokens = new Set()

    if (all) {
      // Page through every registered device (the old code stopped after the first 300).
      let pageToken = ''
      do {
        const r = await fetch(`${base}/fcmTokens?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`, { headers: { Authorization: `Bearer ${dsToken}` } })
        if (!r.ok) break
        const j = await r.json()
        for (const doc of j.documents || []) {
          const d = fromFsDoc(doc)
          if (d?.token) tokens.add(d.token)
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
            if (d?.token) tokens.add(d.token)
          }
        } catch {}
      }))
    }

    if (!tokens.size) return res.status(200).json({ sent: 0, skipped: true })
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/firebase.messaging'])
    const sent = await sendBatch([...tokens].slice(0, MAX_BROADCAST_TOKENS), sa.project_id, accessToken, title, body)
    return res.status(200).json({ sent, total: tokens.size })
  } catch (e) {
    return serverError(res, e)
  }
}
