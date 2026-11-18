// Staff-only analytics that the browser cannot compute on its own:
// accounts by sign-in method straight from Firebase Authentication, and deleted-account counts.
import { applyCors } from './_cors.js'
import { requireStaff } from './_auth.js'
import { getGoogleAccessToken, getServiceAccount, serverError } from './_firebaseAdmin.js'

export const config = { maxDuration: 60 }
export const MAX_ACCOUNTS_SCANNED = 20000

// Summarises Identity Toolkit user records. Exported for tests.
export function summarizeAccounts(users, now = Date.now()) {
  const byProvider = {}
  let verified = 0, disabled = 0, new7 = 0, new30 = 0, active30 = 0
  for (const u of users) {
    const providers = (u.providerUserInfo || []).map(p => p.providerId)
    const key = providers.length ? providers[0] : (u.phoneNumber ? 'phone' : (u.email ? 'password' : 'anonymous'))
    byProvider[key] = (byProvider[key] || 0) + 1
    if (u.emailVerified) verified++
    if (u.disabled) disabled++
    const created = Number(u.createdAt || 0)
    if (created && now - created <= 7 * 864e5) new7++
    if (created && now - created <= 30 * 864e5) new30++
    const last = Number(u.lastRefreshAt ? Date.parse(u.lastRefreshAt) : u.lastLoginAt || 0)
    if (last && now - last <= 30 * 864e5) active30++
  }
  return { total: users.length, byProvider, verified, disabled, new7, new30, active30 }
}

async function listAllAccounts(projectId, token) {
  const out = []
  let offset = 0
  while (out.length < MAX_ACCOUNTS_SCANNED) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnUserInfo: true, limit: 500, offset: String(offset) })
    })
    if (!r.ok) throw new Error(`accounts:query ${r.status}`)
    const j = await r.json()
    const batch = j.userInfo || []
    out.push(...batch)
    if (batch.length < 500) break
    offset += batch.length
  }
  return { users: out, truncated: out.length >= MAX_ACCOUNTS_SCANNED }
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const staff = await requireStaff(req, ['analytics', 'settings'])
  if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })
  try {
    const { action } = req.body || {}
    if (action !== 'auth_stats') return res.status(400).json({ error: 'Unknown action' })
    const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/identitytoolkit', 'https://www.googleapis.com/auth/cloud-platform'])
    const { users, truncated } = await listAllAccounts(sa.project_id, token)
    const summary = summarizeAccounts(users)
    // deleted accounts are logged without any personal data by /api/account
    let deleted = 0
    try {
      const ds = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      const r = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents:runAggregationQuery`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ds}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'accountDeletions' }] }, aggregations: [{ alias: 'n', count: {} }] } })
      })
      if (r.ok) deleted = Number((await r.json())?.[0]?.result?.aggregateFields?.n?.integerValue || 0)
    } catch {}
    return res.status(200).json({ ok: true, ...summary, deleted, truncated, scannedAt: new Date().toISOString() })
  } catch (e) {
    return serverError(res, e)
  }
}

