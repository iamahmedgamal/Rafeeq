import { PANEL_HOST_NAMES, PANEL_ORIGINS } from '../src/utils/panelHosts.js'

const EXACT_ORIGINS = new Set([
  ...PANEL_ORIGINS,
  'https://eg.rafeeq.app',
  'https://rafeeq.app',
  'https://www.rafeeq.app',
  'https://rafeeq-eg.pages.dev',
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost',
  'https://localhost'
])

const PATTERN_ORIGINS = [
  /^https:\/\/[a-z0-9-]+\.rafeeq-eg\.pages\.dev$/,
  // A preview deployment of the dashboard is served from <hash>.<panel host>.pages.dev, and the client
  // already sends every API call there to the main site (apiOrigin in src/utils/apiBase.js treats each
  // panel subdomain as a panel host). CORS refused that origin, so a save from a dashboard preview failed
  // in the browser with "تعذر الاتصال بالخادم" while the same build saved fine on the panel domain itself.
  ...PANEL_HOST_NAMES.map(name => new RegExp(`^https://[a-z0-9-]+\\.${name}\\.pages\\.dev$`)),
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

