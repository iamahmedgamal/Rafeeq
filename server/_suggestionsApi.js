// Actions for the suggestion queue: a reviewer's decision, a reviewer's discard, and a person reporting a barcode the
// app could not place.
import { applyCors } from './_cors.js'
import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, partialUpdateWrite, serverError, verifyUserToken } from './_firebaseAdmin.js'
import { countBarcodeMiss, discardRow, reviewSuggestion } from './_suggestions.js'

// How many barcode reports one account may add in an hour. The counter is what a reviewer sorts the queue by, so it
// is worth keeping honest, and the limit lives on the account rather than on the code: the stored row never says
// who reported a barcode.
const BARCODE_WINDOW_MS = 60 * 60 * 1000
const BARCODE_MAX_PER_WINDOW = 20

// The suggestion queue's API lives here, not in its own file under api/: the Hobby plan allows twelve serverless
// functions and the shared account function is the one that dispatches these actions. The Cloudflare router keeps the
// /api/suggestions path pointing here as well, so a client that was shipped before this move keeps working.
export async function handleSuggestions(req, res) {
  if (applyCors(req, res, 'POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'الخدمة غير متاحة على هذا الخادم', code: 'service_unavailable' })

  const path = `projects/${sa.project_id}/databases/(default)/documents`
  const base = `https://firestore.googleapis.com/v1/${path}`
  const { action } = req.body || {}

  if (action === 'review') {
    const staff = await requireStaff(req, 'catalog')
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    try {
      const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      const { id, decision, source = '', reasonCode = '', note = '', expected = '', lat = '', lng = '' } = req.body || {}
      const result = await reviewSuggestion({
        base, path, headers, suggestionId: String(id || ''), decision, source, reasonCode, note, staff, expected,
        coords: { lat, lng }
      })
      if (result.error) return res.status(result.status).json({ error: result.error })
      return res.status(200).json({ ok: true, points: result.points })
    } catch (error) { return serverError(res, error) }
  }

  if (action === 'discard') {
    const staff = await requireStaff(req, 'catalog')
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    try {
      const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      const result = await discardRow({
        base, path, headers, collection: String(req.body?.collection || 'suggestions'), id: String(req.body?.id || ''), reason: String(req.body?.reason || ''), staff
      })
      if (result.error) return res.status(result.status).json({ error: result.error })
      return res.status(200).json({ ok: true })
    } catch (error) { return serverError(res, error) }
  }

  if (action === 'barcode_miss') {
    const user = await verifyUserToken(req)
    if (!user) return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' })
    // Anonymous sessions are free to mint, so they cannot add to a counter a reviewer uses to order the queue.
    if (user.isAnonymous || !user.email) return res.status(403).json({ error: 'سجّل الدخول بحساب جوجل عشان يتحسب بلاغك', code: 'login_required' })
    try {
      const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
      const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      const now = Date.now()
      const limitId = `bcm_${user.uid}`
      const limitResponse = await fetch(`${base}/rateLimits/${encodeURIComponent(limitId)}`, { headers })
      const limitRaw = limitResponse.ok ? await limitResponse.json() : null
      const limit = limitRaw ? fromFsDoc(limitRaw) : null
      const windowStart = Number(limit?.windowStartMs || 0)
      const inWindow = now - windowStart < BARCODE_WINDOW_MS
      const used = inWindow ? Number(limit?.count || 0) : 0
      if (used >= BARCODE_MAX_PER_WINDOW) {
        return res.status(429).json({ error: 'بلّغت عن باركودات كتير في وقت قصير. جرّب بعد شوية.', code: 'rate_limited' })
      }
      // The counter is written against the version it was read at: two reports arriving together would otherwise both
      // read 0 and both write 1, and the window would count one report instead of two. A refused write is logged like
      // any other refused counter write - the report itself is not lost, and the count can only come out short.
      const limitWrite = partialUpdateWrite(`${path}/rateLimits/${limitId}`, {
        uid: user.uid,
        windowStartMs: inWindow ? windowStart : now,
        count: used + 1,
        updatedAt: new Date(now).toISOString()
      }, limitRaw?.updateTime ? { updateTime: limitRaw.updateTime } : { exists: false })
      // The limit is abuse control, not the report itself: a refused counter write is not a reason to lose the
      // report, but the answer is still read so the failure is visible in the logs instead of disappearing.
      const limitCommit = await fetch(`${base}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes: [limitWrite] }) }).catch(() => null)
      if (!limitCommit || !limitCommit.ok) console.warn('[suggestions] rate-limit write refused', limitCommit?.status || 'no-response')

      const result = await countBarcodeMiss({
        base, path, headers,
        gtin: req.body?.gtin,
        name: req.body?.name,
        appVersion: req.body?.appVersion
      })
      if (result.error) return res.status(result.status).json({ error: result.error })
      return res.status(200).json({ ok: true, count: result.count })
    } catch (error) { return serverError(res, error) }
  }

  return res.status(400).json({ error: 'طلب غير معروف' })
}
