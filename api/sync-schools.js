import { applyCors } from '../server/_cors.js'
import { requireStaff } from '../server/_auth.js'
import { fromFsValue, getGoogleAccessToken, getServiceAccount, toFsDoc, toFsValue } from '../server/_firebaseAdmin.js'
import { SCHOOLS } from '../src/data/schools.js'
import { secretMatches } from '../server/_cronSecret.js'

const SOURCE_BASE = 'https://egyptschools.info'
// How many names a preview returns per bucket: enough to recognise the change, small enough to read on a phone.
export const PREVIEW_SAMPLE = 12

// One list for the guard and the dispatch below. 'sync' is the default and the writing path, so it is the one
// entry with no branch of its own; every other entry must have an `action === '<name>'` branch further down,
// and tests/edgeRequestGuards20261222.test.mjs fails if the two ever drift apart.
export const SYNC_ACTIONS = Object.freeze(['sync', 'preview', 'history', 'state', 'restore'])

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
const CATALOG_COLLECTION = 'schoolsCatalog'
const HISTORY_COLLECTION = 'schoolsCatalogSyncHistory'
const HISTORY_PAGE = 10
// One document per school. The whole-list document could not hold the catalog: 821 rows serialise to 1,223,761
// characters, and Firestore rejects any document over 1,048,576 bytes, so every sync of a real source failed on the
// write. A document per school has no ceiling to hit and makes a single school editable on its own.
export const SCHOOL_SEED_BATCH = 400
const DOC_ID = /^[A-Za-z0-9._-]{1,200}$/

// Key order is not content: two rows that differ only in how their fields are ordered are the same school, and a
// hash that said otherwise would rewrite all 954 documents on every run.
export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']'
  return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + stableStringify(value[key])).join(',') + '}'
}

// The hash is stored on the document and must never be part of what it hashes, or every run would see a change.
export function schoolContentHash(row) {
  const { contentHash, ...rest } = row && typeof row === 'object' ? row : {}
  const text = stableStringify(rest)
  let hash = 0xcbf29ce484222325n
  const prime = 0x100000001b3n
  for (let i = 0; i < text.length; i++) {
    hash ^= BigInt(text.charCodeAt(i))
    hash = (hash * prime) & 0xffffffffffffffffn
  }
  return hash.toString(16).padStart(16, '0')
}

// The catalog is two lists that share one collection: the curated guide that ships in the app, and the source. They
// carry different ids, so a shared id would mean the same school twice and the first copy wins.
export function buildSeedRows({ builtin = [], source = [] } = {}) {
  const seen = new Map()
  for (const row of [...builtin, ...source]) {
    if (!row || typeof row.id !== 'string' || !DOC_ID.test(row.id)) continue
    if (seen.has(row.id)) continue
    seen.set(row.id, row)
  }
  return [...seen.values()]
}

// A write plan, not a write: what is missing, what actually differs, and what the cloud holds that the source no
// longer names. The last group is reported and never deleted - an entry a person made in the panel must survive a
// source that stopped listing it.
export function planSchoolSeed({ existingHashes = new Map(), rows = [] } = {}) {
  const writes = []
  let unchanged = 0
  const seen = new Set()
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || !DOC_ID.test(row.id)) continue
    if (seen.has(row.id)) continue
    seen.add(row.id)
    const hash = schoolContentHash(row)
    const before = existingHashes.get(row.id)
    if (before === hash) { unchanged++; continue }
    writes.push({ id: row.id, action: before ? 'update' : 'create', hash, data: { ...row, contentHash: hash } })
  }
  const stale = [...existingHashes.keys()].filter(id => !seen.has(id))
  return { writes, unchanged, stale, total: seen.size }
}

async function listSchoolHashes(base, headers) {
  const out = new Map()
  const metaId = CATALOG_DOC_PATH.split('/').pop()
  let token = ''
  for (let page = 0; page < 20; page++) {
    const url = `${base}/${CATALOG_COLLECTION}?pageSize=300&mask.fieldPaths=contentHash${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`
    const response = await fetch(url, { headers })
    if (response.status === 404) return out
    if (!response.ok) throw new Error('firestore_read_failed')
    const body = await response.json()
    for (const document of Array.isArray(body.documents) ? body.documents : []) {
      const id = String(document.name || '').split('/').pop()
      // The count document lives in this collection and is not a school: counting it as one the source stopped
      // listing would report a phantom row on every run.
      if (!id || id === metaId) continue
      const hash = document.fields?.contentHash ? fromFsValue(document.fields.contentHash) : ''
      out.set(id, String(hash || ''))
    }
    token = body.nextPageToken || ''
    if (!token) break
  }
  return out
}

// The aggregation body the Firestore REST API actually accepts: `aggregations` sits beside `structuredQuery`, not
// inside it, and the result is read from the aggregation's alias. The first version put it inside and read a field
// called `count`, so every call came back 400 and the screen said the document count had not been read.
export function countQueryBody(collectionId) {
  return { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId }] }, aggregations: [{ count: {}, alias: 'total' }] } }
}

// A count the response did not carry is null, never zero.
export function readCountResponse(rows) {
  const value = Array.isArray(rows) ? rows[0]?.result?.aggregateFields?.total : null
  if (!value) return null
  const counted = Number(fromFsValue(value))
  return Number.isFinite(counted) ? counted : null
}

async function countSchoolDocs(base, headers) {
  const response = await fetch(`${base}:runAggregationQuery`, {
    method: 'POST',
    headers,
    body: JSON.stringify(countQueryBody(CATALOG_COLLECTION))
  })
  if (!response.ok) return null
  const counted = readCountResponse(await response.json())
  if (counted === null) return null
  // The count document is in the collection too, and it is not a school.
  return Math.max(0, counted - 1)
}

async function commitSchoolWrites(base, headers, writes) {
  let written = 0
  for (let at = 0; at < writes.length; at += SCHOOL_SEED_BATCH) {
    const batch = writes.slice(at, at + SCHOOL_SEED_BATCH)
    const response = await fetch(`${base}:commit`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ writes: batch.map(row => ({ update: { name: `projects/${base.split("/projects/")[1]}/${CATALOG_COLLECTION}/${row.id}`, fields: toFsDoc(row.data) } })) })
    })
    if (!response.ok) throw new Error('firestore_write_failed')
    written += batch.length
  }
  return written
}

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

// There is deliberately no whole-document writer for the catalog anymore: the app reads one document per school, so
// writing the list back into the meta document answered 200 with a count while nothing the app reads had changed.
// Every write goes through commitSchoolWrites, which updates those documents and has no delete path.

// The audit line is the record that this ran. If it could not be written the work still happened, so the
// caller gets false and says so in its response instead of dropping the failure: nobody should read a
// successful sync and wonder later why there is no trace of it.
export async function writeAudit(base, headers, data) {
  try { await addDocument(base, headers, 'auditLog', data); return true } catch { return false }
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
  } else if (!secretMatches(req.headers.authorization, process.env.CRON_SECRET)) {
    return res.status(401).json({ error: 'Unauthorized cron request' })
  }
  if (req.method === 'GET' && action !== 'sync') return res.status(405).json({ error: 'Method not allowed' })
  // An unknown action must never fall through to a full writing sync.
  if (!SYNC_ACTIONS.includes(action)) return res.status(400).json({ error: 'Unknown action' })

  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'الخدمة غير متاحة على هذا الخادم', code: 'service_unavailable' })

  const base = firestoreBase(sa)
  let accessToken
  try {
    accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
  } catch {
    return res.status(503).json({ error: 'تعذر تجهيز الوصول لقاعدة البيانات دلوقتي. مفيش تغيير حصل.', code: 'schools_db_unavailable' })
  }
  const fsHeaders = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  const nowIso = new Date().toISOString()

  if (action === 'history') {
    try {
      return res.status(200).json({ ok: true, entries: await listHistory(base, fsHeaders) })
    } catch {
      return res.status(503).json({ error: 'تاريخ المزامنة ما اتقرأش. جرّب تاني.', code: 'schools_sync_date_unread' })
    }
  }

  if (action === 'state') {
    try {
      const current = await readDocument(base, fsHeaders, CATALOG_DOC_PATH)
      let docs = null
      try { docs = await countSchoolDocs(base, fsHeaders) } catch { docs = null }
      return res.status(200).json({
        ok: true,
        exists: !!current,
        count: Number(current?.count) || (Array.isArray(current?.items) ? current.items.length : 0),
        docsInCollection: docs,
        mode: String(current?.mode || (current ? 'single-document' : '')),
        syncedAt: String(current?.syncedAt || ''),
        syncedBy: String(current?.syncedBy || '')
      })
    } catch {
      return res.status(503).json({ error: 'حالة القائمة ما اتقرأتش. جرّب تاني.', code: 'schools_list_state_unread' })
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
      return res.status(503).json({ error: 'تعذر قراءة النسخة أو القائمة الحالية. مفيش تغيير حصل.', code: 'schools_snapshot_unread' })
    }
    if (!entry) return res.status(404).json({ error: 'النسخة دي مش موجودة.' })
    if (!entry.revertible || !Array.isArray(entry.beforeItems)) return res.status(409).json({ error: 'النسخة دي محفوظة بالملخص بس، مش بالقائمة، فمش ممكن الاستعادة منها.' })
    if (!current) return res.status(409).json({ error: 'القائمة الحالية مش موجودة. اعمل مزامنة جديدة الأول.' })
    if (String(current.syncedAt || '') !== expectedSyncedAt) return res.status(409).json({ error: 'القائمة اتزامنت من بعد النسخة دي. حدّث التاريخ واختار النسخة من جديد.' })

    const restoredItems = (Array.isArray(entry.beforeItems) ? entry.beforeItems : []).filter(row => row && typeof row.id === 'string')
    if (!restoredItems.length) return res.status(409).json({ error: 'النسخة دي مفيهاش أي مدرسة، فمفيش حاجة تتستعاد.' })

    let existing
    try { existing = await listSchoolHashes(base, fsHeaders) } catch {
      return res.status(503).json({ error: 'دليل المدارس الحالي ما اتقرأش، فمش هكتب عليه من غير ما أعرفه. مفيش تغيير حصل.', code: 'schools_directory_unread' })
    }
    // The writer follows the reader: the catalog is one document per school, so a restore writes those documents.
    // Writing the list back into the meta document would answer 200 while the app kept reading untouched schools.
    // Nothing here deletes: a school the snapshot does not list stays where it is, is counted, and is named.
    const plan = planSchoolSeed({ existingHashes: existing, rows: restoredItems })
    const created = plan.writes.filter(row => row.action === 'create').length
    const updated = plan.writes.length - created
    const afterCount = existing.size + created

    let restoreId = ''
    try {
      restoreId = await addDocument(base, fsHeaders, HISTORY_COLLECTION, {
        schemaVersion: 2,
        action: 'restore',
        mode: 'per-school',
        target: CATALOG_DOC_PATH,
        by: triggeredBy,
        at: nowIso,
        restoredFrom: historyId,
        beforeCount: existing.size,
        afterCount,
        beforeSyncedAt: String(current.syncedAt || ''),
        added: created,
        removed: 0,
        changed: updated,
        unchanged: plan.unchanged,
        staleNotDeleted: plan.stale.length,
        beforeItems: [],
        revertible: false
      })
    } catch {
      return res.status(503).json({ error: 'تعذر حفظ سجل الاستعادة، فالاستعادة ما اتنفذتش.', code: 'schools_restore_log_failed' })
    }

    let written = 0
    try {
      written = await commitSchoolWrites(base, fsHeaders, plan.writes)
    } catch {
      return res.status(500).json({
        error: `الاستعادة وقفت بعد ${written} مدرسة. اللي اتكتب اتكتب، والباقي زي ما هو. جرّب الاستعادة تاني وهي كمّلت من غير تكرار.`,
        code: 'schools_restore_partial',
        historyId: restoreId,
        written
      })
    }

    // The meta document keeps the numbers and stays list-free, exactly like a sync writes it: a build published
    // before the move to one document per school reads a missing `items` as a broken payload and shows a failure.
    const metaRes = await fetch(`${base}/${CATALOG_DOC_PATH}`, {
      method: 'PATCH',
      headers: fsHeaders,
      body: JSON.stringify({
        fields: {
          schemaVersion: toFsValue(2),
          mode: toFsValue('per-school'),
          items: toFsValue([]),
          count: toFsValue(afterCount),
          builtinCount: toFsValue(SCHOOLS.length),
          sourceCount: toFsValue(restoredItems.length),
          staleNotDeleted: toFsValue(plan.stale.length),
          syncedAt: toFsValue(String(entry.beforeSyncedAt || nowIso)),
          syncedBy: toFsValue(triggeredBy),
          restoredAt: toFsValue(nowIso),
          restoredFrom: toFsValue(historyId)
        }
      })
    })
    if (!metaRes.ok) {
      return res.status(500).json({ error: 'المدارس اتكتبت، ومستند العدد ما اتكتبش. جرّب الاستعادة تاني عشان يتكتب.', code: 'schools_count_doc_missing', historyId: restoreId, written })
    }

    const auditFailed = !(await writeAudit(base, fsHeaders, {
        action: 'schools_catalog_restore',
        target: CATALOG_DOC_PATH,
        historyId: restoreId,
        restoredFrom: historyId,
        by: triggeredBy,
        ts: nowIso,
        beforeCount: existing.size,
        afterCount,
        added: created,
        removed: 0,
        changed: updated,
        unchanged: plan.unchanged,
        staleNotDeleted: plan.stale.length
    }))

    return res.status(200).json({
      ok: true,
      auditFailed,
      count: afterCount,
      created,
      updated,
      unchanged: plan.unchanged,
      extraNotDeleted: plan.stale.length,
      restoredFrom: historyId,
      historyId: restoreId
    })
  }

  try {
    const items = await fetchWpListings(10)
    if (!items.length) {
      return res.status(502).json({
        error: 'تعذر جلب المدارس من egyptschools.info حالياً (قد يكون المصدر محجوباً أو غير متاح).',
        code: 'schools_source_unavailable',
        itemsCount: 0
      })
    }

    let current = null
    let existing = new Map()
    try {
      current = await readDocument(base, fsHeaders, CATALOG_DOC_PATH)
      existing = await listSchoolHashes(base, fsHeaders)
    } catch {
      return res.status(503).json({ error: 'مش قادر أقرا القائمة الحالية، فمش هكتب عليها من غير ما أعرفها. مفيش تغيير حصل.', code: 'schools_list_unread' })
    }

    const rows = buildSeedRows({ builtin: SCHOOLS, source: items })
    const plan = planSchoolSeed({ existingHashes: existing, rows })
    const beforeCount = Number(current?.count) || existing.size
    const created = plan.writes.filter(row => row.action === 'create').length
    const updated = plan.writes.length - created

    // A sync writes the production catalogue, and until now the screen could only run it blind and read the counts
    // afterwards (Ahmed's plan, section 6 item 4). Preview runs the same fetch, the same rows and the same plan, and
    // stops before the first write: the numbers plus the first names, nothing stored and nothing changed.
    if (action === 'preview') {
      const addedRows = plan.writes.filter(row => row.action === 'create')
      const changedRows = plan.writes.filter(row => row.action === 'update')
      const nameOf = row => String(row?.data?.name || row?.data?.title || row?.id || '')
      return res.status(200).json({
        ok: true,
        preview: true,
        sourceItems: items.length,
        before: beforeCount,
        after: rows.length,
        added: addedRows.length,
        changed: changedRows.length,
        removed: 0,
        unchanged: plan.unchanged,
        staleNotDeleted: plan.stale.length,
        sampleAdded: addedRows.slice(0, PREVIEW_SAMPLE).map(nameOf),
        sampleChanged: changedRows.slice(0, PREVIEW_SAMPLE).map(nameOf),
        sampleStale: plan.stale.slice(0, PREVIEW_SAMPLE).map(String)
      })
    }

    let historyId = ''
    try {
      historyId = await addDocument(base, fsHeaders, HISTORY_COLLECTION, {
        schemaVersion: 2,
        action: 'sync',
        mode: 'per-school',
        target: CATALOG_DOC_PATH,
        by: triggeredBy,
        at: nowIso,
        beforeCount,
        afterCount: rows.length,
        beforeSyncedAt: String(current?.syncedAt || ''),
        added: created,
        removed: 0,
        changed: updated,
        unchanged: plan.unchanged,
        staleNotDeleted: plan.stale.length,
        beforeItems: [],
        revertible: false
      })
    } catch {
      return res.status(503).json({ error: 'تعذر حفظ سجل المزامنة، فالمزامنة ما اتنفذتش.', code: 'schools_sync_log_failed' })
    }

    let written = 0
    try {
      written = await commitSchoolWrites(base, fsHeaders, plan.writes)
    } catch {
      return res.status(500).json({
        error: `الكتابة وقفت بعد ${written} سجل. اللي اتكتب اتكتب، والسجلات التانية زي ما هي. شغّل المزامنة تاني وهي كمّلت من غير تكرار.`,
        code: 'schools_sync_partial',
        historyId,
        written
      })
    }

    // The meta document keeps the numbers and drops the list: it is the one document a client reads to know how many
    // schools the server holds without paging the collection. It keeps an empty `items` array on purpose: a build
    // published before the catalog moved to one document per school reads a missing `items` as a broken payload and
    // shows a failure banner, while an empty list is valid to it and says the truth for this document.
    const metaRes = await fetch(`${base}/${CATALOG_DOC_PATH}`, {
      method: 'PATCH',
      headers: fsHeaders,
      body: JSON.stringify({
        fields: {
          schemaVersion: toFsValue(2),
          mode: toFsValue('per-school'),
          items: toFsValue([]),
          source: toFsValue('egyptschools.info'),
          sourceUrl: toFsValue(`${SOURCE_BASE}/`),
          count: toFsValue(rows.length),
          builtinCount: toFsValue(SCHOOLS.length),
          sourceCount: toFsValue(items.length),
          staleNotDeleted: toFsValue(plan.stale.length),
          syncedAt: toFsValue(nowIso),
          syncedBy: toFsValue(triggeredBy)
        }
      })
    })
    if (!metaRes.ok) {
      return res.status(500).json({ error: 'السجلات اتكتبت، ومستند العدد ما اتكتبش. شغّل المزامنة تاني عشان يتكتب.', code: 'schools_count_doc_missing_after_sync', historyId, written })
    }

    let docsInCollection = null
    try { docsInCollection = await countSchoolDocs(base, fsHeaders) } catch { docsInCollection = null }

    const auditFailed = !(await writeAudit(base, fsHeaders, {
        action: 'schools_catalog_sync',
        target: CATALOG_DOC_PATH,
        historyId,
        by: triggeredBy,
        ts: nowIso,
        beforeCount,
        afterCount: rows.length,
        added: created,
        removed: 0,
        changed: updated,
        unchanged: plan.unchanged,
        staleNotDeleted: plan.stale.length
    }))

    return res.status(200).json({
      ok: true,
      auditFailed,
      count: rows.length,
      docsInCollection,
      created,
      updated,
      unchanged: plan.unchanged,
      staleNotDeleted: plan.stale.length,
      syncedAt: nowIso,
      historyId
    })
  } catch (e) {
    console.error('[sync-schools]', e)
    return res.status(500).json({ error: 'sync_schools_failed', code: 'sync_schools_failed' })
  }
}
