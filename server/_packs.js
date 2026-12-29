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
import { sanitizeRows, TRANSIT_TYPES } from '../src/utils/packValidation.js'
import { liveConfiguration } from '../src/utils/liveControl.js'
// The transit networks the pack carries beside the rows, generated from the same source the app's floor file is built
// from (`scripts/build-transit-pack-networks.mjs`). A pack without them answers a replacing reader with nothing: the
// metro, LRT and monorail, train and superjet screens go empty on a device that prefers the pack over its own file.
import { TRANSIT_PACK_NETWORKS, TRANSIT_PACK_NETWORK_KEYS } from './transitPackNetworks.js'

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
// The published settings documents that travel as packs. `cardTemplates` is here because the daily cards the owner
// edits in the studio are the one document the native reader already reads off this channel: without a class of its
// own it never left Firestore, so a card edit waited for the six-hour read on the device instead of minutes.
// `profileAssets` and `customAvatars` (19 Dec 2026): the app reads the studio assets and the custom avatar list
// off this channel, not off settings/*, so a document that never travels as a pack leaves the catalogue on the
// device empty and the screen that shows it hidden. A name the device has not been taught yet is skipped by its
// own id gate, so publishing these costs nothing until that reader lands.
// `productVerdicts` (21 Dec 2026, Ahmed): the boycott verdict on a product is the part of the catalogue that changes
// every day, and until it travelled as a document pack every new verdict waited for an APK. The catalogue itself cannot
// travel this way - it is 2,075,236 bytes against a 900,000 limit - so the verdicts travel alone, keyed by gtin, and the
// bundled catalogue stays the floor under them.
export const PACK_DOCUMENTS = ['appContent', 'brandReference', 'cairoBusTariff', 'cardTemplates', 'prayerCard', 'profileAssets', 'customAvatars', 'productVerdicts']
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

// ---------- the bundled shape ----------
// The app parses its own asset files, not a flat row list: `data/bus-data.json` is
// {meta, sources, cta_lines, stops, gtfs_routes, fares_official} and `data/services.json` is {BUILTIN, EMERGENCY}.
// A pack published only as `rows` reaches a device whose reader has no branch for it, so a dashboard edit stops at the
// manifest. Both shapes travel in one body: `rows` stays exactly as it was for the readers that merge by id, and the
// bundled keys ride beside it under the same names and the same nesting as the asset file.
export const BUNDLED_KEYS = Object.freeze({
  services: ['BUILTIN', 'EMERGENCY'],
  transitData: ['meta', 'sources', 'cta_lines', 'collective_minibus_lines', 'stops', 'gtfs_routes', 'fares_official']
})
// The second half of the transit body: the network keys. They are not rows and not derivable from one - a station is
// not a row the collection holds - so they travel from the source the device's own floor file is written from.
export const NETWORK_KEYS = TRANSIT_PACK_NETWORK_KEYS
// A stored pack body is one Firestore field, and a document is capped at 1 MiB. A body that does not fit is refused
// at render time, where the reason can name the class, rather than at write time where the failure names nothing.
export const PACK_BODY_LIMIT = 900000

// `type` is the operator label on a bus row and the kind on a hub, station or train, so those four kind words are the
// only values that are not an operator name.
const TRANSIT_KINDS = new Set(['hub', 'train', 'metro', 'bus'])
const clean = value => (typeof value === 'string' ? value.trim() : '')
const firstFilled = (row, keys) => {
  for (const key of keys) {
    const value = row?.[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number' && Number.isFinite(value)) return value
  }
  return ''
}

// A field the row does not carry is published blank, never filled from the bundled file: that file is the floor the
// device already has, and a value the source never said must not be made to outrank it.
export function ctaLineFromRow(row) {
  const type = clean(row?.type)
  return {
    id: clean(row?.id),
    line: clean(row?.no) || clean(row?.targetNo),
    fare_egp: firstFilled(row, ['fare_egp', 'fare']),
    route_ar: clean(row?.route),
    pdf_page: firstFilled(row, ['pdf_page', 'documentPage', 'sourcePage']),
    operator: TRANSIT_KINDS.has(type) ? clean(row?.operator) : type,
    gtfs_route_ids: firstFilled(row, ['gtfs_route_ids', 'gtfsRouteIds'])
  }
}

// A row with a coordinate is a stop, and the bundled stop keeps its coordinate as the number it was read as.
export function stopFromRow(row) {
  return {
    stop_id: clean(row?.id),
    stop_name: clean(row?.name) || clean(row?.stop),
    lat: row?.lat,
    lon: row?.lng,
    official_cta_lines: clean(row?.official_cta_lines)
  }
}

// Which section of the asset file a bus row belongs to. The collection's own label decides, because the file's two
// bus sections are labelled the same way: a collective line says «نقل جماعي» / «ميكروباص» / «ميني باص», and every
// other bus row is a CTA line.
const COLLECTIVE_LABEL = /نقل\s*جماعي|ميكروباص|ميني\s*باص/
export function busSectionOf(row) {
  const label = clean(row?.no) || clean(row?.targetNo)
  const type = clean(row?.type)
  return COLLECTIVE_LABEL.test(label) || COLLECTIVE_LABEL.test(type) ? 'collective' : 'cta'
}

// The bundled keys for one class, built only out of what the rows themselves say. A section the collection has no rows
// for is published as the empty container the asset file uses, so the shape holds even when the data is not there yet.
export function bundledView(name, docs, publishedAt) {
  if (name === 'services') return { BUILTIN: docs, EMERGENCY: [] }
  if (name !== 'transitData') return {}
  // A bus line is a row whose type is `bus` itself or one of the operator labels the collection uses for a bus
  // (the live collection carries `type: "bus"` on the row it holds). A hub, a station and a train are not bus lines.
  const buses = docs.filter(row => {
    const type = clean(row?.type)
    if (!TRANSIT_TYPES.includes(type)) return false
    return type === 'bus' || !TRANSIT_KINDS.has(type)
  })
  const stops = docs.filter(row => Number.isFinite(row?.lat) && Number.isFinite(row?.lng))
  // The asset file keeps the CTA lines and the collective minibus lines in two sections with two key sets, so a row
  // goes to the section its own label names. The label is the row's own text, not a guess: «نقل جماعي 129» is a
  // collective line in the collection exactly as it is in the file, and «هيئة النقل العام 59» is a CTA line.
  const collective = buses.filter(row => busSectionOf(row) === 'collective')
  const cta = buses.filter(row => busSectionOf(row) !== 'collective')
  return {
    meta: { built: String(publishedAt || '').slice(0, 10) },
    sources: {},
    // The networks ride beside the rows: a reader that looks for `LRT_AND_MONORAIL` before it looks for rows finds the
    // whole network instead of an empty container, whichever shape it prefers.
    ...TRANSIT_PACK_NETWORKS,
    cta_lines: cta.map(ctaLineFromRow),
    collective_minibus_lines: collective.map(row => ({ line: clean(row?.no) || clean(row?.targetNo), route_ar: clean(row?.route) })),
    stops: stops.map(stopFromRow),
    gtfs_routes: [],
    fares_official: []
  }
}

export function buildPack(name, rows, publishedAt) {
  const { docs, droppedRows } = sanitizeRows(name, Array.isArray(rows) ? rows : [])
  // The version hashes the whole body, not only the rows. The body now carries two shapes of the same content, and a
  // body whose shape changed while its rows did not must still publish: a version hashed over the rows alone would be
  // identical to the stored one, and the publish path writes nothing when the manifest does not move, so the device
  // would keep reading the old body forever.
  // publishedAt stays out of the hash, as it always has: a publish that changes nothing must not move the manifest,
  // and a date inside the hash would give every publish a new version and re-download every pack.
  const version = packHash(stableJson({ schemaVersion: 1, class: name, rows: docs, ...bundledView(name, docs, '') }))
  const body = { schemaVersion: 1, class: name, version, publishedAt, rows: docs, ...bundledView(name, docs, publishedAt) }
  return { version, body, droppedRows }
}

export function buildPackDocument(name, document, publishedAt) {
  const version = packHash(stableJson(document))
  return { version, body: { schemaVersion: 1, class: name, version, publishedAt, document } }
}

// What a verdict pack must be before it may be published (Ahmed, 21 Dec 2026). Three rules, all of them refusals and
// not warnings, because this document is what the app shows a shopper: a row that is dropped from it silently falls back
// to the bundled catalogue, so a pack that lost rows would quietly undo verdicts instead of failing.
//  - it must carry rows at all;
//  - every row must name a gtin, a verdict and the page the verdict stands on, because a verdict with no source is an
//    opinion and a row with no gtin can never be applied;
//  - the publisher states the count it started from (`floor`), and a pack smaller than that floor is refused: a verdict
//    is never removed by a publish that did not mean to remove it.
const GTIN = /^[0-9]{8,14}$/
// The rows travel under `items`, which is the name the device reader looks for (21 Dec 2026 contract); `rows` is
// accepted as an alias so a publisher written against the first draft still produces a readable pack.
export function verdictPackRows(document) {
  if (document && Array.isArray(document.items)) return document.items
  if (document && Array.isArray(document.rows)) return document.rows
  return null
}
// The floor under a published verdict pack is our number, not the publisher's. The document may state the count it
// started from, but a document that states 0 - or states nothing - must not be able to empty the pack and quietly
// undo every verdict on the phone. This is the number of verdict rows the device can actually apply, which is the floor
// the pack sits on: 5,174 at 29 Dec 2026. The catalogue carries 5,192 verdict rows, and 18 of them have a seven-digit
// code - the device contract is eight to fourteen - so they can never travel in the pack and stay on the bundled floor
// where they already are. The floor was 5,192, the count that includes them, which made a complete pack look short and
// refused every publish of the whole catalogue (measured 29 Dec 2026: 5,192 with a verdict, 5,174 publishable).
// tests/reviewBatch2.test.mjs fails if the catalogue ever drops below it, so the constant cannot drift unnoticed.
export const PRODUCT_VERDICT_FLOOR = 5174
// The rows travel under `items`, which is the name the device reader looks for (21 Dec 2026 contract); `rows` is accepted
// as an alias so a publisher written against the first draft still produces a readable pack.
export function verdictPackProblem(document) {
  const rows = verdictPackRows(document)
  if (!rows) return 'verdict-rows-missing'
  if (!rows.length) return 'verdict-rows-empty'
  for (const row of rows) {
    if (!row || typeof row !== 'object') return 'verdict-row-not-an-object'
    if (!GTIN.test(String(row.gtin || ''))) return 'verdict-row-gtin'
    if (typeof row.verdict !== 'string' || !row.verdict.trim()) return 'verdict-row-verdict'
    if (typeof row.source !== 'string' || !/^https:\/\//.test(row.source)) return 'verdict-row-source'
    // The device reads `verdictBasis` and falls back to `basis`; the publisher may write either, but one of them has to
    // be there - a verdict with nothing behind it is an opinion.
    const basis = row.verdictBasis != null ? row.verdictBasis : row.basis
    if (typeof basis !== 'string' || !basis.trim()) return 'verdict-row-basis'
  }
  const floor = Number(document.floor)
  if (Number.isFinite(floor) && rows.length < floor) return 'verdict-rows-below-floor'
  return null
}

// An absent switch is not an error: it means nothing has been withdrawn, and every section keeps the state it has.
export function buildLiveControl(raw, publishedAt) {
  const config = liveConfiguration(raw) || { schemaVersion: 1, cards: [], banner: {} }
  return { schemaVersion: 1, publishedAt, config }
}

// ---------- endpoints ----------

function readFailure(res) { return res.status(503).json({ error: 'service_unavailable', code: 'service_unavailable' }) }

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

// How the app presents an available update, published by the dashboard into settings/app. Only the explicit
// public presentation fields below leave the server; release identity is checked independently by the device.
// 60 seconds, because the point of the setting is that a decision made in the dashboard reaches phones without a
// release; a day of cache would turn that promise into "tomorrow", and a per-device read is a few dozen bytes.
export const APP_UPDATE_CACHE_SECONDS = 60

export function buildAppUpdate(raw, publishedAt) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const mode = ['optional', 'mandatory', 'silent'].includes(src.updateMode) ? src.updateMode : 'optional'
  const rawMin = Number(src.minSupportedBuild)
  const minSupportedBuild = Number.isFinite(rawMin) && rawMin > 0 ? Math.trunc(rawMin) : 0
  const version = typeof src.latestVersion === 'string' ? src.latestVersion.trim().replace(/^v/, '') : ''
  const build = Number(src.latestBuild)
  const apkSha256 = typeof src.apkSha256 === 'string' ? src.apkSha256.trim().toLowerCase() : ''
  const apkUrl = 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v' + version + '/rafeeq.apk'
  const release = /^\d+\.\d+\.\d+$/.test(version) && Number.isSafeInteger(build) && build > 0 &&
    /^[a-f0-9]{64}$/.test(apkSha256) && src.apkUrl === apkUrl ? {
      version, build, apkUrl, apkSha256,
      showWhatsNew: src.showWhatsNew === true,
      notesAr: typeof src.releaseNotesAr === 'string' ? src.releaseNotesAr.slice(0, 4000) : '',
      notesEn: typeof src.releaseNotesEn === 'string' ? src.releaseNotesEn.slice(0, 4000) : ''
    } : null
  // Presentation metadata only. The device must match every identifying field against android_release.
  return { schemaVersion: 1, publishedAt, updateMode: mode, minSupportedBuild, ...(release ? { release } : {}) }
}

export async function handleAppUpdate(req, res, { readDoc, now = () => new Date().toISOString() } = {}) {
  if (!readDoc) return readFailure(res)
  let doc
  try { doc = await readDoc('settings/app') } catch { return readFailure(res) }
  // A missing document is not an error: it means nothing has been published, and the app's own floor decides.
  const data = doc && doc.ok === true && doc.data ? doc.data : {}
  return sendJson(req, res, buildAppUpdate(data, now()), { seconds: APP_UPDATE_CACHE_SECONDS })
}

// The landing page's copy and links live in the same settings/app document the update card reads. On a cold visit the
// page read that document straight from the browser, so a first-time visitor waited on a Firestore round trip before
// the real copy replaced the built-in defaults. This serves the same fields through the edge-cached read path the other
// public reads use, and it serves only the fields the site reads: the document also carries admin settings that are
// none of a visitor's business (22 Dec 2026).
export const SITE_SETTINGS_CACHE_SECONDS = 300
export const SITE_SETTING_FIELDS = Object.freeze([
  'apkUrl', 'playStoreUrl', 'playStoreEnabled',
  'fbUrl', 'igUrl', 'ttUrl', 'ytUrl', 'threadsUrl', 'xUrl',
  'landingShowFaq', 'landingShowSupport', 'customFaqs', 'supportInstapayUrl', 'supportPaypalUrl',
  'landingTitle', 'landingSubtitle', 'landingCta', 'landingNotice', 'landingBadge',
  'landingTitleEn', 'landingSubtitleEn', 'landingCtaEn', 'landingNoticeEn', 'landingBadgeEn'
])

export function pickSiteSettings(document) {
  const source = document && typeof document === 'object' ? document : {}
  return Object.fromEntries(SITE_SETTING_FIELDS.filter(key => Object.hasOwn(source, key)).map(key => [key, source[key]]))
}

export async function handleSiteSettings(req, res, { readDoc } = {}) {
  if (!readDoc) return readFailure(res)
  let doc
  try { doc = await readDoc('settings/app') } catch { return readFailure(res) }
  // A document that is not there yet is not an error: the page falls back to its built-in copy.
  if (doc && doc.ok === false && doc.status !== 404) return readFailure(res)
  const data = doc && doc.ok === true && doc.data ? doc.data : {}
  return sendJson(req, res, { schemaVersion: 1, settings: pickSiteSettings(data) }, { seconds: SITE_SETTINGS_CACHE_SECONDS })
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
    const stored = JSON.stringify(body)
    if (stored.length > PACK_BODY_LIMIT) {
      // Not truncated and not stored half: a body over the document limit leaves the class out of the manifest and
      // says why, because a pack that looks published and answers with half the data is worse than no pack.
      dropped.push({ class: name, id: '', name, reason: 'body-too-large', bytes: stored.length })
      continue
    }
    packs[name] = version
    writes.push({ path: packDocPath(name, version), data: { class: name, version, publishedAt, body: stored } })
  }
  for (const name of PACK_DOCUMENTS) {
    if (scope && !scope.includes(name)) continue
    const document = documents[name]
    if (!document || typeof document !== 'object') continue
    // A document pack had no size check while the collections had one, so an oversized document was stored and then
    // failed the write instead of leaving the manifest alone and saying why (21 Dec 2026).
    const documentText = JSON.stringify(document)
    if (documentText.length > PACK_BODY_LIMIT) {
      dropped.push({ class: name, id: '', name, reason: 'body-too-large', bytes: documentText.length })
      continue
    }
    if (name === 'productVerdicts') {
      // Our floor, then the publisher's own stricter claim: neither the document's `floor` nor its silence can take
      // the pack below the count the bundled catalogue already carries.
      const statedFloor = Number(document.floor) || 0
      const problem = verdictPackProblem(document)
        || (verdictPackRows(document).length < Math.max(PRODUCT_VERDICT_FLOOR, statedFloor) ? 'verdict-rows-below-floor' : null)
      if (problem) { dropped.push({ class: name, id: '', name, reason: problem }); continue }
    }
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

/**
 * The settings documents a publish renders from, and whether one of them could not be read at all.
 *
 * W01 (26 Dec 2026): a failed read was answered the same way as an absent document, so a Firestore outage dropped the
 * class from the manifest and returned 200 - every device was told the pack does not exist, and nothing anywhere said
 * there was an outage. Only a 404 is "no document"; anything else is a failure the publish must refuse on.
 */
export async function readPackDocuments(access, scope) {
  const documents = {}
  for (const kind of PACK_DOCUMENTS) {
    if (scope && !scope.includes(kind)) continue
    let doc
    try { doc = await access.readDoc('settings/' + kind) } catch { return { documents, failed: true } }
    if (doc && doc.ok === false) {
      if (doc.status === 404) continue
      return { documents, failed: true }
    }
    if (doc && doc.ok === true && doc.data) documents[kind] = doc.data
  }
  return { documents, failed: false }
}

/**
 * The version a write has to hold to, from the read that came before it.
 *
 * W02 (26 Dec 2026): `writeDoc` wrote with no precondition, so two publishes that read the same tree both wrote, and
 * the second erased the first with a manifest built from a state that no longer existed - silent data loss. `null`
 * means "we read it and it was not there", which makes the write a create; a string is the document's own updateTime.
 */
export function writePrecondition(readResult) {
  if (!readResult || typeof readResult !== 'object') return undefined
  if (readResult.ok === true) return typeof readResult.updateTime === 'string' && readResult.updateTime ? readResult.updateTime : undefined
  if (readResult.status === 404) return null
  return undefined
}

// Staff only. Renders the classes the caller names (or every class) from the live collections and stores each one
// keyed by its own content hash, then points the manifest at them. Two properties this has to keep:
//  - unchanged content writes nothing, not even a new publishedAt: a manifest that moves while no pack moves makes
//    every device ask for a version it already has.
//  - a publish that names its classes reads only those collections. Every admin save asks for one, and the free tier
//    is a hard limit, so an auto-publish has to cost one collection rather than the whole catalogue.
// Two doors, one room.
//
// The dashboard door checks a staff session; the automation door (scripts/publish-packs.mjs, run from a workflow with the
// service account the rest of the API already uses) has no session to check, and a publish that needs the owner to be
// sitting in front of a screen is not automation (main, 29 Dec 2026: «مش هنقعد إحنا نجرى وراه»). The body is written
// once, below, and both doors lead to it - a second copy of the versioning, the cap gate and the conflict precondition
// would drift from this one within a week.
export async function handlePublishPacks(req, res, access, options = {}) {
  const auth = await requireStaff(req, ['settings', 'catalog'])
  if (!auth || auth.ok !== true) return res.status(auth?.status || 403).json({ error: auth?.error || 'Forbidden' })
  return publishPacksCore(req, res, access, { ...options, actor: auth.email })
}

// The same publish, for a caller that carries its own authority: the script has the service account, which is a stronger
// claim than a session. `only` names the classes to publish; nothing else about the publish changes.
export async function publishPacksWithAccess(access, { only = null, now = () => new Date().toISOString(), actor = 'automation' } = {}) {
  const res = { status: code => ({ json: body => ({ status: code, body }) }) }
  const req = { body: { only } }
  return publishPacksCore(req, res, access, { now, actor })
}

async function publishPacksCore(req, res, access, { now = () => new Date().toISOString(), actor = '' } = {}) {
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
  const documentsRead = await readPackDocuments(access, scope)
  if (documentsRead.failed) return readFailure(res)
  const documents = documentsRead.documents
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
  const stamped = stampPublisher(manifest, writes, actor)
  // The dropped rows are kept on the stored index beside the publisher: a screen that says "these rows were not
  // published" is only worth reading if the server kept the same list.
  const stampedIndex = writes.find(write => write.path === PACK_INDEX_PATH)
  if (stampedIndex && dropped.length) stampedIndex.data = { ...stampedIndex.data, dropped: dropped.slice(0, 200) }
  for (const write of writes) {
    // The version this write replaces, read right before it: a second publish that read the same tree fails here
    // instead of overwriting the first one's work (W02, 26 Dec 2026).
    let current
    try { current = await access.readDoc(write.path) } catch { return readFailure(res) }
    if (current && current.ok === false && current.status !== 404) return readFailure(res)
    const result = await access.writeDoc(write.path, write.data, { updateTime: writePrecondition(current) })
    if (result && result.conflict) return res.status(409).json({ error: 'pack_conflict', code: 'packs_conflict' })
    if (!result || result.ok !== true) return res.status(503).json({ error: 'write_failed', code: 'packs_write_failed' })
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
    const raw = await res.json()
    // updateTime is the document's own version. A write quotes it back to prove it is replacing the state it read.
    return { ok: true, status: 200, data: fromFsDoc(raw), updateTime: typeof raw?.updateTime === 'string' ? raw.updateTime : undefined }
  }

  async function writeDoc(path, data, { updateTime } = {}) {
    let url = `${base}/${path}`
    // The precondition, as Firestore's own REST takes it: the version that was read, or "this document does not
    // exist" for a create. Without it a lost race overwrites the winner instead of failing.
    if (updateTime === null) url += '?currentDocument.exists=false'
    else if (typeof updateTime === 'string' && updateTime) url += '?currentDocument.updateTime=' + encodeURIComponent(updateTime)
    const res = await fetchImpl(url, { method: 'PATCH', headers: await headers(), body: JSON.stringify({ fields: toFsDoc(data) }) })
    // FAILED_PRECONDITION comes back as 400 from the REST API; 409 and 412 are what a proxy in front of it answers.
    const conflict = res.status === 400 || res.status === 409 || res.status === 412
    return { ok: res.ok, status: res.status, ...(res.ok ? {} : { conflict }) }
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
