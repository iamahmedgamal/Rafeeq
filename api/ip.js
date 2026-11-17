import { applyCors } from './_cors.js'
export default function handler(req, res) {
  if (applyCors(req, res)) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  const fwd = req.headers['x-forwarded-for']
  const ip = (typeof fwd === 'string' ? fwd.split(',')[0] : Array.isArray(fwd) ? fwd[0] : '') || req.headers['x-real-ip'] || req.socket?.remoteAddress || ''
  res.status(200).json({ ip: String(ip).trim() })
}
