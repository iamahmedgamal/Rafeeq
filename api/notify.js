import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount } from './_firebaseAdmin.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  let a = await requireStaff(req, 'outbound')
  if (!a.ok) a = await requireStaff(req, 'tickets')
  if (!a.ok) return res.status(a.status).json({ error: a.error })
  const sa = getServiceAccount()
  if (!sa) return res.status(200).json({ sent: 0, skipped: true, reason: 'FIREBASE_SERVICE_ACCOUNT not set on Vercel' })
  try {
    const { uids = [], all = false, title = 'رفيق', body = '' } = req.body || {}
    if (!body || (!all && (!Array.isArray(uids) || !uids.length))) return res.status(200).json({ sent: 0, skipped: true })

    const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
    const dsToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const tokens = []

    if (all) {
      const r = await fetch(`${base}/fcmTokens?pageSize=300`, { headers: { Authorization: `Bearer ${dsToken}` } })
      if (r.ok) {
        const j = await r.json()
        for (const doc of j.documents || []) {
          const d = fromFsDoc(doc)
          if (d?.token) tokens.push(d.token)
        }
      }
    } else {
      const uniqueUids = [...new Set(uids.map(String).filter(Boolean))].slice(0, 100)
      await Promise.all(uniqueUids.map(async uid => {
        try {
          const r = await fetch(`${base}/fcmTokens/${encodeURIComponent(uid)}`, { headers: { Authorization: `Bearer ${dsToken}` } })
          if (r.ok) {
            const d = fromFsDoc(await r.json())
            if (d?.token) tokens.push(d.token)
          }
        } catch {}
      }))
    }

    if (!tokens.length) return res.status(200).json({ sent: 0, skipped: true })
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/firebase.messaging'])
    let sent = 0
    for (const token of tokens.slice(0, 300)) {
      const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { token, notification: { title, body } } })
      })
      if (r.ok) sent++
    }
    return res.status(200).json({ sent })
  } catch (e) {
    return res.status(500).json({ error: e.message })
  }
}
