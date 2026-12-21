import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { PREVIEW_READONLY, PREVIEW_READONLY_MESSAGE } from '../previewReadonly'

// Ending the session is one call so the three ways it can end read the same to the screen.
async function endSession() { try { await signOut(auth) } catch { /* the gate reads the missing user either way */ } }

// POST to a staff API with the signed-in admin's token. Always resolves: {ok:false,error} on failure,
// with a 20s timeout so a page never spins forever.
export async function adminApi(path, body = {}, timeoutMs = 20000) {
  // A preview build reads everything and writes nothing: the refusal happens here, before the request is made.
  if (PREVIEW_READONLY) return { ok: false, status: 0, code: 'preview_readonly', error: PREVIEW_READONLY_MESSAGE }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    // An expired session is not a network error and not a permission problem: the person needs to sign in again, and the
    // only screen that says so is the gate. So a missing user, a refresh that fails, or a 401 from the server ends the
    // session here and the gate draws itself, instead of leaving a signed-in-looking console full of «حصل خطأ أثناء
    // التحميل» (21 Dec 2026: that is exactly what an expired token looked like).
    if (!auth.currentUser) return { ok: false, status: 401, code: 'signed_out', error: 'انتهت الجلسة — سجّل الدخول من جديد' }
    let tok = ''
    try { tok = await auth.currentUser.getIdToken() } catch { await endSession(); return { ok: false, status: 401, code: 'signed_out', error: 'انتهت الجلسة — سجّل الدخول من جديد' } }
    const r = await fetch(apiUrl(path), { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify(body) })
    const j = await r.json().catch(() => ({}))
    // A refusal can carry the reason with it (owner grants report the commit's own status); it travels up
    // instead of being dropped, so the screen can show why the write did not land.
    if (r.status === 401) { await endSession(); return { ok: false, status: 401, code: 'signed_out', error: 'انتهت الجلسة — سجّل الدخول من جديد' } }
    if (!r.ok) return { ok: false, status: r.status, configured: j.configured, code: j.code || (r.status === 404 ? 'service_unavailable' : 'http_error'), commit: j.commit, error: j.error || (r.status === 404 ? 'الخدمة غير متاحة على هذا الخادم' : `خطأ ${r.status}`) }
    return { ok: true, ...j }
  } catch (e) {
    return { ok: false, code: e?.name === 'AbortError' ? 'deadline-exceeded' : 'unavailable', error: e?.name === 'AbortError' ? 'انتهت مهلة الاتصال بالخادم' : 'تعذر الاتصال بالخادم' }
  } finally { clearTimeout(timer) }
}
