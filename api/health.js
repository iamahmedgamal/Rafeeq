import { applyCors } from '../server/_cors.js'
import { cachedAnalytics } from '../server/_playAnalytics.js'
import { playReleases } from '../server/_playReleases.js'
import { playReviews } from '../server/_playReviews.js'
import { requireStaff } from '../server/_auth.js'

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method === 'POST' && req.body?.action === 'play_analytics') {
    const actor = await requireStaff(req, null, { strictRead: true })
    if (!actor.ok) {
      const code = actor.status === 401 ? 'sign_in_required' : actor.status === 403 ? 'forbidden' : 'source_unavailable'
      return res.status(actor.status).json({ code, error: code })
    }
    if (actor.role !== 'owner') return res.status(403).json({ code: 'forbidden', error: 'forbidden' })
    res.setHeader('Cache-Control', 'private, no-store')
    try { return res.status(200).json(await cachedAnalytics(String(req.body.version || ''))) }
    catch (e) {
      const code = e.code === 'invalid_version' ? 'invalid_version' : 'play_unavailable'
      return res.status(code === 'invalid_version' ? 400 : 503).json({ code, configured: true, error: code })
    }
  }
  if (req.method === 'POST' && req.body?.action === 'play_releases') {
    const actor = await requireStaff(req, null, { strictRead: true })
    if (!actor.ok) {
      const code = actor.status === 401 ? 'sign_in_required' : actor.status === 403 ? 'forbidden' : 'source_unavailable'
      return res.status(actor.status).json({ code, error: code })
    }
    if (actor.role !== 'owner') return res.status(403).json({ code: 'forbidden', error: 'forbidden' })
    res.setHeader('Cache-Control', 'private, no-store')
    try { return res.status(200).json(await playReleases()) }
    catch (e) {
      // A refused read is reported as itself: no permission is not the same as Google being down, and
      // the screen falls back to the last console read either way.
      const code = e.code === 'forbidden' ? 'forbidden' : e.code === 'not_configured' ? 'not_configured' : 'play_unavailable'
      // The missing variable is named, so the screen can say what to configure instead of "unavailable".
      return res.status(code === 'not_configured' ? 503 : code === 'forbidden' ? 403 : 503).json({ code, error: code, ...(e.envVar ? { envVar: e.envVar } : {}) })
    }
  }
  if (req.method === 'POST' && req.body?.action === 'play_reviews') {
    const actor = await requireStaff(req, null, { strictRead: true })
    if (!actor.ok) {
      const code = actor.status === 401 ? 'sign_in_required' : actor.status === 403 ? 'forbidden' : 'source_unavailable'
      return res.status(actor.status).json({ code, error: code })
    }
    if (actor.role !== 'owner') return res.status(403).json({ code: 'forbidden', error: 'forbidden' })
    res.setHeader('Cache-Control', 'private, no-store')
    try { return res.status(200).json(await playReviews()) }
    catch (e) {
      const code = e.code === 'forbidden' ? 'forbidden' : e.code === 'not_configured' ? 'not_configured' : 'play_unavailable'
      return res.status(503).json({ code, error: code, envVar: e.envVar || null })
    }
  }
  let a = await requireStaff(req, 'analytics')
  if (!a.ok) a = await requireStaff(req, 'settings')
  if (!a.ok) return res.status(a.status).json({ error: a.error })
  res.status(200).json({
    pushConfigured: !!process.env.FIREBASE_SERVICE_ACCOUNT,
    time: new Date().toISOString()
  })
}
