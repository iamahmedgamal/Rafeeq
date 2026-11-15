import crypto from 'node:crypto'

const b64url = s => Buffer.from(s).toString('base64url')

export function getServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) return null
  return JSON.parse(raw)
}

export async function getGoogleAccessToken(sa, scopes = ['https://www.googleapis.com/auth/datastore', 'https://www.googleapis.com/auth/firebase.messaging']) {
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: scopes.join(' '),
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

export async function verifyUserToken(req) {
  const API_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyCXXQBZrHaC0c1Mo6PQqF1cN3Zpk60vut8'
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  if (!token) return null
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: token })
  })
  const j = await r.json()
  const u = j.users && j.users[0]
  if (!u || !u.localId) return null
  return { uid: u.localId, email: (u.email || '').toLowerCase(), emailVerified: !!u.emailVerified }
}

export function toFsValue(v) {
  if (v === null || v === undefined) return { nullValue: null }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
  if (typeof v === 'string') return { stringValue: v }
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFsValue) } }
  if (typeof v === 'object') {
    const fields = {}
    for (const [k, val] of Object.entries(v)) fields[k] = toFsValue(val)
    return { mapValue: { fields } }
  }
  return { stringValue: String(v) }
}

export function fromFsValue(v) {
  if (!v) return null
  if ('nullValue' in v) return null
  if ('booleanValue' in v) return v.booleanValue
  if ('integerValue' in v) return Number(v.integerValue)
  if ('doubleValue' in v) return Number(v.doubleValue)
  if ('stringValue' in v) return v.stringValue
  if ('timestampValue' in v) return v.timestampValue
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFsValue)
  if ('mapValue' in v) {
    const out = {}
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) out[k] = fromFsValue(val)
    return out
  }
  return null
}

export function fromFsDoc(doc) {
  const out = {}
  for (const [k, val] of Object.entries(doc.fields || {})) out[k] = fromFsValue(val)
  return out
}
