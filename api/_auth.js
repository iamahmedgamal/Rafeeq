const API_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyCXXQBZrHaC0c1Mo6PQqF1cN3Zpk60vut8'
const PROJECT = process.env.FIREBASE_PROJECT_ID || 'rafeeq-22196'
const OWNERS = new Set(['iamahmedgamal.ag@gmail.com', 'rafeeqapp.eg@gmail.com'])

// يتحقق إن اللي بينادي مشرف مسجّل وعنده الصلاحية المطلوبة
export async function requireStaff(req, perm) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  if (!token) return { ok: false, status: 401, error: 'Unauthorized' }
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token })
    })
    const j = await r.json()
    const u = j.users && j.users[0]
    if (!u || !u.email || !u.emailVerified) return { ok: false, status: 401, error: 'Unauthorized' }
    const email = u.email.toLowerCase()
    if (OWNERS.has(email)) return { ok: true, email }
    const d = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/admins/${encodeURIComponent(email)}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!d.ok) return { ok: false, status: 403, error: 'Forbidden' }
    const f = (await d.json()).fields || {}
    const role = f.role && f.role.stringValue
    const allowed = role === 'superadmin' || !!(f.perms && f.perms.mapValue && f.perms.mapValue.fields && f.perms.mapValue.fields[perm] && f.perms.mapValue.fields[perm].booleanValue)
    return allowed ? { ok: true, email } : { ok: false, status: 403, error: 'Forbidden' }
  } catch {
    return { ok: false, status: 500, error: 'Auth check failed' }
  }
}
