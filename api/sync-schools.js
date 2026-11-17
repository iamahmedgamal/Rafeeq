import { requireStaff } from './_auth.js'
import { getGoogleAccessToken, getServiceAccount, toFsValue } from './_firebaseAdmin.js'

const SOURCE_BASE = 'https://egyptschools.info'

export const SCHOOL_CATEGORIES_10 = [
  'إنترناشونال أمريكي',
  'إنترناشونال بريطاني (IGCSE)',
  'إنترناشونال فرنسي / ألماني',
  'خاصة لغات',
  'خاصة عربي',
  'مدارس النيل',
  'المدارس اليابانية',
  'مدارس المتفوقين STEM',
  'مدارس التكنولوجيا التطبيقية',
  'أزهري'
]

export function stripHtml(html = '') {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function classifySchoolType(rawText = '') {
  const t = String(rawText || '').toLowerCase()
  if (/نيل|nile/.test(t)) return 'مدارس النيل'
  if (/يابان|ejs/.test(t)) return 'المدارس اليابانية'
  if (/stem|متفوقين/.test(t)) return 'مدارس المتفوقين STEM'
  if (/تكنولوجيا تطبيقية|applied tech/.test(t)) return 'مدارس التكنولوجيا التطبيقية'
  if (/أزهر|azhar/.test(t)) return 'أزهري'
  if (/american|أمريك|دبلومة أمريكية/.test(t)) return 'إنترناشونال أمريكي'
  if (/british|igcse|بريطاني|إنجليزي دولي/.test(t)) return 'إنترناشونال بريطاني (IGCSE)'
  if (/french|german|فرنس|ألمان|دولي/.test(t)) return 'إنترناشونال فرنسي / ألماني'
  if (/لغات|language/.test(t)) return 'خاصة لغات'
  if (/عربي|خاص|national/.test(t)) return 'خاصة عربي'
  return 'خاصة لغات'
}

export function normalizeEgyptSchool(raw) {
  if (!raw || typeof raw !== 'object') return null
  const name = stripHtml(raw.title?.rendered || raw.name || '')
  if (!name) return null
  const meta = raw.meta || raw.acf || {}
  const embeddedTerms = Array.isArray(raw._embedded?.['wp:term'])
    ? raw._embedded['wp:term'].flat().map(x => stripHtml(x?.name || '')).filter(Boolean)
    : []
  const areaFromTerm = embeddedTerms.find(t => /تجمع|معادي|نصر|زايد|أكتوبر|هرم|مقطم|رحاب|شروق|جيزة|قاهرة|إسكندرية|دقي|مهندسين|زمالك|مصر الجديدة/.test(t))
  const area = stripHtml(meta._job_location || meta.region || areaFromTerm || raw.area || '')
  const address = stripHtml(meta.address || meta._job_location || raw.address || area || '')
  const phone = stripHtml(meta._job_phone || meta.phone || raw.phone || '')
  const fees = stripHtml(meta.fees || meta.tuition || raw.fees || '')
  const rawTypeHint = [meta.curriculum, meta.school_type, raw.type, ...embeddedTerms, name].filter(Boolean).join(' ')
  const type = classifySchoolType(rawTypeHint)
  const lat = Number(meta.geolocation_lat ?? raw.lat)
  const lng = Number(meta.geolocation_long ?? raw.lng)
  const validCoord = Number.isFinite(lat) && Number.isFinite(lng) && lat >= 21.5 && lat <= 32.0 && lng >= 24.5 && lng <= 37.5

  return {
    id: String(raw.id || name),
    name,
    type,
    area: area || 'مصر',
    address,
    phone,
    fees,
    lat: validCoord ? lat : null,
    lng: validCoord ? lng : null,
    url: raw.link || `${SOURCE_BASE}/`,
    source: 'egyptschools.info'
  }
}

export function filterSchoolsDirectory(list = [], { q = '', type = 'الكل', region = 'الكل', area = 'الكل' } = {}, getGovFn = null) {
  const nq = String(q || '').trim().toLowerCase()
  return list.filter(s => {
    if (type !== 'الكل' && s.type !== type) return false
    if (area !== 'الكل' && s.area !== area) return false
    if (region !== 'الكل' && getGovFn && getGovFn(`${s.area || ''} ${s.name || ''} ${s.address || ''}`) !== region) return false
    if (nq) {
      const hay = `${s.name || ''} ${s.area || ''} ${s.address || ''} ${s.type || ''}`.toLowerCase()
      if (!hay.includes(nq)) return false
    }
    return true
  })
}

async function fetchWpListings(maxPages = 10) {
  const out = []
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'ar-EG,ar;q=0.9,en;q=0.8'
  }
  const endpoints = ['job_listing', 'school', 'posts']
  let activeEp = 'job_listing'
  for (const ep of endpoints) {
    try {
      const probe = await fetch(`${SOURCE_BASE}/wp-json/wp/v2/${ep}?per_page=1`, { headers })
      if (probe.ok) { activeEp = ep; break }
    } catch {}
  }
  for (let page = 1; page <= maxPages; page++) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 7000)
    try {
      const r = await fetch(`${SOURCE_BASE}/wp-json/wp/v2/${activeEp}?per_page=100&page=${page}&_embed`, {
        signal: ctrl.signal,
        headers
      })
      clearTimeout(timer)
      if (!r.ok) break
      const arr = await r.json()
      if (!Array.isArray(arr) || !arr.length) break
      for (const item of arr) {
        const norm = normalizeEgyptSchool(item)
        if (norm) out.push(norm)
      }
      if (arr.length < 100) break
    } catch {
      clearTimeout(timer)
      break
    }
  }
  return out
}

export default async function handler(req, res) {
  res.setHeader?.('Access-Control-Allow-Origin', '*')
  res.setHeader?.('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader?.('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  let triggeredBy = 'cron'
  if (req.method === 'POST') {
    const staff = await requireStaff(req, 'services')
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    triggeredBy = staff.email
  } else if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized cron request' })
  }

  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })

  try {
    const items = await fetchWpListings(10)
    if (!items.length) {
      return res.status(502).json({
        error: 'تعذر جلب المدارس من egyptschools.info حالياً (قد يكون المصدر محجوباً أو غير متاح).',
        itemsCount: 0
      })
    }

    const accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
    const base = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
    const nowIso = new Date().toISOString()

    const saveRes = await fetch(`${base}/schoolsCatalog/egyptschools_info`, {
      method: 'PATCH',
      headers: fsHeaders,
      body: JSON.stringify({
        fields: {
          source: toFsValue('egyptschools.info'),
          sourceUrl: toFsValue(`${SOURCE_BASE}/`),
          count: toFsValue(items.length),
          items: toFsValue(items),
          syncedAt: toFsValue(nowIso),
          syncedBy: toFsValue(triggeredBy)
        }
      })
    })
    if (!saveRes.ok) {
      return res.status(500).json({ error: 'فشل حفظ دليل المدارس في قاعدة البيانات' })
    }

    return res.status(200).json({ ok: true, count: items.length, syncedAt: nowIso })
  } catch (e) {
    console.error('[sync-schools]', e)
    return res.status(500).json({ error: 'Sync error' })
  }
}
