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
// The device reader accepts at most this many rows per class, so a collection larger than this cannot be published
// whole. A truncated pack is worse than no pack: it looks complete and silently drops rows, so the cap blocks.
export const PACK_ROW_CAP = 600
export const PACK_COLLECTIONS = ['services', 'transitData', 'intercityData']
export const PACK_DOCUMENTS = ['appContent', 'brandReference', 'cairoBusTariff', 'prayerCard']
export const packDocPath = (name, version) => `packs/${name}_${version}`

const VERSION = /^[a-f0-9]{16,64}$/i

export const packHash = text => createHash('sha256').update(String(text), 'utf8').digest('hex').slice(0, 32)
// A version is a promise that the content changed, and JSON.stringify does not keep that promise: Firestore returns
// map fields in a different order from one read to the next, so the same document hashed twice produced two versions
// and every device re-downloaded a pack that said exactly what it already had. Key order is not content.
export function stableJson(value) {
  if (Array.isArray(value)) return '[' + value.map(stableJson).join(',') + ']'
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort()
    return '{' + keys.map(key => JSON.stringify(key) + ':' + stableJson(value[key])).join(',') + '}'
  }
  return JSON.stringify(value === undefined ? null : value)
}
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
  const { docs, droppedRows } = sanitizeRows(name, Array.isArray(rows) ? rows : [])
  const version = packHash(stableJson(docs))
  return { version, body: { schemaVersion: 1, class: name, version, publishedAt, rows: docs }, droppedRows }
}

export function buildPackDocument(name, document, publishedAt) {
  const version = packHash(stableJson(document))
  return { version, body: { schemaVersion: 1, class: name, version, publishedAt, document } }
}

// An absent switch is not an error: it means nothing has been withdrawn, and every section keeps the state it has.
export function buildLiveControl(raw, publishedAt, published = false) {
  const config = liveConfiguration(raw) || { schemaVersion: 1, cards: [], banner: {} }
  return { schemaVersion: 1, publishedAt, published: published === true, config }
}

// ---------- endpoints ----------

function readFailure(res) { return res.status(503).json({ error: 'service_unavailable' }) }

export async function handlePackManifest(req, res, { readDoc, now = () => new Date().toISOString() } = {}) {
  if (!readDoc) return readFailure(res)
  let doc
  try { doc = await readDoc(PACK_INDEX_PATH) } catch { return readFailure(res) }
  if (!doc || doc.ok === false) {
    if (doc && doc.status === 404) return sendJson(req, res, buildManifest({}, null), { seconds: MANIFEST_CACHE_SECONDS })
    return readFailure(res)
  }
  const data = doc.data || {}
  // A stored index always carries the publish time it was written with. A missing one is reported as missing: the
  // fallback to "now" made the endpoint answer a publish that never happened, and a dashboard reading it told the
  // owner his edits were live.
  return sendJson(req, res, buildManifest(data.packs, typeof data.publishedAt === 'string' ? data.publishedAt : null), { seconds: MANIFEST_CACHE_SECONDS })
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

// How the app presents an available update, published by the dashboard into settings/app. Only these two fields
// leave the server: the rest of that document is the owner's settings and has no business on a public route.
// 60 seconds, because the point of the setting is that a decision made in the dashboard reaches phones without a
// release; a day of cache would turn that promise into "tomorrow", and a per-device read is a few dozen bytes.
export const APP_UPDATE_CACHE_SECONDS = 60

export function buildAppUpdate(raw, publishedAt, published = false) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const mode = ['optional', 'mandatory', 'silent'].includes(src.updateMode) ? src.updateMode : 'optional'
  const rawMin = Number(src.minSupportedBuild)
  const minSupportedBuild = Number.isFinite(rawMin) && rawMin > 0 ? Math.trunc(rawMin) : 0
  // `published` is the fact the screen needs: false means the owner never published this document, so the values
  // here are the app's own defaults and not a decision anyone made.
  return { schemaVersion: 1, publishedAt, published: published === true, updateMode: mode, minSupportedBuild }
}

export async function handleAppUpdate(req, res, { readDoc, now = () => new Date().toISOString() } = {}) {
  if (!readDoc) return readFailure(res)
  let doc
  try { doc = await readDoc('settings/app') } catch { return readFailure(res) }
  // A missing document is not an error: it means nothing has been published, and the app's own floor decides.
  const data = doc && doc.ok === true && doc.data ? doc.data : {}
  const published = Boolean(doc && doc.ok === true && doc.data)
  return sendJson(req, res, buildAppUpdate(data, published && typeof data.publishedAt === 'string' ? data.publishedAt : null, published), { seconds: APP_UPDATE_CACHE_SECONDS })
}

export async function handleLiveControl(req, res, { readDoc, now = () => new Date().toISOString() } = {}) {
  if (!readDoc) return readFailure(res)
  let doc
  try { doc = await readDoc('settings/liveControl') } catch { return readFailure(res) }
  if (!doc || doc.ok === false) {
    if (doc && doc.status === 404) return sendJson(req, res, buildLiveControl(null, null, false), { seconds: LIVE_CONTROL_CACHE_SECONDS })
    return readFailure(res)
  }
  const data = doc.data || {}
  const published = Boolean(doc.ok === true && doc.data)
  return sendJson(req, res, buildLiveControl(data, published && typeof data.publishedAt === 'string' ? data.publishedAt : null, published), { seconds: LIVE_CONTROL_CACHE_SECONDS })
}

// ---------- publishing ----------

// Renders the packs and returns the writes. Kept pure so the publish path can be tested without a database: the
// caller supplies the rows and the two published documents, and gets back exactly what to store. `only` names the
// classes to render; null renders every class.
// caller supplies the rows and the two published documents, and gets back exactly what to store.
export function renderPacks({ collections = {}, documents = {}, now = () => new Date().toISOString(), only = null } = {}) {
  const publishedAt = now()
  const packs = {}
  const writes = []
  // Rows the device would refuse, named rather than counted: a publish that quietly drops a row publishes a lie.
  const dropped = []
  // Only the classes the caller names are rendered: an auto-publish after one admin save reads and stores one class
  // instead of the whole catalogue. Null means every class, which is what the screen's own button asks for.
  const scope = packScope(only)
  for (const name of PACK_COLLECTIONS) {
    if (scope && !scope.includes(name)) continue
    const { version, body, droppedRows } = buildPack(name, collections[name] || [], publishedAt)
    for (const row of droppedRows || []) dropped.push({ class: name, id: row.id, name: row.name, reason: row.reason })
    // An empty pack says nothing. Left in the manifest it costs every install one fetch, and it makes a class that has
    // no rows look like a class the owner emptied on purpose. A class the manifest does not name is already handled on
    // the device: packClient answers 'not-published' and the read falls through to Firestore and then the built-ins.
    if (!body.rows.length) continue
    packs[name] = version
    writes.push({ path: packDocPath(name, version), data: { class: name, version, publishedAt, body: JSON.stringify(body) } })
  }
  for (const name of PACK_DOCUMENTS) {
    if (scope && !scope.includes(name)) continue
    const document = documents[name]
    if (!document || typeof document !== 'object') continue
    const { version, body } = buildPackDocument(name, document, publishedAt)
    packs[name] = version
    writes.push({ path: packDocPath(name, version), data: { class: name, version, publishedAt, body: JSON.stringify(body) } })
  }
  const manifest = buildManifest(packs, publishedAt)
  writes.push({ path: PACK_INDEX_PATH, data: { schemaVersion: 1, publishedAt, packs: manifest.packs } })
  return { manifest, writes, dropped }
}

// The classes a publish covers. A caller that names them - an admin save that touched one collection - gets those
// classes rendered and stored; the rest of the manifest is carried over from the stored index untouched.
export function packScope(only) {
  if (!Array.isArray(only) || !only.length) return null
  const wanted = only.filter(name => PACK_CLASSES.includes(name))
  return wanted.length ? [...new Set(wanted)] : null
}

// What the manifest becomes after this publish. A class in scope replaces its stored version, and a class in scope
// that rendered nothing was emptied by the owner on purpose and leaves the manifest. Classes outside the scope keep
// the version they already had, so a one-class publish never drops a class it did not read.
export function mergePublishedPacks(stored, rendered, scope) {
  const merged = { ...(stored && typeof stored === 'object' ? stored : {}) }
  const covered = Array.isArray(scope) && scope.length ? scope : PACK_CLASSES
  for (const name of covered) delete merged[name]
  const fresh = rendered && typeof rendered === 'object' ? rendered : {}
  for (const [name, version] of Object.entries(fresh)) {
    if (PACK_CLASSES.includes(name)) merged[name] = version
  }
  return merged
}

export function samePacks(left, right) {
  const a = left && typeof left === 'object' ? left : {}
  const b = right && typeof right === 'object' ? right : {}
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const key of keys) if (a[key] !== b[key]) return false
  return true
}

// The whole decision, kept pure so it can be tested without a database: what the manifest becomes, and whether that
// is different from what is already published. A publish whose merged manifest matches the stored one writes nothing.
export function publishPlan({ storedPacks, rendered, scope } = {}) {
  const merged = mergePublishedPacks(storedPacks, rendered, scope)
  return { merged, changed: !samePacks(merged, storedPacks) }
}

// A count that could not be read is not a count under the cap: unreadable blocks the publish just as a large one does.
// `names` is the scope of the publish: a one-class publish only has to prove the class it is about to store.
export function packSizeGate(counts = {}, cap = PACK_ROW_CAP, names = PACK_COLLECTIONS) {
  const over = []
  const unread = []
  for (const name of names) {
    const value = counts[name]
    if (value === null || value === undefined || !Number.isFinite(Number(value))) unread.push(name)
    else if (Number(value) > cap) over.push({ name, rows: Number(value) })
  }
  return { ok: !over.length && !unread.length, over, unread }
}

// The count and the read are two reads of the same collection taken a moment apart, and the read is capped at
// PACK_ROW_CAP. When the two disagree the collection moved in between, and the rows in hand are a slice of it: the
// truncated pack this file exists to prevent. Unreadable counts are the caller's gate, not this one.
export function packReadGate(counts = {}, read = {}) {
  const changed = []
  for (const name of PACK_COLLECTIONS) {
    if (counts[name] === undefined || counts[name] === null) continue
    if (Number(counts[name]) !== Number(read[name])) changed.push({ name, counted: Number(counts[name]), read: Number(read[name]) })
  }
  return { ok: !changed.length, changed }
}

// The index document is the only record of who published. The public manifest must not carry a staff email, so the
// publisher goes on the stored index and on the response the dashboard reads back, never into what a device fetches.
export function stampPublisher(manifest, writes, email) {
  const by = typeof email === 'string' ? email.trim() : ''
  const index = writes.find(write => write.path === PACK_INDEX_PATH)
  if (index && by) index.data = { ...index.data, publishedBy: by }
  return by ? { ...manifest, publishedBy: by } : manifest
}

// What the publish would read, before it writes anything: the row count of every collection class and whether each
// document class exists. The screen blocks on this, and the publish path checks the same gate again.
export async function handlePackPreview(req, res, access) {
  const auth = await requireStaff(req, ['settings', 'catalog'])
  if (!auth || auth.ok !== true) return res.status(auth?.status || 403).json({ error: auth?.error || 'Forbidden' })
  if (!access || !access.countCollection || !access.readDoc) return readFailure(res)
  const counts = {}
  for (const name of PACK_COLLECTIONS) counts[name] = await access.countCollection(name)
  const gate = packSizeGate(counts)
  // The screen has to name the rows a publish would refuse before anyone presses it, so the preview reads the rows it
  // is about to judge with the same reader and the same rules the publish uses. Nothing is written here.
  const dropped = []
  if (typeof access.readCollection === 'function') {
    for (const name of PACK_COLLECTIONS) {
      const rows = await access.readCollection(name, { limit: PACK_ROW_CAP })
      if (rows === null) return readFailure(res)
      for (const row of sanitizeRows(name, rows).droppedRows) dropped.push({ class: name, id: row.id, name: row.name, reason: row.reason })
    }
  }
  const documents = []
  for (const name of PACK_DOCUMENTS) {
    const doc = await access.readDoc('settings/' + name).catch(() => null)
    documents.push({ name, present: Boolean(doc && doc.ok === true && doc.data) })
  }
  return res.status(200).json({ ok: true, cap: PACK_ROW_CAP, collections: PACK_COLLECTIONS.map(name => ({ name, rows: counts[name] })), documents, gate, dropped })
}

// Staff only. Renders the classes the caller names (or every class) from the live collections and stores each one
// keyed by its own content hash, then points the manifest at them. Two properties this has to keep:
//  - unchanged content writes nothing, not even a new publishedAt: a manifest that moves while no pack moves makes
//    every device ask for a version it already has.
//  - a publish that names its classes reads only those collections. Every admin save asks for one, and the free tier
//    is a hard limit, so an auto-publish has to cost one collection rather than the whole catalogue.
export async function handlePublishPacks(req, res, access, { now = () => new Date().toISOString() } = {}) {
  const auth = await requireStaff(req, ['settings', 'catalog'])
  if (!auth || auth.ok !== true) return res.status(auth?.status || 403).json({ error: auth?.error || 'Forbidden' })
  if (!access || !access.readCollection || !access.readDoc || !access.writeDoc) return readFailure(res)
  const requested = req?.body?.only
  const scope = packScope(requested)
  // A publish that names classes the packs do not carry is a bug in the caller, not a request to publish everything.
  if (Array.isArray(requested) && requested.length && !scope) return res.status(400).json({ error: 'invalid_request' })
  // The stored index is read first: it holds the versions of the classes this publish is not touching, and it is what
  // says whether anything changed at all.
  let indexDoc
  try { indexDoc = await access.readDoc(PACK_INDEX_PATH) } catch { return readFailure(res) }
  if (indexDoc && indexDoc.ok === false && indexDoc.status !== 404) return readFailure(res)
  const stored = indexDoc && indexDoc.ok === true && indexDoc.data ? indexDoc.data : {}
  const storedPacks = stored.packs && typeof stored.packs === 'object' ? stored.packs : {}
  const collectionScope = PACK_COLLECTIONS.filter(name => !scope || scope.includes(name))
  // A pack that would be cut at the cap is never written: the whole data or none of it.
  const counts = {}
  if (typeof access.countCollection === 'function') {
    for (const name of collectionScope) counts[name] = await access.countCollection(name)
    const gate = packSizeGate(counts, PACK_ROW_CAP, collectionScope)
    if (!gate.ok) return res.status(409).json({ error: 'pack_too_large', cap: PACK_ROW_CAP, over: gate.over, unread: gate.unread })
  }
  const collections = {}
  for (const name of collectionScope) {
    const rows = await access.readCollection(name, { limit: PACK_ROW_CAP })
    if (rows === null) return readFailure(res)
    collections[name] = rows
  }
  // The rows in hand must be the rows that were counted. A collection that grew between the count and the read is
  // read up to the cap only, so publishing it would store a slice that looks whole. Refuse, and say to run it again.
  const readGate = packReadGate(counts, Object.fromEntries(collectionScope.map(name => [name, collections[name].length])))
  if (!readGate.ok) return res.status(409).json({ error: 'pack_too_large', cap: PACK_ROW_CAP, over: [], unread: [], changed: readGate.changed })
  const documents = {}
  for (const kind of PACK_DOCUMENTS) {
    if (scope && !scope.includes(kind)) continue
    const doc = await access.readDoc('settings/' + kind)
    if (doc && doc.ok === true && doc.data) documents[kind] = doc.data
  }
  const { manifest: rendered, writes, dropped } = renderPacks({ collections, documents, now, only: scope })
  const plan = publishPlan({ storedPacks, rendered: rendered.packs, scope })
  // Nothing moved: no pack document is rewritten and the manifest keeps the publishedAt it already had, so no device
  // sees a new version and nothing is downloaded. This is what makes an auto-publish after every save affordable.
  if (!plan.changed) {
    const kept = buildManifest(storedPacks, typeof stored.publishedAt === 'string' ? stored.publishedAt : now())
    return res.status(200).json({ ok: true, unchanged: true, manifest: kept, written: 0, dropped })
  }
  const manifest = buildManifest(plan.merged, rendered.publishedAt)
  // The index carries the merged manifest, not the rendered slice: a one-class publish must not delete the classes it
  // did not read.
  const indexWrite = writes.find(write => write.path === PACK_INDEX_PATH)
  if (indexWrite) indexWrite.data = { schemaVersion: 1, publishedAt: manifest.publishedAt, packs: manifest.packs }
  const stamped = stampPublisher(manifest, writes, auth.email)
  // The dropped rows are kept on the stored index beside the publisher: a screen that says "these rows were not
  // published" is only worth reading if the server kept the same list.
  const stampedIndex = writes.find(write => write.path === PACK_INDEX_PATH)
  if (stampedIndex && dropped.length) stampedIndex.data = { ...stampedIndex.data, dropped: dropped.slice(0, 200) }
  for (const write of writes) {
    const result = await access.writeDoc(write.path, write.data)
    if (!result || result.ok !== true) return res.status(503).json({ error: 'write_failed', path: write.path })
  }
  return res.status(200).json({ ok: true, manifest: stamped, written: writes.length, dropped })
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

  // An aggregate count costs one document read per thousand rows, so asking «how many» before publishing is cheap.
  // A null answer means the count itself failed, which the gate treats as a reason not to publish.
  async function countCollection(name) {
    const body = { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: name }] }, aggregations: [{ alias: 'n', count: {} }] } }
    try {
      const res = await fetchImpl(`${base}:runAggregationQuery`, { method: 'POST', headers: await headers(), body: JSON.stringify(body), signal: AbortSignal.timeout(9000) })
      if (!res.ok) return null
      const rows = await res.json()
      const first = Array.isArray(rows) ? rows.find(row => row && row.result) : null
      const value = first?.result?.aggregateFields?.n?.integerValue
      const n = Number(value)
      return Number.isFinite(n) && n >= 0 ? n : null
    } catch { return null }
  }

  // Bounded like the device read is: the pack is rendered from at most the number of rows the client would accept.
  async function readCollection(name, { limit = 600 } = {}) {
    const structuredQuery = { from: [{ collectionId: name }], limit }
    const res = await fetchImpl(`${base}:runQuery`, { method: 'POST', headers: await headers(), body: JSON.stringify({ structuredQuery }), signal: AbortSignal.timeout(9000) })
    if (!res.ok) return null
    const rows = await res.json()
    return (Array.isArray(rows) ? rows : []).filter(row => row && row.document).map(row => ({ id: String(row.document.name || '').split('/').pop(), ...fromFsDoc(row.document) }))
  }

  return { readDoc, writeDoc, readCollection, countCollection, base }
}
