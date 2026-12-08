import { applyCors } from '../server/_cors.js'
import { requireStaff } from '../server/_auth.js'
import { fromFsValue, getGoogleAccessToken, getServiceAccount, toFsDoc, toFsValue } from '../server/_firebaseAdmin.js'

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
  const endpoints = ['job_listing', 'school']
  let activeEp
  for (const ep of endpoints) {
    try {
      const probe = await fetch(`${SOURCE_BASE}/wp-json/wp/v2/${ep}?per_page=1`, { headers, signal:AbortSignal.timeout(5000) })
      if (probe.status === 403) return []
      if (probe.ok) { activeEp = ep; break }
    } catch {}
  }
  if (!activeEp) return []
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

export const HISTORY_ITEMS_MAX_CHARS = 600000
const CATALOG_DOC_PATH = 'schoolsCatalog/egyptschools_info'
const HISTORY_COLLECTION = 'schoolsCatalogSyncHistory'
const HISTORY_PAGE = 10

// A sync replaces the whole synced list in one write, so the panel keeps the list that was there before the swap.
// Two rows are the same school when they carry the same id, which is what turns a diff into numbers a person can read.
export function diffSchoolItems(before = [], after = []) {
  const byId = list => new Map((Array.isArray(list) ? list : []).filter(row => row && row.id).map(row => [String(row.id), row]))
  const previous = byId(before), next = byId(after)
  let added = 0, removed = 0, changed = 0
  for (const [id, row] of next) {
    if (!previous.has(id)) added++
    else if (JSON.stringify(previous.get(id)) !== JSON.stringify(row)) changed++
  }
  for (const id of previous.keys()) if (!next.has(id)) removed++
  return { added, removed, changed }
}

// The snapshot is only useful if the whole list fits in one document. When it does not, the entry still records what
// happened and says plainly that it cannot be restored, instead of offering a restore that would lose rows.
export function historySnapshot(beforeItems, maxChars = HISTORY_ITEMS_MAX_CHARS) {
  const items = Array.isArray(beforeItems) ? beforeItems : []
  if (JSON.stringify(items).length > maxChars) return { items: [], revertible: false }
  return { items, revertible: true }
}

export function syncSummaryText(entry) {
  if (!entry) return ''
  const base = `قبل: ${entry.beforeCount ?? '—'} · بعد: ${entry.afterCount ?? '—'} · جديد ${entry.added || 0} · اتشال ${entry.removed || 0} · اتغير ${entry.changed || 0}`
  return entry.revertible ? base : `${base} · النسخة دي مش قابلة للاستعادة (القائمة أكبر من حد المستند)`
}

function firestoreBase(sa) {
  return `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
}

async function readDocument(base, headers, path) {
  const response = await fetch(`${base}/${path}`, { headers })
  if (response.status === 404) return null
  if (!response.ok) throw new Error('firestore_read_failed')
  const body = await response.json()
  const out = {}
  for (const [key, value] of Object.entries(body.fields || {})) out[key] = fromFsValue(value)
  return out
}

// A replace, not a merge: the synced list is the whole document, so a leftover row from an older shape would stay
// visible forever if the write merged.
async function replaceDocument(base, headers, path, data) {
  const response = await fetch(`${base}/${path}`, { method: 'PATCH', headers, body: JSON.stringify({ fields: toFsDoc(data) }) })
  if (!response.ok) throw new Error('firestore_write_failed')
  return response.json()
}

async function addDocument(base, headers, collectionId, data) {
  const response = await fetch(`${base}/${collectionId}`, { method: 'POST', headers, body: JSON.stringify({ fields: toFsDoc(data) }) })
  if (!response.ok) throw new Error('firestore_write_failed')
  const body = await response.json()
  return String(body.name || '').split('/').pop()
}

async function listHistory(base, headers) {
  const response = await fetch(`${base}:runQuery`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: HISTORY_COLLECTION }],
        select: { fields: ['at', 'by', 'action', 'beforeCount', 'afterCount', 'beforeSyncedAt', 'added', 'removed', 'changed', 'revertible'].map(fieldPath => ({ fieldPath })) },
        orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }],
        limit: HISTORY_PAGE
      }
    })
  })
  if (!response.ok) throw new Error('firestore_read_failed')
  const rows = await response.json()
  return (Array.isArray(rows) ? rows : [])
    .filter(row => row.document)
    .map(row => {
      const out = { id: String(row.document.name || '').split('/').pop() }
      for (const [key, value] of Object.entries(row.document.fields || {})) out[key] = fromFsValue(value)
      return out
    })
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  let triggeredBy = 'cron'
  const action = String(req.body?.action || 'sync')
  if (req.method === 'POST') {
    const staff = await requireStaff(req, 'services')
    if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
    triggeredBy = staff.email
  } else if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized cron request' })
  }
  if (req.method === 'GET' && action !== 'sync') return res.status(405).json({ error: 'Method not allowed' })

  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT not configured' })

  const base = firestoreBase(sa)
  let accessToken
  try {
    accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
  } catch {
    return res.status(503).json({ error: 'تعذر تجهيز الوصول لقاعدة البيانات دلوقتي. مفيش تغيير حصل.' })
  }
  const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  const nowIso = new Date().toISOString()

  if (action === 'history') {
    try {
      return res.status(200).json({ ok: true, entries: await listHistory(base, fsHeaders) })
    } catch {
      return res.status(503).json({ error: 'تاريخ المزامنة ما اتقرأش. جرّب تاني.' })
    }
  }

  if (action === 'state') {
    try {
      const current = await readDocument(base, fsHeaders, CATALOG_DOC_PATH)
      return res.status(200).json({
        ok: true,
        exists: !!current,
        count: Number(current?.count) || (Array.isArray(current?.items) ? current.items.length : 0),
        syncedAt: String(current?.syncedAt || ''),
        syncedBy: String(current?.syncedBy || '')
      })
    } catch {
      return res.status(503).json({ error: 'حالة القائمة ما اتقرأتش. جرّب تاني.' })
    }
  }

  if (action === 'restore') {
    const historyId = String(req.body?.historyId || '')
    const expectedSyncedAt = String(req.body?.expectedSyncedAt || '')
    if (!/^[A-Za-z0-9_-]{1,120}$/.test(historyId)) return res.status(400).json({ error: 'نسخة غير معروفة.' })
    let entry, current
    try {
      entry = await readDocument(base, fsHeaders, `${HISTORY_COLLECTION}/${historyId}`)
      current = await readDocument(base, fsHeaders, CATALOG_DOC_PATH)
    } catch {
      return res.status(503).json({ error: 'تعذر قراءة النسخة أو القائمة الحالية. مفيش تغيير حصل.' })
    }
    if (!entry) return res.status(404).json({ error: 'النسخة دي مش موجودة.' })
    if (!entry.revertible || !Array.isArray(entry.beforeItems)) return res.status(409).json({ error: 'النسخة دي محفوظة بالملخص بس، مش بالقائمة، فمش ممكن الاستعادة منها.' })
    if (!current) return res.status(409).json({ error: 'القائمة الحالية مش موجودة. اعمل مزامنة جديدة الأول.' })
    if (String(current.syncedAt || '') !== expectedSyncedAt) return res.status(409).json({ error: 'القائمة اتزامنت من بعد النسخة دي. حدّث التاريخ واختار النسخة من جديد.' })

    const restoredItems = entry.beforeItems
    const diff = diffSchoolItems(Array.isArray(current.items) ? current.items : [], restoredItems)
    const snapshot = historySnapshot(current.items)
    try {
      const restoreId = await addDocument(base, fsHeaders, HISTORY_COLLECTION, {
        schemaVersion: 1,
        action: 'restore',
        target: CATALOG_DOC_PATH,
        by: triggeredBy,
        at: nowIso,
        restoredFrom: historyId,
        beforeCount: Number(current.count) || (Array.isArray(current.items) ? current.items.length : 0),
        afterCount: restoredItems.length,
        beforeSyncedAt: String(current.syncedAt || ''),
        added: diff.added,
        removed: diff.removed,
        changed: diff.changed,
        beforeItems: snapshot.items,
        revertible: snapshot.revertible
      })
      await replaceDocument(base, fsHeaders, CATALOG_DOC_PATH, {
        ...current,
        count: restoredItems.length,
        items: restoredItems,
        syncedAt: String(entry.beforeSyncedAt || ''),
        syncedBy: triggeredBy,
        restoredAt: nowIso,
        restoredFrom: historyId
      })
      await addDocument(base, fsHeaders, 'auditLog', {
        action: 'schools_catalog_restore',
        target: CATALOG_DOC_PATH,
        historyId: restoreId,
        restoredFrom: historyId,
        by: triggeredBy,
        ts: nowIso,
        beforeCount: Number(current.count) || 0,
        afterCount: restoredItems.length,
        ...diff
      })
      return res.status(200).json({ ok: true, count: restoredItems.length, restoredFrom: historyId, ...diff })
    } catch {
      return res.status(500).json({ error: 'الاستعادة ما اتأكدتش. راجع التاريخ قبل أي محاولة تانية.' })
    }
  }

  try {
    const items = await fetchWpListings(10)
    if (!items.length) {
      return res.status(502).json({
        error: 'تعذر جلب المدارس من egyptschools.info حالياً (قد يكون المصدر محجوباً أو غير متاح).',
        itemsCount: 0
      })
    }

    let current = null
    try {
      current = await readDocument(base, fsHeaders, CATALOG_DOC_PATH)
    } catch {
      return res.status(503).json({ error: 'مش قادر أقرا القائمة الحالية، فمش هستبدلها من غير نسخة منها. مفيش تغيير حصل.' })
    }
    const beforeItems = Array.isArray(current?.items) ? current.items : []
    const diff = diffSchoolItems(beforeItems, items)
    const snapshot = historySnapshot(beforeItems)
    const beforeCount = Number(current?.count) || beforeItems.length

    let historyId = ''
    try {
      historyId = await addDocument(base, fsHeaders, HISTORY_COLLECTION, {
        schemaVersion: 1,
        action: 'sync',
        target: CATALOG_DOC_PATH,
        by: triggeredBy,
        at: nowIso,
        beforeCount,
        afterCount: items.length,
        beforeSyncedAt: String(current?.syncedAt || ''),
        added: diff.added,
        removed: diff.removed,
        changed: diff.changed,
        beforeItems: snapshot.items,
        revertible: snapshot.revertible
      })
    } catch {
      return res.status(503).json({ error: 'تعذر حفظ نسخة القائمة قبل الاستبدال، فالمزامنة ما اتنفذتش.' })
    }

    const saveRes = await fetch(`${base}/${CATALOG_DOC_PATH}`, {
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
      return res.status(500).json({ error: 'فشل حفظ دليل المدارس في قاعدة البيانات. النسخة اللي قبل المزامنة محفوظة.' })
    }

    try {
      await addDocument(base, fsHeaders, 'auditLog', {
        action: 'schools_catalog_sync',
        target: CATALOG_DOC_PATH,
        historyId,
        by: triggeredBy,
        ts: nowIso,
        beforeCount,
        afterCount: items.length,
        ...diff
      })
    } catch {}

    return res.status(200).json({ ok: true, count: items.length, syncedAt: nowIso, historyId, revertible: snapshot.revertible, ...diff })
  } catch (e) {
    console.error('[sync-schools]', e)
    return res.status(500).json({ error: 'Sync error' })
  }
}
