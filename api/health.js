import { applyCors } from '../server/_cors.js'
import { cachedAnalytics } from '../server/_playAnalytics.js'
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
  let a = await requireStaff(req, 'analytics')
  if (!a.ok) a = await requireStaff(req, 'settings')
  if (!a.ok) return res.status(a.status).json({ error: a.error })
  res.status(200).json({
    pushConfigured: !!process.env.FIREBASE_SERVICE_ACCOUNT,
    time: new Date().toISOString()
  })
}
