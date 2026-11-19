import { applyCors } from '../server/_cors.js'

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

export default function handler(req, res) {
  if (applyCors(req, res)) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  const fwd = req.headers['x-forwarded-for']
  const ip = (typeof fwd === 'string' ? fwd.split(',')[0] : Array.isArray(fwd) ? fwd[0] : '') || req.headers['x-real-ip'] || req.socket?.remoteAddress || ''
  const countryCode = String(req.headers['x-vercel-ip-country'] || req.headers['cf-ipcountry'] || '').trim().toUpperCase()
  let city = ''
  try { city = decodeURIComponent(String(req.headers['x-vercel-ip-city'] || '').trim()) } catch { city = String(req.headers['x-vercel-ip-city'] || '').trim() }
  const region = String(req.headers['x-vercel-ip-country-region'] || '').trim()
  const timezone = String(req.headers['x-vercel-ip-timezone'] || '').trim()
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
