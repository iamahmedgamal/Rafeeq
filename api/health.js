import { applyCors } from '../server/_cors.js'
import { requireStaff } from '../server/_auth.js'

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  let a = await requireStaff(req, 'analytics')
  if (!a.ok) a = await requireStaff(req, 'settings')
  if (!a.ok) return res.status(a.status).json({ error: a.error })
  res.status(200).json({
    pushConfigured: !!process.env.FIREBASE_SERVICE_ACCOUNT,
    time: new Date().toISOString()
  })
}
