import { requireStaff } from './_auth.js'
import { getGoogleAccessToken, getServiceAccount } from './_firebaseAdmin.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  let a = await requireStaff(req, 'outbound')
  if (!a.ok) a = await requireStaff(req, 'tickets')
  if (!a.ok) return res.status(a.status).json({ error: a.error })
  const sa = getServiceAccount()
  if (!sa) return res.status(200).json({ sent: 0, skipped: true, reason: 'FIREBASE_SERVICE_ACCOUNT not set on Vercel' })
  try {
    const { tokens = [], title = 'رفيق', body = '' } = req.body || {}
    if (!tokens.length || !body) return res.status(200).json({ sent: 0, skipped: true })
    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/firebase.messaging'])
    let sent = 0
    for (const token of tokens.slice(0, 100)) {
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
