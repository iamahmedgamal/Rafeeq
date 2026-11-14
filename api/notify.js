import crypto from 'node:crypto'
import { requireStaff } from './_auth.js'

const b64url = s => Buffer.from(s).toString('base64url')

async function getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600
  }))
  const sig = crypto.sign('RSA-SHA256', Buffer.from(`${header}.${claim}`), sa.private_key).toString('base64url')
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${header}.${claim}.${sig}`
  })
  const j = await r.json()
  if (!j.access_token) throw new Error(j.error_description || 'OAuth failed')
  return j.access_token
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  let a = await requireStaff(req, 'outbound')
  if (!a.ok) a = await requireStaff(req, 'tickets')
  if (!a.ok) return res.status(a.status).json({ error: a.error })
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) return res.status(200).json({ sent: 0, skipped: true, reason: 'FIREBASE_SERVICE_ACCOUNT not set on Vercel' })
  try {
    const sa = JSON.parse(raw)
    const { tokens = [], title = 'رفيق', body = '' } = req.body || {}
    if (!tokens.length || !body) return res.status(200).json({ sent: 0, skipped: true })
    const accessToken = await getAccessToken(sa)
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
