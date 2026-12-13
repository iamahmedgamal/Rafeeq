import { getWebApiKey, firestoreHost, identityToolkitHost } from './_firebaseAdmin.js'

const PROJECT = process.env.FIREBASE_PROJECT_ID || 'rafeeq-22196'
const OWNERS = new Set(['iamahmedgamal.ag@gmail.com', 'rafeeqapp.eg@gmail.com', 'ahmedgamalhq@gmail.com'])

// يتحقق إن اللي بينادي مشرف مسجّل (بريد موثّق) وعنده الصلاحية المطلوبة.
// perm = null → لازم يكون مالك أو superadmin.
// بيرجّع كمان uid بتاع الحساب نفسه: قرار على حساب معيّن لازم يقدر يقارن الفاعل بالهدف،
// والصلاحية لوحدها مش هوية.
export async function requireStaff(req, perm = null) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  if (!token) return { ok: false, status: 401, error: 'Unauthorized' }
  try {
    const r = await fetch(`${identityToolkitHost()}/v1/accounts:lookup?key=${getWebApiKey()}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token })
    })
    const j = await r.json()
    const u = j.users && j.users[0]
    if (!u || !u.email || !u.emailVerified) return { ok: false, status: 401, error: 'Unauthorized' }
    const email = u.email.toLowerCase()
    const uid = u.localId || ''
    if (OWNERS.has(email)) return { ok: true, email, uid, role: 'owner' }
    const d = await fetch(`${firestoreHost()}/v1/projects/${PROJECT}/databases/(default)/documents/admins/${encodeURIComponent(email)}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!d.ok) return { ok: false, status: 403, error: 'Forbidden' }
    const f = (await d.json()).fields || {}
    const role = f.role && f.role.stringValue
    if (role === 'superadmin') return { ok: true, email, uid, role }
    const has = p => !!(f.perms && f.perms.mapValue && f.perms.mapValue.fields && f.perms.mapValue.fields[p] && f.perms.mapValue.fields[p].booleanValue)
    const perms = Array.isArray(perm) ? perm : perm ? [perm] : []
    const allowed = perms.some(has)
    return allowed ? { ok: true, email, uid, role } : { ok: false, status: 403, error: 'Forbidden' }
  } catch {
    return { ok: false, status: 500, error: 'Auth check failed' }
  }
}
