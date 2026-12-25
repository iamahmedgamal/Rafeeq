import { applyCors } from './_cors.js'
import { requireStaff } from './_auth.js'
import { fromFsValue, getGoogleAccessToken, getServiceAccount, toFsDoc, toFsValue } from './_firebaseAdmin.js'
import { OFFICES_DIRECTORY } from '../src/data/officesDirectory.js'

// The offices directory is 4444 rows shipped inside the app: 2.24 MB that only a new release could change. It moves
// to one document per office, keyed by the id each row already carries, so the dashboard can change an office and
// the app reads it without an update.
//
// Same contract as the school catalog: writes and updates only, never a delete, and a second run writes nothing.
const COLLECTION = 'officesDirectory'
const COUNT_DOC = 'officesDirectory/count'
const HISTORY_COLLECTION = 'officesCatalogSyncHistory'
const BATCH = 400
const DOC_ID = /^[A-Za-z0-9._-]{1,200}$/

export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']'
  return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + stableStringify(value[key])).join(',') + '}'
}

// The hash is stored on the document and must not be part of what it hashes.
export function officeContentHash(row) {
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

// What is missing, what differs, and what the cloud holds that the bundle no longer lists. The last group is
// reported and never deleted: a row a person added from the dashboard must survive a bundle that stopped carrying it.
// A document a person corrected or deleted from the dashboard is pinned: the sync leaves it alone. Without this the
// next press of the sync would write the bundled text back over a correction and re-create a row that was deleted,
// which is the same as having no edit path at all.
export function planOfficeSeed({ existingHashes = new Map(), rows = [], pinnedIds = new Set() } = {}) {
  const writes = []
  let unchanged = 0
  let pinned = 0
  const seen = new Set()
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || !DOC_ID.test(row.id)) continue
    if (seen.has(row.id)) continue
    seen.add(row.id)
    if (pinnedIds.has(row.id)) { pinned++; continue }
    const hash = officeContentHash(row)
    const before = existingHashes.get(row.id)
    if (before === hash) { unchanged++; continue }
    writes.push({ id: row.id, action: before ? 'update' : 'create', hash, data: { ...row, contentHash: hash } })
  }
  const stale = [...existingHashes.keys()].filter(id => !seen.has(id) && !pinnedIds.has(id))
  return { writes, unchanged, pinned, stale, total: seen.size }
}

function firestoreBase(sa) {
  return `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`
}

// Reads what the cloud holds for every office: its hash, and whether a person has pinned it (a correction or a delete).
// A pinned document is reported by id so the sync can skip it, and a deleted one also comes off the count.
async function listHashes(base, headers) {
  const out = new Map()
  const pinned = new Set()
  const deleted = new Set()
  const metaId = COUNT_DOC.split('/').pop()
  let token = ''
  for (let page = 0; page < 30; page++) {
    const url = `${base}/${COLLECTION}?pageSize=300&mask.fieldPaths=contentHash&mask.fieldPaths=correction&mask.fieldPaths=deleted${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`
    const response = await fetch(url, { headers })
    if (response.status === 404) return { hashes: out, pinned, deleted }
    if (!response.ok) throw new Error('firestore_read_failed')
    const body = await response.json()
    for (const document of Array.isArray(body.documents) ? body.documents : []) {
      const id = String(document.name || '').split('/').pop()
      // The count document lives in this collection and is not an office.
      if (!id || id === metaId) continue
      out.set(id, String(document.fields?.contentHash ? fromFsValue(document.fields.contentHash) : ''))
      const corrected = document.fields?.correction
      if (corrected && (corrected.mapValue || corrected.stringValue)) pinned.add(id)
      if (document.fields?.deleted && fromFsValue(document.fields.deleted) === true) { pinned.add(id); deleted.add(id) }
    }
    token = body.nextPageToken || ''
    if (!token) break
  }
  return { hashes: out, pinned, deleted }
}

// Same shape as the school count, and the same mistake is fixed here: `aggregations` belongs beside `structuredQuery`,
// and the count is read from the alias. Put inside, the API answers 400 and the count reads as unread forever.
function countQueryBody(collectionId) {
  return { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId }] }, aggregations: [{ count: {}, alias: 'total' }] } }
}

async function countDocs(base, headers) {
  const response = await fetch(`${base}:runAggregationQuery`, {
    method: 'POST',
    headers,
    body: JSON.stringify(countQueryBody(COLLECTION))
  })
  if (!response.ok) return null
  const rows = await response.json()
  const value = Array.isArray(rows) ? rows[0]?.result?.aggregateFields?.total : null
  if (!value) return null
  const counted = Number(fromFsValue(value))
  // The count document lives in the collection and is not an office.
  return Number.isFinite(counted) ? Math.max(0, counted - 1) : null
}

async function commitWrites(base, headers, writes) {
  // A write's document name is a resource path, `projects/.../databases/(default)/documents/...`, never the request
  // URL. Google answers a name that starts with the host with INVALID_ARGUMENT "Document name ... lacks projects at
  // index 0", and that is the whole reason the first sync stopped at 0 rows. The URL base is right for the fetch and
  // wrong for the name, so the name root is derived from it once, here.
  const root = base.replace(/^https:\/\/firestore\.googleapis\.com\/v1\//, '')
  let written = 0
  for (let at = 0; at < writes.length; at += BATCH) {
    const batch = writes.slice(at, at + BATCH)
    const response = await fetch(`${base}:commit`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ writes: batch.map(row => ({ update: { name: `${root}/${COLLECTION}/${row.id}`, fields: toFsDoc(row.data) } })) })
    })
    if (!response.ok) {
      // The upstream status and body are the only thing that says why a batch was refused; without them every cause
      // reads the same and the screen can only say "it stopped".
      const detail = await response.text().catch(() => '')
      throw new Error(`firestore_write_failed ${response.status} ${detail.slice(0, 400)}`)
    }
    written += batch.length
  }
  return written
}

async function addDocument(base, headers, collectionId, data) {
  const response = await fetch(`${base}/${collectionId}`, { method: 'POST', headers, body: JSON.stringify({ fields: toFsDoc(data) }) })
  if (!response.ok) throw new Error('firestore_write_failed')
  const body = await response.json()
  return String(body.name || '').split('/').pop()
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

// The offices directory sync runs as an `action` on the shared account function, not as its own file: the API has a
// hard budget of 12 serverless functions and `api/account.js` already dispatches on action. Same work, same guards.
export async function handleOfficeCatalog(req, res) {
  if (applyCors(req, res, 'GET, POST, OPTIONS')) return
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const staff = await requireStaff(req, 'catalog')
  if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
  const triggeredBy = staff.email
  const action = String(req.body?.action || '').replace(/^offices_catalog_/, '')
  if (action !== 'sync' && action !== 'state' && action !== 'history') return res.status(400).json({ error: 'طلب غير معروف.' })

  const sa = getServiceAccount()
  if (!sa) return res.status(503).json({ error: 'الخدمة غير متاحة على هذا الخادم', code: 'service_unavailable' })
  const base = firestoreBase(sa)
  let accessToken
  try {
    accessToken = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
  } catch {
    return res.status(503).json({ error: 'تعذر تجهيز الوصول لقاعدة البيانات دلوقتي. مفيش تغيير حصل.', code: 'offices_db_unavailable' })
  }
  const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  const nowIso = new Date().toISOString()

  if (action === 'state') {
    try {
      const meta = await readDocument(base, headers, COUNT_DOC)
      let docs = null
      try { docs = await countDocs(base, headers) } catch { docs = null }
      return res.status(200).json({
        ok: true,
        exists: !!meta,
        count: Number(meta?.count) || 0,
        docsInCollection: docs,
        syncedAt: String(meta?.syncedAt || ''),
        syncedBy: String(meta?.syncedBy || '')
      })
    } catch {
      return res.status(503).json({ error: 'حالة دليل المكاتب ما اتقرأتش. جرّب تاني.', code: 'offices_state_unread' })
    }
  }

  if (action === 'history') {
    try {
      const response = await fetch(`${base}:runQuery`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: HISTORY_COLLECTION }],
            select: { fields: ['at', 'by', 'action', 'beforeCount', 'afterCount', 'added', 'changed', 'unchanged', 'staleNotDeleted'].map(fieldPath => ({ fieldPath })) },
            orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }],
            limit: 10
          }
        })
      })
      if (!response.ok) throw new Error('firestore_read_failed')
      const rows = await response.json()
      const entries = (Array.isArray(rows) ? rows : []).filter(row => row.document).map(row => {
        const out = { id: String(row.document.name || '').split('/').pop() }
        for (const [key, value] of Object.entries(row.document.fields || {})) out[key] = fromFsValue(value)
        return out
      })
      return res.status(200).json({ ok: true, entries })
    } catch {
      return res.status(503).json({ error: 'تاريخ المزامنة ما اتقرأش. جرّب تاني.', code: 'offices_sync_date_unread' })
    }
  }

  try {
    let existing = new Map()
    let pinnedIds = new Set()
    let deletedIds = new Set()
    let meta = null
    try {
      const state = await listHashes(base, headers)
      existing = state.hashes
      pinnedIds = state.pinned
      deletedIds = state.deleted
      meta = await readDocument(base, headers, COUNT_DOC)
    } catch {
      return res.status(503).json({ error: 'مش قادر أقرا الحالة الحالية، فمش هكتب عليها من غير ما أعرفها. مفيش تغيير حصل.', code: 'offices_current_unread' })
    }

    const rows = OFFICES_DIRECTORY
    const plan = planOfficeSeed({ existingHashes: existing, rows, pinnedIds })
    // A deleted office is still in the bundle but no longer in the directory, so it comes off the number the app shows.
    const visibleCount = Math.max(0, rows.length - deletedIds.size)
    const beforeCount = Number(meta?.count) || existing.size
    const created = plan.writes.filter(row => row.action === 'create').length
    const updated = plan.writes.length - created

    let historyId = ''
    try {
      historyId = await addDocument(base, headers, HISTORY_COLLECTION, {
        schemaVersion: 1,
        action: 'sync',
        mode: 'per-office',
        by: triggeredBy,
        at: nowIso,
        beforeCount,
        afterCount: visibleCount,
        added: created,
        removed: 0,
        changed: updated,
        unchanged: plan.unchanged,
        pinnedByDashboard: plan.pinned,
        staleNotDeleted: plan.stale.length
      })
    } catch {
      return res.status(503).json({ error: 'تعذر حفظ سجل المزامنة، فالمزامنة ما اتنفذتش.', code: 'offices_sync_log_failed' })
    }

    let written = 0
    try {
      written = await commitWrites(base, headers, plan.writes)
    } catch (e) {
      return res.status(500).json({
        error: `الكتابة وقفت بعد ${written} سجل. اللي اتكتب اتكتب، والباقي زي ما هو. شغّل المزامنة تاني وهي كمّلت من غير تكرار.`,
        code: 'offices_sync_partial',
        historyId,
        written
      })
    }

    const metaRes = await fetch(`${base}/${COUNT_DOC}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        fields: {
          schemaVersion: toFsValue(1),
          mode: toFsValue('per-office'),
          count: toFsValue(visibleCount),
          staleNotDeleted: toFsValue(plan.stale.length),
          syncedAt: toFsValue(nowIso),
          syncedBy: toFsValue(triggeredBy)
        }
      })
    })
    if (!metaRes.ok) {
      return res.status(500).json({ error: 'السجلات اتكتبت، ومستند العدد ما اتكتبش. شغّل المزامنة تاني عشان يتكتب.', code: 'offices_count_doc_missing', historyId, written })
    }

    let docsInCollection = null
    try { docsInCollection = await countDocs(base, headers) } catch { docsInCollection = null }

    try {
      await addDocument(base, headers, 'auditLog', {
        action: 'offices_catalog_sync',
        target: COUNT_DOC,
        historyId,
        by: triggeredBy,
        ts: nowIso,
        beforeCount,
        afterCount: visibleCount,
        added: created,
        removed: 0,
        changed: updated,
        unchanged: plan.unchanged,
        pinnedByDashboard: plan.pinned,
        staleNotDeleted: plan.stale.length
      })
    } catch {
      // The audit line is part of the record, not a nicety. If it was not written, the sync did not finish, and this
      // answers exactly like the count document above does instead of reporting a clean run with a missing line.
      return res.status(500).json({ error: 'السجلات اتكتبت، وسجل التدقيق ما اتكتبش. شغّل المزامنة تاني عشان يتكتب.', code: 'offices_audit_missing', historyId, written })
    }

    return res.status(200).json({
      ok: true,
      count: visibleCount,
      docsInCollection,
      created,
      updated,
      unchanged: plan.unchanged,
      pinnedByDashboard: plan.pinned,
      staleNotDeleted: plan.stale.length,
      syncedAt: nowIso,
      historyId
    })
  } catch (e) {
    console.error('[sync-offices]', e)
    return res.status(500).json({ error: 'تعذر إكمال مزامنة دليل المكاتب.', code: 'offices_sync_failed' })
  }
}
