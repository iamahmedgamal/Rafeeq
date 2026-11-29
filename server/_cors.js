import { PANEL_ORIGINS } from '../src/utils/panelHosts.js'

const EXACT_ORIGINS = new Set([
  ...PANEL_ORIGINS,
  'https://eg.rafeeq.app',
  'https://rafeeq.app',
  'https://www.rafeeq.app',
  'https://rafeeq-eg.vercel.app',
  'https://rafeeq-eg.pages.dev',
  'https://rafeeq-iamahmedgamalag-1645.vercel.app',
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost',
  'https://localhost'
])

const PATTERN_ORIGINS = [
  /^https:\/\/[a-z0-9-]+\.rafeeq-eg\.pages\.dev$/,
  /^https:\/\/rafeeq-[a-z0-9-]+-iamahmedgamalag-1645\.vercel\.app$/,
  /^http:\/\/localhost:\d{2,5}$/,
  /^http:\/\/127\.0\.0\.1:\d{2,5}$/
]

export function isAllowedOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false
  const clean = origin.trim().replace(/\/+$/, '')
  if (EXACT_ORIGINS.has(clean)) return true
  return PATTERN_ORIGINS.some(rx => rx.test(clean))
}

export function applyCors(req, res, methods = 'GET, POST, OPTIONS') {
  const origin = req?.headers?.origin
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader?.('Access-Control-Allow-Origin', origin)
    res.setHeader?.('Vary', 'Origin')
  }
  res.setHeader?.('Access-Control-Allow-Methods', methods)
  res.setHeader?.('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Cron-Secret')
  if (origin && !isAllowedOrigin(origin)) {
    if (req?.method === 'OPTIONS') {
      res.status(403).json({ error: 'Origin not allowed' })
      return true
    }
  }
  return false
}

