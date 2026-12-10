import { apiOrigin } from './apiBase.js'
import { PACK_CLASSES, validateManifest, readManifest, writeManifest } from './packManifest.js'
import { readPack, writePack, deletePack, listPackVersions, prunePacks } from './packStore.js'

// How long each class may go without a new manifest before its copy counts as old rather than current. The two
// published documents are the ones the owner edits by hand; the four reference collections carry prices.
export const PACK_TTL_MS = Object.freeze({
  appContent: 6 * 3600e3,
  brandReference: 6 * 3600e3,
  services: 24 * 3600e3,
  transitData: 24 * 3600e3,
  intercityData: 24 * 3600e3,
  familyGuides: 48 * 3600e3
})
export const PACK_REQUEST_TIMEOUT_MS = 12000

// Envelope only. What the rows or the document mean is the caller's validator: refCache knows what a service row
// must carry, publishedConfig knows what a content document must carry. One check, at the place that owns it.
export function validatePackBody(name, version, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'shape'
  if (body.schemaVersion !== 1) return 'schema'
  if (body.class !== name) return 'class'
  if (typeof body.version !== 'string' || body.version.toLowerCase() !== String(version).toLowerCase()) return 'version'
  if (!Number.isFinite(Date.parse(body.publishedAt))) return 'publishedAt'
  const rows = Array.isArray(body.rows)
  const doc = body.document && typeof body.document === 'object' && !Array.isArray(body.document)
  if (!rows && !doc) return 'payload'
  return null
}

const passes = (accept, body) => (typeof accept === 'function' ? accept(body) !== false : true)

export function createPackClient(options = {}) {
  const fetchImpl = options.fetch || ((...args) => globalThis.fetch(...args))
  const storage = options.storage === undefined ? (() => { try { return globalThis.localStorage } catch { return null } })() : options.storage
  const now = options.now || (() => Date.now())
  const cachesRef = options.cachesRef
  const estimate = options.estimate
  const apiBase = typeof options.apiBase === 'string' ? options.apiBase.replace(/\/+$/, '') : ''
  const manifestUrl = () => `${apiBase}/api/account?action=pack_manifest`
  const packUrl = (name, version) => `${apiBase}/api/account?action=pack&name=${encodeURIComponent(name)}&v=${encodeURIComponent(version)}`
  const floorPublishedAt = typeof options.floorPublishedAt === 'string' && Number.isFinite(Date.parse(options.floorPublishedAt)) ? options.floorPublishedAt : null

  const state = new Map()
  const listeners = new Set()
  // What the last manifest request actually said. A deployment with no packs (404) and a server that cannot
  // answer right now (5xx, 429, network) are different facts, and only the first one means the pack path is
  // gone: the second one means the database behind it is the thing that is unwell, so it must not be read instead.
  let manifestState = 'unknown'
  let manifestInflight = null

  function notify(name, entry) { for (const fn of [...listeners]) { try { fn(name, entry) } catch {} } }

  function record(name, result) {
    const { value, ...rest } = result
    const entry = { ...rest, at: now() }
    state.set(name, entry)
    notify(name, entry)
    return result
  }

  async function request(url) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null
    const timer = controller ? setTimeout(() => { try { controller.abort() } catch {} }, PACK_REQUEST_TIMEOUT_MS) : null
    try { timer?.unref?.() } catch {}
    try {
      return await fetchImpl(url, { method: 'GET', ...(controller ? { signal: controller.signal } : {}) })
    } catch { return null } finally { if (timer) clearTimeout(timer) }
  }

  // Once per launch, and never more than once per MANIFEST_TTL_MS. A failed fetch keeps whatever usable manifest is
  // already stored: a network failure is not a reason to forget which pack versions the server last published.
  async function getManifest({ force = false } = {}) {
    const t = now()
    const stored = readManifest(storage, t)
    if (!force && stored?.fresh) { manifestState = 'fresh'; return stored.manifest }
    if (manifestInflight) return manifestInflight
    manifestInflight = (async () => {
      try {
        const res = await request(manifestUrl())
        if (!res) { manifestState = 'unavailable'; return stored?.manifest || null }
        if (!res.ok) { manifestState = res.status === 404 ? 'absent' : 'unavailable'; return stored?.manifest || null }
        const manifest = validateManifest(await res.json())
        if (!manifest) { manifestState = 'unavailable'; return stored?.manifest || null }
        writeManifest(storage, manifest, t)
        manifestState = 'ok'
        return manifest
      } catch {
        manifestState = 'unavailable'
        return stored?.manifest || null
      } finally { manifestInflight = null }
    })()
    return manifestInflight
  }

  async function previousGood(name, excludeVersion, accept) {
    const versions = (await listPackVersions(name, { cachesRef })).filter(v => v !== excludeVersion)
    let best = null
    for (const version of versions) {
      const stored = await readPack(name, version, { cachesRef })
      if (!stored.ok || validatePackBody(name, version, stored.value) || !passes(accept, stored.value)) continue
      const at = Date.parse(stored.value.publishedAt)
      if (!best || at > best.at) best = { version, value: stored.value, at }
    }
    return best
  }

  async function load(name, { accept } = {}) {
    if (!PACK_CLASSES.includes(name)) return record(name, { source: 'none', reason: 'unknown-class' })
    const manifest = await getManifest()
    // Only an endpoint that is not there turns the pack path off. Anything else is a server that could not
    // answer, and saying 'no-manifest' for it is what used to send the device to Firestore for the whole session.
    if (!manifest) return record(name, { source: 'none', reason: manifestState === 'absent' ? 'no-manifest' : 'unavailable' })
    const version = manifest.packs[name]
    if (!version) return record(name, { source: 'none', reason: 'not-published' })

    // A stored copy of the version the manifest names is current by definition: the hash only changes when the
    // content does. It is served without a request, which is what makes the second launch free.
    const stored = await readPack(name, version, { cachesRef })
    if (stored.ok) {
      if (!validatePackBody(name, version, stored.value) && passes(accept, stored.value)) {
        return record(name, { source: 'stored', version, publishedAt: stored.value.publishedAt, value: stored.value, stored: true })
      }
      // A stored copy that no longer passes its own checks is not served, and not kept as a fallback either.
      await deletePack(name, version, { cachesRef })
    }

    let failure = null
    const res = await request(packUrl(name, version))
    if (!res) failure = 'network'
    else if (res.ok === false) failure = 'unavailable'
    else {
      let body = null
      try { body = await res.json() } catch { failure = 'unreadable' }
      if (body) {
        failure = validatePackBody(name, version, body) || (passes(accept, body) ? null : 'refused')
        if (!failure) {
          const text = JSON.stringify(body)
          const written = await writePack(name, version, text, { cachesRef, estimate })
          const previous = await previousGood(name, version, accept)
          // Keep the new version plus, while it fits, the last good one it may have to fall back to.
          if (written.ok) await prunePacks(name, [version, previous?.version].filter(Boolean), { cachesRef })
          return record(name, {
            source: 'pack',
            version,
            publishedAt: body.publishedAt,
            value: body,
            stored: written.ok,
            ...(written.ok ? {} : { reason: written.reason })
          })
        }
      }
    }

    const fallback = await previousGood(name, version, accept)
    if (fallback) {
      return record(name, { source: 'previous', version: fallback.version, publishedAt: fallback.value.publishedAt, value: fallback.value, stored: true, refused: failure })
    }
    return record(name, { source: 'none', reason: failure || 'unavailable' })
  }

  // What the floor surface reads. `floorInUse` is true only when nothing newer could be served, and the floor's own
  // date is compared against the class TTL so a caller can show it only when it is actually old.
  function status() {
    const t = now()
    const out = {}
    for (const name of PACK_CLASSES) {
      const entry = state.get(name) || { source: 'unknown' }
      const floorInUse = entry.source === 'none' || entry.source === 'unknown'
      const floorAt = floorPublishedAt ? Date.parse(floorPublishedAt) : NaN
      out[name] = {
        ...entry,
        floorInUse,
        floorPublishedAt: Number.isFinite(floorAt) ? floorPublishedAt : null,
        floorOlderThanTtl: floorInUse && Number.isFinite(floorAt) ? t - floorAt > PACK_TTL_MS[name] : false
      }
    }
    return out
  }

  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
  // The version the server names for one class, from the manifest alone: no pack body is fetched. A caller that
  // already holds a copy uses this to find out whether its copy is still the current one.
  async function version(name) {
    if (!PACK_CLASSES.includes(name)) return null
    const manifest = await getManifest()
    return manifest && manifest.packs ? (manifest.packs[name] || null) : null
  }

  function reset() { state.clear(); manifestInflight = null; listeners.clear(); manifestState = 'unknown' }

  return { load, version, status, subscribe, reset, getManifest, manifestState: () => manifestState }
}

// Same origin as every other API call: the manifest used to be the one request resolved against whatever host
// served the page, so on the dashboard project it 503'd and content packs fell back to the browser cache.
export const packClient = createPackClient({ apiBase: apiOrigin() })
