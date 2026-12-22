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
export const NOTIFY_TABS = ['home', 'bills', 'vault', 'inbox', 'support', 'community', 'services', 'worship', 'transit', 'abroad']

// Broadcast to everyone needs the "outbound" permission. "tickets" staff may only notify specific users.
export function canSend(staffPerms, all) {
  if (all) return staffPerms.outbound
  return staffPerms.outbound || staffPerms.tickets
}

// A campaign sent twice is a second push to every device, and nothing on the server stopped it: the dashboard's button
// was the only guard, so a reload or a second admin replayed it (Ahmed's plan, section 6 item 3). The client names a key
// per campaign batch, and the claim is a document create in the audit log the server already writes: Firestore answers
// 409 for an id that exists, so the second attempt cannot also send. No new collection is introduced, and the row that
// holds the claim looks like every other send row AdminHealth reads.
export async function claimSendKey(base, token, key) {
  try {
    const r = await fetch(`${base}/auditLog?documentId=${encodeURIComponent('send_' + key)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          by: { stringValue: 'server' },
          action: { stringValue: 'campaign_register_before_send' },
          detail: { stringValue: 'idempotencyKey=' + key },
          ts: { timestampValue: new Date().toISOString() }
        }
      })
    })
    if (r.status === 409) return 'duplicate'
    return r.ok ? 'claimed' : 'unavailable'
  } catch { return 'unavailable' }
}

// The claim is released when nothing went out. Without this, a failed access token, an empty device list or a thrown
// error burned the key: the campaign was never sent, and a retry with the same key answered "already sent" (independent
// review, W5-2).
export async function releaseSendKey(base, token, key) {
  try {
    await fetch(`${base}/auditLog/${encodeURIComponent('send_' + key)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    return true
  } catch { return false }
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
  // A broadcast sent without a title still has to name the app in the reader's language. A token carries no
  // language of its own, so the fallback follows the sender's `lang` (Arabic when it says nothing), and the
  // dashboard's own title always wins over it.
  const lang = req.body?.lang === 'en' ? 'en' : 'ar'
  const title = String(req.body?.title || (lang === 'en' ? 'Rafeeq' : 'رفيق')).trim().slice(0, MAX_TITLE)
  const body = String(req.body?.body || '').trim().slice(0, MAX_BODY)
  // where a tap on the notification lands in the app (App.jsx routeFromNotif)
  const targetTab = NOTIFY_TABS.includes(req.body?.targetTab) ? req.body.targetTab : (all ? 'inbox' : '')

  const outbound = await requireStaff(req, 'outbound')
  const tickets = outbound.ok ? outbound : await requireStaff(req, 'tickets')
  const perms = { outbound: outbound.ok, tickets: tickets.ok }
  if (!perms.outbound && !perms.tickets) return res.status(tickets.status).json({ error: tickets.error })
  if (!canSend(perms, !!all)) return res.status(403).json({ error: 'الإرسال لكل المستخدمين يحتاج صلاحية الرسائل' })

  const sa = getServiceAccount()
  // Nothing was sent, so nothing may answer 200: the sender has to see that the server is not configured.
  if (!sa) return res.status(503).json({ ok: false, sent: 0, reason: 'service_account_missing', error: 'الإرسال متوقف: إعدادات الإشعارات ناقصة على السيرفر.' })
  try {
    if (!body) return res.status(400).json({ ok: false, sent: 0, reason: 'empty_body', error: 'نص الإشعار فاضي.' })
    if (!all && (!Array.isArray(uids) || !uids.length)) return res.status(400).json({ ok: false, sent: 0, reason: 'no_targets', error: 'مفيش مستخدمين محددين.' })

    const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
    const dsToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])

    // The key is claimed before a single message goes out, so a repeat answers "already sent" instead of sending again.
    // The key is required, not invited (Ahmed, 22 Dec 2026): a guard that only works when the caller remembers to send it
    // is not a guard. A request without one is refused before a single message goes out.
    const idempotencyKey = typeof req.body?.idempotencyKey === 'string' ? req.body.idempotencyKey.trim() : ''
    if (!idempotencyKey) return res.status(400).json({ ok: false, sent: 0, reason: 'idempotency_key_required', code: 'idempotency_key_required' })
    if (!/^[A-Za-z0-9_.:-]{8,120}$/.test(idempotencyKey)) return res.status(400).json({ ok: false, sent: 0, reason: 'idempotency_key_invalid', code: 'idempotency_key_invalid' })
    const claim = await claimSendKey(base, dsToken, idempotencyKey)
    if (claim === 'duplicate') return res.status(200).json({ ok: true, sent: 0, duplicate: true, reason: 'already_sent' })
    if (claim === 'unavailable') return res.status(503).json({ ok: false, sent: 0, reason: 'idempotency_unavailable', code: 'idempotency_unavailable' })
    const tokens = new Map() // token -> fcmTokens doc id
    const release = () => releaseSendKey(base, dsToken, idempotencyKey)
    let truncated = false

    if (all) {
      // Page through every registered device (the old code stopped after the first 300).
      let pageToken = ''
      do {
        const r = await fetch(`${base}/fcmTokens?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`, { headers: { Authorization: `Bearer ${dsToken}` } })
        if (!r.ok) {
          // The first page failing means the audience is unknown, not partial: release the key and say so, instead of
          // sending to whoever happened to be read and reporting success.
          if (!tokens.size) {
            await release()
            return res.status(502).json({ ok: false, sent: 0, reason: 'tokens_unavailable' })
          }
          break
        }
        const j = await r.json()
        for (const doc of j.documents || []) {
          const d = fromFsDoc(doc)
          if (d?.token) tokens.set(d.token, String(doc.name || '').split('/').pop())
        }
        pageToken = j.nextPageToken || ''
      } while (pageToken && tokens.size < MAX_BROADCAST_TOKENS)
    } else {
      // A tickets-only staffer may notify the owner of a ticket they are working, and nobody else. "Open" is taken
      // as "not closed", not as a list of the three statuses that exist today: a status added tomorrow is still a
      // live conversation, and an allow-list would quietly stop support from answering it.
      let uniqueUids = [...new Set(uids.map(String).filter(isSafeId))].slice(0, 100)
      if (!perms.outbound) {
        uniqueUids = uniqueUids.slice(0, 20)
        for (const targetUid of uniqueUids) {
          const qr = await fetch(`${base}:runQuery`, { method: 'POST', headers: { Authorization: `Bearer ${dsToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'tickets' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: targetUid } } }, limit: 5 } }) }).catch(() => null)
          const rows = qr && qr.ok ? await qr.json().catch(() => []) : []
          const hasOpen = Array.isArray(rows) && rows.some(row => {
            const status = row?.document?.fields?.status?.stringValue
            return typeof status === 'string' && status !== 'closed'
          })
          if (!hasOpen) return res.status(403).json({ error: 'صلاحية التذاكر تبعت لصاحب تذكرة مفتوحة بس. الإرسال لغيره محتاج صلاحية الرسائل.' })
        }
      }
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

    if (!tokens.size) {
      // Nothing was sent, so the campaign was not sent: the key goes back and a retry is allowed.
      await release()
      return res.status(200).json({ ok: true, sent: 0, reason: 'no_devices' })
    }
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/firebase.messaging'])
    // A Workers invocation allows 50 subrequests, and each FCM send is one: a list longer than the cap is cut, and the
    // answer now says so instead of looking like a complete send (independent review, W5-1). The durable fix is one
    // topic send for the broadcast; until the app subscribes, the cut is at least visible.
    truncated = tokens.size > MAX_BROADCAST_TOKENS
    const { sent, dead } = await sendBatch([...tokens.entries()].slice(0, MAX_BROADCAST_TOKENS), sa.project_id, accessToken, title, body, targetTab ? { targetTab } : {})
    // keep the device list clean: uninstalled apps and expired tokens are removed after a failed send
    await Promise.all(dead.filter(isSafeId).map(id => fetch(`${base}/fcmTokens/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${dsToken}` } }).catch(() => {})))
    // Muse #6: the server records its own send, not only the dashboard. The client writes auditLog/{messageId} with
    // ts: serverTimestamp(); this row has to look the same or AdminHealth, which orders the collection by ts, gets a
    // mix of timestamps and integers. So ts is a timestamp here too, and the action is spelled like the others.
    const actor = outbound.ok ? outbound : tickets
    await fetch(`${base}/auditLog`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${dsToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          by: { stringValue: String(actor?.email || actor?.uid || 'staff') },
          action: { stringValue: all ? 'admin_notify_all' : 'admin_notify_group' },
          detail: { stringValue: `sent=${sent}/${tokens.size}, dead=${dead.length}, tab=${targetTab || 'default'}` },
          targetTab: { stringValue: String(targetTab || '') },
          sent: { integerValue: String(sent) },
          ts: { timestampValue: new Date().toISOString() }
        }
      })
    }).catch(() => {})
    return res.status(200).json({ sent, total: tokens.size, removedDeadTokens: dead.length, ...(truncated ? { truncated: true, cappedAt: MAX_BROADCAST_TOKENS } : {}) })
  } catch (e) {
    return serverError(res, e)
  }
}
