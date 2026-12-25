import {handlePriceSubscriptions} from '../server/_priceSubscriptions.js'
import { handleLocalGold } from '../server/_localGold.js'
import { handleExchangeRates, refreshFxFromCron } from '../server/_exchangeRates.js'
import { getSharedGold } from '../server/_localGold.js'
import { handleExchangeRates as handleLegacyExchangeRates } from '../server/_exchangeRatesLegacy.js'
import { applyCors } from '../server/_cors.js'
import { secretMatches } from '../server/_cronSecret.js'

const COUNTRY_NAMES_AR = {
  EG: '🇪🇬 مصر',
  SA: '🇸🇦 السعودية',
  AE: '🇦🇪 الإمارات',
  KW: '🇰🇼 الكويت',
  QA: '🇶🇦 قطر',
  BH: '🇧🇭 البحرين',
  OM: '🇴🇲 عُمان',
  JO: '🇯🇴 الأردن',
  LB: '🇱🇧 لبنان',
  PS: '🇵🇸 فلسطين',
  SD: '🇸🇩 السودان',
  LY: '🇱🇾 ليبيا',
  MA: '🇲🇦 المغرب',
  TN: '🇹🇳 تونس',
  DZ: '🇩🇿 الجزائر',
  IQ: '🇮🇶 العراق',
  SY: '🇸🇾 سوريا',
  YE: '🇾🇪 اليمن',
  DE: '🇩🇪 ألمانيا',
  GB: '🇬🇧 بريطانيا',
  US: '🇺🇸 أمريكا',
  CA: '🇨🇦 كندا',
  FR: '🇫🇷 فرنسا',
  IT: '🇮🇹 إيطاليا',
  TR: '🇹🇷 تركيا'
}

// Quran radio: the station's stream URLs answer with a redirect to a plain
// http:// address, which browsers and the app WebView block as mixed content.
// The same tokenised address also works over https, so redirect to that.
const RADIO_ENTRIES = [
  'https://stream.radiojar.com/8s5u5tpdtwzuv',
  'https://n0a.radiojar.com/8s5u5tpdtwzuv',
  'https://n12.radiojar.com/8s5u5tpdtwzuv'
]

export function toHttpsRadioUrl(location) {
  try {
    const u = new URL(location)
    if (!/(^|\.)radiojar\.com$/i.test(u.hostname)) return ''
    u.protocol = 'https:'
    return u.toString()
  } catch { return '' }
}

async function handleRadio(req, res) {
  const ctrlTimeout = 5000
  for (const entry of RADIO_ENTRIES) {
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), ctrlTimeout)
      const r = await fetch(entry, { redirect: 'manual', signal: ctrl.signal, headers: { 'user-agent': 'Mozilla/5.0 Rafeeq' } })
      clearTimeout(t)
      try { r.body?.cancel?.() } catch {}
      const loc = r.headers.get('location')
      const target = loc ? toHttpsRadioUrl(loc) : ''
      if (r.status >= 300 && r.status < 400 && target) {
        res.setHeader('Cache-Control', 'no-store')
        return res.redirect(302, target)
      }
    } catch {}
  }
  res.status(502).json({ error: 'radio_unavailable', code: 'radio_unavailable' })
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  // Hourly price refresh triggered by the public-repo cron workflow. No user auth:
  // only the CRON_SECRET bearer token works, and both refreshers keep their own hourly slot gates.
  if (req.query?.action === 'refresh_prices_cron') {
    res.setHeader('Cache-Control', 'no-store')
    const secret = process.env.CRON_SECRET
    if (req.method !== 'POST' || !secretMatches(req.headers['authorization'], secret))
      return res.status(401).json({ error: 'auth' })
    const [fx, gold] = await Promise.allSettled([refreshFxFromCron(), getSharedGold()])
    return res.status(200).json({
      fx: fx.status === 'fulfilled' ? fx.value : { ok: false, reason: 'error', detail: String(fx.reason?.message || fx.reason || '').slice(0, 40) },
      gold: gold.status === 'fulfilled'
        ? { ok: Boolean(gold.value.snapshot) && !gold.value.stale, reason: gold.value.snapshot ? (gold.value.stale ? 'stale' : 'fresh') : (gold.value.detail || 'empty'), detail: gold.value.detail || null, retryAtMs: Number.isFinite(gold.value.retryAtMs) ? gold.value.retryAtMs : null, lastSuccessMs: Number.isFinite(gold.value.lastSuccessMs) ? gold.value.lastSuccessMs : null, generatedAt: gold.value.snapshot?.generatedAt || null }
        : { ok: false, reason: 'error', detail: String(gold.reason?.message || gold.reason || '').slice(0, 40) } })
  }
  if (req.query?.action === 'daily_gold_preferences') return handlePriceSubscriptions(req, res)
  if (req.query?.action === 'local_gold_v1') return handleLocalGold(req, res)
  // Versioned fixed action preserves installed300's source contract and attribution.
  if (req.query?.action === 'exchange_rates') return handleLegacyExchangeRates(req, res)
  if (req.query?.action === 'exchange_rates_geneh_v1') return handleExchangeRates(req, res)
  if (req.query?.radio !== undefined || /[?&]radio(=|&|$)/.test(String(req.url || ''))) return handleRadio(req, res)
  const fwd = req.headers['x-forwarded-for']
  const ip = (typeof fwd === 'string' ? fwd.split(',')[0] : Array.isArray(fwd) ? fwd[0] : '') || req.headers['x-real-ip'] || req.socket?.remoteAddress || ''
  const cf = req.cf || {}
  const countryCode = String(req.headers['x-vercel-ip-country'] || req.headers['cf-ipcountry'] || cf.country || '').trim().toUpperCase()
  let city = ''
  try { city = decodeURIComponent(String(req.headers['x-vercel-ip-city'] || cf.city || '').trim()) } catch { city = String(req.headers['x-vercel-ip-city'] || cf.city || '').trim() }
  const region = String(req.headers['x-vercel-ip-country-region'] || cf.regionCode || cf.region || '').trim()
  const timezone = String(req.headers['x-vercel-ip-timezone'] || cf.timezone || '').trim()
  const countryName = COUNTRY_NAMES_AR[countryCode] || (countryCode ? countryCode : '')
  res.status(200).json({
    ip: String(ip).trim(),
    country: countryCode,
    countryName,
    city,
    region,
    timezone
  })
}
