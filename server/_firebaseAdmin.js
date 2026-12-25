// Runtime-neutral RS256 signer (Web Crypto): works on Node 18+ and Cloudflare Workers,
// so the same file serves Vercel today and Pages Functions after the move.
async function signJwtRS256(data, pem) {
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), c => c.charCodeAt(0))
  const key = await globalThis.crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  const sig = await globalThis.crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(data))
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const b64url = s => Buffer.from(s).toString('base64url')

// Public Firebase Web API key (identifies the project; it is not a secret).
// Read from the environment so the server never drifts from the configured project.
export function getWebApiKey() {
  return process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY || ''
}

export function getServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) return null
  return JSON.parse(raw)
}

// Access tokens are cached per scope set for ~50 minutes (they live 60) to avoid one OAuth round-trip per request.
const tokenCache = new Map()
export async function getGoogleAccessToken(sa, scopes = ['https://www.googleapis.com/auth/datastore', 'https://www.googleapis.com/auth/firebase.messaging'], force = false) {
  const key = `${sa.client_email}|${scopes.join(' ')}`
  // force drops a cached token a caller was just refused with, so the retry gets a fresh one instead of
  // the same rejected string for the remaining ~50 minutes of its life.
  if (force) tokenCache.delete(key)
  const hit = tokenCache.get(key)
  if (hit && hit.exp > Date.now()) return hit.token
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: scopes.join(' '),
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600
  }))
  const sig = await signJwtRS256(`${header}.${claim}`, sa.private_key)
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${header}.${claim}.${sig}`
  })
  const j = await r.json()
  if (!j.access_token) throw new Error(j.error_description || 'OAuth failed')
  tokenCache.set(key, { token: j.access_token, exp: Date.now() + 50 * 60 * 1000 })
  return j.access_token
}

// Returns null when the token is missing/invalid.
// isAnonymous is true for Firebase anonymous sessions (no email and no linked provider).
export async function verifyUserToken(req) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  if (!token) return null
  const apiKey = getWebApiKey()
  if (!apiKey) throw new Error('FIREBASE_WEB_API_KEY not configured')
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: token })
  })
  const j = await r.json()
  const u = j.users && j.users[0]
  if (!u || !u.localId) return null
  const providers = Array.isArray(u.providerUserInfo) ? u.providerUserInfo : []
  return {
    uid: u.localId,
    email: (u.email || '').toLowerCase(),
    emailVerified: !!u.emailVerified,
    isAnonymous: !u.email && providers.length === 0,
    idToken: token
  }
}

// ---------- Safe document ids & paths ----------
// Every id that comes from a request body must pass this check before it is placed in a Firestore path.
// It blocks "../" path traversal, extra "/" segments and encoded tricks.
export const SAFE_ID_RE = /^[A-Za-z0-9_-]{1,128}$/
export function isSafeId(id) {
  return typeof id === 'string' && SAFE_ID_RE.test(id)
}

// Builds "collection/id/sub/id" after validating every id segment (odd positions).
export function docPath(...segments) {
  for (let i = 1; i < segments.length; i += 2) {
    if (!isSafeId(segments[i])) throw Object.assign(new Error('Invalid id'), { status: 400 })
  }
  return segments.join('/')
}

// ---------- Value conversion ----------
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

export const toFsDoc = obj => Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [k, toFsValue(v)]))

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

// ---------- Partial-update writes ----------
// Keys may be nested with "." (e.g. "members.<uid>"); each segment must be a plain key without dots.
// Only the listed paths are touched — every other field (and its type, e.g. timestamps) is preserved.
function buildMasked(obj) {
  const fields = {}
  const paths = []
  for (const [key, val] of Object.entries(obj)) {
    const segs = key.split('.')
    let cur = fields
    for (let i = 0; i < segs.length - 1; i++) {
      cur[segs[i]] = cur[segs[i]] || { mapValue: { fields: {} } }
      cur = cur[segs[i]].mapValue.fields
    }
    // undefined → the path is in the mask but not in the data, which deletes that field
    if (val !== undefined) cur[segs[segs.length - 1]] = toFsValue(val)
    paths.push(segs.map(maskSegment).join('.'))
  }
  return { fields, paths }
}

// Create-or-guard a document: pass {exists:false} as the precondition and this write both creates the document and
// refuses if it already exists. Do NOT reach for Firestore's `verify` field to do that job. `verify` is accepted by the
// API and is a member of the commit's operation oneof - a probe on 24 December 2026 got 409 ALREADY_EXISTS for a verify
// on an existing document and 400 "oneof field 'operation' is already set. Cannot set 'update'" when combined with an
// update - but it only CHECKS the precondition: it never writes the document. It is also absent from the published v1
// discovery document (schemas.Write.properties lists exactly currentDocument, delete, transform, update, updateMask,
// updateTransforms; the string "verify" appears nowhere in the 323 KB document), so nothing documents the behaviour.
// server/_renewalGrace.js used verify as its replay guard and silently wrote no reference at all, which let one
// transfer grant renewal grace again and again; tests/rules/renewalGraceReference.test.mjs is the guard for that now.
export function partialUpdateWrite(name, obj, precondition) {
  const { fields, paths } = buildMasked(obj)
  const w = { update: { name, fields }, updateMask: { fieldPaths: paths } }
  if (precondition) w.currentDocument = precondition
  return w
}

// Firestore field-path segments need backticks unless they are simple identifiers.
function maskSegment(k) {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) ? k : '`' + k.replace(/\\/g, '\\\\').replace(/`/g, '\\`') + '`'
}

// Query string for a REST PATCH that only touches the given fields.
export function updateMaskQuery(keys) {
  return keys.map(k => `updateMask.fieldPaths=${encodeURIComponent(k.split('.').map(maskSegment).join('.'))}`).join('&')
}

// PATCH only the listed fields of an existing document. Missing document → 404 instead of silently creating one.
//
// A server timestamp is not a value: it is a transform, and a transform needs the document's own name inside a commit.
// When `serverTimestamp` names fields, the write is one commit - the fields, then the transform - so the row never
// exists for a moment without its stamp. The fields that are named are removed from the update body: a value and a
// transform for the same field in one commit would leave whichever the server applied last.
export async function patchFields(base, path, obj, headers, { mustExist = true, serverTimestamp = [] } = {}) {
  const stamped = (Array.isArray(serverTimestamp) ? serverTimestamp : [])
    .filter(key => Object.prototype.hasOwnProperty.call(obj, key))
  if (!stamped.length) {
    const qs = updateMaskQuery(Object.keys(obj)) + (mustExist ? '&currentDocument.exists=true' : '')
    return fetch(`${base}/${path}?${qs}`, { method: 'PATCH', headers, body: JSON.stringify({ fields: buildMasked(obj).fields }) })
  }
  const name = `${base.replace(/^https?:\/\/[^/]+\/v1\//, '')}/${path}`
  const plain = { ...obj }
  for (const key of stamped) delete plain[key]
  const writes = []
  if (Object.keys(plain).length) {
    writes.push({
      update: { name, fields: buildMasked(plain).fields },
      updateMask: { fieldPaths: Object.keys(plain) },
      ...(mustExist ? { currentDocument: { exists: true } } : {})
    })
  }
  writes.push({ transform: { document: name, fieldTransforms: stamped.map(fieldPath => ({ fieldPath, setToServerValue: 'REQUEST_TIME' })) } })
  const response = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) })
  // A refused commit is a row that does not exist, so it has to reach the caller as a failure instead of a response
  // nobody reads: the filing path counts it and says so.
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw Object.assign(new Error(`commit refused (${response.status})`), { status: response.status, detail: String(detail).slice(0, 300) })
  }
  return response
}

// Generic error reply: details go to the server log, never to the client. The reply carries a code as well as the
// words (25 Dec 2026): a 500 with prose only left the screen with nothing to translate, so an English interface showed
// a generic line and the person could not tell a refusal from a dependency that broke. server_error is that code.
export function serverError(res, e) {
  if (e && e.status === 400) return res.status(400).json({ error: 'بيانات غير صالحة', code: 'invalid_uid' })
  console.error('[api]', e)
  return res.status(500).json({ error: 'حصل خطأ في الخادم، حاول مرة أخرى', code: 'server_error' })
}

// One FCM v1 message shape for every server push: high priority on Android, posted to the app's
// "rafeeq_push" channel (created by the app), with string-only data for deep links.
export const PUSH_CHANNEL_ID = 'rafeeq_push'
export function fcmMessage(token, title, body, data = {}) {
  const d = Object.fromEntries(Object.entries(data || {}).map(([k, v]) => [k, String(v ?? '')]))
  return {
    message: {
      token,
      notification: { title: String(title || 'رفيق').slice(0, 80), body: String(body || '').slice(0, 400) },
      ...(Object.keys(d).length ? { data: d } : {}),
      android: { priority: 'HIGH', notification: { channel_id: PUSH_CHANNEL_ID, default_sound: true, icon: 'ic_stat_rafeeq', color: '#0F766E' } },
      webpush: { headers: { Urgency: 'high' } }
    }
  }
}

// FCM answers 404 / UNREGISTERED (or 400 INVALID_ARGUMENT for a malformed token) when a device token is dead.
export async function isDeadTokenResponse(r) {
  if (r.ok) return false
  if (r.status === 404) return true
  try { const j = await r.clone().json(); const s = JSON.stringify(j); return /UNREGISTERED|registration-token-not-registered/.test(s) || (r.status === 400 && /INVALID_ARGUMENT/.test(s) && /token/i.test(s)) } catch { return false }
}

