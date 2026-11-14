import { requireStaff } from './_auth.js'

export default async function handler(req, res) {
  let a = await requireStaff(req, 'analytics')
  if (!a.ok) a = await requireStaff(req, 'settings')
  if (!a.ok) return res.status(a.status).json({ error: a.error })
  res.status(200).json({
    pushConfigured: !!process.env.FIREBASE_SERVICE_ACCOUNT,
    time: new Date().toISOString()
  })
}
