import {handleDailyGoldCron} from '../server/_dailyPriceBrief.js'
import { applyCors } from '../server/_cors.js'
import { requireStaff } from '../server/_auth.js'
import { fcmMessage, fromFsDoc, getGoogleAccessToken, getServiceAccount, isDeadTokenResponse, isSafeId, serverError } from '../server/_firebaseAdmin.js'

// Broadcasts can take longer than the default function timeout.
export const config = { maxDuration: 60 }

export const MAX_TITLE = 80
export const MAX_BODY = 400
// 28 Dec 2026 (main, on Ahmed's rule): a campaign is a message, not a ping. A body shorter than a sentence is refused,
// a broadcast must name itself instead of falling back to the app's own name, and every send carries the preview the
// sender was shown - the hash of exactly what goes out. A notification nobody read first is the one that embarrasses
// the app on thousands of phones at once.
export const MIN_BODY = 12
export function previewHashOf({ title, body, targetTab = '', all = false, uids = [] }) {
  const targets = all ? 'all' : [...new Set((Array.isArray(uids) ? uids : []).map(String))].sort().join(',')
  const text = [String(title || ''), String(body || ''), String(targetTab || ''), targets].join('\n')
  // Small, dependency-free, and the same function on both sides: the client computes it to build the request, the
  // server recomputes it to prove the request is the one that was previewed. Not a security primitive - a handshake.
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0
  }
  return `p${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`
}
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

// A staffer could send as fast as the button was clicked: the server had no ceiling, so a stuck loop or a second tab
// meant the whole audience was pushed twice in a minute (Muse P0 #4, 22 Dec 2026). The window lives in the same
// rateLimits document shape the rest of the API uses, keyed by the person who pressed send, and a broadcast is held to a
// far lower number than a targeted message because it reaches every device at once.
export const NOTIFY_WINDOW_MS = 60 * 60 * 1000
export const NOTIFY_MAX_BROADCAST = 6
export const NOTIFY_MAX_TARGETED = 60

// ok       - the send may go out, and this send is now counted
// limited  - the person is over the window; nothing was counted and nothing may go out
// unavailable - the counter could not be read or written, so it cannot be trusted; the caller decides
export async function takeNotifyBudget({ base, token, actorId, all, now = Date.now(), fetcher = fetch }) {
  const limitId = 'notify_' + String(actorId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60)
  if (limitId === 'notify_') return 'unavailable'
  const max = all ? NOTIFY_MAX_BROADCAST : NOTIFY_MAX_TARGETED
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
  try {
    const r = await fetcher(`${base}/rateLimits/${encodeURIComponent(limitId)}`, { headers })
    if (!r.ok && r.status !== 404) return 'unavailable'
    const raw = r.ok ? await r.json() : null
    const doc = raw ? fromFsDoc(raw) : null
    const windowStart = Number(doc?.windowStartMs || 0)
    const inWindow = now - windowStart < NOTIFY_WINDOW_MS
    const used = inWindow ? Number(doc?.count || 0) : 0
    if (used >= max) return 'limited'
    const fields = {
      actor: { stringValue: String(actorId || '') },
      windowStartMs: { integerValue: String(inWindow ? windowStart : now) },
      count: { integerValue: String(used + 1) },
      updatedAt: { timestampValue: new Date(now).toISOString() }
    }
    // The counter is written with the precondition it was read at, the same way api/community.js writes its own: two
    // tabs that read the same count would otherwise both write used+1 and one send would vanish from the total - which is
    // the exact situation the ceiling exists for. A request that loses the commit has had its slot spent by the winner,
    // so it is refused rather than waved through; a 5xx is the store being unavailable, not a decision about this send.
    const write = {
      currentDocument: raw?.updateTime ? { updateTime: raw.updateTime } : { exists: false },
      update: { name: `projects/${base.split("/projects/")[1]}/rateLimits/${limitId}`, fields }
    }
    const commit = await fetcher(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: [write] }) }).catch(() => null)
    if (!commit) return 'unavailable'
    if (!commit.ok) return commit.status >= 500 ? 'unavailable' : 'limited'
    return 'ok'
  } catch { return 'unavailable' }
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
  if (!sa) return res.status(503).json({ ok: false, sent: 0, reason: 'service_account_missing', error: 'الإرسال متوقف: إعدادات الإشعارات ناقصة على السيرفر.', code: 'notify_not_configured' })
  // A claimed key that is never given back turns the next attempt into a silent «already sent» while nothing went
  // out. Every exit that sends nothing gives it back, including the two that leave by throwing (independent review,
  // 23 Dec): the staff-ticket 403 below, and anything that fails between the claim and the first send.
  let releaseKey = null
  let sendStarted = false
  try {
    if (!body) return res.status(400).json({ ok: false, sent: 0, reason: 'empty_body', error: 'نص الإشعار فاضي.' })
    if (body.length < MIN_BODY) return res.status(400).json({ ok: false, sent: 0, reason: 'body_too_short', code: 'body_too_short', error: `نص الإشعار قصير جدًا (الحد الأدنى ${MIN_BODY} حرف). اكتب جملة تقول للناس إيه الجديد.` })
    // A broadcast names itself. Falling back to «رفيق» made a campaign that says nothing arrive as a message from the
    // app with no content of its own.
    if (all && !String(req.body?.title || '').trim()) return res.status(400).json({ ok: false, sent: 0, reason: 'title_required', code: 'title_required', error: 'الحملة لكل الأجهزة لازم يكون ليها عنوان.' })
    // A broadcast is an explicit choice, not a default: the caller says all AND confirms it.
    if (all && req.body?.confirmAll !== true) return res.status(400).json({ ok: false, sent: 0, reason: 'broadcast_needs_confirmation', code: 'broadcast_needs_confirmation', error: 'الإرسال لكل الأجهزة لازم يتأكد صراحة (confirmAll).' })
    // The preview handshake: what goes out has to be what was previewed.
    const expected = previewHashOf({ title, body, targetTab, all: !!all, uids })
    if (String(req.body?.previewHash || '') !== expected) return res.status(400).json({ ok: false, sent: 0, reason: 'preview_required', code: 'preview_required', error: 'الإشعار لازم يتعرض في معاينة قبل الإرسال. اعرض المعاينة وابعت نفس العنوان والنص.', previewHash: expected })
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
    releaseKey = () => releaseSendKey(base, dsToken, idempotencyKey)
    // The ceiling comes after the claim and gives the key back when it refuses: a limited request is a send that never
    // happened, so the same key must still work once the window moves.
    const actorId = String(outbound.ok ? (outbound.uid || outbound.email || '') : (tickets.uid || tickets.email || ''))
    const budget = await takeNotifyBudget({ base, token: dsToken, actorId, all: !!all })
    if (budget === 'limited') {
      await releaseSendKey(base, dsToken, idempotencyKey)
      return res.status(429).json({
        ok: false, sent: 0, reason: 'rate_limited', code: 'rate_limited',
        error: all
          ? `بعتّ إشعارات لكل المستخدمين ${NOTIFY_MAX_BROADCAST} مرات في الساعة. استنى شوية قبل البعثة الجاية.`
          : `بعتّ إشعارات كتير في وقت قصير (${NOTIFY_MAX_TARGETED} في الساعة). استنى شوية.`
      })
    }
    // An unreadable counter must not turn into a silent bypass: the send still goes out (a support reply about a real
    // person does not wait on bookkeeping), and the log says the ceiling was not applied this time.
    if (budget === 'unavailable') console.warn('[notify] rate-limit counter unavailable; send allowed without a ceiling')
    const tokens = new Map() // token -> fcmTokens doc id
    const release = releaseKey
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
            return res.status(502).json({ ok: false, sent: 0, reason: 'tokens_unavailable', error: 'تعذر قراءة أجهزة الإشعارات.', code: 'notify_tokens_unavailable' })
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
          if (!hasOpen) {
            // Refused before a single message: the key goes back, or the staffer's corrected retry reads «already sent».
            await release()
            return res.status(403).json({ error: 'صلاحية التذاكر تبعت لصاحب تذكرة مفتوحة بس. الإرسال لغيره محتاج صلاحية الرسائل.' })
          }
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
    // From here the key is spent whatever happens: a batch that half went out is not a batch to send again.
    sendStarted = true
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
    // Nothing had gone out, so the claim goes back: a failure before the first send must leave the key usable.
    if (!sendStarted && releaseKey) await releaseKey().catch(() => {})
    return serverError(res, e)
  }
}
