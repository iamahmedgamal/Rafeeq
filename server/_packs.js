// The server half of the pack layer. Three public read endpoints and one staff-only publisher.
//
// Why a publisher and not "render on every request": a manifest rendered from the live collections would read every
// row on every cache miss, and the whole point is that the Firestore read count scales with cache misses rather than
// with installs. So the packs are rendered once, when the owner publishes, into documents keyed by the hash of their
// own content; the endpoints then read exactly one document per cache miss and answer with a long s-maxage.
//
// Nothing here is trusted by the device. The client re-checks the envelope, the content rules and the version hash,
// so a damaged document is refused at the device even if it was stored here.
import { createHash } from 'node:crypto'
import { fromFsDoc, toFsDoc } from './_firebaseAdmin.js'
import { requireStaff } from './_auth.js'
import { PACK_CLASSES } from '../src/utils/packManifest.js'
import { sanitizeRows } from '../src/utils/packValidation.js'
import { liveConfiguration } from '../src/utils/liveControl.js'

// A manifest changes when the owner publishes, which is rare; five minutes of edge caching costs nothing and keeps
// the Firestore read count flat.
export const MANIFEST_CACHE_SECONDS = 300
// A pack body is addressed by the hash of its content, so the same URL can never mean two different things.
export const PACK_CACHE_SECONDS = 31536000
// The kill-switch is checked on foreground, so it must be cheap to revalidate and must never be served stale from
// the edge for long.
export const LIVE_CONTROL_CACHE_SECONDS = 60
// The index document is what the manifest is rendered from.
export const PACK_INDEX_PATH = 'settings/packIndex'
export const packDocPath = (name, version) => `packs/${name}_${version}`

const VERSION = /^[a-f0-9]{16,64}$/i

export const packHash = text => createHash('sha256').update(String(text), 'utf8').digest('hex').slice(0, 32)
export const etagOf = text => '"' + packHash(text) + '"'

export function cacheControl(seconds, { immutable = false } = {}) {
  return immutable
    ? `public, max-age=${seconds}, s-maxage=${seconds}, immutable`
    : `public, max-age=0, s-maxage=${seconds}, must-revalidate`
}

export function ifNoneMatch(req) {
  const raw = req?.headers?.['if-none-match'] || req?.headers?.['If-None-Match'] || ''
  return String(raw).split(',').map(part => part.trim()).filter(Boolean)
}

// A conditional request that matches gets a 304 with no body, which is the whole cost of an unchanged kill-switch.
export function notModified(req, etag) {
  return ifNoneMatch(req).some(value => value === etag || value === 'W/' + etag)
}

function sendJson(req, res, payload, { seconds, immutable = false }) {
  const text = JSON.stringify(payload)
  const etag = etagOf(text)
  res.setHeader('Cache-Control', cacheControl(seconds, { immutable }))
  res.setHeader('ETag', etag)
  if (notModified(req, etag)) return res.status(304).end()
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  return res.status(200).send(text)
}

// ---------- rendering ----------

export function buildManifest(packs, publishedAt) {
  const clean = {}
  for (const [name, version] of Object.entries(packs || {})) {
    if (!PACK_CLASSES.includes(name)) continue
    if (typeof version !== 'string' || !VERSION.test(version)) continue
    clean[name] = version.toLowerCase()
  }
  return { schemaVersion: 1, publishedAt, packs: clean }
}

export function buildPack(name, rows, publishedAt) {
  const { docs } = sanitizeRows(name, Array.isArray(rows) ? rows : [])
  const version = packHash(JSON.stringify(docs))
  return { version, body: { schemaVersion: 1, class: name, version, publishedAt, rows: docs } }
}

export function buildPackDocument(name, document, publishedAt) {
  const version = packHash(JSON.stringify(document))
  return { version, body: { schemaVersion: 1, class: name, version, publishedAt, document } }
}

// An absent switch is not an error: it means nothing has been withdrawn, and every section keeps the state it has.
export function buildLiveControl(raw, publishedAt) {
  const config = liveConfiguration(raw) || { schemaVersion: 1, cards: [], banner: {} }
  return { schemaVersion: 1, publishedAt, config }
}

// ---------- endpoints ----------

function readFailure(res) { return res.status(503).json({ error: 'service_unavailable' }) }

export async function handlePackManifest(req, res, { readDoc, now = () => new Date().toISOString() } = {}) {
  if (!readDoc) return readFailure(res)
  let doc
  try { doc = await readDoc(PACK_INDEX_PATH) } catch { return readFailure(res) }
  if (!doc || doc.ok === false) {
    if (doc && doc.status === 404) return sendJson(req, res, buildManifest({}, now()), { seconds: MANIFEST_CACHE_SECONDS })
    return readFailure(res)
  }
  const data = doc.data || {}
  return sendJson(req, res, buildManifest(data.packs, typeof data.publishedAt === 'string' ? data.publishedAt : now()), { seconds: MANIFEST_CACHE_SECONDS })
}

export async function handlePack(req, res, { readDoc } = {}) {
  if (!readDoc) return readFailure(res)
  const name = String(req?.query?.name || '')
  const version = String(req?.query?.v || '').toLowerCase()
  if (!PACK_CLASSES.includes(name) || !VERSION.test(version)) return res.status(400).json({ error: 'invalid_request' })
  let doc
  try { doc = await readDoc(packDocPath(name, version)) } catch { return readFailure(res) }
  if (!doc || doc.ok === false) {
    if (doc && doc.status === 404) return res.status(404).json({ error: 'not_found' })
    return readFailure(res)
  }
  const data = doc.data || {}
  // The stored body is what was rendered at publish time. A stored document whose own version does not match the URL
  // is not served: the URL is the contract, and a mismatch means something went wrong on the way here.
  if (typeof data.body !== 'string' || (typeof data.version === 'string' && data.version.toLowerCase() !== version)) return res.status(404).json({ error: 'not_found' })
  const etag = etagOf(data.body)
  res.setHeader('Cache-Control', cacheControl(PACK_CACHE_SECONDS, { immutable: true }))
  res.setHeader('ETag', etag)
  if (notModified(req, etag)) return res.status(304).end()
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  return res.status(200).send(data.body)
}

export async function handleLiveControl(req, res, { readDoc, now = () => new Date().toISOString() } = {}) {
  if (!readDoc) return readFailure(res)
  let doc
  try { doc = await readDoc('settings/liveControl') } catch { return readFailure(res) }
  if (!doc || doc.ok === false) {
    if (doc && doc.status === 404) return sendJson(req, res, buildLiveControl(null, now()), { seconds: LIVE_CONTROL_CACHE_SECONDS })
    return readFailure(res)
  }
  return sendJson(req, res, buildLiveControl(doc.data, now()), { seconds: LIVE_CONTROL_CACHE_SECONDS })
}

// ---------- publishing ----------

// Renders every pack and returns the writes. Kept pure so the publish path can be tested without a database: the
// caller supplies the rows and the two published documents, and gets back exactly what to store.
export function renderPacks({ collections = {}, documents = {}, now = () => new Date().toISOString() } = {}) {
  const publishedAt = now()
  const packs = {}
  const writes = []
  for (const name of ['services', 'transitData', 'intercityData', 'familyGuides']) {
    const { version, body } = buildPack(name, collections[name] || [], publishedAt)
    packs[name] = version
    writes.push({ path: packDocPath(name, version), data: { class: name, version, publishedAt, body: JSON.stringify(body) } })
  }
  for (const name of ['appContent', 'brandReference']) {
    const document = documents[name]
    if (!document || typeof document !== 'object') continue
    const { version, body } = buildPackDocument(name, document, publishedAt)
    packs[name] = version
    writes.push({ path: packDocPath(name, version), data: { class: name, version, publishedAt, body: JSON.stringify(body) } })
  }
  const manifest = buildManifest(packs, publishedAt)
  writes.push({ path: PACK_INDEX_PATH, data: { schemaVersion: 1, publishedAt, packs: manifest.packs } })
  return { manifest, writes }
}

// Staff only. Renders every pack from the live collections and stores it keyed by its own content hash, then points
// the manifest at them. Running it twice with unchanged data writes the same versions, so no device re-downloads.
export async function handlePublishPacks(req, res, access, { now = () => new Date().toISOString() } = {}) {
  const auth = await requireStaff(req, ['settings', 'catalog'])
  if (!auth || auth.ok !== true) return res.status(auth?.status || 403).json({ error: auth?.error || 'Forbidden' })
  if (!access || !access.readCollection || !access.readDoc || !access.writeDoc) return readFailure(res)
  const collections = {}
  for (const name of ['services', 'transitData', 'intercityData', 'familyGuides']) {
    const rows = await access.readCollection(name)
    if (rows === null) return readFailure(res)
    collections[name] = rows
  }
  const documents = {}
  for (const kind of ['appContent', 'brandReference']) {
    const doc = await access.readDoc('settings/' + kind)
    if (doc && doc.ok === true && doc.data) documents[kind] = doc.data
  }
  const { manifest, writes } = renderPacks({ collections, documents, now })
  for (const write of writes) {
    const result = await access.writeDoc(write.path, write.data)
    if (!result || result.ok !== true) return res.status(503).json({ error: 'write_failed', path: write.path })
  }
  return res.status(200).json({ ok: true, manifest, written: writes.length })
}

// ---------- Firestore adapter ----------

// One reader, one writer, both taking the service account the rest of the API already uses. `readDoc` returns
// { ok, status, data } with data already converted from the REST value form.
export function createFirestoreAccess(sa, { fetchImpl = (...args) => globalThis.fetch(...args), accessToken } = {}) {
  const root = `projects/${sa.project_id}/databases/(default)/documents`
  const base = 'https://firestore.googleapis.com/v1/' + root
  const token = () => (typeof accessToken === 'function' ? accessToken() : Promise.resolve(accessToken))

  async function headers() {
    return { Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' }
  }

  async function readDoc(path) {
    const res = await fetchImpl(`${base}/${path}`, { headers: await headers(), signal: AbortSignal.timeout(6000) })
    if (res.status === 404) return { ok: false, status: 404 }
    if (!res.ok) return { ok: false, status: res.status }
    return { ok: true, status: 200, data: fromFsDoc(await res.json()) }
  }

  async function writeDoc(path, data) {
    const res = await fetchImpl(`${base}/${path}`, { method: 'PATCH', headers: await headers(), body: JSON.stringify({ fields: toFsDoc(data) }) })
    return { ok: res.ok, status: res.status }
  }

  // Bounded like the device read is: the pack is rendered from at most the number of rows the client would accept.
  async function readCollection(name, { limit = 600 } = {}) {
    const structuredQuery = { from: [{ collectionId: name }], limit }
    const res = await fetchImpl(`${base}:runQuery`, { method: 'POST', headers: await headers(), body: JSON.stringify({ structuredQuery }), signal: AbortSignal.timeout(9000) })
    if (!res.ok) return null
    const rows = await res.json()
    return (Array.isArray(rows) ? rows : []).filter(row => row && row.document).map(row => ({ id: String(row.document.name || '').split('/').pop(), ...fromFsDoc(row.document) }))
  }

  return { readDoc, writeDoc, readCollection, base }
}
