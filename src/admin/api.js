import { auth } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { PREVIEW_READONLY, PREVIEW_READONLY_MESSAGE } from '../previewReadonly'

// POST to a staff API with the signed-in admin's token. Always resolves: {ok:false,error} on failure,
// with a 20s timeout so a page never spins forever.
export async function adminApi(path, body = {}, timeoutMs = 20000) {
  // A preview build reads everything and writes nothing: the refusal happens here, before the request is made.
  if (PREVIEW_READONLY) return { ok: false, status: 0, code: 'preview_readonly', error: PREVIEW_READONLY_MESSAGE }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const tok = auth.currentUser ? await auth.currentUser.getIdToken() : ''
    const r = await fetch(apiUrl(path), { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify(body) })
    const j = await r.json().catch(() => ({}))
    // A refusal can carry the reason with it (owner grants report the commit's own status); it travels up
    // instead of being dropped, so the screen can show why the write did not land.
    if (!r.ok) return { ok: false, status: r.status, configured: j.configured, code: j.code || (r.status === 404 ? 'service_unavailable' : 'http_error'), commit: j.commit, error: j.error || (r.status === 404 ? 'الخدمة غير متاحة على هذا الخادم' : `خطأ ${r.status}`) }
    return { ok: true, ...j }
  } catch (e) {
    return { ok: false, code: e?.name === 'AbortError' ? 'deadline-exceeded' : 'unavailable', error: e?.name === 'AbortError' ? 'انتهت مهلة الاتصال بالخادم' : 'تعذر الاتصال بالخادم' }
  } finally { clearTimeout(timer) }
}
