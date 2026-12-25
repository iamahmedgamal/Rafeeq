// Read-only Auth analytics. No account mutation and no new deployed endpoint.
import { requireStaff } from './_auth.js'
import { getGoogleAccessToken, getServiceAccount, serverError } from './_firebaseAdmin.js'

export const MAX_ACCOUNTS_SCANNED = 20000

export function summarizeAccounts(users, now = Date.now()) {
  const providerCounts = new Map()
  let verified = 0, disabled = 0, new7 = 0, new30 = 0, active30 = 0, linkedMultiple = 0, customAuth = 0
  for (const u of users) {
    const providers = [...new Set((Array.isArray(u.providerUserInfo) ? u.providerUserInfo : [])
      .map(p => p?.providerId).filter(p => typeof p === 'string' && p.trim()))]
    // Memberships overlap. Array order does not establish the original sign-in method.
    // Email, phone and an empty provider list do not establish anonymous/password sign-in.
    for (const key of providers.length ? providers : ['unknown']) providerCounts.set(key, (providerCounts.get(key) || 0) + 1)
    if (providers.length > 1) linkedMultiple++
    if (u.customAuth === true) customAuth++
    if (u.emailVerified === true) verified++
    if (u.disabled === true) disabled++
    const created = Number(u.createdAt)
    if (Number.isFinite(created) && created > 0 && created <= now) {
      if (now - created <= 7 * 864e5) new7++
      if (now - created <= 30 * 864e5) new30++
    }
    const activity = [Number(u.lastLoginAt), Date.parse(u.lastRefreshAt)]
      .filter(value => Number.isFinite(value) && value > 0 && value <= now)
    if (activity.length && now - Math.max(...activity) <= 30 * 864e5) active30++
  }
  return { total: users.length, byProvider: Object.fromEntries(providerCounts), providerMode: 'linked-memberships', anonymousCount: null, linkedMultiple, customAuth, verified, disabled, new7, new30, active30 }
}

export async function listAllAccounts(projectId, token, fetcher = fetch) {
  const out = []
  let offset = 0
  while (out.length < MAX_ACCOUNTS_SCANNED) {
    const r = await fetcher(`https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnUserInfo: true, limit: 500, offset: String(offset) })
    })
    if (!r.ok) throw new Error(`accounts:query ${r.status}`)
    const j = await r.json()
    // Google omits an empty repeated field. Other malformed values are not zero accounts.
    if (j.userInfo !== undefined && !Array.isArray(j.userInfo)) throw new Error('Invalid account response')
    const batch = j.userInfo || []
    if (batch.some(user => !user || typeof user !== 'object' || Array.isArray(user) || typeof user.localId !== 'string' || !user.localId)) throw new Error('Invalid account record')
    out.push(...batch)
    if (batch.length < 500) break
    offset += batch.length
  }
  const bounded = out.slice(0, MAX_ACCOUNTS_SCANNED)
  const unique = new Map(bounded.map(user => [user.localId, user]))
  return { users: [...unique.values()], truncated: out.length >= MAX_ACCOUNTS_SCANNED }
}

export async function readDeletionCount(read) {
  try {
    const r = await read()
    if (!r.ok) return { deleted: null, deletedState: [401, 403].includes(r.status) ? 'forbidden' : 'unavailable' }
    const payload = await r.json()
    const value = payload?.[0]?.result?.aggregateFields?.n?.integerValue
    if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value))) return { deleted: null, deletedState: 'invalid' }
    return { deleted: Number(value), deletedState: 'ready' }
  } catch {
    return { deleted: null, deletedState: 'unavailable' }
  }
}

export async function handleAuthStats(req, res) {
  const staff = await requireStaff(req, ['analytics', 'settings'])
  if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'خدمة إحصائيات الدخول غير مهيأة.', code: 'auth_stats_unconfigured', configured: false })
  try {
    const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/identitytoolkit', 'https://www.googleapis.com/auth/cloud-platform'])
    const { users, truncated } = await listAllAccounts(sa.project_id, token)
    const summary = summarizeAccounts(users)
    const deletion = await readDeletionCount(async () => {
      const ds = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      return fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents:runAggregationQuery`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ds}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'accountDeletions' }] }, aggregations: [{ alias: 'n', count: {} }] } })
      })
    })
    return res.status(200).json({ ok: true, ...summary, ...deletion, truncated, scannedAt: new Date().toISOString() })
  } catch (e) {
    return serverError(res, e)
  }
}
